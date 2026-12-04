import test from 'node:test';
import assert from 'node:assert/strict';
import { createShujukuClient } from '../src/data/shujuku/client.js';
import { detectStatMappings, fingerprintTables, pushStats, withTimeout } from '../src/data/shujuku/stats-push.js';
import { parseTables } from '../src/data/shujuku/table-parser.js';
import { createCharacter, createStatsState } from '../src/scene/stats/stat-state.js';

function sheet(uid, name, content, orderNo = 0) { return { uid, name, content, orderNo }; }

// fake shujuku：updateCell 的 rowIndex 含表头（与真实接口、shujuku-panel 一致），直接对应 content 下标。
// 与真实接口一致，同时接受位置参数与对象参数（{ tableName, rowIndex, colIdentifier, value, ...options }）。
const cellArgs = (a, i, c, v) => (a && typeof a === 'object' ? [a.tableName, a.rowIndex, a.colIdentifier, a.value, a] : [a, i, c, v, null]);
const insertArgs = (a, d) => (a && typeof a === 'object' ? [a.tableName, a.data, a] : [a, d, null]);
function fakeApi(sheets, { failCell = null, failInsert = null, missingInsert = false, readThrows = false } = {}) {
    const calls = { update: [], insert: [], refresh: 0 };
    const raw = Object.fromEntries(sheets.map((s) => [s.uid, s]));
    const api = {
        calls,
        raw,
        exportTableAsJson() { if (readThrows) throw new Error('not ready'); return raw; },
        updateCell(...args) {
            const [tableName, rowIndex, colName, value, opts] = cellArgs(...args);
            calls.update.push({ tableName, rowIndex, colName, value, opts });
            if (failCell && failCell === colName) return false;
            const s = Object.values(raw).find((x) => x.name === tableName);
            const col = s.content[0].indexOf(colName);
            s.content[rowIndex][col] = value;
            return true;
        },
        refreshDataAndWorldbook() { calls.refresh += 1; },
    };
    if (!missingInsert) {
        api.insertRow = (...args) => {
            const [tableName, data, opts] = insertArgs(...args);
            calls.insert.push({ tableName, data, opts });
            if (failInsert && (failInsert === true || failInsert === tableName)) return -1;
            const s = Object.values(raw).find((x) => x.name === tableName);
            if (!s) return -1;
            const headers = s.content[0];
            const newIndex = s.content.length;
            const row = headers.map((h, idx) => (idx === 0 && h === 'row_id' ? String(newIndex) : String(data?.[h] ?? '')));
            s.content.push(row);
            return newIndex;
        };
    }
    return api;
}

function baseSheets() {
    return [
        sheet('sheet_v', '角色数值表', [['角色姓名', '好感度', '信任度', '了解程度', '已知秘密'], ['小雪', '20%', '0%', '0%', '秘密A'], ['路人', '5%', '0%', '0%', '']], 1),
        sheet('sheet_m', '主角信息表', [['姓名', '基础属性', '特有属性', '近况'], ['我', '健康:60；力量:45；', '烹饪:20；', '近况原文']], 2),
        sheet('sheet_r', '重要角色表', [['姓名', '角色类型', '基础属性'], ['我', '主角', '健康:60；'], ['小雪', '恋爱对象', '健康:50；']], 3),
    ];
}

function stateWith(dims) {
    const s = createStatsState();
    const c = createCharacter(1);
    return { ...s, characters: { 小雪: { ...c, dims: { ...c.dims, ...dims } } } };
}

test('只写有变化的目标格，其余单元格与同格其它属性逐字不变，一批只刷新一次（易错点 F2/F3/F12/F13）', async () => {
    const api = fakeApi(baseSheets());
    const baseAttributes = { 力量: 40, 敏捷: 40, 体质: 40, 智力: 40, 感知: 40, 魅力: 40 };
    const r = await pushStats(createShujukuClient(api), stateWith({ 好感: 34, 信任: -20, 了解: 5 }), { baseAttributes });
    assert.equal(r.ok, true);
    assert.equal(api.calls.refresh, 1);
    const v = api.raw.sheet_v.content;
    assert.deepEqual(v[1], ['小雪', '34%', '-20%', '5%', '秘密A']);
    assert.deepEqual(v[2], ['路人', '5%', '0%', '0%', '']);
    const m = api.raw.sheet_m.content[1];
    assert.equal(m[1], '体质:40；力量:40；敏捷:40；智力:40；感知:40；魅力:40；');
    assert.match(m[2], /^烹饪:50；/);
    assert.equal(m[3], '近况原文');
    const rr = api.raw.sheet_r.content;
    assert.match(rr[1][2], /^体质:40；/);
    assert.equal(rr[2][2], '健康:50；');
    assert.ok(api.calls.update.every((c) => c.colName !== '已知秘密' && c.colName !== '近况'));
});

test('再次推送时表格已是真值：零写入、不刷新', async () => {
    const api = fakeApi(baseSheets());
    const client = createShujukuClient(api);
    const state = stateWith({ 好感: 34, 信任: -20, 了解: 5 });
    await pushStats(client, state);
    const again = await pushStats(client, state);
    assert.equal(again.wrote, 0);
    assert.equal(api.calls.refresh, 1);
});

test('读取失败与空表分开报告，不写入（易错点 F7）', async () => {
    const fail = await pushStats(createShujukuClient(fakeApi([], { readThrows: true })), stateWith({ 好感: 1 }));
    assert.deepEqual([fail.ok, fail.reason], [false, 'stats-push-read-failed']);
    const none = await pushStats(createShujukuClient(null), stateWith({ 好感: 1 }));
    assert.equal(none.reason, 'stats-push-read-failed');
    const empty = await pushStats(createShujukuClient(fakeApi([])), stateWith({ 好感: 1 }));
    assert.deepEqual([empty.ok, empty.wrote, empty.refreshed], [true, 0, false]);
});

test('文字列写阶段名；信任文字列跳过并记诊断（易错点 F10）', async () => {
    const api = fakeApi([sheet('sheet_l', '恋爱对象表', [['姓名', '对主角好感状态', '信任状态'], ['小雪', '略有好感', '一般']])]);
    const r = await pushStats(createShujukuClient(api), stateWith({ 好感: 34, 信任: 10 }));
    assert.equal(api.raw.sheet_l.content[1][1], '明确喜欢');
    assert.equal(api.raw.sheet_l.content[1][2], '一般');
    assert.ok(r.diagnostics.some((d) => d.code === 'stats-push-text-column-skipped' && d.column === '信任状态'));
});

test('写入失败记入 failures；映射可设为不推送；rowOffset 生效', async () => {
    const api = fakeApi(baseSheets(), { failCell: '信任度' });
    const r = await pushStats(createShujukuClient(api), stateWith({ 好感: 34, 信任: -20 }), { overrides: { '主角信息表|基础属性': 'skip' } });
    assert.equal(r.ok, false);
    assert.ok(r.failures.some((f) => f.column === '信任度'));
    assert.equal(api.raw.sheet_m.content[1][1], '健康:60；力量:45；');
    const tables = parseTables(baseSheets().reduce((o, s) => ({ ...o, [s.uid]: s }), {}));
    const plain = detectStatMappings(tables);
    assert.ok(plain.mappings.some((m) => m.table === '主角信息表' && m.column === '基础属性'));
    const off = fakeApi(baseSheets());
    await pushStats(createShujukuClient({ ...off, updateCell: (...args) => { off.calls.update.push({ i: cellArgs(...args)[1] }); return true; } }), stateWith({ 好感: 34 }), { rowOffset: 0 });
    assert.ok(off.calls.update.length > 0 && off.calls.update.some((c) => c.i === 0));
    assert.ok(api.calls.update.every((c) => c.rowIndex >= 1), '默认行号含表头，不会写到第 0 行（表头）');
});

test('模板指纹随表头变化；范围可疑时提示（易错点 F9/F11）', () => {
    const a = parseTables({ s: sheet('sheet_a', '角色数值表', [['角色姓名', '好感度']]) });
    const b = parseTables({ s: sheet('sheet_a', '角色数值表', [['角色姓名', '好感度', '信任度']]) });
    assert.notEqual(fingerprintTables(a), fingerprintTables(b));
    const dnd = parseTables({ s: sheet('sheet_d', '角色关系表', [['姓名', '好感度'], ['甲', '12'], ['乙', '15']]) });
    assert.ok(detectStatMappings(dnd).diagnostics.some((d) => d.code === 'stats-push-range-suspect'));
});

test('生成前补写超时放行（易错点 F6）', async () => {
    const r = await withTimeout(new Promise(() => {}), 20);
    assert.equal(r.reason, 'stats-push-timeout');
    assert.deepEqual(await withTimeout(Promise.resolve({ ok: true }), 20), { ok: true });
});

test('IGS 有的关系项以 IGS 为准盖掉表格；角色身上没有的项不碰该格', async () => {
    const sheets = [sheet('sheet_v', '角色数值表', [['角色姓名', '好感度', '芥蒂程度'], ['小雪', '80%', '40%']], 1)];
    const api = fakeApi(sheets);
    const s = stateWith({ 好感: 10 });
    const { 芥蒂: dropped, ...dims } = s.characters.小雪.dims;
    void dropped;
    await pushStats(createShujukuClient(api), { ...s, characters: { 小雪: { ...s.characters.小雪, dims } } });
    assert.deepEqual(api.raw.sheet_v.content[1], ['小雪', '10%', '40%']);
});

test('角色数值表为 0 行空表时：首次单行合并插入已登记角色与主角行并刷新一次，二次不重复插行，数值变化后转为 updateCell', async () => {
    const emptyManaged = {
        uid: 'sheet_jue_se_shu_zhi_biao',
        name: '角色数值表',
        sourceData: { note: '角色数值表，由 IGS 程序维护。AI 不得填写、修改或删除此表。', insertNode: '禁止。' },
        updateConfig: { updateFrequency: 0 },
        content: [['row_id', '角色姓名', '好感度', '信任度', '了解程度', '芥蒂程度', '体力', '金钱', '压力']],
        orderNo: 1,
    };
    const api = fakeApi([emptyManaged]);
    const client = createShujukuClient(api);
    const base = createStatsState({ money: 500 });
    const xue = { ...createCharacter(1), dims: { 好感: 55, 信任: 12, 了解: 20, 芥蒂: 0 }, bars: { stamina: 90, money: 30, stress: 5 } };
    const state1 = { ...base, characters: { 小雪: xue } };

    const first = await pushStats(client, state1, { heroName: '阿明', walletExtra: 70 });
    assert.equal(first.ok, true);
    assert.equal(first.inserted, 2);
    assert.equal(first.refreshed, true);
    assert.equal(api.calls.insert.length, 2, '同一角色多列合并为单次 insertRow，角色与主角共 2 行');
    assert.equal(api.calls.update.length, 0);
    assert.equal(api.calls.refresh, 1);
    assert.equal(api.calls.insert[0].opts?.skipNotify, true);
    assert.equal(api.calls.insert[0].opts?.skipRefresh, true);
    assert.deepEqual(api.raw.sheet_jue_se_shu_zhi_biao.content[1], ['1', '小雪', '55%', '12%', '20%', '0%', '90', '30', '5']);
    assert.deepEqual(api.raw.sheet_jue_se_shu_zhi_biao.content[2], ['2', '阿明', '', '', '', '', '100', '570', '0']);

    const second = await pushStats(client, state1, { heroName: '阿明', walletExtra: 70 });
    assert.equal(second.ok, true);
    assert.equal(second.wrote, 0);
    assert.equal(second.inserted, 0);
    assert.equal(second.refreshed, false);
    assert.equal(api.calls.insert.length, 2, '二次推送不重复插行');
    assert.equal(api.calls.refresh, 1);

    const state2 = {
        ...state1,
        protagonist: { ...state1.protagonist, bars: { stamina: 80, money: 500, stress: 10 } },
        characters: { 小雪: { ...xue, dims: { ...xue.dims, 好感: 68 } } },
    };
    const third = await pushStats(client, state2, { heroName: '阿明', walletExtra: 70 });
    assert.equal(third.ok, true);
    assert.equal(third.inserted, 0);
    assert.equal(api.calls.insert.length, 2, '已有行数值变化后不再插行');
    assert.equal(third.wrote, 3);
    assert.equal(api.calls.refresh, 2);
    assert.deepEqual(api.raw.sheet_jue_se_shu_zhi_biao.content[1], ['1', '小雪', '68%', '12%', '20%', '0%', '90', '30', '5']);
    assert.deepEqual(api.raw.sheet_jue_se_shu_zhi_biao.content[2], ['2', '阿明', '', '', '', '', '80', '570', '10']);
});

test('非数值杂表或由 AI 负责建行的档案表不自动插行；insertRow 缺失或失败不中断其他正常写入', async () => {
    const aiRoleSheet = {
        uid: 'sheet_npc',
        name: '综合角色档案表',
        sourceData: { note: 'NPC 档案', insertNode: '新角色登场时新增。' },
        updateConfig: { updateFrequency: 1 },
        content: [['row_id', '姓名', '好感度', '身份']],
        orderNo: 1,
    };
    const miscBarSheet = sheet('sheet_misc', '账目杂表', [['姓名', '金钱']], 2);
    const guardApi = fakeApi([aiRoleSheet, miscBarSheet]);
    const guardRes = await pushStats(createShujukuClient(guardApi), stateWith({ 好感: 40 }), { heroName: '阿明' });
    assert.equal(guardRes.ok, true);
    assert.equal(guardApi.calls.insert.length, 0);

    const failSheets = () => [
        sheet('sheet_v', '角色数值表', [['角色姓名', '好感度']], 1),
        sheet('sheet_m', '主角信息表', [['姓名', '近况', '体力'], ['阿明', '正常', '100']], 2),
    ];
    const state = {
        ...createStatsState(),
        protagonist: { ...createStatsState().protagonist, bars: { stamina: 75, money: 0, stress: 0 } },
        characters: { 小雪: { ...createCharacter(1), dims: { 好感: 25, 信任: 0, 了解: 0, 芥蒂: 0 } } },
    };
    const missingApi = fakeApi(failSheets(), { missingInsert: true });
    const missingRes = await pushStats(createShujukuClient(missingApi), state);
    assert.equal(missingRes.ok, true, '旧版插件缺少 insertRow 时记诊断但不阻断已有格写入');
    assert.equal(missingApi.raw.sheet_m.content[1][2], '75');
    assert.ok(missingRes.diagnostics.some((d) => d.code === 'stats-push-insert-failed' && d.reason === 'missing-api'));

    const brokenApi = fakeApi(failSheets(), { failInsert: '角色数值表' });
    const brokenRes = await pushStats(createShujukuClient(brokenApi), state);
    assert.equal(brokenRes.ok, false);
    assert.equal(brokenApi.raw.sheet_m.content[1][2], '75', 'insertRow 失败不中断同批 updateCell');
    assert.equal(brokenApi.calls.refresh, 1);
    assert.ok(brokenRes.failures.some((f) => f.table === '角色数值表'));
    assert.ok(brokenRes.diagnostics.some((d) => d.code === 'stats-push-insert-failed' && d.name === '小雪'));
});

test('角色数值表主角金钱列优先写物品表剧情货币，动态货币名与积分列分开映射，未就绪时跳过且不覆写已有金额', async () => {
    const managed = {
        uid: 'sheet_v',
        name: '角色数值表',
        sourceData: { note: '角色数值表，由 IGS 程序维护。AI 不得填写、修改或删除此表。', insertNode: '禁止。' },
        updateConfig: { updateFrequency: 0 },
        content: [['row_id', '角色姓名', '好感度', '体力', '金钱', '积分', '铜钱', '压力']],
        orderNo: 1,
    };
    const api = fakeApi([managed]);
    const client = createShujukuClient(api);
    const state = {
        ...createStatsState({ money: 500 }),
        characters: { 小雪: { ...createCharacter(1), dims: { 好感: 20, 信任: 0, 了解: 0, 芥蒂: 0 }, bars: { stamina: 90, money: 30, stress: 5 } } },
    };

    const unready = await pushStats(client, state, {
        heroName: '阿明',
        walletExtra: 70,
        currency: { ready: false, name: '铜钱', balance: null },
    });
    assert.equal(unready.ok, true);
    assert.equal(unready.inserted, 2);
    assert.ok(unready.diagnostics.some((d) => d.code === 'stats-push-currency-unready' && d.table === '角色数值表'));
    assert.deepEqual(api.raw.sheet_v.content[1], ['1', '小雪', '20%', '90', '30', '', '30', '5']);
    assert.deepEqual(api.raw.sheet_v.content[2], ['2', '阿明', '', '100', '', '570', '', '0']);

    const ready = await pushStats(client, state, {
        heroName: '阿明',
        walletExtra: 70,
        currency: { ready: true, name: '铜钱', balance: 280 },
    });
    assert.equal(ready.ok, true);
    assert.equal(ready.inserted, 0);
    assert.deepEqual(api.raw.sheet_v.content[2], ['2', '阿明', '', '100', '280', '570', '280', '0']);

    const unreadyAgain = await pushStats(client, state, {
        heroName: '阿明',
        walletExtra: 70,
        currency: { ready: false, name: '铜钱', balance: null },
    });
    assert.equal(unreadyAgain.ok, true);
    assert.equal(unreadyAgain.wrote, 0);
    assert.deepEqual(api.raw.sheet_v.content[2], ['2', '阿明', '', '100', '280', '570', '280', '0'], '货币临时未就绪时保留已有余额不覆写');
});
