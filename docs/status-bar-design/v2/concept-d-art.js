/* 概念 D · 图形件：饱满五瓣花（带微蕊与花萼）、护边收起态比例小花。保留旧导出供兼容。 */
(function () {
  const S = window.IGSShell;
  const f2 = (n) => +n.toFixed(2);
  let uid = 0;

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

  /* 五瓣花：level 1 全开（镂空花心 + 微蕊）、0.5 半开（三瓣 + 托点）、0 花苞（带对称小萼片） */
  function flower(x, y, level, cls, r, rot = 0) {
    if (level === 0) {
      return `<g class="d-bud-wrap" transform="rotate(${rot} ${x} ${y})">` +
        `<path class="d-bud" d="M${x} ${f2(y - r * .92)} C${f2(x + r * .58)} ${f2(y - r * .18)} ${f2(x + r * .44)} ${f2(y + r * .52)} ${x} ${f2(y + r * .52)} C${f2(x - r * .44)} ${f2(y + r * .52)} ${f2(x - r * .58)} ${f2(y - r * .18)} ${x} ${f2(y - r * .92)}Z"/>` +
        `<path class="d-calyx" d="M${f2(x - r * .55)} ${f2(y + r * .28)} Q${x} ${f2(y + r * .72)} ${f2(x + r * .55)} ${f2(y + r * .28)} Q${x} ${f2(y + r * .44)} ${f2(x - r * .55)} ${f2(y + r * .28)}Z"/></g>`;
    }
    const full = level === 1, n = full ? 5 : 3, step = full ? 72 : 52, base = (full ? 0 : -52) + rot;
    if (!full) r *= .92;
    let s = `<g class="d-flower sb-bloom ${cls}">`;
    for (let i = 0; i < n; i++) s += `<ellipse cx="${x}" cy="${f2(y - r * .52)}" rx="${f2(r * .51)}" ry="${f2(r * .62)}" transform="rotate(${base + i * step} ${x} ${y})"/>`;
    if (full) {
      s += `<circle class="d-core" cx="${x}" cy="${y}" r="${f2(r * .33)}"/>`;
      s += `<circle class="d-stamen" cx="${x}" cy="${y}" r="${f2(r * .13)}"/>`;
    } else {
      s += `<circle class="d-calyx" cx="${x}" cy="${f2(y + r * .36)}" r="${f2(r * .14)}"/>`;
    }
    return s + '</g>';
  }

  /* 保留旧接口（供历史对照） */
  function sprig(w, v, fresh, neg) {
    const h = neg ? 38 : 32, y0 = 19;
    const p = [[2, y0 + 3], [f2(w * .32), y0 - 5], [f2(w * .62), y0 + 6], [w - 3, y0 - 2]];
    let s = `<svg class="d-sprig ${neg ? 'is-neg' : ''}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">` +
      `<path class="d-stem" d="M${p[0]} C${p[1]} ${p[2]} ${p[3]}"/>`, glow = '', body = '';
    [0, 1, 2, 3, 4].forEach((i) => {
      const x = f2(w * (0.13 + i * 0.185)), sy = stemY(p, x), up = i % 2 ? 1 : -1, fy = f2(sy + up * 7);
      const val = neg ? 0 : Math.max(0, Math.min(20, v - i * 20));
      const level = val >= 20 ? 1 : val >= 10 ? .5 : 0, isNew = fresh.includes(i + 1) && level === 1;
      const r = isNew ? 7.2 : level ? 6.4 : 5.2;
      body += `<path class="d-pedicel" d="M${x} ${f2(sy)} Q${f2(x - up * 2)} ${f2((sy + fy) / 2)} ${x} ${fy}"/>`;
      if (isNew) glow += S.halo(x, fy, r);
      body += flower(x, fy, level, isNew ? 'is-new' : '', r);
    });
    return s + glow + body + '</svg>';
  }

  const GLYPH = {
    信任: 'M7 15.2 C2.6 12.6 2.4 6.4 7.6 1.4 C11.6 6.2 11.2 12.4 7 15.2Z',
    了解: 'M7 1.6 C9.6 5.6 11.6 8.2 11.6 10.6 C11.6 13.3 9.6 15.2 7 15.2 C4.4 15.2 2.4 13.3 2.4 10.6 C2.4 8.2 4.4 5.6 7 1.6Z',
    芥蒂: 'M2.2 15.2 C3.6 10.4 6.4 5.4 11.8 1.6 C9.4 6.4 9.2 11.2 11 15.2Z',
  };
  function glyph(k, v, changed) {
    const id = `dg${++uid}`, top = 1.4, h = 13.8, y = f2(top + h * (1 - Math.max(0, Math.min(100, v)) / 100));
    const cls = k === '芥蒂' ? 'is-neg' : '';
    return `<svg class="d-glyph ${cls}" width="14" height="16" viewBox="0 0 14 16" aria-hidden="true">` +
      `<clipPath id="${id}"><rect x="0" y="${y}" width="14" height="16"/></clipPath>` +
      `<path class="d-g-off" d="${GLYPH[k]}"/><path class="d-g-on ${changed ? 'is-new' : ''}" d="${GLYPH[k]}" clip-path="url(#${id})"/>` +
      (changed ? S.halo(9.4, 4.4, 2.4) : '') + '</svg>';
  }

  /* 收起态的好感小花：五瓣按好感比例上色（每 20 一瓣，满 10 半瓣），带花心微蕊 */
  function meter(x, y, a, cls, r) {
    let s = '<g class="d-flower d-meter sb-bloom ' + cls + '">';
    for (let i = 0; i < 5; i++) {
      const part = Math.max(0, Math.min(20, a - i * 20));
      const st = part >= 20 ? 'on' : part >= 10 ? 'half' : 'off';
      s += '<ellipse class="p-' + st + '" cx="' + x + '" cy="' + f2(y - r * .52) + '" rx="' + f2(r * .5) + '" ry="' + f2(r * .6) + '" transform="rotate(' + (i * 72) + ' ' + x + ' ' + y + ')"/>';
    }
    return s + '<circle class="d-core" cx="' + x + '" cy="' + y + '" r="' + f2(r * .31) + '"/>' +
      '<circle class="d-stamen" cx="' + x + '" cy="' + y + '" r="' + f2(r * .11) + '"/></g>';
  }

  /* 收起态角标小花：外垫底色护边与两片小托叶，叠在深色发丝或灰底上同样利落 */
  function meterPin(v, hasDelta) {
    const a = Math.abs(v), neg = v < 0, cx = 11, cy = 11, r = 7.6;
    let s = `<svg class="d-pin ${neg ? 'is-neg' : ''}" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">` +
      `<ellipse class="d-leaf" cx="4.4" cy="14.2" rx="1.5" ry="3.2" transform="rotate(-54 4.4 14.2)"/>` +
      `<ellipse class="d-leaf" cx="15.2" cy="4.4" rx="1.4" ry="2.9" transform="rotate(36 15.2 4.4)"/>` +
      `<circle class="d-pin-bg" cx="${cx}" cy="${cy}" r="${f2(r * 1.15)}"/>`;
    if (hasDelta) s += S.halo(cx, cy, 6.2);
    return s + meter(cx, cy, a, hasDelta ? 'is-new' : '', r) + '</svg>';
  }

  window.IGSArtD = { flower, sprig, glyph, meter, meterPin };
})();
