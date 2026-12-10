import { buildDialogFrameCss, scalePx } from './dialog-skin-frame.js';

export const DIALOG_SKIN_FAIRY_TALE = 'fairy-tale';

// 童话小镇（轻盈春日田园野餐绘本纯矢量重构版）：
// 1. 彻底废除旧版 11px 满圈粗格边、3px dotted 虚线框与发泥灰夜底，零毛玻璃模糊、零左边缘竖条。
// 2. 奶油晴纸悬浮圆角卡片 + 右下与左上极克制的鼠尾草大格野餐布折角点缀 + 柔和底缘草坡 + 实色绘本野餐篮、饱满高光草莓、笔直错落雏菊郁金香与纯白下翅小蝴蝶。
// 3. 四时段演进（清晨朝露微粉奶油 / 晴午明朗奶油晴纸 / 傍晚蜜桃杏光 / 童话星夜暖灯靛蓝配暖金星芒）。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const PAPER_BY_TIME = Object.freeze({
    dawn: '255,250,245',
    morning: '255,250,245',
    day: '254,250,240',
    afternoon: '254,250,240',
    dusk: '254,243,230',
    night: '22,31,51',
    'late-night': '22,31,51',
    midnight: '19,27,45',
});
const PAPER_DAY = '254,250,240';
const paper = (alpha) => `rgba(var(--ft-paper,${PAPER_DAY}),${alpha})`;
export const fairyPaper = paper;

const SPARKLE = 'M12 1.5C12.7 8.1 15.9 11.3 22.5 12C15.9 12.7 12.7 15.9 12 22.5C11.3 15.9 8.1 12.7 1.5 12C8.1 11.3 11.3 8.1 12 1.5Z';
export const FAIRY_SPARKLE_MASK = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${SPARKLE}"/></svg>`);

const overlayScope = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_FAIRY_TALE}"]`;
const scope = `#igs-overlay .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_FAIRY_TALE}"]`;
const NIGHT_TIMES = ['night', 'late-night', 'midnight'];
const nightOverlays = (suffix = '') => NIGHT_TIMES.map((t) => `${overlayScope}[data-igs-scene-time="${t}"]${suffix}`).join(',');
const nightDialogs = (suffix = '') => NIGHT_TIMES.map((t) => `#igs-overlay[data-igs-scene-time="${t}"] .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_FAIRY_TALE}"]${suffix}`).join(',');

// 局部大格鼠尾草野餐布折角（右下主折角 + 左上微折角，纯矢量精确裁切不外溢）
function buildGinghamCornerBR(base, stripe, edge) {
    return svgUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 96" fill="none">'
        + '<defs>'
        + `<pattern id="g" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="${base}"/><rect width="12" height="24" fill="${stripe}"/><rect width="24" height="12" fill="${stripe}"/></pattern>`
        + '<clipPath id="c"><path d="M18 96L26 24C27 14 35 8 45 7L190 0V96Z"/></clipPath>'
        + '</defs>'
        + '<g clip-path="url(#c)"><rect width="190" height="96" fill="url(#g)" transform="rotate(-7 100 50)"/></g>'
        + `<path d="M18 96L26 24C27 14 35 8 45 7L190 0" stroke="${edge}" stroke-width="1"/>`
        + '</svg>',
    );
}

function buildGinghamCornerTL(base, stripe, edge) {
    return svgUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 38" fill="none">'
        + '<defs>'
        + `<pattern id="g" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="${base}"/><rect width="10" height="20" fill="${stripe}"/><rect width="20" height="10" fill="${stripe}"/></pattern>`
        + '<clipPath id="c"><path d="M0 0H76L66 24C63 31 56 35 48 36L0 38Z"/></clipPath>'
        + '</defs>'
        + '<g clip-path="url(#c)"><rect width="76" height="38" fill="url(#g)" transform="rotate(-8 38 19)"/></g>'
        + `<path d="M76 0L66 24C63 31 56 35 48 36L0 38" stroke="${edge}" stroke-width="1"/>`
        + '</svg>',
    );
}

// 底部两层柔缓春日草坡
const buildHills = (back, front) => svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 24" preserveAspectRatio="none"><path fill="${back}" d="M0 12Q60 4 120 12T240 12V24H0Z"/><path fill="${front}" d="M0 18Q60 12 120 18T240 18V24H0Z"/></svg>`);

// 左下：饱满高光草莓、嫩叶与五瓣草莓花（全实色）
const BERRIES_LEFT = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 56" fill="none">'
    + '<path d="M36 52C26 42 28 29 39 23C46 33 44 44 36 52Z" fill="#829f58"/>'
    + '<path d="M37 49C36 40 37 33 39 26" stroke="#c3d89d" stroke-width=".9" stroke-linecap="round"/>'
    + '<path d="M58 52C66 44 68 34 61 28C54 35 53 44 58 52Z" fill="#98b46d"/>'
    + '<g transform="translate(23 36) rotate(-14)"><path fill="#dc6355" d="M0-10C7.2-10 10.2-5 8.2 2.2C6 8.4 2.2 11.4 0 12.4C-2.2 11.4-6 8.4-8.2 2.2C-10.2-5-7.2-10 0-10Z"/><path fill="#ee8578" opacity=".6" d="M-3-7C-5.5-5.8-6.4-2.4-5.2 1.8C-4.4-.4-3.2-3.6-1.4-5.8Z"/><g fill="#fce3a4"><ellipse cx="-3.8" cy="-3.6" rx=".85" ry="1.25"/><ellipse cx="1.2" cy="-4.6" rx=".85" ry="1.25"/><ellipse cx="4.8" cy="-1.6" rx=".85" ry="1.25"/><ellipse cx="-2.6" cy="2.2" rx=".85" ry="1.25"/><ellipse cx="2.2" cy="2.6" rx=".85" ry="1.25"/><ellipse cx="0" cy="7.2" rx=".85" ry="1.2"/></g><path fill="#6d8b47" d="M-7-10L-2-9L0-14.2L2-9L7-10L3.4-6.4L-3.4-6.4Z"/></g>'
    + '<g transform="translate(53 40) rotate(13) scale(.82)"><path fill="#d55a4d" d="M0-10C7.2-10 10.2-5 8.2 2.2C6 8.4 2.2 11.4 0 12.4C-2.2 11.4-6 8.4-8.2 2.2C-10.2-5-7.2-10 0-10Z"/><g fill="#fce3a4"><ellipse cx="-3.4" cy="-3.2" rx=".9" ry="1.3"/><ellipse cx="1.8" cy="-4" rx=".9" ry="1.3"/><ellipse cx="-1.8" cy="2.4" rx=".9" ry="1.3"/><ellipse cx="2.4" cy="2.4" rx=".9" ry="1.3"/><ellipse cx="0" cy="7.2" rx=".9" ry="1.2"/></g><path fill="#6d8b47" d="M-7-10L-2-9L0-14L2-9L7-10L3.2-6.4L-3.2-6.4Z"/></g>'
    + '<g transform="translate(80 42)"><circle cy="-4.6" r="3.4" fill="#fffdf7"/><circle cx="4.4" cy="-1.4" r="3.4" fill="#fffdf7"/><circle cx="2.7" cy="3.8" r="3.4" fill="#fffdf7"/><circle cx="-2.7" cy="3.8" r="3.4" fill="#fffdf7"/><circle cx="-4.4" cy="-1.4" r="3.4" fill="#fffdf7"/><circle r="2.6" fill="#e6b44d"/></g>'
    + '</svg>',
);

// 右下：藤编野餐篮探出格布与草莓 + 笔直错落雏菊/郁金香 + 纯白下翅无描边小蝴蝶（全实色）
const daisyPetals = (sw) => [0, 45, 90, 135, 180, 225, 270, 315]
    .map((a) => `<ellipse transform="rotate(${a})" cy="-6.2" rx="2.6" ry="5.4" fill="#fffdf7" stroke="#dfd5bc" stroke-width="${sw}"/>`).join('');

const PICNIC_RIGHT = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 244 102" fill="none">'
    + '<defs><pattern id="b" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fcf8ee"/><rect width="4" height="8" fill="#c0d19e"/><rect width="8" height="4" fill="#c0d19e"/><rect width="4" height="4" fill="#92ab68"/></pattern></defs>'
    + '<path d="M34 98C26 93 23 84 26 78C33 83 35 90 34 98Z" fill="#89a660"/><path d="M74 98C81 93 84 85 81 79C74 84 72 91 74 98Z" fill="#98b46d"/><path d="M214 98C207 93 204 85 207 79C213 84 215 91 214 98Z" fill="#89a660"/>'
    + '<path d="M22 98V66" stroke="#758f4e" stroke-width="1.6" stroke-linecap="round"/><path d="M22 86C14 82 11 75 13 70C19 74 22 80 22 86Z" fill="#8ca863"/>'
    + '<g transform="translate(22 66)"><path fill="#f2a294" d="M-5.8 0Q-7.5-10-3.8-12.5L0-7.2L3.8-12.5Q7.5-10 5.8 0Q0 4.2-5.8 0Z"/><path fill="#f8bfb4" opacity=".65" d="M-1.8-1.5Q-3-8.5 0-11Q3-8.5 1.8-1.5Z"/></g>'
    + `<path d="M46 98V42" stroke="#758f4e" stroke-width="1.6" stroke-linecap="round"/><path d="M46 68C54 64 57 57 55 52C49 56 46 62 46 68Z" fill="#83a059"/><g transform="translate(46 42)">${daisyPetals('.5')}<circle r="3.4" fill="#e5b149"/><circle cx="-.9" cy="-.9" r="1.1" fill="#f7da8d"/></g>`
    + `<path d="M64 98V74" stroke="#758f4e" stroke-width="1.5" stroke-linecap="round"/><path d="M64 89C57 86 55 81 57 77C62 80 64 84 64 89Z" fill="#95b26b"/><g transform="translate(64 74) scale(.76)">${daisyPetals('.6')}<circle r="3.4" fill="#e5b149"/></g>`
    + `<path d="M200 98V54" stroke="#758f4e" stroke-width="1.6" stroke-linecap="round"/><path d="M200 78C192 74 189 67 191 62C197 66 200 72 200 78Z" fill="#89a660"/><g transform="translate(200 54) scale(.9)">${daisyPetals('.55')}<circle r="3.4" fill="#e5b149"/></g>`
    + '<path d="M224 98V73" stroke="#758f4e" stroke-width="1.5" stroke-linecap="round"/><path d="M224 88C231 85 233 79 231 75C226 78 224 83 224 88Z" fill="#95b26b"/><g transform="translate(224 73) scale(.92)"><path fill="#f2a294" d="M-5.8 0Q-7.5-10-3.8-12.5L0-7.2L3.8-12.5Q7.5-10 5.8 0Q0 4.2-5.8 0Z"/></g>'
    + '<g transform="translate(96 24) rotate(-16)"><ellipse cx="-4.8" cy="-2.2" rx="4.8" ry="3.6" fill="#f2a496"/><ellipse cx="4.8" cy="-2.2" rx="4.8" ry="3.6" fill="#f2a496"/><ellipse cx="-3.4" cy="3.2" rx="3.1" ry="2.5" fill="#fffdf8"/><ellipse cx="3.4" cy="3.2" rx="3.1" ry="2.5" fill="#fffdf8"/><path d="M0-4.2V5.6" stroke="#6b5944" stroke-width="1.3" stroke-linecap="round"/></g>'
    + '<ellipse transform="translate(32 28) rotate(28)" rx="2.6" ry="1.5" fill="#f2a496"/><ellipse transform="translate(218 34) rotate(-24)" rx="2.4" ry="1.4" fill="#fffdf8"/>'
    + '<path d="M114 62Q146 18 178 62" stroke="#9e764a" stroke-width="3.4" stroke-linecap="round"/><path d="M117 62C122 48 138 45 150 54C158 46 172 49 175 62Z" fill="url(#b)" stroke="#8ca564" stroke-width=".7"/>'
    + '<g transform="translate(134 55) rotate(-18) scale(.56)"><path fill="#dc6355" d="M0-10C7-10 10-5 8 2C6 8 2 11 0 12C-2 11-6 8-8 2C-10-5-7-10 0-10Z"/><path fill="#6d8b47" d="M-7-10L-2-9L0-14L2-9L7-10L3-6.5L-3-6.5Z"/></g>'
    + '<rect x="102" y="60" width="88" height="8.5" rx="4.2" fill="#ad8251"/><rect x="105" y="61.5" width="82" height="2" rx="1" fill="#c79e6c" opacity=".7"/>'
    + '<path fill="#c89e6b" d="M107 68.5H185L177 97H115Z"/><path stroke="#9e764a" stroke-width="1.15" d="M110 77.5H182M113 86.5H179M125 68.5L123 97M146 68.5V97M167 68.5L169 97"/>'
    + '</svg>',
);

// 姓名签左侧精细实色草莓
const BERRY_ICON = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -15 24 28" fill="none">'
    + '<path fill="#dc6355" d="M0-9.5C7-9.5 10-4.8 8 2.2C6 8.2 2.2 11.2 0 12.2C-2.2 11.2-6 8.2-8 2.2C-10-4.8-7-9.5 0-9.5Z"/>'
    + '<path fill="#eb8073" opacity=".65" d="M-2.8-6.8C-5.5-5.6-6.2-2.2-5 1.8C-4.4 0-3.2-3.4-1.2-5.6Z"/>'
    + '<g fill="#fde6aa"><ellipse cx="-3.6" cy="-3.8" rx=".85" ry="1.25"/><ellipse cx="1.2" cy="-4.6" rx=".85" ry="1.25"/><ellipse cx="4.6" cy="-1.6" rx=".85" ry="1.25"/><ellipse cx="-2.6" cy="2.2" rx=".85" ry="1.25"/><ellipse cx="2.2" cy="2.4" rx=".85" ry="1.25"/><ellipse cx="0" cy="7" rx=".85" ry="1.2"/></g>'
    + '<path fill="#6d8d49" d="M-7-9.8L-2-8.8L0-14L2-8.8L7-9.8L3.4-6.2L-3.4-6.2Z"/>'
    + '</svg>',
);

// 童话星夜右上暖灯星芒
const NIGHT_STARS = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 32" fill="none">'
    + '<path d="M18 4C18.5 8.5 20.5 10.5 25 11C20.5 11.5 18.5 13.5 18 18C17.5 13.5 15.5 11.5 11 11C15.5 10.5 17.5 8.5 18 4Z" fill="#f2c66d"/>'
    + '<path d="M52 12C52.3 15 53.6 16.3 56.6 16.6C53.6 16.9 52.3 18.2 52 21.2C51.7 18.2 50.4 16.9 47.4 16.6C50.4 16.3 51.7 15 52 12Z" fill="#f2c66d" opacity=".85"/>'
    + '<circle cx="36" cy="22" r="1.6" fill="#fbe0a2" opacity=".8"/><circle cx="66" cy="8" r="1.4" fill="#fbe0a2" opacity=".72"/>'
    + '</svg>',
);

// 物品卡右下极克制鼠尾草格布角
const ITEM_GINGHAM_DAY = buildGinghamCornerBR('#f6f5e6', 'rgba(122,146,82,.24)', 'rgba(115,141,76,.26)');
const ITEM_GINGHAM_NIGHT = buildGinghamCornerBR('#1c2842', 'rgba(142,186,114,.22)', 'rgba(154,188,124,.30)');

const PALETTES = {
    morning: {
        bg: 'rgba(255,250,246,.93)', solid: '#fffaf5', border: 'rgba(122,152,86,.34)', inner: 'rgba(255,255,255,.92)', shadow: '0 14px 32px rgba(58,52,38,.14),0 3px 8px rgba(58,52,38,.06)',
        ink: '#453b33', sub: '#74675b', muted: '#9b8e7f', thought: '#5d7b41', sage: '#759250', sageDeep: '#546e36', berry: '#dc6357', lamp: '#e5b24d',
        nameBg: '#fffdf9', nameInk: '#b94e43', nameRing: 'rgba(240,166,154,.56)', nameShadow: '0 6px 16px rgba(96,54,46,.14)',
        choiceBg: 'rgba(255,251,247,.95)', choiceRing: 'rgba(122,152,86,.32)', choiceInk: '#453b33', choiceHoverBg: '#eef5e3', choiceHoverRing: 'rgba(117,146,80,.58)', choiceHoverInk: '#49632e',
        hudBg: 'rgba(255,251,246,.94)', hudTrack: 'rgba(122,152,86,.18)', hudFill: 'linear-gradient(90deg,#8db25f 0%,#6b8f48 100%)', emotionBg: '#759250', emotionInk: '#fffcf6',
        br: buildGinghamCornerBR('#f7f9ef', 'rgba(132,162,92,.24)', 'rgba(122,152,86,.32)'),
        tl: buildGinghamCornerTL('#f7f9ef', 'rgba(132,162,92,.24)', 'rgba(122,152,86,.32)'),
        hills: buildHills('#e4edd1', '#cfe0b0'),
    },
    afternoon: {
        bg: 'rgba(254,250,240,.94)', solid: '#fefaf0', border: 'rgba(115,141,76,.36)', inner: 'rgba(255,255,255,.92)', shadow: '0 14px 32px rgba(62,52,34,.15),0 3px 8px rgba(62,52,34,.06)',
        ink: '#473c32', sub: '#746656', muted: '#9a8b78', thought: '#5f7a42', sage: '#738d4c', sageDeep: '#536b34', berry: '#d85f52', lamp: '#e2ae48',
        nameBg: '#fffcf4', nameInk: '#b84c40', nameRing: 'rgba(238,160,148,.58)', nameShadow: '0 6px 16px rgba(88,52,42,.15)',
        choiceBg: 'rgba(254,250,241,.95)', choiceRing: 'rgba(115,141,76,.34)', choiceInk: '#473c32', choiceHoverBg: '#edf4e0', choiceHoverRing: 'rgba(115,141,76,.62)', choiceHoverInk: '#4a622e',
        hudBg: 'rgba(254,250,241,.94)', hudTrack: 'rgba(115,141,76,.18)', hudFill: 'linear-gradient(90deg,#8cae5c 0%,#6a8a44 100%)', emotionBg: '#738d4c', emotionInk: '#fffcf5',
        br: buildGinghamCornerBR('#f8f6ea', 'rgba(122,146,82,.25)', 'rgba(115,141,76,.34)'),
        tl: buildGinghamCornerTL('#f8f6ea', 'rgba(122,146,82,.25)', 'rgba(115,141,76,.34)'),
        hills: buildHills('#e2ebc8', '#cbdaa5'),
    },
    dusk: {
        bg: 'rgba(254,244,232,.94)', solid: '#fef3e6', border: 'rgba(176,134,88,.36)', inner: 'rgba(255,251,245,.90)', shadow: '0 14px 32px rgba(74,48,30,.16),0 3px 8px rgba(74,48,30,.07)',
        ink: '#4a3b31', sub: '#7a6453', muted: '#9e8674', thought: '#657b42', sage: '#778e4d', sageDeep: '#586c36', berry: '#d85d50', lamp: '#e6a83c',
        nameBg: '#fff9f0', nameInk: '#b94a3e', nameRing: 'rgba(242,162,146,.62)', nameShadow: '0 6px 16px rgba(92,48,36,.16)',
        choiceBg: 'rgba(254,245,234,.95)', choiceRing: 'rgba(146,142,88,.36)', choiceInk: '#4a3b31', choiceHoverBg: '#f1f0dc', choiceHoverRing: 'rgba(119,142,77,.62)', choiceHoverInk: '#4e642f',
        hudBg: 'rgba(254,245,234,.94)', hudTrack: 'rgba(146,142,88,.20)', hudFill: 'linear-gradient(90deg,#95b15e 0%,#759049 100%)', emotionBg: '#778e4d', emotionInk: '#fffbf2',
        br: buildGinghamCornerBR('#fbf0e2', 'rgba(132,150,86,.25)', 'rgba(146,142,88,.34)'),
        tl: buildGinghamCornerTL('#fbf0e2', 'rgba(132,150,86,.25)', 'rgba(146,142,88,.34)'),
        hills: buildHills('#e6e5c3', '#d2d7a4'),
    },
    night: {
        // 童话星夜暖灯靛蓝：干净冷深夜空蓝，绝不发泥灰
        bg: 'rgba(21,29,48,.90)', solid: '#161f33', border: 'rgba(154,188,124,.34)', inner: 'rgba(255,248,232,.08)', shadow: '0 16px 38px rgba(6,10,20,.48),0 3px 10px rgba(6,10,20,.28)',
        ink: '#f8f3e8', sub: '#c6cbda', muted: '#8c96ae', thought: '#a7d48c', sage: '#8bb46a', sageDeep: '#a9d088', berry: '#f07b6e', lamp: '#f2c66d',
        nameBg: '#1c2740', nameInk: '#ffaca0', nameRing: 'rgba(242,198,109,.48)', nameShadow: '0 8px 20px rgba(6,10,20,.44)',
        choiceBg: 'rgba(23,33,54,.92)', choiceRing: 'rgba(154,188,124,.34)', choiceInk: '#f8f3e8', choiceHoverBg: 'rgba(36,54,72,.95)', choiceHoverRing: 'rgba(242,198,109,.64)', choiceHoverInk: '#fff6df',
        hudBg: 'rgba(22,31,51,.92)', hudTrack: 'rgba(255,248,232,.14)', hudFill: 'linear-gradient(90deg,#88b96a 0%,#c8d47b 100%)', emotionBg: '#5f8649', emotionInk: '#fffdf7',
        br: buildGinghamCornerBR('#1c2842', 'rgba(142,186,114,.22)', 'rgba(154,188,124,.34)'),
        tl: buildGinghamCornerTL('#1c2842', 'rgba(142,186,114,.22)', 'rgba(154,188,124,.34)'),
        hills: buildHills('#23334c', '#2a4054'),
    },
};

function paletteVarsCss(p) {
    return [
        `--ft-bg:${p.bg};`,
        `--ft-solid:${p.solid};`,
        `--ft-border:${p.border};`,
        `--ft-inner:${p.inner};`,
        `--ft-shadow:${p.shadow};`,
        `--ft-ink:${p.ink};`,
        `--ft-sub:${p.sub};`,
        `--ft-muted:${p.muted};`,
        `--ft-thought:${p.thought};`,
        `--ft-sage:${p.sage};`,
        `--ft-sage-deep:${p.sageDeep};`,
        `--ft-berry:${p.berry};`,
        `--ft-lamp:${p.lamp};`,
        `--ft-name-bg:${p.nameBg};`,
        `--ft-name-ink:${p.nameInk};`,
        `--ft-name-ring:${p.nameRing};`,
        `--ft-name-shadow:${p.nameShadow};`,
        `--ft-choice-bg:${p.choiceBg};`,
        `--ft-choice-ring:${p.choiceRing};`,
        `--ft-choice-ink:${p.choiceInk};`,
        `--ft-choice-hover-bg:${p.choiceHoverBg};`,
        `--ft-choice-hover-ring:${p.choiceHoverRing};`,
        `--ft-choice-hover-ink:${p.choiceHoverInk};`,
        `--ft-hud-bg:${p.hudBg};`,
        `--ft-hud-track:${p.hudTrack};`,
        `--ft-hud-fill:${p.hudFill};`,
        `--ft-emotion-bg:${p.emotionBg};`,
        `--ft-emotion-ink:${p.emotionInk};`,
        `--ft-gingham-br:${p.br};`,
        `--ft-gingham-tl:${p.tl};`,
        `--ft-hills:${p.hills};`,
    ].join('');
}

const TIME_VAR_RULES = [
    ...Object.entries(PAPER_BY_TIME).map(([time, rgb]) => `${overlayScope}[data-igs-scene-time="${time}"]{--ft-paper:${rgb};}`),
    `${overlayScope},${overlayScope}[data-igs-scene-time="day"],${overlayScope}[data-igs-scene-time="afternoon"]{${paletteVarsCss(PALETTES.afternoon)}}`,
    `${overlayScope}[data-igs-scene-time="dawn"],${overlayScope}[data-igs-scene-time="morning"]{${paletteVarsCss(PALETTES.morning)}}`,
    `${overlayScope}[data-igs-scene-time="dusk"]{${paletteVarsCss(PALETTES.dusk)}}`,
    `${nightOverlays()}{${paletteVarsCss(PALETTES.night)}}`,
];

const dialogBg = (picnic, berries, hills, br, tl) => [
    `background-image:${PICNIC_RIGHT},${BERRIES_LEFT},var(--ft-hills),var(--ft-gingham-br),var(--ft-gingham-tl),linear-gradient(var(--ft-bg,rgba(254,250,240,.94)),var(--ft-bg,rgba(254,250,240,.94)));`,
    'background-repeat:no-repeat,no-repeat,repeat-x,no-repeat,no-repeat,no-repeat;',
    'background-position:right 12px bottom 3px,left 14px bottom 3px,0 100%,100% 100%,0 0,0 0;',
    `background-size:${picnic},${berries},${hills},${br},${tl},100% 100%;`,
].join('');

export const FAIRY_DIALOG_STYLE = [
    ...TIME_VAR_RULES,
    buildDialogFrameCss(DIALOG_SKIN_FAIRY_TALE, {
        height: 158,
        text: { top: 24, speakerTop: 34, right: 42, bottom: 26, left: 42 },
        rise: 16,
        frameCss: `background-color:transparent;${dialogBg('184px 77px', '74px 37px', '220px 22px', '186px 94px', '72px 36px')}border:0;border-radius:22px;box-shadow:inset 0 0 0 1px var(--ft-border,rgba(115,141,76,.36)),inset 0 2px 0 var(--ft-inner,rgba(255,255,255,.92)),var(--ft-shadow,0 14px 32px rgba(62,52,34,.15));-webkit-backdrop-filter:none;backdrop-filter:none;isolation:isolate;`,
        // 骑在顶边的轻巧草莓圆胶囊姓名签（单层柔环+轻投影，告别双层厚描边）
        speakerCss: 'left:34px;top:-17px;width:max-content;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100% - 68px);height:33px;line-height:33px;padding:0 18px 0 36px;background:var(--ft-name-bg,#fffcf4);border:0;border-radius:999px;box-shadow:inset 0 0 0 1.4px var(--ft-name-ring,rgba(238,160,148,.58)),inset 0 1.5px 0 var(--ft-inner,rgba(255,255,255,.92)),var(--ft-name-shadow,0 6px 16px rgba(88,52,42,.15));font-size:18px;font-weight:400;letter-spacing:.08em;text-shadow:none;',
        textCss: 'letter-spacing:.05em;line-height:1.78;',
        autoHeight: true,
        mobilePlate: 1,
    }),
    // 姓名签左侧精细实色草莓
    `${scope} .igs-speaker{color:var(--ft-name-ink,#b84c40);}`,
    scalePx(`${scope} .igs-speaker::before{content:"";position:absolute;left:12px;top:50%;width:16px;height:18px;margin-top:-9px;background:${BERRY_ICON} center/contain no-repeat;pointer-events:none;}`),
    // 深夜右上角暖灯星芒点缀（仅夜时段浮现）
    scalePx(`${nightDialogs('::after')}{content:"";position:absolute;right:24px;top:10px;width:72px;height:30px;background:${NIGHT_STARS} center/contain no-repeat;pointer-events:none;z-index:0;}`),
    `${scope} > :is(.igs-progress,.igs-divider,.igs-text,.igs-controls,#igs-dialog-bar){position:relative;z-index:1;}`,
    // 短句压矮时小景轻收
    scalePx(`${scope}[data-igs-auto-h]{${dialogBg('142px 60px', '58px 29px', '190px 18px', '146px 74px', '58px 29px')}}`),
    // 心声与旁白文字层级
    `${scope}[data-igs-text-type="thought"] .igs-text,${scope} .igs-text[data-igs-text-type="thought"]{color:var(--ft-thought,#5f7a42)!important;}`,
    `${scope}[data-igs-text-type="narration"] .igs-text,${scope} .igs-text[data-igs-text-type="narration"]{color:var(--ft-sub,#746656)!important;}`,
    // 童话星夜暖灯靛蓝高对比可读性保障
    `${nightDialogs(' .igs-text')}{color:#f8f3e8!important;text-shadow:none;}`,
    `${nightDialogs(' .igs-speaker')}{color:#ffaca0!important;text-shadow:none;}`,
    `${nightDialogs('[data-igs-text-type="thought"] .igs-text')},${nightDialogs(' .igs-text[data-igs-text-type="thought"]')}{color:#a7d48c!important;}`,
    `${nightDialogs('[data-igs-text-type="narration"] .igs-text')},${nightDialogs(' .igs-text[data-igs-text-type="narration"]')}{color:#c6cbda!important;}`,
    `${nightOverlays(' #igs-status-hud.igs-hud-bg-dialog')}{background:${ITEM_GINGHAM_NIGHT} right bottom/68px 38px no-repeat,var(--ft-hud-bg,rgba(22,31,51,.93));}`,
    `${nightOverlays(' #igs-status-hud.igs-hud-bg-dialog :is(.igs-hud-metric-label,.igs-hud-metric-value,.igs-hud-overflow,.igs-hud-location-label,.igs-hud-location-icon,.igs-hud-entry-arrow,.igs-hud-entry-item,.igs-hud-bgm,.igs-hud-bgm-bars)')}{color:#f8f3e8;text-shadow:none;}`,
    `${nightOverlays(' .igs-fx-item-card')}{background:rgba(22,31,51,.94);box-shadow:inset 0 0 0 1px rgba(154,188,124,.34),0 6px 20px rgba(6,10,20,.42);}`,
    `${nightOverlays(' .igs-fx-item-card::before')}{box-shadow:0 0 0 2px #161f33;}`,
    `${nightOverlays(' .igs-fx-item-card::after')}{background:${ITEM_GINGHAM_NIGHT} right bottom/contain no-repeat;}`,
    `${nightOverlays(' .igs-fx-item-card')},${nightOverlays(' .igs-fx-item-card :is(.igs-fx-item-name,.igs-fx-item-action)')},${nightOverlays(' .igs-fx-item-showcase-plate')},${nightOverlays(' .igs-fx-item-more')},${nightOverlays(' .igs-fx-item-flyer')}{color:#f8f3e8;}`,
    `${nightOverlays(' .igs-fx-item-card .igs-fx-item-desc')}{color:#c6cbda;}`,
    `${nightOverlays(' .igs-fx-item-card .igs-fx-item-icon')}{background:#22314a;box-shadow:inset 0 0 0 1px rgba(154,188,124,.36);color:#a7d48c;}`,
    `${nightOverlays(' .igs-or-win')}{--igs-or-bg:#161f33;--igs-or-ink:#f8f3e8;--igs-or-acc:#f2c66d;--igs-or-raised:#212f4a;}`,
    // 对话框底部快捷栏与输入框
    `${scope} #igs-dialog-bar .igs-icon-btn{color:var(--ft-ink,#473c32);opacity:.50;}`,
    `${scope} #igs-dialog-bar .igs-icon-btn:hover{opacity:1;color:var(--ft-sage-deep,#536b34);background:rgba(115,141,76,.14);}`,
    `${scope} .igs-input{background:var(--ft-choice-bg,rgba(254,250,241,.95));border:1px solid var(--ft-choice-ring,rgba(115,141,76,.34));border-radius:999px;color:var(--ft-ink,#473c32);box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-input::placeholder{color:var(--ft-muted,#9a8b78);}`,
    `${scope} .igs-send-btn{background:var(--ft-sage,#738d4c);border:0;border-radius:999px;color:#fffdf6;font-weight:400;box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-send-btn:hover{background:var(--ft-berry,#d85f52);color:#fff;}`,
    // 手机窄屏收拢边距与小景，保障正文开阔可读
    `@media (max-width:640px){${scalePx([
        `${scope}{height:142px;min-height:142px;max-height:142px;border-radius:20px;padding-left:18px;padding-right:18px;padding-top:20px;padding-bottom:20px;${dialogBg('114px 48px', '52px 26px', '150px 16px', '118px 60px', '54px 27px')}}`,
        `${scope}[data-igs-has-speaker="1"]{padding-top:28px;}`,
        `${scope}[data-igs-auto-h]{height:auto;min-height:84px;max-height:142px;}`,
        `${scope} .igs-speaker{left:14px;top:-15px;height:29px;line-height:29px;padding:0 14px 0 30px;max-width:calc(100% - 28px);font-size:15px;}`,
        `${scope} .igs-speaker::before{left:10px;width:14px;height:16px;margin-top:-8px;}`,
    ].join(''))}}`,
].join('\n');

// 选项：奶油晴纸圆润长条，悬停泛鼠尾草浅绿、左侧亮起灯火暖金四芒星
const choiceScope = `${overlayScope} .igs-option-bubble`;

export const FAIRY_CHOICE_STYLE = [
    `${choiceScope}{position:relative;box-sizing:border-box;min-height:42px;padding:9px 38px;border:0;border-radius:999px;background:var(--ft-choice-bg,rgba(254,250,241,.95));box-shadow:inset 0 0 0 1px var(--ft-choice-ring,rgba(115,141,76,.34)),inset 0 1.5px 0 var(--ft-inner,rgba(255,255,255,.92)),0 6px 18px rgba(62,52,34,.13);color:var(--ft-choice-ink,#473c32);letter-spacing:.08em;text-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;transition:background .18s,color .18s,box-shadow .18s,transform .14s;}`,
    `${choiceScope}::before{content:"";position:absolute;left:18px;top:50%;width:11px;height:11px;margin-top:-5.5px;background:var(--ft-lamp,#e2ae48);-webkit-mask:${FAIRY_SPARKLE_MASK} center/contain no-repeat;mask:${FAIRY_SPARKLE_MASK} center/contain no-repeat;opacity:0;transform:scale(.6);transition:opacity .18s,transform .18s;}`,
    `${choiceScope}:hover{background:var(--ft-choice-hover-bg,#edf4e0);box-shadow:inset 0 0 0 1px var(--ft-choice-hover-ring,rgba(115,141,76,.62)),0 8px 22px rgba(58,52,34,.16);color:var(--ft-choice-hover-ink,#4a622e);}`,
    `${choiceScope}:hover::before{opacity:1;transform:scale(1);}`,
    `${choiceScope}:active{transform:translateY(1px);}`,
    `@media (max-width:640px){${choiceScope}{min-height:40px;padding:8px 22px 8px 30px;letter-spacing:.04em;}${choiceScope}::before{left:12px;}}`,
].join('\n');

const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const ring = (color, width) => `drop-shadow(${width}px 0 0 ${color}) drop-shadow(-${width}px 0 0 ${color}) drop-shadow(0 ${width}px 0 ${color}) drop-shadow(0 -${width}px 0 ${color})`;
const panel = () => `background:${ITEM_GINGHAM_DAY} right bottom/${s(68)} ${s(38)} no-repeat,var(--ft-hud-bg,rgba(254,250,241,.94));border:0;border-radius:${s(15)};box-shadow:inset 0 0 0 1px var(--ft-border,rgba(115,141,76,.36)),inset 0 1.5px 0 var(--ft-inner,rgba(255,255,255,.92)),0 6px 18px rgba(52,42,28,.13);-webkit-backdrop-filter:none;backdrop-filter:none;`;

// 状态栏零件：奶油晴纸圆润卡片 + 右下浅格布折角 + 暖金星芒鼠尾草绿情绪签 + 头像暖金灯火圆点（零虚线、零左竖条）
export const FAIRY_HUD_THEME = Object.freeze({
    neutral: '#a8a48f',
    panel: panel(),
    toast: `${panel()}color:var(--ft-ink,#473c32);text-shadow:none;`,
    ink: '#473c32',
    emotion: `position:relative;padding:${s(1)} ${s(11)} ${s(1)} ${s(20)};border:0;border-radius:999px;background:var(--ft-emotion-bg,#738d4c);box-shadow:0 2px 6px rgba(74,98,46,.18);color:var(--ft-emotion-ink,#fffcf5);letter-spacing:.08em;text-shadow:none;`,
    emotionBefore: `content:"";position:absolute;left:${s(7)};top:50%;width:${s(8.5)};height:${s(8.5)};margin-top:${s(-4.25)};background:var(--ft-lamp,#e2ae48);-webkit-mask:${FAIRY_SPARKLE_MASK} center/contain no-repeat;mask:${FAIRY_SPARKLE_MASK} center/contain no-repeat;`,
    avatar: `filter:${ring('var(--ft-solid,#fefaf0)', 2)} ${ring('var(--ft-border,rgba(115,141,76,.48))', 1)};`,
    badge: `content:"";position:absolute;right:${s(-2)};bottom:${s(-2)};width:${s(10)};height:${s(10)};border-radius:50%;background:var(--ft-lamp,#e2ae48);box-shadow:0 0 0 2px var(--ft-solid,#fefaf0);`,
    placeholder: 'background:linear-gradient(180deg,#f3eedd,#dfe7cc);color:#536b34;',
    placeholderSvg: 'fill:none;stroke:#536b34;stroke-width:1.3;',
    track: `height:${s(5.5)};border:1px solid var(--ft-border,rgba(115,141,76,.22));border-radius:999px;background:var(--ft-hud-track,rgba(115,141,76,.16));`,
    fill: `background:var(--ft-hud-fill,linear-gradient(90deg,#8cae5c 0%,#6a8a44 100%)) !important;border-radius:999px;`,
    value: 'font-weight:500;',
});

// 物品通知卡：彻底告别 6px 粗格边与 2px dotted 虚线框，改为奶油晴纸圆角卡 + 右下局部鼠尾草浅格布折角 + 右上动作分色圆点
export const FAIRY_ITEM_FRAME = Object.freeze({
    mention: '#b84c40',
    ink: '#473c32',
    card: 'background:rgba(254,250,240,.96);border:0;border-radius:16px;padding-right:24px;box-shadow:inset 0 0 0 1px rgba(115,141,76,.32),inset 0 1.5px 0 rgba(255,255,255,.92),0 5px 14px rgba(68,56,36,.12);-webkit-backdrop-filter:none;backdrop-filter:none;overflow:hidden;',
    before: 'left:auto;bottom:auto;right:10px;top:10px;width:9px;height:9px;border-radius:50%;box-shadow:0 0 0 2px #fefaf0;z-index:1;',
    after: `right:0;bottom:0;width:64px;height:36px;background:${ITEM_GINGHAM_DAY} right bottom/contain no-repeat;`,
    icon: 'background:#f1f2df;border-radius:12px;box-shadow:inset 0 0 0 1px rgba(115,141,76,.28);color:#6b8744;',
    desc: 'color:#6e604e;opacity:1;',
});

// 纵向阅读器（log-reader）四时段联动（含童话星夜暖灯靛蓝与暖金星芒）
const LOG_ON = '#igs-overlay[data-igs-log-reader="on"][data-igs-log-skin="fairy-tale"]';
const logNight = (suffix = '') => NIGHT_TIMES.map((t) => `${LOG_ON}[data-igs-scene-time="${t}"]${suffix}`).join(',');

export const FAIRY_LOG_READER_STYLE = [
    `${LOG_ON}[data-igs-scene-time="dawn"],${LOG_ON}[data-igs-scene-time="morning"]{--igs-log-veil:255 250 245;--igs-log-line:#e2e8cf;--igs-log-plate:#f1f3e2;}`,
    `${LOG_ON}[data-igs-scene-time="dusk"]{--igs-log-veil:254 243 230;--igs-log-line:#e6d9c2;--igs-log-plate:#f5e9d6;}`,
    `${logNight()}{--igs-log-veil:22 31 51;--igs-log-ink:#f8f3e8;--igs-log-narr:#c6cbda;--igs-log-thought:#a7d48c;--igs-log-sub:#8c96ae;--igs-log-line:#2e415c;--igs-log-plate:#202e47;}`,
    `${logNight(' #igs-log .igs-log-veil::after')}{content:"";position:absolute;right:20px;top:24px;width:72px;height:30px;background:${NIGHT_STARS} center/contain no-repeat;opacity:.72;pointer-events:none;}`,
    `${logNight(' #igs-log .igs-log-name')}{color:color-mix(in oklab,var(--igs-log-hue) 70%,#ffdfd8);}`,
    `${logNight(' #igs-log .igs-log-chip')}{background:#2a3a58;color:#f2c66d;}`,
    `${logNight(' #igs-log .igs-log-av:not(.is-letter)')},${logNight(' #igs-log .igs-log-av.is-letter')}{box-shadow:inset 0 0 0 1.4px rgba(154,188,124,.50),0 0 0 2.5px #161f33;}`,
    `${logNight(' #igs-log .igs-log-card')}{background:rgba(22,31,51,.94);box-shadow:inset 0 0 0 1px rgba(154,188,124,.34);color:#f8f3e8;}`,
    `${logNight(' #igs-log .igs-log-card b')}{color:#ffaca0;}`,
    `${logNight(' #igs-log .igs-log-card::after')}{background:${ITEM_GINGHAM_NIGHT} right bottom/contain no-repeat;}`,
].join('\n');
