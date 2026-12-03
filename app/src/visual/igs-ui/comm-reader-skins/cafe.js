// 通讯模式皮肤「cafe」的样式，原样取自效果图 skins/cafe.css；字体由 IGS 全局已注册的家族提供，素材用 __IGS_ASSET__ 占位符（用前过 resolveSkinAssetUrls）。
export const css = `/* 省略号单独走中文字形 */
@font-face{font-family:"CafeEllipsis";src:local("SimSun"),local("宋体"),local("PingFang SC"),local("Noto Sans CJK SC"),local("Source Han Sans SC"),local("Noto Sans SC");unicode-range:U+2026,U+22EF}
/* ========== 现代·植物咖啡 · 第三轮 ==========
   媒介：咖啡馆里一张来回传的留言信纸。消息是对方在纸上一行一行写下来的字。
   组织：C 整屏面板。整个 .app 是一张奶白信纸（原皮 dialog.png 九宫格拉成整块，右下角那枝小叶留着），
         消息没有框，是纸上的横格行：行高 26px，每行底下一条极淡的格线，行首一片小叶。
   强调色只有一个：植物绿 #8fc25a（选中的回复、写好待发时的发送键）。 */
:root[data-skin="cafe"]{
  --bg-a:#5b504b;--bg-b:#5b504b;--bg-glow:transparent;--dim:transparent;
  --paper:#f6f1eb;--paper-2:#ece3d8;--paper-3:#e3d8ca;--rule:#e6dccf;
  --pencil:#6f605a;--mark:#b9aaa0;--leaf:#8fc25a;
  --bar:#fbf8f4;--bar-line:#e3d8ca;--ink:#3a2c2c;--sub:#6f605a;
  --card:transparent;--card-ink:#3a2c2c;--card-dim:transparent;--card-dim-ink:#6f605a;
  --narr-ink:#5e504b;--noise-ink:#6f605a;--muted:#6f605a;
  --btn:#ece3d8;--btn-ink:#3a2c2c;--btn-line:transparent;--btn-hover:#e3d8ca;
  --btn-on:#8fc25a;--btn-on-ink:#1d2a10;
  --btn-off:transparent;--btn-off-ink:#9a8b84;--btn-off-line:transparent;
  --flash:#dcecc6;
  --cast-line:transparent;--cast-ink:#3a2c2c;
  --scene-sky:#5b504b;--scene-tower:#564b46;--scene-glow:#564b46;--scene-op:1;
  --font:"CafeEllipsis","LXGW WenKai Lite","Quicksand","Source Han Sans CN","Microsoft YaHei",sans-serif;
  --font-sys:"CafeEllipsis","LXGW WenKai Lite","Quicksand","Microsoft YaHei",sans-serif;
  --radius:0;--card-pad:0 0 0 22px;--card-bd:0px;--gap:0px;--gap-block:22px;--time-gap:20px;
  --lh:1.7;--ls:.03em;--fs:15px;--fs-s:13.5px;--fs-sys:12px;--col-w:580px;--edge:20px;
  --opt-radius:14px 4px 14px 4px;--opt-h:38px;--opt-gap:8px;--opt-pad:6px 16px;--opt-clip:none;
}

/* ---------- 背景：干净的暖棕灰实色，窗框与一盆龟背竹的剪影，边缘清楚，不模糊 ---------- */
:root[data-skin="cafe"] body{background:#5b504b}
:root[data-skin="cafe"] .stage{background:none}
:root[data-skin="cafe"] .stage::after{display:none}
:root[data-skin="cafe"] .scene{inset:0;filter:none;opacity:1;background:#5b504b}
:root[data-skin="cafe"] .scene i{background:#564b46}
/* 窗：只画窗框（四格），格内与墙同色 */
:root[data-skin="cafe"] .scene .t1{right:6%;bottom:30%;width:30%;height:48%;clip-path:none;
  background:linear-gradient(90deg,transparent calc(50% - 4px),#564b46 calc(50% - 4px) calc(50% + 4px),transparent 0),
    linear-gradient(0deg,transparent calc(45% - 4px),#564b46 calc(45% - 4px) calc(45% + 4px),transparent 0);
  box-shadow:inset 0 0 0 9px #564b46}
/* 龟背竹剪影 */
:root[data-skin="cafe"] .scene .t2{left:3%;bottom:0;width:28%;height:46%;
  clip-path:polygon(50% 100%,46% 62%,18% 72%,28% 40%,6% 32%,36% 22%,34% 0,54% 18%,72% 4%,66% 34%,94% 36%,72% 56%,88% 78%,56% 68%,54% 100%)}
:root[data-skin="cafe"] .scene .w{display:none}

/* ---------- 整张信纸：.app 本身 ---------- */
:root[data-skin="cafe"] .app{height:calc(100% - 20px);margin:10px auto;width:min(calc(100% - 20px),var(--col-w));
  border-image:url("__IGS_ASSET__plant-coffee/dialog.png__") 88 130 88 130 fill / 26px 38px / 0 stretch;
  border-radius:26px;background:var(--paper);box-shadow:0 3px 0 #463c38;padding:8px 4px 0}
:root[data-skin="cafe"] .scroll{padding:0 var(--edge);
  -webkit-mask:linear-gradient(180deg,transparent 0,#000 44px);mask:linear-gradient(180deg,transparent 0,#000 44px)}
:root[data-skin="cafe"] .list{padding:56px 0 14px}

/* ---------- 一行字：无框、通栏，横格线 + 行首小叶 ---------- */
:root[data-skin="cafe"] .card{background:repeating-linear-gradient(180deg,transparent 0 25px,var(--rule) 25px 26px);
  border:0;border-radius:0;padding:var(--card-pad);color:var(--card-ink);line-height:26px;font-size:var(--fs);letter-spacing:var(--ls)}
:root[data-skin="cafe"] .card::before{content:"";position:absolute;left:5px;top:9px;width:9px;height:9px;border-radius:0 100%;background:var(--mark)}
/* 出场：像笔迹一样从左往右写出来 */
:root[data-skin="cafe"] .card.pop,:root[data-skin="cafe"] .list>.card:last-child{animation:cafeWrite .55s cubic-bezier(.4,0,.3,1) both}
@keyframes cafeWrite{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}

/* 正在输入：笔尖在当前这一行上划出三笔 */
:root[data-skin="cafe"] .dots{gap:5px;padding:0;height:26px;align-items:center}
:root[data-skin="cafe"] .dots i{width:12px;height:2px;border-radius:2px;background:var(--ink);opacity:1;transform-origin:0 50%;animation:cafeStroke 1.5s ease-in-out infinite}
:root[data-skin="cafe"] .dots i:nth-child(2){animation-delay:.25s;width:8px}
:root[data-skin="cafe"] .dots i:nth-child(3){animation-delay:.5s;width:14px}
@keyframes cafeStroke{0%{transform:scaleX(0) rotate(-6deg);opacity:.8}35%,75%{transform:scaleX(1) rotate(-6deg);opacity:.8}100%{transform:scaleX(1) rotate(-6deg);opacity:0}}

/* 照片：夹在纸上的一张小相片，略歪 */
:root[data-skin="cafe"] .list>.card.photo{background:none;padding:10px 6px 8px 22px}
:root[data-skin="cafe"] .card.photo::before{display:none}
:root[data-skin="cafe"] .card.photo .pic{width:calc(100% - 6px);margin-left:6px;border-radius:2px;outline:6px solid #fffdf9;box-shadow:0 2px 0 6px #e0d4c6;transform:rotate(-1deg);
  background:linear-gradient(160deg,#c9bcb1 0%,#a5968e 60%,#857670 100%)}
:root[data-skin="cafe"] .pic::before{background:#5d4f4c}
:root[data-skin="cafe"] .pic::after{background:#fbefd2}
:root[data-skin="cafe"] .card.photo .cap{padding:14px 0 0;line-height:26px;background:repeating-linear-gradient(180deg,transparent 0 25px,var(--rule) 25px 26px) 0 14px/100% calc(100% - 14px) no-repeat}

/* ---------- 忙碌：对方把笔搁下了，纸上留一行铅笔小字 ---------- */
:root[data-skin="cafe"] .card.busy{align-self:stretch;display:flex;align-items:center;gap:8px;margin:14px 0 0;padding:0 0 0 22px;height:26px;background:none;position:relative;
  color:var(--pencil);font-size:var(--fs-sys);letter-spacing:.1em}
:root[data-skin="cafe"] .card.busy::before{position:absolute;left:1px;top:4px;width:18px;height:18px;flex:none;border-radius:0;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236f605a' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 20h7'/%3E%3Cpath d='M7 16L18 5l2.5 2.5L9.5 18.5 6 19z'/%3E%3C/svg%3E") center/contain no-repeat}

/* ---------- 时间条：空一行，靠右写一个时间，前面一小截随手的波线 ---------- */
:root[data-skin="cafe"] .time{justify-content:center;gap:8px;margin:var(--time-gap) 0 6px;color:var(--pencil);letter-spacing:.08em}
:root[data-skin="cafe"] .time.mk::before{flex:none;width:30px;height:8px;opacity:1;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 8' fill='none'%3E%3Cpath d='M1 5c3-3 5-3 7 0s4 3 7 0 5-3 7 0 4 2 7-1' stroke='%23a3938b' stroke-width='1.3' stroke-linecap='round'/%3E%3C/svg%3E") center/contain no-repeat}
:root[data-skin="cafe"] .time.mk::after{display:none}

/* 撤回：一行被笔涂掉 */
:root[data-skin="cafe"] .recall{display:flex;align-items:center;gap:8px;margin:0;padding-left:22px;height:26px;font-size:0;
  background:repeating-linear-gradient(180deg,transparent 0 25px,var(--rule) 25px 26px)}
:root[data-skin="cafe"] .recall::before{content:"";width:64px;height:12px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 12' fill='none'%3E%3Cpath d='M2 7c6-4 9 3 15-1s9 3 15-1 9 3 15-1 9 3 15-1M3 5c7 3 12-3 19 1s12-3 19 1 12-3 20 0' stroke='%233a2c2c' stroke-opacity='.7' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E") center/contain no-repeat}
:root[data-skin="cafe"] .recall::after{content:"涂掉了一行";font-size:var(--fs-sys);color:var(--pencil);letter-spacing:.08em}

/* ---------- 旁白杂音：纸上被咖啡洇开的几行 ---------- */
:root[data-skin="cafe"] .noise,:root[data-skin="cafe"] .narr{margin:8px 0 4px;padding-left:22px}
:root[data-skin="cafe"] .noise>button{position:relative;gap:8px;letter-spacing:.06em;color:var(--pencil)}
:root[data-skin="cafe"] .noise>button::before{content:"";position:absolute;left:-19px;top:calc(50% - 6.5px);width:13px;height:13px;border-radius:50%;box-shadow:inset 0 0 0 2px #c8b4a2}
:root[data-skin="cafe"] .noise .raw,:root[data-skin="cafe"] .narr{color:var(--narr-ink);font-size:var(--fs-s);line-height:24px;text-wrap:pretty}
:root[data-skin="cafe"] .narr{padding-right:0}

:root[data-skin="cafe"] .noise{padding:0}
:root[data-skin="cafe"] .noise>button{justify-content:center;width:100%}
:root[data-skin="cafe"] .noise>button::before{position:static;flex:none}
:root[data-skin="cafe"] .noise .raw{text-align:center}

/* 草稿：写了又划掉的一行 */
:root[data-skin="cafe"] .hes{align-self:stretch;max-width:none;text-align:left;margin:8px 0 4px;padding-left:22px}
:root[data-skin="cafe"] .hes button{position:relative;padding:0;border-radius:0;gap:8px;color:var(--pencil);font-size:var(--fs-sys);letter-spacing:.06em}
:root[data-skin="cafe"] .hes button:hover{background:none;color:var(--ink)}
:root[data-skin="cafe"] .hes button span{display:none}
:root[data-skin="cafe"] .hes button::after{content:"有一行写了又划掉";text-decoration:line-through;text-decoration-color:var(--pencil);text-decoration-thickness:1.5px}
:root[data-skin="cafe"] .hes button i{display:none;position:absolute;left:-19px;top:calc(50% - 1px);width:13px;height:2px;border-radius:1px;background:var(--pencil);transform:rotate(-8deg)}
:root[data-skin="cafe"] .hes button i b{display:none}
:root[data-skin="cafe"] .hes .raw{padding:2px 0 0;color:var(--narr-ink);opacity:1;text-decoration-color:#3a2c2c;text-decoration-thickness:1.5px}

/* ---------- 场景播报：信纸上一段换了笔的描写，浅一级的纸底，不加框线 ---------- */
:root[data-skin="cafe"] .cast{position:relative;margin:16px 0 10px;padding:12px 16px 14px 22px;border:0;border-radius:4px 16px 4px 16px;background:var(--paper-2)}
:root[data-skin="cafe"] .cast b{display:flex;align-items:center;gap:6px;margin:0 0 6px;text-align:left;color:var(--pencil);font-size:var(--fs-sys);letter-spacing:.24em}
:root[data-skin="cafe"] .cast b::before{content:"";position:absolute;left:5px;top:16px;width:9px;height:9px;border-radius:0 100%;background:var(--mark)}
:root[data-skin="cafe"] .cast p{color:var(--cast-ink);font-size:var(--fs);line-height:26px}

/* ---------- 回复：叶形签条，靠左跟着正文起笔位置；选中植物绿实底 ---------- */
:root[data-skin="cafe"] .choices{flex-direction:column;align-items:stretch;padding:0;margin:16px 0 18px}
:root[data-skin="cafe"] .opt{display:flex;justify-content:center;text-align:center;align-items:center;gap:6px;border:0;font-size:14px;letter-spacing:.05em;transition:background .2s,color .2s}
:root[data-skin="cafe"] .opt.on{font-weight:600}
:root[data-skin="cafe"] .opt.on::before{content:"";width:12px;height:12px;flex:none;margin-left:-2px;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M5 19C5 9 11 4 20 4c0 9-5 15-15 15z' fill='%23f6f1eb' stroke='%231d2a10' stroke-width='2' stroke-linejoin='round'/%3E%3Cpath d='M5 19L14 10' stroke='%231d2a10' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E") center/contain no-repeat}
:root[data-skin="cafe"] .choices.done .opt:not(.on){padding-left:6px;padding-right:6px}

/* ---------- 底栏：纸的最后一行空格线，留给自己写 ---------- */
:root[data-skin="cafe"] .foot{background:none;border-top:0;padding:8px var(--edge) 22px}
:root[data-skin="cafe"] .input{gap:10px}
:root[data-skin="cafe"] .input div{height:40px;padding:0 4px 0 22px;border-radius:0;background:none;color:var(--pencil);box-shadow:inset 0 -1.5px 0 #b9aaa0;font-size:14.5px}
:root[data-skin="cafe"] .input div.has{color:var(--ink)}
:root[data-skin="cafe"] .draft.flash{animation:cafeDraft .9s ease-out}
@keyframes cafeDraft{0%{background:var(--flash)}100%{background:transparent}}
:root[data-skin="cafe"] .send{width:40px;height:40px;border-radius:14px 4px 14px 4px;background:var(--paper-2);color:var(--ink);transition:background .2s,color .2s}
:root[data-skin="cafe"] .draft.has+.send{background:var(--leaf);color:var(--btn-on-ink)}
:root[data-skin="cafe"] .gear{top:14px;right:16px;border-radius:4px 12px 4px 12px;background:var(--paper-2);color:var(--ink)}
:root[data-skin="cafe"] .gear:hover,:root[data-skin="cafe"] .gear[aria-expanded="true"]{background:var(--paper-3);color:var(--ink)}
:root[data-skin="cafe"] .menu{top:52px;right:16px;border-radius:6px 16px 6px 16px;background:#fbf8f4;border:0;box-shadow:0 2px 0 #d9ccbd,0 10px 24px rgba(58,44,44,.18)}
:root[data-skin="cafe"] .menu p{color:var(--pencil)}
:root[data-skin="cafe"] .seg{background:var(--paper-2)}
:root[data-skin="cafe"] .seg button{color:var(--pencil)}
:root[data-skin="cafe"] .seg button[aria-pressed="true"]{background:var(--leaf);color:var(--btn-on-ink)}

/* ---------- 折叠键：纸角折起的一小块签条。收着写「摊开」，开着写「折起」，左上一个折角，浅纸底，无描边 ---------- */
:root[data-skin="cafe"] .noise>button svg{display:none}
:root[data-skin="cafe"] .noise>button::after,:root[data-skin="cafe"] .hes button::before{content:"摊开";order:3;display:inline-flex;align-items:center;height:20px;margin-left:2px;padding:0 8px 0 15px;
  border-radius:2px 8px 2px 8px;color:var(--pencil);font:500 11px/1 var(--font-sys);letter-spacing:.14em;
  background:linear-gradient(135deg,#cdbdac 0 8.5px,var(--paper-2) 8.5px) 0 0/100% 100% no-repeat,var(--paper-2);
  -webkit-mask:linear-gradient(135deg,transparent 0 4.5px,#000 4.5px);mask:linear-gradient(135deg,transparent 0 4.5px,#000 4.5px)}
:root[data-skin="cafe"] .noise.open>button::after,:root[data-skin="cafe"] .hes.open button::before{content:"折起"}
:root[data-skin="cafe"] .noise>button:hover::after,:root[data-skin="cafe"] .hes button:hover::before{color:var(--ink)}

@media (prefers-reduced-motion:reduce){
  :root[data-skin="cafe"] .dots i,:root[data-skin="cafe"] .card,:root[data-skin="cafe"] .draft.flash{animation:none!important}
  :root[data-skin="cafe"] .dots i{transform:none}
}
`;

export const text = {
  scene: '那边的样子',
  busy: function (t) {
    var s = String(t || '').trim();
    return s ? '先搁下笔了 · ' + s : '对方把笔搁下了，稍后接着写';
  },
  time: function (t) { return t; },
  noise1: '这几行被咖啡洇开了',
  noise2: '纸角沾了水，看不清楚',
  draft: '有一行写了又划掉',
  recall: '涂掉了一行'
};
