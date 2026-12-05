import test from 'node:test';
import assert from 'node:assert/strict';
import { PROMPT_KINDS, kindArtist, normalizeArtistByKind } from '../src/generated-images/prompt-artists.js';
import { WAIT_STAGE_DEFAULTS, normalizeWaitStageSettings } from '../src/visual/igs-ui/wait-stage.js';
import { createMemoryWaitCgStore } from '../src/media/wait-cg-store.js';
import {
    WAIT_CG_SCENES,
    buildWaitCgPromptSpec,
    createWaitCgService,
    pickWaitCgCast,
    pickWaitCgScene,
    shouldGenerateWaitCg,
} from '../src/generated-images/illustration/wait-cg-service.js';
import { createWaitStageRuntime } from '../src/visual/igs-ui/wait-stage-runtime.js';

function createMiniDom() {
    class MiniEl {
        constructor(doc, tag) {
            this.ownerDocument = doc;
            this.tagName = String(tag).toLowerCase();
            this.children = [];
            this.parentNode = null;
            this.attrs = new Map();
            this.classes = new Set();
            this.listeners = new Map();
            this.hidden = false;
            this.disabled = false;
            this.title = '';
            this._text = '';
            this.classList = {
                add: (...names) => names.forEach((n) => n && this.classes.add(n)),
                remove: (...names) => names.forEach((n) => this.classes.delete(n)),
                toggle: (name, force) => {
                    const next = force === undefined ? !this.classes.has(name) : Boolean(force);
                    if (next) this.classes.add(name);
                    else this.classes.delete(name);
                    return next;
                },
                contains: (name) => this.classes.has(name),
            };
        }
        get className() { return Array.from(this.classes).join(' '); }
        set className(val) {
            this.classes = new Set(String(val || '').split(/\s+/).filter(Boolean));
        }
        get textContent() { return this._text; }
        set textContent(val) { this._text = String(val ?? ''); }
        set innerHTML(val) { this._html = String(val ?? ''); this.children = []; }
        get innerHTML() { return this._html || ''; }
        setAttribute(k, v) { this.attrs.set(k, String(v)); }
        getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
        removeAttribute(k) { this.attrs.delete(k); }
        appendChild(child) {
            if (child.parentNode) child.parentNode.removeChild(child);
            child.parentNode = this;
            this.children.push(child);
            return child;
        }
        removeChild(child) {
            const idx = this.children.indexOf(child);
            if (idx >= 0) this.children.splice(idx, 1);
            child.parentNode = null;
            return child;
        }
        addEventListener(type, fn) {
            if (!this.listeners.has(type)) this.listeners.set(type, []);
            this.listeners.get(type).push(fn);
        }
        click() {
            for (const fn of this.listeners.get('click') || []) {
                fn({ stopPropagation() {}, preventDefault() {} });
            }
        }
        querySelector(sel) {
            const matchAttr = sel.match(/^\[([^\]]+)\]$/);
            const walk = (node) => {
                for (const child of node.children) {
                    if (matchAttr && child.attrs.has(matchAttr[1])) return child;
                    if (sel.startsWith('.') && child.classes.has(sel.slice(1))) return child;
                    const deep = walk(child);
                    if (deep) return deep;
                }
                return null;
            };
            return walk(this);
        }
    }
    const document = {
        createElement: (tag) => new MiniEl(document, tag),
    };
    document.body = new MiniEl(document, 'body');
    return { document };
}

test('分区画师串包含过场等待CG并在启用时按 waitCg 生效', () => {
    assert.ok(PROMPT_KINDS.some(([id, label]) => id === 'waitCg' && label === '过场等待CG'));
    const conf = normalizeArtistByKind({
        enabled: true,
        kinds: { waitCg: { positive: 'chibi, storybook', negative: 'dark' } },
    });
    assert.deepEqual(kindArtist(conf, { imageKind: 'cg', promptKind: 'waitCg' }), {
        positive: 'chibi, storybook',
        negative: 'dark',
    });
    assert.equal(kindArtist(conf, { imageKind: 'cg' }), null);
});

test('等待过场设置默认关闭过场等待CG并正确归一化各项参数', () => {
    const def = normalizeWaitStageSettings(null);
    assert.equal(def.cgEnabled, false);
    assert.equal(def.cgPromptMode, WAIT_STAGE_DEFAULTS.cgPromptMode);
    assert.equal(def.cgFrequency, 2);
    assert.equal(def.cgMaxCount, 12);
    assert.equal(def.cgCastMode, 'auto');

    const custom = normalizeWaitStageSettings({
        cgEnabled: true,
        cgPromptMode: 'llm',
        cgFrequency: '5',
        cgMaxCount: '0',
        cgCastMode: 'pair',
    });
    assert.equal(custom.cgEnabled, true);
    assert.equal(custom.cgPromptMode, 'llm');
    assert.equal(custom.cgFrequency, 5);
    assert.equal(custom.cgMaxCount, 0);
    assert.equal(custom.cgCastMode, 'pair');
});

test('本卡番外图集按角色卡隔离且收藏图免于上限轮替删除', async () => {
    const store = createMemoryWaitCgStore();
    await store.add({ id: 'a1', cardKey: 'card:A', dataUrl: 'data:image/png;base64,1', createdAt: 100 }, { maxCount: 2 });
    await store.setFavorite('a1', true);
    await store.add({ id: 'a2', cardKey: 'card:A', dataUrl: 'data:image/png;base64,2', createdAt: 200 }, { maxCount: 2 });
    await store.add({ id: 'b1', cardKey: 'card:B', dataUrl: 'data:image/png;base64,9', createdAt: 250 }, { maxCount: 2 });
    const res = await store.add({ id: 'a3', cardKey: 'card:A', dataUrl: 'data:image/png;base64,3', createdAt: 300 }, { maxCount: 2 });

    assert.deepEqual(res.evicted, ['a2']);
    const listA = await store.listByCard('card:A');
    assert.deepEqual(listA.map((i) => i.id), ['a3', 'a1']);
    const listB = await store.listByCard('card:B');
    assert.deepEqual(listB.map((i) => i.id), ['b1']);
});

test('选角优先 user + 当前在场角色，且按世界观抽番外场景并受频率/上限控制', () => {
    const sceneAssets = {
        userCharacter: '祥子',
        characterDna: {
            祥子: { version: 2, views: { half_body: { subject: '1girl, blue hair, twin braids', negative: '' } } },
            林小雨: { version: 2, views: { half_body: { subject: '1girl, black hair, ponytail', negative: '' } } },
            路人甲: { version: 2, views: { half_body: { subject: '1boy, brown hair', negative: '' } } },
        },
        characterOutfits: {
            祥子: { 校服: { moods: {} }, 便服: { moods: {} }, 裸体: { wardrobe: '裸体', moods: {} } },
            林小雨: { 常服: { moods: {} } },
        },
        characterDefaultOutfits: {
            祥子: { version: 1, outfitName: '校服' },
            林小雨: { version: 1, outfitName: '常服' },
        },
        wardrobe: {
            校服: { prompt: 'navy blazer, white collared shirt, plaid ribbon' },
            便服: { prompt: 'cream knit cardigan, casual jeans' },
            常服: { prompt: 'pastel hoodie, denim shorts' },
        },
    };
    const cast = pickWaitCgCast({
        sceneAssets,
        presentNames: ['林小雨'],
        currentOutfits: { 祥子: '便服' },
        castMode: 'pair',
        random: () => 0,
    });
    assert.deepEqual(cast.map((c) => c.name), ['祥子', '林小雨']);
    assert.equal(cast[0].outfit, 'cream knit cardigan, casual jeans');
    assert.equal(cast[1].outfit, 'pastel hoodie, denim shorts');

    // 本楼穿裸体时自动跳过，回退到角色默认正常服装
    const safeCast = pickWaitCgCast({
        sceneAssets,
        presentNames: ['林小雨'],
        currentOutfits: { 祥子: '裸体' },
        castMode: 'auto',
        random: () => 0.9,
    });
    assert.equal(safeCast[0].outfit, 'navy blazer, white collared shirt, plaid ribbon');

    // auto 模式抽单人时（random >= 0.65）仍优先「设为 User 立绘」的主角角色
    const autoSolo = pickWaitCgCast({
        sceneAssets,
        presentNames: ['林小雨'],
        castMode: 'auto',
        random: () => 0.9,
    });
    assert.deepEqual(autoSolo.map((c) => c.name), ['祥子']);

    const ancientSolo = pickWaitCgScene('ancient', { castCount: 1, random: () => 0 });
    assert.equal(ancientSolo.mode, 'solo');
    const ancientPair = pickWaitCgScene('ancient', { castCount: 2, random: () => 0 });
    assert.equal(ancientPair.mode, 'pair');

    // 校验全量词库规模、性别/性向中性与零服装词约束
    assert.ok(WAIT_CG_SCENES.modern.length >= 30);
    const forbiddenGenderRe = /\b(1girl|1boy|2girls|2boys|girl|girls|boy|boys|man|men|woman|women|male|female|yuri|yaoi|hetero|lesbian|gay|skirt|dress|handsome)\b/i;
    const forbiddenOutfitRe = /\b(cloak|hat|jacket|sleeve|scarf|shirt|coat|uniform|kimono|robe|hanfu|suit|apron|hoodie|sweater|dress|skirt)\b/i;
    for (const [world, list] of Object.entries(WAIT_CG_SCENES)) {
        assert.ok(list.length >= 20, `${world} 词库应至少 20 条`);
        assert.ok(list.some((item) => item.mode === 'solo'), `${world} 缺少单人词条`);
        assert.ok(list.some((item) => item.mode === 'pair'), `${world} 缺少双人词条`);
        for (const item of list) {
            assert.equal(forbiddenGenderRe.test(item.tags), false, `${item.id} 不应含性别或性向限定词: ${item.tags}`);
            assert.equal(forbiddenOutfitRe.test(item.tags), false, `${item.id} 不应含服装穿戴词: ${item.tags}`);
        }
    }

    const spec = buildWaitCgPromptSpec({ worldview: 'ancient', cast, sceneTags: ancientPair.tags });
    assert.equal(spec.slot.chars.length, 2);
    assert.ok(spec.slot.chars[0].tags.includes('cream knit cardigan, casual jeans'));
    assert.ok(spec.slot.chars[1].tags.includes('pastel hoodie, denim shorts'));
    assert.ok(spec.slot.sceneUc.includes('nsfw'));

    assert.equal(shouldGenerateWaitCg({ frequency: 2, waitCount: 1, galleryCount: 0, maxCount: 12 }), true);
    assert.equal(shouldGenerateWaitCg({ frequency: 2, waitCount: 2, galleryCount: 1, maxCount: 12 }), false);
    assert.equal(shouldGenerateWaitCg({ frequency: 2, waitCount: 3, galleryCount: 1, maxCount: 12 }), true);
    assert.equal(shouldGenerateWaitCg({ frequency: 1, waitCount: 13, galleryCount: 12, maxCount: 12 }), false);
    assert.equal(shouldGenerateWaitCg({ frequency: 0, waitCount: 1, galleryCount: 0, maxCount: 12, force: false }), false);
    assert.equal(shouldGenerateWaitCg({ frequency: 0, waitCount: 1, galleryCount: 12, maxCount: 12, force: true }), true);
});

test('过场生图服务礼让正文生图、传递 waitCg 分区并在备用模型失败时静默回退内置词库', async () => {
    const store = createMemoryWaitCgStore();
    const calls = [];
    let busy = true;
    const service = createWaitCgService({
        store,
        isStoryBusy: () => busy,
        requestSecondaryText: async () => { throw new Error('timeout'); },
        getUnifiedSettings: () => ({
            bridge: {
                autoIllustration: {
                    llm: { apiKey: 'k' },
                    assets: { waitCgSize: '832x1216' },
                },
            },
        }),
        imageBackend: {
            describe: () => ({ mode: 'nai', ready: { ok: true } }),
            async generate(slot, naiSettings, meta) {
                calls.push({ slot, naiSettings, meta });
                return { ok: true, dataUrl: 'data:image/png;base64,AAA' };
            },
        },
        random: () => 0,
    });

    const skipped = await service.generate({ cardKey: 'card:X', sceneAssets: { worldview: 'fantasy' } });
    assert.equal(skipped.ok, false);
    assert.equal(skipped.reason, 'story-image-busy');

    const forced = await service.generate({
        cardKey: 'card:X',
        sceneAssets: { worldview: 'fantasy' },
        promptMode: 'llm',
        force: true,
    });
    assert.equal(forced.ok, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].meta.promptKind, 'waitCg');
    assert.equal(calls[0].meta.size, '832x1216');
    assert.equal(calls[0].naiSettings.size, '832x1216');
    assert.ok(calls[0].slot.scene.includes('slime'));
    busy = false;
});

test('备用模型现编支持酒馆当前API、剥离think思考块、过滤中文说明并放宽字数与超时', async () => {
    const store = createMemoryWaitCgStore();
    const calls = [];
    const llmCalls = [];
    const longTags = 'sunlit rooftop terrace at golden hour, warm breeze drifting through potted plants, two characters leaning close over a wooden railing, sharing chilled citrus soda and homemade snacks, gentle candid smiles, sparkling lens flare, pastel clouds stretching across the evening sky, soft painterly anime background, rich cozy atmosphere, cinematic shallow depth of field, heartwarming slice of life omake';
    const service = createWaitCgService({
        store,
        requestSecondaryText: async (req, opts) => {
            llmCalls.push({ req, opts });
            return `<think>这里先想一个现代甜日常画面，用中文思考一下。</think>\n下面是一行英文场景标签：\nScene tags: ${longTags}`;
        },
        getUnifiedSettings: () => ({
            bridge: {
                autoIllustration: {
                    // 酒馆当前 API（无 apiKey、无 endpoint）
                    llm: { source: 'tavern', apiKey: '', endpoint: '', timeoutMs: 60000 },
                    assets: { waitCgSize: '1216x832' },
                },
            },
        }),
        imageBackend: {
            describe: () => ({ mode: 'nai', ready: { ok: true } }),
            async generate(slot, naiSettings, meta) {
                calls.push({ slot, naiSettings, meta });
                return { ok: true, dataUrl: 'data:image/png;base64,BBB' };
            },
        },
        random: () => 0,
    });

    const result = await service.generate({
        cardKey: 'card:LLM',
        sceneAssets: { worldview: 'modern' },
        promptMode: 'llm',
        force: true,
    });
    assert.equal(result.ok, true);
    assert.equal(llmCalls.length, 1);
    assert.ok(llmCalls[0].req.system.includes('20-60 words'));
    assert.equal(llmCalls[0].opts.timeoutMs, 60000);
    assert.ok(llmCalls[0].opts.signal, 'should pass abort signal to secondary LLM');
    assert.equal(calls.length, 1);
    assert.ok(calls[0].slot.scene.includes('heartwarming slice of life omake'), 'should keep full long scene tags (>260 chars)');
    assert.equal(calls[0].slot.scene.includes('中文'), false);
});

test('等待舞台卡片自适应、纯看图、新图停留与旧图自动进楼逻辑正确', () => {
    const { document } = createMiniDom();
    const host = document.createElement('div');
    document.body.appendChild(host);
    let aborted = 0;

    const randSeq = [0.9, 0.0];
    let randStep = 0;
    const runtime = createWaitStageRuntime({
        doc: document,
        random: () => {
            const val = randSeq[randStep % randSeq.length];
            randStep += 1;
            return val;
        },
        timers: { setTimeout: () => 1, clearTimeout() {} },
        onCgRedraw: () => {},
        onCgToggleFavorite: () => {},
        onCgRemove: () => {},
        onCgAbort: () => { aborted += 1; },
    });

    const root = runtime.open(host, {
        settings: { enabled: true, cgEnabled: true },
    });

    // 轮播旧图（isNew: false）时回复到达自动进入下一楼
    runtime.setWaitCgState({
        items: [
            { id: 'c1', dataUrl: 'data:image/png;base64,111', favorite: false },
            { id: 'c2', dataUrl: 'data:image/png;base64,222', favorite: true },
            { id: 'c3', dataUrl: 'data:image/png;base64,333', favorite: false },
        ],
        currentId: 'c1',
        busy: false,
        isNew: false,
    });
    assert.equal(root.classList.contains('has-cg'), true);
    assert.equal(root.querySelector('.igs-ws-cg-card').classList.contains('is-empty'), false);
    assert.equal(root.querySelector('[data-igs-waitcg-switch]').textContent, '换一张');
    assert.equal(root.querySelector('[data-igs-waitcg-redraw]').textContent, '再画一张');

    // 点击「换一张」从除当前图外的候选中随机挑选（random=0.9 跳过 c2 直接抽中 c3；再点 random=0.0 抽中 c1）
    const cardImg = root.querySelector('.igs-ws-cg-card').children.find((node) => String(node.tagName || '').toLowerCase() === 'img');
    root.querySelector('[data-igs-waitcg-switch]').click();
    assert.equal(cardImg.getAttribute('src'), 'data:image/png;base64,333');
    root.querySelector('[data-igs-waitcg-switch]').click();
    assert.equal(cardImg.getAttribute('src'), 'data:image/png;base64,111');

    // 纯看图切换
    root.querySelector('[data-igs-waitstage-pure]').click();
    assert.equal(root.classList.contains('is-pure'), true);

    // 轮播旧图：replyArrived 返回 true（自动切楼）
    assert.equal(runtime.replyArrived({}), true);
    assert.ok(aborted >= 1);

    // 重新打开，本轮新画了一张图（isNew: true）：replyArrived 返回 false 并亮起「加载下一楼」
    const root2 = runtime.open(host, {
        settings: { enabled: true, cgEnabled: true },
    });
    runtime.setWaitCgState({
        items: [{ id: 'c3', dataUrl: 'data:image/png;base64,333', favorite: false }],
        currentId: 'c3',
        busy: false,
        isNew: true,
    });
    assert.equal(runtime.replyArrived({}), false);
    const nextBtn = root2.querySelector('[data-igs-waitstage-next]');
    assert.equal(nextBtn.hidden, false);
    assert.equal(nextBtn.textContent, '加载下一楼');

    runtime.dispose();
});
