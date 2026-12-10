import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';

import { WORLDVIEWS } from '../src/scene/worldview.js';
import { extractInlineSceneMap, readSceneMapLayout } from '../src/scene/scene-map-layout.js';
import { stripMarkerDirectives } from '../src/scene/directive-tags.js';
import { getSceneWorldviewTheme, resolveSceneMapWorldview } from '../src/visual/map-gen/scene-map-themes.js';
import { classifySceneArchetype, generateNearSceneLayout } from '../src/visual/map-gen/scene-map-architect.js';
import { dressCheckedSceneMap } from '../src/visual/map-gen/scene-map-dresser.js';
import { SCENE_MAP_EXAMPLES, SCENE_WORLDVIEW_SHOWCASES } from '../fixtures/record-pages/fixtures/scene-map.fixture.js';
import { createMapPanelController } from '../src/visual/igs-ui/map-panel.js';
import { applyDelta, checkMap, coerceDelta, coerceMap, ensureCheckedSceneMap } from '../src/scene/scene-map-validate.js';
import { createSceneMapRuntime } from '../src/core/scene-map-runtime.js';
import { normalizeBridgeConfig } from '../src/visual/igs-ui/settings-host-normalize.js';
import { getPageTemplate } from '../src/visual/igs-ui/settings-tabs.js';
import { SCENE_MAP_CREDIT } from '../src/scene/scene-map-settings.js';

const ARCHETYPES = [
    'waterfront_street', 'bookstore', 'cafe', 'classroom', 'guild',
    'bedroom', 'bridge_command', 'lab', 'ward', 'temple',
    'station', 'plaza', 'park', 'camp', 'street',
];

test('八大世界观 × 15 类空间原型（含镜像变体）均通过严格多边形校验、自动补景与角色站位落盘', () => {
    const roster = [
        { name: '你', side: 'player' },
        { name: '角色甲', side: 'ally' },
        { name: '角色乙', side: 'ally' },
        { name: '灰狼刺客', side: 'foe' },
    ];
    for (const entry of WORLDVIEWS) {
        const worldview = entry.id;
        const theme = getSceneWorldviewTheme(worldview);
        assert.equal(theme.id, worldview);
        for (const archetype of ARCHETYPES) {
            for (const salt of [0, 1]) {
                const { layout } = generateNearSceneLayout({
                    name: `${theme.label}-${archetype}`,
                    description: '测试近景平面生成。',
                    worldview,
                    archetype,
                    salt,
                    seedKey: `test:${worldview}:${archetype}`,
                });
                const checked = readSceneMapLayout(layout);
                assert.equal(checked.status, 'ready', `failed validation: ${worldview} / ${archetype} / salt=${salt}`);

                const poly = ensureCheckedSceneMap({ ...checked.layout, name: `${theme.label}-${archetype}` }, {
                    roster,
                    hero: '你',
                    placeName: `${theme.label}-${archetype}`,
                    fillMissingRoster: true,
                });
                assert.ok(poly && poly.map.areas.length > 0, `polygon conversion failed: ${worldview} / ${archetype}`);
                assert.equal(poly.map.actors.length, 4);

                const dressed = dressCheckedSceneMap(poly, { worldview, placeKey: `k:${worldview}:${archetype}:${salt}` });
                assert.ok(dressed.map.features.length >= poly.map.features.length);
            }
        }
    }
});

test('兼容原版地点表 JSON、四方世界 SceneMap、内联指令及剧情旁白动态注入', () => {
    for (const ex of Object.values(SCENE_MAP_EXAMPLES)) {
        assert.equal(readSceneMapLayout(ex.layout).status, 'ready');
    }
    for (const sc of Object.values(SCENE_WORLDVIEW_SHOWCASES)) {
        assert.equal(readSceneMapLayout(sc.layout).status, 'ready');
        const { layout } = generateNearSceneLayout(sc);
        assert.equal(readSceneMapLayout(layout).status, 'ready');
    }

    const sifangSample = {
        place: { id: 'inn', name: '竹溪酒肆', kind: 'building', cover: 'indoor', grid: { w: 16, h: 12 } },
        areas: [{ id: 'hall', name: '前堂', floor: 'wood', shape: [[1, 1], [15, 1], [15, 11], [1, 11]] }],
        openings: [{ id: 'd1', type: 'double_door', at: [7, 11], width: 2, state: 'open' }, { id: 'w1', type: 'window', at: [3, 1], width: 2 }],
        features: [{ id: 'f1', type: 'counter', at: [4, 3], size: [5, 1], facing: 's', label: '掌柜台' }],
        actors: [{ id: 'a1', name: '沈青', side: 'npc', at: [6, 6] }],
        notes: [{ id: 'n1', text: '热茶刚沏好', at: [9, 6] }],
    };
    const converted = readSceneMapLayout(sifangSample);
    assert.equal(converted.status, 'ready');
    assert.equal(converted.layout.doors.length, 1);
    assert.equal(converted.layout.props[0].type, 'counter');

    const rawMsg = '风雪渐紧。\n<SceneMap>{"columns":10,"rows":8,"ground":"wood","walls":[[0,0,10,0],[0,0,0,8],[10,0,10,8],[0,8,10,8]]}</SceneMap>\n你推开了门。';
    const inlineRes = extractInlineSceneMap(rawMsg);
    assert.equal(inlineRes.status, 'ready');
    assert.equal(inlineRes.layout.columns, 10);
    assert.equal(stripMarkerDirectives(rawMsg).includes('SceneMap'), false);

    // 剧情旁白提及留声机与大门紧锁时，局部生成平面动态反映物件与门锁状态
    const dynamic = generateNearSceneLayout({
        name: '山腰木屋',
        description: '角落里的留声机仍在沙哑转动，后门紧锁着，桌旁还放着一口宝箱。',
        worldview: 'taisho',
        seedKey: 'story:cabin',
    });
    assert.equal(readSceneMapLayout(dynamic.layout).status, 'ready');
    assert.ok(dynamic.layout.props.some(p => p.type === 'gramophone' || p.type === 'chest'));
    assert.ok(dynamic.layout.doors.some(d => d.state === 'locked'));

    assert.equal(readSceneMapLayout('').status, 'empty');
    assert.equal(readSceneMapLayout('{"columns":99}').status, 'invalid');
    assert.equal(classifySceneArchetype('临河街道', '沿河的老街'), 'waterfront_street');
    assert.equal(resolveSceneMapWorldview({ worldview: '', texts: ['全息星港主控舰桥'] }), 'scifi');
});

test('点击地图默认进入大地图，支持显式进入近景地图与一键往返切换', () => {
    const dom = new JSDOM('<!doctype html><html><body><div id="overlay"><div id="igs-db-layer"></div></div></body></html>', { url: 'http://localhost/' });
    const doc = dom.window.document;
    const sheet = {
        uid: 'sheet_map_1',
        name: '江南州府地图',
        content: [
            ['地点ID', '上级地点ID', '名称', 'x', 'y', '说明', '角色', '排序', '地图底图', '场景布局'],
            ['p_1', '', '听雨轩客栈', '0.4', '0.5', '临水古风酒肆。', '沈青', '1', '', ''],
            ['p_2', '', '竹林书院', '0.7', '0.3', '山腰讲堂。', '苏婉', '2', '', ''],
        ],
    };
    const fakeGlobal = {
        localStorage: dom.window.localStorage,
        AutoCardUpdaterAPI: {
            exportTableAsJson: () => ({ [sheet.uid]: sheet }),
            registerTableUpdateCallback() {},
            unregisterTableUpdateCallback() {},
        },
    };
    const map = createMapPanelController(doc, fakeGlobal, async () => ({ ok: true }), { getChatId: () => 'test-chat' });
    const overlay = doc.getElementById('overlay');
    const res = map.open(overlay, { _worldview: 'ancient' }, '听雨轩客栈', '黄昏', '小雨', {
        present: ['陆十三'],
        foes: ['黑衣刀客'],
        narration: '窗外细雨绵绵，堂内烛火摇曳。',
    });
    assert.equal(res.ok, true);

    // 默认优先进入大地图，右上角提供显式「近景地图」按钮
    assert.equal(doc.querySelector('.igs-scene-page'), null);
    assert.ok(doc.querySelector('.igs-map-viewport'));
    const nearEntry = doc.querySelector('[data-map-act="scene-view"]');
    assert.ok(nearEntry);
    assert.match(nearEntry.textContent, /近景地图/);

    // 点击「近景地图」切入当前场所平面图
    nearEntry.click();
    assert.ok(doc.querySelector('.igs-scene-page'));
    const hudText = doc.querySelector('.igs-scene-hud').textContent;
    assert.match(hudText, /听雨轩客栈/);
    assert.match(hudText, /江南州府地图/);
    assert.match(hudText, /陆十三/);
    assert.match(hudText, /黑衣刀客/);
    assert.match(hudText, /沈青/);
    assert.equal(doc.querySelector('[data-scene-act="sibling"]'), null);
    assert.equal(doc.querySelector('[data-scene-act="mode"]'), null);
    assert.ok(doc.querySelectorAll('.igs-scene-cast-item').length >= 4);
    assert.ok(doc.querySelector('[data-scene-scale-text]').textContent.includes('尺'));

    // 点击右上角「大地图」返回大地图视图
    const bigMapBtn = doc.querySelector('[data-map-act="places-view"]');
    assert.ok(bigMapBtn);
    assert.match(bigMapBtn.textContent, /大地图/);
    bigMapBtn.click();
    assert.equal(doc.querySelector('.igs-scene-page'), null);
    assert.ok(doc.querySelector('.igs-map-viewport'));
    map.dispose();

    // 当偏好配置 defaultView='scene' 时，支持直接进入近景地图
    const noTableMap = createMapPanelController(doc, { localStorage: dom.window.localStorage }, async () => ({ ok: true }), { getChatId: () => 'live-chat' });
    noTableMap.open(overlay, { _worldview: 'modern', defaultView: 'scene' }, '深夜便利店', '深夜', '晴', {
        present: ['林夏'],
        narration: '冷柜嗡嗡作响，收银台旁摆着关东煮。',
    });
    assert.ok(doc.querySelector('.igs-scene-page'));
    assert.match(doc.querySelector('.igs-scene-plaque-title').textContent, /深夜便利店/);
    assert.equal(doc.querySelector('[data-scene-places-btn]').hidden, false);
    noTableMap.dispose();
});

test('四方世界多边形 SceneMap 几何校验、自动架桥连通与增量 SceneDelta 演进', () => {
    const raw = coerceMap({
        place: { id: 'teahouse', name: '云栖茶寮', kind: 'building', cover: 'indoor', grid: { w: 16, h: 12 } },
        areas: [
            { id: 'front', name: '前厅', floor: 'wood', shape: [[1, 1], [9, 1], [9, 8], [1, 8]] },
            { id: 'back', name: '内室', floor: 'tatami', hidden: true, shape: [[9, 2], [15, 2], [15, 8], [9, 8]] },
        ],
        openings: [
            { id: 'd_in', type: 'door', at: [9, 4], width: 1, state: 'closed' },
            { id: 'd_out', type: 'double_door', at: [4, 8], width: 2, state: 'open' },
            { id: 'w_north', type: 'window', at: [3, 1], width: 2 },
        ],
        features: [
            { id: 'f_bar', type: 'counter', area: 'front', at: [2, 2], size: [4, 1], facing: 's', label: '煮茶台' },
            { id: 'f_tbl', type: 'table_square', area: 'front', at: [5, 5], size: [1, 1] },
            { id: 'f_chr', type: 'chair', area: 'front', at: [5, 6], size: [1, 1], facing: 'n' },
        ],
        actors: [
            { id: 'a_pc', name: '你', side: 'pc', area: 'front', sit: 'f_chr' },
            { id: 'a_npc', name: '苏茗', side: 'npc', area: 'front', near: 'f_bar' },
        ],
        notes: [{ id: 'n_tea', area: 'front', at: [3, 3], text: '炭火正沸' }],
    });
    const checked1 = checkMap(raw.map);
    assert.equal(checked1.ok, true, checked1.errors?.join('; '));
    assert.equal(checked1.map.areas.find(a => a.id === 'back').hidden, true);
    assert.deepEqual(checked1.map.actors.find(a => a.name === '你').at, [5, 6]);

    // 增量更新：揭开内室（reveal）、打开内门、角色移步内室并新增朱批
    const delta = coerceDelta({
        scene_changed: false,
        reveal: ['back'],
        openings: [{ id: 'd_in', at: [9, 4], width: 1, state: 'open' }],
        actors: [{ name: '苏茗', area: 'back', at: [11, 5] }],
        notes_add: [{ area: 'back', at: [12, 4], text: '案上密信未封' }],
    });
    const merged = applyDelta(checked1.map, delta.delta);
    const checked2 = checkMap(merged);
    assert.equal(checked2.ok, true, checked2.errors?.join('; '));
    assert.equal(checked2.map.areas.find(a => a.id === 'back').hidden, false);
    assert.equal(checked2.map.openings.find(o => o.id === 'd_in').state, 'open');
    assert.deepEqual(checked2.map.actors.find(a => a.name === '苏茗').at, [11, 5]);
    assert.ok(checked2.map.notes.some(n => n.text === '案上密信未封'));
});

test('副模型实时测绘运行时：auto 模式每轮回复自动 full/delta 更新并写入地点表，on-demand 模式点开地图按需测绘', async () => {
    const dom = new JSDOM('<!doctype html><html><body><div id="overlay"><div id="igs-db-layer"></div></div></body></html>', { url: 'http://localhost/' });
    const doc = dom.window.document;

    const sheet = {
        uid: 'sheet_places',
        name: '地点表',
        content: [
            ['地点ID', '上级地点ID', '名称', 'x', 'y', '说明', '角色', '排序', '地图底图', '场景布局'],
            ['loc_1', '', '临安城门', '0.25', '0.50', '宏伟石砌城门。', '守卫', '1', '', ''],
        ],
    };
    const tableCbs = new Set();
    const fakeApi = {
        exportTableAsJson: () => ({ [sheet.uid]: sheet }),
        registerTableUpdateCallback(cb) { tableCbs.add(cb); },
        unregisterTableUpdateCallback(cb) { tableCbs.delete(cb); },
        insertRow(_tableName, data) {
            const headers = sheet.content[0];
            const row = headers.map(h => String(data[h] ?? ''));
            sheet.content.push(row);
            tableCbs.forEach(cb => cb());
            return true;
        },
        updateCell(_tableName, rowIndex, colName, value) {
            const colIdx = sheet.content[0].indexOf(colName);
            if (colIdx >= 0 && sheet.content[rowIndex]) {
                sheet.content[rowIndex][colIdx] = String(value ?? '');
                tableCbs.forEach(cb => cb());
            }
            return true;
        },
    };

    const chatMessages = [];
    const fakeGlobal = {
        localStorage: dom.window.localStorage,
        AutoCardUpdaterAPI: fakeApi,
        SillyTavern: {
            getContext: () => ({
                chatId: 'scribe-chat-1',
                name1: '旅人',
                name2: '沈青',
                chat: chatMessages,
            }),
        },
    };

    let floorListener = null;
    const fakeMessageHost = {
        onImageFloorReady(fn) { floorListener = fn; return () => { floorListener = null; }; },
        on() { return () => {}; },
    };

    const llmCalls = [];
    const fakeSecondaryLlm = {
        async request(req) {
            llmCalls.push(req);
            const userPrompt = String(req?.user || '');
            if (userPrompt.includes('同地增量变化') || userPrompt.includes('已存地图 JSON')) {
                if (userPrompt.includes('朔北驿站')) {
                    return JSON.stringify({ scene_changed: true });
                }
                return JSON.stringify({
                    scene_changed: false,
                    reveal: ['back_yard'],
                    openings: [{ id: 'd_yard', at: [9, 5], width: 1, state: 'open' }],
                    notes_add: [{ area: 'back_yard', at: [11, 5], text: '石阶湿滑' }],
                });
            }
            if (userPrompt.includes('朔北驿站')) {
                return JSON.stringify({
                    place: { id: 'post', name: '朔北驿站', kind: 'building', cover: 'mixed', grid: { w: 14, h: 10 } },
                    areas: [{ id: 'hall', name: '驿馆正堂', floor: 'stone', shape: [[1, 1], [13, 1], [13, 9], [1, 9]] }],
                    openings: [{ id: 'd1', type: 'double_door', at: [6, 9], width: 2, state: 'open' }],
                    features: [{ id: 'f1', type: 'hearth', area: 'hall', at: [6, 2], size: [2, 1], facing: 's', label: '炭火炕炉' }],
                    actors: [
                        { id: 'pc', name: '旅人', side: 'pc', area: 'hall', at: [6, 5] },
                        { id: 'npc', name: '沈青', side: 'npc', area: 'hall', near: 'f1' },
                    ],
                    notes: [{ id: 'n1', area: 'hall', at: [8, 4], text: '塞外风紧' }],
                });
            }
            return JSON.stringify({
                place: { id: 'teahouse', name: '云栖茶寮', kind: 'building', cover: 'mixed', grid: { w: 16, h: 10 } },
                areas: [
                    { id: 'hall', name: '茶寮前堂', floor: 'wood', shape: [[1, 1], [9, 1], [9, 9], [1, 9]] },
                    { id: 'back_yard', name: '竹影后院', floor: 'flagstone', hidden: true, cover: 'outdoor', shape: [[9, 2], [15, 2], [15, 8], [9, 8]] },
                ],
                openings: [
                    { id: 'd_main', type: 'double_door', at: [4, 9], width: 2, state: 'open' },
                    { id: 'd_yard', type: 'door', at: [9, 5], width: 1, state: 'closed' },
                ],
                features: [
                    { id: 'f_cnt', type: 'counter', area: 'hall', at: [2, 2], size: [4, 1], facing: 's', label: '紫砂茶案' },
                ],
                actors: [
                    { id: 'pc', name: '旅人', side: 'pc', area: 'hall', at: [5, 6] },
                    { id: 'npc_shen', name: '沈青', side: 'npc', area: 'hall', near: 'f_cnt' },
                ],
                notes: [{ id: 'n1', area: 'hall', at: [4, 4], text: '新焙龙井清香' }],
            });
        },
    };

    // 默认配置下（mode='off'，autoAddPlace=false）：零模型请求、零数据库写表，且大地图可凭本地足迹自动展示新抵达地点！
    let modeState = {};
    const runtime = createSceneMapRuntime({
        global: fakeGlobal,
        messageHost: fakeMessageHost,
        secondaryLlm: fakeSecondaryLlm,
        readSettings: () => modeState,
        readWorldview: () => 'ancient',
        saveModeSetting: next => { modeState = { ...modeState, ...next }; },
    });

    const waitIdle = async () => {
        for (let i = 0; i < 40; i++) {
            await new Promise(r => setTimeout(r, 15));
            if (!runtime.getStatus().busy) break;
        }
    };

    chatMessages.push({
        mes: '[igs-scene:河湾古渡口|清晨|薄雾||沈青]\n薄雾漫过渡口栈桥。',
        swipes: ['[igs-scene:河湾古渡口|清晨|薄雾||沈青]\n薄雾漫过渡口栈桥。'],
        swipe_id: 0,
    });
    floorListener(0, { text: chatMessages[0].mes });
    await new Promise(r => setTimeout(r, 25));
    assert.equal(llmCalls.length, 0, '默认 off 模式下后台绝不消耗模型额度');
    assert.equal(sheet.content.length, 2, '默认 autoAddPlace=false 绝不改写用户数据库表');

    const overlay = doc.getElementById('overlay');
    const mapCtrl = createMapPanelController(doc, fakeGlobal, async () => ({ ok: true }), {
        getChatId: () => 'scribe-chat-1',
        sceneMapRuntime: runtime,
    });
    mapCtrl.open(overlay, { _worldview: 'ancient' }, '河湾古渡口', '清晨', '薄雾');
    assert.ok(doc.querySelector('[data-map-act="scene-view"]'), '默认打开大地图并提供显式「近景地图」入口');
    doc.querySelector('[data-map-act="scene-view"]').click();
    assert.ok(doc.querySelector('.igs-scene-page'), '切入近景地图后即时以离线建筑推演器呈现手绘平面');
    assert.equal(llmCalls.length, 0, 'off 模式下切入近景地图依然零模型请求');
    mapCtrl.close();

    // 玩家主动开启 auto 模式与 autoAddPlace：自动走 full/delta 测绘，插入轻量地点行且绝不向「场景布局」列写入 JSON
    modeState = { mode: 'auto', route: 'llm', llmProfile: '', autoAddPlace: true };

    chatMessages.push({
        mes: '[igs-scene:云栖茶寮|午后|微雨||沈青]\n雨丝斜织，你与沈青步入云栖茶寮前堂，后院木门虚掩。',
        swipes: ['[igs-scene:云栖茶寮|午后|微雨||沈青]\n雨丝斜织，你与沈青步入云栖茶寮前堂，后院木门虚掩。'],
        swipe_id: 0,
    });
    floorListener(1, { text: chatMessages[1].mes });
    await waitIdle();

    assert.equal(llmCalls.length, 1);
    assert.equal(sheet.content.length, 3, '开启 autoAddPlace 后新地点「云栖茶寮」写入地点表基础行');
    assert.equal(sheet.content[2][2], '云栖茶寮');
    assert.ok(Number(sheet.content[2][3]) > 0 && Number(sheet.content[2][4]) > 0, '自动分配有效大地图坐标');
    assert.equal(sheet.content[2][9], '', '绝不向数据库「场景布局」单元格写入大段 JSON，避免世界书上下文膨胀');
    const snap1 = runtime.getStoredMap('云栖茶寮');
    assert.equal(snap1.map.areas.find(a => a.id === 'back_yard').hidden, true);

    // 同地第 2 轮回复：自动走 delta 增量更新，不重复插入地点行！
    chatMessages.push({
        mes: '[igs-scene:云栖茶寮|午后|微雨||沈青]\n沈青推开后门，竹影后院豁然开朗。',
        swipes: ['[igs-scene:云栖茶寮|午后|微雨||沈青]\n沈青推开后门，竹影后院豁然开朗。'],
        swipe_id: 0,
    });
    floorListener(2, { text: chatMessages[2].mes });
    await waitIdle();

    assert.equal(llmCalls.length, 2);
    assert.equal(sheet.content.length, 3, '同地增量更新不应重复插入地点行');
    const snap2 = runtime.getStoredMap('云栖茶寮');
    assert.equal(snap2.map.areas.find(a => a.id === 'back_yard').hidden, false, '增量更新成功揭开后院');

    // 切换为「仅点开近景地图时按需绘制（on-demand）」省额度模式
    await runtime.setMode('on-demand');
    assert.equal(runtime.getStatus().mode, 'on-demand');

    chatMessages.push({
        mes: '[场景: 朔北驿站][时间: 深夜][天气: 风雪]\n数日跋涉，你们抵达风雪呼啸的朔北驿站。',
        swipes: ['[场景: 朔北驿站][时间: 深夜][天气: 风雪]\n数日跋涉，你们抵达风雪呼啸的朔北驿站。'],
        swipe_id: 0,
    });
    floorListener(3, { text: chatMessages[3].mes });
    await new Promise(r => setTimeout(r, 30));
    assert.equal(llmCalls.length, 2, 'on-demand 模式下后台不应消耗副模型额度');
    assert.equal(sheet.content.length, 4, '开启 autoAddPlace 时仍收录新抵达的朔北驿站基础行');
    assert.equal(sheet.content[3][2], '朔北驿站');

    // 先打开大地图依然零调用，点击进入「近景地图」后才按需触发测绘！
    mapCtrl.open(overlay, { _worldview: 'ancient' }, '朔北驿站', '深夜', '风雪', {
        present: ['沈青'],
        narration: '数日跋涉，你们抵达风雪呼啸的朔北驿站。',
    });
    assert.equal(llmCalls.length, 2, '仅打开大地图不消耗副模型额度');
    doc.querySelector('[data-map-act="scene-view"]').click();
    await waitIdle();
    assert.equal(llmCalls.length, 3, '显式进入近景地图后触发按需测绘');
    assert.ok(runtime.getStoredMap('朔北驿站')?.map?.areas?.some(a => a.name === '驿馆正堂'));

    // 工具栏支持三态切换（按需测绘 -> 自动测绘 -> 测绘已关）
    const toggleBtn = doc.querySelector('[data-scene-act="toggle-scribe-mode"]');
    assert.ok(toggleBtn);
    assert.match(toggleBtn.textContent, /按需测绘/);
    toggleBtn.click();
    await new Promise(r => setTimeout(r, 15));
    assert.equal(runtime.getStatus().mode, 'auto');

    mapCtrl.dispose();
    runtime.destroy();
});

test('设置面板归一化：默认关闭副模型与自动写表、默认进大地图，并展示四方世界原作者授权署名', () => {
    const cfg = normalizeBridgeConfig({
        sceneMap: { defaultView: 'scene', mode: 'on-demand', route: 'tavern', llmProfile: 'p_fast', autoAddPlace: true },
    });
    assert.equal(cfg.sceneMap.defaultView, 'scene');
    assert.equal(cfg.sceneMap.mode, 'on-demand');
    assert.equal(cfg.sceneMap.route, 'tavern');
    assert.equal(cfg.sceneMap.llmProfile, 'p_fast');
    assert.equal(cfg.sceneMap.autoAddPlace, true);

    const defCfg = normalizeBridgeConfig({});
    assert.equal(defCfg.sceneMap.defaultView, 'places');
    assert.equal(defCfg.sceneMap.mode, 'off');
    assert.equal(defCfg.sceneMap.autoAddPlace, false);

    assert.match(SCENE_MAP_CREDIT, /@Elainades/);
    assert.match(SCENE_MAP_CREDIT, /授权移植/);

    const llmTpl = getPageTemplate('llm');
    assert.match(llmTpl, /近景地图实时测绘/);
    assert.match(llmTpl, /sceneMapDefaultViewField/);
    assert.match(llmTpl, /sceneMapModeField/);
    assert.match(llmTpl, /sceneMapAutoAddField/);
    assert.match(llmTpl, /sceneMapCredit/);
});

test('真实酒馆第41楼回归：单轮仅1次调用（插图写回不重发）、自动合并误拆layers且完整展示雷克斯与琉璃/阿库娅/黑贞4人', async () => {
    const dom = new JSDOM('<!doctype html><html><body><div id="overlay"><div id="igs-db-layer"></div></div></body></html>', { url: 'http://localhost/' });
    const doc = dom.window.document;

    const floor41BeforeImg = [
        '（第41楼）',
        '<tucao>顺着沟通检定成功收束回早饭日常。</tucao>',
        '### 【 封印历500年03月01日 周一 08:14 】',
        '[igs-scene:公会街拐角老橡树露天木桌区域|早晨|多云||琉璃,阿库娅,黑贞]',
        '老橡树宽大的树冠挡住了头顶大半片薄云，树阴里的空气带着清晨微凉的草木气。',
        '[igs-char:雷克斯|平静|蓝金轻装|不管传单上写的是真是假，我都陪你一起把真相弄清楚。]',
        '[igs-char:琉璃|喜悦|白底冰蓝披风裙|嗯，听你的。不管真的假的，我都跟你一起看。]',
        '[igs-char:阿库娅|不满|水色祭司袍|我才没想偷吃呢！快点分走！]',
        '[igs-char:黑贞|冷淡|黑铁龙纹战甲|铜币刚好找齐，五枚在桌角压着。]',
        '<UpdateVariable><JSONPatch>[{"op":"replace","path":"/在场","value":{"琉璃":{"身份":"伙伴"},"阿库娅":{"身份":"神官"},"黑贞":{"身份":"剑士"}}}]</JSONPatch></UpdateVariable>',
        '<options>>选项一：吹汤</options>',
        '<StatusPlaceHolderImpl/>',
    ].join('\n');

    const floor41AfterImg = floor41BeforeImg.replace(
        '树阴里的空气带着清晨微凉的草木气。',
        '树阴里的空气带着清晨微凉的草木气。\n[igs-img:1]\n[igs-img:2]',
    );

    // 复现真实副模型输出：误把 guild_house 与 corner_yard 拆成两个 layer 且互填了 open_to
    const realModelJson = {
        place: { name: '公会街拐角老橡树露台', kind: 'guild', cover: 'outdoor', grid: { w: 16, h: 9 } },
        layers: [{ id: 'layer_street', name: '公会街' }, { id: 'layer_guild', name: '公会所' }],
        areas: [
            { id: 'guild_house', name: '公会所前厅', layer: 'layer_guild', floor: 'wood', cover: 'indoor', elev: 0, shape: [[1, 1], [10, 1], [10, 7], [1, 7]], label: true, open_to: ['corner_yard'], hidden: false },
            { id: 'corner_yard', name: '老橡树露台', layer: 'layer_street', floor: 'cobble', cover: 'outdoor', elev: 0, shape: [[10, 1], [16, 1], [16, 9], [6, 9], [6, 7], [10, 7]], label: true, open_to: ['guild_house'], hidden: false },
        ],
        walls: [],
        openings: [
            { id: 'd_guild_main', type: 'door', at: [10, 3], width: 1, state: 'open', between: ['guild_house', 'corner_yard'], hidden: false },
            { id: 'd_guild_side', type: 'door', at: [8, 7], width: 1, state: 'open', between: ['guild_house', 'corner_yard'], hidden: false },
            { id: 'w_guild_north', type: 'window', at: [2, 1], width: 2, state: 'closed', between: ['guild_house', 'outside'], hidden: false },
            { id: 'gate_yard_south', type: 'gate', at: [11, 9], width: 2, state: 'open', between: ['corner_yard', 'outside'], hidden: false },
        ],
        features: [
            { id: 'f_board_yard', type: 'notice_board', at: [10, 1], size: [1, 1], facing: 'e', against: 'w', area: 'corner_yard', label: '委托板', hidden: false },
            { id: 'f_tree_oak', type: 'tree', at: [13, 5], size: [2, 2], facing: 'w', against: 'none', area: 'corner_yard', label: '老橡树', hidden: false },
            { id: 'f_table_yard', type: 'table_long', at: [11, 4], size: [3, 1], facing: 's', against: 'none', area: 'corner_yard', label: '露台木桌', hidden: false },
            { id: 'f_bench_yard_n', type: 'bench', at: [11, 3], size: [3, 1], facing: 's', against: 'none', area: 'corner_yard', label: '木凳', hidden: false },
            { id: 'f_bench_yard_s', type: 'bench', at: [11, 5], size: [2, 1], facing: 'n', against: 'none', area: 'corner_yard', label: '木凳', hidden: false },
        ],
        lights: [],
        actors: [
            { name: '雷克斯', at: [13, 5], near: 'f_table_yard', facing: 'w', look_at: '琉璃', pose: 'stand', side: 'player', hidden: false, area: 'corner_yard' },
            { name: '琉璃', at: [14, 4], near: 'f_table_yard', facing: 'w', look_at: 'f_table_yard', pose: 'stand', side: 'ally', hidden: false, area: 'corner_yard' },
            { name: '阿库娅', at: [12, 5], near: 'f_bench_yard_s', facing: 'n', look_at: 'f_table_yard', pose: 'sit', side: 'ally', hidden: false, area: 'corner_yard' },
            { name: '黑贞', at: [11, 5], near: 'f_bench_yard_s', facing: 'e', look_at: '雷克斯', pose: 'sit', side: 'ally', hidden: false, area: 'corner_yard' },
        ],
        notes: [{ text: '铜币压在桌角', at: [11, 4], area: 'corner_yard', hidden: false }],
    };

    const chatMessages = [
        { is_user: true, mes: '正面回应琉璃的猜测。\n以上是用户的本轮输入，以下act是各角色们的行动和台词：\n<act>### 琉璃\n长篇脚本</act>' },
        { mes: floor41BeforeImg, swipes: [floor41BeforeImg], swipe_id: 0 },
    ];
    let floorListener = null;
    const llmCalls = [];
    const fakeGlobal = {
        localStorage: dom.window.localStorage,
        SillyTavern: {
            getContext: () => ({ chatId: 'luker-chat-41', name1: '雷克斯', name2: '小此', chat: chatMessages }),
        },
    };
    const runtime = createSceneMapRuntime({
        global: fakeGlobal,
        messageHost: {
            onImageFloorReady(fn) { floorListener = fn; return () => {}; },
            on() { return () => {}; },
        },
        secondaryLlm: {
            async request(req) {
                llmCalls.push(req);
                return JSON.stringify(realModelJson);
            },
        },
        readSettings: () => ({ mode: 'auto', route: 'llm', llmProfile: '', autoAddPlace: true }),
        readWorldview: () => 'fantasy',
    });

    // 1) 正文生成结束触发测绘
    floorListener(1, { text: floor41BeforeImg });
    for (let i = 0; i < 30 && runtime.getStatus().busy; i++) await new Promise(r => setTimeout(r, 15));

    assert.equal(llmCalls.length, 1, '单轮应仅发起 1 次模型调用，不触发多余重试');
    assert.equal(llmCalls[0].user.includes('<tucao>'), false, '提示词已剥离 <tucao>');
    assert.equal(llmCalls[0].user.includes('<UpdateVariable>'), false, '提示词已剥离 <UpdateVariable>');
    assert.equal(llmCalls[0].user.includes('<options>'), false, '提示词已剥离 <options>');
    assert.equal(llmCalls[0].user.includes('<act>'), false, '提示词已剥离玩家消息尾随 <act>');
    assert.match(llmCalls[0].user, /琉璃｜ally/);
    assert.match(llmCalls[0].user, /阿库娅｜ally/);
    assert.match(llmCalls[0].user, /黑贞｜ally/);

    // 2) 自动插图随后写回 [igs-img:1] [igs-img:2] 再次触发 onImageFloorReady -> 不应重复调用副模型！
    chatMessages[1].mes = floor41AfterImg;
    chatMessages[1].swipes[0] = floor41AfterImg;
    floorListener(1, { text: floor41AfterImg });
    await new Promise(r => setTimeout(r, 25));
    assert.equal(llmCalls.length, 1, '自动插图写回 [igs-img] 不应触发第 2/3 次模型调用');

    // 3) 校验存储结果：误拆的 layers 已自动合并为单层，公会前厅与露台两扇门保留完好，4 名角色齐全
    const snap = runtime.getStoredMap('公会街拐角老橡树露天木桌区域');
    assert.ok(snap);
    assert.deepEqual(snap.derived.layers, ['']);
    assert.ok(snap.derived.openings.some(o => o.id === 'd_guild_main'));
    assert.ok(snap.derived.openings.some(o => o.id === 'd_guild_side'));
    assert.equal(snap.map.actors.length, 4);

    // 4) 即使阅读器停在楼首标题子页（传入空 present 与 "（第41楼） ###"），打开地图依然完整画出全部 4 名角色与双区域！
    const overlay = doc.getElementById('overlay');
    const mapCtrl = createMapPanelController(doc, fakeGlobal, async () => ({ ok: true }), {
        getChatId: () => 'luker-chat-41',
        sceneMapRuntime: runtime,
    });
    mapCtrl.open(overlay, { _worldview: 'fantasy', defaultView: 'scene' }, '公会街拐角老橡树露天木桌区域', '早晨', '多云', {
        present: [],
        heroName: '雷克斯',
        narration: '（第41楼） ###',
    });

    const castText = doc.querySelector('.igs-scene-hud').textContent;
    assert.match(castText, /雷克斯/);
    assert.match(castText, /琉璃/);
    assert.match(castText, /阿库娅/);
    assert.match(castText, /黑贞/);
    assert.equal(doc.querySelectorAll('.igs-scene-mark-actors').length, 4, '画布应完整渲染全部 4 名角色棋子');

    mapCtrl.dispose();
    runtime.destroy();
});

test('近景多边形自动补景：为空旷房间补入无标签背景陈设，跨轮 delta 保持原位且不污染存储纯图', async () => {
    const { checkMap } = await import('../src/scene/scene-map-validate.js');
    const { dressCheckedSceneMap } = await import('../src/visual/map-gen/scene-map-dresser.js');

    const sparseMap = {
        place: { name: '白橡木旅店大堂', kind: 'building', cover: 'indoor', grid: [12, 9] },
        layers: [],
        areas: [
            { id: 'hall', name: '旅店大堂', layer: '', floor: 'wood', cover: 'indoor', elev: 0, shape: [[1, 1], [11, 1], [11, 8], [1, 8]], open_to: [], hidden: false, label: true },
        ],
        walls: [],
        openings: [{ id: 'd1', type: 'double_door', between: ['hall', 'outside'], at: [5, 8], width: 2, state: 'open' }],
        features: [{ id: 'bar_main', type: 'bar', at: [3, 2], size: [4, 1], facing: 's', against: 'none', area: 'hall', label: '旅店吧台', hidden: false }],
        lights: [],
        actors: [
            { name: '雷克斯', side: 'player', at: [5, 5], area: 'hall', facing: 'n', pose: 'stand' },
        ],
        notes: [],
    };

    const checked1 = checkMap(sparseMap, { roster: [{ name: '雷克斯', side: 'player' }], hero: '雷克斯', mode: 'full' });
    const dressed1 = dressCheckedSceneMap(checked1, { worldview: 'fantasy', placeKey: '白橡木旅店大堂' });
    assert.ok(dressed1.dressing.items.length >= 1, '空旷大堂应自动补入至少 1 件世界观陪衬家具');
    assert.ok(dressed1.dressing.items.every(it => it.dressing === true && it.label === '' && it.id.startsWith('dr_')));
    assert.equal(checked1.map.features.some(f => f.id.startsWith('dr_')), false, '原始存储图不应混入 dr_ 陪衬件');

    // 下一轮人物走动后增量继承同一批补景件，不重新洗牌
    const movedMap = {
        ...sparseMap,
        actors: [{ name: '雷克斯', side: 'player', at: [7, 5], area: 'hall', facing: 'w', pose: 'stand' }],
    };
    const checked2 = checkMap(movedMap, { roster: [{ name: '雷克斯', side: 'player' }], hero: '雷克斯', mode: 'delta' });
    const dressed2 = dressCheckedSceneMap(checked2, {
        worldview: 'fantasy',
        placeKey: '白橡木旅店大堂',
        previousDressing: dressed1.dressing,
    });
    assert.deepEqual(
        dressed2.dressing.items.map(i => [i.id, i.at]),
        dressed1.dressing.items.map(i => [i.id, i.at]),
        '同地跨轮更新时背景陪衬件应保持原位稳定不跳动',
    );
});

test('近景棋子防重叠引线、姿态朝向与上下多层楼面（1F / 2F）切换交互', async () => {
    const { createSceneMapPage } = await import('../src/visual/igs-ui/scene-map-page.js');
    const dom = new JSDOM('<!doctype html><div id="overlay"></div>');
    const doc = dom.window.document;

    const twoFloorMap = {
        place: { name: '星辉旅馆', kind: 'building', cover: 'indoor', grid: [10, 8] },
        layers: [
            { id: 'f1', name: '一楼大堂', elev: 0 },
            { id: 'f2', name: '二楼客房', elev: 1 },
        ],
        areas: [
            { id: 'lobby', name: '一楼大堂', layer: 'f1', floor: 'wood', cover: 'indoor', elev: 0, shape: [[1, 1], [9, 1], [9, 7], [1, 7]], open_to: [], hidden: false, label: true },
            { id: 'guest', name: '二楼客房', layer: 'f2', floor: 'carpet', cover: 'indoor', elev: 1, shape: [[1, 1], [9, 1], [9, 7], [1, 7]], open_to: [], hidden: false, label: true },
        ],
        walls: [],
        openings: [{ id: 'd_in', type: 'door', between: ['lobby', 'outside'], at: [4, 7], width: 1, state: 'open' }],
        features: [
            { id: 'st1', type: 'stairs_up', at: [2, 2], size: [1, 2], facing: 's', against: 'none', area: 'lobby', label: '上楼木梯', hidden: false },
            { id: 'st2', type: 'stairs_down', at: [2, 2], size: [1, 2], facing: 's', against: 'none', area: 'guest', label: '下楼木梯', hidden: false },
            { id: 'b1', type: 'bench', at: [5, 4], size: [2, 1], facing: 's', against: 'none', area: 'lobby', label: '', hidden: false },
        ],
        lights: [],
        actors: [
            { name: '雷克斯', side: 'player', at: [5, 4], area: 'lobby', facing: 'n', pose: 'sit' },
            { name: '琉璃', side: 'ally', at: [5, 4], area: 'lobby', facing: 'e', pose: 'sit' },
            { name: '黑贞', side: 'ally', at: [6, 3], area: 'guest', facing: 'w', pose: 'stand' },
        ],
        notes: [],
    };

    const page = createSceneMapPage(doc, {
        getChatId: () => 'multi-floor-test',
        avatarFor: () => '',
    });
    doc.getElementById('overlay').appendChild(page.element);
    page.setContext({
        sceneName: '星辉旅馆',
        worldview: 'fantasy',
        time: '夜晚',
        liveScene: {
            heroName: '雷克斯',
            present: ['琉璃', '黑贞'],
            inlineLayout: twoFloorMap,
        },
    });

    // 默认停在主角所在的一楼：楼层签显示 2 个，1F 渲染 2 枚棋子且同格并坐触发防重叠引线与朝向指针
    const floorBtns = page.element.querySelectorAll('[data-scene-floor]');
    assert.equal(floorBtns.length, 2, '上下叠合建筑应渲染 1F / 2F 楼面切换签');
    assert.equal(floorBtns[0].getAttribute('aria-pressed'), 'true');
    assert.equal(page.element.querySelectorAll('.igs-scene-mark-actors').length, 2, '一楼视口只显示一楼的 2 名角色');
    assert.ok(page.element.querySelectorAll('.igs-scene-actor-leader').length >= 1, '同格并坐的角色松弛错开后应绘出圆点虚线引线');
    assert.ok(page.element.querySelector('.igs-scene-token-dir[data-dir="e"]'), '棋子应渲染朝向指针');
    assert.match(page.element.querySelector('.igs-scene-hud').textContent, /坐/, 'HUD 名牌应显示坐姿状态');
    assert.match(page.element.querySelector('.igs-scene-hud').textContent, /二楼客房 · 在场/, '跨层角色应在名牌标注所在楼层');

    // 点击二楼角色名牌自动切往二楼并显示二楼棋子
    const jalterBtn = page.element.querySelector('[data-scene-focus-actor="黑贞"]');
    jalterBtn.click();
    assert.equal(page.element.querySelector('[data-scene-floor="f2"]').getAttribute('aria-pressed'), 'true');
    assert.equal(page.element.querySelectorAll('.igs-scene-mark-actors').length, 1, '切换至二楼后显示二楼角色棋子');
    assert.equal(page.element.querySelector('.igs-scene-mark-actors').dataset.actorName, '黑贞');

    page.close();
});

test('跨轮衔接摘要与非指令卡片多源角色兜底（重要角色表 + 普通对话说话人）', async () => {
    const { createSceneMapRuntime } = await import('../src/core/scene-map-runtime.js');
    const { buildScribeUserPrompt } = await import('../src/scene/scene-map-scribe-prompt.js');

    const fakeChat = [
        { is_user: false, mes: '两人穿过热闹的北门石桥，顺着青石坡一路向东走，推开酒馆厚重的橡木门走了进去。' },
        { is_user: true, mes: '找个靠壁炉的位置坐下点两杯麦酒' },
        {
            is_user: false,
            swipe_id: 0,
            mes: '【当前地点：碎盾酒馆】\n壁炉里的柴火噼啪作响。\n老板娘：「欢迎光临，两位要点些什么？」\n[莉娅|微笑|「先来两杯热麦酒！」]',
        },
    ];
    const fakeGlobal = {
        AutoCardUpdaterAPI: {
            exportTableAsJson: () => ({
                sheet_char: {
                    uid: 'sheet_zhong_yao_jue_se_biao',
                    name: '重要角色表',
                    content: [
                        ['row_id', '姓名', '所在地点'],
                        ['1', '吟游诗人艾伦', '碎盾酒馆'],
                        ['2', '城门卫兵', '北门哨所'],
                    ],
                },
            }),
        },
    };

    const rt = createSceneMapRuntime({
        global: fakeGlobal,
        getContext: () => ({ chatId: 'fallback-chat', name1: '雷克斯', chat: fakeChat }),
        readSettings: () => ({ mode: 'on-demand' }),
    });

    const ctx = rt.collectFloorContext(2);
    assert.equal(ctx.placeName, '碎盾酒馆');
    assert.ok(ctx.earlierText.includes('推开酒馆厚重的橡木门'), '应提取上一轮结尾衔接摘要');
    assert.ok(ctx.present.includes('吟游诗人艾伦'), '应从重要角色表匹配同所在地角色');

    // 若无重要角色表，也能从正文普通对话行识别老板娘与莉娅
    delete fakeGlobal.AutoCardUpdaterAPI;
    const ctxNoDb = rt.collectFloorContext(2);
    assert.ok(ctxNoDb.present.includes('老板娘') && ctxNoDb.present.includes('莉娅'), '无指令时应从标准对话行兜底识别说话角色');

    const fullPrompt = buildScribeUserPrompt({
        mode: 'full',
        placeName: ctxNoDb.placeName,
        heroName: '雷克斯',
        earlierText: ctxNoDb.earlierText,
        storyText: ctxNoDb.storyText,
    });
    assert.match(fullPrompt, /上一轮衔接摘要/);
    rt.destroy();
});

