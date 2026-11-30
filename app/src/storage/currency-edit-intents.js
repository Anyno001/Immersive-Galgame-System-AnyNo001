import { writeCheckedStorage } from './checked-storage-write.js';
import { normalizeCurrencyEdit } from '../scene/stats/stat-currency-edit.js';

export function createCurrencyEditIntents(storage) {
    const keyFor = chatId => `igs:currency-edit:pending:v1:${encodeURIComponent(chatId)}`;
    // 损坏或不合规的本地意图无法据以补交，留着会永久挡住货币读写：直接丢弃，按没有意图处理。
    function discard(chatId) {
        try { storage.removeItem(keyFor(chatId)); return { ok: true, intent: null, discarded: true }; }
        catch { return { ok: false, reason: 'stats-currency-edit-intent-read-failed' }; }
    }
    function read(chatId) {
        if (!chatId) return { ok: false, reason: 'stats-no-chat' };
        let raw;
        try { raw = storage.getItem(keyFor(chatId)); } catch { return { ok: false, reason: 'stats-currency-edit-intent-read-failed' }; }
        if (raw === null) return { ok: true, intent: null };
        let intent = null;
        try { intent = normalizeCurrencyEdit(JSON.parse(raw)); } catch { intent = null; }
        return intent && intent.chatId === chatId && !intent.done ? { ok: true, intent } : discard(chatId);
    }
    function save(chatId, intent) {
        const before = read(chatId);
        if (!before.ok) return before;
        const next = intent === null ? null : normalizeCurrencyEdit(intent);
        if (intent !== null && (!next || next.chatId !== chatId || next.done))
            return { ok: false, reason: 'stats-currency-edit-intent-invalid' };
        if (next && before.intent && JSON.stringify(next) !== JSON.stringify(before.intent))
            return { ok: false, reason: 'stats-currency-edit-pending' };
        const result = writeCheckedStorage(storage, keyFor(chatId), next ? JSON.stringify(next) : null);
        return result.ok ? { ok: true, intent: next } : { ok: false, reason: 'stats-currency-edit-intent-save-failed' };
    }
    return { read, save };
}
