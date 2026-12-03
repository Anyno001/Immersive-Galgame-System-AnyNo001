import { DIALOG_FONT_SANS, getReferenceDialogTypography } from './dialog-theme-typography.js';
import { dlcBorrowSkin } from './dlc-skin-registry.js';
import { GORE_REGISTRY_VALUES } from './dialog-theme-horror-blood.js';
import { MONITOR_CHAT_PALETTE_ARGS } from './dialog-theme-horror-monitor.js';
import { WARD_CHAT_PALETTE } from './dialog-theme-horror-ward.js';

// 跟随对话框主题时，手机框、标题栏与未单独设色的气泡取主题配色；联系人自设颜色仍优先。
const palette = (shell, head, headInk, frame, sub, left, right, border = 'transparent') => Object.freeze({ shell, head, headInk, frame, sub, left, right, border });

export const CHAT_THEME_PALETTES = Object.freeze({
    default: palette('#ededed', '#f7f7f7', '#1f1f1f', '#1c1c1f', '#8a8a8a', '#ffffff', '#95ec69'),
    'western-classic': palette('#0d1412', '#131d1a', '#ebd7a9', '#090f0d', '#a39f92', '#172420', '#d9bc82', 'rgba(217,188,130,.42)'),
    'magic-academy': palette('#141a3a', '#1c2248', '#f3e2b6', '#0c0f26', '#a99b78', '#f1e3c0', '#d9b45a', 'rgba(217,180,90,.6)'),
    'mermaid-deep': palette('#0b1a33', '#102446', '#e6effb', '#050d1c', '#8296b4', '#eaf1fb', '#a9c6f0', 'rgba(169,198,240,.55)'),
    'luminous-folio': palette('#e6e3df', '#eeebe7', '#1b202a', '#2c3342', '#687185', '#f7f5f2', '#d6e2f5', 'rgba(56,97,173,.32)'),
    'champagne-star': palette('#0f1014', '#14151a', '#f5f6f8', '#0d0e11', '#8c91a0', '#1c1d24', '#f7f4ee', 'rgba(241,229,205,.24)'),
    'horror-gore': palette(...Object.values(GORE_REGISTRY_VALUES.chatPalette)),
    'horror-monitor': palette(...MONITOR_CHAT_PALETTE_ARGS),
    'horror-ward': palette(...WARD_CHAT_PALETTE),
    'horror-psych': palette('#fdf3f8', '#f8dbe8', '#6b4a5c', '#e0779d', '#a48c99', '#ffffff', '#f4c3d6', 'rgba(244,163,192,.5)'),
    'fairy-tale': palette('#f6f1e2', '#e9e6cf', '#4a4034', '#5e5444', '#9a9380', '#fffcf3', '#d9e3bf', 'rgba(122,138,82,.3)'),
    'qinglv-shanshui': palette('#f1ede2', '#e8e3d5', '#26332f', '#2b3532', '#8c958f', '#fbf9f3', '#cfe0d6', 'rgba(47,93,124,.3)'),
    'xianxia-ink': palette('#f0ece3', '#e6e1d4', '#1f2523', '#2a302e', '#8b938d', '#faf8f2', '#d4dcd8', 'rgba(95,127,134,.3)'),
    'wuxia-ink': palette('#0c0b0a', '#2b2a28', '#ece7dd', '#0c0b0a', '#77736c', '#2b2a28', '#ece7dd', 'rgba(236,231,221,.18)'),
    'elegant-european': palette('#0e0e11', '#151519', '#f0ece4', '#0a0a0d', '#9a9387', '#19191e', '#dfd3bc', 'rgba(216,205,184,.34)'),
    'gradient-veil': palette('#1d1d22', '#111114', '#eeeeee', '#000000', '#9a9aa6', '#34343d', '#4a6cf7'),
    'day-minimal': palette('#f7f8fa', '#252830', '#f7f5f0', '#d8dce3', '#7b808c', '#ffffff', '#e8eef5', 'rgba(31,34,40,.14)'),
    'warm-picturebook': palette('#fbf1df', '#f3d9ae', '#5a3e2b', '#8a5a3b', '#9a7a5c', '#fffaf0', '#f6c98a'),
    'plant-coffee': palette('#f5efe6', '#4f3e3a', '#fbf7f1', '#6c574f', '#8d7b6f', '#fcf9f4', '#d8e8bf', 'rgba(133,175,77,.32)'),
    'bread-diary': palette('#fbf0da', '#c76224', '#fff5e1', '#4a2817', '#986b50', '#fcf2de', '#f2d4a5', '#4a2817'),
    'black-white-manga': palette('#fcfaf6', '#141518', '#fcfaf6', '#141518', '#5e626c', '#ffffff', '#eceae4', '#141518'),
    'cute-pink': palette('#fff5f8', '#f27da4', '#ffffff', '#f29ab8', '#a67f92', '#ffffff', '#e6faf6', 'rgba(242,166,194,.45)'),
    'yume-kawaii': palette('#eef3fa', '#dfe8f4', '#5f7ba6', '#c3d1e4', '#8a9bb6', '#ffffff', '#cddcf0', 'rgba(169,189,216,.7)'),
    'retro-japanese': palette('#f4ebda', '#221614', '#f8efe0', '#38271f', '#887668', '#fbf6ec', '#edd8be', 'rgba(184,139,66,.46)'),
    'adventure-journey': palette('#f4eee3', '#27394c', '#fbf7ef', '#324254', '#7f8c99', '#fbf8f1', '#e8dcc2', 'rgba(160,124,68,.40)'),
    'scifi-holo': palette('#0b1424', '#0f1d33', '#bff4ff', '#060e1c', '#7d93aa', '#e6f7fc', '#9fe8f5', 'rgba(95,227,255,.4)'),
    'wasteland-rust': palette('#181716', '#232220', '#ece3cf', '#121110', '#978c78', '#252422', '#e3ae2f', 'rgba(227,174,47,.42)'),
});

export function resolveChatTheme(dialogSkin) {
    const borrow = dlcBorrowSkin(dialogSkin);
    const key = Object.hasOwn(CHAT_THEME_PALETTES, borrow) ? borrow : 'default';
    const typography = getReferenceDialogTypography(dialogSkin) || getReferenceDialogTypography(key) || {};
    return { key, ...CHAT_THEME_PALETTES[key], font: typography.textFont || DIALOG_FONT_SANS };
}
