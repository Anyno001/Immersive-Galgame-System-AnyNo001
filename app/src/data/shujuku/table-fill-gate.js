// 数据库自动/手动填表协调门控（按宿主 AutoCardUpdaterAPI 实例共享状态）。
// 避免 IGS 在数据库插件首轮自动填表前夕或填表进行中并发调用 importTemplateFromData，
// 防止与数据库 pristine 模板重分配 / SQLite 运行时重载撞窗导致首轮自动填表被跳过或中断。

// 正文生成结束后的短暂让路窗口（毫秒）：给数据库插件 MESSAGE_RECEIVED -> setTimeout(0)
// 自动填表派发先入队并广播 fillStart / 置位 isTableFillInProgress 的机会。
export const FILL_HANDOFF_GRACE_MS = 250;
// 等待数据库填表完成的安全上限（毫秒），防止宿主异常未广播更新事件时永久阻塞。
export const FILL_WAIT_TIMEOUT_MS = 120000;
// 宿主提供 isTableFillInProgress() 时的状态轮询间隔（毫秒），用于填表失败/中止未发更新回调时快速恢复。
export const FILL_POLL_INTERVAL_MS = 200;

const states = new WeakMap();

const leaseActive = (shouldStart) => {
    try { return !shouldStart || shouldStart() === true; } catch { return false; }
};

export function supportsHostFillCoordination(api) {
    return Boolean(
        api
        && typeof api === 'object'
        && (typeof api.registerTableFillStartCallback === 'function' || typeof api.isTableFillInProgress === 'function'),
    );
}

function queryHostFillInProgress(api) {
    if (!api || typeof api.isTableFillInProgress !== 'function') return null;
    try { return api.isTableFillInProgress() === true; } catch { return null; }
}

function stateOf(api) {
    if (!api || typeof api !== 'object') return null;
    let state = states.get(api);
    if (!state) {
        state = {
            api,
            refs: 0,
            subscribedFill: false,
            subscribedUpdate: false,
            fillActive: false,
            sawProgressTrue: false,
            fillTimer: null,
            handoffUntil: 0,
            waiters: new Set(),
            onFillStart: null,
            onTableUpdated: null,
        };
        state.onFillStart = () => markStateFillStarted(state);
        state.onTableUpdated = (data) => markStateTableUpdated(state, data);
        states.set(api, state);
    }
    return state;
}

function wakeWaiters(state) {
    for (const wake of [...state.waiters]) {
        try { wake(); } catch { /* 单个等待方异常不影响其余等待方 */ }
    }
}

function clearFillTimer(state) {
    if (state.fillTimer) {
        clearTimeout(state.fillTimer);
        state.fillTimer = null;
    }
}

function markStateFillStarted(state) {
    if (!state) return;
    clearFillTimer(state);
    state.fillActive = true;
    state.handoffUntil = 0;
    state.sawProgressTrue = queryHostFillInProgress(state.api) === true;
    state.fillTimer = setTimeout(() => {
        state.fillTimer = null;
        state.fillActive = false;
        state.sawProgressTrue = false;
        wakeWaiters(state);
    }, FILL_WAIT_TIMEOUT_MS);
    state.fillTimer?.unref?.();
    wakeWaiters(state);
}

function markStateTableUpdated(state, data) {
    if (!state) return;
    // 宿主切聊天/重载广播空对象 {} 不算填表完成；交由 chatChanged / shouldStart 取消或等待后续有效快照。
    const emptyPayload = data != null && typeof data === 'object' && !Array.isArray(data) && Object.keys(data).length === 0;
    if (emptyPayload) {
        wakeWaiters(state);
        return;
    }
    const inProgress = queryHostFillInProgress(state.api);
    if (inProgress === true) {
        state.sawProgressTrue = true;
        return;
    }
    clearFillTimer(state);
    state.fillActive = false;
    state.sawProgressTrue = false;
    state.handoffUntil = 0;
    wakeWaiters(state);
}

function attachSubscriptions(state) {
    if (!state || !supportsHostFillCoordination(state.api)) return;
    if (!state.subscribedFill && typeof state.api.registerTableFillStartCallback === 'function') {
        try {
            state.api.registerTableFillStartCallback(state.onFillStart);
            state.subscribedFill = true;
        } catch { /* 订阅失败则退回轮询与让路窗口 */ }
    }
    if (!state.subscribedUpdate && typeof state.api.registerTableUpdateCallback === 'function') {
        try {
            state.api.registerTableUpdateCallback(state.onTableUpdated);
            state.subscribedUpdate = true;
        } catch { /* */ }
    }
}

function detachSubscriptions(state) {
    if (!state) return;
    clearFillTimer(state);
    if (state.subscribedFill && typeof state.api.unregisterTableFillStartCallback === 'function') {
        try { state.api.unregisterTableFillStartCallback(state.onFillStart); } catch { /* */ }
    }
    if (state.subscribedUpdate && typeof state.api.unregisterTableUpdateCallback === 'function') {
        try { state.api.unregisterTableUpdateCallback(state.onTableUpdated); } catch { /* */ }
    }
    state.subscribedFill = false;
    state.subscribedUpdate = false;
    state.fillActive = false;
    state.sawProgressTrue = false;
    state.handoffUntil = 0;
    wakeWaiters(state);
}

export function acquireHostFillGate(api) {
    const state = stateOf(api);
    if (!state || !supportsHostFillCoordination(api)) return () => {};
    let active = true;
    state.refs += 1;
    if (state.refs === 1) attachSubscriptions(state);
    return () => {
        if (!active) return;
        active = false;
        state.refs = Math.max(0, state.refs - 1);
        if (state.refs === 0) detachSubscriptions(state);
    };
}

export function markHostTableFillStarted(api) {
    const state = stateOf(api);
    if (!state || !supportsHostFillCoordination(api)) return;
    markStateFillStarted(state);
}

export function markHostTableUpdated(api, data) {
    const state = stateOf(api);
    if (!state || !supportsHostFillCoordination(api)) return;
    markStateTableUpdated(state, data);
}

// 真实正文生成结束时记录短暂让路窗口，让数据库自动填表先启动。
export function noteHostGenerationEnded(api, { now = Date.now, graceMs = FILL_HANDOFF_GRACE_MS } = {}) {
    const state = stateOf(api);
    if (!state || !supportsHostFillCoordination(api)) return false;
    const ms = Math.max(0, Number(graceMs) || 0);
    if (ms === 0) return false;
    state.handoffUntil = Math.max(state.handoffUntil, now() + ms);
    return true;
}

export function clearHostGenerationHandoff(api) {
    const state = stateOf(api);
    if (!state) return;
    clearFillTimer(state);
    state.handoffUntil = 0;
    state.fillActive = false;
    state.sawProgressTrue = false;
    wakeWaiters(state);
}

export function isHostTableFillBusy(api, { now = Date.now } = {}) {
    if (!supportsHostFillCoordination(api)) return false;
    const state = stateOf(api);
    const inProgress = queryHostFillInProgress(api);
    if (inProgress === true) {
        if (state) state.sawProgressTrue = true;
        return true;
    }
    if (inProgress === false && state?.sawProgressTrue) {
        // 宿主填表状态已从 true 回落到 false（含失败/中止未发更新通知的情况），立即结束等待。
        clearFillTimer(state);
        state.fillActive = false;
        state.sawProgressTrue = false;
    }
    if (state?.fillActive) return true;
    return Boolean(state && state.handoffUntil > now());
}

export async function waitForHostTableFillIdle(api, {
    shouldStart = () => true,
    signal = null,
    now = Date.now,
    timeoutMs = FILL_WAIT_TIMEOUT_MS,
    pollIntervalMs = FILL_POLL_INTERVAL_MS,
} = {}) {
    if (!leaseActive(shouldStart) || signal?.aborted) return { ok: false, reason: 'request-stale' };
    if (!isHostTableFillBusy(api, { now })) return { ok: true, waited: false };
    const state = stateOf(api);
    if (!state) return { ok: true, waited: false };
    const release = acquireHostFillGate(api);
    const deadline = now() + Math.max(0, Number(timeoutMs) || FILL_WAIT_TIMEOUT_MS);
    try {
        while (true) {
            if (!leaseActive(shouldStart) || signal?.aborted) return { ok: false, reason: 'request-stale' };
            if (!isHostTableFillBusy(api, { now })) return { ok: true, waited: true };
            const remaining = deadline - now();
            if (remaining <= 0) {
                clearFillTimer(state);
                state.fillActive = false;
                state.sawProgressTrue = false;
                state.handoffUntil = 0;
                return { ok: true, waited: true, timedOut: true };
            }
            const handoffOnly = !state.fillActive && queryHostFillInProgress(api) !== true && state.handoffUntil > now();
            const stepMs = handoffOnly
                ? Math.min(remaining, Math.max(1, state.handoffUntil - now()))
                : Math.min(remaining, Math.max(10, Number(pollIntervalMs) || FILL_POLL_INTERVAL_MS));
            await new Promise((resolve) => {
                let done = false;
                let timer = null;
                const finish = () => {
                    if (done) return;
                    done = true;
                    if (timer) clearTimeout(timer);
                    state.waiters.delete(finish);
                    signal?.removeEventListener?.('abort', finish);
                    resolve();
                };
                state.waiters.add(finish);
                signal?.addEventListener?.('abort', finish, { once: true });
                timer = setTimeout(finish, stepMs);
            });
        }
    } finally {
        release();
    }
}
