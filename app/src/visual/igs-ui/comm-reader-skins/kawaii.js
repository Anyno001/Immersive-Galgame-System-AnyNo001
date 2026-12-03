// 通讯模式皮肤「kawaii」的样式，原样取自效果图 skins/kawaii.css；字体由 IGS 全局已注册的家族提供，素材用 __IGS_ASSET__ 占位符（用前过 resolveSkinAssetUrls）。
export const css = `/* ========== 萌系·可盐可甜（第三轮）
   媒介：现代手机聊天，带一点交换日记的手账感。
   组织 A：对方一口气连发的几条拼成一块冰蓝玻璃，块内一条一行，行与行之间是白色点线（日记横格）；
   云朵尾巴只挂在一块的末尾。隔着时间、选项、旁白才另起一块。
   三层：白到雾蓝的底（干净剪影，不模糊）/ 雾灰蓝玻璃（白边、星纹，第四轮向原版对话框降饱和）/ 柔粉强调（选中、正在输入、时间星、信号格）
   SVG 与依赖 SVG 的规则在 kawaii.js 里拼 ========== */
:root[data-skin="kawaii"]{
  --yk-pink:#d4648e;--yk-pink-hi:#eba2bd;--yk-pink-soft:#f6e4eb;
  --yk-face:#cbd8e9;--yk-edge:#c8d4e4;--yk-deep:#2f4466;--yk-mid:#566d93;
  --bg-a:#f6f8fb;--bg-b:#e2e9f2;--bg-glow:transparent;--dim:transparent;
  --bar:#ffffff;--bar-line:#ffffff;--ink:#2f4466;--sub:#566d93;
  --card:#cbd8e9;--card-ink:#2f4466;--card-dim:#ffffff;--card-dim-ink:#566d93;
  --narr-ink:#435a7e;--noise-ink:#566d93;--muted:#566d93;
  --btn:#ffffff;--btn-ink:#3a5077;--btn-line:transparent;--btn-hover:#faf1f5;
  --btn-on:#d4648e;--btn-on-ink:#ffffff;
  --btn-off:#e5eaf2;--btn-off-ink:#6f8098;--btn-off-line:transparent;
  --flash:#f4d9e4;--time-line:block;
  --font:"ChillRoundF","Microsoft YaHei","PingFang SC",sans-serif;
  --font-sys:"ChillRoundF","Microsoft YaHei","PingFang SC",sans-serif;
  --radius:22px 22px 22px 8px;--card-pad:12px 18px;--card-bd:3px;--gap:12px;--gap-block:28px;--time-gap:16px;
  --lh:1.7;--ls:.03em;--fs:15px;--fs-s:13.5px;--fs-sys:12px;--col-w:580px;--edge:18px;
  --cast-line:#ffffff;--cast-ink:#2f4466;
  --scene-sky:linear-gradient(180deg,#e6ecf4 0%,#eef2f8 100%);--scene-tower:#d9e1ec;--scene-glow:#f6f8fb;--scene-op:1;
  --opt-radius:999px;--opt-h:42px;--opt-gap:10px;--opt-pad:9px 22px;--opt-clip:none;
}
:root[data-skin="kawaii"] body{background:linear-gradient(180deg,var(--bg-a) 0%,var(--bg-b) 100%)}
/* 背景：窗边的干净剪影，边缘清楚，明度贴近底色，不模糊、不打光斑 */
:root[data-skin="kawaii"] .stage{background:none}
:root[data-skin="kawaii"] .scene{inset:0;filter:none}
:root[data-skin="kawaii"] .scene .t1{right:8%;bottom:30%;width:44%;height:48%;clip-path:none;border-radius:999px 999px 10px 10px;background:linear-gradient(#dde4ee,#dde4ee) 50% 0/5px 100% no-repeat,linear-gradient(#dde4ee,#dde4ee) 0 58%/100% 5px no-repeat,#f2f5f9;box-shadow:0 0 0 8px #dde4ee}
:root[data-skin="kawaii"] .scene .w{right:14%;bottom:62%;width:9%;height:auto;aspect-ratio:1;border-radius:50%;background:#ffffff;opacity:1}
:root[data-skin="kawaii"] .scene .t2{left:-8%;bottom:0;width:84%;height:26%;clip-path:none;border-radius:50% 50% 0 0/60% 60% 0 0;background:#dce3ed}

/* ===== 消息：同一次连发拼成一块 ===== */
:root[data-skin="kawaii"] .card:not(.busy){align-self:stretch;max-width:none;border-color:#ffffff;background-color:var(--card);box-shadow:inset 0 2px 0 #dfe7f2,0 10px 12px -8px rgba(74,94,128,.36)}
/* 后面还接着一条：去掉下边和下圆角，投影只留上与两侧 */
:root[data-skin="kawaii"] .card:not(.busy):has(+ .card:not(.busy)){border-bottom-width:0;border-bottom-left-radius:0;border-bottom-right-radius:0;padding-bottom:8px;clip-path:inset(-30px -30px 0 -30px)}
/* 前面已有一条：贴上去，去掉上边，行首是一道白点线（日记横格） */
:root[data-skin="kawaii"] .card:not(.busy) + .card:not(.busy){margin-top:calc(-1 * var(--gap) - 1px);border-top-width:0;border-top-left-radius:0;border-top-right-radius:0;padding-top:10px;box-shadow:0 10px 12px -8px rgba(74,94,128,.36);clip-path:inset(0 -30px -30px -30px)}
:root[data-skin="kawaii"] .card:not(.busy) + .card:not(.busy):has(+ .card:not(.busy)){clip-path:inset(0 -30px 0 -30px)}
:root[data-skin="kawaii"] .card:not(.busy) + .card:not(.busy)::before{content:"";position:absolute;left:21px;right:21px;top:0;height:3px;background:radial-gradient(circle at 2px 1.5px,#ffffff 1.4px,transparent 1.9px) 0 0/8px 3px repeat-x;pointer-events:none}
/* 一块的末尾比块与块之间多留点地方给云朵尾巴 */
:root[data-skin="kawaii"] .card:not(.busy):not(:has(+ .card:not(.busy))):not(:last-child){margin-bottom:8px}

:root[data-skin="kawaii"] .card.photo{padding:7px}
:root[data-skin="kawaii"] .pic{border-radius:15px 15px 15px 6px;background:linear-gradient(160deg,#aec1da 0%,#cfd9e7 55%,#ead6df 100%)}
:root[data-skin="kawaii"] .pic::before{background:#93a8c6}
:root[data-skin="kawaii"] .pic::after{background:#ffffff}
:root[data-skin="kawaii"] .cap{padding:9px 11px 3px}
:root[data-skin="kawaii"] .card:has(> .dots){padding-top:8px;padding-bottom:8px}

/* 忙碌：聊天软件的「离开」状态，白色胶囊里一弯粉月 */
:root[data-skin="kawaii"] .card.busy{display:flex;align-items:center;gap:7px;margin:4px 0;padding:6px 16px 6px 12px;border:0;border-radius:999px;background:#ffffff;color:var(--yk-mid);box-shadow:0 3px 10px rgba(74,94,128,.14);letter-spacing:.06em}

/* 时间条：两端挂粉星的蓝线，像聊天里的日期戳 */
:root[data-skin="kawaii"] .time{gap:8px;color:var(--yk-mid)}
:root[data-skin="kawaii"] .time.mk{font-size:12px;letter-spacing:.08em;padding:0}

/* 旁白 / 杂音 / 草稿 / 撤回 */
:root[data-skin="kawaii"] .narr{color:var(--narr-ink)}
:root[data-skin="kawaii"] .noise>button{letter-spacing:.04em;color:var(--yk-mid)}
:root[data-skin="kawaii"] .recall{color:var(--yk-mid)}
:root[data-skin="kawaii"] .hes button{color:var(--yk-mid)}
:root[data-skin="kawaii"] .hes button:hover{background:#ffffff}
:root[data-skin="kawaii"] .hes .raw{color:#5d7398}

/* 选项：柔和胶囊。白底、柔影，没有硬底投影；选中就是粉色实底 */
:root[data-skin="kawaii"] .choices{gap:10px}
:root[data-skin="kawaii"] .opt{display:inline-flex;align-items:center;justify-content:center;border:0;font-size:14.5px;line-height:1.4;box-shadow:0 3px 12px rgba(74,94,128,.16);transition:background .2s,color .2s,box-shadow .2s,transform .2s}
:root[data-skin="kawaii"] .choices.live .opt:hover{background:var(--btn-hover);color:#b04f77;box-shadow:0 4px 14px rgba(212,100,142,.2);transform:translateY(-1px)}
:root[data-skin="kawaii"] .opt.on{padding-left:14px;font-weight:700;box-shadow:0 4px 14px rgba(212,100,142,.28)}
:root[data-skin="kawaii"] .choices.done .opt:not(.on){box-shadow:none}

/* 场景播报：白色云窗，顶部粉色小标签 */
:root[data-skin="kawaii"] .cast{position:relative;border:0;margin:calc(var(--time-gap) + 16px) 0 calc(var(--time-gap) + 4px);padding:6px 18px 16px;border-radius:6px 6px 24px 24px;background-color:#ffffff;box-shadow:0 5px 14px rgba(74,94,128,.16)}
:root[data-skin="kawaii"] .cast b{position:relative;width:fit-content;margin:-20px auto 10px;padding:3px 14px 4px;border-radius:999px;background:var(--yk-pink);color:#ffffff;font-weight:700;font-size:12.5px;letter-spacing:.16em}
:root[data-skin="kawaii"] .cast p{line-height:1.9;color:var(--cast-ink)}

/* 设置 / 菜单 / 底栏 / 输入 */
:root[data-skin="kawaii"] .gear{width:38px;height:38px;border-radius:0;color:var(--yk-mid)}
:root[data-skin="kawaii"] .gear:hover,:root[data-skin="kawaii"] .gear[aria-expanded="true"]{color:#ffffff}
:root[data-skin="kawaii"] .menu{top:54px;border:3px solid #ffffff;border-radius:20px 6px 20px 20px;background:#e9eef5;box-shadow:0 8px 20px rgba(74,94,128,.24)}
:root[data-skin="kawaii"] .menu p{color:var(--yk-mid)}
:root[data-skin="kawaii"] .seg{background:#ffffff}
:root[data-skin="kawaii"] .seg button{color:var(--yk-mid)}
:root[data-skin="kawaii"] .seg button[aria-pressed="true"]{background:var(--yk-pink);color:#ffffff;font-weight:700}
:root[data-skin="kawaii"] .foot{position:relative;background:#ffffff;border-top:0;padding-top:8px}
:root[data-skin="kawaii"] .input{gap:10px}
:root[data-skin="kawaii"] .input div{height:42px;padding:0 16px 0 36px;border-radius:999px;background-color:#eef2f8;color:#5d7398}
:root[data-skin="kawaii"] .draft.has{color:var(--yk-deep)}
:root[data-skin="kawaii"] .send{width:42px;height:42px;border-radius:50%;background:var(--yk-pink);color:#ffffff;box-shadow:0 3px 10px rgba(212,100,142,.26)}
@keyframes flash{0%{background-color:var(--flash)}100%{background-color:#eef2f8}}

/* ===== 第四轮：对齐与折叠键 =====
   主左对齐线 = 消息正文起点（白边 3 + 内边距 18 = 21px）。旁白、杂音标题、原文都落在这条线上，
   信号格、点线这些行首记号挂在线左侧；选项、草稿、时间条、撤回明确居中。 */
:root[data-skin="kawaii"] .narr,:root[data-skin="kawaii"] .noise{padding-left:21px;padding-right:4px}
:root[data-skin="kawaii"] .noise>button{margin-left:-21px;width:calc(100% + 25px);justify-content:center}
:root[data-skin="kawaii"] .noise .raw{text-align:center}
:root[data-skin="kawaii"] .noise.opts .raw{margin-left:-17px}
:root[data-skin="kawaii"] .noise>button::before{margin-right:0}
:root[data-skin="kawaii"] .narr,:root[data-skin="kawaii"] .noise .raw,:root[data-skin="kawaii"] .hes .raw,:root[data-skin="kawaii"] .cast p{text-wrap:pretty}
:root[data-skin="kawaii"] .noise>button svg{display:none}
`;

/* 萌系·可盐可甜（第三轮）：媒介是现代手机聊天 + 交换日记的手账感。
   翅膀轮廓取自 IGS dialog-theme-yume-kawaii-art.js 的 YK_CREST；三瓣云取翅膀下缘的三段弧 */
  export const text = {
    scene: '那边的样子',
    busy: (t) => { const s = String(t || '').trim(); return s ? `暂时离开 · ${s}` : '对方暂时离开'; },
    time: (t) => t,
    noise1: '信号只剩一格',
    noise2: '滋滋，听不清楚',
    draft: '打完字又删掉了',
    recall: '悄悄撤回了一条消息'
  };
  const R=':root[data-skin="kawaii"]';
  const K=`${R} .card:not(.busy)`;
  const u=(svg)=>`url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const PINK='#d4648e',FACE='#cbd8e9',ICE='#8fa4c2';
  const star=(cx,cy,r)=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.47:r;d+=(i?'L':'M')+(cx+rr*Math.cos(a)).toFixed(2)+' '+(cy+rr*Math.sin(a)).toFixed(2)}return d+'Z'};
  const WING="M0 -4 C26 -22 58 -50 100 -64 C114 -69 122 -56 114 -44 C126 -30 116 -6 98 -8 C108 8 96 24 79 19 C83 36 62 46 50 37 C47 52 20 54 15 43 C5 45 -3 36 0 26 Z";
  const wing=(fill,curl,starFill)=>u(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-14 -80 146 140'><g transform='rotate(-12 55 0)'><path d='${WING}' fill='${fill}' stroke='${fill}' stroke-width='4' stroke-linejoin='round'/><path d='M17 24 c-3 -10 11 -15 16 -7 c3 6 -3 11 -8 8' fill='none' stroke='${curl}' stroke-width='6' stroke-linecap='round'/><path d='${star(62,-12,10)}' fill='${starFill}' stroke='${starFill}' stroke-width='3' stroke-linejoin='round'/></g></svg>`);
  /* 玻璃里的白星纹：固定在视口上，一块里的几行连成一片，不会每行重复同一排 */
  const STARS=u(`<svg xmlns='http://www.w3.org/2000/svg' width='76' height='68'><path d='${star(12,12,4.6)}' fill='#fff' stroke='#fff' stroke-width='1.2' stroke-linejoin='round' opacity='.8'/><path d='${star(52,44,3)}' fill='#fff' stroke='#fff' stroke-width='.9' stroke-linejoin='round' opacity='.65'/><circle cx='62' cy='12' r='1.2' fill='#fff' opacity='.75'/><circle cx='26' cy='54' r='1' fill='#fff' opacity='.65'/></svg>`);
  const STARS_CAST=u(`<svg xmlns='http://www.w3.org/2000/svg' width='72' height='60'><path d='${star(14,12,4.6)}' fill='#dde5f0' stroke='#dde5f0' stroke-width='1.2' stroke-linejoin='round'/><path d='${star(50,40,3)}' fill='#f4e0e8' stroke='#f4e0e8' stroke-width='1' stroke-linejoin='round'/><circle cx='60' cy='10' r='1.3' fill='#dde5f0'/></svg>`);
  /* 三瓣云尾巴：大→中→小，上沿压住白边 */
  const TAIL_D='M0 1 C-1 12 13 17 17 9 C19 18 32 19 33 10 C36 15 45 12 43 1';
  const TAIL=u(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-3 -2 50 21'><path d='${TAIL_D} Z' fill='${FACE}'/><path d='${TAIL_D}' fill='none' stroke='#fff' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/></svg>`);
  const SCALLOP=(fill)=>u(`<svg xmlns='http://www.w3.org/2000/svg' width='46' height='12' viewBox='0 0 46 12'><path d='M0 12 C0 4 9 0 15 5 C18 0 28 0 30 5 C33 1 41 2 42 8 C44 8 46 10 46 12 Z' fill='${fill}'/></svg>`);
  const STAR_MASK=u(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='${star(12,12.6,10.5)}' fill='#000' stroke='#000' stroke-width='2.4' stroke-linejoin='round'/></svg>`);
  const STAR_PINK=u(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='${star(12,12.6,10)}' fill='${PINK}' stroke='${PINK}' stroke-width='2.4' stroke-linejoin='round'/></svg>`);
  const STAR_SOFT=u(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='${star(12,12.6,10)}' fill='#e8a6bf' stroke='#e8a6bf' stroke-width='2.4' stroke-linejoin='round'/></svg>`);
  const MOON=u(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M15.5 3.2A9 9 0 1 0 20.8 15 7.2 7.2 0 0 1 15.5 3.2Z' fill='${PINK}'/><path d='${star(19,5,2.8)}' fill='#e8a6bf'/></svg>`);
  /* 杂音：手机信号格，只亮一格 */
  const SIGNAL=u(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 14'><rect x='0' y='9' width='4' height='5' rx='1.5' fill='${PINK}'/><rect x='7' y='5' width='4' height='9' rx='1.5' fill='#b9c6d8'/><rect x='14' y='1' width='4' height='13' rx='1.5' fill='#b9c6d8'/></svg>`);
  const BADGE=(fill,stroke)=>{let d='';const n=8;for(let i=0;i<n;i++){const a=i*2*Math.PI/n;d+=`<circle cx='${(20+12.5*Math.cos(a)).toFixed(2)}' cy='${(20+12.5*Math.sin(a)).toFixed(2)}' r='6.4'/>`}
    return u(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><g fill='${stroke}'>${d}<circle cx='20' cy='20' r='14'/></g><g fill='${fill}' transform='translate(20 20) scale(.86) translate(-20 -20)'>${d}<circle cx='20' cy='20' r='14'/></g></svg>`)};
  const LINE='#a9b8ce';
  /* 折叠键：交换日记的小贴纸。收起时是粉色「偷看」，展开后变成雾蓝「合上」；一颗小星打头，浅底不描边 */
  const STAR_S=(c)=>u(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='${star(12,12.6,9.5)}' fill='${c}' stroke='${c}' stroke-width='3' stroke-linejoin='round'/></svg>`);
  const cssText=`
${K}{background-image:${STARS};background-size:76px 68px;background-attachment:fixed}
/* 云朵尾巴只挂在一块的末尾 */
${K}:not(:has(+ .card:not(.busy)))::after{content:"";position:absolute;left:10px;bottom:-16px;width:48px;height:20px;background:${TAIL} center/100% 100% no-repeat;pointer-events:none}
${R} .card.busy::before{content:"";flex:none;width:15px;height:15px;background:${MOON} center/contain no-repeat}
/* 正在输入：块里新起一行，三颗粉星依次弹跳 */
${R} .dots{gap:7px;padding:4px 2px 2px}
${R} .dots i{width:13px;height:13px;border-radius:0;background:${PINK};opacity:1;-webkit-mask:${STAR_MASK} center/contain no-repeat;mask:${STAR_MASK} center/contain no-repeat;animation:yk-hop 1.1s cubic-bezier(.3,.7,.4,1) infinite}
${R} .dots i:nth-child(2){animation-delay:.18s}
${R} .dots i:nth-child(3){animation-delay:.36s}
@keyframes yk-hop{0%,60%,100%{transform:translateY(0) scale(.82) rotate(0);opacity:.55}25%{transform:translateY(-6px) scale(1.08) rotate(-14deg);opacity:1}42%{transform:translateY(0) scale(.95,.85)}}
/* 出场：新的一块从尾巴那角轻轻弹出；接在块里的新一行只往下展开 */
${R} .pop{animation:yk-pop .42s cubic-bezier(.3,1.5,.5,1) both;transform-origin:0 100%}
${K} + .card.pop{animation:yk-line .3s ease-out both;transform-origin:50% 0}
@keyframes yk-pop{from{opacity:0;transform:translateY(8px) scale(.86)}to{opacity:1;transform:none}}
@keyframes yk-line{from{opacity:0;transform:scaleY(.6)}to{opacity:1;transform:none}}
/* 时间条：蓝线外端挂粉星 */
${R} .time::before,${R} .time::after{height:12px;opacity:1;border-radius:0;background:${STAR_PINK} left center/11px 11px no-repeat,linear-gradient(${LINE},${LINE}) 14px center/calc(100% - 14px) 2px no-repeat}
${R} .time::after{background:${STAR_PINK} right center/11px 11px no-repeat,linear-gradient(${LINE},${LINE}) 0 center/calc(100% - 14px) 2px no-repeat}
/* 杂音：信号格打头 */
${R} .noise>button::before{content:"";flex:none;width:15px;height:12px;background:${SIGNAL} center/contain no-repeat}
/* 选中：粉底白字，前缀白翅膀 */
${R} .opt.on::before{content:"";flex:none;width:22px;height:20px;margin:0 6px 0 0;background:${wing('#ffffff','#f2c4d5',PINK)} center/contain no-repeat}
/* 场景播报：顶沿三瓣云 */
${R} .cast{background-image:${STARS_CAST};background-size:72px 60px;background-position:10px 8px}
${R} .cast::before{content:"";position:absolute;left:0;right:0;top:-11px;height:12px;background:${SCALLOP('#ffffff')} 0 0/46px 12px repeat-x}
/* 底栏：顶沿三瓣云 */
${R} .foot::before{content:"";position:absolute;left:0;right:0;top:-11px;height:12px;background:${SCALLOP('#ffffff')} 0 0/46px 12px repeat-x}
${R} .input div{background-image:${STAR_SOFT};background-repeat:no-repeat;background-position:14px center;background-size:14px 14px}
${R} .gear{background:${BADGE('#ffffff','#c8d4e4')} center/contain no-repeat}
${R} .gear:hover,${R} .gear[aria-expanded="true"]{background:${BADGE(PINK,'#e9adc3')} center/contain no-repeat}
${R} .noise>button::after,${R} .hes button::after{content:"偷看";display:inline-block;margin-left:4px;padding:3px 9px 3px 19px;border-radius:999px;background:${STAR_S(PINK)} 7px center/9px 9px no-repeat,#f6e4eb;color:#b9557d;font:700 10.5px/1.25 var(--font);letter-spacing:.1em}
${R} .noise.open>button::after,${R} .hes.open button::after{content:"合上";background:${STAR_S(ICE)} 7px center/9px 9px no-repeat,#e4eaf2;color:#566d93}
@media (prefers-reduced-motion:reduce){${R} .dots i,${R} .pop{animation:none!important}${R} .opt{transition:none}}
`;
  export const jsCss = cssText;
