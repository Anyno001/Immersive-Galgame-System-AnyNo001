import { LOG_SPEEDS } from './log-reader-settings.js';
import { FLOW_STEP_MS, PAUSE_CHARS, TYPE_PAUSE_MS, TYPE_STEP_MS, splitChars } from './log-reader-layer.js';
import { stripTextFxMarkup } from './text-fx.js';
import { COMM_EDGE_PX } from './comm-reader-settings.js';
import { commSkinCss, commSkinHooks } from './comm-reader-style.js';

// 通讯模式的 DOM 层：在 #igs-dialog-layer 里挂 #igs-comm-reader，DOM 与 class 照搬效果图。
// 取数、翻批、音效由 reader-host 负责，这里只认传进来的 view。
const states = new WeakMap();
const CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
// 皮肤没提供文案时的默认写法；皮肤钩子的 text 可整体或部分覆盖：{ scene, noise1, noise2, recall, draft, busy(t), time(t) }。
const DEFAULT_TEXT = Object.freeze({ scene: '— 场景 —', noise1: '沙沙，信号杂音', noise2: '滋，信号不稳', recall: '对方撤回了一条消息', opts: '当时的选择', draft: '对方编辑了半天', busy: (t) => t, time: (t) => t });

function stateOf(overlay) {
    let s = states.get(overlay);
    if (!s) states.set(overlay, (s = { sig: '', rendered: 0, reveal: null, view: null, skin: '' }));
    return s;
}

function el(doc, tag, cls, text) {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
}

function winOf(node) {
    return (node && node.ownerDocument && node.ownerDocument.defaultView) || globalThis;
}

function reducedMotion(overlay) {
    const win = winOf(overlay);
    return typeof win.matchMedia === 'function' && win.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function ensureRoot(overlay) {
    const found = overlay.querySelector('#igs-comm-reader');
    if (found) return found;
    const layer = overlay.querySelector('#igs-dialog-layer');
    if (!layer) return null;
    const root = el(overlay.ownerDocument, 'div');
    root.id = 'igs-comm-reader';
    root.innerHTML = '<div class="stage"><div class="scene"><i class="t2"></i><i class="t1"></i><i class="w"></i></div><div class="bg-extra is-grain"></div><div class="bg-extra is-ambient"></div><div class="bg-extra is-pattern"></div></div>'
        + '<div class="scene-peek"><div class="bg-img"></div></div>'
        + '<div class="scene-tint"><div class="bg-img"></div></div>'
        + '<div class="app">'
        + '<div class="scene-strip"><div class="scene-meta"><div class="scene-loc"></div><div class="scene-sub"><span class="scene-time"></span><button class="scene-fold" type="button" title="收起场景图" aria-label="收起场景图"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10l4-4 4 4"/></svg></button></div></div>'
        + '<div class="scene-card" title="点击放大查看当前场景"><div class="sc-frame"><span class="sc-tape"></span><span class="sc-badge">CAM 01</span><div class="sc-photo"><img alt="" loading="lazy" draggable="false"></div><div class="sc-wide-cap"><span class="sc-wloc"></span><span class="sc-wtime"></span></div></div></div></div>'
        + '<div class="scroll"><div class="list"></div></div></div>';
    layer.insertBefore(root, layer.firstChild);
    bindRoot(overlay, root);
    return root;
}

function bindRoot(overlay, root) {
    const s = stateOf(overlay);
    root.addEventListener('click', (event) => {
        const target = event.target && event.target.closest ? event.target : null;
        if (!target) return;
        const viewer = target.closest('.igs-cm-viewer');
        if (viewer) { event.stopPropagation(); viewer.remove(); return; }
        const foldBtn = target.closest('.scene-fold') || (target.closest('.scene-strip.collapsed .scene-meta') ? root.querySelector('.scene-fold') : null);
        if (foldBtn) {
            event.stopPropagation();
            const strip = root.querySelector('.scene-strip');
            if (strip) {
                const collapsed = strip.classList.toggle('collapsed');
                const label = collapsed ? '展开场景图' : '收起场景图';
                foldBtn.title = label;
                foldBtn.setAttribute('aria-label', label);
            }
            return;
        }
        const sceneCard = target.closest('.scene-card');
        if (sceneCard) {
            event.stopPropagation();
            const src = sceneCard.querySelector('img')?.getAttribute('src');
            if (src) {
                const box = el(overlay.ownerDocument, 'div', 'igs-cm-viewer');
                const img = el(overlay.ownerDocument, 'img');
                img.setAttribute('src', src);
                img.draggable = false;
                box.append(img);
                root.append(box);
            }
            return;
        }
        if (target.closest('.scene-strip')) { event.stopPropagation(); return; }
        const pic = target.closest('.pic img');
        if (pic) {
            event.stopPropagation();
            const box = el(overlay.ownerDocument, 'div', 'igs-cm-viewer');
            const img = el(overlay.ownerDocument, 'img');
            img.setAttribute('src', pic.getAttribute('src'));
            img.draggable = false;
            box.append(img);
            root.append(box);
            return;
        }
        const opt = target.closest('.opt');
        if (opt) {
            event.stopPropagation();
            const box = opt.parentNode;
            if (!box.classList.contains('live') && box.dataset.sent !== '0') return;
            [...box.children].forEach((b) => b.classList.toggle('on', b === opt));
            box.classList.remove('live');
            box.classList.add('done');
            box.dataset.sent = '0';
            // 点选后立刻出我方的话（还没发送也先显示），再点别的选项就改这张卡的字。
            const after = box.nextElementSibling;
            let me = after && after.classList.contains('mgap') ? after.nextElementSibling : null;
            if (!me || !me.classList.contains('me')) {
                const gap = el(overlay.ownerDocument, 'div', 'mgap');
                me = el(overlay.ownerDocument, 'div', 'card me pop');
                box.after(gap, me);
            }
            me.textContent = opt.textContent;
            scrollEnd(root);
            if (s.view && s.view.onPick) s.view.onPick(opt.textContent);
            return;
        }
        if (target.closest('.noise,.hes')) {
            const fold = target.closest('.noise,.hes');
            event.stopPropagation();
            if (target.closest('button')) fold.classList.toggle('open');
            return;
        }
        if (!target.closest('.scroll')) return;
        if (s.view && s.view.onTap) s.view.onTap();
    });
}

function scrollEnd(root) {
    const scroll = root.querySelector('.scroll');
    if (scroll) scroll.scrollTop = scroll.scrollHeight;
}

function textOf(view) {
    return { ...DEFAULT_TEXT, ...(commSkinHooks(view && view.settings && view.settings.skin).text || {}) };
}

function dotsCard(doc) {
    const c = el(doc, 'div', 'card');
    const d = el(doc, 'div', 'dots');
    d.innerHTML = '<i></i><i></i><i></i>';
    c.append(d);
    return c;
}

function choicesNode(doc, item, T) {
    const box = el(doc, 'div', 'choices');
    item.opts.forEach((o, i) => {
        const b = el(doc, 'button', `opt${item.picked === i ? ' on' : ''}`, o);
        b.type = 'button';
        box.append(b);
    });
    if (item.live) box.classList.add('live');
    else box.classList.add('done');
    if (!item.folded) return box;
    const fold = el(doc, 'div', 'noise opts');
    const b = el(doc, 'button');
    b.type = 'button';
    b.append(el(doc, 'span', '', T.opts));
    b.insertAdjacentHTML('beforeend', CHEV);
    const raw = el(doc, 'div', 'raw');
    raw.append(box);
    fold.append(b, raw);
    return fold;
}

// 一个条目的节点（消息先留空，由出字写入）。
function itemNode(doc, item, view) {
    const T = textOf(view);
    switch (item.t) {
        case 'time': return el(doc, 'div', 'time mk', T.time(item.text));
        case 'recall': return el(doc, 'div', 'recall', T.recall);
        case 'busy': return el(doc, 'div', 'card busy', T.busy(item.text));
        case 'draft': {
            const e = el(doc, 'div', 'hes');
            const b = el(doc, 'button');
            b.type = 'button';
            b.innerHTML = '<i><b></b><b></b><b></b></i>';
            b.append(el(doc, 'span', '', T.draft));
            e.append(b, el(doc, 'div', 'raw', item.text));
            return e;
        }
        case 'cast': {
            const e = el(doc, 'div', 'cast');
            e.append(el(doc, 'b', '', T.scene), el(doc, 'p', '', stripTextFxMarkup(item.text)));
            return e;
        }
        case 'narr': {
            if (item.raw) return el(doc, 'div', 'narr', stripTextFxMarkup(item.text));
            const e = el(doc, 'div', 'noise');
            const b = el(doc, 'button');
            b.type = 'button';
            b.append(el(doc, 'span', '', item.row % 2 ? T.noise2 : T.noise1));
            b.insertAdjacentHTML('beforeend', CHEV);
            e.append(b, el(doc, 'div', 'raw', stripTextFxMarkup(item.text)));
            return e;
        }
        case 'photo': {
            const c = el(doc, 'div', 'card photo');
            const pic = el(doc, 'div', 'pic');
            const url = item.url || (view.photoOf ? view.photoOf(item) : '');
            if (url) {
                const img = el(doc, 'img');
                img.setAttribute('src', url);
                img.setAttribute('alt', '');
                img.setAttribute('loading', 'lazy');
                img.draggable = false;
                pic.append(img);
            }
            c.append(pic);
            if (item.cap) c.append(el(doc, 'div', 'cap', item.cap));
            return c;
        }
        case 'mgap': return el(doc, 'div', 'mgap');
        case 'who': return el(doc, 'div', 'who', item.text);
        case 'mine': return el(doc, 'div', 'card me', stripTextFxMarkup(item.text));
        case 'choices': return choicesNode(doc, item, T);
        default: return el(doc, 'div', item.me ? 'card me' : 'card', stripTextFxMarkup(item.text));
    }
}

// 当前行的条目逐个出现：消息先出「正在输入」再出字，时间跨度条按剧情时长停一会儿。点一下（finish）直接补完。
function revealRow(overlay, root, list, items, view) {
    const s = stateOf(overlay);
    const win = winOf(overlay);
    const doc = overlay.ownerDocument;
    const st = view.settings;
    const k = LOG_SPEEDS[st.speed] || 1;
    const calm = reducedMotion(overlay);
    const mode = calm ? 'off' : st.reveal;
    const job = { skip: false, timer: null, wake: null };
    const sleep = (ms) => new Promise((resolve) => {
        if (job.skip || !(ms > 0)) { resolve(); return; }
        job.wake = resolve;
        job.timer = win.setTimeout(() => { job.wake = null; resolve(); }, ms);
    });
    const finish = () => {
        job.skip = true;
        win.clearTimeout(job.timer);
        if (job.wake) { const w = job.wake; job.wake = null; w(); }
    };
    s.reveal = { finish };
    const run = async () => {
        for (const item of items) {
            const instant = job.skip || mode === 'off' && item.t !== 'time';
            if (item.t === 'card') {
                const text = stripTextFxMarkup(item.text);
                let dots = null;
                if (st.typing && !job.skip && !calm) {
                    dots = dotsCard(doc);
                    dots.classList.add('pop');
                    list.append(dots);
                    scrollEnd(root);
                    await sleep((500 + text.length * 30) * k);
                }
                const node = itemNode(doc, item, view);
                if (dots) dots.replaceWith(node); else list.append(node);
                if (st.sound && view.onPop && !job.skip) view.onPop(item);
                if (!job.skip && !instant && (mode === 'type' || mode === 'flow')) {
                    const total = splitChars(doc, node, (ch) => (mode === 'type' ? (PAUSE_CHARS.test(ch) ? TYPE_PAUSE_MS : TYPE_STEP_MS) : FLOW_STEP_MS) * k, 'igs-cm-fl');
                    if (mode === 'type') for (const span of node.querySelectorAll('.igs-cm-fl')) span.style.animationDuration = '1ms';
                    scrollEnd(root);
                    await sleep(total + 260);
                    node.textContent = text;
                } else if (!job.skip && !instant && mode === 'fade') {
                    node.classList.add('fade');
                    await sleep(400 * k);
                }
                scrollEnd(root);
                await sleep(300 * k);
                continue;
            }
            const node = itemNode(doc, item, view);
            if (!instant) node.classList.add(item.t === 'photo' ? 'pop' : 'fade');
            list.append(node);
            if (st.sound && item.t === 'photo' && view.onPop && !job.skip) view.onPop(item);
            scrollEnd(root);
            if (item.t === 'time' && st.wait && !calm) await sleep(item.waitMs);
            else if (!instant && item.t !== 'who') await sleep(item.t === 'choices' ? 200 : 500 * k);
        }
    };
    return run().then(() => { if (s.reveal && s.reveal.finish === finish) s.reveal = null; scrollEnd(root); });
}

function unmountSkin(s) {
    const fn = s.unmount;
    s.unmount = null;
    if (typeof fn === 'function') { try { fn(); } catch (error) { /* 卸载失败不影响阅读 */ } }
}

const setStyleVar = (node, name, value) => {
    if (value) { if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value); }
    else if (node.style.getPropertyValue(name)) node.style.removeProperty(name);
};

// 输入框与发送键复用纵向的 --igs-log-* 变量，换成当前皮肤的色。皮肤变了才读一次计算样式。
function syncInputSkin(overlay, root) {
    const cs = winOf(overlay).getComputedStyle(root);
    const get = (name) => cs.getPropertyValue(name).trim();
    const bar = /^#([0-9a-f]{6})$/i.exec(get('--bar'));
    if (bar) setStyleVar(overlay, '--igs-log-veil', [0, 2, 4].map((i) => parseInt(bar[1].slice(i, i + 2), 16)).join(' '));
    setStyleVar(overlay, '--igs-log-plate', get('--btn'));
    setStyleVar(overlay, '--igs-log-ink', get('--btn-ink') || get('--ink'));
    setStyleVar(overlay, '--igs-log-sub', get('--sub'));
    setStyleVar(overlay, '--igs-log-line', get('--bar-line'));
    setStyleVar(overlay, '--igs-log-acc', get('--btn-on') || get('--ink'));
}

function applyAttrs(overlay, root, view) {
    const doc = overlay.ownerDocument;
    const s = stateOf(overlay);
    const st = view.settings;
    if (overlay.hasAttribute('data-igs-log-skin')) overlay.removeAttribute('data-igs-log-skin');
    if (view.hidden) { if (!root.hasAttribute('data-hidden')) root.setAttribute('data-hidden', ''); } else root.removeAttribute('data-hidden');
    setStyleVar(root, '--fs', `${st.fontSize}px`);
    setStyleVar(root, '--lh', String(st.lineHeight / 100));
    setStyleVar(root, '--gap', `${st.paraGap}px`);
    setStyleVar(root, '--veil', st.bgVeil === 1 ? '' : String(st.bgVeil));
    if (root.getAttribute('data-fill') !== st.bgFill) root.setAttribute('data-fill', st.bgFill);
    if (root.getAttribute('data-bg-style') !== st.bgStyle) root.setAttribute('data-bg-style', st.bgStyle);
    if (root.getAttribute('data-scene-mode') !== st.sceneMode) root.setAttribute('data-scene-mode', st.sceneMode);
    const sc = view.sceneInfo || {};
    const scUrl = String(sc.url || '');
    const scLoc = String(sc.loc || '');
    const scTime = String(sc.time || '');
    if (!scUrl && !scLoc && !scTime) root.setAttribute('data-no-scene', '1');
    else root.removeAttribute('data-no-scene');
    if (!scUrl) root.setAttribute('data-no-scene-img', '1');
    else root.removeAttribute('data-no-scene-img');
    const scSig = `${scUrl}\n${scLoc}\n${scTime}`;
    if (s.sceneSig !== scSig) {
        s.sceneSig = scSig;
        const bgVal = scUrl ? `url("${scUrl.replace(/"/g, '\\"')}")` : '';
        const peekImg = root.querySelector('.scene-peek .bg-img');
        const tintImg = root.querySelector('.scene-tint .bg-img');
        const cardImg = root.querySelector('.scene-card img');
        if (peekImg) peekImg.style.backgroundImage = bgVal;
        if (tintImg) tintImg.style.backgroundImage = bgVal;
        if (cardImg) {
            if (scUrl) cardImg.setAttribute('src', scUrl);
            else cardImg.removeAttribute('src');
        }
        const locEl = root.querySelector('.scene-loc');
        const timeEl = root.querySelector('.scene-time');
        const wlocEl = root.querySelector('.sc-wloc');
        const wtimeEl = root.querySelector('.sc-wtime');
        if (locEl) locEl.textContent = scLoc || (scUrl ? '当前场景' : '');
        if (timeEl) timeEl.textContent = scTime;
        if (wlocEl) wlocEl.textContent = scLoc || (scUrl ? '当前场景' : '');
        if (wtimeEl) wtimeEl.textContent = scTime;
    }
    setStyleVar(root, '--edge', `${COMM_EDGE_PX[st.edge] || 16}px`);
    if (root.getAttribute('data-skin') !== st.skin || s.skin !== st.skin) {
        root.setAttribute('data-skin', st.skin);
        let tag = root.querySelector('style[data-comm-skin]');
        if (!tag) {
            tag = el(doc, 'style');
            tag.setAttribute('data-comm-skin', '');
            root.prepend(tag);
        }
        tag.textContent = commSkinCss(st.skin);
        s.skin = st.skin;
        unmountSkin(s);
        const mount = commSkinHooks(st.skin).mount;
        if (typeof mount === 'function') {
            // magic 挂在 .app 上，mermaid / monitor 挂在消息列表上。
            const host = st.skin === 'magic' ? root.querySelector('.app') : root.querySelector('.list');
            try { s.unmount = mount(host) || null; } catch (error) { s.unmount = null; }
        }
        syncInputSkin(overlay, root);
    }
}

// view：{ floorKey, sig（改变即重建）, byRow（commPlanOf 结果）, upto（含）, live, settings, skinText, hidden,
//   onTap, onPick(文字), onPop(条目), photoOf(条目) → 图片地址 }。返回 { revealing }：live 行出现完成时 resolve。
export function syncCommReader(overlay, view) {
    if (!overlay) return { revealing: null };
    if (!view) {
        overlay.removeAttribute('data-igs-comm-reader');
        overlay.removeAttribute('data-igs-log-reader');
        for (const k of ['veil', 'plate', 'ink', 'sub', 'line', 'acc']) overlay.style.removeProperty('--igs-log-' + k);
        const s = states.get(overlay);
        if (s) { unmountSkin(s); s.skin = ''; }
        return { revealing: null };
    }
    const root = ensureRoot(overlay);
    if (!root) return { revealing: null };
    // 立绘隐藏、对话框收起、输入框换皮、页码进度条这些共用规则认纵向的开关属性：通讯模式同时挂上。
    if (overlay.getAttribute('data-igs-comm-reader') !== 'on') overlay.setAttribute('data-igs-comm-reader', 'on');
    if (overlay.getAttribute('data-igs-log-reader') !== 'on') overlay.setAttribute('data-igs-log-reader', 'on');
    const s = stateOf(overlay);
    s.view = view;
    applyAttrs(overlay, root, view);
    const list = root.querySelector('.list');
    const sig = JSON.stringify([view.floorKey, view.sig || '']);
    let rebuilt = false;
    if (sig !== s.sig || view.upto + 1 < s.rendered) {
        if (s.reveal) s.reveal.finish();
        list.textContent = '';
        s.rendered = 0;
        s.sig = sig;
        rebuilt = true;
        // 上一楼（含用户发言）末尾承接条目：静态前置进列表，不走正在输入、音效和入场动画。
        for (const item of Array.isArray(view.tail) ? view.tail : []) {
            const node = itemNode(overlay.ownerDocument, item, view);
            node.dataset.carry = '1';
            list.append(node);
        }
    }
    let revealing = null;
    const before = s.rendered;
    const showAll = Number(view.settings && view.settings.perTap) >= 1e6;
    for (let i = s.rendered; i <= view.upto && i < view.byRow.length; i++) {
        const items = view.byRow[i] || [];
        if (!showAll && i === view.live) revealing = revealRow(overlay, root, list, items, view);
        else for (const item of items) list.append(itemNode(overlay.ownerDocument, item, view));
        s.rendered = i + 1;
    }
    if ((s.rendered !== before || (rebuilt && Array.isArray(view.tail) && view.tail.length)) && !revealing) scrollEnd(root);
    return { revealing };
}

export function finishCommReveal(overlay) {
    const s = overlay ? states.get(overlay) : null;
    if (!s || !s.reveal) return false;
    s.reveal.finish();
    return true;
}
