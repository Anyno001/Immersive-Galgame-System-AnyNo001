import { checkMap, coerceMap } from './scene-map-validate.js';

export const SCENE_MAP_GROUNDS = Object.freeze([
    'wood', 'grass', 'stone', 'earth', 'water',
    'flagstone', 'cobble', 'tile', 'asphalt', 'tatami', 'carpet', 'sand', 'snow', 'mud', 'deck', 'cave', 'water_deep',
]);

export const SCENE_MAP_OBJECTS = Object.freeze([
    'counter', 'shelf', 'table', 'bench', 'barrel', 'crate', 'rug', 'hearth', 'tree', 'rock', 'tent', 'fence', 'target', 'shrub',
    'table_round', 'table_long', 'desk', 'chair', 'stool', 'sofa', 'bed', 'wardrobe', 'chest', 'bookshelf', 'notice_board',
    'pillar', 'stairs', 'screen', 'altar', 'statue', 'cauldron', 'podium', 'bridge',
    'vending', 'locker', 'streetlamp', 'car', 'parasol', 'planter',
    'crosswalk', 'fridge', 'bike_rack', 'roof_block', 'doormat', 'manhole',
    'lantern', 'zither_table', 'incense', 'rockery', 'bamboo', 'stove', 'water_vat',
    'campfire', 'well', 'fountain', 'market_stall', 'cart', 'forge', 'weapon_rack', 'brazier', 'candelabrum',
    'console', 'holo_table', 'server_rack', 'cryo_pod', 'reactor',
    'barricade', 'barrel_fire', 'generator', 'wreck', 'rubble',
    'low_table', 'cushion', 'gas_lamp', 'sakura', 'torii_gate', 'gramophone',
    'magic_circle', 'crystal', 'alembic',
    'gurney', 'iron_cage', 'dead_tree', 'gravestone', 'wheelchair', 'iv_stand', 'curtain',
]);

const GROUNDS = new Set(SCENE_MAP_GROUNDS);
const GROUND_ALIASES = Object.freeze({
    parquet: 'wood', plank: 'wood', timber: 'wood', floorboard: 'wood',
    lawn: 'grass', meadow: 'grass', turf: 'grass',
    concrete: 'stone', marble: 'tile', ceramic: 'tile', terrazzo: 'tile',
    road: 'asphalt', street: 'asphalt', pavement: 'flagstone', plaza: 'flagstone',
    dirt: 'earth', soil: 'earth', gravel: 'earth',
    river: 'water', stream: 'water', pond: 'water', water_shallow: 'water', lake: 'water_deep', sea: 'water_deep',
    metal: 'deck', hull: 'deck', grating: 'deck', steel: 'deck',
});

const OBJECTS = new Set(SCENE_MAP_OBJECTS);
const OBJECT_ALIASES = Object.freeze({
    bar: 'counter', reception: 'counter',
    table_square: 'table', round_table: 'table_round', long_table: 'table_long',
    bookcase: 'bookshelf', shelves: 'shelf', rack: 'shelf',
    board: 'notice_board', quest_board: 'notice_board', blackboard: 'notice_board',
    fireplace: 'hearth', cookstove: 'stove', fire: 'campfire', firepit: 'campfire',
    bush: 'shrub', hedge: 'shrub', plant: 'planter', flowerbed: 'planter',
    boulder: 'rock', stone: 'rock', debris: 'rubble',
    stall: 'market_stall', wagon: 'cart', plank_bridge: 'bridge',
    column: 'pillar', stair: 'stairs', staircase: 'stairs',
    couch: 'sofa', cot: 'bed', hospital_bed: 'gurney',
    lamp: 'streetlamp', wall_torch: 'brazier', torch: 'brazier',
    terminal: 'console', server: 'server_rack', pod: 'cryo_pod',
    sandbag: 'barricade', drum_fire: 'barrel_fire', kotatsu: 'low_table',
    torii: 'torii_gate', rune: 'magic_circle',
    phonograph: 'gramophone', drip: 'iv_stand', vat: 'water_vat', jar: 'water_vat', mat: 'doormat', drain: 'manhole',
});

const FACINGS = new Set(['n', 'e', 's', 'w']);
const WALL_SIDES = new Set(['none', 'n', 'e', 's', 'w']);
const DOOR_KINDS = new Set(['door', 'sliding', 'arch', 'gate', 'airlock']);
const DOOR_STATES = new Set(['open', 'closed', 'locked', 'broken']);
const LIGHT_KINDS = new Set(['sun', 'window', 'warm', 'fire', 'lantern', 'neon', 'cold', 'arcane']);
const COVERS = new Set(['indoor', 'outdoor', 'underground']);

const MAX_JSON_LENGTH = 36_000;
const text = (value, limit = 40) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const number = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const object = value => value && typeof value === 'object' && !Array.isArray(value);

function normalizeGround(raw) {
    const key = typeof raw === 'string' ? raw.trim().toLowerCase().replace(/[\s-]+/g, '_') : '';
    if (GROUNDS.has(key)) return key;
    return GROUND_ALIASES[key] || '';
}

function normalizeObject(raw) {
    const key = typeof raw === 'string' ? raw.trim().toLowerCase().replace(/[\s-]+/g, '_') : '';
    if (OBJECTS.has(key)) return key;
    return OBJECT_ALIASES[key] || '';
}

function list(value, limit, normalize) {
    if (value === undefined) return [];
    if (!Array.isArray(value) || value.length > limit) return null;
    const result = value.map(normalize);
    return result.includes(null) ? null : result;
}

// 兼容四方世界 scribe SceneMap 结构（place.grid + areas[].shape + openings + features），统一归一到近景平面图数据。
function convertSifangSceneMap(data) {
    if (!object(data.place) || !object(data.place.grid)) return null;
    const columns = Math.round(Number(data.place.grid.w));
    const rows = Math.round(Number(data.place.grid.h));
    const cover = COVERS.has(data.place.cover) ? data.place.cover : 'indoor';
    const rawAreas = Array.isArray(data.areas) ? data.areas.filter(a => object(a) && !a.hidden) : [];
    const defaultGround = cover === 'outdoor' ? 'grass' : cover === 'underground' ? 'cave' : 'stone';
    const areas = [];
    const walls = [];
    for (const a of rawAreas) {
        const pts = Array.isArray(a.shape) ? a.shape.filter(p => Array.isArray(p) && p.length >= 2) : [];
        if (pts.length < 3) continue;
        const xs = pts.map(p => Number(p[0])), ys = pts.map(p => Number(p[1]));
        const x = Math.min(...xs), y = Math.min(...ys);
        const w = Math.max(...xs) - x, h = Math.max(...ys) - y;
        if (w <= 0 || h <= 0) continue;
        const g = normalizeGround(a.floor) || defaultGround;
        const areaCover = COVERS.has(a.cover) ? a.cover : cover;
        areas.push({ x, y, w, h, ground: g, name: a.label === false ? '' : text(a.name), cover: areaCover, elev: Number(a.elev) || 0 });
        if (areaCover !== 'outdoor') {
            walls.push([x, y, x + w, y], [x, y + h, x + w, y + h], [x, y, x, y + h], [x + w, y, x + w, y + h]);
        }
    }
    const doors = [];
    const windows = [];
    for (const op of Array.isArray(data.openings) ? data.openings : []) {
        if (!object(op) || op.hidden || !Array.isArray(op.at)) continue;
        const [ox, oy] = [Number(op.at[0]), Number(op.at[1])];
        const length = Math.max(1, Number(op.width) || 1);
        const onH = walls.some(([x1, y1, x2, y2]) => y1 === y2 && oy === y1 && ox >= x1 && ox + length <= x2);
        const axis = onH ? 'h' : 'v';
        if (op.type === 'window') windows.push({ x: ox, y: oy, axis, length });
        else doors.push({
            x: ox, y: oy, axis, length,
            double: op.type === 'double_door' || op.type === 'gate',
            kind: op.type === 'archway' ? 'arch' : op.type === 'gate' ? 'gate' : 'door',
            state: DOOR_STATES.has(op.state) ? op.state : 'open',
        });
    }
    const props = (Array.isArray(data.features) ? data.features : [])
        .filter(f => object(f) && !f.hidden && Array.isArray(f.at) && Array.isArray(f.size))
        .map(f => ({
            type: normalizeObject(f.type) || 'crate',
            x: Number(f.at[0]), y: Number(f.at[1]),
            w: Math.max(0.4, Number(f.size[0]) || 1), h: Math.max(0.4, Number(f.size[1]) || 1),
            facing: FACINGS.has(f.facing) ? f.facing : 's',
            against: WALL_SIDES.has(f.against) ? f.against : 'none',
            label: text(f.label),
        }));
    const actors = (Array.isArray(data.actors) ? data.actors : [])
        .filter(a => object(a) && !a.hidden && Array.isArray(a.at) && text(a.name))
        .map(a => ({ name: text(a.name), x: Number(a.at[0]) + 0.5, y: Number(a.at[1]) + 0.5, hero: a.side === 'player', foe: a.side === 'foe' }));
    const notes = (Array.isArray(data.notes) ? data.notes : [])
        .filter(n => object(n) && !n.hidden && Array.isArray(n.at) && text(n.text, 72))
        .map(n => ({ text: text(n.text, 72), x: Number(n.at[0]) + 0.5, y: Number(n.at[1]) + 0.5 }));
    return { columns, rows, ground: defaultGround, cover, areas, walls, doors, windows, props, landmarks: [], actors, notes };
}

// 场景图表格和预览共用同一份校验。坐标原点在左上，单位是格；表格数据始终按纯数据处理。
export function readSceneMapLayout(raw) {
    if (raw == null || (typeof raw === 'string' && !raw.trim())) return { status: 'empty' };
    const invalid = { status: 'invalid' };
    let data = raw;
    if (typeof raw === 'string') {
        if (raw.length > MAX_JSON_LENGTH) return invalid;
        try { data = JSON.parse(raw); } catch { return invalid; }
    }
    if (!object(data)) return invalid;
    let nativeChecked = null;
    if (object(data.map) && object(data.map.place)) {
        if (object(data.derived) && object(data.derived.owner)) nativeChecked = data;
        data = data.map;
    }
    if (object(data.place) && data.place.grid) {
        if (!nativeChecked) {
            const coerced = coerceMap(data);
            if (coerced.map && coerced.map.areas.length) {
                nativeChecked = checkMap(coerced.map, { fillMissingRoster: true });
            }
        }
        if (nativeChecked && nativeChecked.map.areas.length) {
            const fallback = convertSifangSceneMap(nativeChecked.map) || {
                columns: nativeChecked.derived.w,
                rows: nativeChecked.derived.h,
                ground: 'stone',
                cover: COVERS.has(nativeChecked.map.place.cover) ? nativeChecked.map.place.cover : 'indoor',
                areas: [], props: [], walls: [], doors: [], windows: [], landmarks: [], actors: [], notes: [], lights: [],
            };
            return {
                status: 'ready',
                layout: {
                    ...fallback,
                    lights: fallback.lights || [],
                    worldview: typeof data.worldview === 'string' ? data.worldview.trim() : '',
                    sceneMap: nativeChecked,
                },
            };
        }
        return invalid;
    }

    const { columns, rows } = data;
    const ground = normalizeGround(data.ground);
    if (!Number.isInteger(columns) || !number(columns, 4, 44) || !Number.isInteger(rows) || !number(rows, 4, 34) || !ground) return invalid;
    const cover = COVERS.has(data.cover) ? data.cover : (['grass', 'earth', 'water', 'sand', 'snow', 'mud', 'asphalt', 'cobble'].includes(ground) ? 'outdoor' : 'indoor');

    const rect = item => object(item) && number(item.w, 0.15, columns) && number(item.h, 0.15, rows)
        && number(item.x, 0, columns - item.w + 1e-6) && number(item.y, 0, rows - item.h + 1e-6);
    const point = item => object(item) && number(item.x, 0, columns) && number(item.y, 0, rows);

    const areas = list(data.areas, 48, item => {
        if (!rect(item)) return null;
        const g = normalizeGround(item.ground);
        if (!g) return null;
        return {
            x: item.x, y: item.y, w: item.w, h: item.h, ground: g,
            name: text(item.name),
            cover: COVERS.has(item.cover) ? item.cover : cover,
            elev: Number.isFinite(item.elev) ? Math.max(-5, Math.min(5, item.elev)) : 0,
        };
    });
    const props = list(data.props, 140, item => {
        if (!rect(item)) return null;
        const type = normalizeObject(item.type);
        if (!type) return null;
        return {
            x: item.x, y: item.y, w: item.w, h: item.h, type,
            facing: FACINGS.has(item.facing) ? item.facing : 's',
            against: WALL_SIDES.has(item.against) ? item.against : 'none',
            label: text(item.label),
            dressed: item.dressed === true,
        };
    });
    const walls = list(data.walls, 120, item => {
        if (!Array.isArray(item) || item.length < 4) return null;
        const [x1, y1, x2, y2] = item;
        if (!point({ x: x1, y: y1 }) || !point({ x: x2, y: y2 }) || (x1 === x2) === (y1 === y2)) return null;
        return [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)];
    });
    const opening = item => {
        if (!point(item) || !['h', 'v'].includes(item.axis)) return null;
        const along = item.axis === 'h' ? item.x : item.y;
        const bound = item.axis === 'h' ? columns : rows;
        if (!number(item.length, 0.5, Math.min(6, bound - along + 1e-6))) return null;
        return {
            x: item.x, y: item.y, axis: item.axis, length: item.length,
            swing: item.swing === 'negative' || item.swing === -1 ? -1 : 1,
            double: item.double === true,
            kind: DOOR_KINDS.has(item.kind) ? item.kind : 'door',
            state: DOOR_STATES.has(item.state) ? item.state : 'open',
        };
    };
    const doors = list(data.doors, 40, opening);
    const windows = list(data.windows, 48, opening);
    const landmarks = list(data.landmarks, 40, item => point(item) && text(item.name)
        ? { x: item.x, y: item.y, name: text(item.name) } : null);
    const actors = list(data.actors, 32, item => point(item) && text(item.name)
        ? { x: item.x, y: item.y, name: text(item.name), hero: item.hero === true, foe: item.foe === true } : null);
    const notes = list(data.notes, 32, item => point(item) && text(item.text, 72)
        ? { x: item.x, y: item.y, text: text(item.text, 72) } : null);
    const lights = list(data.lights, 36, item => point(item)
        ? { x: item.x, y: item.y, kind: LIGHT_KINDS.has(item.kind) ? item.kind : 'warm', r: number(item.r, 0.5, 12) ? item.r : 3.2 } : null);

    if ([areas, props, walls, doors, windows, landmarks, actors, notes, lights].includes(null)) return invalid;
    if ([...doors, ...windows].some(door => !walls.some(([x1, y1, x2, y2]) => door.axis === 'h'
        ? y1 === y2 && Math.abs(door.y - y1) < 1e-4 && door.x >= x1 - 1e-4 && door.x + door.length <= x2 + 1e-4
        : x1 === x2 && Math.abs(door.x - x1) < 1e-4 && door.y >= y1 - 1e-4 && door.y + door.length <= y2 + 1e-4))) return invalid;

    return {
        status: 'ready',
        layout: {
            columns, rows, ground, cover,
            areas, props, walls, doors, windows, landmarks, actors, notes, lights,
            worldview: typeof data.worldview === 'string' ? data.worldview.trim() : '',
            ...(nativeChecked ? { sceneMap: nativeChecked } : {}),
        },
    };
}

const INLINE_SCENE_MAP_RE = /<(?:SceneMap|igs-scene-map)\b[^>]*>([\s\S]*?)<\/(?:SceneMap|igs-scene-map)>|\[igs-scene-map:\s*(\{[\s\S]*?\})\s*\]/gi;

// 从楼层原文提取可选的内联 <SceneMap>{...}</SceneMap> 或 [igs-scene-map:{...}] 局部平面图数据（取最后一条有效块）。
export function extractInlineSceneMap(source) {
    const textSource = String(source || '');
    if (!textSource || (!textSource.includes('SceneMap') && !textSource.includes('igs-scene-map'))) return { status: 'empty' };
    INLINE_SCENE_MAP_RE.lastIndex = 0;
    let match;
    let lastValid = null;
    let sawBlock = false;
    while ((match = INLINE_SCENE_MAP_RE.exec(textSource))) {
        sawBlock = true;
        const body = String(match[1] || match[2] || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
        const parsed = readSceneMapLayout(body);
        if (parsed.status === 'ready') lastValid = parsed;
    }
    return lastValid || (sawBlock ? { status: 'invalid' } : { status: 'empty' });
}
