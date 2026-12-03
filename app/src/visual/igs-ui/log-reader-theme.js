import { normalizeDialogSkin } from './classic-dialog-skin.js';
import { dlcBorrowSkin, isDlcSkinId } from './dlc-skin-registry.js';
import { getReferenceDialogTypography } from './dialog-theme-typography.js';
import { GORE_REGISTRY_VALUES } from './dialog-theme-horror-blood.js';
import { MONITOR_LOG_THEME } from './dialog-theme-horror-monitor.js';
import { WARD_LOG_READER_THEME } from './dialog-theme-horror-ward.js';

// 窄屏阅读模式逐皮肤配色：veil 渐变底色、ink 台词、narr 旁白、thought 心里话、sub 次要字、line 分割线、plate 头像底板与胶囊底。
// 全部实色；深色底用近黑，不用棕。强调色（旁白段首符号、批末符号）取句末等待符号的 --igs-cw-color。
export const LOG_READER_THEMES = Object.freeze({
    'gradient-veil': { tone: 'dark', veil: '#121214', ink: '#f4f1f6', narr: '#d9d3e0', thought: '#c9bfe0', sub: '#a9a3b2', line: '#34323a', plate: '#26242b' },
    default: { tone: 'dark', veil: '#1c1c1e', ink: '#f2f2f4', narr: '#d6d6db', thought: '#c4cbe0', sub: '#9e9ea6', line: '#38383c', plate: '#2c2c2f' },
    'western-classic': { tone: 'dark', veil: '#0d1412', ink: '#f0e6d2', narr: '#d9d0bd', thought: '#cbb88e', sub: '#9e9788', line: '#283630', plate: '#14201c' },
    'elegant-european': { tone: 'dark', veil: '#0e0e11', ink: '#f0ece4', narr: '#c8c1b5', thought: '#dcd3c2', sub: '#9a9387', line: '#2a2926', plate: '#19191d' },
    // 魔法星夜：各学院色与墨夜都用微冷近黑底，装饰色跟随 --igs-ma-metal（见 log-reader-parts.js）。
    'magic-academy': { tone: 'dark', veil: '#121319', ink: '#ecebf5', narr: '#cbc9d8', thought: '#c9c0e8', sub: '#9d9cb0', line: '#2b2c3a', plate: '#20212c' },
    'magic-academy-obsidian': { tone: 'dark', veil: '#121319', ink: '#ecebf5', narr: '#cbc9d8', thought: '#c9c0e8', sub: '#9d9cb0', line: '#2b2c3a', plate: '#20212c' },
    'mermaid-deep': { tone: 'dark', veil: '#09193a', ink: '#f1f6ff', narr: '#d4e3f6', thought: '#c5e3f9', sub: '#9cb5d6', line: '#1f3a66', plate: '#102448' },
    'xianxia-ink': { tone: 'dark', veil: '#121212', ink: '#eae2d1', narr: '#c4bcae', thought: '#9fc0c8', sub: '#9a958c', line: '#33322f', plate: '#242423' },
    'wuxia-ink': { tone: 'dark', veil: '#121212', ink: '#ece7dd', narr: '#c7c1b6', thought: '#a39e95', sub: '#98948c', line: '#33322f', plate: '#242423' },
    'scifi-holo': { tone: 'dark', veil: '#0b1424', ink: '#e2f6ff', narr: '#a3b8cc', thought: '#8fdcf0', sub: '#7f97ad', line: '#1d3048', plate: '#132238' },
    'wasteland-rust': { tone: 'dark', veil: '#1c1c1e', ink: '#ece3cf', narr: '#b9ad94', thought: '#e3ae2f', sub: '#9a9488', line: '#38383a', plate: '#2c2c2e' },
    'horror-gore': GORE_REGISTRY_VALUES.logReaderTheme,
    'horror-monitor': MONITOR_LOG_THEME,
    'horror-ward': WARD_LOG_READER_THEME,
    'retro-japanese': { tone: 'light', veil: '#f4ebda', ink: '#2a1f1a', narr: '#5e4c41', thought: '#8c3127', sub: '#887668', line: '#d4c09e', plate: '#eadbc2' },
    'qinglv-shanshui': { tone: 'light', veil: '#f3efe3', ink: '#1f2d2a', narr: '#4e605b', thought: '#245272', sub: '#7c8a83', line: '#d4dbcf', plate: '#dde6df' },
    'adventure-journey': { tone: 'light', veil: '#f4eee3', ink: '#253240', narr: '#516170', thought: '#806443', sub: '#7f8c99', line: '#ddd1bc', plate: '#eae2d2' },
    'plant-coffee': { tone: 'light', veil: '#f5efe6', ink: '#4a3a37', narr: '#746059', thought: '#75625a', sub: '#9a867d', line: '#e0d5c5', plate: '#ece4d8' },
    'bread-diary': { tone: 'light', veil: '#fbf0da', ink: '#3a1d0f', narr: '#6c412a', thought: '#8c431c', sub: '#986b50', line: '#e2c598', plate: '#f2d9b0' },
    'warm-picturebook': { tone: 'light', veil: '#fbf1df', ink: '#4f4a45', narr: '#706861', thought: '#4f9a92', sub: '#9c938a', line: '#ecdcc0', plate: '#f2e4ca' },
    'fairy-tale': { tone: 'light', veil: '#f9f5e8', ink: '#473c32', narr: '#746656', thought: '#5f7a42', sub: '#9a8b78', line: '#dfe4cb', plate: '#ecead8' },
    'day-minimal': { tone: 'light', veil: '#f7f8fa', ink: '#1f2228', narr: '#525866', thought: '#b84a36', sub: '#8a909e', line: '#e2e5ec', plate: '#eceff4' },
    'black-white-manga': { tone: 'light', veil: '#fcfaf6', ink: '#141518', narr: '#2b2d33', thought: '#4d515c', sub: '#767b87', line: '#dfddd8', plate: '#f0eee8' },
    'cute-pink': { tone: 'light', veil: '#fff5f8', ink: '#543544', narr: '#624152', thought: '#9e4b6d', sub: '#a67f92', line: '#f4d3e0', plate: '#fde6ee' },
    'yume-kawaii': { tone: 'light', veil: '#eef3fa', ink: '#3f4b62', narr: '#5f6f88', thought: '#6f88ad', sub: '#8a9bb6', line: '#d4dfec', plate: '#dfe8f4' },
    'luminous-folio': { tone: 'light', veil: '#e6e3df', ink: '#1b202a', narr: '#464e61', thought: '#3b5a94', sub: '#687185', line: '#cfc9c2', plate: '#dad6d0' },
    'champagne-star': { tone: 'dark', veil: '#0d0e11', ink: '#f5f6f8', narr: '#c4c8d2', thought: '#ece0c7', sub: '#8c91a0', line: '#262832', plate: '#191a21' },
    'horror-psych': { tone: 'light', veil: '#fdf3f8', ink: '#6b4a5c', narr: '#8f7a86', thought: '#8c72c4', sub: '#a8939f', line: '#efdde6', plate: '#f4e4ec' },
});

function luminance(hex) {
    const m = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return 1;
    const n = parseInt(m[1], 16);
    return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}

// 皮肤 → 配色表的键。DLC 借用内置皮肤；借不到时按正文亮度判断深浅（浅字配深底）。
export function resolveLogSkin(skinId) {
    const skin = normalizeDialogSkin(skinId);
    if (Object.hasOwn(LOG_READER_THEMES, skin)) return skin;
    if (isDlcSkinId(skin)) {
        const borrowed = dlcBorrowSkin(skin);
        if (borrowed && Object.hasOwn(LOG_READER_THEMES, borrowed)) return borrowed;
        const text = (getReferenceDialogTypography(skin) || {}).textColor;
        if (text) return luminance(text) > 0.5 ? 'gradient-veil' : 'day-minimal';
    }
    return 'gradient-veil';
}

function rgbOf(hex) {
    const n = parseInt(hex.slice(1), 16);
    return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

export function logThemeStyleText() {
    return Object.entries(LOG_READER_THEMES).map(([id, t]) => `#igs-overlay[data-igs-log-skin="${id}"]{--igs-log-veil:${rgbOf(t.veil)};--igs-log-ink:${t.ink};--igs-log-narr:${t.narr};--igs-log-thought:${t.thought};--igs-log-sub:${t.sub};--igs-log-line:${t.line};--igs-log-plate:${t.plate};}`).join('');
}
