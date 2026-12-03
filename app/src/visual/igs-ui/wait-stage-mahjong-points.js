import { scmjPointsHand } from './scmj/points-settlement.js';

const fail = reason => ({ ok: false, reason });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const ERROR_TEXT = Object.freeze({
    'points-insufficient': '共享积分不足，无法开桌（余额须大于 0）',
    'points-table-open': '已有一桌麻将未结清，请先回到那一桌结算',
    'points-settlement-pending': '有积分操作尚未确认，请稍后再试',
    'points-wallet-unavailable': '暂时读取不到共享积分',
    'points-table-save-failed': '牌局进度保存失败，请稍后重试',
    'points-table-unavailable': '当前无法连接积分结算，请稍后重试',
    'points-write-failed': '积分保存失败，请稍后重试',
    'points-mahjong-save-conflict': '牌局积分记录发生冲突，请稍后重试',
    'points-mahjong-evidence-invalid': '本局结算数据异常，请稍后重试',
    'points-mahjong-invalid': '麻将积分数据无效，请稍后重试',
    'points-hand-unfinished': '本桌尚未打完一局，无需结算积分',
    'points-round-stale': '当前牌局已失效，无法确认积分',
    'points-round-conflict': '积分记录发生冲突，请稍后重试',
    'points-round-missing': '未找到本桌积分记录，请稍后重试',
    'points-floor-missing': '当前楼层已失效，无法结算积分',
    'points-floor-unsupported': '当前环境暂不支持写入积分记录',
    'points-rules-unavailable': '当前麻将规则暂不支持积分结算',
    'points-game-invalid': '麻将积分配置无效',
    'points-intent-pending': '上一笔积分尚未记完，请稍后重试',
    'points-table-missing': '未找到共享积分表，请先确认数据库已就绪',
    'points-log-conflict': '积分记录冲突，请稍后重试',
    'points-log-invalid': '积分记录格式异常',
    'request-stale': '当前请求已过期，请稍后重试',
});
// 引擎在写开桌记录之前就拒绝的原因：账上没有这桌，离桌不留结算义务。
const REFUSED_BEFORE_START = new Set(['points-insufficient', 'points-table-open', 'points-settlement-pending', 'points-rules-unavailable', 'points-game-invalid']);

export const mahjongPointsErrorText = reason => ERROR_TEXT[reason] || '积分暂未确认，请稍后重试';

export function createMahjongPointsSession({ factory, saved, evidence, terminal, persist, adapt = scmjPointsHand, changed = () => {} }) {
    const enabled = Boolean(saved?.points || saved?.version === 2 || (!saved && factory));
    const state = { enabled, identity: saved?.points || null, exitRequested: Boolean(saved?.pointsExit),
        busy: false, result: null, error: '', inactive: false };
    const confirmed = new Set();
    let round, flight, ready = false, started = false;
    const save = () => {
        try { return persist(); } catch { return fail('points-table-save-failed'); }
    };
    async function work(recovering) {
        if (!round) {
            if (typeof factory !== 'function') return fail('points-table-unavailable');
            const opened = await factory(state.identity || undefined);
            if (!opened?.identity || typeof opened.ready !== 'function') return opened?.ok === false ? opened : fail('points-table-unavailable');
            round = opened;
            state.identity = round.identity;
        }
        const savedBefore = save();
        if (!savedBefore?.ok) return savedBefore || fail('points-table-save-failed');
        let result = await (recovering ? round.retry() : round.ready());
        if (result?.ok) started = true;
        if (result?.ok && result.inactive) {
            state.inactive = true;
            state.result = result;
            ready = false;
            return result;
        }
        if (!result?.ok || result.skipped) return result || fail('points-write-failed');
        const hands = evidence().map(data => adapt(data));
        const invalid = hands.find(item => !item.ok);
        if (invalid) return invalid;
        for (const recorded of result.round?.hands || []) {
            const found = hands.find(item => item.hand.handId === recorded.handId)?.hand;
            if (!found || !same({ rules: found.rules, legs: found.legs, fan: found.fan, raw: found.raw },
                { rules: recorded.rules, legs: recorded.legs, fan: recorded.fan, raw: recorded.raw })) return fail('points-mahjong-save-conflict');
            confirmed.add(recorded.handId);
        }
        for (const { hand } of hands) {
            if (confirmed.has(hand.handId)) continue;
            if (result.settled) return fail('points-mahjong-save-conflict');
            result = await round.hand(hand);
            if (!result?.ok || result.skipped) return result || fail('points-write-failed');
            confirmed.add(hand.handId);
        }
        if ((state.exitRequested || terminal()) && !result.settled) {
            if (!hands.length) return fail('points-hand-unfinished');
            result = await round.settle();
            if (!result?.ok || result.skipped) return result || fail('points-write-failed');
        }
        state.result = result;
        ready = true;
        const savedAfter = save();
        return savedAfter?.ok ? result : savedAfter || fail('points-table-save-failed');
    }

    const run = recovering => {
        if (!enabled) return Promise.resolve({ ok: true, skipped: true });
        if (flight) return flight;
        state.busy = true;
        state.error = '';
        flight = Promise.resolve().then(() => work(recovering)).catch(() => fail('points-write-failed'))
            .then(result => {
                if (!result?.ok || (result.skipped && !result.inactive)) state.error = result?.reason || 'points-round-stale';
                return result;
            }).finally(() => { state.busy = false; flight = null; changed(); });
        return flight;
    };
    return {
        state,
        // 开桌在写记录前就被拒（如共享积分不足），账上没有这桌、也没有打完的局，可以直接离桌。
        unopened() { return enabled && !started && !state.busy && evidence().length === 0
            && REFUSED_BEFORE_START.has(state.error); },
        allowed() { return !enabled || (ready && !state.inactive && !state.busy && !state.error && !state.result?.settled
            && !state.exitRequested && evidence().length === confirmed.size); },
        checkpoint() {
            const result = state.inactive ? { ok: true, unchanged: true } : save();
            if (enabled && !result?.ok) {
                ready = false;
                state.error = result?.reason || 'points-table-save-failed';
            }
            return result;
        },
        sync: () => run(false),
        retry: () => run(true),
        async reconnect() {
            ready = false;
            if (flight) await flight;
            round = null;
            confirmed.clear();
            return run(true);
        },
        async exit() {
            if (!enabled) return { ok: true, skipped: true };
            if (flight) await flight;
            state.exitRequested = true;
            const written = save();
            if (!written?.ok) { state.error = written?.reason || 'points-table-save-failed'; changed(); return written; }
            return run(true);
        },
    };
}
