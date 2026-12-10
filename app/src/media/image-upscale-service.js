import { CACHE_LOW_WATER_RATIO, cacheLowWater } from './cache-eviction.js';
import { dataUrlBlob, imageFingerprint, normalizeImagePath } from './image-identity.js';
import { createArtCnnWebGl2Engine, probeWebGl2Upscaler } from './upscale/artcnn-webgl2.js';
import { getOnnxModelSpec, isOnnxUpscaleModel } from './upscale/onnx-model-catalog.js';
import { createOnnxUpscaleEngine, probeWebGpuCapability } from './upscale/onnx-webgpu-engine.js';
import { createIdbUpscaleCacheStore } from './upscale/upscale-cache-store.js';
import { checkUpscaleDimensions, checkUpscaleEnvironment, isUpscaleKindEnabled, normalizeUpscaleSettings } from './upscale/upscale-settings.js';

export const UPSCALE_MEMORY_BUDGET = 64 * 1024 * 1024;
export const UPSCALE_MEMORY_COUNT = 24;
export const UPSCALE_DISK_BUDGET = 192 * 1024 * 1024;
export const UPSCALE_DISK_COUNT = 96;
const SKIP_TTL_MS = 60 * 1000;
const ERROR_TTL_MS = 20 * 1000;

async function isAnimatedBlob(blob) {
    if (!blob || typeof blob.slice !== 'function') return false;
    if (blob.type === 'image/gif') return true;
    try {
        if (blob.type === 'image/webp') {
            const head = new Uint8Array(await blob.slice(0, 32).arrayBuffer());
            return String.fromCharCode(...head.slice(12, 16)) === 'VP8X' && Boolean(head[20] & 2);
        }
        if (blob.type === 'image/png') {
            for (let cursor = 8; cursor + 8 <= blob.size;) {
                const header = new Uint8Array(await blob.slice(cursor, cursor + 8).arrayBuffer());
                const size = new DataView(header.buffer).getUint32(0);
                const kind = String.fromCharCode(...header.slice(4));
                if (kind === 'acTL') return true;
                if (kind === 'IDAT' || kind === 'IEND') break;
                cursor += size + 12;
            }
        }
    } catch { /* ignore */ }
    return false;
}

function isSameOriginUrl(url, globalObject) {
    if (!url || /^(?:blob:|data:)/i.test(url)) return true;
    try {
        const base = globalObject?.location?.href;
        if (!base) return !/^https?:/i.test(url);
        const parsed = new URL(url, base);
        return parsed.origin === new URL(base).origin;
    } catch {
        return false;
    }
}

function decodeImageForUpscale(globalObject, url, { signal, timeoutMs = 15000 } = {}) {
    return new Promise((resolve, reject) => {
        if (typeof globalObject?.Image !== 'function') {
            reject(new Error('upscale-no-image-ctor'));
            return;
        }
        if (signal?.aborted) {
            reject(new Error('upscale-aborted'));
            return;
        }
        const img = new globalObject.Image();
        let settled = false;
        const setTimer = globalObject.setTimeout || setTimeout;
        const clearTimer = globalObject.clearTimeout || clearTimeout;
        const finish = (err) => {
            if (settled) return;
            settled = true;
            clearTimer(timer);
            signal?.removeEventListener?.('abort', onAbort);
            img.onload = null;
            img.onerror = null;
            if (err) {
                img.src = '';
                reject(err);
            } else {
                resolve(img);
            }
        };
        const onAbort = () => finish(new Error('upscale-aborted'));
        const timer = setTimer(() => finish(new Error('upscale-image-timeout')), timeoutMs);
        timer?.unref?.();
        if (!isSameOriginUrl(url, globalObject)) {
            img.crossOrigin = 'anonymous';
        }
        img.onload = () => finish(null);
        img.onerror = () => finish(new Error('upscale-image-load-failed'));
        signal?.addEventListener?.('abort', onAbort, { once: true });
        img.src = url;
    });
}

function readViewportContext(globalObject, extra = {}) {
    const nav = globalObject?.navigator;
    let coarsePointer = extra.coarsePointer;
    if (typeof coarsePointer !== 'boolean') {
        try {
            coarsePointer = Boolean(globalObject?.matchMedia?.('(pointer: coarse)')?.matches)
                || Number(nav?.maxTouchPoints) > 0;
        } catch {
            coarsePointer = false;
        }
    }
    const viewportWidth = Number(extra.viewportWidth) || Number(globalObject?.innerWidth) || 0;
    const deviceMemory = Number(extra.deviceMemory) || Number(nav?.deviceMemory) || 0;
    return {
        renderQuality: extra.renderQuality || 'normal',
        readerMode: extra.readerMode || 'pc',
        viewportWidth,
        coarsePointer,
        deviceMemory,
    };
}

function isLocalServerMediaPath(ownedPath) {
    const p = String(ownedPath || '').trim();
    if (!p || p.startsWith('thumb:') || p.startsWith('asset:') || p.startsWith('cg:')) return false;
    return /^(?:\/)?user\/images\//i.test(p);
}

export function createImageUpscaleService(globalObject = globalThis, options = {}) {
    const now = options.now || (() => Date.now());
    const mediaCache = options.mediaCache || null;
    const store = options.store !== undefined
        ? options.store
        : (globalObject.indexedDB ? createIdbUpscaleCacheStore(globalObject.indexedDB) : null);
    const memoryBudget = options.memoryBudget ?? UPSCALE_MEMORY_BUDGET;
    const memoryMaxCount = options.memoryCount ?? UPSCALE_MEMORY_COUNT;
    const diskBudget = store ? (options.diskBudget ?? UPSCALE_DISK_BUDGET) : 0;
    const diskMaxCount = store ? (options.diskCount ?? UPSCALE_DISK_COUNT) : 0;
    const webglEngineFactory = options.createEngine || ((g) => createArtCnnWebGl2Engine(g));
    const onnxEngineFactory = options.createOnnxEngine || ((g) => createOnnxUpscaleEngine(g));
    const probeWebGlFn = options.probe || (() => probeWebGl2Upscaler(globalObject));
    const probeWebGpuFn = options.probeWebGpu || (() => probeWebGpuCapability(globalObject));

    let webglCap = null;
    let webgpuCap = null;
    let webgpuProbing = null;
    let webglEngine = null;
    let onnxEngine = null;
    let destroyed = false;
    let epoch = 0;
    let memoryBytes = 0;

    // 内存 LRU：key -> { url, bytes, width, height, sourceWidth, sourceHeight, model, usedAt }
    const memory = new Map();
    // 跳过/失败短冷却：key -> { reason, expiresAt }
    const skipped = new Map();
    // 在途任务去重：key -> { promise, waiters: Set<fn>, controller }
    const inFlight = new Map();
    // 进度监听器（供阅读器角标和设置页实时显示下载/分块进度）
    const progressListeners = new Set();
    // 串行 GPU 双优先级队列：前台展示（LIFO 优先当前页）始终优先于生图后后台预超分（FIFO 按剧情顺序）。
    const highQueue = [];
    const lowQueue = [];
    let running = false;

    const runtimeStats = {
        upscaledCount: 0,
        cacheHits: 0,
        lastElapsedMs: 0,
        lastSourceSize: '',
        lastOutputSize: '',
        lastModel: '',
        lastBackend: '',
        lastError: '',
        activeProgress: null,
        diskCount: 0,
        diskBytes: 0,
        downloadedModels: [],
    };

    function emitProgress(info) {
        runtimeStats.activeProgress = info || null;
        for (const fn of progressListeners) {
            try { fn(info || null); } catch { /* ignore */ }
        }
    }

    function getWebGlCapability() {
        if (!webglCap) {
            try { webglCap = probeWebGlFn(); }
            catch (error) { webglCap = { supported: false, backend: 'none', reason: error?.message || 'probe-failed', maxTextureSize: 0 }; }
        }
        return webglCap;
    }

    function ensureWebGpuProbe() {
        if (webgpuCap) return Promise.resolve(webgpuCap);
        if (!webgpuProbing) {
            webgpuProbing = Promise.resolve().then(() => probeWebGpuFn()).then((info) => {
                webgpuCap = info;
                return info;
            }, () => {
                webgpuCap = { supported: false, reason: 'probe-failed', maxBufferSize: 0, maxTexture2D: 0, isFallback: false };
                return webgpuCap;
            });
        }
        return webgpuProbing;
    }

    function ensureOnnxEngine() {
        if (!onnxEngine) onnxEngine = onnxEngineFactory(globalObject);
        return onnxEngine;
    }

    function deriveCacheKey(norm, source, assetUrl) {
        const rawUrl = String(assetUrl || '').trim();
        if (!rawUrl) return { key: '', persistent: false, ownedPath: '' };
        const spec = getOnnxModelSpec(norm.model);
        const scaleTag = spec && (spec.scale > 2 || spec.custom) ? norm.outputScale : '2x';
        const prefix = `${norm.model}:${scaleTag}`;
        const owned = mediaCache?.sourceId?.(rawUrl) || '';
        if (owned) {
            return { key: `${prefix}|owned:${normalizeImagePath(owned)}`, persistent: true, ownedPath: owned };
        }
        if (/^data:image\//i.test(rawUrl)) {
            return { key: `${prefix}|data:${imageFingerprint(rawUrl)}:${rawUrl.length}`, persistent: true, ownedPath: '' };
        }
        if (/^blob:/i.test(rawUrl)) {
            const logical = String(source || '').trim();
            return { key: `${prefix}|blob:${logical}|${rawUrl}`, persistent: false, ownedPath: '' };
        }
        return { key: `${prefix}|url:${normalizeImagePath(rawUrl)}`, persistent: true, ownedPath: '' };
    }

    function revokeEntry(entry) {
        if (entry?.url?.startsWith('blob:')) {
            try { globalObject.URL?.revokeObjectURL?.(entry.url); } catch { /* ignore */ }
        }
    }

    function trimMemory(protectKey = '') {
        if (memory.size <= memoryMaxCount && memoryBytes <= memoryBudget) return;
        const targetCount = memory.size > memoryMaxCount ? cacheLowWater(memoryMaxCount) : memoryMaxCount;
        const targetBytes = memoryBytes > memoryBudget ? Math.floor(memoryBudget * CACHE_LOW_WATER_RATIO) : memoryBudget;
        for (const [k, entry] of [...memory]) {
            if (memory.size <= targetCount && memoryBytes <= targetBytes) break;
            if (k === protectKey) continue;
            memory.delete(k);
            memoryBytes = Math.max(0, memoryBytes - entry.bytes);
            revokeEntry(entry);
        }
    }

    function rememberMemory(key, blob, meta = {}) {
        if (destroyed || !blob) return '';
        const existing = memory.get(key);
        if (existing) {
            memory.delete(key);
            memoryBytes = Math.max(0, memoryBytes - existing.bytes);
            revokeEntry(existing);
        }
        let url = '';
        if (typeof blob === 'string') {
            url = blob;
        } else if (typeof globalObject.URL?.createObjectURL === 'function') {
            url = globalObject.URL.createObjectURL(blob);
        }
        if (!url) return '';
        const bytes = typeof blob === 'string' ? blob.length * 2 : (Number(blob.size) || 0);
        const entry = {
            url,
            bytes,
            width: Number(meta.width) || 0,
            height: Number(meta.height) || 0,
            sourceWidth: Number(meta.sourceWidth) || 0,
            sourceHeight: Number(meta.sourceHeight) || 0,
            model: meta.model || '',
            usedAt: now(),
        };
        memory.set(key, entry);
        memoryBytes += bytes;
        trimMemory(key);
        return memory.has(key) ? url : '';
    }

    function peekMemory(key) {
        const entry = memory.get(key);
        if (!entry) return '';
        memory.delete(key);
        entry.usedAt = now();
        memory.set(key, entry);
        return entry.url;
    }

    function markSkipped(key, reason, ttlMs = SKIP_TTL_MS) {
        if (skipped.size > 256) {
            const oldest = skipped.keys().next().value;
            if (oldest !== undefined) skipped.delete(oldest);
        }
        skipped.set(key, { reason, expiresAt: now() + ttlMs });
    }

    function isSkipped(key) {
        const row = skipped.get(key);
        if (!row) return false;
        if (row.expiresAt <= now()) {
            skipped.delete(key);
            return false;
        }
        return true;
    }

    async function trimDisk() {
        if (!store || !diskBudget) return;
        try {
            const rows = await store.allMeta();
            let count = rows.length;
            let bytes = rows.reduce((sum, r) => sum + r.bytes, 0);
            runtimeStats.diskCount = count;
            runtimeStats.diskBytes = bytes;
            if (count <= diskMaxCount && bytes <= diskBudget) return;
            const targetCount = count > diskMaxCount ? cacheLowWater(diskMaxCount) : diskMaxCount;
            const targetBytes = bytes > diskBudget ? Math.floor(diskBudget * CACHE_LOW_WATER_RATIO) : diskBudget;
            const victims = [];
            for (const row of rows.sort((a, b) => a.usedAt - b.usedAt)) {
                if (count <= targetCount && bytes <= targetBytes) break;
                victims.push(row.key);
                count -= 1;
                bytes = Math.max(0, bytes - row.bytes);
            }
            if (victims.length) {
                await store.deleteMany(victims);
                runtimeStats.diskCount = count;
                runtimeStats.diskBytes = bytes;
            }
        } catch { /* ignore */ }
    }

    function drainQueue() {
        if (running || destroyed) return;
        const task = highQueue.length ? highQueue.pop() : lowQueue.shift();
        if (!task) return;
        running = true;
        Promise.resolve().then(() => task.run()).catch(() => {}).finally(() => {
            running = false;
            if ((highQueue.length || lowQueue.length) && !destroyed) drainQueue();
            else emitProgress(null);
        });
    }

    function enqueueGpu(work, { priority = 'normal', onTask } = {}) {
        return new Promise((resolve, reject) => {
            const task = {
                priority: priority === 'low' ? 'low' : 'normal',
                run: async () => {
                    try { resolve(await work()); }
                    catch (err) { reject(err); }
                },
                cancel: () => resolve(''),
            };
            const target = task.priority === 'low' ? lowQueue : highQueue;
            const limit = task.priority === 'low' ? 6 : 4;
            target.push(task);
            while (target.length > limit) {
                target.shift()?.cancel?.();
            }
            onTask?.({
                promote() {
                    if (task.priority !== 'low') return;
                    const idx = lowQueue.indexOf(task);
                    task.priority = 'normal';
                    if (idx >= 0) {
                        lowQueue.splice(idx, 1);
                        highQueue.push(task);
                        while (highQueue.length > 4) highQueue.shift()?.cancel?.();
                    }
                },
            });
            drainQueue();
        });
    }

    async function checkAnimatedUrl(assetUrl) {
        if (/\.gif(?:$|[?#])/i.test(assetUrl)) return true;
        if (/^data:image\/gif/i.test(assetUrl)) return true;
        if (/^data:image\/(?:webp|png)/i.test(assetUrl)) {
            const blob = dataUrlBlob(assetUrl, globalObject);
            return blob ? isAnimatedBlob(blob) : false;
        }
        if (/^blob:/i.test(assetUrl) && typeof globalObject.fetch === 'function') {
            try {
                const res = await globalObject.fetch(assetUrl);
                if (res?.ok) return isAnimatedBlob(await res.blob());
            } catch { /* ignore */ }
        }
        return false;
    }

    // 当「压缩预览图（WebP 0.82）」开启时，优先直读酒馆无损原图喂给超分模型，避免二次有损压缩吃掉发丝细节。
    async function loadSourceImageForUpscale(assetUrl, ownedPath, { signal } = {}) {
        if (mediaCache?.compressDisplay === true && isLocalServerMediaPath(ownedPath)
            && typeof globalObject.fetch === 'function' && typeof globalObject.URL?.createObjectURL === 'function') {
            let tempUrl = '';
            try {
                const res = await globalObject.fetch(`/${ownedPath.replace(/^\//, '')}`, { cache: 'no-store', signal });
                if (res?.ok) {
                    const blob = await res.blob();
                    if (blob && blob.size > 0) {
                        if (await isAnimatedBlob(blob)) return { animated: true, img: null };
                        tempUrl = globalObject.URL.createObjectURL(blob);
                        const img = await decodeImageForUpscale(globalObject, tempUrl, { signal });
                        globalObject.URL.revokeObjectURL(tempUrl);
                        return { animated: false, img };
                    }
                }
            } catch {
                if (tempUrl) {
                    try { globalObject.URL.revokeObjectURL(tempUrl); } catch { /* ignore */ }
                }
                if (signal?.aborted) throw new Error('upscale-aborted');
            }
        }
        if (await checkAnimatedUrl(assetUrl)) return { animated: true, img: null };
        const img = await decodeImageForUpscale(globalObject, assetUrl, { signal });
        return { animated: false, img };
    }

    async function runJob({ key, persistent, ownedPath, norm, source, assetUrl, jobEpoch, signal, priority, entry }) {
        // 1. 先查磁盘缓存（命中直接秒出，不触碰 GPU / 不下载模型）
        if (persistent && store) {
            try {
                const row = await store.get(key);
                if (destroyed || jobEpoch !== epoch || signal?.aborted) return '';
                if (row?.blob) {
                    const url = rememberMemory(key, row.blob, row);
                    if (url) {
                        runtimeStats.cacheHits += 1;
                        void store.touch(key, now()).catch(() => {});
                        return url;
                    }
                }
            } catch { /* 磁盘读失败继续现场超分 */ }
        }

        if (destroyed || jobEpoch !== epoch || signal?.aborted) return '';

        // 2. 串行执行（WebGL2 ArtCNN 或 ONNX WebGPU/WASM）
        return enqueueGpu(async () => {
            if (destroyed || jobEpoch !== epoch || signal?.aborted) return '';
            let img = null;
            const useOnnx = isOnnxUpscaleModel(norm.model);
            try {
                const loaded = await loadSourceImageForUpscale(assetUrl, ownedPath, { signal });
                if (destroyed || jobEpoch !== epoch || signal?.aborted) return '';
                if (loaded.animated) {
                    markSkipped(key, 'animated');
                    return '';
                }
                img = loaded.img;
                const width = img.naturalWidth || img.width || 0;
                const height = img.naturalHeight || img.height || 0;
                const dim = checkUpscaleDimensions(width, height);
                if (!dim.ok) {
                    markSkipped(key, dim.reason);
                    return '';
                }

                let result;
                if (useOnnx) {
                    const eng = ensureOnnxEngine();
                    result = await eng.upscaleImageToBlob(img, {
                        model: norm.model,
                        outputScale: norm.outputScale,
                        tileSize: norm.tileSize,
                        mirror: norm.mirror,
                        quality: 0.92,
                        signal,
                        onProgress: (info) => {
                            if (destroyed || jobEpoch !== epoch || signal?.aborted) return;
                            emitProgress({ ...info, source, model: norm.model, background: Boolean(entry?.background) });
                        },
                    });
                    void eng.listDownloadedModels().then((list) => { runtimeStats.downloadedModels = list; }).catch(() => {});
                } else {
                    if (!webglEngine) webglEngine = webglEngineFactory(globalObject);
                    result = await webglEngine.upscaleImageToBlob(img, {
                        model: norm.model,
                        quality: 0.92,
                        signal,
                    });
                    result.backend = 'webgl2';
                }

                emitProgress(null);
                if (destroyed || jobEpoch !== epoch || signal?.aborted) return '';
                const url = rememberMemory(key, result.blob, result);
                if (!url) return '';
                runtimeStats.upscaledCount += 1;
                runtimeStats.lastElapsedMs = result.elapsedMs;
                runtimeStats.lastSourceSize = `${result.sourceWidth}×${result.sourceHeight}`;
                runtimeStats.lastOutputSize = `${result.width}×${result.height}`;
                runtimeStats.lastModel = result.model;
                runtimeStats.lastBackend = result.backend || (useOnnx ? 'webgpu' : 'webgl2');
                runtimeStats.lastError = '';

                if (persistent && store) {
                    void store.put({
                        key,
                        blob: result.blob,
                        bytes: Number(result.blob.size) || 0,
                        width: result.width,
                        height: result.height,
                        sourceWidth: result.sourceWidth,
                        sourceHeight: result.sourceHeight,
                        model: result.model,
                        usedAt: now(),
                    }).then(() => trimDisk()).catch(() => {});
                }
                return url;
            } catch (error) {
                emitProgress(null);
                const msg = String(error?.message || error || 'upscale-failed');
                if (msg !== 'upscale-aborted') {
                    runtimeStats.lastError = msg;
                    markSkipped(key, msg, ERROR_TTL_MS);
                }
                return '';
            } finally {
                if (img) {
                    img.onload = null;
                    img.onerror = null;
                    img.src = '';
                }
            }
        }, {
            priority,
            onTask: (handle) => {
                if (!entry) return;
                entry.promoteTask = handle.promote;
                if (!entry.background) handle.promote();
            },
        });
    }

    function peek({ kind, source, assetUrl, settings, context = {} } = {}) {
        if (destroyed) return '';
        const norm = normalizeUpscaleSettings(settings);
        if (!isUpscaleKindEnabled(norm, kind)) return '';
        const env = checkUpscaleEnvironment(norm, readViewportContext(globalObject, context));
        if (!env.ok) return '';
        if (!isOnnxUpscaleModel(norm.model) && !getWebGlCapability().supported) return '';
        const { key } = deriveCacheKey(norm, source, assetUrl);
        if (!key) return '';
        return peekMemory(key);
    }

    function request({ kind, source, assetUrl, settings, context = {}, priority = 'normal', onReady } = {}) {
        if (destroyed) return { url: '', pending: false, status: 'destroyed' };
        const norm = normalizeUpscaleSettings(settings);
        if (!isUpscaleKindEnabled(norm, kind)) return { url: '', pending: false, status: 'disabled' };
        const env = checkUpscaleEnvironment(norm, readViewportContext(globalObject, context));
        if (!env.ok) return { url: '', pending: false, status: env.reason };
        const useOnnx = isOnnxUpscaleModel(norm.model);
        if (!useOnnx) {
            const cap = getWebGlCapability();
            if (!cap.supported) return { url: '', pending: false, status: cap.reason };
        } else {
            void ensureWebGpuProbe();
        }
        const { key, persistent, ownedPath } = deriveCacheKey(norm, source, assetUrl);
        if (!key) return { url: '', pending: false, status: 'no-key' };

        const hit = peekMemory(key);
        if (hit) {
            runtimeStats.cacheHits += 1;
            return { url: hit, pending: false, status: 'hit' };
        }
        if (isSkipped(key)) {
            return { url: '', pending: false, status: 'skipped' };
        }

        const existing = inFlight.get(key);
        if (existing) {
            if (priority !== 'low') {
                existing.background = false;
                existing.promoteTask?.();
            }
            if (typeof onReady === 'function') existing.waiters.add(onReady);
            return { url: '', pending: true, status: 'pending', promise: existing.promise };
        }

        const Abort = globalObject.AbortController || globalThis.AbortController;
        const controller = Abort ? new Abort() : null;
        const waiters = new Set();
        if (typeof onReady === 'function') waiters.add(onReady);
        const jobEpoch = epoch;
        const entry = {
            waiters,
            controller,
            background: priority === 'low',
            promoteTask: null,
            promise: null,
        };
        entry.promise = runJob({ key, persistent, ownedPath, norm, source, assetUrl, jobEpoch, signal: controller?.signal, priority, entry })
            .then((url) => {
                if (inFlight.get(key) === entry) inFlight.delete(key);
                if (url && !destroyed && jobEpoch === epoch) {
                    for (const fn of entry.waiters) {
                        try { fn(url, { key, source, assetUrl }); } catch { /* ignore */ }
                    }
                }
                entry.waiters.clear();
                return url;
            }, () => {
                if (inFlight.get(key) === entry) inFlight.delete(key);
                entry.waiters.clear();
                return '';
            });
        inFlight.set(key, entry);
        return { url: '', pending: true, status: 'queued', promise: entry.promise };
    }

    async function clearCache() {
        epoch += 1;
        while (highQueue.length) highQueue.shift()?.cancel?.();
        while (lowQueue.length) lowQueue.shift()?.cancel?.();
        for (const entry of inFlight.values()) {
            entry.controller?.abort();
            entry.waiters.clear();
        }
        inFlight.clear();
        skipped.clear();
        emitProgress(null);
        for (const entry of memory.values()) revokeEntry(entry);
        memory.clear();
        memoryBytes = 0;
        runtimeStats.diskCount = 0;
        runtimeStats.diskBytes = 0;
        if (store) {
            await store.clear().catch(() => {});
        }
        webglEngine?.releasePool?.();
    }

    async function evictKeyPrefix(prefix) {
        for (const [k, entry] of [...inFlight]) {
            if (!k.startsWith(prefix)) continue;
            entry.controller?.abort();
            entry.waiters.clear();
            inFlight.delete(k);
        }
        for (const [k, entry] of [...memory]) {
            if (!k.startsWith(prefix)) continue;
            memory.delete(k);
            memoryBytes = Math.max(0, memoryBytes - entry.bytes);
            revokeEntry(entry);
        }
        for (const k of [...skipped.keys()]) {
            if (k.startsWith(prefix)) skipped.delete(k);
        }
        if (store) {
            try {
                const rows = await store.allMeta();
                const targets = rows.filter((r) => r.key.startsWith(prefix)).map((r) => r.key);
                if (targets.length) await store.deleteMany(targets);
                const remain = rows.filter((r) => !r.key.startsWith(prefix));
                runtimeStats.diskCount = remain.length;
                runtimeStats.diskBytes = remain.reduce((sum, r) => sum + r.bytes, 0);
            } catch { /* ignore */ }
        }
    }

    async function importCustomModel(bytes, name) {
        const eng = ensureOnnxEngine();
        const result = await eng.importCustomModel(bytes, name);
        // 替换自定义模型时只淘汰旧 custom-onnx 缓存，保留其他官方模型已算好的高清缓存。
        await evictKeyPrefix('custom-onnx:');
        runtimeStats.lastError = '';
        runtimeStats.downloadedModels = typeof eng.listDownloadedModels === 'function'
            ? await eng.listDownloadedModels()
            : [];
        return result;
    }

    async function clearDownloadedModels() {
        skipped.clear();
        runtimeStats.lastError = '';
        if (onnxEngine) await onnxEngine.clearDownloadedModels();
        else if (globalObject.indexedDB) {
            const eng = ensureOnnxEngine();
            await eng.clearDownloadedModels();
        }
        runtimeStats.downloadedModels = [];
    }

    function subscribeProgress(fn) {
        if (typeof fn !== 'function') return () => {};
        progressListeners.add(fn);
        return () => progressListeners.delete(fn);
    }

    async function stats() {
        const [gpu] = await Promise.all([
            ensureWebGpuProbe(),
            store && !destroyed
                ? store.allMeta().then((rows) => {
                    runtimeStats.diskCount = rows.length;
                    runtimeStats.diskBytes = rows.reduce((sum, r) => sum + r.bytes, 0);
                }).catch(() => {})
                : Promise.resolve(),
            (onnxEngine || (globalObject.indexedDB && !destroyed))
                ? Promise.resolve(ensureOnnxEngine().listDownloadedModels?.()).then((list) => {
                    if (Array.isArray(list)) runtimeStats.downloadedModels = list;
                }).catch(() => {})
                : Promise.resolve(),
        ]);
        return {
            capability: getWebGlCapability(),
            webgpu: gpu,
            memory: { count: memory.size, bytes: memoryBytes, budget: memoryBudget },
            disk: { count: runtimeStats.diskCount, bytes: runtimeStats.diskBytes, budget: diskBudget },
            inFlight: inFlight.size,
            upscaledCount: runtimeStats.upscaledCount,
            cacheHits: runtimeStats.cacheHits,
            lastElapsedMs: runtimeStats.lastElapsedMs,
            lastSourceSize: runtimeStats.lastSourceSize,
            lastOutputSize: runtimeStats.lastOutputSize,
            lastModel: runtimeStats.lastModel,
            lastBackend: runtimeStats.lastBackend,
            lastError: runtimeStats.lastError,
            activeProgress: runtimeStats.activeProgress,
            downloadedModels: runtimeStats.downloadedModels,
        };
    }

    function syncStats() {
        void ensureWebGpuProbe();
        return {
            capability: getWebGlCapability(),
            webgpu: webgpuCap,
            memory: { count: memory.size, bytes: memoryBytes, budget: memoryBudget },
            disk: { count: runtimeStats.diskCount, bytes: runtimeStats.diskBytes, budget: diskBudget },
            inFlight: inFlight.size,
            upscaledCount: runtimeStats.upscaledCount,
            cacheHits: runtimeStats.cacheHits,
            lastElapsedMs: runtimeStats.lastElapsedMs,
            lastSourceSize: runtimeStats.lastSourceSize,
            lastOutputSize: runtimeStats.lastOutputSize,
            lastModel: runtimeStats.lastModel,
            lastBackend: runtimeStats.lastBackend,
            lastError: runtimeStats.lastError,
            activeProgress: runtimeStats.activeProgress,
            downloadedModels: runtimeStats.downloadedModels,
        };
    }

    async function destroy() {
        if (destroyed) return;
        destroyed = true;
        epoch += 1;
        while (highQueue.length) highQueue.shift()?.cancel?.();
        while (lowQueue.length) lowQueue.shift()?.cancel?.();
        for (const entry of inFlight.values()) {
            entry.controller?.abort();
            entry.waiters.clear();
        }
        inFlight.clear();
        skipped.clear();
        progressListeners.clear();
        runtimeStats.activeProgress = null;
        for (const entry of memory.values()) revokeEntry(entry);
        memory.clear();
        memoryBytes = 0;
        webglEngine?.destroy?.();
        webglEngine = null;
        if (onnxEngine) {
            await onnxEngine.destroy().catch(() => {});
            onnxEngine = null;
        }
        if (store) await store.close().catch(() => {});
    }

    return {
        peek,
        request,
        capability: getWebGlCapability,
        probeWebGpu: ensureWebGpuProbe,
        subscribeProgress,
        importCustomModel,
        clearDownloadedModels,
        clearCache,
        stats,
        syncStats,
        destroy,
    };
}
