import { DIALOG_SKIN_GRADIENT_VEIL } from './gradient-veil-dialog-skin.js';
import { DIALOG_SKIN_MAGIC_ACADEMY, MAGIC_METAL, MAGIC_METAL_HI, MAGIC_SPARKLE_MASK, magicTint, magicVeil } from './dialog-theme-css-skins.js';
import { DAY_MINIMAL_CHOICE_STYLE, ELEGANT_EUROPEAN_CHOICE_STYLE, GRADIENT_VEIL_CHOICE_STYLE } from './dialog-theme-css-batch3-extras.js';
import { ADVENTURE_CHOICE_STYLE } from './dialog-theme-adventure.js';
import { CUTE_PINK_CHOICE_STYLE } from './dialog-theme-cute-pink.js';
import { MANGA_CHOICE_STYLE } from './dialog-theme-manga.js';
import { PLANT_COFFEE_CHOICE_STYLE } from './dialog-theme-plant-coffee.js';
import { RETRO_JP_CHOICE_STYLE } from './dialog-theme-retro-jp.js';
import { DIALOG_SKIN_WESTERN_CLASSIC, WESTERN_CHOICE_STYLE } from './dialog-theme-western.js';
import { DIALOG_SKIN_QINGLV, QINGLV_CHOICE_STYLE } from './dialog-theme-guofeng.js';
import { DIALOG_SKIN_XIANXIA_INK, XIANXIA_CHOICE_STYLE } from './dialog-theme-xianxia.js';
import { DIALOG_SKIN_WUXIA_INK, WUXIA_CHOICE_STYLE } from './dialog-theme-wuxia.js';
import { DIALOG_SKIN_MERMAID, MERMAID_CHOICE_STYLE } from './dialog-theme-mermaid.js';
import { DIALOG_SKIN_FOLIO, FOLIO_CHOICE_STYLE } from './dialog-theme-folio.js';
import { DIALOG_SKIN_CHAMPAGNE, CHAMPAGNE_CHOICE_STYLE } from './dialog-theme-champagne.js';
import { DIALOG_SKIN_FAIRY_TALE, FAIRY_CHOICE_STYLE } from './dialog-theme-fairytale.js';
import { DIALOG_SKIN_HORROR_GORE, GORE_CHOICE_STYLE } from './dialog-theme-horror-blood.js';
import { DIALOG_SKIN_HORROR_MONITOR, MONITOR_CHOICE_STYLE } from './dialog-theme-horror-monitor.js';
import { DIALOG_SKIN_HORROR_WARD, WARD_CHOICE_STYLE } from './dialog-theme-horror-ward.js';
import { DIALOG_SKIN_HORROR_PSYCH, PSYCH_CHOICE_STYLE } from './dialog-theme-horror.js';
import { DIALOG_SKIN_SCIFI_HOLO, SCIFI_CHOICE_STYLE } from './dialog-theme-scifi.js';
import { DIALOG_SKIN_WASTELAND_RUST, WASTELAND_CHOICE_STYLE } from './dialog-theme-wasteland.js';
import { DIALOG_SKIN_YUME_KAWAII, YUME_KAWAII_CHOICE_STYLE } from './dialog-theme-yume-kawaii.js';
import { DIALOG_SKIN_BREAD_DIARY, BREAD_DIARY_CHOICE_STYLE } from './dialog-theme-bread-diary.js';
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

function scope(skin) {
    return `#igs-overlay[data-igs-dialog-skin="${skin}"]`;
}

function bubbleRules(skin, rules) {
    const s = scope(skin);
    return Object.entries(rules)
        .map(([suffix, body]) => `${s} .igs-option-bubble${suffix}{${body}}`)
        .join('\n');
}

const WARM_DOTS = 'linear-gradient(var(--wp-mint,#a6dcd4) 0 0) 0 0/5px 5px,linear-gradient(var(--wp-mint,#a6dcd4) 0 0) 7px 0/5px 5px,linear-gradient(var(--wp-mint,#a6dcd4) 0 0) 0 7px/5px 5px,linear-gradient(var(--wp-mint,#a6dcd4) 0 0) 7px 7px/5px 5px';

// 选项跟随对话框皮肤：只改外观，位置、宽度模式与字号仍由选项设置控制；默认皮肤保持霜夜选项。
export const DIALOG_THEME_CHOICE_BASE_STYLE_TEXT = [
    '#igs-overlay[data-igs-dialog-skin] #igs-option-bubbles{margin-bottom:var(--igs-skin-plate-rise,0px);}',
    '#igs-overlay[data-igs-dialog-skin] .igs-option-bubble{flex-shrink:0;position:relative;-webkit-backdrop-filter:none;backdrop-filter:none;transition:background-color .18s,border-color .18s,color .18s,box-shadow .18s,transform .12s;}',
    '#igs-overlay[data-igs-dialog-skin] .igs-option-bubble:focus-visible{outline:2px solid currentColor;outline-offset:3px;}',
].join('\n');

export const DIALOG_THEME_CHOICE_STYLE_BY_SKIN = Object.freeze({
    [DIALOG_SKIN_CUTE_PINK]: CUTE_PINK_CHOICE_STYLE,
    [DIALOG_SKIN_PLANT_COFFEE]: PLANT_COFFEE_CHOICE_STYLE,
    [DIALOG_SKIN_BLACK_WHITE_MANGA]: MANGA_CHOICE_STYLE,
    [DIALOG_SKIN_WESTERN_CLASSIC]: WESTERN_CHOICE_STYLE,
    [DIALOG_SKIN_RETRO_JAPANESE]: RETRO_JP_CHOICE_STYLE,
    [DIALOG_SKIN_ADVENTURE_JOURNEY]: ADVENTURE_CHOICE_STYLE,
    [DIALOG_SKIN_DAY_MINIMAL]: DAY_MINIMAL_CHOICE_STYLE,
    [DIALOG_SKIN_WARM_PICTUREBOOK]: [
        bubbleRules(DIALOG_SKIN_WARM_PICTUREBOOK, {
            '': `box-sizing:border-box;min-height:44px;padding:9px 44px 9px 50px;border:2px solid var(--wp-border,#4f4a45);border-radius:999px;background:var(--wp-paper,#f1ede9);box-shadow:0 3px 0 var(--wp-shadow,rgba(79,74,69,.28));color:var(--wp-ink,#4f4a45);font-weight:500;letter-spacing:.1em;`,
            '::before': `content:"";position:absolute;left:22px;top:50%;width:12px;height:12px;margin-top:-6px;background:${WARM_DOTS};background-repeat:no-repeat;`,
            ':hover': 'border-color:var(--wp-border,#4f4a45);background:repeating-linear-gradient(135deg,var(--wp-stripe-a,#5b5650) 0 5px,var(--wp-stripe-b,#4f4a45) 5px 10px);box-shadow:0 0 0 3px var(--wp-paper,#f1ede9),0 0 0 5px var(--wp-border,#4f4a45);color:var(--wp-plate-ink,#f4efe9);',
            ':active': 'transform:translateY(2px);box-shadow:0 0 0 3px var(--wp-paper,#f1ede9),0 0 0 5px var(--wp-border,#4f4a45);',
        }),
        `@media (max-width:640px){${scope(DIALOG_SKIN_WARM_PICTUREBOOK)} .igs-option-bubble{min-height:40px;padding:8px 20px 8px 36px;letter-spacing:.05em;}${scope(DIALOG_SKIN_WARM_PICTUREBOOK)} .igs-option-bubble::before{left:14px;}}`,
    ].join('\n'),
    [DIALOG_SKIN_ELEGANT_EUROPEAN]: ELEGANT_EUROPEAN_CHOICE_STYLE,
    // 星夜选项：暮色薄纱横带 + 上下两道渐隐银线，上线正中一颗四芒星，悬停时星光亮起。
    [DIALOG_SKIN_MAGIC_ACADEMY]: [
        `${scope(DIALOG_SKIN_MAGIC_ACADEMY)} #igs-option-bubbles{padding-top:5px;}`,
        bubbleRules(DIALOG_SKIN_MAGIC_ACADEMY, {
            '': `box-sizing:border-box;min-height:44px;padding:10px 44px;border:0;border-radius:0;background:linear-gradient(90deg,transparent,${magicTint(MAGIC_METAL, 60)},transparent) left top/100% 1px no-repeat,linear-gradient(90deg,transparent,${magicTint(MAGIC_METAL, 35)},transparent) left bottom/100% 1px no-repeat,linear-gradient(90deg,transparent,${magicVeil(74)} 20%,${magicVeil(74)} 80%,transparent);box-shadow:none;color:#ecebf7;letter-spacing:.12em;text-shadow:0 1px 3px rgba(6,6,24,.85);`,
            '::before': `content:"";position:absolute;left:50%;top:-5px;width:10px;height:10px;margin-left:-5px;background:${MAGIC_METAL_HI};-webkit-mask:${MAGIC_SPARKLE_MASK} center/contain no-repeat;mask:${MAGIC_SPARKLE_MASK} center/contain no-repeat;opacity:.55;transition:opacity .2s,filter .2s;`,
            ':hover': `background:linear-gradient(90deg,transparent,${magicTint(MAGIC_METAL_HI, 90)},transparent) left top/100% 1px no-repeat,linear-gradient(90deg,transparent,${magicTint(MAGIC_METAL_HI, 55)},transparent) left bottom/100% 1px no-repeat,radial-gradient(ellipse 45% 120% at 50% 50%,${magicTint(MAGIC_METAL, 22)},transparent),linear-gradient(90deg,transparent,${magicVeil(84)} 16%,${magicVeil(84)} 84%,transparent);color:#fff;text-shadow:0 0 10px ${magicTint(MAGIC_METAL_HI, 60)},0 1px 3px rgba(6,6,24,.85);`,
            ':hover::before': `opacity:1;filter:drop-shadow(0 0 4px ${MAGIC_METAL_HI});`,
            ':active': 'transform:translateY(1px);',
        }),
        `@media (max-width:640px){${scope(DIALOG_SKIN_MAGIC_ACADEMY)} .igs-option-bubble{min-height:40px;padding:9px 22px;letter-spacing:.06em;}}`,
    ].join('\n'),
    [DIALOG_SKIN_QINGLV]: QINGLV_CHOICE_STYLE,
    [DIALOG_SKIN_XIANXIA_INK]: XIANXIA_CHOICE_STYLE,
    [DIALOG_SKIN_WUXIA_INK]: WUXIA_CHOICE_STYLE,
    [DIALOG_SKIN_MERMAID]: MERMAID_CHOICE_STYLE,
    [DIALOG_SKIN_FOLIO]: FOLIO_CHOICE_STYLE,
    [DIALOG_SKIN_CHAMPAGNE]: CHAMPAGNE_CHOICE_STYLE,
    [DIALOG_SKIN_FAIRY_TALE]: FAIRY_CHOICE_STYLE,
    [DIALOG_SKIN_HORROR_GORE]: GORE_CHOICE_STYLE,
    [DIALOG_SKIN_HORROR_MONITOR]: MONITOR_CHOICE_STYLE,
    [DIALOG_SKIN_HORROR_WARD]: WARD_CHOICE_STYLE,
    [DIALOG_SKIN_HORROR_PSYCH]: PSYCH_CHOICE_STYLE,
    [DIALOG_SKIN_SCIFI_HOLO]: SCIFI_CHOICE_STYLE,
    [DIALOG_SKIN_WASTELAND_RUST]: WASTELAND_CHOICE_STYLE,
    [DIALOG_SKIN_YUME_KAWAII]: YUME_KAWAII_CHOICE_STYLE,
    [DIALOG_SKIN_BREAD_DIARY]: BREAD_DIARY_CHOICE_STYLE,
    [DIALOG_SKIN_GRADIENT_VEIL]: GRADIENT_VEIL_CHOICE_STYLE,
});

export const DIALOG_THEME_CHOICE_STYLE_TEXT = [
    DIALOG_THEME_CHOICE_BASE_STYLE_TEXT,
    ...Object.values(DIALOG_THEME_CHOICE_STYLE_BY_SKIN),
].join('\n');
