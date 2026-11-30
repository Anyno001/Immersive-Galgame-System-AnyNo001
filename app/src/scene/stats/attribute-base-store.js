import { normalizeAttributeRecord } from '../../combat/schema.js';
import { commitMetadataKey, metadataSlot } from '../../host/chat-metadata-slot.js';

// 不随楼层变化的属性底数（初始化、主角六维、NPC 六维）以 IGS 自己的聊天元数据为准；数据库表只是镜像。
export const ATTRIBUTE_BASE_KEY = 'igsAttributeBase';
export const BASE_ATTRIBUTE_TYPES = Object.freeze(['init', 'hero-base', 'npc-base']);
export const isBaseRecord = row => BASE_ATTRIBUTE_TYPES.includes(row?.type);

const fail = reason => ({ ok: false, reason });
const stale = () => fail('request-stale');

export function createAttributeBaseStore({ metadata, isCurrent }) {
    const slot = () => metadataSlot(metadata);

    function read() {
        if (!isCurrent()) return stale();
        const held = slot();
        if (!held) return fail('stats-attribute-base-unavailable');
        const blob = held.data[ATTRIBUTE_BASE_KEY];
        if (blob === undefined) return { ok: true, rows: [], migrated: false };
        if (!blob || typeof blob !== 'object' || !Array.isArray(blob.rows)) return { ok: true, rows: [], migrated: false };
        const rows = [], ids = new Set();
        for (const raw of blob.rows) {
            const parsed = normalizeAttributeRecord(raw);
            if (!parsed.ok || !isBaseRecord(parsed.value) || ids.has(parsed.value.id)) continue;
            ids.add(parsed.value.id);
            rows.push(parsed.value);
        }
        return { ok: true, rows, migrated: blob.migrated === true };
    }

    // 同步写入内存并等酒馆落盘；落盘失败回滚，调用方据此判断是否写成。
    async function put(records) {
        const held = slot();
        if (!held) return fail('stats-attribute-base-unavailable');
        const before = read();
        if (!before.ok) return before;
        const known = new Set(before.rows.map(row => row.id));
        const added = [...new Map(records.filter(row => !known.has(row.id)).map(row => [row.id, row])).values()];
        const next = { v: 1, migrated: true, rows: [...before.rows, ...added] };
        const saved = await commitMetadataKey(held, ATTRIBUTE_BASE_KEY, next, { isCurrent, failReason: 'stats-attribute-base-save-failed' });
        return saved.ok ? { ok: true, written: added.map(row => row.id) } : saved;
    }

    return { read, put, writable: () => Boolean(slot()) };
}

// 表里的浮动行照常读；底数行已迁入元数据后只认元数据，表中多出或被改过的底数行不参与。
export function mergeAttributeRows(tableRows, base) {
    const merged = new Map();
    for (const raw of tableRows) {
        if (!base.migrated || !isBaseRecord(raw)) merged.set(raw?.id, raw);
    }
    for (const row of base.rows) merged.set(row.id, row);
    return [...merged.values()];
}
