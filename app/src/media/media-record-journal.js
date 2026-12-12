import { withMediaLock } from './media-lock.js';
import { mediaStateStoreFor } from './media-state-store.js';
import { uploadMediaBackup, LARGE_BACKUP_BYTES } from './media-backup-upload.js';
import { mediaRequest, tavernHeaders } from './tavern-media-http.js';
import { IMAGE_FIELDS, isImageData, isImagePath, imagePaths } from './image-identity.js';
import { RECOVERY_ATTEMPTS, trackRecovery } from '../storage/automatic-recovery.js';

export const MEDIA_BACKUP_FILES = ['igs-cg-records.json', 'igs-asset-records.json', 'igs-photo-records.json', 'igs-map-records.json'];
const journals = new WeakMap();
// 连续生成时合并大备份，最多等待一分钟。手动同步仍立即执行。
const BATCH_QUIET_MS = 20000;
const BATCH_MAX_MS = 60000;
const lean = value => {
    if (!value) return null;
    if (IMAGE_FIELDS.some(field => isImageData(value[field]))) return null;
    const { key, ...record } = value;
    return record;
};
const versionOf = row => String(row?.version || '0000000000000:000000:legacy');
const newer = (a, b) => versionOf(a) > versionOf(b) || (versionOf(a) === versionOf(b) && a?.deleted && !b?.deleted);
const referenceSnapshot = value => {
    const fields = IMAGE_FIELDS.filter(field => isImagePath(value?.[field]));
    return fields.length ? Object.fromEntries(fields.map(field => [field, value[field]])) : null;
};
const sameValue = (a, b) => {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every(key => Object.hasOwn(b, key) && sameValue(a[key], b[key]));
};
const sameRecord = (a, b) => Boolean(a && b) && versionOf(a) === versionOf(b) && Boolean(a.deleted) === Boolean(b.deleted)
    && sameValue(a.value, b.value) && sameValue(a.previousValue || null, b.previousValue || null);
// 仅序列化远端同步必需字段，不把本机 IndexedDB WAL 内部标记（id/kind/dirty/prepared/localOnly）写进备份文件。
const wireRow = row => ({
    version: versionOf(row),
    deleted: Boolean(row?.deleted),
    value: row?.deleted ? null : (row?.value ?? null),
    ...(row?.previousValue ? { previousValue: row.previousValue } : {}),
});
function serializeBackup(legacyField, records) {
    const backup = { version: 2, savedAt: Date.now(), records };
    if (legacyField !== 'records') {
        backup[legacyField] = Object.fromEntries(
            Object.entries(records).filter(([, row]) => !row.deleted && row.value).map(([key, row]) => [key, row.value]),
        );
    }
    return JSON.stringify(backup);
}

export function parseMediaBackup(file, legacyField) {
    if (!file || typeof file !== 'object') throw new Error('media-backup-invalid');
    if (file.version >= 2 && file.records && typeof file.records === 'object') return file.records;
    if (!file[legacyField] || typeof file[legacyField] !== 'object') throw new Error('media-backup-invalid');
    return Object.fromEntries(Object.entries(file[legacyField]).map(([key, value]) => [key, { value, version: '0000000000000:000000:legacy', deleted: false }]));
}

export function createMediaRecordJournal(globalObject, { fileName, legacyField = 'records', list, get = async key => new Map(await list()).get(key), put, remove, beforeFlush = async () => {}, onApply = async () => {} }) {
    const state = mediaStateStoreFor(globalObject);
    const prefix = `${fileName}:`;
    let queue = Promise.resolve(), restoring = null, flushing = null, restored = false, timer = null, lastError = '', stopped = false;
    let logicalTime = 0;
    let retryDelay = 2000;
    let retryAttempts = 0;
    let largeBackup = false, batchDeadline = 0;
    const recoveryNotice = trackRecovery(globalObject);
    let migrationFailures = [];
    let remoteExists = null;
    const pending = new Set();
    const track = job => { pending.add(job); job.finally(() => pending.delete(job)).catch(() => {}); return job; };
    const device = Math.random().toString(36).slice(2, 10);
    const serial = callback => {
        const job = queue.then(() => withMediaLock(globalObject, 'commit', callback));
        queue = job.catch(error => { lastError = error.message || String(error); });
        return job;
    };
    const stamp = () => { logicalTime = Math.max(Date.now(), logicalTime + 1); return `${String(logicalTime).padStart(13, '0')}:000000:${device}`; };
    const localRows = async () => Object.fromEntries((await state.all()).filter(row => row.id.startsWith(prefix) && row.kind === 'record').map(row => [row.id.slice(prefix.length), row]));
    async function readRemote() {
        if (!tavernHeaders(globalObject)) return null;
        // 同步器已有持久化队列和调度；单次失败交还队列，不能在锁内永久等待网络。
        const response = await mediaRequest(globalObject, `/user/files/${fileName}?t=${Date.now()}`, { cache: 'no-store', recover: false }, 8000);
        if (response.status === 404) { remoteExists = false; return {}; }
        if (!response.ok) throw new Error('media-backup-read-failed');
        remoteExists = true;
        const records = parseMediaBackup(await response.json(), legacyField);
        // 部分宿主对 JSON 开启响应压缩或不发送长度，记录数作为补充判断。
        largeBackup = Number(response.headers?.get?.('content-length')) >= LARGE_BACKUP_BYTES || Object.keys(records).length >= 128;
        return records;
    }
    async function apply(records) {
        // 一次读出本机日志再逐条比对：逐条 state.get 在记录多的手机上会把每次同步拖到数分钟。
        const known = await localRows();
        for (const [key, incoming] of Object.entries(records)) {
            if (stopped) throw new Error('media-stopped');
            if (!incoming || (!incoming.deleted && !incoming.value)) continue;
            const current = known[key] || null;
            logicalTime = Math.max(logicalTime, Number(versionOf(incoming).slice(0, 13)) || 0);
            if (current && !newer(incoming, current)) continue;
            const previous = await get(key) || current?.value || incoming.previousValue;
            await onApply(key, previous, incoming.deleted ? null : incoming.value, incoming.previousValue);
            if (incoming.deleted) await remove(key);
            else await put(key, incoming.value);
            await state.put({ ...incoming, id: prefix + key, kind: 'record', dirty: false });
        }
    }
    function schedule(delay = retryDelay) {
        if (stopped || timer) return;
        if (retryAttempts >= RECOVERY_ATTEMPTS) {
            const syncErr = lastError && !/^[a-z0-9_.:-]+$/i.test(String(lastError).trim()) ? lastError : '备份服务暂不可用';
            recoveryNotice.update({ phase: 'failed', message: `媒体备份已自动重试 ${retryAttempts} 次仍未完成：${syncErr}。待同步数据已保留在本机。`,
                page: 'data', actionLabel: '打开备份与缓存' });
            return;
        }
        timer = (globalObject.setTimeout || setTimeout)(() => {
            timer = null;
            const retry = () => { retryDelay = Math.min(60000, retryDelay * 2); schedule(); };
            void track(flush({ automatic: true, onlyPending: true })).then(result => {
                if (!result.ok && result.reason !== 'media-backup-pending') retry();
            }).catch(retry);
        }, delay);
        timer?.unref?.();
    }
    function resetRetry() {
        retryAttempts = 0; retryDelay = 2000;
        recoveryNotice.end();
        (globalObject.clearTimeout || clearTimeout)(timer); timer = null;
    }
    async function restore() {
        if (stopped) throw new Error('media-stopped');
        if (restored) return;
        if (restoring) return restoring;
        // 远端整份读取放在提交锁外，启动时首张图不用等下载；版本比对在锁内做，读得早不会覆盖新数据。
        restoring = readRemote().then(remote => ({ remote }), error => ({ error })).then(fetched => serial(async () => {
            const current = await localRows();
            const initial = new Map(await list());
            for (const [key, row] of Object.entries(current)) {
                if (row.prepared || row.deleted || !initial.has(key)) {
                    await onApply(key, initial.get(key), row.deleted ? null : row.value, row.previousValue);
                    if (row.deleted) await remove(key); else if (row.value) await put(key, row.value);
                    await state.put({ ...row, prepared: false, dirty: true });
                }
            }
            if (fetched.error) throw fetched.error;
            const { remote } = fetched;
            if (remote) await apply(Object.fromEntries(Object.entries(remote).filter(([key, row]) => row.deleted || current[key] || !initial.has(key))));
            const existing = await list();
            const known = await localRows();
            for (const [key, record] of existing) {
                if (known[key]) continue;
                const value = lean(record);
                await state.put({ id: prefix + key, kind: 'record', value, localOnly: !value, version: stamp(), dirty: true, deleted: false });
            }
            restored = true;
            if (Object.values(await localRows()).some(row => row.dirty)) schedule();
        })).catch(error => { lastError = error.message || String(error); schedule(); throw error; })
            .finally(() => { restoring = null; });
        return restoring;
    }
    async function write(key, value, action) {
        if (stopped) throw new Error('media-stopped');
        // 网络恢复失败仍可写本机；本机日志比随后读回的旧备份新。
        await restore().catch(() => {});
        return serial(async () => {
            if (stopped) throw new Error('media-stopped');
            const previous = await state.get(prefix + key);
            const resolved = typeof value === 'function' ? await value() : value;
            const record = lean(resolved);
            const existing = await get(key);
            const comparable = existing && resolved?.recordKey ? { ...existing, recordKey: resolved.recordKey } : existing;
            if (previous && !previous.prepared && Boolean(previous.deleted) === !resolved
                && (previous.localOnly || sameValue(previous.value, record || resolved)) && sameValue(lean(comparable) || comparable, record || resolved)) {
                const result = await action(resolved);
                if (result?.ok === false) throw Object.assign(new Error(result.reason || 'media-write-failed'), { result });
                return result;
            }
            const previousValue = referenceSnapshot(existing) || referenceSnapshot(previous?.value) || previous?.previousValue || null;
            const row = { id: prefix + key, kind: 'record', value: record || resolved, previousValue, deleted: !resolved, localOnly: Boolean(resolved && !record), version: stamp(), prepared: true, dirty: true };
            await state.put(row);
            let result;
            try {
                result = await action(resolved);
                if (result && result.ok === false) throw Object.assign(new Error(result.reason || 'media-write-failed'), { result });
            } catch (error) {
                if (previous) await state.put({ ...previous, version: stamp(), prepared: false, dirty: true });
                else await state.remove(row.id);
                throw error;
            }
            // prepared 已持久化且业务事务已提交；最后的日志标记失败可在下次恢复重放。
            try { await state.put({ ...row, value: lean(result?.record || result?.photo || resolved), prepared: false }); }
            catch (error) { lastError = error.message || String(error); }
            resetRetry();
            if (largeBackup) {
                const now = Date.now();
                batchDeadline ||= now + BATCH_MAX_MS;
                schedule(Math.min(BATCH_QUIET_MS, Math.max(0, batchDeadline - now)));
            } else schedule();
            return result;
        });
    }
    // 重复同步共用在途的一轮，不并发上传同一份备份。
    function flush(options = {}) {
        if (!flushing) flushing = flushOnce(options).finally(() => { flushing = null; });
        return flushing;
    }
    async function flushOnce({ automatic = false, onlyPending = false } = {}) {
        if (stopped) throw new Error('media-stopped');
        // 自动回收也会请求同步，不能让它抢先打断合并窗口。
        if (automatic && timer && batchDeadline > Date.now()) return { ok: false, reason: 'media-backup-pending' };
        batchDeadline = 0;
        if (automatic) {
            if (retryAttempts >= RECOVERY_ATTEMPTS) return { ok: false, reason: 'media-backup-retry-exhausted', recoveryStopped: true };
            retryAttempts += 1;
        }
        await restore();
        if (onlyPending && !Object.values(await localRows()).some(row => row.dirty || row.localOnly)) { resetRetry(); return { ok: true, skipped: true }; }
        migrationFailures = await beforeFlush() || [];
        // 整份备份的下载、上传、校验都在提交锁外：记录多时一轮要几十秒，不能堵住其他图片保存。
        // 同一文件的同步之间用独立锁互斥；上传期间新写入的行版本更新，保持脏标记，下一轮再传。
        const result = await withMediaLock(globalObject, `flush:${fileName}`, async () => {
            if (stopped) throw new Error('media-stopped');
            const headers = tavernHeaders(globalObject);
            if (!headers) return { ok: false, reason: 'media-offline' };
            let remote = await readRemote();
            if (!remote) return { ok: false, reason: 'media-offline' };
            let { records, dirtyVersions, changed } = await serial(async () => {
                if (stopped) throw new Error('media-stopped');
                await apply(remote);
                const local = await localRows();
                const merged = {};
                for (const [key, row] of Object.entries(remote)) merged[key] = wireRow(row);
                const dirtyVersions = new Map();
                let changed = false;
                for (const [key, row] of Object.entries(local)) {
                    if (row.localOnly) continue;
                    if (!sameRecord(row, remote[key])) changed = true;
                    if (row.dirty && row.id?.startsWith(prefix)) dirtyVersions.set(key, row.version);
                    merged[key] = wireRow(row);
                }
                return { records: merged, dirtyVersions, changed };
            });
            remote = null;
            let verified = null;
            if (changed) {
                if (stopped) throw new Error('media-stopped');
                const response = await uploadMediaBackup(globalObject, headers, fileName, serializeBackup(legacyField, records), () => stopped);
                if (!response?.ok) throw new Error('media-backup-upload-failed');
                verified = await readRemote();
                if (!verified || Object.entries(records).some(([key, row]) => !verified[key] || newer(row, verified[key]))) throw new Error('media-backup-concurrent-write');
            }
            records = null;
            return serial(async () => {
                if (stopped) throw new Error('media-stopped');
                if (verified) await apply(verified);
                verified = null;
                // 只有脏行需要清标记；全量逐条 update 与记录总数成正比。版本已变的行是上传期间的新写入，不清。
                for (const [key, version] of dirtyVersions) await state.update(prefix + key, current => current?.version === version ? { ...current, dirty: false } : current);
                // 清标记后重读：上传期间新写入或删除的行仍是脏的，这一轮不能报全部完成。
                const local = Object.values(await localRows());
                const pixelsPending = local.some(row => row.localOnly);
                const recordsPending = local.some(row => row.dirty);
                lastError = migrationFailures[0]?.error || '';
                return { ok: !pixelsPending && !recordsPending, skipped: !changed,
                    reason: pixelsPending ? 'media-pixels-pending-upload' : recordsPending ? 'media-backup-pending' : '' };
            });
        });
        if (result.ok) resetRetry();
        else if (result.reason === 'media-backup-pending') {
            // 本轮已核验，上传期间又有新版本；继续同步，不把新写入算作网络失败。
            retryAttempts = 0;
            retryDelay = 2000;
            schedule();
        } else { lastError = result.reason || 'media-backup-failed'; if (!automatic) schedule(); }
        // 核验成功的同时可能有新提交，不能取消它安排的下一轮同步。
        if (result.ok && !stopped && Object.values(await localRows()).some(row => row.dirty || row.localOnly)) schedule();
        return result;
    }
    const journal = { restore: () => track(restore()), write: (...args) => track(write(...args)), flush: options => {
        if (!options?.automatic) resetRetry();
        return track(flush(options).catch(error => { lastError = error.message || String(error); if (!options?.automatic) schedule(); throw error; }));
    }, remoteExists: () => remoteExists, async deleted(key) { return Boolean((await state.get(prefix + key))?.deleted); },
        async diagnostics() { const rows = await localRows(); return { fileName, records: Object.values(rows).filter(row => !row.deleted).length, tombstones: Object.values(rows).filter(row => row.deleted).length, dirty: Object.values(rows).filter(row => row.dirty).length, pendingPixelUploads: Object.values(rows).filter(row => row.localOnly).length, migrationFailures, lastError, retryAttempts, retryPaused: retryAttempts >= RECOVERY_ATTEMPTS }; },
        stop() { stopped = true; globalObject.removeEventListener?.('online', reconnected); recoveryNotice.end(); (globalObject.clearTimeout || clearTimeout)(timer); timer = null; return Promise.allSettled([...pending, queue]); },
    };
    const reconnected = () => { if (!stopped) { resetRetry(); schedule(); } };
    globalObject.addEventListener?.('online', reconnected);
    let group = journals.get(globalObject);
    if (!group) { group = new Set(); journals.set(globalObject, group); }
    group.add(journal);
    return journal;
}

export async function flushMediaJournals(globalObject, options) {
    const group = [...(journals.get(globalObject) || [])];
    const results = await Promise.allSettled(group.map(journal => journal.flush(options)));
    return { ok: results.every(result => result.status === 'fulfilled' && result.value?.ok), results };
}

export function stopMediaJournals(globalObject) {
    const stopped = [...(journals.get(globalObject) || [])].map(journal => journal.stop());
    journals.delete(globalObject);
    return Promise.all(stopped);
}

export async function mediaJournalDiagnostics(globalObject) {
    return Promise.all([...(journals.get(globalObject) || [])].map(journal => journal.diagnostics()));
}

export async function mediaJournalReferences(globalObject) {
    const rows = await mediaStateStoreFor(globalObject).all();
    const paths = new Set();
    for (const row of rows) if (row.kind === 'record' && !row.deleted) for (const path of imagePaths(row.value)) paths.add(path);
    return paths;
}
