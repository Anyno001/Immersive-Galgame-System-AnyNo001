import { buildDialogFrameCss, scalePx, stroke } from './dialog-skin-frame.js';

export const DIALOG_SKIN_DAY_MINIMAL = 'day-minimal';
export const DIALOG_SKIN_WARM_PICTUREBOOK = 'warm-picturebook';
export const DIALOG_SKIN_ELEGANT_EUROPEAN = 'elegant-european';
export const DIALOG_SKIN_MAGIC_ACADEMY = 'magic-academy';

export const CSS_DIALOG_SKINS = Object.freeze([
    DIALOG_SKIN_DAY_MINIMAL,
    DIALOG_SKIN_WARM_PICTUREBOOK,
    DIALOG_SKIN_ELEGANT_EUROPEAN,
    DIALOG_SKIN_MAGIC_ACADEMY,
]);

function scope(skin) {
    return `#igs-overlay .igs-dialog[data-igs-dialog-skin="${skin}"]`;
}

const NO_CHROME = 'border:0;border-radius:0;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;';
const NAME_TEXT = 'width:max-content;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// 日间简约：回归原版三色 ××× 几何记号 + 干净建筑冷炭灰渐隐顶条（去脏橄榄灰、去毛玻璃、零左缘竖条），
// 辅以瑞士国际主义微标尺与右下角极简几何画框饰纹，昼夜自动联动。
const DAY_OVERLAY = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_DAY_MINIMAL}"]`;
const DAY_SCOPE = scope(DIALOG_SKIN_DAY_MINIMAL);
const DAY_NIGHT_TIMES = ['night', 'midnight', 'late-night'];
const DAY_NIGHT_OVERLAY = DAY_NIGHT_TIMES.map((t) => `${DAY_OVERLAY}[data-igs-scene-time="${t}"]`).join(',');
const DAY_NIGHT_DIALOG = (suffix = '') => DAY_NIGHT_TIMES.map((t) => `#igs-overlay[data-igs-scene-time="${t}"] .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_DAY_MINIMAL}"]${suffix}`).join(',');
const DAY_BAR_H = 34;
const DAY_CORAL = '#df755d';
const DAY_CREAM = '#ebe4d2';
const DAY_SAGE = '#9cb58e';
const DAY_XXX_SVG = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="38" height="12" viewBox="0 0 38 12" fill="none" stroke-width="1.65" stroke-linecap="square">'
    + `<path d="M2 2.5L9 9.5M9 2.5L2 9.5" stroke="${DAY_CORAL}"/>`
    + `<path d="M15.5 2.5L22.5 9.5M22.5 2.5L15.5 9.5" stroke="${DAY_CREAM}"/>`
    + `<path d="M29 2.5L36 9.5M36 2.5L29 9.5" stroke="${DAY_SAGE}"/>`
    + '</svg>',
);
// 右下角极简瑞士建筑微饰（细角标 + 微网格点阵 + 水平三色短色块，静静收住通栏右侧留白）
const dayCornerArt = (lineColor, dotColor) => svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="88" height="44" viewBox="0 0 88 44" fill="none">'
    + `<path d="M84 14V38H52" stroke="${lineColor}" stroke-width="1"/>`
    + `<path d="M77 24H83M80 21V27" stroke="${DAY_CORAL}" stroke-width="1.1"/>`
    + `<circle cx="64" cy="30" r="1" fill="${dotColor}"/><circle cx="70" cy="30" r="1" fill="${dotColor}"/>`
    + `<circle cx="64" cy="24" r="1" fill="${dotColor}"/><circle cx="70" cy="24" r="1" fill="${dotColor}"/>`
    + `<rect x="20" y="36.5" width="12" height="2" fill="${DAY_CORAL}" fill-opacity=".85"/>`
    + `<rect x="34" y="36.5" width="8" height="2" fill="${DAY_CREAM}" fill-opacity=".95"/>`
    + `<rect x="44" y="36.5" width="6" height="2" fill="${DAY_SAGE}" fill-opacity=".88"/>`
    + '</svg>',
);
const DAY_CORNER_LIGHT = dayCornerArt('rgba(34,37,44,.22)', 'rgba(34,37,44,.24)');
const DAY_CORNER_DARK = dayCornerArt('rgba(236,240,248,.22)', 'rgba(236,240,248,.26)');
const DAY_TRIO_BAR = `linear-gradient(90deg,${DAY_CORAL} 0 18px,transparent 18px 22px,${DAY_CREAM} 22px 34px,transparent 34px 38px,${DAY_SAGE} 38px 50px)`;
const dayMinimal = [
    `${DAY_OVERLAY}{--dm-head:linear-gradient(90deg,rgba(31,34,41,.92) 0%,rgba(42,46,55,.84) 26%,rgba(54,59,70,.42) 46%,rgba(54,59,70,0) 68%);--dm-bg:rgba(251,252,253,.88);--dm-bg-bot:rgba(246,248,250,.92);--dm-ink:#1f2228;--dm-ink-soft:rgba(31,34,40,.62);--dm-ink-muted:rgba(31,34,40,.34);--dm-rule:rgba(31,34,40,.15);--dm-rule-soft:rgba(31,34,40,.08);--dm-corner:${DAY_CORNER_LIGHT};--dm-bar-hover:rgba(31,34,40,.06);--dm-opt-bg:rgba(251,252,253,.90);--dm-opt-hover:#252830;--dm-hud-bg:rgba(251,252,253,.90);--dm-card-bg:rgba(251,252,253,.94);--dm-accent-hover:#f7f5f0;}`,
    `${DAY_NIGHT_OVERLAY}{--dm-head:linear-gradient(90deg,rgba(48,53,64,.94) 0%,rgba(40,45,55,.82) 30%,rgba(34,38,48,.30) 52%,rgba(34,38,48,0) 72%);--dm-bg:rgba(19,21,26,.89);--dm-bg-bot:rgba(15,17,22,.93);--dm-ink:#eef0f4;--dm-ink-soft:rgba(238,240,244,.68);--dm-ink-muted:rgba(238,240,244,.38);--dm-rule:rgba(238,240,244,.16);--dm-rule-soft:rgba(238,240,244,.08);--dm-corner:${DAY_CORNER_DARK};--dm-bar-hover:rgba(238,240,244,.09);--dm-opt-bg:rgba(23,26,32,.90);--dm-opt-hover:#df755d;--dm-hud-bg:rgba(21,24,30,.90);--dm-card-bg:rgba(23,26,32,.94);--dm-accent-hover:#ffffff;}`,
    buildDialogFrameCss(DIALOG_SKIN_DAY_MINIMAL, {
        height: 176,
        text: { top: 48, speakerTop: 52, right: 64, bottom: 18, left: 68 },
        rise: 0,
        flush: true,
        frameCss: `background-color:transparent;background-image:var(--dm-head),${DAY_TRIO_BAR},repeating-linear-gradient(90deg,var(--dm-rule-soft,rgba(31,34,40,.08)) 0 1px,transparent 1px 44px),linear-gradient(90deg,var(--dm-rule,rgba(31,34,40,.15)),var(--dm-rule,rgba(31,34,40,.15))),linear-gradient(180deg,var(--dm-bg,rgba(251,252,253,.88)),var(--dm-bg-bot,rgba(246,248,250,.92)));background-position:left top,right 26px top ${DAY_BAR_H - 1}px,left 68px top ${DAY_BAR_H}px,left top ${DAY_BAR_H}px,left ${DAY_BAR_H}px;background-size:100% ${DAY_BAR_H}px,50px 2px,calc(100% - 140px) 4px,100% 1px,100% calc(100% - ${DAY_BAR_H}px);background-repeat:no-repeat;${NO_CHROME}`,
        speakerCss: `left:70px;top:0;${NAME_TEXT}max-width:calc(62% - 70px);height:${DAY_BAR_H}px;line-height:${DAY_BAR_H}px;padding:0;background:none;border:0;color:#f7f5f0!important;font-size:16.5px;font-weight:500;letter-spacing:.14em;text-shadow:0 1px 2px rgba(0,0,0,.38);`,
        textCss: 'letter-spacing:.05em;line-height:1.82;text-shadow:none;',
    }),
    // 原版标志性三色 ××× 矢量记号（珊瑚朱红 / 暖象牙 / 鼠尾草灰绿），嵌在深炭顶条左端
    scalePx(`${DAY_SCOPE}::before{content:"";position:absolute;left:22px;top:11px;width:38px;height:12px;background:${DAY_XXX_SVG} center/contain no-repeat;pointer-events:none;z-index:2;}`),
    // 右下角瑞士建筑细角标 + 微点阵 + 水平三色小索引条（平衡右侧留白、强化画框感）
    scalePx(`${DAY_SCOPE}::after{content:"";position:absolute;right:18px;bottom:8px;width:88px;height:44px;background:var(--dm-corner) right bottom/contain no-repeat;pointer-events:none;z-index:0;}`),
    // 夜间/深夜：素白字与柔和珊瑚独白（同步保证 HUD 与物品卡在深炭底下的高对比可读性）
    `${DAY_NIGHT_DIALOG(' .igs-speaker')}{color:#f5f6f8!important;text-shadow:0 1px 2px rgba(0,0,0,.45);}`,
    `${DAY_NIGHT_DIALOG(' .igs-text')}{color:#eef0f4!important;text-shadow:none;}`,
    `${DAY_NIGHT_DIALOG(' .igs-text[data-igs-text-type="thought"]')}{color:#e88974!important;}`,
    `${DAY_NIGHT_DIALOG(' .igs-text[data-igs-text-type="narration"]')}{color:#b8beca!important;}`,
    `${DAY_NIGHT_TIMES.map((t) => `${DAY_OVERLAY}[data-igs-scene-time="${t}"] #igs-status-hud.igs-hud-bg-dialog :is(.igs-hud-metric-label,.igs-hud-metric-value,.igs-hud-overflow,.igs-hud-location-label,.igs-hud-location-icon,.igs-hud-entry-arrow,.igs-hud-entry-item,.igs-hud-bgm,.igs-hud-bgm-bars)`).join(',')}{color:#eef0f4;}`,
    `${DAY_NIGHT_TIMES.map((t) => `${DAY_OVERLAY}[data-igs-scene-time="${t}"] #igs-status-hud .igs-hud-emotion`).join(',')}{background:#eef0f4;color:#1b1e24;}`,
    `${DAY_NIGHT_TIMES.map((t) => `${DAY_OVERLAY}[data-igs-scene-time="${t}"] .igs-fx-item-card,${DAY_OVERLAY}[data-igs-scene-time="${t}"] .igs-fx-item-card :is(.igs-fx-item-name,.igs-fx-item-action)`).join(',')}{color:#eef0f4;}`,
    `${DAY_NIGHT_TIMES.map((t) => `${DAY_OVERLAY}[data-igs-scene-time="${t}"] .igs-fx-item-card .igs-fx-item-desc`).join(',')}{color:#b4bac6;}`,
    `${DAY_NIGHT_TIMES.map((t) => `${DAY_OVERLAY}[data-igs-scene-time="${t}"] .igs-fx-item-card .igs-fx-item-icon`).join(',')}{background:rgba(238,240,244,.08);box-shadow:inset 0 0 0 1px rgba(238,240,244,.16);color:#dce0e8;}`,
    // 工具栏仅做文字与悬停微调
    `${DAY_SCOPE} #igs-dialog-bar .igs-icon-btn{color:var(--dm-ink-soft,rgba(31,34,40,.62));}`,
    `${DAY_SCOPE} #igs-dialog-bar .igs-icon-btn:hover{color:${DAY_CORAL};background:var(--dm-bar-hover,rgba(31,34,40,.06));}`,
    `@media (max-width:640px){${scalePx(`${DAY_SCOPE},${DAY_SCOPE}[data-igs-has-speaker="1"]{padding-left:22px;padding-right:22px;}${DAY_SCOPE}{background-position:left top,right 16px top ${DAY_BAR_H - 1}px,left 22px top ${DAY_BAR_H}px,left top ${DAY_BAR_H}px,left ${DAY_BAR_H}px;background-size:100% ${DAY_BAR_H}px,42px 2px,calc(100% - 44px) 4px,100% 1px,100% calc(100% - ${DAY_BAR_H}px);}${DAY_SCOPE}::before{left:14px;width:32px;height:10px;top:12px;}${DAY_SCOPE} .igs-speaker{left:54px;max-width:calc(100% - 80px);}${DAY_SCOPE}::after{right:10px;bottom:6px;width:64px;height:32px;}`)}}`,
].join('\n');

// 温暖绘本：作者的异形姓名牌是「斜纹胶囊 + 断开的外描边」，用 CSS 重建，避免拉伸素材让斜纹变形。
// 外描边画在 ::after 上，靠 overflow:clip + overflow-clip-margin 露出牌外；不支持的浏览器只丢描边。
// 跟随 #igs-overlay[data-igs-scene-time] 演进四时段光影：清晨朝露纸 / 晴午暖纸 / 傍晚暖杏 / 深夜「睡前故事」暖炭咖配薄荷微光。
const WARM_INK = '#4f4a45';
const WARM_PAPER = '#f1ede9';
const WARM_OVERLAY = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_WARM_PICTUREBOOK}"]`;
const WARM_SCOPE = scope(DIALOG_SKIN_WARM_PICTUREBOOK);
const WARM_NIGHT_TIMES = ['night', 'late-night', 'midnight'];
const warmNightOverlay = (suffix = '') => WARM_NIGHT_TIMES.map((t) => `${WARM_OVERLAY}[data-igs-scene-time="${t}"]${suffix}`).join(',');
const warmNightDialog = (suffix = '') => WARM_NIGHT_TIMES.map((t) => `#igs-overlay[data-igs-scene-time="${t}"] .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_WARM_PICTUREBOOK}"]${suffix}`).join(',');
const WARM_MINT_DOTS = 'linear-gradient(var(--wp-mint,#a6dcd4) 0 0) 0 0/5px 5px,linear-gradient(var(--wp-mint,#a6dcd4) 0 0) 7px 0/5px 5px,linear-gradient(var(--wp-mint,#a6dcd4) 0 0) 0 7px/5px 5px,linear-gradient(var(--wp-mint,#a6dcd4) 0 0) 7px 7px/5px 5px';
const warmPicturebook = [
    `${WARM_OVERLAY}{--wp-paper:${WARM_PAPER};--wp-border:${WARM_INK};--wp-spine:#55514b;--wp-ink:${WARM_INK};--wp-shadow:rgba(79,74,69,.18);--wp-stripe-a:#5b5650;--wp-stripe-b:${WARM_INK};--wp-plate-ink:#f4efe9;--wp-mint:#a6dcd4;--wp-track:#e3ddd6;--wp-ph-a:#e7e1da;--wp-ph-b:#ded7cf;--wp-desc:#6c655e;}`,
    `${WARM_OVERLAY}[data-igs-scene-time="dawn"],${WARM_OVERLAY}[data-igs-scene-time="morning"]{--wp-paper:#f5f2ee;--wp-spine:#5a5650;--wp-mint:#98dcd4;}`,
    `${WARM_OVERLAY}[data-igs-scene-time="dusk"]{--wp-paper:#f4e7d8;--wp-spine:#635448;--wp-mint:#9ed4c6;--wp-shadow:rgba(92,70,50,.22);}`,
    `${warmNightOverlay()}{--wp-paper:#262321;--wp-border:#7d756c;--wp-spine:#171514;--wp-ink:#efe9e0;--wp-shadow:rgba(0,0,0,.48);--wp-stripe-a:#3c3733;--wp-stripe-b:#2f2b28;--wp-plate-ink:#f5efe6;--wp-mint:#9ee8dc;--wp-track:#36322e;--wp-ph-a:#332f2c;--wp-ph-b:#2b2724;--wp-desc:#bdb5aa;}`,
    buildDialogFrameCss(DIALOG_SKIN_WARM_PICTUREBOOK, {
        height: 176,
        text: { top: 28, speakerTop: 36, right: 44, bottom: 26, left: 44 },
        rise: 22,
        frameCss: `background:var(--wp-paper,${WARM_PAPER});border:2px solid var(--wp-border,${WARM_INK});border-radius:14px;box-shadow:inset 0 -12px 0 var(--wp-spine,#55514b),0 2px 0 var(--wp-shadow,rgba(79,74,69,.18));-webkit-backdrop-filter:none;backdrop-filter:none;`,
        speakerCss: `left:34px;top:-22px;${NAME_TEXT}overflow:clip;overflow-clip-margin:8px;min-width:210px;max-width:calc(100% - 68px);height:44px;line-height:44px;padding:0 42px 0 58px;background:repeating-linear-gradient(135deg,var(--wp-stripe-a,#5b5650) 0 5px,var(--wp-stripe-b,${WARM_INK}) 5px 10px);border:0;border-radius:22px;box-shadow:0 0 0 3px var(--wp-paper,${WARM_PAPER});font-size:17px;font-weight:500;letter-spacing:.16em;text-shadow:0 1px 0 #2f2b27,0 0 3px rgba(47,43,39,.6);`,
        textCss: 'letter-spacing:.05em;text-shadow:0 1px 0 rgba(255,255,255,.6);',
    }),
    scalePx(`${WARM_SCOPE} .igs-speaker::before{content:"";position:absolute;left:26px;top:50%;width:12px;height:12px;margin-top:-6px;background:${WARM_MINT_DOTS};background-repeat:no-repeat;}`),
    scalePx(`${WARM_SCOPE} .igs-speaker::after{content:"";position:absolute;inset:-6px;border:2px solid var(--wp-border,${WARM_INK});border-radius:999px;pointer-events:none;-webkit-mask:linear-gradient(#000 0 0) left top/36% 50% no-repeat,linear-gradient(#000 0 0) right bottom/40% 50% no-repeat,linear-gradient(#000 0 0) right top/30px 100% no-repeat;mask:linear-gradient(#000 0 0) left top/36% 50% no-repeat,linear-gradient(#000 0 0) right bottom/40% 50% no-repeat,linear-gradient(#000 0 0) right top/30px 100% no-repeat;}`),
    // 深夜「睡前故事」夜读版：暖炭咖底 + 象牙字 + 柔薄荷夜灯四格
    `${warmNightDialog(' .igs-speaker')}{color:#f5efe6!important;text-shadow:0 1px 2px rgba(0,0,0,.65);}`,
    `${warmNightDialog(' .igs-speaker::before')}{filter:drop-shadow(0 0 3px rgba(158,232,220,.55));}`,
    `${warmNightDialog(' .igs-text')}{color:#efe9e0!important;text-shadow:0 1px 2px rgba(0,0,0,.45);}`,
    `${warmNightDialog(' .igs-text[data-igs-text-type="thought"]')}{color:#9ee0d6!important;}`,
    `${warmNightDialog(' .igs-text[data-igs-text-type="narration"]')}{color:#c8bfb4!important;}`,
    `${warmNightDialog(' #igs-dialog-bar .igs-icon-btn')}{color:rgba(239,233,224,.72);}`,
    `${warmNightDialog(' #igs-dialog-bar .igs-icon-btn:hover')}{color:#9ee8dc;background:rgba(158,232,220,.12);}`,
    `${warmNightOverlay(' #igs-status-hud.igs-hud-bg-dialog :is(.igs-hud-metric-label,.igs-hud-metric-value,.igs-hud-overflow,.igs-hud-location-label,.igs-hud-location-icon,.igs-hud-entry-arrow,.igs-hud-entry-item,.igs-hud-bgm,.igs-hud-bgm-bars)')}{color:#efe9e0;}`,
    `${warmNightOverlay(' #igs-status-hud .igs-hud-avatar-empty')}{color:#efe9e0;}`,
    `${warmNightOverlay(' #igs-status-hud .igs-hud-avatar-empty svg circle')},${warmNightOverlay(' #igs-status-hud .igs-hud-avatar-empty svg path')}{fill:#262321;stroke:#efe9e0;}`,
    `${warmNightOverlay(' #igs-toast')}{color:#efe9e0;}`,
    `${warmNightOverlay(' .igs-fx-item-card')},${warmNightOverlay(' .igs-fx-item-card :is(.igs-fx-item-name,.igs-fx-item-action)')},${warmNightOverlay(' .igs-fx-item-showcase-plate')}{color:#efe9e0;}`,
    `${warmNightOverlay(' .igs-fx-item-card .igs-fx-item-desc')}{color:#bdb5aa;}`,
    `${warmNightOverlay(' .igs-fx-item-card .igs-fx-item-icon')}{color:#efe9e0;}`,
    `${warmNightOverlay(' .igs-or-win')}{--igs-or-bg:#262321;--igs-or-ink:#efe9e0;--igs-or-acc:#9ee0d6;--igs-or-raised:#332f2c;}`,
].join('\n');

// 纵向阅读器（log-reader）四时段联动（含深夜「睡前故事」暖炭咖夜读版）
const WARM_LOG_OV = `#igs-overlay[data-igs-log-skin="${DIALOG_SKIN_WARM_PICTUREBOOK}"]`;
const warmLogNight = (suffix = '') => WARM_NIGHT_TIMES.map((t) => `${WARM_LOG_OV}[data-igs-scene-time="${t}"]${suffix}`).join(',');
export const WARM_PICTUREBOOK_LOG_READER_STYLE = [
    `${WARM_LOG_OV}[data-igs-scene-time="dawn"],${WARM_LOG_OV}[data-igs-scene-time="morning"]{--igs-log-veil:248 244 236;--igs-log-line:#e2d8c6;--igs-log-plate:#efe7d8;}`,
    `${WARM_LOG_OV}[data-igs-scene-time="dusk"]{--igs-log-veil:244 231 216;--igs-log-line:#dec5a6;--igs-log-plate:#ecd7be;}`,
    `${warmLogNight()}{--igs-log-veil:38 35 33;--igs-log-ink:#efe9e0;--igs-log-narr:#c8bfb4;--igs-log-thought:#9ee0d6;--igs-log-sub:#9c9489;--igs-log-line:#4c4640;--igs-log-plate:#332f2c;}`,
    `${warmLogNight(' #igs-log .igs-log-chip')}{background:#38332f;color:#efe9e0;}`,
].join('\n');

// 优雅欧式：纯 CSS 歌剧院/沙龙深丝绒黑曜半透通栏（零毛玻璃、无位图、摒弃紫霓虹），
// 上下保留并升级对称菱形卷草纯矢量饰纹，改用温润珍珠象牙白 + 淡冷银金双轨细线。
const ELEGANT_SCOPE = scope(DIALOG_SKIN_ELEGANT_EUROPEAN);
const ELEGANT_TOP_LINE = 72;
const ELEGANT_BOTTOM_LINE = 170;
const ELEGANT_ORNAMENT = { width: 220, height: 18, topLine: 12, bottomLine: 6 };
const ELEGANT_LINE = 'rgba(216,205,184,.58)';
const ELEGANT_LINE_SOFT = 'rgba(243,239,230,.18)';
const ELEGANT_VELVET = 'linear-gradient(180deg,rgba(11,11,13,0) 0%,rgba(12,12,14,.56) 20%,rgba(13,13,16,.80) 40%,rgba(10,10,12,.90) 100%)';
const ELEGANT_SCROLL_HALF = [
    'M113.4 12H119C123 12 123.4 5 128 5C132 5 133.6 9.6 130.2 10.1C128.2 10.4 127.5 8.1 129.2 7.7',
    'M128 12H146',
    'M134 12Q137.5 7.4 142.4 8.6Q138.6 10.4 134 12Z',
    'M146 12C149.4 12 150 7.2 154 7.2C157 7.2 157.6 10.6 155.1 10.8C153.7 10.9 153.4 9.3 154.5 9.1',
    'M146 12H158C162 12 163 9.4 167 9.4S171 12 175 12C178 12 179 10.6 182 10.6S185 12 188 12',
].join('');
function elegantOrnament(flip) {
    const { width, height } = ELEGANT_ORNAMENT;
    const art = (dot) => `<path d="M110 2L116 9L110 16L104 9Z"/><path d="M110 6.2L112.4 9L110 11.8L107.6 9Z" ${dot}/><circle cx="110" cy=".9" r=".9" ${dot}/><circle cx="96" cy="12" r=".85" ${dot}/><circle cx="124" cy="12" r=".85" ${dot}/><path d="${ELEGANT_SCROLL_HALF}"/><path d="${ELEGANT_SCROLL_HALF}" transform="matrix(-1 0 0 1 220 0)"/>`;
    const turn = flip ? `matrix(1 0 0 -1 0 ${height + 0.5})` : 'translate(0 .5)';
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><g transform="${turn}" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#000" stroke-opacity=".55" stroke-width="1.6" transform="translate(0 .8)">${art('fill="#000" fill-opacity=".55" stroke="none"')}</g><g stroke="#f3efe6" stroke-opacity=".9">${art('fill="#dfd3bc" fill-opacity=".95" stroke="none"')}</g><path d="M0 12H32M188 12H220" stroke="#d8cdb8" stroke-opacity=".58" stroke-linecap="butt"/></g></svg>`);
}
function elegantLines(y, innerOffset) {
    const side = `calc(50% - ${ELEGANT_ORNAMENT.width / 2}px) 1px`;
    const inner = `calc(50% - ${ELEGANT_ORNAMENT.width / 2 + 10}px) 1px`;
    const innerY = y + innerOffset;
    return {
        image: `linear-gradient(90deg,rgba(216,205,184,0) 0px,${ELEGANT_LINE} 88px),linear-gradient(270deg,rgba(216,205,184,0) 0px,${ELEGANT_LINE} 88px),linear-gradient(90deg,rgba(243,239,230,0) 32px,${ELEGANT_LINE_SOFT} 128px),linear-gradient(270deg,rgba(243,239,230,0) 32px,${ELEGANT_LINE_SOFT} 128px)`,
        position: `left ${y}px,right ${y}px,left ${innerY}px,right ${innerY}px`,
        size: `${side},${side},${inner},${inner}`,
    };
}
const ELEGANT_TOP = elegantLines(ELEGANT_TOP_LINE, 3);
const ELEGANT_BOTTOM = elegantLines(ELEGANT_BOTTOM_LINE, -3);
const ELEGANT_ORNAMENT_SIZE = `${ELEGANT_ORNAMENT.width}px ${ELEGANT_ORNAMENT.height}px`;
const elegantEuropean = [
    buildDialogFrameCss(DIALOG_SKIN_ELEGANT_EUROPEAN, {
        height: 192,
        text: { top: 84, speakerTop: 84, right: 72, bottom: 28, left: 72 },
        rise: 0,
        flush: true,
        frameCss: `background-color:transparent;background-image:${elegantOrnament(false)},${elegantOrnament(true)},${ELEGANT_TOP.image},${ELEGANT_BOTTOM.image},${ELEGANT_VELVET};background-position:center ${ELEGANT_TOP_LINE - ELEGANT_ORNAMENT.topLine}px,center ${ELEGANT_BOTTOM_LINE - ELEGANT_ORNAMENT.bottomLine}px,${ELEGANT_TOP.position},${ELEGANT_BOTTOM.position},0 0;background-size:${ELEGANT_ORNAMENT_SIZE},${ELEGANT_ORNAMENT_SIZE},${ELEGANT_TOP.size},${ELEGANT_BOTTOM.size},100% 100%;background-repeat:no-repeat;${NO_CHROME}`,
        speakerCss: `left:64px;top:${ELEGANT_TOP_LINE - 38}px;${NAME_TEXT}max-width:calc(100% - 128px);height:32px;line-height:32px;padding:0;background:none;border:0;font-size:22px;font-weight:400;letter-spacing:.08em;text-shadow:${stroke('rgba(8,8,10,.55)')},0 1px 2px rgba(0,0,0,.85);`,
        textCss: `letter-spacing:.06em;line-height:1.84;text-shadow:${stroke('rgba(8,8,10,.45)')},0 1px 2px rgba(0,0,0,.82);`,
    }),
    `${ELEGANT_SCOPE} #igs-dialog-bar .igs-icon-btn{color:rgba(243,239,230,.72);}`,
    `${ELEGANT_SCOPE} #igs-dialog-bar .igs-icon-btn:hover{color:#f7f4ec;background:rgba(243,239,230,.1);}`,
    `@media (max-width:640px){${scalePx(`${ELEGANT_SCOPE},${ELEGANT_SCOPE}[data-igs-has-speaker="1"]{padding-left:28px;padding-right:28px;}${ELEGANT_SCOPE} .igs-speaker{left:28px;max-width:calc(100% - 56px);}`)}}`,
].join('\n');

// 魔法星夜（id 仍为 magic-academy，已选用户直接换新）：不用实心框，靠透明与星光营造神秘感。
// 通栏薄纱自上而下由全透明渐入暮色，没有硬边；一道银线两端渐隐，正中月牙星徽；
// 线上方留白里放一小组淡星座，四芒星缓慢闪烁（只动透明度，舞台暂停或减少动态时静止）。
// 学院配色只染细线、星徽与薄纱底色（--igs-ma-*，reader-dom-render 写在 #igs-overlay 上），选项与状态栏共用。
export const MAGIC_HOUSES = Object.freeze([
    Object.freeze({ id: 'starlight', label: '星银', metal: '#cfd5f2', hi: '#f3f1ff', veil: '#1b1a44' }),
    Object.freeze({ id: 'scarlet', label: '红金', metal: '#e2c48e', hi: '#ffe4b4', veil: '#36172f' }),
    Object.freeze({ id: 'emerald', label: '绿银', metal: '#c7d6d8', hi: '#ecfaf6', veil: '#0f2b2c' }),
    Object.freeze({ id: 'sapphire', label: '蓝铜', metal: '#d7a87c', hi: '#f6cfa6', veil: '#141d47' }),
    Object.freeze({ id: 'amber', label: '黄黑', metal: '#e6c763', hi: '#fde6a0', veil: '#1f1b15' }),
    // 墨夜：底色近黑、不带蓝紫，装饰默认香槟金，可在设置里改色（readerSettings.magicAccent）。
    Object.freeze({ id: 'obsidian', label: '墨夜', metal: '#d4b98a', hi: '#f3e6c8', veil: '#08080b', custom: true }),
]);
export const MAGIC_ACCENT_DEFAULT = '#d4b98a';
export function normalizeMagicAccent(value) {
    return /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : MAGIC_ACCENT_DEFAULT;
}
// 高光取装饰色与白色各半，用十六进制写死，@property 补间不必解析 color-mix。
const lighten = (hex) => `#${[1, 3, 5].map((i) => Math.round((parseInt(hex.slice(i, i + 2), 16) + 255) / 2).toString(16).padStart(2, '0')).join('')}`;
export const MAGIC_HOUSE_DEFAULT = 'starlight';
export function normalizeMagicHouse(value) {
    return MAGIC_HOUSES.some((house) => house.id === value) ? value : MAGIC_HOUSE_DEFAULT;
}
// 非魔法世界观的魔法星夜只当星空框用：配色只有星银、墨夜两种，存着学院色的回落到星银。
export const MAGIC_PLAIN_HOUSES = Object.freeze(['starlight', 'obsidian']);
export function magicHouseChoices(worldview) {
    return worldview === 'magic' ? MAGIC_HOUSES : MAGIC_HOUSES.filter((house) => MAGIC_PLAIN_HOUSES.includes(house.id));
}
export function magicHouseFor(value, worldview) {
    const id = normalizeMagicHouse(value);
    return worldview === 'magic' || MAGIC_PLAIN_HOUSES.includes(id) ? id : MAGIC_HOUSE_DEFAULT;
}
export function magicHouseVars(value, accent) {
    const house = MAGIC_HOUSES.find((item) => item.id === normalizeMagicHouse(value));
    if (house.custom && accent) {
        const metal = normalizeMagicAccent(accent);
        return { '--igs-ma-metal': metal, '--igs-ma-hi': lighten(metal), '--igs-ma-veil': house.veil };
    }
    return { '--igs-ma-metal': house.metal, '--igs-ma-hi': house.hi, '--igs-ma-veil': house.veil };
}
export const MAGIC_METAL = 'var(--igs-ma-metal,#cfd5f2)';
export const MAGIC_METAL_HI = 'var(--igs-ma-hi,#f3f1ff)';
export const MAGIC_VEIL = 'var(--igs-ma-veil,#1b1a44)';
export const magicTint = (color, percent) => `color-mix(in srgb,${color} ${percent}%,transparent)`;
export const magicVeil = (percent) => magicTint(MAGIC_VEIL, percent);
// 四芒星笔形（24×24），选项、状态栏等处复用。
export const MAGIC_SPARKLE_PATH = 'M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0Z';
export const MAGIC_SPARKLE_MASK = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${MAGIC_SPARKLE_PATH}"/></svg>`);
const sparkle = (x, y, size, opacity) => `<path d="${MAGIC_SPARKLE_PATH}" transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})" fill="#fff" fill-opacity="${opacity}"/>`;
const MAGIC_LINE_Y = 46;
const MAGIC_EMBLEM = { width: 64, height: 26 };
// 星徽作遮罩、填学院高光色：月牙开口朝右托住正中的四芒星，右侧两点小星。
const MAGIC_EMBLEM_MASK = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="26" viewBox="0 0 64 26"><mask id="m"><rect width="64" height="26" fill="#fff"/><circle cx="21.4" cy="11.6" r="6.4" fill="#000"/></mask><circle cx="18" cy="13" r="7.2" fill="#fff" mask="url(#m)"/>${sparkle(32, 13, 16, 1)}<circle cx="43.5" cy="8.5" r="1.1" fill="#fff"/><circle cx="46.5" cy="16" r=".75" fill="#fff" fill-opacity=".8"/></svg>`);
// 星座：六颗星以极淡的线相连，放在银线上方右侧的留白里。
const MAGIC_CONSTELLATION = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="132" height="36" viewBox="0 0 132 36"><path d="M4 26L30 14L58 20L86 6L124 16M58 20L66 32" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".7"/>${[[4, 26, 1.2], [30, 14, 1.6], [58, 20, 1.3], [86, 6, 1.8], [124, 16, 1.2], [66, 32, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".75"/>`).join('')}</svg>`);
// 闪烁层：几颗四芒星散在留白与两侧边缘，避开正文。
const MAGIC_TWINKLE = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="184" viewBox="0 0 1000 184" preserveAspectRatio="none">${sparkle(150, 22, 11, 0.9)}${sparkle(352, 30, 7, 0.7)}${sparkle(612, 18, 8, 0.75)}${sparkle(28, 122, 8, 0.6)}${sparkle(974, 98, 9, 0.65)}${sparkle(950, 166, 6, 0.5)}</svg>`);
// 星尘：百分比坐标随框宽铺开，一张 SVG 一层背景，免得多层渐变与 size/position 列表错位。
const MAGIC_DUST = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">${[[6, 12, 1], [17, 34, 1.3], [24, 8, 0.8], [33, 40, 1], [46, 14, 1.1], [55, 32, 0.8], [68, 10, 1], [77, 38, 1.2], [93, 22, 0.9], [3, 72, 0.9], [97, 60, 1], [12, 92, 0.8], [88, 86, 0.9], [40, 94, 0.7], [64, 90, 0.8]]
    .map(([x, y, r], i) => `<circle cx="${x}%" cy="${y}%" r="${r}" fill="#f0f0ff" fill-opacity="${i % 3 ? 0.5 : 0.85}"/>`).join('')}</svg>`);
// 薄纱下段偏黑：学院底色先压向近黑再做透明度，只留一层色调，正文底更沉。
const magicVeilDark = (percent, keep) => magicTint(`color-mix(in srgb,${MAGIC_VEIL} ${keep}%,#04040a)`, percent);
const magicHalfLine = (dir) => `linear-gradient(${dir},transparent 3%,${magicTint(MAGIC_METAL, 70)} 34%)`;
const MAGIC_SIDE = `calc(50% - ${MAGIC_EMBLEM.width / 2 + 6}px) 1px`;
const magicAcademy = [
    buildDialogFrameCss(DIALOG_SKIN_MAGIC_ACADEMY, {
        height: 184,
        text: { top: 58, speakerTop: 60, right: 72, bottom: 20, left: 72 },
        rise: 0,
        flush: true,
        frameCss: `background-color:transparent;background-image:${magicHalfLine('90deg')},${magicHalfLine('270deg')},${MAGIC_CONSTELLATION},${MAGIC_DUST},radial-gradient(ellipse 28% 70px at 50% ${MAGIC_LINE_Y}px,${magicTint(MAGIC_METAL, 16)},transparent),linear-gradient(180deg,transparent 0,${magicVeil(28)} ${MAGIC_LINE_Y}px,${magicVeilDark(72, 45)} 43%,${magicVeilDark(84, 30)});background-position:left ${MAGIC_LINE_Y}px,right ${MAGIC_LINE_Y}px,right 56px top 4px,0 0,0 0,0 0;background-size:${MAGIC_SIDE},${MAGIC_SIDE},132px 36px,100% 100%,100% 100%,100% 100%;background-repeat:no-repeat;${NO_CHROME}`,
        speakerCss: `left:56px;top:${MAGIC_LINE_Y - 38}px;${NAME_TEXT}max-width:calc(100% - 112px);height:34px;line-height:34px;padding:0 0 0 24px;background:none;border:0;font-size:21px;font-weight:400;letter-spacing:.1em;text-shadow:${stroke('rgba(8,8,30,.45)')},0 0 12px ${magicTint(MAGIC_METAL_HI, 55)};`,
        textCss: `letter-spacing:.06em;text-shadow:${stroke('rgba(8,8,30,.4)')},0 1px 2px rgba(6,6,24,.85);`,
    }),
    scalePx(`${scope(DIALOG_SKIN_MAGIC_ACADEMY)} .igs-speaker::before{content:"";position:absolute;left:2px;top:50%;width:13px;height:13px;margin-top:-7px;background:${MAGIC_METAL_HI};-webkit-mask:${MAGIC_SPARKLE_MASK} center/contain no-repeat;mask:${MAGIC_SPARKLE_MASK} center/contain no-repeat;filter:drop-shadow(0 0 3px ${magicTint(MAGIC_METAL_HI, 80)});}`),
    scalePx(`${scope(DIALOG_SKIN_MAGIC_ACADEMY)}::after{content:"";position:absolute;left:50%;top:${MAGIC_LINE_Y - MAGIC_EMBLEM.height / 2}px;width:${MAGIC_EMBLEM.width}px;height:${MAGIC_EMBLEM.height}px;transform:translateX(-50%);background:${MAGIC_METAL_HI};-webkit-mask:${MAGIC_EMBLEM_MASK} center/100% 100% no-repeat;mask:${MAGIC_EMBLEM_MASK} center/100% 100% no-repeat;filter:drop-shadow(0 0 4px ${magicTint(MAGIC_METAL_HI, 75)});pointer-events:none;}`),
    `${scope(DIALOG_SKIN_MAGIC_ACADEMY)}::before{content:"";position:absolute;inset:0;background:${MAGIC_TWINKLE} 0 0/100% 100% no-repeat;pointer-events:none;opacity:.5;animation:igs-ma-twinkle 4.8s ease-in-out infinite alternate;will-change:opacity;}`,
    '@keyframes igs-ma-twinkle{0%{opacity:.25}55%{opacity:.9}100%{opacity:.5}}',
    // 学院色按说话角色切换：注册为颜色属性才能补间，换人时薄纱与细线 0.6s 渐变；不支持 @property 的浏览器直接切换。
    // 同一条 transition 带上 overlay 淡出的 opacity，免得覆盖 .igs-fading。
    ...[['metal', '#cfd5f2'], ['hi', '#f3f1ff'], ['veil', '#1b1a44']].map(([name, initial]) => `@property --igs-ma-${name}{syntax:"<color>";inherits:true;initial-value:${initial};}`),
    `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_MAGIC_ACADEMY}"]{transition:opacity .25s,--igs-ma-metal .6s ease,--igs-ma-hi .6s ease,--igs-ma-veil .6s ease;}`,
    `#igs-overlay[data-igs-paused] .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_MAGIC_ACADEMY}"]::before{animation-play-state:paused;}`,
    `@media (prefers-reduced-motion: reduce){${scope(DIALOG_SKIN_MAGIC_ACADEMY)}::before{animation:none;opacity:.6;}}`,
    // 窄屏左右留白减半，正文多出一两个字宽；姓名随之左移。
    `@media (max-width:640px){${scalePx(`${scope(DIALOG_SKIN_MAGIC_ACADEMY)},${scope(DIALOG_SKIN_MAGIC_ACADEMY)}[data-igs-has-speaker="1"]{padding-left:36px;padding-right:36px;}${scope(DIALOG_SKIN_MAGIC_ACADEMY)} .igs-speaker{left:24px;max-width:calc(100% - 48px);}`)}}`,
].join('\n');

export const CSS_DIALOG_STYLE_BY_SKIN = Object.freeze({
    [DIALOG_SKIN_DAY_MINIMAL]: dayMinimal,
    [DIALOG_SKIN_WARM_PICTUREBOOK]: warmPicturebook,
    [DIALOG_SKIN_ELEGANT_EUROPEAN]: elegantEuropean,
    [DIALOG_SKIN_MAGIC_ACADEMY]: magicAcademy,
});

export const CSS_DIALOG_STYLE_TEXT = Object.values(CSS_DIALOG_STYLE_BY_SKIN).join('\n');
