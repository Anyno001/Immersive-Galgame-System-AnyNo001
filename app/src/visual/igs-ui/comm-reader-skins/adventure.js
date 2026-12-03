// 通讯模式皮肤「adventure」的样式，原样取自效果图 skins/adventure.css；字体由 IGS 全局已注册的家族提供，素材用 __IGS_ASSET__ 占位符（用前过 resolveSkinAssetUrls）。
export const css = `/* 省略号单独走中文宋体字形，居中不贴底 */
@font-face{font-family:"AdvDots";src:local("SimSun"),local("Songti SC"),local("Source Han Serif SC"),local("Noto Serif CJK SC"),local("Microsoft YaHei");unicode-range:U+2026}

/* ========== 西欧冒险 · 第四轮 ==========
   第四轮：底色换深墨蓝衬暖色信纸；铜色降饱和往旧金靠；信纸花框缩小；选项横排缩小，
   只有选中项用雕花素材，其余是简洁铭牌；主左对齐线 = 信纸正文起点（边距+30px），
   旁白、杂音标题、草稿、选项组、照片都对齐到这条线，行首记号挂在线左侧。
   折叠键：信笺语言「展信 ▾ / 折回 ▴」，浅反白小底，不描边。
   媒介：信鸽送来的书信。每送达一次就是一封信——连着送到的几条合进同一张 dialog.png 信纸（A），
   一条一段，段首空两格；信末压一枚铜金火漆当落款。
   出场：新信从上往下展开，同一封里后续的段落像墨迹慢慢显出来。
   正在输入：信纸上一支鹅毛笔在写，笔后拖出一道墨线。
   忙碌：信鸽还在路上——小鸽子沿虚线航路飞。
   时间条：「隔了五个钟头，下一封才到」，写在铭牌上，两侧是细铜线。
   杂音：信纸被水洇了——一枚墨渍记号。
   背景：干净的深墨蓝实色，远山、林子、城堡剪影只比底色暗一档，不模糊、不打光。 */
:root[data-skin="adventure"]{
  --bg-a:#1b2230;--bg-b:#1b2230;--bg-glow:transparent;--dim:transparent;
  --bar:#141a25;--bar-line:#2e3646;--ink:#efe6d2;--sub:#cfc5ae;
  --card:#e4dccc;--card-ink:#33251b;--card-dim:transparent;--card-dim-ink:#e2d8c2;
  --narr-ink:#d6ccb6;--noise-ink:#cbbf9f;--muted:#aaa28d;
  --btn:#222a38;--btn-ink:#e6dcc4;--btn-line:#5f5a4a;--btn-hover:#2a3343;
  --btn-on:#bfa46c;--btn-on-ink:#1b2230;
  --btn-off:#222a38;--btn-off-ink:#7e7a6e;--btn-off-line:#222a38;
  --flash:#3a4458;--time-line:block;
  --acc:#bfa46c;--frame:#3f3632;--copper:#a8915f;--adv-gold:#bfa46c;--adv-line:30px;
  --font:"AdvDots","LXGW Neo ZhiSong","Source Han Serif CN","Songti SC",serif;
  --font-sys:"AdvDots","Cinzel","LXGW Neo ZhiSong","Source Han Serif CN",serif;
  --radius:0;--card-pad:15px 26px 16px;--card-bd:0px;--gap:14px;--lh:1.8;--ls:.03em;--fs:16px;--fs-s:14px;--fs-sys:12px;
  --cast-line:transparent;--cast-ink:#eadcc2;
  --scene-sky:#1b2230;--scene-tower:#161c28;--scene-glow:#1f2736;--scene-op:1;
  --col-w:540px;--gap-block:28px;--time-gap:22px;
  --opt-radius:0;--opt-h:34px;--opt-gap:10px;--opt-pad:0 16px;--opt-clip:none;
  --adv-paper:url("__IGS_ASSET__adventure-journey/dialog.png__");
}
:root[data-skin="adventure"] body{background:#1b2230}
:root[data-skin="adventure"] .stage{background:#1b2230}

/* ---------- 背景：实色底 + 清楚的暗剪影，不模糊、不打光 ---------- */
:root[data-skin="adventure"] .scene{filter:none;inset:0;opacity:1;background:var(--scene-sky)}
:root[data-skin="adventure"] .scene::before{content:"";position:absolute;left:0;right:0;bottom:0;height:52%;background:#181f2c;
  clip-path:polygon(0 58%,9% 40%,17% 52%,28% 24%,38% 50%,47% 36%,58% 56%,69% 28%,80% 48%,90% 32%,100% 50%,100% 100%,0 100%)}
:root[data-skin="adventure"] .scene .t1{right:8%;width:22%;height:50%;
  clip-path:polygon(0 100%,0 38%,5% 38%,5% 33%,12% 33%,12% 38%,18% 38%,18% 20%,23% 20%,23% 0,28% 12%,33% 0,33% 20%,38% 20%,38% 38%,55% 38%,55% 33%,62% 33%,62% 38%,70% 38%,70% 26%,76% 26%,76% 6%,82% 16%,88% 6%,88% 26%,94% 26%,94% 38%,100% 38%,100% 100%)}
:root[data-skin="adventure"] .scene .t2{left:-2%;width:46%;height:44%;
  clip-path:polygon(0 100%,0 46%,6% 18%,11% 46%,14% 34%,20% 4%,26% 38%,30% 30%,36% 8%,42% 42%,46% 36%,52% 20%,58% 56%,63% 48%,68% 66%,74% 100%)}
:root[data-skin="adventure"] .scene .w{display:none}

/* ---------- 书信：连着送到的几条拼成一张 dialog.png 信纸 ---------- */
:root[data-skin="adventure"] .card:not(.busy){align-self:stretch;max-width:none;min-width:0;padding:5px var(--adv-line);text-wrap:pretty;
  border:0 solid transparent;color:var(--card-ink);
  /* 信纸底用实色铺，花框只取 dialog.png 的边与角：几段拼起来没有接缝 */
  --adv-t:0px;--adv-b:0px;
  background:linear-gradient(#e3daca,#e3daca) no-repeat 4px var(--adv-t)/calc(100% - 8px) calc(100% - var(--adv-t) - var(--adv-b));
  border-image-source:var(--adv-paper);border-image-slice:44 48 44 48;border-image-width:0 16px 0 16px;border-image-repeat:stretch;
  filter:drop-shadow(0 3px 0 rgba(0,0,0,.38));animation:adv-ink .7s ease-out both}
/* 后续段落贴上一段，不留缝 */
:root[data-skin="adventure"] .card:not(.busy) + .card:not(.busy){margin-top:calc(-1 * var(--gap))}
/* 信头：一封信的第一段，带上沿花角，从上往下展开 */
:root[data-skin="adventure"] .card:not(.busy):not(.card:not(.busy) + *){padding-top:14px;border-image-width:15px 16px 0 16px;--adv-t:10px;
  animation:adv-unfold .5s cubic-bezier(.2,.7,.2,1) both}
/* 信尾：最后一段，带下沿花角和火漆落款 */
:root[data-skin="adventure"] .card:not(.busy):not(:has(+ .card:not(.busy))){padding-bottom:16px;border-image-width:0 16px 15px 16px;--adv-b:10px}
:root[data-skin="adventure"] .card:not(.busy):not(.card:not(.busy) + *):not(:has(+ .card:not(.busy))){border-image-width:15px 16px 15px 16px}
:root[data-skin="adventure"] .card:not(.busy):not(:has(+ .card:not(.busy)))::after{content:"";position:absolute;right:26px;bottom:-8px;width:21px;height:21px;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='-12 -12 24 24'%3E%3Cpath d='M0-11.4L3-10.6L5.6-11L7.6-8.9L10.4-7.6L10.6-4.6L11.6-1.8L10.4 1.2L10.8 4.3L8.6 6.6L7.5 9.5L4.5 10.4L1.7 11.8L-1.3 10.8L-4.3 11.4L-6.6 9.3L-9.5 8L-10.2 5L-11.6 2.1L-10.6-.9L-11.2-4L-9-6.4L-7.8-9.3L-4.8-10.3Z' fill='%23b89d64'/%3E%3Ccircle r='7.4' fill='none' stroke='%23665330' stroke-width='1'/%3E%3Cpath d='M0-5.6L1.3-1.3L5.6 0L1.3 1.3L0 5.6L-1.3 1.3L-5.6 0L-1.3-1.3Z' fill='%23665330'/%3E%3C/svg%3E") center/100% 100% no-repeat;
  filter:drop-shadow(0 1px 1px rgba(0,0,0,.35))}
@keyframes adv-unfold{from{clip-path:inset(-16px -16px 100% -16px);opacity:.5}to{clip-path:inset(-16px -16px -16px -16px);opacity:1}}
@keyframes adv-ink{from{color:rgba(51,37,27,0)}to{color:var(--card-ink)}}

/* 附在信里的画 */
:root[data-skin="adventure"] .list .card.photo{padding-left:var(--adv-line);padding-right:var(--adv-line)}
:root[data-skin="adventure"] .pic{border-radius:0;box-shadow:0 0 0 1px #8c7a55;background:linear-gradient(170deg,#7d8a96 0%,#4f5c6c 55%,#2c3442 100%)}
:root[data-skin="adventure"] .pic::before{background:#1f2633}
:root[data-skin="adventure"] .pic::after{background:#efe0bc}
:root[data-skin="adventure"] .cap{padding:8px 0 0;font-size:var(--fs-s);color:var(--card-ink)}

/* ---------- 正在输入：鹅毛笔在信纸上写，笔后拖出墨线 ---------- */
:root[data-skin="adventure"] .card .dots{position:relative;display:block;width:120px;height:28px;padding:0;margin:0}
:root[data-skin="adventure"] .card .dots i{position:absolute;display:block;border-radius:0;opacity:1;animation:none}
:root[data-skin="adventure"] .card .dots i:nth-child(1){left:0;top:-2px;width:22px;height:26px;z-index:1;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 22 26'%3E%3Cpath d='M2 25L5 17C8 9 13 3 21 1C19 8 15 14 7 19Z' fill='%23a8915f'/%3E%3Cpath d='M2 25L14 9' stroke='%233f3632' stroke-width='1.1' fill='none'/%3E%3C/svg%3E") center/100% 100% no-repeat;
  animation:adv-quill 2.4s ease-in-out infinite}
:root[data-skin="adventure"] .card .dots i:nth-child(2){left:2px;top:23px;width:96px;height:1.6px;background:#5a4030;transform-origin:left center;
  animation:adv-stroke 2.4s ease-in-out infinite}
:root[data-skin="adventure"] .card .dots i:nth-child(3){display:none}
@keyframes adv-quill{0%{transform:translateX(0) rotate(0)}12%{transform:translateX(10px) translateY(-2px) rotate(-4deg)}24%{transform:translateX(22px) rotate(2deg)}
  40%{transform:translateX(40px) translateY(-2px) rotate(-4deg)}58%{transform:translateX(64px) rotate(2deg)}72%,86%{transform:translateX(94px) rotate(0);opacity:1}100%{transform:translateX(94px);opacity:0}}
@keyframes adv-stroke{0%{transform:scaleX(0);opacity:1}72%,86%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}

/* ---------- 忙碌：信鸽还在路上 ---------- */
:root[data-skin="adventure"] .card.busy{position:relative;align-self:stretch;display:flex;align-items:center;justify-content:center;gap:10px;
  height:28px;margin:8px 0;padding:0;background:none;border-radius:0;
  color:var(--sub);font-size:var(--fs-sys);letter-spacing:.18em;white-space:nowrap}
:root[data-skin="adventure"] .card.busy::before,:root[data-skin="adventure"] .card.busy::after{content:"";flex:1;height:1.5px;max-width:120px;
  background:repeating-linear-gradient(90deg,#8a7e62 0 5px,transparent 5px 11px);background-size:22px 100%;animation:adv-route 1.6s linear infinite}
:root[data-skin="adventure"] .card.busy::before{
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 16'%3E%3Cpath d='M1 10.5C3.5 9.6 5.8 9.4 7.8 9.8L12.6 1.4C13.4.4 14.6.6 14.8 2L13.6 8.6C16.4 8.2 19 7.4 21 5.6C21.8 5 22.8 5.4 23 6.2L20.4 9.4C18.4 12.6 14 14 9.6 13.2L6.6 14.4L6.8 12.2C4.6 12.4 2.6 11.9 1 10.5Z' fill='%23bfa46c'/%3E%3C/svg%3E") right center/20px 14px no-repeat,
    repeating-linear-gradient(90deg,#8a7e62 0 5px,transparent 5px 11px) left center/calc(100% - 26px) 1.5px no-repeat;
  height:16px;animation:adv-bird 1.8s ease-in-out infinite}
@keyframes adv-route{to{background-position:22px 0}}
@keyframes adv-bird{0%,100%{background-position:right 0 center,left center}50%{background-position:right 0 top 1px,left center}}

/* ---------- 时间条：铭牌写「隔了几个钟头才到下一封」，两侧细铜线 ---------- */
:root[data-skin="adventure"] .time{position:relative;align-self:center;height:26px;padding:0 28px;line-height:26px;gap:0;
  border:0 solid transparent;border-image:url("__IGS_ASSET__adventure-journey/tag.png__") 0 56 fill/0 22px stretch;
  color:#eadfc6;letter-spacing:.12em;white-space:nowrap;filter:saturate(.6)}
:root[data-skin="adventure"] .time.mk::before,:root[data-skin="adventure"] .time.mk::after{position:absolute;top:50%;width:clamp(24px,14vw,110px);height:1px;opacity:1;flex:none;background:#6c6650}
:root[data-skin="adventure"] .time.mk::before{right:calc(100% + 8px)}
:root[data-skin="adventure"] .time.mk::after{left:calc(100% + 8px)}
:root[data-skin="adventure"] .recall{letter-spacing:.1em;color:var(--muted)}

/* ---------- 杂音：信纸被水洇了，一枚墨渍；墨渍挂在主对齐线左侧 ---------- */
:root[data-skin="adventure"] .noise{padding:0 0 0 var(--adv-line)}
:root[data-skin="adventure"] .noise>button{position:relative;letter-spacing:.14em;gap:0}
:root[data-skin="adventure"] .noise>button::before{content:"";position:absolute;left:-19px;top:50%;width:11px;height:11px;margin-top:-6px;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M6 .8C8 1 8.4 2.6 9.8 3.2C11.4 4 11.2 6 10.4 7.2C9.6 8.6 10 10.4 8 10.8C6.6 11.2 5.6 10.2 4.2 10.6C2.4 11 1.2 9.6 1.4 8C1.6 6.8.4 6 .9 4.6C1.4 3 2.8 3.2 3.6 2C4.2 1.2 4.8.7 6 .8Z' fill='%23cbbf9f'/%3E%3Ccircle cx='11' cy='1.6' r='.9' fill='%23cbbf9f'/%3E%3C/svg%3E") center/100% no-repeat}
:root[data-skin="adventure"] .noise .raw,:root[data-skin="adventure"] .narr{color:var(--narr-ink);text-wrap:pretty}
/* 窄屏：旁白字号略收、右侧借 6px，常见长度的一句能单行放下，不挤出孤字 */
:root[data-skin="adventure"] .noise .raw,:root[data-skin="adventure"] .narr{margin-right:-6px;font-size:13.5px;letter-spacing:.01em}
:root[data-skin="adventure"] .narr{padding:2px 0 2px var(--adv-line)}
/* 折叠键：信笺语言，收起时「展信 ▾」，展开后「折回 ▴」；浅反白小底，不描边，点击区仍是整行按钮 */
:root[data-skin="adventure"] .noise>button svg{display:none}
:root[data-skin="adventure"] .noise>button::after,:root[data-skin="adventure"] .hes button::after{content:"展信 ▾";margin-left:10px;padding:4px 7px 4px 8px;
  background:rgba(239,230,210,.1);color:#d9c792;font:500 10.5px/1 var(--font);letter-spacing:.14em;white-space:nowrap}
:root[data-skin="adventure"] .noise.open>button::after,:root[data-skin="adventure"] .hes.open button::after{content:"折回 ▴"}
:root[data-skin="adventure"] .noise.opts .raw{margin-left:calc(-1 * var(--adv-line));margin-right:0}

/* 草稿：不再居中，和正文同一条线；菱形三点挂在线左侧 */
:root[data-skin="adventure"] .hes{align-self:stretch;max-width:none;text-align:left;padding-left:var(--adv-line)}
:root[data-skin="adventure"] .hes button{position:relative;padding:0;border-radius:0;color:var(--muted)}
:root[data-skin="adventure"] .hes button:hover{background:none;color:var(--sub)}
:root[data-skin="adventure"] .hes button i{position:absolute;left:-23px;top:50%;margin-top:-2px;gap:3px}
:root[data-skin="adventure"] .hes button i b{width:3px;height:3px;border-radius:0;transform:rotate(45deg);background:var(--adv-gold);opacity:1}
:root[data-skin="adventure"] .hes .raw{padding:2px 0 4px;text-wrap:pretty}

/* ---------- 场景播报：旅途见闻，不进信纸，铭牌标题居中 + 浅色正文对齐主线 ---------- */
:root[data-skin="adventure"] .cast{position:relative;margin:calc(var(--time-gap) + 2px) 0 var(--time-gap);padding:0 var(--adv-line);border:0}
:root[data-skin="adventure"] .cast b{display:flex;width:max-content;margin:0 auto 12px;height:30px;padding:0 34px;line-height:30px;
  border:0 solid transparent;border-image:url("__IGS_ASSET__adventure-journey/name.png__") 0 60 fill/0 26px stretch;
  align-items:center;gap:7px;color:#eadfc6;font-size:13px;letter-spacing:.24em;white-space:nowrap;filter:saturate(.6)}
:root[data-skin="adventure"] .cast p{color:var(--cast-ink);font-size:var(--fs);text-wrap:pretty}

/* ---------- 选项：横排、小号，左缘对齐主线。未选是简洁铭牌（墨蓝底 + 旧金细双线），
   只有选中项用素材雕花，雕花两端挂在铭牌外 ---------- */
:root[data-skin="adventure"] .choices{justify-content:flex-start;padding-left:var(--adv-line);margin:calc(var(--gap-block) - 6px) 0 calc(var(--gap-block) - var(--gap) - 4px)}
:root[data-skin="adventure"] .opt{box-sizing:border-box;border:0;background:#212938;color:#e2d8c0;font-size:13.5px;letter-spacing:.1em;
  box-shadow:inset 0 0 0 1px #6f6650,inset 0 0 0 3px #212938,inset 0 0 0 4px rgba(191,164,108,.28)}
:root[data-skin="adventure"] .choices.live .opt:hover{background:#2a3344;color:#f3ead4;
  box-shadow:inset 0 0 0 1px #a8915f,inset 0 0 0 3px #2a3344,inset 0 0 0 4px rgba(191,164,108,.4)}
:root[data-skin="adventure"] .opt.on{position:relative;margin:0 26px;padding:0 18px;background:transparent;box-shadow:none;color:#fbf3df;font-weight:600;text-shadow:0 1px 1px rgba(0,0,0,.45);
  border-image:url("__IGS_ASSET__adventure-journey/choice-active.png__") 24 80 24 80 fill/12px 40px 12px 40px/0 26px stretch;
  filter:saturate(.7) hue-rotate(4deg) brightness(1.03)}
:root[data-skin="adventure"] .choices.done .opt:not(.on){background:#1e2532;color:#8a8574;
  box-shadow:inset 0 0 0 1px #3c4252,inset 0 0 0 3px #1e2532,inset 0 0 0 4px rgba(191,164,108,.12)}

/* ---------- 底栏：铭牌输入框 + 菱形按钮 ---------- */
:root[data-skin="adventure"] .foot{background:#141a25;border-top:1px solid var(--bar-line)}
:root[data-skin="adventure"] .input{gap:14px}
:root[data-skin="adventure"] .input div{height:40px;padding:0 40px;border-radius:0;background:none;border:0 solid transparent;
  border-image:url("__IGS_ASSET__adventure-journey/name.png__") 0 60 fill/0 35px stretch;filter:saturate(.55);
  color:#cfc5ae;letter-spacing:.06em}
:root[data-skin="adventure"] .draft.has{color:#fbeed6}
:root[data-skin="adventure"] .draft.flash{animation:adv-flash .9s ease-out}
@keyframes adv-flash{0%{filter:brightness(1.45)}100%{filter:none}}
:root[data-skin="adventure"] .send{width:30px;height:30px;margin:0 6px;border-radius:0;transform:rotate(45deg);background:var(--acc);color:#1b2230;
  box-shadow:inset 0 0 0 1px #1b2230,inset 0 0 0 3px var(--acc),inset 0 0 0 4px rgba(27,34,48,.55)}
:root[data-skin="adventure"] .send svg{transform:rotate(-45deg);width:16px;height:16px}
:root[data-skin="adventure"] .gear{width:28px;height:28px;right:16px;top:14px;border-radius:0;transform:rotate(45deg);background:#1e2533;color:#e6d9b8;
  box-shadow:inset 0 0 0 1px #a8915f,inset 0 0 0 3px #1e2533,inset 0 0 0 4px rgba(191,164,108,.4),0 2px 6px rgba(0,0,0,.4)}
:root[data-skin="adventure"] .gear:hover,:root[data-skin="adventure"] .gear[aria-expanded="true"]{background:#2a3344;color:#f6ecd4}
:root[data-skin="adventure"] .gear svg{transform:rotate(-45deg);width:15px;height:15px}
:root[data-skin="adventure"] .menu{top:54px;border-radius:0;background:#1a2130;border:1px solid #6f6650;
  box-shadow:inset 0 0 0 3px #1a2130,inset 0 0 0 4px rgba(191,164,108,.35),0 8px 24px rgba(0,0,0,.45)}
:root[data-skin="adventure"] .menu p{color:var(--sub);letter-spacing:.1em}
:root[data-skin="adventure"] .seg{border-radius:0;background:#131924;box-shadow:inset 0 0 0 1px #3a4252}
:root[data-skin="adventure"] .seg button{border-radius:0;color:#cfc5ae}
:root[data-skin="adventure"] .seg button[aria-pressed="true"]{background:var(--acc);color:#1b2230;font-weight:600}

@media (prefers-reduced-motion:reduce){
  :root[data-skin="adventure"] .card,:root[data-skin="adventure"] .card .dots i,:root[data-skin="adventure"] .card.busy::before,:root[data-skin="adventure"] .card.busy::after,:root[data-skin="adventure"] .draft.flash{animation:none!important}
}
/* ===== v5 重塑：保留真实欧式卷草花纹与淡菱锦羊皮纸，统一高清矢量花框选项，配套深墨蓝烫金我方封笺 ===== */
:root[data-skin="adventure"]{
  --bg-a:#151c28;--bg-b:#1b2332;--bg-glow:#243046;--dim:transparent;
  --adv-orn-l:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 24' fill='none' stroke='%23bfa46c' stroke-width='1.15' stroke-linecap='round'%3E%3Cpath d='M26 12H10M10 12C6 12 4 9.2 6.4 7.2C8.6 5.4 11.4 7.8 9.6 10M10 12C6 12 4 14.8 6.4 16.8C8.6 18.6 11.4 16.2 9.6 14M22 12L17 7.5M22 12L17 16.5M2 12L5.5 9.5L9 12L5.5 14.5Z'/%3E%3C/svg%3E");
  --adv-orn-dark:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 24' fill='none' stroke='%231b2230' stroke-width='1.2' stroke-linecap='round'%3E%3Cpath d='M26 12H10M10 12C6 12 4 9.2 6.4 7.2C8.6 5.4 11.4 7.8 9.6 10M10 12C6 12 4 14.8 6.4 16.8C8.6 18.6 11.4 16.2 9.6 14M22 12L17 7.5M22 12L17 16.5M2 12L5.5 9.5L9 12L5.5 14.5Z'/%3E%3C/svg%3E");
  --adv-corner-gold:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28' fill='none' stroke='%23bfa46c' stroke-width='1.05' stroke-linecap='round'%3E%3Cpath d='M2 26V8C2 4.5 4.5 2 8 2H26M6 20C6 11 11 6 20 6M7 11C9.5 11 11 9.5 11 7C11 5.6 9.6 5 8.8 6C8 7 8.8 8.4 10 8.2'/%3E%3C/svg%3E");
  --adv-seal-inner:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='9' fill='%238c382c' opacity='.88'/%3E%3Ccircle cx='12' cy='12' r='6.5' fill='none' stroke='%23e8d2ae' stroke-width='.9' opacity='.75'/%3E%3Cpath d='M12 7.5L13.2 10.8L16.5 12L13.2 13.2L12 16.5L10.8 13.2L7.5 12L10.8 10.8Z' fill='%23e8d2ae' opacity='.85'/%3E%3C/svg%3E");
}
:root[data-skin="adventure"] .card:not(.busy):not(.me){
  background:transparent!important;border-image-source:var(--adv-paper)!important;border-image-slice:44 52 44 52 fill!important;
  border-image-width:0 24px 0 24px!important;border-image-repeat:stretch!important;padding:6px 32px!important;filter:none!important;
}
:root[data-skin="adventure"] .card:not(.busy):not(.me):not(.card:not(.busy):not(.me) + *){padding-top:18px!important;border-image-width:22px 24px 0 24px!important}
:root[data-skin="adventure"] .card:not(.busy):not(.me):not(:has(+ .card:not(.busy):not(.me))){padding-bottom:18px!important;border-image-width:0 24px 22px 24px!important;filter:drop-shadow(0 6px 12px rgba(0,0,0,.32))!important}
:root[data-skin="adventure"] .card:not(.busy):not(.me):not(.card:not(.busy):not(.me) + *):not(:has(+ .card:not(.busy):not(.me))){border-image-width:22px 24px 22px 24px!important;filter:drop-shadow(0 6px 12px rgba(0,0,0,.32))!important}
:root[data-skin="adventure"] .card:not(.busy):not(.me):not(:has(+ .card:not(.busy):not(.me)))::after{right:18px!important;bottom:10px!important;width:16px!important;height:16px!important;background:var(--adv-seal-inner) center/100% 100% no-repeat!important;filter:none!important}
:root[data-skin="adventure"] .card.me:not(.busy){
  border-image:none!important;border-radius:0!important;color:#efe6d4!important;padding:13px 26px!important;filter:none!important;
  background:var(--adv-corner-gold) left 5px top 5px/16px 16px no-repeat,linear-gradient(135deg,#1d2638 0%,#182030 100%)!important;
  box-shadow:inset 0 0 0 1px rgba(191,164,108,.45),inset 0 0 0 4px #1a2232,inset 0 0 0 5px rgba(191,164,108,.18),0 6px 16px rgba(0,0,0,.32)!important;
}
:root[data-skin="adventure"] .card.me:not(.busy)::after{display:none!important}
:root[data-skin="adventure"] .choices{gap:10px!important;padding-left:0!important;justify-content:center!important}
:root[data-skin="adventure"] .opt{
  position:relative;border:0!important;border-image:none!important;border-radius:0!important;min-height:38px!important;padding:8px 34px!important;font-size:14px!important;letter-spacing:.08em!important;color:#e8dfc8!important;filter:none!important;
  background:var(--adv-orn-l) left 7px center/20px 17px no-repeat,linear-gradient(180deg,#212a3b,#1a2231)!important;
  box-shadow:inset 0 0 0 1px rgba(191,164,108,.44),inset 0 0 0 3px #1d2536,inset 0 0 0 4px rgba(191,164,108,.16)!important;
}
:root[data-skin="adventure"] .opt::after{content:"";position:absolute;right:7px;top:50%;width:20px;height:17px;margin-top:-8.5px;background:var(--adv-orn-l) center/contain no-repeat;transform:scaleX(-1);opacity:.78;pointer-events:none}
:root[data-skin="adventure"] .choices.live .opt:hover{
  background:var(--adv-orn-l) left 7px center/20px 17px no-repeat,linear-gradient(180deg,#2a354a,#212b3d)!important;
  box-shadow:inset 0 0 0 1px rgba(214,186,126,.78),inset 0 0 0 3px #253044,inset 0 0 0 4px rgba(214,186,126,.28)!important;color:#fbf4e2!important;
}
:root[data-skin="adventure"] .opt.on{
  margin:0!important;
  background:var(--adv-orn-dark) left 7px center/20px 17px no-repeat,linear-gradient(180deg,#cbb17a,#b3965b)!important;
  box-shadow:inset 0 0 0 1px rgba(246,232,196,.65),inset 0 0 0 3px #bda166,inset 0 0 0 4px rgba(27,34,48,.28),0 4px 14px rgba(0,0,0,.35)!important;color:#181f2c!important;font-weight:600;
}
:root[data-skin="adventure"] .opt.on::after{background:var(--adv-orn-dark) center/contain no-repeat!important;opacity:.85}
:root[data-skin="adventure"] .choices.done .opt:not(.on){opacity:.48}
`;

  var NUM=['零','一','两','三','四','五','六','七','八','九','十','十一','十二'];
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
    recall: '刚才那行字被墨迹涂掉了'
  };
