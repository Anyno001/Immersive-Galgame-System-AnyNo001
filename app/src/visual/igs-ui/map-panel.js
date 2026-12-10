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
import { recordPageHeadHtml, watchRecordPageLayout } from './record-page-shell.js';
import { setStagePauseReason } from './stage-pause.js';
import { MAP_FALLBACK_WORLD, autoPlaceMapPoints, centerMapCamera, clampMapCamera, fitMapCamera, mapPinWorldPoint, mapScreenToWorld, panMapCamera, zoomMapCamera } from './map-viewport.js';
import { ATLAS_CANVAS_HEIGHT, ATLAS_CANVAS_WIDTH, buildAtlasGenInput, buildMapGenInput, buildMarkerLightsInput, createMapBasemapGenerator } from '../map-gen/index.js';
import { analyzeAtlasRoute, classifyAtlasPlace, formatAtlasRouteEstimate, normalizePlaceKey, resolveAtlasWorldview } from '../map-gen/world-atlas-field.js';
import { getAtlasPalette } from '../map-gen/world-atlas-canvas.js';
import { resolveMapLighting } from '../map-gen/lighting.js';
import { normalizeMapPalette, resolveTimePalette } from '../map-gen/themes.js';
import { mapBasemapFilter, mapLightLayersHtml } from './map-light-layers.js';
import { MAP_BUILTIN_BASEMAPS, getBuiltinBasemap, resolveBuiltinBasemap } from './map-basemap-styles.js';
import { ATLAS_CATEGORY_LABELS, buildAtlasEmblemSvg, computeClusterSignature, formatAtlasScale, layoutAtlasMarkers } from './world-atlas-emblems.js';
import { applyWeatherFx, cancelWeatherFx, normalizeWeatherFxSettings, resolveWeatherFxTime } from './weather-fx-runtime.js';

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const personInitial = value => escapeHtml(String(value ?? '').trim().charAt(0) || '·');
const BASEMAP_SOURCE_KEY = 'igs-map-atlas-source-v2';
const CUSTOM_BASEMAP_KEY = 'igs-map-custom:';
const GEN_SALT_KEY = 'igs-map-gen-salt:';
const GEN_PALETTE_KEY = 'igs-map-gen-palette';
const PIN_OVERRIDE_KEY = 'igs-map-pin-pos:';
const MAP_UPLOAD_MIME = /^image\/(?:png|jpeg|jpg|webp)$/i;
const MAP_UPLOAD_MAX_BYTES = 8 * 1024 * 1024;
const OWN_TIME_ART = /map-demo-(?:clean|day)/i;
const timeBucket = time => resolveWeatherFxTime(time) || time;
const clamp01 = (value, min = 0.03, max = 0.97) => Math.min(max, Math.max(min, value));
const round4 = value => Math.round(Number(value) * 10000) / 10000;
const CLOSE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

const WORLDVIEW_SHORT = Object.freeze({
    fantasy: '西幻', ancient: '古风', taisho: '大正', magic: '魔法',
    modern: '现代', scifi: '科幻', apocalypse: '废土', horror: '怪谈',
});

const TIME_SHORT = Object.freeze({
    dawn: '拂晓', morning: '清晨', day: '白昼', noon: '正午',
    afternoon: '午后', dusk: '黄昏', evening: '傍晚', night: '夜晚', minight: '深夜',
});

const COMPASS_SEAL_SVG = `<svg class="igs-map-seal-svg" viewBox="0 0 44 44" aria-hidden="true">` +
    `<circle cx="22" cy="22" r="20.5" fill="#181b22" stroke="#c9a25a" stroke-width="1.5"/>` +
    `<circle cx="22" cy="22" r="16.5" fill="none" stroke="rgba(242,212,155,.35)" stroke-width="0.8" stroke-dasharray="1.8 2.8"/>` +
    `<path d="M22 7 L25.2 22 L22 19.6 L18.8 22 Z" fill="#f2d49b"/>` +
    `<path d="M22 37 L24.8 22 L22 24.4 L19.2 22 Z" fill="rgba(226,214,192,.42)"/>` +
    `<path d="M7 22 L22 19.4 L19.8 22 L22 24.6 Z M37 22 L22 19.4 L24.2 22 L22 24.6 Z" fill="rgba(226,214,192,.32)"/>` +
    `<circle cx="22" cy="22" r="2.2" fill="#e9c882"/>` +
    `</svg>`;

const MINI_COMPASS_SVG = `<svg class="igs-scene-compass" viewBox="0 0 28 28" aria-hidden="true">` +
    `<circle cx="14" cy="15" r="8.5" fill="none" stroke="currentColor" stroke-width="1" opacity=".45"/>` +
    `<path d="M14 4.5 L16.6 15 L14 13.2 Z" fill="var(--igs-rp-warm,#f2d49b)"/>` +
    `<path d="M14 4.5 L11.4 15 L14 13.2 Z" fill="none" stroke="var(--igs-rp-warm,#f2d49b)" stroke-width="0.9"/>` +
    `<path d="M14 25.5 L16.2 15 L14 16.8 L11.8 15 Z" fill="currentColor" opacity=".38"/>` +
    `</svg>`;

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
    let expandAll = false;
    let fannedClusterId = '';
    let pendingFocusLocId = '';
    let pendingSeekNpc = '';
    let lastClusterSig = '';
    let pageOverlay = null;
    let unwatchLayout = null;
    let world = { width: ATLAS_CANVAS_WIDTH, height: ATLAS_CANVAS_HEIGHT };
    let camera = null;
    let baseK = 1;
    let lastBoundsSig = '';
    let activeAtlas = null;
    let activeEffectiveWorldview = 'fantasy';
    let basemapUrl = '';
    let basemapState = 'none';
    let basemapToken = 0;
    let dragMoved = false;
    let renderCount = 0;
    let generator = null;
    let pendingKey = '';
    let generation = { status: 'none', key: '', theme: '', scale: '', palette: '' };

    const resolveRuntime = () => {
        const src = options.worldAtlasRuntime ?? options.sceneMapRuntime ?? null;
        return typeof src === 'function' ? src() : src;
    };
    const getChatId = () => { try { return String(options.getChatId?.() || ''); } catch (_) { return ''; } };
    const storage = () => { try { return (global || globalThis).localStorage || null; } catch (_) { return null; } };
    // 底图来源：默认 'auto'（随探索生长手绘水彩大地图），支持切换 'flat'（作者 v0.41.80 2D 平面矢量图）或 'custom'（自定义世界图）
    const storedSource = () => { try { return String(storage()?.getItem(BASEMAP_SOURCE_KEY) || 'auto'); } catch (_) { return 'auto'; } };
    const basemapSource = () => {
        const s = storedSource();
        if (s === 'flat') return 'flat';
        if (s === 'custom') return 'custom';
        if (s.startsWith('builtin')) return 'builtin';
        return 'auto';
    };
    const builtinStyle = () => getBuiltinBasemap(storedSource().replace(/^builtin:/, ''));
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
                const x = Number(pt?.x);
                const y = Number(pt?.y);
                if (Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 1 && y >= 0 && y <= 1) {
                    const entry = { x, y };
                    if (Number.isFinite(Number(pt?.wx)) && Number.isFinite(Number(pt?.wy))) {
                        entry.wx = Number(pt.wx);
                        entry.wy = Number(pt.wy);
                    }
                    out[id] = entry;
                }
            }
            return out;
        } catch (_) { return {}; }
    };
    const savePinOverride = async (id, x, y, extra = {}) => {
        const next = {
            ...readPinOverrides(),
            [id]: { x: round4(clamp01(x)), y: round4(clamp01(y)), ...extra },
        };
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

    function collectLocalFootprintData() {
        const rt = resolveRuntime();
        const fp = rt && typeof rt.getAtlasFootprints === 'function' ? rt.getAtlasFootprints(getChatId()) : null;
        const names = [];
        for (const nm of fp?.walkSequence || []) {
            if (nm && !names.includes(nm)) names.push(nm);
        }
        if (sceneName && !names.includes(sceneName)) names.push(sceneName);
        const rumors = Array.isArray(fp?.rumors) ? fp.rumors : [];
        const lastSeenByPlace = fp?.lastSeenByPlace && typeof fp.lastSeenByPlace === 'object' ? fp.lastSeenByPlace : {};
        const lastSeenList = Array.isArray(fp?.lastSeenList) ? fp.lastSeenList : [];
        return { names, rumors, lastSeenByPlace, lastSeenList };
    }

    // 统一为所有地点挂载离队角色轨迹记忆（兼容纯文本卡、数据库卡，以及手绘/平面/自定义全部底图模式）：
    // - 若角色已随主角回到当前场景（livePresent 或当前地点表人物），立即清除其在其它旧地的暂留标记；
    // - 即使某地点已有静态表内 NPC（如酒馆老板），仍可并行保留离队同伴的「上次现身」记忆（不互相覆盖）。
    function enrichLocationsWithMemory(locations, lastSeenByPlace) {
        if (!Array.isArray(locations) || !locations.length) return locations;
        if (!lastSeenByPlace || !Object.keys(lastSeenByPlace).length) return locations;

        const curKey = normalizePlaceKey(sceneName);
        const curParts = String(sceneName || '').split(/\s*[·・\-—/]\s*/).filter(Boolean);
        const curLeafKey = curParts.length >= 2 ? normalizePlaceKey(curParts[curParts.length - 1]) : '';

        const activeNow = new Set([
            ...(Array.isArray(liveSceneContext?.present) ? liveSceneContext.present : []),
            ...(Array.isArray(liveSceneContext?.foes) ? liveSceneContext.foes : []),
        ].map(s => String(s || '').trim()).filter(Boolean));

        const explicitElsewhere = new Map();
        for (const loc of locations) {
            const lk = normalizePlaceKey(loc.name);
            const isCurrent = Boolean(
                (currentId && loc.id === currentId)
                || (curKey && (lk === curKey || (curLeafKey && lk === curLeafKey))),
            );
            for (const c of loc.characters || []) {
                const cn = String(c || '').trim();
                if (!cn) continue;
                if (isCurrent) activeNow.add(cn);
                else explicitElsewhere.set(cn, loc.id);
            }
        }

        let changed = false;
        const enriched = locations.map(loc => {
            const fullKey = normalizePlaceKey(loc.name);
            const parts = String(loc.name || '').split(/\s*[·・\-—/]\s*/).filter(Boolean);
            const leafKey = parts.length >= 2 ? normalizePlaceKey(parts[parts.length - 1]) : '';
            const isCurrent = Boolean(
                (currentId && loc.id === currentId)
                || (curKey && (fullKey === curKey || (curLeafKey && fullKey === curLeafKey) || (leafKey && leafKey === curLeafKey))),
            );
            if (isCurrent || loc.rumor) {
                if (loc.lingeringCharacters?.length) { changed = true; return { ...loc, lingeringCharacters: [] }; }
                return loc;
            }
            const rawPool = [
                ...(Array.isArray(lastSeenByPlace[fullKey]) ? lastSeenByPlace[fullKey] : []),
                ...(leafKey && leafKey !== fullKey && Array.isArray(lastSeenByPlace[leafKey]) ? lastSeenByPlace[leafKey] : []),
            ];
            if (!rawPool.length) return loc;
            const localPresent = new Set((loc.characters || []).map(s => String(s || '').trim()));
            const seenNames = new Set();
            const lingering = [];
            for (const item of rawPool) {
                const nm = String(item?.name || '').trim();
                if (!nm || seenNames.has(nm) || activeNow.has(nm) || localPresent.has(nm)) continue;
                const otherLocId = explicitElsewhere.get(nm);
                if (otherLocId && otherLocId !== loc.id) continue;
                seenNames.add(nm);
                lingering.push(item);
            }
            if (!lingering.length) return loc;
            changed = true;
            return { ...loc, lingeringCharacters: lingering };
        });
        return changed ? enriched : locations;
    }

    // 若未安装数据库插件但存在楼层行迹、传闻地标或当前场景名，自动合成虚拟地点表，让纯文本卡也能拥有随探索生长的大地图
    function buildVirtualJourneyTable() {
        const { names, rumors, lastSeenByPlace } = collectLocalFootprintData();
        if (!names.length && !rumors.length) return null;
        const baseLocations = names.map((nm, idx) => ({
            id: `journey:${idx + 1}`,
            rowId: String(idx + 1),
            parentRowId: '',
            parentId: null,
            name: nm,
            x: null,
            y: null,
            description: nm === sceneName && liveSceneContext?.narration ? String(liveSceneContext.narration).slice(0, 80) : '旅途踏足之处。',
            characters: nm === sceneName && Array.isArray(liveSceneContext?.present) ? liveSceneContext.present : [],
            lingeringCharacters: [],
            order: idx + 1,
            rowIndex: idx,
            issues: [],
            virtual: true,
        }));
        const existingKeys = new Set(names.map(normalizePlaceKey).filter(Boolean));
        for (const rm of rumors) {
            const rk = normalizePlaceKey(rm.name);
            if (!rk || existingKeys.has(rk)) continue;
            existingKeys.add(rk);
            const idx = baseLocations.length;
            baseLocations.push({
                id: `rumor:${rk}`,
                rowId: `rm_${idx + 1}`,
                parentRowId: '',
                parentId: null,
                name: rm.name,
                x: null,
                y: null,
                description: rm.description || '旅途中听闻的未至之地。',
                characters: [],
                lingeringCharacters: [],
                order: idx + 1,
                rowIndex: idx,
                issues: [],
                virtual: true,
                rumor: true,
                dir: rm.dir || '',
                distance: rm.distance || '',
                from: rm.from || '',
                quote: rm.quote || '',
                source: rm.source || '',
                floor: rm.floor || 0,
            });
        }
        const locations = enrichLocationsWithMemory(baseLocations, lastSeenByPlace);
        return {
            uid: 'virtual_journey',
            name: '旅途舆图',
            columns: [],
            rows: locations.map(() => []),
            missingColumns: [],
            diagnostics: [],
            locations,
            virtual: true,
        };
    }

    // 合并本地离队角色轨迹记忆（全底图模式生效），并在「手绘生长舆图」模式下追加本地行迹与传闻虚拟节点（零写表）
    function mergeTableWithLocalFootprints(baseTable) {
        if (!baseTable || baseTable.virtual) return baseTable;
        const { names, rumors, lastSeenByPlace } = collectLocalFootprintData();
        const hasAnyLocal = names.length || rumors.length || Object.keys(lastSeenByPlace).length;
        if (!hasAnyLocal) return baseTable;

        const canAppendGrowingNodes = basemapSource() === 'auto' && resolveMapBasemap(baseTable, null).status === 'none';
        if (!canAppendGrowingNodes) {
            const enrichedOnly = enrichLocationsWithMemory(baseTable.locations, lastSeenByPlace);
            return enrichedOnly === baseTable.locations ? baseTable : { ...baseTable, locations: enrichedOnly };
        }

        const existingKeys = new Set();
        for (const loc of baseTable.locations) {
            const k = normalizePlaceKey(loc.name);
            if (k) existingKeys.add(k);
        }
        const extra = [];
        const extraRows = [];
        const colLen = Array.isArray(baseTable.columns) ? baseTable.columns.length : 0;
        for (const nm of names) {
            const fullKey = normalizePlaceKey(nm);
            const parts = String(nm).split(/\s*[·・\-—/]\s*/).filter(Boolean);
            const leafKey = normalizePlaceKey(parts[parts.length - 1] || nm);
            if (!fullKey || existingKeys.has(fullKey) || (leafKey && existingKeys.has(leafKey))) continue;
            existingKeys.add(fullKey);
            const rowIndex = baseTable.rows.length + extraRows.length;
            extraRows.push(new Array(colLen).fill(''));
            extra.push({
                id: `footprint:${fullKey}`,
                rowId: `fp_${extra.length + 1}`,
                parentRowId: '',
                parentId: null,
                name: nm,
                x: null,
                y: null,
                description: nm === sceneName && liveSceneContext?.narration ? String(liveSceneContext.narration).slice(0, 80) : '旅途新踏足之处（本地记录）。',
                characters: nm === sceneName && Array.isArray(liveSceneContext?.present) ? liveSceneContext.present : [],
                lingeringCharacters: [],
                order: baseTable.locations.length + extra.length + 1,
                rowIndex,
                issues: [],
                virtual: true,
            });
        }
        for (const rm of rumors) {
            const rk = normalizePlaceKey(rm.name);
            if (!rk || existingKeys.has(rk)) continue;
            existingKeys.add(rk);
            const rowIndex = baseTable.rows.length + extraRows.length;
            extraRows.push(new Array(colLen).fill(''));
            extra.push({
                id: `rumor:${rk}`,
                rowId: `rm_${extra.length + 1}`,
                parentRowId: '',
                parentId: null,
                name: rm.name,
                x: null,
                y: null,
                description: rm.description || '旅途中听闻的未至之地。',
                characters: [],
                lingeringCharacters: [],
                order: baseTable.locations.length + extra.length + 1,
                rowIndex,
                issues: [],
                virtual: true,
                rumor: true,
                dir: rm.dir || '',
                distance: rm.distance || '',
                from: rm.from || '',
                quote: rm.quote || '',
                source: rm.source || '',
                floor: rm.floor || 0,
            });
        }
        const combined = extra.length ? [...baseTable.locations, ...extra] : baseTable.locations;
        const enriched = enrichLocationsWithMemory(combined, lastSeenByPlace);
        if (!extra.length && enriched === baseTable.locations) return baseTable;
        return { ...baseTable, rows: [...baseTable.rows, ...extraRows], locations: enriched };
    }

    const activeTable = () => {
        const base = model.tables.find(table => table.uid === activeUid);
        return base ? mergeTableWithLocalFootprints(base) : buildVirtualJourneyTable();
    };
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
            const target = root, readCtrl = tableReadController = new AbortController();
            void recoverMediaOperation(global || globalThis, read, { signal: readCtrl.signal, isActive: () => Boolean(root) && root === target,
                observe: async () => ({ completed: true, value: await read() }) })
                .then(next => { if (!next?.cancelled && root === target) { message = ''; applyModel(next); } })
                .catch(() => {});
        }
    }

    function applyModel(next) {
        model = next;
        if (model.status !== 'ready') {
            activeUid = ''; parentId = null; selectedId = null; currentId = null; editPins = false;
        }
        if (!model.tables.find(t => t.uid === activeUid)) { activeUid = model.tables[0]?.uid || ''; parentId = null; selectedId = null; editPins = false; }
        const table = activeTable();
        if (table && parentId && !table.locations.some(loc => loc.id === parentId && !loc.issues.includes('地点ID重复') && !loc.issues.includes('父级循环'))) parentId = null;
        if (!selected()) selectedId = null;
        if (currentId && !table?.locations.some(loc => loc.id === currentId)) currentId = null;
        if (!currentId && sceneName) {
            if (model.status === 'ready') {
                const parts = sceneName.split(/\s*[·・\-—/]\s*/).filter(Boolean);
                const leaf = parts[parts.length - 1] || sceneName;
                const match = locateMapScene(model, sceneName).location ? locateMapScene(model, sceneName) : locateMapScene(model, leaf);
                if (match.location) {
                    activeUid = match.location.table.uid;
                    parentId = match.location.location.parentId;
                    currentId = match.location.location.id;
                    message = '';
                } else {
                    const eff = activeTable();
                    const fpHit = eff?.locations.find(l => normalizePlaceKey(l.name) === normalizePlaceKey(sceneName));
                    if (fpHit) {
                        currentId = fpHit.id;
                        message = '';
                    }
                }
            } else if (table?.virtual) {
                const vHit = table.locations.find(l => l.name === sceneName);
                if (vHit) currentId = vHit.id;
            }
        }
        render();
    }

    function open(overlay, settings, scene = '', time = '', weather = '', sceneContext = null) {
        if (root) return { ok: true, reason: 'already-open' };
        if (!overlay || !doc?.createElement) return { ok: false, reason: 'missing-map-container' };
        message = '';
        sourceOpen = false;
        editPins = false;
        expandAll = false;
        fannedClusterId = '';
        pendingFocusLocId = '';
        pendingSeekNpc = '';
        lastClusterSig = '';
        lastBoundsSig = '';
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
        selectedId = null;
        root = doc.createElement('div');
        root.id = 'igs-map-panel';
        root.setAttribute('role', 'dialog');
        root.setAttribute('aria-modal', 'true');
        root.setAttribute('aria-label', '大地图');
        root.setAttribute('data-map-time', normalizeMapTime(timeBucket(sceneTime)) || 'day');
        root.addEventListener('click', onClick);
        container.appendChild(root);
        overlay.classList?.toggle('igs-record-screen-open', true);
        setStagePauseReason(overlay, 'panel:map', true);
        unwatchLayout = watchRecordPageLayout(root, doc);
        applyTransparentGlassMaterial(root, settings?.glassOpacity, { backdropFilter: settings?.glassBackdropFilter });
        client = createShujukuClient((global || globalThis).AutoCardUpdaterAPI || null);
        try { client.registerCallback(callback); } catch (_) { /* Optional subscription must not block browsing. */ }
        reload();
        if (sceneName && model.status === 'ready') {
            const parts = sceneName.split(/\s*[·・\-—/]\s*/).filter(Boolean);
            const leaf = parts[parts.length - 1] || sceneName;
            const match = locateMapScene(model, sceneName).location ? locateMapScene(model, sceneName) : locateMapScene(model, leaf);
            if (match.location) {
                activeUid = match.location.table.uid;
                parentId = match.location.location.parentId;
                currentId = match.location.location.id;
            } else {
                const eff = activeTable();
                const fpHit = eff?.locations.find(l => normalizePlaceKey(l.name) === normalizePlaceKey(sceneName));
                if (fpHit) currentId = fpHit.id;
                else if (match.ambiguous) message = '场景名称重复，无法确定当前地点';
                else message = '当前场景未在地图中定位';
            }
            render();
        }
        root.querySelector?.('[data-map-act="close"]')?.focus?.();
        return { ok: true };
    }

    function close() {
        tableReadController?.abort(); tableReadController = null;
        customIntent += 1; cacheGeneration += 1; ownedLeases.releaseAll(); ownedLoading.clear();
        if (!root) return { ok: true, reason: 'not-open' };
        basemapToken++;
        basemapUrl = '';
        basemapState = 'none';
        pendingKey = '';
        editPins = false;
        activeAtlas = null;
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
        try { client?.unregisterCallback(callback); } catch (_) { /* Host may already be gone. */ }
        client = null;
        camera = null;
        const focus = previousFocus;
        previousFocus = null;
        focus?.focus?.();
        return { ok: true };
    }

    function focusHereNode() {
        const viewport = root?.querySelector?.('.igs-map-viewport');
        if (!viewport || !camera) return;
        const rect = viewport.getBoundingClientRect?.() || { width: world.width, height: world.height };
        const hereEl = root.querySelector('.igs-map-marker.igs-map-current') || root.querySelector('.igs-map-marker.igs-map-selected');
        if (!hereEl) { camera = null; render(); return; }
        const wx = Number.parseFloat(hereEl.style.left) || world.width / 2;
        const wy = Number.parseFloat(hereEl.style.top) || world.height / 2;
        camera = centerMapCamera(camera, rect.width || world.width, rect.height || world.height, world.width, world.height, wx, wy);
        applyCamera(true);
    }

    async function onClick(event) {
        event.stopPropagation?.();
        if (event.target === root) { close(); return; }
        const control = event.target?.closest?.('[data-map-act]');
        if (!control || !root?.contains(control)) {
            if ((sourceOpen || selectedId || fannedClusterId) && !event.target?.closest?.('.igs-map-dossier, .igs-map-source-menu, .igs-map-cartouche, .igs-map-foot, .igs-map-edit-bar')) {
                if (!dragMoved) {
                    sourceOpen = false;
                    selectedId = null;
                    fannedClusterId = '';
                    render();
                }
            }
            return;
        }
        event.preventDefault?.();
        event.stopPropagation?.();
        const action = control.getAttribute('data-map-act');
        const id = control.getAttribute('data-map-id');
        if (action === 'close') return close();
        if (action === 'jump-place' || action === 'locate-memory') {
            if (!id) return;
            const table = activeTable();
            const targetLoc = table?.locations?.find(l => l.id === id) || null;
            // 若目标地点处于「探索近域」裁切外的远方（如传闻或远行旧地），自动切为全境总览确保立即可见
            if (activeAtlas && targetLoc && !expandAll) {
                const hitNode = activeAtlas.nodes.find(n => n.id === id);
                if (!hitNode || hitNode.px < 24 || hitNode.px > world.width - 24 || hitNode.py < 24 || hitNode.py > world.height - 24) {
                    expandAll = true;
                    camera = null;
                }
            } else if (!activeAtlas) {
                camera = null;
            }
            selectedId = id;
            pendingFocusLocId = id;
            pendingSeekNpc = action === 'locate-memory' ? (control.getAttribute('data-map-npc') || '') : '';
            fannedClusterId = '';
            message = '';
            render();
            return;
        }
        if (action === 'seek-npc') {
            const npcName = control.getAttribute('data-map-npc') || '';
            return travel(npcName);
        }
        if (action === 'toggle-source') { sourceOpen = !sourceOpen; render(); return; }
        if (action === 'toggle-edit-pins') {
            editPins = !editPins;
            sourceOpen = false;
            if (editPins) selectedId = null;
            message = editPins ? '' : message;
            render();
            return;
        }
        if (action === 'reset-pins') {
            await clearPinOverrides();
            message = '已还原为默认地点位置';
            camera = null;
            render();
            return;
        }
        if (!['basemap-source', 'basemap-style', 'reroll', 'reroll-back', 'gen-palette', 'custom-upload', 'custom-url', 'custom-clear'].includes(action)) sourceOpen = false;
        if (action === 'deselect') { selectedId = null; pendingSeekNpc = ''; }
        if (action === 'refresh') return reload();
        if (action === 'focus-here') { focusHereNode(); return; }
        if (action === 'toggle-expand') { expandAll = !expandAll; fannedClusterId = ''; camera = null; render(); return; }
        if (action === 'fan-cluster') {
            if (editPins) return;
            fannedClusterId = fannedClusterId === id ? '' : (id || '');
            render();
            return;
        }
        if (action === 'table') {
            if (!model.tables.some(table => table.uid === id)) return;
            activeUid = id; parentId = null; selectedId = null; currentId = null; editPins = false; pendingSeekNpc = ''; message = ''; camera = null;
        }
        if (action === 'select') {
            if (editPins) return;
            if (!getMapChildren(activeTable(), parentId).some(loc => loc.id === id)) return;
            selectedId = selectedId === id ? null : id;
            pendingSeekNpc = '';
            message = '';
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
        if (action === 'zoom-in') { zoomViewport(1.35); return; }
        if (action === 'zoom-out') { zoomViewport(1 / 1.35); return; }
        if (action === 'reset-view') { camera = null; render(); return; }
        if (action === 'reroll') await writeStored(saltKey(), readSalt() + 1);
        if (action === 'reroll-back') await writeStored(saltKey(), Math.max(0, readSalt() - 1));
        if (action === 'basemap-source' && (id === 'auto' || id === 'flat' || id === 'custom' || id === 'builtin') && id !== basemapSource()) {
            await writeStored(BASEMAP_SOURCE_KEY, id === 'builtin' ? `builtin:${builtinStyle().id}` : id);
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

    async function travel(explicitNpc = '') {
        const loc = selected();
        if (!loc?.name || loc.issues?.includes('地点ID重复')) { message = '地点信息不完整，无法填入草稿'; render(); return; }
        const target = root, key = customKey();
        const seekName = String(explicitNpc || pendingSeekNpc || '').trim();
        const validSeek = seekName && Array.isArray(loc.lingeringCharacters) && loc.lingeringCharacters.some(x => x.name === seekName)
            ? seekName
            : (explicitNpc ? seekName : '');
        let draftText = validSeek
            ? `前往${loc.name}寻找${validSeek}`
            : (loc.rumor ? `循着传闻前往探寻${loc.name}` : `前往${loc.name}`);
        if (activeAtlas) {
            const hereKey = normalizePlaceKey(sceneName);
            const destKey = normalizePlaceKey(loc.name);
            const route = analyzeAtlasRoute(activeAtlas, hereKey, destKey, {
                worldview: activeEffectiveWorldview,
                weather: sceneWeather,
            });
            if (route?.estimate?.draftHint) {
                draftText = `${draftText}（${route.estimate.draftHint}）`;
            }
        }
        message = '正在填入草稿'; render();
        const result = await recover(() => fillDraft(draftText), { isActive: () => root === target && key === customKey() });
        if (result?.cancelled) return;
        message = '已填入草稿，尚未发送';
        render();
    }

    function updateAtlasScaleBar() {
        if (!root || !camera) return;
        const ruleEl = root.querySelector('[data-map-scale-rule]');
        const valEl = root.querySelector('[data-map-scale-val]');
        if (!valEl) return;
        const pxPerUnit = (activeAtlas?.bounds?.pxPerUnit || 320) * camera.k;
        const { barPx, label } = formatAtlasScale(pxPerUnit, activeEffectiveWorldview);
        if (ruleEl) ruleEl.style.width = `${barPx}px`;
        valEl.textContent = label;
    }

    function zoomViewport(factor, fx, fy) {
        const viewport = root?.querySelector?.('.igs-map-viewport');
        if (!viewport || !camera) return;
        const rect = viewport.getBoundingClientRect?.() || { width: 0, height: 0 };
        const px = Number.isFinite(fx) ? fx : (rect.width || world.width) / 2;
        const py = Number.isFinite(fy) ? fy : (rect.height || world.height) / 2;
        const nextCam = zoomMapCamera(camera, factor, px, py, baseK);
        camera = activeAtlas
            ? nextCam
            : clampMapCamera(nextCam, rect.width || world.width, rect.height || world.height, world.width, world.height);
        applyCamera(false);
        if (activeAtlas?.nodes?.length > 1) {
            const sig = computeClusterSignature(activeAtlas.nodes, camera.k, 33);
            if (sig !== lastClusterSig) {
                lastClusterSig = sig;
                if (fannedClusterId && !sig) fannedClusterId = '';
                render();
            }
        }
    }

    function applyCamera(smooth = false) {
        const worldLayer = root?.querySelector?.('.igs-map-world');
        if (worldLayer && camera) {
            worldLayer.classList?.toggle('is-panning-smooth', Boolean(smooth));
            worldLayer.style.transform = `translate(${camera.tx}px, ${camera.ty}px) scale(${camera.k})`;
        }
        if (camera) {
            const inv = camera.k > 0 ? Math.min(2.2, Math.max(0.65, 1 / camera.k)) : 1;
            root?.querySelectorAll?.('.igs-map-marker').forEach(marker => {
                const anchor = marker.classList.contains('is-emblem') ? '-50%, -50%' : '-50%, -100%';
                marker.style.transform = `translate(${anchor}) scale(${inv.toFixed(3)})`;
            });
            updateAtlasScaleBar();
        }
    }

    function bindViewportGestures(viewport) {
        if (!viewport?.addEventListener) return;
        const pointers = new Map();
        let lastPinch = 0;
        let draggingPin = null;

        viewport.addEventListener('wheel', event => {
            if (!camera) return;
            event.preventDefault?.();
            const rect = viewport.getBoundingClientRect?.() || { left: 0, top: 0 };
            zoomViewport(event.deltaY < 0 ? 1.18 : 1 / 1.18, event.clientX - rect.left, event.clientY - rect.top);
        }, { passive: false });

        viewport.addEventListener('dblclick', event => {
            if (editPins || !camera) return;
            const pin = event.target?.closest?.('.igs-map-marker [data-map-act="select"]');
            if (pin) {
                const id = pin.getAttribute('data-map-id');
                const table = activeTable();
                if (id && table && getMapChildren(table, id).length) {
                    parentId = id; selectedId = null; editPins = false; message = ''; camera = null;
                    render();
                    return;
                }
                return;
            }
            const rect = viewport.getBoundingClientRect?.() || { left: 0, top: 0 };
            zoomViewport(1.4, event.clientX - rect.left, event.clientY - rect.top);
        });

        viewport.addEventListener('pointerdown', event => {
            if (!camera || (event.pointerType === 'mouse' && event.button !== 0)) return;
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
                    x: Number.parseFloat(markerEl.style.left) || 0,
                    y: Number.parseFloat(markerEl.style.top) || 0,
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
                draggingPin.el.style.left = `${wx.toFixed(1)}px`;
                draggingPin.el.style.top = `${wy.toFixed(1)}px`;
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
                    if (!dragMoved && Math.abs(dx) + Math.abs(dy) < 2) return;
                    const panned = panMapCamera(camera, dx, dy);
                    camera = activeAtlas
                        ? panned
                        : clampMapCamera(panned, rect.width || world.width, rect.height || world.height, world.width, world.height);
                    dragMoved = true;
                    applyCamera(false);
                }
            } else if (pointers.size === 2) {
                const [a, b] = [...pointers.values()];
                const pinch = Math.hypot(a.x - b.x, a.y - b.y);
                if (lastPinch > 0 && pinch > 0) {
                    const fx = (a.x + b.x) / 2 - rect.left;
                    const fy = (a.y + b.y) / 2 - rect.top;
                    zoomViewport(pinch / lastPinch, fx, fy);
                    dragMoved = true;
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
                    const nx = done.x / world.width;
                    const ny = done.y / world.height;
                    const extra = activeAtlas?.bounds
                        ? {
                            wx: Number((activeAtlas.bounds.minWx + nx * activeAtlas.bounds.spanW).toFixed(3)),
                            wy: Number((activeAtlas.bounds.minWy + ny * activeAtlas.bounds.spanH).toFixed(3)),
                        }
                        : {};
                    await savePinOverride(done.id, nx, ny, extra);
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
        viewport.addEventListener('click', event => {
            if (!dragMoved && !editPins) return;
            const pin = event.target?.closest?.('.igs-map-marker [data-map-act="select"]');
            if (pin) { event.preventDefault?.(); event.stopPropagation?.(); }
        }, true);
    }

    function prepareBasemap(resolution, fallbackDims = MAP_FALLBACK_WORLD) {
        if (!root) return;
        if (resolution.status !== 'ok') {
            basemapUrl = '';
            world = { ...fallbackDims };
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
            const width = resolution.fixedWorld ? fallbackDims.width : (img.naturalWidth || 0);
            const height = resolution.fixedWorld ? fallbackDims.height : (img.naturalHeight || 0);
            if (!width || !height) { basemapState = 'failed'; world = { ...fallbackDims }; camera = null; render(); return; }
            if (world.width !== width || world.height !== height) camera = null;
            world = { width, height };
            basemapState = 'ready';
            render();
        };
        img.onerror = () => {
            if (token !== basemapToken || !root) return;
            basemapState = 'failed';
            world = { ...fallbackDims };
            camera = null;
            render();
        };
        img.src = basemapUrl;
    }

    function buildEditBarHtml() {
        if (!editPins) return '';
        const hasOverrides = Object.keys(readPinOverrides()).length > 0;
        return `<div class="igs-map-edit-bar"><span>拖动图钉微调位置，松手自动贴合安全陆地</span>` +
            (hasOverrides ? '<button type="button" data-map-act="reset-pins">还原默认</button>' : '') +
            '<button type="button" class="is-done" data-map-act="toggle-edit-pins">完成</button></div>';
    }

    function buildTrailsSvgHtml(atlas, hereNode, selectedNode, isDark, leaderLines = []) {
        if (!atlas && !leaderLines.length) return '';
        const W = world.width || ATLAS_CANVAS_WIDTH;
        const H = world.height || ATLAS_CANVAS_HEIGHT;
        const haloCol = isDark ? 'rgba(11, 20, 34, 0.72)' : 'rgba(242, 234, 216, 0.80)';
        const vermilion = isDark ? '#f59e0b' : '#b83b2b';
        const leaderInk = isDark ? 'rgba(214, 234, 252, 0.76)' : 'rgba(56, 40, 26, 0.68)';
        let inner = '';

        if (atlas) {
            const { bounds, walkedEdges, nodes, roads } = atlas;
            const toPx = ([wx, wy]) => [
                ((wx - bounds.minWx) / bounds.spanW) * W,
                ((wy - bounds.minWy) / bounds.spanH) * H,
            ];
            const pathD = (pts) => pts.map((p, i) => {
                const [x, y] = toPx(p);
                return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
            }).join(' ');

            for (const edge of walkedEdges) {
                if (!edge.points || edge.points.length < 2) continue;
                const d = pathD(edge.points);
                inner += `<path d="${d}" fill="none" stroke="${haloCol}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`;
                inner += `<path d="${d}" fill="none" stroke="${vermilion}" stroke-width="2.35" stroke-dasharray="8 6" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>`;
            }

            if (hereNode && selectedNode && hereNode.pKey !== selectedNode.pKey) {
                const route = analyzeAtlasRoute(atlas, hereNode.pKey, selectedNode.pKey, {
                    worldview: activeEffectiveWorldview,
                    weather: sceneWeather,
                });
                const routePts = route?.points;
                if (routePts && routePts.length >= 2) {
                    const d = pathD(routePts);
                    const accentCol = isDark ? '#58c8ff' : '#d9a441';
                    const glowCol = isDark ? 'rgba(64, 192, 255, 0.34)' : 'rgba(242, 212, 155, 0.36)';
                    inner += `<path d="${d}" fill="none" stroke="${glowCol}" stroke-width="7" stroke-linecap="round"/>`;
                    inner += `<path d="${d}" fill="none" stroke="${accentCol}" stroke-width="2.6" stroke-dasharray="4 7" stroke-linecap="round"/>`;

                    // 沿路线多点采样 + 法向微偏，自动避开所有途经图钉与图钉下方标签带，杜绝里程胶囊被中途图钉遮挡！
                    const est = route.estimate;
                    const badgeLabel = est.compactBadge || est.shortDist;
                    const pillW = Math.max(66, Math.round(badgeLabel.length * 10.6 + 20));
                    const pxPts = routePts.map(toPx);
                    const cumLen = [0];
                    for (let i = 0; i + 1 < pxPts.length; i++) {
                        cumLen.push(cumLen[i] + Math.hypot(pxPts[i + 1][0] - pxPts[i][0], pxPts[i + 1][1] - pxPts[i][1]));
                    }
                    const totalPx = cumLen[cumLen.length - 1] || 1;
                    const sampleAtFrac = (frac) => {
                        const targetL = totalPx * frac;
                        for (let i = 0; i + 1 < pxPts.length; i++) {
                            if (cumLen[i + 1] >= targetL || i + 2 === pxPts.length) {
                                const segL = Math.max(1e-4, cumLen[i + 1] - cumLen[i]);
                                const t = Math.max(0, Math.min(1, (targetL - cumLen[i]) / segL));
                                const x = pxPts[i][0] + (pxPts[i + 1][0] - pxPts[i][0]) * t;
                                const y = pxPts[i][1] + (pxPts[i + 1][1] - pxPts[i][1]) * t;
                                const ang = Math.atan2(pxPts[i + 1][1] - pxPts[i][1], pxPts[i + 1][0] - pxPts[i][0]);
                                return { x, y, nx: -Math.sin(ang), ny: Math.cos(ang) };
                            }
                        }
                        return { x: pxPts[0][0], y: pxPts[0][1], nx: 0, ny: -1 };
                    };
                    const scoreSpot = (cx, cy) => {
                        if (cx - pillW * 0.5 < 44 || cx + pillW * 0.5 > W - 44 || cy < 58 || cy > H - 72) return -1e6;
                        // 避让左下角详情签卡区与左上角图幅铭牌区，防止里程胶囊被浮层挡住
                        const inDossier = cx - pillW * 0.5 < 510 && cy > H - 430;
                        const inTitle = cx - pillW * 0.5 < 440 && cy < 275;
                        const uiPenalty = (inDossier ? -520 : 0) + (inTitle ? -420 : 0);
                        let minClear = 9999;
                        for (const n of nodes) {
                            const dPin = Math.hypot(cx - n.px, cy - n.py) - 34;
                            // 图钉下方 28~44px 为地名标签带，加权避让
                            const dxLbl = Math.max(0, Math.abs(cx - n.px) - (pillW * 0.5 + 62));
                            const dyLbl = Math.max(0, Math.abs(cy - (n.py + 30)) - 22);
                            const dLbl = Math.hypot(dxLbl, dyLbl);
                            minClear = Math.min(minClear, dPin, dLbl);
                        }
                        return minClear + uiPenalty;
                    };
                    let bestSpot = null;
                    let bestScore = -Infinity;
                    for (const frac of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82, 0.12, 0.88]) {
                        const s = sampleAtFrac(frac);
                        for (const off of [-16, 16, -28, 28]) {
                            const cx = s.x + s.nx * off;
                            const cy = s.y + s.ny * off;
                            const centerBias = -Math.abs(frac - 0.5) * 18;
                            const sc = scoreSpot(cx, cy) + centerBias;
                            if (sc > bestScore) {
                                bestScore = sc;
                                bestSpot = [cx, cy];
                            }
                        }
                    }
                    const pillPos = bestSpot || [pxPts[Math.floor(pxPts.length / 2)][0], pxPts[Math.floor(pxPts.length / 2)][1] - 16];
                    const pillBg = isDark ? 'rgba(9, 22, 38, 0.92)' : 'rgba(26, 21, 16, 0.92)';
                    const pillText = isDark ? '#c6ecff' : '#f7e4b4';
                    inner += `<g class="igs-map-route-badge" transform="translate(${pillPos[0].toFixed(1)},${pillPos[1].toFixed(1)})">` +
                        `<rect x="${(-pillW / 2).toFixed(1)}" y="-11" width="${pillW}" height="22" rx="11" fill="${pillBg}" stroke="${accentCol}" stroke-width="1.15"/>` +
                        `<text x="0" y="1" text-anchor="middle" dominant-baseline="middle" fill="${pillText}" font-size="11" font-weight="700">${escapeHtml(badgeLabel)}</text>` +
                    `</g>`;
                }
            }

            for (const n of nodes) {
                if (!n.visited || n.current) continue;
                inner += `<ellipse cx="${n.px.toFixed(1)}" cy="${(n.py + 2).toFixed(1)}" rx="20" ry="15" fill="none" stroke="${vermilion}" stroke-width="1.65" stroke-dasharray="24 5 16 4" opacity="0.58"/>`;
            }
        }

        // 聚簇扇形展开引线（带城内真实落点小墨珠）与防遮挡外移地名细引线
        for (const ln of leaderLines) {
            const x1 = ln.x1.toFixed(1), y1 = ln.y1.toFixed(1);
            const x2 = ln.x2.toFixed(1), y2 = ln.y2.toFixed(1);
            inner += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${haloCol}" stroke-width="3.0" stroke-linecap="round"/>`;
            if (ln.kind === 'fan') {
                inner += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ln.current ? '#d9a441' : leaderInk}" stroke-width="1.45" stroke-dasharray="3 3" stroke-linecap="round"/>`;
                inner += `<circle cx="${x1}" cy="${y1}" r="3.2" fill="${ln.current ? '#d9a441' : leaderInk}" stroke="${haloCol}" stroke-width="1.1"/>`;
            } else {
                inner += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${leaderInk}" stroke-width="1.15" stroke-linecap="round"/>`;
            }
        }

        return `<svg class="igs-map-trails" viewBox="0 0 ${W} ${H}" aria-hidden="true">${inner}</svg>`;
    }

    function render() {
        if (!root) return;
        ownedLeases.begin();
        renderCount++;
        const table = activeTable();
        const parent = table?.locations.find(loc => loc.id === parentId);
        const children = table ? getMapChildren(table, parentId) : [];
        const overrides = readPinOverrides();
        const pins = children.filter(loc => loc.x !== null && loc.y !== null && loc.rowId && loc.name && !loc.issues.length);
        const floating = children.filter(loc => !pins.includes(loc) && loc.rowId && loc.name
            && !loc.issues.includes('地点ID重复') && !loc.issues.includes('父级循环'));
        const autoPoints = autoPlaceMapPoints(pins.map(loc => ({ x: loc.x, y: loc.y })), floating.length, world.width / world.height);
        const rawMarkers = [
            ...pins.map(loc => {
                const ov = overrides[loc.id];
                return { loc, x: ov ? ov.x : loc.x, y: ov ? ov.y : loc.y, auto: false, manual: Boolean(ov), override: ov || null };
            }),
            ...floating.map((loc, index) => {
                const ov = overrides[loc.id];
                return {
                    loc,
                    x: ov ? ov.x : (autoPoints[index]?.x ?? 0.5),
                    y: ov ? ov.y : (autoPoints[index]?.y ?? 0.5),
                    auto: !ov,
                    manual: Boolean(ov),
                    override: ov || null,
                };
            }),
        ];

        const current = table?.locations.find(loc => loc.id === currentId) || null;
        const currentChain = currentId ? [currentId, ...mapAncestors(table, currentId)] : [];
        const hereId = rawMarkers.find(item => currentChain.includes(item.loc.id))?.loc.id || null;
        const hereLoc = rawMarkers.find(item => item.loc.id === hereId)?.loc || null;
        const hereInside = hereId && hereId !== currentId ? current : null;
        const hereTag = hereInside ? `你在这里 · ${hereInside.name}` : '你在这里';

        const effectiveWv = resolveAtlasWorldview({
            worldview: sceneWorldview,
            texts: [
                sceneName,
                ...(table?.locations || []).flatMap(l => [l.name, l.description]),
            ],
        });
        activeEffectiveWorldview = effectiveWv;
        const atlasPal = getAtlasPalette(effectiveWv);

        const baseResolution = table && !table.virtual ? resolveMapBasemap(table, parentId) : { status: 'none', url: '', reason: '' };
        const source = basemapSource();
        const useGrowingAtlas = Boolean(table && baseResolution.status === 'none' && source === 'auto');
        const useFlatVector = Boolean(table && baseResolution.status === 'none' && source === 'flat');

        let generated = null;
        if (useGrowingAtlas) {
            generated = requestGeneratedAtlas(table, parent, rawMarkers, hereLoc?.name || sceneName, effectiveWv);
            // 若点进数据库二级室内子表（scale === 'interior'），自动转交 interior.js 蓝图渲染
            if (generated?.status === 'skipped') {
                generated = requestGeneratedFlat(table, parent, rawMarkers);
            }
        } else if (useFlatVector) {
            activeAtlas = null;
            generated = requestGeneratedFlat(table, parent, rawMarkers);
        } else {
            activeAtlas = null;
        }

        const isAtlasActive = Boolean(useGrowingAtlas && activeAtlas);
        const customUrl = table && baseResolution.status === 'none' && source === 'custom' ? readCustom() : '';
        const builtin = !useGrowingAtlas && !useFlatVector && baseResolution.status === 'none'
            ? resolveBuiltinBasemap(builtinStyle(), timeBucket(sceneTime))
            : null;
        const targetWorldDims = isAtlasActive
            ? { width: ATLAS_CANVAS_WIDTH, height: ATLAS_CANVAS_HEIGHT }
            : MAP_FALLBACK_WORLD;

        const isGeneratedReady = Boolean(generated && generated.status === 'ready');
        const resolution = customUrl
            ? { status: 'ok', url: customUrl, reason: '' }
            : generated && generated.status !== 'failed'
                ? (isGeneratedReady
                    ? {
                        status: 'ok',
                        url: generated.result.url,
                        reason: '',
                        fixedWorld: isAtlasActive,
                        ownTimeArt: !isAtlasActive,
                        flatPalette: !isAtlasActive ? (generated.result.palette || effectivePalette()) : '',
                    }
                    : { status: 'none', url: '', reason: '' })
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

        if (activeAtlas) {
            const bSig = `${activeAtlas.bounds.spanW.toFixed(2)}:${activeAtlas.bounds.centerWx.toFixed(2)},${activeAtlas.bounds.centerWy.toFixed(2)}:${expandAll}`;
            if (bSig !== lastBoundsSig) {
                lastBoundsSig = bSig;
                camera = null;
            }
        }

        const renders = renderCount;
        prepareBasemap(resolution, targetWorldDims);
        if (!root || renders !== renderCount) return;

        const paperCss = `rgb(${atlasPal.paper.join(',')})`;
        root.style.setProperty('--igs-atlas-paper', paperCss);
        root.setAttribute('data-atlas-scheme', resolution.flatPalette === 'dark' ? 'dark' : atlasPal.scheme);

        const ownTimeArt = resolution.ownTimeArt ?? OWN_TIME_ART.test(resolution.url || '');
        const tBucket = normalizeMapTime(timeBucket(sceneTime)) || 'day';
        const lighting = resolveMapLighting({ time: sceneTime, weather: sceneWeather, defaultHour: 12 });
        const allowFlatGlow = Boolean(resolution.flatPalette === 'dark');
        const lightsUrl = isGeneratedReady
            ? (isAtlasActive || allowFlatGlow ? generated.result.lightsUrl : '')
            : resolution.status === 'ok' && !ownTimeArt ? requestMarkerLights(rawMarkers) : '';
        const lit = basemapState === 'ready' && Boolean(basemapUrl);
        const basemapFilter = lit
            ? (isAtlasActive
                ? (tBucket === 'night' || tBucket === 'minight' ? 'brightness(0.76) saturate(0.88) hue-rotate(-6deg)'
                    : tBucket === 'dusk' || tBucket === 'dawn' ? 'sepia(0.14) saturate(1.08) brightness(0.95)' : '')
                : mapBasemapFilter(lighting, { ownTimeArt }))
            : '';

        const sourceHtml = table && baseResolution.status === 'none' ? basemapSourceHtml(generated) : '';

        // 构造三级图钉节点（hub 主章 / spot 街坊次钉 / rumor 传闻签钉）、近距聚簇展开与防遮挡引线排位
        let displayMarkers = [];
        if (isAtlasActive) {
            const byLocId = new Map(rawMarkers.map(m => [m.loc.id, m]));
            displayMarkers = activeAtlas.nodes
                .map(n => {
                    const m = byLocId.get(n.id);
                    if (!m) return null;
                    const isHere = m.loc.id === hereId || n.current;
                    return {
                        loc: m.loc,
                        px: n.px,
                        py: n.py,
                        pKey: n.pKey,
                        category: n.category,
                        tier: isHere ? 'hub' : (n.markerTier || 'hub'),
                        visited: n.visited,
                        current: isHere,
                        fresh: n.fresh,
                    };
                })
                .filter(Boolean);
        } else {
            const resolvedMap = isGeneratedReady && Array.isArray(generated?.result?.resolvedPoints)
                ? new Map(generated.result.resolvedPoints.map(pt => [pt.id, pt]))
                : null;
            displayMarkers = rawMarkers.map(m => {
                const resolved = resolvedMap?.get(m.loc.id);
                const nx = resolved ? resolved.x : m.x;
                const ny = resolved ? resolved.y : m.y;
                const pt = mapPinWorldPoint(nx, ny, world.width, world.height);
                return {
                    loc: m.loc,
                    px: pt.x,
                    py: pt.y,
                    pKey: normalizePlaceKey(m.loc.name),
                    category: classifyAtlasPlace(m.loc.name, m.loc.description),
                    tier: 'hub',
                    visited: !m.loc.rumor,
                    current: m.loc.id === hereId,
                    fresh: false,
                };
            });
        }

        const estViewRect = root.querySelector?.('.igs-map-viewport')?.getBoundingClientRect?.();
        const estK = camera?.k || (estViewRect?.width ? Math.min(estViewRect.width / world.width, estViewRect.height / world.height) : 0.72);
        const mergePx = isAtlasActive ? 33 : 0;
        const laidOut = layoutAtlasMarkers(displayMarkers, {
            cameraK: estK,
            selectedId: selectedId || '',
            fannedClusterId,
            editPins,
            mergeScreenPx: mergePx,
        });
        lastClusterSig = isAtlasActive ? computeClusterSignature(displayMarkers, estK, mergePx) : '';

        const pinsHtml = laidOut.items.map(m => {
            const { loc, dispPx, dispPy, category, tier, visited, current: isHere, fresh, clusterCount, clusterId, clusterSummary, labelSide, labelOffsetPx } = m;
            const isCluster = clusterCount > 1;
            const stateClass = [
                'is-emblem',
                `is-tier-${tier || 'hub'}`,
                isCluster ? 'is-cluster' : '',
                isHere ? 'igs-map-current' : visited ? 'igs-map-visited' : 'igs-map-rumor',
                loc.id === selectedId ? 'igs-map-selected' : '',
                editPins ? 'is-editing' : '',
            ].filter(Boolean).join(' ');
            const people = loc.characters || [];
            const lingering = Array.isArray(loc.lingeringCharacters)
                ? loc.lingeringCharacters.filter(x => !people.includes(x.name))
                : [];
            const renderDot = (name) => {
                const avUrl = options.avatarFor?.(name) || '';
                return avUrl
                    ? `<i><img src="${escapeHtml(avUrl)}" alt="" draggable="false" referrerpolicy="no-referrer"></i>`
                    : `<i>${personInitial(name)}</i>`;
            };
            const livePeopleHtml = people.length
                ? `<span class="igs-map-people" aria-hidden="true">${people.slice(0, 3).map(renderDot).join('')}${people.length > 3 ? `<i>+${people.length - 3}</i>` : ''}</span>`
                : '';
            const lingerPeopleHtml = lingering.length
                ? `<span class="igs-map-people is-lingering" title="上次现身：${escapeHtml(lingering.map(x => `${x.name}（第${x.floor}楼${x.time ? `·${x.time}` : ''}）`).join('、'))}" aria-hidden="true">${lingering.slice(0, people.length ? 2 : 3).map(x => renderDot(x.name)).join('')}${lingering.length > (people.length ? 2 : 3) ? `<i>+${lingering.length - (people.length ? 2 : 3)}</i>` : ''}</span>`
                : '';
            const peopleHtml = `${livePeopleHtml}${lingerPeopleHtml}`;
            const statusHint = isCluster
                ? `含 ${clusterCount} 处近邻地点：${clusterSummary}，点击展开`
                : (isHere ? hereTag : visited ? '已踏足' : '传闻未至');
            const label = isCluster
                ? `展开「${loc.name}」周边 ${clusterCount} 处地点（${clusterSummary}）`
                : `查看${loc.name}（${statusHint}）${people.length ? `，${people.length} 位角色在此` : ''}${lingering.length ? `，曾现身：${lingering.map(x => x.name).join('、')}` : ''}`;
            const actAttr = isCluster ? 'fan-cluster' : 'select';
            const actId = isCluster ? clusterId : loc.id;
            const badgeHtml = isCluster
                ? `<span class="igs-map-cluster-badge" aria-hidden="true">×${clusterCount}</span>`
                : (fresh && !isHere)
                    ? `<span class="igs-map-fresh-seal" aria-hidden="true">新</span>`
                    : (!visited && loc.rumor)
                        ? `<span class="igs-map-rumor-seal" aria-hidden="true">约</span>`
                        : '';
            const customLblStyle = labelSide === 'custom' && labelOffsetPx
                ? ` style="left:calc(50% + ${labelOffsetPx.dx.toFixed(1)}px);top:calc(50% + ${labelOffsetPx.dy.toFixed(1)}px);transform:translate(-50%,-50%)"`
                : '';
            const nameParts = String(loc.name || '').split(/\s*[·・\-—/]\s*/).filter(Boolean);
            const shortText = (isAtlasActive && tier === 'spot' && !isHere && loc.id !== selectedId && !isCluster && nameParts.length >= 2)
                ? nameParts[nameParts.length - 1]
                : loc.name;
            return `<div class="igs-map-marker ${stateClass}" data-label-side="${labelSide}" data-pin-tier="${tier || 'hub'}" data-map-loc-id="${escapeHtml(loc.id)}" data-map-loc-name="${escapeHtml(loc.name)}" style="left:${dispPx.toFixed(1)}px;top:${dispPy.toFixed(1)}px">` +
                (isHere ? `<span class="igs-map-here" aria-hidden="true">${escapeHtml(hereTag)}</span>` : '') +
                `<button type="button" data-map-act="${actAttr}" data-map-id="${escapeHtml(actId)}" aria-label="${escapeHtml(label)}" ${loc.id === selectedId && !isCluster ? 'aria-current="location"' : ''}>` +
                    `<span class="igs-map-medallion">${buildAtlasEmblemSvg(category)}${badgeHtml}</span>` +
                `</button>` +
                `<span class="igs-map-label"${customLblStyle} data-map-act="${actAttr}" data-map-id="${escapeHtml(actId)}"><span class="igs-map-label-text">${escapeHtml(shortText)}</span>${peopleHtml}</span>` +
            `</div>`;
        }).join('');

        const hereNode = isAtlasActive ? activeAtlas.nodes.find(n => n.id === hereId || n.current) : null;
        const selectedNode = isAtlasActive && selectedId ? activeAtlas.nodes.find(n => n.id === selectedId) : null;
        const trailsSvgHtml = (isAtlasActive || laidOut.leaderLines.length)
            ? buildTrailsSvgHtml(isAtlasActive ? activeAtlas : null, hereNode, selectedNode, atlasPal.scheme === 'dark', laidOut.leaderLines)
            : '';

        const regionTitle = parent?.name
            || (table?.name && !/^(?:场景)?地点表$|^地图表?$/.test(table.name) ? table.name : '')
            || (sceneName ? sceneName.split(/\s*[·・\-—/]\s*/)[0] : '')
            || '探索舆图';
        const visitedStat = isAtlasActive
            ? `已踏足 ${activeAtlas.visitedCount} / ${activeAtlas.totalCount} 处`
            : `${displayMarkers.length} 处地点`;
        const metaItems = [
            WORLDVIEW_SHORT[effectiveWv] || '舆图',
            TIME_SHORT[tBucket] || sceneTime || '白昼',
            visitedStat,
        ].filter(Boolean);
        const tabsHtml = model.tables.length > 1
            ? `<nav class="igs-map-tabs" aria-label="选择地图">${model.tables.map(item =>
                `<button type="button" class="igs-rp-chip" aria-pressed="${item.uid === activeUid ? 'true' : 'false'}" data-map-act="table" data-map-id="${escapeHtml(item.uid)}" ${item.uid === activeUid ? 'aria-current="true"' : ''}>${escapeHtml(item.name)}</button>`).join('')}</nav>`
            : '';
        const levels = levelsHtml(table);

        // 汇总本层所有离队同伴轨迹记忆，供左上角「同伴动向」快选条一键定位与规划寻访路线
        const memoryEntries = [];
        const seenMemNames = new Set();
        for (const m of displayMarkers) {
            for (const npc of m.loc.lingeringCharacters || []) {
                if (!npc?.name || npc.foe || seenMemNames.has(npc.name)) continue;
                seenMemNames.add(npc.name);
                memoryEntries.push({ npc, loc: m.loc });
            }
        }
        memoryEntries.sort((a, b) => (b.npc.floor || 0) - (a.npc.floor || 0));
        const memoryStripHtml = (memoryEntries.length && !editPins)
            ? `<div class="igs-map-memory-strip" role="group" aria-label="离队同伴轨迹">` +
                `<span class="igs-map-memory-label">同伴去向</span>` +
                `<div class="igs-map-memory-list">${memoryEntries.slice(0, 4).map(({ npc, loc }) => {
                    const avUrl = options.avatarFor?.(npc.name) || '';
                    const avInner = avUrl
                        ? `<img src="${escapeHtml(avUrl)}" alt="" draggable="false" referrerpolicy="no-referrer">`
                        : personInitial(npc.name);
                    const shortPlace = String(loc.name || '').split(/\s*[·・\-—/]\s*/).pop() || loc.name;
                    const active = selectedId === loc.id;
                    return `<button type="button" class="igs-map-memory-pill${active ? ' is-active' : ''}" data-map-act="locate-memory" data-map-id="${escapeHtml(loc.id)}" data-map-npc="${escapeHtml(npc.name)}" title="定位 ${escapeHtml(npc.name)} 上次现身地：${escapeHtml(loc.name)}（第${npc.floor}楼${npc.time ? `·${npc.time}` : ''}）">` +
                        `<span class="igs-map-memory-av" aria-hidden="true">${avInner}</span>` +
                        `<span class="igs-map-memory-name">${escapeHtml(npc.name)}</span>` +
                        `<span class="igs-map-memory-loc">${escapeHtml(shortPlace)}</span>` +
                        `<i class="igs-map-memory-floor">第${npc.floor}楼</i>` +
                    `</button>`;
                }).join('')}${memoryEntries.length > 4 ? `<span class="igs-map-memory-more">+${memoryEntries.length - 4}</span>` : ''}</div>` +
            `</div>`
            : '';

        const cartoucheHtml = `<aside class="igs-map-cartouche" aria-label="当前地域信息">` +
            `<div class="igs-map-cartouche-main">` +
                `<div class="igs-map-seal">${COMPASS_SEAL_SVG}</div>` +
                `<div class="igs-map-plaque">` +
                    `<p class="igs-map-plaque-meta">${metaItems.map(s => `<span>${escapeHtml(s)}</span>`).join('<i aria-hidden="true">·</i>')}</p>` +
                    `<div class="igs-map-plaque-row">` +
                        `<h3 class="igs-map-plaque-title">${escapeHtml(regionTitle)}</h3>` +
                        (hereId ? `<button type="button" class="igs-map-here-chip" data-map-act="focus-here" title="镜头回到主角当前所在">定位所在</button>` : '') +
                    `</div>` +
                    (hereLoc ? `<p class="igs-map-plaque-sub">当前所在：${escapeHtml(hereInside ? `${hereLoc.name} · ${hereInside.name}` : hereLoc.name)}</p>` : '') +
                `</div>` +
            `</div>` +
            (levels ? `<div class="igs-map-cartouche-levels">${levels}</div>` : '') +
            tabsHtml +
            memoryStripHtml +
        `</aside>`;

        const place = selected();
        let dossierHtml = '';
        if (place && !editPins) {
            const pMarker = displayMarkers.find(m => m.loc.id === place.id);
            const catLabel = ATLAS_CATEGORY_LABELS[pMarker?.category] || '场所';
            const stateBadge = place.id === hereId ? hereTag : pMarker?.visited ? '已踏足' : '传闻未至';
            const detailSceneImage = sceneAssetUrl(place.name);
            const detailArtHtml = detailSceneImage
                ? `<div class="igs-map-dossier-art"><img src="${escapeHtml(detailSceneImage)}" alt="" aria-hidden="true" draggable="false" referrerpolicy="no-referrer"></div>`
                : '';
            const detailPeople = place.characters || [];
            const detailLingering = Array.isArray(place.lingeringCharacters)
                ? place.lingeringCharacters.filter(item => !detailPeople.includes(item.name))
                : [];
            const livePeopleBlock = detailPeople.length
                ? `<div class="igs-map-card-people"><p>${table?.place ? '位于此处的角色' : '在场人物'}</p><div>${detailPeople.map(name => {
                    const url = options.avatarFor?.(name) || '';
                    const avInner = url
                        ? `<img src="${escapeHtml(url)}" alt="" draggable="false" referrerpolicy="no-referrer">`
                        : personInitial(name);
                    return `<span class="igs-map-card-person"><span class="igs-map-card-person-avatar" aria-hidden="true">${avInner}</span><span>${escapeHtml(name)}</span></span>`;
                }).join('')}</div></div>`
                : '';
            const lingeringPeopleBlock = detailLingering.length
                ? `<div class="igs-map-card-people is-lingering"><p>上次在此现身（离队记忆）</p><div>${detailLingering.map(item => {
                    const url = options.avatarFor?.(item.name) || '';
                    const avInner = url
                        ? `<img src="${escapeHtml(url)}" alt="" draggable="false" referrerpolicy="no-referrer">`
                        : personInitial(item.name);
                    const timeTag = item.time ? `·${item.time}` : '';
                    const canSeek = place.id !== hereId && !place.issues.includes('地点ID重复');
                    return canSeek
                        ? `<button type="button" class="igs-map-card-person is-seekable" data-map-act="seek-npc" data-map-npc="${escapeHtml(item.name)}" title="点击填入前往此处寻找「${escapeHtml(item.name)}」的行动草稿"><span class="igs-map-card-person-avatar" aria-hidden="true">${avInner}</span><span>${escapeHtml(item.name)} <i>第${item.floor}楼${escapeHtml(timeTag)}</i></span></button>`
                        : `<span class="igs-map-card-person"><span class="igs-map-card-person-avatar" aria-hidden="true">${avInner}</span><span>${escapeHtml(item.name)} <i>第${item.floor}楼${escapeHtml(timeTag)}</i></span></span>`;
                }).join('')}</div></div>`
                : '';
            const peopleHtml = `${livePeopleBlock}${lingeringPeopleBlock}`;
            const enterable = children.includes(place) && getMapChildren(table, place.id).length;
            const childButton = enterable
                ? `<button class="igs-map-card-secondary" type="button" data-map-act="enter" data-map-id="${escapeHtml(place.id)}">查看子地点</button>` : '';
            const activeSeek = pendingSeekNpc && detailLingering.some(x => x.name === pendingSeekNpc) ? pendingSeekNpc : '';
            const travelLabel = activeSeek ? `动身寻访 ${activeSeek}` : (place.rumor ? '动身探寻' : '动身前往');
            const travelButton = place.name && place.id !== hereId && !place.issues.includes('地点ID重复')
                ? `<button class="igs-map-card-travel" type="button" data-map-act="travel">${escapeHtml(travelLabel)}</button>` : '';

            let routeEstimateHtml = '';
            if (isAtlasActive && hereNode && selectedNode && hereNode.pKey !== selectedNode.pKey) {
                const route = analyzeAtlasRoute(activeAtlas, hereNode.pKey, selectedNode.pKey, {
                    worldview: effectiveWv,
                    weather: sceneWeather,
                });
                if (route?.estimate) {
                    const est = route.estimate;
                    const dirPrefix = est.bearingLabel ? `${est.bearingLabel} · ` : '';
                    const modesHtml = est.modes.map(m => `<span class="igs-map-route-mode"><em>${escapeHtml(m.label)}</em>${escapeHtml(m.time)}</span>`).join('');
                    const metaChips = [];
                    if (est.waypoints.length) metaChips.push(`途经 ${est.waypoints.slice(0, 2).join(' → ')}`);
                    for (const tag of est.terrainTags) metaChips.push(tag);
                    const metaHtml = metaChips.length
                        ? `<div class="igs-map-route-tags">${metaChips.map(t => `<span>${escapeHtml(t)}</span>`).join('')}</div>`
                        : '';
                    routeEstimateHtml = `<div class="igs-map-card-route" aria-label="路程与耗时预估">` +
                        `<div class="igs-map-route-head"><span>路途测算</span><b>${escapeHtml(`${dirPrefix}${est.shortDist}`)}</b></div>` +
                        `<div class="igs-map-route-modes">${modesHtml}</div>` +
                        metaHtml +
                    `</div>`;
                }
            }

            const rumorSourceLabel = place.rumor
                ? [
                    place.floor > 0 ? `第 ${place.floor} 楼` : '',
                    place.source === 'offline' ? '正文离线嗅探' : place.source === 'inline' ? '内联原句核验' : '传闻原句核验',
                ].filter(Boolean).join(' · ')
                : '';
            const cleanQuote = place.quote ? String(place.quote).replace(/^[「『“"‘'\s]+|[」』”"’'\s]+$/g, '') : '';
            const descHtml = place.rumor && cleanQuote
                ? `<blockquote class="igs-map-card-quote"><p>「${escapeHtml(cleanQuote)}」</p><footer>${escapeHtml(rumorSourceLabel)}${place.from ? ` · 锚定自 ${escapeHtml(place.from)}` : ''}</footer></blockquote>`
                : `<p class="igs-map-card-description">${escapeHtml(place.description || '暂无地点说明')}</p>`;

            dossierHtml = `<aside class="igs-map-dossier" aria-label="地点详情">` +
                detailArtHtml +
                `<div class="igs-map-dossier-body">` +
                    `<button type="button" class="igs-map-card-close" data-map-act="deselect" aria-label="收起详情">${CLOSE_ICON}</button>` +
                    `<p class="igs-map-card-kicker"><span>${escapeHtml(catLabel)}</span><i aria-hidden="true">·</i><b>${escapeHtml(stateBadge)}</b></p>` +
                    `<h3>${escapeHtml(place.name || '未命名地点')}</h3>` +
                    routeEstimateHtml +
                    descHtml +
                    peopleHtml +
                    `<div class="igs-map-card-actions">${childButton}${travelButton}</div>` +
                `</div>` +
            `</aside>`;
        }

        const showScopeToggle = Boolean(isAtlasActive && (activeAtlas.hasDistantHiddenByCrop || expandAll));
        const scopeBtnHtml = showScopeToggle
            ? `<span class="igs-scene-foot-sep" aria-hidden="true"></span>` +
              `<button type="button" class="igs-scene-layer-chip" data-map-act="toggle-expand" aria-pressed="${expandAll ? 'true' : 'false'}" title="切换聚焦已踏足近域或展开全境所有传闻地点">${expandAll ? '全境总览' : '探索近域'}</button>`
            : '';
        const legendHtml = isAtlasActive
            ? `<span class="igs-scene-foot-sep igs-scene-hide-narrow" aria-hidden="true"></span>` +
              `<span class="igs-map-legend-hint igs-scene-hide-narrow"><i class="is-watercolor"></i>已踏足显影<i class="is-sketch"></i>未至素描</span>`
            : '';
        const footHtml = `<footer class="igs-map-foot" aria-label="舆图比例尺与图例">` +
            `<div class="igs-scene-foot-bar">` +
                `<div class="igs-scene-scale-box" title="指北针与实时舆图比例尺">` +
                    `${MINI_COMPASS_SVG}` +
                    `<span class="igs-scene-north">北</span>` +
                    `<span class="igs-scene-scale-rule" data-map-scale-rule aria-hidden="true"><i></i><i></i><i></i><i></i></span>` +
                    `<span class="igs-scene-scale-val" data-map-scale-val>1 里</span>` +
                `</div>` +
                legendHtml +
                scopeBtnHtml +
            `</div>` +
        `</footer>`;

        const invalidBasemap = table && !table.virtual ? hasInvalidBasemap(table, parentId) : false;
        const basemapNotice = resolution.status === 'conflict' ? resolution.reason
            : invalidBasemap ? '表格底图地址不可用，已改用手绘生长舆图'
                : basemapState === 'failed' ? '底图加载失败，已回退坐标平面' : '';
        const notice = model.status === 'read-error' ? `地图读取失败：${model.reason}`
            : (!table ? '尚未记录已抵达的地点，推进剧情后将自动绘出舆图' : '');
        const status = [
            message,
            generated?.status === 'pending' && !lit ? (useFlatVector ? '正在绘制平面矢量地图…' : '正在手绘晕染探索舆图…') : '',
            notice,
            basemapNotice,
            table && !children.length ? '这一层没有子地点' : '',
        ].filter(Boolean);

        const tool = (act, label, icon, extra = '') => `<button type="button" data-map-act="${act}" aria-label="${label}" title="${label}"${extra}>${icon}</button>`;
        const tools = `<div class="igs-map-tools">${tool('zoom-out', '缩小', RECORD_ICONS.zoomOut, ' class="igs-map-zoom"')}${tool('zoom-in', '放大', RECORD_ICONS.zoomIn, ' class="igs-map-zoom"')}` +
            tool('reset-view', '归位', RECORD_ICONS.locate) +
            (displayMarkers.length ? tool('toggle-edit-pins', '手动拖拽微调图钉位置', RECORD_ICONS.pen, ` aria-pressed="${editPins ? 'true' : 'false'}"`) : '') +
            (sourceHtml ? tool('toggle-source', '底图与画风（手绘生长舆图 / 平面矢量图 / 自定义世界图）', RECORD_ICONS.layers, ` aria-expanded="${sourceOpen ? 'true' : 'false'}"`) : '') +
            `</div>`;

        const showLightOverlay = lit && (
            isAtlasActive
                ? (tBucket === 'night' || tBucket === 'minight' || tBucket === 'dusk')
                : (allowFlatGlow || !ownTimeArt)
        );

        root.innerHTML = `<div class="igs-rp-page igs-map-window${isAtlasActive ? ' is-atlas-mode' : ''}">${recordPageHeadHtml('大地图', { closeAttr: 'data-map-act', backAriaLabel: '关闭地图', trailing: tools })}` +
            (sourceHtml ? `<div class="igs-map-source-menu"${sourceOpen ? '' : ' hidden'}>${sourceHtml}</div>` : '') +
            `<div class="igs-map-top">${buildEditBarHtml()}<p class="igs-map-status" role="status" aria-live="polite">${escapeHtml(status.join(' · '))}</p></div>` +
            `<div class="igs-rp-body igs-map-body">` +
                `<div class="igs-map-main">` +
                    `<div class="igs-map-viewport" aria-label="大地图视口">` +
                        `<div class="igs-map-world${isAtlasActive ? ' is-atlas' : ''}${showLightOverlay ? ' is-lit' : ''}" style="width:${world.width}px;height:${world.height}px">` +
                            (lit ? `<img class="igs-map-basemap" src="${escapeHtml(basemapUrl)}" alt="" draggable="false" referrerpolicy="no-referrer" width="${world.width}" height="${world.height}"${basemapFilter ? ` style="filter:${basemapFilter}"` : ''}>` +
                                (showLightOverlay ? mapLightLayersHtml(lighting, { ownTimeArt, allowLights: showLightOverlay, lightOpacity: allowFlatGlow ? 0.68 : lighting.lights, lightsUrl }) : '') : '') +
                            trailsSvgHtml +
                            pinsHtml +
                        `</div>` +
                    `</div>` +
                `</div>` +
                cartoucheHtml +
                dossierHtml +
                footHtml +
            `</div></div>`;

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
            camera = fitMapCamera(viewW, viewH, world.width, world.height, isAtlasActive ? 'contain' : 'cover');
            baseK = isAtlasActive ? Math.max(0.2, camera.k * 0.85) : camera.k;
            if (!isAtlasActive) {
                const focus = displayMarkers.find(item => item.loc.id === (pendingFocusLocId || selectedId))
                    || displayMarkers.find(item => item.current);
                if (focus) {
                    camera = centerMapCamera(camera, viewW, viewH, world.width, world.height, focus.px, focus.py);
                }
            }
        }
        if (pendingFocusLocId && camera && viewport) {
            const targetItem = laidOut.items.find(item => item.loc.id === pendingFocusLocId)
                || displayMarkers.find(item => item.loc.id === pendingFocusLocId);
            const rect = viewport.getBoundingClientRect?.() || { width: world.width, height: world.height };
            const viewW = rect.width || world.width;
            const viewH = rect.height || world.height;
            pendingFocusLocId = '';
            if (targetItem) {
                const tx = targetItem.dispPx ?? targetItem.px;
                const ty = targetItem.dispPy ?? targetItem.py;
                // 若镜头已放近或非全幅适应状态，则平滑对准目标点；在全幅适应时仅当目标位于边缘外才平滑对中，保留全览与路线视野
                const sx = camera.tx + tx * camera.k;
                const sy = camera.ty + ty * camera.k;
                const outsideComfortable = sx < 260 || sx > viewW - 80 || sy < 90 || sy > viewH - 90;
                if (!isAtlasActive || outsideComfortable) {
                    camera = centerMapCamera(camera, viewW, viewH, world.width, world.height, tx, ty);
                    applyCamera(true);
                } else {
                    applyCamera(false);
                }
            } else {
                applyCamera(false);
            }
        } else if (camera) {
            applyCamera(false);
        }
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

    // 右上角底图菜单：三选一共存 ——「手绘生长舆图」（默认）+「平面矢量图」（作者 v0.41.80 新版）+「自定义世界图」
    function basemapSourceHtml(generated) {
        const source = basemapSource();
        const tab = (id, label) => `<button type="button" data-map-act="basemap-source" data-map-id="${id}" aria-pressed="${source === id ? 'true' : 'false'}">${label}</button>`;
        let sub;
        if (source === 'custom') {
            const current = readCustom();
            const state = !current ? '未设置自定义世界地图' : /^https?:\/\//i.test(current) ? '已绑定外部地图网址' : '已上传本地世界地图';
            sub = `<span class="igs-map-source-state" title="支持为当前层级单独挂载作者手绘世界大图">${state}</span>`
                + `<button type="button" class="igs-map-source-chip" data-map-act="custom-upload">${RECORD_ICONS.photo}<span>上传图片</span></button>`
                + `<button type="button" class="igs-map-source-chip" data-map-act="custom-url">${RECORD_ICONS.compass}<span>填网址</span></button>`
                + (current ? '<button type="button" class="igs-map-source-chip" data-map-act="custom-clear"><span>清除</span></button>' : '');
        } else if (source === 'flat') {
            const salt = readSalt();
            const pref = readPalettePref();
            const scaleLabel = generation.scale === 'interior' ? '室内蓝图' : '平面矢量';
            const state = generated?.status === 'pending' ? '绘制中…' : `${scaleLabel} · 第 ${salt + 1} 版`;
            const chip = (id, label) => `<button type="button" class="igs-map-source-chip" data-map-act="gen-palette" data-map-id="${id}" aria-pressed="${pref === id ? 'true' : 'false'}">${label}</button>`;
            sub = `<span class="igs-map-source-state" title="v0.41.80 纯 2D 平面化矢量制图">${state}</span>`
                + (salt > 0 ? '<button type="button" class="igs-map-source-chip" data-map-act="reroll-back">上一版</button>' : '')
                + `<button type="button" class="igs-map-source-chip" data-map-act="reroll">${RECORD_ICONS.shuffle}<span>换一版</span></button>`
                + chip('auto', '随时间') + chip('dark', '暗夜霜金') + chip('editorial', '文艺手账');
        } else if (source === 'builtin') {
            const current = builtinStyle();
            sub = MAP_BUILTIN_BASEMAPS.map(style => `<button type="button" class="igs-map-source-chip" data-map-act="basemap-style" data-map-id="${escapeHtml(style.id)}" aria-pressed="${style.id === current.id ? 'true' : 'false'}">${escapeHtml(style.name)}</button>`).join('');
        } else {
            const salt = readSalt();
            const state = generated?.status === 'pending' ? '正在晕染舆图…' : `随探索生长 · 山河第 ${salt + 1} 式`;
            sub = `<span class="igs-map-source-state" title="已踏足处晕开水彩，未踏足处保留羊皮钢笔素描；随新地点远行自动扩幅">${state}</span>`
                + (salt > 0 ? '<button type="button" class="igs-map-source-chip" data-map-act="reroll-back">上一式</button>' : '')
                + `<button type="button" class="igs-map-source-chip" data-map-act="reroll">${RECORD_ICONS.shuffle}<span>换地貌</span></button>`;
        }
        return `<div class="igs-map-source" role="group" aria-label="底图来源"><div class="igs-map-source-switch">${tab('auto', '手绘生长舆图')}${tab('flat', '平面矢量图')}${tab('custom', '自定义世界图')}</div><div class="igs-map-source-sub">${sub}</div></div>`;
    }

    function ensureGenerator() {
        generator ||= createMapBasemapGenerator({ doc, mediaCache });
        return generator;
    }

    function requestGeneratedAtlas(table, parent, markers, currentPlaceName, worldview) {
        const rt = resolveRuntime();
        const chatId = getChatId();
        const fp = rt && typeof rt.getAtlasFootprints === 'function'
            ? rt.getAtlasFootprints(chatId)
            : { visitedKeys: [], walkSequence: [], freshKey: '', savedCoords: {} };

        const mergedCoords = { ...(fp.savedCoords || {}) };
        for (const m of markers) {
            if (m.override && Number.isFinite(m.override.wx) && Number.isFinite(m.override.wy)) {
                const pk = normalizePlaceKey(m.loc.name || m.loc.id);
                if (pk) mergedCoords[pk] = { ...(mergedCoords[pk] || {}), wx: m.override.wx, wy: m.override.wy };
            }
        }

        const input = buildAtlasGenInput({
            chatId,
            tableUid: table.uid,
            parentId: parentId || '',
            salt: readSalt(),
            parentName: parent?.name || '',
            worldview,
            weather: sceneWeather,
            time: sceneTime,
            points: markers.map(({ loc, x, y, auto, manual }) => ({
                id: loc.id,
                name: loc.name,
                description: loc.description,
                x,
                y,
                auto,
                manual,
                rumor: Boolean(loc.rumor),
                dir: loc.dir || '',
                distance: loc.distance || '',
                from: loc.from || '',
            })),
            savedCoords: mergedCoords,
            visitedKeys: fp.visitedKeys,
            walkSequence: fp.walkSequence,
            freshKey: fp.freshKey,
            currentKey: currentPlaceName || sceneName,
            expandAll,
            themeTexts: table.locations.flatMap(loc => [loc.name, loc.description]),
        });
        generation = { status: 'pending', key: input.key, theme: input.worldview, scale: input.scale, palette: '' };
        if (input.scale === 'interior') {
            activeAtlas = null;
            generation.status = 'skipped';
            return { status: 'skipped', result: null };
        }
        activeAtlas = input.atlas;
        world = { width: input.width, height: input.height };
        const entry = ensureGenerator().request(input);
        generation.status = entry.status;
        track(entry, input.key);
        return entry;
    }

    function requestGeneratedFlat(table, parent, markers) {
        const palette = effectivePalette();
        const input = buildMapGenInput({
            chatId: getChatId(),
            tableUid: table.uid,
            parentId: parentId || '',
            salt: readSalt(),
            palette,
            time: sceneTime,
            parentName: parent?.name || '',
            points: markers.map(({ loc, x, y, auto, manual }) => ({
                id: loc.id,
                name: loc.name,
                description: loc.description,
                x,
                y,
                auto,
                manual,
            })),
            themeTexts: table.locations.flatMap(loc => [loc.name, loc.description]),
        });
        generation = { status: 'pending', key: input.key, theme: input.theme, scale: input.scale, palette: input.palette };
        world = { width: input.width, height: input.height };
        const entry = ensureGenerator().request(input);
        generation.status = entry.status;
        track(entry, input.key);
        return entry;
    }

    function requestMarkerLights(markers) {
        if (!markers.length) return '';
        const input = buildMarkerLightsInput(markers.map(({ x, y }) => ({ x, y })), world.width, world.height);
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
        open,
        close,
        dispose,
        reload,
        isOpen: () => Boolean(root),
        getState: () => ({
            model, activeUid, parentId, selectedId, currentId,
            sceneName, sceneTime, sceneWeather, message,
            basemapState, basemapUrl, basemapSource: basemapSource(),
            palettePref: readPalettePref(), effectivePalette: effectivePalette(), editPins,
            generation: { ...generation },
            atlasBounds: activeAtlas?.bounds || null,
            camera,
        }),
    };
}
