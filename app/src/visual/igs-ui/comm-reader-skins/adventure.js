// 通讯模式皮肤「adventure」（冒险旅途 · 纯矢量翻新版，彻底去除全部 4 张旧 PNG 位图，零毛玻璃）：
// 媒介：信鸽送来的古典航海书信。对齐新版 dialog-theme-adventure.js 的暖象牙海图纸 × 深海靛炭 × 双细古铜框 × 经纬刻度 × 线稿罗盘星 + 铜金火漆。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const ADV_COMPASS_WM = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 96 96" fill="none">'
    + '<circle cx="48" cy="48" r="36" stroke="#a07a42" stroke-width=".9" stroke-opacity=".26"/>'
    + '<circle cx="48" cy="48" r="30" stroke="#a07a42" stroke-width=".7" stroke-dasharray="2 4" stroke-opacity=".22"/>'
    + '<path d="M48 12L53 43L48 48Z" fill="#a07a42" fill-opacity=".24"/>'
    + '<path d="M48 12L43 43L48 48Z" stroke="#a07a42" stroke-width=".85" stroke-opacity=".28"/>'
    + '<path d="M84 48L53 53L48 48Z" fill="#a07a42" fill-opacity=".24"/>'
    + '<path d="M84 48L53 43L48 48Z" stroke="#a07a42" stroke-width=".85" stroke-opacity=".28"/>'
    + '<path d="M48 84L43 53L48 48Z" fill="#a07a42" fill-opacity=".24"/>'
    + '<path d="M48 84L53 53L48 48Z" stroke="#a07a42" stroke-width=".85" stroke-opacity=".28"/>'
    + '<path d="M12 48L43 43L48 48Z" fill="#a07a42" fill-opacity=".24"/>'
    + '<path d="M12 48L43 53L48 48Z" stroke="#a07a42" stroke-width=".85" stroke-opacity=".28"/>'
    + '<circle cx="48" cy="48" r="3" stroke="#a07a42" stroke-width=".9" stroke-opacity=".3"/>'
    + '</svg>',
);

const ADV_CORNER_GOLD = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none" stroke="#c8a562" stroke-width="1" stroke-linecap="round">'
    + '<path d="M2 18V4C2 2.8 2.8 2 4 2H18"/><path d="M5 10H10V5" stroke-opacity=".65"/>'
    + '</svg>',
);

const ADV_ORN_GOLD = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 24" fill="none" stroke="#c8a562" stroke-width="1.1" stroke-linecap="round">'
    + '<path d="M26 12H10M10 12C6 12 4 9.2 6.4 7.2C8.6 5.4 11.4 7.8 9.6 10M10 12C6 12 4 14.8 6.4 16.8C8.6 18.6 11.4 16.2 9.6 14M22 12L17 7.5M22 12L17 16.5M2 12L5.5 9.5L9 12L5.5 14.5Z"/>'
    + '</svg>',
);

const ADV_ORN_DARK = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 24" fill="none" stroke="#182230" stroke-width="1.15" stroke-linecap="round">'
    + '<path d="M26 12H10M10 12C6 12 4 9.2 6.4 7.2C8.6 5.4 11.4 7.8 9.6 10M10 12C6 12 4 14.8 6.4 16.8C8.6 18.6 11.4 16.2 9.6 14M22 12L17 7.5M22 12L17 16.5M2 12L5.5 9.5L9 12L5.5 14.5Z"/>'
    + '</svg>',
);

const ADV_SEAL_INNER = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'
    + '<circle cx="12" cy="12" r="9.2" fill="#8f362a"/>'
    + '<circle cx="12" cy="12" r="6.8" fill="none" stroke="#ebd4ab" stroke-width=".9" stroke-opacity=".82"/>'
    + '<path d="M12 7.2L13.3 10.7L16.8 12L13.3 13.3L12 16.8L10.7 13.3L7.2 12L10.7 10.7Z" fill="#ebd4ab" fill-opacity=".9"/>'
    + '</svg>',
);

const ADV_TAG_STAR = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 16 16"><path d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4Z" fill="#d2ae70"/></svg>',
);

export const css = `/* 省略号单独走中文宋体字形，居中不贴底 */
@font-face{font-family:"AdvDots";src:local("SimSun"),local("Songti SC"),local("Source Han Serif SC"),local("Noto Serif CJK SC"),local("Microsoft YaHei");unicode-range:U+2026}

:root[data-skin="adventure"]{
  --bg-a:#151e2a;--bg-b:#1b2534;--bg-glow:transparent;--dim:transparent;
  --bar:#121a24;--bar-line:rgba(200,165,98,.26);--ink:#f2eadc;--sub:#c8c0ae;
  --card:#f4eee1;--card-ink:#253240;--card-dim:transparent;--card-dim-ink:#e2d8c2;
  --narr-ink:#d8cfbc;--noise-ink:#cfb889;--muted:#a49d8d;
  --btn:#1f2a3a;--btn-ink:#ece2cc;--btn-line:rgba(200,165,98,.42);--btn-hover:#29364a;
  --btn-on:#c8a562;--btn-on-ink:#161f2b;
  --btn-off:#1a2230;--btn-off-ink:#7a7c78;--btn-off-line:rgba(200,165,98,.16);
  --flash:#334156;--time-line:block;
  --acc:#c8a562;--frame:#3a352e;--copper:#a07a42;--adv-gold:#c8a562;--adv-line:28px;
  --adv-orn-l:${ADV_ORN_GOLD};
  --adv-orn-dark:${ADV_ORN_DARK};
  --adv-corner-gold:${ADV_CORNER_GOLD};
  --adv-seal-inner:${ADV_SEAL_INNER};
  --font:"AdvDots","LXGW Neo ZhiSong","Source Han Serif CN","Songti SC",serif;
  --font-sys:"AdvDots","Cinzel","LXGW Neo ZhiSong","Source Han Serif CN",serif;
  --radius:3px;--card-pad:12px 26px;--card-bd:0px;--gap:14px;--lh:1.8;--ls:.03em;--fs:15.5px;--fs-s:13.5px;--fs-sys:12px;
  --cast-line:transparent;--cast-ink:#ece2cc;
  --scene-sky:#151e2a;--scene-tower:#111924;--scene-glow:#1d2838;--scene-op:1;
  --col-w:548px;--gap-block:26px;--time-gap:20px;
  --opt-radius:2px;--opt-h:38px;--opt-gap:10px;--opt-pad:8px 34px;--opt-clip:none;
}
:root[data-skin="adventure"] body{background:#151e2a}
:root[data-skin="adventure"] .stage{background:linear-gradient(180deg,#151e2a,#1b2534)}

/* 背景：深海靛炭实色 + 清晰远山城堡剪影（零模糊） */
:root[data-skin="adventure"] .scene{filter:none;inset:0;opacity:1;background:var(--scene-sky)}
:root[data-skin="adventure"] .scene::before{content:"";position:absolute;left:0;right:0;bottom:0;height:52%;background:#131b26;
  clip-path:polygon(0 58%,9% 40%,17% 52%,28% 24%,38% 50%,47% 36%,58% 56%,69% 28%,80% 48%,90% 32%,100% 50%,100% 100%,0 100%)}
:root[data-skin="adventure"] .scene .t1{right:8%;width:22%;height:50%;
  clip-path:polygon(0 100%,0 38%,5% 38%,5% 33%,12% 33%,12% 38%,18% 38%,18% 20%,23% 20%,23% 0,28% 12%,33% 0,33% 20%,38% 20%,38% 38%,55% 38%,55% 33%,62% 33%,62% 38%,70% 38%,70% 26%,76% 26%,76% 6%,82% 16%,88% 6%,88% 26%,94% 26%,94% 38%,100% 38%,100% 100%)}
:root[data-skin="adventure"] .scene .t2{left:-2%;width:46%;height:44%;
  clip-path:polygon(0 100%,0 46%,6% 18%,11% 46%,14% 34%,20% 4%,26% 38%,30% 30%,36% 8%,42% 42%,46% 36%,52% 20%,58% 56%,63% 48%,68% 66%,74% 100%)}
:root[data-skin="adventure"] .scene .w{display:none}

/* 书信主体：连发消息无缝合为一张纯矢量古典航海图信纸（暖象牙纸 + 双细古铜边 + 顶底经纬刻度 + 信尾罗盘水印与火漆落款） */
:root[data-skin="adventure"] .card:not(.busy):not(.me){
  align-self:stretch;max-width:none;min-width:0;padding:6px var(--adv-line);text-wrap:pretty;
  border-radius:0;border:0;
  color:var(--card-ink);
  background:
    linear-gradient(180deg,rgba(160,124,68,.28),rgba(160,124,68,.28)) 4px 0/1px 100% no-repeat,
    linear-gradient(180deg,rgba(160,124,68,.28),rgba(160,124,68,.28)) calc(100% - 4px) 0/1px 100% no-repeat,
    var(--card);
  box-shadow:inset 1px 0 0 rgba(160,124,68,.58),inset -1px 0 0 rgba(160,124,68,.58);
  animation:adv-ink .55s ease-out both;
}
:root[data-skin="adventure"] .card:not(.busy):not(.me) + .card:not(.busy):not(.me){margin-top:calc(-1 * var(--gap));box-shadow:inset 1px 0 0 rgba(160,124,68,.58),inset -1px 0 0 rgba(160,124,68,.58)}
/* 信头：顶古铜边 + 经纬微刻度尺 */
:root[data-skin="adventure"] .card:not(.busy):not(.me):not(.card:not(.busy):not(.me) + *){
  padding-top:18px;border-top:1px solid rgba(160,124,68,.62);border-top-left-radius:4px;border-top-right-radius:4px;
  background:
    repeating-linear-gradient(90deg,rgba(160,124,68,.46) 0 1px,transparent 1px 28px) left 16px top 4px/calc(100% - 32px) 4px no-repeat,
    repeating-linear-gradient(90deg,rgba(160,124,68,.26) 0 1px,transparent 1px 7px) left 16px top 4px/calc(100% - 32px) 2px no-repeat,
    linear-gradient(90deg,rgba(160,124,68,.30),rgba(160,124,68,.30)) 4px 4px/calc(100% - 8px) 1px no-repeat,
    linear-gradient(180deg,rgba(160,124,68,.28),rgba(160,124,68,.28)) 4px 4px/1px calc(100% - 4px) no-repeat,
    linear-gradient(180deg,rgba(160,124,68,.28),rgba(160,124,68,.28)) calc(100% - 4px) 4px/1px calc(100% - 4px) no-repeat,
    var(--card);
  animation:adv-unfold .45s cubic-bezier(.2,.7,.2,1) both;
}
/* 信尾：底古铜边 + 右下线稿罗盘水印 + 火漆落款 */
:root[data-skin="adventure"] .card:not(.busy):not(.me):not(:has(+ .card:not(.busy):not(.me))){
  padding-bottom:20px;border-bottom:1px solid rgba(160,124,68,.62);border-bottom-left-radius:4px;border-bottom-right-radius:4px;
  background:
    ${ADV_COMPASS_WM} right 10px bottom 6px/56px 56px no-repeat,
    linear-gradient(90deg,rgba(160,124,68,.30),rgba(160,124,68,.30)) 4px calc(100% - 4px)/calc(100% - 8px) 1px no-repeat,
    linear-gradient(180deg,rgba(160,124,68,.28),rgba(160,124,68,.28)) 4px 0/1px calc(100% - 4px) no-repeat,
    linear-gradient(180deg,rgba(160,124,68,.28),rgba(160,124,68,.28)) calc(100% - 4px) 0/1px calc(100% - 4px) no-repeat,
    var(--card);
  box-shadow:inset 1px 0 0 rgba(160,124,68,.58),inset -1px 0 0 rgba(160,124,68,.58),0 10px 22px rgba(6,10,16,.30);
}
/* 单段独立信纸：同时含顶底刻度与罗盘火漆 */
:root[data-skin="adventure"] .card:not(.busy):not(.me):not(.card:not(.busy):not(.me) + *):not(:has(+ .card:not(.busy):not(.me))){
  background:
    repeating-linear-gradient(90deg,rgba(160,124,68,.46) 0 1px,transparent 1px 28px) left 16px top 4px/calc(100% - 32px) 4px no-repeat,
    repeating-linear-gradient(90deg,rgba(160,124,68,.26) 0 1px,transparent 1px 7px) left 16px top 4px/calc(100% - 32px) 2px no-repeat,
    ${ADV_COMPASS_WM} right 10px bottom 6px/56px 56px no-repeat,
    linear-gradient(90deg,rgba(160,124,68,.30),rgba(160,124,68,.30)) 4px 4px/calc(100% - 8px) 1px no-repeat,
    linear-gradient(90deg,rgba(160,124,68,.30),rgba(160,124,68,.30)) 4px calc(100% - 4px)/calc(100% - 8px) 1px no-repeat,
    linear-gradient(180deg,rgba(160,124,68,.28),rgba(160,124,68,.28)) 4px 4px/1px calc(100% - 8px) no-repeat,
    linear-gradient(180deg,rgba(160,124,68,.28),rgba(160,124,68,.28)) calc(100% - 4px) 4px/1px calc(100% - 8px) no-repeat,
    var(--card);
}
:root[data-skin="adventure"] .card:not(.busy):not(.me):not(:has(+ .card:not(.busy):not(.me)))::after{
  content:"";position:absolute;right:18px;bottom:10px;width:18px;height:18px;
  background:var(--adv-seal-inner) center/100% 100% no-repeat;pointer-events:none;
}
@keyframes adv-unfold{from{clip-path:inset(-12px -12px 100% -12px);opacity:.5}to{clip-path:inset(-12px -12px -12px -12px);opacity:1}}
@keyframes adv-ink{from{color:rgba(37,50,64,0)}to{color:var(--card-ink)}}

/* 我方消息：深海靛炭烫古金双线航海日志封笺 */
:root[data-skin="adventure"] .card.me:not(.busy){
  border:1px solid rgba(200,165,98,.48);border-radius:3px;color:#f3ebdc;padding:12px 24px;
  background:var(--adv-corner-gold) left 5px top 5px/15px 15px no-repeat,linear-gradient(135deg,#1d293a 0%,#172130 100%);
  box-shadow:inset 0 0 0 4px transparent,inset 0 0 0 5px rgba(200,165,98,.18),0 8px 18px rgba(6,10,16,.32);
}
:root[data-skin="adventure"] .card.me:not(.busy)::after{display:none}

/* 附在信里的画 */
:root[data-skin="adventure"] .list .card.photo{padding-left:var(--adv-line);padding-right:var(--adv-line)}
:root[data-skin="adventure"] .pic{border-radius:2px;box-shadow:0 0 0 1px rgba(160,124,68,.55);background:linear-gradient(170deg,#7d8a96 0%,#4f5c6c 55%,#2c3442 100%)}
:root[data-skin="adventure"] .cap{padding:8px 0 0;font-size:var(--fs-s);color:var(--card-ink)}

/* 正在输入：鹅毛笔划墨线 */
:root[data-skin="adventure"] .card .dots{position:relative;display:block;width:120px;height:28px;padding:0;margin:0}
:root[data-skin="adventure"] .card .dots i{position:absolute;display:block;border-radius:0;opacity:1;animation:none}
:root[data-skin="adventure"] .card .dots i:nth-child(1){left:0;top:-2px;width:22px;height:26px;z-index:1;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 22 26'%3E%3Cpath d='M2 25L5 17C8 9 13 3 21 1C19 8 15 14 7 19Z' fill='%23a07a42'/%3E%3Cpath d='M2 25L14 9' stroke='%23253240' stroke-width='1.1' fill='none'/%3E%3C/svg%3E") center/100% 100% no-repeat;
  animation:adv-quill 2.4s ease-in-out infinite}
:root[data-skin="adventure"] .card .dots i:nth-child(2){left:2px;top:23px;width:96px;height:1.5px;background:#3a4b5e;transform-origin:left center;
  animation:adv-stroke 2.4s ease-in-out infinite}
:root[data-skin="adventure"] .card .dots i:nth-child(3){display:none}
@keyframes adv-quill{0%{transform:translateX(0) rotate(0)}12%{transform:translateX(10px) translateY(-2px) rotate(-4deg)}24%{transform:translateX(22px) rotate(2deg)}
  40%{transform:translateX(40px) translateY(-2px) rotate(-4deg)}58%{transform:translateX(64px) rotate(2deg)}72%,86%{transform:translateX(94px) rotate(0);opacity:1}100%{transform:translateX(94px);opacity:0}}
@keyframes adv-stroke{0%{transform:scaleX(0);opacity:1}72%,86%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}

/* 忙碌：信鸽沿虚线航路飞 */
:root[data-skin="adventure"] .card.busy{position:relative;align-self:stretch;display:flex;align-items:center;justify-content:center;gap:10px;
  height:28px;margin:8px 0;padding:0;background:none;border-radius:0;
  color:var(--sub);font-size:var(--fs-sys);letter-spacing:.18em;white-space:nowrap}
:root[data-skin="adventure"] .card.busy::before,:root[data-skin="adventure"] .card.busy::after{content:"";flex:1;height:1.5px;max-width:120px;
  background:repeating-linear-gradient(90deg,#8a7e62 0 5px,transparent 5px 11px);background-size:22px 100%;animation:adv-route 1.6s linear infinite}
:root[data-skin="adventure"] .card.busy::before{
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 16'%3E%3Cpath d='M1 10.5C3.5 9.6 5.8 9.4 7.8 9.8L12.6 1.4C13.4.4 14.6.6 14.8 2L13.6 8.6C16.4 8.2 19 7.4 21 5.6C21.8 5 22.8 5.4 23 6.2L20.4 9.4C18.4 12.6 14 14 9.6 13.2L6.6 14.4L6.8 12.2C4.6 12.4 2.6 11.9 1 10.5Z' fill='%23c8a562'/%3E%3C/svg%3E") right center/20px 14px no-repeat,
    repeating-linear-gradient(90deg,#8a7e62 0 5px,transparent 5px 11px) left center/calc(100% - 26px) 1.5px no-repeat;
  height:16px;animation:adv-bird 1.8s ease-in-out infinite}
@keyframes adv-route{to{background-position:22px 0}}
@keyframes adv-bird{0%,100%{background-position:right 0 center,left center}50%{background-position:right 0 top 1px,left center}}

/* 时间条：纯矢量古铜八角铭牌 + 两侧细古铜线（彻底去除旧 tag.png） */
:root[data-skin="adventure"] .time{
  position:relative;align-self:center;height:26px;padding:0 24px;line-height:26px;gap:0;
  background:${ADV_TAG_STAR} left 9px center/9px 9px no-repeat,${ADV_TAG_STAR} right 9px center/9px 9px no-repeat,#1e2a3b;
  border:1px solid rgba(200,165,98,.54);border-radius:2px;
  box-shadow:inset 0 0 0 2px #1e2a3b,inset 0 0 0 3px rgba(200,165,98,.22);
  color:#f0e5ce;letter-spacing:.12em;white-space:nowrap;
}
:root[data-skin="adventure"] .time.mk::before,:root[data-skin="adventure"] .time.mk::after{position:absolute;top:50%;width:clamp(24px,14vw,110px);height:1px;opacity:1;flex:none;background:linear-gradient(90deg,transparent,rgba(200,165,98,.52))}
:root[data-skin="adventure"] .time.mk::before{right:calc(100% + 8px)}
:root[data-skin="adventure"] .time.mk::after{left:calc(100% + 8px);background:linear-gradient(270deg,transparent,rgba(200,165,98,.52))}
:root[data-skin="adventure"] .recall{letter-spacing:.1em;color:var(--muted)}

/* 杂音、旁白、草稿 */
:root[data-skin="adventure"] .noise{padding:0 0 0 var(--adv-line)}
:root[data-skin="adventure"] .noise>button{position:relative;letter-spacing:.14em;gap:0}
:root[data-skin="adventure"] .noise>button::before{content:"";position:absolute;left:-19px;top:50%;width:11px;height:11px;margin-top:-6px;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M6 .8C8 1 8.4 2.6 9.8 3.2C11.4 4 11.2 6 10.4 7.2C9.6 8.6 10 10.4 8 10.8C6.6 11.2 5.6 10.2 4.2 10.6C2.4 11 1.2 9.6 1.4 8C1.6 6.8.4 6 .9 4.6C1.4 3 2.8 3.2 3.6 2C4.2 1.2 4.8.7 6 .8Z' fill='%23cfb889'/%3E%3Ccircle cx='11' cy='1.6' r='.9' fill='%23cfb889'/%3E%3C/svg%3E") center/100% no-repeat}
:root[data-skin="adventure"] .noise .raw,:root[data-skin="adventure"] .narr{color:var(--narr-ink);text-wrap:pretty;margin-right:-6px;font-size:13.5px;letter-spacing:.01em}
:root[data-skin="adventure"] .narr{padding:2px 0 2px var(--adv-line)}
:root[data-skin="adventure"] .noise>button svg{display:none}
:root[data-skin="adventure"] .noise>button::after,:root[data-skin="adventure"] .hes button::after{content:"▾";display:inline-grid;place-items:center;min-width:20px;height:18px;margin-left:8px;padding:0 5px;border-radius:2px;
  background:rgba(242,234,220,.1);color:#dec58c;font:600 10.5px/1 var(--font);letter-spacing:0;transition:background .15s,color .15s}
:root[data-skin="adventure"] .noise.open>button::after,:root[data-skin="adventure"] .hes.open button::after{content:"▴";background:rgba(222,197,140,.22);color:#f4e3ba}
:root[data-skin="adventure"] .noise.opts>button::before{position:static;margin:0 6px 0 0}
:root[data-skin="adventure"] .noise.opts .raw{margin-left:0;margin-right:0}
:root[data-skin="adventure"] .hes{align-self:center;max-width:92%;text-align:center;padding:0}
:root[data-skin="adventure"] .hes button{position:relative;padding:0;border-radius:0;color:var(--muted)}
:root[data-skin="adventure"] .hes button:hover{background:none;color:var(--sub)}
:root[data-skin="adventure"] .hes button i{position:static;margin-right:2px;gap:3px}
:root[data-skin="adventure"] .hes button i b{width:3px;height:3px;border-radius:0;transform:rotate(45deg);background:var(--adv-gold);opacity:1}
:root[data-skin="adventure"] .hes .raw{padding:2px 0 4px;text-wrap:pretty}

/* 场景播报：纯矢量古铜双线铭牌标题（彻底去除旧 name.png） */
:root[data-skin="adventure"] .cast{position:relative;margin:calc(var(--time-gap) + 2px) 0 var(--time-gap);padding:0 var(--adv-line);border:0}
:root[data-skin="adventure"] .cast b{
  display:flex;width:max-content;margin:0 auto 12px;height:30px;padding:0 28px;line-height:28px;
  border:1px solid rgba(200,165,98,.62);border-radius:2px;
  background:${ADV_TAG_STAR} left 10px center/9px 9px no-repeat,${ADV_TAG_STAR} right 10px center/9px 9px no-repeat,#1d293a;
  box-shadow:inset 0 0 0 2px #1d293a,inset 0 0 0 3px rgba(200,165,98,.24);
  align-items:center;gap:7px;color:#f4ead4;font-size:13px;letter-spacing:.24em;white-space:nowrap;
}
:root[data-skin="adventure"] .cast p{color:var(--cast-ink);font-size:var(--fs);text-wrap:pretty}

/* 选项：高清矢量古铜卷草导航铭牌（彻底去除旧 choice-active.png） */
:root[data-skin="adventure"] .choices{gap:10px;padding-left:0;justify-content:center;margin:calc(var(--gap-block) - 6px) 0 calc(var(--gap-block) - var(--gap) - 4px)}
:root[data-skin="adventure"] .opt{
  position:relative;border:0;border-radius:2px;min-height:38px;padding:8px 36px;font-size:14px;letter-spacing:.08em;color:#ece2cc;
  background:var(--adv-orn-l) left 8px center/20px 17px no-repeat,linear-gradient(180deg,#202c3e,#182231);
  box-shadow:inset 0 0 0 1px rgba(200,165,98,.46),inset 0 0 0 3px #1c2738,inset 0 0 0 4px rgba(200,165,98,.18);
  transition:background .18s,color .18s,box-shadow .18s,transform .15s;
}
:root[data-skin="adventure"] .opt::after{content:"";position:absolute;right:8px;top:50%;width:20px;height:17px;margin-top:-8.5px;background:var(--adv-orn-l) center/contain no-repeat;transform:scaleX(-1);opacity:.80;pointer-events:none}
:root[data-skin="adventure"] .choices.live .opt:hover{
  background:var(--adv-orn-l) left 8px center/20px 17px no-repeat,linear-gradient(180deg,#28374d,#1f2b3e);
  box-shadow:inset 0 0 0 1px rgba(218,188,128,.82),inset 0 0 0 3px #233045,inset 0 0 0 4px rgba(218,188,128,.30);color:#fcf5e4;transform:translateY(-1px);
}
:root[data-skin="adventure"] .opt.on{
  background:var(--adv-orn-dark) left 8px center/20px 17px no-repeat,linear-gradient(180deg,#d1b478,#b79658);
  box-shadow:inset 0 0 0 1px rgba(250,238,208,.72),inset 0 0 0 3px #c2a265,inset 0 0 0 4px rgba(24,34,48,.28),0 4px 14px rgba(0,0,0,.35);
  color:#161f2b;font-weight:600;
}
:root[data-skin="adventure"] .opt.on::after{background:var(--adv-orn-dark) center/contain no-repeat;opacity:.88}
:root[data-skin="adventure"] .choices.done .opt:not(.on){opacity:.48}

@media (prefers-reduced-motion:reduce){
  :root[data-skin="adventure"] .card,:root[data-skin="adventure"] .card .dots i,:root[data-skin="adventure"] .card.busy::before,:root[data-skin="adventure"] .card.busy::after{animation:none!important}
}
`;

var NUM = ['零', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
export const text = {
    scene: '旅途见闻',
    busy: function (t) {
        var s = String(t || '').trim();
        return s ? '信鸽还在路上 · ' + s : '信鸽还在路上';
    },
    time: function (t) {
        var m = /^(\d+)小时后$/.exec(t);
        if (m) {
            var n = +m[1];
            return '隔了' + (NUM[n] || n) + '个小时，下一封才到';
        }
        return t;
    },
    noise1: '信纸洇了一块',
    noise2: '信角沾了水渍',
    draft: '信笺回归了原处',
    recall: '刚才那行字被墨迹涂掉了',
};
