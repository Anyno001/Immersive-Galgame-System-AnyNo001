// 四方世界风「随探索生长手绘水彩舆图」Canvas 2D 渲染引擎（v2 精绘版）：
// 1. 八大世界观纸张纤维底板（羊皮纸 / 宣纸 / 白棉纸 / 深空全息蓝图）与经纬刻度双线制图框；
// 2. 双态显影制图（Seen Mask）：已踏足处与行迹走廊晕开颗粒水彩设色与茶渍水痕，未踏足外围保持古铜钢笔素描与卷云留白；
// 3. 聚落城郭与坊市街巷：将同城地点聚合为暖赭石板广场、网状内街、顺街排布的坡屋顶院落群，并在奇幻/古风/大正/魔法世界观下砌筑有机石城墙、角楼与双阙城门楼；
// 4. 微地貌与山川水脉：阡陌农田分块设色与平行垄纹木篱、无内接穿线的顺滑支流汇流岸线、水岸芦苇浅滩、连绵山脉主脊与山口鞍部、沿河/沿山弧排淡墨自然地理注记。

import { createRandom, fbm2d, hashString } from './seed-random.js';
import { ATLAS_CANVAS_HEIGHT, ATLAS_CANVAS_WIDTH } from './world-atlas-field.js';
import { renderModernOrScifiAtlasSteps } from './world-atlas-modern-scifi.js';

const TAU = Math.PI * 2;
const MARGIN = 34;

export const ATLAS_PALETTES = Object.freeze({
    fantasy: {
        id: 'fantasy', scheme: 'light',
        paper: [235, 224, 200], ink: [46, 33, 22], sketchInk: [92, 74, 56],
        landLow: [204, 212, 168], landMid: [188, 198, 148], landHigh: [186, 170, 142],
        townWash: [224, 202, 166], wallFill: [204, 188, 162],
        cropTones: [[224, 198, 126], [198, 202, 136], [212, 184, 132]],
        waterDeep: [102, 152, 182], waterShallow: [138, 184, 204],
        forestWash: [136, 168, 118], treeFill: [122, 156, 104],
        roofs: [[182, 104, 78], [164, 118, 82], [128, 118, 108]],
        roadFill: [226, 208, 176], tideEdge: 'rgba(126, 96, 62, 0.26)',
        cloudFill: [241, 233, 215], vignette: 'rgba(38, 25, 14, 0.16)',
    },
    ancient: {
        id: 'ancient', scheme: 'light',
        paper: [240, 232, 214], ink: [38, 35, 31], sketchInk: [88, 82, 72],
        landLow: [198, 212, 184], landMid: [168, 196, 168], landHigh: [158, 178, 162],
        townWash: [224, 210, 184], wallFill: [186, 182, 170],
        cropTones: [[212, 204, 146], [178, 198, 152], [202, 188, 142]],
        waterDeep: [104, 148, 166], waterShallow: [144, 182, 194],
        forestWash: [128, 164, 136], treeFill: [112, 150, 122],
        roofs: [[106, 114, 120], [124, 128, 130], [152, 112, 88]],
        roadFill: [226, 214, 190], tideEdge: 'rgba(92, 104, 88, 0.24)',
        cloudFill: [246, 240, 226], vignette: 'rgba(32, 28, 22, 0.14)',
    },
    taisho: {
        id: 'taisho', scheme: 'light',
        paper: [240, 229, 214], ink: [52, 34, 38], sketchInk: [102, 78, 82],
        landLow: [208, 214, 182], landMid: [190, 198, 162], landHigh: [188, 172, 158],
        townWash: [228, 206, 186], wallFill: [198, 184, 174],
        cropTones: [[222, 200, 142], [192, 200, 148], [216, 182, 152]],
        waterDeep: [108, 148, 176], waterShallow: [148, 184, 204],
        forestWash: [148, 172, 134], treeFill: [196, 138, 150],
        roofs: [[158, 76, 84], [108, 112, 122], [156, 116, 86]],
        roadFill: [230, 214, 196], tideEdge: 'rgba(132, 78, 86, 0.22)',
        cloudFill: [246, 238, 226], vignette: 'rgba(44, 24, 28, 0.15)',
    },
    magic: {
        id: 'magic', scheme: 'light',
        paper: [234, 228, 218], ink: [38, 32, 58], sketchInk: [86, 78, 110],
        landLow: [194, 208, 192], landMid: [176, 190, 188], landHigh: [176, 168, 194],
        townWash: [218, 208, 198], wallFill: [192, 184, 204],
        cropTones: [[210, 198, 152], [176, 196, 172], [196, 182, 198]],
        waterDeep: [92, 136, 188], waterShallow: [132, 176, 216],
        forestWash: [126, 162, 152], treeFill: [114, 152, 146],
        roofs: [[102, 92, 148], [132, 102, 142], [92, 118, 146]],
        roadFill: [222, 214, 204], tideEdge: 'rgba(94, 82, 138, 0.24)',
        cloudFill: [242, 238, 232], vignette: 'rgba(28, 22, 48, 0.16)',
    },
    modern: {
        id: 'modern', scheme: 'light',
        paper: [246, 243, 236], ink: [42, 50, 62], sketchInk: [106, 116, 128],
        landLow: [212, 226, 196], landMid: [194, 214, 178], landHigh: [196, 194, 180],
        townWash: [232, 228, 218], wallFill: [208, 206, 200],
        cropTones: [[216, 212, 156], [186, 210, 162], [204, 204, 168]],
        waterDeep: [96, 164, 206], waterShallow: [142, 198, 228],
        forestWash: [146, 188, 138], treeFill: [130, 176, 124],
        roofs: [[188, 118, 96], [122, 142, 158], [168, 156, 138]],
        roadFill: [248, 246, 240], tideEdge: 'rgba(92, 114, 134, 0.16)',
        cloudFill: [250, 248, 244], vignette: 'rgba(24, 30, 38, 0.08)',
    },
    apocalypse: {
        id: 'apocalypse', scheme: 'light',
        paper: [222, 212, 192], ink: [46, 41, 35], sketchInk: [98, 90, 78],
        landLow: [194, 188, 156], landMid: [178, 170, 138], landHigh: [164, 148, 126],
        townWash: [198, 182, 158], wallFill: [172, 158, 138],
        cropTones: [[192, 176, 126], [174, 168, 124], [184, 158, 118]],
        waterDeep: [102, 128, 126], waterShallow: [132, 154, 148],
        forestWash: [138, 146, 110], treeFill: [124, 132, 98],
        roofs: [[148, 96, 72], [116, 110, 102], [134, 112, 84]],
        roadFill: [204, 192, 170], tideEdge: 'rgba(98, 82, 60, 0.26)',
        cloudFill: [230, 222, 206], vignette: 'rgba(36, 30, 22, 0.20)',
    },
    horror: {
        id: 'horror', scheme: 'light',
        paper: [220, 218, 212], ink: [36, 38, 42], sketchInk: [92, 96, 102],
        landLow: [182, 188, 176], landMid: [164, 172, 162], landHigh: [154, 156, 154],
        townWash: [196, 190, 184], wallFill: [168, 166, 162],
        cropTones: [[178, 176, 152], [162, 170, 152], [172, 164, 148]],
        waterDeep: [84, 106, 118], waterShallow: [114, 136, 146],
        forestWash: [118, 132, 118], treeFill: [102, 116, 104],
        roofs: [[112, 84, 86], [92, 96, 104], [108, 102, 96]],
        roadFill: [204, 200, 194], tideEdge: 'rgba(72, 76, 84, 0.26)',
        cloudFill: [228, 226, 222], vignette: 'rgba(18, 20, 24, 0.24)',
    },
    scifi: {
        id: 'scifi', scheme: 'dark',
        paper: [11, 20, 34], ink: [148, 220, 252], sketchInk: [68, 116, 154],
        landLow: [18, 38, 60], landMid: [24, 50, 78], landHigh: [34, 66, 98],
        townWash: [28, 62, 94], wallFill: [36, 82, 122],
        cropTones: [[28, 86, 98], [32, 74, 108], [24, 94, 88]],
        waterDeep: [14, 78, 118], waterShallow: [24, 108, 152],
        forestWash: [24, 76, 84], treeFill: [34, 112, 118],
        roofs: [[46, 118, 164], [62, 96, 148], [38, 136, 148]],
        roadFill: [42, 88, 128], tideEdge: 'rgba(96, 194, 248, 0.36)',
        cloudFill: [10, 17, 29], vignette: 'rgba(4, 8, 16, 0.36)',
    },
});

export function getAtlasPalette(worldview = 'fantasy') {
    if (worldview === 'wafu') return ATLAS_PALETTES.taisho;
    return ATLAS_PALETTES[worldview] || ATLAS_PALETTES.fantasy;
}

const PAPER_TILES = new Map();
let ATLAS_BLOTCH = null;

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

function pointInPoly(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
}

function traceClosedSmoothPoly(ctx, pts) {
    if (!pts || pts.length < 3) return;
    const n = pts.length;
    const mid0 = [(pts[n - 1][0] + pts[0][0]) * 0.5, (pts[n - 1][1] + pts[0][1]) * 0.5];
    ctx.beginPath();
    ctx.moveTo(mid0[0], mid0[1]);
    for (let i = 0; i < n; i++) {
        const p = pts[i];
        const next = pts[(i + 1) % n];
        ctx.quadraticCurveTo(p[0], p[1], (p[0] + next[0]) * 0.5, (p[1] + next[1]) * 0.5);
    }
    ctx.closePath();
}

function getAtlasPaperTile(pal, createCanvas) {
    if (PAPER_TILES.has(pal.id)) return PAPER_TILES.get(pal.id);
    const N = 256;
    const c = createCanvas?.(N, N);
    const g = c?.getContext?.('2d');
    if (!g) return null;
    const img = g.createImageData(N, N);
    const [pr, pg, pb] = pal.paper;
    const amp = pal.id === 'modern' ? 7 : pal.scheme === 'dark' ? 5 : 14;
    for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
            const coarse = fbm2d(x / 44, y / 44, 29, 3) - 0.5;
            const fine = fbm2d(x / 7, y / 7, 61, 2) - 0.5;
            const d = coarse * amp + fine * (amp * 0.45);
            const i = (y * N + x) * 4;
            img.data[i] = Math.max(0, Math.min(255, Math.round(pr + d)));
            img.data[i + 1] = Math.max(0, Math.min(255, Math.round(pg + d * 0.95)));
            img.data[i + 2] = Math.max(0, Math.min(255, Math.round(pb + d * 0.88)));
            img.data[i + 3] = 255;
        }
    }
    g.putImageData(img, 0, 0);
    PAPER_TILES.set(pal.id, c);
    return c;
}

function getAtlasBlotch(createCanvas) {
    if (ATLAS_BLOTCH) return ATLAS_BLOTCH;
    const N = 256;
    const c = createCanvas?.(N, N);
    const g = c?.getContext?.('2d');
    if (!g) return null;
    const img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
            const v = fbm2d(x / 36, y / 36, 83, 4) * 0.72 + fbm2d(x / 10, y / 10, 97, 2) * 0.28;
            const i = (y * N + x) * 4;
            img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
            img.data[i + 3] = Math.round(255 * Math.max(0.28, Math.min(1, 0.68 + (v - 0.5) * 1.25)));
        }
    }
    g.putImageData(img, 0, 0);
    ATLAS_BLOTCH = c;
    return c;
}

// 生成「已踏足水彩显影蒙版」、平滑水渍浓圈层与低分辨率权重场
function buildSeenMask(atlas, pal, W, H, createCanvas) {
    const GW = 240, GH = 150;
    const weights = new Float32Array(GW * GH);
    const { bounds, nodes, settlements = [], walkedEdges, field } = atlas;
    const pxPerUnit = bounds.pxPerUnit;

    const visitedNodes = nodes.filter(n => n.visited);
    const spots = visitedNodes.map(n => {
        const baseKm = n.category === 'castle' ? 0.64 : n.category === 'guild' || n.category === 'tavern' ? 0.48 : 0.40;
        const rPx = Math.max(165, Math.min(395, Math.max(baseKm * pxPerUnit, W * 0.145)));
        return { x: n.px, y: n.py, r: rPx };
    });
    // 若聚落已踏足，将整座城郭包入水彩显影范围，避免半座城池上色、半座城墙留白
    for (const st of settlements) {
        if (st.visited) {
            spots.push({ x: st.px, y: st.py, r: Math.max(180, Math.max(st.rxPx, st.ryPx) * 1.55) });
        }
    }

    const walkSegs = [];
    for (const edge of walkedEdges) {
        for (let i = 0; i + 1 < edge.points.length; i++) {
            const ax = ((edge.points[i][0] - bounds.minWx) / bounds.spanW) * W;
            const ay = ((edge.points[i][1] - bounds.minWy) / bounds.spanH) * H;
            const bx = ((edge.points[i + 1][0] - bounds.minWx) / bounds.spanW) * W;
            const by = ((edge.points[i + 1][1] - bounds.minWy) / bounds.spanH) * H;
            walkSegs.push([ax, ay, bx, by]);
        }
    }
    const corridorR = Math.max(94, Math.min(190, pxPerUnit * 0.26));

    const segDist = (px, py, ax, ay, bx, by) => {
        const dx = bx - ax, dy = by - ay;
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(px - ax - t * dx, py - ay - t * dy);
    };

    for (let gy = 0; gy < GH; gy++) {
        const py = ((gy + 0.5) / GH) * H;
        for (let gx = 0; gx < GW; gx++) {
            const px = ((gx + 0.5) / GW) * W;
            const wobble = (fbm2d(gx / 16, gy / 16, field.seedSalt + 307, 3) - 0.5) * 0.36;
            let best = 0;
            for (const s of spots) {
                const d = Math.hypot(px - s.x, py - s.y) / (s.r * (1 + wobble));
                if (d < 1.25) {
                    const v = 1 - Math.max(0, Math.min(1, (d - 0.58) / 0.62));
                    if (v > best) best = v;
                }
            }
            for (const [ax, ay, bx, by] of walkSegs) {
                const d = segDist(px, py, ax, ay, bx, by) / (corridorR * (1 + wobble * 0.7));
                if (d < 1.25) {
                    const v = 1 - Math.max(0, Math.min(1, (d - 0.52) / 0.66));
                    if (v > best) best = v;
                }
            }
            const edgeDist = Math.min(px - MARGIN, W - MARGIN - px, py - MARGIN, H - MARGIN - py);
            const edgeFade = Math.max(0, Math.min(1, edgeDist / 60));
            weights[gy * GW + gx] = best * best * (3 - 2 * best) * edgeFade;
        }
    }

    const maskSmall = createCanvas?.(GW, GH);
    const mg = maskSmall?.getContext?.('2d');
    const ringSmall = createCanvas?.(GW, GH);
    const rg = ringSmall?.getContext?.('2d');
    const stainRgb = pal.scheme === 'dark' ? pal.ink : mixRgb(pal.townWash, pal.sketchInk, 0.48);

    if (mg) {
        const img = mg.createImageData(GW, GH);
        const rImg = rg ? rg.createImageData(GW, GH) : null;
        for (let gy = 0; gy < GH; gy++) {
            for (let gx = 0; gx < GW; gx++) {
                const i = gy * GW + gx;
                const w = weights[i];
                img.data[i * 4] = 255;
                img.data[i * 4 + 1] = 255;
                img.data[i * 4 + 2] = 255;
                img.data[i * 4 + 3] = Math.round(w * 255);
                if (rImg) {
                    const t = (w - 0.10) / 0.34;
                    const bell = (t > 0 && t < 1) ? Math.pow(Math.sin(t * Math.PI), 1.6) : 0;
                    const grain = 0.55 + 0.45 * fbm2d(gx / 7.5, gy / 7.5, field.seedSalt + 419, 2);
                    rImg.data[i * 4] = stainRgb[0];
                    rImg.data[i * 4 + 1] = stainRgb[1];
                    rImg.data[i * 4 + 2] = stainRgb[2];
                    rImg.data[i * 4 + 3] = Math.round(bell * grain * 44);
                }
            }
        }
        mg.putImageData(img, 0, 0);
        if (rg && rImg) rg.putImageData(rImg, 0, 0);
    }

    const weightAt = (px, py) => {
        const gx = Math.max(0, Math.min(GW - 1, Math.floor((px / W) * GW)));
        const gy = Math.max(0, Math.min(GH - 1, Math.floor((py / H) * GH)));
        return weights[gy * GW + gx];
    };

    return { maskSmall, ringSmall, weights, GW, GH, weightAt };
}

// 预生成聚落坊市院落、内街、阡陌农田、芦苇浅滩、遗迹石柱、连绵山脊与桥梁码头
function planCartographicFeatures(atlas, W, H, worldview = 'fantasy') {
    const { field, bounds, nodes, settlements = [], roads } = atlas;
    const rng = createRandom(field.seed ^ 0x5bd1e995);
    const toPx = (wx, wy) => [
        ((wx - bounds.minWx) / bounds.spanW) * W,
        ((wy - bounds.minWy) / bounds.spanH) * H,
    ];
    const toWorld = (px, py) => [
        bounds.minWx + (px / W) * bounds.spanW,
        bounds.minWy + (py / H) * bounds.spanH,
    ];
    const pxPerUnit = bounds.pxPerUnit;

    const roadSegsPx = [];
    for (const r of roads) {
        const pts = r.points.map(([wx, wy]) => toPx(wx, wy));
        for (let i = 0; i + 1 < pts.length; i++) {
            roadSegsPx.push([pts[i], pts[i + 1]]);
        }
    }

    // 1) 为每座聚落生成内街骨架与顺街排布的建筑群（modern 与 scifi 已由专属引擎独立渲染）
    const townLanes = [];
    const buildings = [];
    const placedBoxes = [];
    const bScale = Math.max(9.5, Math.min(25, pxPerUnit * 0.027));

    const nearestSegInfo = (px, py, extraSegs) => {
        let best = { d: Infinity, ang: 0 };
        for (const list of [extraSegs, roadSegsPx]) {
            for (const [a, b] of list) {
                const dx = b[0] - a[0], dy = b[1] - a[1];
                const len2 = dx * dx + dy * dy;
                if (len2 < 1) continue;
                const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / len2));
                const d = Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
                if (d < best.d) best = { d, ang: Math.atan2(dy, dx) };
            }
        }
        return best;
    };

    for (const st of settlements) {
        const stRng = rng.fork(`st:${st.id}`);
        const localSegs = [];
        const baseA = stRng.range(-0.35, 0.35);
        const axes = [baseA, baseA + Math.PI * 0.5];
        if (st.members.length >= 3) axes.push(baseA + Math.PI * 0.26);
        for (const a of axes) {
            const rLenX = st.rxPx * 0.80;
            const rLenY = st.ryPx * 0.80;
            const p0 = [st.px - Math.cos(a) * rLenX, st.py - Math.sin(a) * rLenY];
            const p1 = [st.px + Math.cos(a) * rLenX, st.py + Math.sin(a) * rLenY];
            const [w0x, w0y] = toWorld(p0[0], p0[1]);
            const [w1x, w1y] = toWorld(p1[0], p1[1]);
            if (!field.waterInfoAt(w0x, w0y).inWater && !field.waterInfoAt(w1x, w1y).inWater) {
                const mid = [
                    (p0[0] + p1[0]) * 0.5 + stRng.range(-7, 7),
                    (p0[1] + p1[1]) * 0.5 + stRng.range(-7, 7),
                ];
                townLanes.push([p0, mid, p1]);
                localSegs.push([p0, mid], [mid, p1]);
            }
        }

        // 在聚落城垣轮廓内顺街生成古典坡屋顶与 L 形院落群
        const areaFactor = Math.max(1, (st.rxPx * st.ryPx) / (95 * 95));
        const targetCount = Math.min(85, Math.round(18 * areaFactor + st.members.length * 10));

        for (let attempt = 0; attempt < targetCount * 4 && buildings.length < 360; attempt++) {
            const ang = stRng.next() * TAU;
            const rad = Math.pow(stRng.next(), 0.58) * 0.88;
            const px = st.px + Math.cos(ang) * st.rxPx * rad;
            const py = st.py + Math.sin(ang) * st.ryPx * rad;
            if (px < MARGIN + 22 || px > W - MARGIN - 22 || py < MARGIN + 22 || py > H - MARGIN - 22) continue;
            if (!pointInPoly(px, py, st.wallPx)) continue;

            const [wx, wy] = toWorld(px, py);
            const wi = field.waterInfoAt(wx, wy);
            if (wi.inWater || wi.distToWater < 0.032) continue;
            if (field.elevationAt(wx, wy) > 0.54) continue;

            if (nodes.some(n => Math.hypot(n.px - px, n.py - py) < bScale * 1.05)) continue;
            const seg = nearestSegInfo(px, py, localSegs);
            if (seg.d < Math.max(4.6, bScale * 0.34)) continue;

            const isLandmarkSide = st.members.some(n => (n.category === 'castle' || n.category === 'guild' || n.category === 'academy') && Math.hypot(n.px - px, n.py - py) < bScale * 2.5);
            const bw = bScale * (isLandmarkSide ? stRng.range(1.08, 1.55) : stRng.range(0.76, 1.36));
            const bh = bScale * (isLandmarkSide ? stRng.range(0.72, 1.04) : stRng.range(0.54, 0.90));
            const clearR = Math.max(bw, bh) * 0.52;
            if (placedBoxes.some(b => Math.hypot(b.px - px, b.py - py) < (b.r + clearR))) continue;

            const streetAlign = seg.d < 90 ? seg.ang + (stRng.chance(0.28) ? Math.PI * 0.5 : 0) : baseA;
            const rot = streetAlign + stRng.range(-0.07, 0.07);
            const shape = (isLandmarkSide && stRng.chance(0.32)) ? 'L' : (stRng.chance(0.18) ? 'L' : 'gable');
            const roofTone = stRng.int(0, 2);

            placedBoxes.push({ px, py, r: clearR });
            buildings.push({ px, py, bw, bh, rot, shape, roofTone });
        }
    }

    // 2) 阡陌农田地块（围绕 farm 农庄麦田地点 + 城垣外向阳平缓郊野自动铺展分块垄田与风车/木篱）
    const farmlands = [];
    const windmills = [];
    const farmAnchors = [];
    for (const n of nodes) {
        if (n.category === 'farm') {
            farmAnchors.push({ px: n.px, py: n.py, count: 6, primary: true, key: n.pKey });
        }
    }
    // 在古典/奇幻/大正世界观下，若聚落城外有开阔平地，也在城郭外缘点缀 2~3 片近郊良田过渡带（现代/科幻不自动铺农田）
    if (worldview !== 'modern' && worldview !== 'scifi' && worldview !== 'horror') {
        for (const st of settlements.slice(0, 2)) {
            const outA = rng.fork(`outfarm:${st.id}`).range(-0.6, 0.6);
            const fx = st.px + Math.cos(outA) * (st.rxPx + 54);
            const fy = st.py + Math.sin(outA) * (st.ryPx + 42);
            const [fwx, fwy] = toWorld(fx, fy);
            const fwi = field.waterInfoAt(fwx, fwy);
            if (!fwi.inWater && fwi.distToWater > 0.05 && field.elevationAt(fwx, fwy) < 0.30) {
                farmAnchors.push({ px: fx, py: fy, count: 3, primary: false, key: st.id });
            }
        }
    }

    const plotSizeBase = Math.max(24, Math.min(52, pxPerUnit * 0.082));
    for (const fa of farmAnchors) {
        const fRng = rng.fork(`farm:${fa.key}`);
        const gridAngle = fRng.range(-0.32, 0.32);
        const ux = Math.cos(gridAngle), uy = Math.sin(gridAngle);
        const vx = -uy, vy = ux;
        let placedPlots = 0;

        for (let row = -1; row <= 1 && placedPlots < fa.count; row++) {
            for (let col = -1; col <= 1 && placedPlots < fa.count; col++) {
                if (!fa.primary && Math.abs(row) + Math.abs(col) > 1) continue;
                const pw = plotSizeBase * fRng.range(0.84, 1.24);
                const ph = plotSizeBase * fRng.range(0.68, 1.05);
                const cx = fa.px + ux * col * (pw + 5) + vx * row * (ph + 5) + fRng.range(-4, 4);
                const cy = fa.py + uy * col * (pw + 5) + vy * row * (ph + 5) + fRng.range(-4, 4);
                if (cx < MARGIN + 30 || cx > W - MARGIN - 30 || cy < MARGIN + 30 || cy > H - MARGIN - 30) continue;
                if (settlements.some(st => pointInPoly(cx, cy, st.wallPx))) continue;

                const [wx, wy] = toWorld(cx, cy);
                const wi = field.waterInfoAt(wx, wy);
                if (wi.inWater || wi.distToWater < 0.042 || field.elevationAt(wx, wy) > 0.36) continue;
                if (nearestSegInfo(cx, cy, []).d < pw * 0.35) continue;

                const hw = pw * 0.48, hh = ph * 0.46;
                const corners = [
                    [-hw + fRng.range(-3, 3), -hh + fRng.range(-2, 2)],
                    [hw + fRng.range(-3, 3), -hh + fRng.range(-2, 2)],
                    [hw + fRng.range(-3, 3), hh + fRng.range(-2, 2)],
                    [-hw + fRng.range(-3, 3), hh + fRng.range(-2, 2)],
                ].map(([lx, ly]) => [cx + ux * lx + vx * ly, cy + uy * lx + vy * ly]);

                farmlands.push({
                    cx,
                    cy,
                    r: Math.max(pw, ph) * 0.62,
                    poly: corners,
                    furrowAngle: gridAngle + (fRng.chance(0.5) ? 0 : Math.PI * 0.5),
                    tone: fRng.int(0, 2),
                    hasFence: fRng.chance(0.65),
                });
                placedPlots++;
            }
        }
        if (fa.primary && placedPlots > 0 && worldview !== 'modern' && worldview !== 'scifi') {
            windmills.push({ px: fa.px + plotSizeBase * 0.45, py: fa.py - plotSizeBase * 0.35 });
        }
    }

    // 3) 有机成脉的手绘群山（主峰 + 护翼次峰 + 缓坡丘陵 + 连绵鞍部山脊，以山谷走廊噪波自然留白，彻底告别单调均布三角墙！）
    const peaks = [];
    const stepPx = 56;
    for (let py = MARGIN + 48; py < H - MARGIN - 48; py += stepPx) {
        for (let px = MARGIN + 48; px < W - MARGIN - 48; px += stepPx) {
            const jx = px + rng.range(-20, 20);
            const jy = py + rng.range(-18, 18);
            const [wx, wy] = toWorld(jx, jy);
            const wi = field.waterInfoAt(wx, wy);
            if (wi.inWater || wi.distToWater < 0.08) continue;
            const elev = field.elevationAt(wx, wy);
            if (elev < 0.33) continue;
            if (nodes.some(n => Math.hypot(n.px - jx, n.py - jy) < 58)) continue;
            if (settlements.some(st => pointInPoly(jx, jy, st.wallPx))) continue;
            if (farmlands.some(fm => Math.hypot(fm.cx - jx, fm.cy - jy) < fm.r + 20)) continue;
            const roadClear = nearestSegInfo(jx, jy, []).d;
            if (roadClear < 28) continue;

            // 山脊带走廊调制：在高地区域自然切割出开阔谷地与缓坡草甸，仅在真正山脉脊带上成串起峰
            const valleyBand = fbm2d(wx * 0.42 + 9.2, wy * 0.42 - 4.8, field.seedSalt + 137, 2);
            const isMtn = elev >= 0.48 && roadClear >= 38 && valleyBand > 0.36;
            const isGrand = isMtn && elev >= 0.58 && valleyBand > 0.54;
            if (!isMtn && valleyBand < 0.28) continue;

            const minSpacing = isGrand ? 76 : isMtn ? 56 : 58;
            if (peaks.some(p => Math.hypot(p.px - jx, p.py - jy) < minSpacing)) continue;

            const kind = isGrand ? 'grand' : isMtn ? 'mountain' : 'hill';
            const sizeScale = isGrand ? rng.range(1.26, 1.56) : isMtn ? rng.range(0.84, 1.16) : 1;
            peaks.push({
                px: jx,
                py: jy,
                elev,
                kind,
                w: isMtn ? rng.range(58, 86) * sizeScale * (0.76 + elev * 0.42) : rng.range(42, 68),
                h: isMtn ? rng.range(28, 44) * sizeScale * (0.76 + elev * 0.48) : rng.range(11, 18),
                skew: rng.range(-0.18, 0.18),
                spineDrift: rng.range(-0.16, 0.16),
                shoulderSide: (isGrand || rng.chance(0.58)) ? (rng.chance(0.5) ? 1 : -1) : 0,
                twinShoulder: isGrand && rng.chance(0.55),
            });
        }
    }
    peaks.sort((a, b) => a.py - b.py);
    const mtnPeaks = peaks.filter(p => p.kind === 'mountain' || p.kind === 'grand');

    // 为邻近且共享高地鞍部的主峰之间生成柔和山脊线（自两峰侧肩自然衔接，绝不跨过低谷或穿入峰腹）
    const ridgeChains = [];
    const ridgeDeg = new Map();
    for (let i = 0; i < mtnPeaks.length; i++) {
        const a = mtnPeaks[i];
        for (let j = i + 1; j < mtnPeaks.length; j++) {
            const b = mtnPeaks[j];
            const dx = b.px - a.px, dy = b.py - a.py;
            const d = Math.hypot(dx, dy);
            if (d < 54 || d > 118) continue;
            if ((ridgeDeg.get(i) || 0) >= 2 || (ridgeDeg.get(j) || 0) >= 2) continue;
            const mx = (a.px + b.px) * 0.5;
            const my = (a.py + b.py) * 0.5;
            const [mwx, mwy] = toWorld(mx, my);
            if (field.elevationAt(mwx, mwy) < 0.46) continue;
            if (nodes.some(n => Math.hypot(n.px - mx, n.py - my) < 50)) continue;
            if (nearestSegInfo(mx, my, []).d < 28) continue;
            const ux = dx / d, uy = dy / d;
            const ax = a.px + ux * (a.w * 0.34);
            const ay = a.py + uy * (a.h * 0.24) + a.h * 0.08;
            const bx = b.px - ux * (b.w * 0.34);
            const by = b.py - uy * (b.h * 0.24) + b.h * 0.08;
            if (Math.hypot(bx - ax, by - ay) < 16) continue;
            ridgeChains.push({
                ax,
                ay,
                sx: (ax + bx) * 0.5,
                sy: (ay + by) * 0.5 + Math.min(11, d * 0.09),
                bx,
                by,
            });
            ridgeDeg.set(i, (ridgeDeg.get(i) || 0) + 1);
            ridgeDeg.set(j, (ridgeDeg.get(j) || 0) + 1);
        }
    }

    // 3.5) 内陆镜湖 / 山间碧潭（在开阔低洼谷地或平原留白处自然缀入 1~2 处有机手绘湖泊，丰富大尺度构图）
    const inlandLakes = [];
    const lakeCandidates = [];
    for (let py = MARGIN + 120; py < H - MARGIN - 120; py += 92) {
        for (let px = MARGIN + 140; px < W - MARGIN - 140; px += 116) {
            const jx = px + rng.range(-26, 26);
            const jy = py + rng.range(-22, 22);
            const [wx, wy] = toWorld(jx, jy);
            const wi = field.waterInfoAt(wx, wy);
            if (wi.inWater || wi.distToWater < 0.28) continue;
            const elev = field.elevationAt(wx, wy);
            if (elev > 0.30) continue;
            if (nodes.some(n => Math.hypot(n.px - jx, n.py - jy) < 115)) continue;
            if (settlements.some(st => Math.hypot(st.px - jx, st.py - jy) < Math.max(st.rxPx, st.ryPx) + 88)) continue;
            if (farmlands.some(fm => Math.hypot(fm.cx - jx, fm.cy - jy) < fm.r + 54)) continue;
            if (peaks.some(p => Math.hypot(p.px - jx, p.py - jy) < 76)) continue;
            if (nearestSegInfo(jx, jy, []).d < 62) continue;
            lakeCandidates.push({ px: jx, py: jy, score: (0.32 - elev) + wi.distToWater * 0.35 + rng.range(0, 0.08) });
        }
    }
    lakeCandidates.sort((a, b) => b.score - a.score);
    for (const cand of lakeCandidates) {
        if (inlandLakes.length >= 2) break;
        if (inlandLakes.some(lk => Math.hypot(lk.px - cand.px, lk.py - cand.py) < 340)) continue;
        const lRng = rng.fork(`lake:${inlandLakes.length}`);
        const rx = lRng.range(42, 68);
        const ry = lRng.range(24, 40);
        const rot = lRng.range(-0.45, 0.45);
        const pts = [];
        const segs = 16;
        for (let k = 0; k < segs; k++) {
            const a = (k / segs) * TAU;
            const wobble = 1 + 0.16 * Math.sin(a * 2 + lRng.seed) + 0.11 * Math.cos(a * 3 - 0.8);
            const lx = Math.cos(a) * rx * wobble;
            const ly = Math.sin(a) * ry * wobble;
            pts.push([
                cand.px + lx * Math.cos(rot) - ly * Math.sin(rot),
                cand.py + lx * Math.sin(rot) + ly * Math.cos(rot),
            ]);
        }
        inlandLakes.push({ px: cand.px, py: cand.py, rx, ry, rot, poly: pts });
    }

    // 4) 手绘连绵林海团块 + 山麓高地针叶松林（严格避开湖泊、城郭与道路）
    const rawTrees = [];
    const conifers = [];
    const treeStep = 31;
    for (let py = MARGIN + 34; py < H - MARGIN - 34; py += treeStep) {
        for (let px = MARGIN + 34; px < W - MARGIN - 34; px += treeStep) {
            const jx = px + rng.range(-11, 11);
            const jy = py + rng.range(-11, 11);
            const [wx, wy] = toWorld(jx, jy);
            const wi = field.waterInfoAt(wx, wy);
            if (wi.inWater || wi.distToWater < 0.032) continue;
            const elev = field.elevationAt(wx, wy);
            const fVal = field.forestAt(wx, wy);
            const nearForestPin = nodes.some(n => n.category === 'forest' && Math.hypot(n.px - jx, n.py - jy) < 92);
            if (fVal < 0.24 && !nearForestPin) continue;
            if (elev > 0.56) continue;
            if (nodes.some(n => Math.hypot(n.px - jx, n.py - jy) < 30)) continue;
            if (settlements.some(st => pointInPoly(jx, jy, st.wallPx))) continue;
            if (inlandLakes.some(lk => Math.hypot(lk.px - jx, lk.py - jy) < Math.max(lk.rx, lk.ry) + 16)) continue;
            if (farmlands.some(fm => Math.hypot(fm.cx - jx, fm.cy - jy) < fm.r + 10)) continue;
            if (placedBoxes.some(b => Math.hypot(b.px - jx, b.py - jy) < b.r + 12)) continue;
            if (nearestSegInfo(jx, jy, []).d < 14) continue;

            // 高地山麓（elev >= 0.37）零星缀入尖塔松柏针叶树，强化山林过渡层次
            if (elev >= 0.37 && fVal >= 0.28 && rng.chance(0.42)) {
                if (peaks.every(p => Math.hypot(p.px - jx, p.py - jy) > 22)) {
                    conifers.push({ px: jx, py: jy, h: rng.range(13, 21), w: rng.range(8.5, 13) });
                }
                continue;
            }

            const r = rng.range(9.2, 14.8) * (nearForestPin ? 1.14 : 1);
            rawTrees.push({
                px: jx,
                py: jy,
                r,
                canopyR: r * 1.72,
                lobes: rng.int(4, 6),
                seed: rng.int(1, 9999),
                accent: worldview === 'taisho' && rng.chance(0.38),
                toneShift: rng.range(-0.18, 0.18),
            });
        }
    }
    conifers.sort((a, b) => a.py - b.py);

    const tCount = rawTrees.length;
    const tParent = Array.from({ length: tCount }, (_, i) => i);
    const tFind = x => (tParent[x] === x ? x : (tParent[x] = tFind(tParent[x])));
    for (let i = 0; i < tCount; i++) {
        for (let j = i + 1; j < tCount; j++) {
            const d = Math.hypot(rawTrees[i].px - rawTrees[j].px, rawTrees[i].py - rawTrees[j].py);
            if (d < (rawTrees[i].canopyR + rawTrees[j].canopyR) * 0.92) {
                tParent[tFind(i)] = tFind(j);
            }
        }
    }
    const treeGroups = new Map();
    for (let i = 0; i < tCount; i++) {
        const root = tFind(i);
        if (!treeGroups.has(root)) treeGroups.set(root, []);
        treeGroups.get(root).push(rawTrees[i]);
    }
    const forestGroves = [];
    const trees = [];
    for (const grp of treeGroups.values()) {
        grp.sort((a, b) => a.py - b.py);
        if (grp.length >= 3) forestGroves.push(grp);
        else trees.push(...grp);
    }
    trees.sort((a, b) => a.py - b.py);

    // 城池主塔/重檐谯楼/洋风钟楼/奥术浮环高塔地标剪影（全尺度自适应渲染，自动偏移避开图钉正中）
    const citadels = [];
    const styleForWv = worldview === 'ancient' ? 'pagoda'
        : worldview === 'taisho' ? 'clocktower'
            : worldview === 'magic' ? 'spire'
                : 'keep';
    for (const st of settlements) {
        if (!st.isWalled && st.members.length < 2) continue;
        const offsets = [
            [0, -Math.max(30, st.ryPx * 0.44)],
            [-Math.max(32, st.rxPx * 0.46), -Math.max(18, st.ryPx * 0.28)],
            [Math.max(32, st.rxPx * 0.46), -Math.max(18, st.ryPx * 0.28)],
            [0, -Math.max(22, st.ryPx * 0.25)],
        ];
        let bestSpot = [st.px, st.py - Math.max(26, st.ryPx * 0.34)];
        for (const [ox, oy] of offsets) {
            const cx = st.px + ox, cy = st.py + oy;
            const [cwx, cwy] = toWorld(cx, cy);
            if (field.waterInfoAt(cwx, cwy).inWater) continue;
            if (nodes.every(n => Math.hypot(n.px - cx, n.py - cy) >= 32)) {
                bestSpot = [cx, cy];
                break;
            }
        }
        citadels.push({
            px: bestSpot[0],
            py: bestSpot[1],
            style: styleForWv,
            scale: Math.max(0.95, Math.min(1.55, st.rxPx / 46)),
        });
    }

    // 5) 水岸芦苇丛与遗迹残柱微地貌
    const reeds = [];
    for (const rv of field.rivers) {
        for (let i = 4; i < rv.points.length - 4; i += 6) {
            if (!rng.chance(0.45)) continue;
            const [wx, wy] = rv.points[i];
            const p0 = rv.points[i - 1], p1 = rv.points[i + 1];
            const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
            const side = rng.chance(0.5) ? 1 : -1;
            const hw = (rv.halfs[i] || 0.04) + 0.016;
            const rx = wx - Math.sin(ang) * hw * side;
            const ry = wy + Math.cos(ang) * hw * side;
            const [px, py] = toPx(rx, ry);
            if (px < MARGIN + 30 || px > W - MARGIN - 30 || py < MARGIN + 30 || py > H - MARGIN - 30) continue;
            if (settlements.some(st => pointInPoly(px, py, st.wallPx))) continue;
            if (nearestSegInfo(px, py, []).d < 22) continue;
            reeds.push({ px, py, scale: rng.range(0.8, 1.25) });
        }
    }

    // 内陆湖岸芦苇丛点缀
    for (const lk of inlandLakes) {
        for (let k = 0; k < lk.poly.length; k += 4) {
            const [lx, ly] = lk.poly[k];
            if (nodes.some(n => Math.hypot(n.px - lx, n.py - ly) < 30)) continue;
            reeds.push({ px: lx, py: ly, scale: rng.range(0.85, 1.2) });
        }
    }

    const ruinStones = [];
    for (const n of nodes) {
        if (n.category !== 'ruin') continue;
        const rRng = rng.fork(`ruin:${n.pKey}`);
        for (let k = 0; k < 5; k++) {
            const a = (k / 5) * TAU + rRng.range(-0.3, 0.3);
            const dist = rRng.range(24, 42);
            ruinStones.push({
                px: n.px + Math.cos(a) * dist,
                py: n.py + Math.sin(a) * dist * 0.8,
                h: rRng.range(7, 13),
                broken: rRng.chance(0.5),
            });
        }
    }

    // 6) 跨河桥梁与临水木栈桥码头
    const bridges = [];
    for (const r of roads) {
        for (const br of r.bridges || []) {
            const [bx, by] = toPx(br.wx, br.wy);
            if (bridges.every(q => Math.hypot(q.px - bx, q.py - by) > 28)) {
                bridges.push({ px: bx, py: by, angle: br.angle, halfSpan: Math.max(18, pxPerUnit * 0.076) });
            }
        }
    }
    for (const n of nodes) {
        if (n.category === 'bridge' && n.bridgeAngle !== null) {
            if (bridges.every(q => Math.hypot(q.px - n.px, q.py - n.py) > 28)) {
                bridges.push({ px: n.px, py: n.py, angle: n.bridgeAngle, halfSpan: Math.max(20, pxPerUnit * 0.084) });
            }
        }
    }

    const piers = [];
    for (const n of nodes) {
        if (n.isShore && n.pierAngle !== null && n.pierAngle !== undefined) {
            const wi = field.waterInfoAt(n.wx, n.wy);
            const [wxEdge, wyEdge] = [
                n.wx + Math.cos(n.pierAngle) * Math.max(0.03, wi.distToWater - 0.008),
                n.wy + Math.sin(n.pierAngle) * Math.max(0.03, wi.distToWater - 0.008),
            ];
            const [px, py] = toPx(wxEdge, wyEdge);
            piers.push({
                px,
                py,
                angle: n.pierAngle,
                len: Math.max(14, Math.min(30, pxPerUnit * 0.042)),
                width: Math.max(5.5, Math.min(10, pxPerUnit * 0.015)),
            });
        }
    }

    // 7) 自动提炼顺沿河道与山脉弧线排布的淡墨自然地理名称（避开所有图钉与城郭）
    const geoLabels = planNaturalGeoLabels(atlas, mtnPeaks, trees, W, H, worldview);

    return {
        worldview,
        townLanes,
        buildings,
        farmlands,
        windmills,
        peaks,
        ridgeChains,
        inlandLakes,
        forestGroves,
        conifers,
        trees,
        citadels,
        reeds,
        ruinStones,
        bridges,
        piers,
        geoLabels,
    };
}

const GEO_FALLBACK_NAMES = Object.freeze({
    fantasy: { rivers: ['白鹭川', '清溪水', '银鳞河'], ranges: ['苍脊山脉', '北境群峰', '灰岩岭'], woods: ['翡翠林原', '古橡树海'] },
    ancient: { rivers: ['沧浪水', '清溪川', '烟波江'], ranges: ['青障叠嶂', '栖云岭', '北麓群山'], woods: ['翠微竹海', '苍松林'] },
    taisho: { rivers: ['白川水', '鸭川溪', '浅野川'], ranges: ['东山连峰', '北山岭'], woods: ['红叶林苑', '樱木森'] },
    magic: { rivers: ['星辉河', '银雾川'], ranges: ['奥术断岭', '星坠山脉'], woods: ['低语森海', '秘银林'] },
    modern: { rivers: ['临城水道', '清河湾'], ranges: ['北郊丘陵', '翠屏山'], woods: ['郊野林地', '生态林带'] },
    apocalypse: { rivers: ['锈水河床', '浊流沟'], ranges: ['断脊荒岭', '焦岩山'], woods: ['枯木林带', '荒原灌丛'] },
    horror: { rivers: ['暗雾河', '寒鸦水'], ranges: ['黑石岭', '阴风坡'], woods: ['迷雾枯林', '夜鸦林'] },
    scifi: { rivers: ['冷却导流渠', '零号水脉'], ranges: ['环形山脊', '硅基断层'], woods: ['孢子生态区', '静默林带'] },
});

function planNaturalGeoLabels(atlas, mtnPeaks, trees, W, H, worldview) {
    const { field, bounds, nodes, settlements = [] } = atlas;
    const fb = GEO_FALLBACK_NAMES[worldview] || GEO_FALLBACK_NAMES.fantasy;
    const hSeed = hashString(String(field.seed));
    const labels = [];

    const isClearSpot = (px, py, pad = 74) => {
        if (px < MARGIN + 70 || px > W - MARGIN - 70 || py < MARGIN + 65 || py > H - MARGIN - 65) return false;
        if (nodes.some(n => Math.hypot(n.px - px, n.py - py) < pad)) return false;
        if (settlements.some(st => Math.hypot(st.px - px, st.py - py) < Math.max(st.rxPx, st.ryPx) + 38)) return false;
        return true;
    };

    // A) 主河道弧线注记：若涉水桥梁/渡口地点含「XX河/江/溪/川」，提取水系专名，避开「XX镇/城」误取
    let riverName = '';
    for (const n of nodes) {
        const m = String(n.name || '').match(/([\u4e00-\u9fa5]{1,3}(?:河|江|溪|川|津|水))(?=[石木古断大]?桥|渡|岸|畔|口|$)/);
        if (m && !/^(?:河畔|江畔|河边|溪畔|渡口)$/.test(m[1])) { riverName = m[1]; break; }
    }
    if (!riverName) riverName = fb.rivers[hSeed % fb.rivers.length];

    const mainPtsPx = field.rivers[0].points.map(([wx, wy]) => [
        ((wx - bounds.minWx) / bounds.spanW) * W,
        ((wy - bounds.minWy) / bounds.spanH) * H,
    ]);
    let bestRun = [];
    let curRun = [];
    for (const pt of mainPtsPx) {
        if (isClearSpot(pt[0], pt[1], 82)) {
            curRun.push(pt);
            if (curRun.length > bestRun.length) bestRun = curRun;
        } else {
            curRun = [];
        }
    }
    if (bestRun.length >= 6) {
        const mid = Math.floor(bestRun.length / 2);
        const span = Math.min(5, Math.floor((bestRun.length - 1) / 2));
        let slice = bestRun.slice(mid - span, mid + span + 1);
        if (slice[slice.length - 1][0] < slice[0][0]) slice = [...slice].reverse();
        labels.push({ text: riverName, kind: 'river', path: slice });
    }

    // B) 山脉脊线弧形注记（当画面已扩幅出现成片群山时自动题写）
    if (mtnPeaks.length >= 4) {
        let rangeName = '';
        for (const n of nodes) {
            const m = String(n.name || '').match(/([\u4e00-\u9fa5]{2,4}(?:山脉|雪山|群峰|岭))$/);
            if (m) { rangeName = m[1]; break; }
        }
        if (!rangeName) rangeName = fb.ranges[(hSeed >>> 3) % fb.ranges.length];

        let bestCluster = null;
        for (const p of mtnPeaks) {
            if (!isClearSpot(p.px, p.py, 96)) continue;
            const neighbors = mtnPeaks.filter(q => Math.hypot(q.px - p.px, q.py - p.py) < 160 && isClearSpot(q.px, q.py, 80));
            if (neighbors.length >= 3 && (!bestCluster || neighbors.length > bestCluster.length)) {
                bestCluster = neighbors;
            }
        }
        if (bestCluster) {
            const sorted = [...bestCluster].sort((a, b) => a.px - b.px);
            const p0 = sorted[0], pLast = sorted[sorted.length - 1];
            if (Math.hypot(pLast.px - p0.px, pLast.py - p0.py) >= 95) {
                const mx = (p0.px + pLast.px) * 0.5;
                const my = (p0.py + pLast.py) * 0.5 - 16;
                labels.push({
                    text: rangeName,
                    kind: 'range',
                    path: [[p0.px, p0.py + 8], [mx, my], [pLast.px, pLast.py + 8]],
                });
            }
        }
    }

    // C) 多子地点聚落母城书法铭带（四向探测避开所有图钉、标签带与左上/左下 UI 浮层，杜绝文字叠压）
    const hitsPinOrLabel = (cx, cy, halfW = 60) => {
        if (cx - halfW < MARGIN + 48 || cx + halfW > W - MARGIN - 48 || cy < MARGIN + 54 || cy > H - MARGIN - 64) return true;
        if (cx - halfW < 390 && cy < 190) return true;
        return nodes.some(n =>
            Math.hypot(n.px - cx, n.py - cy) < 52
            || (Math.abs(n.px - cx) < halfW + 58 && cy > n.py - 18 && cy < n.py + 56));
    };
    for (const st of settlements) {
        if (!st.name || st.members.length < 2 || st.rxPx < 16) continue;
        if (st.name.length > 6) continue;
        const halfW = Math.max(42, st.name.length * 14 + 14);
        const padY = Math.max(st.ryPx + 28, 62);
        const padX = Math.max(st.rxPx + halfW + 18, halfW + 52);
        const candidates = [
            [st.px, st.py - padY],
            [st.px - padX, st.py - 10],
            [st.px + padX, st.py - 10],
            [st.px, st.py + padY + 14],
            [st.px - padX * 0.82, st.py - padY * 0.85],
            [st.px + padX * 0.82, st.py - padY * 0.85],
            [st.px, st.py - padY - 26],
        ];
        const chosen = candidates.find(([cx, cy]) => !hitsPinOrLabel(cx, cy, halfW));
        if (chosen) {
            const [cx, cy] = chosen;
            labels.push({
                text: st.name,
                kind: 'town',
                cx,
                cy,
                halfW,
                path: [[cx - halfW, cy], [cx, cy], [cx + halfW, cy]],
            });
        }
    }

    void trees;
    return labels;
}

function traceRiverPolygon(river, bounds, W, H, extraHalf = 0) {
    const pts = river.points;
    const left = [];
    const right = [];
    const leftWorld = [];
    const rightWorld = [];
    for (let i = 0; i < pts.length; i++) {
        const [wx, wy] = pts[i];
        const i0 = Math.max(0, i - 1), i1 = Math.min(pts.length - 1, i + 1);
        const ang = Math.atan2(pts[i1][1] - pts[i0][1], pts[i1][0] - pts[i0][0]);
        const hw = Math.max(0.005, (river.halfs[i] || 0.05) + extraHalf);
        const nx = -Math.sin(ang) * hw, ny = Math.cos(ang) * hw;
        const lwx = wx + nx, lwy = wy + ny;
        const rwx = wx - nx, rwy = wy - ny;
        leftWorld.push([lwx, lwy]);
        rightWorld.push([rwx, rwy]);
        left.push([((lwx - bounds.minWx) / bounds.spanW) * W, ((lwy - bounds.minWy) / bounds.spanH) * H]);
        right.push([((rwx - bounds.minWx) / bounds.spanW) * W, ((rwy - bounds.minWy) / bounds.spanH) * H]);
    }
    return { left, right, leftWorld, rightWorld, polygon: [...left, ...[...right].reverse()] };
}

// 仅沿着未被另一条河道淹没的真实干爽河岸落墨（彻底消除支流汇入主河时的河面内部穿线）
function strokeDryBankRuns(ctx, pxPts, worldPts, otherRivers) {
    const isSubmergedInOther = (wx, wy) => {
        for (const other of otherRivers) {
            const pts = other.points;
            for (let i = 0; i + 1 < pts.length; i++) {
                const ax = pts[i][0], ay = pts[i][1];
                const bx = pts[i + 1][0], by = pts[i + 1][1];
                const dx = bx - ax, dy = by - ay;
                const len2 = dx * dx + dy * dy;
                const t = len2 > 1e-8 ? Math.max(0, Math.min(1, ((wx - ax) * dx + (wy - ay) * dy) / len2)) : 0;
                const d = Math.hypot(wx - ax - t * dx, wy - ay - t * dy);
                const hw = (other.halfs[i] || 0.045) - 0.003;
                if (d < hw) return true;
            }
        }
        return false;
    };

    ctx.beginPath();
    let penDown = false;
    for (let i = 0; i < pxPts.length; i++) {
        const [wx, wy] = worldPts[i];
        if (isSubmergedInOther(wx, wy)) {
            penDown = false;
            continue;
        }
        if (!penDown) {
            ctx.moveTo(pxPts[i][0], pxPts[i][1]);
            penDown = true;
        } else {
            ctx.lineTo(pxPts[i][0], pxPts[i][1]);
        }
    }
    ctx.stroke();
}

function buildSeaCoastPolygon(field, bounds, W, H, insetWorld = 0) {
    if (!field.seaSide) return null;
    const side = field.seaSide;
    const coastPts = [];
    const steps = 64;
    if (side === 'east' || side === 'west') {
        for (let i = 0; i <= steps; i++) {
            const wy = bounds.minWy - 0.3 + ((bounds.spanH + 0.6) * i) / steps;
            const waviness = (fbm2d(wy * 0.28 + 5.1, 1.9, field.seedSalt + 71, 3) - 0.5) * 0.62 + Math.sin(wy * 0.55) * 0.18;
            const wx = (side === 'east' ? 1 : -1) * (field.coastDist + waviness + insetWorld);
            coastPts.push([((wx - bounds.minWx) / bounds.spanW) * W, ((wy - bounds.minWy) / bounds.spanH) * H]);
        }
        const farX = side === 'east' ? W + 80 : -80;
        return { coast: coastPts, polygon: [...coastPts, [farX, H + 80], [farX, -80]] };
    }
    for (let i = 0; i <= steps; i++) {
        const wx = bounds.minWx - 0.3 + ((bounds.spanW + 0.6) * i) / steps;
        const waviness = (fbm2d(wx * 0.28 + 5.1, 1.9, field.seedSalt + 71, 3) - 0.5) * 0.62 + Math.sin(wx * 0.55) * 0.18;
        const wy = (side === 'south' ? 1 : -1) * (field.coastDist + waviness + insetWorld);
        coastPts.push([((wx - bounds.minWx) / bounds.spanW) * W, ((wy - bounds.minWy) / bounds.spanH) * H]);
    }
    const farY = side === 'south' ? H + 80 : -80;
    return { coast: coastPts, polygon: [...coastPts, [W + 80, farY], [-80, farY]] };
}

// 绘制水彩上色全图（随后由 seenMask 裁切晕染于已踏足范围）
function paintWatercolorLayer(cctx, atlas, features, pal, W, H, createCanvas, isSnow = false) {
    const { field, bounds, nodes, settlements = [] } = atlas;
    const GW = 240, GH = 150;
    const terrainSmall = createCanvas?.(GW, GH);
    const tg = terrainSmall?.getContext?.('2d');

    if (tg) {
        const img = tg.createImageData(GW, GH);
        for (let gy = 0; gy < GH; gy++) {
            const wy = bounds.minWy + ((gy + 0.5) / GH) * bounds.spanH;
            for (let gx = 0; gx < GW; gx++) {
                const wx = bounds.minWx + ((gx + 0.5) / GW) * bounds.spanW;
                const elev = field.elevationAt(wx, wy);
                const fVal = field.forestAt(wx, wy);
                const e1 = field.elevationAt(wx - 0.04, wy - 0.04);
                const e2 = field.elevationAt(wx + 0.04, wy + 0.04);
                const shade = Math.max(-0.12, Math.min(0.12, (e1 - e2) * 1.1));

                let rgb = elev < 0.26
                    ? mixRgb(pal.landLow, pal.landMid, elev / 0.26)
                    : mixRgb(pal.landMid, pal.landHigh, Math.min(1, (elev - 0.26) / 0.45));
                if (fVal > 0.18) {
                    rgb = mixRgb(rgb, pal.forestWash, Math.min(0.68, (fVal - 0.18) * 1.1));
                }
                if (isSnow && pal.scheme !== 'dark') {
                    const snowMix = Math.min(0.72, 0.28 + Math.max(0, elev - 0.24) * 0.95);
                    rgb = mixRgb(rgb, [236, 242, 248], snowMix);
                }
                const idx = (gy * GW + gx) * 4;
                img.data[idx] = Math.max(0, Math.min(255, Math.round(rgb[0] * (1 + shade))));
                img.data[idx + 1] = Math.max(0, Math.min(255, Math.round(rgb[1] * (1 + shade))));
                img.data[idx + 2] = Math.max(0, Math.min(255, Math.round(rgb[2] * (1 + shade))));
                img.data[idx + 3] = pal.scheme === 'dark' ? 215 : 148;
            }
        }
        tg.putImageData(img, 0, 0);
        cctx.imageSmoothingEnabled = true;
        cctx.drawImage(terrainSmall, 0, 0, W, H);
    }

    // 1) 阡陌农田地块水彩铺色（麦金 / 浅橄榄 / 暖赭交替）
    for (const fm of features.farmlands) {
        const cropCol = pal.cropTones[fm.tone % pal.cropTones.length];
        cctx.fillStyle = rgba(cropCol, pal.scheme === 'dark' ? 0.56 : 0.68);
        cctx.beginPath();
        fm.poly.forEach(([x, y], i) => (i ? cctx.lineTo(x, y) : cctx.moveTo(x, y)));
        cctx.closePath();
        cctx.fill();
    }

    // 2) 聚落城郭石板地基铺染
    for (const st of settlements) {
        cctx.fillStyle = rgba(pal.townWash, pal.scheme === 'dark' ? 0.62 : 0.76);
        traceClosedSmoothPoly(cctx, st.wallPx);
        cctx.fill();
    }
    for (const n of nodes) {
        if (n.category === 'water_body' || n.category === 'forest' || n.category === 'ruin') continue;
        const r = Math.max(44, Math.min(96, bounds.pxPerUnit * 0.14));
        const gr = cctx.createRadialGradient(n.px, n.py, 0, n.px, n.py, r);
        gr.addColorStop(0, rgba(pal.townWash, pal.scheme === 'dark' ? 0.45 : 0.52));
        gr.addColorStop(1, rgba(pal.townWash, 0));
        cctx.fillStyle = gr;
        cctx.fillRect(n.px - r, n.py - r, r * 2, r * 2);
    }

    // 3) 水系水彩铺色（大海 + 双层深浅河水，主支流自然融为一体）
    const sea = buildSeaCoastPolygon(field, bounds, W, H, 0);
    if (sea) {
        cctx.fillStyle = rgba(pal.waterShallow, 0.78);
        cctx.beginPath();
        sea.polygon.forEach(([x, y], i) => (i ? cctx.lineTo(x, y) : cctx.moveTo(x, y)));
        cctx.closePath();
        cctx.fill();
        const deepSea = buildSeaCoastPolygon(field, bounds, W, H, 0.18);
        if (deepSea) {
            cctx.fillStyle = rgba(pal.waterDeep, 0.68);
            cctx.beginPath();
            deepSea.polygon.forEach(([x, y], i) => (i ? cctx.lineTo(x, y) : cctx.moveTo(x, y)));
            cctx.closePath();
            cctx.fill();
        }
    }

    for (const rv of field.rivers) {
        const outer = traceRiverPolygon(rv, bounds, W, H, 0);
        cctx.fillStyle = rgba(pal.waterShallow, 0.85);
        cctx.beginPath();
        outer.polygon.forEach(([x, y], i) => (i ? cctx.lineTo(x, y) : cctx.moveTo(x, y)));
        cctx.closePath();
        cctx.fill();
    }
    for (const rv of field.rivers) {
        const core = traceRiverPolygon(rv, bounds, W, H, -0.013);
        cctx.fillStyle = rgba(pal.waterDeep, 0.56);
        cctx.beginPath();
        core.polygon.forEach(([x, y], i) => (i ? cctx.lineTo(x, y) : cctx.moveTo(x, y)));
        cctx.closePath();
        cctx.fill();
    }

    // 3.5) 内陆镜湖 / 山间碧潭水彩深浅层染
    for (const lk of features.inlandLakes || []) {
        cctx.fillStyle = isSnow ? 'rgba(176, 206, 224, 0.84)' : rgba(pal.waterShallow, 0.84);
        traceClosedSmoothPoly(cctx, lk.poly);
        cctx.fill();
        cctx.save();
        cctx.translate(lk.px, lk.py);
        cctx.scale(0.64, 0.64);
        cctx.translate(-lk.px, -lk.py);
        cctx.fillStyle = isSnow ? 'rgba(136, 174, 202, 0.52)' : rgba(pal.waterDeep, 0.50);
        traceClosedSmoothPoly(cctx, lk.poly);
        cctx.fill();
        cctx.restore();
    }

    // 4) 山峰背光坡暖褐淡染（严冬飞雪天气切冷青雪影并叠加峰顶皑皑白雪冠）
    for (const pk of features.peaks) {
        if (pk.kind !== 'mountain' && pk.kind !== 'grand') continue;
        cctx.fillStyle = isSnow ? 'rgba(134, 152, 174, 0.44)' : rgba(pal.landHigh, pk.kind === 'grand' ? 0.50 : 0.40);
        cctx.beginPath();
        cctx.moveTo(pk.px + pk.w * pk.skew, pk.py - pk.h * 0.66);
        cctx.lineTo(pk.px + pk.w * 0.56, pk.py + pk.h * 0.44);
        cctx.lineTo(pk.px + pk.w * pk.spineDrift, pk.py + pk.h * 0.46);
        cctx.closePath();
        cctx.fill();
        if (isSnow) {
            cctx.fillStyle = 'rgba(248, 252, 255, 0.94)';
            cctx.beginPath();
            cctx.moveTo(pk.px + pk.w * pk.skew, pk.py - pk.h * 0.68);
            cctx.lineTo(pk.px + pk.w * 0.30, pk.py - pk.h * 0.08);
            cctx.quadraticCurveTo(pk.px, pk.py + pk.h * 0.02, pk.px - pk.w * 0.28, pk.py - pk.h * 0.12);
            cctx.closePath();
            cctx.fill();
        }
    }

    // 5) 三层立体水彩林海团块（底影深绿 + 中层冠色 + 西北向阳冠顶亮色/樱色/霜雪高光）与山麓针叶松林
    const deepCanopy = mixRgb(pal.treeFill, pal.ink, 0.28);
    const sunlitCanopy = isSnow
        ? [236, 244, 250]
        : mixRgb(pal.treeFill, [238, 232, 168], 0.34);
    const sakuraTint = [228, 154, 168];

    for (const grp of features.forestGroves || []) {
        // 第 1 层：东南沉稳林底暗绿
        cctx.fillStyle = rgba(deepCanopy, isSnow ? 0.36 : 0.56);
        cctx.beginPath();
        for (const tr of grp) {
            cctx.moveTo(tr.px + 3.2 + tr.canopyR * 0.94, tr.py + 3.6);
            cctx.ellipse(tr.px + 3.2, tr.py + 3.6, tr.canopyR * 0.94, tr.canopyR * 0.82, 0, 0, TAU);
        }
        cctx.fill();

        // 第 2 层：主林冠水彩团块
        cctx.fillStyle = rgba(pal.treeFill, isSnow ? 0.46 : 0.68);
        cctx.beginPath();
        for (const tr of grp) {
            cctx.moveTo(tr.px + tr.canopyR * 0.95, tr.py);
            cctx.ellipse(tr.px, tr.py, tr.canopyR * 0.95, tr.canopyR * 0.84, 0, 0, TAU);
        }
        cctx.fill();

        // 第 3 层：西北受光面轻盈高光冠顶（大正世界观混入淡樱树冠，冬雪则呈覆雪冠顶）
        for (const tr of grp) {
            cctx.fillStyle = tr.accent && !isSnow
                ? rgba(sakuraTint, 0.72)
                : rgba(sunlitCanopy, isSnow ? 0.64 : 0.42);
            cctx.beginPath();
            cctx.ellipse(tr.px - tr.canopyR * 0.22, tr.py - tr.canopyR * 0.20, tr.canopyR * 0.58, tr.canopyR * 0.48, -0.2, 0, TAU);
            cctx.fill();
        }
    }
    for (const cf of features.conifers || []) {
        cctx.fillStyle = rgba(deepCanopy, isSnow ? 0.52 : 0.76);
        cctx.beginPath();
        cctx.moveTo(cf.px, cf.py - cf.h);
        cctx.lineTo(cf.px + cf.w * 0.52, cf.py);
        cctx.lineTo(cf.px - cf.w * 0.52, cf.py);
        cctx.closePath();
        cctx.fill();
        if (isSnow) {
            cctx.fillStyle = 'rgba(246, 250, 255, 0.84)';
            cctx.beginPath();
            cctx.moveTo(cf.px, cf.py - cf.h);
            cctx.lineTo(cf.px + cf.w * 0.28, cf.py - cf.h * 0.48);
            cctx.lineTo(cf.px - cf.w * 0.28, cf.py - cf.h * 0.48);
            cctx.closePath();
            cctx.fill();
        }
    }
    for (const tr of features.trees) {
        cctx.fillStyle = tr.accent && !isSnow ? rgba(sakuraTint, 0.76) : rgba(pal.treeFill, isSnow ? 0.50 : 0.72);
        cctx.beginPath();
        cctx.arc(tr.px, tr.py, tr.r * 0.95, 0, TAU);
        cctx.fill();
        cctx.fillStyle = rgba(sunlitCanopy, isSnow ? 0.58 : 0.36);
        cctx.beginPath();
        cctx.arc(tr.px - tr.r * 0.24, tr.py - tr.r * 0.24, tr.r * 0.54, 0, TAU);
        cctx.fill();
    }

    // 6) 聚落坡屋顶与 L 形院落瓦顶上色
    for (const b of features.buildings) {
        cctx.save();
        cctx.translate(b.px, b.py);
        cctx.rotate(b.rot);
        const roof = pal.roofs[b.roofTone % pal.roofs.length];
        cctx.fillStyle = rgba(roof, 0.88);
        if (b.shape === 'L') {
            cctx.beginPath();
            cctx.moveTo(-b.bw / 2, -b.bh / 2);
            cctx.lineTo(b.bw / 2, -b.bh / 2);
            cctx.lineTo(b.bw / 2, b.bh * 0.08);
            cctx.lineTo(0, b.bh * 0.08);
            cctx.lineTo(0, b.bh * 0.62);
            cctx.lineTo(-b.bw / 2, b.bh * 0.62);
            cctx.closePath();
            cctx.fill();
        } else {
            cctx.fillRect(-b.bw / 2, -b.bh / 2, b.bw, b.bh);
            cctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
            cctx.fillRect(-b.bw / 2, 0, b.bw, b.bh / 2);
        }
        cctx.restore();
    }

    const blotch = getAtlasBlotch(createCanvas);
    if (blotch) {
        cctx.globalCompositeOperation = 'destination-in';
        cctx.drawImage(blotch, 0, 0, W, H);
        cctx.globalCompositeOperation = 'source-over';
    }
}

// 沿着平滑折线逐字旋转排布古雅地理书法暗纹字
function drawCurvedCartographicLabel(ctx, text, pathPts, color, haloColor, fontSize = 15, letterGap = 8) {
    if (!text || !pathPts || pathPts.length < 2) return;
    const chars = Array.from(text);
    const segs = [];
    let totalLen = 0;
    for (let i = 0; i + 1 < pathPts.length; i++) {
        const dx = pathPts[i + 1][0] - pathPts[i][0];
        const dy = pathPts[i + 1][1] - pathPts[i][1];
        const len = Math.hypot(dx, dy);
        if (len > 0.5) {
            segs.push({ x0: pathPts[i][0], y0: pathPts[i][1], dx, dy, len, start: totalLen });
            totalLen += len;
        }
    }
    const step = fontSize + letterGap;
    const needed = (chars.length - 1) * step;
    if (totalLen < needed * 0.85 || !segs.length) return;

    const sampleAt = (dist) => {
        const clamped = Math.max(0, Math.min(totalLen, dist));
        const s = segs.find(sg => clamped <= sg.start + sg.len) || segs[segs.length - 1];
        const t = (clamped - s.start) / s.len;
        return {
            x: s.x0 + s.dx * t,
            y: s.y0 + s.dy * t,
            ang: Math.atan2(s.dy, s.dx),
        };
    };

    ctx.save();
    ctx.font = `italic 600 ${fontSize}px "STKaiti", "Kaiti SC", "Source Han Serif CN", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const startDist = (totalLen - needed) * 0.5;

    for (let i = 0; i < chars.length; i++) {
        const pos = sampleAt(startDist + i * step);
        let rot = pos.ang;
        if (rot > Math.PI * 0.55) rot -= Math.PI;
        else if (rot < -Math.PI * 0.55) rot += Math.PI;
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(rot * 0.72);
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = haloColor;
        ctx.strokeText(chars[i], 0, 0);
        ctx.fillStyle = color;
        ctx.fillText(chars[i], 0, 0);
        ctx.restore();
    }
    ctx.restore();
}

// 绘制全图手绘钢笔与素描线稿
function paintCartographicLinework(ctx, atlas, features, pal, seen, W, H, isSnow = false) {
    const { field, bounds, settlements = [], roads } = atlas;
    const toPx = (wx, wy) => [
        ((wx - bounds.minWx) / bounds.spanW) * W,
        ((wy - bounds.minWy) / bounds.spanH) * H,
    ];
    const strokeFor = (px, py, seenAlpha = 0.86, sketchAlpha = 0.42) => {
        const w = seen.weightAt(px, py);
        const rgb = mixRgb(pal.sketchInk, pal.ink, w);
        return rgba(rgb, sketchAlpha + (seenAlpha - sketchAlpha) * w);
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 0) 阡陌农田平行垄纹、田埂与木桩篱笆（先画于底层陆地之上）
    for (const fm of features.farmlands) {
        const col = strokeFor(fm.cx, fm.cy, 0.54, 0.28);
        ctx.save();
        ctx.beginPath();
        fm.poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.strokeStyle = strokeFor(fm.cx, fm.cy, 0.62, 0.34);
        ctx.lineWidth = 1.05;
        ctx.stroke();

        ctx.clip();
        ctx.strokeStyle = col;
        ctx.lineWidth = 0.78;
        const ux = Math.cos(fm.furrowAngle), uy = Math.sin(fm.furrowAngle);
        const nx = -uy, ny = ux;
        const span = fm.r * 1.45;
        ctx.beginPath();
        for (let off = -span; off <= span; off += 4.6) {
            const ox = fm.cx + nx * off, oy = fm.cy + ny * off;
            ctx.moveTo(ox - ux * span, oy - uy * span);
            ctx.lineTo(ox + ux * span, oy + uy * span);
        }
        ctx.stroke();
        ctx.restore();

        // 田畔木篱桩点
        if (fm.hasFence && fm.poly.length >= 2) {
            const [ax, ay] = fm.poly[0], [bx, by] = fm.poly[1];
            const dist = Math.hypot(bx - ax, by - ay);
            const posts = Math.max(3, Math.floor(dist / 7.5));
            ctx.fillStyle = strokeFor(fm.cx, fm.cy, 0.72, 0.38);
            for (let k = 0; k <= posts; k++) {
                const t = k / posts;
                ctx.beginPath();
                ctx.arc(ax + (bx - ax) * t, ay + (by - ay) * t, 1.25, 0, TAU);
                ctx.fill();
            }
        }
    }

    for (const wm of features.windmills) {
        const col = strokeFor(wm.px, wm.py, 0.84, 0.44);
        ctx.save();
        ctx.translate(wm.px, wm.py);
        ctx.fillStyle = rgba(pal.paper, 0.85);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(-4, 7); ctx.lineTo(-2.4, -3); ctx.lineTo(2.4, -3); ctx.lineTo(4, 7); ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-7.5, -6.5); ctx.lineTo(7.5, 2.5);
        ctx.moveTo(-4.5, 4.5); ctx.lineTo(4.5, -10.5);
        ctx.stroke();
        ctx.restore();
    }

    // 1) 海岸与无痕汇流河道钢笔线 + 三重传统舆图水波复线 + 芦苇丛
    const sea = buildSeaCoastPolygon(field, bounds, W, H, 0);
    if (sea) {
        ctx.strokeStyle = rgba(pal.ink, 0.68);
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        sea.coast.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
        for (const [idx, step] of [[1, 0.035], [2, 0.075], [3, 0.125]]) {
            const wave = buildSeaCoastPolygon(field, bounds, W, H, step);
            if (!wave) continue;
            ctx.strokeStyle = rgba(pal.sketchInk, 0.34 - idx * 0.07);
            ctx.lineWidth = 1.05;
            ctx.beginPath();
            wave.coast.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
            ctx.stroke();
        }
    }

    // 先统一铺素描区河面淡底，再绘制不互穿的联合干岸线与内侧水波纹
    const riverGeoms = field.rivers.map(rv => ({ rv, bank: traceRiverPolygon(rv, bounds, W, H, 0) }));
    ctx.save();
    ctx.fillStyle = pal.scheme === 'dark' ? 'rgba(34, 88, 128, 0.28)' : 'rgba(156, 178, 186, 0.20)';
    for (const { bank } of riverGeoms) {
        ctx.beginPath();
        bank.polygon.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();

    for (let idx = 0; idx < riverGeoms.length; idx++) {
        const { rv, bank } = riverGeoms[idx];
        const others = field.rivers.filter((_, j) => j !== idx);

        ctx.strokeStyle = rgba(pal.ink, 0.68);
        ctx.lineWidth = idx === 0 ? 1.8 : 1.5;
        strokeDryBankRuns(ctx, bank.left, bank.leftWorld, others);
        strokeDryBankRuns(ctx, bank.right, bank.rightWorld, others);

        for (const [k, shrink] of [[1, -0.009], [2, -0.019]]) {
            const inner = traceRiverPolygon(rv, bounds, W, H, shrink);
            ctx.strokeStyle = rgba(pal.sketchInk, 0.30 - k * 0.08);
            ctx.lineWidth = 0.9;
            strokeDryBankRuns(ctx, inner.left, inner.leftWorld, others);
            strokeDryBankRuns(ctx, inner.right, inner.rightWorld, others);
        }
    }

    for (const rd of features.reeds) {
        ctx.strokeStyle = strokeFor(rd.px, rd.py, 0.68, 0.34);
        ctx.lineWidth = 1.0;
        const sc = rd.scale;
        ctx.beginPath();
        ctx.moveTo(rd.px, rd.py); ctx.quadraticCurveTo(rd.px - 2 * sc, rd.py - 5 * sc, rd.px - 3.5 * sc, rd.py - 8.5 * sc);
        ctx.moveTo(rd.px, rd.py); ctx.lineTo(rd.px + 0.5 * sc, rd.py - 9.5 * sc);
        ctx.moveTo(rd.px, rd.py); ctx.quadraticCurveTo(rd.px + 2.2 * sc, rd.py - 5 * sc, rd.px + 4 * sc, rd.py - 8 * sc);
        ctx.stroke();
    }

    // 2) 聚落内街与驿道
    for (const lane of features.townLanes) {
        const mid = lane[1];
        const w = seen.weightAt(mid[0], mid[1]);
        ctx.strokeStyle = rgba(pal.roadFill, 0.62 + 0.34 * w);
        ctx.lineWidth = 5.4;
        ctx.beginPath();
        ctx.moveTo(lane[0][0], lane[0][1]);
        ctx.quadraticCurveTo(lane[1][0], lane[1][1], lane[2][0], lane[2][1]);
        ctx.stroke();

        ctx.strokeStyle = strokeFor(mid[0], mid[1], 0.44, 0.22);
        ctx.lineWidth = 0.9;
        ctx.stroke();
    }

    const offsetRoadLine = (pts, offset) => pts.map(([x, y], i) => {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)];
        const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
        return [x - Math.sin(ang) * offset, y + Math.cos(ang) * offset];
    });

    for (const road of roads) {
        const pts = road.points.map(([wx, wy]) => toPx(wx, wy));
        if (pts.length < 2) continue;
        const mid = pts[Math.floor(pts.length / 2)];
        const w = seen.weightAt(mid[0], mid[1]);
        const isStreet = road.kind === 'street';
        const roadW = isStreet ? 8.2 : 6.4;
        const halfCase = roadW * 0.48;

        ctx.strokeStyle = rgba(pal.roadFill, 0.52 + 0.42 * w);
        ctx.lineWidth = roadW;
        ctx.setLineDash([]);
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();

        ctx.strokeStyle = strokeFor(mid[0], mid[1], 0.68, 0.36);
        ctx.lineWidth = isStreet ? 1.2 : 1.1;
        ctx.setLineDash(w < 0.22 && !road.bothVisited ? [7, 5] : []);
        for (const sidePts of [offsetRoadLine(pts, -halfCase), offsetRoadLine(pts, halfCase)]) {
            ctx.beginPath();
            sidePts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
            ctx.stroke();
        }
        ctx.setLineDash([]);
    }

    // 3) 临水木栈桥码头与跨河石拱桥
    for (const pr of features.piers || []) {
        ctx.save();
        ctx.translate(pr.px, pr.py);
        ctx.rotate(pr.angle);
        const L = pr.len, B = pr.width * 0.5;
        ctx.fillStyle = rgba(pal.roofs[1] || pal.landHigh, 0.85);
        ctx.fillRect(-3, -B, L + 3, B * 2);
        ctx.strokeStyle = strokeFor(pr.px, pr.py, 0.86, 0.48);
        ctx.lineWidth = 1.3;
        ctx.strokeRect(-3, -B, L + 3, B * 2);
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        for (let x = 2; x < L - 1; x += 4.2) {
            ctx.moveTo(x, -B);
            ctx.lineTo(x, B);
        }
        ctx.stroke();
        ctx.fillStyle = strokeFor(pr.px, pr.py, 0.9, 0.52);
        ctx.beginPath();
        ctx.arc(L - 1.5, -B - 1.2, 1.7, 0, TAU);
        ctx.arc(L - 1.5, B + 1.2, 1.7, 0, TAU);
        ctx.fill();
        ctx.restore();
    }

    for (const br of features.bridges) {
        ctx.save();
        ctx.translate(br.px, br.py);
        ctx.rotate(br.angle);
        const L = br.halfSpan * 1.28;
        const B = Math.max(6.2, Math.min(9.5, bounds.pxPerUnit * 0.014));
        if (features.worldview === 'modern' || features.worldview === 'scifi') {
            // 现代平直公路桥 / 科幻磁浮栈桥（双侧人行护栏 + 中央车道虚线）
            ctx.fillStyle = rgba(pal.roadFill, 0.96);
            ctx.fillRect(-L - 2, -B - 1.2, (L + 2) * 2, (B + 1.2) * 2);
            ctx.strokeStyle = strokeFor(br.px, br.py, 0.90, 0.54);
            ctx.lineWidth = 1.9;
            ctx.beginPath();
            ctx.moveTo(-L - 2, -B - 1.2); ctx.lineTo(L + 2, -B - 1.2);
            ctx.moveTo(-L - 2, B + 1.2); ctx.lineTo(L + 2, B + 1.2);
            ctx.stroke();
            ctx.strokeStyle = features.worldview === 'scifi' ? rgba(pal.ink, 0.72) : 'rgba(255, 252, 244, 0.85)';
            ctx.lineWidth = 1.0;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(-L, 0); ctx.lineTo(L, 0);
            ctx.stroke();
            ctx.setLineDash([]);
        } else {
            ctx.fillStyle = rgba(pal.landHigh, 0.82);
            for (const sx of [-L * 0.36, L * 0.36]) {
                ctx.beginPath();
                ctx.moveTo(sx - 3, -B - 3.6); ctx.lineTo(sx, -B - 6.2); ctx.lineTo(sx + 3, -B - 3.6);
                ctx.moveTo(sx - 3, B + 3.6); ctx.lineTo(sx, B + 6.2); ctx.lineTo(sx + 3, B + 3.6);
                ctx.fill();
            }
            ctx.fillStyle = rgba(pal.roadFill, 0.96);
            ctx.fillRect(-L, -B, L * 2, B * 2);
            ctx.strokeStyle = strokeFor(br.px, br.py, 0.92, 0.56);
            ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.moveTo(-L - 4.5, -B - 3.2); ctx.lineTo(-L, -B); ctx.lineTo(L, -B); ctx.lineTo(L + 4.5, -B - 3.2);
            ctx.moveTo(-L - 4.5, B + 3.2); ctx.lineTo(-L, B); ctx.lineTo(L, B); ctx.lineTo(L + 4.5, B + 3.2);
            ctx.stroke();
        }
        ctx.restore();
    }

    // 3.5) 内陆镜湖手绘岸线与同心水波细纹（未踏足区亦保清雅素描湖影）
    for (const lk of features.inlandLakes || []) {
        const wLk = seen.weightAt(lk.px, lk.py);
        if (wLk < 0.35 && pal.scheme !== 'dark') {
            ctx.fillStyle = isSnow ? 'rgba(186, 210, 226, 0.24)' : 'rgba(148, 184, 202, 0.18)';
            traceClosedSmoothPoly(ctx, lk.poly);
            ctx.fill();
        }
        ctx.strokeStyle = strokeFor(lk.px, lk.py, 0.74, 0.40);
        ctx.lineWidth = 1.45;
        traceClosedSmoothPoly(ctx, lk.poly);
        ctx.stroke();

        for (const ringScale of [0.80, 0.56]) {
            ctx.save();
            ctx.translate(lk.px, lk.py);
            ctx.scale(ringScale, ringScale);
            ctx.translate(-lk.px, -lk.py);
            ctx.strokeStyle = strokeFor(lk.px, lk.py, 0.34, 0.18);
            ctx.lineWidth = 0.75;
            ctx.setLineDash([7, 6]);
            traceClosedSmoothPoly(ctx, lk.poly);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }
    }

    // 4) 连绵山脉鞍部脊线 + 手绘多级主次峰峦与坡面披麻皴
    for (const rc of features.ridgeChains) {
        ctx.strokeStyle = strokeFor(rc.sx, rc.sy, 0.42, 0.22);
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(rc.ax, rc.ay);
        ctx.quadraticCurveTo(rc.sx, rc.sy, rc.bx, rc.by);
        ctx.stroke();
    }

    for (const pk of features.peaks) {
        const wSeen = seen.weightAt(pk.px, pk.py);
        const col = strokeFor(pk.px, pk.py, 0.82, 0.44);
        ctx.strokeStyle = col;

        if (pk.kind === 'hill') {
            const topX = pk.px + pk.w * pk.skew * 0.6;
            const topY = pk.py - pk.h * 0.62;
            const lx = pk.px - pk.w * 0.5, ly = pk.py + pk.h * 0.36;
            const rx = pk.px + pk.w * 0.5, ry = pk.py + pk.h * 0.38;
            if (wSeen < 0.35 && pal.scheme !== 'dark') {
                ctx.fillStyle = rgba(pal.paper, 0.72);
                ctx.beginPath();
                ctx.moveTo(lx, ly);
                ctx.quadraticCurveTo(topX, topY - pk.h * 0.25, rx, ry);
                ctx.closePath();
                ctx.fill();
            }
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.quadraticCurveTo(topX, topY - pk.h * 0.25, rx, ry);
            ctx.stroke();
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            for (let k = 0; k < 3; k++) {
                const t = 0.25 + k * 0.22;
                const hx = topX + (rx - topX) * t;
                const hy = topY + (ry - topY) * t * 0.85;
                ctx.moveTo(hx, hy);
                ctx.quadraticCurveTo(hx - 2, hy + pk.h * 0.18, hx - 5.5, hy + pk.h * 0.32);
            }
            ctx.stroke();
            continue;
        }

        const topX = pk.px + pk.w * pk.skew;
        const topY = pk.py - pk.h * 0.68;
        const leftX = pk.px - pk.w * 0.54, leftY = pk.py + pk.h * 0.44;
        const rightX = pk.px + pk.w * 0.56, rightY = pk.py + pk.h * 0.46;
        const spineFootX = topX + pk.w * pk.spineDrift;
        const spineFootY = pk.py + pk.h * 0.45;

        if (pal.scheme !== 'dark') {
            ctx.fillStyle = rgba(pal.paper, wSeen > 0.45 ? 0.35 : 0.82);
            ctx.beginPath();
            ctx.moveTo(leftX, leftY);
            ctx.bezierCurveTo(leftX + pk.w * 0.18, pk.py + pk.h * 0.05, topX - pk.w * 0.14, topY + pk.h * 0.10, topX, topY);
            ctx.bezierCurveTo(topX + pk.w * 0.15, topY + pk.h * 0.12, rightX - pk.w * 0.18, pk.py + pk.h * 0.08, rightX, rightY);
            ctx.closePath();
            ctx.fill();
        }
        ctx.fillStyle = pal.scheme === 'dark'
            ? 'rgba(18, 42, 68, 0.45)'
            : isSnow
                ? `rgba(124, 144, 168, ${0.18 + 0.30 * wSeen})`
                : rgba(pal.landHigh, (pk.kind === 'grand' ? 0.22 : 0.16) + 0.30 * wSeen);
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.bezierCurveTo(topX + pk.w * 0.15, topY + pk.h * 0.12, rightX - pk.w * 0.18, pk.py + pk.h * 0.08, rightX, rightY);
        ctx.lineTo(spineFootX, spineFootY);
        ctx.quadraticCurveTo(topX + pk.w * pk.spineDrift * 0.4, pk.py - pk.h * 0.06, topX, topY);
        ctx.closePath();
        ctx.fill();

        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(leftX, leftY);
        if (pk.shoulderSide < 0) {
            const shX = (leftX + topX) * 0.52, shY = topY + pk.h * 0.38;
            ctx.quadraticCurveTo(leftX + pk.w * 0.12, shY + pk.h * 0.16, shX, shY);
            ctx.quadraticCurveTo(topX - pk.w * 0.10, topY + pk.h * 0.18, topX, topY);
        } else {
            ctx.bezierCurveTo(leftX + pk.w * 0.18, pk.py + pk.h * 0.06, topX - pk.w * 0.14, topY + pk.h * 0.12, topX, topY);
        }
        ctx.stroke();

        ctx.lineWidth = 2.05;
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        if (pk.shoulderSide > 0) {
            const shX = (rightX + topX) * 0.50, shY = topY + pk.h * 0.36;
            ctx.quadraticCurveTo(topX + pk.w * 0.12, shY - pk.h * 0.06, shX, shY);
            ctx.quadraticCurveTo(rightX - pk.w * 0.14, shY + pk.h * 0.22, rightX, rightY);
        } else {
            ctx.bezierCurveTo(topX + pk.w * 0.16, topY + pk.h * 0.12, rightX - pk.w * 0.18, pk.py + pk.h * 0.08, rightX, rightY);
        }
        ctx.stroke();

        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(topX - pk.w * pk.spineDrift * 0.45, pk.py - pk.h * 0.08, spineFootX, spineFootY * 0.998);
        ctx.stroke();

        ctx.lineWidth = 0.95;
        ctx.strokeStyle = strokeFor(pk.px, pk.py, 0.62, 0.32);
        ctx.beginPath();
        const ticks = 4;
        for (let i = 1; i <= ticks; i++) {
            const t = i / (ticks + 1.2);
            const sx = topX + (spineFootX - topX) * t;
            const sy = topY + (spineFootY - topY) * t;
            const lenX = pk.w * (0.18 * (1 - t * 0.35));
            const lenY = pk.h * (0.24 * (1 - t * 0.3));
            ctx.moveTo(sx, sy);
            ctx.quadraticCurveTo(sx + lenX * 0.55, sy + lenY * 0.35, sx + lenX, sy + lenY);
        }
        ctx.stroke();

        // 严冬/飞雪天气：峰顶皑皑积雪冠、冷冰阴影与锯齿手绘雪线裙边
        if (isSnow && pal.scheme !== 'dark') {
            const snowRatio = pk.kind === 'grand' ? 0.50 : 0.56;
            const slX = leftX + (topX - leftX) * snowRatio;
            const slY = leftY + (topY - leftY) * snowRatio;
            const srX = rightX + (topX - rightX) * snowRatio;
            const srY = rightY + (topY - rightY) * snowRatio;
            ctx.fillStyle = 'rgba(250, 253, 255, 0.90)';
            ctx.beginPath();
            ctx.moveTo(topX, topY + 0.8);
            ctx.lineTo(srX, srY);
            ctx.quadraticCurveTo((topX + srX) * 0.5, srY + pk.h * 0.10, topX + 2, slY + pk.h * 0.08);
            ctx.quadraticCurveTo((topX + slX) * 0.52, slY - pk.h * 0.02, slX, slY);
            ctx.closePath();
            ctx.fill();
            // 雪冠右侧薄蓝冰影增强立体感
            ctx.fillStyle = 'rgba(176, 202, 228, 0.34)';
            ctx.beginPath();
            ctx.moveTo(topX, topY + 0.8);
            ctx.lineTo(srX, srY);
            ctx.quadraticCurveTo(topX + 4, srY + pk.h * 0.08, topX + pk.w * pk.spineDrift * 0.34, slY + pk.h * 0.07);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = strokeFor(pk.px, pk.py, 0.48, 0.24);
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(slX, slY);
            ctx.quadraticCurveTo(topX, slY + pk.h * 0.11, srX, srY);
            ctx.stroke();
        }
    }

    // 5) 聚落顺街坡屋顶与 L 院落 + 有机石砌合围城垣、角楼与双阙城门楼
    for (const b of features.buildings) {
        const w = seen.weightAt(b.px, b.py);
        ctx.save();
        ctx.translate(b.px, b.py);
        ctx.rotate(b.rot);
        const shadowFill = pal.scheme === 'dark' ? 'rgba(4, 10, 18, 0.44)' : `rgba(38, 26, 16, ${0.13 + 0.15 * w})`;

        if (b.shape === 'L') {
            const traceL = (ox = 0, oy = 0) => {
                ctx.beginPath();
                ctx.moveTo(-b.bw / 2 + ox, -b.bh / 2 + oy);
                ctx.lineTo(b.bw / 2 + ox, -b.bh / 2 + oy);
                ctx.lineTo(b.bw / 2 + ox, b.bh * 0.08 + oy);
                ctx.lineTo(ox, b.bh * 0.08 + oy);
                ctx.lineTo(ox, b.bh * 0.62 + oy);
                ctx.lineTo(-b.bw / 2 + ox, b.bh * 0.62 + oy);
                ctx.closePath();
            };
            ctx.fillStyle = shadowFill;
            traceL(2.1, 2.5);
            ctx.fill();
            if (w < 0.25) {
                ctx.fillStyle = rgba(pal.paper, 0.76);
                traceL(0, 0);
                ctx.fill();
            }
            ctx.strokeStyle = strokeFor(b.px, b.py, 0.85, 0.46);
            ctx.lineWidth = 1.25;
            traceL(0, 0);
            ctx.stroke();
            ctx.lineWidth = 0.88;
            ctx.beginPath();
            ctx.moveTo(-b.bw / 2, -b.bh * 0.21); ctx.lineTo(b.bw / 2, -b.bh * 0.21);
            ctx.moveTo(-b.bw * 0.25, -b.bh * 0.21); ctx.lineTo(-b.bw * 0.25, b.bh * 0.62);
            ctx.stroke();
        } else {
            ctx.fillStyle = shadowFill;
            ctx.fillRect(-b.bw / 2 + 2.1, -b.bh / 2 + 2.5, b.bw, b.bh);
            if (w < 0.25) {
                ctx.fillStyle = rgba(pal.paper, 0.76);
                ctx.fillRect(-b.bw / 2, -b.bh / 2, b.bw, b.bh);
            }
            ctx.strokeStyle = strokeFor(b.px, b.py, 0.85, 0.46);
            ctx.lineWidth = 1.25;
            ctx.strokeRect(-b.bw / 2, -b.bh / 2, b.bw, b.bh);
            // 歇山/人字屋脊线
            const inset = Math.min(b.bw * 0.18, b.bh * 0.34);
            ctx.lineWidth = 0.92;
            ctx.beginPath();
            ctx.moveTo(-b.bw / 2 + inset, 0); ctx.lineTo(b.bw / 2 - inset, 0);
            if (b.bw >= 12) {
                ctx.moveTo(-b.bw / 2, -b.bh / 2); ctx.lineTo(-b.bw / 2 + inset, 0); ctx.lineTo(-b.bw / 2, b.bh / 2);
                ctx.moveTo(b.bw / 2, -b.bh / 2); ctx.lineTo(b.bw / 2 - inset, 0); ctx.lineTo(b.bw / 2, b.bh / 2);
            }
            ctx.stroke();
        }
        ctx.restore();
    }

    // 绘制合围石城垣（在城门通行处自动留出阙口并筑双侧门楼墩台）
    for (const st of settlements) {
        if (!st.isWalled || st.wallPx.length < 6) continue;
        const pts = st.wallPx;
        const n = pts.length;
        const nearGate = (x, y) => st.gates.some(g => Math.hypot(g.px - x, g.py - y) < 11.5);

        // 细分平滑城墙采样点以精准留出城门开口并排布垛口
        const dense = [];
        for (let i = 0; i < n; i++) {
            const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
            const ax = (p0[0] + p1[0]) * 0.5, ay = (p0[1] + p1[1]) * 0.5;
            const bx = (p1[0] + p2[0]) * 0.5, by = (p1[1] + p2[1]) * 0.5;
            for (let s = 0; s < 4; s++) {
                const t = s / 4;
                const omt = 1 - t;
                dense.push([
                    omt * omt * ax + 2 * omt * t * p1[0] + t * t * bx,
                    omt * omt * ay + 2 * omt * t * p1[1] + t * t * by,
                ]);
            }
        }

        const strokeRuns = (lineWidth, strokeStyle, offsetOut = 0) => {
            ctx.lineWidth = lineWidth;
            ctx.strokeStyle = strokeStyle;
            ctx.beginPath();
            let down = false;
            for (let i = 0; i <= dense.length; i++) {
                const idx = i % dense.length;
                const [px, py] = dense[idx];
                if (nearGate(px, py)) { down = false; continue; }
                let x = px, y = py;
                if (offsetOut !== 0) {
                    const dx = px - st.px, dy = py - st.py;
                    const len = Math.hypot(dx, dy) || 1;
                    x += (dx / len) * offsetOut;
                    y += (dy / len) * offsetOut;
                }
                if (!down) { ctx.moveTo(x, y); down = true; }
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        };

        const wSeen = seen.weightAt(st.px, st.py);
        // 城垣落影、厚石墙芯与内外双包边钢笔线
        strokeRuns(5.2, pal.scheme === 'dark' ? 'rgba(4,10,18,0.52)' : 'rgba(36, 24, 14, 0.22)', 2.0);
        strokeRuns(4.4, strokeFor(st.px, st.py, 0.90, 0.52), 0);
        strokeRuns(2.2, rgba(pal.wallFill, 0.72 + 0.22 * wSeen), 0);

        // 外侧雉堞垛齿与要害角楼
        let acc = 0;
        ctx.fillStyle = strokeFor(st.px, st.py, 0.86, 0.48);
        for (let i = 0; i < dense.length; i++) {
            const a = dense[i], b = dense[(i + 1) % dense.length];
            const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
            acc += seg;
            if (acc >= 11 && !nearGate(a[0], a[1])) {
                acc = 0;
                const ox = a[0] - st.px, oy = a[1] - st.py;
                const olen = Math.hypot(ox, oy) || 1;
                const mx = a[0] + (ox / olen) * 2.8;
                const my = a[1] + (oy / olen) * 2.8;
                ctx.fillRect(mx - 1.7, my - 1.7, 3.4, 3.4);
            }
        }

        // 角楼圆台（每 7 个原始顶点一座，避开城门）
        for (let i = 0; i < n; i += 7) {
            const [tx, ty] = pts[i];
            if (st.gates.some(g => Math.hypot(g.px - tx, g.py - ty) < 22)) continue;
            ctx.fillStyle = rgba(pal.wallFill, 0.92);
            ctx.strokeStyle = strokeFor(tx, ty, 0.90, 0.52);
            ctx.lineWidth = 1.45;
            ctx.beginPath();
            ctx.arc(tx, ty, 4.3, 0, TAU);
            ctx.fill();
            ctx.stroke();
        }

        // 双阙城门墩台（夹道矗立，不压断路面）
        for (const g of st.gates) {
            ctx.save();
            ctx.translate(g.px, g.py);
            ctx.rotate(g.angle);
            ctx.fillStyle = rgba(pal.roofs[0] || pal.wallFill, 0.88);
            ctx.strokeStyle = strokeFor(g.px, g.py, 0.94, 0.56);
            ctx.lineWidth = 1.5;
            for (const sx of [-9.2, 9.2]) {
                ctx.fillRect(sx - 3.6, -4.2, 7.2, 8.4);
                ctx.strokeRect(sx - 3.6, -4.2, 7.2, 8.4);
            }
            // 悬空飞檐横梁示意
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.moveTo(-5.6, -2.2); ctx.lineTo(5.6, -2.2);
            ctx.stroke();
            ctx.restore();
        }
    }

    // 遗迹断柱细节
    for (const rs of features.ruinStones) {
        ctx.fillStyle = rgba(pal.wallFill, 0.85);
        ctx.strokeStyle = strokeFor(rs.px, rs.py, 0.82, 0.44);
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.rect(rs.px - 2.2, rs.py - rs.h, 4.4, rs.h);
        ctx.fill();
        ctx.stroke();
        if (rs.broken) {
            ctx.beginPath();
            ctx.ellipse(rs.px + 4.5, rs.py - 1, 2.6, 1.6, 0.3, 0, TAU);
            ctx.stroke();
        }
    }

    // 远中景微缩城池主塔/重檐谯楼/洋风钟楼/奥术浮环高塔地标剪影（四大风格独立细绘）
    for (const ct of features.citadels || []) {
        const sc = ct.scale;
        ctx.save();
        ctx.translate(ct.px, ct.py);
        // 底部柔和落影
        ctx.fillStyle = 'rgba(34, 22, 12, 0.20)';
        ctx.beginPath();
        ctx.ellipse(2 * sc, 5 * sc, 11 * sc, 4.2 * sc, 0, 0, TAU);
        ctx.fill();

        ctx.fillStyle = rgba(pal.wallFill, 0.96);
        ctx.strokeStyle = strokeFor(ct.px, ct.py, 0.94, 0.58);
        ctx.lineWidth = 1.35;
        if (ct.style === 'pagoda') {
            // 古风重檐飞角谯楼（双层攒尖歇山 + 脊吻）
            ctx.fillRect(-8 * sc, -4.5 * sc, 16 * sc, 9 * sc);
            ctx.strokeRect(-8 * sc, -4.5 * sc, 16 * sc, 9 * sc);
            ctx.fillStyle = rgba(pal.roofs[0] || pal.ink, 0.92);
            for (const [yOff, halfW, rise] of [[-4.5 * sc, 12 * sc, 5.2 * sc], [-10.5 * sc, 8.8 * sc, 5.5 * sc]]) {
                ctx.beginPath();
                ctx.moveTo(-halfW, yOff);
                ctx.quadraticCurveTo(-halfW * 0.4, yOff - rise * 0.35, 0, yOff - rise);
                ctx.quadraticCurveTo(halfW * 0.4, yOff - rise * 0.35, halfW, yOff);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.moveTo(0, -16 * sc); ctx.lineTo(0, -19.5 * sc);
            ctx.stroke();
        } else if (ct.style === 'clocktower') {
            // 大正红砖洋风钟楼（塔身 + 圆形表盘 + 孟莎尖顶）
            ctx.fillStyle = rgba(pal.roofs[0] || pal.wallFill, 0.92);
            ctx.fillRect(-5.5 * sc, -12 * sc, 11 * sc, 16.5 * sc);
            ctx.strokeRect(-5.5 * sc, -12 * sc, 11 * sc, 16.5 * sc);
            ctx.fillStyle = 'rgba(250, 244, 228, 0.95)';
            ctx.beginPath();
            ctx.arc(0, -7 * sc, 2.8 * sc, 0, TAU);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = rgba(pal.roofs[1] || pal.ink, 0.92);
            ctx.beginPath();
            ctx.moveTo(-7 * sc, -12 * sc); ctx.lineTo(0, -19.5 * sc); ctx.lineTo(7 * sc, -12 * sc);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        } else if (ct.style === 'spire') {
            // 魔法奥术浮环观测塔（修长塔身 + 星辰尖顶 + 悬浮光环）
            ctx.fillRect(-4.2 * sc, -13 * sc, 8.4 * sc, 17.5 * sc);
            ctx.strokeRect(-4.2 * sc, -13 * sc, 8.4 * sc, 17.5 * sc);
            ctx.fillStyle = rgba(pal.roofs[0] || pal.ink, 0.94);
            ctx.beginPath();
            ctx.moveTo(-6 * sc, -13 * sc); ctx.lineTo(0, -23 * sc); ctx.lineTo(6 * sc, -13 * sc);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = 'rgba(138, 118, 198, 0.78)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.ellipse(0, -15.5 * sc, 9.5 * sc, 3.2 * sc, -0.22, 0, TAU);
            ctx.stroke();
        } else {
            // 西幻双翼主堡 + 中心尖塔与飘扬战旗
            ctx.fillRect(-10 * sc, -3.5 * sc, 5 * sc, 8 * sc);
            ctx.strokeRect(-10 * sc, -3.5 * sc, 5 * sc, 8 * sc);
            ctx.fillRect(5 * sc, -3.5 * sc, 5 * sc, 8 * sc);
            ctx.strokeRect(5 * sc, -3.5 * sc, 5 * sc, 8 * sc);
            ctx.fillRect(-5.5 * sc, -8 * sc, 11 * sc, 12.5 * sc);
            ctx.strokeRect(-5.5 * sc, -8 * sc, 11 * sc, 12.5 * sc);
            ctx.fillStyle = rgba(pal.roofs[0] || pal.ink, 0.92);
            ctx.beginPath();
            ctx.moveTo(-7.2 * sc, -8 * sc); ctx.lineTo(0, -17.5 * sc); ctx.lineTo(7.2 * sc, -8 * sc);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, -17.5 * sc); ctx.lineTo(0, -22.5 * sc); ctx.lineTo(5.8 * sc, -20.5 * sc); ctx.lineTo(0, -18.8 * sc);
            ctx.stroke();
        }
        ctx.restore();
    }

    // 6) 连绵林海蓬松树冠裙边（仅描外轮廓与南缘树干裙边，内部点缀鱼鳞冠纹）+ 郊野零星单树
    for (const grp of features.forestGroves || []) {
        // 先统一铺林海东南微影与未踏足素描纸底遮罩
        ctx.fillStyle = pal.scheme === 'dark' ? 'rgba(4, 10, 18, 0.34)' : 'rgba(38, 28, 18, 0.12)';
        ctx.beginPath();
        for (const tr of grp) {
            ctx.moveTo(tr.px + 2.6 + tr.canopyR * 0.92, tr.py + 3.0);
            ctx.ellipse(tr.px + 2.6, tr.py + 3.0, tr.canopyR * 0.92, tr.canopyR * 0.80, 0, 0, TAU);
        }
        ctx.fill();

        if (pal.scheme !== 'dark') {
            ctx.beginPath();
            let hasSketch = false;
            for (const tr of grp) {
                if (seen.weightAt(tr.px, tr.py) < 0.28) {
                    hasSketch = true;
                    ctx.moveTo(tr.px + tr.canopyR * 0.90, tr.py);
                    ctx.ellipse(tr.px, tr.py, tr.canopyR * 0.90, tr.canopyR * 0.79, 0, 0, TAU);
                }
            }
            if (hasSketch) {
                ctx.fillStyle = rgba(pal.paper, 0.82);
                ctx.fill();
            }
        }

        const isInsideNeighbor = (x, y, self) => {
            for (let i = 0; i < grp.length; i++) {
                const q = grp[i];
                if (q === self) continue;
                const dx = x - q.px;
                const dy = (y - q.py) / 0.86;
                if (dx * dx + dy * dy < (q.canopyR * 0.94) * (q.canopyR * 0.94)) return true;
            }
            return false;
        };

        for (let idx = 0; idx < grp.length; idx++) {
            const tr = grp[idx];
            const col = strokeFor(tr.px, tr.py, 0.80, 0.42);
            ctx.strokeStyle = col;
            ctx.lineWidth = 1.3;
            const steps = 22;
            ctx.beginPath();
            let down = false;
            let southExposed = false;
            for (let s = 0; s <= steps; s++) {
                const a = (s / steps) * TAU;
                const bump = 1 + 0.12 * Math.sin(a * tr.lobes + tr.seed);
                const x = tr.px + Math.cos(a) * tr.canopyR * bump;
                const y = tr.py + Math.sin(a) * tr.canopyR * 0.86 * bump;
                if (isInsideNeighbor(x, y, tr)) {
                    down = false;
                } else {
                    if (!down) { ctx.moveTo(x, y); down = true; }
                    else ctx.lineTo(x, y);
                    if (Math.sin(a) > 0.72) southExposed = true;
                }
            }
            ctx.stroke();

            // 仅在真正处于林海最南缘外露边界处刻画树干裙边，避免林内缝隙出现零碎竖线
            const baseY = tr.py + tr.canopyR * 0.86;
            const trueSouthEdge = southExposed && !isInsideNeighbor(tr.px, baseY + 6, tr) && !isInsideNeighbor(tr.px - 4, baseY + 5, tr) && !isInsideNeighbor(tr.px + 4, baseY + 5, tr);
            if (trueSouthEdge) {
                ctx.lineWidth = 1.15;
                ctx.beginPath();
                ctx.moveTo(tr.px - 1.4, baseY); ctx.lineTo(tr.px - 1.4, baseY + 4.8);
                ctx.moveTo(tr.px + 1.6, baseY + 0.4); ctx.lineTo(tr.px + 1.6, baseY + 4.8);
                ctx.stroke();
            } else if (idx % 3 === 1) {
                // 林海腹地稀疏点缀柔美树冠顶弧，营造丰茂层次而不杂乱
                ctx.strokeStyle = strokeFor(tr.px, tr.py, 0.46, 0.24);
                ctx.lineWidth = 0.9;
                ctx.beginPath();
                ctx.arc(tr.px, tr.py + 2, tr.r * 0.68, Math.PI * 1.15, Math.PI * 1.85);
                ctx.stroke();
            }
        }
    }

    for (const tr of features.trees) {
        const col = strokeFor(tr.px, tr.py, 0.78, 0.40);
        const r = tr.r;
        ctx.fillStyle = pal.scheme === 'dark' ? 'rgba(4, 10, 18, 0.35)' : 'rgba(38, 28, 18, 0.14)';
        ctx.beginPath();
        ctx.arc(tr.px + 2.2, tr.py + 2.5, r * 0.88, 0, TAU);
        ctx.fill();

        if (seen.weightAt(tr.px, tr.py) < 0.25) {
            ctx.fillStyle = rgba(pal.paper, 0.78);
            ctx.beginPath();
            ctx.arc(tr.px, tr.py, r * 0.86, 0, TAU);
            ctx.fill();
        }

        ctx.strokeStyle = col;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        const pts = 12;
        for (let i = 0; i <= pts; i++) {
            const a = (i / pts) * TAU;
            const bump = 1 + 0.18 * Math.sin(a * tr.lobes + tr.seed);
            const x = tr.px + Math.cos(a) * r * bump;
            const y = tr.py + Math.sin(a) * r * 0.88 * bump;
            if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();

        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tr.px, tr.py + r * 0.75);
        ctx.lineTo(tr.px, tr.py + r * 1.12);
        ctx.stroke();
    }

    // 6.2) 山麓高地针叶松柏手绘线稿（三层枝冠 + 严冬冠顶积雪点缀）
    for (const cf of features.conifers || []) {
        const col = strokeFor(cf.px, cf.py, 0.78, 0.38);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cf.px, cf.py - cf.h);
        ctx.lineTo(cf.px - cf.w * 0.34, cf.py - cf.h * 0.56);
        ctx.moveTo(cf.px, cf.py - cf.h);
        ctx.lineTo(cf.px + cf.w * 0.34, cf.py - cf.h * 0.56);
        ctx.moveTo(cf.px, cf.py - cf.h * 0.66);
        ctx.lineTo(cf.px - cf.w * 0.46, cf.py - cf.h * 0.24);
        ctx.moveTo(cf.px, cf.py - cf.h * 0.66);
        ctx.lineTo(cf.px + cf.w * 0.46, cf.py - cf.h * 0.24);
        ctx.moveTo(cf.px, cf.py - cf.h * 0.32);
        ctx.lineTo(cf.px - cf.w * 0.52, cf.py);
        ctx.moveTo(cf.px, cf.py - cf.h * 0.32);
        ctx.lineTo(cf.px + cf.w * 0.52, cf.py);
        ctx.moveTo(cf.px, cf.py);
        ctx.lineTo(cf.px, cf.py + 3.0);
        ctx.stroke();
    }

    // 7) 沿河道、山脉弧线题名 + 母城古典羊皮卷铭带
    for (const gl of features.geoLabels) {
        if (gl.kind === 'town' && Number.isFinite(gl.cx) && Number.isFinite(gl.cy)) {
            const w = seen.weightAt(gl.cx, gl.cy);
            const bw = Math.max(72, gl.text.length * 19 + 26);
            const bh = 25;
            ctx.save();
            ctx.translate(gl.cx, gl.cy);
            // 古典手绘卷轴铭带底板（带两端内切燕尾与双细框）
            const hw = bw * 0.5, hh = bh * 0.5;
            ctx.fillStyle = rgba(pal.paper, 0.88 + 0.08 * w);
            ctx.beginPath();
            ctx.moveTo(-hw - 7, -hh + 3);
            ctx.lineTo(-hw, -hh); ctx.lineTo(hw, -hh);
            ctx.lineTo(hw + 7, -hh + 3);
            ctx.lineTo(hw + 3, 0);
            ctx.lineTo(hw + 7, hh - 3);
            ctx.lineTo(hw, hh); ctx.lineTo(-hw, hh);
            ctx.lineTo(-hw - 7, hh - 3);
            ctx.lineTo(-hw - 3, 0);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = strokeFor(gl.cx, gl.cy, 0.72, 0.40);
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.strokeStyle = strokeFor(gl.cx, gl.cy, 0.36, 0.20);
            ctx.lineWidth = 0.7;
            ctx.strokeRect(-hw + 3, -hh + 3, bw - 6, bh - 6);

            ctx.font = '700 13.5px "STKaiti", "Kaiti SC", "Source Han Serif CN", Georgia, serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = rgba(pal.ink, 0.72 + 0.22 * w);
            ctx.fillText(gl.text.split('').join(' '), 0, 1);
            ctx.restore();
            continue;
        }
        const mid = gl.path[Math.floor(gl.path.length / 2)];
        const w = seen.weightAt(mid[0], mid[1]);
        const inkCol = gl.kind === 'river'
            ? (pal.scheme === 'dark' ? 'rgba(136, 204, 242, 0.58)' : rgba(mixRgb(pal.waterDeep, pal.ink, 0.58), 0.48 + 0.18 * w))
            : rgba(mixRgb(pal.sketchInk, pal.ink, 0.45), 0.42 + 0.16 * w);
        const haloCol = pal.scheme === 'dark' ? 'rgba(12, 22, 36, 0.72)' : rgba(pal.paper, 0.84);
        drawCurvedCartographicLabel(
            ctx,
            gl.text,
            gl.path,
            inkCol,
            haloCol,
            gl.kind === 'range' ? 16 : 14,
            gl.kind === 'range' ? 13 : 8,
        );
    }

    ctx.restore();
}

// 四周外围未踏足边缘：手绘古舆图卷云纹留白 + 经纬刻度双线制图框
function paintCloudScrollsAndFrame(ctx, pal, seen, W, H, seed) {
    const rng = createRandom(seed ^ 0x27d4eb2f);
    ctx.save();

    const edgeGrad = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.36, W / 2, H / 2, Math.hypot(W, H) * 0.53);
    edgeGrad.addColorStop(0, rgba(pal.cloudFill, 0));
    edgeGrad.addColorStop(0.76, rgba(pal.cloudFill, 0.14));
    edgeGrad.addColorStop(1, rgba(pal.cloudFill, pal.scheme === 'dark' ? 0.62 : 0.78));
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, W, H);

    if (pal.scheme !== 'dark') {
        const cloudAnchors = [
            [140, 108, 1.18, 1], [310, 76, 0.92, 1], [495, 68, 0.76, 1],
            [W - 148, 112, 1.18, -1], [W - 325, 78, 0.92, -1], [W - 505, 68, 0.76, -1],
            [145, H - 104, 1.18, 1], [325, H - 74, 0.92, 1], [510, H - 66, 0.76, 1],
            [W - 148, H - 106, 1.18, -1], [W - 330, H - 76, 0.92, -1], [W - 515, H - 66, 0.76, -1],
            [96, H * 0.34, 0.88, 1], [92, H * 0.66, 0.88, 1],
            [W - 96, H * 0.34, 0.88, -1], [W - 92, H * 0.66, 0.88, -1],
        ];
        for (const [cx, cy, sc, flip] of cloudAnchors) {
            if (seen.weightAt(cx, cy) > 0.52) continue;
            const puffs = [[-42, 10, 28], [-15, -8, 37], [18, -4, 33], [46, 9, 25], [2, 15, 30]];
            ctx.fillStyle = rgba(pal.cloudFill, 0.84);
            ctx.beginPath();
            for (const [dx, dy, r] of puffs) {
                const px = cx + dx * sc * flip, py = cy + dy * sc;
                ctx.moveTo(px + r * sc, py);
                ctx.arc(px, py, r * sc, 0, TAU);
            }
            ctx.fill();

            ctx.strokeStyle = rgba(pal.sketchInk, 0.42);
            ctx.lineWidth = 1.45;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(cx - 14 * sc * flip, cy - 6 * sc, 34 * sc, Math.PI * 0.95, Math.PI * 1.95);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx + 20 * sc * flip, cy - 2 * sc, 29 * sc, Math.PI * 1.08, Math.PI * 2.08);
            ctx.stroke();
            ctx.lineWidth = 0.95;
            ctx.strokeStyle = rgba(pal.sketchInk, 0.26);
            ctx.beginPath();
            ctx.arc(cx - 14 * sc * flip, cy - 6 * sc, 29 * sc, Math.PI * 1.05, Math.PI * 1.85);
            ctx.stroke();
            ctx.lineWidth = 1.3;
            ctx.strokeStyle = rgba(pal.sketchInk, 0.38);
            ctx.beginPath();
            ctx.arc(cx - 38 * sc * flip, cy + 10 * sc, 16 * sc, Math.PI * 0.35, Math.PI * 1.72);
            ctx.stroke();
        }

        const roseCandidates = [[W - 156, H - 156], [W - 160, 176], [164, H - 156]];
        const roseSpot = roseCandidates.find(([rx, ry]) => seen.weightAt(rx, ry) < 0.25);
        if (roseSpot) {
            const [rx, ry] = roseSpot;
            const R = 42;
            ctx.save();
            ctx.translate(rx, ry);
            ctx.strokeStyle = rgba(pal.sketchInk, 0.26);
            ctx.fillStyle = rgba(pal.sketchInk, 0.18);
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.arc(0, 0, R, 0, TAU);
            ctx.arc(0, 0, R * 0.78, 0, TAU);
            ctx.stroke();
            for (let k = 0; k < 8; k++) {
                ctx.save();
                ctx.rotate((k * Math.PI) / 4);
                const tip = k % 2 === 0 ? R * 1.12 : R * 0.72;
                ctx.beginPath();
                ctx.moveTo(0, -tip);
                ctx.lineTo(4.2, -5);
                ctx.lineTo(0, 0);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(0, -tip);
                ctx.lineTo(-4.2, -5);
                ctx.lineTo(0, 0);
                ctx.closePath();
                ctx.stroke();
                ctx.restore();
            }
            ctx.restore();
        }
    }

    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.38, W / 2, H / 2, Math.hypot(W, H) * 0.56);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, pal.vignette);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    const mOut = 20, mIn = 28;
    ctx.strokeStyle = rgba(pal.ink, pal.scheme === 'dark' ? 0.62 : 0.76);
    ctx.lineWidth = 2.6;
    ctx.strokeRect(mOut, mOut, W - mOut * 2, H - mOut * 2);
    ctx.strokeStyle = rgba(pal.ink, pal.scheme === 'dark' ? 0.38 : 0.48);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(mIn, mIn, W - mIn * 2, H - mIn * 2);

    const segW = 96;
    ctx.fillStyle = rgba(pal.ink, pal.scheme === 'dark' ? 0.24 : 0.22);
    for (let x = mIn, k = 0; x < W - mIn - 10; x += segW, k++) {
        if (k % 2 === 0) {
            const w = Math.min(segW, W - mIn - x);
            ctx.fillRect(x, mOut + 1.5, w, mIn - mOut - 3);
            ctx.fillRect(x, H - mIn + 1.5, w, mIn - mOut - 3);
        }
    }
    for (let y = mIn, k = 0; y < H - mIn - 10; y += segW, k++) {
        if (k % 2 === 1) {
            const h = Math.min(segW, H - mIn - y);
            ctx.fillRect(mOut + 1.5, y, mIn - mOut - 3, h);
            ctx.fillRect(W - mIn + 1.5, y, mIn - mOut - 3, h);
        }
    }

    ctx.restore();
    void rng;
}

// 分片生成器：按时间预算流式产出底图与夜间暖灯层（保持 function* + 尾部 export 语法兼容构建器）
function* renderWorldAtlasSteps(ctx, atlas, options = {}) {
    const W = ATLAS_CANVAS_WIDTH;
    const H = ATLAS_CANVAS_HEIGHT;
    const scale = options.scale || 1;
    const wv = options.worldview || atlas.worldview || 'fantasy';
    const isSnow = /雪|冰|霜|严冬|暴雪|snow|blizzard/i.test(String(options.weather || ''));
    const pal = getAtlasPalette(wv);
    const createCanvas = typeof options.createCanvas === 'function' ? options.createCanvas : null;

    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    const tile = getAtlasPaperTile(pal, createCanvas);
    const pat = tile && ctx.createPattern?.(tile, 'repeat');
    if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, W, H);
    } else {
        ctx.fillStyle = rgba(pal.paper, 1);
        ctx.fillRect(0, 0, W, H);
    }
    yield 'paper';

    const seen = buildSeenMask(atlas, pal, W, H, createCanvas);
    if (wv === 'modern' || wv === 'scifi') {
        return yield* renderModernOrScifiAtlasSteps(ctx, atlas, {
            worldview: wv,
            pal,
            seen,
            scale,
            isSnow,
            createCanvas,
        });
    }

    const features = planCartographicFeatures(atlas, W, H, wv);
    yield 'plan';

    const colorCanvas = createCanvas?.(W, H);
    const cctx = colorCanvas?.getContext?.('2d');
    if (cctx && seen.maskSmall) {
        paintWatercolorLayer(cctx, atlas, features, pal, W, H, createCanvas, isSnow);
        cctx.globalCompositeOperation = 'destination-in';
        cctx.imageSmoothingEnabled = true;
        cctx.drawImage(seen.maskSmall, 0, 0, W, H);
        cctx.globalCompositeOperation = 'source-over';

        ctx.save();
        ctx.globalCompositeOperation = pal.scheme === 'dark' ? 'source-over' : 'multiply';
        ctx.drawImage(colorCanvas, 0, 0, W, H);
        ctx.restore();

        if (seen.ringSmall) {
            ctx.save();
            ctx.imageSmoothingEnabled = true;
            ctx.globalCompositeOperation = pal.scheme === 'dark' ? 'screen' : 'multiply';
            ctx.drawImage(seen.ringSmall, 0, 0, W, H);
            ctx.restore();
        }
    }
    yield 'watercolor';

    paintCartographicLinework(ctx, atlas, features, pal, seen, W, H, isSnow);
    yield 'linework';

    paintCloudScrollsAndFrame(ctx, pal, seen, W, H, atlas.field.seed);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    yield 'frame';

    // 8) 丰富的夜间灯火层：城内万家窗火点点、双阙城门橘红火盆、桥头/渡口提灯与主塔/奥术塔辉光
    const lights = [];
    const mainTone = wv === 'magic' ? 'magic' : 'warm';
    for (const n of atlas.nodes) {
        if (n.category === 'water_body' || n.category === 'forest') continue;
        lights.push({
            x: n.px,
            y: n.py,
            r: n.visited ? 92 : 42,
            a: n.visited ? 0.82 : 0.28,
            tone: (wv === 'magic' && (n.category === 'academy' || n.category === 'shrine')) ? 'magic' : 'warm',
        });
    }
    for (let i = 0; i < features.buildings.length; i += 2) {
        const b = features.buildings[i];
        const w = seen.weightAt(b.px, b.py);
        if (w > 0.30) {
            lights.push({
                x: b.px,
                y: b.py,
                r: 22 + (i % 3) * 6,
                a: 0.42 + 0.26 * w,
                tone: 'warm',
                pinpoint: true,
            });
        }
    }
    for (const st of atlas.settlements || []) {
        for (const g of st.gates || []) {
            if (seen.weightAt(g.px, g.py) > 0.25) {
                lights.push({ x: g.px, y: g.py, r: 34, a: 0.72, tone: 'torch', pinpoint: true });
            }
        }
    }
    for (const ct of features.citadels || []) {
        if (seen.weightAt(ct.px, ct.py) > 0.25) {
            lights.push({ x: ct.px, y: ct.py - 12 * ct.scale, r: 58, a: 0.76, tone: mainTone, pinpoint: true });
        }
    }
    for (const br of features.bridges || []) {
        if (seen.weightAt(br.px, br.py) > 0.28) {
            lights.push({ x: br.px, y: br.py, r: 36, a: 0.62, tone: 'torch', pinpoint: true });
        }
    }
    for (const pr of features.piers || []) {
        if (seen.weightAt(pr.px, pr.py) > 0.28) {
            lights.push({ x: pr.px, y: pr.py, r: 30, a: 0.56, tone: 'warm', pinpoint: true });
        }
    }
    return lights;
}

export { planCartographicFeatures, renderWorldAtlasSteps };
