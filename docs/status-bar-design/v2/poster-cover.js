/* 重图文艺大海报状态栏（日系文艺电影海报 / 满版重图独立画刊封面） */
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

  function meter(val, delta) {
    const cur = Math.max(0, Math.min(100, Math.abs(Number(val) || 0)));
    const d = Number(delta) || 0;
    const prev = Math.max(0, Math.min(100, Math.abs((Number(val) || 0) - d)));
    const hasShift = d !== 0 && prev !== cur;
    return { cur, hasShift, start: Math.min(prev, cur), span: Math.abs(cur - prev) };
  }

  /* 仅用于独立 HTML 预览页的文艺电影剧照示意（真实酒馆中优先展示当前聊天的 CG 与角色卡封面） */
  function demoCovers(chars) {
    const out = [];
    const rainSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720">' +
      '<defs>' +
        '<linearGradient id="sky" x1="0" y1="0" x2=".4" y2="1"><stop offset="0%" stop-color="#223244"/><stop offset="46%" stop-color="#4e6578"/><stop offset="76%" stop-color="#9b8b7c"/><stop offset="100%" stop-color="#35343c"/></linearGradient>' +
        '<radialGradient id="sun" cx="34%" cy="42%" r="44%"><stop offset="0%" stop-color="#f8e6c6" stop-opacity=".92"/><stop offset="38%" stop-color="#dfba8c" stop-opacity=".38"/><stop offset="100%" stop-color="#4e6578" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#26323e" stop-opacity=".75"/><stop offset="100%" stop-color="#11151b" stop-opacity=".96"/></linearGradient>' +
      '</defs>' +
      '<rect width="1200" height="720" fill="url(#sky)"/>' +
      '<rect width="1200" height="720" fill="url(#sun)"/>' +
      '<circle cx="408" cy="292" r="62" fill="#fbf0d9" opacity=".82"/>' +
      '<path d="M0 430 Q190 368 390 408 T840 382 T1200 412 L1200 720 L0 720Z" fill="#2b3845" opacity=".68"/>' +
      '<path d="M0 476 Q260 442 540 468 T1200 454 L1200 720 L0 720Z" fill="url(#water)"/>' +
      '<g opacity=".34" fill="#f6e3c2"><ellipse cx="408" cy="518" rx="92" ry="5"/><ellipse cx="408" cy="544" rx="64" ry="3.5"/><ellipse cx="408" cy="568" rx="38" ry="2.5"/></g>' +
      '<path d="M0 78 L340 166 L326 184 L0 102Z" fill="#131922" opacity=".78"/>' +
      '<path d="M980 0 Q920 120 848 192 Q900 184 958 148 Q1010 118 1060 0Z" fill="#18212b" opacity=".52"/>' +
      '<g stroke="#f4ebdc" stroke-opacity=".2" stroke-width="1.2"><line x1="184" y1="142" x2="156" y2="338"/><line x1="252" y1="158" x2="224" y2="366"/><line x1="620" y1="40" x2="588" y2="270"/><line x1="812" y1="74" x2="782" y2="310"/></g>' +
      '</svg>'
    );
    const mistSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720">' +
      '<defs>' +
        '<linearGradient id="g" x1="0" y1="0" x2=".6" y2="1"><stop offset="0%" stop-color="#1f3133"/><stop offset="48%" stop-color="#486866"/><stop offset="82%" stop-color="#8da59c"/><stop offset="100%" stop-color="#232c2d"/></linearGradient>' +
        '<radialGradient id="m" cx="38%" cy="34%" r="48%"><stop offset="0%" stop-color="#eef4ea" stop-opacity=".86"/><stop offset="46%" stop-color="#b5cfc3" stop-opacity=".24"/><stop offset="100%" stop-color="#1f3133" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<rect width="1200" height="720" fill="url(#g)"/><rect width="1200" height="720" fill="url(#m)"/>' +
      '<path d="M0 390 Q210 296 440 364 T920 318 T1200 356 L1200 720 L0 720Z" fill="#2d4544" opacity=".62"/>' +
      '<path d="M0 462 Q310 388 610 448 T1200 412 L1200 720 L0 720Z" fill="#1d3031" opacity=".82"/>' +
      '<path d="M0 546 Q290 502 640 538 T1200 510 L1200 720 L0 720Z" fill="#121e20" opacity=".92"/>' +
      '<circle cx="456" cy="240" r="46" fill="#f4f7f0" opacity=".76"/>' +
      '</svg>'
    );
    out.push({ key: 'demo-rain', src: rainSvg, caption: '雨檐初霁 · 场景剧照' });
    const avas = window.IGSAvatars || {};
    const seen = new Set();
    (chars || []).forEach((c) => {
      const a = avas[c.name];
      if (a && a.src && !seen.has(a.src)) {
        seen.add(a.src);
        out.push({ key: 'ava-' + c.name, src: a.src, caption: c.name + ' · 人物定格', isSprite: true });
      }
    });
    out.push({ key: 'demo-mist', src: mistSvg, caption: '山色空蒙 · 记忆留白' });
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
    if (!root._pcvState) root._pcvState = { charIdx: -1, cgIdx: 0, hovered: false, timer: null, covers: [], last: null };
    const st = root._pcvState;
    if (st.charIdx < 0 || st.charIdx >= chars.length) st.charIdx = focusIndex(chars, D);
    if (covers.length && (st.cgIdx < 0 || st.cgIdx >= covers.length)) st.cgIdx = 0;
    st.covers = covers;
    return st;
  }

  function applyCoverColor(root, src) {
    if (!S || typeof S.sampleColor !== 'function') return;
    const token = (root._pcvColorToken = (root._pcvColorToken || 0) + 1);
    const box = root.querySelector('.pcv-poster, .pcv-strip');
    if (!box || box.classList.contains('is-neg')) return;
    if (!src) {
      box.style.removeProperty('--pcv-seal');
      box.style.removeProperty('--pcv-accent');
      return;
    }
    S.sampleColor(src, (pal) => {
      if (root._pcvColorToken !== token) return;
      const cur = root.querySelector('.pcv-poster, .pcv-strip');
      if (!cur || cur.classList.contains('is-neg')) return;
      if (!pal) {
        cur.style.removeProperty('--pcv-seal');
        cur.style.removeProperty('--pcv-accent');
        return;
      }
      cur.style.setProperty('--pcv-seal', pal.muted);
      cur.style.setProperty('--pcv-accent', pal.warm);
    });
  }

  function syncCoverSlide(root) {
    const st = root._pcvState;
    if (!st || !st.covers.length) return;
    const total = st.covers.length;
    const idx = ((st.cgIdx % total) + total) % total;
    st.cgIdx = idx;
    const cur = st.covers[idx];
    root.querySelectorAll('.pcv-cover-img, .pcv-strip-img').forEach((el) => {
      el.classList.toggle('is-active', Number(el.getAttribute('data-pcv-ci')) === idx);
    });
    const badge = root.querySelector('.pcv-cg-idx');
    if (badge) badge.textContent = `${pad2(idx + 1)} / ${pad2(total)}`;
    const cap = root.querySelector('.pcv-cap-micro');
    if (cap) cap.textContent = (cur && (cur.caption || cur.tag)) || '剧情留影';
    applyCoverColor(root, cur && cur.src);
  }

  function stepCover(root, delta) {
    const st = root._pcvState;
    if (!st || st.covers.length <= 1) return;
    st.cgIdx = (st.cgIdx + delta + st.covers.length) % st.covers.length;
    syncCoverSlide(root);
  }

  function ensureTimer(root) {
    const st = root._pcvState;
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
    if (root._pcvBound) return;
    root._pcvBound = true;
    root.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pcv-char]');
      if (pick && root._pcvState && root._pcvState.last) {
        const next = Number(pick.getAttribute('data-pcv-char'));
        if (Number.isInteger(next)) {
          root._pcvState.charIdx = next;
          const { D, opt } = root._pcvState.last;
          concept.render(root, D, opt);
        }
        return;
      }
      if (e.target.closest('[data-pcv-prev]')) { stepCover(root, -1); return; }
      if (e.target.closest('[data-pcv-next]')) { stepCover(root, 1); return; }
    });
    root.addEventListener('mouseenter', () => { if (root._pcvState) root._pcvState.hovered = true; });
    root.addEventListener('mouseleave', () => { if (root._pcvState) root._pcvState.hovered = false; });
  }

  function imgsHtml(covers, activeIdx, cls) {
    return covers.map((cv, i) =>
      `<span class="${cls} ${cv.isSprite ? 'is-sprite' : ''} ${i === activeIdx ? 'is-active' : ''}" data-pcv-ci="${i}" style="background-image:url('${esc(cv.src)}')"></span>`
    ).join('');
  }

  const chevron = (up) => '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">' +
    (up ? '<path d="M2.5 7.5 L6 4 L9.5 7.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>'
        : '<path d="M2.5 4.5 L6 8 L9.5 4.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>') + '</svg>';

  function stripHtml(chars, charIdx, covers, cgIdx, D) {
    const active = chars[charIdx] || chars[0];
    const v = active.dims.好感, neg = v < 0, d = D.delta(active, '好感');
    const meta = D.posterMeta || {};
    const mastTitle = String(meta.title && meta.title !== 'Immersive Galgame System' ? meta.title : '人物纪事');
    const bg = covers.length
      ? imgsHtml(covers, cgIdx, 'pcv-strip-img')
      : `<span class="pcv-strip-ph" aria-hidden="true">${esc((active.name || '卷')[0])}</span>`;
    const others = chars.filter((_, i) => i !== charIdx).slice(0, 2).map((c) =>
      `<span>${esc(c.name)}<span class="pcv-strip-onum">${S.minus(c.dims.好感)}</span></span>`
    ).join('');
    const dHtml = d ? `<span class="pcv-strip-delta ${d < 0 ? 'is-down' : ''}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>` : '';
    return `<div class="pcv-strip ${neg ? 'is-neg' : ''}">` +
      `<div class="pcv-strip-bg">${bg}</div>` +
      `<div class="pcv-strip-scrim" aria-hidden="true"></div>` +
      `<div class="pcv-strip-rule" aria-hidden="true"></div>` +
      `<button type="button" class="pcv-strip-hit" data-sb-toggle aria-expanded="false" aria-label="展开中式文艺大海报">` +
        `<div class="pcv-strip-left">` +
          `<span class="pcv-strip-top">No. ${pad2(chars.length)} · ${esc(mastTitle)}</span>` +
          `<div class="pcv-strip-main">` +
            `<span class="pcv-strip-name">${esc(active.name)}</span>` +
            `<span class="pcv-strip-stage">${esc(active.stage || (neg ? '疏离' : '微光'))}</span>` +
          `</div>` +
          (others ? `<div class="pcv-strip-others">${others}</div>` : '') +
        `</div>` +
        `<div class="pcv-strip-right">` +
          `<span class="pcv-strip-score"><span class="pcv-strip-num">${S.minus(v)}</span>${dHtml}</span>` +
          `<span class="pcv-strip-seal" aria-hidden="true">${esc((active.name || '印')[0])}</span>` +
          `<span class="pcv-strip-more">展开</span>` +
        `</div>` +
      `</button>` +
    `</div>`;
  }

  function deltaSpan(d, bad, cls) {
    if (!d) return '';
    const good = bad ? d < 0 : d > 0;
    return `<span class="${cls} ${good ? '' : 'is-down'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>`;
  }

  function posterHtml(chars, charIdx, covers, cgIdx, D) {
    const active = chars[charIdx] || chars[0];
    const v = active.dims.好感, neg = v < 0, d = D.delta(active, '好感');
    const m = meter(v, d);
    const meta = D.posterMeta || {};
    const bookTitle = String(meta.title && meta.title !== 'Immersive Galgame System' ? meta.title : '人物纪事');
    const worldEn = neg ? 'Estranged' : String(meta.worldEn || 'Stillness');
    const curCover = covers[cgIdx] || null;
    const capText = (curCover && (curCover.caption || curCover.tag)) || (active.name + ' · 剧照');

    const artBody = covers.length
      ? imgsHtml(covers, cgIdx, 'pcv-cover-img')
      : `<div class="pcv-empty-art" aria-hidden="true"><span class="pcv-empty-glyph">${esc((active.name || '诗')[0])}</span></div>`;

    const cgNav = covers.length > 1
      ? `<span class="pcv-cg-nav">` +
          `<button type="button" class="pcv-cg-btn" data-pcv-prev aria-label="上一张剧照">\u2039</button>` +
          `<span class="pcv-cg-idx">${pad2(cgIdx + 1)} / ${pad2(covers.length)}</span>` +
          `<button type="button" class="pcv-cg-btn" data-pcv-next aria-label="下一张剧照">\u203a</button>` +
        `</span>`
      : '';

    const castBar = chars.length > 1
      ? `<nav class="pcv-cast-bar" aria-label="切换海报人物">${chars.map((c, i) => {
          const cv = c.dims.好感, cneg = cv < 0;
          return `<button type="button" class="pcv-cast-btn ${i === charIdx ? 'is-active' : ''} ${cneg ? 'is-neg' : ''}" data-pcv-char="${i}" aria-pressed="${i === charIdx}">` +
            `<span>${esc(c.name)}</span><span class="pcv-cast-num">${S.minus(cv)}</span></button>`;
        }).join('')}</nav>`
      : '';

    const dims = (D.secondary || []).map((k) => {
      const bad = k === '芥蒂';
      const val = Number(active.dims[k]) || 0;
      const kd = D.delta(active, k);
      return `<span class="pcv-item"><span class="pcv-item-k">${esc(k)}</span><span class="pcv-item-v">${S.minus(val)}${deltaSpan(kd, bad, 'pcv-item-d')}</span></span>`;
    }).join('');

    const heroList = (D.hero || []).filter(Boolean);
    const heroHtml = heroList.length
      ? `<div class="pcv-hero-list d-hero">${heroList.map((h) => {
          const warn = S.heroWarn(h);
          const text = h.unit ? `${h.text} ${h.unit}` : h.text;
          return `<span class="pcv-item ${warn ? 'is-warn' : ''}"><span class="pcv-item-k">${esc(h.label)}</span><span class="pcv-item-v">${esc(text)}</span></span>`;
        }).join('')}</div>`
      : '';

    return `<div class="pcv-poster ${neg ? 'is-neg' : ''}">` +
      `<div class="pcv-canvas">${artBody}</div>` +
      `<div class="pcv-veil-top" aria-hidden="true"></div>` +
      `<div class="pcv-veil-side" aria-hidden="true"></div>` +
      `<div class="pcv-veil-bot" aria-hidden="true"></div>` +
      `<div class="pcv-inner-rule" aria-hidden="true"></div>` +
      `<div class="pcv-top">` +
        `<span class="pcv-top-left"><span class="pcv-issue">No. ${pad2(chars.length)}</span><span class="pcv-mast-title">${esc(bookTitle)}</span></span>` +
        `<span class="pcv-top-right">${cgNav}<button type="button" class="pcv-close" data-sb-toggle aria-expanded="true" aria-label="收起文艺海报"><span>收起</span>${chevron(true)}</button></span>` +
      `</div>` +
      `<div class="pcv-vertical">` +
        `<div class="pcv-vname-col"><span class="pcv-name">${esc(active.name)}</span><span class="pcv-seal" aria-hidden="true">${esc((active.name || '印')[0])}</span></div>` +
        `<div class="pcv-vsub-col"><span class="pcv-vline" aria-hidden="true"></span><span class="pcv-vstage">${esc(active.stage || (neg ? '疏离' : '如初'))}</span><span class="pcv-ven" aria-hidden="true">${esc(worldEn)}</span></div>` +
      `</div>` +
      `<div class="pcv-billing">` +
        `<div class="pcv-row-main">` +
          `<div class="pcv-favor-cluster">` +
            `<span class="pcv-score"><span class="pcv-score-num">${S.minus(v)}</span>${deltaSpan(d, false, 'pcv-delta')}</span>` +
            `<div class="pcv-gauge-wrap">` +
              `<span class="pcv-cap-micro">${esc(capText)}</span>` +
              `<div class="pcv-scale-track" aria-hidden="true">` +
                `<span class="pcv-scale-base"></span>` +
                `<span class="pcv-scale-fill" style="width:${m.cur}%"></span>` +
                (m.hasShift ? `<span class="pcv-scale-shift" style="left:${m.start}%;width:${Math.max(3, m.span)}%"></span>` : '') +
                `<span class="pcv-scale-pip ${d ? 'is-hot' : ''}" style="left:${m.cur}%"></span>` +
              `</div>` +
            `</div>` +
          `</div>` +
          castBar +
        `</div>` +
        `<div class="pcv-credits"><div class="pcv-dims">${dims}</div>${heroHtml}</div>` +
      `</div>` +
    `</div>`;
  }

  const concept = {
    id: 'poster',
    needsCgs: true,
    render(root, D, opt) {
      root.classList.add('pcv-root');
      const wide = (opt && opt.w >= 560);
      root.dataset.wide = String(wide);
      const chars = D.chars || [];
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

  window.IGSConceptPosterCover = concept;
  window.IGSConcept = concept;
})();
