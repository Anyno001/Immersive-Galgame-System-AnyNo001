// 通讯模式皮肤「manga」（黑白漫画 · Lifeline 满宽漫画连格原稿流 × 1.5px 锐墨分格 × 羽化网点 × 斜切抉择条 × 零气泡零毛玻璃）：
// 组织 A（满宽连格分镜）：对方连发的多句拼成同一格满宽漫画分镜，格内以细线轻隔；我方回应为满宽反白墨黑分镜格，高对比利落节奏。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const STAR_PATH = 'M12 1.4L14.4 9.6L22.6 12L14.4 14.4L12 22.6L9.6 14.4L1.4 12L9.6 9.6Z';
const STAR_DARK = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${STAR_PATH}" fill="#141518"/></svg>`);
const STAR_LIGHT = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${STAR_PATH}" fill="#fcfaf6"/></svg>`);
const STAR_OUTLINE = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${STAR_PATH}" fill="none" stroke="#141518" stroke-width="1.8"/></svg>`);

const bracket = (d) => svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 10 10"><path d="${d}" fill="none" stroke="#141518" stroke-width="1.4" stroke-linecap="square"/></svg>`);
const B_TL = bracket('M.7 10V.7H10');
const B_TR = bracket('M0 .7H9.3V10');
const B_BL = bracket('M.7 0V9.3H10');
const B_BR = bracket('M0 9.3H9.3V0');

const HALFTONE_BR = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="44" viewBox="0 0 96 44">'
    + '<defs><pattern id="p" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1" fill="#141518" fill-opacity=".18"/></pattern>'
    + '<radialGradient id="g" cx="100%" cy="100%" r="86%"><stop offset="0%" stop-color="#fff"/><stop offset="42%" stop-color="#fff" stop-opacity=".4"/><stop offset="100%" stop-color="#fff" stop-opacity="0"/></radialGradient>'
    + '<mask id="m"><rect width="96" height="44" fill="url(#g)"/></mask></defs>'
    + '<rect width="96" height="44" fill="url(#p)" mask="url(#m)"/></svg>',
);

export const css = `
:root[data-skin="manga"]{
  --bg-a:#efede7;--bg-b:#e8e5de;--bg-glow:transparent;--dim:transparent;
  --bar:#fcfaf6;--bar-line:#141518;
  --ink:#141518;--sub:#4d515c;
  --card:#fcfaf6;--card-ink:#141518;
  --card-dim:#f1efe9;--card-dim-ink:#2b2d33;
  --me-card:#141518;--me-ink:#fcfaf6;
  --narr-ink:#2b2d33;--noise-ink:#141518;--muted:#686c78;
  --btn:#fcfaf6;--btn-ink:#141518;--btn-line:#141518;--btn-hover:#141518;
  --btn-on:#141518;--btn-on-ink:#fcfaf6;
  --btn-off:#f1efe9;--btn-off-ink:#878b96;--btn-off-line:rgba(20,21,24,.22);
  --cast-line:#141518;--cast-ink:#141518;
  --scene-sky:#efede7;--scene-tower:#dedbd3;--scene-glow:#fcfaf6;--scene-op:.65;
  --font:"Source Han Sans CN","LXGW Neo XiHei","Microsoft YaHei",sans-serif;
  --font-sys:"Smiley Sans","Source Han Sans CN","Microsoft YaHei",sans-serif;
  --radius:0;--card-pad:10px 16px;--card-bd:0px;
  --gap:11px;--gap-block:22px;--time-gap:18px;--edge:20px;--col-w:560px;
  --lh:1.74;--ls:.03em;--fs:14.5px;--fs-s:13px;--fs-sys:12px;
  --opt-radius:0;--opt-h:42px;--opt-gap:9px;--opt-pad:9px 26px 9px 38px;--opt-clip:polygon(10px 0,100% 0,calc(100% - 10px) 100%,0 100%);
}

:root[data-skin="manga"] .stage{
  background:radial-gradient(circle,rgba(20,21,24,.06) 1px,transparent 1.2px) 0 0/14px 14px,#efede7;
}
:root[data-skin="manga"] .scene{filter:none;opacity:.35}

/* 原稿纸画版 */
:root[data-skin="manga"] .app{
  position:relative;height:calc(100% - 16px);margin:8px auto;width:min(calc(100% - 16px),var(--col-w));
  border:1.5px solid #141518;background:#fcfaf6;
  box-shadow:0 14px 32px rgba(14,16,20,.14),0 2px 8px rgba(14,16,20,.08);
}
:root[data-skin="manga"] .app::before{
  content:"";position:absolute;inset:5px;border:1px solid rgba(20,21,24,.20);pointer-events:none;z-index:0;
}
:root[data-skin="manga"] .scroll{position:relative;z-index:1;padding:0 var(--edge)}
:root[data-skin="manga"] .list{padding:52px 0 42px}

:root[data-skin="manga"] .who{
  display:inline-block;align-self:flex-start;margin:4px 0 -4px;padding:1px 12px 1px 10px;
  background:#141518;color:#fcfaf6;clip-path:polygon(0 0,100% 0,calc(100% - 6px) 100%,0 100%);
  font-family:var(--font-sys);font-size:12px;letter-spacing:.12em;
}

/* 对方消息：Lifeline 满宽连格漫画分镜（连发无缝拼入同一漫格，格内细线轻隔，绝非聊天气泡） */
:root[data-skin="manga"] .list .card:not(.me):not(.busy):not(.photo){
  align-self:stretch;max-width:none;padding:9px 18px;
  background:#fcfaf6;
  box-shadow:inset 1.5px 0 0 #141518,inset -1.5px 0 0 #141518;
}
:root[data-skin="manga"] .list .card:not(.me):not(.busy):not(.photo):not(.card:not(.me):not(.busy):not(.photo) + *){
  padding-top:13px;border-top:1.5px solid #141518;
  background:${B_TL} 5px 5px/10px 10px no-repeat,${B_TR} calc(100% - 5px) 5px/10px 10px no-repeat,#fcfaf6;
}
:root[data-skin="manga"] .list .card:not(.me):not(.busy):not(.photo) + .card:not(.me):not(.busy):not(.photo){
  margin-top:calc(var(--gap) * -1);padding-top:9px;
  background:linear-gradient(90deg,transparent,rgba(20,21,24,.18) 14%,rgba(20,21,24,.18) 86%,transparent) 0 0/100% 1px no-repeat,#fcfaf6;
}
:root[data-skin="manga"] .list .card:not(.me):not(.busy):not(.photo):not(:has(+ .card:not(.me):not(.busy):not(.photo))){
  padding-bottom:13px;border-bottom:1.5px solid #141518;
  background:${B_BL} 5px calc(100% - 5px)/10px 10px no-repeat,${B_BR} calc(100% - 5px) calc(100% - 5px)/10px 10px no-repeat,${HALFTONE_BR} right bottom/96px 44px no-repeat,#fcfaf6;
}
:root[data-skin="manga"] .list .card:not(.me):not(.busy):not(.photo):not(.card:not(.me):not(.busy):not(.photo) + *):not(:has(+ .card:not(.me):not(.busy):not(.photo))){
  background:${B_TL} 5px 5px/10px 10px no-repeat,${B_TR} calc(100% - 5px) 5px/10px 10px no-repeat,${B_BL} 5px calc(100% - 5px)/10px 10px no-repeat,${B_BR} calc(100% - 5px) calc(100% - 5px)/10px 10px no-repeat,${HALFTONE_BR} right bottom/96px 44px no-repeat,#fcfaf6;
}

/* 我方回应：满宽通栏反白墨黑分镜格 + 左端白色 ✦ 标 */
:root[data-skin="manga"] .list .card.me:not(.busy){
  align-self:stretch;max-width:none;padding:11px 18px 11px 34px;
  border:1.5px solid #141518;background:${STAR_LIGHT} 13px center/10px 10px no-repeat,#141518;color:#fcfaf6;
  box-shadow:inset 0 0 0 3px #141518,inset 0 0 0 4px rgba(252,250,246,.32);
}

/* 照片卡：满宽单格插图框 */
:root[data-skin="manga"] .list .card.photo{
  align-self:stretch;max-width:none;padding:7px;border:1.5px solid #141518;background:#fcfaf6;
}
:root[data-skin="manga"] .card.photo .pic{border-radius:0;filter:contrast(1.06) saturate(.72)}
:root[data-skin="manga"] .card.photo .cap{padding:8px 2px 2px;font-family:var(--font-sys);font-size:13.5px;color:#141518}

/* 正在输入：三颗实心四角星 ✦ */
:root[data-skin="manga"] .dots{gap:7px;padding:4px 0}
:root[data-skin="manga"] .dots i{width:9px;height:9px;border-radius:0;background:${STAR_DARK} center/contain no-repeat;opacity:.85}

/* 忙碌条 */
:root[data-skin="manga"] .list .card.busy{
  padding:4px 16px;border:1px solid #141518;background:#f1efe9;color:#141518;
  font-family:var(--font-sys);letter-spacing:.12em;
}

/* 时间条 */
:root[data-skin="manga"] .time{gap:10px;color:#141518;font-family:var(--font-sys);letter-spacing:.14em}
:root[data-skin="manga"] .time::before,:root[data-skin="manga"] .time::after{
  height:3px;opacity:1;
  background:radial-gradient(circle,rgba(20,21,24,.45) 1px,transparent 1.3px) 0 50%/6px 3px repeat-x;
}
:root[data-skin="manga"] .recall{font-family:var(--font-sys);color:var(--muted);letter-spacing:.10em}

/* 旁白、杂音、草稿折叠键 */
:root[data-skin="manga"] .narr{padding:4px 8px;color:var(--narr-ink);font-weight:500}
:root[data-skin="manga"] .noise{align-self:stretch;text-align:left;max-width:none;padding:0}
:root[data-skin="manga"] .hes{align-self:center;text-align:center;max-width:92%;padding:0}
:root[data-skin="manga"] .noise>button svg,:root[data-skin="manga"] .hes button i{display:none}
:root[data-skin="manga"] .noise>button,:root[data-skin="manga"] .hes button{
  display:inline-flex;align-items:center;gap:7px;min-height:26px;padding:3px 14px;border-radius:0;
  clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%);
  background:#141518;color:#fcfaf6;font-family:var(--font-sys);font-size:12px;letter-spacing:.10em;
}
:root[data-skin="manga"] .noise>button::before,:root[data-skin="manga"] .hes button::before{
  content:"";width:9px;height:9px;flex:none;background:${STAR_LIGHT} center/contain no-repeat;
}
:root[data-skin="manga"] .noise>button::after,:root[data-skin="manga"] .hes button::after{
  content:"▸";font-size:10px;line-height:1;opacity:.82;transition:transform .18s;
}
:root[data-skin="manga"] .noise.open>button::after,:root[data-skin="manga"] .hes.open button::after{transform:rotate(90deg);opacity:1}
:root[data-skin="manga"] .noise>button:hover,:root[data-skin="manga"] .hes button:hover{background:#343740}
:root[data-skin="manga"] .noise .raw,:root[data-skin="manga"] .hes .raw{padding:6px 4px 2px;color:var(--narr-ink)}

/* 场景播报 */
:root[data-skin="manga"] .cast{
  margin:14px 0;padding:12px 16px;border:1.5px solid #141518;
  background:${HALFTONE_BR} right bottom/110px 44px no-repeat,#f5f3ed;
}
:root[data-skin="manga"] .cast b{color:#141518;font-family:var(--font-sys);letter-spacing:.20em;text-align:left}
:root[data-skin="manga"] .cast p{color:#141518}

/* Lifeline 分支抉择条 */
:root[data-skin="manga"] .choices{flex-direction:column;align-items:stretch;gap:9px}
:root[data-skin="manga"] .opt{
  position:relative;text-align:left;border:1.5px solid #141518;background:${STAR_OUTLINE} left 16px center/12px 12px no-repeat,#fcfaf6;
  color:#141518;font-weight:500;letter-spacing:.05em;transition:background .16s,color .16s,transform .14s;
}
:root[data-skin="manga"] .choices.live .opt:hover,:root[data-skin="manga"] .opt.on{
  background:${STAR_LIGHT} left 16px center/12px 12px no-repeat,repeating-linear-gradient(0deg,rgba(252,250,246,.14) 0 1px,transparent 1px 4px) right center/86px 100% no-repeat,#141518;
  color:#fcfaf6;transform:translateX(2px);
}
:root[data-skin="manga"] .opt.on{font-weight:600;transform:none}
:root[data-skin="manga"] .choices.done .opt:not(.on){opacity:.44}
`;

export const text = {
    scene: '【分镜场景】',
    busy: (t) => { const s = String(t || '').trim(); return s ? `休刊片刻 · ${s}` : '对方正在赶稿中，稍后回格'; },
    time: (t) => t,
    noise1: '网点花屏，台词糊了一格',
    noise2: '油墨蹭开，字迹看不太真',
    draft: '草稿线被橡皮擦掉了',
    recall: '这一格对话被涂白撤回了',
};
