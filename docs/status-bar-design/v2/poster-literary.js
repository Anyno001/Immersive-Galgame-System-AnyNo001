/* 日系温柔文艺 · 无边框电影海报状态栏 */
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

  /* 仅用于独立 HTML 预览页的日系电影剧照示意（真实酒馆中优先展示当前聊天的 CG 与角色卡封面） */
  function demoCovers(chars) {
    const out = [];
    const avas = window.IGSAvatars || {};
    const seen = new Set();
    (chars || []).forEach((c) => {
      const a = avas[c.name];
      if (a && a.src && !seen.has(a.src)) {
        seen.add(a.src);
        out.push({ key: 'ava-' + c.name, src: a.src, caption: c.name + ' · 人物定格', isSprite: true });
      }
    });
    const duskSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720">' +
      '<defs>' +
        '<linearGradient id="sky" x1="0" y1="0" x2=".3" y2="1"><stop offset="0%" stop-color="#1c2b3a"/><stop offset="48%" stop-color="#48637a"/><stop offset="78%" stop-color="#a88c7b"/><stop offset="100%" stop-color="#2c2a32"/></linearGradient>' +
        '<radialGradient id="glow" cx="38%" cy="44%" r="44%"><stop offset="0%" stop-color="#f9e9cc" stop-opacity=".9"/><stop offset="42%" stop-color="#dfba8c" stop-opacity=".34"/><stop offset="100%" stop-color="#48637a" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<rect width="1200" height="720" fill="url(#sky)"/>' +
      '<rect width="1200" height="720" fill="url(#glow)"/>' +
      '<circle cx="440" cy="306" r="56" fill="#fcf2dc" opacity=".82"/>' +
      '<path d="M0 448 Q220 392 480 426 T980 402 T1200 428 L1200 720 L0 720Z" fill="#23303d" opacity=".76"/>' +
      '<path d="M0 506 Q300 478 620 496 T1200 486 L1200 720 L0 720Z" fill="#121820" opacity=".92"/>' +
      '<g opacity=".3" fill="#f7e6c8"><ellipse cx="440" cy="542" rx="88" ry="4.5"/><ellipse cx="440" cy="566" rx="58" ry="3"/></g>' +
      '</svg>'
    );
    const seaSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720">' +
      '<defs>' +
        '<linearGradient id="g" x1="0" y1="0" x2=".5" y2="1"><stop offset="0%" stop-color="#1d3238"/><stop offset="52%" stop-color="#4e7478"/><stop offset="86%" stop-color="#9db5b0"/><stop offset="100%" stop-color="#243033"/></linearGradient>' +
        '<radialGradient id="m" cx="42%" cy="32%" r="50%"><stop offset="0%" stop-color="#f0f5ef" stop-opacity=".86"/><stop offset="48%" stop-color="#b6d2cc" stop-opacity=".22"/><stop offset="100%" stop-color="#1d3238" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<rect width="1200" height="720" fill="url(#g)"/><rect width="1200" height="720" fill="url(#m)"/>' +
      '<path d="M0 416 Q260 356 540 396 T1200 374 L1200 720 L0 720Z" fill="#274046" opacity=".68"/>' +
      '<path d="M0 500 Q340 474 720 492 T1200 480 L1200 720 L0 720Z" fill="#152428" opacity=".9"/>' +
      '</svg>'
    );
    out.push({ key: 'demo-dusk', src: duskSvg, caption: '雨檐初霁 · 电影剧照' });
    out.push({ key: 'demo-sea', src: seaSvg, caption: '海街暮色 · 记忆留白' });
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
    if (!root._plitState) root._plitState = { charIdx: -1, cgIdx: 0, hovered: false, timer: null, covers: [], last: null };
    const st = root._plitState;
    if (st.charIdx < 0 || st.charIdx >= chars.length) st.charIdx = focusIndex(chars, D);
    if (covers.length && (st.cgIdx < 0 || st.cgIdx >= covers.length)) st.cgIdx = 0;
    st.covers = covers;
    return st;
  }

  function applyCoverColor(root, src) {
    if (!S || typeof S.sampleColor !== 'function') return;
    const token = (root._plitColorToken = (root._plitColorToken || 0) + 1);
    const box = root.querySelector('.plit-poster, .plit-strip');
    if (!box || box.classList.contains('is-neg')) return;
    if (!src) {
      box.style.removeProperty('--plit-accent');
      box.style.removeProperty('--plit-seal');
      return;
    }
    S.sampleColor(src, (pal) => {
      if (root._plitColorToken !== token) return;
      const cur = root.querySelector('.plit-poster, .plit-strip');
      if (!cur || cur.classList.contains('is-neg')) return;
      if (!pal) {
        cur.style.removeProperty('--plit-accent');
        cur.style.removeProperty('--plit-seal');
        return;
      }
      cur.style.setProperty('--plit-accent', pal.warm || pal.block);
      cur.style.setProperty('--plit-seal', pal.muted || pal.block);
    });
  }

  function syncCoverSlide(root) {
    const st = root._plitState;
    if (!st || !st.covers.length) return;
    const total = st.covers.length;
    const idx = ((st.cgIdx % total) + total) % total;
    st.cgIdx = idx;
    const cur = st.covers[idx];
    root.querySelectorAll('.plit-cover-img, .plit-strip-img').forEach((el) => {
      el.classList.toggle('is-active', Number(el.getAttribute('data-plit-ci')) === idx);
    });
    const badge = root.querySelector('.plit-cg-idx');
    if (badge) badge.textContent = `${pad2(idx + 1)} / ${pad2(total)}`;
    const cap = root.querySelector('.plit-cap-text');
    if (cap) cap.textContent = (cur && (cur.caption || cur.tag)) || 'Prologue Edition';
    applyCoverColor(root, cur && cur.src);
  }

  function stepCover(root, delta) {
    const st = root._plitState;
    if (!st || st.covers.length <= 1) return;
    st.cgIdx = (st.cgIdx + delta + st.covers.length) % st.covers.length;
    syncCoverSlide(root);
  }

  function ensureTimer(root) {
    const st = root._plitState;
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
    if (root._plitBound) return;
    root._plitBound = true;
    root.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-plit-char]');
      if (pick && root._plitState && root._plitState.last) {
        const next = Number(pick.getAttribute('data-plit-char'));
        if (Number.isInteger(next)) {
          root._plitState.charIdx = next;
          const { D, opt } = root._plitState.last;
          concept.render(root, D, opt);
        }
        return;
      }
      if (e.target.closest('[data-plit-prev]')) { stepCover(root, -1); return; }
      if (e.target.closest('[data-plit-next]')) { stepCover(root, 1); return; }
    });
    root.addEventListener('mouseenter', () => { if (root._plitState) root._plitState.hovered = true; });
    root.addEventListener('mouseleave', () => { if (root._plitState) root._plitState.hovered = false; });
  }

  function imgsHtml(covers, activeIdx, cls) {
    return covers.map((cv, i) =>
      `<span class="${cls} ${cv.isSprite ? 'is-sprite' : ''} ${i === activeIdx ? 'is-active' : ''}" data-plit-ci="${i}" style="background-image:url('${esc(cv.src)}')"></span>`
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
    const mastTitle = String(meta.title && meta.title !== 'Immersive Galgame System' ? meta.title : '静候启幕');
    const bg = covers.length
      ? imgsHtml(covers, cgIdx, 'plit-strip-img')
      : `<span class="plit-strip-ph" aria-hidden="true">${esc((active.name || '幕')[0])}</span>`;
    const others = chars.filter((_, i) => i !== charIdx).slice(0, 2).map((c) =>
      `<span>${esc(c.name)}<span class="plit-strip-onum">${S.minus(c.dims.好感)}</span></span>`
    ).join('');
    const dHtml = d ? `<span class="plit-strip-delta ${d < 0 ? 'is-down' : ''}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>` : '';
    return `<div class="plit-strip ${neg ? 'is-neg' : ''}">` +
      `<div class="plit-strip-bg">${bg}</div>` +
      `<div class="plit-strip-veil" aria-hidden="true"></div>` +
      `<button type="button" class="plit-strip-hit" data-sb-toggle aria-expanded="false" aria-label="展开日系温柔文艺海报">` +
        `<div class="plit-strip-left">` +
          `<div class="plit-strip-brand"><span class="plit-dot" aria-hidden="true"></span><span class="plit-brand-en">IGS</span><span class="plit-brand-rule" aria-hidden="true"></span><span class="plit-brand-sub">${esc(mastTitle)}</span></div>` +
          `<div class="plit-strip-main">` +
            `<span class="plit-strip-name">${esc(active.name)}</span>` +
            `<span class="plit-strip-stage">${esc(active.stage || (neg ? '疏离' : '微光'))}</span>` +
          `</div>` +
          (others ? `<div class="plit-strip-others">${others}</div>` : '') +
        `</div>` +
        `<div class="plit-strip-right">` +
          `<span class="plit-strip-score"><span class="plit-strip-num">${S.minus(v)}</span>${dHtml}</span>` +
          `<span class="plit-seal" aria-hidden="true">${esc((active.name || '幕')[0])}</span>` +
          `<span class="plit-strip-more"><span>展开</span><span class="plit-strip-arrow" aria-hidden="true">→</span></span>` +
        `</div>` +
      `</button>` +
    `</div>`;
  }

  function posterHtml(chars, charIdx, covers, cgIdx, D) {
    const active = chars[charIdx] || chars[0];
    const v = active.dims.好感, neg = v < 0, d = D.delta(active, '好感');
    const m = meter(v, d);
    const meta = D.posterMeta || {};
    const bookTitle = String(meta.title && meta.title !== 'Immersive Galgame System' ? meta.title : '静候启幕');
    const curCover = covers[cgIdx] || null;
    const capText = (curCover && (curCover.caption || curCover.tag)) || (active.name + ' · 剧照');
    const worldSub = neg ? '冷雾' : (meta.worldZh || '序章');

    const artBody = covers.length
      ? imgsHtml(covers, cgIdx, 'plit-cover-img')
      : `<div class="plit-empty-art" aria-hidden="true"><span class="plit-empty-glyph">${esc((active.name || '幕')[0])}</span></div>`;

    const cgNav = covers.length > 1
      ? `<span class="plit-cg-nav">` +
          `<button type="button" class="plit-cg-btn" data-plit-prev aria-label="上一张剧照">\u2039</button>` +
          `<span class="plit-cg-idx">${pad2(cgIdx + 1)} / ${pad2(covers.length)}</span>` +
          `<button type="button" class="plit-cg-btn" data-plit-next aria-label="下一张剧照">\u203a</button>` +
        `</span>`
      : '';

    const castBar = chars.length > 1
      ? `<nav class="plit-cast-bar" aria-label="切换海报人物">${chars.map((c, i) => {
          const cv = c.dims.好感, cneg = cv < 0, act = i === charIdx;
          const dot = act ? '<span class="plit-cast-dot" aria-hidden="true"></span>' : '';
          return `<button type="button" class="plit-cast-btn ${act ? 'is-active' : ''} ${cneg ? 'is-neg' : ''}" data-plit-char="${i}" aria-pressed="${act}">` +
            `${dot}<span>${esc(c.name)}</span><span class="plit-cast-num">${S.minus(cv)}</span></button>`;
        }).join('')}</nav>`
      : '';

    const dims = (D.secondary || []).map((k) => {
      const bad = k === '芥蒂';
      const val = Number(active.dims[k]) || 0;
      const kd = D.delta(active, k);
      return `<span class="plit-item"><span class="plit-item-k">${esc(k)}</span><span class="plit-item-v">${S.minus(val)}${deltaSpan(kd, bad, 'plit-item-d')}</span></span>`;
    }).join('');

    const heroList = (D.hero || []).filter(Boolean);
    const heroHtml = heroList.length
      ? `<span class="plit-sep-dot" aria-hidden="true"></span><div class="plit-hero-list d-hero">${heroList.map((h) => {
          const warn = S.heroWarn(h);
          const unitHtml = h.unit ? `<span class="plit-unit">${esc(h.unit)}</span>` : '';
          return `<span class="plit-item ${warn ? 'is-warn' : ''}"><span class="plit-item-k">${esc(h.label)}</span><span class="plit-item-v">${esc(h.text)}${unitHtml}</span></span>`;
        }).join('')}</div>`
      : '';

    return `<div class="plit-poster ${neg ? 'is-neg' : ''}">` +
      `<div class="plit-canvas">${artBody}</div>` +
      `<div class="plit-veil-side" aria-hidden="true"></div>` +
      `<div class="plit-veil-bot" aria-hidden="true"></div>` +
      `<div class="plit-top">` +
        `<div class="plit-brand">` +
          `<span class="plit-dot" aria-hidden="true"></span>` +
          `<span class="plit-brand-en">IGS</span>` +
          `<span class="plit-brand-rule" aria-hidden="true"></span>` +
          `<span class="plit-brand-pro">Prologue</span>` +
          `<span class="plit-brand-sub">${esc(bookTitle)}</span>` +
        `</div>` +
        `<span class="plit-top-right">${cgNav}<button type="button" class="plit-close" data-sb-toggle aria-expanded="true" aria-label="收起文艺海报">收起</button></span>` +
      `</div>` +
      `<div class="plit-title-stage">` +
        `<div class="plit-v-meta">` +
          `<span class="plit-v-dot" aria-hidden="true"></span>` +
          `<span class="plit-v-stage">${esc(active.stage || (neg ? '疏离' : '如初'))}</span>` +
          `<span class="plit-v-line" aria-hidden="true"></span>` +
          `<span class="plit-v-sub">${esc(worldSub)}</span>` +
        `</div>` +
        `<h2 class="plit-name">${esc(active.name)}</h2>` +
      `</div>` +
      `<div class="plit-dock">` +
        `<div class="plit-row-main">` +
          `<div class="plit-favor-cluster">` +
            `<span class="plit-score"><span class="plit-score-num">${S.minus(v)}</span>${deltaSpan(d, false, 'plit-delta')}</span>` +
            `<div class="plit-hair-wrap">` +
              `<span class="plit-hair-label">${neg ? '好感 · 疏离' : '好感'}</span>` +
              `<div class="plit-hair-track" aria-hidden="true">` +
                `<span class="plit-hair-base"></span>` +
                `<span class="plit-hair-fill" style="width:${m.cur}%"></span>` +
                (m.hasShift ? `<span class="plit-hair-shift" style="left:${m.start}%;width:${Math.max(3, m.span)}%"></span>` : '') +
                `<span class="plit-hair-pip ${d ? 'is-hot' : ''}" style="left:${m.cur}%"></span>` +
              `</div>` +
            `</div>` +
          `</div>` +
          castBar +
        `</div>` +
        `<div class="plit-credits">` +
          `<div class="plit-stats-line"><div class="plit-dims">${dims}</div>${heroHtml}</div>` +
          `<div class="plit-colophon"><span class="plit-cap-text">${esc(capText)}</span><span class="plit-seal" aria-hidden="true">${esc((active.name || '幕')[0])}</span></div>` +
        `</div>` +
      `</div>` +
    `</div>`;
  }

  const concept = {
    id: 'poster-literary',
    needsCgs: true,
    render(root, D, opt) {
      root.classList.add('plit-root');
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

  window.IGSConceptPosterLiterary = concept;
  window.IGSConcept = concept;
})();
