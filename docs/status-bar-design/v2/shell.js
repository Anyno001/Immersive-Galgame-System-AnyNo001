/* 样稿外壳 + 三套概念共用的小工具。概念脚本只需提供 render(root, data, opt)。 */
(function () {
  const D = window.IGSData;
  const A = () => window.IGSAvatars || {};

  const minus = (n) => (n < 0 ? '−' + Math.abs(n) : String(n));
  const S = {
    minus,
    /* 头像：有图时背景取景对准脸部；无图时主色淡底 + 楷体首字 */
    ava(name, size, cls = '') {
      const a = A()[name];
      const base = `--ava:${size}px;width:${size}px;height:${size}px;`;
      if (a) return `<span class="sb-ava ${cls}" role="img" aria-label="${name}" style="${base}background-image:url('${a.src}');background-size:${a.size};background-position:${a.pos}"></span>`;
      return `<span class="sb-ava is-ph ${cls}" role="img" aria-label="${name}" style="${base}"><span class="sb-glyph" aria-hidden="true">${name[0]}</span></span>`;
    },
    /* 本楼变化：极简数字。bad=true 表示这项涨了是坏事（芥蒂） */
    delta(d, bad = false) {
      if (!d) return '';
      const good = bad ? d < 0 : d > 0;
      return `<span class="sb-delta ${good ? 'is-up' : 'is-down'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>`;
    },
    num(v, cls = '') {
      return `<span class="sb-num ${v < 0 ? 'is-neg' : ''} ${cls}">${minus(v)}</span>`;
    },
    /* 一道柔光：新增的那一个右上角一枚四芒小光，配一粒更小的光点。实色，无描边 */
    halo(cx, cy, r) {
      const x = cx + r * 1.15, y = cy - r * 1.15, a = Math.max(2.2, r * .62), b = a * .2;
      const d = `M${x} ${y - a}Q${x + b} ${y - b} ${x + a} ${y}Q${x + b} ${y + b} ${x} ${y + a}Q${x - b} ${y + b} ${x - a} ${y}Q${x - b} ${y - b} ${x} ${y - a}Z`;
      return `<g class="sb-glow"><path class="sb-glint" d="${d}"/><circle class="sb-glint" cx="${(x + a * .95).toFixed(2)}" cy="${(y + a * .95).toFixed(2)}" r="${(a * .2).toFixed(2)}"/></g>`;
    },
    heroWarn: (h) => h.warn && h.value >= 75,
  };

  /* 复用 IGS 开场白取色方案（title-cover-color.js）：缩到 32×32 按 12 色相档加权取「又多又鲜」主色，压低浅肤色权重，
     同一张图 LRU 缓存 24 条；各套海报（含折叠小海报）切 CG 时实时平滑换色。 */
  const palCache = new Map();
  const palPending = new Map();
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  function rgbToHsl(r, g, b) {
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, s, l];
  }
  function hslToRgb(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    const rgb = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return [rgb[0] + m, rgb[1] + m, rgb[2] + m];
  }
  function toHex(rgb) {
    return '#' + rgb.map((v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
  }
  function toRgba(rgb, a) {
    return 'rgba(' + rgb.map((v) => Math.round(clamp(v, 0, 1) * 255)).join(',') + ',' + a + ')';
  }
  function paletteFromPixels(data) {
    const BINS = 12;
    const bins = Array.from({ length: BINS }, () => ({ w: 0, x: 0, y: 0, s: 0, l: 0 }));
    let total = 0, colorful = 0;
    for (let i = 0; i + 3 < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      total += 1;
      const hsl = rgbToHsl(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255);
      const h = hsl[0], s = hsl[1], l = hsl[2];
      if (s < 0.1 || l < 0.12 || l > 0.9) continue;
      const skin = h >= 12 && h <= 45 && l > 0.55 && s < 0.7 ? 0.3 : 1;
      const w = s * s * (1 - Math.abs(l - 0.5)) * skin;
      const bin = bins[Math.floor(h / (360 / BINS)) % BINS];
      const rad = (h * Math.PI) / 180;
      bin.w += w; bin.x += Math.cos(rad) * w; bin.y += Math.sin(rad) * w; bin.s += s * w; bin.l += l * w;
      colorful += 1;
    }
    if (!total || colorful / total < 0.04) return null;
    let best = null;
    for (let i = 0; i < BINS; i += 1) {
      const a = bins[i], b = bins[(i + 1) % BINS], w = a.w + b.w;
      if (!best || w > best.w) best = { w, x: a.x + b.x, y: a.y + b.y, s: a.s + b.s, l: a.l + b.l };
    }
    if (!best || !best.w) return null;
    const h = ((Math.atan2(best.y, best.x) * 180) / Math.PI + 360) % 360;
    const s = best.s / best.w, l = best.l / best.w;
    const edRgb = hslToRgb(h, clamp(s * 1.85, 0.54, 0.88), clamp(l * 0.72, 0.3, 0.42));
    const exRgb = hslToRgb(h, clamp(s * 0.65, 0.22, 0.38), 0.24);
    const ex2Rgb = hslToRgb(h, clamp(s * 0.5, 0.16, 0.28), 0.38);
    const ex3Rgb = hslToRgb(h, clamp(s * 0.38, 0.12, 0.22), 0.54);
    return {
      h,
      block: toHex(hslToRgb(h, clamp(s * 1.6, 0.34, 0.76), clamp(l, 0.5, 0.62))),
      muted: toHex(hslToRgb(h, clamp(s * 0.58, 0.24, 0.44), clamp(l * 0.9, 0.4, 0.52))),
      warm: toHex(hslToRgb(h, clamp(s * 1.15, 0.38, 0.68), 0.76)),
      neon: toHex(hslToRgb(h, clamp(s * 1.8, 0.58, 0.92), clamp(l + 0.16, 0.66, 0.8))),
      editorial: toHex(edRgb),
      editorial2: toRgba(edRgb, 0.78),
      editorial3: toRgba(edRgb, 0.48),
      paper: toHex(hslToRgb(h, clamp(s * 0.16, 0.05, 0.1), 0.825)),
      exhibit: toHex(exRgb),
      exhibit2: toHex(ex2Rgb),
      exhibit3: toHex(ex3Rgb),
      exhibit4: toHex(hslToRgb(h, clamp(s * 0.28, 0.08, 0.18), 0.7)),
      wm: toHex(hslToRgb(h, clamp(s * 0.42, 0.16, 0.3), 0.76)),
    };
  }
  S.sampleColor = function (src, cb) {
    const key = String(src || '').trim();
    if (!key || typeof cb !== 'function') return;
    if (palCache.has(key)) { cb(palCache.get(key)); return; }
    if (typeof Image !== 'function' || typeof document === 'undefined') { cb(null); return; }
    if (palPending.has(key)) { palPending.get(key).push(cb); return; }
    palPending.set(key, [cb]);
    const finish = (pal) => {
      palCache.set(key, pal);
      if (palCache.size > 24) palCache.delete(palCache.keys().next().value);
      const cbs = palPending.get(key) || [];
      palPending.delete(key);
      cbs.forEach((fn) => { try { fn(pal); } catch (e) { /* */ } });
    };
    try {
      const img = new Image();
      if (/^https?:\/\//i.test(key)) img.crossOrigin = 'anonymous';
      img.onload = () => {
        let pal = null;
        try {
          const cv = document.createElement('canvas');
          cv.width = 32; cv.height = 32;
          const g = cv.getContext('2d', { willReadFrequently: true });
          if (g) { g.drawImage(img, 0, 0, 32, 32); pal = paletteFromPixels(g.getImageData(0, 0, 32, 32).data); }
        } catch (e) { pal = null; }
        finish(pal);
      };
      img.onerror = () => finish(null);
      img.src = key;
    } catch (e) { finish(null); }
  };

  function frame(w, expanded, concept) {
    const box = document.createElement('div');
    box.dataset.w = w;
    box.innerHTML = `<p class="pg-cap">${w}px　${expanded ? '展开' : '收起'}</p>
      <div class="mes"><p class="mes-name">叙述者</p>
      <p class="mes-text">雨停在檐角。她把伞收起，没有看你，只说了一句「明天还来吗」。</p>
      <div class="igs-sb" data-expanded="${expanded}"></div></div>`;
    const root = box.querySelector('.igs-sb');
    const draw = (animate) => {
      root.classList.toggle('is-anim', !!animate);
      concept.render(root, D, { expanded: root.dataset.expanded === 'true', w });
      concept.after && concept.after(root);
    };
    root.addEventListener('click', (e) => {
      if (!e.target.closest('[data-sb-toggle]')) return;
      root.dataset.expanded = root.dataset.expanded === 'true' ? 'false' : 'true';
      draw(true);
    });
    draw(true);
    return box;
  }

  S.mount = function (concept) {
    const board = document.getElementById('board');
    for (const expanded of [false, true]) {
      const row = document.createElement('div');
      row.className = 'pg-row';
      for (const w of [360, 760]) row.appendChild(frame(w, expanded, concept));
      board.appendChild(row);
    }
    window.IGSSkins.mountSkinSwitch(document.getElementById('skins'), document.documentElement,
      () => concept.after && document.querySelectorAll('.igs-sb').forEach((r) => concept.after(r)));
  };

  window.IGSShell = S;
})();
