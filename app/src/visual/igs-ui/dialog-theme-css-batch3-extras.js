import { DIALOG_SKIN_DAY_MINIMAL, DIALOG_SKIN_ELEGANT_EUROPEAN } from './dialog-theme-css-skins.js';
import { DIALOG_SKIN_GRADIENT_VEIL } from './gradient-veil-dialog-skin.js';

// Batch 3 早期纯 CSS 皮肤与默认/黑纱的选项、状态栏与物品卡片配套样式。
// 统一遵循：去拟物化、零毛玻璃模糊、严禁左缘竖向色条、无脏橄榄灰/紫霓虹。

const NO_BLUR = '-webkit-backdrop-filter:none;backdrop-filter:none;';
const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const ring = (color, width) => {
    const w = `${width}px`;
    return `drop-shadow(${w} 0 0 ${color}) drop-shadow(-${w} 0 0 ${color}) drop-shadow(0 ${w} 0 ${color}) drop-shadow(0 -${w} 0 ${color})`;
};
const fillMix = (amount, base) => `color-mix(in srgb,var(--igs-hud-fill-color) ${amount}%,${base})`;

function bubbleRules(skin, rules) {
    const scope = `#igs-overlay[data-igs-dialog-skin="${skin}"]`;
    return Object.entries(rules)
        .map(([suffix, body]) => `${scope} .igs-option-bubble${suffix}{${body}}`)
        .join('\n');
}

// ---------- day-minimal（回归原版三色 ××× 记号 + 建筑冷炭灰顶条 + 瑞士网格留白，零左竖条） ----------
const DAY_ACCENT = '#df755d';
const DAY_CREAM = '#ebe4d2';
const DAY_SAGE = '#9cb58e';
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const DAY_XXX_MINI = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="9" viewBox="0 0 28 9" fill="none" stroke-width="1.5" stroke-linecap="square">'
    + `<path d="M1.5 1.5L7 7M7 1.5L1.5 7" stroke="${DAY_ACCENT}"/>`
    + `<path d="M11.2 1.5L16.7 7M16.7 1.5L11.2 7" stroke="${DAY_CREAM}"/>`
    + `<path d="M21 1.5L26.5 7M26.5 1.5L21 7" stroke="${DAY_SAGE}"/>`
    + '</svg>',
);
const DAY_XXX_DARK = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="9" viewBox="0 0 28 9" fill="none" stroke-width="1.5" stroke-linecap="square">'
    + `<path d="M1.5 1.5L7 7M7 1.5L1.5 7" stroke="${DAY_ACCENT}"/>`
    + '<path d="M11.2 1.5L16.7 7M16.7 1.5L11.2 7" stroke="#9d998d"/>'
    + `<path d="M21 1.5L26.5 7M26.5 1.5L21 7" stroke="${DAY_SAGE}"/>`
    + '</svg>',
);
const DAY_TOP_TRIO = `linear-gradient(90deg,${DAY_ACCENT} 0 22px,${DAY_CREAM} 22px 36px,${DAY_SAGE} 36px 48px,var(--dm-rule,rgba(31,34,40,.14)) 48px)`;

export const DAY_MINIMAL_CHOICE_STYLE = [
    bubbleRules(DIALOG_SKIN_DAY_MINIMAL, {
        '': `box-sizing:border-box;min-height:44px;padding:10px 36px 10px 54px;border:1px solid var(--dm-rule,rgba(31,34,40,.16));border-radius:0;background:var(--dm-opt-bg,rgba(251,252,253,.90));box-shadow:0 8px 20px rgba(18,22,30,.12),0 2px 6px rgba(18,22,30,.06);color:var(--dm-ink,#1f2228);letter-spacing:.1em;text-shadow:none;${NO_BLUR}`,
        '::before': `content:"";position:absolute;left:16px;top:50%;width:28px;height:9px;margin-top:-4.5px;background:${DAY_XXX_DARK} center/contain no-repeat;opacity:.88;transition:opacity .18s,background-image .18s;pointer-events:none;`,
        '::after': `content:"";position:absolute;left:0;right:0;top:-1px;height:2px;background:${DAY_TOP_TRIO};opacity:.75;transition:opacity .18s;pointer-events:none;`,
        ':hover': `border-color:rgba(223,117,93,.65);background:var(--dm-opt-hover,#252830);box-shadow:0 12px 26px rgba(18,22,30,.24),0 3px 8px rgba(18,22,30,.12);color:var(--dm-accent-hover,#f7f5f0);transform:translateY(-1.5px);`,
        ':hover::before': `background-image:${DAY_XXX_MINI};opacity:1;`,
        ':hover::after': 'opacity:1;',
        ':active': 'transform:translateY(0);',
    }),
    `@media (max-width:640px){#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_DAY_MINIMAL}"] .igs-option-bubble{min-height:40px;padding:9px 18px 9px 44px;letter-spacing:.05em;}#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_DAY_MINIMAL}"] .igs-option-bubble::before{left:10px;width:24px;}}`,
].join('\n');

// 瑞士网格 HUD 顶条（极窄 4px 冷炭渐隐顶眉 + 三色 ××× + 底缘微标尺，清爽不压角色名与头像）
const DAY_HUD_HEAD = 'linear-gradient(90deg,rgba(31,34,41,.86) 0%,rgba(42,46,55,.52) 44%,rgba(42,46,55,0) 76%)';
const DAY_HUD_RULER = 'repeating-linear-gradient(90deg,var(--dm-rule,rgba(31,34,40,.20)) 0 1px,transparent 1px 16px)';

export const DAY_MINIMAL_HUD_THEME = Object.freeze({
    neutral: '#7b808c',
    panel: `background:${DAY_XXX_DARK} right ${s(10)} top ${s(8)}/${s(26)} ${s(8.5)} no-repeat,${DAY_TOP_TRIO} left top/100% 2px no-repeat,${DAY_HUD_HEAD} left top 2px/100% ${s(4)} no-repeat,${DAY_HUD_RULER} left ${s(12)} bottom 0/calc(100% - ${s(24)}) 3px no-repeat,var(--dm-hud-bg,rgba(251,252,253,.92));border:1px solid var(--dm-rule,rgba(31,34,40,.16));border-top:0;border-radius:0;box-shadow:0 8px 22px rgba(18,22,30,.10);${NO_BLUR}`,
    toast: `background:${DAY_TOP_TRIO} left top/100% 2px no-repeat,${DAY_HUD_RULER} left ${s(10)} bottom 0/calc(100% - ${s(20)}) 3px no-repeat,var(--dm-card-bg,rgba(251,252,253,.94));border:1px solid var(--dm-rule,rgba(31,34,40,.16));border-top:0;border-radius:0;box-shadow:0 8px 22px rgba(18,22,30,.12);color:var(--dm-ink,#1f2228);text-shadow:none;${NO_BLUR}`,
    ink: '#1f2228',
    emotion: `padding:${s(2)} ${s(10)} ${s(2)} ${s(18)};border:0;border-radius:0;background:#262930;color:#f7f5f0;letter-spacing:.14em;position:relative;text-shadow:none;`,
    emotionBefore: `content:"\\00d7";position:absolute;left:${s(6)};top:50%;transform:translateY(-50%);font-size:${s(11)};line-height:1;color:${DAY_ACCENT};`,
    avatar: `filter:${ring('#fafbfc', 1.5)} ${ring('#262930', 1)};`,
    placeholder: 'background:#eef0f3;color:#525866;border-radius:0;',
    placeholderSvg: 'stroke:#404552;stroke-width:1.15;',
    track: `height:${s(4)};border:0;border-radius:0;background:repeating-linear-gradient(90deg,transparent 0 ${s(15)},rgba(31,34,40,.14) ${s(15)} ${s(16)}),var(--dm-rule,rgba(31,34,40,.15));`,
    fill: `background:${fillMix(88, DAY_ACCENT)} !important;border-radius:0;`,
    value: 'font-weight:500;letter-spacing:.06em;',
});

export const DAY_MINIMAL_ITEM_FRAME = Object.freeze({
    mention: DAY_ACCENT,
    ink: '#1f2228',
    card: `background:${DAY_HUD_RULER} left 12px bottom 0/calc(100% - 24px) 3px no-repeat,var(--dm-card-bg,rgba(251,252,253,.94));border:1px solid var(--dm-rule,rgba(31,34,40,.16));border-radius:0;box-shadow:0 8px 22px rgba(18,22,30,.12);padding:10px 28px 10px 14px;${NO_BLUR}`,
    before: 'left:0;right:auto;top:0;bottom:auto;width:48px;height:2px;border-radius:0;background:var(--igs-item-mark);',
    after: `left:auto;bottom:auto;right:9px;top:9px;width:26px;height:8.5px;background:${DAY_XXX_DARK} center/contain no-repeat;`,
    icon: 'background:#eef0f3;border-radius:0;box-shadow:inset 0 0 0 1px rgba(31,34,40,.14);color:#262930;',
    desc: 'color:#5c626e;opacity:1;',
});

// ---------- elegant-european（深丝绒黑曜 + 珍珠象牙白 & 淡冷银金细线，完全去闭合盒感，绝无紫光霓虹） ----------
const ELEGANT_LINE_IDLE = 'linear-gradient(90deg,rgba(216,205,184,0),rgba(216,205,184,.58) 18%,rgba(216,205,184,.58) 82%,rgba(216,205,184,0))';
const ELEGANT_LINE_HOVER = 'linear-gradient(90deg,rgba(243,239,230,0),rgba(243,239,230,.88) 16%,rgba(243,239,230,.88) 84%,rgba(243,239,230,0))';
const ELEGANT_HUD_CREST = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="10" viewBox="0 0 64 10" fill="none">'
    + '<path d="M2 5H24M40 5H62" stroke="#dfd3bc" stroke-opacity=".55" stroke-width=".9"/>'
    + '<path d="M32 1.2L36 5L32 8.8L28 5Z" stroke="#f3efe6" stroke-opacity=".9" stroke-width=".95"/>'
    + '<circle cx="32" cy="5" r="1.2" fill="#dfd3bc"/>'
    + '<circle cx="22" cy="5" r=".9" fill="#dfd3bc" fill-opacity=".75"/>'
    + '<circle cx="42" cy="5" r=".9" fill="#dfd3bc" fill-opacity=".75"/>'
    + '</svg>',
);

export const ELEGANT_EUROPEAN_CHOICE_STYLE = [
    `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_ELEGANT_EUROPEAN}"] #igs-option-bubbles{padding-top:4px;}`,
    bubbleRules(DIALOG_SKIN_ELEGANT_EUROPEAN, {
        '': `box-sizing:border-box;min-height:44px;padding:10px 44px;border:0;border-radius:0;background:${ELEGANT_LINE_IDLE} left top/100% 1px no-repeat,${ELEGANT_LINE_IDLE} left bottom/100% 1px no-repeat,linear-gradient(90deg,rgba(12,12,15,.52),rgba(13,13,16,.78) 20%,rgba(13,13,16,.78) 80%,rgba(12,12,15,.52));box-shadow:0 6px 20px rgba(0,0,0,.32);color:#f0ece4;letter-spacing:.12em;text-shadow:0 1px 3px rgba(0,0,0,.82);${NO_BLUR}`,
        '::before': 'content:"";position:absolute;left:50%;top:-3.5px;width:6px;height:6px;margin-left:-3px;border:1px solid rgba(216,205,184,.72);background:#121215;transform:rotate(45deg);transition:background-color .18s,border-color .18s;pointer-events:none;',
        ':hover': `background:${ELEGANT_LINE_HOVER} left top/100% 1px no-repeat,${ELEGANT_LINE_HOVER} left bottom/100% 1px no-repeat,radial-gradient(ellipse 52% 130% at 50% 50%,rgba(243,239,230,.14),transparent),linear-gradient(90deg,rgba(15,15,19,.68),rgba(17,17,21,.88) 18%,rgba(17,17,21,.88) 82%,rgba(15,15,19,.68));box-shadow:0 8px 24px rgba(0,0,0,.44);color:#ffffff;text-shadow:0 1px 4px rgba(0,0,0,.9);transform:translateY(-1px);`,
        ':hover::before': 'border-color:#f3efe6;background:#f3efe6;',
        ':active': 'transform:translateY(0);',
    }),
    `@media (max-width:640px){#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_ELEGANT_EUROPEAN}"] .igs-option-bubble{min-height:40px;padding:9px 22px;letter-spacing:.06em;}}`,
].join('\n');

export const ELEGANT_EUROPEAN_HUD_THEME = Object.freeze({
    neutral: '#b9b2a4',
    toast: `background:${ELEGANT_HUD_CREST} center top 2px/64px 10px no-repeat,linear-gradient(90deg,transparent,rgba(216,205,184,.58) 20%,rgba(216,205,184,.58) 80%,transparent) left bottom/100% 1px no-repeat,linear-gradient(90deg,rgba(13,13,16,.76),rgba(13,13,16,.88) 24%,rgba(13,13,16,.88) 76%,rgba(13,13,16,.76));border:0;border-radius:0;box-shadow:0 8px 24px rgba(0,0,0,.38);color:#f3efe6;${NO_BLUR}`,
    panel: `background:${ELEGANT_HUD_CREST} right ${s(10)} top ${s(2)}/${s(56)} ${s(9)} no-repeat,linear-gradient(90deg,rgba(216,205,184,.68),rgba(216,205,184,.18) 68%,transparent) left top/100% 1px no-repeat,linear-gradient(90deg,rgba(243,239,230,.18),rgba(243,239,230,.04) 54%,transparent) left top 3px/100% 1px no-repeat,linear-gradient(90deg,rgba(216,205,184,.52),rgba(216,205,184,.12) 68%,transparent) left bottom/100% 1px no-repeat,linear-gradient(90deg,rgba(11,11,14,.78) 0%,rgba(13,13,16,.62) 66%,rgba(13,13,16,.18) 100%);border:0;border-radius:0;box-shadow:none;${NO_BLUR}`,
    ink: '#f0ece4',
    emotion: `padding:${s(1)} ${s(14)} ${s(2)} ${s(15)};border:0;border-radius:0;background:linear-gradient(90deg,transparent,rgba(216,205,184,.72) 20%,rgba(216,205,184,.72) 80%,transparent) left bottom/100% 1px no-repeat;color:#f3efe6;letter-spacing:.16em;text-shadow:0 1px 3px rgba(0,0,0,.85);position:relative;`,
    emotionBefore: `content:"";position:absolute;left:${s(2)};top:50%;width:${s(5.5)};height:${s(5.5)};margin-top:${s(-2.75)};border:1px solid #dfd3bc;background:rgba(243,239,230,.24);transform:rotate(45deg);`,
    emotionAfter: `content:"";position:absolute;right:${s(3)};top:50%;width:${s(3.5)};height:${s(3.5)};margin-top:${s(-1.75)};background:#dfd3bc;transform:rotate(45deg);opacity:.75;`,
    avatar: `filter:${ring('rgba(216,205,184,.82)', 1)} drop-shadow(0 2px 6px rgba(0,0,0,.55));`,
    placeholder: 'background:radial-gradient(circle at 50% 30%,rgba(216,205,184,.16),rgba(13,13,16,.9));color:#dfd3bc;',
    placeholderSvg: 'stroke:#dfd3bc;stroke-width:1.1;',
    track: `height:${s(2)};border:0;border-radius:0;background:linear-gradient(90deg,rgba(243,239,230,.24),rgba(243,239,230,.08));overflow:visible;`,
    fill: `background:linear-gradient(90deg,${fillMix(72, '#dfd3bc')},#f7f4ec) !important;border-radius:0;box-shadow:0 0 6px rgba(243,239,230,.28);`,
    value: 'font-weight:400;letter-spacing:.08em;color:#dfd3bc;',
});

export const ELEGANT_EUROPEAN_ITEM_FRAME = Object.freeze({
    mention: '#dfd3bc',
    ink: '#f0ece4',
    card: `background:linear-gradient(90deg,transparent,rgba(216,205,184,.60) 14%,rgba(216,205,184,.60) 86%,transparent) left top/100% 1px no-repeat,linear-gradient(90deg,transparent,rgba(216,205,184,.42) 14%,rgba(216,205,184,.42) 86%,transparent) left bottom/100% 1px no-repeat,linear-gradient(90deg,rgba(13,13,16,.76),rgba(13,13,16,.88) 20%,rgba(13,13,16,.88) 80%,rgba(13,13,16,.66));border:0;border-radius:0;box-shadow:0 8px 22px rgba(0,0,0,.38);padding:9px 22px 9px 14px;${NO_BLUR}`,
    before: 'left:0;right:auto;top:auto;bottom:0;width:62%;height:1.5px;border-radius:0;background:linear-gradient(90deg,var(--igs-item-mark),transparent);',
    after: 'left:auto;bottom:auto;right:10px;top:9px;width:6px;height:6px;border:1px solid rgba(243,239,230,.82);background:rgba(216,205,184,.25);transform:rotate(45deg);',
    icon: 'background:radial-gradient(circle at 50% 30%,rgba(216,205,184,.16),rgba(11,11,14,.92) 82%);border-radius:1px;box-shadow:inset 0 0 0 1px rgba(216,205,184,.42);color:#dfd3bc;',
    desc: 'color:#c2bbb0;opacity:1;',
});

// ---------- default（默认霜夜卡：去左缘竖条，改用右上角精致圆点 + 顶缘微光） ----------
export const DEFAULT_ITEM_FRAME = Object.freeze({
    mention: '#ffd98a',
    ink: '#f2f3f7',
    card: `background:rgba(24,26,33,.88);border:1px solid rgba(255,255,255,.14);border-radius:10px;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 8px 22px rgba(0,0,0,.36);padding:9px 24px 9px 12px;${NO_BLUR}`,
    before: 'left:auto;bottom:auto;right:10px;top:9px;width:7px;height:7px;border-radius:50%;box-shadow:0 0 0 2px rgba(24,26,33,.7);',
    after: 'left:14px;right:14px;top:0;bottom:auto;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.32),transparent);',
    icon: 'background:rgba(255,255,255,.07);border-radius:7px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);color:#e6e9f2;',
    desc: 'color:#b6bcc9;opacity:1;',
});

// ---------- gradient-veil（电影黑纱：去左缘竖条，微增底部细光与轻阴影层次） ----------
export const GRADIENT_VEIL_CHOICE_STYLE = [
    bubbleRules(DIALOG_SKIN_GRADIENT_VEIL, {
        '': `box-sizing:border-box;min-height:44px;padding:11px 36px;border:0;border-radius:0;background:linear-gradient(90deg,transparent,rgba(0,0,0,.64) 16%,rgba(0,0,0,.64) 84%,transparent);box-shadow:none;filter:drop-shadow(0 4px 12px rgba(0,0,0,.34));color:rgba(255,255,255,.9);text-shadow:0 1px 3px rgba(0,0,0,.88);letter-spacing:.1em;${NO_BLUR}transition:background .2s,color .18s,filter .2s,transform .14s;`,
        '::after': 'content:"";position:absolute;left:18%;right:18%;bottom:0;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.36) 50%,transparent);transition:left .22s,right .22s,background .2s,box-shadow .2s;pointer-events:none;',
        ':hover': 'border:0;background:linear-gradient(90deg,transparent,rgba(0,0,0,.8) 12%,rgba(0,0,0,.8) 88%,transparent);filter:drop-shadow(0 6px 16px rgba(0,0,0,.46));color:#ffffff;transform:translateY(-1px);',
        ':hover::after': 'left:10%;right:10%;background:linear-gradient(90deg,transparent,rgba(255,244,214,.92) 50%,transparent);box-shadow:0 0 8px rgba(255,244,214,.35);',
        ':active': 'transform:translateY(0);',
    }),
    `@media (max-width:640px){#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_GRADIENT_VEIL}"] .igs-option-bubble{min-height:40px;padding:9px 20px;letter-spacing:.05em;}}`,
].join('\n');

export const GRADIENT_VEIL_HUD_THEME = Object.freeze({
    neutral: 'rgba(255,255,255,.8)',
    toast: `background:linear-gradient(90deg,transparent,rgba(255,244,214,.55) 24%,rgba(255,244,214,.55) 76%,transparent) left bottom/100% 1px no-repeat,rgba(0,0,0,.68);border:0;border-radius:0;box-shadow:0 6px 18px rgba(0,0,0,.32);color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.9);${NO_BLUR}`,
    panel: `background:linear-gradient(90deg,rgba(255,255,255,.26),rgba(255,255,255,.06) 65%,transparent) left bottom/100% 1px no-repeat,linear-gradient(90deg,rgba(0,0,0,.22),rgba(0,0,0,.1) 75%,transparent);border:0;border-radius:0;box-shadow:none;${NO_BLUR}`,
    emotion: `padding:0 ${s(4)};border:0;border-bottom:1px solid rgba(255,242,204,.72);border-radius:0;background:transparent;color:#fff;letter-spacing:.12em;text-shadow:0 1px 3px rgba(0,0,0,.9);`,
    avatar: 'filter:drop-shadow(0 2px 6px rgba(0,0,0,.6));',
    placeholder: 'background:rgba(0,0,0,.5);color:rgba(255,255,255,.72);',
    track: `height:${s(2)};border:0;border-radius:0;background:rgba(255,255,255,.22);`,
    fill: 'border-radius:0;',
});

export const GRADIENT_VEIL_ITEM_FRAME = Object.freeze({
    mention: '#ffe08a',
    ink: '#ffffff',
    card: `background:linear-gradient(90deg,rgba(0,0,0,.72),rgba(0,0,0,.56) 78%,rgba(0,0,0,.32));border:0;border-radius:0;box-shadow:0 6px 18px rgba(0,0,0,.3);text-shadow:0 1px 3px rgba(0,0,0,.9);padding:9px 16px 10px 14px;${NO_BLUR}`,
    before: 'left:0;right:auto;top:auto;bottom:0;width:72%;height:1.5px;border-radius:0;background:linear-gradient(90deg,var(--igs-item-mark),transparent);',
    after: 'left:0;right:24%;top:0;bottom:auto;height:1px;background:linear-gradient(90deg,rgba(255,255,255,.22),transparent);',
    icon: 'background:rgba(255,255,255,.09);border-radius:2px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.32);color:#fff;',
    desc: 'color:rgba(255,255,255,.76);opacity:1;',
});
