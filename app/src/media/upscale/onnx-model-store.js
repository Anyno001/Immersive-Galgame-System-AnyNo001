import { createIdbConnection } from '../idb-connection.js';

export const UPSCALE_MODELS_DB = 'igs-upscale-models';
const DB_VERSION = 1;

// 已下载的官方 ONNX 模型与用户本地导入的自定义 .onnx 独立持久化，清理画面缓存时不删除模型。
export function createIdbOnnxModelStore(idb, dbName = UPSCALE_MODELS_DB) {
    const conn = createIdbConnection(idb, dbName, DB_VERSION, (db) => {
        if (!db.objectStoreNames.contains('models')) db.createObjectStore('models', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'id' });
    });

    return {
        backend: 'indexeddb',
        persistent: true,
        close: conn.close,
        async get(id) {
            let meta = null;
            let bytes = null;
            await conn.transact(['meta', 'models'], 'readonly', (tx) => {
                const mReq = tx.objectStore('meta').get(id);
                mReq.onsuccess = () => {
                    meta = mReq.result || null;
                    if (!meta) return;
                    const bReq = tx.objectStore('models').get(id);
                    bReq.onsuccess = () => { bytes = bReq.result?.bytes || null; };
                };
                return () => (meta && bytes ? { ...meta, bytes } : null);
            });
            return meta && bytes ? { ...meta, bytes } : null;
        },
        async put(id, bytes, meta = {}) {
            if (!id || !bytes) return false;
            const payload = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
            const recordMeta = {
                id,
                name: String(meta.name || id),
                bytes: payload.byteLength,
                source: String(meta.source || 'download'),
                savedAt: Number(meta.savedAt) || Date.now(),
            };
            await conn.transact(['meta', 'models'], 'readwrite', (tx) => {
                tx.objectStore('meta').put(recordMeta);
                tx.objectStore('models').put({ id, bytes: payload });
                return () => true;
            });
            return true;
        },
        async listMeta() {
            const rows = await conn.transact('meta', 'readonly', (tx) => tx.objectStore('meta').getAll());
            return Array.isArray(rows) ? rows : [];
        },
        async delete(id) {
            await conn.transact(['meta', 'models'], 'readwrite', (tx) => {
                tx.objectStore('meta').delete(id);
                tx.objectStore('models').delete(id);
                return () => true;
            });
        },
        async clear() {
            await conn.transact(['meta', 'models'], 'readwrite', (tx) => {
                tx.objectStore('meta').clear();
                tx.objectStore('models').clear();
                return () => true;
            });
        },
    };
}
