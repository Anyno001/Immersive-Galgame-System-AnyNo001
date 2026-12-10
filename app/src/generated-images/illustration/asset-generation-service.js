import { recoverOperation, linkRecoverySignals, recoveryFailureText, RECOVERY_ATTEMPTS } from '../../storage/automatic-recovery.js';
import { requireMediaCache } from '../../media/media-cache-owner.js';
import { createAssetRecordCache } from '../../media/asset-record-cache.js';
import { IMAGE_FIELDS, isImageData } from '../../media/image-identity.js';
import { imageBackendMethod } from '../backend-methods.js';
import { moodPresetTags, resolvePresetGroup } from '../../scene/mood-groups.js';
import { findOpaqueBounds } from '../../media/alpha-matte.js';
import { isImageSeed, resolveImageSeed } from '../image-seed.js';
import { FACE_PRESERVE_TAGS, eyeColorTags, blendFaceInto, buildFaceMask, planFaceCrop } from './face-edit-plan.js';
import { buildCharacterDnaPromptParts, mergePromptTags } from '../../scene/character-dna.js';
import { isConsistencyModelValid, isConsistencyStrengthValid, normalizeConsistencyModel, normalizeConsistencyStrength } from './auto-illustration-settings.js';
import { characterGenerationSeed, sceneGenerationSeed } from '../../scene/generation-seeds.js';

import { numberParagraphs } from './marker-placer.js';
import { MIN_AUTO_IMAGE_BODY_CHARS, floorBodyLength } from './floor-body-length.js';
import { buildAssetPlannerUserPrompt, parseAssetPlan, buildAssetSlot, buildDictionaryAssetItems } from './asset-prompt.js';
import { requestWithSoftRetry, normalizeMatteColor } from './prompt-kit.js';
import { normalizeAutoIllustrationSettings, isStrictBackgroundMatch } from './auto-illustration-settings.js';
import { ASSET_PLANNER_SYSTEM_PROMPT, ASSET_PLANNER_SOFT_SYSTEM_PROMPT } from './asset-prompt.js';
import { cgSizeForMode, cgSizeForFrame, lockedFullscreenSize, passesSizeThrough } from './auto-illustration-service.js';
import { supportsNaiTransparentBackground } from '../request-builders/nai-v4-builder.js';
import { collectAssetNeeds, collectGeneratedImageIds, tempAssetKeyOf, GENERATED_ASSET_URL_PREFIX, generatedAssetIdOf, isGeneratedAssetUrl } from '../../scene/asset-match.js';
import { floorKeyOf } from '../../media/illustration-store.js';
import { GENERATED_IMAGE_SCHEMA_VERSION, isLegacyGeneratedImage, isQuotaError, normalizeGeneratedImageRecord } from '../../media/generated-asset-store.js';
import { checkImageStorageRoom, IMAGE_STORAGE_FULL_MESSAGE, plannedImageCount } from '../../media/image-storage-room.js';
import { buildCharacterAvatarDescription, buildCharacterSpriteDescription, buildDbgenAssetDescription, buildDbgenBackgroundBatchDescription, buildDbgenSpriteBatchDescription, buildExpressionDiffDescription, buildWardrobeClothingDescription, nsfwClothingBoostLine, expressionLookTags, expressionPaintDna, expressionSpritePrompts, splitExpressionWriteBatches, splitWriteBatches, uprightSpriteCaption } from '../dbgen-prompt.js';
import { composeSpriteCaption, hasSpriteDna, spritePromptNeedsWriting } from '../sprite-prompt-composition.js';
import { normalizeStoredPrompt, promptFromCaption, promptProvenance, storedPromptFromResult } from '../generation-prompt.js';
import { promptTimeBucket, sceneVariantCaption, sceneVariantTags } from '../scene-variant-tags.js';
import { sceneTimeBucket } from '../../scene/time-bucket.js';
import { extractSceneDirectives, resolveCharacterKey } from '../../scene/scene-directives.js';
import { visibleDirectiveSource } from '../../scene/message-source.js';
import { createOutfitResolver, isValidOutfitName, isBuiltinNudeOutfit } from '../../scene/character-outfits.js';
import { prepareCharacterDnaSave } from '../../scene/character-dna-preparation.js';
import { normalizeCharacterDna, isCharacterDnaEmpty, resolveCharacterDna, CHARACTER_DNA_REQUIRED_VIEWS } from '../../scene/character-dna.js';
import { buildCharacterContext, spriteAdoptionEvidence } from '../../scene/character-identity.js';
import { outfitAdoptionEvidence } from '../../scene/outfit-identity.js';
import { prepareCharacterCaption } from '../character-caption.js';
import { BUILTIN_PROMPTS } from '../prompt-registry.js';
import { spriteSchemeOf, spriteUserPrompts, expressionFragmentDescription } from '../prompt-scheme.js';
import { writeTemplateCaptionsWithLlm } from './caption-writer.js';
import { creatureOf, creatureFraming, creatureCanvasSize, creatureMoodLabels, creatureNeedsReference } from '../../scene/creature-profile.js';
import { creatureHintsOf, knownCharacterNames } from '../../scene/creature-registry.js';
import { fuzzyPortraitNames } from '../../scene/creature-battle.js';
import { combatPrewarmTargets } from '../../scene/combat-prewarm.js';
import { CREATURE_FORM_JUDGE_RULE, creatureFormJudgeDescription, parseCreatureFormJudgement } from '../prompt-tasks/creature.js';
import { creatureFixedPrompts, creaturePaintMeta } from '../creature-sprite.js';
import { creatureSpriteBatchDescription, creatureSingleSpriteDescription, creatureExpressionDescription, creatureAssetDescription } from '../prompt-tasks/creature.js';
import { DNA_WEIGHT_RULE } from '../prompt-tasks/common.js';
import { usesCharacterTemplates, characterPromptTask, singleCharacterContext, preflightCharacterTask, savedExpressionTemplate, characterTemplateInput, characterPromptRecovery, bindAutoSpriteOutfitNames, checkSpriteRecoveryBinding } from './character-prompt-task.js';
import { inheritImageTaskLease, imageTaskState, bindImageTaskTarget, markUrgentImageSignal } from '../image-task-runtime.js';
import { cgCharacterState } from './cg-character-bindings.js';
import { externalPromptDescription } from '../external-prompt-reference.js';
import { createExternalSpriteDnaPreparation } from './external-sprite-dna.js';

export const GENERATED_ASSET_UPDATED_EVENT = 'igs:generated-asset-updated';
const THUMB_RETRY_LIMIT = 3;
const THUMB_RETRY_MS = 3000;
const AVATAR_SIZE = '1024x1024';
// 头像按圆形裁切：只到头、颈、肩，脸占画面大半；胸以下一律进负面。
const AVATAR_POSITIVE = BUILTIN_PROMPTS.avatar.positive;
const AVATAR_NEGATIVE = BUILTIN_PROMPTS.avatar.negative;

function assetCharacterContext(needs, assets) {
    const characters = new Map();
    for (const need of needs) {
        if (need.type !== 'sprite') continue;
        const [character] = buildCharacterContext([need.name], assets);
        if (!character) continue;
        if (isValidOutfitName(need.outfitName)) character.outfit = { name: need.outfitName,
            description: character.outfits.find(outfit => outfit.name === need.outfitName)?.description || '' };
        characters.set(character.characterKey, character);
    }
    return [...characters.values()];
}
// review：等待楼层结束时让用户处理；chat：用户选择仅本聊天使用；
// library：已加入素材库（由生成区条目接管）；discarded：丢弃。
const ACTIVE_TEMP_STATUSES = new Set(['review', 'chat']);
// 清晨、黄昏、夜晚算非白天；认不出的时间不动，保持原来的直接生成。
const isOffDayTime = (time) => { const bucket = sceneTimeBucket(time); return Boolean(bucket) && bucket !== '白天'; };
const staleSprite = guard => ({ ok: false, reason: 'stale-target', stopGeneration: true,
    error: `${guard?.failureReason?.() || '立绘生成目标已失效'}，已停止立绘生成` });

const secs = ms => `${(Math.max(0, ms) / 1000).toFixed(1)}s`;

function randomSeed() {
    return Math.floor(Math.random() * 4294967295);
}

function toReadableText(raw) {
    return numberParagraphs(raw).paragraphs.map((p) => p.text).join('\n');
}

// 按既有别名归约为立绘需求挂上主名 DNA；空 DNA 不挂，保持无 DNA 时的旧行为。
export function attachCharacterDna(needs, sceneAssets) {
    const dnaMap = sceneAssets && sceneAssets.characterDna;
    if (!dnaMap || typeof dnaMap !== 'object' || Array.isArray(dnaMap)) return needs;
    const canonical = (name) => resolveCharacterKey(sceneAssets.characters || {}, sceneAssets.characterAliases || {}, name) || '';
    for (const need of needs) {
        if (!need || need.type !== 'sprite') continue;
        const hit = resolveCharacterDna(dnaMap, need.name, canonical);
        if (hit && (!isCharacterDnaEmpty(hit.dna) || hit.dna.identityInitialized === true)) need.dna = hit.dna;
    }
    return needs;
}

export function createAssetGenerationService(deps) {
    const { messageHost, llm, nai, store, getSettings, getPromptScheme, events } = deps;
    const writePrompt = imageBackendMethod(nai, 'writePrompt');
    const generateCaption = imageBackendMethod(nai, 'generateCaption');
    const emotionPaint = imageBackendMethod(nai, 'emotion');
    const faceEditPaint = imageBackendMethod(nai, 'edit');
    const describeTask = signal => nai?.describe?.(imageTaskState({ signal })?.config, { signal }) || { via: 'nai', ready: { ok: true } };
    const taskBackend = signal => ({ describe: () => describeTask(signal) });
    const externalSource = signal => ['dbgen', 'extension', 'baibai'].includes(describeTask(signal).mode);

    const matte = deps.matte || (async (dataUrl) => dataUrl);
    const now = deps.now || (() => new Date().toISOString());
    const minBodyChars = Number.isFinite(Number(deps.minBodyChars)) ? Number(deps.minBodyChars) : MIN_AUTO_IMAGE_BODY_CHARS;
    const sourceFilter = typeof deps.getSourceFilter === 'function' ? deps.getSourceFilter : () => undefined;
    const report = deps.report || (() => {});
    const newId = deps.newId || (() => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`);
    const locks = new Map();
    // 本聊天内已判定为人类的战斗对手：不再自动建档，避免每楼重复判定。
    const judgedHuman = new Set();
    // 开战立绘预热：已认领的战斗对手交预热建档出图（楼层补全跳过）；已发过的名字不再重发。
    const prewarmClaims = new Set(), prewarmTried = new Map(), prewarmRunning = new Set(), prewarmNoted = new Set();
    const PREWARM_MAX_TRIES = 3;
    const runningFloors = new Map(), pendingFloors = new Map();
    // 同一地点的白天底图只画一次：跨楼并发时后到的等先到的画完再取。
    const dayBasePending = new Map();
    const cache = requireMediaCache(deps.mediaCache, 'asset-generation', deps.thumbStore?.mediaCache);
    const pendingImages = new Set();
    const imageTickets = new Map();
    const failedImages = cache.auxiliary.createMap('asset-image-failures');
    const thumbStore = deps.thumbStore || null;
    const makeThumb = typeof deps.makeThumb === 'function' ? deps.makeThumb : null;
    const smallThumbs = Boolean(thumbStore && makeThumb);
    const pendingThumbs = new Set();
    const thumbRetries = new Map(), thumbRetryTimers = new Set();
    const imageKey = id => `asset:${id}`;
    const thumbKey = id => `thumb:asset:${id}`;
    let tempCursor = {}, retryTarget = null;
    const tempCache = createAssetRecordCache({ store, mediaCache: cache, owner: 'asset-records',
        onChanged: chatId => emit({ chatId, reason: 'hydrated' }),
        onClear: () => { pendingImages.clear(); failedImages.clear(); pendingThumbs.clear(); thumbRetries.clear(); tempCursor = {}; },
        onError: () => report('info', '素材记录正在自动恢复，完成后继续原操作。'),
        pendingCount: () => pendingImages.size + pendingThumbs.size,
    });
    let offRendered = null;
    let offOnline = null, imageRecoveryTimer = null;
    let stopped = false;
    let recoveryController = new AbortController();
    let preparing = null, prepared = false;

    function ready() {
        if (stopped) return Promise.reject(new Error('media-stopped'));
        if (prepared) return Promise.resolve();
        if (!preparing) preparing = Promise.resolve().then(() => store.restore?.()).then(() => {
            if (stopped) throw new Error('media-stopped');
            prepared = true;
        }).finally(() => { preparing = null; });
        return preparing;
    }
    // 本机已有记录时先用它显示，记录恢复（全表扫描 + 拉网络备份）放后台，不让每次打开的第一张图都等它。
    async function displayRecord(id, onEarly) {
        if (!prepared && !stopped && typeof store.peekImageRecord === 'function') {
            const local = await store.peekImageRecord(id).catch(() => null);
            if (local) { onEarly?.(); void ready().catch(() => {}); return local; }
        }
        await ready().catch(error => { if (stopped || typeof store.getImageRecord !== 'function') throw error; });
        return typeof store.getImageRecord === 'function' ? store.getImageRecord(id) : null;
    }
    // extra.display：只要显示地址（blob:）不转 base64；extra.ticket：下载优先级，可事后提升。
    async function displayImage(id, record, extra = {}) {
        const options = { fields: ['dataUrl'], strictRead: true, ...extra };
        return store.hydrateImage && record ? store.hydrateImage(record, options) : store.getImage(id, options);
    }

    // 当前生效的生图方案：任务冻结的预设优先，数据库生图等不冻结预设的任务取实时当前预设。
    const schemeFor = signal => {
        const frozen = imageTaskState({ signal })?.promptPreset;
        return frozen ? spriteSchemeOf(frozen.data) : (getPromptScheme ? getPromptScheme() : spriteSchemeOf(null));
    };
    const readSettings = signal => {
        const live = getSettings ? getSettings() || {} : {};
        const captured = imageTaskState({ signal })?.config;
        const raw = captured ? { ...live, imageApi: captured.imageApi, autoIllustration: captured.autoIllustration } : live;
        const imageApi = raw.imageApi && typeof raw.imageApi === 'object' ? raw.imageApi : {};
        return {
            auto: normalizeAutoIllustrationSettings(raw.autoIllustration),
            strict: isStrictBackgroundMatch(raw.autoIllustration),
            sceneAssets: raw.sceneAssets && typeof raw.sceneAssets === 'object' ? raw.sceneAssets : {},
            // 没写过这个开关时沿用旧行为：数据库生图的立绘打开透明底。
            dbgenSpriteTransparent: imageApi.dbgenSpriteTransparent !== false,
            naiSpriteTransparent: imageApi.naiSpriteTransparent !== false,
            matteColor: normalizeMatteColor(imageApi.spriteMatteColor),
            externalSpriteDna: imageApi.externalSpriteDna === true,
            promptScheme: schemeFor(signal),
            imageApi,
            ...(signal && { taskSignal: signal }),
            spriteModel: String(imageApi.spriteModel || '').trim(),
        };
    };

    const prepareExternalSpriteDna = createExternalSpriteDnaPreparation({ llm, readSettings,
        isExternal: externalSource, isBuiltin: signal => describeTask(signal).mode === 'nai', isStopped: () => stopped, readChat: () => messageHost.getChatId(),
        captureTarget: deps.captureCharacterDnaTarget,
        captureCombatInit: deps.captureCombatInit,
        readLore: names => typeof messageHost.readCharacterLore === 'function'
            ? messageHost.readCharacterLore(names, { includeWorldInfo: typeof llm?.prepareImagePrompt !== 'function' }) : [],
    });
    async function withExternalSpriteDna(request = {}, generate) {
        const prepared = await prepareExternalSpriteDna(request);
        if (!prepared.ok) return prepared;
        return generate({ ...request, dna: prepared.dna, shouldStart: prepared.shouldStart });
    }

    function spriteTransparent(s = readSettings()) {
        const via = describeTask(s.taskSignal).via;
        if (via === 'dbgen') return s.dbgenSpriteTransparent;
        if (via === 'nai') return s.naiSpriteTransparent
            && supportsNaiTransparentBackground(s.spriteModel || s.auto.nai.model);
        return false;
    }

    const builtinSeeds = signal => describeTask(signal).mode === 'nai' || describeTask(signal).via === 'nai';
    // 调用方显式给种子（手动重画/差分）优先；只有自动出图才沿用登记的角色种子。
    const spriteSeed = (name, given, signal) => resolveImageSeed(isImageSeed(given) ? given
        : builtinSeeds(signal) ? characterGenerationSeed(readSettings(signal).sceneAssets, name) : undefined);
    const backgroundSeed = async (name, imageId, signal) => {
        const saved = builtinSeeds(signal) ? sceneGenerationSeed(readSettings(signal).sceneAssets, name) : undefined;
        if (isImageSeed(saved)) return saved;
        const original = builtinSeeds(signal) && imageId ? await store.getImage(imageId) : null;
        return resolveImageSeed(original?.seed);
    };

    // 场景背景和剧情 CG 用同一套尺寸。全屏若已锚定，沿用记下的出图尺寸；否则按窗口实际比例。
    const backgroundSize = (s) => {
        const mode = typeof deps.getReaderMode === 'function' ? deps.getReaderMode() : 'pc';
        const locked = mode === 'fullscreen' ? lockedFullscreenSize(s.auto.assets) : '';
        if (locked) return locked;
        const live = typeof deps.getViewport === 'function' ? deps.getViewport() : null;
        return (passesSizeThrough(nai, s.taskSignal) ? cgSizeForFrame : cgSizeForMode)(
            s.auto.assets.backgroundSize,
            mode,
            live,
        );
    };

    function emit(detail) {
        if (stopped) return;
        if (events && typeof events.emit === 'function') events.emit(GENERATED_ASSET_UPDATED_EVENT, detail);
    }

    function invalidateThumb(id) {
        void cache.drop(thumbKey(id)).catch(() => {});
        if (smallThumbs) void thumbStore.remove([id]).catch(() => {});
    }
    function forgetImage(id) { failedImages.delete(id); cache.forget(imageKey(id)); }
    function rememberImage(id, dataUrl) { if (!stopped) { failedImages.delete(id); cache.forget(imageKey(id)); cache.remember(imageKey(id), dataUrl); } }
    function imageFailure(url) {
        if (!isGeneratedAssetUrl(url)) return null;
        const id = generatedAssetIdOf(url);
        if (cache.peek(imageKey(id))) { failedImages.delete(id); return null; }
        const failure = failedImages.get(id);
        if (failure && failure.token !== cache.token(imageKey(id))) { failedImages.delete(id); return null; }
        return failure?.retryReady ? null : failure || null;
    }
    const isMissingImage = url => imageFailure(url)?.missing === true;
    const hasMissingImages = () => [...failedImages.values()].some(value => value.missing);
    const isUnavailableImage = url => Boolean(imageFailure(url));
    const hasUnavailableImages = () => failedImages.size > 0;
    function noteImageFailure(id, error) {
        const missing = ['image-file-not-found', 'image-empty'].includes(error.message);
        const previous = failedImages.get(id), token = cache.token(imageKey(id));
        const existed = Boolean(previous);
        const attempts = error?.result?.recoveryStopped ? RECOVERY_ATTEMPTS
            : previous?.token === token ? (previous.attempts || 0) + 1 : 1;
        failedImages.set(id, { missing, reason: error.message || 'image-read-failed', token, attempts, retryReady: false });
        if (!existed) emit({ imageId: id, reason: missing ? 'image-lost' : 'image-unavailable' });
        if (!missing && attempts < RECOVERY_ATTEMPTS && !imageRecoveryTimer) {
            imageRecoveryTimer = setTimeout(() => { imageRecoveryTimer = null; retryImageReads(false); }, 1000);
            imageRecoveryTimer?.unref?.();
        }
    }
    function retryImageReads(reconnected = true) {
        if (stopped || !failedImages.size) return;
        let ready = false;
        for (const [id, failure] of [...failedImages]) {
            if (failure.missing || (!reconnected && failure.attempts >= RECOVERY_ATTEMPTS)) continue;
            failedImages.set(id, { ...failure, ...(reconnected && { attempts: 0 }), retryReady: true });
            ready = true;
        }
        if (ready) emit({ reason: 'image-retry-ready' });
    }

    async function persistTempRecord(record) {
        const old = await recoverOperation(() => store.getAsset(record.key), { repeatable: 'read', signal: recoveryController.signal, isActive: () => !stopped });
        if (stopped) return;
        // 重试失败只报告本次错误，不能撤销已生成或并发写入的成功素材。
        if (record.status === 'failed' && old?.imageId
            && (ACTIVE_TEMP_STATUSES.has(old.status) || old.status === 'library')) return;
        const saved = await recoverOperation(() => store.putAsset(record), { repeatable: 'save', signal: recoveryController.signal, isActive: () => !stopped });
        if (saved?.cancelled || stopped) return;
        tempCache.remember(record);
        if (old?.imageId && old.imageId !== record.imageId) await deleteImagesImpl([old.imageId]);
    }

    function currentChat() {
        const chatId = messageHost.getChatId();
        if (!stopped) tempCache.use(chatId);
        return chatId;
    }
    function tempUrl(record) {
        return record && ACTIVE_TEMP_STATUSES.has(record.status) && record.imageId
            ? `${GENERATED_ASSET_URL_PREFIX}${record.imageId}` : '';
    }
    function tempBackground(scene, time) {
        if (stopped) return '';
        const chatId = currentChat();
        if (!chatId) return '';
        const exact = tempCache.peek(chatId, tempAssetKeyOf(chatId, { type: 'background', name: scene, time }));
        if (tempUrl(exact)) return tempUrl(exact);
        const fallback = tempCache.peekQuery({ chatId, types: ['background'], name: scene, statuses: [...ACTIVE_TEMP_STATUSES], requireImage: true, limit: 1 });
        return tempUrl(fallback?.records[0]);
    }
    function tempSceneTime(scene, time) {
        if (stopped) return null;
        const chatId = currentChat();
        if (!chatId) return null;
        const record = tempCache.peek(chatId, tempAssetKeyOf(chatId, { type: 'background', name: scene, time }));
        return record ? { url: tempUrl(record), status: record.status, skipReason: record.skipReason, floorKey: record.floorKey } : null;
    }

    function currentTempRecords() {
        const chatId = currentChat();
        return new Map([...tempCache.values()].filter(record => record.chatId === chatId).map(record => [record.key, record]));
    }

    function tempSpriteForOutfit(name, outfit) {
        const match = tempSpriteRecord(name), record = match?.record;
        return record?.characterKey === match?.characterKey && record?.outfitName === outfit ? tempUrl(record) : '';
    }

    function imageAvailability(url) {
        const id = generatedAssetIdOf(url);
        if (!id) return { status: 'unverified' };
        if (cache.peek(imageKey(id))) return { status: 'available' };
        const failure = imageFailure(url);
        return { status: failure ? (failure.missing ? 'missing' : 'read-error') : pendingImages.has(id) ? 'loading' : 'unverified' };
    }
    const retryImageRead = url => { failedImages.delete(generatedAssetIdOf(url)); return resolveUrl(url); };
    const clearImageReadFailures = () => failedImages.clear();

    function tempSpriteRecord(name) {
        const assets = readSettings().sceneAssets;
        const keyOf = value => buildCharacterContext([value], assets)[0]?.characterKey;
        const key = keyOf(name);
        if (!key) return null;
        const matches = [...currentTempRecords().values()].filter(record => record.type === 'sprite'
            && tempUrl(record) && keyOf(record.name) === key);
        // 历史别名记录只在唯一绑定时复用，不按 Map 顺序猜候选。
        return matches.length === 1 ? { record: matches[0], characterKey: key } : null;
    }

    function tempSprite(name) {
        if (stopped) return '';
        const chatId = currentChat();
        return chatId ? tempUrl(tempCache.peek(chatId, tempAssetKeyOf(chatId, { type: 'sprite', name }))) : '';
    }
    function tempSpriteTags() {
        if (stopped) return {};
        const chatId = currentChat(), out = {};
        for (const record of tempCache.values()) {
            if (record.type !== 'sprite' || !tempUrl(record)) continue;
            const loaded = tempCache.peek(chatId, record.key);
            if (loaded?.tags) out[record.name] = String(loaded.tags);
        }
        return out;
    }

    // options.priority === 'low'：整楼预热，排在当前页要显示的图之后；同一张图后来被当前页要，会提升。
    function resolveUrl(url, options) {
        if (!isGeneratedAssetUrl(url)) return String(url || '');
        if (stopped) return '';
        const id = generatedAssetIdOf(url), key = imageKey(id), hit = cache.peek(key);
        if (hit) { failedImages.delete(id); return hit; }
        const low = options?.priority === 'low';
        if (pendingImages.has(id) && !low) { const waiting = imageTickets.get(id); if (waiting && !waiting.high) { waiting.high = true; waiting.boost?.(); } }
        if (!pendingImages.has(id) && !imageFailure(url)) {
            pendingImages.add(id);
            const ticket = { high: !low, boost: null };
            imageTickets.set(id, ticket);
            const generation = tempCache.epoch();
            let stamp = null, early = false;
            // 恢复记录会失效旧像素引用，必须先完成恢复再取得读图 token；先用本机记录读的，读完若被恢复作废就通知重读一次。
            displayRecord(id, () => { early = true; }).then(async record => {
                if (stopped || tempCache.epoch() !== generation) return;
                stamp = cache.token(key);
                const value = await cache.load(key, async () => {
                    let value = (await displayImage(id, record, { display: true, ticket }))?.dataUrl || '';
                    // 显示地址对应的内存条目若已被淘汰，objectURL 已失效，退回完整 dataUrl。
                    if (/^blob:/i.test(value) && !cache.sourceId(value)) value = (await displayImage(id, record))?.dataUrl || '';
                    if (!value) throw new Error('image-empty');
                    return value;
                }, { persist: false, timeoutMs: 0 });
                if (tempCache.epoch() !== generation) return;
                if (cache.token(key) !== stamp) { if (early) emit({ imageId: id, reason: 'image-loaded' }); return; }
                if (value) failedImages.delete(id);
                if (cache.peek(key)) emit({ imageId: id, reason: 'image-loaded' });
            })
                .catch(error => {
                    // 预热（低优先级）一直被当前页插队而排队超时，不算读图失败，翻到那页时再读。
                    if (!ticket.high && error.message === 'image-load-timeout') return;
                    if (!stopped && tempCache.epoch() === generation && (stamp == null || cache.token(key) === stamp || error.message === 'image-load-timeout')) noteImageFailure(id, error);
                }).finally(() => { if (imageTickets.get(id) === ticket) imageTickets.delete(id); if (tempCache.epoch() === generation) pendingImages.delete(id); });
        }
        return '';
    }

    async function loadSmallThumb(id) {
        const generation = tempCache.epoch();
        const cached = cache.peek(imageKey(id));
        const release = cached ? cache.pin(imageKey(id)) : () => {};
        try {
            const record = cached ? null : await displayRecord(id);
            if (stopped || tempCache.epoch() !== generation) return;
            const key = thumbKey(id), stamp = cache.token(key);
            const value = await cache.load(key, async () => {
                let dataUrl = await thumbStore.get(id).catch(() => '');
                if (dataUrl) return dataUrl;
                const full = cached || (await displayImage(id, record))?.dataUrl || '';
                if (!full) throw new Error('image-empty');
                if (!stopped && tempCache.epoch() === generation) failedImages.delete(id);
                const small = await Promise.resolve().then(() => makeThumb(full)).catch(() => '');
                if (small && cache.token(key) === stamp) await thumbStore.put(id, small, stamp);
                return small || full;
            }, { timeoutMs: 0 });
            if (value && tempCache.epoch() === generation && cache.token(key) === stamp && cache.peek(key)) emit({ imageId: id, reason: 'image-loaded' });
        } finally { release(); }
    }

    function requestThumb(id) {
        if (stopped || pendingThumbs.has(id)) return;
        pendingThumbs.add(id);
        const generation = tempCache.epoch();
        loadSmallThumb(id).then(() => thumbRetries.delete(id), error => noteThumbFailure(id, error, generation))
            .finally(() => { if (tempCache.epoch() === generation) pendingThumbs.delete(id); });
    }

    // 文件确实没了按缺图记（发 image-lost，设置页随之重画）；网络、超时隔几秒自己重读，读到照常发 image-loaded。
    function noteThumbFailure(id, error, generation) {
        if (stopped || tempCache.epoch() !== generation || /abort/i.test(error?.message || '')) return;
        if (['image-file-not-found', 'image-empty'].includes(error?.message)) { thumbRetries.delete(id); noteImageFailure(id, error); return; }
        const attempts = (thumbRetries.get(id) || 0) + 1;
        if (attempts > THUMB_RETRY_LIMIT) { thumbRetries.delete(id); return; }
        thumbRetries.set(id, attempts);
        const timer = setTimeout(() => { thumbRetryTimers.delete(timer); requestThumb(id); }, THUMB_RETRY_MS * attempts);
        timer?.unref?.();
        thumbRetryTimers.add(timer);
    }

    function thumbSourceId(url) {
        const key = cache.sourceId(String(url || ''));
        return key.startsWith('thumb:asset:') ? key.slice(12) : key.startsWith('asset:') ? key.slice(6) : '';
    }

    function resolveThumbUrl(url) {
        if (!isGeneratedAssetUrl(url) || !smallThumbs) return resolveUrl(url);
        const id = generatedAssetIdOf(url), ready = cache.peek(thumbKey(id));
        if (ready) return ready;
        if (!imageFailure(url)?.missing) requestThumb(id);
        return '';
    }

    // 本楼匹配的临时工作区，不依赖缓存是否接纳记录；完成后释放。
    function matchContext(s, floor, numbered, manual) {
        const chatId = floor.chatId;
        const exact = new Map(), backgrounds = new Map(), requests = new Map();
        const assertChat = () => { if (stopped || messageHost.getChatId() !== chatId) throw Object.assign(new Error('media-metadata-stale'), { code: 'media-metadata-stale' }); };
        const recordOf = (type, name, time = '') => {
            const key = tempAssetKeyOf(chatId, { type, name, time });
            if (!exact.has(key)) requests.set(`r:${key}`, async () => { assertChat(); exact.set(key, await tempCache.read(chatId, key)); });
            return exact.get(key);
        };
        const match = { sceneAssets: s.sceneAssets, generatedAssets: s.sceneAssets.generated, strict: s.strict, retryFailedVariants: manual, floorKey: floorKeyOf(floor),
            tempSprite: name => tempUrl(recordOf('sprite', name)),
            tempSceneTime(scene, time) { const record = recordOf('background', scene, time); return record ? { url: tempUrl(record), status: record.status, skipReason: record.skipReason, floorKey: record.floorKey } : null; },
            tempBackground(scene, time) {
                const hit = tempUrl(recordOf('background', scene, time));
                if (hit) return hit;
                if (!backgrounds.has(scene)) requests.set(`b:${scene}`, async () => {
                    assertChat();
                    const page = await tempCache.query({ chatId, types: ['background'], name: scene, statuses: [...ACTIVE_TEMP_STATUSES], requireImage: true, limit: 1 }, { fresh: true });
                    backgrounds.set(scene, page.records[0] || null);
                });
                return tempUrl(backgrounds.get(scene));
            },
            async hydrate() {
                for (;;) {
                    if (s.auto.assets.backgroundEnabled) collectAssetNeeds({ scenes: numbered.scenes }, match, { background: true });
                    if (s.auto.assets.spriteEnabled) collectAssetNeeds({ characters: numbered.characters }, match, { sprite: true });
                    if (!requests.size) return;
                    const tasks = [...requests.values()]; requests.clear();
                    // 顺序查询，避免长楼层同时打开无限个读库事务。
                    for (const read of tasks) await read();
                }
            },
        };
        return match;
    }

    // 立绘图片记录 schema v2：保存不可变原图、当前透明结果、遮罩与 revision；dataUrl 仍是旧消费者读取的透明结果。
    async function buildSpriteImageRecord(imageId, originalDataUrl, transparent, createdAt) {
        const raw = await matte(originalDataUrl, { alreadyTransparent: transparent, detailed: true });
        // 兼容旧注入：matte 只返回字符串时按旧契约处理，没有遮罩。
        const result = typeof raw === 'string'
            ? { dataUrl: raw, alphaMaskDataUrl: '' }
            : (raw && typeof raw === 'object' ? raw : { dataUrl: originalDataUrl, alphaMaskDataUrl: '' });
        return {
            schemaVersion: GENERATED_IMAGE_SCHEMA_VERSION,
            id: imageId,
            type: 'sprite',
            originalDataUrl,
            workingDataUrl: '',
            dataUrl: typeof result.dataUrl === 'string' && result.dataUrl ? result.dataUrl : originalDataUrl,
            alphaMaskDataUrl: typeof result.alphaMaskDataUrl === 'string' ? result.alphaMaskDataUrl : '',
            // 自动抠图的裁边偏移：编辑器据此把原图对齐到遮罩坐标；没有时为 null。
            matteCrop: result.diagnostics && result.diagnostics.crop ? { ...result.diagnostics.crop } : null,
            revision: 1,
            createdAt,
            updatedAt: createdAt,
        };
    }

    // 完整图片记录始终保留；保存暂时失败时续写同一记录，不删原图或遮罩。
    async function persistGeneratedImage(image) {
        const saved = await recoverOperation(() => store.putImage(image), { repeatable: 'save', signal: recoveryController.signal, isActive: () => !stopped });
        return saved?.cancelled || saved?.ok === false ? saved : { ok: true, ...(saved?.timing && { timing: saved.timing }) };
    }

    async function generateItem(item, s, floor, floorKey) {
        const isSprite = item.need.type === 'sprite';
        const spriteGuard = s.spriteShouldStart?.forCharacter?.(item.need.name) || s.spriteShouldStart;
        // 智绘姬 / 柏宝绘出图不保证透明底：走它们时按浅灰底模板出图并抠图，不信任 NAI 模型的原生透明能力。
        // NAI 与 DBG 分别读取自己的开关；原生透明能力仍由实际模型约束。
        const plannedVia = describeTask(s.taskSignal).via;
        const transparent = isSprite && spriteTransparent(s);
        const slot = inheritImageTaskLease(item, buildAssetSlot(externalSource(s.taskSignal)
            ? { ...item, need: { ...item.need, dna: undefined } } : item, {
            transparent,
            whiteBackground: isSprite && (plannedVia === 'nai' || plannedVia === 'dbgen') && !transparent,
            matteColor: s.matteColor,
            templates: s.auto.assets.templates,
            positiveContext: s.auto.nai.artistPrefix,
            scheme: s.promptScheme,
        }));
        const itemCreature = isSprite ? creatureOf(item.need.dna) : null;
        const size = itemCreature ? creatureCanvasSize(itemCreature, s.auto.assets.spriteSize)
            : isSprite ? s.auto.assets.spriteSize : backgroundSize(s);
        const seed = isSprite ? spriteSeed(item.need.name, undefined, s.taskSignal) : await backgroundSeed(item.need.name, undefined, s.taskSignal);
        // 数据库生图：描述只说明画什么。正负模板随 userPrompts 传出，出图前合并进最终 caption。
        const userPrompts = { positive: slot.scene, negative: slot.sceneUc };
        const characterContext = isSprite ? assetCharacterContext([item.need], s.sceneAssets) : undefined;
        const outfitName = isSprite && isValidOutfitName(item.need.outfitName) ? item.need.outfitName : '';
        const autoSpriteOutfitNames = outfitName && characterContext.length === 1
            ? [{ slotId: 1, characterKey: characterContext[0].characterKey, name: outfitName }] : [];
        const meta = {
            signal: s.taskSignal, messageId: floor.messageId, size, description: itemCreature ? creatureAssetDescription(item.need, { transparent, includeDna: !externalSource(s.taskSignal) })
                : buildDbgenAssetDescription(item.need, { transparent, includeDna: !externalSource(s.taskSignal), scheme: s.promptScheme }), userPrompts,
            skipRecall: true, seed,
            ...(isSprite && { characterContext, preciseRefCharacters: [item.need.name], isOutfitChange: Boolean(outfitName) }),
            ...(isSprite && spriteGuard && { shouldStart: spriteGuard }),
            ...(autoSpriteOutfitNames.length && { autoSpriteOutfitNames }),
            ...(isSprite && !externalSource(s.taskSignal) && hasSpriteDna(item.need.dna) && { replaceCharacterKeywords: false }),
            imageKind: isSprite ? 'sprite' : 'background',
            ...(itemCreature && { promptKind: 'creature' }),
            ...(transparent && { transparent: true }),
        };
        let result;
        try { result = isSprite && spriteGuard && !spriteGuard()
            ? { ok: false, error: '角色或 DNA 开关已变化，已停止' }
            : await nai.generate(slot, { ...s.auto.nai, size, seed }, meta); } catch (error) { result = { ok: false, error: `NAI 生成失败：${(error && error.message) || error}` }; }
        if (isSprite && spriteGuard && !spriteGuard()) result = { ok: false, error: '角色或 DNA 开关已变化，未接收迟到图片' };
        if (isSprite && result?.ok && result.characterMeta && autoSpriteOutfitNames.length) {
            const bound = bindAutoSpriteOutfitNames({ slotId: 1, characterMeta: result.characterMeta },
                { purpose: 'sprite' }, autoSpriteOutfitNames);
            result = { ...result, characterMeta: bound.characterMeta };
        }
        const key = tempAssetKeyOf(floor.chatId, item.need);
        const base = {
            key, chatId: floor.chatId, floorKey, messageId: floor.messageId, swipeId: floor.swipeId,
            type: item.need.type, name: item.need.name, time: item.need.time || '', weather: item.need.weather || '',
            ...(item.need.variantOf && { variantOf: item.need.variantOf }),
            ...(outfitName && { outfitName }),
            tags: item.tags, createdAt: now(),
        };
        let image, imageId;
        if (result && result.ok && result.dataUrl) {
            imageId = newId();
            image = isSprite
                ? await buildSpriteImageRecord(imageId, result.dataUrl, transparent, base.createdAt)
                : { id: imageId, dataUrl: result.dataUrl, type: item.need.type, createdAt: base.createdAt };
            if (isSprite && spriteGuard && !spriteGuard()) result = staleSprite(spriteGuard);
        }
        let record;
        if (result && result.ok && result.dataUrl) {
            const prompt = storedPromptFromResult(result);
            if (prompt) { image.prompt = prompt; Object.assign(image, promptProvenance(prompt)); }
            if (isSprite && result.characterMeta) image.characterMeta = result.characterMeta;
            if (builtinSeeds(s.taskSignal)) image.seed = resolveImageSeed(result.seed ?? seed);
            const saved = await persistGeneratedImage(image);
            rememberImage(imageId, image.dataUrl);
            record = { ...base, imageId, status: 'review', ...(isImageSeed(image.seed) && { seed: image.seed }), ...(saved.diagnostic ? { sourceUnavailable: saved.diagnostic } : {}) };
            if (image.characterMeta) record.characterMeta = image.characterMeta;
        } else {
            record = { ...base, imageId: '', status: 'failed', error: (result && result.error) || 'NAI 生成失败' };
            report('error', `素材「${item.need.name}」生成失败：${record.error}`);
        }
        await persistTempRecord(record);
        emit({
            chatId: floor.chatId,
            messageId: floor.messageId,
            swipeId: floor.swipeId,
            key,
            reason: 'generated',
            ...(record.imageId ? { imageId: record.imageId, assetType: record.type } : null),
        });
        return record;
    }

    // 已登记场景缺这个时段：拿原图存下的提示词换时间标签直接出图，不写词。
    // 原图没词时交还既有背景写词队列；只有原图本来就是这个时段才跳过。
    async function generateTimeVariant(need, s, floor, floorKey) {
        const key = tempAssetKeyOf(floor.chatId, need);
        const base = {
            key, chatId: floor.chatId, floorKey, messageId: floor.messageId, swipeId: floor.swipeId,
            type: 'background', name: need.name, time: need.time, weather: '', variantOf: need.variantOf, tags: '', createdAt: now(),
        };
        const stored = await getImagePrompt(need.variantOf);
        const seed = await backgroundSeed(need.name, need.variantOf, s.taskSignal);
        const caption = stored ? sceneVariantCaption(stored, sceneVariantTags(need.time, '')) : null;
        const baseText = stored && stored.caption ? stored.caption.v4_prompt.caption.base_caption : stored && stored.positive;
        if (!caption) return { ...base, status: 'needs-prompt' };
        let record;
        if (promptTimeBucket(baseText) === sceneTimeBucket(need.time)) {
            record = { ...base, imageId: '', status: 'skipped', skipReason: 'same-time' };
        } else {
            let result;
            // 复用白天底图的种子，构图更接近；底图没存种子才随机。
            const seed = (await getImageSeed(need.variantOf)) || randomSeed();
            try {
                result = await generateCaption({ signal: s.taskSignal, caption, size: backgroundSize(s), seed, imageKind: 'background' });
            } catch (error) {
                result = { ok: false, error: `出图失败：${(error && error.message) || error}` };
            }
            if (result && result.ok && result.dataUrl) {
                const imageId = newId();
                const image = { id: imageId, dataUrl: result.dataUrl, type: 'background', createdAt: base.createdAt,
                    ...(builtinSeeds(s.taskSignal) && { seed: resolveImageSeed(result.seed ?? seed) }) };
                const prompt = storedPromptFromResult(result, caption);
                if (prompt) { image.prompt = prompt; Object.assign(image, promptProvenance(prompt)); }
                await persistGeneratedImage(image);
                rememberImage(imageId, image.dataUrl);
                record = { ...base, imageId, status: 'review', ...(isImageSeed(image.seed) && { seed: image.seed }) };
            } else {
                record = { ...base, imageId: '', status: 'failed', error: (result && result.error) || '出图失败' };
                report('error', `「${need.name}」${need.time}差分生成失败：${record.error}`);
            }
        }
        await persistTempRecord(record);
        if (record.status !== 'skipped') {
            emit({
                chatId: floor.chatId,
                messageId: floor.messageId,
                swipeId: floor.swipeId,
                key,
                reason: 'generated',
                ...(record.imageId ? { imageId: record.imageId, assetType: 'background' } : null),
            });
        }
        return record;
    }

    // 本楼缺背景同次写词；内置活动预设完成全部要求，之后只发送定稿。
    async function generateBackgroundBatch(items, s, floor, floorKey) {
        const needs = items.map((item) => item.need);
        const builtin = describeTask(s.taskSignal).mode === 'nai' && typeof llm?.prepareImagePrompt === 'function';
        const requirements = builtin ? buildAssetSlot({ need: { type: 'background' }, tags: '', uc: '' },
            { templates: s.auto.assets.templates }) : null;
        let written;
        try {
            written = await writePrompt({ signal: s.taskSignal,
                description: buildDbgenBackgroundBatchDescription(needs, { captionSlots: builtin }),
                imagePromptTask: 'background',
                messageId: floor.messageId,
                ...(builtin && {
                    outputs: { slotIds: needs.map((_, index) => index + 1) },
                    userPrompts: { positive: requirements.scene,
                        negative: requirements.sceneUc },
                    writingRequirements: { size: backgroundSize(s), transparent: false },
                }),
            });
        } catch (error) {
            written = { ok: false, error: `写提示词失败：${(error && error.message) || error}` };
        }
        const captions = written && written.ok && Array.isArray(written.captions)
            ? written.captions.slice().sort((a, b) => (Number(a.slotId) || 0) - (Number(b.slotId) || 0))
            : [];
        const records = [];
        for (let index = 0; index < items.length; index += 1) {
            const item = items[index];
            const entry = builtin ? captions.find(row => row.slotId === index + 1) : captions[index];
            const seed = await backgroundSeed(item.need.name, undefined, s.taskSignal);
            const caption = entry?.caption;
            const slot = builtin ? null : buildAssetSlot(item, { transparent: false, templates: s.auto.assets.templates });
            let result;
            if (!caption) {
                result = { ok: false, error: written && written.error ? written.error : '没有对应的背景提示词' };
            } else {
                try {
                    result = await generateCaption(inheritImageTaskLease(entry, { signal: s.taskSignal,
                        caption,
                        seed,
                        size: backgroundSize(s),
                        imageKind: 'background',
                        messageId: floor.messageId,
                        ...(builtin ? { captionMode: 'final' }
                            : { userPrompts: { positive: slot.scene, negative: slot.sceneUc } }),
                    }));
                } catch (error) {
                    result = { ok: false, error: `NAI 生成失败：${(error && error.message) || error}` };
                }
            }
            const key = tempAssetKeyOf(floor.chatId, item.need);
            const base = {
                key, chatId: floor.chatId, floorKey, messageId: floor.messageId, swipeId: floor.swipeId,
                type: item.need.type, name: item.need.name, time: item.need.time || '', weather: item.need.weather || '',
                ...(item.need.variantOf && { variantOf: item.need.variantOf }),
                tags: item.tags, createdAt: now(),
            };
            let record;
            if (result && result.ok && result.dataUrl) {
                const imageId = newId();
                const image = { id: imageId, dataUrl: result.dataUrl, type: item.need.type, createdAt: base.createdAt,
                    ...(builtinSeeds(s.taskSignal) && { seed: resolveImageSeed(result.seed ?? seed) }) };
                const prompt = storedPromptFromResult(result);
                if (prompt) { image.prompt = prompt; Object.assign(image, promptProvenance(prompt)); }
                await store.putImage(image);
                rememberImage(imageId, image.dataUrl);
                record = { ...base, imageId, status: 'review', ...(isImageSeed(image.seed) && { seed: image.seed }) };
            } else {
                record = { ...base, imageId: '', status: 'failed', error: (result && result.error) || 'NAI 生成失败' };
                report('error', `素材「${item.need.name}」生成失败：${record.error}`);
            }
            await persistTempRecord(record);
            emit({
                chatId: floor.chatId,
                messageId: floor.messageId,
                swipeId: floor.swipeId,
                key,
                reason: 'generated',
                ...(record.imageId ? { imageId: record.imageId, assetType: record.type } : null),
            });
            records.push(record);
        }
        return records;
    }

    // 数据库生图：本楼缺的立绘按批并发写词与出图，不再人为串行等待上一批画完。
    async function generateSpriteBatch(items, s, floor, floorKey) {
        // 非人角色按形态、体型、落地、画布分组并发处理：固定词与取景因档案而异；人类角色全部落在同一组。
        const profileKey = item => { const p = creatureOf(item.need.dna); return p ? [p.form, p.size, p.anchor, p.canvas].join('|') : ''; };
        if (new Set(items.map(profileKey)).size > 1) {
            const groups = new Map();
            for (const item of items) groups.set(profileKey(item), [...(groups.get(profileKey(item)) || []), item]);
            const results = await Promise.all([...groups.values()].map(group => generateSpriteBatch(group, s, floor, floorKey)));
            return results.flat();
        }
        const profile = creatureOf(items[0]?.need.dna), creature = Boolean(profile);
        const guardOf = item => s.spriteShouldStart?.forCharacter?.(item.need.name) || s.spriteShouldStart;
        const itemCurrent = item => !guardOf(item) || guardOf(item)();
        let loreStopError = '';
        const template = items.every(item => usesCharacterTemplates(taskBackend(s.taskSignal), item.need.dna));
        const paintMeta = template ? expressionPaintMeta({ template: true, signal: s.taskSignal, creature: profile }) : null;
        const transparent = template ? paintMeta.transparent : spriteTransparent(s);
        const builtin = template && describeTask(s.taskSignal).mode === 'nai' && typeof llm?.prepareImagePrompt === 'function';
        const numberedText = builtin ? toReadableText(floor.text) : undefined;
        const previousText = builtin ? messageHost.readPreviousAiTexts(floor.messageId, s.auto.llm.contextFloors)
            .map(toReadableText).join('\n') : undefined;
        let lore;
        if (builtin && typeof messageHost.readCharacterLore === 'function') {
            try {
                lore = await messageHost.readCharacterLore(items.filter(item => !item.need.dna || creatureNeedsReference(item.need.dna)).map(item => item.need.name),
                    { includeWorldInfo: creature });
                if (!Array.isArray(lore)) throw new Error('invalid-lore');
            } catch {
                loreStopError = '角色设定读取失败，未发送自动立绘请求';
            }
        }
        // 整次点击先冻结全部身份；下一批不重新读取已改变的资料。
        const story = template ? cgCharacterState(floor.text, items.map(item => item.need.name), s.sceneAssets,
            typeof messageHost.readPreviousAiTexts === 'function'
                ? messageHost.readPreviousAiTexts(floor.messageId, 3) : []) : null;
        const contexts = template ? new Map(items.map((item) => {
            const c = story.atFirstAppearance(item.need.name);
            const name = isValidOutfitName(item.need.outfitName) ? item.need.outfitName : c.outfit.name;
            const description = name === c.outfit.name ? c.outfit.description
                : c.outfits.find(outfit => outfit.name === name)?.description || '';
            return [item.need.name, singleCharacterContext(c.characterKey, c.dna,
                name ? { name, prompt: description } : undefined,
                s.sceneAssets)[0]];
        })) : null;
        // 写词即存：写词返回的身份 DNA 与新衣装立刻入库，不等图片入库；记下改动供丢弃图片时还原。
        const saveWrittenProfile = (input, characterName) => {
            if (externalSource(s.taskSignal) || typeof deps.captureCharacterDnaTarget !== 'function') return undefined;
            let target;
            try { target = deps.captureCharacterDnaTarget(characterName); } catch { return undefined; }
            if (!target || (target.owner && target.scope && target.owner !== target.scope)) return undefined;
            const prepared = prepareCharacterCaption(input);
            if (!prepared.ok) return undefined;
            const write = { version: 1, character: target.name, scope: target.scope, owner: target.owner || '' };
            const candidate = prepared.dnaCandidates?.characters?.find(c => c.characterKey === target.name);
            if (candidate) {
                const before = target.rawDna?.() ?? null;
                const dna = prepareCharacterDnaSave(target.dna, candidate, target.name);
                const saved = dna.ok ? target.save(dna.dna) : null;
                if (saved?.ok) write.dna = { before, after: target.rawDna?.() ?? saved.dna };
            }
            const clothing = prepared.outfitSnapshot?.characters?.find(c => c.characterKey === target.name && c.source === 'candidate');
            if (clothing && isValidOutfitName(clothing.name) && !isBuiltinNudeOutfit(clothing.name) && typeof target.saveOutfit === 'function') {
                const saved = target.saveOutfit(clothing);
                if (saved?.ok && saved.created) write.outfit = { name: saved.name, entry: saved.entry,
                    ...(saved.wardrobeKey && { wardrobeKey: saved.wardrobeKey, wardrobe: saved.wardrobe }) };
            }
            return write.dna || write.outfit ? write : undefined;
        };
        const putSpriteRecord = async (item, result, profileWrite) => {
            if (!itemCurrent(item)) result = staleSprite(guardOf(item));
            const key = tempAssetKeyOf(floor.chatId, item.need);
            const base = {
                key, chatId: floor.chatId, floorKey, messageId: floor.messageId, swipeId: floor.swipeId,
                type: item.need.type, name: item.need.name, time: item.need.time || '', weather: item.need.weather || '',
                ...(isValidOutfitName(item.need.outfitName) && { outfitName: item.need.outfitName }),
                tags: item.tags, createdAt: now(),
            };
            let record;
            if (result && result.ok && result.dataUrl) {
                const imageId = newId();
                const image = await buildSpriteImageRecord(imageId, result.dataUrl, transparent, base.createdAt);
                if (!itemCurrent(item)) return putSpriteRecord(item, staleSprite(guardOf(item)));
                if (builtinSeeds(s.taskSignal) && isImageSeed(result.seed)) image.seed = result.seed;
                const prompt = storedPromptFromResult(result);
                if (prompt) { image.prompt = prompt; Object.assign(image, promptProvenance(prompt)); }
                if (result.characterMeta) image.characterMeta = result.characterMeta;
                Object.assign(image, characterPromptRecovery(result));
                if (result.identityContext) image.identityContext = structuredClone(result.identityContext);
                if (result.outfitContext) image.outfitContext = structuredClone(result.outfitContext);
                const saved = await persistGeneratedImage(image);
                rememberImage(imageId, image.dataUrl);
                record = { ...base, imageId, status: 'review', ...(isImageSeed(image.seed) && { seed: image.seed }), ...promptProvenance(image), ...characterPromptRecovery(image),
                    ...(profileWrite && { profileWrite }),
                    ...(image.identityContext && { identityContext: structuredClone(image.identityContext) }),
                    ...(image.outfitContext && { outfitContext: structuredClone(image.outfitContext) }),
                    ...(saved.diagnostic ? { sourceUnavailable: saved.diagnostic } : {}) };
                if (image.characterMeta) record.characterMeta = image.characterMeta;
            } else {
                record = { ...base, imageId: '', status: 'failed', error: (result && result.error) || 'NAI 生成失败' };
                report('error', `素材「${item.need.name}」生成失败：${record.error}`);
            }
            await persistTempRecord(record);
            emit({ chatId: floor.chatId, messageId: floor.messageId, swipeId: floor.swipeId, key, reason: 'generated' });
            return record;
        };
        const batchResults = await Promise.all(splitWriteBatches(items).map(async (group) => {
            const batchRecords = [];
            const batch = [];
            for (const item of group) {
                if (itemCurrent(item)) batch.push(item);
                else batchRecords.push(await putSpriteRecord(item, staleSprite(guardOf(item))));
            }
            if (!batch.length) return batchRecords;
            const batchCurrent = () => batch.map(itemCurrent).some(Boolean);
            let batchStopError = loreStopError;
            if (s.spriteShouldStart && !s.spriteShouldStart()) batchStopError = '角色或 DNA 开关已变化，已停止';
            if (batchStopError) {
                for (const item of batch) batchRecords.push(await putSpriteRecord(item, { ok: false, error: batchStopError }));
                return batchRecords;
            }
            let written;
            const context = template ? [...new Map(batch.map((item) => {
                const c = contexts.get(item.need.name); return [c.characterKey, c];
            })).values()] : undefined;
            const task = template ? characterPromptTask(context, 'sprite', 'half_body',
                batch.map((item) => [contexts.get(item.need.name).characterKey])) : null;
            const autoSpriteOutfitNames = creature ? [] : batch.flatMap((item, index) => isValidOutfitName(item.need.outfitName)
                ? [{ slotId: index + 1, characterKey: template ? contexts.get(item.need.name).characterKey
                    : buildCharacterContext([item.need.name], s.sceneAssets)[0]?.characterKey,
                name: item.need.outfitName }] : []);
            try {
                written = await writePrompt({ signal: s.taskSignal,
                    imagePromptTask: 'sprite',
                    shouldStart: batchCurrent,
                    ...(autoSpriteOutfitNames.length && { autoSpriteOutfitNames }),
                    description: creature ? creatureSpriteBatchDescription(batch.map(item => ({ name: item.need.name, profile: item.need.dna.creature })))
                        : template ? '整理本轮角色的三景别纯 TAG 外貌、独立性格与指定衣装 DNA。每份第一行必须是 slotid: 本轮实际槽号，第二行是 character: 规范角色键，单人单份也不能省略图头。首次身份候选在明确设定内协调补全普通外貌，新衣装缺说明时逐件用准确英文 TAG 表达颜色、材质与款式，无法准确表达的细节省略；已有资料逐字保留。三景别只写稳定身体外貌，不夹带衣装、灰尘、临时伤势、表情或姿态；衣装独立交付。可选身份 UC 只写实际英文排除标签，无额外项则省略或留空，不写默认值或沿用说明。只交资料字段，不生成构图、动作、场景或完整绘图提示词。\n' + DNA_WEIGHT_RULE
                        : buildDbgenSpriteBatchDescription(batch.map((item) => item.need), { transparent, template, includeDna: !externalSource(s.taskSignal), captionSlots: builtin, scheme: s.promptScheme }),
                    messageId: floor.messageId,
                    ...(builtin && { numberedText, previousText,
                        ...(lore !== undefined && { lore }),
                        outputs: { slotIds: task.promptTask.slots.map(slot => slot.slotId) } }),
                    ...(template ? { ...task, outputs: { format: 'sprite-data' }, userPrompts: paintMeta.userPrompts,
                        writingRequirements: { size: paintMeta.size, transparent, framing: creature ? creatureFraming(profile) : 'half_body' } }
                        : { characterContext: assetCharacterContext(batch.map((item) => item.need), s.sceneAssets) }),
                });
            } catch (error) {
                written = { ok: false, error: `写提示词失败：${(error && error.message) || error}` };
            }
            if (!batchCurrent()) written = staleSprite(s.spriteShouldStart);
            const captions = written && written.ok && Array.isArray(written.captions) ? written.captions : [];
            if (!written || !written.ok) {
                const errText = written && written.error ? written.error : '写提示词失败';
                for (const item of batch) batchRecords.push(await putSpriteRecord(item, { ok: false, error: errText }));
                return batchRecords;
            }
            for (let index = 0; index < batch.length; index += 1) {
                const item = batch[index];
                const spriteGuard = guardOf(item);
                if (!itemCurrent(item)) {
                    batchRecords.push(await putSpriteRecord(item, staleSprite(spriteGuard)));
                    continue;
                }
                const found = bindAutoSpriteOutfitNames(captions.find((entry) => Number(entry.slotId) === index + 1),
                    task?.promptTask || { purpose: 'sprite' }, autoSpriteOutfitNames);
                const caption = found && found.caption;
                const seed = spriteSeed(item.need.name, undefined, s.taskSignal);
                const slot = buildAssetSlot({ need: { type: 'sprite', name: item.need.name }, tags: '', uc: '' },
                    { transparent, whiteBackground: !transparent, matteColor: s.matteColor, templates: s.auto.assets.templates, scheme: s.promptScheme });
                const prompts = creature ? creatureFixedPrompts(profile, { transparent, whiteBackground: !transparent, matteColor: s.matteColor })
                    : expressionSpritePrompts(slot.scene, slot.sceneUc, s.promptScheme);
                let result, profileWrite;
                if (!caption) {
                    result = { ok: false, error: '没有对应的立绘提示词' };
                } else if (template) {
                    if (!found.promptRecipe) result = { ok: false, reason: 'PROMPT_MODE_CONFLICT', error: '立绘写词缺少动态模板' };
                    else {
                        const input = characterTemplateInput(found, task.promptTask, task.characterContext);
                        try { profileWrite = saveWrittenProfile(input, contexts.get(item.need.name).characterKey); } catch { profileWrite = undefined; }
                        try {
                            result = await generateCaption({ signal: s.taskSignal, ...input, size: paintMeta.size, seed,
                                imageKind: 'sprite', promptKind: creature ? 'creature' : 'sprite', messageId: floor.messageId,
                                ...(s.paintPriority && { paintPriority: s.paintPriority }),
                                ...(spriteGuard && { shouldStart: spriteGuard }),
                                ...(transparent && { transparent: true }), replaceCharacterKeywords: false });
                            if (result.ok) result = { ...result, ...spriteAdoptionEvidence(input, result), ...outfitAdoptionEvidence(input, result) };
                        } catch (error) { result = { ok: false, error: error.message || '出图失败' }; }
                    }
                } else {
                    try {
                        result = await generateCaption({ signal: s.taskSignal,
                            caption: externalSource(s.taskSignal) || creature ? caption : uprightSpriteCaption(caption, s.promptScheme) || caption,
                            size: creature ? creatureCanvasSize(profile, s.auto.assets.spriteSize) : s.auto.assets.spriteSize,
                            ...(creature && { promptKind: 'creature' }),
                            seed,
                            characterMeta: found.characterMeta,
                            imageKind: 'sprite',
                            messageId: floor.messageId,
                            ...(s.paintPriority && { paintPriority: s.paintPriority }),
                            ...(transparent && { transparent: true }),
                            userPrompts: { positive: prompts.positive, negative: prompts.negative },
                            ...(spriteGuard && { shouldStart: spriteGuard }),
                        });
                        if (result.ok && found.characterMeta) result = {
                            ...result, characterMeta: found.characterMeta,
                        };
                    } catch (error) {
                        result = { ok: false, error: `NAI 生成失败：${(error && error.message) || error}` };
                    }
                }
                if (!itemCurrent(item)) result = staleSprite(spriteGuard);
                if (builtinSeeds(s.taskSignal) && result?.ok) result = { ...result, seed: resolveImageSeed(result.seed ?? seed) };
                batchRecords.push(await putSpriteRecord(item, result, profileWrite));
            }
            return batchRecords;
        }));
        return batchResults.flat();
    }

    function releaseDayBases(floorKey) {
        for (const [dayKey, entry] of dayBasePending) {
            if (entry.floorKey !== floorKey) continue;
            dayBasePending.delete(dayKey);
            entry.resolve();
        }
    }

    // 自动建的临时档案形态待定：先判定对手是人类、半人形还是完全非人形。
    // 人类：删除临时档案，按原人类流程补立绘；半人形与完全非人形：写入形态继续非人流程；判定失败的本轮跳过，下一楼再试。
    async function judgeAutoCreatureForms(needs, spriteNeeds, s, floor, messageId) {
        const pending = needs.filter(need => need.type === 'sprite' && creatureOf(need.dna)?.form === 'auto');
        if (!pending.length) return s;
        const names = pending.map(need => need.name);
        let verdict = {};
        try {
            let lore = [];
            if (typeof messageHost.readCharacterLore === 'function') lore = await messageHost.readCharacterLore(names, { includeWorldInfo: true }).catch(() => []);
            const user = creatureFormJudgeDescription({ names, readableText: toReadableText(floor.text), lore: Array.isArray(lore) ? lore : [] });
            const judged = await requestWithSoftRetry(llm, { signal: s.taskSignal, system: CREATURE_FORM_JUDGE_RULE,
                softSystem: CREATURE_FORM_JUDGE_RULE, user, ...(s.spriteShouldStart && { shouldStart: s.spriteShouldStart }),
                parse: reply => parseCreatureFormJudgement(reply, names) }, s.auto.llm);
            if (judged.ok) verdict = judged.verdict;
        } catch { /* 判定失败按未判定处理。 */ }
        const drop = new Set();
        const registerOne = async hint => { try { await deps.registerCreatureProfiles?.([hint]); } catch { /* 保存失败不阻断本楼。 */ } };
        for (const need of pending) {
            const form = verdict[need.name];
            if (!form) { drop.add(need); continue; }
            if (form === 'human') {
                judgedHuman.add(`${floor.chatId}|${need.name}`);
                await registerOne({ name: need.name, source: 'discard' });
                need.dna = undefined;
            } else {
                await registerOne({ name: need.name, source: 'creature', form });
                need.dna = { ...need.dna, creature: { ...need.dna.creature, form } };
            }
        }
        if (drop.size) {
            report('warn', `第 ${messageId} 楼战斗对手「${[...drop].map(need => need.name).join('、')}」的形态判定失败，本轮不补立绘`);
            for (const list of [needs, spriteNeeds]) for (let i = list.length - 1; i >= 0; i -= 1) if (drop.has(list[i])) list.splice(i, 1);
        }
        return { ...s, sceneAssets: readSettings(s.taskSignal).sceneAssets };
    }

    async function run(messageId, floor, key, s, manual, refresh = false) {
        if (manual) s.auto.assets = { ...s.auto.assets, spriteEnabled: true, backgroundEnabled: true };
        // 中途启用场景素材模式时 start() 可能尚未执行 ready()；开工前补一次恢复。
        if (!prepared) {
            try { await ready(); } catch { /* 存储未实现 restore 或已停止时交给后续检查处理 */ }
        }
        // 失败或中途刷新残留的 planning 不算处理完，下次渲染时重试。
        const previous = await store.getFloor(key);
        // 已完成楼层不因重复渲染重发；仅手动补全或成功任务期间收到的新正文通知可重算。
        if (!manual && !refresh && previous?.status === 'done') return { ok: true, reason: 'already-decided' };
        // 重算仍按有效素材匹配，已有图片不会重复生成。
        // 不记成已处理：用户点「继续」把这楼写长后，下次渲染照常补素材。
        const bodyChars = floorBodyLength(floor.text, sourceFilter());
        if (!manual && bodyChars < minBodyChars) {
            report('info', `第 ${messageId} 楼跳过素材补全：正文只有 ${bodyChars} 字，少于 ${minBodyChars} 字不自动生图`);
            return { ok: true, reason: 'body-too-short' };
        }
        const visibleText = visibleDirectiveSource(floor.text, sourceFilter());
        const initialOutfitResolver = createOutfitResolver(s.sceneAssets);
        const numbered = numberParagraphs(visibleText, { outfitResolver: initialOutfitResolver });
        // 原名只用于本次补图，不经衣装词池改名，也不把楼末换装套到首次触发上。
        const extractTriggers = (assets) => {
            const resolver = createOutfitResolver(assets);
            return extractSceneDirectives(visibleText, {
                outfitResolver: (name, token) => {
                    const resolved = resolver(name, token);
                    return resolved && isValidOutfitName(token) ? token : resolved;
                },
            }).directives.filter(d => d.type === 'char' || d.type === 'thought');
        };
        let characterTriggers = extractTriggers(s.sceneAssets);
        const appearingCharacters = [...new Set([...numbered.characters, ...characterTriggers.map(d => d.character)])];
        // 未有立绘的出场角色：先按其第一个登场标签里的服装作为默认服装建立立绘占位，再开始生成立绘；
        // 同一楼或后续楼层的其它服装即可稳定挂在该角色占位下入库衣柜。
        if (s.auto.assets.spriteEnabled && appearingCharacters.length && typeof deps.ensurePortraitPlaceholders === 'function') {
            const placeholderEntries = appearingCharacters.map((name) => {
                const firstTrigger = characterTriggers.find(d => d.character === name);
                const outfitName = firstTrigger?.unknownOutfit || firstTrigger?.outfit || '';
                return { name, outfitName };
            });
            try {
                const ensured = await deps.ensurePortraitPlaceholders(placeholderEntries);
                if (ensured?.ok && ensured.changed) {
                    s = { ...s, sceneAssets: readSettings(s.taskSignal).sceneAssets };
                    characterTriggers = extractTriggers(s.sceneAssets);
                }
            } catch { /* 占位写入失败不阻断本楼生图 */ }
        }
        // AI 标注的非人角色与战斗对手：先登记档案（战斗对手建临时档），本楼随即按档案补立绘。
        // 战斗对手自动建档的排除：开关关闭、近期以角色标签或说话人出现过的人物、本聊天已判为人类的名字。
        const spokenKeys = new Set();
        const canonicalOf = name => resolveCharacterKey({ ...s.sceneAssets.characterDna, ...s.sceneAssets.characters, ...s.sceneAssets.characterOutfits },
            s.sceneAssets.characterAliases || {}, name) || String(name || '').trim();
        const noteSpeakers = text => { try { for (const name of numberParagraphs(text).characters) spokenKeys.add(canonicalOf(name)); } catch { /* 解析失败按未出现处理。 */ } };
        noteSpeakers(visibleText);
        if (typeof messageHost.readPreviousAiTexts === 'function') {
            try { for (const text of messageHost.readPreviousAiTexts(messageId, Math.max(3, s.auto.llm.contextFloors || 0))) noteSpeakers(text); } catch { /* 读不到前文时只按本楼判断。 */ }
        }
        const creatureHints = s.auto.assets.spriteEnabled ? creatureHintsOf(floor.text)
            .filter(hint => hint.source !== 'battle' || (s.auto.assets.creatureAutoProfile !== false
                && !prewarmClaims.has(`${floor.chatId}|${hint.name}`)
                && !spokenKeys.has(canonicalOf(hint.name)) && !judgedHuman.has(`${floor.chatId}|${hint.name}`))) : [];
        if (creatureHints.length && typeof deps.registerCreatureProfiles === 'function') {
            try {
                const registered = await deps.registerCreatureProfiles(creatureHints);
                if (registered?.ok && registered.changed) s = { ...s, sceneAssets: readSettings(s.taskSignal).sceneAssets };
            } catch { /* 登记失败不阻断本楼其余素材。 */ }
        }
        const creatureNames = creatureHints.map(hint => canonicalOf(hint.name)).filter(name => creatureOf(s.sceneAssets.characterDna?.[name]));
        const spriteCharacters = [...new Set([...appearingCharacters, ...creatureNames])];
        const match = matchContext(s, floor, { ...numbered, characters: spriteCharacters }, manual);
        // 命中的 igs-gen 图先记下，查一遍图片本体还在不在；丢了的按缺图重算，否则一直「已有素材」却显示不出来。
        const probed = new Set();
        const lost = new Set();
        match.isMissingImage = (url) => { probed.add(url); return lost.has(url); };
        // 背景按本楼实际缺的张数生成，不跟立绘共用每层上限。已生成的在匹配时剔掉。
        const collectNeeds = () => [
            s.auto.assets.backgroundEnabled
                ? collectAssetNeeds({ scenes: numbered.scenes, characters: [] }, match, { background: true, sprite: false })
                : [],
            s.auto.assets.spriteEnabled
                ? collectAssetNeeds({ scenes: [], characters: spriteCharacters, characterTriggers }, match, { background: false, sprite: true, limit: s.auto.assets.maxPerFloor })
                : [],
        ];
        await match.hydrate();
        let [backgroundNeeds, spriteNeeds] = collectNeeds();
        for (const url of probed) {
            const id = generatedAssetIdOf(url);
            if (cache.peek(imageKey(id))) continue;
            let record;
            try { record = await (store.getImageRecord ? store.getImageRecord(id) : store.getImage(id)); }
            catch { report('warn', '素材记录暂时读不到，保留已有引用'); continue; }
            if (!record || !record.dataUrl) {
                lost.add(url);
                await match.hydrate();
                [backgroundNeeds, spriteNeeds] = collectNeeds();
            }
        }
        if (lost.size) {
            report('warn', `第 ${messageId} 楼有 ${lost.size} 张已登记素材的图片已丢失，已跳过并重新检查补全`);
        }
        const variantNeeds = backgroundNeeds.filter((need) => need.variantOf);
        const needs = [...spriteNeeds, ...backgroundNeeds.filter((need) => !need.variantOf)];
        // 非白天且该地点还没图：先画白天底图，再走时段差分；差分不可用（后端不能按词出图）时仍直接画。
        const dayFirst = [];
        if (s.auto.assets.dayFirst !== false && nai && typeof nai.generateDbgenCaption === 'function') {
            const kept = [];
            const dayKeyOfName = new Map();
            for (const need of needs) {
                if (need.type === 'background' && sceneTimeBucket(need.time) === '白天') dayKeyOfName.set(need.name, tempAssetKeyOf(floor.chatId, need));
            }
            for (const need of needs) {
                if (need.type !== 'background' || !isOffDayTime(need.time)) { kept.push(need); continue; }
                const dayNeed = { type: 'background', name: need.name, time: '白天', weather: '', nsfw: need.nsfw === true };
                const dayKey = dayKeyOfName.get(need.name) || tempAssetKeyOf(floor.chatId, dayNeed);
                dayFirst.push({ need, dayKey });
                if (dayKeyOfName.has(need.name) || dayBasePending.has(dayKey)) continue;
                // 先占位再读缓存，避免两楼同时读到「没有」后各画一遍。
                let resolve;
                const promise = new Promise((done) => { resolve = done; });
                const entry = { promise, resolve, floorKey: key };
                dayBasePending.set(dayKey, entry);
                dayKeyOfName.set(need.name, dayKey);
                const existing = await tempCache.read(floor.chatId, dayKey);
                if (existing && existing.imageId && ACTIVE_TEMP_STATUSES.has(existing.status)) {
                    if (dayBasePending.get(dayKey) === entry) dayBasePending.delete(dayKey);
                    resolve();
                    continue;
                }
                kept.push(dayNeed);
            }
            needs.length = 0;
            needs.push(...kept);
        }
        attachCharacterDna(needs, s.sceneAssets);
        s = await judgeAutoCreatureForms(needs, spriteNeeds, s, floor, messageId);
        if (!needs.length && !variantNeeds.length && !dayFirst.length) {
            await store.putFloor(key, { status: 'done', count: 0, updatedAt: now() });
            return { ok: true, reason: 'nothing-missing' };
        }
        let backend = describeTask(s.taskSignal);
        if (!backend.ready.ok && typeof nai.waitUntilReady === 'function') {
            const ready = await nai.waitUntilReady({ signal: s.taskSignal || recoveryController.signal,
                shouldStart: () => !stopped && messageHost.getChatId() === floor.chatId
                    && floorKeyOf(messageHost.readFloor(messageId) || {}) === key });
            if (!ready.ok) return ready;
            backend = describeTask(s.taskSignal);
        }
        if (!backend.ready.ok) {
            await store.putFloor(key, { status: 'failed', error: backend.ready.error, updatedAt: now() });
            report('error', `第 ${messageId} 楼素材未开始：${backend.ready.error}`);
            return { ok: false, reason: 'backend-unavailable', error: backend.ready.error };
        }
        const floorFailure = () => {
            const live = messageHost.readFloor(messageId);
            if (stopped) return '生成任务已停止';
            if (messageHost.getChatId() !== floor.chatId) return '当前聊天已切换';
            if (!live) return '生成所用楼层已不存在';
            if (floorKeyOf(live) !== key) return '生成所用楼层或回复分支已变化';
            return '';
        };
        const floorCurrent = () => !floorFailure();
        let preparedGuard;
        if (externalSource(s.taskSignal) && s.externalSpriteDna && spriteNeeds.length) {
            report('info', `检查本楼 ${spriteNeeds.length} 个角色的 DNA，缺资料角色将一次合并生成…`);
            const prepared = await prepareExternalSpriteDna.batch({ characters: spriteNeeds.map(({ name, dna }) => ({ name, dna })),
                onProgress: event => { if (event.message) report('info', event.message); },
                shouldStart: floorCurrent, numberedText: toReadableText(floor.text),
                previousText: typeof messageHost.readPreviousAiTexts === 'function'
                    ? messageHost.readPreviousAiTexts(messageId, s.auto.llm.contextFloors).map(toReadableText).join('\n') : '' });
            if (!prepared.ok) {
                await store.putFloor(key, { status: 'failed', error: prepared.error, updatedAt: now() });
                report('error', `第 ${messageId} 楼未继续生成立绘：${prepared.error}`);
                return { ...prepared, stopGeneration: true };
            }
            for (const need of spriteNeeds) need.dna = prepared.characters.find(row => row.name === need.name)?.dna;
            s = { ...s, sceneAssets: readSettings().sceneAssets };
            preparedGuard = prepared.shouldStart;
        }
        if (spriteNeeds.length) s = { ...s, spriteShouldStart: () => floorCurrent() && (!preparedGuard || preparedGuard()) };
        await store.putFloor(key, { status: 'planning', updatedAt: now() });
        let count = 0;
        let attempted = 0;
        const errors = [];
        if (variantNeeds.length) report('info', `第 ${messageId} 楼按原图提示词补 ${variantNeeds.length} 张场景时段差分…`);
        for (const need of variantNeeds) {
            const record = await generateTimeVariant(need, s, floor, key);
            if (record.status === 'needs-prompt') { needs.push(need); continue; }
            if (record.status === 'skipped') continue;
            attempted += 1;
            if (record.status === 'review') count += 1;
            else errors.push(`「${record.name}·${record.time}」${record.error}`);
        }
        // 只缺时段差分时不请求写词。
        let plan = { ok: true, items: [] };
        const builtinTemplates = backend.mode === 'nai' && typeof llm?.prepareImagePrompt === 'function'
            && typeof writePrompt === 'function' && typeof generateCaption === 'function';
        if (needs.length && (backend.ownPrompts || builtinTemplates)) {
            // 内置人物任务复用模板批处理，不先写一轮旧内容词再补身份。
            report('info', builtinTemplates
                ? `第 ${messageId} 楼缺少 ${needs.length} 项素材，正在生成提示词…`
                : `第 ${messageId} 楼缺少 ${needs.length} 项素材，正在交给数据库生图插件…`);
            plan = { ok: true, items: needs.map((need) => ({ need, tags: '' })) };
        } else if (needs.length) {
            report('info', `第 ${messageId} 楼缺少 ${needs.length} 项素材，正在请求备用模型…`);
            try {
                const previousText = messageHost.readPreviousAiTexts(messageId, s.auto.llm.contextFloors)
                    .map(toReadableText).join('\n');
                // 没登记 DNA 的角色补酒馆里的外貌参考（用户人设、角色卡、世界书），DNA 仍优先。
                const loreNames = needs.filter((need) => need.type === 'sprite' && !need.dna).map((need) => need.name);
                const lore = loreNames.length && typeof messageHost.readCharacterLore === 'function'
                    ? await messageHost.readCharacterLore(loreNames,
                        { includeWorldInfo: typeof llm?.prepareImagePrompt !== 'function' }).catch(() => [])
                    : [];
                const description = buildAssetPlannerUserPrompt({
                    needs: externalSource(s.taskSignal) ? needs.map(need => ({ ...need, dna: undefined })) : needs,
                    readableText: toReadableText(floor.text), previousText, lore });
                const user = externalSource(s.taskSignal) ? externalPromptDescription(description,
                    assetCharacterContext(needs, s.sceneAssets),
                    { imagePromptTask: 'sprite' }) : description;
                const planTask = needs.some(need => need.type === 'sprite') ? 'sprite' : 'background';
                // 预设里该任务没有素材规划格式（内置立绘任务即如此）时走通用规划，不让请求在装配处被拦。
                const planPreset = typeof llm?.imagePromptHasFormat !== 'function'
                    || llm.imagePromptHasFormat(planTask, 'asset-plan', { signal: s.taskSignal });
                plan = await requestWithSoftRetry(llm, { signal: s.taskSignal,
                    system: ASSET_PLANNER_SYSTEM_PROMPT,
                    softSystem: ASSET_PLANNER_SOFT_SYSTEM_PROMPT,
                    user,
                    ...(s.spriteShouldStart && { shouldStart: s.spriteShouldStart }),
                    ...(planPreset && { imagePrompt: { task: planTask,
                        input: { description: user,
                        outputs: { format: 'asset-plan', items: needs.map((need, index) => ({
                            id: `${need.type === 'background' ? 'bg' : 'ch'}${index + 1}`, type: need.type })) } } } }),
                    parse: (reply) => parseAssetPlan(reply, needs),
                }, s.auto.llm);
            } catch (error) {
                plan = { ok: false, error: '备用模型规划失败' };
            }
        }
        if (!plan.ok && !plan.stopGeneration) {
            const items = buildDictionaryAssetItems(needs);
            report('warn', `第 ${messageId} 楼素材规划失败：${plan.error}${items.length ? '，已改用内置场景词典补全' : ''}`);
            if (items.length) plan = { ok: true, items, fromDictionary: true };
        }
        if (!plan.ok) {
            await store.putFloor(key, { status: 'failed', error: plan.error, updatedAt: now() });
            report('error', `第 ${messageId} 楼素材未发送生图请求：${plan.error}`);
            return { ok: false, reason: plan.reason || 'plan-failed', error: plan.error };
        }
        const backgrounds = plan.items.filter((item) => item.need && item.need.type === 'background');
        const sprites = plan.items.filter((item) => item.need && item.need.type === 'sprite');
        const batchBackgrounds = (backend.ownPrompts || builtinTemplates) && backgrounds.length && nai && typeof writePrompt === 'function';
        const batchSprites = (backend.ownPrompts || builtinTemplates) && sprites.length && nai && typeof writePrompt === 'function';
        const queue = plan.items.filter((item) => {
            if (batchBackgrounds && item.need && item.need.type === 'background') return false;
            if (batchSprites && item.need && item.need.type === 'sprite') return false;
            return true;
        }).sort((a, b) => {
            const rank = (item) => (item?.need?.type === 'sprite' ? 0 : item?.need?.type === 'background' ? 1 : 2);
            return rank(a) - rank(b);
        });
        const batchTasks = [];
        if (batchSprites) batchTasks.push(generateSpriteBatch(sprites, s, floor, key));
        if (batchBackgrounds) batchTasks.push(generateBackgroundBatch(backgrounds, s, floor, key));
        if (batchTasks.length) {
            for (const batchRecords of await Promise.all(batchTasks)) {
                for (const record of batchRecords) {
                    if (record.status === 'review') count += 1;
                    else errors.push(`「${record.name}」${record.error}`);
                }
            }
        }
        for (const item of queue) {
            const record = await generateItem(item, s, floor, key);
            if (record.status === 'review') count += 1;
            else errors.push(`「${record.name}」${record.error}`);
        }
        releaseDayBases(key);
        for (const { need, dayKey } of dayFirst) {
            const pending = dayBasePending.get(dayKey);
            if (pending) await pending.promise;
            const base = await tempCache.read(floor.chatId, dayKey);
            if (!base || !base.imageId || !ACTIVE_TEMP_STATUSES.has(base.status)) {
                report('warn', `第 ${messageId} 楼「${need.name}」白天底图没画成，${need.time}差分先跳过`);
                continue;
            }
            report('info', `第 ${messageId} 楼按「${need.name}」白天底图补${need.time}差分…`);
            const variantNeed = { ...need, weather: '', variantOf: base.imageId };
            let record = await generateTimeVariant(variantNeed, s, floor, key);
            if (record.status === 'needs-prompt') record = await generateItem({ need, tags: '' }, s, floor, key);
            if (record.status === 'skipped') continue;
            attempted += 1;
            if (record.status === 'review') count += 1;
            else errors.push(`「${record.name}·${record.time}」${record.error}`);
        }
        const failedCount = attempted + plan.items.length - count;
        await store.putFloor(key, { status: failedCount ? 'failed' : 'done', count, updatedAt: now() });
        if (count) report('success', `第 ${messageId} 楼已生成 ${count} 项素材，待确认`);
        const result = { ok: failedCount === 0, reason: failedCount ? 'generation-failed' : 'done', count, failedCount };
        if (failedCount) {
            // 同一原因（如 NAI 500）只说一次，避免按钮提示被重复内容撑长。
            const unique = Array.from(new Set(errors.map((e) => e.replace(/^「[^」]*」/, ''))));
            result.error = `${failedCount} 项失败${count ? `（成功 ${count} 项）` : ''}：${unique.length === 1 ? unique[0] : errors.join('；')}`;
        }
        return result;
    }

    // 开战立绘预热：开战标签一出现就给敌方与友方先备立绘，不受每楼上限与正文字数门槛限制。
    // 去重：prewarmClaims 让楼层补全跳过已认领的战斗对手（建档与出图都由预热负责）；prewarmRunning 防同一名字并发重发；
    // prewarmTried 记每个名字已发几次：已有图或不需要图的记满，失败或被跳过的退回认领并留到下次（重渲染、打开战斗面板）再试，最多 PREWARM_MAX_TRIES 次。
    async function prewarmCombatSprites(messageId, floor) {
        if (stopped || !floor || !floor.chatId) return { ok: true, reason: 'not-eligible' };
        const s = readSettings();
        if (!s.sceneAssets.enabled) return { ok: true, reason: 'disabled' };
        const targets = combatPrewarmTargets(floor.text, { sourceFilter: sourceFilter() });
        if (!targets.length) return { ok: true, reason: 'no-combat' };
        // 跳过时在生图日志里说明一次（同楼同原因不重复），免得开战没立绘却查不到原因。
        const skip = (reason, text) => {
            const noteKey = `${floor.chatId}|${floorKeyOf(floor)}|${reason}`;
            if (!prewarmNoted.has(noteKey)) { prewarmNoted.add(noteKey); if (prewarmNoted.size > 200) prewarmNoted.clear(); report('warn', `第 ${messageId} 楼开战，未自动生成战斗立绘：${text}`); }
            return { ok: true, reason };
        };
        if (!s.auto.assets.spriteEnabled) return skip('disabled', '「自动生成角色立绘」未开启，可在设置器战斗页「敌人立绘管理」中手动生成');
        const backend = describeTask(undefined);
        const canWrite = backend.ownPrompts || (backend.mode === 'nai' && typeof llm?.prepareImagePrompt === 'function');
        if (!canWrite || !nai || typeof writePrompt !== 'function' || typeof generateCaption !== 'function')
            return skip('backend-unsupported', '当前图像来源不支持自动写立绘提示词');
        const chatId = floor.chatId;
        for (const target of targets) {
            if (target.role !== 'enemy') continue;
            for (const name of new Set([target.raw, target.base])) prewarmClaims.add(`${chatId}|${name}`);
        }
        if (prewarmClaims.size > 400) prewarmClaims.clear();
        const tryKey = target => `${chatId}|${target.base}`;
        const fresh = targets.filter(target => !prewarmRunning.has(tryKey(target)) && (prewarmTried.get(tryKey(target)) || 0) < PREWARM_MAX_TRIES);
        if (!fresh.length) return { ok: true, reason: 'already-tried' };
        for (const target of fresh) { prewarmRunning.add(tryKey(target)); prewarmTried.set(tryKey(target), (prewarmTried.get(tryKey(target)) || 0) + 1); }
        if (prewarmTried.size > 400) prewarmTried.clear();
        // 本轮没备上的名字：退回认领让楼层补全也能接手，留下次再试。
        const settle = result => {
            const done = new Set(result?.settled || []);
            for (const target of fresh) {
                prewarmRunning.delete(tryKey(target));
                if (result?.ok && result.reason === 'nothing-missing' || done.has(target.base)) { prewarmTried.set(tryKey(target), PREWARM_MAX_TRIES); continue; }
                for (const name of new Set([target.raw, target.base])) prewarmClaims.delete(`${chatId}|${name}`);
            }
            return result;
        };
        const key = floorKeyOf(floor);
        const shouldStart = () => !stopped && messageHost.getChatId() === chatId
            && floorKeyOf(messageHost.readFloor(Number(messageId)) || {}) === key;
        const bound = bindImageTaskTarget({ signal: recoveryController.signal,
            subscribe: messageHost.on?.bind(messageHost), isCurrent: shouldStart });
        const input = { signal: bound.signal, shouldStart: bound.shouldStart };
        const execute = guarded => recoverOperation(() => prewarmRun(messageId, floor, key, fresh, readSettings(guarded.signal), guarded),
            { retryUnchanged: false, signal: guarded.signal, isActive: guarded.shouldStart });
        try {
            return settle(await (typeof llm?.runImageTask === 'function' ? llm.runImageTask(input, execute) : execute(input)));
        } catch (error) {
            report('warn', `第 ${messageId} 楼战斗立绘预热失败：${(error && error.message) || error}`);
            return settle({ ok: false, reason: 'error' });
        } finally { bound.release(); }
    }

    // 战斗面板缺立绘时补发预热：开战楼可以是旧楼（续打、翻回旧楼开战），不要求最新楼；已在跑或已备过的名字不重发。
    function prewarmCombatFloor(messageId) {
        const id = Number(messageId);
        if (stopped || !Number.isSafeInteger(id) || id < 0) return Promise.resolve({ ok: true, reason: 'not-eligible' });
        const floor = messageHost.readFloor(id);
        if (!floor || !floor.isAi || !floor.chatId || !String(floor.text || '').trim()) return Promise.resolve({ ok: true, reason: 'not-eligible' });
        return prewarmCombatSprites(id, floor).catch(() => ({ ok: false, reason: 'error' }));
    }

    async function prewarmRun(messageId, floor, key, targets, s, guard) {
        const canonicalOf = name => resolveCharacterKey({ ...s.sceneAssets.characterDna, ...s.sceneAssets.characters, ...s.sceneAssets.characterOutfits },
            s.sceneAssets.characterAliases || {}, name) || String(name || '').trim();
        const spokenKeys = new Set();
        const noteSpeakers = text => { try { for (const name of numberParagraphs(text).characters) spokenKeys.add(canonicalOf(name)); } catch { /* 解析失败按未出现处理。 */ } };
        noteSpeakers(floor.text);
        if (typeof messageHost.readPreviousAiTexts === 'function') {
            try { for (const text of messageHost.readPreviousAiTexts(messageId, Math.max(3, s.auto.llm.contextFloors || 0))) noteSpeakers(text); } catch { /* 读不到前文时只按本楼判断。 */ }
        }
        // 建档沿用原判定与开关语义；档案登记在去编号后的原名下，战斗面板按候选名回退时能对上。
        const baseNames = new Set(targets.map(target => target.base));
        const creatureTags = creatureHintsOf(floor.text).filter(hint => hint.source === 'creature' && baseNames.has(hint.name));
        const battleHints = targets.filter(target => target.role === 'enemy'
            && s.auto.assets.creatureAutoProfile !== false
            && !spokenKeys.has(canonicalOf(target.base)) && !judgedHuman.has(`${floor.chatId}|${target.base}`))
            .map(target => ({ name: target.base, source: 'battle' }));
        const hints = [...creatureTags, ...battleHints.filter(hint => !creatureTags.some(tag => tag.name === hint.name))];
        let state = s;
        if (hints.length && typeof deps.registerCreatureProfiles === 'function') {
            try {
                const registered = await deps.registerCreatureProfiles(hints);
                if (registered?.ok && registered.changed) state = { ...s, sceneAssets: readSettings(guard.signal).sceneAssets };
            } catch { /* 登记失败不阻断出图。 */ }
        }
        const assets = state.sceneAssets;
        const known = new Set([...Object.keys(assets.characterDna || {}), ...Object.keys(assets.characters || {}), ...Object.keys(assets.characterOutfits || {})]);
        // 与战斗面板一致：候选名逐个试（含模糊兜底的已登记名），任一候选已有立绘即视为有图。
        const registered = knownCharacterNames(assets);
        targets = targets.map(target => ({ ...target, candidates: [...new Set([...target.candidates, ...fuzzyPortraitNames(target.raw, registered)])] }));
        const match = matchContext(state, floor, { scenes: [], characters: targets.flatMap(target => target.candidates) }, false);
        await match.hydrate();
        const missing = new Set(collectAssetNeeds({ characters: targets.flatMap(target => target.candidates) }, match, { sprite: true }).map(need => need.name));
        const lacking = targets.filter(target => target.candidates.every(name => missing.has(name)));
        // 已有图的名字算备好；判定为人类的对手档案已删，仍按人类流程补图，重试时不能因「不认识」被筛掉。
        const settled = targets.filter(target => !lacking.includes(target)).map(target => target.base);
        const wanted = lacking.filter(target => {
            const key2 = canonicalOf(target.base);
            const dna = assets.characterDna?.[key2] || assets.characterDna?.[target.base];
            return creatureOf(dna) || known.has(key2) || known.has(target.base) || spokenKeys.has(key2)
                || judgedHuman.has(`${floor.chatId}|${target.base}`);
        });
        if (!wanted.length) return { ok: true, reason: 'nothing-missing' };
        const needs = wanted.map(target => ({ type: 'sprite', name: target.base }));
        attachCharacterDna(needs, assets);
        const spriteNeeds = needs;
        state = await judgeAutoCreatureForms(needs, spriteNeeds, state, floor, messageId);
        // 形态判定失败被剔除的对手不算备好，留给下次重试。
        if (!needs.length) return { ok: false, reason: 'form-judge-failed', settled };
        let backend = describeTask(guard.signal);
        if (!backend.ready.ok && typeof nai.waitUntilReady === 'function') {
            const ready = await nai.waitUntilReady({ signal: guard.signal, shouldStart: guard.shouldStart });
            if (!ready.ok) return ready;
            backend = describeTask(guard.signal);
        }
        if (!backend.ready.ok) return { ok: false, reason: 'backend-unavailable', error: backend.ready.error };
        let sprites = state;
        let preparedGuard;
        if (externalSource(guard.signal) && state.externalSpriteDna) {
            const prepared = await prepareExternalSpriteDna.batch({ characters: needs.map(({ name, dna }) => ({ name, dna })),
                onProgress: event => { if (event.message) report('info', event.message); },
                shouldStart: guard.shouldStart, numberedText: toReadableText(floor.text), previousText: '' });
            if (!prepared.ok) return { ...prepared, stopGeneration: true };
            for (const need of needs) need.dna = prepared.characters.find(row => row.name === need.name)?.dna;
            sprites = { ...state, sceneAssets: readSettings(guard.signal).sceneAssets };
            preparedGuard = prepared.shouldStart;
        }
        // 战斗立绘排在本楼背景与 CG 前面出图（本机 NAI 队列插队，在途请求不打断）。
        sprites = { ...sprites, taskSignal: guard.signal, paintPriority: 'high', spriteShouldStart: () => guard.shouldStart() && (!preparedGuard || preparedGuard()) };
        report('info', `第 ${messageId} 楼开战，先备战斗立绘：${needs.map(need => need.name).join('、')}`);
        const records = await generateSpriteBatch(needs.map(need => ({ need, tags: '' })), sprites, floor, key);
        const painted = records.filter(record => record.status === 'review');
        for (const record of painted) settled.push(record.name);
        emit({ chatId: floor.chatId, messageId: floor.messageId, swipeId: floor.swipeId, reason: 'combat-prewarm' });
        return { ok: painted.length === records.length, reason: 'combat-prewarm', count: painted.length, settled };
    }

    async function processMessage(messageId, { manual = false } = {}) {
        const s = readSettings();
        if (manual) s.auto.assets = { ...s.auto.assets, spriteEnabled: true, backgroundEnabled: true };
        if (!s.auto.assets.spriteEnabled && !s.auto.assets.backgroundEnabled) return { ok: true, reason: 'disabled' };
        if (!s.sceneAssets.enabled) return { ok: true, reason: 'scene-assets-disabled' };
        const floor = messageHost.readFloor(messageId);
        // 手动可补旧楼的素材（续读停在旧楼时）；自动仍只认最新楼。
        if (!floor || !floor.isAi || !(floor.isLatest || manual) || !floor.chatId || !floor.text.trim()) {
            return { ok: true, reason: 'not-eligible' };
        }
        const key = floorKeyOf(floor);
        // 开战楼：敌方与友方立绘不等本楼补全，先于其他素材单独预热。
        if (!manual && floor.isLatest) prewarmCombatSprites(Number(messageId), floor).catch(() => {});
        if (locks.has(key)) {
            if (!manual && runningFloors.has(key) && runningFloors.get(key) !== floor.text)
                pendingFloors.set(key, floor.text);
            return locks.get(key);
        }
        const job = (async () => {
            let current = floor, config = s, result, refresh = false;
            do {
                pendingFloors.delete(key);
                runningFloors.set(key, current.text);
                const shouldStart = () => !stopped && messageHost.getChatId() === current.chatId
                    && floorKeyOf(messageHost.readFloor(Number(messageId)) || {}) === key;
                const target = bindImageTaskTarget({ signal: recoveryController.signal,
                    subscribe: messageHost.on?.bind(messageHost), isCurrent: shouldStart });
                const input = { signal: target.signal, shouldStart: target.shouldStart };
                const execute = guarded => recoverOperation(() => run(Number(messageId), current, key,
                    readSettings(guarded.signal), manual, refresh), {
                    retryUnchanged: false,
                    signal: guarded.signal, isActive: guarded.shouldStart,
                    onRecover: () => report('info', '素材任务正在自动恢复'),
                });
                try { result = await (typeof llm?.runImageTask === 'function'
                    ? llm.runImageTask(input, execute) : execute(input)); }
                finally { target.release(); }
                // 只消费成功处理期间收到的新正文通知；失败不自动重发。
                if (!result?.ok || result.stopGeneration || !pendingFloors.has(key)) break;
                const latest = messageHost.readFloor(messageId);
                if (!latest?.isAi || !latest.isLatest || floorKeyOf(latest) !== key
                    || latest.text === current.text) break;
                config = readSettings();
                if (!config.sceneAssets.enabled
                    || (!config.auto.assets.spriteEnabled && !config.auto.assets.backgroundEnabled)) break;
                current = latest;
                refresh = true;
            } while (true);
            return result;
        })()
            .catch((error) => {
                if (error.code === 'media-metadata-stale') return { ok: false, reason: 'stale-chat' };
                retryTarget = { chatId: floor.chatId, messageId: Number(messageId), manual };
                report('error', `素材生成异常：${(error && error.message) || error}`);
                return { ok: false, reason: 'error', error: '素材生成失败' };
            })
            .then(result => { if (result.ok && retryTarget?.chatId === floor.chatId && retryTarget?.messageId === Number(messageId)) retryTarget = null; return result; })
            .finally(() => { releaseDayBases(key); locks.delete(key); runningFloors.delete(key); pendingFloors.delete(key); });
        locks.set(key, job);
        return job;
    }

    // 写记录会把整组页索引作废，而本函数是同步读：页索引不在时退回缓存里已有的单条记录，
    // 否则刚生成完的素材当帧读回来是空的，要等下一次异步 query 才显示。
    function reviewPage(floorKey) {
        const chatId = currentChat();
        if (!chatId || !floorKey || stopped) return null;
        const options = { chatId, floorKey, types: ['background', 'sprite'], statuses: ['review'], limit: 24 };
        const page = tempCache.peekQuery(options);
        if (page) return page;
        const records = tempCache.values()
            .filter((record) => record.chatId === chatId && record.floorKey === floorKey && record.status === 'review')
            .slice(0, options.limit);
        return { records, total: records.length, hasNext: false, hasPrevious: false };
    }
    function listReview(floorKey) {
        return (reviewPage(floorKey)?.records || []).map(record => ({ ...record, url: tempUrl(record) }));
    }
    // 立绘在角色页、背景在场景页分开确认，各自翻页。
    const tempTypesOf = (type) => (type === 'sprite' || type === 'background' ? [type] : ['background', 'sprite']);
    function tempPageOptions(type) {
        return { chatId: currentChat(), types: tempTypesOf(type), statuses: [...ACTIVE_TEMP_STATUSES], limit: 24, includeTotal: true, ...(tempCursor[type || 'all'] || {}) };
    }
    function tempPage(type) {
        if (stopped || !messageHost.getChatId()) return { records: [], total: 0, hasNext: false, hasPrevious: false };
        const options = tempPageOptions(type);
        const page = tempCache.peekQuery(options);
        if (page) return { ...page, loading: false, error: tempCache.status().error };
        // 页索引会被写记录作废，而本函数是同步读：退回缓存里已有的单条记录，
        // 否则刚生成完的素材当帧读回来是空的。翻过页时不兜底，避免把整批记录当第一页。
        const cursor = tempCursor[type || 'all'] || {};
        const paged = cursor.afterKey || cursor.beforeKey;
        const types = tempTypesOf(type);
        const records = paged ? [] : tempCache.values().filter((record) => ACTIVE_TEMP_STATUSES.has(record.status) && types.includes(record.type)).slice(0, options.limit);
        return { records, total: records.length, hasNext: false, hasPrevious: false, loading: tempCache.status().pending, error: tempCache.status().error };
    }
    function listTemp(type) { return tempPage(type).records.map(record => ({ ...record, url: tempUrl(record) })); }
    async function changeTempPage(direction, type) {
        const page = tempPage(type);
        const slot = type || 'all';
        if (direction === 'next' && page.hasNext && page.lastKey) tempCursor[slot] = { afterKey: page.lastKey };
        else if (direction === 'previous' && page.hasPrevious && page.firstKey) tempCursor[slot] = { beforeKey: page.firstKey };
        else tempCursor[slot] = {};
        return tempCache.query(tempPageOptions(type), { fresh: true });
    }
    async function retryMetadata() {
        const target = retryTarget;
        tempCache.clear();
        if (messageHost.getChatId()) await Promise.all(['sprite', 'background'].map(type => tempCache.query(tempPageOptions(type), { fresh: true })));
        if (target && target.chatId === messageHost.getChatId()) return processMessage(target.messageId, { manual: target.manual });
        return { ok: true };
    }
    async function readRecord(key) {
        const chatId = currentChat();
        return chatId && !stopped ? tempCache.read(chatId, key) : null;
    }

    async function setStatus(key, status, expected) {
        const record = await readRecord(key);
        if (!record) return { ok: false, reason: 'not-found' };
        if (expected && (record.imageId !== expected.imageId || record.status !== expected.status
            || (Object.hasOwn(expected, 'updatedAt') && record.updatedAt !== expected.updatedAt))) {
            return { ok: false, reason: 'DNA_ADOPTION_CONFLICT' };
        }
        const next = { ...record, status, updatedAt: now() };
        if (status === 'discarded') next.imageId = '';
        await store.putAsset(next);
        if (!stopped) tempCache.remember(next);
        if (status === 'discarded' && record.imageId) {
            const deleted = await deleteImagesImpl([record.imageId]);
            if (!deleted.ok) return deleted;
            if (!deleted.retainedIds?.includes(record.imageId)) next.imageId = '';
        }
        emit({ chatId: record.chatId, key, reason: status });
        return { ok: true, record: next };
    }

    async function deleteImages(ids) {
        return deleteImagesImpl(ids);
    }

    // 遮罩编辑器读取：legacy 记录（无原图）只可查看，editable 为 false。
    async function getEditableImage(imageId) {
        const record = normalizeGeneratedImageRecord(await store.getImage(imageId, { fields: '*' }));
        if (!record) return { ok: false, reason: 'not-found' };
        const metadata = typeof store.getImageRecord === 'function' ? await store.getImageRecord(imageId) : record;
        if (IMAGE_FIELDS.some(field => metadata?.[field] && !record[field])) return { ok: false, reason: 'image-read-failed' };
        return { ok: true, record, editable: !isLegacyGeneratedImage(record) };
    }

    // 保存修复结果：按 revision 原子更新；成功后刷新内存缓存并通知重渲染，失败不改任何字段。
    async function saveMatteEdit(imageId, expectedRevision, patch, options = {}) {
        if (!store || typeof store.updateImage !== 'function') return { ok: false, reason: 'update-unsupported' };
        const linked = linkRecoverySignals([recoveryController.signal, options.signal]);
        let result, attemptedRevision;
        try { result = await recoverOperation(async () => {
            const record = await store.getImageRecord?.(imageId) || await store.getImage(imageId);
            attemptedRevision = record?.revision ?? expectedRevision;
            return store.updateImage(imageId, attemptedRevision, patch, now());
        }, { repeatable: 'save', signal: linked.signal, isActive: () => !stopped,
            repair: async result => {
                if (!['stale-revision', 'revision-conflict'].includes(result?.reason)) return;
                const latest = await store.getImageRecord?.(imageId) || await store.getImage(imageId);
                return { changed: Boolean(latest && latest.revision !== attemptedRevision) };
            },
            shouldRecover: value => !['source-unavailable', 'not-found', 'empty-result'].includes(value?.reason) });
        } finally { linked.release(); }
        if (!result || !result.ok) return result || { ok: false, reason: 'update-failed' };
        invalidateThumb(imageId);
        rememberImage(imageId, result.record.dataUrl);
        emit({ imageId, reason: 'matte-edited', revision: result.record.revision });
        return { ok: true, revision: result.record.revision };
    }

    async function deleteImagesImpl(ids) {
        const wanted = [...new Set(ids || [])].filter(Boolean);
        if (!wanted.length) return { ok: true };
        // 整批预检后，每张实际删除前再次读取；文件适配器将复核下沉至异步读图之后。
        const readHeld = async () => {
            const held = new Set();
            if (deps.readProtectedImageIds) {
                const extra = await deps.readProtectedImageIds();
                if (!Array.isArray(extra)) throw new Error('image-reference-unavailable');
                for (const id of extra) held.add(id);
            }
            for (const id of collectGeneratedImageIds(readSettings().sceneAssets)) held.add(id);
            return held;
        };
        let held;
        try { held = await readHeld();
        } catch { return { ok: false, reason: 'image-reference-unavailable' }; }
        let failed = false;
        const retainedIds = [];
        for (const id of wanted) {
            let referenceFailed = false;
            const beforeDelete = async () => {
                try { return !(await readHeld()).has(id); }
                catch { referenceFailed = true; throw new Error('image-reference-unavailable'); }
            };
            try {
                if (held.has(id) || !(await beforeDelete())) {
                    retainedIds.push(id);
                    continue;
                }
                const result = await store.deleteImage(id, { beforeDelete });
                if (result?.retained === true || result?.retained?.length) { retainedIds.push(id); continue; }
                forgetImage(id);
                failedImages.delete(id);
                invalidateThumb(id);
            } catch {
                if (referenceFailed) return { ok: false, reason: 'image-reference-unavailable' };
                failed = true;
            }
        }
        return failed ? { ok: false, reason: 'image-delete-failed' }
            : { ok: true, ...(retainedIds.length && { retainedIds, retained: retainedIds }) };
    }

    // 下载用：取 IGS 实际存储的图片 dataUrl（立绘为裁边后的版本），找不到返回空串。
    async function getImageDataUrl(id) {
        const key = String(id || '');
        if (!key) return '';
        const record = await store.getImage(key, { fields: ['dataUrl'], original: true });
        return record && record.dataUrl ? record.dataUrl : '';
    }

    // 内置 NAI 原生透明受独立开关和模型能力双重约束；外部来源保留各自策略。
    function expressionPaintMeta({ template = false, signal, creature } = {}) {
        const s = { ...readSettings(signal), taskSignal: signal };
        const via = describeTask(signal).via;
        const transparent = spriteTransparent(s);
        // 非人角色使用独立的固定词、取景与画布。
        if (creature) return creaturePaintMeta(creature, { transparent, whiteBackground: (via === 'nai' || via === 'dbgen') && !transparent, matteColor: s.matteColor,
            ...(!template && { positiveContext: s.auto.nai.artistPrefix }), spriteSize: s.auto.assets.spriteSize, signal });
        const slot = buildAssetSlot(
            { need: { type: 'sprite', name: '' }, tags: '', uc: '' },
            {
                transparent,
                whiteBackground: (via === 'nai' || via === 'dbgen') && !transparent,
                matteColor: s.matteColor,
                templates: s.auto.assets.templates,
                fixedSpritePrompts: template,
                scheme: s.promptScheme,
                ...(!template && { positiveContext: s.auto.nai.artistPrefix }),
            },
        );
        const prompts = template ? { positive: slot.scene, negative: slot.sceneUc } : expressionSpritePrompts(slot.scene, slot.sceneUc, s.promptScheme);
        return {
            size: s.auto.assets.spriteSize,
            imageKind: 'sprite',
            userPrompts: { positive: prompts.positive, negative: prompts.negative },
            transparent,
            ...(signal && { signal }),
        };
    }

    // 模板及手改定稿绕过旧正文组合；身份只由 image-backend 的准备入口展开。
    function saveOutfitDna(save, clothing, { signal, shouldStart } = {}) {
        return recoverOperation(() => save(clothing), {
            repeatable: 'save',
            signal: signal || recoveryController.signal,
            isActive: () => !stopped && (!shouldStart || shouldStart()),
        });
    }

    async function paintExpressionCaption(...args) {
        const options = args[4] || {};
        return recoverOperation(() => paintExpressionCaptionOnce(...args), {
            retryUnchanged: false,
            signal: options.signal || recoveryController.signal,
            isActive: () => !stopped && (!options.shouldStart || options.shouldStart()),
            onRecover: ({ attempt }) => { if (attempt === 1) report('info', '正在自动续接本张立绘'); },
        });
    }

    async function paintExpressionCaptionOnce(name, mood, caption, dna, { look = '', seed, nsfw = false, exact = false, characterMeta, writtenFromDna = false, templateInput, paintMeta, history, signal, shouldStart, outfitName = '', identityDna } = {}) {
        seed = spriteSeed(name, seed, signal);
        const finalEdit = exact && usesCharacterTemplates(taskBackend(signal), dna);
        const protocol = templateInput || (finalEdit ? { caption, captionMode: 'final' } : null);
        const creature = Boolean(creatureOf(dna));
        let upright = caption;
        if (!externalSource(signal) && !protocol && !exact && !creature) upright = uprightSpriteCaption(caption, schemeFor(signal)) || caption;
        const rawMeta = paintMeta || expressionPaintMeta({ signal });
        const { userPrompts, ...sendMeta } = rawMeta;
        const meta = { ...(protocol || externalSource(signal) ? sendMeta : rawMeta), promptKind: creature ? 'creature' : mood === '默认' ? 'sprite' : 'expression' };
        const stopped = () => Boolean(signal?.aborted)
            || (typeof shouldStart === 'function' && shouldStart() !== true);
        if (stopped()) return { mood, ok: false, reason: 'stale-target', error: '已停止', caption,
            ...characterPromptRecovery(templateInput), ...(exact && { edited: true }),
            ...(characterMeta !== undefined && { characterMeta }) };
        let painted;
        const paintStartedAt = Date.now();
        try {
            painted = await generateCaption(inheritImageTaskLease(protocol, { ...meta, caption: upright, ...(seed != null && { seed }),
                ...(protocol || {}), ...(signal && { signal }),
                ...(shouldStart && { shouldStart }),
                ...(characterMeta !== undefined && { characterMeta }),
                preciseRefCharacters: [name],
                isOutfitChange: Boolean(outfitName),
                ...((!externalSource(signal) && hasSpriteDna(dna)) || exact ? { replaceCharacterKeywords: false } : {}) }));
        } catch (error) {
            painted = { ok: false, error: (error && error.message) || '出图失败' };
        }
        if (stopped()) painted = { ok: false, reason: 'stale-target', error: '目标已变化，未接收迟到图片' };
        if (!painted || !painted.ok || !painted.dataUrl) {
            return {
                mood,
                ok: false,
                error: (painted && painted.error) || '出图失败',
                ...(painted?.reason && { reason: painted.reason }),
                ...(painted?.stopGeneration && { stopGeneration: true }),
                ...(painted?.recoveryStopped && { recoveryStopped: true }),
                prompt: storedPromptFromResult(painted, upright),
                caption: protocol?.caption || upright,
                ...characterPromptRecovery(templateInput), ...(exact && { edited: true }),
                ...(characterMeta !== undefined && { characterMeta }),
            };
        }
        const imageId = newId();
        const createdAt = now();
        const paintDoneAt = Date.now();
        const image = await buildSpriteImageRecord(imageId, painted.dataUrl, meta.transparent, createdAt);
        const matteDoneAt = Date.now();
        if (builtinSeeds(signal)) image.seed = resolveImageSeed(painted.seed ?? seed);
        let prompt = storedPromptFromResult(painted, upright);
        if (!externalSource(signal) && exact && history && prompt) prompt = { ...promptProvenance(history), ...prompt, captionMode: 'final' };
        if (prompt) { image.prompt = prompt; Object.assign(image, promptProvenance(prompt)); }
        if (exact) { image.promptEdited = true; if (!externalSource(signal)) image.captionMode = 'final'; }
        if (painted.characterMeta || characterMeta) image.characterMeta = painted.characterMeta || characterMeta;
        if (painted.dnaCandidates !== undefined) image.dnaCandidates = structuredClone(painted.dnaCandidates);
        Object.assign(image, characterPromptRecovery(templateInput));
        if (!exact && templateInput?.expression !== undefined) image.expression = structuredClone(templateInput.expression);
        if (!templateInput && !exact) image.generationTarget = { characterKey: name, outfitName,
            dna: normalizeCharacterDna(identityDna ?? dna) };
        Object.assign(image, spriteAdoptionEvidence(templateInput, painted));
        Object.assign(image, outfitAdoptionEvidence(templateInput, painted));
        // 保存重试用尽时 recoverOperation 会直接抛错：不接住的话整批异常中止，本批已存好的图也回不到设置里。
        let saved;
        try { saved = await persistGeneratedImage(image); }
        catch (error) { saved = { ...(error?.result || {}), ok: false, saveError: error }; }
        report('info', `立绘计时（${name}·${mood}）：出图 ${secs(paintDoneAt - paintStartedAt)}，抠图 ${secs(matteDoneAt - paintDoneAt)}，保存 ${secs(Date.now() - matteDoneAt)}${saved?.timing ? `（恢复 ${secs(saved.timing.restore)}、上传图片 ${secs(saved.timing.upload)}、等同步并写记录 ${secs(saved.timing.write)}）` : ''}`);
        // 没存上就不能报成功：否则格子会指向一张不存在的图，已画好的表情也看不到。
        if (saved?.ok === false) {
            const cancelled = saved.cancelled === true;
            const failure = saved.saveError ? { ...saved, error: saved.error || saved.saveError } : saved;
            const quota = isQuotaError(saved.saveError) || /quota|存储.*满|空间不足/i.test(recoveryFailureText(failure));
            return { mood, ok: false, reason: cancelled ? 'cancelled' : 'image-save-failed', stopGeneration: true, recoveryStopped: true,
                error: cancelled ? '已停止' : quota ? IMAGE_STORAGE_FULL_MESSAGE : `图片保存失败：${recoveryFailureText(failure)}`,
                prompt, caption: protocol?.caption || upright,
                ...characterPromptRecovery(templateInput), ...(exact && { edited: true }),
                ...(characterMeta !== undefined && { characterMeta }) };
        }
        rememberImage(imageId, image.dataUrl);
        return { mood, ok: true, imageId, prompt, name, characterMeta: image.characterMeta,
            ...(isImageSeed(image.seed) && { seed: image.seed }),
            ...promptProvenance(image), ...characterPromptRecovery(image),
            ...(image.outfitContext && { outfitContext: structuredClone(image.outfitContext) }),
            ...(image.identityContext && { identityContext: structuredClone(image.identityContext) }) };
    }

    const DIRECTOR_EMOTIONS = { 平和: 'neutral', 喜悦: 'happy', 愤怒: 'angry', 悲伤: 'sad', 惊讶: 'surprised', 害羞: 'shy',
        紧张: 'nervous', 思考: 'thinking', 爱恋: 'love', 嫌弃: 'disgusted', 得意: 'smug', 冷淡: 'bored', 大笑: 'laughing',
        哭泣: 'sad', 不满: 'irritated', 无奈: 'tired', 心虚: 'embarrassed', 委屈: 'hurt', 怀疑: 'confused',
        害怕: 'scared', 兴奋: 'excited', 担忧: 'worried', 坚定: 'determined', 调皮: 'playful' };

    function directorEmotionOf(mood, nsfw) {
        const label = String(mood || '').trim();
        if (!label || label === '默认' || label === '裸体') return null;
        const group = resolvePresetGroup(label) || label;
        if (group === '默认' || group === '裸体') return null;
        const emotion = group === '动情' ? (nsfw ? 'aroused' : 'love') : DIRECTOR_EMOTIONS[group];
        if (!emotion) return null;
        const extra = [group === '哭泣' ? 'tears, crying' : '', moodPresetTags(group, { nsfw })].filter(Boolean).join(', ');
        return { emotion, extra };
    }

    function loadImageElement(dataUrl) {
        return new Promise((resolve, reject) => {
            const el = new (deps.global?.Image || globalThis.Image)();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error('原图读取失败'));
            el.src = dataUrl;
        });
    }

    // 带透明通道的原图先铺白底再转 PNG；同时留下原图的透明度，出图后套回去，不再走自动抠图。
    async function flattenForDirector(dataUrl) {
        const doc = deps.global?.document || globalThis.document;
        if (!doc?.createElement) throw new Error('当前环境无法处理图片');
        const img = await loadImageElement(dataUrl);
        const width = img.naturalWidth || img.width, height = img.naturalHeight || img.height;
        const canvas = doc.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const pixels = ctx.getImageData(0, 0, width, height).data;
        const alpha = new Uint8ClampedArray(width * height);
        let transparent = false;
        for (let i = 0; i < alpha.length; i += 1) {
            alpha[i] = pixels[i * 4 + 3];
            if (alpha[i] < 255) transparent = true;
        }
        ctx.globalCompositeOperation = 'destination-over';
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, width, height);
        return { base64: canvas.toDataURL('image/png').replace(/^data:[^,]*,/, ''), width, height,
            alpha: transparent ? alpha : null };
    }

    // 边缘重新抠：导演工具会让发丝挪动几个像素，直接套原透明度会在发梢留下毛刺。
    // 原图实心内部保持不透明；轮廓附近 3 像素内按白底反推透明度，颜色取邻近实心像素校正，离实心区太远的一律透明。
    function refineDirectorEdge(data, alpha, width, height) {
        const R = 3;
        const next = new Uint8ClampedArray(alpha.length);
        const solid = i => alpha[i] === 255;
        for (let y = 0; y < height; y += 1) {
            for (let x = 0; x < width; x += 1) {
                const i = y * width + x, o = i * 4;
                const inner = solid(i) && (x === 0 || solid(i - 1)) && (x === width - 1 || solid(i + 1))
                    && (y === 0 || solid(i - width)) && (y === height - 1 || solid(i + width));
                if (inner) { next[i] = 255; continue; }
                let n = 0, rr = 0, gg = 0, bb = 0;
                for (let dy = -R; dy <= R; dy += 1) {
                    const yy = y + dy;
                    if (yy < 0 || yy >= height) continue;
                    for (let dx = -R; dx <= R; dx += 1) {
                        const xx = x + dx;
                        if (xx < 0 || xx >= width) continue;
                        const j = yy * width + xx;
                        if (!solid(j)) continue;
                        const q = j * 4;
                        if (Math.min(data[q], data[q + 1], data[q + 2]) > 235) continue;
                        n += 1; rr += data[q]; gg += data[q + 1]; bb += data[q + 2];
                    }
                }
                if (!n) { next[i] = 0; continue; }
                const ref = [rr / n, gg / n, bb / n];
                const refMin = Math.min(...ref);
                const own = Math.min(data[o], data[o + 1], data[o + 2]);
                // 浅色前景（白衣、白发）和白底分不开，沿用原图透明度。
                const k = 255 - refMin < 40 ? alpha[i] / 255
                    : Math.max(0, Math.min(1, (255 - own) / (255 - refMin)));
                if (k < 0.06) { next[i] = 0; continue; }
                next[i] = Math.round(k * 255);
                for (let c = 0; c < 3; c += 1) {
                    data[o + c] = k > 0.35 ? (data[o + c] - 255 * (1 - k)) / k : ref[c];
                }
            }
        }
        for (let i = 0; i < next.length; i += 1) data[i * 4 + 3] = next[i];
    }

    // 清白底残影：导演工具挪了手臂等部位后，原轮廓里空出来的地方是白底，按原透明度会留成白色剪影。
    // 从原图透明处出发，沿新图里连成片的近白像素往里清，碰到线稿或有颜色的像素就停；清掉区域边上的浅色像素做 1 像素过渡。
    function clearDirectorWhiteGhost(raw, data, alpha, width, height) {
        const nearWhite = (i) => {
            const o = i * 4, r = raw[o], g = raw[o + 1], b = raw[o + 2];
            return Math.min(r, g, b) >= 236 && Math.max(r, g, b) - Math.min(r, g, b) <= 14;
        };
        const cleared = new Uint8Array(alpha.length);
        const queue = new Int32Array(alpha.length);
        let head = 0, tail = 0;
        for (let i = 0; i < alpha.length; i += 1) if (alpha[i] === 0) { cleared[i] = 1; queue[tail++] = i; }
        while (head < tail) {
            const i = queue[head++], x = i % width;
            const near = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width];
            for (const j of near) {
                if (j < 0 || j >= alpha.length || cleared[j] || !nearWhite(j)) continue;
                cleared[j] = 1; data[j * 4 + 3] = 0; queue[tail++] = j;
            }
        }
        for (let i = 0; i < alpha.length; i += 1) {
            if (cleared[i] || data[i * 4 + 3] === 0) continue;
            const x = i % width;
            const touches = (x > 0 && cleared[i - 1]) || (x < width - 1 && cleared[i + 1])
                || (i >= width && cleared[i - width]) || (i + width < alpha.length && cleared[i + width]);
            if (!touches) continue;
            const o = i * 4, own = Math.min(raw[o], raw[o + 1], raw[o + 2]);
            if (own > 200) data[o + 3] = Math.round(data[o + 3] * Math.max(0, Math.min(1, (255 - own) / 55)));
        }
    }

    // 按原图透明度还原并裁掉透明留白：不依赖自动抠图开关，尺寸与默认立绘一致。
    // 半透明边缘按铺白底的比例去掉白色；接近纯白的边缘像素视为底色直接去掉，避免错位时漏出白边。
    async function restoreDirectorAlpha(dataUrl, flat) {
        const doc = deps.global?.document || globalThis.document;
        const img = await loadImageElement(dataUrl);
        const { width, height, alpha } = flat;
        const returnedWidth = img.naturalWidth || img.width, returnedHeight = img.naturalHeight || img.height;
        if (returnedWidth !== width || returnedHeight !== height)
            report('info', `导演工具返回尺寸 ${returnedWidth}x${returnedHeight}，原图 ${width}x${height}，已缩放对齐`);
        const canvas = doc.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, width, height);
        const frame = ctx.getImageData(0, 0, width, height);
        const data = frame.data;
        const raw = new Uint8ClampedArray(data);
        refineDirectorEdge(data, alpha, width, height);
        clearDirectorWhiteGhost(raw, data, alpha, width, height);
        ctx.putImageData(frame, 0, 0);
        const bounds = findOpaqueBounds(frame);
        if (!bounds) return canvas.toDataURL('image/png');
        const out = doc.createElement('canvas');
        out.width = bounds.width; out.height = bounds.height;
        out.getContext('2d').drawImage(canvas, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, bounds.width, bounds.height);
        return out.toDataURL('image/png');
    }

    // 返回本次能否走导演工具；不能时带上原因，供生成前提示。
    function directorExpressionStatus({ enabled } = {}) {
        try {
            if ((typeof enabled === 'boolean' ? enabled : readSettings().auto.nai.expressionRoute === 'director') !== true) return { ok: false, reason: '未开启「使用NAI导演工具」' };
            if (typeof emotionPaint !== 'function') return { ok: false, reason: '当前图像来源不支持导演工具' };
            const capability = nai?.describeEmotion?.();
            if (capability?.supported !== true) return { ok: false, reason: capability?.message || '当前图像来源不支持导演工具' };
            return { ok: true, reason: '' };
        } catch (error) { return { ok: false, reason: (error && error.message) || '无法读取导演工具设置' }; }
    }

    function supportsDirectorExpressions() {
        return directorExpressionStatus().ok;
    }

    async function paintDirectorExpressions({ name, moods, baseImageId, nsfw = false, note = '', onProgress, signal, shouldStart } = {}) {
        const labels = (Array.isArray(moods) ? moods : []).map(item => String(item || '').trim()).filter(Boolean);
        const stopped = () => Boolean(signal?.aborted) || (typeof shouldStart === 'function' && shouldStart() !== true);
        const unmapped = [], plan = [];
        for (const mood of labels) {
            const hit = directorEmotionOf(mood, nsfw === true);
            if (hit) plan.push({ mood, ...hit }); else unmapped.push(mood);
        }
        if (!plan.length) return { ok: true, items: [], unmapped, stopped: false };
        if (typeof emotionPaint !== 'function') return { ok: false, error: '当前图像来源不能使用导演工具' };
        // 只读需要的那一张：全部字段会把原图、透明图、遮罩等文件全从酒馆读一遍。
        const startedAt = Date.now();
        let source = '';
        try { source = (await store.getImage(baseImageId, { fields: ['originalDataUrl'], original: true }))?.originalDataUrl || ''; } catch { source = ''; }
        if (!source) {
            try { source = (await store.getImage(baseImageId, { fields: ['dataUrl'] }))?.dataUrl || ''; } catch { source = ''; }
        }
        if (!source) return { ok: false, error: '找不到默认立绘原图' };
        const readAt = Date.now();
        let flat;
        try { flat = await flattenForDirector(source); }
        catch (error) { return { ok: false, error: (error && error.message) || '原图处理失败' }; }
        report('info', `导演工具准备：读取底图 ${secs(readAt - startedAt)}，铺白底 ${secs(Date.now() - readAt)}（${flat.width}x${flat.height}）`);
        const items = [];
        let halted = false;
        for (let i = 0; i < plan.length; i += 1) {
            const { mood, emotion, extra } = plan[i];
            if (halted || stopped()) { items.push({ mood, ok: false, error: '已停止' }); continue; }
            reportExpressionProgress(onProgress, { phase: 'paint', done: i + 1, total: plan.length, mood });
            let painted;
            try {
                const tags = [extra, String(note || '').trim()].filter(Boolean).join(', ');
                painted = await emotionPaint({ prompt: tags ? `${emotion};;${tags}` : emotion,
                    width: flat.width, height: flat.height, imageBase64: flat.base64,
                    ...(signal && { signal }), ...(shouldStart && { shouldStart }) });
            } catch (error) { painted = { ok: false, error: (error && error.message) || '导演工具生成表情失败' }; }
            if (stopped()) painted = { ok: false, reason: 'stale-target', error: '目标已变化，未接收迟到图片' };
            if (!painted?.ok || !painted.dataUrl) {
                if (painted?.stopGeneration) halted = true;
                items.push({ mood, ok: false, error: painted?.error || '导演工具生成表情失败',
                    ...(painted?.reason && { reason: painted.reason }), ...(painted?.stopGeneration && { stopGeneration: true }) });
                continue;
            }
            const imageId = newId();
            // 默认立绘是透明底时直接套回原图透明度；不透明的老图才走自动抠图。
            let output = painted.dataUrl;
            if (flat.alpha) {
                try { output = await restoreDirectorAlpha(painted.dataUrl, flat); }
                catch { output = painted.dataUrl; }
            }
            const image = await buildSpriteImageRecord(imageId, output, Boolean(flat.alpha) && output !== painted.dataUrl, now());
            image.directorSource = baseImageId;
            let saved;
            try { saved = await persistGeneratedImage(image); }
            catch (error) { saved = { ...(error?.result || {}), ok: false, saveError: error }; }
            if (saved?.ok === false) {
                const failure = saved.saveError ? { ...saved, error: saved.error || saved.saveError } : saved;
                const quota = isQuotaError(saved.saveError) || /quota|存储.*满|空间不足/i.test(recoveryFailureText(failure));
                halted = true;
                items.push({ mood, ok: false, reason: saved.cancelled === true ? 'cancelled' : 'image-save-failed', stopGeneration: true,
                    error: saved.cancelled === true ? '已停止' : quota ? IMAGE_STORAGE_FULL_MESSAGE : `图片保存失败：${recoveryFailureText(failure)}` });
                continue;
            }
            rememberImage(imageId, image.dataUrl);
            items.push({ mood, ok: true, imageId, name });
        }
        return { ok: true, items, unmapped, stopped: halted || stopped() };
    }

    function faceExpressionStatus() {
        try {
            if (typeof faceEditPaint !== 'function') return { ok: false, reason: '当前图像来源不支持局部重绘' };
            // 按「重绘模型」检查，与实际发送一致；立绘模型（如 V5 Curated）没有重绘版本也不影响只改脸部。
            const editModel = normalizeConsistencyModel(readSettings().auto.consistencyModel);
            if (!isConsistencyModelValid(editModel)) return { ok: false, reason: '重绘模型无效，请在「局部重绘」里重新选择' };
            const capability = nai?.describeEdit?.(undefined, { model: editModel });
            if (capability?.supported !== true) return { ok: false, reason: capability?.message || '当前图像来源不支持局部重绘' };
            return { ok: true, reason: '' };
        } catch (error) { return { ok: false, reason: (error && error.message) || '无法读取局部重绘设置' }; }
    }

    function drawRegion(img, width, height, sx, sy, sw, sh, white) {
        const doc = deps.global?.document || globalThis.document;
        const canvas = doc.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (white) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height); }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
        return { canvas, ctx };
    }

    function pngFromRgba(data, width, height) {
        const doc = deps.global?.document || globalThis.document;
        const canvas = doc.createElement('canvas');
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        const frame = ctx.createImageData(width, height);
        frame.data.set(data);
        ctx.putImageData(frame, 0, 0);
        return canvas.toDataURL('image/png');
    }

    // 只改脸部：脸框内局部重绘，椭圆外逐像素保持底图；透明度沿用底图，不跑抠图。
    async function paintFaceExpressions({ name, moods, baseImageId, faceBox, dna, nsfw = false, note = '', onProgress, signal, shouldStart } = {}) {
        const labels = (Array.isArray(moods) ? moods : []).map(item => String(item || '').trim()).filter(Boolean);
        const stopped = () => Boolean(signal?.aborted) || (typeof shouldStart === 'function' && shouldStart() !== true);
        const unmapped = [], plan = [];
        for (const mood of labels) {
            const hit = directorEmotionOf(mood, nsfw === true);
            if (hit) plan.push({ mood, ...hit }); else unmapped.push(mood);
        }
        if (!plan.length) return { ok: true, items: [], unmapped, stopped: false };
        if (typeof faceEditPaint !== 'function') return { ok: false, error: '当前图像来源不能局部重绘' };
        // 读当前显示的那张（与选脸窗口同一张）：脸框坐标按它算，抠过/裁过边的原图尺寸不同会错位。
        let source = '';
        try { source = (await store.getImage(baseImageId, { fields: ['dataUrl'], original: true }))?.dataUrl || ''; } catch { source = ''; }
        if (!source) {
            try { source = (await store.getImage(baseImageId, { fields: ['originalDataUrl'], original: true }))?.originalDataUrl || ''; } catch { source = ''; }
        }
        if (!source) return { ok: false, error: '找不到默认立绘' };
        let img, fullData, width, height, crop;
        try {
            img = await loadImageElement(source);
            width = img.naturalWidth || img.width; height = img.naturalHeight || img.height;
            fullData = drawRegion(img, width, height, 0, 0, width, height, false).ctx.getImageData(0, 0, width, height).data;
            crop = planFaceCrop(width, height, faceBox);
        } catch (error) { return { ok: false, error: (error && error.message) || '原图处理失败' }; }
        if (!crop) return { ok: false, error: '脸部位置无效' };
        const work = crop.work;
        const sourceDataUrl = drawRegion(img, work, work, crop.x, crop.y, crop.side, crop.side, true).canvas.toDataURL('image/png');
        const maskDataUrl = pngFromRgba(buildFaceMask(crop), work, work);
        const strength = normalizeConsistencyStrength(readSettings(signal).auto.consistencyStrength);
        if (!isConsistencyStrengthValid(strength)) return { ok: false, error: '重绘强度需在0.1到1之间' };
        // 显式带「重绘模型」：否则发送时按 imageKind 取立绘分类模型，与能力检查用的全局模型不一致。
        const editModel = normalizeConsistencyModel(readSettings(signal).auto.consistencyModel);
        if (!isConsistencyModelValid(editModel)) return { ok: false, error: '重绘模型无效，请在「局部重绘」里重新选择' };
        // 框外原图已锁长相，每档随机种子；DNA 只取触发词与身份，不带性格。
        const dnaParts = dna ? buildCharacterDnaPromptParts(dna) : { positive: '', negative: '' };
        const fullDna = dna ? normalizeCharacterDna(dna) : null;
        const dnaFace = fullDna ? mergePromptTags([fullDna.triggerWords, fullDna.identity]) : '';
        // 遮罩盖住整张脸，眼色只能靠提示词：从 DNA（含各景别）取眼色词加权，排在表情后面。
        const eyes = fullDna ? eyeColorTags(fullDna.triggerWords, fullDna.identity,
            ...Object.values(fullDna.views || {}).map((view) => view?.subject)).join(', ') : '';
        const items = [];
        let halted = false;
        for (let i = 0; i < plan.length; i += 1) {
            const { mood, emotion, extra } = plan[i];
            if (halted || stopped()) { items.push({ mood, ok: false, error: '已停止' }); continue; }
            reportExpressionProgress(onProgress, { phase: 'paint', done: i + 1, total: plan.length, mood });
            let painted;
            try {
                const face = mergePromptTags(`${emotion} expression`, extra);
                const rest = mergePromptTags(dnaFace, String(note || '').trim(), FACE_PRESERVE_TAGS);
                const prompt = [`1.3::${face}::`, eyes && `1.25::${eyes}::`, rest].filter(Boolean).join(', ');
                const sentTitle = `已发起脸部重绘（${name}·${mood}）：模型 ${editModel}，强度 ${strength}`;
                const sentParts = Math.max(1, Math.ceil(prompt.length / 520));
                for (let k = 0; k < sentParts; k += 1) {
                    report('info', `${sentParts === 1 ? sentTitle : `${sentTitle} ${k + 1}/${sentParts}`}
${prompt.slice(k * 520, (k + 1) * 520)}`);
                }
                painted = await faceEditPaint({ sourceDataUrl, maskDataUrl, prompt, negative: dnaParts.negative, width: work, height: work,
                    strength, model: editModel, slotArtist: true, promptKind: 'expression', imageKind: 'sprite',
                    ...(signal && { signal }), ...(shouldStart && { shouldStart }) });
            } catch (error) { painted = { ok: false, error: (error && error.message) || '脸部重绘失败' }; }
            if (stopped()) painted = { ok: false, reason: 'stale-target', error: '目标已变化，未接收迟到图片' };
            if (!painted?.ok || !painted.dataUrl) {
                if (painted?.stopGeneration) halted = true;
                items.push({ mood, ok: false, error: painted?.error || '脸部重绘失败',
                    ...(painted?.reason && { reason: painted.reason }), ...(painted?.stopGeneration && { stopGeneration: true }) });
                continue;
            }
            let output;
            try {
                const result = await loadImageElement(painted.dataUrl);
                const back = drawRegion(result, crop.side, crop.side, 0, 0, result.naturalWidth || result.width, result.naturalHeight || result.height, false);
                const merged = new Uint8ClampedArray(fullData);
                blendFaceInto(merged, width, crop, back.ctx.getImageData(0, 0, crop.side, crop.side).data);
                output = pngFromRgba(merged, width, height);
            } catch (error) {
                items.push({ mood, ok: false, error: (error && error.message) || '脸部合成失败' });
                continue;
            }
            const imageId = newId();
            // 不走抠图：底图透明度已原样保留。
            const stamp = now();
            const image = { schemaVersion: GENERATED_IMAGE_SCHEMA_VERSION, id: imageId, type: 'sprite', originalDataUrl: output, workingDataUrl: '',
                dataUrl: output, alphaMaskDataUrl: '', matteCrop: null, revision: 1, createdAt: stamp, updatedAt: stamp, faceSource: baseImageId };
            let saved;
            try { saved = await persistGeneratedImage(image); }
            catch (error) { saved = { ...(error?.result || {}), ok: false, saveError: error }; }
            if (saved?.ok === false) {
                const failure = saved.saveError ? { ...saved, error: saved.error || saved.saveError } : saved;
                const quota = isQuotaError(saved.saveError) || /quota|存储.*满|空间不足/i.test(recoveryFailureText(failure));
                halted = true;
                items.push({ mood, ok: false, reason: saved.cancelled === true ? 'cancelled' : 'image-save-failed', stopGeneration: true,
                    error: saved.cancelled === true ? '已停止' : quota ? IMAGE_STORAGE_FULL_MESSAGE : `图片保存失败：${recoveryFailureText(failure)}` });
                continue;
            }
            rememberImage(imageId, image.dataUrl);
            items.push({ mood, ok: true, imageId, name });
        }
        return { ok: true, items, unmapped, stopped: halted || stopped() };
    }

    function reportExpressionProgress(onProgress, event) {
        if (typeof onProgress === 'function') onProgress(event);
    }

    // 按 9 张分批写词：不超过 9 张一次写完，超过 9 张平分 2 批，超过 18 张平分 3 批。
    // 一批写完并逐张出完，再写下一批；某一张失败不影响后面的。
    // 插件少给某几份时只在这一批里补写；signal 中止后已画好的图保留，还没写的批不再写。
    // 内置 NAI 优先复用已入库角色种子；尚未建档时只在本批共享随机种子。
    async function generateExpressionSet({ name, basePrompt, moods, dna, outfit, note, nsfw, onProgress, signal, messageId, shouldStart, onOutfitDna } = {}) {
        const labels = (Array.isArray(moods) ? moods : []).map((item) => String(item || '').trim()).filter(Boolean);
        if (creatureOf(dna)) return generateCreatureExpressionSet({ name, moods: labels, dna, note, nsfw, onProgress, signal, messageId, shouldStart });
        if (!labels.length) return { ok: false, error: '没有表情分组' };
        if (!nai || typeof generateCaption !== 'function') {
            return { ok: false, error: '当前图像来源不能出表情差分' };
        }
        const template = usesCharacterTemplates(taskBackend(signal), dna);
        let context = singleCharacterContext(name, dna, outfit, readSettings(signal).sceneAssets);
        const paintMeta = template ? expressionPaintMeta({ template: true, signal }) : null;
        if (template) {
            const checked = preflightCharacterTask(context, 'derived', 'half_body', outfit);
            if (!checked.ok) return checked;
            dna = context[0].dna;
            outfit = outfit ? structuredClone(outfit) : outfit;
        }
        let outfitWrite;
        if (template && (!context[0].outfit.description?.trim() || !context[0].outfit.descriptionHalfBody?.trim())) {
            // 新衣装同次建立双份资料；旧衣装只从完整母版补半身视图。
            const task = characterPromptTask(context, 'derived', 'half_body', [[name]]);
            reportExpressionProgress(onProgress, { phase: 'write', done: 0, total: labels.length });
            const written = await writePrompt({ signal, ...task, imagePromptTask: 'outfit',
                description: `为角色「${name}」设计指定衣装「${context[0].outfit.name}」。参考角色资料中的性别、体型和本轮参考设定，保留已知衣装要求，逐件补全颜色、材质、剪裁与层次。outfit_name 使用「${context[0].outfit.name}」，outfit_description 只写这套衣装的完整英文穿着描述，不写人物外貌、动作或场景。${note ? `用户要求：${note}` : ''}`,
                outputs: { format: 'sprite-data' }, userPrompts: paintMeta.userPrompts,
                ...(messageId !== undefined && { messageId }),
                ...(signal && { signal }), ...(shouldStart && { shouldStart }) });
            if (!written?.ok) return written || { ok: false, error: '衣装资料提取失败' };
            const entry = written.captions?.find(item => item.slotId === 1);
            if (!entry) return { ok: false, reason: 'SPRITE_DATA_INVALID', error: '缺少本套衣装资料' };
            const prepared = prepareCharacterCaption(characterTemplateInput(entry, task.promptTask, context));
            if (!prepared.ok) return prepared;
            const clothing = prepared.outfitSnapshot?.characters?.[0];
            if (!clothing || prepared.outfitSnapshot.characters.length !== 1)
                return { ok: false, reason: 'OUTFIT_ADOPTION_CONFLICT', error: '衣装资料无法唯一绑定' };
            outfitWrite = entry;
            if (!isValidOutfitName(clothing.name)) return { ok: false, reason: 'OUTFIT_ADOPTION_CONFLICT', error: '缺少有效的衣装名称' };
            if (signal?.aborted || (shouldStart && !shouldStart()))
                return { ok: false, reason: 'stale-target', stopGeneration: true, error: '目标已变化，未保存服装 DNA' };
            if (typeof onOutfitDna === 'function') {
                const saved = await saveOutfitDna(onOutfitDna, clothing, { signal, shouldStart });
                if (!saved?.ok) return saved || { ok: false, reason: 'outfit-dna-save-failed', error: '服装 DNA 保存失败' };
            }
            outfit = { ...outfit, name: clothing.name, prompt: clothing.description,
                ...(clothing.descriptionHalfBody !== undefined && { promptHalfBody: clothing.descriptionHalfBody }) };
            context = singleCharacterContext(name, dna, outfit, readSettings(signal).sceneAssets);
            // 未提供持久化回调的独立调用保持候选来源，不冒充已保存。
            if (typeof onOutfitDna === 'function') context[0].outfits = context[0].outfits
                .filter(item => item.name !== clothing.name).concat(clothing);
        }
        if (template && labels.every(mood => mood === '默认' || mood === '平和')) {
            const entries = labels.map(mood => savedExpressionTemplate(context, mood, paintMeta.userPrompts));
            for (const entry of entries) {
                if (!entry.ok || !entry.available) return { ok: false, reason: 'OUTFIT_TEMPLATE_INVALID', error: '缺少服装 DNA' };
                const checked = prepareCharacterCaption(characterTemplateInput(entry.value, entry.value.promptTask, context));
                if (!checked.ok) return checked;
            }
            return paintExpressionCaptions({ name, items: entries.map((entry, index) => ({
                mood: labels[index], ...entry.value })).map(entry => inheritImageTaskLease(outfitWrite, entry)),
                dna, outfit, nsfw, onProgress, signal,
                ...(shouldStart && { shouldStart }) });
        }
        if (typeof writePrompt !== 'function') {
            return { ok: false, error: '当前图像来源不能写表情差分' };
        }
        const paint = {
            ...(!template && { look: expressionLookTags(basePrompt, outfit, dna),
                writtenFromDna: spritePromptNeedsWriting(dna, outfit) }),
            ...(template && { paintMeta }),
            seed: randomSeed(), outfitName: outfit?.name || '', identityDna: dna,
            nsfw: nsfw === true,
        };
        const paintDna = template ? dna : expressionPaintDna(dna, outfit);
        // 某张图没存上（空间不足等）后不再继续出图，剩下的词留给「继续生图」。
        let saveHalted = false;
        const stopped = () => saveHalted || Boolean(signal && signal.aborted)
            || (typeof shouldStart === 'function' && shouldStart() !== true);
        const items = [];
        let painted = 0;
        let writeError = '';
        for (const batch of splitExpressionWriteBatches(labels)) {
            if (stopped()) break;
            if (writeError) {
                for (const mood of batch) items.push({ mood, ok: false, error: writeError });
                continue;
            }
            let pending = batch.slice();
            // 每一批最多两轮：第一轮写这一批，第二轮只补插件漏掉的那几份。
            for (let round = 0; round < 2 && pending.length; round += 1) {
                if (stopped()) break;
                reportExpressionProgress(onProgress, { phase: 'write', done: painted, total: labels.length });
                const task = template ? characterPromptTask(context, 'derived', 'half_body', pending.map(() => [name])) : null;
                let written;
                try {
                    written = await writePrompt(inheritImageTaskLease(outfitWrite, { signal,
                        imagePromptTask: outfit?.name || outfit?.nude ? 'outfit' : 'expression',
                        description: template ? expressionFragmentDescription(pending, note, schemeFor(signal))
                            : buildExpressionDiffDescription(name, basePrompt, pending, dna, outfit, { note, nsfw: paint.nsfw,
                            transparent: template ? paintMeta.transparent : spriteTransparent(readSettings(signal)), template, includeDna: !externalSource(signal), scheme: schemeFor(signal) }),
                        ...(!template && { characterContext: context }),
                        ...(template && { ...task, outputs: { format: 'expression-fragments' }, userPrompts: paintMeta.userPrompts,
                            writingRequirements: { size: paintMeta.size, transparent: paintMeta.transparent,
                                framing: 'half_body', nsfw: paint.nsfw } }),
                        ...(messageId !== undefined && { messageId }),
                        ...(signal && { signal }),
                        ...(shouldStart && { shouldStart }),
                    }));
                } catch (error) {
                    const message = (error && error.message) || '写提示词失败';
                    if (!items.length) return { ok: false, error: message };
                    for (const mood of pending) items.push({ mood, ok: false, error: message });
                    writeError = message;
                    break;
                }
                if (!written || !written.ok) {
                    const message = (written && written.error) || '写提示词失败';
                    if (!items.length) return { ...written, ok: false, error: message, ...(stopped() && { stopped: true }) };
                    if (written?.stopGeneration || stopped()) return { ...written, ok: false, items, stopped: true };
                    for (const mood of pending) items.push({ mood, ok: false, error: message });
                    writeError = message;
                    break;
                }
                const captions = Array.isArray(written.captions) ? written.captions : [];
                if (template && typeof onOutfitDna === 'function') {
                    // 整批校验后才保存独立服装 DNA；保存失败时不发任何绘图请求。
                    let clothing;
                    for (const slot of captions) {
                        const checked = prepareCharacterCaption(characterTemplateInput(slot, task.promptTask, context));
                        if (!checked.ok) return checked;
                        const selected = checked.outfitSnapshot?.characters?.filter(c => c.characterKey === name);
                        if (selected?.length !== 1 || (outfit?.name && selected[0].name !== outfit.name))
                            return { ok: false, reason: 'OUTFIT_ADOPTION_CONFLICT', error: '服装 DNA 无法唯一绑定当前衣装' };
                        const signature = JSON.stringify([selected[0].name, selected[0].description]);
                        if (clothing && signature !== JSON.stringify([clothing.name, clothing.description]))
                            return { ok: false, reason: 'OUTFIT_ADOPTION_CONFLICT', error: '同批服装 DNA 不一致，已停止出图' };
                        clothing = selected[0];
                    }
                    if (clothing?.source === 'candidate') {
                        if (stopped()) return { ok: false, reason: 'stale-target', error: '目标已变化，未保存服装 DNA' };
                        const saved = await saveOutfitDna(onOutfitDna, clothing, { signal, shouldStart });
                        if (!saved?.ok) return saved || { ok: false, reason: 'outfit-dna-save-failed', error: '服装 DNA 保存失败' };
                        outfit = { ...outfit, name: clothing.name, prompt: clothing.description,
                            ...(clothing.descriptionHalfBody !== undefined && { promptHalfBody: clothing.descriptionHalfBody }) };
                        // 只有已确认保存成功才更新本任务基线；当前批次与后续批次共用保存值。
                        context = singleCharacterContext(name, dna, outfit, readSettings(signal).sceneAssets);
                        context[0].outfits = context[0].outfits.filter(c => c.name !== clothing.name)
                            .concat(clothing);
                        task.characterContext = structuredClone(context);
                    }
                }
                const missing = [];
                for (let i = 0; i < pending.length; i += 1) {
                    if (stopped()) {
                        // 词已经写好的带上，存成注记，之后「继续生图」不用重写。
                        for (let j = i; j < pending.length; j += 1) {
                            const left = captions.find((item) => Number(item && item.slotId) === j + 1);
                            items.push({ mood: pending[j], ok: false, error: '已停止', ...(left && left.caption && {
                                caption: left.caption, ...(template && characterPromptRecovery(
                                    characterTemplateInput(left, task.promptTask, context))) }) });
                        }
                        pending = [];
                        break;
                    }
                    const slot = captions.find((item) => Number(item && item.slotId) === i + 1);
                    const caption = slot && slot.caption;
                    if (!caption) {
                        missing.push(pending[i]);
                        items.push({ mood: pending[i], ok: false, error: '写提示词没有返回这一份' });
                        continue;
                    }
                    if (template && !slot.promptRecipe) {
                        items.push({ mood: pending[i], ok: false, reason: 'PROMPT_MODE_CONFLICT', error: '表情写词缺少动态模板' });
                        continue;
                    }
                    // 漏写的那份第二轮补画才算一张，不然补写后 done 会超过 total（14/9）。
                    painted += 1;
                    reportExpressionProgress(onProgress, { phase: 'paint', done: painted, total: labels.length, mood: pending[i] });
                    const result = await paintExpressionCaption(name, pending[i], caption, paintDna, { ...paint,
                        ...(template && { templateInput: characterTemplateInput(slot, task.promptTask, context), characterMeta: slot.characterMeta }), signal, ...(shouldStart && { shouldStart }) });
                    items.push(result);
                    if (result.reason === 'image-save-failed' || result.reason === 'cancelled') saveHalted = true;
                }
                pending = round === 0 ? missing : [];
            }
        }
        return { ok: true, items, stopped: stopped() };
    }

    // 恢复时用当前双 DNA 和独立表情重组；旧记录没有片段时仅补写表情，不发送历史动作。
    async function paintExpressionCaptions({ name, items, basePrompt, dna, outfit, nsfw, onProgress, signal, shouldStart, onOutfitDna } = {}) {
        const list = (Array.isArray(items) ? items : []).filter(item => item && item.mood && item.caption)
            .map(item => inheritImageTaskLease(item, structuredClone(item)));
        if (!list.length) return { ok: false, error: '没有写好词、还没出图的表情' };
        if (!nai || typeof generateCaption !== 'function') return { ok: false, error: '当前图像来源不能出图' };
        const paint = { look: expressionLookTags(basePrompt, outfit, dna), seed: randomSeed(), nsfw: nsfw === true,
            writtenFromDna: spritePromptNeedsWriting(dna, outfit) };
        const paintDna = expressionPaintDna(dna, outfit);
        outfit = outfit ? structuredClone(outfit) : outfit;
        let context = singleCharacterContext(name, dna, outfit, readSettings(signal).sceneAssets);
        const templateMeta = expressionPaintMeta({ template: true, signal });
        const stopped = () => Boolean(signal && signal.aborted)
            || (typeof shouldStart === 'function' && shouldStart() !== true);
        const results = [];
        let generationStopped = false;
        for (let i = 0; i < list.length; i += 1) {
            const { mood, caption } = list[i];
            if (generationStopped || stopped()) {
                results.push({ mood, ok: false, error: '已停止', caption, ...characterPromptRecovery(list[i]) });
                continue;
            }
            reportExpressionProgress(onProgress, { phase: 'paint', done: i + 1, total: list.length, mood });
            let item = list[i];
            const exact = item.edited === true || item.promptEdited === true;
            if (!exact && usesCharacterTemplates(taskBackend(signal), dna)) {
                const binding = checkSpriteRecoveryBinding(item, name, context[0].outfit.name);
                if (!binding.ok) {
                    results.push({ ...binding, mood, caption, ...characterPromptRecovery(item) });
                    continue;
                }
                const checked = preflightCharacterTask(context, 'derived', 'half_body', outfit);
                if (!checked.ok) {
                    results.push({ ...checked, mood, caption, ...characterPromptRecovery(item) });
                    continue;
                }
                if (!context[0].outfit.descriptionHalfBody?.trim()
                    || (item.expression === undefined && !['默认', '平和'].includes(mood))) {
                    const regenerated = await generateExpressionSet({ name, dna: context[0].dna, outfit,
                        moods: [mood], nsfw, onProgress, signal, shouldStart, onOutfitDna });
                    results.push(...(regenerated.items || [{ ...regenerated, mood, caption, ...characterPromptRecovery(item) }]));
                    const completed = regenerated.items?.find(result => result.ok)?.outfitSnapshot?.characters;
                    if (completed?.length === 1 && completed[0].characterKey === name
                        && completed[0].name === context[0].outfit.name && completed[0].descriptionHalfBody?.trim()) {
                        outfit = { ...outfit, name: completed[0].name, prompt: completed[0].description,
                            promptHalfBody: completed[0].descriptionHalfBody };
                        context = singleCharacterContext(name, dna, outfit, readSettings(signal).sceneAssets);
                    }
                    generationStopped = regenerated.stopped === true || regenerated.stopGeneration === true
                        || regenerated.items?.some(result => result.stopGeneration === true) === true;
                    continue;
                }
                const built = savedExpressionTemplate(context, mood, templateMeta.userPrompts,
                    { ...(item.expression !== undefined && { expression: item.expression }) });
                if (!built.ok || !built.available) {
                    results.push({ mood, ...(!built.ok ? built : { ok: false, reason: 'OUTFIT_TEMPLATE_INVALID', error: '缺少当前衣装或独立表情资料' }) });
                    continue;
                }
                item = inheritImageTaskLease(list[i], { ...built.value, mood });
            }
            const templateInput = !exact && usesCharacterTemplates(taskBackend(signal), dna) && item.promptRecipe
                ? characterTemplateInput(inheritImageTaskLease(item, { ...item, rebindOutfit: true }), item.promptTask, context) : undefined;
            results.push(await paintExpressionCaption(name, mood, caption, templateInput ? context[0].dna : paintDna,
                { ...paint, exact, history: item, signal, ...(shouldStart && { shouldStart }),
                    ...(item.characterMeta !== undefined && { characterMeta: templateInput?.characterMeta || item.characterMeta }),
                    ...(templateInput && { templateInput, paintMeta: templateMeta }) }));
            generationStopped = results.at(-1)?.stopGeneration === true;
        }
        return { ok: true, items: results, stopped: generationStopped || stopped() };
    }

    // 非人角色的姿态差分：整体姿态只改姿态与状态词，身份 DNA 原样复用，同一整套种子；没有衣装环节。
    // 完全非人形默认出四档（常态、威吓、受创、狂暴），请求里没有对应档位时按四档补齐。
    async function generateCreatureExpressionSet({ name, moods, dna, note, nsfw, onProgress, signal, messageId, shouldStart } = {}) {
        const profile = creatureOf(dna);
        if (!nai || typeof generateCaption !== 'function' || typeof writePrompt !== 'function') {
            return { ok: false, error: '当前图像来源不能出表情差分' };
        }
        if (!usesCharacterTemplates(taskBackend(signal), dna)) {
            return { ok: false, error: '非人角色的姿态差分仅支持内置 NAI 生图，当前图像来源暂不支持' };
        }
        const tiers = creatureMoodLabels(profile);
        const requested = (Array.isArray(moods) ? moods : []).filter(Boolean);
        const picked = tiers ? tiers.filter(mood => requested.includes(mood)) : requested;
        const labels = tiers ? (picked.length ? picked : tiers) : requested;
        if (!labels.length) return { ok: false, error: '没有表情分组' };
        const framing = creatureFraming(profile);
        let context = singleCharacterContext(name, dna, undefined, readSettings(signal).sceneAssets);
        const paintMeta = expressionPaintMeta({ template: true, signal, creature: profile });
        const checked = preflightCharacterTask(context, 'derived', framing);
        if (!checked.ok) return checked;
        dna = context[0].dna;
        const paint = { paintMeta, seed: randomSeed(), outfitName: '', identityDna: dna, nsfw: nsfw === true };
        let saveHalted = false;
        const stopped = () => saveHalted || Boolean(signal && signal.aborted)
            || (typeof shouldStart === 'function' && shouldStart() !== true);
        const items = [];
        let painted = 0, writeError = '';
        for (const batch of splitExpressionWriteBatches(labels)) {
            if (stopped()) break;
            if (writeError) {
                for (const mood of batch) items.push({ mood, ok: false, error: writeError });
                continue;
            }
            let pending = batch.slice();
            for (let round = 0; round < 2 && pending.length; round += 1) {
                if (stopped()) break;
                reportExpressionProgress(onProgress, { phase: 'write', done: painted, total: labels.length });
                const task = characterPromptTask(context, 'derived', framing, pending.map(() => [name]));
                let written;
                try {
                    written = await writePrompt({ signal, imagePromptTask: 'expression',
                        description: creatureExpressionDescription(name, profile, pending, { note, nsfw: paint.nsfw }),
                        ...task, outputs: { format: 'expression-fragments' }, userPrompts: paintMeta.userPrompts,
                        writingRequirements: { size: paintMeta.size, transparent: paintMeta.transparent, framing, nsfw: paint.nsfw },
                        ...(messageId !== undefined && { messageId }), ...(shouldStart && { shouldStart }) });
                } catch (error) {
                    const message = (error && error.message) || '写提示词失败';
                    if (!items.length) return { ok: false, error: message };
                    for (const mood of pending) items.push({ mood, ok: false, error: message });
                    writeError = message;
                    break;
                }
                if (!written || !written.ok) {
                    const message = (written && written.error) || '写提示词失败';
                    if (!items.length) return { ...written, ok: false, error: message, ...(stopped() && { stopped: true }) };
                    if (written?.stopGeneration || stopped()) return { ...written, ok: false, items, stopped: true };
                    for (const mood of pending) items.push({ mood, ok: false, error: message });
                    writeError = message;
                    break;
                }
                const captions = Array.isArray(written.captions) ? written.captions : [];
                const missing = [];
                for (let i = 0; i < pending.length; i += 1) {
                    if (stopped()) {
                        for (let j = i; j < pending.length; j += 1) items.push({ mood: pending[j], ok: false, error: '已停止' });
                        pending = [];
                        break;
                    }
                    const slot = captions.find((item) => Number(item && item.slotId) === i + 1);
                    if (!slot || !slot.caption) {
                        missing.push(pending[i]);
                        items.push({ mood: pending[i], ok: false, error: '写提示词没有返回这一份' });
                        continue;
                    }
                    if (!slot.promptRecipe) {
                        items.push({ mood: pending[i], ok: false, reason: 'PROMPT_MODE_CONFLICT', error: '表情写词缺少动态模板' });
                        continue;
                    }
                    painted += 1;
                    reportExpressionProgress(onProgress, { phase: 'paint', done: painted, total: labels.length, mood: pending[i] });
                    const result = await paintExpressionCaption(name, pending[i], slot.caption, dna, { ...paint,
                        templateInput: characterTemplateInput(slot, task.promptTask, context), characterMeta: slot.characterMeta,
                        signal, ...(shouldStart && { shouldStart }) });
                    items.push(result);
                    if (result.reason === 'image-save-failed' || result.reason === 'cancelled') saveHalted = true;
                }
                pending = round === 0 ? missing : [];
            }
        }
        return { ok: true, items, stopped: stopped() };
    }

    // 非人角色的默认立绘：已有完整身份时直接用程序模板重画，缺资料时写词；没有衣装环节。
    async function generateCreatureSprite({ name, dna, note = '', caption, exact = false, onProgress, characterMeta, history, signal, shouldStart } = {}) {
        const profile = creatureOf(dna);
        const framing = creatureFraming(profile);
        const stopped = () => Boolean(signal?.aborted) || (typeof shouldStart === 'function' && shouldStart() !== true);
        const stale = () => ({ ok: false, reason: 'stale-target', stopGeneration: true, error: '角色或作用域已变化，已停止' });
        const context = singleCharacterContext(name, dna, undefined, readSettings(signal).sceneAssets);
        const meta = expressionPaintMeta({ template: true, signal, creature: profile });
        let input;
        if (exact && caption) input = { caption, captionMode: 'final' };
        else {
            const ready = preflightCharacterTask(context, 'derived', framing);
            const complete = context[0].dna.personality !== undefined
                && ['full_body', 'half_body', 'portrait'].every(view => context[0].dna.views?.[view]?.subject?.trim());
            const built = ready.ok && complete ? savedExpressionTemplate(context, '平和', meta.userPrompts, { purpose: 'sprite', framing }) : null;
            if (built?.ok && built.available) {
                input = characterTemplateInput(built.value, built.value.promptTask, context);
                characterMeta = built.value.characterMeta;
            } else {
                if (signal?.aborted) return { ok: false, error: '已停止' };
                const task = characterPromptTask(context, 'sprite', framing, [[name]]);
                const checked = preflightCharacterTask(context, task.promptTask.purpose, framing);
                if (!checked.ok) return checked;
                reportExpressionProgress(onProgress, { phase: 'write', done: 0, total: 1, mood: '平和' });
                let written;
                try {
                    written = await writePrompt({ signal, ...task, imagePromptTask: 'sprite',
                        description: creatureSingleSpriteDescription(name, profile, { note }),
                        outputs: { format: 'sprite-data' }, userPrompts: meta.userPrompts,
                        writingRequirements: { size: meta.size, transparent: meta.transparent, framing },
                        ...(shouldStart && { shouldStart }) });
                } catch (error) { return { ok: false, error: error.message || '写提示词失败' }; }
                if (stopped()) return stale();
                if (!written?.ok) return written || { ok: false, error: '写提示词失败' };
                const entry = written.captions?.find((c) => c.slotId === 1) || (!written.captions && written);
                if (!entry?.promptRecipe) return { ok: false, reason: 'PROMPT_MODE_CONFLICT', error: '立绘写词缺少动态模板' };
                input = characterTemplateInput(entry, task.promptTask, task.characterContext);
                characterMeta = entry.characterMeta;
            }
        }
        if (stopped()) return stale();
        reportExpressionProgress(onProgress, { phase: 'paint', done: 1, total: 1, mood: '平和' });
        return paintExpressionCaption(name, '平和', input.caption, dna,
            { templateInput: input, paintMeta: meta, exact, history, characterMeta, seed: randomSeed(), signal, shouldStart });
    }

    // 普通立绘重画按当前资料重组；仅手改定稿原样发送。
    async function generateExpressionImage({ name, mood, caption, exact = false, basePrompt, dna, outfit, note, nsfw, onProgress, promptRecipe, characterMeta, history, signal, promptTask, slotId, dnaCandidates, expression, shouldStart, onOutfitDna } = {}) {
        const label = String(mood || '').trim();
        if (!label) return { ok: false, error: '没有表情' };
        if (caption && (exact || usesCharacterTemplates(taskBackend(signal), dna))) {
            return paintExpressionCaptions({ name, items: [{ mood: label, caption,
                ...characterPromptRecovery({ promptRecipe, characterMeta, promptTask, slotId, dnaCandidates, expression: expression ?? history?.expression }),
                ...(exact && { edited: true }), ...(history && { ...promptProvenance(history) }) }],
                basePrompt, dna, outfit, nsfw, onProgress, signal, ...(shouldStart && { shouldStart }),
                ...(onOutfitDna && { onOutfitDna }) });
        }
        if (caption && (externalSource(signal) || exact || !spritePromptNeedsWriting(dna, outfit))) {
            reportExpressionProgress(onProgress, { phase: 'paint', done: 1, total: 1, mood: label });
            const look = expressionLookTags(basePrompt, outfit, dna);
            const item = await paintExpressionCaption(name, label, caption, expressionPaintDna(dna, outfit), { look, seed: randomSeed(),
                nsfw: nsfw === true, exact: exact === true, signal, ...(shouldStart && { shouldStart }) });
            return { ok: true, items: [item] };
        }
        return generateExpressionSet({ name, basePrompt, moods: [label], dna, outfit, note, nsfw, onProgress, signal,
            ...(shouldStart && { shouldStart }), ...(onOutfitDna && { onOutfitDna }) });
    }

    // 场景时间/天气差分：读场景原图存下的提示词，换上目标时间天气标签直接出图，不写词。
    // 内置 NAI 复用场景或原图种子；旧图缺种子时本批随机，成功采用后固定。
    async function generateSceneVariants({ baseImageId, scene, variants, onProgress, signal } = {}) {
        const list = (Array.isArray(variants) ? variants : []).filter((item) => item && (item.time || item.weather));
        if (!list.length) return { ok: false, error: '没有要画的时间/天气' };
        if (!nai || typeof generateCaption !== 'function') return { ok: false, error: '当前图像来源不能出图' };
        const stored = await getImagePrompt(baseImageId);
        if (!stored) return { ok: false, error: '场景原图没有存提示词' };
        const s = readSettings(signal);
        const seed = await backgroundSeed(scene, baseImageId, signal);
        const items = [];
        for (let i = 0; i < list.length; i += 1) {
            const { time = '', weather = '' } = list[i];
            const label = [time, weather].filter(Boolean).join('·');
            if (signal && signal.aborted) {
                items.push({ time, weather, ok: false, error: '已停止' });
                continue;
            }
            reportExpressionProgress(onProgress, { phase: 'paint', done: i + 1, total: list.length, mood: label });
            const caption = sceneVariantCaption(stored, sceneVariantTags(time, weather));
            if (!caption) {
                items.push({ time, weather, ok: false, error: '场景原图的提示词是空的' });
                continue;
            }
            let painted;
            try {
                painted = await generateCaption({ signal, caption, size: backgroundSize(s), seed, imageKind: 'background' });
            } catch (error) {
                painted = { ok: false, error: (error && error.message) || '出图失败' };
            }
            if (!painted || !painted.ok || !painted.dataUrl) {
                items.push({ time, weather, ok: false, error: (painted && painted.error) || '出图失败' });
                continue;
            }
            const imageId = newId();
            const image = { id: imageId, dataUrl: painted.dataUrl, type: 'background', createdAt: now(),
                ...(builtinSeeds(signal) && { seed: resolveImageSeed(painted.seed ?? seed) }) };
            const prompt = storedPromptFromResult(painted, caption);
            if (prompt) { image.prompt = prompt; Object.assign(image, promptProvenance(prompt)); }
            await persistGeneratedImage(image);
            rememberImage(imageId, image.dataUrl);
            emit({ imageId, assetType: 'background', reason: 'generated' });
            items.push({ time, weather, ok: true, imageId, scene, ...(isImageSeed(image.seed) && { seed: image.seed }) });
        }
        return { ok: items.some((item) => item.ok), items, stopped: Boolean(signal && signal.aborted), error: (items.find((item) => !item.ok) || {}).error || '' };
    }

    // 状态栏头像：Q 版大头，方图、不抠图，直接把图交回去，由设置页缩小后存进头像。
    async function generateCharacterAvatar({ name, dna, onProgress, signal, shouldStart } = {}) {
        const who = String(name || '').trim();
        if (!who) return { ok: false, error: '没有角色' };
        const stopped = () => Boolean(signal?.aborted) || (typeof shouldStart === 'function' && shouldStart() !== true);
        const stale = () => ({ ok: false, reason: 'stale-target', stopGeneration: true, error: '角色、衣装或作用域已变化，已停止' });
        if (stopped()) return stale();
        if (!nai || typeof writePrompt !== 'function' || typeof generateCaption !== 'function') {
            return { ok: false, error: '当前图像来源不能生成头像' };
        }
        if (usesCharacterTemplates(taskBackend(signal), dna)) {
            const context = singleCharacterContext(who, dna, undefined, readSettings(signal).sceneAssets);
            const checked = preflightCharacterTask(context, 'derived', 'portrait');
            if (!checked.ok) return checked;
            if (signal?.aborted) return { ok: false, error: '已停止' };
            const task = characterPromptTask(context, 'derived', 'portrait', [[who]]);
            reportExpressionProgress(onProgress, { phase: 'write', done: 0, total: 1, mood: '头像' });
            let written;
            try {
                written = await writePrompt({ signal, ...task,
                    imagePromptTask: 'avatar',
                    description: buildCharacterAvatarDescription(who, dna, { template: true }),
                    userPrompts: { positive: AVATAR_POSITIVE, negative: AVATAR_NEGATIVE },
                    writingRequirements: { size: AVATAR_SIZE, framing: 'portrait' },
                    ...(signal && { signal }), ...(shouldStart && { shouldStart }) });
            } catch (error) { return { ok: false, error: error.message || '写提示词失败' }; }
            if (stopped()) return stale();
            if (!written?.ok) return written || { ok: false, error: '写提示词失败' };
            const entry = written.captions?.find((c) => c.slotId === 1) || (!written.captions && written);
            if (!entry?.promptRecipe) return { ok: false, reason: 'PROMPT_MODE_CONFLICT', error: '头像写词缺少动态模板' };
            if (signal?.aborted) return { ok: false, error: '已停止' };
            reportExpressionProgress(onProgress, { phase: 'paint', done: 1, total: 1, mood: '头像' });
            let painted;
            try {
                painted = await generateCaption({ signal, ...characterTemplateInput(entry, task.promptTask, task.characterContext),
                    size: AVATAR_SIZE, imageKind: 'sprite', promptKind: 'avatar',
                    replaceCharacterKeywords: false, ...(signal && { signal }), ...(shouldStart && { shouldStart }) });
            } catch (error) { return { ok: false, error: error.message || '出图失败' }; }
            if (stopped()) return stale();
            if (!painted?.ok || !painted.dataUrl) return painted || { ok: false, error: '出图失败' };
            return { ok: true, dataUrl: painted.dataUrl,
                prompt: storedPromptFromResult(painted), ...promptProvenance(painted) };
        }
        reportExpressionProgress(onProgress, { phase: 'write', done: 0, total: 1, mood: '头像' });
        let written;
        try {
            written = await writePrompt({ signal, imagePromptTask: 'avatar', description: buildCharacterAvatarDescription(who, dna, { includeDna: !externalSource(signal), captionSlots: !externalSource(signal) && typeof llm?.prepareImagePrompt === 'function' }),
                characterContext: singleCharacterContext(who, dna, undefined, readSettings(signal).sceneAssets),
                ...(signal && { signal }), ...(shouldStart && { shouldStart }) });
        } catch (error) {
            return { ok: false, error: (error && error.message) || '写提示词失败' };
        }
        if (!written || !written.ok || !written.caption) {
            return { ...written, ok: false, error: (written && written.error) || '写提示词失败' };
        }
        if (stopped()) return stale();
        reportExpressionProgress(onProgress, { phase: 'paint', done: 1, total: 1, mood: '头像' });
        let painted;
        try {
            painted = await generateCaption({ signal,
                caption: externalSource(signal) ? written.caption : composeSpriteCaption(written.caption, dna, { scheme: schemeFor(signal) }),
                ...(!externalSource(signal) && hasSpriteDna(dna) && { replaceCharacterKeywords: false }),
                size: AVATAR_SIZE,
                imageKind: 'sprite', promptKind: 'avatar',
                userPrompts: { positive: AVATAR_POSITIVE, negative: AVATAR_NEGATIVE },
                ...(signal && { signal }), ...(shouldStart && { shouldStart }),
            });
        } catch (error) {
            painted = { ok: false, error: (error && error.message) || '出图失败' };
        }
        if (stopped()) return stale();
        if (!painted || !painted.ok || !painted.dataUrl) return { ok: false, error: (painted && painted.error) || '出图失败' };
        return { ok: true, dataUrl: painted.dataUrl };
    }

    // 设置页主动出一张默认立绘：先让 LLM 写提示词，再出图，不经过楼内补图。
    // 旧图重画仅在可直接组合或逐图手改时复用 caption；需要转译则按当前 DNA 写词。
    async function generateCharacterSprite({ name, dna, nude = false, note = '', caption, exact = false, onProgress, characterMeta, promptRecipe, history, signal, shouldStart, onOutfitDna } = {}) {
        const who = String(name || '').trim();
        if (!who) return { ok: false, error: '没有角色' };
        const stopped = () => Boolean(signal?.aborted) || (typeof shouldStart === 'function' && shouldStart() !== true);
        const stale = () => ({ ok: false, reason: 'stale-target', stopGeneration: true, error: '角色、衣装或作用域已变化，已停止' });
        if (stopped()) return stale();
        if (creatureOf(dna) && usesCharacterTemplates(taskBackend(signal), dna)) return generateCreatureSprite({ name: who, dna, note, caption, exact, onProgress, characterMeta, history, signal, shouldStart });
        if (usesCharacterTemplates(taskBackend(signal), dna)) {
            const context = singleCharacterContext(who, dna, nude ? { nude: true } : undefined, readSettings(signal).sceneAssets);
            const meta = expressionPaintMeta({ template: true, signal });
            let input;
            if (exact && caption) input = { caption, captionMode: 'final' };
            else {
                // 普通重生图只读取当前资料，不沿用历史 Scene／Char 的剧情姿势。
                const ready = preflightCharacterTask(context, 'derived', 'half_body');
                const complete = nude || (context[0].dna.personality !== undefined
                    && ['full_body', 'half_body', 'portrait'].every(view => context[0].dna.views?.[view]?.subject?.trim()));
                const built = ready.ok && complete && context[0].outfit.descriptionHalfBody?.trim() ? savedExpressionTemplate(context, '平和', meta.userPrompts,
                    { purpose: nude ? 'derived' : 'sprite' }) : null;
                if (built?.ok && built.available) {
                    input = characterTemplateInput(built.value, built.value.promptTask, context);
                    characterMeta = built.value.characterMeta;
                } else {
                if (signal?.aborted) return { ok: false, error: '已停止' };
                const task = characterPromptTask(context, nude ? 'derived' : 'sprite', 'half_body', [[who]]);
                const checked = preflightCharacterTask(context, task.promptTask.purpose, 'half_body');
                if (!checked.ok) return checked;
                // 身份未建档时由写词模型首次设计外貌；手动入口没有楼层正文触发世界书，直接附上人设、角色卡与点名条目。
                let lore;
                if (!nude && !CHARACTER_DNA_REQUIRED_VIEWS.every(view => context[0].dna.views?.[view]?.subject?.trim())
                    && typeof messageHost.readCharacterLore === 'function') {
                    try { lore = await messageHost.readCharacterLore([who], { includeWorldInfo: true }); } catch { lore = null; }
                    if (!Array.isArray(lore)) return { ok: false, reason: 'dna-lore-unavailable', error: '角色设定读取失败，未发送立绘请求' };
                    if (stopped()) return stale();
                }
                reportExpressionProgress(onProgress, { phase: 'write', done: 0, total: 1, mood: '平和' });
                let written;
                try {
                    written = await writePrompt({ signal, ...task, ...(lore?.length && { lore }),
                        imagePromptTask: nude ? 'outfit' : 'sprite',
                        description: nude
                            ? `整理本次显式裸体或形态资料，保留其语义，不改变已保存身份、不新增衣物；只交衣装资料字段，不生成构图、动作或场景。用户要求：${note || ''}`
                            : `整理详细三景别外貌、独立性格与本套衣装 DNA。首次身份候选在明确设定内协调补全普通外貌，新衣装缺说明时逐件完成颜色、材质与结构；已有资料逐字保留。只交资料字段，不生成构图、姿势或场景。用户要求：${note || ''}`,
                        outputs: { format: 'sprite-data' },
                        userPrompts: meta.userPrompts,
                        writingRequirements: { size: meta.size, transparent: meta.transparent, framing: 'half_body' },
                        ...(signal && { signal }), ...(shouldStart && { shouldStart }) });
                } catch (error) { return { ok: false, error: error.message || '写提示词失败' }; }
                if (stopped()) return stale();
                if (!written?.ok) return written || { ok: false, error: '写提示词失败' };
                const entry = written.captions?.find((c) => c.slotId === 1) || (!written.captions && written);
                if (!entry?.promptRecipe) return { ok: false, reason: 'PROMPT_MODE_CONFLICT', error: '立绘写词缺少动态模板' };
                input = characterTemplateInput(entry, task.promptTask, task.characterContext);
                characterMeta = entry.characterMeta;
                }
            }
            if (!exact && !nude && typeof onOutfitDna === 'function') {
                const checked = prepareCharacterCaption(input);
                if (!checked.ok) return checked;
                const clothing = checked.outfitSnapshot?.characters?.[0];
                if (!clothing || checked.outfitSnapshot.characters.length !== 1)
                    return { ok: false, reason: 'OUTFIT_ADOPTION_CONFLICT', error: '立绘衣装无法唯一绑定' };
                if (!input.characterContext[0].outfits.some(item => item.name === clothing.name
                    && item.description === clothing.description && item.descriptionHalfBody === clothing.descriptionHalfBody)) {
                    if (stopped()) return stale();
                    const saved = await saveOutfitDna(onOutfitDna, clothing, { signal, shouldStart });
                    if (!saved?.ok) return saved || { ok: false, reason: 'outfit-dna-save-failed', error: '服装 DNA 保存失败' };
                    if (stopped()) return stale();
                    const updated = singleCharacterContext(who, dna,
                        { name: clothing.name, prompt: clothing.description,
                            ...(clothing.descriptionHalfBody !== undefined && { promptHalfBody: clothing.descriptionHalfBody }) }, readSettings(signal).sceneAssets);
                    input = inheritImageTaskLease(input, { ...input, characterContext: updated });
                    const rebound = prepareCharacterCaption(input);
                    if (!rebound.ok) return rebound;
                }
            }
            reportExpressionProgress(onProgress, { phase: 'paint', done: 1, total: 1, mood: '平和' });
            const painted = await paintExpressionCaption(who, '平和', input.caption, dna,
                { templateInput: input, paintMeta: meta, exact, history, characterMeta, seed: randomSeed(), signal, shouldStart });
            return painted;
        }
        const paintDna = nude ? expressionPaintDna(dna, { nude: true }) : dna;
        const needsWriting = !externalSource(signal) && spritePromptNeedsWriting(paintDna, nude ? { nude: true } : undefined);
        if (caption && (exact || !needsWriting)) {
            if (!nai || typeof generateCaption !== 'function') return { ok: false, error: '当前图像来源不能画立绘' };
            reportExpressionProgress(onProgress, { phase: 'paint', done: 1, total: 1, mood: '平和' });
            const repainted = await paintExpressionCaption(who, '平和', caption, paintDna, { ...(nude && { look: 'nude' }), seed: randomSeed(), exact: exact === true, characterMeta, signal, shouldStart });
            if (!repainted.ok) return { ok: false, error: repainted.error || '出图失败', prompt: repainted.prompt };
            return { ok: true, imageId: repainted.imageId, prompt: repainted.prompt, characterMeta: repainted.characterMeta,
                ...(isImageSeed(repainted.seed) && { seed: repainted.seed }) };
        }
        if (!nai || typeof writePrompt !== 'function' || typeof generateCaption !== 'function') {
            return { ok: false, error: '当前图像来源不能写立绘' };
        }
        reportExpressionProgress(onProgress, { phase: 'write', done: 0, total: 1, mood: '平和' });
        let written;
        try {
            written = await writePrompt({ signal, imagePromptTask: 'sprite', description: buildCharacterSpriteDescription(who, paintDna, { nude: nude === true, note, transparent: spriteTransparent(readSettings(signal)), includeDna: !externalSource(signal), captionSlots: !externalSource(signal) && typeof llm?.prepareImagePrompt === 'function', scheme: schemeFor(signal) }),
                characterContext: singleCharacterContext(who, dna, nude ? { nude: true } : undefined, readSettings(signal).sceneAssets),
                ...(signal && { signal }), ...(shouldStart && { shouldStart }),
            });
        } catch (error) {
            return { ok: false, error: (error && error.message) || '写提示词失败' };
        }
        if (!written || !written.ok || !written.caption) {
            return { ...written, ok: false, error: (written && written.error) || '写提示词失败' };
        }
        reportExpressionProgress(onProgress, { phase: 'paint', done: 1, total: 1, mood: '平和' });
        const painted = await paintExpressionCaption(who, '平和', written.caption, paintDna,
            { ...(nude && { look: 'nude' }), writtenFromDna: needsWriting, characterMeta: written.characterMeta, seed: randomSeed(), signal, shouldStart });
        if (!painted.ok) return { ok: false, error: painted.error || '出图失败', prompt: painted.prompt };
        return { ok: true, imageId: painted.imageId, prompt: painted.prompt, characterMeta: painted.characterMeta,
            ...(isImageSeed(painted.seed) && { seed: painted.seed }) };
    }

    function clothingCaption(prompt, { nsfwBoost = false } = {}) {
        const text = String(prompt || '').trim();
        const boost = nsfwBoost ? nsfwClothingBoostLine('clothes') : '';
        return {
            v4_prompt: { caption: { base_caption: [text, boost].filter(Boolean).join('\n'), char_captions: [] } },
            v4_negative_prompt: { caption: { base_caption: '', char_captions: [] } },
        };
    }

    // 衣柜参考图：用已有服装提示词直接出图，不再写提示词。
    async function paintWardrobeReference({ prompt, nsfwBoost = false, signal, shouldStart } = {}) {
        const text = String(prompt || '').trim();
        if (!text) return { ok: false, error: '这套衣服还没有提示词' };
        if (!nai || typeof generateCaption !== 'function') return { ok: false, error: '当前图像来源不能出参考图' };
        const meta = { ...expressionPaintMeta({ signal }), promptKind: 'wardrobe', ...(shouldStart && { shouldStart }) };
        let painted;
        try {
            painted = await generateCaption({ signal, ...meta, caption: clothingCaption(text, { nsfwBoost }) });
        } catch (error) {
            return { ok: false, error: (error && error.message) || '出参考图失败' };
        }
        if (!painted || !painted.ok || !painted.dataUrl) return { ok: false, error: (painted && painted.error) || '出参考图失败' };
        const imageId = newId();
        const createdAt = now();
        const image = await buildSpriteImageRecord(imageId, painted.dataUrl, meta.transparent, createdAt);
        const stored = storedPromptFromResult(painted) || { positive: text, negative: '' };
        if (stored) { image.prompt = stored; Object.assign(image, promptProvenance(stored)); }
        await persistGeneratedImage(image);
        rememberImage(imageId, image.dataUrl);
        return { ok: true, imageId };
    }

    async function writeCharacterDna({ name, dna, note = '', overwrite = false, useRefImage = false, refImageUrl = '', onProgress, signal, shouldStart, onSaveDna } = {}) {
        const who = String(name || '').trim();
        if (!who) return { ok: false, error: '角色名不能为空' };
        const isStale = () => Boolean(signal?.aborted) || (typeof shouldStart === 'function' && !shouldStart());
        if (isStale()) return { ok: false, reason: 'request-stale', stopGeneration: true, error: '写 DNA 任务已取消或目标已变化' };
        const settings = readSettings(signal);
        const rawNormalized = normalizeCharacterDna(dna);
        let baseDna;
        if (overwrite) {
            baseDna = normalizeCharacterDna({
                ...(rawNormalized.preciseRef && { preciseRef: rawNormalized.preciseRef }),
                ...(rawNormalized.creature && { creature: rawNormalized.creature }),
                ...(rawNormalized.combatFoe === true && { combatFoe: true }),
            });
        } else {
            baseDna = normalizeCharacterDna(rawNormalized);
            // 用户主动点「拜托 AI 写 DNA」时，允许从已手动清空的空状态重新生成。
            if (baseDna.identityInitialized && !baseDna.identity && !Object.values(baseDna.views || {}).some((v) => v?.subject?.trim())) {
                delete baseDna.identityInitialized;
                delete baseDna.clearedViews;
            }
        }
        onProgress?.({ phase: 'dna', done: 0, total: 1, message: '正在读取角色设定…' });
        let lore;
        try {
            lore = typeof messageHost.readCharacterLore === 'function'
                ? await messageHost.readCharacterLore([who], { includeWorldInfo: typeof llm?.prepareImagePrompt !== 'function' })
                : [];
        } catch { lore = []; }
        if (isStale()) return { ok: false, reason: 'request-stale', stopGeneration: true, error: '写 DNA 任务已取消或目标已变化' };

        let visionImages = [];
        let visionFallback = false;
        const cleanRefUrl = String(refImageUrl || rawNormalized.preciseRef?.url || '').trim();
        if (useRefImage && cleanRefUrl && typeof deps.readReferenceImage === 'function') {
            onProgress?.({ phase: 'dna', done: 0, total: 1, message: '正在读取参考图…' });
            try {
                const dataUrl = await deps.readReferenceImage(cleanRefUrl, { signal });
                if (typeof dataUrl === 'string' && /^data:image\/[a-z0-9+.-]+;base64,/i.test(dataUrl.trim())) {
                    visionImages = [dataUrl.trim()];
                }
            } catch { /* 读取失败时退回纯文本写词 */ }
        }
        if (isStale()) return { ok: false, reason: 'request-stale', stopGeneration: true, error: '写 DNA 任务已取消或目标已变化' };

        const context = singleCharacterContext(who, baseDna, undefined, settings.sceneAssets);
        const task = characterPromptTask(context, 'sprite', 'half_body', [[who]]);
        const cleanNote = String(note || '').trim();
        const requestDna = async (images) => {
            const withVision = Array.isArray(images) && images.length > 0;
            onProgress?.({ phase: 'dna', done: 0, total: 1, message: withVision ? '正在让备用模型看图编写外貌 DNA…' : '正在让备用模型编写外貌 DNA…' });
            const descHead = withVision
                ? '附图为该角色的视觉参考图。请仔细观察参考图中的人物外貌（发色、发型、瞳色、脸型、体型、肤色、年龄感、兽耳/疤痕/痣等固有标志特征），结合角色设定与补充说明，为该角色编写可复用的三景别外貌 DNA（全身、半身、头像）与独立性格。不要把图中服装、姿势、表情或背景写入外貌 DNA。'
                : '请结合角色设定、世界书与补充说明，为该角色编写可复用的三景别外貌 DNA（全身、半身、头像）与独立性格；保留已有景别及明确设定，首次缺设定时协调设计符合气质的外貌。服装、表情与动作不要写入外貌 DNA。';
            return writeTemplateCaptionsWithLlm(llm, settings.auto.llm, {
                ...task,
                imagePromptTask: 'dna',
                outputs: { format: 'sprite-data' },
                userPrompts: spriteUserPrompts(settings.promptScheme),
                description: `${descHead}角色补充要求：${JSON.stringify([{ characterKey: who, note: cleanNote }])}`,
                ...(lore !== undefined && { lore }),
                ...(withVision && { images }),
                ...(signal && { signal }),
                shouldStart: () => !isStale(),
                onRecovery: (event) => onProgress?.({
                    phase: 'dna', done: 0, total: 1,
                    message: event.message || (event.phase === 'slow' ? '备用模型仍在处理同一次请求' : event.result?.error || '备用模型请求未完成'),
                }),
            });
        };

        let usedVision = visionImages.length > 0;
        let written = await requestDna(visionImages);
        if (isStale()) return { ok: false, reason: 'request-stale', stopGeneration: true, error: '写 DNA 任务已取消或目标已变化' };
        const shouldFallbackText = !written?.ok && usedVision
            && !['request-stale', 'cancelled', 'llm-config-unset'].includes(written?.reason)
            && ![401, 402, 403].includes(written?.status);
        if (shouldFallbackText) {
            visionFallback = true;
            usedVision = false;
            onProgress?.({ phase: 'dna', done: 0, total: 1, message: '备用模型不支持识图，正在自动回落按人设与世界书写 DNA…' });
            written = await requestDna([]);
            if (isStale()) return { ok: false, reason: 'request-stale', stopGeneration: true, error: '写 DNA 任务已取消或目标已变化' };
        }
        if (!written?.ok) return written || { ok: false, reason: 'dna-write-failed', error: '备用模型编写角色 DNA 失败' };
        const candidates = (written.captions || [written]).flatMap((entry) => entry.dnaCandidates?.characters || []);
        const candidate = candidates.find((row) => row && row.characterKey === who);
        if (!candidate) return { ok: false, reason: 'DNA_ADOPTION_CONFLICT', error: '备用模型未返回该角色的外貌 DNA' };
        const prepared = prepareCharacterDnaSave(baseDna, candidate, who);
        if (!prepared.ok) return prepared;
        const nextDna = normalizeCharacterDna({
            ...prepared.dna,
            ...(rawNormalized.preciseRef && { preciseRef: rawNormalized.preciseRef }),
            ...(rawNormalized.creature && { creature: rawNormalized.creature }),
            ...(rawNormalized.combatFoe === true && { combatFoe: true }),
        });
        if (typeof onSaveDna === 'function') {
            const saved = await onSaveDna(nextDna, { overwrite });
            if (!saved?.ok) return saved || { ok: false, reason: 'dna-save-failed', error: '角色 DNA 保存失败' };
            return { ok: true, dna: saved.dna || nextDna, usedVision, visionFallback };
        }
        return { ok: true, dna: nextDna, usedVision, visionFallback };
    }

    async function writeWardrobePrompt({ character, outfit, nsfwBoost = false, note = '', messageId, signal, sourceText, shouldStart } = {}) {
        const name = String(character || '').trim();
        const clothes = String(outfit || '').trim();
        if (!clothes) return { ok: false, error: '没有待确认的服装' };
        if (!nai || typeof writePrompt !== 'function') return { ok: false, error: '当前图像来源不能写服装提示词' };
        const stale = () => signal?.aborted || (typeof shouldStart === 'function' && !shouldStart());
        if (stale()) return { ok: false, reason: 'request-stale', error: '衣装任务已取消或目标失效' };
        const builtin = describeTask(signal).mode === 'nai' && typeof llm?.prepareImagePrompt === 'function';
        if (builtin && messageId !== undefined && (typeof sourceText !== 'string' || !sourceText.trim()))
            return { ok: false, reason: 'outfit-source-unavailable', error: '剧情衣装缺少本楼正文，未发送写词请求' };
        const dualDna = builtin && Boolean(name);
        let written;
        try {
            if (dualDna) {
                const assets = readSettings(signal).sceneAssets;
                const context = singleCharacterContext(name, assets.characterDna?.[name], { name: clothes }, assets);
                const task = characterPromptTask(context, 'derived', 'half_body', [[name]]);
                written = await writePrompt({ signal, ...task, imagePromptTask: 'outfit',
                    description: `为角色「${name}」的衣装「${clothes}」一次生成完整服装 DNA 和半身服装 DNA。依据本轮正文、衣装要求与角色资料交付 outfit_description 和 outfit_half_body；半身版从同一完整母版仅删除画外标签，不输出人物外貌、动作或场景。${note ? `用户要求：${note}` : ''}`,
                    outputs: { format: 'sprite-data' },
                    userPrompts: expressionPaintMeta({ template: true, signal }).userPrompts,
                    ...(sourceText !== undefined && { numberedText: toReadableText(sourceText) }),
                    ...(shouldStart && { shouldStart }),
                    ...(messageId !== undefined && { messageId }) });
            } else written = await writePrompt({ signal, imagePromptTask: 'wardrobe',
                description: buildWardrobeClothingDescription(name, clothes, { nsfwBoost, note, captionSlots: builtin }),
                ...(builtin && { outputs: { purpose: 'outfit-dna', slotIds: [1] },
                    ...(sourceText !== undefined && { numberedText: toReadableText(sourceText) }) }),
                ...(shouldStart && { shouldStart }),
                ...(messageId !== undefined && { messageId }), ...(signal && { signal }) });
        } catch (error) {
            return { ok: false, error: (error && error.message) || '写服装提示词失败' };
        }
        if (stale()) return { ok: false, reason: 'request-stale', error: '衣装任务已取消或目标失效' };
        if (!written || !written.ok) return { ...written, ok: false, error: (written && written.error) || '写服装提示词失败' };
        if (dualDna) {
            const outfits = written.captions?.find(item => item.slotId === 1)?.outfitSnapshot?.characters;
            const clothing = outfits?.[0];
            if (outfits?.length !== 1 || clothing.characterKey !== name || clothing.name !== clothes
                || !clothing.description?.trim() || !clothing.descriptionHalfBody?.trim())
                return { ok: false, reason: 'SPRITE_DATA_INVALID', error: '缺少本套衣装的完整或半身服装 DNA' };
            return { ok: true, prompt: clothing.description, promptHalfBody: clothing.descriptionHalfBody };
        }
        const prompt = promptFromCaption(written.caption);
        const text = prompt && String(prompt.positive || '').trim();
        if (!text) return { ok: false, error: '写提示词没有返回服装标签' };
        return { ok: true, prompt: text };
    }

    async function getImageSeed(id) {
        const key = String(id || '');
        if (!key || !store || typeof store.getImage !== 'function') return 0;
        try {
            const record = await (typeof store.getImageRecord === 'function' ? store.getImageRecord(key) : store.getImage(key));
            const seed = record && record.seed;
            return Number.isInteger(seed) && seed > 0 ? seed : 0;
        } catch (error) { return 0; }
    }

    // edited：用户在「提示词」里改过并保存。重画时照原样用，不再叠情绪 / 衣服 / DNA。
    async function getImagePrompt(id) {
        const key = String(id || '');
        if (!key || !store || typeof store.getImage !== 'function') return null;
        const record = await (typeof store.getImageRecord === 'function' ? store.getImageRecord(key) : store.getImage(key));
        const prompt = normalizeStoredPrompt(record && record.prompt);
        return prompt ? { ...prompt, ...promptProvenance(record), revision: normalizeGeneratedImageRecord(record).revision,
            ...(record.expression !== undefined && { expression: structuredClone(record.expression) }),
            ...(record.promptEdited === true && { edited: true }),
            ...(record.characterMeta && { characterMeta: record.characterMeta }) } : null;
    }

    async function saveImagePrompt(id, prompt, expectedRevision) {
        const key = String(id || '');
        let stored;
        try { stored = normalizeStoredPrompt(prompt); }
        catch { return { ok: false, reason: 'PROMPT_PROVENANCE_INVALID', error: '提示词来源资料无效' }; }
        if (!key || !stored) return { ok: false, error: '提示词是空的' };
        if (!store || typeof store.getImage !== 'function' || typeof store.updateImagePrompt !== 'function') {
            return { ok: false, error: '无法保存提示词' };
        }
        const record = await (store.getImageRecord ? store.getImageRecord(key) : store.getImage(key));
        if (!record) return { ok: false, error: '找不到这张立绘' };
        const revision = expectedRevision === undefined ? normalizeGeneratedImageRecord(record).revision : expectedRevision;
        const saved = await recoverOperation(async () => {
            const live = await (store.getImageRecord ? store.getImageRecord(key) : store.getImage(key));
            return store.updateImagePrompt(key, live?.revision ?? revision, stored, now());
        }, { repeatable: 'save', signal: recoveryController.signal, isActive: () => !stopped });
        if (!saved?.ok) return { ok: false, reason: saved?.reason || 'update-failed',
            error: saved?.reason === 'stale-revision' ? '图片或提示词已变化，请重新打开编辑' : '提示词保存失败' };
        return { ok: true, prompt: saved.record.prompt, revision: saved.record.revision };
    }

    async function readStoredImage(id) {
        const key = String(id || '');
        if (!key || !store || typeof store.getImage !== 'function') return null;
        const record = normalizeGeneratedImageRecord(await store.getImage(key, { fields: '*' }));
        if (!record || !isImageData(record.dataUrl) || IMAGE_FIELDS.some(field => record[field] && !isImageData(record[field]))) return null;
        const metadata = typeof store.getImageRecord === 'function' ? await store.getImageRecord(key) : record;
        if (IMAGE_FIELDS.some(field => metadata?.[field] && !record[field])) return null;
        return JSON.parse(JSON.stringify(record));
    }

    async function readStoredImageRecord(id) {
        return typeof store.getImageRecord === 'function' ? store.getImageRecord(String(id)) : store.getImage(String(id));
    }

    async function importAssetImage(dataUrl, type) {
        if (!['sprite', 'background', 'avatar'].includes(type) || !/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(String(dataUrl || ''))) {
            return { ok: false, error: '图片格式不受支持' };
        }
        const imageId = newId();
        const createdAt = now();
        const record = type === 'sprite'
            ? { schemaVersion: GENERATED_IMAGE_SCHEMA_VERSION, id: imageId, type, dataUrl, originalDataUrl: dataUrl, workingDataUrl: '', alphaMaskDataUrl: '', revision: 1, createdAt, updatedAt: createdAt }
            : { id: imageId, type, dataUrl, createdAt };
        try {
            await store.putImage(record);
        } catch (error) {
            return { ok: false, error: isQuotaError(error) ? '图片存储空间不足' : ((error && error.message) || '图片保存失败') };
        }
        rememberImage(imageId, dataUrl);
        return { ok: true, imageId };
    }

    async function writeStoredImage(record, { cacheDisplay = true } = {}) {
        const image = record && typeof record === 'object' ? record : null;
        const key = image && String(image.id || '');
        if (!key || !store || typeof store.putImage !== 'function') return { ok: false, error: '无法保存图片' };
        let stored;
        try {
            stored = { ...image, id: key, ...promptProvenance(image),
                ...(image.prompt !== undefined && { prompt: normalizeStoredPrompt(image.prompt) }) };
        } catch {
            return { ok: false, reason: 'PROMPT_PROVENANCE_INVALID', error: '图片提示词来源资料无效' };
        }
        await store.putImage(stored, { cacheDisplay });
        invalidateThumb(key);
        if (cacheDisplay && stored.dataUrl) rememberImage(key, stored.dataUrl);
        return { ok: true };
    }

    const service = {
        usesCharacterTemplates: dna => usesCharacterTemplates(nai, dna),
        processMessage, resolveUrl, isMissingImage, hasMissingImages, isUnavailableImage, hasUnavailableImages, resolveThumbUrl, thumbSourceId, tempBackground, tempSceneTime, tempSprite, tempSpriteTags, listReview, reviewPage, listTemp, tempPage, changeTempPage, retryMetadata, readRecord, setStatus, deleteImages, getImageDataUrl, getImagePrompt, saveImagePrompt, readStoredImage, readStoredImageRecord, writeStoredImage, importAssetImage,
        prepareExternalSpriteDna,
        generateExpressionSet: request => withExternalSpriteDna({ ...request, requireDna: Boolean(deps.captureCharacterDnaTarget) }, generateExpressionSet),
        generateExpressionImage: request => withExternalSpriteDna({ ...request, requireDna: Boolean(deps.captureCharacterDnaTarget) }, generateExpressionImage),
        paintDirectorExpressions, supportsDirectorExpressions, directorExpressionStatus, paintFaceExpressions, faceExpressionStatus,
        paintExpressionCaptions: request => withExternalSpriteDna({ ...request, requireDna: Boolean(deps.captureCharacterDnaTarget) }, paintExpressionCaptions),
        generateCharacterSprite: request => withExternalSpriteDna(request, generateCharacterSprite),
        generateCharacterAvatar: request => withExternalSpriteDna({ ...request, requireDna: Boolean(deps.captureCharacterDnaTarget) }, generateCharacterAvatar),
        generateSceneVariants, writeCharacterDna, writeWardrobePrompt, paintWardrobeReference,
        getEditableImage, saveMatteEdit, imageAvailability, retryImageRead, clearImageReadFailures, tempSpriteForOutfit,
        getRecord: (key) => !stopped && currentChat() ? tempCache.peek(tempCache.scope, key) : null,
        waitForFloor: (floorKey) => (floorKey && locks.get(floorKey)) || Promise.resolve(),
        start() {
            stopped = false;
            if (recoveryController.signal.aborted) recoveryController = new AbortController();
            if (offRendered) return;
            const onFloorReady = messageId => processMessage(Number(messageId));
            offRendered = typeof messageHost.onImageFloorReady === 'function'
                ? messageHost.onImageFloorReady(onFloorReady)
                : messageHost.on('CHARACTER_MESSAGE_RENDERED', onFloorReady);
            if (typeof deps.global?.addEventListener === 'function') {
                deps.global.addEventListener('online', retryImageReads);
                offOnline = () => deps.global.removeEventListener('online', retryImageReads);
            }
            if (readSettings().sceneAssets.enabled) void ready().then(() => emit({ reason: 'records-ready' }))
                .catch(error => { if (!stopped) report('error', `素材记录恢复失败：${error.message}`); });
        },
        prewarmCombatFloor,
        clearCache() { tempCache.clear(); prewarmClaims.clear(); prewarmTried.clear(); prewarmRunning.clear(); },
        stop() {
            stopped = true;
            recoveryController.abort();
            clearTimeout(imageRecoveryTimer); imageRecoveryTimer = null;
            for (const timer of thumbRetryTimers) clearTimeout(timer);
            thumbRetryTimers.clear();
            tempCache.clear();
            if (offOnline) { offOnline(); offOnline = null; }
            if (offRendered) { offRendered(); offRendered = null; }
            pendingFloors.clear();
        },
    };
    for (const method of ['generateExpressionSet', 'generateExpressionImage', 'paintExpressionCaptions', 'paintDirectorExpressions', 'paintFaceExpressions',
        'generateCharacterSprite', 'generateCharacterAvatar', 'generateSceneVariants', 'writeCharacterDna', 'writeWardrobePrompt',
        'paintWardrobeReference', 'importAssetImage', 'readStoredImage', 'readStoredImageRecord', 'getImagePrompt', 'writeStoredImage']) {
        const execute = service[method];
        const generation = method.startsWith('generate') || ['paintExpressionCaptions', 'paintDirectorExpressions', 'paintFaceExpressions', 'paintWardrobeReference', 'writeCharacterDna', 'writeWardrobePrompt'].includes(method);
        service[method] = (...args) => {
            const objectInput = args[0] && typeof args[0] === 'object';
            const linked = linkRecoverySignals([objectInput && args[0].signal, recoveryController.signal]);
            const chat = messageHost.getChatId?.();
            const target = generation ? bindImageTaskTarget({ signal: linked.signal,
                subscribe: messageHost.on?.bind(messageHost),
                isCurrent: () => !stopped && messageHost.getChatId?.() === chat
                    && (!args[0]?.shouldStart || args[0].shouldStart()) }) : null;
            // 这些入口只由设置器、衣柜等用户亲手点击触发：出图排在自动任务（含开战预热）前面。
            if (generation) markUrgentImageSignal(target?.signal || linked.signal);
            const input = inheritImageTaskLease(args[0], { ...(objectInput && args[0]), signal: target?.signal || linked.signal,
                ...(target && { shouldStart: target.shouldStart }) });
            const captured = generation && typeof llm?.runImageTask === 'function';
            const run = async guarded => {
                const enteredAt = Date.now();
                // 存储空间明显装不下这一批时不发任何请求，免得出完图才发现存不下。
                const planned = generation ? plannedImageCount(method, args[0]) : 0;
                if (planned) {
                    const room = await checkImageStorageRoom(deps.global || globalThis, planned);
                    if (!room.ok) return { ...room, stopGeneration: true };
                }
                const roomAt = Date.now();
                if (generation && !['writeWardrobePrompt', 'writeCharacterDna'].includes(method) && typeof nai?.waitUntilReady === 'function') {
                    const ready = await nai.waitUntilReady(guarded);
                    if (!ready.ok) return ready;
                }
                // 开工前的准备超过 3 秒才记一笔，方便排查「点了很久才开始」。
                if (generation && Date.now() - enteredAt > 3000)
                    report('info', `开始生成前等待：存储检查 ${secs(roomAt - enteredAt)}，就绪检查 ${secs(Date.now() - roomAt)}`);
                const perform = () => execute(...(objectInput && captured ? [guarded, ...args.slice(1)] : args));
                const readOnly = ['readStoredImage', 'readStoredImageRecord', 'getImagePrompt'].includes(method);
                return recoverOperation(perform, {
                retryUnchanged: false,
                signal: guarded.signal,
                global: deps.global || llm?.recoveryGlobal || globalThis,
                isActive: () => !stopped && (!guarded.shouldStart || guarded.shouldStart()),
                ...(readOnly && { observe: async () => ({ completed: true, value: await perform() }) }),
                onRecover: () => report('info', '正在自动恢复原操作'),
                });
            };
            return Promise.resolve(captured
                ? llm.runImageTask(input, run) : run(input)).finally(() => { target?.release(); linked.release(); });
        };
    }
    return service;

}
