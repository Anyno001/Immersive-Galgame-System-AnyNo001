import { recoverOperation } from '../../storage/automatic-recovery.js';
import { createMediaLeaseScope } from '../../media/media-lease-scope.js';
import { requireMediaCache } from '../../media/media-cache-owner.js';
import { metadataBytes } from '../../media/media-metadata-size.js';
// CG 库界面状态（不碰 DOM），工具栏面板和设置页共用。
// 打开：先读目录（每张一条轻记录）马上出列表；随后后台对账，只有真有新图 / 删图时才动列表。
// 翻页：只为当前页取缩略图，最多 3 张同时读；每张单独通知（onChange('thumb', key)），界面只换那一格。
// 状态文字永远说清楚在做哪一步、做到第几张、哪张失败了为什么。
import { CG_PAGE_SIZE, cgPageSlice, cgReasonText, filterCgEntries, cgEntryStamp } from '../../media/cg-library.js';

const THUMB_WORKERS = 3;
const ORDER_KEY = 'igs:cg-order:v1';

// 排序偏好工具栏面板和设置页共用（options.storage）；读写失败按默认的最新在前。
function readOldestFirst(storage) {
    try { return Boolean(storage && storage.getItem(ORDER_KEY) === 'oldest'); } catch { return false; }
}

function writeOldestFirst(storage, on) {
    try { if (storage) storage.setItem(ORDER_KEY, on ? 'oldest' : 'newest'); } catch { /* 存不下就只在这次打开里生效 */ }
}

export function createCgLibraryView(library, options = {}) {
    const pageSize = Number(options.pageSize) > 0 ? Math.max(1, Math.min(200, Math.floor(Number(options.pageSize)))) : CG_PAGE_SIZE;
    let onChange = typeof options.onChange === 'function' ? options.onChange : () => {};
    const state = {
        phase: 'idle',
        sync: null,
        syncNote: '',
        notice: '',
        error: '',
        filters: { favoritesOnly: false, showHidden: false, chatId: '', oldestFirst: readOldestFirst(options.storage) },
        all: [],
        list: [],
        page: 0,
        pages: 1,
        entries: [],
    };
    // 这里只持资源键和任务状态，像素与对象 URL 归中央缓存。
    // library 为 null 且无显式 mediaCache 时：直接返回 'CG 库不可用' 状态，不需要真实缓存。
    const rawCache = options.mediaCache || library?.mediaCache;
    if (!rawCache) {
        const unavailState = { phase: 'error', sync: null, syncNote: '', notice: '', error: 'CG 库不可用', filters: { favoritesOnly: false, showHidden: false, chatId: '', oldestFirst: readOldestFirst(options.storage) }, all: [], list: [], page: 0, pages: 1, entries: [] };
        return { state: unavailState, open: () => Promise.resolve(), goto: () => {}, setFilters: () => {}, retry: () => {}, removeKeys: () => {}, patchEntry: () => {}, tileOf: () => ({ state: 'loading', url: '', reason: '' }), statusText: () => 'CG 库不可用', setNotice: () => {}, find: () => null, readFull: () => Promise.resolve(null), whenIdle: () => Promise.resolve(), dispose: () => {} };
    }
    const cache = requireMediaCache(rawCache, 'cg-view', library?.mediaCache);
    const thumbKey = key => `thumb:cg:${key}:${cgEntryStamp(state.all.find(entry => entry.key === key))}`;
    const thumbs = { get: key => cache.peek(thumbKey(key)), has: key => Boolean(cache.peek(thumbKey(key))), set: (key, url) => cache.remember(thumbKey(key), url), delete: key => cache.forget(thumbKey(key)) };
    const leases = createMediaLeaseScope(cache);
    const failed = cache.auxiliary.createMap('cg-failures');
    const batching = new Map();
    const working = new Map();
    let openGen = 0;
    let thumbGeneration = 0;
    let queue = [];
    let opening = null;
    let disposed = false;
    let opened = false;
    let waiters = [];
    let workController = new AbortController();
    const resetThumbWork = () => { workController.abort(); workController = new AbortController(); thumbGeneration += 1; failed.clear(); queue = []; batching.clear(); working.clear(); };
    const owner = cache.auxiliary.register('cg-catalogue', {
        clear() {
            openGen += 1; resetThumbWork(); opening = null;
            state.all = []; state.list = []; state.entries = []; state.phase = 'idle'; state.sync = null;
            leases.releaseAll(); wake();
        },
        destroy() { disposed = true; workController.abort(); onChange = () => {}; },
        stats: () => ({ count: state.all.length, activeScopes: opened ? 1 : 0, pending: Number(Boolean(opening)) + batching.size + working.size + queue.length }),
    });
    const offClear = cache.onClear(() => { if (!disposed && opened) void open(); });
    let offChanged = null;
    const refreshing = new Set();
    const refreshTokens = new Map();

    const emit = (type, key) => {
        try { onChange(type, key); } catch (error) { console.warn('[IGS] CG 库界面刷新失败', type, error); }
    };
    const busy = () => Boolean(opening) || refreshing.size > 0 || batching.size > 0 || working.size > 0 || queue.length > 0;
    const wake = () => {
        if (busy()) return;
        const list = waiters;
        waiters = [];
        for (const resolve of list) resolve();
    };

    function recompute(all = state.all) {
        const list = filterCgEntries(all, state.filters);
        const sliced = cgPageSlice(list, state.page, pageSize);
        if (!owner.reserve(metadataBytes({ all, list, entries: sliced.items }) + pageSize * 256)) {
            resetThumbWork(); state.sync = null; state.phase = 'error';
            state.error = 'CG 数量过多，暂时无法完整加载（图片均已保留）';
            emit('list'); return false;
        }
        state.all = all; state.list = list;
        state.page = sliced.page;
        state.pages = sliced.pages;
        state.entries = sliced.items;
        leases.begin();
        for (const entry of state.entries) leases.use(thumbKey(entry.key));
        leases.end();
        return true;
    }

    const pageKeys = () => state.entries.map((e) => JSON.stringify([e.key, cgEntryStamp(e), e.hidden, e.favorite])).join('\n');

    const onPage = (key) => state.entries.some((e) => e.key === key);
    const pending = (key) => batching.has(key) || working.has(key) || queue.some((e) => e.key === key);
    const currentEntry = (entry) => !disposed && state.all.some((e) => e.key === entry.key
        && e.ready && cgEntryStamp(e) === cgEntryStamp(entry));

    function replaceEntries(entries) {
        const next = new Map(entries.map((e) => [e.key, e]));
        for (const old of state.all) {
            const entry = next.get(old.key);
            if (!entry || !entry.ready || cgEntryStamp(entry) !== cgEntryStamp(old)) {
                thumbs.delete(old.key);
                failed.delete(old.key);
            }
        }
        if (!recompute(entries)) return false;
        queue = queue.filter(currentEntry);
        return true;
    }

    function remember(key, url) {
        thumbs.set(key, url);
        failed.delete(key);

    }

    function dropEntry(key) {
        const before = pageKeys();
        if (!recompute(state.all.map((e) => (e.key === key ? { ...e, ready: false } : e)))) return;
        if (before !== pageKeys()) { emit('list'); loadPageThumbs(); }
    }

    function finish(key, gen) {
        if (working.get(key) === gen) working.delete(key);
        if (disposed) { wake(); return; }
        emit('thumb', key);
        pump();
        void loadPageThumbs();
        wake();
    }

    function pump() {
        if (disposed) return;
        while (working.size < THUMB_WORKERS && queue.length) {
            const entry = queue.shift();
            const gen = thumbGeneration;
            working.set(entry.key, gen);
            Promise.resolve()
                .then(() => recoverOperation(() => library.makeThumb(entry), {
                    signal: workController.signal,
                    isActive: () => !disposed && gen === thumbGeneration && onPage(entry.key),
                    shouldRecover: result => result?.reason !== 'missing',
                }))
                .catch(() => ({ ok: false, reason: 'thumb-failed' }))
                .then((result) => {
                    if (result?.cancelled) { finish(entry.key, gen); return; }
                    if (disposed || gen !== thumbGeneration || cgEntryStamp(entry) !== cgEntryStamp(state.all.find(row => row.key === entry.key))) {
                        finish(entry.key, gen); return;
                    }
                    if (result && result.ok) remember(entry.key, result.dataUrl);
                    else {
                        const reason = (result && result.reason) || 'thumb-failed';
                        failed.set(entry.key, reason);
                        if (reason === 'missing') dropEntry(entry.key);
                    }
                    finish(entry.key, gen);
                });
        }
    }

    // 已存缩略图按批读（一次事务），读不到的再排队现做；排队只留本页的格子。
    async function loadPageThumbs() {
        if (disposed) return;
        queue = queue.filter((e) => onPage(e.key));
        const need = state.entries.filter((e) => !thumbs.has(e.key) && !failed.has(e.key) && !pending(e.key));
        if (!need.length) { emit('status'); wake(); return; }
        const gen = thumbGeneration;
        for (const e of need) batching.set(e.key, gen);
        emit('status');
        let cached = new Map();
        try { cached = await library.readThumbs(need); } catch { cached = new Map(); }
        for (const e of need) if (batching.get(e.key) === gen) batching.delete(e.key);
        if (disposed) { wake(); return; }
        if (gen !== thumbGeneration) { void loadPageThumbs(); return; }
        for (const e of need) {
            if (!currentEntry(e)) continue;
            const url = cached.get(e.key);
            if (url) { remember(e.key, url); emit('thumb', e.key); }
            else if (onPage(e.key) && !pending(e.key) && !thumbs.has(e.key)) queue.push(state.entries.find((x) => x.key === e.key) || e);
        }
        pump();
        emit('status');
        loadPageThumbs();
        wake();
    }

    async function runOpen(gen) {
        state.phase = 'loading';
        state.error = '';
        state.syncNote = '';
        state.sync = null;
        emit('list');
        if (!library) { state.phase = 'error'; state.error = 'CG 库不可用'; emit('list'); return; }
        const index = await library.readIndex();
        if (gen !== openGen) return;
        const fromIndex = index.ok && index.entries.length > 0;
        if (fromIndex) {
            if (!recompute(index.entries)) return;
            state.phase = 'ready';
            emit('list');
            loadPageThumbs();
        }
        state.sync = { phase: 'keys', done: 0, total: 0, first: !fromIndex };
        emit('status');
        const synced = await recoverOperation(() => library.syncIndex((progress) => {
            if (gen !== openGen) return;
            state.sync = { ...state.sync, ...progress };
            emit('status');
        }), { repeatable: 'save', isActive: () => !disposed && gen === openGen,
            signal: workController.signal,
            shouldRecover: result => !result?.entries?.length,
            onRecover() { state.syncNote = '正在恢复 CG 列表'; emit('status'); } });
        if (gen !== openGen) return;
        state.sync = null;
        if (!synced.ok && !synced.entries.length && !fromIndex) {
            state.phase = 'error';
            state.error = `CG 库加载失败：${cgReasonText(synced.reason)}`;
            emit('list');
            return;
        }
        state.syncNote = synced.ok ? '' : `部分内容加载失败：${cgReasonText(synced.reason)}`;
        const before = pageKeys();
        const total = state.list.length;
        if (!recompute(synced.entries)) return;
        if (!fromIndex || before !== pageKeys() || total !== state.list.length) {
            state.phase = 'ready';
            emit('list');
            loadPageThumbs();
        } else {
            state.phase = 'ready';
            emit('status');
        }
    }

    function onLibraryChanged(payload) {
        if (disposed || !payload || typeof library?.refreshEntry !== 'function') return;
        const { chatId, messageId, swipeId, slot } = payload;
        if (typeof chatId !== 'string' || !chatId || !Number.isSafeInteger(messageId) || messageId < 0
            || !Number.isSafeInteger(swipeId) || swipeId < 0 || !Number.isSafeInteger(slot) || slot < 1) return;
        const key = `${chatId}|${messageId}|${swipeId}|${slot}`;
        const token = {};
        refreshTokens.set(key, token);
        const job = Promise.resolve().then(async () => {
            // 初次打开的目录快照先落地，再按通知重读当前槽位，避免旧列表覆盖新图。
            if (opening) await opening;
            if (disposed || refreshTokens.get(key) !== token) return;
            const result = await recoverOperation(() => library.refreshEntry(key), {
                repeatable: 'read',
                signal: workController.signal,
                isActive: () => !disposed && refreshTokens.get(key) === token,
                onRecover() { state.notice = '正在恢复 CG 列表'; emit('status'); },
            });
            if (opening) await opening;
            if (disposed || refreshTokens.get(key) !== token) return;
            if (!result?.ok) {
                state.notice = `CG 刷新失败：${cgReasonText(result?.reason)}`;
                emit('status');
                return;
            }
            const entries = state.all.filter((e) => e.key !== key);
            if (result.entry) entries.push(result.entry);
            if (!replaceEntries(entries)) return;
            state.notice = result.warning ? `图片已替换，列表同步需重试：${cgReasonText(result.warning)}` : '';
            emit('list');
            emit('entry', key);
            loadPageThumbs();
        }).catch(error => { if (!disposed) { state.notice = `CG 更新未完成：${cgReasonText(error?.message || 'read-failed')}`; emit('status'); } })
            .finally(() => {
                refreshing.delete(job);
                if (refreshTokens.get(key) === token) refreshTokens.delete(key);
                wake();
            });
        refreshing.add(job);
    }

    function open(filters) {
        if (disposed) return Promise.resolve();
        opened = true;
        if (!offChanged && typeof library?.onChanged === 'function') {
            const off = library.onChanged(onLibraryChanged);
            offChanged = typeof off === 'function' ? off : () => {};
        }
        if (filters) state.filters = { ...state.filters, ...filters };
        const gen = ++openGen;
        resetThumbWork();
        state.notice = '';
        const job = recoverOperation(async () => { await runOpen(gen); return { ok: true }; }, {
            repeatable: 'read',
            signal: workController.signal,
            isActive: () => !disposed && gen === openGen,
            onRecover() { state.syncNote = '正在恢复 CG 库'; emit('status'); },
        }).catch(error => {
            if (gen !== openGen) return;
            state.phase = 'error';
            state.error = `无法打开 CG 库：${cgReasonText(error?.message || 'read-failed')}`;
            emit('list');
        }).finally(() => {
            if (opening === job) opening = null;
            wake();
        });
        opening = job;
        return job;
    }

    function goto(page) {
        state.page = Math.max(0, Number(page) || 0);
        if (!recompute()) return;
        emit('list');
        loadPageThumbs();
    }

    function setFilters(patch) {
        state.filters = { ...state.filters, ...patch };
        if (patch && Object.hasOwn(patch, 'oldestFirst')) writeOldestFirst(options.storage, state.filters.oldestFirst);
        state.page = 0;
        if (!recompute()) return;
        emit('list');
        loadPageThumbs();
    }

    function retry(key) {
        const entry = state.entries.find((e) => e.key === key);
        if (!entry || pending(key)) return;
        thumbs.delete(key);
        failed.delete(key);
        queue.push(entry);
        emit('thumb', key);
        pump();
        void loadPageThumbs();
    }

    function removeKeys(keys) {
        const gone = new Set(keys || []);
        if (!gone.size) return;
        for (const key of gone) { thumbs.delete(key); failed.delete(key); }
        queue = queue.filter((e) => !gone.has(e.key));
        if (!recompute(state.all.filter((e) => !gone.has(e.key)))) return;
        emit('list');
        loadPageThumbs();
    }

    function patchEntry(key, fields) {
        if (!recompute(state.all.map((e) => (e.key === key ? { ...e, ...fields } : e)))) return;
        emit('list');
        loadPageThumbs();
    }

    function thumbCounts() {
        const c = { ok: 0, loading: 0, failed: 0 };
        for (const e of state.entries) c[tileOf(e.key).state] += 1;
        return c;
    }

    function statusText() {
        if (state.phase === 'error') return state.error;
        const parts = [];
        const sync = state.sync;
        if (sync && sync.phase === 'index' && sync.total) {
            parts.push(`${sync.first ? '首次打开，正在整理 CG 列表' : '正在更新新增 CG'}：${sync.done} / ${sync.total} 张`);
        } else if (sync) {
            parts.push(state.phase === 'ready' ? '正在检查新图' : '正在加载 CG 列表');
        } else if (state.phase === 'loading') {
            parts.push('正在加载 CG 列表');
        }
        if (state.phase === 'ready' && state.entries.length) {
            const c = thumbCounts();
            if (c.loading) parts.push(`缩略图加载中：${c.ok} / ${state.entries.length}${c.failed ? `（${c.failed} 张加载失败）` : ''}`);
            else if (c.failed) parts.push(`正在重新加载本页 ${c.failed} 张图片`);
        }
        if (state.syncNote) parts.push(state.syncNote);
        if (state.notice) parts.push(state.notice);
        return parts.join(' · ');
    }

    function tileOf(key) {
        const url = thumbs.get(key) || '';
        if (url) return { state: 'ok', url, reason: '' };
        if (failed.has(key)) return { state: 'failed', url: '', reason: cgReasonText(failed.get(key)) };
        return { state: 'loading', url: '', reason: '' };
    }

    return {
        state,
        open,
        goto,
        setFilters,
        retry,
        removeKeys,
        patchEntry,
        tileOf,
        statusText,
        setNotice(text) { state.notice = String(text || ''); emit('status'); },
        find: (key) => state.entries.find((e) => e.key === key) || null,
        readFull: (entry, options) => library.readFull(entry, options),
        whenIdle: () => (busy() ? new Promise((resolve) => { waiters.push(resolve); }) : Promise.resolve()),
        dispose() {
            disposed = true; offClear(); owner.destroy(); failed.destroy();
            openGen += 1;
            disposed = true;
            offChanged?.();
            offChanged = null;
            refreshTokens.clear();
            queue = [];
            onChange = () => {};
        },
    };
}
