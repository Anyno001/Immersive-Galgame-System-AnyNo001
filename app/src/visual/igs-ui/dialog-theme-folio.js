import { buildDialogFrameCss, scalePx, stroke } from './dialog-skin-frame.js';

export const DIALOG_SKIN_FOLIO = 'luminous-folio';

// 浮光画笺：全宽敞开式薄纱（左右不封死、去卡片感），上下双轨渐隐银线配欧式藤蔓花蕾与星芒菱结，
// 底层透出极淡星盘圆弧与手绘花蔓暗纹，右下续读标为蘸水钢笔尖。
// 支持「素白雾纱（柔润珠贝冷灰白，不刺眼、不偏黄）」与「烟墨纯黑（大厂纯冷近黑）」两档雾纱 + 5套清冽强调色。
export const FOLIO_TONES = Object.freeze([
    Object.freeze({ id: 'day', label: '素白雾纱' }),
    Object.freeze({ id: 'night', label: '烟墨纯黑' }),
]);
export const FOLIO_TONE_DEFAULT = 'day';

export const FOLIO_ACCENTS = Object.freeze([
    Object.freeze({
        id: 'prussian',
        label: '普鲁士蓝',
        day: { accent: '#3861ad', hi: '#24488c', ink: '#ffffff', soft: '#d6e2f5', softInk: '#1c3870', thought: '#3b5a94' },
        night: { accent: '#76a3ee', hi: '#9ec0f7', ink: '#0f141f', soft: '#1c2436', softInk: '#dce9ff', thought: '#a7c0ec' },
    }),
    Object.freeze({
        id: 'rose',
        label: '暮色玫瑰',
        day: { accent: '#c44c6c', hi: '#a13552', ink: '#ffffff', soft: '#f5dfe6', softInk: '#7a213b', thought: '#9e3f5b' },
        night: { accent: '#e57693', hi: '#f79eb5', ink: '#1c0c11', soft: '#2b1c23', softInk: '#ffe0e8', thought: '#ebaebe' },
    }),
    Object.freeze({
        id: 'iris',
        label: '鸢尾暮紫',
        day: { accent: '#6a5bb3', hi: '#514296', ink: '#ffffff', soft: '#e4e0f5', softInk: '#3d307a', thought: '#5b4c9e' },
        night: { accent: '#a595ec', hi: '#c4b7f8', ink: '#130f24', soft: '#221e36', softInk: '#eae4ff', thought: '#c4b9f2' },
    }),
    Object.freeze({
        id: 'teal',
        label: '青黛松烟',
        day: { accent: '#327c7a', hi: '#22615f', ink: '#ffffff', soft: '#d8eceb', softInk: '#184d4b', thought: '#326d6a' },
        night: { accent: '#6ac2bc', hi: '#95dad5', ink: '#0b1b1a', soft: '#18292a', softInk: '#d8f5f2', thought: '#9dd6d1' },
    }),
    Object.freeze({
        id: 'silver',
        label: '极简银墨',
        day: { accent: '#2c3342', hi: '#171c26', ink: '#ffffff', soft: '#dce1ea', softInk: '#1e232e', thought: '#4a5264' },
        night: { accent: '#e2e7f0', hi: '#ffffff', ink: '#111319', soft: '#232631', softInk: '#f2f5fa', thought: '#c4cbd9' },
    }),
]);
export const FOLIO_ACCENT_DEFAULT = 'prussian';

export function normalizeFolioTone(value) {
    return FOLIO_TONES.some((t) => t.id === value) ? value : FOLIO_TONE_DEFAULT;
}

export function normalizeFolioAccent(value) {
    return FOLIO_ACCENTS.some((a) => a.id === value) ? value : FOLIO_ACCENT_DEFAULT;
}

export function folioThemeVars(toneValue, accentValue) {
    const tone = normalizeFolioTone(toneValue);
    const accent = FOLIO_ACCENTS.find((a) => a.id === normalizeFolioAccent(accentValue)) || FOLIO_ACCENTS[0];
    const p = accent[tone];
    const isNight = tone === 'night';
    return {
        '--igs-fl-accent': p.accent,
        '--igs-fl-accent-hi': p.hi,
        '--igs-fl-accent-ink': p.ink,
        '--igs-fl-soft': p.soft,
        '--igs-fl-soft-ink': p.softInk,
        '--igs-fl-thought': p.thought,
        '--igs-fl-ink': isNight ? '#f2f4f8' : '#1b202a',
        '--igs-fl-ink2': isNight ? '#c4cbd8' : '#464e61',
        '--igs-fl-muted': isNight ? '#8b93a6' : '#687185',
        '--igs-fl-line': isNight ? 'rgba(242,244,248,.14)' : 'rgba(27,32,42,.15)',
        '--igs-fl-orn': isNight ? 'rgba(226,234,248,.68)' : 'rgba(54,58,72,.52)',
        '--igs-fl-orn-soft': isNight ? 'rgba(226,234,248,.22)' : 'rgba(54,58,72,.17)',
        '--igs-fl-veil-top': isNight ? 'rgba(14,15,20,0)' : 'rgba(242,239,235,0)',
        '--igs-fl-veil-name': isNight ? 'rgba(14,15,20,.68)' : 'rgba(241,238,234,.73)',
        '--igs-fl-veil-body': isNight ? 'rgba(14,15,20,.86)' : 'rgba(238,235,230,.87)',
        '--igs-fl-veil-bot': isNight ? 'rgba(12,13,18,.94)' : 'rgba(234,230,225,.93)',
        '--igs-fl-opt-bg': isNight ? 'rgba(20,22,29,.84)' : 'rgba(242,239,235,.84)',
        '--igs-fl-opt-hi': isNight ? 'rgba(34,38,48,.94)' : 'rgba(248,246,242,.95)',
        '--igs-fl-hud-bg': isNight ? 'rgba(16,18,24,.78)' : 'rgba(240,237,233,.80)',
        '--igs-fl-sheet': isNight ? 'rgba(16,17,22,.89)' : 'rgba(240,237,233,.92)',
        '--igs-fl-sheet-bar': isNight ? 'rgba(18,20,26,.96)' : 'rgba(235,232,227,.95)',
        '--igs-fl-bg-deep': isNight ? '#0e1014' : '#e3e0dc',
        '--igs-fl-fold-bg': isNight ? 'rgba(242,244,248,.09)' : 'rgba(27,32,42,.075)',
        '--igs-fl-fold-ink': isNight ? '#dce2ef' : '#283042',
    };
}

export const FOLIO_ACCENT = 'var(--igs-fl-accent,#3861ad)';
export const FOLIO_ACCENT_INK = 'var(--igs-fl-accent-ink,#ffffff)';
export const FOLIO_ORN = 'var(--igs-fl-orn,rgba(38,52,82,.56))';
export const FOLIO_ORN_SOFT = 'var(--igs-fl-orn-soft,rgba(38,52,82,.18))';
export const FOLIO_INK = 'var(--igs-fl-ink,#1b202a)';

const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// 四芒星花结（姓名左徽与通用小标，作遮罩用、填强调色）
export const FOLIO_STAR_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M10 1Q10.9 9.1 19 10Q10.9 10.9 10 19Q9.1 10.9 1 10Q9.1 9.1 10 1Z" fill="#000"/><path d="M10 4.5L15.5 10L10 15.5L4.5 10Z" fill="none" stroke="#000" stroke-width="1"/><circle cx="3" cy="3" r=".9" fill="#000"/><circle cx="17" cy="17" r=".9" fill="#000"/></svg>');

// 选项两侧精致对称花蔓括弧（作遮罩用、填强调色）
const OPT_LACE_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 42 18"><g fill="none" stroke="#000" stroke-linecap="round"><path d="M40 9H18L12 3L6 9L12 15L18 9" stroke-width="1.1"/><path d="M22 9C25 3.5 32 3 34 6.5C35 8.2 32.8 9 31.6 7.8" stroke-width=".95"/><path d="M22 9C25 14.5 32 15 34 11.5C35 9.8 32.8 9 31.6 10.2" stroke-width=".95"/></g><circle cx="12" cy="9" r="1.6" fill="#000"/><circle cx="2.5" cy="9" r="1" fill="#000"/></svg>');

// 头像外围星轨双环
const AVA_RING_SVG = (color) => svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 54 54"><circle cx="27" cy="27" r="24.5" fill="none" stroke="${color}" stroke-width=".9" stroke-opacity=".55" stroke-dasharray="110 16 12 16"/><circle cx="27" cy="27" r="22" fill="none" stroke="${color}" stroke-width=".6" stroke-opacity=".35"/><path d="M27 .5Q27.6 3.4 30.5 4Q27.6 4.6 27 7.5Q26.4 4.6 23.5 4Q26.4 3.4 27 .5Z" fill="${color}"/><circle cx="48" cy="39" r="1.4" fill="${color}"/></svg>`);

// 整套雕花 SVG 生成器（昼暗两套色，保证在素白雾纱和烟墨纯黑上同等清锐）
function buildFloralLeft(strokeColor) {
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="44" viewBox="0 0 240 44"><g fill="none" stroke="${strokeColor}" stroke-linecap="round" stroke-linejoin="round"><path d="M236 32H34C19 32 8 25 9.5 15.5C10.8 7.8 20.5 6.8 23.2 13.5C25 18 19.8 22 16.4 18.8C14.5 17 15.8 14 18.2 14.6" stroke-width="1.2"/><path d="M36 32C42 21 54 15 62 21C67 24.8 62.5 29.8 58 27.6C55.2 26.2 56.5 22.8 59.4 23.5" stroke-width="1.05"/><path d="M22 32C16 37 8 38.5 5 35.2C3.4 33.4 5.5 31 7.6 32.2" stroke-width=".95"/><path d="M46 21Q52 10 61 11Q55 18 46 21Z" stroke-width=".9"/><path d="M28 19Q31 9 40 8Q36 16 28 19Z" stroke-width=".9"/><path d="M76 32C84 26 94 26 102 32C110 38 120 38 128 32C136 26.5 145 26.5 152 32" stroke-width=".9" stroke-opacity=".78"/><path d="M168 32L173 27.5L178 32L173 36.5Z" stroke-width=".95"/><path d="M188 32C194 28 202 28 208 32" stroke-width=".85" stroke-opacity=".7"/></g><circle cx="173" cy="32" r="1.4" fill="${strokeColor}"/><path d="M68 11Q68.5 14.5 72 15Q68.5 15.5 68 19Q67.5 15.5 64 15Q67.5 14.5 68 11Z" fill="${strokeColor}" fill-opacity=".85"/><circle cx="159" cy="29" r="1.1" fill="${strokeColor}" fill-opacity=".7"/></svg>`);
}

function buildTopRight(strokeColor) {
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="230" height="34" viewBox="0 0 230 34"><g fill="none" stroke="${strokeColor}" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18H68M116 18H206" stroke-width=".9" stroke-opacity=".6"/><path d="M92 5L103 18L92 31L81 18Z" stroke-width="1.05"/><path d="M92 9.5L98.5 18L92 26.5L85.5 18Z" stroke-width=".75" stroke-opacity=".7"/><path d="M78 18C72 10 60 10 56 15.5C53.8 18.5 57.5 21 60 19" stroke-width="1"/><path d="M106 18C112 10 124 10 128 15.5C130.2 18.5 126.5 21 124 19" stroke-width="1"/><path d="M138 18C146 11 158 11 164 18C170 24 182 24 188 18" stroke-width=".9" stroke-opacity=".8"/><path d="M206 18C216 18 224 13 222 8.2C220.6 5 215.5 5.6 215.2 8.8C215 10.8 217.5 11.4 218.6 10" stroke-width="1.1"/><path d="M196 18C201 23 209 24.5 213 21.8" stroke-width=".9" stroke-opacity=".75"/></g><path d="M92 12Q92.7 17.3 98 18Q92.7 18.7 92 24Q91.3 18.7 86 18Q91.3 17.3 92 12Z" fill="${strokeColor}"/><circle cx="48" cy="18" r="1.2" fill="${strokeColor}" fill-opacity=".75"/><circle cx="134" cy="18" r="1.2" fill="${strokeColor}" fill-opacity=".75"/></svg>`);
}

function buildCenterCrest(strokeColor) {
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="150" height="20" viewBox="0 0 150 20"><g fill="none" stroke="${strokeColor}" stroke-linecap="round"><path d="M6 10H52M98 10H144" stroke-width=".85" stroke-opacity=".5"/><path d="M75 2L84 10L75 18L66 10Z" stroke-width="1"/><path d="M62 10C56 4 46 4 42 8.5C40.5 10.2 43 12 45 10.6" stroke-width=".95"/><path d="M88 10C94 4 104 4 108 8.5C109.5 10.2 107 12 105 10.6" stroke-width=".95"/><path d="M58 10C52 15 44 15.5 39 13" stroke-width=".8" stroke-opacity=".65"/><path d="M92 10C98 15 106 15.5 111 13" stroke-width=".8" stroke-opacity=".65"/></g><path d="M75 5.2Q75.6 9.4 79.8 10Q75.6 10.6 75 14.8Q74.4 10.6 70.2 10Q74.4 9.4 75 5.2Z" fill="${strokeColor}"/><circle cx="32" cy="10" r="1.1" fill="${strokeColor}" fill-opacity=".75"/><circle cx="118" cy="10" r="1.1" fill="${strokeColor}" fill-opacity=".75"/></svg>`);
}

function buildBgArt(strokeColor) {
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="210" viewBox="0 0 1000 210" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="${strokeColor}"><circle cx="885" cy="162" r="144" stroke-width="1.1"/><circle cx="885" cy="162" r="124" stroke-width=".75" stroke-dasharray="6 8"/><circle cx="885" cy="162" r="92" stroke-width=".9"/><line x1="720" y1="162" x2="1000" y2="162" stroke-width=".7"/><line x1="885" y1="10" x2="885" y2="210" stroke-width=".7"/><path d="M-10 188C48 154 82 108 148 114C190 118 202 152 176 168C156 180 132 164 142 144" stroke-width="1.2"/><path d="M88 126Q104 84 144 86Q126 118 88 126Z" stroke-width="1"/><path d="M56 154Q42 116 76 102Q82 136 56 154Z" stroke-width="1"/></g><path d="M775 102Q776 109 783 110Q776 111 775 118Q774 111 767 110Q774 109 775 102Z" fill="${strokeColor}"/><path d="M832 56Q832.7 61 838 62Q832.7 63 832 68Q831.3 63 826 62Q831.3 61 832 56Z" fill="${strokeColor}"/></svg>`);
}

function buildNibTrail(strokeColor) {
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="82" height="22" viewBox="0 0 82 22"><g fill="none" stroke="${strokeColor}" stroke-linecap="round"><path d="M4 16C18 16 24 7 38 11C50 14.5 62 11 80 11" stroke-width="1" stroke-opacity=".8"/><path d="M26 11C23 5.5 16 5.5 14.5 9C13.8 10.8 16.5 12 18 10.4" stroke-width=".9" stroke-opacity=".75"/><path d="M52 13C56 18 63 18.5 66 15.5" stroke-width=".85" stroke-opacity=".65"/></g><path d="M45 3Q45.5 6.5 49 7Q45.5 7.5 45 11Q44.5 7.5 41 7Q44.5 6.5 45 3Z" fill="${strokeColor}" fill-opacity=".85"/><circle cx="66" cy="6" r="1.1" fill="${strokeColor}" fill-opacity=".75"/></svg>`);
}

const DAY_ORN = 'rgba(54,58,72,.52)';
const DAY_ART = 'rgba(58,62,76,.09)';
const NIGHT_ORN = 'rgba(226,234,248,.68)';
const NIGHT_ART = 'rgba(226,234,248,.085)';

const LINE_Y = 58;
const scope = `#igs-overlay .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_FOLIO}"]`;
const nightScope = `#igs-overlay[data-igs-folio-tone="night"] .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_FOLIO}"]`;
const overlayScope = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_FOLIO}"]`;

function dialogLayers(orn, art) {
    return [
        buildFloralLeft(orn),
        buildTopRight(orn),
        buildCenterCrest(orn),
        buildNibTrail(orn),
        `linear-gradient(90deg,transparent 1%,${FOLIO_ORN} 10%,${FOLIO_ORN} 84%,transparent 99%)`,
        `linear-gradient(90deg,transparent 6%,${FOLIO_ORN_SOFT} 18%,${FOLIO_ORN_SOFT} 72%,transparent 94%)`,
        `linear-gradient(90deg,transparent 2%,${FOLIO_ORN_SOFT} 14%,${FOLIO_ORN_SOFT} 78%,transparent 98%)`,
        `linear-gradient(90deg,transparent 1%,${FOLIO_ORN} 12%,${FOLIO_ORN} 86%,transparent 99%)`,
        buildBgArt(art),
        'linear-gradient(180deg,var(--igs-fl-veil-top,rgba(242,239,235,0)) 0,var(--igs-fl-veil-name,rgba(241,238,234,.73)) 22%,var(--igs-fl-veil-body,rgba(238,235,230,.87)) 38%,var(--igs-fl-veil-bot,rgba(234,230,225,.93)) 100%)',
    ].join(',');
}

const DIALOG_POS = `left 16px top ${LINE_Y - 32}px,right 22px top ${LINE_Y - 18}px,center bottom 6px,right 52px bottom 18px,left ${LINE_Y}px,left ${LINE_Y + 3}px,left bottom 18px,left bottom 15px,0 0,0 0`;
const DIALOG_SIZE = '240px 44px,230px 34px,150px 20px,82px 22px,100% 1px,100% 1px,100% 1px,100% 1px,100% 100%,100% 100%';

export const FOLIO_DIALOG_STYLE = [
    buildDialogFrameCss(DIALOG_SKIN_FOLIO, {
        height: 204,
        text: { top: 54, speakerTop: 74, right: 86, bottom: 26, left: 86 },
        rise: 0,
        flush: true,
        frameCss: `background-color:transparent;background-image:${dialogLayers(DAY_ORN, DAY_ART)};background-position:${DIALOG_POS};background-size:${DIALOG_SIZE};background-repeat:no-repeat;border:0;border-radius:0;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;`,
        speakerCss: `left:82px;top:${LINE_Y - 38}px;width:max-content;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:calc(100% - 160px);height:32px;line-height:32px;padding:0 0 0 26px;background:none;border:0;font-size:21px;font-weight:400;letter-spacing:.2em;text-shadow:0 1px 0 rgba(255,255,255,.55);`,
        textCss: 'letter-spacing:.05em;line-height:1.86;text-shadow:0 1px 0 rgba(255,255,255,.5);',
    }),
    // 姓名左侧四芒星花结
    scalePx(`${scope} .igs-speaker::before{content:"";position:absolute;left:2px;top:50%;width:16px;height:16px;margin-top:-8px;background:${FOLIO_ACCENT};-webkit-mask:${FOLIO_STAR_MASK} center/contain no-repeat;mask:${FOLIO_STAR_MASK} center/contain no-repeat;}`),
    // 烟墨纯黑模式：切换全套浅银雕花、深冷黑雾纱与高对比浅字
    `${nightScope}{background-image:${dialogLayers(NIGHT_ORN, NIGHT_ART)};}`,
    `${nightScope} .igs-speaker{color:#f2f4f8!important;text-shadow:${stroke('rgba(8,10,16,.45)')},0 1px 2px rgba(0,0,0,.72);}`,
    `${nightScope} .igs-text{color:#f2f4f8!important;text-shadow:${stroke('rgba(8,10,16,.38)')},0 1px 2px rgba(0,0,0,.72);}`,
    `${nightScope} .igs-text[data-igs-text-type="thought"]{color:var(--igs-fl-thought,#a7c0ec)!important;}`,
    `${nightScope} .igs-text[data-igs-text-type="narration"]{color:#c4cbd8!important;}`,
    // 窄屏收紧左右留白、隐去右侧长花饰以免拥挤
    `@media (max-width:640px){${scalePx(`${scope},${scope}[data-igs-has-speaker="1"]{padding-left:28px;padding-right:28px;}${scope} .igs-speaker{left:24px;max-width:calc(100% - 48px);}${scope}{background-size:180px 33px,0 0,110px 15px,54px 15px,100% 1px,100% 1px,100% 1px,100% 1px,100% 100%,100% 100%;}`)}}`,
].join('\n');

// 选项：两端渐隐敞开书笺长条 + 上下双轨渐隐线 + 左右对称精致花蔓括弧，选中实填高饱和强调色。
const choiceScope = `${overlayScope} .igs-option-bubble`;
export const FOLIO_CHOICE_STYLE = [
    `${choiceScope}{position:relative;box-sizing:border-box;min-height:46px;padding:10px 64px;border:0;border-radius:0;background:linear-gradient(90deg,transparent 6%,${FOLIO_ORN} 22%,${FOLIO_ORN} 78%,transparent 94%) left top/100% 1px no-repeat,linear-gradient(90deg,transparent 12%,${FOLIO_ORN_SOFT} 30%,${FOLIO_ORN_SOFT} 70%,transparent 88%) left 2px/100% 1px no-repeat,linear-gradient(90deg,transparent 6%,${FOLIO_ORN} 22%,${FOLIO_ORN} 78%,transparent 94%) left bottom/100% 1px no-repeat,linear-gradient(90deg,transparent 12%,${FOLIO_ORN_SOFT} 30%,${FOLIO_ORN_SOFT} 70%,transparent 88%) left calc(100% - 2px)/100% 1px no-repeat,linear-gradient(90deg,transparent 0%,var(--igs-fl-opt-bg,rgba(242,239,235,.84)) 12%,var(--igs-fl-opt-bg,rgba(242,239,235,.84)) 88%,transparent 100%);box-shadow:none;color:${FOLIO_INK};letter-spacing:.1em;text-shadow:none;transition:background .18s,color .18s,transform .18s;}`,
    `${choiceScope}::before,${choiceScope}::after{content:"";position:absolute;top:50%;width:40px;height:17px;margin-top:-8.5px;background:${FOLIO_ACCENT};-webkit-mask:${OPT_LACE_MASK} center/contain no-repeat;mask:${OPT_LACE_MASK} center/contain no-repeat;opacity:.82;pointer-events:none;transition:opacity .18s,background .18s;}`,
    `${choiceScope}::before{left:8%;}`,
    `${choiceScope}::after{right:8%;transform:scaleX(-1);}`,
    `${choiceScope}:hover{transform:translateY(-1px);background:linear-gradient(90deg,transparent 4%,${FOLIO_ACCENT} 20%,${FOLIO_ACCENT} 80%,transparent 96%) left top/100% 1px no-repeat,linear-gradient(90deg,transparent 4%,${FOLIO_ACCENT} 20%,${FOLIO_ACCENT} 80%,transparent 96%) left bottom/100% 1px no-repeat,linear-gradient(90deg,transparent 0%,var(--igs-fl-opt-hi,rgba(248,246,242,.95)) 10%,var(--igs-fl-opt-hi,rgba(248,246,242,.95)) 90%,transparent 100%);color:${FOLIO_ACCENT};}`,
    `${choiceScope}:hover::before,${choiceScope}:hover::after{opacity:1;}`,
    `${choiceScope}:active{transform:translateY(0);background:linear-gradient(90deg,transparent 0%,${FOLIO_ACCENT} 8%,${FOLIO_ACCENT} 92%,transparent 100%);color:${FOLIO_ACCENT_INK};}`,
    `${choiceScope}:active::before,${choiceScope}:active::after{background:${FOLIO_ACCENT_INK};opacity:.95;}`,
    `@media (max-width:640px){${choiceScope}{padding:10px 44px;}${choiceScope}::before,${choiceScope}::after{width:26px;}${choiceScope}::before{left:4%;}${choiceScope}::after{right:4%;}}`,
].join('\n');

const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const fill = (percent) => `color-mix(in srgb,var(--igs-hud-fill-color) ${percent}%,${FOLIO_ACCENT})`;

// 状态栏：向右渐隐的薄纱条、底缘卷蔓细线、头像星轨双环、纤细菱点进度条。
export const FOLIO_HUD_THEME = Object.freeze({
    neutral: '#687185',
    toast: `background:var(--igs-fl-sheet,rgba(240,237,233,.92));border:0;border-bottom:1px solid ${FOLIO_ORN};border-radius:0;box-shadow:0 8px 24px rgba(14,20,34,.18);color:${FOLIO_INK};`,
    panel: `background:linear-gradient(90deg,${FOLIO_ACCENT} 0,${FOLIO_ORN} 36%,transparent 96%) left bottom/100% 1px no-repeat,linear-gradient(90deg,var(--igs-fl-hud-bg,rgba(240,237,233,.80)) 0%,var(--igs-fl-hud-bg,rgba(240,237,233,.80)) 84%,transparent 100%);border:0;border-radius:0;box-shadow:none;padding-right:${s(34)};`,
    ink: FOLIO_INK,
    emotion: `padding:${s(1)} ${s(8)} ${s(1)} ${s(16)};border:0;border-radius:0;background:var(--igs-fl-soft,#d6e2f5);color:var(--igs-fl-soft-ink,#1c3870);letter-spacing:.08em;position:relative;`,
    emotionBefore: `content:"";position:absolute;left:${s(5)};top:50%;width:${s(8)};height:${s(8)};margin-top:${s(-4)};background:${FOLIO_ACCENT};-webkit-mask:${FOLIO_STAR_MASK} center/contain no-repeat;mask:${FOLIO_STAR_MASK} center/contain no-repeat;`,
    avatar: `filter:drop-shadow(0 0 1px ${FOLIO_ORN});`,
    badge: `content:"";position:absolute;inset:${s(-5)};background:${AVA_RING_SVG('#3861ad')} center/100% 100% no-repeat;pointer-events:none;`,
    placeholder: `background:var(--igs-fl-soft,#d6e2f5);color:var(--igs-fl-soft-ink,#1c3870);`,
    placeholderSvg: `stroke:var(--igs-fl-soft-ink,#1c3870);stroke-width:1.1;`,
    track: `height:${s(3)};border:0;border-radius:0;background:var(--igs-fl-line,rgba(27,32,42,.15));overflow:visible;`,
    fill: `background:${fill(72)} !important;border-radius:0;position:relative;`,
});
