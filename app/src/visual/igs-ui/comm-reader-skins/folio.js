// 通讯模式皮肤「folio」（浮光画笺）：整屏素笺面（C），去卡片感；支持随 --igs-fl-* 变量自动联动「素白雾纱 / 烟墨纯黑」与5套强调色。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const NIB_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 16"><path d="M1 5.4L8.5 5.4L16 1.2L33 8L16 14.8L8.5 10.6L1 10.6ZM16 6.4A1.6 1.6 0 1 0 16 9.6A1.6 1.6 0 1 0 16 6.4Z" fill="#000" fill-rule="evenodd"/></svg>');
const TIME_WING_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 14"><g fill="none" stroke="#000" stroke-linecap="round"><path d="M2 7H56" stroke-width=".95" stroke-opacity=".55"/><path d="M56 7C61 2 69 2 71 5.5C72 7.2 69.5 8.5 68 7.2" stroke-width="1.05"/><path d="M42 7C46 11.5 53 12 57 9.5" stroke-width=".9" stroke-opacity=".75"/></g><path d="M62 7L64.5 4.8L67 7L64.5 9.2Z" fill="#000"/></svg>');
const OPT_LACE_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 42 18"><g fill="none" stroke="#000" stroke-linecap="round"><path d="M40 9H18L12 3L6 9L12 15L18 9" stroke-width="1.1"/><path d="M22 9C25 3.5 32 3 34 6.5C35 8.2 32.8 9 31.6 7.8" stroke-width=".95"/><path d="M22 9C25 14.5 32 15 34 11.5C35 9.8 32.8 9 31.6 10.2" stroke-width=".95"/></g><circle cx="12" cy="9" r="1.6" fill="#000"/></svg>');
const BG_ASTROLABE = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="440" height="760" viewBox="0 0 440 760" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#7c8aa6" stroke-opacity=".13"><circle cx="392" cy="130" r="138" stroke-width="1.1"/><circle cx="392" cy="130" r="116" stroke-width=".75" stroke-dasharray="5 7"/><circle cx="392" cy="130" r="80" stroke-width=".85"/><circle cx="28" cy="640" r="128" stroke-width="1"/><circle cx="28" cy="640" r="100" stroke-width=".7" stroke-dasharray="4 7"/><path d="M-8 560C34 544 68 574 62 612C56 644 26 654 14 634" stroke-width="1.1"/><path d="M54 576Q84 558 100 582Q76 594 54 576Z" stroke-width=".9"/></g><path d="M326 226Q327 234 335 235Q327 236 326 244Q325 236 317 235Q325 234 326 226Z" fill="#7c8aa6" fill-opacity=".16"/></svg>');
const CREST_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 20"><g fill="none" stroke="#000" stroke-linecap="round"><path d="M6 10H52M98 10H144" stroke-width=".9" stroke-opacity=".55"/><path d="M75 2L84 10L75 18L66 10Z" stroke-width="1.05"/><path d="M62 10C56 4 46 4 42 8.5C40.5 10.2 43 12 45 10.6" stroke-width="1"/><path d="M88 10C94 4 104 4 108 8.5C109.5 10.2 107 12 105 10.6" stroke-width="1"/></g><path d="M75 5.2Q75.6 9.4 79.8 10Q75.6 10.6 75 14.8Q74.4 10.6 70.2 10Q74.4 9.4 75 5.2Z" fill="#000"/></svg>');

export const css = `
:root[data-skin="folio"]{
  --fl-ac:var(--igs-fl-accent,#3861ad);
  --fl-ac-ink:var(--igs-fl-accent-ink,#ffffff);
  --fl-soft:var(--igs-fl-soft,#d6e2f5);
  --fl-soft-ink:var(--igs-fl-soft-ink,#1c3870);
  --fl-orn:var(--igs-fl-orn,rgba(54,58,72,.52));
  --fl-orn-soft:var(--igs-fl-orn-soft,rgba(54,58,72,.17));
  --bg-a:var(--igs-fl-bg-deep,#e3e0dc);--bg-b:var(--igs-fl-bg-deep,#e3e0dc);--bg-glow:transparent;--dim:transparent;
  --bar:var(--igs-fl-sheet-bar,rgba(235,232,227,.95));--bar-line:transparent;
  --ink:var(--igs-fl-ink,#1b202a);--sub:var(--igs-fl-muted,#687185);
  --card:transparent;--card-ink:var(--igs-fl-ink,#1b202a);
  --card-dim:transparent;--card-dim-ink:var(--igs-fl-muted,#687185);
  --me-card:var(--fl-soft);--me-ink:var(--fl-soft-ink);
  --narr-ink:var(--igs-fl-ink2,#464e61);--noise-ink:var(--igs-fl-muted,#687185);--muted:var(--igs-fl-muted,#687185);
  --btn:var(--igs-fl-fold-bg,rgba(27,32,42,.075));--btn-ink:var(--igs-fl-ink,#1b202a);--btn-line:transparent;
  --btn-hover:var(--fl-soft);
  --btn-on:var(--fl-ac);--btn-on-ink:var(--fl-ac-ink);
  --btn-off:transparent;--btn-off-ink:var(--igs-fl-muted,#687185);--btn-off-line:transparent;
  --cast-line:var(--fl-orn);--cast-ink:var(--igs-fl-ink2,#464e61);
  --font:"LXGW Neo XiHei","LXGW Neo ZhiSong","PingFang SC","Microsoft YaHei",sans-serif;
  --font-sys:"LXGW Neo ZhiSong","Source Han Serif CN","Cormorant Garamond",serif;
  --radius:0;--card-pad:3px 0 3px 26px;--card-bd:0px;
  --gap:6px;--gap-block:22px;--time-gap:18px;--edge:24px;--col-w:580px;
  --lh:1.8;--ls:.035em;--fs:15px;--fs-s:13.5px;--fs-sys:12px;
  --opt-radius:0;--opt-h:42px;--opt-gap:8px;--opt-pad:9px 38px;--opt-clip:none;
}

:root[data-skin="folio"] .stage{background:var(--bg-a)}
:root[data-skin="folio"] .scene{filter:none;opacity:.32}
:root[data-skin="folio"] .app{
  background:var(--igs-fl-sheet,rgba(240,237,233,.92));
  background-image:${BG_ASTROLABE};
  background-size:cover;background-position:center;background-repeat:no-repeat;
}
:root[data-skin="folio"] .app::before{
  content:"";position:absolute;left:50%;top:42px;transform:translateX(-50%);
  width:110px;height:15px;pointer-events:none;z-index:0;opacity:.7;
  background:var(--fl-orn);-webkit-mask:${CREST_MASK} center/contain no-repeat;mask:${CREST_MASK} center/contain no-repeat;
}
:root[data-skin="folio"][data-scene-mode="corner"]:not([data-no-scene="1"]) .app::before{display:none}
:root[data-skin="folio"] .scroll{padding:0 var(--edge)}
:root[data-skin="folio"] .list{padding:64px 0 44px}
:root[data-skin="folio"] .list .card,:root[data-skin="folio"] .narr,:root[data-skin="folio"] .noise .raw,:root[data-skin="folio"] .cast p{text-wrap:pretty}

/* 对方消息：无卡片方框，直接落笔在画笺面上，行首钢笔尖挂在主左对齐线左侧 */
:root[data-skin="folio"] .list .card{background:none;padding:var(--card-pad);color:var(--card-ink)}
:root[data-skin="folio"] .list .card:not(.busy):not(.photo):not(.me)::before{
  content:"";position:absolute;left:2px;top:11px;width:15px;height:8px;
  background:var(--fl-ac);-webkit-mask:${NIB_MASK} center/contain no-repeat;mask:${NIB_MASK} center/contain no-repeat;opacity:.85;
}
:root[data-skin="folio"] .list .card:not(.busy):not(.photo):not(.me) + .card:not(.busy):not(.photo):not(.me)::before{opacity:.38}
:root[data-skin="folio"] .who{margin:4px 0 -2px 26px;font-family:var(--font-sys);font-size:12.5px;letter-spacing:.16em;color:var(--fl-ac)}

/* 我方消息：无硬边框的纯净浅强调底带 */
:root[data-skin="folio"] .list .card.me{
  background:var(--me-card);color:var(--me-ink);
  padding:11px 16px 12px 26px;margin:4px 0 6px;
}

/* 照片：嵌入主左对齐线，内衬细框 */
:root[data-skin="folio"] .list .card.photo{padding:4px 0 8px 26px;background:none}
:root[data-skin="folio"] .card.photo .pic{border-radius:0;box-shadow:inset 0 0 0 1px var(--fl-orn-soft)}
:root[data-skin="folio"] .card.photo .cap{padding:8px 0 2px;font-family:var(--font-sys);font-size:14px;color:var(--narr-ink)}

/* 忙碌与撤回 */
:root[data-skin="folio"] .list .card.busy{align-self:center;padding:5px 14px;margin:8px 0;font-family:var(--font-sys);font-size:var(--fs-sys);letter-spacing:.14em;color:var(--muted)}
:root[data-skin="folio"] .recall{text-align:center;padding:0;letter-spacing:.1em;color:var(--muted)}

/* 正在输入：钢笔尖轻动配三颗小墨点 */
:root[data-skin="folio"] .dots{align-items:center;gap:6px;padding:6px 0}
:root[data-skin="folio"] .dots i{width:4.5px;height:4.5px;border-radius:50%;background:var(--fl-ac)}

/* 时间条：对称卷蔓花翼 */
:root[data-skin="folio"] .time{justify-content:center;gap:10px;letter-spacing:.16em;color:var(--muted)}
:root[data-skin="folio"] .time::before,:root[data-skin="folio"] .time::after{
  flex:none;width:72px;height:13px;background:var(--fl-orn);opacity:1;
  -webkit-mask:${TIME_WING_MASK} center/contain no-repeat;mask:${TIME_WING_MASK} center/contain no-repeat;
}
:root[data-skin="folio"] .time::after{transform:scaleX(-1)}

/* 旁白、杂音、草稿与专属钢笔尖折叠键（无默认小三角） */
:root[data-skin="folio"] .narr{padding:2px 0 2px 26px;font-family:var(--font-sys);color:var(--narr-ink)}
:root[data-skin="folio"] .noise{align-self:stretch;text-align:left;max-width:none;padding:0 0 0 26px}
:root[data-skin="folio"] .hes{align-self:center;text-align:center;max-width:92%;padding:0}
:root[data-skin="folio"] .noise>button svg,:root[data-skin="folio"] .hes button i{display:none}
:root[data-skin="folio"] .noise>button,:root[data-skin="folio"] .hes button{
  display:inline-flex;align-items:center;gap:7px;min-height:28px;padding:3px 11px;border-radius:0;
  background:var(--igs-fl-fold-bg,rgba(27,32,42,.075));color:var(--igs-fl-fold-ink,#283042);
  font-family:var(--font-sys);font-size:12px;letter-spacing:.08em;transition:background .15s,color .15s;
}
:root[data-skin="folio"] .noise>button::before,:root[data-skin="folio"] .hes button::before{
  content:"";width:14px;height:8px;flex:none;background:var(--fl-ac);
  -webkit-mask:${NIB_MASK} center/contain no-repeat;mask:${NIB_MASK} center/contain no-repeat;
  transition:transform .2s,background .15s;
}
:root[data-skin="folio"] .noise.open>button::before,:root[data-skin="folio"] .hes.open button::before{transform:rotate(90deg)}
:root[data-skin="folio"] .noise>button:hover,:root[data-skin="folio"] .hes button:hover{background:var(--fl-ac);color:var(--fl-ac-ink)}
:root[data-skin="folio"] .noise>button:hover::before,:root[data-skin="folio"] .hes button:hover::before{background:var(--fl-ac-ink)}
:root[data-skin="folio"] .noise .raw{padding:6px 0 4px;color:var(--narr-ink)}
:root[data-skin="folio"] .hes .raw{padding:6px 0 4px;color:var(--muted)}

/* 场景播报 */
:root[data-skin="folio"] .cast{border-top:1px solid var(--fl-orn);border-bottom:1px solid var(--fl-orn);padding:14px 10px 15px 26px;margin:12px 0}
:root[data-skin="folio"] .cast b{text-align:left;color:var(--fl-ac);letter-spacing:.22em;font-size:12px}
:root[data-skin="folio"] .cast p{font-size:14.5px;color:var(--cast-ink)}

/* 回复选项：雕花括弧开放书笺条，选中高饱和实填配反色字 */
:root[data-skin="folio"] .choices{flex-direction:column;align-items:stretch;padding-left:0;gap:8px}
:root[data-skin="folio"] .opt{
  position:relative;width:100%;border:0;text-align:center;font-family:var(--font-sys);letter-spacing:.06em;
  background:linear-gradient(90deg,transparent 8%,var(--fl-orn),transparent 92%) left top/100% 1px no-repeat,
    linear-gradient(90deg,transparent 8%,var(--fl-orn),transparent 92%) left bottom/100% 1px no-repeat,
    var(--btn);
  color:var(--btn-ink);
}
:root[data-skin="folio"] .opt::before,:root[data-skin="folio"] .opt::after{
  content:"";position:absolute;top:50%;width:24px;height:12px;margin-top:-6px;pointer-events:none;
  background:var(--fl-ac);-webkit-mask:${OPT_LACE_MASK} center/contain no-repeat;mask:${OPT_LACE_MASK} center/contain no-repeat;opacity:.75;
}
:root[data-skin="folio"] .opt::before{left:8px}
:root[data-skin="folio"] .opt::after{right:8px;transform:scaleX(-1)}
:root[data-skin="folio"] .choices.live .opt:hover{background:var(--fl-soft);color:var(--fl-soft-ink)}
:root[data-skin="folio"] .opt.on{background:var(--btn-on);color:var(--btn-on-ink);font-weight:600}
:root[data-skin="folio"] .opt.on::before,:root[data-skin="folio"] .opt.on::after{background:var(--btn-on-ink);opacity:.92}
:root[data-skin="folio"] .choices.done .opt:not(.on){opacity:.55}
`;

export const text = {
  scene: '✦ 展笺 · 此时 ✦',
  busy: (t) => { const s = String(t || '').trim(); return s ? `暂且搁笔 · ${s}` : '暂且搁笔，稍后回笺'; },
  time: (t) => t,
  noise1: '笺角墨迹微晕',
  noise2: '纸页轻颤，语声微朦',
  draft: '搁笔片刻，划去了一行草稿',
  recall: '对方轻轻抹去了一行字',
};
