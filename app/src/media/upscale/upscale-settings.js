import { normalizeUpscaleModelId } from './onnx-model-catalog.js';

export const DEFAULT_UPSCALE_SETTINGS = Object.freeze({
    enabled: false,
    cg: true,
    background: true,
    autoAfterGenerate: true,
    model: 'realesrgan-anime-6b',
    outputScale: '2x',
    tileSize: 'auto',
    mirror: 'auto',
    pcOnly: true,
});

export const UPSCALE_MAX_SOURCE_PIXELS = 1500000;
export const UPSCALE_MAX_SOURCE_EDGE = 1664;
export const UPSCALE_MIN_SOURCE_EDGE = 64;

const VALID_OUTPUT_SCALES = Object.freeze(['2x', 'native']);
const VALID_TILE_SIZES = Object.freeze(['auto', '192', '256', '384']);
const VALID_MIRRORS = Object.freeze(['auto', 'hf-mirror', 'huggingface']);

const bool = (value, fallback) => {
    if (value === true || value === 'true' || value === 1 || value === '1') return true;
    if (value === false || value === 'false' || value === 0 || value === '0') return false;
    return fallback;
};

export function normalizeUpscaleOutputScale(value) {
    const s = String(value || '').trim();
    return VALID_OUTPUT_SCALES.includes(s) ? s : DEFAULT_UPSCALE_SETTINGS.outputScale;
}

export function normalizeUpscaleTileSize(value) {
    const s = String(value || '').trim();
    return VALID_TILE_SIZES.includes(s) ? s : DEFAULT_UPSCALE_SETTINGS.tileSize;
}

export function normalizeUpscaleMirror(value) {
    const s = String(value || '').trim();
    return VALID_MIRRORS.includes(s) ? s : DEFAULT_UPSCALE_SETTINGS.mirror;
}

export function normalizeUpscaleSettings(value) {
    const src = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    return {
        enabled: bool(src.enabled, DEFAULT_UPSCALE_SETTINGS.enabled),
        cg: bool(src.cg, DEFAULT_UPSCALE_SETTINGS.cg),
        background: bool(src.background, DEFAULT_UPSCALE_SETTINGS.background),
        autoAfterGenerate: bool(src.autoAfterGenerate, DEFAULT_UPSCALE_SETTINGS.autoAfterGenerate),
        model: normalizeUpscaleModelId(src.model),
        outputScale: normalizeUpscaleOutputScale(src.outputScale),
        tileSize: normalizeUpscaleTileSize(src.tileSize),
        mirror: normalizeUpscaleMirror(src.mirror),
        pcOnly: bool(src.pcOnly, DEFAULT_UPSCALE_SETTINGS.pcOnly),
    };
}

export function isUpscaleKindEnabled(settings, kind) {
    const s = normalizeUpscaleSettings(settings);
    if (!s.enabled) return false;
    if (kind === 'cg') return s.cg === true;
    if (kind === 'background') return s.background === true;
    return false;
}

export function checkUpscaleEnvironment(settings, context = {}) {
    const s = normalizeUpscaleSettings(settings);
    if (!s.enabled) return { ok: false, reason: 'disabled' };
    if (s.pcOnly) {
        if (context.renderQuality === 'low') return { ok: false, reason: 'low-quality' };
        if (context.readerMode === 'mobile') return { ok: false, reason: 'mobile-mode' };
        const width = Number(context.viewportWidth);
        if (Number.isFinite(width) && width > 0 && width < 900 && context.coarsePointer === true) {
            return { ok: false, reason: 'small-touch-screen' };
        }
        const memory = Number(context.deviceMemory);
        if (Number.isFinite(memory) && memory > 0 && memory <= 4 && context.coarsePointer === true) {
            return { ok: false, reason: 'low-memory-mobile' };
        }
    }
    return { ok: true, reason: 'ok' };
}

export function checkUpscaleDimensions(width, height) {
    const w = Math.round(Number(width) || 0);
    const h = Math.round(Number(height) || 0);
    if (w < UPSCALE_MIN_SOURCE_EDGE || h < UPSCALE_MIN_SOURCE_EDGE) {
        return { ok: false, reason: 'too-small' };
    }
    if (w * h > UPSCALE_MAX_SOURCE_PIXELS || Math.max(w, h) > UPSCALE_MAX_SOURCE_EDGE) {
        return { ok: false, reason: 'already-hd' };
    }
    return { ok: true, reason: 'ok' };
}
