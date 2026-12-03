// 四方世界级手绘水彩与铁胆墨水排线制图渲染引擎（Canvas 2D）：
// 完整复刻四方世界（draw.ts）的核心制图工序，并适配 Galgame 八大世界观：
// 1. 分形纤维纸张（FBM Vellum / 宣纸 / 硫酸白棉纸 / 深空蓝图）+ 双线制图图框；
// 2. 多边形格点归属追踪（traceLoops）+ 自然岩洞/河岸 FBM 折曲（warp），建筑墙体保持笔直；
// 3. 水彩颜料不均匀沉淀（blotchField）+ 墙根水渍浓边晕染（blur stroke）+ 精细钢笔地面肌理；
// 4. 窗光斜射光束（window_light 多束射线）与炉火暖池（liftFloors + shine）；
// 5. 家具剪影擦空下方地板拼缝（destination-out）+ 东南向 45° 交叉排线投影（shadowOf）+ 接触暗边（contact rim）；
// 6. 外墙簇状平行短线排线（hatchLayer）+ 未进暗房双遍石墨铅笔虚线（pencil）+ 室外建筑坡屋顶（drawRoof）；
// 7. 512×512 积分图（Places Summed-Area-Table）避障排字：直接在图纸上书写带纸晕的区域名、圆点引线构件签与微倾（±3°）朱批注记；
// 8. 未勘绘场所专属手绘羊皮速写纸（paintSketchSheet）。

import { FEATURE_NAMES, FLOOR_ALIASES, FLOORS, ROT } from '../../scene/scene-map-schema.js';
import { ensureCheckedSceneMap } from '../../scene/scene-map-validate.js';
import { getFeatureSprite, getHatchPatternTile, symbolInfo } from './scene-map-objects.js';
import { getSceneWorldviewTheme } from './scene-map-themes.js';
import { createRandom, fbm2d, hashString } from './seed-random.js';

export const SCENE_CANVAS_WIDTH = 2048;
export const SCENE_CANVAS_HEIGHT = 1536;
const MARGIN = 64;
const CELL_MAX = 176;
const CELL_MIN = 64;
const TAU = Math.PI * 2;

const NATURAL_FLOORS = new Set(['cave', 'earth', 'grass', 'sand', 'snow', 'mud']);
const BUILT_FLOORS = new Set(['wood', 'stone', 'flagstone', 'cobble', 'carpet', 'tatami', 'tile', 'asphalt', 'deck']);
const WATER_FLOORS = new Set(['water_shallow', 'water_deep']);
const PILES = new Set(['barrel', 'crate', 'sacks']);

const HAND_FONT = '"STKaiti", "Kaiti SC", "KaiTi", "LXGW WenKai", "Noto Serif SC", serif';
const PRINT_FONT = '"Songti SC", "STSong", "SimSun", "Noto Serif SC", serif';

function makeCanvas(w, h, doc) {
    const cw = Math.max(4, Math.ceil(w));
    const ch = Math.max(4, Math.ceil(h));
    if (doc && typeof doc.createElement === 'function') {
        const c = doc.createElement('canvas');
        c.width = cw;
        c.height = ch;
        const g = c.getContext?.('2d');
        return g ? { c, g } : null;
    }
    if (typeof OffscreenCanvas !== 'undefined') {
        const c = new OffscreenCanvas(cw, ch);
        const g = c.getContext?.('2d');
        return g ? { c, g } : null;
    }
    if (typeof document !== 'undefined') {
        const c = document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        const g = c.getContext?.('2d');
        return g ? { c, g } : null;
    }
    return null;
}

const PAPER_CACHE = new Map();
let BLOTCH_CANVAS = null;

function getBlotchField(doc) {
    if (BLOTCH_CANVAS) return BLOTCH_CANVAS;
    const N = 256;
    const off = makeCanvas(N, N, doc);
    if (!off) return null;
    const { c, g } = off;
    const img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
            const v = fbm2d(x / 34, y / 34, 77, 4) * 0.75 + fbm2d(x / 9, y / 9, 91, 2) * 0.25;
            const i = (y * N + x) * 4;
            img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
            img.data[i + 3] = Math.round(255 * Math.max(0, Math.min(1, 0.62 + (v - 0.5) * 1.48)));
        }
    }
    g.putImageData(img, 0, 0);
    BLOTCH_CANVAS = c;
    return c;
}

function getPaperTile(pal, doc) {
    if (PAPER_CACHE.has(pal.id)) return PAPER_CACHE.get(pal.id);
    const N = 256;
    const off = makeCanvas(N, N, doc);
    if (!off) return null;
    const { c, g } = off;
    const img = g.createImageData(N, N);
    const [pr, pg, pb] = pal.paperRgb || [233, 223, 200];
    const amp = pal.scheme === 'dark' ? 11 : 15;
    for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
            const coarse = fbm2d(x / 42, y / 42, 31, 3) - 0.5;
            const fine = fbm2d(x / 6, y / 6, 53, 2) - 0.5;
            const d = coarse * amp + fine * (amp * 0.45);
            const i = (y * N + x) * 4;
            img.data[i] = Math.max(0, Math.min(255, Math.round(pr + d)));
            img.data[i + 1] = Math.max(0, Math.min(255, Math.round(pg + d * 0.94)));
            img.data[i + 2] = Math.max(0, Math.min(255, Math.round(pb + d * 0.86)));
            img.data[i + 3] = 255;
        }
    }
    g.putImageData(img, 0, 0);
    PAPER_CACHE.set(pal.id, c);
    return c;
}

function inkRgba(pal, a = 1) {
    const [r, g, b] = pal.inkRgb || [38, 27, 20];
    return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function graphiteRgba(pal, a = 1) {
    const [r, g, b] = pal.graphiteRgb || [74, 72, 68];
    return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function paperRgba(pal, a = 1) {
    const [r, g, b] = pal.paperRgb || [233, 223, 200];
    return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function resolveWash(pal, rawFloor) {
    const k = FLOORS.includes(rawFloor) ? rawFloor : (FLOOR_ALIASES[rawFloor] || 'stone');
    return pal.washes?.[k] || pal.washes?.stone || { rgb: [178, 172, 158], a: 0.38, pen: 'rgba(52, 46, 40, 0.3)' };
}

// 计算动态构图框：根据实际占地格子与外墙排线留白自动缩放，让小客房不显得空旷、大街区不显得局促
export function sceneMapFrame(input) {
    const checked = input?.sceneMap || (input?.map && input?.derived ? input : null);
    if (checked?.derived) {
        const d = checked.derived;
        const W = d.w, H = d.h;
        let x0 = W, y0 = H, x1 = 0, y1 = 0;
        for (const layer of (d.layers.length ? d.layers : [''])) {
            const own = d.owner[layer] || [];
            for (let y = 0; y < H; y++) {
                for (let x = 0; x < W; x++) {
                    if (own[y * W + x] >= 0) {
                        x0 = Math.min(x0, x); y0 = Math.min(y0, y);
                        x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1);
                    }
                }
            }
        }
        if (x1 <= x0) { x0 = 0; y0 = 0; x1 = W; y1 = H; }
        const cover = checked.map?.place?.cover || 'indoor';
        const band = cover === 'underground' ? 1.15 : cover === 'outdoor' ? 0.55 : 0.95;
        const spanW = Math.max(5, (x1 - x0) + band * 2);
        const spanH = Math.max(4, (y1 - y0) + band * 2);
        const availW = SCENE_CANVAS_WIDTH - MARGIN * 2;
        const availH = SCENE_CANVAS_HEIGHT - MARGIN * 2;
        const cell = Math.max(CELL_MIN, Math.min(CELL_MAX, availW / spanW, availH / spanH));
        const boxW = spanW * cell;
        const boxH = spanH * cell;
        const boxX = MARGIN + (availW - boxW) / 2;
        const boxY = MARGIN + (availH - boxH) / 2;
        return {
            width: SCENE_CANVAS_WIDTH,
            height: SCENE_CANVAS_HEIGHT,
            x: boxX - (x0 - band) * cell,
            y: boxY - (y0 - band) * cell,
            boxX,
            boxY,
            cell,
            gridWidth: boxW,
            gridHeight: boxH,
            centerCell: { x: (x0 + x1) / 2, y: (y0 + y1) / 2 },
        };
    }
    const cols = Math.max(4, Number(input?.columns) || 18);
    const rows = Math.max(4, Number(input?.rows) || 12);
    const band = 0.85;
    const spanW = cols + band * 2;
    const spanH = rows + band * 2;
    const availW = SCENE_CANVAS_WIDTH - MARGIN * 2;
    const availH = SCENE_CANVAS_HEIGHT - MARGIN * 2;
    const cell = Math.max(CELL_MIN, Math.min(CELL_MAX, availW / spanW, availH / spanH));
    const boxW = spanW * cell;
    const boxH = spanH * cell;
    const boxX = MARGIN + (availW - boxW) / 2;
    const boxY = MARGIN + (availH - boxH) / 2;
    return {
        width: SCENE_CANVAS_WIDTH,
        height: SCENE_CANVAS_HEIGHT,
        x: boxX + band * cell,
        y: boxY + band * cell,
        boxX,
        boxY,
        cell,
        gridWidth: boxW,
        gridHeight: boxH,
        centerCell: { x: cols / 2, y: rows / 2 },
    };
}

// ── 格点归属闭合回路追踪与自然边缘 FBM 折曲 ──
function buildGroundTopology(checked, layer = '') {
    const { map, derived: d } = checked;
    const W = d.w, H = d.h;
    const own = d.owner[layer] || new Array(W * H).fill(-1);
    const areas = map.areas;
    const cellOwn = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? own[y * W + x] : -1);

    const AMP = 0.28;
    const amp = new Float32Array((W + 1) * (H + 1));
    for (let y = 0; y <= H; y++) {
        for (let x = 0; x <= W; x++) {
            let natural = false, built = false;
            for (const [cx, cy] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]]) {
                const o = cellOwn(cx, cy);
                if (o < 0) continue;
                if (NATURAL_FLOORS.has(areas[o].floor)) natural = true;
                if (BUILT_FLOORS.has(areas[o].floor) || areas[o].cover === 'indoor') built = true;
            }
            amp[y * (W + 1) + x] = natural && !built ? AMP : 0;
        }
    }
    const ampAt = (x, y) => {
        const xi = Math.max(0, Math.min(W - 1, Math.floor(x)));
        const yi = Math.max(0, Math.min(H - 1, Math.floor(y)));
        const fx = Math.max(0, Math.min(1, x - xi));
        const fy = Math.max(0, Math.min(1, y - yi));
        const A = (i, j) => amp[j * (W + 1) + i];
        return (A(xi, yi) * (1 - fx) + A(xi + 1, yi) * fx) * (1 - fy) + (A(xi, yi + 1) * (1 - fx) + A(xi + 1, yi + 1) * fx) * fy;
    };
    const warp = (x, y) => {
        const a = ampAt(x, y);
        if (a <= 0) return [x, y];
        const nx = (fbm2d(x * 0.62 + 3.1, y * 0.62 + 1.7, 41, 4) - 0.5) * 2.1 + (fbm2d(x * 2.9, y * 2.9, 7, 2) - 0.5) * 0.95;
        const ny = (fbm2d(x * 0.62 + 9.4, y * 0.62 + 5.2, 59, 4) - 0.5) * 2.1 + (fbm2d(x * 2.9 + 4.4, y * 2.9, 13, 2) - 0.5) * 0.95;
        return [x + a * nx, y + a * ny];
    };

    const out = new Set();
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const a = own[y * W + x];
            if (a < 0 || !areas[a].hidden || areas[a].cover !== 'indoor' || out.has(a)) continue;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const b = cellOwn(x + dx, y + dy);
                if (b >= 0 && b !== a && !areas[b].hidden && areas[b].cover === 'outdoor') {
                    out.add(a);
                    break;
                }
            }
        }
    }
    return {
        W,
        H,
        own,
        areas,
        seen: ai => ai >= 0 && !areas[ai]?.hidden,
        outside: ai => out.has(ai),
        warp,
    };
}

function traceLoops(hasFn, W, H) {
    const K = W + 1;
    const key = (x, y) => y * K + x;
    const out = new Map();
    const add = (a, b) => { const l = out.get(a); if (l) l.push(b); else out.set(a, [b]); };
    const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && hasFn(x, y);
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            if (!inside(x, y)) continue;
            if (!inside(x, y - 1)) add(key(x, y), key(x + 1, y));
            if (!inside(x + 1, y)) add(key(x + 1, y), key(x + 1, y + 1));
            if (!inside(x, y + 1)) add(key(x + 1, y + 1), key(x, y + 1));
            if (!inside(x - 1, y)) add(key(x, y + 1), key(x, y));
        }
    }
    const pt = k => [k % K, Math.floor(k / K)];
    const loops = [];
    for (const [start, ends] of out) {
        while (ends.length) {
            const loop = [pt(start)];
            let prev = start;
            let cur = ends.pop();
            let guard = 0;
            while (cur !== start && guard++ < 50000) {
                loop.push(pt(cur));
                const nexts = out.get(cur);
                if (!nexts || !nexts.length) break;
                let pick = 0;
                if (nexts.length > 1) {
                    const [px, py] = pt(prev), [cx, cy] = pt(cur);
                    let best = -Infinity;
                    nexts.forEach((n, i) => {
                        const [nx, ny] = pt(n);
                        const cross = (cx - px) * (ny - cy) - (cy - py) * (nx - cx);
                        if (cross > best) { best = cross; pick = i; }
                    });
                }
                prev = cur;
                cur = nexts.splice(pick, 1)[0];
            }
            const corners = loop.filter((p, i) => {
                const a = loop[(i + loop.length - 1) % loop.length], b = loop[(i + 1) % loop.length];
                return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0;
            });
            loops.push(corners.length >= 3 ? corners : loop);
        }
    }
    return loops;
}

function walkLine(g, pts, closed) {
    const out = [];
    const n = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        const steps = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) * 4));
        for (let s = 0; s < steps; s++) {
            out.push(g.warp(ax + ((bx - ax) * s) / steps, ay + ((by - ay) * s) / steps));
        }
    }
    if (!closed && pts.length) out.push(g.warp(...pts[pts.length - 1]));
    return out;
}

function makeLoopsPath(frame, loops) {
    const p = new Path2D();
    for (const l of loops) {
        l.forEach(([x, y], i) => {
            const px = frame.x + x * frame.cell;
            const py = frame.y + y * frame.cell;
            if (i) p.lineTo(px, py);
            else p.moveTo(px, py);
        });
        p.closePath();
    }
    return p;
}

function buildRegions(g, frame) {
    const out = [];
    const present = new Set(g.own.filter(o => o >= 0));
    for (const ai of present) {
        const raw = traceLoops((x, y) => g.own[y * g.W + x] === ai, g.W, g.H);
        if (!raw.length) continue;
        const loops = raw.map(l => walkLine(g, l, true));
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const l of raw) {
            for (const [x, y] of l) {
                x0 = Math.min(x0, x); y0 = Math.min(y0, y);
                x1 = Math.max(x1, x); y1 = Math.max(y1, y);
            }
        }
        out.push({ ai, loops, path: makeLoopsPath(frame, loops), box: [x0, y0, x1, y1] });
    }
    return out;
}

// ── 纸张底板与双线制图框 ──
function paintSheetPaper(gx, width, height, pal, doc) {
    const tile = getPaperTile(pal, doc);
    if (tile) {
        const pat = gx.createPattern(tile, 'repeat');
        if (pat) {
            gx.fillStyle = pat;
            gx.fillRect(0, 0, width, height);
        }
    } else {
        gx.fillStyle = paperRgba(pal, 1);
        gx.fillRect(0, 0, width, height);
    }
    // 四周轻微陈旧暗角晕染
    const vg = gx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.34, width / 2, height / 2, Math.hypot(width, height) * 0.56);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, pal.vignette || 'rgba(30, 20, 12, 0.16)');
    gx.fillStyle = vg;
    gx.fillRect(0, 0, width, height);

    // 制图师双线内框
    const mOut = 28, mIn = 36;
    gx.strokeStyle = inkRgba(pal, pal.scheme === 'dark' ? 0.55 : 0.72);
    gx.lineWidth = 3.2;
    gx.strokeRect(mOut, mOut, width - mOut * 2, height - mOut * 2);
    gx.lineWidth = 1.2;
    gx.strokeStyle = inkRgba(pal, pal.scheme === 'dark' ? 0.35 : 0.45);
    gx.strokeRect(mIn, mIn, width - mIn * 2, height - mIn * 2);
}

// ── 钢笔地面肌理（完全对齐四方世界笔触密度，并补充榻榻米、瓷砖、柏油路、科幻甲板） ──
function drawFloorPenTexture(gx, frame, region, rawFloor, along, pal, seed) {
    const floor = FLOORS.includes(rawFloor) ? rawFloor : (FLOOR_ALIASES[rawFloor] || 'stone');
    const c = frame.cell;
    const R = createRandom(seed);
    const [x0, y0, x1, y1] = region.box;
    const X = x => frame.x + x * c;
    const Y = y => frame.y + y * c;
    const wInfo = resolveWash(pal, floor);
    gx.strokeStyle = wInfo.pen;
    gx.fillStyle = wInfo.pen;
    gx.lineCap = 'round';
    const lw = Math.max(1.15, c * 0.015);

    if (floor === 'carpet') {
        gx.lineWidth = lw * 1.45;
        const inset = 0.18;
        if (x1 - x0 > 0.5 && y1 - y0 > 0.5) {
            gx.strokeRect(X(x0 + inset), Y(y0 + inset), (x1 - x0 - inset * 2) * c, (y1 - y0 - inset * 2) * c);
            gx.lineWidth = lw * 0.9;
            gx.strokeRect(X(x0 + inset * 1.7), Y(y0 + inset * 1.7), (x1 - x0 - inset * 3.4) * c, (y1 - y0 - inset * 3.4) * c);
        }
        return;
    }

    if (floor === 'wood') {
        const step = 0.25;
        gx.lineWidth = lw;
        gx.beginPath();
        const [a0, a1, b0, b1] = along === 'x' ? [x0, x1, y0, y1] : [y0, y1, x0, x1];
        for (let b = b0 + step; b < b1 - 1e-6; b += step) {
            if (along === 'x') { gx.moveTo(X(a0), Y(b)); gx.lineTo(X(a1), Y(b)); }
            else { gx.moveTo(X(b), Y(a0)); gx.lineTo(X(b), Y(a1)); }
        }
        gx.stroke();
        gx.lineWidth = lw * 0.88;
        gx.beginPath();
        for (let b = b0; b < b1 - 1e-6; b += step) {
            let a = a0 + R.next() * 2.1;
            while (a < a1) {
                if (along === 'x') { gx.moveTo(X(a), Y(b)); gx.lineTo(X(a), Y(b + step)); }
                else { gx.moveTo(X(b), Y(a)); gx.lineTo(X(b + step), Y(a)); }
                a += 1.5 + R.next() * 1.8;
            }
        }
        gx.stroke();
        gx.lineWidth = lw * 0.58;
        gx.globalAlpha = 0.48;
        gx.beginPath();
        const streaks = Math.min(240, Math.round((x1 - x0) * (y1 - y0) * 2));
        for (let i = 0; i < streaks; i++) {
            const a = a0 + R.next() * (a1 - a0);
            const b = b0 + Math.floor(R.next() * ((b1 - b0) / step)) * step + step * (0.3 + R.next() * 0.4);
            const len = 0.25 + R.next() * 0.48;
            if (along === 'x') { gx.moveTo(X(a), Y(b)); gx.lineTo(X(a + len), Y(b + (R.next() - 0.5) * 0.02)); }
            else { gx.moveTo(X(b), Y(a)); gx.lineTo(X(b + (R.next() - 0.5) * 0.02), Y(a + len)); }
        }
        gx.stroke();
        gx.globalAlpha = 1;
        return;
    }

    if (floor === 'tatami') {
        const heri = pal.id === 'taisho' ? 'rgba(128, 38, 52, 0.36)' : 'rgba(62, 84, 52, 0.34)';
        for (let gy = Math.floor(y0); gy < y1; gy++) {
            for (let gx0 = Math.floor(x0); gx0 < x1; gx0++) {
                const even = (gx0 + gy) % 2 === 0;
                const px = X(gx0), py = Y(gy);
                gx.strokeStyle = wInfo.pen;
                gx.lineWidth = lw * 0.55;
                gx.globalAlpha = 0.42;
                gx.beginPath();
                for (let s = 0.18; s < 0.88; s += 0.16) {
                    if (even) { gx.moveTo(px + 4, py + s * c); gx.lineTo(px + c - 4, py + s * c); }
                    else { gx.moveTo(px + s * c, py + 4); gx.lineTo(px + s * c, py + c - 4); }
                }
                gx.stroke();
                gx.globalAlpha = 1;
                gx.fillStyle = heri;
                if (even) { gx.fillRect(px, py, c, lw * 2.2); gx.fillRect(px, py + c - lw * 2.2, c, lw * 2.2); }
                else { gx.fillRect(px, py, lw * 2.2, c); gx.fillRect(px + c - lw * 2.2, py, lw * 2.2, c); }
                gx.strokeStyle = wInfo.pen;
                gx.lineWidth = lw;
                gx.strokeRect(px, py, c, c);
            }
        }
        return;
    }

    if (floor === 'tile' || floor === 'deck') {
        const step = floor === 'deck' ? 0.5 : 0.5;
        gx.lineWidth = lw * 0.9;
        gx.beginPath();
        for (let x = x0; x <= x1 + 1e-6; x += step) { gx.moveTo(X(x), Y(y0)); gx.lineTo(X(x), Y(y1)); }
        for (let y = y0; y <= y1 + 1e-6; y += step) { gx.moveTo(X(x0), Y(y)); gx.lineTo(X(x1), Y(y)); }
        gx.stroke();
        if (floor === 'deck') {
            gx.globalAlpha = 0.55;
            for (let y = y0; y < y1; y += 1) {
                for (let x = x0; x < x1; x += 1) {
                    gx.fillRect(X(x) + 4, Y(y) + 4, 2, 2);
                    gx.fillRect(X(x + 1) - 6, Y(y) + 4, 2, 2);
                }
            }
            gx.globalAlpha = 1;
        } else if (pal.id === 'horror') {
            const cracks = Math.min(18, Math.ceil((x1 - x0) * (y1 - y0) * 0.35));
            gx.lineWidth = lw * 0.95;
            for (let i = 0; i < cracks; i++) {
                const cx0 = X(x0 + R.next() * (x1 - x0)), cy0 = Y(y0 + R.next() * (y1 - y0));
                gx.beginPath();
                gx.moveTo(cx0, cy0);
                gx.lineTo(cx0 + R.range(-12, 12), cy0 + R.range(-10, 10));
                gx.lineTo(cx0 + R.range(-20, 20), cy0 + R.range(-16, 16));
                gx.stroke();
            }
        }
        return;
    }

    if (floor === 'asphalt') {
        const dots = Math.min(360, Math.round((x1 - x0) * (y1 - y0) * 8));
        for (let i = 0; i < dots; i++) {
            gx.fillRect(X(x0 + R.next() * (x1 - x0)), Y(y0 + R.next() * (y1 - y0)), 1.6, 1.6);
        }
        if (pal.id !== 'apocalypse') {
            gx.strokeStyle = pal.scheme === 'dark' ? 'rgba(125, 211, 252, 0.48)' : 'rgba(255, 255, 255, 0.72)';
            gx.lineWidth = Math.max(2.2, c * 0.028);
            gx.setLineDash([c * 0.36, c * 0.28]);
            if ((x1 - x0) > (y1 - y0) * 1.35) {
                const my = Y((y0 + y1) / 2);
                gx.beginPath(); gx.moveTo(X(x0 + 0.3), my); gx.lineTo(X(x1 - 0.3), my); gx.stroke();
            } else if ((y1 - y0) > (x1 - x0) * 1.35) {
                const mx = X((x0 + x1) / 2);
                gx.beginPath(); gx.moveTo(mx, Y(y0 + 0.3)); gx.lineTo(mx, Y(y1 - 0.3)); gx.stroke();
            }
            gx.setLineDash([]);
        }
        return;
    }

    if (floor === 'flagstone' || floor === 'stone') {
        const course = floor === 'flagstone' ? 0.5 : 1;
        gx.lineWidth = lw;
        gx.beginPath();
        for (let y = y0; y < y1 - 1e-6; y += course) {
            const jy = (R.next() - 0.5) * 0.04;
            gx.moveTo(X(x0), Y(y + jy));
            gx.lineTo(X(x1), Y(y + jy + (R.next() - 0.5) * 0.04));
            let x = x0 + R.next() * course;
            while (x < x1) {
                const j = (R.next() - 0.5) * 0.05;
                gx.moveTo(X(x + j), Y(y));
                gx.lineTo(X(x - j), Y(y + course));
                x += course * (0.9 + R.next() * 1.1);
            }
        }
        gx.stroke();
        const pits = Math.min(220, Math.round((x1 - x0) * (y1 - y0) * (floor === 'stone' ? 4 : 2)));
        for (let i = 0; i < pits; i++) {
            gx.beginPath();
            gx.arc(X(x0 + R.next() * (x1 - x0)), Y(y0 + R.next() * (y1 - y0)), lw * (0.5 + R.next() * 0.9), 0, TAU);
            gx.fill();
        }
        return;
    }

    if (floor === 'cobble') {
        gx.lineWidth = lw * 0.88;
        gx.lineJoin = 'round';
        const s = 0.24;
        let row = 0;
        gx.beginPath();
        for (let y = y0; y < y1; y += s * 0.92, row++) {
            let x = x0 - (row % 2 ? s * 0.5 : 0) - R.next() * s * 0.4;
            while (x < x1) {
                const w = s * (0.72 + R.next() * 0.55);
                const cx = X(x + w / 2), cy = Y(y + s * 0.46 + (R.next() - 0.5) * 0.04);
                const rx = ((c * w) / 2) * 0.84, ry = c * s * (0.39 + R.next() * 0.05);
                const a0 = R.next() * TAU;
                for (let k = 0; k < 6; k++) {
                    const a = a0 + (k / 6) * TAU;
                    const q = 0.84 + R.next() * 0.24;
                    const px = cx + Math.cos(a) * rx * q, py = cy + Math.sin(a) * ry * q;
                    if (k) gx.lineTo(px, py); else gx.moveTo(px, py);
                }
                gx.closePath();
                x += w + s * 0.07;
            }
        }
        gx.stroke();
        return;
    }

    if (floor === 'water_shallow' || floor === 'water_deep') {
        const deep = floor === 'water_deep';
        gx.lineWidth = lw * (deep ? 1.15 : 0.95);
        const gap = deep ? 0.19 : 0.26;
        const [a0, a1, b0, b1] = along === 'x' ? [x0, x1, y0, y1] : [y0, y1, x0, x1];
        gx.beginPath();
        for (let b = b0 + gap * 0.6; b < b1; b += gap) {
            let a = a0 + R.next() * 0.6;
            while (a < a1) {
                const len = 0.35 + R.next() * 0.68;
                const ph = R.next() * 6;
                for (let t = 0; t <= 1.001; t += 0.16) {
                    const aa = a + len * t;
                    const bb = b + Math.sin(ph + t * 6.2) * 0.026;
                    const [px, py] = along === 'x' ? [X(aa), Y(bb)] : [X(bb), Y(aa)];
                    if (t === 0) gx.moveTo(px, py); else gx.lineTo(px, py);
                }
                a += len + 0.2 + R.next() * 0.5;
            }
        }
        gx.stroke();
        // 水流方向细矢
        if (a1 - a0 >= 3) {
            const len = Math.min(1.4, (a1 - a0) * 0.28);
            const am = (a0 + a1) / 2, bm = (b0 + b1) / 2;
            const P = (u, v) => (along === 'x' ? [X(u), Y(v)] : [X(v), Y(u)]);
            const t0 = P(am - len / 2, bm), t1 = P(am + len / 2, bm);
            const h1 = P(am + len / 2 - 0.28, bm - 0.15), h2 = P(am + len / 2 - 0.28, bm + 0.15);
            gx.lineWidth = lw * 1.9;
            gx.beginPath();
            gx.moveTo(...t0); gx.lineTo(...t1);
            gx.moveTo(...h1); gx.lineTo(...t1); gx.lineTo(...h2);
            gx.stroke();
        }
        return;
    }

    if (floor === 'grass') {
        gx.lineWidth = lw * 1.08;
        gx.beginPath();
        const tufts = Math.min(260, Math.round((x1 - x0) * (y1 - y0) * 2.2));
        for (let i = 0; i < tufts; i++) {
            const x = X(x0 + R.next() * (x1 - x0)), y = Y(y0 + R.next() * (y1 - y0));
            const h = c * (0.09 + R.next() * 0.06);
            for (const a of [-0.5, 0, 0.5]) {
                gx.moveTo(x + a * h * 0.4, y);
                gx.lineTo(x + a * h * 0.9, y - h * (1 - Math.abs(a) * 0.3));
            }
        }
        gx.stroke();
        return;
    }

    // 泥土 / 岩洞 / 沙地 / 雪地：细密点刻与碎砾轮廓
    const density = floor === 'sand' ? 42 : floor === 'snow' ? 6 : 30;
    const dots = Math.min(600, Math.round((x1 - x0) * (y1 - y0) * density));
    for (let i = 0; i < dots; i++) {
        const r = lw * (0.38 + R.next() * 0.52);
        gx.beginPath();
        gx.arc(X(x0 + R.next() * (x1 - x0)), Y(y0 + R.next() * (y1 - y0)), r, 0, TAU);
        gx.fill();
    }
    if (floor === 'earth' || floor === 'cave') {
        gx.lineWidth = lw * 0.85;
        const pebbles = Math.min(80, Math.round((x1 - x0) * (y1 - y0) * 1.3));
        for (let i = 0; i < pebbles; i++) {
            const cx0 = X(x0 + R.next() * (x1 - x0)), cy0 = Y(y0 + R.next() * (y1 - y0));
            const rr = c * (0.03 + R.next() * 0.045);
            gx.beginPath();
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * TAU + R.next() * 0.4;
                const q = rr * (0.72 + R.next() * 0.45);
                if (k) gx.lineTo(cx0 + Math.cos(a) * q, cy0 + Math.sin(a) * q);
                else gx.moveTo(cx0 + Math.cos(a) * q, cy0 + Math.sin(a) * q);
            }
            gx.closePath();
            gx.stroke();
        }
    }
}

// ── 墙段分解、外墙排线（hatchLayer）、高差台坎（ledges）与室外屋顶（drawRoof） ──
const roofedEdge = (g, a, b) => {
    const room = ai => ai >= 0 && g.seen(ai) && g.areas[ai].cover === 'indoor';
    return (g.outside(a) && !room(b)) || (g.outside(b) && !room(a));
};

function buildWallRuns(checked, g, layer = '') {
    const { derived: d, map } = checked;
    const W = g.W, H = g.H;
    const own = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? g.own[y * W + x] : -1);
    const edges = new Set();
    for (const [ax, ay, bx, by] of d.walls[layer] || []) {
        if (ay === by) for (let x = Math.min(ax, bx); x < Math.max(ax, bx); x++) edges.add(`h,${x},${ay}`);
        else for (let y = Math.min(ay, by); y < Math.max(ay, by); y++) edges.add(`v,${ax},${y}`);
    }
    for (const o of d.openings) {
        if (o.layer !== layer || !o.hidden) continue;
        for (const [ax, ay, bx, by] of o.edges) {
            edges.add(ay === by ? `h,${Math.min(ax, bx)},${ay}` : `v,${ax},${Math.min(ay, by)}`);
        }
    }
    const special = [];
    for (const wl of map.walls || []) {
        if (wl.layer !== layer && !(wl.layer === '' && d.layers.length === 1)) continue;
        if (wl.kind === 'wall') continue;
        special.push({ kind: wl.kind, line: wl.line });
        for (let k = 0; k + 1 < wl.line.length; k++) {
            let [x, y] = wl.line[k];
            const [x1, y1] = wl.line[k + 1];
            const adx = Math.abs(x1 - x), ady = Math.abs(y1 - y);
            const sx = Math.sign(x1 - x), sy = Math.sign(y1 - y);
            let mx = 0, my = 0;
            while (mx < adx || my < ady) {
                const moveX = my >= ady || (mx < adx && (mx + 0.5) * ady <= (my + 0.5) * adx);
                if (moveX) { const nx = x + sx; edges.delete(`h,${Math.min(x, nx)},${y}`); x = nx; mx++; }
                else { const ny = y + sy; edges.delete(`v,${x},${Math.min(y, ny)}`); y = ny; my++; }
            }
        }
    }

    const under = ai => ai >= 0 && g.areas[ai]?.hidden;
    const list = [];
    const outerEdges = [];
    for (const k of edges) {
        const [t, xs, ys] = k.split(',');
        const x = +xs, y = +ys;
        const [a, b] = t === 'h' ? [own(x, y - 1), own(x, y)] : [own(x - 1, y), own(x, y)];
        if (a < 0 && b < 0) continue;
        if ((g.outside(a) || g.outside(b)) && under(a) && under(b)) continue;
        if (roofedEdge(g, a, b)) continue;
        const style = g.seen(a) || g.seen(b) || g.outside(a) || g.outside(b) ? 'ink' : 'pencil';
        const outer = a < 0 || b < 0;
        list.push({ t, x, y, style, outer });
        if (outer && style === 'ink' && !g.outside(a) && !g.outside(b)) {
            const p0 = [x, y], p1 = t === 'h' ? [x + 1, y] : [x, y + 1];
            const n = t === 'h' ? [0, a < 0 ? -1 : 1] : [a < 0 ? -1 : 1, 0];
            outerEdges.push([p0, p1, n]);
        }
    }

    const runs = [];
    for (const t of ['h', 'v']) {
        const group = new Map();
        for (const e of list) {
            if (e.t !== t) continue;
            const k = `${t === 'h' ? e.y : e.x}|${e.style}|${e.outer}`;
            if (!group.has(k)) group.set(k, []);
            group.get(k).push(e);
        }
        for (const es of group.values()) {
            es.sort((p, q) => (t === 'h' ? p.x - q.x : p.y - q.y));
            let run = [];
            const flush = () => {
                if (!run.length) return;
                const a = run[0], b = run[run.length - 1];
                const pts = t === 'h' ? [[a.x, a.y], [b.x + 1, b.y]] : [[a.x, a.y], [b.x, b.y + 1]];
                runs.push({ pts, style: a.style, outer: a.outer });
                run = [];
            };
            for (const e of es) {
                const last = run[run.length - 1];
                if (last && (t === 'h' ? e.x !== last.x + 1 : e.y !== last.y + 1)) flush();
                run.push(e);
            }
            flush();
        }
    }
    return { runs, outerEdges, special, edges };
}

function segDist(px, py, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
}

// 四方世界标志性手绘外墙交叉短线排线层
function buildHatchLayer(checked, g, frame, outerEdges, regions, wallW, pal, doc) {
    const off = makeCanvas(frame.width, frame.height, doc);
    if (!off || !outerEdges.length) return off?.c || null;
    const { c: L, g: hx } = off;
    const c = frame.cell;
    const R = createRandom(4219);
    const band = checked.map?.place?.cover === 'underground' ? 1.0 : 0.76;
    const X = x => frame.x + x * c;
    const Y = y => frame.y + y * c;

    hx.strokeStyle = inkRgba(pal, pal.scheme === 'dark' ? 0.14 : 0.16);
    hx.lineWidth = wallW + c * 0.34;
    hx.lineCap = 'round';
    hx.lineJoin = 'round';
    hx.beginPath();
    for (const [a, b] of outerEdges) {
        walkLine(g, [a, b], false).forEach(([x, y], i) => (i ? hx.lineTo(X(x), Y(y)) : hx.moveTo(X(x), Y(y))));
    }
    hx.stroke();

    const hc = Math.min(c, 180);
    const r = hc * 0.13;
    const cells = new Set();
    const reach = Math.ceil(band) + 1;
    for (const [a, , n] of outerEdges) {
        for (let dy = -reach; dy <= reach; dy++) {
            for (let dx = -reach; dx <= reach; dx++) {
                const x = a[0] + dx + (n[0] < 0 ? -1 : 0);
                const y = a[1] + dy + (n[1] < 0 ? -1 : 0);
                cells.add((y + 64) * 256 + (x + 64));
            }
        }
    }
    const step = (r * 0.72) / c;
    const cand = [];
    const near = new Map();
    for (const [a, b] of outerEdges) {
        const k = (Math.floor(a[1]) + 64) * 256 + Math.floor(a[0]) + 64;
        if (!near.has(k)) near.set(k, []);
        near.get(k).push([a, b]);
    }
    const nb = Math.ceil(band) + 1;
    for (const k of [...cells].sort((p, q) => p - q)) {
        const cx = (k % 256) - 64, cy = Math.floor(k / 256) - 64;
        for (let sy = 0; sy < 1 - 1e-6; sy += step) {
            for (let sx = 0; sx < 1 - 1e-6; sx += step) {
                const px = cx + sx + R.next() * step, py = cy + sy + R.next() * step;
                const ox = Math.floor(px), oy = Math.floor(py);
                if (ox >= 0 && oy >= 0 && ox < g.W && oy < g.H && g.own[oy * g.W + ox] >= 0) continue;
                let dist = Infinity;
                const ix = Math.floor(px), iy = Math.floor(py);
                for (let j = iy - nb; j <= iy + nb; j++) {
                    for (let i = ix - nb; i <= ix + nb; i++) {
                        const l = near.get((j + 64) * 256 + i + 64);
                        if (l) for (const [a, b] of l) { const dd = segDist(px, py, a, b); if (dd < dist) dist = dd; }
                    }
                }
                if (dist <= band) cand.push([px, py, dist]);
            }
        }
    }
    cand.sort((p, q) => p[2] - q[2]);

    const S = r * 2;
    const laidAt = new Map();
    const crowded = (x, y, d) => {
        const i0 = Math.floor(x / S), j0 = Math.floor(y / S);
        for (let j = j0 - 1; j <= j0 + 1; j++) {
            for (let i = i0 - 1; i <= i0 + 1; i++) {
                const l = laidAt.get(j * 100003 + i);
                if (l) for (const [qx, qy] of l) if ((qx - x) ** 2 + (qy - y) ** 2 < d * d) return true;
            }
        }
        return false;
    };

    hx.lineCap = 'round';
    hx.lineWidth = Math.max(1.8, hc * 0.026);
    for (const [gpx, gpy, dist] of cand) {
        const k01 = dist / band;
        if (R.next() > 1 - Math.pow(k01, 2.35) * 0.9) continue;
        const x = X(gpx), y = Y(gpy);
        if (crowded(x, y, r * 1.62)) continue;
        const key = Math.floor(y / S) * 100003 + Math.floor(x / S);
        if (!laidAt.has(key)) laidAt.set(key, []);
        laidAt.get(key).push([x, y]);
        const ang = R.next() * Math.PI;
        const ux = Math.cos(ang), uy = Math.sin(ang);
        const n = R.next() < 0.55 ? 4 : 3;
        const baseAlpha = pal.scheme === 'dark' ? 0.58 : 0.84;
        hx.strokeStyle = inkRgba(pal, Math.max(0.18, baseAlpha - k01 * 0.32));
        hx.beginPath();
        for (let i = 0; i < n; i++) {
            const o = ((i + 0.5) / n - 0.5) * 2 * r * 0.82;
            const half = Math.sqrt(Math.max(0, r * r - o * o)) * (0.8 + R.next() * 0.34);
            const bx = x - uy * o + ux * (R.next() - 0.5) * r * 0.2;
            const by = y + ux * o + uy * (R.next() - 0.5) * r * 0.2;
            hx.moveTo(bx - ux * half, by - uy * half);
            hx.lineTo(bx + ux * half, by + uy * half);
        }
        hx.stroke();
    }

    hx.globalCompositeOperation = 'destination-out';
    for (const rg of regions) hx.fill(rg.path, 'evenodd');
    hx.globalCompositeOperation = 'source-over';
    return L;
}

function buildLedges(g, wallEdges) {
    const { W, H } = g;
    const own = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? g.own[y * W + x] : -2);
    const list = [];
    for (let y = 0; y <= H; y++) {
        for (let x = 0; x <= W; x++) {
            for (const t of ['h', 'v']) {
                if ((t === 'h' && x >= W) || (t === 'v' && y >= H)) continue;
                if (wallEdges.has(`${t},${x},${y}`)) continue;
                const a = t === 'h' ? own(x, y - 1) : own(x - 1, y);
                const b = own(x, y);
                if (a === b || (a < 0 && b < 0)) continue;
                const n = t === 'h' ? [0, 1] : [1, 0];
                const back = [-n[0], -n[1]];
                if (a >= 0 && b >= 0) {
                    const A = g.areas[a], B = g.areas[b];
                    const wa = WATER_FLOORS.has(A.floor), wb = WATER_FLOORS.has(B.floor);
                    const seen = g.seen(a) || g.seen(b);
                    const dz = (A.elev || 0) - (B.elev || 0);
                    if (wa !== wb) list.push({ t, x, y, kind: 'bank', low: wb ? n : back, seen });
                    else if (Math.abs(dz) >= 0.25) list.push({ t, x, y, kind: Math.abs(dz) >= 0.9 ? 'drop' : 'step', low: dz > 0 ? n : back, seen });
                    continue;
                }
                if (a === -2 || b === -2) continue;
                const ai = a >= 0 ? a : b;
                const A = g.areas[ai];
                if (A.cover !== 'outdoor' || !BUILT_FLOORS.has(A.floor) || !g.seen(ai)) continue;
                list.push({ t, x, y, kind: 'kerb', low: a >= 0 ? n : back, seen: true });
            }
        }
    }
    const keys = new Set(list.map(e => `${e.t},${e.x},${e.y}`));
    const ledges = [];
    for (const t of ['h', 'v']) {
        const group = new Map();
        for (const e of list) {
            if (e.t !== t) continue;
            const k = `${t === 'h' ? e.y : e.x}|${e.kind}|${e.low.join()}|${e.seen}`;
            if (!group.has(k)) group.set(k, []);
            group.get(k).push(e);
        }
        for (const es of group.values()) {
            es.sort((p, q) => (t === 'h' ? p.x - q.x : p.y - q.y));
            let run = [];
            const flush = () => {
                if (!run.length) return;
                const a = run[0], b = run[run.length - 1];
                ledges.push({
                    pts: t === 'h' ? [[a.x, a.y], [b.x + 1, b.y]] : [[a.x, a.y], [b.x, b.y + 1]],
                    low: a.low,
                    kind: a.kind,
                    seen: a.seen,
                });
                run = [];
            };
            for (const e of es) {
                const last = run[run.length - 1];
                if (last && (t === 'h' ? e.x !== last.x + 1 : e.y !== last.y + 1)) flush();
                run.push(e);
            }
            flush();
        }
    }
    return { ledges, keys };
}

function drawLedges(gx, g, frame, ledges, wallW, pal) {
    const c = frame.cell;
    const WEIGHT = { step: 0.3, drop: 0.38, bank: 0.34, kerb: 0.26 };
    gx.save();
    gx.lineCap = 'round';
    gx.lineJoin = 'round';
    for (const l of ledges) {
        const pts = walkLine(g, l.pts, false).map(([x, y]) => [frame.x + x * c, frame.y + y * c]);
        gx.strokeStyle = l.seen ? inkRgba(pal, 0.92) : graphiteRgba(pal, 0.5);
        gx.lineWidth = Math.max(2, WEIGHT[l.kind] * wallW);
        gx.beginPath();
        pts.forEach(([x, y], i) => (i ? gx.lineTo(x, y) : gx.moveTo(x, y)));
        gx.stroke();
        const normal = (i) => {
            const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
            const tx = b[0] - a[0], ty = b[1] - a[1];
            const L = Math.hypot(tx, ty) || 1;
            const nx = -ty / L, ny = tx / L;
            return nx * l.low[0] + ny * l.low[1] < 0 ? [-nx, -ny] : [nx, ny];
        };
        if (l.kind === 'drop') {
            gx.lineWidth = Math.max(1.5, wallW * 0.2);
            gx.beginPath();
            for (let i = 1; i < pts.length - 1; i++) {
                const [nx, ny] = normal(i);
                const len = c * (i % 2 ? 0.14 : 0.24);
                gx.moveTo(pts[i][0], pts[i][1]);
                gx.lineTo(pts[i][0] + nx * len, pts[i][1] + ny * len);
            }
            gx.stroke();
        } else if (l.kind === 'bank') {
            gx.lineWidth = Math.max(1.3, c * 0.013);
            gx.globalAlpha = 0.52;
            gx.beginPath();
            pts.forEach(([x, y], i) => {
                const [nx, ny] = normal(i);
                if (i) gx.lineTo(x + nx * c * 0.09, y + ny * c * 0.09);
                else gx.moveTo(x + nx * c * 0.09, y + ny * c * 0.09);
            });
            gx.stroke();
            gx.globalAlpha = 1;
        }
    }
    gx.restore();
}

// 室外未入内建筑的坡屋顶与挑檐投影
function drawOutsideRoof(gx, frame, region, pal) {
    const c = frame.cell;
    const [bx0, by0, bx1, by1] = region.box;
    const eave = c * 0.14;
    const x0 = frame.x + bx0 * c - eave, y0 = frame.y + by0 * c - eave;
    const w = (bx1 - bx0) * c + eave * 2, h = (by1 - by0) * c + eave * 2;
    const ink = inkRgba(pal, 0.92);
    const roofCol = pal.roofs?.[0] || '#9e6248';

    gx.save();
    // 东南挑檐落影
    gx.fillStyle = inkRgba(pal, pal.scheme === 'dark' ? 0.36 : 0.22);
    gx.beginPath();
    gx.roundRect(x0 + c * 0.28, y0 + c * 0.32, w, h, 4);
    gx.fill();

    // 屋顶底色与坡面受光差
    gx.fillStyle = roofCol;
    gx.beginPath();
    gx.roundRect(x0, y0, w, h, 3);
    gx.fill();

    const across = w >= h;
    if (pal.roofStyle === 'flat' || pal.roofStyle === 'hull') {
        const inset = Math.min(w, h) * 0.12;
        gx.fillStyle = 'rgba(255,255,255,0.14)';
        gx.fillRect(x0 + inset, y0 + inset, w - inset * 2, h - inset * 2);
        gx.strokeStyle = ink;
        gx.lineWidth = Math.max(1.6, c * 0.02);
        gx.strokeRect(x0 + inset, y0 + inset, w - inset * 2, h - inset * 2);
    } else {
        // 瓦垄排线 + 屋脊线
        gx.save();
        gx.beginPath();
        gx.rect(x0, y0, w, h);
        gx.clip();
        if (across) {
            gx.fillStyle = 'rgba(0,0,0,0.12)';
            gx.fillRect(x0, y0 + h / 2, w, h / 2);
            gx.strokeStyle = inkRgba(pal, 0.26);
            gx.lineWidth = Math.max(1.1, c * 0.014);
            for (let tx = x0 + 8; tx < x0 + w; tx += Math.max(8, c * 0.18)) {
                gx.beginPath(); gx.moveTo(tx, y0); gx.lineTo(tx, y0 + h); gx.stroke();
            }
            gx.strokeStyle = ink;
            gx.lineWidth = Math.max(2.6, c * 0.035);
            gx.beginPath(); gx.moveTo(x0, y0 + h / 2); gx.lineTo(x0 + w, y0 + h / 2); gx.stroke();
        } else {
            gx.fillStyle = 'rgba(0,0,0,0.12)';
            gx.fillRect(x0 + w / 2, y0, w / 2, h);
            gx.strokeStyle = inkRgba(pal, 0.26);
            gx.lineWidth = Math.max(1.1, c * 0.014);
            for (let ty = y0 + 8; ty < y0 + h; ty += Math.max(8, c * 0.18)) {
                gx.beginPath(); gx.moveTo(x0, ty); gx.lineTo(x0 + w, ty); gx.stroke();
            }
            gx.strokeStyle = ink;
            gx.lineWidth = Math.max(2.6, c * 0.035);
            gx.beginPath(); gx.moveTo(x0 + w / 2, y0); gx.lineTo(x0 + w / 2, y0 + h); gx.stroke();
        }
        gx.restore();
    }

    gx.strokeStyle = ink;
    gx.lineWidth = Math.max(2.4, c * 0.032);
    gx.strokeRect(x0, y0, w, h);
    gx.restore();
}

// ── 门窗绘制（含单双开门扇弧线、推拉障子门、气闸门、拱门柱墩、双槛窗） ──
function buildDoors(checked, g, frame, layer = '') {
    const { derived: d, map } = checked;
    const out = [];
    const own = (x, y) => (x >= 0 && y >= 0 && x < g.W && y < g.H ? g.own[y * g.W + x] : -1);
    for (const o of d.openings) {
        if (o.layer !== layer || o.hidden || !o.edges.length) continue;
        const op = map.openings.find(q => q.id === o.id);
        const es = [...o.edges].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const a = [es[0][0], es[0][1]];
        const last = es[es.length - 1];
        const b = [last[2], last[3]];
        const horiz = a[1] === b[1];
        const [s1, s2] = horiz ? [own(a[0], a[1] - 1), own(a[0], a[1])] : [own(a[0] - 1, a[1]), own(a[0], a[1])];
        const first = op ? map.areas.findIndex(x => x.id === op.between[0]) : -1;
        const towardSecond = first >= 0 ? s2 === first || (s2 >= 0 && s1 !== first && s1 < 0) : s2 >= 0;
        const n = horiz ? [0, towardSecond ? 1 : -1] : [towardSecond ? 1 : -1, 0];
        const P = p => { const [x, y] = g.warp(p[0], p[1]); return [frame.x + x * frame.cell, frame.y + y * frame.cell]; };
        const hid = ai => ai >= 0 && g.areas[ai]?.hidden;
        out.push({
            id: o.id,
            type: o.type,
            state: o.state,
            p0: P(a),
            p1: P(b),
            n,
            seen: g.seen(s1) || g.seen(s2) || g.outside(s1) || g.outside(s2),
            outer: s1 < 0 || s2 < 0,
            under: ((g.outside(s1) || g.outside(s2)) && hid(s1) && hid(s2)) || roofedEdge(g, s1, s2),
        });
    }
    return out;
}

function drawDoor(gx, dr, c, wallW, pal) {
    const [x0, y0] = dr.p0;
    const [x1, y1] = dr.p1;
    const L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 1) return;
    const tx = (x1 - x0) / L, ty = (y1 - y0) / L;
    const [nx, ny] = dr.n;
    const col = dr.seen ? inkRgba(pal, 0.95) : graphiteRgba(pal, 0.6);
    const paperCol = paperRgba(pal, 1);
    const w = dr.outer ? wallW : wallW * 0.78;

    gx.save();
    gx.strokeStyle = col;
    gx.fillStyle = col;
    gx.lineCap = 'butt';
    gx.lineJoin = 'miter';

    const jamb = (x, y) => {
        gx.lineWidth = Math.max(2, w * 0.34);
        gx.beginPath();
        gx.moveTo(x - nx * w * 0.62, y - ny * w * 0.62);
        gx.lineTo(x + nx * w * 0.62, y + ny * w * 0.62);
        gx.stroke();
    };
    const block = (x, y, s) => gx.fillRect(x - s / 2, y - s / 2, s, s);
    const leafW = Math.max(2.4, w * 0.34);
    const leaf = (hx, hy, dir, len, ang, swing, dashed = false) => {
        const ax = tx * dir, ay = ty * dir;
        const ex = hx + (ax * Math.cos(ang) + nx * Math.sin(ang)) * len;
        const ey = hy + (ay * Math.cos(ang) + ny * Math.sin(ang)) * len;
        gx.lineWidth = leafW;
        gx.beginPath(); gx.moveTo(hx, hy); gx.lineTo(ex, ey); gx.stroke();
        if (swing) {
            gx.lineWidth = Math.max(1.3, c * 0.016);
            gx.setLineDash(dashed ? [c * 0.06, c * 0.05] : []);
            gx.globalAlpha = 0.72;
            const a0 = Math.atan2(ay, ax), a1 = Math.atan2(ey - hy, ex - hx);
            let d = a1 - a0;
            while (d > Math.PI) d -= TAU;
            while (d < -Math.PI) d += TAU;
            gx.beginPath(); gx.arc(hx, hy, len, a0, a0 + d, d < 0); gx.stroke();
            gx.setLineDash([]);
            gx.globalAlpha = 1;
        }
    };

    const shut = dr.state === 'closed' || dr.state === 'locked';
    const broken = dr.state === 'broken';

    switch (dr.type) {
        case 'sliding':
        case 'airlock': {
            jamb(x0, y0); jamb(x1, y1);
            const hw = w * 0.28;
            gx.fillStyle = dr.type === 'airlock' ? pal.windowGlass : paperCol;
            gx.beginPath();
            gx.moveTo(x0 + nx * hw, y0 + ny * hw); gx.lineTo(x1 + nx * hw, y1 + ny * hw);
            gx.lineTo(x1 - nx * hw, y1 - ny * hw); gx.lineTo(x0 - nx * hw, y0 - ny * hw);
            gx.closePath(); gx.fill();
            gx.lineWidth = Math.max(1.6, c * 0.018);
            gx.stroke();
            // 双轨错位门扇表现开启或闭合
            const span = shut ? L * 0.52 : L * 0.34;
            gx.lineWidth = Math.max(2.2, w * 0.26);
            gx.beginPath();
            gx.moveTo(x0 + nx * hw * 0.45, y0 + ny * hw * 0.45);
            gx.lineTo(x0 + tx * span + nx * hw * 0.45, y0 + ty * span + ny * hw * 0.45);
            gx.moveTo(x1 - nx * hw * 0.45, y1 - ny * hw * 0.45);
            gx.lineTo(x1 - tx * span - nx * hw * 0.45, y1 - ty * span - ny * hw * 0.45);
            gx.stroke();
            break;
        }
        case 'door':
        case 'double_door':
        case 'gate': {
            jamb(x0, y0); jamb(x1, y1);
            const two = dr.type !== 'door';
            if (dr.type === 'gate') { block(x0, y0, w * 1.45); block(x1, y1, w * 1.45); }
            if (shut) {
                gx.lineWidth = Math.max(1.6, c * 0.018);
                gx.fillStyle = paperCol;
                const hw = w * 0.22;
                gx.beginPath();
                gx.moveTo(x0 + nx * hw, y0 + ny * hw); gx.lineTo(x1 + nx * hw, y1 + ny * hw);
                gx.lineTo(x1 - nx * hw, y1 - ny * hw); gx.lineTo(x0 - nx * hw, y0 - ny * hw);
                gx.closePath(); gx.fill(); gx.stroke();
                if (two) {
                    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
                    gx.beginPath(); gx.moveTo(mx + nx * hw, my + ny * hw); gx.lineTo(mx - nx * hw, my - ny * hw); gx.stroke();
                }
                if (dr.state === 'locked') {
                    gx.fillStyle = pal.pencilColor || col;
                    const mx = (x0 + x1) / 2 + nx * w * 0.62, my = (y0 + y1) / 2 + ny * w * 0.62;
                    gx.beginPath(); gx.arc(mx, my, Math.max(2.6, c * 0.038), 0, TAU); gx.fill();
                }
            } else if (two) {
                leaf(x0, y0, 1, L / 2, broken ? 0.6 : Math.PI / 2, true, broken);
                leaf(x1, y1, -1, L / 2, broken ? 1.1 : Math.PI / 2, true, broken);
            } else {
                leaf(x0, y0, 1, L, broken ? 0.55 : Math.PI / 2, true, broken);
            }
            break;
        }
        case 'archway': {
            block(x0, y0, w * 1.42); block(x1, y1, w * 1.42);
            gx.lineWidth = Math.max(1.5, c * 0.018);
            gx.setLineDash([c * 0.08, c * 0.06]);
            gx.beginPath();
            gx.moveTo(x0 - nx * w * 0.3, y0 - ny * w * 0.3); gx.lineTo(x1 - nx * w * 0.3, y1 - ny * w * 0.3);
            gx.moveTo(x0 + nx * w * 0.3, y0 + ny * w * 0.3); gx.lineTo(x1 + nx * w * 0.3, y1 + ny * w * 0.3);
            gx.stroke();
            gx.setLineDash([]);
            break;
        }
        case 'window': {
            jamb(x0, y0); jamb(x1, y1);
            const hw = w * 0.42;
            gx.fillStyle = paperCol;
            gx.beginPath();
            gx.moveTo(x0 + nx * hw, y0 + ny * hw); gx.lineTo(x1 + nx * hw, y1 + ny * hw);
            gx.lineTo(x1 - nx * hw, y1 - ny * hw); gx.lineTo(x0 - nx * hw, y0 - ny * hw);
            gx.closePath(); gx.fill();
            gx.lineWidth = Math.max(1.6, c * 0.017);
            gx.beginPath();
            for (const k of [-hw, hw]) { gx.moveTo(x0 + nx * k, y0 + ny * k); gx.lineTo(x1 + nx * k, y1 + ny * k); }
            gx.stroke();
            gx.lineWidth = Math.max(1.1, c * 0.012);
            gx.beginPath(); gx.moveTo(x0, y0); gx.lineTo(x1, y1); gx.stroke();
            break;
        }
        case 'portcullis': {
            block(x0, y0, w * 1.3); block(x1, y1, w * 1.3);
            const n = Math.max(3, Math.round(L / (c * 0.18)));
            for (let i = 1; i < n; i++) {
                const t = i / n;
                gx.beginPath(); gx.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, Math.max(2, w * 0.2), 0, TAU); gx.fill();
            }
            break;
        }
        default: {
            const R = createRandom(Math.round(x0 * 7 + y0 * 13));
            gx.lineWidth = Math.max(2, w * 0.5);
            for (const [x, y, s] of [[x0, y0, 1], [x1, y1, -1]]) {
                gx.beginPath();
                gx.moveTo(x - nx * w * 0.5, y - ny * w * 0.5);
                for (let k = 1; k <= 4; k++) {
                    const t = k / 4;
                    gx.lineTo(
                        x + tx * s * w * (0.5 + R.next() * 0.7) - nx * w * 0.5 + nx * w * t,
                        y + ty * s * w * (0.5 + R.next() * 0.7) - ny * w * 0.5 + ny * w * t,
                    );
                }
                gx.stroke();
            }
        }
    }
    gx.restore();
}

// ── 家具落位与交叉排线落影（furnish + shadowOf） ──
function furnishFeatures(checked, g, frame, pal, doc, layer = '') {
    const out = [];
    const layerOf = id => checked.map.areas.find(a => a.id === id)?.layer;
    const order = t => (symbolInfo(t).overlay ? 0 : 1);
    const feats = (checked.map.features || [])
        .filter(x => !x.hidden && (layerOf(x.area) ?? layer) === layer)
        .filter(x => { const ai = checked.map.areas.findIndex(a => a.id === x.area); return ai < 0 || g.seen(ai); })
        .sort((a, b) => order(a.type) - order(b.type) || (Number(!Boolean(a.dressing)) - Number(!Boolean(b.dressing))) || a.at[1] - b.at[1] || a.at[0] - b.at[0]);

    for (const ft of feats) {
        const s = symbolInfo(ft.type);
        let rot = ROT[ft.facing] ?? 0;
        const [w, h] = ft.size;
        if ((rot === 90 || rot === 270) && s.size[0] !== s.size[1] && w !== h && (w > h) === (s.size[0] > s.size[1])) {
            rot -= 90;
        }
        const turned = rot === 90 || rot === 270;
        const [ow, oh] = turned ? [h, w] : [w, h];
        const rect = [frame.x + ft.at[0] * frame.cell, frame.y + ft.at[1] * frame.cell, w * frame.cell, h * frame.cell];

        if (PILES.has(ft.type) && ow * oh > 1.5) {
            const R = createRandom(ft.at[0] * 31 + ft.at[1] * 17 + 5);
            const pile = [];
            for (let py = 0; py < h; py++) {
                for (let px = 0; px < w; px++) {
                    const k = 0.84 + R.next() * 0.14;
                    const sp = getFeatureSprite(ft.type, 1, 1, frame.cell * k, pal, doc);
                    if (!sp) continue;
                    const jx = (R.next() - 0.5) * 0.32 * frame.cell;
                    const jy = (R.next() - 0.5) * 0.32 * frame.cell;
                    const cellRect = [
                        rect[0] + px * frame.cell + jx + (frame.cell * (1 - k)) / 2,
                        rect[1] + py * frame.cell + jy + (frame.cell * (1 - k)) / 2,
                        frame.cell * k,
                        frame.cell * k,
                    ];
                    pile.push({ f: ft, rect: cellRect, rot: ft.type === 'crate' ? rot + (R.next() - 0.5) * 45 : R.next() * 360, ...sp });
                }
            }
            pile.sort((p, q) => p.rect[1] - q.rect[1]);
            out.push(...pile);
            continue;
        }

        const sp = getFeatureSprite(ft.type, ow, oh, frame.cell, pal, doc);
        if (!sp) continue;
        out.push({ f: ft, rect, rot, ...sp });
    }
    return out;
}

function putPlaced(gx, img, p, dx = 0, dy = 0) {
    const [x, y, w, h] = p.rect;
    gx.save();
    gx.translate(x + w / 2 + dx, y + h / 2 + dy);
    gx.rotate((p.rot * Math.PI) / 180);
    gx.drawImage(img, -img.width / 2, -img.height / 2);
    gx.restore();
}

function drawPieceShadow(gx, p, c, pal, doc) {
    const s = symbolInfo(p.f.type);
    if (!s || (s.shadow[0] === 0 && s.shadow[1] === 0)) return;
    const hatch = getHatchPatternTile(pal, doc);
    if (!hatch) return;
    const off = s.shadow[0] * c;
    const [, , w, h] = p.rect;
    const m = Math.ceil(Math.max(p.mask.width, p.mask.height) / 2 + off * 2.5);
    const tmp = makeCanvas(m * 2, m * 2, doc);
    if (!tmp) return;
    const { c: sc, g: sg } = tmp;
    const local = { ...p, rect: [m - w / 2, m - h / 2, w, h] };
    putPlaced(sg, p.mask, local, off, off);
    sg.globalCompositeOperation = 'destination-out';
    putPlaced(sg, p.mask, local, 0, 0);
    sg.globalCompositeOperation = 'source-in';
    const pat = sg.createPattern(hatch, 'repeat');
    if (pat) {
        sg.fillStyle = pat;
        sg.fillRect(0, 0, m * 2, m * 2);
    }
    const [x, y] = p.rect;
    gx.save();
    gx.globalAlpha = (pal.scheme === 'dark' ? 0.55 : 0.62) * (p.f.dressing ? 0.78 : 1);
    gx.drawImage(sc, x + w / 2 - m, y + h / 2 - m);
    gx.restore();
}

// ── 光照：窗光斜射光束与炉火暖池 ──
function buildLits(checked, g, frame, regions, doors, timeBucket, layer = '') {
    const c = frame.cell;
    const X = x => frame.x + x * c;
    const Y = y => frame.y + y * c;
    const regionOf = ai => regions.find(r => r.ai === ai);
    const reach = ai => {
        const p = new Path2D();
        const a = g.areas[ai];
        for (const r of regions) {
            if (r.ai === ai || a.open_to.includes(g.areas[r.ai].id) || g.areas[r.ai].open_to.includes(a.id)) p.addPath(r.path);
        }
        return p;
    };
    const isNight = timeBucket === 'night' || timeBucket === 'minight';
    const SUN = [-0.88, -0.42];
    const FIRE = { hearth: 3.6, torch: 2.8, candle: 1.7, brazier: 2.9, campfire: 3.8, lamp: 2.8 };
    const lits = [];

    for (const li of checked.map.lights || []) {
        if (!li.lit) continue;
        const ai = checked.map.areas.findIndex(a => a.id === li.area && a.layer === layer);
        if (ai < 0 || !regionOf(ai) || g.outside(ai)) continue;
        const s = (g.seen(ai) ? 1 : 0.5) * (li.type === 'window_light' && isNight ? 0.35 : 1);
        const lx = X(li.at[0] + 0.5), ly = Y(li.at[1] + 0.5);
        const clip = reach(ai);
        if (li.type !== 'window_light') {
            lits.push({ clip, s, x: lx, y: ly, r: c * (FIRE[li.type] || 2.6), day: false });
            continue;
        }
        let best = null, bd = Infinity;
        for (const d of doors) {
            const open = d.type === 'window' || (d.outer && d.type !== 'secret_door' && d.state !== 'closed' && d.state !== 'locked');
            if (!open) continue;
            const dd = Math.hypot((d.p0[0] + d.p1[0]) / 2 - lx, (d.p0[1] + d.p1[1]) / 2 - ly);
            if (dd < bd) { bd = dd; best = d; }
        }
        if (!best || bd > c * 3) {
            lits.push({ clip, s, x: lx, y: ly, r: c * 2.3, day: true });
            continue;
        }
        const mx = (best.p0[0] + best.p1[0]) / 2, my = (best.p0[1] + best.p1[1]) / 2;
        const into = (lx - mx) * best.n[0] + (ly - my) * best.n[1] >= 0 ? best.n : [-best.n[0], -best.n[1]];
        const len = c * 3.4;
        const tl = Math.hypot(best.p1[0] - best.p0[0], best.p1[1] - best.p0[1]) || 1;
        const t = [(best.p1[0] - best.p0[0]) / tl, (best.p1[1] - best.p0[1]) / tl];
        const slant = (SUN[0] * t[0] + SUN[1] * t[1]) * len * 0.48;
        const end = (p, out, k = 1) => [p[0] + into[0] * len * k + t[0] * (slant * k + out), p[1] + into[1] * len * k + t[1] * (slant * k + out)];
        const path = new Path2D();
        path.moveTo(...best.p0); path.lineTo(...best.p1);
        path.lineTo(...end(best.p1, c * 0.34)); path.lineTo(...end(best.p0, -c * 0.34));
        path.closePath();
        const rays = [];
        const n = Math.max(3, Math.round(tl / (c * 0.32)));
        for (let i = 0; i < n; i++) {
            const u = (i + 0.5) / n;
            const p = [best.p0[0] + (best.p1[0] - best.p0[0]) * u, best.p0[1] + (best.p1[1] - best.p0[1]) * u];
            rays.push([p, end(p, (u - 0.5) * c * 0.65, 0.55 + ((i * 7) % 5) * 0.08)]);
        }
        lits.push({ clip, s, x: mx, y: my, r: len, day: true, shaft: { path, from: [mx, my], into, len, rays } });
    }
    return lits;
}

function fadeGrad(g, a, b, rgb, alpha) {
    const gr = g.createLinearGradient(a[0], a[1], b[0], b[1]);
    gr.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    gr.addColorStop(1, `rgba(${rgb}, 0)`);
    return gr;
}

function liftFloors(fx, lits) {
    for (const l of lits) {
        fx.save();
        fx.clip(l.clip, 'evenodd');
        fx.globalCompositeOperation = 'destination-out';
        if (l.shaft) {
            const { path, from, into, len } = l.shaft;
            fx.fillStyle = fadeGrad(fx, from, [from[0] + into[0] * len, from[1] + into[1] * len], '0, 0, 0', 0.36 * l.s);
            fx.fill(path);
        } else {
            const gr = fx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
            gr.addColorStop(0, `rgba(0, 0, 0, ${(l.day ? 0.26 : 0.38) * l.s})`);
            gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
            fx.fillStyle = gr;
            fx.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
        }
        fx.restore();
    }
}

function shineLights(gx, lits, c, pal) {
    for (const l of lits) {
        gx.save();
        gx.clip(l.clip, 'evenodd');
        if (l.shaft) {
            const { path, from, into, len, rays } = l.shaft;
            const far = [from[0] + into[0] * len, from[1] + into[1] * len];
            gx.globalCompositeOperation = 'screen';
            gx.fillStyle = fadeGrad(gx, from, far, pal.lightSun, 0.34 * l.s);
            gx.fill(path);
            gx.lineCap = 'round';
            gx.lineWidth = Math.max(2.2, c * 0.024);
            for (const [a, b] of rays) {
                gx.strokeStyle = fadeGrad(gx, a, b, pal.lightSun, 0.42 * l.s);
                gx.beginPath(); gx.moveTo(...a); gx.lineTo(...b); gx.stroke();
            }
        } else {
            const tint = l.day ? pal.lightSun : pal.lightWarm;
            if (pal.scheme !== 'dark') {
                gx.globalCompositeOperation = 'multiply';
                const t = gx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
                t.addColorStop(0, `rgba(${tint}, ${(l.day ? 0.16 : 0.45) * l.s})`);
                t.addColorStop(0.5, `rgba(${tint}, ${(l.day ? 0.06 : 0.2) * l.s})`);
                t.addColorStop(1, `rgba(${tint}, 0)`);
                gx.fillStyle = t;
                gx.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
            }
            gx.globalCompositeOperation = 'screen';
            const b = gx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * (l.day ? 0.58 : 0.42));
            b.addColorStop(0, `rgba(${tint}, ${(l.day ? 0.2 : 0.32) * l.s})`);
            b.addColorStop(1, `rgba(${tint}, 0)`);
            gx.fillStyle = b;
            gx.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
        }
        gx.restore();
    }
}

// ── 512×512 积分图避障排字器（Places Summed-Area-Table） ──
const CMX = 512;
const CMY = 384;
const CSX = SCENE_CANVAS_WIDTH / CMX;
const CSY = SCENE_CANVAS_HEIGHT / CMY;
const COST = { furniture: 6, wall: 110, door: 28, hatch: 10, actor: 340, letters: 440 };

class PlacesMap {
    constructor() {
        this.base = new Float32Array(CMX * CMY);
        this.sat = null;
    }
    addCanvas(src, weight) {
        if (!src) return;
        const d = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, CMX, CMY).data;
        for (let i = 0; i < CMX * CMY; i++) this.base[i] += (d[i * 4 + 3] / 255) * weight;
        this.sat = null;
    }
    addRect(x0, y0, x1, y1, weight) {
        const a = Math.max(0, Math.floor(x0 / CSX)), b = Math.min(CMX, Math.ceil(x1 / CSX));
        const c = Math.max(0, Math.floor(y0 / CSY)), d = Math.min(CMY, Math.ceil(y1 / CSY));
        for (let y = c; y < d; y++) for (let x = a; x < b; x++) this.base[y * CMX + x] += weight;
        this.sat = null;
    }
    static buildTable(src) {
        const K = CMX + 1;
        const s = new Float64Array(K * (CMY + 1));
        for (let y = 0; y < CMY; y++) {
            let row = 0;
            for (let x = 0; x < CMX; x++) {
                row += src[y * CMX + x];
                s[(y + 1) * K + x + 1] = s[y * K + x + 1] + row;
            }
        }
        return s;
    }
    static querySum(s, x0, y0, x1, y1) {
        const a = Math.max(0, Math.min(CMX, Math.floor(x0 / CSX))), b = Math.max(0, Math.min(CMX, Math.ceil(x1 / CSX)));
        const c = Math.max(0, Math.min(CMY, Math.floor(y0 / CSY))), d = Math.max(0, Math.min(CMY, Math.ceil(y1 / CSY)));
        if (b <= a || d <= c) return 0;
        const K = CMX + 1;
        return s[d * K + b] - s[c * K + b] - s[d * K + a] + s[c * K + a];
    }
    cost(x0, y0, x1, y1) {
        if (!this.sat) this.sat = PlacesMap.buildTable(this.base);
        const off = x0 < MARGIN || y0 < MARGIN || x1 > SCENE_CANVAS_WIDTH - MARGIN || y1 > SCENE_CANVAS_HEIGHT - MARGIN ? 1e6 : 0;
        return PlacesMap.querySum(this.sat, x0, y0, x1, y1) + off;
    }
}

function makeCostCanvas(doc, drawFn) {
    const off = makeCanvas(CMX, CMY, doc);
    if (!off) return null;
    off.g.scale(1 / CSX, 1 / CSY);
    drawFn(off.g);
    return off.c;
}

function makeCoverage(doc, drawFn) {
    const c = makeCostCanvas(doc, drawFn);
    if (!c) return null;
    const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, CMX, CMY).data;
    const a = new Float32Array(CMX * CMY);
    for (let i = 0; i < CMX * CMY; i++) a[i] = d[i * 4 + 3] / 255;
    return PlacesMap.buildTable(a);
}

function textSettings(text, allowSplit, allowVertical) {
    const chars = [...text];
    const out = [{ lines: [text], vertical: false }];
    if (allowVertical && chars.length >= 2 && chars.length <= 6 && !text.includes('·')) {
        out.push({ lines: [text], vertical: true });
    }
    if (allowSplit && chars.length >= 4) {
        const dot = text.indexOf('·');
        if (dot > 0) out.push({ lines: [text.slice(0, dot).trim(), text.slice(dot + 1).trim()], vertical: false });
        else {
            const h = Math.ceil(chars.length / 2);
            out.push({ lines: [chars.slice(0, h).join(''), chars.slice(h).join('')], vertical: false });
        }
    }
    return out;
}

function measureSetting(gx, fontTpl, spacing, s, size) {
    gx.font = fontTpl.replace('SIZE', String(Math.round(size)));
    if (s.vertical) {
        const n = [...s.lines[0]].length;
        return [size * 1.12, n * size * (1 + spacing) - size * spacing];
    }
    const widths = s.lines.map(l => gx.measureText(l).width + Math.max(0, [...l].length - 1) * size * spacing);
    return [Math.max(...widths), s.lines.length * size * 1.18 - size * 0.18];
}

function findBestLabelSpot(gx, P, spec, ss, region, pref, on = {}) {
    let best = null;
    const step = 12;
    const r0 = Math.max(MARGIN + 20, Math.min(SCENE_CANVAS_WIDTH - MARGIN - 20, region[0]));
    const r2 = Math.max(r0, Math.min(SCENE_CANVAS_WIDTH - MARGIN - 20, region[2]));
    const r1 = Math.max(MARGIN + 20, Math.min(SCENE_CANVAS_HEIGHT - MARGIN - 20, region[1]));
    const r3 = Math.max(r1, Math.min(SCENE_CANVAS_HEIGHT - MARGIN - 20, region[3]));

    for (const scale of [1, 0.88, 0.78]) {
        const size = spec.size * scale;
        for (const s of ss) {
            const [w, h] = measureSetting(gx, spec.font, spec.spacing, s, size);
            for (let cy = r1; cy <= r3; cy += step) {
                for (let cx = r0; cx <= r2; cx += step) {
                    const box = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
                    const area = Math.max(1, ((box[2] - box[0]) * (box[3] - box[1])) / (CSX * CSY));
                    let cost = (P.cost(...box) / area) * 10 * (on.wayK ?? 1);
                    const mine = on.own ? PlacesMap.querySum(on.own, ...box) : 0;
                    if (on.own) cost += (Math.max(0, area - mine) / area) * (on.ownW ?? 60) * 10;
                    if (on.floors) {
                        const fl = PlacesMap.querySum(on.floors, ...box);
                        cost += (Math.max(0, fl - mine) / area) * (on.othersW ?? 25) * 10;
                        if (on.blankW) cost += (Math.max(0, area - fl) / area) * on.blankW * 10;
                    }
                    if (on.near) {
                        const [nx0, ny0, nx1, ny1] = on.near;
                        cost += Math.hypot(Math.max(0, nx0 - box[2], box[0] - nx1), Math.max(0, ny0 - box[3], box[1] - ny1)) * (on.nearW ?? 0.06);
                    }
                    cost += Math.hypot(cx - pref[0], cy - pref[1]) * (on.prefW ?? 0.025) + (1 - scale) * 32 + (s.vertical ? 5 : 0) + (s.lines.length > 1 ? 6 : 0);
                    if (!best || cost < best.cost) best = { box, size, s, cost };
                }
            }
        }
        if (best && best.cost < 9) break;
    }
    return best;
}

function drawScrapedLeader(gx, fromBox, toBox, c, pal) {
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const mid = [(fromBox[0] + fromBox[2]) / 2, (fromBox[1] + fromBox[3]) / 2];
    const inset = Math.min(c * 0.18, (toBox[2] - toBox[0]) / 2, (toBox[3] - toBox[1]) / 2);
    const e = [clamp(mid[0], toBox[0] + inset, toBox[2] - inset), clamp(mid[1], toBox[1] + inset, toBox[3] - inset)];
    const s = [clamp(e[0], fromBox[0] - 5, fromBox[2] + 5), clamp(e[1], fromBox[1] - 5, fromBox[3] + 5)];
    if (Math.hypot(e[0] - s[0], e[1] - s[1]) < 6) return;
    gx.save();
    const w = Math.max(2.6, c * 0.028);
    gx.lineCap = 'round';
    gx.strokeStyle = paperRgba(pal, 0.84);
    gx.lineWidth = w * 2.5;
    gx.beginPath(); gx.moveTo(...s); gx.lineTo(...e); gx.stroke();
    gx.fillStyle = paperRgba(pal, 0.88);
    gx.beginPath(); gx.arc(e[0], e[1], Math.max(5.5, c * 0.062), 0, TAU); gx.fill();

    gx.strokeStyle = inkRgba(pal, 0.9);
    gx.fillStyle = inkRgba(pal, 0.94);
    gx.lineWidth = w;
    gx.beginPath(); gx.moveTo(...s); gx.lineTo(...e); gx.stroke();
    gx.beginPath(); gx.arc(e[0], e[1], Math.max(3.8, c * 0.044), 0, TAU); gx.fill();
    gx.restore();
}

function inkLettering(gx, spec, spot, pal, rotDeg = 0) {
    if (!spot) return;
    const { box, size, s } = spot;
    gx.save();
    gx.font = spec.font.replace('SIZE', String(Math.round(size)));
    gx.textBaseline = 'middle';
    gx.textAlign = 'center';
    gx.lineJoin = 'round';
    const cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
    gx.translate(cx, cy);
    if (rotDeg) gx.rotate((rotDeg * Math.PI) / 180);

    const drawLineText = (t, x, y) => {
        if (spec.halo > 0) {
            gx.strokeStyle = paperRgba(pal, spec.halo);
            gx.lineWidth = Math.max(4, size * 0.22);
            gx.strokeText(t, x, y);
        }
        gx.fillStyle = spec.ink;
        gx.fillText(t, x, y);
    };

    if (s.vertical) {
        const chars = [...s.lines[0]];
        const pitch = size * (1 + spec.spacing);
        chars.forEach((ch, i) => drawLineText(ch, 0, -((chars.length - 1) * pitch) / 2 + i * pitch));
    } else {
        const lh = size * 1.18;
        s.lines.forEach((line, i) => drawLineText(line, 0, -((s.lines.length - 1) * lh) / 2 + i * lh));
    }
    gx.restore();
}

function paintCanvasLettering(gx, checked, g, frame, regions, placed, runs, doors, hatchCanvas, actors, pal, layers, doc, layer = '') {
    const c = frame.cell;
    const X = x => frame.x + x * c;
    const Y = y => frame.y + y * c;
    const P = new PlacesMap();

    // 登记障碍物权重：大件家具、墙体、门弧、排线、在场角色圆章
    for (const p of placed) {
        const wgt = p.f.type === 'rug' || p.f.type === 'crosswalk' || p.f.type === 'magic_circle' ? 0.5
            : Math.min(8, Math.max(1, p.f.size[0] * p.f.size[1] * 1.6));
        P.addRect(p.rect[0], p.rect[1], p.rect[0] + p.rect[2], p.rect[1] + p.rect[3], COST.furniture * wgt);
    }
    P.addCanvas(makeCostCanvas(doc, cg => {
        cg.strokeStyle = '#000';
        cg.lineWidth = Math.max(18, c * 0.24);
        cg.lineCap = 'round';
        for (const r of runs) {
            const pts = walkLine(g, r.pts, false);
            cg.beginPath();
            pts.forEach(([x, y], i) => (i ? cg.lineTo(X(x), Y(y)) : cg.moveTo(X(x), Y(y))));
            cg.stroke();
        }
    }), COST.wall);

    for (const d of doors) {
        const mx = (d.p0[0] + d.p1[0]) / 2, my = (d.p0[1] + d.p1[1]) / 2;
        P.addRect(mx - c * 0.65, my - c * 0.65, mx + c * 0.65, my + c * 0.65, COST.door);
    }
    if (hatchCanvas) {
        P.addCanvas(makeCostCanvas(doc, cg => cg.drawImage(hatchCanvas, 0, 0)), COST.hatch);
    }
    for (const actor of actors || []) {
        const ax = X(actor.x), ay = Y(actor.y);
        P.addRect(ax - c * 0.65, ay - c * 0.85, ax + c * 0.65, ay + c * 0.85, COST.actor);
    }
    // 避开左上 HUD 铭牌与角色列常驻角落
    P.addRect(0, 0, 420, 560, 120);

    const floorsCov = makeCoverage(doc, cg => {
        cg.fillStyle = '#000';
        for (const r of regions) cg.fill(r.path, 'evenodd');
    });
    const ownCovCache = new Map();
    const ownOf = ai => {
        if (ownCovCache.has(ai)) return ownCovCache.get(ai);
        const r = regions.find(rg => rg.ai === ai);
        const cov = r ? makeCoverage(doc, cg => { cg.fillStyle = '#000'; cg.fill(r.path, 'evenodd'); }) : null;
        ownCovCache.set(ai, cov);
        return cov;
    };

    const inkedTasks = [];
    const gap = Math.max(16, c * 0.2);
    const keepClear = (box, pad = gap) => P.addRect(box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad, COST.letters);

    // 1. 区域名称（手写楷体 + 纸色清晕）
    if (layers.landmarks !== false) {
        const named = g.areas
            .map((a, ai) => ({ a, ai, r: regions.find(rg => rg.ai === ai) }))
            .filter(x => x.a.label !== false && x.r && x.a.name && (g.seen(x.ai) || g.outside(x.ai)))
            .sort((p, q) => ((q.r.box[2] - q.r.box[0]) * (q.r.box[3] - q.r.box[1])) - ((p.r.box[2] - p.r.box[0]) * (p.r.box[3] - p.r.box[1])));

        for (const { a, ai, r } of named) {
            let sx = 0, sy = 0, n = 0;
            for (let y = 0; y < g.H; y++) {
                for (let x = 0; x < g.W; x++) {
                    if (g.own[y * g.W + x] === ai) { sx += x + 0.5; sy += y + 0.5; n++; }
                }
            }
            if (!n) continue;
            const [bx0, by0, bx1, by1] = r.box;
            const tall = (by1 - by0) > (bx1 - bx0) * 1.9 && (bx1 - bx0) < 3.2;
            const baseSize = Math.max(24, Math.min(36, c * 0.31));
            const spec = {
                text: a.name,
                font: `600 SIZEpx ${HAND_FONT}`,
                spacing: 0.1,
                ink: inkRgba(pal, 0.94),
                halo: g.outside(ai) ? 0.92 : 0.82,
                size: baseSize,
            };
            const ss = textSettings(a.name, true, tall);
            const spot = findBestLabelSpot(
                gx, P, spec, ss,
                [X(bx0 - 1.2), Y(by0 - 1.2), X(bx1 + 1.2), Y(by1 + 1.2)],
                [X(sx / n), Y(sy / n)],
                { own: ownOf(ai), ownW: 70, floors: floorsCov, othersW: 30, blankW: 85 },
            );
            if (spot) {
                inkedTasks.push(() => inkLettering(gx, spec, spot, pal, 0));
                keepClear(spot.box, gap);
            }
        }
    }

    // 2. 主持朱批红铅笔短注（微倾 ±3°）
    if (layers.notes !== false) {
        const R = createRandom(733);
        for (const nt of checked.map.notes || []) {
            if (nt.hidden || !nt.text) continue;
            const ai = checked.map.areas.findIndex(a => a.id === nt.area);
            if (ai >= 0 && checked.map.areas[ai].layer !== layer) continue;
            const cx = X(nt.at[0] + 0.5), cy = Y(nt.at[1] + 0.5);
            const spec = {
                text: nt.text,
                font: `600 SIZEpx ${HAND_FONT}`,
                spacing: 0.04,
                ink: pal.pencilColor || 'rgba(172, 38, 50, 0.92)',
                halo: 0.72,
                size: Math.max(21, Math.min(29, c * 0.25)),
            };
            const ss = textSettings(nt.text, true, false);
            const spot = findBestLabelSpot(
                gx, P, spec, ss,
                [cx - c * 3.8, cy - c * 2.8, cx + c * 3.8, cy + c * 2.8],
                [cx, cy],
                { own: ai >= 0 ? ownOf(ai) : null, ownW: 48, floors: floorsCov, othersW: 20, blankW: 45, wayK: 5 },
            );
            if (spot) {
                const cellBox = [X(nt.at[0]), Y(nt.at[1]), X(nt.at[0] + 1), Y(nt.at[1] + 1)];
                const gapDist = Math.hypot(
                    Math.max(0, cellBox[0] - spot.box[2], spot.box[0] - cellBox[2]),
                    Math.max(0, cellBox[1] - spot.box[3], spot.box[1] - cellBox[3]),
                );
                if (gapDist > c * 1.15) drawScrapedLeader(gx, spot.box, cellBox, c, pal);
                const tilt = (R.next() - 0.5) * 6;
                inkedTasks.push(() => inkLettering(gx, spec, spot, pal, tilt));
                keepClear(spot.box, gap);
            }
        }
    }

    // 3. 重点构件标签与刮白圆点引线
    if (layers.objects !== false) {
        const said = new Set();
        for (const p of placed) {
            if (p.f.dressing) continue;
            const t = p.f.label;
            if (!t || said.has(t) || t === FEATURE_NAMES[p.f.type]) continue;
            if ((checked.map.notes || []).some(nt => !nt.hidden && nt.text.includes(t))) continue;
            said.add(t);
            const ft = p.f;
            const fx0 = X(ft.at[0]), fy0 = Y(ft.at[1]), fx1 = X(ft.at[0] + ft.size[0]), fy1 = Y(ft.at[1] + ft.size[1]);
            const mx = (fx0 + fx1) / 2, my = (fy0 + fy1) / 2;
            const front = { s: [mx, fy1 + c * 0.42], n: [mx, fy0 - c * 0.42], e: [fx1 + c * 0.48, my], w: [fx0 - c * 0.48, my] };
            const ai = checked.map.areas.findIndex(a => a.id === ft.area);
            const spec = {
                text: t,
                font: `500 SIZEpx ${HAND_FONT}`,
                spacing: 0.05,
                ink: inkRgba(pal, 0.9),
                halo: 0.84,
                size: Math.max(19, Math.min(26, c * 0.22)),
            };
            const ss = textSettings(t, false, false);
            const spot = findBestLabelSpot(
                gx, P, spec, ss,
                [fx0 - c * 2.4, fy0 - c * 2.0, fx1 + c * 2.4, fy1 + c * 2.2],
                front[ft.facing] || front.s,
                { own: ai >= 0 ? ownOf(ai) : null, ownW: 65, floors: floorsCov, othersW: 28, blankW: 60, near: [fx0, fy0, fx1, fy1], nearW: 0.07 },
            );
            if (spot) {
                const featBox = [fx0, fy0, fx1, fy1];
                const gapDist = Math.hypot(
                    Math.max(0, featBox[0] - spot.box[2], spot.box[0] - featBox[2]),
                    Math.max(0, featBox[1] - spot.box[3], spot.box[1] - featBox[3]),
                );
                if (gapDist > c * 0.28) drawScrapedLeader(gx, spot.box, featBox, c, pal);
                inkedTasks.push(() => inkLettering(gx, spec, spot, pal, 0));
                keepClear(spot.box, gap * 1.2);
            }
        }
    }

    for (const runTask of inkedTasks) runTask();
}

// ── 未勘绘场所专属：四方世界式羊皮速写纸（Sketch Sheet） ──
export function paintSketchMap(canvases, { worldview = 'modern', title = '未名之地', subtitle = '', statusNote = '待勘绘', actors = [] } = {}) {
    const pal = getSceneWorldviewTheme(worldview);
    const frame = sceneMapFrame({ columns: 18, rows: 12 });
    const doc = canvases.terrain?.ownerDocument || null;

    for (const c of Object.values(canvases)) {
        if (!c) continue;
        c.width = frame.width;
        c.height = frame.height;
    }

    const tCtx = canvases.terrain?.getContext?.('2d');
    if (!tCtx) return frame;
    paintSheetPaper(tCtx, frame.width, frame.height, pal, doc);

    // 速写中心淡罗盘星纹与站位草圈
    tCtx.save();
    tCtx.strokeStyle = graphiteRgba(pal, 0.26);
    tCtx.lineWidth = 2;
    tCtx.setLineDash([8, 10]);
    tCtx.beginPath();
    tCtx.arc(frame.width / 2, frame.height / 2, frame.cell * 3.4, 0, TAU);
    tCtx.stroke();
    tCtx.setLineDash([]);
    for (const a of actors) {
        const ax = frame.x + a.x * frame.cell, ay = frame.y + a.y * frame.cell;
        tCtx.strokeStyle = graphiteRgba(pal, 0.42);
        tCtx.lineWidth = 2.2;
        tCtx.beginPath(); tCtx.arc(ax, ay, frame.cell * 0.36, 0, TAU); tCtx.stroke();
    }
    tCtx.restore();

    const lCtx = canvases.lighting.getContext('2d');
    lCtx.save();
    lCtx.font = `600 44px ${PRINT_FONT}`;
    lCtx.fillStyle = inkRgba(pal, 0.85);
    lCtx.textAlign = 'center';
    lCtx.fillText(title, frame.width / 2, frame.height * 0.28);
    if (subtitle) {
        lCtx.font = `400 26px ${HAND_FONT}`;
        lCtx.fillStyle = inkRgba(pal, 0.58);
        lCtx.fillText(subtitle, frame.width / 2, frame.height * 0.28 + 48);
    }
    // 右下微倾红铅笔批注
    lCtx.translate(frame.width * 0.66, frame.height * 0.72);
    lCtx.rotate((-3.5 * Math.PI) / 180);
    lCtx.font = `600 32px ${HAND_FONT}`;
    lCtx.fillStyle = pal.pencilColor || 'rgba(172, 38, 50, 0.9)';
    lCtx.fillText(statusNote, 0, 0);
    lCtx.restore();

    return frame;
}

// ── 主入口：完整绘制五层近景平面图 ──
export function paintSceneMap(canvases, layout, {
    time = '',
    salt = 0,
    worldview = 'modern',
    layers = { landmarks: true, objects: true, notes: true, actors: true, grid: false },
    actors = [],
    activeLayer = '',
} = {}) {
    const pal = getSceneWorldviewTheme(worldview || layout?.worldview || 'modern');
    const doc = canvases.terrain?.ownerDocument || null;

    const checked = layout?.sceneMap || ensureCheckedSceneMap(layout, { placeName: layout?.name || '当前场所', fillMissingRoster: true });
    const frame = sceneMapFrame(checked || layout);

    for (const canvas of Object.values(canvases)) {
        if (!canvas) continue;
        canvas.width = frame.width;
        canvas.height = frame.height;
    }

    if (!checked || !checked.derived) {
        return paintSketchMap(canvases, { worldview: pal.id, title: layout?.name || '当前场所', actors });
    }

    const terrainCtx = canvases.terrain?.getContext?.('2d');
    if (!terrainCtx || typeof Path2D === 'undefined') return frame;

    const layer = (activeLayer && checked.derived.layers.includes(activeLayer))
        ? activeLayer
        : (checked.derived.layers[0] || '');
    const g = buildGroundTopology(checked, layer);
    const c = frame.cell;
    const regions = buildRegions(g, frame);
    const seenRegions = regions.filter(r => g.seen(r.ai));
    const wallW = Math.max(12, Math.min(24, c * 0.19));
    const X = x => frame.x + x * c;
    const Y = y => frame.y + y * c;

    // 1. 纸张纹理与双线图框
    paintSheetPaper(terrainCtx, frame.width, frame.height, pal, doc);

    // 2. 水彩地面层（FL）：不均匀沉淀（blotchField）+ 墙根水渍浓边 + 钢笔材质纹理
    const flOff = makeCanvas(frame.width, frame.height, doc);
    const txOff = makeCanvas(frame.width, frame.height, doc);
    const blot = getBlotchField(doc);
    const doors = buildDoors(checked, g, frame, layer);
    const lits = buildLits(checked, g, frame, regions, doors, time, layer);
    const { runs, outerEdges, special, edges } = buildWallRuns(checked, g, layer);
    const placed = furnishFeatures(checked, g, frame, pal, doc, layer);

    if (flOff && txOff) {
        const fx = flOff.g;
        const tx = txOff.g;
        for (const r of seenRegions) {
            const a = g.areas[r.ai];
            const w = resolveWash(pal, a.floor);
            const along = (r.box[2] - r.box[0]) >= (r.box[3] - r.box[1]) ? 'x' : 'y';

            tx.globalCompositeOperation = 'source-over';
            tx.clearRect(0, 0, frame.width, frame.height);
            tx.fillStyle = `rgb(${w.rgb.join(',')})`;
            tx.fill(r.path, 'evenodd');
            if (blot) {
                tx.globalCompositeOperation = 'destination-in';
                tx.drawImage(blot, 0, 0, frame.width, frame.height);
            }
            tx.globalCompositeOperation = 'source-over';

            fx.save();
            fx.globalAlpha = w.a;
            fx.drawImage(txOff.c, 0, 0);
            fx.restore();

            // 水彩干燥边缘沉淀浓圈 + 钢笔地面肌理
            fx.save();
            fx.clip(r.path, 'evenodd');
            fx.strokeStyle = pal.scheme === 'dark'
                ? `rgba(${w.rgb.map(v => Math.min(255, Math.round(v * 1.35))).join(',')}, 0.45)`
                : `rgba(${w.rgb.map(v => Math.round(v * 0.78)).join(',')}, ${(w.a * 0.72).toFixed(2)})`;
            fx.lineWidth = c * 0.14;
            fx.stroke(r.path);
            drawFloorPenTexture(fx, frame, r, a.floor, along, pal, 101 + r.ai * 13 + salt * 7);
            fx.restore();
        }

        // 默认极淡 5 尺底格（贴合四方世界手绘图纸质感）
        if (seenRegions.length) {
            fx.save();
            const allSeen = new Path2D();
            for (const r of seenRegions) allSeen.addPath(r.path);
            fx.clip(allSeen, 'evenodd');
            fx.strokeStyle = inkRgba(pal, checked.map.place?.cover === 'outdoor' ? 0.08 : 0.18);
            fx.lineWidth = Math.max(1.4, c * 0.018);
            gxGridPath(fx, g, X, Y);
            fx.restore();
        }

        liftFloors(fx, lits);

        // 擦空非地毯家具剪影下方的地板纹理与网格线，防止地板线穿透桌床柜台！
        if (layers.objects !== false) {
            fx.save();
            fx.globalCompositeOperation = 'destination-out';
            for (const p of placed) {
                if (!symbolInfo(p.f.type).overlay) putPlaced(fx, p.mask, p);
            }
            fx.restore();
        }

        terrainCtx.save();
        terrainCtx.globalCompositeOperation = pal.scheme === 'dark' ? 'source-over' : 'multiply';
        terrainCtx.drawImage(flOff.c, 0, 0);
        terrainCtx.restore();
    }

    // 3. 外墙簇状平行排线 + 室外坡屋顶 + 台坎水岸 + 探索边界虚线
    const hatchCanvas = buildHatchLayer(checked, g, frame, outerEdges, regions, wallW, pal, doc);
    if (hatchCanvas) terrainCtx.drawImage(hatchCanvas, 0, 0);

    for (const r of regions) {
        if (g.outside(r.ai)) drawOutsideRoof(terrainCtx, frame, r, pal);
    }

    const { ledges, keys: ledgeKeys } = buildLedges(g, edges);
    drawLedges(terrainCtx, g, frame, ledges, wallW, pal);

    // 已见与未见交界处的石墨铅笔虚线
    const opened = new Set();
    for (const o of checked.derived.openings) {
        if (o.layer === layer) {
            for (const [ax, ay, bx, by] of o.edges) {
                opened.add(ay === by ? `h,${Math.min(ax, bx)},${ay}` : `v,${ax},${Math.min(ay, by)}`);
            }
        }
    }
    terrainCtx.save();
    terrainCtx.strokeStyle = graphiteRgba(pal, 0.55);
    terrainCtx.lineWidth = Math.max(1.6, c * 0.018);
    terrainCtx.setLineDash([c * 0.05, c * 0.07]);
    terrainCtx.beginPath();
    for (let y = 0; y < g.H; y++) {
        for (let x = 0; x < g.W; x++) {
            const a = g.own[y * g.W + x];
            if (a < 0) continue;
            for (const [dx, dy] of [[1, 0], [0, 1]]) {
                const nx = x + dx, ny = y + dy;
                if (nx >= g.W || ny >= g.H) continue;
                const b = g.own[ny * g.W + nx];
                if (b < 0 || g.seen(a) === g.seen(b) || g.outside(a) || g.outside(b)) continue;
                const key = dx ? `v,${nx},${y}` : `h,${x},${ny}`;
                if (edges.has(key) || ledgeKeys.has(key) || opened.has(key)) continue;
                walkLine(g, dx ? [[nx, y], [nx, y + 1]] : [[x, ny], [x + 1, ny]], false)
                    .forEach(([px, py], i) => (i ? terrainCtx.lineTo(X(px), Y(py)) : terrainCtx.moveTo(X(px), Y(py))));
            }
        }
    }
    terrainCtx.stroke();
    terrainCtx.restore();

    // 4. 战术网格增强层（用户点亮「网格」开关时叠加清晰刻度线与主轴）
    const gridCtx = canvases.grid.getContext('2d');
    if (seenRegions.length) {
        gridCtx.save();
        const allSeen = new Path2D();
        for (const r of seenRegions) allSeen.addPath(r.path);
        gridCtx.clip(allSeen, 'evenodd');
        gridCtx.strokeStyle = inkRgba(pal, 0.28);
        gridCtx.lineWidth = 1.6;
        gxGridPath(gridCtx, g, X, Y);
        gridCtx.restore();
    }

    // 5. 物件层：东南交叉排线阴影 -> 接触暗边 -> 铁胆水彩构件本体
    const objCtx = canvases.objects.getContext('2d');
    for (const p of placed) {
        drawPieceShadow(objCtx, p, c, pal, doc);
    }
    if (placed.length) {
        const rimOff = makeCanvas(frame.width, frame.height, doc);
        if (rimOff) {
            for (const p of placed) {
                if (!symbolInfo(p.f.type).overlay) putPlaced(rimOff.g, p.mask, p, c * 0.022, c * 0.034);
            }
            rimOff.g.globalCompositeOperation = 'source-in';
            rimOff.g.fillStyle = pal.scheme === 'dark' ? 'rgb(4, 10, 20)' : 'rgb(44, 28, 16)';
            rimOff.g.fillRect(0, 0, frame.width, frame.height);
            objCtx.save();
            objCtx.globalAlpha = 0.52;
            objCtx.drawImage(rimOff.c, 0, 0);
            objCtx.restore();
        }
    }
    for (const p of placed) {
        if (p.f.dressing) {
            objCtx.save();
            objCtx.globalAlpha = 0.84;
            putPlaced(objCtx, p.art, p);
            objCtx.restore();
        } else {
            putPlaced(objCtx, p.art, p);
        }
    }

    // 6. 墙体与门窗层：未探索暗房双遍石墨铅笔线 + 已见房间铁胆墨水粗墙 + 独立围栏岩崖 + 门窗
    const wallCtx = canvases.walls.getContext('2d');
    wallCtx.save();
    wallCtx.lineCap = 'round';
    wallCtx.lineJoin = 'round';

    // 未见暗房轮廓
    wallCtx.strokeStyle = graphiteRgba(pal, 0.3);
    wallCtx.lineWidth = Math.max(1.8, c * 0.02);
    for (const r of regions) {
        if (!g.seen(r.ai) && !g.outside(r.ai)) wallCtx.stroke(r.path);
    }

    for (const pass of ['pencil', 'ink']) {
        for (const r of runs) {
            if (r.style !== pass) continue;
            const pts = walkLine(g, r.pts, false);
            const trace = () => {
                wallCtx.beginPath();
                pts.forEach(([x, y], i) => (i ? wallCtx.lineTo(X(x), Y(y)) : wallCtx.moveTo(X(x), Y(y))));
            };
            if (pass === 'pencil') {
                wallCtx.strokeStyle = graphiteRgba(pal, 0.44);
                wallCtx.lineWidth = Math.max(2.4, c * 0.028);
                trace(); wallCtx.stroke();
                wallCtx.save();
                wallCtx.translate(c * 0.015, c * 0.013);
                wallCtx.strokeStyle = graphiteRgba(pal, 0.25);
                wallCtx.lineWidth = Math.max(1.5, c * 0.018);
                trace(); wallCtx.stroke();
                wallCtx.restore();
            } else {
                wallCtx.strokeStyle = inkRgba(pal, 0.96);
                wallCtx.lineWidth = r.outer ? wallW : wallW * 0.78;
                trace(); wallCtx.stroke();
                if (pal.scheme === 'dark') {
                    wallCtx.strokeStyle = pal.wallRim;
                    wallCtx.lineWidth = Math.max(1.6, wallW * 0.16);
                    trace(); wallCtx.stroke();
                }
            }
        }
    }

    for (const s of special) {
        const pts = walkLine(g, s.line, false);
        wallCtx.strokeStyle = inkRgba(pal, 0.92);
        if (s.kind === 'fence') {
            wallCtx.lineWidth = Math.max(3, c * 0.042);
            wallCtx.beginPath();
            pts.forEach(([x, y], i) => (i ? wallCtx.lineTo(X(x), Y(y)) : wallCtx.moveTo(X(x), Y(y))));
            wallCtx.stroke();
            for (let i = 0; i < pts.length; i += 2) {
                wallCtx.fillStyle = inkRgba(pal, 0.95);
                wallCtx.fillRect(X(pts[i][0]) - c * 0.055, Y(pts[i][1]) - c * 0.055, c * 0.11, c * 0.11);
            }
        } else if (s.kind === 'hedge') {
            wallCtx.fillStyle = pal.foliage[0][1];
            for (const [x, y] of pts) {
                wallCtx.beginPath(); wallCtx.arc(X(x), Y(y), c * 0.15, 0, TAU); wallCtx.fill();
                wallCtx.lineWidth = Math.max(1.5, c * 0.02); wallCtx.stroke();
            }
        } else {
            wallCtx.lineWidth = wallW * 0.88;
            wallCtx.beginPath();
            pts.forEach(([x, y], i) => (i ? wallCtx.lineTo(X(x), Y(y)) : wallCtx.moveTo(X(x), Y(y))));
            wallCtx.stroke();
        }
    }
    wallCtx.restore();

    for (const d of doors) {
        if (!d.under) drawDoor(wallCtx, d, c, wallW, pal);
    }

    // 7. 光影与图内书法排字层（Places 积分图避障排字）
    const lightCtx = canvases.lighting.getContext('2d');
    shineLights(lightCtx, lits, c, pal);

    if (time === 'dusk' || time === 'dawn') {
        lightCtx.save();
        lightCtx.globalCompositeOperation = 'multiply';
        lightCtx.fillStyle = 'rgba(252, 224, 188, 0.22)';
        lightCtx.fillRect(0, 0, frame.width, frame.height);
        lightCtx.restore();
    } else if (time === 'night' || time === 'minight') {
        lightCtx.save();
        lightCtx.globalCompositeOperation = 'multiply';
        lightCtx.fillStyle = pal.scheme === 'dark' ? 'rgba(12, 22, 42, 0.25)' : 'rgba(182, 198, 228, 0.28)';
        lightCtx.fillRect(0, 0, frame.width, frame.height);
        lightCtx.restore();
    }

    paintCanvasLettering(lightCtx, checked, g, frame, regions, placed, runs, doors, hatchCanvas, actors, pal, layers, doc, layer);
    return frame;
}

function gxGridPath(gx, g, X, Y) {
    gx.beginPath();
    for (let x = 0; x <= g.W; x++) { gx.moveTo(X(x), Y(0)); gx.lineTo(X(x), Y(g.H)); }
    for (let y = 0; y <= g.H; y++) { gx.moveTo(X(0), Y(y)); gx.lineTo(X(g.W), Y(y)); }
    gx.stroke();
}
