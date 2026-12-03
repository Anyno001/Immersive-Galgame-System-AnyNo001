import { resolveMapHour } from './lighting.js';

// 平面化矢量制图主题：统一按「暗夜霜金（dark）」与「文艺手账（editorial）」两款呈现，
// 兼容旧值 classic → dark、bright → editorial，并保留五种世界观的微调色板。
const DARK_BASE = Object.freeze({
    mode: 'dark',
    urban: 0.88,
    bg: '#131720',
    paving: '#151a24',
    suburb: '#141922',
    meadow: '#151c22',
    meadowAlt: '#161f24',
    forestFloor: '#182423',
    lawn: '#1a2725',
    lawnAlt: '#172322',
    sand: '#212227',
    sandWet: '#1c2026',
    bankGround: '#161b25',
    grid: 'rgba(205,218,236,.045)',
    crosshair: 'rgba(205,218,236,.12)',
    contour: 'rgba(138,168,158,.15)',
    contourMajor: 'rgba(156,188,176,.22)',
    fieldStroke: 'rgba(148,166,156,.14)',
    fieldFill: 'rgba(28,39,37,.45)',
    water: '#1a2d3c',
    waterDeep: '#152533',
    waterContour1: 'rgba(66,104,128,.42)',
    waterContour2: 'rgba(54,88,112,.26)',
    waterEdge: '#304c61',
    roadEdge: '#10141c',
    road: '#545d6d',
    roadCenter: 'rgba(242,212,155,.24)',
    linkEdge: '#131822',
    link: '#454e5d',
    streetEdge: '#141923',
    street: '#28303e',
    lane: '#202734',
    path: 'rgba(132,162,152,.32)',
    bridgeEdge: '#141923',
    bridge: '#6b7586',
    railBed: '#202633',
    rail: '#8d96a6',
    railDash: '#2c3442',
    footprint: '#1c2330',
    footprintDense: '#212938',
    footprintEdge: 'rgba(132,152,182,.18)',
    footprintDenseEdge: 'rgba(152,172,202,.24)',
    plaza: '#1a212d',
    plazaEdge: 'rgba(148,166,192,.2)',
    landmarkRing: '#f2d49b',
    landmarkRingOuter: 'rgba(242,212,155,.32)',
    landmarkFill: 'rgba(22,27,36,.88)',
    landmarkIcon: '#f2d49b',
    landmarkGlow: 'rgba(242,212,155,.22)',
    frame: 'rgba(205,218,236,.16)',
    compass: 'rgba(236,234,230,.46)',
    compassAccent: '#f2d49b',
    // 室内蓝图色板
    interiorBg: '#111620',
    interiorGrid: 'rgba(140,175,214,.055)',
    interiorShell: '#161d2b',
    interiorShellEdge: 'rgba(164,190,224,.3)',
    interiorRoom: '#1b2434',
    interiorRoomEdge: 'rgba(176,200,232,.46)',
    interiorCorridor: '#151c29',
    interiorCorridorLine: 'rgba(242,212,155,.28)',
    interiorDoor: '#f2d49b',
    // 兼容字段（给 city-lots 估算数组长度）
    roofs: ['#1c2330', '#1f2634', '#212938'],
    flats: ['#212938', '#242d3d'],
    fields: ['#182423', '#1a2725', '#172322'],
    finish: Object.freeze({ grainLight: 0.9, grainMin: 0.015, grainMax: 0.04, vignette: 'rgba(6,8,12,.34)' }),
});

const EDITORIAL_BASE = Object.freeze({
    mode: 'editorial',
    urban: 0.86,
    bg: '#ece7dd',
    paving: '#e9e4da',
    suburb: '#ebe6dc',
    meadow: '#e7e3d6',
    meadowAlt: '#e3dfd0',
    forestFloor: '#c5d2b5',
    lawn: '#d1dbc3',
    lawnAlt: '#c9d5b9',
    sand: '#e9e0c8',
    sandWet: '#dfd4b8',
    bankGround: '#ebe6dc',
    grid: 'rgba(122,114,96,.1)',
    crosshair: 'rgba(116,108,90,.24)',
    contour: 'rgba(142,134,116,.26)',
    contourMajor: 'rgba(126,118,100,.36)',
    fieldStroke: 'rgba(132,140,114,.28)',
    fieldFill: 'rgba(210,218,194,.42)',
    water: '#a7c4ce',
    waterDeep: '#97b7c3',
    waterContour1: 'rgba(124,158,172,.52)',
    waterContour2: 'rgba(136,168,180,.32)',
    waterEdge: '#f6f3ec',
    roadEdge: '#c1b9a8',
    road: '#fbf9f4',
    roadCenter: 'rgba(185,145,75,.28)',
    linkEdge: '#c8c0b0',
    link: '#f7f4ec',
    streetEdge: '#cfc7b7',
    street: '#f4f0e7',
    lane: '#ece7db',
    path: 'rgba(134,146,118,.45)',
    bridgeEdge: '#b7ae9c',
    bridge: '#faf8f2',
    railBed: '#d8d2c5',
    rail: '#6d7278',
    railDash: '#f7f4ec',
    footprint: '#dfd9cc',
    footprintDense: '#d8d1c2',
    footprintEdge: 'rgba(146,138,120,.38)',
    footprintDenseEdge: 'rgba(130,122,104,.46)',
    plaza: '#e4dfd3',
    plazaEdge: 'rgba(154,146,128,.4)',
    landmarkRing: '#2f333a',
    landmarkRingOuter: 'rgba(185,145,75,.52)',
    landmarkFill: 'rgba(250,248,242,.92)',
    landmarkIcon: '#2f333a',
    landmarkGlow: 'rgba(194,155,87,.26)',
    frame: 'rgba(124,116,98,.32)',
    compass: 'rgba(66,64,58,.62)',
    compassAccent: '#b9914b',
    // 室内建筑手账平面色板
    interiorBg: '#ede8df',
    interiorGrid: 'rgba(126,118,100,.09)',
    interiorShell: '#e6e0d4',
    interiorShellEdge: 'rgba(98,92,80,.42)',
    interiorRoom: '#f6f3ec',
    interiorRoomEdge: 'rgba(72,68,60,.62)',
    interiorCorridor: '#e9e4d9',
    interiorCorridorLine: 'rgba(185,145,75,.45)',
    interiorDoor: '#b9914b',
    roofs: ['#dfd9cc', '#dcd5c7', '#d8d1c2'],
    flats: ['#d8d1c2', '#d3cbb9'],
    fields: ['#d1dbc3', '#c9d5b9', '#d6dec8'],
    finish: Object.freeze({ grainLight: 0.4, grainMin: 0.015, grainMax: 0.035, vignette: 'rgba(92,82,64,.08)' }),
});

// 世界观微调：保持极简高级感，仅做克制的色相与疏密倾向调整。
const DARK_THEMES = Object.freeze({
    modern: DARK_BASE,
    wafu: Object.freeze({
        ...DARK_BASE,
        urban: 0.68,
        lawn: '#1c2722',
        forestFloor: '#17231e',
        landmarkRing: '#e9c3a8',
        landmarkIcon: '#f0cbb0',
        landmarkRingOuter: 'rgba(233,195,168,.32)',
        roadCenter: 'rgba(233,195,168,.2)',
    }),
    fantasy: Object.freeze({
        ...DARK_BASE,
        urban: 0.72,
        bg: '#16161d',
        paving: '#181820',
        water: '#1d2d3a',
        lawn: '#1d2621',
        contour: 'rgba(186,166,126,.16)',
        contourMajor: 'rgba(206,184,138,.24)',
        road: '#5c5852',
    }),
    ancient: Object.freeze({
        ...DARK_BASE,
        urban: 0.74,
        bg: '#16171b',
        paving: '#18191e',
        water: '#1b2b33',
        lawn: '#1b2420',
        contour: 'rgba(176,166,142,.16)',
        road: '#595854',
    }),
    scifi: Object.freeze({
        ...DARK_BASE,
        urban: 1.0,
        bg: '#0e141d',
        paving: '#101722',
        water: '#12293c',
        waterEdge: '#2c6282',
        grid: 'rgba(110,206,240,.06)',
        crosshair: 'rgba(110,206,240,.18)',
        contour: 'rgba(94,186,220,.15)',
        road: '#425368',
        roadCenter: 'rgba(128,224,255,.26)',
        landmarkRing: '#9be4ff',
        landmarkRingOuter: 'rgba(128,224,255,.32)',
        landmarkIcon: '#b8eeff',
        landmarkGlow: 'rgba(112,216,255,.24)',
        compassAccent: '#9be4ff',
    }),
});

const EDITORIAL_THEMES = Object.freeze({
    modern: EDITORIAL_BASE,
    wafu: Object.freeze({
        ...EDITORIAL_BASE,
        urban: 0.68,
        bg: '#eee9df',
        lawn: '#ccd7be',
        water: '#9ebcc7',
        landmarkRingOuter: 'rgba(196,120,118,.48)',
        compassAccent: '#b86e6c',
    }),
    fantasy: Object.freeze({
        ...EDITORIAL_BASE,
        urban: 0.72,
        bg: '#ede5d5',
        paving: '#eae1cf',
        water: '#9db7be',
        lawn: '#ccd3b4',
        contour: 'rgba(148,128,96,.28)',
        footprint: '#dfd5c2',
        footprintDense: '#d7cbb5',
    }),
    ancient: Object.freeze({
        ...EDITORIAL_BASE,
        urban: 0.74,
        bg: '#ece6da',
        paving: '#e9e2d4',
        water: '#9cb5ba',
        lawn: '#c9d2bc',
        contour: 'rgba(136,126,108,.28)',
        landmarkRing: '#35312c',
    }),
    scifi: Object.freeze({
        ...EDITORIAL_BASE,
        urban: 1.0,
        bg: '#e5eaef',
        paving: '#e1e7ed',
        water: '#9cc0d6',
        lawn: '#c3d6cf',
        grid: 'rgba(72,112,146,.11)',
        contour: 'rgba(84,122,152,.22)',
        footprint: '#d4dde6',
        footprintDense: '#c9d4e0',
        landmarkRing: '#22384c',
        landmarkRingOuter: 'rgba(66,144,196,.48)',
        landmarkIcon: '#22384c',
        compassAccent: '#3d86b8',
    }),
});

export const MAP_THEMES = DARK_THEMES;
export const MAP_THEME_VARIANTS = Object.freeze({
    dark: DARK_THEMES,
    editorial: EDITORIAL_THEMES,
    classic: DARK_THEMES,
    bright: EDITORIAL_THEMES,
});

export const MAP_DEFAULT_VARIANT = 'dark';

export function normalizeMapPalette(value) {
    if (value === 'editorial' || value === 'bright') return 'editorial';
    if (value === 'dark' || value === 'classic') return 'dark';
    return 'auto';
}

// 跟随剧情时间自动切换平面款式：清晨与白天（06:00–17:30）用文艺手账，傍晚与夜间用暗夜霜金。
export function resolveTimePalette(time, preference = 'auto') {
    const mode = normalizeMapPalette(preference);
    if (mode !== 'auto') return mode;
    const hour = resolveMapHour(time);
    if (hour === null) return 'dark';
    return hour >= 6 && hour < 17.5 ? 'editorial' : 'dark';
}

export function getMapThemeVariant(name, variant = MAP_DEFAULT_VARIANT) {
    const key = variant === 'editorial' || variant === 'bright' ? 'editorial' : 'dark';
    const set = MAP_THEME_VARIANTS[key] || DARK_THEMES;
    return set[name] || set.modern;
}

export function getMapTheme(name, palette) {
    return getMapThemeVariant(name, palette || MAP_DEFAULT_VARIANT);
}

export function hexToRgb(hex) {
    const value = parseInt(hex.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

// amount > 0 向白色提亮，< 0 按比例压暗。
export function shadeColor(hex, amount) {
    const rgb = hexToRgb(hex).map(c => Math.round(amount >= 0 ? c + (255 - c) * amount : c * (1 + amount)));
    return `rgb(${rgb.join(',')})`;
}
