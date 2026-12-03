const STALE = new Set(['request-stale', 'points-round-stale', 'points-floor-missing']);
const SLOW_MS = 5000;
const STAGE_TEXT = {
    'points-lock-busy': '正在等待其他结算完成',
    'points-floor-saving': '正在等待聊天保存完成',
    'points-writing': '正在保存积分记录',
};
const ERROR_TEXT = Object.freeze({
    'points-write-failed': '积分保存失败，请稍后重试',
    'points-lock-busy': '其他结算正在进行中，请稍后重试',
    'points-floor-saving': '聊天正在保存，请稍后重试',
    'points-floor-unsupported': '当前环境暂不支持写入积分记录',
    'points-floor-missing': '当前楼层已失效，无法入账',
    'points-round-stale': '当前对局已失效，无法入账',
    'points-round-conflict': '积分记录发生冲突，请稍后重试',
    'points-round-missing': '未找到本局积分记录，请稍后重试',
    'points-result-invalid': '对局结果异常，无法入账',
    'points-wallet-unavailable': '暂时读取不到共享积分',
    'points-settlement-pending': '有积分操作尚未确认，请稍后重试',
    'points-intent-pending': '上一笔积分尚未记完，请稍后重试',
    'points-table-missing': '未找到共享积分表，请先确认数据库已就绪',
    'points-log-conflict': '积分记录冲突，请稍后重试',
    'points-log-invalid': '积分记录格式异常',
    'points-game-invalid': '小游戏积分配置无效',
    'request-stale': '当前请求已过期',
});
const pointsErrorText = reason => ERROR_TEXT[reason] || '积分暂未入账，请稍后重试';

export function beginWaitStagePoints(ctx, rounds) {
    let round;
    try { round = typeof rounds === 'function' ? rounds() : null; } catch { round = null; }
    let node;
    let text;
    let retry;
    let flight;
    const render = result => {
        if (!node || !ctx.board.contains(node)) return;
        retry.hidden = true;
        if (result?.skipped || STALE.has(result?.reason)) text.textContent = '本局不计积分：当前楼层已失效';
        else if (result?.ok && result.settled) text.textContent = `获得 ${result.amount} 积分${result.limitReason ? '（已达奖励上限）' : ''}`;
        else if (result?.ok) text.textContent = '本局积分记录已恢复';
        else {
            text.textContent = pointsErrorText(result?.reason);
            retry.hidden = false;
        }
    };
    const submit = task => {
        if (flight) return flight;
        text.textContent = '积分结算中';
        retry.hidden = true;
        const started = Date.now();
        const timer = setInterval(() => {
            if (!node || !ctx.board.contains(node)) { clearInterval(timer); return; }
            if (Date.now() - started < SLOW_MS) return;
            let stage = '';
            try { stage = typeof round.stage === 'function' ? round.stage() : ''; } catch { stage = ''; }
            text.textContent = `积分结算中：${STAGE_TEXT[stage] || '正在保存积分记录'}`;
        }, 1000);
        flight = Promise.resolve().then(task).then(result => { render(result); return result; }, () => {
            const result = { ok: false, reason: 'points-write-failed' };
            render(result);
            return result;
        }).finally(() => { clearInterval(timer); flight = null; });
        return flight;
    };
    return {
        finish(result) {
            if (!round) return Promise.resolve({ ok: true, skipped: true });
            if (!node) {
                node = ctx.doc.createElement('div');
                node.className = 'igs-ws-status igs-ws-points';
                node.setAttribute('aria-live', 'polite');
                text = ctx.doc.createElement('span');
                retry = ctx.doc.createElement('button');
                retry.type = 'button';
                retry.className = 'igs-ws-chip';
                retry.textContent = '重试入账';
                retry.hidden = true;
                retry.addEventListener('click', () => submit(() => round.retry()));
                node.appendChild(text);
                node.appendChild(retry);
                ctx.board.appendChild(node);
            }
            return submit(() => round.finish(result));
        },
    };
}
