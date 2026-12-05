// 过场等待CG 本卡番外图集存储（IndexedDB igs-wait-cg）。
// 按角色卡 scopeKey 分开存，收藏图免于上限轮替删除；无 indexedDB 时退回内存存储。
import { createIdbConnection } from './idb-connection.js';

const DB_NAME = 'igs-wait-cg';
const DB_VERSION = 1;
const STORE = 'items';
const CARD_INDEX = 'by_card';

export function normalizeWaitCgCardKey(cardKey) {
    const key = String(cardKey || '').trim();
    return key || 'global';
}

export function normalizeWaitCgRecord(value) {
    const src = value && typeof value === 'object' ? value : {};
    const id = String(src.id || '').trim();
    const dataUrl = String(src.dataUrl || '').trim();
    if (!id || !dataUrl) return null;
    const createdAt = Number(src.createdAt);
    return {
        id,
        cardKey: normalizeWaitCgCardKey(src.cardKey),
        dataUrl,
        favorite: src.favorite === true,
        worldview: String(src.worldview || 'modern').trim() || 'modern',
        createdAt: Number.isFinite(createdAt) && createdAt > 0 ? Math.round(createdAt) : Date.now(),
    };
}

// 超过上限时只清理未收藏且最早生成的记录，收藏图始终保留。
export function selectWaitCgEvictions(records, maxCount) {
    const limit = Math.round(Number(maxCount) || 0);
    if (limit <= 0) return [];
    const list = Array.isArray(records) ? records : [];
    const overflow = list.length - limit;
    if (overflow <= 0) return [];
    return list
        .filter((item) => item && !item.favorite)
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
        .slice(0, overflow)
        .map((item) => item.id);
}

function sortNewestFirst(records) {
    return (Array.isArray(records) ? records : [])
        .slice()
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function createMemoryWaitCgStore() {
    const items = new Map();
    return {
        async listByCard(cardKey) {
            const key = normalizeWaitCgCardKey(cardKey);
            const matched = [];
            for (const item of items.values()) {
                if (item.cardKey === key) matched.push({ ...item });
            }
            return sortNewestFirst(matched);
        },
        async get(id) {
            const item = items.get(String(id || ''));
            return item ? { ...item } : null;
        },
        async add(value, options = {}) {
            const record = normalizeWaitCgRecord(value);
            if (!record) return { ok: false, reason: 'invalid-record' };
            items.set(record.id, record);
            const existing = await this.listByCard(record.cardKey);
            const evicted = selectWaitCgEvictions(existing, options.maxCount);
            for (const id of evicted) items.delete(id);
            return { ok: true, record: { ...record }, evicted };
        },
        async setFavorite(id, favorite) {
            const key = String(id || '');
            const existing = items.get(key);
            if (!existing) return { ok: false, reason: 'not-found' };
            const updated = { ...existing, favorite: favorite === true };
            items.set(key, updated);
            return { ok: true, record: { ...updated } };
        },
        async remove(id) {
            items.delete(String(id || ''));
            return { ok: true };
        },
    };
}

export function createIndexedDbWaitCgStore(globalObject = globalThis) {
    const idb = globalObject && globalObject.indexedDB;
    if (!idb) return createMemoryWaitCgStore();
    const conn = createIdbConnection(idb, DB_NAME, DB_VERSION, (db) => {
        if (!db.objectStoreNames.contains(STORE)) {
            const store = db.createObjectStore(STORE, { keyPath: 'id' });
            store.createIndex(CARD_INDEX, 'cardKey', { unique: false });
        }
    });
    const run = (mode, fn) => conn.transact(STORE, mode, (tx) => fn(tx.objectStore(STORE)));
    return {
        async listByCard(cardKey) {
            const key = normalizeWaitCgCardKey(cardKey);
            const rows = (await run('readonly', (store) => store.index(CARD_INDEX).getAll(key))) || [];
            return sortNewestFirst(rows);
        },
        async get(id) {
            return (await run('readonly', (store) => store.get(String(id || '')))) || null;
        },
        async add(value, options = {}) {
            const record = normalizeWaitCgRecord(value);
            if (!record) return { ok: false, reason: 'invalid-record' };
            await run('readwrite', (store) => store.put(record));
            const existing = await this.listByCard(record.cardKey);
            const evicted = selectWaitCgEvictions(existing, options.maxCount);
            if (evicted.length) {
                await run('readwrite', (store) => {
                    for (const id of evicted) store.delete(id);
                });
            }
            return { ok: true, record, evicted };
        },
        async setFavorite(id, favorite) {
            const existing = await this.get(id);
            if (!existing) return { ok: false, reason: 'not-found' };
            const updated = { ...existing, favorite: favorite === true };
            await run('readwrite', (store) => store.put(updated));
            return { ok: true, record: updated };
        },
        async remove(id) {
            await run('readwrite', (store) => store.delete(String(id || '')));
            return { ok: true };
        },
    };
}
