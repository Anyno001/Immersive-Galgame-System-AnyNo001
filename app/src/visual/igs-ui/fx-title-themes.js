import { stroke } from './dialog-skin-frame.js';
import { getBattleTheme } from './fx-battle-themes.js';
import { DIALOG_SKIN_MAGIC_ACADEMY, MAGIC_METAL_HI, MAGIC_SPARKLE_MASK, magicTint } from './dialog-theme-css-skins.js';
import { DIALOG_SKIN_QINGLV, qinglvSilk } from './dialog-theme-guofeng.js';
import { DIALOG_SKIN_WUXIA_INK } from './dialog-theme-wuxia.js';
import { WX_SEAL_MASK, WX_TBAND_MASK, maskOf } from './wuxia-ink-svg.js';
import { DIALOG_SKIN_MERMAID, MERMAID_PEARL_HI, MERMAID_SHELL_MASK, mermaidPearl } from './dialog-theme-mermaid.js';
import { DIALOG_SKIN_FOLIO, FOLIO_ACCENT, FOLIO_ORN, FOLIO_STAR_MASK } from './dialog-theme-folio.js';
import { DIALOG_SKIN_CHAMPAGNE, CS_ACCENT, CS_SPARK_MASK } from './dialog-theme-champagne.js';
import { DIALOG_SKIN_BREAD_DIARY, BD_BREAD_MASK, BD_CRUST, BD_FRAME_SOLID, BD_INK_DEEP, BD_JAM, BD_PAPER_GRID } from './dialog-theme-bread-diary.js';
import { DIALOG_SKIN_FAIRY_TALE, FAIRY_SPARKLE_MASK, fairyPaper } from './dialog-theme-fairytale.js';
import { DIALOG_SKIN_HORROR_GORE, GORE_REGISTRY_VALUES, HORROR_DROP_MASK } from './dialog-theme-horror-blood.js';
import { DIALOG_SKIN_HORROR_MONITOR, monitorTitleStyle } from './dialog-theme-horror-monitor.js';
import { DIALOG_SKIN_HORROR_WARD, WARD_TITLE_THEME } from './dialog-theme-horror-ward.js';
import { DIALOG_SKIN_HORROR_PSYCH, HORROR_HEART_MASK } from './dialog-theme-horror.js';
import { DIALOG_SKIN_SCIFI_HOLO, SCIFI_HOLO, SCIFI_RETICLE_MASK, scifiHolo } from './dialog-theme-scifi.js';
import { DIALOG_SKIN_WASTELAND_RUST, WASTELAND_HAZARD, wastelandStripes } from './dialog-theme-wasteland.js';
import { DIALOG_SKIN_YUME_KAWAII, YK_GLASS_HI, YK_ICE_DEEP } from './dialog-theme-yume-kawaii.js';
import {
    DIALOG_SKIN_ADVENTURE_JOURNEY,
    DIALOG_SKIN_BLACK_WHITE_MANGA,
    DIALOG_SKIN_CUTE_PINK,
    DIALOG_SKIN_DAY_MINIMAL,
    DIALOG_SKIN_PLANT_COFFEE,
    DIALOG_SKIN_RETRO_JAPANESE,
    DIALOG_SKIN_WARM_PICTUREBOOK,
} from './dialog-theme-skins.js';
import { DIALOG_SKIN_GRADIENT_VEIL } from './gradient-veil-dialog-skin.js';

// 过场标题卡（换地点 / 时间变化时的报幕）跟随对话框皮肤：字体、墨色、底色与细线取战斗演出同一份主题。
// 纱底主题是一条两端化开的通栏，卡片主题（绘本、咖啡、漫画、粉、日式、旅途）是与对话框同款的实底卡片；
// 少数皮肤再加专属点缀。古代背景（is-ancient）保留宣纸竖幅，不受皮肤影响；只改静态外观，入场节奏仍是统一的淡入淡出。
const mask = (url) => `-webkit-mask:${url} center/contain no-repeat;mask:${url} center/contain no-repeat;`;
const mark = (size, color, url) => `content:"";display:inline-block;width:${size}px;height:${size}px;margin:0 .55em;vertical-align:.08em;background:${color};${mask(url)}`;
const CARD = 'left:50%;right:auto;transform:translateX(-50%);min-width:min(300px,72%);max-width:86%;box-sizing:border-box;padding:16px 44px 14px;gap:4px;';
const PILL = (bg, ink) => `margin-top:4px;padding:1px 12px;border-radius:999px;background:${bg};color:${ink};text-shadow:none;letter-spacing:.12em;opacity:1;`;

const TITLE_EXTRAS = Object.freeze({
    // 渐变黑幕：没有线，字底下是一团四面化开的黑雾，颜色取用户的黑幕设置。
    [DIALOG_SKIN_GRADIENT_VEIL]: (s) => [
        `${s}{padding:28px 0 24px;background:radial-gradient(ellipse 46% 50% at 50% 50%,var(--igs-gradient-veil-color,rgba(0,0,0,.85)),transparent 74%);}`,
        `${s}::before,${s}::after{display:none;}`,
    ],
    // 魔法星夜：地点两侧各一颗四芒星。
    [DIALOG_SKIN_MAGIC_ACADEMY]: (s) => [
        `${s} .igs-fx-title-main::before,${s} .igs-fx-title-main::after{${mark(13, MAGIC_METAL_HI, MAGIC_SPARKLE_MASK)}filter:drop-shadow(0 0 4px ${magicTint(MAGIC_METAL_HI, 80)});}`,
    ],
    // 深海人鱼：地点两侧各一枚手绘怀珠贝壳，随海域实时泛珠光。
    [DIALOG_SKIN_MERMAID]: (s) => [
        `${s} .igs-fx-title-main::before,${s} .igs-fx-title-main::after{${mark(15, MERMAID_PEARL_HI, MERMAID_SHELL_MASK)}filter:drop-shadow(0 0 5px ${mermaidPearl(0.75)});}`,
    ],
    // 浮光画笺：地点两侧各一枚四芒星花结，上下细线微托。
    [DIALOG_SKIN_FOLIO]: (s) => [
        `${s} .igs-fx-title-main::before,${s} .igs-fx-title-main::after{${mark(14, FOLIO_ACCENT, FOLIO_STAR_MASK)}}`,
        `${s} .igs-fx-title-sub{color:${FOLIO_ORN};}`,
    ],
    // 香槟星昼：无毛玻璃透明冷黑通栏，两侧淡四芒星点阵羽化，副标题配当前时段浅香槟色。
    [DIALOG_SKIN_CHAMPAGNE]: (s) => [
        `${s}{padding:24px 0 20px;background:linear-gradient(90deg,transparent,rgba(var(--cs-veil-rgb,13,14,19),.72) 22%,rgba(var(--cs-veil-rgb,13,14,19),.84) 50%,rgba(var(--cs-veil-rgb,13,14,19),.72) 78%,transparent);}`,
        `${s}::before,${s}::after{display:block;content:"";position:absolute;top:6px;bottom:6px;width:96px;height:auto;pointer-events:none;background:var(--cs-grid) center/16px 16px repeat;opacity:.2;-webkit-mask:linear-gradient(90deg,transparent,#000 50%,transparent);mask:linear-gradient(90deg,transparent,#000 50%,transparent);}`,
        `${s}::before{left:14%;}${s}::after{right:14%;}`,
        `${s} .igs-fx-title-main::before,${s} .igs-fx-title-main::after{${mark(11, CS_ACCENT, CS_SPARK_MASK)}}`,
        `${s} .igs-fx-title-sub{color:${CS_ACCENT};letter-spacing:.26em;}`,
    ],
    // 青绿山水：宣和双细丝横向绢幅（石青外丝+泥金内丝），右下角一方朱砂小印，随四时段（含深夜冷青夜墨）联动。
    [DIALOG_SKIN_QINGLV]: (s) => [
        `${s}{${CARD}padding:18px 52px 16px;background:var(--qlv-hud-bg,${qinglvSilk('.95')});border-radius:2px;color:var(--qlv-ink,#1f2d2a);box-shadow:0 10px 26px rgba(14,30,38,.22);-webkit-backdrop-filter:none;backdrop-filter:none;}`,
        `${s}::before{display:block;content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,transparent,var(--qlv-line,rgba(36,82,114,.56)) 14%,var(--qlv-line,rgba(36,82,114,.56)) 86%,transparent) top/100% 1px no-repeat,linear-gradient(90deg,transparent,var(--qlv-line,rgba(36,82,114,.56)) 14%,var(--qlv-line,rgba(36,82,114,.56)) 86%,transparent) bottom/100% 1px no-repeat,linear-gradient(90deg,transparent,var(--qlv-gold-line,rgba(194,156,88,.54)) 22%,var(--qlv-gold-line,rgba(194,156,88,.54)) 78%,transparent) 0 4px/100% 1px no-repeat,linear-gradient(90deg,transparent,var(--qlv-gold-line,rgba(194,156,88,.54)) 22%,var(--qlv-gold-line,rgba(194,156,88,.54)) 78%,transparent) 0 calc(100% - 4px)/100% 1px no-repeat;}`,
        `${s}::after{position:absolute;right:13px;bottom:11px;width:14px;height:14px;border-radius:1.5px;background:var(--qlv-seal,#b43a2a);}`,
        `${s} .igs-fx-title-main{font-weight:400;letter-spacing:.36em;padding-left:.36em;color:var(--qlv-ink,#1f2d2a);}`,
        `${s} .igs-fx-title-sub{color:var(--qlv-qing,#245272);letter-spacing:.22em;}`,
    ],
    // 水墨武侠（v6 定稿）：焦墨毛边条由中线向两侧展开，纸色马善政标题字距由宽收紧，副题纸色 .62，条上一方小朱印。
    // 选了本皮肤时古代背景也走这一版：同时覆盖 .is-ancient 宣纸竖幅（选择器特异度与 s 相同、排在其后）。
    [DIALOG_SKIN_WUXIA_INK]: (s) => {
        const t = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_WUXIA_INK}"] .igs-fx-title-card.is-ancient`;
        const both = (suffix = '') => `${s}${suffix},${t}${suffix}`;
        return [
            `${both()}{left:0;right:0;top:36.3%;bottom:auto;height:150px;transform:none;writing-mode:horizontal-tb;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:0;border:0;border-radius:0;background:none;box-shadow:none;isolation:isolate;color:#f3eee4;text-shadow:none;}`,
            `${both('::before')}{display:block;content:"";position:absolute;left:0;right:0;top:0;bottom:0;width:auto;height:auto;margin:0;z-index:-1;border:0;background:rgba(22,21,19,.93);${maskOf(WX_TBAND_MASK)}animation:igs-wx-title-unroll .88s cubic-bezier(.3,.7,.2,1) .08s both;}`,
            `${both('::after')}{display:grid;place-items:center;content:attr(data-igs-seal);color:#f5ece0;font:400 17px/1 "IGS-MaShanZheng","LXGW WenKai",serif;letter-spacing:0;text-shadow:none;writing-mode:horizontal-tb;position:absolute;left:calc(50% + 184px);right:auto;top:92px;bottom:auto;width:30px;height:30px;margin:0;align-self:auto;transform:none;border:0;border-radius:0;box-shadow:none;background:#a8382a;${maskOf(WX_SEAL_MASK)}animation:igs-wx-title-stamp .32s ease-out 1.76s both;}`,
            `${both(' .igs-fx-title-main')}{writing-mode:horizontal-tb;font:400 54px/1.1 "IGS-MaShanZheng","LXGW WenKai",serif;letter-spacing:.42em;padding:0 0 0 .42em;color:#f3eee4;text-shadow:none;animation:igs-wx-title-name .8s ease-out .72s both;}`,
            `${both(' .igs-fx-title-sub')}{writing-mode:horizontal-tb;font:400 15px "LXGW Neo ZhiSong","Source Han Serif CN",serif;letter-spacing:.6em;padding:0 0 0 .6em;color:rgba(243,238,228,.62);text-shadow:none;opacity:1;animation:igs-wx-title-fade .64s 1.28s both;}`,
            `@media (max-width:640px){${both()}{top:40.3%;height:140px;gap:12px;}${both('::after')}{left:auto;right:36px;top:86px;width:26px;height:26px;font-size:15px;}${both(' .igs-fx-title-main')}{font-size:34px;letter-spacing:.3em;padding-left:.3em;}${both(' .igs-fx-title-sub')}{font-size:13px;letter-spacing:.4em;padding-left:.4em;}}`,
            '@keyframes igs-wx-title-unroll{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes igs-wx-title-name{from{opacity:0;letter-spacing:.7em}to{opacity:1;letter-spacing:.42em}}@keyframes igs-wx-title-fade{from{opacity:0}to{opacity:1}}@keyframes igs-wx-title-stamp{0%{opacity:0;transform:scale(1.7)}55%{opacity:1;transform:scale(.94)}100%{opacity:1;transform:scale(1)}}',
        ];
    },
    // 童话小镇：奶油晴纸卡片 + 左右两隅鼠尾草浅格布折角 + 地点前后灯火暖金四芒星（彻底废除割裂红白格与硬底阴影）。
    [DIALOG_SKIN_FAIRY_TALE]: (s) => [
        `${s}{${CARD}overflow:hidden;border:0;border-radius:20px;background:var(--ft-gingham-tl) 0 0/64px 32px no-repeat,var(--ft-gingham-br) 100% 100%/78px 40px no-repeat,var(--ft-hud-bg,${fairyPaper('.96')});color:var(--ft-ink,#473c32);box-shadow:inset 0 0 0 1px var(--ft-border,rgba(115,141,76,.34)),0 10px 26px rgba(42,38,24,.20);-webkit-backdrop-filter:none;backdrop-filter:none;}`,
        `${s}::before,${s}::after{display:none;}`,
        `${s} .igs-fx-title-main{color:var(--ft-ink,#473c32);}`,
        `${s} .igs-fx-title-main::before,${s} .igs-fx-title-main::after{${mark(12, 'var(--ft-lamp,#e2ae48)', FAIRY_SPARKLE_MASK)}}`,
        `${s} .igs-fx-title-sub{color:var(--ft-sage,#738d4c);}`,
    ],
    // 血色：近黑底通栏，地点字压一道暗红错影，末尾一颗细长血滴。
    [DIALOG_SKIN_HORROR_GORE]: (s) => [
        `${s} .igs-fx-title-main{text-shadow:${GORE_REGISTRY_VALUES.titleShadow};}`,
        `${s}::after{width:7px;height:15px;background:${GORE_REGISTRY_VALUES.titleColor};${mask(HORROR_DROP_MASK)}}`,
    ],
    [DIALOG_SKIN_HORROR_MONITOR]: monitorTitleStyle,
    [DIALOG_SKIN_HORROR_WARD]: WARD_TITLE_THEME,
    // 心理恐怖：表面是粉色校园风的圆角卡，末尾一颗小爱心。
    [DIALOG_SKIN_HORROR_PSYCH]: (s) => [
        `${s}{${CARD}border:2px solid rgba(224,119,157,.55);border-radius:16px;background:rgba(255,250,252,.95);box-shadow:0 4px 0 rgba(224,119,157,.35);}`,
        `${s}::before{display:none;}`,
        `${s}::after{width:15px;height:13px;background:#e0779d;${mask(HORROR_HEART_MASK)}}`,
    ],
    // 日间简约：瑞士国际主义留白标题画框（零左竖条、零橄榄灰、零毛玻璃），顶部极细朱红索引线与右上三色小方点。
    [DIALOG_SKIN_DAY_MINIMAL]: (s) => [
        `${s}{${CARD}padding:18px 46px 16px;background:linear-gradient(90deg,#d45c46 0 28px,rgba(31,34,40,.14) 28px) left top/100% 2px no-repeat,rgba(250,251,252,.94);border:1px solid rgba(31,34,40,.14);border-top:0;border-radius:0;box-shadow:0 10px 26px rgba(18,22,30,.10);color:#1f2228;text-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;}`,
        `${s}::before{display:none;}`,
        `${s}::after{display:block;content:"";position:absolute;right:14px;top:11px;width:21px;height:4px;background:linear-gradient(90deg,#d45c46 0 4px,transparent 4px 8.5px,#c8c4b8 8.5px 12.5px,transparent 12.5px 17px,#32353b 17px 21px);}`,
        `${s} .igs-fx-title-sub{color:#525866;letter-spacing:.18em;}`,
    ],
    [DIALOG_SKIN_WARM_PICTUREBOOK]: (s) => [`${s} .igs-fx-title-sub{${PILL('#4f9a92', '#f4efe9')}}`],
    [DIALOG_SKIN_PLANT_COFFEE]: (s) => [`${s} .igs-fx-title-sub{${PILL('#85af4d', '#fff')}}`],
    [DIALOG_SKIN_BREAD_DIARY]: (s) => [
        `${s}{${CARD}padding:20px 48px 18px;border:0;border-radius:24px;background:${BD_PAPER_GRID};color:${BD_INK_DEEP};text-shadow:none;box-shadow:0 0 0 4px rgba(255,248,234,.82),0 16px 34px rgba(74,30,10,.26);}`,
        `${s}::before{display:block;content:"";position:absolute;inset:7px;border:1.6px dashed rgba(126,68,34,.32);border-radius:17px;pointer-events:none;}`,
        `${s}::after{display:block;content:"";position:absolute;inset:-4px;border:26px solid transparent;border-image:${BD_FRAME_SOLID} 28 / 26px round;pointer-events:none;}`,
        `${s} .igs-fx-title-main::before,${s} .igs-fx-title-main::after{${mark(14, BD_CRUST, BD_BREAD_MASK)}}`,
        `${s} .igs-fx-title-sub{${PILL(BD_JAM, '#fff5e1')}}`,
    ],
    [DIALOG_SKIN_CUTE_PINK]: (s) => [`${s} .igs-fx-title-sub{${PILL('linear-gradient(108deg,#f27ea6,#e76794)', '#fff')}}`],
    // 可盐可甜：卡底星纹铺满（取战斗主题的 card），副标题是一枚白玻璃小胶囊、雾蓝字；不另加角饰。
    [DIALOG_SKIN_YUME_KAWAII]: (s) => [
        `${s} .igs-fx-title-sub{${PILL(YK_GLASS_HI, YK_ICE_DEEP)}box-shadow:0 0 0 1px rgba(255,255,255,.95);}`,
    ],
    // 黑白漫画：锐墨分格扉页卡，地点紧凑斜体、时间收在利落墨黑小签里。
    [DIALOG_SKIN_BLACK_WHITE_MANGA]: (s) => [
        `${s} .igs-fx-title-main{font-weight:700;letter-spacing:.14em;text-shadow:none;}`,
        `${s} .igs-fx-title-sub{margin-top:4px;padding:1px 10px;background:#141518;color:#fcfaf6;text-shadow:none;opacity:1;}`,
    ],
    [DIALOG_SKIN_RETRO_JAPANESE]: (s) => [`${s} .igs-fx-title-sub{color:#9a332c;}`],
    [DIALOG_SKIN_ADVENTURE_JOURNEY]: (s) => [`${s} .igs-fx-title-sub{color:#a07a42;}`],
    // 全息投影：地点两侧各一枚折角准星，时间像屏幕读数一样拉开字距。
    [DIALOG_SKIN_SCIFI_HOLO]: (s) => [
        `${s} .igs-fx-title-main::before,${s} .igs-fx-title-main::after{${mark(11, SCIFI_HOLO, SCIFI_RETICLE_MASK)}filter:drop-shadow(0 0 3px ${scifiHolo('.8')});}`,
        `${s} .igs-fx-title-sub{color:${scifiHolo('.9')};letter-spacing:.3em;}`,
    ],
    // 废土锈铁：锈铁卡底边一条黄黑警示条，时间像喷漆字一样拉开字距。
    [DIALOG_SKIN_WASTELAND_RUST]: (s) => [
        `${s}::after{display:block;content:"";position:absolute;left:0;right:0;top:auto;bottom:0;width:auto;height:5px;margin:0;transform:none;opacity:.9;background:${wastelandStripes(6)};}`,
        `${s} .igs-fx-title-sub{margin-top:6px;color:${WASTELAND_HAZARD};letter-spacing:.3em;text-indent:.3em;text-shadow:0 0 5px rgba(227,174,47,.3),0 2px 0 rgba(0,0,0,.6);opacity:1;}`,
    ],
});

function titleThemeRules(skin, theme) {
    const s = `#igs-overlay[data-igs-dialog-skin="${skin}"] .igs-fx-title-card:not(.is-ancient)`;
    const v = theme.vars || {};
    const ink = v.ink || '#fff';
    const halo = v['title-halo'] || v.halo || 'none';
    const rules = [`${s}{${theme.font ? `font-family:${theme.font};` : ''}color:${ink};text-shadow:${halo};}`];
    if (theme.card) {
        rules.push(`${s}{${CARD}${theme.card}}`, `${s}::before,${s}::after{display:none;}`);
    } else {
        // 纱底：字底下一条两端化开的通栏，上下细线换成主题线色。
        const veil = v.veil || 'rgba(0,0,0,.6)';
        rules.push(`${s}{padding:18px 0 16px;background:linear-gradient(90deg,transparent,${veil} 22%,${veil} 78%,transparent);}`);
        if (v.rule && v.rule !== 'transparent') rules.push(`${s}::before,${s}::after{background:linear-gradient(90deg,transparent,${v.rule},transparent);}`);
    }
    rules.push(`${s} .igs-fx-title-sub{opacity:.92;}`);
    if (TITLE_EXTRAS[skin]) rules.push(...TITLE_EXTRAS[skin](s));
    return rules.join('\n');
}

export function getDialogThemeTitleCardStyleText(skin) {
    const theme = getBattleTheme(skin);
    return theme ? titleThemeRules(skin, theme) : '';
}
