/* 用假数据渲染状态栏：窄 360 / 宽 760 两列，每列一条展开、一条收起。 */
(function () {
  const D = window.IGSData;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const opt = { desire: false, shape: 'heart' };

  /* 12×12 视框内的圆润轮廓：心形 / 单片花瓣（水滴形） */
  const SHAPES = {
    heart: 'M6 10.4C2.6 8.1 1.2 6.3 1.2 4.6 1.2 3.1 2.3 2 3.7 2c1 0 1.8.6 2.3 1.4C6.5 2.6 7.3 2 8.3 2c1.4 0 2.5 1.1 2.5 2.6 0 1.7-1.4 3.5-4.8 5.8z',
    petal: 'M6 1.4C8.4 4 9.4 5.9 9.4 7.5 9.4 9.4 7.9 10.8 6 10.8S2.6 9.4 2.6 7.5C2.6 5.9 3.6 4 6 1.4z',
  };

  /* 本楼变化小词：方向 × 强度 */
  const WORD = {
    up: { 小: '微升', 中: '渐长', 大: '大涨' },
    down: { 小: '微降', 中: '渐淡', 大: '骤落' },
  };
  const WORD_FAVOR = {   /* 好感用更贴近关系的词 */
    up: { 小: '微升', 中: '近了些', 大: '亲近许多' },
    down: { 小: '微降', 中: '疏远', 大: '骤冷' },
  };
  const negWord = (f) => (f > -30 ? '戒备' : f > -60 ? '疏远' : '敌意');

  function chips(who, onlyK, withKey) {
    return D.changes.filter((c) => c.who === who && (!onlyK || c.k === onlyK)).map((c) =>
      `<span class="igs-chip" data-who="${esc(c.who)}" data-k="${c.k}" data-v="${c.v}" data-s="${c.s}">` +
      `${withKey ? `<span class="igs-chip-k">${c.k}</span>` : ''}${(c.k === '好感' ? WORD_FAVOR : WORD)[c.v][c.s]}</span>`
    ).join('');
  }

  /* 0..100 → 5 个图标，每个 0 / .5 / 1 */
  function icons(abs, neg) {
    const n = Math.round(abs / 10) / 2, p = SHAPES[opt.shape];
    let h = '';
    for (let i = 0; i < 5; i++) {
      const f = Math.max(0, Math.min(1, n - i));
      h += `<span class="igs-ico" style="--f:${f}">` +
        `<svg class="e" viewBox="0 0 12 12"><path d="${p}"/></svg>` +
        `<svg class="f" viewBox="0 0 12 12"><path d="${p}"/></svg></span>`;
    }
    return `<span class="igs-sb-icons${neg ? ' is-neg' : ''}" aria-hidden="true">${h}</span>`;
  }

  /* 头像：本地私人立绘（avatars.local.js，可缺）优先；否则数据里的图；都没有则首字占位 */
  function avatar(c) {
    const loc = (window.IGSAvatars || {})[c.name];
    const src = loc ? loc.src : c.avatar;
    if (!src) return `<span class="igs-sb-ava is-ph" aria-hidden="true">${esc([...c.name][0])}</span>`;
    const st = `--img:url('${src.startsWith('data:') ? src : encodeURI(src)}')` +
      (loc && loc.size ? `;--img-size:${loc.size}` : '') + (loc && loc.pos ? `;--img-pos:${loc.pos}` : '');
    return `<span class="igs-sb-ava has-img" style="${esc(st)}" aria-hidden="true"></span>`;
  }

  /* 花苞：5 片花瓣，收起时聚拢，展开时绽开 */
  const BUD = '<svg class="igs-bud" viewBox="0 0 14 14" aria-hidden="true">' +
    [0, 1, 2, 3, 4].map((i) => `<ellipse class="pt" style="--i:${i}" cx="7" cy="3.9" rx="2.2" ry="3.1"/>`).join('') +
    '<circle class="core" cx="7" cy="7" r="1.3"/></svg>';

  function dim(k, v, who) {
    return `<div class="igs-sb-dim" data-k="${k}"><span class="igs-sb-dim-k">${k}</span>` +
      `${chips(who, k, false)}${icons(v, false)}</div>`;
  }

  function row(c, open) {
    const f = c.dims.好感, neg = f < 0;
    const keys = ['信任', '了解', '芥蒂'].concat(opt.desire && c.dims.欲望 != null ? ['欲望'] : []);
    return `<div class="igs-sb-row" role="button" tabindex="0" aria-expanded="${open}">
      ${avatar(c)}
      <div class="igs-sb-main">
        <div class="igs-sb-line1">
          <span class="igs-sb-name">${esc(c.name)}</span>
          <span class="igs-sb-stage">${esc(c.stage)}</span>
        </div>
        <div class="igs-sb-line2">${chips(c.name, null, true)}</div>
      </div>
      <div class="igs-sb-favor" role="meter" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="${f}" aria-label="好感 ${f}">
        ${icons(Math.abs(f), neg)}
        <span class="igs-sb-fv${neg ? ' is-neg' : ''}">${neg ? negWord(f) + ' −' + -f : f}</span>
      </div>
      ${BUD}
      <div class="igs-sb-dims">${keys.map((k) => dim(k, c.dims[k], c.name)).join('')}</div>
    </div>`;
  }

  function hero() {
    return `<div class="igs-sb-hero">${D.hero.map((h) => {
      const warn = h.label === '压力' && h.percent >= 75;
      return `<div class="igs-sb-dim${warn ? ' is-warn' : ''}"><span class="igs-sb-dim-k">${h.label}</span>` +
        `<span class="igs-sb-dim-v">${esc(h.display)}</span>` +
        `<span class="igs-sb-mbar"><i class="igs-sb-mfill" style="--v:${h.percent};--c:${warn ? 'var(--sb-neg)' : 'var(--sb-thin)'}"></i></span></div>`;
    }).join('')}</div>`;
  }

  function bar(openFirst) {
    return `<section class="igs-sb is-enter" aria-label="数值状态">
      <div class="igs-sb-list">${D.chars.map((c, i) => row(c, openFirst && i === 0)).join('')}</div>
      ${hero()}
    </section>`;
  }

  function msg(text, inner) {
    return `<article class="mes"><div class="mes-name">叙述者</div><p class="mes-text">${text}</p>${inner}</article>`;
  }

  const PROSE = '雨停在檐角。她把伞收起，没有看你，只说了一句「明天还来吗」。';

  function render() {
    document.querySelectorAll('[data-col]').forEach((col) => {
      col.innerHTML =
        `<div class="col-cap">${col.dataset.col}px　默认（全部收起）</div>` + msg(PROSE, bar(false)) +
        `<div class="col-cap">${col.dataset.col}px　点开第一位角色后</div>` + msg(PROSE, bar(true));
    });
  }

  document.addEventListener('click', (e) => {
    const r = e.target.closest('.igs-sb-row');
    if (r) r.setAttribute('aria-expanded', r.getAttribute('aria-expanded') !== 'true');
  });
  document.addEventListener('keydown', (e) => {
    const r = e.target.closest && e.target.closest('.igs-sb-row');
    if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); r.click(); }
  });

  window.IGSRender = {
    render,
    setDesire(v) { opt.desire = v; render(); },
    setShape(v) { opt.shape = v; render(); },
  };
})();
