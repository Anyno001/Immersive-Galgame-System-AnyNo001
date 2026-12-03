import { buildDialogFrameCss, scalePx } from './dialog-skin-frame.js';
import { DIALOG_FONT_NEO_XIHEI, DIALOG_FONT_NEO_ZHISONG, DIALOG_FONT_WENKAI } from './dialog-theme-typography.js';
import {
    MM_BEADS_L_MASK,
    MM_BEADS_R_MASK,
    MM_JELLY_FADE_MASK,
    MM_PEARL_CHAINS_L_MASK,
    MM_PEARL_CHAINS_R_MASK,
    MM_SHELL_CLUSTER_MASK,
    MM_SHELL_SINGLE_MASK,
    MM_WAIT_DROPLETS_MASK,
    MM_WAVE_BOTTOM_MASK,
} from './dialog-theme-mermaid-art.js';

export const DIALOG_SKIN_MERMAID = 'mermaid-deep';

// 深海人鱼（v3 简繁结合高定水膜重构）：
// - 骨架从简：零毛玻璃清澈光学水膜 + 极简双轨流线水波纹与贝母色散副线 + 边缘极淡纯矢量水底焦散光网；
// - 细节从繁：两侧轻垂手绘星月珍珠链（上实下虚渐隐）、波缘晶莹手绘小水珠、自然浮于水面之上的怀珠贝壳姓名区、
//   右侧预羽化渐隐消失的空灵大水母，以及句末 3 颗呼吸上浮的手绘晶莹小水珠续读符。
// - 一套统一海洋元素 × 4+1 套截然不同气质的海域配色（深海幻梦 / 晴海琉璃 / 鲛歌青赤 / 幽渊月紫 / 自由珠光），
//   并温和响应 #igs-overlay[data-igs-scene-time] 五时段水光演进。
export const MERMAID_TONES = Object.freeze([
    Object.freeze({
        id: 'ocean', label: '深海幻梦',
        veil: '#09193a', abyss: '#040c1e', line: '#dce8fc', hi: '#f8fbff',
        glow: '#d8baf8', irisA: '#d8baf8', irisB: '#92e4f8', accent: '#e5d2ff',
        thought: '#c5e3f9', pearlDeep: '#465e87',
    }),
    Object.freeze({
        id: 'lagoon', label: '晴海琉璃',
        veil: '#083a4c', abyss: '#04212f', line: '#d8f6f3', hi: '#f9fffe',
        glow: '#fff0c7', irisA: '#fff0c7', irisB: '#78ecf6', accent: '#fae5b2',
        thought: '#ccf2f0', pearlDeep: '#326a75',
    }),
    Object.freeze({
        id: 'coral', label: '鲛歌青赤',
        veil: '#0a272e', abyss: '#05151b', line: '#f3e0c5', hi: '#fff8ee',
        glow: '#f07668', irisA: '#f07668', irisB: '#f6ca8f', accent: '#f38173',
        thought: '#f5d8ce', pearlDeep: '#854642',
    }),
    Object.freeze({
        id: 'moon', label: '幽渊月紫',
        veil: '#161034', abyss: '#0a071a', line: '#e2d8fc', hi: '#f8f5ff',
        glow: '#8eeeff', irisA: '#8eeeff', irisB: '#ebacef', accent: '#9feaff',
        thought: '#cfe8ff', pearlDeep: '#4f427d',
    }),
    Object.freeze({
        id: 'custom', label: '自由珠光',
        veil: '#09193a', abyss: '#040c1e', line: '#dce8fc', hi: '#f8fbff',
        glow: '#d8baf8', irisA: '#d8baf8', irisB: '#92e4f8', accent: '#e5d2ff',
        thought: '#c5e3f9', pearlDeep: '#465e87', custom: true,
    }),
]);

export const MERMAID_TONE_DEFAULT = 'ocean';
export const MERMAID_ACCENT_DEFAULT = '#dce8fc';

export function normalizeMermaidTone(value) {
    return MERMAID_TONES.some((tone) => tone.id === value) ? value : MERMAID_TONE_DEFAULT;
}
export function normalizeMermaidAccent(value) {
    return /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : MERMAID_ACCENT_DEFAULT;
}

function hexToRgb(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function rgbToHsl(r, g, b) {
    const rn = r / 255; const gn = g / 255; const bn = b / 255;
    const max = Math.max(rn, gn, bn); const min = Math.min(rn, gn, bn);
    let h = 0; let s = 0; const l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
        else if (max === gn) h = (bn - rn) / d + 2;
        else h = (rn - gn) / d + 4;
        h /= 6;
    }
    return [h * 360, s, l];
}
function hslToHex(h, s, l) {
    const hn = (((h % 360) + 360) % 360) / 360;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const ch = (t) => {
        let tn = t;
        if (tn < 0) tn += 1;
        if (tn > 1) tn -= 1;
        if (tn < 1 / 6) return p + (q - p) * 6 * tn;
        if (tn < 1 / 2) return q;
        if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
        return p;
    };
    return `#${[ch(hn + 1 / 3), ch(hn), ch(hn - 1 / 3)].map((v) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0')).join('')}`;
}

export function mermaidToneVars(value, accentInput) {
    const tone = MERMAID_TONES.find((item) => item.id === normalizeMermaidTone(value)) || MERMAID_TONES[0];
    if (!tone.custom) {
        return {
            '--igs-mm-veil': tone.veil,
            '--igs-mm-abyss': tone.abyss,
            '--igs-mm-line': tone.line,
            '--igs-mm-hi': tone.hi,
            '--igs-mm-glow': tone.glow,
            '--igs-mm-iris-a': tone.irisA,
            '--igs-mm-iris-b': tone.irisB,
            '--igs-mm-accent': tone.accent,
            '--igs-mm-thought': tone.thought,
            '--igs-mm-pearl-deep': tone.pearlDeep,
        };
    }
    const baseHex = normalizeMermaidAccent(accentInput);
    const [r, g, b] = hexToRgb(baseHex);
    const [h, s] = rgbToHsl(r, g, b);
    const sat = Math.max(0.36, Math.min(0.72, s));
    const irisA = hslToHex(h + 42, Math.min(0.78, sat + 0.14), 0.8);
    const irisB = hslToHex(h - 32, Math.min(0.76, sat + 0.12), 0.78);
    const accent = hslToHex(h + 18, Math.min(0.84, sat + 0.16), 0.82);
    return {
        '--igs-mm-veil': hslToHex(h, Math.min(0.68, sat + 0.08), 0.14),
        '--igs-mm-abyss': hslToHex(h, Math.min(0.62, sat + 0.04), 0.07),
        '--igs-mm-line': hslToHex(h, Math.min(0.55, sat), 0.87),
        '--igs-mm-hi': hslToHex(h, Math.min(0.42, sat), 0.96),
        '--igs-mm-glow': irisA,
        '--igs-mm-iris-a': irisA,
        '--igs-mm-iris-b': irisB,
        '--igs-mm-accent': accent,
        '--igs-mm-thought': irisB,
        '--igs-mm-pearl-deep': hslToHex(h, Math.min(0.45, sat), 0.36),
    };
}

const VEIL = 'var(--igs-mm-veil,#09193a)';
const ABYSS = 'var(--igs-mm-abyss,#040c1e)';
export const MERMAID_PEARL = 'var(--igs-mm-line,#dce8fc)';
export const MERMAID_PEARL_HI = 'var(--igs-mm-hi,#f8fbff)';
const IRIS_A = 'var(--igs-mm-iris-a,#d8baf8)';
const IRIS_B = 'var(--igs-mm-iris-b,#92e4f8)';
const ACCENT = 'var(--igs-mm-accent,#e5d2ff)';
const PEARL_DEEP = 'var(--igs-mm-pearl-deep,#465e87)';

export const MERMAID_SHELL_MASK = MM_SHELL_SINGLE_MASK;
export const MERMAID_SHELL_CLUSTER_MASK = MM_SHELL_CLUSTER_MASK;

const tint = (color, alpha) => `color-mix(in srgb,${color} ${Math.round(alpha * 100)}%,transparent)`;
export const mermaidDeep = (alpha) => tint(VEIL, alpha);
export const mermaidAbyss = (alpha) => tint(ABYSS, alpha);
export const mermaidPearl = (alpha) => tint(MERMAID_PEARL, alpha);
const pearlHi = (alpha) => tint(MERMAID_PEARL_HI, alpha);
const irisA = (alpha) => tint(IRIS_A, alpha);
const irisB = (alpha) => tint(IRIS_B, alpha);
const accentTint = (alpha) => tint(ACCENT, alpha);
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// 温润珠光珍珠（选项两端、HUD情绪与进度末端、标题/战斗名牌复用）。
export const MERMAID_PEARL_DOT = `radial-gradient(circle at 34% 30%,#fff 0,${MERMAID_PEARL_HI} 24%,${MERMAID_PEARL} 56%,${PEARL_DEEP} 88%,transparent 92%)`;

// 顶沿极简双轨流线水波纹（纯白遮罩，放进 ::before 的多图层 mask，实时吃贝母虹彩渐变）。
const WAVE_RIM_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 50" preserveAspectRatio="none"><defs><linearGradient id="g1" x1="0" x2="1" y1="0" y2="0"><stop offset="0%" stop-color="#fff" stop-opacity="0"/><stop offset="9%" stop-color="#fff" stop-opacity=".86"/><stop offset="50%" stop-color="#fff" stop-opacity="1"/><stop offset="91%" stop-color="#fff" stop-opacity=".86"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></linearGradient><linearGradient id="g2" x1="0" x2="1" y1="0" y2="0"><stop offset="0%" stop-color="#fff" stop-opacity="0"/><stop offset="22%" stop-color="#fff" stop-opacity=".56"/><stop offset="78%" stop-color="#fff" stop-opacity=".56"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path d="M24,33 C112,33 178,27 272,30 C385,33 492,35 600,32.5 C722,30 842,25 958,30 C1046,33.5 1112,33 1176,33" fill="none" stroke="url(#g1)" stroke-width="1.35"/><path d="M48,36.2 C136,36.2 198,30.2 290,33 C400,35.8 502,37.4 600,35.2 C718,32.8 840,28.2 950,33 C1038,36.4 1098,36.2 1152,36.2" fill="none" stroke="url(#g2)" stroke-width=".95"/><path d="M290,26 C415,17 530,28 640,25.5 C760,22.5 875,15 985,25" fill="none" stroke="url(#g2)" stroke-width=".7" stroke-opacity=".58"/></svg>');

// 边缘极淡水底焦散光网（白丝半透，避开正中阅读区）。
const CAUSTICS_BG = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 204" preserveAspectRatio="none"><g fill="none" stroke="#fff" stroke-linecap="round"><path d="M-20 44 C90 24,190 68,310 48 S540 18,660 46 S910 74,1040 42 S1160 30,1230 50" stroke-width="1.15" stroke-opacity=".16"/><path d="M-10 88 C110 66,230 108,360 82 S600 56,730 90 S960 114,1100 78 S1180 70,1220 86" stroke-width=".9" stroke-opacity=".11"/><path d="M-20 60 C120 84,260 34,410 62 S680 90,820 54 S1030 30,1220 64" stroke-width=".9" stroke-opacity=".13"/><path d="M78 24 C132 62,92 112,152 158" stroke-width=".85" stroke-opacity=".1"/><path d="M936 22 C980 66,924 118,970 166" stroke-width=".85" stroke-opacity=".1"/><path d="M1086 24 C1052 70,1112 110,1076 164" stroke-width=".85" stroke-opacity=".11"/></g></svg>');

// 贝母虹彩渐变：供顶沿波浪、垂坠珠链、怀珠贝壳、渐隐水母共用。
const IRIS_GRAD = `linear-gradient(100deg,${MERMAID_PEARL} 0%,${IRIS_A} 26%,#fff 50%,${IRIS_B} 74%,${MERMAID_PEARL} 100%)`;
const SHELL_GRAD = `linear-gradient(135deg,#fff 0%,${MERMAID_PEARL_HI} 34%,${IRIS_A} 72%,${IRIS_B} 100%)`;
const JELLY_GRAD = `linear-gradient(164deg,#fff 0%,${MERMAID_PEARL_HI} 18%,${IRIS_B} 48%,${IRIS_A} 76%,transparent 98%)`;

const overlayScope = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_MERMAID}"]`;
const scope = `#igs-overlay .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_MERMAID}"]`;

// 5 时段细腻水光微调（保留用户自选海域主调，仅演进水缘色温与水母呼吸亮度），并统一挂载遮罩变量避免重复内联 Data URI。
const TIME_RULES = [
    `${overlayScope}{--igs-mm-rim-tint:${irisB(0.14)};--igs-mm-veil-mid:.72;--igs-mm-veil-bot:.90;--igs-mm-jelly-hi:.36;--igs-mm-jelly-lo:.14;--igs-mm-mw:${WAVE_RIM_MASK};--igs-mm-mcl:${MM_PEARL_CHAINS_L_MASK};--igs-mm-mcr:${MM_PEARL_CHAINS_R_MASK};--igs-mm-mbl:${MM_BEADS_L_MASK};--igs-mm-mbr:${MM_BEADS_R_MASK};--igs-mm-msh:${MM_SHELL_SINGLE_MASK};--igs-mm-mjf:${MM_JELLY_FADE_MASK};--igs-mm-mwd:${MM_WAIT_DROPLETS_MASK};}`,
    `${overlayScope}[data-igs-scene-time="dawn"]{--igs-mm-rim-tint:rgba(246,214,224,.16);--igs-mm-veil-mid:.68;--igs-mm-veil-bot:.86;--igs-mm-jelly-hi:.32;--igs-mm-jelly-lo:.12;}`,
    `${overlayScope}[data-igs-scene-time="day"]{--igs-mm-rim-tint:rgba(255,250,232,.16);--igs-mm-veil-mid:.65;--igs-mm-veil-bot:.85;--igs-mm-jelly-hi:.28;--igs-mm-jelly-lo:.10;}`,
    `${overlayScope}[data-igs-scene-time="dusk"]{--igs-mm-rim-tint:rgba(247,186,170,.18);--igs-mm-veil-mid:.71;--igs-mm-veil-bot:.88;--igs-mm-jelly-hi:.34;--igs-mm-jelly-lo:.13;}`,
    `${overlayScope}[data-igs-scene-time="night"]{--igs-mm-rim-tint:${irisB(0.14)};--igs-mm-veil-mid:.74;--igs-mm-veil-bot:.91;--igs-mm-jelly-hi:.38;--igs-mm-jelly-lo:.15;}`,
    `${overlayScope}[data-igs-scene-time="midnight"]{--igs-mm-rim-tint:${irisA(0.16)};--igs-mm-veil-mid:.78;--igs-mm-veil-bot:.93;--igs-mm-jelly-hi:.42;--igs-mm-jelly-lo:.17;}`,
];

const DIALOG_BG = [
    CAUSTICS_BG,
    `linear-gradient(90deg,transparent 0%,${irisA(0.36)} 24%,${pearlHi(0.46)} 50%,${irisB(0.36)} 76%,transparent 100%)`,
    'radial-gradient(ellipse 64% 58px at 50% 42px,var(--igs-mm-rim-tint),transparent 74%)',
    `radial-gradient(ellipse 34% 62px at 14% 34px,${mermaidAbyss(0.42)},transparent 72%)`,
    `radial-gradient(ellipse 36% 70px at 18% 46px,${irisA(0.1)},transparent 72%)`,
    `linear-gradient(180deg,transparent 0%,${mermaidDeep(0.3)} 20%,${mermaidDeep(0.72)} 44%,${mermaidAbyss(0.9)} 100%)`,
].join(',');

// 宽屏 ::before 遮罩堆叠：清澈流线水波纹 + 左右渐隐手绘垂坠珍珠链 + 波缘晶莹手绘小水珠。
const BEFORE_MASK_WIDE = 'var(--igs-mm-mw),var(--igs-mm-mcl),var(--igs-mm-mcr),var(--igs-mm-mbl),var(--igs-mm-mbr)';
const BEFORE_POS_WIDE = '0 14px,left 14px top 44px,right 118px top 41px,left 26px top 18px,right 148px top 16px';
const BEFORE_SIZE_WIDE = '100% 50px,66px 114px,58px 94px,44px 24px,62px 28px';

// 旁白态宽屏：多一枚居中静谧手绘小贝壳。
const BEFORE_MASK_NARR = `${BEFORE_MASK_WIDE},var(--igs-mm-msh)`;
const BEFORE_POS_NARR = `${BEFORE_POS_WIDE},center 24px`;
const BEFORE_SIZE_NARR = `${BEFORE_SIZE_WIDE},22px 19px`;

// 窄屏（<=640px）：收拢两侧珠链，保留极简水波纹与右上角两颗晶莹小水珠。
const BEFORE_MASK_MOBILE = 'var(--igs-mm-mw),var(--igs-mm-mbl)';
const BEFORE_POS_MOBILE = '0 12px,right 14px top 14px';
const BEFORE_SIZE_MOBILE = '100% 44px,36px 20px';

export const MERMAID_DIALOG_STYLE = [
    ...TIME_RULES,
    buildDialogFrameCss(DIALOG_SKIN_MERMAID, {
        height: 202,
        text: { top: 58, speakerTop: 64, right: 112, bottom: 24, left: 86 },
        rise: 0,
        flush: true,
        frameCss: `background-color:transparent;background-image:${DIALOG_BG};background-position:0 0,6% calc(100% - 6px),0 0,0 0,0 0,0 0;background-size:100% 100%,88% 1px,100% 100%,100% 100%,100% 100%,100% 100%;background-repeat:no-repeat;border:0;border-radius:0;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;isolation:isolate;`,
        // 姓名自然浮在水波主线微上方，零底盒、零多余英文副标，仅前置一枚小巧怀珠贝壳。
        speakerCss: `left:82px;top:10px;width:max-content;max-width:calc(100% - 164px);height:32px;line-height:32px;margin:0;padding:0 0 0 28px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:none;border:0;font-size:20px;font-weight:400;letter-spacing:.16em;text-shadow:0 0 14px ${irisB(0.56)},0 1px 4px rgba(2,10,22,.94),0 0 18px rgba(2,10,22,.7);`,
        textCss: 'letter-spacing:.06em;line-height:1.88;text-shadow:0 1px 2px rgba(2,10,22,.92),0 2px 10px rgba(2,10,22,.64);',
        mobilePlate: 1,
    }),
    // 确保对话框内所有内容层位于装饰伪元素之上。
    `${scope}>:is(.igs-progress,.igs-divider,.igs-text,.igs-controls,#igs-dialog-bar){position:relative;z-index:1;}`,
    `${scope} .igs-speaker{position:absolute;z-index:2;}`,
    // 姓名牌前置：小巧温润的手绘怀珠贝壳（叠贝母虹彩渐变）。
    scalePx(`${scope} .igs-speaker::before{content:"";position:absolute;left:0;top:50%;width:21px;height:19px;margin-top:-9.5px;background:${SHELL_GRAD};-webkit-mask:var(--igs-mm-msh) center/contain no-repeat;mask:var(--igs-mm-msh) center/contain no-repeat;filter:drop-shadow(0 0 6px ${accentTint(0.7)}) drop-shadow(0 1px 2px rgba(2,10,22,.85));}`),
    // ::before：清澈流线水波纹 + 左右渐隐手绘垂坠珍珠链 + 晶莹手绘小水珠（全海域实时变色）。
    scalePx(`${scope}::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:0;background:${IRIS_GRAD};-webkit-mask-image:${BEFORE_MASK_WIDE};mask-image:${BEFORE_MASK_WIDE};-webkit-mask-position:${BEFORE_POS_WIDE};mask-position:${BEFORE_POS_WIDE};-webkit-mask-size:${BEFORE_SIZE_WIDE};mask-size:${BEFORE_SIZE_WIDE};-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;filter:drop-shadow(0 0 5px ${accentTint(0.42)});}`),
    // 旁白态：水波居中多一枚静谧小贝壳。
    scalePx(`${scope}:not([data-igs-has-speaker="1"])::before{-webkit-mask-image:${BEFORE_MASK_NARR};mask-image:${BEFORE_MASK_NARR};-webkit-mask-position:${BEFORE_POS_NARR};mask-position:${BEFORE_POS_NARR};-webkit-mask-size:${BEFORE_SIZE_NARR};mask-size:${BEFORE_SIZE_NARR};}`),
    // ::after：右侧预羽化渐隐消失的手绘空灵大水母（含浮现→渐隐缓慢呼吸）。
    scalePx(`${scope}::after{content:"";position:absolute;right:10px;top:12px;width:124px;height:178px;max-height:calc(100% - 14px);pointer-events:none;z-index:0;background:${JELLY_GRAD};-webkit-mask:var(--igs-mm-mjf) center/contain no-repeat;mask:var(--igs-mm-mjf) center/contain no-repeat;filter:drop-shadow(0 0 9px ${irisB(0.36)});opacity:var(--igs-mm-jelly-hi,.36);animation:igs-mm-jelly 8.6s ease-in-out infinite alternate;will-change:transform,opacity;}`),
    '@keyframes igs-mm-jelly{0%{transform:translateY(3px) rotate(-1.2deg);opacity:var(--igs-mm-jelly-lo,.14);}55%{transform:translateY(-2px) rotate(.6deg);opacity:var(--igs-mm-jelly-hi,.36);}100%{transform:translateY(-4px) rotate(1.3deg);opacity:calc(var(--igs-mm-jelly-lo,.14) * .85);}}',
    `#igs-overlay[data-igs-paused] .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_MERMAID}"]::after{animation-play-state:paused;}`,
    `@media (prefers-reduced-motion: reduce){${scope}::after{animation:none;opacity:calc(var(--igs-mm-jelly-hi,.36) * .72);}}`,
    // 内心独白随当前海域流转清澈海蓝/珠光文楷。
    `${scope} .igs-text[data-igs-text-type="thought"]{font-family:${DIALOG_FONT_WENKAI};color:var(--igs-mm-thought,#c5e3f9)!important;}`,
    // 工具栏、无毛玻璃清澈水膜输入栏与珠光发送键。
    `${scope} #igs-dialog-bar .igs-icon-btn{color:${mermaidPearl(0.76)};}`,
    `${scope} #igs-dialog-bar .igs-icon-btn:hover{color:${MERMAID_PEARL_HI};background:${mermaidPearl(0.12)};}`,
    `${scope} .igs-input{font-family:${DIALOG_FONT_NEO_XIHEI};background:${mermaidAbyss(0.62)};border:0;border-radius:3px;color:${MERMAID_PEARL_HI};box-shadow:inset 0 1px 0 ${mermaidPearl(0.24)},inset 0 -1px 0 ${irisB(0.18)};text-shadow:none;}`,
    `${scope} .igs-input::placeholder{color:${mermaidPearl(0.56)};}`,
    `${scope} .igs-input:focus{background:${mermaidAbyss(0.84)};box-shadow:inset 0 1px 0 ${pearlHi(0.45)},inset 0 -1px 0 ${accentTint(0.38)};}`,
    `${scope} .igs-send-btn{font-family:${DIALOG_FONT_NEO_XIHEI};background:${MERMAID_PEARL_HI};border:0;border-radius:3px;color:${ABYSS};font-weight:500;letter-spacing:.12em;box-shadow:0 0 10px ${accentTint(0.35)};text-shadow:none;}`,
    `${scope} .igs-send-btn:hover{background:${ACCENT};}`,
    // HUD 进度条末端流光珍珠。
    `${overlayScope} #igs-status-hud .igs-hud-fill{position:relative;}`,
    `${overlayScope} #igs-status-hud .igs-hud-fill::after{content:"";position:absolute;right:calc(-3.5px * var(--igs-hud-scale,1));top:50%;width:calc(7px * var(--igs-hud-scale,1));height:calc(7px * var(--igs-hud-scale,1));margin-top:calc(-3.5px * var(--igs-hud-scale,1));border-radius:50%;background:${MERMAID_PEARL_DOT};box-shadow:0 0 7px ${pearlHi(0.9)};pointer-events:none;}`,
    // 开启容器查询：桌面端窄栏/内嵌模式（如 375–420px 容器）同样自动切入清爽窄屏排版，不再依赖浏览器总视口宽度。
    `${overlayScope} #igs-dialog-layer{container-type:inline-size;}`,
    // 窄屏与窄容器（<=640px）：收拢左右珠链与右侧水母，把阅读宽度完整让给正文。
    `@media (max-width:640px){${scalePx(`${scope},${scope}[data-igs-has-speaker="1"]{padding-left:24px;padding-right:24px;}${scope}{padding-top:50px;}${scope}[data-igs-has-speaker="1"]{padding-top:56px;}${scope} .igs-speaker{left:22px;top:10px;max-width:calc(100% - 44px);font-size:17.5px;padding-left:24px;}${scope} .igs-speaker::before{width:18px;height:16px;margin-top:-8px;}${scope}::before{-webkit-mask-image:${BEFORE_MASK_MOBILE};mask-image:${BEFORE_MASK_MOBILE};-webkit-mask-position:${BEFORE_POS_MOBILE};mask-position:${BEFORE_POS_MOBILE};-webkit-mask-size:${BEFORE_SIZE_MOBILE};mask-size:${BEFORE_SIZE_MOBILE};}${scope}::after{display:none;}`)}}`,
    `@container (max-width:640px){${scalePx(`${scope},${scope}[data-igs-has-speaker="1"]{padding-left:24px;padding-right:24px;}${scope}{padding-top:50px;}${scope}[data-igs-has-speaker="1"]{padding-top:56px;}${scope} .igs-speaker{left:22px;top:10px;max-width:calc(100% - 44px);font-size:17.5px;padding-left:24px;}${scope} .igs-speaker::before{width:18px;height:16px;margin-top:-8px;}${scope}::before{-webkit-mask-image:${BEFORE_MASK_MOBILE};mask-image:${BEFORE_MASK_MOBILE};-webkit-mask-position:${BEFORE_POS_MOBILE};mask-position:${BEFORE_POS_MOBILE};-webkit-mask-size:${BEFORE_SIZE_MOBILE};mask-size:${BEFORE_SIZE_MOBILE};}${scope}::after{display:none;}`)}}`,
].join('\n');

// 句末等待续读符：跟随皮肤或选用气泡时，替换为 3 颗错落呼吸上浮的手绘晶莹小水珠。
const waitOn = `${overlayScope}[data-igs-click-wait="on"]:is(:not([data-igs-click-wait-glyph]),[data-igs-click-wait-glyph="bubbles"])`;
export const MERMAID_CLICK_WAIT_STYLE = [
    `${waitOn} #igs-text::after{width:1.15em;height:1.25em;margin-left:.22em;vertical-align:-.16em;background:radial-gradient(circle at 34% 30%,#fff 0,${MERMAID_PEARL_HI} 42%,${ACCENT} 86%,${IRIS_B} 100%);-webkit-mask:var(--igs-mm-mwd) center/contain no-repeat;mask:var(--igs-mm-mwd) center/contain no-repeat;filter:drop-shadow(0 0 5px ${accentTint(0.82)});animation:igs-mm-drop 2.2s ease-in-out infinite,igs-cw-in .35s ease-out backwards;}`,
    `${waitOn} #igs-text[data-igs-typewriter="running"]::after{opacity:0;animation:none;}`,
    '@keyframes igs-mm-drop{0%,100%{transform:translateY(1.5px) scale(.94);opacity:.62;}50%{transform:translateY(-3px) scale(1.06);opacity:1;}}',
    `@media (prefers-reduced-motion: reduce){${waitOn} #igs-text::after{animation:none!important;}}`,
].join('\n');

// 选项条：悬在暗流里的珠贝长签（纤细贝母双轨 + 两端小珍珠 + 悬停绽放手绘怀珠贝壳与折射光）。
const choiceScope = `${overlayScope} .igs-option-bubble`;
export const MERMAID_CHOICE_STYLE = [
    `${choiceScope}{box-sizing:border-box;min-height:46px;padding:11px 46px;border:0;border-radius:0;background:${MERMAID_PEARL_DOT} left 18px center/7px 7px no-repeat,${MERMAID_PEARL_DOT} right 18px center/7px 7px no-repeat,linear-gradient(90deg,transparent,${mermaidPearl(0.54)} 18%,${mermaidPearl(0.54)} 82%,transparent) left top/100% 1px no-repeat,linear-gradient(90deg,transparent,${irisA(0.36)} 22%,${irisB(0.36)} 78%,transparent) left bottom/100% 1px no-repeat,linear-gradient(90deg,transparent,${mermaidDeep(0.8)} 14%,${mermaidDeep(0.84)} 86%,transparent);box-shadow:none;color:#f1f6ff;letter-spacing:.12em;text-shadow:0 1px 4px rgba(2,10,22,.86);}`,
    `${choiceScope}::before{content:"";position:absolute;left:32px;top:50%;width:16px;height:14px;margin-top:-7px;background:${SHELL_GRAD};-webkit-mask:var(--igs-mm-msh) center/contain no-repeat;mask:var(--igs-mm-msh) center/contain no-repeat;opacity:0;transform:scale(.75);transition:opacity .22s,transform .22s,filter .22s;pointer-events:none;}`,
    `${choiceScope}:hover,${choiceScope}:focus-visible{background:${MERMAID_PEARL_DOT} left 18px center/8px 8px no-repeat,${MERMAID_PEARL_DOT} right 18px center/8px 8px no-repeat,linear-gradient(90deg,transparent,${pearlHi(0.9)} 16%,${accentTint(0.84)} 50%,${pearlHi(0.9)} 84%,transparent) left top/100% 1px no-repeat,linear-gradient(90deg,transparent,${irisA(0.68)} 18%,${irisB(0.68)} 82%,transparent) left bottom/100% 1px no-repeat,radial-gradient(ellipse 52% 130% at 50% 50%,${irisB(0.24)},${irisA(0.12)} 50%,transparent 78%),linear-gradient(90deg,transparent,${mermaidDeep(0.9)} 12%,${mermaidAbyss(0.92)} 88%,transparent);color:#fff;text-shadow:0 0 12px ${accentTint(0.68)},0 1px 4px rgba(2,10,22,.92);}`,
    `${choiceScope}:hover::before,${choiceScope}:focus-visible::before{opacity:1;transform:scale(1);filter:drop-shadow(0 0 5px ${accentTint(0.82)});}`,
    `${choiceScope}:active{transform:translateY(1px);}`,
    `@media (max-width:640px){${choiceScope}{padding:10px 30px;letter-spacing:.08em;}${choiceScope}::before{left:22px;width:14px;height:12px;margin-top:-6px;}}`,
].join('\n');

const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const fill = (percent) => `color-mix(in srgb,var(--igs-hud-fill-color) ${percent}%,${MERMAID_PEARL_HI})`;

// 状态栏零件（严格零左竖条、纯平清澈半透、零拟物鼓包与上下描边，右侧轻羽化融入画面）：
export const MERMAID_HUD_THEME = Object.freeze({
    neutral: '#bcd6e8',
    toast: `background:linear-gradient(90deg,transparent 0%,${mermaidAbyss(0.84)} 14%,${mermaidAbyss(0.84)} 86%,transparent 100%);border:0;border-radius:0;box-shadow:none;padding-inline:26px;color:${MERMAID_PEARL_HI};-webkit-backdrop-filter:none;backdrop-filter:none;`,
    panel: `background:linear-gradient(90deg,${mermaidAbyss(0.76)} 0%,${mermaidAbyss(0.72)} 78%,transparent 100%);border:0;border-radius:0;box-shadow:none;padding-right:${s(26)};-webkit-backdrop-filter:none;backdrop-filter:none;`,
    ink: '#f1f6ff',
    emotion: `padding:${s(1)} ${s(9)} ${s(1)} ${s(19)};border:0;border-radius:999px;background:${mermaidPearl(0.14)};box-shadow:none;color:${MERMAID_PEARL_HI};letter-spacing:.08em;text-shadow:none;position:relative;`,
    emotionBefore: `content:"";position:absolute;left:${s(6)};top:50%;width:${s(10)};height:${s(9)};margin-top:${s(-4.5)};background:${SHELL_GRAD};-webkit-mask:var(--igs-mm-msh) center/contain no-repeat;mask:var(--igs-mm-msh) center/contain no-repeat;`,
    avatar: `background:${mermaidDeep(0.88)};box-shadow:0 0 0 1px ${mermaidPearl(0.54)};`,
    placeholder: `background:${mermaidDeep(0.9)};color:${MERMAID_PEARL_HI};`,
    placeholderSvg: `stroke:${MERMAID_PEARL_HI};stroke-width:1.1;`,
    track: `height:${s(3)};border:0;border-radius:999px;background:${mermaidPearl(0.2)};overflow:hidden;`,
    fill: `background:linear-gradient(90deg,${fill(80)},${MERMAID_PEARL_HI}) !important;border-radius:999px;box-shadow:none;`,
    value: `font-weight:400;color:${mermaidPearl(0.88)};`,
});

// 物品演出卡片（严格零左竖条、纯平清澈水膜、零拟物鼓包，仅保留动作圆点与右下手绘贝壳海星簇暗印）。
export const MERMAID_ITEM_FRAME = Object.freeze({
    mention: '#c5e3f9',
    ink: '#f1f6ff',
    card: `background:${mermaidAbyss(0.86)};border:0;border-radius:2px;box-shadow:none;padding-left:20px;padding-right:24px;-webkit-backdrop-filter:none;backdrop-filter:none;overflow:hidden;`,
    before: 'left:7px;top:7px;width:8px;height:8px;border-radius:50%;background:var(--igs-item-mark);',
    after: `right:6px;bottom:-4px;width:72px;height:52px;opacity:.22;background:${SHELL_GRAD};-webkit-mask:${MM_SHELL_CLUSTER_MASK} center/contain no-repeat;mask:${MM_SHELL_CLUSTER_MASK} center/contain no-repeat;`,
    icon: `background:${mermaidDeep(0.86)};border-radius:50%;box-shadow:none;color:${MERMAID_PEARL_HI};`,
});

// 纵向剧情日志阅读器专属样式（与主阅读器 / 通讯模式三端同魂）：
// - 独立挂载手绘遮罩变量与 5 时段微调，即使用户仅在纵向阅读选「深海人鱼」也完整呈现；
// - 背景薄纱实时跟随 4+1 海域配色（--igs-mm-veil / --igs-mm-abyss），叠加淡焦散光网、左上轻垂手绘珠链与右上渐隐呼吸大水母；
// - 姓名配手绘怀珠贝壳、场景分隔配手绘波浪贝壳底轨、旁白首标配 3 颗晶莹水珠、心里话切海域偏光文楷、底栏与返回键同步清澈深海水膜。
const LOG_OV = `#igs-overlay[data-igs-log-skin="${DIALOG_SKIN_MERMAID}"]`;
const LOG_ON = `#igs-overlay[data-igs-log-reader="on"][data-igs-log-skin="${DIALOG_SKIN_MERMAID}"]`;
const LOG = `${LOG_OV} #igs-log`;
export const MERMAID_LOG_READER_STYLE = [
    `${LOG_OV}{--igs-log-plate:${mermaidDeep(0.84)};--igs-log-line:${mermaidPearl(0.24)};--igs-log-thought:var(--igs-mm-thought,#c5e3f9);--igs-log-acc:${MERMAID_PEARL_HI};--igs-mm-log-rim:${irisB(0.14)};--igs-mm-log-jhi:.22;--igs-mm-log-jlo:.09;--igs-mm-msh:${MM_SHELL_SINGLE_MASK};--igs-mm-mcl:${MM_PEARL_CHAINS_L_MASK};--igs-mm-mbl:${MM_BEADS_L_MASK};--igs-mm-mjf:${MM_JELLY_FADE_MASK};--igs-mm-mwd:${MM_WAIT_DROPLETS_MASK};--igs-mm-mwb:${MM_WAVE_BOTTOM_MASK};}`,
    `${LOG_OV}[data-igs-scene-time="dawn"]{--igs-mm-log-rim:rgba(246,214,224,.16);--igs-mm-log-jhi:.19;--igs-mm-log-jlo:.08;}`,
    `${LOG_OV}[data-igs-scene-time="day"]{--igs-mm-log-rim:rgba(255,250,232,.18);--igs-mm-log-jhi:.17;--igs-mm-log-jlo:.07;}`,
    `${LOG_OV}[data-igs-scene-time="dusk"]{--igs-mm-log-rim:rgba(247,186,170,.18);--igs-mm-log-jhi:.21;--igs-mm-log-jlo:.09;}`,
    `${LOG_OV}[data-igs-scene-time="midnight"]{--igs-mm-log-rim:${irisA(0.16)};--igs-mm-log-jhi:.27;--igs-mm-log-jlo:.11;}`,
    // 清澈深海光学幕布：实时随海域换色，上缘柔和羽化并透出淡焦散光网。
    `${LOG} .igs-log-veil{overflow:hidden;background:radial-gradient(ellipse 74% 34% at 50% 4%,var(--igs-mm-log-rim),transparent 66%),${CAUSTICS_BG} center top/100% 240px no-repeat,linear-gradient(to top,${ABYSS} 0%,color-mix(in srgb,${VEIL} 86%,${ABYSS}) 58%,${mermaidDeep(0.92)} 78%,${mermaidDeep(0.68)} 90%,transparent 100%);}`,
    // 左上轻垂手绘珠链 + 晶莹水珠（低调不抢正文）。
    `${LOG} .igs-log-veil::before{content:"";position:absolute;left:10px;top:38px;width:82px;height:146px;pointer-events:none;background:${IRIS_GRAD};opacity:.22;-webkit-mask-image:var(--igs-mm-mcl),var(--igs-mm-mbl);mask-image:var(--igs-mm-mcl),var(--igs-mm-mbl);-webkit-mask-position:left 0 top 20px,left 18px top 2px;mask-position:left 0 top 20px,left 18px top 2px;-webkit-mask-size:66px 118px,38px 22px;mask-size:66px 118px,38px 22px;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;filter:drop-shadow(0 0 5px ${accentTint(0.42)});}`,
    // 右上预羽化渐隐消失的手绘大水母。
    `${LOG} .igs-log-veil::after{content:"";position:absolute;right:6px;top:46px;width:136px;height:196px;pointer-events:none;background:${JELLY_GRAD};-webkit-mask:var(--igs-mm-mjf) center/contain no-repeat;mask:var(--igs-mm-mjf) center/contain no-repeat;filter:drop-shadow(0 0 9px ${irisB(0.32)});opacity:var(--igs-mm-log-jhi,.22);animation:igs-mm-log-jelly 9s ease-in-out infinite alternate;}`,
    '@keyframes igs-mm-log-jelly{0%{transform:translateY(3px) rotate(-1.1deg);opacity:var(--igs-mm-log-jlo,.09);}55%{transform:translateY(-2px) rotate(.6deg);opacity:var(--igs-mm-log-jhi,.22);}100%{transform:translateY(-4px) rotate(1.2deg);opacity:calc(var(--igs-mm-log-jlo,.09) * .85);}}',
    `#igs-overlay[data-igs-paused][data-igs-log-skin="${DIALOG_SKIN_MERMAID}"] #igs-log .igs-log-veil::after{animation-play-state:paused;}`,
    // 姓名：手绘怀珠贝壳 + 珠光新致宋。
    `${LOG} .igs-log-name{display:inline-flex;align-items:center;gap:7px;font-family:${DIALOG_FONT_NEO_ZHISONG};font-weight:400;color:${ACCENT};letter-spacing:.14em;text-shadow:0 0 10px ${irisB(0.4)},0 1px 3px rgba(2,10,22,.86);}`,
    `${LOG} .igs-log-name::before{content:"";width:15px;height:13px;flex:none;background:${SHELL_GRAD};-webkit-mask:var(--igs-mm-msh) center/contain no-repeat;mask:var(--igs-mm-msh) center/contain no-repeat;filter:drop-shadow(0 0 5px ${accentTint(0.68)});}`,
    // 情绪胶囊：纯平无高光描边。
    `${LOG} .igs-log-chip{box-shadow:none;letter-spacing:.08em;}`,
    // 场景分隔：纵向居中排版，下方承托手绘波浪贝壳底轨（不与左右短线冲突）。
    `${LOG} .igs-log-scene{flex-direction:column;gap:5px;font-family:${DIALOG_FONT_NEO_ZHISONG};letter-spacing:.24em;color:${MERMAID_PEARL_HI};}`,
    `${LOG} .igs-log-scene::before{display:none;}`,
    `${LOG} .igs-log-scene::after{width:min(260px,78%);height:20px;border-top:0;background:${IRIS_GRAD};-webkit-mask:var(--igs-mm-mwb) center/contain no-repeat;mask:var(--igs-mm-mwb) center/contain no-repeat;opacity:.8;filter:drop-shadow(0 0 5px ${accentTint(0.42)});}`,
    // 列表内物品/来电小卡：纯平清澈深海水膜，零上下描边、零左竖条。
    `${LOG} .igs-log-card{border-radius:2px;background:${mermaidAbyss(0.84)};box-shadow:none;}`,
    // 旁白首标（未手动覆盖形状时）：3 颗上浮手绘晶莹小水珠。
    `${LOG_OV}:not([data-igs-click-wait-glyph]) #igs-log .igs-log-row.is-narr .igs-log-text::before{width:.86em;height:.94em;margin-right:.46em;vertical-align:-.12em;background:radial-gradient(circle at 34% 30%,#fff 0,${MERMAID_PEARL_HI} 42%,${ACCENT} 88%);-webkit-mask:var(--igs-mm-mwd) center/contain no-repeat;mask:var(--igs-mm-mwd) center/contain no-repeat;filter:drop-shadow(0 0 4px ${accentTint(0.75)});}`,
    // 心里话（整段与行内）：文楷 + 当前海域偏光清蓝/珠光色。
    `${LOG} .igs-log-row.is-thought .igs-log-text,${LOG} .igs-log-text .igs-thought{font-family:${DIALOG_FONT_WENKAI};color:var(--igs-mm-thought,#c5e3f9)!important;}`,
    // 返回实景按钮与底栏输入/发送键同步当前海域纯平水膜。
    `${LOG} .igs-log-live{background:${mermaidAbyss(0.84)};color:${MERMAID_PEARL_HI};box-shadow:none;}`,
    `${LOG_ON} #igs-dialog-layer .igs-dialog .igs-input{background:${mermaidAbyss(0.78)}!important;color:${MERMAID_PEARL_HI}!important;border-radius:2px!important;box-shadow:none!important;}`,
    `${LOG_ON} #igs-dialog-layer .igs-dialog .igs-send-btn{background:${MERMAID_PEARL_HI}!important;color:${ABYSS}!important;border-radius:2px!important;box-shadow:none!important;}`,
    `@media (prefers-reduced-motion: reduce){${LOG} .igs-log-veil::after{animation:none!important;opacity:calc(var(--igs-mm-log-jhi,.22) * .72);}}`,
].join('\n');
