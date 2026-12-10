import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

import { createWorldAtlasRuntime } from '../src/core/world-atlas-runtime.js';
import { createMapPanelController } from '../src/visual/igs-ui/map-panel.js';
import { layoutAtlasMarkers } from '../src/visual/igs-ui/world-atlas-emblems.js';
import {
    ATLAS_CANVAS_HEIGHT, ATLAS_CANVAS_WIDTH, analyzeAtlasRoute, buildGrowingAtlasState,
    distanceKmToWorldUnits, estimateClockDeltaKm, extractOfflineStoryRumors,
    formatAtlasRouteEstimate, normalizePlaceKey, parseStoryDistanceKm,
    verifyRumorQuote, worldUnitsToDistanceKm,
} from '../src/visual/map-gen/world-atlas-field.js';
import { planCartographicFeatures } from '../src/visual/map-gen/world-atlas-canvas.js';
import { planModernCityFeatures, planScifiBlueprintFeatures } from '../src/visual/map-gen/world-atlas-modern-scifi.js';

test('随探索生长大地图：100% 防落水物理吸附（含河畔/渡口/石桥）、开局小镇向区域平滑扩张且保留平面矢量与自定义底图入口', async () => {
    const earlyPoints = [
        { id: '1', name: '公会街老橡树露台', description: '公会街拐角', auto: true },
        { id: '2', name: '河畔折断的剑酒馆', description: '临河麦酒馆', auto: true, dir: 's', span: 'adjacent' },
        { id: '3', name: '东门干饼摊', description: '东门石街边', auto: true, dir: 'e', span: 'district' },
    ];
    const stage1 = buildGrowingAtlasState({
        seed: 20261203,
        points: earlyPoints,
        visitedKeys: ['公会街老橡树露台', '河畔折断的剑酒馆', '东门干饼摊'],
        walkSequence: ['公会街老橡树露台', '河畔折断的剑酒馆', '东门干饼摊'],
        currentKey: '东门干饼摊',
        freshKey: '东门干饼摊',
    });
    assert.ok(stage1.bounds.spanW < 2.8, `开局小镇尺度跨度应紧凑，实际为 ${stage1.bounds.spanW}`);
    for (const node of stage1.nodes) {
        const wi = stage1.field.waterInfoAt(node.wx, node.wy);
        assert.equal(wi.inWater, false, `陆地/河畔地点「${node.name}」绝不应落入水中`);
    }
    const oakStage1 = stage1.nodes.find(n => n.name === '公会街老橡树露台');
    const stallStage1 = stage1.nodes.find(n => n.name === '东门干饼摊');
    assert.ok(stallStage1.wx > oakStage1.wx, '「东门干饼摊」应准确生长在老橡树东侧');

    const expandedPoints = [
        ...earlyPoints,
        { id: '4', name: '北门石桥', description: '横跨主河的古老石拱桥', auto: true, dir: 'n', span: 'district' },
        { id: '5', name: '古渡口码头', description: '河岸停船渡口', auto: true, dir: 'se', span: 'outskirts' },
        { id: '6', name: '东郊金穗麦田', description: '城外农庄', auto: true, dir: 'e', span: 'outskirts' },
        { id: '7', name: '北山灰岩矿洞', description: '远郊群山矿坑', auto: true, dir: 'ne', span: 'region' },
        { id: '8', name: '白雾王都圣殿', description: '遥远王城（传闻未至）', auto: true, dir: 'nw', span: 'region' },
    ];
    const stage2 = buildGrowingAtlasState({
        seed: 20261203,
        points: expandedPoints,
        visitedKeys: ['公会街老橡树露台', '河畔折断的剑酒馆', '东门干饼摊', '北门石桥', '古渡口码头', '东郊金穗麦田', '北山灰岩矿洞'],
        walkSequence: ['公会街老橡树露台', '东门干饼摊', '北门石桥', '东郊金穗麦田', '北山灰岩矿洞'],
        currentKey: '北山灰岩矿洞',
        freshKey: '北山灰岩矿洞',
        expandAll: true,
    });
    assert.ok(stage2.bounds.spanW > stage1.bounds.spanW * 2.2, '随远行探索后大地图画幅应显著向外扩张');
    const oakStage2 = stage2.nodes.find(n => n.name === '公会街老橡树露台');
    assert.deepEqual([oakStage2.wx, oakStage2.wy], [oakStage1.wx, oakStage1.wy], '扩图时老地点世界坐标保持恒定不漂移');
    assert.equal(stage2.nodes.find(n => n.name === '北门石桥').snappedTo, 'bridge', '石桥应精准吸附在河道中心桥位');
    for (const node of stage2.nodes) {
        if (node.category === 'bridge' || node.category === 'water_body') continue;
        assert.equal(stage2.field.waterInfoAt(node.wx, node.wy).inWater, false, `扩张后地点「${node.name}」绝不应落入水中`);
    }
    assert.equal(stage2.nodes.find(n => n.name === '白雾王都圣殿').visited, false, '尚未踏足的传闻地点应标记为未踏足素描态');
    assert.ok(stage2.walkedEdges.length >= 3, '应生成连接已踏足地点的朱砂行迹边');

    const dom = new JSDOM('<!doctype html><div id="overlay"><div id="igs-db-layer"></div></div>', { url: 'https://luker.local/' });
    const doc = dom.window.document;
    const fakeGlobal = {
        localStorage: dom.window.localStorage,
        AutoCardUpdaterAPI: {
            exportTableAsJson: () => ({
                sheet_places: {
                    uid: 'sheet_chang_jing_di_dian_biao',
                    name: '场景地点表',
                    content: [
                        ['row_id', '上级地点ID', '地点名称', 'x', 'y', '场景描述'],
                        ['1', '', '公会街老橡树露台', '0.5', '0.5', '老橡树下木桌'],
                        ['2', '', '东门干饼摊', '0.56', '0.51', '刚出炉的咸干饼'],
                        ['3', '', '白雾王都圣殿', '0.82', '0.24', '远方王城传闻'],
                    ],
                },
            }),
        },
    };
    const mapCtrl = createMapPanelController(doc, fakeGlobal, async () => ({ ok: true }), {
        getChatId: () => 'atlas-ui-chat',
    });
    mapCtrl.open(doc.getElementById('overlay'), { _worldview: 'fantasy' }, '东门干饼摊', '清晨', '晴');
    assert.equal(mapCtrl.getState().basemapSource, 'auto');
    assert.ok(doc.querySelector('.igs-map-cartouche'), '应渲染左上角乌木镶金地域铭牌');
    assert.ok(doc.querySelector('.igs-map-trails'), '应渲染朱砂行迹 SVG 层');
    assert.ok(doc.querySelector('.igs-map-marker.igs-map-rumor'), '未踏足地点应呈现传闻素描图钉');

    doc.querySelector('[data-map-act="toggle-edit-pins"]').click();
    assert.equal(mapCtrl.getState().editPins, true);
    doc.querySelector('[data-map-act="toggle-edit-pins"]').click();
    assert.equal(mapCtrl.getState().editPins, false);

    doc.querySelector('[data-map-act="toggle-source"]').click();
    doc.querySelector('[data-map-act="basemap-source"][data-map-id="flat"]').click();
    await new Promise(r => setTimeout(r, 15));
    assert.equal(mapCtrl.getState().basemapSource, 'flat');
    assert.ok(doc.querySelector('[data-map-act="gen-palette"][data-map-id="editorial"]'), '切换至平面矢量图时应展示文艺手账/暗夜霜金配色开关');

    doc.querySelector('[data-map-act="basemap-source"][data-map-id="custom"]').click();
    await new Promise(r => setTimeout(r, 15));
    assert.ok(doc.querySelector('[data-map-act="custom-upload"]'), '应保留自定义本地世界大图上传按钮');
    assert.ok(doc.querySelector('[data-map-act="custom-url"]'), '应保留自定义地图网址按钮');
    mapCtrl.dispose();
});

test('大地图四层空间锚定、真实里程/时间差换算、跨河顺逆流、传闻核验与近距聚簇扇出', async () => {
    assert.equal(parseStoryDistanceKm('往东走半里地便是晒谷场', 'ancient'), 0.25);
    assert.equal(parseStoryDistanceKm('城北二十里外的黑松关', 'fantasy'), 10);
    assert.equal(parseStoryDistanceKm('驱车 3.5 公里抵达海滨车站', 'modern'), 3.5);
    const walkHalfShichen = parseStoryDistanceKm('徒步半个时辰的路程', 'ancient');
    const horseHalfShichen = parseStoryDistanceKm('策马疾驰半个时辰的路程', 'ancient');
    assert.ok(walkHalfShichen > 2.5 && walkHalfShichen < 5);
    assert.ok(horseHalfShichen > walkHalfShichen * 2);
    assert.equal(parseStoryDistanceKm('万里无云的晴空下，两人走进隔壁书店', 'modern'), 0.14);

    assert.equal(estimateClockDeltaKm('清晨 08:10', '清晨 08:18', 'fantasy', '穿过街角走进面包房'), 0.18);
    assert.equal(estimateClockDeltaKm('第1日 清晨', '第3日 黄昏', 'fantasy', '一路跋涉终于抵达邻城'), 35.1);
    assert.equal(estimateClockDeltaKm('第1日 夜晚', '第2日 清晨', 'fantasy', '在客栈睡了一宿'), null);

    const atlas = buildGrowingAtlasState({
        seed: 20261206,
        worldview: 'fantasy',
        points: [
            { id: '1', name: '晨溪镇 · 冒险者公会', description: '城镇中心广场石楼', auto: true },
            { id: '2', name: '晨溪镇 · 蜜酒酒馆', description: '公会隔壁街角的喧闹酒馆', auto: true },
            { id: '3', name: '晨溪镇 · 东门', description: '小镇东侧石砌城门', auto: true },
            { id: '4', name: '东郊金穗麦田', description: '出东门约三里外的连片金黄麦田与风车', auto: true },
            { id: '5', name: '河对岸古祠堂', description: '过桥来到河对岸林间的古老石祠', auto: true },
            { id: '6', name: '白鹭下游渡口', description: '沿主河顺流而下六里外的浅滩渡口', auto: true },
            { id: '7', name: '源头山溪磨坊', description: '溯流而上五里外的上游水车磨坊', auto: true },
            { id: '8', name: '白银王都', description: '向东北方向两日马车路程外的宏伟王城', auto: true, rumor: true },
        ],
        visitedKeys: ['晨溪镇冒险者公会', '晨溪镇蜜酒酒馆', '晨溪镇东门', '东郊金穗麦田', '河对岸古祠堂'],
        currentKey: '晨溪镇冒险者公会',
        expandAll: true,
    });

    const byName = name => atlas.nodes.find(n => n.name === name);
    const guild = byName('晨溪镇 · 冒险者公会');
    const tavern = byName('晨溪镇 · 蜜酒酒馆');
    const eastGate = byName('晨溪镇 · 东门');
    const farm = byName('东郊金穗麦田');
    const shrineAcross = byName('河对岸古祠堂');
    const downDock = byName('白鹭下游渡口');
    const upMill = byName('源头山溪磨坊');
    const capital = byName('白银王都');

    assert.ok(Math.hypot(tavern.wx - guild.wx, tavern.wy - guild.wy) < 0.62);
    assert.ok(eastGate.wx > guild.wx);
    assert.ok(Math.hypot(capital.wx - guild.wx, capital.wy - guild.wy) > Math.hypot(farm.wx - guild.wx, farm.wy - guild.wy) * 2.5);

    const [rcx, rcy] = atlas.field.waterInfoAt(guild.wx, guild.wy).nearestRiverCenter;
    assert.ok((guild.wx - rcx) * (shrineAcross.wx - rcx) + (guild.wy - rcy) * (shrineAcross.wy - rcy) < 0);
    assert.equal(atlas.field.waterInfoAt(shrineAcross.wx, shrineAcross.wy).inWater, false);

    const mainPts = atlas.field.rivers[0].points;
    const flowUx = mainPts[mainPts.length - 1][0] - mainPts[0][0];
    const flowUy = mainPts[mainPts.length - 1][1] - mainPts[0][1];
    assert.ok((downDock.wx - guild.wx) * flowUx + (downDock.wy - guild.wy) * flowUy > (upMill.wx - guild.wx) * flowUx + (upMill.wy - guild.wy) * flowUy);

    assert.ok(atlas.settlements.length >= 1 && atlas.settlements[0].isWalled);
    for (const [wx, wy] of atlas.settlements[0].wallWorld) {
        assert.equal(atlas.field.waterInfoAt(wx, wy).inWater, false);
    }

    const story = '酒保擦着杯子低声道：「听说往北三十里外的黑鸦废堡近来常有诡火闪烁。」';
    assert.equal(verifyRumorQuote('听说往北三十里外的黑鸦废堡近来常有诡火闪烁', story, '黑鸦废堡', '晨溪镇'), true);
    assert.equal(verifyRumorQuote('传说南海深处有黄金岛', story, '黄金岛', '晨溪镇'), false);

    const closeMarkers = [
        { loc: { id: 'm1', name: '冒险者公会' }, px: 500, py: 500, tier: 'hub', visited: true, current: true },
        { loc: { id: 'm2', name: '蜜酒酒馆' }, px: 514, py: 508, tier: 'spot', visited: true, current: false },
        { loc: { id: 'm3', name: '铁匠铺' }, px: 492, py: 512, tier: 'spot', visited: true, current: false },
    ];
    assert.equal(layoutAtlasMarkers(closeMarkers, { cameraK: 0.75 }).items[0].clusterCount, 3);
    const fanned = layoutAtlasMarkers(closeMarkers, { cameraK: 0.75, fannedClusterId: 'm1' });
    assert.equal(fanned.items.length, 3);
    assert.equal(fanned.leaderLines.filter(l => l.kind === 'fan').length, 3);
});

test('第1轮：现代都市手账与科幻深空蓝图独立制图引擎（连续街区/无野林侵入/校园操场/全息等高线与穹顶）', () => {
    const modernAtlas = buildGrowingAtlasState({
        seed: 20261206,
        worldview: 'modern',
        points: [
            { id: '1', name: '樱丘区 · 私立樱丘学园', description: '红土跑道操场与教学楼。' },
            { id: '2', name: '樱丘区 · 站前商业街', description: '繁华步行街与咖啡馆。' },
            { id: '3', name: '樱丘区 · 主角公寓', description: '安静二层公寓。' },
            { id: '4', name: '清河大桥', description: '双向跨河公路桥。' },
            { id: '5', name: '海滨电车站', description: '向东 2.4 公里外的沿海高架轻轨站。' },
        ],
        visitedKeys: ['樱丘区 · 私立樱丘学园', '樱丘区 · 站前商业街', '樱丘区 · 主角公寓', '清河大桥', '海滨电车站'],
    });
    const mf = planModernCityFeatures(modernAtlas, ATLAS_CANVAS_WIDTH, ATLAS_CANVAS_HEIGHT);
    assert.ok(mf.cityBlocks.length >= 16);
    assert.ok(mf.avenueSegs.length >= 6 && mf.streetSegs.length >= 10);
    assert.ok(mf.crosswalks.length >= 1);
    assert.ok(mf.campusComplexes.length >= 1);
    assert.ok(mf.railPoints.length >= 10);
    for (const blk of mf.cityBlocks) {
        const wx = modernAtlas.bounds.minWx + (blk.cx / ATLAS_CANVAS_WIDTH) * modernAtlas.bounds.spanW;
        const wy = modernAtlas.bounds.minWy + (blk.cy / ATLAS_CANVAS_HEIGHT) * modernAtlas.bounds.spanH;
        assert.equal(modernAtlas.field.waterInfoAt(wx, wy).inWater, false);
    }
    for (const tr of mf.suburbanTrees) {
        const wx = modernAtlas.bounds.minWx + (tr.px / ATLAS_CANVAS_WIDTH) * modernAtlas.bounds.spanW;
        const wy = modernAtlas.bounds.minWy + (tr.py / ATLAS_CANVAS_HEIGHT) * modernAtlas.bounds.spanH;
        assert.ok(mf.urbanDensityAt(wx, wy) <= 0.061);
    }

    const scifiAtlas = buildGrowingAtlasState({
        seed: 77492026,
        worldview: 'scifi',
        points: [
            { id: '1', name: '新星穹顶 · 中央指挥部', description: '加压殖民地指挥中枢。' },
            { id: '2', name: '新星穹顶 · 第三生态穹顶', description: '人工水培循环温室。' },
            { id: '3', name: '轨道星港停机坪', description: '向东 2.5 公里外的深空穿梭机起降站。' },
            { id: '4', name: '北翼裂谷采矿前哨', description: '向北 6 公里高地采矿站。' },
        ],
        visitedKeys: ['新星穹顶 · 中央指挥部', '新星穹顶 · 第三生态穹顶', '轨道星港停机坪', '北翼裂谷采矿前哨'],
    });
    const sf = planScifiBlueprintFeatures(scifiAtlas, ATLAS_CANVAS_WIDTH, ATLAS_CANVAS_HEIGHT);
    const totalContourSegs = [...sf.contours.values()].reduce((acc, segs) => acc + segs.length, 0);
    assert.ok(totalContourSegs >= 60);
    assert.ok(sf.domes.length >= 1);
    assert.ok(sf.landingPads.length >= 1);
    assert.ok(sf.habPods.length >= 6);
    assert.ok(sf.corridors.length >= 1);
});

test('第2轮：地形天气感知路途测算、全题材零Token离线传闻嗅探、防串台/零误报与传闻升级转正', async () => {
    const u10 = distanceKmToWorldUnits(10);
    assert.ok(Math.abs(worldUnitsToDistanceKm(u10) - 10) < 0.15);
    assert.ok(formatAtlasRouteEstimate(u10 * 1.1, 'ancient').fullText.includes('20 里'));
    assert.ok(formatAtlasRouteEstimate(distanceKmToWorldUnits(2.5) * 1.1, 'modern').fullText.includes('乘车'));

    const atlas = buildGrowingAtlasState({
        seed: 20261206,
        worldview: 'fantasy',
        points: [
            { id: '1', name: '晨溪镇 · 冒险者公会', description: '城镇广场。' },
            { id: '2', name: '东门石桥', description: '跨河石桥。', dir: 'e', span: 'district' },
            { id: '3', name: '北山灰岩矿洞', description: '向东北进山十五里。', dir: 'ne', distance: '十五里' },
        ],
        visitedKeys: ['晨溪镇 · 冒险者公会', '东门石桥', '北山灰岩矿洞'],
        expandAll: true,
    });
    const routeClear = analyzeAtlasRoute(atlas, '晨溪镇冒险者公会', '北山灰岩矿洞', { worldview: 'fantasy', weather: '晴' });
    const routeSnow = analyzeAtlasRoute(atlas, '晨溪镇冒险者公会', '北山灰岩矿洞', { worldview: 'fantasy', weather: '暴雪' });
    assert.ok(routeClear && routeSnow);
    assert.ok(routeClear.estimate.bearingLabel.length >= 2);
    assert.ok(routeSnow.estimate.terrainTags.some(t => t.includes('雪')));
    assert.notEqual(routeSnow.estimate.fullText, routeClear.estimate.fullText, '暴雪天气路途耗时测算应区别于晴天');

    const rQuoted = extractOfflineStoryRumors('古籍记载：「翡翠秘境」藏在东南三十里的迷雾沼泽深处。', '晨溪镇', 'fantasy');
    assert.ok(rQuoted.some(r => r.name === '翡翠秘境' && r.dir === 'se' && r.distance === '三十里'));

    const rScifi = extractOfflineStoryRumors('传感器警报：「向西北八公里外的旧纪元信号源发出高频脉冲，东侧三公里处的氦三矿场暂时安全。」', '中央指挥部', 'scifi');
    assert.deepEqual(rScifi.map(r => r.name), ['旧纪元信号源', '氦三矿场']);
    assert.equal(rScifi[0].dir, 'nw');
    assert.equal(rScifi[1].dir, 'e');

    const rNoise = extractOfflineStoryRumors('听说那座废弃的医院、附近的车站、城外的森林、某座山寨和我的学校都很冷清，还有昨天刚从北边王都回来的旅人。', '樱丘区 · 私立樱丘学园', 'modern');
    assert.equal(rNoise.length, 0);
    const rSelf = extractOfflineStoryRumors('听说东边的私立樱丘学园今天提前放学了。', '樱丘区 · 私立樱丘学园', 'modern');
    assert.equal(rSelf.length, 0);

    const dom = new JSDOM('<!doctype html><div id="overlay"><div id="igs-db-layer"></div></div>', { url: 'https://luker.local/' });
    const doc = dom.window.document;
    const chatArr = [
        { is_user: false, mes: '[igs-scene:晨溪镇 · 蜜酒酒馆|黄昏|晴|]\n酒保摇头叹道：「听说北边深山里的黑鸦废堡近来常有诡火闪烁。」' },
    ];
    let readyHook = null;
    const rt = createWorldAtlasRuntime({
        global: { localStorage: dom.window.localStorage },
        storage: dom.window.localStorage,
        getContext: () => ({ chatId: 'r2-atlas-rumor', name1: '你', chat: chatArr }),
        messageHost: {
            getChatId: () => 'r2-atlas-rumor',
            getUserName: () => '你',
            onImageFloorReady: fn => { readyHook = fn; return () => {}; },
            on: () => () => {},
        },
    });
    readyHook(0, { text: chatArr[0].mes });
    let fp = rt.getAtlasFootprints('r2-atlas-rumor');
    assert.equal(fp.rumors.length, 1);
    assert.equal(fp.rumors[0].name, '黑鸦废堡');
    assert.equal(fp.rumors[0].distance, '');

    chatArr.push({ is_user: false, mes: '[igs-scene:晨溪镇 · 蜜酒酒馆|夜晚|雪|]\n探子推门喘息道：「往西北二十里外的黑鸦废堡燃起烽火了！」' });
    readyHook(1, { text: chatArr[1].mes });
    fp = rt.getAtlasFootprints('r2-atlas-rumor');
    assert.equal(fp.rumors[0].dir, 'nw');
    assert.equal(fp.rumors[0].distance, '二十里');
    const anchoredWx = fp.rumors[0].wx;
    const anchoredWy = fp.rumors[0].wy;

    const drafts = [];
    const mapCtrl = createMapPanelController(doc, { localStorage: dom.window.localStorage }, async text => { drafts.push(text); return { ok: true }; }, {
        getChatId: () => 'r2-atlas-rumor',
        worldAtlasRuntime: rt,
    });
    mapCtrl.open(doc.getElementById('overlay'), { _worldview: 'fantasy' }, '晨溪镇 · 蜜酒酒馆', '夜晚', '雪');
    doc.querySelector('[data-map-act="toggle-expand"]')?.click();
    const rumorBtn = [...doc.querySelectorAll('.igs-map-marker.igs-map-rumor button')][0];
    assert.ok(rumorBtn);
    rumorBtn.click();
    assert.ok(doc.querySelector('.igs-map-card-quote'));
    const travelBtn = doc.querySelector('.igs-map-card-travel');
    assert.ok(travelBtn && travelBtn.textContent.includes('动身探寻'));
    travelBtn.click();
    await new Promise(r => setTimeout(r, 20));
    assert.ok(drafts[0]?.includes('黑鸦废堡') && drafts[0]?.includes('约'));
    mapCtrl.dispose();

    chatArr.push({ is_user: false, mes: '[igs-scene:黑鸦废堡 · 断壁大厅|夜晚|雪|]\n你推开厚重的铁门踏入断壁大厅。' });
    readyHook(2, { text: chatArr[2].mes });
    fp = rt.getAtlasFootprints('r2-atlas-rumor');
    assert.equal(fp.rumors.length, 0);
    const arrivedCoord = fp.savedCoords[normalizePlaceKey('黑鸦废堡 · 断壁大厅')];
    assert.ok(arrivedCoord && Math.abs(arrivedCoord.wx - anchoredWx) < 1e-4 && Math.abs(arrivedCoord.wy - anchoredWy) < 1e-4);
    rt.destroy();
});

test('第3轮：奇幻/古风/大正/魔法手绘舆图（成脉山脊、内陆湖泊、三层林海针叶、四风城楼剪影与母城铭带）', () => {
    const pts = [
        { id: '1', name: '晨溪镇 · 冒险者公会', description: '城镇中心广场。' },
        { id: '2', name: '晨溪镇 · 断剑麦酒馆', description: '南街酒馆。' },
        { id: '3', name: '晨溪镇 · 东门石桥', description: '东城门石桥。' },
        { id: '4', name: '东郊金穗麦田', description: '出东门三里外的连片麦田。' },
        { id: '5', name: '河对岸古树神祠', description: '过桥河对岸林间石祠。' },
        { id: '6', name: '北山灰岩矿洞', description: '向北进山十里山腰矿坑。' },
        { id: '7', name: '黑鸦废堡', description: '向西北二十里外的旧堡遗迹。', rumor: true, dir: 'nw', distance: '二十里', from: '北山灰岩矿洞' },
    ];
    const visited = pts.slice(0, 6).map(p => p.name);
    const atlasFan = buildGrowingAtlasState({ seed: 20261206, worldview: 'fantasy', points: pts, visitedKeys: visited, expandAll: true });
    const fFan = planCartographicFeatures(atlasFan, ATLAS_CANVAS_WIDTH, ATLAS_CANVAS_HEIGHT, 'fantasy');
    assert.ok(fFan.peaks.length >= 8);
    assert.ok(fFan.ridgeChains.length >= 1);
    assert.ok(fFan.forestGroves.length >= 1);
    assert.ok(fFan.citadels.some(c => c.style === 'keep'));
    assert.ok(fFan.geoLabels.some(g => g.kind === 'town' && Number.isFinite(g.cx)));

    for (const [wv, style] of [['ancient', 'pagoda'], ['taisho', 'clocktower'], ['magic', 'spire']]) {
        const a = buildGrowingAtlasState({ seed: 20261206, worldview: wv, points: pts, visitedKeys: visited, expandAll: true });
        const f = planCartographicFeatures(a, ATLAS_CANVAS_WIDTH, ATLAS_CANVAS_HEIGHT, wv);
        assert.ok(f.citadels.some(c => c.style === style));
    }
});

test('第4轮（大地图侧）：跨卡离队角色轨迹记忆、静/离并存、同伴去向快选条一键寻访与归队清痕', async () => {
    const dom = new JSDOM('<!doctype html><div id="overlay"><div id="igs-db-layer"></div></div>', { url: 'https://luker.local/' });
    const doc = dom.window.document;
    const plainChat = [
        { is_user: false, mes: '【当前地点：晨溪镇 · 断剑酒馆】【当前时间：清晨】\n晨光斜照进吧台。' },
        { is_user: false, mes: '（同地停留未重复场景头）\n琉璃：「我先留在酒馆打听消息，你去东门铁匠铺看看装备吧。」' },
        { is_user: false, mes: '【当前地点：晨溪镇 · 东门铁匠铺】【当前时间：午后】\n铁砧火星四溅。\n黑贞：「听说往东三里外的东郊风车谷聚集了不少商旅。」' },
    ];
    let readyHook = null;
    const rt = createWorldAtlasRuntime({
        global: { localStorage: dom.window.localStorage },
        storage: dom.window.localStorage,
        getContext: () => ({ chatId: 'r4-atlas-mem', name1: '雷克斯', chat: plainChat }),
        messageHost: {
            getChatId: () => 'r4-atlas-mem',
            getUserName: () => '雷克斯',
            onImageFloorReady: fn => { readyHook = fn; return () => {}; },
            on: () => () => {},
        },
    });
    readyHook(0, { text: plainChat[0].mes });
    readyHook(1, { text: plainChat[1].mes });
    readyHook(2, { text: plainChat[2].mes });

    const fp1 = rt.getAtlasFootprints('r4-atlas-mem');
    assert.ok(fp1.lastSeenList.some(x => x.name === '琉璃' && x.floor === 2));
    assert.ok(fp1.lastSeenByPlace['断剑酒馆']?.some(x => x.name === '琉璃'));

    const drafts = [];
    const fakeGlobal = {
        localStorage: dom.window.localStorage,
        AutoCardUpdaterAPI: {
            exportTableAsJson: () => ({
                sheet_places: {
                    uid: 'sheet_chang_jing_di_dian_biao',
                    name: '场景地点表',
                    content: [
                        ['row_id', '上级地点ID', '地点名称', 'x', 'y', '场景描述'],
                        ['1', '', '晨溪镇 · 断剑酒馆', '0.32', '0.52', '城西橡木酒馆'],
                        ['2', '', '晨溪镇 · 东门铁匠铺', '0.50', '0.50', '东门铁砧与火炉'],
                        ['3', '', '东郊风车谷', '0.84', '0.46', '出东门三里外的风车坡'],
                    ],
                },
                sheet_chars: {
                    uid: 'sheet_zhong_yao_jue_se_biao',
                    name: '重要角色表',
                    content: [
                        ['row_id', '姓名', '所在地点'],
                        ['1', '酒馆老板', '晨溪镇 · 断剑酒馆'],
                        ['2', '黑贞', '晨溪镇 · 东门铁匠铺'],
                    ],
                },
            }),
        },
    };
    const mapCtrl = createMapPanelController(doc, fakeGlobal, async text => { drafts.push(text); return { ok: true }; }, {
        getChatId: () => 'r4-atlas-mem',
        worldAtlasRuntime: rt,
        avatarFor: name => (name === '琉璃' ? 'https://example.local/luli.png' : ''),
    });
    mapCtrl.open(doc.getElementById('overlay'), { _worldview: 'fantasy' }, '晨溪镇 · 东门铁匠铺', '午后', '晴', {
        present: ['黑贞'],
        heroName: '雷克斯',
    });

    const memPill = doc.querySelector('.igs-map-memory-pill[data-map-npc="琉璃"]');
    assert.ok(memPill, '大地图左上角应渲染「同伴去向」快选条并列出离队同伴「琉璃」');
    assert.ok(doc.querySelector('.igs-map-people.is-lingering img[src*="luli.png"]'), '图钉离队记忆徽章应渲染角色头像');

    memPill.click();
    const dossierText = doc.querySelector('.igs-map-dossier')?.textContent || '';
    assert.match(dossierText, /酒馆老板/);
    assert.match(dossierText, /琉璃/);
    assert.match(dossierText, /第2楼/);
    const travelBtn = doc.querySelector('.igs-map-card-travel');
    assert.ok(travelBtn?.textContent.includes('动身寻访 琉璃'));
    travelBtn.click();
    await new Promise(r => setTimeout(r, 20));
    assert.ok(drafts[0]?.includes('寻找琉璃') && drafts[0]?.includes('断剑酒馆'));

    // 切至自定义底图模式依然保留离队角色记忆
    doc.querySelector('[data-map-act="toggle-source"]').click();
    doc.querySelector('[data-map-act="basemap-source"][data-map-id="custom"]').click();
    await new Promise(r => setTimeout(r, 15));
    assert.ok(doc.querySelector('.igs-map-memory-pill[data-map-npc="琉璃"]'));
    mapCtrl.dispose();

    // 第 4 楼琉璃重新归队汇合后，旧地暂留记忆立即清除
    plainChat.push({ is_user: false, mes: '【当前地点：晨溪镇 · 东门铁匠铺】【当前时间：黄昏】\n琉璃提着包裹推门而入：「久等啦，我赶过来了！」' });
    readyHook(3, { text: plainChat[3].mes });
    assert.equal(rt.getAtlasFootprints('r4-atlas-mem').lastSeenList.some(x => x.name === '琉璃'), false);
    rt.destroy();
});
