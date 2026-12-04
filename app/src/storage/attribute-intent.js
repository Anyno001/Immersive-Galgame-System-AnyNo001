import { writeCheckedStorage } from './checked-storage-write.js';
import { normalizeAttributeRecord } from '../combat/schema.js';

export const attributeIntentKey = chatId => `igs:attributes:pending:v1:${encodeURIComponent(chatId)}`;
export function validAttributeIntent(value, chatId) {
    return !!chatId && value?.version === 1 && value.chatId === chatId && ['legacy', 'v2'].includes(value.layout)
        && Array.isArray(value.records) && value.records.length > 0
        && value.records.every(row => normalizeAttributeRecord(row).ok)
        && new Set(value.records.map(row => row.id)).size === value.records.length
        && Array.isArray(value.base) && value.base.every(id => typeof id === 'string');
}

export function createAttributeIntent(storage, chatId) {
    const key = attributeIntentKey(chatId);
    // 损坏或不合规的旧版属性本地意图直接丢弃，不阻塞读写。
    function discard() {
        try {
            storage.removeItem(key);
            return { ok: true, intent: null, discarded: true };
        } catch {
            return { ok: false, reason: 'stats-attribute-intent-read-failed' };
        }
    }
    function read() {
        let raw;
        try { raw = storage.getItem(key); } catch { return { ok: false, reason: 'stats-attribute-intent-read-failed' }; }
        if (raw === null) return { ok: true, intent: null };
        let intent;
        try { intent = JSON.parse(raw); } catch { return discard(); }
        return validAttributeIntent(intent, chatId) ? { ok: true, intent } : discard();
    }
    function replace(expected, value) {
        const held = read();
        if (!held.ok) return held;
        if (JSON.stringify(held.intent) !== JSON.stringify(expected)) return { ok: false, reason: 'stats-attribute-save-pending' };
        if (value && !validAttributeIntent(value, chatId)) return { ok: false, reason: 'stats-attribute-intent-invalid' };
        return writeCheckedStorage(storage, key, value ? JSON.stringify(value) : null).ok ? { ok: true } : { ok: false, reason: 'stats-attribute-intent-write-failed' };
    }
    return { read, replace };
}
