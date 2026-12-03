import { createRandom } from './seed-random.js';
import { dist } from './geometry.js';
import { getMapTheme } from './themes.js';
import { drawCartographicFrame, drawFinish } from './render-canvas.js';

const TAU = Math.PI * 2;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const round4 = value => Math.round(Number(value) * 10000) / 10000;

const LARGE_ROOM_RE = /大厅|客厅|礼堂|广场|走廊|中庭|宴会|主厅|食堂|餐厅|教室|图书馆|操场|天台|露台|会议/;
const SMALL_ROOM_RE = /卫生间|浴室|厕所|储藏|衣帽|玄关|楼梯|电梯|阳台|阁楼/;

function roomSize(name, rng) {
    const text = String(name || '');
    if (LARGE_ROOM_RE.test(text)) return { w: Math.round(rng.range(185, 230)), h: Math.round(rng.range(125, 160)) };
    if (SMALL_ROOM_RE.test(text)) return { w: Math.round(rng.range(108, 138)), h: Math.round(rng.range(86, 108)) };
    return { w: Math.round(rng.range(142, 182)), h: Math.round(rng.range(102, 132)) };
}

function rectsOverlap(a, b, pad = 28) {
    return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + pad && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + pad;
}

// 室内层平面蓝图生成器：为楼层、宅邸、校园建筑等内部子地点生成规整房间框、门洞与正交走廊。
function* generateInteriorSteps(input) {
    const W = input.width;
    const H = input.height;
    const rng = createRandom(input.seed).fork('interior');
    const padX = 150;
    const padY = 120;
    const rawPoints = input.points || [];
    const ordered = rawPoints.map((pt, index) => ({
        id: String(pt.id ?? index),
        name: String(pt.name ?? ''),
        origX: clamp(Number(pt.x) || 0.5, 0.08, 0.92) * W,
        origY: clamp(Number(pt.y) || 0.5, 0.1, 0.9) * H,
        auto: Boolean(pt.auto),
        manual: Boolean(pt.manual),
        category: pt.category || 'generic',
    }));

    // 自动排位点用均匀建筑网格候选位，显式/手动点尽量贴近原位并做碰撞避让。
    const cols = Math.max(2, Math.ceil(Math.sqrt(Math.max(1, ordered.length) * (W / H))));
    const rows = Math.max(1, Math.ceil(Math.max(1, ordered.length) / cols));
    const gridSlots = [];
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            gridSlots.push({
                x: padX + ((c + 0.5) / cols) * (W - padX * 2),
                y: padY + ((r + 0.5) / rows) * (H - padY * 2),
                used: false,
            });
        }
    }

    const sorted = [...ordered].sort((a, b) => (a.manual ? 0 : a.auto ? 2 : 1) - (b.manual ? 0 : b.auto ? 2 : 1));
    const rooms = [];
    for (const pt of sorted) {
        const local = rng.fork(`room:${pt.id}`);
        const size = roomSize(pt.name, local);
        let x = pt.origX;
        let y = pt.origY;
        if (pt.auto) {
            let best = null;
            for (const slot of gridSlots) {
                if (slot.used) continue;
                const d = dist(slot.x, slot.y, pt.origX, pt.origY);
                if (!best || d < best.d) best = { slot, d };
            }
            if (best) {
                best.slot.used = true;
                x = best.slot.x + local.range(-18, 18);
                y = best.slot.y + local.range(-14, 14);
            }
        }
        const candidate = { ...pt, x: clamp(x, padX, W - padX), y: clamp(y, padY, H - padY), w: size.w, h: size.h, snapped: false };
        if (rooms.some(other => rectsOverlap(candidate, other, 26))) {
            let placed = false;
            for (let radius = 32; radius <= 520 && !placed; radius += 26) {
                for (let k = 0; k < 24; k++) {
                    const ang = (k / 24) * TAU;
                    const nx = clamp(candidate.x + Math.cos(ang) * radius, padX, W - padX);
                    const ny = clamp(candidate.y + Math.sin(ang) * radius, padY, H - padY);
                    const probe = { ...candidate, x: nx, y: ny };
                    if (!rooms.some(other => rectsOverlap(probe, other, 24))) {
                        candidate.x = nx; candidate.y = ny; candidate.snapped = true; placed = true; break;
                    }
                }
            }
        }
        candidate.snapped = candidate.snapped || dist(candidate.x, candidate.y, pt.origX, pt.origY) > 2;
        rooms.push(candidate);
    }

    yield 'interior-rooms';

    // 最小生成树构造正交走廊，保证所有房间自然联通且线路利落。
    const corridors = [];
    const doors = [];
    if (rooms.length > 1) {
        const visited = new Set([0]);
        while (visited.size < rooms.length) {
            let bestEdge = null;
            for (const i of visited) {
                for (let j = 0; j < rooms.length; j++) {
                    if (visited.has(j)) continue;
                    const d = dist(rooms[i].x, rooms[i].y, rooms[j].x, rooms[j].y);
                    if (!bestEdge || d < bestEdge.d) bestEdge = { i, j, d };
                }
            }
            if (!bestEdge) break;
            visited.add(bestEdge.j);
            const a = rooms[bestEdge.i];
            const b = rooms[bestEdge.j];
            const midX = Math.round((a.x + b.x) / 2);
            const points = Math.abs(a.x - b.x) >= Math.abs(a.y - b.y)
                ? [[a.x, a.y], [midX, a.y], [midX, b.y], [b.x, b.y]]
                : [[a.x, a.y], [a.x, Math.round((a.y + b.y) / 2)], [b.x, Math.round((a.y + b.y) / 2)], [b.x, b.y]];
            corridors.push({ points });
            doors.push(doorOnWall(a, points[1][0], points[1][1]));
            doors.push(doorOnWall(b, points[2][0], points[2][1]));
        }
    }

    // 建筑总外框包围所有房间。
    let minX = W * 0.22; let maxX = W * 0.78; let minY = H * 0.2; let maxY = H * 0.8;
    if (rooms.length) {
        minX = Math.max(52, Math.min(...rooms.map(r => r.x - r.w / 2)) - 54);
        maxX = Math.min(W - 52, Math.max(...rooms.map(r => r.x + r.w / 2)) + 54);
        minY = Math.max(52, Math.min(...rooms.map(r => r.y - r.h / 2)) - 48);
        maxY = Math.min(H - 52, Math.max(...rooms.map(r => r.y + r.h / 2)) + 48);
    }

    const byId = new Map(rooms.map(r => [r.id, r]));
    const resolvedPoints = rawPoints.map((pt, index) => {
        const id = String(pt.id ?? index);
        const r = byId.get(id);
        const x = r ? r.x : clamp(Number(pt.x) || 0.5, 0.08, 0.92) * W;
        const y = r ? r.y : clamp(Number(pt.y) || 0.5, 0.1, 0.9) * H;
        return { id, x: round4(x / W), y: round4(y / H), wx: Math.round(x * 10) / 10, wy: Math.round(y * 10) / 10, snapped: Boolean(r?.snapped), category: pt.category || 'generic', role: 'interior' };
    });

    const lights = rooms.map(r => ({ x: Math.round(r.x), y: Math.round(r.y), r: 58, a: 0.62 }));
    yield 'interior-corridors';
    return {
        kind: 'interior',
        width: W, height: H,
        theme: input.theme || 'modern',
        shell: { x: minX, y: minY, w: maxX - minX, h: maxY - minY },
        rooms, corridors, doors, lights, resolvedPoints,
    };
}

function doorOnWall(room, tx, ty) {
    const dx = tx - room.x;
    const dy = ty - room.y;
    if (Math.abs(dx) / (room.w || 1) >= Math.abs(dy) / (room.h || 1)) {
        const side = dx >= 0 ? 1 : -1;
        return { x: room.x + side * (room.w / 2), y: room.y, vertical: true, side };
    }
    const side = dy >= 0 ? 1 : -1;
    return { x: room.x, y: room.y + side * (room.h / 2), vertical: false, side };
}

function* renderInteriorSteps(ctx, scene, options = {}) {
    const W = scene.width;
    const H = scene.height;
    const scale = options.scale || 1;
    const pal = getMapTheme(scene.theme, options.palette);
    const seed = options.seed || 1;
    const rng = createRandom(seed).fork('interior-render');
    const createCanvas = typeof options.createCanvas === 'function' ? options.createCanvas : null;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'square';

    // 1. 蓝图底面与建筑制图细格
    ctx.fillStyle = pal.interiorBg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = pal.interiorGrid;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let x = 24; x < W - 24; x += 28) { ctx.moveTo(x, 22); ctx.lineTo(x, H - 22); }
    for (let y = 24; y < H - 24; y += 28) { ctx.moveTo(22, y); ctx.lineTo(W - 22, y); }
    ctx.stroke();

    // 主轴辅助线
    ctx.strokeStyle = pal.crosshair;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    for (let x = 24; x < W - 24; x += 140) { ctx.moveTo(x, 22); ctx.lineTo(x, H - 22); }
    for (let y = 24; y < H - 24; y += 140) { ctx.moveTo(22, y); ctx.lineTo(W - 22, y); }
    ctx.stroke();
    yield 'interior-grid';

    // 2. 建筑外壳双墙线
    const s = scene.shell;
    ctx.fillStyle = pal.interiorShell;
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.strokeStyle = pal.interiorShellEdge;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(s.x, s.y, s.w, s.h);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(s.x - 6, s.y - 6, s.w + 12, s.h + 12);

    // 3. 正交走廊通道
    for (const cor of scene.corridors || []) {
        const pts = cor.points;
        if (pts.length < 2) continue;
        ctx.strokeStyle = pal.interiorShellEdge;
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.stroke();

        ctx.strokeStyle = pal.interiorCorridor;
        ctx.lineWidth = 22;
        ctx.stroke();

        ctx.strokeStyle = pal.interiorCorridorLine;
        ctx.lineWidth = 1.1;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    yield 'interior-corridors';

    // 4. 各个房间平面框（双线墙 + 内部细构线 + 中心节点环）
    for (const room of scene.rooms || []) {
        const rx = room.x - room.w / 2;
        const ry = room.y - room.h / 2;
        ctx.fillStyle = pal.interiorRoom;
        ctx.fillRect(rx, ry, room.w, room.h);
        ctx.strokeStyle = pal.interiorRoomEdge;
        ctx.lineWidth = 2.2;
        ctx.strokeRect(rx, ry, room.w, room.h);
        ctx.lineWidth = 0.7;
        ctx.strokeStyle = pal.interiorShellEdge;
        ctx.strokeRect(rx + 4, ry + 4, room.w - 8, room.h - 8);

        // 房间中心节点同心环
        ctx.strokeStyle = pal.landmarkRingOuter;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(room.x, room.y, 15, 0, TAU); ctx.stroke();
        ctx.strokeStyle = pal.landmarkRing;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(room.x, room.y, 10, 0, TAU); ctx.stroke();
    }

    // 5. 建筑门洞与 90° 门扇弧线
    for (const door of scene.doors || []) {
        const span = 18;
        ctx.strokeStyle = pal.interiorRoom;
        ctx.lineWidth = 4;
        ctx.beginPath();
        if (door.vertical) { ctx.moveTo(door.x, door.y - span / 2); ctx.lineTo(door.x, door.y + span / 2); }
        else { ctx.moveTo(door.x - span / 2, door.y); ctx.lineTo(door.x + span / 2, door.y); }
        ctx.stroke();

        ctx.strokeStyle = pal.interiorDoor;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        if (door.vertical) {
            const hx = door.x; const hy = door.y - span / 2;
            ctx.moveTo(hx, hy); ctx.lineTo(hx + door.side * span, hy);
            ctx.arc(hx, hy, span, door.side > 0 ? 0 : Math.PI * 0.5, door.side > 0 ? Math.PI * 0.5 : Math.PI);
        } else {
            const hx = door.x - span / 2; const hy = door.y;
            ctx.moveTo(hx, hy); ctx.lineTo(hx, hy + door.side * span);
            ctx.arc(hx, hy, span, door.side > 0 ? 0 : -Math.PI * 0.5, door.side > 0 ? Math.PI * 0.5 : 0);
        }
        ctx.stroke();
    }
    yield 'interior-rooms';

    drawCartographicFrame(ctx, W, H, pal);
    drawFinish(ctx, W, H, rng.fork('finish'), createCanvas, pal);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    yield 'finish';
}

export { generateInteriorSteps, renderInteriorSteps };
