// 通讯模式皮肤「monitor」的样式，原样取自效果图 skins/monitor.css；字体由 IGS 全局已注册的家族提供，素材用 __IGS_ASSET__ 占位符（用前过 resolveSkinAssetUrls）。
export const css = `/* ========== 断帧监控：每条对方消息是一块「监控画面」。
   配色取自 dialog-theme-horror-monitor.js 第 8–18 行（INK/BONE/DIM/HUD_INK/HAIR/FRAME_LINE/BLOOD/TINT/ICE），字体第 19 行；
   颗粒噪点 SVG 取第 35 行；取景角标 bars() 思路取第 45–49 行（此处改成 4 角各两条背景渐变）；
   扫描线 repeating-linear-gradient 取第 53 行、暗角 radial-gradient 取第 54 行、偏色层取第 55 行；
   正文红蓝色散 text-shadow 取第 117 行（缩到 0.5px 细边）；选项编号与反白取第 127–133 行。
   显像管形状 = 椭圆圆角 + 内阴影暗角，不画外壳。 ========== */
:root[data-skin="monitor"]{
  --bg-a:#08090b;--bg-b:#0c0e11;--bg-glow:#161c22;--dim:rgba(6,8,10,.22);
  --bar:#0a0c0e;--bar-line:#22292c;--ink:#ece8de;--sub:#8f9a9e;
  --card:#181d21;--card-ink:#ece8de;--card-dim:#14227a;--card-dim-ink:#e4e9ff;
  --narr-ink:#adb4b8;--noise-ink:#a5bfcf;--muted:#92a0a6;
  --btn:#14181b;--btn-ink:#c8ccce;--btn-line:#363f42;--btn-hover:#1c2326;
  --btn-on:#ece8de;--btn-on-ink:#121212;
  --btn-off:#0c0e10;--btn-off-ink:#6f7a7e;--btn-off-line:#1d2326;
  --flash:#202a30;--time-line:none;
  --font:"Source Han Serif CN","Source Han Serif SC","Noto Serif SC",serif;
  --font-sys:"Cascadia Mono","Consolas","Source Han Sans CN","Microsoft YaHei",monospace;
  --radius:1px;--radius-pill:0;--card-pad:37px 22px 27px 37px;--card-bd:0px;--gap:14px;--gap-block:30px;--time-gap:13px;
  --lh:1.8;--ls:.04em;--fs:15px;--fs-s:13px;--fs-sys:11px;--col-w:580px;--edge:16px;
  --cast-line:rgba(140,155,165,.3);--cast-ink:#dcdad2;
  --scene-sky:linear-gradient(180deg,#12171c,#0c1014);--scene-tower:#07090b;--scene-glow:#9fb4c4;--scene-op:.62;
  --opt-radius:0;--opt-h:44px;--opt-gap:8px;--opt-pad:10px 58px;--opt-clip:none;
}
:root[data-skin="monitor"] .stage{background:radial-gradient(70% 42% at 40% 62%,var(--bg-glow),transparent 72%)}
/* 全屏淡扫描线 + 暗角，静态 */
:root[data-skin="monitor"] .stage::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;
  background:repeating-linear-gradient(180deg,rgba(0,0,0,.22) 0 1px,transparent 1px 3px),
    radial-gradient(ellipse 80% 75% at 50% 45%,transparent 45%,rgba(4,5,6,.7) 100%)}
/* 背景：昏暗走廊——左侧门洞，右侧尽头一线冷光，都落在中下部 */
:root[data-skin="monitor"] .scene .t2{left:-3%;width:44%;height:62%;clip-path:polygon(0 12%,100% 28%,100% 100%,0 100%)}
:root[data-skin="monitor"] .scene .t1{right:10%;width:28%;height:56%;clip-path:polygon(0 0,100% 0,100% 100%,74% 100%,74% 16%,26% 16%,26% 100%,0 100%)}
:root[data-skin="monitor"] .scene .w{right:24%;bottom:0;width:2%;height:42%;border-radius:0;opacity:.4}

/* ===== 对方消息 = 一块监控画面 ===== */
/* 断帧：只切边缘——画面被横切成上中下三条，中条左缘、上下两条右缘各自内缩几像素；
   内缩量均小于文字内边距，正文不被切开也不位移。每条消息的 --y1 --y2 --a --c --d 由 js 给不同的值 */
:root[data-skin="monitor"] .card:not(.busy),:root[data-skin="monitor"] .cast{
  --cp:polygon(0 0,calc(100% - var(--d,4px)) 0,calc(100% - var(--d,4px)) var(--y1,38%),100% var(--y1,38%),100% var(--y2,70%),calc(100% - var(--c,5px)) var(--y2,70%),calc(100% - var(--c,5px)) 100%,0 100%,0 var(--y2,70%),var(--a,6px) var(--y2,70%),var(--a,6px) var(--y1,38%),0 var(--y1,38%))}
:root[data-skin="monitor"] .card:not(.busy){
  position:relative;border:0;color:var(--card-ink);
  text-shadow:-.5px 0 rgba(211,48,58,.34),.5px 0 rgba(150,210,255,.26);font-weight:400;
  
  background:
    /* 取景角标：四角各一对细线 */
    linear-gradient(#b4c2bd,#b4c2bd) left 8px top 8px/10px 1px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) left 8px top 8px/1px 10px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) right 8px top 8px/10px 1px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) right 8px top 8px/1px 10px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) left 8px bottom 8px/10px 1px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) left 8px bottom 8px/1px 10px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) right 8px bottom 8px/10px 1px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) right 8px bottom 8px/1px 10px no-repeat,
    /* 暗角在角标之下，扫描线只在底层、不盖字 */
    radial-gradient(ellipse 90% 85% at 50% 50%,transparent 55%,rgba(0,0,0,.38) 100%),
    repeating-linear-gradient(180deg,rgba(0,0,0,.3) 0 1px,transparent 1px 3px),
    var(--card);
  clip-path:var(--cp);animation:mon-in .55s steps(1,end) both;
}
/* OSD 左上：REC 与机位；右上：时间码。等宽小字，淡但清楚（#9fb0b8 对 #0f1213 约 8:1） */
:root[data-skin="monitor"] .card:not(.busy)::before,:root[data-skin="monitor"] .card:not(.busy)::after{
  position:absolute;top:16px;font:600 10.5px/1 var(--font-sys);letter-spacing:.12em;color:#9fb0b8;text-shadow:none;pointer-events:none}
:root[data-skin="monitor"] .card:not(.busy)::before{content:"CAM 02";left:22px;
  background:radial-gradient(circle,#d3303a 0 3.5px,transparent 4px) 0 50%/9px 9px no-repeat;padding-left:15px}
:root[data-skin="monitor"] .card:not(.busy)::after{content:attr(data-tc);right:22px}
/* 第 4 条的时间码每约 31 秒错跳一瞬，全页唯一的异常 */
:root[data-skin="monitor"] .card[data-jump]::after{animation:mon-tc 31s steps(1,end) infinite}
@keyframes mon-tc{0%,96%,98%,100%{content:attr(data-tc);transform:none}96.3%{content:"03:31:59";transform:translateX(2px)}}
/* 新消息：信号接入——一道扫描线展开成画面，只来一次 */
@keyframes mon-in{
  0%{opacity:0;clip-path:inset(0 0 0 0)}
  25%{opacity:.92;clip-path:polygon(0 0,86% 0,86% 30%,100% 30%,100% 62%,92% 62%,92% 100%,0 100%,0 62%,12px 62%,12px 30%,0 30%)}
  50%{opacity:1;clip-path:polygon(0 0,94% 0,94% 44%,100% 44%,100% 80%,88% 80%,88% 100%,0 100%,0 80%,9px 80%,9px 44%,0 44%)}
  75%{clip-path:polygon(0 0,98% 0,98% 22%,100% 22%,100% 58%,96% 58%,96% 100%,0 100%,0 58%,4px 58%,4px 22%,0 22%)}}

/* 照片：同一块画面里的静帧，改冷灰 */
:root[data-skin="monitor"] .list .card.photo{padding:37px 22px 22px}
:root[data-skin="monitor"] .pic{border-radius:0;background:linear-gradient(155deg,#262e34,#1c2328 55%,#2f3940);filter:grayscale(.3)}
:root[data-skin="monitor"] .pic::before{background:#0e181b}
:root[data-skin="monitor"] .pic::after{border-radius:0;width:5%;background:#dfe6e0;opacity:.75}
:root[data-skin="monitor"] .cap{padding:8px 6px 2px}
:root[data-skin="monitor"] .dots i{border-radius:0;width:5px;height:9px;background:#a5bfcf}

/* ===== 忙碌卡：小块「信号中断」蓝屏，带细颗粒 ===== */
:root[data-skin="monitor"] .card.busy{
  align-self:center;padding:9px 22px 10px;border:0;border-radius:0;text-align:center;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .85 0 0 0 0 .85 0 0 0 0 .85 1.4 0 0 0 -.35'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E") 0 0/180px,
    repeating-linear-gradient(180deg,rgba(0,0,0,.18) 0 1px,transparent 1px 3px),#14227a;
  background-blend-mode:soft-light,normal,normal;
  box-shadow:inset 0 0 18px rgba(0,0,0,.45);
  color:#e4e9ff;font:600 12px/1.5 var(--font-sys);letter-spacing:.28em;text-indent:.28em}
:root[data-skin="monitor"] .card.busy::before{content:"NO SIGNAL";display:block;font-size:10px;letter-spacing:.32em;color:#b7c3ff;margin-bottom:2px}

/* 时间跨度：录像带语言，两侧虚线 */
:root[data-skin="monitor"] .time{justify-content:center;letter-spacing:.14em;color:#98a8ae}
:root[data-skin="monitor"] .time::before,:root[data-skin="monitor"] .time::after{display:none}

:root[data-skin="monitor"] .recall{letter-spacing:.14em;font-family:var(--font-sys)}
/* 杂音：「— 画面丢失 —」 */
:root[data-skin="monitor"] .noise>button{letter-spacing:.2em}
:root[data-skin="monitor"] .hes button{border-radius:0}
:root[data-skin="monitor"] .hes button:hover{background:#101315}
:root[data-skin="monitor"] .gear,:root[data-skin="monitor"] .send{border-radius:0}
:root[data-skin="monitor"] .menu{border-radius:0;border:0;background:#111518}
:root[data-skin="monitor"] .input div{background:#14181b;border-radius:0}

/* ===== 场景播报：一整段、更大的监控回放画面 ===== */
:root[data-skin="monitor"] .cast{
  position:relative;align-self:stretch;margin:calc(var(--time-gap) + 6px) 0;padding:44px 24px 28px 39px;
  border:0;border-radius:0;
  
  background:
    linear-gradient(#b4c2bd,#b4c2bd) left 9px top 9px/12px 1px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) left 9px top 9px/1px 12px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) right 9px top 9px/12px 1px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) right 9px top 9px/1px 12px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) left 9px bottom 9px/12px 1px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) left 9px bottom 9px/1px 12px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) right 9px bottom 9px/12px 1px no-repeat,
    linear-gradient(#b4c2bd,#b4c2bd) right 9px bottom 9px/1px 12px no-repeat,
    radial-gradient(ellipse 90% 85% at 50% 50%,transparent 55%,rgba(0,0,0,.4) 100%),
    repeating-linear-gradient(180deg,rgba(0,0,0,.3) 0 1px,transparent 1px 3px),
    #171c20;
  clip-path:var(--cp);animation:mon-in .6s steps(1,end) both}
:root[data-skin="monitor"] .cast::before,:root[data-skin="monitor"] .cast::after{position:absolute;top:20px;font:600 10.5px/1 var(--font-sys);letter-spacing:.12em;color:#9fb0b8}
:root[data-skin="monitor"] .cast::before{content:"REC  CAM 01";left:24px;padding-left:15px;
  background:radial-gradient(circle,#d3303a 0 3.5px,transparent 4px) 0 50%/9px 9px no-repeat}
:root[data-skin="monitor"] .cast::after{content:"PLAY ▸";right:24px}
:root[data-skin="monitor"] .cast b{margin-bottom:10px;letter-spacing:.3em;color:#b4c0c4}
:root[data-skin="monitor"] .cast p{color:var(--cast-ink);text-shadow:-.5px 0 rgba(211,48,58,.34),.5px 0 rgba(150,210,255,.26);font-weight:400}

/* ===== 选项：录像机 OSD 菜单，编号 + 选中反白 ===== */
:root[data-skin="monitor"] .choices{flex-direction:column;flex-wrap:nowrap;align-items:stretch;justify-content:center;counter-reset:mc;gap:var(--opt-gap)}
:root[data-skin="monitor"] .choices::before{content:"MENU ▸ 选择回复";text-align:center;font:600 10.5px/1 var(--font-sys);letter-spacing:.16em;color:#9fb0b8;padding:0 2px 2px}
:root[data-skin="monitor"] .opt{position:relative;text-align:center;border:0;background:#14181b;counter-increment:mc;font-family:var(--font);text-shadow:none}
:root[data-skin="monitor"] .opt::before{content:"0" counter(mc);position:absolute;left:18px;top:50%;transform:translateY(-50%);font:600 11.5px var(--font-sys);letter-spacing:.1em;color:#9fb0b8}
:root[data-skin="monitor"] .choices.live .opt:hover{color:#fff;background:#1f262b}
:root[data-skin="monitor"] .choices.live .opt:hover::before{color:#dfe3e0}
:root[data-skin="monitor"] .opt.on::before{content:"▶ 0" counter(mc);color:#121212;left:14px}
:root[data-skin="monitor"] .choices.done .opt:not(.on)::before{color:#59646a}

@media (prefers-reduced-motion:reduce){
  :root[data-skin="monitor"] .card,:root[data-skin="monitor"] .cast,:root[data-skin="monitor"] .card[data-jump]::after{animation:none!important}}
/* 去描边：层次靠底色明度、暗角与取景角标；整套只有角标用线 */
:root[data-skin="monitor"] .choices .opt.on{background:var(--btn-on);color:var(--btn-on-ink)}
:root[data-skin="monitor"] .foot{border-top:0;background:#0d1013}
:root[data-skin="monitor"] .input div{background:#171c20}
/* 折叠键：纯录像机符号，收起「▶」，展开「■」；浅反白小方键，不描边 */
:root[data-skin="monitor"] .noise>button svg,:root[data-skin="monitor"] .hes button i{display:none}
:root[data-skin="monitor"] .noise>button::after,:root[data-skin="monitor"] .hes button::after{content:"▶";display:inline-grid;place-items:center;min-width:19px;height:18px;margin-left:4px;padding:0 5px;background:rgba(236,232,222,.14);color:#dfe3e0;font:600 9px/1 var(--font-sys);letter-spacing:0}
:root[data-skin="monitor"] .noise.open>button::after,:root[data-skin="monitor"] .hes.open button::after{content:"■";color:#f0c4c7;background:rgba(211,48,58,.22)}
/* ===== v5 克制精修：保留取景框、CAM 02、时间码与轻断帧特色，连发合框、正文去重影、柔和扫描线 ===== */
:root[data-skin="monitor"]{--card-pad:32px 20px 16px 26px;--gap:12px}
:root[data-skin="monitor"] .stage::before{
  background:repeating-linear-gradient(180deg,rgba(0,0,0,.11) 0 1px,transparent 1px 4px),radial-gradient(ellipse 84% 78% at 50% 46%,transparent 48%,rgba(4,5,6,.58) 100%)!important;
}
:root[data-skin="monitor"] .card:not(.busy){
  text-shadow:none!important;
  --cp:polygon(0 0,calc(100% - 2px) 0,calc(100% - 2px) var(--y1,38%),100% var(--y1,38%),100% var(--y2,70%),calc(100% - 3px) var(--y2,70%),calc(100% - 3px) 100%,0 100%,0 var(--y2,70%),3px var(--y2,70%),3px var(--y1,38%),0 var(--y1,38%));
  background:
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) left 7px top 7px/9px 1px no-repeat,
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) left 7px top 7px/1px 9px no-repeat,
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) right 7px top 7px/9px 1px no-repeat,
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) right 7px top 7px/1px 9px no-repeat,
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) left 7px bottom 7px/9px 1px no-repeat,
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) left 7px bottom 7px/1px 9px no-repeat,
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) right 7px bottom 7px/9px 1px no-repeat,
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) right 7px bottom 7px/1px 9px no-repeat,
    radial-gradient(ellipse 92% 88% at 50% 50%,transparent 58%,rgba(0,0,0,.24) 100%),
    repeating-linear-gradient(180deg,rgba(0,0,0,.13) 0 1px,transparent 1px 4px),var(--card)!important;
}
:root[data-skin="monitor"] .card:not(.busy)::before,:root[data-skin="monitor"] .card:not(.busy)::after{top:13px!important;font-size:10px!important;color:#8fa0a8!important}
:root[data-skin="monitor"] .card:not(.busy)::before{left:20px!important}
:root[data-skin="monitor"] .card:not(.busy)::after{right:20px!important}
:root[data-skin="monitor"] .card:not(.busy):not(.photo):not(.me):has(+ .card:not(.busy):not(.photo):not(.me)){
  padding-bottom:6px!important;clip-path:none!important;
  background:
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) left 7px top 7px/9px 1px no-repeat,
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) left 7px top 7px/1px 9px no-repeat,
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) right 7px top 7px/9px 1px no-repeat,
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) right 7px top 7px/1px 9px no-repeat,
    repeating-linear-gradient(180deg,rgba(0,0,0,.13) 0 1px,transparent 1px 4px),var(--card)!important;
}
:root[data-skin="monitor"] .card:not(.busy):not(.photo):not(.me) + .card:not(.busy):not(.photo):not(.me){
  margin-top:calc(-1 * var(--gap))!important;padding-top:6px!important;
  background:
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) left 7px bottom 7px/9px 1px no-repeat,
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) left 7px bottom 7px/1px 9px no-repeat,
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) right 7px bottom 7px/9px 1px no-repeat,
    linear-gradient(rgba(180,194,189,.52),rgba(180,194,189,.52)) right 7px bottom 7px/1px 9px no-repeat,
    linear-gradient(90deg,transparent 6%,rgba(180,194,189,.08) 18%,rgba(180,194,189,.08) 82%,transparent 94%) left top/100% 1px no-repeat,
    repeating-linear-gradient(180deg,rgba(0,0,0,.13) 0 1px,transparent 1px 4px),var(--card)!important;
}
:root[data-skin="monitor"] .card:not(.busy):not(.photo):not(.me) + .card:not(.busy):not(.photo):not(.me)::before,
:root[data-skin="monitor"] .card:not(.busy):not(.photo):not(.me) + .card:not(.busy):not(.photo):not(.me)::after{display:none!important}
:root[data-skin="monitor"] .card:not(.busy):not(.photo):not(.me) + .card:not(.busy):not(.photo):not(.me):has(+ .card:not(.busy):not(.photo):not(.me)){
  padding-bottom:6px!important;clip-path:none!important;
  background:linear-gradient(90deg,transparent 6%,rgba(180,194,189,.08) 18%,rgba(180,194,189,.08) 82%,transparent 94%) left top/100% 1px no-repeat,repeating-linear-gradient(180deg,rgba(0,0,0,.13) 0 1px,transparent 1px 4px),var(--card)!important;
}
:root[data-skin="monitor"] .card.me:not(.busy){
  background:
    linear-gradient(rgba(155,190,210,.45),rgba(155,190,210,.45)) left 7px top 7px/8px 1px no-repeat,
    linear-gradient(rgba(155,190,210,.45),rgba(155,190,210,.45)) left 7px top 7px/1px 8px no-repeat,
    linear-gradient(rgba(155,190,210,.45),rgba(155,190,210,.45)) right 7px bottom 7px/8px 1px no-repeat,
    linear-gradient(rgba(155,190,210,.45),rgba(155,190,210,.45)) right 7px bottom 7px/1px 8px no-repeat,
    repeating-linear-gradient(180deg,rgba(0,0,0,.12) 0 1px,transparent 1px 4px),#151c24!important;
  color:#e2ebf2!important;
}
:root[data-skin="monitor"] .card.me:not(.busy)::before{content:"MIC 01"!important;background:none!important;padding-left:0!important;color:#82a0b2!important}
:root[data-skin="monitor"] .noise>button span{text-shadow:-.6px 0 rgba(211,48,58,.45),.6px 0 rgba(150,210,255,.35)}
`;

/* 断帧监控：专属文案 + 给每条对方消息标上 OSD 时间码（只写 data 属性，样式全在 monitor.css）。
   时间码计数：从 03:33:17 起每条加 11 秒；第 4 条（data-jump）会在 css 里偶尔错跳一次，全页仅此一处低频异常。 */
  export const text = {
    scene: '— 监控回放 —',
    busy: (t) => { const s = String(t || '').trim(); return s ? `信号中断 · ${s}` : '信号中断'; },
    time: (t) => (/后/.test(t) ? '— ' + t + ' · 快进 ▸▸ —' : '— ' + t + ' · 回放 ▸ —'),
    noise1: '— 画面丢失 —',
    noise2: '— 画面丢失 —',
    draft: '信号帧归于空白',
    recall: '— 该段记录已被抹除 —'
  };
  const p2=n=>String(n).padStart(2,'0');
  const tcOf=i=>{const s=3*3600+33*60+17+i*11;return p2(Math.floor(s/3600)%24)+':'+p2(Math.floor(s/60)%60)+':'+p2(s%60)};
  /* 断帧错法：y1 y2 是三条画面的切线，a 中条左缘内缩，d 上条右缘内缩，c 下条右缘内缩；内缩量都小于文字内边距，只动边缘不动正文 */
  const CUTS=[
    {y1:'36%',y2:'68%',a:'7px',d:'3px',c:'5px'},
    {y1:'44%',y2:'78%',a:'4px',d:'6px',c:'2px'},
    {y1:'33%',y2:'59%',a:'8px',d:'2px',c:'7px'},
    {y1:'50%',y2:'74%',a:'5px',d:'7px',c:'4px'},
    {y1:'40%',y2:'84%',a:'3px',d:'4px',c:'7px'}
  ];
  function cut(e,i){const v=CUTS[(i*2+(i>>1))%CUTS.length];for(const k in v)e.style.setProperty('--'+k,v[k])}
  function stamp(list){
    list.querySelectorAll('.cast').forEach((c,i)=>{if(!c.style.getPropertyValue('--y1'))cut(c,i+1)});
    list.querySelectorAll('.card:not(.busy)').forEach((c,i)=>{
      if(!c.style.getPropertyValue('--y1'))cut(c,i);
      const t=tcOf(i);
      if(c.dataset.tc!==t)c.dataset.tc=t;
      if(i===3)c.dataset.jump='1';else if(c.dataset.jump)delete c.dataset.jump;
    });
  }
  export function mount(list){
    stamp(list);
    const mo=new MutationObserver(()=>stamp(list));
    mo.observe(list,{childList:true});
    return ()=>mo.disconnect();
  }
