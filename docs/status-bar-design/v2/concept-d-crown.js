/* 概念 D · 花冠：一朵端正的五瓣花，中轴竖直。好感每 20 开一瓣，满 10 开半瓣（小一号）。
   开瓣顺序左右对称：正上 → 左右上 → 左右下。未开的瓣是空位色，所以整朵花的轮廓始终完整。
   负值：对应的瓣收拢变小、转褪墨色，花下垂一片落瓣。large=true 时带一根短茎和一对对称的叶。 */
(function () {
  const S = window.IGSShell;
  const f2 = (n) => +n.toFixed(2);
  const ORDER = [0, 1, 4, 2, 3];               /* 槽位 i 在 -90°+i*72° 处；按此顺序开 */

  function petal(c, cy, r, w, ang, cls, k = 1) {
    const L = r * k, W = w * k, y0 = cy - r * .16, y1 = y0 - L;
    const d = `M${c} ${f2(y0)}C${f2(c + W)} ${f2(y0 - L * .22)} ${f2(c + W * .92)} ${f2(y1 + L * .3)} ${c} ${f2(y1)}` +
      `C${f2(c - W * .92)} ${f2(y1 + L * .3)} ${f2(c - W)} ${f2(y0 - L * .22)} ${c} ${f2(y0)}Z`;
    /* 旋转放在外层 g 上，绽开动画只作用于里面的 path，不会把旋转冲掉 */
    return `<g transform="rotate(${ang} ${c} ${cy})"><path class="d-pt ${cls}" d="${d}"/></g>`;
  }

  function crown(v, fresh, size, large) {
    const neg = v < 0, a = Math.abs(v), c = size / 2, cy = large ? size * .4 : c;
    const r = size * (large ? .34 : .44), w = r * .5, h = large ? size * 1.04 : size;
    let s = `<svg class="d-crown ${neg ? 'is-neg' : ''}" width="${size}" height="${f2(h)}" viewBox="0 0 ${size} ${f2(h)}" aria-hidden="true">`;
    let glow = '', top = '';
    if (large) {
      const sy = cy + r * .5, ey = h - 1;
      s += `<path class="d-stem" d="M${c} ${f2(sy)} V${f2(ey)}"/>`;
      for (const side of [-1, 1]) {
        const lx = c + side * r * .36, ly = ey - r * .38;
        s += `<ellipse class="d-leaf" cx="${f2(lx)}" cy="${f2(ly)}" rx="${f2(r * .14)}" ry="${f2(r * .34)}" transform="rotate(${side * 52} ${f2(lx)} ${f2(ly)})"/>`;
      }
    }
    ORDER.forEach((slot, n) => {
      const ang = slot * 72, part = Math.max(0, Math.min(20, a - n * 20));
      const on = part >= 10, full = part >= 20, isNew = on && fresh.includes(n + 1);
      s += petal(c, cy, r, w, ang, 'is-off', .84);                    /* 空位底形，略小一号，让开了的瓣做主 */
      if (!on) return;
      const k = neg ? (full ? .74 : .56) : (full ? 1 : .68) * (isNew ? 1.1 : 1);
      top += petal(c, cy, r, w, ang, isNew ? 'is-new' : 'is-on', k);
      if (isNew) {
        const rad = (ang - 90) * Math.PI / 180, rr = r * k * .8;
        glow += S.halo(f2(c + rr * Math.cos(rad)), f2(cy + rr * Math.sin(rad)), r * .3);
      }
    });
    s += top + `<circle class="d-core" cx="${c}" cy="${f2(cy)}" r="${f2(r * .22)}"/>`;
    if (neg && large) {
      /* 落瓣：垂在茎旁，本楼新落时用全墨并带小光 */
      const changed = fresh.length > 0, x = c + r * .62, y = h - r * .2;
      s += `<ellipse class="d-fallen ${changed ? 'is-new' : ''}" cx="${f2(x)}" cy="${f2(y)}" rx="${f2(w * .42)}" ry="${f2(r * .3)}" transform="rotate(64 ${f2(x)} ${f2(y)})"/>`;
      if (changed) glow += S.halo(f2(x), f2(y), r * .26);
    }
    return s + glow + '</svg>';
  }

  window.IGSCrownD = { crown };
})();
