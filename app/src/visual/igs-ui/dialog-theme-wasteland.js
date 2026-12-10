import { buildDialogFrameCss, scalePx } from './dialog-skin-frame.js';

export const DIALOG_SKIN_WASTELAND_RUST = 'wasteland-rust';

// 废土锈铁：克制的暗炭钢工业制图画框。去噪点脏泥与厚重塑料感，保留深冷炭钢半透底、
// 极克制角落铁锈微晕、四角工业制图折角、右上微刻度准星、切角战术姓名牌与右下警示斜纹（零毛玻璃）。
const RUST = '162,78,34';
const SOOT = '#151413';
const STEEL_LINE = 'rgba(214,198,166,.26)';
const TAPE = '#d6c6a0';
const INK = '#ece3cf';
export const WASTELAND_HAZARD = '#e3ae2f';
export const wastelandRust = (alpha) => `rgba(${RUST},${alpha})`;
const rust = wastelandRust;
export const WASTELAND_STEEL = 'linear-gradient(180deg,rgba(31,30,29,.86),rgba(26,25,24,.88) 58%,rgba(20,19,18,.91))';
export const wastelandStripes = (size) => `repeating-linear-gradient(-45deg,${WASTELAND_HAZARD} 0 ${size}px,${SOOT} ${size}px ${size * 2}px)`;
const overlayScope = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_WASTELAND_RUST}"]`;
const scope = `#igs-overlay .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_WASTELAND_RUST}"]`;

const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
// 警示三角：感叹号镂空（evenodd），单色遮罩下也认得出。
export const WASTELAND_HAZARD_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M12 2.6L22.6 20.8H1.4ZM11 8.6H13L12.7 14.8H11.3ZM12 16.2A1.3 1.3 0 1 0 12 18.8A1.3 1.3 0 1 0 12 16.2Z"/></svg>');
// 扁平化极简建筑扣点（兼容外部导入，去 3D 球面拟物感）
export const wastelandRivet = (x, y) => `radial-gradient(circle at ${x} ${y},rgba(214,198,164,.48) 0 1.3px,rgba(21,20,19,.7) 1.7px,transparent 2.4px)`;

// 四角工业制图折角与微刻度纹饰（纯矢量化扁平线稿，无拟物倒角）
const CORNER_TL = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="52" height="34" viewBox="0 0 52 34" fill="none"><path d="M.75 20V.75H26" stroke="#ded0b4" stroke-opacity=".62" stroke-width="1.2"/><path d="M4.5 13V4.5H15" stroke="#e3ae2f" stroke-opacity=".75" stroke-width="1"/><path d="M8.5 23V29M5.5 26H11.5" stroke="#ded0b4" stroke-opacity=".42" stroke-width="1"/></svg>');
const CORNER_TR = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="144" height="32" viewBox="0 0 144 32" fill="none"><path d="M118 .75H143.25V20" stroke="#ded0b4" stroke-opacity=".62" stroke-width="1.2"/><path d="M129 4.5H139.5V13" stroke="#e3ae2f" stroke-opacity=".78" stroke-width="1"/><path d="M4 9.5H88M18 7.5V11.5M34 8V11M50 7.5V11.5M66 8V11M82 7.5V11.5" stroke="#ded0b4" stroke-opacity=".3" stroke-width="1"/><path d="M95 13L100 6H103L98 13Z" fill="#e3ae2f" fill-opacity=".82"/><path d="M102 13L107 6H110L105 13Z" fill="#c86332" fill-opacity=".78"/><path d="M109 13L114 6H116.5L111.5 13Z" fill="#ded0b4" fill-opacity=".45"/><path d="M123 6.2L126.5 9.5L123 12.8L119.5 9.5Z" stroke="#e3ae2f" stroke-opacity=".82" stroke-width="1"/><circle cx="123" cy="9.5" r="1.1" fill="#e3ae2f" fill-opacity=".9"/></svg>');
const CORNER_BL = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="28" viewBox="0 0 96 28" fill="none"><path d="M.75 8V27.25H26" stroke="#ded0b4" stroke-opacity=".62" stroke-width="1.2"/><path d="M4.5 15V23.5H16" stroke="#c86332" stroke-opacity=".78" stroke-width="1"/><rect x="20.5" y="21.5" width="3.5" height="3.5" stroke="#ded0b4" stroke-opacity=".55" stroke-width="1"/><path d="M29 23.25H88M44 21.5V25M60 22V24.5M76 21.5V25" stroke="#ded0b4" stroke-opacity=".28" stroke-width="1"/></svg>');
const CORNER_BR = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="52" height="30" viewBox="0 0 52 30" fill="none"><path d="M26 29.25H51.25V10" stroke="#ded0b4" stroke-opacity=".62" stroke-width="1.2"/><path d="M36 25.5H47.5V17" stroke="#e3ae2f" stroke-opacity=".82" stroke-width="1"/><path d="M41.5 6V12M38.5 9H44.5" stroke="#ded0b4" stroke-opacity=".44" stroke-width="1"/></svg>');

// 切角姓名牌斜角边线与左右徽标（斜边随 clip-path 精确贴合，不发虚不被截断）
const PLATE_CHAMFER_TR = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M.4 .75L12.25 12.6" stroke="#e3ae2f" stroke-width="1.4"/><path d="M.4 4.2L8.8 12.6" stroke="#e3ae2f" stroke-opacity=".34" stroke-width="1"/></svg>');
const PLATE_CHAMFER_BL = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="M.75 .4L10.6 10.25" stroke="#ded0b4" stroke-opacity=".58" stroke-width="1.2"/></svg>');
const PLATE_EMBLEM_L = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="18" height="14" viewBox="0 0 18 14" fill="none"><path d="M1 11.5L5.2 2.5H8L3.8 11.5Z" fill="#e3ae2f"/><path d="M6.8 11.5L11 2.5H13.4L9.2 11.5Z" fill="#c86332"/><path d="M14.5 4.2L17.2 7L14.5 9.8L11.8 7Z" stroke="#ded0b4" stroke-opacity=".75" stroke-width="1"/></svg>');
const PLATE_TAIL_R = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="12" height="14" viewBox="0 0 12 14" fill="none"><path d="M2 11L6.2 3M6.6 11L9.6 5.4" stroke="#ded0b4" stroke-opacity=".46" stroke-width="1.1"/><rect x="8.8" y="2.4" width="2" height="2" fill="#e3ae2f" fill-opacity=".85"/></svg>');

// 选项切角微饰与常态左/右制图标记
const CHOICE_CHAMFER_TL = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M.6 8.4L8.4 .6" stroke="#ded0b4" stroke-opacity=".55" stroke-width="1.1"/></svg>');
const CHOICE_CHAMFER_BR = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M.6 8.4L8.4 .6" stroke="#e3ae2f" stroke-opacity=".68" stroke-width="1.1"/></svg>');
const CHOICE_MARK_L = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M5 1.2L8.8 5L5 8.8L1.2 5Z" stroke="#ded0b4" stroke-opacity=".58" stroke-width="1"/><circle cx="5" cy="5" r="1.2" fill="#e3ae2f" fill-opacity=".72"/></svg>');
const CHOICE_MARK_R = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="18" height="10" viewBox="0 0 18 10" fill="none"><path d="M1 8.5L4.5 1.5M6.5 8.5L10 1.5" stroke="#ded0b4" stroke-opacity=".3" stroke-width="1"/><path d="M13 1H17V9H13" stroke="#ded0b4" stroke-opacity=".36" stroke-width="1"/></svg>');

// 紧凑型四角工业折角（供 HUD 状态栏与物品卡片共用）
const MINI_CORNER_TL = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M.75 9.25V.75H9.25" stroke="#ded0b4" stroke-opacity=".62" stroke-width="1.1"/><rect x="3" y="3" width="1.6" height="1.6" fill="#e3ae2f" fill-opacity=".75"/></svg>');
const MINI_CORNER_TR = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M.75 .75H9.25V9.25" stroke="#e3ae2f" stroke-opacity=".68" stroke-width="1.1"/></svg>');
const MINI_CORNER_BL = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M.75 .75V9.25H9.25" stroke="#c86332" stroke-opacity=".72" stroke-width="1.1"/></svg>');
const MINI_CORNER_BR = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M.75 9.25H9.25V.75" stroke="#ded0b4" stroke-opacity=".62" stroke-width="1.1"/></svg>');
export const WASTELAND_MINI_CORNERS = `${MINI_CORNER_TL} 3px 3px/8px 8px no-repeat,${MINI_CORNER_TR} calc(100% - 3px) 3px/8px 8px no-repeat,${MINI_CORNER_BL} 3px calc(100% - 3px)/8px 8px no-repeat,${MINI_CORNER_BR} calc(100% - 3px) calc(100% - 3px)/8px 8px no-repeat`;

const BLOTCHES = [
    `radial-gradient(ellipse 26% 58% at 100% 100%,${rust('.24')},${rust('.08')} 48%,transparent 74%)`,
    `radial-gradient(ellipse 18% 44% at 0% 0%,${rust('.18')},transparent 72%)`,
].join(',');

const FRAME_BG = [
    `${CORNER_TL} 7px 7px/52px 34px no-repeat`,
    `${CORNER_TR} calc(100% - 7px) 7px/144px 32px no-repeat`,
    `${CORNER_BL} 7px calc(100% - 7px)/96px 28px no-repeat`,
    `${CORNER_BR} calc(100% - 7px) calc(100% - 7px)/52px 30px no-repeat`,
    BLOTCHES,
    WASTELAND_STEEL,
].join(',');

const PLATE_CHAMFER = 'polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,10px 100%,0 calc(100% - 10px))';
const PLATE_BG = [
    `${PLATE_CHAMFER_TR} 100% 0/13px 13px no-repeat`,
    `${PLATE_CHAMFER_BL} 0 100%/11px 11px no-repeat`,
    `linear-gradient(90deg,${WASTELAND_HAZARD} 0 38%,rgba(222,208,180,.62) 62%,${WASTELAND_HAZARD} 100%) 0 0/calc(100% - 12px) 1.5px no-repeat`,
    `linear-gradient(90deg,rgba(222,208,180,.55),rgba(178,86,38,.78) 68%,rgba(222,208,180,.46)) 10px 100%/calc(100% - 10px) 1px no-repeat`,
    `linear-gradient(180deg,${WASTELAND_HAZARD},rgba(222,208,180,.48)) 0 0/1px calc(100% - 10px) no-repeat`,
    `linear-gradient(180deg,${WASTELAND_HAZARD},rgba(222,208,180,.44)) 100% 12px/1px calc(100% - 12px) no-repeat`,
    `radial-gradient(ellipse 66% 120% at 100% 100%,${rust('.28')},transparent 72%)`,
    'linear-gradient(180deg,rgba(36,34,32,.96),rgba(21,20,19,.97))',
].join(',');

export const WASTELAND_DIALOG_STYLE = [
    buildDialogFrameCss(DIALOG_SKIN_WASTELAND_RUST, {
        height: 186,
        text: { top: 28, speakerTop: 36, right: 46, bottom: 28, left: 46 },
        rise: 18,
        frameCss: `background:${FRAME_BG};border:1px solid ${STEEL_LINE};border-radius:2px;box-shadow:inset 0 1px 0 rgba(236,227,207,.08),0 8px 24px rgba(0,0,0,.42);-webkit-backdrop-filter:none;backdrop-filter:none;`,
        speakerCss: `left:34px;top:-18px;width:max-content;min-width:132px;max-width:calc(100% - 180px);height:34px;line-height:34px;margin:0;padding:0 32px 0 38px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;clip-path:${PLATE_CHAMFER};background:${PLATE_BG};border:0;border-radius:0;box-shadow:none;filter:drop-shadow(0 5px 12px rgba(0,0,0,.48));font-size:18px;font-weight:700;letter-spacing:.2em;text-shadow:0 1px 2px rgba(0,0,0,.78);`,
        textCss: 'letter-spacing:.05em;line-height:1.82;text-shadow:0 1px 2px rgba(0,0,0,.75);',
    }),
    // 姓名牌左右战术徽标（斜纹+准星菱形；右侧微斜刻线与琥珀小方点）
    scalePx(`${scope} .igs-speaker::before{content:"";position:absolute;left:12px;top:50%;width:18px;height:14px;margin-top:-7px;background:${PLATE_EMBLEM_L} center/contain no-repeat;pointer-events:none;}`),
    scalePx(`${scope} .igs-speaker::after{content:"";position:absolute;right:12px;top:50%;width:12px;height:14px;margin-top:-7px;background:${PLATE_TAIL_R} center/contain no-repeat;pointer-events:none;}`),
    // 纤细建筑内框；右下嵌入式黄黑警示斜纹，左端渐隐。
    scalePx(`${scope}::before{content:"";position:absolute;inset:7px;border:1px solid rgba(214,196,162,.14);border-radius:1px;pointer-events:none;}`),
    scalePx(`${scope}::after{content:"";position:absolute;right:28px;bottom:11px;width:28%;height:5px;background:${wastelandStripes(6)};box-shadow:0 -1px 0 rgba(214,196,162,.18);-webkit-mask:linear-gradient(90deg,transparent,#000 34%);mask:linear-gradient(90deg,transparent,#000 34%);opacity:.78;pointer-events:none;}`),
    `${scope} #igs-dialog-bar .igs-icon-btn{color:rgba(236,227,207,.68);}`,
    `${scope} #igs-dialog-bar .igs-icon-btn:hover{color:${WASTELAND_HAZARD};background:rgba(227,174,47,.1);}`,
    `@media (max-width:640px){${scalePx(`${scope},${scope}[data-igs-has-speaker="1"]{padding-left:26px;padding-right:24px;}${scope} .igs-speaker{left:18px;max-width:calc(100% - 36px);}`)}}`,
].join('\n');

// 选项：暗炭钢锐利切角牌 + 轻盈悬浮阴影；常态带斜角微线与制图菱形标记，悬停亮起警示三角与克制锈色微晕，零毛玻璃。
const choiceScope = `${overlayScope} .igs-option-bubble`;
const CHAMFER = 'polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)';
const CHOICE_BG = [
    `${CHOICE_CHAMFER_TL} 0 0/9px 9px no-repeat`,
    `${CHOICE_CHAMFER_BR} 100% 100%/9px 9px no-repeat`,
    `${CHOICE_MARK_L} 18px 50%/10px 10px no-repeat`,
    `${CHOICE_MARK_R} calc(100% - 14px) 50%/18px 10px no-repeat`,
    WASTELAND_STEEL,
].join(',');
const CHOICE_HOVER_BG = [
    `${CHOICE_CHAMFER_TL} 0 0/9px 9px no-repeat`,
    `${CHOICE_CHAMFER_BR} 100% 100%/9px 9px no-repeat`,
    `${CHOICE_MARK_R} calc(100% - 14px) 50%/18px 10px no-repeat`,
    `radial-gradient(ellipse 56% 130% at 50% 115%,${rust('.28')},transparent 70%)`,
    'linear-gradient(180deg,rgba(38,36,34,.92),rgba(24,23,22,.94))',
].join(',');

export const WASTELAND_CHOICE_STYLE = [
    `${choiceScope}{box-sizing:border-box;min-height:44px;padding:10px 44px;border:1px solid ${STEEL_LINE};border-radius:0;clip-path:${CHAMFER};background:${CHOICE_BG};box-shadow:inset 0 1px 0 rgba(236,227,207,.08);filter:drop-shadow(0 4px 10px rgba(0,0,0,.34));color:${INK};letter-spacing:.12em;text-shadow:0 1px 2px rgba(0,0,0,.78);-webkit-backdrop-filter:none;backdrop-filter:none;transition:background .18s,border-color .18s,color .18s,filter .18s,transform .14s;}`,
    `${choiceScope}::before{content:"";position:absolute;left:17px;top:50%;width:12px;height:12px;margin-top:-6px;background:${WASTELAND_HAZARD};-webkit-mask:${WASTELAND_HAZARD_MASK} center/contain no-repeat;mask:${WASTELAND_HAZARD_MASK} center/contain no-repeat;opacity:0;transition:opacity .18s;}`,
    `${choiceScope}:hover{border-color:rgba(227,174,47,.56);background:${CHOICE_HOVER_BG};filter:drop-shadow(0 6px 14px rgba(0,0,0,.44));color:#ffe2a6;transform:translateY(-1px);}`,
    `${choiceScope}:hover::before{opacity:1;}`,
    `${choiceScope}:active{transform:translateY(0);}`,
    `@media (max-width:640px){${choiceScope}{min-height:40px;padding:9px 36px 9px 34px;letter-spacing:.06em;}}`,
].join('\n');

const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const ring = (color, width) => `drop-shadow(${width}px 0 0 ${color}) drop-shadow(-${width}px 0 0 ${color}) drop-shadow(0 ${width}px 0 ${color}) drop-shadow(0 -${width}px 0 ${color})`;
const HUD_HAZARD_STRIP = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="66" height="5" viewBox="0 0 66 5" fill="none">'
    + '<defs><linearGradient id="m" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#fff" stop-opacity="0"/><stop offset="42%" stop-color="#fff"/><stop offset="100%" stop-color="#fff"/></linearGradient><mask id="k"><rect width="66" height="5" fill="url(#m)"/></mask></defs>'
    + '<g mask="url(#k)" fill="#e3ae2f" fill-opacity=".86">'
    + '<path d="M8 5L12 0H16L12 5Z"/><path d="M18 5L22 0H26L22 5Z"/><path d="M28 5L32 0H36L32 5Z"/><path d="M38 5L42 0H46L42 5Z"/><path d="M48 5L52 0H56L52 5Z"/><path d="M58 5L62 0H66L62 5Z"/>'
    + '</g></svg>',
);
const HUD_EMO_CHAMFER = `polygon(0 0,calc(100% - ${s(6)}) 0,100% ${s(6)},100% 100%,${s(5)} 100%,0 calc(100% - ${s(5)}))`;
const panel = (alpha) => `background:${WASTELAND_MINI_CORNERS},${HUD_HAZARD_STRIP} right ${s(14)} bottom ${s(4)}/${s(62)} ${s(4)} no-repeat,repeating-linear-gradient(90deg,rgba(214,198,166,.22) 0 1px,transparent 1px ${s(14)}) left ${s(16)} top ${s(4)}/calc(100% - ${s(32)}) 3px no-repeat,radial-gradient(ellipse 36% 74% at 100% 100%,${rust('.22')},transparent 72%),linear-gradient(180deg,rgba(31,30,29,${alpha}),rgba(21,20,19,${alpha}));border:1px solid ${STEEL_LINE};border-radius:${s(2)};box-shadow:inset 0 1px 0 rgba(236,227,207,.08),0 6px 18px rgba(0,0,0,.38);-webkit-backdrop-filter:none;backdrop-filter:none;`;

// 状态栏零件：暗炭钢工业制图面板 + 四角双层折角 + 右下渐隐警示斜纹 + 切角琥珀线框战术情绪签 + 微刻度平直进度槽
export const WASTELAND_HUD_THEME = Object.freeze({
    neutral: '#978c78',
    panel: panel(0.89),
    toast: `${panel(0.95)}color:${INK};text-shadow:0 1px 2px rgba(0,0,0,.8);`,
    ink: INK,
    emotion: `position:relative;padding:${s(1)} ${s(11)} ${s(1)} ${s(18)};border:0;border-radius:0;clip-path:${HUD_EMO_CHAMFER};background:rgba(227,174,47,.14);box-shadow:inset 0 0 0 1px rgba(227,174,47,.76);color:${WASTELAND_HAZARD};font-weight:600;letter-spacing:.14em;text-shadow:none;`,
    emotionBefore: `content:"//";position:absolute;left:${s(6)};top:50%;transform:translateY(-50%);font-size:${s(9)};line-height:1;color:#d6c6a0;opacity:.85;`,
    avatar: `filter:${ring(SOOT, 1.5)} ${ring('rgba(214,198,166,.35)', 1)};`,
    badge: `content:"";position:absolute;right:${s(-3)};bottom:${s(-3)};width:${s(10)};height:${s(10)};background:${WASTELAND_HAZARD};-webkit-mask:${WASTELAND_HAZARD_MASK} center/contain no-repeat;mask:${WASTELAND_HAZARD_MASK} center/contain no-repeat;`,
    placeholder: `background:linear-gradient(180deg,#2a2927,#1c1b19);color:${TAPE};border-radius:1px;`,
    placeholderSvg: `fill:none;stroke:${TAPE};stroke-width:1.25;`,
    track: `height:${s(5)};border:1px solid rgba(212,196,166,.26);border-radius:0;background:repeating-linear-gradient(90deg,transparent 0 ${s(9)},rgba(214,198,166,.16) ${s(9)} ${s(10)}),rgba(0,0,0,.44);`,
    fill: `background:color-mix(in srgb,var(--igs-hud-fill-color) 88%,${WASTELAND_HAZARD}) !important;border-radius:0;`,
    value: 'font-weight:600;letter-spacing:.05em;',
});
