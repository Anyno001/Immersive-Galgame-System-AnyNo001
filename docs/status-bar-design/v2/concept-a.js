/* 概念 A · 花枝：每位角色一枝小花枝。好感每 20 开一朵（满 10 半开），负值时花不开、枝下落瓣（每 10 一片）。
   信任、了解是小枝上的叶，芥蒂是刺。本楼新开/新落/新长的那一个用纯主色并垫两圈柔光。 */
(function () {
  const S = window.IGSShell;
  const f2 = (n) => +n.toFixed(2);

  /* 三次贝塞尔：按 x 找 y（采样足够细即可） */
  function stemY(p, x) {
    let best = p[0][1], dx = 1e9;
    for (let t = 0; t <= 1; t += 0.01) {
      const u = 1 - t;
      const bx = u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0];
      const by = u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1];
      if (Math.abs(bx - x) < dx) { dx = Math.abs(bx - x); best = by; }
    }
    return best;
  }
  const pathOf = (p) => `M${p[0]} C${p[1]} ${p[2]} ${p[3]}`;

  /* 五瓣花：level 1 全开、0.5 半开（三瓣如郁金香）、0 花苞 */
  function flower(x, y, level, cls, r = 4.4) {
    if (level === 0) {
      return `<path class="a-bud" d="M${x} ${f2(y - r * .95)} C${f2(x + r * .62)} ${f2(y - r * .2)} ${f2(x + r * .45)} ${f2(y + r * .55)} ${x} ${f2(y + r * .55)} C${f2(x - r * .45)} ${f2(y + r * .55)} ${f2(x - r * .62)} ${f2(y - r * .2)} ${x} ${f2(y - r * .95)}Z"/>`;
    }
    const n = level === 1 ? 5 : 3, step = level === 1 ? 72 : 50, base = level === 1 ? 0 : -50;
    if (level !== 1) r *= .9;
    let s = `<g class="a-flower sb-bloom ${cls}" style="animation-delay:${cls.includes('is-new') ? 260 : 0}ms">`;
    for (let i = 0; i < n; i++) {
      s += `<ellipse cx="${x}" cy="${f2(y - r * .52)}" rx="${f2(r * .5)}" ry="${f2(r * .6)}" transform="rotate(${base + i * step} ${x} ${y})"/>`;
    }
    if (level === 1) s += `<circle class="a-core" cx="${x}" cy="${y}" r="${f2(r * .32)}"/>`;
    return s + '</g>';
  }

  /* 主枝：宽 w；好感 v；fresh 为本楼新开的花序号（1 起） */
  function sprig(w, v, fresh, neg) {
    const h = neg ? 38 : 32, y0 = 19;
    const p = [[2, y0 + 3], [f2(w * .32), y0 - 5], [f2(w * .62), y0 + 6], [w - 3, y0 - 2]];
    let s = `<svg class="a-sprig ${neg ? 'is-neg' : ''}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">`;
    s += `<path class="a-stem" d="${pathOf(p)}"/>`;
    const xs = [0, 1, 2, 3, 4].map((i) => f2(w * (0.13 + i * 0.185)));
    let glow = '', body = '';
    xs.forEach((x, i) => {
      const sy = stemY(p, x), up = i % 2 ? 1 : -1, fy = f2(sy + up * 7);
      const val = neg ? 0 : Math.max(0, Math.min(20, v - i * 20));
      const level = val >= 20 ? 1 : val >= 10 ? .5 : 0;
      const isNew = fresh.includes(i + 1) && level === 1;
      const r = isNew ? 7.2 : level ? 6.4 : 5.2;
      body += `<path class="a-pedicel" d="M${x} ${f2(sy)} Q${f2(x - up * 2)} ${f2((sy + fy) / 2)} ${x} ${fy}"/>`;
      if (isNew) glow += S.halo(x, fy, r);
      body += flower(x, fy, level, isNew ? 'is-new' : '', r);
    });
    if (neg) {
      /* 落瓣：每 10 一片，依次落在枝下，略带旋转 */
      const n = Math.min(10, Math.floor(-v / 10)), fallen = fresh;
      for (let k = 0; k < n; k++) {
        const x = f2(w * (0.16 + k * 0.1)), y = f2(h - 6 - (k % 2) * 3), rot = k % 2 ? 62 : -48;
        const isNew = fallen.includes(k + 1);
        if (isNew) glow += S.halo(x, y, 3.6);
        body += `<ellipse class="a-fallen ${isNew ? 'is-new sb-bloom' : ''}" cx="${x}" cy="${y}" rx="${isNew ? 2.8 : 2.4}" ry="${isNew ? 4.6 : 4}" transform="rotate(${rot} ${x} ${y})"/>`;
      }
    }
    return s + glow + body + '</svg>';
  }

  /* 小枝：信任/了解长叶，芥蒂长刺。每 20 一片，满 10 半片 */
  function twig(w, v, fresh, kind) {
    const h = 20, p = [[1, 12], [f2(w * .4), 8], [f2(w * .7), 13], [w - 1, 9]];
    let s = `<svg class="a-twig ${kind === 'thorn' ? 'is-neg' : ''}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="a-stem" d="${pathOf(p)}"/>`;
    let glow = '', body = '';
    for (let i = 0; i < 5; i++) {
      const x = f2(w * (0.12 + i * 0.19)), y = stemY(p, x), up = i % 2 ? 1 : -1;
      const val = Math.max(0, Math.min(20, v - i * 20)), sc = val >= 20 ? 1 : val >= 10 ? .62 : 0;
      const isNew = sc > 0 && fresh.includes(i + 1);
      const cls = sc ? (isNew ? 'is-new' : 'is-on') : 'is-off', k = sc || .62;
      if (kind === 'thorn') {
        const tip = f2(y + up * 6.4 * k);
        if (isNew) glow += S.halo(x, f2(y + up * 3), 3);
        body += `<path class="a-thorn ${cls}" d="M${f2(x - 2.6 * k)} ${f2(y)} Q${f2(x)} ${f2(y + up * 2)} ${f2(x + 1.6 * k)} ${tip} Q${f2(x + 1.4 * k)} ${f2(y + up * 1.6)} ${f2(x + 2.8 * k)} ${f2(y)}Z"/>`;
      } else {
        const cy = f2(y + up * 4.4 * k);
        if (isNew) glow += S.halo(x + 1.5, cy, 3.2);
        body += `<ellipse class="a-tleaf ${cls}" cx="${f2(x + 1.5)}" cy="${cy}" rx="${f2(2.3 * k + .3)}" ry="${f2(4.6 * k)}" transform="rotate(${up * 44} ${x} ${f2(y)})"/>`;
      }
    }
    return s + glow + body + '</svg>';
  }

  const D = window.IGSData;
  function charBlock(c, opt) {
    const v = c.dims.好感, neg = v < 0, wide = opt.w >= 560;
    const fresh = D.newUnits(c, '好感', neg ? 10 : 20);
    const head = `<span class="sb-name">${c.name}</span><span class="sb-stage">${c.stage}</span>`;
    const num = `<span class="a-val">${S.num(v)}${S.delta(D.delta(c, '好感'))}</span>`;
    const tw = D.secondary.map((k) => `<div class="a-dim"><span class="sb-label">${k}</span>` +
      twig(wide ? 84 : 186, c.dims[k], D.newUnits(c, k, 20), k === '芥蒂' ? 'thorn' : 'leaf') +
      `<span class="a-val">${S.num(c.dims[k])}${S.delta(D.delta(c, k), k === '芥蒂')}</span></div>`).join('');
    return `<div class="a-char ${neg ? 'is-neg' : ''}">${S.ava(c.name, wide ? 44 : 38, 'a-ava')}
      <div class="a-head">${head}</div>
      <div class="a-branch">${sprig(wide ? 236 : 232, v, fresh, neg)}${num}</div>
      ${opt.expanded ? `<div class="a-dims">${tw}</div>` : ''}</div>`;
  }

  /* 收起态：一排「花签」——头像、刚开的那朵花、数字 */
  function chip(c, opt) {
    const v = c.dims.好感, neg = v < 0, d = D.delta(c, '好感');
    const lvl = neg ? 0 : v >= 40 ? 1 : v >= 10 ? .5 : 0;
    const mark = `<svg class="a-mini ${neg ? 'is-neg' : ''}" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">` +
      (d ? S.halo(9, 9.5, 5) : '') +
      (neg ? `<ellipse class="a-fallen ${d ? 'is-new' : ''}" cx="9" cy="10" rx="3" ry="5" transform="rotate(-48 9 10)"/>`
        : lvl ? flower(9, 10, lvl, d ? 'is-new' : '', 7.4) : flower(9, 10, 0, '', 6.4)) + '</svg>';
    return `<span class="a-chip">${S.ava(c.name, 26, 'a-ava')}<span class="a-chip-name">${c.name}</span>${mark}${S.num(v)}</span>`;
  }

  /* 开关：收起是一颗含苞，展开时五瓣绽开 */
  function toggle(open) {
    let s = `<button type="button" class="sb-toggle a-toggle" data-sb-toggle aria-expanded="${open}" aria-label="${open ? '收起' : '展开'}">` +
      `<svg width="22" height="22" viewBox="0 0 20 20" aria-hidden="true"><path class="a-tg-stem" d="M10 19 C10 15 9 13 10 10"/>` +
      `<ellipse class="a-tg-leaf" cx="12.6" cy="15.4" rx="1.5" ry="3" transform="rotate(52 12.6 15.4)"/>`;
    for (let i = 0; i < 5; i++) s += `<ellipse class="a-tg-p" style="--o:${i * 72}deg;--c:${(i - 2) * 11}deg" cx="10" cy="5.6" rx="2.3" ry="3.4"/>`;
    return s + '<circle class="a-tg-core" cx="10" cy="8.8" r="1.4"/></svg></button>';
  }

  function hero(D) {
    return `<div class="a-hero">${D.hero.map((h) =>
      `<span class="a-h"><span class="sb-label">${h.label}</span><span class="sb-num ${S.heroWarn(h) ? 'is-warn' : ''}">${h.text}</span>${h.unit ? `<span class="sb-label a-unit">${h.unit}</span>` : ''}</span>`).join('')}</div>`;
  }

  window.IGSConcept = {
    render(root, D, opt) {
      root.classList.add('a-root');
      root.dataset.wide = opt.w >= 560;
      if (!opt.expanded) {
        root.innerHTML = `<div class="a-strip">${D.chars.map((c) => chip(c, opt)).join('')}${toggle(false)}</div>`;
        return;
      }
      root.innerHTML = `<div class="a-list">${D.chars.map((c) => charBlock(c, opt)).join('')}</div>` +
        `<div class="a-foot">${hero(D)}${toggle(true)}</div>`;
    },
  };
})();
