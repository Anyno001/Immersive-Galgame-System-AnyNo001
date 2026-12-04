/* 东京时尚刊海报状态栏（参考 GINZA Magazine House 封面：暖灰卡纸 × 手绘朱红大 G 压图角 × 右上斜杠导语 × 左侧粗红大数字 × 底部粗红大标题） */
(function () {
  const S = window.IGSShell;
  const ROTATE_MS = 7000;

  /* 标志性手绘大 G 刊头（内联 SVG + currentColor，切 CG 时实时随开场白取色方案换主色） */
  const BRUSH_G_SVG =
    '<svg viewBox="0 0 180 220" aria-hidden="true">' +
    '<path d="M138 56 C132 24 102 10 68 18 C28 28 8 76 14 134 C20 186 58 212 104 202 C142 194 166 156 168 108 L174 96 L94 94 C84 94 78 102 80 112 C82 122 92 126 106 125 L126 124 C122 152 104 168 82 168 C58 168 48 144 48 112 C48 74 64 46 92 44 C108 42 118 52 122 68 C126 78 142 74 138 56 Z" fill="currentColor"/>' +
    '<path d="M156 96 L176 92 L170 106 L154 108 Z" fill="currentColor"/>' +
    '<text x="90" y="114" fill="#ffffff" font-family="Arial Black, Helvetica Neue, sans-serif" font-size="18" font-weight="900" letter-spacing="1.6">GINZA</text>' +
    '<text x="27" y="64" fill="#ffffff" opacity=".88" font-family="Helvetica Neue, sans-serif" font-size="7" font-weight="700" letter-spacing="2.8" writing-mode="tb">TOKYO · EDITION</text>' +
    '</svg>';

  function applyCoverColor(root, src) {
    if (!S || typeof S.sampleColor !== 'function') return;
    const token = (root._pgzColorToken = (root._pgzColorToken || 0) + 1);
    const box = root.querySelector('.pgz-poster, .pgz-strip');
    if (!box || box.classList.contains('is-neg')) return;
    if (!src) {
      ['--pgz-red', '--pgz-red-2', '--pgz-red-3', '--pgz-paper'].forEach((k) => box.style.removeProperty(k));
      return;
    }
    S.sampleColor(src, (pal) => {
      if (root._pgzColorToken !== token) return;
      const cur = root.querySelector('.pgz-poster, .pgz-strip');
      if (!cur || cur.classList.contains('is-neg')) return;
      if (!pal) {
        ['--pgz-red', '--pgz-red-2', '--pgz-red-3', '--pgz-paper'].forEach((k) => cur.style.removeProperty(k));
        return;
      }
      cur.style.setProperty('--pgz-red', pal.editorial);
      cur.style.setProperty('--pgz-red-2', pal.editorial2);
      cur.style.setProperty('--pgz-red-3', pal.editorial3);
      cur.style.setProperty('--pgz-paper', pal.paper);
    });
  }

  const AMP = String.fromCharCode(38);
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, AMP + 'amp;')
      .replace(/</g, AMP + 'lt;')
      .replace(/>/g, AMP + 'gt;')
      .replace(/"/g, AMP + 'quot;')
      .replace(/'/g, AMP + '#39;');
  }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function focusIndex(chars, D) {
    let best = 0, score = -1;
    for (let i = 0; i < chars.length; i += 1) {
      const c = chars[i];
      const f = D.delta(c, '好感');
      let sub = 0;
      (D.secondary || []).forEach((k) => { sub += Math.abs(D.delta(c, k)); });
      const s = (f > 0 ? 100 + f * 10 : Math.abs(f) * 5) + sub;
      if (s > score) { score = s; best = i; }
    }
    return best;
  }

  function demoCovers(chars) {
    const out = [];
    const studioSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">' +
      '<defs>' +
        '<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#191312"/><stop offset="56%" stop-color="#291d1b"/><stop offset="100%" stop-color="#0d0a0a"/></linearGradient>' +
        '<radialGradient id="warm" cx="46%" cy="44%" r="48%"><stop offset="0%" stop-color="#f2d5be" stop-opacity=".72"/><stop offset="44%" stop-color="#c47d64" stop-opacity=".28"/><stop offset="100%" stop-color="#0d0a0a" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="red" cx="70%" cy="80%" r="44%"><stop offset="0%" stop-color="#c82028" stop-opacity=".62"/><stop offset="100%" stop-color="#0d0a0a" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<rect width="1000" height="1000" fill="url(#bg)"/>' +
      '<rect width="1000" height="1000" fill="url(#warm)"/>' +
      '<rect width="1000" height="1000" fill="url(#red)"/>' +
      '<circle cx="480" cy="430" r="190" fill="none" stroke="#f5dfd0" stroke-opacity=".14" stroke-width="1.2"/>' +
      '</svg>'
    );
    const crimsonSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">' +
      '<defs>' +
        '<linearGradient id="g" x1="0" y1="0" x2=".8" y2="1"><stop offset="0%" stop-color="#221618"/><stop offset="55%" stop-color="#581d22"/><stop offset="100%" stop-color="#120c0d"/></linearGradient>' +
        '<radialGradient id="r" cx="55%" cy="38%" r="45%"><stop offset="0%" stop-color="#f7dacb" stop-opacity=".56"/><stop offset="100%" stop-color="#120c0d" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<rect width="1000" height="1000" fill="url(#g)"/><rect width="1000" height="1000" fill="url(#r)"/>' +
      '</svg>'
    );
    out.push({ key: 'demo-ginza', src: studioSvg, caption: 'TOKYO BEAUTY · COVER STORY' });
    const avas = window.IGSAvatars || {};
    const seen = new Set();
    (chars || []).forEach((c) => {
      const a = avas[c.name];
      if (a && a.src && !seen.has(a.src)) {
        seen.add(a.src);
        out.push({ key: 'ava-' + c.name, src: a.src, caption: c.name + ' · FASHION SNAP', isSprite: true });
      }
    });
    out.push({ key: 'demo-crimson', src: crimsonSvg, caption: 'AUTUMN ISSUE · SPECIAL' });
    return out;
  }

  function resolveCovers(D) {
    if (Array.isArray(D.cgs) && D.cgs.length) return D.cgs;
    if (D.cgsLoaded) {
      const avas = window.IGSAvatars || {};
      const out = [];
      const seen = new Set();
      (D.chars || []).forEach((c) => {
        const a = avas[c.name];
        if (a && a.src && !seen.has(a.src)) {
          seen.add(a.src);
          out.push({ key: 'sp-' + c.name, src: a.src, caption: c.name, isSprite: a.kind === 'sprite' });
        }
      });
      return out;
    }
    return demoCovers(D.chars || []);
  }

  function stateOf(root, chars, covers, D) {
    if (!root._pgzState) root._pgzState = { charIdx: -1, cgIdx: 0, hovered: false, timer: null, covers: [], last: null };
    const st = root._pgzState;
    if (st.charIdx < 0 || st.charIdx >= chars.length) st.charIdx = focusIndex(chars, D);
    if (covers.length && (st.cgIdx < 0 || st.cgIdx >= covers.length)) st.cgIdx = 0;
    st.covers = covers;
    return st;
  }

  function syncSlide(root) {
    const st = root._pgzState;
    if (!st || !st.covers.length) return;
    const total = st.covers.length;
    const idx = ((st.cgIdx % total) + total) % total;
    st.cgIdx = idx;
    const cur = st.covers[idx];
    root.querySelectorAll('.pgz-cover-img, .pgz-strip-img').forEach((el) => {
      el.classList.toggle('is-active', Number(el.getAttribute('data-pgz-ci')) === idx);
    });
    const badge = root.querySelector('.pgz-cg-idx');
    if (badge) badge.textContent = `${pad2(idx + 1)} / ${pad2(total)}`;
    const cap = root.querySelector('.pgz-photo-note');
    if (cap) cap.textContent = (cur && (cur.caption || cur.tag)) || 'TOKYO EDITION';
    applyCoverColor(root, cur && cur.src);
  }

  function stepCover(root, delta) {
    const st = root._pgzState;
    if (!st || st.covers.length <= 1) return;
    st.cgIdx = (st.cgIdx + delta + st.covers.length) % st.covers.length;
    syncSlide(root);
  }

  function ensureTimer(root) {
    const st = root._pgzState;
    if (!st) return;
    if (st.timer) { clearInterval(st.timer); st.timer = null; }
    if (st.covers.length <= 1) return;
    let reduced = false;
    try { reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* */ }
    if (reduced) return;
    st.timer = setInterval(() => {
      if (!root.isConnected) { clearInterval(st.timer); st.timer = null; return; }
      if (st.hovered || st.covers.length <= 1) return;
      stepCover(root, 1);
    }, ROTATE_MS);
  }

  function bindOnce(root) {
    if (root._pgzBound) return;
    root._pgzBound = true;
    root.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pgz-char]');
      if (pick && root._pgzState && root._pgzState.last) {
        const next = Number(pick.getAttribute('data-pgz-char'));
        if (Number.isInteger(next)) {
          root._pgzState.charIdx = next;
          const { D, opt } = root._pgzState.last;
          concept.render(root, D, opt);
        }
        return;
      }
      if (e.target.closest('[data-pgz-prev]')) { stepCover(root, -1); return; }
      if (e.target.closest('[data-pgz-next]')) { stepCover(root, 1); return; }
    });
    root.addEventListener('mouseenter', () => { if (root._pgzState) root._pgzState.hovered = true; });
    root.addEventListener('mouseleave', () => { if (root._pgzState) root._pgzState.hovered = false; });
  }

  function imgsHtml(covers, activeIdx, cls) {
    return covers.map((cv, i) =>
      `<span class="${cls} ${cv.isSprite ? 'is-sprite' : ''} ${i === activeIdx ? 'is-active' : ''}" data-pgz-ci="${i}" style="background-image:url('${esc(cv.src)}')"></span>`
    ).join('');
  }

  function deltaSpan(d, bad, cls) {
    if (!d) return '';
    const good = bad ? d < 0 : d > 0;
    return `<span class="${cls} ${good ? '' : 'is-down'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>`;
  }

  function stripHtml(chars, charIdx, covers, cgIdx, D) {
    const active = chars[charIdx] || chars[0];
    const v = active.dims.好感, neg = v < 0, d = D.delta(active, '好感');
    const art = covers.length
      ? imgsHtml(covers, cgIdx, 'pgz-strip-img')
      : `<span class="pgz-strip-ph" aria-hidden="true">G</span>`;
    const others = chars.filter((_, i) => i !== charIdx).slice(0, 2).map((c) =>
      `<span>${esc(c.name)} ${S.minus(c.dims.好感)}</span>`
    ).join('<span class="pgz-slash-sep">／</span>');
    return `<div class="pgz-strip ${neg ? 'is-neg' : ''}">` +
      `<button type="button" class="pgz-strip-hit" data-sb-toggle aria-expanded="false" aria-label="展开东京时尚刊海报">` +
        `<span class="pgz-strip-g" aria-hidden="true">${BRUSH_G_SVG}</span>` +
        `<div class="pgz-strip-info">` +
          `<div class="pgz-strip-text">` +
            `<span class="pgz-strip-kicker">ISSUE ${pad2(charIdx + 1)} · ${esc(active.stage || (neg ? 'DISTANCE' : 'STYLED'))}</span>` +
            `<span class="pgz-strip-name">${esc(active.name)}</span>` +
            (others ? `<div class="pgz-strip-others">${others}</div>` : '') +
          `</div>` +
          `<span class="pgz-strip-score"><span class="pgz-strip-num">${S.minus(v)}</span>${deltaSpan(d, false, 'pgz-strip-delta')}</span>` +
        `</div>` +
        `<div class="pgz-strip-stage">${art}</div>` +
        `<span class="pgz-strip-more">展开</span>` +
      `</button>` +
    `</div>`;
  }

  function posterHtml(chars, charIdx, covers, cgIdx, D) {
    const active = chars[charIdx] || chars[0];
    const v = active.dims.好感, neg = v < 0, d = D.delta(active, '好感');
    const meta = D.posterMeta || {};
    const rawTitle = String(meta.title || '').trim();
    const leadCopy = rawTitle && rawTitle !== 'Immersive Galgame System' ? rawTitle + '、特集号！' : '心动的瞬间，东京时尚特辑！';
    const worldEn = String(meta.worldEn || 'TOKYO EDITION').toUpperCase();
    const curCover = covers[cgIdx] || null;
    const capText = (curCover && (curCover.caption || curCover.tag)) || (active.name + ' · COVER');

    const artBody = covers.length
      ? imgsHtml(covers, cgIdx, 'pgz-cover-img')
      : `<div class="pgz-empty-art" aria-hidden="true"><span class="pgz-empty-glyph">G</span></div>`;

    const cgNav = covers.length > 1
      ? `<span class="pgz-cg-nav">` +
          `<button type="button" class="pgz-cg-btn" data-pgz-prev aria-label="上一张封面">\u2039</button>` +
          `<span class="pgz-cg-idx">${pad2(cgIdx + 1)} / ${pad2(covers.length)}</span>` +
          `<button type="button" class="pgz-cg-btn" data-pgz-next aria-label="下一张封面">\u203a</button>` +
        `</span>`
      : `<span class="pgz-cg-nav"><span class="pgz-cg-idx">01 / 01</span></span>`;

    const dimParts = (D.secondary || []).map((k) => {
      const bad = k === '芥蒂';
      const val = Number(active.dims[k]) || 0;
      const kd = D.delta(active, k);
      return `<span class="pgz-item"><span class="pgz-item-k">${esc(k)}</span><span class="pgz-item-v">${S.minus(val)}${deltaSpan(kd, bad, 'pgz-item-d')}</span></span>`;
    }).join('<span class="pgz-slash-sep">／</span>');

    const heroList = (D.hero || []).filter(Boolean);
    const heroHtml = heroList.length
      ? `<div class="pgz-hero-list d-hero">${heroList.map((h) => {
          const warn = S.heroWarn(h);
          const text = h.unit ? `${h.text}${h.unit}` : h.text;
          return `<span class="pgz-item ${warn ? 'is-warn' : ''}"><span class="pgz-item-k">${esc(h.label)}</span><span class="pgz-item-v">${esc(text)}</span></span>`;
        }).join('<span class="pgz-slash-sep">／</span>')}</div>`
      : '';

    const cast = chars.length > 1
      ? `<nav class="pgz-cast" aria-label="切换封面人物">${chars.map((c, i) => {
          const cv = c.dims.好感, cneg = cv < 0;
          return `<button type="button" class="pgz-cast-btn ${i === charIdx ? 'is-active' : ''} ${cneg ? 'is-neg' : ''}" data-pgz-char="${i}" aria-pressed="${i === charIdx}">` +
            `<i class="pgz-cast-dot" aria-hidden="true"></i><span>${esc(c.name)}</span><span class="pgz-cast-num">${S.minus(cv)}</span></button>`;
        }).join('<span class="pgz-slash-sep">／</span>')}</nav>`
      : '';

    const stageLabel = active.stage || (neg ? '遥远疏离' : '明确喜欢');
    const headline = `${active.name}、${stageLabel}。`;

    return `<div class="pgz-poster ${neg ? 'is-neg' : ''}">` +
      `<div class="pgz-brush-g" aria-hidden="true">${BRUSH_G_SVG}</div>` +
      `<div class="pgz-top">` +
        `<div class="pgz-top-bar">${cgNav}<button type="button" class="pgz-close" data-sb-toggle aria-expanded="true" aria-label="收起东京时尚刊海报">收起</button></div>` +
        `<div class="pgz-lead-copy">${esc(leadCopy)}</div>` +
        `<div class="pgz-coverlines">` +
          (dimParts ? `<div class="pgz-cline">${dimParts}</div>` : '') +
          (heroHtml ? `<div class="pgz-cline">${heroHtml}</div>` : '') +
        `</div>` +
      `</div>` +
      `<div class="pgz-left">` +
        `<div class="pgz-issue-block">` +
          `<div class="pgz-score"><span class="pgz-score-num">${S.minus(v)}</span>${deltaSpan(d, false, 'pgz-delta')}</div>` +
          `<div class="pgz-issue-sub">GINZA ISSUE ${pad2(charIdx + 1)}<br>${esc(worldEn)}</div>` +
        `</div>` +
        `<div class="pgz-credit">` +
          `<span class="pgz-credit-name">${esc(active.name)}</span>` +
          `<span class="pgz-credit-sub">${esc(neg ? 'Cool Distance' : 'Styled Beauty')}</span>` +
        `</div>` +
      `</div>` +
      `<div class="pgz-stage">` +
        `<div class="pgz-canvas">${artBody}</div>` +
        `<span class="pgz-photo-note">${esc(capText)}</span>` +
      `</div>` +
      `<div class="pgz-spine" aria-hidden="true">MAGAZINE HOUSE TOKYO · ISSUE ${pad2(charIdx + 1)} · IGS EDITION</div>` +
      `<div class="pgz-bottom">` +
        `<div class="pgz-headline">${esc(headline)}</div>` +
        cast +
      `</div>` +
    `</div>`;
  }

  const concept = {
    id: 'poster-ginza',
    needsCgs: true,
    render(root, D, opt) {
      root.classList.add('pgz-root');
      const wide = (opt && opt.w >= 560);
      root.dataset.wide = String(wide);
      const chars = (D && D.chars) || [];
      if (!chars.length) { root.innerHTML = ''; return; }
      const covers = resolveCovers(D);
      bindOnce(root);
      const st = stateOf(root, chars, covers, D);
      st.last = { D, opt };
      if (!opt || !opt.expanded) {
        root.innerHTML = stripHtml(chars, st.charIdx, covers, st.cgIdx, D);
      } else {
        root.innerHTML = posterHtml(chars, st.charIdx, covers, st.cgIdx, D);
      }
      applyCoverColor(root, covers[st.cgIdx] && covers[st.cgIdx].src);
      ensureTimer(root);
    },
  };

  window.IGSConceptPosterGinza = concept;
  window.IGSConcept = concept;
})();
