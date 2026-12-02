import test from 'node:test';
import assert from 'node:assert/strict';
import { STATUS_BAR_FIND, STATUS_BAR_REPLACE, parseTagPayload, syncStatusBarRegex } from '../src/visual/status-bar/tag-regex.js';
import { newUnits, renderStatusBar } from '../src/visual/status-bar/view.js';

function applyRegex(text) {
    const m = STATUS_BAR_FIND.match(/^\/(.*)\/([a-z]*)$/s);
    return text.replace(new RegExp(m[1], m[2]), STATUS_BAR_REPLACE);
}

test('显示正则把半角全角标签换成小节点，含引号的保持原样', () => {
    const out = applyRegex('正文\n[igs-stat:favor|沈清辞|开心|中]\n［igs-stat：trust｜林晚｜上升］\n[igs-stat:gift|甲|"x"]');
    assert.match(out, /<i class="igs-sb-tag" data-p="favor\|沈清辞\|开心\|中"><\/i>/);
    assert.match(out, /data-p="trust｜林晚｜上升"/);
    assert.match(out, /\[igs-stat:gift\|甲\|"x"\]/);
});

test('标签载荷解析出类别与角色名', () => {
    assert.deepEqual(parseTagPayload('favor|沈清辞|开心'), { kind: 'favor', who: '沈清辞' });
    assert.deepEqual(parseTagPayload('stamina|疲惫'), { kind: 'stamina', who: '' });
});

test('本楼新跨过的格', () => {
    assert.deepEqual(newUnits(62, 4), [3]);
    assert.deepEqual(newUnits(62, 24), [2, 3]);
    assert.deepEqual(newUnits(62, 0), []);
});

const rows = [
    { name: '沈清辞', aliases: [], avatar: '', stage: '明确喜欢', dims: { 好感: 62, 信任: 54, 了解: 41, 芥蒂: 8 } },
    { name: '顾长风', aliases: [], avatar: 'http://x/a.png', stage: '厌烦排斥', dims: { 好感: -38, 信任: 9, 了解: 47, 芥蒂: 66 } },
];

test('状态栏只画点名的角色，没点名时退回全部；负好感与变化量可见', () => {
    const open = renderStatusBar({ rows, names: ['顾长风'], expanded: true, wide: false, deltas: { 顾长风: { 好感: -9 } }, hero: [{ label: '体力', percent: 72, display: '72' }, { label: '金钱', percent: 0, display: '1,280' }] });
    assert.ok(open.includes('顾长风') && !open.includes('沈清辞'));
    assert.ok(open.includes('−9') && open.includes('−38'));
    assert.ok(open.includes('1,280'));
    const closed = renderStatusBar({ rows, names: [], expanded: false });
    assert.ok(closed.includes('沈清辞') && closed.includes('顾长风'));
    assert.equal(renderStatusBar({ rows: [], names: [], expanded: false }), '');
});

test('正则同步：写入、幂等、关闭时移除，其它正则保留', async () => {
    let list = [{ id: 'other' }];
    const host = { TavernHelper: { getTavernRegexes: () => list, replaceTavernRegexes: async (next) => { list = next; } } };
    assert.equal((await syncStatusBarRegex(true, host)).changed, true);
    assert.equal((await syncStatusBarRegex(true, host)).changed, false);
    assert.equal(list.length, 2);
    assert.equal((await syncStatusBarRegex(false, host)).changed, true);
    assert.deepEqual(list, [{ id: 'other' }]);
});

import { popupToastLines, attachPopupToasts } from '../src/core/popup-toasts.js';

test('弹窗外放事件换成普通提示：好感、检定、生图失败各一条，成功的生图不弹', () => {
    const fx = { toasts: [{ target: '沈清辞', delta: 4 }, { target: '顾长风', delta: -9 }], growth: [], stages: [], keys: [] };
    assert.deepEqual(popupToastLines({ kind: 'stats-fx', fx }).map((l) => l.text), ['沈清辞 好感 +4', '顾长风 好感 −9']);
    assert.equal(popupToastLines({ kind: 'check', detail: { kind: 'check', actor: '我', attribute: '潜行', tier: '成功', roll: 12, target: 40, success: true } })[0].type, 'success');
    assert.equal(popupToastLines({ kind: 'image', ok: false, error: '超时' })[0].type, 'error');
    assert.deepEqual(popupToastLines({ kind: 'image', ok: true }), []);
});

test('弹窗外放订阅后按类型调用 toastr，取消订阅后不再弹', () => {
    const calls = [];
    let handler;
    const off = attachPopupToasts({ subscribe: (h) => { handler = h; return () => { handler = null; }; }, global: { toastr: { info: (t) => calls.push(t) } } });
    handler({ kind: 'notice', text: '一行提示' });
    assert.deepEqual(calls, ['一行提示']);
    off();
    assert.equal(handler, null);
});
