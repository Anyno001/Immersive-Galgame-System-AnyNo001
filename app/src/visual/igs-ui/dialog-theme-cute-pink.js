import { buildDialogFrameCss, scalePx } from './dialog-skin-frame.js';

export const DIALOG_SKIN_CUTE_PINK = 'cute-pink';

// 超可爱粉（清透扁平「画框式」奶霜底 × 去拟物几何丝带姓名签 × 草莓格纹薄荷对勾选项 × 零毛玻璃零粗描边）：
// 1. 彻底废除旧版厚重暗色卡通描边（#5e5356）、硬质 3D 块影与穿孔塑料吊牌拟物感，零 backdrop-filter 模糊。
// 2. 对话框为轻盈平直的「辅助画框」：半透奶霜底 + 6px 极细粉线内框 + 四角圆弧折线（右下角点缀一抹薄荷青）+
//    右下三条淡粉/薄荷斜光；为立绘与背景留足呼吸感，自适应压矮与 375px 窄屏均不变形。
// 3. 选项为漂浮柔和投影胶囊条：奶霜粉默认 → 草莓柔格纹 + 雪白薄荷底薄荷青对勾（#2fb3a2）+ 右端三条斜光悬停 →
//    薄荷苏打青按下态。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const CP_INK = '#543544';
const CP_INK_SUB = '#7b5668';
const CP_INK_MUTED = '#a67f92';
const CP_PINK = '#f27da4';
const CP_PINK_DEEP = '#e56490';
const CP_MINT = '#46b5a6';
const CP_MINT_DEEP = '#2f998b';

const HEART_PATH = 'M12 20.4c-.4 0-.8-.15-1.1-.43C6.1 15.6 3 12.6 3 8.9 3 6.1 5.15 4 7.85 4c1.6 0 3.12.78 4.15 2.02C13.03 4.78 14.55 4 16.15 4 18.85 4 21 6.1 21 8.9c0 3.7-3.1 6.7-7.9 11.07-.3.28-.7.43-1.1.43z';
const CP_HEART_MASK = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${HEART_PATH}" fill="#000"/></svg>`);
const CP_HEART_PINK = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${HEART_PATH}" fill="${CP_PINK}"/></svg>`);

// 选项左端圆徽内的精巧矢量对勾（默认草莓粉 / 悬停薄荷青 #2fb3a2 / 按下亮草莓粉）
const checkSvg = (color, width = 2.8) => svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none"><path d="M4.8 10.4l3.5 3.5 7-7.4" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
);
const CHECK_DEFAULT = checkSvg('#ee7ca4', 2.8);
const CHECK_MINT = checkSvg('#2fb3a2', 3);
const CHECK_ACTIVE = checkSvg('#f0749f', 3);

// 画框四角圆弧折线角标（与 6px 内衬细线 border-radius:11px 严丝合缝，右下角以薄荷青收尾呼应）
const cornerSvg = (d, color, opacity) => svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="${d}" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.5" stroke-linecap="round"/></svg>`,
);
const CORNER_TL = cornerSvg('M.75 15V11A10.25 10.25 0 0 1 11 .75H15', '#f286ac', '.72');
const CORNER_TR = cornerSvg('M1 .75H5A10.25 10.25 0 0 1 15.25 11V15', '#f286ac', '.72');
const CORNER_BL = cornerSvg('M.75 1V5A10.25 10.25 0 0 0 11 15.25H15', '#f286ac', '.72');
const CORNER_BR = cornerSvg('M15.25 1V5A10.25 10.25 0 0 1 5 15.25H1', '#56c4b6', '.78');

// 通用三条斜向轻光（用于对话框右下角与选项/姓名签呼应）
const DIALOG_SLASHES = 'linear-gradient(125deg,transparent 34%,rgba(246,178,204,.16) 34% 42%,transparent 42% 50%,rgba(246,178,204,.13) 50% 58%,transparent 58% 66%,rgba(135,221,209,.14) 66% 76%,transparent 76%)';
const TAG_SLASHES = 'linear-gradient(122deg,transparent 16%,rgba(255,255,255,.24) 16% 26%,transparent 26% 36%,rgba(255,255,255,.20) 36% 46%,transparent 46% 56%,rgba(255,255,255,.16) 56% 72%,transparent 72%)';
const CHOICE_SLASHES = 'linear-gradient(125deg,transparent 16%,rgba(255,255,255,.24) 16% 26%,transparent 26% 35%,rgba(255,255,255,.24) 35% 45%,transparent 45% 54%,rgba(255,255,255,.22) 54% 82%,transparent 82%)';

// 时段清透奶霜底微调：白天保持 0.86 轻盈清透，夜间微抬至 0.90 保证深莓墨色在暗场景上依然锐利清朗。
const TIME_DAY = '--cp-bg:rgba(255,250,252,.86);--cp-hud-bg:rgba(255,250,252,.88);--cp-choice-bg:rgba(255,250,252,.88);--cp-border:rgba(242,166,194,.58);--cp-hairline:rgba(244,176,202,.36);--cp-shadow:0 10px 26px rgba(108,46,74,.13),0 2px 6px rgba(108,46,74,.06);--cp-choice-shadow:0 10px 24px rgba(108,42,74,.16),0 3px 8px rgba(108,42,74,.08);';
const TIME_MORNING = '--cp-bg:rgba(255,251,253,.86);--cp-hud-bg:rgba(255,251,253,.88);--cp-choice-bg:rgba(255,251,253,.88);--cp-border:rgba(242,166,194,.54);--cp-hairline:rgba(244,176,202,.34);--cp-shadow:0 10px 24px rgba(108,46,74,.11),0 2px 6px rgba(108,46,74,.05);--cp-choice-shadow:0 10px 24px rgba(108,42,74,.14),0 3px 8px rgba(108,42,74,.07);';
const TIME_DUSK = '--cp-bg:rgba(255,248,251,.87);--cp-hud-bg:rgba(255,248,251,.89);--cp-choice-bg:rgba(255,248,251,.89);--cp-border:rgba(242,162,190,.60);--cp-hairline:rgba(242,170,196,.38);--cp-shadow:0 10px 26px rgba(112,46,72,.15),0 2px 6px rgba(112,46,72,.07);--cp-choice-shadow:0 10px 24px rgba(112,44,72,.18),0 3px 8px rgba(112,44,72,.09);';
const TIME_NIGHT = '--cp-bg:rgba(255,249,252,.90);--cp-hud-bg:rgba(255,249,252,.91);--cp-choice-bg:rgba(255,249,252,.92);--cp-border:rgba(246,178,204,.64);--cp-hairline:rgba(244,176,202,.42);--cp-shadow:0 14px 32px rgba(12,6,20,.38),0 2px 8px rgba(12,6,20,.18);--cp-choice-shadow:0 12px 28px rgba(12,5,20,.34),0 3px 10px rgba(12,5,20,.18);';

const overlayScope = `#igs-overlay[data-igs-dialog-skin="${DIALOG_SKIN_CUTE_PINK}"]`;
const scope = `#igs-overlay .igs-dialog[data-igs-dialog-skin="${DIALOG_SKIN_CUTE_PINK}"]`;

const TIME_VAR_RULES = [
    `${overlayScope}{${TIME_DAY}}`,
    `${overlayScope}[data-igs-scene-time="dawn"],${overlayScope}[data-igs-scene-time="morning"]{${TIME_MORNING}}`,
    `${overlayScope}[data-igs-scene-time="day"],${overlayScope}[data-igs-scene-time="afternoon"]{${TIME_DAY}}`,
    `${overlayScope}[data-igs-scene-time="dusk"]{${TIME_DUSK}}`,
    `${overlayScope}[data-igs-scene-time="night"],${overlayScope}[data-igs-scene-time="midnight"],${overlayScope}[data-igs-scene-time="late-night"]{${TIME_NIGHT}}`,
];

export const CUTE_PINK_DIALOG_STYLE = [
    ...TIME_VAR_RULES,
    buildDialogFrameCss(DIALOG_SKIN_CUTE_PINK, {
        height: 176,
        text: { top: 26, speakerTop: 32, right: 44, bottom: 12, left: 44 },
        rise: 16,
        frameCss: `background-color:var(--cp-bg,rgba(255,250,252,.86));background-image:${DIALOG_SLASHES};background-position:right 0 bottom 0;background-size:96px 46px;background-repeat:no-repeat;border:1px solid var(--cp-border,rgba(242,166,194,.58));border-radius:16px;box-shadow:var(--cp-shadow,0 10px 26px rgba(108,46,74,.13),0 2px 6px rgba(108,46,74,.06));-webkit-backdrop-filter:none;backdrop-filter:none;isolation:isolate;`,
        speakerCss: `left:26px;top:-16px;width:max-content;max-width:calc(100% - 52px);height:32px;line-height:30px;margin:0;padding:0 24px 0 28px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border:1px solid rgba(255,255,255,.72);border-radius:10px 10px 10px 3px;background:${TAG_SLASHES} right top/48px 100% no-repeat,linear-gradient(108deg,#f27ea6 0%,#e76794 100%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.16),0 6px 16px rgba(178,56,102,.22),0 2px 5px rgba(132,42,76,.12);font-size:14.5px;font-weight:400;letter-spacing:.10em;text-shadow:none;`,
        textCss: 'letter-spacing:.025em;line-height:1.74;text-shadow:none;',
        autoHeight: true,
        mobilePlate: 1,
    }),
    // 6px 内衬细线画框（平直克制，随高度自适应同步缩放）
    scalePx(`${scope}::before{content:"";position:absolute;inset:6px;border:1px solid var(--cp-hairline,rgba(244,176,202,.36));border-radius:11px;pointer-events:none;z-index:0;}`),
    // 四角精巧圆弧折线角标（前三角落粉、右下薄荷青收尾，严丝合缝贴合内衬细线）
    scalePx(`${scope}::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:0;background-image:${CORNER_TL},${CORNER_TR},${CORNER_BL},${CORNER_BR};background-position:left 6px top 6px,right 6px top 6px,left 6px bottom 6px,right 6px bottom 6px;background-size:16px 16px;background-repeat:no-repeat;}`),
    `${scope} > :is(.igs-progress,.igs-divider,.igs-text,.igs-controls,#igs-dialog-bar){position:relative;z-index:1;}`,
    `${scope} .igs-speaker{position:absolute;z-index:2;}`,
    // 姓名签左端一枚清透薄荷菱星微缀（非拟物几何点缀）
    scalePx(`${scope} .igs-speaker::before{content:"";position:absolute;left:13px;top:50%;width:6px;height:6px;margin-top:-3px;border-radius:1.5px;transform:rotate(45deg);background:#dffaf5;box-shadow:0 0 0 1.5px rgba(255,255,255,.35);pointer-events:none;}`),
    // 内心独白：柔雅莓玫瑰色斜体与轻柔字距，不加冗赘徽章；姓名签同步轻化为粉雾柔卡
    `${scope}[data-igs-text-type="thought"]{background-color:rgba(255,246,250,.85);border-color:rgba(238,148,182,.50);}`,
    `${scope}[data-igs-text-type="thought"]::before{border-color:rgba(238,148,182,.28);}`,
    `${scope}[data-igs-text-type="thought"] .igs-speaker{background:linear-gradient(108deg,rgba(255,248,251,.95) 0%,rgba(254,236,244,.94) 100%);border-color:rgba(238,148,182,.72);color:#b54c74!important;box-shadow:0 6px 14px rgba(154,62,98,.14),0 2px 4px rgba(154,62,98,.08);}`,
    `${scope}[data-igs-text-type="thought"] .igs-speaker::before{background:#f082a9;box-shadow:0 0 0 1.5px rgba(240,130,169,.24);}`,
    `${scope}[data-igs-text-type="thought"] .igs-text,${scope} .igs-text[data-igs-text-type="thought"]{color:#9e4b6d!important;font-style:italic;letter-spacing:.045em;}`,
    `${scope}[data-igs-text-type="narration"] .igs-text,${scope} .igs-text[data-igs-text-type="narration"]{color:#624152;}`,
    // 对话框底部快捷栏：仅微调图标色调与悬停态，不动结构位置
    `${scope} #igs-dialog-bar .igs-icon-btn{color:rgba(84,53,68,.55);}`,
    `${scope} #igs-dialog-bar .igs-icon-btn:hover{color:${CP_PINK_DEEP};background:rgba(242,125,164,.12);}`,
    // 自由输入栏与发送键：清透奶白配柔和草莓粉键，零毛玻璃
    `${scope} .igs-input{background:rgba(255,255,255,.72);border:1px solid rgba(242,166,194,.48);border-radius:10px;color:${CP_INK};box-shadow:none;text-shadow:none;}`,
    `${scope} .igs-input::placeholder{color:${CP_INK_MUTED};}`,
    `${scope} .igs-input:focus{background:rgba(255,255,255,.92);border-color:${CP_PINK};}`,
    `${scope} .igs-send-btn{background:linear-gradient(108deg,#f27ea6 0%,#e76794 100%);border:0;border-radius:10px;color:#ffffff;font-weight:600;letter-spacing:.08em;box-shadow:0 4px 12px rgba(204,76,126,.22);text-shadow:none;}`,
    `${scope} .igs-send-btn:hover{background:linear-gradient(108deg,#f58eb2 0%,#ec749e 100%);}`,
    // 手机窄屏（375px 实测优化）：释放左右有效阅读宽度、微缩画框内衬与几何姓名签
    `@media (max-width:640px){${scalePx([
        `${scope}{border-radius:14px;height:156px;min-height:156px;max-height:156px;background-size:74px 36px;}`,
        `${scope}[data-igs-auto-h]{height:auto;min-height:96px;max-height:156px;}`,
        `${scope},${scope}[data-igs-has-speaker="1"]{padding-left:20px;padding-right:20px;}`,
        `${scope}{padding-top:22px;}${scope}[data-igs-has-speaker="1"]{padding-top:26px;}`,
        `${scope}::before{inset:5px;border-radius:10px;}`,
        `${scope}::after{background-position:left 5px top 5px,right 5px top 5px,left 5px bottom 5px,right 5px bottom 5px;background-size:14px 14px;}`,
        `${scope} .igs-speaker{left:14px;top:-14px;max-width:calc(100% - 28px);height:28px;line-height:26px;padding:0 18px 0 22px;border-radius:8px 8px 8px 2px;font-size:13px;}`,
        `${scope} .igs-speaker::before{left:10px;width:5px;height:5px;margin-top:-2.5px;}`,
    ].join(''))}}`,
].join('\n');

// 选项气泡：轻盈悬浮胶囊条（非厚重卡片）+ 柔和悬浮投影
// 默认奶霜粉 → 悬停草莓柔格纹 + 雪白薄荷圆底薄荷青对勾（#2fb3a2）+ 右端三条斜光 → 按下薄荷苏打青
const choiceScope = `${overlayScope} .igs-option-bubble`;
export const CUTE_PINK_CHOICE_STYLE = [
    `${choiceScope}{position:relative;box-sizing:border-box;min-height:46px;padding:10px 26px 10px 52px;border:1px solid rgba(242,166,194,.52);border-radius:999px;overflow:hidden;text-align:left;letter-spacing:.04em;color:${CP_INK};text-shadow:none;background-color:var(--cp-choice-bg,rgba(255,250,252,.88));background-image:none;box-shadow:var(--cp-choice-shadow,0 10px 24px rgba(108,42,74,.16),0 3px 8px rgba(108,42,74,.08));-webkit-backdrop-filter:none;backdrop-filter:none;transition:transform .2s cubic-bezier(.22,1,.36,1),box-shadow .2s ease,background-color .2s ease,border-color .2s ease,color .2s ease;}`,
    // 左端圆徽 + 对勾
    `${choiceScope}::before{content:"";position:absolute;left:13px;top:50%;width:26px;height:26px;margin-top:-13px;border-radius:999px;pointer-events:none;z-index:1;background:${CHECK_DEFAULT} center/14px 14px no-repeat,#fde3ed;box-shadow:inset 0 1px 0 rgba(255,255,255,.8);transition:background-color .2s ease,box-shadow .2s ease,transform .2s ease;}`,
    // 右端三条斜向高光带（悬停与按下时显现）
    `${choiceScope}::after{content:"";position:absolute;top:0;right:0;width:112px;height:100%;pointer-events:none;opacity:0;background:${CHOICE_SLASHES};transition:opacity .22s ease;}`,
    // 悬停态：草莓粉柔格纹 + 右端三斜光 + 清透雪白薄荷底配薄荷青反差对勾
    `${choiceScope}:hover{color:#ffffff;border-color:rgba(255,255,255,.58);transform:translateY(-2px);background-color:#ef78a1;background-image:linear-gradient(90deg,rgba(255,255,255,.11) 50%,transparent 50%),linear-gradient(rgba(255,255,255,.11) 50%,transparent 50%),linear-gradient(100deg,#f488ae 0%,#ea6f9a 100%);background-size:10px 10px,10px 10px,100% 100%;box-shadow:0 14px 28px rgba(204,76,126,.28),0 4px 10px rgba(174,58,104,.14);}`,
    `${choiceScope}:hover::before{background:${CHECK_MINT} center/15px 15px no-repeat,#f0fffc;box-shadow:inset 0 0 0 1.6px rgba(135,221,209,.72),0 3px 10px rgba(212,86,134,.24);transform:scale(1.04);}`,
    `${choiceScope}:hover::after{opacity:1;}`,
    // 按下态：清新薄荷苏打青 + 柔格纹 + 雪白圆底草莓粉对勾
    `${choiceScope}:active{color:#ffffff;border-color:rgba(255,255,255,.62);transform:translateY(0);background-color:#54c0b2;background-image:linear-gradient(90deg,rgba(255,255,255,.11) 50%,transparent 50%),linear-gradient(rgba(255,255,255,.11) 50%,transparent 50%),linear-gradient(100deg,#6ed0c4 0%,#4ab3a5 100%);background-size:10px 10px,10px 10px,100% 100%;box-shadow:0 12px 26px rgba(58,160,146,.28),0 4px 10px rgba(42,124,114,.14);}`,
    `${choiceScope}:active::before{background:${CHECK_ACTIVE} center/15px 15px no-repeat,#ffffff;box-shadow:0 3px 10px rgba(42,134,122,.22);transform:scale(1.04);}`,
    `${choiceScope}:active::after{opacity:1;}`,
    `@media (max-width:640px){${choiceScope}{min-height:41px;padding:8px 18px 8px 42px;}${choiceScope}::before{left:10px;width:22px;height:22px;margin-top:-11px;background-size:12px 12px;}${choiceScope}:hover::before,${choiceScope}:active::before{background-size:13px 13px;}}`,
].join('\n');

const s = (value) => `calc(${value}px * var(--igs-hud-scale,1))`;
const ring = (color, width) => `drop-shadow(${width}px 0 0 ${color}) drop-shadow(-${width}px 0 0 ${color}) drop-shadow(0 ${width}px 0 ${color}) drop-shadow(0 -${width}px 0 ${color})`;
const fillMix = (percent) => `color-mix(in srgb,var(--igs-hud-fill-color) ${percent}%,#f588ae)`;

// HUD 与物品卡迷你四角圆弧折角（前三角莓粉、右下薄荷青呼应对话框）
const miniCorner = (d, color, opacity) => svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 11 11" fill="none"><path d="${d}" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.35" stroke-linecap="round"/></svg>`,
);
const MINI_TL = miniCorner('M.75 10.25V7.5A6.75 6.75 0 0 1 7.5 .75H10.25', '#f286ac', '.78');
const MINI_TR = miniCorner('M.75 .75H3.5A6.75 6.75 0 0 1 10.25 7.5V10.25', '#f286ac', '.78');
const MINI_BL = miniCorner('M.75 .75V3.5A6.75 6.75 0 0 0 7.5 10.25H10.25', '#f286ac', '.78');
const MINI_BR = miniCorner('M10.25 .75V3.5A6.75 6.75 0 0 1 3.5 10.25H.75', '#46b5a6', '.84');
const CP_MINI_CORNERS = `${MINI_TL} 3px 3px/9px 9px no-repeat,${MINI_TR} calc(100% - 3px) 3px/9px 9px no-repeat,${MINI_BL} 3px calc(100% - 3px)/9px 9px no-repeat,${MINI_BR} calc(100% - 3px) calc(100% - 3px)/9px 9px no-repeat`;

// 状态栏（奶白糖霜薄透画框 + 四角粉/薄荷细折角 + 草莓淡格纹丝带情绪签 + 糖果细斜纹进度条 + 迷你实心爱心角标）
export const CUTE_PINK_HUD_THEME = Object.freeze({
    neutral: '#c6a9b6',
    vars: '--igs-hud-bar-like:#f588ae;--igs-hud-bar-trust:#65cabd;--igs-hud-bar-cold:#8fa8d6;--igs-hud-bar-know:#e8b976;--igs-hud-bar-grudge:#b484a1;--igs-hud-bar-desire:#ea6f9a;--igs-hud-bar-1:#f588ae;--igs-hud-bar-2:#65cabd;--igs-hud-bar-3:#b79ce0;--igs-hud-bar-4:#f2a07b;--igs-hud-bar-5:#87b8e6;--igs-hud-bar-6:#d994b0;',
    panel: `background:${CP_MINI_CORNERS},${DIALOG_SLASHES} right bottom/72px 36px no-repeat,var(--cp-hud-bg,rgba(255,250,252,.88));border:1px solid var(--cp-border,rgba(242,166,194,.58));border-radius:${s(12)};box-shadow:var(--cp-shadow,0 ${s(10)} ${s(26)} rgba(124,54,84,.13),0 ${s(2)} ${s(6)} rgba(124,54,84,.06));-webkit-backdrop-filter:none;backdrop-filter:none;`,
    toast: `background:${CP_MINI_CORNERS},var(--cp-hud-bg,rgba(255,252,253,.92));border:1px solid var(--cp-border,rgba(242,166,194,.58));border-radius:${s(12)};box-shadow:var(--cp-shadow,0 ${s(10)} ${s(26)} rgba(124,54,84,.13),0 ${s(2)} ${s(6)} rgba(124,54,84,.06));color:${CP_INK};text-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;`,
    ink: CP_INK,
    emotion: `position:relative;padding:${s(2)} ${s(11)} ${s(2)} ${s(20)};border:1px solid rgba(242,134,172,.52);border-radius:${s(7)} ${s(7)} ${s(7)} ${s(2)};background:linear-gradient(90deg,rgba(242,125,164,.10) 50%,transparent 50%) 0 0/8px 8px,linear-gradient(rgba(242,125,164,.10) 50%,transparent 50%) 0 0/8px 8px,#fff2f7;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.78);color:${CP_PINK_DEEP};font-weight:600;letter-spacing:.07em;text-shadow:none;`,
    emotionBefore: `content:"";position:absolute;left:${s(7)};top:50%;width:${s(8)};height:${s(8)};margin-top:${s(-4)};background:${CP_MINT};-webkit-mask:${CP_HEART_MASK} center/contain no-repeat;mask:${CP_HEART_MASK} center/contain no-repeat;`,
    avatar: `filter:${ring('rgba(255,255,255,.94)', 1.5)} drop-shadow(0 3px 8px rgba(242,125,164,.24));`,
    badge: `content:"";position:absolute;right:${s(-3)};bottom:${s(-3)};width:${s(16)};height:${s(16)};border-radius:999px;background:${CP_HEART_PINK} center/${s(9)} ${s(9)} no-repeat,#ffffff;box-shadow:0 ${s(2)} ${s(6)} rgba(232,108,152,.28);`,
    placeholder: 'background:linear-gradient(145deg,#ffe5ef 0%,#fcbcd2 100%);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.9);color:#e56490;',
    placeholderSvg: 'fill:#f27da4;stroke:#ffffff;stroke-width:1.2;',
    track: `height:${s(7)};border:1px solid rgba(242,166,194,.32);border-radius:999px;background:#fff1f6;`,
    fill: `background:repeating-linear-gradient(-45deg,rgba(255,255,255,.32) 0 5px,transparent 5px 10px),${fillMix(92)} !important;border-radius:999px;box-shadow:inset 0 1px 0 rgba(255,255,255,.45);`,
    value: `font-weight:700;color:${CP_INK};`,
});

// 物品演出卡框：轻盈奶霜画框 + 四角粉/薄荷细折角 + 右上迷你矢量爱心动作分色 + 右端三条淡粉斜光
export const CUTE_PINK_ITEM_FRAME = Object.freeze({
    mention: CP_PINK_DEEP,
    ink: CP_INK,
    card: `background:${CP_MINI_CORNERS},var(--cp-hud-bg,rgba(255,250,252,.90));border:1px solid var(--cp-border,rgba(242,166,194,.58));border-radius:12px;box-shadow:var(--cp-shadow,0 10px 26px rgba(124,54,84,.13),0 2px 6px rgba(124,54,84,.06));padding:10px 26px 10px 14px;overflow:hidden;-webkit-backdrop-filter:none;backdrop-filter:none;`,
    before: `left:auto;bottom:auto;right:10px;top:9px;width:11px;height:11px;background:var(--igs-item-mark);-webkit-mask:${CP_HEART_MASK} center/contain no-repeat;mask:${CP_HEART_MASK} center/contain no-repeat;z-index:2;`,
    after: 'top:0;right:0;bottom:0;width:78px;background:linear-gradient(125deg,transparent 22%,rgba(253,210,226,.26) 22% 33%,transparent 33% 43%,rgba(253,210,226,.22) 43% 54%,transparent 54% 63%,rgba(253,210,226,.18) 63% 84%,transparent 84%);',
    icon: 'background:linear-gradient(145deg,#fff1f6 0%,#fddae7 100%);border-radius:10px;box-shadow:inset 0 0 0 1px rgba(244,176,202,.46),0 3px 8px rgba(242,125,164,.16);color:#e56490;',
    desc: `color:${CP_INK_SUB};opacity:1;`,
});
