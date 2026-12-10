import { buildDialogFrameCss, scalePx, sp } from './dialog-skin-frame.js';

export const DIALOG_SKIN_QINGLV = 'qinglv-shanshui';
export const QINGLV_LAYOUT_DEFAULT = 'flush';
export const QINGLV_ART_DEFAULT = 'subtle';

export function normalizeQinglvLayout(value) {
    return value === 'float' ? 'float' : QINGLV_LAYOUT_DEFAULT;
}

export function normalizeQinglvArt(value) {
    return value === 'rich' ? 'rich' : QINGLV_ART_DEFAULT;
}

// 青绿山水（北宋王希孟《千里江山图》纯矢量重构版）：
// 1. 设色真传：赭石浅染坡脚 → 孔雀石绿染腰 → 蓝铜石青点峰 → 泥金细勾山脊 → 留白云岚腰断 → 水上长桥/重檐小亭/青松点苔/摇橹扁舟。
// 2. 支持设置器双开关：版式（贴边通栏 flush 默认 / 悬浮画框 float）与画意浓淡（淡雅不抢戏 subtle 默认 / 细笔浓彩 rich）。
// 3. 四时段演进（清晨朝岚 / 晴午宣和素绢 / 暮色落霞金绢 / 深夜冷青夜墨配月白宣字），彻底告别发灰泥底，零毛玻璃模糊、零左边缘竖条。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const SILK_BY_TIME = Object.freeze({
    dawn: '244,247,242',
    morning: '244,247,242',
    day: '247,242,229',
    afternoon: '247,242,229',
    dusk: '249,239,223',
    night: '16,29,39',
    'late-night': '16,29,39',
    midnight: '14,25,34',
});
const SILK_DAY = '247,242,229';
const silk = (alpha) => `rgba(var(--qlv-silk,${SILK_DAY}),${alpha})`;
export const qinglvSilk = silk;

const overlayScope = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_QINGLV}"]`;
const scope = `#igs-overlay .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_QINGLV}"]`;
const NIGHT_TIMES = ['night', 'late-night', 'midnight'];
const nightOverlays = (suffix = '') => NIGHT_TIMES.map((t) => `${overlayScope}[data-igs-scene-time="${t}"]${suffix}`).join(',');
const nightDialogs = (suffix = '') => NIGHT_TIMES.map((t) => `#igs-overlay[data-igs-scene-time="${t}"] .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_QINGLV}"]${suffix}`).join(',');

// 右侧《千里江山图》缩微青绿长卷（赭石→石绿→石青→泥金披麻皴→白岚→水上长桥微亭→重檐山亭→青松点苔→朱赭点叶→摇橹扁舟）
function buildLandscapeRight(p) {
    return svgUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 152" preserveAspectRatio="xMaxYMax meet" fill="none">'
        + '<defs>'
        + `<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${p.far}" stop-opacity=".46"/><stop offset="76%" stop-color="${p.far}" stop-opacity=".14"/><stop offset="100%" stop-color="${p.mist}" stop-opacity="0"/></linearGradient>`
        + `<linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${p.midTop}" stop-opacity=".58"/><stop offset="48%" stop-color="${p.midBot}" stop-opacity=".44"/><stop offset="86%" stop-color="${p.foot}" stop-opacity=".18"/><stop offset="100%" stop-color="${p.mist}" stop-opacity="0"/></linearGradient>`
        + `<linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${p.nearTop}" stop-opacity=".72"/><stop offset="36%" stop-color="${p.nearMid}" stop-opacity=".60"/><stop offset="76%" stop-color="${p.foot}" stop-opacity=".34"/><stop offset="100%" stop-color="${p.mist}" stop-opacity="0"/></linearGradient>`
        + `<linearGradient id="c" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="${p.mist}" stop-opacity="0"/><stop offset="28%" stop-color="${p.mist}" stop-opacity=".78"/><stop offset="68%" stop-color="${p.mist}" stop-opacity=".72"/><stop offset="100%" stop-color="${p.mist}" stop-opacity="0"/></linearGradient>`
        + '<linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#000" stop-opacity="0"/><stop offset="22%" stop-color="#fff" stop-opacity=".75"/><stop offset="46%" stop-color="#fff" stop-opacity="1"/><stop offset="100%" stop-color="#fff" stop-opacity="1"/></linearGradient>'
        + '<mask id="k"><rect width="560" height="152" fill="url(#g)"/></mask>'
        + '</defs>'
        + '<g mask="url(#k)">'
        + '<path d="M28 152C68 140 96 114 134 102C160 94 184 108 210 102C244 94 268 58 302 48C330 40 352 66 382 62C418 57 446 24 480 20C506 17 530 40 560 48V152Z" fill="url(#f)"/>'
        + `<path d="M276 62C288 53 296 49 304 48C318 46 330 56 344 62" stroke="${p.far}" stroke-width=".65" opacity=".45" stroke-linecap="round"/>`
        + '<path d="M116 152C152 138 178 114 210 105C236 98 256 114 282 106C308 97 328 60 354 44C372 33 388 40 404 60C422 82 444 74 466 56C488 38 510 18 532 14C544 12 553 22 560 30V152Z" fill="url(#m)"/>'
        + `<path d="M332 62C342 52 349 46 354 44C370 34 384 40 398 56C386 60 374 58 362 64C350 70 340 68 332 62Z" fill="${p.midTop}" opacity=".28"/>`
        + `<path d="M500 32C514 20 524 15 532 14C544 12 553 22 560 30V44C546 42 536 36 522 40C512 43 506 38 500 32Z" fill="${p.midTop}" opacity=".32"/>`
        + `<path d="M210 105C234 98 254 110 282 106C308 97 328 60 354 44C372 33 388 40 404 60" stroke="${p.gold}" stroke-width=".72" stroke-linecap="round" opacity=".62"/>`
        + `<path d="M354 44C348 58 340 72 330 88M362 50C358 64 352 78 346 92M372 56C374 68 378 80 384 90" stroke="${p.midTop}" stroke-width=".55" opacity=".34" stroke-linecap="round"/>`
        + `<path d="M466 56C488 38 510 18 532 14C544 12 553 22 560 30" stroke="${p.gold}" stroke-width=".75" stroke-linecap="round" opacity=".66"/>`
        + `<path d="M530 16C524 32 516 46 506 60M538 22C536 36 534 50 528 64" stroke="${p.midTop}" stroke-width=".55" opacity=".32" stroke-linecap="round"/>`
        + '<path d="M132 115C198 100 266 111 344 96C408 84 474 96 556 81C524 102 454 112 374 113C288 113 212 127 132 115Z" fill="url(#c)"/>'
        + '<path d="M236 94C274 88 310 92 350 86C328 96 286 101 236 94Z" fill="url(#c)" opacity=".62"/>'
        + '<path d="M234 152C268 138 296 118 326 109C348 103 366 118 388 108C414 96 434 56 454 40C468 29 480 34 492 54C504 74 518 70 535 60C545 54 554 58 560 65V152Z" fill="url(#n)"/>'
        + `<path d="M428 72C440 54 448 44 454 40C468 29 480 34 492 54C482 60 470 56 460 64C448 73 438 75 428 72Z" fill="${p.nearTop}" opacity=".36"/>`
        + `<path d="M454 40C460 54 465 72 473 94M464 46C470 60 476 76 484 92M446 54C440 68 432 82 422 96M436 74C428 84 420 94 410 104" stroke="${p.nearTop}" stroke-width=".6" opacity=".34" stroke-linecap="round"/>`
        + `<path d="M454 40C444 56 436 70 424 88M454 40C468 29 480 34 492 54C504 74 518 70 535 60C545 54 554 58 560 65" stroke="${p.gold}" stroke-width=".82" opacity=".70" stroke-linecap="round"/>`
        + `<path d="M326 109C348 103 366 118 388 108" stroke="${p.gold}" stroke-width=".68" opacity=".54" stroke-linecap="round"/>`
        + `<path d="M162 140C196 130 236 132 276 138C240 146 200 148 162 140Z" fill="${p.foot}" opacity=".38"/>`
        + `<path d="M294 134C324 127 356 128 386 134C354 140 322 141 294 134Z" fill="${p.foot}" opacity=".32"/>`
        + `<g opacity=".56" stroke="${p.boat}" fill="none" stroke-linecap="round">`
        + '<path d="M268 134Q302 128 338 132" stroke-width=".85"/><path d="M268 135.8Q302 130 338 133.8" stroke-width=".55" opacity=".7"/>'
        + '<line x1="278" y1="133.5" x2="278" y2="140" stroke-width=".65"/><line x1="292" y1="131.5" x2="292" y2="139" stroke-width=".65"/><line x1="312" y1="131.2" x2="312" y2="139" stroke-width=".65"/><line x1="328" y1="132.5" x2="328" y2="139.5" stroke-width=".65"/>'
        + `<path d="M297 129L303 125.4L309 129Z" fill="${p.boat}" stroke="none"/><line x1="300" y1="129" x2="300" y2="131.8" stroke-width=".7"/><line x1="306" y1="129" x2="306" y2="131.8" stroke-width=".7"/>`
        + '</g>'
        + `<g opacity=".58" fill="${p.boat}"><path d="M372 106L382 101L392 106H372Z"/><path d="M375 102.5L382 99L389 102.5H375Z"/><rect x="376" y="106" width="1.1" height="5.5"/><rect x="386.8" y="106" width="1.1" height="5.5"/><rect x="373.5" y="111.5" width="17" height="1.2"/></g>`
        + `<g opacity=".56"><g fill="${p.nearTop}"><ellipse cx="322" cy="110" rx="4.2" ry="1.8"/><ellipse cx="326" cy="107.5" rx="3.4" ry="1.5"/><line x1="324" y1="110" x2="324" y2="116" stroke="${p.boat}" stroke-width=".7"/><ellipse cx="496" cy="83" rx="4" ry="1.7"/><ellipse cx="501" cy="80.5" rx="3.6" ry="1.5"/><ellipse cx="506" cy="84" rx="3.2" ry="1.4"/><line x1="500" y1="83" x2="500" y2="89" stroke="${p.boat}" stroke-width=".7"/><ellipse cx="410" cy="102" rx="3.5" ry="1.5"/><ellipse cx="415" cy="100" rx="2.8" ry="1.3"/></g><circle cx="332" cy="111.5" r="1.4" fill="${p.seal}" opacity=".65"/><circle cx="491" cy="85.5" r="1.3" fill="${p.seal}" opacity=".6"/></g>`
        + `<path d="M138 136Q162 133 186 136T234 136" stroke="${p.water}" stroke-width=".85" stroke-linecap="round"/><path d="M206 144Q234 141 262 144T318 144" stroke="${p.water}" stroke-width=".8" stroke-linecap="round"/><path d="M350 139Q374 136 398 139T446 139" stroke="${p.water}" stroke-width=".75" stroke-linecap="round"/>`
        + `<g transform="translate(228 132)" opacity=".58"><path d="M0 3.8Q10 6.6 20 3.2L17.4 5.3Q9.5 7 2 5Z" fill="${p.boat}"/><path d="M8.2 3.3C9.2 1.3 12.6 1.3 13.6 3.3Z" fill="${p.boat}"/><circle cx="5.2" cy="1.8" r=".85" fill="${p.boat}"/><path d="M4.6 2.8L1.2 5.4" stroke="${p.boat}" stroke-width=".65" stroke-linecap="round"/></g>`
        + '</g></svg>',
    );
}

// 左下角水岸远渚与轻波呼应
function buildLandscapeLeft(p) {
    return svgUrl(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 205 76" preserveAspectRatio="xMinYMax meet" fill="none">'
        + `<defs><linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${p.midBot}" stop-opacity=".34"/><stop offset="72%" stop-color="${p.foot}" stop-opacity=".14"/><stop offset="100%" stop-color="${p.mist}" stop-opacity="0"/></linearGradient></defs>`
        + '<path d="M0 76V46C22 42 40 50 62 56C84 62 104 60 128 66C146 70 162 73 178 76H0Z" fill="url(#l)"/>'
        + `<path d="M0 46C22 42 40 50 62 56" stroke="${p.gold}" stroke-width=".75" opacity=".45" stroke-linecap="round"/>`
        + `<path d="M58 66Q78 63 98 66T138 66" stroke="${p.water}" stroke-width=".9" stroke-linecap="round"/>`
        + `<g opacity=".44" fill="${p.nearTop}"><circle cx="24" cy="46" r="2.2"/><circle cx="29" cy="43" r="2.7"/><circle cx="35" cy="46" r="2"/></g>`
        + '</svg>',
    );
}

// 姓名签末端极微朱砂方印图标
const SEAL_SVG = (bg, ink) => svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">`
    + `<rect x=".5" y=".5" width="15" height="15" rx="1.8" fill="${bg}"/>`
    + `<rect x="2.2" y="2.2" width="11.6" height="11.6" rx=".9" fill="none" stroke="${ink}" stroke-opacity=".42" stroke-width=".8"/>`
    + `<path d="M5 5.2H11M8 5.2V11M5.4 8.2H10.6M5.2 10.8H10.8" stroke="${ink}" stroke-width="1" stroke-linecap="round"/>`
    + `</svg>`,
);

// 物品卡与状态栏右下淡青绿山影（状态栏版内置柔和透明，避免压住右侧数值）
const MINI_PEAK_DAY = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 36"><path fill="#3c8270" d="M10 36C28 28 42 14 58 12C70 10 80 22 94 20C104 18 112 24 120 26V36Z"/><path fill="#245272" opacity=".75" d="M44 36C56 26 66 8 78 6C88 4 98 18 110 22L120 28V36Z"/></svg>');
const MINI_PEAK_NIGHT = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 36"><path fill="#53a18d" d="M10 36C28 28 42 14 58 12C70 10 80 22 94 20C104 18 112 24 120 26V36Z"/><path fill="#4f94ad" opacity=".75" d="M44 36C56 26 66 8 78 6C88 4 98 18 110 22L120 28V36Z"/></svg>');
const HUD_PEAK_DAY = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 36"><path fill="#3c8270" opacity=".22" d="M10 36C28 28 42 14 58 12C70 10 80 22 94 20C104 18 112 24 120 26V36Z"/><path fill="#245272" opacity=".18" d="M44 36C56 26 66 8 78 6C88 4 98 18 110 22L120 28V36Z"/></svg>');
const HUD_PEAK_NIGHT = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 36"><path fill="#53a18d" opacity=".24" d="M10 36C28 28 42 14 58 12C70 10 80 22 94 20C104 18 112 24 120 26V36Z"/><path fill="#4f94ad" opacity=".20" d="M44 36C56 26 66 8 78 6C88 4 98 18 110 22L120 28V36Z"/></svg>');
export const QINGLV_PEAK_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 12"><path d="M1 11L7 3.2L11.5 8L15.5 4.4L21 11H1Z"/></svg>');
export const QINGLV_SEAL_SVG_DAY = SEAL_SVG('#b43a2a', '#faf4e8');
export const QINGLV_SEAL_SVG_NIGHT = SEAL_SVG('#c84836', '#faf4e8');

const PALETTES = {
    morning: {
        silkTop: 'rgba(240,245,242,.74)', silkMid: 'rgba(244,247,243,.91)', silkBot: 'rgba(247,248,242,.95)', silkSolid: '#f4f7f2', weave: 'rgba(44,98,110,.025)',
        line: 'rgba(36,84,112,.44)', goldLine: 'rgba(188,154,92,.46)', shadow: '0 12px 28px rgba(18,42,52,.14),0 2px 6px rgba(18,42,52,.06)',
        ink: '#1c2c2a', sub: '#475f5b', muted: '#728884', thought: '#245573', qing: '#255678', lv: '#3a8572', gold: '#bc9652', seal: '#b53b2b',
        nameBg: 'rgba(246,248,244,.96)', nameLine: 'rgba(37,86,120,.48)', nameGold: 'rgba(188,150,82,.56)', nameInk: '#192b2d', nameShadow: '0 6px 16px rgba(18,42,52,.14)',
        choiceBg: 'rgba(245,248,244,.92)', choiceLine: 'rgba(37,86,120,.42)', choiceInk: '#1c2c2a', choiceHoverBg: 'rgba(232,244,239,.96)', choiceHoverLine: 'rgba(58,133,114,.76)', choiceHoverInk: '#1c4c66',
        hudBg: 'rgba(245,248,244,.92)', hudTrack: 'rgba(36,82,114,.12)', hudFill: 'linear-gradient(90deg,#2b6485 0%,#489782 100%)', emotionBg: 'rgba(58,133,114,.14)', emotionInk: '#255678',
        mt: { far: '#8bb4ba', midTop: '#3e7d94', midBot: '#6db09c', nearTop: '#265978', nearMid: '#438f7b', foot: '#ceb488', mist: '#f4f7f2', gold: '#c9a763', water: 'rgba(58,116,134,.24)', boat: '#26485c', seal: '#b53b2b' },
    },
    afternoon: {
        silkTop: 'rgba(246,241,229,.76)', silkMid: 'rgba(247,243,232,.91)', silkBot: 'rgba(249,245,235,.96)', silkSolid: '#f7f2e5', weave: 'rgba(68,86,76,.028)',
        line: 'rgba(36,82,114,.48)', goldLine: 'rgba(194,156,88,.54)', shadow: '0 12px 28px rgba(24,42,46,.15),0 2px 6px rgba(24,42,46,.06)',
        ink: '#1f2d2a', sub: '#4e605b', muted: '#7c8a83', thought: '#245272', qing: '#245272', lv: '#3c8270', gold: '#c29a56', seal: '#b43a2a',
        nameBg: 'rgba(249,245,234,.97)', nameLine: 'rgba(36,82,114,.52)', nameGold: 'rgba(194,154,86,.62)', nameInk: '#1b2b29', nameShadow: '0 6px 16px rgba(22,42,46,.15)',
        choiceBg: 'rgba(248,244,234,.93)', choiceLine: 'rgba(36,82,114,.44)', choiceInk: '#1f2d2a', choiceHoverBg: 'rgba(234,244,236,.96)', choiceHoverLine: 'rgba(60,130,112,.78)', choiceHoverInk: '#1d4a66',
        hudBg: 'rgba(248,244,234,.93)', hudTrack: 'rgba(36,82,114,.13)', hudFill: 'linear-gradient(90deg,#245272 0%,#3f8a76 100%)', emotionBg: 'rgba(60,130,112,.14)', emotionInk: '#245272',
        mt: { far: '#80a9b2', midTop: '#326f8a', midBot: '#5ca28d', nearTop: '#1f4d6d', nearMid: '#3a8572', foot: '#cca46c', mist: '#f7f2e5', gold: '#cba157', water: 'rgba(48,102,120,.26)', boat: '#244558', seal: '#b43a2a' },
    },
    dusk: {
        silkTop: 'rgba(248,238,224,.76)', silkMid: 'rgba(249,240,226,.91)', silkBot: 'rgba(250,242,228,.96)', silkSolid: '#f9efdf', weave: 'rgba(116,80,48,.026)',
        line: 'rgba(44,82,108,.48)', goldLine: 'rgba(204,150,74,.58)', shadow: '0 12px 28px rgba(42,30,22,.16),0 2px 6px rgba(42,30,22,.07)',
        ink: '#272928', sub: '#5d5950', muted: '#8b8376', thought: '#2c5774', qing: '#285370', lv: '#3e806e', gold: '#cc944a', seal: '#b63928',
        nameBg: 'rgba(250,242,229,.97)', nameLine: 'rgba(44,82,108,.52)', nameGold: 'rgba(204,148,74,.66)', nameInk: '#232829', nameShadow: '0 6px 16px rgba(40,28,20,.16)',
        choiceBg: 'rgba(249,241,228,.93)', choiceLine: 'rgba(44,82,108,.44)', choiceInk: '#272928', choiceHoverBg: 'rgba(240,242,232,.96)', choiceHoverLine: 'rgba(62,128,110,.78)', choiceHoverInk: '#204c68',
        hudBg: 'rgba(249,241,228,.93)', hudTrack: 'rgba(44,82,108,.13)', hudFill: 'linear-gradient(90deg,#2b5a78 0%,#4b8f7a 72%,#c9964e 100%)', emotionBg: 'rgba(204,148,74,.16)', emotionInk: '#285370',
        mt: { far: '#90a4ad', midTop: '#386985', midBot: '#5c9883', nearTop: '#234966', nearMid: '#3c7d6b', foot: '#d39c5f', mist: '#f9efdf', gold: '#d69c4f', water: 'rgba(62,100,116,.25)', boat: '#294150', seal: '#b63928' },
    },
    night: {
        // 深夜冷青夜墨：干净深冷青墨蓝，绝不发灰偏泥
        silkTop: 'rgba(14,24,33,.76)', silkMid: 'rgba(14,24,33,.89)', silkBot: 'rgba(12,21,29,.94)', silkSolid: '#101d27', weave: 'rgba(164,214,206,.03)',
        line: 'rgba(114,178,184,.44)', goldLine: 'rgba(214,180,114,.48)', shadow: '0 14px 36px rgba(4,9,14,.46),0 2px 10px rgba(4,9,14,.28)',
        ink: '#edf3ef', sub: '#b7cac4', muted: '#829c98', thought: '#96d1c4', qing: '#78b9d2', lv: '#6fc2ac', gold: '#dbb978', seal: '#c84836',
        nameBg: 'rgba(15,27,37,.95)', nameLine: 'rgba(114,178,184,.50)', nameGold: 'rgba(219,185,120,.58)', nameInk: '#f2f6f2', nameShadow: '0 8px 20px rgba(4,9,14,.42)',
        choiceBg: 'rgba(15,27,37,.90)', choiceLine: 'rgba(114,178,184,.42)', choiceInk: '#edf3ef', choiceHoverBg: 'rgba(24,48,58,.95)', choiceHoverLine: 'rgba(111,194,172,.78)', choiceHoverInk: '#dff7f0',
        hudBg: 'rgba(15,27,37,.92)', hudTrack: 'rgba(164,214,206,.14)', hudFill: 'linear-gradient(90deg,#569ab8 0%,#6ac2ab 100%)', emotionBg: 'rgba(111,194,172,.16)', emotionInk: '#9fdad0',
        mt: { far: '#2a4d62', midTop: '#376d84', midBot: '#478a7c', nearTop: '#4f94ad', nearMid: '#53a18d', foot: '#6e877e', mist: '#101d27', gold: '#dfbe7d', water: 'rgba(138,198,208,.24)', boat: '#cde2e0', seal: '#d65542' },
    },
};

function paletteVarsCss(p) {
    return [
        `--qlv-silk-top:${p.silkTop};`,
        `--qlv-silk-mid:${p.silkMid};`,
        `--qlv-silk-bot:${p.silkBot};`,
        `--qlv-silk-solid:${p.silkSolid};`,
        `--qlv-weave:${p.weave};`,
        `--qlv-line:${p.line};`,
        `--qlv-gold-line:${p.goldLine};`,
        `--qlv-shadow:${p.shadow};`,
        `--qlv-ink:${p.ink};`,
        `--qlv-sub:${p.sub};`,
        `--qlv-muted:${p.muted};`,
        `--qlv-thought:${p.thought};`,
        `--qlv-qing:${p.qing};`,
        `--qlv-lv:${p.lv};`,
        `--qlv-gold:${p.gold};`,
        `--qlv-seal:${p.seal};`,
        `--qlv-name-bg:${p.nameBg};`,
        `--qlv-name-line:${p.nameLine};`,
        `--qlv-name-gold:${p.nameGold};`,
        `--qlv-name-ink:${p.nameInk};`,
        `--qlv-name-shadow:${p.nameShadow};`,
        `--qlv-choice-bg:${p.choiceBg};`,
        `--qlv-choice-line:${p.choiceLine};`,
        `--qlv-choice-ink:${p.choiceInk};`,
        `--qlv-choice-hover-bg:${p.choiceHoverBg};`,
        `--qlv-choice-hover-line:${p.choiceHoverLine};`,
        `--qlv-choice-hover-ink:${p.choiceHoverInk};`,
        `--qlv-hud-bg:${p.hudBg};`,
        `--qlv-hud-track:${p.hudTrack};`,
        `--qlv-hud-fill:${p.hudFill};`,
        `--qlv-emotion-bg:${p.emotionBg};`,
        `--qlv-emotion-ink:${p.emotionInk};`,
        `--qlv-mt-right:${buildLandscapeRight(p.mt)};`,
        `--qlv-mt-left:${buildLandscapeLeft(p.mt)};`,
        `--qlv-seal-icon:${SEAL_SVG(p.seal, '#faf4e8')};`,
    ].join('');
}

const TIME_VAR_RULES = [
    ...Object.entries(SILK_BY_TIME).map(([time, rgb]) => `${overlayScope}[data-igs-scene-time="${time}"]{--qlv-silk:${rgb};}`),
    `${overlayScope},${overlayScope}[data-igs-scene-time="day"],${overlayScope}[data-igs-scene-time="afternoon"]{${paletteVarsCss(PALETTES.afternoon)}}`,
    `${overlayScope}[data-igs-scene-time="dawn"],${overlayScope}[data-igs-scene-time="morning"]{${paletteVarsCss(PALETTES.morning)}}`,
    `${overlayScope}[data-igs-scene-time="dusk"]{${paletteVarsCss(PALETTES.dusk)}}`,
    `${nightOverlays()}{${paletteVarsCss(PALETTES.night)}}`,
];

// 宋绢表面纹理 + 顶边宣和泥金细界丝（默认贴边通栏）
const DIALOG_BG_FLUSH = [
    'linear-gradient(90deg,transparent 2%,var(--qlv-gold-line,rgba(194,156,88,.54)) 14%,var(--qlv-gold-line,rgba(194,156,88,.54)) 68%,transparent 94%) left 5px/100% 1px no-repeat',
    'repeating-linear-gradient(0deg,var(--qlv-weave,rgba(68,86,76,.028)) 0 1px,transparent 1px 5px)',
    'repeating-linear-gradient(90deg,var(--qlv-weave,rgba(68,86,76,.028)) 0 1px,transparent 1px 7px)',
    'linear-gradient(180deg,var(--qlv-silk-top,rgba(246,241,229,.76)) 0%,var(--qlv-silk-mid,rgba(247,243,232,.91)) 30%,var(--qlv-silk-bot,rgba(249,245,235,.96)) 100%)',
].join(',');

// 悬浮画框模式：四边宣和泥金细界框
const DIALOG_BG_FLOAT = [
    'linear-gradient(90deg,var(--qlv-gold-line,rgba(194,156,88,.54)) 0%,var(--qlv-gold-line,rgba(194,156,88,.54)) 58%,transparent 100%) 8px 5px/calc(100% - 16px) 1px no-repeat',
    'linear-gradient(90deg,transparent 0%,var(--qlv-gold-line,rgba(194,156,88,.54)) 24%,var(--qlv-gold-line,rgba(194,156,88,.54)) 100%) 8px calc(100% - 5px)/calc(100% - 16px) 1px no-repeat',
    'linear-gradient(180deg,var(--qlv-gold-line,rgba(194,156,88,.54)) 0%,transparent 100%) 8px 5px/1px 28px no-repeat',
    'linear-gradient(180deg,transparent 0%,var(--qlv-gold-line,rgba(194,156,88,.54)) 100%) calc(100% - 8px) calc(100% - 33px)/1px 28px no-repeat',
    'repeating-linear-gradient(0deg,var(--qlv-weave,rgba(68,86,76,.028)) 0 1px,transparent 1px 5px)',
    'repeating-linear-gradient(90deg,var(--qlv-weave,rgba(68,86,76,.028)) 0 1px,transparent 1px 7px)',
    'linear-gradient(180deg,var(--qlv-silk-top,rgba(246,241,229,.76)) 0%,var(--qlv-silk-mid,rgba(247,243,232,.91)) 28%,var(--qlv-silk-bot,rgba(249,245,235,.96)) 100%)',
].join(',');

const FLUSH_SCOPE = `${scope}:not([data-igs-qlv-layout="float"])`;
const FLOAT_SCOPE = `${scope}[data-igs-qlv-layout="float"]`;

export const QINGLV_DIALOG_STYLE = [
    ...TIME_VAR_RULES,
    // 不传 flush:true，由下方 :not([data-igs-qlv-layout="float"]) 控制默认贴边通栏，切换悬浮画框时无冲突回落 IGS 原生悬浮定位
    buildDialogFrameCss(DIALOG_SKIN_QINGLV, {
        height: 158,
        text: { top: 24, speakerTop: 34, right: 76, bottom: 22, left: 76 },
        rise: 16,
        frameCss: `background-color:transparent;background-image:${DIALOG_BG_FLUSH};border:0;border-radius:0;box-shadow:inset 0 1px 0 var(--qlv-line,rgba(36,82,114,.48)),0 -8px 24px rgba(14,30,38,.10);-webkit-backdrop-filter:none;backdrop-filter:none;isolation:isolate;`,
        speakerCss: 'left:72px;top:-17px;width:max-content;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100% - 144px);height:33px;line-height:33px;padding:0 32px 0 14px;background:var(--qlv-name-bg,rgba(249,245,234,.97));border:0;border-radius:2px;box-shadow:inset 0 1px 0 var(--qlv-name-line,rgba(36,82,114,.52)),inset 0 -1px 0 var(--qlv-name-line,rgba(36,82,114,.52)),inset 0 0 0 2.5px transparent,var(--qlv-name-shadow,0 6px 16px rgba(22,42,46,.15));font-size:16px;font-weight:400;letter-spacing:.2em;text-shadow:none;',
        textCss: 'letter-spacing:.05em;line-height:1.78;',
        autoHeight: true,
        mobilePlate: 1,
    }),
    // 默认贴边通栏几何（贴合左右与底边）
    `${FLUSH_SCOPE},#igs-overlay.igs-floating ${FLUSH_SCOPE},#igs-overlay.igs-floating-mobile ${FLUSH_SCOPE},#igs-overlay.igs-mode-embedded ${FLUSH_SCOPE}{left:0;right:0;bottom:0;width:auto;margin:0;transform:none;border-radius:0;}`,
    `${overlayScope}:not([data-igs-qlv-layout="float"]):not(.igs-toolbar-top):not(.igs-mode-embedded) #igs-toolbar-layer{bottom:0;}`,
    `${FLUSH_SCOPE}.igs-hidden{transform:translateY(20px);}`,
    `#igs-overlay.igs-mode-embedded ${FLUSH_SCOPE}{height:min(${sp(158)},100%);min-height:min(${sp(158)},100%);max-height:100%;}`,
    `#igs-overlay.igs-mode-embedded ${FLUSH_SCOPE}[data-igs-auto-h]{height:auto;min-height:min(${sp(95)},100%);max-height:min(${sp(158)},100%);}`,
    // 悬浮画框模式几何（由设置器「对话框版式」切至 float 时启用）
    scalePx(`${FLOAT_SCOPE}{padding-left:44px;padding-right:44px;border-radius:3px;background-image:${DIALOG_BG_FLOAT};box-shadow:inset 0 1px 0 var(--qlv-line,rgba(36,82,114,.48)),inset 0 -1px 0 var(--qlv-line,rgba(36,82,114,.48)),var(--qlv-shadow,0 12px 28px rgba(24,42,46,.15));}${FLOAT_SCOPE} .igs-speaker{left:36px;max-width:calc(100% - 72px);}`),
    // ::before 负责左下水岸远渚；::after 负责右下《千里江山图》微缩青绿长卷（均处于 z-index:0，绝不挡正文）
    scalePx(`${scope}::before{content:"";position:absolute;left:0;bottom:0;width:152px;height:56px;background:var(--qlv-mt-left) left bottom/contain no-repeat;opacity:.52;pointer-events:none;z-index:0;}`),
    scalePx(`${scope}::after{content:"";position:absolute;right:0;bottom:0;width:428px;height:118px;background:var(--qlv-mt-right) right bottom/contain no-repeat;opacity:.72;pointer-events:none;z-index:0;}`),
    // 设置器「江山画意：细笔浓彩」档位
    `${scope}[data-igs-qlv-art="rich"]::before{opacity:.78;}`,
    `${scope}[data-igs-qlv-art="rich"]::after{opacity:.96;}`,
    // 短句压矮时山景同比轻收
    scalePx(`${scope}[data-igs-auto-h]::after{width:340px;height:94px;}${scope}[data-igs-auto-h]::before{width:124px;height:46px;}`),
    `${scope} > :is(.igs-progress,.igs-divider,.igs-text,.igs-controls,#igs-dialog-bar){position:relative;z-index:1;}`,
    // 姓名签内细金框 + 末端朱砂小方印
    `${scope} .igs-speaker{position:absolute;z-index:3;color:var(--qlv-name-ink,#1b2b29);}`,
    `${scope} .igs-speaker::before{content:"";position:absolute;inset:2.5px;border:1px solid var(--qlv-name-gold,rgba(194,154,86,.62));border-radius:1px;pointer-events:none;}`,
    scalePx(`${scope} .igs-speaker::after{content:"";position:absolute;right:10px;top:50%;width:14px;height:14px;margin-top:-7px;background:var(--qlv-seal-icon) center/contain no-repeat;pointer-events:none;}`),
    // 心声与旁白文字层级
    `${scope}[data-igs-text-type="thought"] .igs-text,${scope} .igs-text[data-igs-text-type="thought"]{color:var(--qlv-thought,#245272)!important;}`,
    `${scope}[data-igs-text-type="narration"] .igs-text,${scope} .igs-text[data-igs-text-type="narration"]{color:var(--qlv-sub,#4e605b)!important;}`,
    // 深夜冷青夜墨可读性保障（正文、姓名、HUD、物品卡、随身窗）
    `${nightDialogs(' .igs-text')}{color:#edf3ef!important;text-shadow:none;}`,
    `${nightDialogs(' .igs-speaker')}{color:#f2f6f2!important;text-shadow:none;}`,
    `${nightDialogs('[data-igs-text-type="thought"] .igs-text')},${nightDialogs(' .igs-text[data-igs-text-type="thought"]')}{color:#96d1c4!important;}`,
    `${nightDialogs('[data-igs-text-type="narration"] .igs-text')},${nightDialogs(' .igs-text[data-igs-text-type="narration"]')}{color:#b7cac4!important;}`,
    `${nightOverlays(' #igs-status-hud.igs-hud-bg-dialog')}{background:${HUD_PEAK_NIGHT} right 6px bottom 0/92px 26px no-repeat,linear-gradient(90deg,transparent,rgba(194,154,86,.42) 16%,rgba(194,154,86,.42) 84%,transparent) left top 3px/100% 1px no-repeat,var(--qlv-hud-bg,rgba(15,27,37,.93));}`,
    `${nightOverlays(' #igs-status-hud.igs-hud-bg-dialog :is(.igs-hud-metric-label,.igs-hud-metric-value,.igs-hud-overflow,.igs-hud-location-label,.igs-hud-location-icon,.igs-hud-entry-arrow,.igs-hud-entry-item,.igs-hud-bgm,.igs-hud-bgm-bars)')}{color:#edf3ef;text-shadow:none;}`,
    `${nightOverlays(' .igs-fx-item-card')}{background:rgba(15,27,37,.95);box-shadow:inset 0 1px 0 rgba(114,178,184,.48),inset 0 -1px 0 rgba(114,178,184,.48),0 6px 20px rgba(4,9,14,.42);}`,
    `${nightOverlays(' .igs-fx-item-card::after')}{background:${MINI_PEAK_NIGHT} right bottom/contain no-repeat;opacity:.26;}`,
    `${nightOverlays(' .igs-fx-item-card')},${nightOverlays(' .igs-fx-item-card :is(.igs-fx-item-name,.igs-fx-item-action)')},${nightOverlays(' .igs-fx-item-showcase-plate')},${nightOverlays(' .igs-fx-item-more')},${nightOverlays(' .igs-fx-item-flyer')}{color:#edf3ef;}`,
    `${nightOverlays(' .igs-fx-item-card .igs-fx-item-desc')}{color:#b7cac4;}`,
    `${nightOverlays(' .igs-fx-item-card .igs-fx-item-icon')}{background:rgba(111,194,172,.14);box-shadow:inset 0 0 0 1px rgba(114,178,184,.36);color:#9fdad0;}`,
    `${nightOverlays(' .igs-or-win')}{--igs-or-bg:#101d27;--igs-or-ink:#edf3ef;--igs-or-acc:#6fc2ac;--igs-or-raised:#192c3a;}`,
    // 对话框底部快捷栏与输入框
    `${scope} #igs-dialog-bar .igs-icon-btn{color:var(--qlv-ink,#1f2d2a);opacity:.50;}`,
    `${scope} #igs-dialog-bar .igs-icon-btn:hover{opacity:1;color:var(--qlv-qing,#245272);background:rgba(60,130,112,.14);}`,
    `${scope} .igs-input{background:var(--qlv-choice-bg,rgba(248,244,234,.93));border:1px solid var(--qlv-choice-line,rgba(36,82,114,.44));border-radius:2px;color:var(--qlv-ink,#1f2d2a);box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-input::placeholder{color:var(--qlv-muted,#7c8a83);}`,
    `${scope} .igs-send-btn{background:var(--qlv-qing,#245272);border:0;border-radius:2px;color:#faf5e9;font-weight:400;letter-spacing:.14em;box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-send-btn:hover{background:var(--qlv-lv,#3c8270);color:#fff;}`,
    // 手机窄屏收拢留白与山景，避免挡字
    `@media (max-width:640px){${scalePx([
        `${scope}{height:142px;min-height:142px;max-height:142px;padding-left:20px;padding-right:20px;padding-top:20px;padding-bottom:18px;}`,
        `${scope}[data-igs-has-speaker="1"]{padding-top:28px;}`,
        `${scope}[data-igs-auto-h]{height:auto;min-height:84px;max-height:142px;}`,
        `${scope}::after{width:214px;height:64px;opacity:.44;}`,
        `${scope}[data-igs-qlv-art="rich"]::after{opacity:.68;}`,
        `${scope}::before{width:88px;height:34px;opacity:.28;}`,
        `${scope} .igs-speaker{left:16px;top:-15px;height:29px;line-height:29px;padding:0 28px 0 12px;max-width:calc(100% - 32px);font-size:14px;}`,
        `${scope} .igs-speaker::after{right:8px;width:12px;height:12px;margin-top:-6px;}`,
    ].join(''))}}`,
].join('\n');

// 选项：宣和细绢长笺（上下渐隐石青细线 + 两端淡金微菱饰；悬停石绿清染晕开）
const choiceScope = `${overlayScope} .igs-option-bubble`;
const choiceLine = (colorVar, edge) => `linear-gradient(90deg,transparent,${colorVar} 16%,${colorVar} 84%,transparent) left ${edge}/100% 1px no-repeat`;
const choiceBand = (bgVar) => `linear-gradient(90deg,transparent 0%,${bgVar} 9%,${bgVar} 91%,transparent 100%)`;

export const QINGLV_CHOICE_STYLE = [
    `${choiceScope}{position:relative;box-sizing:border-box;min-height:42px;padding:9px 38px;border:0;border-radius:0;background:${choiceLine('var(--qlv-choice-line,rgba(36,82,114,.44))', 'top')},${choiceLine('var(--qlv-choice-line,rgba(36,82,114,.44))', 'bottom')},${choiceBand('var(--qlv-choice-bg,rgba(248,244,234,.93))')};box-shadow:none;color:var(--qlv-choice-ink,#1f2d2a);letter-spacing:.12em;text-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;transition:background .2s,color .2s,transform .15s;}`,
    `${choiceScope}::before,${choiceScope}::after{content:"";position:absolute;top:50%;width:5px;height:5px;margin-top:-2.5px;transform:rotate(45deg);background:var(--qlv-gold,#c29a56);opacity:.74;pointer-events:none;transition:transform .2s,background .2s,opacity .2s;}`,
    `${choiceScope}::before{left:18px;}${choiceScope}::after{right:18px;}`,
    `${choiceScope}:hover{background:${choiceLine('var(--qlv-choice-hover-line,rgba(60,130,112,.78))', 'top')},${choiceLine('var(--qlv-choice-hover-line,rgba(60,130,112,.78))', 'bottom')},${choiceBand('var(--qlv-choice-hover-bg,rgba(234,244,236,.96))')};color:var(--qlv-choice-hover-ink,#1d4a66);}`,
    `${choiceScope}:hover::before,${choiceScope}:hover::after{background:var(--qlv-lv,#3c8270);opacity:1;transform:rotate(45deg) scale(1.18);}`,
    `${choiceScope}:active{transform:translateY(1px);}`,
    `@media (max-width:640px){${choiceScope}{min-height:40px;padding:8px 26px;letter-spacing:.06em;}${choiceScope}::before{left:11px;}${choiceScope}::after{right:11px;}}`,
].join('\n');

const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const ring = (color, width) => `drop-shadow(${width}px 0 0 ${color}) drop-shadow(-${width}px 0 0 ${color}) drop-shadow(0 ${width}px 0 ${color}) drop-shadow(0 -${width}px 0 ${color})`;
const QLV_HUD_GOLD = 'linear-gradient(90deg,transparent,var(--qlv-gold,rgba(194,154,86,.52)) 16%,var(--qlv-gold,rgba(194,154,86,.52)) 84%,transparent) left top 3px/100% 1px no-repeat';
const panel = () => `background:${HUD_PEAK_DAY} right ${s(6)} bottom 0/${s(92)} ${s(26)} no-repeat,${QLV_HUD_GOLD},var(--qlv-hud-bg,rgba(248,244,234,.93));border:0;border-radius:${s(3)};box-shadow:inset 0 1px 0 var(--qlv-line,rgba(36,82,114,.48)),inset 0 -1px 0 var(--qlv-line,rgba(36,82,114,.48)),0 6px 18px rgba(18,36,42,.14);-webkit-backdrop-filter:none;backdrop-filter:none;`;

// 状态栏零件：宣和宋绢双丝裱条 + 右下淡青绿峰影 + 泥金微菱情绪签 + 石青石绿进度条 + 头像右下朱砂方印（零左竖条）
export const QINGLV_HUD_THEME = Object.freeze({
    neutral: '#9aa59f',
    panel: panel(),
    toast: `${panel()}color:var(--qlv-ink,#1f2d2a);text-shadow:none;`,
    ink: '#1f2d2a',
    emotion: `position:relative;padding:${s(1)} ${s(10)} ${s(1)} ${s(18)};border:1px solid var(--qlv-choice-line,rgba(36,82,114,.32));border-radius:${s(2)};background:var(--qlv-emotion-bg,rgba(60,130,112,.14));box-shadow:none;color:var(--qlv-emotion-ink,#245272);letter-spacing:.14em;text-shadow:none;`,
    emotionBefore: `content:"";position:absolute;left:${s(6)};top:50%;width:${s(5)};height:${s(5)};margin-top:${s(-2.5)};transform:rotate(45deg);background:var(--qlv-gold,#c29a56);`,
    avatar: `filter:${ring('var(--qlv-silk-solid,#f7f2e5)', 1.5)} ${ring('var(--qlv-line,rgba(36,82,114,.5))', 1)};`,
    badge: `content:"";position:absolute;right:${s(-3)};bottom:${s(-3)};width:${s(10)};height:${s(10)};border-radius:${s(1.5)};background:var(--qlv-seal,#b43a2a);box-shadow:0 0 0 1.5px var(--qlv-silk-solid,#f7f2e5);`,
    placeholder: 'background:linear-gradient(155deg,#e6ece7,#d2e0dc);color:#245272;',
    placeholderSvg: 'fill:none;stroke:#245272;stroke-width:1.3;',
    track: `height:${s(4)};border:0;border-radius:0;background:var(--qlv-hud-track,rgba(36,82,114,.13));`,
    fill: `background:var(--qlv-hud-fill,linear-gradient(90deg,#245272 0%,#3f8a76 100%)) !important;border-radius:0;`,
    value: 'font-weight:500;letter-spacing:.04em;',
});

export const QINGLV_LANDSCAPE_DAY = buildLandscapeRight(PALETTES.afternoon.mt);
export const QINGLV_LANDSCAPE_MORNING = buildLandscapeRight(PALETTES.morning.mt);
export const QINGLV_LANDSCAPE_DUSK = buildLandscapeRight(PALETTES.dusk.mt);
export const QINGLV_LANDSCAPE_NIGHT = buildLandscapeRight(PALETTES.night.mt);

// 物品通知卡：彻底去除旧版左边缘竖条，改为宣和上下界丝 + 右上动作分色方印 + 右下极淡青绿峰影
export const QINGLV_ITEM_FRAME = Object.freeze({
    mention: '#245272',
    ink: '#1f2d2a',
    card: 'background:rgba(247,243,231,.95);border:0;border-radius:2px;box-shadow:inset 0 1px 0 rgba(36,82,114,.44),inset 0 -1px 0 rgba(36,82,114,.44),0 4px 14px rgba(20,40,44,.12);padding-right:24px;-webkit-backdrop-filter:none;backdrop-filter:none;',
    before: 'left:auto;bottom:auto;right:9px;top:9px;width:9px;height:9px;border-radius:1.5px;',
    after: `right:8px;bottom:0;width:88px;height:26px;background:${MINI_PEAK_DAY} right bottom/contain no-repeat;opacity:.24;`,
    icon: 'background:linear-gradient(155deg,rgba(60,130,112,.14),rgba(36,82,114,.10));border-radius:2px;box-shadow:inset 0 0 0 1px rgba(36,82,114,.30);color:#245272;',
    desc: 'color:#4f605a;opacity:1;',
});

// 纵向阅读器（log-reader）四时段联动与《千里江山图》底缘轻远峰水印（含深夜冷青夜墨）
const LOG_ON = '#igs-overlay[data-igs-log-reader="on"][data-igs-log-skin="qinglv-shanshui"]';
const logNight = (suffix = '') => NIGHT_TIMES.map((t) => `${LOG_ON}[data-igs-scene-time="${t}"]${suffix}`).join(',');

export const QINGLV_LOG_READER_STYLE = [
    `${LOG_ON}[data-igs-scene-time="dawn"],${LOG_ON}[data-igs-scene-time="morning"]{--igs-log-veil:244 247 242;--igs-log-line:#cfdcd7;--igs-log-plate:#e1ece7;}`,
    `${LOG_ON}[data-igs-scene-time="dusk"]{--igs-log-veil:249 239 223;--igs-log-line:#ded1bb;--igs-log-plate:#efe3ce;}`,
    `${logNight()}{--igs-log-veil:16 29 39;--igs-log-ink:#edf3ef;--igs-log-narr:#b7cac4;--igs-log-thought:#96d1c4;--igs-log-sub:#829c98;--igs-log-line:#284654;--igs-log-plate:#192e3b;}`,
    `${LOG_ON} #igs-log .igs-log-veil::after{content:"";position:absolute;right:0;bottom:0;width:min(360px,78%);height:98px;background:${QINGLV_LANDSCAPE_DAY} right bottom/contain no-repeat;opacity:.24;pointer-events:none;}`,
    `${logNight(' #igs-log .igs-log-veil::after')}{background-image:${QINGLV_LANDSCAPE_NIGHT};opacity:.30;}`,
    `${logNight(' #igs-log .igs-log-name')}{color:color-mix(in oklab,var(--igs-log-hue) 72%,#f2f6f2);}`,
    `${logNight(' #igs-log .igs-log-chip')}{background:#1e3645;color:#9fdad0;}`,
    `${logNight(' #igs-log .igs-log-av:not(.is-letter)')},${logNight(' #igs-log .igs-log-av.is-letter')}{box-shadow:inset 0 0 0 1px #5f9eb5,0 0 0 2px #101d27,0 0 0 3px rgba(219,185,120,.45);}`,
    `${logNight(' #igs-log .igs-log-card')}{background:rgba(15,27,37,.94);box-shadow:inset 0 1px 0 rgba(114,178,184,.44),inset 0 -1px 0 rgba(114,178,184,.44);color:#edf3ef;}`,
    `${logNight(' #igs-log .igs-log-card b')}{color:#78b9d2;}`,
    `${logNight(' #igs-log .igs-log-card::after')}{background:${MINI_PEAK_NIGHT} right bottom/contain no-repeat;opacity:.26;}`,
].join('\n');
