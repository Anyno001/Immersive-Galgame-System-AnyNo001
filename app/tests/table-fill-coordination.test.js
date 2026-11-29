import test from 'node:test';
import assert from 'node:assert/strict';
import { createCachedTableClient, createCombatTables } from '../src/data/shujuku/combat-tables.js';
import { createInventoryTables } from '../src/data/shujuku/inventory-tables.js';
import { createIgsChatStore } from '../src/data/shujuku/igs-chat-store.js';
import { createShujukuClient } from '../src/data/shujuku/client.js';
import { pushStats } from '../src/data/shujuku/stats-push.js';
import { migrateTables } from '../src/data/shujuku/table-migrate.js';
import {
    clearHostGenerationHandoff,
    isHostTableFillBusy,
    noteHostGenerationEnded,
    waitForHostTableFillIdle,
} from '../src/data/shujuku/table-fill-gate.js';
import { createStatsRuntime } from '../src/core/stats-runtime.js';

const clone = (value) => JSON.parse(JSON.stringify(value));

function createCoordinatedHostApi() {
    const tables = {
        mate: { type: 'chatSheets', version: 1, updateConfigUiSentinel: 2 },
        sheet_npcs: {
            uid: 'sheet_npcs',
            name: '重要人物表',
            content: [['row_id', '姓名', '关系']],
            updateConfig: { updateFrequency: 1 },
            exportConfig: {},
            orderNo: 1,
        },
    };
    const updateCallbacks = new Set();
    const fillStartCallbacks = new Set();
    const events = [];
    let filling = false;
    const api = {
        tables,
        events,
        calls: { importTemplateFromData: 0, insertRow: 0 },
        isTableFillInProgress: () => filling,
        registerTableUpdateCallback: (cb) => updateCallbacks.add(cb),
        unregisterTableUpdateCallback: (cb) => updateCallbacks.delete(cb),
        registerTableFillStartCallback: (cb) => fillStartCallbacks.add(cb),
        unregisterTableFillStartCallback: (cb) => fillStartCallbacks.delete(cb),
        exportTableAsJson: () => clone(tables),
        getTableTemplate() {
            const copy = clone(tables);
            for (const sheet of Object.values(copy)) {
                if (sheet && Array.isArray(sheet.content)) sheet.content = [sheet.content[0]];
            }
            return copy;
        },
        async importTemplateFromData(template) {
            api.calls.importTemplateFromData += 1;
            events.push('igs:importTemplate');
            for (const [key, sheet] of Object.entries(template)) {
                if (key === 'mate') { tables.mate = clone(sheet); continue; }
                if (!tables[key]) tables[key] = clone(sheet);
            }
            return { success: true, runtimeReady: true };
        },
        insertRow(opts) {
            api.calls.insertRow += 1;
            const sheet = Object.values(tables).find((s) => s && s.name === opts.tableName);
            if (!sheet) return -1;
            const headers = sheet.content[0];
            const row = headers.map((h) => (h === 'row_id' ? String(sheet.content.length) : String(opts.data[h] ?? '')));
            sheet.content.push(row);
            return sheet.content.length - 1;
        },
        updateRow() { return true; },
        deleteRow() { return true; },
        async refreshDataAndWorldbook() {},
        startHostFill() {
            filling = true;
            events.push('db:fillStart');
            for (const cb of [...fillStartCallbacks]) cb();
        },
        finishHostFill({ writeNpc = true } = {}) {
            if (writeNpc) {
                tables.sheet_npcs.content.push(['1', '林汐', '同伴']);
            }
            filling = false;
            events.push('db:fillDone');
            for (const cb of [...updateCallbacks]) cb(clone(tables), { persisted: true });
        },
        abortHostFillWithoutUpdate() {
            filling = false;
            events.push('db:fillAborted');
        },
        callbackCounts: () => ({ update: updateCallbacks.size, fillStart: fillStartCallbacks.size }),
    };
    return api;
}

test('数据库填表进行中时 combat-tables.ensure 延迟导入模板，填表完成后重读最新表再建表', async () => {
    const api = createCoordinatedHostApi();
    const client = createCachedTableClient({ api });
    const tables = createCombatTables({ api, client });

    api.startHostFill();
    let settled = false;
    const ensurePromise = tables.ensure().then((res) => { settled = true; return res; });

    await new Promise((r) => setTimeout(r, 25));
    assert.equal(settled, false);
    assert.equal(api.calls.importTemplateFromData, 0);

    api.finishHostFill({ writeNpc: true });
    const result = await ensurePromise;
    assert.equal(result.ok, true);
    assert.deepEqual(api.events, ['db:fillStart', 'db:fillDone', 'igs:importTemplate']);
    assert.equal(api.tables.sheet_npcs.content.length, 2);
    client.dispose();
    assert.deepEqual(api.callbackCounts(), { update: 0, fillStart: 0 });
});

test('数据库填表进行中时 inventory-tables.ensure 同样延后到填表结束后再导入模板', async () => {
    const api = createCoordinatedHostApi();
    const client = createCachedTableClient({ api });
    const inventory = createInventoryTables({ api, client });

    api.startHostFill();
    let settled = false;
    const ensurePromise = inventory.ensure({ includeGear: true, manageInventory: true }).then((res) => { settled = true; return res; });

    await new Promise((r) => setTimeout(r, 25));
    assert.equal(settled, false);
    assert.equal(api.calls.importTemplateFromData, 0);

    api.finishHostFill({ writeNpc: true });
    const result = await ensurePromise;
    assert.equal(result.ok, true);
    assert.deepEqual(api.events, ['db:fillStart', 'db:fillDone', 'igs:importTemplate']);
    client.dispose();
});

test('正文刚结束时让路窗口使数据库 setTimeout(0) 首轮自动填表先启动，IGS 建表排在其后', async () => {
    const api = createCoordinatedHostApi();
    const client = createCachedTableClient({ api });
    const tables = createCombatTables({ api, client });

    // 模拟 GENERATION_ENDED：IGS 记录短暂让路窗口，同时数据库通过 setTimeout(..., 0) 启动首轮自动填表。
    noteHostGenerationEnded(api, { graceMs: 120 });
    setTimeout(() => {
        api.startHostFill();
        setTimeout(() => api.finishHostFill({ writeNpc: true }), 20);
    }, 5);

    const result = await tables.ensure();
    assert.equal(result.ok, true);
    assert.deepEqual(api.events, ['db:fillStart', 'db:fillDone', 'igs:importTemplate']);
    client.dispose();
});

test('数据库自动填表未开启时让路窗口到期后立即建表，已有 IGS 表时直接零等待返回', async () => {
    const api = createCoordinatedHostApi();
    const client = createCachedTableClient({ api });
    const tables = createCombatTables({ api, client });

    noteHostGenerationEnded(api, { graceMs: 30 });
    const first = await tables.ensure();
    assert.equal(first.ok, true);
    assert.equal(api.calls.importTemplateFromData, 1);

    // 表已齐全时即使处于让路窗口也直接返回，不阻塞、不重复导入。
    noteHostGenerationEnded(api, { graceMs: 5000 });
    const startedAt = Date.now();
    const second = await tables.ensure();
    assert.equal(second.ok, true);
    assert.deepEqual(second.created, []);
    assert.equal(api.calls.importTemplateFromData, 1);
    assert.ok(Date.now() - startedAt < 200);
    clearHostGenerationHandoff(api);
    client.dispose();
});

test('数据库填表异常中止且未发更新回调时，通过 isTableFillInProgress 回落快速恢复而非死等', async () => {
    const api = createCoordinatedHostApi();
    const client = createCachedTableClient({ api });

    api.startHostFill();
    assert.equal(isHostTableFillBusy(api), true);
    setTimeout(() => api.abortHostFillWithoutUpdate(), 25);

    const waited = await waitForHostTableFillIdle(api, { pollIntervalMs: 15, timeoutMs: 2000 });
    assert.equal(waited.ok, true);
    assert.equal(waited.waited, true);
    assert.notEqual(waited.timedOut, true);
    assert.equal(isHostTableFillBusy(api), false);
    client.dispose();
});

test('等待填表窗口期间租约失效或切聊天时立即中止，不向新聊天导入模板', async () => {
    const api = createCoordinatedHostApi();
    const client = createCachedTableClient({ api });
    const tables = createCombatTables({ api, client });

    api.startHostFill();
    let active = true;
    const ensurePromise = tables.ensure({ shouldStart: () => active });
    await new Promise((r) => setTimeout(r, 15));
    active = false;
    clearHostGenerationHandoff(api);

    const result = await ensurePromise;
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'request-stale');
    assert.equal(api.calls.importTemplateFromData, 0);
    client.dispose();
});

test('端到端：stats-runtime 在 GENERATION_ENDED 后首轮落盘时等待数据库首轮自动填表完成', async () => {
    const api = createCoordinatedHostApi();
    const handlers = new Map();
    const eventSource = {
        on(name, fn) { if (!handlers.has(name)) handlers.set(name, new Set()); handlers.get(name).add(fn); },
        removeListener(name, fn) { handlers.get(name)?.delete(fn); },
        emit(name, ...args) { for (const fn of [...(handlers.get(name) || [])]) fn(...args); },
    };
    const T = {
        GENERATION_STARTED: 'gs',
        GENERATION_ENDED: 'ge',
        GENERATION_STOPPED: 'gx',
        MESSAGE_SWIPED: 'ms',
        MESSAGE_DELETED: 'md',
        MESSAGE_UPDATED: 'mu',
        MESSAGE_EDITED: 'me',
        CHAT_CHANGED: 'cc',
    };
    const ctx = {
        name1: '阿明',
        name2: '林汐',
        chat: [
            { is_user: false, mes: '[igs-scene: 起点] 开场白', swipe_id: 0 },
            { is_user: true, mes: '出发吧', swipe_id: 0 },
        ],
        chatMetadata: {},
        extensionPrompts: {},
        eventSource,
        eventTypes: T,
        getCurrentChatId: () => 'chat-fresh-e2e',
        setExtensionPrompt() {},
        saveMetadata() {},
    };
    const chatStore = createIgsChatStore({
        api: () => api,
        chatId: () => 'chat-fresh-e2e',
        chat: () => ctx.chat,
        userName: () => ctx.name1,
        evidence: () => ({ ok: true, hasLegacy: false }),
    });
    const pushClient = createShujukuClient(api);
    const rt = createStatsRuntime({
        getContext: () => ctx,
        readSettings: () => ({ enabled: true, register: 'auto', sheetGen: 'off', push: { enabled: false } }),
        statsTables: () => chatStore.get().statsAccess,
        getPushClient: () => pushClient,
    });
    rt.sync();
    assert.equal(rt.enableForChat().ok, true);

    // 模拟真实首轮 AI 回复落地：
    // 1) 数据库插件 MESSAGE_RECEIVED 通过 setTimeout(0) 调度首轮自动填表；
    // 2) GENERATION_ENDED 立即唤醒 IGS stats-runtime 进行首次落盘（需要建 IGS·存储 + IGS数值·日志）。
    eventSource.emit('gs', 'normal', {}, false);
    ctx.chat.push({ is_user: false, mes: '[igs-stat: 林汐 好感+5] 林汐微笑着点头。', swipe_id: 0 });
    setTimeout(() => {
        api.startHostFill();
        setTimeout(() => api.finishHostFill({ writeNpc: true }), 25);
    }, 0);
    eventSource.emit('ge', ctx.chat.length - 1);

    await new Promise((r) => setTimeout(r, 120));
    await rt.flush?.();

    const firstImportIdx = api.events.indexOf('igs:importTemplate');
    const fillStartIdx = api.events.indexOf('db:fillStart');
    const fillDoneIdx = api.events.indexOf('db:fillDone');
    assert.ok(fillStartIdx >= 0, `expected db:fillStart in ${JSON.stringify(api.events)}`);
    assert.ok(fillDoneIdx > fillStartIdx, `expected db:fillDone after db:fillStart in ${JSON.stringify(api.events)}`);
    assert.ok(firstImportIdx > fillDoneIdx, `expected IGS importTemplate after db:fillDone, got ${JSON.stringify(api.events)}`);
    assert.equal(api.tables.sheet_npcs.content.length, 2);
    assert.ok(Object.values(api.tables).some((s) => s && s.name === 'IGS数值·日志' && s.content.length > 1));

    rt.dispose?.();
    chatStore.dispose();
});

test('数据库填表进行中时 combat-tables.flush 延后 insertRow，避免改写边界 V2 frame 引发指纹冲突', async () => {
    const api = createCoordinatedHostApi();
    const client = createCachedTableClient({ api });
    const tables = createCombatTables({ api, client });

    assert.equal((await tables.ensure({ kinds: ['ledger'] })).ok, true);
    api.events.length = 0;
    api.calls.insertRow = 0;
    const origInsert = api.insertRow.bind(api);
    api.insertRow = (opts) => {
        api.events.push('igs:insertRow');
        return origInsert(opts);
    };

    api.startHostFill();
    let settled = false;
    const appendPromise = tables.append('ledger', {
        id: 'log-1',
        type: 'exp',
        character: 'pc-1',
        anchor: { messageId: 2 },
        createdAt: 1,
        payload: { amount: 10, reason: '开场记录' },
    }).then((res) => { settled = true; return res; });

    await new Promise((r) => setTimeout(r, 25));
    assert.equal(settled, false);
    assert.equal(api.calls.insertRow, 0);

    api.finishHostFill({ writeNpc: true });
    const result = await appendPromise;
    assert.equal(result.ok, true);
    assert.deepEqual(api.events, ['db:fillStart', 'db:fillDone', 'igs:insertRow']);
    client.dispose();
});

test('数据库填表进行中时 inventory 写入、pushStats 与 migrateTables 均等待填表完成后再写入', async () => {
    const api = createCoordinatedHostApi();
    api.tables.sheet_inv = {
        uid: 'sheet_inv',
        name: '背包物品表',
        content: [['row_id', '物品名称', '数量', '描述/效果', '类别']],
        updateConfig: { updateFrequency: 0 },
        exportConfig: {},
        orderNo: 2,
    };
    api.tables.sheet_hero = {
        uid: 'sheet_hero',
        name: '主角信息表',
        content: [['row_id', '姓名', '基础属性'], ['1', '阿明', '力量:12']],
        updateConfig: { updateFrequency: 1 },
        exportConfig: {},
        orderNo: 3,
    };
    api.tables.sheet_rel = {
        uid: 'sheet_rel',
        name: '角色数值表',
        content: [['row_id', '姓名', '好感'], ['1', '林汐', '10']],
        updateConfig: { updateFrequency: 0 },
        exportConfig: {},
        orderNo: 4,
    };
    api.updateCell = (opts) => {
        api.events.push('igs:updateCell');
        const sheet = Object.values(api.tables).find((s) => s && s.name === opts.tableName);
        if (!sheet) return false;
        const col = sheet.content[0].indexOf(opts.colIdentifier);
        if (col < 0 || !sheet.content[opts.rowIndex]) return false;
        sheet.content[opts.rowIndex][col] = opts.value;
        return true;
    };
    const origInsert = api.insertRow.bind(api);
    api.insertRow = (opts) => {
        api.events.push(`igs:insertRow:${opts.tableName}`);
        return origInsert(opts);
    };

    const cachedClient = createCachedTableClient({ api });
    const pushClient = createShujukuClient(api);
    const inventory = createInventoryTables({ api, client: cachedClient });
    assert.equal((await inventory.ensure({ includeGear: true, manageInventory: true })).ok, true);
    api.events.length = 0;

    api.startHostFill();
    let invDone = false;
    let pushDone = false;
    let migrateDone = false;

    const invPromise = inventory.changeQuantities([{ name: '铁剑', delta: 1, category: '武器' }]).then((res) => {
        invDone = true;
        return res;
    });
    const pushPromise = pushStats(pushClient, {
        protagonist: { bars: { stamina: 100, money: 0, points: 0, stress: 0 }, skills: {} },
        characters: { 林汐: { dims: { 好感: 25 } } },
    }).then((res) => {
        pushDone = true;
        return res;
    });
    const migratePromise = migrateTables(pushClient, {
        mate: { type: 'chatSheets', version: 1 },
        sheet_hero: { uid: 'sheet_hero', name: '主角信息表', sourceData: { note: '主角' }, content: [['row_id', '姓名']] },
        sheet_rel: { uid: 'sheet_rel', name: '角色数值表', sourceData: { note: '数值' }, content: [['row_id', '姓名', '好感']] },
        sheet_skill: { uid: 'sheet_skill', name: '才艺技能表', sourceData: { note: '技能' }, content: [['row_id', '角色姓名', '技能', '数值']] },
    }, { backup: async () => ({ ok: true }) }).then((res) => {
        migrateDone = true;
        return res;
    });

    await new Promise((r) => setTimeout(r, 25));
    assert.equal(invDone, false);
    assert.equal(pushDone, false);
    assert.equal(migrateDone, false);
    assert.deepEqual(api.events, ['db:fillStart']);

    api.finishHostFill({ writeNpc: true });
    const [invRes, pushRes, migrateRes] = await Promise.all([invPromise, pushPromise, migratePromise]);
    assert.equal(invRes.ok, true);
    assert.equal(pushRes.ok, true);
    assert.equal(migrateRes.ok, true, JSON.stringify(migrateRes));
    const doneIdx = api.events.indexOf('db:fillDone');
    assert.ok(doneIdx > 0);
    assert.ok(api.events.indexOf('igs:insertRow:背包物品表') > doneIdx);
    assert.ok(api.events.indexOf('igs:updateCell') > doneIdx);
    assert.ok(api.events.indexOf('igs:importTemplate') > doneIdx);
    cachedClient.dispose();
});
