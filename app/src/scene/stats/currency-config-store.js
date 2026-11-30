import { commitMetadataKey, metadataSlot } from '../../host/chat-metadata-slot.js';
import { currencyRecordValue, normalizeCurrencyRecord } from './stat-currency.js';
import { normalizeCurrencyEdit } from './stat-currency-edit.js';

// 剧情货币配置（名称、四档价格、比例、初始金额与入账进度）和修改进度以 IGS 自己的聊天元数据为准；数值表里的 chat:currency 只是镜像。
export const CURRENCY_CONFIG_KEY = 'igsCurrency';

const isObject = value => value && typeof value === 'object' && !Array.isArray(value);

export function createCurrencyConfigStore({ metadata, chatId }) {
    const slot = () => metadataSlot(metadata);
    let tail = Promise.resolve();

    function read() {
        const held = slot();
        if (!held) return { ok: false, reason: 'stats-currency-meta-unavailable' };
        const blob = held.data[CURRENCY_CONFIG_KEY];
        if (!isObject(blob)) return { ok: true, held: false, currency: null, edit: null };
        return { ok: true, held: true, currency: normalizeCurrencyRecord(blob.currency) || null, edit: normalizeCurrencyEdit(blob.edit) || null };
    }

    // ifAbsent：只在元数据里还没有货币数据时写（旧聊天迁入用，不覆盖排在前面的新写入）。
    function put(patch, { ifAbsent = false } = {}) {
        const run = tail.then(async () => {
            const held = slot();
            if (!held) return { ok: false, reason: 'stats-currency-meta-unavailable' };
            const owner = chatId();
            const before = read();
            if (ifAbsent && before.held) return { ok: true, unchanged: true };
            const money = normalizeCurrencyRecord('currency' in patch ? patch.currency : before.currency);
            const edit = normalizeCurrencyEdit('edit' in patch ? patch.edit : before.edit);
            const next = { v: 1, currency: money ? currencyRecordValue(money) : null, edit: edit || null };
            if (before.held && JSON.stringify(held.data[CURRENCY_CONFIG_KEY]) === JSON.stringify(next)) return { ok: true, unchanged: true };
            return commitMetadataKey(held, CURRENCY_CONFIG_KEY, next, {
                isCurrent: () => Boolean(owner) && chatId() === owner, failReason: 'stats-currency-meta-save-failed',
            });
        });
        tail = run.catch(() => {});
        return run;
    }

    return { read, put, writable: () => Boolean(slot()), settled: () => tail };
}

// 表里读到的货币配置并入元数据：元数据已有本聊天的货币数据时以它为准，表里的残缺或被改动的货币编辑记录不再报错。
export function overlayCurrency(merged, held, chatId) {
    if (!merged || !held?.ok || !held.held) return merged;
    const edit = held.edit && (held.edit.chatId === chatId || !held.edit.done) ? held.edit : null;
    return { ...merged, currency: held.currency, currencyEdit: edit, currencyEditError: '' };
}
