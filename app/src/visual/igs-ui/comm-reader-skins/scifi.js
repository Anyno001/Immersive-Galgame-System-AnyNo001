// 通讯模式皮肤「scifi」的样式，原样取自效果图 skins/scifi.css；字体由 IGS 全局已注册的家族提供，素材用 __IGS_ASSET__ 占位符（用前过 resolveSkinAssetUrls）。
export const css = `/* ========== 科幻：冷青蓝、细线、四角折线、极淡扫描线、等宽系统小字 ========== */
:root[data-skin="scifi"]{
  --bg-a:#060d18;--bg-b:#0c1a2c;--bg-glow:#12304a;--dim:rgba(0,0,0,.12);
  --bar:#08111d;--bar-line:#1a3248;--ink:#e8fbff;--sub:#8ea6bd;
  --me-card:#132a3b;--me-ink:#effbff;
  --card:#0f1b2b;--card-ink:#e8fbff;--card-dim:#0b1522;--card-dim-ink:#86a3bd;
  --narr-ink:#9bb3c9;--noise-ink:#8fb0c8;--muted:#8ea6bd;
  --btn:#14263a;--btn-ink:#e8fbff;--btn-line:#14263a;--btn-hover:#16283d;
  --btn-on:#c9f6ff;--btn-on-ink:#06222e;
  --btn-off:#0b1522;--btn-off-ink:#4f677d;--btn-off-line:#0b1522;
  --flash:#17435a;--time-line:none;--hl:#78e8ff;
  --font:"LXGW Neo XiHei","Source Han Sans CN","Microsoft YaHei",sans-serif;
  --font-sys:ui-monospace,"Cascadia Mono",Consolas,"Source Han Sans CN","Microsoft YaHei",monospace;
  --radius:3px;--card-pad:9px 14px;--card-bd:1px;--gap:8px;--lh:1.55;--ls:.03em;--fs:15px;--fs-s:13px;--fs-sys:11px;
  --cast-line:rgba(120,232,255,.26);--cast-ink:#c3dbe9;
  --scene-sky:linear-gradient(180deg,#0f3350,#0a1626 70%);--scene-tower:#050c16;--scene-glow:#78e8ff;--scene-op:.6;
  --col-w:560px;--gap-block:20px;--time-gap:6px;
  --opt-radius:0;--opt-h:38px;--opt-gap:8px;--opt-pad:6px 20px;
  --opt-clip:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);
}
:root[data-skin="scifi"] .stage{background:radial-gradient(110% 70% at 80% 0%,var(--bg-glow),transparent 62%)}
:root[data-skin="scifi"] .card.busy{border-color:#17293b}
:root[data-skin="scifi"] .time{justify-content:center;text-align:center}
:root[data-skin="scifi"] .noise>button{justify-content:center;width:100%}
:root[data-skin="scifi"] .noise .raw{text-align:center}
:root[data-skin="scifi"] .dots i{background:#78e8ff}
:root[data-skin="scifi"] .pic{border-radius:2px;background:linear-gradient(155deg,#2c5f86 0%,#2e3f7a 55%,#6d5aa6 100%)}
:root[data-skin="scifi"] .pic::before{background:#14223a}
:root[data-skin="scifi"] .pic::after{background:#c9f6ff}
:root[data-skin="scifi"] .menu{border-radius:6px}

/* 折叠键：终端开关，等宽小字「[+] 展开 / [−] 收起」，青色浅底，不描边 */
:root[data-skin="scifi"] .noise>button svg,:root[data-skin="scifi"] .hes button i{display:none}
:root[data-skin="scifi"] .noise>button::after,:root[data-skin="scifi"] .hes button::after{content:"[+] 展开";margin-left:4px;padding:4px 8px;background:rgba(120,232,255,.12);color:#9fefff;font:600 10px/1 var(--font-sys);letter-spacing:.1em}
:root[data-skin="scifi"] .noise.open>button::after,:root[data-skin="scifi"] .hes.open button::after{content:"[−] 收起"}
`;

/* 以下素材原样取自 IGS 对话框皮肤源文件（科幻：dialog-theme-scifi.js；魔法星夜：dialog-theme-css-skins.js），只做挂载位置调整 */
  const svgUrl=(svg)=>`url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  let cssText='';
  export const text = {
    scene: '— 环境回传 —',
    busy: (t) => { const s = String(t || '').trim(); return s ? `[信号中继中 · ${s}]` : '[信号中继中 · 对方离线]'; },
    time: (t) => '—— ' + t + ' ——',
    noise1: '—— 信号干扰 ——',
    noise2: '—— 信号干扰 ——',
    draft: '未现的字符散作了微光',
    recall: '[对方撤回了一条传输记录]'
  };
    const HOLO='120,232,255';const holo=(a)=>`rgba(${HOLO},${a})`;                                  // scifi.js 第 8、12 行
    const bar=(at,size)=>`linear-gradient(${holo('.95')},${holo('.95')}) ${at}/${size} no-repeat`;   // 第 25 行
    const SCIFI_CORNERS=(len,width)=>['left top','right top','left bottom','right bottom']
      .map((at)=>`${bar(at,`${len}px ${width}px`)},${bar(at,`${width}px ${len}px`)}`).join(',');       // 第 26–27 行
    const ICE_ME='210,247,255';
    const mbar=(at,size)=>`linear-gradient(rgba(${ICE_ME},.92),rgba(${ICE_ME},.92)) ${at}/${size} no-repeat`;
    const SCIFI_CORNERS_ME=(len,width)=>['left top','right bottom'].map((at)=>`${mbar(at,`${len}px ${width}px`)},${mbar(at,`${width}px ${len}px`)}`).join(',');
    const SCIFI_RETICLE_MASK=svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="none" stroke="#000" stroke-width="2" d="M3.5 8V3.5H8M16 3.5H20.5V8M20.5 16V20.5H16M8 20.5H3.5V16"/><path d="M12 7.5L16.5 12L12 16.5L7.5 12Z"/></svg>'); // 第 22 行
    const SCAN=`repeating-linear-gradient(0deg,${holo('.05')} 0 1px,transparent 1px 5px)`;            // 第 32 行
    const PLUS=`${svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44'><path d='M22 18.5v7M18.5 22h7' stroke='rgb(${HOLO})' stroke-width='1' opacity='.1'/></svg>`)} 0 0/44px 44px repeat`; // 第 34 行，改为铺满
    cssText=`:root[data-skin="scifi"] .stage::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:${SCAN},${PLUS}}
:root[data-skin="scifi"] .card:not(.busy){background:${SCIFI_CORNERS(8,1)},var(--card)}
:root[data-skin="scifi"] .card.me:not(.busy){background:${SCIFI_CORNERS_ME(8,1)},linear-gradient(135deg,#153146 0%,#112536 100%);box-shadow:inset 0 0 0 1px rgba(170,236,255,.16);letter-spacing:.05em}
:root[data-skin="scifi"] .opt{position:relative}
:root[data-skin="scifi"] .opt.on{padding-left:38px}
:root[data-skin="scifi"] .opt.on::before{content:"";position:absolute;left:12px;top:50%;width:14px;height:14px;margin-top:-7px;background:#06222e;-webkit-mask:${SCIFI_RETICLE_MASK} center/contain no-repeat;mask:${SCIFI_RETICLE_MASK} center/contain no-repeat}`;
  export const jsCss = cssText;
