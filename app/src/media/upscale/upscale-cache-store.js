import { createIdbConnection } from '../idb-connection.js';

export const UPSCALE_CACHE_DB = 'igs-upscale-cache';
const DB_VERSION = 1;

export function createIdbUpscaleCacheStore(idb, dbName = UPSCALE_CACHE_DB) {
    const conn = createIdbConnection(idb, dbName, DB_VERSION, (db) => {
        if (!db.objectStoreNames.contains('blobs')) db.createObjectStore('blobs', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
    });

    return {
        backend: 'indexeddb',
        persistent: true,
        close: conn.close,
        async get(key) {
            let row = null;
            let blob = null;
            await conn.transact(['meta', 'blobs'], 'readonly', (tx) => {
                const mReq = tx.objectStore('meta').get(key);
                mReq.onsuccess = () => {
                    row = mReq.result || null;
                    if (!row) return;
                    const bReq = tx.objectStore('blobs').get(key);
                    bReq.onsuccess = () => { blob = bReq.result?.blob || null; };
                };
                return () => (row && blob ? { ...row, blob } : null);
            });
            return row && blob ? { ...row, blob } : null;
        },
        async put(row) {
            const { blob, ...meta } = row || {};
            if (!meta.key || !blob) return false;
            await conn.transact(['meta', 'blobs'], 'readwrite', (tx) => {
                tx.objectStore('meta').put(meta);
                tx.objectStore('blobs').put({ key: meta.key, blob });
                return () => true;
            });
            return true;
        },
        async touch(key, usedAt) {
            await conn.transact('meta', 'readwrite', (tx) => {
                const store = tx.objectStore('meta');
                const req = store.get(key);
                req.onsuccess = () => {
                    if (req.result) store.put({ ...req.result, usedAt });
                };
                return () => true;
            });
        },
        async allMeta() {
            const rows = await conn.transact('meta', 'readonly', (tx) => tx.objectStore('meta').getAll());
            return (Array.isArray(rows) ? rows : []).map((v) => ({
                key: v.key,
                bytes: Math.max(0, Number(v.bytes) || 0),
                usedAt: Number(v.usedAt) || 0,
                model: v.model || '',
            }));
        },
        async deleteMany(keys) {
            if (!keys || !keys.length) return;
            await conn.transact(['meta', 'blobs'], 'readwrite', (tx) => {
                const metaStore = tx.objectStore('meta');
                const blobStore = tx.objectStore('blobs');
                for (const key of keys) {
                    metaStore.delete(key);
                    blobStore.delete(key);
                }
                return () => true;
            });
        },
        async clear() {
            await conn.transact(['meta', 'blobs'], 'readwrite', (tx) => {
                tx.objectStore('meta').clear();
                tx.objectStore('blobs').clear();
                return () => true;
            });
        },
    };
}
