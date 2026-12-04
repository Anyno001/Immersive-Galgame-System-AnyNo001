import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { after } from 'node:test';
import { buildStatusBarReplace, STATUS_BAR_FIND, STATUS_BAR_REPLACE, syncStatusBarRegex } from '../src/visual/status-bar/tag-regex.js';
import { getStatusBarStyle, POPUP_BRIDGE_TOGGLE_EVENT, setStatusBarStyle, STATUS_BAR_STYLE_IDS } from '../src/media/popup-bridge-unlock.js';
import { popupToastLines, attachPopupToasts } from '../src/core/popup-toasts.js';

const MATCH = '{{match}}';

function applyRegex(text) {
    const m = STATUS_BAR_FIND.match(/^\/(.*)\/([a-z]*)$/s);
    return text.replace(new RegExp(m[1], m[2]), (whole) => STATUS_BAR_REPLACE.split(MATCH).join(whole));
}

test('显示正则把连续的半角全角标签整段换成一个状态栏，含引号的标签不动', () => {
    const out = applyRegex('正文\n[igs-stat:favor|沈清辞|开心|中]\n［igs-stat：trust｜林晚｜上升］\n');
    assert.equal(out.match(/id="igs-sb-root"/g).length, 1);
    assert.match(out, /data-p="\[igs-stat:favor\|沈清辞\|开心\|中\]\n/);
    assert.match(out, /^正文\n{2,}```html/);
    assert.equal(applyRegex('[igs-stat:gift|甲|"x"]'), '[igs-stat:gift|甲|"x"]');
});

test('替换式自带样式与脚本，并避开酒馆替换里有特殊含义的写法', () => {
    assert.ok(STATUS_BAR_REPLACE.includes('<style>') && STATUS_BAR_REPLACE.includes('<script>'));
    assert.ok(STATUS_BAR_REPLACE.includes('--SmartThemeBotMesBlurTintColor'));
    assert.equal(STATUS_BAR_REPLACE.split(MATCH).length, 2);
    assert.ok(!STATUS_BAR_REPLACE.split(MATCH).join('').includes('{{'));
    assert.ok(!/\$[0-9<]/.test(STATUS_BAR_REPLACE));
    assert.equal(STATUS_BAR_REPLACE.split('</script>').length, 2);
});

const opened = [];
after(() => opened.forEach((w) => w.close()));

function mount(favor, hero, tags, options = {}) {
    const style = options.style || 'floral';
    const replace = buildStatusBarReplace(style);
    const m = STATUS_BAR_FIND.match(/^\/(.*)\/([a-z]*)$/s);
    const html = tags.replace(new RegExp(m[1], m[2]), (whole) => replace.split(MATCH).join(whole))
        .replace(/^[\s\S]*?```html\n/, '').replace(/\n```\n$/, '');
    const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'http://localhost/' });
    const { window } = dom;
    window.IGS = {
        stats: {
            favor: () => favor,
            hero: () => hero,
            ...(options.cgs ? { cgs: options.cgs } : {}),
            ...(options.cgsVersion ? { cgsVersion: options.cgsVersion } : {}),
            ...(options.posterMeta ? { posterMeta: options.posterMeta } : {}),
        },
    };
    const scripts = [...window.document.querySelectorAll('script')].map((s) => s.textContent);
    scripts.forEach((code) => window.eval(code));
    opened.push(window);
    return window;
}

const rows = [
    { name: '沈清辞', aliases: [], avatar: '', stage: '明确喜欢', dims: { 好感: 62, 信任: 54, 了解: 41, 芥蒂: 8 } },
    { name: '顾长风', aliases: [], avatar: '', stage: '厌烦排斥', dims: { 好感: -38, 信任: 9, 了解: 47, 芥蒂: 66 } },
];
const hero = [{ label: '体力', percent: 72, display: '72' }, { label: '压力', percent: 81, display: '81' }, { label: '金钱', percent: 0, display: '1,280' }];

test('状态栏脚本读 IGS.stats：只画标签点到的角色，点开关后展开并显示主角区', () => {
    const win = mount(rows, hero, '[igs-stat:favor|顾长风|反感|中]\n');
    const root = win.document.getElementById('igs-sb-root');
    assert.ok(root.textContent.length > 0 || root.querySelector('.d-chip'));
    assert.equal(root.querySelectorAll('.d-chip').length, 1);
    assert.ok(root.innerHTML.includes('顾长风') && !root.innerHTML.includes('沈清辞'));
    root.querySelector('[data-sb-toggle]').click();
    assert.ok(root.querySelector('.d-char'));
    assert.ok(root.textContent.includes('−38') && root.textContent.includes('1,280'));
});

test('没有点名角色时退回前几位，数值系统没有数据时整块隐藏', () => {
    const all = mount(rows, hero, '[igs-stat:stamina|疲惫]\n');
    assert.equal(all.document.getElementById('igs-sb-root').querySelectorAll('.d-chip').length, 2);
    const none = mount([], [], '[igs-stat:favor|某人|开心]\n');
    assert.equal(none.document.body.style.display, 'none');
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

import { buildStatsPrompt, DEFAULT_STAT_PROMPTS } from '../src/scene/stats/stat-prompt.js';
import { createStatsState } from '../src/scene/stats/stat-state.js';

test('战斗扩展没开时默认标签段不带 rel、stat、heal，开了才带；用户改写过标签段则照原文', () => {
    const off = buildStatsPrompt(createStatsState(), { combatOn: false }).content;
    assert.ok(off.includes('igs-stat:favor'));
    assert.ok(!off.includes('igs-combat:rel') && !off.includes('igs-combat:heal') && !off.includes('igs-combat:stat'));
    assert.ok(!off.includes('成长与生命'));
    const on = buildStatsPrompt(createStatsState(), { combatOn: true }).content;
    assert.ok(on.includes('igs-combat:rel') && on.includes('igs-combat:heal'));
    const custom = buildStatsPrompt(createStatsState(), { combatOn: false, prompts: { tags: `${DEFAULT_STAT_PROMPTS.tags}\n自定义` } }).content;
    assert.ok(custom.includes('igs-combat:rel') && custom.includes('自定义'));
});

test('头像是立绘时按脸部放大取景，自定义头像仍铺满', () => {
    const sprite = mount([{ ...rows[0], avatar: 'http://x/sprite.png', avatarKind: 'sprite' }], [], '[igs-stat:favor|沈清辞|开心]\n');
    assert.match(sprite.document.getElementById('igs-sb-root').innerHTML, /background-size:260% auto/);
    const plain = mount([{ ...rows[0], avatar: 'http://x/a.png', avatarKind: 'avatar' }], [], '[igs-stat:favor|沈清辞|开心]\n');
    assert.match(plain.document.getElementById('igs-sb-root').innerHTML, /background-size:cover/);
});

test('隐藏模式下数值提示词只留好感度相关与体力压力金钱，其余标签和段落去掉', () => {
    const on = buildStatsPrompt(createStatsState(), { favorOnly: true, combatOn: false }).content;
    for (const kind of ['favor', 'trust', 'grudge', 'know', 'event', 'stamina', 'money', 'stress']) assert.ok(on.includes(`igs-stat:${kind}`), kind);
    for (const kind of ['hurt', 'grow', 'insight', 'sleep', 'skip', 'hero']) assert.ok(!on.includes(`igs-stat:${kind}`), kind);
    assert.ok(!on.includes('成长：'));
    const off = buildStatsPrompt(createStatsState(), { favorOnly: false, combatOn: false }).content;
    assert.ok(off.includes('igs-stat:hurt') && off.includes('igs-stat:grow'));
});

test('主角区只画实际启用的项，不给未启用项补 0', () => {
    const win = mount(rows, [{ label: '金钱', percent: 0, display: '880 两' }], '[igs-stat:favor|沈清辞|开心]\n');
    const root = win.document.getElementById('igs-sb-root');
    root.querySelector('[data-sb-toggle]').click();
    const heroBox = root.querySelector('.d-hero');
    assert.ok(heroBox);
    assert.equal(heroBox.getAttribute('data-cols'), '1');
    assert.equal(heroBox.querySelectorAll('.d-cell').length, 1);
    assert.ok(heroBox.textContent.includes('880 两'));
    assert.ok(!heroBox.textContent.includes('体力') && !heroBox.textContent.includes('压力'));
});

test('旧楼不吞最新楼变化量，且无变化的新楼不再残留上一楼的差值', () => {
    const hostDom = new JSDOM('<div id="chat"><div class="mes" mesid="1"></div><div class="mes" mesid="2"></div></div>', { url: 'http://localhost/' });
    const hostWin = hostDom.window;
    let current = [{ ...rows[0], dims: { 好感: 58, 信任: 54, 了解: 41, 芥蒂: 8 } }];
    hostWin.IGS = { stats: { favor: () => current, hero: () => [] } };
    const mountInMes = (mesEl) => {
        const html = applyRegex('[igs-stat:favor|沈清辞|开心]\n').replace(/^[\s\S]*?```html\n/, '').replace(/\n```\n$/, '');
        const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'http://localhost/' });
        const win = dom.window;
        Object.defineProperty(win, 'parent', { value: hostWin });
        Object.defineProperty(win, 'frameElement', { value: { isConnected: true, style: {}, closest: () => mesEl } });
        [...win.document.querySelectorAll('script')].forEach((s) => win.eval(s.textContent));
        opened.push(win);
        return win;
    };
    const [mes1, mes2] = hostWin.document.querySelectorAll('#chat .mes');
    // 先把第 1 楼当作当前最新楼建立基线 58
    mes2.remove();
    mountInMes(mes1);
    // 新楼第 2 楼到来，数值涨到 62；即使第 1 楼先重绘也不会吞掉 +4
    hostWin.document.getElementById('chat').appendChild(mes2);
    current = [{ ...rows[0], dims: { 好感: 62, 信任: 54, 了解: 41, 芥蒂: 8 } }];
    mountInMes(mes1);
    const w2 = mountInMes(mes2);
    const root2 = w2.document.getElementById('igs-sb-root');
    root2.querySelector('[data-sb-toggle]').click();
    assert.ok(root2.textContent.includes('+4'));
    // 第 3 楼到来但无数值变化：不再残留第 2 楼的 +4
    const mes3 = hostWin.document.createElement('div');
    mes3.className = 'mes';
    mes3.setAttribute('mesid', '3');
    hostWin.document.getElementById('chat').appendChild(mes3);
    const w3 = mountInMes(mes3);
    const root3 = w3.document.getElementById('igs-sb-root');
    assert.ok(!root3.textContent.includes('+4'));
    hostWin.close();
});

test('六套样式（素笺 + 东京时尚刊 + 欧美潮流 + 日系特别展 + 日系温柔文艺 + 中式文艺）的替换式都满足酒馆正则安全约束', () => {
    assert.deepEqual([...STATUS_BAR_STYLE_IDS], ['floral', 'poster-ginza', 'poster-vogue', 'poster-jp', 'poster-literary', 'poster']);
    for (const id of STATUS_BAR_STYLE_IDS) {
        const rep = buildStatusBarReplace(id);
        assert.ok(rep.includes('<style>') && rep.includes('<script>'), id);
        assert.ok(rep.includes('--SmartThemeBotMesBlurTintColor'), id);
        assert.ok(rep.includes(`data-sb-style="${id}"`), id);
        assert.equal(rep.split(MATCH).length, 2, id);
        assert.ok(!rep.split(MATCH).join('').includes('{{'), id);
        assert.ok(!/\$[0-9<]/.test(rep), id);
        assert.equal(rep.split('</script>').length, 2, id);
        // 酒馆渲染代码块时会对裸 HTML 实体（如 &#39;）解码，若脚本里含裸实体会破坏引号语法导致整个状态栏空白。
        const scriptBody = rep.slice(rep.indexOf('<script>') + 8, rep.lastIndexOf('</script>'));
        assert.ok(!/&(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/i.test(scriptBody), `${id}: script must not contain raw HTML entities`);
    }
});

test('欧美时尚杂志海报：支持刊头、人物切页与 CG 封面轮换', async () => {
    const sampleCgs = [
        { key: 'cg-1', src: 'data:image/png;base64,AA==', caption: 'Midnight' },
        { key: 'cg-2', src: 'data:image/png;base64,BB==', caption: 'Dawn' },
    ];
    const win = mount(rows, hero, '[igs-stat:favor|沈清辞|开心]\n[igs-stat:favor|顾长风|反感]\n', {
        style: 'poster-vogue',
        cgs: async () => sampleCgs,
        posterMeta: () => ({ title: 'VOGUE', worldview: 'modern', worldEn: 'MODERN' }),
    });
    await new Promise((r) => setTimeout(r, 20));
    const root = win.document.getElementById('igs-sb-root');
    assert.ok(root.querySelector('.pv-strip'));
    root.querySelector('[data-sb-toggle]').click();
    assert.ok(root.querySelector('.pv-poster'));
    assert.equal(root.querySelector('.pv-logo').textContent, 'VOGUE');
    assert.equal(root.querySelector('.pv-cg-idx').textContent, '01 / 02');
    root.querySelector('[data-pv-next]').click();
    assert.equal(root.querySelector('.pv-cg-idx').textContent, '02 / 02');
    root.querySelectorAll('[data-pv-char]')[1].click();
    assert.ok(root.querySelector('.pv-poster').classList.contains('is-neg'));
    assert.ok(root.querySelector('.pv-name').textContent.includes('顾长风'));
});

test('日系文艺海报：支持空气感大图、相纸留白底带、人物切换与剧照轮换', async () => {
    const sampleCgs = [
        { key: 'cg-1', src: 'data:image/png;base64,AA==', caption: '海边电车' },
        { key: 'cg-2', src: 'data:image/png;base64,BB==', caption: '暮色窗台' },
    ];
    const win = mount(rows, hero, '[igs-stat:favor|沈清辞|开心]\n[igs-stat:favor|顾长风|反感]\n', {
        style: 'poster-jp',
        cgs: async () => sampleCgs,
        posterMeta: () => ({ title: '海街纪事', worldview: 'modern', worldEn: 'MODERN' }),
    });
    await new Promise((r) => setTimeout(r, 20));
    const root = win.document.getElementById('igs-sb-root');
    assert.ok(root.querySelector('.pj-strip'));
    root.querySelector('[data-sb-toggle]').click();
    assert.ok(root.querySelector('.pj-poster'));
    assert.ok(root.querySelector('.pj-bottom'));
    assert.equal(root.querySelector('.pj-cg-idx').textContent, '01 / 02');
    root.querySelector('[data-pj-next]').click();
    assert.equal(root.querySelector('.pj-cg-idx').textContent, '02 / 02');
    root.querySelectorAll('[data-pj-char]')[1].click();
    assert.ok(root.querySelector('.pj-poster').classList.contains('is-neg'));
    assert.ok(root.querySelector('.pj-name').textContent.includes('顾长风'));
});

test('文艺海报：收起为画册书签条，展开为留白装裱大海报并支持切角色与轮换 CG', async () => {
    const sampleCgs = [
        { key: 'cg-1', src: 'data:image/png;base64,AA==', caption: '初雪重逢', favorite: true },
        { key: 'card-cover', src: 'data:image/png;base64,BB==', caption: '角色封面', favorite: false },
    ];
    const win = mount(rows, hero, '[igs-stat:favor|沈清辞|开心]\n[igs-stat:favor|顾长风|反感]\n', {
        style: 'poster',
        cgs: async () => sampleCgs,
        posterMeta: () => ({ title: '檐下雨声', worldview: 'ancient', worldEn: 'ANCIENT' }),
    });
    await new Promise((r) => setTimeout(r, 20));
    const root = win.document.getElementById('igs-sb-root');
    assert.ok(root.querySelector('.pcv-strip'));
    root.querySelector('[data-sb-toggle]').click();
    assert.ok(root.querySelector('.pcv-poster'));
    assert.ok(root.querySelector('.pcv-name').textContent.includes('沈清辞'));
    assert.ok(root.querySelector('.pcv-mast-title').textContent.includes('檐下雨声'));
    assert.equal(root.querySelector('.pcv-cg-idx').textContent, '01 / 02');
    root.querySelector('[data-pcv-next]').click();
    assert.equal(root.querySelector('.pcv-cg-idx').textContent, '02 / 02');
    const btns = root.querySelectorAll('[data-pcv-char]');
    assert.equal(btns.length, 2);
    btns[1].click();
    assert.ok(root.querySelector('.pcv-poster').classList.contains('is-neg'));
    assert.ok(root.querySelector('.pcv-name').textContent.includes('顾长风'));
    assert.ok(root.textContent.includes('1,280'));
});

test('样式切换写入 localStorage、发事件并触发正则更新', async () => {
    const store = new Map();
    const events = [];
    let list = [];
    const fakeHost = {
        localStorage: {
            getItem: (k) => (store.has(k) ? store.get(k) : null),
            setItem: (k, v) => store.set(k, String(v)),
            removeItem: (k) => store.delete(k),
        },
        CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
        dispatchEvent: (ev) => events.push(ev),
        TavernHelper: { getTavernRegexes: () => list, replaceTavernRegexes: async (next) => { list = next; } },
    };
    assert.equal(getStatusBarStyle(fakeHost), 'floral');
    assert.equal(setStatusBarStyle('poster', fakeHost), 'poster');
    assert.equal(getStatusBarStyle(fakeHost), 'poster');
    assert.equal(events.at(-1).type, POPUP_BRIDGE_TOGGLE_EVENT);
    assert.equal((await syncStatusBarRegex(true, fakeHost)).changed, true);
    assert.ok(list[0].replace_string.includes('data-sb-style="poster"'));
    assert.equal((await syncStatusBarRegex(true, fakeHost)).changed, false);
    setStatusBarStyle('floral', fakeHost);
    assert.equal((await syncStatusBarRegex(true, fakeHost)).changed, true);
    assert.ok(list[0].replace_string.includes('data-sb-style="floral"'));
});

test('新 CG 落盘时 cgsVersion 变化可触发状态栏即时拉取并更新封面', async () => {
    let rev = 1;
    let calls = 0;
    const win = mount(rows, hero, '[igs-stat:favor|沈清辞|开心]\n', {
        style: 'poster-jp',
        cgsVersion: () => rev,
        cgs: async () => {
            calls += 1;
            return rev === 1
                ? [{ key: 'old', src: 'data:image/png;base64,AA==', caption: '旧图' }]
                : [{ key: 'new-floor', src: 'data:image/png;base64,BB==', caption: '刚出的本楼 CG' }];
        },
    });
    await new Promise((r) => setTimeout(r, 25));
    const root = win.document.getElementById('igs-sb-root');
    assert.equal(calls, 1);
    assert.ok(root.querySelector('.pj-strip-hit'));
    rev = 2;
    root.querySelector('[data-sb-toggle]').click();
    await new Promise((r) => setTimeout(r, 25));
    assert.equal(calls, 2);
    assert.ok(root.querySelector('.pj-photo-note').textContent.includes('刚出的本楼 CG'));
});

test('东京时尚刊（GINZA 风）：支持手绘 G 压图、斜杠导语、人物切页与 CG 封面轮换', async () => {
    const sampleCgs = [
        { key: 'cg-1', src: 'data:image/png;base64,AA==', caption: 'Tokyo Snap' },
        { key: 'cg-2', src: 'data:image/png;base64,BB==', caption: 'Autumn Issue' },
    ];
    const win = mount(rows, hero, '[igs-stat:favor|沈清辞|开心]\n[igs-stat:favor|顾长风|反感]\n', {
        style: 'poster-ginza',
        cgs: async () => sampleCgs,
        posterMeta: () => ({ title: '东京时尚', worldview: 'modern', worldEn: 'MODERN' }),
    });
    await new Promise((r) => setTimeout(r, 20));
    const root = win.document.getElementById('igs-sb-root');
    assert.ok(root.querySelector('.pgz-strip-hit'));
    root.querySelector('[data-sb-toggle]').click();
    assert.ok(root.querySelector('.pgz-poster'));
    assert.ok(root.querySelector('.pgz-brush-g svg'));
    assert.equal(root.querySelector('.pgz-cg-idx').textContent, '01 / 02');
    root.querySelector('[data-pgz-next]').click();
    assert.equal(root.querySelector('.pgz-cg-idx').textContent, '02 / 02');
    root.querySelectorAll('[data-pgz-char]')[1].click();
    assert.ok(root.querySelector('.pgz-poster').classList.contains('is-neg'));
    assert.ok(root.querySelector('.pgz-headline').textContent.includes('顾长风'));
});

test('日系温柔文艺（无边框）：支持满出血柔暗雾海报、竖排人物名、纯汉字角色切换与 CG 轮换', async () => {
    const sampleCgs = [
        { key: 'cg-1', src: 'data:image/png;base64,AA==', caption: '雨檐初霁' },
        { key: 'cg-2', src: 'data:image/png;base64,BB==', caption: '海街暮色' },
    ];
    const win = mount(rows, hero, '[igs-stat:favor|沈清辞|开心]\n[igs-stat:favor|顾长风|反感]\n', {
        style: 'poster-literary',
        cgs: async () => sampleCgs,
        posterMeta: () => ({ title: '红莲巷的午夜来客', worldview: 'modern', worldZh: '现代都市' }),
    });
    await new Promise((r) => setTimeout(r, 20));
    const root = win.document.getElementById('igs-sb-root');
    assert.ok(root.querySelector('.plit-strip-hit'));
    root.querySelector('[data-sb-toggle]').click();
    assert.ok(root.querySelector('.plit-poster'));
    assert.ok(root.querySelector('.plit-name').textContent.includes('沈清辞'));
    assert.equal(root.querySelector('.plit-cg-idx').textContent, '01 / 02');
    root.querySelector('[data-plit-next]').click();
    assert.equal(root.querySelector('.plit-cg-idx').textContent, '02 / 02');
    root.querySelectorAll('[data-plit-char]')[1].click();
    assert.ok(root.querySelector('.plit-poster').classList.contains('is-neg'));
    assert.ok(root.querySelector('.plit-name').textContent.includes('顾长风'));
    assert.ok(root.textContent.includes('1,280'));
});

test('所有样式默认以折叠态挂载，忽略旧展开缓存且单条展开不影响后续状态栏', () => {
    const stripSelectors = {
        floral: '.d-strip',
        'poster-ginza': '.pgz-strip-hit',
        'poster-vogue': '.pv-strip',
        'poster-jp': '.pj-strip',
        'poster-literary': '.plit-strip-hit',
        poster: '.pcv-strip',
    };
    const store = new Map([['igs.statusBar.expanded', '1']]);
    const hostWin = {
        localStorage: {
            getItem: (k) => (store.has(k) ? store.get(k) : null),
            setItem: (k, v) => store.set(k, String(v)),
            removeItem: (k) => store.delete(k),
        },
        document: { documentElement: {}, body: {} },
        getComputedStyle: () => ({ getPropertyValue: () => '', fontFamily: '' }),
        frames: [],
        IGS: { stats: { favor: () => rows, hero: () => hero } },
    };
    const mountWithHost = (style) => {
        const replace = buildStatusBarReplace(style);
        const m = STATUS_BAR_FIND.match(/^\/(.*)\/([a-z]*)$/s);
        const html = '[igs-stat:favor|沈清辞|开心]\n'
            .replace(new RegExp(m[1], m[2]), (whole) => replace.split(MATCH).join(whole))
            .replace(/^[\s\S]*?```html\n/, '')
            .replace(/\n```\n$/, '');
        const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'http://localhost/' });
        const win = dom.window;
        Object.defineProperty(win, 'parent', { value: hostWin });
        [...win.document.querySelectorAll('script')].forEach((s) => win.eval(s.textContent));
        opened.push(win);
        return win;
    };
    for (const id of STATUS_BAR_STYLE_IDS) {
        const win = mountWithHost(id);
        const root = win.document.getElementById('igs-sb-root');
        assert.ok(root.querySelector(stripSelectors[id]), `${id} 应默认处于折叠态`);
        root.querySelector('[data-sb-toggle]').click();
        assert.equal(root.querySelector(stripSelectors[id]), null, `${id} 点击后应切换为展开态`);
    }
    store.delete('igs.statusBar.expanded');
    const first = mountWithHost('poster');
    first.document.querySelector('[data-sb-toggle]').click();
    assert.equal(store.has('igs.statusBar.expanded'), false);
    const second = mountWithHost('poster');
    assert.ok(second.document.querySelector('.pcv-strip'));
});
