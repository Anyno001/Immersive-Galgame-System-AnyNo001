// 数值状态栏挂载：监听酒馆聊天区，把显示正则留下的 [igs-stat] 小节点收走，
// 在最新一条 AI 楼末尾画出状态栏（只在最新楼画；旧楼只清掉标签）。数据全部来自 IGS.stats。
import { getCandidateDocuments } from '../../host/tavern-helper-adapter.js';
import { STATUS_BAR_TAG_CLASS, parseTagPayload } from './tag-regex.js';
import { STATUS_BAR_CSS, STATUS_BAR_STYLE_ID } from './style.js';
import { renderStatusBar } from './view.js';

const EXPAND_KEY = 'igs.statusBar.expanded';
const DIMS = ['好感', '信任', '了解', '芥蒂'];
const WIDE_PX = 560;
const RECENT_FLOORS = 5;

function storageOf(global) {
    try { return global.localStorage || globalThis.localStorage || null; } catch { return null; }
}
function readExpanded(global) {
    try { return storageOf(global)?.getItem(EXPAND_KEY) === '1'; } catch { return false; }
}
function writeExpanded(global, on) {
    try {
        const storage = storageOf(global);
        if (on) storage?.setItem(EXPAND_KEY, '1');
        else storage?.removeItem(EXPAND_KEY);
    } catch { /* 记不住就算了 */ }
}

// deps：{ global, readFavor, readHero, onStatsUpdated(handler)->off }
export function createStatusBarHost(deps) {
    const { global, readFavor, readHero, onStatsUpdated } = deps;
    let doc = null;
    let chat = null;
    let observer = null;
    let timer = null;
    let off = null;
    let started = false;
    let snapshot = new Map();
    let deltas = {};
    let deltaOwner = '';
    let deltaFresh = false;
    let expanded = false;

    const snap = () => new Map((readFavor() || []).map((row) => [row.name, { ...row.dims }]));

    function captureDeltas() {
        const next = snap();
        const found = {};
        for (const [name, dims] of next) {
            const old = snapshot.get(name);
            if (!old) continue;
            for (const k of DIMS) {
                const d = (Number(dims[k]) || 0) - (Number(old[k]) || 0);
                if (d) (found[name] = found[name] || {})[k] = d;
            }
        }
        snapshot = next;
        if (Object.keys(found).length) { deltas = found; deltaFresh = true; }
    }

    function latestAiMes() {
        const list = chat ? [...chat.querySelectorAll('.mes')] : [];
        for (let i = list.length - 1; i >= 0; i -= 1) {
            const mes = list[i];
            if (mes.getAttribute('is_user') !== 'true' && mes.getAttribute('is_system') !== 'true') return mes;
        }
        return null;
    }

    function drawBar(bar, mesId, animate) {
        if (deltaFresh) { deltaOwner = mesId; deltaFresh = false; }
        const names = JSON.parse(bar.dataset.names || '[]');
        bar.dataset.wide = String(bar.clientWidth >= WIDE_PX);
        bar.classList.toggle('is-anim', Boolean(animate));
        const html = renderStatusBar({
            rows: readFavor(),
            names,
            hero: readHero(),
            expanded: bar.dataset.expanded === 'true',
            wide: bar.dataset.wide === 'true',
            deltas: deltaOwner === mesId ? deltas : {},
        });
        if (!html) { bar.remove(); return; }
        if (bar.dataset.sig !== html) { bar.dataset.sig = html; bar.innerHTML = html; }
    }

    // 收走一条消息里的标签小节点，返回里面点到的角色名
    function consumeTags(text) {
        const names = [];
        for (const node of [...text.querySelectorAll(`.${STATUS_BAR_TAG_CLASS}`)]) {
            const { who } = parseTagPayload(node.getAttribute('data-p'));
            if (who && !names.includes(who)) names.push(who);
            const parent = node.parentElement;
            node.remove();
            // 标签单独成段时，留下的空段落一并清掉
            if (parent && parent !== text && parent.tagName === 'P' && !parent.textContent.trim() && !parent.children.length) parent.remove();
        }
        return names;
    }

    function scan() {
        timer = null;
        if (!chat || !started) return;
        const latest = latestAiMes();
        const recent = [...chat.querySelectorAll('.mes_text')].slice(-RECENT_FLOORS);
        for (const text of recent) {
            const mes = text.closest('.mes');
            let bar = text.querySelector(':scope > .igs-sb');
            const hasTags = text.querySelector(`.${STATUS_BAR_TAG_CLASS}`);
            if (mes !== latest) {
                if (hasTags) consumeTags(text);
                if (bar) bar.remove();
                continue;
            }
            if (!hasTags) continue;
            const names = consumeTags(text);
            if (!bar) {
                bar = doc.createElement('div');
                bar.className = 'igs-sb';
                bar.dataset.expanded = String(expanded);
                bar.dataset.names = '[]';
                text.appendChild(bar);
            } else if (bar !== text.lastElementChild) text.appendChild(bar);
            const merged = [...new Set([...JSON.parse(bar.dataset.names || '[]'), ...names])];
            bar.dataset.names = JSON.stringify(merged);
            drawBar(bar, mes.getAttribute('mesid') || '', true);
        }
    }

    const schedule = () => { if (timer === null && started) timer = global.setTimeout(scan, 120); };

    function refresh() {
        captureDeltas();
        const mes = latestAiMes();
        const bar = mes && mes.querySelector('.mes_text > .igs-sb');
        if (bar) drawBar(bar, mes.getAttribute('mesid') || '', true);
    }

    function onClick(event) {
        const btn = event.target && event.target.closest && event.target.closest('[data-sb-toggle]');
        const bar = btn && btn.closest('.igs-sb');
        if (!bar) return;
        expanded = bar.dataset.expanded !== 'true';
        writeExpanded(global, expanded);
        bar.dataset.expanded = String(expanded);
        const mes = bar.closest('.mes');
        drawBar(bar, (mes && mes.getAttribute('mesid')) || '', true);
    }

    function attach(tries = 0) {
        if (!started) return;
        doc = getCandidateDocuments(global).find((d) => d && d.getElementById && d.getElementById('chat')) || null;
        chat = doc && doc.getElementById('chat');
        if (!chat) {
            if (tries < 30) timer = global.setTimeout(() => attach(tries + 1), 1000);
            return;
        }
        timer = null;
        if (!doc.getElementById(STATUS_BAR_STYLE_ID)) {
            const style = doc.createElement('style');
            style.id = STATUS_BAR_STYLE_ID;
            style.textContent = STATUS_BAR_CSS;
            (doc.head || doc.documentElement).appendChild(style);
        }
        const View = doc.defaultView || global;
        observer = new View.MutationObserver(schedule);
        observer.observe(chat, { childList: true, subtree: true });
        chat.addEventListener('click', onClick);
        snapshot = snap();
        off = onStatsUpdated(() => refresh());
        scan();
    }

    return {
        start() {
            if (started) return;
            started = true;
            expanded = readExpanded(global);
            attach();
        },
        stop() {
            if (!started) return;
            started = false;
            if (timer !== null) global.clearTimeout(timer);
            timer = null;
            if (observer) observer.disconnect();
            observer = null;
            if (chat) chat.removeEventListener('click', onClick);
            if (typeof off === 'function') off();
            off = null;
            if (doc) {
                const style = doc.getElementById(STATUS_BAR_STYLE_ID);
                if (style) style.remove();
                doc.querySelectorAll('.igs-sb').forEach((node) => node.remove());
            }
            chat = null;
            doc = null;
        },
        scanNow: scan,
    };
}
