import { dlcBorrowSkin, getDlcSkin } from './dlc-skin-registry.js';
import { GORE_REGISTRY_VALUES } from './dialog-theme-horror-blood.js';
import { MONITOR_TYPOGRAPHY } from './dialog-theme-horror-monitor.js';
import { WARD_TYPOGRAPHY } from './dialog-theme-horror-ward.js';
export const DIALOG_FONT_SERIF = '"Source Han Serif CN","Noto Serif CJK SC","Songti SC",serif';
export const DIALOG_FONT_ROUNDED = '"IGS Rounded","Microsoft YaHei",sans-serif';
export const DIALOG_FONT_CHILL_ROUND = '"ChillRoundF","IGS Rounded","Microsoft YaHei",sans-serif';
export const DIALOG_FONT_SANS = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
export const DIALOG_FONT_CLASSIC_DISPLAY = '"Cormorant Garamond","Source Han Serif CN",serif';
export const DIALOG_FONT_WENKAI = '"LXGW WenKai","Source Han Serif CN",serif';
export const DIALOG_FONT_WENKAI_LITE = '"LXGW WenKai Lite","LXGW WenKai",serif';
export const DIALOG_FONT_NEO_ZHISONG = '"LXGW Neo ZhiSong","Source Han Serif CN",serif';
export const DIALOG_FONT_NEO_XIHEI = '"LXGW Neo XiHei","Source Han Sans CN","Microsoft YaHei",sans-serif';
export const DIALOG_FONT_SOURCE_HAN_SANS = '"Source Han Sans CN","LXGW Neo XiHei","Microsoft YaHei",sans-serif';
export const DIALOG_FONT_HUIWEN = '"Huiwen Mincho","Source Han Serif CN",serif';
export const DIALOG_FONT_YUYANG = '"Tsanger YuYang","LXGW WenKai",serif';
export const DIALOG_FONT_SMILEY = '"Smiley Sans","Source Han Sans CN","Microsoft YaHei",sans-serif';
export const DIALOG_FONT_ZCOOL_KUAILE = '"ZCOOL KuaiLe","Microsoft YaHei",sans-serif';
export const DIALOG_FONT_MAOKEN_ZHUYUAN = '"MaokenZhuyuanTi","ChillRoundF","Microsoft YaHei",sans-serif';
export const DIALOG_FONT_YOZAI = '"Yozai","LXGW WenKai",serif';
export const DIALOG_FONT_CINZEL = '"Cinzel","LXGW Neo ZhiSong","Source Han Serif CN",serif';
export const DIALOG_FONT_CORMORANT = '"Cormorant Garamond","LXGW Neo ZhiSong","Source Han Serif CN",serif';
export const DIALOG_FONT_GREAT_VIBES = '"Great Vibes","Pinyon Script","Source Han Serif CN",serif';
export const DIALOG_FONT_PINYON_SCRIPT = '"Pinyon Script","Source Han Serif CN",serif';
export const DIALOG_FONT_QUICKSAND = '"Quicksand","Caveat","Tsanger YuYang",sans-serif';
export const DIALOG_FONT_CAVEAT = '"Caveat","Quicksand","Tsanger YuYang",sans-serif';
export const DIALOG_FONT_IM_FELL = '"IM Fell English SC","Cinzel","Source Han Serif CN",serif';
export const DIALOG_FONT_MASHANZHENG = '"IGS-MaShanZheng","LXGW WenKai","KaiTi",serif';

// 素材主题的默认排版；用户在主题页改过的值仍优先（见 settings-normalize 的 applyReferenceTypographyDefaults）。
const REFERENCE_DIALOG_TYPOGRAPHY = Object.freeze({
    'western-classic': Object.freeze({
        nameAlign: 'center',
        nameFont: DIALOG_FONT_CINZEL,
        textFont: DIALOG_FONT_SERIF,
        thoughtFont: DIALOG_FONT_CORMORANT,
        narrationFont: DIALOG_FONT_SERIF,
        nameColor: '#ebd7a9',
        textColor: '#f0e6d2',
        thoughtColor: '#cbb88e',
        narrationColor: '#e6dfd0',
    }),
    'plant-coffee': Object.freeze({
        nameAlign: 'center',
        nameFont: DIALOG_FONT_QUICKSAND,
        textFont: DIALOG_FONT_WENKAI_LITE,
        thoughtFont: DIALOG_FONT_WENKAI_LITE,
        narrationFont: DIALOG_FONT_WENKAI_LITE,
        nameColor: '#fbf7f1',
        textColor: '#4a3a37',
        thoughtColor: '#75625a',
        narrationColor: '#746059',
    }),
    'bread-diary': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_CHILL_ROUND,
        textFont: DIALOG_FONT_WENKAI,
        thoughtFont: DIALOG_FONT_YOZAI,
        narrationFont: DIALOG_FONT_WENKAI,
        nameColor: '#fff5e1',
        textColor: '#3a1d0f',
        thoughtColor: '#6c412a',
        narrationColor: '#6c412a',
    }),
    'black-white-manga': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_SMILEY,
        textFont: DIALOG_FONT_SOURCE_HAN_SANS,
        thoughtFont: DIALOG_FONT_SOURCE_HAN_SANS,
        narrationFont: DIALOG_FONT_SOURCE_HAN_SANS,
        nameColor: '#fcfaf6',
        textColor: '#141518',
        thoughtColor: '#4d515c',
        narrationColor: '#2b2d33',
    }),
    'cute-pink': Object.freeze({
        nameAlign: 'center',
        nameFont: DIALOG_FONT_CHILL_ROUND,
        textFont: DIALOG_FONT_YOZAI,
        thoughtFont: DIALOG_FONT_YOZAI,
        narrationFont: DIALOG_FONT_YOZAI,
        nameColor: '#ffffff',
        textColor: '#543544',
        thoughtColor: '#9e4b6d',
        narrationColor: '#624152',
    }),
    'retro-japanese': Object.freeze({
        nameAlign: 'center',
        nameFont: DIALOG_FONT_HUIWEN,
        textFont: DIALOG_FONT_HUIWEN,
        thoughtFont: DIALOG_FONT_HUIWEN,
        narrationFont: DIALOG_FONT_HUIWEN,
        nameColor: '#f8efe0',
        textColor: '#2a1f1a',
        thoughtColor: '#8c3127',
        narrationColor: '#5e4c41',
    }),
    'adventure-journey': Object.freeze({
        nameAlign: 'center',
        nameFont: DIALOG_FONT_CINZEL,
        textFont: DIALOG_FONT_NEO_ZHISONG,
        thoughtFont: DIALOG_FONT_NEO_ZHISONG,
        narrationFont: DIALOG_FONT_NEO_ZHISONG,
        nameColor: '#fbf7ef',
        textColor: '#253240',
        thoughtColor: '#806443',
        narrationColor: '#516170',
    }),
    'day-minimal': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_CORMORANT,
        textFont: DIALOG_FONT_NEO_XIHEI,
        thoughtFont: DIALOG_FONT_NEO_XIHEI,
        narrationFont: DIALOG_FONT_NEO_XIHEI,
        nameColor: '#f7f5f0',
        textColor: '#1f2228',
        thoughtColor: '#b84a36',
        narrationColor: '#525866',
    }),
    'warm-picturebook': Object.freeze({
        nameAlign: 'center',
        nameFont: DIALOG_FONT_YOZAI,
        textFont: DIALOG_FONT_WENKAI,
        thoughtFont: DIALOG_FONT_WENKAI,
        narrationFont: DIALOG_FONT_WENKAI,
        nameColor: '#f4efe9',
        textColor: '#4f4a45',
        thoughtColor: '#4f9a92',
        narrationColor: '#706861',
    }),
    'elegant-european': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_GREAT_VIBES,
        textFont: DIALOG_FONT_SERIF,
        thoughtFont: DIALOG_FONT_SERIF,
        narrationFont: DIALOG_FONT_SERIF,
        nameColor: '#f3efe6',
        textColor: '#f0ece4',
        thoughtColor: '#dcd3c2',
        narrationColor: '#c8c1b5',
    }),
    // 魔法星夜：月光银白，内心独白取淡长春花蓝，旁白再淡一层；姓名用纤细的 Cormorant 衬线。
    'magic-academy': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_CORMORANT,
        textFont: DIALOG_FONT_HUIWEN,
        thoughtFont: DIALOG_FONT_HUIWEN,
        narrationFont: DIALOG_FONT_HUIWEN,
        nameColor: '#f1effb',
        textColor: '#ecebf7',
        thoughtColor: '#b8c3ff',
        narrationColor: '#c9c7dd',
    }),
    // 浮光画笺：姓名用新致宋衬线，正文细黑清晰耐看，心里话转清冽强调色，旁白略淡一档。
    'luminous-folio': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_NEO_ZHISONG,
        textFont: DIALOG_FONT_NEO_XIHEI,
        thoughtFont: DIALOG_FONT_NEO_ZHISONG,
        narrationFont: DIALOG_FONT_NEO_ZHISONG,
        nameColor: '#1b202a',
        textColor: '#1b202a',
        thoughtColor: '#3b5a94',
        narrationColor: '#464e61',
    }),
    // 香槟星昼：大厂纯冷近黑纱底，姓名用新致宋衬线纯白，正文细黑清亮，心里话文楷浅香槟，旁白清灰。
    'champagne-star': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_NEO_ZHISONG,
        textFont: DIALOG_FONT_NEO_XIHEI,
        thoughtFont: DIALOG_FONT_WENKAI,
        narrationFont: DIALOG_FONT_NEO_XIHEI,
        nameColor: '#ffffff',
        textColor: '#f5f6f8',
        thoughtColor: '#ece0c7',
        narrationColor: '#c4c8d2',
    }),
    // 深海人鱼：珠光白新致宋衬线，内心独白切文楷并随海域偏光流转，旁白清浅海蓝白。
    'mermaid-deep': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_NEO_ZHISONG,
        textFont: DIALOG_FONT_NEO_ZHISONG,
        thoughtFont: DIALOG_FONT_WENKAI,
        narrationFont: DIALOG_FONT_NEO_ZHISONG,
        nameColor: '#f8fbff',
        textColor: '#f1f6ff',
        thoughtColor: '#c5e3f9',
        narrationColor: '#d4e3f6',
    }),
    // 童话小镇：姓名用圆润的站酷快乐体，正文文楷，心里话转鼠尾草绿；墨色取暖棕，不用纯黑。
    'fairy-tale': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_ZCOOL_KUAILE,
        textFont: DIALOG_FONT_WENKAI,
        thoughtFont: DIALOG_FONT_WENKAI,
        narrationFont: DIALOG_FONT_WENKAI,
        nameColor: '#b84c40',
        textColor: '#473c32',
        thoughtColor: '#5f7a42',
        narrationColor: '#746656',
    }),
    // 青绿山水：明朝体托住宋画绢本气质，内心独白换楷书石青以示区别；墨色取深黛青，旁白淡一层。
    'qinglv-shanshui': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_HUIWEN,
        textFont: DIALOG_FONT_HUIWEN,
        thoughtFont: DIALOG_FONT_WENKAI,
        narrationFont: DIALOG_FONT_HUIWEN,
        nameColor: '#1b2b29',
        textColor: '#1f2d2a',
        thoughtColor: '#245272',
        narrationColor: '#4e605b',
    }),
    // 仙侠水墨：底色是焦墨，正文一律换象牙白（姓名亮一档、旁白淡一档）；内心独白转淡青、仍留在浅色一侧。
    'xianxia-ink': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_HUIWEN,
        textFont: DIALOG_FONT_HUIWEN,
        thoughtFont: DIALOG_FONT_WENKAI,
        narrationFont: DIALOG_FONT_HUIWEN,
        nameColor: '#f7f1e4',
        textColor: '#eae2d1',
        thoughtColor: '#9fc0c8',
        narrationColor: '#c4bcae',
    }),
    // 水墨武侠：夜墨拓本，底暗字亮；姓名马善政楷书月白，正文与旁白新致宋，心里话文楷、淡一档。
    'wuxia-ink': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_MASHANZHENG,
        textFont: DIALOG_FONT_NEO_ZHISONG,
        thoughtFont: DIALOG_FONT_WENKAI,
        narrationFont: DIALOG_FONT_NEO_ZHISONG,
        nameColor: '#f3eee4',
        textColor: '#ece7dd',
        thoughtColor: '#a39e95',
        narrationColor: '#c7c1b6',
    }),
    // 血色：思源宋体，名字骨白细字距，心里话用淡血色，旁白灰。
    'horror-gore': Object.freeze({ ...GORE_REGISTRY_VALUES.typography }),
    // 断帧监控与无影灯：同为思源宋体，名牌分别是监控取景框与病床卡。
    'horror-monitor': MONITOR_TYPOGRAPHY,
    'horror-ward': WARD_TYPOGRAPHY,
    // 心理恐怖（正常界面崩坏）：先装成可爱校园风，名字圆体白字，正文梅子色，心里话淡紫。
    'horror-psych': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_ZCOOL_KUAILE,
        textFont: DIALOG_FONT_ROUNDED,
        thoughtFont: DIALOG_FONT_ROUNDED,
        narrationFont: DIALOG_FONT_ROUNDED,
        nameColor: '#ffffff',
        textColor: '#6b4a5c',
        thoughtColor: '#8c72c4',
        narrationColor: '#8f7a86',
    }),
    // 全息投影：正文用细的新晰黑像屏幕字，姓名换思源黑体压在光标签上；正文冷白，心里话偏青，旁白灰蓝。
    'scifi-holo': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_SOURCE_HAN_SANS,
        textFont: DIALOG_FONT_NEO_XIHEI,
        thoughtFont: DIALOG_FONT_NEO_XIHEI,
        narrationFont: DIALOG_FONT_NEO_XIHEI,
        nameColor: '#aef5ff',
        textColor: '#e2f6ff',
        thoughtColor: '#8fdcf0',
        narrationColor: '#a3b8cc',
    }),
    // 废土锈铁：姓名用得意黑粗体当喷漆模板字，漆色米白；正文思源黑体，心里话换文楷像手记，旁白压成灰土色。
    'wasteland-rust': Object.freeze({
        nameAlign: 'left',
        nameFont: DIALOG_FONT_SMILEY,
        textFont: DIALOG_FONT_SOURCE_HAN_SANS,
        thoughtFont: DIALOG_FONT_WENKAI,
        narrationFont: DIALOG_FONT_SOURCE_HAN_SANS,
        nameColor: '#e9dcbf',
        textColor: '#ece3cf',
        thoughtColor: '#e3ae2f',
        narrationColor: '#b9ad94',
    }),
    // 可盐可甜：姓名用猫啃珠圆体，雾蓝；正文、心里话、旁白都用寒蝉全圆体，心里话转冰蓝、旁白压成灰蓝。
    'yume-kawaii': Object.freeze({
        nameAlign: 'center',
        nameFont: DIALOG_FONT_MAOKEN_ZHUYUAN,
        textFont: DIALOG_FONT_CHILL_ROUND,
        thoughtFont: DIALOG_FONT_CHILL_ROUND,
        narrationFont: DIALOG_FONT_CHILL_ROUND,
        nameColor: '#6f88ad',
        textColor: '#4e6489',
        thoughtColor: '#6f88ad',
        narrationColor: '#647a9c',
    }),
});

export function getReferenceDialogTypography(dialogSkin) {
    if (Object.hasOwn(REFERENCE_DIALOG_TYPOGRAPHY, dialogSkin)) return REFERENCE_DIALOG_TYPOGRAPHY[dialogSkin];
    // DLC 皮肤：作者给的排版盖在借来那套的排版上；什么都没给就跟借的那套一样。
    const dlc = getDlcSkin(dialogSkin);
    if (!dlc) return null;
    const borrowed = REFERENCE_DIALOG_TYPOGRAPHY[dlcBorrowSkin(dialogSkin)] || null;
    return borrowed || Object.keys(dlc.typography).length ? Object.freeze({ ...(borrowed || {}), ...dlc.typography }) : null;
}

// 同一字号下各字体的字面大小与字形疏密差异明显：手写/楷体字面偏小、笔画密，需略放大并加行距，
// 否则切换主题时正文忽大忽小。按字体栈首个字体取值，用户在主题页自选字体时同样生效。
const DIALOG_FONT_METRICS = Object.freeze({
    'LXGW WenKai': Object.freeze({ scale: 1.04, leading: 1.06 }),
    'LXGW WenKai Lite': Object.freeze({ scale: 1.04, leading: 1.06 }),
    'LXGW Neo ZhiSong': Object.freeze({ scale: 1, leading: 1.04 }),
    'Source Han Serif CN': Object.freeze({ scale: 1, leading: 1.04 }),
    'Huiwen Mincho': Object.freeze({ scale: 1.02, leading: 1.05 }),
    'Tsanger YuYang': Object.freeze({ scale: 1.04, leading: 1.06 }),
    Yozai: Object.freeze({ scale: 1.07, leading: 1.06 }),
    'Smiley Sans': Object.freeze({ scale: 1.06, leading: 1.02 }),
    'ZCOOL KuaiLe': Object.freeze({ scale: 1.03, leading: 1.04 }),
});
const NEUTRAL_FONT_METRICS = Object.freeze({ scale: 1, leading: 1 });

export function primaryFontFamily(fontStack) {
    const first = String(fontStack || '').split(',')[0].trim().replace(/^["']|["']$/g, '');
    return first && first !== 'inherit' ? first : '';
}

export function resolveDialogFontMetrics(fontStack) {
    return DIALOG_FONT_METRICS[primaryFontFamily(fontStack)] || NEUTRAL_FONT_METRICS;
}

const GENERIC_FAMILIES = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui']);
const preloadedFamilies = new Set();

// font-display:swap 下首句会先用回退字体排版，经典打字机按回退字形测量后遮罩会错位；
// 渲染时提前请求本主题用到的字体，之后切换台词/心声/旁白不再闪字。
export function preloadDialogFonts(doc, fontStacks) {
    const fonts = doc && doc.fonts;
    if (!fonts || typeof fonts.load !== 'function') return;
    for (const stack of fontStacks) {
        const family = primaryFontFamily(stack);
        if (!family || GENERIC_FAMILIES.has(family) || preloadedFamilies.has(family)) continue;
        preloadedFamilies.add(family);
        try {
            const pending = fonts.load(`16px "${family}"`, '字');
            if (pending && typeof pending.catch === 'function') pending.catch(() => preloadedFamilies.delete(family));
        } catch {
            preloadedFamilies.delete(family);
        }
    }
}

// 中文正文排版：严格避头尾、中西文自动间距、字距微调；不支持的浏览器按原样渲染。
export const DIALOG_TYPESETTING_STYLE_TEXT = `
#igs-overlay #igs-text{line-break:strict;overflow-wrap:break-word;text-autospace:normal;font-kerning:normal;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;}
`;
