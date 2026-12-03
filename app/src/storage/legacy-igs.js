import { recoverSpriteMigration, prepareSpriteMigration, clearSpriteMigration } from './sprite-migration-journal.js';
import { LEGACY_READER_MODE_KEYS } from '../schemas/reader-mode.js';

export const LEGACY_VN_KEYS = Object.freeze({
    bridge: 'igs_bridge_config',
    readerPrefix: 'igs-reader-settings-v9-',
    displayMode: 'igs-display-mode',
});

export const LEGACY_READER_MODES = LEGACY_READER_MODE_KEYS;

export function readLegacyIgsSettings(storageLike, preferredMode) {
    const result = {
        ok: true,
        bridge: {},
        displayMode: '',
        readerMode: 'pc',
        readerSettings: {},
        readerSettingsByMode: {},
    };
    if (!isStorageLike(storageLike)) {
        result.readerMode = resolveLegacyReaderMode(preferredMode, result.displayMode, result.bridge);
        return result;
    }

    const recovered = recoverSpriteMigration(storageLike);
    if (!recovered.ok) return recovered;

    const bridgeRecord = readJsonStorage(storageLike, LEGACY_VN_KEYS.bridge);
    if (!bridgeRecord.ok) return bridgeRecord;
    result.bridge = normalizeLegacyIgsSettings(bridgeRecord.value);

    const displayModeRecord = readStringStorage(storageLike, LEGACY_VN_KEYS.displayMode);
    if (!displayModeRecord.ok) return displayModeRecord;
    result.displayMode = displayModeRecord.value;

    for (const mode of LEGACY_READER_MODES) {
        const record = readJsonStorage(storageLike, `${LEGACY_VN_KEYS.readerPrefix}${mode}`);
        if (!record.ok) return record;
        result.readerSettingsByMode[mode] = normalizeLegacyIgsSettings(record.value);
    }

    result.readerMode = resolveLegacyReaderMode(preferredMode, result.displayMode, result.bridge);
    result.readerSettings = result.readerSettingsByMode[result.readerMode] || {};
    return result;
}

export function writeLegacyIgsSettings(storageLike, nextState = {}, options = {}) {
    if (!isStorageLike(storageLike)) {
        return {
            ok: false,
            reason: 'missing-storage-like',
        };
    }

    const recovered = recoverSpriteMigration(storageLike);
    if (!recovered.ok) return { ...recovered, reason: 'legacy-storage-write-failed' };
    const normalized = normalizeLegacySnapshot(nextState);
    const entries = [
        [LEGACY_VN_KEYS.bridge, JSON.stringify(slimBridgeForStorage(normalized.bridge))],
        [LEGACY_VN_KEYS.displayMode, normalized.displayMode],
        ...LEGACY_READER_MODES.map((mode) => [
            `${LEGACY_VN_KEYS.readerPrefix}${mode}`,
            JSON.stringify(normalized.readerSettingsByMode[mode]),
        ]),
    ];
    const written = [];
    let journaled = false;
    try {
        // Keep the old values for compensation: localStorage has no multi-key transaction.
        const changes = entries.map(([key, value]) => ({ key, value, previous: storageLike.getItem(key) }))
            .filter(({ value, previous }) => previous !== value);
        if (changes.some(({ previous }) => previous == null) && typeof storageLike.removeItem !== 'function') {
            return { ok: false, reason: 'legacy-storage-write-failed', message: 'Storage cannot restore newly created keys', legacy: normalized };
        }
        if (options.migration && changes.length) {
            if (typeof storageLike.removeItem !== 'function') throw new Error('Migration needs reversible storage');
            journaled = true;
            prepareSpriteMigration(storageLike, changes);
        }
        for (const change of changes) {
            written.push(change);
            storageLike.setItem(change.key, change.value);
            if (storageLike.getItem(change.key) !== change.value) throw new Error('Settings write was not retained');
        }
        if (journaled) clearSpriteMigration(storageLike);
        return {
            ok: true,
            legacy: normalized,
        };
    } catch (error) {
        let rollbackFailed = false;
        for (const { key, previous } of written.reverse()) {
            try {
                if (previous == null) storageLike.removeItem(key);
                else storageLike.setItem(key, previous);
                if (storageLike.getItem(key) !== previous) rollbackFailed = true;
            } catch (rollbackError) {
                rollbackFailed = true;
            }
        }
        if (journaled && !rollbackFailed) {
            try { clearSpriteMigration(storageLike); } catch { rollbackFailed = true; }
        }
        return {
            ok: false,
            reason: 'legacy-storage-write-failed',
            message: error instanceof Error ? error.message : String(error),
            ...(rollbackFailed ? { rollbackFailed: true } : {}),
            legacy: normalized,
        };
    }
}

// 不深拷：读路径的入参是刚 JSON.parse 出来的新对象，写路径的入参由调用方交出所有权（bootstrap 已拷好）。
export function normalizeLegacyIgsSettings(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return raw;
}

export function resolveLegacyReaderMode(preferredMode, displayMode, bridgeConfig) {
    const candidates = [
        preferredMode,
        displayMode,
        bridgeConfig && bridgeConfig.openMode,
        'pc',
    ];
    for (const candidate of candidates) {
        if (LEGACY_READER_MODES.includes(candidate)) return candidate;
    }
    return 'pc';
}

function readJsonStorage(storageLike, key) {
    const raw = readStorageValue(storageLike, key);
    if (raw == null || raw === '') {
        return { ok: true, key, value: {} };
    }
    try {
        return { ok: true, key, value: JSON.parse(raw) };
    } catch (error) {
        return {
            ok: false,
            reason: 'invalid-legacy-json',
            key,
            message: error instanceof Error ? error.message : String(error),
        };
    }
}

function readStringStorage(storageLike, key) {
    const raw = readStorageValue(storageLike, key);
    return { ok: true, key, value: raw == null ? '' : String(raw).trim() };
}

function normalizeLegacySnapshot(raw) {
    const bridge = normalizeLegacyIgsSettings(raw.bridge);
    const displayMode = resolveLegacyReaderMode(raw.displayMode, raw.displayMode, bridge);
    const readerMode = resolveLegacyReaderMode(raw.readerMode, displayMode, bridge);
    const readerSettingsByMode = {};

    for (const mode of LEGACY_READER_MODES) {
        const sourceByMode = raw.readerSettingsByMode && raw.readerSettingsByMode[mode];
        const source = mode === readerMode
            ? firstDefined(raw.readerSettings, sourceByMode, {})
            : firstDefined(sourceByMode, {});
        readerSettingsByMode[mode] = normalizeLegacyIgsSettings(source);
    }

    return {
        ok: true,
        bridge,
        displayMode,
        readerMode,
        readerSettings: readerSettingsByMode[readerMode] || {},
        readerSettingsByMode,
    };
}

function readStorageValue(storageLike, key) {
    if (!isStorageLike(storageLike)) return null;
    try {
        return storageLike.getItem(key);
    } catch (error) {
        return null;
    }
}

function isStorageLike(value) {
    return !!value && typeof value.getItem === 'function';
}

function cloneData(value) {
    if (value == null || typeof value !== 'object') return value;
    if (Array.isArray(value)) {
        const len = value.length;
        const out = new Array(len);
        for (let i = 0; i < len; i++) out[i] = cloneData(value[i]);
        return out;
    }
    const out = {};
    for (const key in value) {
        if (Object.prototype.hasOwnProperty.call(value, key)) {
            out[key] = cloneData(value[key]);
        }
    }
    return out;
}

function firstDefined(...values) {
    for (const value of values) {
        if (value !== undefined && value !== null) return value;
    }
    return undefined;
}

// localStorage 容量瘦身：序列化前剥离可重建的大体积字段，运行时内存不受影响。
function slimBridgeForStorage(bridge) {
    if (!bridge || typeof bridge !== 'object') return bridge;
    const sa = bridge.sceneAssets;
    if (!sa || typeof sa !== 'object') return bridge;
    if (sa.spriteMigrationNotesPending) return bridge;
    const gen = sa.generated;
    if (!gen || typeof gen !== 'object') return bridge;
    const { expressionNotes, ...slimGenerated } = gen;
    return {
        ...bridge,
        sceneAssets: {
            ...sa,
            generated: slimGenerated,
        },
    };
}

