/* 概念 B · 环绕：头像是花心，十片花瓣绕成一圈（每片 10 好感），底部留一道缺口，好感数字就落在缺口里。
   正值从左下起顺时针开瓣，负值从右下起逆时针转为褪墨色。本楼新开的那一片用纯主色、略长，并带一道小光。 */
(function () {
  const S = window.IGSShell;
  const D = window.IGSData;
  const f2 = (n) => +n.toFixed(2);
  const ANG = [...Array(10)].map((_, i) => -122 + i * (244 / 9));   /* 底部留约 116° 的缺口 */

  /* 一片花瓣：先画成朝上，再绕圆心转到 θ */
  function petal(c, rb, L, w, th, cls) {
    const y0 = c - rb, y1 = c - rb - L;
    const d = `M${c} ${f2(y0)}C${f2(c + w)} ${f2(y0 - L * .3)} ${f2(c + w * .78)} ${f2(y1 + L * .18)} ${c} ${f2(y1)}` +
      `C${f2(c - w * .78)} ${f2(y1 + L * .18)} ${f2(c - w)} ${f2(y0 - L * .3)} ${c} ${f2(y0)}Z`;
    return `<path class="b-pt ${cls}" d="${d}" transform="rotate(${th} ${c} ${c})"/>`;
  }

  /* 整个徽章：ava 头像直径；返回 svg（不含头像，头像用 HTML 叠在中间） */
  function ring(ch, ava, withNum) {
    const v = ch.dims.好感, neg = v < 0, n = Math.min(10, Math.floor(Math.abs(v) / 10));
    const fresh = D.newUnits(ch, '好感', 10);
    const rb = ava / 2 + 2.5, L = ava * .2 + 2.4, w = L * .48, size = Math.ceil((rb + L * 1.2 + 6) * 2), c = size / 2;
    let glow = '', body = '';
    ANG.forEach((th, i) => {
      const k = neg ? 9 - i : i;                       /* 负值从右下起逆时针 */
      const on = k < n, isNew = on && fresh.includes(k + 1);
      const cls = !on ? 'is-off' : isNew ? 'is-new' : neg ? 'is-neg-on' : 'is-on';
      const LL = isNew ? L * 1.18 : L;
      body += petal(c, rb, LL, isNew ? w * 1.1 : w, th, cls);
      if (isNew) {
        const rad = (th - 90) * Math.PI / 180, r = rb + LL * .6;
        glow += S.halo(f2(c + r * Math.cos(rad)), f2(c + r * Math.sin(rad)), L * .42);
      }
    });
    let num = '';
    if (withNum) {
      /* 数字落在缺口正中，基线压在花瓣尖的高度；变化量只在展开态以上标出现 */
      const d = withNum === 'full' ? D.delta(ch, '好感') : 0;
      const dt = d ? `<tspan class="b-dt ${d > 0 ? 'is-up' : 'is-down'}" dx="1" dy="-4.5">${d > 0 ? '+' : '−'}${Math.abs(d)}</tspan>` : '';
      num = `<text class="b-num ${neg ? 'is-neg' : ''}" x="${c}" y="${f2(c + rb + L * .62)}" text-anchor="middle">${S.minus(v)}${dt}</text>`;
    }
    return `<svg class="b-ring ${neg ? 'is-neg' : ''}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">${body}${glow}${num}</svg>`;
  }

  function medal(ch, ava, withNum = true) {
    return `<span class="b-med" role="img" aria-label="${ch.name} 好感 ${S.minus(ch.dims.好感)}">${ring(ch, ava, withNum)}${S.ava(ch.name, ava, 'b-ava')}</span>`;
  }

  /* 次级维度：五粒小瓣排成一行，每粒 20 */
  function seeds(ch, k) {
    const v = ch.dims[k], bad = k === '芥蒂', fresh = D.newUnits(ch, k, 20);
    let s = `<svg class="b-seeds ${bad ? 'is-neg' : ''}" width="46" height="10" viewBox="0 0 46 10" aria-hidden="true">`, glow = '';
    for (let i = 0; i < 5; i++) {
      const x = 4 + i * 9.5, part = Math.max(0, Math.min(20, v - i * 20));
      const on = part >= 10, isNew = on && fresh.includes(i + 1);
      const cls = !on ? 'is-off' : isNew ? 'is-new' : bad ? 'is-neg-on' : 'is-ink';
      const r = part >= 20 || !on ? 3.1 : 2.2;
      s += `<ellipse class="b-pt ${cls}" cx="${x}" cy="5" rx="${f2(r * .82)}" ry="${r}" transform="rotate(35 ${x} 5)"/>`;
      if (isNew) glow += S.halo(x, 5, 2.4);
    }
    return s + glow + '</svg>';
  }

  function col(ch, opt) {
    const wide = opt.w >= 560;
    const dims = D.secondary.map((k) => `<div class="b-dim"><span class="sb-label">${k}</span>${seeds(ch, k)}` +
      `<span class="b-val">${S.num(ch.dims[k])}${S.delta(D.delta(ch, k), k === '芥蒂')}</span></div>`).join('');
    return `<section class="b-col ${ch.dims.好感 < 0 ? 'is-neg' : ''}">${medal(ch, wide ? 58 : 48, 'full')}
      <div class="b-id"><span class="sb-name">${ch.name}</span><span class="sb-stage">${ch.stage}</span></div>
      <div class="b-dims">${dims}</div></section>`;
  }

  /* 开关：六粒小瓣。收起时聚成一颗圆苞，展开时散成一圈 */
  function toggle(open) {
    let s = `<button type="button" class="sb-toggle b-toggle" data-sb-toggle aria-expanded="${open}" aria-label="${open ? '收起' : '展开'}">` +
      '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">';
    for (let i = 0; i < 6; i++) s += `<ellipse class="b-tg-p" style="--a:${i * 60}deg" cx="11" cy="11" rx="1.9" ry="2.8"/>`;
    return s + '<circle class="b-tg-core" cx="11" cy="11" r="1.6"/></svg></button>';
  }

  function hero() {
    return D.hero.map((h) => `<span class="b-h"><span class="sb-label">${h.label}</span>` +
      `<span class="sb-num ${S.heroWarn(h) ? 'is-warn' : ''}">${h.text}</span>${h.unit ? `<span class="sb-label b-unit">${h.unit}</span>` : ''}</span>`).join('');
  }

  window.IGSConcept = {
    render(root, D, opt) {
      root.classList.add('b-root');
      root.dataset.wide = opt.w >= 560;
      if (!opt.expanded) {
        root.innerHTML = `<div class="b-strip">${D.chars.map((ch) =>
          `<span class="b-mini">${medal(ch, 30)}<span class="b-mini-name">${ch.name}</span></span>`).join('')}${toggle(false)}</div>`;
        return;
      }
      root.innerHTML = `<div class="b-grid">${D.chars.map((ch) => col(ch, opt)).join('')}</div>` +
        `<div class="b-foot"><div class="b-hero">${hero()}</div>${toggle(true)}</div>`;
    },
  };
})();
