import { DIALOG_SKIN_GRADIENT_VEIL } from './gradient-veil-dialog-skin.js';
import { DIALOG_SKIN_MAGIC_ACADEMY, MAGIC_METAL, MAGIC_METAL_HI, MAGIC_SPARKLE_MASK, magicTint, magicVeil } from './dialog-theme-css-skins.js';
import { DAY_MINIMAL_HUD_THEME, ELEGANT_EUROPEAN_HUD_THEME, GRADIENT_VEIL_HUD_THEME } from './dialog-theme-css-batch3-extras.js';
import { ADVENTURE_HUD_THEME } from './dialog-theme-adventure.js';
import { CUTE_PINK_HUD_THEME } from './dialog-theme-cute-pink.js';
import { MANGA_HUD_THEME } from './dialog-theme-manga.js';
import { PLANT_COFFEE_HUD_THEME } from './dialog-theme-plant-coffee.js';
import { RETRO_JP_HUD_THEME } from './dialog-theme-retro-jp.js';
import { DIALOG_SKIN_WESTERN_CLASSIC, WESTERN_HUD_THEME } from './dialog-theme-western.js';
import { DIALOG_SKIN_QINGLV, QINGLV_HUD_THEME } from './dialog-theme-guofeng.js';
import { DIALOG_SKIN_XIANXIA_INK, XIANXIA_HUD_THEME } from './dialog-theme-xianxia.js';
import { DIALOG_SKIN_WUXIA_INK, WUXIA_HUD_THEME } from './dialog-theme-wuxia.js';
import { DIALOG_SKIN_MERMAID, MERMAID_HUD_THEME } from './dialog-theme-mermaid.js';
import { DIALOG_SKIN_FOLIO, FOLIO_HUD_THEME } from './dialog-theme-folio.js';
import { DIALOG_SKIN_CHAMPAGNE, CHAMPAGNE_HUD_THEME } from './dialog-theme-champagne.js';
import { DIALOG_SKIN_FAIRY_TALE, FAIRY_HUD_THEME } from './dialog-theme-fairytale.js';
import { DIALOG_SKIN_HORROR_GORE, GORE_HUD_THEME } from './dialog-theme-horror-blood.js';
import { DIALOG_SKIN_HORROR_MONITOR, MONITOR_HUD_THEME } from './dialog-theme-horror-monitor.js';
import { DIALOG_SKIN_HORROR_WARD, WARD_HUD_THEME } from './dialog-theme-horror-ward.js';
import { DIALOG_SKIN_HORROR_PSYCH, PSYCH_HUD_THEME } from './dialog-theme-horror.js';
import { DIALOG_SKIN_SCIFI_HOLO, SCIFI_HUD_THEME } from './dialog-theme-scifi.js';
import { DIALOG_SKIN_WASTELAND_RUST, WASTELAND_HUD_THEME } from './dialog-theme-wasteland.js';
import { DIALOG_SKIN_YUME_KAWAII, YUME_KAWAII_HUD_THEME } from './dialog-theme-yume-kawaii.js';
import { DIALOG_SKIN_BREAD_DIARY, BREAD_DIARY_HUD_THEME } from './dialog-theme-bread-diary.js';
import { ORIGIN_DERIVED_TOKENS } from './origin-panel-style.js';
import {
    DIALOG_SKIN_ADVENTURE_JOURNEY,
    DIALOG_SKIN_BLACK_WHITE_MANGA,
    DIALOG_SKIN_CUTE_PINK,
    DIALOG_SKIN_DAY_MINIMAL,
    DIALOG_SKIN_ELEGANT_EUROPEAN,
    DIALOG_SKIN_PLANT_COFFEE,
    DIALOG_SKIN_RETRO_JAPANESE,
    DIALOG_SKIN_WARM_PICTUREBOOK,
} from './dialog-theme-skins.js';

function s(value) {
    return `calc(${value}px * var(--igs-hud-scale,1))`;
}

// drop-shadow 描边跟随头像的实际圆角，用户设置的头像形状不受主题影响。
function ring(color, width) {
    const w = `${width}px`;
    return `drop-shadow(${w} 0 0 ${color}) drop-shadow(-${w} 0 0 ${color}) drop-shadow(0 ${w} 0 ${color}) drop-shadow(0 -${w} 0 ${color})`;
}

function fillMix(amount, base) {
    return `color-mix(in srgb,var(--igs-hud-fill-color) ${amount}%,${base})`;
}

// 每个主题只描述零件外观；布局网格、资料小菜单与折叠逻辑沿用默认 HUD。
const HUD_THEMES = Object.freeze({
    [DIALOG_SKIN_CUTE_PINK]: CUTE_PINK_HUD_THEME,
    [DIALOG_SKIN_RETRO_JAPANESE]: RETRO_JP_HUD_THEME,
    [DIALOG_SKIN_BLACK_WHITE_MANGA]: MANGA_HUD_THEME,
    [DIALOG_SKIN_ADVENTURE_JOURNEY]: ADVENTURE_HUD_THEME,
    [DIALOG_SKIN_DAY_MINIMAL]: DAY_MINIMAL_HUD_THEME,
    [DIALOG_SKIN_WARM_PICTUREBOOK]: {
        neutral: '#8c847c',
        panel: `background:var(--wp-paper,#f1ede9);border:2px solid var(--wp-border,#4f4a45);border-radius:${s(14)};box-shadow:inset 0 ${s(-6)} 0 var(--wp-spine,#55514b),0 2px 0 var(--wp-shadow,rgba(79,74,69,.18));padding-bottom:${s(17)};`,
        ink: '#4f4a45',
        emotion: `padding:${s(2)} ${s(12)} ${s(2)} ${s(24)};border:0;border-radius:999px;background:linear-gradient(var(--wp-mint,#a6dcd4) 0 0) ${s(9)} calc(50% - ${s(2.5)})/${s(4)} ${s(4)} no-repeat,linear-gradient(var(--wp-mint,#a6dcd4) 0 0) ${s(14)} calc(50% - ${s(2.5)})/${s(4)} ${s(4)} no-repeat,linear-gradient(var(--wp-mint,#a6dcd4) 0 0) ${s(9)} calc(50% + ${s(2.5)})/${s(4)} ${s(4)} no-repeat,linear-gradient(var(--wp-mint,#a6dcd4) 0 0) ${s(14)} calc(50% + ${s(2.5)})/${s(4)} ${s(4)} no-repeat,repeating-linear-gradient(135deg,var(--wp-stripe-a,#5b5650) 0 4px,var(--wp-stripe-b,#4f4a45) 4px 8px);box-shadow:0 0 0 2px var(--wp-paper,#f1ede9),0 0 0 3.5px var(--wp-border,#4f4a45);color:var(--wp-plate-ink,#f4efe9);letter-spacing:.12em;margin:0 ${s(4)};`,
        avatar: `filter:${ring('var(--wp-paper,#f1ede9)', 2.5)} ${ring('var(--wp-border,#4f4a45)', 1.5)};`,
        placeholder: 'background:repeating-linear-gradient(135deg,var(--wp-ph-a,#e7e1da) 0 4px,var(--wp-ph-b,#ded7cf) 4px 8px);color:#4f4a45;',
        placeholderSvg: 'fill:#f4efe9;stroke:#4f4a45;stroke-width:1.8;',
        track: `height:${s(9)};border:1.5px solid var(--wp-border,#4f4a45);border-radius:999px;background:var(--wp-track,#e3ddd6);`,
        fill: `background:repeating-linear-gradient(135deg,rgba(255,255,255,.22) 0 3px,transparent 3px 6px),${fillMix(90, 'var(--wp-paper,#f1ede9)')} !important;border-radius:999px;`,
    },
    [DIALOG_SKIN_WESTERN_CLASSIC]: WESTERN_HUD_THEME,
    [DIALOG_SKIN_ELEGANT_EUROPEAN]: ELEGANT_EUROPEAN_HUD_THEME,
    [DIALOG_SKIN_MAGIC_ACADEMY]: {
        neutral: '#c8c6dc',
        toast: `background:linear-gradient(180deg,${magicVeil(82)},${magicVeil(90)});border:0;border-bottom:1px solid ${magicTint(MAGIC_METAL, 65)};border-radius:0;box-shadow:0 0 14px ${magicTint(MAGIC_METAL_HI, 22)};color:#ecebf7;`,
        panel: `background:linear-gradient(90deg,${magicTint(MAGIC_METAL, 60)},transparent) left top/100% 1px no-repeat,linear-gradient(90deg,${magicTint(MAGIC_METAL, 40)},transparent) left bottom/100% 1px no-repeat,linear-gradient(90deg,${magicVeil(80)},${magicVeil(56)} 70%,transparent);border:0;border-radius:0;box-shadow:none;`,
        ink: '#e6e4f2',
        emotion: `padding:${s(1)} ${s(4)} ${s(1)} ${s(16)};border:0;border-bottom:1px solid ${magicTint(MAGIC_METAL, 65)};border-radius:0;background:transparent;color:#f1effa;letter-spacing:.14em;text-shadow:0 0 8px ${magicTint(MAGIC_METAL_HI, 60)},0 1px 3px rgba(0,0,0,.9);position:relative;`,
        emotionBefore: `content:"";position:absolute;left:0;top:50%;width:${s(9)};height:${s(9)};margin-top:${s(-4.5)};background:${MAGIC_METAL_HI};-webkit-mask:${MAGIC_SPARKLE_MASK} center/contain no-repeat;mask:${MAGIC_SPARKLE_MASK} center/contain no-repeat;`,
        avatar: `filter:${ring(magicTint(MAGIC_METAL, 85), 1)} drop-shadow(0 0 5px ${magicTint(MAGIC_METAL_HI, 55)});`,
        placeholder: `background:radial-gradient(circle at 50% 30%,${magicTint(MAGIC_METAL, 30)},${magicVeil(90)});color:${MAGIC_METAL_HI};`,
        placeholderSvg: `stroke:${MAGIC_METAL_HI};stroke-width:1.1;`,
        track: `height:${s(2)};border:0;border-radius:0;background:${magicTint(MAGIC_METAL, 22)};overflow:visible;`,
        fill: `background:${fillMix(88, MAGIC_METAL_HI)} !important;border-radius:0;box-shadow:0 0 6px ${fillMix(92, MAGIC_METAL_HI)};`,
        value: 'font-weight:400;',
    },
    [DIALOG_SKIN_QINGLV]: QINGLV_HUD_THEME,
    [DIALOG_SKIN_XIANXIA_INK]: XIANXIA_HUD_THEME,
    [DIALOG_SKIN_WUXIA_INK]: WUXIA_HUD_THEME,
    [DIALOG_SKIN_MERMAID]: MERMAID_HUD_THEME,
    [DIALOG_SKIN_FOLIO]: FOLIO_HUD_THEME,
    [DIALOG_SKIN_CHAMPAGNE]: CHAMPAGNE_HUD_THEME,
    [DIALOG_SKIN_FAIRY_TALE]: FAIRY_HUD_THEME,
    [DIALOG_SKIN_HORROR_GORE]: GORE_HUD_THEME,
    [DIALOG_SKIN_HORROR_MONITOR]: MONITOR_HUD_THEME,
    [DIALOG_SKIN_HORROR_WARD]: WARD_HUD_THEME,
    [DIALOG_SKIN_HORROR_PSYCH]: PSYCH_HUD_THEME,
    [DIALOG_SKIN_SCIFI_HOLO]: SCIFI_HUD_THEME,
    [DIALOG_SKIN_WASTELAND_RUST]: WASTELAND_HUD_THEME,
    [DIALOG_SKIN_YUME_KAWAII]: YUME_KAWAII_HUD_THEME,
    [DIALOG_SKIN_PLANT_COFFEE]: PLANT_COFFEE_HUD_THEME,
    [DIALOG_SKIN_BREAD_DIARY]: BREAD_DIARY_HUD_THEME,
    [DIALOG_SKIN_GRADIENT_VEIL]: GRADIENT_VEIL_HUD_THEME,
});

function hudThemeRules(skin, theme) {
    const hud = `#igs-overlay[data-igs-dialog-skin="${skin}"] #igs-status-hud`;
    const panel = `${hud}.igs-hud-bg-dialog`;
    const rules = [
        // vars：主题自带的条色板（--igs-hud-bar-*），不写则沿用默认色。
        `${hud}{--igs-hud-fill-neutral:${theme.neutral};${theme.vars || ''}}`,
        `${panel}{${theme.panel}}`,
        `${hud} .igs-hud-emotion{line-height:1.6;${theme.emotion}}`,
        `${hud} .igs-hud-avatar{${theme.avatar}}`,
        `${hud} .igs-hud-avatar-empty{${theme.placeholder}}`,
        `${hud} .igs-hud-track{${theme.track}}`,
        `${hud} .igs-hud-fill{${theme.fill}}`,
    ];
    if (theme.emotionBefore) rules.push(`${hud} .igs-hud-emotion::before{${theme.emotionBefore}}`);
    if (theme.emotionAfter) rules.push(`${hud} .igs-hud-emotion::after{${theme.emotionAfter}}`);
    if (theme.badge) rules.push(`${hud} .igs-hud-avatar-frame::after{${theme.badge}pointer-events:none;}`);
    if (theme.placeholderSvg) rules.push(`${hud} .igs-hud-avatar-empty svg circle,${hud} .igs-hud-avatar-empty svg path{${theme.placeholderSvg}}`);
    if (theme.value) rules.push(`${hud} .igs-hud-metric-value{${theme.value}}`);
    // 无背景时文字仍落在场景图上，只在主题面板内改用主题墨色。
    if (theme.ink) {
        rules.push(`${panel} .igs-hud-metric-label,${panel} .igs-hud-metric-value,${panel} .igs-hud-overflow,${panel} .igs-hud-location-label,${panel} .igs-hud-bgm,${panel} .igs-hud-bgm-bars{color:${theme.ink};text-shadow:none;filter:none;}`);
        rules.push(`${panel} .igs-hud-location-icon,${panel} .igs-hud-entry-arrow,${panel} .igs-hud-entry-item{color:${theme.ink};opacity:.74;}`);
        rules.push(`${panel} .igs-hud-entry-arrow:hover,${panel} .igs-hud-entry-item:hover{color:${theme.ink};opacity:1;}`);
        rules.push(`${panel} .igs-hud-entry-menu{border-left-color:color-mix(in srgb,${theme.ink} 24%,transparent);}`);
    }
    return rules.join('\n');
}

// HUD 与情绪标签跟随对话框皮肤：只换零件外观，资料小菜单保持默认样式。
export const DIALOG_THEME_HUD_STYLE_TEXT = Object.entries(HUD_THEMES)
    .map(([skin, theme]) => hudThemeRules(skin, theme))
    .join('\n');

// 物品演出卡片与重要物品大演出沿用同一主题的 HUD 面板、墨色与占位底；间距与动画仍由 fx-item 决定。
// 主题面板会盖掉卡片自带的稀有光晕，这里改用描边强调。
function itemFxThemeRules(skin, theme) {
    const scope = `#igs-overlay[data-igs-dialog-skin="${skin}"]`;
    const ink = theme.ink ? `color:${theme.ink};text-shadow:none;` : '';
    const rules = [
        `${scope} .igs-fx-item-card{${theme.panel}${ink}padding:8px 14px 8px 12px;}`,
        `${scope} .igs-fx-item-card[data-igs-item-rare]{outline:1.5px solid var(--igs-item-accent-c);outline-offset:2px;}`,
        `${scope} .igs-fx-item-showcase-plate{${theme.panel}${ink}padding:18px 26px 16px;outline:2px solid var(--igs-item-accent-c);outline-offset:4px;}`,
        `${scope} .igs-fx-item-icon[data-igs-item-placeholder]{${theme.placeholder}}`,
    ];
    if (theme.ink) rules.push(`${scope} .igs-fx-item-more,${scope} .igs-fx-item-flyer{color:${theme.ink};}`);
    return rules.join('\n');
}

export const DIALOG_THEME_ITEM_FX_STYLE_TEXT = Object.entries(HUD_THEMES)
    .map(([skin, theme]) => itemFxThemeRules(skin, theme))
    .join('\n');

// 提示弹窗跟随对话框皮肤：默认取主题 HUD 面板与墨色；面板为半透明渐变的主题用 toast 字段给实底，保证文字可读。
// 选择器带 #igs-overlay 皮肤前缀，优先于按设置器主题生成的 #igs-toast[data-igs-toast-theme] 规则。
function toastThemeRules(skin, theme) {
    const body = theme.toast || `${theme.panel}${theme.ink ? `color:${theme.ink};text-shadow:none;` : ''}`;
    return `#igs-overlay[data-igs-dialog-skin="${skin}"] #igs-toast{${body}}`;
}

export function getDialogThemeToastStyleText(skin) {
    const theme = HUD_THEMES[skin];
    return theme ? toastThemeRules(skin, theme) : '';
}

export function getDialogThemeHudStyleText(skin) {
    const theme = HUD_THEMES[skin];
    return theme ? hudThemeRules(skin, theme) : '';
}

// 随身系统悬浮窗换装：整窗底必须是实色。面板第一条声明是实色就沿用，否则按墨色深浅在深 / 浅两种实底里选；
// 强调色（进度条）取墨色；主按钮一律墨色底、窗口底色字。字三档、底三档与分隔线由 ORIGIN_DERIVED_TOKENS 从这三色派生。
// 两个实底兜底色与对话框默认面板同色，只在皮肤面板是渐变或贴图时用。
const ORIGIN_SOLID_LIGHT = '#f4f1ec';
const ORIGIN_SOLID_DARK = '#1b1e25';
const ORIGIN_RAISE_LIGHT = '#ffffff';
const hexLuma = (hex) => {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex);
    if (!m) return 0;
    const v = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
    return (0.299 * parseInt(v.slice(0, 2), 16) + 0.587 * parseInt(v.slice(2, 4), 16) + 0.114 * parseInt(v.slice(4, 6), 16)) / 255;
};
function originThemeRules(skin, theme) {
    if (!theme.ink) return '';
    const solid = /^background:(#[0-9a-f]{3,8});/i.exec(theme.panel || '');
    const bg = solid ? solid[1] : (hexLuma(theme.ink) < 0.5 ? ORIGIN_SOLID_LIGHT : ORIGIN_SOLID_DARK);
    // 浅底皮肤：选中项要比底色更亮才算「浮起」（同设置器浅色配色的 raised），往白里混；深底沿用派生规则往墨色里混。
    const lightRaised = hexLuma(theme.ink) < 0.5 ? `--igs-or-raised:color-mix(in srgb,var(--igs-or-bg) 30%,${ORIGIN_RAISE_LIGHT});` : '';
    return `#igs-overlay[data-igs-dialog-skin="${skin}"] .igs-or-win{--igs-or-bg:${bg};--igs-or-ink:${theme.ink};--igs-or-acc:${theme.ink};${ORIGIN_DERIVED_TOKENS}${lightRaised}}`;
}

export function getDialogThemeOriginStyleText(skin) {
    const theme = HUD_THEMES[skin];
    return theme ? originThemeRules(skin, theme) : '';
}

export function getDialogThemeItemFxStyleText(skin) {
    const theme = HUD_THEMES[skin];
    return theme ? itemFxThemeRules(skin, theme) : '';
}
