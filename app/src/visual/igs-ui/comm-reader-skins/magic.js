// 通讯模式皮肤「magic」（魔法星夜 · 星纱夜幕精修版）：
// 对标经典对话框「魔法星夜」的通透星纱气质与深海人鱼 v5 的克制高级感：
// 去掉硬拱框、尖塔剪影、粗重字体与满屏重复星线；以深邃星夜天幕与天顶微光为底，
// 对方连发合为左右羽化的暮色星纱薄片（块首左侧缀微光四芒星、右上极淡星座细纹），
// 我方回应以月辉星纱轻带 + 新月徽记自然区分；选项保留横排轻盈星纱带，选中以星芒柔光晕染点亮；
// 招牌月牙星徽克制地留在时间分隔处；零毛玻璃、零左缘色条，并自动联动 #igs-overlay 上的 --igs-ma-* 配色（星银/墨夜自定义色/四学院色）。
import { MAGIC_SPARKLE_MASK, MAGIC_SPARKLE_PATH } from '../dialog-theme-css-skins.js';

const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const sparkle = (x, y, size, opacity, fill = '#fff') => `<path d="${MAGIC_SPARKLE_PATH}" transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})" fill="${fill}" fill-opacity="${opacity}"/>`;

// 新月星徽（我方回应块首标记，与 click-wait-mark.js 魔法星夜新月呼应）
const CRESCENT_MASK = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'
    + '<mask id="c"><rect width="24" height="24" fill="#fff"/><circle cx="15.2" cy="9.4" r="7.4" fill="#000"/></mask>'
    + `<circle cx="11.2" cy="12" r="8.2" fill="#fff" mask="url(#c)"/>${sparkle(18.6, 6.2, 6, 1)}</svg>`,
);

// 空心四芒星遮罩（用于折叠签收起态，展开态点亮为实心四芒星）
const HOLLOW_SPARK_MASK = svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${MAGIC_SPARKLE_PATH}" fill="none" stroke="#000" stroke-width="1.9" stroke-linejoin="round"/></svg>`,
);

// 月牙托四芒星徽（与 dialog-theme-css-skins.js 同源，克制地用于时间跨度分隔上方）
const TIME_EMBLEM_SVG = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="44" height="18" viewBox="0 0 64 26">'
    + '<mask id="m"><rect width="64" height="26" fill="#fff"/><circle cx="21.4" cy="11.6" r="6.4" fill="#000"/></mask>'
    + `<circle cx="18" cy="13" r="7.2" fill="#f3f1ff" fill-opacity=".82" mask="url(#m)"/>${sparkle(32, 13, 15, 0.9, '#f3f1ff')}`
    + '<circle cx="43.5" cy="8.5" r="1.1" fill="#f3f1ff" fill-opacity=".75"/><circle cx="46.5" cy="16" r=".8" fill="#f3f1ff" fill-opacity=".55"/></svg>',
);

// 块首右上极淡星座微纹（仅挂在连发星纱块第一行右上，轻如丝绣）
const CARD_CONSTELLATION = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="112" height="28" viewBox="0 0 112 28">'
    + '<path d="M6 21L30 11L56 17L82 6L106 14M56 17L63 26" fill="none" stroke="#f3f1ff" stroke-opacity=".20" stroke-width=".7"/>'
    + [[6, 21, 1.0], [30, 11, 1.3], [56, 17, 1.1], [82, 6, 1.4], [106, 14, 1.0], [63, 26, 0.85]]
        .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f3f1ff" fill-opacity=".52"/>`).join('')
    + '</svg>',
);

// 夜空极细星尘与右上星图（零模糊、低透明度、不抢文字）
const SKY_FILIGREE = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="840" viewBox="0 0 600 840">'
    + '<g fill="none" stroke="#eef0ff" stroke-width=".65" stroke-opacity=".16">'
    + '<path d="M396 66L438 46L482 58L526 36L568 54M482 58L494 82"/>'
    + '<path d="M44 128L76 112L108 124" stroke-opacity=".11"/>'
    + '</g>'
    + '<g fill="#f4f3ff">'
    + [[396, 66, 1.1, .42], [438, 46, 1.4, .54], [482, 58, 1.1, .45], [526, 36, 1.5, .58], [568, 54, 1.0, .38], [494, 82, .9, .34],
        [44, 128, 1.0, .32], [76, 112, 1.2, .42], [108, 124, .9, .28],
        [168, 72, .85, .34], [254, 48, 1.0, .40], [322, 92, .8, .28], [548, 176, 1.0, .32], [38, 264, .9, .26],
        [562, 342, 1.1, .30], [52, 468, .85, .24], [544, 536, .95, .28], [74, 688, .9, .24], [528, 724, 1.0, .26]]
        .map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" fill-opacity="${o}"/>`).join('')
    + sparkle(132, 84, 7, 0.42, '#f4f3ff')
    + sparkle(518, 126, 8, 0.48, '#f4f3ff')
    + sparkle(66, 392, 6, 0.30, '#f4f3ff')
    + '</g></svg>',
);

const mk = (m) => `-webkit-mask:${m} center/contain no-repeat;mask:${m} center/contain no-repeat;`;

export const css = `
:root[data-skin="magic"]{
  --ma-metal:var(--igs-ma-metal,#cfd5f2);
  --ma-hi:var(--igs-ma-hi,#f3f1ff);
  --ma-veil:var(--igs-ma-veil,#1b1a44);
  --ma-sky-top:color-mix(in srgb,var(--ma-veil) 76%,#070818);
  --ma-sky-mid:color-mix(in srgb,var(--ma-veil) 42%,#050611);
  --ma-sky-bot:color-mix(in srgb,var(--ma-veil) 20%,#03030a);
  --ma-spark:${MAGIC_SPARKLE_MASK};
  --bg-a:var(--ma-sky-top);--bg-b:var(--ma-sky-bot);--bg-glow:transparent;--dim:transparent;
  --bar:#080916;--bar-line:transparent;
  --ink:#eef0fb;--sub:color-mix(in srgb,var(--ma-metal) 66%,#8d93b0);
  --card:transparent;--card-ink:#eef0fb;
  --card-dim:transparent;--card-dim-ink:color-mix(in srgb,var(--ma-metal) 62%,#8f95b2);
  --me-card:transparent;--me-ink:#f7f8ff;
  --narr-ink:color-mix(in srgb,var(--ma-metal) 52%,#b0b6ce);
  --noise-ink:color-mix(in srgb,var(--ma-metal) 70%,#a4abc4);
  --muted:color-mix(in srgb,var(--ma-metal) 58%,#8990ac);
  --btn:color-mix(in srgb,var(--ma-veil) 70%,rgba(8,9,24,.64));--btn-ink:#e9ebfa;--btn-line:transparent;
  --btn-hover:color-mix(in srgb,var(--ma-veil) 86%,rgba(14,15,36,.78));
  --btn-on:color-mix(in srgb,var(--ma-metal) 22%,color-mix(in srgb,var(--ma-veil) 86%,#121332));--btn-on-ink:#ffffff;
  --btn-off:color-mix(in srgb,var(--ma-veil) 42%,rgba(6,7,18,.52));
  --btn-off-ink:color-mix(in srgb,var(--ma-metal) 46%,#727894);--btn-off-line:transparent;
  --cast-line:transparent;--cast-ink:color-mix(in srgb,var(--ma-hi) 76%,#cdd2e6);
  --scene-sky:var(--ma-sky-top);--scene-tower:transparent;--scene-glow:transparent;--scene-op:1;
  /* 纤细明净中文宋体在前，保留中文标点与省略号字形，西文数字等高对齐 */
  --font:"LXGW Neo ZhiSong","Source Han Serif CN","Cormorant Garamond",serif;
  --font-sys:"LXGW Neo ZhiSong","Cormorant Garamond","Source Han Serif CN",serif;
  --radius:0;--card-pad:10px 20px 10px 28px;--card-bd:0px;
  --gap:12px;--gap-block:24px;--time-gap:16px;--edge:18px;--col-w:560px;
  --lh:1.78;--ls:.04em;--fs:15.5px;--fs-s:13.5px;--fs-sys:12px;
  --opt-radius:0;--opt-h:42px;--opt-gap:10px;--opt-pad:9px 28px;--opt-clip:none;
  font-variant-numeric:lining-nums;
}

/* ---------- 星夜天幕背景：去尖塔剪影与硬框，纯净冷月天顶微光 + 极细星座星尘（零模糊、墨夜不发棕） ---------- */
:root[data-skin="magic"] .stage{
  background:linear-gradient(180deg,var(--ma-sky-top) 0%,var(--ma-sky-mid) 56%,var(--ma-sky-bot) 100%);
}
:root[data-skin="magic"] .scene{
  inset:0;filter:none;opacity:1;
  background:
    radial-gradient(ellipse 70% 34% at 50% 0%,rgba(226,232,252,.09),rgba(238,242,255,.035) 48%,transparent 76%),
    radial-gradient(ellipse 38% 22% at 84% 9%,rgba(238,242,255,.055),transparent 72%),
    radial-gradient(ellipse 34% 20% at 16% 10%,rgba(218,226,248,.05),transparent 72%),
    ${SKY_FILIGREE} center top/cover no-repeat,
    linear-gradient(180deg,var(--ma-sky-top) 0%,var(--ma-sky-mid) 56%,var(--ma-sky-bot) 100%);
}
:root[data-skin="magic"] .scene .t1,
:root[data-skin="magic"] .scene .t2,
:root[data-skin="magic"] .scene .w{display:none}

/* ---------- 开放容器：无硬框、无遮挡，底部完整保留 --igs-log-foot 避让输入栏 ---------- */
:root[data-skin="magic"] .app{padding-bottom:var(--igs-log-foot,64px)}
:root[data-skin="magic"] .scroll{
  padding:0 var(--edge);
  -webkit-mask:linear-gradient(180deg,transparent 0,#000 18px);
  mask:linear-gradient(180deg,transparent 0,#000 18px);
}
:root[data-skin="magic"] .list{padding:48px 0 44px}
:root[data-skin="magic"] .list .card,
:root[data-skin="magic"] .narr,
:root[data-skin="magic"] .noise .raw,
:root[data-skin="magic"] .hes .raw,
:root[data-skin="magic"] .cast p{text-wrap:pretty}

/* 发言人名：落主对齐线，轻灵无多余横线 */
:root[data-skin="magic"] .who{
  margin:6px 0 -4px;padding-left:28px;
  font-family:var(--font-sys);font-size:12px;letter-spacing:.16em;
  color:var(--ma-hi);opacity:.88;
  text-shadow:0 0 10px color-mix(in srgb,var(--ma-hi) 40%,transparent);
}

/* ---------- 对方讯息：连发合块星夜薄纱面板（左右柔羽化，首尾渐隐星线，块内极浅微线柔隔） ---------- */
:root[data-skin="magic"] .list .card:not(.busy):not(.photo):not(.me){
  overflow:visible;color:var(--card-ink);
  text-shadow:0 1px 2px rgba(4,4,18,.82);
  background:
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-metal) 44%,transparent) 16%,color-mix(in srgb,var(--ma-metal) 44%,transparent) 84%,transparent) left top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-metal) 24%,transparent) 16%,color-mix(in srgb,var(--ma-metal) 24%,transparent) 84%,transparent) left bottom/100% 1px no-repeat,
    radial-gradient(ellipse 36% 90% at 14% 0%,rgba(236,240,255,.07),transparent 72%),
    linear-gradient(90deg,transparent 0%,color-mix(in srgb,var(--ma-veil) 64%,rgba(8,9,20,.64)) 12%,color-mix(in srgb,var(--ma-veil) 70%,rgba(6,7,16,.70)) 88%,transparent 100%);
  animation:magic-dev .9s ease-out both;
}
/* 连发首行：收起下沿星线 */
:root[data-skin="magic"] .list .card:not(.busy):not(.photo):not(.me):has(+ .card:not(.busy):not(.photo):not(.me)){
  padding-bottom:6px;
  background:
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-metal) 44%,transparent) 16%,color-mix(in srgb,var(--ma-metal) 44%,transparent) 84%,transparent) left top/100% 1px no-repeat,
    radial-gradient(ellipse 36% 90% at 14% 0%,rgba(236,240,255,.07),transparent 72%),
    linear-gradient(90deg,transparent 0%,color-mix(in srgb,var(--ma-veil) 64%,rgba(8,9,20,.64)) 12%,color-mix(in srgb,var(--ma-veil) 70%,rgba(6,7,16,.70)) 88%,transparent 100%);
}
/* 连发续行：紧接上行，块内用极浅微线轻隔 */
:root[data-skin="magic"] .list .card:not(.busy):not(.photo):not(.me) + .card:not(.busy):not(.photo):not(.me){
  margin-top:calc(-1 * var(--gap));padding-top:6px;
  background:
    linear-gradient(90deg,transparent 8%,color-mix(in srgb,var(--ma-metal) 14%,transparent) 22%,color-mix(in srgb,var(--ma-metal) 14%,transparent) 78%,transparent 92%) left top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-metal) 24%,transparent) 16%,color-mix(in srgb,var(--ma-metal) 24%,transparent) 84%,transparent) left bottom/100% 1px no-repeat,
    linear-gradient(90deg,transparent 0%,color-mix(in srgb,var(--ma-veil) 64%,rgba(8,9,20,.64)) 12%,color-mix(in srgb,var(--ma-veil) 70%,rgba(6,7,16,.70)) 88%,transparent 100%);
}
/* 连发中间行：同时收起下沿 */
:root[data-skin="magic"] .list .card:not(.busy):not(.photo):not(.me) + .card:not(.busy):not(.photo):not(.me):has(+ .card:not(.busy):not(.photo):not(.me)){
  padding-bottom:6px;
  background:
    linear-gradient(90deg,transparent 8%,color-mix(in srgb,var(--ma-metal) 14%,transparent) 22%,color-mix(in srgb,var(--ma-metal) 14%,transparent) 78%,transparent 92%) left top/100% 1px no-repeat,
    linear-gradient(90deg,transparent 0%,color-mix(in srgb,var(--ma-veil) 64%,rgba(8,9,20,.64)) 12%,color-mix(in srgb,var(--ma-veil) 70%,rgba(6,7,16,.70)) 88%,transparent 100%);
}
/* 仅在每块对方消息首行：左侧缀一颗微光四芒星 + 右上极淡星座丝纹 */
:root[data-skin="magic"] .list .card:not(.busy):not(.photo):not(.me):not(.card:not(.busy):not(.photo):not(.me) + .card)::before{
  content:"";position:absolute;left:9px;top:17px;width:10px;height:10px;pointer-events:none;
  background:var(--ma-hi);${mk(MAGIC_SPARKLE_MASK)}
  filter:drop-shadow(0 0 4px color-mix(in srgb,var(--ma-hi) 80%,transparent));
}
:root[data-skin="magic"] .list .card:not(.busy):not(.photo):not(.me):not(.card:not(.busy):not(.photo):not(.me) + .card)::after{
  content:"";position:absolute;right:12px;top:2px;width:96px;height:24px;pointer-events:none;
  background:${CARD_CONSTELLATION} right top/contain no-repeat;opacity:.9;
}
@keyframes magic-dev{
  0%{opacity:0;transform:translateY(3px)}
  100%{opacity:1;transform:none}
}

/* ---------- 我方回应：纯净冷月轻纱（不往黑底里混暖金，绝不发棕）+ 亮星线 + 左侧微光新月 ---------- */
:root[data-skin="magic"] .list .card.me:not(.busy){
  overflow:visible;color:var(--me-ink);
  text-shadow:0 1px 2px rgba(4,6,20,.78);
  background:
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-hi) 60%,transparent) 16%,color-mix(in srgb,var(--ma-metal) 52%,transparent) 84%,transparent) left top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-metal) 30%,transparent) 16%,color-mix(in srgb,var(--ma-metal) 30%,transparent) 84%,transparent) left bottom/100% 1px no-repeat,
    radial-gradient(ellipse 36% 90% at 76% 0%,rgba(240,244,255,.11),transparent 72%),
    linear-gradient(90deg,transparent 0%,color-mix(in srgb,var(--ma-veil) 50%,rgba(28,31,44,.78)) 12%,color-mix(in srgb,var(--ma-veil) 58%,rgba(21,23,34,.80)) 88%,transparent 100%);
}
:root[data-skin="magic"] .list .card.me:not(.busy)::before{
  content:"";position:absolute;left:9px;top:16px;width:11px;height:11px;pointer-events:none;
  background:var(--ma-hi);${mk(CRESCENT_MASK)}
  filter:drop-shadow(0 0 4px color-mix(in srgb,var(--ma-hi) 76%,transparent));
}

/* ---------- 照片卡：星纱承载，克制干净不贴花饰 ---------- */
:root[data-skin="magic"] .list .card.photo{
  padding:8px 10px 10px;animation:none;
  background:
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-metal) 38%,transparent) 14%,color-mix(in srgb,var(--ma-metal) 38%,transparent) 86%,transparent) left top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-metal) 22%,transparent) 14%,color-mix(in srgb,var(--ma-metal) 22%,transparent) 86%,transparent) left bottom/100% 1px no-repeat,
    color-mix(in srgb,var(--ma-veil) 58%,rgba(6,7,18,.72));
}
:root[data-skin="magic"] .card.photo .pic{
  border-radius:2px;
  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ma-metal) 22%,transparent);
}
:root[data-skin="magic"] .card.photo .cap{padding:10px 6px 2px;font-size:var(--fs-s);color:var(--card-ink)}

/* ---------- 正在输入：星尘向中聚拢成一颗四芒星 ---------- */
:root[data-skin="magic"] .list .card:has(.dots){
  background:none!important;padding:4px 0 4px 20px;animation:none;
}
:root[data-skin="magic"] .list .card:has(.dots)::before,
:root[data-skin="magic"] .list .card:has(.dots)::after{display:none}
:root[data-skin="magic"] .dots{position:relative;display:block;width:72px;height:24px;padding:0}
:root[data-skin="magic"] .dots i,:root[data-skin="magic"] .dots::before{
  position:absolute;left:34.5px;top:10.5px;width:3px;height:3px;border-radius:50%;
  background:var(--ma-hi);opacity:0;animation:magic-g1 2.4s ease-in-out infinite;
}
:root[data-skin="magic"] .dots::before{content:"";animation-name:magic-g4}
:root[data-skin="magic"] .dots i:nth-child(2){animation-name:magic-g2}
:root[data-skin="magic"] .dots i:nth-child(3){animation-name:magic-g3}
:root[data-skin="magic"] .dots::after{
  content:"";position:absolute;left:30px;top:6px;width:12px;height:12px;
  background:var(--ma-hi);${mk(MAGIC_SPARKLE_MASK)}
  filter:drop-shadow(0 0 5px color-mix(in srgb,var(--ma-hi) 80%,transparent));
  opacity:0;transform:scale(.2);animation:magic-g5 2.4s ease-out infinite;
}
@keyframes magic-g1{0%{opacity:0;transform:translate(-30px,-6px)}15%{opacity:.85}55%{opacity:1;transform:none}62%,100%{opacity:0;transform:none}}
@keyframes magic-g2{0%{opacity:0;transform:translate(24px,-8px)}15%{opacity:.85}55%{opacity:1;transform:none}62%,100%{opacity:0;transform:none}}
@keyframes magic-g3{0%{opacity:0;transform:translate(-14px,8px)}15%{opacity:.85}55%{opacity:1;transform:none}62%,100%{opacity:0;transform:none}}
@keyframes magic-g4{0%{opacity:0;transform:translate(28px,7px)}15%{opacity:.85}55%{opacity:1;transform:none}62%,100%{opacity:0;transform:none}}
@keyframes magic-g5{0%,52%{opacity:0;transform:scale(.2)}64%{opacity:1;transform:scale(1.16)}86%{opacity:1;transform:none}100%{opacity:0;transform:none}}

/* ---------- 忙碌：无框低语 + 一缕向下淡出的星光细线 ---------- */
:root[data-skin="magic"] .list .card.busy{
  position:relative;align-self:center;background:none;
  padding:2px 0 26px;margin:8px 0;
  color:var(--muted);font-size:var(--fs-sys);letter-spacing:.16em;
}
:root[data-skin="magic"] .list .card.busy::after{
  content:"";position:absolute;left:50%;bottom:2px;width:1px;height:18px;
  background:linear-gradient(180deg,color-mix(in srgb,var(--ma-metal) 72%,transparent),transparent);
}

/* ---------- 时间条：全套唯一放置月牙四芒星徽的诗意章节分隔 ---------- */
:root[data-skin="magic"] .time{
  position:relative;padding-top:20px;gap:12px;
  color:var(--sub);letter-spacing:.16em;
  background:${TIME_EMBLEM_SVG} 50% 0/44px 18px no-repeat;
}
:root[data-skin="magic"] .time::before,:root[data-skin="magic"] .time::after{
  height:1px;opacity:1;
}
:root[data-skin="magic"] .time::before{
  background:linear-gradient(90deg,transparent 4%,color-mix(in srgb,var(--ma-metal) 44%,transparent) 85%);
}
:root[data-skin="magic"] .time::after{
  background:linear-gradient(270deg,transparent 4%,color-mix(in srgb,var(--ma-metal) 44%,transparent) 85%);
}

/* ---------- 撤回 / 旁白 / 杂音 / 草稿（全部对齐主轴 28px，克制无多余贴片） ---------- */
:root[data-skin="magic"] .recall{
  text-align:center;color:var(--muted);letter-spacing:.12em;
}
:root[data-skin="magic"] .narr{padding:2px 20px 2px 28px;color:var(--narr-ink);letter-spacing:.03em}
:root[data-skin="magic"] .noise{padding:0 20px 0 28px}
:root[data-skin="magic"] .noise>button{color:var(--noise-ink);letter-spacing:.1em;gap:10px}
:root[data-skin="magic"] .noise>button svg{display:none}
:root[data-skin="magic"] .noise .raw{padding:4px 0 6px;color:var(--narr-ink);letter-spacing:.025em}
:root[data-skin="magic"] .noise.opts .raw .choices{margin:10px 0 4px}

:root[data-skin="magic"] .hes{align-self:center;max-width:92%;text-align:center;padding:0}
:root[data-skin="magic"] .hes button{position:relative;padding:0;gap:8px;border-radius:0;color:var(--sub);font-size:var(--fs-sys);letter-spacing:.1em}
:root[data-skin="magic"] .hes button:hover{background:none;color:var(--ma-hi)}
:root[data-skin="magic"] .hes button i{position:static;margin-top:0;gap:3px}
:root[data-skin="magic"] .hes button i b{width:5px;height:5px;border-radius:0;background:var(--ma-metal);${mk(MAGIC_SPARKLE_MASK)}opacity:.7}
:root[data-skin="magic"] .hes .raw{padding:5px 8px 4px;color:var(--muted);text-decoration-color:color-mix(in srgb,var(--ma-metal) 45%,transparent)}

/* 折叠签：以纯星芒符号取代汉字方块（收起为空心四芒星，展开点亮为微光实心四芒星） */
:root[data-skin="magic"] .noise>button::after,
:root[data-skin="magic"] .hes button::after{
  content:"";display:inline-block;flex:none;width:11px;height:11px;margin-left:2px;
  background:var(--ma-metal);${mk(HOLLOW_SPARK_MASK)}opacity:.78;
  transition:transform .2s,opacity .2s,filter .2s,background-color .2s;
}
:root[data-skin="magic"] .noise.open>button::after,
:root[data-skin="magic"] .hes.open button::after{
  background:var(--ma-hi);${mk(MAGIC_SPARKLE_MASK)}opacity:1;
  filter:drop-shadow(0 0 4px color-mix(in srgb,var(--ma-hi) 82%,transparent));
}
:root[data-skin="magic"] .noise>button:hover::after,
:root[data-skin="magic"] .hes button:hover::after{
  opacity:1;transform:scale(1.18);
}

/* ---------- 场景播报：一段更深沉静谧的夜幕，不滥加花线 ---------- */
:root[data-skin="magic"] .cast{
  border:0;margin:14px 0;padding:15px 22px 18px;
  background:color-mix(in srgb,var(--ma-veil) 32%,rgba(4,5,14,.68));
}
:root[data-skin="magic"] .cast b{
  margin-bottom:10px;letter-spacing:.34em;font-size:11.5px;
  color:color-mix(in srgb,var(--ma-metal) 82%,#b4bad4);
}
:root[data-skin="magic"] .cast p{font-size:14.5px;line-height:1.9;color:var(--cast-ink)}

/* ---------- 回复选项：横排轻盈暮色星纱带 + 顶心微光四芒星（选中以星辉光晕点亮，绝不用刺眼白块） ---------- */
:root[data-skin="magic"] .choices{gap:11px;margin:22px 0 12px;justify-content:center}
:root[data-skin="magic"] .opt{
  position:relative;border:0;border-radius:0;box-shadow:none;
  padding:10px 28px;letter-spacing:.1em;font-size:14.5px;color:var(--btn-ink);
  text-shadow:0 1px 3px rgba(4,4,18,.88);
  background:
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-metal) 54%,transparent),transparent) left top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-metal) 30%,transparent),transparent) left bottom/100% 1px no-repeat,
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-veil) 76%,rgba(8,9,24,.72)) 18%,color-mix(in srgb,var(--ma-veil) 76%,rgba(8,9,24,.72)) 82%,transparent);
  transition:background .2s,color .2s,text-shadow .2s,opacity .2s;
}
:root[data-skin="magic"] .opt::before{
  content:"";position:absolute;left:50%;top:-5px;width:10px;height:10px;margin-left:-5px;pointer-events:none;
  background:var(--ma-hi);${mk(MAGIC_SPARKLE_MASK)}opacity:.55;
  transition:opacity .2s,transform .2s,filter .2s;
}
:root[data-skin="magic"] .choices.live .opt:hover{
  color:#ffffff;
  text-shadow:0 0 10px color-mix(in srgb,var(--ma-hi) 62%,transparent),0 1px 3px rgba(4,4,20,.88);
  background:
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-hi) 88%,transparent),transparent) left top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-hi) 52%,transparent),transparent) left bottom/100% 1px no-repeat,
    radial-gradient(ellipse 48% 120% at 50% 50%,rgba(240,244,255,.15),transparent),
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-veil) 82%,rgba(18,20,34,.84)) 16%,color-mix(in srgb,var(--ma-veil) 82%,rgba(18,20,34,.84)) 84%,transparent);
}
:root[data-skin="magic"] .choices.live .opt:hover::before{
  opacity:1;transform:scale(1.14);filter:drop-shadow(0 0 5px var(--ma-hi));
}
:root[data-skin="magic"] .opt.on{
  padding:10px 28px;color:#ffffff;font-weight:500;
  text-shadow:0 0 12px color-mix(in srgb,var(--ma-hi) 68%,transparent),0 1px 3px rgba(4,4,20,.88);
  background:
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-hi) 94%,transparent),transparent) left top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-metal) 72%,transparent),transparent) left bottom/100% 1px no-repeat,
    radial-gradient(ellipse 58% 135% at 50% 50%,rgba(244,246,255,.20),rgba(218,224,246,.07) 56%,transparent),
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-veil) 80%,#181a2a) 14%,color-mix(in srgb,var(--ma-veil) 80%,#181a2a) 86%,transparent);
}
:root[data-skin="magic"] .opt.on::before{
  opacity:1;filter:drop-shadow(0 0 6px var(--ma-hi)) drop-shadow(0 0 12px color-mix(in srgb,var(--ma-metal) 80%,transparent));
}
:root[data-skin="magic"] .choices.done .opt:not(.on){
  opacity:.46;color:var(--btn-off-ink);text-shadow:none;
  background:
    linear-gradient(90deg,transparent,color-mix(in srgb,var(--ma-metal) 22%,transparent),transparent) left top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,var(--btn-off) 20%,var(--btn-off) 80%,transparent);
}
:root[data-skin="magic"] .choices.done .opt:not(.on)::before{opacity:.22;filter:none}

@media (prefers-reduced-motion:reduce){
  :root[data-skin="magic"] .list .card{animation:none}
  :root[data-skin="magic"] .dots i,:root[data-skin="magic"] .dots::before{display:none}
  :root[data-skin="magic"] .dots::after{animation:none;opacity:1;transform:none}
}
`;

export const text = {
    scene: '星幕映景',
    busy: (t) => { const s = String(t || '').trim(); return s ? `星辉微暗 · ${s}` : '对方的星辉暂时暗了下去'; },
    time: (t) => { const m = String(t).match(/^(\d+)\s*(小时|分钟|天)后$/); return m ? `星轨转过${m[1]}${m[2]}` : t; },
    noise1: '星雾微起',
    noise2: '雾霭漫过星轨',
    draft: '星尘的轻语散落了',
    recall: '星幕上那行字悄悄隐去了',
};
