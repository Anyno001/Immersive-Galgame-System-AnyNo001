/* 概念 D · 素笺装帧版图形件：微弧好感花枝、五枚小图标、铜钱与书页装帧小饰纹。全部纯实色，无渐变、无硬框。 */
(function () {
  const S = window.IGSShell;
  const ART = window.IGSArtD;
  const f2 = (n) => +n.toFixed(2);
  let uid = 0;

  /* 优雅微弧好感花枝：轻 S 形细藤 + 首尾对称双叶与微点，五个花位等距，花开在枝上 */
  function flatSprig(w, v, fresh, neg) {
    const h = 24, y = 12, x0 = 18, x1 = w - 18, gap = (x1 - x0) / 4, a = Math.abs(v);
    const wave = (t) => y + Math.sin(t * Math.PI * 2) * 1.7;
    const mid1x = f2(w * .33), mid2x = f2(w * .67);
    let s = `<svg class="d-fsprig ${neg ? 'is-neg' : ''}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">` +
      `<path class="d-stem" d="M5 ${y} C${mid1x} ${f2(y - 3.6)} ${mid2x} ${f2(y + 3.6)} ${w - 5} ${y}"/>` +
      `<ellipse class="d-leaf" cx="7.4" cy="${f2(y - 2.6)}" rx="1.25" ry="3.1" transform="rotate(-52 7.4 ${f2(y - 2.6)})"/>` +
      `<ellipse class="d-leaf" cx="9.2" cy="${f2(y + 2.5)}" rx="1.05" ry="2.4" transform="rotate(48 9.2 ${f2(y + 2.5)})"/>` +
      `<circle class="d-orn-dot" cx="2.6" cy="${y}" r="1"/>` +
      `<ellipse class="d-leaf" cx="${f2(w - 7.4)}" cy="${f2(y - 2.6)}" rx="1.25" ry="3.1" transform="rotate(52 ${f2(w - 7.4)} ${f2(y - 2.6)})"/>` +
      `<ellipse class="d-leaf" cx="${f2(w - 9.2)}" cy="${f2(y + 2.5)}" rx="1.05" ry="2.4" transform="rotate(-48 ${f2(w - 9.2)} ${f2(y + 2.5)})"/>` +
      `<circle class="d-orn-dot" cx="${f2(w - 2.6)}" cy="${y}" r="1"/>`;
    let glow = '', body = '';
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5) / 5;
      const x = f2(x0 + i * gap), fy = f2(wave(t));
      const val = Math.max(0, Math.min(20, a - i * 20));
      const level = val >= 20 ? 1 : val >= 10 ? .5 : 0;
      const isNew = level === 1 && fresh.includes(i + 1);
      const r = isNew ? 7.1 : level ? 6.1 : 4.8;
      if (isNew) glow += S.halo(x, fy, r);
      body += ART.flower(x, level ? fy : f2(fy + .5), level, isNew ? 'is-new' : '', r);
    }
    return s + glow + body + '</svg>';
  }

  /* 小图标：12×12 视框，实色剪影不描边。
     信任＝钥匙；了解＝露珠；芥蒂＝弯刺；体力＝小闪电；压力＝棱角重石（与露珠拉开形态）；金钱＝铜钱。 */
  const SHAPE = {
    信任: 'M5.4 .3 A3.3 3.3 0 1 1 5.39 .3Z M5.4 2.45 A1.15 1.15 0 1 0 5.41 2.45Z' +
      'M4.35 6.7 H6.45 V10.8 Q6.45 11.7 5.6 11.7 H5.2 Q4.35 11.7 4.35 10.8Z M6.45 8.1 H9 Q9.5 8.1 9.5 8.6 V9.2 Q9.5 9.7 9 9.7 H6.45Z M6.45 10.2 H8.3 Q8.8 10.2 8.8 10.7 V10.9 Q8.8 11.4 8.3 11.4 H6.45Z',
    了解: 'M6 .8 C8 3.9 9.8 5.9 9.8 7.9 C9.8 10 8.1 11.4 6 11.4 C3.9 11.4 2.2 10 2.2 7.9 C2.2 5.9 4 3.9 6 .8Z',
    芥蒂: 'M2 11.2 C3 7.6 5.2 3.8 9.6 .9 C7.8 4.6 7.6 8.2 9 11.2Z',
    体力: 'M7.3 .5 L2.3 6.7 Q1.9 7.4 2.7 7.4 H5.3 L4.3 11 Q4.2 11.8 4.8 11.3 L9.7 5.2 Q10.1 4.6 9.3 4.6 H6.7 L7.9 1.1 Q8 .2 7.3 .5Z',
    压力: 'M1.2 10.2 L2.4 5.4 L5.5 2.4 L8.8 3.6 L10.8 7.4 L10.2 10.4 Q6 11.1 1.2 10.2Z',
  };

  /* 一排五枚：每 20 一枚，满 10 半枚（从左裁一半）。本楼新增的那一枚用纯主色并带小光 */
  function row(k, v, fresh, bad) {
    let s = `<svg class="d-row ${bad ? 'is-neg' : ''}" width="82" height="15.1" viewBox="0 0 70.4 13" aria-hidden="true">`, glow = '';
    for (let i = 0; i < 5; i++) {
      const x = i * 14.6, part = Math.max(0, Math.min(20, v - i * 20));
      const isNew = part >= 10 && fresh.includes(i + 1), id = `dr${++uid}`;
      s += `<path class="d-i-off" d="${SHAPE[k]}" transform="translate(${x} .5)"/>`;
      if (part >= 10) {
        const clip = part >= 20 ? '' : ` clip-path="url(#${id})"`;
        if (part < 20) s += `<clipPath id="${id}"><rect x="0" y="0" width="6" height="12"/></clipPath>`;
        s += `<g transform="translate(${x} .5)"><path class="d-i-on ${isNew ? 'is-new' : ''}" d="${SHAPE[k]}"${clip}/></g>`;
      }
      if (isNew) glow += S.halo(f2(x + 7.4), 4.4, 2.6);
    }
    return s + glow + '</svg>';
  }

  /* 铜钱：外圆内方，用 evenodd 镂空，不描边 */
  const coin = () => '<svg class="d-coin" width="12.5" height="12.5" viewBox="0 0 12 12" aria-hidden="true">' +
    '<path class="d-i-on" fill-rule="evenodd" d="M6 .8 A5.2 5.2 0 1 1 5.99 .8Z M4.4 4.4 H7.6 V7.6 H4.4Z"/></svg>';

  /* 顶部双弧小花藤饰眉 */
  const topOrn = () =>
    '<div class="d-top-orn" aria-hidden="true"><svg width="212" height="18" viewBox="0 0 212 18">' +
    '<path class="orn-stroke" d="M16 11 Q56 4 92 9"/>' +
    '<path class="orn-stroke" d="M196 11 Q156 4 120 9"/>' +
    '<path class="orn-soft" d="M38 11.8 Q64 15 88 10.6"/>' +
    '<path class="orn-soft" d="M174 11.8 Q148 15 124 10.6"/>' +
    '<circle class="orn-line" cx="10.5" cy="11.4" r="1.15"/><circle class="orn-line" cx="201.5" cy="11.4" r="1.15"/>' +
    '<circle class="orn-line" cx="96" cy="9" r="1.1"/><circle class="orn-line" cx="116" cy="9" r="1.1"/>' +
    '<g transform="translate(106 9)">' +
    '<ellipse class="orn-accent" cx="0" cy="-2.7" rx="1.45" ry="2.1"/>' +
    '<ellipse class="orn-accent" cx="0" cy="-2.7" rx="1.45" ry="2.1" transform="rotate(72)"/>' +
    '<ellipse class="orn-accent" cx="0" cy="-2.7" rx="1.45" ry="2.1" transform="rotate(144)"/>' +
    '<ellipse class="orn-accent" cx="0" cy="-2.7" rx="1.45" ry="2.1" transform="rotate(216)"/>' +
    '<ellipse class="orn-accent" cx="0" cy="-2.7" rx="1.45" ry="2.1" transform="rotate(288)"/>' +
    '<circle class="d-core" cx="0" cy="0" r="1.25"/></g></svg></div>';

  /* 头像玉玦细环：收起态右下留口给花 + 四芒小星；展开态双环 + 顶珠 */
  function avaRing(size, hasPin) {
    const s = size + 12, c = s / 2, r = size / 2 + 2.8, r2 = r + 2.1;
    const pt = (deg, rad = r) => [f2(c + rad * Math.cos(deg * Math.PI / 180)), f2(c + rad * Math.sin(deg * Math.PI / 180))];
    if (hasPin) {
      const [x1, y1] = pt(96), [x2, y2] = pt(354);
      const [sx, sy] = pt(225, r + 1.6);
      return `<svg class="d-ava-ring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true">` +
        `<path class="ring-stroke" d="M${x1} ${y1} A${r} ${r} 0 1 1 ${x2} ${y2}"/>` +
        `<path class="ring-accent" d="M${sx} ${f2(sy - 2.3)} Q${f2(sx + .5)} ${f2(sy - .5)} ${f2(sx + 2.3)} ${sy} Q${f2(sx + .5)} ${f2(sy + .5)} ${sx} ${f2(sy + 2.3)} Q${f2(sx - .5)} ${f2(sy + .5)} ${f2(sx - 2.3)} ${sy} Q${f2(sx - .5)} ${f2(sy - .5)} ${sx} ${f2(sy - 2.3)}Z"/></svg>`;
    }
    const [a1, b1] = pt(-65, r2), [a2, b2] = pt(65, r2);
    const [c1, d1] = pt(115, r2), [c2, d2] = pt(245, r2);
    return `<svg class="d-ava-ring" width="${s + 4}" height="${s + 4}" viewBox="-2 -2 ${s + 4} ${s + 4}" aria-hidden="true">` +
      `<circle class="ring-soft" cx="${c}" cy="${c}" r="${r}"/>` +
      `<path class="ring-stroke" d="M${a1} ${b1} A${r2} ${r2} 0 0 1 ${a2} ${b2}"/>` +
      `<path class="ring-stroke" d="M${c1} ${d1} A${r2} ${r2} 0 0 1 ${c2} ${d2}"/>` +
      `<circle class="ring-accent" cx="${c}" cy="${f2(c - r2)}" r="1.25"/>` +
      `<circle class="ring-leaf" cx="${c}" cy="${f2(c + r2)}" r="1.05"/></svg>`;
  }

  /* 整页四角回纹花角（仅点缀最外围四角，四边完全通透） */
  const folioCorners = () => {
    const one = (cls) => `<svg class="d-corner ${cls}" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">` +
      `<path d="M1.5 16.5 V5 Q1.5 1.5 5 1.5 H16.5"/>` +
      `<path class="c-soft" d="M4.5 11.5 V6.2 Q4.5 4.5 6.2 4.5 H11.5"/>` +
      `<circle class="c-accent" cx="5.2" cy="5.2" r="1.05"/>` +
      `<circle cx="18.2" cy="1.5" r=".85"/><circle cx="1.5" cy="18.2" r=".85"/></svg>`;
    return `<div class="d-corners">${one('tl')}${one('tr')}${one('bl')}${one('br')}</div>`;
  };

  /* 角色间细枝菱花分隔线 */
  const folioRule = () =>
    '<div class="d-folio-rule" aria-hidden="true"><svg width="260" height="10" viewBox="0 0 260 10">' +
    '<path class="orn-line" d="M6 5 Q66 4.4 118 4.5 L118 5.5 Q66 5.6 6 5Z"/>' +
    '<path class="orn-line" d="M254 5 Q194 4.4 142 4.5 L142 5.5 Q194 5.6 254 5Z"/>' +
    '<ellipse class="orn-mid" cx="123" cy="3.6" rx="1" ry="2.6" transform="rotate(-68 123 3.6)"/>' +
    '<ellipse class="orn-mid" cx="137" cy="3.6" rx="1" ry="2.6" transform="rotate(68 137 3.6)"/>' +
    '<path class="orn-accent" d="M130 2.1 L132.7 5 L130 7.9 L127.3 5Z"/></svg></div>';

  /* 纯实色尖尾微竖线（按列数自动分配：3 列两条、2 列一条、1 列不画） */
  function vNeedles(cols) {
    if (cols <= 1) return '';
    const one = (cls) => `<svg class="d-vneedle ${cls}" width="2" height="18" viewBox="0 0 2 18" aria-hidden="true"><path d="M1 0 Q1.6 9 1 18 Q.4 9 1 0Z"/></svg>`;
    return cols === 2 ? one('vmid') : one('v1') + one('v2');
  }

  /* 主角区顶部的居中微饰（替代两侧括弧，彻底避免窄屏与内容或四角花纹相撞） */
  const heroCrest = () =>
    '<svg class="d-hero-crest" width="76" height="8" viewBox="0 0 76 8" aria-hidden="true">' +
    '<path class="orn-line" d="M2 4 Q16 3.5 29 3.6 L29 4.4 Q16 4.5 2 4Z"/>' +
    '<path class="orn-line" d="M74 4 Q60 3.5 47 3.6 L47 4.4 Q60 4.5 74 4Z"/>' +
    '<ellipse class="orn-mid" cx="32.6" cy="2.9" rx=".95" ry="2.2" transform="rotate(-66 32.6 2.9)"/>' +
    '<ellipse class="orn-mid" cx="43.4" cy="2.9" rx=".95" ry="2.2" transform="rotate(66 43.4 2.9)"/>' +
    '<circle class="orn-accent" cx="38" cy="4" r="1.35"/></svg>';

  /* 收起态角色间微菱点 */
  const stripSep = () => '<svg class="d-strip-sep" width="6" height="8" viewBox="0 0 6 8" aria-hidden="true">' +
    '<path fill="var(--sb-orn)" d="M3 .8 L5.2 4 L3 7.2 L.8 4Z"/></svg>';

  /* 展开态底部开关两侧对称弧翼 */
  const footWing = (flip) =>
    `<svg class="d-foot-wing" width="68" height="12" viewBox="0 0 68 12" style="${flip ? 'transform:scaleX(-1)' : ''}" aria-hidden="true">` +
    `<path class="orn-stroke" d="M4 5 Q32 10 64 6"/>` +
    `<ellipse class="orn-line" cx="52" cy="4.2" rx="1.1" ry="2.6" transform="rotate(-64 52 4.2)"/>` +
    `<circle class="orn-line" cx="2.2" cy="4.8" r=".95"/></svg>`;

  window.IGSIconD = { flatSprig, row, coin, topOrn, avaRing, folioCorners, folioRule, vNeedles, heroCrest, stripSep, footWing };
})();
