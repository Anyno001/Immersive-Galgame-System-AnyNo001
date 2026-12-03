import { buildDialogFrameCss, scalePx } from './dialog-skin-frame.js';
import { DIALOG_FONT_SMILEY, DIALOG_FONT_SOURCE_HAN_SANS } from './dialog-theme-typography.js';

export const DIALOG_SKIN_BLACK_WHITE_MANGA = 'black-white-manga';

// 黑白漫画（纯矢量分格画框）：
// 1. 摒弃拟物撕纸块与厚重 3D 砖块投影，改用利落 1.5px 锐墨外框 + 细内分格线 + 四角折角 + 羽化网点角韵。
// 2. 零毛玻璃 blur、零 PNG 占位图、零左缘竖条；靠高对比素白纸面与极克制外缘排线建立清晰漫画分格层次。
// 3. 姓名牌为斜切几何漫画标题条（得意黑），选项为轻盈斜切悬浮分格条（柔和投影 + 悬停墨黑反转 + ✦ + 细速度线）。
const INK = '#141518';
const INK_SOFT = '#2b2d33';
const GRAPHITE = '#4d515c';
const MUTED = '#767b87';
const PAPER_SOLID = '#fcfaf6';
const PAPER_TINT = '#f3f1ec';

const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// 四角星 ✦（漫画分格主徽记：实心白星、空心描边星、单色遮罩）
const STAR_PATH = 'M12 1.4L14.4 9.6L22.6 12L14.4 14.4L12 22.6L9.6 14.4L1.4 12L9.6 9.6Z';
const STAR_MASK = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${STAR_PATH}" fill="#000"/></svg>`);
const STAR_LIGHT = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${STAR_PATH}" fill="${PAPER_SOLID}"/></svg>`);
const STAR_OUTLINE = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${STAR_PATH}" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linejoin="miter"/></svg>`);

// 锐利分格内折角（内收 5px 贴合细内框）
const cornerBracket = (d) => svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14"><path d="${d}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="square"/></svg>`);
const CORNER_TL = cornerBracket('M.8 14V.8H14');
const CORNER_TR = cornerBracket('M0 .8H13.2V14');
const CORNER_BL = cornerBracket('M.8 0V13.2H14');
const CORNER_BR = cornerBracket('M0 13.2H13.2V0');

// 极外缘水平细排线（严格限定 16px 内并向内淡出，绝不压字）
const edgeHatch = (flip) => {
    const x1 = flip ? '1' : '0';
    const x2 = flip ? '0' : '1';
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="4" viewBox="0 0 16 4"><defs><linearGradient id="g" x1="${x1}" y1="0" x2="${x2}" y2="0"><stop offset="0%" stop-color="${INK}" stop-opacity=".14"/><stop offset="100%" stop-color="${INK}" stop-opacity="0"/></linearGradient></defs><rect x="0" y="0" width="16" height="1" fill="url(#g)"/></svg>`);
};
const HATCH_L = edgeHatch(false);
const HATCH_R = edgeHatch(true);

// 右上角轻羽化网点（叠加于对话框及 HUD 角落，不压正文）
const HALFTONE_TR = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="110" height="46" viewBox="0 0 110 46"><defs><pattern id="p" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1" fill="${INK}" fill-opacity=".16"/></pattern><radialGradient id="m" cx="100%" cy="0%" r="86%"><stop offset="0%" stop-color="#fff"/><stop offset="38%" stop-color="#fff" stop-opacity=".36"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="k"><rect width="110" height="46" fill="url(#m)"/></mask></defs><rect width="110" height="46" fill="url(#p)" mask="url(#k)"/></svg>`);

const overlayScope = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_BLACK_WHITE_MANGA}"]`;
const scope = `#igs-overlay .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_BLACK_WHITE_MANGA}"]`;
const NIGHT_TIMES = ['night', 'midnight', 'late-night'];
const nightOverlay = NIGHT_TIMES.map((t) => `${overlayScope}[data-igs-scene-time="${t}"]`).join(',');

const DIALOG_BG = [
    CORNER_TL,
    CORNER_TR,
    CORNER_BL,
    CORNER_BR,
    HALFTONE_TR,
    HATCH_L,
    HATCH_R,
    'linear-gradient(var(--mg-bg,rgba(252,250,246,.90)),var(--mg-bg,rgba(252,250,246,.90)))',
].join(',');

export const MANGA_DIALOG_STYLE = [
    `${overlayScope}{--mg-bg:rgba(252,250,246,.90);--mg-opt-bg:rgba(252,250,246,.90);--mg-hud-bg:rgba(252,250,246,.90);--mg-shadow:0 14px 32px rgba(14,16,20,.16),0 3px 8px rgba(14,16,20,.08);--mg-opt-shadow:0 10px 24px rgba(14,16,20,.14),0 3px 8px rgba(14,16,20,.06);}`,
    `${nightOverlay}{--mg-bg:rgba(252,250,246,.94);--mg-opt-bg:rgba(252,250,246,.94);--mg-hud-bg:rgba(252,250,246,.94);--mg-shadow:0 18px 38px rgba(0,0,0,.40),0 4px 12px rgba(0,0,0,.20);--mg-opt-shadow:0 12px 28px rgba(0,0,0,.36),0 3px 10px rgba(0,0,0,.18);}`,
    buildDialogFrameCss(DIALOG_SKIN_BLACK_WHITE_MANGA, {
        height: 176,
        text: { top: 26, speakerTop: 34, right: 44, bottom: 18, left: 44 },
        rise: 18,
        autoHeight: true,
        mobilePlate: 1,
        frameCss: `background-color:transparent;background-image:${DIALOG_BG};background-position:left 5px top 5px,right 5px top 5px,left 5px bottom 5px,right 5px bottom 5px,right 5px top 5px,left 6px top 14px,right 6px top 14px,0 0;background-size:14px 14px,14px 14px,14px 14px,14px 14px,110px 46px,16px calc(100% - 28px),16px calc(100% - 28px),100% 100%;background-repeat:no-repeat,no-repeat,no-repeat,no-repeat,no-repeat,repeat-y,repeat-y,no-repeat;border:1.5px solid ${INK};border-radius:2px;box-shadow:var(--mg-shadow);-webkit-backdrop-filter:none;backdrop-filter:none;isolation:isolate;`,
        speakerCss: `left:24px;top:-18px;width:max-content;max-width:calc(100% - 64px);height:33px;line-height:33px;margin:0;padding:0 22px 0 28px;white-space:nowrap;overflow:visible;background:none;border:0;color:${PAPER_SOLID};font-family:${DIALOG_FONT_SMILEY};font-size:17px;font-weight:400;letter-spacing:.11em;text-shadow:none;isolation:isolate;`,
        textCss: 'letter-spacing:.03em;line-height:1.76;text-shadow:none;',
    }),
    // 细内分格线（z-index:0，位于正文下方）
    scalePx(`${scope}::before{content:"";position:absolute;inset:5px;border:1px solid rgba(20,21,24,.26);pointer-events:none;z-index:0;}`),
    // 右下角羽化漫画网点（只点缀边角，向内柔隐不压字）
    scalePx(`${scope}::after{content:"";position:absolute;right:5px;bottom:5px;width:158px;height:74px;background-image:radial-gradient(circle,rgba(20,21,24,.22) 1.05px,transparent 1.15px);background-size:5px 5px;-webkit-mask-image:radial-gradient(ellipse at 100% 100%,#000 0%,rgba(0,0,0,.44) 34%,transparent 72%);mask-image:radial-gradient(ellipse at 100% 100%,#000 0%,rgba(0,0,0,.44) 34%,transparent 72%);pointer-events:none;z-index:0;}`),
    `${scope}>:is(.igs-progress,.igs-divider,.igs-text,.igs-controls,#igs-dialog-bar){position:relative;z-index:1;}`,
    `${scope} .igs-speaker{position:absolute;z-index:2;}`,
    // 斜切几何漫画姓名条底板 + 左侧 ✦ 星标（z-index:-1，压在姓名文字下方）
    scalePx(`${scope} .igs-speaker::before{content:"";position:absolute;inset:0;transform:skewX(-14deg);background:${STAR_LIGHT} left 11px center/9px 9px no-repeat,${INK};border:1.5px solid ${INK};box-shadow:inset 0 0 0 2.5px ${INK},inset 0 0 0 3.5px rgba(252,250,246,.36),0 6px 16px rgba(14,16,20,.22),0 2px 5px rgba(14,16,20,.12);pointer-events:none;z-index:-1;}`),
    // 姓名条右端斜向羽化网点尾韵
    scalePx(`${scope} .igs-speaker::after{content:"";position:absolute;top:2px;bottom:2px;left:calc(100% - 3px);width:32px;transform:skewX(-14deg);background-image:radial-gradient(circle,rgba(20,21,24,.34) 1px,transparent 1.15px);background-size:4.5px 4.5px;-webkit-mask-image:linear-gradient(90deg,#000 0%,rgba(0,0,0,.44) 42%,transparent 100%);mask-image:linear-gradient(90deg,#000 0%,rgba(0,0,0,.44) 42%,transparent 100%);pointer-events:none;z-index:-2;}`),
    // 内心独白与旁白排版轻度分化
    `${scope} .igs-text[data-igs-text-type="thought"]{color:${GRAPHITE};letter-spacing:.06em;}`,
    `${scope} .igs-text[data-igs-text-type="narration"]{color:${INK_SOFT};}`,
    // 工具栏：仅做颜色与悬停微调，不改定位与结构
    `${scope} #igs-dialog-bar .igs-icon-btn{color:rgba(20,21,24,.56);}`,
    `${scope} #igs-dialog-bar .igs-icon-btn:hover{color:${INK};background:rgba(20,21,24,.09);}`,
    // 内嵌输入栏与发送键
    `${scope} .igs-input{font-family:${DIALOG_FONT_SOURCE_HAN_SANS};background:rgba(243,241,236,.92);border:1px solid rgba(20,21,24,.32);border-radius:2px;color:${INK};box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-input::placeholder{color:${MUTED};}`,
    `${scope} .igs-input:focus{border-color:${INK};background:${PAPER_SOLID};}`,
    `${scope} .igs-send-btn{font-family:${DIALOG_FONT_SMILEY};background:${INK};border:1px solid ${INK};border-radius:2px;color:${PAPER_SOLID};letter-spacing:.1em;box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-send-btn:hover{background:${INK_SOFT};}`,
    // 窄屏收紧左右留白与角饰尺寸，最大化正文可用宽
    `@media (max-width:640px){${scalePx(`${scope},${scope}[data-igs-has-speaker="1"]{padding-left:20px;padding-right:20px;}${scope}{background-position:left 4px top 4px,right 4px top 4px,left 4px bottom 4px,right 4px bottom 4px,right 4px top 4px,left 5px top 12px,right 5px top 12px,0 0;background-size:11px 11px,11px 11px,11px 11px,11px 11px,74px 32px,10px calc(100% - 24px),10px calc(100% - 24px),100% 100%;}${scope}::before{inset:4px;}${scope}::after{right:4px;bottom:4px;width:104px;height:52px;}${scope} .igs-speaker{left:12px;top:-15px;height:29px;line-height:29px;padding:0 16px 0 24px;max-width:calc(100% - 40px);font-size:14.5px;}${scope} .igs-speaker::after{width:22px;}`)}}`,
].join('\n');

// 选项条：轻盈斜切漫画悬浮条（柔和投影 + 空心 ✦ 星标），悬停翻转为墨黑底白字 + 实心白 ✦ + 右侧细速度线与微网点。
const choiceScope = `${overlayScope} .igs-option-bubble`;
export const MANGA_CHOICE_STYLE = [
    `${choiceScope}{position:relative;box-sizing:border-box;min-height:44px;padding:9px 26px 9px 38px;border:0;border-radius:0;background:transparent;box-shadow:none;color:${INK};font-weight:500;letter-spacing:.04em;text-align:left;text-shadow:none;isolation:isolate;overflow:visible;-webkit-backdrop-filter:none;backdrop-filter:none;transition:transform .18s cubic-bezier(.22,1,.36,1),color .16s;}`,
    `${choiceScope}::before{content:"";position:absolute;inset:0 4px;transform:skewX(-12deg);background:${STAR_OUTLINE} left 13px center/13px 13px no-repeat,var(--mg-opt-bg,rgba(252,250,246,.90));border:1.5px solid ${INK};box-shadow:inset 0 0 0 3px transparent,inset 0 0 0 4px rgba(20,21,24,.14),var(--mg-opt-shadow,0 10px 24px rgba(14,16,20,.14),0 3px 8px rgba(14,16,20,.06));pointer-events:none;z-index:-1;transition:background .16s,border-color .16s,box-shadow .18s;}`,
    `${choiceScope}::after{content:"";position:absolute;top:3px;bottom:3px;right:8px;width:112px;transform:skewX(-12deg);pointer-events:none;z-index:-1;opacity:0;transition:opacity .16s;background-image:repeating-linear-gradient(0deg,rgba(252,250,246,.22) 0 1px,transparent 1px 4px),radial-gradient(circle,rgba(252,250,246,.20) .95px,transparent 1.1px);background-size:100% 100%,5px 5px;-webkit-mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,.45) 45%,#000 100%);mask-image:linear-gradient(90deg,transparent 0%,rgba(0,0,0,.45) 45%,#000 100%);}`,
    `${choiceScope}:hover,${choiceScope}:focus-visible{color:${PAPER_SOLID};transform:translateY(-2px);}`,
    `${choiceScope}:hover::before,${choiceScope}:focus-visible::before{background:${STAR_LIGHT} left 13px center/13px 13px no-repeat,${INK};border-color:${INK};box-shadow:inset 0 0 0 3px ${INK},inset 0 0 0 4px rgba(252,250,246,.36),0 14px 28px rgba(14,16,20,.26),0 4px 10px rgba(14,16,20,.14);}`,
    `${choiceScope}:hover::after,${choiceScope}:focus-visible::after{opacity:1;}`,
    `${choiceScope}:active{color:${PAPER_SOLID};transform:translateY(0);}`,
    `${choiceScope}:active::before{background:${STAR_LIGHT} left 13px center/13px 13px no-repeat,#23262e;border-color:${INK};box-shadow:inset 0 0 0 2.5px #23262e,inset 0 0 0 3.5px rgba(252,250,246,.62),0 10px 22px rgba(14,16,20,.24),0 3px 8px rgba(14,16,20,.12);}`,
    `${choiceScope}:active::after{opacity:1;}`,
    `@media (max-width:640px){${choiceScope}{min-height:40px;padding:8px 18px 8px 34px;}${choiceScope}::before,${choiceScope}::after{transform:skewX(-9deg);}${choiceScope}::after{width:76px;}}`,
].join('\n');

const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const ring = (color, width) => `drop-shadow(${width}px 0 0 ${color}) drop-shadow(-${width}px 0 0 ${color}) drop-shadow(0 ${width}px 0 ${color}) drop-shadow(0 -${width}px 0 ${color})`;

const MINI_CORNERS = `${CORNER_TL} 4px 4px/9px 9px no-repeat,${CORNER_TR} calc(100% - 4px) 4px/9px 9px no-repeat,${CORNER_BL} 4px calc(100% - 4px)/9px 9px no-repeat,${CORNER_BR} calc(100% - 4px) calc(100% - 4px)/9px 9px no-repeat`;

// 状态栏：0px 尖锐分镜漫格 + 四角锐墨折角 + 右上羽化网点 + 斜切平行四边形墨黑反白情绪签 + 黑白分格刻度进度槽
export const MANGA_HUD_THEME = Object.freeze({
    neutral: GRAPHITE,
    panel: `background:${MINI_CORNERS},${HALFTONE_TR} right top/${s(78)} ${s(42)} no-repeat,var(--mg-hud-bg,rgba(252,250,246,.92));border:1.5px solid ${INK};border-radius:0;box-shadow:0 10px 26px rgba(14,16,20,.16),0 3px 8px rgba(14,16,20,.08);-webkit-backdrop-filter:none;backdrop-filter:none;`,
    toast: `background:${MINI_CORNERS},rgba(252,250,246,.95);border:1.5px solid ${INK};border-radius:0;box-shadow:0 10px 24px rgba(14,16,20,.18);color:${INK};text-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;`,
    ink: INK,
    emotion: `position:relative;padding:${s(1)} ${s(13)} ${s(1)} ${s(21)};border:0;border-radius:0;clip-path:polygon(${s(6)} 0,100% 0,calc(100% - ${s(6)}) 100%,0 100%);background:${INK};color:${PAPER_SOLID};font-family:${DIALOG_FONT_SMILEY};font-weight:400;letter-spacing:.1em;text-shadow:none;`,
    emotionBefore: `content:"";position:absolute;left:${s(9)};top:50%;width:${s(7)};height:${s(7)};margin-top:${s(-3.5)};background:${PAPER_SOLID};-webkit-mask:${STAR_MASK} center/contain no-repeat;mask:${STAR_MASK} center/contain no-repeat;`,
    avatar: `filter:${ring(INK, 1.5)};`,
    badge: `content:"";position:absolute;right:${s(-2)};bottom:${s(-2)};width:${s(10)};height:${s(10)};background:${INK};-webkit-mask:${STAR_MASK} center/contain no-repeat;mask:${STAR_MASK} center/contain no-repeat;`,
    placeholder: `background:${PAPER_TINT};box-shadow:inset 0 0 0 1.5px ${INK};color:${INK};border-radius:0;`,
    placeholderSvg: `fill:none;stroke:${INK};stroke-width:1.4;`,
    track: `height:${s(7)};border:1px solid ${INK};border-radius:0;background:repeating-linear-gradient(90deg,transparent 0 ${s(11)},rgba(20,21,24,.18) ${s(11)} ${s(12)}),${PAPER_TINT};`,
    fill: `background:repeating-linear-gradient(-55deg,rgba(252,250,246,.28) 0 2px,transparent 2px 5px),color-mix(in srgb,var(--igs-hud-fill-color) 62%,${INK}) !important;border-radius:0;`,
    value: `font-family:${DIALOG_FONT_SMILEY};font-weight:400;color:${INK};`,
});

// 物品演出卡：0px 锐墨分镜框 + 四角折角 + 右上 ✦ 动作分色星标 + 右下羽化网点
export const MANGA_ITEM_FRAME = Object.freeze({
    mention: INK,
    ink: INK,
    card: `background:${MINI_CORNERS},var(--mg-hud-bg,rgba(252,250,246,.93));border:1.5px solid ${INK};border-radius:0;box-shadow:0 10px 24px rgba(14,16,20,.14),0 3px 8px rgba(14,16,20,.06);padding:10px 22px 10px 13px;-webkit-backdrop-filter:none;backdrop-filter:none;`,
    before: `left:auto;bottom:auto;right:9px;top:8px;width:10px;height:10px;background:var(--igs-item-mark);-webkit-mask:${STAR_MASK} center/contain no-repeat;mask:${STAR_MASK} center/contain no-repeat;`,
    after: `left:auto;top:auto;right:4px;bottom:4px;width:78px;height:44px;background-image:radial-gradient(circle,rgba(20,21,24,.18) 1px,transparent 1.1px);background-size:5px 5px;-webkit-mask-image:radial-gradient(ellipse at 100% 100%,#000 0%,rgba(0,0,0,.35) 36%,transparent 72%);mask-image:radial-gradient(ellipse at 100% 100%,#000 0%,rgba(0,0,0,.35) 36%,transparent 72%);`,
    icon: `background:${PAPER_TINT};border-radius:0;box-shadow:inset 0 0 0 1.5px ${INK};color:${INK};`,
    name: 'font-weight:600;letter-spacing:.02em;',
    desc: `color:${MUTED};opacity:1;`,
});
