/* 日系美术馆特别展横版海报状态栏（白纸留白 × 青瓷墨明朝 × 淡青瓷花影 × 右缘竖排衬线英文 × 展期式斜杠数字） */
(function () {
  const S = window.IGSShell;
  const ROTATE_MS = 7000;

  /* 极淡花影水印（内联 SVG + currentColor，随 CG 主色实时微调） */
  const FLORAL_WM_SVG =
    '<svg viewBox="0 0 260 260" aria-hidden="true">' +
    '<g fill="none" stroke="none">' +
      '<path d="M168 38 C142 18 118 32 126 62 C100 58 92 84 114 102 C102 124 128 140 148 120 C166 138 194 122 184 96 C210 86 202 54 176 58 Z" fill="currentColor" opacity=".54"/>' +
      '<path d="M156 54 C140 44 128 54 134 72 C118 72 114 88 130 96 C126 112 142 118 152 104 C164 114 180 104 172 88 C188 80 180 62 164 66 Z" fill="#ffffff" opacity=".72"/>' +
      '<circle cx="152" cy="82" r="9" fill="currentColor" opacity=".76"/>' +
      '<path d="M196 118 C178 106 164 120 172 138 C154 140 152 160 170 166 C168 184 188 190 198 174 C214 184 228 168 218 152 C234 142 224 122 206 128 Z" fill="currentColor" opacity=".44"/>' +
      '<path d="M104 72 C76 56 54 70 68 94 C82 96 98 90 104 72 Z" fill="currentColor" opacity=".48"/>' +
      '<path d="M148 138 C134 166 144 196 164 182 C164 164 160 150 148 138 Z" fill="currentColor" opacity=".46"/>' +
      '<path d="M206 32 C224 18 246 28 232 54 C216 54 208 46 206 32 Z" fill="currentColor" opacity=".4"/>' +
      '<path d="M116 122 Q144 138 152 178" stroke="currentColor" stroke-width="1.2" opacity=".5" fill="none"/>' +
    '</g></svg>';

  function applyCoverColor(root, src) {
    if (!S || typeof S.sampleColor !== 'function') return;
    const token = (root._pjColorToken = (root._pjColorToken || 0) + 1);
    const box = root.querySelector('.pj-poster, .pj-strip');
    if (!box || box.classList.contains('is-neg')) return;
    const keys = ['--pj-ink', '--pj-ink-2', '--pj-ink-3', '--pj-ink-4', '--pj-accent', '--pj-wm'];
    if (!src) { keys.forEach((k) => box.style.removeProperty(k)); return; }
    S.sampleColor(src, (pal) => {
      if (root._pjColorToken !== token) return;
      const cur = root.querySelector('.pj-poster, .pj-strip');
      if (!cur || cur.classList.contains('is-neg')) return;
      if (!pal) { keys.forEach((k) => cur.style.removeProperty(k)); return; }
      cur.style.setProperty('--pj-ink', pal.exhibit);
      cur.style.setProperty('--pj-ink-2', pal.exhibit2);
      cur.style.setProperty('--pj-ink-3', pal.exhibit3);
      cur.style.setProperty('--pj-ink-4', pal.exhibit4);
      cur.style.setProperty('--pj-accent', pal.editorial);
      cur.style.setProperty('--pj-wm', pal.wm);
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
    /* 柔和青瓷调美术馆摄影静物/海风剧照（与白纸青瓷墨高度和谐） */
    const celadonSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760">' +
      '<defs>' +
        '<linearGradient id="bg" x1="0" y1="0" x2=".15" y2="1"><stop offset="0%" stop-color="#e5ecea"/><stop offset="56%" stop-color="#d4e0de"/><stop offset="100%" stop-color="#c3d2cf"/></linearGradient>' +
        '<radialGradient id="lit" cx="44%" cy="32%" r="54%"><stop offset="0%" stop-color="#ffffff" stop-opacity=".86"/><stop offset="60%" stop-color="#eaf1ef" stop-opacity=".28"/><stop offset="100%" stop-color="#c3d2cf" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#89a8a6" stop-opacity=".78"/><stop offset="100%" stop-color="#4e706e" stop-opacity=".9"/></linearGradient>' +
      '</defs>' +
      '<rect width="1200" height="760" fill="url(#bg)"/>' +
      '<rect width="1200" height="760" fill="url(#lit)"/>' +
      '<ellipse cx="480" cy="240" rx="230" ry="44" fill="#ffffff" opacity=".52"/>' +
      '<path d="M0 492 Q320 476 680 488 T1200 482 L1200 760 L0 760Z" fill="url(#sea)"/>' +
      '<path d="M0 472 Q260 448 540 468 T1020 462 L1020 498 L0 498Z" fill="#7c9896" opacity=".32"/>' +
      '<g fill="#ffffff" opacity=".42"><rect x="430" y="542" width="128" height="2" rx="1"/><rect x="466" y="566" width="76" height="1.5" rx="1"/><rect x="492" y="588" width="40" height="1.5" rx="1"/></g>' +
      '</svg>'
    );
    const teaSvg = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760">' +
      '<defs>' +
        '<linearGradient id="g" x1="0" y1="0" x2=".3" y2="1"><stop offset="0%" stop-color="#dde4e0"/><stop offset="52%" stop-color="#e9e4dc"/><stop offset="100%" stop-color="#c7c4ba"/></linearGradient>' +
        '<radialGradient id="s" cx="56%" cy="40%" r="48%"><stop offset="0%" stop-color="#fffdf8" stop-opacity=".92"/><stop offset="55%" stop-color="#f2e8da" stop-opacity=".34"/><stop offset="100%" stop-color="#c7c4ba" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<rect width="1200" height="760" fill="url(#g)"/><rect width="1200" height="760" fill="url(#s)"/>' +
      '<path d="M0 500 Q300 444 620 488 T1200 456 L1200 760 L0 760Z" fill="#7f8c87" opacity=".46"/>' +
      '<path d="M0 580 Q360 536 740 568 T1200 546 L1200 760 L0 760Z" fill="#4c5c58" opacity=".68"/>' +
      '</svg>'
    );
    out.push({ key: 'demo-celadon', src: celadonSvg, caption: '青瓷海风 · 特别展剧照' });
    const avas = window.IGSAvatars || {};
    const seen = new Set();
    (chars || []).forEach((c) => {
      const a = avas[c.name];
      if (a && a.src && !seen.has(a.src)) {
        seen.add(a.src);
        out.push({ key: 'ava-' + c.name, src: a.src, caption: c.name + ' · 展厅肖像', isSprite: true });
      }
    });
    out.push({ key: 'demo-tea', src: teaSvg, caption: '檐下暮光 · 胶片留白' });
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
    if (!root._pjState) root._pjState = { charIdx: -1, cgIdx: 0, hovered: false, timer: null, covers: [], last: null };
    const st = root._pjState;
    if (st.charIdx < 0 || st.charIdx >= chars.length) st.charIdx = focusIndex(chars, D);
    if (covers.length && (st.cgIdx < 0 || st.cgIdx >= covers.length)) st.cgIdx = 0;
    st.covers = covers;
    return st;
  }

  function syncSlide(root) {
    const st = root._pjState;
    if (!st || !st.covers.length) return;
    const total = st.covers.length;
    const idx = ((st.cgIdx % total) + total) % total;
    st.cgIdx = idx;
    const cur = st.covers[idx];
    root.querySelectorAll('.pj-cover-img, .pj-strip-img').forEach((el) => {
      el.classList.toggle('is-active', Number(el.getAttribute('data-pj-ci')) === idx);
    });
    const badge = root.querySelector('.pj-cg-idx');
    if (badge) badge.textContent = `${pad2(idx + 1)} / ${pad2(total)}`;
    const cap = root.querySelector('.pj-photo-note');
    if (cap) cap.textContent = (cur && (cur.caption || cur.tag)) || '光影留白';
    applyCoverColor(root, cur && cur.src);
  }

  function stepCover(root, delta) {
    const st = root._pjState;
    if (!st || st.covers.length <= 1) return;
    st.cgIdx = (st.cgIdx + delta + st.covers.length) % st.covers.length;
    syncSlide(root);
  }

  function ensureTimer(root) {
    const st = root._pjState;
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
    if (root._pjBound) return;
    root._pjBound = true;
    root.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pj-char]');
      if (pick && root._pjState && root._pjState.last) {
        const next = Number(pick.getAttribute('data-pj-char'));
        if (Number.isInteger(next)) {
          root._pjState.charIdx = next;
          const { D, opt } = root._pjState.last;
          concept.render(root, D, opt);
        }
        return;
      }
      if (e.target.closest('[data-pj-prev]')) { stepCover(root, -1); return; }
      if (e.target.closest('[data-pj-next]')) { stepCover(root, 1); return; }
    });
    root.addEventListener('mouseenter', () => { if (root._pjState) root._pjState.hovered = true; });
    root.addEventListener('mouseleave', () => { if (root._pjState) root._pjState.hovered = false; });
  }

  function imgsHtml(covers, activeIdx, cls) {
    return covers.map((cv, i) =>
      `<span class="${cls} ${cv.isSprite ? 'is-sprite' : ''} ${i === activeIdx ? 'is-active' : ''}" data-pj-ci="${i}" style="background-image:url('${esc(cv.src)}')"></span>`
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
    const rawTitle = String(meta.title || '').trim();
    const exhTitle = rawTitle && rawTitle !== 'Immersive Galgame System' ? rawTitle : '人物纪事 特别展';
    const art = covers.length
      ? imgsHtml(covers, cgIdx, 'pj-strip-img')
      : `<span class="pj-strip-ph" aria-hidden="true">${esc((active.name || '展')[0])}</span>`;
    const others = chars.filter((_, i) => i !== charIdx).slice(0, 2).map((c) =>
      `<span>${esc(c.name)}<span class="pj-strip-onum">${S.minus(c.dims.好感)}</span></span>`
    ).join('');
    return `<div class="pj-strip ${neg ? 'is-neg' : ''}">` +
      `<div class="pj-strip-wm" aria-hidden="true">${FLORAL_WM_SVG}</div>` +
      `<button type="button" class="pj-strip-hit" data-sb-toggle aria-expanded="false" aria-label="展开日系特别展海报">` +
        `<div class="pj-strip-info">` +
          `<div class="pj-strip-title">` +
            `<span class="pj-strip-eyebrow">${esc(exhTitle)}</span>` +
            `<div class="pj-strip-name-row">` +
              `<span class="pj-strip-name">${esc(active.name)}</span>` +
              `<span class="pj-strip-stage">${esc(active.stage || (neg ? '遥远' : '微光'))}</span>` +
            `</div>` +
            (others ? `<div class="pj-strip-others">${others}</div>` : '') +
          `</div>` +
          `<div class="pj-strip-metric">` +
            `<span class="pj-strip-slash" aria-hidden="true"></span>` +
            `<span class="pj-strip-score"><span class="pj-strip-num">${S.minus(v)}</span>${deltaSpan(d, false, 'pj-strip-delta')}</span>` +
          `</div>` +
        `</div>` +
        `<div class="pj-strip-stage-box">${art}</div>` +
        `<span class="pj-strip-more">展开</span>` +
      `</button>` +
    `</div>`;
  }

  function posterHtml(chars, charIdx, covers, cgIdx, D) {
    const active = chars[charIdx] || chars[0];
    const v = active.dims.好感, neg = v < 0, d = D.delta(active, '好感');
    const meta = D.posterMeta || {};
    const rawTitle = String(meta.title || '').trim();
    const exhTitle = rawTitle && rawTitle !== 'Immersive Galgame System' ? rawTitle : '人物纪事 特别展';
    const vertEn = String(meta.worldEn || '').trim();
    const vertLine = vertEn ? ('Story of ' + vertEn.charAt(0).toUpperCase() + vertEn.slice(1).toLowerCase()) : 'Story of a Quiet Moment';
    const curCover = covers[cgIdx] || null;
    const capText = (curCover && (curCover.caption || curCover.tag)) || (active.name + ' · 展厅留白');
    const subEn = neg ? 'Exhibition of Distance & Silence' : 'Special Character Exhibition';

    const artBody = covers.length
      ? imgsHtml(covers, cgIdx, 'pj-cover-img')
      : `<div class="pj-empty-art" aria-hidden="true"><span class="pj-empty-glyph">${esc((active.name || '展')[0])}</span></div>`;

    const cgNav = covers.length > 1
      ? `<span class="pj-cg-nav">` +
          `<button type="button" class="pj-cg-btn" data-pj-prev aria-label="上一张展图">\u2039</button>` +
          `<span class="pj-cg-idx">${pad2(cgIdx + 1)} / ${pad2(covers.length)}</span>` +
          `<button type="button" class="pj-cg-btn" data-pj-next aria-label="下一张展图">\u203a</button>` +
        `</span>`
      : `<span class="pj-cg-nav"><span class="pj-cg-idx">01 / 01</span></span>`;

    const cast = chars.length > 1
      ? `<nav class="pj-cast" aria-label="切换海报人物">${chars.map((c, i) => {
          const cv = c.dims.好感, cneg = cv < 0;
          return `<button type="button" class="pj-cast-btn ${i === charIdx ? 'is-active' : ''} ${cneg ? 'is-neg' : ''}" data-pj-char="${i}" aria-pressed="${i === charIdx}">` +
            `<i class="pj-cast-o" aria-hidden="true"></i><span class="pj-cast-name">${esc(c.name)}</span><span class="pj-cast-num">${S.minus(cv)}</span></button>`;
        }).join('')}</nav>`
      : '';

    const secKeys = (D.secondary || []).slice();
    const firstKey = secKeys[0] || '';
    const restKeys = secKeys.slice(1);
    const firstDimHtml = firstKey ? (() => {
      const bad = firstKey === '芥蒂';
      const val = Number(active.dims[firstKey]) || 0;
      const kd = D.delta(active, firstKey);
      return `<span class="pj-slash" aria-hidden="true"></span>` +
        `<div class="pj-score-col">` +
          `<span class="pj-score-cap">${esc(firstKey)}</span>` +
          `<span class="pj-score"><span class="pj-score-num is-sub">${S.minus(val)}</span>${deltaSpan(kd, bad, 'pj-delta')}</span>` +
        `</div>`;
    })() : '';
    const restDimsHtml = restKeys.length
      ? `<div class="pj-sub-dims">${restKeys.map((k) => {
          const bad = k === '芥蒂';
          const val = Number(active.dims[k]) || 0;
          const kd = D.delta(active, k);
          return `<span class="pj-sdim"><span class="pj-sdim-k">${esc(k)}</span><span class="pj-sdim-v">${S.minus(val)}${deltaSpan(kd, bad, 'pj-item-d')}</span></span>`;
        }).join('<span class="pj-hsep" aria-hidden="true">·</span>')}</div>`
      : '';

    const heroList = (D.hero || []).filter(Boolean);
    const heroHtml = heroList.length
      ? `<div class="pj-hero-list d-hero">${heroList.map((h) => {
          const warn = S.heroWarn(h);
          const text = h.unit ? `${h.text} ${h.unit}` : h.text;
          return `<span class="pj-item ${warn ? 'is-warn' : ''}"><span class="pj-item-k">${esc(h.label)}</span><span class="pj-item-v">${esc(text)}</span></span>`;
        }).join('<span class="pj-hsep" aria-hidden="true">·</span>')}</div>`
      : '';

    return `<div class="pj-poster ${neg ? 'is-neg' : ''}">` +
      `<div class="pj-floral-wm" aria-hidden="true">${FLORAL_WM_SVG}</div>` +
      `<div class="pj-top">` +
        `<span class="pj-eyebrow">${esc(exhTitle)}</span>` +
        `<span class="pj-top-ctl">${cgNav}<button type="button" class="pj-close" data-sb-toggle aria-expanded="true" aria-label="收起日系海报">收起</button></span>` +
      `</div>` +
      `<div class="pj-left">` +
        `<div class="pj-title-block">` +
          `<div class="pj-name">${esc(active.name)}</div>` +
          `<div class="pj-sub-group">` +
            `<span class="pj-stage">${esc(active.stage || (neg ? '遥远疏离' : '静谧微光'))}</span>` +
            `<span class="pj-sub-en">${esc(subEn)}</span>` +
          `</div>` +
        `</div>` +
        `<div class="pj-date-block">` +
          `<div class="pj-date-pair">` +
            `<div class="pj-score-col">` +
              `<span class="pj-score-cap">好感</span>` +
              `<span class="pj-score"><span class="pj-score-num">${S.minus(v)}</span>${deltaSpan(d, false, 'pj-delta')}</span>` +
            `</div>` +
            firstDimHtml +
          `</div>` +
          restDimsHtml +
        `</div>` +
      `</div>` +
      `<div class="pj-right">` +
        `<div class="pj-stage-box">` +
          `<div class="pj-canvas">${artBody}</div>` +
          `<span class="pj-photo-note">${esc(capText)}</span>` +
        `</div>` +
        `<span class="pj-en-vert" aria-hidden="true">${esc(vertLine)}</span>` +
      `</div>` +
      `<div class="pj-bottom">${heroHtml}${cast}</div>` +
    `</div>`;
  }

  const concept = {
    id: 'poster-jp',
    needsCgs: true,
    render(root, D, opt) {
      root.classList.add('pj-root');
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

  window.IGSConceptPosterJp = concept;
  window.IGSConcept = concept;
})();
