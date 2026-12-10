// 大地图分类舆图徽章（16 类手绘钢笔纹章 SVG）、三级地钉近距聚簇展开器与零遮挡引线排字引擎

export const ATLAS_CATEGORY_LABELS = Object.freeze({
    castle: '城郭王庭',
    gate: '城门关隘',
    guild: '公会官署',
    shrine: '神殿圣所',
    academy: '学园书院',
    tavern: '酒馆商肆',
    station: '驿站港站',
    hospital: '医馆疗养',
    ruin: '遗迹矿窟',
    camp: '营地哨站',
    farm: '农庄田园',
    forest: '林野山川',
    bridge: '津梁古桥',
    shore: '渡口港湾',
    water_body: '沧溟水域',
    residence: '街坊民居',
});

const EMBLEM_PATHS = Object.freeze({
    castle: '<path d="M5 18h14v-7l-2.5 1.5L14 9l-2 2.5L10 9l-2.5 3.5L5 11v7ZM4 18h16M9 18v-3a3 3 0 0 1 6 0v3"/>',
    gate: '<path d="M4 19V7l3-2 3 2v12M14 19V7l3-2 3 2v12M4 19h16M9.5 19v-5a2.5 2.5 0 0 1 5 0v5M10 10h4"/>',
    guild: '<path d="M12 4l7 3v5c0 4.2-3 7.4-7 8.5C8 19.4 5 16.2 5 12V7l7-3Zm0 3.8l1.3 2.6 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4L12 7.8Z"/>',
    shrine: '<path d="M4 8.5c4.5 1.2 11.5 1.2 16 0M6 11.5h12M8 8.8V19M16 8.8V19M12 8.8v2.7"/>',
    academy: '<path d="M12 5L4 9l8 4 8-4-8-4Zm-5 6.2v4.3c0 1.4 2.2 2.8 5 2.8s5-1.4 5-2.8v-4.3M20 9v5.5"/>',
    tavern: '<path d="M7 7h8v7a4 4 0 0 1-8 0V7Zm8 1.5h2.2a1.8 1.8 0 0 1 0 3.6H15M6 18.5h10M9 4.5c0 1 .8 1 .8 2M12.5 4.5c0 1 .8 1 .8 2"/>',
    station: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2"/>',
    hospital: '<circle cx="12" cy="12" r="7"/><path d="M12 8.5v7M8.5 12h7"/>',
    ruin: '<path d="M6 18.5h12M7.5 18.5V9.5l2.5-2 2 2.5v8.5M14.5 18.5v-5.5l2.5-1.5v7M5 6.5l3 1.5"/>',
    camp: '<path d="M4.5 18.5L12 6l7.5 12.5H4.5Zm7.5-6.5l-2.8 6.5h5.6L12 12ZM10 6l2-2 2 2"/>',
    farm: '<path d="M12 11.5a1.5 1.5 0 1 0 0 .01M12 10L9.5 4.5h5L12 10Zm1.5 1.5l5.5-2.5v5l-5.5-2.5ZM10.5 11.5L5 14V9l5.5 2.5ZM9 19h6l-1-6h-4l-1 6Z"/>',
    forest: '<path d="M12 4.5L7 11.5h3L6.5 16h11L14 11.5h3L12 4.5ZM12 16v3.5"/>',
    bridge: '<path d="M3.5 15.5c4.5-4.2 12.5-4.2 17 0M3.5 12h17M7.5 12v2.4M12 12v1.6M16.5 12v2.4M5 18c2-1 4-1 6 0s4 1 6 0"/>',
    shore: '<path d="M12 5v11M9.5 7.5h5M12 5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM6.5 13c1 3 3.2 4.8 5.5 4.8s4.5-1.8 5.5-4.8M4.5 19.5c2.2-1.2 4.5-1.2 6.8 0 2.2 1.2 4.5 1.2 6.7 0"/>',
    water_body: '<path d="M4 10.5c2.2-1.6 4.5-1.6 6.7 0 2.2 1.6 4.5 1.6 6.7 0M4 15c2.2-1.6 4.5-1.6 6.7 0 2.2 1.6 4.5 1.6 6.7 0"/>',
    residence: '<path d="M4.5 11.5L12 5.5l7.5 6M6.8 10.2V18.5h10.4v-8.3M10.2 18.5v-4.5h3.6v4.5"/>',
});

export function buildAtlasEmblemSvg(category = 'residence') {
    const inner = EMBLEM_PATHS[category] || EMBLEM_PATHS.residence;
    return `<svg class="igs-map-emblem-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

function markerPriority(m, selectedId = '') {
    const id = m.loc?.id || m.pKey;
    return (m.current ? 100 : 0)
        + (id && id === selectedId ? 80 : 0)
        + (m.tier === 'hub' ? 30 : m.tier === 'spot' ? 15 : 5)
        + (m.visited ? 10 : 0);
}

// 计算当前缩放比下的聚簇合并签名（用于缩放越过阈值时轻量触发重排而不重绘底图）
export function computeClusterSignature(markers, cameraK = 0.78, mergeScreenPx = 33) {
    if (!markers || markers.length < 2) return 'single';
    const k = Math.max(0.25, Number(cameraK) || 0.78);
    const threshWorld = mergeScreenPx / k;
    const pairs = [];
    for (let i = 0; i < markers.length; i++) {
        for (let j = i + 1; j < markers.length; j++) {
            if (Math.hypot(markers[i].px - markers[j].px, markers[i].py - markers[j].py) < threshWorld) {
                pairs.push(`${i}-${j}`);
            }
        }
    }
    return pairs.join(',');
}

// 综合屏幕空间近距聚簇（×N 徽标）、点击扇形展开（Fan-out Ring）与零遮挡引线排字（Leader Lines）
export function layoutAtlasMarkers(markers, {
    cameraK = 0.78,
    selectedId = '',
    fannedClusterId = '',
    editPins = false,
    mergeScreenPx = 33,
} = {}) {
    if (!Array.isArray(markers) || !markers.length) {
        return { items: [], leaderLines: [], labelSides: new Map() };
    }

    const k = Math.max(0.32, Number(cameraK) || 0.78);
    const invK = Math.min(2.2, Math.max(0.65, 1 / k));
    const leaderLines = [];
    const activeItems = [];

    if (editPins || markers.length < 2) {
        for (const m of markers) {
            activeItems.push({
                ...m,
                dispPx: m.px,
                dispPy: m.py,
                clusterId: '',
                clusterCount: 1,
                isFanned: false,
            });
        }
    } else {
        const n = markers.length;
        const parent = Array.from({ length: n }, (_, i) => i);
        const find = x => (parent[x] === x ? x : (parent[x] = find(parent[x])));
        const unite = (a, b) => { parent[find(a)] = find(b); };
        const threshWorld = mergeScreenPx / k;

        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                const dWorld = Math.hypot(markers[i].px - markers[j].px, markers[i].py - markers[j].py);
                if (dWorld < threshWorld) unite(i, j);
            }
        }

        const groups = new Map();
        for (let i = 0; i < n; i++) {
            const r = find(i);
            if (!groups.has(r)) groups.set(r, []);
            groups.get(r).push(markers[i]);
        }

        for (const group of groups.values()) {
            if (group.length === 1) {
                const m = group[0];
                activeItems.push({
                    ...m,
                    dispPx: m.px,
                    dispPy: m.py,
                    clusterId: '',
                    clusterCount: 1,
                    isFanned: false,
                });
                continue;
            }

            const sorted = [...group].sort((a, b) => markerPriority(b, selectedId) - markerPriority(a, selectedId));
            const rep = sorted[0];
            const clusterId = String(rep.loc?.id || rep.pKey || 'cluster');
            const hasSelectedChild = group.some(m => (m.loc?.id || m.pKey) === selectedId && m !== rep);
            const shouldFan = fannedClusterId === clusterId || hasSelectedChild;

            if (!shouldFan) {
                // 远景收拢为代表主章 + 右下「×N」铜签角标，画面清爽不糊成一团
                const clusterTitle = group.map(g => g.loc?.name).filter(Boolean).slice(0, 4).join('、');
                activeItems.push({
                    ...rep,
                    dispPx: rep.px,
                    dispPy: rep.py,
                    clusterId,
                    clusterCount: group.length,
                    clusterSummary: clusterTitle,
                    isFanned: false,
                });
            } else {
                // 点击聚簇后沿圆环优雅扇形展开，并用细墨引线指回城内真实坐标点
                const cx = group.reduce((s, m) => s + m.px, 0) / group.length;
                const cy = group.reduce((s, m) => s + m.py, 0) / group.length;
                const ringR = (Math.max(42, 28 + group.length * 6.5)) * invK;
                // 按各自相对质心的原始方位角排序，避免引线交叉打结
                const byAngle = [...group].sort((a, b) => Math.atan2(a.py - cy, a.px - cx) - Math.atan2(b.py - cy, b.px - cx));
                for (let idx = 0; idx < byAngle.length; idx++) {
                    const m = byAngle[idx];
                    const a = -Math.PI / 2 + (idx / byAngle.length) * Math.PI * 2;
                    const fx = cx + Math.cos(a) * ringR;
                    const fy = cy + Math.sin(a) * ringR * 0.92;
                    leaderLines.push({
                        kind: 'fan',
                        x1: m.px,
                        y1: m.py,
                        x2: fx,
                        y2: fy,
                        current: Boolean(m.current),
                    });
                    activeItems.push({
                        ...m,
                        dispPx: fx,
                        dispPy: fy,
                        clusterId,
                        clusterCount: 1,
                        isFanned: true,
                    });
                }
            }
        }
    }

    // ── 多向 + 径向细引线防遮挡地名排字求解器 ──
    const placedBoxes = activeItems.map(m => {
        const r = (m.tier === 'spot' || m.tier === 'rumor' ? 17 : 22) * invK;
        return {
            id: m.loc?.id || m.pKey,
            x0: m.dispPx - r,
            y0: m.dispPy - r,
            x1: m.dispPx + r,
            y1: m.dispPy + r,
        };
    });

    const order = [...activeItems].sort((a, b) => markerPriority(b, selectedId) - markerPriority(a, selectedId));
    const labelSides = new Map();
    const labelById = new Map();

    const boxForCandidate = (px, py, w, h, gap, side) => {
        if (side === 'bottom') return { x0: px - w / 2, y0: py + gap, x1: px + w / 2, y1: py + gap + h, side, dx: 0, dy: 0 };
        if (side === 'top') return { x0: px - w / 2, y0: py - gap - h, x1: px + w / 2, y1: py - gap, side, dx: 0, dy: 0 };
        if (side === 'right') return { x0: px + gap, y0: py - h / 2, x1: px + gap + w, y1: py + h / 2, side, dx: 0, dy: 0 };
        if (side === 'left') return { x0: px - gap - w, y0: py - h / 2, x1: px - gap, y1: py + h / 2, side, dx: 0, dy: 0 };
        if (side === 'se') return { x0: px + gap * 0.7, y0: py + gap * 0.65, x1: px + gap * 0.7 + w, y1: py + gap * 0.65 + h, side: 'custom', dx: gap * 0.7 + w / 2, dy: gap * 0.65 + h / 2 };
        if (side === 'sw') return { x0: px - gap * 0.7 - w, y0: py + gap * 0.65, x1: px - gap * 0.7, y1: py + gap * 0.65 + h, side: 'custom', dx: -(gap * 0.7 + w / 2), dy: gap * 0.65 + h / 2 };
        if (side === 'ne') return { x0: px + gap * 0.7, y0: py - gap * 0.65 - h, x1: px + gap * 0.7 + w, y1: py - gap * 0.65, side: 'custom', dx: gap * 0.7 + w / 2, dy: -(gap * 0.65 + h / 2) };
        return { x0: px - gap * 0.7 - w, y0: py - gap * 0.65 - h, x1: px - gap * 0.7, y1: py - gap * 0.65, side: 'custom', dx: -(gap * 0.7 + w / 2), dy: -(gap * 0.65 + h / 2) };
    };

    const overlapScore = (box, selfId) => {
        let area = 0;
        for (const b of placedBoxes) {
            if (b.id === selfId) continue;
            const ox = Math.max(0, Math.min(box.x1, b.x1) - Math.max(box.x0, b.x0));
            const oy = Math.max(0, Math.min(box.y1, b.y1) - Math.max(box.y0, b.y0));
            area += ox * oy;
        }
        return area;
    };

    for (const m of order) {
        const selfId = m.loc?.id || m.pKey;
        const textLen = Math.min(11, Array.from(String(m.loc?.name || '')).length);
        const fontPx = m.tier === 'spot' || m.tier === 'rumor' ? 12 : 13;
        const w = (textLen * fontPx + 22) * invK;
        const h = 23 * invK;
        const gap = (m.tier === 'spot' || m.tier === 'rumor' ? 17 : 21) * invK;
        const baseSides = m.current
            ? ['bottom', 'right', 'left', 'se', 'sw', 'top']
            : ['bottom', 'top', 'right', 'left', 'se', 'sw', 'ne', 'nw'];

        let best = null;
        for (const s of baseSides) {
            const cand = boxForCandidate(m.dispPx, m.dispPy, w, h, gap, s);
            const ov = overlapScore(cand, selfId);
            if (ov === 0) {
                best = { ...cand, ov: 0, leader: false };
                break;
            }
            if (!best || ov < best.ov) best = { ...cand, ov, leader: false };
        }

        // 若紧贴八向仍有叠压，向外围发射细墨引线搜寻空白羊皮纸区安放地名签
        if (best && best.ov > 0) {
            const radialDist = 48 * invK;
            for (let step = 0; step < 12; step++) {
                const a = (step / 12) * Math.PI * 2 + 0.35;
                if (m.current && Math.sin(a) < -0.55) continue;
                const dx = Math.cos(a) * (radialDist + w * 0.36);
                const dy = Math.sin(a) * (radialDist + h * 0.45);
                const cx = m.dispPx + dx;
                const cy = m.dispPy + dy;
                const cand = {
                    x0: cx - w / 2,
                    y0: cy - h / 2,
                    x1: cx + w / 2,
                    y1: cy + h / 2,
                    side: 'custom',
                    dx,
                    dy,
                };
                const ov = overlapScore(cand, selfId);
                if (ov < best.ov) {
                    best = { ...cand, ov, leader: true };
                    if (ov === 0) break;
                }
            }
        }

        placedBoxes.push({ id: `lbl:${selfId}`, x0: best.x0, y0: best.y0, x1: best.x1, y1: best.y1 });
        labelSides.set(selfId, best.side);
        labelById.set(selfId, best);

        if (best.leader) {
            const norm = Math.hypot(best.dx, best.dy) || 1;
            const startR = 16 * invK;
            leaderLines.push({
                kind: 'label',
                x1: m.dispPx + (best.dx / norm) * startR,
                y1: m.dispPy + (best.dy / norm) * startR,
                x2: m.dispPx + best.dx * 0.72,
                y2: m.dispPy + best.dy * 0.72,
                current: false,
            });
        }
    }

    const enrichedItems = activeItems.map(m => {
        const selfId = m.loc?.id || m.pKey;
        const lbl = labelById.get(selfId);
        return {
            ...m,
            labelSide: lbl?.side || 'bottom',
            labelOffsetPx: lbl?.side === 'custom'
                ? { dx: lbl.dx / invK, dy: lbl.dy / invK }
                : null,
        };
    });

    return {
        items: enrichedItems,
        leaderLines,
        labelSides,
    };
}

// 兼容旧签名：返回 Map<id, side>
export function assignPinLabelSides(markers, cameraK = 0.78) {
    return layoutAtlasMarkers(markers, { cameraK, mergeScreenPx: 0 }).labelSides;
}

// 根据当前世界跨度与相机缩放比计算自然易读的舆图比例尺文字与尺条像素宽度
export function formatAtlasScale(pxPerUnitOnScreen, worldview = 'fantasy') {
    const pxPerKm = Math.max(8, Number(pxPerUnitOnScreen) || 120);
    const metric = worldview === 'modern' || worldview === 'scifi' || worldview === 'apocalypse' || worldview === 'horror';
    const targetPx = 68;

    if (metric) {
        const stepsKm = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50];
        let pick = stepsKm[0];
        for (const s of stepsKm) {
            if (Math.abs(s * pxPerKm - targetPx) < Math.abs(pick * pxPerKm - targetPx)) pick = s;
        }
        const barPx = Math.round(Math.max(40, Math.min(96, pick * pxPerKm)));
        const label = pick < 1 ? `${Math.round(pick * 1000)} 米` : `${pick} 公里`;
        return { barPx, label };
    }

    const stepsKm = [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 25];
    let pick = stepsKm[0];
    for (const s of stepsKm) {
        if (Math.abs(s * pxPerKm - targetPx) < Math.abs(pick * pxPerKm - targetPx)) pick = s;
    }
    const barPx = Math.round(Math.max(40, Math.min(96, pick * pxPerKm)));
    let label = '';
    if (pick <= 0.06) label = '150 尺';
    else if (pick <= 0.12) label = '300 尺';
    else if (pick < 0.4) label = '半里';
    else label = `${Math.round(pick * 2)} 里`;
    return { barPx, label };
}
