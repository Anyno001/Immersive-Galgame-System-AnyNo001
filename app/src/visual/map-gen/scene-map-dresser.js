import { createRandom, hashString } from './seed-random.js';

// 参考四方世界 scribe/dress.ts 与 plan/draw.ts：
// 1) 在格网上记录房间归属、墙门窗边、门前净空（apron）与家具工作面（FRONTED）；
// 2) 每次摆入陈设组合后用 flood-fill 校验所有门与人物之间的通路仍然连通（intact），不通则原子回滚；
// 3) 人物站位经排斥与房间边界约束松弛（settle），避免重叠压墙；
// 4) 地名、地标与注记通过二维代价场（cost field）避让墙线、大件家具与人物头像。

const OVERLAY_TYPES = new Set(['rug', 'magic_circle', 'crosswalk', 'doormat', 'manhole']);
const WALKABLE_TYPES = new Set(['rug', 'magic_circle', 'crosswalk', 'doormat', 'manhole', 'bridge', 'stairs', 'rubble', 'cushion', 'curtain']);
const FRONTED_TYPES = new Set([
    'counter', 'shelf', 'bookshelf', 'notice_board', 'hearth', 'stove', 'altar', 'podium',
    'vending', 'locker', 'fridge', 'console', 'server_rack', 'cryo_pod', 'alembic', 'forge', 'weapon_rack', 'wardrobe', 'desk',
]);
const LIGHT_EMITTERS = Object.freeze({
    hearth: ['fire', 4.0], stove: ['fire', 3.0], campfire: ['fire', 4.6], barrel_fire: ['fire', 4.2], forge: ['fire', 3.6],
    brazier: ['fire', 3.1], candelabrum: ['warm', 3.1], lantern: ['lantern', 3.5], incense: ['warm', 2.4],
    streetlamp: ['warm', 4.2], gas_lamp: ['warm', 3.9], fridge: ['neon', 2.2], vending: ['neon', 2.0],
    console: ['neon', 2.8], holo_table: ['neon', 3.8], reactor: ['neon', 4.4], cryo_pod: ['neon', 2.4],
    magic_circle: ['arcane', 4.2], crystal: ['arcane', 3.2], alembic: ['arcane', 2.6], cauldron: ['arcane', 2.8],
});

const STEP = Object.freeze({ n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] });
const OPP = Object.freeze({ n: 's', s: 'n', e: 'w', w: 'e' });
const DIRS = ['n', 'e', 's', 'w'];

const ROLE_DENSITY = Object.freeze({
    hall: 0.22, cafe: 0.22, shop: 0.24, classroom: 0.26, bedroom: 0.20, lab: 0.20,
    temple: 0.18, ward: 0.16, bridge_deck: 0.20, storage: 0.24, corridor: 0,
    street: 0, promenade: 0, plaza: 0.06, park: 0.04, camp: 0, water: 0,
});

function inferAreaRole(area, placeName, worldview) {
    const n = `${area.name || ''} ${placeName || ''}`;
    if (area.ground === 'water' || area.ground === 'water_deep') return 'water';
    if (/走廊|长廊|过道|回廊|玄关|门厅|通道|站台|栈桥/.test(area.name || '')) return 'corridor';
    if (/仓|库|储藏|杂物|档案|后台/.test(area.name || '')) return 'storage';
    if (area.cover === 'outdoor') {
        if (/步道|河畔|岸|堤|露台|缘侧|阳台|轩廊/.test(n)) return 'promenade';
        if (/公园|花园|庭|院|林|竹|樱|温室/.test(n)) return 'park';
        if (/广场|集市|市场|钟楼|中庭/.test(n)) return 'plaza';
        if (/营|坡|野|废墟|荒/.test(n)) return 'camp';
        return 'street';
    }
    if (/舰桥|指挥|控制|核心舱/.test(n)) return 'bridge_deck';
    if (/病房|诊|医|停尸|牢/.test(n)) return 'ward';
    if (/神|寺|庙|殿|堂|祠|祭坛|教堂|星象/.test(n) && !/食堂|课堂|大堂/.test(n)) return 'temple';
    if (/教室|讲堂|学堂|书院|课/.test(n)) return 'classroom';
    if (/书店|图书|藏书|商店|便利|铺|店|药|商行/.test(n) && !/咖啡|茶|酒|客栈/.test(n)) return 'shop';
    if (/咖啡|茶|酒|客栈|吧|餐|浪漫馆|食/.test(n)) return 'cafe';
    if (/实验|炼金|工坊|铁匠|书房|书斋|办公|监控/.test(n)) return 'lab';
    if (/卧|房|宿|公寓|闺阁|和室|家|客房|安全屋/.test(n)) return 'bedroom';
    if (worldview === 'scifi') return 'bridge_deck';
    return 'hall';
}

class SceneGrid {
    constructor(layout) {
        this.W = layout.columns;
        this.H = layout.rows;
        const W = this.W, H = this.H;
        this.owner = new Int16Array(W * H).fill(-1);
        this.hWall = new Uint8Array((H + 1) * W);
        this.vWall = new Uint8Array(H * (W + 1));
        this.occ = new Uint8Array(W * H); // 0 free, 1 blocked, 2 overlay/rug
        this.reserved = new Uint8Array(W * H); // 1 door/apron, 2 working front, 3 actor/note
        this.deep = new Uint8Array(W * H);
        this.targets = [];
        this.groups = [];

        if (layout.ground === 'water' || layout.ground === 'water_deep') this.deep.fill(1);
        layout.areas.forEach((area, idx) => {
            const x0 = Math.max(0, Math.ceil(area.x - 1e-4)), y0 = Math.max(0, Math.ceil(area.y - 1e-4));
            const x1 = Math.min(W, Math.floor(area.x + area.w + 1e-4)), y1 = Math.min(H, Math.floor(area.y + area.h + 1e-4));
            const isWater = area.ground === 'water' || area.ground === 'water_deep';
            for (let y = y0; y < y1; y++) {
                for (let x = x0; x < x1; x++) {
                    const c = y * W + x;
                    this.owner[c] = idx;
                    this.deep[c] = isWater ? 1 : 0;
                }
            }
        });

        for (const [x1, y1, x2, y2] of layout.walls) {
            if (Math.abs(y1 - y2) < 1e-4) {
                const ry = Math.round(y1);
                if (ry < 0 || ry > H) continue;
                for (let x = Math.max(0, Math.floor(x1)); x < Math.min(W, Math.ceil(x2)); x++) this.hWall[ry * W + x] = 1;
            } else if (Math.abs(x1 - x2) < 1e-4) {
                const rx = Math.round(x1);
                if (rx < 0 || rx > W) continue;
                for (let y = Math.max(0, Math.floor(y1)); y < Math.min(H, Math.ceil(y2)); y++) this.vWall[y * (W + 1) + rx] = 1;
            }
        }

        for (const win of layout.windows) {
            if (win.axis === 'h') {
                const ry = Math.round(win.y);
                for (let x = Math.max(0, Math.floor(win.x)); x < Math.min(W, Math.ceil(win.x + win.length)); x++) {
                    if (ry >= 0 && ry <= H) this.hWall[ry * W + x] = 2;
                }
            } else {
                const rx = Math.round(win.x);
                for (let y = Math.max(0, Math.floor(win.y)); y < Math.min(H, Math.ceil(win.y + win.length)); y++) {
                    if (rx >= 0 && rx <= W) this.vWall[y * (W + 1) + rx] = 2;
                }
            }
        }

        for (const door of layout.doors) {
            if (door.axis === 'h') {
                const ry = Math.round(door.y);
                for (let x = Math.max(0, Math.floor(door.x)); x < Math.min(W, Math.ceil(door.x + door.length)); x++) {
                    if (ry >= 0 && ry <= H) this.hWall[ry * W + x] = 0;
                    for (const dy of [-2, -1, 0, 1]) {
                        if (this.inGrid(x, ry + dy)) {
                            const c = (ry + dy) * W + x;
                            this.reserved[c] = Math.max(this.reserved[c], 1);
                            if (dy === -1 || dy === 0) this.targets.push(c);
                        }
                    }
                }
            } else {
                const rx = Math.round(door.x);
                for (let y = Math.max(0, Math.floor(door.y)); y < Math.min(H, Math.ceil(door.y + door.length)); y++) {
                    if (rx >= 0 && rx <= W) this.vWall[y * (W + 1) + rx] = 0;
                    for (const dx of [-2, -1, 0, 1]) {
                        if (this.inGrid(rx + dx, y)) {
                            const c = y * W + (rx + dx);
                            this.reserved[c] = Math.max(this.reserved[c], 1);
                            if (dx === -1 || dx === 0) this.targets.push(c);
                        }
                    }
                }
            }
        }

        for (const prop of layout.props) this.markProp(prop);
        for (const actor of layout.actors) {
            const ax = Math.floor(actor.x), ay = Math.floor(actor.y);
            if (this.inGrid(ax, ay)) {
                const c = ay * W + ax;
                this.reserved[c] = 3;
                this.targets.push(c);
            }
        }
        for (const note of layout.notes) {
            const nx = Math.floor(note.x), ny = Math.floor(note.y);
            if (this.inGrid(nx, ny)) this.reserved[ny * W + nx] = Math.max(this.reserved[ny * W + nx], 2);
        }
        this.captureConnectivity();
    }

    inGrid(x, y) {
        return x >= 0 && y >= 0 && x < this.W && y < this.H;
    }

    edge(x, y, d) {
        if (d === 'n') return this.hWall[y * this.W + x];
        if (d === 's') return this.hWall[(y + 1) * this.W + x];
        if (d === 'w') return this.vWall[y * (this.W + 1) + x];
        return this.vWall[y * (this.W + 1) + x + 1];
    }

    passable(c) {
        return !this.deep[c] && this.occ[c] !== 1;
    }

    markProp(prop) {
        const W = this.W;
        const x0 = Math.max(0, Math.floor(prop.x)), y0 = Math.max(0, Math.floor(prop.y));
        const x1 = Math.min(W, Math.ceil(prop.x + prop.w)), y1 = Math.min(this.H, Math.ceil(prop.y + prop.h));
        const walkable = WALKABLE_TYPES.has(prop.type);
        const overlay = OVERLAY_TYPES.has(prop.type);
        for (let y = y0; y < y1; y++) {
            for (let x = x0; x < x1; x++) {
                const c = y * W + x;
                if (prop.type === 'bridge') this.deep[c] = 0;
                if (!walkable && !overlay) this.occ[c] = 1;
                else if (overlay && this.occ[c] === 0) this.occ[c] = 2;
            }
        }
        if (FRONTED_TYPES.has(prop.type)) {
            const [dx, dy] = STEP[prop.facing || 's'] || [0, 1];
            for (let y = y0; y < y1; y++) {
                for (let x = x0; x < x1; x++) {
                    const fx = x + dx, fy = y + dy;
                    if (this.inGrid(fx, fy) && !this.reserved[fy * W + fx]) this.reserved[fy * W + fx] = 2;
                }
            }
        }
    }

    flood(start, seen) {
        const W = this.W;
        const stack = [start];
        seen[start] = 1;
        while (stack.length) {
            const c = stack.pop();
            const x = c % W, y = (c - x) / W;
            for (const d of DIRS) {
                if (this.edge(x, y, d)) continue;
                const nx = x + STEP[d][0], ny = y + STEP[d][1];
                if (!this.inGrid(nx, ny)) continue;
                const next = ny * W + nx;
                if (seen[next] || !this.passable(next)) continue;
                seen[next] = 1;
                stack.push(next);
            }
        }
    }

    captureConnectivity() {
        const valid = [...new Set(this.targets)].filter(c => this.passable(c));
        const done = new Set();
        this.groups = [];
        for (const t of valid) {
            if (done.has(t)) continue;
            const seen = new Uint8Array(this.W * this.H);
            this.flood(t, seen);
            const group = valid.filter(u => seen[u]);
            group.forEach(u => done.add(u));
            if (group.length >= 2) this.groups.push(group);
        }
    }

    intact() {
        for (const group of this.groups) {
            const seen = new Uint8Array(this.W * this.H);
            this.flood(group[0], seen);
            for (const t of group) if (!seen[t]) return false;
        }
        return true;
    }

    fits(areaIdx, item, { ring = false } = {}) {
        const W = this.W;
        const x0 = Math.floor(item.x), y0 = Math.floor(item.y);
        const x1 = Math.ceil(item.x + item.w), y1 = Math.ceil(item.y + item.h);
        if (x0 < 0 || y0 < 0 || x1 > W || y1 > this.H) return false;
        const overlay = OVERLAY_TYPES.has(item.type);
        for (let y = y0; y < y1; y++) {
            for (let x = x0; x < x1; x++) {
                const c = y * W + x;
                if (this.owner[c] !== areaIdx || this.deep[c] || this.reserved[c]) return false;
                if (this.occ[c] === 1 || (overlay && this.occ[c] !== 0)) return false;
                if (x > x0 && this.edge(x, y, 'w')) return false;
                if (y > y0 && this.edge(x, y, 'n')) return false;
            }
        }
        if (item.against && item.against !== 'none') {
            const d = item.against;
            const cells = d === 'n' ? Array.from({ length: x1 - x0 }, (_, i) => [x0 + i, y0])
                : d === 's' ? Array.from({ length: x1 - x0 }, (_, i) => [x0 + i, y1 - 1])
                : d === 'w' ? Array.from({ length: y1 - y0 }, (_, i) => [x0, y0 + i])
                : Array.from({ length: y1 - y0 }, (_, i) => [x1 - 1, y0 + i]);
            for (const [cx, cy] of cells) if (this.edge(cx, cy, d) !== 1) return false;
        }
        if (ring && !overlay) {
            for (let y = y0 - 1; y <= y1; y++) {
                for (let x = x0 - 1; x <= x1; x++) {
                    if (x >= x0 && x < x1 && y >= y0 && y < y1) continue;
                    if (this.inGrid(x, y) && this.occ[y * W + x] === 1) return false;
                }
            }
        }
        return true;
    }

    tryPlaceSet(areaIdx, items, options = {}) {
        const W = this.W;
        const snapshots = [];
        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            if (!this.fits(areaIdx, it, { ring: options.ring && i === 0 })) {
                for (const snap of snapshots.reverse()) this.occ[snap.c] = snap.v;
                return false;
            }
            const x0 = Math.floor(it.x), y0 = Math.floor(it.y);
            const x1 = Math.ceil(it.x + it.w), y1 = Math.ceil(it.y + it.h);
            const mark = OVERLAY_TYPES.has(it.type) ? 2 : WALKABLE_TYPES.has(it.type) ? 0 : 1;
            for (let y = y0; y < y1; y++) {
                for (let x = x0; x < x1; x++) {
                    const c = y * W + x;
                    snapshots.push({ c, v: this.occ[c] });
                    if (mark) this.occ[c] = mark;
                }
            }
        }
        if (!this.intact()) {
            for (const snap of snapshots.reverse()) this.occ[snap.c] = snap.v;
            return false;
        }
        for (const it of items) {
            if (FRONTED_TYPES.has(it.type)) {
                const [dx, dy] = STEP[it.facing || 's'] || [0, 1];
                const fx = Math.floor(it.x) + dx, fy = Math.floor(it.y) + dy;
                if (this.inGrid(fx, fy) && !this.reserved[fy * W + fx]) this.reserved[fy * W + fx] = 2;
            }
        }
        return true;
    }
}

function worldviewWallFixture(worldview, role) {
    if (worldview === 'scifi') return role === 'storage' ? 'server_rack' : 'console';
    if (worldview === 'ancient') return role === 'temple' ? 'incense' : 'bookshelf';
    if (worldview === 'taisho') return role === 'bedroom' ? 'wardrobe' : 'bookshelf';
    if (worldview === 'magic') return role === 'lab' ? 'alembic' : 'bookshelf';
    if (worldview === 'apocalypse') return role === 'lab' ? 'generator' : 'shelf';
    if (worldview === 'horror') return role === 'ward' ? 'locker' : 'wardrobe';
    if (worldview === 'modern') return role === 'classroom' ? 'locker' : role === 'shop' ? 'bookshelf' : 'shelf';
    return role === 'lab' ? 'weapon_rack' : 'bookshelf';
}

function worldviewClusterTypes(worldview, outdoor) {
    if (worldview === 'scifi') return outdoor ? ['crate', 'server_rack'] : ['crate', 'cryo_pod'];
    if (worldview === 'ancient') return outdoor ? ['rockery', 'bamboo'] : ['lantern', 'water_vat'];
    if (worldview === 'taisho') return outdoor ? ['sakura', 'gas_lamp'] : ['gramophone', 'planter'];
    if (worldview === 'magic') return outdoor ? ['crystal', 'shrub'] : ['crystal', 'cauldron'];
    if (worldview === 'apocalypse') return outdoor ? ['barricade', 'rubble'] : ['crate', 'barrel'];
    if (worldview === 'horror') return outdoor ? ['dead_tree', 'gravestone'] : ['iv_stand', 'wheelchair'];
    if (worldview === 'modern') return outdoor ? ['planter', 'shrub'] : ['planter', 'stool'];
    return outdoor ? ['barrel', 'crate'] : ['barrel', 'crate', 'chest'];
}

function worldviewTableType(worldview, role) {
    if (worldview === 'scifi') return role === 'bridge_deck' ? 'holo_table' : 'console';
    if (worldview === 'taisho' && role === 'bedroom') return 'low_table';
    if (worldview === 'ancient') return 'table';
    if (worldview === 'modern') return role === 'cafe' ? 'table_round' : 'table';
    return role === 'cafe' || role === 'hall' ? 'table_round' : 'table';
}

// 为稀疏区域补充符合世界观的细部陈设，保留全部门道与既有故事物件。
export function dressSceneLayout(layout, { worldview = 'modern', placeName = '', seed = 'scene', enableDressing = true } = {}) {
    const cloned = structuredClone(layout);
    const grid = new SceneGrid(cloned);
    const rng = createRandom(hashString(`${seed}|${worldview}|dress`));

    if (enableDressing) {
        cloned.areas.forEach((area, areaIdx) => {
            const role = inferAreaRole(area, placeName, worldview);
            const target = ROLE_DENSITY[role] || 0;
            if (target <= 0) return;
            const cells = [];
            for (let c = 0; c < grid.W * grid.H; c++) if (grid.owner[c] === areaIdx) cells.push(c);
            if (cells.length < 12) return;

            const currentFill = () => cells.filter(c => grid.occ[c] === 1).length / cells.length;
            if (currentFill() >= 0.095) return;

            const wallSlots = [];
            for (const c of cells) {
                const x = c % grid.W, y = (c - x) / grid.W;
                for (const d of DIRS) if (grid.edge(x, y, d) === 1) wallSlots.push([x, y, d]);
            }
            rng.shuffle(wallSlots);
            const shuffledCells = rng.shuffle([...cells]);
            const outdoor = area.cover === 'outdoor';
            const clusterPool = worldviewClusterTypes(worldview, outdoor);
            const wallType = worldviewWallFixture(worldview, role);
            const tableType = worldviewTableType(worldview, role);

            if (!outdoor && cells.length >= 28 && ['hall', 'bedroom', 'temple', 'bridge_deck'].includes(role)) {
                const hasOverlay = cloned.props.some(p => OVERLAY_TYPES.has(p.type) && p.x >= area.x && p.x < area.x + area.w && p.y >= area.y && p.y < area.y + area.h);
                if (!hasOverlay && worldview !== 'apocalypse') {
                    const overType = worldview === 'magic' ? 'magic_circle' : 'rug';
                    const rw = overType === 'magic_circle' ? 3 : Math.min(4, Math.max(2, Math.floor(area.w * 0.36)));
                    const rh = overType === 'magic_circle' ? 3 : Math.min(3, Math.max(2, Math.floor(area.h * 0.36)));
                    const rx = Math.round(area.x + (area.w - rw) / 2), ry = Math.round(area.y + (area.h - rh) / 2);
                    const item = { type: overType, x: rx, y: ry, w: rw, h: rh, facing: 's', against: 'none', label: '', dressed: true };
                    if (grid.tryPlaceSet(areaIdx, [item])) cloned.props.unshift(item);
                }
            }

            let added = 0;
            for (let step = 0; step < 18 && currentFill() < target && added < 7; step++) {
                if (!outdoor && step % 3 === 0 && wallSlots.length) {
                    const [wx, wy, d] = wallSlots[step % wallSlots.length];
                    const horiz = d === 'n' || d === 's';
                    const w = horiz ? 2 : 1, h = horiz ? 1 : 2;
                    const item = { type: wallType, x: wx, y: wy, w, h, facing: OPP[d], against: d, label: '', dressed: true };
                    if (grid.tryPlaceSet(areaIdx, [item])) { cloned.props.push(item); added++; continue; }
                }
                if (!outdoor && ['hall', 'cafe', 'bedroom', 'lab'].includes(role) && step % 3 === 1) {
                    const c = shuffledCells[step % shuffledCells.length];
                    const tx = c % grid.W, ty = (c - tx) / grid.W;
                    const tw = tableType === 'table_round' || tableType === 'holo_table' ? 1.6 : 1.4;
                    const item = { type: tableType, x: tx, y: ty, w: tw, h: tw, facing: 's', against: 'none', label: '', dressed: true };
                    if (grid.tryPlaceSet(areaIdx, [item], { ring: true })) { cloned.props.push(item); added++; continue; }
                }
                const c = shuffledCells[(step * 5) % shuffledCells.length];
                const cx = c % grid.W, cy = (c - cx) / grid.W;
                const pick = clusterPool[step % clusterPool.length];
                const size = ['tree', 'sakura', 'bamboo', 'dead_tree', 'rockery'].includes(pick) ? 1.8 : 0.9;
                const item = { type: pick, x: cx + 0.05, y: cy + 0.05, w: size, h: size, facing: 's', against: 'none', label: '', dressed: true };
                if (grid.tryPlaceSet(areaIdx, [item], { ring: outdoor })) { cloned.props.push(item); added++; }
            }
        });
    }

    // 自动提取窗户天光与发光陈设光源
    const lights = [...(cloned.lights || [])];
    for (const win of cloned.windows) {
        const mx = win.axis === 'h' ? win.x + win.length / 2 : win.x;
        const my = win.axis === 'v' ? win.y + win.length / 2 : win.y;
        const into = win.axis === 'h'
            ? (my <= 1.5 ? [0, 1.3] : my >= cloned.rows - 1.5 ? [0, -1.3] : [0, 1.1])
            : (mx <= 1.5 ? [1.3, 0] : mx >= cloned.columns - 1.5 ? [-1.3, 0] : [-1.1, 0]);
        lights.push({ x: Math.max(0.2, Math.min(cloned.columns - 0.2, mx + into[0])), y: Math.max(0.2, Math.min(cloned.rows - 0.2, my + into[1])), kind: 'window', r: 3.1, axis: win.axis, length: win.length, wx: mx, wy: my, dx: Math.sign(into[0]), dy: Math.sign(into[1]) });
    }
    for (const prop of cloned.props) {
        const emit = LIGHT_EMITTERS[prop.type];
        if (!emit) continue;
        lights.push({ x: prop.x + prop.w / 2, y: prop.y + prop.h / 2, kind: emit[0], r: emit[1] });
    }
    cloned.lights = lights;
    return { layout: cloned, grid };
}

// 补齐在场角色并执行四方世界式防重叠松弛（settle）：人物不落水、不穿墙、不互压。
export function populateAndSettleActors(layout, grid, { characters = [], foes = new Set(), includeHero = true, heroLabel = '主角', seed = 'actors' } = {}) {
    const rng = createRandom(hashString(`${seed}|actors`));
    const W = layout.columns, H = layout.rows;
    const foeSet = foes instanceof Set ? foes : new Set(Array.isArray(foes) ? foes : []);
    const actors = layout.actors.map(a => ({ ...a, foe: Boolean(a.foe || foeSet.has(a.name)) }));
    const existingNames = new Set(actors.map(a => a.name));

    const walkableCells = [];
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const c = y * W + x;
            if (grid.owner[c] >= 0 && grid.passable(c)) walkableCells.push([x + 0.5, y + 0.5, grid.owner[c]]);
        }
    }
    if (!walkableCells.length) {
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (grid.passable(y * W + x)) walkableCells.push([x + 0.5, y + 0.5, -1]);
    }

    const anchorSpots = [];
    for (const prop of layout.props) {
        if (['counter', 'table', 'table_round', 'table_long', 'desk', 'low_table', 'zither_table', 'holo_table', 'console', 'bench', 'campfire', 'barrel_fire', 'altar', 'bookshelf', 'alembic'].includes(prop.type)) {
            const [dx, dy] = STEP[prop.facing || 's'] || [0, 1];
            const sx = prop.x + prop.w / 2 + dx * (prop.w / 2 + 0.68);
            const sy = prop.y + prop.h / 2 + dy * (prop.h / 2 + 0.68);
            const ix = Math.floor(sx), iy = Math.floor(sy);
            if (grid.inGrid(ix, iy) && grid.passable(iy * W + ix)) anchorSpots.push([ix + 0.5, iy + 0.5, grid.owner[iy * W + ix]]);
        }
    }
    rng.shuffle(anchorSpots);

    const pickFreeSpot = (preferred) => {
        for (const [px, py] of preferred) {
            if (actors.every(a => Math.hypot(a.x - px, a.y - py) >= 1.42)) return [px, py];
        }
        const fallback = rng.shuffle([...walkableCells]);
        for (const [px, py] of fallback) {
            if (actors.every(a => Math.hypot(a.x - px, a.y - py) >= 1.18)) return [px, py];
        }
        return walkableCells[0] ? [walkableCells[0][0], walkableCells[0][1]] : [W / 2, H / 2];
    };

    if (!actors.some(a => a.hero) && includeHero && walkableCells.length) {
        const cx = W / 2, cy = H * 0.62;
        const heroCandidates = [...walkableCells].sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy));
        const [hx, hy] = pickFreeSpot(heroCandidates);
        actors.push({ name: heroLabel, x: hx, y: hy, hero: true, foe: false });
        existingNames.add(heroLabel);
    }

    for (const rawName of characters) {
        const name = String(rawName || '').trim();
        if (!name || existingNames.has(name)) continue;
        const [ax, ay] = pickFreeSpot([...anchorSpots, ...walkableCells]);
        actors.push({ name, x: ax, y: ay, hero: false, foe: foeSet.has(name) });
        existingNames.add(name);
    }

    const home = actors.map(a => [a.x, a.y, grid.inGrid(Math.floor(a.x), Math.floor(a.y)) ? grid.owner[Math.floor(a.y) * W + Math.floor(a.x)] : -1]);
    const minGap = 1.38;
    const clampToRoom = (x, y, room) => {
        const margin = 0.65;
        let bestX = Math.max(0.88, Math.min(W - 0.88, x));
        let bestY = Math.max(0.88, Math.min(H - 0.88, y));
        let bestD = Infinity;
        for (let cy = 0; cy < H; cy++) {
            for (let cx = 0; cx < W; cx++) {
                const idx = cy * W + cx;
                if (!grid.passable(idx) || (room >= 0 && grid.owner[idx] !== room)) continue;
                const x0 = cx + (grid.edge(cx, cy, 'w') ? margin : 0.14);
                const x1 = cx + 1 - (grid.edge(cx, cy, 'e') ? margin : 0.14);
                const y0 = cy + (grid.edge(cx, cy, 'n') ? margin : 0.14);
                const y1 = cy + 1 - (grid.edge(cx, cy, 's') ? margin : 0.14);
                if (x0 > x1 || y0 > y1) continue;
                const qx = Math.max(x0, Math.min(x1, x));
                const qy = Math.max(y0, Math.min(y1, y));
                const d = Math.hypot(qx - x, qy - y);
                if (d < bestD) { bestD = d; bestX = qx; bestY = qy; }
            }
        }
        return [bestX, bestY];
    };

    const pushOffWalls = (ax, ay) => {
        const wallGap = 0.86;
        for (const [x1, y1, x2, y2] of layout.walls) {
            const qx = Math.max(x1, Math.min(x2, ax));
            const qy = Math.max(y1, Math.min(y2, ay));
            let dx = ax - qx, dy = ay - qy;
            const d = Math.hypot(dx, dy);
            if (d < wallGap) {
                if (d < 1e-4) {
                    dx = Math.abs(x1 - x2) < 1e-3 ? (ax >= x1 ? 1 : -1) : 0;
                    dy = Math.abs(y1 - y2) < 1e-3 ? (ay >= y1 ? 1 : -1) : 0;
                } else {
                    dx /= d; dy /= d;
                }
                ax = qx + dx * wallGap;
                ay = qy + dy * wallGap;
            }
        }
        return [Math.max(0.88, Math.min(W - 0.88, ax)), Math.max(0.88, Math.min(H - 0.88, ay))];
    };

    for (let iter = 0; iter < 44; iter++) {
        let moved = false;
        for (let i = 0; i < actors.length; i++) {
            for (let j = i + 1; j < actors.length; j++) {
                let dx = actors[j].x - actors[i].x, dy = actors[j].y - actors[i].y;
                let d = Math.hypot(dx, dy);
                if (d >= minGap) continue;
                if (d < 1e-4) { dx = 1; dy = 0.35; d = Math.hypot(dx, dy); }
                const push = (minGap - d) * 0.5;
                const wi = actors[i].hero ? 0.2 : 0.5, wj = 1 - wi;
                actors[i].x -= (dx / d) * push * wi * 2;
                actors[i].y -= (dy / d) * push * wi * 2;
                actors[j].x += (dx / d) * push * wj * 2;
                actors[j].y += (dy / d) * push * wj * 2;
                moved = true;
            }
        }
        for (let i = 0; i < actors.length; i++) {
            actors[i].x += (home[i][0] - actors[i].x) * 0.04;
            actors[i].y += (home[i][1] - actors[i].y) * 0.04;
            const [cx, cy] = clampToRoom(actors[i].x, actors[i].y, home[i][2]);
            const [px, py] = pushOffWalls(cx, cy);
            actors[i].x = px;
            actors[i].y = py;
        }
        if (!moved && iter > 5) break;
    }
    return actors;
}

// 二维代价场标签避让（参考四方世界 plan/draw.ts Places）：避免地名、地标、注记压在墙线、大件家具或人物头像上。
export function solveSceneLabels(layout, grid, actors) {
    const W = layout.columns, H = layout.rows;
    const S = 2;
    const gw = W * S, gh = H * S;
    const cost = new Float32Array(gw * gh);
    const addRect = (x0, y0, x1, y1, val) => {
        const ix0 = Math.max(0, Math.floor(x0 * S)), iy0 = Math.max(0, Math.floor(y0 * S));
        const ix1 = Math.min(gw, Math.ceil(x1 * S)), iy1 = Math.min(gh, Math.ceil(y1 * S));
        for (let y = iy0; y < iy1; y++) for (let x = ix0; x < ix1; x++) cost[y * gw + x] += val;
    };

    for (const [x1, y1, x2, y2] of layout.walls) addRect(x1 - 0.42, y1 - 0.42, x2 + 0.42, y2 + 0.42, 220);
    for (const prop of layout.props) {
        if (OVERLAY_TYPES.has(prop.type)) continue;
        addRect(prop.x - 0.1, prop.y - 0.1, prop.x + prop.w + 0.1, prop.y + prop.h + 0.1, prop.w * prop.h >= 2 ? 48 : 22);
    }
    for (const actor of actors) addRect(actor.x - 1.0, actor.y - 1.2, actor.x + 1.0, actor.y + 0.85, 280);

    const placeTag = (tx, ty, label, radius = 2.4, bounds = null) => {
        const spanW = Math.min(5.2, Math.max(1.6, Array.from(label).length * 0.56));
        const spanH = 0.85;
        let best = [tx, ty], bestScore = Infinity;
        for (let dy = -radius; dy <= radius + 1e-4; dy += 0.5) {
            for (let dx = -radius; dx <= radius + 1e-4; dx += 0.5) {
                const cx = tx + dx, cy = ty + dy;
                if (cx - spanW / 2 < 0.35 || cx + spanW / 2 > W - 0.35 || cy - spanH / 2 < 0.4 || cy + spanH / 2 > H - 0.4) continue;
                if (bounds && (cx < bounds[0] + 0.4 || cx > bounds[2] - 0.4 || cy < bounds[1] + 0.4 || cy > bounds[3] - 0.4)) continue;
                const ix0 = Math.max(0, Math.floor((cx - spanW / 2) * S)), iy0 = Math.max(0, Math.floor((cy - spanH / 2) * S));
                const ix1 = Math.min(gw, Math.ceil((cx + spanW / 2) * S)), iy1 = Math.min(gh, Math.ceil((cy + spanH / 2) * S));
                let sum = 0;
                for (let y = iy0; y < iy1; y++) for (let x = ix0; x < ix1; x++) sum += cost[y * gw + x];
                const score = sum + Math.hypot(dx, dy) * 16;
                if (score < bestScore) { bestScore = score; best = [cx, cy]; }
            }
        }
        addRect(best[0] - spanW / 2 - 0.3, best[1] - spanH / 2 - 0.22, best[0] + spanW / 2 + 0.3, best[1] + spanH / 2 + 0.22, 230);
        return { x: best[0], y: best[1], anchorX: tx, anchorY: ty, led: Math.hypot(best[0] - tx, best[1] - ty) > 1.45 };
    };

    const placedLandmarks = [];
    const seenNames = new Set();
    const skipStripLabel = name => /^(?:店前街路|门前街巷|沿河主路|主街车行道|街南步道|门前石街|北支巷)$/.test(name);
    for (const area of layout.areas) {
        if (!area.name || seenNames.has(area.name) || skipStripLabel(area.name)) continue;
        seenNames.add(area.name);
        const bounds = [area.x, area.y, area.x + area.w, area.y + area.h];
        const pos = placeTag(area.x + area.w / 2, area.y + area.h / 2, area.name, Math.min(2.4, Math.max(area.w, area.h) * 0.34), bounds);
        placedLandmarks.push({ name: area.name, ...pos, led: false, areaLabel: true });
    }
    for (const lm of layout.landmarks) {
        if (!lm.name || seenNames.has(lm.name) || lm.name === '正门') continue;
        seenNames.add(lm.name);
        const pos = placeTag(lm.x, lm.y, lm.name, 1.8);
        placedLandmarks.push({ name: lm.name, ...pos, led: Math.hypot(pos.x - lm.x, pos.y - lm.y) > 1.8, areaLabel: false });
    }
    let propLabelsKept = 0;
    for (const prop of layout.props) {
        if (!prop.label || seenNames.has(prop.label) || propLabelsKept >= 3) continue;
        seenNames.add(prop.label);
        propLabelsKept++;
        const ax = prop.x + prop.w / 2, ay = prop.y + prop.h / 2;
        const pos = placeTag(ax, prop.y + prop.h + 0.48, prop.label, 1.8);
        placedLandmarks.push({ name: prop.label, ...pos, anchorX: ax, anchorY: ay, led: Math.hypot(pos.x - ax, pos.y - ay) > 2.0, areaLabel: false });
    }
    const placedNotes = layout.notes.slice(0, 2).map(note => {
        const pos = placeTag(note.x, note.y, note.text, 2.4);
        return { text: note.text, ...pos, led: Math.hypot(pos.x - note.x, pos.y - note.y) > 2.1 };
    });

    return { landmarks: placedLandmarks, notes: placedNotes };
}

// ── 多边形 SceneMap 自动陈设补景（对齐四方世界 scribe/dress.ts） ──
// 副模型只写出剧情点名的关键器物；对于面积较大但留白过空的厅堂、客房、商铺或庭院，
// 按世界观与房间职能补入少量不带标签的陪衬陈设（id: dr_<area>_<n>, dressing: true），
// 严格避开门前净空、家具工作面、窗前视线与人物周身，并用 flood-fill 保证全图动线连通；
// 增量回合（delta）复用上一轮有效陪衬件，绝不重新洗牌房间陈设。

const POLY_ROLE_TARGET = Object.freeze({
    hall: 0.19, cafe: 0.20, shop: 0.21, classroom: 0.22, bedroom: 0.17, lab: 0.18,
    temple: 0.15, ward: 0.15, bridge_deck: 0.18, storage: 0.22,
    plaza: 0.06, park: 0.06, promenade: 0.05, camp: 0.07,
    corridor: 0, street: 0.03, water: 0,
});

// [type, w(朝南), h(朝南), wallBacked, tallBlocksWindow]
function worldviewDressPool(role, worldview) {
    const wv = worldview || 'modern';
    if (role === 'park' || role === 'plaza' || role === 'promenade' || role === 'street') {
        if (wv === 'ancient') return [['bamboo', 1, 1, false, false], ['rockery', 2, 1, false, false], ['lantern', 1, 1, false, false], ['bench', 2, 1, false, false]];
        if (wv === 'taisho') return [['sakura', 2, 2, false, false], ['gas_lamp', 1, 1, false, false], ['bench', 2, 1, false, false], ['planter', 1, 1, false, false]];
        if (wv === 'fantasy') return [['barrel', 1, 1, false, false], ['crate', 1, 1, false, false], ['bench', 2, 1, false, false], ['bush', 1, 1, false, false]];
        if (wv === 'apocalypse') return [['barrel', 1, 1, false, false], ['rubble', 1, 1, false, false], ['crate', 1, 1, false, false]];
        if (wv === 'horror') return [['dead_tree', 2, 2, false, false], ['rubble', 1, 1, false, false], ['bench', 2, 1, false, false]];
        if (wv === 'scifi') return [['console', 2, 1, true, false], ['crate', 1, 1, false, false]];
        return [['planter', 1, 1, false, false], ['bench', 2, 1, false, false], ['streetlamp', 1, 1, false, false], ['bike_rack', 2, 1, false, false]];
    }
    if (role === 'camp') {
        if (wv === 'apocalypse') return [['crate', 1, 1, false, false], ['barrel', 1, 1, false, false], ['sacks', 1, 1, false, false], ['rubble', 1, 1, false, false]];
        return [['crate', 1, 1, false, false], ['barrel', 1, 1, false, false], ['sacks', 1, 1, false, false], ['bush', 1, 1, false, false]];
    }
    if (role === 'storage') {
        if (wv === 'modern' || wv === 'scifi') return [['shelf', 2, 1, true, true], ['locker', 2, 1, true, true], ['crate', 1, 1, false, false]];
        return [['shelf', 2, 1, true, true], ['barrel', 1, 1, false, false], ['crate', 1, 1, false, false], ['sacks', 1, 1, false, false]];
    }
    if (role === 'bedroom') {
        if (wv === 'ancient' || wv === 'taisho') return [['screen', 2, 1, false, false], ['wardrobe', 2, 1, true, true], ['low_table', 2, 1, false, false], ['cushion', 1, 1, false, false]];
        return [['wardrobe', 2, 1, true, true], ['desk', 2, 1, true, false], ['bookshelf', 2, 1, true, true], ['rug', 2, 2, false, false], ['chair', 1, 1, false, false]];
    }
    if (role === 'ward') {
        return [['locker', 2, 1, true, true], ['curtain', 2, 1, false, false], ['iv_stand', 1, 1, false, false], ['chair', 1, 1, false, false]];
    }
    if (role === 'bridge_deck' || wv === 'scifi') {
        return [['console', 2, 1, true, false], ['server_rack', 2, 1, true, true], ['locker', 2, 1, true, true], ['chair', 1, 1, false, false]];
    }
    if (role === 'lab' || wv === 'magic') {
        if (wv === 'magic') return [['bookshelf', 2, 1, true, true], ['alembic', 2, 1, true, false], ['candelabrum', 1, 1, false, false], ['crystal', 1, 1, false, false]];
        return [['bookshelf', 2, 1, true, true], ['workbench', 2, 1, true, false], ['shelf', 2, 1, true, true], ['stool', 1, 1, false, false]];
    }
    if (role === 'shop') {
        if (wv === 'modern') return [['bookshelf', 2, 1, true, true], ['fridge', 2, 1, true, true], ['vending', 1, 1, true, true], ['planter', 1, 1, false, false]];
        return [['shelf', 2, 1, true, true], ['barrel', 1, 1, false, false], ['crate', 1, 1, false, false], ['chest', 1, 1, false, false]];
    }
    if (role === 'cafe') {
        if (wv === 'ancient') return [['table_square', 1, 1, false, false], ['stool', 1, 1, false, false], ['screen', 2, 1, false, false], ['water_vat', 1, 1, false, false]];
        if (wv === 'taisho') return [['table_round', 2, 2, false, false], ['chair', 1, 1, false, false], ['bookshelf', 2, 1, true, true], ['planter', 1, 1, false, false]];
        if (wv === 'modern') return [['sofa', 2, 1, true, false], ['bookshelf', 2, 1, true, true], ['planter', 1, 1, false, false], ['chair', 1, 1, false, false]];
        return [['barrel', 1, 1, false, false], ['keg_rack', 2, 1, true, true], ['bench', 2, 1, false, false], ['stool', 1, 1, false, false]];
    }
    if (role === 'temple') {
        if (wv === 'ancient' || wv === 'taisho') return [['incense', 1, 1, false, false], ['pillar', 1, 1, false, false], ['cushion', 1, 1, false, false], ['lantern', 1, 1, false, false]];
        return [['pillar', 1, 1, false, false], ['brazier', 1, 1, false, false], ['bench', 2, 1, false, false], ['candelabrum', 1, 1, false, false]];
    }
    // hall 默认
    if (wv === 'ancient') return [['screen', 2, 1, false, false], ['bookshelf', 2, 1, true, true], ['incense', 1, 1, false, false], ['stool', 1, 1, false, false]];
    if (wv === 'fantasy') return [['weapon_rack', 2, 1, true, true], ['barrel', 1, 1, false, false], ['crate', 1, 1, false, false], ['brazier', 1, 1, false, false]];
    if (wv === 'modern') return [['sofa', 2, 1, true, false], ['bookshelf', 2, 1, true, true], ['planter', 1, 1, false, false], ['locker', 2, 1, true, true]];
    return [['bookshelf', 2, 1, true, true], ['bench', 2, 1, false, false], ['chest', 1, 1, false, false], ['rug', 2, 2, false, false]];
}

export function dressCheckedSceneMap(checked, { worldview = 'modern', placeKey = '', previousDressing = null } = {}) {
    if (!checked?.map?.areas?.length || !checked?.derived) return checked;
    const W = checked.derived.w, H = checked.derived.h;
    const key = placeKey || checked.map.place?.name || 'scene';
    const storyFeatures = (checked.map.features || []).filter(f => !f.dressing && !String(f.id || '').startsWith('dr_'));

    const prevValidKey = previousDressing && previousDressing.key === key && Array.isArray(previousDressing.items);
    const dressedAreaSet = new Set(prevValidKey && Array.isArray(previousDressing.areas) ? previousDressing.areas : []);
    const allKeptDress = [];
    const nextBlocked = {};
    for (const l of checked.derived.layers) {
        nextBlocked[l] = [...(checked.derived.blocked?.[l] || new Array(W * H).fill(0))];
    }

    for (const l of checked.derived.layers) {
        const own = checked.derived.owner[l] || new Array(W * H).fill(-1);
        const hWall = new Uint8Array((H + 1) * W); // 1 solid wall, 2 window, 0 open
        const vWall = new Uint8Array(H * (W + 1));
        const occ = new Uint8Array(W * H); // 0 free, 1 story/dress solid, 2 overlay
        const reserved = new Uint8Array(W * H); // 1 door+apron, 2 fronted work face, 3 actor/light/note
        const person = new Uint8Array(W * H);
        const deep = new Uint8Array(W * H);

        for (let c = 0; c < W * H; c++) {
            const ai = own[c];
            if (ai >= 0 && checked.map.areas[ai]?.floor === 'water_deep') deep[c] = 1;
        }
        for (const [x1, y1, x2, y2] of checked.derived.walls[l] || []) {
            if (y1 === y2) {
                for (let x = Math.min(x1, x2); x < Math.max(x1, x2); x++) hWall[y1 * W + x] = 1;
            } else {
                for (let y = Math.min(y1, y2); y < Math.max(y1, y2); y++) vWall[y * (W + 1) + x1] = 1;
            }
        }
        const targets = [];
        for (const op of checked.derived.openings || []) {
            if (op.layer !== l || op.hidden) continue;
            const isWin = op.type === 'window';
            for (const [x1, y1, x2, y2] of op.edges || []) {
                if (y1 === y2) {
                    const x = Math.min(x1, x2);
                    hWall[y1 * W + x] = isWin ? 2 : 0;
                    if (!isWin) {
                        for (const yy of [y1 - 1, y1, y1 - 2, y1 + 1]) {
                            if (yy >= 0 && yy < H && x >= 0 && x < W && own[yy * W + x] >= 0) {
                                reserved[yy * W + x] = 1;
                                if (yy === y1 - 1 || yy === y1) targets.push(yy * W + x);
                            }
                        }
                    }
                } else {
                    const y = Math.min(y1, y2);
                    vWall[y * (W + 1) + x1] = isWin ? 2 : 0;
                    if (!isWin) {
                        for (const xx of [x1 - 1, x1, x1 - 2, x1 + 1]) {
                            if (xx >= 0 && xx < W && y >= 0 && y < H && own[y * W + xx] >= 0) {
                                reserved[y * W + xx] = 1;
                                if (xx === x1 - 1 || xx === x1) targets.push(y * W + xx);
                            }
                        }
                    }
                }
            }
        }

        const areaLayer = id => checked.map.areas.find(a => a.id === id)?.layer ?? '';
        for (const f of storyFeatures) {
            if (f.hidden || areaLayer(f.area) !== l) continue;
            const [fx, fy] = f.at;
            const [fw, fh] = f.size;
            const solid = !OVERLAY_TYPES.has(f.type) && !WALKABLE_TYPES.has(f.type);
            for (let y = fy; y < fy + fh; y++) {
                for (let x = fx; x < fx + fw; x++) {
                    if (x < 0 || y < 0 || x >= W || y >= H) continue;
                    const c = y * W + x;
                    if (f.type === 'plank_bridge') deep[c] = 0;
                    occ[c] = solid ? 1 : Math.max(occ[c], 2);
                }
            }
            if (FRONTED_TYPES.has(f.type)) {
                const [dx, dy] = STEP[f.facing || 's'] || [0, 1];
                const depth = (f.type === 'counter' || f.type === 'bar' || f.type === 'hearth' || f.type === 'notice_board') ? 2 : 1;
                for (let step = 1; step <= depth; step++) {
                    for (let y = fy; y < fy + fh; y++) {
                        for (let x = fx; x < fx + fw; x++) {
                            const nx = x + dx * step, ny = y + dy * step;
                            if (nx >= 0 && ny >= 0 && nx < W && ny < H && ! reserved[ny * W + nx]) reserved[ny * W + nx] = 2;
                        }
                    }
                }
            }
        }

        for (const a of checked.map.actors || []) {
            if (a.hidden || areaLayer(a.area) !== l) continue;
            const [ax, ay] = a.at;
            if (ax >= 0 && ay >= 0 && ax < W && ay < H) {
                const c = ay * W + ax;
                person[c] = 1;
                reserved[c] = 3;
                targets.push(c);
            }
        }
        for (const nt of checked.map.notes || []) {
            if (!nt.hidden && areaLayer(nt.area) === l && nt.at[0] >= 0 && nt.at[1] >= 0 && nt.at[0] < W && nt.at[1] < H) {
                if (!reserved[nt.at[1] * W + nt.at[0]]) reserved[nt.at[1] * W + nt.at[0]] = 3;
            }
        }

        const edge = (x, y, d) => (d === 'n' ? hWall[y * W + x] : d === 's' ? hWall[(y + 1) * W + x] : d === 'w' ? vWall[y * (W + 1) + x] : vWall[y * (W + 1) + x + 1]);
        const passable = c => own[c] >= 0 && !deep[c] && (person[c] === 1 || occ[c] !== 1);
        const freeSides = c => {
            const x = c % W, y = Math.floor(c / W);
            let n = 0;
            for (const d of DIRS) {
                if (edge(x, y, d)) continue;
                const nx = x + STEP[d][0], ny = y + STEP[d][1];
                if (nx >= 0 && ny >= 0 && nx < W && ny < H && passable(ny * W + nx)) n++;
            }
            return n;
        };
        const breath = new Map();
        for (let c = 0; c < W * H; c++) {
            if (person[c]) breath.set(c, Math.min(2, freeSides(c)));
        }

        const flood = (start, seen) => {
            const stack = [start];
            seen[start] = 1;
            while (stack.length) {
                const c = stack.pop();
                const x = c % W, y = Math.floor(c / W);
                for (const d of DIRS) {
                    if (edge(x, y, d)) continue;
                    const nx = x + STEP[d][0], ny = y + STEP[d][1];
                    if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
                    const nc = ny * W + nx;
                    if (!seen[nc] && passable(nc)) { seen[nc] = 1; stack.push(nc); }
                }
            }
        };
        const uniqTargets = [...new Set(targets)].filter(passable);
        const groups = [];
        const initSeen = new Uint8Array(W * H);
        for (const t of uniqTargets) {
            if (initSeen[t]) continue;
            const comp = new Uint8Array(W * H);
            flood(t, comp);
            for (let i = 0; i < W * H; i++) if (comp[i]) initSeen[i] = 1;
            const g = uniqTargets.filter(u => comp[u]);
            if (g.length > 1) groups.push(g);
        }

        const intact = () => {
            for (const [c, need] of breath) {
                if (freeSides(c) < need) return false;
            }
            const seen = new Uint8Array(W * H);
            for (const g of groups) {
                if (!passable(g[0])) return false;
                seen.fill(0);
                flood(g[0], seen);
                for (let i = 1; i < g.length; i++) if (!seen[g[i]]) return false;
            }
            return true;
        };

        const canPlace = (ai, x, y, w, h, facing, wallBacked, tall, isOverlay) => {
            if (x < 0 || y < 0 || x + w > W || y + h > H) return false;
            for (let yy = y; yy < y + h; yy++) {
                for (let xx = x; xx < x + w; xx++) {
                    const c = yy * W + xx;
                    if (own[c] !== ai || deep[c] || person[c]) return false;
                    if (isOverlay ? occ[c] !== 0 : (occ[c] === 1 || reserved[c] !== 0)) return false;
                    if (xx > x && vWall[yy * (W + 1) + xx]) return false;
                    if (yy > y && hWall[yy * W + xx]) return false;
                }
            }
            if (wallBacked) {
                const back = OPP[facing];
                for (let yy = y; yy < y + h; yy++) {
                    for (let xx = x; xx < x + w; xx++) {
                        if (back === 'n' && yy === y && edge(xx, yy, 'n') !== 1) return false;
                        if (back === 's' && yy === y + h - 1 && edge(xx, yy, 's') !== 1) return false;
                        if (back === 'w' && xx === x && edge(xx, yy, 'w') !== 1) return false;
                        if (back === 'e' && xx === x + w - 1 && edge(xx, yy, 'e') !== 1) return false;
                    }
                }
            }
            if (tall) {
                for (let yy = y; yy < y + h; yy++) {
                    for (let xx = x; xx < x + w; xx++) {
                        for (const d of DIRS) if (edge(xx, yy, d) === 2) return false;
                    }
                }
            }
            return true;
        };

        const tryCommit = (item, ai, wallBacked, tall) => {
            const [x, y] = item.at;
            const [w, h] = item.size;
            const isOverlay = OVERLAY_TYPES.has(item.type);
            if (!canPlace(ai, x, y, w, h, item.facing, wallBacked, tall, isOverlay)) return false;
            if (isOverlay) {
                for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) occ[yy * W + xx] = 2;
                allKeptDress.push(item);
                return true;
            }
            const snap = [];
            for (let yy = y; yy < y + h; yy++) {
                for (let xx = x; xx < x + w; xx++) {
                    const c = yy * W + xx;
                    snap.push([c, occ[c]]);
                    occ[c] = 1;
                }
            }
            if (!intact()) {
                for (const [c, prev] of snap) occ[c] = prev;
                return false;
            }
            for (const [c] of snap) nextBlocked[l][c] = 1;
            allKeptDress.push(item);
            return true;
        };

        // 1) 继承上一轮依然合法的陪衬件（保证增量更新时房间背景家具稳如磐石）
        if (prevValidKey) {
            for (const prev of previousDressing.items) {
                const ai = checked.map.areas.findIndex(a => a.id === prev.area && a.layer === l && !a.hidden);
                if (ai < 0) continue;
                tryCommit({ ...prev, dressing: true, label: '' }, ai, prev.against && prev.against !== 'none', false);
            }
        }

        // 2) 对首次出现且留白过空的区域做克制补景
        checked.map.areas.forEach((area, ai) => {
            if (area.layer !== l || area.hidden) return;
            if (dressedAreaSet.has(area.id)) return;
            dressedAreaSet.add(area.id);

            const areaCells = [];
            let storyCount = 0;
            for (let c = 0; c < W * H; c++) {
                if (own[c] === ai) {
                    areaCells.push(c);
                    if (occ[c] === 1) storyCount++;
                }
            }
            if (areaCells.length < 10) return;

            const role = inferAreaRole({ ...area, ground: area.floor }, checked.map.place?.name || '', worldview);
            const target = POLY_ROLE_TARGET[role] ?? 0;
            if (target <= 0 || storyCount / areaCells.length >= target - 0.02) return;

            const budgetCells = Math.min(8, Math.max(2, Math.round(areaCells.length * target) - storyCount));
            const pool = worldviewDressPool(role, worldview);
            if (!pool.length) return;

            const rng = createRandom(hashString(`dress:${key}|${area.id}|${worldview}`));
            const shuffledCells = rng.shuffle([...areaCells]);
            let addedCells = 0;
            let seq = 1;

            for (const spec of rng.shuffle([...pool])) {
                if (addedCells >= budgetCells || seq > 4) break;
                const [type, sw, sh, wallBacked, tall] = spec;
                const facings = wallBacked ? rng.shuffle(['s', 'n', 'e', 'w']) : [rng.pick(['s', 'n', 'e', 'w'])];
                let placedOne = false;
                for (const fc of facings) {
                    if (placedOne) break;
                    const turned = fc === 'e' || fc === 'w';
                    const [w, h] = turned ? [sh, sw] : [sw, sh];
                    for (const c of shuffledCells) {
                        const cx = c % W, cy = Math.floor(c / W);
                        const item = {
                            id: `dr_${area.id}_${seq}`,
                            type,
                            at: [cx, cy],
                            size: [w, h],
                            facing: fc,
                            against: wallBacked ? OPP[fc] : 'none',
                            area: area.id,
                            label: '',
                            hidden: false,
                            dressing: true,
                        };
                        if (tryCommit(item, ai, wallBacked, tall)) {
                            addedCells += w * h;
                            seq++;
                            placedOne = true;
                            break;
                        }
                    }
                }
            }
        });
    }

    return {
        ...checked,
        map: {
            ...checked.map,
            features: [...allKeptDress, ...storyFeatures],
        },
        derived: {
            ...checked.derived,
            blocked: nextBlocked,
        },
        dressing: {
            version: 1,
            key,
            areas: [...dressedAreaSet],
            items: allKeptDress,
        },
    };
}
