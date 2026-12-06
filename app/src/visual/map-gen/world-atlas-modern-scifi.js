// 现代都市手账导览图（modern）与科幻深空全息战术蓝图（scifi）专属大地图渲染引擎：
// 1. modern：彻底告别中世纪山野林海与羊皮卷云，改用明快白棉纸水彩城市手账风——
//    - 连续城区路网（主干道 + 次级街区网格 + 路口斑马线）自动沿所有城市节点成片铺展；
//    - 街区功能分化（校园红土跑道与 U 形教学楼 + 绿荫街心公园 + 商业街平顶楼宇 + 住宅组团）；
//    - 混凝土河岸护岸与樱花亲水步道、贯穿城区的黑白相间城铁/高架电车双轨与站台雨棚、现代公路大桥；
//    - 远郊平滑过渡为柔和绿丘与低密度林带，绝不用野林淹没城区。
// 2. scifi：彻底告别手绘人字山峰与蓬松树冠，改用深空全息行星测绘战术蓝图风——
//    - 深蓝战术坐标网格（A-01 区块编号 + 十字瞄准刻度）与 Marching-Squares 精密地形等高线（+420m 标高注记）；
//    - 六边形/八角形加压生态穹顶、径向桁架、星港 H 停机坪与引导信标、太阳能阵；
//    - 45° 折角磁浮管廊/能量干道、声呐斜纹冷却水渠、几何生态隔离区与边角战术遥测框。

import { createRandom, fbm2d } from './seed-random.js';
import { ATLAS_CANVAS_HEIGHT, ATLAS_CANVAS_WIDTH } from './world-atlas-field.js';

const TAU = Math.PI * 2;
const MARGIN = 34;

function rgba(rgb, a = 1) {
    return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a})`;
}

function mixRgb(a, b, t) {
    const k = Math.max(0, Math.min(1, t));
    return [
        Math.round(a[0] + (b[0] - a[0]) * k),
        Math.round(a[1] + (b[1] - a[1]) * k),
        Math.round(a[2] + (b[2] - a[2]) * k),
    ];
}

function traceRiverPoly(river, bounds, W, H, extraHalf = 0, field = null) {
    const rawPts = river.points;
    const rawHalfs = river.halfs;
    let pts = rawPts;
    let halfs = rawHalfs;
    if (field && field.seaSide) {
        // 入海截断：保留陆地段及刚跨过海岸的 1 个衔接点，防止河道在海域内继续延伸穿帮
        const landMask = rawPts.map(([wx, wy]) => field.waterInfoAt(wx, wy).waterKind !== 'sea');
        const keptPts = [];
        const keptHalfs = [];
        for (let i = 0; i < rawPts.length; i++) {
            const nearLand = landMask[i] || (i > 0 && landMask[i - 1]) || (i + 1 < rawPts.length && landMask[i + 1]);
            if (nearLand) {
                keptPts.push(rawPts[i]);
                keptHalfs.push(rawHalfs[i]);
            }
        }
        if (keptPts.length >= 2) {
            pts = keptPts;
            halfs = keptHalfs;
        }
    }
    const left = [], right = [], leftWorld = [], rightWorld = [];
    for (let i = 0; i < pts.length; i++) {
        const [wx, wy] = pts[i];
        const i0 = Math.max(0, i - 1), i1 = Math.min(pts.length - 1, i + 1);
        const ang = Math.atan2(pts[i1][1] - pts[i0][1], pts[i1][0] - pts[i0][0]);
        const hw = Math.max(0.005, (halfs[i] || 0.05) + extraHalf);
        const nx = -Math.sin(ang) * hw, ny = Math.cos(ang) * hw;
        leftWorld.push([wx + nx, wy + ny]);
        rightWorld.push([wx - nx, wy - ny]);
        left.push([((wx + nx - bounds.minWx) / bounds.spanW) * W, ((wy + ny - bounds.minWy) / bounds.spanH) * H]);
        right.push([((wx - nx - bounds.minWx) / bounds.spanW) * W, ((wy - ny - bounds.minWy) / bounds.spanH) * H]);
    }
    return { left, right, leftWorld, rightWorld, polygon: [...left, ...[...right].reverse()] };
}

function buildSeaCoast(field, bounds, W, H, insetWorld = 0) {
    if (!field.seaSide) return null;
    const side = field.seaSide;
    const coast = [];
    const steps = 64;
    if (side === 'east' || side === 'west') {
        for (let i = 0; i <= steps; i++) {
            const wy = bounds.minWy - 0.3 + ((bounds.spanH + 0.6) * i) / steps;
            const waviness = (fbm2d(wy * 0.28 + 5.1, 1.9, field.seedSalt + 71, 3) - 0.5) * 0.62 + Math.sin(wy * 0.55) * 0.18;
            const wx = (side === 'east' ? 1 : -1) * (field.coastDist + waviness + insetWorld);
            coast.push([((wx - bounds.minWx) / bounds.spanW) * W, ((wy - bounds.minWy) / bounds.spanH) * H]);
        }
        const farX = side === 'east' ? W + 80 : -80;
        return { coast, polygon: [...coast, [farX, H + 80], [farX, -80]] };
    }
    for (let i = 0; i <= steps; i++) {
        const wx = bounds.minWx - 0.3 + ((bounds.spanW + 0.6) * i) / steps;
        const waviness = (fbm2d(wx * 0.28 + 5.1, 1.9, field.seedSalt + 71, 3) - 0.5) * 0.62 + Math.sin(wx * 0.55) * 0.18;
        const wy = (side === 'south' ? 1 : -1) * (field.coastDist + waviness + insetWorld);
        coast.push([((wx - bounds.minWx) / bounds.spanW) * W, ((wy - bounds.minWy) / bounds.spanH) * H]);
    }
    const farY = side === 'south' ? H + 80 : -80;
    return { coast, polygon: [...coast, [W + 80, farY], [-80, farY]] };
}

function strokeDryBankRuns(ctx, pxPts, worldPts, otherRivers, field = null) {
    const submerged = (wx, wy) => {
        if (field && field.waterInfoAt(wx, wy).waterKind === 'sea') return true;
        for (const other of otherRivers) {
            const pts = other.points;
            for (let i = 0; i + 1 < pts.length; i++) {
                const ax = pts[i][0], ay = pts[i][1], bx = pts[i + 1][0], by = pts[i + 1][1];
                const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
                const t = len2 > 1e-8 ? Math.max(0, Math.min(1, ((wx - ax) * dx + (wy - ay) * dy) / len2)) : 0;
                if (Math.hypot(wx - ax - t * dx, wy - ay - t * dy) < (other.halfs[i] || 0.045) - 0.003) return true;
            }
        }
        return false;
    };
    ctx.beginPath();
    let down = false;
    for (let i = 0; i < pxPts.length; i++) {
        if (submerged(worldPts[i][0], worldPts[i][1])) { down = false; continue; }
        if (!down) { ctx.moveTo(pxPts[i][0], pxPts[i][1]); down = true; }
        else ctx.lineTo(pxPts[i][0], pxPts[i][1]);
    }
    ctx.stroke();
}

function roundedRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.45, h * 0.45);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
}

// ── Marching-Squares 地形等高线提取器（供现代郊野柔缓等高线与科幻战术高程图共用） ──
function extractContourSegments(gridVals, gw, gh, levels, W, H) {
    const out = new Map(levels.map(lv => [lv, []]));
    const cellW = W / (gw - 1);
    const cellH = H / (gh - 1);

    const interp = (x1, y1, v1, x2, y2, v2, lv) => {
        const dv = v2 - v1;
        const t = Math.abs(dv) < 1e-6 ? 0.5 : Math.max(0, Math.min(1, (lv - v1) / dv));
        return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
    };

    for (const lv of levels) {
        const segs = out.get(lv);
        for (let gy = 0; gy < gh - 1; gy++) {
            const y0 = gy * cellH, y1 = (gy + 1) * cellH;
            for (let gx = 0; gx < gw - 1; gx++) {
                const x0 = gx * cellW, x1 = (gx + 1) * cellW;
                const v0 = gridVals[gy * gw + gx];         // TL
                const v1 = gridVals[gy * gw + gx + 1];     // TR
                const v2 = gridVals[(gy + 1) * gw + gx + 1]; // BR
                const v3 = gridVals[(gy + 1) * gw + gx];   // BL

                const pts = [];
                if ((v0 >= lv) !== (v1 >= lv)) pts.push(interp(x0, y0, v0, x1, y0, v1, lv));
                if ((v1 >= lv) !== (v2 >= lv)) pts.push(interp(x1, y0, v1, x1, y1, v2, lv));
                if ((v2 >= lv) !== (v3 >= lv)) pts.push(interp(x1, y1, v2, x0, y1, v3, lv));
                if ((v3 >= lv) !== (v0 >= lv)) pts.push(interp(x0, y1, v3, x0, y0, v0, lv));

                if (pts.length === 2) {
                    segs.push([pts[0], pts[1]]);
                } else if (pts.length === 4) {
                    segs.push([pts[0], pts[1]], [pts[2], pts[3]]);
                }
            }
        }
    }
    return out;
}

// ═══════════════════════════════════════════════════════════════════════════════
// 一、现代都市手账导览图（Modern Illustrated City Guidebook Renderer）
// ═══════════════════════════════════════════════════════════════════════════════
const MODERN_ROOF_TONES = Object.freeze([
    [220, 152, 130], // 暖陶红瓦/砖红楼顶
    [152, 178, 198], // 晴空蓝灰现代屋顶
    [214, 196, 166], // 暖米砂石屋顶
    [176, 186, 170], // 浅鼠尾草灰绿屋顶
    [218, 178, 142], // 浅杏色商店街顶棚
]);

function planModernCityFeatures(atlas, W, H) {
    const { field, bounds, nodes, settlements = [], roads } = atlas;
    const rng = createRandom(field.seed ^ 0x61c88647);
    const toPx = (wx, wy) => [
        ((wx - bounds.minWx) / bounds.spanW) * W,
        ((wy - bounds.minWy) / bounds.spanH) * H,
    ];
    const toWorld = (px, py) => [
        bounds.minWx + (px / W) * bounds.spanW,
        bounds.minWy + (py / H) * bounds.spanH,
    ];
    const pxPerUnit = bounds.pxPerUnit;

    // 1) 连续城区密度场：只围绕真正的城市/校园/商街/站前节点铺展街区网；郊外天文台、灯塔、山顶神社保持清爽绿丘/海岸地貌
    const NON_URBAN_CATS = new Set(['forest', 'water_body', 'farm', 'ruin']);
    const SCENIC_OUTPOST_RE = /天文台|灯塔|展望台|山顶|海角|岬|神社|温泉|露营|林地|森林|矿洞|废墟|遗迹/;
    const scenicNodes = nodes.filter(n => SCENIC_OUTPOST_RE.test(n.name) && !/商业|学园|车站|公寓|市区/.test(n.name));
    const urbanCandidates = nodes.filter(n => !NON_URBAN_CATS.has(n.category) && !scenicNodes.includes(n));
    const urbanCenters = urbanCandidates.length ? urbanCandidates : nodes.filter(n => !NON_URBAN_CATS.has(n.category));
    const urbanRadiusWx = Math.max(0.75, Math.min(1.55, bounds.spanW * 0.24));
    const urbanDensityAt = (wx, wy) => {
        let best = 0;
        for (const c of urbanCenters) {
            const r = (c.category === 'castle' || c.category === 'academy' || c.category === 'station' || c.category === 'guild')
                ? urbanRadiusWx * 1.18
                : urbanRadiusWx * 0.90;
            const d = Math.hypot(wx - c.wx, wy - c.wy);
            if (d < r) {
                const v = 1 - d / r;
                if (v > best) best = v;
            }
        }
        return best;
    };

    // 2) 全城区规整街区网格（City Grid）——按当前画幅自适应街区大小，彻底取代小邮票块！
    const gridAngle = rng.range(-0.10, 0.10);
    const ux = Math.cos(gridAngle), uy = Math.sin(gridAngle);
    const vx = -uy, vy = ux;
    const anchor = urbanCenters[0] || settlements[0] || { px: W * 0.5, py: H * 0.5 };
    // 街区跨度：近景约 74px，扩幅远景约 46px，保证街区和屋顶始终比例精致
    const blockPitch = Math.max(46, Math.min(82, pxPerUnit * 0.108));
    const avenueEvery = 3; // 每隔 3 个街区一条主干道（宽大道 + 斑马线）

    const cityBlocks = [];
    const avenueSegs = [];
    const streetSegs = [];
    const crosswalks = [];
    const campusComplexes = [];
    const urbanBuildings = [];
    const blockPlazas = [];
    const parkTrees = [];
    const scenicLandmarks = [];

    const maxCols = Math.ceil((W * 0.8) / blockPitch);
    const maxRows = Math.ceil((H * 0.8) / blockPitch);

    const schoolNodes = nodes.filter(n => n.category === 'academy' || /学园|学院|高中|中学|大学|学校/.test(n.name));
    const parkNodes = nodes.filter(n => n.category === 'forest' || /公园|广场|绿地|庭园|植物园/.test(n.name));
    const commercialNodes = nodes.filter(n => n.category === 'tavern' || n.category === 'station' || n.category === 'guild' || /商业|商店|站前|百货|中心/.test(n.name));

    // 为郊外地标生成专属建筑符号（天文台圆顶 / 海滨白灯塔）
    for (const sn of scenicNodes) {
        if (/天文台|观星/.test(sn.name)) {
            scenicLandmarks.push({ kind: 'observatory', px: sn.px + 26, py: sn.py - 18, r: 16 });
        } else if (/灯塔|海角|岬/.test(sn.name)) {
            scenicLandmarks.push({ kind: 'lighthouse', px: sn.px + 28, py: sn.py - 10, r: 14 });
        }
    }

    // 记录有效街区格，便于随后只在有效街区之间铺画干道与次街（不向荒野伸出秃线）
    const occupiedCells = new Set();
    const cellKey = (c, r) => `${c},${r}`;

    for (let r = -maxRows; r <= maxRows; r++) {
        for (let c = -maxCols; c <= maxCols; c++) {
            const lx = (c + 0.5) * blockPitch;
            const ly = (r + 0.5) * blockPitch;
            const cx = anchor.px + ux * lx + vx * ly;
            const cy = anchor.py + uy * lx + vy * ly;
            if (cx < MARGIN + 34 || cx > W - MARGIN - 34 || cy < MARGIN + 34 || cy > H - MARGIN - 34) continue;

            const [wx, wy] = toWorld(cx, cy);
            const wi = field.waterInfoAt(wx, wy);
            if (wi.inWater || wi.distToWater < 0.045) continue;
            const elev = field.elevationAt(wx, wy);
            if (elev > 0.42) continue;

            const dens = urbanDensityAt(wx, wy);
            const edgeNoise = (fbm2d(c * 0.45 + 3.1, r * 0.45 - 2.7, field.seedSalt + 55, 2) - 0.5) * 0.24;
            if (dens + edgeNoise < 0.14) continue;

            // 检查四角不落水
            const gapX = (c % avenueEvery === 0 || (c + 1) % avenueEvery === 0) ? 10.5 : 6.8;
            const gapY = (r % avenueEvery === 0 || (r + 1) % avenueEvery === 0) ? 10.5 : 6.8;
            const hw = Math.max(12, (blockPitch - gapX) * 0.5);
            const hh = Math.max(12, (blockPitch - gapY) * 0.5);
            const corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([dx0, dy0]) => [
                cx + ux * dx0 + vx * dy0,
                cy + uy * dx0 + vy * dy0,
            ]);
            if (corners.some(([px0, py0]) => {
                const [twx, twy] = toWorld(px0, py0);
                const twi = field.waterInfoAt(twx, twy);
                return twi.inWater || twi.distToWater < 0.018;
            })) continue;

            occupiedCells.add(cellKey(c, r));
            const bRng = rng.fork(`mb:${c}:${r}`);

            let kind = 'residential';
            if (parkNodes.some(pn => Math.hypot(pn.px - cx, pn.py - cy) < blockPitch * 1.25) || (dens > 0.22 && bRng.chance(0.15))) {
                kind = 'park';
                const tCount = bRng.int(3, 6);
                for (let k = 0; k < tCount; k++) {
                    const tx = cx + ux * bRng.range(-hw * 0.65, hw * 0.65) + vx * bRng.range(-hh * 0.65, hh * 0.65);
                    const ty = cy + uy * bRng.range(-hw * 0.65, hw * 0.65) + vy * bRng.range(-hh * 0.65, hh * 0.65);
                    parkTrees.push({ px: tx, py: ty, r: bRng.range(4.8, 8.2), sakura: bRng.chance(0.35) });
                }
            } else if (commercialNodes.some(cn => Math.hypot(cn.px - cx, cn.py - cy) < blockPitch * 1.25) || dens > 0.64) {
                kind = 'commercial';
            }

            cityBlocks.push({ c, r, cx, cy, hw, hh, rot: gridAngle, poly: corners, kind, dens, bRng });
        }
    }

    // 保证每座学园旁都紧邻一块清晰外露（避开图钉与其下方标签带）的红土跑道与 U 形教学楼校园复合体！
    const hitsLabelBand = (px, py) => nodes.some(n =>
        Math.hypot(px - n.px, py - n.py) < 34
        || (Math.abs(px - n.px) < 92 && py > n.py - 8 && py < n.py + 52));

    for (const sn of schoolNodes) {
        const candidates = cityBlocks
            .filter(blk => blk.kind !== 'campus')
            .map(blk => ({
                blk,
                dPin: Math.hypot(blk.cx - sn.px, blk.cy - sn.py),
                inLabel: hitsLabelBand(blk.cx, blk.cy),
                northBonus: blk.cy < sn.py - 18 ? -28 : 0,
            }))
            .filter(item => item.dPin < blockPitch * 3.0)
            .sort((a, b) => (Number(a.inLabel) - Number(b.inLabel))
                || ((Math.abs(a.dPin - 76) + a.northBonus) - (Math.abs(b.dPin - 76) + b.northBonus)));

        const chosen = candidates[0]?.blk;
        if (chosen) {
            chosen.kind = 'campus';
            // 若东侧或西侧紧邻一块非校园街区且也不挡标签，合并为 2×1 宽幅学园超级街区，操场跑道一目了然
            const partner = cityBlocks.find(b => b !== chosen && b.kind !== 'campus' && b.r === chosen.r && Math.abs(b.c - chosen.c) === 1 && !hitsLabelBand(b.cx, b.cy));
            if (partner) {
                partner.kind = 'campus_merged';
                campusComplexes.push({
                    cx: (chosen.cx + partner.cx) * 0.5,
                    cy: (chosen.cy + partner.cy) * 0.5,
                    hw: Math.max(chosen.hw * 2.04, blockPitch * 0.92),
                    hh: chosen.hh,
                    rot: gridAngle,
                    name: sn.name,
                });
            } else {
                campusComplexes.push({
                    cx: chosen.cx,
                    cy: chosen.cy,
                    hw: chosen.hw,
                    hh: chosen.hh,
                    rot: gridAngle,
                    name: sn.name,
                });
            }
        }
    }

    // 在商业街与住宅街区内按 5 种真实城市建筑形态排布（杜绝千篇一律的 2x2 华夫饼方格！）
    const pushBldg = (cx, cy, lx, ly, bw, bh, tone, kind, bRng, shape = 'rect') => {
        if (bw < 6.5 || bh < 5.5) return;
        const bpx = cx + ux * lx + vx * ly;
        const bpy = cy + uy * lx + vy * ly;
        if (nodes.some(n => Math.hypot(n.px - bpx, n.py - bpy) < 18)) return;
        if (campusComplexes.some(cp => Math.abs(bpx - cp.cx) < cp.hw + 4 && Math.abs(bpy - cp.cy) < cp.hh + 4)) return;
        urbanBuildings.push({
            px: bpx,
            py: bpy,
            bw,
            bh,
            rot: gridAngle,
            tone,
            kind,
            shape,
            hasSkylight: bw > 13 && bh > 9 && bRng.chance(0.5),
        });
    };

    for (const blk of cityBlocks) {
        if (blk.kind !== 'commercial' && blk.kind !== 'residential') continue;
        const { cx, cy, hw, hh, kind, dens, bRng } = blk;
        const archetype = kind === 'commercial'
            ? bRng.pick(['commercial_arcade', 'twin_slab', 'plaza_block', 'courtyard_L'])
            : bRng.pick(['courtyard_L', 'twin_slab', 'townhouse_row', 'plaza_block']);

        const toneA = kind === 'commercial' ? bRng.int(0, 4) : bRng.int(1, 3);
        const toneB = (toneA + bRng.int(1, 3)) % MODERN_ROOF_TONES.length;

        if (archetype === 'commercial_arcade') {
            // 沿干道长条商业综合体 + 后排两栋辅楼
            pushBldg(cx, cy, 0, -hh * 0.44, hw * 1.72, hh * 0.66, toneA, kind, bRng, 'rect');
            pushBldg(cx, cy, -hw * 0.46, hh * 0.42, hw * 0.76, hh * 0.66, toneB, kind, bRng, 'rect');
            pushBldg(cx, cy, hw * 0.46, hh * 0.42, hw * 0.72, hh * 0.62, (toneB + 1) % 5, kind, bRng, 'rect');
        } else if (archetype === 'courtyard_L') {
            // L 形转角院落公寓 + 院心小绿树
            pushBldg(cx, cy, -hw * 0.08, -hh * 0.48, hw * 1.56, hh * 0.54, toneA, kind, bRng, 'rect');
            pushBldg(cx, cy, -hw * 0.56, hh * 0.24, hw * 0.58, hh * 1.02, toneA, kind, bRng, 'rect');
            if (dens > 0.30) {
                pushBldg(cx, cy, hw * 0.42, hh * 0.44, hw * 0.66, hh * 0.58, toneB, kind, bRng, 'rect');
            } else {
                parkTrees.push({ px: cx + ux * hw * 0.34 + vx * hh * 0.32, py: cy + uy * hw * 0.34 + vy * hh * 0.32, r: 4.5, sakura: bRng.chance(0.35) });
            }
        } else if (archetype === 'twin_slab') {
            // 双排南北向现代板楼（带中庭通廊）
            const horiz = bRng.chance(0.5);
            if (horiz) {
                pushBldg(cx, cy, 0, -hh * 0.46, hw * 1.64, hh * 0.58, toneA, kind, bRng, 'rect');
                pushBldg(cx, cy, 0, hh * 0.46, hw * 1.52, hh * 0.58, toneB, kind, bRng, 'rect');
            } else {
                pushBldg(cx, cy, -hw * 0.46, 0, hw * 0.62, hh * 1.62, toneA, kind, bRng, 'rect');
                pushBldg(cx, cy, hw * 0.46, 0, hw * 0.62, hh * 1.54, toneB, kind, bRng, 'rect');
            }
        } else if (archetype === 'plaza_block') {
            // 街角口袋广场（圆形喷泉/雕塑池）+ 两侧围合建筑
            const px0 = cx + ux * (-hw * 0.36) + vx * (-hh * 0.32);
            const py0 = cy + uy * (-hw * 0.36) + vy * (-hh * 0.32);
            blockPlazas.push({ px: px0, py: py0, r: Math.min(hw, hh) * 0.28 });
            pushBldg(cx, cy, hw * 0.44, -hh * 0.20, hw * 0.72, hh * 1.24, toneA, kind, bRng, 'rect');
            pushBldg(cx, cy, -hw * 0.24, hh * 0.48, hw * 1.18, hh * 0.58, toneB, kind, bRng, 'rect');
        } else {
            // 错落三连排城市联排住宅（深浅高低错落）
            for (let k = -1; k <= 1; k++) {
                if (dens < 0.28 && k === 0 && bRng.chance(0.45)) continue;
                const bhTop = hh * bRng.range(0.55, 0.76);
                const bhBot = hh * bRng.range(0.50, 0.72);
                pushBldg(cx, cy, k * hw * 0.60, -hh * 0.44, hw * 0.48, bhTop, (toneA + k + 5) % 5, kind, bRng, 'rect');
                if (dens > 0.24 || bRng.chance(0.6)) {
                    pushBldg(cx, cy, k * hw * 0.60, hh * 0.44, hw * 0.46, bhBot, (toneB + k + 5) % 5, kind, bRng, 'rect');
                }
            }
        }
    }

    // 3) 仅沿有效街区边缘生成连贯的城市主干道、次街与十字路口斑马线
    const nodePt = (c, r) => [anchor.px + ux * c * blockPitch + vx * r * blockPitch, anchor.py + uy * c * blockPitch + vy * r * blockPitch];
    const hasAdjH = (c, r) => occupiedCells.has(cellKey(c, r)) || occupiedCells.has(cellKey(c, r - 1));
    const hasAdjV = (c, r) => occupiedCells.has(cellKey(c, r)) || occupiedCells.has(cellKey(c - 1, r));

    for (let r = -maxRows; r <= maxRows + 1; r++) {
        for (let c = -maxCols; c <= maxCols; c++) {
            if (!hasAdjH(c, r)) continue;
            const a = nodePt(c, r), b = nodePt(c + 1, r);
            const [mwx, mwy] = toWorld((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5);
            if (field.waterInfoAt(mwx, mwy).inWater) continue;
            if (r % avenueEvery === 0) avenueSegs.push([a, b]);
            else streetSegs.push([a, b]);
        }
    }
    for (let c = -maxCols; c <= maxCols + 1; c++) {
        for (let r = -maxRows; r <= maxRows; r++) {
            if (!hasAdjV(c, r)) continue;
            const a = nodePt(c, r), b = nodePt(c, r + 1);
            const [mwx, mwy] = toWorld((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5);
            if (field.waterInfoAt(mwx, mwy).inWater) continue;
            if (c % avenueEvery === 0) avenueSegs.push([a, b]);
            else streetSegs.push([a, b]);
        }
    }
    // 主干道交汇十字路口画斑马线
    for (let r = -maxRows; r <= maxRows; r += avenueEvery) {
        for (let c = -maxCols; c <= maxCols; c += avenueEvery) {
            if (!(occupiedCells.has(cellKey(c, r)) || occupiedCells.has(cellKey(c - 1, r - 1)))) continue;
            const [ix, iy] = nodePt(c, r);
            if (ix < MARGIN + 40 || ix > W - MARGIN - 40 || iy < MARGIN + 40 || iy > H - MARGIN - 40) continue;
            const [iwx, iwy] = toWorld(ix, iy);
            if (field.waterInfoAt(iwx, iwy).inWater) continue;
            crosswalks.push({ px: ix, py: iy, angle: gridAngle });
        }
    }

    // 4) 贯穿全城与海滨的现代轻轨/电车双轨系统（自动串接全部 station 站点，遇海岸自然转弯沿海延伸，绝不冲进大海！）
    const stations = nodes.filter(n => n.category === 'station').sort((a, b) => a.px - b.px);
    const isInSeaPx = (px, py) => {
        const [twx, twy] = toWorld(px, py);
        return field.waterInfoAt(twx, twy).waterKind === 'sea';
    };
    const railWaypoints = [];
    if (stations.length >= 2) {
        if (!isInSeaPx(MARGIN + 18, stations[0].py + 22)) railWaypoints.push([MARGIN + 18, stations[0].py + 22]);
        for (const s of stations) railWaypoints.push([s.px, s.py]);
        const lastS = stations[stations.length - 1];
        if (!isInSeaPx(W - MARGIN - 18, lastS.py - 18)) {
            railWaypoints.push([W - MARGIN - 18, lastS.py - 18]);
        } else {
            railWaypoints.push([Math.max(MARGIN + 36, lastS.px - 24), Math.max(MARGIN + 40, lastS.py - 150)]);
        }
    } else {
        const s0 = stations[0] || { px: anchor.px, py: Math.min(H - MARGIN - 90, anchor.py + blockPitch * 1.4) };
        const leftY = Math.max(MARGIN + 80, Math.min(H - MARGIN - 80, s0.py + 26));
        const rightY = Math.max(MARGIN + 80, Math.min(H - MARGIN - 80, s0.py - 20));
        if (!isInSeaPx(MARGIN + 18, leftY)) railWaypoints.push([MARGIN + 18, leftY]);
        railWaypoints.push([s0.px, s0.py]);
        if (!isInSeaPx(W - MARGIN - 18, rightY)) {
            railWaypoints.push([W - MARGIN - 18, rightY]);
        } else {
            // 临海终站：优雅地沿陆侧向北拐弯，形成沿海电车线
            const bendX = Math.max(MARGIN + 56, s0.px - 28);
            const bendY = Math.max(MARGIN + 46, s0.py - 170);
            if (!isInSeaPx(bendX, bendY)) railWaypoints.push([bendX, bendY]);
        }
    }
    // 细分平滑电车轨道曲线，并过滤掉任何落入海域的尾段
    const rawRail = [];
    for (let i = 0; i + 1 < railWaypoints.length; i++) {
        const p0 = railWaypoints[Math.max(0, i - 1)];
        const p1 = railWaypoints[i];
        const p2 = railWaypoints[i + 1];
        const p3 = railWaypoints[Math.min(railWaypoints.length - 1, i + 2)];
        const segs = 18;
        for (let k = 0; k < segs; k++) {
            const t = k / segs, t2 = t * t, t3 = t2 * t;
            const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
            const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
            rawRail.push([x, y]);
        }
    }
    if (railWaypoints.length) rawRail.push(railWaypoints[railWaypoints.length - 1]);
    const railPoints = rawRail.filter(([x, y]) => !isInSeaPx(x, y));

    // 5) 河岸亲水樱花/行道树带（整齐轻盈，替代杂乱野生灌木）
    const riverWalkTrees = [];
    const mainPts = field.rivers[0].points;
    for (let i = 3; i < mainPts.length - 3; i += 4) {
        const [wx, wy] = mainPts[i];
        const p0 = mainPts[i - 1], p1 = mainPts[i + 1];
        const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
        const hw = (field.rivers[0].halfs[i] || 0.048) + 0.028;
        for (const side of [-1, 1]) {
            const tx = wx - Math.sin(ang) * hw * side;
            const ty = wy + Math.cos(ang) * hw * side;
            if (field.waterInfoAt(tx, ty).inWater) continue;
            if (urbanDensityAt(tx, ty) < 0.08) continue;
            const [px, py] = toPx(tx, ty);
            if (px < MARGIN + 30 || px > W - MARGIN - 30 || py < MARGIN + 30 || py > H - MARGIN - 30) continue;
            if (nodes.some(n => Math.hypot(n.px - px, n.py - py) < 28)) continue;
            riverWalkTrees.push({ px, py, r: rng.range(4.2, 6.4), sakura: rng.chance(0.45) });
        }
    }

    // 6) 远郊低密度柔缓丘陵与清爽林带（严格避开整个城市区域，让城郊界线清新分明）
    const suburbanTrees = [];
    for (let py = MARGIN + 42; py < H - MARGIN - 42; py += 46) {
        for (let px = MARGIN + 42; px < W - MARGIN - 42; px += 46) {
            const jx = px + rng.range(-15, 15);
            const jy = py + rng.range(-15, 15);
            const [wx, wy] = toWorld(jx, jy);
            if (urbanDensityAt(wx, wy) > 0.06) continue; // 严禁野生树林侵入市区！
            const wi = field.waterInfoAt(wx, wy);
            if (wi.inWater || wi.distToWater < 0.05) continue;
            const fVal = field.forestAt(wx, wy);
            if (fVal < 0.34) continue;
            if (nodes.some(n => Math.hypot(n.px - jx, n.py - jy) < 38)) continue;
            suburbanTrees.push({ px: jx, py: jy, r: rng.range(7.5, 12.5), sakura: rng.chance(0.14) });
        }
    }

    // 柔和郊野地形等高线采样
    const CGW = 96, CGH = 60;
    const elevGrid = new Float32Array(CGW * CGH);
    for (let gy = 0; gy < CGH; gy++) {
        const wy = bounds.minWy + (gy / (CGH - 1)) * bounds.spanH;
        for (let gx = 0; gx < CGW; gx++) {
            const wx = bounds.minWx + (gx / (CGW - 1)) * bounds.spanW;
            const dens = urbanDensityAt(wx, wy);
            elevGrid[gy * CGW + gx] = dens > 0.25 ? 0 : field.elevationAt(wx, wy);
        }
    }
    const hillContours = extractContourSegments(elevGrid, CGW, CGH, [0.34, 0.46, 0.58], W, H);

    // 7) 跨河现代公路桥
    const bridges = [];
    for (const r of roads) {
        for (const br of r.bridges || []) {
            const [bx, by] = toPx(br.wx, br.wy);
            if (bridges.every(q => Math.hypot(q.px - bx, q.py - by) > 32)) {
                bridges.push({ px: bx, py: by, angle: br.angle, halfSpan: Math.max(20, pxPerUnit * 0.078) });
            }
        }
    }
    for (const n of nodes) {
        if (n.category === 'bridge' && n.bridgeAngle !== null && bridges.every(q => Math.hypot(q.px - n.px, q.py - n.py) > 32)) {
            bridges.push({ px: n.px, py: n.py, angle: n.bridgeAngle, halfSpan: Math.max(22, pxPerUnit * 0.084) });
        }
    }

    return {
        cityBlocks,
        avenueSegs,
        streetSegs,
        crosswalks,
        campusComplexes,
        urbanBuildings,
        blockPlazas,
        scenicLandmarks,
        parkTrees,
        riverWalkTrees,
        suburbanTrees,
        railPoints,
        stationStops: stations.length ? stations.map(s => [s.px, s.py, s.name]) : (railWaypoints.length > 1 ? [[railWaypoints[1][0], railWaypoints[1][1], '']] : []),
        hillContours,
        bridges,
        urbanDensityAt,
    };
}

function paintModernWatercolor(cctx, atlas, mf, pal, W, H, createCanvas, isSnow) {
    const { field, bounds } = atlas;
    const GW = 180, GH = 112;
    const terrainSmall = createCanvas?.(GW, GH);
    const tg = terrainSmall?.getContext?.('2d');
    if (tg) {
        const img = tg.createImageData(GW, GH);
        for (let gy = 0; gy < GH; gy++) {
            const wy = bounds.minWy + ((gy + 0.5) / GH) * bounds.spanH;
            for (let gx = 0; gx < GW; gx++) {
                const wx = bounds.minWx + ((gx + 0.5) / GW) * bounds.spanW;
                const elev = field.elevationAt(wx, wy);
                const dens = mf.urbanDensityAt(wx, wy);
                // 市区呈干净暖米白手账底色，郊野过渡为清新浅草绿丘陵
                const urbanBase = [240, 236, 226];
                const suburbGrass = isSnow ? [232, 238, 242] : [214, 228, 198];
                const hillGreen = isSnow ? [242, 246, 250] : [194, 214, 176];
                let rgb = elev < 0.34
                    ? mixRgb(suburbGrass, hillGreen, elev / 0.34)
                    : hillGreen;
                if (dens > 0.08) {
                    rgb = mixRgb(rgb, urbanBase, Math.min(1, dens * 1.4));
                }
                const idx = (gy * GW + gx) * 4;
                img.data[idx] = rgb[0];
                img.data[idx + 1] = rgb[1];
                img.data[idx + 2] = rgb[2];
                img.data[idx + 3] = 175;
            }
        }
        tg.putImageData(img, 0, 0);
        cctx.imageSmoothingEnabled = true;
        cctx.drawImage(terrainSmall, 0, 0, W, H);
    }

    // 1) 城市街区水彩底块（公园翠绿 / 校园浅暖绿 / 商业浅暖杏 / 住宅柔米色）
    for (const blk of mf.cityBlocks) {
        cctx.save();
        cctx.translate(blk.cx, blk.cy);
        cctx.rotate(blk.rot);
        cctx.fillStyle = blk.kind === 'park'
            ? 'rgba(176, 218, 162, 0.78)'
            : blk.kind === 'campus'
                ? 'rgba(202, 224, 184, 0.76)'
                : blk.kind === 'commercial'
                    ? 'rgba(234, 222, 204, 0.86)'
                    : 'rgba(236, 232, 222, 0.80)';
        roundedRectPath(cctx, -blk.hw, -blk.hh, blk.hw * 2, blk.hh * 2, 4);
        cctx.fill();
        cctx.restore();
    }

    // 2) 校园复合体：红土田径跑道 + 翠绿草坪 + 蓝绿球场 + U 形主教学楼
    for (const cp of mf.campusComplexes) {
        cctx.save();
        cctx.translate(cp.cx, cp.cy);
        cctx.rotate(cp.rot);
        // 校园整片浅绿地基
        cctx.fillStyle = 'rgba(202, 226, 184, 0.86)';
        roundedRectPath(cctx, -cp.hw, -cp.hh, cp.hw * 2, cp.hh * 2, 5);
        cctx.fill();
        const rx = cp.hw * 0.56, ry = cp.hh * 0.44;
        const ox = cp.hw * 0.26, oy = cp.hh * 0.20;
        // 红土跑道椭圆
        cctx.fillStyle = 'rgba(216, 126, 98, 0.92)';
        cctx.beginPath();
        cctx.ellipse(ox, oy, rx, ry, 0, 0, TAU);
        cctx.fill();
        // 绿茵内场
        cctx.fillStyle = 'rgba(132, 198, 122, 0.94)';
        cctx.beginPath();
        cctx.ellipse(ox, oy, rx * 0.66, ry * 0.60, 0, 0, TAU);
        cctx.fill();
        // 蓝绿网球/篮球场
        cctx.fillStyle = 'rgba(116, 178, 186, 0.88)';
        cctx.fillRect(-cp.hw * 0.84, cp.hh * 0.12, cp.hw * 0.44, cp.hh * 0.58);
        // U 形现代教学楼屋顶
        cctx.fillStyle = 'rgba(156, 178, 198, 0.94)';
        const bx = -cp.hw * 0.86, by = -cp.hh * 0.80;
        const bw = cp.hw * 0.92, bh = cp.hh * 0.54;
        cctx.fillRect(bx, by, bw, bh * 0.42);
        cctx.fillRect(bx, by, bw * 0.28, bh);
        cctx.fillRect(bx + bw * 0.72, by, bw * 0.28, bh);
        cctx.restore();
    }

    // 3) 现代楼宇清新马卡龙屋顶设色
    for (const b of mf.urbanBuildings) {
        cctx.save();
        cctx.translate(b.px, b.py);
        cctx.rotate(b.rot);
        const tone = MODERN_ROOF_TONES[b.tone % MODERN_ROOF_TONES.length];
        cctx.fillStyle = rgba(tone, 0.86);
        cctx.fillRect(-b.bw / 2, -b.bh / 2, b.bw, b.bh);
        cctx.restore();
    }

    // 4) 晴空碧色运河与海湾（先画陆地段河道再叠加海湾多边形，使河口顺畅汇入大海）
    for (const rv of field.rivers) {
        const outer = traceRiverPoly(rv, bounds, W, H, 0, field);
        cctx.fillStyle = 'rgba(142, 198, 228, 0.88)';
        cctx.beginPath();
        outer.polygon.forEach(([x, y], i) => (i ? cctx.lineTo(x, y) : cctx.moveTo(x, y)));
        cctx.closePath();
        cctx.fill();
    }
    for (const rv of field.rivers) {
        const core = traceRiverPoly(rv, bounds, W, H, -0.012, field);
        cctx.fillStyle = 'rgba(104, 168, 206, 0.58)';
        cctx.beginPath();
        core.polygon.forEach(([x, y], i) => (i ? cctx.lineTo(x, y) : cctx.moveTo(x, y)));
        cctx.closePath();
        cctx.fill();
    }
    const sea = buildSeaCoast(field, bounds, W, H, 0);
    if (sea) {
        cctx.fillStyle = 'rgba(148, 206, 236, 0.88)';
        cctx.beginPath();
        sea.polygon.forEach(([x, y], i) => (i ? cctx.lineTo(x, y) : cctx.moveTo(x, y)));
        cctx.closePath();
        cctx.fill();
    }

    // 5) 公园绿树、亲水樱花行道树与郊野绿树
    for (const tr of [...mf.parkTrees, ...mf.riverWalkTrees, ...mf.suburbanTrees]) {
        cctx.fillStyle = tr.sakura ? 'rgba(234, 178, 194, 0.82)' : 'rgba(136, 184, 128, 0.76)';
        cctx.beginPath();
        cctx.arc(tr.px, tr.py, tr.r * 0.95, 0, TAU);
        cctx.fill();
    }
    void pal;
}

function paintModernLinework(ctx, atlas, mf, pal, seen, W, H) {
    const { field, bounds, roads } = atlas;
    const toPx = (wx, wy) => [
        ((wx - bounds.minWx) / bounds.spanW) * W,
        ((wy - bounds.minWy) / bounds.spanH) * H,
    ];
    const strokeFor = (px, py, seenA = 0.78, sketchA = 0.36) => {
        const w = seen.weightAt(px, py);
        const rgb = mixRgb(pal.sketchInk, pal.ink, w);
        return rgba(rgb, sketchA + (seenA - sketchA) * w);
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1) 远郊清爽地形等高线（代替中世纪尖峰山头）
    for (const [lv, segs] of mf.hillContours.entries()) {
        ctx.strokeStyle = rgba(pal.sketchInk, lv > 0.5 ? 0.24 : 0.16);
        ctx.lineWidth = lv > 0.5 ? 1.05 : 0.8;
        ctx.beginPath();
        for (const [a, b] of segs) {
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
        }
        ctx.stroke();
    }

    // 2) 城市次街与主干道双层路面（先铺象牙白路面，再勾淡灰石缘与主干道虚线中线）
    ctx.strokeStyle = 'rgba(250, 247, 240, 0.92)';
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    for (const [a, b] of mf.streetSegs) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(252, 250, 244, 0.96)';
    ctx.lineWidth = 11.2;
    ctx.beginPath();
    for (const [a, b] of mf.avenueSegs) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke();

    ctx.strokeStyle = rgba(pal.sketchInk, 0.34);
    ctx.lineWidth = 0.9;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    for (const [a, b] of mf.avenueSegs) { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke();
    ctx.setLineDash([]);

    // 路口斑马线
    for (const cw of mf.crosswalks) {
        ctx.save();
        ctx.translate(cw.px, cw.py);
        ctx.rotate(cw.angle);
        ctx.strokeStyle = 'rgba(130, 142, 156, 0.52)';
        ctx.lineWidth = 1.25;
        for (const [ox, oy, rot] of [[9.5, 0, 0], [-9.5, 0, 0], [0, 9.5, Math.PI * 0.5], [0, -9.5, Math.PI * 0.5]]) {
            ctx.save();
            ctx.translate(ox, oy);
            ctx.rotate(rot);
            ctx.beginPath();
            for (let t = -3.2; t <= 3.2; t += 2.1) { ctx.moveTo(-2.3, t); ctx.lineTo(2.3, t); }
            ctx.stroke();
            ctx.restore();
        }
        ctx.restore();
    }

    // 3) 街区路缘圆角轮廓 + 公园步径（跳过已被校园超级街区合并的内格边线）
    for (const blk of mf.cityBlocks) {
        if (blk.kind === 'campus' || blk.kind === 'campus_merged') continue;
        ctx.save();
        ctx.translate(blk.cx, blk.cy);
        ctx.rotate(blk.rot);
        ctx.strokeStyle = strokeFor(blk.cx, blk.cy, 0.36, 0.18);
        ctx.lineWidth = 0.95;
        roundedRectPath(ctx, -blk.hw, -blk.hh, blk.hw * 2, blk.hh * 2, 4);
        ctx.stroke();
        if (blk.kind === 'park') {
            ctx.strokeStyle = 'rgba(248, 244, 234, 0.85)';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-blk.hw * 0.72, 0);
            ctx.quadraticCurveTo(0, -blk.hh * 0.35, blk.hw * 0.72, 0);
            ctx.stroke();
        }
        ctx.restore();
    }

    // 校园跑道白线、球场边线与教学楼钢笔轮廓（先盖一层底色遮掉被合并校园内部的街线）
    for (const cp of mf.campusComplexes) {
        ctx.save();
        ctx.translate(cp.cx, cp.cy);
        ctx.rotate(cp.rot);
        const w = seen.weightAt(cp.cx, cp.cy);
        if (w < 0.35) {
            ctx.fillStyle = rgba(pal.paper, 0.90);
            roundedRectPath(ctx, -cp.hw, -cp.hh, cp.hw * 2, cp.hh * 2, 5);
            ctx.fill();
        }
        ctx.fillStyle = `rgba(202, 226, 184, ${0.32 + 0.56 * w})`;
        roundedRectPath(ctx, -cp.hw, -cp.hh, cp.hw * 2, cp.hh * 2, 5);
        ctx.fill();
        ctx.strokeStyle = strokeFor(cp.cx, cp.cy, 0.54, 0.28);
        ctx.lineWidth = 1.1;
        roundedRectPath(ctx, -cp.hw, -cp.hh, cp.hw * 2, cp.hh * 2, 5);
        ctx.stroke();

        const rx = cp.hw * 0.44, ry = cp.hh * 0.64;
        const ox = cp.hw * 0.36, oy = cp.hh * 0.04;
        ctx.fillStyle = `rgba(216, 126, 98, ${0.28 + 0.64 * w})`;
        ctx.beginPath();
        ctx.ellipse(ox, oy, rx, ry, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = `rgba(132, 198, 122, ${0.28 + 0.66 * w})`;
        ctx.beginPath();
        ctx.ellipse(ox, oy, rx * 0.64, ry * 0.58, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(ox, oy, rx * 0.82, ry * 0.78, 0, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = strokeFor(cp.cx, cp.cy, 0.74, 0.38);
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.ellipse(ox, oy, rx, ry, 0, 0, TAU);
        ctx.stroke();
        // 球场蓝绿地坪与白线
        ctx.fillStyle = `rgba(116, 178, 186, ${0.26 + 0.60 * w})`;
        ctx.fillRect(-cp.hw * 0.86, cp.hh * 0.14, cp.hw * 0.42, cp.hh * 0.58);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 0.85;
        ctx.strokeRect(-cp.hw * 0.86, cp.hh * 0.14, cp.hw * 0.42, cp.hh * 0.58);
        // U 形教学楼精细外框与屋顶色
        const bx = -cp.hw * 0.86, by = -cp.hh * 0.78;
        const bw = cp.hw * 0.76, bh = cp.hh * 0.76;
        ctx.fillStyle = `rgba(154, 178, 198, ${0.30 + 0.64 * w})`;
        ctx.fillRect(bx, by, bw, bh * 0.40);
        ctx.fillRect(bx, by, bw * 0.28, bh);
        ctx.fillRect(bx + bw * 0.72, by, bw * 0.28, bh);
        ctx.strokeStyle = strokeFor(cp.cx, cp.cy, 0.76, 0.40);
        ctx.lineWidth = 1.1;
        ctx.strokeRect(bx, by, bw, bh * 0.40);
        ctx.strokeRect(bx, by, bw * 0.28, bh);
        ctx.strokeRect(bx + bw * 0.72, by, bw * 0.28, bh);
        ctx.restore();
    }

    // 4) 现代平顶楼宇干净落影与女儿墙内框线
    for (const b of mf.urbanBuildings) {
        const w = seen.weightAt(b.px, b.py);
        ctx.save();
        ctx.translate(b.px, b.py);
        ctx.rotate(b.rot);
        ctx.fillStyle = `rgba(38, 48, 60, ${0.10 + 0.10 * w})`;
        ctx.fillRect(-b.bw / 2 + 1.8, -b.bh / 2 + 2.0, b.bw, b.bh);
        if (w < 0.24) {
            ctx.fillStyle = rgba(pal.paper, 0.82);
            ctx.fillRect(-b.bw / 2, -b.bh / 2, b.bw, b.bh);
        }
        ctx.strokeStyle = strokeFor(b.px, b.py, 0.72, 0.34);
        ctx.lineWidth = 1.05;
        ctx.strokeRect(-b.bw / 2, -b.bh / 2, b.bw, b.bh);
        if (b.hasSkylight) {
            ctx.strokeStyle = strokeFor(b.px, b.py, 0.36, 0.18);
            ctx.lineWidth = 0.7;
            ctx.strokeRect(-b.bw / 2 + 2.0, -b.bh / 2 + 1.8, b.bw - 4.0, b.bh - 3.6);
        }
        ctx.restore();
    }

    // 街角口袋广场圆池 + 郊外天文台圆顶 / 海滨灯塔地标符号
    for (const pz of mf.blockPlazas || []) {
        ctx.fillStyle = 'rgba(156, 206, 228, 0.52)';
        ctx.strokeStyle = strokeFor(pz.px, pz.py, 0.52, 0.24);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(pz.px, pz.py, pz.r, 0, TAU);
        ctx.fill();
        ctx.stroke();
    }
    for (const lm of mf.scenicLandmarks || []) {
        ctx.save();
        ctx.translate(lm.px, lm.py);
        if (lm.kind === 'observatory') {
            ctx.fillStyle = 'rgba(250, 248, 244, 0.96)';
            ctx.strokeStyle = rgba(pal.ink, 0.72);
            ctx.lineWidth = 1.35;
            ctx.beginPath();
            ctx.arc(0, 0, lm.r, 0, TAU);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = rgba(pal.ink, 0.45);
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(-lm.r * 0.2, -lm.r * 0.92); ctx.lineTo(-lm.r * 0.2, lm.r * 0.92);
            ctx.moveTo(lm.r * 0.2, -lm.r * 0.92); ctx.lineTo(lm.r * 0.2, lm.r * 0.92);
            ctx.stroke();
        } else if (lm.kind === 'lighthouse') {
            ctx.fillStyle = 'rgba(252, 250, 246, 0.96)';
            ctx.strokeStyle = rgba(pal.ink, 0.76);
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(0, 0, lm.r * 0.72, 0, TAU);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(222, 92, 74, 0.85)';
            ctx.beginPath();
            ctx.arc(0, 0, lm.r * 0.34, 0, TAU);
            ctx.fill();
            ctx.strokeStyle = 'rgba(232, 178, 72, 0.55)';
            ctx.lineWidth = 1.1;
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * TAU;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * (lm.r * 0.9), Math.sin(a) * (lm.r * 0.9));
                ctx.lineTo(Math.cos(a) * (lm.r * 1.45), Math.sin(a) * (lm.r * 1.45));
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    // 5) 运河混凝土双线护岸（入海自动截断）与清爽海湾波纹
    const rGeoms = field.rivers.map(rv => ({ rv, bank: traceRiverPoly(rv, bounds, W, H, 0, field) }));
    ctx.save();
    ctx.fillStyle = 'rgba(154, 198, 222, 0.22)';
    for (const { bank } of rGeoms) {
        ctx.beginPath();
        bank.polygon.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();
    for (let idx = 0; idx < rGeoms.length; idx++) {
        const { rv, bank } = rGeoms[idx];
        const others = field.rivers.filter((_, j) => j !== idx);
        // 城市护岸外堤线（遇到海域自动断开）
        const quay = traceRiverPoly(rv, bounds, W, H, 0.008, field);
        ctx.strokeStyle = rgba(pal.sketchInk, 0.42);
        ctx.lineWidth = 1.0;
        strokeDryBankRuns(ctx, quay.left, quay.leftWorld, others, field);
        strokeDryBankRuns(ctx, quay.right, quay.rightWorld, others, field);

        ctx.strokeStyle = rgba(pal.ink, 0.62);
        ctx.lineWidth = 1.65;
        strokeDryBankRuns(ctx, bank.left, bank.leftWorld, others, field);
        strokeDryBankRuns(ctx, bank.right, bank.rightWorld, others, field);
    }
    const sea = buildSeaCoast(field, bounds, W, H, 0);
    if (sea) {
        // 素描海域也保持淡淡的晴空海湾底色，并覆盖河尾，让河海交汇清清爽爽
        ctx.fillStyle = 'rgba(168, 212, 236, 0.34)';
        ctx.beginPath();
        sea.polygon.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgba(pal.ink, 0.58);
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        sea.coast.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
        // 沿岸浅水双线涟漪
        const seaWave = buildSeaCoast(field, bounds, W, H, 0.045);
        if (seaWave) {
            ctx.strokeStyle = 'rgba(96, 158, 198, 0.34)';
            ctx.lineWidth = 1.0;
            ctx.setLineDash([10, 8]);
            ctx.beginPath();
            seaWave.coast.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
            ctx.stroke();
            ctx.setLineDash([]);
        }
    }

    // 6) 跨城公路与站间干线
    for (const road of roads) {
        const pts = road.points.map(([wx, wy]) => toPx(wx, wy));
        if (pts.length < 2) continue;
        const mid = pts[Math.floor(pts.length / 2)];
        const w = seen.weightAt(mid[0], mid[1]);
        const rw = road.kind === 'street' ? 8.0 : 9.4;
        ctx.strokeStyle = strokeFor(mid[0], mid[1], 0.52, 0.30);
        ctx.lineWidth = rw + 2.2;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();

        ctx.strokeStyle = rgba(pal.roadFill, 0.72 + 0.26 * w);
        ctx.lineWidth = rw;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();

        ctx.strokeStyle = 'rgba(128, 138, 152, 0.46)';
        ctx.lineWidth = 0.9;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
        ctx.setLineDash([]);
    }

    // 7) 现代公路大桥
    for (const br of mf.bridges) {
        ctx.save();
        ctx.translate(br.px, br.py);
        ctx.rotate(br.angle);
        const L = br.halfSpan * 1.28;
        const B = Math.max(7.0, Math.min(11, bounds.pxPerUnit * 0.016));
        ctx.fillStyle = '#faf7f0';
        ctx.fillRect(-L - 2, -B, (L + 2) * 2, B * 2);
        ctx.strokeStyle = strokeFor(br.px, br.py, 0.84, 0.50);
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-L - 2, -B); ctx.lineTo(L + 2, -B);
        ctx.moveTo(-L - 2, B); ctx.lineTo(L + 2, B);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(130, 144, 158, 0.72)';
        ctx.lineWidth = 1.0;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(-L, 0); ctx.lineTo(L, 0);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }

    // 8) 黑白相间城市轻轨/电车轨线与站台双雨棚
    if (mf.railPoints.length >= 2) {
        ctx.strokeStyle = 'rgba(46, 56, 68, 0.82)';
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        mf.railPoints.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();

        ctx.strokeStyle = '#fbf8f2';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        mf.railPoints.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
        ctx.setLineDash([]);

        for (const [sx, sy] of mf.stationStops) {
            ctx.fillStyle = '#fbf8f2';
            ctx.strokeStyle = 'rgba(46, 56, 68, 0.88)';
            ctx.lineWidth = 1.8;
            roundedRectPath(ctx, sx - 11, sy - 5, 22, 10, 4);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#3b82b6';
            ctx.beginPath();
            ctx.arc(sx, sy, 2.6, 0, TAU);
            ctx.fill();
        }
    }

    // 9) 清爽公园树、行道樱树与郊野树点缀
    for (const tr of [...mf.parkTrees, ...mf.riverWalkTrees, ...mf.suburbanTrees]) {
        ctx.strokeStyle = strokeFor(tr.px, tr.py, 0.56, 0.28);
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.arc(tr.px, tr.py, tr.r * 0.92, 0, TAU);
        ctx.stroke();
    }

    // 10) 现代手账简洁双线城市图框、清爽水系注记、指北针与 A-F / 1-4 索引刻度（不画古风卷云与陈旧棕暗角）
    const riverNamed = atlas.nodes.find(n => /河|川|溪|渠|湾|江/.test(n.name));
    const riverLabel = riverNamed
        ? (riverNamed.name.match(/[\u4e00-\u9fa5]{1,3}(?:河|川|溪|渠|湾|江)/)?.[0] || '清河水道')
        : '清河水道';
    const mainPtsPx = field.rivers[0].points.map(([wx, wy]) => toPx(wx, wy));
    let bestRiverSpot = null;
    for (let i = Math.floor(mainPtsPx.length * 0.2); i < Math.floor(mainPtsPx.length * 0.8); i += 3) {
        const [rx, ry] = mainPtsPx[i];
        if (rx < 120 || rx > W - 120 || ry < 90 || ry > H - 90) continue;
        if (atlas.nodes.some(n => Math.hypot(n.px - rx, n.py - ry) < 105)) continue;
        const p0 = mainPtsPx[Math.max(0, i - 2)], p1 = mainPtsPx[Math.min(mainPtsPx.length - 1, i + 2)];
        let ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
        if (ang > Math.PI * 0.5) ang -= Math.PI;
        if (ang < -Math.PI * 0.5) ang += Math.PI;
        bestRiverSpot = { x: rx, y: ry, ang };
        break;
    }
    if (bestRiverSpot) {
        ctx.save();
        ctx.translate(bestRiverSpot.x, bestRiverSpot.y);
        ctx.rotate(bestRiverSpot.ang);
        ctx.font = 'italic 600 13px "PingFang SC", "Hiragino Sans GB", -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(246, 243, 236, 0.72)';
        ctx.strokeText(riverLabel, 0, -14);
        ctx.fillStyle = 'rgba(54, 108, 146, 0.86)';
        ctx.fillText(riverLabel, 0, -14);
        ctx.restore();
    }

    // 右下角极简手账指北标
    const nSpot = [[W - 74, H - 86], [74, H - 86], [W - 74, 86]].find(([nx, ny]) =>
        atlas.nodes.every(n => Math.hypot(n.px - nx, n.py - ny) > 85));
    if (nSpot) {
        const [nx, ny] = nSpot;
        ctx.save();
        ctx.translate(nx, ny);
        ctx.strokeStyle = rgba(pal.ink, 0.55);
        ctx.fillStyle = rgba(pal.ink, 0.72);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -13); ctx.lineTo(4.5, 4); ctx.lineTo(0, 1); ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -13); ctx.lineTo(-4.5, 4); ctx.lineTo(0, 1); ctx.closePath();
        ctx.stroke();
        ctx.font = '700 9px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('N', 0, -22);
        ctx.restore();
    }

    const mOut = 20, mIn = 28;
    ctx.strokeStyle = rgba(pal.ink, 0.62);
    ctx.lineWidth = 1.8;
    ctx.strokeRect(mOut, mOut, W - mOut * 2, H - mOut * 2);
    ctx.strokeStyle = rgba(pal.sketchInk, 0.36);
    ctx.lineWidth = 0.9;
    ctx.strokeRect(mIn, mIn, W - mIn * 2, H - mIn * 2);

    ctx.font = '600 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = rgba(pal.sketchInk, 0.65);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cols = ['A', 'B', 'C', 'D', 'E', 'F'];
    for (let i = 0; i < cols.length; i++) {
        const x = mIn + ((W - mIn * 2) * (i + 0.5)) / cols.length;
        ctx.fillText(cols[i], x, (mOut + mIn) * 0.5 + 0.5);
        ctx.fillText(cols[i], x, H - (mOut + mIn) * 0.5 + 0.5);
    }
    for (let i = 0; i < 4; i++) {
        const y = mIn + ((H - mIn * 2) * (i + 0.5)) / 4;
        ctx.fillText(String(i + 1), (mOut + mIn) * 0.5, y);
        ctx.fillText(String(i + 1), W - (mOut + mIn) * 0.5, y);
    }

    ctx.restore();
}

// ═══════════════════════════════════════════════════════════════════════════════
// 二、科幻深空全息战术蓝图（Sci-Fi Planetary / Colony Blueprint Renderer）
// ═══════════════════════════════════════════════════════════════════════════════
function octilinearRoute(pts) {
    if (!pts || pts.length < 2) return pts || [];
    // 将自由折线抽稀并规整为 45°/90° 战术管廊路径
    const out = [pts[0]];
    const stride = Math.max(1, Math.floor(pts.length / 7));
    for (let i = stride; i < pts.length; i += stride) {
        const prev = out[out.length - 1];
        const next = pts[Math.min(pts.length - 1, i)];
        const dx = next[0] - prev[0], dy = next[1] - prev[1];
        const ax = Math.abs(dx), ay = Math.abs(dy);
        const diag = Math.min(ax, ay);
        if (diag > 6 && Math.abs(ax - ay) > 8) {
            const mid = [prev[0] + Math.sign(dx) * diag, prev[1] + Math.sign(dy) * diag];
            out.push(mid);
        }
        out.push(next);
    }
    const last = pts[pts.length - 1];
    if (out[out.length - 1] !== last) out.push(last);
    return out;
}

function planScifiBlueprintFeatures(atlas, W, H) {
    const { field, bounds, nodes, settlements = [], roads } = atlas;
    const rng = createRandom(field.seed ^ 0x9e3779b9);
    const toPx = (wx, wy) => [
        ((wx - bounds.minWx) / bounds.spanW) * W,
        ((wy - bounds.minWy) / bounds.spanH) * H,
    ];
    const pxPerUnit = bounds.pxPerUnit;

    // 1) 全图高精度 Marching-Squares 地形等高线（彻底替代中世纪手绘山峰！）
    const GW = 112, GH = 70;
    const elevGrid = new Float32Array(GW * GH);
    for (let gy = 0; gy < GH; gy++) {
        const wy = bounds.minWy + (gy / (GH - 1)) * bounds.spanH;
        for (let gx = 0; gx < GW; gx++) {
            const wx = bounds.minWx + (gx / (GW - 1)) * bounds.spanW;
            elevGrid[gy * GW + gx] = field.elevationAt(wx, wy);
        }
    }
    const levels = [0.22, 0.34, 0.46, 0.58, 0.70];
    const contours = extractContourSegments(elevGrid, GW, GH, levels, W, H);

    // 高程标注点（在较高山脊处标注如 ▸ +620m）
    const elevTags = [];
    for (let gy = 6; gy < GH - 6; gy += 11) {
        for (let gx = 8; gx < GW - 8; gx += 14) {
            const v = elevGrid[gy * GW + gx];
            if (v < 0.52) continue;
            const px = (gx / (GW - 1)) * W, py = (gy / (GH - 1)) * H;
            if (nodes.some(n => Math.hypot(n.px - px, n.py - py) < 88)) continue;
            if (elevTags.some(t => Math.hypot(t.px - px, t.py - py) < 180)) continue;
            elevTags.push({ px, py, text: `▸ +${Math.round(v * 950)}m` });
        }
    }

    // 2) 六边形加压殖民地穹顶、独立工业前哨八角阵、异常信号扫描环、模块化舱体与星港停机坪
    const domes = [];
    const landingPads = [];
    const habPods = [];
    const solarArrays = [];
    const outpostPads = [];
    const anomalyRings = [];
    const padSeen = [];

    for (const st of settlements) {
        const sRng = rng.fork(`sf:${st.id}`);
        const radius = Math.max(66, Math.min(192, Math.max(st.rxPx, st.ryPx) * 1.12));
        domes.push({ px: st.px, py: st.py, r: radius, visited: st.visited, name: st.name });

        // 围绕聚落内部排布模块化切角舱体
        const podCount = Math.min(28, Math.max(8, Math.round(radius / 5.5)));
        for (let k = 0; k < podCount; k++) {
            const a = (k / podCount) * TAU + sRng.range(-0.15, 0.15);
            const rr = radius * sRng.range(0.24, 0.76);
            const px = st.px + Math.cos(a) * rr;
            const py = st.py + Math.sin(a) * rr * 0.88;
            if (nodes.some(n => Math.hypot(n.px - px, n.py - py) < 22)) continue;
            if (habPods.some(p => Math.hypot(p.px - px, p.py - py) < 19)) continue;
            const [wx, wy] = [bounds.minWx + (px / W) * bounds.spanW, bounds.minWy + (py / H) * bounds.spanH];
            if (field.waterInfoAt(wx, wy).inWater) continue;
            habPods.push({
                px, py,
                bw: sRng.range(11, 20),
                bh: sRng.range(8, 14),
                rot: (sRng.int(0, 3) * Math.PI) / 4,
            });
        }

        // 在穹顶边缘安放一座星港停机坪与一组太阳能光伏阵
        const padA = sRng.range(-0.5, 0.5);
        const padX = st.px + Math.cos(padA) * (radius + 26);
        const padY = st.py + Math.sin(padA) * (radius + 22);
        const [pwx, pwy] = [bounds.minWx + (padX / W) * bounds.spanW, bounds.minWy + (padY / H) * bounds.spanH];
        if (!field.waterInfoAt(pwx, pwy).inWater && padSeen.every(p => Math.hypot(p[0] - padX, p[1] - padY) > 70)) {
            landingPads.push({ px: padX, py: padY, r: 17 });
            padSeen.push([padX, padY]);
        }

        const solX = st.px - Math.cos(padA) * (radius + 32);
        const solY = st.py + Math.sin(padA + 0.9) * (radius + 24);
        const [swx, swy] = [bounds.minWx + (solX / W) * bounds.spanW, bounds.minWy + (solY / H) * bounds.spanH];
        if (!field.waterInfoAt(swx, swy).inWater) {
            solarArrays.push({ px: solX, py: solY, angle: Math.PI / 6 });
        }
    }
    for (const n of nodes) {
        if (n.category === 'station' && padSeen.every(p => Math.hypot(p[0] - n.px, p[1] - n.py) > 40)) {
            landingPads.push({ px: n.px, py: n.py, r: 22 });
            padSeen.push([n.px, n.py]);
        }
        const insideDome = domes.some(d => Math.hypot(d.px - n.px, d.py - n.py) < d.r * 1.15);
        if (!insideDome && (n.rumor || /信号|异常|遗迹/.test(n.name))) {
            anomalyRings.push({ px: n.px, py: n.py, r: 44 });
        } else if (!insideDome && n.category !== 'bridge' && n.category !== 'water_body') {
            outpostPads.push({ px: n.px, py: n.py, r: 34 });
        }
    }

    // 3) 生态隔离区几何点阵（替代有机圆树）
    const bioCells = [];
    for (let py = MARGIN + 48; py < H - MARGIN - 48; py += 38) {
        for (let px = MARGIN + 48; px < W - MARGIN - 48; px += 38) {
            const wx = bounds.minWx + (px / W) * bounds.spanW;
            const wy = bounds.minWy + (py / H) * bounds.spanH;
            if (field.waterInfoAt(wx, wy).inWater || field.elevationAt(wx, wy) > 0.52) continue;
            if (field.forestAt(wx, wy) < 0.30) continue;
            if (domes.some(d => Math.hypot(d.px - px, d.py - py) < d.r + 12)) continue;
            if (nodes.some(n => Math.hypot(n.px - px, n.py - py) < 34)) continue;
            bioCells.push({ px, py, r: 9.5 });
        }
    }

    // 4) 45° 折角磁浮管廊 + 跨渠栈桥
    const corridors = roads.map(r => ({
        ...r,
        pxPts: octilinearRoute(r.points.map(([wx, wy]) => toPx(wx, wy))),
    }));
    const bridges = [];
    for (const r of roads) {
        for (const br of r.bridges || []) {
            const [bx, by] = toPx(br.wx, br.wy);
            if (bridges.every(q => Math.hypot(q.px - bx, q.py - by) > 30)) {
                bridges.push({ px: bx, py: by, angle: br.angle, halfSpan: Math.max(18, pxPerUnit * 0.075) });
            }
        }
    }

    return { contours, elevTags, domes, landingPads, habPods, solarArrays, outpostPads, anomalyRings, bioCells, corridors, bridges };
}

function paintScifiActiveGlow(cctx, atlas, sf, W, H) {
    const { field, bounds } = atlas;
    // 1) 生态隔离区幽蓝翠绿全息色块
    for (const bc of sf.bioCells) {
        cctx.fillStyle = 'rgba(34, 156, 134, 0.34)';
        cctx.beginPath();
        for (let k = 0; k < 6; k++) {
            const a = (k / 6) * TAU;
            const x = bc.px + Math.cos(a) * bc.r, y = bc.py + Math.sin(a) * bc.r;
            if (k) cctx.lineTo(x, y); else cctx.moveTo(x, y);
        }
        cctx.closePath();
        cctx.fill();
    }

    // 2) 冷却水渠 / 海域霓虹靛蓝底光
    const sea = buildSeaCoast(field, bounds, W, H, 0);
    if (sea) {
        cctx.fillStyle = 'rgba(18, 92, 146, 0.65)';
        cctx.beginPath();
        sea.polygon.forEach(([x, y], i) => (i ? cctx.lineTo(x, y) : cctx.moveTo(x, y)));
        cctx.closePath();
        cctx.fill();
    }
    for (const rv of field.rivers) {
        const poly = traceRiverPoly(rv, bounds, W, H, 0).polygon;
        cctx.fillStyle = 'rgba(20, 108, 162, 0.68)';
        cctx.beginPath();
        poly.forEach(([x, y], i) => (i ? cctx.lineTo(x, y) : cctx.moveTo(x, y)));
        cctx.closePath();
        cctx.fill();
    }

    // 3) 六边形生态穹顶内部全息加压光晕
    for (const dm of sf.domes) {
        const gr = cctx.createRadialGradient(dm.px, dm.py, 4, dm.px, dm.py, dm.r);
        gr.addColorStop(0, 'rgba(56, 178, 242, 0.34)');
        gr.addColorStop(0.75, 'rgba(30, 114, 176, 0.22)');
        gr.addColorStop(1, 'rgba(24, 92, 146, 0.04)');
        cctx.fillStyle = gr;
        cctx.beginPath();
        for (let k = 0; k < 6; k++) {
            const a = (k / 6) * TAU;
            const x = dm.px + Math.cos(a) * dm.r, y = dm.py + Math.sin(a) * dm.r * 0.90;
            if (k) cctx.lineTo(x, y); else cctx.moveTo(x, y);
        }
        cctx.closePath();
        cctx.fill();
    }
}

function paintScifiBlueprintLinework(ctx, atlas, sf, seen, W, H) {
    const { field, bounds } = atlas;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1) 深空全息战术经纬坐标网格（64px 细网 + 192px 主网十字）
    ctx.strokeStyle = 'rgba(72, 134, 186, 0.11)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let x = MARGIN; x < W - MARGIN; x += 64) { ctx.moveTo(x, MARGIN); ctx.lineTo(x, H - MARGIN); }
    for (let y = MARGIN; y < H - MARGIN; y += 64) { ctx.moveTo(MARGIN, y); ctx.lineTo(W - MARGIN, y); }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(98, 178, 232, 0.28)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    for (let x = MARGIN + 64; x < W - MARGIN; x += 192) {
        for (let y = MARGIN + 64; y < H - MARGIN; y += 192) {
            ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y);
            ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5);
        }
    }
    ctx.stroke();

    // 2) Marching-Squares 精密地形等高线与高程标高注记
    const levels = [...sf.contours.keys()];
    levels.forEach((lv, idx) => {
        const segs = sf.contours.get(lv);
        const major = idx % 2 === 1;
        ctx.strokeStyle = major ? 'rgba(92, 184, 240, 0.34)' : 'rgba(68, 134, 186, 0.20)';
        ctx.lineWidth = major ? 1.25 : 0.75;
        ctx.beginPath();
        for (const [a, b] of segs) {
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
        }
        ctx.stroke();
    });

    ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(116, 196, 244, 0.56)';
    ctx.textAlign = 'center';
    for (const et of sf.elevTags) {
        ctx.fillText(et.text, et.px, et.py);
    }

    // 3) 生态隔离区六边形线框
    ctx.strokeStyle = 'rgba(62, 206, 176, 0.32)';
    ctx.lineWidth = 0.85;
    for (const bc of sf.bioCells) {
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) {
            const a = (k / 6) * TAU;
            const x = bc.px + Math.cos(a) * bc.r, y = bc.py + Math.sin(a) * bc.r;
            if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
    }

    // 4) 冷却水渠/水域矢量岸线与扫描线
    const rGeoms = field.rivers.map(rv => ({ rv, bank: traceRiverPoly(rv, bounds, W, H, 0) }));
    ctx.fillStyle = 'rgba(18, 86, 136, 0.24)';
    for (const { bank } of rGeoms) {
        ctx.beginPath();
        bank.polygon.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fill();
    }
    for (let idx = 0; idx < rGeoms.length; idx++) {
        const { rv, bank } = rGeoms[idx];
        const others = field.rivers.filter((_, j) => j !== idx);
        ctx.strokeStyle = 'rgba(112, 208, 255, 0.78)';
        ctx.lineWidth = 1.6;
        strokeDryBankRuns(ctx, bank.left, bank.leftWorld, others, field);
        strokeDryBankRuns(ctx, bank.right, bank.rightWorld, others, field);
        const center = rv.points.map(([wx, wy]) => [((wx - bounds.minWx) / bounds.spanW) * W, ((wy - bounds.minWy) / bounds.spanH) * H]);
        ctx.strokeStyle = 'rgba(112, 208, 255, 0.26)';
        ctx.lineWidth = 0.85;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        center.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
        ctx.setLineDash([]);
    }

    // 5) 45° 折角磁浮管廊与中继节点
    for (const cor of sf.corridors) {
        const pts = cor.pxPts;
        if (pts.length < 2) continue;
        const mid = pts[Math.floor(pts.length / 2)];
        const w = seen.weightAt(mid[0], mid[1]);
        ctx.strokeStyle = `rgba(24, 72, 112, ${0.55 + 0.35 * w})`;
        ctx.lineWidth = 7.2;
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();

        ctx.strokeStyle = `rgba(114, 212, 255, ${0.38 + 0.52 * w})`;
        ctx.lineWidth = 1.65;
        ctx.setLineDash(w < 0.25 && !cor.bothVisited ? [8, 6] : []);
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
        ctx.setLineDash([]);

        // 管廊折点菱形中继器
        ctx.fillStyle = `rgba(148, 224, 255, ${0.42 + 0.45 * w})`;
        for (let i = 1; i < pts.length - 1; i++) {
            const [nx, ny] = pts[i];
            ctx.beginPath();
            ctx.moveTo(nx, ny - 3.2); ctx.lineTo(nx + 3.2, ny); ctx.lineTo(nx, ny + 3.2); ctx.lineTo(nx - 3.2, ny);
            ctx.closePath();
            ctx.fill();
        }
    }

    for (const br of sf.bridges) {
        ctx.save();
        ctx.translate(br.px, br.py);
        ctx.rotate(br.angle);
        const L = br.halfSpan * 1.3;
        ctx.fillStyle = 'rgba(20, 52, 84, 0.92)';
        ctx.fillRect(-L, -6, L * 2, 12);
        ctx.strokeStyle = 'rgba(130, 222, 255, 0.90)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-L, -6, L * 2, 12);
        ctx.restore();
    }

    // 6) 六边形加压穹顶、径向桁架、太阳能光伏阵与星港停机坪
    for (const dm of sf.domes) {
        const w = seen.weightAt(dm.px, dm.py);
        ctx.save();
        ctx.translate(dm.px, dm.py);
        // 外环虚线雷达扫描圈
        ctx.strokeStyle = `rgba(92, 198, 252, ${0.24 + 0.28 * w})`;
        ctx.lineWidth = 1.0;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.ellipse(0, 0, dm.r * 1.14, dm.r * 1.02, 0, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);

        // 双线六边形穹顶外壳 + 内环压力圈 + 6 条径向桁架与气闸节点
        ctx.strokeStyle = `rgba(128, 222, 255, ${0.52 + 0.44 * w})`;
        ctx.lineWidth = 2.15;
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) {
            const a = (k / 6) * TAU;
            const x = Math.cos(a) * dm.r, y = Math.sin(a) * dm.r * 0.90;
            if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();

        ctx.strokeStyle = `rgba(104, 198, 246, ${0.24 + 0.24 * w})`;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) {
            const a = (k / 6) * TAU;
            const x = Math.cos(a) * dm.r * 0.66, y = Math.sin(a) * dm.r * 0.60;
            if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();

        ctx.strokeStyle = `rgba(98, 186, 236, ${0.20 + 0.20 * w})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
            const a = (k / 6) * TAU;
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * dm.r, Math.sin(a) * dm.r * 0.90);
        }
        ctx.stroke();
        // 六顶点气闸微标
        ctx.fillStyle = `rgba(164, 234, 255, ${0.55 + 0.35 * w})`;
        for (let k = 0; k < 6; k++) {
            const a = (k / 6) * TAU;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * dm.r, Math.sin(a) * dm.r * 0.90, 2.4, 0, TAU);
            ctx.fill();
        }
        ctx.restore();
    }

    // 独立工业/采矿前哨八角战术围框
    for (const op of sf.outpostPads || []) {
        ctx.save();
        ctx.translate(op.px, op.py);
        ctx.strokeStyle = 'rgba(116, 214, 255, 0.48)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let k = 0; k <= 8; k++) {
            const a = (k / 8) * TAU + Math.PI / 8;
            const x = Math.cos(a) * op.r, y = Math.sin(a) * op.r;
            if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
        ctx.strokeStyle = 'rgba(116, 214, 255, 0.24)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, op.r * 1.28, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }

    // 异常信号源 / 传闻遗迹琥珀全息扫描双环
    for (const ar of sf.anomalyRings || []) {
        ctx.save();
        ctx.translate(ar.px, ar.py);
        ctx.strokeStyle = 'rgba(246, 186, 84, 0.56)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, ar.r, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(246, 186, 84, 0.26)';
        ctx.setLineDash([3, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, ar.r * 1.48, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }

    // 切角模块化舱体
    for (const p of sf.habPods) {
        const w = seen.weightAt(p.px, p.py);
        const ch = Math.min(p.bw, p.bh) * 0.26;
        ctx.save();
        ctx.translate(p.px, p.py);
        ctx.rotate(p.rot);
        ctx.fillStyle = `rgba(38, 112, 162, ${0.38 + 0.42 * w})`;
        ctx.strokeStyle = `rgba(148, 224, 255, ${0.46 + 0.42 * w})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-p.bw / 2 + ch, -p.bh / 2); ctx.lineTo(p.bw / 2 - ch, -p.bh / 2);
        ctx.lineTo(p.bw / 2, -p.bh / 2 + ch); ctx.lineTo(p.bw / 2, p.bh / 2 - ch);
        ctx.lineTo(p.bw / 2 - ch, p.bh / 2); ctx.lineTo(-p.bw / 2 + ch, p.bh / 2);
        ctx.lineTo(-p.bw / 2, p.bh / 2 - ch); ctx.lineTo(-p.bw / 2, -p.bh / 2 + ch);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    // 太阳能光伏板阵列
    for (const sa of sf.solarArrays) {
        ctx.save();
        ctx.translate(sa.px, sa.py);
        ctx.rotate(sa.angle);
        ctx.fillStyle = 'rgba(34, 98, 158, 0.56)';
        ctx.strokeStyle = 'rgba(116, 206, 252, 0.68)';
        ctx.lineWidth = 0.9;
        for (let row = -1; row <= 1; row++) {
            ctx.fillRect(-16, row * 7 - 2.2, 32, 4.4);
            ctx.strokeRect(-16, row * 7 - 2.2, 32, 4.4);
        }
        ctx.restore();
    }

    // 星港停机坪（八角停机坪 + 内圆着陆环 + H 标识 + 4 向引导箭标）
    for (const lp of sf.landingPads) {
        ctx.save();
        ctx.translate(lp.px, lp.py);
        ctx.fillStyle = 'rgba(18, 46, 76, 0.86)';
        ctx.strokeStyle = 'rgba(144, 224, 255, 0.88)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let k = 0; k <= 8; k++) {
            const a = (k / 8) * TAU + Math.PI / 8;
            const x = Math.cos(a) * lp.r, y = Math.sin(a) * lp.r;
            if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(246, 190, 86, 0.82)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(0, 0, lp.r * 0.64, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-4, -5); ctx.lineTo(-4, 5);
        ctx.moveTo(4, -5); ctx.lineTo(4, 5);
        ctx.moveTo(-4, 0); ctx.lineTo(4, 0);
        ctx.stroke();
        ctx.restore();
    }

    // 7) 科幻全息战术框、四角括号、穹顶与水渠遥测标注及雷达风玫瑰
    ctx.font = '600 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    sf.domes.forEach((dm, i) => {
        const candidates = [
            [dm.px, dm.py - dm.r * 0.96 - 16],
            [dm.px, dm.py + dm.r * 0.96 + 16],
            [dm.px + dm.r + 68, dm.py - 12],
            [dm.px - dm.r - 68, dm.py - 12],
        ];
        const spot = candidates.find(([tx, ty]) =>
            tx > 120 && tx < W - 120 && ty > 56 && ty < H - 56
            && atlas.nodes.every(n => Math.hypot(n.px - tx, n.py - ty) > 82));
        if (spot) {
            ctx.fillStyle = 'rgba(132, 224, 255, 0.74)';
            ctx.fillText(`DOME-0${i + 1} // PRESSURIZED`, spot[0], spot[1]);
        }
    });

    const mainChanPx = field.rivers[0].points.map(([wx, wy]) => [
        ((wx - bounds.minWx) / bounds.spanW) * W,
        ((wy - bounds.minWy) / bounds.spanH) * H,
    ]);
    for (let i = Math.floor(mainChanPx.length * 0.25); i < Math.floor(mainChanPx.length * 0.75); i += 4) {
        const [cx, cy] = mainChanPx[i];
        if (cx < 140 || cx > W - 140 || cy < 90 || cy > H - 90) continue;
        if (atlas.nodes.some(n => Math.hypot(n.px - cx, n.py - cy) < 110)) continue;
        const p0 = mainChanPx[Math.max(0, i - 2)], p1 = mainChanPx[Math.min(mainChanPx.length - 1, i + 2)];
        let ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
        if (ang > Math.PI * 0.5) ang -= Math.PI;
        if (ang < -Math.PI * 0.5) ang += Math.PI;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.fillStyle = 'rgba(134, 224, 255, 0.78)';
        ctx.fillText('COOLANT CHANNEL // CH-01', 0, -14);
        ctx.restore();
        break;
    }

    const mOut = 20, mIn = 28;
    ctx.strokeStyle = 'rgba(104, 198, 248, 0.56)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(mOut, mOut, W - mOut * 2, H - mOut * 2);
    ctx.strokeStyle = 'rgba(72, 146, 204, 0.34)';
    ctx.lineWidth = 0.85;
    ctx.strokeRect(mIn, mIn, W - mIn * 2, H - mIn * 2);

    // 四角高光战术定位角标
    ctx.strokeStyle = 'rgba(156, 232, 255, 0.86)';
    ctx.lineWidth = 2.0;
    const arm = 18;
    ctx.beginPath();
    ctx.moveTo(mOut, mOut + arm); ctx.lineTo(mOut, mOut); ctx.lineTo(mOut + arm, mOut);
    ctx.moveTo(W - mOut - arm, mOut); ctx.lineTo(W - mOut, mOut); ctx.lineTo(W - mOut, mOut + arm);
    ctx.moveTo(mOut, H - mOut - arm); ctx.lineTo(mOut, H - mOut); ctx.lineTo(mOut + arm, H - mOut);
    ctx.moveTo(W - mOut - arm, H - mOut); ctx.lineTo(W - mOut, H - mOut); ctx.lineTo(W - mOut, H - mOut - arm);
    ctx.stroke();

    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(128, 206, 248, 0.66)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const secs = ['SEC-01', 'SEC-02', 'SEC-03', 'SEC-04', 'SEC-05', 'SEC-06'];
    for (let i = 0; i < secs.length; i++) {
        const x = mIn + ((W - mIn * 2) * (i + 0.5)) / secs.length;
        ctx.fillText(secs[i], x, (mOut + mIn) * 0.5 + 0.5);
        ctx.fillText(secs[i], x, H - (mOut + mIn) * 0.5 + 0.5);
    }
    const lats = ['A', 'B', 'C', 'D'];
    for (let i = 0; i < lats.length; i++) {
        const y = mIn + ((H - mIn * 2) * (i + 0.5)) / lats.length;
        ctx.fillText(lats[i], (mOut + mIn) * 0.5, y);
        ctx.fillText(lats[i], W - (mOut + mIn) * 0.5, y);
    }

    // 右下雷达遥测罗盘（含扫描扇区）
    const rx = W - 122, ry = H - 122;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.fillStyle = 'rgba(66, 186, 248, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 34, -Math.PI * 0.68, -Math.PI * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(112, 204, 250, 0.46)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, TAU);
    ctx.arc(0, 0, 21, 0, TAU);
    ctx.moveTo(-40, 0); ctx.lineTo(40, 0);
    ctx.moveTo(0, -40); ctx.lineTo(0, 40);
    ctx.stroke();
    ctx.fillStyle = 'rgba(148, 228, 255, 0.84)';
    ctx.fillText('N 000°', 0, -47);
    ctx.restore();

    ctx.restore();
}

// 统一分片入口：由 world-atlas-canvas.js 在 modern / scifi 世界观下无缝委派调用
function* renderModernOrScifiAtlasSteps(ctx, atlas, { worldview, pal, seen, scale, isSnow, createCanvas }) {
    const W = ATLAS_CANVAS_WIDTH;
    const H = ATLAS_CANVAS_HEIGHT;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    if (worldview === 'modern') {
        const mf = planModernCityFeatures(atlas, W, H);
        yield 'plan';

        const colorCanvas = createCanvas?.(W, H);
        const cctx = colorCanvas?.getContext?.('2d');
        if (cctx && seen.maskSmall) {
            paintModernWatercolor(cctx, atlas, mf, pal, W, H, createCanvas, isSnow);
            cctx.globalCompositeOperation = 'destination-in';
            cctx.imageSmoothingEnabled = true;
            cctx.drawImage(seen.maskSmall, 0, 0, W, H);
            cctx.globalCompositeOperation = 'source-over';
            ctx.save();
            ctx.globalCompositeOperation = 'multiply';
            ctx.drawImage(colorCanvas, 0, 0, W, H);
            ctx.restore();
            if (seen.ringSmall) {
                ctx.save();
                ctx.imageSmoothingEnabled = true;
                ctx.globalCompositeOperation = 'multiply';
                ctx.drawImage(seen.ringSmall, 0, 0, W, H);
                ctx.restore();
            }
        }
        yield 'watercolor';

        paintModernLinework(ctx, atlas, mf, pal, seen, W, H);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        yield 'linework';

        const lights = [];
        for (const n of atlas.nodes) {
            if (n.category === 'water_body') continue;
            lights.push({ x: n.px, y: n.py, r: n.visited ? 86 : 44, a: n.visited ? 0.78 : 0.34 });
        }
        for (let i = 0; i < mf.urbanBuildings.length; i += 4) {
            const b = mf.urbanBuildings[i];
            if (seen.weightAt(b.px, b.py) > 0.35) lights.push({ x: b.px, y: b.py, r: 24, a: 0.38 });
        }
        return lights;
    }

    // Sci-Fi Blueprint Pipeline
    const sf = planScifiBlueprintFeatures(atlas, W, H);
    yield 'plan';

    const glowCanvas = createCanvas?.(W, H);
    const gctx = glowCanvas?.getContext?.('2d');
    if (gctx && seen.maskSmall) {
        paintScifiActiveGlow(gctx, atlas, sf, W, H);
        gctx.globalCompositeOperation = 'destination-in';
        gctx.imageSmoothingEnabled = true;
        gctx.drawImage(seen.maskSmall, 0, 0, W, H);
        gctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(glowCanvas, 0, 0, W, H);
    }
    yield 'watercolor';

    paintScifiBlueprintLinework(ctx, atlas, sf, seen, W, H);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    yield 'linework';

    const lights = [];
    for (const n of atlas.nodes) {
        lights.push({ x: n.px, y: n.py, r: n.visited ? 92 : 48, a: n.visited ? 0.72 : 0.30 });
    }
    for (const lp of sf.landingPads) {
        lights.push({ x: lp.px, y: lp.py, r: 54, a: 0.56 });
    }
    return lights;
}

export { planModernCityFeatures, planScifiBlueprintFeatures, renderModernOrScifiAtlasSteps };
