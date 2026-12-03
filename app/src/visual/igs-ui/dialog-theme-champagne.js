import { buildDialogFrameCss, scalePx, sp } from './dialog-skin-frame.js';
import { DIALOG_FONT_NEO_XIHEI, DIALOG_FONT_NEO_ZHISONG, DIALOG_FONT_WENKAI } from './dialog-theme-typography.js';

export const DIALOG_SKIN_CHAMPAGNE = 'champagne-star';

// 香槟星昼（光与夜之恋灵感 · 主攻大厂纯冷近黑 × 零毛玻璃清澈透明 × 浅香槟/月银双生 × 五时段联动）：
// 1. 绝不用毛玻璃 blur、绝不用棕黄土黄暗部、绝不滥用描边；靠纯冷近黑与清澈透明薄膜建立层次。
// 2. 标志性视觉母题：单侧向内羽化的四芒星菱格点阵、光夜太阳/弯月抉择条、底沿时尚标尺与走时菱针。
// 3. 跟随 #igs-overlay[data-igs-scene-time]（dawn/day/dusk/night/midnight）实时演进通透度、光点色温、
//    姓名行五时相徽记（晨星日出→白昼太阳→晨昏日月→星夜新月→子夜残月）与底沿标尺菱针位置。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

export const CS_INK = '#f5f6f8';
export const CS_INK_2 = '#c4c8d2';
export const CS_ACCENT = 'var(--cs-ac,#f1e5cd)';
export const CS_ACCENT_2 = 'var(--cs-ac2,#cfd8ec)';
export const CS_DAY_PEARL = '#f7f4ee';
export const CS_DAY_INK = '#17181d';

export const CS_SPARK_PATH = 'M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0Z';
export const CS_SPARK_MASK = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${CS_SPARK_PATH}" fill="#000"/></svg>`);

const starGrid = (hex, size = 16) => {
    const h = size / 2;
    const o = +(size * 0.2).toFixed(2);
    const i = +(size * 0.425).toFixed(2);
    const far = +(size - o).toFixed(2);
    const near = +(size - i).toFixed(2);
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><path d="M${h} ${o}L${near} ${i}L${far} ${h}L${near} ${near}L${h} ${far}L${i} ${near}L${o} ${h}L${i} ${i}Z" fill="${hex}"/></svg>`);
};

export const CS_STAR_GRID_LIGHT = starGrid('#f1e5cd', 16);
export const CS_STAR_GRID_DAWN = starGrid('#f5e0dc', 16);
export const CS_STAR_GRID_SILVER = starGrid('#cfd8ec', 16);
export const CS_STAR_GRID_DARK = starGrid('#c8b287', 14);
export const CS_STAR_GRID_MOON_DARK = starGrid('#8c99ba', 14);

export const CS_PHASE_MASKS = Object.freeze({
    dawn: svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3 16.5H21V18H3Z" fill="#000"/><path d="M7 15.2A5 5 0 0 1 17 15.2Z" fill="#000"/><path d="M12 3.5L13.1 7.6L17.2 8.7L13.1 9.8L12 13.9L10.9 9.8L6.8 8.7L10.9 7.6Z" fill="#000"/></svg>'),
    day: svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 1.2L13.8 8.3L19.6 4.4L15.7 10.2L22.8 12L15.7 13.8L19.6 19.6L13.8 15.7L12 22.8L10.2 15.7L4.4 19.6L8.3 13.8L1.2 12L8.3 10.2L4.4 4.4L10.2 8.3Z" fill="#000"/></svg>'),
    dusk: svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 3.2A8.8 8.8 0 0 0 12 20.8V3.2Z" fill="#000"/><path d="M15.8 5.2L16.9 9.5L21.2 10.6L16.9 11.7L15.8 16L14.7 11.7L10.4 10.6L14.7 9.5Z" fill="#000"/></svg>'),
    night: svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12.4 3.4A8.4 8.4 0 1 0 19.8 15.6A6.5 6.5 0 1 1 12.4 3.4Z" fill="#000"/><path d="M17.2 4.6L18 7.5L20.9 8.3L18 9.1L17.2 12L16.4 9.1L13.5 8.3L16.4 7.5Z" fill="#000"/></svg>'),
    midnight: svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M14.8 3.2A8.8 8.8 0 1 0 20.4 16.6A7.4 7.4 0 1 1 14.8 3.2Z" fill="#000"/><circle cx="17.5" cy="8.5" r="1.4" fill="#000"/></svg>'),
});

// 光夜选项左端的组合徽记：左侧发光太阳/弯月 + 右端骑缝小菱形，悬停时不裁切。
const CHOICE_ORB_LIGHT = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="38" height="22" viewBox="0 0 38 22"><path d="M11 1.5L12.5 7.8L17.8 4.2L14.2 9.5L20.5 11L14.2 12.5L17.8 17.8L12.5 14.2L11 20.5L9.5 14.2L4.2 17.8L7.8 12.5L1.5 11L7.8 9.5L4.2 4.2L9.5 7.8Z" fill="#f6efe0"/><path d="M33 6.5L37.5 11L33 15.5L28.5 11Z" fill="#f1e5cd"/></svg>');
const CHOICE_ORB_NIGHT = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="38" height="22" viewBox="0 0 38 22"><path d="M13.6 3.2A7.8 7.8 0 1 0 18.2 15A6.1 6.1 0 1 1 13.6 3.2Z" fill="#e6ebf7"/><path d="M33 6.5L37.5 11L33 15.5L28.5 11Z" fill="#cfd8ec"/></svg>');
const CHOICE_ORB_LIGHT_HI = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="38" height="22" viewBox="0 0 38 22"><path d="M11 1.5L12.5 7.8L17.8 4.2L14.2 9.5L20.5 11L14.2 12.5L17.8 17.8L12.5 14.2L11 20.5L9.5 14.2L4.2 17.8L7.8 12.5L1.5 11L7.8 9.5L4.2 4.2L9.5 7.8Z" fill="#ffffff"/><path d="M33 6.2L37.8 11L33 15.8L28.2 11Z" fill="#ffffff"/></svg>');
const CHOICE_ORB_NIGHT_HI = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="38" height="22" viewBox="0 0 38 22"><path d="M13.6 3.2A7.8 7.8 0 1 0 18.2 15A6.1 6.1 0 1 1 13.6 3.2Z" fill="#ffffff"/><path d="M33 6.2L37.8 11L33 15.8L28.2 11Z" fill="#ffffff"/></svg>');

// 底沿标尺上的时相流光菱针（按时段色生成，无须伪元素占位）。
const rulerPin = (hex) => svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10"><path d="M5 1L9 5L5 9L1 5Z" fill="${hex}"/></svg>`);

const TIME_PHASES = Object.freeze({
    dawn: {
        veilRgb: '22,23,30', veilMid: '.60', veilBot: '.78',
        panelBg: 'rgba(24,25,34,.62)', sheen: 'rgba(245,224,220,.14)', choiceBg: 'rgba(24,25,34,.60)',
        ac: '#f5e2de', acRgb: '245,226,222', ac2: '#f1e5cd', thought: '#f3dfdb',
        grid: CS_STAR_GRID_DAWN, phase: CS_PHASE_MASKS.dawn, pin: rulerPin('#f5e2de'), pos: '12%', op: '.18',
    },
    day: {
        veilRgb: '19,20,26', veilMid: '.56', veilBot: '.75',
        panelBg: 'rgba(20,21,28,.58)', sheen: 'rgba(255,252,245,.15)', choiceBg: 'rgba(20,21,28,.56)',
        ac: '#f7ecd6', acRgb: '247,236,214', ac2: '#ffffff', thought: '#f2e6ce',
        grid: CS_STAR_GRID_LIGHT, phase: CS_PHASE_MASKS.day, pin: rulerPin('#f7ecd6'), pos: '32%', op: '.20',
    },
    dusk: {
        veilRgb: '18,18,25', veilMid: '.66', veilBot: '.83',
        panelBg: 'rgba(20,19,27,.66)', sheen: 'rgba(243,223,204,.13)', choiceBg: 'rgba(20,19,27,.64)',
        ac: '#f3e0ca', acRgb: '243,224,202', ac2: '#dbe0f2', thought: '#f0dcc6',
        grid: CS_STAR_GRID_LIGHT, phase: CS_PHASE_MASKS.dusk, pin: rulerPin('#f3e0ca'), pos: '52%', op: '.17',
    },
    night: {
        veilRgb: '13,14,19', veilMid: '.72', veilBot: '.88',
        panelBg: 'rgba(15,16,22,.70)', sheen: 'rgba(241,229,205,.10)', choiceBg: 'rgba(16,17,23,.68)',
        ac: '#f1e5cd', acRgb: '241,229,205', ac2: '#cfd8ec', thought: '#ece0c7',
        grid: CS_STAR_GRID_LIGHT, phase: CS_PHASE_MASKS.night, pin: rulerPin('#f1e5cd'), pos: '74%', op: '.16',
    },
    midnight: {
        veilRgb: '9,10,14', veilMid: '.80', veilBot: '.93',
        panelBg: 'rgba(11,12,17,.78)', sheen: 'rgba(207,216,236,.11)', choiceBg: 'rgba(12,13,19,.76)',
        ac: '#dce4f5', acRgb: '220,228,245', ac2: '#f1e5cd', thought: '#d8e1f4',
        grid: CS_STAR_GRID_SILVER, phase: CS_PHASE_MASKS.midnight, pin: rulerPin('#dce4f5'), pos: '92%', op: '.17',
    },
});

function phaseVarsCss(p) {
    return `--cs-veil-rgb:${p.veilRgb};--cs-veil-mid:${p.veilMid};--cs-veil-bot:${p.veilBot};--cs-panel-bg:${p.panelBg};--cs-sheen:${p.sheen};--cs-choice-bg:${p.choiceBg};--cs-ac:${p.ac};--cs-ac-rgb:${p.acRgb};--cs-ac2:${p.ac2};--cs-thought:${p.thought};--cs-grid:${p.grid};--cs-phase:${p.phase};--cs-pin:${p.pin};--cs-ruler-pos:${p.pos};--cs-star-op:${p.op};`;
}

const overlayScope = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_CHAMPAGNE}"]`;
const scope = `#igs-overlay .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_CHAMPAGNE}"]`;
const LINE_Y = 52;

// 5 层背景（自顶向下叠绘）：
// 1. 底沿时相流光菱针（left <pos> bottom 4px，必须带 left 关键字，避免四值定位失效回落 0 0 跑到顶部）
// 2. 底沿时尚标尺刻度（1px 细刻度不随 scalePx 缩窄）
// 3. 底沿香槟金收口细边线（两端渐隐，稳稳托住底边）
// 4. 姓名下沿渐隐香槟细线（仅说话态显示，旁白态为 none，绝不在顶部拉出金边）
// 5. 零毛玻璃纯净冷近黑透明渐隐纱
const DIALOG_BG = [
    'var(--cs-pin)',
    'repeating-linear-gradient(90deg,rgba(var(--cs-ac-rgb,241,229,205),.30) 0 1px,transparent 1px 42px)',
    'linear-gradient(90deg,transparent,rgba(var(--cs-ac-rgb,241,229,205),.36) 8%,rgba(var(--cs-ac-rgb,241,229,205),.36) 92%,transparent)',
    'var(--cs-horizon)',
    'linear-gradient(180deg,rgba(var(--cs-veil-rgb,13,14,19),0) 0%,rgba(var(--cs-veil-rgb,13,14,19),calc(var(--cs-veil-mid,.72) * .65)) 22%,rgba(var(--cs-veil-rgb,13,14,19),var(--cs-veil-mid,.72)) 52%,rgba(var(--cs-veil-rgb,13,14,19),var(--cs-veil-bot,.88)) 100%)',
].join(',');

const DIALOG_BG_POS = `left var(--cs-ruler-pos,74%) bottom ${sp(4)},left ${sp(28)} bottom ${sp(6)},left ${sp(28)} bottom ${sp(6)},left ${sp(86)} top ${sp(LINE_Y)},0 0`;
const DIALOG_BG_SIZE = `${sp(9)} ${sp(9)},calc(100% - ${sp(56)}) ${sp(6)},calc(100% - ${sp(56)}) 1px,calc(100% - ${sp(172)}) 1px,100% 100%`;
const DIALOG_BG_POS_MOBILE = `left var(--cs-ruler-pos,74%) bottom ${sp(4)},left ${sp(16)} bottom ${sp(6)},left ${sp(16)} bottom ${sp(6)},left ${sp(24)} top ${sp(LINE_Y)},0 0`;
const DIALOG_BG_SIZE_MOBILE = `${sp(8)} ${sp(8)},calc(100% - ${sp(32)}) ${sp(6)},calc(100% - ${sp(32)}) 1px,calc(100% - ${sp(48)}) 1px,100% 100%`;

const HORIZON_SPEAKER = 'linear-gradient(90deg,rgba(var(--cs-ac-rgb,241,229,205),.76) 0,rgba(var(--cs-ac-rgb,241,229,205),.22) 38%,rgba(var(--cs-ac-rgb,241,229,205),.04) 76%,transparent)';

const PHASE_VAR_RULES = [
    `${overlayScope}{${phaseVarsCss(TIME_PHASES.night)}}`,
    ...Object.entries(TIME_PHASES).map(([time, p]) => `${overlayScope}[data-igs-scene-time="${time}"]{${phaseVarsCss(p)}}`),
];

export const CHAMPAGNE_DIALOG_STYLE = [
    ...PHASE_VAR_RULES,
    buildDialogFrameCss(DIALOG_SKIN_CHAMPAGNE, {
        height: 204,
        text: { top: 38, speakerTop: 62, right: 86, bottom: 20, left: 86 },
        rise: 0,
        flush: true,
        frameCss: 'background-color:transparent;border:0;border-radius:0;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;isolation:isolate;',
        speakerCss: `left:86px;top:${LINE_Y - 38}px;width:max-content;max-width:calc(100% - 180px);height:32px;line-height:32px;margin:0;padding:0 0 0 26px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:none;border:0;font-size:20px;font-weight:400;letter-spacing:.18em;text-shadow:0 1px 10px rgba(0,0,0,.72);`,
        textCss: 'letter-spacing:.05em;line-height:1.9;text-shadow:0 1px 3px rgba(0,0,0,.78),0 0 1px rgba(0,0,0,.62);',
        mobilePlate: 1,
    }),
    `${scope}{--cs-horizon:${HORIZON_SPEAKER};background-image:${DIALOG_BG};background-position:${DIALOG_BG_POS};background-size:${DIALOG_BG_SIZE};background-repeat:no-repeat;}`,
    `${scope}:not([data-igs-has-speaker="1"]){--cs-horizon:none;}`,
    // 香槟顶部为全透明渐隐薄纱（姓名在 top:14px），悬浮工具栏紧贴对话框上沿（bottom:100%）不悬空飞高
    `${overlayScope}:not(.igs-toolbar-top):not(.igs-mode-embedded) #igs-ctrl-bar{bottom:100%;}`,
    // 两侧边缘向内羽化的四芒星菱格点阵（还原光夜原版剧情截图，不抢立绘和正文）
    `${scope}::before,${scope}::after{content:"";position:absolute;top:36px;bottom:14px;width:116px;pointer-events:none;z-index:0;background:var(--cs-grid) 0 0/16px 16px repeat;opacity:var(--cs-star-op,.16);}`,
    `${scope}::before{left:0;-webkit-mask:radial-gradient(ellipse 92% 76% at 0% 56%,#000 18%,transparent 78%);mask:radial-gradient(ellipse 92% 76% at 0% 56%,#000 18%,transparent 78%);}`,
    `${scope}::after{right:0;-webkit-mask:radial-gradient(ellipse 92% 76% at 100% 56%,#000 18%,transparent 78%);mask:radial-gradient(ellipse 92% 76% at 100% 56%,#000 18%,transparent 78%);}`,
    // 仅提升常规流子节点层级，绝不覆写 #igs-stats-chip / #igs-gen-strip / #igs-missed-hint 的 position:absolute
    `${scope}>:is(.igs-progress,.igs-divider,.igs-text,.igs-controls,#igs-dialog-bar){position:relative;z-index:1;}`,
    `${scope} .igs-speaker{position:absolute;z-index:2;}`,
    // 姓名左端随正文时间变形的光夜时相徽记（晨星日出→白昼太阳→晨昏日月→星夜新月→子夜残月）
    scalePx(`${scope} .igs-speaker::before{content:"";position:absolute;left:1px;top:50%;width:16px;height:16px;margin-top:-8px;background:var(--cs-ac,#f1e5cd);-webkit-mask:var(--cs-phase) center/contain no-repeat;mask:var(--cs-phase) center/contain no-repeat;filter:drop-shadow(0 0 6px rgba(var(--cs-ac-rgb,241,229,205),.55));}`),
    // 内心独白随当前时段微微流转
    `${scope} .igs-text[data-igs-text-type="thought"]{font-family:${DIALOG_FONT_WENKAI};color:var(--cs-thought,#ece0c7)!important;}`,
    // 工具栏、无描边清澈半透输入栏与珍珠白发送键
    `${scope} #igs-dialog-bar .igs-icon-btn{color:rgba(245,246,248,.72);}`,
    `${scope} #igs-dialog-bar .igs-icon-btn:hover{color:var(--cs-ac,#f1e5cd);background:rgba(255,255,255,.07);}`,
    `${scope} .igs-input{font-family:${DIALOG_FONT_NEO_XIHEI};background:rgba(var(--cs-veil-rgb,13,14,19),.62);border:0;border-radius:3px;color:#ffffff;box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-input::placeholder{color:rgba(220,224,234,.56);}`,
    `${scope} .igs-input:focus{background:rgba(var(--cs-veil-rgb,13,14,19),.84);}`,
    `${scope} .igs-send-btn{font-family:${DIALOG_FONT_NEO_XIHEI};background:rgba(247,244,238,.92);border:0;border-radius:3px;color:${CS_DAY_INK};font-weight:500;letter-spacing:.12em;box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-send-btn:hover{background:var(--cs-ac,#f1e5cd);}`,
    // 窄屏收紧两侧留白与星格宽
    `@media (max-width:640px){${scope}{background-position:${DIALOG_BG_POS_MOBILE};background-size:${DIALOG_BG_SIZE_MOBILE};}${scalePx(`${scope},${scope}[data-igs-has-speaker="1"]{padding-left:24px;padding-right:24px;}${scope}::before,${scope}::after{width:58px;opacity:.12;}${scope} .igs-speaker{left:24px;max-width:calc(100% - 48px);font-size:17px;padding-left:22px;}`)}}`,
].join('\n');

// 选项气泡：复刻《光与夜之恋》原版光夜抉择条（清澈无毛玻璃半透 + 条外太阳/弯月与骑缝菱形 + 右端四芒星点阵羽化）。
// 悬停瞬间翻转为原版光（柔香槟白）/夜（月银冷白）清透珍珠条。左侧让出 34px 空间给太阳/弯月徽记，不被滚动容器裁切。
const choiceScope = `${overlayScope} .igs-option-bubble`;
const choiceLayer = `${overlayScope} #igs-option-bubbles`;
export const CHAMPAGNE_CHOICE_STYLE = [
    `${choiceLayer}{padding-left:34px;box-sizing:border-box;}`,
    `${choiceScope}{position:relative;box-sizing:border-box;min-height:46px;padding:11px 52px 11px 28px;border:0;border-radius:4px;overflow:visible;text-align:left;letter-spacing:.06em;color:#ffffff;text-shadow:0 1px 3px rgba(0,0,0,.55);background:linear-gradient(90deg,rgba(var(--cs-ac-rgb,241,229,205),.34),rgba(255,255,255,.06) 55%,transparent) left top/100% 1px no-repeat,linear-gradient(115deg,rgba(255,255,255,.06) 0 24%,transparent 50%),var(--cs-choice-bg,rgba(16,17,23,.68));box-shadow:0 8px 22px rgba(0,0,0,.28);-webkit-backdrop-filter:none;backdrop-filter:none;transition:background .22s,color .22s,text-shadow .22s,transform .15s;}`,
    // 左侧太阳（奇数项=光）/ 弯月（偶数项=夜）+ 骑缝小菱形
    `${choiceScope}::before{content:"";position:absolute;left:-32px;top:50%;width:38px;height:22px;margin-top:-11px;pointer-events:none;background:${CHOICE_ORB_LIGHT} center/contain no-repeat;opacity:.9;transition:transform .2s,opacity .2s,filter .2s;}`,
    `${choiceScope}:nth-child(even)::before{background-image:${CHOICE_ORB_NIGHT};}`,
    // 右端向内羽化的四芒星菱格点阵
    `${choiceScope}::after{content:"";position:absolute;top:0;right:0;bottom:0;width:92px;border-radius:0 4px 4px 0;pointer-events:none;background:${CS_STAR_GRID_LIGHT} right 6px center/14px 14px repeat;opacity:.24;-webkit-mask:linear-gradient(90deg,transparent,#000 78%);mask:linear-gradient(90deg,transparent,#000 78%);transition:opacity .2s,background-image .2s;}`,
    `${choiceScope}:nth-child(even)::after{background-image:${CS_STAR_GRID_SILVER};}`,
    // 悬停：光=清透柔香槟珍珠白，夜=清透月银冷白
    `${choiceScope}:hover{background:linear-gradient(90deg,rgba(250,248,244,.90) 0%,rgba(245,239,226,.88) 72%,rgba(241,230,207,.90) 100%);color:${CS_DAY_INK};font-weight:500;text-shadow:none;}`,
    `${choiceScope}:hover::before{background-image:${CHOICE_ORB_LIGHT_HI};opacity:1;filter:drop-shadow(0 0 7px rgba(241,229,205,.88));}`,
    `${choiceScope}:hover::after{background-image:${CS_STAR_GRID_DARK};opacity:.34;}`,
    `${choiceScope}:nth-child(even):hover{background:linear-gradient(90deg,rgba(247,248,252,.90) 0%,rgba(237,240,248,.88) 72%,rgba(227,232,245,.90) 100%);color:${CS_DAY_INK};}`,
    `${choiceScope}:nth-child(even):hover::before{background-image:${CHOICE_ORB_NIGHT_HI};filter:drop-shadow(0 0 7px rgba(207,216,236,.9));}`,
    `${choiceScope}:nth-child(even):hover::after{background-image:${CS_STAR_GRID_MOON_DARK};opacity:.34;}`,
    `${choiceScope}:active{transform:translateY(1px);}`,
    `@media (max-width:640px){${choiceLayer}{padding-left:28px;}${choiceScope}{padding:10px 38px 10px 22px;}${choiceScope}::before{left:-28px;width:32px;height:19px;margin-top:-9.5px;}${choiceScope}::after{width:64px;}}`,
].join('\n');

const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const fillMix = (percent) => `color-mix(in srgb,var(--igs-hud-fill-color) ${percent}%,var(--cs-ac,#f1e5cd))`;

// 状态栏（无毛玻璃清澈半透黑薄片 + 顶沿1px微光 + 珍珠白情绪胶囊 + 纤细进度条）
export const CHAMPAGNE_HUD_THEME = Object.freeze({
    neutral: '#8c91a0',
    toast: `background:var(--cs-panel-bg,rgba(15,16,22,.76));border:0;border-radius:${s(3)};box-shadow:0 8px 20px rgba(0,0,0,.34);color:var(--cs-ac,#f1e5cd);-webkit-backdrop-filter:none;backdrop-filter:none;`,
    panel: `background:linear-gradient(90deg,rgba(var(--cs-ac-rgb,241,229,205),.52),rgba(var(--cs-ac-rgb,241,229,205),.08) 70%,transparent) left top/100% 1px no-repeat,linear-gradient(120deg,var(--cs-sheen,rgba(241,229,205,.1)) 0 28%,transparent 56%),var(--cs-panel-bg,rgba(15,16,22,.70));border:0;border-radius:${s(4)};box-shadow:0 10px 26px rgba(0,0,0,.32);-webkit-backdrop-filter:none;backdrop-filter:none;`,
    ink: '#f5f6f8',
    emotion: `padding:${s(2)} ${s(10)} ${s(2)} ${s(18)};border:0;border-radius:999px;background:rgba(247,244,238,.92);color:${CS_DAY_INK};font-weight:500;letter-spacing:.1em;position:relative;text-shadow:none;`,
    emotionBefore: `content:"";position:absolute;left:${s(7)};top:50%;width:${s(6)};height:${s(6)};margin-top:${s(-3)};background:${CS_DAY_INK};-webkit-mask:${CS_SPARK_MASK} center/contain no-repeat;mask:${CS_SPARK_MASK} center/contain no-repeat;`,
    avatar: 'filter:drop-shadow(0 0 1px rgba(241,229,205,.72));',
    badge: `content:"";position:absolute;right:${s(-2)};bottom:${s(-2)};width:${s(9)};height:${s(9)};background:var(--cs-ac,#f1e5cd);-webkit-mask:${CS_SPARK_MASK} center/contain no-repeat;mask:${CS_SPARK_MASK} center/contain no-repeat;pointer-events:none;`,
    placeholder: 'background:rgba(24,25,34,.82);box-shadow:inset 0 0 0 1px rgba(241,229,205,.5);color:#f1e5cd;',
    placeholderSvg: 'stroke:#f1e5cd;stroke-width:1.2;',
    track: `height:${s(2)};border:0;border-radius:999px;background:rgba(255,255,255,.16);`,
    fill: `background:linear-gradient(90deg,${fillMix(72)},#ffffff) !important;border-radius:999px;`,
    value: 'font-weight:400;color:var(--cs-ac,#f1e5cd);',
});

// 纵向阅读模式专属样式：
// 姓名彻底去掉横线（不与水墨武侠撞车），改为左端随正文时间变形的「光夜时相徽记」+ 右端极淡四芒星小点阵淡出。
const LOG_OV = `#igs-overlay[data-igs-log-skin="${DIALOG_SKIN_CHAMPAGNE}"]`;
const LOG = `${LOG_OV} #igs-log`;
export const CHAMPAGNE_LOG_READER_STYLE = [
    `${LOG_OV}{${phaseVarsCss(TIME_PHASES.night)}}`,
    ...Object.entries(TIME_PHASES).map(([time, p]) => `${LOG_OV}[data-igs-scene-time="${time}"]{${phaseVarsCss(p)}}`),
    `${LOG} .igs-log-name{display:inline-flex;align-items:center;gap:7px;font-family:${DIALOG_FONT_NEO_ZHISONG};color:var(--cs-ac,#f1e5cd);letter-spacing:.16em;}`,
    `${LOG} .igs-log-name::before{content:"";width:12px;height:12px;flex:none;background:var(--cs-ac,#f1e5cd);-webkit-mask:var(--cs-phase) center/contain no-repeat;mask:var(--cs-phase) center/contain no-repeat;}`,
    `${LOG} .igs-log-name::after{content:"";width:32px;height:12px;flex:none;background:var(--cs-grid) left center/10px 10px repeat;opacity:.38;-webkit-mask:linear-gradient(90deg,#000,transparent);mask:linear-gradient(90deg,#000,transparent);}`,
    `${LOG_OV}:not([data-igs-click-wait-glyph]) #igs-log .igs-log-row.is-narr .igs-log-text::before{width:.76em;height:.76em;margin-right:.52em;vertical-align:-.02em;background:var(--cs-ac,#f1e5cd);-webkit-mask:${CS_SPARK_MASK} center/contain no-repeat;mask:${CS_SPARK_MASK} center/contain no-repeat;}`,
    `${LOG} .igs-log-row.is-thought .igs-log-text{font-family:${DIALOG_FONT_WENKAI};color:var(--cs-thought,#ece0c7);}`,
].join('\n');
