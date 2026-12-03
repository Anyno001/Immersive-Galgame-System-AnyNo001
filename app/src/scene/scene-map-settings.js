import { llmFromProfile } from '../visual/igs-ui/origin-settings.js';

// 近景地图实时测绘（四方世界式「书记」副模型）设置：存放在 bridge.sceneMap。
// mode:
//   'auto'      — 每轮 AI 回复后后台自动静默绘制（同地增量更新 delta、换地重绘整图 full）【默认】
//   'on-demand' — 仅点开地图时按需绘制（省额度）
//   'off'       — 关闭副模型实时测绘（仅展示已存布局或待勘绘速写纸）
export const SCENE_MAP_MODES = Object.freeze(['auto', 'on-demand', 'off']);
export const SCENE_MAP_ROUTES = Object.freeze(['llm', 'tavern']);

export const SCENE_MAP_MODE_CHOICES = Object.freeze([
    ['auto', '每轮回复后后台自动绘制（同地增量、换地重绘）'],
    ['on-demand', '仅点开地图时按需绘制（省额度）'],
    ['off', '关闭副模型实时测绘'],
]);

export const SCENE_MAP_ROUTE_CHOICES = Object.freeze([
    ['llm', '使用备用模型（未设独立API时跟随酒馆连接）'],
    ['tavern', '始终跟随酒馆当前连接'],
]);

export const SCENE_MAP_SETTINGS_DEFAULTS = Object.freeze({
    mode: 'auto',
    route: 'llm',
    llmProfile: '',
    autoAddPlace: true,
});

function bool(value, fallback) {
    return typeof value === 'boolean' ? value : fallback;
}

function text(value, fallback = '', max = 80) {
    return typeof value === 'string' ? value.slice(0, max).trim() : fallback;
}

export function normalizeSceneMapSettings(raw) {
    const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const d = SCENE_MAP_SETTINGS_DEFAULTS;
    return {
        mode: SCENE_MAP_MODES.includes(src.mode) ? src.mode : d.mode,
        route: SCENE_MAP_ROUTES.includes(src.route) ? src.route : d.route,
        llmProfile: text(src.llmProfile, d.llmProfile, 80),
        autoAddPlace: bool(src.autoAddPlace, d.autoAddPlace),
    };
}

// 解析测绘请求走哪条副模型连接：
// 1. 选了备用模型预设时，优先按预设连接请求；
// 2. 否则若「备用模型」页配置了独立 OpenAI 兼容接口且地址/模型齐全，走该独立接口；
// 3. 其余情况平滑回落至酒馆当前连接（静默 generateRaw），开箱即用。
export function sceneMapRequestRoute(settings, llmConfig, profiles) {
    const s = normalizeSceneMapSettings(settings);
    const llm = llmConfig && typeof llmConfig === 'object' ? llmConfig : null;
    if (s.route !== 'llm') return { via: 'tavern', llm: { ...(llm || {}), source: 'tavern' } };
    const profile = s.llmProfile && Array.isArray(profiles)
        ? profiles.find(p => p && p.kind === 'llm' && p.id === s.llmProfile)
        : null;
    const picked = llmFromProfile(profile, llm);
    if (picked && String(picked.endpoint || '').trim() && String(picked.model || '').trim()) {
        return { via: 'llm', llm: picked };
    }
    if (llm && llm.source === 'openai' && String(llm.endpoint || '').trim() && String(llm.model || '').trim()) {
        return { via: 'llm', llm };
    }
    return { via: 'tavern', llm: { ...(llm || {}), source: 'tavern' } };
}
