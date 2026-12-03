// 通讯模式皮肤「cafe」（植物咖啡 · 纯矢量翻新版，彻底去除旧 dialog.png 位图与硬错位投影，零毛玻璃）：
// 媒介：咖啡馆里来回传的留言信纸。对齐新版 dialog-theme-plant-coffee.js 的燕麦奶白 × 宇治抹茶 × 暖烘焙可可 × 右下双色叶枝。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const CAFE_TWIG_BG = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="164" height="72" viewBox="0 0 132 58" fill="none">'
    + '<path d="M4 37C34 36 66 32 108 16" stroke="#6c574f" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>'
    + '<circle cx="118" cy="12" r="2" fill="#6c574f" fill-opacity=".5"/>'
    + '<path d="M22 36C26 44 37 52 46 51C44 43 35 37 22 36Z" fill="#90ba58" fill-opacity=".68" stroke="#6c574f" stroke-width=".8" stroke-opacity=".45"/>'
    + '<path d="M36 34C40 24 51 16 61 16C59 25 49 32 36 34Z" fill="#f1cb73" fill-opacity=".72" stroke="#6c574f" stroke-width=".8" stroke-opacity=".45"/>'
    + '<path d="M54 31C60 39 71 45 81 43C77 35 67 30 54 31Z" fill="#7ca746" fill-opacity=".68" stroke="#6c574f" stroke-width=".8" stroke-opacity=".45"/>'
    + '<path d="M68 27C70 17 77 10 85 9C86 17 79 24 68 27Z" fill="#90ba58" fill-opacity=".68" stroke="#6c574f" stroke-width=".8" stroke-opacity=".45"/>'
    + '<path d="M84 23C93 27 105 28 113 24C107 18 96 18 84 23Z" fill="#f1cb73" fill-opacity=".72" stroke="#6c574f" stroke-width=".8" stroke-opacity=".45"/>'
    + '<path d="M90 20C95 11 105 6 113 7C110 15 101 19 90 20Z" fill="#90ba58" fill-opacity=".70" stroke="#6c574f" stroke-width=".8" stroke-opacity=".45"/>'
    + '</svg>',
);

const CAFE_LEAF_MARK = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none">'
    + '<path d="M3 13C6.5 12.2 10 9.4 13 4" stroke="#7ea84c" stroke-width="1.35" stroke-linecap="round"/>'
    + '<path d="M7.8 9.2C7.6 6.2 9.8 4.4 13 4C12.8 7.4 10.6 9.1 7.8 9.2Z" fill="#85af4d"/>'
    + '</svg>',
);

export const css = `/* 省略号单独走中文字形 */
@font-face{font-family:"CafeEllipsis";src:local("SimSun"),local("宋体"),local("PingFang SC"),local("Noto Sans CJK SC"),local("Source Han Sans SC"),local("Noto Sans SC");unicode-range:U+2026,U+22EF}
:root[data-skin="cafe"]{
  --bg-a:#4d423d;--bg-b:#443a36;--bg-glow:transparent;--dim:transparent;
  --paper:#f7f2eb;--paper-2:#efe7dc;--paper-3:#e6dccf;--rule:rgba(110,88,78,.15);
  --pencil:#746059;--mark:#90ba58;--leaf:#85af4d;--wheat:#efc970;
  --bar:#faf6f0;--bar-line:rgba(110,88,78,.18);--ink:#4a3a37;--sub:#746059;
  --card:transparent;--card-ink:#4a3a37;--card-dim:transparent;--card-dim-ink:#746059;
  --narr-ink:#6b5851;--noise-ink:#746059;--muted:#8a766d;
  --btn:#f0e8dd;--btn-ink:#4a3a37;--btn-line:rgba(110,88,78,.16);--btn-hover:#e7decb;
  --btn-on:#85af4d;--btn-on-ink:#ffffff;
  --btn-off:transparent;--btn-off-ink:#9d8b82;--btn-off-line:transparent;
  --flash:#e3f0cf;
  --cast-line:transparent;--cast-ink:#4a3a37;
  --scene-sky:#4d423d;--scene-tower:#463c37;--scene-glow:#5a4d46;--scene-op:1;
  --font:"CafeEllipsis","LXGW WenKai Lite","Quicksand","Source Han Sans CN","Microsoft YaHei",sans-serif;
  --font-sys:"CafeEllipsis","LXGW WenKai Lite","Quicksand","Microsoft YaHei",sans-serif;
  --radius:0;--card-pad:0 0 0 24px;--card-bd:0px;--gap:0px;--gap-block:22px;--time-gap:20px;
  --lh:1.72;--ls:.03em;--fs:15px;--fs-s:13.5px;--fs-sys:12px;--col-w:580px;--edge:22px;
  --opt-radius:999px;--opt-h:40px;--opt-gap:9px;--opt-pad:7px 20px;--opt-clip:none;
}

/* 背景：干净暖可可实色 + 极简窗框与龟背竹剪影（零模糊） */
:root[data-skin="cafe"] body{background:#4d423d}
:root[data-skin="cafe"] .stage{background:linear-gradient(180deg,#524641,#443a36)}
:root[data-skin="cafe"] .stage::after{display:none}
:root[data-skin="cafe"] .scene{inset:0;filter:none;opacity:1;background:transparent}
:root[data-skin="cafe"] .scene i{background:#423833}
:root[data-skin="cafe"] .scene .t1{right:6%;bottom:30%;width:30%;height:48%;clip-path:none;
  background:linear-gradient(90deg,transparent calc(50% - 4px),#423833 calc(50% - 4px) calc(50% + 4px),transparent 0),
    linear-gradient(0deg,transparent calc(45% - 4px),#423833 calc(45% - 4px) calc(45% + 4px),transparent 0);
  box-shadow:inset 0 0 0 9px #423833}
:root[data-skin="cafe"] .scene .t2{left:3%;bottom:0;width:28%;height:46%;
  clip-path:polygon(50% 100%,46% 62%,18% 72%,28% 40%,6% 32%,36% 22%,34% 0,54% 18%,72% 4%,66% 34%,94% 36%,72% 56%,88% 78%,56% 68%,54% 100%)}
:root[data-skin="cafe"] .scene .w{display:none}

/* 整张纯矢量咖啡馆手账信纸：柔影、6px 极细发丝内框、右下双色矢量叶枝（零 PNG 贴图、零毛玻璃、零硬错位块影） */
:root[data-skin="cafe"] .app{
  position:relative;height:calc(100% - 20px);margin:10px auto;width:min(calc(100% - 20px),var(--col-w));
  border:1px solid rgba(110,88,78,.28);border-radius:18px;
  background:${CAFE_TWIG_BG} right 10px bottom 56px/148px 65px no-repeat,var(--paper);
  box-shadow:0 14px 36px rgba(28,20,16,.24),0 3px 10px rgba(28,20,16,.10);
  padding:8px 4px 0;
}
:root[data-skin="cafe"] .app::before{
  content:"";position:absolute;inset:7px;border:1px solid rgba(110,88,78,.18);border-radius:12px;pointer-events:none;z-index:0;
}
:root[data-skin="cafe"] .scroll{position:relative;z-index:1;padding:0 var(--edge);
  -webkit-mask:linear-gradient(180deg,transparent 0,#000 44px);mask:linear-gradient(180deg,transparent 0,#000 44px)}
:root[data-skin="cafe"] .list{padding:56px 0 18px}

/* 消息行：无硬框通栏信纸横格 + 行首嫩叶矢量标 */
:root[data-skin="cafe"] .card{background:repeating-linear-gradient(180deg,transparent 0 25px,var(--rule) 25px 26px);
  border:0;border-radius:0;padding:var(--card-pad);color:var(--card-ink);line-height:26px;font-size:var(--fs);letter-spacing:var(--ls)}
:root[data-skin="cafe"] .card::before{content:"";position:absolute;left:4px;top:7px;width:12px;height:12px;background:${CAFE_LEAF_MARK} center/contain no-repeat}
:root[data-skin="cafe"] .card.pop,:root[data-skin="cafe"] .list>.card:last-child{animation:cafeWrite .55s cubic-bezier(.4,0,.3,1) both}
@keyframes cafeWrite{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}

/* 我方消息：浅抹茶雾色手账签条，与对方横格清晰区分 */
:root[data-skin="cafe"] .card.me:not(.busy){
  margin:8px 0;padding:6px 14px 6px 24px;border-radius:12px 3px 12px 12px;
  background:rgba(133,175,77,.12);color:#3a4a24;
}
:root[data-skin="cafe"] .card.me:not(.busy)::before{
  left:8px;top:13px;width:7px;height:7px;border-radius:50%;background:#6c8f38;
}

/* 正在输入：笔尖划出三笔 */
:root[data-skin="cafe"] .dots{gap:5px;padding:0;height:26px;align-items:center}
:root[data-skin="cafe"] .dots i{width:12px;height:2px;border-radius:2px;background:var(--ink);opacity:1;transform-origin:0 50%;animation:cafeStroke 1.5s ease-in-out infinite}
:root[data-skin="cafe"] .dots i:nth-child(2){animation-delay:.25s;width:8px}
:root[data-skin="cafe"] .dots i:nth-child(3){animation-delay:.5s;width:14px}
@keyframes cafeStroke{0%{transform:scaleX(0) rotate(-6deg);opacity:.8}35%,75%{transform:scaleX(1) rotate(-6deg);opacity:.8}100%{transform:scaleX(1) rotate(-6deg);opacity:0}}

/* 照片：轻盈拍立得小相片 */
:root[data-skin="cafe"] .list>.card.photo{background:none;padding:10px 6px 8px 24px}
:root[data-skin="cafe"] .card.photo::before{display:none}
:root[data-skin="cafe"] .card.photo .pic{width:calc(100% - 6px);margin-left:6px;border-radius:4px;outline:6px solid #fffdf9;box-shadow:0 8px 20px rgba(74,58,55,.14);transform:rotate(-1deg);
  background:linear-gradient(160deg,#c9bcb1 0%,#a5968e 60%,#857670 100%)}
:root[data-skin="cafe"] .card.photo .cap{padding:14px 0 0;line-height:26px;background:repeating-linear-gradient(180deg,transparent 0 25px,var(--rule) 25px 26px) 0 14px/100% calc(100% - 14px) no-repeat}

/* 忙碌 */
:root[data-skin="cafe"] .card.busy{align-self:stretch;display:flex;align-items:center;gap:8px;margin:14px 0 0;padding:0 0 0 24px;height:26px;background:none;position:relative;
  color:var(--pencil);font-size:var(--fs-sys);letter-spacing:.1em}
:root[data-skin="cafe"] .card.busy::before{position:absolute;left:2px;top:4px;width:17px;height:17px;flex:none;border-radius:0;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23746059' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 20h7'/%3E%3Cpath d='M7 16L18 5l2.5 2.5L9.5 18.5 6 19z'/%3E%3C/svg%3E") center/contain no-repeat}

/* 时间条 */
:root[data-skin="cafe"] .time{justify-content:center;gap:8px;margin:var(--time-gap) 0 6px;color:var(--pencil);letter-spacing:.08em}
:root[data-skin="cafe"] .time.mk::before{flex:none;width:30px;height:8px;opacity:1;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 8' fill='none'%3E%3Cpath d='M1 5c3-3 5-3 7 0s4 3 7 0 5-3 7 0 4 2 7-1' stroke='%23a3938b' stroke-width='1.3' stroke-linecap='round'/%3E%3C/svg%3E") center/contain no-repeat}
:root[data-skin="cafe"] .time.mk::after{display:none}

/* 撤回 */
:root[data-skin="cafe"] .recall{display:flex;align-items:center;justify-content:center;gap:8px;margin:0;padding:0;height:26px;font-size:0;
  background:repeating-linear-gradient(180deg,transparent 0 25px,var(--rule) 25px 26px)}
:root[data-skin="cafe"] .recall::before{content:"";width:64px;height:12px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 12' fill='none'%3E%3Cpath d='M2 7c6-4 9 3 15-1s9 3 15-1 9 3 15-1 9 3 15-1M3 5c7 3 12-3 19 1s12-3 19 1 12-3 20 0' stroke='%234a3a37' stroke-opacity='.66' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E") center/contain no-repeat}
:root[data-skin="cafe"] .recall::after{content:"涂掉了一行";font-size:var(--fs-sys);color:var(--pencil);letter-spacing:.08em}

/* 旁白杂音与草稿 */
:root[data-skin="cafe"] .noise,:root[data-skin="cafe"] .narr{margin:8px 0 4px;padding-left:24px}
:root[data-skin="cafe"] .noise{padding:0}
:root[data-skin="cafe"] .noise>button{position:relative;justify-content:center;width:100%;gap:8px;letter-spacing:.06em;color:var(--pencil)}
:root[data-skin="cafe"] .noise>button::before{content:"";flex:none;width:12px;height:12px;border-radius:50%;box-shadow:inset 0 0 0 1.8px #c8b4a2}
:root[data-skin="cafe"] .noise .raw,:root[data-skin="cafe"] .narr{color:var(--narr-ink);font-size:var(--fs-s);line-height:24px;text-wrap:pretty}
:root[data-skin="cafe"] .noise .raw{text-align:center}
:root[data-skin="cafe"] .hes{align-self:center;max-width:92%;text-align:center;margin:8px 0 4px;padding:0}
:root[data-skin="cafe"] .hes button{position:relative;padding:0;border-radius:0;gap:8px;color:var(--pencil);font-size:var(--fs-sys);letter-spacing:.06em}
:root[data-skin="cafe"] .hes button:hover{background:none;color:var(--ink)}
:root[data-skin="cafe"] .hes button span{display:none}
:root[data-skin="cafe"] .hes button::after{content:"有一行写了又划掉";text-decoration:line-through;text-decoration-color:var(--pencil);text-decoration-thickness:1.4px}
:root[data-skin="cafe"] .hes button i{display:none}
:root[data-skin="cafe"] .hes .raw{padding:2px 0 0;color:var(--narr-ink);opacity:1;text-decoration-color:#4a3a37;text-decoration-thickness:1.4px}

/* 场景播报 */
:root[data-skin="cafe"] .cast{position:relative;margin:16px 0 10px;padding:12px 16px 14px 24px;border:1px solid rgba(110,88,78,.15);border-radius:14px 4px 14px 14px;background:var(--paper-2)}
:root[data-skin="cafe"] .cast b{display:flex;align-items:center;gap:6px;margin:0 0 6px;text-align:left;color:var(--pencil);font-size:var(--fs-sys);letter-spacing:.22em}
:root[data-skin="cafe"] .cast b::before{content:"";position:absolute;left:6px;top:15px;width:11px;height:11px;background:${CAFE_LEAF_MARK} center/contain no-repeat}
:root[data-skin="cafe"] .cast p{color:var(--cast-ink);font-size:var(--fs);line-height:26px}

/* 回复选项：对齐新版植物咖啡宇治抹茶 + 奶油波点悬停/选中态 */
:root[data-skin="cafe"] .choices{flex-direction:column;align-items:stretch;padding:0;margin:16px 0 18px}
:root[data-skin="cafe"] .opt{
  position:relative;display:flex;justify-content:center;text-align:center;align-items:center;gap:8px;
  border:1px solid rgba(110,88,78,.18);background:#faf6f0;color:var(--ink);
  box-shadow:0 6px 16px rgba(68,49,43,.09),0 1px 4px rgba(68,49,43,.05);
  font-size:14px;letter-spacing:.04em;transition:background .2s,color .2s,border-color .2s,transform .18s;
}
:root[data-skin="cafe"] .choices.live .opt:hover{
  background-color:#8eb756;
  background-image:radial-gradient(circle,rgba(253,250,240,.30) 2.2px,transparent 2.5px),radial-gradient(circle,rgba(253,250,240,.30) 2.2px,transparent 2.5px);
  background-size:20px 20px;background-position:0 0,10px 10px;
  border-color:rgba(255,255,255,.32);color:#ffffff;transform:translateY(-1.5px);
}
:root[data-skin="cafe"] .opt.on{
  background-color:#85af4d;border-color:#7aa647;color:#ffffff;font-weight:600;
}
:root[data-skin="cafe"] .opt.on::before{content:"";width:12px;height:12px;flex:none;margin-left:-2px;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none'%3E%3Cpath d='M3 13C6.5 12.2 10 9.4 13 4' stroke='%23ffffff' stroke-width='1.5' stroke-linecap='round'/%3E%3Cpath d='M7.8 9.2C7.6 6.2 9.8 4.4 13 4C12.8 7.4 10.6 9.1 7.8 9.2Z' fill='%23ffffff'/%3E%3C/svg%3E") center/contain no-repeat}
:root[data-skin="cafe"] .choices.done .opt:not(.on){box-shadow:none;background:transparent;border-color:transparent;color:var(--btn-off-ink)}

/* 折叠键：折角小纸签，内嵌纯符号「▾ / ▴」，不写冗余汉字 */
:root[data-skin="cafe"] .noise>button svg{display:none}
:root[data-skin="cafe"] .noise>button::after,:root[data-skin="cafe"] .hes button::before{content:"▾";order:3;display:inline-flex;align-items:center;justify-content:center;height:19px;margin-left:2px;padding:0 7px 0 13px;
  border-radius:2px 8px 2px 8px;color:var(--pencil);font:600 10.5px/1 var(--font-sys);letter-spacing:0;
  background:linear-gradient(135deg,#d1c2b2 0 8px,var(--paper-2) 8px) 0 0/100% 100% no-repeat,var(--paper-2);
  -webkit-mask:linear-gradient(135deg,transparent 0 4px,#000 4px);mask:linear-gradient(135deg,transparent 0 4px,#000 4px)}
:root[data-skin="cafe"] .noise.open>button::after,:root[data-skin="cafe"] .hes.open button::before{content:"▴";color:var(--ink)}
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
