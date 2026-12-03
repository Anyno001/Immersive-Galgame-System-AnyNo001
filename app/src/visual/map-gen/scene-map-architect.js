import { createRandom, hashString } from './seed-random.js';
import { getSceneWorldviewTheme } from './scene-map-themes.js';
import { readSceneMapLayout } from '../../scene/scene-map-layout.js';
import { checkMap } from '../../scene/scene-map-validate.js';
import { WORLDVIEW_SCRIBE_MAPS } from './scene-map-showcases.js';

// 按地点语义、剧情实时旁白与世界观确定性生成近景街区与室内平面（20×13 格，全部室内墙线对齐整数格，八大世界观拥有独立空间陈设语法）。
const ARCHETYPE_RULES = Object.freeze([
    ['station', ['车站', '站台', '地铁', '电车', '铁路', '渡口', '码头', '星港', '空港', '停机坪']],
    ['bridge_command', ['舰桥', '控制室', '指挥中心', '核心舱', '机库', '驾驶舱']],
    ['ward', ['医院', '病房', '诊所', '医馆', '旧病栋', '病栋', '精神病院', '地牢', '监牢', '禁闭']],
    ['classroom', ['教室', '学校', '学园', '学院', '讲堂', '学堂', '书院', '阶梯教室']],
    ['bookstore', ['旧书店', '书店', '古书堂', '图书馆', '藏书阁', '便利店', '杂货铺', '药店', '魔药店', '武器店', '商店', '商行']],
    ['cafe', ['咖啡馆', '咖啡厅', '浪漫馆', '茶房', '茶馆', '茶肆', '酒馆', '酒吧', '客栈', '酒楼', '旅馆', '餐厅', '食堂', '面包房']],
    ['temple', ['神社', '寺', '庙', '教堂', '圣殿', '道观', '祠', '祭坛', '星象塔', '祈祷']],
    ['lab', ['实验室', '炼金', '工坊', '铁匠铺', '书房', '书斋', '办公室', '监控室', '档案室', '研究']],
    ['bedroom', ['卧室', '房间', '家', '公寓', '住宅', '宿舍', '和室', '闺阁', '客房', '宅', '安全屋', '避难所', '天台']],
    ['guild', ['公会', '大厅', '协会', '衙门', '市政', '警局', '派出所', '城堡', '王宫', '皇宫', '大殿', '议事厅']],
    ['plaza', ['钟楼', '广场', '集市', '市场', '市集', '中庭', '操场']],
    ['park', ['河畔公园', '公园', '花园', '庭园', '后院', '温室', '竹林', '樱', '森林', '树林', '后山']],
    ['camp', ['营地', '渡鹿坡', '草坡', '草地', '荒野', '废墟', '哨站', '据点', '洞窟', '矿道', '遗迹']],
    ['street', ['临河街道', '街道', '街', '路', '巷', '道', '坊', '参道', '桥', '河堤']],
]);

export function classifySceneArchetype(name = '', description = '', worldview = 'modern') {
    const joined = `${name}\n${description}`;
    const hasWater = /临河|沿河|河畔|河|江|溪|水|桥|湖|海|港|岸|渠/.test(joined);
    for (const [archetype, words] of ARCHETYPE_RULES) {
        for (const w of words) {
            if (name.includes(w)) return archetype === 'street' && hasWater ? 'waterfront_street' : archetype;
        }
    }
    for (const [archetype, words] of ARCHETYPE_RULES) {
        for (const w of words) {
            if (description.includes(w)) return archetype === 'street' && hasWater ? 'waterfront_street' : archetype;
        }
    }
    if (hasWater) return 'waterfront_street';
    if (worldview === 'scifi') return 'bridge_command';
    if (worldview === 'horror') return 'ward';
    if (worldview === 'apocalypse') return 'camp';
    return 'cafe';
}

function boxWalls(x, y, w, h) {
    return [[x, y, x + w, y], [x, y + h, x + w, y + h], [x, y, x, y + h], [x + w, y, x + w, y + h]];
}

function wvChoice(wv, map) {
    return map[wv] ?? map.default;
}

function extractStoryNote(_name, description, worldview) {
    const desc = String(description || '').trim();
    // 仅当剧情文本包含多句（首句已展示在左上角铭牌中）时，提炼后续短句作为图面批注，避免与左上铭牌原文重复
    if (desc.length > 26) {
        const clauses = desc
            .split(/[。！？；!?\n]/)
            .map(s => s.replace(/^[，、\s]+/, '').trim())
            .filter(Boolean);
        const extra = clauses.slice(1).find(s => s.length >= 4 && s.length <= 16);
        if (extra) return extra;
    }
    return wvChoice(worldview, {
        modern: '晚风拂过街角橱窗',
        ancient: '檐下铜铃随风轻响',
        fantasy: '暮钟前核对悬赏卷宗',
        scifi: '主星图全息信标稳定',
        apocalypse: '外围铁丝警戒线完好',
        taisho: '彩窗映出瓦斯灯暖影',
        magic: '星轨回路微光流转',
        horror: '走廊深处传来脚步回声',
        default: '',
    });
}

// ── 1. 临河都市/水乡街景（现代都市标杆 + 多世界观水岸街坊） ──
function buildWaterfrontStreet(wv, pal, _rng, noteText) {
    const roadGround = wvChoice(wv, { modern: 'asphalt', scifi: 'deck', apocalypse: 'asphalt', ancient: 'flagstone', default: 'cobble' });
    const walkGround = wvChoice(wv, { modern: 'tile', scifi: 'deck', ancient: 'flagstone', default: 'flagstone' });
    const shopAGround = wv === 'modern' ? 'wood' : pal.indoorGround;
    const shopBGround = wv === 'modern' || wv === 'scifi' ? 'tile' : pal.indoorGround;
    const lampType = wvChoice(wv, { ancient: 'lantern', fantasy: 'brazier', taisho: 'gas_lamp', scifi: 'console', apocalypse: 'barrel_fire', magic: 'crystal', default: 'streetlamp' });
    const treeType = wvChoice(wv, { ancient: 'bamboo', taisho: 'sakura', horror: 'dead_tree', scifi: 'planter', magic: 'crystal', default: 'tree' });
    const doorKind = wv === 'scifi' ? 'airlock' : wv === 'modern' || wv === 'taisho' || wv === 'ancient' ? 'sliding' : 'door';

    const shopAProps = wv === 'modern'
        ? [
            { type: 'rug', x: 1.5, y: 1.8, w: 2.6, h: 1.7, facing: 's' },
            { type: 'counter', x: 1.4, y: 0.35, w: 3.8, h: 0.9, facing: 's', against: 'n' },
            { type: 'bookshelf', x: 5.6, y: 0.3, w: 2.1, h: 0.75, facing: 's', against: 'n' },
            { type: 'sofa', x: 1.4, y: 2.1, w: 1.9, h: 0.95, facing: 'e', against: 'w' },
            { type: 'table_round', x: 5.6, y: 1.65, w: 1.65, h: 1.65, facing: 's' },
            { type: 'stool', x: 2.0, y: 3.18, w: 0.62, h: 0.62, facing: 's' },
            { type: 'stool', x: 2.85, y: 3.18, w: 0.62, h: 0.62, facing: 's' },
            { type: 'planter', x: 7.05, y: 3.05, w: 0.75, h: 0.75, facing: 'w' },
            { type: 'doormat', x: 4.35, y: 3.35, w: 1.3, h: 0.55, facing: 's' },
        ]
        : [
            { type: 'counter', x: 1.5, y: 0.5, w: 3.6, h: 0.9, facing: 's', against: 'n' },
            { type: 'bookshelf', x: 5.5, y: 0.35, w: 2.1, h: 0.78, facing: 's', against: 'n' },
            { type: 'table_round', x: 2.0, y: 1.9, w: 1.65, h: 1.65, facing: 's' },
            { type: 'table_round', x: 5.6, y: 1.8, w: 1.65, h: 1.65, facing: 's' },
        ];

    const shopBProps = wv === 'modern'
        ? [
            { type: 'fridge', x: 11.35, y: 0.25, w: 5.2, h: 0.72, facing: 's', against: 'n' },
            { type: 'fridge', x: 18.05, y: 0.55, w: 0.72, h: 2.8, facing: 'w', against: 'e' },
            { type: 'shelf', x: 11.7, y: 1.45, w: 3.1, h: 0.68, facing: 's' },
            { type: 'shelf', x: 11.7, y: 2.45, w: 3.1, h: 0.68, facing: 'n' },
            { type: 'counter', x: 15.65, y: 1.95, w: 2.0, h: 0.92, facing: 'w' },
            { type: 'stool', x: 16.3, y: 3.2, w: 0.6, h: 0.6, facing: 's' },
            { type: 'stool', x: 17.15, y: 3.2, w: 0.6, h: 0.6, facing: 's' },
            { type: 'doormat', x: 14.0, y: 3.35, w: 1.4, h: 0.55, facing: 's' },
        ]
        : [
            { type: 'bookshelf', x: 11.4, y: 0.3, w: 4.5, h: 0.78, facing: 's', against: 'n' },
            { type: 'shelf', x: 11.8, y: 1.8, w: 3.0, h: 0.75, facing: 's' },
            { type: 'counter', x: 15.8, y: 1.8, w: 2.4, h: 0.9, facing: 'w' },
            { type: 'chest', x: 17.2, y: 0.45, w: 1.4, h: 0.8, facing: 's' },
        ];

    const streetProps = wv === 'modern'
        ? [
            { type: 'crosswalk', x: 8.6, y: 5.12, w: 2.4, h: 2.36, facing: 's' },
            { type: 'manhole', x: 5.6, y: 5.55, w: 0.68, h: 0.68, facing: 's' },
            { type: 'manhole', x: 12.8, y: 6.75, w: 0.68, h: 0.68, facing: 's' },
            { type: 'car', x: 2.1, y: 5.25, w: 2.45, h: 1.15, facing: 'e' },
            { type: 'car', x: 14.2, y: 6.45, w: 2.45, h: 1.15, facing: 'w' },
            { type: 'parasol', x: 8.75, y: 1.05, w: 1.65, h: 1.65, facing: 's' },
            { type: 'vending', x: 9.05, y: 3.15, w: 1.15, h: 0.72, facing: 's' },
            { type: 'bike_rack', x: 17.5, y: 4.15, w: 1.8, h: 0.72, facing: 's' },
            { type: 'planter', x: 0.9, y: 4.18, w: 0.72, h: 0.68, facing: 's' },
            { type: 'planter', x: 11.1, y: 4.18, w: 0.72, h: 0.68, facing: 's' },
        ]
        : wv === 'apocalypse'
            ? [
                { type: 'wreck', x: 2.4, y: 5.35, w: 2.5, h: 1.22, facing: 'e' },
                { type: 'barricade', x: 12.2, y: 5.8, w: 2.4, h: 0.85, facing: 's' },
                { type: 'rubble', x: 8.8, y: 2.2, w: 1.5, h: 1.2, facing: 's' },
            ]
            : wv === 'ancient' || wv === 'fantasy'
                ? [
                    { type: 'cart', x: 2.6, y: 5.45, w: 2.15, h: 1.2, facing: 'e' },
                    { type: 'market_stall', x: 8.5, y: 1.4, w: 2.0, h: 1.6, facing: 's' },
                ]
                : [];

    return {
        columns: 20, rows: 13, ground: walkGround, cover: 'outdoor',
        areas: [
            { x: 1, y: 0, w: 7, h: 4, ground: shopAGround, name: wvChoice(wv, { modern: '街角书咖', ancient: '临河茶楼', fantasy: '渡口旅店', scifi: '全息饮吧', apocalypse: '街角哨所', taisho: '浪漫茶房', magic: '占星书局', horror: '旧档案铺', default: '街角店铺' }), cover: 'indoor', elev: 0.2 },
            { x: 11, y: 0, w: 8, h: 4, ground: shopBGround, name: wvChoice(wv, { modern: '24h 便利店', ancient: '绸缎杂货庄', fantasy: '旅人杂货', scifi: '义体补给店', apocalypse: '旧物资铺', taisho: '洋品百货', magic: '炼金百货', horror: '歇业药局', default: '临街商铺' }), cover: 'indoor', elev: 0.2 },
            { x: 0, y: 5, w: 20, h: 2.6, ground: roadGround, name: wv === 'ancient' ? '临河长街' : '沿河主路', cover: 'outdoor', elev: 0 },
            { x: 0, y: 7.6, w: 20, h: 2.0, ground: walkGround, name: wv === 'ancient' ? '临水石阑' : '河畔步道', cover: 'outdoor', elev: 0 },
            { x: 0, y: 9.6, w: 20, h: 3.4, ground: 'water', name: wv === 'scifi' ? '冷却水道' : '临河水道', cover: 'outdoor', elev: -1 },
        ],
        walls: [...boxWalls(1, 0, 7, 4), ...boxWalls(11, 0, 8, 4)],
        doors: [
            { x: 4.2, y: 4, axis: 'h', length: 1.6, swing: -1, kind: doorKind },
            { x: 13.8, y: 4, axis: 'h', length: 1.8, swing: -1, double: true, kind: doorKind },
        ],
        windows: [
            { x: 1.5, y: 4, axis: 'h', length: 2.3 }, { x: 6.1, y: 4, axis: 'h', length: 1.5 },
            { x: 11.4, y: 4, axis: 'h', length: 2.0 }, { x: 16.0, y: 4, axis: 'h', length: 2.5 },
        ],
        props: [
            { type: 'bridge', x: 8.3, y: 9.35, w: 3.0, h: 3.65, facing: 's', label: wv === 'ancient' ? '青石拱桥' : '跨河步道桥' },
            { type: 'fence', x: 0.3, y: 9.25, w: 7.7, h: 0.3, facing: 's' },
            { type: 'fence', x: 11.6, y: 9.25, w: 8.1, h: 0.3, facing: 's' },
            { type: lampType, x: 3.0, y: 8.1, w: 0.72, h: 0.72, facing: 's' },
            { type: lampType, x: 7.4, y: 8.1, w: 0.72, h: 0.72, facing: 's' },
            { type: lampType, x: 12.2, y: 8.1, w: 0.72, h: 0.72, facing: 's' },
            { type: lampType, x: 17.0, y: 8.1, w: 0.72, h: 0.72, facing: 's' },
            { type: 'bench', x: 4.3, y: 8.12, w: 2.3, h: 0.68, facing: 's' },
            { type: 'bench', x: 13.7, y: 8.12, w: 2.3, h: 0.68, facing: 's' },
            { type: treeType, x: 0.6, y: 7.62, w: 1.85, h: 1.85, facing: 's' },
            { type: treeType, x: 17.7, y: 7.62, w: 1.85, h: 1.85, facing: 's' },
            ...shopAProps,
            ...shopBProps,
            ...streetProps,
        ],
        landmarks: [],
        actors: [],
        notes: noteText ? [{ text: noteText, x: 6.1, y: 8.5 }] : [],
    };
}

// ── 2. 书店 / 便利商铺（高密度书架陈列与阅读沙发角） ──
function buildBookstoreOrShop(wv, pal, _rng, noteText, description = '') {
    const shelfType = /书|馆|阁|堂/.test(description) || wv !== 'apocalypse' ? 'bookshelf' : 'shelf';
    const lampType = wvChoice(wv, { ancient: 'lantern', taisho: 'gas_lamp', scifi: 'console', magic: 'crystal', default: 'streetlamp' });
    const doorKind = wv === 'scifi' ? 'airlock' : wv === 'modern' || wv === 'taisho' || wv === 'ancient' ? 'sliding' : 'door';
    const readingTable = wv === 'taisho' ? 'low_table' : wv === 'scifi' ? 'holo_table' : 'desk';

    return {
        columns: 20, rows: 13, ground: pal.surroundGround, cover: 'indoor',
        areas: [
            { x: 0, y: 10.8, w: 20, h: 2.2, ground: pal.streetGround, name: '店前街路', cover: 'outdoor', elev: -0.2 },
            { x: 2, y: 1, w: 10, h: 9, ground: pal.indoorGround, name: wvChoice(wv, { ancient: '藏书前堂', scifi: '数据阅览舱', magic: '魔导书库', default: '书架阅览区' }), cover: 'indoor', elev: 0 },
            { x: 12, y: 1, w: 6, h: 5, ground: wv === 'modern' ? 'tile' : pal.indoorGround, name: wvChoice(wv, { modern: '手冲吧台区', ancient: '内斋珍本室', scifi: '核心档案舱', magic: '禁书内室', horror: '上锁资料室', default: '珍本内室' }), cover: 'indoor', elev: 0 },
            { x: 12, y: 6, w: 6, h: 4, ground: wv === 'taisho' ? 'tatami' : pal.indoorGround, name: '窗边阅读角', cover: 'indoor', elev: 0 },
        ],
        walls: [
            ...boxWalls(2, 1, 16, 9),
            [12, 1, 12, 6], [12, 6, 18, 6],
        ],
        doors: [
            { x: 6.2, y: 10, axis: 'h', length: 2.0, swing: -1, double: true, kind: doorKind },
            { x: 12, y: 3.2, axis: 'v', length: 1.5, swing: 1, kind: doorKind },
        ],
        windows: [
            { x: 2.8, y: 10, axis: 'h', length: 2.6 },
            { x: 9.0, y: 10, axis: 'h', length: 2.4 },
            { x: 13.2, y: 10, axis: 'h', length: 3.8 },
            { x: 18, y: 6.8, axis: 'v', length: 2.4 },
            { x: 4.5, y: 1, axis: 'h', length: 2.8 },
        ],
        props: [
            { type: 'roof_block', x: 0, y: 1.2, w: 1.5, h: 7.8, facing: 'e' },
            { type: 'roof_block', x: 18.5, y: 1.2, w: 1.5, h: 7.8, facing: 'w' },
            { type: 'rug', x: 8.2, y: 6.4, w: 3.2, h: 2.5, facing: 's' },
            { type: 'doormat', x: 6.5, y: 9.25, w: 1.4, h: 0.55, facing: 's' },
            { type: 'counter', x: 8.1, y: 1.8, w: 3.3, h: 0.95, facing: 's', label: wv === 'ancient' ? '掌柜账台' : '收银吧台' },
            { type: 'stool', x: 8.6, y: 3.05, w: 0.64, h: 0.64, facing: 'n' },
            { type: 'stool', x: 9.8, y: 3.05, w: 0.64, h: 0.64, facing: 'n' },
            { type: shelfType, x: 2.4, y: 1.28, w: 5.1, h: 0.78, facing: 's', against: 'n' },
            { type: shelfType, x: 2.5, y: 3.35, w: 4.4, h: 0.78, facing: 's' },
            { type: shelfType, x: 2.5, y: 5.35, w: 4.4, h: 0.78, facing: 's' },
            { type: shelfType, x: 2.4, y: 7.4, w: 3.4, h: 0.78, facing: 's' },
            { type: 'sofa', x: 8.6, y: 6.8, w: 2.3, h: 0.95, facing: 's' },
            { type: 'table_round', x: 9.1, y: 8.0, w: 1.35, h: 1.35, facing: 's' },
            { type: shelfType, x: 12.5, y: 1.28, w: 4.8, h: 0.78, facing: 's', against: 'n' },
            { type: 'desk', x: 14.0, y: 3.1, w: 2.4, h: 1.1, facing: 's' },
            { type: 'planter', x: 16.8, y: 4.8, w: 0.82, h: 0.82, facing: 'w' },
            { type: readingTable, x: 13.8, y: 7.25, w: 2.5, h: 1.28, facing: 's', label: '窗边阅读桌' },
            { type: 'chair', x: 14.6, y: 6.32, w: 0.78, h: 0.75, facing: 's' },
            { type: 'chair', x: 14.6, y: 8.75, w: 0.78, h: 0.75, facing: 'n' },
            { type: 'planter', x: 2.4, y: 8.8, w: 0.88, h: 0.88, facing: 'e' },
            { type: lampType, x: 4.6, y: 10.18, w: 0.72, h: 0.72, facing: 's' },
            { type: lampType, x: 11.4, y: 10.18, w: 0.72, h: 0.72, facing: 's' },
            ...(wv === 'modern' ? [
                { type: 'crosswalk', x: 6.0, y: 10.9, w: 2.4, h: 1.9, facing: 's' },
                { type: 'bike_rack', x: 15.0, y: 10.12, w: 1.8, h: 0.62, facing: 's' },
                { type: 'vending', x: 17.2, y: 10.1, w: 1.1, h: 0.66, facing: 's' },
                { type: 'car', x: 1.5, y: 11.2, w: 2.45, h: 1.15, facing: 'e' },
            ] : []),
        ],
        landmarks: [],
        actors: [],
        notes: noteText ? [{ text: noteText, x: 6.8, y: 6.8 }] : [],
    };
}

// ── 3. 茶馆 / 客栈 / 大正浪漫茶房 / 现代咖啡厅（按世界观差异化平面） ──
function buildCafeOrTavern(wv, pal, _rng, noteText) {
    // 大正浪漫专属：西式木地板卡座洋室 + 抬高八叠和室茶席 + 樱花庭院缘侧（和洋折衷）
    if (wv === 'taisho') {
        return {
            columns: 20, rows: 13, ground: 'cobble', cover: 'indoor',
            areas: [
                { x: 0, y: 11.2, w: 20, h: 1.8, ground: 'cobble', name: '门前石街', cover: 'outdoor', elev: -0.2 },
                { x: 1, y: 1, w: 9, h: 9, ground: 'wood', name: '浪漫馆洋室', cover: 'indoor', elev: 0 },
                { x: 10, y: 1, w: 5, h: 9, ground: 'tatami', name: '八叠和室茶席', cover: 'indoor', elev: 0.2 },
                { x: 15, y: 2, w: 4, h: 8, ground: 'wood', name: '樱庭缘侧', cover: 'outdoor', elev: 0.1 },
            ],
            walls: [
                ...boxWalls(1, 1, 14, 9),
                [10, 1, 10, 10],
            ],
            doors: [
                { x: 4.6, y: 10, axis: 'h', length: 2.0, swing: -1, double: true, kind: 'door' },
                { x: 10, y: 4.8, axis: 'v', length: 1.8, swing: 1, kind: 'sliding' },
                { x: 15, y: 5.0, axis: 'v', length: 2.0, swing: -1, kind: 'sliding' },
            ],
            windows: [
                { x: 1.8, y: 10, axis: 'h', length: 2.2 },
                { x: 7.2, y: 10, axis: 'h', length: 2.2 },
                { x: 3.2, y: 1, axis: 'h', length: 3.4 },
                { x: 11.4, y: 1, axis: 'h', length: 2.4 },
                { x: 15, y: 2.4, axis: 'v', length: 1.8 },
                { x: 15, y: 7.4, axis: 'v', length: 1.8 },
            ],
            props: [
                { type: 'rug', x: 3.8, y: 4.2, w: 3.6, h: 4.8, facing: 's' },
                { type: 'counter', x: 2.2, y: 1.6, w: 5.4, h: 0.95, facing: 's', label: '洋酒咖啡吧台' },
                { type: 'stool', x: 3.0, y: 2.85, w: 0.66, h: 0.66, facing: 'n' },
                { type: 'stool', x: 4.5, y: 2.85, w: 0.66, h: 0.66, facing: 'n' },
                { type: 'stool', x: 6.0, y: 2.85, w: 0.66, h: 0.66, facing: 'n' },
                { type: 'gramophone', x: 8.3, y: 1.5, w: 1.1, h: 1.1, facing: 'w', label: '黄铜留声机' },
                { type: 'sofa', x: 1.35, y: 4.4, w: 1.0, h: 2.1, facing: 'e', against: 'w' },
                { type: 'table_round', x: 2.55, y: 4.7, w: 1.55, h: 1.55, facing: 's' },
                { type: 'sofa', x: 1.35, y: 7.1, w: 1.0, h: 2.1, facing: 'e', against: 'w' },
                { type: 'table_round', x: 2.55, y: 7.4, w: 1.55, h: 1.55, facing: 's' },
                { type: 'planter', x: 8.6, y: 8.6, w: 0.88, h: 0.88, facing: 'w' },
                { type: 'screen', x: 10.6, y: 1.4, w: 3.6, h: 0.65, facing: 's' },
                { type: 'low_table', x: 11.3, y: 3.6, w: 2.4, h: 1.5, facing: 's' },
                { type: 'cushion', x: 12.1, y: 2.65, w: 0.78, h: 0.78, facing: 's' },
                { type: 'cushion', x: 12.1, y: 5.3, w: 0.78, h: 0.78, facing: 'n' },
                { type: 'low_table', x: 11.3, y: 7.1, w: 2.4, h: 1.4, facing: 's' },
                { type: 'cushion', x: 12.1, y: 8.7, w: 0.78, h: 0.78, facing: 'n' },
                { type: 'fence', x: 18.65, y: 2.0, w: 0.3, h: 8.0, facing: 'w' },
                { type: 'table_round', x: 16.0, y: 3.2, w: 1.75, h: 1.75, facing: 's' },
                { type: 'table_round', x: 16.0, y: 6.8, w: 1.75, h: 1.75, facing: 's' },
                { type: 'sakura', x: 17.4, y: 0.15, w: 2.3, h: 2.3, facing: 's' },
                { type: 'sakura', x: 17.5, y: 9.6, w: 2.2, h: 2.2, facing: 's' },
                { type: 'lantern', x: 19.0, y: 5.4, w: 0.85, h: 0.85, facing: 'w' },
                { type: 'gas_lamp', x: 3.6, y: 10.3, w: 0.78, h: 0.78, facing: 's' },
                { type: 'gas_lamp', x: 8.8, y: 10.3, w: 0.78, h: 0.78, facing: 's' },
            ],
            landmarks: [],
            actors: [],
            notes: noteText ? [{ text: noteText, x: 6.2, y: 7.8 }] : [],
        };
    }

    // 古代江南水榭客栈专属：大堂八仙桌 + 屏风账台 + 双眼柴灶水缸茶厨 + 临荷塘轩廊琴席
    if (wv === 'ancient') {
        return {
            columns: 20, rows: 13, ground: 'flagstone', cover: 'indoor',
            areas: [
                { x: 17.6, y: 0, w: 2.4, h: 13, ground: 'water', name: '听雨荷塘', cover: 'outdoor', elev: -0.8 },
                { x: 1, y: 1, w: 12, h: 9, ground: 'wood', name: '客栈大堂', cover: 'indoor', elev: 0 },
                { x: 1, y: 1, w: 5, h: 4, ground: 'stone', name: '茶房灶间', cover: 'indoor', elev: 0 },
                { x: 13, y: 1.5, w: 4.5, h: 8, ground: 'wood', name: '听雨轩廊', cover: 'outdoor', elev: 0.1 },
            ],
            walls: [
                ...boxWalls(1, 1, 12, 9),
                [1, 5, 6, 5], [6, 1, 6, 5],
            ],
            doors: [
                { x: 6.0, y: 10, axis: 'h', length: 2.2, swing: -1, double: true, kind: 'gate' },
                { x: 3.2, y: 5, axis: 'h', length: 1.3, swing: -1, kind: 'door' },
                { x: 13, y: 4.6, axis: 'v', length: 1.8, swing: -1, kind: 'sliding' },
            ],
            windows: [
                { x: 2.2, y: 10, axis: 'h', length: 2.4 },
                { x: 9.4, y: 10, axis: 'h', length: 2.6 },
                { x: 7.6, y: 1, axis: 'h', length: 3.4 },
                { x: 13, y: 2.1, axis: 'v', length: 1.8 },
                { x: 13, y: 7.0, axis: 'v', length: 1.8 },
            ],
            props: [
                { type: 'stove', x: 1.4, y: 1.35, w: 2.6, h: 0.95, facing: 's', against: 'n' },
                { type: 'water_vat', x: 4.6, y: 1.4, w: 1.0, h: 1.0, facing: 's' },
                { type: 'shelf', x: 1.35, y: 2.8, w: 0.8, h: 1.8, facing: 'e', against: 'w' },
                { type: 'table', x: 4.2, y: 3.2, w: 1.4, h: 1.1, facing: 'w' },
                { type: 'screen', x: 7.2, y: 1.35, w: 4.4, h: 0.58, facing: 's' },
                { type: 'counter', x: 7.0, y: 2.15, w: 4.8, h: 0.92, facing: 's', label: '掌柜账台' },
                { type: 'pillar', x: 6.0, y: 6.4, w: 0.78, h: 0.78, facing: 's' },
                { type: 'pillar', x: 11.4, y: 6.4, w: 0.78, h: 0.78, facing: 's' },
                { type: 'bookshelf', x: 11.85, y: 1.6, w: 0.8, h: 2.4, facing: 'w', against: 'e' },
                { type: 'table', x: 2.1, y: 6.2, w: 1.85, h: 1.85, facing: 's', label: '靠窗八仙桌' },
                { type: 'table', x: 8.6, y: 5.2, w: 1.85, h: 1.85, facing: 's' },
                { type: 'table_round', x: 9.2, y: 7.6, w: 1.75, h: 1.75, facing: 's' },
                { type: 'incense', x: 6.2, y: 3.4, w: 0.75, h: 0.75, facing: 's' },
                { type: 'fence', x: 17.15, y: 1.5, w: 0.32, h: 8.0, facing: 'w' },
                { type: 'zither_table', x: 14.1, y: 2.3, w: 2.3, h: 1.15, facing: 's', label: '临水琴案' },
                { type: 'cushion', x: 14.9, y: 3.65, w: 0.75, h: 0.75, facing: 'n' },
                { type: 'table_round', x: 14.3, y: 6.8, w: 1.8, h: 1.8, facing: 's' },
                { type: 'lantern', x: 16.5, y: 1.8, w: 0.76, h: 0.76, facing: 'w' },
                { type: 'lantern', x: 16.5, y: 8.5, w: 0.76, h: 0.76, facing: 'w' },
                { type: 'lantern', x: 5.0, y: 10.25, w: 0.78, h: 0.78, facing: 's' },
                { type: 'lantern', x: 8.4, y: 10.25, w: 0.78, h: 0.78, facing: 's' },
                { type: 'bamboo', x: 14.8, y: 0.05, w: 2.1, h: 1.6, facing: 's' },
                { type: 'bamboo', x: 0.1, y: 9.8, w: 1.9, h: 1.9, facing: 's' },
                { type: 'rockery', x: 14.2, y: 10.1, w: 1.9, h: 1.4, facing: 's' },
            ],
            landmarks: [],
            actors: [],
            notes: noteText ? [{ text: noteText, x: 5.4, y: 8.2 }] : [],
        };
    }

    // 现代精品咖啡馆 / 通用酒馆
    const tableMain = wv === 'scifi' ? 'holo_table' : wv === 'fantasy' ? 'table_long' : 'table_round';
    const patioGround = wv === 'modern' ? 'tile' : 'flagstone';
    const doorKind = wv === 'scifi' ? 'airlock' : wv === 'modern' ? 'sliding' : 'door';

    return {
        columns: 20, rows: 13, ground: pal.surroundGround, cover: 'indoor',
        areas: [
            { x: 0, y: 11.2, w: 20, h: 1.8, ground: pal.streetGround, name: '门前街巷', cover: 'outdoor', elev: -0.2 },
            { x: 1, y: 1, w: 13, h: 9, ground: pal.indoorGround, name: wvChoice(wv, { modern: '咖啡馆堂食区', fantasy: '酒馆长厅', scifi: '全息吧台舱', apocalypse: '据点休息室', magic: '星辉茶叙厅', horror: '昏暗食堂', default: '主厅' }), cover: 'indoor', elev: 0 },
            { x: 1, y: 1, w: 5, h: 4, ground: wv === 'modern' || wv === 'scifi' ? 'tile' : 'stone', name: wvChoice(wv, { modern: '烘焙与萃取间', fantasy: '酒窖备餐间', scifi: '合成调制间', default: '吧台后厨' }), cover: 'indoor', elev: 0 },
            { x: 14, y: 2, w: 5, h: 8, ground: patioGround, name: wvChoice(wv, { modern: '露天花园座', fantasy: '院落露天席', scifi: '观景舷廊', magic: '月光花廊', default: '露台雅座' }), cover: 'outdoor', elev: 0 },
        ],
        walls: [
            ...boxWalls(1, 1, 13, 9),
            [1, 5, 6, 5], [6, 1, 6, 5],
        ],
        doors: [
            { x: 6.5, y: 10, axis: 'h', length: 2.0, swing: -1, double: true, kind: doorKind },
            { x: 3.2, y: 5, axis: 'h', length: 1.4, swing: 1, kind: doorKind },
            { x: 14, y: 5.2, axis: 'v', length: 1.8, swing: -1, kind: doorKind },
        ],
        windows: [
            { x: 2.4, y: 10, axis: 'h', length: 2.6 },
            { x: 9.6, y: 10, axis: 'h', length: 3.0 },
            { x: 8.0, y: 1, axis: 'h', length: 3.4 },
            { x: 14, y: 2.6, axis: 'v', length: 1.8 },
            { x: 14, y: 7.4, axis: 'v', length: 1.8 },
        ],
        props: [
            { type: 'fence', x: 18.6, y: 2.0, w: 0.32, h: 8.0, facing: 'w' },
            { type: 'counter', x: 6.8, y: 1.9, w: 5.4, h: 0.95, facing: 's', label: '吧台' },
            { type: 'stool', x: 7.5, y: 3.2, w: 0.68, h: 0.68, facing: 'n' },
            { type: 'stool', x: 9.0, y: 3.2, w: 0.68, h: 0.68, facing: 'n' },
            { type: 'stool', x: 10.5, y: 3.2, w: 0.68, h: 0.68, facing: 'n' },
            { type: wv === 'modern' ? 'fridge' : 'hearth', x: 1.4, y: 1.35, w: 2.8, h: 0.85, facing: 's', against: 'n' },
            { type: 'shelf', x: 1.35, y: 2.7, w: 0.78, h: 1.8, facing: 'e', against: 'w' },
            { type: 'sofa', x: 1.4, y: 5.8, w: 1.0, h: 2.4, facing: 'e', against: 'w' },
            { type: tableMain, x: 2.6, y: 6.2, w: tableMain === 'table_long' ? 2.8 : 1.85, h: tableMain === 'table_long' ? 1.2 : 1.85, facing: 's', label: '靠窗座' },
            { type: tableMain, x: 9.8, y: 6.4, w: tableMain === 'table_long' ? 2.8 : 1.85, h: tableMain === 'table_long' ? 1.2 : 1.85, facing: 's' },
            { type: 'planter', x: 12.8, y: 8.7, w: 0.85, h: 0.85, facing: 'w' },
            { type: wv === 'modern' ? 'parasol' : 'table_round', x: 15.3, y: 2.9, w: 2.0, h: 2.0, facing: 's' },
            { type: wv === 'modern' ? 'parasol' : 'table_round', x: 15.3, y: 6.9, w: 2.0, h: 2.0, facing: 's' },
            { type: 'tree', x: 17.2, y: 0.25, w: 2.0, h: 2.0, facing: 's' },
            { type: 'planter', x: 0.2, y: 10.1, w: 1.0, h: 1.0, facing: 's' },
        ],
        landmarks: [],
        actors: [],
        notes: noteText ? [{ text: noteText, x: 7.2, y: 8.2 }] : [],
    };
}

// ── 4. 教室 / 书院讲堂 ──
function buildClassroom(wv, pal, _rng, noteText) {
    const deskType = wv === 'magic' ? 'alembic' : wv === 'ancient' ? 'zither_table' : wv === 'scifi' ? 'console' : 'desk';
    const doorKind = wv === 'scifi' ? 'airlock' : 'sliding';
    const desks = [];
    for (const rowY of [4.4, 6.6, 8.8]) {
        for (const colX of [3.3, 7.1, 10.9]) {
            desks.push({ type: deskType, x: colX, y: rowY, w: 2.15, h: 0.95, facing: 'n' });
            desks.push({ type: 'chair', x: colX + 0.68, y: rowY + 1.0, w: 0.78, h: 0.72, facing: 'n' });
        }
    }
    return {
        columns: 20, rows: 13, ground: wv === 'modern' ? 'grass' : pal.surroundGround, cover: 'indoor',
        areas: [
            { x: 2, y: 1, w: 13, h: 11, ground: pal.indoorGround, name: wvChoice(wv, { ancient: '明伦讲堂', magic: '魔导教室', scifi: '战术简报室', default: '教室' }), cover: 'indoor', elev: 0 },
            { x: 15, y: 1, w: 3, h: 11, ground: wv === 'modern' ? 'tile' : pal.indoorGround, name: '教学走廊', cover: 'indoor', elev: 0 },
        ],
        walls: [
            ...boxWalls(2, 1, 16, 11),
            [15, 1, 15, 12],
        ],
        doors: [
            { x: 15, y: 2.2, axis: 'v', length: 1.5, swing: -1, kind: doorKind },
            { x: 15, y: 9.2, axis: 'v', length: 1.5, swing: -1, kind: doorKind },
        ],
        windows: [
            { x: 2, y: 2.6, axis: 'v', length: 2.2 },
            { x: 2, y: 5.8, axis: 'v', length: 2.2 },
            { x: 2, y: 9.0, axis: 'v', length: 2.0 },
            { x: 18, y: 3.5, axis: 'v', length: 2.4 },
            { x: 18, y: 7.5, axis: 'v', length: 2.4 },
        ],
        props: [
            { type: 'notice_board', x: 5.0, y: 1.15, w: 6.4, h: 0.42, facing: 's', against: 'n', label: wv === 'magic' ? '星轨黑板' : '黑板' },
            { type: 'podium', x: 7.0, y: 2.05, w: 2.5, h: 1.05, facing: 's', label: '讲台' },
            { type: 'bookshelf', x: 12.2, y: 1.28, w: 2.4, h: 0.78, facing: 's', against: 'n' },
            ...desks,
            { type: wv === 'modern' ? 'locker' : 'bookshelf', x: 3.3, y: 11.0, w: 8.8, h: 0.75, facing: 'n', against: 's' },
            { type: 'planter', x: 13.8, y: 10.8, w: 0.85, h: 0.85, facing: 'w' },
            { type: wv === 'modern' ? 'vending' : 'bench', x: 16.0, y: 5.6, w: 1.6, h: 0.75, facing: 'w' },
            { type: wv === 'taisho' || wv === 'modern' ? 'sakura' : 'tree', x: 0.1, y: 3.0, w: 1.75, h: 1.75, facing: 's' },
            { type: 'tree', x: 0.1, y: 8.2, w: 1.75, h: 1.75, facing: 's' },
        ],
        landmarks: [],
        actors: [],
        notes: noteText ? [{ text: noteText, x: 4.2, y: 3.3 }] : [],
    };
}

// ── 5. 冒险者公会大厅 / 议事正堂（西幻标杆：长木宴桌、橡木酒桶、武器盾牌架、壁炉暖光、纹章地毯） ──
function buildGuildOrHall(wv, pal, _rng, noteText) {
    const centerProp = wv === 'magic' ? 'magic_circle' : wv === 'scifi' ? 'holo_table' : 'rug';
    return {
        columns: 20, rows: 13, ground: pal.surroundGround, cover: 'indoor',
        areas: [
            { x: 1, y: 1, w: 18, h: 11, ground: pal.indoorGround, name: wvChoice(wv, { modern: '办事大厅', ancient: '议事正堂', fantasy: '公会大厅', scifi: '空间站中枢厅', apocalypse: '指挥大厅', taisho: '公馆正厅', magic: '魔导议事厅', horror: '旧馆门厅', default: '正厅' }), cover: 'indoor', elev: 0 },
            { x: 14, y: 1, w: 5, h: 5, ground: wv === 'fantasy' ? 'stone' : pal.indoorGround, name: wvChoice(wv, { ancient: '卷宗房', scifi: '加密主机室', fantasy: '悬赏档案室', default: '档案室' }), cover: 'indoor', elev: 0 },
        ],
        walls: [
            ...boxWalls(1, 1, 18, 11),
            [14, 1, 14, 6], [14, 6, 19, 6],
        ],
        doors: [
            { x: 8.6, y: 12, axis: 'h', length: 2.6, swing: -1, double: true, kind: wv === 'scifi' ? 'airlock' : 'gate' },
            { x: 15.6, y: 6, axis: 'h', length: 1.5, swing: -1, kind: 'door' },
        ],
        windows: [
            { x: 1, y: 3.4, axis: 'v', length: 2.0 }, { x: 1, y: 8.0, axis: 'v', length: 2.0 },
            { x: 19, y: 7.4, axis: 'v', length: 2.2 }, { x: 3.6, y: 1, axis: 'h', length: 2.4 }, { x: 10.6, y: 1, axis: 'h', length: 2.4 },
        ],
        props: [
            { type: centerProp, x: 7.5, y: 6.2, w: 4.8, h: 4.4, facing: 's' },
            { type: wv === 'scifi' ? 'reactor' : wv === 'ancient' ? 'screen' : 'hearth', x: 7.0, y: 1.25, w: 2.8, h: 1.0, facing: 's', against: 'n' },
            { type: wv === 'fantasy' ? 'weapon_rack' : 'bookshelf', x: 1.4, y: 1.3, w: 2.0, h: 0.78, facing: 's', against: 'n' },
            { type: 'counter', x: 4.8, y: 3.35, w: 6.8, h: 0.98, facing: 's', label: wv === 'ancient' ? '执事案台' : wv === 'scifi' ? '主控接待台' : '委托柜台' },
            { type: 'stool', x: 5.8, y: 4.55, w: 0.65, h: 0.65, facing: 'n' },
            { type: 'stool', x: 8.0, y: 4.55, w: 0.65, h: 0.65, facing: 'n' },
            { type: 'stool', x: 10.2, y: 4.55, w: 0.65, h: 0.65, facing: 'n' },
            { type: 'notice_board', x: 1.28, y: 5.1, w: 0.52, h: 2.6, facing: 'e', against: 'w', label: wv === 'ancient' ? '告示牌' : '委托布告板' },
            { type: 'pillar', x: 4.4, y: 5.8, w: 0.85, h: 0.85, facing: 's' },
            { type: 'pillar', x: 4.4, y: 9.6, w: 0.85, h: 0.85, facing: 's' },
            { type: 'pillar', x: 13.0, y: 5.8, w: 0.85, h: 0.85, facing: 's' },
            { type: 'pillar', x: 13.0, y: 9.6, w: 0.85, h: 0.85, facing: 's' },
            { type: 'table_long', x: 1.8, y: 8.1, w: 2.4, h: 1.45, facing: 's' },
            { type: 'table_round', x: 2.0, y: 10.0, w: 1.65, h: 1.65, facing: 's' },
            { type: 'table_long', x: 14.8, y: 7.2, w: 3.2, h: 1.5, facing: 's' },
            { type: 'table_round', x: 15.6, y: 9.5, w: 1.75, h: 1.75, facing: 's' },
            { type: 'barrel', x: 12.4, y: 1.45, w: 0.85, h: 0.85, facing: 's' },
            { type: 'barrel', x: 12.4, y: 2.4, w: 0.85, h: 0.85, facing: 's' },
            { type: 'crate', x: 17.6, y: 10.6, w: 0.95, h: 0.95, facing: 'w' },
            { type: 'bookshelf', x: 14.4, y: 1.28, w: 4.1, h: 0.78, facing: 's', against: 'n' },
            { type: 'desk', x: 15.2, y: 3.05, w: 2.2, h: 1.1, facing: 's' },
            { type: 'chest', x: 17.5, y: 4.6, w: 1.15, h: 0.82, facing: 'w', against: 'e' },
            { type: 'brazier', x: 7.4, y: 12.12, w: 0.76, h: 0.76, facing: 's' },
            { type: 'brazier', x: 11.6, y: 12.12, w: 0.76, h: 0.76, facing: 's' },
            ...(wv === 'fantasy' ? [{ type: 'cart', x: 2.2, y: 12.02, w: 2.0, h: 0.92, facing: 'e' }] : []),
        ],
        landmarks: [],
        actors: [],
        notes: noteText ? [{ text: noteText, x: 6.4, y: 6.8 }] : [],
    };
}

// ── 6. 起居卧房 / 宅邸和室 ──
function buildBedroomOrHome(wv, pal, _rng, noteText) {
    const mainGround = wv === 'taisho' ? 'tatami' : pal.indoorGround;
    const doorKind = wv === 'taisho' || wv === 'ancient' || wv === 'modern' ? 'sliding' : wv === 'scifi' ? 'airlock' : 'door';
    return {
        columns: 20, rows: 13, ground: wv === 'modern' || wv === 'taisho' || wv === 'ancient' ? 'grass' : pal.surroundGround, cover: 'indoor',
        areas: [
            { x: 2, y: 1, w: 9, h: 9, ground: mainGround, name: wvChoice(wv, { modern: '起居客厅', ancient: '外间暖阁', taisho: '八叠居间', scifi: '乘员起居舱', apocalypse: '安全屋主间', default: '起居间' }), cover: 'indoor', elev: 0 },
            { x: 11, y: 1, w: 7, h: 9, ground: mainGround, name: wvChoice(wv, { ancient: '内寝闺阁', taisho: '寝间', scifi: '休眠卧舱', default: '卧室' }), cover: 'indoor', elev: 0 },
            { x: 2, y: 10, w: 16, h: 2, ground: wv === 'modern' ? 'tile' : 'wood', name: wvChoice(wv, { modern: '向阳露台', ancient: '雕花前廊', taisho: '庭前缘侧', scifi: '观星舷窗廊', default: '外廊' }), cover: 'outdoor', elev: 0 },
        ],
        walls: [
            ...boxWalls(2, 1, 16, 9),
            [11, 1, 11, 10],
        ],
        doors: [
            { x: 4.5, y: 1, axis: 'h', length: 1.5, swing: 1, kind: doorKind },
            { x: 11, y: 5.0, axis: 'v', length: 1.5, swing: 1, kind: doorKind },
            { x: 6.0, y: 10, axis: 'h', length: 2.2, swing: -1, kind: 'sliding' },
        ],
        windows: [
            { x: 13.0, y: 10, axis: 'h', length: 3.0 },
            { x: 18, y: 3.8, axis: 'v', length: 2.4 },
            { x: 2, y: 4.2, axis: 'v', length: 2.2 },
        ],
        props: [
            { type: 'fence', x: 2.0, y: 11.7, w: 16.0, h: 0.28, facing: 's' },
            { type: 'rug', x: 4.0, y: 4.2, w: 4.6, h: 3.2, facing: 's' },
            { type: wv === 'taisho' || wv === 'ancient' ? 'low_table' : 'sofa', x: 4.8, y: 4.6, w: 2.8, h: 1.2, facing: 's' },
            ...(wv === 'modern' ? [{ type: 'low_table', x: 5.2, y: 6.1, w: 2.0, h: 1.0, facing: 's' }] : []),
            { type: wv === 'ancient' ? 'screen' : 'bookshelf', x: 7.4, y: 1.28, w: 3.0, h: 0.78, facing: 's', against: 'n' },
            { type: 'planter', x: 2.4, y: 8.6, w: 0.85, h: 0.85, facing: 'e' },
            { type: 'rug', x: 13.6, y: 1.5, w: 4.0, h: 3.0, facing: 's' },
            { type: wv === 'scifi' ? 'cryo_pod' : 'bed', x: 14.6, y: 1.6, w: 2.9, h: 2.2, facing: 'w', against: 'e', label: wv === 'scifi' ? '休眠舱' : '床铺' },
            { type: 'desk', x: 13.4, y: 8.4, w: 2.5, h: 1.1, facing: 's', label: '窗边书桌' },
            { type: 'chair', x: 14.2, y: 7.5, w: 0.78, h: 0.75, facing: 's' },
            { type: 'wardrobe', x: 11.35, y: 1.28, w: 2.2, h: 0.82, facing: 's', against: 'n' },
            { type: 'planter', x: 2.8, y: 10.4, w: 0.9, h: 0.9, facing: 's' },
            { type: 'table_round', x: 14.2, y: 10.25, w: 1.45, h: 1.45, facing: 's' },
            { type: wv === 'taisho' ? 'sakura' : wv === 'ancient' ? 'bamboo' : 'tree', x: 0.15, y: 9.6, w: 1.8, h: 1.8, facing: 's' },
        ],
        landmarks: [],
        actors: [],
        notes: noteText ? [{ text: noteText, x: 6.2, y: 8.0 }] : [],
    };
}

// ── 7. 主控舰桥 / 炼金工坊（科幻与魔法标杆：高密度舰桥席位 vs 多环星轨炼金圣所） ──
function buildBridgeOrLab(wv, pal, _rng, noteText, isBridge = false) {
    if (wv === 'scifi' || isBridge) {
        return {
            columns: 20, rows: 13, ground: 'deck', cover: 'indoor',
            areas: [
                { x: 1, y: 1, w: 12, h: 11, ground: 'deck', name: '主控舰桥', cover: 'indoor', elev: 0 },
                { x: 13, y: 1, w: 6, h: 5, ground: 'deck', name: '反应堆机房', cover: 'indoor', elev: 0 },
                { x: 13, y: 6, w: 6, h: 6, ground: 'deck', name: '休眠与气闸舱', cover: 'indoor', elev: 0 },
            ],
            walls: [
                ...boxWalls(1, 1, 18, 11),
                [13, 1, 13, 12], [13, 6, 19, 6],
            ],
            doors: [
                { x: 13, y: 2.8, axis: 'v', length: 1.5, swing: 1, kind: 'airlock' },
                { x: 13, y: 8.2, axis: 'v', length: 1.6, swing: 1, kind: 'airlock' },
                { x: 5.8, y: 12, axis: 'h', length: 2.4, swing: -1, double: true, kind: 'airlock' },
            ],
            windows: [
                { x: 4.2, y: 1, axis: 'h', length: 5.6 },
                { x: 1, y: 4.4, axis: 'v', length: 3.4 },
            ],
            props: [
                { type: 'rug', x: 4.6, y: 4.6, w: 4.8, h: 4.0, facing: 's' },
                { type: 'holo_table', x: 5.6, y: 5.2, w: 2.8, h: 2.8, facing: 'n', label: '星图全息盘' },
                { type: 'console', x: 2.2, y: 1.8, w: 3.0, h: 1.0, facing: 's' },
                { type: 'chair', x: 3.3, y: 3.0, w: 0.78, h: 0.78, facing: 'n' },
                { type: 'console', x: 8.8, y: 1.8, w: 3.0, h: 1.0, facing: 's' },
                { type: 'chair', x: 9.9, y: 3.0, w: 0.78, h: 0.78, facing: 'n' },
                { type: 'console', x: 1.5, y: 5.2, w: 0.95, h: 2.6, facing: 'e', against: 'w' },
                { type: 'console', x: 11.4, y: 5.2, w: 0.95, h: 2.6, facing: 'w' },
                { type: 'server_rack', x: 1.8, y: 10.6, w: 3.4, h: 0.85, facing: 'n', against: 's' },
                { type: 'server_rack', x: 8.8, y: 10.6, w: 3.4, h: 0.85, facing: 'n', against: 's' },
                { type: 'pillar', x: 3.6, y: 8.4, w: 0.8, h: 0.8, facing: 's' },
                { type: 'pillar', x: 9.6, y: 8.4, w: 0.8, h: 0.8, facing: 's' },
                { type: 'reactor', x: 15.0, y: 2.3, w: 2.2, h: 2.2, facing: 's', label: '能量核心' },
                { type: 'server_rack', x: 14.0, y: 1.25, w: 4.2, h: 0.75, facing: 's', against: 'n' },
                { type: 'cryo_pod', x: 14.6, y: 6.7, w: 2.8, h: 1.15, facing: 's' },
                { type: 'cryo_pod', x: 14.6, y: 8.4, w: 2.8, h: 1.15, facing: 's' },
                { type: 'locker', x: 14.2, y: 10.8, w: 3.8, h: 0.78, facing: 'n', against: 's' },
            ],
            landmarks: [],
            actors: [],
            notes: noteText ? [{ text: noteText, x: 7.0, y: 9.3 }] : [],
        };
    }

    // 魔法炼金工坊 / 科研书斋
    const centerProp = wv === 'magic' ? 'magic_circle' : wv === 'apocalypse' ? 'generator' : 'table_long';
    const stationProp = wv === 'magic' ? 'alembic' : wv === 'fantasy' ? 'forge' : 'desk';
    return {
        columns: 20, rows: 13, ground: pal.surroundGround, cover: 'indoor',
        areas: [
            { x: 1, y: 1, w: 12, h: 11, ground: pal.indoorGround, name: wvChoice(wv, { magic: '星辉炼金工坊', ancient: '丹房书斋', apocalypse: '改装工坊', default: '研究工坊' }), cover: 'indoor', elev: 0 },
            { x: 13, y: 1, w: 6, h: 5, ground: 'tile', name: wvChoice(wv, { magic: '魔药标本室', default: '样本调配室' }), cover: 'indoor', elev: 0 },
            { x: 13, y: 6, w: 6, h: 6, ground: pal.indoorGround, name: wvChoice(wv, { magic: '秘宝典籍库', default: '器物储藏室' }), cover: 'indoor', elev: 0 },
        ],
        walls: [
            ...boxWalls(1, 1, 18, 11),
            [13, 1, 13, 12], [13, 6, 19, 6],
        ],
        doors: [
            { x: 13, y: 3.0, axis: 'v', length: 1.5, swing: 1, kind: 'door' },
            { x: 13, y: 8.2, axis: 'v', length: 1.5, swing: 1, kind: 'door' },
            { x: 5.8, y: 12, axis: 'h', length: 2.2, swing: -1, double: true, kind: 'gate' },
        ],
        windows: [
            { x: 4.2, y: 1, axis: 'h', length: 5.6 },
            { x: 1, y: 4.5, axis: 'v', length: 3.2 },
            { x: 19, y: 3.0, axis: 'v', length: 1.8 },
        ],
        props: [
            { type: centerProp, x: 5.2, y: 4.6, w: 3.6, h: 3.6, facing: 'n', label: wv === 'magic' ? '星轨炼成阵' : '核心工作台' },
            { type: stationProp, x: 2.0, y: 1.7, w: 2.8, h: 1.05, facing: 's' },
            { type: stationProp, x: 9.0, y: 1.7, w: 2.8, h: 1.05, facing: 's' },
            { type: 'altar', x: 5.8, y: 1.45, w: 2.4, h: 0.95, facing: 's', label: wv === 'magic' ? '魔导书立台' : '观测台' },
            { type: 'bookshelf', x: 1.6, y: 10.6, w: 3.6, h: 0.82, facing: 'n', against: 's' },
            { type: 'bookshelf', x: 8.8, y: 10.6, w: 3.6, h: 0.82, facing: 'n', against: 's' },
            { type: wv === 'magic' ? 'crystal' : 'pillar', x: 2.6, y: 4.8, w: 1.0, h: 1.0, facing: 's' },
            { type: wv === 'magic' ? 'crystal' : 'pillar', x: 10.4, y: 4.8, w: 1.0, h: 1.0, facing: 's' },
            { type: wv === 'magic' ? 'crystal' : 'candelabrum', x: 2.6, y: 8.0, w: 0.95, h: 0.95, facing: 's' },
            { type: wv === 'magic' ? 'crystal' : 'candelabrum', x: 10.4, y: 8.0, w: 0.95, h: 0.95, facing: 's' },
            { type: wv === 'magic' ? 'cauldron' : 'desk', x: 15.0, y: 2.4, w: 2.0, h: 2.0, facing: 's', label: wv === 'magic' ? '星辉坩埚' : '' },
            { type: 'shelf', x: 13.8, y: 1.28, w: 4.4, h: 0.76, facing: 's', against: 'n' },
            { type: 'bookshelf', x: 14.0, y: 6.4, w: 4.2, h: 0.8, facing: 's' },
            { type: 'bookshelf', x: 14.0, y: 10.6, w: 4.2, h: 0.8, facing: 'n', against: 's' },
            { type: 'chest', x: 17.2, y: 8.2, w: 1.2, h: 0.9, facing: 'w', against: 'e' },
        ],
        landmarks: [],
        actors: [],
        notes: noteText ? [{ text: noteText, x: 7.0, y: 9.2 }] : [],
    };
}

// ── 8. 恐怖废弃病栋长廊 / 诊室（恐怖标杆：病床隔帘、输液架、废弃轮椅、药械铁柜、隔离铁笼） ──
function buildWardCorridor(wv, pal, _rng, noteText) {
    const bedType = wv === 'horror' || wv === 'modern' || wv === 'apocalypse' ? 'gurney' : wv === 'scifi' ? 'cryo_pod' : 'bed';
    return {
        columns: 20, rows: 13, ground: pal.surroundGround, cover: 'indoor',
        areas: [
            { x: 1, y: 5, w: 18, h: 3, ground: 'tile', name: wv === 'horror' ? '第四病栋长廊' : '中央走廊', cover: 'indoor', elev: 0 },
            { x: 1, y: 1, w: 6, h: 4, ground: 'tile', name: wv === 'horror' ? '301号病房' : '一号诊室', cover: 'indoor', elev: 0 },
            { x: 7, y: 1, w: 6, h: 4, ground: 'tile', name: wv === 'horror' ? '302号观察室' : '二号病房', cover: 'indoor', elev: 0 },
            { x: 13, y: 1, w: 6, h: 4, ground: 'tile', name: wv === 'horror' ? '封锁药械室' : '值班药房', cover: 'indoor', elev: 0 },
            { x: 1, y: 8, w: 9, h: 4, ground: 'tile', name: '护士站与候诊区', cover: 'indoor', elev: 0 },
            { x: 10, y: 8, w: 9, h: 4, ground: 'tile', name: wv === 'horror' ? '旧档案暗室' : '处置室', cover: 'indoor', elev: 0 },
        ],
        walls: [
            ...boxWalls(1, 1, 18, 11),
            [1, 5, 19, 5], [1, 8, 19, 8],
            [7, 1, 7, 5], [13, 1, 13, 5], [10, 8, 10, 12],
        ],
        doors: [
            { x: 1, y: 5.8, axis: 'v', length: 1.4, swing: 1, kind: 'door' },
            { x: 3.4, y: 5, axis: 'h', length: 1.3, swing: -1, kind: 'door' },
            { x: 9.2, y: 5, axis: 'h', length: 1.3, swing: -1, kind: 'door', state: wv === 'horror' ? 'broken' : 'open' },
            { x: 15.2, y: 5, axis: 'h', length: 1.3, swing: -1, kind: 'door', state: wv === 'horror' ? 'locked' : 'closed' },
            { x: 4.8, y: 8, axis: 'h', length: 1.8, swing: 1, kind: 'arch' },
            { x: 13.6, y: 8, axis: 'h', length: 1.4, swing: 1, kind: 'door' },
        ],
        windows: [
            { x: 2.8, y: 1, axis: 'h', length: 2.2 }, { x: 8.8, y: 1, axis: 'h', length: 2.2 },
            { x: 19, y: 5.7, axis: 'v', length: 1.6 },
        ],
        props: [
            { type: bedType, x: 1.5, y: 1.5, w: 2.2, h: 1.22, facing: 'e' },
            { type: 'iv_stand', x: 1.55, y: 2.95, w: 0.65, h: 0.65, facing: 's' },
            { type: 'curtain', x: 4.1, y: 1.3, w: 0.28, h: 2.1, facing: 'e' },
            { type: 'locker', x: 5.6, y: 1.3, w: 1.1, h: 1.8, facing: 'w', against: 'e' },
            { type: bedType, x: 7.4, y: 1.5, w: 2.1, h: 1.2, facing: 'e' },
            { type: 'curtain', x: 9.85, y: 1.3, w: 0.28, h: 2.1, facing: 'e' },
            { type: bedType, x: 10.4, y: 1.5, w: 2.1, h: 1.2, facing: 'w' },
            { type: 'iv_stand', x: 11.8, y: 2.95, w: 0.65, h: 0.65, facing: 's' },
            { type: 'shelf', x: 13.6, y: 1.28, w: 4.6, h: 0.78, facing: 's', against: 'n' },
            { type: 'locker', x: 13.4, y: 2.6, w: 0.8, h: 1.9, facing: 'e', against: 'w' },
            { type: 'desk', x: 16.0, y: 2.8, w: 2.1, h: 1.0, facing: 'n' },
            { type: 'wheelchair', x: 16.4, y: 5.6, w: 1.05, h: 1.05, facing: 'w', label: '遗弃轮椅' },
            { type: 'bench', x: 6.2, y: 5.2, w: 2.1, h: 0.6, facing: 's' },
            { type: 'counter', x: 1.8, y: 9.4, w: 4.4, h: 0.92, facing: 'n', label: '护士站台' },
            { type: 'notice_board', x: 1.28, y: 8.6, w: 0.45, h: 2.0, facing: 'e', against: 'w' },
            { type: 'bench', x: 6.8, y: 10.7, w: 2.4, h: 0.68, facing: 'n' },
            { type: wv === 'horror' ? 'iron_cage' : 'desk', x: 15.4, y: 9.4, w: 2.6, h: 1.6, facing: 'n' },
            { type: 'bookshelf', x: 10.4, y: 10.85, w: 3.8, h: 0.8, facing: 'n', against: 's' },
            { type: bedType, x: 10.6, y: 8.5, w: 2.1, h: 1.15, facing: 'e' },
        ],
        landmarks: [],
        actors: [],
        notes: noteText ? [{ text: noteText, x: 12.2, y: 6.5 }] : [],
    };
}

// ── 9. 神社 / 寺庙 / 圣殿 ──
function buildTempleOrShrine(wv, _pal, _rng, noteText) {
    const treeType = wvChoice(wv, { ancient: 'bamboo', taisho: 'sakura', horror: 'dead_tree', magic: 'crystal', default: 'tree' });
    return {
        columns: 20, rows: 13, ground: 'grass', cover: 'outdoor',
        areas: [
            { x: 7.5, y: 7, w: 5.0, h: 6, ground: 'flagstone', name: wv === 'taisho' ? '表参道' : '石阶神道', cover: 'outdoor', elev: 0 },
            { x: 4, y: 1, w: 12, h: 6, ground: wv === 'magic' ? 'tile' : 'stone', name: wvChoice(wv, { ancient: '三清正殿', taisho: '拜殿本堂', magic: '星象圣所', horror: '地下旧祭坛', default: '圣殿内堂' }), cover: 'indoor', elev: 1 },
        ],
        walls: boxWalls(4, 1, 12, 6),
        doors: [{ x: 8.8, y: 7, axis: 'h', length: 2.4, swing: -1, double: true, kind: 'gate' }],
        windows: [{ x: 4, y: 3.0, axis: 'v', length: 2.0 }, { x: 16, y: 3.0, axis: 'v', length: 2.0 }],
        props: [
            { type: 'stairs', x: 8.6, y: 7.1, w: 2.8, h: 1.1, facing: 's' },
            ...(wv === 'taisho' || wv === 'ancient' ? [{ type: 'torii_gate', x: 8.6, y: 10.4, w: 2.8, h: 1.1, facing: 's', label: wv === 'taisho' ? '朱漆鸟居' : '山门牌坊' }] : []),
            { type: wv === 'magic' ? 'magic_circle' : 'rug', x: 8.0, y: 3.4, w: 4.0, h: 2.9, facing: 's' },
            { type: 'altar', x: 8.5, y: 1.45, w: 3.0, h: 1.15, facing: 's', label: wv === 'magic' ? '星象祭坛' : '主祭坛' },
            { type: wv === 'ancient' ? 'incense' : 'brazier', x: 6.8, y: 1.85, w: 0.95, h: 0.95, facing: 's' },
            { type: wv === 'ancient' ? 'incense' : 'brazier', x: 12.2, y: 1.85, w: 0.95, h: 0.95, facing: 's' },
            { type: 'statue', x: 4.6, y: 1.5, w: 1.2, h: 1.2, facing: 's' },
            { type: 'statue', x: 14.2, y: 1.5, w: 1.2, h: 1.2, facing: 's' },
            { type: 'pillar', x: 5.5, y: 3.0, w: 0.85, h: 0.85, facing: 's' },
            { type: 'pillar', x: 5.5, y: 5.0, w: 0.85, h: 0.85, facing: 's' },
            { type: 'pillar', x: 13.65, y: 3.0, w: 0.85, h: 0.85, facing: 's' },
            { type: 'pillar', x: 13.65, y: 5.0, w: 0.85, h: 0.85, facing: 's' },
            { type: 'lantern', x: 6.3, y: 8.6, w: 0.85, h: 0.85, facing: 's' },
            { type: 'lantern', x: 12.85, y: 8.6, w: 0.85, h: 0.85, facing: 's' },
            { type: treeType, x: 1.0, y: 1.8, w: 2.2, h: 2.2, facing: 's' },
            { type: treeType, x: 16.8, y: 2.0, w: 2.2, h: 2.2, facing: 's' },
            { type: treeType, x: 1.6, y: 8.8, w: 2.4, h: 2.4, facing: 's' },
            { type: treeType, x: 16.0, y: 8.8, w: 2.4, h: 2.4, facing: 's' },
        ],
        landmarks: [],
        actors: [],
        notes: noteText ? [{ text: noteText, x: 10.0, y: 9.0 }] : [],
    };
}

// ── 10. 车站 / 渡口码头 ──
function buildStationOrDock(wv, pal, _rng, noteText) {
    const isWaterDock = wv === 'ancient' || wv === 'fantasy';
    return {
        columns: 20, rows: 13, ground: pal.surroundGround, cover: 'outdoor',
        areas: [
            { x: 0, y: 0, w: 20, h: 3, ground: isWaterDock ? 'water_deep' : 'earth', name: isWaterDock ? '渡口航道' : wv === 'scifi' ? '磁浮轨道区' : '铁道股道', cover: 'outdoor', elev: -0.8 },
            { x: 0, y: 3, w: 20, h: 3, ground: isWaterDock ? 'wood' : wv === 'modern' ? 'tile' : 'flagstone', name: isWaterDock ? '木栈码头' : '候车站台', cover: 'outdoor', elev: 0 },
            { x: 3, y: 7, w: 14, h: 5, ground: wv === 'modern' ? 'tile' : pal.indoorGround, name: isWaterDock ? '渡口茶棚与票亭' : '售票与候车厅', cover: 'indoor', elev: 0.1 },
        ],
        walls: boxWalls(3, 7, 14, 5),
        doors: [
            { x: 8.8, y: 7, axis: 'h', length: 2.4, swing: 1, double: true, kind: 'sliding' },
            { x: 8.8, y: 12, axis: 'h', length: 2.4, swing: -1, double: true, kind: 'sliding' },
        ],
        windows: [
            { x: 4.5, y: 7, axis: 'h', length: 2.8 },
            { x: 12.6, y: 7, axis: 'h', length: 2.8 },
        ],
        props: [
            { type: 'bench', x: 3.0, y: 4.1, w: 2.6, h: 0.72, facing: 'n' },
            { type: 'bench', x: 14.4, y: 4.1, w: 2.6, h: 0.72, facing: 'n' },
            { type: wv === 'taisho' ? 'gas_lamp' : wv === 'ancient' ? 'lantern' : 'streetlamp', x: 6.8, y: 4.0, w: 0.8, h: 0.8, facing: 'n' },
            { type: wv === 'taisho' ? 'gas_lamp' : wv === 'ancient' ? 'lantern' : 'streetlamp', x: 12.4, y: 4.0, w: 0.8, h: 0.8, facing: 'n' },
            { type: 'counter', x: 3.6, y: 8.2, w: 3.6, h: 0.95, facing: 'e', label: '售票窗' },
            { type: wv === 'modern' ? 'vending' : 'crate', x: 14.8, y: 7.5, w: 1.4, h: 0.82, facing: 's' },
            { type: 'bench', x: 11.4, y: 9.4, w: 3.4, h: 0.72, facing: 'n' },
            { type: 'bench', x: 11.4, y: 10.7, w: 3.4, h: 0.72, facing: 'n' },
            { type: 'notice_board', x: 8.4, y: 4.9, w: 3.2, h: 0.45, facing: 'n' },
        ],
        landmarks: [],
        actors: [],
        notes: noteText ? [{ text: noteText, x: 10.0, y: 4.1 }] : [],
    };
}

// ── 11. 钟楼广场 / 市集 ──
function buildPlazaOrMarket(wv, pal, _rng, noteText) {
    const stallType = wv === 'modern' ? 'parasol' : wv === 'scifi' ? 'console' : 'market_stall';
    return {
        columns: 20, rows: 13, ground: pal.streetGround, cover: 'outdoor',
        areas: [
            { x: 1.5, y: 1.0, w: 17.0, h: 11.0, ground: wv === 'modern' ? 'tile' : 'flagstone', name: wvChoice(wv, { modern: '钟楼中心广场', ancient: '坊市广场', fantasy: '喷泉集市', scifi: '全息天幕广场', default: '中心广场' }), cover: 'outdoor', elev: 0 },
        ],
        walls: [],
        doors: [],
        windows: [],
        props: [
            { type: 'fountain', x: 8.4, y: 4.9, w: 3.2, h: 3.2, facing: 's', label: wv === 'modern' ? '钟楼喷泉' : '中心喷泉池' },
            { type: stallType, x: 2.5, y: 1.8, w: 2.2, h: 1.9, facing: 's', label: wv === 'fantasy' || wv === 'ancient' ? '鲜果摊' : '' },
            { type: stallType, x: 5.5, y: 1.8, w: 2.2, h: 1.9, facing: 's' },
            { type: stallType, x: 12.3, y: 1.8, w: 2.2, h: 1.9, facing: 's' },
            { type: stallType, x: 15.3, y: 1.8, w: 2.2, h: 1.9, facing: 's' },
            { type: 'bench', x: 5.8, y: 9.5, w: 2.4, h: 0.72, facing: 'n' },
            { type: 'bench', x: 11.8, y: 9.5, w: 2.4, h: 0.72, facing: 'n' },
            { type: wv === 'taisho' ? 'gas_lamp' : wv === 'ancient' ? 'lantern' : 'streetlamp', x: 5.4, y: 6.0, w: 0.8, h: 0.8, facing: 's' },
            { type: wv === 'taisho' ? 'gas_lamp' : wv === 'ancient' ? 'lantern' : 'streetlamp', x: 13.8, y: 6.0, w: 0.8, h: 0.8, facing: 's' },
            { type: wv === 'taisho' ? 'sakura' : wv === 'ancient' ? 'bamboo' : 'tree', x: 2.0, y: 8.8, w: 2.2, h: 2.2, facing: 's' },
            { type: wv === 'taisho' ? 'sakura' : wv === 'ancient' ? 'bamboo' : 'tree', x: 15.8, y: 8.8, w: 2.2, h: 2.2, facing: 's' },
            { type: 'planter', x: 8.5, y: 9.6, w: 0.9, h: 0.9, facing: 's' },
            { type: 'planter', x: 10.6, y: 9.6, w: 0.9, h: 0.9, facing: 's' },
        ],
        landmarks: [],
        actors: [],
        notes: noteText ? [{ text: noteText, x: 10.0, y: 10.9 }] : [],
    };
}

// ── 12. 河畔公园 / 末日废土前哨营地（末日标杆：废车残骸、沙袋铁丝网、柴油发电机、军械台、双营帐与油桶火） ──
function buildParkOrCamp(wv, _pal, _rng, noteText, isCamp = false) {
    if (isCamp && wv === 'apocalypse') {
        return {
            columns: 20, rows: 13, ground: 'earth', cover: 'outdoor',
            areas: [
                { x: 16.0, y: 0, w: 4.0, h: 13, ground: 'water', name: '锈水浅溪', cover: 'outdoor', elev: -0.8 },
                { x: 0, y: 0, w: 3.4, h: 13, ground: 'asphalt', name: '废弃旧公路', cover: 'outdoor', elev: -0.1 },
                { x: 5.5, y: 1.5, w: 9.5, h: 9.5, ground: 'sand', name: '前哨据点空场', cover: 'outdoor', elev: 0.1 },
            ],
            walls: [],
            doors: [],
            windows: [],
            props: [
                { type: 'bridge', x: 15.4, y: 5.4, w: 4.6, h: 2.1, facing: 'e', label: '加固木桥' },
                { type: 'wreck', x: 0.6, y: 2.4, w: 2.2, h: 1.25, facing: 's', label: '旧车残骸' },
                { type: 'wreck', x: 0.8, y: 8.6, w: 2.2, h: 1.25, facing: 'n' },
                { type: 'rubble', x: 1.0, y: 5.8, w: 1.6, h: 1.3, facing: 's' },
                { type: 'barricade', x: 4.3, y: 2.8, w: 1.0, h: 2.8, facing: 'w' },
                { type: 'barricade', x: 4.3, y: 7.4, w: 1.0, h: 2.8, facing: 'w' },
                { type: 'fence', x: 6.2, y: 11.2, w: 7.8, h: 0.32, facing: 's' },
                { type: 'tent', x: 6.6, y: 1.6, w: 2.8, h: 2.5, facing: 's', label: '幸存者营帐' },
                { type: 'tent', x: 10.6, y: 1.7, w: 2.8, h: 2.4, facing: 's' },
                { type: 'barrel_fire', x: 9.4, y: 5.8, w: 1.5, h: 1.5, facing: 's', label: '取暖火桶' },
                { type: 'bench', x: 8.6, y: 7.8, w: 2.8, h: 0.65, facing: 'n' },
                { type: 'bench', x: 7.2, y: 5.4, w: 0.65, h: 2.2, facing: 'e' },
                { type: 'generator', x: 12.4, y: 8.4, w: 2.0, h: 1.3, facing: 'w', label: '柴油发电机' },
                { type: 'table', x: 12.2, y: 5.2, w: 2.0, h: 1.15, facing: 'w' },
                { type: 'weapon_rack', x: 14.0, y: 2.8, w: 0.78, h: 2.0, facing: 'w' },
                { type: 'barrel', x: 6.0, y: 9.2, w: 0.85, h: 0.85, facing: 's' },
                { type: 'barrel', x: 7.0, y: 9.4, w: 0.85, h: 0.85, facing: 's' },
                { type: 'crate', x: 6.1, y: 4.3, w: 1.0, h: 0.95, facing: 's' },
                { type: 'dead_tree', x: 3.6, y: 0.6, w: 1.8, h: 1.8, facing: 's' },
                { type: 'tree', x: 3.6, y: 10.6, w: 2.0, h: 2.0, facing: 's' },
                { type: 'shrub', x: 14.2, y: 10.2, w: 1.3, h: 1.0, facing: 's' },
            ],
            landmarks: [],
            actors: [],
            notes: noteText ? [{ text: noteText, x: 8.8, y: 9.8 }] : [],
        };
    }

    const treeType = wvChoice(wv, { ancient: 'bamboo', taisho: 'sakura', horror: 'dead_tree', magic: 'tree', default: 'tree' });
    const fireType = wv === 'apocalypse' ? 'barrel_fire' : 'campfire';
    return {
        columns: 20, rows: 13, ground: wv === 'apocalypse' ? 'earth' : 'grass', cover: 'outdoor',
        areas: [
            { x: 15.8, y: 0, w: 4.2, h: 13, ground: 'water', name: isCamp ? '浅溪' : '环水池塘', cover: 'outdoor', elev: -0.8 },
            { x: 0, y: 5.6, w: 16.0, h: 1.9, ground: isCamp ? 'earth' : wv === 'modern' ? 'tile' : 'flagstone', name: isCamp ? '林间石径' : '林荫步道', cover: 'outdoor', elev: 0 },
            { x: 6.8, y: 3.4, w: 7.4, h: 6.2, ground: isCamp ? 'earth' : wv === 'modern' ? 'tile' : 'flagstone', name: isCamp ? '营地空场' : wv === 'ancient' ? '临水亭台' : '亲水广场', cover: 'outdoor', elev: 0 },
        ],
        walls: [],
        doors: [],
        windows: [],
        props: [
            { type: 'bridge', x: 15.4, y: 5.4, w: 4.6, h: 2.2, facing: 'e', label: isCamp ? '浅溪木桥' : '亲水栈桥' },
            ...(isCamp ? [
                { type: 'tent', x: 7.4, y: 1.1, w: 2.7, h: 2.4, facing: 's', label: '营帐' },
                { type: 'tent', x: 11.1, y: 1.3, w: 2.7, h: 2.3, facing: 's' },
                { type: fireType, x: 9.7, y: 5.7, w: 1.6, h: 1.6, facing: 's', label: '营火' },
                { type: 'bench', x: 8.9, y: 8.0, w: 2.9, h: 0.65, facing: 'n' },
                { type: 'crate', x: 12.6, y: 4.2, w: 1.0, h: 0.95, facing: 'w' },
                { type: 'barrel', x: 7.3, y: 4.2, w: 0.85, h: 0.85, facing: 'e' },
            ] : [
                { type: wv === 'magic' ? 'magic_circle' : 'fountain', x: 9.2, y: 5.2, w: 2.4, h: 2.4, facing: 's' },
                { type: 'bench', x: 7.4, y: 3.9, w: 2.2, h: 0.7, facing: 's' },
                { type: 'bench', x: 11.4, y: 8.4, w: 2.2, h: 0.7, facing: 'n' },
                { type: wv === 'taisho' ? 'gas_lamp' : wv === 'ancient' ? 'lantern' : 'streetlamp', x: 6.2, y: 5.0, w: 0.8, h: 0.8, facing: 's' },
                { type: wv === 'taisho' ? 'gas_lamp' : wv === 'ancient' ? 'lantern' : 'streetlamp', x: 14.2, y: 7.8, w: 0.8, h: 0.8, facing: 's' },
            ]),
            { type: treeType, x: 0.8, y: 0.8, w: 2.4, h: 2.4, facing: 's' },
            { type: treeType, x: 3.6, y: 1.4, w: 2.6, h: 2.6, facing: 's' },
            { type: treeType, x: 1.4, y: 8.8, w: 2.8, h: 2.8, facing: 's' },
            { type: treeType, x: 4.6, y: 9.8, w: 2.2, h: 2.2, facing: 's' },
            { type: treeType, x: 12.8, y: 9.8, w: 2.3, h: 2.3, facing: 's' },
            { type: wv === 'ancient' ? 'rockery' : 'rock', x: 5.2, y: 7.8, w: 1.2, h: 0.9, facing: 's' },
            { type: 'shrub', x: 14.0, y: 1.4, w: 1.4, h: 1.0, facing: 's' },
        ],
        landmarks: [],
        actors: [],
        notes: noteText ? [{ text: noteText, x: 4.2, y: 4.8 }] : [],
    };
}

// ── 13. 街巷交口 ──
function buildStreetAlley(wv, pal, _rng, noteText) {
    const roadGround = pal.streetGround;
    const lampType = wvChoice(wv, { ancient: 'lantern', taisho: 'gas_lamp', scifi: 'console', apocalypse: 'barrel_fire', default: 'streetlamp' });
    const doorKind = wv === 'modern' || wv === 'taisho' || wv === 'ancient' ? 'sliding' : 'door';
    return {
        columns: 20, rows: 13, ground: pal.surroundGround, cover: 'outdoor',
        areas: [
            { x: 0, y: 5, w: 20, h: 3, ground: roadGround, name: wv === 'ancient' ? '青石街巷' : '主街巷道', cover: 'outdoor', elev: 0 },
            { x: 8.5, y: 0, w: 3, h: 5, ground: roadGround, name: '北支巷', cover: 'outdoor', elev: 0 },
            { x: 1, y: 1, w: 7, h: 3, ground: pal.indoorGround, name: wvChoice(wv, { modern: '街口书报咖啡', ancient: '绸布庄', fantasy: '铁匠武器铺', scifi: '芯片黑市', apocalypse: '改装铺', taisho: '写真馆', magic: '符文店', horror: '旧钟表店', default: '街西店铺' }), cover: 'indoor', elev: 0.1 },
            { x: 12, y: 1, w: 7, h: 3, ground: wv === 'modern' ? 'tile' : pal.indoorGround, name: wvChoice(wv, { modern: '深夜拉面馆', ancient: '馄饨茶摊', fantasy: '炼金杂货', scifi: '拉面终端亭', apocalypse: '净水补给点', taisho: '红豆汤屋', magic: '魔杖工坊', horror: '无人理发店', default: '街东小店' }), cover: 'indoor', elev: 0.1 },
            { x: 2, y: 9, w: 16, h: 3, ground: wv === 'modern' ? 'tile' : 'flagstone', name: '街南步道', cover: 'outdoor', elev: 0.1 },
        ],
        walls: [...boxWalls(1, 1, 7, 3), ...boxWalls(12, 1, 7, 3)],
        doors: [
            { x: 3.8, y: 4, axis: 'h', length: 1.4, swing: -1, kind: doorKind },
            { x: 14.8, y: 4, axis: 'h', length: 1.4, swing: -1, kind: doorKind },
        ],
        windows: [
            { x: 1.6, y: 4, axis: 'h', length: 1.6 }, { x: 12.6, y: 4, axis: 'h', length: 1.6 },
        ],
        props: [
            { type: lampType, x: 7.6, y: 4.2, w: 0.75, h: 0.75, facing: 's' },
            { type: lampType, x: 11.6, y: 4.2, w: 0.75, h: 0.75, facing: 's' },
            { type: 'counter', x: 1.6, y: 1.35, w: 3.2, h: 0.85, facing: 's' },
            { type: 'table_round', x: 5.6, y: 1.6, w: 1.5, h: 1.5, facing: 's' },
            { type: 'counter', x: 12.6, y: 1.35, w: 3.6, h: 0.85, facing: 's' },
            { type: 'stool', x: 13.2, y: 2.4, w: 0.6, h: 0.6, facing: 'n' },
            { type: 'stool', x: 14.4, y: 2.4, w: 0.6, h: 0.6, facing: 'n' },
            { type: 'bench', x: 4.8, y: 9.45, w: 2.4, h: 0.72, facing: 'n' },
            { type: wv === 'modern' ? 'vending' : 'crate', x: 13.4, y: 9.45, w: 1.4, h: 0.82, facing: 'n' },
            { type: 'roof_block', x: 2.5, y: 10.6, w: 6.5, h: 2.2, facing: 'n' },
            { type: 'roof_block', x: 11.0, y: 10.6, w: 6.5, h: 2.2, facing: 'n' },
            { type: wv === 'taisho' ? 'sakura' : wv === 'ancient' ? 'bamboo' : 'tree', x: 0.3, y: 9.2, w: 1.8, h: 1.8, facing: 's' },
            ...(wv === 'modern' ? [
                { type: 'crosswalk', x: 8.8, y: 5.2, w: 2.4, h: 2.6, facing: 's' },
                { type: 'car', x: 2.2, y: 5.8, w: 2.45, h: 1.15, facing: 'e' },
                { type: 'bike_rack', x: 8.6, y: 9.4, w: 1.8, h: 0.65, facing: 'n' },
            ] : []),
        ],
        landmarks: [],
        actors: [],
        notes: noteText ? [{ text: noteText, x: 12.4, y: 6.5 }] : [],
    };
}

// ── 随剧情正文动态注入关键物件与门锁状态（当楼层旁白提及特定器物或门况时自动反映到近景图上） ──
const PLOT_PROP_RULES = Object.freeze([
    [/留声机|黑胶|唱片/, 'gramophone', 1.1, 1.1, '留声机'],
    [/古琴|瑶琴|琵琶|筝/, 'zither_table', 2.1, 1.1, '琴案'],
    [/轮椅/, 'wheelchair', 1.05, 1.05, '轮椅'],
    [/输液|点滴/, 'iv_stand', 0.7, 0.7, ''],
    [/篝火|火堆/, 'campfire', 1.5, 1.5, '篝火'],
    [/火桶/, 'barrel_fire', 1.4, 1.4, '火桶'],
    [/法阵|魔法阵|炼成阵/, 'magic_circle', 2.8, 2.8, '法阵'],
    [/坩埚|熬药/, 'cauldron', 1.6, 1.6, '坩埚'],
    [/全息/, 'holo_table', 2.0, 2.0, '全息盘'],
    [/自动贩卖机|售货机/, 'vending', 1.15, 0.75, '贩卖机'],
    [/单车|自行车/, 'bike_rack', 1.6, 0.7, ''],
    [/宝箱|木箱/, 'chest', 1.2, 0.85, '木箱'],
    [/香炉|檀香/, 'incense', 0.8, 0.8, '香炉'],
]);

function enrichFromStoryText(raw, storyText) {
    if (!storyText) return;
    if (/紧锁|反锁|锁死|上锁/.test(storyText) && raw.doors.length > 1) {
        const inner = raw.doors[raw.doors.length - 1];
        if (inner.state !== 'broken') inner.state = 'locked';
    } else if (/撞开|破损|半毁|碎裂/.test(storyText) && raw.doors.length > 1) {
        raw.doors[raw.doors.length - 1].state = 'broken';
    }

    const mainArea = raw.areas.find(a => a.cover === 'indoor') || raw.areas[0];
    if (!mainArea) return;
    let extraCount = 0;
    for (const [re, type, w, h, label] of PLOT_PROP_RULES) {
        if (extraCount >= 2) break;
        if (!re.test(storyText) || raw.props.some(p => p.type === type)) continue;
        // 寻找 mainArea 内不与现有家具重叠的空位
        for (let gy = Math.ceil(mainArea.y + 0.8); gy + h <= mainArea.y + mainArea.h - 0.6; gy += 1.0) {
            let placed = false;
            for (let gx = Math.ceil(mainArea.x + 0.8); gx + w <= mainArea.x + mainArea.w - 0.6; gx += 1.0) {
                const hit = raw.props.some(p => gx < p.x + p.w + 0.35 && gx + w + 0.35 > p.x && gy < p.y + p.h + 0.35 && gy + h + 0.35 > p.y);
                if (!hit) {
                    raw.props.push({ type, x: gx, y: gy, w, h, facing: 's', label });
                    extraCount++;
                    placed = true;
                    break;
                }
            }
            if (placed) break;
        }
    }
}

export function generateNearSceneLayout(options = {}) {
    const worldview = options.worldview || 'modern';
    const pal = getSceneWorldviewTheme(worldview);
    const name = String(options.name || '').trim() || `${pal.label}场景`;
    const description = String(options.description || '').trim();
    const salt = Number(options.salt) || 0;
    const rng = createRandom(hashString([options.seedKey || name, worldview, salt].join('|')));
    const archetype = options.archetype || classifySceneArchetype(name, description, worldview);
    const noteText = extractStoryNote(name, description, worldview);

    let raw;
    switch (archetype) {
        case 'waterfront_street': raw = buildWaterfrontStreet(worldview, pal, rng, noteText); break;
        case 'bookstore': raw = buildBookstoreOrShop(worldview, pal, rng, noteText, `${name} ${description}`); break;
        case 'cafe': raw = buildCafeOrTavern(worldview, pal, rng, noteText); break;
        case 'classroom': raw = buildClassroom(worldview, pal, rng, noteText); break;
        case 'guild': raw = buildGuildOrHall(worldview, pal, rng, noteText); break;
        case 'bedroom': raw = buildBedroomOrHome(worldview, pal, rng, noteText); break;
        case 'bridge_command': raw = buildBridgeOrLab(worldview, pal, rng, noteText, true); break;
        case 'lab': raw = buildBridgeOrLab(worldview, pal, rng, noteText, false); break;
        case 'ward': raw = buildWardCorridor(worldview, pal, rng, noteText); break;
        case 'temple': raw = buildTempleOrShrine(worldview, pal, rng, noteText); break;
        case 'station': raw = buildStationOrDock(worldview, pal, rng, noteText); break;
        case 'plaza': raw = buildPlazaOrMarket(worldview, pal, rng, noteText); break;
        case 'park': raw = buildParkOrCamp(worldview, pal, rng, noteText, false); break;
        case 'camp': raw = buildParkOrCamp(worldview, pal, rng, noteText, true); break;
        default: raw = buildStreetAlley(worldview, pal, rng, noteText); break;
    }

    enrichFromStoryText(raw, description);

    if (salt % 2 === 1) {
        const W = raw.columns;
        const r4 = v => Math.max(0, Math.round(v * 10000) / 10000);
        raw.areas = raw.areas.map(a => ({ ...a, x: r4(W - a.x - a.w) }));
        raw.walls = raw.walls.map(([x1, y1, x2, y2]) => [r4(W - Math.max(x1, x2)), y1, r4(W - Math.min(x1, x2)), y2]);
        raw.doors = raw.doors.map(d => d.axis === 'h' ? { ...d, x: r4(W - d.x - d.length) } : { ...d, x: r4(W - d.x), swing: -(d.swing || 1) });
        raw.windows = raw.windows.map(w => w.axis === 'h' ? { ...w, x: r4(W - w.x - w.length) } : { ...w, x: r4(W - w.x) });
        raw.props = raw.props.map(p => ({
            ...p,
            x: r4(W - p.x - p.w),
            facing: p.facing === 'e' ? 'w' : p.facing === 'w' ? 'e' : p.facing,
            against: p.against === 'e' ? 'w' : p.against === 'w' ? 'e' : p.against,
        }));
        raw.landmarks = raw.landmarks.map(l => ({ ...l, x: r4(W - l.x) }));
        raw.notes = raw.notes.map(n => ({ ...n, x: r4(W - n.x) }));
    }

    raw.worldview = worldview;
    const parsed = readSceneMapLayout(raw);
    const outLayout = parsed.status === 'ready' ? parsed.layout : raw;
    // 若是标杆展示场景（id 以 showcase: 开头），直接挂载手绘多边形原生 SceneMap
    const showcaseKey = typeof options?.id === 'string' && options.id.startsWith('showcase:') ? options.id.slice('showcase:'.length) : '';
    if (showcaseKey && WORLDVIEW_SCRIBE_MAPS[showcaseKey]) {
        const cloned = JSON.parse(JSON.stringify(WORLDVIEW_SCRIBE_MAPS[showcaseKey]));
        outLayout.sceneMap = checkMap(cloned, { fillMissingRoster: true });
    }
    return { archetype, layout: outLayout };
}

export const SCENE_WORLDVIEW_SHOWCASES = Object.freeze({
    modern: Object.freeze({
        id: 'showcase:modern', worldview: 'modern', archetype: 'waterfront_street',
        name: '临河大道 · 街角书咖',
        description: '沿河的现代都市步道、24h便利店与街角书咖，斑马线连通跨河步道桥。',
        characters: ['林夏', '陈屿'],
    }),
    ancient: Object.freeze({
        id: 'showcase:ancient', worldview: 'ancient', archetype: 'cafe',
        name: '临安水坊 · 听雨轩客栈',
        description: '青砖临水的江南酒肆，大堂内设八仙桌与掌柜账台，东侧轩廊临荷塘设琴案。',
        characters: ['沈青', '苏婉'],
    }),
    fantasy: Object.freeze({
        id: 'showcase:fantasy', worldview: 'fantasy', archetype: 'guild',
        name: '边境镇 · 杉铃冒险者公会',
        description: '公会南门通向石板街，北侧壁炉暖光映着委托柜台、长木宴桌与悬赏档案室。',
        characters: ['珀莉', '岚'],
    }),
    scifi: Object.freeze({
        id: 'showcase:scifi', worldview: 'scifi', archetype: 'bridge_command',
        name: '天穹号 · 主控舰桥',
        description: '深空巡航舰的指挥甲板，中央全息星图盘旋转不息，东侧连接能量核心与气闸舱。',
        characters: ['零号', '伊芙'],
    }),
    apocalypse: Object.freeze({
        id: 'showcase:apocalypse', worldview: 'apocalypse', archetype: 'camp',
        name: '7号公路 · 铁锈坡前哨营地',
        description: '废土浅溪旁的幸存者据点，沙袋掩体后支起帆布营帐，火桶与发电机在暮色里作响。',
        characters: ['灰狼', '诺亚'],
    }),
    taisho: Object.freeze({
        id: 'showcase:taisho', worldview: 'taisho', archetype: 'cafe',
        name: '帝都樱町 · 浪漫茶房',
        description: '和洋折衷的砖木茶馆，洋室留声机轻响，东接八叠和室与落满樱瓣的庭院缘侧。',
        characters: ['千鹤', '柊吾'],
    }),
    magic: Object.freeze({
        id: 'showcase:magic', worldview: 'magic', archetype: 'lab',
        name: '银星高塔 · 星辉炼金工坊',
        description: '高塔内的魔导工坊，地面铭刻星轨炼成阵，曲颈蒸馏台与魔药坩埚散发微光。',
        characters: ['艾莉丝', '梅林'],
    }),
    horror: Object.freeze({
        id: 'showcase:horror', worldview: 'horror', archetype: 'ward',
        name: '旧仁爱医院 · 第四病栋走廊',
        description: '停电后的废弃病栋长廊，302室房门半毁，尽头药械室紧锁，走廊留着遗弃轮椅。',
        characters: ['白衣影'],
    }),
});
