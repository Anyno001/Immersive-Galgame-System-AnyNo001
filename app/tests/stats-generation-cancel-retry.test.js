import test from 'node:test';
import assert from 'node:assert/strict';
import { createStatsRuntime } from '../src/core/stats-runtime.js';
import { createStatsState } from '../src/scene/stats/stat-state.js';
import { createStatsChip } from '../src/visual/igs-ui/stats-chip.js';
import { renderStatsWallets } from '../src/visual/igs-ui/stats-hero-card.js';
import { createLedgerMockHost, userInventorySheet } from './helpers/combat-mock-host-ledger.js';
import { createCombatTables } from '../src/data/shujuku/combat-tables.js';
import { createInventoryTables } from '../src/data/shujuku/inventory-tables.js';

const flush = async () => { for (let i = 0; i < 8; i += 1) await new Promise((resolve) => setImmediate(resolve)); };
const T = { GENERATION_STARTED: 'gs', GENERATION_ENDED: 'ge', GENERATION_STOPPED: 'gx', MESSAGE_SWIPED: 'sw', MESSAGE_DELETED: 'del', MESSAGE_UPDATED: 'upd', CHAT_CHANGED: 'chat' };

function makeRuntime({ getBackgroundRequest, readSheetContext, inventory } = {}) {
    const handlers = new Map();
    const eventSource = {
        on(n, f) { if (!handlers.has(n)) handlers.set(n, new Set()); handlers.get(n).add(f); },
        removeListener(n, f) { handlers.get(n)?.delete(f); },
        emit(n, ...a) { for (const f of [...(handlers.get(n) || [])]) f(...a); },
    };
    const ctx = {
        name1: '阿明',
        name2: '小雪',
        chat: [{ is_user: false, mes: '[igs-scene:咖啡馆|白天|晴]\n小雪坐在窗边。' }],
        chatMetadata: {},
        extensionPrompts: {},
        eventSource,
        eventTypes: T,
        getCurrentChatId: () => 'chat-cancel-retry',
        setExtensionPrompt() {},
        saveMetadata() {},
    };
    const rows = [];
    const tables = {
        ok: true,
        version: 0,
        read: () => ({ ok: true, stats: rows.slice() }),
        append(r) { rows.push(...r); this.version += 1; return Promise.resolve({ ok: true, written: r.map((x) => x.id) }); },
        ensure: () => Promise.resolve({ ok: true }),
    };
    const rt = createStatsRuntime({
        getContext: () => ctx,
        readSettings: () => ({ enabled: true, register: 'auto', sheetGen: 'auto', backfill: 'off', push: { enabled: false } }),
        statsTables: () => tables,
        ...(inventory ? { currencyInventory: () => inventory } : {}),
        ...(readSheetContext ? { readSheetContext } : {}),
        getBackgroundRequest: () => getBackgroundRequest,
    });
    rt.sync();
    rt.enableForChat({ initial: createStatsState({ money: 0 }) });
    return { rt, ctx, tables, rows };
}

test('角色数值生成（sheets）：刚出现即带中止/重试按钮，慢态保留按钮，中止后拒收旧回包且可重试成功', async (t) => {
    const pendingRequests = [];
    const sheetReply = JSON.stringify({
        小雪: {
            资历: '普通',
            属性: { 力量: '普通', 敏捷: '出众', 体质: '普通', 智力: '出众', 感知: '普通', 魅力: '出众' },
            擅长: ['观察', '话术', '艺术'],
            比较擅长: ['烹饪', '家务', '学习', '运动', '照顾'],
            招牌技能: [{ 名: '手冲咖啡', 属性: '感知' }],
        },
    });
    const { rt } = makeRuntime({
        getBackgroundRequest: (prompt, task) => new Promise((resolve) => {
            pendingRequests.push({ prompt, task, resolve });
        }),
    });
    t.after(() => rt.destroy());

    const firstPromise = rt.generateSheets(['小雪']);
    await flush();
    assert.equal(pendingRequests.length, 1);

    // 1. 刚出现「正在生成数值」时就同时显示 [中止] 和 [重试]
    const initialNotice = rt.notices().find((n) => n.id === 'sheets');
    assert.ok(initialNotice);
    assert.equal(initialNotice.kind, 'busy');
    assert.match(initialNotice.text, /^正在生成数值：小雪/);
    assert.deepEqual(initialNotice.actions, [['cancel', '中止'], ['retry', '重试']]);

    // 2. 模拟进入慢等待状态（模型仍在处理本次请求），依然保留 [中止] 和 [重试]
    pendingRequests[0].task.onSlow();
    const slowNotice = rt.notices().find((n) => n.id === 'sheets');
    assert.equal(slowNotice.kind, 'busy');
    assert.match(slowNotice.text, /模型仍在处理本次请求/);
    assert.deepEqual(slowNotice.actions, [['cancel', '中止'], ['retry', '重试']]);

    // 3. 点击「中止」：立刻 abort 旧请求、解锁并切为「已中止」可重试提示条
    const cancelled = rt.noticeAction('sheets', 'cancel');
    assert.equal(cancelled.ok, true);
    assert.equal(cancelled.cancelled, true);
    assert.equal(pendingRequests[0].task.signal.aborted, true);
    const firstResult = await firstPromise;
    assert.equal(firstResult.reason, 'request-stale');

    const cancelledNotice = rt.notices().find((n) => n.id === 'sheets');
    assert.equal(cancelledNotice.kind, 'sheets');
    assert.match(cancelledNotice.text, /已中止生成数值：小雪/);
    assert.deepEqual(cancelledNotice.actions, [['retry', '重试'], ['dismiss', '关闭']]);

    // 旧请求迟到回包必须被丢弃，不写入角色卡
    pendingRequests[0].resolve(sheetReply);
    await flush();
    assert.equal(Boolean(rt.getCatalog().sheets.小雪), false);

    // 4. 点击「重试」：发起第 2 次新请求，回包后正常落盘
    const secondPromise = rt.noticeAction('sheets', 'retry');
    await flush();
    assert.equal(pendingRequests.length, 2);
    assert.equal(pendingRequests[1].task.signal.aborted, false);
    pendingRequests[1].resolve(sheetReply);
    const secondResult = await secondPromise;
    assert.equal(secondResult.ok, true, JSON.stringify(secondResult));
    assert.ok(rt.getCatalog().sheets.小雪);
});

test('准备阶段卡死（后台尚未发模型请求）：点击中止或重试能立刻脱离悬挂并成功重发', async (t) => {
    let blockContext = true;
    let requestCalls = 0;
    const sheetReply = JSON.stringify({
        小雪: {
            资历: '普通',
            属性: { 力量: '普通', 敏捷: '出众', 体质: '普通', 智力: '普通', 感知: '普通', 魅力: '出众' },
            擅长: ['观察', '话术', '艺术'],
            比较擅长: ['烹饪', '家务', '学习', '运动', '照顾'],
            招牌技能: [{ 名: '手冲咖啡', 属性: '感知' }],
        },
    });
    const { rt } = makeRuntime({
        readSheetContext: () => (blockContext ? new Promise(() => {}) : Promise.resolve({ ok: true, worldInfo: '' })),
        getBackgroundRequest: () => {
            requestCalls += 1;
            return Promise.resolve(sheetReply);
        },
    });
    t.after(() => rt.destroy());

    const hungPromise = rt.generateSheets(['小雪']);
    await flush();
    assert.equal(requestCalls, 0, '准备阶段卡住时后台尚未发出模型请求');
    const busyNotice = rt.notices().find((n) => n.id === 'sheets');
    assert.equal(busyNotice.kind, 'busy');
    assert.deepEqual(busyNotice.actions, [['cancel', '中止'], ['retry', '重试']]);

    // 解除上下文阻塞后直接点 busy 提示条上的「重试」：先中止旧悬挂任务，再立即重发
    blockContext = false;
    const retried = await rt.noticeAction('sheets', 'retry');
    const hungResult = await hungPromise;
    assert.equal(hungResult.reason, 'request-stale');
    assert.equal(requestCalls, 1);
    assert.equal(retried.ok, true, JSON.stringify(retried));
    assert.ok(rt.getCatalog().sheets.小雪);
});

test('主角初始化（currency）与主角页钱包区：处理中同时显示灰态状态与可点中止/重试按钮，支持中止与直接重发', async (t) => {
    const db = createLedgerMockHost();
    db.sheets.sheet_userbag = userInventorySheet();
    const combatTables = createCombatTables({ api: db.api });
    assert.equal((await combatTables.ensure()).ok, true);
    const inventory = createInventoryTables({ api: db.api });
    const pendingRequests = [];
    const currencyReply = JSON.stringify({
        currency: { name: '铜钱', initial: 100, prices: { 少量: 5, 普通: 20, 昂贵: 80, 巨额: 200 }, rate: 0.5 },
    });
    const { rt } = makeRuntime({
        inventory,
        getBackgroundRequest: (prompt, task) => new Promise((resolve) => {
            pendingRequests.push({ prompt, task, resolve });
        }),
    });
    t.after(() => rt.destroy());

    const job1 = rt.retryCurrency();
    await flush();
    assert.equal(pendingRequests.length, 1);

    // 顶部提示条带中止与重试按钮
    const notice = rt.notices().find((n) => n.id === 'currency');
    assert.equal(notice.kind, 'busy');
    assert.deepEqual(notice.actions, [['cancel', '中止'], ['retry', '重试']]);

    // 主角页钱包区：原按钮保留 disabled 防止误点，旁侧显示清晰可点的「中止」与「重试」
    const htmlPending = renderStatsWallets(rt.archive());
    assert.match(htmlPending, /data-action="stats-op:currency-retry"[^>]*disabled[^>]*>处理中<\/button>/);
    assert.match(htmlPending, /data-action="stats-op:currency-cancel"[^>]*>中止<\/button>/);
    assert.match(htmlPending, /data-action="stats-op:currency-restart"[^>]*>重试<\/button>/);

    // 慢态：原按钮切为「仍在处理」，中止/重试按钮继续保留
    pendingRequests[0].task.onSlow();
    const htmlSlow = renderStatsWallets(rt.archive());
    assert.match(htmlSlow, /data-action="stats-op:currency-retry"[^>]*disabled[^>]*>仍在处理<\/button>/);
    assert.match(htmlSlow, /data-action="stats-op:currency-cancel"[^>]*>中止<\/button>/);
    assert.match(htmlSlow, /data-action="stats-op:currency-restart"[^>]*>重试<\/button>/);

    // 点击「中止」：立即中止旧请求、释放单飞锁，钱包区恢复可点的「重试货币判定」与「手动设定货币」
    const cancelRes = rt.cancelCurrency();
    assert.equal(cancelRes.ok, true);
    assert.equal(cancelRes.cancelled, true);
    assert.equal(pendingRequests[0].task.signal.aborted, true);
    const res1 = await job1;
    assert.equal(res1.reason, 'request-stale');

    const htmlCancelled = renderStatsWallets(rt.archive());
    assert.doesNotMatch(htmlCancelled, /data-action="stats-op:currency-cancel"/);
    assert.match(htmlCancelled, /data-action="stats-op:currency-retry"[^>]*title="[^"]*已手动中止[^"]*"[^>]*>重新识别货币<\/button>/);
    assert.doesNotMatch(htmlCancelled, /data-action="stats-op:money-config-manual:"[^>]*disabled/);

    // 再次发起后直接点「重试」（restartCurrency）：中止第 2 次并立刻发出第 3 次成功入账
    const job2 = rt.retryCurrency();
    await flush();
    assert.equal(pendingRequests.length, 2);
    const job3 = rt.restartCurrency();
    await flush();
    assert.equal(pendingRequests[1].task.signal.aborted, true);
    assert.equal(pendingRequests.length, 3);
    assert.equal((await job2).reason, 'request-stale');

    pendingRequests[2].resolve(currencyReply);
    const res3 = await job3;
    assert.equal(res3.ok, true, JSON.stringify(res3));
    assert.equal(rt.archive().currency.balance, 100);
});

test('stats-chip 渲染：busy 提示条上的中止与重试按钮按原顺序输出', () => {
    const appended = [];
    const doc = { createElement: null };
    const fakeEl = (tag) => {
        const node = {
            tag,
            ownerDocument: doc,
            className: '',
            textContent: '',
            attrs: {},
            childNodes: [],
            listeners: {},
            setAttribute(k, v) { this.attrs[k] = String(v); },
            getAttribute(k) { return this.attrs[k] ?? null; },
            removeAttribute(k) { delete this.attrs[k]; },
            addEventListener(k, fn) { this.listeners[k] = fn; },
            appendChild(child) { this.childNodes.push(child); return child; },
        };
        return node;
    };
    doc.createElement = fakeEl;
    const dialog = {
        ownerDocument: doc,
        querySelector() { return appended[0] || null; },
        appendChild(el) { appended.push(el); return el; },
    };
    const chip = createStatsChip({
        getDialog: () => dialog,
        getNotices: () => [{ id: 'sheets', kind: 'busy', text: '正在生成数值：小雪', actions: [['cancel', '中止'], ['retry', '重试']] }],
    });
    assert.equal(chip.sync(), true);
    const row = appended[0].childNodes[0];
    const buttons = row.childNodes.slice(1).map((b) => [b.getAttribute('data-stats-act'), b.textContent]);
    assert.deepEqual(buttons, [['cancel', '中止'], ['retry', '重试']]);
});
