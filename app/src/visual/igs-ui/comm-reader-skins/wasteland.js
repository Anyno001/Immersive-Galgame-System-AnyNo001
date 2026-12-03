// 通讯模式皮肤「wasteland」（废土锈铁 · Lifeline 末世短波无线电满宽终端流 × 四角工业折角 × 切角抉择条 × 零气泡零毛玻璃）：
// 组织 B（满宽电台流）：每条电文通栏对齐铺满，连发紧凑衔接，我方以暖钛炭底 + TX 标头通栏区分，致敬经典 Lifeline 电台叙事。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const WL_HAZARD_MASK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M12 2.6L22.6 20.8H1.4ZM11 8.6H13L12.7 14.8H11.3ZM12 16.2A1.3 1.3 0 1 0 12 18.8A1.3 1.3 0 1 0 12 16.2Z"/></svg>');
const WL_CORNER_TL = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M.75 13V.75H13" stroke="#ded0b4" stroke-opacity=".68" stroke-width="1.2"/><rect x="3.5" y="3.5" width="2" height="2" fill="#e3ae2f" fill-opacity=".85"/></svg>');
const WL_CORNER_TR = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M1 .75H13.25V13" stroke="#e3ae2f" stroke-opacity=".75" stroke-width="1.2"/></svg>');
const WL_CORNER_BL = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M.75 1V13.25H13" stroke="#c86332" stroke-opacity=".75" stroke-width="1.2"/></svg>');
const WL_CORNER_BR = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M1 13.25H13.25V1" stroke="#ded0b4" stroke-opacity=".68" stroke-width="1.2"/></svg>');
const WL_MINI_CORNERS = [
    `${svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M.75 8.25V.75H8.25" stroke="#ded0b4" stroke-opacity=".55" stroke-width="1"/></svg>')} 0 0/9px 9px no-repeat`,
    `${svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M.75 .75H8.25V8.25" stroke="#e3ae2f" stroke-opacity=".65" stroke-width="1"/></svg>')} 100% 0/9px 9px no-repeat`,
    `${svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M.75 .75V8.25H8.25" stroke="#c86332" stroke-opacity=".65" stroke-width="1"/></svg>')} 0 100%/9px 9px no-repeat`,
    `${svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 9 9" fill="none"><path d="M.75 8.25H8.25V.75" stroke="#ded0b4" stroke-opacity=".55" stroke-width="1"/></svg>')} 100% 100%/9px 9px no-repeat`,
].join(',');
const WL_HAZARD_STRIP = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="76" height="5" viewBox="0 0 76 5" fill="none">'
    + '<defs><linearGradient id="m" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#fff" stop-opacity="0"/><stop offset="40%" stop-color="#fff"/><stop offset="100%" stop-color="#fff"/></linearGradient><mask id="k"><rect width="76" height="5" fill="url(#m)"/></mask></defs>'
    + '<g mask="url(#k)" fill="#e3ae2f" fill-opacity=".82">'
    + '<path d="M8 5L12 0H16L12 5Z"/><path d="M18 5L22 0H26L22 5Z"/><path d="M28 5L32 0H36L32 5Z"/><path d="M38 5L42 0H46L42 5Z"/><path d="M48 5L52 0H56L52 5Z"/><path d="M58 5L62 0H66L62 5Z"/><path d="M68 5L72 0H76L72 5Z"/>'
    + '</g></svg>',
);
const WL_MARK_L = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M5 1.2L8.8 5L5 8.8L1.2 5Z" stroke="#ded0b4" stroke-opacity=".65" stroke-width="1"/><circle cx="5" cy="5" r="1.2" fill="#e3ae2f"/></svg>');

export const css = `
:root[data-skin="wasteland"]{
  --bg-a:#151413;--bg-b:#100f0e;--bg-glow:transparent;--dim:transparent;
  --bar:#121110;--bar-line:rgba(214,198,166,.22);
  --ink:#ece3cf;--sub:#a69b86;
  --card:#1d1c1a;--card-ink:#ece3cf;
  --card-dim:#191816;--card-dim-ink:#b9ad94;
  --me-card:#28241f;--me-ink:#f6ecd8;
  --narr-ink:#bdb198;--noise-ink:#e3ae2f;--muted:#978c78;
  --btn:#1e1d1b;--btn-ink:#ece3cf;--btn-line:rgba(214,198,166,.28);--btn-hover:#292723;
  --btn-on:#e3ae2f;--btn-on-ink:#151413;
  --btn-off:#171615;--btn-off-ink:#6b6458;--btn-off-line:rgba(214,198,166,.12);
  --cast-line:rgba(227,174,47,.36);--cast-ink:#ded3bc;
  --scene-sky:#151413;--scene-tower:#0e0d0c;--scene-glow:#c86332;--scene-op:.65;
  --font:"LXGW Neo XiHei","Source Han Sans CN","Microsoft YaHei",sans-serif;
  --font-sys:"Consolas","LXGW Neo XiHei","Microsoft YaHei",monospace;
  --radius:0;--card-pad:10px 16px;--card-bd:0px;
  --gap:9px;--gap-block:22px;--time-gap:18px;--edge:18px;--col-w:568px;
  --lh:1.72;--ls:.04em;--fs:14.5px;--fs-s:13px;--fs-sys:11.5px;
  --opt-radius:0;--opt-h:42px;--opt-gap:9px;--opt-pad:9px 38px;--opt-clip:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);
}

:root[data-skin="wasteland"] .stage{
  background:
    repeating-linear-gradient(90deg,transparent 0 72px,rgba(214,198,166,.028) 72px 73px),
    radial-gradient(ellipse 46% 36% at 100% 100%,rgba(162,78,34,.18),transparent 72%),
    linear-gradient(180deg,#171615,#100f0e);
}
:root[data-skin="wasteland"] .scene{filter:none;opacity:.45}

/* 电台面板外壳：四角工业折角 + 顶部频道微刻度标尺 */
:root[data-skin="wasteland"] .app{
  position:relative;
  background:
    ${WL_CORNER_TL} 10px 10px/14px 14px no-repeat,
    ${WL_CORNER_TR} calc(100% - 10px) 10px/14px 14px no-repeat,
    ${WL_CORNER_BL} 10px calc(100% - 10px)/14px 14px no-repeat,
    ${WL_CORNER_BR} calc(100% - 10px) calc(100% - 10px)/14px 14px no-repeat,
    repeating-linear-gradient(90deg,rgba(214,198,166,.20) 0 1px,transparent 1px 18px) left 32px top 14px/calc(100% - 64px) 4px no-repeat;
}
:root[data-skin="wasteland"] .list{padding:56px 0 44px}
:root[data-skin="wasteland"] .who{
  margin:4px 0 -4px 2px;font-family:var(--font-sys);font-size:11.5px;letter-spacing:.18em;color:#e3ae2f;text-transform:uppercase;
}
:root[data-skin="wasteland"] .who::before{content:"// ";color:#c86332}

/* 对方收报：Lifeline 满宽单栏短波电文条 + 四角微折角 + 右下极窄警示斜纹（零左右气泡） */
:root[data-skin="wasteland"] .list .card:not(.me):not(.busy):not(.photo){
  align-self:stretch;max-width:none;padding:11px 16px 13px;
  background:${WL_MINI_CORNERS},${WL_HAZARD_STRIP} right 10px bottom 4px/64px 4px no-repeat,var(--card);
  box-shadow:inset 0 1px 0 rgba(236,227,207,.10),inset 0 -1px 0 rgba(214,198,166,.12);
}
/* 我方发报：同样满宽通栏，顶部琥珀微线 + 行首等宽 TX 标识 */
:root[data-skin="wasteland"] .list .card.me:not(.busy){
  align-self:stretch;max-width:none;padding:10px 16px 10px 44px;
  background:linear-gradient(90deg,rgba(227,174,47,.72),rgba(200,99,50,.48) 56%,transparent) 0 0/100% 1.5px no-repeat,var(--me-card);
  color:var(--me-ink);
  box-shadow:inset 0 -1px 0 rgba(214,198,166,.12);
}
:root[data-skin="wasteland"] .list .card.me:not(.busy)::before{
  content:"TX>";position:absolute;left:13px;top:12px;font-family:var(--font-sys);font-size:11px;font-weight:700;letter-spacing:.06em;color:#e3ae2f;
}

/* 照片卡：满宽 */
:root[data-skin="wasteland"] .list .card.photo{
  align-self:stretch;max-width:none;padding:8px;border:1px solid rgba(214,198,166,.26);background:#1b1a18;
}
:root[data-skin="wasteland"] .card.photo .pic{border-radius:1px;filter:saturate(.85) contrast(1.04)}
:root[data-skin="wasteland"] .card.photo .cap{padding:8px 4px 2px;font-size:13px;color:var(--ink)}

/* 正在输入：短波信号电平柱 */
:root[data-skin="wasteland"] .dots{align-items:flex-end;gap:4px;height:20px;padding:4px 0}
:root[data-skin="wasteland"] .dots i{width:4px;height:12px;border-radius:0;background:#e3ae2f;opacity:.85}
:root[data-skin="wasteland"] .dots i:nth-child(2){height:16px;background:#c86332}
:root[data-skin="wasteland"] .dots i:nth-child(3){height:9px}

/* 忙碌条 */
:root[data-skin="wasteland"] .list .card.busy{
  padding:5px 14px;border:1px solid rgba(227,174,47,.42);border-radius:0;
  background:rgba(227,174,47,.08);color:#e3ae2f;letter-spacing:.14em;
}

/* 时间条：频段标尺线 */
:root[data-skin="wasteland"] .time{gap:10px;color:#e3ae2f;letter-spacing:.16em}
:root[data-skin="wasteland"] .time::before,:root[data-skin="wasteland"] .time::after{
  height:4px;opacity:1;
  background:repeating-linear-gradient(90deg,rgba(214,198,166,.28) 0 1px,transparent 1px 12px) 0 100%/100% 3px no-repeat,linear-gradient(rgba(214,198,166,.22),rgba(214,198,166,.22)) 0 50%/100% 1px no-repeat;
}
:root[data-skin="wasteland"] .recall{color:var(--muted);letter-spacing:.12em}

/* 旁白、杂音、草稿折叠键 */
:root[data-skin="wasteland"] .narr{color:var(--narr-ink);padding:2px 4px}
:root[data-skin="wasteland"] .noise{align-self:stretch;text-align:left;max-width:none;padding:0}
:root[data-skin="wasteland"] .hes{align-self:center;text-align:center;max-width:92%;padding:0}
:root[data-skin="wasteland"] .noise>button svg,:root[data-skin="wasteland"] .hes button i{display:none}
:root[data-skin="wasteland"] .noise>button,:root[data-skin="wasteland"] .hes button{
  display:inline-flex;align-items:center;gap:7px;min-height:28px;padding:3px 12px;border-radius:0;
  clip-path:polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,5px 100%,0 calc(100% - 5px));
  background:rgba(227,174,47,.12);color:#e3ae2f;font-size:11.5px;letter-spacing:.12em;transition:background .16s,color .16s;
}
:root[data-skin="wasteland"] .noise>button::before,:root[data-skin="wasteland"] .hes button::before{
  content:"";width:10px;height:10px;flex:none;background:#e3ae2f;
  -webkit-mask:${WL_HAZARD_MASK} center/contain no-repeat;mask:${WL_HAZARD_MASK} center/contain no-repeat;
}
:root[data-skin="wasteland"] .noise>button::after,:root[data-skin="wasteland"] .hes button::after{
  content:"▸";font-size:10px;line-height:1;opacity:.82;transition:transform .18s;
}
:root[data-skin="wasteland"] .noise.open>button::after,:root[data-skin="wasteland"] .hes.open button::after{transform:rotate(90deg);opacity:1}
:root[data-skin="wasteland"] .noise>button:hover,:root[data-skin="wasteland"] .hes button:hover{background:#e3ae2f;color:#151413}
:root[data-skin="wasteland"] .noise>button:hover::before,:root[data-skin="wasteland"] .hes button:hover::before{background:#151413}
:root[data-skin="wasteland"] .noise .raw,:root[data-skin="wasteland"] .hes .raw{padding:6px 4px 2px;color:var(--narr-ink)}

/* 场景播报 */
:root[data-skin="wasteland"] .cast{
  margin:14px 0;padding:12px 16px 14px;border-top:1px solid rgba(227,174,47,.42);border-bottom:1px solid rgba(214,198,166,.22);
  background:${WL_HAZARD_STRIP} right 10px bottom 5px/68px 4px no-repeat,rgba(24,23,21,.84);
}
:root[data-skin="wasteland"] .cast b{color:#e3ae2f;letter-spacing:.22em;text-align:left}
:root[data-skin="wasteland"] .cast p{color:var(--cast-ink)}

/* Lifeline 分支抉择条：满宽切角战术电台抉择条 */
:root[data-skin="wasteland"] .choices{flex-direction:column;align-items:stretch;gap:9px}
:root[data-skin="wasteland"] .opt{
  position:relative;text-align:left;border:1px solid rgba(214,198,166,.28);color:var(--btn-ink);letter-spacing:.10em;
  background:${WL_MARK_L} left 14px center/10px 10px no-repeat,linear-gradient(180deg,#232220,#191817);
  transition:background .16s,border-color .16s,color .16s,transform .14s;
}
:root[data-skin="wasteland"] .opt::after{
  content:"//";position:absolute;right:14px;top:50%;transform:translateY(-50%);font-family:var(--font-sys);font-size:11px;color:rgba(214,198,166,.38);pointer-events:none;
}
:root[data-skin="wasteland"] .choices.live .opt:hover{
  border-color:rgba(227,174,47,.68);color:#ffe2a6;transform:translateX(2px);
  background:${WL_MARK_L} left 14px center/10px 10px no-repeat,linear-gradient(180deg,#2d2a26,#1e1d1a);
}
:root[data-skin="wasteland"] .opt.on{
  background:var(--btn-on);border-color:var(--btn-on);color:var(--btn-on-ink);font-weight:700;
}
:root[data-skin="wasteland"] .opt.on::before{
  content:"";position:absolute;left:13px;top:50%;width:12px;height:12px;margin-top:-6px;background:#151413;
  -webkit-mask:${WL_HAZARD_MASK} center/contain no-repeat;mask:${WL_HAZARD_MASK} center/contain no-repeat;
}
:root[data-skin="wasteland"] .opt.on::after{color:rgba(21,20,19,.55)}
:root[data-skin="wasteland"] .choices.done .opt:not(.on){opacity:.48}
`;

export const text = {
    scene: '// 波段态势 //',
    busy: (t) => { const s = String(t || '').trim(); return s ? `信道静默 · ${s}` : '加密波段同步中，暂未回传'; },
    time: (t) => t,
    noise1: '短波静电干扰，字句残缺',
    noise2: '频段漂移，夹杂电流杂音',
    draft: '已取消发送的明文草稿',
    recall: '该条密电已被发送端覆写',
};
