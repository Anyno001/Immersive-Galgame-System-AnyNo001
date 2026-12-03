// 通讯模式皮肤「mermaid」（深海人鱼 · 简繁结合高定水膜重构）：
// 与新版主阅读器 dialog-theme-mermaid.js 同源同魂：
// - 实时继承 #igs-overlay 上的 4+1 海域配色变量（--igs-mm-*：深海幻梦 / 晴海琉璃 / 鲛歌青赤 / 幽渊月紫 / 自由珠光）
//   与 5 时段光影（data-igs-scene-time）；
// - 零毛玻璃清澈深海水膜 + 边缘淡焦散光网 + 左上轻垂手绘珍珠链与晶莹水珠 + 右上渐隐呼吸手绘大水母；
// - 媒介：海螺 / 水中回声——对方连发合为同一片清澈水体，我方右错为轻盈浅光贝母水膜，选项复刻珠贝长签 + 手绘怀珠贝壳微印。
import {
    MM_BEADS_L_MASK,
    MM_JELLY_FADE_MASK,
    MM_PEARL_CHAINS_L_MASK,
    MM_SHELL_SINGLE_MASK,
    MM_WAIT_DROPLETS_MASK,
    MM_WAVE_BOTTOM_MASK,
} from '../dialog-theme-mermaid-art.js';

const U = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const S = 'svg xmlns="http://www.w3.org/2000/svg"';
const ON_TIME = (t) => `#igs-overlay[data-igs-comm-reader="on"][data-igs-scene-time="${t}"] #igs-comm-reader[data-skin="mermaid"]`;

const VEIL = 'var(--igs-mm-veil,#09193a)';
const ABYSS = 'var(--igs-mm-abyss,#040c1e)';
const LINE = 'var(--igs-mm-line,#dce8fc)';
const HI = 'var(--igs-mm-hi,#f8fbff)';
const IRIS_A = 'var(--igs-mm-iris-a,#d8baf8)';
const IRIS_B = 'var(--igs-mm-iris-b,#92e4f8)';
const ACCENT = 'var(--igs-mm-accent,#e5d2ff)';
const THOUGHT = 'var(--igs-mm-thought,#c5e3f9)';
const PEARL_DEEP = 'var(--igs-mm-pearl-deep,#465e87)';

const tint = (color, pct) => `color-mix(in srgb,${color} ${pct}%,transparent)`;
const PEARL_DOT = `radial-gradient(circle at 34% 30%,#fff 0,${HI} 24%,${LINE} 56%,${PEARL_DEEP} 88%,transparent 92%)`;
const SHELL_GRAD = `linear-gradient(135deg,#fff 0%,${HI} 34%,${IRIS_A} 72%,${IRIS_B} 100%)`;
const IRIS_GRAD = `linear-gradient(100deg,${LINE} 0%,${IRIS_A} 26%,#fff 50%,${IRIS_B} 74%,${LINE} 100%)`;
const JELLY_GRAD = `linear-gradient(164deg,#fff 0%,${HI} 18%,${IRIS_B} 48%,${IRIS_A} 76%,transparent 98%)`;

// 背景极淡纯矢量水底焦散光网（白丝半透，叠在清澈深海膜上不抢字）
const CAUSTICS = U(`<${S} width="600" height="420" viewBox="0 0 600 420" preserveAspectRatio="none"><g fill="none" stroke="#fff" stroke-linecap="round"><path d="M-10 44 C70 24,140 66,220 46 S380 20,470 48 S560 66,610 42" stroke-width="1" stroke-opacity=".14"/><path d="M-10 108 C80 86,160 128,250 102 S420 78,510 110 S570 122,610 100" stroke-width=".85" stroke-opacity=".09"/><path d="M-10 72 C90 96,190 48,300 76 S470 104,610 68" stroke-width=".85" stroke-opacity=".11"/><path d="M62 18 C96 64,68 122,108 176" stroke-width=".8" stroke-opacity=".08"/><path d="M498 22 C532 72,488 134,524 190" stroke-width=".8" stroke-opacity=".09"/></g></svg>`);

// 卡片右上极淡三道水纹
const RIPPLES = U(`<${S} width="112" height="28" viewBox="0 0 112 28"><g fill="none" stroke="#fff" stroke-linecap="round" stroke-width=".85"><path d="M4 9Q18 4 32 9T60 9T88 9T108 9" stroke-opacity=".20"/><path d="M18 17Q30 13 42 17T66 17T90 17" stroke-opacity=".13"/><path d="M36 24Q46 21 56 24T76 24" stroke-opacity=".08"/></g></svg>`);

// 时间条两侧水波线遮罩（外端渐隐，实时吃贝母渐变）
const WAVE_L = U(`<${S} width="160" height="8"><defs><linearGradient id="g" x1="0" x2="1"><stop offset=".04" stop-color="#fff" stop-opacity="0"/><stop offset=".42" stop-color="#fff"/></linearGradient><mask id="m"><rect width="160" height="8" fill="url(#g)"/></mask><pattern id="p" width="44" height="8" patternUnits="userSpaceOnUse"><path d="M0 4Q11 1.6 22 4T44 4" fill="none" stroke="#fff" stroke-width="1.05"/></pattern></defs><rect width="160" height="8" fill="url(#p)" mask="url(#m)"/></svg>`);
const WAVE_R = U(`<${S} width="160" height="8"><defs><linearGradient id="g" x1="1" x2="0"><stop offset=".04" stop-color="#fff" stop-opacity="0"/><stop offset=".42" stop-color="#fff"/></linearGradient><mask id="m"><rect width="160" height="8" fill="url(#g)"/></mask><pattern id="p" width="44" height="8" patternUnits="userSpaceOnUse"><path d="M0 4Q11 1.6 22 4T44 4" fill="none" stroke="#fff" stroke-width="1.05"/></pattern></defs><rect width="160" height="8" fill="url(#p)" mask="url(#m)"/></svg>`);

export const text = {
    scene: '海底所见',
    busy: (t) => { const s = String(t || '').trim(); return s ? `游向了深处 · ${s}` : '游向了深处，海螺静了下来'; },
    time: (t) => String(t).replace(/^(\d+)小时后$/, '潮水退了又涨，$1小时后'),
    noise1: '海螺里水声太大，听不清楚',
    noise2: '一阵暗流，声音断了',
    draft: '潮汐送来半句低语',
    recall: '海流卷走了方才那句低语',
};

export const css = `
:root[data-skin="mermaid"]{
  --bg-a:${VEIL};--bg-b:${ABYSS};--bg-glow:transparent;--dim:transparent;
  --bar:${tint(ABYSS, 88)};--bar-line:transparent;
  --ink:#f1f6ff;--sub:${tint(LINE, 74)};--muted:${tint(LINE, 64)};
  --card:transparent;--card-ink:#f1f6ff;--card-dim:transparent;--card-dim-ink:${tint(LINE, 72)};
  --me-card:transparent;--me-ink:#f8fbff;--narr-ink:${tint(LINE, 82)};--noise-ink:${ACCENT};
  --btn:${tint(VEIL, 76)};--btn-ink:#f1f6ff;--btn-line:transparent;--btn-hover:${tint(VEIL, 90)};
  --btn-on:${tint(VEIL, 92)};--btn-on-ink:#ffffff;
  --btn-off:${tint(ABYSS, 58)};--btn-off-ink:${tint(LINE, 48)};--btn-off-line:transparent;
  --cast-line:transparent;--cast-ink:${tint(LINE, 86)};
  --time-line:block;
  --font:"LXGW Neo ZhiSong","Source Han Serif CN","Cormorant Garamond",serif;
  --font-sys:"LXGW Neo ZhiSong","Cormorant Garamond",serif;
  --radius:0px;--card-pad:11px 22px 11px 28px;--card-bd:0px;
  --gap:13px;--gap-block:26px;--time-gap:16px;--col-w:560px;
  --lh:1.78;--ls:.04em;--fs:15.5px;--fs-s:13.5px;--fs-sys:12.5px;
  --opt-radius:0px;--opt-h:44px;--opt-gap:10px;--opt-pad:10px 34px;--opt-clip:none;
  /* 遮罩变量统一挂在根节点，避免重复内联 */
  --cm-mm-shell:${MM_SHELL_SINGLE_MASK};
  --cm-mm-chain:${MM_PEARL_CHAINS_L_MASK};
  --cm-mm-beads:${MM_BEADS_L_MASK};
  --cm-mm-jelly:${MM_JELLY_FADE_MASK};
  --cm-mm-drop:${MM_WAIT_DROPLETS_MASK};
  --cm-mm-wave-b:${MM_WAVE_BOTTOM_MASK};
  --cm-mm-rim-wash:${tint(IRIS_B, 14)};
  --cm-mm-jelly-hi:.26;
  --cm-mm-jelly-lo:.11;
}

/* 五时段细腻水光同步（保留所选海域主色） */
${ON_TIME('dawn')}{--cm-mm-rim-wash:rgba(246,214,224,.16);--cm-mm-jelly-hi:.22;--cm-mm-jelly-lo:.09;}
${ON_TIME('day')}{--cm-mm-rim-wash:rgba(255,250,232,.18);--cm-mm-jelly-hi:.19;--cm-mm-jelly-lo:.08;}
${ON_TIME('dusk')}{--cm-mm-rim-wash:rgba(247,186,170,.18);--cm-mm-jelly-hi:.24;--cm-mm-jelly-lo:.10;}
${ON_TIME('night')}{--cm-mm-rim-wash:${tint(IRIS_B, 15)};--cm-mm-jelly-hi:.28;--cm-mm-jelly-lo:.12;}
${ON_TIME('midnight')}{--cm-mm-rim-wash:${tint(IRIS_A, 16)};--cm-mm-jelly-hi:.32;--cm-mm-jelly-lo:.14;}

/* ---------- 舞台背景：零毛玻璃清澈水膜 + 边缘焦散 + 左上垂坠珍珠链 + 右上渐隐呼吸大水母 ---------- */
:root[data-skin="mermaid"] .stage{background:none}
:root[data-skin="mermaid"] .scene{
  inset:0;filter:none;opacity:1;
  background:
    radial-gradient(ellipse 76% 36% at 50% -4%,var(--cm-mm-rim-wash),${tint(IRIS_A, 7)} 48%,transparent 76%),
    radial-gradient(ellipse 46% 24% at 18% 8%,${tint(HI, 9)},transparent 68%),
    ${CAUSTICS} center top/100% 420px no-repeat,
    linear-gradient(180deg,color-mix(in srgb,${VEIL} 86%,${ABYSS}) 0%,color-mix(in srgb,${VEIL} 46%,${ABYSS}) 52%,${ABYSS} 100%)!important;
}
:root[data-skin="mermaid"] .scene .t1,:root[data-skin="mermaid"] .scene .t2,:root[data-skin="mermaid"] .scene .w{display:none!important}
/* 左上轻垂手绘珍珠链 + 两颗晶莹水珠 */
:root[data-skin="mermaid"] .scene::before{
  content:"";position:absolute;left:12px;top:8px;width:96px;height:164px;pointer-events:none;
  background:${IRIS_GRAD};opacity:.26;
  -webkit-mask-image:var(--cm-mm-chain),var(--cm-mm-beads);mask-image:var(--cm-mm-chain),var(--cm-mm-beads);
  -webkit-mask-position:left 0 top 22px,left 20px top 4px;mask-position:left 0 top 22px,left 20px top 4px;
  -webkit-mask-size:76px 132px,42px 24px;mask-size:76px 132px,42px 24px;
  -webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;
  filter:drop-shadow(0 0 5px ${tint(ACCENT, 45)});
}
/* 右上预羽化渐隐消失手绘大水母 */
:root[data-skin="mermaid"] .scene::after{
  content:"";position:absolute;right:8px;top:24px;width:154px;height:220px;pointer-events:none;
  background:${JELLY_GRAD};
  -webkit-mask:var(--cm-mm-jelly) center/contain no-repeat;mask:var(--cm-mm-jelly) center/contain no-repeat;
  filter:drop-shadow(0 0 10px ${tint(IRIS_B, 34)});
  opacity:var(--cm-mm-jelly-hi,.26);
  animation:igs-cm-mm-jelly 8.8s ease-in-out infinite alternate;
}
@keyframes igs-cm-mm-jelly{
  0%{transform:translateY(3px) rotate(-1.2deg);opacity:var(--cm-mm-jelly-lo,.11);}
  55%{transform:translateY(-2px) rotate(.6deg);opacity:var(--cm-mm-jelly-hi,.26);}
  100%{transform:translateY(-5px) rotate(1.3deg);opacity:calc(var(--cm-mm-jelly-lo,.11) * .85);}
}
#igs-overlay[data-igs-paused] #igs-comm-reader[data-skin="mermaid"] .scene::after{animation-play-state:paused}

/* ---------- 联系人名：手绘怀珠贝壳 + 优雅衬线 ---------- */
:root[data-skin="mermaid"] .who{
  position:relative;display:inline-flex;align-items:center;gap:8px;
  margin:4px 0 -4px;padding-left:6px;
  font-family:var(--font-sys);font-size:13px;letter-spacing:.18em;color:${ACCENT};
  text-shadow:0 0 10px ${tint(IRIS_B, 42)},0 1px 3px rgba(2,10,22,.85);
}
:root[data-skin="mermaid"] .who::before{
  content:"";width:16px;height:14px;flex:none;background:${SHELL_GRAD};
  -webkit-mask:var(--cm-mm-shell) center/contain no-repeat;mask:var(--cm-mm-shell) center/contain no-repeat;
  filter:drop-shadow(0 0 5px ${tint(ACCENT, 65)});
}

/* ---------- 对方消息：清澈水膜连发合块（零左竖条、贝母上下细轨、首行温润珍珠） ---------- */
:root[data-skin="mermaid"] .list .card:not(.busy){
  position:relative;border-radius:0;border:0;box-shadow:none;overflow:visible;
  color:var(--card-ink);text-shadow:0 1px 2px rgba(2,10,22,.84);
  -webkit-backdrop-filter:none;backdrop-filter:none;
}
:root[data-skin="mermaid"] .list .card:not(.busy):not(.photo):not(.me){
  width:100%;
  background:${tint(VEIL, 62)};
}
/* 连发合并：前一条收起间距，后一条贴紧且顶部仅留极淡内隔线 */
:root[data-skin="mermaid"] .list .card:not(.busy):not(.photo):not(.me):has(+ .card:not(.busy):not(.photo):not(.me)){
  padding-bottom:6px;
}
:root[data-skin="mermaid"] .list .card:not(.busy):not(.photo):not(.me) + .card:not(.busy):not(.photo):not(.me){
  margin-top:calc(-1 * var(--gap));padding-top:6px;
  background:
    linear-gradient(90deg,transparent 6%,${tint(LINE, 14)} 20%,${tint(LINE, 14)} 80%,transparent 94%) left top/100% 1px no-repeat,
    ${tint(VEIL, 62)};
}
:root[data-skin="mermaid"] .list .card:not(.busy):not(.photo):not(.me) + .card:not(.busy):not(.photo):not(.me):has(+ .card:not(.busy):not(.photo):not(.me)){
  padding-bottom:6px;
}
/* 合并块首行：左侧扁平珠点 + 右上极淡三道水纹 */
:root[data-skin="mermaid"] .list .card:not(.busy):not(.photo):not(.me):not(.card:not(.busy):not(.photo):not(.me) + .card)::before{
  content:"";position:absolute;left:11px;top:18px;width:6px;height:6px;border-radius:50%;
  background:${ACCENT};
}
:root[data-skin="mermaid"] .list .card:not(.busy):not(.photo):not(.me):not(.card:not(.busy):not(.photo):not(.me) + .card)::after{
  content:"";position:absolute;right:12px;top:4px;width:86px;height:20px;pointer-events:none;
  background:${RIPPLES} right top/contain no-repeat;
}

/* ---------- 我方消息：Lifeline 同栏全宽流（绝不左右分气泡，仅靠清浅水膜色与微珠轻作区分） ---------- */
:root[data-skin="mermaid"] .list .card.me:not(.busy){
  width:100%;margin-left:0;padding:11px 22px 11px 28px;
  color:var(--me-ink);
  background:color-mix(in srgb,${IRIS_B} 12%,${VEIL} 74%);
}
:root[data-skin="mermaid"] .list .card.me:not(.busy)::before{
  content:"";position:absolute;left:11px;top:18px;width:6px;height:6px;border-radius:50%;
  background:${HI};
}

/* ---------- 照片卡：同栏全宽 ---------- */
:root[data-skin="mermaid"] .list .card.photo{
  width:100%;padding:8px 10px 10px;
  background:${tint(ABYSS, 76)};
}
:root[data-skin="mermaid"] .card.photo .pic{border-radius:2px;box-shadow:inset 0 0 0 1px ${tint(LINE, 24)}}
:root[data-skin="mermaid"] .card.photo .cap{color:var(--card-ink);padding:9px 4px 2px}

/* ---------- 忙碌 / 撤回 / 旁白 / 杂音 / 草稿 ---------- */
:root[data-skin="mermaid"] .list .card.busy{
  background:none;color:var(--muted);padding:2px 0 24px;letter-spacing:.14em;position:relative;
}
:root[data-skin="mermaid"] .list .card.busy::after{
  content:"";position:absolute;left:50%;bottom:2px;width:1px;height:18px;
  background:linear-gradient(180deg,${tint(LINE, 56)},transparent);
}
:root[data-skin="mermaid"] .recall{letter-spacing:.14em;color:var(--muted)}
:root[data-skin="mermaid"] .narr{padding:2px 16px;color:var(--narr-ink);text-wrap:pretty}
:root[data-skin="mermaid"] .noise{align-self:stretch;max-width:none;text-align:left;padding:0 16px}
:root[data-skin="mermaid"] .hes{align-self:center;max-width:92%;text-align:center;padding:0 12px}
:root[data-skin="mermaid"] .hes .raw{text-align:center}
:root[data-skin="mermaid"] .noise>button svg,:root[data-skin="mermaid"] .hes button i{display:none}
:root[data-skin="mermaid"] .noise>button,:root[data-skin="mermaid"] .hes button{
  display:inline-flex;align-items:center;gap:8px;padding:0;border-radius:0;background:none;
  color:var(--noise-ink);letter-spacing:.1em;
}
:root[data-skin="mermaid"] .noise>button:hover,:root[data-skin="mermaid"] .hes button:hover{background:none}
/* 折叠键：纯珠光环符号（收起为空心珠环，展开点亮为微光实心珍珠，零汉字） */
:root[data-skin="mermaid"] .noise>button::after,:root[data-skin="mermaid"] .hes button::after{
  content:"";display:inline-block;flex:none;width:8px;height:8px;margin-left:2px;border-radius:50%;
  border:1.3px solid ${tint(LINE, 78)};background:transparent;
  transition:transform .2s,background .2s,box-shadow .2s,border-color .2s;
}
:root[data-skin="mermaid"] .noise>button::before,:root[data-skin="mermaid"] .hes button::before{
  content:"";width:11px;height:12px;flex:none;background:${SHELL_GRAD};
  -webkit-mask:var(--cm-mm-drop) center/contain no-repeat;mask:var(--cm-mm-drop) center/contain no-repeat;
}
:root[data-skin="mermaid"] .noise.open>button::after,:root[data-skin="mermaid"] .hes.open button::after{
  border-color:${HI};background:${SHELL_GRAD};box-shadow:0 0 6px ${tint(ACCENT, 85)};transform:scale(1.1);
}
:root[data-skin="mermaid"] .noise>button:hover::after,:root[data-skin="mermaid"] .hes button:hover::after{border-color:${HI};transform:scale(1.15)}
:root[data-skin="mermaid"] .noise .raw,:root[data-skin="mermaid"] .hes .raw{padding:5px 0 4px;color:var(--narr-ink);text-wrap:pretty}
:root[data-skin="mermaid"] .hes .raw{color:var(--muted);text-decoration-color:${tint(ACCENT, 45)}}

/* ---------- 场景播报（纯平深海沉底 + 手绘波浪贝壳底轨，零上下描边） ---------- */
:root[data-skin="mermaid"] .cast{
  position:relative;border:0;padding:16px 20px 18px;
  background:${tint(ABYSS, 70)};
}
:root[data-skin="mermaid"] .cast b{
  display:flex;flex-direction:column;align-items:center;gap:6px;margin-bottom:10px;
  letter-spacing:.32em;color:${HI};
}
:root[data-skin="mermaid"] .cast b::after{
  content:"";display:block;width:min(240px,80%);height:20px;background:${IRIS_GRAD};
  -webkit-mask:var(--cm-mm-wave-b) center/contain no-repeat;mask:var(--cm-mm-wave-b) center/contain no-repeat;
  opacity:.82;
}
:root[data-skin="mermaid"] .cast p{line-height:1.88;color:var(--cast-ink);text-wrap:pretty}

/* ---------- 时间条：两端渐隐纯矢量水波线（实时吃贝母渐变） ---------- */
:root[data-skin="mermaid"] .time{gap:12px;color:${tint(LINE, 82)};letter-spacing:.16em}
:root[data-skin="mermaid"] .time::before,:root[data-skin="mermaid"] .time::after{
  height:8px;opacity:.82;background:${IRIS_GRAD};
}
:root[data-skin="mermaid"] .time::before{-webkit-mask:${WAVE_L} right center/100% 8px no-repeat;mask:${WAVE_L} right center/100% 8px no-repeat}
:root[data-skin="mermaid"] .time::after{-webkit-mask:${WAVE_R} left center/100% 8px no-repeat;mask:${WAVE_R} left center/100% 8px no-repeat}

/* ---------- 正在输入：远处有水声……（三圈涟漪随海域泛青紫光） ---------- */
:root[data-skin="mermaid"] .list .card:has(.dots){background:none!important;width:auto;padding:4px 0 4px 4px}
:root[data-skin="mermaid"] .list .card:has(.dots)::before,:root[data-skin="mermaid"] .list .card:has(.dots)::after{display:none}
:root[data-skin="mermaid"] .dots{position:relative;display:block;height:var(--fs);box-sizing:content-box;padding:4px 0 4px 36px}
:root[data-skin="mermaid"] .dots::after{content:"远处有水声……";display:block;font-size:var(--fs-s);line-height:var(--fs);letter-spacing:.1em;color:${THOUGHT}}
:root[data-skin="mermaid"] .dots i{
  position:absolute;left:2px;top:50%;width:26px;height:12px;margin-top:-6px;border-radius:50%;background:none;opacity:0;
  box-shadow:inset 0 0 0 1.4px ${IRIS_B};animation:igs-cm-mm-ring 2.2s ease-out infinite;
}
:root[data-skin="mermaid"] .dots i:nth-child(2){animation-delay:.72s;box-shadow:inset 0 0 0 1.4px ${ACCENT}}
:root[data-skin="mermaid"] .dots i:nth-child(3){animation-delay:1.44s}
@keyframes igs-cm-mm-ring{0%{transform:scale(.18);opacity:0}18%{opacity:.92}100%{transform:scale(1);opacity:0}}

/* ---------- 新消息水波漾开入场 ---------- */
:root[data-skin="mermaid"] .card.mm-in::after{
  content:"";position:absolute;left:14px;top:21px;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;pointer-events:none;
  box-shadow:0 0 0 1px ${tint(IRIS_B, 60)};animation:igs-cm-mm-spread .85s ease-out both;
}
:root[data-skin="mermaid"] .card.mm-in,:root[data-skin="mermaid"] .card.pop{animation:igs-cm-mm-rise .42s ease-out both}
@keyframes igs-cm-mm-spread{from{transform:scale(.2);opacity:1}to{transform:scale(10);opacity:0}}
@keyframes igs-cm-mm-rise{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}

/* ---------- 回复选项：同款珠贝长签 + 悬停/选中手绘怀珠贝壳 ---------- */
:root[data-skin="mermaid"] .choices{flex-direction:column;align-items:stretch;gap:10px}
:root[data-skin="mermaid"] .opt{
  position:relative;border:0;border-radius:0;box-shadow:none;padding:11px 42px;
  letter-spacing:.1em;color:#f1f6ff;text-shadow:0 1px 3px rgba(2,10,22,.86);
  background:
    ${PEARL_DOT} left 16px center/7px 7px no-repeat,
    ${PEARL_DOT} right 16px center/7px 7px no-repeat,
    linear-gradient(90deg,transparent,${tint(LINE, 54)} 18%,${tint(LINE, 54)} 82%,transparent) left top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,${tint(IRIS_A, 34)} 22%,${tint(IRIS_B, 34)} 78%,transparent) left bottom/100% 1px no-repeat,
    linear-gradient(90deg,transparent,${tint(VEIL, 80)} 14%,${tint(VEIL, 84)} 86%,transparent);
  transition:background .22s,color .22s,text-shadow .22s,transform .15s;
}
:root[data-skin="mermaid"] .opt::before{
  content:"";position:absolute;left:30px;top:50%;width:15px;height:13px;margin-top:-6.5px;pointer-events:none;
  background:${SHELL_GRAD};-webkit-mask:var(--cm-mm-shell) center/contain no-repeat;mask:var(--cm-mm-shell) center/contain no-repeat;
  opacity:0;transform:scale(.75);transition:opacity .2s,transform .2s,filter .2s;
}
:root[data-skin="mermaid"] .choices.live .opt:hover,:root[data-skin="mermaid"] .opt.on{
  color:#ffffff;text-shadow:0 0 12px ${tint(ACCENT, 68)},0 1px 3px rgba(2,10,22,.92);
  background:
    ${PEARL_DOT} left 16px center/8px 8px no-repeat,
    ${PEARL_DOT} right 16px center/8px 8px no-repeat,
    linear-gradient(90deg,transparent,${tint(HI, 90)} 16%,${tint(ACCENT, 84)} 50%,${tint(HI, 90)} 84%,transparent) left top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,${tint(IRIS_A, 68)} 18%,${tint(IRIS_B, 68)} 82%,transparent) left bottom/100% 1px no-repeat,
    radial-gradient(ellipse 52% 130% at 50% 50%,${tint(IRIS_B, 24)},${tint(IRIS_A, 12)} 50%,transparent 78%),
    linear-gradient(90deg,transparent,${tint(VEIL, 90)} 12%,${tint(ABYSS, 92)} 88%,transparent);
}
:root[data-skin="mermaid"] .choices.live .opt:hover::before,:root[data-skin="mermaid"] .opt.on::before{
  opacity:1;transform:scale(1);filter:drop-shadow(0 0 5px ${tint(ACCENT, 85)});
}
:root[data-skin="mermaid"] .choices.done .opt:not(.on){
  opacity:.5;
  background:
    linear-gradient(90deg,transparent,${tint(LINE, 22)} 18%,${tint(LINE, 22)} 82%,transparent) left top/100% 1px no-repeat,
    linear-gradient(90deg,transparent,${tint(ABYSS, 54)} 18%,${tint(ABYSS, 54)} 82%,transparent);
}

@media (prefers-reduced-motion:reduce){
  :root[data-skin="mermaid"] .scene::after,:root[data-skin="mermaid"] .dots i,:root[data-skin="mermaid"] .card.mm-in,:root[data-skin="mermaid"] .card.mm-in::after{animation:none!important}
  :root[data-skin="mermaid"] .dots i:first-child{opacity:1}
}
`;

export function mount(list) {
    const mo = new MutationObserver((ms) => {
        for (const m of ms) {
            for (const n of m.addedNodes) {
                if (n.nodeType === 1 && n.classList.contains('card') && !n.classList.contains('busy') && !n.dataset.carry && !n.querySelector('.dots')) {
                    n.classList.add('mm-in');
                    n.addEventListener('animationend', (e) => { if (e.pseudoElement) n.classList.remove('mm-in'); });
                }
            }
        }
    });
    mo.observe(list, { childList: true });
    return () => mo.disconnect();
}
