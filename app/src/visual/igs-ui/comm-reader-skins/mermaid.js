// 通讯模式皮肤「mermaid」的样式，原样取自效果图 skins/mermaid.css；字体由 IGS 全局已注册的家族提供，素材用 __IGS_ASSET__ 占位符（用前过 resolveSkinAssetUrls）。
export const css = `/* ========== 深海人鱼（第三轮）==========
   媒介：海螺 / 水中回声——声音被水流带来。
   一次送达 = 一团水体（A 连发合并）：相邻消息拼成同一块珠光半透明面板，块内一条一行。
   出现：水波从行首漾开；正在输入：远处的水声，用一圈圈水纹表示；时间条：水波线（全套唯一用水波线的地方）。
   尾鳍只挂在选中项上。场景层：边缘清楚的海藻/礁石剪影，压暗、降饱和、不模糊。
   剪影 SVG、尾鳍遮罩、水波线、出现动画的挂钩在 mermaid.js。 */
:root[data-skin="mermaid"]{
  --bg-a:#0c1b2c;--bg-b:#0c1b2c;--bg-glow:#0c1b2c;--dim:transparent;
  --bar:#081422;--bar-line:#081422;--ink:#eaf1fa;--sub:#a3b6cc;
  --card:#e3ebf6;--card-ink:#0c2242;--card-dim:#0c1b2c;--card-dim-ink:#a9bbd0;
  --narr-ink:#c3d1e2;--noise-ink:#a3b6cc;--muted:#a3b6cc;
  --btn:#163352;--btn-ink:#eaf1fa;--btn-line:#163352;--btn-hover:#1f4469;
  --btn-on:#eb9ea4;--btn-on-ink:#0b1d38;
  --btn-off:#0f2034;--btn-off-ink:#8499b2;--btn-off-line:#0f2034;
  --flash:#2a5079;--time-line:block;
  --cast-line:transparent;--cast-ink:#d6e2f0;
  /* 中文字体在前：省略号走中文字形 */
  --font:"LXGW Neo ZhiSong","Cormorant Garamond",serif;
  --font-sys:"LXGW Neo ZhiSong","Cormorant Garamond",serif;
  --radius:16px;--card-pad:12px 20px 13px;--card-bd:0px;
  --gap:14px;--gap-block:28px;--time-gap:14px;
  --lh:1.72;--ls:.03em;--fs:16px;--fs-s:14px;--fs-sys:13px;--col-w:560px;
  --scene-sky:#0c1b2c;--scene-tower:#0a1726;--scene-glow:#0c1b2c;--scene-op:1;
  --opt-radius:16px;--opt-h:42px;--opt-gap:10px;--opt-pad:9px 20px;--opt-clip:none;
}

/* ---------- 背景：不模糊、不打光斑，明度均匀 ---------- */
:root[data-skin="mermaid"] body{background:#0c1b2c}
:root[data-skin="mermaid"] .stage{background:none}
:root[data-skin="mermaid"] .scene{filter:none;inset:0}
:root[data-skin="mermaid"] .scene .w{display:none}
/* 远处一座礁岩、近处一段低礁：硬边剪影，只比底色暗一档 */
:root[data-skin="mermaid"] .scene .t1{right:4%;width:30%;height:58%;background:#0a1828;
  clip-path:polygon(18% 100%,22% 62%,14% 48%,24% 30%,34% 26%,40% 12%,52% 8%,58% 20%,70% 24%,74% 40%,86% 52%,82% 70%,90% 100%)}
:root[data-skin="mermaid"] .scene .t2{left:0;width:44%;height:22%;background:#091624;
  clip-path:polygon(0 30%,10% 22%,22% 30%,34% 18%,48% 28%,62% 40%,78% 52%,100% 74%,100% 100%,0 100%)}

/* ---------- 消息：一次送达合成一团珠光水体 ----------
   主左对齐线 = 栏边 16px + 面板内边距 20px。旁白、杂音标题、草稿、照片说明都落在这条线上；
   选项、时间条、撤回明确居中。水体的质感（焦散光网、珠母虹彩边、珠光高光）在 mermaid.js。 */
:root[data-skin="mermaid"] .card:not(.busy){overflow:hidden;border-radius:var(--radius);color:var(--card-ink)}
/* 后面还接着本次送达的下一行：收起下沿 */
:root[data-skin="mermaid"] .card:not(.busy):not(.photo):has(+ .card:not(.busy):not(.photo)){
  border-bottom-left-radius:0;border-bottom-right-radius:0;padding-bottom:3px}
/* 接在上一行后面：贴上去，收起上沿 */
:root[data-skin="mermaid"] .card:not(.busy):not(.photo) + .card:not(.busy):not(.photo){
  margin-top:calc(-1 * var(--gap));border-top-left-radius:0;border-top-right-radius:0;padding-top:3px}

/* 照片：同一块珠光水体，单独送达 */
:root[data-skin="mermaid"] .card.photo.photo{padding:6px 6px 4px}
:root[data-skin="mermaid"] .pic{border-radius:11px;background:linear-gradient(170deg,#3f6a93 0%,#2d4f78 55%,#4f5d8c 100%)}
:root[data-skin="mermaid"] .pic::before{background:#14304f}
:root[data-skin="mermaid"] .pic::after{background:#e4ecf7}
:root[data-skin="mermaid"] .cap{color:var(--card-ink);padding:8px 14px 6px}

/* ---------- 忙碌：她游向深处，海螺静了 ---------- */
:root[data-skin="mermaid"] .card.busy{background:none;color:var(--muted);padding:2px 0 26px;letter-spacing:.14em;position:relative}
:root[data-skin="mermaid"] .card.busy::after{content:"";position:absolute;left:50%;bottom:2px;width:1px;height:20px;
  background:linear-gradient(180deg,#a3b6cc,rgba(163,182,204,0))}

/* ---------- 撤回 / 杂音 / 草稿 / 旁白 ---------- */
:root[data-skin="mermaid"] .recall,:root[data-skin="mermaid"] .time{letter-spacing:.12em}
:root[data-skin="mermaid"] .noise button{letter-spacing:.1em;gap:10px}
/* 旁白 / 杂音 / 草稿：都对齐主线（左内边距 20px），右侧留同样的 20px；避免孤字 */
:root[data-skin="mermaid"] .narr{padding:2px 20px}
:root[data-skin="mermaid"] .noise{padding:0 20px}
:root[data-skin="mermaid"] .narr,:root[data-skin="mermaid"] .noise .raw,:root[data-skin="mermaid"] .hes .raw{text-wrap:pretty;word-break:keep-all;overflow-wrap:anywhere}
:root[data-skin="mermaid"] .cast p{text-wrap:pretty}
:root[data-skin="mermaid"] .hes{align-self:stretch;max-width:none;text-align:left;padding:0 20px}
:root[data-skin="mermaid"] .hes button{position:relative;padding:0;gap:10px;border-radius:0}
:root[data-skin="mermaid"] .hes button:hover{background:none}
/* 草稿行首的三粒小水泡挂在主线左侧 */
:root[data-skin="mermaid"] .hes button i{position:absolute;right:calc(100% + 4px);top:50%;margin-top:-2px;gap:2px}
:root[data-skin="mermaid"] .hes button i b{width:4px;height:4px;background:none;opacity:.8;box-shadow:inset 0 0 0 1px currentColor}
:root[data-skin="mermaid"] .hes .raw{padding:2px 0 4px}
/* 折叠键的位置、尺寸见 mermaid.js（贴耳细听 / 收起） */
:root[data-skin="mermaid"] .noise button svg{display:none}

/* ---------- 场景播报：一段更深的水，不加线 ---------- */
:root[data-skin="mermaid"] .cast{border:0;padding:14px 20px 18px;border-radius:var(--radius);background:rgba(6,16,28,.72)}
:root[data-skin="mermaid"] .cast b{margin-bottom:10px;letter-spacing:.36em;color:#b9c9dc}
:root[data-skin="mermaid"] .cast p{line-height:1.9}

/* ---------- 选项 ---------- */
:root[data-skin="mermaid"] .opt{border:0;font-size:14.5px;letter-spacing:.05em;box-shadow:inset 0 1px 0 rgba(234,241,250,.2);transition:background .2s,color .2s}
:root[data-skin="mermaid"] .choices.done .opt:not(.on){box-shadow:none}
:root[data-skin="mermaid"] .opt.on{box-shadow:inset 0 1px 0 rgba(255,236,238,.75);padding-left:14px}

/* ---------- 底栏 ---------- */
:root[data-skin="mermaid"] .foot{border-top:0;padding-top:12px}
:root[data-skin="mermaid"] .input{gap:10px}
:root[data-skin="mermaid"] .input div{height:42px;padding:0 18px;border-radius:14px;background:#11263e;color:var(--sub);
  box-shadow:inset 0 1px 3px rgba(0,0,0,.45)}
:root[data-skin="mermaid"] .send{width:42px;height:42px;border-radius:14px;background:#eb9ea4;color:#0b1d38}
:root[data-skin="mermaid"] .gear{background:#163352;color:#d8e3f0}
:root[data-skin="mermaid"] .gear:hover,:root[data-skin="mermaid"] .gear[aria-expanded="true"]{background:#1f4469;color:#fff}
:root[data-skin="mermaid"] .menu{border:0;border-radius:16px;background:#0f2236;box-shadow:inset 0 1px 0 rgba(234,241,250,.18),0 12px 30px rgba(0,0,0,.5)}
:root[data-skin="mermaid"] .seg{background:#081422}
:root[data-skin="mermaid"] .seg button[aria-pressed="true"]{background:#eb9ea4;color:#0b1d38}
`;

/* 深海人鱼（第三轮）：海螺 / 水中回声。
   尾鳍路径取自 IGS 源码 dialog-theme-mermaid.js（FLUKE）；水波线只给时间条。 */
  export const text = {
    scene:'海底所见',
    busy:t=>String(t).replace(/^\[|\]$/g,'').replace(/(.+)正忙/,'$1游向了深处，海螺静了下来'),
    time:t=>String(t).replace(/^(\d+)小时后$/,'潮水退了又涨，$1小时后'),
    noise1:'海螺里水声太大，听不清楚',noise2:'一阵暗流，声音断了',draft:'潮汐送来半句低语'
  };
  const U=s=>`url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  const S='svg xmlns="http://www.w3.org/2000/svg"';
  const R=':root[data-skin="mermaid"]';
  const FLUKE='M30.7 1.5C30.1 6 30.4 10 31 13.2C27.2 12.6 21.8 14.8 17 21.6C20.6 19.6 24.6 19 27.4 19.4C29.4 19.7 30.9 19.2 32 17.9C33.1 19.2 34.6 19.7 36.6 19.4C39.4 19 43.4 19.6 47 21.6C42.2 14.8 36.8 12.6 33 13.2C33.6 10 33.9 6 33.3 1.5Z';
  const FLUKE_MASK=U(`<${S} viewBox="16 0 32 23"><path d="${FLUKE}" fill="#000"/></svg>`);

  /* 时间条的水波线：波长 40、高 8，细线 */
  const WAVE=U(`<${S} width="40" height="8"><path d="M0 4Q10 1 20 4T40 4" fill="none" stroke="#8fa7c2" stroke-width="1.1"/></svg>`);

  /* 海床剪影：远层海藻（高、细、比底色暗一档），近层礁石与海扇（更暗）。硬边，不模糊。 */
  const FAR=U(`<${S} width="520" height="460"><g fill="none" stroke="#0f2135" stroke-linecap="round">
    <path d="M60 460C48 400 76 350 62 290C50 236 74 196 66 140C60 100 72 70 70 40" stroke-width="7"/>
    <path d="M84 460C92 410 70 370 86 320C98 280 80 240 90 200" stroke-width="5"/>
    <path d="M300 460C288 410 312 372 300 320C290 276 310 246 304 206C300 180 308 160 306 140" stroke-width="6"/>
    <path d="M430 460C440 420 420 390 434 350C444 320 430 296 438 268" stroke-width="5"/>
  </g></svg>`);
  const NEAR=U(`<${S} width="520" height="200"><g fill="#07111c">
    <path d="M0 200V150Q26 132 52 140Q80 120 112 136Q140 146 168 134Q206 112 238 132Q262 146 290 140Q330 128 360 142Q400 152 430 138Q470 122 520 146V200Z"/>
  </g><g fill="none" stroke="#07111c" stroke-linecap="round" stroke-width="3">
    <path d="M200 132V96M200 112L184 92M184 92L178 74M184 92L170 88M200 104L216 84M216 84L222 66M216 84L232 80M200 96L196 72"/>
    <path d="M452 136C446 110 460 92 452 66C446 46 456 30 452 14" stroke-width="5"/>
    <path d="M470 134C476 116 466 100 474 82" stroke-width="4"/>
  </g></svg>`);

  /* 水底焦散光网：不规则的细光纹，白线叠在珠光面板上，只亮一点点 */
  const CAUSTIC=U(`<${S} width="200" height="200"><g fill="none" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".34">
    <path d="M0 42C26 30 48 58 78 46S132 20 162 36 192 48 200 42"/>
    <path d="M0 116C22 104 44 130 74 120S120 96 150 110 186 126 200 116"/>
    <path d="M0 178C30 166 58 188 92 176S146 156 172 170 196 182 200 178"/>
    <path d="M34 0C44 30 22 62 38 92S24 150 40 176 34 200 34 200"/>
    <path d="M108 0C96 24 122 56 104 88S118 142 100 170 108 200 108 200"/>
    <path d="M160 0C172 34 148 70 164 100S150 150 168 178 160 200 160 200"/>
  </g></svg>`);
  /* 珠光高光：顺着左上圆角的一道细弧，向右淡出 */
  const GLINT=U(`<${S} width="150" height="24"><defs><linearGradient id="g" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".18" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path d="M5 22Q5 5 22 4.5H148" fill="none" stroke="url(#g)" stroke-width="1.6" stroke-linecap="round"/></svg>`);
  /* 折叠键记号：几粒水泡往上浮（收起时往下沉） */
  const BUB_UP=U(`<${S} width="12" height="14"><g fill="none" stroke="#dbe6f3" stroke-width="1.2"><circle cx="4" cy="10.5" r="2.6"/><circle cx="8.6" cy="5.2" r="1.9"/><circle cx="5.2" cy="1.9" r="1.1"/></g></svg>`);
  const BUB_DN=U(`<${S} width="12" height="14"><g fill="none" stroke="#dbe6f3" stroke-width="1.2"><circle cx="4" cy="3.5" r="2.6"/><circle cx="8.6" cy="8.8" r="1.9"/><circle cx="5.2" cy="12.1" r="1.1"/></g></svg>`);
  const BASE='linear-gradient(90deg,rgba(228,237,249,.95) 0%,rgba(217,230,245,.94) 55%,rgba(226,224,244,.95) 100%)';
  const IRIS='linear-gradient(160deg,#f3c9d6 0%,#d8cff4 26%,#bfe2ef 52%,#efe4c4 76%,#f3c9d6 100%)';

  const cssText=`
/* 水体面板：底色 + 焦散光网（随视口固定，连发合块后光纹不断开） */
${R} .card:not(.busy){background:${CAUSTIC} 0 0/200px 200px fixed,${BASE};
  box-shadow:inset 0 -1px 0 rgba(140,164,200,.35)}
/* 一块水体的第一行：多一道珠光高光 */
${R} .card:not(.busy):not(.card:not(.busy):not(.photo) + .card){background:${GLINT} 0 0/150px 24px no-repeat,${CAUSTIC} 0 0/200px 200px fixed,${BASE}}
${R} .card:not(.busy):not(.photo):has(+ .card:not(.busy):not(.photo)){box-shadow:none}
/* 珠母虹彩边：1.5px 的一圈，块内衔接处向外溢出被裁掉，只描整块的外轮廓 */
${R} .card:not(.busy)::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.5px;pointer-events:none;
  background:${IRIS} fixed;opacity:.95;
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
${R} .card:not(.busy):not(.photo):has(+ .card:not(.busy):not(.photo))::before{bottom:-4px}
${R} .card:not(.busy):not(.photo) + .card:not(.busy):not(.photo)::before{top:-4px}
${R} .pic{position:relative;z-index:1}

/* 折叠键：一枚浅珠光小底，水泡往上浮 =「贴耳细听」，往下沉 =「收起」；不加描边 */
${R} .noise button::after,${R} .hes button::after{content:"贴耳细听";display:inline-block;padding:3px 9px 3px 22px;border-radius:999px;
  background:${BUB_UP} 8px 50%/10px 12px no-repeat,rgba(219,230,243,.13);color:#dbe6f3;
  font:11px/1.35 var(--font-sys);letter-spacing:.12em;text-decoration:none}
${R} .noise.open button::after,${R} .hes.open button::after{content:"收起";background:${BUB_DN} 8px 50%/10px 12px no-repeat,rgba(219,230,243,.13)}
${R} .noise button:hover::after,${R} .hes button:hover::after{background-color:rgba(219,230,243,.22)}

${R} .scene::before,${R} .scene::after{content:"";position:absolute;left:0;right:0;bottom:0;pointer-events:none}
${R} .scene::before{height:460px;background:${FAR} left bottom/520px 460px repeat-x}
${R} .scene::after{height:200px;background:${NEAR} -140px bottom/520px 200px repeat-x}

/* 时间条：两侧水波线，向外淡出 */
${R} .time{gap:12px}
${R} .time::before,${R} .time::after{height:8px;opacity:1;background:${WAVE} center/40px 8px repeat-x}
${R} .time::before{-webkit-mask-image:linear-gradient(90deg,transparent,#000 70%);mask-image:linear-gradient(90deg,transparent,#000 70%)}
${R} .time::after{-webkit-mask-image:linear-gradient(270deg,transparent,#000 70%);mask-image:linear-gradient(270deg,transparent,#000 70%)}

/* 正在输入：远处的细微水声——行首一圈圈水纹由小到大散开，后面一行小字 */
${R} .dots{position:relative;display:block;height:var(--fs);box-sizing:content-box;padding:calc((var(--fs) * var(--lh) - var(--fs)) / 2) 0 calc((var(--fs) * var(--lh) - var(--fs)) / 2) 34px}
${R} .dots::after{content:"远处有水声……";display:block;font-size:var(--fs-s);line-height:var(--fs);letter-spacing:.08em;color:#4a6384}
${R} .dots i{position:absolute;left:2px;top:50%;width:26px;height:12px;margin-top:-6px;border-radius:50%;background:none;opacity:0;
  box-shadow:inset 0 0 0 1.5px #b8566a;animation:mm-ring 2.1s ease-out infinite}
${R} .dots i:nth-child(2){animation-delay:.7s}
${R} .dots i:nth-child(3){animation-delay:1.4s}
@keyframes mm-ring{0%{transform:scale(.15);opacity:0}15%{opacity:1}100%{transform:scale(1);opacity:0}}

/* 出现：新到的一行，水波从行首漾开，字从水里浮出来 */
${R} .card.mm-in::after{content:"";position:absolute;left:20px;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;pointer-events:none;
  box-shadow:0 0 0 1px rgba(80,112,150,.55);animation:mm-spread .9s ease-out both}
${R} .card.mm-in{animation:mm-rise .5s ease-out both}
${R} .card.pop{animation:mm-rise .5s ease-out both}
@keyframes mm-spread{from{transform:scale(.2);opacity:1}to{transform:scale(14);opacity:0}}
@keyframes mm-rise{from{color:transparent}to{color:var(--card-ink)}}

/* 选中项：尾鳍前缀 */
${R} .opt.on::before{content:"";display:inline-block;width:17px;height:12px;margin-right:8px;vertical-align:-1px;background:currentColor;
  -webkit-mask:${FLUKE_MASK} center/contain no-repeat;mask:${FLUKE_MASK} center/contain no-repeat}

@media (prefers-reduced-motion:reduce){${R} .dots i,${R} .card.mm-in,${R} .card.mm-in::after{animation:none!important}${R} .dots i:first-child{opacity:1}}
`;
  export const jsCss = cssText;

  /* 页面加载后才进来的消息行挂上 mm-in，播一次漾开；list 为消息列表容器，返回卸载函数 */
  export function mount(list){
    const mo=new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){
      if(n.nodeType===1&&n.classList.contains('card')&&!n.classList.contains('busy')&&!n.querySelector('.dots')){
        n.classList.add('mm-in');n.addEventListener('animationend',e=>{if(e.pseudoElement)n.classList.remove('mm-in')})}
    }});
    mo.observe(list,{childList:true});
    return ()=>mo.disconnect();
  }
