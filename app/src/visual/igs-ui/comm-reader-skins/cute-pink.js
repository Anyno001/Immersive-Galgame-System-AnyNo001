// 通讯模式皮肤「cute-pink」（超可爱粉 · Lifeline 风格整屏暖甜轻手账流 × 粉薄荷双色四角折角 × 草莓格纹抉择条 × 零气泡零毛玻璃）：
// 组织 C（整屏手账页）：所有讯息沿统一单栏主轴自然流淌，无左右聊天气泡，连发以淡粉点线柔隔，我方以薄荷雾白满宽轻底带区分。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const HEART_PATH = 'M12 20.4c-.4 0-.8-.15-1.1-.43C6.1 15.6 3 12.6 3 8.9 3 6.1 5.15 4 7.85 4c1.6 0 3.12.78 4.15 2.02C13.03 4.78 14.55 4 16.15 4 18.85 4 21 6.1 21 8.9c0 3.7-3.1 6.7-7.9 11.07-.3.28-.7.43-1.1.43z';
const CP_HEART_PINK = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${HEART_PATH}" fill="#f27da4"/></svg>`);
const CP_HEART_MINT = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${HEART_PATH}" fill="#46b5a6"/></svg>`);
const checkSvg = (c) => svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none"><path d="M4.8 10.4l3.5 3.5 7-7.4" stroke="${c}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
const CHECK_PINK = checkSvg('#ee7ca4');
const CHECK_MINT = checkSvg('#2fb3a2');

const corner = (d, c) => svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="${d}" stroke="${c}" stroke-opacity=".78" stroke-width="1.5" stroke-linecap="round"/></svg>`);
const C_TL = corner('M.75 15V11A10.25 10.25 0 0 1 11 .75H15', '#f286ac');
const C_TR = corner('M1 .75H5A10.25 10.25 0 0 1 15.25 11V15', '#f286ac');
const C_BL = corner('M.75 1V5A10.25 10.25 0 0 0 11 15.25H15', '#f286ac');
const C_BR = corner('M15.25 1V5A10.25 10.25 0 0 1 5 15.25H1', '#46b5a6');

const SLASHES = 'linear-gradient(125deg,transparent 34%,rgba(246,178,204,.16) 34% 42%,transparent 42% 50%,rgba(246,178,204,.13) 50% 58%,transparent 58% 66%,rgba(135,221,209,.15) 66% 76%,transparent 76%)';

export const css = `
:root[data-skin="cute-pink"]{
  --cp-l:22px;
  --bg-a:#fdf1f5;--bg-b:#f8e8ef;--bg-glow:transparent;--dim:transparent;
  --bar:#fff8fb;--bar-line:rgba(242,166,194,.36);
  --ink:#543544;--sub:#8f697c;
  --card:transparent;--card-ink:#543544;
  --card-dim:#fdebf2;--card-dim-ink:#8d6277;
  --me-card:#eefbf8;--me-ink:#2c665f;
  --narr-ink:#7a5668;--noise-ink:#c45c82;--muted:#a67f92;
  --btn:#fffafc;--btn-ink:#543544;--btn-line:rgba(242,166,194,.52);--btn-hover:#ef78a1;
  --btn-on:#ef78a1;--btn-on-ink:#ffffff;
  --btn-off:rgba(255,250,252,.65);--btn-off-ink:#b897a8;--btn-off-line:rgba(242,166,194,.26);
  --cast-line:rgba(242,166,194,.42);--cast-ink:#694658;
  --scene-sky:#fdf1f5;--scene-tower:#f5dfe7;--scene-glow:#ffffff;--scene-op:.85;
  --font:"Yozai","ChillRoundF","PingFang SC","Microsoft YaHei",sans-serif;
  --font-sys:"ChillRoundF","Yozai","PingFang SC","Microsoft YaHei",sans-serif;
  --radius:12px;--card-pad:6px 12px 6px var(--cp-l);--card-bd:0px;
  --gap:8px;--gap-block:22px;--time-gap:16px;--edge:22px;--col-w:568px;
  --lh:1.78;--ls:.025em;--fs:15px;--fs-s:13.5px;--fs-sys:12px;
  --opt-radius:999px;--opt-h:42px;--opt-gap:9px;--opt-pad:8px 42px;--opt-clip:none;
}

:root[data-skin="cute-pink"] .stage{
  background:linear-gradient(155deg,#fff5f9 0%,#fae9f0 56%,#effaf7 100%);
}
:root[data-skin="cute-pink"] .scene{filter:none;opacity:.55}
:root[data-skin="cute-pink"] .scene i{background:rgba(242,166,194,.22)}
:root[data-skin="cute-pink"] .scene .w{display:none}

/* 整屏暖甜轻手账页：薄透奶白画框 + 四角粉/薄荷圆弧折角（零毛玻璃） */
:root[data-skin="cute-pink"] .app{
  position:relative;height:calc(100% - 18px);margin:9px auto;width:min(calc(100% - 18px),var(--col-w));
  border:1px solid rgba(242,166,194,.52);border-radius:18px;
  background:${C_TL} 6px 6px/16px 16px no-repeat,${C_TR} calc(100% - 6px) 6px/16px 16px no-repeat,${C_BL} 6px calc(100% - 6px)/16px 16px no-repeat,${C_BR} calc(100% - 6px) calc(100% - 6px)/16px 16px no-repeat,${SLASHES} right 0 bottom 0/120px 56px no-repeat,rgba(255,250,252,.95);
  box-shadow:0 12px 30px rgba(142,62,96,.12),0 2px 8px rgba(142,62,96,.06);
}
:root[data-skin="cute-pink"] .app::before{
  content:"";position:absolute;inset:6px;border:1px solid rgba(244,176,202,.30);border-radius:12px;pointer-events:none;z-index:0;
}
:root[data-skin="cute-pink"] .scroll{position:relative;z-index:1;padding:0 var(--edge)}
:root[data-skin="cute-pink"] .list{padding:52px 0 40px}

:root[data-skin="cute-pink"] .who{
  margin:4px 0 -4px var(--cp-l);font-family:var(--font-sys);font-size:12px;letter-spacing:.12em;color:#d6648e;
}

/* 对方讯息：Lifeline 单栏通栏手账行（连发无缝合块，行首一颗小草莓爱心，中间淡粉点线分隔，绝非左右气泡） */
:root[data-skin="cute-pink"] .list .card:not(.me):not(.busy):not(.photo){
  align-self:stretch;max-width:none;border-radius:0;padding:8px 14px 8px var(--cp-l);
  background:none;color:var(--card-ink);
}
:root[data-skin="cute-pink"] .list .card:not(.me):not(.busy):not(.photo)::before{
  content:"";position:absolute;left:4px;top:15px;width:9px;height:9px;
  background:${CP_HEART_PINK} center/contain no-repeat;opacity:.85;
}
:root[data-skin="cute-pink"] .list .card:not(.me):not(.busy):not(.photo) + .card:not(.me):not(.busy):not(.photo){
  margin-top:calc(var(--gap) * -0.75);padding-top:9px;
  background:radial-gradient(circle,rgba(242,134,172,.38) 1px,transparent 1.3px) var(--cp-l) 0/8px 2px repeat-x;
}
:root[data-skin="cute-pink"] .list .card:not(.me):not(.busy):not(.photo) + .card:not(.me):not(.busy):not(.photo)::before{
  opacity:.42;
}

/* 我方回应：同样通栏满宽，铺一抹清新薄荷雾白轻底带 + 行首薄荷小爱心（呼应交换手账） */
:root[data-skin="cute-pink"] .list .card.me:not(.busy){
  align-self:stretch;max-width:none;margin:4px 0;padding:10px 16px 10px var(--cp-l);
  border:1px solid rgba(90,196,182,.36);border-radius:10px;
  background:var(--me-card);color:var(--me-ink);
}
:root[data-skin="cute-pink"] .list .card.me:not(.busy)::before{
  content:"";position:absolute;left:7px;top:17px;width:8px;height:8px;
  background:${CP_HEART_MINT} center/contain no-repeat;opacity:.9;
}

/* 照片卡：对齐主左线 */
:root[data-skin="cute-pink"] .list .card.photo{
  align-self:stretch;max-width:none;margin-left:var(--cp-l);padding:7px;
  border:1px solid rgba(242,166,194,.46);border-radius:12px;background:#ffffff;
  box-shadow:0 6px 18px rgba(132,54,88,.08);
}
:root[data-skin="cute-pink"] .card.photo .pic{border-radius:8px}
:root[data-skin="cute-pink"] .card.photo .cap{padding:8px 4px 2px;font-size:13.5px;color:var(--ink)}

/* 正在输入 */
:root[data-skin="cute-pink"] .dots{gap:7px;padding:4px 2px}
:root[data-skin="cute-pink"] .dots i{width:7px;height:7px;background:#f27da4;opacity:.78}
:root[data-skin="cute-pink"] .dots i:nth-child(2){background:#56c4b6}

/* 忙碌条 */
:root[data-skin="cute-pink"] .list .card.busy{
  padding:5px 15px;border-radius:999px;border:1px solid rgba(242,166,194,.42);
  background:#fff4f8;color:#b85a7d;letter-spacing:.08em;
}

/* 时间条：居中草莓点线 */
:root[data-skin="cute-pink"] .time{justify-content:center;gap:10px;color:#b87590;letter-spacing:.10em}
:root[data-skin="cute-pink"] .time::before,:root[data-skin="cute-pink"] .time::after{
  height:3px;opacity:1;background:radial-gradient(circle,rgba(242,134,172,.52) 1.1px,transparent 1.4px) 0 50%/8px 3px repeat-x;
}
:root[data-skin="cute-pink"] .recall{color:#b08498;letter-spacing:.06em}

/* 旁白、杂音、草稿折叠签（对齐主左线） */
:root[data-skin="cute-pink"] .narr{color:var(--narr-ink);padding:2px 6px 2px var(--cp-l)}
:root[data-skin="cute-pink"] .noise{align-self:stretch;text-align:left;max-width:none;padding:0 0 0 var(--cp-l)}
:root[data-skin="cute-pink"] .hes{align-self:center;text-align:center;max-width:92%;padding:0}
:root[data-skin="cute-pink"] .noise>button svg,:root[data-skin="cute-pink"] .hes button i{display:none}
:root[data-skin="cute-pink"] .noise>button,:root[data-skin="cute-pink"] .hes button{
  display:inline-flex;align-items:center;gap:7px;min-height:28px;padding:3px 12px;
  border:1px solid rgba(102,202,189,.44);border-radius:8px 8px 8px 2px;
  background:#effcf9;color:#2f998b;font-size:12px;letter-spacing:.06em;transition:background .16s,color .16s;
}
:root[data-skin="cute-pink"] .noise>button::before,:root[data-skin="cute-pink"] .hes button::before{
  content:"";width:9px;height:9px;flex:none;background:${CP_HEART_MINT} center/contain no-repeat;transition:transform .2s;
}
:root[data-skin="cute-pink"] .noise>button::after,:root[data-skin="cute-pink"] .hes button::after{
  content:"▾";font-size:10px;line-height:1;opacity:.82;transition:transform .2s;
}
:root[data-skin="cute-pink"] .noise.open>button,:root[data-skin="cute-pink"] .hes.open button{background:#fdebf2;border-color:rgba(242,134,172,.52);color:#d65684}
:root[data-skin="cute-pink"] .noise.open>button::before,:root[data-skin="cute-pink"] .hes.open button::before{background-image:${CP_HEART_PINK};transform:scale(1.12)}
:root[data-skin="cute-pink"] .noise.open>button::after,:root[data-skin="cute-pink"] .hes.open button::after{transform:rotate(180deg)}
:root[data-skin="cute-pink"] .noise>button:hover,:root[data-skin="cute-pink"] .hes button:hover{background:#fdebf2;border-color:rgba(242,134,172,.52);color:#d65684}
:root[data-skin="cute-pink"] .noise>button:hover::before,:root[data-skin="cute-pink"] .hes button:hover::before{background-image:${CP_HEART_PINK}}
:root[data-skin="cute-pink"] .noise .raw,:root[data-skin="cute-pink"] .hes .raw{padding:6px 4px 2px 0;color:var(--narr-ink)}

/* 场景播报：通栏奶霜格纹手账段 */
:root[data-skin="cute-pink"] .cast{
  margin:14px 0;padding:12px 16px 13px var(--cp-l);border:1px solid rgba(242,166,194,.42);border-radius:12px;
  background:linear-gradient(90deg,rgba(242,125,164,.06) 50%,transparent 50%) 0 0/10px 10px,linear-gradient(rgba(242,125,164,.06) 50%,transparent 50%) 0 0/10px 10px,#fff8fb;
}
:root[data-skin="cute-pink"] .cast b{color:#d6648e;letter-spacing:.18em;text-align:left}
:root[data-skin="cute-pink"] .cast p{color:var(--cast-ink)}

/* Lifeline 分支抉择条：满宽奶霜胶囊条 + 左端圆徽矢量对勾，悬停/选中切草莓柔格纹 + 薄荷青反差对勾 */
:root[data-skin="cute-pink"] .choices{flex-direction:column;align-items:stretch;gap:9px}
:root[data-skin="cute-pink"] .opt{
  position:relative;text-align:left;border:1px solid rgba(242,166,194,.52);background:var(--btn);color:var(--btn-ink);
  box-shadow:0 7px 18px rgba(132,54,88,.10),0 2px 5px rgba(132,54,88,.05);
  transition:transform .18s ease,background .18s ease,border-color .18s ease,color .18s ease;
}
:root[data-skin="cute-pink"] .opt::before{
  content:"";position:absolute;left:12px;top:50%;width:24px;height:24px;margin-top:-12px;border-radius:999px;
  background:${CHECK_PINK} center/13px 13px no-repeat,#fde3ed;pointer-events:none;
}
:root[data-skin="cute-pink"] .choices.live .opt:hover,:root[data-skin="cute-pink"] .opt.on{
  color:#ffffff;border-color:rgba(255,255,255,.56);transform:translateY(-1.5px);
  background-color:#ef78a1;
  background-image:linear-gradient(90deg,rgba(255,255,255,.12) 50%,transparent 50%),linear-gradient(rgba(255,255,255,.12) 50%,transparent 50%),linear-gradient(100deg,#f488ae 0%,#ea6f9a 100%);
  background-size:10px 10px,10px 10px,100% 100%;
  box-shadow:0 10px 22px rgba(204,76,126,.24);
}
:root[data-skin="cute-pink"] .choices.live .opt:hover::before,:root[data-skin="cute-pink"] .opt.on::before{
  background:${CHECK_MINT} center/14px 14px no-repeat,#f0fffc;box-shadow:inset 0 0 0 1.5px rgba(135,221,209,.75);
}
:root[data-skin="cute-pink"] .opt.on{font-weight:600;transform:none}
:root[data-skin="cute-pink"] .choices.done .opt:not(.on){box-shadow:none;opacity:.55}
`;

export const text = {
    scene: '♡ 此刻小记 ♡',
    busy: (t) => { const s = String(t || '').trim(); return s ? `小小忙一下 · ${s}` : '对方正忙着呢，等一下就回'; },
    time: (t) => t,
    noise1: '小信号飘了一下，没听太清',
    noise2: '甜雾漫过来，字迹有点模糊',
    draft: '写了一半又悄悄擦掉啦',
    recall: '对方轻轻收回了一句话',
};
