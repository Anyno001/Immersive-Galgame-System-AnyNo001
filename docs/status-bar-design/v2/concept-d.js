/* 概念 D · 素笺装帧版（B1）：无卡素笺整页版面。
   收起态：双弧小花藤饰眉下，头像戴玉玦断口细环、右下角护边比例小花、小菱点间隔、花苞收拢居中。
   展开态：整页四角回纹花角，每位角色一行「双环头像 · 名字阶段 · 微弧花枝 · 数字」+ 三格次级维度，角色间细枝菱花分隔；
   主角区落在底部极淡微角素带，按实际启用项自适应 1~3 列，左右叶弧括弧收束；底部弧翼花饰开关。 */
(function () {
  const S = window.IGSShell;
  const ART = window.IGSArtD;
  const IC = window.IGSIconD;

  /* 收起态单角色：玉玦断口环 + 头像 + 护边比例小花 + 数字 */
  function chip(c, D) {
    const v = c.dims.好感, d = D.delta(c, '好感');
    return `<span class="d-chip" role="img" aria-label="${c.name} 好感 ${S.minus(v)}">` +
      `<span class="d-med">${IC.avaRing(42, true)}${S.ava(c.name, 42, 'd-ava')}${ART.meterPin(v, Boolean(d))}</span>` +
      `<span class="d-chip-num">${S.num(v)}</span></span>`;
  }

  /* 一格：上面名与数，下面图标排或金钱 */
  function cell(label, numHtml, iconsHtml) {
    return `<span class="d-cell"><span class="d-cell-top"><span class="sb-label">${label}</span>${numHtml}</span>${iconsHtml}</span>`;
  }

  function charBlock(c, D, opt) {
    const v = c.dims.好感, neg = v < 0, wide = opt.w >= 560;
    const cells = D.secondary.map((k) => {
      const bad = k === '芥蒂';
      return cell(k, `<span class="d-cell-num">${S.num(c.dims[k])}${S.delta(D.delta(c, k), bad)}</span>`,
        IC.row(k, c.dims[k], D.newUnits(c, k, 20), bad));
    }).join('');
    return `<div class="d-char ${neg ? 'is-neg' : ''}">` +
      `<span class="d-med d-med-sm">${IC.avaRing(40, false)}${S.ava(c.name, 40, 'd-ava')}</span>` +
      `<div class="d-head"><span class="sb-name">${c.name}</span><span class="sb-stage">${c.stage}</span></div>` +
      `<span class="d-sprig-slot">${IC.flatSprig(wide ? 186 : 136, v, D.newUnits(c, '好感', 20), neg)}</span>` +
      `<span class="d-val">${S.num(v)}${S.delta(D.delta(c, '好感'))}</span>` +
      `<div class="d-cells">${IC.vNeedles(D.secondary.length)}${cells}</div></div>`;
  }

  function heroCell(h) {
    if (h.value == null) {
      const unit = h.unit ? `<span class="sb-label">${h.unit}</span>` : '';
      return cell(h.label, '', `<span class="d-money">${IC.coin()}<span class="sb-num">${h.text}</span>${unit}</span>`);
    }
    const isWarn = S.heroWarn(h);
    const bad = h.label === '压力' || Boolean(h.warn);
    return cell(h.label, `<span class="d-cell-num">${S.num(h.value, isWarn ? 'is-warn' : '')}</span>`, IC.row(h.label, h.value, [], bad));
  }

  function hero(D) {
    const list = (D.hero || []).filter(Boolean);
    if (!list.length) return '';
    return `<div class="d-cells d-hero" data-cols="${list.length}">` +
      IC.heroCrest() + IC.vNeedles(list.length) + list.map(heroCell).join('') + '</div>';
  }

  /* 开关：收起时合拢花苞，展开时绽开小花 */
  function toggle(open) {
    let s = `<button type="button" class="d-toggle" data-sb-toggle aria-expanded="${open}" aria-label="${open ? '收起' : '展开'}">` +
      '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path class="d-tg-stem" d="M10 19 C10 15 9 13 10 10"/>' +
      '<ellipse class="d-tg-leaf" cx="12.6" cy="15.4" rx="1.5" ry="3" transform="rotate(52 12.6 15.4)"/>';
    for (let i = 0; i < 5; i++) s += `<ellipse class="d-tg-p" style="--o:${i * 72}deg;--c:${(i - 2) * 11}deg" cx="10" cy="5.6" rx="2.3" ry="3.4"/>`;
    return s + '<circle class="d-tg-core" cx="10" cy="8.8" r="1.4"/></svg></button>';
  }

  window.IGSConcept = {
    render(root, D, opt) {
      root.classList.add('d-root');
      root.dataset.wide = opt.w >= 560;
      if (opt.expanded) {
        const chars = D.chars.map((c) => charBlock(c, D, opt)).join(IC.folioRule());
        root.innerHTML = IC.topOrn() +
          `<div class="d-folio">${IC.folioCorners()}<div class="d-list">${chars}</div>${hero(D)}</div>` +
          `<div class="d-foot">${IC.footWing(false)}${toggle(true)}${IC.footWing(true)}</div>`;
      } else {
        const chips = D.chars.map((c) => chip(c, D)).join(IC.stripSep());
        root.innerHTML = IC.topOrn() +
          `<div class="d-strip"><div class="d-strip-chars">${chips}</div><span class="d-strip-end">${IC.stripSep()}${toggle(false)}</span></div>`;
      }
    },
  };
})();
