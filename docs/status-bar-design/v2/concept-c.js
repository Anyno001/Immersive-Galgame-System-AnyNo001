/* 概念 C · 缘线：每位角色牵一根线，线都系到右侧主角的那枚结上。好感每 10 在线上穿一粒珠，
   负值时线是断续的褪墨色、系不到结上，珠换成菱形扣。展开后每位角色名下垂三缕流苏：信任、了解、芥蒂。
   收起时所有人穿在同一根线上，像一串手串，末端就是那枚结（也是开关）。 */
(function () {
  const S = window.IGSShell;
  const D = window.IGSData;
  const f2 = (n) => +n.toFixed(2);

  /* 主角之结：圆角菱形 + 两缕穗。展开时穗散开、变长 */
  function knot(open) {
    return `<button type="button" class="sb-toggle c-knot" data-sb-toggle aria-expanded="${open}" aria-label="${open ? '收起' : '展开'}">` +
      '<svg width="22" height="30" viewBox="0 0 22 30" aria-hidden="true">' +
      /* 穗：一束收口的流苏，展开时放长 */
      '<g class="c-k-tsl"><rect class="c-k-neck" x="10" y="13" width="2" height="3" rx=".6"/>' +
      '<path class="c-k-fringe" d="M9.2 15.6 H12.8 C13.6 19 13.8 22.5 13.4 26.4 Q11 27.4 8.6 26.4 C8.2 22.5 8.4 19 9.2 15.6Z"/></g>' +
      '<rect class="c-k-body" x="6.6" y="4.6" width="8.8" height="8.8" rx="2.2" transform="rotate(45 11 9)"/>' +
      '<circle class="c-k-eye" cx="11" cy="9" r="1.4"/></svg></button>';
  }

  /* 一缕流苏：标签在上，五粒珠竖着垂下（每粒 20），数字在下 */
  function tassel(ch, k) {
    const v = ch.dims[k], bad = k === '芥蒂', fresh = D.newUnits(ch, k, 20);
    let s = `<svg class="c-tsl ${bad ? 'is-neg' : ''}" width="14" height="52" viewBox="0 0 14 52" aria-hidden="true"><path class="c-tsl-line" d="M7 0 V44"/>` +
      '<path class="c-tsl-end" d="M6 43.5 H8 C8.6 46 8.7 48.6 8.4 51 Q7 51.6 5.6 51 C5.3 48.6 5.4 46 6 43.5Z"/>', glow = '';
    for (let i = 0; i < 5; i++) {
      const y = 5 + i * 8.6, part = Math.max(0, Math.min(20, v - i * 20));
      const on = part >= 10, isNew = on && fresh.includes(i + 1);
      const cls = !on ? 'is-off' : isNew ? 'is-new' : bad ? 'is-neg-on' : 'is-ink';
      s += bad && on ? `<rect class="c-bd ${cls}" x="4.3" y="${f2(y - 2.7)}" width="5.4" height="5.4" rx="1.2" transform="rotate(45 7 ${y})"/>`
        : `<circle class="c-bd ${cls}" cx="7" cy="${y}" r="${on ? (part >= 20 ? 3.2 : 2.3) : 1.6}"/>`;
      if (isNew) glow += S.halo(7, y, 3);
    }
    s += glow + '</svg>';
    return `<div class="c-t"><span class="sb-label">${k}</span>${s}<span class="c-t-val">${S.num(v)}${S.delta(D.delta(ch, k), bad)}</span></div>`;
  }

  function row(ch, opt) {
    const v = ch.dims.好感;
    return `<div class="c-row ${v < 0 ? 'is-neg' : ''}" data-name="${ch.name}">
      ${S.ava(ch.name, opt.w >= 560 ? 40 : 34, 'c-ava')}
      <div class="c-id"><span class="sb-name">${ch.name}</span><span class="sb-stage">${ch.stage}</span></div>
      <span class="c-val">${S.num(v)}${S.delta(D.delta(ch, '好感'))}</span>
      <span class="c-anchor" aria-hidden="true"></span>
      ${opt.expanded ? `<div class="c-tassels">${D.secondary.map((k) => tassel(ch, k)).join('')}</div>` : ''}
    </div>`;
  }

  /* 收起：手串。头像是大珠，其后按好感每 20 穿一粒小珠，负值穿菱形扣 */
  function bead(ch) {
    const v = ch.dims.好感, neg = v < 0, n = Math.floor(Math.abs(v) / 20), half = Math.abs(v) % 20 >= 10;
    const changed = D.delta(ch, '好感') !== 0, cnt = n + (half ? 1 : 0);
    let w = Math.max(10, cnt * 9 + 2), s = '', glow = '';
    for (let i = 0; i < cnt; i++) {
      const x = 5 + i * 9, last = i === cnt - 1, small = half && last;
      const cls = changed && last ? 'is-new' : neg ? 'is-neg-on' : 'is-on';
      s += neg ? `<rect class="c-bd ${cls}" x="${x - 2.8}" y="4.2" width="5.6" height="5.6" rx="1.2" transform="rotate(45 ${x} 7)"/>`
        : `<circle class="c-bd ${cls}" cx="${x}" cy="7" r="${small ? 2.3 : 3.3}"/>`;
      if (changed && last) glow += S.halo(x, 7, 3.3);
    }
    return `<span class="c-seg ${neg ? 'is-neg' : ''}">${S.ava(ch.name, 26, 'c-ava')}<span class="c-seg-name">${ch.name}</span>` +
      `<svg class="${neg ? 'is-neg' : ''}" width="${w}" height="14" viewBox="0 0 ${w} 14" aria-hidden="true">${s}${glow}</svg>${S.num(v)}</span>`;
  }

  function hero() {
    return `<div class="c-hero">${D.hero.map((h) => `<span class="c-h"><span class="sb-label">${h.label}</span>` +
      `<span class="sb-num ${S.heroWarn(h) ? 'is-warn' : ''}">${h.text}${h.unit ? `<span class="c-unit">${h.unit}</span>` : ''}</span></span>`).join('')}</div>`;
  }

  window.IGSConcept = {
    render(root, D, opt) {
      root.classList.add('c-root');
      root.dataset.wide = opt.w >= 560;
      if (!opt.expanded) {
        root.innerHTML = `<div class="c-strip">${D.chars.map(bead).join('')}${knot(false)}</div>`;
        return;
      }
      root.innerHTML = `<div class="c-wrap"><svg class="c-threads" aria-hidden="true"></svg>
        <div class="c-list">${D.chars.map((ch) => row(ch, opt)).join('')}</div>
        <div class="c-side">${knot(true)}</div>${hero()}</div>`;
    },
    /* 量出每行线头与结的位置，画线、穿珠 */
    after(root) {
      const wrap = root.querySelector('.c-wrap');
      if (!wrap) return;
      const svg = wrap.querySelector('.c-threads'), W = wrap.getBoundingClientRect();
      const kb = wrap.querySelector('.c-knot svg').getBoundingClientRect();
      const kx = kb.left - W.left + 11, ky = kb.top - W.top + 9;
      svg.setAttribute('width', W.width); svg.setAttribute('height', W.height);
      let out = '';
      for (const r of wrap.querySelectorAll('.c-row')) {
        const ch = D.chars.find((c) => c.name === r.dataset.name), v = ch.dims.好感, neg = v < 0;
        const a = r.querySelector('.c-anchor').getBoundingClientRect();
        const x0 = a.left - W.left, y0 = a.top - W.top + a.height / 2, x1 = kx - 46;
        /* 负值：线在结前就断了，断头松松垂下 */
        const d = neg ? `M${f2(x0)} ${f2(y0)} H${f2(x1 - 14)} C${f2(x1 - 4)} ${f2(y0)} ${f2(x1 + 2)} ${f2(y0 + 3)} ${f2(x1 + 4)} ${f2(y0 + 10)}`
          : `M${f2(x0)} ${f2(y0)} H${f2(x1)} C${f2(x1 + 30)} ${f2(y0)} ${f2(kx - 16)} ${f2(ky)} ${f2(kx - 5)} ${f2(ky)}`;
        out += `<g class="${neg ? 'is-neg' : ''}"><path class="c-thread" d="${d}"/>`;
        const xe = neg ? x1 - 16 : x1;
        const n = Math.min(10, Math.floor(Math.abs(v) / 10)), fresh = D.newUnits(ch, '好感', 10), step = (xe - x0 - 6) / 10;
        let glow = '';
        for (let i = 0; i < 10; i++) {
          const x = f2(x0 + 5 + i * step), on = i < n, isNew = on && fresh.includes(i + 1);
          const cls = !on ? 'is-off' : isNew ? 'is-new' : neg ? 'is-neg-on' : 'is-on';
          if (!on) out += `<circle class="c-bd is-off" cx="${x}" cy="${f2(y0)}" r="1.4"/>`;
          else if (neg) out += `<rect class="c-bd ${cls}" x="${f2(x - 3)}" y="${f2(y0 - 3)}" width="6" height="6" rx="1.3" transform="rotate(45 ${x} ${f2(y0)})"/>`;
          else out += `<circle class="c-bd ${cls}" cx="${x}" cy="${f2(y0)}" r="${isNew ? 4 : 3.4}"/>`;
          if (isNew) glow += S.halo(x, f2(y0), 3.6);
        }
        out += glow + '</g>';
      }
      svg.innerHTML = out;
    },
  };
})();
