import { createMediaLeaseScope } from '../../media/media-lease-scope.js';
import { localImageCacheFor } from '../../media/tavern-image-cache.js';
import { hashString } from './seed-random.js';
import { classifyMapPlace, detectMapTheme, resolveMapScale } from './place-semantics.js';
import { generateCitySteps } from './city.js';
import { generateInteriorSteps, renderInteriorSteps } from './interior.js';
import { renderCitySteps, renderLightSteps } from './render-canvas.js';
import { MAP_DEFAULT_VARIANT, resolveTimePalette } from './themes.js';
import { ATLAS_CANVAS_HEIGHT, ATLAS_CANVAS_WIDTH, buildGrowingAtlasState, resolveAtlasWorldview } from './world-atlas-field.js';
import { renderWorldAtlasSteps } from './world-atlas-canvas.js';
import { recoverOperation } from '../../storage/automatic-recovery.js';

// 升级生成算法或画风时加一，旧缓存与旧种子序列随之失效。
export const MAP_GEN_VERSION = 8;
export const MAP_GEN_WORLD = Object.freeze({ width: 1600, height: 900 });
export { ATLAS_CANVAS_WIDTH, ATLAS_CANVAS_HEIGHT };

const round4 = value => Math.round(Number(value) * 10000) / 10000;

// 生成输入取指针列表（含自动排位/手动微调标记）；缓存键覆盖种子、地点签名、世界观、配色款式与尺度。
export function buildMapGenInput(options = {}) {
    const width = options.width || MAP_GEN_WORLD.width;
    const height = options.height || MAP_GEN_WORLD.height;
    const points = (options.points || []).map((point, index) => ({
        id: String(point.id ?? index),
        name: String(point.name ?? ''),
        description: String(point.description ?? ''),
        x: round4(point.x),
        y: round4(point.y),
        auto: Boolean(point.auto),
        manual: Boolean(point.manual),
        category: classifyMapPlace(point.name, point.description),
    }));
    const palette = options.palette === 'auto'
        ? resolveTimePalette(options.time, 'auto')
        : (options.palette || MAP_DEFAULT_VARIANT);
    const scale = options.scale || resolveMapScale(options.parentName, points.map(point => point.name));
    const theme = options.theme || detectMapTheme(options.themeTexts || points.flatMap(point => [point.name, point.description]));
    const seed = hashString([MAP_GEN_VERSION, options.chatId, options.tableUid, options.parentId, options.salt || 0].map(part => String(part ?? '')).join('\u0001'));
    const signature = hashString(points.map(point => [point.id, point.name, point.category, point.x, point.y, point.auto ? 1 : 0, point.manual ? 1 : 0].join('|')).join(';'));
    const kind = scale === 'interior' ? 'interior' : 'city';
    return {
        kind, key: `${kind}:${seed}:${signature}:${theme}:${palette}:${scale}:${width}x${height}`,
        seed, scale, theme, palette, width, height, points,
    };
}

// 随探索生长的手绘水彩大地图输入构造器：同步产出防落水世界坐标、渐进画幅与朱砂行迹几何
export function buildAtlasGenInput(options = {}) {
    const width = ATLAS_CANVAS_WIDTH;
    const height = ATLAS_CANVAS_HEIGHT;
    const rawPoints = (options.points || []).map((point, index) => ({
        id: String(point.id ?? index),
        name: String(point.name ?? ''),
        description: String(point.description ?? ''),
        x: Number.isFinite(point.x) ? round4(point.x) : null,
        y: Number.isFinite(point.y) ? round4(point.y) : null,
        auto: Boolean(point.auto),
        manual: Boolean(point.manual),
        rumor: Boolean(point.rumor),
        dir: point.dir || '',
        span: point.span || '',
        distance: point.distance || '',
        from: point.from || '',
    }));
    const scale = resolveMapScale(options.parentName, rawPoints.map(p => p.name));
    const worldview = resolveAtlasWorldview({
        worldview: options.worldview || '',
        texts: options.themeTexts || rawPoints.flatMap(p => [p.name, p.description]),
    });
    const seed = hashString([MAP_GEN_VERSION, 'atlas', options.chatId, options.tableUid, options.parentId, options.salt || 0].map(part => String(part ?? '')).join('\u0001'));
    const atlas = buildGrowingAtlasState({
        seed,
        worldview,
        points: rawPoints,
        savedCoords: options.savedCoords || {},
        visitedKeys: options.visitedKeys || [],
        walkSequence: options.walkSequence || [],
        freshKey: options.freshKey || '',
        currentKey: options.currentKey || '',
        expandAll: Boolean(options.expandAll),
    });
    const weather = String(options.weather || '');
    const time = String(options.time || '');
    const weatherTag = /雪|冰|霜|严冬|暴雪|snow|blizzard/i.test(weather) ? 'snow' : 'normal';
    const sig = hashString([
        atlas.nodes.map(n => `${n.pKey}@${n.wx},${n.wy}:${n.visited ? 1 : 0}`).join(';'),
        atlas.walkedEdges.map(e => `${e.fromKey}>${e.toKey}`).join(','),
        options.expandAll ? 'all' : 'grow',
        weatherTag,
    ].join('|'));
    return {
        kind: 'atlas',
        key: `atlas:${seed}:${sig}:${worldview}:${scale}:${width}x${height}`,
        seed,
        scale,
        worldview,
        weather,
        time,
        width,
        height,
        atlas,
    };
}

// 无生成数据的外部底图只按指针位置点灯，避免夜里整张图死黑。
export function buildMarkerLightsInput(points, width, height) {
    const lights = (points || []).map(point => ({ x: Math.round(point.x * width), y: Math.round(point.y * height), r: 70, a: 0.75 }));
    return { kind: 'lights', key: `lights:${hashString(lights.map(l => `${l.x},${l.y}`).join(';'))}:${width}x${height}`, width, height, lights };
}

export function createMapBasemapGenerator(options = {}) {
    const doc = options.doc || null;
    const view = doc?.defaultView || globalThis;
    const budget = options.budgetMs ?? 10;
    const timeout = options.timeoutMs ?? 8000;
    const now = options.now || (() => (view.performance || globalThis.performance || Date).now());
    const schedule = options.schedule || (fn => (view.setTimeout || setTimeout)(fn, 0));
    const createCanvas = options.createCanvas || ((w, h) => {
        if (!doc?.createElement) return null;
        const canvas = doc.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        return canvas;
    });
    const renderScale = options.scale ?? ((view.devicePixelRatio || 1) >= 1.5 ? 2 : 1.5);
    const media = options.mediaCache || localImageCacheFor(view);
    const leases = createMediaLeaseScope(media);
    let activeKey = '';
    let generation = 0;
    let disposed = false;

    const revoke = entry => {
        if (entry?.key === activeKey) { leases.releaseAll(); activeKey = ''; }
        if (!entry) return;
        entry.cancelled = true;
        entry.controller?.abort();
        for (const key of entry.resourceKeys || []) media.forget(key);
    };
    const cache = media.auxiliary.createMap('maps', {
        maxEntries: options.cacheSize,
        onRemove: revoke,
        onClear: () => { generation += 1; leases.releaseAll(); activeKey = ''; },
        onDestroy: () => { disposed = true; },
    });
    const remember = (key, entry) => {
        cache.set(key, entry);
    };

    // 按时间预算推进生成器：每片不超过 budget 毫秒，其余交回宿主事件循环。
    const drive = (iterator, cancelled) => new Promise((resolve, reject) => {
        const tick = () => {
            if (disposed || cancelled()) { reject(new Error('disposed')); return; }
            try {
                const t0 = now();
                let step = iterator.next();
                while (!step.done && now() - t0 < budget) step = iterator.next();
                if (step.done) resolve(step.value);
                else schedule(tick);
            } catch (error) { reject(error); }
        };
        schedule(tick);
    });

    const toUrl = async (canvas, key, stamp) => {
        if (media.token(key) !== stamp || disposed) return '';
        await media.load(key, () => new Promise(resolve => {
            if (typeof canvas.toBlob === 'function' && view.URL?.createObjectURL) canvas.toBlob(blob => resolve(blob || canvas.toDataURL('image/png')), 'image/webp', 0.9);
            else resolve(canvas.toDataURL('image/png'));
        }), { persist: false, timeoutMs: timeout });
        return media.token(key) === stamp && !disposed ? media.peek(key) : '';
    };

    function* atlasJob(input) {
        const canvas = createCanvas(Math.round(input.width * renderScale), Math.round(input.height * renderScale));
        const ctx = canvas?.getContext?.('2d');
        if (!ctx) throw new Error('canvas-unavailable');
        const atlasLights = yield* renderWorldAtlasSteps(ctx, input.atlas, {
            scale: renderScale,
            worldview: input.worldview,
            weather: input.weather,
            time: input.time,
            createCanvas,
        });
        const lights = createCanvas(input.width, input.height);
        const lctx = lights?.getContext?.('2d');
        if (lctx && Array.isArray(atlasLights) && atlasLights.length) {
            renderLightSteps(lctx, atlasLights, input.width, input.height, { createCanvas });
        }
        return { canvas, lights: lctx ? lights : null };
    }

    function* cityJob(input) {
        const scene = yield* generateCitySteps(input);
        const canvas = createCanvas(Math.round(input.width * renderScale), Math.round(input.height * renderScale));
        const ctx = canvas?.getContext?.('2d');
        if (!ctx) throw new Error('canvas-unavailable');
        yield* renderCitySteps(ctx, scene, { scale: renderScale, seed: input.seed, palette: input.palette, createCanvas });
        const lights = createCanvas(input.width, input.height);
        const lctx = lights?.getContext?.('2d');
        if (lctx) renderLightSteps(lctx, scene.lights, input.width, input.height, { createCanvas });
        return { canvas, lights: lctx ? lights : null, resolvedPoints: scene.resolvedPoints || [] };
    }

    function* interiorJob(input) {
        const scene = yield* generateInteriorSteps(input);
        const canvas = createCanvas(Math.round(input.width * renderScale), Math.round(input.height * renderScale));
        const ctx = canvas?.getContext?.('2d');
        if (!ctx) throw new Error('canvas-unavailable');
        yield* renderInteriorSteps(ctx, scene, { scale: renderScale, seed: input.seed, palette: input.palette, createCanvas });
        const lights = createCanvas(input.width, input.height);
        const lctx = lights?.getContext?.('2d');
        if (lctx) renderLightSteps(lctx, scene.lights, input.width, input.height, { createCanvas });
        return { canvas, lights: lctx ? lights : null, resolvedPoints: scene.resolvedPoints || [] };
    }

    function* lightsJob(input) {
        const lights = createCanvas(input.width, input.height);
        const lctx = lights?.getContext?.('2d');
        if (!lctx) throw new Error('canvas-unavailable');
        yield 'lights';
        renderLightSteps(lctx, input.lights, input.width, input.height, { createCanvas });
        return { canvas: null, lights, resolvedPoints: null };
    }

    function peek(key) {
        const entry = cache.get(key);
        if (!entry) return null;
        if (entry.status === 'ready') {
            const current = new Map(entry.resourceKeys.map(resourceKey => [resourceKey, media.peek(resourceKey)]));
            if ([...current.values()].some(url => !url)) { cache.delete(key); return null; }
            entry.result = { ...entry.result, url: current.get(`map:${key}:base`) || '', lightsUrl: current.get(`map:${key}:lights`) || '' };
        }
        return entry;
    }

    function request(input) {
        if (disposed) return { key: input.key, status: 'failed', error: 'disposed', result: null };
        const existing = peek(input.key);
        if (input.key !== activeKey) { leases.releaseAll(); activeKey = input.key; }
        leases.begin();
        leases.use(`map:${input.key}:base`); leases.use(`map:${input.key}:lights`); leases.end();
        if (existing) return existing;
        const entry = { key: input.key, status: 'pending', result: null, error: '', cancelled: false,
            controller: new AbortController(), resourceKeys: [] };
        const currentGeneration = generation;
        const imageKey = `map:${input.key}:base`, lightsKey = `map:${input.key}:lights`;
        const imageStamp = media.token(imageKey), lightsStamp = media.token(lightsKey);
        const runJob = () => (input.kind === 'lights'
            ? lightsJob(input)
            : input.kind === 'atlas'
                ? atlasJob(input)
                : input.kind === 'interior'
                    ? interiorJob(input)
                    : cityJob(input));
        entry.promise = recoverOperation(() => drive(runJob(), () => entry.cancelled || currentGeneration !== generation)
            .then(async ({ canvas, lights, resolvedPoints }) => {
                if (entry.cancelled || currentGeneration !== generation) throw new Error('disposed');
                entry.resourceKeys = [canvas && imageKey, lights && lightsKey].filter(Boolean);
                const url = canvas ? await toUrl(canvas, imageKey, imageStamp) : '';
                if (disposed || entry.cancelled || currentGeneration !== generation) throw new Error('disposed');
                const lightsUrl = lights ? await toUrl(lights, lightsKey, lightsStamp) : '';
                if (disposed || entry.cancelled || currentGeneration !== generation) throw new Error('disposed');
                entry.result = {
                    url, lightsUrl, width: input.width, height: input.height,
                    palette: input.palette, scale: input.scale,
                    ...(resolvedPoints ? { resolvedPoints } : {}),
                };
                entry.status = 'ready';
                if (cache.get(input.key) === entry) remember(input.key, entry);
                return entry;
            }), { repeatable: 'read', signal: entry.controller.signal,
                isActive: () => !disposed && !entry.cancelled && currentGeneration === generation })
            .then(result => {
                if (result?.cancelled) { entry.status = 'failed'; entry.error = 'disposed'; return entry; }
                return result;
            })
            .catch(error => {
                if (cache.get(input.key) === entry) revoke(entry);
                entry.status = 'failed';
                entry.error = String(error?.message || error);
                if (cache.get(input.key) === entry) cache.set(input.key, entry);
                return entry;
            });
        remember(input.key, entry);
        return entry;
    }

    function dispose() {
        cache.destroy();
    }

    return { request, peek, dispose, releaseActive() { leases.releaseAll(); activeKey = ''; } };
}
