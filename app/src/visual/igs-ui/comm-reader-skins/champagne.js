// 通讯模式皮肤「champagne」（香槟星昼）：
// 左侧贯通光夜垂直星轨刻度轴，对方连发合并贴轴展开（右侧留呼吸负空间 + 四芒星点阵羽化），
// 我方右错轻浮为清透珍珠柔白片（左沿骑缝小白菱），回复选项复刻光夜太阳/弯月抉择条；
// 零毛玻璃、零棕黄、零滥用描边，并随 #igs-overlay[data-igs-scene-time] 五时段实时联动。
import {
    CS_PHASE_MASKS,
    CS_SPARK_MASK,
    CS_STAR_GRID_DARK,
    CS_STAR_GRID_DAWN,
    CS_STAR_GRID_LIGHT,
    CS_STAR_GRID_MOON_DARK,
    CS_STAR_GRID_SILVER,
} from '../dialog-theme-champagne.js';

const ON_TIME = (t) => `#igs-overlay[data-igs-comm-reader="on"][data-igs-scene-time="${t}"] #igs-comm-reader[data-skin="champagne"]`;

export const css = `
:root[data-skin="champagne"]{
  --bg-a:#121319;--bg-b:#0d0e12;--bg-glow:transparent;--dim:rgba(10,11,15,.42);
  --bar:rgba(15,16,22,.82);--bar-line:transparent;
  --ink:#f5f6f8;--sub:#8c91a0;
  --card:rgba(26,27,35,.78);--card-ink:#f5f6f8;
  --card-dim:rgba(22,23,30,.72);--card-dim-ink:#c0c4ce;
  --me-card:linear-gradient(90deg,rgba(248,246,242,.94) 0%,rgba(241,233,218,.92) 100%);--me-ink:#17181d;
  --narr-ink:#c0c4ce;--noise-ink:#f1e5cd;--muted:#8c91a0;
  --btn:rgba(28,30,39,.78);--btn-ink:#f5f6f8;--btn-line:transparent;--btn-hover:rgba(42,45,58,.88);
  --btn-on:#f6f1e6;--btn-on-ink:#17181d;
  --btn-off:rgba(21,22,28,.56);--btn-off-ink:#5f6370;--btn-off-line:transparent;
  --cast-line:transparent;--cast-ink:#c0c4ce;
  --scene-sky:#121319;--scene-tower:#090a0e;--scene-glow:#f1e5cd;--scene-op:.6;
  --font:"LXGW Neo XiHei","PingFang SC","Microsoft YaHei",sans-serif;
  --font-sys:"LXGW Neo ZhiSong","Source Han Serif CN","Cormorant Garamond",serif;
  --radius:4px;--card-pad:12px 24px 12px 16px;--card-bd:0px;
  --gap:13px;--gap-block:22px;--time-gap:12px;--edge:20px;--col-w:560px;
  --lh:1.76;--ls:.03em;--fs:14.5px;--fs-s:13.5px;--fs-sys:12px;
  --opt-radius:4px;--opt-h:40px;--opt-gap:9px;--opt-pad:9px 44px;--opt-clip:none;
  /* 默认星夜时段令牌 */
  --cm-ac:#f1e5cd;--cm-ac-rgb:241,229,205;--cm-veil-rgb:13,14,19;
  --cm-sheen:rgba(241,229,205,.10);--cm-grid:${CS_STAR_GRID_LIGHT};--cm-me-grid:${CS_STAR_GRID_DARK};
  --cm-phase:${CS_PHASE_MASKS.night};
}

/* 五时段实时联动（与经典对话框同源：晨/昼/昏/夜/深夜） */
${ON_TIME('dawn')}{
  --bg-a:#1b1c24;--bg-b:#14151c;--card:rgba(30,31,40,.72);
  --me-card:linear-gradient(90deg,rgba(251,247,246,.94) 0%,rgba(246,232,228,.92) 100%);
  --cm-ac:#f5e2de;--cm-ac-rgb:245,226,222;--cm-veil-rgb:22,23,30;--cm-sheen:rgba(245,224,220,.14);
  --cm-grid:${CS_STAR_GRID_DAWN};--cm-phase:${CS_PHASE_MASKS.dawn};--noise-ink:#f5e2de;
}
${ON_TIME('day')}{
  --bg-a:#1e212b;--bg-b:#15171e;--card:rgba(28,29,36,.70);
  --me-card:linear-gradient(90deg,rgba(255,254,251,.95) 0%,rgba(246,238,222,.93) 100%);
  --cm-ac:#f7ecd6;--cm-ac-rgb:247,236,214;--cm-veil-rgb:19,20,26;--cm-sheen:rgba(255,252,245,.15);
  --cm-grid:${CS_STAR_GRID_LIGHT};--cm-phase:${CS_PHASE_MASKS.day};--noise-ink:#f7ecd6;
}
${ON_TIME('dusk')}{
  --bg-a:#1a1822;--bg-b:#121218;--card:rgba(28,27,36,.75);
  --me-card:linear-gradient(90deg,rgba(250,246,241,.94) 0%,rgba(243,230,216,.92) 100%);
  --cm-ac:#f3e0ca;--cm-ac-rgb:243,224,202;--cm-veil-rgb:18,18,25;--cm-sheen:rgba(243,223,204,.13);
  --cm-grid:${CS_STAR_GRID_LIGHT};--cm-phase:${CS_PHASE_MASKS.dusk};--noise-ink:#f3e0ca;
}
${ON_TIME('midnight')}{
  --bg-a:#0d0e13;--bg-b:#090a0d;--card:rgba(20,21,29,.84);
  --me-card:linear-gradient(90deg,rgba(245,247,252,.93) 0%,rgba(226,232,246,.91) 100%);
  --cm-ac:#dce4f5;--cm-ac-rgb:220,228,245;--cm-veil-rgb:9,10,14;--cm-sheen:rgba(207,216,236,.11);
  --cm-grid:${CS_STAR_GRID_SILVER};--cm-me-grid:${CS_STAR_GRID_MOON_DARK};--cm-phase:${CS_PHASE_MASKS.midnight};--noise-ink:#dce4f5;
}

/* 背景清晰建筑微线（不模糊） */
:root[data-skin="champagne"] .stage::before{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:repeating-linear-gradient(90deg,transparent 0 96px,rgba(255,255,255,.028) 96px 97px),
    linear-gradient(122deg,transparent 0 38%,rgba(var(--cm-ac-rgb),.04) 38% 52%,transparent 52%);
}
:root[data-skin="champagne"] .scene{filter:none}

/* 左侧贯通光夜垂直星轨刻度轴，打破满宽横条单调感 */
:root[data-skin="champagne"] .list{position:relative;padding:56px 0 44px}
:root[data-skin="champagne"] .list::before{
  content:"";position:absolute;left:7px;top:38px;bottom:24px;width:1px;pointer-events:none;
  background:linear-gradient(180deg,transparent,rgba(var(--cm-ac-rgb),.26) 8%,rgba(var(--cm-ac-rgb),.16) 90%,transparent);
}
:root[data-skin="champagne"] .list::after{
  content:"";position:absolute;left:5px;top:52px;bottom:34px;width:5px;pointer-events:none;opacity:.22;
  background:repeating-linear-gradient(180deg,rgba(var(--cm-ac-rgb),.85) 0 1px,transparent 1px 38px);
}
:root[data-skin="champagne"] .list .card,:root[data-skin="champagne"] .narr,:root[data-skin="champagne"] .noise .raw,:root[data-skin="champagne"] .cast p{text-wrap:pretty}

/* 联系人名挂在左侧星轨轴的时相节点上 */
:root[data-skin="champagne"] .who{
  position:relative;margin:4px 0 -7px;padding-left:24px;
  font-family:var(--font-sys);font-size:12.5px;letter-spacing:.18em;color:var(--cm-ac);
}
:root[data-skin="champagne"] .who::before{
  content:"";position:absolute;left:2px;top:50%;width:11px;height:11px;margin-top:-5.5px;
  background:var(--cm-ac);-webkit-mask:var(--cm-phase) center/contain no-repeat;mask:var(--cm-phase) center/contain no-repeat;
}
:root[data-skin="champagne"] .recall{text-align:center;padding:0;letter-spacing:.14em;color:var(--muted)}

/* 对方消息：贴轴展开（右侧留负空间）、连发合并、无毛玻璃透明光学薄片、右端四芒星羽化 */
:root[data-skin="champagne"] .list .card:not(.me):not(.busy):not(.photo){
  margin-left:22px;width:calc(100% - 46px);overflow:hidden;
  background:linear-gradient(118deg,var(--cm-sheen) 0 24%,transparent 52%),var(--card);
}
:root[data-skin="champagne"] .list .card:not(.me):not(.busy):not(.photo)::before{
  content:"";position:absolute;left:0;top:0;right:0;height:1px;
  background:linear-gradient(90deg,rgba(var(--cm-ac-rgb),.56),rgba(var(--cm-ac-rgb),.08) 62%,transparent);
}
:root[data-skin="champagne"] .list .card:not(.me):not(.busy):not(.photo)::after{
  content:"";position:absolute;top:0;right:0;bottom:0;width:64px;pointer-events:none;
  background:var(--cm-grid) right 4px center/14px 14px repeat;opacity:.14;
  -webkit-mask:linear-gradient(90deg,transparent,#000 84%);mask:linear-gradient(90deg,transparent,#000 84%);
}
/* 相邻同方消息无缝合块（方案A连发合并） */
:root[data-skin="champagne"] .list .card:not(.me):not(.busy):not(.photo):has(+ .card:not(.me):not(.busy):not(.photo)){
  border-bottom-left-radius:0;border-bottom-right-radius:0;
}
:root[data-skin="champagne"] .list .card:not(.me):not(.busy):not(.photo) + .card:not(.me):not(.busy):not(.photo){
  margin-top:calc(var(--gap) * -1);padding-top:3px;border-top-left-radius:0;border-top-right-radius:0;
}
:root[data-skin="champagne"] .list .card:not(.me):not(.busy):not(.photo) + .card:not(.me):not(.busy):not(.photo)::before{display:none}

/* 我方消息：右错轻浮的星昼珍珠白薄片（左沿骑缝小白菱 + 右端星格羽化） */
:root[data-skin="champagne"] .list .card.me{
  margin-left:auto;width:82%;padding:11px 26px 11px 20px;overflow:visible;
  background:var(--me-card);color:var(--me-ink);box-shadow:0 8px 22px rgba(0,0,0,.24);
}
:root[data-skin="champagne"] .list .card.me::before{
  content:"";position:absolute;left:-4px;top:50%;width:8px;height:8px;margin-top:-4px;
  background:#ffffff;transform:rotate(45deg);box-shadow:0 0 8px rgba(var(--cm-ac-rgb),.65);
}
:root[data-skin="champagne"] .list .card.me::after{
  content:"";position:absolute;top:0;right:0;bottom:0;width:72px;border-radius:0 4px 4px 0;pointer-events:none;
  background:var(--cm-me-grid) right 4px center/14px 14px repeat;opacity:.24;
  -webkit-mask:linear-gradient(90deg,transparent,#000 80%);mask:linear-gradient(90deg,transparent,#000 80%);
}

/* 照片卡：偏幅杂志画册明信片 */
:root[data-skin="champagne"] .list .card.photo{
  margin-left:22px;width:calc(100% - 54px);padding:8px 10px 12px 8px;
  background:rgba(23,24,31,.78);
}
:root[data-skin="champagne"] .card.photo .pic{border-radius:3px}
:root[data-skin="champagne"] .card.photo .cap{padding:9px 4px 0;font-size:13.5px;color:var(--ink)}

/* 时间节点挂在左侧星轨轴上，无满宽横线 */
:root[data-skin="champagne"] .time{
  position:relative;justify-content:flex-start;gap:10px;padding-left:26px;
  color:var(--cm-ac);letter-spacing:.2em;
}
:root[data-skin="champagne"] .time::before{
  content:"";flex:none;position:absolute;left:4px;top:50%;width:7px;height:7px;margin-top:-3.5px;
  background:var(--cm-ac);opacity:1;transform:rotate(45deg);box-shadow:0 0 8px rgba(var(--cm-ac-rgb),.65);
}
:root[data-skin="champagne"] .time::after{
  flex:none;width:36px;height:1px;opacity:1;
  background:linear-gradient(90deg,rgba(var(--cm-ac-rgb),.38),transparent);
}

/* 忙碌条 */
:root[data-skin="champagne"] .list .card.busy{
  align-self:flex-start;margin-left:22px;padding:5px 14px;border-radius:999px;
  background:rgba(24,25,33,.72);color:var(--narr-ink);letter-spacing:.14em;
}

/* 旁白、杂音、草稿与星芒折叠键（浅反白无描边，落左轴线） */
:root[data-skin="champagne"] .narr{padding:2px 16px 2px 24px;color:var(--narr-ink)}
:root[data-skin="champagne"] .noise{align-self:stretch;text-align:left;max-width:none;padding:0 0 0 22px}
:root[data-skin="champagne"] .hes{align-self:center;text-align:center;max-width:92%;padding:0}
:root[data-skin="champagne"] .noise>button svg,:root[data-skin="champagne"] .hes button i{display:none}
:root[data-skin="champagne"] .noise>button,:root[data-skin="champagne"] .hes button{
  display:inline-flex;align-items:center;gap:7px;min-height:28px;padding:4px 12px;border-radius:3px;
  background:rgba(255,255,255,.06);color:var(--cm-ac);font-size:12px;letter-spacing:.1em;transition:background .15s;
}
:root[data-skin="champagne"] .noise>button::before,:root[data-skin="champagne"] .hes button::before{
  content:"";width:9px;height:9px;flex:none;background:var(--cm-ac);
  -webkit-mask:${CS_SPARK_MASK} center/contain no-repeat;mask:${CS_SPARK_MASK} center/contain no-repeat;
  transition:transform .2s;
}
:root[data-skin="champagne"] .noise.open>button::before,:root[data-skin="champagne"] .hes.open button::before{transform:rotate(45deg)}
:root[data-skin="champagne"] .noise>button:hover,:root[data-skin="champagne"] .hes button:hover{background:rgba(255,255,255,.12)}
:root[data-skin="champagne"] .noise .raw{padding:7px 16px 4px 0;color:var(--narr-ink)}
:root[data-skin="champagne"] .hes .raw{padding:6px 12px 4px;color:var(--muted);text-decoration-color:rgba(var(--cm-ac-rgb),.45)}

/* 场景播报：去掉满宽上下横框，改为轻盈居中呼吸剧场段 + 顶心时相徽记 */
:root[data-skin="champagne"] .cast{
  position:relative;margin:6px 12px 6px 22px;padding:14px 20px 15px;border:0;border-radius:4px;
  background:rgba(var(--cm-veil-rgb),.46);overflow:hidden;
}
:root[data-skin="champagne"] .cast::before{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:var(--cm-grid) center/16px 16px repeat;opacity:.08;
  -webkit-mask:radial-gradient(ellipse 90% 80% at 50% 50%,transparent 48%,#000 100%);
  mask:radial-gradient(ellipse 90% 80% at 50% 50%,transparent 48%,#000 100%);
}
:root[data-skin="champagne"] .cast b{
  position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;
  margin-bottom:8px;color:var(--cm-ac);letter-spacing:.28em;font-size:11.5px;
}
:root[data-skin="champagne"] .cast b::before{
  content:"";width:12px;height:12px;background:var(--cm-ac);
  -webkit-mask:var(--cm-phase) center/contain no-repeat;mask:var(--cm-phase) center/contain no-repeat;
}
:root[data-skin="champagne"] .cast p{position:relative;font-size:13.5px;line-height:1.82;color:var(--cast-ink)}

/* 正在输入：三颗四芒星依次亮起 */
:root[data-skin="champagne"] .list .card:has(.dots){background:none;width:auto;padding:4px 0 4px 2px}
:root[data-skin="champagne"] .list .card:has(.dots)::before,:root[data-skin="champagne"] .list .card:has(.dots)::after{display:none}
:root[data-skin="champagne"] .dots{gap:9px;padding:4px 0}
:root[data-skin="champagne"] .dots i{
  width:9px;height:9px;border-radius:0;background:var(--cm-ac);
  -webkit-mask:${CS_SPARK_MASK} center/contain no-repeat;mask:${CS_SPARK_MASK} center/contain no-repeat;
}

/* 回复选项：右浮光夜太阳/弯月抉择条 + 右端星格羽化，选中翻转为星昼珍珠白 */
:root[data-skin="champagne"] .choices{flex-direction:column;align-items:center;gap:9px;padding-left:0}
:root[data-skin="champagne"] .opt{
  position:relative;width:92%;border:0;text-align:center;overflow:visible;letter-spacing:.05em;
  background:linear-gradient(115deg,rgba(255,255,255,.05) 0 26%,transparent 54%),var(--btn);
  color:var(--btn-ink);transition:background .18s,color .18s,transform .15s;
}
:root[data-skin="champagne"] .opt::before{
  content:"";position:absolute;left:-22px;top:50%;width:14px;height:14px;margin-top:-7px;pointer-events:none;
  background:#f1e5cd;-webkit-mask:${CS_PHASE_MASKS.day} center/contain no-repeat;mask:${CS_PHASE_MASKS.day} center/contain no-repeat;
  opacity:.82;transition:transform .18s,opacity .18s;
}
:root[data-skin="champagne"] .opt:nth-child(even)::before{
  background:#cfd8ec;-webkit-mask-image:${CS_PHASE_MASKS.midnight};mask-image:${CS_PHASE_MASKS.midnight};
}
:root[data-skin="champagne"] .opt::after{
  content:"";position:absolute;top:0;right:0;bottom:0;width:68px;border-radius:0 4px 4px 0;pointer-events:none;
  background:var(--cm-grid) right 4px center/13px 13px repeat;opacity:.18;
  -webkit-mask:linear-gradient(90deg,transparent,#000 80%);mask:linear-gradient(90deg,transparent,#000 80%);
}
:root[data-skin="champagne"] .choices.live .opt:hover{background:var(--btn-hover);color:#ffffff;transform:translateX(-2px)}
:root[data-skin="champagne"] .choices.live .opt:hover::before{opacity:1;transform:scale(1.14)}
:root[data-skin="champagne"] .opt.on{background:var(--me-card);color:var(--me-ink);font-weight:500}
:root[data-skin="champagne"] .opt.on::before{opacity:1;transform:scale(1.18)}
:root[data-skin="champagne"] .opt.on::after{background-image:var(--cm-me-grid);opacity:.3}
:root[data-skin="champagne"] .choices.done .opt:not(.on){background:var(--btn-off);color:var(--btn-off-ink)}
:root[data-skin="champagne"] .choices.done .opt:not(.on)::before{opacity:.28}
:root[data-skin="champagne"] .choices.done .opt:not(.on)::after{opacity:.05}
`;

export const text = {
    scene: '此时此景',
    busy: (t) => { const s = String(t || '').trim(); return s ? `星灯微暗 · ${s}` : '对方暂离 · 星灯微暗'; },
    time: (t) => t,
    noise1: '一阵微光杂音',
    noise2: '星灯轻颤，语声模糊',
    draft: '删去了一行未寄出的字',
    recall: '对方抹去了一行未落定的字',
};
