import { foldPointsRecords, isPointsRecord } from '../../scene/points/points-log.js';

// 共享积分聊天元数据备份键（刻意避开 igs-chat-evidence.js 旧版证据键）；仅在 v2 模式下镜像已确认的 pt| 流水，
// 防止 ACU 切滑页、删楼或首楼覆写模板导致 IGS共享·积分 回退或归零；真实表损坏仍严格 fail-closed。
const POINTS_BACKUP_META_KEY = 'igsPointsBackup';

export function createPointsStore({ tables, kind = 'ledger', chat = () => [], chatId = () => '', chatMetadata = () => null }) {
    function layout() {
        return typeof tables.layout === 'function' ? tables.layout() : { ok: true, layout: kind === 'points' ? 'v2' : 'legacy' };
    }
    function metaSlot() {
        try {
            const held = chatMetadata?.();
            return held?.data && typeof held.data === 'object' && !Array.isArray(held.data) ? held : null;
        } catch { return null; }
    }
    function readBackup() {
        const id = chatId();
        if (!id) return null;
        const held = metaSlot();
        const blob = held?.data?.[POINTS_BACKUP_META_KEY];
        if (!blob || typeof blob !== 'object' || blob.v !== 1 || blob.chatId !== id || !Array.isArray(blob.rows) || !blob.rows.length) {
            return null;
        }
        if (!blob.rows.every(isPointsRecord)) return null;
        const checked = foldPointsRecords(blob.rows, chat(), id);
        return checked.ok ? blob.rows : null;
    }
    function writeBackup(rows, { persist = false } = {}) {
        const id = chatId();
        if (!id || !Array.isArray(rows) || !rows.length) return;
        const held = metaSlot();
        if (!held) return;
        const prev = held.data[POINTS_BACKUP_META_KEY];
        const prevIds = prev?.chatId === id && Array.isArray(prev.rows) ? prev.rows.map(r => r.id).join('|') : '';
        const nextIds = rows.map(r => r.id).join('|');
        if (prevIds === nextIds) return;
        held.data[POINTS_BACKUP_META_KEY] = { v: 1, chatId: id, rows: JSON.parse(JSON.stringify(rows)) };
        if (persist && typeof held.save === 'function') {
            try { Promise.resolve(held.save()).catch(() => {}); } catch { /* 备份落盘失败不影响已确认写库 */ }
        }
    }
    function read({ intent, fresh = false } = {}) {
        let result;
        try {
            if (fresh) tables.client?.invalidate?.();
            result = tables.read({ kinds: [kind], recoveryRecords: intent ? [{ kind, record: intent }] : [] });
        }
        catch { return { ok: false, reason: 'points-read-failed' }; }
        if (!result?.ok) return { ok: false, reason: result?.reason || 'points-read-failed' };
        const isV2 = result.layout === 'v2' || (kind === 'points' && result.layout !== 'legacy');
        const missing = Array.isArray(result.missing) ? result.missing : [];
        if (!Array.isArray(result[kind])) {
            if (isV2 && missing.includes(kind)) {
                const backupRows = readBackup();
                if (backupRows) {
                    const folded = foldPointsRecords(backupRows, chat(), chatId());
                    if (folded.ok) {
                        return { ...folded, rows: backupRows, layout: 'v2', missing, incomplete: false, fromBackup: true, backupMissing: backupRows };
                    }
                }
            }
            return { ok: false, reason: missing.includes(kind) ? 'points-table-missing' : (result.reason || 'points-read-failed'), missing };
        }
        const broken = (result.diagnostics || []).filter(d => d.kind === kind && (isV2 || String(d.key || '').startsWith('pt|')));
        const incomplete = broken.length && intent && broken.every(d => d.code === 'combat-row-segment-incomplete' && d.key === intent.id)
            && tables.matchesIncomplete?.(kind, intent) === true;
        if (broken.length && !incomplete) return { ok: false, reason: 'points-log-incomplete' };
        const folded = foldPointsRecords(result[kind], chat(), chatId());
        if (!folded.ok) return folded;
        if (isV2 && !broken.length) {
            const backupRows = readBackup();
            if (backupRows) {
                const have = new Set(result[kind].map(r => r.id));
                const missingRows = backupRows.filter(r => !have.has(r.id));
                if (missingRows.length) {
                    const mergedRows = [...result[kind], ...missingRows];
                    const mergedFolded = foldPointsRecords(mergedRows, chat(), chatId());
                    if (mergedFolded.ok) {
                        return { ...mergedFolded, rows: mergedRows, layout: 'v2', missing, incomplete: false, backupMissing: missingRows };
                    }
                }
            }
            if (result[kind].length > (backupRows?.length || 0)) {
                writeBackup(result[kind], { persist: false });
            }
        }
        return { ...folded, rows: result[kind], layout: result.layout || (isV2 ? 'v2' : 'legacy'), missing, incomplete: Boolean(incomplete) };
    }
    async function healBackupRows(state, { shouldStart = () => true } = {}) {
        if (!state?.ok || state.layout !== 'v2' || !state.backupMissing?.length) return state;
        let active = true;
        try {
            await tables.append(kind, state.backupMissing, {
                retainOnFailure: false, refresh: false, recoverSegments: true, shouldStart: () => active && shouldStart(),
            });
        } catch { /* 补写失败仍返回含备份的当前读数 */ }
        finally { active = false; }
        if (!shouldStart()) return { ok: false, reason: 'request-stale' };
        return read({ fresh: true });
    }
    async function load({ shouldStart = () => true } = {}) {
        if (!shouldStart()) return { ok: false, reason: 'request-stale' };
        let ready;
        try { ready = await tables.ensure({ shouldStart }); }
        catch { return { ok: false, reason: 'points-ensure-failed' }; }
        if (!shouldStart()) return { ok: false, reason: 'request-stale' };
        if (!ready?.ok) return ready;
        const current = read({ fresh: true });
        return healBackupRows(current, { shouldStart });
    }
    async function commit(record, { shouldStart = () => true } = {}) {
        if (!isPointsRecord(record)) return { ok: false, reason: 'points-log-invalid' };
        if (!shouldStart()) return { ok: false, reason: 'request-stale' };
        let ready;
        try { ready = await tables.ensure({ shouldStart, recoveryRecords: [{ kind, record }] }); }
        catch { return { ok: false, reason: 'points-ensure-failed' }; }
        if (!shouldStart()) return { ok: false, reason: 'request-stale' };
        if (!ready?.ok) return ready;
        // 调用方在同一把锁里刚读过新数据；写入队列自己会作废缓存重读判重，这里用缓存即可。
        let before = read({ intent: record });
        if (!before.ok) return before;
        if (before.layout === 'v2' && before.backupMissing?.length) {
            before = await healBackupRows(before, { shouldStart });
            if (!before.ok) return before;
        }
        const existing = before.rows.find(r => r.id === record.id);
        if (existing) {
            if (JSON.stringify(existing.payload) === JSON.stringify(record.payload)) {
                if (before.layout === 'v2') writeBackup(before.rows, { persist: true });
                return { ...before, present: true };
            }
            return { ok: false, reason: 'points-log-conflict' };
        }
        const trial = foldPointsRecords([...before.rows, record], chat(), chatId());
        if (!trial.ok) return trial;
        let result;
        let active = true;
        try { result = await tables.append(kind, [record], {
            retainOnFailure: false, refresh: false, recoverSegments: true, shouldStart: () => active && shouldStart(),
        }); }
        catch { result = { ok: false, reason: 'points-write-failed' }; }
        finally { active = false; }
        if (!shouldStart()) return { ok: false, reason: 'request-stale' };
        // 写入成功时队列已作废缓存并整表读回核对过，复用那份读数。
        const verified = read({ fresh: result?.ok !== true });
        if (verified.ok && verified.rows.some(r => r.id === record.id && JSON.stringify(r.payload) === JSON.stringify(record.payload))) {
            if (verified.layout === 'v2') writeBackup(verified.rows, { persist: true });
            return verified;
        }
        return { ok: false, reason: result?.reason || verified.reason || 'points-write-unverified' };
    }
    return { read, load, commit, layout };
}
