/* 样稿外壳 + 三套概念共用的小工具。概念脚本只需提供 render(root, data, opt)。 */
(function () {
  const D = window.IGSData;
  const A = () => window.IGSAvatars || {};

  const minus = (n) => (n < 0 ? '−' + Math.abs(n) : String(n));
  const S = {
    minus,
    /* 头像：有图时背景取景对准脸部；无图时主色淡底 + 楷体首字 */
    ava(name, size, cls = '') {
      const a = A()[name];
      const base = `--ava:${size}px;width:${size}px;height:${size}px;`;
      if (a) return `<span class="sb-ava ${cls}" role="img" aria-label="${name}" style="${base}background-image:url('${a.src}');background-size:${a.size};background-position:${a.pos}"></span>`;
      return `<span class="sb-ava is-ph ${cls}" role="img" aria-label="${name}" style="${base}"><span class="sb-glyph" aria-hidden="true">${name[0]}</span></span>`;
    },
    /* 本楼变化：极简数字。bad=true 表示这项涨了是坏事（芥蒂） */
    delta(d, bad = false) {
      if (!d) return '';
      const good = bad ? d < 0 : d > 0;
      return `<span class="sb-delta ${good ? 'is-up' : 'is-down'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>`;
    },
    num(v, cls = '') {
      return `<span class="sb-num ${v < 0 ? 'is-neg' : ''} ${cls}">${minus(v)}</span>`;
    },
    /* 一道柔光：新增的那一个右上角一枚四芒小光，配一粒更小的光点。实色，无描边 */
    halo(cx, cy, r) {
      const x = cx + r * 1.15, y = cy - r * 1.15, a = Math.max(2.2, r * .62), b = a * .2;
      const d = `M${x} ${y - a}Q${x + b} ${y - b} ${x + a} ${y}Q${x + b} ${y + b} ${x} ${y + a}Q${x - b} ${y + b} ${x - a} ${y}Q${x - b} ${y - b} ${x} ${y - a}Z`;
      return `<g class="sb-glow"><path class="sb-glint" d="${d}"/><circle class="sb-glint" cx="${(x + a * .95).toFixed(2)}" cy="${(y + a * .95).toFixed(2)}" r="${(a * .2).toFixed(2)}"/></g>`;
    },
    heroWarn: (h) => h.warn && h.value >= 75,
  };

  function frame(w, expanded, concept) {
    const box = document.createElement('div');
    box.dataset.w = w;
    box.innerHTML = `<p class="pg-cap">${w}px　${expanded ? '展开' : '收起'}</p>
      <div class="mes"><p class="mes-name">叙述者</p>
      <p class="mes-text">雨停在檐角。她把伞收起，没有看你，只说了一句「明天还来吗」。</p>
      <div class="igs-sb" data-expanded="${expanded}"></div></div>`;
    const root = box.querySelector('.igs-sb');
    const draw = (animate) => {
      root.classList.toggle('is-anim', !!animate);
      concept.render(root, D, { expanded: root.dataset.expanded === 'true', w });
      concept.after && concept.after(root);
    };
    root.addEventListener('click', (e) => {
      if (!e.target.closest('[data-sb-toggle]')) return;
      root.dataset.expanded = root.dataset.expanded === 'true' ? 'false' : 'true';
      draw(true);
    });
    draw(true);
    return box;
  }

  S.mount = function (concept) {
    const board = document.getElementById('board');
    for (const expanded of [false, true]) {
      const row = document.createElement('div');
      row.className = 'pg-row';
      for (const w of [360, 760]) row.appendChild(frame(w, expanded, concept));
      board.appendChild(row);
    }
    window.IGSSkins.mountSkinSwitch(document.getElementById('skins'), document.documentElement,
      () => concept.after && document.querySelectorAll('.igs-sb').forEach((r) => concept.after(r)));
  };

  window.IGSShell = S;
})();
