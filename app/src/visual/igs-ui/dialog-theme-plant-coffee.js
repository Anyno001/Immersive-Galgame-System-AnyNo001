import { buildDialogFrameCss, scalePx } from './dialog-skin-frame.js';

export const DIALOG_SKIN_PLANT_COFFEE = 'plant-coffee';

// 植物咖啡（纯净燕麦奶白 × 深焙冷可可 × 宇治抹茶 × 零毛玻璃零粗描边 × 四时段窗光）：
// 1. 彻底废除旧版 260px 巨型药丸三切片与粗暗描边（#5c4949），零 backdrop-filter 模糊、零脏橄榄泥黄。
// 2. 对话框为舒展轻薄的「手账画框」：半透燕麦纸底 + 6px 极细发丝内框（右下角径向蒙版自然留口）+
//    右下角标志性双色矢量小绿叶枝（嫩绿叶 + 淡麦黄叶）；顶部骑缝深焙咖啡姓名胶囊配左右奶白小圆点。
// 3. 跟随 #igs-overlay[data-igs-scene-time] 演进四档窗光：清晨微凉白瓷 / 午后暖阳拿铁 / 傍晚焦糖斜阳 /
//    深夜干净深焙炭咖微透层（rgba(48,39,35,.90) + 象牙暖白字 #f4ede3）。
// 4. 选项为漂浮细胶囊条：燕麦奶白默认 → 宇治抹茶绿 + 淡奶油波点 + 右端嫩叶徽标悬停 → 深焙咖啡按下态。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// 单片嫩芽小叶遮罩（供状态栏情绪签、物品卡动作分色标记使用）
const PC_LEAF_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M3 13C6.5 12.2 10 9.4 13 4" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round"/><path d="M7.8 9.2C7.6 6.2 9.8 4.4 13 4C12.8 7.4 10.6 9.1 7.8 9.2Z" fill="#000"/></svg>');

// 悬停选项右端嫩叶徽标 & 状态栏头像嫩叶角标（纯内联 SVG）
const PC_LEAF_WHITE = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none"><path d="M3 13C6.5 12.2 10 9.4 13 4" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/><path d="M7.8 9.2C7.6 6.2 9.8 4.4 13 4C12.8 7.4 10.6 9.1 7.8 9.2Z" fill="#ffffff"/></svg>');

// 标志性右下双色矢量小绿叶枝（纤细可可主枝 + 嫩绿叶 + 淡麦黄小叶，随时段微调茎叶色温）
function buildBotanicalTwig(stem, leaf1, leaf2, wheat) {
    return svgUrl(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 132 58" fill="none">`
        + `<path d="M4 37C34 36 66 32 108 16" stroke="${stem}" stroke-width="1.5" stroke-linecap="round"/>`
        + `<circle cx="118" cy="12" r="2" fill="${stem}" opacity=".75"/>`
        + `<path d="M22 36C26 44 37 52 46 51C44 43 35 37 22 36Z" fill="${leaf1}" stroke="${stem}" stroke-width=".9" stroke-opacity=".72"/>`
        + `<path d="M25 38C32 42 38 46 43 49" stroke="${stem}" stroke-width=".7" stroke-opacity=".45" stroke-linecap="round"/>`
        + `<path d="M36 34C40 24 51 16 61 16C59 25 49 32 36 34Z" fill="${wheat}" stroke="${stem}" stroke-width=".9" stroke-opacity=".72"/>`
        + `<path d="M39 32C46 27 52 22 58 18" stroke="${stem}" stroke-width=".7" stroke-opacity=".42" stroke-linecap="round"/>`
        + `<path d="M54 31C60 39 71 45 81 43C77 35 67 30 54 31Z" fill="${leaf2}" stroke="${stem}" stroke-width=".9" stroke-opacity=".72"/>`
        + `<path d="M57 33C65 36 72 39 78 41" stroke="${stem}" stroke-width=".7" stroke-opacity=".45" stroke-linecap="round"/>`
        + `<path d="M68 27C70 17 77 10 85 9C86 17 79 24 68 27Z" fill="${leaf1}" stroke="${stem}" stroke-width=".9" stroke-opacity=".72"/>`
        + `<path d="M84 23C93 27 105 28 113 24C107 18 96 18 84 23Z" fill="${wheat}" stroke="${stem}" stroke-width=".9" stroke-opacity=".72"/>`
        + `<path d="M90 20C95 11 105 6 113 7C110 15 101 19 90 20Z" fill="${leaf1}" stroke="${stem}" stroke-width=".9" stroke-opacity=".72"/>`
        + `<path d="M16 36C18 29 24 24 31 24C29 30 23 34 16 36Z" fill="${leaf2}" stroke="${stem}" stroke-width=".85" stroke-opacity=".68"/>`
        + `</svg>`,
    );
}

const TIME_PALETTES = Object.freeze({
    morning: {
        paper: 'rgba(250,248,245,.88)',
        line: 'rgba(102,92,86,.22)',
        shadow: '0 8px 20px rgba(68,62,58,.09),0 1px 4px rgba(68,62,58,.05)',
        ink: '#433735',
        inkSub: '#6c5e5a',
        thought: '#6d615c',
        nameBg: '#4b3c3a',
        nameSheen: 'rgba(255,255,255,.09)',
        nameInk: '#faf7f2',
        nameDot: '#ebe2d8',
        nameShadow: '0 6px 14px rgba(59,46,44,.22)',
        choiceBg: 'rgba(251,249,246,.94)',
        choiceLine: 'rgba(102,92,86,.15)',
        choiceInk: '#453835',
        choiceShadow: '0 10px 24px rgba(52,36,28,.15),0 3px 8px rgba(52,36,28,.08)',
        choiceHoverBg: '#88b355',
        choiceHoverDots: 'rgba(252,251,244,.30)',
        choiceHoverInk: '#ffffff',
        choiceActiveBg: '#4b3c3a',
        choiceActiveInk: '#faf7f2',
        matcha: '#7ea84c',
        matchaSoft: 'rgba(126,168,76,.14)',
        wheat: '#ecc874',
        hudBg: 'rgba(250,248,245,.93)',
        hudTrack: 'rgba(94,82,76,.11)',
        toastBg: 'rgba(250,248,245,.94)',
        toolHoverBg: 'rgba(126,168,76,.15)',
        toolHoverInk: '#597c2f',
        twig: buildBotanicalTwig('#6b5a54', '#8bb557', '#7aa647', '#f1cf7c'),
    },
    afternoon: {
        paper: 'rgba(247,242,235,.88)',
        line: 'rgba(110,88,78,.22)',
        shadow: '0 8px 22px rgba(82,61,48,.10),0 1px 4px rgba(82,61,48,.05)',
        ink: '#4a3a37',
        inkSub: '#746059',
        thought: '#75625a',
        nameBg: '#4f3e3a',
        nameSheen: 'rgba(255,248,238,.09)',
        nameInk: '#fbf7f1',
        nameDot: '#ede0d1',
        nameShadow: '0 6px 14px rgba(68,49,43,.24)',
        choiceBg: 'rgba(248,244,238,.94)',
        choiceLine: 'rgba(110,88,78,.15)',
        choiceInk: '#4a3a37',
        choiceShadow: '0 10px 24px rgba(52,36,28,.16),0 3px 8px rgba(52,36,28,.09)',
        choiceHoverBg: '#8eb756',
        choiceHoverDots: 'rgba(253,250,240,.32)',
        choiceHoverInk: '#ffffff',
        choiceActiveBg: '#4f3e3a',
        choiceActiveInk: '#fbf7f1',
        matcha: '#85af4d',
        matchaSoft: 'rgba(142,183,86,.15)',
        wheat: '#efc970',
        hudBg: 'rgba(247,242,235,.93)',
        hudTrack: 'rgba(98,78,69,.11)',
        toastBg: 'rgba(248,244,238,.94)',
        toolHoverBg: 'rgba(142,183,86,.16)',
        toolHoverInk: '#5b7e2f',
        twig: buildBotanicalTwig('#6c574f', '#90ba58', '#7ca746', '#f1cb73'),
    },
    dusk: {
        paper: 'rgba(246,237,226,.88)',
        line: 'rgba(120,88,72,.23)',
        shadow: '0 8px 22px rgba(84,54,40,.11),0 1px 4px rgba(84,54,40,.05)',
        ink: '#4a3732',
        inkSub: '#765c52',
        thought: '#7a5f54',
        nameBg: '#543d36',
        nameSheen: 'rgba(255,236,214,.10)',
        nameInk: '#fcf4ea',
        nameDot: '#f0dcc4',
        nameShadow: '0 6px 14px rgba(74,46,36,.26)',
        choiceBg: 'rgba(247,239,229,.94)',
        choiceLine: 'rgba(120,88,72,.16)',
        choiceInk: '#4a3732',
        choiceShadow: '0 10px 24px rgba(58,36,26,.18),0 3px 8px rgba(58,36,26,.10)',
        choiceHoverBg: '#86ae4c',
        choiceHoverDots: 'rgba(255,248,232,.30)',
        choiceHoverInk: '#fffdf8',
        choiceActiveBg: '#543d36',
        choiceActiveInk: '#fcf4ea',
        matcha: '#7ea646',
        matchaSoft: 'rgba(134,174,76,.16)',
        wheat: '#e9bc60',
        hudBg: 'rgba(246,237,226,.93)',
        hudTrack: 'rgba(108,78,64,.12)',
        toastBg: 'rgba(247,239,229,.94)',
        toolHoverBg: 'rgba(134,174,76,.16)',
        toolHoverInk: '#56772a',
        twig: buildBotanicalTwig('#6e5248', '#8ab350', '#769f40', '#efc268'),
    },
    night: {
        // 深夜暖灯手冲馆：干净深焙炭咖微透层，象牙暖白字，零脏橄榄泥黄
        paper: 'rgba(48,39,35,.90)',
        line: 'rgba(240,224,204,.20)',
        shadow: '0 12px 26px rgba(10,7,5,.34),0 2px 6px rgba(10,7,5,.16)',
        ink: '#f4ede3',
        inkSub: '#ccbeb2',
        thought: '#d3c4b6',
        nameBg: '#6f564b',
        nameSheen: 'rgba(255,238,216,.16)',
        nameInk: '#fdf8f0',
        nameDot: '#f3e6d5',
        nameShadow: '0 6px 16px rgba(12,8,6,.36)',
        choiceBg: 'rgba(56,46,42,.94)',
        choiceLine: 'rgba(240,224,204,.15)',
        choiceInk: '#f4ede3',
        choiceShadow: '0 12px 26px rgba(8,5,4,.38),0 3px 10px rgba(8,5,4,.20)',
        choiceHoverBg: '#8cb654',
        choiceHoverDots: 'rgba(253,250,240,.32)',
        choiceHoverInk: '#ffffff',
        choiceActiveBg: '#ebe0d1',
        choiceActiveInk: '#3b2d29',
        matcha: '#95be5e',
        matchaSoft: 'rgba(149,190,94,.18)',
        wheat: '#f0cb75',
        hudBg: 'rgba(44,36,33,.92)',
        hudTrack: 'rgba(243,236,226,.12)',
        toastBg: 'rgba(48,39,36,.94)',
        toolHoverBg: 'rgba(149,190,94,.20)',
        toolHoverInk: '#b7dc84',
        twig: buildBotanicalTwig('#b89f90', '#93bd5d', '#7da849', '#f2cf7c'),
    },
});

function paletteVarsCss(p) {
    return [
        `--pc-paper:${p.paper};`,
        `--pc-line:${p.line};`,
        `--pc-shadow:${p.shadow};`,
        `--pc-ink:${p.ink};`,
        `--pc-ink-sub:${p.inkSub};`,
        `--pc-thought:${p.thought};`,
        `--pc-name-bg:${p.nameBg};`,
        `--pc-name-sheen:${p.nameSheen};`,
        `--pc-name-ink:${p.nameInk};`,
        `--pc-name-dot:${p.nameDot};`,
        `--pc-name-shadow:${p.nameShadow};`,
        `--pc-choice-bg:${p.choiceBg};`,
        `--pc-choice-line:${p.choiceLine};`,
        `--pc-choice-ink:${p.choiceInk};`,
        `--pc-choice-shadow:${p.choiceShadow};`,
        `--pc-choice-hover-bg:${p.choiceHoverBg};`,
        `--pc-choice-hover-dots:${p.choiceHoverDots};`,
        `--pc-choice-hover-ink:${p.choiceHoverInk};`,
        `--pc-choice-active-bg:${p.choiceActiveBg};`,
        `--pc-choice-active-ink:${p.choiceActiveInk};`,
        `--pc-matcha:${p.matcha};`,
        `--pc-matcha-soft:${p.matchaSoft};`,
        `--pc-wheat:${p.wheat};`,
        `--pc-hud-bg:${p.hudBg};`,
        `--pc-hud-track:${p.hudTrack};`,
        `--pc-toast-bg:${p.toastBg};`,
        `--pc-tool-hover-bg:${p.toolHoverBg};`,
        `--pc-tool-hover-ink:${p.toolHoverInk};`,
        `--pc-twig:${p.twig};`,
    ].join('');
}

const overlayScope = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_PLANT_COFFEE}"]`;
const scope = `#igs-overlay .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_PLANT_COFFEE}"]`;
const NIGHT_TIMES = ['night', 'midnight', 'late-night'];
const nightOverlay = NIGHT_TIMES.map((t) => `${overlayScope}[data-igs-scene-time="${t}"]`).join(',');
const nightDialog = NIGHT_TIMES.map((t) => `${overlayScope}[data-igs-scene-time="${t}"] .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_PLANT_COFFEE}"]`).join(',');

const TIME_VAR_RULES = [
    `${overlayScope}{${paletteVarsCss(TIME_PALETTES.afternoon)}}`,
    `${overlayScope}[data-igs-scene-time="dawn"],${overlayScope}[data-igs-scene-time="morning"]{${paletteVarsCss(TIME_PALETTES.morning)}}`,
    `${overlayScope}[data-igs-scene-time="day"],${overlayScope}[data-igs-scene-time="afternoon"]{${paletteVarsCss(TIME_PALETTES.afternoon)}}`,
    `${overlayScope}[data-igs-scene-time="dusk"]{${paletteVarsCss(TIME_PALETTES.dusk)}}`,
    `${nightOverlay}{${paletteVarsCss(TIME_PALETTES.night)}}`,
];

export const PLANT_COFFEE_DIALOG_STYLE = [
    ...TIME_VAR_RULES,
    buildDialogFrameCss(DIALOG_SKIN_PLANT_COFFEE, {
        height: 174,
        text: { top: 26, speakerTop: 32, right: 86, bottom: 12, left: 36 },
        rise: 16,
        frameCss: 'background-color:var(--pc-paper,rgba(247,242,235,.88));background-image:none;border:1px solid var(--pc-line,rgba(110,88,78,.22));border-radius:16px;box-shadow:var(--pc-shadow,0 8px 22px rgba(82,61,48,.10),0 1px 4px rgba(82,61,48,.05));-webkit-backdrop-filter:none;backdrop-filter:none;isolation:isolate;',
        speakerCss: 'left:28px;top:-16px;width:max-content;max-width:calc(100% - 56px);height:32px;line-height:32px;margin:0;padding:0 28px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border:0;border-radius:999px;background:var(--pc-name-bg,#4f3e3a);box-shadow:var(--pc-name-shadow,0 6px 14px rgba(68,49,43,.24)),inset 0 1px 0 var(--pc-name-sheen,rgba(255,248,238,.09));font-size:15px;font-weight:700;letter-spacing:.06em;text-shadow:none;',
        textCss: 'letter-spacing:.02em;line-height:1.78;text-shadow:none;',
        autoHeight: true,
        mobilePlate: 1,
    }),
    // 6px 浅咖极细发丝内框（右下角径向蒙版自然截断，让双色矢量叶枝顺着发丝末端生长）
    scalePx(`${scope}::before{content:"";position:absolute;inset:6px;border:1px solid var(--pc-line,rgba(110,88,78,.22));border-radius:11px;pointer-events:none;z-index:0;-webkit-mask-image:radial-gradient(circle 116px at calc(100% - 26px) calc(100% - 4px),transparent 0 58%,#000 72%);mask-image:radial-gradient(circle 116px at calc(100% - 26px) calc(100% - 4px),transparent 0 58%,#000 72%);}`),
    // 右下角标志性双色矢量小绿叶枝（嫩绿叶 + 淡麦黄叶，零位图）
    scalePx(`${scope}::after{content:"";position:absolute;right:12px;bottom:-5px;width:116px;height:50px;pointer-events:none;z-index:2;background:var(--pc-twig) center/contain no-repeat;}`),
    `${scope} > :is(.igs-progress,.igs-divider,.igs-text,.igs-controls,#igs-dialog-bar){position:relative;z-index:1;}`,
    `${scope} .igs-speaker{position:absolute;z-index:3;color:var(--pc-name-ink,#fbf7f1);}`,
    // 深焙咖啡姓名胶囊左右两颗奶白小圆点
    scalePx(`${scope} .igs-speaker::before,${scope} .igs-speaker::after{content:"";position:absolute;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:var(--pc-name-dot,#ede0d1);pointer-events:none;}`),
    scalePx(`${scope} .igs-speaker::before{left:13px;}`),
    scalePx(`${scope} .igs-speaker::after{right:13px;}`),
    // 深夜深焙炭咖纸面：强制切换象牙暖白文字、HUD 墨色与深咖随身窗底
    `${nightDialog.split(',').map((d) => `${d} .igs-text`).join(',')}{color:#f4ede3!important;}`,
    `${nightDialog.split(',').map((d) => `${d} .igs-speaker`).join(',')}{color:#fdf8f0!important;}`,
    `${nightOverlay.split(',').map((o) => `${o} #igs-status-hud.igs-hud-bg-dialog :is(.igs-hud-metric-label,.igs-hud-metric-value,.igs-hud-overflow,.igs-hud-location-label,.igs-hud-location-icon,.igs-hud-entry-arrow,.igs-hud-entry-item,.igs-hud-bgm,.igs-hud-bgm-bars)`).join(',')}{color:#f4ede3;}`,
    `${nightOverlay.split(',').map((o) => `${o} .igs-fx-item-card,${o} .igs-fx-item-card :is(.igs-fx-item-name,.igs-fx-item-action)`).join(',')}{color:#f4ede3;}`,
    `${nightOverlay.split(',').map((o) => `${o} .igs-or-win`).join(',')}{--igs-or-bg:#322925;--igs-or-raised:#40342f;--igs-or-ink:#f4ede3;--igs-or-acc:#95be5e;}`,
    // 内心独白与旁白文字层级（昼夜均随 --pc-thought / --pc-ink-sub 联动）
    `${scope}[data-igs-text-type="thought"] .igs-text,${scope} .igs-text[data-igs-text-type="thought"]{color:var(--pc-thought,#75625a)!important;font-style:italic;}`,
    `${scope}[data-igs-text-type="narration"] .igs-text,${scope} .igs-text[data-igs-text-type="narration"]{color:var(--pc-ink-sub,#746059)!important;}`,
    // 对话框底部快捷栏：仅微调图标色调与抹茶悬停态，不动结构位置
    `${scope} #igs-dialog-bar .igs-icon-btn{color:var(--pc-ink,#4a3a37);opacity:.46;}`,
    `${scope} #igs-dialog-bar .igs-icon-btn:hover{opacity:1;color:var(--pc-tool-hover-ink,#5b7e2f);background:var(--pc-tool-hover-bg,rgba(142,183,86,.16));}`,
    // 自由输入栏与发送键
    `${scope} .igs-input{background:var(--pc-choice-bg,rgba(248,244,238,.94));border:1px solid var(--pc-line,rgba(110,88,78,.22));border-radius:10px;color:var(--pc-ink,#4a3a37);box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-input::placeholder{color:var(--pc-ink-sub,#746059);opacity:.72;}`,
    `${scope} .igs-input:focus{border-color:var(--pc-matcha,#85af4d);}`,
    `${scope} .igs-send-btn{background:var(--pc-name-bg,#4f3e3a);border:0;border-radius:10px;color:var(--pc-name-ink,#fbf7f1);font-weight:600;letter-spacing:.08em;box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-send-btn:hover{background:var(--pc-choice-hover-bg,#8eb756);color:#ffffff;}`,
    // 手机窄屏（375px 实测优化）：释放 84% 有效阅读宽度，右下双色叶枝等比收小不挡字
    `@media (max-width:640px){${scalePx([
        `${scope}{border-radius:14px;height:152px;min-height:152px;max-height:152px;}`,
        `${scope}[data-igs-auto-h]{height:auto;min-height:90px;max-height:152px;}`,
        `${scope},${scope}[data-igs-has-speaker="1"]{padding-left:18px;padding-right:48px;}`,
        `${scope}{padding-top:20px;}${scope}[data-igs-has-speaker="1"]{padding-top:24px;}`,
        `${scope}::before{inset:5px;border-radius:10px;-webkit-mask-image:radial-gradient(circle 80px at calc(100% - 16px) calc(100% - 2px),transparent 0 58%,#000 72%);mask-image:radial-gradient(circle 80px at calc(100% - 16px) calc(100% - 2px),transparent 0 58%,#000 72%);}`,
        `${scope}::after{right:8px;bottom:-3px;width:78px;height:34px;}`,
        `${scope} .igs-speaker{left:16px;top:-14px;max-width:calc(100% - 32px);height:28px;line-height:28px;padding:0 24px;font-size:13.5px;}`,
        `${scope} .igs-speaker::before{left:10px;width:4px;height:4px;margin-top:-2px;}`,
        `${scope} .igs-speaker::after{right:10px;width:4px;height:4px;margin-top:-2px;}`,
    ].join(''))}}`,
].join('\n');

// 选项气泡：轻盈悬浮胶囊细条（非厚重卡片）+ 柔和悬浮投影
// 默认燕麦奶白（夜态深焙炭咖）→ 悬停宇治抹茶绿 + 淡奶油小波点 + 右端嫩叶徽标 → 按下深焙咖啡色
const choiceScope = `${overlayScope} .igs-option-bubble`;
export const PLANT_COFFEE_CHOICE_STYLE = [
    `${choiceScope}{position:relative;box-sizing:border-box;min-height:44px;padding:10px 44px 10px 36px;border:1px solid var(--pc-choice-line,rgba(110,88,78,.15));border-radius:999px;text-align:left;letter-spacing:.035em;color:var(--pc-choice-ink,#4a3a37);text-shadow:none;background-color:var(--pc-choice-bg,rgba(248,244,238,.94));background-image:none;box-shadow:var(--pc-choice-shadow,0 10px 24px rgba(52,36,28,.16),0 3px 8px rgba(52,36,28,.09));-webkit-backdrop-filter:none;backdrop-filter:none;transition:transform .2s cubic-bezier(.22,1,.36,1),background-color .2s ease,border-color .2s ease,color .2s ease,box-shadow .2s ease;}`,
    // 左端抹茶小圆点
    `${choiceScope}::before{content:"";position:absolute;left:18px;top:50%;width:7px;height:7px;margin-top:-3.5px;border-radius:50%;background:var(--pc-matcha,#85af4d);opacity:.55;pointer-events:none;transition:transform .2s ease,background-color .2s ease,opacity .2s ease;}`,
    // 右端嫩叶角标（悬停时浮现）
    `${choiceScope}::after{content:"";position:absolute;right:14px;top:50%;width:22px;height:22px;margin-top:-11px;border-radius:999px;background:${PC_LEAF_WHITE} center/12px 12px no-repeat,rgba(255,255,255,.18);opacity:0;transform:translateX(-4px) scale(.86);pointer-events:none;transition:opacity .2s ease,transform .2s cubic-bezier(.22,1,.36,1);}`,
    // 悬停态：经典宇治抹茶绿 + 淡奶油小波点 + 嫩叶角标
    `${choiceScope}:hover{background-color:var(--pc-choice-hover-bg,#8eb756);background-image:radial-gradient(circle,var(--pc-choice-hover-dots,rgba(253,250,240,.32)) 2.5px,transparent 2.8px),radial-gradient(circle,var(--pc-choice-hover-dots,rgba(253,250,240,.32)) 2.5px,transparent 2.8px);background-size:22px 22px;background-position:0 0,11px 11px;border-color:rgba(255,255,255,.28);color:var(--pc-choice-hover-ink,#ffffff);transform:translateY(-2px);box-shadow:0 14px 28px rgba(84,120,38,.28),0 4px 10px rgba(68,98,30,.16);}`,
    `${choiceScope}:hover::before{background:#fffdf7;opacity:1;transform:scale(1.15);}`,
    `${choiceScope}:hover::after{opacity:1;transform:translateX(0) scale(1);}`,
    // 按下态：干净深焙咖啡色 + 麦黄圆点
    `${choiceScope}:active{background-color:var(--pc-choice-active-bg,#4f3e3a);background-image:none;border-color:transparent;color:var(--pc-choice-active-ink,#fbf7f1);transform:translateY(0);box-shadow:0 4px 12px rgba(58,42,36,.18);}`,
    `${choiceScope}:active::before{background:var(--pc-wheat,#efc970);opacity:1;transform:scale(1.05);}`,
    `${choiceScope}:active::after{opacity:0;}`,
    `@media (max-width:640px){${choiceScope}{min-height:40px;padding:8px 34px 8px 30px;}${choiceScope}::before{left:14px;width:6px;height:6px;margin-top:-3px;}${choiceScope}::after{right:10px;width:19px;height:19px;margin-top:-9.5px;background-size:11px 11px;}}`,
].join('\n');

const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const ring = (color, width) => `drop-shadow(${width}px 0 0 ${color}) drop-shadow(-${width}px 0 0 ${color}) drop-shadow(0 ${width}px 0 ${color}) drop-shadow(0 -${width}px 0 ${color})`;
const fillMix = (percent, base) => `color-mix(in srgb,var(--igs-hud-fill-color) ${percent}%,${base})`;

// HUD / 物品卡右下淡雅双色小叶枝矢量纹（紧贴底右角，不挡数字，零硬投影）
const PC_MINI_TWIG = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="32" viewBox="0 0 64 32" fill="none">'
    + '<path d="M6 26C22 25 40 21 58 10" stroke="#7c665c" stroke-opacity=".34" stroke-width="1.15" stroke-linecap="round"/>'
    + '<path d="M22 24C25 17 33 13 40 13C38 19 31 23 22 24Z" fill="#efd07e" fill-opacity=".44"/>'
    + '<path d="M34 20C39 25 47 28 53 26C50 21 43 18 34 20Z" fill="#8eb756" fill-opacity=".40"/>'
    + '<path d="M44 15C47 9 53 6 59 6C57 12 51 15 44 15Z" fill="#8eb756" fill-opacity=".46"/>'
    + '</svg>',
);

// 状态栏（咖啡馆手账不对称柔角卡 + 外细暖咖线 + 右下双色小叶枝淡纹 + 抹茶嫩叶尖角书签情绪签 + 温润手绘咖啡拉花感细条）
export const PLANT_COFFEE_HUD_THEME = Object.freeze({
    neutral: '#a49186',
    vars: '--igs-hud-bar-like:#8eb756;--igs-hud-bar-trust:#7ea84c;--igs-hud-bar-cold:#7c97a6;--igs-hud-bar-know:#e8bc62;--igs-hud-bar-grudge:#a67c72;--igs-hud-bar-desire:#c98468;--igs-hud-bar-1:#8eb756;--igs-hud-bar-2:#7ea84c;--igs-hud-bar-3:#e8bc62;--igs-hud-bar-4:#c99070;--igs-hud-bar-5:#7ea398;--igs-hud-bar-6:#9e897b;',
    panel: `background:${PC_MINI_TWIG} right 4px bottom 2px/64px 32px no-repeat,linear-gradient(90deg,transparent,var(--pc-line,rgba(110,88,78,.22)) 12px,var(--pc-line,rgba(110,88,78,.22)) calc(100% - 12px),transparent) 0 4px/100% 1px no-repeat,var(--pc-hud-bg,rgba(247,242,235,.93));border:1px solid var(--pc-line,rgba(110,88,78,.26));border-radius:${s(14)} ${s(4)} ${s(14)} ${s(14)};box-shadow:var(--pc-shadow,0 ${s(8)} ${s(22)} rgba(82,61,48,.10),0 ${s(1)} ${s(4)} rgba(82,61,48,.05));-webkit-backdrop-filter:none;backdrop-filter:none;`,
    toast: `background:${PC_MINI_TWIG} right 4px bottom 2px/58px 28px no-repeat,var(--pc-toast-bg,rgba(248,244,238,.94));border:1px solid var(--pc-line,rgba(110,88,78,.26));border-radius:${s(14)} ${s(4)} ${s(14)} ${s(14)};box-shadow:var(--pc-shadow,0 ${s(8)} ${s(22)} rgba(82,61,48,.10),0 ${s(1)} ${s(4)} rgba(82,61,48,.05));color:var(--pc-ink,#4a3a37);text-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;`,
    ink: '#4a3a37',
    emotion: `position:relative;padding:${s(2)} ${s(11)} ${s(2)} ${s(20)};border:1px solid rgba(133,175,77,.38);border-radius:${s(11)} ${s(2)} ${s(11)} ${s(2)};background:var(--pc-matcha-soft,rgba(142,183,86,.16));color:var(--pc-matcha,#6f973c);font-weight:600;letter-spacing:.06em;text-shadow:none;`,
    emotionBefore: `content:"";position:absolute;left:${s(7)};top:50%;width:${s(9)};height:${s(9)};margin-top:${s(-4.5)};background:var(--pc-matcha,#7ea84c);-webkit-mask:${PC_LEAF_MASK} center/contain no-repeat;mask:${PC_LEAF_MASK} center/contain no-repeat;`,
    avatar: `filter:${ring('rgba(250,247,242,.92)', 1.5)} drop-shadow(0 2px 6px rgba(68,49,43,.18));`,
    badge: `content:"";position:absolute;right:${s(-2)};bottom:${s(-2)};width:${s(15)};height:${s(15)};border-radius:${s(8)} ${s(2)} ${s(8)} ${s(2)};background:${PC_LEAF_WHITE} center/${s(9)} ${s(9)} no-repeat,var(--pc-matcha,#85af4d);box-shadow:0 ${s(2)} ${s(5)} rgba(68,98,30,.24);`,
    placeholder: 'background:var(--pc-matcha-soft,rgba(142,183,86,.15));box-shadow:inset 0 0 0 1px var(--pc-line,rgba(110,88,78,.22));color:var(--pc-matcha,#85af4d);border-radius:10px 3px 10px 3px;',
    placeholderSvg: 'fill:var(--pc-matcha,#85af4d);stroke:var(--pc-matcha,#85af4d);stroke-width:1.3;',
    track: `height:${s(6)};border:1px solid var(--pc-line,rgba(110,88,78,.18));border-radius:${s(4)} ${s(1)} ${s(4)} ${s(1)};background:var(--pc-hud-track,rgba(98,78,69,.10));`,
    fill: `background:linear-gradient(90deg,${fillMix(86, '#7ea84c')},${fillMix(56, '#f1cf7c')}) !important;border-radius:${s(3)} ${s(1)} ${s(3)} ${s(1)};`,
    value: 'font-weight:700;color:var(--pc-ink,#4a3a37);',
});

// 物品演出卡框：轻盈咖啡馆手账不对称柔角卡 + 右下双色小叶枝淡纹 + 右上矢量嫩芽动作分色标记
export const PLANT_COFFEE_ITEM_FRAME = Object.freeze({
    mention: 'var(--pc-matcha,#85af4d)',
    ink: '#4a3a37',
    card: `background:${PC_MINI_TWIG} right 4px bottom 2px/64px 32px no-repeat,var(--pc-toast-bg,rgba(248,244,238,.94));border:1px solid var(--pc-line,rgba(110,88,78,.26));border-radius:14px 4px 14px 14px;box-shadow:var(--pc-shadow,0 8px 22px rgba(82,61,48,.10),0 1px 4px rgba(82,61,48,.05));padding:10px 26px 10px 14px;-webkit-backdrop-filter:none;backdrop-filter:none;`,
    before: `left:auto;bottom:auto;right:10px;top:9px;width:12px;height:12px;background:var(--igs-item-mark);-webkit-mask:${PC_LEAF_MASK} center/contain no-repeat;mask:${PC_LEAF_MASK} center/contain no-repeat;`,
    after: 'left:12px;right:12px;top:4px;height:1px;background:var(--pc-line,rgba(110,88,78,.16));',
    icon: 'background:var(--pc-matcha-soft,rgba(142,183,86,.15));border-radius:10px 3px 10px 3px;box-shadow:inset 0 0 0 1px var(--pc-line,rgba(110,88,78,.20));color:var(--pc-matcha,#85af4d);',
    desc: 'color:var(--pc-ink-sub,#746059);opacity:1;',
});
