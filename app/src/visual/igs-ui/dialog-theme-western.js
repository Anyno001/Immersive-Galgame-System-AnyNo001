import { buildDialogFrameCss, scalePx } from './dialog-skin-frame.js';
import { DIALOG_FONT_CINZEL, DIALOG_FONT_CORMORANT, DIALOG_FONT_SERIF } from './dialog-theme-typography.js';

export const DIALOG_SKIN_WESTERN_CLASSIC = 'western-classic';

// 西欧古典（冷深曜石青黑 × 极细古香槟金发丝油画画框）：
// 1. 彻底洗净旧版发泥脏橄榄灰与厚重粗金浮雕，改用冷深森林曜石/炭翡翠半透底 rgba(13,20,18,.84)（夜间 .88）。
// 2. 零毛玻璃 blur、零 PNG 占位图、零左缘竖条；靠 1px 古香槟金发丝双框与四角精雕内联 SVG 卷草确立古典画框气质。
// 3. 姓名牌为纤薄对称菱角金丝标牌，选项为修长细金丝暗纱悬浮条（柔和投影 + 两端极细菱形收口 + 悬停香槟金微晕）。
const GOLD = '#d9bc82';
const GOLD_BRIGHT = '#ebd7a9';
const GOLD_SOFT = '#cbb88e';
const IVORY = '#f0e6d2';
const IVORY_BRIGHT = '#fbf7ee';
const PEARL_MUTED = '#a39f92';
const OBSIDIAN_SOLID = 'rgba(11,18,16,.94)';

const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// 四角精雕古香槟金发丝卷草角花（纯内联矢量 SVG）
const cornerFiligree = (transform = '') => svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 36 36" fill="none">'
    + `<g${transform ? ` transform="${transform}"` : ''} stroke="${GOLD}" stroke-opacity=".86">`
    + '<path d="M1.5 28V6.5C1.5 3.7 3.7 1.5 6.5 1.5H28" stroke-width="1.15"/>'
    + '<path d="M5.5 22C5.5 13 9 7.5 16.5 6C19.2 5.4 20.6 7.4 19.2 9.2C17.8 10.8 15.1 10.1 15 8.2" stroke-width="1" stroke-linecap="round"/>'
    + '<path d="M22 5.5C13 5.5 7.5 9 6 16.5C5.4 19.2 7.4 20.6 9.2 19.2C10.8 17.8 10.1 15.1 8.2 15" stroke-width="1" stroke-linecap="round"/>'
    + '<path d="M4.2 4.2L9.5 9.5" stroke-width=".9" stroke-opacity=".72"/>'
    + `<circle cx="11.2" cy="11.2" r="1.2" fill="${GOLD}" fill-opacity=".86" stroke="none"/>`
    + '</g></svg>'
);
const FILIGREE_TL = cornerFiligree();
const FILIGREE_TR = cornerFiligree('translate(36 0) scale(-1 1)');
const FILIGREE_BL = cornerFiligree('translate(0 36) scale(1 -1)');
const FILIGREE_BR = cornerFiligree('translate(36 36) scale(-1 -1)');

// 底部中轴微雕菱花结
const BOTTOM_FLEURON = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="46" height="9" viewBox="0 0 46 9" fill="none" stroke="${GOLD}" stroke-width="1"><line x1="1" y1="4.5" x2="17" y2="4.5" stroke-opacity=".55"/><path d="M23 1L27 4.5L23 8L19 4.5Z" stroke-opacity=".82"/><line x1="29" y1="4.5" x2="45" y2="4.5" stroke-opacity=".55"/></svg>`);

// 姓名牌内侧对称空心小菱形与通用菱形遮罩
const DIAMOND_OUTLINE = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 12 12" fill="none" stroke="${GOLD}" stroke-width="1.15"><path d="M6 1.5L10.5 6L6 10.5L1.5 6Z"/></svg>`);
const DIAMOND_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M8 1L15 8L8 15L1 8Z" fill="#000"/></svg>');

// 选项条两端极细菱形收口（常态 / 悬停 / 激活）
const choiceFinial = (color, filled, flip) => svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="${color}" stroke-width="1.1">`
    + `<g${flip ? ' transform="translate(18 0) scale(-1 1)"' : ''}>`
    + `<path d="M6 2L10 6L6 10L2 6Z"${filled ? ` fill="${color}"` : ''}/>`
    + '<line x1="10" y1="6" x2="17" y2="6" stroke-opacity=".65"/>'
    + '</g></svg>'
);
const FINIAL_L = choiceFinial('rgba(217,188,130,.66)', false, false);
const FINIAL_R = choiceFinial('rgba(217,188,130,.66)', false, true);
const FINIAL_L_HI = choiceFinial(GOLD_BRIGHT, false, false);
const FINIAL_R_HI = choiceFinial(GOLD_BRIGHT, false, true);
const FINIAL_L_SOLID = choiceFinial(GOLD_BRIGHT, true, false);
const FINIAL_R_SOLID = choiceFinial(GOLD_BRIGHT, true, true);

// 物品卡四角纤细古金弧角
const miniCorner = (transform = '') => svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 16 16" fill="none">'
    + `<g${transform ? ` transform="${transform}"` : ''} stroke="${GOLD}" stroke-opacity=".62">`
    + '<path d="M1 12V3.5C1 2.1 2.1 1 3.5 1H12" stroke-width="1"/>'
    + '<path d="M3.5 9C3.5 5.4 5.4 3.5 9 3.5" stroke-width=".85" stroke-linecap="round"/>'
    + '</g></svg>'
);
const MINI_TL = miniCorner();
const MINI_TR = miniCorner('translate(16 0) scale(-1 1)');
const MINI_BL = miniCorner('translate(0 16) scale(1 -1)');
const MINI_BR = miniCorner('translate(16 16) scale(-1 -1)');

const overlayScope = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_WESTERN_CLASSIC}"]`;
const scope = `#igs-overlay .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_WESTERN_CLASSIC}"]`;
const NIGHT_TIMES = ['night', 'midnight', 'late-night'];
const nightOverlay = NIGHT_TIMES.map((t) => `${overlayScope}[data-igs-scene-time="${t}"]`).join(',');

const DIALOG_BG = [
    FILIGREE_TL,
    FILIGREE_TR,
    FILIGREE_BL,
    FILIGREE_BR,
    BOTTOM_FLEURON,
    'linear-gradient(90deg,transparent 14%,rgba(235,215,169,.62) 50%,transparent 86%)',
    'linear-gradient(var(--wc-bg,rgba(13,20,18,.84)),var(--wc-bg,rgba(13,20,18,.84)))',
].join(',');

export const WESTERN_DIALOG_STYLE = [
    `${overlayScope}{--wc-bg:rgba(13,20,18,.84);--wc-opt-bg:rgba(13,20,18,.84);--wc-hud-bg:rgba(13,20,18,.84);--wc-border:rgba(217,188,130,.56);}`,
    `${nightOverlay}{--wc-bg:rgba(10,16,15,.88);--wc-opt-bg:rgba(10,16,15,.89);--wc-hud-bg:rgba(10,16,15,.88);--wc-border:rgba(217,188,130,.64);}`,
    buildDialogFrameCss(DIALOG_SKIN_WESTERN_CLASSIC, {
        height: 180,
        text: { top: 28, speakerTop: 36, right: 50, bottom: 20, left: 50 },
        rise: 16,
        autoHeight: true,
        mobilePlate: 1,
        frameCss: `background-color:transparent;background-image:${DIALOG_BG};background-position:left 6px top 6px,right 6px top 6px,left 6px bottom 6px,right 6px bottom 6px,center bottom 3px,left top,0 0;background-size:30px 30px,30px 30px,30px 30px,30px 30px,46px 9px,100% 1px,100% 100%;background-repeat:no-repeat;border:1px solid var(--wc-border,rgba(217,188,130,.56));border-radius:3px;box-shadow:0 18px 42px rgba(2,6,5,.44),0 4px 12px rgba(2,6,5,.24);-webkit-backdrop-filter:none;backdrop-filter:none;isolation:isolate;`,
        speakerCss: `left:34px;top:-16px;width:max-content;max-width:calc(100% - 68px);height:30px;line-height:30px;margin:0;padding:0 28px;white-space:nowrap;overflow:visible;background:${DIAMOND_OUTLINE} left 11px center/8px 8px no-repeat,${DIAMOND_OUTLINE} right 11px center/8px 8px no-repeat,${OBSIDIAN_SOLID};border:1px solid rgba(217,188,130,.72);border-radius:2px;box-shadow:inset 0 0 0 2.5px transparent,inset 0 0 0 3.2px rgba(217,188,130,.22),0 8px 20px rgba(2,6,5,.38);color:${GOLD_BRIGHT};font-family:${DIALOG_FONT_CINZEL};font-size:14.5px;font-weight:400;letter-spacing:.14em;text-indent:.14em;text-shadow:none;`,
        textCss: 'letter-spacing:.035em;line-height:1.8;text-shadow:0 1px 2px rgba(2,6,5,.72);',
    }),
    // 极细古香槟金发丝内框
    scalePx(`${scope}::before{content:"";position:absolute;inset:6px;border:1px solid rgba(217,188,130,.24);border-radius:1px;pointer-events:none;z-index:0;}`),
    `${scope}>:is(.igs-progress,.igs-divider,.igs-text,.igs-controls,#igs-dialog-bar){position:relative;z-index:1;}`,
    `${scope} .igs-speaker{position:absolute;z-index:2;}`,
    // 姓名牌左右对称微凸菱角金丝端点
    scalePx(`${scope} .igs-speaker::before,${scope} .igs-speaker::after{content:"";position:absolute;top:50%;width:7px;height:7px;background:${OBSIDIAN_SOLID};border:1px solid rgba(217,188,130,.76);transform:translateY(-50%) rotate(45deg);pointer-events:none;}`),
    scalePx(`${scope} .igs-speaker::before{left:-4px;border-top-color:transparent;border-right-color:transparent;}`),
    scalePx(`${scope} .igs-speaker::after{right:-4px;border-bottom-color:transparent;border-left-color:transparent;}`),
    // 内心独白（斜体微暖香槟金灰）与旁白
    `${scope} .igs-text[data-igs-text-type="thought"]{font-family:${DIALOG_FONT_CORMORANT};font-style:italic;color:${GOLD_SOFT};letter-spacing:.05em;}`,
    `${scope} .igs-text[data-igs-text-type="narration"]{color:#e6dfd0;}`,
    // 工具栏：仅做颜色与悬停微调，不改定位与结构
    `${scope} #igs-dialog-bar .igs-icon-btn{color:rgba(217,188,130,.68);}`,
    `${scope} #igs-dialog-bar .igs-icon-btn:hover{color:${GOLD_BRIGHT};background:rgba(217,188,130,.12);}`,
    // 内嵌输入栏与发送键
    `${scope} .igs-input{font-family:${DIALOG_FONT_SERIF};background:rgba(10,16,15,.82);border:1px solid rgba(217,188,130,.36);border-radius:2px;color:${IVORY_BRIGHT};box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-input::placeholder{color:${PEARL_MUTED};}`,
    `${scope} .igs-input:focus{border-color:rgba(235,215,169,.76);background:rgba(13,22,19,.92);}`,
    `${scope} .igs-send-btn{font-family:${DIALOG_FONT_CINZEL};background:rgba(217,188,130,.18);border:1px solid rgba(217,188,130,.62);border-radius:2px;color:${GOLD_BRIGHT};letter-spacing:.12em;box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-send-btn:hover{background:rgba(217,188,130,.28);color:${IVORY_BRIGHT};border-color:${GOLD_BRIGHT};}`,
    // 窄屏收紧左右留白与角花尺寸
    `@media (max-width:640px){${scalePx(`${scope},${scope}[data-igs-has-speaker="1"]{padding-left:24px;padding-right:24px;}${scope}{background-position:left 5px top 5px,right 5px top 5px,left 5px bottom 5px,right 5px bottom 5px,center bottom 2px,left top,0 0;background-size:22px 22px,22px 22px,22px 22px,22px 22px,38px 8px,100% 1px,100% 100%;}${scope}::before{inset:5px;}${scope} .igs-speaker{left:18px;top:-14px;height:26px;line-height:26px;padding:0 22px;max-width:calc(100% - 36px);font-size:13px;}`)}}`,
].join('\n');

// 选项条：修长细金丝暗纱悬浮条 + 两端极细菱形收口 + 柔和投影 + 悬停香槟金微晕（零毛玻璃）
const choiceScope = `${overlayScope} .igs-option-bubble`;
export const WESTERN_CHOICE_STYLE = [
    `${choiceScope}{position:relative;box-sizing:border-box;min-height:44px;padding:10px 42px;border:1px solid rgba(217,188,130,.48);border-radius:2px;background:${FINIAL_L} left 14px center/18px 12px no-repeat,${FINIAL_R} right 14px center/18px 12px no-repeat,var(--wc-opt-bg,rgba(13,20,18,.84));box-shadow:0 10px 24px rgba(2,6,5,.36),0 3px 8px rgba(2,6,5,.20);color:${IVORY};text-align:center;letter-spacing:.05em;text-shadow:0 1px 2px rgba(2,6,5,.65);-webkit-backdrop-filter:none;backdrop-filter:none;transition:transform .2s cubic-bezier(.22,1,.36,1),border-color .2s,background .2s,color .2s,box-shadow .2s;}`,
    `${choiceScope}::before{content:"";position:absolute;inset:3px;border:1px solid rgba(217,188,130,.17);pointer-events:none;transition:border-color .2s;}`,
    `${choiceScope}::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(217,188,130,.04) 0%,rgba(217,188,130,.18) 50%,rgba(217,188,130,.04) 100%);opacity:0;pointer-events:none;transition:opacity .2s;}`,
    `${choiceScope}:hover,${choiceScope}:focus-visible{color:${IVORY_BRIGHT};border-color:rgba(235,215,169,.88);background:${FINIAL_L_HI} left 14px center/18px 12px no-repeat,${FINIAL_R_HI} right 14px center/18px 12px no-repeat,rgba(18,29,25,.90);transform:translateY(-2px);box-shadow:0 14px 30px rgba(2,6,5,.44),0 0 18px rgba(217,188,130,.16);}`,
    `${choiceScope}:hover::before,${choiceScope}:focus-visible::before{border-color:rgba(235,215,169,.48);}`,
    `${choiceScope}:hover::after,${choiceScope}:focus-visible::after{opacity:1;}`,
    `${choiceScope}:active{color:${IVORY_BRIGHT};border-color:${GOLD_BRIGHT};background:${FINIAL_L_SOLID} left 14px center/18px 12px no-repeat,${FINIAL_R_SOLID} right 14px center/18px 12px no-repeat,linear-gradient(90deg,rgba(16,32,28,.92) 0%,rgba(28,52,45,.94) 50%,rgba(16,32,28,.92) 100%);transform:translateY(0);box-shadow:0 10px 24px rgba(2,6,5,.40),0 0 18px rgba(217,188,130,.22);}`,
    `${choiceScope}:active::before{border-color:rgba(235,215,169,.62);}`,
    `@media (max-width:640px){${choiceScope}{min-height:40px;padding:8px 34px;background-position:left 10px center,right 10px center,0 0;background-size:14px 10px,14px 10px,100% 100%;}}`,
].join('\n');

const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const ring = (color, width) => `drop-shadow(${width}px 0 0 ${color}) drop-shadow(-${width}px 0 0 ${color}) drop-shadow(0 ${width}px 0 ${color}) drop-shadow(0 -${width}px 0 ${color})`;

const WC_MINI_CORNERS = `${MINI_TL} 3px 3px/10px 10px no-repeat,${MINI_TR} calc(100% - 3px) 3px/10px 10px no-repeat,${MINI_BL} 3px calc(100% - 3px)/10px 10px no-repeat,${MINI_BR} calc(100% - 3px) calc(100% - 3px)/10px 10px no-repeat`;
const WC_DUAL_RAILS = 'linear-gradient(90deg,transparent,rgba(217,188,130,.72) 14%,rgba(217,188,130,.72) 86%,transparent) 0 0/100% 1px no-repeat,linear-gradient(90deg,transparent,rgba(217,188,130,.28) 20%,rgba(217,188,130,.28) 80%,transparent) 0 3px/100% 1px no-repeat,linear-gradient(90deg,transparent,rgba(217,188,130,.64) 14%,rgba(217,188,130,.64) 86%,transparent) 0 100%/100% 1px no-repeat,linear-gradient(90deg,transparent,rgba(217,188,130,.24) 20%,rgba(217,188,130,.24) 80%,transparent) 0 calc(100% - 3px)/100% 1px no-repeat';

// 状态栏：冷深曜石青黑无厚框通透底 + 上下极细古香槟金双轨 + 四角发丝卷草角花 + 细金线菱形镂空铭牌情绪签 + 极细古金发丝进度线
export const WESTERN_HUD_THEME = Object.freeze({
    neutral: PEARL_MUTED,
    panel: `background:${WC_MINI_CORNERS},${WC_DUAL_RAILS},var(--wc-hud-bg,rgba(13,20,18,.86));border:0;border-radius:${s(2)};box-shadow:0 12px 28px rgba(2,6,5,.42),0 3px 8px rgba(2,6,5,.22);-webkit-backdrop-filter:none;backdrop-filter:none;`,
    toast: `background:${WC_MINI_CORNERS},${WC_DUAL_RAILS},${OBSIDIAN_SOLID};border:0;border-radius:${s(2)};box-shadow:0 12px 28px rgba(2,6,5,.44);color:${GOLD_BRIGHT};text-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;`,
    ink: IVORY,
    emotion: `padding:${s(1)} ${s(16)};border:0;border-top:1px solid rgba(217,188,130,.54);border-bottom:1px solid rgba(217,188,130,.54);border-radius:0;background:linear-gradient(90deg,transparent,rgba(217,188,130,.12) 24%,rgba(217,188,130,.12) 76%,transparent);color:${GOLD_BRIGHT};font-family:${DIALOG_FONT_CINZEL};font-weight:400;letter-spacing:.12em;text-shadow:none;position:relative;`,
    emotionBefore: `content:"";position:absolute;left:${s(4)};top:50%;width:${s(5)};height:${s(5)};margin-top:${s(-2.5)};border:1px solid ${GOLD_BRIGHT};background:rgba(13,20,18,.9);transform:rotate(45deg);`,
    emotionAfter: `content:"";position:absolute;right:${s(4)};top:50%;width:${s(5)};height:${s(5)};margin-top:${s(-2.5)};border:1px solid ${GOLD_BRIGHT};background:rgba(13,20,18,.9);transform:rotate(45deg);`,
    avatar: `filter:${ring('rgba(217,188,130,.72)', 1)} drop-shadow(0 2px 6px rgba(2,6,5,.45));`,
    badge: `content:"";position:absolute;right:${s(-2)};bottom:${s(-2)};width:${s(8)};height:${s(8)};background:${GOLD_BRIGHT};-webkit-mask:${DIAMOND_MASK} center/contain no-repeat;mask:${DIAMOND_MASK} center/contain no-repeat;`,
    placeholder: `background:rgba(217,188,130,.06);box-shadow:inset 0 0 0 1px rgba(217,188,130,.48);color:${GOLD};`,
    placeholderSvg: `fill:none;stroke:${GOLD};stroke-width:1.2;`,
    track: `height:${s(2.5)};border:0;border-radius:0;background:rgba(217,188,130,.20);overflow:visible;`,
    fill: `background:linear-gradient(90deg,color-mix(in srgb,var(--igs-hud-fill-color) 66%,#b8985c),${GOLD_BRIGHT}) !important;border-radius:0;box-shadow:0 0 6px rgba(217,188,130,.28);`,
    value: `font-family:${DIALOG_FONT_CINZEL};font-weight:400;color:${GOLD_BRIGHT};`,
});

// 物品演出卡：冷深曜石青黑 + 上下极细古金双轨 + 四角细金卷草 + 右上小菱形动作标
export const WESTERN_ITEM_FRAME = Object.freeze({
    mention: GOLD_BRIGHT,
    ink: IVORY,
    card: `background:${WC_DUAL_RAILS},var(--wc-hud-bg,rgba(13,20,18,.88));border:0;border-radius:2px;box-shadow:0 12px 28px rgba(2,6,5,.42),0 3px 8px rgba(2,6,5,.22);padding:10px 22px 10px 13px;-webkit-backdrop-filter:none;backdrop-filter:none;`,
    before: `left:auto;bottom:auto;right:9px;top:9px;width:8px;height:8px;background:var(--igs-item-mark);-webkit-mask:${DIAMOND_MASK} center/contain no-repeat;mask:${DIAMOND_MASK} center/contain no-repeat;`,
    after: `inset:4px;background:${MINI_TL} left top/12px 12px no-repeat,${MINI_TR} right top/12px 12px no-repeat,${MINI_BL} left bottom/12px 12px no-repeat,${MINI_BR} right bottom/12px 12px no-repeat;`,
    icon: `background:rgba(217,188,130,.06);border-radius:2px;box-shadow:inset 0 0 0 1px rgba(217,188,130,.50);color:${GOLD};`,
    name: `color:${IVORY_BRIGHT};letter-spacing:.03em;`,
    desc: `color:${PEARL_MUTED};opacity:1;`,
});
