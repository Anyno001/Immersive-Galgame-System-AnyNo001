import { buildDialogFrameCss, scalePx } from './dialog-skin-frame.js';

export const DIALOG_SKIN_RETRO_JAPANESE = 'retro-japanese';

// 复古日式（大正浪漫・古书装帧 × 生成色古和纸 × 子持罫双框 × 组子回纹四隅 × 麻の葉金霞切箔 × 枯墨折枝梅 × 和本題簽姓名牌 × 零毛玻璃）：
// 1. 洗净此前偏“现代素白文创卡”的冷白感，换用温润古雅的「生成色 / 鸟之子古和纸」（绝不发脏土棕），
//    配传统「墨溜涂」「弁柄朱」「松叶铁青」「古箔金」四色体系，与「冒险旅途」的航海羊皮纸彻底拉开。
// 2. 引入日本明治大正古书最经典的「子持罫（粗细嵌套双框）+ 四角组子回纹折角」骨相，
//    右侧铺设羽化传统「麻の葉」和纹、浮世绘「すやり霞（金霞）」与散落「切箔（方片金砂子）」。
// 3. 放弃扁平椭圆椿花，改用木版画蒔絵风「枯墨折枝和梅 + 松针 + 金霞」，左下缀一枚极克制压角朱印。
// 4. 姓名牌为传统和装书「題簽（だいせん）」子持贴签（外墨细线 + 和纸留白衬边 + 黑溜涂漆底 + 左古印方章 + 右金霞菱饰）。
// 5. 选项为古和纸「短冊」悬浮条（子持内框 + 淡麻叶尾纹 + 左朱梅花菱 + 右金丝水引结），悬停切入黑溜涂金线态。
// 6. 跟随 #igs-overlay[data-igs-scene-time]（morning/afternoon/dusk/night/late-night/midnight）昼夜演进光温，深夜切「黒漆蒔絵 × 古金箔」，零毛玻璃、零左缘竖条。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// 五瓣和梅/花菱遮罩（evenodd 镂空蕊心，供物品卡右上角动作分色使用）
const RJ_HANABISHI_MASK = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">'
    + '<path fill-rule="evenodd" d="M8 1L10.3 5.7L15 8L10.3 10.3L8 15L5.7 10.3L1 8L5.7 5.7ZM8 5.9L10.1 8L8 10.1L5.9 8Z" fill="#000"/>'
    + '</svg>',
);

// 古雅五瓣和梅家纹（供选项左饰，扁平木版画风）
const RJ_UME_CREST = (c, core) => svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 18 18" fill="none">`
    + `<circle cx="9" cy="4.3" r="3.1" fill="${c}"/>`
    + `<circle cx="13.5" cy="7.5" r="3.1" fill="${c}"/>`
    + `<circle cx="11.8" cy="12.8" r="3.1" fill="${c}"/>`
    + `<circle cx="6.2" cy="12.8" r="3.1" fill="${c}"/>`
    + `<circle cx="4.5" cy="7.5" r="3.1" fill="${c}"/>`
    + `<circle cx="9" cy="9" r="2.2" fill="${core}"/>`
    + `<circle cx="9" cy="9" r="1.05" fill="${c}"/>`
    + `</svg>`,
);

// 传统水引双线结右饰（细丝金绳结）
const RJ_MIZUHIKI_SVG = (c) => svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="10" viewBox="0 0 26 10" fill="none">`
    + `<path d="M1 3.6H8C9.6 3.6 10.5 1.8 12.6 1.8C14.7 1.8 15.6 3.6 17.2 3.6H25" stroke="${c}" stroke-width=".95" stroke-linecap="round"/>`
    + `<path d="M1 6.4H8C9.6 6.4 10.5 8.2 12.6 8.2C14.7 8.2 15.6 6.4 17.2 6.4H25" stroke="${c}" stroke-width=".95" stroke-linecap="round" opacity=".76"/>`
    + `<path d="M12.6 3.1L14.5 5L12.6 6.9L10.7 5Z" fill="${c}"/>`
    + `</svg>`,
);

// 姓名牌左侧复古「篆刻朱印」方章（双框阳刻花菱，微带古印刀锋韵味）
const RJ_HANKO_SEAL = (sealBg, innerColor) => svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18" fill="none">`
    + `<rect x=".75" y=".75" width="16.5" height="16.5" rx="1" fill="${sealBg}"/>`
    + `<path d="M2.6 5V2.6H7M11 2.6H15.4V7M15.4 11V15.4H11M7 15.4H2.6V11" stroke="${innerColor}" stroke-opacity=".86" stroke-width=".95"/>`
    + `<path d="M9 4L10.5 7.5L14 9L10.5 10.5L9 14L7.5 10.5L4 9L7.5 7.5Z" fill="${innerColor}"/>`
    + `<circle cx="9" cy="9" r="1.25" fill="${sealBg}"/>`
    + `</svg>`,
);

// 姓名牌右侧古金「すやり霞 + 菱纹」题签尾饰
const RJ_PLATE_TAIL = (gold, red) => svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="14" viewBox="0 0 24 14" fill="none">`
    + `<path d="M2 4.4H14.5M6.5 7H21M3.5 9.6H15.5" stroke="${gold}" stroke-width=".95" stroke-linecap="round" opacity=".88"/>`
    + `<path d="M19.2 3.1L21.1 5L19.2 6.9L17.3 5Z" fill="${red}"/>`
    + `<rect x="1.5" y="1" width="1" height="12" fill="${gold}" fill-opacity=".42"/>`
    + `</svg>`,
);

// 头像底角古印梅纹方章
const RJ_BADGE_CREST = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none">'
    + '<rect x="1.5" y="1.5" width="13" height="13" rx="1" stroke="#f8efe0" stroke-opacity=".82" stroke-width=".9"/>'
    + '<path d="M8 3.4L9.5 6.5L12.6 8L9.5 9.5L8 12.6L6.5 9.5L3.4 8L6.5 6.5Z" fill="#f8efe0"/>'
    + '</svg>',
);

// 四角大正浪漫「组子（くみこ）回纹入角」（带回字木格与古朱隅点）
function buildKumikoCorner(ink, gold, crimson, transform = '') {
    const tf = transform ? ` transform="${transform}"` : '';
    return svgUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">`
        + `<g${tf}>`
        + `<path d="M.75 27V.75H27" stroke="${ink}" stroke-opacity=".72" stroke-width="1.25"/>`
        + `<path d="M4.25 20.5V4.25H20.5" stroke="${gold}" stroke-opacity=".84" stroke-width="1"/>`
        + `<path d="M4.25 12H12V4.25" stroke="${gold}" stroke-opacity=".72" stroke-width=".9"/>`
        + `<path d="M7.5 16.5V7.5H16.5" stroke="${ink}" stroke-opacity=".42" stroke-width=".85"/>`
        + `<path d="M8.5 5.8L10.3 7.6L8.5 9.4L6.7 7.6Z" fill="${crimson}" fill-opacity=".86"/>`
        + `</g></svg>`,
    );
}

// 紧凑型四角「组子」折角（供 HUD 状态栏与物品卡片共用）
function buildMiniKumiko(ink, gold, crimson) {
    const corner = (tx, ty, sx, sy) => svgUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none">`
        + `<g transform="translate(${tx} ${ty}) scale(${sx} ${sy})">`
        + `<path d="M.75 13V.75H13" stroke="${ink}" stroke-opacity=".68" stroke-width="1.15"/>`
        + `<path d="M3.8 8.4V3.8H8.4" stroke="${gold}" stroke-opacity=".86" stroke-width=".95"/>`
        + `<rect x="5.2" y="5.2" width="1.8" height="1.8" fill="${crimson}" fill-opacity=".82"/>`
        + `</g></svg>`,
    );
    return [
        `${corner(0, 0, 1, 1)} 4px 4px/14px 14px no-repeat`,
        `${corner(14, 0, -1, 1)} calc(100% - 4px) 4px/14px 14px no-repeat`,
        `${corner(0, 14, 1, -1)} 4px calc(100% - 4px)/14px 14px no-repeat`,
        `${corner(14, 14, -1, -1)} calc(100% - 4px) calc(100% - 4px)/14px 14px no-repeat`,
    ].join(',');
}

// 选项短册四角微折角
function buildChoiceCorners(ink, gold) {
    const c = (tx, ty, sx, sy) => svgUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 9 9" fill="none">`
        + `<g transform="translate(${tx} ${ty}) scale(${sx} ${sy})">`
        + `<path d="M.75 8.25V.75H8.25" stroke="${ink}" stroke-opacity=".55" stroke-width="1"/>`
        + `<path d="M3.2 5.4V3.2H5.4" stroke="${gold}" stroke-opacity=".82" stroke-width=".85"/>`
        + `</g></svg>`,
    );
    return [
        `${c(0, 0, 1, 1)} 3px 3px/9px 9px no-repeat`,
        `${c(9, 0, -1, 1)} calc(100% - 3px) 3px/9px 9px no-repeat`,
        `${c(0, 9, 1, -1)} 3px calc(100% - 3px)/9px 9px no-repeat`,
        `${c(9, 9, -1, -1)} calc(100% - 3px) calc(100% - 3px)/9px 9px no-repeat`,
    ].join(',');
}

// 传统大正「麻の葉（あさのは）」几何和纹 + 浮世绘「すやり霞（金霞）」+ 散落「切箔（金砂子方片）」
function buildAsanohaTapestry({ line, gold, crimson, op }) {
    return svgUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" width="268" height="176" viewBox="0 0 268 176" fill="none">`
        + `<defs>`
        + `<pattern id="a" width="24" height="24" patternUnits="userSpaceOnUse">`
        + `<path d="M0 12L12 0L24 12L12 24Z" stroke="${line}" stroke-width=".68"/>`
        + `<path d="M12 0V24M0 12H24M6 6L12 12L18 6M6 18L12 12L18 18" stroke="${line}" stroke-width=".58"/>`
        + `<path d="M0 0L6 6M24 0L18 6M0 24L6 18M24 24L18 18" stroke="${line}" stroke-width=".52" stroke-opacity=".7"/>`
        + `</pattern>`
        + `<linearGradient id="g" x1="0" y1="0" x2="1" y2="0">`
        + `<stop offset="0%" stop-color="#fff" stop-opacity="0"/>`
        + `<stop offset="44%" stop-color="#fff" stop-opacity=".34"/>`
        + `<stop offset="100%" stop-color="#fff" stop-opacity="1"/>`
        + `</linearGradient>`
        + `<mask id="m"><rect width="268" height="176" fill="url(#g)"/></mask>`
        + `</defs>`
        + `<rect width="268" height="176" fill="url(#a)" opacity="${op}" mask="url(#m)"/>`
        // すやり霞（江户浮世绘/屏风标志性横云金霞）
        + `<g opacity=".56">`
        + `<path d="M84 146H202C207 146 207 151 202 151H146C141 151 141 156 146 156H228" stroke="${gold}" stroke-width="1.15" stroke-linecap="round"/>`
        + `<path d="M158 140H234" stroke="${crimson}" stroke-opacity=".55" stroke-width=".85" stroke-linecap="round"/>`
        + `<path d="M132 24H218C222 24 222 28 218 28H178" stroke="${gold}" stroke-opacity=".65" stroke-width=".95" stroke-linecap="round"/>`
        + `</g>`
        // 切箔・金砂子（和纸上散落的方片古金箔）
        + `<g fill="${gold}" opacity=".48">`
        + `<rect x="218" y="64" width="3.5" height="3.5" transform="rotate(14 218 64)"/>`
        + `<rect x="234" y="88" width="2.4" height="2.4" transform="rotate(-18 234 88)"/>`
        + `<rect x="196" y="114" width="3" height="3" transform="rotate(28 196 114)"/>`
        + `<rect x="242" y="126" width="4" height="4" transform="rotate(8 242 126)"/>`
        + `<rect x="172" y="132" width="2.2" height="2.2" transform="rotate(-10 172 132)"/>`
        + `</g></svg>`,
    );
}

// 紧凑型麻叶和纹（供 HUD、物品卡与短册选项右侧尾韵使用）
function buildMiniAsanoha(line, op = '.16') {
    return svgUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" width="110" height="72" viewBox="0 0 110 72" fill="none">`
        + `<defs>`
        + `<pattern id="a" width="18" height="18" patternUnits="userSpaceOnUse">`
        + `<path d="M0 9L9 0L18 9L9 18Z" stroke="${line}" stroke-width=".65"/>`
        + `<path d="M9 0V18M0 9H18M4.5 4.5L9 9L13.5 4.5M4.5 13.5L9 9L13.5 13.5" stroke="${line}" stroke-width=".52"/>`
        + `</pattern>`
        + `<linearGradient id="g" x1="0" y1="0" x2="1" y2="0">`
        + `<stop offset="0%" stop-color="#fff" stop-opacity="0"/>`
        + `<stop offset="100%" stop-color="#fff" stop-opacity="1"/>`
        + `</linearGradient>`
        + `<mask id="m"><rect width="110" height="72" fill="url(#g)"/></mask>`
        + `</defs>`
        + `<rect width="110" height="72" fill="url(#a)" opacity="${op}" mask="url(#m)"/>`
        + `</svg>`,
    );
}

// 右上角木版画・蒔絵风「枯墨折枝和梅 + 松针 + すやり霞」（瘦硬古雅，摆脱卡通椭圆花）
function buildUmeTopRight({ petal1, petal2, petalRim, pine1, pine2, stem, gold }) {
    const umeBlossom = (cx, cy, scale, rot = 0) => (
        `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${scale})">`
        + `<circle cx="0" cy="-9.2" r="6.4" fill="${petal1}" stroke="${petalRim}" stroke-width=".85"/>`
        + `<circle cx="8.8" cy="-2.8" r="6.4" fill="${petal2}" stroke="${petalRim}" stroke-width=".85"/>`
        + `<circle cx="5.4" cy="7.4" r="6.4" fill="${petal1}" stroke="${petalRim}" stroke-width=".85"/>`
        + `<circle cx="-5.4" cy="7.4" r="6.4" fill="${petal2}" stroke="${petalRim}" stroke-width=".85"/>`
        + `<circle cx="-8.8" cy="-2.8" r="6.4" fill="${petal1}" stroke="${petalRim}" stroke-width=".85"/>`
        + `<circle cx="0" cy="0" r="4.2" fill="${gold}" opacity=".92"/>`
        + `<g stroke="#fdf6e6" stroke-width=".75" stroke-linecap="round">`
        + `<line x1="0" y1="0" x2="0" y2="-5.4"/><line x1="0" y1="0" x2="5" y2="-1.6"/>`
        + `<line x1="0" y1="0" x2="3.2" y2="4.4"/><line x1="0" y1="0" x2="-3.2" y2="4.4"/><line x1="0" y1="0" x2="-5" y2="-1.6"/>`
        + `</g>`
        + `<circle cx="0" cy="-5.8" r="1" fill="#fdf6e6"/><circle cx="5.3" cy="-1.7" r="1" fill="#fdf6e6"/>`
        + `<circle cx="3.4" cy="4.7" r="1" fill="#fdf6e6"/><circle cx="-3.4" cy="4.7" r="1" fill="#fdf6e6"/><circle cx="-5.3" cy="-1.7" r="1" fill="#fdf6e6"/>`
        + `<circle cx="0" cy="0" r="1.4" fill="${petalRim}"/>`
        + `</g>`
    );
    return svgUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 176 112" fill="none">`
        // 浮世绘金霞云带
        + `<path d="M10 25H84C89 25 89 30 84 30H50C46 30 46 34 50 34H96" stroke="${gold}" stroke-width="1.05" stroke-linecap="round" opacity=".68"/>`
        // 瘦硬曲折枯墨老梅枝（折枝骨力）
        + `<path d="M168 16L138 24L114 19L82 28L54 21L30 26" stroke="${stem}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"/>`
        + `<path d="M138 24L146 52L134 78L142 98" stroke="${stem}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`
        + `<path d="M114 19L100 8M82 28L68 41M146 52L162 64" stroke="${stem}" stroke-width="1.05" stroke-linecap="round"/>`
        // 古松针扇簇（莳绘细线松针，极清瘦）
        + `<g stroke="${pine1}" stroke-width="1.05" stroke-linecap="round">`
        + `<path d="M68 41L56 35M68 41L54 43M68 41L60 51M68 41L70 54"/>`
        + `<path d="M142 86L154 81M142 86L156 91M142 86L149 101M142 86L133 99"/>`
        + `</g>`
        + `<g stroke="${pine2}" stroke-width=".95" stroke-linecap="round">`
        + `<path d="M100 8L88 4M100 8L92 14M100 8L108 3"/>`
        + `<path d="M158 34L168 27M158 34L170 36M158 34L164 46"/>`
        + `</g>`
        // 折枝五瓣和梅（主花 + 侧花 + 含苞梅蕾）
        + umeBlossom(122, 31, 0.96, 12)
        + umeBlossom(146, 56, 0.68, -18)
        + `<circle cx="88" cy="24" r="4.4" fill="${petal2}" stroke="${petalRim}" stroke-width=".75"/>`
        + `<circle cx="88" cy="24" r="1.3" fill="${gold}"/>`
        + `<circle cx="56" cy="20" r="3.4" fill="${petal1}" stroke="${petalRim}" stroke-width=".7"/>`
        + `<circle cx="134" cy="77" r="3.6" fill="${petal2}" stroke="${petalRim}" stroke-width=".7"/>`
        // 散落古金切箔
        + `<rect x="40" y="13" width="3.2" height="3.2" fill="${gold}" opacity=".76" transform="rotate(18 40 13)"/>`
        + `<rect x="106" y="44" width="2.6" height="2.6" fill="${gold}" opacity=".68" transform="rotate(-14 106 44)"/>`
        + `<rect x="158" y="74" width="3" height="3" fill="${gold}" opacity=".72" transform="rotate(24 158 74)"/>`
        + `</svg>`,
    );
}

// 左下角复古压角小朱印 + 极克制古松枝收尾（像浮世绘/古书画卷左下角落款）
function buildSealBottomLeft({ stem, pine1, petal1, sealBg, sealInk, gold }) {
    return svgUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 52" fill="none">`
        + `<path d="M16 14L24 34L48 42L74 40" stroke="${stem}" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>`
        + `<g stroke="${pine1}" stroke-width="1" stroke-linecap="round">`
        + `<path d="M48 42L41 32M48 42L51 30M48 42L60 33"/>`
        + `<path d="M24 34L14 27M24 34L18 44"/>`
        + `</g>`
        + `<circle cx="64" cy="40" r="3.2" fill="${petal1}" stroke="${stem}" stroke-width=".7"/>`
        + `<circle cx="64" cy="40" r="1" fill="${gold}"/>`
        // 古书压角小朱印（阳刻梅菱印）
        + `<g transform="translate(8 26)">`
        + `<rect x="0" y="0" width="16" height="16" rx="1.2" fill="${sealBg}" fill-opacity=".92"/>`
        + `<path d="M2.2 4.8V2.2H6.5M9.5 2.2H13.8V6.5M13.8 9.5V13.8H9.5M6.5 13.8H2.2V9.5" stroke="${sealInk}" stroke-width=".85" stroke-opacity=".86"/>`
        + `<path d="M8 3.8L9.3 6.7L12.2 8L9.3 9.3L8 12.2L6.7 9.3L3.8 8L6.7 6.7Z" fill="${sealInk}" fill-opacity=".92"/>`
        + `</g>`
        + `</svg>`,
    );
}

const UME_MORNING = { petal1: '#a63329', petal2: '#c24e40', petalRim: '#5c201b', pine1: '#264d3f', pine2: '#3d6b59', stem: '#3d2c24', gold: '#b98d44', sealBg: '#a02f26', sealInk: '#f7efe0' };
const UME_AFTERNOON = { petal1: '#a23026', petal2: '#be4a3c', petalRim: '#561e19', pine1: '#23493b', pine2: '#396554', stem: '#38271f', gold: '#b88b42', sealBg: '#9c2c23', sealInk: '#f6ede0' };
const UME_DUSK = { petal1: '#a82f23', petal2: '#c84b39', petalRim: '#5a1b16', pine1: '#254638', pine2: '#3b6251', stem: '#42281e', gold: '#c28d40', sealBg: '#a42d22', sealInk: '#f8eedf' };
const UME_NIGHT = { petal1: '#bf463b', petal2: '#d66356', petalRim: '#3a1411', pine1: '#3d705c', pine2: '#558b75', stem: '#a68b70', gold: '#dbb46c', sealBg: '#9c3228', sealInk: '#f7efe0' };

const TIME_PALETTES = Object.freeze({
    morning: {
        // 清晨生成色古和纸（微暖象牙老纸韵味，彻底告别现代纯白）
        washi: 'rgba(246,240,226,.92)',
        rail: 'rgba(42,29,24,.82)',
        outer: 'rgba(46,31,26,.54)',
        inner: 'rgba(185,141,68,.54)',
        shadow: '0 12px 28px rgba(26,17,14,.16),0 2px 6px rgba(26,17,14,.08)',
        ink: '#291e19',
        inkSub: '#5c4b41',
        inkMuted: '#867568',
        thought: '#8c3127',
        crimson: '#a02f26',
        crimsonSoft: 'rgba(160,47,38,.11)',
        pine: '#264d3f',
        gold: '#b88b42',
        // 和本「題簽」墨溜涂漆牌 + 古纸衬边 + 朱印方章
        nameBg: '#231715',
        nameEdge: '#efe5d0',
        nameRail: 'rgba(210,170,98,.68)',
        nameInk: '#f8f0e2',
        nameShadow: '0 6px 16px rgba(20,12,10,.30)',
        hanko: RJ_HANKO_SEAL('#a63228', '#f8f0e2'),
        plateTail: RJ_PLATE_TAIL('#d4ad64', '#b83c30'),
        choiceBg: 'rgba(246,240,226,.95)',
        choiceLine: 'rgba(54,38,31,.42)',
        choiceInk: '#291e19',
        choiceShadow: '0 9px 22px rgba(26,17,14,.16),0 2px 7px rgba(26,17,14,.08)',
        choiceHoverBg: '#231715',
        choiceHoverBorder: 'rgba(212,172,100,.78)',
        choiceHoverInk: '#f8f0e2',
        choiceActiveBg: '#8f2b23',
        choiceActiveBorder: 'rgba(236,202,138,.78)',
        choiceActiveInk: '#faf2e4',
        hudBg: 'rgba(246,240,226,.93)',
        hudTrack: 'rgba(42,29,24,.12)',
        toastBg: 'rgba(246,240,226,.95)',
        toolHoverBg: 'rgba(160,47,38,.13)',
        toolHoverInk: '#8f2921',
        kumikoTl: buildKumikoCorner('#291e19', '#b88b42', '#a02f26'),
        kumikoTr: buildKumikoCorner('#291e19', '#b88b42', '#a02f26', 'translate(32 0) scale(-1 1)'),
        kumikoBl: buildKumikoCorner('#291e19', '#b88b42', '#a02f26', 'translate(0 32) scale(1 -1)'),
        kumikoBr: buildKumikoCorner('#291e19', '#b88b42', '#a02f26', 'translate(32 32) scale(-1 -1)'),
        asanoha: buildAsanohaTapestry({ line: '#8e714c', gold: '#b88b42', crimson: '#a02f26', op: '.20' }),
        miniAsanoha: buildMiniAsanoha('#8e714c', '.18'),
        floralTr: buildUmeTopRight(UME_MORNING),
        floralBl: buildSealBottomLeft(UME_MORNING),
    },
    afternoon: {
        // 午后鸟之子古书和纸（温润复古象牙纸，有岁月包浆却清雅不脏）
        washi: 'rgba(244,235,218,.92)',
        rail: 'rgba(40,27,22,.84)',
        outer: 'rgba(44,30,24,.56)',
        inner: 'rgba(184,139,66,.56)',
        shadow: '0 12px 28px rgba(28,18,14,.17),0 2px 6px rgba(28,18,14,.08)',
        ink: '#2a1f1a',
        inkSub: '#5e4c41',
        inkMuted: '#887668',
        thought: '#8c3127',
        crimson: '#9c2c23',
        crimsonSoft: 'rgba(156,44,35,.11)',
        pine: '#23493b',
        gold: '#b88b42',
        nameBg: '#221614',
        nameEdge: '#ede1c8',
        nameRail: 'rgba(212,172,100,.70)',
        nameInk: '#f8efe0',
        nameShadow: '0 6px 16px rgba(20,12,10,.32)',
        hanko: RJ_HANKO_SEAL('#a43026', '#f8efe0'),
        plateTail: RJ_PLATE_TAIL('#d6af66', '#b83c30'),
        choiceBg: 'rgba(244,236,220,.95)',
        choiceLine: 'rgba(52,36,29,.44)',
        choiceInk: '#2a1f1a',
        choiceShadow: '0 9px 22px rgba(28,18,14,.17),0 2px 7px rgba(28,18,14,.08)',
        choiceHoverBg: '#221614',
        choiceHoverBorder: 'rgba(214,174,102,.80)',
        choiceHoverInk: '#f8efe0',
        choiceActiveBg: '#8c2921',
        choiceActiveBorder: 'rgba(236,202,138,.78)',
        choiceActiveInk: '#faf2e4',
        hudBg: 'rgba(244,235,218,.93)',
        hudTrack: 'rgba(42,29,24,.13)',
        toastBg: 'rgba(244,235,218,.95)',
        toolHoverBg: 'rgba(156,44,35,.13)',
        toolHoverInk: '#8c2820',
        kumikoTl: buildKumikoCorner('#2a1f1a', '#b88b42', '#9c2c23'),
        kumikoTr: buildKumikoCorner('#2a1f1a', '#b88b42', '#9c2c23', 'translate(32 0) scale(-1 1)'),
        kumikoBl: buildKumikoCorner('#2a1f1a', '#b88b42', '#9c2c23', 'translate(0 32) scale(1 -1)'),
        kumikoBr: buildKumikoCorner('#2a1f1a', '#b88b42', '#9c2c23', 'translate(32 32) scale(-1 -1)'),
        asanoha: buildAsanohaTapestry({ line: '#8a6c46', gold: '#b88b42', crimson: '#9c2c23', op: '.22' }),
        miniAsanoha: buildMiniAsanoha('#8a6c46', '.20'),
        floralTr: buildUmeTopRight(UME_AFTERNOON),
        floralBl: buildSealBottomLeft(UME_AFTERNOON),
    },
    dusk: {
        // 夕照茜和纸（微暖橘金古纸韵味）
        washi: 'rgba(242,229,209,.92)',
        rail: 'rgba(48,28,22,.84)',
        outer: 'rgba(56,33,26,.58)',
        inner: 'rgba(194,141,64,.58)',
        shadow: '0 12px 28px rgba(42,20,16,.18),0 2px 6px rgba(42,20,16,.08)',
        ink: '#2d1d17',
        inkSub: '#654a3d',
        inkMuted: '#8f7464',
        thought: '#942e23',
        crimson: '#a42d22',
        crimsonSoft: 'rgba(164,45,34,.12)',
        pine: '#254638',
        gold: '#c28d40',
        nameBg: '#291815',
        nameEdge: '#ecdac0',
        nameRail: 'rgba(224,178,100,.72)',
        nameInk: '#faf0e2',
        nameShadow: '0 6px 16px rgba(34,14,10,.34)',
        hanko: RJ_HANKO_SEAL('#ad3124', '#faf0e2'),
        plateTail: RJ_PLATE_TAIL('#deb266', '#c23f30'),
        choiceBg: 'rgba(243,231,212,.95)',
        choiceLine: 'rgba(64,38,29,.45)',
        choiceInk: '#2d1d17',
        choiceShadow: '0 9px 22px rgba(38,18,14,.18),0 2px 7px rgba(38,18,14,.09)',
        choiceHoverBg: '#291815',
        choiceHoverBorder: 'rgba(224,178,100,.82)',
        choiceHoverInk: '#faf0e2',
        choiceActiveBg: '#942b21',
        choiceActiveBorder: 'rgba(242,204,136,.78)',
        choiceActiveInk: '#faf0e2',
        hudBg: 'rgba(242,229,209,.93)',
        hudTrack: 'rgba(54,32,24,.13)',
        toastBg: 'rgba(242,229,209,.95)',
        toolHoverBg: 'rgba(164,45,34,.14)',
        toolHoverInk: '#92261c',
        kumikoTl: buildKumikoCorner('#2d1d17', '#c28d40', '#a42d22'),
        kumikoTr: buildKumikoCorner('#2d1d17', '#c28d40', '#a42d22', 'translate(32 0) scale(-1 1)'),
        kumikoBl: buildKumikoCorner('#2d1d17', '#c28d40', '#a42d22', 'translate(0 32) scale(1 -1)'),
        kumikoBr: buildKumikoCorner('#2d1d17', '#c28d40', '#a42d22', 'translate(32 32) scale(-1 -1)'),
        asanoha: buildAsanohaTapestry({ line: '#966e46', gold: '#c28d40', crimson: '#a42d22', op: '.22' }),
        miniAsanoha: buildMiniAsanoha('#966e46', '.20'),
        floralTr: buildUmeTopRight(UME_DUSK),
        floralBl: buildSealBottomLeft(UME_DUSK),
    },
    night: {
        // 深夜「黒漆蒔絵」× 古金箔子持罫 × 朱漆題簽
        washi: 'rgba(23,17,16,.92)',
        rail: 'rgba(218,179,108,.68)',
        outer: 'rgba(218,179,108,.48)',
        inner: 'rgba(196,156,92,.36)',
        shadow: '0 14px 32px rgba(6,3,3,.50),0 2px 8px rgba(6,3,3,.28)',
        ink: '#f3eadc',
        inkSub: '#ccbeae',
        inkMuted: '#968777',
        thought: '#e2b682',
        crimson: '#cf5347',
        crimsonSoft: 'rgba(207,83,71,.20)',
        pine: '#5d937c',
        gold: '#dbb46c',
        nameBg: '#862921',
        nameEdge: '#231715',
        nameRail: 'rgba(236,202,138,.74)',
        nameInk: '#faf2e4',
        nameShadow: '0 6px 16px rgba(6,3,3,.48)',
        hanko: RJ_HANKO_SEAL('#201614', '#e4bc74'),
        plateTail: RJ_PLATE_TAIL('#e6be76', '#f3eadc'),
        choiceBg: 'rgba(30,22,20,.93)',
        choiceLine: 'rgba(218,179,108,.40)',
        choiceInk: '#f3eadc',
        choiceShadow: '0 10px 24px rgba(4,2,2,.46),0 3px 8px rgba(4,2,2,.26)',
        choiceHoverBg: '#862921',
        choiceHoverBorder: 'rgba(236,202,138,.76)',
        choiceHoverInk: '#faf2e4',
        choiceActiveBg: '#264d3f',
        choiceActiveBorder: 'rgba(228,196,136,.72)',
        choiceActiveInk: '#faf2e4',
        hudBg: 'rgba(23,17,16,.93)',
        hudTrack: 'rgba(243,234,220,.14)',
        toastBg: 'rgba(23,17,16,.95)',
        toolHoverBg: 'rgba(207,83,71,.22)',
        toolHoverInk: '#eb8378',
        kumikoTl: buildKumikoCorner('#dfb972', '#cf5347', '#dfb972'),
        kumikoTr: buildKumikoCorner('#dfb972', '#cf5347', '#dfb972', 'translate(32 0) scale(-1 1)'),
        kumikoBl: buildKumikoCorner('#dfb972', '#cf5347', '#dfb972', 'translate(0 32) scale(1 -1)'),
        kumikoBr: buildKumikoCorner('#dfb972', '#cf5347', '#dfb972', 'translate(32 32) scale(-1 -1)'),
        asanoha: buildAsanohaTapestry({ line: '#d4b06e', gold: '#dbb46c', crimson: '#cf5347', op: '.15' }),
        miniAsanoha: buildMiniAsanoha('#d4b06e', '.14'),
        floralTr: buildUmeTopRight(UME_NIGHT),
        floralBl: buildSealBottomLeft(UME_NIGHT),
    },
});

function paletteVarsCss(p) {
    return [
        `--rj-washi:${p.washi};`,
        `--rj-rail:${p.rail};`,
        `--rj-outer:${p.outer};`,
        `--rj-inner:${p.inner};`,
        `--rj-shadow:${p.shadow};`,
        `--rj-ink:${p.ink};`,
        `--rj-ink-sub:${p.inkSub};`,
        `--rj-ink-muted:${p.inkMuted};`,
        `--rj-thought:${p.thought};`,
        `--rj-crimson:${p.crimson};`,
        `--rj-crimson-soft:${p.crimsonSoft};`,
        `--rj-pine:${p.pine};`,
        `--rj-gold:${p.gold};`,
        `--rj-name-bg:${p.nameBg};`,
        `--rj-name-edge:${p.nameEdge};`,
        `--rj-name-rail:${p.nameRail};`,
        `--rj-name-ink:${p.nameInk};`,
        `--rj-name-shadow:${p.nameShadow};`,
        `--rj-hanko:${p.hanko};`,
        `--rj-plate-tail:${p.plateTail};`,
        `--rj-choice-bg:${p.choiceBg};`,
        `--rj-choice-line:${p.choiceLine};`,
        `--rj-choice-ink:${p.choiceInk};`,
        `--rj-choice-shadow:${p.choiceShadow};`,
        `--rj-choice-hover-bg:${p.choiceHoverBg};`,
        `--rj-choice-hover-border:${p.choiceHoverBorder};`,
        `--rj-choice-hover-ink:${p.choiceHoverInk};`,
        `--rj-choice-active-bg:${p.choiceActiveBg};`,
        `--rj-choice-active-border:${p.choiceActiveBorder};`,
        `--rj-choice-active-ink:${p.choiceActiveInk};`,
        `--rj-hud-bg:${p.hudBg};`,
        `--rj-hud-track:${p.hudTrack};`,
        `--rj-toast-bg:${p.toastBg};`,
        `--rj-tool-hover-bg:${p.toolHoverBg};`,
        `--rj-tool-hover-ink:${p.toolHoverInk};`,
        `--rj-kumiko-tl:${p.kumikoTl};`,
        `--rj-kumiko-tr:${p.kumikoTr};`,
        `--rj-kumiko-bl:${p.kumikoBl};`,
        `--rj-kumiko-br:${p.kumikoBr};`,
        `--rj-asanoha:${p.asanoha};`,
        `--rj-mini-asanoha:${p.miniAsanoha};`,
        `--rj-floral-tr:${p.floralTr};`,
        `--rj-floral-bl:${p.floralBl};`,
    ].join('');
}

const overlayScope = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_RETRO_JAPANESE}"]`;
const scope = `#igs-overlay .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_RETRO_JAPANESE}"]`;
const NIGHT_TIMES = ['night', 'late-night', 'midnight'];
const nightOverlays = (suffix = '') => NIGHT_TIMES.map((t) => `${overlayScope}[data-igs-scene-time="${t}"]${suffix}`).join(',');
const nightDialogs = (suffix = '') => NIGHT_TIMES.map((t) => `#igs-overlay[data-igs-scene-time="${t}"] .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_RETRO_JAPANESE}"]${suffix}`).join(',');

const TIME_VAR_RULES = [
    `${overlayScope},${overlayScope}[data-igs-scene-time="day"],${overlayScope}[data-igs-scene-time="afternoon"]{${paletteVarsCss(TIME_PALETTES.afternoon)}}`,
    `${overlayScope}[data-igs-scene-time="dawn"],${overlayScope}[data-igs-scene-time="morning"]{${paletteVarsCss(TIME_PALETTES.morning)}}`,
    `${overlayScope}[data-igs-scene-time="dusk"]{${paletteVarsCss(TIME_PALETTES.dusk)}}`,
    `${nightOverlays()}{${paletteVarsCss(TIME_PALETTES.night)}}`,
];

// 古书子持罫双轨画框 + 四隅大正组子回纹折角 + 右侧麻の葉和纹、すやり霞与切箔
const DIALOG_SURFACE_BG = [
    'var(--rj-kumiko-tl) 5px 5px/32px 32px no-repeat',
    'var(--rj-kumiko-tr) calc(100% - 5px) 5px/32px 32px no-repeat',
    'var(--rj-kumiko-bl) 5px calc(100% - 5px)/32px 32px no-repeat',
    'var(--rj-kumiko-br) calc(100% - 5px) calc(100% - 5px)/32px 32px no-repeat',
    'var(--rj-asanoha) 100% 0/268px 100% no-repeat',
    // 上下古书子持罫（外墨轨 + 内古金细线）
    'linear-gradient(90deg,transparent,var(--rj-rail,rgba(40,27,22,.84)) 24px,var(--rj-rail,rgba(40,27,22,.84)) calc(100% - 24px),transparent) 0 0/100% 2.5px no-repeat',
    'linear-gradient(90deg,transparent,var(--rj-rail,rgba(40,27,22,.84)) 24px,var(--rj-rail,rgba(40,27,22,.84)) calc(100% - 24px),transparent) 0 100%/100% 2.5px no-repeat',
    'linear-gradient(90deg,var(--rj-inner,rgba(184,139,66,.56)),var(--rj-inner,rgba(184,139,66,.56))) 38px 5px/calc(100% - 76px) 1px no-repeat',
    'linear-gradient(90deg,var(--rj-inner,rgba(184,139,66,.56)),var(--rj-inner,rgba(184,139,66,.56))) 38px calc(100% - 5px)/calc(100% - 76px) 1px no-repeat',
    // 左右内细古金罫（与上下内线连成完整古书版心，绝非左缘色条）
    'linear-gradient(180deg,var(--rj-inner,rgba(184,139,66,.56)),var(--rj-inner,rgba(184,139,66,.56))) 5px 38px/1px calc(100% - 76px) no-repeat',
    'linear-gradient(180deg,var(--rj-inner,rgba(184,139,66,.56)),var(--rj-inner,rgba(184,139,66,.56))) calc(100% - 5px) 38px/1px calc(100% - 76px) no-repeat',
    // 微弱纸面纵理（极轻和纸明暗呼吸，零脏噪点）
    'linear-gradient(180deg,rgba(255,250,238,.22) 0%,transparent 32%,rgba(128,96,56,.04) 100%)',
    'var(--rj-washi,rgba(244,235,218,.92))',
].join(',');

// 和装本「題簽（だいせん）」姓名牌：上下古金子持细线 + 黑溜涂漆底（外圈以 box-shadow 造出古书贴签和纸白边 + 外墨线）
const PLATE_SURFACE_BG = [
    'linear-gradient(90deg,transparent,var(--rj-name-rail,rgba(212,172,100,.70)) 10px,var(--rj-name-rail,rgba(212,172,100,.70)) calc(100% - 10px),transparent) 0 3px/100% 1px no-repeat',
    'linear-gradient(90deg,transparent,var(--rj-name-rail,rgba(212,172,100,.70)) 10px,var(--rj-name-rail,rgba(212,172,100,.70)) calc(100% - 10px),transparent) 0 calc(100% - 3px)/100% 1px no-repeat',
    'var(--rj-name-bg,#221614)',
].join(',');

const MINI_KUMIKO_DAY = buildMiniKumiko('#2a1f1a', '#b88b42', '#9c2c23');
const MINI_KUMIKO_NIGHT = buildMiniKumiko('#dfb972', '#cf5347', '#dfb972');
const CHOICE_CORNERS_DAY = buildChoiceCorners('#2a1f1a', '#b88b42');
const CHOICE_CORNERS_HOVER = buildChoiceCorners('#e4c07a', '#cf5347');
const CHOICE_UME_DAY = RJ_UME_CREST('#9c2c23', '#f4ebda');
const CHOICE_UME_HOVER = RJ_UME_CREST('#e05d4e', '#221614');
const CHOICE_MIZUHIKI_DAY = RJ_MIZUHIKI_SVG('#b0833d');
const CHOICE_MIZUHIKI_HOVER = RJ_MIZUHIKI_SVG('#e4c07a');

export const RETRO_JP_DIALOG_STYLE = [
    ...TIME_VAR_RULES,
    buildDialogFrameCss(DIALOG_SKIN_RETRO_JAPANESE, {
        height: 176,
        text: { top: 28, speakerTop: 36, right: 118, bottom: 16, left: 42 },
        rise: 19,
        frameCss: 'background-color:var(--rj-washi,rgba(244,235,218,.92));border:1.5px solid var(--rj-outer,rgba(44,30,24,.56));border-radius:1px;box-shadow:var(--rj-shadow,0 12px 28px rgba(28,18,14,.17),0 2px 6px rgba(28,18,14,.08));-webkit-backdrop-filter:none;backdrop-filter:none;isolation:isolate;',
        speakerCss: 'left:38px;top:-20px;width:max-content;min-width:140px;max-width:calc(100% - 186px);height:34px;line-height:34px;margin:0;padding:0 40px 0 42px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border:0;border-radius:1px;box-shadow:0 0 0 2px var(--rj-name-edge,#ede1c8),0 0 0 3px var(--rj-outer,rgba(44,30,24,.56)),var(--rj-name-shadow,0 6px 16px rgba(20,12,10,.32));font-size:17px;font-weight:400;letter-spacing:.22em;text-shadow:none;',
        textCss: 'color:var(--rj-ink,#2a1f1a);letter-spacing:.04em;line-height:1.82;text-shadow:none;',
        autoHeight: true,
        mobilePlate: 1,
    }),
    // 古书子持罫 + 四角大正组子折角 + 麻の葉和纹、すやり霞与切箔
    `${scope}{background:${DIALOG_SURFACE_BG};}`,
    // 右上角木版画・蒔絵风枯墨折枝和梅 + 松针 + 金霞
    scalePx(`${scope}::before{content:"";position:absolute;top:-13px;right:-9px;width:146px;height:94px;pointer-events:none;z-index:2;background:var(--rj-floral-tr) center/contain no-repeat;}`),
    // 左下角古书压角小朱印与松枝收束
    scalePx(`${scope}::after{content:"";position:absolute;left:-4px;bottom:-6px;width:76px;height:45px;pointer-events:none;z-index:2;background:var(--rj-floral-bl) center/contain no-repeat;}`),
    `${scope} > :is(.igs-progress,.igs-divider,.igs-text,.igs-controls,#igs-dialog-bar){position:relative;z-index:1;}`,
    `${scope} .igs-speaker{position:absolute;z-index:3;background:${PLATE_SURFACE_BG};color:var(--rj-name-ink,#f8efe0);}`,
    // 姓名牌左侧复古篆刻朱印方章、右侧金箔金霞尾饰
    scalePx(`${scope} .igs-speaker::before{content:"";position:absolute;left:11px;top:50%;width:18px;height:18px;margin-top:-9px;background:var(--rj-hanko) center/contain no-repeat;pointer-events:none;}`),
    scalePx(`${scope} .igs-speaker::after{content:"";position:absolute;right:10px;top:50%;width:24px;height:14px;margin-top:-7px;background:var(--rj-plate-tail) center/contain no-repeat;pointer-events:none;}`),
    // 深夜黒漆蒔絵适配：正文、姓名、HUD、物品卡与随身窗高对比可读
    `${nightDialogs(' .igs-text')}{color:#f3eadc!important;text-shadow:none;}`,
    `${nightDialogs(' .igs-speaker')}{color:#faf2e4!important;text-shadow:none;}`,
    `${nightOverlays(' #igs-status-hud.igs-hud-bg-dialog')}{background:${MINI_KUMIKO_NIGHT},var(--rj-mini-asanoha) right bottom/96px 64px no-repeat,linear-gradient(90deg,transparent,var(--rj-rail) 18px,var(--rj-rail) calc(100% - 18px),transparent) 0 0/100% 2.5px no-repeat,var(--rj-hud-bg,rgba(23,17,16,.93));}`,
    `${nightOverlays(' #igs-status-hud.igs-hud-bg-dialog :is(.igs-hud-metric-label,.igs-hud-metric-value,.igs-hud-overflow,.igs-hud-location-label,.igs-hud-location-icon,.igs-hud-entry-arrow,.igs-hud-entry-item,.igs-hud-bgm,.igs-hud-bgm-bars)')}{color:#f3eadc;text-shadow:none;}`,
    `${nightOverlays(' .igs-fx-item-card')}{background:${MINI_KUMIKO_NIGHT},var(--rj-mini-asanoha) right bottom/110px 72px no-repeat,var(--rj-toast-bg,rgba(23,17,16,.95));}`,
    `${nightOverlays(' .igs-fx-item-card')},${nightOverlays(' .igs-fx-item-card :is(.igs-fx-item-name,.igs-fx-item-action)')},${nightOverlays(' .igs-fx-item-showcase-plate')},${nightOverlays(' .igs-fx-item-more')},${nightOverlays(' .igs-fx-item-flyer')}{color:#f3eadc;}`,
    `${nightOverlays(' .igs-fx-item-card .igs-fx-item-desc')}{color:#ccbeae;}`,
    `${nightOverlays(' .igs-or-win')}{--igs-or-bg:#1a1413;--igs-or-ink:#f3eadc;--igs-or-acc:#dbb46c;--igs-or-raised:#261d1b;}`,
    // 心声独白与旁白文字层级
    `${scope}[data-igs-text-type="thought"] .igs-text,${scope} .igs-text[data-igs-text-type="thought"]{color:var(--rj-thought,#8c3127)!important;letter-spacing:.06em;}`,
    `${scope}[data-igs-text-type="narration"] .igs-text,${scope} .igs-text[data-igs-text-type="narration"]{color:var(--rj-ink-sub,#5e4c41)!important;}`,
    // 对话框底部快捷栏：仅微调图标色调与弁柄朱悬停态
    `${scope} #igs-dialog-bar .igs-icon-btn{color:var(--rj-ink,#2a1f1a);opacity:.48;}`,
    `${scope} #igs-dialog-bar .igs-icon-btn:hover{opacity:1;color:var(--rj-tool-hover-ink,#8c2820);background:var(--rj-tool-hover-bg,rgba(156,44,35,.13));}`,
    // 自由输入栏与发送键
    `${scope} .igs-input{background:var(--rj-choice-bg,rgba(244,236,220,.95));border:1px solid var(--rj-choice-line,rgba(52,36,29,.44));border-radius:1px;color:var(--rj-ink,#2a1f1a);box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-input::placeholder{color:var(--rj-ink-muted,#887668);}`,
    `${scope} .igs-input:focus{border-color:var(--rj-crimson,#9c2c23);}`,
    `${scope} .igs-send-btn{background:${PLATE_SURFACE_BG};border:0;border-radius:1px;color:var(--rj-name-ink,#f8efe0);font-weight:400;letter-spacing:.16em;box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-send-btn:hover{background:#8c2921;color:#faf2e4;}`,
    // 手机窄屏优化
    `@media (max-width:640px){${scalePx([
        `${scope}{border-radius:1px;height:154px;min-height:154px;max-height:154px;}`,
        `${scope}[data-igs-auto-h]{height:auto;min-height:88px;max-height:154px;}`,
        `${scope},${scope}[data-igs-has-speaker="1"]{padding-left:20px;padding-right:64px;}`,
        `${scope}{padding-top:20px;}${scope}[data-igs-has-speaker="1"]{padding-top:25px;}`,
        `${scope}::before{top:-8px;right:-6px;width:88px;height:56px;}`,
        `${scope}::after{left:-3px;bottom:-4px;width:52px;height:31px;}`,
        `${scope} .igs-speaker{left:18px;top:-16px;min-width:112px;max-width:calc(100% - 36px);height:28px;line-height:28px;padding:0 30px 0 34px;font-size:14px;}`,
        `${scope} .igs-speaker::before{left:8px;width:15px;height:15px;margin-top:-7.5px;}`,
        `${scope} .igs-speaker::after{right:7px;width:18px;height:11px;margin-top:-5.5px;}`,
    ].join(''))}}`,
].join('\n');

// 选项气泡：方角古和纸「短冊」悬浮细条（左古雅和梅纹 + 右金丝水引结 + 淡麻叶尾纹 + 四角组子微折角），悬停切入黑溜涂金线态
const choiceScope = `${overlayScope} .igs-option-bubble`;
export const RETRO_JP_CHOICE_STYLE = [
    `${choiceScope}{position:relative;box-sizing:border-box;min-height:44px;padding:9px 50px 9px 42px;border:1px solid var(--rj-choice-line,rgba(52,36,29,.44));border-radius:1px;text-align:left;letter-spacing:.05em;color:var(--rj-choice-ink,#2a1f1a);text-shadow:none;background:${CHOICE_CORNERS_DAY},var(--rj-mini-asanoha) right center/108px 100% no-repeat,var(--rj-choice-bg,rgba(244,236,220,.95));box-shadow:inset 0 0 0 3px transparent,inset 0 0 0 4px var(--rj-inner,rgba(184,139,66,.26)),var(--rj-choice-shadow,0 9px 22px rgba(28,18,14,.17),0 2px 7px rgba(28,18,14,.08));-webkit-backdrop-filter:none;backdrop-filter:none;transition:transform .2s cubic-bezier(.22,1,.36,1),background-color .2s ease,border-color .2s ease,color .2s ease,box-shadow .2s ease;}`,
    // 左端弁柄朱五瓣和梅、右端金丝水引双线结
    `${choiceScope}::before{content:"";position:absolute;left:16px;top:50%;width:13px;height:13px;margin-top:-6.5px;pointer-events:none;background:${CHOICE_UME_DAY} center/contain no-repeat;}`,
    `${choiceScope}::after{content:"";position:absolute;right:14px;top:50%;width:26px;height:10px;margin-top:-5px;pointer-events:none;background:${CHOICE_MIZUHIKI_DAY} center/contain no-repeat;opacity:.9;}`,
    // 悬停态：黑溜涂金线（深夜转弁柄朱漆）+ 亮朱和梅与古金水引
    `${choiceScope}:hover{background:${CHOICE_CORNERS_HOVER},var(--rj-mini-asanoha) right center/108px 100% no-repeat,var(--rj-choice-hover-bg,#221614);border-color:var(--rj-choice-hover-border,rgba(214,174,102,.80));color:var(--rj-choice-hover-ink,#f8efe0);transform:translateY(-2px);box-shadow:inset 0 0 0 3px transparent,inset 0 0 0 4px rgba(214,174,102,.32),0 12px 26px rgba(18,11,9,.30),0 3px 8px rgba(18,11,9,.18);}`,
    `${choiceScope}:hover::before{background:${CHOICE_UME_HOVER} center/contain no-repeat;}`,
    `${choiceScope}:hover::after{background:${CHOICE_MIZUHIKI_HOVER} center/contain no-repeat;opacity:1;}`,
    // 按下态：传统深弁柄朱漆
    `${choiceScope}:active{background:${CHOICE_CORNERS_HOVER},var(--rj-choice-active-bg,#8c2921);border-color:var(--rj-choice-active-border,rgba(236,202,138,.78));color:var(--rj-choice-active-ink,#faf2e4);transform:translateY(0);box-shadow:0 5px 14px rgba(68,20,16,.26);}`,
    `@media (max-width:640px){${choiceScope}{min-height:40px;padding:8px 40px 8px 34px;}${choiceScope}::before{left:12px;width:11px;height:11px;margin-top:-5.5px;}${choiceScope}::after{right:10px;width:20px;}}`,
].join('\n');

const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const ring = (color, width) => `drop-shadow(${width}px 0 0 ${color}) drop-shadow(-${width}px 0 0 ${color}) drop-shadow(0 ${width}px 0 ${color}) drop-shadow(0 -${width}px 0 ${color})`;
const fillMix = (percent, base) => `color-mix(in srgb,var(--igs-hud-fill-color) ${percent}%,${base})`;

// 状态栏（0px 锐利方角古和纸 + 四角组子回纹折角 + 顶部墨溜涂卷轴轨 + 右下麻叶暗纹；情绪签做成双框阳刻「方章朱印」）
export const RETRO_JP_HUD_THEME = Object.freeze({
    neutral: '#887668',
    vars: '--igs-hud-bar-like:#9c2c23;--igs-hud-bar-trust:#23493b;--igs-hud-bar-cold:#4a6673;--igs-hud-bar-know:#b88b42;--igs-hud-bar-grudge:#824d43;--igs-hud-bar-desire:#b84c3e;--igs-hud-bar-1:#9c2c23;--igs-hud-bar-2:#23493b;--igs-hud-bar-3:#b88b42;--igs-hud-bar-4:#6b546b;--igs-hud-bar-5:#436b60;--igs-hud-bar-6:#85624c;',
    panel: `background:${MINI_KUMIKO_DAY},var(--rj-mini-asanoha) right bottom/96px 64px no-repeat,linear-gradient(90deg,transparent,var(--rj-rail,rgba(40,27,22,.84)) 18px,var(--rj-rail,rgba(40,27,22,.84)) calc(100% - 18px),transparent) 0 0/100% 2.5px no-repeat,var(--rj-hud-bg,rgba(244,235,218,.93));border:1.5px solid var(--rj-outer,rgba(44,30,24,.56));border-radius:${s(1)};box-shadow:var(--rj-shadow,0 ${s(12)} ${s(28)} rgba(28,18,14,.17),0 ${s(2)} ${s(6)} rgba(28,18,14,.08));-webkit-backdrop-filter:none;backdrop-filter:none;`,
    toast: `background:${MINI_KUMIKO_DAY},var(--rj-mini-asanoha) right bottom/96px 64px no-repeat,var(--rj-toast-bg,rgba(244,235,218,.95));border:1.5px solid var(--rj-outer,rgba(44,30,24,.56));border-radius:${s(1)};box-shadow:var(--rj-shadow,0 ${s(12)} ${s(28)} rgba(28,18,14,.17),0 ${s(2)} ${s(6)} rgba(28,18,14,.08));color:var(--rj-ink,#2a1f1a);text-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;`,
    ink: '#2a1f1a',
    emotion: `position:relative;padding:${s(1)} ${s(9)} ${s(1)} ${s(17)};border:1.5px solid var(--rj-crimson,#9c2c23);border-radius:${s(1)};background:var(--rj-crimson-soft,rgba(156,44,35,.11));box-shadow:inset 0 0 0 1px rgba(244,235,218,.7),inset 0 0 0 2px rgba(156,44,35,.35);color:var(--rj-crimson,#9c2c23);font-weight:600;letter-spacing:.16em;text-shadow:none;`,
    emotionBefore: `content:"";position:absolute;left:${s(6)};top:50%;width:${s(5.5)};height:${s(5.5)};margin-top:${s(-2.75)};transform:rotate(45deg);background:var(--rj-crimson,#9c2c23);`,
    avatar: `filter:${ring('rgba(244,235,218,.94)', 1.5)} ${ring('rgba(44,30,24,.55)', 1)} drop-shadow(0 2px 6px rgba(26,17,14,.22));`,
    badge: `content:"";position:absolute;right:${s(-2)};bottom:${s(-2)};width:${s(15)};height:${s(15)};border-radius:${s(1)};background:${RJ_BADGE_CREST} center/${s(11)} ${s(11)} no-repeat,var(--rj-crimson,#9c2c23);box-shadow:0 ${s(2)} ${s(5)} rgba(58,20,16,.30);`,
    placeholder: 'background:var(--rj-crimson-soft,rgba(156,44,35,.11));box-shadow:inset 0 0 0 1px var(--rj-inner,rgba(184,139,66,.56));color:var(--rj-crimson,#9c2c23);border-radius:1px;',
    placeholderSvg: 'fill:none;stroke:var(--rj-crimson,#9c2c23);stroke-width:1.4;',
    track: `height:${s(4.5)};border:1px solid var(--rj-outer,rgba(44,30,24,.36));border-radius:0;background:repeating-linear-gradient(90deg,transparent 0 ${s(14)},rgba(184,139,66,.26) ${s(14)} ${s(15)}),var(--rj-hud-track,rgba(42,29,24,.13));`,
    fill: `background:linear-gradient(90deg,${fillMix(84, '#9c2c23')},${fillMix(56, '#b88b42')}) !important;border-radius:0;`,
    value: 'font-weight:600;letter-spacing:.04em;color:var(--rj-ink,#2a1f1a);',
});

// 物品演出卡框：方角古和纸 + 四角组子回纹折角 + 右下淡麻叶和纹 + 顶缘墨漆双轨，右上花菱作动作分色
export const RETRO_JP_ITEM_FRAME = Object.freeze({
    mention: 'var(--rj-crimson,#9c2c23)',
    ink: 'var(--rj-ink,#2a1f1a)',
    card: `background:${MINI_KUMIKO_DAY},var(--rj-mini-asanoha) right bottom/110px 72px no-repeat,var(--rj-toast-bg,rgba(244,235,218,.95));border:1.5px solid var(--rj-outer,rgba(44,30,24,.56));border-radius:1px;box-shadow:var(--rj-shadow,0 12px 28px rgba(28,18,14,.17),0 2px 6px rgba(28,18,14,.08));padding:10px 28px 10px 14px;-webkit-backdrop-filter:none;backdrop-filter:none;`,
    before: `left:auto;bottom:auto;right:10px;top:9px;width:12px;height:12px;background:var(--igs-item-mark);-webkit-mask:${RJ_HANABISHI_MASK} center/contain no-repeat;mask:${RJ_HANABISHI_MASK} center/contain no-repeat;z-index:2;`,
    after: 'left:18px;right:18px;top:0;height:2.5px;background:var(--rj-rail,rgba(40,27,22,.84));',
    icon: 'background:var(--rj-crimson-soft,rgba(156,44,35,.11));border-radius:1px;box-shadow:inset 0 0 0 1px var(--rj-inner,rgba(184,139,66,.56));color:var(--rj-crimson,#9c2c23);',
    desc: 'color:var(--rj-ink-sub,#5e4c41);opacity:1;',
});
