import {
    ORT_CDN_BASES,
    buildModelDownloadUrls,
    getOnnxModelSpec,
    inspectAndSanitizeOnnxBytes,
} from './onnx-model-catalog.js';
import { createIdbOnnxModelStore } from './onnx-model-store.js';

const dynamicImport = (url) => import(url);

const FLOAT16_BUFFER = new ArrayBuffer(4);
const F32_VIEW = new Float32Array(FLOAT16_BUFFER);
const U32_VIEW = new Uint32Array(FLOAT16_BUFFER);

function float32ToFloat16(val) {
    F32_VIEW[0] = val;
    const x = U32_VIEW[0];
    const sign = (x >>> 16) & 0x8000;
    let exp = ((x >>> 23) & 0xff) - 127;
    let mant = x & 0x7fffff;
    if (exp === 128) return sign | 0x7c00 | (mant ? 0x200 : 0);
    if (exp > 15) return sign | 0x7bff;
    if (exp >= -14) {
        const roundBit = (mant >> 12) & 1;
        let h = sign | ((exp + 15) << 10) | (mant >> 13);
        if (roundBit && ((mant & 0xfff) || (h & 1))) h += 1;
        return h;
    }
    if (exp < -24) return sign;
    mant |= 0x800000;
    const shift = -14 - exp;
    const roundBit = (mant >> (shift + 12)) & 1;
    let h = sign | (mant >> (shift + 13));
    if (roundBit && ((mant & ((1 << (shift + 12)) - 1)) || (h & 1))) h += 1;
    return h;
}

function float16ToFloat32(h) {
    const s = (h & 0x8000) ? -1 : 1;
    const e = (h >>> 10) & 0x1f;
    const m = h & 0x03ff;
    if (e === 0) return m === 0 ? 0 : s * (2 ** -14) * (m / 1024);
    if (e === 31) return m ? NaN : s * Infinity;
    return s * (2 ** (e - 15)) * (1 + m / 1024);
}

export async function probeWebGpuCapability(globalObject = globalThis) {
    const gpu = globalObject?.navigator?.gpu;
    if (!gpu || typeof gpu.requestAdapter !== 'function') {
        return { supported: false, reason: 'no-webgpu', maxBufferSize: 0, maxTexture2D: 0, isFallback: false };
    }
    try {
        const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) {
            return { supported: false, reason: 'no-adapter', maxBufferSize: 0, maxTexture2D: 0, isFallback: false };
        }
        const limits = adapter.limits || {};
        return {
            supported: true,
            reason: 'ok',
            maxBufferSize: Number(limits.maxStorageBufferBindingSize || limits.maxBufferSize) || 0,
            maxTexture2D: Number(limits.maxTextureDimension2D) || 8192,
            isFallback: Boolean(adapter.isFallbackAdapter),
        };
    } catch (error) {
        return { supported: false, reason: error?.message || 'webgpu-probe-failed', maxBufferSize: 0, maxTexture2D: 0, isFallback: false };
    }
}

export function resolveTileSize({ tileSize = 'auto', modelSpec, backend = 'webgpu', gpuInfo = null, deviceMemory = 0 } = {}) {
    const fixed = Number(tileSize);
    if (Number.isFinite(fixed) && fixed >= 64 && fixed <= 512) return Math.round(fixed);
    if (backend !== 'webgpu') return 128; // WASM CPU 回退用小分块，保证可中断不假死
    if (gpuInfo?.isFallback) return 128;
    const base = modelSpec?.defaultTile || 192;
    const strongGpu = (Number(gpuInfo?.maxBufferSize) || 0) >= 256 * 1024 * 1024 && (Number(deviceMemory) || 0) >= 8;
    if (strongGpu && modelSpec?.scale === 2) return 320;
    if (strongGpu && modelSpec?.scale === 4) return 256;
    return base;
}

async function fetchWithProgress(globalObject, url, { signal, onProgress, inactivityTimeoutMs = 30000, maxTimeoutMs = 180000 } = {}) {
    const Abort = globalObject.AbortController || globalThis.AbortController;
    const controller = Abort ? new Abort() : null;
    const setTimer = globalObject.setTimeout || setTimeout;
    const clearTimer = globalObject.clearTimeout || clearTimeout;
    let timedOut = false;
    let idleTimer = null;
    const forwardAbort = () => controller?.abort();
    signal?.addEventListener?.('abort', forwardAbort, { once: true });
    if (signal?.aborted) forwardAbort();
    const bumpIdle = () => {
        if (idleTimer != null) clearTimer(idleTimer);
        idleTimer = setTimer(() => { timedOut = true; controller?.abort(); }, inactivityTimeoutMs);
        idleTimer?.unref?.();
    };
    const totalTimer = setTimer(() => { timedOut = true; controller?.abort(); }, maxTimeoutMs);
    totalTimer?.unref?.();
    bumpIdle();
    try {
        const res = await globalObject.fetch(url, { signal: controller?.signal, mode: 'cors', credentials: 'omit' });
        if (!res?.ok) throw new Error(`HTTP ${res?.status || 0}`);
        bumpIdle();
        const total = Number(res.headers?.get?.('content-length')) || 0;
        if (res.body && typeof res.body.getReader === 'function') {
            const reader = res.body.getReader();
            const chunks = [];
            let loaded = 0;
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                bumpIdle();
                if (value && value.byteLength) {
                    chunks.push(value);
                    loaded += value.byteLength;
                    onProgress?.({ loaded, total });
                }
            }
            const out = new Uint8Array(loaded);
            let offset = 0;
            for (const c of chunks) {
                out.set(c, offset);
                offset += c.byteLength;
            }
            return out;
        }
        const buf = new Uint8Array(await res.arrayBuffer());
        onProgress?.({ loaded: buf.byteLength, total: total || buf.byteLength });
        return buf;
    } catch (error) {
        if (timedOut) throw new Error('download-timeout');
        throw error;
    } finally {
        if (idleTimer != null) clearTimer(idleTimer);
        clearTimer(totalTimer);
        signal?.removeEventListener?.('abort', forwardAbort);
    }
}

function rgbaRegionToInputTensor(ort, srcPixels, srcW, srcH, x0, y0, tileW, tileH, inputType) {
    const hw = tileW * tileH;
    const isFp16 = inputType === 'float16';
    const data = isFp16 ? new Uint16Array(3 * hw) : new Float32Array(3 * hw);
    for (let ty = 0; ty < tileH; ty += 1) {
        const sy = Math.min(srcH - 1, Math.max(0, y0 + ty));
        const rowSrc = sy * srcW * 4;
        const rowDst = ty * tileW;
        for (let tx = 0; tx < tileW; tx += 1) {
            const sx = Math.min(srcW - 1, Math.max(0, x0 + tx));
            const p = rowSrc + sx * 4;
            const r = srcPixels[p] / 255;
            const g = srcPixels[p + 1] / 255;
            const b = srcPixels[p + 2] / 255;
            const idx = rowDst + tx;
            if (isFp16) {
                data[idx] = float32ToFloat16(r);
                data[hw + idx] = float32ToFloat16(g);
                data[2 * hw + idx] = float32ToFloat16(b);
            } else {
                data[idx] = r;
                data[hw + idx] = g;
                data[2 * hw + idx] = b;
            }
        }
    }
    return new ort.Tensor(isFp16 ? 'float16' : 'float32', data, [1, 3, tileH, tileW]);
}

function writeTileOutputToRgba(outData, outType, dims, dstPixels, dstW, dstH, dstX, dstY, cropX, cropY, copyW, copyH) {
    const outH = Number(dims[2]) || 0;
    const outW = Number(dims[3]) || 0;
    const hw = outW * outH;
    const data = outData;
    const isUint8 = outType === 'uint8';
    const isFp16 = outType === 'float16';
    // 判断浮点输出是 [0, 1] 还是 [0, 255]：抽样检查最大值避免误乘 255。
    let scale255 = true;
    if (!isUint8) {
        let sampleMax = 0;
        const step = Math.max(1, Math.floor(data.length / 256));
        for (let i = 0; i < data.length; i += step) {
            const v = isFp16 ? float16ToFloat32(data[i]) : data[i];
            if (v > sampleMax) sampleMax = v;
        }
        if (sampleMax > 2.5) scale255 = false;
    }
    const toByte = (raw) => {
        if (isUint8) return raw;
        const v = isFp16 ? float16ToFloat32(raw) : raw;
        const scaled = scale255 ? v * 255 : v;
        return scaled <= 0 ? 0 : (scaled >= 255 ? 255 : Math.round(scaled));
    };

    for (let y = 0; y < copyH; y += 1) {
        const oy = dstY + y;
        if (oy >= dstH) break;
        const sy = cropY + y;
        if (sy >= outH) break;
        const srcRow = sy * outW;
        const dstRow = oy * dstW * 4;
        for (let x = 0; x < copyW; x += 1) {
            const ox = dstX + x;
            if (ox >= dstW) break;
            const sx = cropX + x;
            if (sx >= outW) break;
            const sIdx = srcRow + sx;
            const dIdx = dstRow + ox * 4;
            dstPixels[dIdx] = toByte(data[sIdx]);
            dstPixels[dIdx + 1] = toByte(data[hw + sIdx]);
            dstPixels[dIdx + 2] = toByte(data[2 * hw + sIdx]);
            dstPixels[dIdx + 3] = 255;
        }
    }
}

export function createOnnxUpscaleEngine(globalObject = globalThis, options = {}) {
    const idleReleaseMs = Number.isFinite(Number(options.idleReleaseMs)) ? Math.max(0, Number(options.idleReleaseMs)) : 60000;
    const setTimer = globalObject.setTimeout || setTimeout;
    const clearTimer = globalObject.clearTimeout || clearTimeout;
    const modelStore = options.modelStore !== undefined
        ? options.modelStore
        : (globalObject.indexedDB ? createIdbOnnxModelStore(globalObject.indexedDB) : null);
    const loadOrtFn = options.loadOrt || null;
    const probeGpuFn = options.probeGpu || (() => probeWebGpuCapability(globalObject));

    let ortPromise = null;
    let gpuPromise = null;
    let gpuInfo = null;
    let webgpuFailed = false;
    let activeSession = null; // { modelId, session, backend, info, scale, rawBytesSize }
    let idleTimer = null;
    let destroyed = false;

    function cancelIdle() {
        if (idleTimer != null) {
            clearTimer(idleTimer);
            idleTimer = null;
        }
    }

    async function releaseSession() {
        cancelIdle();
        const cur = activeSession;
        activeSession = null;
        if (cur?.session) {
            try { await cur.session.release(); } catch { /* ignore */ }
        }
    }

    function scheduleIdleRelease() {
        cancelIdle();
        if (!idleReleaseMs || destroyed) return;
        idleTimer = setTimer(() => {
            idleTimer = null;
            void releaseSession();
        }, idleReleaseMs);
        idleTimer?.unref?.();
    }

    async function getGpuInfo() {
        if (!gpuPromise) {
            gpuPromise = Promise.resolve().then(() => probeGpuFn()).then((info) => {
                gpuInfo = info;
                return info;
            }, () => {
                gpuInfo = { supported: false, reason: 'probe-failed', maxBufferSize: 0, maxTexture2D: 0, isFallback: false };
                return gpuInfo;
            });
        }
        return gpuPromise;
    }

    async function loadOrt(onProgress) {
        if (loadOrtFn) return loadOrtFn();
        if (ortPromise) return ortPromise;
        ortPromise = (async () => {
            let lastError = null;
            for (const base of ORT_CDN_BASES) {
                try {
                    onProgress?.({ stage: 'runtime', message: '正在加载 AI 推理引擎（onnxruntime-web）…' });
                    const mod = await dynamicImport(`${base}ort.webgpu.min.mjs`);
                    const ort = mod?.InferenceSession ? mod : (mod?.default?.InferenceSession ? mod.default : null);
                    if (!ort) throw new Error('ort-export-missing');
                    ort.env.wasm.wasmPaths = base;
                    // 酒馆默认不发送 COOP/COEP 响应头，单线程 WASM 最稳定（不会因缺 SharedArrayBuffer 崩溃）。
                    ort.env.wasm.numThreads = 1;
                    ort.env.wasm.proxy = false;
                    return ort;
                } catch (err) {
                    lastError = err;
                }
            }
            ortPromise = null;
            throw new Error(`AI 引擎加载失败：${lastError?.message || 'CDN 不可达'}`);
        })();
        return ortPromise;
    }

    async function loadModelBytes(modelId, { mirror = 'auto', signal, onProgress } = {}) {
        const spec = getOnnxModelSpec(modelId);
        if (!spec) throw new Error(`未知 ONNX 模型：${modelId}`);

        if (modelStore) {
            try {
                const cached = await modelStore.get(modelId);
                if (cached?.bytes?.byteLength) {
                    return { bytes: cached.bytes, name: cached.name || spec.shortLabel, fromCache: true };
                }
            } catch { /* 读取失败继续下载 */ }
        }

        if (spec.custom) {
            throw new Error('尚未导入自定义 ONNX 模型，请先在设置中点击「导入本地 .onnx 模型」');
        }
        const urls = buildModelDownloadUrls(modelId, mirror);
        let lastError = null;
        for (const url of urls) {
            if (signal?.aborted) throw new Error('upscale-aborted');
            const host = url.includes('hf-mirror.com') ? '国内镜像' : 'HuggingFace';
            try {
                onProgress?.({ stage: 'download', percent: 0, message: `正在从${host}下载 ${spec.shortLabel}…` });
                const bytes = await fetchWithProgress(globalObject, url, {
                    signal,
                    onProgress: ({ loaded, total }) => {
                        const pct = total > 0 ? Math.min(99, Math.round((loaded / total) * 100)) : 0;
                        const mb = (loaded / 1024 / 1024).toFixed(1);
                        const totalMb = total > 0 ? `/${(total / 1024 / 1024).toFixed(1)} MB` : ' MB';
                        onProgress?.({ stage: 'download', percent: pct, message: `正在下载 ${spec.shortLabel}：${mb}${totalMb}` });
                    },
                });
                if (!bytes || bytes.byteLength < 65536) {
                    throw new Error('模型文件不完整');
                }
                if (modelStore) {
                    await modelStore.put(modelId, bytes, { name: spec.shortLabel, source: host }).catch(() => {});
                }
                return { bytes, name: spec.shortLabel, fromCache: false };
            } catch (err) {
                if (signal?.aborted) throw new Error('upscale-aborted');
                lastError = err;
            }
        }
        throw new Error(`模型下载失败（${lastError?.message || '网络不可达'}），可切换镜像源或手动导入 .onnx`);
    }

    async function probeCustomModelScale(ort, session, inspected) {
        const fixedH = Number.isInteger(inspected.imageInputDims[2]) && inspected.imageInputDims[2] > 0 ? inspected.imageInputDims[2] : 0;
        const fixedW = Number.isInteger(inspected.imageInputDims[3]) && inspected.imageInputDims[3] > 0 ? inspected.imageInputDims[3] : 0;
        const probeH = fixedH || 32;
        const probeW = fixedW || 32;
        const inputName = session.inputNames?.includes(inspected.imageInputName)
            ? inspected.imageInputName
            : (session.inputNames?.[0] || inspected.imageInputName);
        const outputName = session.outputNames?.includes(inspected.imageOutputName)
            ? inspected.imageOutputName
            : (session.outputNames?.[0] || inspected.imageOutputName);
        const isFp16 = inspected.imageInputType === 'float16';
        const probeIn = new ort.Tensor(
            isFp16 ? 'float16' : 'float32',
            isFp16 ? new Uint16Array(3 * probeH * probeW) : new Float32Array(3 * probeH * probeW),
            [1, 3, probeH, probeW],
        );
        const feeds = { [inputName]: probeIn };
        let alphaT = null;
        if (inspected.alphaInputName && (!session.inputNames || session.inputNames.includes(inspected.alphaInputName))) {
            alphaT = new ort.Tensor('float32', new Float32Array([1.0]), []);
            feeds[inspected.alphaInputName] = alphaT;
        }
        let probeRes = null;
        try {
            probeRes = await session.run(feeds);
            const probeOut = probeRes[outputName];
            const outW = Number(probeOut?.dims?.[3]) || (probeW * 2);
            return Math.max(1, Math.min(4, Math.round(outW / probeW)));
        } finally {
            probeIn.dispose?.();
            alphaT?.dispose?.();
            if (probeRes) {
                for (const tensor of Object.values(probeRes)) tensor?.dispose?.();
            }
        }
    }

    async function ensureSession(modelId, { mirror = 'auto', signal, onProgress, forceWasm = false } = {}) {
        if (destroyed) throw new Error('upscale-engine-destroyed');
        cancelIdle();
        if (activeSession && activeSession.modelId === modelId && (!forceWasm || activeSession.backend === 'wasm')) {
            return activeSession;
        }
        await releaseSession();
        const [ort, gpu, loaded] = await Promise.all([
            loadOrt(onProgress),
            getGpuInfo(),
            loadModelBytes(modelId, { mirror, signal, onProgress }),
        ]);
        if (signal?.aborted || destroyed) throw new Error('upscale-aborted');

        const tryWebGpu = Boolean(gpu.supported && !webgpuFailed && !forceWasm);
        onProgress?.({ stage: 'init', message: `正在初始化 ${loaded.name}（${tryWebGpu ? 'WebGPU' : 'CPU WASM'}）…` });
        const inspected = inspectAndSanitizeOnnxBytes(loaded.bytes);
        let session = null;
        let backend = 'wasm';
        if (tryWebGpu) {
            try {
                session = await ort.InferenceSession.create(inspected.bytes, {
                    executionProviders: ['webgpu'],
                    graphOptimizationLevel: 'all',
                });
                backend = 'webgpu';
            } catch {
                session = null;
            }
        }
        if (!session) {
            session = await ort.InferenceSession.create(inspected.bytes, {
                executionProviders: ['wasm'],
                graphOptimizationLevel: 'all',
            });
            backend = 'wasm';
        }
        if (signal?.aborted || destroyed) {
            await session.release().catch(() => {});
            throw new Error('upscale-aborted');
        }

        const spec = getOnnxModelSpec(modelId);
        let scale = spec?.scale || 0;
        if (!scale) {
            try {
                scale = await probeCustomModelScale(ort, session, inspected);
            } catch (err) {
                if (backend !== 'webgpu' || signal?.aborted || destroyed) {
                    await session.release().catch(() => {});
                    throw err;
                }
                // 部分旧显卡驱动在 WebGPU 建会话时不报错但首次推理失败，自动回退到 WASM。
                webgpuFailed = true;
                await session.release().catch(() => {});
                session = await ort.InferenceSession.create(inspected.bytes, {
                    executionProviders: ['wasm'],
                    graphOptimizationLevel: 'all',
                });
                backend = 'wasm';
                scale = await probeCustomModelScale(ort, session, inspected);
            }
        }

        activeSession = {
            modelId,
            ort,
            session,
            backend,
            info: inspected,
            scale,
            spec,
            name: loaded.name,
        };
        return activeSession;
    }

    async function upscaleImageToBlob(image, {
        model = 'realcugan-pro-2x',
        outputScale = '2x',
        tileSize = 'auto',
        mirror = 'auto',
        quality = 0.92,
        signal,
        onProgress,
    } = {}) {
        if (signal?.aborted) throw new Error('upscale-aborted');
        const width = image?.naturalWidth || image?.width || 0;
        const height = image?.naturalHeight || image?.height || 0;
        if (!(width > 0) || !(height > 0)) throw new Error('upscale-invalid-dimensions');
        const doc = globalObject?.document;
        if (!doc || typeof doc.createElement !== 'function') throw new Error('upscale-no-document');

        const startedAt = Date.now();
        let active = await ensureSession(model, { mirror, signal, onProgress });

        const srcCanvas = doc.createElement('canvas');
        srcCanvas.width = width;
        srcCanvas.height = height;
        const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
        if (!srcCtx) throw new Error('upscale-no-canvas-2d');
        srcCtx.drawImage(image, 0, 0, width, height);
        const srcPixels = srcCtx.getImageData(0, 0, width, height).data;
        srcCanvas.width = 1;
        srcCanvas.height = 1;

        const nativeW = width * active.scale;
        const nativeH = height * active.scale;
        const rawOutCanvas = doc.createElement('canvas');
        rawOutCanvas.width = nativeW;
        rawOutCanvas.height = nativeH;
        const rawOutCtx = rawOutCanvas.getContext('2d');
        if (!rawOutCtx) throw new Error('upscale-no-canvas-2d');
        const outImgData = rawOutCtx.createImageData(nativeW, nativeH);
        const dstPixels = outImgData.data;

        let totalTiles = 0;
        try {
            while (true) {
                const { ort, session, backend, info, scale, spec } = active;
                const chosenTile = resolveTileSize({
                    tileSize,
                    modelSpec: spec,
                    backend,
                    gpuInfo,
                    deviceMemory: globalObject?.navigator?.deviceMemory || 0,
                });
                const pad = spec?.pad ?? 16;
                // 若自定义模型声明了固定静态宽高，优先遵守其固定尺寸。
                const fixedH = Number.isInteger(info.imageInputDims[2]) && info.imageInputDims[2] > 0 ? info.imageInputDims[2] : 0;
                const fixedW = Number.isInteger(info.imageInputDims[3]) && info.imageInputDims[3] > 0 ? info.imageInputDims[3] : 0;
                const stepW = fixedW ? Math.max(32, fixedW - pad * 2) : chosenTile;
                const stepH = fixedH ? Math.max(32, fixedH - pad * 2) : chosenTile;

                const tiles = [];
                for (let y = 0; y < height; y += stepH) {
                    for (let x = 0; x < width; x += stepW) {
                        tiles.push({ x, y, w: Math.min(stepW, width - x), h: Math.min(stepH, height - y) });
                    }
                }
                totalTiles = tiles.length;

                const alphaVal = Number.isFinite(Number(spec?.alpha)) ? Number(spec.alpha) : 1.0;
                const outputName = session.outputNames.includes(info.imageOutputName) ? info.imageOutputName : session.outputNames[0];
                const inputName = session.inputNames.includes(info.imageInputName) ? info.imageInputName : session.inputNames[0];

                let fallbackToWasm = false;
                for (let i = 0; i < tiles.length; i += 1) {
                    if (signal?.aborted || destroyed) throw new Error('upscale-aborted');
                    const t = tiles[i];
                    const padLeft = Math.min(pad, t.x);
                    const padTop = Math.min(pad, t.y);
                    const padRight = Math.min(pad, width - (t.x + t.w));
                    const padBottom = Math.min(pad, height - (t.y + t.h));
                    const inX0 = t.x - padLeft;
                    const inY0 = t.y - padTop;
                    const inW = fixedW || (t.w + padLeft + padRight);
                    const inH = fixedH || (t.h + padTop + padBottom);

                    onProgress?.({
                        stage: 'infer',
                        done: i,
                        total: tiles.length,
                        percent: Math.round((i / tiles.length) * 100),
                        message: `AI 超分中（${backend === 'webgpu' ? 'WebGPU' : 'CPU'} · ${i + 1}/${tiles.length}）…`,
                    });

                    const inputTensor = rgbaRegionToInputTensor(ort, srcPixels, width, height, inX0, inY0, inW, inH, info.imageInputType);
                    const feeds = { [inputName]: inputTensor };
                    let alphaTensor = null;
                    if (info.alphaInputName && session.inputNames.includes(info.alphaInputName)) {
                        alphaTensor = new ort.Tensor('float32', new Float32Array([alphaVal]), []);
                        feeds[info.alphaInputName] = alphaTensor;
                    }

                    let results = null;
                    try {
                        results = await session.run(feeds);
                        const outTensor = results[outputName];
                        if (!outTensor) throw new Error('upscale-empty-output');
                        const outData = typeof outTensor.getData === 'function' ? await outTensor.getData() : outTensor.data;
                        writeTileOutputToRgba(
                            outData,
                            outTensor.type,
                            outTensor.dims || [],
                            dstPixels,
                            nativeW,
                            nativeH,
                            t.x * scale,
                            t.y * scale,
                            padLeft * scale,
                            padTop * scale,
                            t.w * scale,
                            t.h * scale,
                        );
                    } catch (tileErr) {
                        // 首块在 WebGPU 驱动上失败（如旧核显着色器编译异常）时，自动切到 CPU WASM 无缝重试。
                        if (i === 0 && backend === 'webgpu' && !signal?.aborted && !destroyed) {
                            webgpuFailed = true;
                            fallbackToWasm = true;
                            break;
                        }
                        throw tileErr;
                    } finally {
                        inputTensor.dispose?.();
                        alphaTensor?.dispose?.();
                        if (results) {
                            for (const tensor of Object.values(results)) tensor?.dispose?.();
                        }
                    }

                    // 每块之间让出事件循环，保持阅读器点击、滚动与翻页取消完全流畅，并避免 Windows 显卡 TDR 超时。
                    await new Promise((r) => setTimer(r, 0));
                }
                if (fallbackToWasm) {
                    active = await ensureSession(model, { mirror, signal, onProgress, forceWasm: true });
                    continue;
                }
                break;
            }
        } catch (err) {
            rawOutCanvas.width = 1;
            rawOutCanvas.height = 1;
            scheduleIdleRelease();
            throw err;
        }

        const { backend, scale } = active;
        if (signal?.aborted || destroyed) {
            rawOutCanvas.width = 1;
            rawOutCanvas.height = 1;
            scheduleIdleRelease();
            throw new Error('upscale-aborted');
        }

        rawOutCtx.putImageData(outImgData, 0, 0);

        // 若模型是 4×（如 RealESRGAN 6B）且选择了「2× 超采样」，高质量降采样到 2×：更细腻锐利、省内存。
        let finalCanvas = rawOutCanvas;
        let finalW = nativeW;
        let finalH = nativeH;
        if (scale > 2 && outputScale === '2x') {
            finalW = width * 2;
            finalH = height * 2;
            const down = doc.createElement('canvas');
            down.width = finalW;
            down.height = finalH;
            const dCtx = down.getContext('2d');
            if (dCtx) {
                dCtx.imageSmoothingEnabled = true;
                dCtx.imageSmoothingQuality = 'high';
                dCtx.drawImage(rawOutCanvas, 0, 0, finalW, finalH);
                rawOutCanvas.width = 1;
                rawOutCanvas.height = 1;
                finalCanvas = down;
            }
        }

        onProgress?.({ stage: 'encode', percent: 99, message: '正在编码高清缓存…' });
        const encode = (mime, q) => new Promise((resolve) => {
            if (typeof finalCanvas.toBlob !== 'function') { resolve(null); return; }
            try { finalCanvas.toBlob((blob) => resolve(blob || null), mime, q); }
            catch { resolve(null); }
        });
        let blob = await encode('image/webp', quality);
        if (!blob || blob.type !== 'image/webp') {
            blob = await encode('image/png');
        }
        finalCanvas.width = 1;
        finalCanvas.height = 1;
        scheduleIdleRelease();
        if (signal?.aborted || destroyed) throw new Error('upscale-aborted');
        if (!blob) throw new Error('upscale-encode-failed');

        return {
            blob,
            width: finalW,
            height: finalH,
            sourceWidth: width,
            sourceHeight: height,
            model,
            backend,
            tiles: totalTiles,
            elapsedMs: Date.now() - startedAt,
        };
    }

    async function importCustomModel(bytes, name = '自定义模型.onnx') {
        if (!modelStore) throw new Error('当前浏览器不支持 IndexedDB，无法保存自定义模型');
        const raw = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
        if (raw.byteLength < 1024) throw new Error('文件过小，不是有效的 ONNX 模型');
        const info = inspectAndSanitizeOnnxBytes(raw);
        if (!info.inputs.length || !info.outputs.length) {
            throw new Error('无法识别 ONNX 图输入/输出，请确认是有效的 .onnx 模型文件');
        }
        await modelStore.put('custom-onnx', info.bytes, { name: String(name || '自定义模型.onnx'), source: 'local-import' });
        if (activeSession?.modelId === 'custom-onnx') await releaseSession();
        return { ok: true, name: String(name || '自定义模型.onnx'), bytes: info.bytes.byteLength, patched: info.patched };
    }

    async function listDownloadedModels() {
        if (!modelStore) return [];
        try { return await modelStore.listMeta(); }
        catch { return []; }
    }

    async function clearDownloadedModels() {
        await releaseSession();
        if (modelStore) await modelStore.clear().catch(() => {});
    }

    return {
        probeWebGpu: getGpuInfo,
        upscaleImageToBlob,
        importCustomModel,
        listDownloadedModels,
        clearDownloadedModels,
        releaseSession,
        async destroy() {
            destroyed = true;
            await releaseSession();
            if (modelStore) await modelStore.close().catch(() => {});
        },
    };
}
