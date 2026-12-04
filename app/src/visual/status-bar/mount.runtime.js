/* 状态栏挂载：设计稿的脚本原样跑在酒馆助手渲染的 iframe 里，这里只负责把 IGS 的真实数据换进设计稿的 IGSData / IGSAvatars，
   再调用设计稿的 IGSConcept.render。颜色变量从酒馆页面复制进来。 */
(function () {
  var root = document.getElementById('igs-sb-root');
  if (!root) return;
  var VARS = ['--SmartThemeBodyColor', '--SmartThemeEmColor', '--SmartThemeUnderlineColor', '--SmartThemeQuoteColor', '--SmartThemeBlurTintColor',
    '--SmartThemeChatTintColor', '--SmartThemeBorderColor', '--SmartThemeShadowColor', '--SmartThemeUserMesBlurTintColor', '--SmartThemeBotMesBlurTintColor'];
  var NAMED = ['start', 'startfix', 'favor', 'trust', 'grudge', 'know', 'event', 'gift', 'address', 'desire', 'intimacy'];
  var DIMS = ['好感', '信任', '了解', '芥蒂'];
  var host = null;
  try { host = window.parent && window.parent !== window ? window.parent : window; } catch (e) { host = window; }

  function findIGS() {
    var list = [window];
    try { list.push(window.parent); } catch (e) { /* 跨域忽略 */ }
    try { list.push(window.top); } catch (e) { /* 跨域忽略 */ }
    try { for (var i = 0; i < host.frames.length; i += 1) list.push(host.frames[i]); } catch (e) { /* 跨域忽略 */ }
    for (var j = 0; j < list.length; j += 1) {
      try { if (list[j] && list[j].IGS && list[j].IGS.stats && typeof list[j].IGS.stats.favor === 'function') return list[j].IGS; } catch (e) { /* 取不到就试下一个 */ }
    }
    return null;
  }

  function copyTheme() {
    try {
      var cs = host.getComputedStyle(host.document.documentElement);
      VARS.forEach(function (name) { var v = cs.getPropertyValue(name); if (v) document.documentElement.style.setProperty(name, v); });
      document.body.style.fontFamily = host.getComputedStyle(host.document.body).fontFamily;
    } catch (e) { /* 读不到就用设计稿默认值 */ }
  }

  function parseNames(text) {
    var out = [], re = /[\[［]igs-stat[:：]([^\]］\n]+)[\]］]/gi, m;
    while ((m = re.exec(text))) {
      var p = m[1].split(/[|｜]/), kind = (p[0] || '').trim().toLowerCase(), who = (p[1] || '').trim();
      if (NAMED.indexOf(kind) >= 0 && who && out.indexOf(who) < 0) out.push(who);
    }
    return out;
  }

  function mesInfo() {
    try {
      var mes = window.frameElement && window.frameElement.closest('.mes');
      if (!mes) return { latest: true, mesKey: null };
      var all = host.document.querySelectorAll('#chat .mes');
      var lastAi = null;
      for (var i = all.length - 1; i >= 0; i -= 1) {
        if (all[i].getAttribute('is_user') !== 'true' && all[i].getAttribute('is_system') !== 'true') { lastAi = all[i]; break; }
      }
      var id = mes.getAttribute('mesid');
      var numId = id != null && id !== '' && !isNaN(Number(id)) ? Number(id) : null;
      return { latest: lastAi ? lastAi === mes : true, mesKey: id != null && id !== '' ? 'mes:' + id : mes, messageId: numId };
    } catch (e) { /* 取不到按最新楼处理 */ }
    return { latest: true, mesKey: null, messageId: null };
  }

  function absUrl(raw) {
    var s = String(raw || '').trim();
    if (!s || /^(?:data:|blob:|https?:\/\/)/i.test(s)) return s;
    try {
      var base = host && host.location && host.location.href;
      if (base) return new URL(s, base).href;
    } catch (e) { /* 原样返回 */ }
    return s;
  }

  var names = parseNames(root.getAttribute('data-p') || '');
  var state = host.__igsSb || (host.__igsSb = { snap: null, prevSnap: null, mesKey: null, deltas: {} });
  var expanded = false;
  try { expanded = host.localStorage.getItem('igs.statusBar.expanded') === '1'; } catch (e) { /* 记不住就收起 */ }
  var lastSig = '';

  function diffSnaps(base, cur) {
    var found = {};
    if (!base) return found;
    Object.keys(cur).forEach(function (n) {
      var old = base[n];
      if (!old) return;
      DIMS.forEach(function (k) {
        var d = (Number(cur[n][k]) || 0) - (Number(old[k]) || 0);
        if (d) (found[n] = found[n] || {})[k] = d;
      });
    });
    return found;
  }

  /* 仅最新楼更新快照与本楼变化量：避免旧楼轮询抢先吃掉最新楼差值，并在进入无变化的新楼时清掉旧差值 */
  function captureDeltas(rows, info) {
    if (!info.latest) return;
    var cur = {};
    rows.forEach(function (r) {
      var d = {};
      DIMS.forEach(function (k) { d[k] = Math.round(Number(r.dims && r.dims[k]) || 0); });
      cur[r.name] = d;
    });
    if (info.mesKey !== null) {
      if (state.mesKey !== info.mesKey) {
        state.prevSnap = state.snap;
        state.mesKey = info.mesKey;
        state.deltas = state.prevSnap ? diffSnaps(state.prevSnap, cur) : {};
      } else if (state.prevSnap) {
        state.deltas = diffSnaps(state.prevSnap, cur);
      } else if (state.snap) {
        var firstDiff = diffSnaps(state.snap, cur);
        if (Object.keys(firstDiff).length) {
          state.prevSnap = state.snap;
          state.deltas = firstDiff;
        }
      }
      state.snap = cur;
      return;
    }
    if (state.snap) {
      var fallback = diffSnaps(state.snap, cur);
      if (Object.keys(fallback).length) state.deltas = fallback;
    }
    state.snap = cur;
  }

  function fillData(api) {
    var rows = api.stats.favor() || [];
    var info = mesInfo();
    captureDeltas(rows, info);
    var pick = rows.filter(function (r) { return names.indexOf(r.name) >= 0 || (r.aliases || []).some(function (a) { return names.indexOf(a) >= 0; }); });
    if (!pick.length) pick = rows.slice(0, 4);
    var avatars = {};
    window.IGSData.chars = pick.map(function (r) {
      var dims = {}, prev = {}, dl = info.latest ? state.deltas[r.name] || {} : {};
      DIMS.forEach(function (k) { dims[k] = Math.round(Number(r.dims && r.dims[k]) || 0); if (dl[k]) prev[k] = dims[k] - dl[k]; });
      if (r.avatar) {
        var avUrl = absUrl(r.avatar);
        avatars[r.name] = r.avatarKind === 'sprite'
          ? { src: avUrl, size: '260% auto', pos: '50% 3%', portraitSize: '175% auto', portraitPos: '50% 6%', kind: 'sprite' }
          : { src: avUrl, size: 'cover', pos: '50% 18%', portraitSize: 'cover', portraitPos: '50% 18%', kind: 'avatar' };
      }
      return { name: r.name, stage: r.stage || '', dims: dims, prev: prev };
    });
    window.IGSAvatars = avatars;
    var by = {};
    (api.stats.hero() || []).forEach(function (h) { by[h.label] = h; });
    var pct = function (h) { return Math.max(0, Math.min(100, Math.round(Number(h.percent) || 0))); };
    var heroList = [];
    if (by['体力']) heroList.push({ label: '体力', value: pct(by['体力']), text: String(pct(by['体力'])) });
    if (by['压力']) heroList.push({ label: '压力', value: pct(by['压力']), text: String(pct(by['压力'])), warn: true });
    if (by['金钱']) heroList.push({ label: '金钱', value: null, text: String(by['金钱'].display), unit: '' });
    window.IGSData.hero = heroList;
    return pick.length > 0;
  }

  function resize(hidden) {
    try {
      var fe = window.frameElement;
      if (fe) fe.style.height = (hidden ? 0 : document.documentElement.scrollHeight) + 'px';
    } catch (e) { /* 不能调高度就算了 */ }
  }

  var cgsBusy = false;
  var cgsFetchedAt = 0;
  var cgsLastRev = -1;

  function loadCgsIfNeeded(api, info, force) {
    if (!window.IGSConcept || !window.IGSConcept.needsCgs) return;
    if (!Array.isArray(window.IGSData.cgs)) window.IGSData.cgs = [];
    window.IGSData.cgsLoaded = true;
    if (!api || !api.stats || typeof api.stats.cgs !== 'function') return;
    var rev = typeof api.stats.cgsVersion === 'function' ? (Number(api.stats.cgsVersion()) || 0) : 0;
    var revChanged = rev !== cgsLastRev && cgsLastRev >= 0;
    if (cgsBusy) return;
    if (!force && !revChanged && cgsFetchedAt > 0 && Date.now() - cgsFetchedAt < 15000) return;
    cgsBusy = true;
    cgsLastRev = rev;
    var query = { limit: 8 };
    if (info && info.messageId != null) query.messageId = info.messageId;
    Promise.resolve(api.stats.cgs(query)).then(function (list) {
      cgsBusy = false;
      cgsFetchedAt = Date.now();
      if (Array.isArray(list)) {
        window.IGSData.cgs = list.map(function (it) { return it && it.src ? Object.assign({}, it, { src: absUrl(it.src) }) : it; }).filter(Boolean);
        window.IGSData.cgsLoaded = true;
        draw(false);
      }
    }, function () {
      cgsBusy = false;
      cgsFetchedAt = Date.now();
    });
  }

  function draw(animate, forceCgs) {
    var api = findIGS();
    if (!api || !fillData(api)) { document.body.style.display = 'none'; resize(true); return; }
    var info = mesInfo();
    if (api.stats && typeof api.stats.posterMeta === 'function') {
      try { window.IGSData.posterMeta = api.stats.posterMeta() || null; } catch (e) { /* */ }
    }
    loadCgsIfNeeded(api, info, !!forceCgs);
    document.body.style.display = '';
    copyTheme();
    var cgKeys = Array.isArray(window.IGSData.cgs) ? window.IGSData.cgs.map(function (g) { return g && g.key; }) : [];
    var sig = JSON.stringify([window.IGSData.chars, window.IGSData.hero, expanded, window.IGSAvatars, cgKeys, window.IGSData.posterMeta]);
    if (sig === lastSig) return;
    lastSig = sig;
    root.classList.toggle('is-anim', !!animate);
    window.IGSConcept.render(root, window.IGSData, { expanded: expanded, w: root.clientWidth || 360 });
    if (window.IGSConcept.after) window.IGSConcept.after(root);
    if (!window.IGSData.hero.length) { var h = root.querySelector('.d-hero'); if (h) h.remove(); }
    resize(false);
  }

  root.addEventListener('click', function (e) {
    if (e.target.closest('[data-sb-toggle]')) {
      expanded = !expanded;
      try { host.localStorage[expanded ? 'setItem' : 'removeItem']('igs.statusBar.expanded', '1'); } catch (err) { /* 记不住就算了 */ }
      lastSig = '';
      draw(true, expanded);
      return;
    }
    if (e.target.closest('[data-pcv-char],[data-pcv-prev],[data-pcv-next],[data-pv-char],[data-pv-prev],[data-pv-next],[data-pj-char],[data-pj-prev],[data-pj-next],[data-pgz-char],[data-pgz-prev],[data-pgz-next],[data-plit-char],[data-plit-prev],[data-plit-next]')) {
      setTimeout(function () { resize(false); }, 0);
    }
  });

  copyTheme();
  draw(true);
  var timer = setInterval(function () {
    try { if (window.frameElement && !window.frameElement.isConnected) { clearInterval(timer); return; } } catch (e) { /* */ }
    draw(false);
  }, 3000);
})();
