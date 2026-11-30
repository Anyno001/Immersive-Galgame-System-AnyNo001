// IGS 自己持有的聊天级数据写在 chat_metadata 的独立键里：写入内存后等酒馆落盘，有读回能力时以服务器内容为准，失败整键回滚。
export function metadataSlot(metadata) {
    let held = null;
    try { held = metadata?.() || null; } catch { held = null; }
    const data = held?.data;
    return data && typeof data === 'object' && !Array.isArray(data) && typeof held.save === 'function' ? held : null;
}

export async function commitMetadataKey(held, key, next, { isCurrent, failReason }) {
    const previous = held.data[key];
    const rollback = () => {
        if (held.data[key] !== next) return;
        if (previous === undefined) delete held.data[key];
        else held.data[key] = previous;
    };
    held.data[key] = next;
    try {
        const saved = await held.save();
        if (saved === false || saved?.ok === false) throw new Error('save-failed');
    } catch {
        rollback();
        return { ok: false, reason: failReason };
    }
    if (!isCurrent() || held.data[key] !== next) return { ok: false, reason: 'request-stale' };
    // 酒馆保存出错不一定报错；读不到服务器内容（null）按无法确认处理，不当失败。
    let stored = null;
    try { stored = typeof held.verify === 'function' ? await held.verify(key, next) : null; } catch { stored = null; }
    if (stored === false) {
        rollback();
        return { ok: false, reason: failReason };
    }
    if (!isCurrent() || held.data[key] !== next) return { ok: false, reason: 'request-stale' };
    return { ok: true };
}
