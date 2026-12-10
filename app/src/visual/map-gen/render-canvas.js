import { createRandom, createNoise2D } from './seed-random.js';
import { getMapTheme, hexToRgb, shadeColor } from './themes.js';
import { polylineAngle } from './geometry.js';
import { drawLandmark, drawCourt, drawParking } from './render-landmarks.js';

const TAU = Math.PI * 2;
const BATCH = 500;
const Z = { WATER: 1, SAND: 2, PARK: 3, GROVE: 4, FOREST: 5, DENSE: 6, SUBURB: 7, VILLAGE: 8, RURAL: 9 };

export { shadeColor };

const hash2 = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

export function strokePolyline(ctx, points) {
    if (!points || points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.stroke();
}

function tracePolygon(ctx, polygon) {
    if (!polygon || polygon.length < 3) return;
    ctx.moveTo(polygon[0][0], polygon[0][1]);
    for (let i = 1; i < polygon.length; i++) ctx.lineTo(polygon[i][0], polygon[i][1]);
    ctx.closePath();
}

function offsetPolyline(points, offset) {
    return points.map((point, i) => {
        const angle = polylineAngle(points, i);
        const d = typeof offset === 'function' ? offset(i) : offset;
        return [point[0] - Math.sin(angle) * d, point[1] + Math.cos(angle) * d];
    });
}

function scalePolygon(polygon, cx, cy, ratio) {
    return polygon.map(([x, y]) => [cx + (x - cx) * ratio, cy + (y - cy) * ratio]);
}

function polygonCenter(polygon) {
    let x = 0; let y = 0;
    for (const pt of polygon) { x += pt[0]; y += pt[1]; }
    return [x / (polygon.length || 1), y / (polygon.length || 1)];
}

// 平面化矢量制图分步渲染：放弃伪 3D 屋顶、树冠与阴影，专注纯净的地形、等高线、水纹、路网与建筑图底。
function* renderCitySteps(ctx, scene, options = {}) {
    const W = scene.width;
    const H = scene.height;
    const scale = options.scale || 1;
    const pal = getMapTheme(scene.theme, options.palette);
    const seed = options.seed || 1;
    const rng = createRandom(seed).fork('render');
    const relief = createNoise2D(createRandom(seed).fork('relief').seed);
    const createCanvas = typeof options.createCanvas === 'function' ? options.createCanvas : null;
    const world = () => ctx.setTransform(scale, 0, 0, scale, 0, 0);
    world();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    drawGround(ctx, scene, pal, createCanvas);
    drawContours(ctx, scene, pal, relief);
    drawCoordGrid(ctx, W, H, pal);
    drawFields(ctx, scene, pal);
    yield 'ground';

    drawWater(ctx, scene, pal);
    yield 'water';

    for (const court of scene.courts || []) { world(); drawCourt(ctx, pal, court); }
    for (const lot of scene.parking || []) { world(); drawParking(ctx, pal, lot); }
    world();
    drawRoads(ctx, scene, pal);
    drawRails(ctx, scene, pal);
    drawBridges(ctx, scene, pal);
    yield 'roads';

    drawBuildings(ctx, scene.buildings, pal, scale);
    world();
    yield 'buildings';

    for (const landmark of scene.landmarks) {
        world();
        ctx.translate(landmark.x, landmark.y);
        drawLandmark(ctx, pal, landmark);
    }
    world();
    yield 'landmarks';

    drawCartographicFrame(ctx, W, H, pal);
    drawFinish(ctx, W, H, rng.fork('finish'), createCanvas, pal);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    yield 'finish';
}

// ---------- 底面与有机绿地块 ----------

function drawGround(ctx, scene, pal, createCanvas) {
    const W = scene.width;
    const H = scene.height;
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);
    const ground = scene.ground;
    if (!ground) return;
    const { cols, rows, zone } = ground;
    const cell = scene.cell;
    const c = key => hexToRgb(pal[key]);
    const bgRgb = c('bg');
    const colors = {
        [Z.SAND]: c('sand'),
        [Z.PARK]: c('lawn'),
        [Z.GROVE]: c('lawnAlt'),
        [Z.FOREST]: c('forestFloor'),
        [Z.DENSE]: c('paving'),
        [Z.SUBURB]: c('suburb'),
        [Z.VILLAGE]: c('meadow'),
        [Z.RURAL]: c('meadowAlt'),
    };
    const small = createCanvas ? createCanvas(cols, rows) : null;
    const sctx = small?.getContext?.('2d');
    if (sctx) {
        const img = sctx.createImageData(cols, rows);
        const data = img.data;
        for (let i = 0; i < cols * rows; i++) {
            const rgb = colors[zone[i]] || bgRgb;
            const o = i * 4;
            data[o] = rgb[0];
            data[o + 1] = rgb[1];
            data[o + 2] = rgb[2];
            data[o + 3] = 255;
        }
        sctx.putImageData(img, 0, 0);
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(small, 0, 0, W, H);
        ctx.restore();
        return;
    }
    for (let i = 0; i < cols * rows; i++) {
        const rgb = colors[zone[i]];
        if (!rgb) continue;
        ctx.fillStyle = `rgb(${rgb.join(',')})`;
        ctx.fillRect((i % cols) * cell, Math.floor(i / cols) * cell, cell, cell);
    }
}

// ---------- Marching Squares 平滑等高线 ----------

function drawContours(ctx, scene, pal, relief) {
    const W = scene.width;
    const H = scene.height;
    const ground = scene.ground;
    const step = 16;
    const nx = Math.ceil(W / step);
    const ny = Math.ceil(H / step);
    const vals = new Float32Array((nx + 1) * (ny + 1));
    const wet = new Uint8Array((nx + 1) * (ny + 1));

    for (let j = 0; j <= ny; j++) {
        const y = Math.min(H, j * step);
        for (let i = 0; i <= nx; i++) {
            const x = Math.min(W, i * step);
            let z = 0;
            let u = 0;
            if (ground) {
                const c = Math.min(ground.cols - 1, Math.max(0, Math.floor(x / scene.cell)));
                const r = Math.min(ground.rows - 1, Math.max(0, Math.floor(y / scene.cell)));
                const gi = r * ground.cols + c;
                z = ground.zone[gi];
                u = ground.urban[gi];
            }
            const idx = j * (nx + 1) + i;
            if (z === Z.WATER) wet[idx] = 1;
            const parkLift = z === Z.FOREST ? 0.24 : z === Z.PARK || z === Z.GROVE ? 0.16 : 0;
            const urbanFlatten = z === Z.DENSE ? 0.35 : 1 - u * 0.35;
            vals[idx] = relief.fbm(x * 0.0022 + 17.3, y * 0.0022 - 9.1, 3) * urbanFlatten + parkLift;
        }
    }

    const levels = [-0.36, -0.24, -0.12, 0.0, 0.12, 0.24, 0.36, 0.48];
    const interp = (a, b, va, vb, iso) => a + (b - a) * ((iso - va) / ((vb - va) || 1e-6));

    ctx.save();
    for (let li = 0; li < levels.length; li++) {
        const iso = levels[li];
        const major = li % 3 === 1;
        ctx.strokeStyle = major ? pal.contourMajor : pal.contour;
        ctx.lineWidth = major ? 1.05 : 0.7;
        ctx.beginPath();
        for (let j = 0; j < ny; j++) {
            const y0 = j * step;
            const y1 = y0 + step;
            for (let i = 0; i < nx; i++) {
                const i00 = j * (nx + 1) + i;
                const i10 = i00 + 1;
                const i11 = i00 + (nx + 1) + 1;
                const i01 = i00 + (nx + 1);
                if (wet[i00] || wet[i10] || wet[i11] || wet[i01]) continue;
                const v0 = vals[i00]; const v1 = vals[i10]; const v2 = vals[i11]; const v3 = vals[i01];
                const mask = (v0 >= iso ? 1 : 0) | (v1 >= iso ? 2 : 0) | (v2 >= iso ? 4 : 0) | (v3 >= iso ? 8 : 0);
                if (mask === 0 || mask === 15) continue;
                const x0 = i * step; const x1 = x0 + step;
                const pts = [];
                if ((v0 >= iso) !== (v1 >= iso)) pts.push([interp(x0, x1, v0, v1, iso), y0]);
                if ((v1 >= iso) !== (v2 >= iso)) pts.push([x1, interp(y0, y1, v1, v2, iso)]);
                if ((v2 >= iso) !== (v3 >= iso)) pts.push([interp(x1, x0, v2, v3, iso), y1]);
                if ((v3 >= iso) !== (v0 >= iso)) pts.push([x0, interp(y1, y0, v3, v0, iso)]);
                if (pts.length === 2) {
                    ctx.moveTo(pts[0][0], pts[0][1]);
                    ctx.lineTo(pts[1][0], pts[1][1]);
                } else if (pts.length === 4) {
                    ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]);
                    ctx.moveTo(pts[2][0], pts[2][1]); ctx.lineTo(pts[3][0], pts[3][1]);
                }
            }
        }
        ctx.stroke();
    }
    ctx.restore();
}

// ---------- 坐标网格与十字准星 ----------

function drawCoordGrid(ctx, W, H, pal) {
    const step = 160;
    ctx.save();
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let x = step; x < W; x += step) { ctx.moveTo(x, 22); ctx.lineTo(x, H - 22); }
    for (let y = step; y < H; y += step) { ctx.moveTo(22, y); ctx.lineTo(W - 22, y); }
    ctx.stroke();

    ctx.strokeStyle = pal.crosshair;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let x = step; x < W; x += step) {
        for (let y = step; y < H; y += step) {
            ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y);
            ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4);
        }
    }
    ctx.stroke();
    ctx.restore();
}

// ---------- 农田（极简平面区块线框） ----------

function drawFields(ctx, scene, pal) {
    if (!scene.fields?.length) return;
    ctx.save();
    ctx.fillStyle = pal.fieldFill;
    ctx.strokeStyle = pal.fieldStroke;
    ctx.lineWidth = 0.75;
    for (const f of scene.fields) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.angle);
        ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
        ctx.strokeRect(-f.w / 2, -f.h / 2, f.w, f.h);
        ctx.restore();
    }
    ctx.restore();
}

// ---------- 水系与双圈等深岸线 ----------

function riverRibbon(river, ratio = 1) {
    const left = offsetPolyline(river.points, i => river.halfs[i] * ratio);
    const right = offsetPolyline(river.points, i => -river.halfs[i] * ratio);
    return { left, right, polygon: [...left, ...right.slice().reverse()] };
}

function drawWater(ctx, scene, pal) {
    ctx.save();
    // 1. 海
    if (scene.sea) {
        ctx.beginPath();
        tracePolygon(ctx, scene.sea.polygon);
        ctx.fillStyle = pal.water;
        ctx.fill();
        const dir = scene.sea.side === 'top' || scene.sea.side === 'right' ? 1 : -1;
        ctx.lineWidth = 1;
        ctx.strokeStyle = pal.waterContour1;
        strokePolyline(ctx, offsetPolyline(scene.sea.coast, dir * 10));
        ctx.strokeStyle = pal.waterContour2;
        strokePolyline(ctx, offsetPolyline(scene.sea.coast, dir * 22));
        ctx.strokeStyle = pal.waterEdge;
        ctx.lineWidth = 1.6;
        strokePolyline(ctx, scene.sea.coast);
    }

    // 2. 河流
    for (const river of scene.rivers || []) {
        const outer = riverRibbon(river, 1);
        ctx.beginPath();
        tracePolygon(ctx, outer.polygon);
        ctx.fillStyle = pal.water;
        ctx.fill();

        const inner1 = riverRibbon(river, 0.72);
        ctx.strokeStyle = pal.waterContour1;
        ctx.lineWidth = 0.9;
        strokePolyline(ctx, inner1.left);
        strokePolyline(ctx, inner1.right);

        const inner2 = riverRibbon(river, 0.44);
        ctx.strokeStyle = pal.waterContour2;
        ctx.lineWidth = 0.75;
        strokePolyline(ctx, inner2.left);
        strokePolyline(ctx, inner2.right);

        ctx.strokeStyle = pal.waterEdge;
        ctx.lineWidth = 1.4;
        strokePolyline(ctx, outer.left);
        strokePolyline(ctx, outer.right);
    }

    // 3. 湖泊与公园池塘
    for (const body of [...(scene.lakes || []), ...(scene.ponds || [])]) {
        if (!body.polygon?.length) continue;
        ctx.beginPath();
        tracePolygon(ctx, body.polygon);
        ctx.fillStyle = pal.water;
        ctx.fill();

        const [cx, cy] = polygonCenter(body.polygon);
        ctx.beginPath();
        tracePolygon(ctx, scalePolygon(body.polygon, cx, cy, 0.82));
        ctx.strokeStyle = pal.waterContour1;
        ctx.lineWidth = 0.9;
        ctx.stroke();

        ctx.beginPath();
        tracePolygon(ctx, scalePolygon(body.polygon, cx, cy, 0.62));
        ctx.strokeStyle = pal.waterContour2;
        ctx.lineWidth = 0.75;
        ctx.stroke();

        ctx.beginPath();
        tracePolygon(ctx, body.polygon);
        ctx.strokeStyle = pal.waterEdge;
        ctx.lineWidth = 1.4;
        ctx.stroke();
    }
    ctx.restore();
}

// ---------- 矢量分级路网与铁路 ----------

function drawRoads(ctx, scene, pal) {
    ctx.save();
    // 公园步道（虚线）
    if (scene.paths?.length) {
        ctx.strokeStyle = pal.path;
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 4]);
        for (const p of scene.paths) strokePolyline(ctx, p.points);
        ctx.setLineDash([]);
    }
    // 郊野小路
    if (scene.lanes?.length) {
        ctx.strokeStyle = pal.lane;
        ctx.lineWidth = 2.6;
        for (const lane of scene.lanes) strokePolyline(ctx, lane.points);
    }
    // 次干道 / 街巷
    if (scene.streets?.length) {
        ctx.strokeStyle = pal.streetEdge;
        ctx.lineWidth = 5.4;
        for (const street of scene.streets) strokePolyline(ctx, street.points);
        ctx.strokeStyle = pal.street;
        ctx.lineWidth = 3.6;
        for (const street of scene.streets) strokePolyline(ctx, street.points);
    }
    // 接入支路
    const links = (scene.mainRoads || []).filter(r => r.kind === 'link');
    const arterials = (scene.mainRoads || []).filter(r => r.kind !== 'link');
    if (links.length) {
        ctx.strokeStyle = pal.linkEdge;
        ctx.lineWidth = 9.2;
        for (const road of links) strokePolyline(ctx, road.points);
        ctx.strokeStyle = pal.link;
        ctx.lineWidth = 6.8;
        for (const road of links) strokePolyline(ctx, road.points);
    }
    // 主干道（干净双边 + 克制细中线）
    if (arterials.length) {
        for (const road of arterials) {
            ctx.strokeStyle = pal.roadEdge;
            ctx.lineWidth = road.width + 2.6;
            strokePolyline(ctx, road.points);
        }
        for (const road of arterials) {
            ctx.strokeStyle = pal.road;
            ctx.lineWidth = road.width - 0.6;
            strokePolyline(ctx, road.points);
        }
        ctx.strokeStyle = pal.roadCenter;
        ctx.lineWidth = 1.05;
        for (const road of arterials) strokePolyline(ctx, road.points);
    }
    ctx.restore();
}

function drawRails(ctx, scene, pal) {
    if (!scene.rails?.length) return;
    ctx.save();
    for (const rail of scene.rails) {
        ctx.strokeStyle = pal.railBed;
        ctx.lineWidth = 5.2;
        strokePolyline(ctx, rail.points);
        ctx.strokeStyle = pal.rail;
        ctx.lineWidth = 3.2;
        strokePolyline(ctx, rail.points);
        ctx.strokeStyle = pal.railDash;
        ctx.lineWidth = 2.0;
        ctx.setLineDash([8, 8]);
        strokePolyline(ctx, rail.points);
        ctx.setLineDash([]);
    }
    ctx.restore();
}

function drawBridges(ctx, scene, pal) {
    if (!scene.bridges?.length) return;
    ctx.save();
    for (const bridge of scene.bridges) {
        const w = bridge.kind === 'rail' ? 6 : bridge.width;
        ctx.strokeStyle = pal.bridgeEdge;
        ctx.lineWidth = w + 3.6;
        strokePolyline(ctx, bridge.points);
        ctx.strokeStyle = pal.bridge;
        ctx.lineWidth = w + 0.4;
        strokePolyline(ctx, bridge.points);
        if (bridge.kind === 'rail') {
            ctx.strokeStyle = pal.railDash;
            ctx.lineWidth = 2;
            ctx.setLineDash([7, 7]);
            strokePolyline(ctx, bridge.points);
            ctx.setLineDash([]);
        }
    }
    ctx.restore();
}

// ---------- 纯平建筑基底块（Nolli Figure-Ground，零屋顶、零阴影） ----------

function drawBuildings(ctx, buildings, pal, scale) {
    if (!buildings?.length) return;
    ctx.save();
    ctx.lineWidth = 0.75;
    for (let i = 0; i < buildings.length; i++) {
        const b = buildings[i];
        const cos = Math.cos(b.angle);
        const sin = Math.sin(b.angle);
        ctx.setTransform(cos * scale, sin * scale, -sin * scale, cos * scale, b.x * scale, b.y * scale);
        ctx.fillStyle = b.dense ? pal.footprintDense : pal.footprint;
        ctx.strokeStyle = b.dense ? pal.footprintDenseEdge : pal.footprintEdge;
        const hw = b.w / 2;
        const hd = b.d / 2;
        ctx.fillRect(-hw, -hd, b.w, b.d);
        ctx.strokeRect(-hw, -hd, b.w, b.d);
        // 大型核心建筑加极轻内院镂空，还原诺利图质感。
        if (b.dense && b.w >= 20 && b.d >= 15) {
            ctx.fillStyle = pal.bg;
            ctx.fillRect(-b.w * 0.16, -b.d * 0.16, b.w * 0.32, b.d * 0.32);
        }
        if (i % BATCH === BATCH - 1) ctx.setTransform(scale, 0, 0, scale, 0, 0);
    }
    ctx.restore();
}

// ---------- 制图边框、刻度与几何指南针 ----------

export function drawCartographicFrame(ctx, W, H, pal) {
    ctx.save();
    const pad = 16;
    const inner = 22;
    ctx.strokeStyle = pal.frame;
    ctx.lineWidth = 1;
    ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
    ctx.lineWidth = 0.6;
    ctx.strokeRect(inner, inner, W - inner * 2, H - inner * 2);

    // 边线刻度
    ctx.beginPath();
    for (let x = inner + 24; x < W - inner - 12; x += 24) {
        ctx.moveTo(x, pad); ctx.lineTo(x, inner);
        ctx.moveTo(x, H - inner); ctx.lineTo(x, H - pad);
    }
    for (let y = inner + 24; y < H - inner - 12; y += 24) {
        ctx.moveTo(pad, y); ctx.lineTo(inner, y);
        ctx.moveTo(W - inner, y); ctx.lineTo(W - pad, y);
    }
    ctx.stroke();

    // 右下角极简几何指南针（无文字，免字体跨平台差异）
    const cx = W - 58;
    const cy = H - 58;
    const r = 20;
    ctx.strokeStyle = pal.compass;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r - 4, 0, TAU); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - r - 4); ctx.lineTo(cx, cy + r + 4);
    ctx.moveTo(cx - r - 4, cy); ctx.lineTo(cx + r + 4, cy);
    ctx.stroke();
    ctx.fillStyle = pal.compassAccent;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r + 2);
    ctx.lineTo(cx + 4.2, cy);
    ctx.lineTo(cx, cy - 3);
    ctx.lineTo(cx - 4.2, cy);
    ctx.closePath();
    ctx.fill();

    // 比例尺短标
    const sx = cx - 108;
    const sy = H - 46;
    ctx.strokeStyle = pal.compass;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 4); ctx.lineTo(sx, sy); ctx.lineTo(sx + 72, sy); ctx.lineTo(sx + 72, sy - 4);
    ctx.moveTo(sx + 36, sy - 3); ctx.lineTo(sx + 36, sy);
    ctx.stroke();
    ctx.restore();
}

// ---------- 微噪点纸感与极轻边缘暗角 ----------

export function drawFinish(ctx, W, H, rng, createCanvas, pal) {
    const f = pal?.finish || {};
    ctx.save();
    if (f.vignette) {
        const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.42, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.62);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(1, f.vignette);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);
    }
    const tile = createCanvas ? createCanvas(160, 160) : null;
    const tctx = tile?.getContext?.('2d');
    if (tctx) {
        const min = f.grainMin ?? 0.015;
        const span = (f.grainMax ?? 0.038) - min;
        const lightP = f.grainLight ?? 0.5;
        for (let i = 0; i < 600; i++) {
            const x = Math.floor(rng.next() * 160);
            const y = Math.floor(rng.next() * 160);
            const v = rng.next() < lightP ? 255 : 0;
            const a = min + hash2(x, y) * span;
            tctx.fillStyle = `rgba(${v},${v},${v},${a.toFixed(3)})`;
            tctx.fillRect(x, y, 1, 1);
        }
        const pat = ctx.createPattern(tile, 'repeat');
        if (pat) {
            ctx.fillStyle = pat;
            ctx.fillRect(0, 0, W, H);
        }
    }
    ctx.restore();
}

// ---------- 夜间/节点微光层 ----------

const LIGHT_TONES = Object.freeze({
    warm: [[255, 228, 172], [242, 198, 122]],
    torch: [[255, 196, 118], [238, 132, 62]],
    magic: [[194, 224, 255], [142, 168, 246]],
    cyber: [[148, 232, 255], [76, 178, 242]],
});

export function renderLightSteps(ctx, lights, width, height) {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
    if (!lights?.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const light of lights) {
        const [core, rim] = LIGHT_TONES[light.tone] || LIGHT_TONES.warm;
        const g = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, light.r);
        g.addColorStop(0, `rgba(${core[0]},${core[1]},${core[2]},${Math.min(1, light.a * 0.88)})`);
        g.addColorStop(0.42, `rgba(${rim[0]},${rim[1]},${rim[2]},${Math.min(1, light.a * 0.34)})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(light.x, light.y, light.r, 0, TAU);
        ctx.fill();
        if (light.pinpoint) {
            ctx.fillStyle = `rgba(255,248,224,${Math.min(1, light.a * 0.95)})`;
            ctx.beginPath();
            ctx.arc(light.x, light.y, Math.max(1.5, Math.min(3.4, light.r * 0.14)), 0, TAU);
            ctx.fill();
        }
    }
    ctx.restore();
}

export { renderCitySteps };
