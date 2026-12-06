// 四方世界式多边形平面图校验与几何推演器（JavaScript 完整移植版）：
// 1. coerceMap / coerceDelta：容错清洗 JSON、枚举别名归一；
// 2. applyDelta：同地增量更新（揭盲 reveal、增删改区域/门窗/物件/光源/人物/注记、随身光源跟随）；
// 3. checkMap：顺时针多边形规整、断连走廊自动架桥（bridgeGaps）、区中区归属栅格化（owner）、
//    室内外墙线自动推导、门窗贴边与门口净空、固定构件优先无重叠落位、人物依 near/座椅/视线 BFS 站位、连通性核验；
// 4. sketch：生成字符速写供副模型增量更新（delta）与纠错重试对齐坐标。

import {
    BEDS, COVERS, FACINGS, FEATURE_ALIASES, FEATURES, FIXTURES, FLOOR_ALIASES, FLOORS, LIGHTS,
    ON_WALL, OPENING_STATES, OPENINGS, OVERLAY, PLACE_DIRS, PLACE_KINDS, PLACE_SPANS, POSES, SEATS, SIDES, SIZE_MAX,
    SPANNING, WALKABLE, WALL_KINDS, WALL_SIDES, emptyDelta, legacyToSceneMap,
} from './scene-map-schema.js';

const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const arr = (v) => (Array.isArray(v) ? v : []);
const int = (v, d = 0) => {
    const n = typeof v === 'string' ? Number(v.trim()) : v;
    return typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : d;
};
const num = (v, d = 0) => {
    const n = typeof v === 'string' ? Number(v.trim()) : v;
    return typeof n === 'number' && Number.isFinite(n) ? n : d;
};
const str = (v, d = '') => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : d);
const bool = (v, d = false) => (typeof v === 'boolean' ? v : v === 'true' ? true : v === 'false' ? false : d);
const pt = (v) => {
    if (Array.isArray(v) && v.length >= 2) return [int(v[0]), int(v[1])];
    if (isObj(v) && 'x' in v && 'y' in v) return [int(v.x), int(v.y)];
    return null;
};

function pick(v, list, d, alias) {
    const s = str(v).toLowerCase().replace(/[\s-]+/g, '_');
    if (list.includes(s)) return [s, true];
    if (alias && alias[s]) return [alias[s], true];
    return [d, false];
}

export function parseJson(text) {
    const raw = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    if (!raw) return { value: null, error: '返回内容为空' };
    try { return { value: JSON.parse(raw), error: null }; } catch { /* fall through */ }
    const a = raw.indexOf('{');
    const b = raw.lastIndexOf('}');
    if (a >= 0 && b > a) {
        try { return { value: JSON.parse(raw.slice(a, b + 1)), error: null }; } catch (e) { return { value: null, error: String(e?.message || e) }; }
    }
    return { value: null, error: '未找到有效的 JSON 对象' };
}

function coerceArea(v, notes) {
    let shape = arr(v.shape || v.poly || v.points).map(pt).filter(Boolean);
    if (!shape.length && 'x' in v && 'y' in v && 'w' in v && 'h' in v) {
        const x = int(v.x), y = int(v.y), w = Math.max(1, int(v.w, 1)), h = Math.max(1, int(v.h, 1));
        shape = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    }
    const [floor, okF] = pick(v.floor ?? v.ground, FLOORS, 'stone', FLOOR_ALIASES);
    const [cover, okC] = pick(v.cover, COVERS, 'indoor');
    if (!okF && v.floor) notes.push(`area ${str(v.id)}: floor '${str(v.floor)}' 未知，已回落为 stone`);
    if (!okC && v.cover) notes.push(`area ${str(v.id)}: cover '${str(v.cover)}' 未知，已回落为 indoor`);
    return {
        id: str(v.id),
        name: str(v.name),
        layer: str(v.layer),
        floor,
        cover,
        elev: num(v.elev),
        shape,
        label: bool(v.label, true),
        open_to: arr(v.open_to).map(x => str(x)).filter(Boolean),
        hidden: bool(v.hidden),
    };
}

function coerceOpening(v, notes, allowPartial = false) {
    const at = pt(v.at);
    const [type, okT] = pick(v.type, OPENINGS, 'door', {
        gate: 'double_door', doorway: 'archway', arch: 'archway', opening: 'archway', double: 'double_door',
        secret: 'secret_door', breach: 'hole', gap: 'hole', shoji: 'sliding', fusuma: 'sliding', blast_door: 'airlock',
        entry: 'door', entrance: 'door', exit: 'door', passage: 'archway', port: 'door',
    });
    const [state] = pick(v.state, OPENING_STATES, 'closed');
    if (!at && !(allowPartial && str(v.id))) {
        notes.push(`opening ${str(v.id)}: 缺少坐标 at，已忽略`);
        return null;
    }
    if (v.type && !okT) notes.push(`opening ${str(v.id)}: type '${str(v.type)}' 未知，已设为 door`);
    const between = arr(v.between).map(x => str(x));
    return {
        id: str(v.id),
        type: v.type ? type : (allowPartial ? '' : type),
        at: at || null,
        width: v.width !== undefined ? Math.max(1, int(v.width, 1)) : (allowPartial ? 0 : 1),
        state: v.state ? state : (allowPartial ? '' : state),
        between: [between[0] || '', between[1] || 'outside'],
        hidden: v.hidden !== undefined ? bool(v.hidden) : (allowPartial ? undefined : false),
    };
}

function coerceFeature(v, notes) {
    const [type, okT] = pick(v.type, FEATURES, 'crate', FEATURE_ALIASES);
    if (!okT) { notes.push(`feature ${str(v.id)}: 词表外构件 '${str(v.type)}' 已忽略`); return null; }
    const at = pt(v.at);
    if (!at) { notes.push(`feature ${str(v.id)}: 缺少坐标 at，已忽略`); return null; }
    const size = pt(v.size) || [1, 1];
    const [facing] = pick(v.facing, FACINGS, 's');
    const [against] = pick(v.against, WALL_SIDES, 'none', { '': 'none', free: 'none', north: 'n', south: 's', east: 'e', west: 'w' });
    return {
        id: str(v.id),
        type,
        at,
        size,
        facing,
        against,
        area: str(v.area),
        label: str(v.label),
        hidden: bool(v.hidden),
    };
}

function coerceLight(v, notes) {
    const [type, okT] = pick(v.type, LIGHTS, 'lamp', {
        fire: 'campfire', lantern: 'lamp', window: 'window_light', sun: 'window_light',
        candles: 'candle', neon: 'lamp', streetlamp: 'lamp', gas_lamp: 'lamp',
    });
    const at = pt(v.at);
    if (!at) { notes.push(`light ${str(v.id)}: 缺少坐标 at，已忽略`); return null; }
    if (!okT && v.type) notes.push(`light ${str(v.id)}: type '${str(v.type)}' 已设为 lamp`);
    return { id: str(v.id), type, at, lit: bool(v.lit, true), area: str(v.area), held_by: str(v.held_by) };
}

function coerceActor(v, notes) {
    const name = str(v.name);
    const at = pt(v.at);
    if (!name) { notes.push('无名人物条目已忽略'); return null; }
    const [facing] = pick(v.facing, FACINGS, 's');
    const sitRef = str(v.sit);
    const [pose] = pick(v.pose || (sitRef ? 'sit' : ''), POSES, 'stand', { standing: 'stand', sitting: 'sit', lying: 'lie', dead: 'down', fallen: 'down' });
    const [side] = pick(v.side, SIDES, 'neutral', { enemy: 'foe', hostile: 'foe', friend: 'ally', npc: 'neutral', hero: 'player', pc: 'player' });
    return {
        name,
        at: at || [-1, -1],
        near: str(v.near || sitRef),
        facing,
        look_at: str(v.look_at),
        pose,
        side,
        hidden: bool(v.hidden),
        area: str(v.area),
    };
}

function coerceNote(v) {
    const at = pt(v.at);
    const textVal = str(v.text);
    if (!at || !textVal) return null;
    return { text: textVal.slice(0, 18), at, area: str(v.area), hidden: bool(v.hidden) };
}

function coerceRumor(v) {
    const name = str(v.name).slice(0, 20);
    const quote = str(v.quote).slice(0, 96);
    if (!name || !quote) return null;
    const [kind] = pick(v.kind, PLACE_KINDS, 'other');
    return {
        name,
        kind,
        from: str(v.from).slice(0, 20),
        dir: coercePlaceDir(v.dir),
        distance: str(v.distance).slice(0, 24),
        quote,
    };
}

function coerceWall(v) {
    const line = arr(v.line).map(pt).filter(Boolean);
    if (line.length < 2) return null;
    const [kind] = pick(v.kind, WALL_KINDS, 'wall');
    return { kind, layer: str(v.layer), line };
}

const listOf = (v, fn, notes) => arr(v).filter(isObj).map(o => fn(o, notes)).filter(Boolean);

const DIR_ALIASES = Object.freeze({
    北: 'n', 正北: 'n', north: 'n',
    东北: 'ne', northeast: 'ne',
    东: 'e', 正东: 'e', east: 'e',
    东南: 'se', southeast: 'se',
    南: 's', 正南: 's', south: 's',
    西南: 'sw', southwest: 'sw',
    西: 'w', 正西: 'w', west: 'w',
    西北: 'nw', northwest: 'nw',
});
const SPAN_ALIASES = Object.freeze({
    隔壁: 'adjacent', 街坊: 'adjacent', 邻近: 'adjacent', near: 'adjacent', close: 'adjacent',
    城内: 'district', 街区: 'district', 镇内: 'district', town: 'district', city: 'district',
    近郊: 'outskirts', 郊外: 'outskirts', 城外: 'outskirts', suburb: 'outskirts',
    远方: 'region', 异域: 'region', 跨城: 'region', far: 'region', distant: 'region',
});

function coercePlaceDir(raw) {
    const s = str(raw).toLowerCase();
    if (PLACE_DIRS.includes(s)) return s;
    return DIR_ALIASES[s] || '';
}

function coercePlaceSpan(raw) {
    const s = str(raw).toLowerCase();
    if (PLACE_SPANS.includes(s)) return s;
    return SPAN_ALIASES[s] || 'district';
}

export function coerceMap(raw) {
    const errors = [];
    const fixes = [];
    if (!isObj(raw)) return { map: null, errors: ['输出不是 JSON 对象'], fixes };
    const root = isObj(raw.map) && isObj(raw.map.place) ? raw.map : raw;
    const p = isObj(root.place) ? root.place : {};
    const g = isObj(p.grid) ? p.grid : (isObj(root.grid) ? root.grid : {});
    if (!isObj(root.place) || (!isObj(p.grid) && !isObj(root.grid))) errors.push('缺少 place.grid {w, h}');
    const [kind] = pick(p.kind, PLACE_KINDS, 'other');
    const [cover] = pick(p.cover, COVERS, 'indoor');
    const map = {
        place: {
            name: str(p.name || root.name),
            kind,
            cover,
            grid: { w: int(g.w, 16), h: int(g.h, 12) },
            dir: coercePlaceDir(p.dir),
            span: coercePlaceSpan(p.span),
            distance: str(p.distance).slice(0, 28),
        },
        layers: arr(root.layers).filter(isObj).map(l => ({ id: str(l.id), name: str(l.name) })).filter(l => l.id),
        areas: listOf(root.areas, coerceArea, fixes),
        walls: listOf(root.walls, o => coerceWall(o), fixes),
        openings: listOf(root.openings, coerceOpening, fixes),
        features: listOf(root.features, coerceFeature, fixes),
        lights: listOf(root.lights, coerceLight, fixes),
        actors: listOf(root.actors, coerceActor, fixes),
        notes: listOf(root.notes, o => coerceNote(o), fixes),
        rumors: listOf(root.rumors, o => coerceRumor(o), fixes).slice(0, 4),
    };
    if (!map.areas.length) errors.push('areas 为空：每一个可通行空间都必须写成 area 多边形');
    return { map, errors, fixes };
}

export function coerceDelta(raw) {
    const fixes = [];
    if (!isObj(raw)) return { delta: null, errors: ['输出不是 JSON 对象'], fixes };
    const root = isObj(raw.map) && ('scene_changed' in raw.map || 'actors' in raw.map || 'reveal' in raw.map) ? raw.map : raw;
    const d = emptyDelta();
    d.scene_changed = bool(root.scene_changed);
    d.actors = listOf(root.actors, coerceActor, fixes);
    d.actors_remove = arr(root.actors_remove).map(x => str(x)).filter(Boolean);
    d.reveal = arr(root.reveal).map(x => str(x)).filter(Boolean);
    d.areas = listOf(root.areas, coerceArea, fixes);
    d.openings = listOf(root.openings, (o, n) => coerceOpening(o, n, true), fixes);
    d.features = listOf(root.features, coerceFeature, fixes);
    d.features_remove = arr(root.features_remove).map(x => str(x)).filter(Boolean);
    d.lights = listOf(root.lights, coerceLight, fixes);
    d.notes = listOf(root.notes || root.notes_add, o => coerceNote(o), fixes);
    d.notes_remove = arr(root.notes_remove).map(x => str(x)).filter(Boolean);
    d.rumors = listOf(root.rumors, o => coerceRumor(o), fixes).slice(0, 4);
    return { delta: d, errors: [], fixes };
}

const bareName = (s) => String(s || '').replace(/[（(][^）)]*[）)]/g, '').replace(/[\s·・]/g, '').trim();
const sameName = (a, b) => typeof a === 'string' && typeof b === 'string' && (a === b || (bareName(a) && bareName(a) === bareName(b)));

function upsert(items, add, keyFn) {
    const out = [...items];
    for (const it of add) {
        const k = keyFn(it);
        const i = out.findIndex(x => keyFn(x) === k);
        if (i >= 0) out[i] = it;
        else out.push(it);
    }
    return out;
}

export function applyDelta(map, delta) {
    const m = JSON.parse(JSON.stringify(map));
    for (const id of delta.reveal || []) {
        const a = m.areas.find(x => x.id === id) || m.areas.find(x => x.name === id);
        if (a) a.hidden = false;
    }
    m.areas = upsert(m.areas, delta.areas || [], a => a.id);
    for (const op of delta.openings || []) {
        const idx = m.openings.findIndex(x => x.id && x.id === op.id);
        if (idx >= 0) {
            const prev = m.openings[idx];
            m.openings[idx] = {
                ...prev,
                type: op.type || prev.type,
                at: op.at || prev.at,
                width: op.width > 0 ? op.width : prev.width,
                state: op.state || prev.state,
                between: op.between?.[0] ? op.between : prev.between,
                hidden: op.hidden !== undefined ? op.hidden : prev.hidden,
            };
        } else if (op.at) {
            m.openings.push({
                ...op,
                type: op.type || 'door',
                width: op.width > 0 ? op.width : 1,
                state: op.state || 'closed',
                hidden: Boolean(op.hidden),
            });
        }
    }
    const featRemove = new Set(delta.features_remove || []);
    m.features = upsert(m.features.filter(f => !featRemove.has(f.id)), delta.features || [], f => f.id);
    m.lights = upsert(m.lights, delta.lights || [], l => l.id);
    m.actors = m.actors.filter(a => !(delta.actors_remove || []).some(n => sameName(a.name, n)));
    for (const a of delta.actors || []) {
        const i = m.actors.findIndex(x => sameName(x.name, a.name));
        if (i >= 0) m.actors[i] = a;
        else m.actors.push(a);
    }
    const noteRemove = new Set(delta.notes_remove || []);
    m.notes = upsert(m.notes.filter(n => !noteRemove.has(n.text)), delta.notes || [], n => n.text);
    if (Array.isArray(delta.rumors) && delta.rumors.length) {
        m.rumors = upsert(m.rumors || [], delta.rumors, r => r.name).slice(-6);
    }
    for (const l of m.lights) {
        if (!l.held_by) continue;
        const who = m.actors.find(a => sameName(a.name, l.held_by));
        if (who && Array.isArray(who.at)) {
            l.at = [who.at[0], who.at[1]];
            l.area = who.area;
        }
    }
    return m;
}

export function placeKey(location) {
    const clean = String(location || '').trim();
    if (!clean) return '';
    return clean.split(/\s*[·・\-—/]\s*/).map(s => s.trim()).filter(Boolean).join('-');
}

// ── 几何辅助 ──
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function shoelace(p) {
    let s = 0;
    for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length];
        s += a[0] * b[1] - b[0] * a[1];
    }
    return s / 2;
}

function inside(x, y, p) {
    let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [xi, yi] = p[i];
        const [xj, yj] = p[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
}

function onSegment(x, y, a, b) {
    const cross = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    if (Math.abs(cross) > 1e-9) return false;
    return x >= Math.min(a[0], b[0]) - 1e-9 && x <= Math.max(a[0], b[0]) + 1e-9
        && y >= Math.min(a[1], b[1]) - 1e-9 && y <= Math.max(a[1], b[1]) + 1e-9;
}

function insideOrOn(x, y, p) {
    for (let i = 0; i < p.length; i++) if (onSegment(x, y, p[i], p[(i + 1) % p.length])) return true;
    return inside(x, y, p);
}

function properCross(a, b, c, d) {
    const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}

function selfCrossing(p) {
    const n = p.length;
    for (let i = 0; i < n; i++) {
        for (let j = i + 2; j < n; j++) {
            if (i === 0 && j === n - 1) continue;
            if (properCross(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return true;
        }
    }
    return false;
}

function cleanShape(shape, W, H) {
    let p = shape.map(([x, y]) => [clamp(x, 0, W), clamp(y, 0, H)]);
    p = p.filter((q, i) => i === 0 || q[0] !== p[i - 1][0] || q[1] !== p[i - 1][1]);
    while (p.length > 1 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) p.pop();
    let changed = true;
    while (changed && p.length > 3) {
        changed = false;
        for (let i = 0; i < p.length; i++) {
            const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
            if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) === 0) {
                p.splice(i, 1);
                changed = true;
                break;
            }
        }
    }
    if (p.length >= 3 && shoelace(p) < 0) p.reverse();
    if (p.length >= 3) {
        let k = 0;
        for (let i = 1; i < p.length; i++) {
            if (p[i][1] < p[k][1] || (p[i][1] === p[k][1] && p[i][0] < p[k][0])) k = i;
        }
        p = [...p.slice(k), ...p.slice(0, k)];
    }
    return p;
}

function bridgeGaps(m, W, H, fixes) {
    const inGrid = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    const cellsOf = (a) => {
        const s = new Set();
        const sh = cleanShape(a.shape, W, H);
        if (sh.length < 3) return s;
        const xs = sh.map(p => p[0]), ys = sh.map(p => p[1]);
        for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
            for (let x = Math.min(...xs); x < Math.max(...xs); x++) {
                if (inGrid(x, y) && inside(x + 0.5, y + 0.5, sh)) s.add(y * W + x);
            }
        }
        return s;
    };
    const sets = m.areas.map(cellsOf);
    const occupied = new Map();
    m.areas.forEach((a, i) => {
        const s = occupied.get(a.layer) ?? new Set();
        sets[i].forEach(c => s.add(c));
        occupied.set(a.layer, s);
    });
    const idx = (ref) => {
        const i = m.areas.findIndex(a => a.id === ref);
        return i >= 0 ? i : m.areas.findIndex(a => a.name === ref);
    };
    for (const o of m.openings) {
        if (o.type === 'window' || o.between[1] === 'outside' || o.between[0] === 'outside') continue;
        const a = idx(o.between[0]), b = idx(o.between[1]);
        if (a < 0 || b < 0 || a === b || m.areas[a].layer !== m.areas[b].layer) continue;
        const A = m.areas[a], B = m.areas[b];
        const touch = [...sets[a]].some(c => {
            const x = c % W, y = Math.floor(c / W);
            return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inGrid(x + dx, y + dy) && sets[b].has((y + dy) * W + x + dx));
        });
        if (touch) continue;
        const occ = occupied.get(A.layer);
        let best = null;
        for (const ca of [...sets[a]].sort((p, q) => p - q)) {
            const ax = ca % W, ay = Math.floor(ca / W);
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                let x = ax + dx, y = ay + dy;
                const path = [];
                while (inGrid(x, y) && path.length <= 6 && !occ.has(y * W + x)) {
                    path.push([x, y]);
                    x += dx; y += dy;
                }
                if (!path.length || path.length > 6 || !inGrid(x, y) || !sets[b].has(y * W + x)) continue;
                const d = path.length + Math.hypot(ax - o.at[0], ay - o.at[1]) * 0.01;
                if (!best || d < best.d) best = { path, d, dx, dy };
            }
        }
        if (!best) continue;
        const xs = best.path.map(p => p[0]), ys = best.path.map(p => p[1]);
        const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs) + 1, Math.max(...ys) + 1];
        let id = `${A.id}_${B.id}_passage`;
        while (m.areas.some(x => x.id === id)) id += '_';
        m.areas.push({
            id,
            name: '通道',
            layer: A.layer,
            floor: A.floor === 'water_deep' ? B.floor : A.floor,
            cover: A.cover === 'outdoor' ? B.cover : A.cover,
            elev: 0,
            shape: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]],
            label: false,
            open_to: [B.id],
            hidden: A.hidden && B.hidden,
        });
        B.open_to = [...B.open_to, id];
        const [px, py] = best.path[0];
        o.at = best.dx === 1 ? [px, py] : best.dx === -1 ? [px + 1, py] : best.dy === 1 ? [px, py] : [px, py + 1];
        o.width = 1;
        o.between = [A.id, id];
        best.path.forEach(([x, y]) => occ.add(y * W + x));
        sets.push(new Set(best.path.map(([x, y]) => y * W + x)));
        fixes.push(`opening ${o.id}: 自动补入 ${best.path.length} 格通道连接 ${A.id} 与 ${B.id}`);
    }
}

export function matchName(name, roster) {
    const exact = roster.find(r => r.name === name);
    if (exact) return exact;
    const n = bareName(name);
    const byNorm = roster.filter(r => bareName(r.name) === n);
    if (byNorm.length === 1) return byNorm[0];
    const sub = roster.filter(r => n.length >= 2 && (bareName(r.name).includes(n) || n.includes(bareName(r.name))));
    return sub.length === 1 ? sub[0] : null;
}

export function checkMap(input, ctx = {}) {
    const m = JSON.parse(JSON.stringify(input));
    const errors = [];
    const fixes = [];
    const warnings = [];

    const W = clamp(int(m.place?.grid?.w, 16), 4, 64);
    const H = clamp(int(m.place?.grid?.h, 12), 4, 64);
    if (!m.place) m.place = { name: '当前场所', kind: 'other', cover: 'indoor', grid: { w: W, h: H } };
    m.place.grid = { w: W, h: H };
    const inGrid = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

    // 自动拍平误拆的水平图层：若模型将同地面不重叠的室内外区域拆进了不同 layer（或跨 layer 开了门），自动合并为单层 ""
    const distinctAreaLayers = new Set((m.areas || []).map(a => a?.layer || ''));
    if ((m.layers && m.layers.length > 0) || distinctAreaLayers.size > 1) {
        const layerCells = new Map();
        let hasVerticalOverlap = false;
        for (const a of m.areas || []) {
            const ly = a?.layer || '';
            const sh = cleanShape(a?.shape || [], W, H);
            if (sh.length < 3) continue;
            if (!layerCells.has(ly)) layerCells.set(ly, new Set());
            const curSet = layerCells.get(ly);
            const xs = sh.map(p => p[0]), ys = sh.map(p => p[1]);
            for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
                for (let x = Math.min(...xs); x < Math.max(...xs); x++) {
                    if (!inGrid(x, y) || !inside(x + 0.5, y + 0.5, sh)) continue;
                    const cell = y * W + x;
                    for (const [otherLy, otherSet] of layerCells.entries()) {
                        if (otherLy !== ly && otherSet.has(cell)) {
                            hasVerticalOverlap = true;
                            break;
                        }
                    }
                    curSet.add(cell);
                }
            }
        }
        const areaById = new Map((m.areas || []).map(a => [a.id, a]));
        const hasCrossLayerOpening = (m.openings || []).some(o => {
            const a0 = areaById.get(o?.between?.[0]), a1 = areaById.get(o?.between?.[1]);
            return a0 && a1 && (a0.layer || '') !== (a1.layer || '');
        });
        if (!hasVerticalOverlap || hasCrossLayerOpening || layerCells.size <= 1) {
            m.layers = [];
            for (const a of m.areas || []) a.layer = '';
            for (const w of m.walls || []) w.layer = '';
            if (distinctAreaLayers.size > 1) fixes.push('已将同层水平相邻区域自动合并至统一平面图层');
        }
    }

    bridgeGaps(m, W, H, fixes);

    const seenLayer = new Set();
    m.layers = (m.layers || []).filter(l => (l.id && !seenLayer.has(l.id) ? (seenLayer.add(l.id), true) : false));
    const L = m.layers.length ? m.layers.map(l => l.id) : [''];
    const fixLayer = (id, what) => {
        if (L.includes(id)) return id;
        const byName = m.layers.find(l => l.name === id);
        if (byName) return byName.id;
        if (L.length === 1) return L[0];
        warnings.push(`${what}: 未知层 '${id}'，归入 '${L[0]}'`);
        return L[0];
    };

    const usedIds = new Set();
    const uniq = (id, base) => {
        let s = id || base;
        if (!usedIds.has(s)) { usedIds.add(s); return s; }
        let k = 2;
        while (usedIds.has(`${s}_${k}`)) k++;
        s = `${s}_${k}`;
        usedIds.add(s);
        return s;
    };

    const areas = [];
    for (const a of m.areas || []) {
        const shape = cleanShape(a.shape || [], W, H);
        if (shape.length < 3 || Math.abs(shoelace(shape)) < 1) {
            errors.push(`区域 ${a.id || a.name}: 多边形面积不足（至少给 3 个不共线的网格角点）`);
            continue;
        }
        if (selfCrossing(shape)) errors.push(`区域 ${a.id}: 多边形自交，请按顺时针依次写出角点`);
        const id = uniq(a.id, `area${areas.length + 1}`);
        areas.push({
            ...a,
            id,
            name: a.name || '',
            layer: fixLayer(a.layer || '', `area ${id}`),
            shape,
            elev: Math.round(num(a.elev) * 10) / 10,
            open_to: Array.isArray(a.open_to) ? a.open_to : [],
            hidden: Boolean(a.hidden),
            label: a.label !== false,
        });
    }
    m.areas = areas;
    const areaIdx = new Map(areas.map((a, i) => [a.id, i]));
    const findArea = (ref) => (areaIdx.has(ref) ? areaIdx.get(ref) : areas.findIndex(a => a.name && a.name === ref));
    const polyA = areas.map(a => Math.abs(shoelace(a.shape)));

    const parent = areas.map(() => -1);
    areas.forEach((a, i) => {
        let best = -1;
        areas.forEach((b, j) => {
            if (i === j || a.layer !== b.layer || polyA[i] >= polyA[j]) return;
            const pts = a.shape.flatMap((p, k) => {
                const q = a.shape[(k + 1) % a.shape.length];
                return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]];
            });
            if (pts.every(([x, y]) => insideOrOn(x, y, b.shape)) && (best < 0 || polyA[j] < polyA[best])) best = j;
        });
        parent[i] = best;
    });
    const isAncestor = (anc, i) => {
        for (let p = parent[i]; p >= 0; p = parent[p]) if (p === anc) return true;
        return false;
    };
    const joined = (a, b) => {
        if (a < 0 || b < 0 || a === b) return a === b && a >= 0;
        const A = areas[a], B = areas[b];
        if (A.cover !== B.cover) return false;
        if (isAncestor(a, b) || isAncestor(b, a)) return true;
        const pa = parent[a];
        return pa >= 0 && pa === parent[b] && areas[pa].cover === A.cover;
    };
    const explicitOpeningPairs = new Set();
    for (const o of m.openings || []) {
        const ia = findArea(o?.between?.[0]);
        const ib = findArea(o?.between?.[1]);
        if (ia >= 0 && ib >= 0 && ia !== ib) {
            explicitOpeningPairs.add(`${Math.min(ia, ib)}:${Math.max(ia, ib)}`);
        }
    }
    const openTo = (a, b) => {
        if (a < 0 || b < 0 || a === b) return false;
        // 若两区之间显式声明了门窗，或一内一外，必须保留实体墙线供门窗安放，忽略误填的 open_to
        if (explicitOpeningPairs.has(`${Math.min(a, b)}:${Math.max(a, b)}`)) return false;
        if ((areas[a].cover === 'indoor') !== (areas[b].cover === 'indoor')) return false;
        return areas[a].open_to.includes(areas[b].id) || areas[b].open_to.includes(areas[a].id);
    };

    // 栅格化每格所属区域（区中区面积更小者优先覆盖）
    const owner = {};
    for (const l of L) owner[l] = new Array(W * H).fill(-1);
    const order = areas.map((_, i) => i).sort((a, b) => polyA[b] - polyA[a] || a - b);
    for (const i of order) {
        const a = areas[i];
        const ownArr = owner[a.layer];
        const xs = a.shape.map(p => p[0]), ys = a.shape.map(p => p[1]);
        for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
            for (let x = Math.min(...xs); x < Math.max(...xs); x++) {
                if (!inGrid(x, y) || !inside(x + 0.5, y + 0.5, a.shape)) continue;
                ownArr[y * W + x] = i;
            }
        }
    }
    const cellsOf = areas.map(() => []);
    for (const l of L) owner[l].forEach((i, c) => { if (i >= 0) cellsOf[i].push(c); });
    areas.forEach((a, i) => {
        if (!cellsOf[i].length) errors.push(`区域 ${a.id} (${a.name}) 未覆盖任何格子`);
    });
    const own = (l, x, y) => (inGrid(x, y) ? owner[l][y * W + x] : -1);

    // 墙线自动推导
    const needWall = (a, b) => {
        if (a === b) return false;
        if (a < 0 && b < 0) return false;
        if (a < 0 || b < 0) return areas[a < 0 ? b : a].cover !== 'outdoor';
        if (openTo(a, b)) return false;
        if (areas[a].cover === 'outdoor' && areas[b].cover === 'outdoor') return false;
        return !joined(a, b);
    };
    const walls = {};
    for (const l of L) {
        const set = new Set();
        for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
                const a = own(l, x, y);
                if (x === 0 && needWall(a, -1)) set.add(`v,0,${y}`);
                if (y === 0 && needWall(a, -1)) set.add(`h,${x},0`);
                if (needWall(a, own(l, x + 1, y))) set.add(`v,${x + 1},${y}`);
                if (needWall(a, own(l, x, y + 1))) set.add(`h,${x},${y + 1}`);
            }
        }
        walls[l] = set;
    }

    m.walls = (m.walls || []).map(wl => ({
        ...wl,
        layer: fixLayer(wl.layer || '', 'wall'),
        line: wl.line.map(([x, y]) => [clamp(x, 0, W), clamp(y, 0, H)]),
    }));
    for (const wl of m.walls) {
        const set = walls[wl.layer];
        for (let k = 0; k + 1 < wl.line.length; k++) {
            let [x, y] = wl.line[k];
            const [x1, y1] = wl.line[k + 1];
            const adx = Math.abs(x1 - x), ady = Math.abs(y1 - y);
            const sx = Math.sign(x1 - x), sy = Math.sign(y1 - y);
            let mx = 0, my = 0;
            while (mx < adx || my < ady) {
                const moveX = my >= ady || (mx < adx && (mx + 0.5) * ady <= (my + 0.5) * adx);
                if (moveX) { const nx = x + sx; set.add(`h,${Math.min(x, nx)},${y}`); x = nx; mx++; }
                else { const ny = y + sy; set.add(`v,${x},${Math.min(y, ny)}`); y = ny; my++; }
            }
        }
    }

    const sidesOf = (key) => {
        const [t, xs, ys] = key.split(',');
        const x = +xs, y = +ys;
        return t === 'h' ? [x, y - 1, x, y] : [x - 1, y, x, y];
    };

    // 门窗贴边与门口净空
    const OUT = -2;
    const openEdge = {};
    const doorway = {};
    for (const l of L) { openEdge[l] = new Map(); doorway[l] = new Set(); }
    const openings = [];
    const openingEdges = [];
    const passableOpening = (o) => o.type !== 'window';

    for (const o0 of m.openings || []) {
        const o = {
            ...o0,
            id: uniq(o0.id, 'o'),
            type: o0.type || 'door',
            width: Math.max(1, o0.width || 1),
            state: o0.state || 'closed',
            hidden: Boolean(o0.hidden),
            between: [...(o0.between || ['', 'outside'])],
        };
        if (!Array.isArray(o.at) || o.at.length < 2) continue;
        if (o.between[0] === 'outside' && o.between[1] !== 'outside') o.between = [o.between[1], o.between[0]];
        let a = findArea(o.between[0]);
        if (a < 0 && areas.length === 1) a = 0;
        let b = o.between[1] === 'outside' ? OUT : findArea(o.between[1]);
        // 当副模型省略 between 时，根据门窗坐标 at 自动从最近墙边推导两侧相邻区域
        if (a < 0 || (b < 0 && b !== OUT)) {
            let bestInf = null;
            const [ox, oy] = o.at;
            for (const l of L) {
                for (const k of walls[l]) {
                    const [t, xs, ys] = k.split(',');
                    const ex = +xs, ey = +ys;
                    const [x1, y1, x2, y2] = sidesOf(k);
                    const c1 = own(l, x1, y1), c2 = own(l, x2, y2);
                    if (c1 === c2 || (c1 < 0 && c2 < 0)) continue;
                    const mx = t === 'h' ? ex + 0.5 : ex;
                    const my = t === 'h' ? ey : ey + 0.5;
                    const dist = Math.hypot(mx - ox, my - oy);
                    if (!bestInf || dist < bestInf.dist) {
                        const infA = c1 >= 0 ? c1 : c2;
                        const infB = (c1 >= 0 && c2 >= 0) ? (infA === c1 ? c2 : c1) : OUT;
                        bestInf = { dist, a: infA, b: infB };
                    }
                }
            }
            if (bestInf && bestInf.dist <= 4.5) {
                a = bestInf.a;
                b = bestInf.b;
                fixes.push(`opening ${o.id}: 自动从墙边推导连接 [${areas[a].id}, ${b === OUT ? 'outside' : areas[b].id}]`);
            }
        }
        if (a < 0 || (b < 0 && b !== OUT)) {
            errors.push(`门窗 ${o.id}: between [${o.between.join(', ')}] 指向不存在的区域`);
            continue;
        }
        o.between = [areas[a].id, b === OUT ? 'outside' : areas[b].id];
        const l = areas[a].layer;
        const fits = (oc, target) => oc === target || joined(oc, target);
        const isB = (oc) => (b === OUT
            ? oc === -1 || (oc >= 0 && areas[oc].cover === 'outdoor' && areas[a].cover !== 'outdoor' && !fits(oc, a))
            : fits(oc, b));
        const separates = (key) => {
            const [x1, y1, x2, y2] = sidesOf(key);
            const c1 = own(l, x1, y1), c2 = own(l, x2, y2);
            return (fits(c1, a) && isB(c2)) || (fits(c2, a) && isB(c1));
        };
        const taken = (key) => openEdge[l].has(key);
        const width = clamp(o.width || 1, 1, 8);
        const run = (t, x, y, n) => Array.from({ length: n }, (_, i) => (t === 'h' ? `h,${x + i},${y}` : `v,${x},${y + i}`));
        let chosen = null;
        const [ax, ay] = o.at;
        for (const t of ['h', 'v']) {
            const r = run(t, ax, ay, width);
            if (r.every(k => separates(k) && !taken(k))) { chosen = { t, x: ax, y: ay, n: width }; break; }
        }
        if (!chosen) {
            let best = null;
            for (const t of ['h', 'v']) {
                const lines = t === 'h' ? H + 1 : W + 1;
                const along = t === 'h' ? W : H;
                for (let q = 0; q < lines; q++) {
                    let s = 0;
                    while (s < along) {
                        const key = i => (t === 'h' ? `h,${i},${q}` : `v,${q},${i}`);
                        if (!separates(key(s)) || taken(key(s))) { s++; continue; }
                        let e = s;
                        while (e + 1 < along && separates(key(e + 1)) && !taken(key(e + 1))) e++;
                        const len = e - s + 1;
                        const n = Math.min(width, len);
                        for (let st = s; st + n - 1 <= e; st++) {
                            const [px, py] = t === 'h' ? [st, q] : [q, st];
                            const corner = len > n + 1 && (st === s || st + n - 1 === e) ? 0.25 : 0;
                            const d = Math.hypot(px - ax, py - ay) + corner + (n < width ? 2 : 0);
                            if (!best || d < best.d - 1e-9) best = { t, x: px, y: py, n, d };
                        }
                        s = e + 1;
                    }
                }
            }
            if (best) {
                chosen = best;
                fixes.push(`opening ${o.id}: 自动贴合到公共墙边 [${best.x},${best.y}]`);
            }
        }
        if (!chosen) {
            if (o.type === 'window') warnings.push(`window ${o.id}: 无贴合外墙，已忽略`);
            else errors.push(`门道 ${o.id}: ${o.between[0]} 与 ${o.between[1]} 没有共用墙边可安放`);
            continue;
        }
        o.at = [chosen.x, chosen.y];
        o.width = chosen.n;
        const keys = run(chosen.t, chosen.x, chosen.y, chosen.n);
        const idx = openings.length;
        openings.push(o);
        for (const k of keys) {
            openEdge[l].set(k, idx);
            if (passableOpening(o)) {
                const [x1, y1, x2, y2] = sidesOf(k);
                if (inGrid(x1, y1)) doorway[l].add(y1 * W + x1);
                if (inGrid(x2, y2)) doorway[l].add(y2 * W + x2);
            }
        }
        openingEdges.push({
            id: o.id,
            layer: l,
            type: o.type,
            state: o.state,
            hidden: o.hidden,
            edges: keys.map(k => {
                const [t, xs, ys] = k.split(',');
                const x = +xs, y = +ys;
                return t === 'h' ? [x, y, x + 1, y] : [x, y, x, y + 1];
            }),
        });
    }
    const oid = new Set();
    openings.forEach((o, i) => {
        const id = o.id && !oid.has(o.id) ? o.id : `op${i + 1}`;
        oid.add(id);
        o.id = id;
        openingEdges[i].id = id;
    });
    m.openings = openings;
    const wallBetween = (l, key) => walls[l].has(key) && !(openEdge[l].has(key) && passableOpening(openings[openEdge[l].get(key)]));
    const edgeKey = (x1, y1, x2, y2) => (x1 === x2 ? `h,${x1},${Math.max(y1, y2)}` : `v,${Math.max(x1, x2)},${y1}`);

    // 家具构件落位
    const blockedBy = {};
    for (const l of L) blockedBy[l] = new Array(W * H).fill(-1);
    const fid = new Set();
    const prepared = [];
    (m.features || []).forEach((f0, i) => {
        const f = { ...f0, at: [...f0.at], size: [...(f0.size || [1, 1])] };
        let id = f.id || `${f.type}_${i + 1}`;
        if (fid.has(id)) { let k = 2; while (fid.has(`${id}_${k}`)) k++; id = `${id}_${k}`; }
        fid.add(id);
        f.id = id;
        let [sw, sh] = [Math.max(1, int(f.size[0], 1)), Math.max(1, int(f.size[1], 1))];
        const [ml, ms] = SIZE_MAX[f.type] || [3, 2];
        const long = Math.min(Math.max(sw, sh), ml), short = Math.min(Math.min(sw, sh), ms);
        const nsz = sw >= sh ? [long, short] : [short, long];
        [sw, sh] = nsz;
        f.size = [sw, sh];
        f.at = [clamp(f.at[0], 0, Math.max(0, W - sw)), clamp(f.at[1], 0, Math.max(0, H - sh))];
        let ai = findArea(f.area);
        if (ai < 0) {
            const tally = new Map();
            for (const l of L) {
                for (let y = f.at[1]; y < f.at[1] + sh; y++) {
                    for (let x = f.at[0]; x < f.at[0] + sw; x++) {
                        const o = own(l, x, y);
                        if (o >= 0) tally.set(o, (tally.get(o) || 0) + 1);
                    }
                }
            }
            ai = [...tally.entries()].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0]?.[0] ?? -1;
            if (ai < 0) { errors.push(`feature ${id} (${f.type}) 落在所有区域之外`); return; }
        }
        f.area = areas[ai].id;
        prepared.push({ f, ai, l: areas[ai].layer, i });
    });

    const WATER_OK = new Set(['plank_bridge', 'sluice', 'boulder', 'rockery']);
    const ALONG_WALL = new Set([
        'bench', 'shelf', 'bookshelf', 'notice_board', 'keg_rack', 'counter', 'bar', 'table_long',
        'wardrobe', 'hearth', 'weapon_rack', 'workbench', 'desk', 'stove', 'forge', 'fence', 'stairs',
        'trough', 'altar', 'sacks', 'sofa', 'fridge', 'locker', 'console', 'server_rack', 'zither_table',
        'alembic', 'barricade',
    ]);
    const blocks = (t) => !OVERLAY.has(t) && !WALKABLE.has(t);
    const footprintOk = (p, x, y, w, h, facing, strictWall) => {
        const { f, ai, l } = p;
        if (x < 0 || y < 0 || x + w > W || y + h > H) return false;
        for (let yy = y; yy < y + h; yy++) {
            for (let xx = x; xx < x + w; xx++) {
                const c = yy * W + xx;
                const o = owner[l][c];
                if (o < 0) return false;
                if (!SPANNING.has(f.type) && o !== ai && !joined(o, ai)) return false;
                if (blocks(f.type) && blockedBy[l][c] >= 0) return false;
                if (blocks(f.type) && doorway[l].has(c)) return false;
                if (areas[o].floor === 'water_deep' && !WATER_OK.has(f.type) && !OVERLAY.has(f.type)) return false;
                if (xx > x && walls[l].has(`v,${xx},${yy}`)) return false;
                if (yy > y && walls[l].has(`h,${xx},${yy}`)) return false;
            }
        }
        if (strictWall && ON_WALL.has(f.type)) {
            const back = facing === 's' ? Array.from({ length: w }, (_, i) => `h,${x + i},${y}`)
                : facing === 'n' ? Array.from({ length: w }, (_, i) => `h,${x + i},${y + h}`)
                    : facing === 'e' ? Array.from({ length: h }, (_, i) => `v,${x},${y + i}`)
                        : Array.from({ length: h }, (_, i) => `v,${x + w},${y + i}`);
            const solid = back.filter(k => walls[l].has(k) && !openEdge[l].has(k)).length;
            if (solid * 2 < back.length || back.some(k => openEdge[l].has(k))) return false;
        }
        return true;
    };

    const ringSearch = (x0, y0, maxR, okFn) => {
        if (okFn(x0, y0)) return [x0, y0];
        for (let r = 1; r <= maxR; r++) {
            const cand = [];
            for (let dy = -r; dy <= r; dy++) {
                for (let dx = -r; dx <= r; dx++) {
                    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
                    cand.push([Math.abs(dx) + Math.abs(dy), y0 + dy, x0 + dx]);
                }
            }
            cand.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);
            for (const [, y, x] of cand) if (okFn(x, y)) return [x, y];
        }
        return null;
    };

    const sizeRank = (p) => p.f.size[0] * p.f.size[1];
    const placeOrder = [...prepared].sort((p, q) =>
        Number(OVERLAY.has(p.f.type)) - Number(OVERLAY.has(q.f.type))
        || Number(!FIXTURES.has(p.f.type)) - Number(!FIXTURES.has(q.f.type))
        || sizeRank(q) - sizeRank(p)
        || p.i - q.i);
    const kept = new Set();
    const OPP = { n: 's', s: 'n', e: 'w', w: 'e' };
    const sideEdges = (x, y, w, h, side) =>
        side === 'n' ? Array.from({ length: w }, (_, i) => `h,${x + i},${y}`)
            : side === 's' ? Array.from({ length: w }, (_, i) => `h,${x + i},${y + h}`)
                : side === 'w' ? Array.from({ length: h }, (_, i) => `v,${x},${y + i}`)
                    : Array.from({ length: h }, (_, i) => `v,${x + w},${y + i}`);

    for (const p of placeOrder) {
        const { f, l } = p;
        let [x, y] = f.at;
        let [w, h] = f.size;
        let facing = f.facing || 's';
        if (f.against && f.against !== 'none') {
            const side = f.against;
            const across = (side === 'w' || side === 'e') ? w > h : h > w;
            if (across && ALONG_WALL.has(f.type) && footprintOk(p, x, y, h, w, facing, false)) {
                [w, h] = [h, w];
            }
            const touchesWall = (xx, yy) => sideEdges(xx, yy, w, h, side).some(k => walls[l].has(k) && !openEdge[l].has(k));
            if (!touchesWall(x, y)) {
                const [dx, dy] = side === 'n' ? [0, -1] : side === 's' ? [0, 1] : side === 'w' ? [-1, 0] : [1, 0];
                for (let k = 1; k <= 3; k++) {
                    const nx = x + dx * k, ny = y + dy * k;
                    if (!footprintOk(p, nx, ny, w, h, facing, false)) break;
                    if (touchesWall(nx, ny)) { x = nx; y = ny; break; }
                }
            }
            if (ON_WALL.has(f.type) && facing !== OPP[side]) facing = OPP[side];
        }
        let ok = footprintOk(p, x, y, w, h, facing, true);
        if (!ok && ON_WALL.has(f.type) && footprintOk(p, x, y, w, h, facing, false)) {
            const alts = w === h ? ['s', 'n', 'e', 'w'] : w > h ? ['s', 'n'] : ['e', 'w'];
            const turn = alts.find(fc => fc !== facing && footprintOk(p, x, y, w, h, fc, true));
            if (turn) { facing = turn; ok = true; }
        }
        if (!ok) {
            const tries = [{ w, h, facing }];
            if (ON_WALL.has(f.type)) {
                for (const fc of ['s', 'n', 'e', 'w']) {
                    if (fc === facing) continue;
                    const turned = (fc === 'e' || fc === 'w') !== (facing === 'e' || facing === 'w');
                    tries.push(turned ? { w: h, h: w, facing: fc } : { w, h, facing: fc });
                }
            }
            let found = null;
            for (const t of tries) {
                const at = ringSearch(x, y, 10, (xx, yy) => footprintOk(p, xx, yy, t.w, t.h, t.facing, true));
                if (!at) continue;
                const d = Math.abs(at[0] - x) + Math.abs(at[1] - y) + (t.facing === facing ? 0 : 0.5);
                if (!found || d < found.d) found = { at, w: t.w, h: t.h, facing: t.facing, d };
            }
            if (!found && ON_WALL.has(f.type) && f.type !== 'wall_torch') {
                const freeAt = ringSearch(x, y, 6, (xx, yy) => footprintOk(p, xx, yy, w, h, facing, false));
                if (freeAt) {
                    found = { at: freeAt, w, h, facing, d: Math.abs(freeAt[0] - x) + Math.abs(freeAt[1] - y) };
                    fixes.push(`构件 ${f.id} (${f.type}) 转为独立落地摆放`);
                }
            }
            if (!found) {
                const msg = `构件 ${f.id} (${f.type}) 在 ${f.area} [${x},${y}] 附近放不下`;
                warnings.push(msg);
                continue;
            }
            [x, y] = found.at;
            [w, h] = [found.w, found.h];
            facing = found.facing;
        }
        f.at = [x, y];
        f.size = [w, h];
        f.facing = facing;
        if (blocks(f.type)) {
            for (let yy = y; yy < y + h; yy++) {
                for (let xx = x; xx < x + w; xx++) blockedBy[l][yy * W + xx] = p.i;
            }
        }
        kept.add(p.i);
    }
    m.features = prepared.filter(p => kept.has(p.i)).sort((p, q) => p.i - q.i).map(p => p.f);
    const featAt = (l, c) => {
        const i = blockedBy[l][c];
        return i >= 0 ? prepared.find(p => p.i === i)?.f || null : null;
    };
    const overlayAt = (l, x, y) =>
        m.features.find(f => !blocks(f.type) && areas[findArea(f.area)]?.layer === l
            && x >= f.at[0] && y >= f.at[1] && x < f.at[0] + f.size[0] && y < f.at[1] + f.size[1]) || null;

    // 人物落位与名单核对
    const roster = ctx.roster || [];
    const hero = ctx.hero || roster.find(r => r.side === 'player')?.name || '';
    const people = [];
    const taken = new Map();
    for (const l of L) taken.set(l, new Set());
    const seen = new Set();
    const ordered = [...(m.actors || [])].sort((a, b) => Number(b.name === hero) - Number(a.name === hero));
    for (const a0 of ordered) {
        const a = { ...a0, at: [...(a0.at || [-1, -1])] };
        if (roster.length) {
            const r = matchName(a.name, roster);
            if (!r) {
                if (ctx.preserveExistingActors) {
                    // 渲染已存地图时完整保留副模型已落位的同场角色，不因阅读器局部子页漏传名单而误删
                } else if (ctx.mode === 'delta') {
                    fixes.push(`${a.name} 已不在当前名单，移出图面`);
                    continue;
                } else {
                    errors.push(`"${a.name}" 不在当前在场名单中`);
                    continue;
                }
            } else {
                a.name = r.name;
                if (r.side === 'player' || r.side === 'foe') a.side = r.side;
            }
        }
        if (seen.has(a.name)) continue;
        seen.add(a.name);
        people.push(a);
    }
    // 若名单上有人未被模型写入（例如离线兜底或增量遗漏），自动补在主角附近可见区域
    if (roster.length && ctx.fillMissingRoster) {
        const mainArea = areas.find(a => !a.hidden && a.cover !== 'outdoor') || areas.find(a => !a.hidden) || areas[0];
        for (const r of roster) {
            if (!people.some(a => a.name === r.name) && mainArea) {
                const cells = cellsOf[areas.indexOf(mainArea)];
                const mid = cells[Math.floor(cells.length / 2)] ?? 0;
                people.push({
                    name: r.name,
                    at: [mid % W, Math.floor(mid / W)],
                    near: '',
                    facing: 's',
                    look_at: '',
                    pose: 'stand',
                    side: r.side || 'ally',
                    hidden: false,
                    area: mainArea.id,
                });
            }
        }
    }

    const seatFor = (pose, f) => !f || WALKABLE.has(f.type) || OVERLAY.has(f.type)
        || (SEATS.has(f.type) && pose === 'sit')
        || (BEDS.has(f.type) && (pose === 'lie' || pose === 'sit' || pose === 'down'));
    const placeOf = (a) => {
        let ai = findArea(a.area);
        let l = ai >= 0 ? areas[ai].layer : L[0];
        if (ai < 0) {
            const found = L.map(ly => [ly, own(ly, a.at[0], a.at[1])]).find(([, o]) => o >= 0);
            if (found) { l = found[0]; ai = found[1]; }
        }
        return { ai, l };
    };
    const okCellFor = (a, ai, l) => (x, y, strictArea) => {
        if (!inGrid(x, y)) return false;
        const c = y * W + x;
        const o = owner[l][c];
        if (o < 0) return false;
        if (strictArea && ai >= 0 && o !== ai && !joined(o, ai)) return false;
        if (taken.get(l).has(c)) return false;
        const f = featAt(l, c);
        if (!seatFor(a.pose, f)) return false;
        if (areas[o].floor === 'water_deep' && overlayAt(l, x, y)?.type !== 'plank_bridge') return false;
        return true;
    };
    const nearCells = (a, l, others) => {
        const nf = m.features.find(f => f.id === a.near && areas[findArea(f.area)]?.layer === l);
        const np = nf ? null : others.find(q => q !== a && sameName(q.name, a.near));
        if (!nf && !np) return null;
        const [x0, y0] = a.at;
        const fc = nf
            ? Array.from({ length: nf.size[0] * nf.size[1] }, (_, i) => [nf.at[0] + (i % nf.size[0]), nf.at[1] + Math.floor(i / nf.size[0])])
            : [np.at];
        const onIt = Boolean(nf) && ((SEATS.has(nf.type) && a.pose === 'sit') || (BEDS.has(nf.type) && (a.pose === 'lie' || a.pose === 'sit')));
        const isOn = (x, y) => fc.some(([u, v]) => u === x && v === y);
        const cands = [];
        if (onIt || (nf && WALKABLE.has(nf.type) && isOn(x0, y0))) cands.push(...fc);
        if (!onIt) {
            for (const [u, v] of fc) {
                for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]]) {
                    const x = u + dx, y = v + dy;
                    if (isOn(x, y) || cands.some(([p1, p2]) => p1 === x && p2 === y)) continue;
                    if (dx !== 0 && dy !== 0) {
                        if (wallBetween(l, edgeKey(u, v, x, v)) || wallBetween(l, edgeKey(u, v, u, y))) continue;
                    } else if (wallBetween(l, edgeKey(u, v, x, y))) continue;
                    cands.push([x, y]);
                }
            }
        }
        return { nf, np, onIt, cands };
    };

    const settled = new Set();
    const ready = people.map(a => {
        const { ai, l } = placeOf(a);
        const ok = okCellFor(a, ai, l)(a.at[0], a.at[1], true);
        const nc = ok && a.near ? nearCells(a, l, people) : null;
        return { a, ok, nc, inC: (x, y) => Boolean(nc) && nc.cands.some(([u, v]) => u === x && v === y) };
    });
    const adj = (p, q) => Math.max(Math.abs(p.at[0] - q.at[0]), Math.abs(p.at[1] - q.at[1])) === 1;
    for (const r of ready) if (r.ok && (!r.nc || (r.nc.nf && r.inC(r.a.at[0], r.a.at[1])))) settled.add(r.a);
    const direct = new Set(settled);
    for (const r of ready) if (r.ok && !settled.has(r.a) && r.nc?.nf && !r.nc.onIt && [...direct].some(q => adj(q, r.a) && r.inC(q.at[0], q.at[1]))) settled.add(r.a);
    for (const r of ready) if (r.ok && !settled.has(r.a) && r.nc?.np && settled.has(r.nc.np) && adj(r.nc.np, r.a)) settled.add(r.a);
    const rank = (a) => (settled.has(a) ? 0 : a.near && !m.features.some(f => f.id === a.near) ? 2 : 1);
    const placing = people.map((a, i) => ({ a, i })).sort((p, q) => rank(p.a) - rank(q.a) || p.i - q.i).map(p => p.a);
    const placed = [];

    for (const a of placing) {
        const { ai, l } = placeOf(a);
        const okCell = okCellFor(a, ai, l);
        const [x0, y0] = a.at;
        let at = okCell(x0, y0, true) ? [x0, y0] : null;
        if (a.near && !(at && settled.has(a))) {
            const nc = nearCells(a, l, placed);
            if (nc) {
                const faced = a.look_at ? placed.find(q => sameName(q.name, a.look_at)) : undefined;
                const besideFaced = (p) => (faced && Math.max(Math.abs(p[0] - faced.at[0]), Math.abs(p[1] - faced.at[1])) === 1 ? 0 : 1);
                const good = nc.cands.filter(([x, y]) => okCell(x, y, false)).sort((p1, p2) =>
                    ((p1[0] - x0) ** 2 + (p1[1] - y0) ** 2) - ((p2[0] - x0) ** 2 + (p2[1] - y0) ** 2)
                    || besideFaced(p1) - besideFaced(p2) || p1[1] - p2[1] || p1[0] - p2[0]);
                if (good.length) at = good[0];
            }
        }
        if (at && !a.near && a.pose === 'sit' && !SEATS.has(featAt(l, y0 * W + x0)?.type)) {
            const seat = ringSearch(x0, y0, 1, (x, y) => inGrid(x, y) && SEATS.has(featAt(l, y * W + x)?.type) && okCell(x, y, true)
                && !wallBetween(l, edgeKey(x0, y0, x, y)));
            if (seat && (Math.abs(seat[0] - x0) + Math.abs(seat[1] - y0) === 1)) at = seat;
        }
        if (!at) {
            const bfs = (crossWalls, strictArea) => {
                const start = [clamp(x0 >= 0 ? x0 : Math.floor(W / 2), 0, W - 1), clamp(y0 >= 0 ? y0 : Math.floor(H / 2), 0, H - 1)];
                const q = [start];
                const vis = new Set([start[1] * W + start[0]]);
                while (q.length) {
                    const [x, y] = q.shift();
                    if (okCell(x, y, strictArea)) return [x, y];
                    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
                        const nx = x + dx, ny = y + dy;
                        if (!inGrid(nx, ny) || vis.has(ny * W + nx)) continue;
                        if (!crossWalls && own(l, x, y) >= 0 && wallBetween(l, edgeKey(x, y, nx, ny))) continue;
                        vis.add(ny * W + nx);
                        q.push([nx, ny]);
                    }
                }
                return null;
            };
            at = bfs(false, true) || bfs(true, true) || bfs(true, false);
            if (!at) { errors.push(`${a.name}: 没有可落脚的空闲格子`); continue; }
        }
        a.at = at;
        taken.get(l).add(at[1] * W + at[0]);
        a.area = areas[owner[l][at[1] * W + at[0]]].id;
        placed.push(a);
    }
    m.actors = people.filter(a => placed.includes(a));

    for (const a of placed) {
        if (!a.look_at) continue;
        const who = placed.find(q => q !== a && sameName(q.name, a.look_at));
        const ft = m.features.find(f => f.id === a.look_at);
        const op = openingEdges.find(o => o.id === a.look_at);
        let tx = null, ty = 0;
        if (who) { tx = who.at[0] + 0.5; ty = who.at[1] + 0.5; }
        else if (ft) { tx = ft.at[0] + ft.size[0] / 2; ty = ft.at[1] + ft.size[1] / 2; }
        else if (op) {
            const e0 = op.edges[0], e1 = op.edges[op.edges.length - 1];
            tx = (e0[0] + e1[2]) / 2; ty = (e0[1] + e1[3]) / 2;
        }
        if (tx === null) continue;
        const dx = tx - (a.at[0] + 0.5), dy = ty - (a.at[1] + 0.5);
        if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) continue;
        a.facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : (dy > 0 ? 's' : 'n');
    }
    if (roster.length && !ctx.fillMissingRoster) {
        for (const r of roster) {
            if (!m.actors.some(a => a.name === r.name)) {
                errors.push(`${r.name} 在名单中但未画进 actors，请按正文站位补入`);
            }
        }
    }

    // 光源规整；若模型漏写光源，自动从窗户与炉火/灯具补入自然光效
    const lid = new Set();
    m.lights = (m.lights || []).map((li, i) => {
        const x = { ...li, at: [clamp(li.at[0], 0, W - 1), clamp(li.at[1], 0, H - 1)] };
        let id = x.id || `light${i + 1}`;
        if (lid.has(id)) { let k = 2; while (lid.has(`${id}_${k}`)) k++; id = `${id}_${k}`; }
        lid.add(id);
        x.id = id;
        if (x.held_by) {
            const who = m.actors.find(a => sameName(a.name, x.held_by));
            if (who) { x.at = [...who.at]; x.area = who.area; x.held_by = who.name; }
            else x.held_by = '';
        }
        if (!x.held_by) {
            const ai = findArea(x.area);
            const l = ai >= 0 ? areas[ai].layer : L[0];
            const o = own(l, x.at[0], x.at[1]);
            if (o >= 0) x.area = areas[o].id;
        }
        return x;
    });

    if (!m.lights.length) {
        for (const op of openingEdges) {
            if (op.type !== 'window' || op.hidden || !op.edges.length) continue;
            const e = op.edges[Math.floor(op.edges.length / 2)];
            const [x1, y1, x2, y2] = e[1] === e[3] ? [e[0], e[1] - 1, e[0], e[1]] : [e[0] - 1, e[1], e[0], e[1]];
            const c1 = own(op.layer, x1, y1), c2 = own(op.layer, x2, y2);
            const pickCell = c1 >= 0 && areas[c1].cover !== 'outdoor' ? [x1, y1, c1] : c2 >= 0 ? [x2, y2, c2] : null;
            if (pickCell) {
                m.lights.push({ id: `auto_win_${op.id}`, type: 'window_light', at: [pickCell[0], pickCell[1]], lit: true, area: areas[pickCell[2]].id, held_by: '' });
            }
        }
        const fireMap = {
            hearth: 'hearth', campfire: 'campfire', barrel_fire: 'campfire', brazier: 'brazier',
            wall_torch: 'torch', candelabrum: 'candle', streetlamp: 'lamp', gas_lamp: 'lamp',
            lantern: 'lamp', holo_table: 'lamp', reactor: 'lamp', magic_circle: 'lamp', crystal: 'candle',
        };
        for (const f of m.features) {
            const lt = fireMap[f.type];
            if (!lt || f.hidden) continue;
            m.lights.push({ id: `auto_lt_${f.id}`, type: lt, at: [...f.at], lit: true, area: f.area, held_by: '' });
        }
    }

    // 注记规整
    m.notes = (m.notes || []).map(n => {
        const x = { ...n, at: [clamp(n.at[0], 0, W - 1), clamp(n.at[1], 0, H - 1)] };
        const ai = findArea(x.area);
        const l = ai >= 0 ? areas[ai].layer : L[0];
        const o = own(l, x.at[0], x.at[1]);
        if (o >= 0) x.area = areas[o].id;
        return x;
    });

    // 连通性检查
    const passable = (l, c) => {
        const o = owner[l][c];
        if (o < 0) return false;
        const x = c % W, y = Math.floor(c / W);
        if (areas[o].floor === 'water_deep' && overlayAt(l, x, y)?.type !== 'plank_bridge') return false;
        const f = featAt(l, c);
        return !f || SEATS.has(f.type) || BEDS.has(f.type);
    };
    const flood = (l, start, okFn, structural) => {
        const vis = new Set([start]);
        const q = [start];
        while (q.length) {
            const c = q.shift();
            const x = c % W, y = Math.floor(c / W);
            for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
                const nx = x + dx, ny = y + dy;
                if (!inGrid(nx, ny)) continue;
                const n = ny * W + nx;
                if (vis.has(n) || !okFn(n)) continue;
                if (wallBetween(l, edgeKey(x, y, nx, ny))) continue;
                if (!structural && !passable(l, n)) continue;
                vis.add(n);
                q.push(n);
            }
        }
        return vis;
    };
    let fatalConnectivity = false;
    for (const l of L) {
        const heroA = m.actors.find(a => a.name === hero && areas[findArea(a.area)]?.layer === l)
            || m.actors.find(a => areas[findArea(a.area)]?.layer === l);
        let start = heroA ? heroA.at[1] * W + heroA.at[0] : -1;
        if (start < 0) {
            const big = areas.map((_, i) => i).filter(i => areas[i].layer === l).sort((p, q) => cellsOf[q].length - cellsOf[p].length)[0];
            start = big !== undefined ? (cellsOf[big].find(c => passable(l, c)) ?? -1) : -1;
        }
        if (start < 0) continue;
        const reach = flood(l, start, c => passable(l, c), false);
        areas.forEach((a, i) => {
            if (a.layer !== l || a.floor === 'water_deep' || a.floor === 'water_shallow' || a.hidden) return;
            const walk = cellsOf[i].filter(c => passable(l, c));
            if (!walk.length) return;
            if (!walk.some(c => reach.has(c))) {
                const structural = flood(l, start, c => owner[l][c] >= 0, true);
                const isBlockedByWall = !cellsOf[i].some(c => structural.has(c));
                if (isBlockedByWall) fatalConnectivity = true;
                const why = !isBlockedByWall ? '家具堵住了通路' : '缺少门、拱门或 open_to 相通';
                errors.push(`区域 ${a.id} (${a.name}) 无法从主角处走通：${why}`);
            }
        });
    }

    // 合并连续墙段供渲染器绘制
    const derivedWalls = {};
    for (const l of L) {
        const hs = new Map(), vs = new Map();
        for (const k of walls[l]) {
            if (openEdge[l].has(k)) continue;
            const [t, xs, ys] = k.split(',');
            const x = +xs, y = +ys;
            if (t === 'h') {
                if (!hs.has(y)) hs.set(y, []);
                hs.get(y).push(x);
            } else {
                if (!vs.has(x)) vs.set(x, []);
                vs.get(x).push(y);
            }
        }
        const segs = [];
        for (const [y, xs] of [...hs.entries()].sort((p, q) => p[0] - q[0])) {
            xs.sort((p, q) => p - q);
            let s = xs[0], e = xs[0];
            for (const x of xs.slice(1)) {
                if (x === e + 1) e = x;
                else { segs.push([s, y, e + 1, y]); s = e = x; }
            }
            segs.push([s, y, e + 1, y]);
        }
        for (const [x, ys] of [...vs.entries()].sort((p, q) => p[0] - q[0])) {
            ys.sort((p, q) => p - q);
            let s = ys[0], e = ys[0];
            for (const y of ys.slice(1)) {
                if (y === e + 1) e = y;
                else { segs.push([x, s, x, e + 1]); s = e = y; }
            }
            segs.push([x, s, x, e + 1]);
        }
        derivedWalls[l] = segs;
    }
    const blocked = {};
    for (const l of L) blocked[l] = blockedBy[l].map(i => (i >= 0 ? 1 : 0));

    return {
        ok: errors.length === 0,
        fatal: areas.length === 0 || fatalConnectivity,
        map: m,
        errors,
        fixes,
        warnings,
        derived: { w: W, h: H, layers: L, owner, walls: derivedWalls, openings: openingEdges, blocked },
    };
}

export function sketch(checked, layer) {
    const { map, derived } = checked;
    const l = layer ?? derived.layers[0];
    const { w: W, h: H } = derived;
    const g = Array.from({ length: H }, () => Array.from({ length: W }, () => ' '));
    const ownArr = derived.owner[l];
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const o = ownArr[y * W + x];
            if (o < 0) continue;
            const fl = map.areas[o].floor;
            g[y][x] = fl === 'water_deep' ? '~' : fl === 'water_shallow' ? ',' : '.';
        }
    }
    const legend = [];
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
    let k = 0;
    for (const f of map.features) {
        const ai = map.areas.findIndex(a => a.id === f.area);
        if (ai < 0 || map.areas[ai].layer !== l) continue;
        const ch = letters[k++ % letters.length];
        legend.push(`${ch}=${f.id}(${f.type})`);
        for (let y = f.at[1]; y < f.at[1] + f.size[1]; y++) {
            for (let x = f.at[0]; x < f.at[0] + f.size[0]; x++) {
                if (y < H && x < W) g[y][x] = ch;
            }
        }
    }
    let d = 1;
    for (const a of map.actors) {
        const ai = map.areas.findIndex(x => x.id === a.area);
        if (ai < 0 || map.areas[ai].layer !== l) continue;
        const ch = String(d++ % 10);
        legend.push(`${ch}=${a.name}`);
        if (a.at[1] < H && a.at[0] < W) g[a.at[1]][a.at[0]] = ch;
    }
    const head = '   ' + Array.from({ length: W }, (_, x) => String(x % 10)).join('');
    const rows = g.map((r, y) => String(y).padStart(2, ' ') + ' ' + r.join(''));
    return [head, ...rows, '图例：. 地面  , 浅水  ~ 深水  空白 图外；' + legend.join('；')].join('\n');
}

// 统一入口：支持已校验 { map, derived }、原始 SceneMap 或旧版 { columns, rows, areas, props }，一键返回校验完毕的 Checked 对象
export function ensureCheckedSceneMap(raw, ctx = {}) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.map && raw.derived && raw.derived.owner && Array.isArray(raw.map.areas)) {
        if (!ctx.roster?.length) return raw;
        return checkMap(raw.map, ctx);
    }
    const sceneCandidate = raw.map && raw.map.place ? raw.map : raw;
    if (sceneCandidate.place && sceneCandidate.place.grid && Array.isArray(sceneCandidate.areas)) {
        const { map } = coerceMap(sceneCandidate);
        return map ? checkMap(map, ctx) : null;
    }
    if ('columns' in sceneCandidate && 'rows' in sceneCandidate) {
        const converted = legacyToSceneMap(sceneCandidate, { name: ctx.placeName });
        return converted ? checkMap(converted, ctx) : null;
    }
    return null;
}
