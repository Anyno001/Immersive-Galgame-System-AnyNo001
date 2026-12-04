/* 欧美潮流时尚杂志海报状态栏（DAZED / A24 / CELINE 高街编辑排版 · 细长小海报折叠态 · 手机竖长封面展开态） */
(function () {
  const S = window.IGSShell;
  const ROTATE_MS = 7000;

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
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760">' +
      '<defs>' +
        '<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#17191f"/><stop offset="48%" stop-color="#2c303a"/><stop offset="100%" stop-color="#0b0c10"/></linearGradient>' +
        '<radialGradient id="spot" cx="56%" cy="32%" r="48%"><stop offset="0%" stop-color="#f2e6d8" stop-opacity=".46"/><stop offset="44%" stop-color="#a8917d" stop-opacity=".16"/><stop offset="100%" stop-color="#0b0c10" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="beam" x1="0" y1="0" x2=".9" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity=".22"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></linearGradient>' +
      '</defs>' +
      '<rect width="1200" height="760" fill="url(#bg)"/>' +
      '<rect width="1200" height="760" fill="url(#spot)"/>' +
      '<polygon points="440,0 740,0 1020,760 660,760" fill="url(#beam)"/>' +
      '<circle cx="630" cy="310" r="142" fill="none" stroke="#f0e4d6" stroke-opacity=".16" stroke-width="1"/>' +
      '<path d="M0 570 Q340 532 690 564 T1200 548 L1200 760 L0 760Z" fill="#090a0e" opacity=".76"/>' +
      '</svg>'
    );
    const amberSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760">' +
      '<defs>' +
        '<linearGradient id="g" x1="0" y1="0" x2=".6" y2="1"><stop offset="0%" stop-color="#2a1d19"/><stop offset="52%" stop-color="#5c392d"/><stop offset="100%" stop-color="#110d0d"/></linearGradient>' +
        '<radialGradient id="r" cx="62%" cy="34%" r="46%"><stop offset="0%" stop-color="#f5c694" stop-opacity=".54"/><stop offset="52%" stop-color="#c47e54" stop-opacity=".18"/><stop offset="100%" stop-color="#110d0d" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<rect width="1200" height="760" fill="url(#g)"/><rect width="1200" height="760" fill="url(#r)"/>' +
      '<path d="M0 520 Q380 468 780 518 T1200 490 L1200 760 L0 760Z" fill="#0d0a0a" opacity=".72"/>' +
      '</svg>'
    );
    out.push({ key: 'demo-studio', src: studioSvg, caption: 'STUDIO LIGHT / EDITORIAL 01' });
    const avas = window.IGSAvatars || {};
    const seen = new Set();
    (chars || []).forEach((c) => {
      const a = avas[c.name];
      if (a && a.src && !seen.has(a.src)) {
        seen.add(a.src);
        out.push({ key: 'ava-' + c.name, src: a.src, caption: c.name + ' / PORTRAIT', isSprite: true });
      }
    });
    out.push({ key: 'demo-amber', src: amberSvg, caption: 'GOLDEN HOUR / ISSUE 02' });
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
    if (!root._pvState) root._pvState = { charIdx: -1, cgIdx: 0, hovered: false, timer: null, covers: [], last: null };
    const st = root._pvState;
    if (st.charIdx < 0 || st.charIdx >= chars.length) st.charIdx = focusIndex(chars, D);
    if (covers.length && (st.cgIdx < 0 || st.cgIdx >= covers.length)) st.cgIdx = 0;
    st.covers = covers;
    return st;
  }

  function applyCoverColor(root, src) {
    if (!S || typeof S.sampleColor !== 'function') return;
    const token = (root._pvColorToken = (root._pvColorToken || 0) + 1);
    const box = root.querySelector('.pv-poster, .pv-strip');
    if (!box || box.classList.contains('is-neg')) return;
    if (!src) { box.style.removeProperty('--pv-lime'); return; }
    S.sampleColor(src, (pal) => {
      if (root._pvColorToken !== token) return;
      const cur = root.querySelector('.pv-poster, .pv-strip');
      if (!cur || cur.classList.contains('is-neg')) return;
      if (!pal) { cur.style.removeProperty('--pv-lime'); return; }
      cur.style.setProperty('--pv-lime', pal.neon);
    });
  }

  function syncSlide(root) {
    const st = root._pvState;
    if (!st || !st.covers.length) return;
    const total = st.covers.length;
    const idx = ((st.cgIdx % total) + total) % total;
    st.cgIdx = idx;
    const cur = st.covers[idx];
    root.querySelectorAll('.pv-cover-img, .pv-strip-img').forEach((el) => {
      el.classList.toggle('is-active', Number(el.getAttribute('data-pv-ci')) === idx);
    });
    const badge = root.querySelector('.pv-cg-idx');
    if (badge) badge.textContent = `${pad2(idx + 1)} / ${pad2(total)}`;
    const cap = root.querySelector('.pv-caption');
    if (cap) cap.textContent = (cur && (cur.caption || cur.tag)) || 'COVER STORY';
    applyCoverColor(root, cur && cur.src);
  }

  function stepCover(root, delta) {
    const st = root._pvState;
    if (!st || st.covers.length <= 1) return;
    st.cgIdx = (st.cgIdx + delta + st.covers.length) % st.covers.length;
    syncSlide(root);
  }

  function ensureTimer(root) {
    const st = root._pvState;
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
    if (root._pvBound) return;
    root._pvBound = true;
    root.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pv-char]');
      if (pick && root._pvState && root._pvState.last) {
        const next = Number(pick.getAttribute('data-pv-char'));
        if (Number.isInteger(next)) {
          root._pvState.charIdx = next;
          const { D, opt } = root._pvState.last;
          concept.render(root, D, opt);
        }
        return;
      }
      if (e.target.closest('[data-pv-prev]')) { stepCover(root, -1); return; }
      if (e.target.closest('[data-pv-next]')) { stepCover(root, 1); return; }
    });
    root.addEventListener('mouseenter', () => { if (root._pvState) root._pvState.hovered = true; });
    root.addEventListener('mouseleave', () => { if (root._pvState) root._pvState.hovered = false; });
  }

  function imgsHtml(covers, activeIdx, cls) {
    return covers.map((cv, i) =>
      `<span class="${cls} ${cv.isSprite ? 'is-sprite' : ''} ${i === activeIdx ? 'is-active' : ''}" data-pv-ci="${i}" style="background-image:url('${esc(cv.src)}')"></span>`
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
    const meta = D.posterMeta || {};
    const masthead = String((meta.worldEn && meta.worldEn !== 'AFFECTION') ? meta.worldEn : 'EDITION').toUpperCase();
    const bg = covers.length
      ? imgsHtml(covers, cgIdx, 'pv-strip-img')
      : `<span class="pv-strip-ph" aria-hidden="true">${esc(masthead)}</span>`;
    const others = chars.filter((_, i) => i !== charIdx).slice(0, 2).map((c) =>
      `<span>${esc(c.name)}<span class="pv-strip-other-num">${S.minus(c.dims.好感)}</span></span>`
    ).join('');
    return `<div class="pv-strip ${neg ? 'is-neg' : ''}">` +
      `<div class="pv-strip-bg">${bg}</div>` +
      `<div class="pv-strip-scrim" aria-hidden="true"></div>` +
      `<button type="button" class="pv-strip-hit" data-sb-toggle aria-expanded="false" aria-label="展开欧美潮流杂志海报">` +
        `<div class="pv-strip-left">` +
          `<span class="pv-strip-kicker">${esc(masthead)} · NO.${pad2(charIdx + 1)}</span>` +
          `<div class="pv-strip-main">` +
            `<span class="pv-strip-name">${esc(active.name)}</span>` +
            `<span class="pv-strip-tag">${esc(active.stage || (neg ? 'COLD' : 'PULSE'))}</span>` +
          `</div>` +
          (others ? `<div class="pv-strip-others">${others}</div>` : '') +
        `</div>` +
        `<div class="pv-strip-right">` +
          `<span class="pv-strip-score"><span class="pv-strip-num">${S.minus(v)}</span>${deltaSpan(d, false, 'pv-strip-delta')}</span>` +
          `<span class="pv-strip-more">MORE</span>` +
        `</div>` +
      `</button>` +
    `</div>`;
  }

  function posterHtml(chars, charIdx, covers, cgIdx, D) {
    const active = chars[charIdx] || chars[0];
    const v = active.dims.好感, neg = v < 0, d = D.delta(active, '好感');
    const meta = D.posterMeta || {};
    const rawTitle = String(meta.title || '').trim();
    const asciiTitle = rawTitle && rawTitle !== 'Immersive Galgame System' && /^[A-Za-z0-9\s.&'-]{2,18}$/.test(rawTitle) ? rawTitle : '';
    const masthead = (asciiTitle || String((meta.worldEn && meta.worldEn !== 'AFFECTION') ? meta.worldEn : 'STILLNESS')).toUpperCase();
    const issueTitle = rawTitle && rawTitle !== 'Immersive Galgame System' ? rawTitle : 'SPECIAL EDITION';
    const curCover = covers[cgIdx] || null;
    const capText = (curCover && (curCover.caption || curCover.tag)) || 'COVER STORY';

    const artBody = covers.length
      ? imgsHtml(covers, cgIdx, 'pv-cover-img')
      : `<div class="pv-empty-art" aria-hidden="true"><span class="pv-empty-glyph">${esc(masthead[0] || 'V')}</span></div>`;

    const cgNav = covers.length > 1
      ? `<span class="pv-cg-nav">` +
          `<button type="button" class="pv-cg-btn" data-pv-prev aria-label="上一张封面">\u2039</button>` +
          `<span class="pv-cg-idx">${pad2(cgIdx + 1)} / ${pad2(covers.length)}</span>` +
          `<button type="button" class="pv-cg-btn" data-pv-next aria-label="下一张封面">\u203a</button>` +
        `</span>`
      : `<span class="pv-cg-nav"><span class="pv-cg-idx">01 / 01</span></span>`;

    const dims = (D.secondary || []).map((k) => {
      const bad = k === '芥蒂';
      const val = Number(active.dims[k]) || 0;
      const kd = D.delta(active, k);
      return `<span class="pv-dim"><span class="pv-dim-k">${esc(k)}</span><span class="pv-dim-v">${S.minus(val)}${deltaSpan(kd, bad, 'pv-dim-d')}</span></span>`;
    }).join('');

    const cast = chars.length > 1
      ? `<nav class="pv-cast" aria-label="切换杂志封面人物">${chars.map((c, i) => {
          const cv = c.dims.好感, cneg = cv < 0;
          return `<button type="button" class="pv-cast-btn ${i === charIdx ? 'is-active' : ''} ${cneg ? 'is-neg' : ''}" data-pv-char="${i}" aria-pressed="${i === charIdx}">` +
            `<span>${esc(c.name)}</span><span class="pv-cast-num">${S.minus(cv)}</span></button>`;
        }).join('')}</nav>`
      : '';

    const heroList = (D.hero || []).filter(Boolean);
    const heroHtml = heroList.length
      ? `<div class="pv-hero-list d-hero">${heroList.map((h) => {
          const warn = S.heroWarn(h);
          const text = h.unit ? `${h.text} ${h.unit}` : h.text;
          return `<span class="pv-hitem ${warn ? 'is-warn' : ''}"><span class="pv-hitem-k">${esc(h.label)}</span><span class="pv-hitem-v">${esc(text)}</span></span>`;
        }).join('')}</div>`
      : '';

    return `<div class="pv-poster ${neg ? 'is-neg' : ''}">` +
      `<div class="pv-canvas">${artBody}</div>` +
      `<div class="pv-veil-top" aria-hidden="true"></div>` +
      `<div class="pv-veil-bot" aria-hidden="true"></div>` +
      `<div class="pv-head">` +
        `<div class="pv-head-left">` +
          `<div class="pv-masthead pv-logo">${esc(masthead)}</div>` +
          `<div class="pv-head-meta">NO.${pad2(charIdx + 1)} · ${esc(issueTitle)}</div>` +
        `</div>` +
        `<div class="pv-head-right">${cgNav}<button type="button" class="pv-close" data-sb-toggle aria-expanded="true" aria-label="收起杂志封面">CLOSE</button></div>` +
      `</div>` +
      `<div class="pv-foot">` +
        `<div class="pv-foot-main">` +
          `<div class="pv-id-col">` +
            `<span class="pv-stage-pill">${esc(active.stage || (neg ? 'COLD DISTANCE' : 'IN FOCUS'))}</span>` +
            `<div class="pv-name">${esc(active.name)}</div>` +
            `<div class="pv-caption">${esc(capText)}</div>` +
          `</div>` +
          `<div class="pv-num-col">` +
            `<div class="pv-score"><span class="pv-score-num">${S.minus(v)}</span>${deltaSpan(d, false, 'pv-delta')}</div>` +
            `<div class="pv-dims">${dims}</div>` +
          `</div>` +
        `</div>` +
        `<div class="pv-foot-sub">${heroHtml}${cast}</div>` +
      `</div>` +
    `</div>`;
  }

  const concept = {
    id: 'poster-vogue',
    needsCgs: true,
    render(root, D, opt) {
      root.classList.add('pv-root');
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

  window.IGSConceptPosterVogue = concept;
  window.IGSConcept = concept;
})();
