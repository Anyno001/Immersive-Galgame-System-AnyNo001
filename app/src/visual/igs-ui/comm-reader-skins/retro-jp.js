// 通讯模式皮肤「retro-jp」（复古日式 · Lifeline 大正古书和纸连笺书简流 × 子持罫 × 麻の葉金霞 × 昼夜联动 × 零气泡零毛玻璃）：
// 组织 A/C（整屏古书和纸 + 连发合一笺）：对方连发的多句落在同一张满宽子持罫书简段里，末句压一枚 13px 复古朱印；
// 我方回应为满宽深溜涂（夜态朱漆）古金双线题签条，彻底摒弃气泡感，与冷墨江湖 wuxia 截然不同。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const kumiko = (ink, gold, crimson, tf = '') => svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 22 22" fill="none">`
    + `<g${tf ? ` transform="${tf}"` : ''}>`
    + `<path d="M.75 19V.75H19" stroke="${ink}" stroke-opacity=".70" stroke-width="1.2"/>`
    + `<path d="M4 13V4H13" stroke="${gold}" stroke-opacity=".86" stroke-width=".95"/>`
    + `<rect x="6" y="6" width="2.2" height="2.2" fill="${crimson}" fill-opacity=".86"/>`
    + `</g></svg>`,
);
const K_DAY = [
    `${kumiko('#2a1f1a', '#b88b42', '#9c2c23')} 6px 6px/22px 22px no-repeat`,
    `${kumiko('#2a1f1a', '#b88b42', '#9c2c23', 'translate(22 0) scale(-1 1)')} calc(100% - 6px) 6px/22px 22px no-repeat`,
    `${kumiko('#2a1f1a', '#b88b42', '#9c2c23', 'translate(0 22) scale(1 -1)')} 6px calc(100% - 6px)/22px 22px no-repeat`,
    `${kumiko('#2a1f1a', '#b88b42', '#9c2c23', 'translate(22 22) scale(-1 -1)')} calc(100% - 6px) calc(100% - 6px)/22px 22px no-repeat`,
].join(',');
const K_NIGHT = [
    `${kumiko('#dfb972', '#cf5347', '#dfb972')} 6px 6px/22px 22px no-repeat`,
    `${kumiko('#dfb972', '#cf5347', '#dfb972', 'translate(22 0) scale(-1 1)')} calc(100% - 6px) 6px/22px 22px no-repeat`,
    `${kumiko('#dfb972', '#cf5347', '#dfb972', 'translate(0 22) scale(1 -1)')} 6px calc(100% - 6px)/22px 22px no-repeat`,
    `${kumiko('#dfb972', '#cf5347', '#dfb972', 'translate(22 22) scale(-1 -1)')} calc(100% - 6px) calc(100% - 6px)/22px 22px no-repeat`,
].join(',');

const asanohaBg = (line, gold, op) => svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="240" viewBox="0 0 180 240" fill="none">`
    + `<defs><pattern id="a" width="22" height="22" patternUnits="userSpaceOnUse">`
    + `<path d="M0 11L11 0L22 11L11 22Z" stroke="${line}" stroke-width=".65"/>`
    + `<path d="M11 0V22M0 11H22M5.5 5.5L11 11L16.5 5.5M5.5 16.5L11 11L16.5 16.5" stroke="${line}" stroke-width=".52"/>`
    + `</pattern><linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#fff" stop-opacity="0"/><stop offset="100%" stop-color="#fff" stop-opacity="1"/></linearGradient>`
    + `<mask id="m"><rect width="180" height="240" fill="url(#g)"/></mask></defs>`
    + `<rect width="180" height="240" fill="url(#a)" opacity="${op}" mask="url(#m)"/>`
    + `<g fill="${gold}" opacity=".45"><rect x="148" y="42" width="3" height="3" transform="rotate(14 148 42)"/><rect x="160" y="132" width="3.4" height="3.4" transform="rotate(-16 160 132)"/><rect x="132" y="196" width="2.4" height="2.4" transform="rotate(24 132 196)"/></g>`
    + `</svg>`,
);
const ASANOHA_DAY = asanohaBg('#8a6c46', '#b88b42', '.15');
const ASANOHA_NIGHT = asanohaBg('#d4b06e', '#dbb46c', '.11');

const UME_DAY = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 18 18" fill="none">'
    + '<circle cx="9" cy="4.3" r="3.1" fill="#9c2c23"/><circle cx="13.5" cy="7.5" r="3.1" fill="#9c2c23"/>'
    + '<circle cx="11.8" cy="12.8" r="3.1" fill="#9c2c23"/><circle cx="6.2" cy="12.8" r="3.1" fill="#9c2c23"/>'
    + '<circle cx="4.5" cy="7.5" r="3.1" fill="#9c2c23"/><circle cx="9" cy="9" r="2.1" fill="#f4ebda"/><circle cx="9" cy="9" r="1" fill="#9c2c23"/>'
    + '</svg>',
);
const UME_LIGHT = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 18 18" fill="none">'
    + '<circle cx="9" cy="4.3" r="3.1" fill="#e05d4e"/><circle cx="13.5" cy="7.5" r="3.1" fill="#e05d4e"/>'
    + '<circle cx="11.8" cy="12.8" r="3.1" fill="#e05d4e"/><circle cx="6.2" cy="12.8" r="3.1" fill="#e05d4e"/>'
    + '<circle cx="4.5" cy="7.5" r="3.1" fill="#e05d4e"/><circle cx="9" cy="9" r="2.1" fill="#221614"/><circle cx="9" cy="9" r="1" fill="#e05d4e"/>'
    + '</svg>',
);
const MIZUHIKI_GOLD = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="10" viewBox="0 0 24 10" fill="none">'
    + '<path d="M1 3.6H7.2C8.8 3.6 9.6 1.8 11.4 1.8C13.2 1.8 14 3.6 15.6 3.6H23" stroke="#b88b42" stroke-width=".95" stroke-linecap="round"/>'
    + '<path d="M1 6.4H7.2C8.8 6.4 9.6 8.2 11.4 8.2C13.2 8.2 14 6.4 15.6 6.4H23" stroke="#b88b42" stroke-width=".95" stroke-linecap="round" opacity=".76"/>'
    + '<path d="M11.4 3.2L13.1 5L11.4 6.8L9.7 5Z" fill="#b88b42"/>'
    + '</svg>',
);
const SEAL_STAMP = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">'
    + '<rect x=".75" y=".75" width="14.5" height="14.5" rx="1" fill="#9c2c23"/>'
    + '<path d="M2.5 5V2.5H6M10 2.5H13.5V6M13.5 10V13.5H10M6 13.5H2.5V10" stroke="#f8efe0" stroke-width=".85" stroke-opacity=".85"/>'
    + '<path d="M8 3.8L9.2 6.8L12.2 8L9.2 9.2L8 12.2L6.8 9.2L3.8 8L6.8 6.8Z" fill="#f8efe0"/>'
    + '</svg>',
);

const NIGHT_TIMES = ['night', 'late-night', 'midnight'];
const ON_NIGHT = NIGHT_TIMES.map((t) => `#igs-overlay[data-igs-comm-reader="on"][data-igs-scene-time="${t}"] #igs-comm-reader[data-skin="retro-jp"]`).join(',');

export const css = `
:root[data-skin="retro-jp"]{
  --bg-a:#261a16;--bg-b:#1d1310;--bg-glow:transparent;--dim:transparent;
  --bar:#f4ebda;--bar-line:rgba(44,30,24,.34);
  --ink:#2a1f1a;--sub:#6c584c;
  --card:rgba(250,244,232,.92);--card-ink:#2a1f1a;
  --card-dim:#eadec8;--card-dim-ink:#5e4c41;
  --me-card:#221614;--me-ink:#f8efe0;
  --narr-ink:#5e4c41;--noise-ink:#9c2c23;--muted:#887668;
  --btn:rgba(248,242,229,.95);--btn-ink:#2a1f1a;--btn-line:rgba(44,30,24,.40);--btn-hover:#221614;
  --btn-on:#221614;--btn-on-ink:#f8efe0;
  --btn-off:rgba(234,222,200,.55);--btn-off-ink:#9a8878;--btn-off-line:rgba(44,30,24,.16);
  --cast-line:rgba(184,139,66,.54);--cast-ink:#3c2c24;
  --rj-sheet:#f4ebda;--rj-outer:rgba(44,30,24,.56);--rj-gold:#b88b42;--rj-crimson:#9c2c23;
  --rj-kumiko:${K_DAY};--rj-asanoha:${ASANOHA_DAY};
  --scene-sky:#261a16;--scene-tower:#1c1310;--scene-glow:#b88b42;--scene-op:.65;
  --font:"Huiwen Mincho","LXGW Neo ZhiSong","Source Han Serif CN","Songti SC",serif;
  --font-sys:"Huiwen Mincho","LXGW Neo ZhiSong","Source Han Serif CN",serif;
  --radius:1px;--card-pad:10px 18px;--card-bd:0px;
  --gap:10px;--gap-block:22px;--time-gap:18px;--edge:22px;--col-w:564px;
  --lh:1.82;--ls:.045em;--fs:15px;--fs-s:13.5px;--fs-sys:12px;
  --opt-radius:1px;--opt-h:42px;--opt-gap:9px;--opt-pad:9px 44px;--opt-clip:none;
}

/* 深夜自动切入「黒漆蒔絵 × 古金箔 × 朱漆题签」 */
${ON_NIGHT}{
  --bg-a:#110c0b;--bg-b:#0b0706;
  --bar:#181211;--bar-line:rgba(218,179,108,.36);
  --ink:#f3eadc;--sub:#bfa88c;
  --card:rgba(31,23,21,.92);--card-ink:#f3eadc;
  --card-dim:#251b19;--card-dim-ink:#ccbeae;
  --me-card:#862921;--me-ink:#faf2e4;
  --narr-ink:#ccbeae;--noise-ink:#e0685a;--muted:#9c8c7c;
  --btn:rgba(31,23,21,.94);--btn-ink:#f3eadc;--btn-line:rgba(218,179,108,.40);--btn-hover:#862921;
  --btn-on:#862921;--btn-on-ink:#faf2e4;
  --btn-off:rgba(24,18,17,.65);--btn-off-ink:#7a6c60;--btn-off-line:rgba(218,179,108,.16);
  --cast-line:rgba(218,179,108,.48);--cast-ink:#e8dccb;
  --rj-sheet:#171110;--rj-outer:rgba(218,179,108,.48);--rj-gold:#dbb46c;--rj-crimson:#cf5347;
  --rj-kumiko:${K_NIGHT};--rj-asanoha:${ASANOHA_NIGHT};
}

:root[data-skin="retro-jp"] .stage{background:linear-gradient(180deg,var(--bg-a),var(--bg-b))}
:root[data-skin="retro-jp"] .scene{filter:none;opacity:.45}

/* 古书版心子持罫画页：生成色古和纸 + 四角组子回纹折角 + 右侧淡麻叶和纹与切箔 */
:root[data-skin="retro-jp"] .app{
  position:relative;height:calc(100% - 18px);margin:9px auto;width:min(calc(100% - 18px),var(--col-w));
  border:1.5px solid var(--rj-outer);border-radius:1px;
  background:var(--rj-kumiko),var(--rj-asanoha) right top/180px 240px repeat-y,var(--rj-sheet);
  box-shadow:0 16px 36px rgba(12,6,4,.36),0 2px 8px rgba(12,6,4,.18);
}
:root[data-skin="retro-jp"] .app::before{
  content:"";position:absolute;inset:6px;border:1px solid color-mix(in srgb,var(--rj-gold) 44%,transparent);pointer-events:none;z-index:0;
}
:root[data-skin="retro-jp"] .scroll{position:relative;z-index:1;padding:0 var(--edge)}
:root[data-skin="retro-jp"] .list{padding:52px 0 42px}

/* 发信人名：和装本小題簽 */
:root[data-skin="retro-jp"] .who{
  display:inline-flex;align-items:center;gap:6px;align-self:flex-start;margin:4px 0 -2px;padding:1px 10px;
  background:var(--me-card);color:var(--me-ink);
  box-shadow:0 0 0 1px var(--rj-sheet),0 0 0 2px var(--rj-outer);
  font-size:12px;letter-spacing:.20em;
}

/* 对方来简：Lifeline 满宽连发合一笺（上下子持双轨，连发合并无断缝，末句右下压一枚 13px 复古朱印，零气泡感） */
:root[data-skin="retro-jp"] .list .card:not(.me):not(.busy):not(.photo){
  align-self:stretch;max-width:none;padding:7px 28px 7px 16px;
  background:var(--card);
  box-shadow:inset 1px 0 0 var(--rj-outer),inset -1px 0 0 var(--rj-outer);
}
:root[data-skin="retro-jp"] .list .card:not(.me):not(.busy):not(.photo):not(.card:not(.me):not(.busy):not(.photo) + *){
  padding-top:13px;border-top:1.5px solid var(--rj-outer);
  background:linear-gradient(90deg,transparent,var(--rj-gold) 10%,var(--rj-gold) 90%,transparent) 0 3px/100% 1px no-repeat,var(--card);
}
:root[data-skin="retro-jp"] .list .card:not(.me):not(.busy):not(.photo) + .card:not(.me):not(.busy):not(.photo){
  margin-top:calc(var(--gap) * -1);padding-top:6px;
}
:root[data-skin="retro-jp"] .list .card:not(.me):not(.busy):not(.photo):not(:has(+ .card:not(.me):not(.busy):not(.photo))){
  padding-bottom:14px;border-bottom:1.5px solid var(--rj-outer);
  background:linear-gradient(90deg,transparent,var(--rj-gold) 10%,var(--rj-gold) 90%,transparent) 0 calc(100% - 3px)/100% 1px no-repeat,var(--card);
}
:root[data-skin="retro-jp"] .list .card:not(.me):not(.busy):not(.photo):not(.card:not(.me):not(.busy):not(.photo) + *):not(:has(+ .card:not(.me):not(.busy):not(.photo))){
  background:
    linear-gradient(90deg,transparent,var(--rj-gold) 10%,var(--rj-gold) 90%,transparent) 0 3px/100% 1px no-repeat,
    linear-gradient(90deg,transparent,var(--rj-gold) 10%,var(--rj-gold) 90%,transparent) 0 calc(100% - 3px)/100% 1px no-repeat,
    var(--card);
}
:root[data-skin="retro-jp"] .list .card:not(.me):not(.busy):not(.photo):not(:has(+ .card:not(.me):not(.busy):not(.photo)))::after{
  content:"";position:absolute;right:8px;bottom:8px;width:13px;height:13px;
  background:${SEAL_STAMP} center/contain no-repeat;opacity:.88;pointer-events:none;
}

/* 我方回笺：同样满宽通栏墨溜涂（夜态朱漆）古金双线题签段 + 行首亮朱和梅 */
:root[data-skin="retro-jp"] .list .card.me:not(.busy){
  align-self:stretch;max-width:none;margin:4px 0;padding:11px 18px 11px 36px;
  background:
    ${UME_LIGHT} 14px center/12px 12px no-repeat,
    linear-gradient(90deg,transparent,rgba(218,179,108,.65) 10px,rgba(218,179,108,.65) calc(100% - 10px),transparent) 0 3px/100% 1px no-repeat,
    linear-gradient(90deg,transparent,rgba(218,179,108,.65) 10px,rgba(218,179,108,.65) calc(100% - 10px),transparent) 0 calc(100% - 3px)/100% 1px no-repeat,
    var(--me-card);
  color:var(--me-ink);
  box-shadow:0 0 0 1.5px var(--rj-sheet),0 0 0 2.5px var(--rj-outer);
}

/* 照片卡：满宽古画裱框 */
:root[data-skin="retro-jp"] .list .card.photo{
  align-self:stretch;max-width:none;padding:7px;border:1px solid var(--rj-outer);background:var(--card);
}
:root[data-skin="retro-jp"] .card.photo .pic{border-radius:0;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--rj-gold) 48%,transparent)}
:root[data-skin="retro-jp"] .card.photo .cap{padding:8px 2px 2px;font-size:13.5px;color:var(--ink)}

/* 正在输入 */
:root[data-skin="retro-jp"] .dots{gap:8px;padding:5px 2px}
:root[data-skin="retro-jp"] .dots i{width:6px;height:6px;border-radius:0;transform:rotate(45deg);background:var(--rj-crimson);opacity:.85}
:root[data-skin="retro-jp"] .dots i:nth-child(2){background:var(--rj-gold)}

/* 忙碌条 */
:root[data-skin="retro-jp"] .list .card.busy{
  padding:4px 16px;border:1px solid var(--rj-outer);background:var(--card-dim);color:var(--sub);letter-spacing:.14em;
}

/* 时间条：古金双细线 */
:root[data-skin="retro-jp"] .time{gap:10px;color:var(--sub);letter-spacing:.18em}
:root[data-skin="retro-jp"] .time::before,:root[data-skin="retro-jp"] .time::after{
  height:4px;opacity:1;
  background:linear-gradient(var(--rj-gold),var(--rj-gold)) 0 0/100% 1px no-repeat,linear-gradient(var(--rj-gold),var(--rj-gold)) 0 3px/100% 1px no-repeat;
}
:root[data-skin="retro-jp"] .recall{color:var(--muted);letter-spacing:.12em}

/* 旁白、杂音、草稿折叠键 */
:root[data-skin="retro-jp"] .narr{padding:2px 4px;color:var(--narr-ink)}
:root[data-skin="retro-jp"] .noise{align-self:stretch;text-align:left;max-width:none;padding:0}
:root[data-skin="retro-jp"] .hes{align-self:center;text-align:center;max-width:92%;padding:0}
:root[data-skin="retro-jp"] .noise>button svg,:root[data-skin="retro-jp"] .hes button i{display:none}
:root[data-skin="retro-jp"] .noise>button,:root[data-skin="retro-jp"] .hes button{
  display:inline-flex;align-items:center;gap:7px;min-height:26px;padding:2px 11px;border-radius:1px;
  border:1px solid var(--rj-crimson);background:color-mix(in srgb,var(--rj-crimson) 10%,transparent);
  color:var(--rj-crimson);font-size:12px;letter-spacing:.12em;transition:background .16s,color .16s;
}
:root[data-skin="retro-jp"] .noise>button::before,:root[data-skin="retro-jp"] .hes button::before{
  content:"";width:6px;height:6px;flex:none;transform:rotate(45deg);background:var(--rj-crimson);
}
:root[data-skin="retro-jp"] .noise>button::after,:root[data-skin="retro-jp"] .hes button::after{
  content:"▾";font-size:10px;line-height:1;opacity:.8;transition:transform .2s;
}
:root[data-skin="retro-jp"] .noise.open>button::after,:root[data-skin="retro-jp"] .hes.open button::after{transform:rotate(180deg);opacity:1}
:root[data-skin="retro-jp"] .noise>button:hover,:root[data-skin="retro-jp"] .hes button:hover{background:var(--rj-crimson);color:#faf2e4}
:root[data-skin="retro-jp"] .noise>button:hover::before,:root[data-skin="retro-jp"] .hes button:hover::before{background:#faf2e4}
:root[data-skin="retro-jp"] .noise .raw,:root[data-skin="retro-jp"] .hes .raw{padding:6px 4px 2px;color:var(--narr-ink)}

/* 场景播报 */
:root[data-skin="retro-jp"] .cast{
  margin:14px 0;padding:12px 16px;border-top:2px solid var(--rj-outer);border-bottom:1px solid var(--rj-gold);
  background:color-mix(in srgb,var(--card-dim) 56%,transparent);
}
:root[data-skin="retro-jp"] .cast b{color:var(--rj-crimson);letter-spacing:.26em;text-align:left}
:root[data-skin="retro-jp"] .cast p{color:var(--cast-ink)}

/* Lifeline 分支抉择条：古和纸「短冊」 */
:root[data-skin="retro-jp"] .choices{flex-direction:column;align-items:stretch;gap:9px}
:root[data-skin="retro-jp"] .opt{
  position:relative;text-align:left;border:1px solid var(--btn-line);background:var(--btn);color:var(--btn-ink);
  box-shadow:inset 0 0 0 3px transparent,inset 0 0 0 4px color-mix(in srgb,var(--rj-gold) 28%,transparent),0 6px 16px rgba(28,18,14,.10);
  letter-spacing:.06em;transition:background .18s,border-color .18s,color .18s,transform .16s;
}
:root[data-skin="retro-jp"] .opt::before{
  content:"";position:absolute;left:14px;top:50%;width:13px;height:13px;margin-top:-6.5px;
  background:${UME_DAY} center/contain no-repeat;pointer-events:none;
}
:root[data-skin="retro-jp"] .opt::after{
  content:"";position:absolute;right:12px;top:50%;width:24px;height:10px;margin-top:-5px;
  background:${MIZUHIKI_GOLD} center/contain no-repeat;opacity:.88;pointer-events:none;
}
:root[data-skin="retro-jp"] .choices.live .opt:hover,:root[data-skin="retro-jp"] .opt.on{
  background:var(--btn-on);border-color:rgba(218,179,108,.76);color:var(--btn-on-ink);transform:translateY(-1.5px);
}
:root[data-skin="retro-jp"] .choices.live .opt:hover::before,:root[data-skin="retro-jp"] .opt.on::before{
  background-image:${UME_LIGHT};
}
:root[data-skin="retro-jp"] .opt.on{font-weight:600;transform:none}
:root[data-skin="retro-jp"] .choices.done .opt:not(.on){box-shadow:none;opacity:.48}
`;

export const text = {
    scene: '折简见闻',
    busy: (t) => { const s = String(t || '').trim(); return s ? `暂搁砚笔 · ${s}` : '墨迹未干，暂搁一旁'; },
    time: (t) => t,
    noise1: '纸角微潮，字迹稍朦',
    noise2: '笺页折痕晕开，看不太真',
    draft: '拟了一行又划去',
    recall: '对方抹去了方才那行字',
};
