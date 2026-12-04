import { resolveCharacterKey } from './scene-directives.js';

export const PRECISE_REF_TYPES = Object.freeze(['character', 'character&style', 'style', 'outfit']);
export const PRECISE_REF_MAX_COUNT = 6;
export const PRECISE_REF_DEFAULTS = Object.freeze({
    enabled: false,
    url: '',
    type: 'character',
    strength: 1,
    fidelity: 1,
    preferSameOutfit: false,
    forSprite: true,
    forCg: true,
});

const ALLOWED_TYPES = new Set(PRECISE_REF_TYPES);

export function preciseRefModelFamily(model) {
    const m = String(model || '').trim().toLowerCase();
    if (!m) return '';
    if (m.includes('4-5') || m.includes('4.5')) return 'v4.5';
    if (m.includes('diffusion-5')) return 'v5';
    return '';
}

export function supportsNaiPreciseReference(model) {
    return Boolean(preciseRefModelFamily(model));
}

function clampNum(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Number(Math.min(max, Math.max(min, n)).toFixed(2));
}

export function normalizePreciseRef(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const url = typeof raw.url === 'string' ? raw.url.trim() : '';
    if (!url) return null;
    const rawType = String(raw.type || '').trim();
    const type = ALLOWED_TYPES.has(rawType) ? rawType : PRECISE_REF_DEFAULTS.type;
    return {
        enabled: raw.enabled === true,
        url,
        type,
        strength: clampNum(raw.strength, 0, 5, PRECISE_REF_DEFAULTS.strength),
        fidelity: clampNum(raw.fidelity, 0, 1, PRECISE_REF_DEFAULTS.fidelity),
        preferSameOutfit: raw.preferSameOutfit === true,
        forSprite: raw.forSprite !== false,
        forCg: raw.forCg !== false,
    };
}

export function editCharacterPreciseRef(rawDna, patch) {
    const base = rawDna && typeof rawDna === 'object' && !Array.isArray(rawDna) ? { ...rawDna } : {};
    if (patch === null) {
        delete base.preciseRef;
        return base;
    }
    const current = normalizePreciseRef(base.preciseRef) || { ...PRECISE_REF_DEFAULTS };
    const next = normalizePreciseRef({ ...current, ...(patch && typeof patch === 'object' ? patch : {}) });
    if (next) base.preciseRef = next;
    else delete base.preciseRef;
    return base;
}

export function selectCharacterPreciseRefs(sceneAssets, characterNames, { kind = '', isOutfitChange = false, maxCount = PRECISE_REF_MAX_COUNT } = {}) {
    if (kind !== 'sprite' && kind !== 'cg') return [];
    const assets = sceneAssets && typeof sceneAssets === 'object' ? sceneAssets : {};
    const dnaMap = assets.characterDna && typeof assets.characterDna === 'object' && !Array.isArray(assets.characterDna)
        ? assets.characterDna : {};
    const known = { ...dnaMap, ...assets.characters, ...assets.characterOutfits };
    const aliases = assets.characterAliases || {};
    const seen = new Set();
    const out = [];
    for (const rawName of Array.isArray(characterNames) ? characterNames : []) {
        const clean = String(rawName || '').trim();
        if (!clean) continue;
        const canonical = resolveCharacterKey(known, aliases, clean) || clean;
        if (!canonical || seen.has(canonical)) continue;
        seen.add(canonical);
        const ref = normalizePreciseRef(dnaMap[canonical]?.preciseRef);
        if (!ref || !ref.enabled) continue;
        if (kind === 'sprite' && !ref.forSprite) continue;
        if (kind === 'cg' && !ref.forCg) continue;
        // 换装立绘不能锁定参考图的原衣服。
        const type = isOutfitChange && ref.type === 'outfit' ? 'character' : ref.type;
        const preferSameOutfit = isOutfitChange ? false : ref.preferSameOutfit;
        out.push({
            characterKey: canonical,
            url: ref.url,
            type,
            strength: ref.strength,
            fidelity: ref.fidelity,
            preferSameOutfit,
        });
        if (out.length >= maxCount) break;
    }
    return out;
}
