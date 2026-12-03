// 通讯模式皮肤「wuxia」的样式，原样取自效果图 skins/wuxia.css；字体由 IGS 全局已注册的家族提供，素材用 __IGS_ASSET__ 占位符（用前过 resolveSkinAssetUrls）。
export const css = `/* ========== 水墨武侠 · 第四轮：以第二轮宣纸签条为底，连发合成一张纸签 ==========
   三层：中性墨黑底 #0f0f0f → 月白宣纸签 #e4e5e1（焦墨 #141414 字）→ 朱砂 #c8341f 只一方印。
   组织：对方连着说的几句落在同一张纸签上，一行一句；纸签左右是干净的直边，上下各一笔毛笔墨线。
   对齐：纸签、选项签的外沿对齐列边（0），纸上文字、选项文字、旁白、杂音、草稿、输入框文字对齐到同一条线（--wx-l）；
   时间条、撤回、忙碌明确居中。 */
:root[data-skin="wuxia"]{
  --wx-l:18px;
  --wx-ink:#141414;--wx-paper:#e4e5e1;--wx-paper-2:#d2d3cf;--wx-moon:#e6e7e4;--wx-moon-2:#c9cbc8;--wx-dan:#6e716f;--wx-zhu:#c8341f;
  --bg-a:#0f0f0f;--bg-b:#111111;--bg-glow:#111111;--dim:rgba(0,0,0,.1);
  --bar:#0a0a0a;--bar-line:#0a0a0a;--ink:#e6e7e4;--sub:#a6a9a7;
  --card:#e4e5e1;--card-ink:#141414;--card-dim:transparent;--card-dim-ink:#b4b7b5;
  --narr-ink:#bdc0be;--noise-ink:#a9acaa;--muted:#a9acaa;
  --btn:#232423;--btn-ink:#e6e7e4;--btn-line:transparent;--btn-hover:#343634;
  --btn-on:#e4e5e1;--btn-on-ink:#141414;
  --btn-off:#181918;--btn-off-ink:#7f8381;--btn-off-line:transparent;
  --flash:#3a3b3a;--time-line:block;
  --font:"LXGW Neo ZhiSong","Source Han Serif CN","Songti SC","SimSun",serif;
  --font-sys:"LXGW WenKai","KaiTi","STKaiti",serif;
  --radius:0px;--card-pad:3px var(--wx-l);--card-bd:0px;--gap:12px;--lh:1.75;--ls:.05em;--fs:15px;--fs-s:13.5px;--fs-sys:12.5px;
  --cast-line:transparent;--cast-ink:#e2e3e0;
  --scene-sky:#0f0f0f;--scene-tower:#0b0b0b;--scene-glow:#1e1f1e;--scene-op:1;
  --col-w:560px;--gap-block:26px;--time-gap:16px;
  --opt-radius:0px;--opt-h:40px;--opt-gap:10px;--opt-pad:9px 26px 9px var(--wx-l);
  --opt-clip:polygon(0 0,calc(100% - 13px) 0,100% 50%,calc(100% - 13px) 100%,0 100%);
}
:root[data-skin="wuxia"] .stage{background:none}

/* ---------- 背景：远山两层 + 塔 + 月，边缘清楚不模糊；只比天色亮一两阶，压得很暗很淡 ---------- */
:root[data-skin="wuxia"] .scene{inset:0;filter:none;background:var(--scene-sky)}
:root[data-skin="wuxia"] .scene::before{content:"";position:absolute;left:0;right:0;bottom:0;height:30%;background:#131313;
  clip-path:polygon(0 58%,8% 50%,16% 54%,27% 36%,36% 46%,45% 40%,56% 52%,68% 34%,78% 44%,89% 38%,100% 48%,100% 100%,0 100%)}
:root[data-skin="wuxia"] .scene::after{content:"";position:absolute;left:0;right:0;bottom:0;height:17%;background:#111111;
  clip-path:polygon(0 50%,13% 34%,26% 52%,39% 40%,52% 58%,64% 30%,77% 48%,90% 38%,100% 50%,100% 100%,0 100%)}
:root[data-skin="wuxia"] .scene .t2{display:none}
:root[data-skin="wuxia"] .scene .t1{right:13%;width:7%;height:30%;background:#0c0c0c;z-index:1;
  clip-path:polygon(50% 0,53% 8%,68% 13%,59% 16%,74% 27%,62% 29%,80% 42%,64% 44%,64% 100%,36% 100%,36% 44%,20% 42%,38% 29%,26% 27%,41% 16%,32% 13%,47% 8%)}
:root[data-skin="wuxia"] .scene .w{right:24%;bottom:auto;top:13%;width:min(7%,44px);height:auto;aspect-ratio:1;border-radius:50%;background:var(--scene-glow);opacity:1}

/* ---------- 消息：月白宣纸签条。连发的几句合成同一张，一行一句；左右直边，上下各一笔焦墨 ---------- */
:root[data-skin="wuxia"] .card:not(.busy){align-self:stretch;width:auto;max-width:none;
  background:var(--wx-fiber) 0 0/240px 240px,var(--wx-paper);color:var(--wx-ink);border-radius:0;text-wrap:pretty}
/* 同一张纸签：去掉相邻两句之间的间距 */
:root[data-skin="wuxia"] .card:not(.busy) + .card:not(.busy){margin-top:calc(var(--gap) * -1)}
/* 纸签首句留出上边墨线，末句留出下边墨线 */
:root[data-skin="wuxia"] .card:not(.busy):not(.card:not(.busy) + .card){padding-top:17px}
:root[data-skin="wuxia"] .card:not(.busy):not(:has(+ .card:not(.busy))){padding-bottom:17px}
:root[data-skin="wuxia"] .card:not(.busy)::before,:root[data-skin="wuxia"] .card:not(.busy)::after{content:"";position:absolute;height:6px;background:var(--wx-ink);pointer-events:none;
  -webkit-mask:var(--wx-lead) center/100% 100% no-repeat;mask:var(--wx-lead) center/100% 100% no-repeat}
/* 上边：圆头在左起笔；下边：圆头在右，反向收笔 */
:root[data-skin="wuxia"] .card:not(.busy)::before{top:4px;left:8px;right:10%}
:root[data-skin="wuxia"] .card:not(.busy)::after{bottom:4px;right:8px;left:16%;transform:scaleX(-1)}
:root[data-skin="wuxia"] .card:not(.busy).card + .card:not(.busy)::before,
:root[data-skin="wuxia"] .card:not(.busy):has(+ .card:not(.busy))::after{content:none}
:root[data-skin="wuxia"] .card.pop{animation:wx-unroll .42s cubic-bezier(.3,.7,.3,1) both}
@keyframes wx-unroll{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}

/* 图片：裱在纸签上的一幅小水墨，左沿对齐文字线 */
:root[data-skin="wuxia"] .list .card.photo{padding:17px var(--wx-l) 15px}
:root[data-skin="wuxia"] .pic{border-radius:0;background:linear-gradient(180deg,#eceeeb 0%,#d4d6d2 55%,#c0c2be 100%)}
:root[data-skin="wuxia"] .pic::before{height:58%;background:linear-gradient(180deg,#303231 0%,#4d504e 55%,rgba(150,153,150,.4) 100%);
  clip-path:polygon(0 70%,12% 38%,22% 52%,38% 8%,50% 40%,60% 26%,74% 58%,86% 34%,100% 50%,100% 100%,0 100%)}
:root[data-skin="wuxia"] .pic::after{background:transparent;box-shadow:inset 0 0 0 1.5px #858886;width:11%;right:16%;top:12%}
:root[data-skin="wuxia"] .cap{padding:10px 0 0;font-family:var(--font-sys)}

/* 正在输入：纸签上三点墨滴依次晕开 */
:root[data-skin="wuxia"] .dots{gap:9px;padding:8px 0}
:root[data-skin="wuxia"] .dots i{width:8px;height:8px;background:var(--wx-ink);opacity:.9;border-radius:52% 48% 55% 45%/58% 50% 50% 42%;animation:wx-bleed 1.8s ease-out infinite}
:root[data-skin="wuxia"] .dots i:nth-child(2){animation-delay:.3s}
:root[data-skin="wuxia"] .dots i:nth-child(3){animation-delay:.6s}
@keyframes wx-bleed{0%{opacity:0;transform:scale(.3)}18%{opacity:.95;transform:scale(1)}100%{opacity:0;transform:scale(1.7)}}

/* 忙碌：气息远去。居中一行字，后面一笔越收越细的淡墨 */
:root[data-skin="wuxia"] .list .card.busy{align-self:center;display:flex;align-items:center;gap:14px;padding:6px 0;margin:6px 0;background:none;
  font-family:var(--font-sys);font-size:13px;letter-spacing:.3em;color:#b4b7b5}
:root[data-skin="wuxia"] .card.busy::after{content:"";width:72px;height:5px;background:var(--wx-dan);
  -webkit-mask:var(--wx-lead) center/100% 100% no-repeat,linear-gradient(90deg,#000,transparent);mask:var(--wx-lead) center/100% 100% no-repeat,linear-gradient(90deg,#000,transparent);
  -webkit-mask-composite:source-in;mask-composite:intersect}

/* ---------- 时间条：一笔墨线中间断开，断口写时辰（居中） ---------- */
:root[data-skin="wuxia"] .time{gap:14px;color:#b9bcba;letter-spacing:.28em;font-size:13px}
:root[data-skin="wuxia"] .time::before,:root[data-skin="wuxia"] .time::after{height:6px;opacity:1;background:#7a7d7b}
:root[data-skin="wuxia"] .time::before{-webkit-mask:var(--wx-head) center/100% 100% no-repeat;mask:var(--wx-head) center/100% 100% no-repeat}
:root[data-skin="wuxia"] .time::after{-webkit-mask:var(--wx-tail) center/100% 100% no-repeat;mask:var(--wx-tail) center/100% 100% no-repeat}
:root[data-skin="wuxia"] .recall{letter-spacing:.2em;font-family:var(--font-sys);color:var(--muted)}

/* ---------- 杂音、旁白原文、草稿：文字都落在 --wx-l 这条线上 ---------- */
:root[data-skin="wuxia"] .noise{padding:0 4px 0 var(--wx-l)}
:root[data-skin="wuxia"] .noise>button{gap:10px;letter-spacing:.16em;color:var(--noise-ink)}
:root[data-skin="wuxia"] .noise .raw,:root[data-skin="wuxia"] .narr{font-family:var(--font-sys);color:var(--narr-ink);text-wrap:pretty}
:root[data-skin="wuxia"] .narr{padding:2px 4px 2px var(--wx-l)}
:root[data-skin="wuxia"] .hes{align-self:stretch;max-width:none;text-align:left;padding:0 var(--wx-l)}
:root[data-skin="wuxia"] .hes button{gap:10px;padding:0;border-radius:0;letter-spacing:.12em;font-family:var(--font-sys);color:var(--muted)}
:root[data-skin="wuxia"] .hes button:hover{background:none;color:var(--wx-moon)}
:root[data-skin="wuxia"] .hes button i{display:none}
:root[data-skin="wuxia"] .hes .raw{padding:2px 0 4px;font-family:var(--font-sys);color:#aeb1af;text-wrap:pretty}

/* 折叠键：一枚小签条，右端削尖，和选项签同一个形；浅月白反白小底，不描边。
   杂音：收起「细听」、展开「收声」；草稿：收起「展看」、展开「收起」 */
:root[data-skin="wuxia"] .noise>button svg{display:none}
:root[data-skin="wuxia"] .noise>button::after,:root[data-skin="wuxia"] .hes button::after{content:"细听";display:inline-block;padding:4px 13px 4px 8px;
  background:rgba(228,229,225,.13);color:#d9dad7;font:400 11px/1 var(--font-sys);letter-spacing:.24em;
  clip-path:polygon(0 0,calc(100% - 6px) 0,100% 50%,calc(100% - 6px) 100%,0 100%);transition:background .2s,color .2s}
:root[data-skin="wuxia"] .noise.open>button::after{content:"收声"}
:root[data-skin="wuxia"] .hes button::after{content:"展看"}
:root[data-skin="wuxia"] .hes.open button::after{content:"收起"}
:root[data-skin="wuxia"] .noise>button:hover::after,:root[data-skin="wuxia"] .hes button:hover::after{background:var(--wx-paper);color:var(--wx-ink)}

/* ---------- 场景播报：一段水墨长卷。上下两笔月白粗墨，左上贴一张纸题签 ---------- */
:root[data-skin="wuxia"] .cast{position:relative;border:0;padding:30px var(--wx-l) 26px;margin:calc(var(--time-gap) + 6px) 0;background:#171717}
:root[data-skin="wuxia"] .cast::before,:root[data-skin="wuxia"] .cast::after{content:"";position:absolute;left:-4px;right:-4px;height:9px;background:#c9cbc8;pointer-events:none;
  -webkit-mask:var(--wx-lead) center/100% 100% no-repeat;mask:var(--wx-lead) center/100% 100% no-repeat}
:root[data-skin="wuxia"] .cast::before{top:-4px}
:root[data-skin="wuxia"] .cast::after{bottom:-4px;transform:scaleX(-1)}
:root[data-skin="wuxia"] .cast b{display:table;margin:0 0 14px calc(var(--wx-l) * -1);padding:4px 20px 4px var(--wx-l);letter-spacing:.4em;font-size:13px;color:var(--wx-ink);
  background:var(--wx-paper);clip-path:polygon(0 0,calc(100% - 9px) 0,100% 50%,calc(100% - 9px) 100%,0 100%)}
:root[data-skin="wuxia"] .cast p{font-size:15.5px;color:var(--cast-ink);text-wrap:pretty}

/* ---------- 选项：竹签，右端削尖。签身外沿对齐纸签外沿，签上文字对齐纸上文字 ---------- */
:root[data-skin="wuxia"] .choices{justify-content:flex-start}
:root[data-skin="wuxia"] .opt{position:relative;font-family:var(--font);font-size:14.5px;letter-spacing:.1em;border:0;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.08),inset 0 -1px 0 rgba(0,0,0,.35);
  transition:background .2s,color .2s,transform .2s}
:root[data-skin="wuxia"] .choices.live .opt:hover{background:var(--btn-hover);color:#fff;transform:translateY(-2px)}
:root[data-skin="wuxia"] .opt.on{box-shadow:none}
:root[data-skin="wuxia"] .choices.done .opt:not(.on){box-shadow:none}
/* 全幅唯一一方朱印：最近一次选中的那支签 */
:root[data-skin="wuxia"] .choices.done:not(:has(~ .choices.done)) .opt.on{padding-right:50px}
:root[data-skin="wuxia"] .choices.done:not(:has(~ .choices.done)) .opt.on::after{content:"诺";position:absolute;right:17px;top:50%;width:24px;height:24px;margin-top:-12px;
  display:grid;place-items:center;background:var(--wx-zhu);color:var(--wx-paper);font-family:var(--font-sys);font-size:15px;line-height:1;letter-spacing:0;transform:rotate(-4deg);
  -webkit-mask:var(--wx-seal) center/100% 100% no-repeat;mask:var(--wx-seal) center/100% 100% no-repeat}

/* ---------- 设置：一张下垂的小纸签；菜单是一页宣纸 ---------- */
:root[data-skin="wuxia"] .gear{width:30px;height:38px;top:6px;border-radius:0;background:var(--wx-paper);color:var(--wx-ink);padding-bottom:6px;
  clip-path:polygon(0 0,100% 0,100% 78%,50% 100%,0 78%)}
:root[data-skin="wuxia"] .gear:hover,:root[data-skin="wuxia"] .gear[aria-expanded="true"]{background:#fff;color:var(--wx-ink)}
:root[data-skin="wuxia"] .menu{border-radius:0;border:0;background:var(--wx-fiber) 0 0/240px 240px,var(--wx-paper);color:var(--wx-ink);padding:16px 14px 14px;box-shadow:0 10px 28px rgba(0,0,0,.5)}
:root[data-skin="wuxia"] .menu p{color:#3d3f3e;font-family:var(--font-sys);letter-spacing:.2em}
:root[data-skin="wuxia"] .seg{border-radius:0;background:var(--wx-paper-2)}
:root[data-skin="wuxia"] .seg button{border-radius:0;color:#3d3f3e;font-family:var(--font-sys)}
:root[data-skin="wuxia"] .seg button[aria-pressed="true"]{background:var(--wx-ink);color:var(--wx-paper)}

/* ---------- 底栏：输入处是一笔落墨线，文字对齐 --wx-l；送出键是纸签上一支笔 ---------- */
:root[data-skin="wuxia"] .foot{border-top:0;background:var(--bar)}
:root[data-skin="wuxia"] .input{gap:12px}
:root[data-skin="wuxia"] .input div{border-radius:0;padding:0 6px 2px var(--wx-l);background:var(--wx-lead-moon) left bottom 3px/100% 5px no-repeat;
  color:#a6a9a7;font-family:var(--font-sys);font-size:14.5px;letter-spacing:.08em}
:root[data-skin="wuxia"] .draft.has{color:var(--wx-moon)}
:root[data-skin="wuxia"] .send{width:40px;height:40px;border-radius:0;background:var(--wx-paper);color:var(--wx-ink);
  clip-path:polygon(7px 0,calc(100% - 7px) 0,100% 7px,100% calc(100% - 7px),calc(100% - 7px) 100%,7px 100%,0 calc(100% - 7px),0 7px)}
:root[data-skin="wuxia"] .send svg{display:none}
:root[data-skin="wuxia"] .send::before{content:"";width:20px;height:20px;background:var(--wx-ink);-webkit-mask:var(--wx-brush) center/contain no-repeat;mask:var(--wx-brush) center/contain no-repeat}
:root[data-skin="wuxia"] .send:hover{background:#fff}

@media (prefers-reduced-motion:reduce){
  :root[data-skin="wuxia"] .card.pop,:root[data-skin="wuxia"] .dots i{animation:none!important}
  :root[data-skin="wuxia"] .choices.live .opt:hover{transform:none}
}
`;

/* 水墨武侠（传音入密）：笔形与滤镜取自 IGS 源 wuxia-ink-svg.js（WX_LEAD 笔形、ROUGH/DRYH 飞白滤镜、WX_SEAL_MASK 印章毛边），在此烘成 data-URI 挂到变量上。 */
  var u = function (svg) { return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'; };
  var NS = "xmlns='http://www.w3.org/2000/svg'";
  var ROUGH = "<filter id='rough' x='-5%' y='-30%' width='110%' height='160%'><feTurbulence type='fractalNoise' baseFrequency='.03 .4' numOctaves='3' seed='5' result='n'/><feDisplacementMap in='SourceGraphic' in2='n' scale='7' xChannelSelector='R' yChannelSelector='G'/></filter>";
  var DRYH = "<filter id='dryh' x='-5%' y='-30%' width='110%' height='160%'><feTurbulence type='fractalNoise' baseFrequency='.03 .4' numOctaves='3' seed='5' result='n'/><feDisplacementMap in='SourceGraphic' in2='n' scale='7' xChannelSelector='R' yChannelSelector='G' result='rough'/><feTurbulence type='fractalNoise' baseFrequency='.004 .3' numOctaves='2' seed='21' result='s'/><feColorMatrix in='s' type='matrix' values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 4.3' result='streak'/><feComposite in='rough' in2='streak' operator='in'/></filter>";
  var SOLID = function (a, b) { return "<linearGradient id='solidL' x1='0' x2='1'><stop offset='0' stop-color='#fff'/><stop offset='" + a + "' stop-color='#fff'/><stop offset='" + b + "' stop-color='#fff' stop-opacity='0'/></linearGradient><mask id='mS' maskContentUnits='objectBoundingBox'><rect width='1' height='1' fill='url(#solidL)'/></mask>"; };
  var dry = function (vb, d, fill, a, b) {
    return u("<svg " + NS + " viewBox='" + vb + "' preserveAspectRatio='none'><defs>" + ROUGH + DRYH + SOLID(a, b) + "<path id='p' d='" + d + "' fill='" + fill + "'/></defs><use href='#p' filter='url(#dryh)'/><g mask='url(#mS)'><use href='#p' filter='url(#rough)'/></g></svg>");
  };
  /* 一笔：圆头起笔（左）→ 尖收（右），前四成实墨、后段飞白 */
  var LEAD = 'M2 5 C2 2.2 4.6 1 11 1.2 C120 2.4 260 3.6 418 4.8 C260 6 120 7.4 11 8.8 C4.6 9 2 7.8 2 5Z';
  /* 断笔前半：圆头起笔、到断处是平的枯笔 */
  var HEAD = 'M2 5 C2 2 4.6 .8 11 1 C140 1.6 300 2.4 418 3 L418 7.4 C300 7.8 140 8.4 11 9 C4.6 9.2 2 8 2 5Z';
  /* 断笔后半：断处细起、渐粗后尖收 */
  var TAIL = 'M2 4.6 C60 3.4 140 2.6 230 2.4 C320 2.4 380 3.6 418 5 C380 6.6 320 7.8 230 7.8 C140 7.6 60 6.4 2 5.4Z';
  var lead = dry('0 0 420 10', LEAD, '#fff', '.42', '.96');
  var leadMoon = dry('0 0 420 10', LEAD, '#6e716f', '.5', '1');
  var head = dry('0 0 420 10', HEAD, '#fff', '.55', '1.1');
  var tail = u("<svg " + NS + " viewBox='0 0 420 10' preserveAspectRatio='none'><defs>" + ROUGH + DRYH + "</defs><path d='" + TAIL + "' fill='#fff' filter='url(#dryh)'/><path d='" + TAIL + "' fill='#fff' filter='url(#rough)' opacity='.75'/></svg>");
  /* 宣纸纤维：极淡的长丝与絮点 */
  var paper = u("<svg " + NS + " width='240' height='240'><filter id='f' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.012 .09' numOctaves='3' seed='7' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .2  0 0 0 0 .26  0 0 0 0 .28  0 0 0 -1.6 .9'/></filter><rect width='240' height='240' filter='url(#f)' opacity='.16'/></svg>");
  /* 印章毛边（WX_SEAL_MASK 原值） */
  var seal = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 60'%3E%3Cfilter id='e' x='-10%25' y='-10%25' width='120%25' height='120%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.05' numOctaves='2' seed='9' result='n'/%3E%3CfeDisplacementMap in='SourceGraphic' in2='n' scale='5' result='r'/%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.35' numOctaves='1' seed='3' result='g'/%3E%3CfeColorMatrix in='g' values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 -5 3.9' result='k'/%3E%3CfeComposite in='r' in2='k' operator='in'/%3E%3C/filter%3E%3Crect x='3' y='3' width='54' height='54' rx='1.5' fill='%23fff' filter='url(%23e)'/%3E%3C/svg%3E\")";
  /* 毛笔：送出键 */
  var brush = u("<svg " + NS + " viewBox='0 0 24 24'><path d='M20.6 3.4 L13 11' stroke='#fff' stroke-width='2.4' stroke-linecap='round'/><path d='M13.4 9.6 C15.2 11.4 15 13.6 13.2 15.2 C10.6 17.6 7 19.6 3.4 20.6 C4.4 17 6.4 13.4 8.8 11 C10.4 9.4 12 8.8 13.4 9.6Z' fill='#fff'/></svg>");

  var cssText = ':root[data-skin="wuxia"]{--wx-lead:' + lead + ';--wx-lead-moon:' + leadMoon + ';--wx-head:' + head + ';--wx-tail:' + tail +
    ';--wx-fiber:' + paper + ';--wx-seal:' + seal + ';--wx-brush:' + brush + '}';
  export const jsCss = `${cssText}
/* ===== v5 重塑：对齐纵向模式「夜墨拓本」（WX_RUBBING 石纹 + wxEdge 竖笔 + WX_LEAD 干笔飞白 + 真毛边朱砂印）===== */
:root[data-skin="wuxia"]{
  --wx-rubbing:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1024' height='512'%3E%3Cfilter id='f' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.008' numOctaves='4' seed='14' stitchTiles='stitch' result='a'/%3E%3CfeColorMatrix in='a' values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .34 -.14' result='m'/%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='1' seed='2' stitchTiles='stitch' result='g'/%3E%3CfeColorMatrix in='g' values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .22 -.08' result='k'/%3E%3CfeMerge%3E%3CfeMergeNode in='m'/%3E%3CfeMergeNode in='k'/%3E%3C/feMerge%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)'/%3E%3C/svg%3E");
  --wx-lead-v5:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 420 12' preserveAspectRatio='none'%3E%3Cdefs%3E%3Cfilter id='rough' x='-5%25' y='-30%25' width='110%25' height='160%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.03 .4' numOctaves='3' seed='5' result='n'/%3E%3CfeDisplacementMap in='SourceGraphic' in2='n' scale='7' xChannelSelector='R' yChannelSelector='G'/%3E%3C/filter%3E%3Cfilter id='dryh' x='-5%25' y='-30%25' width='110%25' height='160%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.03 .4' numOctaves='3' seed='5' result='n'/%3E%3CfeDisplacementMap in='SourceGraphic' in2='n' scale='7' xChannelSelector='R' yChannelSelector='G' result='rough'/%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.004 .3' numOctaves='2' seed='21' result='s'/%3E%3CfeColorMatrix in='s' type='matrix' values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 4.3' result='streak'/%3E%3CfeComposite in='rough' in2='streak' operator='in'/%3E%3C/filter%3E%3ClinearGradient id='solidL' x1='0' x2='1'%3E%3Cstop offset='0' stop-color='%23fff'/%3E%3Cstop offset='.42' stop-color='%23fff'/%3E%3Cstop offset='.96' stop-color='%23fff' stop-opacity='0'/%3E%3C/linearGradient%3E%3Cmask id='mSolidH' maskContentUnits='objectBoundingBox'%3E%3Crect width='1' height='1' fill='url(%23solidL)'/%3E%3C/mask%3E%3Cpath id='p' d='M2 5 C2 2.2 4.6 1 11 1.2 C120 2.4 260 3.6 418 4.8 C260 6 120 7.4 11 8.8 C4.6 9 2 7.8 2 5Z' fill='%23fff'/%3E%3C/defs%3E%3Cuse href='%23p' filter='url(%23dryh)'/%3E%3Cg mask='url(%23mSolidH)'%3E%3Cuse href='%23p' filter='url(%23rough)'/%3E%3C/g%3E%3C/svg%3E");
  --wx-edge-v5:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 6 152' preserveAspectRatio='none'%3E%3Cdefs%3E%3Cfilter id='dryv' x='-40%25' y='-5%25' width='180%25' height='110%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.5 .012' numOctaves='2' seed='8' result='n'/%3E%3CfeDisplacementMap in='SourceGraphic' in2='n' scale='3' xChannelSelector='R' yChannelSelector='G' result='rough'/%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.6 .01' numOctaves='2' seed='2' result='s'/%3E%3CfeColorMatrix in='s' type='matrix' values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.4 1.9' result='streak'/%3E%3CfeComposite in='rough' in2='streak' operator='in'/%3E%3C/filter%3E%3ClinearGradient id='fadeV' x1='0' x2='0' y1='0' y2='1'%3E%3Cstop offset='0' stop-color='%23fff'/%3E%3Cstop offset='.42' stop-color='%23fff'/%3E%3Cstop offset='.72' stop-color='%23fff' stop-opacity='0'/%3E%3C/linearGradient%3E%3Cmask id='mTop' maskContentUnits='objectBoundingBox'%3E%3Crect width='1' height='1' fill='url(%23fadeV)'/%3E%3C/mask%3E%3Cpath id='p' d='M1 3 C3.4 1.4 4.6 .8 5 1.8 C5.6 2.6 5.4 5 5 7.6 L4.6 70 C4.4 104 4 130 3.4 151 L2.8 151 C2.4 128 2 100 1.8 70 L1.4 22 C1.4 16 1.2 10 .8 6.6 C.6 5.2 .5 3.8 1 3Z' fill='rgba(236,231,221,.68)'/%3E%3C/defs%3E%3Cuse href='%23p' filter='url(%23dryv)'/%3E%3Cg mask='url(%23mTop)'%3E%3Cuse href='%23p'/%3E%3C/g%3E%3C/svg%3E");
  --wx-seal-v5:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 60'%3E%3Cfilter id='e' x='-10%25' y='-10%25' width='120%25' height='120%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.04' numOctaves='2' seed='9' result='n'/%3E%3CfeDisplacementMap in='SourceGraphic' in2='n' scale='5.6' result='r'/%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.3' numOctaves='1' seed='3' result='g'/%3E%3CfeColorMatrix in='g' values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 -5 3.9' result='k'/%3E%3CfeComposite in='r' in2='k' operator='in'/%3E%3C/filter%3E%3Crect x='2' y='2' width='56' height='56' rx='1.5' fill='%23fff' filter='url(%23e)'/%3E%3C/svg%3E");
  --bg-a:#0c0b0a;--bg-b:#121110;--bg-glow:#1c1b19;--dim:transparent;
  --bar:#0a0908;--bar-line:transparent;--ink:#ece7dd;--sub:#a39e95;--muted:#98948c;
  --card:transparent;--card-ink:#ece7dd;--me-card:rgba(24,23,21,.92);--me-ink:#f3eee4;
  --narr-ink:#c7c1b6;--noise-ink:#a39e95;
  --btn:rgba(18,17,16,.9);--btn-ink:#ece7dd;--btn-line:transparent;--btn-hover:#262522;
  --btn-on:#ece7dd;--btn-on-ink:#1c1b19;--btn-off:rgba(16,15,14,.75);--btn-off-ink:#6f6b64;
  --cast-ink:#ece7dd;--gap:10px;--card-pad:5px 12px 5px 22px;--edge:20px;
}
:root[data-skin="wuxia"] .scene{inset:0;filter:none;opacity:1;background:var(--wx-rubbing) 0 0/1024px 512px repeat,#0c0b0a!important}
:root[data-skin="wuxia"] .scene::before{background:#121110!important;opacity:.7}
:root[data-skin="wuxia"] .scene::after{background:#0f0e0d!important;opacity:.75}
:root[data-skin="wuxia"] .scene .t1{background:#090808!important}
:root[data-skin="wuxia"] .scene .w{background:rgba(236,231,221,.08)!important}
:root[data-skin="wuxia"] .card:not(.busy){background:none!important;color:var(--card-ink)!important;padding:5px 12px 5px 22px!important;text-shadow:0 1px 2px rgba(0,0,0,.58);line-height:1.85;letter-spacing:.06em}
:root[data-skin="wuxia"] .card:not(.busy)::before,:root[data-skin="wuxia"] .card:not(.busy)::after{content:none!important;display:none!important}
:root[data-skin="wuxia"] .card:not(.busy):not(.photo):not(.me) + .card:not(.busy):not(.photo):not(.me){margin-top:calc(var(--gap) * -0.75)!important;padding-top:3px!important;background:linear-gradient(180deg,rgba(236,231,221,.22),rgba(236,231,221,.05)) 6px 0/1.5px 100% no-repeat!important}
:root[data-skin="wuxia"] .card:not(.busy):not(.photo):not(.me):not(.card:not(.busy):not(.photo):not(.me) + .card){padding-top:12px!important;margin-top:4px;background:var(--wx-edge-v5) 4px 14px/5px calc(100% - 14px) no-repeat!important}
:root[data-skin="wuxia"] .card:not(.busy):not(.photo):not(.me):not(.card:not(.busy):not(.photo):not(.me) + .card)::before{display:block!important;content:""!important;position:absolute;left:22px;right:18%;top:0;height:6px;background:rgba(236,231,221,.22)!important;-webkit-mask:var(--wx-lead-v5) center/100% 100% no-repeat!important;mask:var(--wx-lead-v5) center/100% 100% no-repeat!important}
:root[data-skin="wuxia"] .card.me:not(.busy){margin:4px 0!important;padding:11px 18px!important;color:#f3eee4!important;background:var(--wx-rubbing) 0 0/1024px 512px repeat,rgba(24,23,21,.92)!important;box-shadow:inset 0 0 0 1px rgba(236,231,221,.12),inset 0 0 0 5px rgba(14,13,12,.92),inset 0 0 0 6px rgba(236,231,221,.22)!important}
:root[data-skin="wuxia"] .list .card.photo{padding:10px!important;margin:8px 0!important;background:var(--wx-rubbing) 0 0/1024px 512px repeat,rgba(18,17,15,.94)!important;box-shadow:inset 0 0 0 1px rgba(236,231,221,.14),inset 0 0 0 5px rgba(12,11,10,.94),inset 0 0 0 6px rgba(236,231,221,.22)!important}
:root[data-skin="wuxia"] .card.photo .cap{color:#ece7dd!important;padding:10px 4px 2px!important}
:root[data-skin="wuxia"] .time{gap:14px;font-family:"IGS-MaShanZheng","LXGW WenKai","KaiTi",serif;font-size:14px;letter-spacing:.34em;color:#c7c1b6}
:root[data-skin="wuxia"] .time.mk::before,:root[data-skin="wuxia"] .time.mk::after{flex:none;width:70px;height:6px!important;opacity:1!important;background:rgba(236,231,221,.42)!important;-webkit-mask:var(--wx-lead-v5) center/100% 100% no-repeat!important;mask:var(--wx-lead-v5) center/100% 100% no-repeat!important}
:root[data-skin="wuxia"] .time.mk::before{transform:scaleX(-1)}
:root[data-skin="wuxia"] .choices{flex-direction:column;align-items:stretch;justify-content:center;gap:8px;margin:20px 0 10px}
:root[data-skin="wuxia"] .opt{clip-path:none!important;border-radius:0!important;border:0!important;text-align:center;padding:11px 44px 12px 44px!important;letter-spacing:.12em;background:var(--wx-rubbing) 0 0/1024px 512px repeat,rgba(18,17,16,.9)!important;box-shadow:inset 0 0 0 1px rgba(236,231,221,.12);color:#ece7dd!important}
:root[data-skin="wuxia"] .opt::before{content:"";position:absolute;left:18px;top:50%;width:4px;height:18px;transform:translateY(-50%) skewY(-8deg);border-radius:2px 1px 1px 1px;background:linear-gradient(180deg,#ece7dd 0,#ece7dd 50%,rgba(236,231,221,.35) 80%,transparent)}
:root[data-skin="wuxia"] .choices.live .opt:hover{background:#ece7dd!important;color:#1c1b19!important}
:root[data-skin="wuxia"] .choices.live .opt:hover::before{background:linear-gradient(180deg,#1c1b19 0,#1c1b19 50%,rgba(28,27,25,.35) 80%,transparent)}
:root[data-skin="wuxia"] .opt.on{background:#ece7dd!important;color:#1c1b19!important;padding:11px 44px 12px 44px!important}
:root[data-skin="wuxia"] .opt.on::before{background:linear-gradient(180deg,#1c1b19 0,#1c1b19 50%,rgba(28,27,25,.35) 80%,transparent)}
:root[data-skin="wuxia"] .opt.on::after{content:"诺"!important;position:absolute;right:14px;top:50%;transform:translateY(-50%) rotate(-3deg);width:24px;height:24px;display:grid;place-items:center;margin:0!important;background:#a8382a!important;color:#f5ece0!important;font-family:"IGS-MaShanZheng","LXGW WenKai",serif;font-size:14px;line-height:1;-webkit-mask:var(--wx-seal-v5) center/100% 100% no-repeat!important;mask:var(--wx-seal-v5) center/100% 100% no-repeat!important}
:root[data-skin="wuxia"] .choices.done .opt:not(.on){opacity:.48}
:root[data-skin="wuxia"] .noise,:root[data-skin="wuxia"] .narr,:root[data-skin="wuxia"] .hes{padding-left:22px!important}
:root[data-skin="wuxia"] .noise.opts .raw{margin-left:-22px;margin-right:-4px}
:root[data-skin="wuxia"] .noise>button::after,:root[data-skin="wuxia"] .hes button::after{clip-path:none!important;background:rgba(236,231,221,.1)!important;color:#d6d0c4!important;padding:3px 9px!important}`;

  var NUM = ['', '一', '两', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  var ZHI = ['子', '丑', '丑', '寅', '寅', '卯', '卯', '辰', '辰', '巳', '巳', '午', '午', '未', '未', '申', '申', '酉', '酉', '戌', '戌', '亥', '亥', '子'];
  export const text = {
    scene: '远观',
    busy: function (t) {
      var s = String(t || '').trim();
      return s ? '气息渐远 · ' + s : '对方气息渐远';
    },
    time: function (t) {
      var m = String(t).match(/^(\d+)小时后$/);
      if (m) {
        var h = +m[1], n = Math.floor(h / 2), half = h % 2;
        if (!n) return '半个时辰后';
        return (NUM[n] || n) + '个' + (half ? '多' : '') + '时辰后';
      }
      var d = String(t).match(/^今天(\d+):(\d+)$/);
      if (d) return '今日' + ZHI[+d[1]] + '时';
      return t;
    },
    noise1: '内息一乱，余音没听真',
    noise2: '气息不稳，断了几句',
    draft: '内息微滞，欲言又止',
    recall: '话音未落，便收了回去'
  };
