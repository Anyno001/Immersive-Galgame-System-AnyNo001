import { commDefaultPromptText } from './comm-reader-lines.js';
import { normalizeForumFxKeep } from './forum-fx-block.js';
import { LOG_PER_TAP_MAX, LOG_PER_TAP_MIN, LOG_REVEALS, LOG_SPEEDS } from './log-reader-settings.js';

// 通讯模式阅读模式的设置：与纵向、线上聊天、论坛体互斥并列。键名 commReader。
export const COMM_SKIN_LIST = Object.freeze([
    ['base', '基底'],
    ['scifi', '全息投影'],
    ['magic', '魔法星夜'],
    ['wuxia', '水墨武侠'],
    ['qinglv', '青绿山水'],
    ['mermaid', '深海人鱼'],
    ['kawaii', '可盐可甜'],
    ['cute-pink', '超可爱粉'],
    ['cafe', '植物咖啡'],
    ['bread-diary', '面包日记'],
    ['adventure', '冒险旅途'],
    ['ward', '无影灯'],
    ['monitor', '断帧监控'],
    ['folio', '浮光画笺'],
    ['champagne', '香槟星昼'],
    ['wasteland', '废土锈铁'],
    ['manga', '黑白漫画'],
    ['day-minimal', '日间简约'],
    ['retro-jp', '复古日式'],
]);
// 基底皮肤只是搭建时的中性底，不给用户选；存档里的 base 按全息投影处理。
export const COMM_SKIN_CHOICES = Object.freeze(COMM_SKIN_LIST.filter((x) => x[0] !== 'base'));
export const COMM_SKINS_IDS = Object.freeze(COMM_SKIN_LIST.map((x) => x[0]));
// 旁白：杂音（默认）/ 显示原文 / 场景播报。
export const COMM_NARRATIONS = Object.freeze(['noise', 'raw', 'scene']);
// 心理活动：淡字收起（默认）/ 隐藏 / 显示原文。
export const COMM_THOUGHTS = Object.freeze(['fold', 'hide', 'raw']);
// 照片频率：关 / 偶尔 / 适中 / 常常。
export const COMM_PHOTO_RATES = Object.freeze(['off', 'low', 'normal', 'high']);
// 选项行为：目前只有填入输入框。
export const COMM_OPTION_ACTIONS = Object.freeze(['fill']);
export const COMM_EDGE_PX = Object.freeze({ flush: 8, normal: 16, wide: 24 });
export const COMM_EDGES = Object.freeze(Object.keys(COMM_EDGE_PX));
export const COMM_FONT_MIN = 13;
export const COMM_FONT_MAX = 19;
export const COMM_LINE_MIN = 130;
export const COMM_LINE_MAX = 230;
export const COMM_GAP_MAX = 16;
// 背景底（旧字段，保留兼容）与新版纯底色风格、场景图摆法。
export const COMM_BG_FILLS = Object.freeze(['scene', 'skin']);
export const COMM_BG_STYLES = Object.freeze(['native', 'grain', 'ambient', 'pattern', 'solid']);
export const COMM_SCENE_MODES = Object.freeze(['corner', 'peek', 'tint', 'none']);

function plain(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function clampInt(value, min, max, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.round(Math.max(min, Math.min(max, n))) : fallback;
}

export function normalizeCommReaderSettings(value) {
    const src = plain(value);
    const out = {
        on: src.on === true,
        enabled: src.on === true,
        skin: src.skin !== 'base' && COMM_SKINS_IDS.includes(src.skin) ? src.skin : 'scifi',
        narration: COMM_NARRATIONS.includes(src.narration) ? src.narration : 'noise',
        thought: COMM_THOUGHTS.includes(src.thought) ? src.thought : 'fold',
        wait: src.wait !== false,
        sound: src.sound !== false,
        typing: src.typing !== false,
        photoRate: COMM_PHOTO_RATES.includes(src.photoRate) ? src.photoRate : 'normal',
        optionAction: COMM_OPTION_ACTIONS.includes(src.optionAction) ? src.optionAction : 'fill',
        fontSize: clampInt(src.fontSize, COMM_FONT_MIN, COMM_FONT_MAX, 15),
        lineHeight: clampInt(src.lineHeight, COMM_LINE_MIN, COMM_LINE_MAX, 160),
        paraGap: clampInt(src.paraGap, 0, COMM_GAP_MAX, 11),
        bgFill: COMM_BG_FILLS.includes(src.bgFill) ? src.bgFill : 'scene',
        bgStyle: COMM_BG_STYLES.includes(src.bgStyle) ? src.bgStyle : 'native',
        sceneMode: COMM_SCENE_MODES.includes(src.sceneMode) ? src.sceneMode : (src.bgFill === 'skin' ? 'none' : 'corner'),
        bgVeil: Number.isFinite(Number(src.bgVeil)) && src.bgVeil !== '' && src.bgVeil !== null ? Math.round(Math.max(0, Math.min(1, Number(src.bgVeil))) * 20) / 20 : 1,
        edge: COMM_EDGES.includes(src.edge) ? src.edge : 'normal',
        prompt: src.prompt !== false,
        perTap: Number(src.perTap) === 0 ? 0 : clampInt(src.perTap, LOG_PER_TAP_MIN, LOG_PER_TAP_MAX, 4),
        chain: src.chain !== false,
        chainTail: src.chainTail !== false,
        speed: Object.hasOwn(LOG_SPEEDS, src.speed) ? src.speed : 'normal',
        scrubber: src.scrubber === true,
        // 屏蔽生图：通讯模式开着时所有出图与素材入库都不跑，不改生图页的设置。照片出图不受此项之外的限制。
        noImages: src.noImages === true,
        // 屏蔽演出：没勾「保留」的演出视为关（名单见 forum-fx-block.js，与论坛体共用）。
        noFx: src.noFx === true,
        keepFx: normalizeForumFxKeep(src.keepFx),
        promptRule: typeof src.promptRule === 'string' ? src.promptRule.trim().slice(0, 4000) : '',
        reveal: LOG_REVEALS.includes(src.reveal) ? src.reveal : 'flow',
    };
    if (out.promptRule && out.promptRule === commDefaultPromptText(out).trim()) out.promptRule = '';
    return out;
}

// 阅读时用的设置：全文显示（perTap 0）折成大数；不连续播放时一次只出一条。
export function commSettingsOf(readerSettings) {
    const s = normalizeCommReaderSettings(readerSettings && readerSettings.commReader);
    if (s.perTap === 0) return { ...s, perTap: Number.MAX_SAFE_INTEGER };
    return s.chain ? s : { ...s, perTap: 1 };
}
