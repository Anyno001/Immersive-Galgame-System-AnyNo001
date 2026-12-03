import { createRandom, createNoise2D } from './seed-random.js';
import { classifyMapPlace, MAP_WATER_CATEGORIES, resolvePlaceWaterRole } from './place-semantics.js';
import { dist, nearestOnPolyline, smoothPath, pointInPolygon, polylineAngle, blobPolygon } from './geometry.js';
import { getMapTheme } from './themes.js';
import {
    MAP_GEN_CELL, F_WATER, F_ROAD, F_CLEAR, F_RAIL, F_BANK, F_OUT,
    Z_WATER, Z_SAND, Z_PARK, Z_GROVE, Z_FOREST, Z_DENSE, Z_SUBURB, Z_VILLAGE, Z_RURAL,
    createGrid, cellIndex, cellCenter, flagAt, zoneAt, urbanAt, stamp, stampPath, fineStampPath,
} from './city-grid.js';
import { createTensorField, createPointHash, traceLevel, joinDeadEnds, seedCandidates } from './city-roads.js';
import { planLots } from './city-lots.js';
import { planParks } from './city-green.js';

export { MAP_GEN_CELL };
const ARTERIAL_WIDTH = 12;
const LINK_WIDTH = 7.5;
const STREET_STEP = 6;
const EDGE_MARGIN = 54;
const LAND_WATER_CLEARANCE = 26;
const MIN_ANCHOR_SPACING = 72;

const LANDMARK_CLEARANCE = Object.freeze({
    school: 42, park: 24, shrine: 30, station: 36, tower: 34, castle: 46, hospital: 34,
    public: 34, commercial: 32, residential: 28, generic: 28, sea: 20, river: 20, lake: 0,
});
// 地点对周边建筑密度的加成（只影响建筑，不影响水系与路网，保证新增地点不牵动远处街道）。
const ANCHOR_URBAN = Object.freeze({
    commercial: 0.34, station: 0.36, public: 0.26, hospital: 0.26, tower: 0.28, castle: 0.24, residential: 0.18, school: 0.14, generic: 0.14,
});

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const round4 = value => Math.round(Number(value) * 10000) / 10000;

// 城市尺度几何：先定稳定水系与基础地形，再将地点按语义安全吸附到合法地块，最后沿张量场生长路网与纯平建筑基底。
// 输出为纯数据（含 resolvedPoints 供面板落针），不含函数与 DOM。
export function generateCityScene(input) {
    const steps = generateCitySteps(input);
    let step = steps.next();
    while (!step.done) step = steps.next();
    return step.value;
}

function* generateCitySteps(input) {
    const W = input.width;
    const H = input.height;
    const root = createRandom(input.seed);
    const noise = createNoise2D(root.fork('noise').seed);
    const theme = input.theme || 'modern';
    const pal = getMapTheme(theme, input.palette);
    const anchors = (input.points || []).map((point, index) => {
        const category = point.category || classifyMapPlace(point.name, point.description);
        const role = resolvePlaceWaterRole(point.name, category);
        const origX = clamp(Number(point.x) || 0, 0, 1) * W;
        const origY = clamp(Number(point.y) || 0, 0, 1) * H;
        return {
            id: String(point.id ?? index),
            name: String(point.name ?? ''),
            origX, origY,
            x: origX, y: origY,
            auto: Boolean(point.auto),
            manual: Boolean(point.manual),
            snapped: false,
            category,
            role,
        };
    });
    const grid = createGrid(W, H);
    const scene = {
        width: W, height: H, theme, cell: MAP_GEN_CELL,
        sea: null, rivers: [], lakes: [], ponds: [], mainRoads: [], streets: [], lanes: [], paths: [], rails: [], bridges: [],
        ground: null, fields: [], parking: [], courts: [], buildings: [], trees: [], landmarks: [], cars: [], boats: [], lights: [],
        resolvedPoints: [],
    };

    planWater(scene, anchors, root.fork('water'), noise, W, H);
    yield 'water';
    rasterizeWater(scene, grid);
    yield 'water-grid';

    initBaseFields(grid, root.fork('zones'), noise, pal);
    snapAnchorsToTerrain(scene, anchors, grid, W, H);
    finalizeZones(scene, anchors, grid, root.fork('zones-anchors'), noise);
    planRails(scene, anchors, grid, root.fork('rail'), W, H);
    yield 'zones';

    const field = createTensorField(W, H, root.fork('field'), noise, scene);
    const roads = planRoadNetwork(scene, grid, field, root.fork('roads'), W, H);
    yield 'roads';

    refineAnchorsWithRoads(scene, anchors, grid, W, H);
    for (const a of anchors) a.wet = Boolean(flagAt(grid, a.x, a.y) & F_WATER);

    planLandmarks(scene, anchors, grid, field, root.fork('landmarks'));
    const entrances = cutStreets(scene, grid, roads.streets, scene.mainRoads);
    planLinks(scene, anchors, grid, field, root.fork('links'));
    trimParallel(scene, grid);
    finishRoads(scene, grid);
    yield 'links';

    planParks(scene, grid, entrances, root.fork('parks'), noise, field);
    yield 'parks';
    planLots(scene, grid, root.fork('lots'), pal);
    yield 'lots';
    planLights(scene, root.fork('lights'));
    scene.ground = { cols: grid.cols, rows: grid.rows, zone: Array.from(grid.zone), urban: Array.from(grid.urban, v => Math.round(v * 100) / 100) };
    scene.resolvedPoints = anchors.map(a => ({
        id: a.id,
        x: round4(clamp(a.x / W, 0, 1)),
        y: round4(clamp(a.y / H, 0, 1)),
        wx: Math.round(a.x * 10) / 10,
        wy: Math.round(a.y * 10) / 10,
        snapped: a.snapped,
        category: a.category,
        role: a.role,
    }));
    return scene;
}

// ---------- 水系（只由种子与水域地点宏观方位决定，不再被陆地坐标拉偏或强压成豁口） ----------

function planWater(scene, anchors, rng, noise, W, H) {
    const seaAnchors = anchors.filter(a => a.category === 'sea');
    const riverAnchors = anchors.filter(a => a.category === 'river' || a.role === 'bridge');
    if (seaAnchors.length) scene.sea = planSea(seaAnchors, rng.fork('sea'), noise, W, H);
    const wantRiver = riverAnchors.length > 0 || (scene.sea ? rng.chance(0.35) : rng.chance(0.75));
    if (wantRiver) {
        const river = planRiver(riverAnchors, rng.fork('river'), noise, W, H, scene.sea?.side);
        if (river) scene.rivers.push(river);
    }
    for (const lake of anchors.filter(a => a.category === 'lake')) {
        scene.lakes.push(planLake(lake, anchors, rng.fork(`lake:${lake.id}`), noise));
    }
}

const SIDES = Object.freeze(['top', 'bottom', 'left', 'right']);
const BEACH_WORDS = /沙滩|海滩|海边|海岸|海滨|浜/;
const depthFromSide = (side, x, y, W, H) => side === 'top' ? y : side === 'bottom' ? H - y : side === 'left' ? x : W - x;

function planSea(seaAnchors, rng, noise, W, H) {
    const side = SIDES.map(s => ({ s, d: seaAnchors.reduce((sum, a) => sum + depthFromSide(s, a.x, a.y, W, H), 0) / seaAnchors.length }))
        .sort((a, b) => a.d - b.d)[0].s;
    const span = side === 'top' || side === 'bottom' ? H : W;
    const along = side === 'top' || side === 'bottom' ? W : H;
    const shoreline = a => depthFromSide(side, a.x, a.y, W, H) + (a.role === 'shore' ? -18 : 14);
    const seaDepth = seaAnchors.reduce((sum, a) => sum + shoreline(a), 0) / seaAnchors.length;
    const shore = clamp(seaDepth, span * 0.14, span * 0.34);
    const amp = rng.range(14, 28);
    const offset = rng.range(0, 100);
    const coast = [];
    for (let t = -40; t <= along + 40; t += 16) {
        const depth = shore + noise.fbm(t * 0.004 + offset, 3.7) * amp;
        coast.push(side === 'top' ? [t, depth] : side === 'bottom' ? [t, H - depth] : side === 'left' ? [depth, t] : [W - depth, t]);
    }
    const far = { top: [[along + 40, -40], [-40, -40]], bottom: [[along + 40, H + 40], [-40, H + 40]],
        left: [[-40, along + 40], [-40, -40]], right: [[W + 40, along + 40], [W + 40, -40]] }[side];
    const beach = seaAnchors.some(a => BEACH_WORDS.test(a.name));
    return { side, coast, polygon: [...coast, ...far], beach };
}

function planRiver(riverAnchors, rng, noise, W, H, seaSide) {
    const scale = Math.min(W, H) / 900;
    let best = null;
    for (let c = 0; c < 18; c++) {
        const horizontal = seaSide ? seaSide === 'left' || seaSide === 'right' : rng.chance(W >= H ? 0.68 : 0.32);
        let start = horizontal ? [-60, rng.range(0.18, 0.82) * H] : [rng.range(0.18, 0.82) * W, -60];
        let end = horizontal ? [W + 60, rng.range(0.18, 0.82) * H] : [rng.range(0.18, 0.82) * W, H + 60];
        if (seaSide === 'top' || seaSide === 'left') [start, end] = [end, start];
        const control = [start];
        const through = riverAnchors.length && rng.chance(0.7) ? rng.pick(riverAnchors) : null;
        for (let k = 1; k <= 3; k++) {
            const t = k / 4;
            const bx = start[0] + (end[0] - start[0]) * t;
            const by = start[1] + (end[1] - start[1]) * t;
            const swing = rng.range(-0.18, 0.18) * (horizontal ? H : W);
            control.push(horizontal ? [bx, clamp(by + swing, 0.12 * H, 0.88 * H)] : [clamp(bx + swing, 0.12 * W, 0.88 * W), by]);
        }
        if (through) {
            const k = 1 + Math.round(clamp(horizontal ? through.x / W : through.y / H, 0, 1) * 2);
            control[k] = [clamp(through.x, 0.12 * W, 0.88 * W), clamp(through.y, 0.12 * H, 0.88 * H)];
        }
        control.push(end);
        const path = smoothPath(control, 12);
        const baseHalf = rng.range(28, 42) * scale;
        const phase = rng.range(0, 100);
        const halfs = path.map((_, i) => baseHalf * (1 + 0.2 * noise(i * 0.04 + phase, 9.1)));
        let score = rng.next() * 4;
        for (const a of riverAnchors) {
            const near = nearestOnPolyline(a.x, a.y, path);
            const targetDist = a.role === 'shore' ? halfs[near.index] + 18 : 0;
            score += Math.abs(near.distance - targetDist) * 2.5;
        }
        if (!best || score < best.score) best = { score, path, halfs };
    }
    if (!best) return null;
    return { points: best.path, halfs: best.halfs.map(h => Math.round(h * 10) / 10) };
}

function planLake(anchor, anchors, rng, noise) {
    let radius = rng.range(48, 76);
    for (const other of anchors) {
        if (other !== anchor && other.role === 'water') radius = Math.min(radius, dist(other.x, other.y, anchor.x, anchor.y) - 44);
    }
    radius = clamp(radius, 28, 76);
    return { x: anchor.x, y: anchor.y, r: Math.round(radius), polygon: blobPolygon(anchor.x, anchor.y, radius, 0.82, rng.range(0, 100), noise) };
}

// 返回 'river' | 'still'（海、湖）| ''：主干道只架桥跨河，不横穿湖面和海面。
function waterKind(scene, x, y) {
    if (scene.sea && pointInPolygon(x, y, scene.sea.polygon)) return 'still';
    for (const lake of scene.lakes) if (pointInPolygon(x, y, lake.polygon)) return 'still';
    for (const river of scene.rivers) {
        const near = nearestOnPolyline(x, y, river.points);
        if (near.distance < river.halfs[near.index]) return 'river';
    }
    return '';
}

function rasterizeWater(scene, grid) {
    for (let i = 0; i < grid.flags.length; i++) {
        const [x, y] = cellCenter(grid, i);
        const kind = waterKind(scene, x, y);
        if (kind) grid.flags[i] |= F_WATER;
        if (kind === 'still') grid.still[i] = 1;
    }
    markBanks(grid);
}

// 水岸一圈留作河堤 / 护岸：房子不贴水，岸线读起来干净。
function markBanks(grid) {
    for (let r = 0; r < grid.rows; r++) {
        for (let c = 0; c < grid.cols; c++) {
            const i = r * grid.cols + c;
            if (grid.flags[i] & F_WATER) continue;
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const rr = r + dr;
                    const cc = c + dc;
                    if (rr >= 0 && cc >= 0 && rr < grid.rows && cc < grid.cols && (grid.flags[rr * grid.cols + cc] & F_WATER)) grid.flags[i] |= F_BANK;
                }
            }
        }
    }
}

// ---------- 地形感知安全定位（彻底杜绝陆地地点落水或重叠） ----------

function isDryClear(grid, x, y, clearance) {
    if (x < EDGE_MARGIN || y < EDGE_MARGIN || x > grid.W - EDGE_MARGIN || y > grid.H - EDGE_MARGIN) return false;
    if (flagAt(grid, x, y) & (F_WATER | F_BANK | F_OUT)) return false;
    if (clearance <= 0) return true;
    for (const r of [clearance * 0.5, clearance]) {
        for (let k = 0; k < 12; k++) {
            const a = (k / 12) * Math.PI * 2;
            if (flagAt(grid, x + Math.cos(a) * r, y + Math.sin(a) * r) & (F_WATER | F_OUT)) return false;
        }
    }
    return true;
}

function isShoreSpot(grid, x, y) {
    if (x < EDGE_MARGIN * 0.7 || y < EDGE_MARGIN * 0.7 || x > grid.W - EDGE_MARGIN * 0.7 || y > grid.H - EDGE_MARGIN * 0.7) return false;
    if (flagAt(grid, x, y) & (F_WATER | F_OUT)) return false;
    let touchesNearWater = false;
    for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        if (flagAt(grid, x + Math.cos(a) * 10, y + Math.sin(a) * 10) & F_WATER) return false;
        if (flagAt(grid, x + Math.cos(a) * 26, y + Math.sin(a) * 26) & F_WATER) touchesNearWater = true;
    }
    return touchesNearWater;
}

function semanticTerrainBonus(grid, x, y, category) {
    const idx = cellIndex(grid, x, y);
    if (idx < 0) return 0;
    const u = grid.urban[idx];
    const g = grid.green[idx];
    if (category === 'park' || category === 'shrine') return g * 42 - u * 16;
    if (category === 'commercial' || category === 'station' || category === 'tower' || category === 'public' || category === 'hospital') return u * 48;
    if (category === 'residential') return (1 - Math.abs(u - 0.56)) * 34;
    return u * 16;
}

function minDistToPlaced(placed, x, y) {
    if (!placed.length) return Infinity;
    let best = Infinity;
    for (const p of placed) {
        const d = dist(x, y, p.x, p.y);
        if (d < best) best = d;
    }
    return best;
}

function findSafePoint(grid, tx, ty, placed, options) {
    const { role, category, auto, W, H } = options;
    const clampedX = clamp(tx, EDGE_MARGIN, W - EDGE_MARGIN);
    const clampedY = clamp(ty, EDGE_MARGIN, H - EDGE_MARGIN);

    const hasWater = grid.flags.some(f => Boolean(f & F_WATER));
    if (role === 'water') {
        if (minDistToPlaced(placed, clampedX, clampedY) >= MIN_ANCHOR_SPACING * 0.75) return { x: clampedX, y: clampedY, snapped: false };
    }

    // 显式指定坐标且当前位置本来就安全不重叠：直接保留原位置，不无故挪动。
    if (!auto && role === 'land' && isDryClear(grid, clampedX, clampedY, LAND_WATER_CLEARANCE) && minDistToPlaced(placed, clampedX, clampedY) >= MIN_ANCHOR_SPACING * 0.78) {
        return { x: clampedX, y: clampedY, snapped: dist(clampedX, clampedY, tx, ty) > 2 };
    }
    if (!auto && role === 'shore' && (!hasWater || isShoreSpot(grid, clampedX, clampedY)) && minDistToPlaced(placed, clampedX, clampedY) >= MIN_ANCHOR_SPACING * 0.78) {
        return { x: clampedX, y: clampedY, snapped: dist(clampedX, clampedY, tx, ty) > 2 };
    }

    // 1. 亲水地点优先搜最近岸线干地。
    if ((role === 'shore' || role === 'bridge') && hasWater) {
        let best = null;
        for (let r = 8; r <= Math.hypot(W, H) * 0.6; r += 12) {
            const steps = Math.max(16, Math.min(48, Math.round(r * 0.45)));
            for (let k = 0; k < steps; k++) {
                const a = (k / steps) * Math.PI * 2;
                const cx = clampedX + Math.cos(a) * r;
                const cy = clampedY + Math.sin(a) * r;
                if (!isShoreSpot(grid, cx, cy)) continue;
                const sep = minDistToPlaced(placed, cx, cy);
                if (sep < MIN_ANCHOR_SPACING * 0.72) continue;
                const score = -r - (sep < MIN_ANCHOR_SPACING ? (MIN_ANCHOR_SPACING - sep) * 2 : 0);
                if (!best || score > best.score) best = { x: cx, y: cy, score };
            }
            if (best && r > 90) break;
        }
        if (best) return { x: best.x, y: best.y, snapped: true };
    }

    // 2. 自动排位地点：在全图安全干地网格中结合语义区位与间距选点，天然落入合适街区。
    if (auto && role !== 'water') {
        let best = null;
        for (const clearance of [LAND_WATER_CLEARANCE, 12, 0]) {
            for (let y = EDGE_MARGIN + 18; y <= H - EDGE_MARGIN - 18; y += 28) {
                for (let x = EDGE_MARGIN + 18; x <= W - EDGE_MARGIN - 18; x += 28) {
                    if (!isDryClear(grid, x, y, clearance)) continue;
                    const sep = minDistToPlaced(placed, x, y);
                    if (sep < MIN_ANCHOR_SPACING * 0.8) continue;
                    const dOrig = dist(x, y, clampedX, clampedY);
                    const score = semanticTerrainBonus(grid, x, y, category) + Math.min(sep, 200) * 0.32 - dOrig * 0.14;
                    if (!best || score > best.score) best = { x, y, score };
                }
            }
            if (best) return { x: best.x, y: best.y, snapped: true };
        }
    }

    // 3. 显式坐标落水/压岸/重叠：同心螺旋搜最近合法干地（分档放宽，确保 100% 不落水）。
    for (const [clearance, minSep] of [[LAND_WATER_CLEARANCE, MIN_ANCHOR_SPACING * 0.75], [14, MIN_ANCHOR_SPACING * 0.55], [0, 28], [0, 0]]) {
        let best = null;
        for (let r = 8; r <= Math.hypot(W, H) * 0.75; r += r < 140 ? 10 : 18) {
            const steps = Math.max(16, Math.min(48, Math.round(r * 0.45)));
            for (let k = 0; k < steps; k++) {
                const a = (k / steps) * Math.PI * 2;
                const cx = clampedX + Math.cos(a) * r;
                const cy = clampedY + Math.sin(a) * r;
                if (role !== 'water' && !isDryClear(grid, cx, cy, clearance)) continue;
                if (role === 'water' && (cx < 24 || cy < 24 || cx > W - 24 || cy > H - 24)) continue;
                const sep = minDistToPlaced(placed, cx, cy);
                if (sep < minSep) continue;
                const bonus = role === 'land' ? semanticTerrainBonus(grid, cx, cy, category) * 0.25 : 0;
                const score = -r + bonus;
                if (!best || score > best.score) best = { x: cx, y: cy, score };
            }
            if (best) return { x: best.x, y: best.y, snapped: true };
        }
    }
    return { x: clampedX, y: clampedY, snapped: false };
}

function snapAnchorsToTerrain(scene, anchors, grid, W, H) {
    // 手动拖动定位点优先，其次表格显式坐标点，最后自动排位点。
    const ordered = [...anchors].sort((a, b) => (a.manual ? 0 : a.auto ? 2 : 1) - (b.manual ? 0 : b.auto ? 2 : 1));
    const placed = [];
    for (const a of ordered) {
        const res = findSafePoint(grid, a.origX, a.origY, placed, { role: a.role, category: a.category, auto: a.auto, W, H });
        a.x = res.x;
        a.y = res.y;
        a.snapped = res.snapped || dist(a.x, a.y, a.origX, a.origY) > 2;
        placed.push(a);
    }
    void scene;
}

function refineAnchorsWithRoads(scene, anchors, grid, W, H) {
    const others = target => anchors.filter(item => item !== target);
    for (const a of anchors) {
        if (a.role === 'bridge' && scene.bridges.length) {
            let best = null;
            for (const bridge of scene.bridges) {
                if (bridge.kind !== 'road' || bridge.points.length < 2) continue;
                const mid = bridge.points[Math.floor(bridge.points.length / 2)];
                const d = dist(a.origX, a.origY, mid[0], mid[1]);
                if (minDistToPlaced(others(a), mid[0], mid[1]) < 46) continue;
                if (!best || d < best.d) best = { x: mid[0], y: mid[1], d };
            }
            if (best) {
                a.x = best.x;
                a.y = best.y;
                a.snapped = true;
                continue;
            }
        }
        // 非车站陆地地点恰好压在铁轨上时，就近微挪开铁轨。
        if (a.role === 'land' && a.category !== 'station' && (flagAt(grid, a.x, a.y) & F_RAIL)) {
            for (let r = 14; r <= 44; r += 10) {
                let moved = false;
                for (let k = 0; k < 16; k++) {
                    const ang = (k / 16) * Math.PI * 2;
                    const cx = a.x + Math.cos(ang) * r;
                    const cy = a.y + Math.sin(ang) * r;
                    if (!isDryClear(grid, cx, cy, 18)) continue;
                    if (flagAt(grid, cx, cy) & F_RAIL) continue;
                    if (minDistToPlaced(others(a), cx, cy) < 56) continue;
                    a.x = cx; a.y = cy; a.snapped = true; moved = true; break;
                }
                if (moved) break;
            }
        }
    }
    void W; void H;
}

// ---------- 用地分区 ----------

// 基础城区强度与绿意场只由种子决定（不依赖锚点，保证吸附定位和主路网都稳定）。
function initBaseFields(grid, rng, noise, pal) {
    const W = grid.W;
    const H = grid.H;
    const reach = 0.5 * Math.hypot(W, H) * (pal.urban || 0.86);
    const cores = [{ x: W * rng.range(0.36, 0.64), y: H * rng.range(0.36, 0.64), r: reach * rng.range(0.85, 1.1) }];
    if (rng.chance(0.65)) cores.push({ x: W * rng.range(0.14, 0.86), y: H * rng.range(0.16, 0.84), r: reach * rng.range(0.35, 0.6) });
    const uo = rng.range(0, 100);
    const go = rng.range(0, 100);
    for (let i = 0; i < grid.flags.length; i++) {
        const [x, y] = cellCenter(grid, i);
        let u = 0;
        for (const core of cores) u = Math.max(u, 1.08 - dist(x, y, core.x, core.y) / core.r);
        grid.urban[i] = clamp(u + 0.24 * noise.fbm(x * 0.0028 + uo, y * 0.0028 - uo, 3), 0, 1);
        grid.green[i] = noise.fbm(x * 0.0021 - go, y * 0.0021 + go, 3);
    }
}

function finalizeZones(scene, anchors, grid, rng, noise) {
    const discs = [];
    for (const a of anchors) {
        if (a.role === 'water') continue;
        const local = rng.fork(`disc:${a.id}`);
        if (a.category === 'park') discs.push({ x: a.x, y: a.y, r: local.range(80, 125), zone: Z_PARK, phase: local.range(0, 50) });
        if (a.category === 'shrine') discs.push({ x: a.x, y: a.y, r: local.range(58, 84), zone: Z_GROVE, phase: local.range(0, 50) });
        if (a.category === 'castle') discs.push({ x: a.x, y: a.y, r: local.range(86, 104), zone: Z_PARK, phase: local.range(0, 50) });
    }
    const beachBand = scene.sea ? (scene.sea.beach ? 28 : 10) : 0;
    for (let i = 0; i < grid.flags.length; i++) {
        const [x, y] = cellCenter(grid, i);
        const u = grid.urban[i];
        const g = grid.green[i];
        if (grid.flags[i] & F_WATER) { grid.zone[i] = Z_WATER; continue; }
        if (beachBand && nearestOnPolyline(x, y, scene.sea.coast).distance < beachBand) { grid.zone[i] = Z_SAND; continue; }
        const disc = discs.find(d => dist(x, y, d.x, d.y) < d.r * (1 + 0.22 * noise(Math.atan2(y - d.y, x - d.x) * 1.2 + d.phase, 3.1)));
        if (disc) { grid.zone[i] = disc.zone; continue; }
        const nearAnchor = anchors.some(a => a.role !== 'water' && dist(x, y, a.x, a.y) < 64);
        if (isWild(u, g) && !nearAnchor) { grid.zone[i] = Z_FOREST; continue; }
        if (isCityPark(u, g) || riversideGreen(scene, x, y, u)) { grid.zone[i] = Z_PARK; continue; }
        let v = u;
        for (const a of anchors) {
            const boost = ANCHOR_URBAN[a.category];
            if (boost && a.role !== 'water') v += boost * Math.exp(-((dist(x, y, a.x, a.y) / 160) ** 2));
        }
        grid.zone[i] = v >= 0.72 ? Z_DENSE : v >= 0.34 ? Z_SUBURB : v >= 0.17 ? Z_VILLAGE : Z_RURAL;
    }
}

const isWild = (u, g) => g - 0.62 * u > 0.12;
const isCityPark = (u, g) => u > 0.3 && g - 0.3 * u > 0.16;

function riversideGreen(scene, x, y, u) {
    if (u > 0.86) return false;
    for (const river of scene.rivers) {
        const near = nearestOnPolyline(x, y, river.points);
        if (near.distance - river.halfs[near.index] < 26) return true;
    }
    return false;
}

// ---------- 交通 ----------

function splitBridges(scene, points, width, grid, kind) {
    let run = null;
    for (let i = 0; i <= points.length; i++) {
        const wet = i < points.length && Boolean(flagAt(grid, points[i][0], points[i][1]) & F_WATER);
        if (wet && run === null) run = i;
        if (!wet && run !== null) {
            const from = Math.max(0, run - 1);
            const to = Math.min(points.length - 1, i);
            scene.bridges.push({ points: points.slice(from, to + 1), width, kind });
            run = null;
        }
    }
}

function planRails(scene, anchors, grid, rng, W, H) {
    const station = anchors.find(a => a.category === 'station' && !a.wet);
    if (!station) return;
    let best = null;
    for (let k = 0; k < 12; k++) {
        const angle = (k / 12) * Math.PI + rng.range(-0.05, 0.05);
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        const reach = Math.hypot(W, H);
        const points = [];
        for (let t = -reach; t <= reach; t += 10) {
            const x = station.x + dx * t;
            const y = station.y + dy * t;
            if (x >= -30 && x <= W + 30 && y >= -30 && y <= H + 30) points.push([x, y]);
        }
        let score = Math.abs(Math.sin(angle)) * 30 + rng.next() * 5;
        for (const a of anchors) if (a !== station && nearestOnPolyline(a.x, a.y, points).distance < 44) score += 400;
        for (const [x, y] of points) if (flagAt(grid, x, y) & F_WATER) score += 3;
        if (!best || score < best.score) best = { score, points, angle };
    }
    scene.rails.push({ points: best.points, angle: best.angle });
    splitBridges(scene, best.points, 12, grid, 'rail');
    stampPath(grid, best.points, 10, F_RAIL);
}

// 主干道与街道都沿张量场追踪：主干道间距大、可以架桥过河；街道按城区强度加密，遇水与野林止步。
function planRoadNetwork(scene, grid, field, rng, W, H) {
    const scale = Math.min(W, H) / 900;
    const wild = (x, y) => {
        const i = cellIndex(grid, x, y);
        return i >= 0 && isWild(grid.urban[i], grid.green[i]);
    };
    // 图外没有栅格，改用水系几何判断：河道在图外还延伸一段，不能让道路从那里穿过去。
    const water = (x, y) => {
        const i = cellIndex(grid, x, y);
        if (i < 0) return waterKind(scene, x, y);
        return !(grid.flags[i] & F_WATER) ? '' : grid.still[i] ? 'still' : 'river';
    };
    const wet = (x, y) => Boolean(water(x, y));
    const arterialHash = createPointHash(W, H, 24);
    const arterialSep = 250 * scale;
    const arterials = traceLevel({
        field, W, H, step: 8, maxSteps: 420, minLength: 160 * scale, dsep: () => arterialSep, testRatio: 0.55,
        blocked: (x, y) => { const kind = water(x, y); return kind === 'river' ? 'water' : kind; }, bridgeMax: 150 * scale, hash: arterialHash,
        candidates: seedCandidates(W, H, 230 * scale, rng.fork('arterial-seeds')),
    });
    if (!arterials.length) {
        // 退化：水面占满或场过于扭曲时，至少留一条横穿全图的主路。
        const points = [];
        for (let x = -20; x <= W + 20; x += 8) points.push([x, H / 2]);
        arterials.push({ id: 0, family: 0, points, stops: ['edge', 'edge'] });
        for (const [x, y] of points) arterialHash.add(x, y, 0, 0);
    }
    for (const line of arterials) {
        scene.mainRoads.push({ points: line.points, width: ARTERIAL_WIDTH, kind: 'arterial' });
        splitBridges(scene, line.points, ARTERIAL_WIDTH, grid, 'road');
    }
    const streetHash = createPointHash(W, H, 16);
    const dsep = (x, y) => (50 + 88 * (1 - smooth(0.12, 0.9, urbanAt(grid, x, y)))) * scale;
    const queue = [];
    for (const line of arterials) {
        for (let i = 4; i < line.points.length - 4; i += 6) queue.push([line.points[i][0], line.points[i][1], 1 - line.family]);
    }
    const streets = traceLevel({
        field, W, H, step: STREET_STEP, maxSteps: 150, minLength: 36 * scale, dsep, testRatio: 0.56,
        blocked: (x, y) => (wet(x, y) || (flagAt(grid, x, y) & F_BANK) ? 'water' : wild(x, y) ? 'wild' : ''), hash: streetHash, avoid: [arterialHash],
        candidates: seedCandidates(W, H, 46 * scale, rng.fork('street-seeds')), queue, idBase: 10000,
    });
    joinDeadEnds(streets, [streetHash, arterialHash], { radius: 64 * scale, step: STREET_STEP, blocked: (x, y) => wet(x, y) || Boolean(flagAt(grid, x, y) & F_BANK) });
    return { arterials, streets };
}

// 街道裁切：地标净空、公园 / 神社林 / 野林内部、与铁路或主干道平行重叠的段落删去；公园边的断点记为入口。
function cutStreets(scene, grid, lines, mainRoads) {
    const W = grid.W;
    const H = grid.H;
    const mainHash = createPointHash(W, H, 24);
    mainRoads.forEach((road, id) => road.points.forEach((p, i) => mainHash.add(p[0], p[1], id, 0, polylineAngle(road.points, i))));
    const railAngle = scene.rails[0]?.angle;
    const entrances = [];
    for (const line of lines) {
        const keep = line.points.map((p, i) => {
            const flags = flagAt(grid, p[0], p[1]);
            if (flags & F_OUT) return !waterKind(scene, p[0], p[1]);
            if (flags & (F_CLEAR | F_WATER | F_BANK)) return false;
            const zone = zoneAt(grid, p[0], p[1]);
            if (zone === Z_PARK || zone === Z_GROVE || zone === Z_FOREST || zone === Z_SAND) return false;
            const angle = polylineAngle(line.points, i);
            if ((flags & F_RAIL) && Math.abs(Math.sin(angle - railAngle)) < 0.6) return false;
            let parallel = false;
            mainHash.each(p[0], p[1], ARTERIAL_WIDTH / 2 + 7, (x, y, id, fam, a) => (parallel = Math.abs(Math.sin(angle - a)) < 0.45));
            return !parallel;
        });
        let start = -1;
        for (let i = 0; i <= line.points.length; i++) {
            if (i < line.points.length && keep[i]) { if (start < 0) start = i; continue; }
            if (start >= 0) {
                const run = line.points.slice(start, i);
                // 不足 24px 的碎段（多是铁路、地标边的残余）直接丢掉。
                if (run.length >= 5) {
                    scene.streets.push({ key: `${line.id}`, offset: start * STREET_STEP, points: run });
                    for (const [edge, next] of [[start, start - 1], [i - 1, i]]) {
                        const p = line.points[next];
                        const zone = p ? zoneAt(grid, p[0], p[1]) : 0;
                        if (zone === Z_PARK) entrances.push({ x: line.points[edge][0], y: line.points[edge][1], cell: cellIndex(grid, p[0], p[1]) });
                    }
                }
                start = -1;
            }
        }
    }
    // 城区强度低的街道画成田间小路。
    const streets = [];
    for (const street of scene.streets) {
        const u = street.points.reduce((sum, p) => sum + urbanAt(grid, p[0], p[1]), 0) / street.points.length;
        const rural = street.points.filter(p => zoneAt(grid, p[0], p[1]) === Z_RURAL).length / street.points.length;
        if (u < 0.17 || rural > 0.6) scene.lanes.push(street);
        else streets.push(street);
    }
    scene.streets = streets;
    return entrances;
}

// 地点接入：沿张量场朝最近的主干道 / 街道追一段，得到与街网同向的支路；追不到再直连。
function planLinks(scene, anchors, grid, field, rng) {
    const W = grid.W;
    const H = grid.H;
    const targets = createPointHash(W, H, 16);
    const list = [];
    const addTarget = (x, y, weight) => { targets.add(x, y, list.length, 0, weight); list.push([x, y, weight]); };
    for (const road of scene.mainRoads) for (const p of road.points) addTarget(p[0], p[1], 1);
    for (const street of [...scene.streets, ...scene.lanes]) for (let i = 0; i < street.points.length; i += 2) addTarget(street.points[i][0], street.points[i][1], 1.3);
    const wet = (x, y) => Boolean(flagAt(grid, x, y) & F_WATER);
    for (const a of anchors) {
        if (a.wet || a.category === 'lake') continue;
        let best = null;
        for (const [x, y, weight] of list) {
            const d = dist(a.x, a.y, x, y);
            if (!best || d * weight < best.cost) best = { x, y, d, cost: d * weight };
        }
        let points = null;
        if (!best) {
            points = [[a.x, a.y], [a.x + 1, a.y]];
        } else if (best.d < 3) {
            points = [[a.x, a.y], [best.x, best.y]];
        } else {
            const want = [(best.x - a.x) / best.d, (best.y - a.y) / best.d];
            const options = [];
            for (const family of [0, 1]) {
                const d = field.dir(a.x, a.y, family);
                for (const sign of [1, -1]) {
                    const dot = (d[0] * want[0] + d[1] * want[1]) * sign;
                    if (dot > 0.35) options.push({ family, sign, dot });
                }
            }
            options.sort((p, q) => q.dot - p.dot);
            for (const option of options.slice(0, 2)) {
                const traced = traceLink(a, option, field, targets, wet, Math.ceil(best.d * 1.7 / STREET_STEP) + 4);
                if (traced && (!points || traced.length < points.length)) points = traced;
            }
            if (!points) {
                const len = best.d;
                const bend = rng.fork(`bend:${a.id}`).range(-0.08, 0.08) * len;
                const nx = -(best.y - a.y) / len;
                const ny = (best.x - a.x) / len;
                points = smoothPath([[a.x, a.y], [(a.x + best.x) / 2 + nx * bend, (a.y + best.y) / 2 + ny * bend], [best.x, best.y]], STREET_STEP);
            }
        }
        points = points.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
        points[0] = [a.x, a.y];
        scene.mainRoads.push({ points, width: LINK_WIDTH, kind: 'link', id: a.id });
        splitBridges(scene, points, LINK_WIDTH, grid, 'road');
        for (const p of points) addTarget(p[0], p[1], 1);
    }
}

function traceLink(a, option, field, targets, wet, maxSteps) {
    const pts = [[a.x, a.y]];
    let [dx, dy] = field.dir(a.x, a.y, option.family);
    dx *= option.sign; dy *= option.sign;
    let x = a.x;
    let y = a.y;
    for (let k = 0; k < maxSteps; k++) {
        let d = field.dir(x, y, option.family);
        if (d[0] * dx + d[1] * dy < 0) d = [-d[0], -d[1]];
        if (d[0] * dx + d[1] * dy < 0.8) return null;
        x += d[0] * STREET_STEP;
        y += d[1] * STREET_STEP;
        dx = d[0]; dy = d[1];
        if (wet(x, y)) return null;
        let hit = null;
        if (k > 1) targets.each(x, y, 7, (px, py, id, fam, w, dd) => { if (!hit || dd < hit.d) hit = { x: px, y: py, d: dd }; return false; });
        pts.push([x, y]);
        if (hit) { pts.push([hit.x, hit.y]); return pts; }
    }
    return null;
}

// 支路与街道平行重叠时去掉街道那段，避免两条路叠画成一条粗线。
function trimParallel(scene, grid) {
    const links = scene.mainRoads.filter(road => road.kind === 'link');
    if (!links.length) return;
    const hash = createPointHash(grid.W, grid.H, 16);
    links.forEach((road, id) => road.points.forEach((p, i) => hash.add(p[0], p[1], id, 0, polylineAngle(road.points, i))));
    for (const key of ['streets', 'lanes']) {
        const out = [];
        for (const street of scene[key]) {
            let run = [];
            let runStart = 0;
            const flush = end => {
                if (run.length >= 4) out.push({ ...street, offset: street.offset + runStart * STREET_STEP, points: run });
                run = [];
                runStart = end + 1;
            };
            street.points.forEach((p, i) => {
                const angle = polylineAngle(street.points, i);
                let parallel = false;
                hash.each(p[0], p[1], LINK_WIDTH / 2 + 6, (x, y, id, fam, a) => (parallel = Math.abs(Math.sin(angle - a)) < 0.5));
                if (parallel) flush(i);
                else run.push(p);
            });
            flush(street.points.length);
        }
        scene[key] = out;
    }
}

function finishRoads(scene, grid) {
    for (const road of scene.mainRoads) {
        stampPath(grid, road.points, road.width / 2 + 3, F_ROAD);
        fineStampPath(grid, road.points, road.width / 2 + 1.8);
    }
    // 细网格按路面外沿（含路缘描边）盖章，临街地块从这里起算退线。
    for (const street of scene.streets) { stampPath(grid, street.points, 5, F_ROAD); fineStampPath(grid, street.points, 4.7); }
    for (const lane of scene.lanes) { stampPath(grid, lane.points, 3.5, F_ROAD); fineStampPath(grid, lane.points, 2.8); }
    for (const rail of scene.rails) fineStampPath(grid, rail.points, 10);
}

// ---------- 地标 ----------

function planLandmarks(scene, anchors, grid, field, rng) {
    for (const a of anchors) {
        const local = rng.fork(`landmark:${a.id}`);
        const kind = a.role === 'bridge' ? 'bridge'
            : a.category === 'sea' || a.category === 'river'
                ? (/港|码头|渡口/.test(a.name) ? 'pier' : 'shore')
                : a.category;
        const angle = kind === 'station' ? (scene.rails[0]?.angle ?? 0) : field.angle(a.x, a.y);
        const landmark = {
            kind, id: a.id, x: a.x, y: a.y,
            angle: Math.round(angle * 1000) / 1000,
            variant: local.int(0, 2),
            role: a.role,
        };
        if (kind === 'pier') landmark.angle = pierAngle(grid, a.x, a.y);
        scene.landmarks.push(landmark);
        if (!a.wet && a.role !== 'water') {
            const clearance = LANDMARK_CLEARANCE[a.category] ?? LANDMARK_CLEARANCE.generic;
            if (clearance) stamp(grid, a.x, a.y, clearance, F_CLEAR);
        }
    }
}

function pierAngle(grid, x, y) {
    let best = { angle: 0, wet: -1 };
    for (let k = 0; k < 16; k++) {
        const angle = (k / 16) * Math.PI * 2;
        let wet = 0;
        for (let d = 10; d <= 60; d += 10) if (flagAt(grid, x + Math.cos(angle) * d, y + Math.sin(angle) * d) & F_WATER) wet++;
        if (wet > best.wet) best = { angle, wet };
    }
    return best.angle;
}

// ---------- 灯光（克制的暖金微光，供暗夜平面图叠加） ----------

function planLights(scene, rng) {
    const push = (x, y, r, a) => scene.lights.push({ x: Math.round(x), y: Math.round(y), r, a });
    for (const road of scene.mainRoads) {
        for (let i = 0; i < road.points.length; i += road.kind === 'link' ? 8 : 6) {
            push(road.points[i][0], road.points[i][1], 14, 0.28);
        }
    }
    for (const bridge of scene.bridges) {
        for (let i = 0; i < bridge.points.length; i += 4) {
            push(bridge.points[i][0], bridge.points[i][1], 18, 0.48);
        }
    }
    for (const landmark of scene.landmarks) {
        push(landmark.x, landmark.y, 46, 0.68);
        push(landmark.x, landmark.y, 22, 0.85);
    }
    void rng;
}

export { generateCitySteps };
