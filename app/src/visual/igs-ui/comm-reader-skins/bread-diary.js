// 通讯模式皮肤「bread-diary」（面包日记 · 日式浓烤面包房交换手账便签 × 毛糙暖棕粗线 × 平涂/方格双纸面联动）：
// 与植物咖啡（清冷细线抹茶信纸）和超可爱粉（奶白草莓薄荷）形成清晰区隔：
// 媒介：炉火面包房里夹在食谱本间来回贴的小纸条与烤焦糖便签，配和纸白边、毛糙暖棕手绘粗线与趴趴小面包狗涂鸦。
import {
    BD_BREAD_MASK,
    BD_CRUST,
    BD_CRUST_DEEP,
    BD_DOG_DOODLE,
    BD_DOG_MINI,
    BD_FRAME_DASHED,
    BD_FRAME_DASHED_NIGHT,
    BD_FRAME_PILL,
    BD_FRAME_PILL_NIGHT,
    BD_FRAME_SOLID,
    BD_FRAME_SOLID_NIGHT,
    BD_HONEY,
    BD_INK,
    BD_INK_DEEP,
    BD_INK_MUTED,
    BD_INK_SOFT,
    BD_JAM,
    BD_JAM_DEEP,
    BD_JAM_SOFT,
    BD_PAPER,
    BD_PAPER_GRAIN,
    BD_PAPER_GRID,
    BD_PAPER_WARM,
} from '../dialog-theme-bread-diary.js';

const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const checkSvg = (c) => svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none"><path d="M4.5 10.5l3.6 3.6 7.4-7.8" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
const CHECK_CRUST = checkSvg(BD_CRUST);
const CHECK_DEEP = checkSvg(BD_CRUST_DEEP);
const CHECK_INK = checkSvg(BD_INK_DEEP);
const CHECK_NIGHT = checkSvg('#f0b65e');

const RED_MARGIN = 'linear-gradient(90deg,transparent 0 18px,rgba(198,63,56,.10) 18px 19.5px,transparent 19.5px 23px,rgba(198,63,56,.05) 23px 24px,transparent 24px)';
const RED_MARGIN_NIGHT = 'linear-gradient(90deg,transparent 0 18px,rgba(228,108,94,.16) 18px 19.5px,transparent 19.5px 23px,rgba(228,108,94,.08) 23px 24px,transparent 24px)';
const SHEET_FLAT = `${BD_DOG_DOODLE} right 14px bottom 48px/72px 46px no-repeat,${BD_PAPER_GRAIN},${RED_MARGIN},repeating-linear-gradient(180deg,transparent 0 29px,rgba(154,94,44,.12) 29px 30.5px),${BD_PAPER}`;
const SHEET_GRID = `${BD_DOG_DOODLE} right 14px bottom 48px/72px 46px no-repeat,${BD_PAPER_GRAIN},${RED_MARGIN},repeating-linear-gradient(0deg,transparent 0 17px,rgba(164,102,50,.11) 17px 18px),repeating-linear-gradient(90deg,transparent 0 17px,rgba(164,102,50,.09) 17px 18px),${BD_PAPER_GRID}`;
const SHEET_FLAT_NIGHT = `${BD_DOG_DOODLE} right 14px bottom 48px/72px 46px no-repeat,${BD_PAPER_GRAIN},${RED_MARGIN_NIGHT},repeating-linear-gradient(180deg,transparent 0 29px,rgba(232,168,96,.12) 29px 30.5px),#2b1e17`;
const SHEET_GRID_NIGHT = `${BD_DOG_DOODLE} right 14px bottom 48px/72px 46px no-repeat,${BD_PAPER_GRAIN},${RED_MARGIN_NIGHT},repeating-linear-gradient(0deg,transparent 0 17px,rgba(232,168,96,.11) 17px 18px),repeating-linear-gradient(90deg,transparent 0 17px,rgba(232,168,96,.09) 17px 18px),#2f2119`;
const COMM_NIGHT = (sel = '') => ['night', 'late-night', 'midnight'].map((t) => `#igs-overlay[data-igs-scene-time="${t}"] #igs-comm[data-skin="bread-diary"]${sel}`).join(',');

export const css = `
:root[data-skin="bread-diary"]{
  --bg-a:#6b3c24;--bg-b:#532c19;--bg-glow:transparent;--dim:transparent;
  --bar:#fcf2de;--bar-line:rgba(74,40,23,.22);
  --ink:${BD_INK_DEEP};--sub:${BD_INK_MUTED};
  --card:${BD_PAPER_GRID};--card-ink:${BD_INK_DEEP};
  --card-dim:#f2d9b0;--card-dim-ink:${BD_INK_SOFT};
  --me-card:${BD_CRUST};--me-ink:#fff5e1;
  --narr-ink:${BD_INK_SOFT};--noise-ink:${BD_JAM_DEEP};--muted:${BD_INK_MUTED};
  --btn:${BD_PAPER_GRID};--btn-ink:${BD_INK_DEEP};--btn-line:transparent;--btn-hover:${BD_CRUST};
  --btn-on:${BD_JAM};--btn-on-ink:#fff5e1;
  --btn-off:rgba(251,240,218,.68);--btn-off-ink:${BD_INK_MUTED};--btn-off-line:transparent;
  --cast-line:rgba(198,63,56,.26);--cast-ink:${BD_INK_SOFT};
  --scene-sky:#6b3c24;--scene-tower:#5a311c;--scene-glow:#e89c36;--scene-op:.85;
  --font:"LXGW WenKai","Yozai","PingFang SC","Microsoft YaHei",serif;
  --font-sys:"ChillRoundF","Yozai","PingFang SC","Microsoft YaHei",sans-serif;
  --radius:18px;--card-pad:11px 16px;--card-bd:0px;
  --gap:12px;--gap-block:22px;--time-gap:16px;--edge:22px;--col-w:576px;
  --lh:1.78;--ls:.025em;--fs:15px;--fs-s:13.5px;--fs-sys:12px;
  --opt-radius:18px;--opt-h:44px;--opt-gap:10px;--opt-pad:9px 44px;--opt-clip:none;
}

:root[data-skin="bread-diary"] .stage{
  background:linear-gradient(160deg,#7c4729 0%,#5b311c 62%,#492615 100%);
}
:root[data-skin="bread-diary"] .scene{filter:none;opacity:.45}
:root[data-skin="bread-diary"] .scene i{background:rgba(232,156,54,.16)}
:root[data-skin="bread-diary"] .scene .w{display:none}

/* 整张日式烘焙手账页：和纸白外圈 + 9-slice 毛糙暖棕粗框 + 淡红竖线 + 右下角趴趴面包狗涂鸦 */
:root[data-skin="bread-diary"] .app{
  position:relative;height:calc(100% - 22px);margin:11px auto;width:min(calc(100% - 22px),var(--col-w));
  border:0;border-radius:24px;
  background:${SHEET_FLAT};
  box-shadow:0 0 0 3.5px rgba(255,248,234,.82),0 16px 38px rgba(42,18,8,.34);
  padding:6px 4px 0;
}
:root[data-skin="bread-diary"] .app::before{
  content:"";position:absolute;inset:8px;border:1.6px dashed rgba(126,68,34,.28);border-radius:16px;pointer-events:none;z-index:0;
}
:root[data-skin="bread-diary"] .app::after{
  content:"";position:absolute;inset:-4px;border:26px solid transparent;border-image:${BD_FRAME_SOLID} 28 / 26px round;pointer-events:none;z-index:3;
}
/* 纸面同步联动 #igs-overlay[data-igs-bread-paper="grid"] */
#igs-overlay[data-igs-log-reader="on"][data-igs-bread-paper="grid"] #igs-comm[data-skin="bread-diary"] .app{
  background:${SHEET_GRID};
}
:root[data-skin="bread-diary"] .scroll{position:relative;z-index:1;padding:0 var(--edge) 0 calc(var(--edge) + 8px)}
:root[data-skin="bread-diary"] .list{padding:52px 0 46px}

:root[data-skin="bread-diary"] .who{
  margin:4px 0 -4px 4px;font-family:var(--font-sys);font-size:12.5px;font-weight:700;letter-spacing:.06em;color:${BD_CRUST_DEEP};
}

/* 对方消息：左浮暖奶油厚纸便签 + 毛糙暖棕手绘框 */
:root[data-skin="bread-diary"] .list .card:not(.me):not(.busy):not(.photo){
  position:relative;align-self:flex-start;max-width:86%;
  border:0;border-radius:18px 20px 18px 8px;
  background:${BD_PAPER_GRAIN},${BD_PAPER_GRID};color:var(--card-ink);
  box-shadow:0 0 0 2.5px rgba(255,249,238,.82),0 8px 18px rgba(88,38,12,.14);
}
:root[data-skin="bread-diary"] .list .card:not(.me):not(.busy):not(.photo)::after{
  content:"";position:absolute;inset:-3px;border:18px solid transparent;border-image:${BD_FRAME_PILL} 20 / 18px round;pointer-events:none;
}

/* 我方消息：右浮浓烤焦糖便签贴纸 + 右下小面包狗微标 */
:root[data-skin="bread-diary"] .list .card.me:not(.busy){
  position:relative;align-self:flex-end;max-width:82%;padding:11px 22px 11px 16px;
  border:0;border-radius:20px 18px 8px 18px;
  background:${BD_CRUST};color:#fff5e1;
  box-shadow:0 0 0 2.5px rgba(255,248,234,.86),0 8px 18px rgba(112,46,14,.22);
}
:root[data-skin="bread-diary"] .list .card.me:not(.busy)::before{
  content:"";position:absolute;right:7px;bottom:6px;width:13px;height:12px;
  background:${BD_DOG_MINI} center/contain no-repeat;opacity:.92;pointer-events:none;
}
:root[data-skin="bread-diary"] .list .card.me:not(.busy)::after{
  content:"";position:absolute;inset:-3px;border:18px solid transparent;border-image:${BD_FRAME_PILL} 20 / 18px round;pointer-events:none;
}

/* 照片卡：粗棕手绘圆角拍立得 + 顶部红白格和纸胶带 */
:root[data-skin="bread-diary"] .list .card.photo{
  position:relative;align-self:flex-start;max-width:86%;padding:9px 9px 10px;
  border:0;border-radius:18px;background:${BD_PAPER_GRID};
  box-shadow:0 0 0 3px rgba(255,248,234,.85),0 10px 22px rgba(88,38,12,.18);
  transform:rotate(-1deg);
}
:root[data-skin="bread-diary"] .list .card.photo::after{
  content:"";position:absolute;inset:-3px;border:18px solid transparent;border-image:${BD_FRAME_PILL} 20 / 18px round;pointer-events:none;
}
:root[data-skin="bread-diary"] .card.photo .pic{border-radius:11px}
:root[data-skin="bread-diary"] .card.photo .cap{padding:8px 4px 2px;font-size:13.5px;color:var(--ink)}

/* 正在输入：焦糖、蜂蜜黄、草莓红三颗轻跳圆点 */
:root[data-skin="bread-diary"] .dots{gap:7px;padding:4px 2px}
:root[data-skin="bread-diary"] .dots i{width:7.5px;height:7.5px;background:${BD_CRUST};opacity:.85}
:root[data-skin="bread-diary"] .dots i:nth-child(2){background:${BD_HONEY}}
:root[data-skin="bread-diary"] .dots i:nth-child(3){background:${BD_JAM}}

/* 忙碌条 */
:root[data-skin="bread-diary"] .list .card.busy{
  padding:6px 16px;border-radius:999px;border:2px solid ${BD_INK};
  background:${BD_PAPER_WARM};color:${BD_INK_DEEP};font-weight:700;letter-spacing:.05em;
  box-shadow:0 0 0 2.5px rgba(255,248,234,.8);
}

/* 时间条：暖棕点虚线 + 居中面包标 */
:root[data-skin="bread-diary"] .time{justify-content:center;gap:10px;color:${BD_INK_MUTED};letter-spacing:.08em}
:root[data-skin="bread-diary"] .time::before,:root[data-skin="bread-diary"] .time::after{
  height:2px;opacity:1;background:repeating-linear-gradient(90deg,rgba(114,58,28,.45) 0 6px,transparent 6px 11px);
}
:root[data-skin="bread-diary"] .recall{color:${BD_INK_MUTED};letter-spacing:.05em}

/* 旁白、杂音、草稿折叠签 */
:root[data-skin="bread-diary"] .narr{color:var(--narr-ink);padding:3px 8px}
:root[data-skin="bread-diary"] .noise{align-self:stretch;text-align:left;max-width:none;padding:0 2px}
:root[data-skin="bread-diary"] .hes{align-self:center;text-align:center;max-width:92%;padding:0}
:root[data-skin="bread-diary"] .noise>button svg,:root[data-skin="bread-diary"] .hes button i{display:none}
:root[data-skin="bread-diary"] .noise>button,:root[data-skin="bread-diary"] .hes button{
  display:inline-flex;align-items:center;gap:7px;min-height:28px;padding:3px 11px;
  border:1.8px solid ${BD_JAM};border-radius:999px;
  background:${BD_JAM_SOFT};color:${BD_JAM_DEEP};font-size:12px;font-weight:700;letter-spacing:.04em;
  transition:background .16s,color .16s;
}
:root[data-skin="bread-diary"] .noise>button::before,:root[data-skin="bread-diary"] .hes button::before{
  content:"";width:10px;height:10px;flex:none;background:${BD_JAM};-webkit-mask:${BD_BREAD_MASK} center/contain no-repeat;mask:${BD_BREAD_MASK} center/contain no-repeat;
}
:root[data-skin="bread-diary"] .noise>button::after,:root[data-skin="bread-diary"] .hes button::after{
  content:"▾";font-size:10px;line-height:1;opacity:.85;transition:transform .2s;
}
:root[data-skin="bread-diary"] .noise.open>button::after,:root[data-skin="bread-diary"] .hes.open button::after{transform:rotate(180deg)}
:root[data-skin="bread-diary"] .noise>button:hover,:root[data-skin="bread-diary"] .hes button:hover{
  background:${BD_JAM};color:#fff5e1;
}
:root[data-skin="bread-diary"] .noise>button:hover::before,:root[data-skin="bread-diary"] .hes button:hover::before{
  background:#fff5e1;
}
:root[data-skin="bread-diary"] .noise .raw,:root[data-skin="bread-diary"] .hes .raw{padding:6px 6px 2px;color:var(--narr-ink)}

/* 场景播报：淡蜂蜜黄虚线手账小卡 */
:root[data-skin="bread-diary"] .cast{
  position:relative;margin:14px 0;padding:13px 16px 14px;border:0;border-radius:18px;
  background:#f4d9ab;box-shadow:0 0 0 2.5px rgba(255,248,234,.75);
}
:root[data-skin="bread-diary"] .cast::after{
  content:"";position:absolute;inset:-3px;border:24px solid transparent;border-image:${BD_FRAME_DASHED} 28 / 24px round;pointer-events:none;
}
:root[data-skin="bread-diary"] .cast b{color:${BD_JAM_DEEP};font-weight:700;letter-spacing:.14em}
:root[data-skin="bread-diary"] .cast p{color:var(--cast-ink)}

/* 回复选项：蓬松吐司和纸便签条 + 左圆对勾，悬停浓烤焦糖波点，选中熟草莓果酱红 */
:root[data-skin="bread-diary"] .choices{flex-direction:column;align-items:stretch;gap:10px}
:root[data-skin="bread-diary"] .opt{
  position:relative;text-align:left;border:0;background:${BD_PAPER_GRAIN},${BD_PAPER_GRID};color:${BD_INK_DEEP};font-weight:700;
  box-shadow:0 0 0 2.5px rgba(255,248,234,.82),0 8px 18px rgba(88,38,12,.15);
  transition:transform .16s ease,background .16s ease,color .16s ease;
}
:root[data-skin="bread-diary"] .opt::before{
  content:"";position:absolute;left:13px;top:50%;width:22px;height:22px;margin-top:-11px;border-radius:50%;
  background:${CHECK_CRUST} center/12px 12px no-repeat,${BD_PAPER_WARM};box-shadow:inset 0 0 0 1.8px ${BD_INK};pointer-events:none;
}
:root[data-skin="bread-diary"] .opt::after{
  content:"";position:absolute;inset:-3px;border:18px solid transparent;border-image:${BD_FRAME_PILL} 20 / 18px round;pointer-events:none;
}
:root[data-skin="bread-diary"] .choices.live .opt:hover{
  color:#fff5e1;transform:translateY(-1.5px);
  background-color:${BD_CRUST};
  background-image:radial-gradient(rgba(255,245,222,.26) 1.4px,transparent 1.6px);
  background-size:16px 16px;
  box-shadow:0 0 0 2.5px rgba(255,248,234,.88),0 10px 22px rgba(112,46,14,.24);
}
:root[data-skin="bread-diary"] .choices.live .opt:hover::before{
  background:${CHECK_DEEP} center/12px 12px no-repeat,#fff5e1;
}
:root[data-skin="bread-diary"] .opt.on{
  color:#fff5e1;transform:none;background:${BD_JAM};
  box-shadow:0 0 0 2.5px rgba(255,248,234,.88),0 8px 18px rgba(124,30,26,.24);
}
:root[data-skin="bread-diary"] .opt.on::before{
  background:${CHECK_INK} center/12px 12px no-repeat,${BD_HONEY};
}
:root[data-skin="bread-diary"] .choices.done .opt:not(.on){box-shadow:none;opacity:.55}

/* 深夜炉火暖灯手账同步联动 */
${COMM_NIGHT()}{
  --bar:#2f2119;--bar-line:rgba(232,168,96,.22);
  --ink:#f6e7cf;--sub:#b89474;
  --card:#33231a;--card-ink:#f6e7cf;
  --card-dim:#3d2b20;--card-dim-ink:#dec6a6;
  --narr-ink:#dec6a6;--noise-ink:#f09686;--muted:#b89474;
  --btn:#33231a;--btn-ink:#f6e7cf;
  --btn-off:rgba(51,35,26,.72);--btn-off-ink:#b89474;
  --cast-ink:#ebb97a;
}
${COMM_NIGHT(' .stage')}{background:linear-gradient(160deg,#2a1911 0%,#1d110c 62%,#140b08 100%)}
${COMM_NIGHT(' .app')}{background:${SHEET_FLAT_NIGHT};box-shadow:0 0 0 3px rgba(232,168,96,.24),0 18px 40px rgba(8,3,1,.58)}
${COMM_NIGHT(' .app::before')}{border-color:rgba(232,168,96,.28)}
${COMM_NIGHT(' .app::after')}{border-image:${BD_FRAME_SOLID_NIGHT} 28 / 26px round}
${['night', 'late-night', 'midnight'].map((t) => `#igs-overlay[data-igs-log-reader="on"][data-igs-bread-paper="grid"][data-igs-scene-time="${t}"] #igs-comm[data-skin="bread-diary"] .app`).join(',')}{background:${SHEET_GRID_NIGHT}}
${COMM_NIGHT(' .who')}{color:#ebb97a}
${COMM_NIGHT(' .list .card:not(.me):not(.busy):not(.photo)')}{background:${BD_PAPER_GRAIN},#33231a;color:#f6e7cf;box-shadow:0 0 0 2.5px rgba(232,168,96,.22),0 8px 20px rgba(8,3,1,.44)}
${COMM_NIGHT(' .list .card:not(.me):not(.busy):not(.photo)::after')},${COMM_NIGHT(' .list .card.me:not(.busy)::after')},${COMM_NIGHT(' .list .card.photo::after')},${COMM_NIGHT(' .opt::after')}{border-image:${BD_FRAME_PILL_NIGHT} 20 / 18px round}
${COMM_NIGHT(' .list .card.me:not(.busy)')}{box-shadow:0 0 0 2.5px rgba(232,168,96,.28),0 8px 20px rgba(8,3,1,.44)}
${COMM_NIGHT(' .list .card.photo')}{background:#33231a;box-shadow:0 0 0 2.5px rgba(232,168,96,.24),0 10px 24px rgba(8,3,1,.48)}
${COMM_NIGHT(' .list .card.busy')}{border-color:#c98f52;background:#3d2b20;color:#f6e7cf;box-shadow:0 0 0 2px rgba(232,168,96,.22)}
${COMM_NIGHT(' .time')},${COMM_NIGHT(' .recall')}{color:#b89474}
${COMM_NIGHT(' .time::before')},${COMM_NIGHT(' .time::after')}{background:repeating-linear-gradient(90deg,rgba(232,168,96,.42) 0 6px,transparent 6px 11px)}
${COMM_NIGHT(' .noise>button')},${COMM_NIGHT(' .hes button')}{border-color:#d86a5c;background:#472521;color:#ffdcd4}
${COMM_NIGHT(' .noise>button::before')},${COMM_NIGHT(' .hes button::before')}{background:#f08476}
${COMM_NIGHT(' .cast')}{background:#3a271c;box-shadow:0 0 0 2px rgba(232,168,96,.22)}
${COMM_NIGHT(' .cast::after')}{border-image:${BD_FRAME_DASHED_NIGHT} 28 / 24px round}
${COMM_NIGHT(' .cast b')}{color:#f09686}
${COMM_NIGHT(' .opt')}{background:${BD_PAPER_GRAIN},#33231a;color:#f6e7cf;box-shadow:0 0 0 2px rgba(232,168,96,.22),0 8px 18px rgba(8,3,1,.42)}
${COMM_NIGHT(' .opt::before')}{background:${CHECK_NIGHT} center/12px 12px no-repeat,#4a3222;box-shadow:inset 0 0 0 1.8px #c98f52}
`;

export const text = {
    scene: '· 面包房小记 ·',
    busy: (t) => { const s = String(t || '').trim(); return s ? `正守着烤炉 · ${s}` : '正在看烤炉火候，出炉就回'; },
    time: (t) => t,
    noise1: '烤箱叮了一声，刚才那句没听清',
    noise2: '热气蒙住了纸角，字迹有点花',
    draft: '在纸边写了一半又划掉了',
    recall: '悄悄撕掉了刚写的那张便签',
};
