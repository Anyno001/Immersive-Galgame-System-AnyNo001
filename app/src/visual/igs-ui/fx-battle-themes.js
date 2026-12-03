import { stroke } from './dialog-skin-frame.js';
import { DIALOG_SKIN_MAGIC_ACADEMY, MAGIC_METAL, MAGIC_METAL_HI, MAGIC_SPARKLE_MASK, MAGIC_VEIL, magicTint } from './dialog-theme-css-skins.js';
import { DIALOG_SKIN_QINGLV, qinglvSilk } from './dialog-theme-guofeng.js';
import { DIALOG_SKIN_XIANXIA_INK, xianxiaInk } from './dialog-theme-xianxia.js';
import { DIALOG_SKIN_WUXIA_INK, wuxiaInk } from './dialog-theme-wuxia.js';
import { DIALOG_SKIN_MERMAID, MERMAID_PEARL_DOT, MERMAID_PEARL_HI, mermaidAbyss, mermaidPearl } from './dialog-theme-mermaid.js';
import { DIALOG_SKIN_FOLIO, FOLIO_ACCENT, FOLIO_INK, FOLIO_ORN, FOLIO_STAR_MASK } from './dialog-theme-folio.js';
import { DIALOG_SKIN_CHAMPAGNE, CS_ACCENT, CS_INK, CS_SPARK_MASK } from './dialog-theme-champagne.js';
import { DIALOG_SKIN_FAIRY_TALE, FAIRY_SPARKLE_MASK, fairyPaper } from './dialog-theme-fairytale.js';
import { DIALOG_SKIN_HORROR_GORE, GORE_REGISTRY_VALUES, HORROR_DROP_MASK } from './dialog-theme-horror-blood.js';
import { DIALOG_SKIN_HORROR_MONITOR, MONITOR_BATTLE_THEME } from './dialog-theme-horror-monitor.js';
import { DIALOG_SKIN_HORROR_WARD, WARD_BATTLE_THEME } from './dialog-theme-horror-ward.js';
import { DIALOG_SKIN_HORROR_PSYCH, HORROR_HEART_MASK } from './dialog-theme-horror.js';
import { DIALOG_SKIN_SCIFI_HOLO, SCIFI_HOLO, SCIFI_RETICLE_MASK, scifiDeep, scifiHolo } from './dialog-theme-scifi.js';
import {
    DIALOG_SKIN_WASTELAND_RUST,
    WASTELAND_HAZARD,
    WASTELAND_HAZARD_MASK,
    WASTELAND_STEEL,
    wastelandRust,
    wastelandStripes,
} from './dialog-theme-wasteland.js';
import { DIALOG_SKIN_YUME_KAWAII, YK_CARD_BG, YK_EDGE, YK_ICE_DEEP, YK_INK, YK_STAR_MASK, YK_STAR_TILE } from './dialog-theme-yume-kawaii.js';
import {
    DIALOG_SKIN_ADVENTURE_JOURNEY,
    DIALOG_SKIN_BLACK_WHITE_MANGA,
    DIALOG_SKIN_CUTE_PINK,
    DIALOG_SKIN_DAY_MINIMAL,
    DIALOG_SKIN_ELEGANT_EUROPEAN,
    DIALOG_SKIN_PLANT_COFFEE,
    DIALOG_SKIN_RETRO_JAPANESE,
    DIALOG_SKIN_WARM_PICTUREBOOK,
} from './dialog-theme-skins.js';
import {
    DIALOG_FONT_CINZEL,
    DIALOG_FONT_HUIWEN,
    DIALOG_FONT_MAOKEN_ZHUYUAN,
    DIALOG_FONT_MASHANZHENG,
    DIALOG_FONT_NEO_XIHEI,
    DIALOG_FONT_NEO_ZHISONG,
    DIALOG_FONT_SERIF,
    DIALOG_FONT_SMILEY,
    DIALOG_FONT_WENKAI,
    DIALOG_FONT_WENKAI_LITE,
    DIALOG_FONT_YOZAI,
    DIALOG_FONT_ZCOOL_KUAILE,
} from './dialog-theme-typography.js';
import { DIALOG_SKIN_GRADIENT_VEIL } from './gradient-veil-dialog-skin.js';

// 战斗演出跟随对话框皮肤：名牌、招式条、判定字、结算带与遭遇横幅取主题的底色、墨色、细线与字体，
// 剑光、闪光、受击红边等打击效果不变。暗色纱底主题沿用默认的两端渐隐通栏，只换变量；
// 卡片类主题（素材框、绘本、漫画）改用与对话框同款的实底卡片。古代背景（is-ancient）保留水墨换皮，不受皮肤影响。
const CONTAINERS = ['plate', 'encounter', 'hit', 'result'];
const PART_SELECTORS = Object.freeze({
    plate: '.igs-fx-battle-plate:not(.is-ancient)',
    mark: '.igs-fx-battle-plate:not(.is-ancient) .igs-fx-battle-plate-mark',
    skill: '.igs-fx-battle-hit:not(.is-ancient) .igs-fx-battle-skill',
    skillName: '.igs-fx-battle-hit:not(.is-ancient) .igs-fx-battle-skill-name',
    pop: '.igs-fx-battle-hit:not(.is-ancient) .igs-fx-battle-pop-label',
    dice: '.igs-fx-battle-hit:not(.is-ancient) .igs-fx-battle-pop-dice',
    target: '.igs-fx-battle-hit:not(.is-ancient) .igs-fx-battle-pop-target',
    ribbon: '.igs-fx-battle-result:not(.is-ancient) .igs-fx-battle-ribbon',
    title: '.igs-fx-battle-result:not(.is-ancient) .igs-fx-battle-ribbon-title',
    veil: '.igs-fx-battle-result:not(.is-ancient) .igs-fx-battle-result-veil',
    wipe: '.igs-fx-battle-encounter:not(.is-ancient) .igs-fx-battle-wipe',
    foe: '.igs-fx-battle-encounter:not(.is-ancient) .igs-fx-battle-vs-foe',
});
const CARD_PADDING = Object.freeze({ plate: 'padding:4px 18px 5px 10px;', skill: 'min-width:min(200px,56%);padding:6px 30px 7px;', ribbon: 'min-width:min(380px,76%);padding:14px 44px 12px;' });

const vars = (v) => Object.entries(v).map(([k, value]) => `--igs-bt-${k}:${value};`).join('');
// 学院暮色压暗一半再用：整块通栏直接铺学院色会显得像蓝色色块。
const nightVeil = (percent) => magicTint(`color-mix(in srgb,${MAGIC_VEIL} 34%,#05050a)`, percent);
const softRule = (color, edge) => `linear-gradient(90deg,transparent,${color} 28%,${color} 72%,transparent) left ${edge}/100% 1px no-repeat`;

const BATTLE_THEMES = Object.freeze({
    // 渐变黑幕：没有任何线与框，通栏改成四面都化开的一团黑雾，颜色与浓度取用户的黑幕设置。
    [DIALOG_SKIN_GRADIENT_VEIL]: {
        accent: '#ffeeb8',
        vars: { veil: 'var(--igs-gradient-veil-color,rgba(0,0,0,.85))', rule: 'transparent', ink: '#fff', halo: '0 1px 3px rgba(0,0,0,.9)', 'title-halo': '0 0 16px rgba(255,238,184,.35),0 2px 6px rgba(0,0,0,.8)', wipe: 'var(--igs-gradient-veil-color,rgba(0,0,0,.85))' },
        band: 'background:none;isolation:isolate;',
        extra: (scope) => [
            `${scope} ${PART_SELECTORS.plate}::before,${scope} ${PART_SELECTORS.skill}::before,${scope} ${PART_SELECTORS.ribbon}::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,transparent,var(--igs-bt-veil) 24%,var(--igs-bt-veil) 76%,transparent);-webkit-mask:linear-gradient(180deg,transparent,#000 30%,#000 70%,transparent);mask:linear-gradient(180deg,transparent,#000 30%,#000 70%,transparent);pointer-events:none;}`,
        ],
        plate: 'padding:8px 64px;',
        skill: 'padding:12px 80px;',
        ribbon: 'padding:28px 120px 24px;',
        dice: 'background:none;padding:0;',
        wipe: 'background:linear-gradient(180deg,transparent,var(--igs-bt-wipe) 34%,var(--igs-bt-wipe) 66%,transparent);',
    },
    // 优雅欧式：黑纱通栏 + 淡紫银线与星光。
    [DIALOG_SKIN_ELEGANT_EUROPEAN]: {
        accent: '#d6c8ff',
        font: DIALOG_FONT_SERIF,
        vars: { veil: 'rgba(6,6,12,.74)', rule: 'rgba(196,176,255,.6)', ink: '#eeeaf3', halo: '0 0 8px rgba(160,136,255,.5),0 1px 3px rgba(0,0,0,.9)', 'title-halo': '0 0 18px rgba(160,136,255,.6),0 2px 4px rgba(0,0,0,.7)', wipe: 'rgba(6,6,12,.9)' },
        title: 'font-style:normal;font-weight:600;',
    },
    // 魔法星夜：暮色薄纱、学院银线，名牌标记换成四芒星。
    [DIALOG_SKIN_MAGIC_ACADEMY]: {
        accent: MAGIC_METAL_HI,
        font: DIALOG_FONT_HUIWEN,
        vars: { veil: nightVeil(80), rule: magicTint(MAGIC_METAL, 62), ink: '#ecebf7', halo: `0 0 10px ${magicTint(MAGIC_METAL_HI, 50)},0 1px 3px rgba(0,0,0,.9)`, 'title-halo': `0 0 20px ${magicTint(MAGIC_METAL_HI, 60)},0 2px 4px rgba(0,0,0,.7)`, wipe: nightVeil(92) },
        mark: `width:11px;height:11px;align-self:center;font-size:0;background:${MAGIC_METAL_HI};-webkit-mask:${MAGIC_SPARKLE_MASK} center/contain no-repeat;mask:${MAGIC_SPARKLE_MASK} center/contain no-repeat;filter:drop-shadow(0 0 3px ${magicTint(MAGIC_METAL_HI, 80)});`,
        title: 'font-style:normal;font-weight:600;',
    },
    // 深海人鱼：深海薄纱、珠光细线，名牌标记换成一颗珍珠。
    [DIALOG_SKIN_MERMAID]: {
        accent: MERMAID_PEARL_HI,
        font: DIALOG_FONT_HUIWEN,
        vars: { veil: mermaidAbyss(0.8), rule: mermaidPearl(0.62), ink: '#eef4fb', halo: `0 0 10px ${mermaidPearl(0.5)},0 1px 3px rgba(0,0,0,.9)`, 'title-halo': `0 0 20px ${mermaidPearl(0.6)},0 2px 4px rgba(0,0,0,.7)`, wipe: mermaidAbyss(0.92) },
        mark: `width:10px;height:10px;align-self:center;font-size:0;border-radius:50%;background:${MERMAID_PEARL_DOT};box-shadow:0 0 5px ${mermaidPearl(0.8)};`,
        title: 'font-style:normal;font-weight:600;',
    },
    // 浮光画笺：通透雾纱、双轨银线，名牌标记为四芒星花结。
    [DIALOG_SKIN_FOLIO]: {
        accent: FOLIO_ACCENT,
        font: DIALOG_FONT_NEO_ZHISONG,
        vars: { veil: 'var(--igs-fl-sheet,rgba(240,237,233,.92))', rule: FOLIO_ORN, ink: FOLIO_INK, halo: 'none', 'title-halo': 'none', wipe: 'var(--igs-fl-sheet-bar,rgba(235,232,227,.95))' },
        mark: `width:12px;height:12px;align-self:center;font-size:0;background:${FOLIO_ACCENT};-webkit-mask:${FOLIO_STAR_MASK} center/contain no-repeat;mask:${FOLIO_STAR_MASK} center/contain no-repeat;`,
        title: 'font-style:normal;font-weight:400;letter-spacing:.22em;',
    },
    // 香槟星昼：清澈半透冷近黑薄片（零毛玻璃），浅香槟细线与四芒星标记，随场景时段同步。
    [DIALOG_SKIN_CHAMPAGNE]: {
        accent: CS_ACCENT,
        font: DIALOG_FONT_NEO_ZHISONG,
        vars: { veil: 'var(--cs-panel-bg,rgba(15,16,22,.76))', rule: 'rgba(var(--cs-ac-rgb,241,229,205),.42)', ink: CS_INK, halo: '0 1px 4px rgba(0,0,0,.65)', 'title-halo': '0 1px 10px rgba(0,0,0,.6)', wipe: 'rgba(13,14,19,.92)' },
        mark: `width:11px;height:11px;align-self:center;font-size:0;background:${CS_ACCENT};-webkit-mask:${CS_SPARK_MASK} center/contain no-repeat;mask:${CS_SPARK_MASK} center/contain no-repeat;`,
        title: 'font-style:normal;font-weight:400;letter-spacing:.26em;',
    },
    // 西欧古典：橄榄墨底、金线。
    'western-classic': {
        accent: '#e2bf72',
        font: DIALOG_FONT_SERIF,
        vars: { veil: 'rgba(42,45,33,.9)', rule: 'rgba(184,144,63,.9)', ink: '#eadfbf', halo: '0 1px 3px rgba(0,0,0,.8)', wipe: 'rgba(38,40,29,.94)' },
        title: 'font-style:normal;font-weight:700;',
    },
    // 青绿山水：绢色烟岚、石青细线，名牌标记是一方朱砂小印；判定字用墨色衬绢边。
    [DIALOG_SKIN_QINGLV]: {
        accent: '#2f5d7c',
        light: true,
        font: DIALOG_FONT_HUIWEN,
        vars: { veil: qinglvSilk('.9'), rule: 'rgba(47,93,124,.55)', ink: '#26332f', halo: `0 1px 0 ${qinglvSilk('.6')}`, 'title-halo': `0 1px 0 ${qinglvSilk('.8')}`, wipe: qinglvSilk('.94'), lose: '#8f2616', escape: '#56625d' },
        mark: `padding:0 3px;border-radius:2px;background:#b23a2a;color:${qinglvSilk(1)};font-size:0;line-height:1;text-shadow:none;--igs-bt-seal:"战";`,
        extra: (scope) => [
            `${scope} ${PART_SELECTORS.mark}::before{content:var(--igs-bt-seal);font-size:12px;letter-spacing:0;}`,
            `${scope} ${PART_SELECTORS.pop}{color:#26332f;font-style:normal;font-weight:700;letter-spacing:.2em;text-shadow:${stroke(qinglvSilk('.85'))},0 0 14px ${qinglvSilk('.9')};}`,
            `${scope} .igs-fx-battle-hit:not(.is-ancient)[data-igs-battle-result="crit"] .igs-fx-battle-pop-label{color:#1f4c66;}`,
            `${scope} .igs-fx-battle-hit:not(.is-ancient)[data-igs-battle-result="ko"] .igs-fx-battle-pop-label{color:#8f2616;}`,
            `${scope} .igs-fx-battle-hit:not(.is-ancient)[data-igs-battle-result="heal"] .igs-fx-battle-pop-label{color:#3f7f6f;}`,
            `${scope} .igs-fx-battle-hit:not(.is-ancient)[data-igs-battle-result="miss"] .igs-fx-battle-pop-label{color:#6f7a75;}`,
            `${scope} ${PART_SELECTORS.dice},${scope} ${PART_SELECTORS.target}{color:#26332f;text-shadow:${stroke(qinglvSilk('.8'))};}`,
            `${scope} ${PART_SELECTORS.foe}{text-shadow:${stroke(qinglvSilk('.7'))},0 0 18px ${qinglvSilk('.9')};}`,
        ],
        title: 'font-style:normal;font-weight:400;letter-spacing:.3em;text-indent:.3em;',
        veil: 'background:rgba(30,40,38,.22);',
    },
    // 仙侠水墨：焦墨底、象牙白字、朱砂印；古代背景下战斗节点另带 is-xianxia（青白剑气、冷白闪光、紫白雷劫），过场借这里的配色。
    [DIALOG_SKIN_XIANXIA_INK]: {
        accent: '#96b6be',
        light: false,
        font: DIALOG_FONT_HUIWEN,
        vars: { veil: xianxiaInk('.92'), rule: 'rgba(150,182,190,.55)', ink: '#f3ecdd', halo: `0 1px 0 ${xianxiaInk('.6')}`, 'title-halo': `0 1px 0 ${xianxiaInk('.8')}`, wipe: xianxiaInk('.94'), lose: '#e08a7a', escape: '#9aa8a2' },
        mark: `padding:0 3px;border-radius:1px;background:#b23a2a;color:#f3ecdd;font-size:0;line-height:1;text-shadow:none;--igs-bt-seal:"战";`,
        extra: (scope) => [
            `${scope} ${PART_SELECTORS.mark}::before{content:var(--igs-bt-seal);font-size:12px;letter-spacing:0;}`,
            `${scope} ${PART_SELECTORS.pop}{color:#f7f1e4;font-style:normal;font-weight:700;letter-spacing:.2em;text-shadow:${stroke(xianxiaInk('.85'))},0 0 14px ${xianxiaInk('.9')};}`,
            `${scope} .igs-fx-battle-hit:not(.is-ancient)[data-igs-battle-result="crit"] .igs-fx-battle-pop-label{color:#c3b0ff;}`,
            `${scope} .igs-fx-battle-hit:not(.is-ancient)[data-igs-battle-result="ko"] .igs-fx-battle-pop-label{color:#ff9f92;}`,
            `${scope} ${PART_SELECTORS.dice},${scope} ${PART_SELECTORS.target}{color:#eae2d1;text-shadow:${stroke(xianxiaInk('.8'))};}`,
            `${scope} ${PART_SELECTORS.foe}{text-shadow:${stroke(xianxiaInk('.7'))},0 0 18px ${xianxiaInk('.9')};}`,
        ],
        title: 'font-style:normal;font-weight:400;letter-spacing:.3em;text-indent:.3em;',
        veil: 'background:rgba(16,20,26,.32);',
    },
    // 水墨武侠：过场标题卡借这里的墨色与字体；战斗本身走 fx-battle 的 is-wuxia 分支，与世界观无关。
    [DIALOG_SKIN_WUXIA_INK]: {
        accent: '#a8382a',
        font: DIALOG_FONT_MASHANZHENG,
        vars: { veil: wuxiaInk('.93'), rule: 'rgba(236,231,221,.35)', ink: '#f3eee4', halo: `0 1px 0 ${wuxiaInk('.6')}`, 'title-halo': `0 1px 0 ${wuxiaInk('.8')}`, wipe: wuxiaInk('.94'), lose: '#c7c1b6', escape: '#8c8881' },
        mark: `padding:0 3px;border-radius:1px;background:#a8382a;color:#f3eee4;font-size:0;line-height:1;text-shadow:none;--igs-bt-seal:"战";`,
        extra: (scope) => [`${scope} ${PART_SELECTORS.mark}::before{content:var(--igs-bt-seal);font-size:12px;letter-spacing:0;}`],
    },
    // 童话小镇：奶油纸通栏、鼠尾草绿细线，名牌标记是一颗灯火色小星。
    [DIALOG_SKIN_FAIRY_TALE]: {
        accent: '#6f8250',
        light: true,
        font: DIALOG_FONT_YOZAI,
        vars: { veil: fairyPaper('.9'), rule: 'rgba(122,138,82,.55)', ink: '#4a4034', halo: `0 1px 0 ${fairyPaper('.6')}`, 'title-halo': `0 1px 0 ${fairyPaper('.85')}`, wipe: fairyPaper('.94'), lose: '#a8564a', escape: '#6d7f8c' },
        mark: `width:11px;height:11px;align-self:center;font-size:0;background:#e0b45a;-webkit-mask:${FAIRY_SPARKLE_MASK} center/contain no-repeat;mask:${FAIRY_SPARKLE_MASK} center/contain no-repeat;`,
        title: 'font-style:normal;font-weight:400;letter-spacing:.2em;text-indent:.2em;',
        veil: 'background:rgba(60,50,30,.18);',
        foe: `text-shadow:${stroke(fairyPaper('.7'))},0 0 18px ${fairyPaper('.9')};`,
    },
    // 血色：近黑底，暗红细线，名牌标记是一颗细长血滴。
    [DIALOG_SKIN_HORROR_GORE]: {
        accent: GORE_REGISTRY_VALUES.battle.accent,
        font: GORE_REGISTRY_VALUES.typography.nameFont,
        vars: { ...GORE_REGISTRY_VALUES.battle.vars },
        mark: `${GORE_REGISTRY_VALUES.battle.markSize}align-self:center;font-size:0;background:${GORE_REGISTRY_VALUES.battle.markColor};-webkit-mask:${HORROR_DROP_MASK} center/contain no-repeat;mask:${HORROR_DROP_MASK} center/contain no-repeat;`,
        title: 'font-style:normal;font-weight:400;letter-spacing:.2em;text-indent:.2em;',
        veil: GORE_REGISTRY_VALUES.battle.veil,
    },
    // 断帧监控与无影灯。
    [DIALOG_SKIN_HORROR_MONITOR]: { ...MONITOR_BATTLE_THEME, vars: { ...MONITOR_BATTLE_THEME.vars } },
    [DIALOG_SKIN_HORROR_WARD]: { ...WARD_BATTLE_THEME, vars: { ...WARD_BATTLE_THEME.vars } },
    // 心理恐怖（正常界面崩坏）：平时是粉色校园风，名牌标记是一颗小爱心。
    [DIALOG_SKIN_HORROR_PSYCH]: {
        accent: '#e0779d',
        light: true,
        font: DIALOG_FONT_ZCOOL_KUAILE,
        vars: { veil: 'rgba(255,250,252,.92)', rule: 'rgba(224,119,157,.6)', ink: '#6b4a5c', halo: '0 1px 0 rgba(255,255,255,.7)', 'title-halo': '0 1px 0 rgba(255,255,255,.9)', wipe: 'rgba(255,250,252,.95)', lose: '#c2456f', escape: '#8c72c4' },
        mark: `width:13px;height:11px;align-self:center;font-size:0;background:#e0779d;-webkit-mask:${HORROR_HEART_MASK} center/contain no-repeat;mask:${HORROR_HEART_MASK} center/contain no-repeat;`,
        title: 'font-style:normal;font-weight:400;letter-spacing:.16em;text-indent:.16em;',
        veil: 'background:rgba(80,40,60,.16);',
        foe: `text-shadow:${stroke('rgba(255,250,252,.75)')},0 0 18px rgba(255,250,252,.9);`,
    },
    // 日间简约：暗色渐隐名条 + 三色竖标，正文条为半透明白。
    [DIALOG_SKIN_DAY_MINIMAL]: {
        accent: '#d0705a',
        light: true,
        font: DIALOG_FONT_NEO_XIHEI,
        vars: { veil: 'rgba(250,249,244,.88)', rule: 'rgba(120,118,104,.45)', ink: '#3a3935', halo: '0 1px 0 rgba(255,255,255,.8)', 'title-halo': '0 1px 0 rgba(255,255,255,.9)', wipe: 'rgba(250,249,244,.92)', lose: '#b0503f', escape: '#5f6f7a' },
        plate: 'padding:5px 56px 6px 18px;background:linear-gradient(180deg,#e0826c 0 33.3%,#ebe5d0 33.3% 66.6%,#b9c4a2 66.6%) left top/3px 100% no-repeat,linear-gradient(90deg,#333,#3a3935 50%,rgba(95,94,83,.75) 75%,transparent);color:#f7f5ee;text-shadow:0 1px 2px rgba(0,0,0,.45);',
        mark: 'color:#ebe5d0;font-weight:400;',
        skill: 'padding:7px 40px 8px 44px;background:linear-gradient(180deg,#e0826c 0 33.3%,#ebe5d0 33.3% 66.6%,#b9c4a2 66.6%) left top/3px 100% no-repeat,linear-gradient(90deg,var(--igs-bt-veil),var(--igs-bt-veil) 70%,transparent);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);',
        title: 'font-style:normal;font-weight:400;letter-spacing:.24em;text-indent:.24em;',
        foe: 'text-shadow:0 1px 0 rgba(255,255,255,.8);',
    },
    // 温暖绘本：米白圆角卡、深灰描边与底部压条，薄荷强调。
    [DIALOG_SKIN_WARM_PICTUREBOOK]: {
        accent: '#4f9a92',
        light: true,
        font: DIALOG_FONT_WENKAI,
        vars: { ink: '#4f4a45', halo: 'none', 'title-halo': '0 2px 0 rgba(79,74,69,.15)', wipe: '#f1ede9', lose: '#b55a4a', escape: '#6d7f8c' },
        card: 'background:#f1ede9;border:2px solid #4f4a45;border-radius:14px;box-shadow:inset 0 -5px 0 #55514b,0 2px 0 rgba(79,74,69,.18);',
        cardPad: 'padding-bottom:10px;',
        mark: 'padding:0 8px;border-radius:999px;background:#4f4a45;color:#f4efe9;font-weight:400;',
        wipe: 'background:repeating-linear-gradient(135deg,#f1ede9 0 12px,#ebe6e0 12px 24px);box-shadow:inset 0 2px 0 #4f4a45,inset 0 -2px 0 #4f4a45;',
        foe: 'text-shadow:0 2px 0 #f1ede9,0 3px 0 rgba(79,74,69,.2);',
        title: 'font-style:normal;',
    },
    // 植物咖啡：奶白胶囊卡、咖啡色描边、叶绿强调。
    [DIALOG_SKIN_PLANT_COFFEE]: {
        accent: '#6f8f3a',
        light: true,
        font: DIALOG_FONT_WENKAI_LITE,
        vars: { ink: '#5b4643', halo: 'none', 'title-halo': '0 2px 0 rgba(92,73,73,.15)', wipe: '#f3ecdf', lose: '#a8564a', escape: '#6f7f86' },
        card: 'background:#f6f1eb;border:1.5px solid #5c4949;border-radius:18px;box-shadow:0 3px 0 rgba(92,73,73,.2);',
        mark: 'padding:0 8px;border-radius:999px;background:#a5bf6b;color:#fff;font-weight:600;text-shadow:0 1px 0 rgba(70,96,36,.45);',
        wipe: 'background:radial-gradient(rgba(165,191,107,.3) 1.2px,transparent 1.6px) 0 0/10px 10px,#f3ecdf;box-shadow:inset 0 1.5px 0 #5c4949,inset 0 -1.5px 0 #5c4949;',
        foe: 'text-shadow:0 2px 0 #f6f1eb;',
        title: 'font-style:normal;',
    },
    // 黑白漫画：网点纸卡、粗黑框与硬投影；判定字是白描边的黑字。
    [DIALOG_SKIN_BLACK_WHITE_MANGA]: {
        accent: '#171412',
        light: true,
        font: DIALOG_FONT_SMILEY,
        vars: { ink: '#171412', halo: 'none', 'title-halo': `${stroke('#fff')},3px 3px 0 rgba(23,20,18,.2)`, wipe: '#f3eee4', lose: '#171412', escape: '#5e5750' },
        card: 'background:radial-gradient(rgba(23,20,18,.1) 1px,transparent 1.3px) 0 0/5px 5px,#f3eee4;border:2.5px solid #171412;border-radius:2px;box-shadow:4px 4px 0 #171412;',
        mark: 'padding:0 6px;background:#171412;color:#fff;font-style:italic;font-weight:800;',
        wipe: 'background:radial-gradient(rgba(23,20,18,.5) 1.1px,transparent 1.4px) 0 0/6px 6px,#f3eee4;box-shadow:inset 0 3px 0 #171412,inset 0 -3px 0 #171412;',
        foe: `text-shadow:${stroke('#fff')},4px 4px 0 rgba(23,20,18,.25);`,
        extra: (scope) => [
            `${scope} .igs-fx-battle-hit:not(.is-ancient)[data-igs-battle-result] .igs-fx-battle-pop-label{color:#171412;text-shadow:${stroke('#fff')},3px 3px 0 #fff;}`,
            `${scope} ${PART_SELECTORS.dice}{color:#fff;background:#171412;padding:0 8px;}`,
            `${scope} ${PART_SELECTORS.target}{color:#171412;text-shadow:${stroke('#fff')};}`,
        ],
    },
    // 超可爱粉：白底圆角卡、深灰描边、粉色压边。
    [DIALOG_SKIN_CUTE_PINK]: {
        accent: '#e5779a',
        light: true,
        font: DIALOG_FONT_ZCOOL_KUAILE,
        vars: { ink: '#6b4454', halo: 'none', 'title-halo': '0 2px 0 #fff,0 3px 0 rgba(176,62,100,.25)', wipe: '#ffd6e3', lose: '#c24a6f', escape: '#7a8fb0' },
        card: 'background:#fff;border:2px solid #5e5356;border-radius:16px;box-shadow:0 4px 0 #d9416f;',
        mark: 'padding:0 8px;border-radius:999px;background:linear-gradient(180deg,#f29ab5,#e5779a);color:#fff;text-shadow:0 1px 0 #c24a6f;',
        wipe: 'background:repeating-linear-gradient(135deg,#ffe1ea 0 14px,#ffd0de 14px 28px);box-shadow:inset 0 2px 0 #5e5356,inset 0 -2px 0 #5e5356;',
        foe: `color:#fff;text-shadow:${stroke('#d4557c')},0 3px 0 #b03e64;`,
        title: 'font-style:normal;',
    },
    // 可盐可甜：白星纹铺满的冰蓝玻璃卡（与状态栏、物品卡同料）、四边等粗白描边，名牌标记是一颗冰蓝五角星；遭遇横幅铺白星纹。
    // 过场标题卡也取这里的 card。
    [DIALOG_SKIN_YUME_KAWAII]: {
        accent: YK_ICE_DEEP,
        light: true,
        font: DIALOG_FONT_MAOKEN_ZHUYUAN,
        vars: { ink: YK_INK, halo: 'none', 'title-halo': '0 2px 0 #fff,0 3px 6px rgba(111,136,173,.35)', wipe: '#e3ebf6', lose: '#c27a96', escape: '#8a9bb6' },
        card: `background:${YK_CARD_BG};${YK_EDGE}border-radius:16px;box-shadow:0 0 12px rgba(255,255,255,.45),0 6px 14px rgba(44,56,82,.22);-webkit-backdrop-filter:blur(10px) saturate(1.15);backdrop-filter:blur(10px) saturate(1.15);`,
        mark: `width:12px;height:12px;align-self:center;font-size:0;background:#8fa8cc;-webkit-mask:${YK_STAR_MASK} center/contain no-repeat;mask:${YK_STAR_MASK} center/contain no-repeat;`,
        wipe: `background:${YK_STAR_TILE} 0 0/40px 40px,linear-gradient(135deg,#cfdcee,#eef3fa);box-shadow:inset 0 2px 0 #fff,inset 0 -2px 0 #fff;`,
        foe: `color:${YK_ICE_DEEP};text-shadow:${stroke('#fff')},0 3px 8px rgba(111,136,173,.4);`,
        title: 'font-style:normal;',
    },
    // 复古日式：生成纸卡、茶色双线框、胭脂红强调。
    [DIALOG_SKIN_RETRO_JAPANESE]: {
        accent: '#8e2c2c',
        light: true,
        font: DIALOG_FONT_HUIWEN,
        vars: { ink: '#4a3527', halo: 'none', 'title-halo': '0 2px 0 rgba(255,255,255,.4)', wipe: '#f3e7cf', lose: '#8e2c2c', escape: '#4f5d63' },
        card: 'background:#f3e7cf;border:2px solid #6b4a36;border-radius:3px;box-shadow:inset 0 0 0 3px #f3e7cf,inset 0 0 0 4px #b98c5d,0 2px 6px rgba(0,0,0,.28);',
        mark: 'padding:0 6px;border-radius:2px;background:#69493e;color:#f6e6c4;font-weight:400;',
        wipe: 'background:linear-gradient(180deg,#e6d3b4,#f3e7cf 14%,#f3e7cf 86%,#e6d3b4);box-shadow:inset 0 2px 0 #6b4a36,inset 0 -2px 0 #6b4a36;',
        foe: 'text-shadow:0 2px 0 rgba(255,255,255,.45);',
        title: 'font-style:normal;font-weight:700;letter-spacing:.3em;text-indent:.3em;',
    },
    // 冒险旅途：深皮革卡、铜线内框、琥珀强调。
    [DIALOG_SKIN_ADVENTURE_JOURNEY]: {
        accent: '#e0b06e',
        font: DIALOG_FONT_NEO_ZHISONG,
        vars: { ink: '#ecdcbc', halo: '0 1px 2px rgba(0,0,0,.6)', 'title-halo': '0 2px 4px rgba(0,0,0,.5)', wipe: '#3a2d26' },
        card: 'background:linear-gradient(180deg,#4d3c32,#3a2d26);border:2px solid #2a201b;border-radius:6px;box-shadow:inset 0 0 0 1px #b98a5a,inset 0 0 0 4px #3a2d26,inset 0 0 0 5px rgba(217,170,110,.45),0 3px 8px rgba(0,0,0,.35);',
        mark: 'padding:0 6px;border-radius:2px;background:#c8893a;color:#2a201b;font-family:' + DIALOG_FONT_CINZEL + ';',
        wipe: `background:${softRule('rgba(217,170,110,.6)', '10%')},${softRule('rgba(217,170,110,.6)', '90%')},linear-gradient(180deg,#4d3c32,#3a2d26);box-shadow:inset 0 2px 0 #2a201b,inset 0 -2px 0 #2a201b;`,
        title: 'font-style:normal;font-weight:700;',
    },
    // 全息投影：深蓝玻璃纱底、青色细线与发光字，名牌标记是一枚折角准星。
    [DIALOG_SKIN_SCIFI_HOLO]: {
        accent: SCIFI_HOLO,
        font: DIALOG_FONT_NEO_XIHEI,
        vars: { veil: scifiDeep('.84'), rule: scifiHolo('.7'), ink: '#e2f6ff', halo: `0 0 8px ${scifiHolo('.55')},0 1px 2px rgba(0,0,0,.9)`, 'title-halo': `0 0 16px ${scifiHolo('.6')},0 2px 4px rgba(0,0,0,.8)`, wipe: scifiDeep('.92') },
        mark: `width:12px;height:12px;align-self:center;font-size:0;background:${SCIFI_HOLO};-webkit-mask:${SCIFI_RETICLE_MASK} center/contain no-repeat;mask:${SCIFI_RETICLE_MASK} center/contain no-repeat;filter:drop-shadow(0 0 3px ${scifiHolo('.8')});`,
        title: 'font-style:normal;font-weight:600;letter-spacing:.24em;text-indent:.24em;',
    },
    // 废土锈铁：锈铁卡、黑框，遭遇横幅上下各一条黄黑警示条；名牌标记是一枚警示三角。
    [DIALOG_SKIN_WASTELAND_RUST]: {
        accent: WASTELAND_HAZARD,
        font: DIALOG_FONT_SMILEY,
        vars: { ink: '#ece3cf', halo: '0 1px 0 rgba(0,0,0,.9)', 'title-halo': '0 2px 0 rgba(0,0,0,.85)', wipe: '#2a2722', lose: '#c0502a', escape: '#8f826b' },
        card: `background:radial-gradient(ellipse 40% 90% at 100% 100%,${wastelandRust('.45')},transparent 72%),${WASTELAND_STEEL};border:2px solid #1b1915;border-radius:3px;box-shadow:inset 0 1px 0 rgba(255,236,200,.1),0 3px 8px rgba(0,0,0,.45);`,
        mark: `width:13px;height:13px;align-self:center;font-size:0;background:${WASTELAND_HAZARD};-webkit-mask:${WASTELAND_HAZARD_MASK} center/contain no-repeat;mask:${WASTELAND_HAZARD_MASK} center/contain no-repeat;`,
        wipe: `background:${wastelandStripes(10)} left top/100% 6px no-repeat,${wastelandStripes(10)} left bottom/100% 6px no-repeat,${WASTELAND_STEEL};`,
        foe: `color:${WASTELAND_HAZARD};text-shadow:0 2px 0 #1b1915,0 0 14px rgba(0,0,0,.8);`,
        title: 'font-style:normal;letter-spacing:.2em;text-indent:.2em;',
    },
});

function battleThemeRules(skin, theme) {
    const scope = `#igs-overlay[data-igs-dialog-skin="${skin}"]`;
    const at = (key) => `${scope} ${PART_SELECTORS[key]}`;
    const containers = CONTAINERS.map((kind) => `${scope} .igs-fx-battle-${kind}:not(.is-ancient)`).join(',');
    const font = theme.font ? `font-family:${theme.font};` : '';
    const rules = [`${containers}{--igs-battle-accent:${theme.accent};${vars(theme.vars || {})}${font}}`];
    if (theme.band) rules.push(`${at('plate')},${at('skill')},${at('ribbon')}{${theme.band}}`);
    if (theme.card) {
        rules.push(`${at('plate')},${at('skill')},${at('ribbon')}{${theme.card}color:var(--igs-bt-ink);text-shadow:var(--igs-bt-halo);}`);
        for (const part of ['plate', 'skill', 'ribbon']) rules.push(`${at(part)}{${CARD_PADDING[part]}${theme.cardPad || ''}}`);
    }
    for (const part of ['plate', 'mark', 'skill', 'dice', 'ribbon', 'title', 'veil', 'wipe', 'foe']) {
        if (theme[part]) rules.push(`${at(part)}{${theme[part]}}`);
    }
    // 浅底主题：骰点与目标名落在场景上，改用主题墨色衬浅色描边，免得白字在浅卡片旁发灰。
    if (theme.light && !theme.extra) rules.push(`${at('dice')},${at('target')}{color:var(--igs-bt-ink);text-shadow:${stroke('rgba(255,255,255,.75)')};}`);
    if (theme.extra) rules.push(...theme.extra(scope));
    return rules.join('\n');
}

// 过场标题卡借用同一份主题的底色、墨色、细线与卡片，不另抄一份配色。
export function getBattleTheme(skin) {
    return Object.hasOwn(BATTLE_THEMES, skin) ? BATTLE_THEMES[skin] : null;
}

export function getDialogThemeBattleFxStyleText(skin) {
    const theme = BATTLE_THEMES[skin];
    return theme ? battleThemeRules(skin, theme) : '';
}

export const BATTLE_THEMED_DIALOG_SKINS = Object.freeze(Object.keys(BATTLE_THEMES));
