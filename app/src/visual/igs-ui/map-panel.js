import { mapImageRepositoryFor } from '../../media/tavern-map-images.js';
import { recoverMediaOperation } from '../../media/tavern-media-http.js';
import { isImagePath } from '../../media/image-identity.js';
import { localImageCacheFor } from '../../media/tavern-image-cache.js';
import { createMediaLeaseScope } from '../../media/media-lease-scope.js';
import { createShujukuClient } from '../../data/shujuku/client.js';
import { getMapChildren, hasInvalidBasemap, locateMapScene, mapAncestors, readMapModel, resolveMapBasemap, sanitizeMapBasemapUrl } from '../../data/shujuku/map-model.js';
import { normalizeMapTime, resolveMapTimeBasemap } from '../../data/shujuku/map-time.js';
import { applyTransparentGlassMaterial } from '../../styles/glass-material.js';
import { lookupSceneAssetUrls } from '../../scene/scene-directives.js';
import { normalizeWorldview, resolveWorldview } from '../../scene/worldview.js';
import { RECORD_ICONS } from './record-icons.js';
import { createSceneMapPage } from './scene-map-page.js';
import { recordPageHeadHtml, watchRecordPageLayout } from './record-page-shell.js';
import { setStagePauseReason } from './stage-pause.js';
import { MAP_FALLBACK_WORLD, autoPlaceMapPoints, centerMapCamera, clampMapCamera, fitMapCamera, mapPinWorldPoint, mapScreenToWorld, panMapCamera, zoomMapCamera } from './map-viewport.js';
import { buildMapGenInput, buildMarkerLightsInput, createMapBasemapGenerator } from '../map-gen/index.js';
import { resolveMapLighting } from '../map-gen/lighting.js';
import { normalizeMapPalette, resolveTimePalette } from '../map-gen/themes.js';
import { mapBasemapFilter, mapLightLayersHtml } from './map-light-layers.js';
import { MAP_BUILTIN_BASEMAPS, getBuiltinBasemap, resolveBuiltinBasemap } from './map-basemap-styles.js';
import { applyWeatherFx, cancelWeatherFx, normalizeWeatherFxSettings, resolveWeatherFxTime } from './weather-fx-runtime.js';

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const personInitial = value => escapeHtml(String(value ?? '').trim().charAt(0) || '·');
const BASEMAP_SOURCE_KEY = 'igs-map-basemap-source';
const CUSTOM_BASEMAP_KEY = 'igs-map-custom:';
const GEN_SALT_KEY = 'igs-map-gen-salt:';
const GEN_PALETTE_KEY = 'igs-map-gen-palette';
const PIN_OVERRIDE_KEY = 'igs-map-pin-pos:';
// 自定义底图上传：仅接受位图，data URL 要留在 sanitizeMapBasemapUrl 的 12M 字符上限内。
const MAP_UPLOAD_MIME = /^image\/(?:png|jpeg|jpg|webp)$/i;
const MAP_UPLOAD_MAX_BYTES = 8 * 1024 * 1024;
// map-demo 全套自带分时段美术，不再二次调色与点灯。
const OWN_TIME_ART = /map-demo-(?:clean|day)/i;
// 「17:40」等钟点也归入五档时段，内置分时段底图才能跟着切换。
const timeBucket = time => resolveWeatherFxTime(time) || time;
const clamp01 = (value, min = 0.03, max = 0.97) => Math.min(max, Math.max(min, value));
const round4 = value => Math.round(Number(value) * 10000) / 10000;
const CLOSE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

export function createMapPanelController(doc, global, fillDraft, options = {}) {
    let root = null;
    let client = null;
    let tableReadController = null;
    let previousFocus = null;
    let model = { status: 'no-tables', tables: [] };
    let activeUid = '';
    let parentId = null;
    let selectedId = null;
    let currentId = null;
    let sceneName = '';
    let sceneTime = '';
    let sceneWeather = '';
    let sceneWorldview = '';
    let liveSceneContext = null;
    let weatherFxSettings = null;
    let weatherLayer = null;
    let sceneAssets = null;
    let message = '';
    let sourceOpen = false;
    let editPins = false;
    let scenePage = null;
    let pageOverlay = null;
    let unwatchLayout = null;
    // 视口状态：世界尺寸（底图自然像素或中性平面）、相机与底图加载令牌。
    let world = { ...MAP_FALLBACK_WORLD };
    let camera = null;
    let baseK = 1;
    let basemapUrl = '';
    let basemapState = 'none';
    let basemapToken = 0;
    let dragMoved = false;
    let renderCount = 0;
    let lastRenderContext = null;
    // 程序底图：生成器跨开关复用缓存；pendingKey 防止同一任务重复订阅完成回调。
    let generator = null;
    let pendingKey = '';
    let generation = { status: 'none', key: '', theme: '', scale: '', palette: '' };
    const resolveRuntime = () => (typeof options.sceneMapRuntime === 'function' ? options.sceneMapRuntime() : options.sceneMapRuntime || null);
    const getChatId = () => { try { return String(options.getChatId?.() || ''); } catch (_) { return ''; } };
    const storage = () => { try { return (global || globalThis).localStorage || null; } catch (_) { return null; } };
    // 底图来源：'auto'（生成）、'builtin:<款式>' 或 'custom'（上传/网址）；旧值 'demo' 视为第一款自带底图。
    const storedSource = () => { try { return String(storage()?.getItem(BASEMAP_SOURCE_KEY) || 'auto'); } catch (_) { return 'auto'; } };
    const basemapSource = () => { const s = storedSource(); return s === 'auto' ? 'auto' : s === 'custom' ? 'custom' : 'builtin'; };
    const builtinStyle = () => getBuiltinBasemap(storedSource().replace(/^builtin:/, ''));
    // 自定义底图与手动地点坐标按「对话 + 表 + 层级」分别记忆，不同楼层互不串扰。
    const scopeKey = prefix => `${prefix}${getChatId() || 'default'}:${activeUid || '-'}:${parentId || '-'}`;
    const customKey = () => scopeKey(CUSTOM_BASEMAP_KEY);
    const pinOverrideKey = () => scopeKey(PIN_OVERRIDE_KEY);
    const readCustom = () => { try { return sanitizeMapBasemapUrl(storage()?.getItem(customKey()) || ''); } catch (_) { return ''; } };
    const readPinOverrides = () => {
        try {
            const raw = storage()?.getItem(pinOverrideKey());
            if (!raw) return {};
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
            const out = {};
            for (const [id, pt] of Object.entries(parsed)) {
                const x = Number(pt?.x); const y = Number(pt?.y);
                if (Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 1 && y >= 0 && y <= 1) out[id] = { x, y };
            }
            return out;
        } catch (_) { return {}; }
    };
    const savePinOverride = async (id, x, y) => {
        const next = { ...readPinOverrides(), [id]: { x: round4(clamp01(x)), y: round4(clamp01(y)) } };
        await writeStored(pinOverrideKey(), JSON.stringify(next));
    };
    const clearPinOverrides = async () => {
        try { storage()?.removeItem(pinOverrideKey()); } catch (_) { /* ignore */ }
    };
    const mapImages = mapImageRepositoryFor(global || globalThis);
    const mediaCache = options.mediaCache || localImageCacheFor(global || globalThis);
    const ownedLoading = new Map();
    const ownedLeases = createMediaLeaseScope(mediaCache);
    let disposed = false, cacheGeneration = 0, customIntent = 0;
    const controller = new AbortController();
    const recover = (execute, opts = {}) => recoverMediaOperation(global || globalThis, execute, { ...opts, signal: controller.signal });
    const writeCustom = (url, key = customKey()) => mapImages.set(key, url);
    const clearCustom = () => { customIntent += 1; return mapImages.remove(customKey()); };
    const offClear = mediaCache.onClear(() => {
        cacheGeneration += 1; ownedLoading.clear(); basemapToken += 1; basemapUrl = ''; basemapState = 'none'; pendingKey = '';
        queueMicrotask(() => { if (!disposed && root) render(); });
    });
    void mapImages.restore().then(() => { if (root) render(); }).catch(() => {});
    const saltKey = () => GEN_SALT_KEY + (getChatId() || 'default');
    const readSalt = () => { try { return Number(storage()?.getItem(saltKey())) || 0; } catch (_) { return 0; } };
    // 默认跟随时间自动在文艺手账（白昼）与暗夜霜金（傍晚/夜间）间切换；兼容旧存量值。
    const readPalettePref = () => {
        try {
            const raw = storage()?.getItem(GEN_PALETTE_KEY);
            return raw ? normalizeMapPalette(raw) : 'auto';
        } catch (_) { return 'auto'; }
    };
    const effectivePalette = () => resolveTimePalette(sceneTime, readPalettePref());
    const writeStored = (key, value) => recover(() => {
        const store = storage();
        if (!store) throw new Error('map-storage-unavailable');
        store.setItem(key, String(value));
        return store.getItem(key) === String(value);
    });
    const callback = () => { if (root) reload(); };
    const activeTable = () => model.tables.find(table => table.uid === activeUid) || null;
    const selected = () => activeTable()?.locations.find(loc => loc.id === selectedId) || null;
    const sceneAssetUrl = name => {
        const target = String(name || '').trim();
        const scenes = sceneAssets?.scenes;
        if (!sceneAssets?.enabled || !target || !scenes || typeof scenes !== 'object' || Array.isArray(scenes)) return '';
        return sanitizeMapBasemapUrl(lookupSceneAssetUrls({ scene: target }, sceneAssets)?.backgroundUrl);
    };

    function reload() {
        tableReadController?.abort();
        const read = () => {
            const next = readMapModel(client.readTables());
            if (next.status === 'read-error') throw new Error(next.reason);
            return next;
        };
        try { applyModel(read()); }
        catch (error) {
            if (model.status !== 'ready') model = { status: 'read-error', reason: String(error?.message || '读取地图失败'), tables: [] };
            message = '正在恢复地图读取'; render();
            const target = root, ctrl = tableReadController = new AbortController();
            void recoverMediaOperation(global || globalThis, read, { signal: ctrl.signal, isActive: () => Boolean(root) && root === target,
                observe: async () => ({ completed: true, value: await read() }) })
                .then(next => { if (!next?.cancelled && root === target) { message = ''; applyModel(next); } });
        }
    }

    function applyModel(next) {
        model = next;
        if (model.status !== 'ready') {
            activeUid = ''; parentId = null; selectedId = null; currentId = null; editPins = false;
        }
        if (!activeTable()) { activeUid = model.tables[0]?.uid || ''; parentId = null; selectedId = null; editPins = false; }
        const table = activeTable();
        if (table && parentId && !table.locations.some(loc => loc.id === parentId && !loc.issues.includes('地点ID重复') && !loc.issues.includes('父级循环'))) parentId = null;
        if (!selected()) selectedId = null;
        if (currentId && !table?.locations.some(loc => loc.id === currentId)) currentId = null;
        render();
    }

    function open(overlay, settings, scene = '', time = '', weather = '', sceneContext = null) {
        if (root) return { ok: true, reason: 'already-open' };
        if (!overlay || !doc?.createElement) return { ok: false, reason: 'missing-map-container' };
        message = '';
        sourceOpen = false;
        editPins = false;
        const container = overlay.querySelector?.('#igs-db-layer') || overlay;
        previousFocus = doc.activeElement || null;
        sceneName = String(scene || '').trim();
        sceneTime = String(time || '').trim();
        sceneWeather = String(weather || '').trim();
        liveSceneContext = sceneContext && typeof sceneContext === 'object' ? sceneContext : null;
        weatherFxSettings = settings?.weatherFx || null;
        weatherLayer = doc.createElement('div');
        weatherLayer.className = 'igs-map-weather';
        weatherLayer.setAttribute('aria-hidden', 'true');
        sceneAssets = settings?._sceneAssets || settings?.sceneAssets || null;
        sceneWorldview = settings?._worldview
            ? normalizeWorldview(settings._worldview)
            : sceneAssets ? resolveWorldview(sceneAssets) : '';
        pageOverlay = overlay;
        currentId = null;
        // 默认保留大地图为主入口，近景地图通过顶栏「近景地图」按钮、详情卡「查看近景」或设置项显式进入
        const preferredView = settings?.defaultView || resolveRuntime()?.getStatus?.()?.defaultView || 'places';
        const startInScene = preferredView === 'scene';
        root = doc.createElement('div');
        root.id = 'igs-map-panel';
        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-modal', 'true');
        root.setAttribute('aria-label', startInScene ? '近景地图' : '地点地图');
        root.setAttribute('data-map-time', normalizeMapTime(timeBucket(sceneTime)) || 'night');
        root.addEventListener('click', onClick);
        container.appendChild(root);
        overlay.classList?.toggle('igs-record-screen-open', true);
        setStagePauseReason(overlay, 'panel:map', true);
        unwatchLayout = watchRecordPageLayout(root, doc);
        applyTransparentGlassMaterial(root, settings?.glassOpacity, { backdropFilter: settings?.glassBackdropFilter });
        if (startInScene) {
            scenePage = createSceneMapPage(doc, { avatarFor: options.avatarFor, getChatId, sceneMapRuntime: options.sceneMapRuntime });
            root.replaceChildren(scenePage.element);
        }
        client = createShujukuClient((global || globalThis).AutoCardUpdaterAPI || null);
        try { client.registerCallback(callback); } catch (error) { /* Optional subscription must not block browsing. */ }
        reload();
        if (sceneName) {
            const match = locateMapScene(model, sceneName);
            if (match.location) {
                activeUid = match.location.table.uid;
                parentId = match.location.location.parentId;
                currentId = match.location.location.id;
            } else if (model.status === 'ready' && match.ambiguous) message = '场景名称重复，无法确定当前地点';
            else if (model.status === 'ready') message = '当前场景未在地图中定位';
            render();
        }
        root.querySelector?.('[data-map-act="close"]')?.focus?.();
        return { ok: true };
    }

    function close() {
        tableReadController?.abort(); tableReadController = null;
        customIntent += 1; cacheGeneration += 1; ownedLeases.releaseAll(); ownedLoading.clear();
        if (!root) return { ok: true, reason: 'not-open' };
        scenePage?.close();
        scenePage = null;
        basemapToken++;
        basemapUrl = '';
        basemapState = 'none';
        pendingKey = '';
        editPins = false;
        lastRenderContext = null;
        generator?.releaseActive?.();
        if (weatherLayer) cancelWeatherFx(weatherLayer);
        weatherLayer = null;
        unwatchLayout?.();
        unwatchLayout = null;
        root.removeEventListener('click', onClick);
        root.remove();
        root = null;
        pageOverlay?.classList?.remove('igs-record-screen-open');
        setStagePauseReason(pageOverlay, 'panel:map', false);
        pageOverlay = null;
        sceneAssets = null;
        liveSceneContext = null;
        try { client?.unregisterCallback(callback); } catch (error) { /* Host may already be gone. */ }
        client = null;
        camera = null;
        const focus = previousFocus;
        previousFocus = null;
        focus?.focus?.();
        return { ok: true };
    }

    async function onClick(event) {
        event.stopPropagation?.();
        if (event.target === root) { close(); return; }
        const control = event.target?.closest?.('[data-map-act]');
        if (!control || !root?.contains(control)) return;
        event.preventDefault?.();
        event.stopPropagation?.();
        const action = control.getAttribute('data-map-act');
        const id = control.getAttribute('data-map-id');
        if (action === 'close') return close();
        if (action === 'scene-view') {
            scenePage = createSceneMapPage(doc, { avatarFor: options.avatarFor, getChatId, sceneMapRuntime: options.sceneMapRuntime });
            root.setAttribute('aria-label', '近景地图');
            sourceOpen = false;
            editPins = false;
            if (weatherLayer) cancelWeatherFx(weatherLayer);
            root.replaceChildren(scenePage.element);
            render();
            root.querySelector('[data-map-act="places-view"]')?.focus();
            return;
        }
        if (action === 'places-view' && scenePage) {
            scenePage.close();
            scenePage = null;
            camera = null;
            root.setAttribute('aria-label', '地点地图');
            render();
            root.querySelector('[data-map-act="scene-view"]')?.focus();
            return;
        }
        if (action === 'toggle-source') { sourceOpen = !sourceOpen; if (patchUiOverlay()) return; render(); return; }
        if (action === 'toggle-edit-pins') {
            editPins = !editPins;
            sourceOpen = false;
            message = editPins ? '' : message;
            if (patchUiOverlay()) return;
            render();
            return;
        }
        if (action === 'reset-pins') {
            await clearPinOverrides();
            message = '已还原为默认地点位置';
            render();
            return;
        }
        if (!['basemap-source', 'basemap-style', 'reroll', 'reroll-back', 'gen-palette', 'custom-upload', 'custom-url', 'custom-clear'].includes(action)) sourceOpen = false;
        if (action === 'deselect') {
            selectedId = null;
            if (patchUiOverlay()) return;
        }
        if (action === 'refresh') return reload();
        if (action === 'table') {
            if (!model.tables.some(table => table.uid === id)) return;
            activeUid = id; parentId = null; selectedId = null; currentId = null; editPins = false; message = ''; camera = null;
        }
        if (action === 'select') {
            if (editPins) return;
            if (!getMapChildren(activeTable(), parentId).some(loc => loc.id === id)) return;
            selectedId = id; message = '';
            focusMarkerSmooth(id);
            if (patchUiOverlay()) return;
        }
        if (action === 'enter') {
            const table = activeTable();
            if (!getMapChildren(table, parentId).some(loc => loc.id === id) || !getMapChildren(table, id).length) return;
            parentId = id; selectedId = null; editPins = false; message = ''; camera = null;
        }
        if (action === 'level') {
            if (id && !mapAncestors(activeTable(), parentId).includes(id)) return;
            parentId = id || null; selectedId = null; editPins = false; message = ''; camera = null;
        }
        if (action === 'back') {
            parentId = activeTable()?.locations.find(loc => loc.id === parentId)?.parentId || null;
            selectedId = null; editPins = false; message = ''; camera = null;
        }
        if (action === 'travel') return travel();
        if (action === 'zoom-in') { zoomViewport(1.4); return; }
        if (action === 'zoom-out') { zoomViewport(1 / 1.4); return; }
        if (action === 'reset-view') { resetViewport(); return; }
        if (action === 'reroll') await writeStored(saltKey(), readSalt() + 1);
        if (action === 'reroll-back') await writeStored(saltKey(), Math.max(0, readSalt() - 1));
        if (action === 'basemap-source' && (id === 'auto' || id === 'builtin' || id === 'custom') && id !== basemapSource()) {
            await writeStored(BASEMAP_SOURCE_KEY, id === 'auto' ? 'auto' : id === 'custom' ? 'custom' : `builtin:${builtinStyle().id}`);
            camera = null;
        }
        if (action === 'custom-upload') return uploadCustomBasemap();
        if (action === 'custom-url') return promptCustomBasemap();
        if (action === 'custom-clear') {
            const result = await clearCustom();
            if (!result?.ok) return;
            message = '已清除自定义底图';
            camera = null; render(); return;
        }
        if (action === 'basemap-style' && MAP_BUILTIN_BASEMAPS.some(style => style.id === id)) await writeStored(BASEMAP_SOURCE_KEY, `builtin:${id}`);
        if (action === 'gen-palette' && (id === 'auto' || id === 'dark' || id === 'editorial' || id === 'bright' || id === 'classic')) {
            await writeStored(GEN_PALETTE_KEY, normalizeMapPalette(id));
        }
        render();
    }

    async function travel() {
        const loc = selected();
        if (!loc?.name || !loc.rowId || loc.issues.includes('地点ID重复')) { message = '地点信息不完整，无法填入草稿'; if (!patchUiOverlay()) render(); return; }
        const target = root, key = customKey();
        message = '正在填入草稿'; if (!patchUiOverlay()) render();
        const result = await recover(() => fillDraft(`前往${loc.name}地点`), { isActive: () => root === target && key === customKey() });
        if (result?.cancelled) return;
        message = '已填入草稿，尚未发送';
        if (!patchUiOverlay()) render();
    }

    function viewportSize() {
        const viewport = root?.querySelector?.('.igs-map-viewport');
        const rect = viewport?.getBoundingClientRect?.() || { width: 0, height: 0 };
        return { viewport, width: rect.width || world.width, height: rect.height || world.height, rect };
    }

    // 缩放控件：围绕视口中心缩放并夹紧边界。
    function zoomViewport(factor, fx = null, fy = null) {
        const { viewport, width, height } = viewportSize();
        if (!viewport || !camera) return;
        const focusX = fx === null ? width / 2 : fx;
        const focusY = fy === null ? height / 2 : fy;
        camera = clampMapCamera(zoomMapCamera(camera, factor, focusX, focusY, baseK), width, height, world.width, world.height);
        applyCamera(false);
    }

    function resetViewport() {
        const { viewport, width, height } = viewportSize();
        if (!viewport) { camera = null; render(); return; }
        camera = fitMapCamera(width, height, world.width, world.height, 'cover');
        baseK = camera.k;
        const ctx = lastRenderContext;
        const focus = ctx?.markers?.find(item => item.loc.id === ctx.hereId) || ctx?.markers?.find(item => item.loc.id === selectedId);
        if (focus) {
            const pt = mapPinWorldPoint(focus.x, focus.y, world.width, world.height);
            camera = centerMapCamera(camera, width, height, world.width, world.height, pt.x, pt.y);
        }
        applyCamera(true);
    }

    function focusMarkerSmooth(locId) {
        const { viewport, width, height } = viewportSize();
        const marker = lastRenderContext?.markers?.find(item => item.loc.id === locId);
        if (!viewport || !camera || !marker) return;
        const pt = mapPinWorldPoint(marker.x, marker.y, world.width, world.height);
        const sx = pt.x * camera.k + camera.tx;
        const sy = pt.y * camera.k + camera.ty;
        // 若标记靠近边缘或被右侧详情卡遮挡区域，平滑移回舒适视野。
        const rightSafe = width >= 768 ? width - Math.min(420, width * 0.34) : width - 48;
        if (sx < 64 || sx > rightSafe || sy < 84 || sy > height - 84) {
            camera = centerMapCamera(camera, width, height, world.width, world.height, pt.x, pt.y);
            applyCamera(true);
        }
    }

    // 把当前相机写入世界层 transform；针标签与触控命中区不随地图缩放。
    function applyCamera(smooth = false) {
        const worldLayer = root?.querySelector?.('.igs-map-world');
        if (worldLayer && camera) {
            worldLayer.classList?.toggle('is-panning-smooth', Boolean(smooth));
            worldLayer.style.transform = `translate(${camera.tx}px, ${camera.ty}px) scale(${camera.k})`;
        }
        if (camera) root?.querySelectorAll?.('.igs-map-marker').forEach(marker => {
            const inverseScale = camera.k > 0 ? 1 / camera.k : 1;
            marker.style.transform = `translate(-50%, -100%) scale(${inverseScale})`;
        });
    }

    // 视口指针交互：拖动平移（夹紧边缘）、滚轮缩放、触屏双指缩放、双击进入子层/放大、以及编辑态拖针改位。
    function bindViewportGestures(viewport) {
        if (!viewport?.addEventListener) return;
        const pointers = new Map();
        let lastPinch = 0;
        let draggingPin = null;

        viewport.addEventListener('wheel', event => {
            if (!camera) return;
            event.preventDefault?.();
            const rect = viewport.getBoundingClientRect?.() || { left: 0, top: 0, width: world.width, height: world.height };
            const fx = event.clientX - rect.left;
            const fy = event.clientY - rect.top;
            const step = event.deltaY < 0 ? 1.18 : 1 / 1.18;
            zoomViewport(step, fx, fy);
        }, { passive: false });

        viewport.addEventListener('dblclick', event => {
            if (editPins || !camera) return;
            const pin = event.target?.closest?.('.igs-map-marker [data-map-act="select"]');
            if (pin) {
                const id = pin.getAttribute('data-map-id');
                const table = activeTable();
                if (id && table && getMapChildren(table, id).length) {
                    parentId = id; selectedId = null; message = ''; camera = null;
                    render();
                    return;
                }
            }
            const rect = viewport.getBoundingClientRect?.() || { left: 0, top: 0, width: world.width, height: world.height };
            zoomViewport(1.5, event.clientX - rect.left, event.clientY - rect.top);
        });

        viewport.addEventListener('pointerdown', event => {
            if (!camera) return;
            const markerEl = editPins ? event.target?.closest?.('.igs-map-marker[data-map-loc-id]') : null;
            if (markerEl && pointers.size === 0) {
                event.preventDefault?.();
                event.stopPropagation?.();
                viewport.setPointerCapture?.(event.pointerId);
                draggingPin = {
                    pointerId: event.pointerId,
                    id: markerEl.getAttribute('data-map-loc-id'),
                    name: markerEl.getAttribute('data-map-loc-name') || '',
                    el: markerEl,
                    moved: false,
                    x: Number(markerEl.style.left.replace('px', '')) || 0,
                    y: Number(markerEl.style.top.replace('px', '')) || 0,
                };
                markerEl.classList?.add('is-dragging');
                return;
            }
            viewport.setPointerCapture?.(event.pointerId);
            pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
            if (pointers.size === 2) {
                const [a, b] = [...pointers.values()];
                lastPinch = Math.hypot(a.x - b.x, a.y - b.y);
            }
            dragMoved = false;
        });

        viewport.addEventListener('pointermove', event => {
            if (!camera) return;
            if (draggingPin && event.pointerId === draggingPin.pointerId) {
                const rect = viewport.getBoundingClientRect?.() || { left: 0, top: 0, width: world.width, height: world.height };
                const worldPt = mapScreenToWorld(camera, event.clientX - rect.left, event.clientY - rect.top);
                const wx = clamp01(worldPt.x / world.width) * world.width;
                const wy = clamp01(worldPt.y / world.height) * world.height;
                draggingPin.x = wx;
                draggingPin.y = wy;
                draggingPin.moved = true;
                draggingPin.el.style.left = `${wx}px`;
                draggingPin.el.style.top = `${wy}px`;
                return;
            }
            if (!pointers.has(event.pointerId)) return;
            const prev = pointers.get(event.pointerId);
            pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
            const rect = viewport.getBoundingClientRect?.() || { left: 0, top: 0, width: world.width, height: world.height };
            if (pointers.size === 1) {
                const dx = event.clientX - prev.x;
                const dy = event.clientY - prev.y;
                if (Math.abs(dx) + Math.abs(dy) > 0) {
                    if (!dragMoved && Math.abs(dx) + Math.abs(dy) < 1) return;
                    camera = clampMapCamera(panMapCamera(camera, dx, dy), rect.width || world.width, rect.height || world.height, world.width, world.height);
                    dragMoved = true;
                    applyCamera(false);
                }
            } else if (pointers.size === 2) {
                const [a, b] = [...pointers.values()];
                const pinch = Math.hypot(a.x - b.x, a.y - b.y);
                if (lastPinch > 0 && pinch > 0) {
                    const fx = (a.x + b.x) / 2 - rect.left;
                    const fy = (a.y + b.y) / 2 - rect.top;
                    camera = clampMapCamera(zoomMapCamera(camera, pinch / lastPinch, fx, fy, baseK), rect.width || world.width, rect.height || world.height, world.width, world.height);
                    dragMoved = true;
                    applyCamera(false);
                }
                lastPinch = pinch;
            }
        });

        const release = async event => {
            if (draggingPin && event.pointerId === draggingPin.pointerId) {
                const done = draggingPin;
                draggingPin = null;
                done.el.classList?.remove('is-dragging');
                try { viewport.releasePointerCapture?.(event.pointerId); } catch (_) { /* not captured */ }
                if (done.moved && done.id) {
                    await savePinOverride(done.id, done.x / world.width, done.y / world.height);
                    message = done.name ? `已调整「${done.name}」位置` : '已调整地点位置';
                    render();
                }
                return;
            }
            pointers.delete(event.pointerId);
            if (pointers.size < 2) lastPinch = 0;
            try { viewport.releasePointerCapture?.(event.pointerId); } catch (_) { /* not captured */ }
        };
        viewport.addEventListener('pointerup', release);
        viewport.addEventListener('pointercancel', release);
        // 阻断拖动后点击穿透为地点选择。
        viewport.addEventListener('click', event => {
            if (!dragMoved && !editPins) return;
            const pin = event.target?.closest?.('.igs-map-marker button');
            if (pin) { event.preventDefault?.(); event.stopPropagation?.(); }
        }, true);
    }

    // 底图状态机：none/loading/ready/failed/conflict。异步加载用令牌丢弃过期结果。
    function prepareBasemap(resolution) {
        if (!root) return;
        if (resolution.status !== 'ok') {
            basemapUrl = '';
            world = { ...MAP_FALLBACK_WORLD };
            basemapState = resolution.status === 'conflict' ? 'conflict' : 'none';
            return;
        }
        if (resolution.url === basemapUrl && (basemapState === 'ready' || basemapState === 'loading' || basemapState === 'failed')) return;
        const Img = doc?.defaultView?.Image || (typeof Image !== 'undefined' ? Image : null);
        if (!Img) { basemapState = 'none'; return; }
        basemapUrl = resolution.url;
        basemapState = 'loading';
        const token = ++basemapToken;
        const img = new Img();
        img.referrerPolicy = 'no-referrer';
        img.onload = () => {
            if (token !== basemapToken || !root) return;
            const width = img.naturalWidth || 0;
            const height = img.naturalHeight || 0;
            if (!width || !height) { basemapState = 'failed'; world = { ...MAP_FALLBACK_WORLD }; camera = null; render(); return; }
            const resized = world.width !== width || world.height !== height;
            world = { width, height };
            basemapState = 'ready';
            if (resized) camera = null;
            render();
        };
        img.onerror = () => {
            if (token !== basemapToken || !root) return;
            basemapState = 'failed';
            world = { ...MAP_FALLBACK_WORLD };
            camera = null;
            render();
        };
        img.src = basemapUrl;
    }

    function buildDetailHtml(ctx) {
        const { table, children, floating, hereId, hereTag, diagnostics } = ctx;
        const place = selected();
        const current = table?.locations.find(loc => loc.id === currentId) || null;
        const detailLocation = place || (hereId ? table?.locations.find(loc => loc.id === hereId) : current);
        const detailKicker = detailLocation && detailLocation.id === hereId ? hereTag
            : detailLocation && detailLocation.id === currentId ? '你在这里' : place ? '已选地点' : '当前位置';
        const detailAuto = Boolean(detailLocation && floating.includes(detailLocation));
        const detailSceneImage = sceneAssetUrl(detailLocation?.name || sceneName);
        const detailArtHtml = detailSceneImage ? `<img class="igs-map-detail-art" src="${escapeHtml(detailSceneImage)}" alt="" aria-hidden="true" draggable="false" referrerpolicy="no-referrer">` : '';
        const detailPeople = detailLocation?.characters || [];
        const peopleLabel = table?.place ? '位于此处的角色' : '在场人物';
        const peopleHtml = detailPeople.length ? `<div class="igs-map-card-people"><p>${peopleLabel}</p><div>${detailPeople.map(name => `<span class="igs-map-card-person"><span class="igs-map-card-person-avatar" aria-hidden="true">${personInitial(name)}</span><span>${escapeHtml(name)}</span></span>`).join('')}</div></div>` : '';
        const enterable = detailLocation && children.includes(detailLocation) && getMapChildren(table, detailLocation.id).length;
        const childButton = enterable
            ? `<button class="igs-map-card-secondary" type="button" data-map-act="enter" data-map-id="${escapeHtml(detailLocation.id)}">查看子地点</button>` : '';
        const nearButton = '<button class="igs-map-card-secondary" type="button" data-map-act="scene-view">查看近景</button>';
        const travelButton = place && place.name && place.rowId && !place.issues.includes('地点ID重复')
            ? '<button class="igs-map-card-travel" type="button" data-map-act="travel">前往</button><small class="igs-map-card-note">将地点填入草稿，不会自动发送</small>' : '';
        const dismiss = place ? `<button type="button" class="igs-map-card-close" data-map-act="deselect" aria-label="收起详情">${CLOSE_ICON}</button>` : '';
        const card = detailLocation ? `<section class="igs-map-card">${dismiss}<p class="igs-map-card-kicker">${detailKicker}</p><h3>${escapeHtml(detailLocation.name || '未命名地点')}</h3>` +
            `<p class="igs-map-card-description">${escapeHtml(detailLocation.description || '暂无地点说明')}</p>${detailAuto ? '<p class="igs-map-card-note igs-map-card-auto">表格未记录坐标，已按地形自动落位</p>' : ''}${peopleHtml}<div class="igs-map-card-actions">${nearButton}${childButton}${travelButton}</div></section>` : '';
        const levels = levelsHtml(table);
        const diagHtml = diagnostics.length ? `<details><summary>地图数据提示（${diagnostics.length}）</summary><ul>${diagnostics.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul></details>` : '';
        return {
            hasCard: Boolean(card),
            hasPlace: Boolean(place),
            hasLevels: Boolean(levels),
            innerHtml: `${levels}${detailArtHtml}${card || '<p class="igs-map-detail-empty">点击地点查看详情</p>'}${diagHtml}`,
        };
    }

    function buildEditBarHtml() {
        if (!editPins) return '';
        const hasOverrides = Object.keys(readPinOverrides()).length > 0;
        return `<div class="igs-map-edit-bar"><span>拖动标记微调位置，松手自动贴合安全地形</span>` +
            (hasOverrides ? '<button type="button" data-map-act="reset-pins">还原默认</button>' : '') +
            '<button type="button" class="is-done" data-map-act="toggle-edit-pins">完成</button></div>';
    }

    // 局部刷新：仅点选地点、开关底图菜单或切编辑态时，原地更新叠加 UI，不重绘底图、光照与天气粒子。
    function patchUiOverlay() {
        if (!root || !lastRenderContext) return false;
        const aside = root.querySelector?.('.igs-map-detail');
        if (!aside) return false;
        const detail = buildDetailHtml(lastRenderContext);
        aside.className = `igs-map-detail${detail.hasCard ? '' : ' is-empty'}${detail.hasPlace ? '' : ' is-passive'}${detail.hasLevels ? ' has-levels' : ''}`;
        aside.innerHTML = detail.innerHtml;

        root.querySelectorAll?.('.igs-map-marker[data-map-loc-id]').forEach(el => {
            const locId = el.getAttribute('data-map-loc-id');
            el.classList?.toggle('igs-map-selected', locId === selectedId);
            el.classList?.toggle('is-editing', editPins);
            const btn = el.querySelector?.('button');
            if (btn) {
                if (locId === selectedId) btn.setAttribute('aria-current', 'location');
                else btn.removeAttribute('aria-current');
            }
        });

        const menu = root.querySelector?.('.igs-map-source-menu');
        if (menu) menu.hidden = !sourceOpen;
        const sourceBtn = root.querySelector?.('[data-map-act="toggle-source"]');
        if (sourceBtn) sourceBtn.setAttribute('aria-expanded', sourceOpen ? 'true' : 'false');
        const editBtn = root.querySelector?.('[data-map-act="toggle-edit-pins"]');
        if (editBtn) editBtn.setAttribute('aria-pressed', editPins ? 'true' : 'false');

        const statusEl = root.querySelector?.('.igs-map-status');
        if (statusEl) {
            const items = [message, ...lastRenderContext.baseStatus].filter(Boolean);
            statusEl.textContent = items.join(' · ');
        }
        const editWrap = root.querySelector?.('.igs-map-edit-slot');
        if (editWrap) editWrap.innerHTML = buildEditBarHtml();
        return true;
    }

    function render() {
        if (!root) return;
        if (scenePage) {
            const table = activeTable();
            const siblings = table ? getMapChildren(table, parentId) : [];
            const loc = selected() || locateMapScene(model, sceneName).location?.location || (table?.locations.find(item => item.id === currentId)) || null;
            const parentLoc = loc?.parentId && table ? table.locations.find(item => item.id === loc.parentId) : null;
            const regionCrumb = loc ? [table?.name && !/^(?:场景)?地点表$|^地图表?$/.test(table.name) ? table.name : '', parentLoc?.name || ''].filter(Boolean).join(' · ') : '';
            const sceneHostMessage = (message === '当前场景未在地图中定位' || message === '正在恢复地图读取') ? '' : message;
            scenePage.setContext({
                location: loc,
                currentId,
                siblings,
                regionCrumb,
                hasPlacesMap: true,
                sceneName,
                liveScene: liveSceneContext,
                worldview: sceneWorldview,
                time: sceneTime,
                weather: sceneWeather,
                weatherFx: weatherFxSettings,
                hostMessage: sceneHostMessage,
            });
            return;
        }
        ownedLeases.begin();
        renderCount++;
        const table = activeTable();
        const parent = table?.locations.find(loc => loc.id === parentId);
        const children = table ? getMapChildren(table, parentId) : [];
        const overrides = readPinOverrides();
        const pins = children.filter(loc => loc.x !== null && loc.y !== null && loc.rowId && loc.name && !loc.issues.length);
        // 未记录坐标但可唯一识别的地点先按固定算法取参考位置，再交给 map-gen 按地形与语义安全落位。
        const floating = children.filter(loc => !pins.includes(loc) && loc.rowId && loc.name
            && !loc.issues.includes('地点ID重复') && !loc.issues.includes('父级循环'));
        const autoPoints = autoPlaceMapPoints(pins.map(loc => ({ x: loc.x, y: loc.y })), floating.length, world.width / world.height);
        const baseMarkers = [
            ...pins.map(loc => {
                const ov = overrides[loc.id];
                return { loc, x: ov ? ov.x : loc.x, y: ov ? ov.y : loc.y, auto: false, manual: Boolean(ov) };
            }),
            ...floating.map((loc, index) => {
                const ov = overrides[loc.id];
                return { loc, x: ov ? ov.x : (autoPoints[index]?.x ?? 0.5), y: ov ? ov.y : (autoPoints[index]?.y ?? 0.5), auto: !ov, manual: Boolean(ov) };
            }),
        ];
        const baseResolution = table ? resolveMapBasemap(table, parentId) : { status: 'none', url: '', reason: '' };
        const source = basemapSource();
        const generated = table && baseResolution.status === 'none' && source === 'auto' ? requestGenerated(table, parent, baseMarkers) : null;
        // 程序化地图就绪后，直接使用地形安全吸附后的 resolvedPoints，保证陆地地点不落水且针环像素重合。
        const resolvedMap = generated?.status === 'ready' && Array.isArray(generated.result?.resolvedPoints)
            ? new Map(generated.result.resolvedPoints.map(pt => [pt.id, pt]))
            : null;
        const markers = baseMarkers.map(item => {
            const resolved = resolvedMap?.get(item.loc.id);
            if (!resolved) return item;
            return { ...item, x: resolved.x, y: resolved.y, snapped: Boolean(resolved.snapped) };
        });

        const current = table?.locations.find(loc => loc.id === currentId) || null;
        // 当前地点在更深的子层时，本层标出包含它的那个地点，而不是显得“你不在这张图上”。
        const currentChain = currentId ? [currentId, ...mapAncestors(table, currentId)] : [];
        const hereId = markers.find(item => currentChain.includes(item.loc.id))?.loc.id || null;
        const hereInside = hereId && hereId !== currentId ? current : null;
        const hereTag = hereInside ? `你在这里 · ${hereInside.name}` : '你在这里';
        const tabs = model.tables.length > 1 ? `<nav class="igs-map-tabs" aria-label="选择地图">${model.tables.map(item =>
            `<button type="button" class="igs-rp-chip" aria-pressed="${item.uid === activeUid ? 'true' : 'false'}" data-map-act="table" data-map-id="${escapeHtml(item.uid)}" ${item.uid === activeUid ? 'aria-current="true"' : ''}>${escapeHtml(item.name)}</button>`).join('')}</nav>` : '';

        const customUrl = table && baseResolution.status === 'none' && source === 'custom' ? readCustom() : '';
        const builtin = baseResolution.status === 'none' ? resolveBuiltinBasemap(builtinStyle(), timeBucket(sceneTime)) : null;
        const isGeneratedReady = Boolean(generated && generated.status === 'ready');
        const resolution = customUrl
            ? { status: 'ok', url: customUrl, reason: '' }
            : generated && generated.status !== 'failed'
                ? (isGeneratedReady ? { status: 'ok', url: generated.result.url, reason: '', ownTimeArt: true, flatPalette: generated.result.palette || effectivePalette() } : { status: 'none', url: '', reason: '' })
                : builtin
                    ? { status: 'ok', url: builtin.url, reason: '', ownTimeArt: builtin.ownTimeArt }
                    : baseResolution.status === 'ok' ? { ...baseResolution, url: resolveMapTimeBasemap(baseResolution.url, timeBucket(sceneTime)) } : baseResolution;
        if (resolution.status === 'ok' && isImagePath(resolution.url)) {
            const path = resolution.url, ready = mediaCache.peek(path);
            ownedLeases.use(path);
            if (!ready && !ownedLoading.has(path)) {
                const stamp = cacheGeneration; ownedLoading.set(path, stamp);
                void mapImages.resolveUrl(path).then(value => { if (value && root && stamp === cacheGeneration && !disposed) render(); }).catch(() => {}).finally(() => { if (ownedLoading.get(path) === stamp) ownedLoading.delete(path); });
            }
            resolution.url = ready; resolution.status = ready ? 'ok' : 'none';
        }
        ownedLeases.end();

        if (resolution.flatPalette) root.setAttribute('data-map-palette', resolution.flatPalette);
        else root.removeAttribute('data-map-palette');

        const invalidBasemap = table ? hasInvalidBasemap(table, parentId) : false;
        const basemapNotice = resolution.status === 'conflict' ? resolution.reason
            : generated?.status === 'failed' ? '地图生成失败，已使用内置地图'
                : invalidBasemap ? (baseResolution.status !== 'none' ? '底图地址不可用，已切换为纯网格视图' : generated ? '底图地址不可用，已改用自动生成地图' : '底图地址不可用，已使用内置地图')
                    : basemapState === 'failed' ? '底图加载失败，已切换为纯网格视图' : '';
        const renders = renderCount;
        prepareBasemap(resolution);
        if (!root || renders !== renderCount) return;

        const ownTimeArt = resolution.ownTimeArt ?? OWN_TIME_ART.test(resolution.url || '');
        const lighting = resolveMapLighting({ time: sceneTime, weather: sceneWeather, defaultHour: 12 });
        const allowFlatGlow = Boolean(resolution.flatPalette === 'dark');
        const lightsUrl = isGeneratedReady
            ? (allowFlatGlow ? generated.result.lightsUrl : '')
            : resolution.status === 'ok' && !ownTimeArt ? requestMarkerLights(markers) : '';
        const lit = basemapState === 'ready' && Boolean(basemapUrl);
        const basemapFilter = lit ? mapBasemapFilter(lighting, { ownTimeArt }) : '';
        const sourceHtml = table && baseResolution.status === 'none' ? basemapSourceHtml(generated) : '';

        const pinsHtml = markers.map(({ loc, x, y, auto }) => {
            const pt = mapPinWorldPoint(x, y, world.width, world.height);
            const stateClass = [loc.id === hereId ? 'igs-map-current' : '', loc.id === selectedId ? 'igs-map-selected' : '', auto ? 'igs-map-auto' : '', editPins ? 'is-editing' : ''].filter(Boolean).join(' ');
            const people = loc.characters || [];
            const peopleHtml = people.length ? `<span class="igs-map-people" aria-hidden="true">${people.slice(0, 3).map(name => `<i>${personInitial(name)}</i>`).join('')}${people.length > 3 ? `<i>+${people.length - 3}</i>` : ''}</span>` : '';
            const label = `查看${loc.name}${loc.id === hereId ? `（${hereTag}）` : ''}${people.length ? `，${people.length} 位角色在此` : ''}${auto ? '，位置为自动落位' : ''}`;
            return `<div class="igs-map-marker ${stateClass}" data-map-loc-id="${escapeHtml(loc.id)}" data-map-loc-name="${escapeHtml(loc.name)}" style="left:${pt.x}px;top:${pt.y}px">` +
                (loc.id === hereId ? `<span class="igs-map-here" aria-hidden="true">${escapeHtml(hereTag)}</span>` : '') +
                `<button type="button" data-map-act="select" data-map-id="${escapeHtml(loc.id)}" aria-label="${escapeHtml(label)}" ${loc.id === selectedId ? 'aria-current="location"' : ''}>${RECORD_ICONS.pin}</button><span class="igs-map-label">${escapeHtml(loc.name)}${peopleHtml}</span></div>`;
        }).join('');

        const diagnostics = table ? [...table.diagnostics, ...table.locations.flatMap(loc => loc.issues.map(issue => `${loc.name || `第${loc.rowIndex + 1}行`}: ${issue}`))] : [];
        const notice = model.status === 'read-error' ? `地图读取失败：${model.reason}` :
            model.status === 'no-tables' ? '未找到名称含「地图」或「地点」的表格' : '';
        const baseStatus = [generated?.status === 'pending' ? '正在绘制平面地图…' : '', notice, basemapNotice,
            table && !children.length ? '这一层没有子地点' : ''].filter(Boolean);
        lastRenderContext = { table, children, floating, markers, hereId, hereTag, diagnostics, baseStatus };

        const detail = buildDetailHtml(lastRenderContext);
        const status = [message, ...baseStatus].filter(Boolean);
        const tool = (act, label, icon, extra = '') => `<button type="button" data-map-act="${act}" aria-label="${label}" title="${label}"${extra}>${icon}</button>`;
        const tools = `<div class="igs-map-tools">${tool('zoom-out', '缩小', RECORD_ICONS.zoomOut, ' class="igs-map-zoom"')}${tool('zoom-in', '放大', RECORD_ICONS.zoomIn, ' class="igs-map-zoom"')}` +
            tool('reset-view', '归位', RECORD_ICONS.locate) +
            (markers.length ? tool('toggle-edit-pins', '调整地点位置', RECORD_ICONS.pen, ` aria-pressed="${editPins ? 'true' : 'false'}"`) : '') +
            (sourceHtml ? tool('toggle-source', '底图与画风', RECORD_ICONS.layers, ` aria-expanded="${sourceOpen ? 'true' : 'false'}"`) : '') +
            `<button type="button" class="igs-map-scene-entry" data-map-act="scene-view" title="查看当前所在地的近景平面图">${RECORD_ICONS.compass}<span>近景地图</span></button></div>`;

        root.innerHTML = `<div class="igs-rp-page igs-map-window">${recordPageHeadHtml('地点地图', { closeAttr: 'data-map-act', backAriaLabel: '关闭地图', trailing: tools })}` +
            (sourceHtml ? `<div class="igs-map-source-menu"${sourceOpen ? '' : ' hidden'}>${sourceHtml}</div>` : '') +
            `<div class="igs-map-top">${tabs}<div class="igs-map-edit-slot">${buildEditBarHtml()}</div><p class="igs-map-status" role="status" aria-live="polite">${escapeHtml(status.join(' · '))}</p></div>` +
            '<div class="igs-rp-body igs-map-body"><div class="igs-map-main">' +
            `<div class="igs-map-viewport" aria-label="地图视口"><div class="igs-map-world${lit && !ownTimeArt ? ' is-lit' : ''}" style="width:${world.width}px;height:${world.height}px">` +
            (lit ? `<img class="igs-map-basemap" src="${escapeHtml(basemapUrl)}" alt="" draggable="false" referrerpolicy="no-referrer" width="${world.width}" height="${world.height}"${basemapFilter ? ` style="filter:${basemapFilter}"` : ''}>` + mapLightLayersHtml(lighting, { ownTimeArt, allowLights: allowFlatGlow || !ownTimeArt, lightOpacity: allowFlatGlow ? 0.68 : lighting.lights, lightsUrl }) : '') +
            pinsHtml + '</div></div></div>' +
            `<aside class="igs-map-detail${detail.hasCard ? '' : ' is-empty'}${detail.hasPlace ? '' : ' is-passive'}${detail.hasLevels ? ' has-levels' : ''}">${detail.innerHtml}</aside></div></div>`;

        const viewport = root.querySelector?.('.igs-map-viewport');
        bindViewportGestures(viewport);
        if (weatherLayer && viewport?.appendChild) {
            viewport.appendChild(weatherLayer);
            applyWeatherFx(weatherLayer, { weather: sceneWeather, time: sceneTime, location: '', settings: normalizeWeatherFxSettings(weatherFxSettings) });
        }
        if (!camera && viewport) {
            const rect = viewport.getBoundingClientRect?.() || { width: 0, height: 0 };
            const viewW = rect.width || world.width;
            const viewH = rect.height || world.height;
            camera = fitMapCamera(viewW, viewH, world.width, world.height, 'cover');
            baseK = camera.k;
            const focus = markers.find(item => item.loc.id === hereId) || markers.find(item => item.loc.id === selectedId);
            if (focus) {
                const pt = mapPinWorldPoint(focus.x, focus.y, world.width, world.height);
                camera = centerMapCamera(camera, viewW, viewH, world.width, world.height, pt.x, pt.y);
            }
        }
        if (camera) applyCamera(false);
    }

    function track(entry, key) {
        if (entry.status !== 'pending' || pendingKey === key) return;
        pendingKey = key;
        entry.promise.then(() => {
            if (pendingKey !== key) return;
            pendingKey = '';
            if (root) render();
        });
    }

    function levelsHtml(table) {
        if (!table || !parentId) return '';
        const chain = [...mapAncestors(table, parentId).reverse(), parentId];
        const crumbs = [{ id: '', name: table.name || '地图' }, ...chain.map(id => ({ id, name: table.locations.find(loc => loc.id === id)?.name || '未命名地点' }))];
        const up = crumbs[crumbs.length - 2];
        const back = up ? `<button type="button" class="igs-map-levels-back" data-map-act="back" aria-label="返回上级：${escapeHtml(up.name)}">${RECORD_ICONS.back}</button>` : '';
        const trail = crumbs.map((crumb, index) => index === crumbs.length - 1
            ? `<span aria-current="page">${escapeHtml(crumb.name)}</span>`
            : `<button type="button" data-map-act="level" data-map-id="${escapeHtml(crumb.id)}">${escapeHtml(crumb.name)}</button>`).join('<i aria-hidden="true">›</i>');
        return `<nav class="igs-map-levels" aria-label="地图层级">${back}<div class="igs-map-levels-trail">${trail}</div></nav>`;
    }

    function basemapSourceHtml(generated) {
        const source = basemapSource();
        const tab = (id, label) => `<button type="button" data-map-act="basemap-source" data-map-id="${id}" aria-pressed="${source === id ? 'true' : 'false'}">${label}</button>`;
        let sub;
        if (source === 'builtin') {
            const current = builtinStyle();
            sub = MAP_BUILTIN_BASEMAPS.length > 1
                ? MAP_BUILTIN_BASEMAPS.map(style => `<button type="button" class="igs-map-source-chip" data-map-act="basemap-style" data-map-id="${escapeHtml(style.id)}" aria-pressed="${style.id === current.id ? 'true' : 'false'}">${escapeHtml(style.name)}</button>`).join('')
                : `<span class="igs-map-source-state">款式：${escapeHtml(current.name)}</span>`;
        } else if (source === 'custom') {
            const current = readCustom();
            const state = !current ? '未设置' : /^https?:\/\//i.test(current) ? '已设网址' : '已上传图片';
            sub = `<span class="igs-map-source-state" title="本层专属，可上传本地图片或填图片网址">${state}</span>`
                + `<button type="button" class="igs-map-source-chip" data-map-act="custom-upload">${RECORD_ICONS.photo}<span>上传图片</span></button>`
                + `<button type="button" class="igs-map-source-chip" data-map-act="custom-url">${RECORD_ICONS.compass}<span>填网址</span></button>`
                + (current ? '<button type="button" class="igs-map-source-chip" data-map-act="custom-clear"><span>清除</span></button>' : '');
        } else if (generated?.status === 'failed') {
            sub = `<span class="igs-map-source-state">生成失败，暂用「${escapeHtml(builtinStyle().name)}」</span>`;
        } else {
            const salt = readSalt();
            const scaleLabel = generation.scale === 'interior' ? '室内蓝图' : '平面制图';
            const state = generated?.status === 'pending' ? '绘制中…' : `${scaleLabel} · 第 ${salt + 1} 版`;
            sub = `<span class="igs-map-source-state" title="地形固定，陆地地点自动避开水域；新增地点不改山河">${state}</span>`
                + (salt > 0 ? '<button type="button" class="igs-map-source-chip" data-map-act="reroll-back">上一版</button>' : '')
                + `<button type="button" class="igs-map-source-chip" data-map-act="reroll">${RECORD_ICONS.shuffle}<span>换一版</span></button>`;
        }
        if (source === 'auto') {
            const pref = readPalettePref();
            const chip = (id, label) => `<button type="button" class="igs-map-source-chip" data-map-act="gen-palette" data-map-id="${id}" aria-pressed="${pref === id ? 'true' : 'false'}">${label}</button>`;
            sub += chip('auto', '随时间') + chip('dark', '暗夜霜金') + chip('editorial', '文艺手账');
        }
        return `<div class="igs-map-source" role="group" aria-label="底图"><div class="igs-map-source-switch">${tab('auto', '平面生成')}${tab('builtin', '自带底图')}${tab('custom', '自定义')}</div><div class="igs-map-source-sub">${sub}</div></div>`;
    }

    function ensureGenerator() {
        generator ||= createMapBasemapGenerator({ doc, mediaCache });
        return generator;
    }

    function requestGenerated(table, parent, markers) {
        const palette = effectivePalette();
        const input = buildMapGenInput({
            chatId: getChatId(), tableUid: table.uid, parentId: parentId || '', salt: readSalt(),
            palette, time: sceneTime, parentName: parent?.name || '',
            points: markers.map(({ loc, x, y, auto, manual }) => ({ id: loc.id, name: loc.name, description: loc.description, x, y, auto, manual })),
            themeTexts: table.locations.flatMap(loc => [loc.name, loc.description]),
        });
        generation = { status: 'pending', key: input.key, theme: input.theme, scale: input.scale, palette: input.palette };
        const entry = ensureGenerator().request(input);
        generation.status = entry.status;
        track(entry, input.key);
        return entry;
    }

    function requestMarkerLights(markers) {
        if (!markers.length) return '';
        const input = buildMarkerLightsInput(markers.map(({ x, y }) => ({ x, y })), MAP_FALLBACK_WORLD.width, MAP_FALLBACK_WORLD.height);
        const entry = ensureGenerator().request(input);
        track(entry, input.key);
        return entry.status === 'ready' ? entry.result.lightsUrl : '';
    }

    async function uploadCustomBasemap() {
        const key = customKey(), intent = ++customIntent;
        const picked = await pickBasemapImage();
        if (!root || key !== customKey() || intent !== customIntent || disposed) return;
        if (!picked) return;
        if (!picked.ok) {
            message = picked.reason === 'too-large' ? '图片过大，请压到 8 MB 以内'
                : picked.reason === 'not-image' ? '仅支持 PNG / JPEG / WebP 图片' : '图片读取失败';
            render();
            return;
        }
        if (!sanitizeMapBasemapUrl(picked.dataUrl)) { message = '图片过大或格式不受支持'; render(); return; }
        const saved = await writeCustom(picked.dataUrl, key);
        if (!root || key !== customKey() || intent !== customIntent || disposed) return;
        if (!saved?.ok) return;
        message = /^data:/i.test(saved.url) ? '已存到本浏览器（未连酒馆，换设备不保留）' : '已设为自定义底图';
        camera = null;
        render();
    }

    async function promptCustomBasemap() {
        const key = customKey(), intent = ++customIntent;
        const view = doc?.defaultView || (global || globalThis);
        if (typeof view?.prompt !== 'function') { message = '当前环境不支持输入网址，请改用上传图片'; render(); return; }
        const current = readCustom();
        const raw = view.prompt('填入图片网址（http/https）', /^https?:\/\//i.test(current) ? current : '');
        if (raw === null) return;
        const url = sanitizeMapBasemapUrl(String(raw).trim());
        if (!url || !/^https?:\/\//i.test(url)) { message = '网址无效，需以 http:// 或 https:// 开头'; render(); return; }
        const saved = await writeCustom(url, key);
        if (!root || key !== customKey() || intent !== customIntent || disposed) return;
        if (!saved?.ok) return;
        message = '已设为自定义底图';
        camera = null;
        render();
    }

    function pickBasemapImage() {
        return new Promise(resolve => {
            if (!doc?.createElement) return resolve(null);
            const input = doc.createElement('input');
            input.type = 'file';
            input.accept = 'image/png,image/jpeg,image/webp';
            let done = false;
            const finish = result => { if (done) return; done = true; resolve(result); };
            input.onchange = () => {
                const file = input.files && input.files[0];
                if (!file) return finish(null);
                if (!MAP_UPLOAD_MIME.test(String(file.type || ''))) return finish({ ok: false, reason: 'not-image' });
                if (!Number.isFinite(file.size) || file.size > MAP_UPLOAD_MAX_BYTES || file.size <= 0) return finish({ ok: false, reason: 'too-large' });
                const Reader = (doc.defaultView || global || globalThis).FileReader || globalThis.FileReader;
                if (typeof Reader !== 'function') return finish({ ok: false, reason: 'read-failed' });
                void recover(() => new Promise((resolveRead, rejectRead) => {
                    const reader = new Reader();
                    reader.onload = event => {
                        const dataUrl = String((event && event.target && event.target.result) || '');
                        if (!/^data:image\/(?:png|jpeg|webp);base64,/i.test(dataUrl)) return resolveRead({ ok: false, reason: 'not-image' });
                        resolveRead({ ok: true, dataUrl });
                    };
                    reader.onerror = () => rejectRead(new Error('map-file-read-failed'));
                    try { reader.readAsDataURL(file); } catch (error) { rejectRead(error); }
                }), { shouldRecover: result => result?.reason !== 'not-image' }).then(finish);
            };
            input.oncancel = () => finish(null);
            try { input.click(); } catch (_) { finish(null); }
        });
    }

    function dispose() {
        disposed = true; controller.abort(); offClear();
        close();
        generator?.dispose();
        generator = null;
    }

    return {
        open, close, dispose, reload,
        isOpen: () => Boolean(root),
        getState: () => ({
            model, activeUid, parentId, selectedId, currentId, sceneName, sceneTime, sceneWeather,
            message, basemapState, basemapUrl, basemapSource: basemapSource(),
            palettePref: readPalettePref(), effectivePalette: effectivePalette(), editPins,
            generation: { ...generation }, camera,
        }),
    };
}
