// 通讯模式皮肤「ward」的样式，原样取自效果图 skins/ward.css；字体由 IGS 全局已注册的家族提供，素材用 __IGS_ASSET__ 占位符（用前过 resolveSkinAssetUrls）。
export const css = `/* ========== 无影灯（第三轮）：媒介＝病房的值班观察记录单。
   对方的话不是「发来」的，是被值班的人一行行记进表里的。
   组织：C 整屏一张冷骨白记录表，表头只在顶部出现一次；左列时刻、右列内容，行间极细分隔线。
   同一分钟内连记的行，时刻列写「〃」。出场＝一行从左往右被写出来；正在输入＝记录笔在表格里划动。
   忙碌＝呼叫无应答，一条拉平的监护线；时间条＝表上一段斜线留空「无记录」；杂音＝监护干扰。
   三层：走廊 #0a0e10 → 记录表 #e4e9e9（墨黑字）→ 冰青（深底处用 #3fe0f2，表面上用 #0a8ea0/#006d7a）。
   暗红 #8a1c20 全幅一处：最新一条待处置记录的时刻被红笔圈出。 ========== */
:root[data-skin="ward"]{
  --bg-a:#0a0e10;--bg-b:#0a0e10;--bg-glow:transparent;--dim:rgba(0,0,0,.12);
  --bar:#080b0d;--bar-line:#1c262b;--ink:#e4e9e9;--sub:#93a5ac;
  --card:transparent;--card-ink:#101416;--card-dim:transparent;--card-dim-ink:#4b585e;
  --narr-ink:#3e4a50;--noise-ink:#55636a;--muted:#55636a;
  --btn:#0d1316;--btn-ink:#101416;--btn-line:transparent;--btn-hover:#cfe9ed;
  --btn-on:#14191c;--btn-on-ink:#eef2f2;
  --btn-off:transparent;--btn-off-ink:#68757b;--btn-off-line:transparent;
  --flash:#0f3a42;--time-line:block;
  --cast-line:transparent;--cast-ink:#101416;
  --scene-sky:#0c1215;--scene-tower:#070a0c;--scene-glow:#8fa5ac;--scene-op:1;
  --font:"Source Han Serif CN","Source Han Serif SC","Noto Serif SC",serif;
  --font-sys:"Source Han Sans CN","Microsoft YaHei",sans-serif;
  --radius:0;--radius-pill:0;--card-pad:9px 14px 9px var(--cx);--card-bd:0px;--gap:0px;--gap-block:0px;--time-gap:0px;
  --lh:1.75;--ls:.03em;--fs:15px;--fs-s:13.5px;--fs-sys:11px;--col-w:560px;--edge:16px;
  --opt-radius:0;--opt-h:40px;--opt-gap:3px;--opt-pad:9px 36px;--opt-clip:none;
  /* 记录表自用 */
  --sheet:#e4e9e9;--rule:#c5ced1;--rule-hard:#14191c;--tcol:44px;--cx:54px;--ice:#3fe0f2;--ice-line:#0a8ea0;--ice-ink:#006d7a;--red:#8a1c20;
}

/* ---------- 背景：冷黑走廊。边缘清楚的剪影，压暗、去饱和，不模糊、无光斑 ---------- */
:root[data-skin="ward"] body{background:#0a0e10}
:root[data-skin="ward"] .stage{background:none}
:root[data-skin="ward"] .stage::before{content:none}
:root[data-skin="ward"] .scene{inset:0;filter:none;background:var(--scene-sky)}
:root[data-skin="ward"] .scene .t2{left:0;bottom:0;width:38%;height:100%;clip-path:polygon(0 0,100% 34%,100% 70%,0 100%)}
:root[data-skin="ward"] .scene .t1{right:0;bottom:0;width:38%;height:100%;clip-path:polygon(0 34%,100% 0,100% 100%,0 70%)}
/* 走廊尽头的门：一道竖直门缝冷光，实色、直边 */
:root[data-skin="ward"] .scene .w{right:auto;left:calc(50% + 14px);bottom:30%;width:3px;height:36%;border-radius:0;background:var(--scene-glow);opacity:.32}

/* ---------- 记录表：整块面板画在消息列表上 ---------- */
:root[data-skin="ward"] .scroll{padding:54px var(--edge) 12px}
:root[data-skin="ward"] .list{flex:1 0 auto;gap:0;padding:0 0 18px;counter-reset:wmin 41;
  color:var(--card-ink);
  background:linear-gradient(var(--rule),var(--rule)) var(--tcol) 0/1px 100% no-repeat,var(--sheet);
  box-shadow:0 0 0 1px #000}
/* 表头只出现一次：标题行 + 栏目行（::after 用 order 提到最上面） */
:root[data-skin="ward"] .list::before,:root[data-skin="ward"] .list::after{display:flex;align-items:baseline;background:var(--sheet);font-family:var(--font-sys)}
:root[data-skin="ward"] .list::before{content:"护理观察记录\\2003\\2003 值班记录";order:-2;white-space:pre;
  padding:14px 56px 10px 7px;font-size:14px;font-weight:500;letter-spacing:.2em;color:#101416}
:root[data-skin="ward"] .list::after{content:"时刻\\9记录";order:-1;white-space:pre;tab-size:47px;
  padding:5px 14px 5px 7px;font-size:10.5px;letter-spacing:.3em;color:#55636a;
  border-top:1px solid var(--rule);border-bottom:2px solid var(--rule-hard)}

/* 每一行：上沿一根极细分隔线 */
:root[data-skin="ward"] .list>*{position:relative;margin:0;border-top:1px solid var(--rule)}
:root[data-skin="ward"] .list>*:first-child{border-top:0}

/* ---------- 消息行：左列时刻，右列内容。同一分钟连记，时刻列写〃 ---------- */
:root[data-skin="ward"] .list>.card{align-self:stretch;max-width:none;padding:var(--card-pad);background:none;color:var(--card-ink);
  font-family:var(--font);counter-increment:wmin 1}
:root[data-skin="ward"] .list>.card+.card{counter-increment:none}
:root[data-skin="ward"] .list>.card::before{content:"19:" counter(wmin,decimal-leading-zero);position:absolute;left:0;top:9px;width:var(--tcol);
  text-align:center;font:500 11.5px/26px var(--font-sys);letter-spacing:.04em;font-variant-numeric:tabular-nums;color:#55636a}
:root[data-skin="ward"] .list>.card+.card::before{content:"〃";letter-spacing:0}
/* 隔了五个钟头之后的记录：零点以后 */
:root[data-skin="ward"] .list>.time~.time~.card::before{content:"00:" counter(wmin,decimal-leading-zero)}
:root[data-skin="ward"] .list>.time~.time~.card+.card::before{content:"〃"}
/* 唯一一处暗红：最新一条待处置记录的时刻被红笔圈出 */
:root[data-skin="ward"] .list>.card:has(+ .choices.live)::before{content:"19:" counter(wmin,decimal-leading-zero);color:var(--red);letter-spacing:.04em;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 50 26' preserveAspectRatio='none'%3E%3Cpath d='M8 5.5C18 2 41 2.4 46 8.2 50 13.5 43 22.4 26 23.3 10 24.2 2.6 19.6 3.4 13 4.2 7.4 15 3.6 27 3.2' fill='none' stroke='%238a1c20' stroke-width='1.4' stroke-linecap='round'/%3E%3C/svg%3E") center/42px 24px no-repeat}
:root[data-skin="ward"] .list>.time~.time~.card:has(+ .choices.live)::before{content:"00:" counter(wmin,decimal-leading-zero)}
/* 出场：一行从左往右被写出来 */
:root[data-skin="ward"] .list>.card.pop{animation:ward-write .42s cubic-bezier(.3,.6,.3,1) both}
@keyframes ward-write{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}

/* 照片：附在记录里的存档照 */
:root[data-skin="ward"] .list>.card.photo{padding:10px 14px 8px var(--cx)}
:root[data-skin="ward"] .pic{border-radius:0;background:linear-gradient(170deg,#4a5e66,#26343a 62%,#33454c)}
:root[data-skin="ward"] .pic::before{background:#141c20}
:root[data-skin="ward"] .pic::after{content:none}
:root[data-skin="ward"] .cap{padding:7px 0 2px;line-height:var(--lh)}

/* 正在输入：时刻列写「书写中」，右列记录笔在划 */
:root[data-skin="ward"] .list>.card:has(.dots)::before{content:"书写中";color:var(--ice-ink);font-size:10.5px;letter-spacing:.1em;background:none}
:root[data-skin="ward"] .dots{position:relative;width:118px;height:26px;padding:0;gap:0}
:root[data-skin="ward"] .dots::before{content:"";position:absolute;inset:4px 0;
  background:linear-gradient(90deg,var(--ice-line) 50%,transparent 50%) 100% 0/200% 100% no-repeat;
  -webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 98 18' preserveAspectRatio='none'%3E%3Cpath d='M2 12c5-7 8-8 9-4s-2 7 2 5 6-9 9-7-1 8 3 7 5-8 9-7-2 7 3 6 6-6 9-5-1 6 3 5 7-7 10-6-2 7 3 6 5-6 8-5-1 5 3 5 6-5 9-5 4 3 6 2 5-3 9-3' fill='none' stroke='%23000' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") 0 0/100% 100% no-repeat;
          mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 98 18' preserveAspectRatio='none'%3E%3Cpath d='M2 12c5-7 8-8 9-4s-2 7 2 5 6-9 9-7-1 8 3 7 5-8 9-7-2 7 3 6 6-6 9-5-1 6 3 5 7-7 10-6-2 7 3 6 5-6 8-5-1 5 3 5 6-5 9-5 4 3 6 2 5-3 9-3' fill='none' stroke='%23000' stroke-width='1.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") 0 0/100% 100% no-repeat;
  animation:ward-pen 2.4s linear infinite}
:root[data-skin="ward"] .dots i{display:none}
:root[data-skin="ward"] .dots i:first-child{display:block;position:absolute;left:0;top:3px;width:1.5px;height:18px;border-radius:0;background:var(--rule-hard);opacity:1;transform:rotate(18deg);
  animation:ward-nib 2.4s linear infinite}
@keyframes ward-pen{0%{background-position:100% 0;opacity:1}80%{background-position:0 0;opacity:1}100%{background-position:0 0;opacity:0}}
@keyframes ward-nib{0%{left:0;opacity:1}80%{left:116px;opacity:1}100%{left:116px;opacity:0}}

/* 忙碌：呼叫无应答，时刻列空着，右列一条拉平的监护线 */
:root[data-skin="ward"] .list>.card.busy{align-self:stretch;display:flex;align-items:center;gap:12px;padding:10px 14px 10px var(--cx);
  font:500 11px/1.4 var(--font-sys);letter-spacing:.2em;color:#4b585e;counter-increment:none}
:root[data-skin="ward"] .list>.card.busy::before{content:"——";top:50%;margin-top:-13px;color:#7b878c;background:none;letter-spacing:0}
:root[data-skin="ward"] .list>.card.busy::after{content:"";flex:1;height:1.5px;background:var(--ice-line)}

/* 时间条：表上一段斜线留空 */
:root[data-skin="ward"] .list>.time{display:flex;align-items:center;gap:10px;padding:7px 14px 7px var(--cx);
  font:500 11px/1.4 var(--font-sys);letter-spacing:.16em;color:#3e4a50}
:root[data-skin="ward"] .list>.time::before{content:"间隔";position:absolute;left:0;top:50%;margin-top:-8px;width:var(--tcol);height:16px;flex:none;
  background:none;opacity:1;text-align:center;font-size:10.5px;line-height:16px;letter-spacing:.1em;color:#55636a}
:root[data-skin="ward"] .list>.time::after{content:"";flex:1;height:12px;opacity:1;
  background:repeating-linear-gradient(135deg,#9eabb0 0 1px,transparent 1px 6px)}
:root[data-skin="ward"] .list>.time:first-child{padding-top:9px;padding-bottom:9px}
:root[data-skin="ward"] .list>.time:first-child::before{content:"接班"}
:root[data-skin="ward"] .list>.time:first-child::after{height:1px;background:var(--rule)}

/* 撤回：一行被划去的记录（在记录栏内居中） */
:root[data-skin="ward"] .list>.recall{display:flex;align-items:center;justify-content:center;gap:10px;padding:7px 14px 7px var(--cx);text-align:center;
  font:500 11px/1.4 var(--font-sys);letter-spacing:.14em;color:#55636a}
:root[data-skin="ward"] .list>.recall::before{content:"";position:absolute;left:12px;top:50%;width:20px;height:5px;margin-top:-2px;
  border-top:1px solid #7b878c;border-bottom:1px solid #7b878c}

/* 杂音：监护干扰，左列画一小段伪迹波形 */
:root[data-skin="ward"] .list>.noise{padding:4px 14px 4px var(--cx)}
:root[data-skin="ward"] .list>.noise::before{content:"";position:absolute;left:7px;top:14px;width:30px;height:12px;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 12'%3E%3Cpath d='M0 6h5l1.5-4 1.5 8 1.5-6 1.5 5 1.5-7 1.5 6 1.5-3 1.5 2H32' fill='none' stroke='%2355636a' stroke-width='1.1' stroke-linejoin='round'/%3E%3C/svg%3E") 0 0/100% 100% no-repeat}
:root[data-skin="ward"] .noise>button{font-size:11px;letter-spacing:.2em;color:#55636a}
:root[data-skin="ward"] .noise .raw{padding:0 0 6px;text-wrap:balance;font-size:var(--fs-s);color:#3e4a50}
/* 原文旁白 */
:root[data-skin="ward"] .list>.narr{padding:8px 14px 8px var(--cx);font-size:var(--fs-s);color:#3e4a50;text-wrap:balance}
:root[data-skin="ward"] .list>.narr::before{content:"旁注";position:absolute;left:0;top:10px;width:var(--tcol);text-align:center;
  font:500 10.5px/20px var(--font-sys);letter-spacing:.1em;color:#55636a}
/* 草稿：对方写了又划掉（在记录栏内居中） */
:root[data-skin="ward"] .list>.hes{align-self:stretch;max-width:none;padding:4px 14px 4px var(--cx);text-align:center}
:root[data-skin="ward"] .hes button{padding:0;font-family:var(--font-sys);font-size:11.5px;letter-spacing:.14em;color:#55636a}
:root[data-skin="ward"] .hes button:hover{background:none}
:root[data-skin="ward"] .hes button i b{border-radius:0;width:3px;height:3px}
:root[data-skin="ward"] .hes .raw{padding:0 0 6px;color:#4b585e;text-decoration-color:#4b585e}

/* 场景播报：表里的一段监看备注，标签落在左列 */
:root[data-skin="ward"] .list>.cast{padding:10px 14px 12px var(--cx);border-bottom:0}
:root[data-skin="ward"] .cast b{position:absolute;left:0;top:12px;width:var(--tcol);margin:0;text-align:center;
  font:500 10.5px/20px var(--font-sys);letter-spacing:.1em;color:#55636a}
:root[data-skin="ward"] .cast p{font-size:var(--fs);color:#101416;text-wrap:pretty}

/* ---------- 选项：处置栏，勾选行。未选空方块；悬停冰青；选中墨黑实底、冰青勾；落选划去 ---------- */
:root[data-skin="ward"] .choices{display:flex;flex-direction:column;align-items:stretch;flex-wrap:nowrap;gap:var(--opt-gap)}
:root[data-skin="ward"] .list>.choices{padding:6px 14px 6px var(--cx)}
:root[data-skin="ward"] .list>.choices::before{content:"处置";position:absolute;left:0;top:16px;width:var(--tcol);text-align:center;
  font:500 10.5px/20px var(--font-sys);letter-spacing:.1em;color:#55636a}
:root[data-skin="ward"] .list>.choices.live::before{content:"待勾选";color:var(--ice-ink);font-weight:700}
:root[data-skin="ward"] .opt{position:relative;width:100%;text-align:center;font-family:var(--font);font-size:14.5px;border:0;
  background:#d5dcde;color:#101416}
:root[data-skin="ward"] .opt::before{content:"";position:absolute;left:12px;top:50%;width:12px;height:12px;margin-top:-6px;
  box-shadow:inset 0 0 0 1.5px #3e4a50;transition:box-shadow .15s,background .15s}
:root[data-skin="ward"] .choices.live .opt:hover{background:var(--btn-hover)}
:root[data-skin="ward"] .choices.live .opt:hover::before{box-shadow:inset 0 0 0 1.5px var(--ice-line)}
:root[data-skin="ward"] .opt.on{background:var(--btn-on);color:var(--btn-on-ink)}
:root[data-skin="ward"] .opt.on::before{box-shadow:inset 0 0 0 1.5px var(--ice);
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M2.6 6.2L5 8.6L9.6 3.4' fill='none' stroke='%233fe0f2' stroke-width='1.8' stroke-linecap='square'/%3E%3C/svg%3E") center/12px 12px no-repeat}
:root[data-skin="ward"] .choices.done .opt:not(.on){background:none;color:var(--btn-off-ink);text-decoration:line-through;text-decoration-color:#8b979c}
:root[data-skin="ward"] .choices.done .opt:not(.on)::before{box-shadow:inset 0 0 0 1px #8b979c}

/* ---------- 底栏：表单填写栏，冰青「记录」记号 + 底线；发送是骨白方块 ---------- */
:root[data-skin="ward"] .foot{background:#080b0d;border-top:1px solid #1c262b}
:root[data-skin="ward"] .input{gap:10px}
:root[data-skin="ward"] .input div{border-radius:0;height:42px;padding:0 12px;background:#0f1518;color:#8597a0;box-shadow:inset 0 -2px 0 #b9c6ca}
:root[data-skin="ward"] .input div::before{content:"记录";flex:none;margin-right:12px;padding-right:12px;
  font:500 10.5px/1 var(--font-sys);letter-spacing:.24em;color:var(--ice);border-right:1px solid #2f3d44}
:root[data-skin="ward"] .input div.has{color:var(--ink)}
:root[data-skin="ward"] .send{border-radius:0;width:42px;height:42px;background:var(--sheet);color:#101416}
:root[data-skin="ward"] .send:hover{background:var(--ice)}
:root[data-skin="ward"] .gear{border-radius:0;background:#14191c;color:#e4e9e9}
:root[data-skin="ward"] .gear:hover,:root[data-skin="ward"] .gear[aria-expanded="true"]{background:#14191c;color:var(--ice)}
:root[data-skin="ward"] .menu{border-radius:0;background:#0d1316;border-color:#34434b}
:root[data-skin="ward"] .menu p{color:#93a5ac}
:root[data-skin="ward"] .seg{border-radius:0;gap:3px;background:#151d21}
:root[data-skin="ward"] .seg button{border-radius:0;color:#93a5ac}
:root[data-skin="ward"] .seg button[aria-pressed="true"]{background:var(--sheet);color:#101416}

/* 草稿：三点记号收进时刻列，写「草稿」 */
:root[data-skin="ward"] .hes button i{display:none}
:root[data-skin="ward"] .list>.hes::before{content:"草稿";position:absolute;left:0;top:8px;width:var(--tcol);text-align:center;
  font:500 10.5px/20px var(--font-sys);letter-spacing:.1em;color:#55636a}
/* 折叠键：纯病历符号「＋ / －」（展开转冰青）；浅灰底小方签，不描边 */
:root[data-skin="ward"] .noise>button svg{display:none}
:root[data-skin="ward"] .noise>button::after,:root[data-skin="ward"] .hes button::after{content:"＋";display:inline-grid;place-items:center;min-width:18px;height:18px;margin-left:6px;padding:0 4px;
  background:#d2dadc;color:#3e4a50;font:600 11px/1 var(--font-sys);letter-spacing:0;transition:background .15s,color .15s}
:root[data-skin="ward"] .noise.open>button::after,:root[data-skin="ward"] .hes.open button::after{content:"－";color:var(--ice-ink)}
:root[data-skin="ward"] .noise>button:hover::after,:root[data-skin="ward"] .hes button:hover::after{background:var(--btn-hover);color:var(--ice-ink)}

@media (prefers-reduced-motion:reduce){
  :root[data-skin="ward"] .dots::before,:root[data-skin="ward"] .dots i,:root[data-skin="ward"] .list>.card.pop{animation:none!important}
  :root[data-skin="ward"] .dots::before{background-position:0 0}
}
`;

/* 无影灯：值班观察记录单的专属文案 */
export const text = {
  scene: '监看',
  busy: (t) => { const s = String(t || '').trim(); return s ? `呼叫无应答 · ${s}` : '暂时离线 · 呼叫无应答'; },
  time: (t) => (/小时后/.test(t) ? t.replace('后', '') + '无记录' : t),
  noise1: '监护干扰',
  noise2: '监护仪信号中断',
  draft: '未录入的草稿',
  recall: '该条记录已被划去'
};
