// 通讯模式皮肤「day-minimal」（日间简约 · Lifeline 瑞士极简全文终端流 × 三色 ××× × 昼夜自动联动 × 零气泡零毛玻璃）：
// 组织 C（整屏瑞士终端页）：无气泡无沉重卡片，对方讯息沿统一主左线直接落字，我方以满宽冷雾底带 + 珊瑚 × 记号区分。
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const DAY_CORAL = '#df755d';
const DAY_CREAM = '#ebe4d2';
const DAY_SAGE = '#9cb58e';
const XXX_LIGHT = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="10" viewBox="0 0 32 10" fill="none" stroke-width="1.6" stroke-linecap="square">'
    + `<path d="M2 2L8 8M8 2L2 8" stroke="${DAY_CORAL}"/>`
    + `<path d="M13 2L19 8M19 2L13 8" stroke="${DAY_CREAM}"/>`
    + `<path d="M24 2L30 8M30 2L24 8" stroke="${DAY_SAGE}"/>`
    + '</svg>',
);
const XXX_DARK = svgUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="10" viewBox="0 0 32 10" fill="none" stroke-width="1.6" stroke-linecap="square">'
    + `<path d="M2 2L8 8M8 2L2 8" stroke="${DAY_CORAL}"/>`
    + '<path d="M13 2L19 8M19 2L13 8" stroke="#9d998d"/>'
    + `<path d="M24 2L30 8M30 2L24 8" stroke="${DAY_SAGE}"/>`
    + '</svg>',
);
const TRIO_BAR = `linear-gradient(90deg,${DAY_CORAL} 0 22px,${DAY_CREAM} 22px 36px,${DAY_SAGE} 36px 50px,transparent 50px)`;

const NIGHT_TIMES = ['night', 'late-night', 'midnight'];
const ON_NIGHT = NIGHT_TIMES.map((t) => `#igs-overlay[data-igs-comm-reader="on"][data-igs-scene-time="${t}"] #igs-comm-reader[data-skin="day-minimal"]`).join(',');

export const css = `
:root[data-skin="day-minimal"]{
  --dm-l:18px;
  --bg-a:#f2f4f7;--bg-b:#ebedf2;--bg-glow:transparent;--dim:transparent;
  --bar:#ffffff;--bar-line:rgba(31,34,40,.14);
  --ink:#1f2228;--sub:#6c7280;
  --card:transparent;--card-ink:#1f2228;
  --card-dim:#eceff4;--card-dim-ink:#525866;
  --me-card:#edf0f5;--me-ink:#1f2228;
  --narr-ink:#525866;--noise-ink:#b84a36;--muted:#7f8594;
  --btn:#ffffff;--btn-ink:#1f2228;--btn-line:rgba(31,34,40,.16);--btn-hover:#252830;
  --btn-on:#252830;--btn-on-ink:#f7f5f0;
  --btn-off:#eef0f4;--btn-off-ink:#989eab;--btn-off-line:rgba(31,34,40,.08);
  --cast-line:rgba(31,34,40,.15);--cast-ink:#323742;
  --dm-rule:rgba(31,34,40,.14);--dm-sheet:rgba(251,252,253,.96);--dm-head:linear-gradient(90deg,rgba(31,34,41,.92) 0%,rgba(42,46,55,.80) 44%,rgba(54,59,70,.16) 78%,transparent 100%);
  --dm-xxx:${XXX_DARK};
  --scene-sky:#f2f4f7;--scene-tower:#e2e5ec;--scene-glow:#ffffff;--scene-op:.6;
  --font:"LXGW Neo XiHei","PingFang SC","Microsoft YaHei",sans-serif;
  --font-sys:"Cormorant Garamond","LXGW Neo XiHei","PingFang SC",sans-serif;
  --radius:0;--card-pad:5px 10px 5px var(--dm-l);--card-bd:0px;
  --gap:6px;--gap-block:22px;--time-gap:18px;--edge:22px;--col-w:568px;
  --lh:1.80;--ls:.04em;--fs:14.5px;--fs-s:13px;--fs-sys:12px;
  --opt-radius:0;--opt-h:42px;--opt-gap:8px;--opt-pad:9px 48px;--opt-clip:none;
}

/* 深夜自动切入深石墨炭极简夜态 */
${ON_NIGHT}{
  --bg-a:#111318;--bg-b:#0d0f14;
  --bar:#15181f;--bar-line:rgba(238,240,244,.14);
  --ink:#eef0f4;--sub:#9aa0ae;
  --card:transparent;--card-ink:#eef0f4;
  --card-dim:#20242e;--card-dim-ink:#b8beca;
  --me-card:#20242e;--me-ink:#eef0f4;
  --narr-ink:#b4bac6;--noise-ink:#e88974;--muted:#8a909e;
  --btn:#191c24;--btn-ink:#eef0f4;--btn-line:rgba(238,240,244,.16);--btn-hover:#df755d;
  --btn-on:#df755d;--btn-on-ink:#ffffff;
  --btn-off:#15181f;--btn-off-ink:#646a78;--btn-off-line:rgba(238,240,244,.08);
  --cast-line:rgba(238,240,244,.16);--cast-ink:#d4d8e2;
  --dm-rule:rgba(238,240,244,.14);--dm-sheet:rgba(19,21,26,.96);--dm-head:linear-gradient(90deg,rgba(48,53,64,.94) 0%,rgba(38,42,52,.78) 46%,rgba(30,34,42,.18) 80%,transparent 100%);
  --dm-xxx:${XXX_LIGHT};
  --scene-sky:#111318;--scene-tower:#181b23;
}

:root[data-skin="day-minimal"] .stage{
  background:repeating-linear-gradient(90deg,transparent 0 64px,var(--dm-rule) 64px 64.5px),linear-gradient(180deg,var(--bg-a),var(--bg-b));
}
:root[data-skin="day-minimal"] .scene{filter:none;opacity:.35}

/* 瑞士国际主义终端画页：顶部极细三色色条 + 左上三色 ××× 记号 + 淡网格微标尺（无压顶黑带） */
:root[data-skin="day-minimal"] .app{
  position:relative;height:calc(100% - 16px);margin:8px auto;width:min(calc(100% - 16px),var(--col-w));
  border:1px solid var(--dm-rule);
  background:
    ${TRIO_BAR} 0 0/56px 2px no-repeat,
    var(--dm-xxx) 16px 12px/30px 9.5px no-repeat,
    repeating-linear-gradient(90deg,var(--dm-rule) 0 1px,transparent 1px 28px) left 16px top 2px/calc(100% - 32px) 4px no-repeat,
    var(--dm-sheet);
  box-shadow:0 12px 30px rgba(18,22,30,.12),0 2px 8px rgba(18,22,30,.05);
}
:root[data-skin="day-minimal"] .scroll{padding:0 var(--edge)}
:root[data-skin="day-minimal"] .list{padding:52px 0 42px}

:root[data-skin="day-minimal"] .who{
  margin:4px 0 -2px var(--dm-l);font-size:11.5px;letter-spacing:.16em;color:var(--sub);text-transform:uppercase;
}

/* 对方讯息：Lifeline 无气泡瑞士排版流，行首极简方块索引点 */
:root[data-skin="day-minimal"] .list .card:not(.me):not(.busy):not(.photo){
  align-self:stretch;max-width:none;background:none;padding:5px 10px 5px var(--dm-l);
}
:root[data-skin="day-minimal"] .list .card:not(.me):not(.busy):not(.photo)::before{
  content:"";position:absolute;left:2px;top:15px;width:4px;height:4px;background:var(--sub);opacity:.55;
}
:root[data-skin="day-minimal"] .list .card:not(.me):not(.busy):not(.photo):not(.card:not(.me):not(.busy):not(.photo) + *)::before{
  background:${DAY_CORAL};opacity:.9;
}

/* 我方回应：满宽浅冷雾底带 + 行首珊瑚 ×（非气泡） */
:root[data-skin="day-minimal"] .list .card.me:not(.busy){
  align-self:stretch;max-width:none;margin:6px 0;padding:10px 14px 10px var(--dm-l);
  background:${TRIO_BAR} 0 0/46px 2px no-repeat,var(--me-card);color:var(--me-ink);
}
:root[data-skin="day-minimal"] .list .card.me:not(.busy)::before{
  content:"\\00d7";position:absolute;left:4px;top:10px;color:${DAY_CORAL};font-size:13px;line-height:1.5;
}

/* 照片卡 */
:root[data-skin="day-minimal"] .list .card.photo{
  align-self:stretch;max-width:none;margin-left:var(--dm-l);padding:6px;border:1px solid var(--dm-rule);background:var(--btn);
}
:root[data-skin="day-minimal"] .card.photo .pic{border-radius:0}
:root[data-skin="day-minimal"] .card.photo .cap{padding:8px 4px 2px;font-size:13px;color:var(--ink)}

/* 正在输入 */
:root[data-skin="day-minimal"] .dots{gap:6px;padding:4px 0}
:root[data-skin="day-minimal"] .dots i{width:5px;height:5px;border-radius:0;background:${DAY_CORAL};opacity:.9}
:root[data-skin="day-minimal"] .dots i:nth-child(2){background:var(--sub)}
:root[data-skin="day-minimal"] .dots i:nth-child(3){background:${DAY_SAGE}}

/* 忙碌条 */
:root[data-skin="day-minimal"] .list .card.busy{
  padding:4px 14px;border:1px solid var(--dm-rule);border-radius:0;
  background:var(--card-dim);color:var(--sub);letter-spacing:.12em;
}

/* 时间条：瑞士微标尺刻度 */
:root[data-skin="day-minimal"] .time{gap:10px;color:var(--sub);letter-spacing:.14em}
:root[data-skin="day-minimal"] .time::before,:root[data-skin="day-minimal"] .time::after{
  height:4px;opacity:1;
  background:repeating-linear-gradient(90deg,var(--dm-rule) 0 1px,transparent 1px 14px) 0 100%/100% 3px no-repeat,linear-gradient(var(--dm-rule),var(--dm-rule)) 0 50%/100% 1px no-repeat;
}
:root[data-skin="day-minimal"] .recall{color:var(--muted);letter-spacing:.10em}

/* 旁白、杂音、草稿折叠键（对齐主左线） */
:root[data-skin="day-minimal"] .narr{padding:2px 2px 2px var(--dm-l);color:var(--narr-ink)}
:root[data-skin="day-minimal"] .noise{align-self:stretch;text-align:left;max-width:none;padding:0 0 0 var(--dm-l)}
:root[data-skin="day-minimal"] .hes{align-self:center;text-align:center;max-width:92%;padding:0}
:root[data-skin="day-minimal"] .noise>button svg,:root[data-skin="day-minimal"] .hes button i{display:none}
:root[data-skin="day-minimal"] .noise>button,:root[data-skin="day-minimal"] .hes button{
  display:inline-flex;align-items:center;gap:7px;min-height:26px;padding:3px 11px;border-radius:0;
  border:1px solid var(--dm-rule);background:color-mix(in srgb,var(--ink) 5%,transparent);color:var(--sub);font-size:11.5px;letter-spacing:.1em;
  transition:background .15s,color .15s,border-color .15s;
}
:root[data-skin="day-minimal"] .noise>button::before,:root[data-skin="day-minimal"] .hes button::before{
  content:"\\00d7";color:${DAY_CORAL};font-size:12.5px;line-height:1;
}
:root[data-skin="day-minimal"] .noise>button::after,:root[data-skin="day-minimal"] .hes button::after{
  content:"＋";margin-left:2px;font-size:10.5px;line-height:1;opacity:.72;
}
:root[data-skin="day-minimal"] .noise.open>button::after,:root[data-skin="day-minimal"] .hes.open button::after{content:"－";opacity:1;color:${DAY_CORAL}}
:root[data-skin="day-minimal"] .noise>button:hover,:root[data-skin="day-minimal"] .hes button:hover{background:color-mix(in srgb,var(--ink) 10%,transparent);border-color:color-mix(in srgb,var(--ink) 28%,transparent);color:var(--ink)}
:root[data-skin="day-minimal"] .noise>button:hover::before,:root[data-skin="day-minimal"] .hes button:hover::before{color:${DAY_CORAL}}
:root[data-skin="day-minimal"] .noise .raw,:root[data-skin="day-minimal"] .hes .raw{padding:6px 2px 2px 0;color:var(--narr-ink)}

/* 场景播报 */
:root[data-skin="day-minimal"] .cast{
  margin:14px 0;padding:12px 14px 12px var(--dm-l);border-top:1px solid var(--dm-rule);border-bottom:1px solid var(--dm-rule);
  background:var(--dm-xxx) right 10px top 12px/28px 9px no-repeat,transparent;
}
:root[data-skin="day-minimal"] .cast b{color:var(--sub);letter-spacing:.22em;text-align:left}
:root[data-skin="day-minimal"] .cast p{color:var(--cast-ink)}

/* Lifeline 分支抉择条 */
:root[data-skin="day-minimal"] .choices{flex-direction:column;align-items:stretch;gap:8px}
:root[data-skin="day-minimal"] .opt{
  position:relative;text-align:left;border:1px solid var(--btn-line);background:var(--btn);color:var(--btn-ink);
  letter-spacing:.08em;box-shadow:0 5px 14px rgba(18,22,30,.06);
  transition:background .16s,border-color .16s,color .16s,transform .14s;
}
:root[data-skin="day-minimal"] .opt::before{
  content:"";position:absolute;left:14px;top:50%;width:28px;height:9px;margin-top:-4.5px;
  background:var(--dm-xxx) center/contain no-repeat;pointer-events:none;
}
:root[data-skin="day-minimal"] .choices.live .opt:hover,:root[data-skin="day-minimal"] .opt.on{
  background:var(--btn-on);border-color:var(--btn-on);color:var(--btn-on-ink);transform:translateY(-1px);
}
:root[data-skin="day-minimal"] .choices.live .opt:hover::before,:root[data-skin="day-minimal"] .opt.on::before{
  background-image:${XXX_LIGHT};
}
:root[data-skin="day-minimal"] .opt.on{font-weight:600;transform:none}
:root[data-skin="day-minimal"] .choices.done .opt:not(.on){box-shadow:none;opacity:.48}
`;

export const text = {
    scene: '现场记录',
    busy: (t) => { const s = String(t || '').trim(); return s ? `暂时离开 · ${s}` : '对方暂离，稍后回复'; },
    time: (t) => t,
    noise1: '信号轻微衰减，内容不清',
    noise2: '传输波动，段落略显模糊',
    draft: '未发送的输入记录',
    recall: '已撤回一条消息',
};
