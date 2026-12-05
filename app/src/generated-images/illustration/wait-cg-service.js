// 过场等待CG 服务：按当前角色卡的世界观与已建档角色，在等待回复期间生成轻松可爱的安全向番外图。
// 正文生图（立绘/背景/剧情CG/物品）优先：有正文生图进行时自动让路；支持内置词库与备用模型现编双模式。
import { resolveWorldview } from '../../scene/worldview.js';
import { normalizeCharacterDna, readCharacterDnaView, hasLegacyCharacterIdentity } from '../../scene/character-dna.js';
import {
    OUTFIT_RESET,
    isBuiltinNudeOutfit,
    outfitsOfCharacter,
    resolveWardrobePrompt,
    visibleOutfitsOf,
} from '../../scene/character-outfits.js';
import { readVisibleDefaultOutfit } from '../../scene/character-appearance.js';
import { normalizeAutoIllustrationSettings } from './auto-illustration-settings.js';
import { normalizeWaitCgCardKey } from '../../media/wait-cg-store.js';
import { secondaryLlmText } from '../../host/secondary-llm-result.js';
import { WAIT_CG_SCENES, pickWaitCgScene } from './wait-cg-scenes.js';

export { WAIT_CG_SCENES, pickWaitCgScene };

const CJK_RE = /[㐀-鿿]/;
const PLACEHOLDER_RE = /<<\s*(?:dna|outfit)/i;
const SAFE_POSITIVE_ANCHOR = 'cute, lighthearted, wholesome, slice of life, warm cozy lighting, soft colors, safe';
const SAFE_NEGATIVE_ANCHOR = 'nsfw, nude, explicit, sexual, gore, blood, horror, violent, scary, grotesque, dark gritty, text, watermark';
const WAIT_CG_SIZE = '1216x832';

const WORLDVIEW_LABELS = Object.freeze({
    modern: '现代日常',
    ancient: '古代日常',
    fantasy: '西幻冒险日常',
    magic: '魔法学院日常',
    scifi: '科幻星际日常',
    apocalypse: '末日温馨日常',
    taisho: '大正复古日常',
    horror: '幕后轻松日常',
});

function cleanSubject(text) {
    const raw = String(text || '').trim();
    if (!raw || CJK_RE.test(raw) || PLACEHOLDER_RE.test(raw)) return '';
    return raw.replace(/\s+/g, ' ').replace(/,\s*$/, '');
}

function readCharacterVisual(dna) {
    if (!dna || typeof dna !== 'object') return null;
    if (dna.version === 2) {
        for (const view of ['half_body', 'full_body', 'portrait']) {
            const res = readCharacterDnaView(dna, view, { personality: false });
            if (res && res.ok) {
                const subject = cleanSubject(res.value.subject);
                if (subject) return { subject, negative: cleanSubject(res.value.negative) };
            }
        }
    }
    if (hasLegacyCharacterIdentity(dna)) {
        const d = normalizeCharacterDna(dna);
        const subject = cleanSubject([d.triggerWords, d.identity].map((s) => String(s || '').trim()).filter(Boolean).join(', '));
        if (subject) return { subject, negative: cleanSubject(d.negative) };
    }
    const fallback = cleanSubject(dna.defaultAppearance);
    if (fallback) return { subject: fallback, negative: cleanSubject(dna.negative) };
    return null;
}

function matchDnaKey(dnaMap, aliases, target) {
    const raw = String(target || '').trim();
    if (!raw) return '';
    if (Object.prototype.hasOwnProperty.call(dnaMap, raw)) return raw;
    const lower = raw.toLowerCase();
    const keys = Object.keys(dnaMap);
    const direct = keys.find((key) => key.toLowerCase() === lower);
    if (direct) return direct;
    const aliasMap = aliases && typeof aliases === 'object' ? aliases : {};
    for (const [canonical, list] of Object.entries(aliasMap)) {
        if (!Array.isArray(list)) continue;
        if (list.some((alias) => String(alias || '').trim().toLowerCase() === lower)) {
            if (Object.prototype.hasOwnProperty.call(dnaMap, canonical)) return canonical;
            const ci = keys.find((key) => key.toLowerCase() === canonical.toLowerCase());
            if (ci) return ci;
        }
    }
    return '';
}

function resolveUserCandidate(dnaMap, sceneAssets, userName) {
    const aliases = sceneAssets && sceneAssets.characterAliases;
    const configured = String((sceneAssets && sceneAssets.userCharacter) || '').trim();
    const candidates = [configured, String(userName || '').trim(), 'user', 'User', '主角', '我'].filter(Boolean);
    for (const target of candidates) {
        const key = matchDnaKey(dnaMap, aliases, target);
        if (!key) continue;
        const visual = readCharacterVisual(dnaMap[key]);
        if (visual) return { name: key, isUser: true, fromUserSetting: Boolean(configured && target === configured), ...visual };
    }
    return null;
}

function pickRandom(list, random) {
    if (!list.length) return null;
    return list[Math.floor(random() * list.length)];
}

function isNudeEntry(outfitName, entry) {
    return isBuiltinNudeOutfit(outfitName) || isBuiltinNudeOutfit(entry && entry.wardrobe);
}

function readOutfitPromptText(sceneAssets, entry, outfitName) {
    if (!entry || isNudeEntry(outfitName, entry)) return '';
    const resolved = resolveWardrobePrompt(sceneAssets && sceneAssets.wardrobe, entry, outfitName);
    if (!resolved) return '';
    return cleanSubject(resolved.prompt || resolved.promptHalfBody || '');
}

// 解析角色当前服装的英文生图提示词：
// 1. 当前楼层（或近期楼层）角色正在穿的服装（排除裸体）
// 2. 角色当前可见默认服装（排除裸体）
// 3. 角色衣柜中第一套带有效英文提示词的可见非裸体服装
// 4. 兜底读取角色 DNA 中的 defaultAppearance（且避免与外貌主语重复）
export function resolveCharacterCurrentOutfitPrompt(sceneAssets, characterName, currentOutfits = {}, dna = null, subject = '') {
    const assets = sceneAssets && typeof sceneAssets === 'object' ? sceneAssets : {};
    const name = String(characterName || '').trim();
    if (!name) return '';
    const { key, outfits } = outfitsOfCharacter(assets.characterOutfits, assets.characterAliases, name);
    const charKey = key || name;
    const visible = visibleOutfitsOf(assets, charKey, outfits);
    const outfitMap = currentOutfits && typeof currentOutfits === 'object' ? currentOutfits : {};
    const currentName = String(outfitMap[name] || outfitMap[charKey] || '').trim();
    if (currentName && currentName !== OUTFIT_RESET && Object.prototype.hasOwnProperty.call(visible, currentName)) {
        const text = readOutfitPromptText(assets, visible[currentName], currentName);
        if (text) return text;
    }
    const def = readVisibleDefaultOutfit(assets, charKey);
    if (def && def.ok && def.entry) {
        const text = readOutfitPromptText(assets, def.entry, def.outfitName);
        if (text) return text;
    }
    for (const [outfitName, entry] of Object.entries(visible)) {
        const text = readOutfitPromptText(assets, entry, outfitName);
        if (text) return text;
    }
    const dnaFallback = cleanSubject(dna && dna.defaultAppearance);
    if (dnaFallback && (!subject || !subject.includes(dnaFallback))) return dnaFallback;
    return '';
}

export function pickWaitCgCast({ sceneAssets, presentNames = [], currentOutfits = {}, userName = '', castMode = 'auto', random = Math.random } = {}) {
    const dnaMap = sceneAssets && sceneAssets.characterDna && typeof sceneAssets.characterDna === 'object'
        ? sceneAssets.characterDna
        : {};
    const aliases = sceneAssets && sceneAssets.characterAliases;
    const attachOutfit = (actor) => {
        if (!actor) return null;
        const outfit = resolveCharacterCurrentOutfitPrompt(sceneAssets, actor.name, currentOutfits, dnaMap[actor.name], actor.subject);
        return { ...actor, outfit };
    };
    const user = attachOutfit(resolveUserCandidate(dnaMap, sceneAssets, userName));
    const allChars = [];
    for (const [name, dna] of Object.entries(dnaMap)) {
        if (user && name === user.name) continue;
        const visual = readCharacterVisual(dna);
        if (visual) allChars.push(attachOutfit({ name, isUser: false, ...visual }));
    }
    const presentSet = new Set(
        (Array.isArray(presentNames) ? presentNames : [])
            .map((n) => matchDnaKey(dnaMap, aliases, n) || String(n || '').trim())
            .filter(Boolean)
    );
    const presentChars = allChars.filter((item) => presentSet.has(item.name));
    const otherChars = allChars.filter((item) => !presentSet.has(item.name));
    const pool = presentChars.length ? presentChars : otherChars;

    if (castMode === 'solo') {
        const first = pickRandom(pool, random) || user;
        return first ? [first] : [];
    }
    if (castMode === 'pair') {
        if (user && pool.length) return [user, pickRandom(pool, random)];
        if (pool.length >= 2) {
            const copy = pool.slice();
            const a = copy.splice(Math.floor(random() * copy.length), 1)[0];
            const b = pickRandom(copy, random);
            return [a, b];
        }
        if (pool.length === 1) return [pool[0]];
        return user ? [user] : [];
    }
    // auto：随机 1～2 人；只要角色页面设置了 User 立绘（主角），始终优先包含该主角角色
    const wantTwo = random() < 0.65;
    if (user) {
        if (wantTwo && pool.length) return [user, pickRandom(pool, random)];
        return [user];
    }
    if (wantTwo && pool.length >= 2) {
        const copy = pool.slice();
        const a = copy.splice(Math.floor(random() * copy.length), 1)[0];
        const b = pickRandom(copy, random);
        return [a, b];
    }
    return pool.length ? [pickRandom(pool, random)] : [];
}

export function shouldGenerateWaitCg({ frequency = 2, waitCount = 1, galleryCount = 0, maxCount = 12, force = false } = {}) {
    if (force) return true;
    const freq = Math.round(Number(frequency) || 0);
    if (freq <= 0) return false;
    if (galleryCount <= 0) return true;
    const limit = Math.round(Number(maxCount) || 0);
    if (limit > 0 && galleryCount >= limit) return false;
    const count = Math.max(1, Math.round(Number(waitCount) || 1));
    return (count - 1) % freq === 0;
}

export function normalizeWaitCgSize(value) {
    const raw = String(value || '').trim().replace(/[×*X]/g, 'x').replace(/\s+/g, '');
    const m = raw.match(/^(\d{2,4})x(\d{2,4})$/);
    if (!m) return WAIT_CG_SIZE;
    const w = Math.max(256, Math.min(2048, Number(m[1])));
    const h = Math.max(256, Math.min(2048, Number(m[2])));
    return `${w}x${h}`;
}

export function buildWaitCgPromptSpec({ worldview = 'modern', cast = [], sceneTags = '', size = '' } = {}) {
    const resolvedSize = normalizeWaitCgSize(size);
    const actors = Array.isArray(cast) ? cast.slice(0, 2) : [];
    const countTag = actors.length >= 2 ? '2 characters, cozy interaction' : (actors.length === 1 ? '1 character, solo' : 'cute mascot animals, no humans');
    const baseScene = [SAFE_POSITIVE_ANCHOR, countTag, String(sceneTags || '').trim()].filter(Boolean).join(', ');
    const chars = actors.map((actor, index) => {
        const x = actors.length >= 2 ? (index === 0 ? 0.34 : 0.66) : 0.5;
        return {
            tags: [actor.subject, actor.outfit, 'happy relaxed expression, cute casual pose'].filter(Boolean).join(', '),
            uc: [SAFE_NEGATIVE_ANCHOR, actor.negative].filter(Boolean).join(', '),
            x,
            y: 0.54,
        };
    });
    const caption = {
        v4_prompt: {
            caption: {
                base_caption: baseScene,
                char_captions: chars.map((c) => ({
                    char_caption: c.tags,
                    centers: [{ x: c.x, y: c.y }],
                })),
            },
            use_coords: true,
            use_order: true,
        },
        v4_negative_prompt: {
            caption: {
                base_caption: SAFE_NEGATIVE_ANCHOR,
                char_captions: chars.map((c) => ({
                    char_caption: c.uc,
                    centers: [{ x: c.x, y: c.y }],
                })),
            },
            legacy_uc: false,
        },
    };
    const slot = {
        scene: baseScene,
        sceneUc: SAFE_NEGATIVE_ANCHOR,
        chars,
        transparent: false,
    };
    return { slot, caption, size: resolvedSize, worldview };
}

function sanitizeLlmSceneTags(raw) {
    const stripped = secondaryLlmText(typeof raw === 'string' ? raw : (raw && (raw.text || raw.content || raw.value || '')))
        .replace(/```[\s\S]*?```/g, (m) => m.replace(/```[^\n]*\n?|```/g, ''));
    const lines = stripped
        .split(/\r?\n/)
        .map((line) => line.replace(/^\s*(?:tags?|scene(?:\s+tags?)?|prompt)\s*[:：]\s*/i, '').trim())
        .filter((line) => line && !CJK_RE.test(line));
    const text = lines
        .join(', ')
        .replace(/,\s*,+/g, ', ')
        .replace(/^["'`\s]+|["'`\s]+$/g, '')
        .trim();
    if (!text || text.length < 8 || CJK_RE.test(text) || PLACEHOLDER_RE.test(text)) return '';
    return text.slice(0, 600);
}

export function createWaitCgService(deps = {}) {
    const store = deps.store;
    const getBackend = typeof deps.getBackend === 'function' ? deps.getBackend : () => deps.imageBackend || null;
    const getUnifiedSettings = typeof deps.getUnifiedSettings === 'function' ? deps.getUnifiedSettings : () => ({});
    const requestSecondaryText = typeof deps.requestSecondaryText === 'function' ? deps.requestSecondaryText : null;
    const isStoryBusy = typeof deps.isStoryBusy === 'function' ? deps.isStoryBusy : () => false;
    const random = typeof deps.random === 'function' ? deps.random : Math.random;
    const now = typeof deps.now === 'function' ? deps.now : () => Date.now();
    const newId = typeof deps.newId === 'function'
        ? deps.newId
        : () => `wcg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

    const waitCounters = new Map();
    const recentSceneIds = [];
    let activeAbort = null;

    function bumpWaitCount(cardKey) {
        const key = normalizeWaitCgCardKey(cardKey);
        const next = (waitCounters.get(key) || 0) + 1;
        waitCounters.set(key, next);
        return next;
    }

    function abortPending() {
        if (activeAbort) {
            try { activeAbort.abort(); } catch (_) { /* ignore */ }
            activeAbort = null;
        }
    }

    async function composeSceneTags({ worldview, cast, recentLines, promptMode, llmSettings, signal }) {
        const castCount = Array.isArray(cast) ? cast.length : 0;
        const fallback = pickWaitCgScene(worldview, { castCount, recentIds: recentSceneIds, random });
        recentSceneIds.push(fallback.id);
        if (recentSceneIds.length > 10) recentSceneIds.shift();
        if (promptMode !== 'llm' || !requestSecondaryText) return fallback.tags;
        const llmSource = llmSettings && llmSettings.source === 'openai' ? 'openai' : 'tavern';
        if (llmSource === 'openai') {
            const hasKey = Boolean(String((llmSettings && llmSettings.apiKey) || '').trim());
            const hasUrl = Boolean(String((llmSettings && llmSettings.endpoint) || '').trim());
            if (!hasKey && !hasUrl) return fallback.tags;
        }
        const llmTimeoutMs = Math.max(30000, Math.min(Number(llmSettings && llmSettings.timeoutMs) || 45000, 90000));
        let timer = null;
        try {
            const worldLabel = WORLDVIEW_LABELS[worldview] || '日常';
            const castNames = cast.map((c) => c.name).filter(Boolean).join('、') || '角色';
            const snippet = (Array.isArray(recentLines) ? recentLines : [])
                .slice(0, 3)
                .map((l) => (l && l.who ? `${l.who}：${l.text}` : (l && l.text) || ''))
                .filter(Boolean)
                .join('\n');
            const interactionHint = castCount >= 2 ? 'a sweet cozy two-character interaction' : 'a cute solo relaxing moment';
            const system = 'You write an English Danbooru-style scene tag line for a cute, wholesome, lighthearted, SFW intermission omake illustration. Keep wording completely gender-neutral and orientation-neutral, and do not specify or change characters clothing or outfits. No character appearance descriptions, no markdown, no Chinese, no violent or sexual content. Output one comma-separated English tag line only (20-60 words).';
            const user = `Worldview: ${worldLabel}\nMode: ${interactionHint}\nCharacters: ${castNames}\nRecent dialogue context:\n${snippet || '(casual break)'}\nWrite one cute cozy slice-of-life intermission scene tag line fitting this worldview.`;
            const reqOptions = {
                ...(llmSettings || {}),
                timeoutMs: llmTimeoutMs,
                ...(signal && { signal }),
            };
            const reply = await Promise.race([
                requestSecondaryText({ system, user }, reqOptions),
                new Promise((resolve) => {
                    timer = setTimeout(() => resolve(null), llmTimeoutMs);
                    if (timer && typeof timer.unref === 'function') timer.unref();
                }),
            ]);
            const cleaned = sanitizeLlmSceneTags(reply);
            return cleaned || fallback.tags;
        } catch (_) {
            return fallback.tags;
        } finally {
            if (timer != null) clearTimeout(timer);
        }
    }

    async function list(cardKey) {
        if (!store || typeof store.listByCard !== 'function') return [];
        return store.listByCard(normalizeWaitCgCardKey(cardKey));
    }

    async function toggleFavorite(id, favorite) {
        if (!store || typeof store.setFavorite !== 'function') return { ok: false, reason: 'store-missing' };
        return store.setFavorite(id, favorite);
    }

    async function remove(id) {
        if (!store || typeof store.remove !== 'function') return { ok: false, reason: 'store-missing' };
        return store.remove(id);
    }

    async function generate(context = {}) {
        const backend = getBackend();
        if (!backend) return { ok: false, reason: 'backend-missing' };
        const force = context.force === true;
        // 正文生图优先：非手动触发时若正文正在生图，直接让路改走旧图轮播。
        if (!force && isStoryBusy()) return { ok: false, reason: 'story-image-busy' };
        const desc = typeof backend.describe === 'function' ? backend.describe() : { mode: 'nai', ready: { ok: true } };
        if (desc && desc.ready && desc.ready.ok === false) {
            return { ok: false, reason: 'backend-not-ready', error: desc.ready.error || '' };
        }
        abortPending();
        const controller = new AbortController();
        activeAbort = controller;
        const signal = controller.signal;
        const unified = getUnifiedSettings() || {};
        const bridge = unified.bridge && typeof unified.bridge === 'object' ? unified.bridge : {};
        const auto = normalizeAutoIllustrationSettings(bridge.autoIllustration);
        const sceneAssets = context.sceneAssets || bridge.sceneAssets || {};
        const worldview = resolveWorldview(sceneAssets);
        const cast = pickWaitCgCast({
            sceneAssets,
            presentNames: context.presentNames || [],
            currentOutfits: context.currentOutfits || {},
            userName: context.userName || '',
            castMode: context.castMode || 'auto',
            random,
        });
        const sceneTags = await composeSceneTags({
            worldview,
            cast,
            recentLines: context.recentLines || [],
            promptMode: context.promptMode || 'builtin',
            llmSettings: auto.llm,
            signal,
        });
        if (signal.aborted) return { ok: false, reason: 'aborted' };
        const spec = buildWaitCgPromptSpec({ worldview, cast, sceneTags, size: context.size || auto.assets.waitCgSize });
        const meta = {
            imageKind: 'cg',
            promptKind: 'waitCg',
            size: spec.size,
            signal,
            shouldStart: () => !signal.aborted && (force || !isStoryBusy()),
            description: spec.slot.scene,
        };
        let result;
        try {
            if (desc.mode === 'dbgen' && typeof backend.generateCaption === 'function') {
                result = await backend.generateCaption({ ...meta, caption: spec.caption });
            } else if (typeof backend.generate === 'function') {
                const naiSettings = { ...auto.nai, size: spec.size };
                result = await backend.generate(spec.slot, naiSettings, meta);
            } else {
                result = { ok: false, reason: 'backend-unsupported' };
            }
        } catch (error) {
            result = { ok: false, error: (error && error.message) || String(error) };
        } finally {
            if (activeAbort === controller) activeAbort = null;
        }
        if (signal.aborted) return { ok: false, reason: 'aborted' };
        const dataUrl = result && (result.dataUrl || result.url);
        if (!result || result.ok === false || !dataUrl) {
            return { ok: false, reason: (result && result.reason) || 'generate-failed', error: (result && result.error) || '' };
        }
        const cardKey = normalizeWaitCgCardKey(context.cardKey);
        const record = {
            id: newId(),
            cardKey,
            dataUrl,
            favorite: false,
            worldview,
            createdAt: now(),
        };
        if (store && typeof store.add === 'function') {
            const saved = await store.add(record, { maxCount: context.maxCount });
            if (saved && saved.ok && saved.record) {
                return { ok: true, record: saved.record, evicted: saved.evicted || [] };
            }
        }
        return { ok: true, record, evicted: [] };
    }

    return {
        list,
        generate,
        toggleFavorite,
        remove,
        abortPending,
        bumpWaitCount,
        shouldGenerate: shouldGenerateWaitCg,
    };
}
