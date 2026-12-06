// 四方世界式「书记」测绘平面图协议（SceneMap / SceneDelta）与多世界观符号词表。
// 上北下南、左西右东：x 向东增大，y 向南增大；1 格 = 5 尺（约 1.5 米）。
// 网格点范围 0..w 与 0..h（区域多边形轮廓 shape、门窗 openings、独立墙 walls 落在网格点上）；
// 格子范围 0..w-1 与 0..h-1（物件 features、人物 actors、光源 lights、铅笔注记 notes 落在格子中）。

export const FEATURES = Object.freeze([
    // 四方世界核心 57 类标准构件
    'counter', 'bar', 'table_long', 'table_round', 'table_square', 'bench', 'chair', 'stool', 'bed', 'chest',
    'wardrobe', 'shelf', 'bookshelf', 'desk', 'notice_board', 'barrel', 'crate', 'sacks', 'keg_rack', 'hearth',
    'stove', 'forge', 'workbench', 'altar', 'statue', 'pillar', 'throne', 'rug', 'cauldron', 'weapon_rack', 'cage',
    'coffin', 'well', 'fountain', 'cart', 'market_stall', 'tent', 'campfire', 'brazier', 'wall_torch', 'candelabrum',
    'ladder', 'stairs', 'trapdoor', 'grate', 'sluice', 'plank_bridge', 'rubble', 'boulder', 'tree', 'bush', 'stump',
    'bones', 'nest', 'mine_cart', 'rails', 'hay', 'trough', 'fence',
    // 八大世界观扩展构件（现代都市 / 古代仙侠 / 大正浪漫 / 科幻深空 / 废土末日 / 魔法学院 / 怪谈恐怖）
    'sofa', 'fridge', 'vending', 'locker', 'streetlamp', 'car', 'parasol', 'planter', 'crosswalk', 'bike_rack',
    'doormat', 'manhole', 'podium',
    'low_table', 'cushion', 'zither_table', 'screen', 'incense', 'rockery', 'bamboo', 'water_vat', 'lantern',
    'gas_lamp', 'sakura', 'torii_gate', 'gramophone',
    'console', 'holo_table', 'server_rack', 'cryo_pod', 'reactor',
    'barricade', 'barrel_fire', 'generator', 'wreck',
    'magic_circle', 'crystal', 'alembic',
    'gurney', 'dead_tree', 'gravestone', 'wheelchair', 'iv_stand', 'curtain',
]);

export const FEATURE_NAMES = Object.freeze({
    counter: '服务柜台', bar: '吧台', table_long: '长桌', table_round: '圆桌', table_square: '方桌', bench: '长凳',
    chair: '椅子', stool: '凳子', bed: '床铺', chest: '箱子', wardrobe: '衣柜', shelf: '货架', bookshelf: '书架',
    desk: '书桌', notice_board: '布告板', barrel: '木桶', crate: '木箱', sacks: '麻袋堆', keg_rack: '酒桶架',
    hearth: '壁炉', stove: '灶台', forge: '锻炉与铁砧', workbench: '工作台', altar: '祭坛', statue: '雕像',
    pillar: '立柱', throne: '主座', rug: '地毯', cauldron: '大锅', weapon_rack: '武器架', cage: '铁笼', coffin: '棺椁',
    well: '水井', fountain: '喷泉', cart: '推车', market_stall: '货摊', tent: '帐篷', campfire: '篝火', brazier: '火盆',
    wall_torch: '壁炬', candelabrum: '烛台', ladder: '梯子', stairs: '楼梯', trapdoor: '活板门', grate: '排水栅',
    sluice: '水闸', plank_bridge: '步道桥', rubble: '碎石堆', boulder: '巨石', tree: '树木', bush: '灌木', stump: '树桩',
    bones: '骸骨堆', nest: '巢穴', mine_cart: '矿车', rails: '轨道', hay: '干草堆', trough: '水槽', fence: '围栏',
    sofa: '沙发', fridge: '冷藏柜', vending: '自动售货机', locker: '储物柜', streetlamp: '路灯', car: '轿车',
    parasol: '遮阳伞座', planter: '花坛绿植', crosswalk: '斑马线', bike_rack: '单车架', doormat: '门垫', manhole: '井盖',
    podium: '讲台', low_table: '矮几', cushion: '坐垫蒲团', zither_table: '琴案', screen: '屏风', incense: '香炉',
    rockery: '假山叠石', bamboo: '修竹', water_vat: '水缸', lantern: '石灯笼', gas_lamp: '瓦斯街灯', sakura: '樱树',
    torii_gate: '鸟居', gramophone: '留声机', console: '控制台', holo_table: '全息沙盘', server_rack: '服务器机柜',
    cryo_pod: '休眠舱', reactor: '反应堆核心', barricade: '沙袋掩体', barrel_fire: '火桶', generator: '发电机',
    wreck: '报废车壳', magic_circle: '法阵纹章', crystal: '魔力晶簇', alembic: '蒸馏仪台', gurney: '病床推车',
    dead_tree: '枯树', gravestone: '墓碑', wheelchair: '轮椅', iv_stand: '输液架', curtain: '隔帘',
});

export const FLOORS = Object.freeze([
    'wood', 'stone', 'flagstone', 'cobble', 'earth', 'cave', 'grass', 'sand', 'snow', 'mud',
    'water_shallow', 'water_deep', 'carpet', 'tatami', 'tile', 'asphalt', 'deck',
]);

export const FLOOR_NAMES = Object.freeze({
    wood: '木地板', stone: '石地', flagstone: '青石板', cobble: '卵石路', earth: '泥土地', cave: '岩洞地',
    grass: '草地', sand: '沙地', snow: '雪地', mud: '泥泞地', water_shallow: '浅水', water_deep: '深水',
    carpet: '地毯', tatami: '榻榻米', tile: '地砖', asphalt: '柏油路面', deck: '金属甲板',
});

export const OPENINGS = Object.freeze([
    'door', 'double_door', 'archway', 'window', 'gate', 'secret_door', 'portcullis', 'hole', 'sliding', 'airlock',
]);

export const LIGHTS = Object.freeze([
    'hearth', 'torch', 'candle', 'window_light', 'brazier', 'campfire', 'lamp',
]);

export const PLACE_KINDS = Object.freeze([
    'guild', 'tavern', 'inn', 'shop', 'temple', 'house', 'street', 'square', 'market', 'farm', 'forest', 'field',
    'road', 'cave', 'mine', 'sewer', 'dungeon', 'ruin', 'camp', 'dock', 'castle', 'school', 'station', 'hospital',
    'lab', 'ship', 'other',
]);
export const PLACE_DIRS = Object.freeze(['', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']);
export const PLACE_SPANS = Object.freeze(['adjacent', 'district', 'outskirts', 'region']);

export const COVERS = Object.freeze(['indoor', 'outdoor', 'underground']);
export const WALL_KINDS = Object.freeze(['wall', 'fence', 'cliff', 'rock', 'hedge']);
export const FACINGS = Object.freeze(['n', 'e', 's', 'w']);
export const POSES = Object.freeze(['stand', 'sit', 'lie', 'down']);
export const SIDES = Object.freeze(['player', 'ally', 'neutral', 'foe']);
export const OPENING_STATES = Object.freeze(['open', 'closed', 'locked', 'broken']);
export const WALL_SIDES = Object.freeze(['none', 'n', 'e', 's', 'w']);

export const ROT = Object.freeze({ s: 0, w: 90, n: 180, e: 270 });

// 每类构件允许的最大合理占地 [长边, 短边]（单位：5 尺格）
export const SIZE_MAX = Object.freeze({
    counter: [10, 2], bar: [10, 2], table_long: [6, 2], table_round: [2, 2], table_square: [2, 2], bench: [6, 1],
    chair: [1, 1], stool: [1, 1], bed: [2, 2], chest: [2, 1], wardrobe: [2, 1], shelf: [6, 1], bookshelf: [6, 1],
    desk: [3, 1], notice_board: [4, 1], barrel: [2, 2], crate: [2, 2], sacks: [3, 2], keg_rack: [4, 1], hearth: [3, 1],
    stove: [2, 1], forge: [3, 2], workbench: [3, 1], altar: [3, 2], statue: [2, 2], pillar: [1, 1], throne: [2, 2],
    rug: [10, 8], cauldron: [2, 2], weapon_rack: [3, 1], cage: [3, 3], coffin: [2, 1], well: [2, 2], fountain: [4, 4],
    cart: [3, 2], market_stall: [4, 3], tent: [4, 4], campfire: [2, 2], brazier: [1, 1], wall_torch: [1, 1],
    candelabrum: [1, 1], ladder: [2, 1], stairs: [6, 3], trapdoor: [2, 2], grate: [2, 2], sluice: [4, 1],
    plank_bridge: [8, 3], rubble: [5, 4], boulder: [3, 3], tree: [3, 3], bush: [2, 2], stump: [1, 1], bones: [2, 2],
    nest: [3, 3], mine_cart: [2, 1], rails: [30, 1], hay: [3, 3], trough: [3, 1], fence: [30, 1],
    sofa: [4, 1], fridge: [6, 1], vending: [2, 1], locker: [5, 1], streetlamp: [1, 1], car: [3, 2], parasol: [2, 2],
    planter: [3, 1], crosswalk: [6, 3], bike_rack: [3, 1], doormat: [2, 1], manhole: [1, 1], podium: [3, 1],
    low_table: [3, 2], cushion: [1, 1], zither_table: [3, 1], screen: [4, 1], incense: [1, 1], rockery: [3, 3],
    bamboo: [2, 2], water_vat: [1, 1], lantern: [1, 1], gas_lamp: [1, 1], sakura: [3, 3], torii_gate: [4, 1],
    gramophone: [1, 1], console: [5, 2], holo_table: [3, 3], server_rack: [5, 1], cryo_pod: [2, 1], reactor: [4, 4],
    barricade: [6, 1], barrel_fire: [1, 1], generator: [2, 2], wreck: [3, 2], magic_circle: [5, 5], crystal: [2, 2],
    alembic: [3, 1], gurney: [2, 1], dead_tree: [2, 2], gravestone: [1, 1], wheelchair: [1, 1], iv_stand: [1, 1],
    curtain: [4, 1],
});

export const FEATURE_ALIASES = Object.freeze({
    table: 'table_square', long_table: 'table_long', round_table: 'table_round', square_table: 'table_square',
    board: 'notice_board', quest_board: 'notice_board', bulletin_board: 'notice_board', blackboard: 'notice_board',
    fireplace: 'hearth', torch: 'wall_torch', stair: 'stairs', staircase: 'stairs', bookcase: 'bookshelf',
    shelves: 'shelf', rack: 'shelf', box: 'crate', sack: 'sacks', column: 'pillar', stall: 'market_stall',
    bridge: 'plank_bridge', rock: 'boulder', shrub: 'bush', plant: 'planter', flowerbed: 'planter',
    bone: 'bones', bones_pile: 'bones', debris: 'rubble', anvil: 'forge', fire: 'campfire', firepit: 'campfire',
    kegs: 'keg_rack', gate_winch: 'sluice', winch: 'sluice', cart_rails: 'rails', track: 'rails',
    couch: 'sofa', cot: 'bed', hospital_bed: 'gurney', reception: 'counter', cashier: 'counter',
    refrigerator: 'fridge', cooler: 'fridge', kotatsu: 'low_table', tatami_cushion: 'cushion',
    terminal: 'console', computer: 'console', server: 'server_rack', pod: 'cryo_pod',
    sandbag: 'barricade', drum_fire: 'barrel_fire', rune: 'magic_circle', phonograph: 'gramophone',
    drip: 'iv_stand', vat: 'water_vat', jar: 'water_vat', mat: 'doormat', drain: 'manhole',
    iron_cage: 'cage', target: 'statue', roof_block: 'crate', torii: 'torii_gate',
});

export const FLOOR_ALIASES = Object.freeze({
    water: 'water_shallow', river: 'water_deep', stream: 'water_shallow', pond: 'water_shallow',
    lake: 'water_deep', sea: 'water_deep', parquet: 'wood', plank: 'wood', timber: 'wood',
    concrete: 'stone', marble: 'tile', ceramic: 'tile', terrazzo: 'tile',
    road: 'asphalt', street: 'asphalt', pavement: 'flagstone', plaza: 'flagstone',
    dirt: 'earth', soil: 'earth', gravel: 'earth', lawn: 'grass', metal: 'deck', steel: 'deck', hull: 'deck',
});

export const WALKABLE = new Set([
    'rug', 'rails', 'grate', 'trapdoor', 'plank_bridge', 'stairs', 'ladder', 'rubble', 'bones', 'hay', 'nest',
    'bush', 'crosswalk', 'doormat', 'manhole', 'magic_circle', 'cushion',
]);
export const SEATS = new Set(['bench', 'chair', 'stool', 'throne', 'sofa', 'cushion', 'wheelchair']);
export const BEDS = new Set(['bed', 'hay', 'nest', 'gurney', 'cryo_pod']);
export const OVERLAY = new Set([
    'rug', 'rails', 'grate', 'trapdoor', 'bones', 'rubble', 'hay', 'notice_board', 'wall_torch',
    'crosswalk', 'doormat', 'manhole', 'magic_circle',
]);
export const ON_WALL = new Set(['notice_board', 'wall_torch', 'hearth', 'locker']);
export const SPANNING = new Set(['plank_bridge', 'sluice', 'rails', 'fence', 'rug', 'crosswalk', 'curtain', 'torii_gate']);
export const FIXTURES = new Set([
    'stairs', 'ladder', 'trapdoor', 'hearth', 'forge', 'stove', 'counter', 'bar', 'altar', 'statue', 'throne',
    'pillar', 'well', 'fountain', 'sluice', 'plank_bridge', 'keg_rack', 'shelf', 'bookshelf', 'wardrobe',
    'notice_board', 'tree', 'boulder', 'market_stall', 'tent', 'fence', 'fridge', 'locker', 'console',
    'holo_table', 'server_rack', 'reactor', 'magic_circle', 'torii_gate', 'rockery', 'sakura', 'bamboo',
]);

export function emptyDelta() {
    return {
        scene_changed: false,
        reveal: [],
        areas: [],
        openings: [],
        features: [],
        features_remove: [],
        lights: [],
        actors: [],
        actors_remove: [],
        notes: [],
        notes_remove: [],
        rumors: [],
    };
}

// ── JSON Schema（供结构化输出与提示词骨架渲染共用） ──
const str = (description) => (description ? { type: 'string', description } : { type: 'string' });
const int = (description) => (description ? { type: 'integer', description } : { type: 'integer' });
const num = (description) => (description ? { type: 'number', description } : { type: 'number' });
const bool = (description) => (description ? { type: 'boolean', description } : { type: 'boolean' });
const oneOf = (values, description) => (description ? { type: 'string', enum: [...values], description } : { type: 'string', enum: [...values] });
const arr = (items, description) => (description ? { type: 'array', items, description } : { type: 'array', items });
const pt = (description) => ({ type: 'array', items: { type: 'integer' }, minItems: 2, maxItems: 2, description });
const obj = (properties, description) => {
    const o = { type: 'object', properties, required: Object.keys(properties), additionalProperties: false };
    if (description) o.description = description;
    return o;
};

const AREA_SCHEMA = obj({
    id: str('唯一短 id（英文小写）'),
    name: str('中文区域名'),
    layer: str("所在层 id；单层写 ''"),
    floor: oneOf(FLOORS),
    cover: oneOf(COVERS),
    elev: num('相对主地面高度（米），多数为 0'),
    shape: arr(pt('网格点 [x,y]'), '简单多边形，顺时针，从西北角起'),
    label: bool('是否在图上写出区域名'),
    open_to: arr(str(), '无墙直接相通的相邻区域 id'),
    hidden: bool('玩家尚未进入且看不见内部'),
});

const OPENING_SCHEMA = obj({
    id: str(),
    type: oneOf(OPENINGS),
    at: pt('开口起点网格点：东西墙取西端，南北墙取北端'),
    width: int('沿墙格数'),
    state: oneOf(OPENING_STATES),
    between: { type: 'array', items: str(), minItems: 2, maxItems: 2, description: "两侧区域 id；通往图外写 'outside'" },
    hidden: bool('尚未发现的暗门'),
});

const FEATURE_SCHEMA = obj({
    id: str(),
    type: oneOf(FEATURES),
    at: pt('左上角所在格子 [x,y]'),
    size: pt('[东西格数, 南北格数]'),
    facing: oneOf(FACINGS, '正面朝向'),
    against: oneOf(WALL_SIDES, '背靠墙侧；不靠墙写 none'),
    area: str('所在区域 id'),
    label: str("需特别说明时的中文短标签，否则 ''"),
    hidden: bool(),
});

const LIGHT_SCHEMA = obj({
    id: str(),
    type: oneOf(LIGHTS),
    at: pt('所在格子'),
    lit: bool(),
    area: str(),
    held_by: str("手持光源的人名；固定光源写 ''"),
});

const ACTOR_SCHEMA = obj({
    name: str('与在场名单完全一致的人名'),
    at: pt('所站格子'),
    near: str("站旁或坐卧其上的物件 id 或人名；无则写 ''"),
    facing: oneOf(FACINGS),
    look_at: str("面朝的人名、物件 id 或门窗 id；无则写 ''"),
    pose: oneOf(POSES),
    side: oneOf(SIDES),
    hidden: bool('尚未亲眼看见'),
    area: str('所在区域 id'),
});

const NOTE_SCHEMA = obj({
    text: str('铅笔短注，8 字以内'),
    at: pt('所在格子'),
    area: str(),
    hidden: bool('仅主持可见'),
});

const RUMOR_SCHEMA = obj({
    name: str('正文提及但尚未踏足的地点名'),
    kind: oneOf(PLACE_KINDS),
    from: str('参照起点名；相对当前地点写 ""'),
    dir: oneOf(PLACE_DIRS, '相对参照起点的方位'),
    distance: str('原文里程或路程词，如 三里/半日路程/河对岸'),
    quote: str('本轮正文中提及该地点的原句片段'),
});

export const MAP_OBJECT = obj({
    place: obj({
        name: str('平面图中文名'),
        kind: oneOf(PLACE_KINDS),
        cover: oneOf(COVERS),
        grid: obj({ w: int('宽，格数'), h: int('高，格数') }),
        dir: oneOf(PLACE_DIRS, '相对上一站的方位，起点或未知写 ""'),
        span: oneOf(PLACE_SPANS, '相对上一站的距离尺度'),
        distance: str('相对上一站的原文里程或路程，未知写 ""'),
    }),
    layers: arr(obj({ id: str(), name: str() }), '单层写 []'),
    areas: arr(AREA_SCHEMA),
    walls: arr(obj({ kind: oneOf(WALL_KINDS), layer: str(), line: arr(pt('网格点')) }), '独立墙、围栏、岩壁'),
    openings: arr(OPENING_SCHEMA),
    features: arr(FEATURE_SCHEMA),
    lights: arr(LIGHT_SCHEMA),
    actors: arr(ACTOR_SCHEMA),
    notes: arr(NOTE_SCHEMA),
    rumors: arr(RUMOR_SCHEMA, '正文中新提及的未踏足传闻地点，无则写 []'),
});

export const DELTA_OBJECT = obj({
    scene_changed: bool('人物已离开本图空间前往别处'),
    reveal: arr(str(), '本轮新看清内部的区域 id'),
    areas: arr(AREA_SCHEMA, '新增或改变的区域'),
    openings: arr(OPENING_SCHEMA, '新增或状态改变的门窗'),
    features: arr(FEATURE_SCHEMA, '新增或状态改变的物件'),
    features_remove: arr(str(), '移走或损毁的物件 id'),
    lights: arr(LIGHT_SCHEMA, '新增或状态改变的光源'),
    actors: arr(ACTOR_SCHEMA, '位置或姿态变化及新入场的人物'),
    actors_remove: arr(str(), '离场的人名'),
    notes: arr(NOTE_SCHEMA, '新增或改写的铅笔短注'),
    notes_remove: arr(str(), '擦除的铅笔短注原文'),
    rumors: arr(RUMOR_SCHEMA, '本轮新听闻的未踏足传闻地点，无则写 []'),
});

// 将旧版矩形布局（{ columns, rows, ground, areas, walls, doors, windows, props, actors, notes }）无损升级为多边形 SceneMap
export function legacyToSceneMap(legacy, meta = {}) {
    if (!legacy || typeof legacy !== 'object') return null;
    if (legacy.place && legacy.place.grid && Array.isArray(legacy.areas)) return legacy;
    const W = Math.max(4, Math.min(64, Math.round(Number(legacy.columns) || 16)));
    const H = Math.max(4, Math.min(64, Math.round(Number(legacy.rows) || 12)));
    const baseCover = COVERS.includes(legacy.cover) ? legacy.cover : 'indoor';
    const rawGround = String(legacy.ground || 'stone').toLowerCase();
    const baseFloor = FLOORS.includes(rawGround) ? rawGround : (FLOOR_ALIASES[rawGround] || 'stone');

    const areas = [];
    const srcAreas = Array.isArray(legacy.areas) ? legacy.areas : [];
    // 若旧版布局未铺满背景且为室外或单厅，先加底层主区域承接所有格点
    const fullCovered = srcAreas.some(a => Number(a.x) <= 0 && Number(a.y) <= 0 && Number(a.w) >= W && Number(a.h) >= H);
    if (!srcAreas.length || (!fullCovered && baseCover === 'outdoor')) {
        areas.push({
            id: 'main_base',
            name: srcAreas.length ? '' : String(meta.name || legacy.name || '主区域'),
            layer: '',
            floor: baseFloor,
            cover: baseCover,
            elev: 0,
            shape: [[0, 0], [W, 0], [W, H], [0, H]],
            label: !srcAreas.length && Boolean(meta.name || legacy.name),
            open_to: [],
            hidden: false,
        });
    }

    srcAreas.forEach((a, idx) => {
        const x0 = Math.max(0, Math.min(W - 1, Math.round(Number(a.x) || 0)));
        const y0 = Math.max(0, Math.min(H - 1, Math.round(Number(a.y) || 0)));
        const x1 = Math.max(x0 + 1, Math.min(W, Math.round((Number(a.x) || 0) + (Number(a.w) || 1))));
        const y1 = Math.max(y0 + 1, Math.min(H, Math.round((Number(a.y) || 0) + (Number(a.h) || 1))));
        const gRaw = String(a.ground || a.floor || baseFloor).toLowerCase();
        const floor = FLOORS.includes(gRaw) ? gRaw : (FLOOR_ALIASES[gRaw] || baseFloor);
        const cover = COVERS.includes(a.cover) ? a.cover : baseCover;
        areas.push({
            id: a.id || `area_${idx + 1}`,
            name: String(a.name || ''),
            layer: '',
            floor,
            cover,
            elev: Number(a.elev) || 0,
            shape: Array.isArray(a.shape) && a.shape.length >= 3 ? a.shape : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]],
            label: Boolean(a.name),
            open_to: Array.isArray(a.open_to) ? a.open_to : [],
            hidden: Boolean(a.hidden),
        });
    });

    // 若旧版只有一圈 walls 而无精细 areas，把主框包进去
    const walls = [];
    if (Array.isArray(legacy.walls) && !srcAreas.length) {
        for (const seg of legacy.walls) {
            if (Array.isArray(seg) && seg.length >= 4) {
                walls.push({
                    kind: 'wall',
                    layer: '',
                    line: [[Math.round(seg[0]), Math.round(seg[1])], [Math.round(seg[2]), Math.round(seg[3])]],
                });
            }
        }
    }

    // 匹配门窗所在的两个区域
    const ownerAt = (cx, cy) => {
        for (let i = areas.length - 1; i >= 0; i--) {
            const sh = areas[i].shape;
            const xs = sh.map(p => p[0]), ys = sh.map(p => p[1]);
            if (cx >= Math.min(...xs) && cx < Math.max(...xs) && cy >= Math.min(...ys) && cy < Math.max(...ys)) {
                return areas[i].id;
            }
        }
        return 'outside';
    };

    const openings = [];
    for (const [idx, d] of (Array.isArray(legacy.doors) ? legacy.doors : []).entries()) {
        const x = Math.round(Number(d.x) || 0);
        const y = Math.round(Number(d.y) || 0);
        const width = Math.max(1, Math.round(Number(d.length) || 1));
        const a1 = d.axis === 'h' ? ownerAt(x, y - 1) : ownerAt(x - 1, y);
        const a2 = d.axis === 'h' ? ownerAt(x, y) : ownerAt(x, y);
        const between = a1 !== 'outside' ? [a1, a2] : [a2 === 'outside' ? (areas[0]?.id || 'area_1') : a2, 'outside'];
        if (between[0] === between[1]) between[1] = 'outside';
        const kind = d.kind === 'arch' ? 'archway' : OPENINGS.includes(d.kind) ? d.kind : (d.double ? 'double_door' : 'door');
        openings.push({
            id: `door_${idx + 1}`,
            type: kind,
            at: [x, y],
            width,
            state: OPENING_STATES.includes(d.state) ? d.state : 'open',
            between,
            hidden: false,
        });
    }
    for (const [idx, w] of (Array.isArray(legacy.windows) ? legacy.windows : []).entries()) {
        const x = Math.round(Number(w.x) || 0);
        const y = Math.round(Number(w.y) || 0);
        const width = Math.max(1, Math.round(Number(w.length) || 1));
        const a1 = w.axis === 'h' ? ownerAt(x, y - 1) : ownerAt(x - 1, y);
        const a2 = ownerAt(x, y);
        const insideId = a1 !== 'outside' && a1 !== 'main_base' ? a1 : (a2 !== 'outside' ? a2 : (areas[0]?.id || 'area_1'));
        openings.push({
            id: `win_${idx + 1}`,
            type: 'window',
            at: [x, y],
            width,
            state: 'closed',
            between: [insideId, 'outside'],
            hidden: false,
        });
    }

    const features = [];
    for (const [idx, p] of (Array.isArray(legacy.props) ? legacy.props : []).entries()) {
        if (p.type === 'roof_block') continue;
        const rawT = String(p.type || '').toLowerCase();
        const type = FEATURES.includes(rawT) ? rawT : (FEATURE_ALIASES[rawT] || '');
        if (!type) continue;
        const fx = Math.max(0, Math.min(W - 1, Math.round(Number(p.x) || 0)));
        const fy = Math.max(0, Math.min(H - 1, Math.round(Number(p.y) || 0)));
        const fw = Math.max(1, Math.round(Number(p.w) || 1));
        const fh = Math.max(1, Math.round(Number(p.h) || 1));
        const areaId = ownerAt(fx, fy);
        features.push({
            id: p.id || `feat_${idx + 1}`,
            type,
            at: [fx, fy],
            size: [fw, fh],
            facing: FACINGS.includes(p.facing) ? p.facing : 's',
            against: WALL_SIDES.includes(p.against) ? p.against : 'none',
            area: areaId === 'outside' ? (areas[0]?.id || 'area_1') : areaId,
            label: String(p.label || ''),
            hidden: false,
        });
    }

    const lights = [];
    for (const [idx, li] of (Array.isArray(legacy.lights) ? legacy.lights : []).entries()) {
        const lx = Math.max(0, Math.min(W - 1, Math.round(Number(li.x) || 0)));
        const ly = Math.max(0, Math.min(H - 1, Math.round(Number(li.y) || 0)));
        const lType = li.kind === 'window' || li.kind === 'sun' ? 'window_light' : li.kind === 'fire' ? 'hearth' : 'lamp';
        const areaId = ownerAt(lx, ly);
        lights.push({
            id: `light_${idx + 1}`,
            type: lType,
            at: [lx, ly],
            lit: true,
            area: areaId === 'outside' ? (areas[0]?.id || 'area_1') : areaId,
            held_by: '',
        });
    }

    const actors = (Array.isArray(legacy.actors) ? legacy.actors : []).map(a => {
        const ax = Math.max(0, Math.min(W - 1, Math.floor(Number(a.x) || 0)));
        const ay = Math.max(0, Math.min(H - 1, Math.floor(Number(a.y) || 0)));
        const areaId = ownerAt(ax, ay);
        return {
            name: String(a.name || ''),
            at: [ax, ay],
            near: '',
            facing: FACINGS.includes(a.facing) ? a.facing : 's',
            look_at: '',
            pose: POSES.includes(a.pose) ? a.pose : 'stand',
            side: a.hero ? 'player' : a.foe ? 'foe' : 'ally',
            hidden: false,
            area: areaId === 'outside' ? (areas[0]?.id || 'area_1') : areaId,
        };
    }).filter(a => a.name);

    const notes = [
        ...(Array.isArray(legacy.landmarks) ? legacy.landmarks : []).map(lm => ({
            text: String(lm.name || '').slice(0, 12),
            at: [Math.max(0, Math.min(W - 1, Math.floor(Number(lm.x) || 0))), Math.max(0, Math.min(H - 1, Math.floor(Number(lm.y) || 0)))],
            area: areas[0]?.id || 'area_1',
            hidden: false,
        })),
        ...(Array.isArray(legacy.notes) ? legacy.notes : []).map(n => ({
            text: String(n.text || '').slice(0, 14),
            at: [Math.max(0, Math.min(W - 1, Math.floor(Number(n.x) || 0))), Math.max(0, Math.min(H - 1, Math.floor(Number(n.y) || 0)))],
            area: areas[0]?.id || 'area_1',
            hidden: false,
        })),
    ].filter(n => n.text);

    return {
        place: {
            name: String(meta.name || legacy.name || '当前场所'),
            kind: 'other',
            cover: baseCover,
            grid: { w: W, h: H },
        },
        layers: [],
        areas,
        walls,
        openings,
        features,
        lights,
        actors,
        notes,
    };
}
