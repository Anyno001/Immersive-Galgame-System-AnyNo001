import test from 'node:test';
import assert from 'node:assert/strict';

import { createFakeIndexedDB } from './helpers/fake-idb.js';
import { ARTCNN_MODELS, clearDecodedArtCnnModels, decodeArtCnnModel } from '../src/media/upscale/artcnn-weights.js';
import { normalizeUpscaleModel } from '../src/media/upscale/artcnn-webgl2.js';
import {
    buildModelDownloadUrls,
    inspectAndSanitizeOnnxBytes,
    isOnnxUpscaleModel,
    normalizeUpscaleModelId,
} from '../src/media/upscale/onnx-model-catalog.js';
import { createOnnxUpscaleEngine, resolveTileSize } from '../src/media/upscale/onnx-webgpu-engine.js';
import {
    checkUpscaleDimensions,
    checkUpscaleEnvironment,
    isUpscaleKindEnabled,
    normalizeUpscaleSettings,
} from '../src/media/upscale/upscale-settings.js';
import { createIdbUpscaleCacheStore } from '../src/media/upscale/upscale-cache-store.js';
import { attachAutoUpscaleBridge } from '../src/media/upscale/auto-upscale-bridge.js';
import { createImageUpscaleService } from '../src/media/image-upscale-service.js';
import { normalizePerformanceSettings, normalizeSettingsValue } from '../src/visual/igs-ui/settings-normalize.js';
import { performanceGroupCounts, renderPerformancePage } from '../src/visual/igs-ui/performance-settings-layout.js';
import { searchSettings } from '../src/visual/igs-ui/settings-search.js';

function createFakeImageEnv({ width = 1216, height = 832 } = {}) {
    let nextBlobId = 0;
    const revoked = [];
    const created = [];
    class FakeImage {
        set src(value) {
            this._src = value;
            if (!value) return;
            queueMicrotask(() => {
                if (value.includes('fail')) {
                    this.onerror?.(new Error('load-error'));
                    return;
                }
                this.naturalWidth = width;
                this.naturalHeight = height;
                this.width = width;
                this.height = height;
                this.onload?.();
            });
        }
        get src() { return this._src || ''; }
    }
    return {
        revoked,
        created,
        globalObject: {
            Image: FakeImage,
            AbortController,
            setTimeout,
            clearTimeout,
            URL: {
                createObjectURL(blob) {
                    const url = `blob:upscaled-${++nextBlobId}`;
                    created.push({ url, blob });
                    return url;
                },
                revokeObjectURL(url) {
                    revoked.push(url);
                },
            },
            location: { href: 'http://127.0.0.1:8000/' },
        },
    };
}

test('artcnn:weights-decode-and-constant-luma-fidelity', () => {
    clearDecodedArtCnnModels();
    for (const id of Object.keys(ARTCNN_MODELS)) {
        const m = decodeArtCnnModel(id);
        const g = m.groups;
        assert.equal(m.conv0.length, g);
        assert.equal(m.hidden.length, 5);
        assert.equal(m.conv6.length, 4 + g * 9 * 16);

        // 常量亮度输入 Y=0.5 经过 7 层卷积 + 长残差输出仍严格贴近 0.5（误差 < 0.001）
        const yVal = 0.5;
        const c0 = m.conv0.map((w) => {
            const r = [w[0], w[1], w[2], w[3]];
            for (let t = 0; t < 9; t += 1) {
                const o = 4 + t * 4;
                r[0] += w[o] * yVal; r[1] += w[o + 1] * yVal; r[2] += w[o + 2] * yVal; r[3] += w[o + 3] * yVal;
            }
            return r;
        });
        let cur = c0;
        for (let l = 0; l < 5; l += 1) {
            const relu = l < 4;
            cur = m.hidden[l].map((w) => {
                const r = [w[0], w[1], w[2], w[3]];
                for (let ig = 0; ig < g; ig += 1) {
                    const inp = cur[ig];
                    for (let t = 0; t < 9; t += 1) {
                        const o = 4 + (ig * 9 + t) * 16;
                        for (let row = 0; row < 4; row += 1) {
                            r[row] += w[o + row] * inp[0] + w[o + 4 + row] * inp[1] + w[o + 8 + row] * inp[2] + w[o + 12 + row] * inp[3];
                        }
                    }
                }
                return relu ? r.map((v) => Math.max(0, v)) : r;
            });
        }
        const skip = cur.map((vec, ig) => vec.map((x, k) => x + c0[ig][k]));
        const w6 = m.conv6;
        const out = [w6[0], w6[1], w6[2], w6[3]];
        for (let ig = 0; ig < g; ig += 1) {
            const inp = skip[ig];
            for (let t = 0; t < 9; t += 1) {
                const o = 4 + (ig * 9 + t) * 16;
                for (let row = 0; row < 4; row += 1) {
                    out[row] += w6[o + row] * inp[0] + w6[o + 4 + row] * inp[1] + w6[o + 8 + row] * inp[2] + w6[o + 12 + row] * inp[3];
                }
            }
        }
        for (const v of out) {
            assert.ok(Math.abs(v - yVal) < 0.001, `${id}: expected ~${yVal}, got ${v}`);
        }
    }
});

test('upscale:settings-and-guards', () => {
    const def = normalizeUpscaleSettings(null);
    assert.deepEqual(def, {
        enabled: false,
        cg: true,
        background: true,
        autoAfterGenerate: true,
        model: 'realesrgan-anime-6b',
        outputScale: '2x',
        tileSize: 'auto',
        mirror: 'auto',
        pcOnly: true,
    });
    assert.equal(normalizeUpscaleModel('unknown'), 'c4f32');
    assert.equal(normalizeUpscaleModel('c4f16'), 'c4f16');
    assert.equal(normalizeUpscaleModelId('unknown'), 'realesrgan-anime-6b');
    assert.equal(normalizeUpscaleModelId('realesrgan-anime-6b'), 'realesrgan-anime-6b');
    assert.equal(isOnnxUpscaleModel('realcugan-pro-2x'), true);
    assert.equal(isOnnxUpscaleModel('c4f32'), false);

    assert.equal(buildModelDownloadUrls('realesrgan-anime-6b', 'auto')[0].startsWith('https://hf-mirror.com/'), true);
    assert.equal(buildModelDownloadUrls('realesrgan-anime-6b', 'auto').length, 2);
    assert.deepEqual(buildModelDownloadUrls('realesrgan-anime-6b', 'hf-mirror').length, 1);
    assert.equal(buildModelDownloadUrls('realesrgan-anime-6b', 'huggingface')[0].startsWith('https://huggingface.co/'), true);
    assert.equal(resolveTileSize({ tileSize: 'auto', modelSpec: { scale: 4, defaultTile: 192 }, backend: 'webgpu', gpuInfo: { maxBufferSize: 128 * 1024 * 1024 }, deviceMemory: 8 }), 192);
    assert.equal(resolveTileSize({ tileSize: 'auto', modelSpec: { scale: 4, defaultTile: 192 }, backend: 'webgpu', gpuInfo: { maxBufferSize: 512 * 1024 * 1024 }, deviceMemory: 8 }), 256);
    assert.equal(resolveTileSize({ tileSize: 'auto', modelSpec: { scale: 2, defaultTile: 256 }, backend: 'wasm' }), 128);
    assert.equal(resolveTileSize({ tileSize: '384', modelSpec: { scale: 2, defaultTile: 256 }, backend: 'webgpu' }), 384);

    assert.equal(isUpscaleKindEnabled(def, 'cg'), false);
    assert.equal(isUpscaleKindEnabled({ ...def, enabled: true, background: false }, 'cg'), true);
    assert.equal(isUpscaleKindEnabled({ ...def, enabled: true, background: false }, 'background'), false);
    assert.equal(isUpscaleKindEnabled({ ...def, enabled: true }, 'sprite'), false);

    assert.equal(checkUpscaleEnvironment({ enabled: true, pcOnly: true }, { readerMode: 'mobile', renderQuality: 'normal' }).ok, false);
    assert.equal(checkUpscaleEnvironment({ enabled: true, pcOnly: true }, { readerMode: 'pc', renderQuality: 'low' }).ok, false);
    assert.equal(checkUpscaleEnvironment({ enabled: true, pcOnly: true }, { readerMode: 'pc', renderQuality: 'normal', viewportWidth: 1440, coarsePointer: false }).ok, true);
    assert.equal(checkUpscaleEnvironment({ enabled: true, pcOnly: false }, { readerMode: 'mobile', renderQuality: 'low' }).ok, true);

    assert.equal(checkUpscaleDimensions(1216, 832).ok, true);
    assert.equal(checkUpscaleDimensions(832, 1216).ok, true);
    assert.equal(checkUpscaleDimensions(1536, 640).ok, true);
    assert.equal(checkUpscaleDimensions(1920, 1080).ok, false);
    assert.equal(checkUpscaleDimensions(48, 48).ok, false);
});

test('upscale:service-disabled-zero-work-and-caches-non-destructively', async () => {
    const env = createFakeImageEnv({ width: 1216, height: 832 });
    const idb = createFakeIndexedDB();
    let engineCreated = 0;
    let engineCalls = 0;
    let ownedMap = new Map([['blob:cg-1', 'user/images/igs-media/hash-aaa.png']]);
    const fakeMediaCache = { sourceId: (url) => ownedMap.get(url) || '' };

    const service = createImageUpscaleService(env.globalObject, {
        mediaCache: fakeMediaCache,
        store: createIdbUpscaleCacheStore(idb),
        probe: () => ({ supported: true, backend: 'webgl2', reason: 'ok', maxTextureSize: 8192 }),
        createEngine: () => {
            engineCreated += 1;
            return {
                async upscaleImageToBlob(img, { model }) {
                    engineCalls += 1;
                    return {
                        blob: { size: 512000, type: 'image/webp', tag: `${model}:${img.width}x${img.height}` },
                        width: img.width * 2,
                        height: img.height * 2,
                        sourceWidth: img.width,
                        sourceHeight: img.height,
                        model,
                        elapsedMs: 42,
                    };
                },
                releasePool() {},
                destroy() {},
            };
        },
    });

    // 默认关闭时不建引擎、不超分
    const off = service.request({ kind: 'cg', source: 'igs-cg:1', assetUrl: 'blob:cg-1', settings: { enabled: false } });
    assert.equal(off.status, 'disabled');
    assert.equal(engineCreated, 0);

    // 开启后异步超分并回调 onReady
    const readyUrls = [];
    const req1 = service.request({
        kind: 'cg',
        source: 'igs-cg:1',
        assetUrl: 'blob:cg-1',
        settings: { enabled: true, cg: true, model: 'c4f32', pcOnly: true },
        context: { readerMode: 'pc', renderQuality: 'normal', viewportWidth: 1920, coarsePointer: false },
        onReady: (url) => readyUrls.push(url),
    });
    assert.equal(req1.pending, true);
    const upUrl1 = await req1.promise;
    assert.ok(upUrl1.startsWith('blob:upscaled-'));
    assert.deepEqual(readyUrls, [upUrl1]);
    assert.equal(engineCalls, 1);

    // 同一张再次请求直接同步命中内存缓存
    const hit = service.request({
        kind: 'cg',
        source: 'igs-cg:1',
        assetUrl: 'blob:cg-1',
        settings: { enabled: true, cg: true, model: 'c4f32', pcOnly: true },
        context: { readerMode: 'pc', renderQuality: 'normal', viewportWidth: 1920, coarsePointer: false },
    });
    assert.equal(hit.status, 'hit');
    assert.equal(hit.url, upUrl1);
    assert.equal(engineCalls, 1);

    // CG 重画换新文件哈希后自动重新超分，不返回旧图
    ownedMap.set('blob:cg-1-rerolled', 'user/images/igs-media/hash-bbb.png');
    const rerolled = service.request({
        kind: 'cg',
        source: 'igs-cg:1',
        assetUrl: 'blob:cg-1-rerolled',
        settings: { enabled: true, cg: true, model: 'c4f32', pcOnly: true },
        context: { readerMode: 'pc', renderQuality: 'normal', viewportWidth: 1920, coarsePointer: false },
    });
    const upUrl2 = await rerolled.promise;
    assert.notEqual(upUrl2, upUrl1);
    assert.equal(engineCalls, 2);

    // 清理缓存释放所有 Blob URL
    await service.clearCache();
    assert.ok(env.revoked.includes(upUrl1));
    assert.ok(env.revoked.includes(upUrl2));
    await service.destroy();
});

test('upscale:skips-already-hd-images', async () => {
    const env = createFakeImageEnv({ width: 1920, height: 1080 });
    let engineCalls = 0;
    const service = createImageUpscaleService(env.globalObject, {
        store: null,
        probe: () => ({ supported: true, backend: 'webgl2', reason: 'ok', maxTextureSize: 8192 }),
        createEngine: () => ({
            async upscaleImageToBlob() { engineCalls += 1; throw new Error('should-not-run'); },
            releasePool() {},
            destroy() {},
        }),
    });
    const req = service.request({
        kind: 'background',
        source: './backgrounds/hd.webp',
        assetUrl: './backgrounds/hd.webp',
        settings: { enabled: true, background: true, pcOnly: false },
    });
    const out = await req.promise;
    assert.equal(out, '');
    assert.equal(engineCalls, 0);
    // 二次请求直接走冷却跳过
    const req2 = service.request({
        kind: 'background',
        source: './backgrounds/hd.webp',
        assetUrl: './backgrounds/hd.webp',
        settings: { enabled: true, background: true, pcOnly: false },
    });
    assert.equal(req2.status, 'skipped');
    await service.destroy();
});

test('upscale:settings-normalization-ui-and-search', () => {
    const perf = normalizePerformanceSettings({});
    assert.equal(perf.upscale.enabled, false);
    assert.equal(perf.upscale.model, 'realesrgan-anime-6b');
    assert.equal(perf.upscale.outputScale, '2x');
    assert.equal(perf.upscale.tileSize, 'auto');
    assert.equal(perf.upscale.mirror, 'auto');
    assert.equal(normalizeSettingsValue('readerSettings.performance.upscale.enabled', 'true'), true);
    assert.equal(normalizeSettingsValue('readerSettings.performance.upscale.model', 'realesrgan-anime-6b'), 'realesrgan-anime-6b');
    assert.equal(normalizeSettingsValue('readerSettings.performance.upscale.outputScale', 'native'), 'native');
    assert.equal(normalizeSettingsValue('readerSettings.performance.upscale.tileSize', '256'), '256');
    assert.equal(normalizeSettingsValue('readerSettings.performance.upscale.mirror', 'hf-mirror'), 'hf-mirror');

    const readerOff = { performance: perf };
    const countsOff = performanceGroupCounts(readerOff);
    const readerOn = { performance: { ...perf, upscale: { ...perf.upscale, enabled: true, model: 'realesrgan-anime-6b' } } };
    const countsOn = performanceGroupCounts(readerOn);
    assert.equal(countsOn.stage.on, countsOff.stage.on + 1);
    assert.equal(countsOn.stage.total, countsOff.stage.total);

    const html = renderPerformancePage('stage', readerOn, {
        upscaleStats: {
            capability: { supported: true, backend: 'webgl2' },
            webgpu: { supported: true },
            memory: { count: 1, bytes: 600000 },
            disk: { count: 2, bytes: 1200000 },
            lastSourceSize: '1216×832',
            lastOutputSize: '2432×1664',
            lastElapsedMs: 2140,
            lastBackend: 'webgpu',
        },
    }, () => true);
    assert.ok(html.includes('readerSettings.performance.upscale.enabled'));
    assert.ok(html.includes('readerSettings.performance.upscale.cg'));
    assert.ok(html.includes('readerSettings.performance.upscale.background'));
    assert.ok(html.includes('readerSettings.performance.upscale.model'));
    assert.ok(html.includes('readerSettings.performance.upscale.outputScale'));
    assert.ok(html.includes('readerSettings.performance.upscale.tileSize'));
    assert.ok(html.includes('readerSettings.performance.upscale.mirror'));
    assert.ok(html.includes('upscale-cache-clear'));
    assert.ok(html.includes('upscale-import-model'));
    assert.ok(html.includes('upscale-models-clear'));
    assert.ok(html.includes('2432×1664'));
    assert.ok(html.includes('WEBGPU'));

    const results = searchSettings('Real-CUGAN');
    assert.ok(results.some((r) => r.id === 'image-upscale' && r.target?.page === 'perf-stage'));
});

test('upscale:onnx-routing-progress-and-lossless-source-fetch', async () => {
    const env = createFakeImageEnv({ width: 1216, height: 832 });
    const fetchedUrls = [];
    env.globalObject.fetch = async (url) => {
        fetchedUrls.push(url);
        return {
            ok: true,
            async blob() {
                return { size: 123456, type: 'image/png', slice: () => ({ async arrayBuffer() { return new ArrayBuffer(16); } }) };
            },
        };
    };
    const fakeMediaCache = {
        compressDisplay: true,
        sourceId: (url) => (url === 'blob:preview-cg' ? 'user/images/igs-media/lossless-sha.png' : ''),
    };
    let onnxCalls = 0;
    const progressSeen = [];
    const service = createImageUpscaleService(env.globalObject, {
        mediaCache: fakeMediaCache,
        store: null,
        probeWebGpu: async () => ({ supported: true, maxBufferSize: 512 * 1024 * 1024 }),
        createOnnxEngine: () => ({
            async upscaleImageToBlob(img, opts) {
                onnxCalls += 1;
                opts.onProgress?.({ stage: 'infer', done: 1, total: 2, message: 'AI 超分中 1/2' });
                return {
                    blob: { size: 700000, type: 'image/webp' },
                    width: img.width * 2,
                    height: img.height * 2,
                    sourceWidth: img.width,
                    sourceHeight: img.height,
                    model: opts.model,
                    backend: 'webgpu',
                    elapsedMs: 1850,
                };
            },
            async listDownloadedModels() { return [{ id: 'realesrgan-anime-6b', name: 'RealESRGAN anime 6B', bytes: 9023048 }]; },
            async clearDownloadedModels() {},
            async destroy() {},
        }),
    });

    const off = service.subscribeProgress((info) => progressSeen.push(info));
    const req = service.request({
        kind: 'cg',
        source: 'igs-cg:1',
        assetUrl: 'blob:preview-cg',
        settings: { enabled: true, cg: true, model: 'realesrgan-anime-6b', outputScale: '2x', pcOnly: false },
    });
    const outUrl = await req.promise;
    off();
    assert.ok(outUrl.startsWith('blob:upscaled-'));
    assert.equal(onnxCalls, 1);
    // 确认在 compressDisplay=true 时自动绕过 WebP 0.82 预览，直接拉取无损 PNG 原图！
    assert.equal(fetchedUrls[0], '/user/images/igs-media/lossless-sha.png');
    assert.ok(progressSeen.some((p) => p && p.message === 'AI 超分中 1/2'));
    assert.equal(progressSeen[progressSeen.length - 1], null);
    const st = await service.stats();
    assert.equal(st.lastBackend, 'webgpu');
    assert.equal(st.downloadedModels.length, 1);
    await service.destroy();
});

test('upscale:onnx-dim-param-sanitizer-fixes-colliding-names', () => {
    // 构造一个极简合法 ONNX ModelProto：input 和 output 的动态维都叫 "height"
    const enc = new TextEncoder();
    const fieldBytes = (num, bytes) => Uint8Array.from([(num << 3) | 2, bytes.length, ...bytes]);
    const fieldVarint = (num, v) => Uint8Array.from([(num << 3) | 0, v]);
    const concat = (...arrs) => {
        const out = new Uint8Array(arrs.reduce((s, a) => s + a.length, 0));
        let o = 0;
        for (const a of arrs) { out.set(a, o); o += a.length; }
        return out;
    };
    const makeValueInfo = (name, dimName) => {
        const dim = fieldBytes(2, enc.encode(dimName)); // dim_param
        const shape = fieldBytes(1, dim);
        const tensorType = concat(fieldVarint(1, 1), fieldBytes(2, shape)); // float32
        const typeProto = fieldBytes(1, tensorType);
        return concat(fieldBytes(1, enc.encode(name)), fieldBytes(2, typeProto));
    };
    const graph = concat(
        fieldBytes(11, makeValueInfo('input', 'height')),
        fieldBytes(12, makeValueInfo('output', 'height')),
    );
    const model = fieldBytes(7, graph);
    const inspected = inspectAndSanitizeOnnxBytes(model);
    assert.equal(inspected.patched, 1);
    assert.equal(inspected.imageInputName, 'input');
    assert.equal(inspected.imageOutputName, 'output');
    // 再次检查已修补后的字节：不再有冲突
    const again = inspectAndSanitizeOnnxBytes(inspected.bytes);
    assert.equal(again.patched, 0);
    assert.notEqual(again.inputs[0].dims[0], again.outputs[0].dims[0]);
});

test('upscale:reuses-persisted-idb-cache-across-service-restarts', async () => {
    const idb = createFakeIndexedDB();
    const env1 = createFakeImageEnv({ width: 1216, height: 832 });
    const fakeMediaCache = { sourceId: (url) => (url === 'blob:bg-1' ? 'user/images/igs-media/bg-sha.png' : '') };
    let calls = 0;
    const makeService = (env) => createImageUpscaleService(env.globalObject, {
        mediaCache: fakeMediaCache,
        store: createIdbUpscaleCacheStore(idb),
        probe: () => ({ supported: true, backend: 'webgl2', reason: 'ok', maxTextureSize: 8192 }),
        createEngine: () => ({
            async upscaleImageToBlob(img, { model }) {
                calls += 1;
                return { blob: { size: 420000, type: 'image/webp' }, width: img.width * 2, height: img.height * 2, sourceWidth: img.width, sourceHeight: img.height, model, elapsedMs: 35 };
            },
            releasePool() {},
            destroy() {},
        }),
    });

    const s1 = makeService(env1);
    const r1 = s1.request({
        kind: 'background',
        source: 'igs-gen:bg1',
        assetUrl: 'blob:bg-1',
        settings: { enabled: true, background: true, model: 'c4f32', pcOnly: false },
    });
    assert.ok((await r1.promise).startsWith('blob:upscaled-'));
    assert.equal(calls, 1);
    // 等待异步落盘完成
    await new Promise((r) => setTimeout(r, 20));
    await s1.destroy();

    const env2 = createFakeImageEnv({ width: 1216, height: 832 });
    const s2 = makeService(env2);
    const r2 = s2.request({
        kind: 'background',
        source: 'igs-gen:bg1',
        assetUrl: 'blob:bg-1',
        settings: { enabled: true, background: true, model: 'c4f32', pcOnly: false },
    });
    const url2 = await r2.promise;
    assert.ok(url2.startsWith('blob:upscaled-'));
    assert.equal(calls, 1, 'second session should hit IndexedDB without re-running GPU');
    const st = await s2.stats();
    assert.equal(st.disk.count, 1);
    await s2.destroy();
});

test('upscale:import-custom-model-invalidates-only-custom-cache', async () => {
    const idb = createFakeIndexedDB();
    const env = createFakeImageEnv({ width: 1216, height: 832 });
    const fakeMediaCache = { sourceId: (url) => (url === 'blob:cg-1' ? 'user/images/igs-media/cg-custom.png' : '') };
    let customGen = 1;
    let customCalls = 0;
    let officialCalls = 0;

    const service = createImageUpscaleService(env.globalObject, {
        mediaCache: fakeMediaCache,
        store: createIdbUpscaleCacheStore(idb),
        probeWebGpu: async () => ({ supported: true, reason: 'ok', maxBufferSize: 512 * 1024 * 1024, maxTexture2D: 8192, isFallback: false }),
        createOnnxEngine: () => ({
            async upscaleImageToBlob(img, { model }) {
                if (model === 'custom-onnx') customCalls += 1;
                else officialCalls += 1;
                return {
                    blob: { size: 300000, type: 'image/webp', tag: `${model}:v${customGen}` },
                    width: img.width * 2,
                    height: img.height * 2,
                    sourceWidth: img.width,
                    sourceHeight: img.height,
                    model,
                    backend: 'webgpu',
                    elapsedMs: 50,
                };
            },
            async importCustomModel(bytes, name) {
                customGen += 1;
                return { ok: true, name, bytes: bytes.byteLength, patched: 0 };
            },
            async listDownloadedModels() {
                return [{ id: 'custom-onnx', name: `custom-v${customGen}.onnx`, bytes: 2048 }];
            },
            async clearDownloadedModels() {},
            async destroy() {},
        }),
    });

    const rCustom1 = await service.request({
        kind: 'cg',
        source: 'igs-cg:1',
        assetUrl: 'blob:cg-1',
        settings: { enabled: true, cg: true, model: 'custom-onnx', outputScale: '2x', pcOnly: false },
    }).promise;
    const rOfficial1 = await service.request({
        kind: 'cg',
        source: 'igs-cg:1',
        assetUrl: 'blob:cg-1',
        settings: { enabled: true, cg: true, model: 'realesrgan-anime-6b', outputScale: '2x', pcOnly: false },
    }).promise;
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(customCalls, 1);
    assert.equal(officialCalls, 1);

    // 重新导入新自定义模型：custom-onnx 缓存失效，但官方模型缓存保留
    await service.importCustomModel(new Uint8Array(2048), 'new-model.onnx');
    assert.ok(env.revoked.includes(rCustom1));
    assert.equal(env.revoked.includes(rOfficial1), false);

    const officialHit = service.request({
        kind: 'cg',
        source: 'igs-cg:1',
        assetUrl: 'blob:cg-1',
        settings: { enabled: true, cg: true, model: 'realesrgan-anime-6b', outputScale: '2x', pcOnly: false },
    });
    assert.equal(officialHit.status, 'hit');
    assert.equal(officialHit.url, rOfficial1);

    const rCustom2 = await service.request({
        kind: 'cg',
        source: 'igs-cg:1',
        assetUrl: 'blob:cg-1',
        settings: { enabled: true, cg: true, model: 'custom-onnx', outputScale: '2x', pcOnly: false },
    }).promise;
    assert.notEqual(rCustom2, rCustom1);
    assert.equal(customCalls, 2);
    await service.destroy();
});

test('upscale:onnx-webgpu-first-tile-error-falls-back-to-wasm', async () => {
    const createdProviders = [];
    const probeShapes = [];
    class FakeTensor {
        constructor(type, data, dims) {
            this.type = type;
            this.data = data;
            this.dims = dims;
        }
        dispose() {}
    }
    const fakeOrt = {
        Tensor: FakeTensor,
        InferenceSession: {
            async create(_bytes, opts) {
                const ep = opts.executionProviders[0];
                createdProviders.push(ep);
                return {
                    inputNames: ['input'],
                    outputNames: ['output'],
                    async run(feeds) {
                        const inp = feeds.input;
                        probeShapes.push({ ep, dims: inp.dims });
                        if (ep === 'webgpu') throw new Error('webgpu-driver-shader-crash');
                        const [, , h, w] = inp.dims;
                        return {
                            output: new FakeTensor('float32', new Float32Array(3 * (h * 4) * (w * 4)).fill(0.5), [1, 3, h * 4, w * 4]),
                        };
                    },
                    async release() {},
                };
            },
        },
    };
    const fakeDoc = {
        createElement() {
            return {
                width: 0,
                height: 0,
                getContext() {
                    return {
                        drawImage() {},
                        getImageData: (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
                        createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
                        putImageData() {},
                    };
                },
                toBlob(cb, mime) {
                    cb({ size: 12345, type: mime || 'image/webp' });
                },
            };
        },
    };
    const memModels = new Map([['realesrgan-anime-6b', { bytes: new Uint8Array(1024), name: 'RealESRGAN anime 6B' }]]);
    const engine = createOnnxUpscaleEngine(
        { document: fakeDoc, setTimeout, clearTimeout, AbortController },
        {
            modelStore: {
                async get(id) { return memModels.get(id) || null; },
                async put() {},
                async listMeta() { return []; },
                async clear() {},
                async close() {},
            },
            loadOrt: async () => fakeOrt,
            probeGpu: async () => ({ supported: true, reason: 'ok', maxBufferSize: 512 * 1024 * 1024, maxTexture2D: 8192, isFallback: false }),
        },
    );

    // 1. 首次在 WebGPU 推理首块失败时，自动无缝回退到 WASM 完成超分
    const res = await engine.upscaleImageToBlob({ naturalWidth: 64, naturalHeight: 64 }, { model: 'realesrgan-anime-6b', outputScale: '2x' });
    assert.deepEqual(createdProviders, ['webgpu', 'wasm']);
    assert.equal(res.backend, 'wasm');
    assert.equal(res.width, 128);
    assert.equal(res.height, 128);

    // 2. 后续再跑新图不再重复撞 WebGPU 故障，直接复用 WASM 会话
    const res2 = await engine.upscaleImageToBlob({ naturalWidth: 64, naturalHeight: 64 }, { model: 'realesrgan-anime-6b', outputScale: '2x' });
    assert.deepEqual(createdProviders, ['webgpu', 'wasm']);
    assert.equal(res2.backend, 'wasm');
    await engine.destroy();
});

test('upscale:priority-queue-preempts-and-promotes-background-jobs', async () => {
    const env = createFakeImageEnv({ width: 1216, height: 832 });
    const owned = new Map([
        ['blob:bg-1', 'user/images/igs-media/bg1.png'],
        ['blob:bg-2', 'user/images/igs-media/bg2.png'],
        ['blob:bg-3', 'user/images/igs-media/bg3.png'],
        ['blob:fg-1', 'user/images/igs-media/fg1.png'],
    ]);
    const order = [];
    const gates = [];
    const service = createImageUpscaleService(env.globalObject, {
        mediaCache: { sourceId: (url) => owned.get(url) || '' },
        store: null,
        probe: () => ({ supported: true, backend: 'webgl2', reason: 'ok', maxTextureSize: 8192 }),
        createEngine: () => ({
            async upscaleImageToBlob(img, { model }) {
                const tag = img.src;
                order.push(tag);
                await new Promise((resolve) => gates.push(resolve));
                return {
                    blob: { size: 200000, type: 'image/webp' },
                    width: img.width * 2,
                    height: img.height * 2,
                    sourceWidth: img.width,
                    sourceHeight: img.height,
                    model,
                    elapsedMs: 10,
                };
            },
            releasePool() {},
            destroy() {},
        }),
    });

    const settings = { enabled: true, cg: true, background: true, model: 'c4f32', pcOnly: false };
    // 先入队 3 个低优先级后台预超分任务（第 1 个立即开始执行，2/3 在 lowQueue 等待）
    const pBg1 = service.request({ kind: 'cg', source: 'cg:1', assetUrl: 'blob:bg-1', settings, priority: 'low' }).promise;
    const pBg2 = service.request({ kind: 'cg', source: 'cg:2', assetUrl: 'blob:bg-2', settings, priority: 'low' }).promise;
    const pBg3 = service.request({ kind: 'cg', source: 'cg:3', assetUrl: 'blob:bg-3', settings, priority: 'low' }).promise;
    await new Promise((r) => setTimeout(r, 15));
    assert.deepEqual(order, ['blob:bg-1']);

    // 前台请求一个新图 fg-1，以及玩家刚好翻到了正在 lowQueue 排队的 bg-3 -> 两者都应抢在 bg-2 前面执行，且 bg-3 不重复计算
    const fgReady = [];
    const pFg1 = service.request({ kind: 'cg', source: 'cg:fg', assetUrl: 'blob:fg-1', settings, priority: 'normal' }).promise;
    const pBg3Promoted = service.request({
        kind: 'cg',
        source: 'cg:3',
        assetUrl: 'blob:bg-3',
        settings,
        priority: 'normal',
        onReady: (url) => fgReady.push(url),
    });
    assert.equal(pBg3Promoted.status, 'pending');

    while (order.length < 4 || gates.length > 0) {
        const next = gates.shift();
        if (next) next();
        await new Promise((r) => setTimeout(r, 10));
    }
    const [u1, u2, u3, uFg] = await Promise.all([pBg1, pBg2, pBg3, pFg1]);
    assert.ok(u1 && u2 && u3 && uFg);
    assert.deepEqual(fgReady, [u3]);
    // highQueue LIFO：最后请求的 bg-3 最先插队，然后是 fg-1，最后才回到 lowQueue 的 bg-2
    assert.deepEqual(order, ['blob:bg-1', 'blob:bg-3', 'blob:fg-1', 'blob:bg-2']);
    await service.destroy();
});

test('upscale:auto-upscale-bridge-triggers-after-cg-and-background-generation', async () => {
    const handlers = new Map();
    const events = {
        on(name, fn) {
            if (!handlers.has(name)) handlers.set(name, new Set());
            handlers.get(name).add(fn);
            return () => handlers.get(name)?.delete(fn);
        },
        emit(name, payload) {
            for (const fn of [...(handlers.get(name) || [])]) fn(payload);
        },
    };
    const requests = [];
    let settings = { enabled: true, cg: true, background: true, autoAfterGenerate: true, model: 'realesrgan-anime-6b', pcOnly: true };
    const urls = new Map([
        ['c1|10|0|1', 'blob:cg-10-1'],
        ['igs-gen:bg-1', 'blob:bg-1'],
    ]);
    let resolveCompressedBg = null;
    const dispose = attachAutoUpscaleBridge({
        events,
        upscaler: { request: (req) => { requests.push(req); return { url: '', pending: true, status: 'queued' }; } },
        mediaCache: {
            peek: () => '',
            load: (key) => {
                if (key === 'asset:bg-compressed') {
                    return new Promise((r) => { resolveCompressedBg = r; });
                }
                return Promise.resolve('');
            },
        },
        getIllustrationUrl: ({ chatId, messageId, swipeId, slot }) => urls.get(`${chatId}|${messageId}|${swipeId}|${slot}`) || '',
        resolveAssetUrl: (ref) => urls.get(ref) || '',
        getUpscaleSettings: () => settings,
        getUpscaleContext: () => ({ readerMode: 'pc', renderQuality: 'normal' }),
        illustrationUpdatedEvent: 'igs:illustration-updated',
        assetUpdatedEvent: 'igs:generated-asset-updated',
    });

    // 1. 新 CG 生成完成 -> 自动以 low 优先级触发超分
    events.emit('igs:illustration-updated', { chatId: 'c1', messageId: 10, swipeId: 0, slot: 1, generated: true });
    assert.equal(requests.length, 1);
    assert.equal(requests[0].kind, 'cg');
    assert.equal(requests[0].assetUrl, 'blob:cg-10-1');
    assert.equal(requests[0].priority, 'low');

    // 2. 普通 hydrate / 删除通知（无 generated: true）不重复触发
    events.emit('igs:illustration-updated', { chatId: 'c1', messageId: 10, swipeId: 0, slot: 1 });
    assert.equal(requests.length, 1);

    // 3. 新背景生成完成 -> 自动以 low 优先级触发超分
    events.emit('igs:generated-asset-updated', { reason: 'generated', assetType: 'background', imageId: 'bg-1' });
    assert.equal(requests.length, 2);
    assert.equal(requests[1].kind, 'background');
    assert.equal(requests[1].assetUrl, 'blob:bg-1');
    assert.equal(requests[1].priority, 'low');

    // 4. 新立绘生成完成 -> 严格跳过，绝不超分立绘
    events.emit('igs:generated-asset-updated', { reason: 'generated', assetType: 'sprite', imageId: 'sp-1' });
    assert.equal(requests.length, 2);

    // 5. 开启压缩预览图时背景异步编码完成 -> 等待后自动补触发
    events.emit('igs:generated-asset-updated', { reason: 'generated', assetType: 'background', imageId: 'bg-compressed' });
    assert.equal(requests.length, 2);
    resolveCompressedBg('blob:bg-compressed');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(requests.length, 3);
    assert.equal(requests[2].assetUrl, 'blob:bg-compressed');

    // 6. 关闭 autoAfterGenerate 或关闭总开关 -> 不再触发
    settings = { ...settings, autoAfterGenerate: false };
    events.emit('igs:illustration-updated', { chatId: 'c1', messageId: 10, swipeId: 0, slot: 1, generated: true });
    assert.equal(requests.length, 3);

    settings = { ...settings, autoAfterGenerate: true, enabled: false };
    events.emit('igs:generated-asset-updated', { reason: 'generated', assetType: 'background', imageId: 'bg-1' });
    assert.equal(requests.length, 3);

    dispose();
});
