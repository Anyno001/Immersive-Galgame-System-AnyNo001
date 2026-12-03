import { buildDialogFrameCss, scalePx } from './dialog-skin-frame.js';
import { DIALOG_FONT_CHILL_ROUND, DIALOG_FONT_WENKAI, DIALOG_FONT_YOZAI } from './dialog-theme-typography.js';

export const DIALOG_SKIN_BREAD_DIARY = 'bread-diary';
export const BREAD_DIARY_PAPER_DEFAULT = 'flat';
export const BREAD_DIARY_PAPERS = Object.freeze([
    Object.freeze({ id: 'flat', label: '平涂净纸（横线）' }),
    Object.freeze({ id: 'grid', label: '细方格手账纸' }),
]);

export function normalizeBreadDiaryPaper(value) {
    return value === 'grid' ? 'grid' : BREAD_DIARY_PAPER_DEFAULT;
}

// 面包日记（日式《面包狗》蓬松圆润构形 × 更浓烈焦糖/蜂蜜/熟草莓酱色 × 毛糙暖棕粗手绘线 × 平涂净纸/细方格双切换）：
// 1. 绝不用美漫黑硬偏移阴影、绝不用渐变鼓包与毛玻璃；改用和纸白外圈 + 柔暖焦糖扩散投影 + 纯平暖奶油厚纸。
// 2. 边框通过内嵌 SVG 滤镜的 9-slice border-image 绘制，在所有浏览器下都呈现真实的色铅笔/蜡笔毛糙暖棕粗线，同时正文 100% 锐利。
// 3. 左侧淡化红竖线（rgba(198,63,56,.11)）隐约勾出手账装订感；支持在设置页随时切换「平涂净纸」与「细方格纸」，三端联动。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

export const BD_INK = '#4a2817';
export const BD_INK_DEEP = '#3a1d0f';
export const BD_INK_SOFT = '#6c412a';
export const BD_INK_MUTED = '#986b50';
export const BD_PAPER = '#fbf0da';
export const BD_PAPER_GRID = '#fcf2de';
export const BD_PAPER_WARM = '#f2d4a5';
export const BD_CRUST = '#c76224';
export const BD_CRUST_DEEP = '#9e4615';
export const BD_HONEY = '#e89c36';
export const BD_JAM = '#c63f38';
export const BD_JAM_DEEP = '#9b2a24';
export const BD_JAM_SOFT = '#fad8cf';
export const BD_HERB = '#5c7a45';

const ROUGH_FILTER_LG = '<filter id="r" x="-8%" y="-8%" width="116%" height="116%"><feTurbulence type="fractalNoise" baseFrequency="0.032" numOctaves="2" seed="9" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="3.4" xChannelSelector="R" yChannelSelector="G" result="b"/><feTurbulence type="fractalNoise" baseFrequency="0.32" numOctaves="3" seed="21" result="t"/><feDisplacementMap in="b" in2="t" scale="1.9" xChannelSelector="R" yChannelSelector="G"/></filter>';
const ROUGH_FILTER_SM = '<filter id="r" x="-12%" y="-12%" width="124%" height="124%"><feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="14" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="b"/><feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="3" seed="29" result="t"/><feDisplacementMap in="b" in2="t" scale="1.45" xChannelSelector="R" yChannelSelector="G"/></filter>';

// 9-slice 毛糙暖棕手绘框（大画框 128×128 / 中小卡片 88×88 / 虚线心声框；另备深夜暖蜜金手绘框）
const BD_NIGHT_STROKE = '#c98f52';
export const BD_FRAME_SOLID = svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs>${ROUGH_FILTER_LG}</defs><rect x="5" y="5" width="118" height="118" rx="22" ry="22" fill="none" stroke="${BD_INK}" stroke-width="3.5" filter="url(#r)"/></svg>`,
);
export const BD_FRAME_DASHED = svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs>${ROUGH_FILTER_LG}</defs><rect x="5" y="5" width="118" height="118" rx="22" ry="22" fill="none" stroke="${BD_INK}" stroke-width="3.2" stroke-dasharray="10 7" stroke-linecap="round" filter="url(#r)"/></svg>`,
);
export const BD_FRAME_PILL = svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="88" height="88" viewBox="0 0 88 88"><defs>${ROUGH_FILTER_SM}</defs><rect x="4" y="4" width="80" height="80" rx="18" ry="18" fill="none" stroke="${BD_INK}" stroke-width="3" filter="url(#r)"/></svg>`,
);
export const BD_FRAME_SOLID_NIGHT = svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs>${ROUGH_FILTER_LG}</defs><rect x="5" y="5" width="118" height="118" rx="22" ry="22" fill="none" stroke="${BD_NIGHT_STROKE}" stroke-width="3.4" filter="url(#r)"/></svg>`,
);
export const BD_FRAME_DASHED_NIGHT = svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs>${ROUGH_FILTER_LG}</defs><rect x="5" y="5" width="118" height="118" rx="22" ry="22" fill="none" stroke="${BD_NIGHT_STROKE}" stroke-width="3.1" stroke-dasharray="10 7" stroke-linecap="round" filter="url(#r)"/></svg>`,
);
export const BD_FRAME_PILL_NIGHT = svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="88" height="88" viewBox="0 0 88 88"><defs>${ROUGH_FILTER_SM}</defs><rect x="4" y="4" width="80" height="80" rx="18" ry="18" fill="none" stroke="${BD_NIGHT_STROKE}" stroke-width="2.9" filter="url(#r)"/></svg>`,
);

// 极轻棉纸纤维颗粒
export const BD_PAPER_GRAIN = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)" opacity="0.065"/></svg>',
);

// 单色小面包遮罩（供物品卡动作分色、战斗/标题徽记、纵向旁白段首标复用）
export const BD_BREAD_MASK = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3.5 11.5c0-4 3.4-6.8 8.5-6.8s8.5 2.8 8.5 6.8c0 1.6-.5 2.8-1 3.7.3 2.8-1.4 5.6-7.5 5.6s-7.8-2.8-7.5-5.6c-.5-.9-1-2.1-1-3.7Z" fill="#000"/></svg>',
);

// 姓名牌左端呆萌小面包狗头（带毛糙暖棕描边与腮红）
export const BD_DOG_MINI = svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="22" viewBox="0 0 24 22" fill="none"><defs>${ROUGH_FILTER_SM}</defs><g filter="url(#r)"><path d="M4 10c0-3.5 3.2-6 8-6s8 2.5 8 6c0 1.4-.5 2.5-1 3.4.3 2.5-1.2 5.2-7 5.2s-7.3-2.7-7-5.2C4.5 12.5 4 11.4 4 10Z" fill="#fff5e1" stroke="${BD_INK}" stroke-width="2.2"/><circle cx="9.6" cy="11.5" r="1.2" fill="${BD_INK}"/><circle cx="14.4" cy="11.5" r="1.2" fill="${BD_INK}"/><ellipse cx="8" cy="13.5" rx="1.6" ry="1" fill="#e8725c" opacity=".72"/><ellipse cx="16" cy="13.5" rx="1.6" ry="1" fill="#e8725c" opacity=".72"/></g></svg>`,
);

// 句末等待标：胖乎乎的烤焦糖面包狗头
export const BD_DOG_WAIT = svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="24" viewBox="0 0 28 24" fill="none"><defs>${ROUGH_FILTER_SM}</defs><g filter="url(#r)"><path d="M5 12c0-4 3.5-6.5 9-6.5s9 2.5 9 6.5c0 1.5-.5 2.7-1.1 3.6.3 2.7-1.4 5.6-7.9 5.6s-8.2-2.9-7.9-5.6C5.5 14.7 5 13.5 5 12Z" fill="#e59c44" stroke="${BD_INK}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="11" cy="13.2" r="1.4" fill="${BD_INK}"/><circle cx="17" cy="13.2" r="1.4" fill="${BD_INK}"/><ellipse cx="8.8" cy="15.2" rx="1.9" ry="1.1" fill="#e8725c" opacity=".72"/><ellipse cx="19.2" cy="15.2" rx="1.9" ry="1.1" fill="#e8725c" opacity=".72"/></g></svg>`,
);

// 对话框右下角趴趴烤焦糖面包狗涂鸦（柔暖烘烤底晕，无硬黑影）
export const BD_DOG_DOODLE = svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="84" height="54" viewBox="0 0 84 54" fill="none"><defs>${ROUGH_FILTER_SM}</defs><g filter="url(#r)"><ellipse cx="42" cy="46" rx="30" ry="5.5" fill="${BD_CRUST}" opacity=".2"/><path d="M16 34c0-11 8-20 26-20s26 9 26 20c0 6-6 11-26 11S16 40 16 34Z" fill="#e59a42" stroke="${BD_INK}" stroke-width="2.8" stroke-linejoin="round"/><path d="M25 22c6-4 22-4 32 0" stroke="#fff3d6" stroke-width="3" stroke-linecap="round" opacity=".55"/><path d="M22 25c-6 2-8 9-4 13 3 2.5 7-1 8-6" fill="${BD_CRUST}" stroke="${BD_INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M62 25c6 2 8 9 4 13-3 2.5-7-1-8-6" fill="${BD_CRUST}" stroke="${BD_INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="35" cy="31" r="2.1" fill="${BD_INK}"/><circle cx="49" cy="31" r="2.1" fill="${BD_INK}"/><ellipse cx="30" cy="34.5" rx="3.4" ry="2" fill="#e8725c" opacity=".62"/><ellipse cx="54" cy="34.5" rx="3.4" ry="2" fill="#e8725c" opacity=".62"/><path d="M39.5 34c1 1.4 2.5 1.4 2.5 0 .3 1.4 1.8 1.4 2.5 0" stroke="${BD_INK}" stroke-width="2.1" stroke-linecap="round"/><path d="M34 9c-1.5-2.5 1.5-4.5 0-7M48 10c-1.5-2.5 1.5-4.5 0-7" stroke="${BD_CRUST}" stroke-width="2.1" stroke-linecap="round" opacity=".72"/></g></svg>`,
);

// 红白格纹和纸胶带 + 蜂蜜斜纹和纸胶带（顶边贴纸装饰）
export const BD_TAPE_PAIR = svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="28" viewBox="0 0 260 28" fill="none"><defs>${ROUGH_FILTER_SM}<pattern id="g" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#fff3dd"/><rect width="5" height="10" fill="#c63f38" fill-opacity=".46"/><rect width="10" height="5" fill="#c63f38" fill-opacity=".46"/></pattern><pattern id="h" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="10" height="10" fill="#e9aa4f"/><rect width="5" height="10" fill="#fff5e1" fill-opacity=".28"/></pattern></defs><g filter="url(#r)"><path d="M12 6L76 2L78 21L10 25Z" fill="url(#g)" stroke="${BD_INK}" stroke-width="1.8" stroke-opacity=".76"/><path d="M188 3L248 7L246 25L186 21Z" fill="url(#h)" stroke="${BD_INK}" stroke-width="1.8" stroke-opacity=".76"/></g></svg>`,
);

const checkSvg = (color) => svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none"><path d="M4.5 10.5l3.6 3.6 7.4-7.8" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
);
const BD_CHECK_DEFAULT = checkSvg(BD_CRUST);
const BD_CHECK_CRUST = checkSvg(BD_CRUST_DEEP);
const BD_CHECK_ACTIVE = checkSvg(BD_INK_DEEP);
const BD_CHECK_NIGHT = checkSvg('#f0b65e');

// 淡化红竖线（主线 .11 + 伴线 .055，克制不抢正文，跟随 --bd-red-* 变量适配昼夜）
const RED_MARGIN_DESKTOP = 'linear-gradient(90deg,transparent 0 32px,var(--bd-red-1,rgba(198,63,56,.11)) 32px 33.5px,transparent 33.5px 37px,var(--bd-red-2,rgba(198,63,56,.055)) 37px 38px,transparent 38px)';
const RED_MARGIN_MOBILE = 'linear-gradient(90deg,transparent 0 13px,var(--bd-red-1,rgba(198,63,56,.10)) 13px 14.5px,transparent 14.5px)';

// 两种纸面背景：默认 flat（平涂横线净纸）与 grid（18px 细方格手账纸）
const PAPER_FLAT_BG = `${BD_DOG_DOODLE} right 18px bottom 18px/64px 41px no-repeat,${BD_PAPER_GRAIN},${RED_MARGIN_DESKTOP},repeating-linear-gradient(180deg,transparent 0 30px,var(--bd-line,rgba(154,94,44,.12)) 30px 31.5px)`;
const PAPER_GRID_BG = `${BD_DOG_DOODLE} right 18px bottom 18px/64px 41px no-repeat,${BD_PAPER_GRAIN},${RED_MARGIN_DESKTOP},repeating-linear-gradient(0deg,transparent 0 17px,var(--bd-grid-x,rgba(164,102,50,.11)) 17px 18px),repeating-linear-gradient(90deg,transparent 0 17px,var(--bd-grid-y,rgba(164,102,50,.09)) 17px 18px)`;
const PAPER_FLAT_MOBILE_BG = `${BD_DOG_DOODLE} right 10px bottom 16px/48px 31px no-repeat,${BD_PAPER_GRAIN},${RED_MARGIN_MOBILE},repeating-linear-gradient(180deg,transparent 0 27px,var(--bd-line,rgba(154,94,44,.12)) 27px 28.5px)`;
const PAPER_GRID_MOBILE_BG = `${BD_DOG_DOODLE} right 10px bottom 16px/48px 31px no-repeat,${BD_PAPER_GRAIN},${RED_MARGIN_MOBILE},repeating-linear-gradient(0deg,transparent 0 16px,var(--bd-grid-x,rgba(164,102,50,.11)) 16px 17px),repeating-linear-gradient(90deg,transparent 0 16px,var(--bd-grid-y,rgba(164,102,50,.09)) 16px 17px)`;

const overlayScope = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_BREAD_DIARY}"]`;
const scope = `#igs-overlay .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_BREAD_DIARY}"]`;
const NIGHT_TIMES = ['night', 'late-night', 'midnight'];
const nightOverlays = (suffix = '') => NIGHT_TIMES.map((t) => `${overlayScope}[data-igs-scene-time="${t}"]${suffix}`).join(',');
const nightDialogs = (suffix = '') => NIGHT_TIMES.map((t) => `#igs-overlay[data-igs-scene-time="${t}"] .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_BREAD_DIARY}"]${suffix}`).join(',');

// 四时段烘焙光温：清晨牛乳白 / 午后暖阳奶油 / 傍晚炉火焦糖 / 深夜暖灯可可手账
const TIME_PALETTES = Object.freeze({
    morning: {
        paper: '#fdf6e8',
        paperGrid: '#fef8ec',
        paperWarm: '#f5dcb3',
        thoughtBg: '#f6e3c0',
        narrBg: '#faecd2',
        ring: 'rgba(255,252,244,.86)',
        shadow: '0 12px 28px rgba(74,30,10,.20),0 3px 8px rgba(74,30,10,.10)',
        dash: 'rgba(136,76,40,.26)',
        line: 'rgba(158,100,48,.11)',
        gridX: 'rgba(166,108,54,.10)',
        gridY: 'rgba(166,108,54,.08)',
        red1: 'rgba(198,63,56,.10)',
        red2: 'rgba(198,63,56,.05)',
        plateRing: '#fef8ec',
        optBg: '#fef8ec',
        optInk: BD_INK_DEEP,
        optBadge: '#f5dcb3',
        hudBg: '#fef8ec',
        hudBorder: BD_INK,
    },
    afternoon: {
        paper: BD_PAPER,
        paperGrid: BD_PAPER_GRID,
        paperWarm: BD_PAPER_WARM,
        thoughtBg: '#f3d9ad',
        narrBg: '#f8e6c6',
        ring: 'rgba(255,248,234,.82)',
        shadow: '0 14px 32px rgba(74,30,10,.24),0 4px 10px rgba(74,30,10,.12)',
        dash: 'rgba(126,68,34,.30)',
        line: 'rgba(154,94,44,.12)',
        gridX: 'rgba(164,102,50,.11)',
        gridY: 'rgba(164,102,50,.09)',
        red1: 'rgba(198,63,56,.11)',
        red2: 'rgba(198,63,56,.055)',
        plateRing: BD_PAPER_GRID,
        optBg: BD_PAPER_GRID,
        optInk: BD_INK_DEEP,
        optBadge: BD_PAPER_WARM,
        hudBg: BD_PAPER_GRID,
        hudBorder: BD_INK,
    },
    dusk: {
        paper: '#f6e2c1',
        paperGrid: '#f7e5c6',
        paperWarm: '#ecc892',
        thoughtBg: '#eed19e',
        narrBg: '#f2dab1',
        ring: 'rgba(255,238,205,.82)',
        shadow: '0 15px 34px rgba(74,28,8,.28),0 4px 12px rgba(74,28,8,.15)',
        dash: 'rgba(132,62,24,.34)',
        line: 'rgba(150,84,34,.15)',
        gridX: 'rgba(156,90,38,.13)',
        gridY: 'rgba(156,90,38,.11)',
        red1: 'rgba(198,63,56,.13)',
        red2: 'rgba(198,63,56,.065)',
        plateRing: '#f7e5c6',
        optBg: '#f7e5c6',
        optInk: BD_INK_DEEP,
        optBadge: '#ecc892',
        hudBg: '#f7e5c6',
        hudBorder: BD_INK,
    },
    night: {
        paper: '#2b1e17',
        paperGrid: '#2f2119',
        paperWarm: '#3d2b20',
        thoughtBg: '#36251b',
        narrBg: '#31221a',
        ring: 'rgba(232,168,96,.24)',
        shadow: '0 16px 36px rgba(10,4,2,.56),0 4px 12px rgba(10,4,2,.34)',
        dash: 'rgba(232,168,96,.30)',
        line: 'rgba(232,168,96,.12)',
        gridX: 'rgba(232,168,96,.11)',
        gridY: 'rgba(232,168,96,.09)',
        red1: 'rgba(228,108,94,.16)',
        red2: 'rgba(228,108,94,.08)',
        plateRing: '#2b1e17',
        optBg: '#33231a',
        optInk: '#f6e7cf',
        optBadge: '#4a3222',
        hudBg: '#2f2119',
        hudBorder: BD_NIGHT_STROKE,
    },
});

const paletteVarsCss = (p) => [
    `--bd-paper:${p.paper}`,
    `--bd-paper-grid:${p.paperGrid}`,
    `--bd-paper-warm:${p.paperWarm}`,
    `--bd-thought-bg:${p.thoughtBg}`,
    `--bd-narr-bg:${p.narrBg}`,
    `--bd-ring:${p.ring}`,
    `--bd-shadow:${p.shadow}`,
    `--bd-dash:${p.dash}`,
    `--bd-line:${p.line}`,
    `--bd-grid-x:${p.gridX}`,
    `--bd-grid-y:${p.gridY}`,
    `--bd-red-1:${p.red1}`,
    `--bd-red-2:${p.red2}`,
    `--bd-plate-ring:${p.plateRing}`,
    `--bd-opt-bg:${p.optBg}`,
    `--bd-opt-ink:${p.optInk}`,
    `--bd-opt-badge:${p.optBadge}`,
    `--bd-hud-bg:${p.hudBg}`,
    `--bd-hud-border:${p.hudBorder}`,
].join(';') + ';';

const TIME_VAR_RULES = [
    `${overlayScope},${overlayScope}[data-igs-scene-time="day"],${overlayScope}[data-igs-scene-time="afternoon"]{${paletteVarsCss(TIME_PALETTES.afternoon)}}`,
    `${overlayScope}[data-igs-scene-time="dawn"],${overlayScope}[data-igs-scene-time="morning"]{${paletteVarsCss(TIME_PALETTES.morning)}}`,
    `${overlayScope}[data-igs-scene-time="dusk"]{${paletteVarsCss(TIME_PALETTES.dusk)}}`,
    `${nightOverlays()}{${paletteVarsCss(TIME_PALETTES.night)}}`,
];

export const BREAD_DIARY_DIALOG_STYLE = [
    ...TIME_VAR_RULES,
    buildDialogFrameCss(DIALOG_SKIN_BREAD_DIARY, {
        height: 184,
        text: { top: 28, speakerTop: 34, right: 64, bottom: 14, left: 48 },
        rise: 19,
        frameCss: `background-color:var(--bd-paper,${BD_PAPER});background-image:${PAPER_FLAT_BG};border:0;border-radius:24px 28px 25px 22px / 22px 24px 26px 23px;box-shadow:0 0 0 3.5px var(--bd-ring,rgba(255,248,234,.82)),var(--bd-shadow,0 14px 32px rgba(74,30,10,.24),0 4px 10px rgba(74,30,10,.12));-webkit-backdrop-filter:none;backdrop-filter:none;isolation:isolate;`,
        speakerCss: `left:28px;top:-19px;width:max-content;max-width:calc(100% - 56px);height:36px;line-height:36px;margin:0;padding:0 22px 0 38px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border:0;border-radius:18px 22px 17px 20px / 17px 16px 21px 18px;background:${BD_CRUST};box-shadow:0 0 0 3px var(--bd-plate-ring,${BD_PAPER_GRID}),0 8px 18px rgba(88,38,12,.22);transform:rotate(-1.2deg);font-size:15.5px;font-weight:700;letter-spacing:.08em;text-shadow:none;`,
        textCss: 'letter-spacing:.03em;line-height:1.82;text-shadow:none;',
        autoHeight: true,
        mobilePlate: 1,
    }),
    // 细方格手账纸切换（挂在 overlay 或 dialog 上均生效）
    `${overlayScope}[data-igs-bread-paper="grid"] .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_BREAD_DIARY}"],${scope}[data-igs-bread-paper="grid"]{background-color:var(--bd-paper-grid,${BD_PAPER_GRID});background-image:${PAPER_GRID_BG};}`,
    // 内层手绘蜡笔虚线缝边 + 顶边和纸胶带装饰
    scalePx(`${scope}::before{content:"";position:absolute;inset:8px;border:1.6px dashed var(--bd-dash,rgba(126,68,34,.30));border-radius:16px 20px 17px 15px;pointer-events:none;z-index:0;}`),
    // 外层 9-slice 毛糙暖棕粗手绘框（跨浏览器无损锐利正文）
    `${scope}::after{content:"";position:absolute;inset:-4px;border:26px solid transparent;border-image:${BD_FRAME_SOLID} 28 / 26px round;pointer-events:none;z-index:3;}`,
    `${scope} > :is(.igs-progress,.igs-divider,.igs-text,.igs-controls,#igs-dialog-bar){position:relative;z-index:1;}`,
    `${scope} .igs-speaker{position:absolute;z-index:4;overflow:visible;}`,
    // 姓名牌左端呆萌面包狗头像 + 毛糙暖棕外框
    scalePx(`${scope} .igs-speaker::before{content:"";position:absolute;left:11px;top:50%;width:21px;height:19px;margin-top:-9.5px;background:${BD_DOG_MINI} center/contain no-repeat;pointer-events:none;}`),
    `${scope} .igs-speaker::after{content:"";position:absolute;inset:-3px;border:18px solid transparent;border-image:${BD_FRAME_PILL} 20 / 18px round;pointer-events:none;}`,
    // 心里话：烘烤蜂蜜暖纸 + 毛糙虚线粗框 + 蜂蜜黄油姓名牌
    `${scope}[data-igs-text-type="thought"]{background-color:var(--bd-thought-bg,#f3d9ad);}`,
    `${scope}[data-igs-text-type="thought"]::after{border-image:${BD_FRAME_DASHED} 28 / 26px round;}`,
    `${scope}[data-igs-text-type="thought"] .igs-speaker{background:#d8832c;}`,
    `${scope}[data-igs-text-type="thought"] .igs-text,${scope} .igs-text[data-igs-text-type="thought"]{font-family:${DIALOG_FONT_YOZAI};color:${BD_INK_SOFT}!important;}`,
    `${scope}[data-igs-text-type="narration"]{background-color:var(--bd-narr-bg,#f8e6c6);}`,
    `${scope}[data-igs-text-type="narration"] .igs-text,${scope} .igs-text[data-igs-text-type="narration"]{font-family:${DIALOG_FONT_WENKAI};color:${BD_INK_SOFT};}`,
    // 深夜炉火暖灯手账：切换暖蜜金手绘粗框、奶油暖字、暖灯 HUD 与随身系统浮窗
    `${nightDialogs('::after')}{border-image:${BD_FRAME_SOLID_NIGHT} 28 / 26px round;}`,
    `${nightDialogs('[data-igs-text-type="thought"]::after')}{border-image:${BD_FRAME_DASHED_NIGHT} 28 / 26px round;}`,
    `${nightDialogs(' .igs-speaker')}{background:#b8551c;color:#fff5e1!important;box-shadow:0 0 0 3px #2b1e17,0 8px 20px rgba(10,4,2,.45);}`,
    `${nightDialogs('[data-igs-text-type="thought"] .igs-speaker')}{background:#c47422;}`,
    `${nightDialogs(' .igs-speaker::after')}{border-image:${BD_FRAME_PILL_NIGHT} 20 / 18px round;}`,
    `${nightDialogs(' .igs-text')}{color:#f6e7cf!important;text-shadow:0 1px 2px rgba(12,6,2,.45);}`,
    `${nightDialogs('[data-igs-text-type="thought"] .igs-text')},${nightDialogs(' .igs-text[data-igs-text-type="thought"]')}{color:#ebb97a!important;}`,
    `${nightDialogs('[data-igs-text-type="narration"] .igs-text')},${nightDialogs(' .igs-text[data-igs-text-type="narration"]')}{color:#dec6a6!important;}`,
    `${nightDialogs(' #igs-dialog-bar .igs-icon-btn')}{color:rgba(246,231,207,.72);}`,
    `${nightDialogs(' #igs-dialog-bar .igs-icon-btn:hover')}{color:#ffd99e;background:rgba(232,168,96,.16);}`,
    `${nightDialogs(' .igs-input')}{background:#221712;border-color:${BD_NIGHT_STROKE};color:#f6e7cf;}`,
    `${nightDialogs(' .igs-input::placeholder')}{color:#b69474;}`,
    `${nightDialogs(' .igs-input:focus')}{background:#2c1e17;border-color:${BD_HONEY};}`,
    `${nightDialogs(' .igs-send-btn')}{border-color:${BD_NIGHT_STROKE};}`,
    `${nightOverlays(' #igs-status-hud.igs-hud-bg-dialog :is(.igs-hud-metric-label,.igs-hud-metric-value,.igs-hud-overflow,.igs-hud-location-label,.igs-hud-location-icon,.igs-hud-entry-arrow,.igs-hud-entry-item,.igs-hud-bgm,.igs-hud-bgm-bars)')}{color:#f6e7cf;}`,
    `${nightOverlays(' #igs-status-hud .igs-hud-emotion')}{background:#472521;border-color:#d86a5c;color:#ffdcd4;}`,
    `${nightOverlays(' #igs-status-hud .igs-hud-emotion::before')}{background:#f08476;}`,
    `${nightOverlays(' #igs-status-hud .igs-hud-track')}{border-color:${BD_NIGHT_STROKE};background:#3d2b20;}`,
    `${nightOverlays(' #igs-status-hud .igs-hud-avatar-empty')}{background:#3d2b20;box-shadow:inset 0 0 0 2px ${BD_NIGHT_STROKE};color:#f6e7cf;}`,
    `${nightOverlays(' #igs-status-hud .igs-hud-avatar-empty svg circle')},${nightOverlays(' #igs-status-hud .igs-hud-avatar-empty svg path')}{stroke:#f6e7cf;}`,
    `${nightOverlays(' #igs-toast')}{color:#f6e7cf;}`,
    `${nightOverlays(' .igs-fx-item-card')},${nightOverlays(' .igs-fx-item-card :is(.igs-fx-item-name,.igs-fx-item-action)')},${nightOverlays(' .igs-fx-item-showcase-plate')},${nightOverlays(' .igs-fx-item-more')},${nightOverlays(' .igs-fx-item-flyer')}{color:#f6e7cf;}`,
    `${nightOverlays(' .igs-fx-item-card .igs-fx-item-desc')}{color:#dec6a6;}`,
    `${nightOverlays(' .igs-fx-item-icon[data-igs-item-placeholder]')}{background:#3d2b20;box-shadow:inset 0 0 0 2px ${BD_NIGHT_STROKE};color:#f6e7cf;}`,
    `${nightOverlays(' .igs-or-win')}{--igs-or-bg:#2b1e17;--igs-or-ink:#f6e7cf;--igs-or-acc:#e89c36;--igs-or-raised:#3a281e;}`,
    // 句末等待标：跟随皮肤时画带腮红的毛糙烤焦糖面包狗头
    `${overlayScope}:not([data-igs-click-wait-glyph]) .igs-click-wait{width:1.35em;height:1.18em;vertical-align:-.22em;background:${BD_DOG_WAIT} center/contain no-repeat!important;-webkit-mask:none!important;mask:none!important;}`,
    // 工具栏、自由输入栏与发送键（全平涂无渐变）
    `${scope} #igs-dialog-bar .igs-icon-btn{color:rgba(108,65,42,.72);}`,
    `${scope} #igs-dialog-bar .igs-icon-btn:hover{color:${BD_JAM_DEEP};background:rgba(199,98,36,.15);}`,
    `${scope} .igs-input{font-family:${DIALOG_FONT_WENKAI};background:#fff8ea;border:2px solid ${BD_INK};border-radius:12px;color:${BD_INK_DEEP};box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-input::placeholder{color:${BD_INK_MUTED};}`,
    `${scope} .igs-input:focus{background:#ffffff;border-color:${BD_CRUST};}`,
    `${scope} .igs-send-btn{font-family:${DIALOG_FONT_CHILL_ROUND};background:${BD_JAM};border:2px solid ${BD_INK};border-radius:12px;color:#fff5e1;font-weight:700;letter-spacing:.08em;box-shadow:0 4px 12px rgba(124,30,26,.22);text-shadow:none;}`,
    `${scope} .igs-send-btn:hover{background:${BD_CRUST};}`,
    // 手机窄屏适配
    `@media (max-width:640px){${scalePx([
        `${scope}{border-radius:20px;height:164px;min-height:164px;max-height:164px;background-image:${PAPER_FLAT_MOBILE_BG};}`,
        `${overlayScope}[data-igs-bread-paper="grid"] .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_BREAD_DIARY}"],${scope}[data-igs-bread-paper="grid"]{background-image:${PAPER_GRID_MOBILE_BG};}`,
        `${scope}[data-igs-auto-h]{height:auto;min-height:102px;max-height:164px;}`,
        `${scope},${scope}[data-igs-has-speaker="1"]{padding-left:24px;padding-right:36px;}`,
        `${scope}{padding-top:24px;}${scope}[data-igs-has-speaker="1"]{padding-top:28px;}`,
        `${scope}::before{inset:6px;border-radius:14px;}`,
        `${scope} .igs-speaker{left:14px;top:-16px;max-width:calc(100% - 28px);height:30px;line-height:30px;padding:0 16px 0 32px;font-size:13.5px;}`,
        `${scope} .igs-speaker::before{left:9px;width:18px;height:16px;margin-top:-8px;}`,
    ].join(''))}}`,
].join('\n');

// 选项气泡：蓬松和纸吐司便签条 + 毛糙暖棕框 → 悬停浓烤焦糖波点 → 按下熟草莓果酱红
const choiceScope = `${overlayScope} .igs-option-bubble`;
export const BREAD_DIARY_CHOICE_STYLE = [
    `${choiceScope}{position:relative;box-sizing:border-box;min-height:48px;padding:11px 22px 11px 52px;border:0;border-radius:18px 22px 19px 17px / 17px 19px 21px 18px;overflow:visible;text-align:left;letter-spacing:.03em;color:var(--bd-opt-ink,${BD_INK_DEEP});font-weight:700;text-shadow:none;background-color:var(--bd-opt-bg,${BD_PAPER_GRID});background-image:${BD_PAPER_GRAIN};box-shadow:0 0 0 3px var(--bd-ring,rgba(255,248,234,.8)),0 10px 22px rgba(88,38,12,.17),0 3px 8px rgba(88,38,12,.10);-webkit-backdrop-filter:none;backdrop-filter:none;transition:transform .16s ease,background-color .16s ease,color .16s ease,box-shadow .16s ease;}`,
    `${choiceScope}::before{content:"";position:absolute;left:14px;top:50%;width:24px;height:24px;margin-top:-12px;border-radius:50%;pointer-events:none;z-index:1;background:${BD_CHECK_DEFAULT} center/13px 13px no-repeat,var(--bd-opt-badge,${BD_PAPER_WARM});box-shadow:inset 0 0 0 2px var(--bd-hud-border,${BD_INK});transition:background-color .15s ease,transform .15s ease;}`,
    `${choiceScope}::after{content:"";position:absolute;inset:-3px;border:18px solid transparent;border-image:${BD_FRAME_PILL} 20 / 18px round;pointer-events:none;z-index:2;}`,
    `${nightOverlays(' .igs-option-bubble::before')}{background:${BD_CHECK_NIGHT} center/13px 13px no-repeat,var(--bd-opt-badge,#4a3222);}`,
    `${nightOverlays(' .igs-option-bubble::after')}{border-image:${BD_FRAME_PILL_NIGHT} 20 / 18px round;}`,
    `${choiceScope}:hover{color:#fff5e1;transform:translateY(-2px);background-color:${BD_CRUST};background-image:radial-gradient(rgba(255,245,222,.26) 1.4px,transparent 1.6px);background-size:16px 16px;box-shadow:0 0 0 3px var(--bd-ring,rgba(255,248,234,.88)),0 12px 24px rgba(112,46,14,.26);}`,
    `${choiceScope}:hover::before{background:${BD_CHECK_CRUST} center/13px 13px no-repeat,#fff5e1;transform:scale(1.05);}`,
    `${choiceScope}:active{color:#fff5e1;transform:translateY(0);background-color:${BD_JAM};background-image:none;box-shadow:0 0 0 3px var(--bd-ring,rgba(255,248,234,.88)),0 8px 18px rgba(124,30,26,.24);}`,
    `${choiceScope}:active::before{background:${BD_CHECK_ACTIVE} center/13px 13px no-repeat,${BD_HONEY};}`,
    `@media (max-width:640px){${choiceScope}{min-height:42px;padding:9px 16px 9px 44px;}${choiceScope}::before{left:11px;width:21px;height:21px;margin-top:-10.5px;background-size:11px 11px;}}`,
].join('\n');

const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const ring = (color, width) => {
    const w = `${width}px`;
    return `drop-shadow(${w} 0 0 ${color}) drop-shadow(-${w} 0 0 ${color}) drop-shadow(0 ${w} 0 ${color}) drop-shadow(0 -${w} 0 ${color})`;
};
const fillMix = (percent) => `color-mix(in srgb,var(--igs-hud-fill-color) ${percent}%,${BD_HONEY})`;

// 顶部状态栏 HUD（平涂吐司厚纸吊牌 + 和纸白外圈 + 暖棕粗边头像 + 草莓/焦糖进度条，随四时段光温联动）
export const BREAD_DIARY_HUD_THEME = Object.freeze({
    neutral: BD_INK_MUTED,
    toast: `background:var(--bd-hud-bg,${BD_PAPER_GRID});border:2.4px solid var(--bd-hud-border,${BD_INK});border-radius:${s(16)};box-shadow:0 0 0 3px var(--bd-ring,rgba(255,248,234,.8)),0 10px 22px rgba(88,38,12,.18);color:${BD_INK_DEEP};-webkit-backdrop-filter:none;backdrop-filter:none;`,
    panel: `background:${BD_PAPER_GRAIN},var(--bd-hud-bg,${BD_PAPER_GRID});border:2.6px solid var(--bd-hud-border,${BD_INK});border-radius:${s(18)};box-shadow:0 0 0 3px var(--bd-ring,rgba(255,248,234,.8)),0 10px 24px rgba(88,38,12,.18);-webkit-backdrop-filter:none;backdrop-filter:none;`,
    ink: BD_INK_DEEP,
    emotion: `padding:${s(2)} ${s(10)} ${s(2)} ${s(18)};border:1.8px solid ${BD_JAM};border-radius:999px;background:${BD_JAM_SOFT};color:${BD_JAM_DEEP};font-weight:700;letter-spacing:.06em;position:relative;text-shadow:none;`,
    emotionBefore: `content:"";position:absolute;left:${s(6)};top:50%;width:${s(8)};height:${s(8)};margin-top:${s(-4)};background:${BD_JAM};-webkit-mask:${BD_BREAD_MASK} center/contain no-repeat;mask:${BD_BREAD_MASK} center/contain no-repeat;`,
    avatar: `filter:${ring('#fff5e1', 2.4)} ${ring(BD_INK, 2)};`,
    badge: `content:"";position:absolute;right:${s(-3)};bottom:${s(-3)};width:${s(13)};height:${s(12)};background:${BD_DOG_MINI} center/contain no-repeat;pointer-events:none;`,
    placeholder: `background:${BD_PAPER_WARM};box-shadow:inset 0 0 0 2px ${BD_INK};color:${BD_INK_DEEP};`,
    placeholderSvg: `stroke:${BD_INK};stroke-width:1.8;`,
    track: `height:${s(8)};border:1.8px solid ${BD_INK};border-radius:999px;background:${BD_PAPER_WARM};`,
    fill: `background:${fillMix(78)} !important;border-radius:999px;`,
    value: `font-weight:700;color:${BD_INK_DEEP};`,
});

// 纵向阅读模式专属样式：自动联动「平涂净纸 / 细方格纸」切换 + 四时段烘焙光温（含深夜暖灯可可手账）
const LOG_OV = `#igs-overlay[data-igs-log-skin="${DIALOG_SKIN_BREAD_DIARY}"]`;
const LOG = `${LOG_OV} #igs-log`;
const logNight = (suffix = '') => NIGHT_TIMES.map((t) => `${LOG_OV}[data-igs-scene-time="${t}"]${suffix}`).join(',');
export const BREAD_DIARY_LOG_READER_STYLE = [
    `${LOG_OV}[data-igs-scene-time="dawn"],${LOG_OV}[data-igs-scene-time="morning"]{--igs-log-veil:253 246 232;--igs-log-line:#e4cba2;--igs-log-plate:#f5e1bd;}`,
    `${LOG_OV}[data-igs-scene-time="dusk"]{--igs-log-veil:246 226 193;--igs-log-line:#d8b37e;--igs-log-plate:#ebd0a0;}`,
    `${logNight()}{--igs-log-veil:43 30 23;--igs-log-ink:#f6e7cf;--igs-log-narr:#dec6a6;--igs-log-thought:#ebb97a;--igs-log-sub:#b89474;--igs-log-line:#5a3e2c;--igs-log-plate:#3b291e;--bd-line:rgba(232,168,96,.11);--bd-grid-x:rgba(232,168,96,.10);--bd-grid-y:rgba(232,168,96,.08);--bd-red-1:rgba(228,108,94,.16);}`,
    `${LOG} .igs-log-veil{background:linear-gradient(to top,rgb(var(--igs-log-veil)) 0%,rgb(var(--igs-log-veil)) 66%,rgb(var(--igs-log-veil) / .95) 82%,rgb(var(--igs-log-veil) / .72) 92%,rgb(var(--igs-log-veil) / 0) 100%);}`,
    `${LOG} .igs-log-scroll{background-image:${BD_PAPER_GRAIN},${RED_MARGIN_MOBILE},repeating-linear-gradient(180deg,transparent 0 28px,var(--bd-line,rgba(154,94,44,.11)) 28px 29.5px);}`,
    `${LOG_OV}[data-igs-bread-paper="grid"] #igs-log .igs-log-scroll{background-image:${BD_PAPER_GRAIN},${RED_MARGIN_MOBILE},repeating-linear-gradient(0deg,transparent 0 17px,var(--bd-grid-x,rgba(164,102,50,.11)) 17px 18px),repeating-linear-gradient(90deg,transparent 0 17px,var(--bd-grid-y,rgba(164,102,50,.09)) 17px 18px);}`,
    `${LOG} .igs-log-name{font-family:${DIALOG_FONT_CHILL_ROUND};color:${BD_INK_DEEP};letter-spacing:.05em;}`,
    `${logNight(' #igs-log .igs-log-name')}{color:#f6e7cf;}`,
    `${logNight(' #igs-log .igs-log-chip')}{background:#472521;color:#ffdcd4;}`,
    `${LOG_OV}:not([data-igs-click-wait-glyph]) #igs-log .igs-log-row.is-narr .igs-log-text::before{width:.88em;height:.88em;margin-right:.46em;vertical-align:-.08em;background:${BD_CRUST};-webkit-mask:${BD_BREAD_MASK} center/contain no-repeat;mask:${BD_BREAD_MASK} center/contain no-repeat;}`,
    `${LOG} .igs-log-row.is-thought .igs-log-text{display:inline-block;padding:7px 12px;border:2px dashed ${BD_INK};border-radius:14px 16px 13px 15px;background:#f4d9ab;font-family:${DIALOG_FONT_YOZAI};color:${BD_INK_SOFT};}`,
    `${logNight(' #igs-log .igs-log-row.is-thought .igs-log-text')}{border-color:${BD_NIGHT_STROKE};background:#3a271c;color:#ebb97a;}`,
].join('\n');
