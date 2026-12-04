import { writeCheckedStorage } from './checked-storage-write.js';
import { isPointsRecord } from '../scene/points/points-log.js';
import { pointsHash } from '../scene/points/points-policy.js';

export function createPointsIntents(storage) {
    const keyFor = chatId => `igs:points:pending:v1:${encodeURIComponent(chatId)}`;
    // 损坏或不合规的本地积分意图无法据以补交，留着会永久卡死随身系统/积分/战斗读写：直接丢弃，按无待写意图处理。
    function discard(chatId) {
        try {
            storage.removeItem(keyFor(chatId));
            return { ok: true, record: null, discarded: true };
        } catch {
            return { ok: false, reason: 'points-intent-read-failed' };
        }
    }
    function read(chatId) {
        if (!chatId) return { ok: false, reason: 'points-no-chat' };
        let raw;
        try { raw = storage.getItem(keyFor(chatId)); } catch { return { ok: false, reason: 'points-intent-read-failed' }; }
        if (raw === null) return { ok: true, record: null };
        let record;
        try { record = JSON.parse(raw); } catch { return discard(chatId); }
        if (!isPointsRecord(record) || record.payload?.chatId !== chatId
            || record.id !== `pt|${pointsHash(record.payload)}`) return discard(chatId);
        return { ok: true, record };
    }
    function save(chatId, record) {
        const before = read(chatId);
        if (!before.ok) return before;
        if (record && before.record && JSON.stringify(record) !== JSON.stringify(before.record)) {
            return { ok: false, reason: 'points-intent-pending' };
        }
        const result = writeCheckedStorage(storage, keyFor(chatId), record ? JSON.stringify(record) : null);
        return result.ok ? { ok: true, record } : { ok: false, reason: 'points-intent-save-failed' };
    }
    return { read, save };
}
