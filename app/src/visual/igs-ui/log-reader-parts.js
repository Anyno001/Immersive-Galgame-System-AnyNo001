import { GORE_REGISTRY_VALUES } from './dialog-theme-horror-blood.js';
import { MONITOR_LOG_PARTS } from './dialog-theme-horror-monitor.js';
import { WARD_LOG_READER_PART } from './dialog-theme-horror-ward.js';
import { YK_STAR_PATH } from './dialog-theme-yume-kawaii.js';

// 窄屏阅读模式逐皮肤部件：头像框、姓名牌、行间与换场景分割线、情绪胶囊。全部实色，图形为内联 SVG data URL。
// 选择器带皮肤 id，排在 getLogFrameStyleText 之后覆盖；破框头像不画角饰。数值集中在 SPECS 规格表。

// ---- 小图形（24x24 画布，颜色由皮肤传入）----
// 窄屏皮肤部件用的小图形：每个函数返回一段 SVG，颜色由皮肤传入（全部实色）。24x24 画布，显示尺寸由调用处决定。
const wrap = (w, h, body) => `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`;
const sq = (body) => wrap(24, 24, body);
const asUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const M = {
    // 四芒星（魔法）
    spark: (c) => sq(`<path d='M12 2C12.8 8 16 11.2 22 12C16 12.8 12.8 16 12 22C11.2 16 8 12.8 2 12C8 11.2 11.2 8 12 2Z' fill='${c}'/>`),
    // 空心菱形（西式古典）
    diamond: (c) => sq(`<path d='M12 3.5L20.5 12L12 20.5L3.5 12Z' fill='none' stroke='${c}' stroke-width='2'/>`),
    // 实心小菱形
    diamondFill: (c) => sq(`<path d='M12 4L19 12L12 20L5 12Z' fill='${c}'/>`),
    // 空心小圆（优雅欧式）
    ring: (c) => sq(`<circle cx='12' cy='12' r='6' fill='none' stroke='${c}' stroke-width='2'/>`),
    // 珍珠（深海人鱼）
    pearl: (c) => sq(`<circle cx='12' cy='12' r='8' fill='${c}'/><circle cx='9.2' cy='9.2' r='2.4' fill='#ffffff'/>`),
    // 实心圆点
    dot: (c) => sq(`<circle cx='12' cy='12' r='6' fill='${c}'/>`),
    // 印章方块（日式、仙侠）
    seal: (c) => sq(`<rect x='4' y='4' width='16' height='16' rx='2' fill='${c}'/>`),
    // 三峰远山（青绿山水）
    peaks: (c) => sq(`<path d='M1.5 18.5L7.5 9L11.5 14.5L16 7L22.5 18.5' fill='none' stroke='${c}' stroke-width='1.8' stroke-linejoin='round' stroke-linecap='round'/>`),
    // 弦月（水墨武侠）
    moon: (c) => sq(`<path d='M15.5 3.2A9.2 9.2 0 1 0 15.5 20.8A7.4 7.4 0 1 1 15.5 3.2Z' fill='${c}'/>`),
    // 叶片（植物咖啡）
    leaf: (c) => sq(`<path d='M4 20C4 10 10 4 20 4C20 14 14 20 4 20Z' fill='${c}'/>`),
    // 路标圈（冒险旅途）
    waypoint: (c) => sq(`<circle cx='12' cy='12' r='6.5' fill='none' stroke='${c}' stroke-width='2.2'/><circle cx='12' cy='12' r='2' fill='${c}'/>`),
    // 叉（冒险旅途：藏宝标记）
    cross: (c) => sq(`<path d='M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5' stroke='${c}' stroke-width='2.4' stroke-linecap='round'/>`),
    // 四个小方块（温暖绘本）
    quad: (c) => sq(`<rect x='3' y='3' width='8' height='8' fill='${c}'/><rect x='13' y='3' width='8' height='8' fill='${c}'/><rect x='3' y='13' width='8' height='8' fill='${c}'/><rect x='13' y='13' width='8' height='8' fill='${c}'/>`),
    // 浆果（童话小镇）
    berry: (c, g) => sq(`<circle cx='12' cy='14.5' r='7' fill='${c}'/><path d='M12 8.5C12 5.2 14 3.2 18 3.2C18 6.6 15.6 8.6 12 8.5Z' fill='${g}'/>`),
    // 小爱心（超可爱粉）
    heart: (c) => sq(`<path d='M12 21C4 15 2.5 10.5 2.5 8A5 5 0 0 1 12 6.5A5 5 0 0 1 21.5 8C21.5 10.5 20 15 12 21Z' fill='${c}'/>`),
    // 眼（褪色病历）
    eye: (c) => sq(`<path d='M1.5 12C6 5.5 18 5.5 22.5 12C18 18.5 6 18.5 1.5 12Z' fill='none' stroke='${c}' stroke-width='2' stroke-linejoin='round'/><circle cx='12' cy='12' r='3.4' fill='${c}'/>`),
    // 血滴（血色噩梦）
    drop: (c) => sq(`<path d='M12 2C12 2 5.5 10.5 5.5 15A6.5 6.5 0 0 0 18.5 15C18.5 10.5 12 2 12 2Z' fill='${c}'/>`),
    // 准星（全息投影）
    reticle: (c) => sq(`<circle cx='12' cy='12' r='5.5' fill='none' stroke='${c}' stroke-width='1.8'/><path d='M12 1.5V7M12 17V22.5M1.5 12H7M17 12H22.5' stroke='${c}' stroke-width='1.8'/>`),
    // 短横条（全息分割线中段、废土名牌竖条）
    barH: (c) => wrap(24, 6, `<rect x='0' y='2' width='24' height='2' fill='${c}'/>`),
    barV: (c) => wrap(6, 24, `<rect x='1' y='3' width='3' height='18' fill='${c}'/>`),
    // 彩旗三面（童话小镇）
    bunting: (a, b, c) => wrap(33, 10, `<path d='M0 0H10L5 9.5Z' fill='${a}'/><path d='M11.5 0H21.5L16.5 9.5Z' fill='${b}'/><path d='M23 0H33L28 9.5Z' fill='${c}'/>`),
    // 网点渐变（黑白漫画）：中间大两边小
    halftone: (c) => wrap(44, 12, `<circle cx='5' cy='6' r='.9' fill='${c}'/><circle cx='12' cy='6' r='1.6' fill='${c}'/><circle cx='22' cy='6' r='2.6' fill='${c}'/><circle cx='32' cy='6' r='1.6' fill='${c}'/><circle cx='39' cy='6' r='.9' fill='${c}'/>`),
    // 三色 ××× 记号（日间简约：珊瑚朱红 / 暖象牙灰 / 鼠尾草灰绿）
    trioX: () => wrap(32, 10, `<path d='M2 2L8 8M8 2L2 8' stroke='#df755d' stroke-width='1.6' stroke-linecap='square'/><path d='M13 2L19 8M19 2L13 8' stroke='#9d998d' stroke-width='1.6' stroke-linecap='square'/><path d='M24 2L30 8M30 2L24 8' stroke='#9cb58e' stroke-width='1.6' stroke-linecap='square'/>`),
    // 复古和梅/花菱（复古日式：弁柄朱花菱 + 古金点蕊）
    hanabishi: (c, g) => sq(`<path d='M12 2.5L15 9L21.5 12L15 15L12 21.5L9 15L2.5 12L9 9Z' fill='${c}'/><path d='M12 8.2L15.8 12L12 15.8L8.2 12Z' fill='${g}'/>`),
    // 战术双斜杠（废土锈铁：琥珀黄 + 锈橙斜杠）
    hazardSlash: (a, b) => wrap(22, 10, `<path d='M2 9L6.5 1H9.5L5 9Z' fill='${a}'/><path d='M9.5 9L14 1H16.8L12.3 9Z' fill='${b}'/><rect x='17.5' y='3.5' width='3' height='3' fill='${a}'/>`),
    // 小面包（面包日记）
    bread: (c, ink = '#4a2817') => sq(`<path d='M3.5 11.5c0-4 3.4-6.5 8.5-6.5s8.5 2.5 8.5 6.5c0 1.5-.5 2.6-1 3.5.3 2.5-1.3 5-7.5 5s-7.8-2.5-7.5-5c-.5-.9-1-2-1-3.5Z' fill='${c}' stroke='${ink}' stroke-width='2.1' stroke-linejoin='round'/><circle cx='9.5' cy='12.5' r='1.2' fill='${ink}'/><circle cx='14.5' cy='12.5' r='1.2' fill='${ink}'/>`),
    // 三个圆点（超可爱粉：蚂蚁线圆点）
    dots3: (c) => wrap(26, 8, `<circle cx='4' cy='4' r='2.2' fill='${c}'/><circle cx='13' cy='4' r='2.2' fill='${c}'/><circle cx='22' cy='4' r='2.2' fill='${c}'/>`),
};

// ---- 22 套皮肤规格：ring 头像框 / r 圆角 / orn 角饰 / name 姓名牌 / row 行间线 / scene 换场景线 / chip 情绪胶囊 ----

const fade = (c) => `linear-gradient(90deg,${c},transparent)`;

// 魔法星夜两种配色共用：底色近黑，装饰取学院色 / 墨夜自定义色（reader-dom-render 写在 #igs-overlay 上的 --igs-ma-metal）。
const MAGIC_METAL = 'var(--igs-ma-metal,#cfd5f2)';
const MAGIC_LOG = {
    ring: `inset 0 0 0 1px ${MAGIC_METAL}`,
    r: 6,
    row: { line: 'fade', c: '#32333f' },
    scene: { tint: MAGIC_METAL, m: { svg: M.spark('#000'), w: 9, h: 9 } },
    chip: { r: 99, ink: MAGIC_METAL },
    card: '#20212c',
};

const SPECS = {
    'gradient-veil': {
        ring: 'inset 0 0 0 1px #4a4752',
        name: { ul: { bg: fade('#8a8594'), w: '100%', h: 1 } },
        row: { line: 'fade', c: '#3c3a44' },
        scene: { line: 'fade', c: '#3c3a44' },
        chip: { r: 99 },
    },
    default: {
        ring: 'inset 0 0 0 1px #4a4a50, inset 0 1px 0 #5c5c63',
        name: { plate: { r: 6, bg: '#2c2c2f', px: 7 } },
        row: { line: 'solid', c: '#38383c' },
        scene: { line: 'solid', c: '#38383c' },
        chip: { r: 6 },
    },
    'western-classic': {
        ring: 'inset 0 0 0 1px #d9bc82, 0 0 0 3px #0d1412, 0 0 0 4px #2c3a35',
        r: 2,
        row: { line: 'fade', c: '#32423c', m: { svg: M.diamondFill('#d9bc82'), w: 8, h: 8 }, gap: 8 },
        scene: { line: 'fade', c: '#3a4c45', m: { svg: M.diamond('#ebd7a9'), w: 10, h: 10 } },
        chip: { r: 2, bg: '#14201c', ink: '#ebd7a9' },
    },
    'elegant-european': {
        ring: 'inset 0 0 0 1px #dfd3bc, 0 0 0 3px #0e0e11, 0 0 0 4px rgba(216,205,184,.28)',
        r: 2,
        row: { line: 'fade', c: '#3a3730', m: { svg: M.diamond('#dfd3bc'), w: 8, h: 8 }, gap: 8 },
        scene: { line: 'fade', c: '#4a453c', m: { svg: M.ring('#f3efe6'), w: 9, h: 9 } },
        chip: { r: 0, bg: '#19191d', ink: '#f0ece4' },
    },
    'magic-academy': MAGIC_LOG,
    'magic-academy-obsidian': MAGIC_LOG,
    'mermaid-deep': {
        ring: 'inset 0 0 0 1px color-mix(in srgb,var(--igs-mm-line,#dce8fc) 66%,transparent), 0 0 10px color-mix(in srgb,var(--igs-mm-iris-b,#92e4f8) 22%,transparent)',
        r: 12,
        row: { line: 'fade', c: 'color-mix(in srgb,var(--igs-mm-line,#dce8fc) 26%,transparent)', m: { svg: M.pearl('#e8f2ff'), w: 8, h: 8 }, gap: 8 },
        scene: { tint: 'var(--igs-mm-line,#dce8fc)', m: { svg: M.pearl('#000'), w: 8, h: 8 } },
        chip: { r: 99, bg: 'color-mix(in srgb,var(--igs-mm-veil,#09193a) 84%,transparent)', ink: 'var(--igs-mm-hi,#f8fbff)' },
    },
    'luminous-folio': {
        ring: 'inset 0 0 0 1px #3861ad',
        r: 2,
        row: { line: 'fade', c: '#9aa8c2', m: { svg: M.diamond('#3861ad'), w: 9, h: 9 }, gap: 8 },
        scene: { line: 'fade', c: '#9aa8c2', m: { svg: M.diamond('#3861ad'), w: 10, h: 10 } },
        chip: { r: 2, bg: '#d6e2f5', ink: '#1c3870' },
    },
    'champagne-star': {
        ring: 'inset 0 0 0 1px rgba(241,229,205,.55)',
        r: 4,
        row: { line: 'fade', c: '#2b2d38', m: { svg: M.diamond('#f1e5cd'), w: 8, h: 8 }, gap: 8 },
        scene: { line: 'fade', c: '#383a47', m: { svg: M.diamond('#f1e5cd'), w: 9, h: 9 } },
        chip: { r: 99, bg: '#f7f4ee', ink: '#17181d' },
    },
};
Object.assign(SPECS, {
    'retro-japanese': {
        ring: 'inset 0 0 0 1.5px #2a1f1a, 0 0 0 3px #f4ebda, 0 0 0 4px #b88b42',
        r: 1,
        orn: { svg: M.seal('#9c2c23'), w: 8, h: 8, at: 'right:-3px;bottom:-3px' },
        name: { ul: { bg: 'linear-gradient(90deg,#9c2c23,#b88b42 52%,transparent)', h: 1.5 }, ulPad: 3 },
        row: { line: 'double', c: '#cbb590', m: { svg: M.hanabishi('#9c2c23', '#f4ebda'), w: 10, h: 10 }, gap: 8 },
        scene: { line: 'double', c: '#b88b42', w: 46, m: { svg: M.hanabishi('#9c2c23', '#f4ebda'), w: 11, h: 11 } },
        chip: { r: 1, bg: '#f1e1ce', ink: '#9c2c23' },
    },
    'qinglv-shanshui': {
        ring: 'inset 0 0 0 1px #245272, 0 0 0 2px #f3efe3, 0 0 0 3px rgba(194,156,88,.55)',
        r: 2,
        orn: { svg: M.seal('#b43a2a'), w: 8, h: 8, at: 'right:-3px;bottom:-3px' },
        row: { line: 'fade', c: '#b8cac3', m: { svg: M.peaks('#3c8270'), w: 20, h: 10 }, gap: 8 },
        scene: { line: 'fade', c: '#b8cac3', m: { svg: M.peaks('#245272'), w: 18, h: 9 } },
        chip: { r: 2, bg: '#dde6df', ink: '#245272' },
    },
    'xianxia-ink': {
        ring: 'inset 0 0 0 1px #5a5a56',
        r: 0,
        orn: { svg: M.seal('#b8432f'), w: 8, h: 8, at: 'right:-3px;bottom:-3px' },
        name: { ul: { bg: 'linear-gradient(90deg,#7fa8b0,transparent)', h: 1 }, ulPad: 4 },
        row: { lens: true, c: '#3e3d3a' },
        scene: { line: 'fade', c: '#4a4946' },
        chip: { r: 2, bg: '#2a2a29', ink: '#9fc0c8' },
    },
    'wuxia-ink': {
        ring: 'inset 0 0 0 1px #6a6862',
        r: 2,
        row: { line: 'fade', c: '#3a3935', m: { svg: M.moon('#ece7dd'), w: 10, h: 10 }, gap: 8 },
        scene: { line: 'fade', c: '#4a4944', m: { svg: M.moon('#ece7dd'), w: 10, h: 10 } },
        chip: { r: 99, bg: '#2c2c2b', ink: '#ece7dd' },
    },
    'adventure-journey': {
        ring: 'inset 0 0 0 1px #a07a42, 0 0 0 3px #f4eee3, 0 0 0 4px #c8b288',
        r: 3,
        row: { line: 'fade', c: '#c4ae86', m: { svg: M.waypoint('#a07a42'), w: 10, h: 10 }, gap: 8 },
        scene: { line: 'fade', c: '#b59a68', w: 46, m: { svg: M.cross('#27394c'), w: 10, h: 10 } },
        chip: { r: 2, bg: '#27394c', ink: '#fbf7ef' },
    },
    'plant-coffee': {
        ring: 'inset 0 0 0 1px #85af4d',
        r: 14,
        orn: { svg: M.leaf('#85af4d'), w: 14, h: 14, at: 'left:-4px;top:-4px', rot: -12 },
        name: { ul: { bg: '#85af4d', w: '18px', h: 2 }, ulPad: 3 },
        row: { line: 'fade', c: '#d8cbb8' },
        scene: { line: 'fade', c: '#d8cbb8', m: { svg: M.leaf('#7ea84c'), w: 11, h: 11 } },
        chip: { r: 8, bg: '#e5eed6', ink: '#5b7e2f' },
    },
    'bread-diary': {
        ring: 'inset 0 0 0 2.2px #4a2817, 0 0 0 2.5px #fff5e1, 0 4px 10px rgba(88,38,12,.14)',
        r: 15,
        orn: { svg: M.bread('#e59c44'), w: 15, h: 14, at: 'right:-5px;bottom:-4px', rot: 8 },
        name: { ul: { bg: '#e89c36', w: '100%', h: 2.5 }, ulPad: 2 },
        row: { line: 'dash', c: '#d9b584' },
        scene: { line: 'dash', c: '#c89b62', w: 46, m: { svg: M.bread('#e59c44'), w: 16, h: 15 } },
        chip: { r: 99, bg: '#fad8cf', ink: '#9b2a24' },
    },
    'warm-picturebook': {
        ring: 'inset 0 0 0 1.5px #4f4a45',
        r: 12,
        row: { line: 'dash', c: '#d9c49f' },
        scene: { line: 'dash', c: '#d9c49f', w: 44 },
        chip: { r: 8, bg: '#f4dfb8', ink: '#4f4a45' },
    },
    'fairy-tale': {
        ring: 'inset 0 0 0 1.4px rgba(115,141,76,.46), 0 0 0 2.5px #f9f5e8',
        r: 12,
        row: { line: 'fade', c: '#d8dfc4', m: { svg: M.bunting('#f0a497', '#95b26b', '#e6b44d'), w: 33, h: 10 }, gap: 8 },
        scene: { line: 'fade', span: 64, c: '#d8dfc4', m: { svg: M.bunting('#f0a497', '#95b26b', '#e6b44d'), w: 33, h: 10 } },
        chip: { r: 99, bg: '#f5e2da', ink: '#b84c40' },
    },
});
const BR = (c) => ['0 0', '100% 0', '0 100%', '100% 100%'].map((p, i) => (i % 2 ? [`linear-gradient(${c},${c}) ${p}/7px 1px no-repeat`, `linear-gradient(${c},${c}) ${p}/1px 7px no-repeat`] : [`linear-gradient(${c},${c}) ${p}/7px 1px no-repeat`, `linear-gradient(${c},${c}) ${p}/1px 7px no-repeat`])).flat().join(',');
const RV = (c) => ['2px 2px', 'calc(100% - 2px) 2px', '2px calc(100% - 2px)', 'calc(100% - 2px) calc(100% - 2px)'].map((p) => `radial-gradient(circle at ${p},${c} 0 1.4px,transparent 1.6px)`).join(',');
Object.assign(SPECS, {
    'day-minimal': {
        ring: 'inset 0 0 0 1px #252830',
        r: 0,
        name: { ul: { bg: 'linear-gradient(90deg,#df755d 0 14px,#ebe4d2 14px 24px,#9cb58e 24px 34px,transparent 34px)', w: '36px', h: 2 }, ulPad: 3 },
        row: { line: 'fade', c: '#d4d8e0', m: { svg: M.trioX(), w: 32, h: 10 }, gap: 8 },
        scene: { line: 'fade', span: 68, c: '#c8cdd6', m: { svg: M.trioX(), w: 32, h: 10 } },
        chip: { r: 0, bg: '#252830', ink: '#f7f5f0', px: 9 },
    },
    'black-white-manga': {
        ring: 'inset 0 0 0 1.5px #141518',
        r: 0,
        name: { ul: { bg: '#141518', h: 2.5 }, ulPad: 3 },
        row: { line: 'fade', c: '#141518', m: { svg: M.halftone('#141518'), w: 44, h: 12 }, gap: 6 },
        scene: { line: 'fade', span: 64, c: '#141518', m: { svg: M.halftone('#141518'), w: 44, h: 12 } },
        chip: { r: 0, bg: '#141518', ink: '#fcfaf6', clip: 'polygon(7% 0,100% 0,93% 100%,0 100%)', px: 12 },
    },
    'cute-pink': {
        ring: 'inset 0 0 0 1px #f29ab8, 0 0 0 3px #fff5f8, 0 0 0 4px #87ddd1',
        r: 12,
        row: { line: 'dotsfit', c: '#f2b8cd', m: { svg: M.heart('#f27da4'), w: 10, h: 10 }, gap: 9 },
        scene: { line: 'dotsfit', c: '#9fdcd3', w: 40, gap: 8, m: { svg: M.heart('#f27da4'), w: 11, h: 11 } },
        chip: { r: 7, bg: '#effcf9', ink: '#2f998b' },
    },
    'horror-psych': {
        ring: 'inset 0 0 0 1px #b9a3bd',
        r: 0,
        row: { line: 'stitch', c: '#c9b3c9' },
        scene: { line: 'stitch', c: '#c9b3c9', w: 44 },
        chip: { r: 0, bg: '#eadbe6', ink: '#7a5fb0' },
    },
    'horror-gore': {
        ring: GORE_REGISTRY_VALUES.logReader.ring,
        r: 0,
        orn: { svg: M.drop(GORE_REGISTRY_VALUES.logReader.dropColor), w: 9, h: 11, at: 'left:3px;bottom:-5px' },
        name: { plate: { r: 0, bg: GORE_REGISTRY_VALUES.logReader.plate, px: 6 } },
        row: { line: 'fade', c: GORE_REGISTRY_VALUES.logReader.line, m: { svg: M.drop(GORE_REGISTRY_VALUES.logReader.dropColor), w: 8, h: 10 }, gap: 8 },
        scene: { line: 'fade', c: GORE_REGISTRY_VALUES.logReader.line, m: { svg: M.drop(GORE_REGISTRY_VALUES.logReader.dropColor), w: 8, h: 10 } },
        chip: { r: 0, bg: GORE_REGISTRY_VALUES.logReader.chip.bg, ink: GORE_REGISTRY_VALUES.logReader.chip.ink },
    },
    'horror-monitor': MONITOR_LOG_PARTS,
    'horror-ward': WARD_LOG_READER_PART,
    'scifi-holo': {
        ring: 'inset 0 0 0 1px #1f4a66',
        r: 2,
        orn: { css: `inset:-3px;background:${BR('#78e8ff')};` },
        row: { line: 'fade', c: '#1d3a58', m: { svg: M.barH('#78e8ff'), w: 18, h: 6 }, gap: 6 },
        scene: { line: 'fade', c: '#1d3a58', m: { svg: M.barH('#78e8ff'), w: 18, h: 6 } },
        chip: { r: 0, bg: '#143049', ink: '#8fdcf0', clip: 'polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px)' },
    },
    'wasteland-rust': {
        ring: 'inset 0 0 0 1px rgba(214,198,166,.46), 0 0 0 3px #181716, 0 0 0 4px rgba(214,198,166,.22)',
        r: 1,
        orn: { css: `inset:-3px;background:${BR('#e3ae2f')};` },
        row: { line: 'fade', c: '#46423a', m: { svg: M.hazardSlash('#e3ae2f', '#c86332'), w: 22, h: 10 }, gap: 8 },
        scene: { line: 'fade', span: 64, c: '#544e44', m: { svg: M.hazardSlash('#e3ae2f', '#c86332'), w: 22, h: 10 } },
        chip: { r: 0, bg: '#2b2824', ink: '#e3ae2f', clip: 'polygon(0 0,calc(100% - 5px) 0,100% 5px,100% 100%,5px 100%,0 calc(100% - 5px))', px: 10 },
    },
    // 可盐可甜：白边头像外一圈冰蓝，行间与换场景用冰蓝圆点线，中间缀一颗五角星。
    // 圆点线用 dotsfit：只画在星两侧给定的宽度内，星与圆点之间留出空隙（普通 dots 会铺满整行、从星底下穿过去）。
    'yume-kawaii': {
        ring: 'inset 0 0 0 1.5px #c3d1e4, 0 0 0 2px #ffffff, 0 0 0 3.5px #d4dfec',
        r: 14,
        row: { line: 'dotsfit', c: '#c9d6e8', m: { svg: sq(`<path d='${YK_STAR_PATH}' fill='#9db4d6'/>`), w: 10, h: 10 }, gap: 9 },
        scene: { line: 'dotsfit', c: '#c9d6e8', w: 40, gap: 8, m: { svg: sq(`<path d='${YK_STAR_PATH}' fill='#e9a6c0'/>`), w: 11, h: 11 } },
        chip: { r: 99, bg: '#dfe8f4', ink: '#6f88ad' },
    },
});


// ---- 规格转 CSS ----

const posOf = (side) => (side === 'l' ? '0' : '100%');

// 一段线：side 为线所在的一侧（l 左，r 右），w 为线长表达式。返回高度与背景层。
function lineLayers(kind, c, side, w = '100%') {
    const x = posOf(side);
    switch (kind) {
    case 'solid': return { h: 1, list: [`linear-gradient(${c},${c}) ${x} 50%/${w} 1px no-repeat`] };
    case 'double': return { h: 5, list: [`linear-gradient(${c},${c}) ${x} 0/${w} 1px no-repeat`, `linear-gradient(${c},${c}) ${x} 4px/${w} 1px no-repeat`] };
    case 'dots': return { h: 3, list: [`radial-gradient(circle,${c} 1px,transparent 1.4px) 0 50%/7px 3px repeat-x`] };
    // 同样的圆点，但只铺在 side / w 给定的那一段里（SVG 图案平铺在背景框内），中间图形两侧能留出空隙。
    case 'dotsfit': return { h: 3, list: [`${asUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='100%' height='3'><defs><pattern id='d' width='7' height='3' patternUnits='userSpaceOnUse'><circle cx='3.5' cy='1.5' r='1.1' fill='${c}'/></pattern></defs><rect width='100%' height='3' fill='url(#d)'/></svg>`)} ${x} 50%/${w} 3px no-repeat`] };
    case 'dash': return { h: 1, list: [`repeating-linear-gradient(90deg,${c} 0 5px,transparent 5px 9px) ${x} 50%/${w} 1px no-repeat`] };
    case 'stitch': return { h: 1, list: [`repeating-linear-gradient(90deg,${c} 0 3px,transparent 3px 7px) ${x} 50%/${w} 1px no-repeat`] };
    default: return { h: 1, list: [`linear-gradient(90deg,${side === 'l' ? `transparent,${c}` : `${c},transparent`}) ${x} 50%/${w} 1px no-repeat`] };
    }
}

// 行间分割线（替换原来的虚线）。
function rowCss(S, r) {
    const sel = `${S} .igs-log-row+.igs-log-row::before`;
    if (r.lens) return `${sel}{border-top:0;left:12%;right:12%;height:2px;background:${r.c};clip-path:ellipse(50% 50% at 50% 50%);}`;
    if (!r.m) {
        const L = lineLayers(r.line, r.c, 'l');
        return `${sel}{border-top:0;height:${L.h}px;background:${L.list.join(',')};}`;
    }
    const gap = r.gap ?? 6;
    const w = `calc(50% - ${r.m.w / 2 + gap}px)`;
    const L = lineLayers(r.line, r.c, 'l', w);
    const R = lineLayers(r.line, r.c, 'r', w);
    return `${sel}{border-top:0;top:-${Math.round(r.m.h / 2)}px;height:${r.m.h}px;background:${[`${asUrl(r.m.svg)} 50% 50%/${r.m.w}px ${r.m.h}px no-repeat`, ...L.list, ...R.list].join(',')};}`;
}

// 换场景分割线：文字两侧各一段线，靠文字一端可带小图形。
function sceneCss(S, s) {
    const sel = `${S} .igs-log-scene::`;
    if (!s.m) {
        const L = lineLayers(s.line, s.c, 'l');
        const R = lineLayers(s.line, s.c, 'r');
        return `${sel}before,${sel}after{border-top:0;width:${s.w || 46}px;height:${L.h}px;}\n${sel}before{background:${L.list.join(',')};}\n${sel}after{background:${R.list.join(',')};}`;
    }
    const wd = s.span || 46 + s.m.w;
    const lw = `calc(100% - ${s.m.w + (s.gap ?? 5)}px)`;
    if (s.tint) {
        const m = asUrl(s.m.svg);
        const mask = (side, at) => [`${m} ${at} 50%/${s.m.w}px ${s.m.h}px no-repeat`, ...lineLayers('fade', '#000', side, lw).list].join(',');
        return `${sel}before,${sel}after{border-top:0;width:${wd}px;height:${s.m.h}px;background:${s.tint};}\n${sel}before{-webkit-mask:${mask('l', '100%')};mask:${mask('l', '100%')};}\n${sel}after{-webkit-mask:${mask('r', '0')};mask:${mask('r', '0')};}`;
    }
    const L = lineLayers(s.line, s.c, 'l', lw);
    const R = lineLayers(s.line, s.c, 'r', lw);
    const m = asUrl(s.m.svg);
    return `${sel}before,${sel}after{border-top:0;width:${wd}px;height:${s.m.h}px;}\n${sel}before{background:${[`${m} 100% 50%/${s.m.w}px ${s.m.h}px no-repeat`, ...L.list].join(',')};}\n${sel}after{background:${[`${m} 0 50%/${s.m.w}px ${s.m.h}px no-repeat`, ...R.list].join(',')};}`;
}

const maskBox = (svg, w, h) => `background:${asUrl(svg)} center/contain no-repeat;width:${w}px;height:${h}px;`;

// 头像角饰：贴在头像一角，破框时不画（破框的 ::after 已被框线占用）。
function ornCss(S, o) {
    const sel = `${S}:not([data-shape="break"]) .igs-log-av:not(.is-letter)::after`;
    if (o.css) return `${sel}{content:"";position:absolute;pointer-events:none;z-index:2;${o.css}}`;
    return `${sel}{content:"";position:absolute;pointer-events:none;z-index:2;${o.at};${maskBox(o.svg, o.w, o.h)}${o.rot ? `transform:rotate(${o.rot}deg);` : ''}}`;
}

// 姓名牌：小图形、下划线、尾线、底板，都只加在名字 b 元素上，不盖住名字。
function nameCss(S, n) {
    const out = [];
    const b = `${S} .igs-log-name>b`;
    if (n.ul) out.push(`${b}{padding-bottom:${n.ulPad ?? 3}px;background:${n.ul.bg} 0 100%/${n.ul.w || '100%'} ${n.ul.h}px no-repeat;}`);
    if (n.tail) out.push(`${b}::after{content:"";display:inline-block;width:${n.tail.w}px;height:1px;margin-left:8px;vertical-align:middle;background:linear-gradient(90deg,${n.tail.c},${n.tail.to || 'transparent'});}`);
    if (n.plate) out.push(`${b}{padding:1px ${n.plate.px ?? 8}px;border-radius:${n.plate.r}px;background:${n.plate.bg};}`);
    return out.join('\n');
}

// 情绪胶囊：圆角、底色、字色、切角、前置小图形。
function chipCss(S, c) {
    const out = [];
    const rules = [];
    if (c.r !== undefined) rules.push(`border-radius:${c.r}px`);
    if (c.bg) rules.push(`background:${c.bg}`);
    if (c.ink) rules.push(`color:${c.ink}`);
    if (c.clip) rules.push(`clip-path:${c.clip}`);
    if (c.px) rules.push(`padding:0 calc(${c.px}px * var(--igs-log-mk))`);
    if (rules.length) out.push(`${S} .igs-log-chip{${rules.join(';')};}`);
    if (c.m) out.push(`${S} .igs-log-chip::before{content:"";flex:none;width:calc(${c.m.s}px * var(--igs-log-mk));height:calc(${c.m.s}px * var(--igs-log-mk));margin-right:calc(4px * var(--igs-log-mk));background:${asUrl(c.m.svg)} center/contain no-repeat;}`);
    return out.join('\n');
}


let cache = '';
export function logPartsStyleText() {
    if (cache) return cache;
    const out = [];
    for (const [id, s] of Object.entries(SPECS)) {
        const S = `#igs-overlay[data-igs-log-skin="${id}"] #igs-log`;
        const parts = [];
        parts.push(`${S} .igs-log-av:not(.is-letter),${S} .igs-log-av.is-letter{box-shadow:${s.ring};}`);
        parts.push(`${S}[data-shape="break"] .igs-log-av:not(.is-letter){box-shadow:none;}`);
        if (s.r !== undefined) parts.push(`${S}:not([data-shape]) .igs-log-av,${S}[data-shape="card"] .igs-log-av{border-radius:${s.r}px;}`);
        if (s.orn) parts.push(ornCss(S, s.orn));
        if (s.name) parts.push(nameCss(S, s.name));
        parts.push(rowCss(S, s.row));
        parts.push(sceneCss(S, s.scene));
        if (s.chip) parts.push(chipCss(S, s.chip));
        if (s.card) parts.push(`${S} .igs-log-card{background:${s.card};}`);
        out.push(parts.filter(Boolean).join('\n'));
    }
    cache = out.join('\n');
    return cache;
}
