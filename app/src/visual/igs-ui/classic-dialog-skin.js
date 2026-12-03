import { DIALOG_SKIN_GRADIENT_VEIL } from './gradient-veil-dialog-skin.js';
import { DIALOG_SKIN_WESTERN_CLASSIC, WESTERN_DIALOG_STYLE } from './dialog-theme-western.js';
import { isDlcSkinId } from './dlc-skin-registry.js';
import {
    DIALOG_SKIN_ADVENTURE_JOURNEY,
    DIALOG_SKIN_BLACK_WHITE_MANGA,
    DIALOG_SKIN_BREAD_DIARY,
    DIALOG_SKIN_CUTE_PINK,
    DIALOG_SKIN_DAY_MINIMAL,
    DIALOG_SKIN_ELEGANT_EUROPEAN,
    DIALOG_SKIN_PLANT_COFFEE,
    DIALOG_SKIN_RETRO_JAPANESE,
    DIALOG_SKIN_WARM_PICTUREBOOK,
    ILLUSTRATED_DIALOG_SKINS,
    ILLUSTRATED_DIALOG_STYLE_TEXT,
    isIllustratedDialogSkin,
    supportsDialogAutoHeight,
} from './dialog-theme-skins.js';

export const DIALOG_SKIN_DEFAULT = 'default';
export { DIALOG_SKIN_WESTERN_CLASSIC };
export { DIALOG_SKIN_GRADIENT_VEIL };
export {
    DIALOG_SKIN_ADVENTURE_JOURNEY,
    DIALOG_SKIN_BLACK_WHITE_MANGA,
    DIALOG_SKIN_BREAD_DIARY,
    DIALOG_SKIN_CUTE_PINK,
    DIALOG_SKIN_DAY_MINIMAL,
    DIALOG_SKIN_ELEGANT_EUROPEAN,
    DIALOG_SKIN_PLANT_COFFEE,
    DIALOG_SKIN_RETRO_JAPANESE,
    DIALOG_SKIN_WARM_PICTUREBOOK,
    ILLUSTRATED_DIALOG_SKINS,
    ILLUSTRATED_DIALOG_STYLE_TEXT,
    isIllustratedDialogSkin,
    supportsDialogAutoHeight,
};
export const CLASSIC_DIALOG_HEIGHT = 184;
export const CLASSIC_DIALOG_EDGE_WIDTH = 110;
export const CLASSIC_DIALOG_WIDTH_PERCENT_MIN = 60;
export const CLASSIC_DIALOG_WIDTH_PERCENT_MAX = 100;
export const CLASSIC_DIALOG_WIDTH_PERCENT_DEFAULT = 100;
export const CLASSIC_NAMEPLATE_HEIGHT = 52;
export const CLASSIC_NAMEPLATE_EDGE_WIDTH = 50;
export const CLASSIC_NAMEPLATE_LEFT = 60;
export const CLASSIC_NAMEPLATE_TOP = -22;

export const CLASSIC_DIALOG_THEME_DEFAULTS = Object.freeze({
    preset: 'custom',
    nameAlign: 'center',
    textAlign: 'left',
    narrationAlign: 'left',
    thoughtAlign: 'left',
    dividerSymbol: 'none',
    nameFont: 'inherit',
    textFont: 'inherit',
    thoughtFont: '"Cormorant Garamond","Source Han Serif CN",serif',
    narrationFont: 'inherit',
    nameColor: '#ebd7a9',
    textColor: '#f0e6d2',
    thoughtColor: '#cbb88e',
    narrationColor: '#e6dfd0',
    dividerColor: '#d9bc82',
});

export function normalizeDialogSkin(value) {
    if (value === DIALOG_SKIN_WESTERN_CLASSIC) return DIALOG_SKIN_WESTERN_CLASSIC;
    if (value === DIALOG_SKIN_GRADIENT_VEIL) return DIALOG_SKIN_GRADIENT_VEIL;
    if (isIllustratedDialogSkin(value)) return value;
    // 存档里的 DLC 皮肤原样保留，DLC 晚加载或这次没装都不会把用户的选择改回默认。
    if (isDlcSkinId(value)) return value;
    return DIALOG_SKIN_DEFAULT;
}

export function normalizeClassicDialogWidthPercent(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return CLASSIC_DIALOG_WIDTH_PERCENT_DEFAULT;
    return Math.max(CLASSIC_DIALOG_WIDTH_PERCENT_MIN, Math.min(CLASSIC_DIALOG_WIDTH_PERCENT_MAX, numeric));
}

export function isClassicDialogSkin(readerSettings) {
    return normalizeDialogSkin(readerSettings && readerSettings.dialogSkin) === DIALOG_SKIN_WESTERN_CLASSIC;
}

export function isGradientVeilDialogSkin(readerSettings) {
    return normalizeDialogSkin(readerSettings && readerSettings.dialogSkin) === DIALOG_SKIN_GRADIENT_VEIL;
}

export function isMaterialDialogSkin(readerSettings) {
    const skin = normalizeDialogSkin(readerSettings && readerSettings.dialogSkin);
    return skin === DIALOG_SKIN_WESTERN_CLASSIC || isIllustratedDialogSkin(skin);
}

export function applyDialogSkinAssets(dialog, readerSettings) {
    if (!dialog) return;
    const skin = normalizeDialogSkin(readerSettings && readerSettings.dialogSkin);
    // DLC 皮肤无论这次加载没加载都挂上 id：没加载时没有 CSS 命中，自然是磨砂玻璃；中途登记后立即生效。
    if (skin !== DIALOG_SKIN_WESTERN_CLASSIC && skin !== DIALOG_SKIN_GRADIENT_VEIL && !isIllustratedDialogSkin(skin) && !isDlcSkinId(skin)) {
        if (typeof dialog.removeAttribute === 'function') dialog.removeAttribute('data-igs-dialog-skin');
        else if (typeof dialog.setAttribute === 'function') dialog.setAttribute('data-igs-dialog-skin', '');
        return;
    }
    dialog.setAttribute('data-igs-dialog-skin', skin);
    // 仙侠水墨的姓名排布随设置挂在对话框上（center 时名字+剑气下划线居中）；其他皮肤不携带这个状态。
    if (typeof dialog.setAttribute === 'function' && skin === 'xianxia-ink') {
        dialog.setAttribute('data-igs-speaker-align', readerSettings && readerSettings.xianxiaSpeaker === 'center' ? 'center' : 'left');
    } else if (typeof dialog.removeAttribute === 'function') {
        dialog.removeAttribute('data-igs-speaker-align');
    }
    // 青绿山水的版式（贴边通栏/悬浮画框）与画意浓淡（淡雅/浓彩）随设置挂在对话框上。
    if (typeof dialog.setAttribute === 'function' && skin === 'qinglv-shanshui') {
        dialog.setAttribute('data-igs-qlv-layout', readerSettings && readerSettings.qinglvLayout === 'float' ? 'float' : 'flush');
        dialog.setAttribute('data-igs-qlv-art', readerSettings && readerSettings.qinglvArt === 'rich' ? 'rich' : 'subtle');
    } else if (typeof dialog.removeAttribute === 'function') {
        dialog.removeAttribute('data-igs-qlv-layout');
        dialog.removeAttribute('data-igs-qlv-art');
    }
    // 面包日记的纸面风格（平涂净纸 / 细方格手账纸）随设置挂在对话框上。
    if (typeof dialog.setAttribute === 'function' && skin === DIALOG_SKIN_BREAD_DIARY) {
        dialog.setAttribute('data-igs-bread-paper', readerSettings && readerSettings.breadDiaryPaper === 'grid' ? 'grid' : 'flat');
    } else if (typeof dialog.removeAttribute === 'function') {
        dialog.removeAttribute('data-igs-bread-paper');
    }
}

// 姓名牌素材 65×68，可见牌面在上方 0–57px；按 52px 高等比缩放后两端 50px，牌面约 44px。
export const CLASSIC_DIALOG_SPEC = Object.freeze({
    dialog: { height: CLASSIC_DIALOG_HEIGHT, left: CLASSIC_DIALOG_EDGE_WIDTH, right: CLASSIC_DIALOG_EDGE_WIDTH, slice: [110, 110] },
    text: { top: 24, speakerTop: 34, right: 44, bottom: 20, left: 44 },
    plate: { height: CLASSIC_NAMEPLATE_HEIGHT, left: CLASSIC_NAMEPLATE_EDGE_WIDTH, right: CLASSIC_NAMEPLATE_EDGE_WIDTH, slice: [65, 65], x: CLASSIC_NAMEPLATE_LEFT, rise: -CLASSIC_NAMEPLATE_TOP, lineHeight: 44, padding: '0 42px', minWidth: 150 },
    nameCss: 'font-size:15px;font-weight:600;letter-spacing:.22em;text-indent:.22em;text-shadow:0 1px 0 rgba(255,236,190,.42);',
    textCss: 'letter-spacing:.06em;text-shadow:0 1px 2px rgba(0,0,0,.75),0 0 4px rgba(20,22,14,.6);',
});

// 西欧古典已全面升级为纯 CSS + 矢量金丝卷草油画画框（冷深曜石青黑底，彻底洗去旧橄榄暗底与三切片位图）。
export const CLASSIC_DIALOG_STYLE_TEXT = WESTERN_DIALOG_STYLE;
