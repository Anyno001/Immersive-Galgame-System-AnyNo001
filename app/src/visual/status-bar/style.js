// 数值状态栏样式：颜色全部由酒馆 SmartTheme 变量经 color-mix 推导，选择器统一以 .igs-sb 起头，不污染酒馆样式。
export const STATUS_BAR_STYLE_ID = 'igs-status-bar-style';
export const STATUS_BAR_CSS = String.raw`.igs-sb {
  container: sb / inline-size;
  /* —— 底与三级文字 —— */
  --sb-bg: var(--SmartThemeBotMesBlurTintColor);
  --sb-fg: var(--SmartThemeBodyColor);
  --sb-fg-2: color-mix(in srgb, var(--sb-fg) 84%, var(--sb-bg));
  --sb-fg-3: color-mix(in srgb, var(--sb-fg) 72%, var(--sb-bg));

  /* —— 主色（引用色）及其派生 —— */
  --sb-accent: var(--SmartThemeQuoteColor);
  --sb-pos: color-mix(in srgb, var(--sb-accent) 64%, var(--sb-fg));      /* 已开的花/瓣/珠 */
  --sb-new: var(--sb-accent);                                             /* 本楼新增的那一个：更纯更亮 */
  --sb-glint: color-mix(in srgb, var(--sb-accent) 55%, var(--sb-fg));     /* 新增处的一道小光 */
  --sb-up: color-mix(in srgb, var(--sb-accent) 60%, var(--sb-fg));        /* +2 这类数字 */
  /* 注意：主色只用在小面积的花、瓣、珠和数字上，绝不与底色混成面（深色下会混出棕色） */

  /* —— 负向：不另起色相，用「褪色的墨」表现凋零；新增的那一个用全墨 —— */
  --sb-neg: color-mix(in srgb, var(--sb-fg) 76%, var(--sb-bg));          /* 也用作负好感数字的字色，需 ≥4.5 */
  --sb-neg-new: var(--sb-fg);
  --sb-neg-glint: var(--sb-fg-2);
  --sb-down: var(--sb-fg-2);                                              /* −3 这类数字 */

  /* —— 中性图形 —— */
  --sb-ink: color-mix(in srgb, var(--sb-fg) 70%, var(--sb-bg));          /* 次级维度：叶、珠 */
  --sb-line: color-mix(in srgb, var(--sb-fg) 32%, var(--sb-bg));         /* 枝干、丝线 */
  --sb-empty: color-mix(in srgb, var(--sb-fg) 20%, var(--sb-bg));        /* 未开的空位 */
  --sb-tint: color-mix(in srgb, var(--sb-fg) 7%, var(--sb-bg));          /* 透明立绘的衬底 */

  /* —— 无头像占位：中性淡底 + 主色楷体首字（不用主色混底，避免深色下发棕） —— */
  --sb-ph-bg: color-mix(in srgb, var(--sb-fg) 11%, var(--sb-bg));
  --sb-ph-fg: var(--sb-pos);

  /* —— 字：只有三级 —— */
  --sb-fs-1: 14px;     /* 角色名 */
  --sb-fs-2: 12px;     /* 阶段、维度名、主角数值、主数字 */
  --sb-fs-3: 10.5px;   /* +2/−3 与次级数字（只用数字） */
  --sb-ff-num: Georgia, "Times New Roman", serif;
  --sb-ff-glyph: KaiTi, STKaiti, "Kaiti SC", serif;

  --sb-dur: 560ms;
  --sb-ease: cubic-bezier(.2, .7, .2, 1);

  color: var(--sb-fg);
  font-size: var(--sb-fs-2);
  line-height: 1.5;
  letter-spacing: 0;
}

@media (prefers-reduced-motion: reduce) {
  .igs-sb { --sb-dur: 0ms; }
}

/* —— 三套共用的文字件 —— */
.igs-sb .sb-name { font-size: var(--sb-fs-1); font-weight: 500; color: var(--sb-fg); line-height: 1.3; }
.igs-sb .sb-stage { font-size: var(--sb-fs-2); color: var(--sb-fg-2); line-height: 1.4; }
.igs-sb .sb-label { font-size: var(--sb-fs-2); color: var(--sb-fg-3); }
.igs-sb .sb-num {
  font-family: var(--sb-ff-num); font-size: var(--sb-fs-2); color: var(--sb-fg-2);
  font-variant-numeric: oldstyle-nums proportional-nums;
}
.igs-sb .sb-num.is-neg { color: var(--sb-neg); }
.igs-sb .sb-delta {
  font-family: var(--sb-ff-num); font-size: var(--sb-fs-3); font-style: italic;
  margin-left: 2px; vertical-align: 0.35em; line-height: 0;
}
.igs-sb .sb-delta.is-up { color: var(--sb-up); }
.igs-sb .sb-delta.is-down { color: var(--sb-down); }

/* —— 头像：取景对准脸部，透明立绘下垫淡底 —— */
.igs-sb .sb-ava {
  flex: none; display: grid; place-items: center; overflow: hidden;
  background-color: var(--sb-tint); background-repeat: no-repeat;
}
.igs-sb .sb-ava.is-ph { background: var(--sb-ph-bg); }
.igs-sb .sb-ava .sb-glyph {
  font-family: var(--sb-ff-glyph); color: var(--sb-ph-fg); line-height: 1;
  font-size: calc(var(--ava) * .5); transform: translateY(.04em);
}

/* —— 一道柔光：新增的那一个右上角的四芒小光 —— */
.igs-sb .sb-glint { fill: var(--sb-glint); }
.igs-sb .is-neg .sb-glint { fill: var(--sb-neg-glint); }
.igs-sb .sb-glow { transform-box: fill-box; transform-origin: center; animation: sb-glow calc(var(--sb-dur) * 2.4) var(--sb-ease) both; animation-delay: calc(var(--sb-dur) * .6); }
@keyframes sb-glow { 0% { transform: scale(0) rotate(-60deg); opacity: 0; } 60% { transform: scale(1.25) rotate(8deg); opacity: 1; } 100% { transform: none; } }
.igs-sb .sb-bloom { transform-box: fill-box; transform-origin: center; animation: sb-bloom var(--sb-dur) var(--sb-ease) both; }
@keyframes sb-bloom { from { transform: scale(.3) rotate(-40deg); opacity: 0; } to { transform: none; opacity: 1; } }


/* 概念 D · 第三版：整齐的「头像 · 名字 · 花枝 · 数字」 + 三格小图标 */
.igs-sb {
  --sb-d-gut: 10px;
  --sb-d-ava: 40px;
  --sb-d-sep: color-mix(in srgb, var(--sb-fg) 24%, var(--sb-bg));
  --sb-d-bud: color-mix(in srgb, var(--sb-fg) 30%, var(--sb-bg));
  margin-top: 22px;              /* 与正文之间约一行正文高 */
  padding: 18px 16px 12px;
  position: relative;
}
.igs-sb::before {                /* 极淡的间隔：居中三粒小点，不是线 */
  content: ""; position: absolute; left: 50%; top: 0; width: 3px; height: 3px; border-radius: 50%;
  background: var(--sb-d-sep); box-shadow: -10px 0 0 var(--sb-d-sep), 10px 0 0 var(--sb-d-sep); transform: translateX(-50%);
}
.igs-sb[data-wide="true"] { --sb-d-gut: 14px; }
.igs-sb svg { display: block; overflow: visible; }
.igs-sb .sb-label, .igs-sb .sb-stage, .igs-sb .sb-name { white-space: nowrap; }
.igs-sb .sb-ava { border-radius: 50%; }
.igs-sb:not(.is-anim) .sb-bloom, .igs-sb:not(.is-anim) .sb-glow { animation: none; }

/* —— 图形配色 —— */
.igs-sb .sb-stem { fill: none; stroke: var(--sb-line); stroke-width: 1.1; stroke-linecap: round; }
.igs-sb .sb-leaf { fill: var(--sb-line); }
.igs-sb .sb-flower ellipse { fill: var(--sb-pos); }
.igs-sb .sb-flower.is-new ellipse { fill: var(--sb-new); }
.igs-sb .sb-core { fill: var(--sb-bg); }
.igs-sb .sb-bud { fill: var(--sb-d-bud); }
/* 负好感：同一朵花反色——花瓣用正文色，花心用底色；新开的那朵靠放大与小光标出 */
.igs-sb .is-neg .sb-flower ellipse, .igs-sb .is-neg .sb-flower.is-new ellipse { fill: var(--sb-fg); }
.igs-sb .sb-i-off { fill: var(--sb-empty); }
.igs-sb .sb-i-on { fill: var(--sb-pos); }
.igs-sb .sb-i-on.is-new { fill: var(--sb-new); }
.igs-sb .is-neg .sb-i-on { fill: var(--sb-neg); }
.igs-sb .is-neg .sb-i-on.is-new { fill: var(--sb-neg-new); }
.igs-sb .sb-coin .sb-i-on, .igs-sb .sb-hero .sb-i-on { fill: var(--sb-pos); }

/* —— 收起：头像右下角别一朵花，数字紧贴头像右侧 —— */
.sb-strip { display: flex; align-items: center; gap: 22px; min-height: 48px; }
.sb-chip { display: inline-flex; align-items: center; gap: 12px; }
.sb-med { position: relative; width: 42px; height: 42px; flex: none; }
.sb-pin { position: absolute; right: -7px; bottom: -6px; }
.sb-chip-num { white-space: nowrap; }
.sb-strip .sb-toggle { margin-left: auto; }
@container sb (max-width: 420px) {
  .sb-strip { gap: 12px; }
  .sb-chip { gap: 10px; }
}

/* —— 展开：每位角色一块极淡的实色浅底（圆角，不是线框），主角区再深/浅一档 —— */
.igs-sb {
  --sb-d-plate: color-mix(in srgb, var(--sb-fg) 4%, var(--sb-bg));       /* 角色区底 */
  --sb-d-plate-me: color-mix(in srgb, var(--sb-fg) 8%, var(--sb-bg));    /* 主角区底，比角色区明度差大一档 */
}
.sb-list { display: grid; gap: 12px; }
.sb-char {
  display: grid; align-items: center; column-gap: var(--sb-d-gut); row-gap: 14px;
  grid-template-columns: var(--sb-d-ava) 4.8em auto 1fr;
  background: var(--sb-d-plate); border-radius: 14px; padding: 14px 12px 14px;
}
.sb-head { display: flex; flex-direction: column; line-height: 1.3; }
.sb-val { justify-self: end; white-space: nowrap; }
.sb-char > .sb-cells { grid-column: 1 / -1; }
.igs-sb[data-wide="true"] .sb-list, .igs-sb[data-wide="true"] .sb-hero { max-width: 440px; margin-inline: auto; }
.igs-sb[data-wide="true"] .sb-char { padding-inline: 16px; }
.igs-sb[data-wide="true"] .sb-char { grid-template-columns: var(--sb-d-ava) 5.6em auto 1fr; }

/* 三格：整行三等分，每格内「名 + 数」与图标排共用一条中轴居中；角色三格与主角三格同一栅格、同一宽度 */
.sb-cells { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 0; justify-items: center; }
.sb-cell { display: flex; flex-direction: column; align-items: center; gap: 5px; min-width: 0; }
.sb-cell-top { display: flex; align-items: baseline; justify-content: center; gap: 6px; white-space: nowrap; }
/* 主角区：最下方，单独一块，与角色区之间的间距拉大；内边距与角色区一致，保证三列中轴对齐 */
.sb-hero { box-sizing: border-box; margin-top: 24px; background: var(--sb-d-plate-me); border-radius: 14px; padding: 14px 12px; }
.igs-sb[data-wide="true"] .sb-hero { padding-inline: 16px; }
.sb-money { display: inline-flex; align-items: center; justify-content: center; gap: 5px; height: 13px; white-space: nowrap; }
.igs-sb .sb-num.is-warn { color: var(--sb-up); }

/* —— 开关：花苞合拢 ⇄ 绽开成小花，旁边一个淡字 —— */
.sb-foot { display: flex; justify-content: center; margin-top: 18px; }
.sb-toggle {
  all: unset; cursor: pointer; display: inline-grid; place-items: center;
  width: 30px; height: 30px; border-radius: 50%;
}
.sb-toggle:hover, .sb-toggle:focus-visible { background: var(--sb-tint); }
.sb-toggle svg * { transition: transform var(--sb-dur) var(--sb-ease); transform-box: view-box; }
.sb-toggle .sb-tg-stem { fill: none; stroke: var(--sb-line); stroke-width: 1.1; stroke-linecap: round; }
.sb-toggle .sb-tg-leaf { fill: var(--sb-line); }
.sb-toggle .sb-tg-p { fill: var(--sb-pos); transform-origin: 10px 8.8px; transform: rotate(var(--c)) scale(.86, .96); }
.sb-toggle .sb-tg-core { fill: var(--sb-bg); transform-origin: 10px 8.8px; transform: scale(0); }
.sb-toggle[aria-expanded="true"] .sb-tg-p { transform: rotate(var(--o)) scale(.82); }
.sb-toggle[aria-expanded="true"] .sb-tg-core { transform: scale(1); }
`;
