// 四方世界手绘铁胆墨水与水彩设色构件精灵库（{ art, mask } 双通道离屏生成）：
// 1. 每个构件统一按正面朝南（facing='s'）绘制在独立离屏 Canvas 上，由主渲染器按 ROT 旋转落位；
// 2. 自动提取精准不透明剪影 mask，用于擦空家具下方的地板拼缝与网格（destination-out）、生成东南向交叉排线阴影（shadowOf）与接触暗边；
// 3. 支持八大世界观专属木石/金属/织物设色，精细呈现书脊、杯碟、桌木纹、壁炉火炭、全息星环、鸟居、留声机等俯视制图细节。

import { createRandom, hashString } from './seed-random.js';

const TAU = Math.PI * 2;
const SPRITE_CACHE = new Map();
const SPRITE_CACHE_MAX = 260;
const HATCH_CACHE = new Map();

function makeOffscreen(w, h, doc) {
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

// 构件标准朝南原型尺寸 [宽, 深] 与阴影偏移量（单位：格）
const SYMBOL_SPECS = Object.freeze({
    counter: { size: [4, 1], shadow: [0.09, 0.09] },
    bar: { size: [4, 1], shadow: [0.09, 0.09] },
    table_long: { size: [3, 1], shadow: [0.08, 0.08] },
    table_round: { size: [2, 2], shadow: [0.08, 0.08] },
    table_square: { size: [1, 1], shadow: [0.07, 0.07] },
    bench: { size: [2, 1], shadow: [0.06, 0.06] },
    chair: { size: [1, 1], shadow: [0.05, 0.05] },
    stool: { size: [1, 1], shadow: [0.05, 0.05] },
    bed: { size: [1, 2], shadow: [0.08, 0.08] },
    chest: { size: [1, 1], shadow: [0.06, 0.06] },
    wardrobe: { size: [2, 1], shadow: [0.11, 0.11] },
    shelf: { size: [3, 1], shadow: [0.1, 0.1] },
    bookshelf: { size: [3, 1], shadow: [0.11, 0.11] },
    desk: { size: [2, 1], shadow: [0.08, 0.08] },
    notice_board: { size: [2, 1], shadow: [0.06, 0.06] },
    barrel: { size: [1, 1], shadow: [0.07, 0.07] },
    crate: { size: [1, 1], shadow: [0.07, 0.07] },
    sacks: { size: [1, 1], shadow: [0.06, 0.06] },
    keg_rack: { size: [2, 1], shadow: [0.09, 0.09] },
    hearth: { size: [2, 1], shadow: [0.1, 0.1] },
    stove: { size: [2, 1], shadow: [0.08, 0.08] },
    forge: { size: [2, 1], shadow: [0.09, 0.09] },
    workbench: { size: [2, 1], shadow: [0.08, 0.08] },
    altar: { size: [2, 1], shadow: [0.1, 0.1] },
    statue: { size: [1, 1], shadow: [0.12, 0.12] },
    pillar: { size: [1, 1], shadow: [0.12, 0.12] },
    throne: { size: [1, 1], shadow: [0.1, 0.1] },
    rug: { size: [3, 2], shadow: [0, 0], overlay: true },
    cauldron: { size: [1, 1], shadow: [0.08, 0.08] },
    weapon_rack: { size: [2, 1], shadow: [0.08, 0.08] },
    cage: { size: [2, 2], shadow: [0.1, 0.1] },
    coffin: { size: [1, 2], shadow: [0.08, 0.08] },
    well: { size: [2, 2], shadow: [0.1, 0.1] },
    fountain: { size: [2, 2], shadow: [0.1, 0.1] },
    cart: { size: [2, 1], shadow: [0.09, 0.09] },
    market_stall: { size: [3, 2], shadow: [0.12, 0.12] },
    tent: { size: [3, 3], shadow: [0.13, 0.13] },
    campfire: { size: [1, 1], shadow: [0.04, 0.04] },
    brazier: { size: [1, 1], shadow: [0.07, 0.07] },
    wall_torch: { size: [1, 1], shadow: [0.04, 0.04] },
    candelabrum: { size: [1, 1], shadow: [0.07, 0.07] },
    ladder: { size: [1, 1], shadow: [0.04, 0.04] },
    stairs: { size: [2, 3], shadow: [0.04, 0.04] },
    trapdoor: { size: [1, 1], shadow: [0, 0], overlay: true },
    grate: { size: [1, 1], shadow: [0, 0], overlay: true },
    sluice: { size: [2, 1], shadow: [0.08, 0.08] },
    plank_bridge: { size: [3, 2], shadow: [0.07, 0.07] },
    rubble: { size: [2, 2], shadow: [0.04, 0.04], overlay: true },
    boulder: { size: [2, 2], shadow: [0.11, 0.11] },
    tree: { size: [2, 2], shadow: [0.15, 0.15] },
    bush: { size: [1, 1], shadow: [0.07, 0.07] },
    stump: { size: [1, 1], shadow: [0.07, 0.07] },
    bones: { size: [1, 1], shadow: [0.03, 0.03], overlay: true },
    nest: { size: [2, 2], shadow: [0.05, 0.05] },
    mine_cart: { size: [2, 1], shadow: [0.08, 0.08] },
    rails: { size: [3, 1], shadow: [0, 0], overlay: true },
    hay: { size: [2, 2], shadow: [0.04, 0.04], overlay: true },
    trough: { size: [2, 1], shadow: [0.06, 0.06] },
    fence: { size: [3, 1], shadow: [0.06, 0.06] },
    // 扩展世界观构件
    sofa: { size: [2, 1], shadow: [0.08, 0.08] },
    fridge: { size: [3, 1], shadow: [0.11, 0.11] },
    vending: { size: [1, 1], shadow: [0.11, 0.11] },
    locker: { size: [2, 1], shadow: [0.1, 0.1] },
    streetlamp: { size: [1, 1], shadow: [0.1, 0.1] },
    car: { size: [3, 2], shadow: [0.11, 0.11] },
    parasol: { size: [2, 2], shadow: [0.13, 0.13] },
    planter: { size: [2, 1], shadow: [0.07, 0.07] },
    crosswalk: { size: [3, 2], shadow: [0, 0], overlay: true },
    bike_rack: { size: [2, 1], shadow: [0.06, 0.06] },
    doormat: { size: [2, 1], shadow: [0, 0], overlay: true },
    manhole: { size: [1, 1], shadow: [0, 0], overlay: true },
    podium: { size: [2, 1], shadow: [0.08, 0.08] },
    low_table: { size: [2, 1], shadow: [0.05, 0.05] },
    cushion: { size: [1, 1], shadow: [0.03, 0.03] },
    zither_table: { size: [2, 1], shadow: [0.07, 0.07] },
    screen: { size: [3, 1], shadow: [0.1, 0.1] },
    incense: { size: [1, 1], shadow: [0.08, 0.08] },
    rockery: { size: [2, 2], shadow: [0.12, 0.12] },
    bamboo: { size: [2, 2], shadow: [0.13, 0.13] },
    water_vat: { size: [1, 1], shadow: [0.08, 0.08] },
    lantern: { size: [1, 1], shadow: [0.09, 0.09] },
    gas_lamp: { size: [1, 1], shadow: [0.1, 0.1] },
    sakura: { size: [2, 2], shadow: [0.15, 0.15] },
    torii_gate: { size: [3, 1], shadow: [0.13, 0.13] },
    gramophone: { size: [1, 1], shadow: [0.08, 0.08] },
    console: { size: [3, 1], shadow: [0.09, 0.09] },
    holo_table: { size: [2, 2], shadow: [0.09, 0.09] },
    server_rack: { size: [3, 1], shadow: [0.11, 0.11] },
    cryo_pod: { size: [1, 2], shadow: [0.09, 0.09] },
    reactor: { size: [3, 3], shadow: [0.13, 0.13] },
    barricade: { size: [3, 1], shadow: [0.08, 0.08] },
    barrel_fire: { size: [1, 1], shadow: [0.07, 0.07] },
    generator: { size: [2, 1], shadow: [0.09, 0.09] },
    wreck: { size: [3, 2], shadow: [0.1, 0.1] },
    magic_circle: { size: [3, 3], shadow: [0, 0], overlay: true },
    crystal: { size: [1, 1], shadow: [0.1, 0.1] },
    alembic: { size: [2, 1], shadow: [0.08, 0.08] },
    gurney: { size: [2, 1], shadow: [0.08, 0.08] },
    dead_tree: { size: [2, 2], shadow: [0.12, 0.12] },
    gravestone: { size: [1, 1], shadow: [0.09, 0.09] },
    wheelchair: { size: [1, 1], shadow: [0.07, 0.07] },
    iv_stand: { size: [1, 1], shadow: [0.06, 0.06] },
    curtain: { size: [3, 1], shadow: [0.06, 0.06] },
});

export function symbolInfo(type) {
    return SYMBOL_SPECS[type] || { size: [1, 1], shadow: [0.07, 0.07] };
}

// 四方世界标志性的 45° 双交叉排线阴影瓷砖（用于家具投影填充）
export function getHatchPatternTile(pal, doc) {
    const key = pal.id;
    if (HATCH_CACHE.has(key)) return HATCH_CACHE.get(key);
    const S = 48;
    const off = makeOffscreen(S, S, doc);
    if (!off) return null;
    const { c, g } = off;
    const [ir, ig, ib] = pal.inkRgb || [38, 27, 20];
    const isDark = pal.scheme === 'dark';
    g.strokeStyle = isDark ? `rgba(4, 10, 20, 0.85)` : `rgba(${ir}, ${ig}, ${ib}, 0.78)`;
    g.lineCap = 'round';
    g.lineWidth = 2.4;
    const step = 8;
    g.beginPath();
    for (let k = -S; k < S * 2; k += step) {
        g.moveTo(k, 0);
        g.lineTo(k + S, S);
    }
    g.stroke();
    g.lineWidth = 1.4;
    g.strokeStyle = isDark ? `rgba(4, 10, 20, 0.45)` : `rgba(${ir}, ${ig}, ${ib}, 0.34)`;
    g.beginPath();
    for (let k = -S; k < S * 2; k += step * 2) {
        g.moveTo(k + S, 0);
        g.lineTo(k, S);
    }
    g.stroke();
    HATCH_CACHE.set(key, c);
    return c;
}

function inkColor(pal, alpha = 1) {
    const [r, g, b] = pal.inkRgb || [38, 27, 20];
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// 绘制带水彩浓淡边与铁胆墨水轮廓的圆角框
function inkedBox(g, x, y, w, h, r, fill, hi, ink, lw) {
    g.beginPath();
    g.roundRect(x, y, w, h, Math.min(r, w * 0.45, h * 0.45));
    g.fillStyle = fill;
    g.fill();
    if (hi) {
        g.save();
        g.clip();
        const gr = g.createLinearGradient(x, y, x + w * 0.65, y + h * 0.85);
        gr.addColorStop(0, hi);
        gr.addColorStop(0.55, 'rgba(255,255,255,0)');
        gr.addColorStop(1, 'rgba(0,0,0,0.14)');
        g.fillStyle = gr;
        g.fillRect(x, y, w, h);
        g.restore();
    }
    g.lineWidth = lw;
    g.strokeStyle = ink;
    g.stroke();
}

function woodPlanks(g, x, y, w, h, lw, ink, horiz = true) {
    g.save();
    g.beginPath();
    g.rect(x + lw, y + lw, Math.max(1, w - lw * 2), Math.max(1, h - lw * 2));
    g.clip();
    g.strokeStyle = ink;
    g.globalAlpha = 0.28;
    g.lineWidth = lw * 0.52;
    const step = Math.max(8, Math.min(w, h) * 0.24);
    g.beginPath();
    if (horiz) {
        for (let py = y + step; py < y + h - 2; py += step) {
            g.moveTo(x + 2, py);
            g.lineTo(x + w - 2, py);
        }
    } else {
        for (let px = x + step; px < x + w - 2; px += step) {
            g.moveTo(px, y + 2);
            g.lineTo(px, y + h - 2);
        }
    }
    g.stroke();
    g.restore();
}

function drawCrownFoliage(g, cx, cy, r, cols, ink, lw, rng, blossoms = null) {
    const lobes = 9;
    g.beginPath();
    for (let i = 0; i < lobes; i++) {
        const a0 = (i / lobes) * TAU;
        const a1 = ((i + 1) / lobes) * TAU;
        const am = (a0 + a1) / 2;
        const rr = r * (0.86 + rng.range(-0.08, 0.1));
        const px0 = cx + Math.cos(a0) * r * 0.78, py0 = cy + Math.sin(a0) * r * 0.78;
        const px1 = cx + Math.cos(a1) * r * 0.78, py1 = cy + Math.sin(a1) * r * 0.78;
        const cpx = cx + Math.cos(am) * rr * 1.16, cpy = cy + Math.sin(am) * rr * 1.16;
        if (i === 0) g.moveTo(px0, py0);
        g.quadraticCurveTo(cpx, cpy, px1, py1);
    }
    g.closePath();
    g.fillStyle = cols[1];
    g.fill();
    g.save();
    g.clip();
    // 西北受光亮斑与东南背光水彩沉淀
    g.fillStyle = cols[2];
    g.globalAlpha = 0.55;
    g.beginPath();
    g.arc(cx - r * 0.24, cy - r * 0.24, r * 0.62, 0, TAU);
    g.fill();
    g.fillStyle = cols[0];
    g.globalAlpha = 0.45;
    g.beginPath();
    g.arc(cx + r * 0.3, cy + r * 0.3, r * 0.68, 0, TAU);
    g.fill();
    g.globalAlpha = 0.55;
    g.strokeStyle = ink;
    g.lineWidth = lw * 0.55;
    // 内部叶丛簇笔触
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3;
        const lx = cx + Math.cos(a) * r * 0.42, ly = cy + Math.sin(a) * r * 0.42;
        g.beginPath();
        g.arc(lx, ly, r * 0.22, a - 0.9, a + 0.9);
        g.stroke();
    }
    if (blossoms) {
        g.globalAlpha = 0.85;
        g.fillStyle = blossoms;
        for (let i = 0; i < 10; i++) {
            const bx = cx + rng.range(-r * 0.55, r * 0.55);
            const by = cy + rng.range(-r * 0.55, r * 0.55);
            g.beginPath();
            g.arc(bx, by, Math.max(2, r * 0.08), 0, TAU);
            g.fill();
        }
    }
    g.restore();
    g.lineWidth = lw * 1.05;
    g.strokeStyle = ink;
    g.stroke();
}

function renderFeatureArt(g, type, W, H, c, pal, rng) {
    const lw = Math.max(1.8, c * 0.028);
    const ink = inkColor(pal, 0.94);
    const inkSoft = inkColor(pal, 0.48);
    const [woodBase, woodHi, woodDark] = pal.woodTone;
    const [metalBase, metalHi, metalDark] = pal.metalTone;
    const [fabBase, fabHi, fabDark] = pal.fabricTone;
    const pad = Math.max(3, c * 0.08);
    const x = pad, y = pad, w = Math.max(6, W - pad * 2), h = Math.max(6, H - pad * 2);
    const cx = W / 2, cy = H / 2;

    g.lineCap = 'round';
    g.lineJoin = 'round';

    switch (type) {
        case 'counter':
        case 'bar': {
            const ch = Math.min(h, c * 0.78);
            const cy0 = y + (h - ch) * 0.35;
            inkedBox(g, x, cy0, w, ch, c * 0.06, woodBase, woodHi, ink, lw);
            woodPlanks(g, x, cy0, w, ch, lw, ink, w >= h);
            // 前沿厚台面线 + 台面账册/杯盏
            g.strokeStyle = ink;
            g.lineWidth = lw * 0.75;
            g.strokeRect(x + lw * 1.4, cy0 + ch * 0.62, Math.max(2, w - lw * 2.8), ch * 0.26);
            const items = Math.max(1, Math.floor(w / (c * 1.2)));
            for (let i = 0; i < items; i++) {
                const ix = x + ((i + 0.5) / items) * w;
                if (i === 0 && w > c * 1.6) {
                    inkedBox(g, ix - c * 0.22, cy0 + ch * 0.16, c * 0.44, ch * 0.38, 2, '#f5eedc', null, ink, lw * 0.65);
                } else {
                    g.fillStyle = metalHi;
                    g.beginPath(); g.arc(ix, cy0 + ch * 0.34, Math.max(2.5, c * 0.1), 0, TAU); g.fill();
                    g.lineWidth = lw * 0.6; g.strokeStyle = ink; g.stroke();
                }
            }
            break;
        }
        case 'table_long':
        case 'table_square':
        case 'desk':
        case 'low_table':
        case 'workbench':
        case 'podium': {
            const inset = type === 'table_square' ? c * 0.06 : c * 0.04;
            inkedBox(g, x + inset, y + inset, w - inset * 2, h - inset * 2, c * 0.05, woodBase, woodHi, ink, lw);
            woodPlanks(g, x + inset, y + inset, w - inset * 2, h - inset * 2, lw, ink, w >= h);
            // 桌面文书或餐盘点缀
            if (type === 'desk' || type === 'podium') {
                inkedBox(g, cx - c * 0.26, cy - c * 0.16, c * 0.52, c * 0.34, 2, '#f7f2e4', null, ink, lw * 0.65);
                g.beginPath(); g.arc(cx + c * 0.38, cy - c * 0.08, c * 0.08, 0, TAU);
                g.fillStyle = pal.accent; g.fill(); g.strokeStyle = ink; g.lineWidth = lw * 0.55; g.stroke();
            } else if (type === 'workbench') {
                inkedBox(g, x + w * 0.14, y + h * 0.2, c * 0.38, c * 0.26, 2, metalBase, metalHi, ink, lw * 0.65);
            } else if (w >= c * 1.6) {
                for (const ox of [-w * 0.26, w * 0.24]) {
                    g.beginPath(); g.arc(cx + ox, cy, Math.max(3, c * 0.12), 0, TAU);
                    g.fillStyle = '#f2ece0'; g.fill(); g.strokeStyle = ink; g.lineWidth = lw * 0.6; g.stroke();
                }
            }
            break;
        }
        case 'table_round': {
            const r = Math.min(w, h) * 0.46;
            g.beginPath(); g.arc(cx, cy, r, 0, TAU);
            g.fillStyle = woodBase; g.fill();
            g.save(); g.clip();
            woodPlanks(g, cx - r, cy - r, r * 2, r * 2, lw, ink, true);
            const gr = g.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.05, cx, cy, r);
            gr.addColorStop(0, 'rgba(255,255,255,0.24)');
            gr.addColorStop(1, 'rgba(0,0,0,0.12)');
            g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2);
            g.restore();
            g.lineWidth = lw; g.strokeStyle = ink;
            g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
            g.lineWidth = lw * 0.55; g.strokeStyle = inkSoft;
            g.beginPath(); g.arc(cx, cy, r * 0.84, 0, TAU); g.stroke();
            for (const a of [0.6, 2.5, 4.4]) {
                g.beginPath(); g.arc(cx + Math.cos(a) * r * 0.45, cy + Math.sin(a) * r * 0.45, r * 0.14, 0, TAU);
                g.fillStyle = '#f5f0e4'; g.fill(); g.strokeStyle = ink; g.lineWidth = lw * 0.55; g.stroke();
            }
            break;
        }
        case 'bench': {
            const bh = Math.min(h, c * 0.52);
            const by = cy - bh / 2;
            inkedBox(g, x, by, w, bh, c * 0.05, woodBase, woodHi, ink, lw);
            woodPlanks(g, x, by, w, bh, lw, ink, true);
            break;
        }
        case 'sofa': {
            const sh = Math.min(h, c * 0.8);
            const sy = cy - sh / 2;
            inkedBox(g, x, sy, w, sh, c * 0.12, fabBase, fabHi, ink, lw);
            // 靠背与左右扶手（朝南坐）
            inkedBox(g, x, sy, w, sh * 0.32, c * 0.08, fabDark, fabBase, ink, lw * 0.8);
            inkedBox(g, x, sy, c * 0.2, sh * 0.92, c * 0.06, fabDark, fabBase, ink, lw * 0.75);
            inkedBox(g, x + w - c * 0.2, sy, c * 0.2, sh * 0.92, c * 0.06, fabDark, fabBase, ink, lw * 0.75);
            break;
        }
        case 'chair':
        case 'throne':
        case 'wheelchair': {
            const s = Math.min(w, h) * (type === 'throne' ? 0.74 : 0.58);
            const sx = cx - s / 2, sy = cy - s / 2;
            const fill = type === 'throne' ? fabBase : woodBase;
            inkedBox(g, sx, sy, s, s, c * 0.08, fill, type === 'throne' ? fabHi : woodHi, ink, lw * 0.9);
            // 北侧椅背（正面朝南）
            inkedBox(g, sx - lw * 0.5, sy - lw * 0.5, s + lw, s * 0.26, c * 0.05, type === 'throne' ? metalBase : woodDark, null, ink, lw * 0.85);
            if (type === 'wheelchair') {
                g.lineWidth = lw * 0.95; g.strokeStyle = metalDark;
                drawSegment(g, sx - lw * 1.2, sy + s * 0.1, sx - lw * 1.2, sy + s * 0.95);
                drawSegment(g, sx + s + lw * 1.2, sy + s * 0.1, sx + s + lw * 1.2, sy + s * 0.95);
            }
            break;
        }
        case 'stool':
        case 'cushion': {
            const r = Math.min(w, h) * (type === 'cushion' ? 0.36 : 0.29);
            if (type === 'cushion') {
                inkedBox(g, cx - r, cy - r, r * 2, r * 2, c * 0.12, fabBase, fabHi, ink, lw * 0.85);
                g.strokeStyle = inkSoft; g.lineWidth = lw * 0.5;
                drawSegment(g, cx - r * 0.35, cy - r * 0.35, cx + r * 0.35, cy + r * 0.35);
                drawSegment(g, cx + r * 0.35, cy - r * 0.35, cx - r * 0.35, cy + r * 0.35);
            } else {
                g.beginPath(); g.arc(cx, cy, r, 0, TAU);
                g.fillStyle = woodBase; g.fill();
                g.lineWidth = lw * 0.85; g.strokeStyle = ink; g.stroke();
                g.beginPath(); g.arc(cx, cy, r * 0.62, 0, TAU);
                g.strokeStyle = inkSoft; g.lineWidth = lw * 0.5; g.stroke();
            }
            break;
        }
        case 'bed':
        case 'gurney':
        case 'cryo_pod': {
            const frameCol = type === 'bed' ? woodBase : metalBase;
            inkedBox(g, x, y, w, h, type === 'cryo_pod' ? Math.min(w, h) * 0.35 : c * 0.07, frameCol, type === 'bed' ? woodHi : metalHi, ink, lw);
            if (type === 'cryo_pod') {
                inkedBox(g, x + w * 0.14, y + h * 0.12, w * 0.72, h * 0.76, w * 0.3, pal.windowGlass, '#ffffff', ink, lw * 0.8);
            } else {
                // 白色床单 + 北端枕头 + 南半棉被折边
                inkedBox(g, x + w * 0.08, y + h * 0.06, w * 0.84, h * 0.88, c * 0.05, '#f4efe4', '#ffffff', ink, lw * 0.7);
                inkedBox(g, x + w * 0.16, y + h * 0.1, w * 0.68, h * 0.2, c * 0.06, '#ffffff', null, ink, lw * 0.65);
                inkedBox(g, x + w * 0.08, y + h * 0.36, w * 0.84, h * 0.58, c * 0.05, fabBase, fabHi, ink, lw * 0.75);
            }
            break;
        }
        case 'bookshelf':
        case 'shelf':
        case 'fridge':
        case 'locker':
        case 'wardrobe':
        case 'server_rack':
        case 'weapon_rack':
        case 'keg_rack': {
            const sh = Math.min(h, c * 0.68);
            const sy = y;
            const isMetal = type === 'fridge' || type === 'locker' || type === 'server_rack';
            inkedBox(g, x, sy, w, sh, c * 0.04, isMetal ? metalBase : woodDark, isMetal ? metalHi : woodBase, ink, lw);
            if (type === 'bookshelf' || type === 'shelf') {
                const spinePalette = ['#b84a3c', '#3e6e94', '#52824e', '#c89642', '#745286', '#ebe2ce'];
                let bx = x + lw * 1.4;
                let idx = 0;
                while (bx < x + w - lw * 2.2) {
                    const bw = Math.max(3.5, c * rng.range(0.08, 0.15));
                    const bh = sh * rng.range(0.58, 0.78);
                    g.fillStyle = spinePalette[idx % spinePalette.length];
                    g.fillRect(bx, sy + lw * 1.2, Math.min(bw, x + w - lw * 1.4 - bx), bh);
                    g.strokeStyle = ink; g.lineWidth = lw * 0.48;
                    g.strokeRect(bx, sy + lw * 1.2, Math.min(bw, x + w - lw * 1.4 - bx), bh);
                    bx += bw + 1;
                    idx++;
                }
            } else if (type === 'fridge') {
                const doors = Math.max(2, Math.round(w / (c * 0.9)));
                for (let i = 0; i < doors; i++) {
                    const dx = x + (i * w) / doors + 2;
                    const dw = w / doors - 4;
                    inkedBox(g, dx, sy + sh * 0.18, dw, sh * 0.68, 2, pal.windowGlass, '#ffffff', ink, lw * 0.6);
                }
            } else {
                const bays = Math.max(2, Math.round(w / c));
                g.strokeStyle = ink; g.lineWidth = lw * 0.65;
                for (let i = 1; i < bays; i++) {
                    const dx = x + (i * w) / bays;
                    drawSegment(g, dx, sy + 2, dx, sy + sh - 2);
                }
                if (type === 'server_rack') {
                    g.fillStyle = pal.accent;
                    for (let i = 0; i < bays; i++) {
                        g.fillRect(x + ((i + 0.3) * w) / bays, sy + sh * 0.65, 4, 3);
                    }
                }
            }
            break;
        }
        case 'barrel':
        case 'water_vat':
        case 'barrel_fire': {
            const r = Math.min(w, h) * 0.38;
            g.beginPath(); g.arc(cx, cy, r, 0, TAU);
            g.fillStyle = type === 'barrel_fire' ? metalDark : woodBase; g.fill();
            g.lineWidth = lw; g.strokeStyle = ink; g.stroke();
            g.beginPath(); g.arc(cx, cy, r * 0.72, 0, TAU);
            if (type === 'water_vat') {
                g.fillStyle = `rgb(${pal.washes.water_shallow.rgb.join(',')})`; g.fill();
            } else if (type === 'barrel_fire') {
                g.fillStyle = '#ea6a2a'; g.fill();
                g.beginPath(); g.arc(cx, cy, r * 0.42, 0, TAU); g.fillStyle = '#fde047'; g.fill();
            } else {
                g.save(); g.clip();
                woodPlanks(g, cx - r, cy - r, r * 2, r * 2, lw, ink, false);
                g.restore();
            }
            g.lineWidth = lw * 0.7; g.strokeStyle = ink; g.stroke();
            break;
        }
        case 'crate':
        case 'chest':
        case 'coffin': {
            const s = type === 'coffin' ? [w * 0.72, h * 0.9] : [w * 0.78, h * 0.78];
            const bx = cx - s[0] / 2, by = cy - s[1] / 2;
            inkedBox(g, bx, by, s[0], s[1], c * 0.05, woodBase, woodHi, ink, lw);
            g.strokeStyle = ink; g.lineWidth = lw * 0.65;
            if (type === 'crate') {
                drawSegment(g, bx + lw, by + lw, bx + s[0] - lw, by + s[1] - lw);
                drawSegment(g, bx + s[0] - lw, by + lw, bx + lw, by + s[1] - lw);
            } else {
                // 铁箍与锁扣
                drawSegment(g, bx + s[0] * 0.25, by, bx + s[0] * 0.25, by + s[1]);
                drawSegment(g, bx + s[0] * 0.75, by, bx + s[0] * 0.75, by + s[1]);
                g.fillStyle = metalHi;
                g.fillRect(cx - c * 0.07, by + s[1] - c * 0.12, c * 0.14, c * 0.12);
                g.strokeRect(cx - c * 0.07, by + s[1] - c * 0.12, c * 0.14, c * 0.12);
            }
            break;
        }
        case 'sacks':
        case 'hay': {
            const fill = type === 'hay' ? '#dfc16d' : '#cbb48c';
            for (const [ox, oy, rx, ry, rot] of [[-0.14, 0.06, 0.28, 0.22, -0.3], [0.16, 0.08, 0.26, 0.21, 0.4], [0, -0.12, 0.27, 0.22, 0.1]]) {
                g.save();
                g.translate(cx + ox * w, cy + oy * h);
                g.rotate(rot);
                g.beginPath(); g.ellipse(0, 0, rx * w, ry * h, 0, 0, TAU);
                g.fillStyle = fill; g.fill();
                g.lineWidth = lw * 0.85; g.strokeStyle = ink; g.stroke();
                g.restore();
            }
            break;
        }
        case 'hearth':
        case 'stove':
        case 'forge': {
            const hh = Math.min(h, c * 0.76);
            inkedBox(g, x, y, w, hh, c * 0.05, metalDark, metalBase, ink, lw);
            // 炉膛暖火
            const fw = w * 0.56, fh = hh * 0.56;
            g.beginPath(); g.roundRect(cx - fw / 2, y + hh - fh - lw, fw, fh, c * 0.08);
            g.fillStyle = '#d95824'; g.fill();
            g.strokeStyle = ink; g.lineWidth = lw * 0.75; g.stroke();
            g.beginPath(); g.arc(cx, y + hh - fh * 0.45, Math.min(fw, fh) * 0.28, 0, TAU);
            g.fillStyle = '#fde047'; g.fill();
            break;
        }
        case 'campfire':
        case 'brazier':
        case 'candelabrum':
        case 'wall_torch':
        case 'streetlamp':
        case 'gas_lamp':
        case 'lantern':
        case 'incense': {
            const r = Math.min(w, h) * (type === 'campfire' ? 0.38 : 0.28);
            if (type === 'campfire') {
                // 石圈 + 交叉柴薪 + 篝火心
                g.fillStyle = metalBase;
                for (let i = 0; i < 8; i++) {
                    const a = (i / 8) * TAU;
                    g.beginPath(); g.arc(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, r * 0.24, 0, TAU);
                    g.fill(); g.lineWidth = lw * 0.65; g.strokeStyle = ink; g.stroke();
                }
            } else {
                g.beginPath(); g.arc(cx, cy, r, 0, TAU);
                g.fillStyle = metalBase; g.fill();
                g.lineWidth = lw * 0.9; g.strokeStyle = ink; g.stroke();
            }
            const glowCol = type === 'streetlamp' ? '#e0f2fe' : type === 'incense' ? '#d8b4fe' : '#fbbf24';
            g.beginPath(); g.arc(cx, cy, r * 0.55, 0, TAU);
            g.fillStyle = glowCol; g.fill();
            g.lineWidth = lw * 0.6; g.strokeStyle = ink; g.stroke();
            break;
        }
        case 'pillar':
        case 'statue':
        case 'gravestone': {
            const r = Math.min(w, h) * 0.36;
            if (type === 'gravestone') {
                inkedBox(g, cx - r, cy - r * 0.7, r * 2, r * 1.4, c * 0.08, metalBase, metalHi, ink, lw);
            } else {
                inkedBox(g, cx - r * 1.05, cy - r * 1.05, r * 2.1, r * 2.1, c * 0.04, metalBase, metalHi, ink, lw * 0.85);
                g.beginPath(); g.arc(cx, cy, r * 0.78, 0, TAU);
                g.fillStyle = metalHi; g.fill();
                g.lineWidth = lw * 0.85; g.strokeStyle = ink; g.stroke();
            }
            break;
        }
        case 'well':
        case 'fountain':
        case 'cauldron': {
            const r = Math.min(w, h) * 0.44;
            g.beginPath(); g.arc(cx, cy, r, 0, TAU);
            g.fillStyle = type === 'cauldron' ? metalDark : metalBase; g.fill();
            g.lineWidth = lw; g.strokeStyle = ink; g.stroke();
            g.beginPath(); g.arc(cx, cy, r * 0.68, 0, TAU);
            g.fillStyle = type === 'cauldron' ? '#65a30d' : `rgb(${pal.washes.water_shallow.rgb.join(',')})`;
            g.fill();
            g.lineWidth = lw * 0.75; g.strokeStyle = ink; g.stroke();
            if (type === 'fountain') {
                g.beginPath(); g.arc(cx, cy, r * 0.22, 0, TAU);
                g.fillStyle = metalHi; g.fill(); g.stroke();
            } else if (type === 'well') {
                drawSegment(g, cx - r, cy, cx + r, cy);
            }
            break;
        }
        case 'tree':
        case 'sakura':
        case 'bamboo':
        case 'bush':
        case 'dead_tree': {
            if (type === 'dead_tree') {
                g.strokeStyle = woodDark; g.lineWidth = lw * 1.5;
                for (let i = 0; i < 5; i++) {
                    const a = (i / 5) * TAU + 0.2;
                    const r = Math.min(w, h) * 0.42;
                    g.beginPath(); g.moveTo(cx, cy);
                    g.lineTo(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6);
                    g.lineTo(cx + Math.cos(a + 0.3) * r, cy + Math.sin(a + 0.3) * r);
                    g.stroke();
                }
                g.beginPath(); g.arc(cx, cy, c * 0.16, 0, TAU); g.fillStyle = woodDark; g.fill(); g.strokeStyle = ink; g.lineWidth = lw; g.stroke();
            } else {
                const cols = type === 'sakura'
                    ? ['#c86c8c', '#eda0bc', '#fce0eb']
                    : pal.foliage[0];
                const r = Math.min(w, h) * (type === 'bush' ? 0.36 : 0.43);
                drawCrownFoliage(g, cx, cy, r, cols, ink, lw, rng, type === 'sakura' ? '#ffffff' : null);
            }
            break;
        }
        case 'boulder':
        case 'rockery':
        case 'rubble':
        case 'stump': {
            const r = Math.min(w, h) * 0.4;
            if (type === 'stump') {
                g.beginPath(); g.arc(cx, cy, r * 0.8, 0, TAU);
                g.fillStyle = woodBase; g.fill(); g.lineWidth = lw; g.strokeStyle = ink; g.stroke();
                g.beginPath(); g.arc(cx, cy, r * 0.48, 0, TAU); g.strokeStyle = inkSoft; g.lineWidth = lw * 0.55; g.stroke();
            } else {
                const count = type === 'rubble' ? 4 : 2;
                for (let k = 0; k < count; k++) {
                    const ox = k === 0 ? 0 : rng.range(-w * 0.2, w * 0.2);
                    const oy = k === 0 ? 0 : rng.range(-h * 0.2, h * 0.2);
                    const rr = k === 0 ? r * (type === 'rubble' ? 0.55 : 0.95) : r * rng.range(0.35, 0.55);
                    g.beginPath();
                    for (let i = 0; i < 7; i++) {
                        const a = (i / 7) * TAU;
                        const q = rr * rng.range(0.78, 1.08);
                        const px = cx + ox + Math.cos(a) * q, py = cy + oy + Math.sin(a) * q;
                        if (i) g.lineTo(px, py); else g.moveTo(px, py);
                    }
                    g.closePath();
                    g.fillStyle = k % 2 ? metalHi : metalBase; g.fill();
                    g.lineWidth = lw * 0.85; g.strokeStyle = ink; g.stroke();
                }
            }
            break;
        }
        case 'stairs':
        case 'ladder': {
            inkedBox(g, x, y, w, h, 2, woodBase, woodHi, ink, lw);
            const steps = Math.max(4, Math.round(h / (c * 0.24)));
            g.strokeStyle = ink; g.lineWidth = lw * 0.68;
            for (let i = 1; i < steps; i++) {
                const sy = y + (i * h) / steps;
                drawSegment(g, x + lw, sy, x + w - lw, sy);
            }
            // 上行指示细箭线
            drawSegment(g, cx, y + h * 0.82, cx, y + h * 0.18);
            drawSegment(g, cx - c * 0.14, y + h * 0.32, cx, y + h * 0.18);
            drawSegment(g, cx + c * 0.14, y + h * 0.32, cx, y + h * 0.18);
            break;
        }
        case 'plank_bridge': {
            inkedBox(g, x, y, w, h, c * 0.04, woodBase, woodHi, ink, lw);
            woodPlanks(g, x, y, w, h, lw, ink, true);
            // 两侧桥栏立柱
            inkedBox(g, x, y, c * 0.14, h, 2, woodDark, null, ink, lw * 0.8);
            inkedBox(g, x + w - c * 0.14, y, c * 0.14, h, 2, woodDark, null, ink, lw * 0.8);
            break;
        }
        case 'rug':
        case 'doormat': {
            const p = c * 0.06;
            inkedBox(g, p, p, W - p * 2, H - p * 2, c * 0.05, fabBase, fabHi, ink, lw * 0.8);
            g.strokeStyle = pal.accent; g.lineWidth = lw * 0.7;
            g.strokeRect(p + c * 0.12, p + c * 0.12, Math.max(4, W - (p + c * 0.12) * 2), Math.max(4, H - (p + c * 0.12) * 2));
            break;
        }
        case 'crosswalk': {
            const bars = Math.max(4, Math.floor(h / (c * 0.28)));
            const barH = (h / bars) * 0.54;
            g.fillStyle = 'rgba(250, 250, 248, 0.88)';
            g.strokeStyle = inkSoft;
            g.lineWidth = lw * 0.45;
            for (let i = 0; i < bars; i++) {
                const by = y + (i + 0.23) * (h / bars);
                g.fillRect(x, by, w, barH);
                g.strokeRect(x, by, w, barH);
            }
            break;
        }
        case 'car':
        case 'wreck':
        case 'cart':
        case 'mine_cart': {
            if (type === 'cart' || type === 'mine_cart') {
                inkedBox(g, x + w * 0.08, y + h * 0.14, w * 0.84, h * 0.72, c * 0.05, type === 'mine_cart' ? metalBase : woodBase, woodHi, ink, lw);
                woodPlanks(g, x + w * 0.08, y + h * 0.14, w * 0.84, h * 0.72, lw, ink, true);
            } else {
                const bodyCol = type === 'wreck' ? metalDark : (pal.cars?.[0] || '#e8edf5');
                const cw = w * 0.88, ch = h * 0.76;
                const bx = cx - cw / 2, by = cy - ch / 2;
                inkedBox(g, bx, by, cw, ch, ch * 0.24, bodyCol, '#ffffff', ink, lw);
                // 前后风挡玻璃
                inkedBox(g, bx + cw * 0.2, by + ch * 0.14, cw * 0.56, ch * 0.72, ch * 0.14, pal.windowGlass, '#ffffff', ink, lw * 0.7);
                inkedBox(g, bx + cw * 0.3, by + ch * 0.18, cw * 0.34, ch * 0.64, ch * 0.08, bodyCol, null, ink, lw * 0.65);
            }
            break;
        }
        case 'tent':
        case 'market_stall':
        case 'parasol': {
            if (type === 'parasol') {
                const r = Math.min(w, h) * 0.45;
                g.beginPath(); g.arc(cx, cy, r, 0, TAU);
                g.fillStyle = fabBase; g.fill();
                g.lineWidth = lw; g.strokeStyle = ink; g.stroke();
                for (let i = 0; i < 8; i++) {
                    const a = (i / 8) * TAU;
                    drawSegment(g, cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
                }
            } else {
                inkedBox(g, x, y, w, h, c * 0.06, fabBase, fabHi, ink, lw);
                g.strokeStyle = ink; g.lineWidth = lw * 0.85;
                if (w >= h) drawSegment(g, x, cy, x + w, cy);
                else drawSegment(g, cx, y, cx, y + h);
                if (type === 'market_stall') {
                    // 条纹遮阳棚顶
                    const stripes = Math.max(4, Math.round(w / (c * 0.35)));
                    g.fillStyle = '#f7f1e3'; g.globalAlpha = 0.55;
                    for (let i = 0; i < stripes; i += 2) {
                        g.fillRect(x + (i * w) / stripes + lw, y + lw, w / stripes, h - lw * 2);
                    }
                    g.globalAlpha = 1;
                    g.strokeRect(x, y, w, h);
                }
            }
            break;
        }
        case 'console':
        case 'holo_table':
        case 'reactor': {
            if (type === 'console') {
                inkedBox(g, x, y, w, h * 0.76, c * 0.08, metalBase, metalHi, ink, lw);
                inkedBox(g, x + w * 0.1, y + h * 0.16, w * 0.8, h * 0.38, 3, pal.windowGlass, '#ffffff', ink, lw * 0.65);
            } else {
                const r = Math.min(w, h) * 0.45;
                g.beginPath(); g.arc(cx, cy, r, 0, TAU);
                g.fillStyle = metalDark; g.fill(); g.lineWidth = lw; g.strokeStyle = ink; g.stroke();
                g.beginPath(); g.arc(cx, cy, r * 0.68, 0, TAU);
                g.fillStyle = pal.windowGlass; g.fill(); g.lineWidth = lw * 0.8; g.stroke();
                g.beginPath(); g.arc(cx, cy, r * 0.34, 0, TAU);
                g.strokeStyle = '#ffffff'; g.lineWidth = lw * 0.65; g.stroke();
            }
            break;
        }
        case 'magic_circle': {
            const r = Math.min(w, h) * 0.46;
            g.strokeStyle = pal.accent;
            g.lineWidth = lw * 0.95;
            g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
            g.beginPath(); g.arc(cx, cy, r * 0.82, 0, TAU); g.stroke();
            // 六芒星几何阵纹
            for (const offset of [0, Math.PI / 3]) {
                g.beginPath();
                for (let k = 0; k < 3; k++) {
                    const a = offset + (k / 3) * TAU - Math.PI / 2;
                    const px = cx + Math.cos(a) * r * 0.8, py = cy + Math.sin(a) * r * 0.8;
                    if (k) g.lineTo(px, py); else g.moveTo(px, py);
                }
                g.closePath(); g.stroke();
            }
            break;
        }
        case 'zither_table':
        case 'alembic':
        case 'altar': {
            inkedBox(g, x, y + h * 0.1, w, h * 0.8, c * 0.06, type === 'altar' ? metalBase : woodBase, type === 'altar' ? metalHi : woodHi, ink, lw);
            if (type === 'zither_table') {
                inkedBox(g, x + w * 0.14, cy - h * 0.18, w * 0.72, h * 0.36, 3, woodDark, null, ink, lw * 0.75);
                g.strokeStyle = '#f5eedc'; g.lineWidth = lw * 0.38;
                for (let k = -1; k <= 1; k++) drawSegment(g, x + w * 0.18, cy + k * 3, x + w * 0.82, cy + k * 3);
            } else if (type === 'alembic') {
                for (const ox of [-w * 0.22, 0, w * 0.24]) {
                    g.beginPath(); g.arc(cx + ox, cy, c * 0.15, 0, TAU);
                    g.fillStyle = pal.windowGlass; g.fill(); g.lineWidth = lw * 0.65; g.strokeStyle = ink; g.stroke();
                }
            } else {
                inkedBox(g, cx - w * 0.28, cy - h * 0.22, w * 0.56, h * 0.44, 2, fabBase, fabHi, ink, lw * 0.7);
            }
            break;
        }
        case 'gramophone':
        case 'crystal':
        case 'iv_stand': {
            const r = Math.min(w, h) * 0.34;
            if (type === 'gramophone') {
                inkedBox(g, cx - r, cy - r, r * 2, r * 2, 3, woodDark, woodBase, ink, lw * 0.9);
                g.beginPath(); g.arc(cx + r * 0.2, cy - r * 0.15, r * 0.62, 0, TAU);
                g.fillStyle = '#e5be67'; g.fill(); g.lineWidth = lw * 0.75; g.strokeStyle = ink; g.stroke();
            } else if (type === 'crystal') {
                g.beginPath();
                for (let i = 0; i < 6; i++) {
                    const a = (i / 6) * TAU;
                    const px = cx + Math.cos(a) * r * (i % 2 ? 0.7 : 1.05), py = cy + Math.sin(a) * r * (i % 2 ? 0.7 : 1.05);
                    if (i) g.lineTo(px, py); else g.moveTo(px, py);
                }
                g.closePath();
                g.fillStyle = pal.windowGlass; g.fill(); g.lineWidth = lw * 0.85; g.strokeStyle = ink; g.stroke();
            } else {
                g.beginPath(); g.arc(cx, cy, r * 0.68, 0, TAU);
                g.fillStyle = metalHi; g.fill(); g.lineWidth = lw * 0.8; g.strokeStyle = ink; g.stroke();
                drawSegment(g, cx - r * 0.5, cy, cx + r * 0.5, cy);
                drawSegment(g, cx, cy - r * 0.5, cx, cy + r * 0.5);
            }
            break;
        }
        case 'screen':
        case 'curtain':
        case 'torii_gate':
        case 'fence':
        case 'barricade': {
            if (type === 'torii_gate') {
                inkedBox(g, x, cy - c * 0.14, w, c * 0.28, 3, '#b83b2e', '#dc5648', ink, lw);
                g.fillStyle = '#8c2820';
                g.fillRect(x + w * 0.18, cy - c * 0.24, c * 0.18, c * 0.48);
                g.fillRect(x + w * 0.82 - c * 0.18, cy - c * 0.24, c * 0.18, c * 0.48);
            } else if (type === 'barricade') {
                const bags = Math.max(3, Math.round(w / (c * 0.55)));
                for (let i = 0; i < bags; i++) {
                    inkedBox(g, x + (i * w) / bags + 1, cy - c * 0.22, w / bags - 2, c * 0.44, c * 0.14, '#c4ae86', '#dfd0b0', ink, lw * 0.75);
                }
            } else {
                g.strokeStyle = type === 'curtain' ? fabBase : woodDark;
                g.lineWidth = lw * 1.6;
                g.beginPath();
                const segs = Math.max(3, Math.round(w / (c * 0.6)));
                for (let i = 0; i <= segs; i++) {
                    const px = x + (i * w) / segs;
                    const py = cy + (i % 2 ? -c * 0.12 : c * 0.12);
                    if (i) g.lineTo(px, py); else g.moveTo(px, py);
                }
                g.stroke();
            }
            break;
        }
        case 'notice_board': {
            inkedBox(g, x, y, w, Math.min(h, c * 0.36), 2, woodDark, woodBase, ink, lw * 0.9);
            // 悬贴的羊皮委托纸片
            const sheets = Math.max(2, Math.round(w / (c * 0.55)));
            for (let i = 0; i < sheets; i++) {
                g.fillStyle = '#f8f2e2';
                g.fillRect(x + ((i + 0.2) * w) / sheets, y + lw, c * 0.24, c * 0.16);
            }
            break;
        }
        default: {
            inkedBox(g, x, y, w, h, c * 0.06, woodBase, woodHi, ink, lw);
            break;
        }
    }
}

function drawSegment(g, x1, y1, x2, y2) {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
}

export function getFeatureSprite(type, wCells, hCells, cellPx, pal, doc) {
    const qc = Math.max(24, Math.round(cellPx));
    const key = `${pal.id}|${type}|${wCells.toFixed(2)}x${hCells.toFixed(2)}|${qc}`;
    if (SPRITE_CACHE.has(key)) return SPRITE_CACHE.get(key);

    const W = Math.max(8, Math.round(wCells * qc));
    const H = Math.max(8, Math.round(hCells * qc));
    const artOff = makeOffscreen(W, H, doc);
    const maskOff = makeOffscreen(W, H, doc);
    if (!artOff || !maskOff) return null;

    const rng = createRandom(hashString(`${pal.id}|${type}|${wCells}|${hCells}`));
    renderFeatureArt(artOff.g, type, W, H, qc, pal, rng);

    // 生成实心剪影 mask：复制 art 并将非透明像素统一转为不透明黑，供擦除地板纹理与投射阴影使用
    maskOff.g.drawImage(artOff.c, 0, 0);
    maskOff.g.globalCompositeOperation = 'source-in';
    maskOff.g.fillStyle = '#000000';
    maskOff.g.fillRect(0, 0, W, H);
    maskOff.g.globalCompositeOperation = 'source-over';

    const entry = { art: artOff.c, mask: maskOff.c };
    if (SPRITE_CACHE.size >= SPRITE_CACHE_MAX) {
        const oldest = SPRITE_CACHE.keys().next().value;
        SPRITE_CACHE.delete(oldest);
    }
    SPRITE_CACHE.set(key, entry);
    return entry;
}

// 兼容导出（若旧测试或外部直接调用）
export function traceScenePropShadows() {}
export function drawSceneMapObjects() {}
