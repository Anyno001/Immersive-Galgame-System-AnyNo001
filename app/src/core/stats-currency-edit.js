import { currencyEditRecord, currencyRevision, normalizeCurrencyEdit, normalizeCurrencyEditInput } from '../scene/stats/stat-currency-edit.js';
import { mergeStatLog } from '../scene/stats/stat-log.js';
import { currencyNameKey, normalizeCurrencyRecord } from '../scene/stats/stat-currency.js';

const fail = reason => ({ ok: false, stage: 'edit', reason });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const original = intent => intent && { ...intent, done: false };

// meta：聊天元数据里的货币配置（currency-config-store）；可写时配置与修改进度以它为准，数值表只做镜像。
export function createCurrencyEditor({ tables, inventory, intents, chatId, chat, adopt, meta = null, merge = mergeStatLog }) {
    const owned = () => Boolean(meta?.writable());
    function read(alive, intent = null) {
        if (!alive()) return fail('request-stale');
        const db = tables();
        if (!db.ok) return fail(db.reason);
        db.invalidate?.();
        const recoveryRecords = intent ? ['intent', 'config', 'done'].map(step => ({ kind: 'stats', record: currencyEditRecord(intent, step) })) : [];
        const rows = db.read({ kinds: ['stats'], recoveryRecords });
        if (!alive()) return fail('request-stale');
        if (!rows?.ok || !Array.isArray(rows.stats)) return fail(rows?.reason || 'stats-log-read-failed');
        const merged = merge(rows.stats, { chatId: chatId(), chat: chat() });
        if (merged.currencyEditError) return fail(merged.currencyEditError);
        if (merged.currencyEdit && merged.currencyEdit.chatId !== chatId()) return fail('stats-currency-edit-conflict');
        if (!owned()) {
            const pending = intent || (merged.currencyEdit && !merged.currencyEdit.done ? original(merged.currencyEdit) : null);
            const expected = pending ? ['intent', 'config', 'done'].map(step => currencyEditRecord(pending, step)) : [];
            const broken = (rows.diagnostics || []).filter(d => d.kind === 'stats' && String(d.key || '').startsWith('sc|ce-'));
            for (const issue of broken) {
                const record = expected.find(item => item.id === issue.key);
                if (issue.code !== 'combat-row-segment-incomplete' || !record || db.matchesIncomplete?.(record) !== true)
                    return fail('stats-currency-edit-log-conflict');
            }
        }
        adopt(merged);
        return { ok: true, db, rows: rows.stats, merged };
    }

    function baseOf(state) {
        if (owned()) return JSON.stringify([chatId(), 'meta', currencyRevision(state.merged.currency)]);
        const row = state.rows.filter(item => item.payload?.key === 'chat:currency').at(-1);
        return JSON.stringify([chatId(), row?.id || '', currencyRevision(state.merged.currency)]);
    }

    // 元数据可写时：先写元数据并以它为准，再尽力补一条镜像记录；镜像失败不影响结果。
    async function appendOwned(intent, step, alive) {
        let state = read(alive, intent);
        if (!state.ok) return state;
        const patch = step === 'config' ? { currency: intent.after } : { edit: { ...intent, done: step === 'done' } };
        const saved = await meta.put(patch);
        if (!alive()) return fail('request-stale');
        if (!saved.ok) return fail(saved.reason === 'request-stale' ? saved.reason : 'stats-currency-save-unverified');
        const record = currencyEditRecord(intent, step);
        if (!state.rows.some(item => item.id === record.id)) {
            try { await state.db.append([record], { shouldStart: alive, retainOnFailure: false, refresh: false, recoverSegments: true }); }
            catch { /* 镜像下次差分再补 */ }
        }
        return read(alive, intent);
    }

    async function append(intent, step, alive) {
        if (owned()) return appendOwned(intent, step, alive);
        let state = read(alive, intent);
        if (!state.ok) return state;
        const record = currencyEditRecord(intent, step);
        const existing = state.rows.find(item => item.id === record.id);
        if (existing && !same(existing, record)) return fail('stats-currency-edit-log-conflict');
        if (!existing) {
            try { await state.db.append([record], { shouldStart: alive, retainOnFailure: false, refresh: false, recoverSegments: true }); }
            catch { /* 写入结果以权威读回为准 */ }
            state = read(alive, intent);
            if (!state.ok) return state;
            if (!state.rows.some(item => same(item, record))) return fail('stats-currency-save-unverified');
        }
        return state;
    }

    async function recover(alive) {
        const saved = intents ? intents.read(chatId()) : { ok: true, intent: null };
        if (!saved.ok) return fail(saved.reason);
        let state = read(alive, saved.intent);
        if (!state.ok) return state;
        const stored = state.merged.currencyEdit;
        const matching = stored?.id === saved.intent?.id;
        if (saved.intent && stored && (matching ? !same(saved.intent, original(stored)) : !stored.done)) return fail('stats-currency-edit-conflict');
        const intent = saved.intent || (stored && !stored.done ? original(stored) : null);
        if (!intent) return { ok: true, skipped: true };
        if (intent.chatId !== chatId()) return fail('stats-currency-edit-conflict');
        if (matching && stored.done) {
            if (currencyRevision(state.merged.currency) !== currencyRevision(intent.after)) return fail('stats-currency-edit-conflict');
            return clear(intent, alive);
        }
        const current = currencyRevision(state.merged.currency);
        if (![currencyRevision(intent.before), currencyRevision(intent.after)].includes(current)) return fail('stats-currency-edit-conflict');
        if (!stored || stored.id !== intent.id) {
            if (current !== currencyRevision(intent.before)) return fail('stats-currency-edit-conflict');
            state = await append(intent, 'intent', alive);
            if (!state.ok) return state;
        }
        const inv = inventory();
        if (typeof inv?.rename !== 'function') return fail('stats-currency-edit-unsupported');
        const renamed = await inv.rename(intent.guard, { shouldStart: alive });
        if (!alive()) return fail('request-stale');
        if (!renamed?.ok) return fail(renamed?.reason || 'inventory-write-unverified');
        state = read(alive, intent);
        if (!state.ok) return state;
        if (currencyRevision(state.merged.currency) === currencyRevision(intent.before)) {
            state = await append(intent, 'config', alive);
            if (!state.ok) return state;
        }
        if (currencyRevision(state.merged.currency) !== currencyRevision(intent.after)) return fail('stats-currency-edit-conflict');
        state = await append(intent, 'done', alive);
        if (!state.ok) return state;
        if (!same(state.merged.currencyEdit, { ...intent, done: true })) return fail('stats-currency-save-unverified');
        return clear(intent, alive);
    }

    function clear(intent, alive) {
        if (!alive()) return fail('request-stale');
        const cleared = intents ? intents.save(intent.chatId, null) : { ok: true };
        return cleared.ok ? { ok: true } : fail(cleared.reason);
    }

    async function start(raw, alive) {
        const input = normalizeCurrencyEditInput(raw);
        if (!input) return fail('stats-currency-config-invalid');
        let state = read(alive);
        if (!state.ok) return state;
        if (baseOf(state) !== input.base) return fail('stats-currency-edit-stale');
        const before = state.merged.currency;
        if (!before) return fail('stats-currency-unset');
        const after = normalizeCurrencyRecord({ ...before, name: input.name, table: input.table, rate: input.rate });
        if (!after) return fail('stats-currency-config-invalid');
        if (currencyRevision(before) === currencyRevision(after)) return { ok: true, cancelled: true };
        if (!intents && !owned()) return fail('stats-currency-edit-unsupported');
        const inv = inventory();
        if (typeof inv?.prepareRename !== 'function') return fail('stats-currency-edit-unsupported');
        const snapshot = inv.read();
        if (!snapshot.ok) return fail(snapshot.reason);
        const item = snapshot.inventory.items.find(row => row.key === currencyNameKey(before.name));
        const balance = item && !item.lost ? item.quantity : 0;
        const prepared = await inv.prepareRename({ from: before.name, to: after.name, balance }, { shouldStart: alive });
        if (!alive()) return fail('request-stale');
        if (!prepared?.ok) return fail(prepared?.reason || 'inventory-rename-conflict');
        state = read(alive);
        if (!state.ok) return state;
        if (baseOf(state) !== input.base) return fail('stats-currency-edit-stale');
        const createdAt = Date.now();
        const id = `ce-${globalThis.crypto?.randomUUID?.() || `${createdAt.toString(36)}-${Math.random().toString(36).slice(2)}`}`;
        const intent = normalizeCurrencyEdit({ version: 1, id, chatId: chatId(), createdAt,
            before, after, balance, fromKey: currencyNameKey(before.name), toKey: currencyNameKey(after.name), guard: prepared.guard, done: false });
        if (!intent) return fail('stats-currency-edit-invalid');
        if (owned()) {
            // 修改进度直接记进元数据（可随聊天恢复），不再另写本地意图。
            state = await append(intent, 'intent', alive);
            if (!state.ok) return state;
            return recover(alive);
        }
        const saved = intents.save(intent.chatId, intent);
        if (!saved.ok) return fail(saved.reason);
        return recover(alive);
    }

    return { read, baseOf, recover, start };
}
