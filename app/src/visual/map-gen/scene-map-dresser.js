import { createRandom, hashString } from './seed-random.js';

// 多边形 SceneMap 自动陈设补景（参考类脑 @Elainades「四方世界」scribe/dress.ts，经原作者授权移植）：
// 避开门前净空、家具工作面、窗前视线与人物周身，经 flood-fill 保证全图动线连通，增量回合保持原位不重洗。
const OVERLAY_TYPES = new Set(['rug', 'magic_circle', 'crosswalk', 'doormat', 'manhole']);
const WALKABLE_TYPES = new Set(['rug', 'magic_circle', 'crosswalk', 'doormat', 'manhole', 'bridge', 'stairs', 'rubble', 'cushion', 'curtain']);
const FRONTED_TYPES = new Set([
    'counter', 'shelf', 'bookshelf', 'notice_board', 'hearth', 'stove', 'altar', 'podium',
    'vending', 'locker', 'fridge', 'console', 'server_rack', 'cryo_pod', 'alembic', 'forge', 'weapon_rack', 'wardrobe', 'desk',
]);
const STEP = Object.freeze({ n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] });
const OPP = Object.freeze({ n: 's', s: 'n', e: 'w', w: 'e' });
const DIRS = ['n', 'e', 's', 'w'];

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
