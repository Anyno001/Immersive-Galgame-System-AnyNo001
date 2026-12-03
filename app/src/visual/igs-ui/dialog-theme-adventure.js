import { buildDialogFrameCss, scalePx } from './dialog-skin-frame.js';

export const DIALOG_SKIN_ADVENTURE_JOURNEY = 'adventure-journey';

// 冒险旅途（古典航海图双细古铜画框 × 象牙海图纸/深海靛炭 × 精致线稿罗盘星 × 零毛玻璃零拟物）：
// 1. 彻底废除旧版暗褐厚重皮革边框、铆钉缝线与三切片贴图，零 backdrop-filter 模糊、零左边缘竖条、零土黄泥灰。
// 2. 对话框为克制舒展的「古典航海图画框」：外 1px + 内 5px 双细古铜线框（右下径向留口避让线稿矢量罗盘星）+
//    顶底极细经纬刻度尺 + 扁平切角深靛制图铭牌骑缝左上沿。
// 3. 跟随 #igs-overlay[data-igs-scene-time]（morning/afternoon/dusk/night/late-night/midnight）自动演进：
//    白昼清透暖象牙海图纸配深靛墨字，黄昏微暖琥珀光，深夜切换深海靛炭半透层配柔和象牙字。
// 4. 选项为轻盈航海坐标悬浮细条（柔和投影 + 旋转指南星微亮 + 悬停古铜细边 + 按下深靛态）。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// 四芒指南星遮罩（供状态栏情绪签、头像角标、物品卡右上动作分色标记使用）
const ADV_STAR_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4L8 1Z" fill="#000"/></svg>');

// 选项左端罗盘星针遮罩（外细环 + 四芒指南针）
const ADV_NEEDLE_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18"><circle cx="9" cy="9" r="6.5" fill="none" stroke="#000" stroke-width="1" stroke-opacity=".55"/><path d="M9 2.2L10.6 7.4L15.8 9L10.6 10.6L9 15.8L7.4 10.6L2.2 9L7.4 7.4L9 2.2Z" fill="#000"/></svg>');

// 头像底角古铜罗盘星角标（纯内联 SVG）
const ADV_BADGE_STAR = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none"><path d="M8 1.5L9.5 6.5L14.5 8L9.5 9.5L8 14.5L6.5 9.5L1.5 8L6.5 6.5L8 1.5Z" fill="#faf6ee"/></svg>');

// 右下角精致线稿矢量罗盘星（纤细几何制图线稿，半实半空主方位星 + 8 方位细分刻度 + 中心细环）
function buildCompassRose(stroke, fill, solid) {
    return svgUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none">`
        + `<circle cx="48" cy="48" r="36" stroke="${stroke}" stroke-width=".9" stroke-opacity=".55"/>`
        + `<circle cx="48" cy="48" r="31" stroke="${stroke}" stroke-width=".7" stroke-dasharray="2 4" stroke-opacity=".5"/>`
        + `<circle cx="48" cy="48" r="16" stroke="${stroke}" stroke-width=".75" stroke-opacity=".45"/>`
        + `<g stroke="${stroke}" stroke-width=".8" stroke-opacity=".6">`
        + `<line x1="48" y1="8" x2="48" y2="14"/><line x1="48" y1="82" x2="48" y2="88"/>`
        + `<line x1="8" y1="48" x2="14" y2="48"/><line x1="82" y1="48" x2="88" y2="48"/>`
        + `<line x1="20" y1="20" x2="24" y2="24"/><line x1="76" y1="20" x2="72" y2="24"/>`
        + `<line x1="20" y1="76" x2="24" y2="72"/><line x1="76" y1="76" x2="72" y2="72"/>`
        + `</g>`
        + `<path d="M48 48L66 30L53 48L66 66L48 53L30 66L43 48L30 30L48 43Z" stroke="${stroke}" fill="${fill}" stroke-width=".85"/>`
        + `<path d="M48 11L53.5 42.5L48 48Z" fill="${stroke}" opacity=".78"/>`
        + `<path d="M48 11L42.5 42.5L48 48Z" stroke="${stroke}" stroke-width=".95"/>`
        + `<path d="M85 48L53.5 53.5L48 48Z" fill="${stroke}" opacity=".78"/>`
        + `<path d="M85 48L53.5 42.5L48 48Z" stroke="${stroke}" stroke-width=".95"/>`
        + `<path d="M48 85L42.5 53.5L48 48Z" fill="${stroke}" opacity=".78"/>`
        + `<path d="M48 85L53.5 53.5L48 48Z" stroke="${stroke}" stroke-width=".95"/>`
        + `<path d="M11 48L42.5 42.5L48 48Z" fill="${stroke}" opacity=".78"/>`
        + `<path d="M11 48L42.5 53.5L48 48Z" stroke="${stroke}" stroke-width=".95"/>`
        + `<circle cx="48" cy="48" r="3.2" fill="${solid}" stroke="${stroke}" stroke-width="1"/>`
        + `<circle cx="48" cy="48" r="1.2" fill="${stroke}"/>`
        + `</svg>`,
    );
}

const TIME_PALETTES = Object.freeze({
    morning: {
        bg: 'rgba(250,247,241,.87)',
        outer: 'rgba(154,121,70,.50)',
        inner: 'rgba(154,121,70,.27)',
        tick: 'rgba(154,121,70,.42)',
        shadow: '0 10px 26px rgba(24,38,54,.12),0 2px 6px rgba(24,38,54,.05)',
        ink: '#223142',
        inkSub: '#4d5f72',
        inkMuted: '#7a8a9a',
        thought: '#7b6344',
        bronze: '#9c7740',
        bronzeBright: '#b89154',
        bronzeSoft: 'rgba(156,119,64,.13)',
        nameBg: '#25384d',
        nameBorder: 'rgba(214,184,128,.72)',
        nameInk: '#faf6ee',
        namePip: '#dbb978',
        nameShadow: '0 5px 14px rgba(20,32,46,.22)',
        choiceBg: 'rgba(250,248,242,.92)',
        choiceLine: 'rgba(154,121,70,.34)',
        choiceInk: '#223142',
        choiceShadow: '0 10px 24px rgba(22,34,48,.15),0 3px 8px rgba(22,34,48,.08)',
        choiceHoverBg: 'rgba(253,250,243,.98)',
        choiceHoverBorder: '#aa8346',
        choiceHoverGlow: 'rgba(184,145,84,.14)',
        choiceHoverInk: '#1c2c3d',
        choiceActiveBg: '#25384d',
        choiceActiveBorder: '#cfa967',
        choiceActiveInk: '#faf6ee',
        hudBg: 'rgba(250,247,241,.90)',
        hudTrack: 'rgba(37,56,77,.11)',
        toastBg: 'rgba(250,247,241,.92)',
        toolHoverBg: 'rgba(156,119,64,.15)',
        toolHoverInk: '#84612e',
        compass: buildCompassRose('#8e6c38', 'rgba(158,122,67,.14)', '#faf7f1'),
    },
    afternoon: {
        bg: 'rgba(248,243,234,.87)',
        outer: 'rgba(160,124,68,.54)',
        inner: 'rgba(160,124,68,.29)',
        tick: 'rgba(160,124,68,.45)',
        shadow: '0 10px 26px rgba(26,38,52,.13),0 2px 6px rgba(26,38,52,.06)',
        ink: '#253240',
        inkSub: '#516170',
        inkMuted: '#7f8c99',
        thought: '#806443',
        bronze: '#a07a42',
        bronzeBright: '#be9758',
        bronzeSoft: 'rgba(160,122,66,.14)',
        nameBg: '#27394c',
        nameBorder: 'rgba(216,184,124,.74)',
        nameInk: '#fbf7ef',
        namePip: '#ddb978',
        nameShadow: '0 5px 14px rgba(20,32,46,.24)',
        choiceBg: 'rgba(249,244,236,.92)',
        choiceLine: 'rgba(160,124,68,.36)',
        choiceInk: '#253240',
        choiceShadow: '0 10px 24px rgba(22,34,48,.16),0 3px 8px rgba(22,34,48,.08)',
        choiceHoverBg: 'rgba(253,249,241,.98)',
        choiceHoverBorder: '#ae8749',
        choiceHoverGlow: 'rgba(190,151,88,.15)',
        choiceHoverInk: '#1d2b3b',
        choiceActiveBg: '#27394c',
        choiceActiveBorder: '#d1aa67',
        choiceActiveInk: '#fbf7ef',
        hudBg: 'rgba(248,243,234,.90)',
        hudTrack: 'rgba(39,57,76,.11)',
        toastBg: 'rgba(248,243,234,.92)',
        toolHoverBg: 'rgba(160,122,66,.15)',
        toolHoverInk: '#84612e',
        compass: buildCompassRose('#947039', 'rgba(160,122,66,.15)', '#f8f3ea'),
    },
    dusk: {
        bg: 'rgba(247,239,226,.88)',
        outer: 'rgba(166,118,62,.56)',
        inner: 'rgba(166,118,62,.31)',
        tick: 'rgba(166,118,62,.46)',
        shadow: '0 10px 26px rgba(34,28,36,.14),0 2px 6px rgba(34,28,36,.06)',
        ink: '#2b313e',
        inkSub: '#5b5d69',
        inkMuted: '#89858d',
        thought: '#89643d',
        bronze: '#a8763e',
        bronzeBright: '#c79354',
        bronzeSoft: 'rgba(168,118,62,.15)',
        nameBg: '#313c4f',
        nameBorder: 'rgba(224,182,118,.76)',
        nameInk: '#fcf5ea',
        namePip: '#e4bc78',
        nameShadow: '0 5px 14px rgba(26,26,38,.26)',
        choiceBg: 'rgba(249,241,229,.92)',
        choiceLine: 'rgba(166,118,62,.38)',
        choiceInk: '#2b313e',
        choiceShadow: '0 10px 24px rgba(30,24,32,.17),0 3px 8px rgba(30,24,32,.08)',
        choiceHoverBg: 'rgba(254,248,238,.98)',
        choiceHoverBorder: '#b68042',
        choiceHoverGlow: 'rgba(199,147,84,.16)',
        choiceHoverInk: '#242a36',
        choiceActiveBg: '#313c4f',
        choiceActiveBorder: '#d8ac67',
        choiceActiveInk: '#fcf5ea',
        hudBg: 'rgba(247,239,226,.90)',
        hudTrack: 'rgba(49,60,79,.12)',
        toastBg: 'rgba(247,239,226,.92)',
        toolHoverBg: 'rgba(168,118,62,.16)',
        toolHoverInk: '#8c5e2c',
        compass: buildCompassRose('#9b6c36', 'rgba(168,118,62,.16)', '#f7efe2'),
    },
    night: {
        // 深夜深海靛炭半透底：干净清透、零毛玻璃、零土黄泥灰
        bg: 'rgba(20,27,36,.88)',
        outer: 'rgba(210,176,118,.48)',
        inner: 'rgba(210,176,118,.22)',
        tick: 'rgba(210,176,118,.36)',
        shadow: '0 14px 30px rgba(6,10,16,.42),0 2px 8px rgba(6,10,16,.22)',
        ink: '#f2ece1',
        inkSub: '#c3ccd9',
        inkMuted: '#8e9cae',
        thought: '#d6be93',
        bronze: '#d2ae70',
        bronzeBright: '#e4c48a',
        bronzeSoft: 'rgba(210,174,112,.17)',
        nameBg: '#243548',
        nameBorder: 'rgba(220,188,130,.68)',
        nameInk: '#f8f2e6',
        namePip: '#e2c184',
        nameShadow: '0 6px 16px rgba(6,10,16,.40)',
        choiceBg: 'rgba(23,32,44,.90)',
        choiceLine: 'rgba(210,176,118,.34)',
        choiceInk: '#f2ece1',
        choiceShadow: '0 10px 24px rgba(4,8,14,.42),0 3px 8px rgba(4,8,14,.24)',
        choiceHoverBg: 'rgba(34,47,64,.96)',
        choiceHoverBorder: '#dfb979',
        choiceHoverGlow: 'rgba(210,174,112,.16)',
        choiceHoverInk: '#fbf6ec',
        choiceActiveBg: '#cfa96a',
        choiceActiveBorder: '#ebd09d',
        choiceActiveInk: '#16202c',
        hudBg: 'rgba(20,27,36,.90)',
        hudTrack: 'rgba(242,236,225,.12)',
        toastBg: 'rgba(20,27,36,.92)',
        toolHoverBg: 'rgba(210,174,112,.18)',
        toolHoverInk: '#e6c68b',
        compass: buildCompassRose('#d2ae70', 'rgba(210,174,112,.16)', '#161f2a'),
    },
});

function paletteVarsCss(p) {
    return [
        `--adv-bg:${p.bg};`,
        `--adv-outer:${p.outer};`,
        `--adv-inner:${p.inner};`,
        `--adv-tick:${p.tick};`,
        `--adv-shadow:${p.shadow};`,
        `--adv-ink:${p.ink};`,
        `--adv-ink-sub:${p.inkSub};`,
        `--adv-ink-muted:${p.inkMuted};`,
        `--adv-thought:${p.thought};`,
        `--adv-bronze:${p.bronze};`,
        `--adv-bronze-bright:${p.bronzeBright};`,
        `--adv-bronze-soft:${p.bronzeSoft};`,
        `--adv-name-bg:${p.nameBg};`,
        `--adv-name-border:${p.nameBorder};`,
        `--adv-name-ink:${p.nameInk};`,
        `--adv-name-pip:${p.namePip};`,
        `--adv-name-shadow:${p.nameShadow};`,
        `--adv-choice-bg:${p.choiceBg};`,
        `--adv-choice-line:${p.choiceLine};`,
        `--adv-choice-ink:${p.choiceInk};`,
        `--adv-choice-shadow:${p.choiceShadow};`,
        `--adv-choice-hover-bg:${p.choiceHoverBg};`,
        `--adv-choice-hover-border:${p.choiceHoverBorder};`,
        `--adv-choice-hover-glow:${p.choiceHoverGlow};`,
        `--adv-choice-hover-ink:${p.choiceHoverInk};`,
        `--adv-choice-active-bg:${p.choiceActiveBg};`,
        `--adv-choice-active-border:${p.choiceActiveBorder};`,
        `--adv-choice-active-ink:${p.choiceActiveInk};`,
        `--adv-hud-bg:${p.hudBg};`,
        `--adv-hud-track:${p.hudTrack};`,
        `--adv-toast-bg:${p.toastBg};`,
        `--adv-tool-hover-bg:${p.toolHoverBg};`,
        `--adv-tool-hover-ink:${p.toolHoverInk};`,
        `--adv-compass:${p.compass};`,
    ].join('');
}

const overlayScope = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_ADVENTURE_JOURNEY}"]`;
const scope = `#igs-overlay .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_ADVENTURE_JOURNEY}"]`;
const NIGHT_TIMES = ['night', 'late-night', 'midnight'];
const nightOverlays = (suffix = '') => NIGHT_TIMES.map((t) => `${overlayScope}[data-igs-scene-time="${t}"]${suffix}`).join(',');
const nightDialogs = (suffix = '') => NIGHT_TIMES.map((t) => `#igs-overlay[data-igs-scene-time="${t}"] .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_ADVENTURE_JOURNEY}"]${suffix}`).join(',');

const TIME_VAR_RULES = [
    `${overlayScope},${overlayScope}[data-igs-scene-time="day"],${overlayScope}[data-igs-scene-time="afternoon"]{${paletteVarsCss(TIME_PALETTES.afternoon)}}`,
    `${overlayScope}[data-igs-scene-time="dawn"],${overlayScope}[data-igs-scene-time="morning"]{${paletteVarsCss(TIME_PALETTES.morning)}}`,
    `${overlayScope}[data-igs-scene-time="dusk"]{${paletteVarsCss(TIME_PALETTES.dusk)}}`,
    `${nightOverlays()}{${paletteVarsCss(TIME_PALETTES.night)}}`,
];

// 顶/底极细经纬刻度尺 + 左上/右上/左下三枚制图准星角标（纯 CSS 线性渐变，1px 保持锐利）
const CHART_RULERS_BG = [
    'repeating-linear-gradient(90deg,var(--adv-tick,rgba(160,124,68,.45)) 0 1px,transparent 1px 48px)',
    'repeating-linear-gradient(90deg,var(--adv-inner,rgba(160,124,68,.29)) 0 1px,transparent 1px 12px)',
    'repeating-linear-gradient(90deg,var(--adv-tick,rgba(160,124,68,.45)) 0 1px,transparent 1px 48px)',
    'repeating-linear-gradient(90deg,var(--adv-inner,rgba(160,124,68,.29)) 0 1px,transparent 1px 12px)',
    'linear-gradient(var(--adv-bronze,#a07a42),var(--adv-bronze,#a07a42))',
    'linear-gradient(var(--adv-bronze,#a07a42),var(--adv-bronze,#a07a42))',
    'linear-gradient(var(--adv-bronze,#a07a42),var(--adv-bronze,#a07a42))',
    'linear-gradient(var(--adv-bronze,#a07a42),var(--adv-bronze,#a07a42))',
    'linear-gradient(var(--adv-bronze,#a07a42),var(--adv-bronze,#a07a42))',
    'linear-gradient(var(--adv-bronze,#a07a42),var(--adv-bronze,#a07a42))',
].join(',');

const CHART_RULERS_POS = [
    'left 168px top 5px',
    'left 168px top 5px',
    'left 24px bottom 5px',
    'left 24px bottom 5px',
    'left 9px top 9px',
    'left 9px top 9px',
    'right 9px top 9px',
    'right 9px top 9px',
    'left 9px bottom 9px',
    'left 9px bottom 9px',
].join(',');

const CHART_RULERS_SIZE = [
    'calc(100% - 216px) 5px',
    'calc(100% - 216px) 3px',
    'calc(100% - 118px) 5px',
    'calc(100% - 118px) 3px',
    '8px 1px',
    '1px 8px',
    '8px 1px',
    '1px 8px',
    '8px 1px',
    '1px 8px',
].join(',');

const CHART_RULERS_POS_MOBILE = [
    'left 116px top 4px',
    'left 116px top 4px',
    'left 18px bottom 4px',
    'left 18px bottom 4px',
    'left 8px top 8px',
    'left 8px top 8px',
    'right 8px top 8px',
    'right 8px top 8px',
    'left 8px bottom 8px',
    'left 8px bottom 8px',
].join(',');

const CHART_RULERS_SIZE_MOBILE = [
    'calc(100% - 134px) 4px',
    'calc(100% - 134px) 2px',
    'calc(100% - 82px) 4px',
    'calc(100% - 82px) 2px',
    '7px 1px',
    '1px 7px',
    '7px 1px',
    '1px 7px',
    '7px 1px',
    '1px 7px',
].join(',');

// 双细线四边内框渐变（用于 HUD 面板与 Toast，半透底上不需实色 box-shadow 遮底）
const INNER_FRAME_4PX = [
    'linear-gradient(var(--adv-inner,rgba(160,124,68,.29)),var(--adv-inner,rgba(160,124,68,.29))) 4px 4px/calc(100% - 8px) 1px no-repeat',
    'linear-gradient(var(--adv-inner,rgba(160,124,68,.29)),var(--adv-inner,rgba(160,124,68,.29))) 4px calc(100% - 4px)/calc(100% - 8px) 1px no-repeat',
    'linear-gradient(var(--adv-inner,rgba(160,124,68,.29)),var(--adv-inner,rgba(160,124,68,.29))) 4px 4px/1px calc(100% - 8px) no-repeat',
    'linear-gradient(var(--adv-inner,rgba(160,124,68,.29)),var(--adv-inner,rgba(160,124,68,.29))) calc(100% - 4px) 4px/1px calc(100% - 8px) no-repeat',
].join(',');

export const ADVENTURE_DIALOG_STYLE = [
    ...TIME_VAR_RULES,
    buildDialogFrameCss(DIALOG_SKIN_ADVENTURE_JOURNEY, {
        height: 174,
        text: { top: 26, speakerTop: 32, right: 92, bottom: 14, left: 36 },
        rise: 17,
        frameCss: 'background-color:var(--adv-bg,rgba(248,243,234,.87));border:1px solid var(--adv-outer,rgba(160,124,68,.54));border-radius:6px;box-shadow:var(--adv-shadow,0 10px 26px rgba(26,38,52,.13),0 2px 6px rgba(26,38,52,.06));-webkit-backdrop-filter:none;backdrop-filter:none;isolation:isolate;',
        speakerCss: 'left:28px;top:-17px;width:max-content;max-width:calc(100% - 56px);height:32px;line-height:30px;margin:0;padding:0 26px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border:1px solid var(--adv-name-border,rgba(216,184,124,.74));border-radius:3px;background:var(--adv-name-bg,#27394c);box-shadow:var(--adv-name-shadow,0 5px 14px rgba(20,32,46,.24));font-size:15px;font-weight:700;letter-spacing:.08em;text-shadow:none;',
        textCss: 'letter-spacing:.02em;line-height:1.78;text-shadow:none;',
        autoHeight: true,
        mobilePlate: 1,
    }),
    // 经纬刻度尺与制图角标（不随 scalePx 缩放 1px 线宽，保证极细刻度清晰）
    `${scope}{background-image:${CHART_RULERS_BG};background-position:${CHART_RULERS_POS};background-size:${CHART_RULERS_SIZE};background-repeat:no-repeat;}`,
    // 内古铜发丝细框（右下角径向蒙版自然避让线稿罗盘星）
    scalePx(`${scope}::before{content:"";position:absolute;inset:5px;border:1px solid var(--adv-inner,rgba(160,124,68,.29));border-radius:3px;pointer-events:none;z-index:0;-webkit-mask-image:radial-gradient(circle 66px at calc(100% - 26px) calc(100% - 24px),transparent 0 64%,#000 78%);mask-image:radial-gradient(circle 66px at calc(100% - 26px) calc(100% - 24px),transparent 0 64%,#000 78%);}`),
    // 右下角精致线稿矢量罗盘星（纤细几何制图线稿，零位图、不压正文）
    scalePx(`${scope}::after{content:"";position:absolute;right:10px;bottom:8px;width:72px;height:72px;pointer-events:none;z-index:2;opacity:.78;background:var(--adv-compass) center/contain no-repeat;}`),
    `${scope} > :is(.igs-progress,.igs-divider,.igs-text,.igs-controls,#igs-dialog-bar){position:relative;z-index:1;}`,
    `${scope} .igs-speaker{position:absolute;z-index:3;color:var(--adv-name-ink,#fbf7ef);}`,
    // 制图铭牌左右两枚细古铜指南菱点
    scalePx(`${scope} .igs-speaker::before,${scope} .igs-speaker::after{content:"";position:absolute;top:50%;width:5px;height:5px;margin-top:-2.5px;background:var(--adv-name-pip,#ddb978);transform:rotate(45deg);pointer-events:none;}`),
    scalePx(`${scope} .igs-speaker::before{left:11px;}`),
    scalePx(`${scope} .igs-speaker::after{right:11px;}`),
    // 深夜深海靛炭适配：保证正文、姓名、HUD、物品卡与随身窗高对比可读
    `${nightDialogs(' .igs-text')}{color:#f2ece1!important;text-shadow:none;}`,
    `${nightDialogs(' .igs-speaker')}{color:#f8f2e6!important;text-shadow:none;}`,
    `${nightOverlays(' #igs-status-hud.igs-hud-bg-dialog :is(.igs-hud-metric-label,.igs-hud-metric-value,.igs-hud-overflow,.igs-hud-location-label,.igs-hud-location-icon,.igs-hud-entry-arrow,.igs-hud-entry-item,.igs-hud-bgm,.igs-hud-bgm-bars)')}{color:#f2ece1;text-shadow:none;}`,
    `${nightOverlays(' .igs-fx-item-card')},${nightOverlays(' .igs-fx-item-card :is(.igs-fx-item-name,.igs-fx-item-action)')},${nightOverlays(' .igs-fx-item-showcase-plate')},${nightOverlays(' .igs-fx-item-more')},${nightOverlays(' .igs-fx-item-flyer')}{color:#f2ece1;}`,
    `${nightOverlays(' .igs-fx-item-card .igs-fx-item-desc')}{color:#c3ccd9;}`,
    `${nightOverlays(' .igs-or-win')}{--igs-or-bg:#161f2a;--igs-or-ink:#f2ece1;--igs-or-acc:#d2ae70;--igs-or-raised:#202d3d;}`,
    // 心声独白与旁白文字层级（昼夜自动跟随变量联动，置于夜态默认字色之后保留层级）
    `${scope}[data-igs-text-type="thought"] .igs-text,${scope} .igs-text[data-igs-text-type="thought"]{color:var(--adv-thought,#806443)!important;letter-spacing:.055em;}`,
    `${scope}[data-igs-text-type="narration"] .igs-text,${scope} .igs-text[data-igs-text-type="narration"]{color:var(--adv-ink-sub,#516170)!important;}`,
    // 对话框底部快捷栏：仅微调图标色调与古铜悬停态，不改动工具栏结构位置
    `${scope} #igs-dialog-bar .igs-icon-btn{color:var(--adv-ink,#253240);opacity:.44;}`,
    `${scope} #igs-dialog-bar .igs-icon-btn:hover{opacity:1;color:var(--adv-tool-hover-ink,#84612e);background:var(--adv-tool-hover-bg,rgba(160,122,66,.15));}`,
    // 自由输入栏与发送键
    `${scope} .igs-input{background:var(--adv-choice-bg,rgba(249,244,236,.92));border:1px solid var(--adv-choice-line,rgba(160,124,68,.36));border-radius:5px;color:var(--adv-ink,#253240);box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-input::placeholder{color:var(--adv-ink-muted,#7f8c99);}`,
    `${scope} .igs-input:focus{border-color:var(--adv-bronze,#a07a42);}`,
    `${scope} .igs-send-btn{background:var(--adv-name-bg,#27394c);border:1px solid var(--adv-name-border,rgba(216,184,124,.74));border-radius:4px;color:var(--adv-name-ink,#fbf7ef);font-weight:600;letter-spacing:.08em;box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-send-btn:hover{background:var(--adv-bronze,#a07a42);border-color:var(--adv-bronze-bright,#be9758);color:#fffdf8;}`,
    // 手机窄屏（375px 实测优化）：释放 85% 有效阅读宽度，右下罗盘星收敛至 48px 不压字
    `@media (max-width:640px){${scope}{background-position:${CHART_RULERS_POS_MOBILE};background-size:${CHART_RULERS_SIZE_MOBILE};}${scalePx([
        `${scope}{border-radius:5px;height:152px;min-height:152px;max-height:152px;}`,
        `${scope}[data-igs-auto-h]{height:auto;min-height:88px;max-height:152px;}`,
        `${scope},${scope}[data-igs-has-speaker="1"]{padding-left:18px;padding-right:58px;}`,
        `${scope}{padding-top:20px;}${scope}[data-igs-has-speaker="1"]{padding-top:24px;}`,
        `${scope}::before{inset:4px;-webkit-mask-image:radial-gradient(circle 44px at calc(100% - 18px) calc(100% - 16px),transparent 0 64%,#000 78%);mask-image:radial-gradient(circle 44px at calc(100% - 18px) calc(100% - 16px),transparent 0 64%,#000 78%);}`,
        `${scope}::after{right:7px;bottom:6px;width:48px;height:48px;}`,
        `${scope} .igs-speaker{left:16px;top:-15px;max-width:calc(100% - 32px);height:28px;line-height:26px;padding:0 22px;font-size:13.5px;}`,
        `${scope} .igs-speaker::before{left:9px;width:4px;height:4px;margin-top:-2px;}`,
        `${scope} .igs-speaker::after{right:9px;width:4px;height:4px;margin-top:-2px;}`,
    ].join(''))}}`,
].join('\n');

// 选项气泡：轻盈航海坐标悬浮细条（柔和悬浮投影 + 左端指南星针微转 + 内细框微亮），绝非厚重卡片
const choiceScope = `${overlayScope} .igs-option-bubble`;
export const ADVENTURE_CHOICE_STYLE = [
    `${choiceScope}{position:relative;box-sizing:border-box;min-height:44px;padding:9px 22px 9px 40px;border:1px solid var(--adv-choice-line,rgba(160,124,68,.36));border-radius:5px;text-align:left;letter-spacing:.03em;color:var(--adv-choice-ink,#253240);text-shadow:none;background-color:var(--adv-choice-bg,rgba(249,244,236,.92));background-image:none;box-shadow:var(--adv-choice-shadow,0 10px 24px rgba(22,34,48,.16),0 3px 8px rgba(22,34,48,.08));-webkit-backdrop-filter:none;backdrop-filter:none;transition:transform .2s cubic-bezier(.22,1,.36,1),background-color .2s ease,border-color .2s ease,color .2s ease,box-shadow .2s ease;}`,
    // 左端罗盘星针
    `${choiceScope}::before{content:"";position:absolute;left:15px;top:50%;width:16px;height:16px;margin-top:-8px;pointer-events:none;background:var(--adv-bronze,#a07a42);opacity:.62;-webkit-mask:${ADV_NEEDLE_MASK} center/contain no-repeat;mask:${ADV_NEEDLE_MASK} center/contain no-repeat;transition:transform .28s cubic-bezier(.22,1,.36,1),opacity .2s ease,background-color .2s ease;}`,
    // 内 3px 古铜发丝微亮框
    `${choiceScope}::after{content:"";position:absolute;inset:3px;border-radius:3px;border:1px solid transparent;pointer-events:none;transition:border-color .2s ease;}`,
    // 悬停态：古铜细边与罗盘指针旋转微亮
    `${choiceScope}:hover{background-color:var(--adv-choice-hover-bg,rgba(253,249,241,.98));border-color:var(--adv-choice-hover-border,#ae8749);color:var(--adv-choice-hover-ink,#1d2b3b);transform:translateY(-2px);box-shadow:0 12px 26px rgba(24,34,48,.20),0 3px 8px rgba(24,34,48,.10),0 0 0 3px var(--adv-choice-hover-glow,rgba(190,151,88,.15));}`,
    `${choiceScope}:hover::before{opacity:1;background:var(--adv-bronze-bright,#be9758);transform:rotate(45deg) scale(1.12);}`,
    `${choiceScope}:hover::after{border-color:rgba(186,146,84,.35);}`,
    // 按下态：深靛底配古铜亮边与象牙白字
    `${choiceScope}:active{background-color:var(--adv-choice-active-bg,#27394c);border-color:var(--adv-choice-active-border,#d1aa67);color:var(--adv-choice-active-ink,#fbf7ef);transform:translateY(0);box-shadow:0 5px 14px rgba(18,28,42,.22);}`,
    `${choiceScope}:active::before{opacity:1;background:var(--adv-choice-active-border,#d1aa67);transform:rotate(45deg);}`,
    `${choiceScope}:active::after{border-color:rgba(226,194,136,.28);}`,
    `@media (max-width:640px){${choiceScope}{min-height:40px;padding:8px 16px 8px 34px;}${choiceScope}::before{left:12px;width:14px;height:14px;margin-top:-7px;}}`,
].join('\n');

const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const ring = (color, width) => `drop-shadow(${width}px 0 0 ${color}) drop-shadow(-${width}px 0 0 ${color}) drop-shadow(0 ${width}px 0 ${color}) drop-shadow(0 -${width}px 0 ${color})`;
const fillMix = (percent, base) => `color-mix(in srgb,var(--igs-hud-fill-color) ${percent}%,${base})`;

// HUD 专用极淡罗盘水印（轻雅不抢数值阅读，贴右中偏上避开底部好感数值）
const ADV_HUD_COMPASS_FAINT = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none">'
    + '<circle cx="48" cy="48" r="36" stroke="#a07a42" stroke-width=".9" stroke-opacity=".24"/>'
    + '<circle cx="48" cy="48" r="29" stroke="#a07a42" stroke-width=".7" stroke-dasharray="2 4" stroke-opacity=".20"/>'
    + '<path d="M48 12L53 43L48 48Z" fill="#a07a42" fill-opacity=".22"/>'
    + '<path d="M48 12L43 43L48 48Z" stroke="#a07a42" stroke-width=".85" stroke-opacity=".26"/>'
    + '<path d="M84 48L53 53L48 48Z" fill="#a07a42" fill-opacity=".22"/>'
    + '<path d="M84 48L53 43L48 48Z" stroke="#a07a42" stroke-width=".85" stroke-opacity=".26"/>'
    + '<path d="M48 84L43 53L48 48Z" fill="#a07a42" fill-opacity=".22"/>'
    + '<path d="M48 84L53 53L48 48Z" stroke="#a07a42" stroke-width=".85" stroke-opacity=".26"/>'
    + '<path d="M12 48L43 43L48 48Z" fill="#a07a42" fill-opacity=".22"/>'
    + '<path d="M12 48L43 53L48 48Z" stroke="#a07a42" stroke-width=".85" stroke-opacity=".26"/>'
    + '<circle cx="48" cy="48" r="2.8" stroke="#a07a42" stroke-width=".9" stroke-opacity=".26"/>'
    + '</svg>',
);

// HUD 顶底微经纬刻度尺 + 右上淡雅罗盘水印（避让底部数字 78，与植物咖啡和复古日式彻底区分）
const HUD_CHART_RULERS = [
    'repeating-linear-gradient(90deg,var(--adv-tick,rgba(160,124,68,.42)) 0 1px,transparent 1px 24px) left 14px top 4px/calc(100% - 28px) 4px no-repeat',
    'repeating-linear-gradient(90deg,var(--adv-inner,rgba(160,124,68,.26)) 0 1px,transparent 1px 6px) left 14px top 4px/calc(100% - 28px) 2px no-repeat',
    'repeating-linear-gradient(90deg,var(--adv-tick,rgba(160,124,68,.38)) 0 1px,transparent 1px 24px) left 14px bottom 4px/calc(100% - 28px) 4px no-repeat',
    `${ADV_HUD_COMPASS_FAINT} right 6px top 10px/38px 38px no-repeat`,
].join(',');
const OCTAGON_CLIP = `polygon(${s(5)} 0,calc(100% - ${s(5)}) 0,100% ${s(5)},100% calc(100% - ${s(5)}),calc(100% - ${s(5)}) 100%,${s(5)} 100%,0 calc(100% - ${s(5)}),0 ${s(5)})`;

// 状态栏（古典航海图铭牌：顶底微经纬标尺 + 右下极淡罗盘星水印 + 古铜八角方位铭牌情绪签 + 航线分段感细进度条）
export const ADVENTURE_HUD_THEME = Object.freeze({
    neutral: '#8c96a4',
    vars: '--igs-hud-bar-like:#be9758;--igs-hud-bar-trust:#a07a42;--igs-hud-bar-cold:#587898;--igs-hud-bar-know:#c8a45c;--igs-hud-bar-grudge:#8c6b5e;--igs-hud-bar-desire:#b87654;--igs-hud-bar-1:#a07a42;--igs-hud-bar-2:#587898;--igs-hud-bar-3:#c8a45c;--igs-hud-bar-4:#628880;--igs-hud-bar-5:#947a9e;--igs-hud-bar-6:#7d8c9a;',
    panel: `background:${HUD_CHART_RULERS},${INNER_FRAME_4PX},var(--adv-hud-bg,rgba(248,243,234,.90));border:1px solid var(--adv-outer,rgba(160,124,68,.54));border-radius:${s(3)};box-shadow:var(--adv-shadow,0 ${s(10)} ${s(26)} rgba(26,38,52,.13),0 ${s(2)} ${s(6)} rgba(26,38,52,.06));-webkit-backdrop-filter:none;backdrop-filter:none;`,
    toast: `background:${INNER_FRAME_4PX},var(--adv-toast-bg,rgba(248,243,234,.92));border:1px solid var(--adv-outer,rgba(160,124,68,.54));border-radius:${s(3)};box-shadow:var(--adv-shadow,0 ${s(10)} ${s(26)} rgba(26,38,52,.13),0 ${s(2)} ${s(6)} rgba(26,38,52,.06));color:var(--adv-ink,#253240);text-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;`,
    ink: '#253240',
    emotion: `position:relative;padding:${s(2)} ${s(11)} ${s(2)} ${s(20)};border:0;border-radius:0;clip-path:${OCTAGON_CLIP};background:var(--adv-name-bg,#27394c);color:var(--adv-name-ink,#fbf7ef);font-weight:600;letter-spacing:.10em;text-shadow:none;`,
    emotionBefore: `content:"";position:absolute;left:${s(7)};top:50%;width:${s(8)};height:${s(8)};margin-top:${s(-4)};background:var(--adv-name-pip,#ddb978);-webkit-mask:${ADV_STAR_MASK} center/contain no-repeat;mask:${ADV_STAR_MASK} center/contain no-repeat;`,
    avatar: `filter:${ring('rgba(248,243,234,.92)', 1.5)} ${ring('rgba(160,124,68,.55)', 1)} drop-shadow(0 2px 6px rgba(26,38,52,.20));`,
    badge: `content:"";position:absolute;right:${s(-2)};bottom:${s(-2)};width:${s(14)};height:${s(14)};border-radius:${s(2)};background:${ADV_BADGE_STAR} center/${s(9)} ${s(9)} no-repeat,var(--adv-name-bg,#27394c);box-shadow:0 ${s(2)} ${s(5)} rgba(24,38,54,.28);`,
    placeholder: 'background:var(--adv-bronze-soft,rgba(160,122,66,.14));box-shadow:inset 0 0 0 1px var(--adv-inner,rgba(160,124,68,.29));color:var(--adv-bronze,#a07a42);border-radius:2px;',
    placeholderSvg: 'fill:none;stroke:var(--adv-bronze,#a07a42);stroke-width:1.4;',
    track: `height:${s(5)};border:1px solid var(--adv-outer,rgba(160,124,68,.38));border-radius:${s(1)};background:repeating-linear-gradient(90deg,transparent 0 ${s(11)},var(--adv-inner,rgba(160,124,68,.26)) ${s(11)} ${s(12)}),var(--adv-hud-track,rgba(39,57,76,.11));`,
    fill: `background:linear-gradient(90deg,${fillMix(84, '#a07a42')},${fillMix(56, '#d2ae70')}) !important;border-radius:0;`,
    value: 'font-weight:700;letter-spacing:.04em;color:var(--adv-ink,#253240);',
});

// 物品演出卡框：古典航海图制图铭牌 + 顶底微刻度 + 右下极淡罗盘星水印 + 右上四芒指南星动作分色
export const ADVENTURE_ITEM_FRAME = Object.freeze({
    mention: 'var(--adv-bronze,#a07a42)',
    ink: 'var(--adv-ink,#253240)',
    card: `background:repeating-linear-gradient(90deg,var(--adv-tick,rgba(160,124,68,.38)) 0 1px,transparent 1px 22px) left 14px top 4px/calc(100% - 40px) 3px no-repeat,var(--adv-compass) right 4px bottom 3px/38px 38px no-repeat,var(--adv-toast-bg,rgba(248,243,234,.92));border:1px solid var(--adv-outer,rgba(160,124,68,.54));border-radius:3px;box-shadow:var(--adv-shadow,0 10px 26px rgba(26,38,52,.13),0 2px 6px rgba(26,38,52,.06));padding:10px 26px 10px 14px;-webkit-backdrop-filter:none;backdrop-filter:none;`,
    before: `left:auto;bottom:auto;right:10px;top:9px;width:11px;height:11px;background:var(--igs-item-mark);-webkit-mask:${ADV_STAR_MASK} center/contain no-repeat;mask:${ADV_STAR_MASK} center/contain no-repeat;z-index:2;`,
    after: 'inset:4px;border:1px solid var(--adv-inner,rgba(160,124,68,.29));border-radius:1px;',
    icon: 'background:var(--adv-bronze-soft,rgba(160,122,66,.14));border-radius:2px;box-shadow:inset 0 0 0 1px var(--adv-inner,rgba(160,124,68,.34));color:var(--adv-bronze,#a07a42);',
    desc: 'color:var(--adv-ink-sub,#516170);opacity:1;',
});
