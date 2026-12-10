import { readSavedChatMetadata } from '../host/saved-chat-metadata.js';
import { normalizePromptEntries, resolveEntryPlacement } from '../scene/prompt-entries.js';
import { createMediaRuntime } from '../media/media-runtime.js';
import { attachAutoUpscaleBridge } from '../media/upscale/auto-upscale-bridge.js';
import { resolveRenderQuality } from '../visual/igs-ui/render-quality.js';
import { createPublicApi, attachPublicApi, detachPublicApi } from '../api/public-api.js';
import { createTavernHelperAdapter, getSillyTavernContext } from '../host/tavern-helper-adapter.js';
import { sceneAssetsForContext, resolveAssetScope } from '../scene/asset-scope.js';
import { createCharacterDnaStore } from './character-dna-store.js';
import { creatureSystemEnabled, normalizeCreatureDisplaySettings, setCreatureSystem } from '../scene/creature-profile.js';
import { createStoryOutfitRuntime } from './story-outfit-runtime.js';
import { migrateSpriteSystem } from '../scene/sprite-system-migration.js';
import { captureOutfitScope, prepareCgOutfitCandidates } from '../scene/outfit-identity.js';
import { loadStoryOutfitCandidates, saveStoryOutfitCandidates } from '../scene/outfit-review-store.js';
import { withTavernGeneratedAssetFiles } from '../media/tavern-generated-assets.js';
import { withTavernIllustrationFiles } from '../media/tavern-illustrations.js';
import { createTavernImageFiles } from '../media/tavern-image-files.js';
import { dataUrlBlob, isImagePath } from '../media/image-identity.js';
import { readReferenceImageUrl } from '../media/reference-image-reader.js';
import { localImageCacheFor } from '../media/tavern-image-cache.js';
import { createPresetRegistry } from '../presets/preset-registry.js';
import { createInputChannel } from '../host/input-channel.js';
import { parseSceneText } from '../scene/text-parser.js';
import { createSceneState } from '../scene/scene-state.js';
import { resolveScene } from '../scene/scene-resolver.js';
import { LEGACY_READER_MODES, LEGACY_VN_KEYS, readLegacyIgsSettings, writeLegacyIgsSettings, resolveLegacyReaderMode } from '../storage/legacy-igs.js';
import { createPresetStore } from '../storage/preset-store.js';
import { createTavernSettingsSync } from '../storage/tavern-settings-file.js';
import { createExpressionNotesFile, fillExpressionNotes } from '../storage/expression-notes-file.js';
import { createLayerController } from '../visual/layer-controller.js';
import { createStageRenderer } from '../visual/stage-renderer.js';
import { resolveVisualMode } from '../visual/visual-mode.js';
import { DEFAULT_SCENE_PROMPT_RULE, LEGACY_DEFAULT_SCENE_PROMPT_RULE_V3, normalizeScenePromptRule } from '../visual/igs-ui/reader-host-constants.js';
import { SENTENCE_PAGING_MIGRATION_VERSION, resolveSentencePagingMigration } from '../visual/igs-ui/settings-host-normalize.js';
import { createIgsReaderHost } from '../visual/igs-ui/reader-host.js';
import { normalizeChatShowSettings, resolveChatShowPromptRule } from '../visual/igs-ui/chat-show-runtime.js';
import { resolveBgmPromptRule, resolveDlcFxPromptRule, resolveFxPromptRule, resolveItemFxPromptRule, resolveRomanceFxPromptRule, resolveStageCastFxPromptRule } from '../visual/igs-ui/fx-prompt.js';
import { resolveDanmakuPromptRule } from '../visual/igs-ui/danmaku-prompt.js';
import { resolveFeedPromptRule } from '../visual/igs-ui/feed-prompt.js';
import { hasFeedPeekHint, mentionedFeedPlatforms } from '../scene/feed-platforms.js';
import { resolveTextFxPromptRule } from '../visual/igs-ui/text-fx.js';
import { resolveBilingualPromptRule } from '../visual/igs-ui/bilingual-text.js';
import { resolveDailyFxPromptRule } from '../visual/igs-ui/fx-daily-prompt.js';
import { normalizeFxPromptsSettings } from '../visual/igs-ui/fx-settings.js';
import { beginMetaDigestSend, clearMetaDigest, finishMetaDigestSend, onMetaDigestChange, resolveMetaDigestRule } from '../visual/igs-ui/meta-digest.js';
import { resolveLiveDigestRule } from '../visual/igs-ui/danmaku-interact.js';
import { applyFxWorldview, resolveCarryPhonePrompt, resolveWorldviewPromptRule } from '../scene/fx-era.js';
import { resolveWorldview } from '../scene/worldview.js';
import { resolveBattleFxPromptRule } from '../visual/igs-ui/fx-battle-model.js';
import { resolveCreatureFxPromptRule } from '../visual/igs-ui/fx-creature-model.js';
import { createEventBus } from './event-bus.js';
import { createMagicWandEntry } from '../host/magic-wand-entry.js';
import { createExtensionPanel } from '../host/extension-panel.js';
import { createReaderImageService } from '../generated-images/reader-image-service.js';
import { createPromptInjector } from '../host/prompt-injector.js';
import { createStatsRuntime } from './stats-runtime.js';
import { normalizeStatusHudSettings, resolveStatusAvatar, resolveStatusHudPicks } from '../data/shujuku/status-hud-model.js';
import { createWorldRoles } from '../scene/stats/stat-world-roles.js';
import { createOriginRuntime, originLegacyActive } from './origin-runtime.js';
import { createModelProfilesStore } from '../storage/model-profiles-file.js';
import { describeLlmReady } from '../generated-images/illustration/caption-writer.js';
import { statsFxOf, statsNoticeLines } from '../scene/stats/stat-fx.js';
import { setRomanceSeenSink, setStatsRivalProvider } from '../visual/igs-ui/romance-runtime.js';
import { migratePersistedStatsPrompts, normalizeStatsSettings } from '../scene/stats/stat-settings.js';
import { createShujukuClient } from '../data/shujuku/client.js';
import { parseTables } from '../data/shujuku/table-parser.js';
import { buildRelationshipModel } from '../data/shujuku/record-model.js';
import { buildFavorOverviewModel } from '../data/shujuku/favor-overview-model.js';
import { collectOutfitClues } from '../data/shujuku/outfit-clues.js';
import { describeStatMappings } from '../data/shujuku/stats-push.js';
import { buildInitialState } from '../scene/stats/stat-build.js';
import { createTraitCodexStore } from './stats-trait-runtime.js';
import { writeCheckedStorage } from '../storage/checked-storage-write.js';
import { isBackgroundGenerationActive } from '../host/background-generation.js';
import { createIllustrationMessageHost } from '../host/illustration-message-host.js';
import { createSecondaryLlm } from '../host/secondary-llm.js';
import { createModelRouteIdentity } from '../host/model-route-identity.js';
import { createImageWorldInfoSource } from '../host/image-world-info.js';
import { readWorldInfoByNames } from '../host/world-info-filter.js';
import { createImagePromptLlm } from '../generated-images/image-prompt-runtime.js';
import { createBuiltinImageTaskRuntime } from '../generated-images/builtin-image-task-runtime.js';
import { createImageBackend, mergeLegacyNaiSettings } from '../generated-images/image-backend.js';
import { normalizeAutoIllustrationSettings } from '../generated-images/illustration/auto-illustration-settings.js';
import { createCharacterReferenceRecovery } from './character-reference-recovery.js';
import { wakeRecoveringOperations } from '../storage/automatic-recovery.js';
import { IMAGE_ACTIVITY_EVENT, trackImageActivity } from '../generated-images/generation-activity.js';
import { blockImageBackend, forumBlocksImages, withImagesBlocked } from '../generated-images/image-block.js';
import { applyForumFxBlock } from '../visual/igs-ui/forum-fx-block.js';
import { createNaiOfficialClient } from '../generated-images/nai-official-client.js';
import { createImageJobLog, LLM_CALL_LOG_STORAGE_KEY } from '../generated-images/image-job-log.js';
import { createIndexedDbIllustrationStore } from '../media/illustration-store.js';
import { createIndexedDbCgIndexStore } from '../media/cg-index-store.js';
import { createAssetThumbnailer, createIndexedDbAssetThumbStore } from '../media/asset-thumb-store.js';
import { withCgIndexSync } from '../media/cg-library.js';
import { createAutoIllustrationService, ILLUSTRATION_PROGRESS_EVENT, ILLUSTRATION_UPDATED_EVENT, readCgViewport } from '../generated-images/illustration/auto-illustration-service.js';
import { createAssetGenerationService, GENERATED_ASSET_UPDATED_EVENT } from '../generated-images/illustration/asset-generation-service.js';
import { createPromptSchemeReader } from '../generated-images/prompt-scheme.js';
import { protectedAssetImageIds } from '../generated-images/illustration/asset-image-references.js';
import { createItemAndCgServices } from './item-cg-services.js';
import { createIndexedDbGeneratedAssetStore } from '../media/generated-asset-store.js';
import { createCanvasImageCodec } from '../media/canvas-image-codec.js';
import { isGeneratedAssetUrl, generatedAssetIdOf, resolveSpriteAsset } from '../scene/asset-match.js';
import { createAlphaMatte } from '../media/alpha-matte.js';
import { firstMoodWord, resolvePromptRuleContent, scenePromptRuleEnabled } from '../scene/prompt-rule-content.js';
import { buildTagGrammar, DEPTH0_REMINDER, GRAMMAR_HEADER, normalizePromptPlacement } from '../visual/igs-ui/tag-grammar.js';
import { forumPrevRepliesOf, normalizeForum } from '../visual/igs-ui/forum-reader-model.js';
import { ankeQuotedFloors } from '../visual/igs-ui/forum-anke-store.js';
import { resolvePromptTriggers, setLastPromptReport } from '../scene/prompt-triggers.js';
import { collectPromptContext } from '../host/prompt-context.js';
import { createCombatServices } from './combat-services.js';
import { createIgsChatStore } from '../data/shujuku/igs-chat-store.js';
import { readIgsChatEvidence } from '../storage/igs-chat-evidence.js';
import { createCombatChatRecord } from '../host/combat-chat-record.js';
import { createPointsFloorRecord } from '../host/points-floor-record.js';
import { createCombatGenerationMaterials } from '../host/combat-generation-materials.js';
import { createCombatStoryContext } from '../host/combat-story-context.js';
import { createStatsSheetContext } from '../host/stats-sheet-context.js';
import { applyCombatRuleModifiers, combatExpansionEnabled, combatCooldownFloorsOf, combatGrammarEnabled, findPendingCombatReport, resolveChallengePromptSegment, resolveCombatNarrationSegment, resolveCombatPartySegment, resolveCombatPromptRule } from '../scene/combat-prompt.js';
import { mergeCheckInputs, resolveCheckRollsSegment } from '../scene/check-rolls.js';
import { isMatteUnlocked } from '../media/matte-unlock.js';
import { createPopupBridge } from './popup-bridge.js';
import { attachPopupToasts } from './popup-toasts.js';
import { getStatusBarStyle, isPopupBridgeOn, POPUP_BRIDGE_TOGGLE_EVENT, STATUS_BAR_STYLE_KEY } from '../media/popup-bridge-unlock.js';
import { syncStatusBarRegex } from '../visual/status-bar/tag-regex.js';
import { titleCardOf } from '../visual/igs-ui/title-screen.js';

const POSTER_WORLD_EN = Object.freeze({ modern: 'MODERN', ancient: 'ANCIENT', fantasy: 'FANTASY', scifi: 'SCI-FI', apocalypse: 'WASTELAND', taisho: 'TAISHO', magic: 'MAGIC', horror: 'HORROR' });

const IGS_VERSION = '0.41.89';
const SCENE_ASSETS_INJECTION_INITIAL_DELAY_MS = 3000;
const SCENE_ASSETS_INJECTION_RETRY_MS = 1500;

// 自动插图 / 素材补全的进度与失败原因：始终写控制台；阅读器开着时交给对话框顶边的生成细线，
// 没开时失败与成功再按「显示提示弹窗」弹酒馆 toastr。

// 非人角色总开关与巨型铺满随已保存的设置同步到运行时；读不到设置时保持默认（开）。
function syncCreatureSystem(legacy) {
    const by = legacy && legacy.readerSettingsByMode && typeof legacy.readerSettingsByMode === 'object' ? legacy.readerSettingsByMode : {};
    const rs = by.default && Object.keys(by.default).length ? by.default : (legacy && legacy.readerSettings) || {};
    const { enabled, giantFill } = normalizeCreatureDisplaySettings(rs.creatureDisplay);
    setCreatureSystem({ enabled, giantFill });
}
export function createImageJobReporter(globalObject, getBridge, log, getReaderNotice) {
    return (level, message) => {
        if (log && typeof log.add === 'function') log.add(level, message);
        const logger = level === 'error' ? console.warn : console.info;
        logger('[IGS 生图]', message);
        try {
            const readerNotice = typeof getReaderNotice === 'function' ? getReaderNotice() : null;
            if (readerNotice && readerNotice(level, message)) return;
        } catch (error) { /* 阅读器还没建好或细线出错时照旧弹 toastr */ }
        if (level === 'info') return;
        if ((getBridge() || {}).showToasts === false) return;
        const toastr = globalObject && globalObject.toastr;
        const type = level === 'success' ? 'success' : (level === 'warn' ? 'warning' : 'error');
        if (toastr && typeof toastr[type] === 'function') toastr[type](message, 'IGS 生图');
    };
}

const OPEN_FAILURE_TEXT = Object.freeze({
    'no-readable-text': '当前楼层未读取到可显示的正文，请检查正文标签设置',
    'no-message': '当前聊天暂无可显示的楼层',
    'no-chat': '当前无法启用阅读器，请进入对话后再生成。',
});

// 酒馆主界面（没进任何对话）：阅读器不开，设置器照常。
function noChatOpen(globalObject) {
    const ctx = getSillyTavernContext(globalObject);
    return Boolean(ctx && typeof ctx.getCurrentChatId === 'function' && ctx.getCurrentChatId() == null);
}

function notifyOpenFailure(globalObject, reason) {
    const text = OPEN_FAILURE_TEXT[reason] || '阅读器暂时未能打开，请稍后重试';
    console.warn('[IGS] 打开阅读器失败：', reason);
    const toastr = globalObject && globalObject.toastr;
    if (toastr && typeof toastr.warning === 'function') toastr.warning(text, 'IGS');
}

const DEFAULT_STARTUP_DELAY_MS = 3000;

export function bootstrapIGS(options = {}) {
    const globalObject = options.global || globalThis.window || globalThis;
    const setTimer = (...args) => (globalObject.setTimeout || setTimeout)(...args);
    const clearTimer = (id) => (globalObject.clearTimeout || clearTimeout)(id);
    const startupDelayMs = Number.isFinite(options.startupDelayMs) && options.startupDelayMs >= 0
        ? options.startupDelayMs : DEFAULT_STARTUP_DELAY_MS;
    let startupReady = startupDelayMs === 0;
    let startupTimer = null;
    let startupToken = 0;
    let chatChangedTimer = null;
    const clearStartupTimer = () => {
        startupToken += 1;
        if (startupTimer !== null) {
            clearTimer(startupTimer);
            startupTimer = null;
        }
    };
    const clearChatChangedTimer = () => {
        if (chatChangedTimer !== null) {
            clearTimer(chatChangedTimer);
            chatChangedTimer = null;
        }
    };
    function sceneAssetsNow(sceneAssets) {
        return sceneAssetsForContext(sceneAssets, getSillyTavernContext(globalObject));
    }
    const events = options.events || createEventBus();
    const offRecoveryWake = events.on('igs:legacy-settings-updated', () => wakeRecoveringOperations(globalObject));
    const mediaCache = localImageCacheFor(globalObject);
    let destroying = null;
    // getUnifiedSettingsSnapshot 的复用缓存（见该函数）；启动途中就会被调用，所以放在最前面声明。
    let unifiedCache = null;
    const hostAdapter = options.hostAdapter || createTavernHelperAdapter(globalObject);
    const storageLike = options.storage || getStorageLike(globalObject);
    const legacyIgs = options.legacyIgsSettings || readLegacyIgsSettings(storageLike);
    syncCreatureSystem(legacyIgs);
    const presetStore = options.presetStore || createPresetStore(storageLike);
    const presetRegistry = options.presetRegistry || createPresetRegistry({ store: presetStore });
    const inputChannel = createInputChannel(hostAdapter);
    const layerController = options.layerController || createLayerController(options.layers || {});
    const renderer = options.renderer || createStageRenderer(layerController);
    const readerImageOptions = (opts = {}) => {
        const bridge = opts.unifiedSettings?.bridge || {};
        return { ...opts, unifiedSettings: {
            ...opts.unifiedSettings,
            bridge: { ...bridge, autoIllustration: mergeLegacyNaiSettings(bridge.autoIllustration, bridge.imageApi) },
        } };
    };
    const readerImageService = options.readerImageService || createReaderImageService({
        mediaCache,
        global: globalObject,
        getUnifiedSettings: getUnifiedSettingsSnapshot,
        hostAdapter,
        imageGenerator: options.imageGenerator || ((request, opts) =>
            imageBackend.generateForReader(request, readerImageOptions(opts))),
        readOriginalImage: (context) => resolveOriginalReaderImage(context),
        providers: options.imageProviders,
        fetch: options.fetch,
    });
    const promptInjector = options.promptInjector || createPromptInjector(globalObject);
    const readWorldInfoExclude = () => (peekBridge().imageApi || {}).worldInfoExclude;
    const illustrationMessageHost = options.illustrationMessageHost || createIllustrationMessageHost(globalObject, { readWorldInfoExclude });
    const naiOfficialClient = options.naiOfficialClient || createNaiOfficialClient({ fetch: options.fetch || (typeof globalObject.fetch === 'function' ? globalObject.fetch.bind(globalObject) : undefined) });
    // 只读一两个字段的地方用浅合并，不为一个开关整份深拷贝配置（素材库大时每条生图日志、每次取阅读模式都很贵）。
    const peekBridge = () => ({ ...(state.legacyIgs && state.legacyIgs.bridge || {}), ...(state.config || {}) });
    // 论坛体勾了「屏蔽生图」：生图服务读到的自动开关一律为关，后端出图入口直接拒绝（见 image-block.js）。
    const imagesBlocked = () => forumBlocksImages((getUnifiedSettingsSnapshot() || {}).readerSettings);
    const readImageBridge = () => {
        const snapshot = getUnifiedSettingsSnapshot() || {};
        const bridge = snapshot.bridge || {};
        const merged = { ...bridge, autoIllustration: mergeLegacyNaiSettings(bridge.autoIllustration, bridge.imageApi) };
        return forumBlocksImages(snapshot.readerSettings) ? withImagesBlocked(merged) : merged;
    };
    // 自动抠图总开关：对所有图像来源生效；关闭时立绘、表情差分、物品图保留原图。未用暗号解锁时强制关闭。
    const alphaMatte = options.alphaMatte || createAlphaMatte(globalObject);
    const autoMatte = (dataUrl, matteOptions) => (!isMatteUnlocked(globalObject) || (readImageBridge().imageApi || {}).autoMatte === false
        ? Promise.resolve(matteOptions && matteOptions.detailed ? { dataUrl, alphaMaskDataUrl: '' } : dataUrl)
        : alphaMatte(dataUrl, matteOptions));
    const imageTaskRuntime = createBuiltinImageTaskRuntime({ readBridge: readImageBridge, registry: presetRegistry, global: globalObject,
        subscribeSettings: handler => events.on('igs:legacy-settings-updated', handler) });
    const llmCallLog = options.llmCallLog || createImageJobLog({
        storage: storageLike,
        storageKey: LLM_CALL_LOG_STORAGE_KEY,
        getSettings: () => cloneData(peekBridge().imageJobLog),
    });
    const secondaryLlm = createImagePromptLlm(options.secondaryLlm
        || createSecondaryLlm(globalObject, { fetch: options.fetch, log: llmCallLog }), presetRegistry, imageTaskRuntime,
        createImageWorldInfoSource(globalObject, { readExclude: readWorldInfoExclude }));
    const imageJobLog = options.imageJobLog || createImageJobLog({
        storage: storageLike,
        getSettings: () => cloneData(peekBridge().imageJobLog),
    });
    const reportImageJob = options.reportImageJob || createImageJobReporter(
        globalObject,
        () => ({ showToasts: peekBridge().showToasts }),
        imageJobLog,
        () => (app.igsUi && typeof app.igsUi.showImageNotice === 'function' ? app.igsUi.showImageNotice.bind(app.igsUi) : null),
    );
    const readAnyReferenceImage = async (url, opts) => {
        if (!isGeneratedAssetUrl(url)) return readReferenceImageUrl(url, globalObject, opts);
        const id = generatedAssetIdOf(url);
        if (!id || typeof generatedAssetStore.readImage !== 'function') return null;
        const image = await generatedAssetStore.readImage(id, opts);
        return image?.id === id && typeof image.dataUrl === 'string' ? image.dataUrl : null;
    };
    // 所有出图（手动 / 自动，CG / 立绘 / 背景 / 物品）都经过这一层，开始和结束各发一次活动事件给阅读器的生成细线。
    const imageBackend = blockImageBackend(trackImageActivity(options.imageBackend || createImageBackend({
        nai: naiOfficialClient,
        getBridge: readImageBridge,
        getSceneAssets: () => sceneAssetsNow(readImageBridge().sceneAssets),
        readReferenceImage: readAnyReferenceImage,
        global: globalObject,
        llm: secondaryLlm,
        onRetry: (event) => { const notice = app.igsUi && app.igsUi.showImageNotice; if (typeof notice === 'function') notice.call(app.igsUi, 'info', event.text); },
        taskRuntime: imageTaskRuntime,
        report: (level, message) => {
            if (imageJobLog && typeof imageJobLog.add === 'function') imageJobLog.add(level, message);
        },
    }), (event) => events.emit(IMAGE_ACTIVITY_EVENT, event)), imagesBlocked);
    // CG 库与自动插图共用同一个插图存储实例；写入 / 删除槽位时顺手更新 CG 库目录。
    const cgIndexStore = options.cgIndexStore || createIndexedDbCgIndexStore(globalObject);
    const illustrationStore = options.illustrationStore || withCgIndexSync(withTavernIllustrationFiles(createIndexedDbIllustrationStore(globalObject), globalObject), cgIndexStore, globalObject);
    const readerModeNow = () => {
        const bridge = peekBridge();
        return String(resolveLegacyReaderMode(undefined, state.legacyIgs && state.legacyIgs.displayMode, bridge) || bridge.openMode || 'pc');
    };
    // 通讯模式开着且没屏蔽生图：照片标签是出图触发点（见 auto-illustration-service.js 的 commPhotoMode）。
    const commPhotoNow = () => {
        const comm = ((getUnifiedSettingsSnapshot() || {}).readerSettings || {}).commReader;
        return comm && comm.on === true && comm.noImages !== true ? { rate: comm.photoRate } : null;
    };
    const illustrationService = options.illustrationService || createAutoIllustrationService({
        messageHost: illustrationMessageHost,
        llm: secondaryLlm,
        nai: imageBackend,
        store: illustrationStore,
        mediaCache,
        getSettings: () => readImageBridge().autoIllustration,
        getCommPhoto: commPhotoNow,
        getReaderMode: readerModeNow,
        getViewport: () => readCgViewport(globalObject, readerModeNow()),
        getSceneAssets: () => sceneAssetsNow(readImageBridge().sceneAssets),
        ensureCgReferences: createCharacterReferenceRecovery({
            readAssets: () => readImageBridge().sceneAssets,
            readContext: () => getSillyTavernContext(globalObject),
            saveAssets: sceneAssets => saveUnifiedSettings({ bridge: { sceneAssets } }),
            getService: () => assetGenerationService,
        }),
        captureCgOutfitScope: (keys) => captureOutfitScope(readImageBridge().sceneAssets || {},
            resolveAssetScope(getSillyTavernContext(globalObject)).key, keys),
        stageCgOutfits: (record, floor) => {
            const bridge = readImageBridge();
            const staged = prepareCgOutfitCandidates(bridge.sceneAssets || {},
                resolveAssetScope(getSillyTavernContext(globalObject)).key, record, floor);
            if (!staged.ok) return staged;
            const loaded = loadStoryOutfitCandidates(storageLike);
            if (!loaded.ok) return loaded;
            const existing = new Set(loaded.items.map(row => row.id));
            return saveStoryOutfitCandidates(storageLike, staged.items.filter(row => !existing.has(row.id)));
        },
        imageCodec: options.imageCodec || createCanvasImageCodec(globalObject),
        readSpritePrompt: async (url) => (isGeneratedAssetUrl(url) && typeof assetGenerationService?.getImagePrompt === 'function'
            ? assetGenerationService.getImagePrompt(generatedAssetIdOf(url)) : null),
        readCgReferenceImage: async (url, options) => {
            if (!isGeneratedAssetUrl(url)) {
                const dataUrl = await readReferenceImageUrl(url, globalObject, options);
                return dataUrl === null ? null : { type: 'sprite', dataUrl };
            }
            const id = generatedAssetIdOf(url);
            if (typeof generatedAssetStore.readImage !== 'function') throw new Error('reference-read-unavailable');
            const image = await generatedAssetStore.readImage(id, options);
            if (image && (image.id !== id || image.type !== 'sprite')) throw new Error('reference-type-invalid');
            return image;
        },
        subscribeCgAppearance: handler => {
            const offs = [events.on('igs:legacy-settings-updated', () => handler({})),
                events.on(GENERATED_ASSET_UPDATED_EVENT, detail => {
                    if (!['image-loaded', 'hydrated'].includes(detail?.reason)) handler(detail);
                })];
            for (const name of ['CHAT_CHANGED', 'MESSAGE_SWIPED', 'MESSAGE_UPDATED', 'MESSAGE_DELETED'])
                offs.push(illustrationMessageHost.on(name, () => handler({ targetChanged: true })));
            return () => offs.forEach(off => off?.());
        },
        resolveCgReference: async (characterKey, assets) => {
            const url = assets.characters?.[characterKey]?.['默认'] || assets.generated?.characters?.[characterKey]?.['默认'] || '';
            if (!isGeneratedAssetUrl(url)) return url;
            const image = await generatedAssetStore.getImage(generatedAssetIdOf(url));
            return image?.dataUrl || '';
        },
        getSourceFilter: () => readImageBridge().sourceFilter,
        events,
        random: options.random,
        report: reportImageJob,
    });
    // 物品图与素材补全共用 igs-generated-assets 存储实例。
    const generatedAssetStore = options.generatedAssetStore || withTavernGeneratedAssetFiles(createIndexedDbGeneratedAssetStore(globalObject), globalObject);
    const characterDnaStore = createCharacterDnaStore({
        readAssets: () => readImageBridge().sceneAssets,
        readContext: () => getSillyTavernContext(globalObject),
        saveAssets: sceneAssets => saveUnifiedSettings({ bridge: { sceneAssets } }),
        onPlaceholderSaved: (before, next) => app.igsUi?.syncStoryOutfitDraft?.(before, next),
    });
    const assetGenerationService = options.assetGenerationService || createAssetGenerationService({
        global: globalObject,
        messageHost: illustrationMessageHost,
        llm: secondaryLlm,
        nai: imageBackend,
        ensurePortraitPlaceholders: entries => characterDnaStore.ensurePortraitPlaceholders(entries),
        registerCreatureProfiles: hints => (creatureSystemEnabled() ? characterDnaStore.registerCreatures(hints) : { ok: true, changed: false }),
        captureCharacterDnaTarget: name => {
            const target = characterDnaStore.capture(name);
            return app.igsUi?.withCharacterDnaDraftSync?.(target) || target;
        },
        store: generatedAssetStore,
        readReferenceImage: readAnyReferenceImage,
        mediaCache,
        readProtectedImageIds: () => protectedAssetImageIds({
            readSceneAssets: () => readImageBridge().sceneAssets || {},
            storage: storageLike, illustrationStore,
        }),
        matte: autoMatte,
        getPromptScheme: createPromptSchemeReader(presetRegistry),
        getSettings: () => {
            const bridge = readImageBridge();
            return { autoIllustration: bridge.autoIllustration, sceneAssets: sceneAssetsNow(bridge.sceneAssets), imageApi: bridge.imageApi };
        },
        getReaderMode: readerModeNow,
        getViewport: () => readCgViewport(globalObject, readerModeNow()),
        getSourceFilter: () => readImageBridge().sourceFilter,
        events,
        report: reportImageJob,
        thumbStore: options.assetThumbStore !== undefined ? options.assetThumbStore : createIndexedDbAssetThumbStore(globalObject),
        makeThumb: createAssetThumbnailer(globalObject),
    });
    const storyOutfits = assetGenerationService.writeWardrobePrompt && storageLike
        ? createStoryOutfitRuntime({ storage: storageLike, assets: assetGenerationService,
            messageHost: illustrationMessageHost,
            readContext: () => getSillyTavernContext(globalObject), readBridge: readImageBridge,
            getSourceFilter: () => readImageBridge().sourceFilter,
            ensurePortraitPlaceholders: entries => characterDnaStore.ensurePortraitPlaceholders(entries),
            saveAssets: sceneAssets => saveUnifiedSettings({ bridge: { sceneAssets } }),
            onAssetsSaved: (before, next) => app.igsUi?.syncStoryOutfitDraft?.(before, next),
            onAutoResult(_row, result) {
                if (result?.ok) reportImageJob('success', '剧情服装和对应立绘已保存');
                else reportImageJob('error', '剧情服装自动处理未完成，请在服装审核或生图日志中查看详情');
            },
        }) : null;
    generatedAssetStore.setReferenceResolver?.(() => readImageBridge().sceneAssets);
    const media = createMediaRuntime(globalObject, { generatedAssetStore });
    const itemCg = createItemAndCgServices({
        mediaCache: media.cache,
        globalObject,
        messageHost: illustrationMessageHost,
        llm: secondaryLlm,
        nai: imageBackend,
        generatedAssetStore,
        illustrationStore,
        clearIllustration: (query) => illustrationService.clearIllustration(query),
        getBridge: readImageBridge,
        events,
        matte: autoMatte,
        report: reportImageJob,
        itemImageService: options.itemImageService,
        cgGalleryService: options.cgGalleryService,
        cgGalleryStore: options.cgGalleryStore,
        cgIndexStore,
        getReaderSettings: () => (getUnifiedSettingsSnapshot() || {}).readerSettings || {},
    });
    // 阅读器「保存图片」绕过 WebP 压缩预览缓存，直接读取磁盘文件或存储记录里的原件 Blob。
    async function resolveOriginalReaderImage(context = {}) {
        const url = String(context.url || context.currentUrl || '').trim();
        if (!url) return null;
        const blobFromRaw = async (raw) => {
            const value = String(raw || '').trim();
            if (!value) return null;
            if (isImagePath(value)) {
                return createTavernImageFiles(globalObject, 'igs-media').readBlob(value, { signal: context.signal });
            }
            if (/^data:image\//i.test(value)) {
                return dataUrlBlob(value, {
                    Blob: globalObject.Blob || globalThis.Blob,
                    atob: globalObject.atob || globalThis.atob,
                });
            }
            return null;
        };
        const readCgOriginal = async (slotKey) => {
            if (!slotKey) return null;
            if (typeof itemCg?.cgGallery?.readOriginalBlob === 'function') {
                const got = await itemCg.cgGallery.readOriginalBlob({ kind: 'cg', key: slotKey }).catch(() => null);
                if (got?.ok && got.blob) return { ok: true, blob: got.blob };
            }
            if (typeof illustrationStore?.getSlotRecord === 'function') {
                const rec = await illustrationStore.getSlotRecord(slotKey).catch(() => null);
                if (rec && rec.status === 'done' && rec.dataUrl) {
                    const blob = await blobFromRaw(rec.dataUrl).catch(() => null);
                    if (blob) return { ok: true, blob };
                }
            }
            return null;
        };
        const readAssetOriginal = async (assetId) => {
            if (!assetId) return null;
            let rec = null;
            if (typeof generatedAssetStore?.getImageRecord === 'function') {
                rec = await generatedAssetStore.getImageRecord(assetId).catch(() => null);
            } else if (typeof assetGenerationService?.readStoredImageRecord === 'function') {
                rec = await assetGenerationService.readStoredImageRecord(assetId).catch(() => null);
            } else if (typeof generatedAssetStore?.getImage === 'function') {
                rec = await generatedAssetStore.getImage(assetId, { original: true }).catch(() => null);
            }
            const blob = rec?.dataUrl ? await blobFromRaw(rec.dataUrl).catch(() => null) : null;
            return blob ? { ok: true, blob } : null;
        };
        const readPhotoOriginal = async (photoId) => {
            if (!photoId || typeof itemCg?.cgGallery?.readOriginalBlob !== 'function') return null;
            const got = await itemCg.cgGallery.readOriginalBlob({ kind: 'photo', photoId }).catch(() => null);
            return got?.ok && got.blob ? { ok: true, blob: got.blob } : null;
        };

        const slotNum = Number(context.illustrationSlot);
        if (Number.isInteger(slotNum) && slotNum >= 1 && (!context.illustrationUrl || url === context.illustrationUrl)) {
            const msgId = Number(context.messageId ?? context.message?.id);
            if (Number.isInteger(msgId) && msgId >= 0) {
                const floorInfo = typeof illustrationMessageHost?.readFloor === 'function'
                    ? illustrationMessageHost.readFloor(msgId) || {}
                    : {};
                const chatId = String(context.chatId || floorInfo.chatId || illustrationMessageHost?.getChatId?.() || '').trim();
                const swipeId = context.swipeId != null ? Number(context.swipeId) : Number(floorInfo.swipeId || 0);
                if (chatId && Number.isInteger(swipeId) && swipeId >= 0) {
                    const got = await readCgOriginal(`${chatId}|${msgId}|${swipeId}|${slotNum}`);
                    if (got) return got;
                }
            }
        }

        const sourceUrl = String(context.backgroundSourceUrl || '').trim();
        if (sourceUrl && isGeneratedAssetUrl(sourceUrl) && (!context.backgroundImage || url === context.backgroundImage)) {
            const got = await readAssetOriginal(generatedAssetIdOf(sourceUrl));
            if (got) return got;
        }
        if (isGeneratedAssetUrl(url)) {
            const got = await readAssetOriginal(generatedAssetIdOf(url));
            if (got) return got;
        }

        const cache = media?.cache || mediaCache;
        const keys = typeof cache?.sourceIds === 'function'
            ? cache.sourceIds(url)
            : (typeof cache?.sourceId === 'function' ? [cache.sourceId(url)].filter(Boolean) : []);
        const ordered = [
            ...keys.filter((key) => isImagePath(key)),
            ...keys.filter((key) => !isImagePath(key)),
        ];
        for (const key of ordered) {
            if (isImagePath(key)) {
                const blob = await blobFromRaw(key).catch(() => null);
                if (blob) return { ok: true, blob };
            } else if (key.startsWith('cg:')) {
                const got = await readCgOriginal(key.slice(3));
                if (got) return got;
            } else if (key.startsWith('asset:') || key.startsWith('thumb:asset:')) {
                const got = await readAssetOriginal(key.replace(/^(?:thumb:)?asset:/, ''));
                if (got) return got;
            } else if (key.startsWith('photo|') || key.startsWith('photo:')) {
                const got = await readPhotoOriginal(key.replace(/^photo[|:]/, ''));
                if (got) return got;
            }
        }
        return null;
    }

    const state = {
        status: 'booting',
        config: mergeInitialConfig(options.config, legacyIgs),
        legacyIgs,
        currentScene: createSceneState(),
        lastRender: null,
        destroyed: false,
    };

    // 弹窗外放（隐藏模式）：开关与暗号见 media/popup-bridge-unlock.js；阅读器开着时不转发。
    const popupBridge = createPopupBridge({ events, global: globalObject, allowed: () => (((getUnifiedSettingsSnapshot() || {}).bridge || {}).showToasts !== false), readerOpen: () => { try { return Boolean(app.igsUi && app.igsUi.getState().activeReader); } catch (error) { return false; } } });
    events.on(IMAGE_ACTIVITY_EVENT, (event) => { if (event && event.type === 'end' && event.ok !== null) popupBridge.emit('image', { id: event.id, imageKind: event.kind, ok: event.ok === true, error: event.error || '' }); });
    const app = {
        version: IGS_VERSION,
        // 公开接口 IGS.api.characters 的只读读取器。
        characterDnaReaders: {
            readAssets: () => readImageBridge().sceneAssets,
            readContext: () => getSillyTavernContext(globalObject),
            // 数据库穿戴线索，仅在被调用时读一次。
            readClues: (names) => {
                const read = createShujukuClient(globalObject.AutoCardUpdaterAPI).readTables();
                return collectOutfitClues(read, names, read.ok === false ? [] : parseTables(read.data));
            },
        },
        // 公开接口 IGS.stats 的只读读取器；runtime 在 app 之后创建，调用时再取。
        statsReaders: {
            onPopup: (handler) => popupBridge.subscribe(handler),
            fame: () => (app.statsRuntime && typeof app.statsRuntime.fameSnapshot === 'function' ? app.statsRuntime.fameSnapshot() : []),
            investigator: () => (app.statsRuntime && typeof app.statsRuntime.investigatorSnapshot === 'function' ? app.statsRuntime.investigatorSnapshot() : null),
            npcCoc: (name) => (app.statsRuntime && typeof app.statsRuntime.npcCocSnapshot === 'function' ? app.statsRuntime.npcCocSnapshot(name) : null),
            importNpcCocText: (text) => (app.statsRuntime && typeof app.statsRuntime.importNpcCocText === 'function' ? app.statsRuntime.importNpcCocText(text) : Promise.resolve({ ok: false, reason: 'stats-runtime-missing', created: [], skipped: [] })),
            favor: () => (app.statsRuntime && typeof app.statsRuntime.favorSnapshot === 'function' ? app.statsRuntime.favorSnapshot() : []),
            // 主角状态栏条目（体力、压力、金钱等，与 IGS 状态栏同源）：[{ label, percent, display }]；未启用返回 []。
            hero: () => {
                const lookup = app.statsRuntime && typeof app.statsRuntime.protagonistLookup === 'function' ? app.statsRuntime.protagonistLookup() : null;
                const found = typeof lookup === 'function' ? lookup('主角') : null;
                return found && Array.isArray(found.metrics) ? found.metrics.map((m) => ({ label: m.label, percent: m.percent, display: m.display })) : [];
            },
            // 状态栏头像的可显示地址（igs-gen: 已换成实际图片，图还没读出来时为空串）；按名字依次试别名。
            avatar: (names) => app.statsReaders.avatarInfo(names).url,
            // 状态栏头像：{ url, kind }。先取自定义头像；状态栏头像来源选了「跟随立绘」且没有自定义头像时，
            // 取角色素材里的立绘（不开阅读器也能用），kind 为 'sprite'，由状态栏裁脸。
            avatarInfo: (names) => {
                const assets = sceneAssetsNow(readImageBridge().sceneAssets);
                const show = (raw) => {
                    if (!raw) return '';
                    if (!isGeneratedAssetUrl(raw)) return raw;
                    const url = assetGenerationService && typeof assetGenerationService.resolveUrl === 'function' ? assetGenerationService.resolveUrl(raw) : '';
                    return url ? String(url) : '';
                };
                const list = Array.isArray(names) ? names : [names];
                for (const name of list) {
                    const url = show(resolveStatusAvatar(assets && assets.statusAvatars, name));
                    if (url) return { url, kind: 'avatar' };
                }
                const source = normalizeStatusHudSettings(((getUnifiedSettingsSnapshot() || {}).readerSettings || {}).statusHud).avatarSource;
                if (source === 'sprite') {
                    for (const name of list) {
                        try {
                            const sprite = resolveSpriteAsset(name, '', { sceneAssets: assets });
                            const url = sprite && sprite.url ? show(String(sprite.url)) : '';
                            if (url) return { url, kind: 'sprite' };
                        } catch (error) { /* 取不到立绘就退回首字占位 */ }
                    }
                }
                return { url: '', kind: '' };
            },
            // 杂志海报头图元信息：角色卡名 + 当前世界观英文大字。
            posterMeta: () => {
                const ctx = getSillyTavernContext(globalObject);
                const card = titleCardOf(ctx);
                const worldview = resolveWorldview(((getUnifiedSettingsSnapshot() || {}).bridge || {}).sceneAssets);
                return {
                    title: card.name || 'Immersive Galgame System',
                    worldview,
                    worldEn: POSTER_WORLD_EN[worldview] || 'AFFECTION',
                };
            },
            // 海报状态栏 CG 轮换：本楼 CG → 本聊天收藏/最新 CG 与照片 → 事件 CG → 场景背景 → 角色卡封面；相对路径转绝对 URL 适配 srcdoc iframe。
            cgsVersion: () => state.cgRevision || 0,
            cgs: async (opts = {}) => {
                const ctx = getSillyTavernContext(globalObject);
                const card = titleCardOf(ctx);
                const limit = Math.max(1, Math.min(12, Math.round(Number(opts && opts.limit) || 8)));
                const targetMid = opts && opts.messageId != null && opts.messageId !== '' && Number.isFinite(Number(opts.messageId))
                    ? Number(opts.messageId)
                    : null;
                const baseHref = (globalObject && globalObject.location && globalObject.location.href) || '';
                const toDisplayUrl = (raw) => {
                    let s = String(raw || '').trim();
                    if (!s) return '';
                    if (isGeneratedAssetUrl(s)) {
                        s = assetGenerationService && typeof assetGenerationService.resolveUrl === 'function'
                            ? String(assetGenerationService.resolveUrl(s) || '').trim()
                            : '';
                    }
                    if (!s) return '';
                    if (/^(?:data:|blob:|https?:\/\/)/i.test(s)) return s;
                    if (baseHref) {
                        try { return new URL(s, baseHref).href; } catch (error) { /* 回退原串 */ }
                    }
                    return s;
                };
                const parseTs = (val) => {
                    if (typeof val === 'number' && Number.isFinite(val)) return val;
                    const parsed = Date.parse(String(val || ''));
                    return Number.isFinite(parsed) ? parsed : (Number(val) || 0);
                };
                const out = [];
                const seen = new Set();
                const pushCover = (item) => {
                    if (!item || out.length >= limit) return;
                    const src = toDisplayUrl(item.src);
                    if (!src || seen.has(src)) return;
                    seen.add(src);
                    out.push({ ...item, src });
                };
                const cgGallery = itemCg && itemCg.cgGallery;
                if (cgGallery && typeof cgGallery.readIndex === 'function') {
                    let indexed = await cgGallery.readIndex();
                    let all = indexed && Array.isArray(indexed.entries) ? indexed.entries : [];
                    if (!all.length && !state.cgIndexSyncedOnce && typeof cgGallery.syncIndex === 'function') {
                        state.cgIndexSyncedOnce = true;
                        try {
                            await cgGallery.syncIndex();
                            indexed = await cgGallery.readIndex();
                            all = indexed && Array.isArray(indexed.entries) ? indexed.entries : [];
                        } catch (error) { /* 同步失败不影响兜底 */ }
                    }
                    const visible = all.filter((e) => e && e.ready !== false && !e.hidden);
                    const chatId = String((ctx || {}).chatId || '');
                    const inChat = chatId ? visible.filter((e) => String(e.chatId || '') === chatId) : [];
                    const pool = (inChat.length ? inChat : visible).slice();
                    pool.sort((a, b) => {
                        const aMatch = targetMid !== null && Number(a.messageId) === targetMid ? 1 : 0;
                        const bMatch = targetMid !== null && Number(b.messageId) === targetMid ? 1 : 0;
                        if (bMatch !== aMatch) return bMatch - aMatch;
                        const favDiff = Number(Boolean(b.favorite)) - Number(Boolean(a.favorite));
                        if (favDiff) return favDiff;
                        return parseTs(b.updatedAt) - parseTs(a.updatedAt);
                    });
                    const picked = pool.slice(0, limit);
                    const thumbs = typeof cgGallery.readThumbs === 'function' ? await cgGallery.readThumbs(picked) : new Map();
                    for (const entry of picked) {
                        let src = '';
                        try {
                            const full = typeof cgGallery.readFull === 'function' ? await cgGallery.readFull(entry) : null;
                            if (full && full.ok && full.dataUrl) src = String(full.dataUrl);
                        } catch (error) { /* 原图读不到就退缩略图 */ }
                        if (!src && thumbs && typeof thumbs.get === 'function') {
                            const th = thumbs.get(entry.key);
                            if (typeof th === 'string') src = th;
                            else if (th && th.dataUrl) src = String(th.dataUrl);
                        }
                        if (!src) continue;
                        const mid = Number.isFinite(Number(entry.messageId)) ? Number(entry.messageId) : null;
                        const isFloor = targetMid !== null && mid === targetMid;
                        const floorCap = entry.kind === 'photo'
                            ? '剧情照片'
                            : (mid !== null ? `第 ${mid} 楼 CG` : '剧情 CG');
                        pushCover({
                            key: String(entry.key || ''),
                            src,
                            kind: String(entry.kind || 'cg'),
                            caption: String(entry.caption || floorCap),
                            tag: isFloor ? '本楼 CG' : (entry.kind === 'photo' ? '相册' : '剧情 CG'),
                            favorite: Boolean(entry.favorite),
                            updatedAt: parseTs(entry.updatedAt),
                            messageId: mid,
                        });
                    }
                }
                const assets = sceneAssetsNow(((getUnifiedSettingsSnapshot() || {}).bridge || {}).sceneAssets) || {};
                const eventCgs = assets.eventCgs && typeof assets.eventCgs === 'object' ? assets.eventCgs : {};
                for (const [name, entry] of Object.entries(eventCgs)) {
                    if (out.length >= limit) break;
                    const rawUrl = typeof entry === 'string' ? entry : (entry && entry.url);
                    if (!rawUrl) continue;
                    pushCover({
                        key: 'event-cg:' + name,
                        src: rawUrl,
                        kind: 'event-cg',
                        caption: name,
                        tag: '事件 CG',
                        favorite: false,
                        updatedAt: 0,
                        messageId: null,
                    });
                }
                if (out.length < Math.min(limit, 4)) {
                    const sceneSources = [
                        (assets.generated && assets.generated.scenes) || {},
                        assets.scenes || {},
                    ];
                    for (const map of sceneSources) {
                        for (const [name, entry] of Object.entries(map || {})) {
                            if (out.length >= Math.min(limit, 5)) break;
                            const rawUrl = typeof entry === 'string' ? entry : (entry && entry.url);
                            if (!rawUrl) continue;
                            pushCover({
                                key: 'scene:' + name,
                                src: rawUrl,
                                kind: 'scene',
                                caption: name,
                                tag: '场景剧照',
                                favorite: false,
                                updatedAt: 0,
                                messageId: null,
                            });
                        }
                    }
                }
                if (card && card.avatarUrl) {
                    pushCover({
                        key: 'card-cover',
                        src: card.avatarUrl,
                        kind: 'cover',
                        caption: card.name || '封面',
                        tag: 'COVER',
                        favorite: false,
                        updatedAt: 0,
                        messageId: null,
                    });
                }
                return out.slice(0, limit);
            },
        },
        // 公开接口 IGS.api.notify 的播放回调；igsUi 在 app 之后挂载，调用时再取。
        notifyPlayer: {
            show: (message) => (app.igsUi && typeof app.igsUi.playExternalNotify === 'function' ? app.igsUi.playExternalNotify(message) : { played: 0, reason: 'reader-closed' }),
        },
        global: globalObject,
        media,
        events,
        illustrations: illustrationService,
        generatedAssets: assetGenerationService,
        imageJobLog,
        llmCallLog,
        hostAdapter,
        itemImages: itemCg.itemImages,
        cgGallery: itemCg.cgGallery,
        storage: storageLike,
        presetRegistry,
        refresh,
        typeAndSend,
        generateImage,
        collectMessageImages,
        getState,
        getConfig,
        getPresetRegistry,
        getLegacyIgsSettings,
        getUnifiedSettingsSnapshot,
        saveUnifiedSettings,
        destroy,
        shutdown,
        igsUi: null,
        magicWandEntry: null,
        extensionPanel: null,
    };
    const offMediaClear = media.cache.onClear(() => {
        events.emit('igs:media-cache-cleared');
    });
    let publicApi = null;
    let sceneAssetsInjectionTimer = null;
    // 卡牌战斗服务：statsRuntime 在阅读器之后创建，buildMode 按需读取；设置变化与新楼出图就绪时同步。
    // 属性底数与剧情货币配置共用：IGS 自己持有的聊天级数据写在 chat_metadata，保存后读回服务器确认。
    const igsChatMetadata = () => {
        const context = resolveTavernContext();
        return context?.chatMetadata && typeof context.saveMetadata === 'function'
            ? { data: context.chatMetadata, save: () => context.saveMetadata(),
                verify: async (key, expected) => {
                    const saved = await readSavedChatMetadata(context, globalObject.fetch?.bind(globalObject));
                    return saved ? JSON.stringify(saved[key]) === JSON.stringify(expected) : null;
                } } : null;
    };
    const chatStore = createIgsChatStore({
        storage: storageLike,
        onAttributesConfirmed: owner => { scheduleStatsChanged(owner); prepareCombatProtagonist(); },
        chatMetadata: igsChatMetadata,
        api: () => globalObject.AutoCardUpdaterAPI || null,
        chatId: () => String(illustrationMessageHost.getChatId?.() || ''),
        userName: () => illustrationMessageHost.getUserName?.() || '',
        sourceFilter: () => readImageBridge().sourceFilter,
        chat: () => resolveTavernContext()?.chat || [],
        evidence: chatId => readIgsChatEvidence({ context: resolveTavernContext(), chatId, storage: storageLike }),
    });
    const pointsFloorRecord = createPointsFloorRecord(globalObject);
    const combatServices = options.combatServices || createCombatServices({
        global: globalObject,
        chatStore,
        storage: storageLike,
        chatRecord: createCombatChatRecord(globalObject),
        pointsFloorRecord,
        send: (text, options) => typeAndSend(text, options),
        request: (prompt, llm) => secondaryLlm.request(prompt, llm),
        retryDelays: [],
        generationMaxRounds: 0,
        getReaderSettings: () => (getUnifiedSettingsSnapshot() || {}).readerSettings || {},
        getAutoIllustration: () => readImageBridge().autoIllustration,
        getSourceFilter: () => readImageBridge().sourceFilter,
        getChatId: () => (typeof illustrationMessageHost.getChatId === 'function' ? illustrationMessageHost.getChatId() : ''),
        getUserName: () => (typeof illustrationMessageHost.getUserName === 'function' ? illustrationMessageHost.getUserName() : ''),
        // 战斗积分与数值侧金钱合并成一个钱包：主角余额里并入数值侧金钱（statsRuntime 在战斗服务之后创建，按需读取）。
        getWallet: () => (app.statsRuntime && typeof app.statsRuntime.walletMoney === 'function' ? app.statsRuntime.walletMoney() : 0),
        // 敌人模板 M7 盗金：开战时快照剧情货币余额（只读）；未启用剧情货币时为 null。
        getCurrency: () => (app.statsRuntime && typeof app.statsRuntime.currencyBalance === 'function' ? app.statsRuntime.currencyBalance() : null),
        readLore: (name) => (typeof illustrationMessageHost.readCharacterLore === 'function'
            ? illustrationMessageHost.readCharacterLore(name, { includeWorldInfo: false }) : []),
        readGenerationMaterials: createCombatGenerationMaterials(globalObject),
        readStoryContext: createCombatStoryContext(globalObject, {
            resolveWorldInfo: createImageWorldInfoSource(globalObject, { readExclude: readWorldInfoExclude }),
        }),
        readFloor: (id) => illustrationMessageHost.readFloor(id),
        writeFloor: (id, text, floor, writeOptions) => illustrationMessageHost.writeFloor(id, text, floor, writeOptions),
        buildMode: () => (typeof app.statsRuntime?.buildPolicy === 'function'
            ? app.statsRuntime.buildPolicy() : { ready: false, reason: 'stats-build-policy-waiting' }),
        traitNamesOf: (name) => (app.statsRuntime && typeof app.statsRuntime.traitNamesOf === 'function' ? app.statsRuntime.traitNamesOf(name) : null),

        getChallengeSnapshot: () => (app.statsRuntime && typeof app.statsRuntime.challengeSnapshot === 'function' ? app.statsRuntime.challengeSnapshot() : null),
    });
    app.combatServices = combatServices;
    const prepareCombatProtagonist = () => {
        if (state.destroyed || !startupReady) return;
        if (typeof combatServices.prepareProtagonist === 'function') combatServices.prepareProtagonist();
    };
    const syncCombat = () => {
        if (state.destroyed || !startupReady) return;
        combatServices.syncRegex();
        combatServices.refreshGrowth();
        prepareCombatProtagonist();
    };
    state.combatSettingsOff = events.on('igs:legacy-settings-updated', syncCombat);
    state.combatFloorOff = typeof illustrationMessageHost.onImageFloorReady === 'function' && typeof combatServices.autoPrepare === 'function'
        ? illustrationMessageHost.onImageFloorReady((floor) => {
            if (state.destroyed || !startupReady) return;
            combatServices.refreshGrowth();
            prepareCombatProtagonist();
            combatServices.autoPrepare(floor);
            if (typeof combatServices.autoGrowth === 'function') combatServices.autoGrowth(floor);
        })
        : null;
    app.igsUi = options.igsUi || createIgsReaderHost({
        global: globalObject,
        onReaderClose: typeof options.onReaderClose === 'function' ? options.onReaderClose : null,
        // statsRuntime 在阅读器之后创建，这里按需读取。
        statsLookup: () => (app.statsRuntime && typeof app.statsRuntime.metricsLookup === 'function' ? app.statsRuntime.metricsLookup() : null),
        statsCocSkill: (skill) => (app.statsRuntime && typeof app.statsRuntime.cocSkillOf === 'function' ? app.statsRuntime.cocSkillOf(skill) : null),
        statsIsCoc: () => !!(app.statsRuntime && typeof app.statsRuntime.investigatorSnapshot === 'function' && app.statsRuntime.investigatorSnapshot()),
        statsAbilities: (name) => (app.statsRuntime && typeof app.statsRuntime.abilitiesOf === 'function' ? app.statsRuntime.abilitiesOf(name) : null),
        traitNamesOf: (name) => (app.statsRuntime && typeof app.statsRuntime.traitNamesOf === 'function' ? app.statsRuntime.traitNamesOf(name) : null),
        statsFavorOverview: () => (app.statsRuntime && typeof app.statsRuntime.favorOverview === 'function' ? app.statsRuntime.favorOverview() : null),
        statsProtagonistLookup: () => (app.statsRuntime && typeof app.statsRuntime.protagonistLookup === 'function' ? app.statsRuntime.protagonistLookup() : null),
        statsProtagonistBlock: () => (app.statsRuntime && typeof app.statsRuntime.protagonistBlock === 'function' ? app.statsRuntime.protagonistBlock() : null),
        onStatsUpdated: (handler) => events.on('igs:stats-updated', handler),
        isStatsEnabled: () => {
            const snap = getUnifiedSettingsSnapshot() || {};
            return Boolean((snap.bridge && snap.bridge.stats && snap.bridge.stats.enabled === true) || combatExpansionEnabled(snap.readerSettings));
        },
        statsChat: () => (app.statsRuntime ? app.statsRuntime.chatStatus() : null),
        statsArchive: () => (app.statsRuntime ? app.statsRuntime.archive() : null),
        statsStorageReport: () => (app.statsRuntime ? app.statsRuntime.storageReport() : '数值系统未加载（总开关关闭或未初始化）'),
        // 推送映射页：读当前表格，按草稿里的覆盖值标出每列状态；没装数据库插件时返回 null。
        statsMappings: (overridesByFingerprint) => {
            const api = globalObject.AutoCardUpdaterAPI;
            const currencyName = app.statsRuntime?.archive()?.currency?.name || '';
            return api ? describeStatMappings(createShujukuClient(api).readTables(), overridesByFingerprint || {}, { currencyName }) : null;
        },
        // 数值 v2：选项骰子走 IGS 引擎（未启用时返回 null，交回 AcuDice）、选项成功率、阅读器提示条、诊断与存档区操作。
        statsDice: (raw, ctx) => (app.statsRuntime ? app.statsRuntime.resolveDice(raw, ctx) : null),
        statsDiceChance: (raw) => (app.statsRuntime ? app.statsRuntime.diceChance(raw) : null),
        statsNotices: () => (app.statsRuntime ? app.statsRuntime.notices() : []),
        statsNoticeAction: (id, action) => (app.statsRuntime ? app.statsRuntime.noticeAction(id, action) : { ok: false, reason: 'stats-runtime-missing' }),
        statsDiagnose: (messageId) => (app.statsRuntime ? app.statsRuntime.diagnose(messageId) : ''),
        statsOp: (kind, op, name, payload) => {
            const rt = app.statsRuntime;
            if (!rt) return { ok: false, reason: 'stats-runtime-missing' };
            if (kind === 'sheet') return rt.sheetOp(op, name, payload);
            if (kind === 'skill') return rt.skillOp(op, name, payload);
            if (kind === 'hero') return rt.heroOp(op, name, payload);
            if (kind === 'relation') return rt.relationOp(op, name, payload);
            if (kind === 'npc') {
                if (op === 'policy') return rt.setNpcPolicy(payload?.policy ?? name);
                if (op === 'choice') return rt.setNpcChoice(name, payload?.choice ?? null);
                return { ok: false, reason: 'stats-op-unknown' };
            }
            if ((kind === 'currency' || kind === 'hero-init') && op === 'retry') return rt.retryCurrency();
            if ((kind === 'currency' || kind === 'hero-init') && op === 'cancel') return rt.cancelCurrency();
            if ((kind === 'currency' || kind === 'hero-init') && op === 'restart') return rt.restartCurrency();
            if (kind === 'attrs') {
                const owner = chatStore.get();
                if (payload?.chatId !== owner.chatId || payload?.ownerGeneration !== owner.generation || typeof payload?.expectedRevision !== 'string')
                    return { ok: false, reason: 'request-stale' };
                const heroName = (typeof illustrationMessageHost.getUserName === 'function' && String(illustrationMessageHost.getUserName() || '').trim()) || '主角';
                if (!payload?.role) {
                    return Promise.resolve(owner.attributeAccess.editHero(heroName, payload?.scores, {
                        expectedRevision: payload.expectedRevision,
                        uncapped: payload.uncapped === true,
                        signal: payload.signal,
                        shouldStart: () => !state.destroyed && chatStore.get() === owner,
                    })).then((written) => (written && written.ok === true ? { ok: true } : { ok: false, reason: (written && written.reason) || 'stats-hero-edit-failed' }),
                        () => ({ ok: false, reason: 'stats-hero-edit-failed' }));
                }
                const value = { className: String(payload && payload.className || ''), role: payload && payload.role, scores: payload && payload.scores };
                return Promise.resolve(combatServices.writeManualInit(heroName, value, { replace: true, expectedRevision: payload.expectedRevision,
                    signal: payload.signal, shouldStart: () => !state.destroyed && chatStore.get() === owner }))
                    .then((written) => (written && written.ok === true ? { ok: true } : { ok: false, reason: (written && written.reason) || 'combat-init-write-failed' }),
                        () => ({ ok: false, reason: 'combat-init-write-failed' }));
            }
            if (kind === 'generate') return rt.generateSheets(name ? [name] : null);
            if (kind === 'backfill') return rt.runBackfill();
            if (kind === 'backup') return rt.dropBackup();
            return { ok: false, reason: 'stats-op-unknown' };
        },
        // CoC 调查员档：读档 / 应用 / 清除，直接转运行时。
        statsCoc: (kind, payload) => {
            const rt = app.statsRuntime;
            if (kind === 'sheet') return rt && typeof rt.cocSheet === 'function' ? rt.cocSheet() : null;
            if (kind === 'mode') return rt && typeof rt.cocMode === 'function' ? rt.cocMode() : 'daily';
            if (kind === 'live') return rt && typeof rt.cocLive === 'function' ? rt.cocLive() : null;
            if (kind === 'npc') return rt && typeof rt.npcCocModel === 'function' ? rt.npcCocModel() : null;
            if (!rt || typeof rt.applyCocSheet !== 'function') return { ok: false, reason: 'stats-runtime-missing' };
            if (kind === 'npcApply') return rt.applyNpcCoc(payload && payload.name, payload && payload.sheet);
            if (kind === 'npcClear') return rt.clearNpcCoc(payload);
            if (kind === 'npcGenerate') return rt.generateNpcCoc(payload);
            if (kind === 'setMode') return rt.setCocMode(payload);
            return kind === 'clear' ? rt.clearCocSheet() : rt.applyCocSheet(payload);
        },
        statsChatAction: (kind, payload) => {
            if (!app.statsRuntime) return { ok: false, reason: 'stats-runtime-missing' };
            if (kind === 'mode') return app.statsRuntime.setBuildMode(payload && payload.mode);
            if (kind !== 'enable') return app.statsRuntime.disableForChat();
            if (payload && Object.hasOwn(payload, 'build')) {
                const built = buildInitialState(payload.build, { worldview: payload.worldview });
                if (!built.ok) return { ok: false, reason: built.reason };
                return app.statsRuntime.enableForChat({ initial: built.state, skillAttributes: built.summary.attributes });
            }
            return app.statsRuntime.enableForChat();
        },
        media,
        version: app.version,
        presetRegistry,
        random: options.random,
        getIllustrationSource: (messageId) => illustrationMessageHost.readFloor(messageId),
        getIllustrationUrl: (query) => illustrationService.getIllustrationUrl(query),
        illustrations: illustrationService,
        isIllustrationEnabled: () => { const cfg = readImageBridge().autoIllustration || {}; return Boolean(cfg.nsfwEnabled || cfg.interludeEnabled || commPhotoNow()); },
        onIllustrationUpdated: (handler) => events.on(ILLUSTRATION_UPDATED_EVENT, handler),
        onIllustrationProgress: (handler) => events.on(ILLUSTRATION_PROGRESS_EVENT, handler),
        onImageActivity: (handler) => events.on(IMAGE_ACTIVITY_EVENT, handler),
        generatedAssets: assetGenerationService,
        storyOutfits,
        // 遮罩修复编辑器的 AI 局部重绘：只经 describeEdit/edit 显式调用，不影响普通生成。
        imageEditBackend: imageBackend,
        alphaMatte,
        onGeneratedAssetUpdated: (handler) => events.on(GENERATED_ASSET_UPDATED_EVENT, handler),
        onSettingsUpdated: (handler) => events.on('igs:legacy-settings-updated', handler),
        itemImages: itemCg.itemImages,
        cgGallery: itemCg.cgGallery,
        onItemImageUpdated: itemCg.onItemImageUpdated,
        itemLedger: itemCg.itemLedger,
        requestMoodClassification({ system, user }, llmSettings) {
            return secondaryLlm.request({ system, user }, llmSettings);
        },
        requestSecondaryText({ system, user }, llmSettings) {
            return secondaryLlm.request({ system, user }, llmSettings);
        },
        readCardWorldbook: (names) => (typeof illustrationMessageHost.readCardWorldbook === 'function'
            ? illustrationMessageHost.readCardWorldbook(names) : []),
        getCurrentChatId: () => (typeof illustrationMessageHost.getChatId === 'function' ? illustrationMessageHost.getChatId() : ''),
        readTtsFloor: id => illustrationMessageHost.readFloor?.(id),
        onTtsFloorReady: handler => illustrationMessageHost.onImageFloorReady?.(id => handler(illustrationMessageHost.readFloor(id))),
        onTtsFloorInvalidated: handler => {
            const offs = ['CHAT_CHANGED', 'MESSAGE_SWIPED', 'MESSAGE_EDITED', 'MESSAGE_DELETED'].map(name => illustrationMessageHost.on(name, handler));
            offs.push(illustrationMessageHost.on('GENERATION_STARTED', (type, params, dryRun) => {
                if (dryRun !== true && type !== 'quiet' && type !== 'impersonate') handler();
            }));
            return () => offs.forEach(off => off?.());
        },
        imageJobLog,
        llmCallLog,
        getUnifiedSettings: getUnifiedSettingsSnapshot,
        // 配置每次写入（保存、从酒馆文件恢复）都加一；阅读器翻页据此复用上次整理好的配置。
        getSettingsRevision: () => state.settingsRevision || 0,
        saveUnifiedSettings,
        typeAndSend,
        // 卡牌战斗：只接数据与服务回调，战斗面板界面尚未接入。
        gamePointsRounds: (game, messageId) => combatServices.gamePointsRounds?.(game, messageId),
        mahjongPointsRounds: messageId => combatServices.mahjongPointsRounds?.(messageId),
        getCombatSession: () => combatServices.getSession(),
        getChallengeHistory: () => (typeof combatServices.challengeHistory === 'function' ? combatServices.challengeHistory() : null),
        getChallengeQuota: (messageId) => (typeof combatServices.challengePromptQuota === 'function' ? combatServices.challengePromptQuota(messageId) : null),
        getIntimateGate: (messageId) => combatServices.intimateGate(messageId),
        isIntimatePrepared: () => combatServices.intimatePrepared(),
        getCombatLedger: () => combatServices.getLedger(),
        ensureCombatTables: () => combatServices.ensureTables(),
        writeCombatManualInit: (name, manual, writeOptions) => Promise.resolve(combatServices.writeManualInit(name, manual, writeOptions)).then((written) => {
            if (written && written.ok === true) { try { app.statsRuntime?.refreshBuildAsk?.(); } catch (error) { /* */ } }
            return written;
        }),
        statsBuildMode: () => (app.statsRuntime && typeof app.statsRuntime.getBuildMode === 'function' ? app.statsRuntime.getBuildMode() : null),
        statsBuildEntry: () => Boolean(app.statsRuntime && app.statsRuntime.isActive() && app.statsRuntime.getBuildMode() === 'manual'),
        getCombatBuildCandidates: () => combatServices.buildCandidates(Object.keys((app.statsRuntime && app.statsRuntime.getState() && app.statsRuntime.getState().characters) || {})),
        generateCombatDeckProfile: (name, profileOptions) => combatServices.generateDeckProfile(name, profileOptions),
        inspectCombatGenerationMaterials: (input) => combatServices.inspectGenerationMaterials(input),
        regenerateCombatDeck: (name) => combatServices.regenerateDeck(name),
        respecCombatClass: (name) => combatServices.respecClass(name),
        ascendCombatClass: (name) => combatServices.ascendClass(name),
        drawCombatTrait: (name) => combatServices.drawTrait(name),
        pickCombatTrait: (name) => combatServices.pickTrait(name),
        unlockCombatTraitSlot: () => combatServices.unlockTraitSlot(),
        inscribeCombatRelic: (opts) => combatServices.inscribeRelic(opts),
        drawCombatCard: (opts) => combatServices.drawCard(opts),
        upgradeCombatCard: (opts) => combatServices.upgradeCard(opts),
        forgetCombatLearnedCard: (opts) => combatServices.forgetLearnedCard(opts),
        flipCombatCard: (opts) => combatServices.flipCard(opts),
        pickCombatCard: (opts) => combatServices.pickCard(opts),
        setCombatGear: typeof combatServices.setGear === 'function' ? (name, gearId, equip, slotIndex) => combatServices.setGear(name, gearId, equip, null, slotIndex) : undefined,
        useCombatInventoryItem: typeof combatServices.useInventoryItem === 'function' ? (item) => combatServices.useInventoryItem(item) : undefined,
        getCombatHeroInventory: typeof combatServices.heroInventory === 'function' ? () => combatServices.heroInventory() : undefined,
        setCombatHeroGear: typeof combatServices.setHeroGear === 'function' ? (gearId, equip, slotIndex) => combatServices.setHeroGear(gearId, equip, slotIndex) : undefined,
        // 背包卖出（v0.39.2）：kind 为 gear / keepsake。
        sellCombatHeroItem: typeof combatServices.sellHeroItem === 'function' ? (kind, id, count) => combatServices.sellHeroItem(kind, id, count) : undefined,
        setCombatAllyTier: (name, tier) => combatServices.setAllyTier(name, tier),
        getCombatGrowth: () => combatServices.getGrowth(),
        // 检定回放先问数值系统，数值系统没有结果再回落战斗自己的。
        getCombatCheckReplay: (messageId, body) => {
            let own = null;
            try { own = typeof app.statsRuntime?.checkReplayFor === 'function' ? app.statsRuntime.checkReplayFor(messageId, body) : null; } catch (error) { own = null; }
            return own && own.ok === true ? own : (typeof combatServices.checkReplayFor === 'function' ? combatServices.checkReplayFor(messageId, body) : null);
        },
        onCombatGrowthUpdated: (handler) => combatServices.onGrowthUpdated(handler),
        refreshCombatGrowth: () => combatServices.refreshGrowth(),
        retryCombatGrowth: () => combatServices.retryGrowth(),
        getCombatProtagonist: () => (typeof combatServices.getProtagonist === 'function' ? combatServices.getProtagonist() : null),
        retryCombatProtagonist: (input = {}) => (typeof combatServices.prepareProtagonist === 'function'
            ? combatServices.prepareProtagonist({ ...input, manual: true }) : Promise.resolve({ ok: false, reason: 'combat-generate-unavailable' })),
        onCombatProtagonistUpdated: (handler) => (typeof combatServices.onProtagonistUpdated === 'function' ? combatServices.onProtagonistUpdated(handler) : () => {}),
        resumeReply: () => hostAdapter.resumeReply?.() || { ok: false, reason: 'reply-host-not-ready' },
        setInputText(text) {
            return typeof hostAdapter.setInputText === 'function' ? hostAdapter.setInputText(text) : { ok: false, reason: 'missing-input-api' };
        },
        fillEmptyInputText(text, options) {
            return typeof hostAdapter.fillEmptyInputText === 'function' ? hostAdapter.fillEmptyInputText(text, options) : { ok: false, reason: 'missing-readable-input' };
        },
        // 内嵌模式点小铅笔编辑完成 / 取消后，按原模式重新打开最新楼层；publicApi 在阅读器宿主之后创建，延迟取用。
        reopenReader(mode) {
            return publicApi && typeof publicApi.openLatestAvailable === 'function'
                ? publicApi.openLatestAvailable(mode)
                : { ok: false, reason: 'public-api-not-ready' };
        },
        getAdjacentMessage: hasAdjacentMessageCapability() ? resolveAdjacentMessage : null,
        isUserFloor: (messageId) => Boolean(hostAdapter && typeof hostAdapter.isUserFloor === 'function'
            && hostAdapter.isUserFloor(messageId)),
        jumpToMessage: jumpToMessage,
        listTurns: hasAdjacentMessageCapability() ? listReaderTurns : null,
        openViewerFromMessage(messageId, mode, openOptions = {}) {
            if (!publicApi || typeof publicApi.openViewerFromMessage !== 'function') {
                return { ok: false, reason: 'public-api-not-ready', messageId, mode, openOptions };
            }
            return publicApi.openViewerFromMessage(messageId, mode, openOptions);
        },
        collectMessageImages(context = {}) {
            return readerImageService.collect({
                ...context,
                providers: getImageProviders(),
                unifiedSettings: getUnifiedSettingsSnapshot({ mode: context.mode }),
            });
        },
        fetchLlmModels(context = {}) {
            const llm = context.settings && context.settings.bridge && context.settings.bridge.autoIllustration && context.settings.bridge.autoIllustration.llm;
            return secondaryLlm.fetchModels(llm);
        },
        fetchImageModels(context = {}) {
            return readerImageService.fetchModels({
                ...context,
                providers: getImageProviders(),
                unifiedSettings: context.settings || context.unifiedSettings || getUnifiedSettingsSnapshot({ mode: context.mode }),
            });
        },
        testImageApi(context = {}) {
            return readerImageService.test({
                ...context,
                imageGenerator: options.imageGenerator || ((request, opts) =>
                    (imageBackend.testForReader || imageBackend.generateForReader)
                        .call(imageBackend, request, readerImageOptions(opts))),
                providers: getImageProviders(),
                unifiedSettings: context.settings || context.unifiedSettings || getUnifiedSettingsSnapshot({ mode: context.mode }),
            });
        },
        regenerateImage(context = {}) {
            return readerImageService.regenerate({
                ...context,
                providers: getImageProviders(),
                unifiedSettings: getUnifiedSettingsSnapshot({ mode: context.mode }),
            });
        },
        saveImage(context = {}) {
            return readerImageService.save(context);
        },
        getCurrentMessage: () => hostAdapter.getCurrentMessage(),
    });
    publicApi = createPublicApi(app);
    // QR 按钮经 loader 直接调用此入口，失败时 loader 只写控制台，表现为点击无反应；失败原因在此提示。
    const openLatestAny = publicApi.openLatestAvailable;
    // 隐藏模式（只用设置器和状态栏、不开阅读器）：QR、魔杖等所有「打开阅读器」的入口一律改开设置器。
    const openLatestQuiet = (...args) => (isPopupBridgeOn(globalObject)
        ? Promise.resolve(publicApi.openSettings({})).then(() => ({ ok: true, reason: 'settings-instead' }))
        : noChatOpen(globalObject)
            ? (notifyOpenFailure(globalObject, 'no-chat'), Promise.resolve({ ok: false, reason: 'no-chat', notified: true }))
            : openLatestAny(...args));
    publicApi.openLatestAvailable = (...args) => Promise.resolve()
        .then(() => openLatestQuiet(...args))
        .then((result) => {
            if (result && result.ok === false && !result.notified) notifyOpenFailure(globalObject, result.reason);
            return result;
        }, (error) => {
            notifyOpenFailure(globalObject, error && error.message || String(error));
            throw error;
        });
    readerImageService.registerProviders(publicApi.api.imageProviders);
    attachPublicApi(globalObject, publicApi);
    app.magicWandEntry = options.magicWandEntry || createMagicWandEntry({
        ...(options.magicWandEntryOptions || {}),
        global: globalObject,
        media,
        version: app.version,
        label: '沉浸式 Galgame 系统',
        open: (mode) => openLatestQuiet(mode),
        resolveMode: () => {
            const snapshot = publicApi.getUnifiedSettings({});
            return snapshot && (snapshot.readerMode || snapshot.bridge && snapshot.bridge.openMode) || 'pc';
        },
    });
    app.extensionPanel = options.extensionPanel || createExtensionPanel({
        global: globalObject,
        label: '沉浸式 Galgame 系统',
        openSettings: () => publicApi.openSettings({}),
        openReader: () => publicApi.openLatestAvailable(),
        getEntryConfig: () => resolveEntryConfig(),
        setEntryConfig: (next) => saveEntryConfig(next),
    });
    function resolveEntryConfig() {
        const snapshot = publicApi.getUnifiedSettings({});
        const entry = snapshot && snapshot.bridge && snapshot.bridge.entry;
        return { magic: !entry || entry.magic !== false };
    }
    function saveEntryConfig(next) {
        const cfg = { magic: next.magic !== false };
        if (typeof saveUnifiedSettings === 'function') {
            saveUnifiedSettings({ bridge: { entry: cfg } });
        }
        applyEntryConfig(cfg);
    }
    function applyEntryConfig(cfg) {
        const entry = cfg || resolveEntryConfig();
        if (entry.magic) app.magicWandEntry.attach();
        else if (typeof app.magicWandEntry.destroy === 'function') app.magicWandEntry.destroy();
    }
    if (options.autoAttachMagicWand !== false) {
        applyEntryConfig(resolveEntryConfig());
        if (app.extensionPanel && typeof app.extensionPanel.attach === 'function') {
            app.extensionPanel.attach();
        }
    }
    runSpriteMigration();
    runStatsPromptMigration();
    runSentencePagingMigration();
    function runSpriteMigration() {
        const bridge = { ...state.legacyIgs?.bridge, ...state.config };
        const planned = migrateSpriteSystem(bridge.sceneAssets, state.legacyIgs?.readerSettingsByMode || {});
        if (!planned.changed) return;
        const assets = Object.keys(planned.sceneAssets.generated?.expressionNotes || {}).length
            ? { ...planned.sceneAssets, spriteMigrationNotesPending: true } : planned.sceneAssets;
        const saved = saveUnifiedSettings({ bridge: { sceneAssets: assets },
            readerSettingsByMode: planned.readerSettingsByMode, spriteMigration: true });
        state.spriteMigration = saved.ok ? { ok: true } : { ok: false, reason: saved.reason };
        if (!saved.ok) console.warn('[IGS] 旧立绘迁移保存失败，原数据保持不变，可在下次保存或启动时重试。');
    }
    function runStatsPromptMigration() {
        const bridge = { ...state.legacyIgs?.bridge, ...state.config };
        const rawStats = bridge.stats;
        if (!rawStats || typeof rawStats !== 'object') return;
        const planned = migratePersistedStatsPrompts(rawStats);
        if (!planned.changed) return;
        const saved = saveUnifiedSettings({ bridge: { stats: planned.stats } });
        state.statsPromptMigration = saved.ok ? { ok: true } : { ok: false, reason: saved.reason };
        if (!saved.ok) console.warn('[IGS] 数值提示词迁移保存失败，原数据保持不变，可在下次保存或启动时重试。');
    }
    function runSentencePagingMigration() {
        const persistedBridge = state.legacyIgs?.bridge;
        let hasStoredBridge = Boolean(persistedBridge && typeof persistedBridge === 'object' && Object.keys(persistedBridge).length > 0);
        if (!hasStoredBridge && storageLike && typeof storageLike.getItem === 'function') {
            try { hasStoredBridge = storageLike.getItem(LEGACY_VN_KEYS.bridge) != null; } catch { hasStoredBridge = false; }
        }
        if (!hasStoredBridge) return;
        const bridge = { ...persistedBridge, ...state.config };
        const planned = resolveSentencePagingMigration(bridge);
        if (!planned.needsOverride) return;
        const saved = saveUnifiedSettings({
            bridge: {
                sentencePaging: planned.sentencePaging,
                dialogueSentencePaging: planned.dialogueSentencePaging,
                sentencePagingMigrationVersion: planned.sentencePagingMigrationVersion,
            },
            silent: true,
        });
        state.sentencePagingMigration = saved.ok ? { ok: true } : { ok: false, reason: saved.reason };
        if (!saved.ok) console.warn('[IGS] 自动分段一次性迁移保存失败，原数据保持不变，可在下次保存或启动时重试。');
    }
    // 全局配置镜像到酒馆 user/files：另一台设备存得更新时写回本机并刷新运行时设置。
    if (!options.storage && storageLike && options.tavernSettingsSync !== false) {
        state.settingsSync = createTavernSettingsSync(globalObject, {
            storage: storageLike,
            onUploaded: () => { if (!state.destroyed) void media.referencesChanged().catch(() => {}); },
            onRestored: () => {
                if (state.destroyed) return;
                void media.referencesChanged().catch(() => {});
                state.legacyIgs = readLegacyIgsSettings(storageLike);
                syncCreatureSystem(state.legacyIgs);
                state.config = mergeInitialConfig(options.config, state.legacyIgs);
                runSpriteMigration();
                runStatsPromptMigration();
                runSentencePagingMigration();
                state.settingsRevision = (state.settingsRevision || 0) + 1;
                if (typeof presetRegistry.hydrate === 'function') presetRegistry.hydrate();
                events.emit('igs:legacy-settings-updated', state.legacyIgs);
                if (options.autoAttachMagicWand !== false) applyEntryConfig(resolveEntryConfig());
                applyFileExpressionNotes();
                applyImageCacheLimit(state.config);
                syncSceneAssetsInjectionWithRetry(1);
                statsTraitCodexStore.reset();
            },
        });
        void state.settingsSync.start();
    }
    // 立绘提示词单独落酒馆文件（localStorage 不存这段）：读回后补进运行时配置。
    if (!options.storage && storageLike && options.tavernSettingsSync !== false) {
        state.notesFile = createExpressionNotesFile(globalObject, {
            onUploaded: body => {
                const assets = state.config?.sceneAssets;
                if (state.destroyed || !assets?.spriteMigrationNotesPending
                    || JSON.stringify(assets.generated?.expressionNotes || {}) !== body) return;
                saveUnifiedSettings({ bridge: { sceneAssets: { ...assets, spriteMigrationNotesPending: false } } });
            },
        });
        void state.notesFile.load().then((notes) => {
            if (state.destroyed) return;
            if (notes) {
                state.fileExpressionNotes = notes;
                if (applyFileExpressionNotes()) events.emit('igs:legacy-settings-updated', state.legacyIgs);
            }
            const current = state.config?.sceneAssets?.generated?.expressionNotes;
            if (current) {
                state.fileExpressionNotes = cloneData(current);
                state.notesFile.save(current);
            }
        });
    }
    // 存储里的配置只读：补进来的提示词按路径浅拷出新的 bridge 再整份换上，并升版本让缓存失效。
    function applyFileExpressionNotes() {
        const notes = state.fileExpressionNotes;
        if (!notes) return false;
        const withNotes = (bridge) => {
            const sa = bridge && bridge.sceneAssets;
            if (!sa || typeof sa !== 'object') return bridge;
            const generated = sa.generated && typeof sa.generated === 'object' ? sa.generated : {};
            const current = generated.expressionNotes && typeof generated.expressionNotes === 'object' ? generated.expressionNotes : {};
            const next = {};
            for (const [name, moods] of Object.entries(current)) next[name] = moods && typeof moods === 'object' && !Array.isArray(moods) ? { ...moods } : moods;
            if (!fillExpressionNotes(next, notes)) return bridge;
            const migrated = migrateSpriteSystem({ ...sa, generated: { ...generated, expressionNotes: next } });
            return { ...bridge, sceneAssets: migrated.sceneAssets };
        };
        const config = withNotes(state.config);
        const legacyBridge = state.legacyIgs && state.legacyIgs.bridge;
        const nextLegacyBridge = legacyBridge === state.config ? config : withNotes(legacyBridge);
        if (config === state.config && nextLegacyBridge === legacyBridge) return false;
        state.config = config;
        if (nextLegacyBridge !== legacyBridge) state.legacyIgs = { ...state.legacyIgs, bridge: nextLegacyBridge };
        state.settingsRevision = (state.settingsRevision || 0) + 1;
        return true;
    }
    function applyImageCacheLimit(bridge) {
        const cache = mediaCache;
        if (cache && typeof cache.setDisplayCompression === 'function') {
            void cache.setDisplayCompression(bridge?.imageCache?.compressDisplay !== false).catch(error => console.warn('[IGS 图片缓存] 设置未完成', error));
        }
        if (cache && typeof cache.setMaxCount === 'function') {
            void cache.setMaxCount(bridge && bridge.imageCache && bridge.imageCache.maxCount);
        }
    }

    state.status = 'ready';
    // 设置就绪后再按保留规则清理一次启动前遗留的旧日志。
    if (imageJobLog && typeof imageJobLog.prune === 'function') imageJobLog.prune();
    llmCallLog.prune?.();
    applyImageCacheLimit((getUnifiedSettingsSnapshot() || {}).bridge);
    assetGenerationService.start();
    storyOutfits?.start();
    illustrationService.start();
    itemCg.itemImages.start();
    itemCg.itemLedger.start();
    scheduleSceneAssetsInjection(SCENE_ASSETS_INJECTION_INITIAL_DELAY_MS, 1);
    attachChatChangedReinjection();
    attachMetaDigestSync();
    // 数值系统：总开关关闭时 sync() 不挂任何监听；设置保存后重新同步（易错点 H1）。
    const statsWorldInfo = createImageWorldInfoSource(globalObject, { readExclude: readWorldInfoExclude });
    // 角色资料（v2 §6.4）：主角读人设，NPC 读角色卡与按名字、别名扫到的世界书条目（标题或正文开头含名字的也算）；
    // 仍为空时从最近楼层截取提到该角色的段落兜底。读取失败记在 errors 里，由数值运行时写进诊断。
    const PERSONA_FLOORS = 20;
    // 条目开头的 HTML 注释（如数据库技能元信息）不是设定内容，读人设时去掉。
    const stripNotes = (text) => String(text || '').replace(/<!--[\s\S]*?-->/g, '').trim();
    const aliasGroupOf = (name) => {
        const aliases = (readImageBridge().sceneAssets || {}).characterAliases || {};
        const group = new Set([name, ...(Array.isArray(aliases[name]) ? aliases[name] : [])]);
        for (const [key, list] of Object.entries(aliases)) if (Array.isArray(list) && list.includes(name)) [key, ...list].forEach((n) => group.add(n));
        return [...group].map((n) => String(n || '').trim()).filter(Boolean);
    };
    const recentParagraphs = (c, words) => {
        const list = (c && Array.isArray(c.chat) ? c.chat : []).filter((m) => m && !m.is_system && typeof m.mes === 'string').slice(-PERSONA_FLOORS);
        const out = [];
        for (const m of list) {
            for (const para of m.mes.replace(/\[igs-[^\]]*\]/g, '').replace(/<[^>]+>/g, '').split(/\n+/)) {
                const text = para.trim();
                if (text && words.some((w) => w.length >= 2 && text.includes(w))) out.push(text);
            }
        }
        return out.join('\n');
    };
    const describeStatsPeople = async (names) => {
        const c = resolveTavernContext();
        const cards = (c && Array.isArray(c.characters)) ? c.characters : [];
        const out = [];
        for (const name of names) {
            if (name === '主角') {
                const own = String((c && c.powerUserSettings && c.powerUserSettings.persona_description) || '').trim();
                let world = '';
                const userName = String((c && c.name1) || '').trim();
                if (userName) {
                    try {
                        const wi = await statsWorldInfo({ description: userName });
                        if (wi && wi.ok && wi.text) world = stripNotes(wi.text);
                    } catch (error) { /* 世界书读不到时只用人设 */ }
                }
                out.push({ name, summary: [own, world].filter(Boolean).join('\n'), own, world });
                continue;
            }
            const words = aliasGroupOf(name);
            const card = cards.find((ch) => ch && words.includes(ch.name));
            // own：角色自己的资料（卡面人设 + 标题或开头写着名字的条目），排在最前；world：其余扫到的世界书（常驻与关键词条目）。
            // 常驻条目多的卡，世界书全文远长于角色条目，混在一起再截断会把角色自己的条目切掉。
            let own = card ? stripNotes([card.description, card.personality].filter(Boolean).join('\n')) : '';
            let world = '';
            const errors = [];
            try {
                const wi = await statsWorldInfo({ description: words.join(' ') });
                if (wi && wi.ok && wi.text) world = stripNotes(wi.text);
                else if (wi && !wi.ok) errors.push(wi.reason || 'WORLDINFO_RESOLVE_FAILED');
            } catch (error) { errors.push('WORLDINFO_RESOLVE_THREW'); }
            try {
                const named = await readWorldInfoByNames(globalObject, words, readWorldInfoExclude());
                for (const raw of named.entries || []) {
                    const part = stripNotes(raw);
                    if (!part) continue;
                    if (world.includes(part)) world = world.split(part).join('').trim();
                    if (!own.includes(part)) own = `${own}\n${part}`.trim();
                }
                if (named.reason) errors.push(named.reason);
            } catch (error) { errors.push('WORLDINFO_BY_NAME_THREW'); }
            let summary = [own, world].filter(Boolean).join('\n');
            let from = summary ? 'card' : '';
            if (!summary) { summary = recentParagraphs(c, words); own = summary; from = summary ? 'floors' : ''; }
            out.push({ name, summary, own, world, from, ...(errors.length ? { errors } : {}) });
        }
        return out;
    };
    // 剧情注入器的设定条目（含已演完阶段带来的变化）；没装或没开项目时为空。
    const readPlotSetting = () => {
        const hosts = [globalObject];
        try { if (globalObject.parent && globalObject.parent !== globalObject) hosts.push(globalObject.parent); } catch (error) { /* 跨域父窗口 */ }
        for (const host of hosts) {
            try {
                const runtime = host.__plotInjector && host.__plotInjector.runtime;
                if (!runtime || typeof runtime.entries !== 'function') continue;
                return runtime.entries().filter((e) => e && e.kind === 'setting' && e.enabled !== false && e.content).map((e) => e.content).join('\n');
            } catch (error) { /* 注入器未就绪 */ }
        }
        return '';
    };
    // 全局特质图鉴：跨聊天、跨角色卡，存一个 localStorage 键。
    const statsTraitCodexStore = createTraitCodexStore(() => storageLike, writeCheckedStorage);
    // 世界书里有条目的角色按重要角色登记（多人世界书卡里卡名不是角色名）；读不到世界书时返回 null，不记入已查。
    const statsWorldRoles = createWorldRoles({
        lookup: async (name) => {
            const wi = await statsWorldInfo({ description: name });
            if (!wi || !wi.ok) return null;
            return typeof wi.text === 'string' && wi.text.includes(name);
        },
    });
    // 公开事件 igs:stats-changed：账本变化后在 window 上派发，同一同步流程内多次变化用微任务合并成一次；失败不影响数值系统。
    let queuedStatsOwner = null;
    const scheduleStatsChanged = (owner = chatStore.get()) => {
        if (state.destroyed || queuedStatsOwner === owner) return;
        queuedStatsOwner = owner;
        Promise.resolve().then(() => {
            if (queuedStatsOwner !== owner) return;
            queuedStatsOwner = null;
            try {
                if (state.destroyed || chatStore.get() !== owner) return;
                const Ctor = globalObject.CustomEvent || globalThis.CustomEvent;
                if (typeof globalObject.dispatchEvent !== 'function' || typeof Ctor !== 'function') return;
                globalObject.dispatchEvent(new Ctor('igs:stats-changed', { detail: { reason: 'ledger' } }));
            } catch (error) { /* 无事件环境 */ }
        });
    };
    const readStatsLlm = () => normalizeAutoIllustrationSettings({
        llm: getUnifiedSettingsSnapshot()?.bridge?.autoIllustration?.llm,
    }).llm;
    const statsModelRoute = createModelRouteIdentity({
        getContext: resolveTavernContext,
        readConfig: () => ({ llm: readStatsLlm() }),
    });
    const statsRuntime = createStatsRuntime({
        getContext: resolveTavernContext,
        // 随身系统的属性加成（原始值，只读）；originRuntime 在其后创建，这里取用时再读。
        originStats: () => (app.originRuntime && typeof app.originRuntime.rawStats === 'function' ? app.originRuntime.rawStats() : null),
        userCharacter: () => String((readImageBridge().sceneAssets || {}).userCharacter || ''),
        characterAliases: () => (readImageBridge().sceneAssets || {}).characterAliases || {},
        // NSFW 与亲密对决同一判定：开了 NSFW 自动生图或恋爱演出即算开启。
        isNsfw: () => {
            const snap = getUnifiedSettingsSnapshot() || {};
            const auto = (snap.bridge || {}).autoIllustration || {};
            const romance = (snap.readerSettings || {}).romanceFx || {};
            return auto.nsfwEnabled === true || romance.enabled === true;
        },
        moodGroups: () => (readImageBridge().sceneAssets || {}).moodGroups || null,
        sourceFilter: () => readImageBridge().sourceFilter,
        worldRoles: statsWorldRoles,
        readSettings: () => ((getUnifiedSettingsSnapshot() || {}).bridge || {}).stats,
        getPushClient: () => (globalObject.AutoCardUpdaterAPI ? createShujukuClient(globalObject.AutoCardUpdaterAPI) : null),
        // 插件自己的后台请求也会触发全局生成事件，数值系统一律跳过（v2 N2）。
        isBackground: () => isBackgroundGenerationActive(),
        generationIdentity: () => chatStore.get(),
        generationRoute: statsModelRoute.get,
        // 角色卡生成与批量补全（v2 §6）：只在生成结束后发，独立 API 与酒馆 API 都可用（N1）。
        getBackgroundRequest: () => {
            const llm = readStatsLlm();
            if (!describeLlmReady(llm).ok) return null;
            return (prompt, task = {}) => secondaryLlm.request({ system: prompt.system, user: prompt.user }, {
                ...llm,
                ...(task.signal && { signal: task.signal }),
                ...(typeof task.shouldStart === 'function' && { shouldStart: task.shouldStart }),
                ...(typeof task.onSlow === 'function' && { onSlow: task.onSlow }),
                ...(typeof task.onRetry === 'function' && { onRetry: task.onRetry }),
            });
        },
        describePeople: describeStatsPeople,
        readSheetContext: createStatsSheetContext(globalObject, { resolveWorldInfo: statsWorldInfo, aliasesOf: aliasGroupOf }),
        plotSetting: readPlotSetting,
        // 人际关系页与好感总览两处表格里的人物名单（只取名字，数值以 IGS 为准）。
        tablePeople: () => {
            if (!globalObject.AutoCardUpdaterAPI) return [];
            const read = createShujukuClient(globalObject.AutoCardUpdaterAPI).readTables();
            if (!read || read.ok === false) return [];
            const hudTables = resolveStatusHudPicks(((getUnifiedSettingsSnapshot() || {}).readerSettings || {}).statusHud, read);
            return [...new Set([...buildRelationshipModel(read).people, ...buildFavorOverviewModel(read, hudTables).people].map((p) => p.name))];
        },
        attributeAccess: () => chatStore.get().attributeAccess,
        combatSource: () => (typeof combatServices.lifeSource === 'function' ? combatServices.lifeSource() : null),
        statsTables: () => chatStore.get().statsAccess,
        // 剧情货币是物品表里的一行：与战斗共用背包写口。
        currencyInventory: () => chatStore.get().inventory,
        currencyEditStorage: storageLike,
        chatMetadata: igsChatMetadata,
        pointsExchange: () => combatServices.points?.() || null,
        combatPrompt: (type) => {
            const readerSettings = (getUnifiedSettingsSnapshot() || {}).readerSettings;
            if (!combatExpansionEnabled(readerSettings)) return null;
            let check = null;
            try { check = typeof combatServices.checkPromptInput === 'function' ? combatServices.checkPromptInput(type) : null; } catch (error) { check = null; }
            let party = null;
            const promptContext = collectPromptContext(resolveTavernContext(), { document: globalObject.document });
            if (!findPendingCombatReport(promptContext.history, { generationType: type, inputText: promptContext.inputText })) {
                try { party = typeof combatServices.partyPromptInput === 'function' ? combatServices.partyPromptInput(type) : null; } catch (error) { party = null; }
            }
            // 数值系统接管时开战规则行由数值段给出：把频率、冷却、同层单对决所需的快照与自定义规则一并带过去。
            let quota = null;
            try { quota = typeof combatServices.challengePromptQuota === 'function' ? combatServices.challengePromptQuota(undefined, type) : null; } catch (error) { quota = null; }
            const ruleSettings = { ...readerSettings, ...combatPromptExtras(readerSettings, type, quota) };
            return { enabled: true, check, party, rule: { settings: ruleSettings, rulePrompt: asCombatRulePrompt(readerSettings) } };
        },
        combatEnabled: () => combatExpansionEnabled((getUnifiedSettingsSnapshot() || {}).readerSettings),
        traitCodexStore: statsTraitCodexStore,
        worldviewOf: () => resolveWorldview(((getUnifiedSettingsSnapshot() || {}).bridge || {}).sceneAssets),
        resumeReply: () => hostAdapter.resumeReply?.(),
        // 掷骰卡（v2 §9.1）：阅读器开着时播放，没开不补播。
        favorOnly: () => isPopupBridgeOn(globalObject),
        onCheck: ({ detail }) => { try { popupBridge.emit('check', { detail }); } catch (error) { /* */ } try { app.igsUi && typeof app.igsUi.playStatsCheck === 'function' && app.igsUi.playStatsCheck(detail); } catch (error) { /* */ } },
        onNotices: (list) => { try { popupBridge.emit('stats-notice', { notices: list }); } catch (error) { /* */ } try { app.igsUi && typeof app.igsUi.syncStatsNotices === 'function' && app.igsUi.syncStatsNotices(); } catch (error) { /* */ } },
        onBuildPolicyChange: prepareCombatProtagonist,
        onChange: (statsState, entry, info) => {
            scheduleStatsChanged();
            events.emit('igs:stats-updated', { state: statsState, entry });
            // 演出数据（P5）：只在本楼有新结算时发出；没有可播内容时 statsFxOf 返回 null，直接跳过。
            if (!entry) return;
            const hudLabel = normalizeStatsSettings(((getUnifiedSettingsSnapshot() || {}).bridge || {}).stats).hudLabel;
            const fx = statsFxOf(entry, { hudLabel });
            if (!fx) return;
            events.emit('igs:stats-fx', { messageId: entry.messageId, swipeId: entry.swipeId, ...fx });
            // 成长与战斗结果走阅读器生成细线（不弹窗、不挡画面，§10）；阅读器未打开时 info 级不退回 toastr。
            const notice = app.igsUi && app.igsUi.showImageNotice;
            if (typeof notice === 'function') {
                // 成长行带技能数值：状态栏关闭时不显示，尊重用户对状态栏开关的独立控制。
                const snap = getUnifiedSettingsSnapshot() || {};
                const hudOn = normalizeStatusHudSettings((snap.readerSettings || {}).statusHud).enabled;
                for (const line of statsNoticeLines(hudOn ? fx : { ...fx, growth: [] })) {
                    try { popupBridge.emit('notice', { level: 'info', text: line }); } catch (error) { /* */ }
                    try { notice.call(app.igsUi, 'info', line); } catch (error) { /* 细线出错不影响结算 */ }
                }
            }
        },
    });
    app.statsRuntime = statsRuntime;
    // 修罗场情敌由数值系统实时给出；未启用时返回 null，演出层退回「当过恋爱对象」旧规则。
    setStatsRivalProvider(() => app.statsRuntime && typeof app.statsRuntime.rivalSet === 'function' ? app.statsRuntime.rivalSet() : null);
    setRomanceSeenSink((names) => (app.statsRuntime && typeof app.statsRuntime.noteRomanceSeen === 'function' ? app.statsRuntime.noteRomanceSeen(names) : null));
    state.statsSettingsOff = events.on('igs:legacy-settings-updated', () => {
        if (state.destroyed || !startupReady) return;
        statsRuntime.sync();
        prepareCombatProtagonist();
    });
    state.combatProtagonistOff = combatServices.onProtagonistUpdated((value) => {
        if (value?.status === 'ready') scheduleStatsChanged();
    });
    const popupToastsOff = attachPopupToasts({ subscribe: (handler) => popupBridge.subscribe(handler), global: globalObject });
    // 数值状态栏（隐藏模式，与弹窗外放同一个开关）：开着时往酒馆写入显示正则，把 [igs-stat] 标签换成自带 CSS 与脚本的状态栏。
    let lastStatusBarSig = null;
    let statusBarRetryTimer = null;
    let statusBarRetryCount = 0;
    const syncStatusBar = () => {
        if (state.destroyed) return;
        const on = isPopupBridgeOn(globalObject);
        const style = getStatusBarStyle(globalObject);
        const sig = on ? `on:${style}` : 'off';
        if (sig === lastStatusBarSig) return;
        lastStatusBarSig = sig;
        if (statusBarRetryTimer) {
            try { globalObject.clearTimeout?.(statusBarRetryTimer); } catch (e) { /* */ }
            statusBarRetryTimer = null;
        }
        syncStatusBarRegex(on, globalObject, { style }).then((result) => {
            console.info('[IGS 状态栏]', on ? `开启(${style})` : '关闭', result);
            if (!result || result.ok !== true) {
                if (lastStatusBarSig === sig) lastStatusBarSig = null;
                if (!state.destroyed && statusBarRetryCount < 8) {
                    statusBarRetryCount += 1;
                    statusBarRetryTimer = globalObject.setTimeout?.(syncStatusBar, 1500) || null;
                }
            } else {
                statusBarRetryCount = 0;
            }
        }, () => {
            if (lastStatusBarSig === sig) lastStatusBarSig = null;
        });
    };
    const onStatusBarStorage = (event) => {
        if (!event || event.key == null || event.key === 'igs.popupBridge' || event.key === STATUS_BAR_STYLE_KEY) syncStatusBar();
    };
    try {
        globalObject.addEventListener?.(POPUP_BRIDGE_TOGGLE_EVENT, syncStatusBar);
        globalObject.addEventListener?.('storage', onStatusBarStorage);
    } catch (error) { /* */ }
    const bumpCgRevision = () => { state.cgRevision = (state.cgRevision || 0) + 1; };
    const offIllustRev = events.on(ILLUSTRATION_UPDATED_EVENT, bumpCgRevision);
    const offAssetRev = events.on(GENERATED_ASSET_UPDATED_EVENT, bumpCgRevision);
    const offAutoUpscale = attachAutoUpscaleBridge({
        events,
        upscaler: media.upscaler,
        mediaCache: media.cache,
        getIllustrationUrl: (query) => illustrationService.getIllustrationUrl(query),
        resolveAssetUrl: (ref, opts) => assetGenerationService.resolveUrl(ref, opts),
        getUpscaleSettings: () => ((getUnifiedSettingsSnapshot() || {}).readerSettings || {}).performance?.upscale,
        getUpscaleContext: () => ({
            readerMode: readerModeNow(),
            renderQuality: resolveRenderQuality(((getUnifiedSettingsSnapshot() || {}).readerSettings || {}).performance?.quality),
        }),
        illustrationUpdatedEvent: ILLUSTRATION_UPDATED_EVENT,
        assetUpdatedEvent: GENERATED_ASSET_UPDATED_EVENT,
    });
    state.statusBarOff = () => {
        popupToastsOff();
        offIllustRev();
        offAssetRev();
        offAutoUpscale();
        if (statusBarRetryTimer) {
            try { globalObject.clearTimeout?.(statusBarRetryTimer); } catch (e) { /* */ }
            statusBarRetryTimer = null;
        }
        try {
            globalObject.removeEventListener?.(POPUP_BRIDGE_TOGGLE_EVENT, syncStatusBar);
            globalObject.removeEventListener?.('storage', onStatusBarStorage);
        } catch (error) { /* */ }
    };
    syncStatusBar();
    // 状态栏关闭时阅读器直接丢弃；开启时把好感、成长、阶段变化接到现有飘字。
    state.statsFxOff = events.on('igs:stats-fx', (fx) => { try { popupBridge.emit('stats-fx', { fx }); } catch (error) { /* */ } try { app.igsUi && typeof app.igsUi.playStatsFeedback === 'function' && app.igsUi.playStatsFeedback(fx); } catch (error) { /* 反馈出错不影响结算 */ } });
    // 随身系统（Origin 系统 原作 vicliaaa，经授权移植）：总开关默认关，关着时不挂任何监听。
    const originRuntime = createOriginRuntime({
        getContext: resolveTavernContext,
        readSettings: () => ((getUnifiedSettingsSnapshot() || {}).bridge || {}).origin,
        readLlm: () => (((getUnifiedSettingsSnapshot() || {}).bridge || {}).autoIllustration || {}).llm,
        readProfiles: () => createModelProfilesStore(globalObject).read(),
        secondaryLlm,
        combatServices,
        chatStore,
        storage: storageLike,
        pointsFloorRecord,
        statsRuntime,
        notice: (level, text) => { const notice = app.igsUi && app.igsUi.showImageNotice; if (typeof notice === 'function') notice.call(app.igsUi, level, text); },
        openSettings: () => publicApi.openSettings({ tab: 'origin' }),
        legacyActive: () => originLegacyActive(globalObject),
        // 当前数值体系（coc7 或 dnd5e）；数值系统没开按 CoC。
        readRuleset: () => { const st = ((getUnifiedSettingsSnapshot() || {}).bridge || {}).stats; return st && st.enabled && st.ruleset === 'dnd5e' ? 'dnd5e' : 'coc7'; },
    });
    app.originRuntime = originRuntime;
    const runSystemsCheck = () => {
        if (state.destroyed || !startupReady) return;
        // 各子系统按各自启用状态独立运行，不设全系统屏障，也不自动清除显式失败态；建表延迟到实际数据写入前按需执行。
        statsRuntime.sync();
        syncCombat();
        originRuntime.sync();
    };
    state.originSettingsOff = events.on('igs:legacy-settings-updated', () => {
        if (state.destroyed || !startupReady) return;
        originRuntime.sync();
    });
    if (startupDelayMs === 0) {
        runSystemsCheck();
    } else {
        const token = ++startupToken;
        startupTimer = setTimer(() => {
            startupTimer = null;
            if (state.destroyed || token !== startupToken) return;
            startupReady = true;
            runSystemsCheck();
        }, startupDelayMs);
        startupTimer?.unref?.();
    }
    events.emit('igs:ready', publicApi);
    if (typeof options.onReady === 'function') {
        try { options.onReady(publicApi); } catch {}
    }

    return publicApi;

    async function refresh(context = {}) {
        ensureAlive();
        const message = context.message
            || await resolveContextMessage(context.messageId)
            || await hostAdapter.getCurrentMessage();
        const textScene = context.textScene || parseSceneText(getMessageText(message), {
            messageId: message && message.id,
            textFilterPreset: resolvePresetInput(context, 'textFilterPreset', 'text-filter-preset', state.config.textFilterPreset),
            textFormatPreset: resolvePresetInput(context, 'textFormatPreset', 'text-format-preset', state.config.textFormatPreset),
            sceneRegexPreset: resolvePresetInput(context, 'sceneRegexPreset', 'scene-regex-preset', state.config.sceneRegexPreset),
        });
        const scene = resolveScene({
            ...context,
            previousScene: state.currentScene,
            textScene,
        });
        const visualMode = resolveVisualMode(scene, context.visualSettings || state.config.visual || {});
        const renderedScene = createSceneState({ ...scene, visualMode });
        const renderResult = renderer.render(renderedScene, {
            mode: context.mode,
            viewerMode: context.viewerMode,
            visualSettings: context.visualSettings || state.config.visual || {},
            readerSettings: context.readerSettings,
            layoutSettings: context.layoutSettings,
            viewport: context.viewport || getViewport(globalObject),
            isMobile: context.isMobile,
            legacyIgs: state.legacyIgs,
            systemMessages: context.systemMessages,
            choiceState: context.choiceState,
        });
        state.currentScene = renderedScene;
        state.lastRender = renderResult;
        events.emit('igs:scene', renderedScene);
        return { ok: true, scene: renderedScene, render: renderResult };
    }

    async function typeAndSend(text, options) {
        ensureAlive();
        return inputChannel.typeAndSend(text, options);
    }

    function generateImage(request, generateOptions = {}) {
        return readerImageService.generate({
            request: typeof request === 'string' ? { prompt: request } : cloneData(request),
            prompt: typeof request === 'string'
                ? request
                : request && (request.prompt || request.input) || '',
            message: generateOptions.message || request && request.message || null,
            messageId: generateOptions.messageId || request && request.messageId || null,
            mode: generateOptions.mode,
            unifiedSettings: generateOptions.unifiedSettings || getUnifiedSettingsSnapshot({ mode: generateOptions.mode }),
            providers: getImageProviders(),
            generateOptions: cloneData(generateOptions),
        });
    }

    async function collectMessageImages(context = {}) {
        return readerImageService.collect({
            ...context,
            providers: getImageProviders(),
            unifiedSettings: context.unifiedSettings || getUnifiedSettingsSnapshot({ mode: context.mode }),
        });
    }

    // 只读引用（共享只读，不要原地改）：只要配置时用它，免得 getState() 深拷整份阅读器快照和预设库。
    function getConfig() {
        return state.config;
    }

    function getState() {
        return {
            status: state.status,
            startupStatus: state.destroyed ? 'destroyed' : (startupReady ? 'ready' : 'buffering'),
            config: state.config,
            legacyIgs: state.legacyIgs,
            presets: presetRegistry.snapshot(),
            currentScene: state.currentScene,
            lastRender: state.lastRender,
            destroyed: state.destroyed,
            igsUi: app.igsUi ? app.igsUi.getState() : null,
            magicWandEntry: app.magicWandEntry && typeof app.magicWandEntry.getState === 'function'
                ? app.magicWandEntry.getState()
                : null,
        };
    }

    function getPresetRegistry() {
        return presetRegistry;
    }

    function getLegacyIgsSettings() {
        return cloneData(state.legacyIgs);
    }

    // 存储里的配置（state.config / state.legacyIgs）是共享只读的：只在 saveUnifiedSettings 换整份，从不原地改。
    // 所以这里不深拷，同一版本（settingsRevision）同一模式直接复用上次的结果；拿到的人只读，要改就浅拷改到的那层。
    function getUnifiedSettingsSnapshot(input = {}) {
        const modeKey = input && typeof input === 'object' ? input.mode : input;
        const revision = state.settingsRevision || 0;
        if (unifiedCache && unifiedCache.revision === revision && unifiedCache.modeKey === modeKey
            && unifiedCache.legacy === state.legacyIgs && unifiedCache.config === state.config) return unifiedCache.value;
        const value = buildUnifiedSettingsSnapshot(input);
        unifiedCache = { revision, modeKey, legacy: state.legacyIgs, config: state.config, value };
        return value;
    }
    function buildUnifiedSettingsSnapshot(input) {
        const bridge = {
            ...(state.legacyIgs && state.legacyIgs.bridge || {}),
            ...(state.config || {}),
        };
        const paging = resolveSentencePagingMigration(bridge);
        bridge.sentencePaging = paging.sentencePaging;
        bridge.dialogueSentencePaging = paging.dialogueSentencePaging;
        bridge.sentencePagingMigrationVersion = paging.sentencePagingMigrationVersion;
        if (bridge.sceneAssets && typeof bridge.sceneAssets === 'object' && !Array.isArray(bridge.sceneAssets)) {
            bridge.sceneAssets = {
                ...bridge.sceneAssets,
                promptRule: normalizeScenePromptRule(bridge.sceneAssets.promptRule),
            };
        }
        const readerMode = resolveLegacyReaderMode(
            input && typeof input === 'object' ? input.mode : input,
            state.legacyIgs && state.legacyIgs.displayMode,
            bridge,
        );
        const readerSettingsByMode = state.legacyIgs && state.legacyIgs.readerSettingsByMode || {};
        // 优先 default 桶；老用户 default 为空时回退到旧的 pc/mobile 分桶或顶层 readerSettings。
        const hasKeys = (obj) => obj && typeof obj === 'object' && Object.keys(obj).length > 0;
        const resolvedReaderSettings = hasKeys(readerSettingsByMode['default']) ? readerSettingsByMode['default']
            : hasKeys(readerSettingsByMode['pc']) ? readerSettingsByMode['pc']
            : hasKeys(readerSettingsByMode['mobile']) ? readerSettingsByMode['mobile']
            : state.legacyIgs.readerSettings || {};
        // 战斗开启时冷启动装配也强制保证数值系统完整启用（含本聊天初始化链）。
        if (combatExpansionEnabled(resolvedReaderSettings) && bridge.stats?.enabled !== true) {
            bridge.stats = { ...(bridge.stats || {}), enabled: true };
        }
        return {
            version: app.version,
            bridge,
            readerMode,
            imageApi: bridge.imageApi || {},
            readerSettings: resolvedReaderSettings,
        };
    }

    function saveUnifiedSettings(payload = {}) {
        const currentLegacy = state.legacyIgs || readLegacyIgsSettings(storageLike);
        // Merge first, then copy the winning values once. Copying each source before
        // the shallow merge duplicates large sceneAssets libraries that get overwritten.
        const nextBridge = cloneData({
            ...(currentLegacy.bridge || {}),
            ...(state.config || {}),
            ...(payload.bridge || {}),
        });
        const displayMode = resolveLegacyReaderMode(
            nextBridge.openMode,
            currentLegacy.displayMode,
            nextBridge,
        );
        const readerMode = resolveLegacyReaderMode(
            payload.readerMode,
            displayMode,
            nextBridge,
        );
        // 只换 default 桶，其余桶原样共享（只读）。
        let readerSettingsByMode = { ...(currentLegacy.readerSettingsByMode || {}),
            ...cloneData(payload.readerSettingsByMode || {}) };
        const hasValues = value => value && typeof value === 'object' && Object.keys(value).length > 0;
        const prevReaderSettings = [currentLegacy.readerSettingsByMode?.default, currentLegacy.readerSettingsByMode?.pc, currentLegacy.readerSettingsByMode?.mobile, currentLegacy.readerSettings].find(hasValues) || {};
        const prevStatsOn = Boolean((currentLegacy.bridge && currentLegacy.bridge.stats && currentLegacy.bridge.stats.enabled === true)
            || combatExpansionEnabled(prevReaderSettings));
        if (!hasValues(readerSettingsByMode.default)) readerSettingsByMode.default = cloneData(
            [readerSettingsByMode.pc, readerSettingsByMode.mobile, currentLegacy.readerSettings].find(hasValues) || {});
        // v0.21.4 起全模式共用一套设置，统一存取 'default' 桶。
        // 历史上保存按 readerMode 分桶、读取却固定读 'default'，导致移动端存了读不回。
        for (const mode of LEGACY_READER_MODES) {
            if (!readerSettingsByMode[mode]) readerSettingsByMode[mode] = {};
        }
        if (payload.readerSettings && typeof payload.readerSettings === 'object') {
            readerSettingsByMode['default'] = cloneData(payload.readerSettings);
        }
        // 保存战斗开启设置时持久化自动启用数值系统，不只改界面草稿。
        if (combatExpansionEnabled(readerSettingsByMode['default']) && nextBridge.stats?.enabled !== true) {
            nextBridge.stats = { ...(nextBridge.stats || {}), enabled: true };
        }
        // 数值系统由关转开时同步打开状态栏开关；若数值本就开着或本次显式关闭状态栏，则保留用户的独立选择。
        const nextStatsOn = Boolean(nextBridge.stats?.enabled === true || combatExpansionEnabled(readerSettingsByMode['default']));
        if (!prevStatsOn && nextStatsOn && payload.readerSettings?.statusHud?.enabled !== false) {
            const prevHud = readerSettingsByMode['default'].statusHud;
            readerSettingsByMode['default'].statusHud = { ...(prevHud && typeof prevHud === 'object' ? prevHud : {}), enabled: true };
        }
        // 自动分段一次性覆盖迁移：旧配置尚未带迁移版本时默认补开并落盘版本标记，显式传入的用户开关值优先保留。
        if (!Number.isInteger(nextBridge.sentencePagingMigrationVersion)
            || nextBridge.sentencePagingMigrationVersion < SENTENCE_PAGING_MIGRATION_VERSION) {
            nextBridge.sentencePagingMigrationVersion = SENTENCE_PAGING_MIGRATION_VERSION;
            if (payload.bridge?.sentencePaging === undefined) nextBridge.sentencePaging = true;
            if (payload.bridge?.dialogueSentencePaging === undefined) nextBridge.dialogueSentencePaging = true;
        }
        const migration = migrateSpriteSystem(nextBridge.sceneAssets, readerSettingsByMode);
        nextBridge.sceneAssets = migration.sceneAssets;
        if (migration.changed && Object.keys(nextBridge.sceneAssets?.generated?.expressionNotes || {}).length)
            nextBridge.sceneAssets = { ...nextBridge.sceneAssets, spriteMigrationNotesPending: true };
        readerSettingsByMode = migration.readerSettingsByMode;
        const nextLegacy = {
            ok: true,
            bridge: nextBridge,
            displayMode,
            readerMode,
            readerSettings: readerSettingsByMode['default'] || {},
            readerSettingsByMode,
        };
        const writeResult = storageLike
            ? writeLegacyIgsSettings(storageLike, nextLegacy, { migration: migration.changed || payload.spriteMigration === true })
            : { ok: true, legacy: nextLegacy, persisted: false };
        if (writeResult.ok === false) return writeResult;
        const savedNotes = nextBridge.sceneAssets && nextBridge.sceneAssets.generated && nextBridge.sceneAssets.generated.expressionNotes;
        if (state.notesFile) state.notesFile.save(savedNotes);
        // 文件里那份跟着用户的删改走，之后的补缺不把删掉的提示词补回来。
        if (savedNotes && typeof savedNotes === 'object') state.fileExpressionNotes = cloneData(savedNotes);
        // 整份替换：nextBridge 是本次唯一一次深拷（payload 多半是设置草稿，之后还会被原地改），已含 state.config 全部键。
        // 从此它和 writeResult.legacy 都只读，config 与 legacy.bridge 共用同一份。
        state.legacyIgs = writeResult.legacy;
        syncCreatureSystem(state.legacyIgs);
        state.config = nextBridge;
        state.settingsRevision = (state.settingsRevision || 0) + 1;
        // 监听方只当通知用（不读载荷），传引用即可；需要数据请走 getUnifiedSettings。
        if (payload.silent !== true) events.emit('igs:legacy-settings-updated', state.legacyIgs);
        // 用户改了日志保留天数 / 条数后立即按新规则清理。
        if (imageJobLog && typeof imageJobLog.prune === 'function') imageJobLog.prune();
        llmCallLog.prune?.();
        applyImageCacheLimit(nextBridge);
        syncSceneAssetsInjectionWithRetry(1);
        return {
            ok: true,
            legacy: state.legacyIgs,
            // 调用方基本不读这份，按需再生成，免得每次保存都多拷一遍。
            get unified() { return getUnifiedSettingsSnapshot({ mode: readerMode }); },
        };
    }

    // 卡牌战斗与检定的附加提示词段：战报续写、队伍状态、检定骰序。数值系统接管检定时，战斗不再重复下发。
    function resolveCombatPromptSegments(readerSettings, generationType) {
        let statsOwns = false;
        try { statsOwns = typeof app.statsRuntime?.promptActive === 'function' && app.statsRuntime.promptActive(generationType) === true; } catch (error) { statsOwns = false; }
        const promptContext = collectPromptContext(resolveTavernContext(), { document: globalObject.document });
        const narration = resolveCombatNarrationSegment(readerSettings, promptContext.history, { generationType, inputText: promptContext.inputText });
        let combatCheck = null;
        let statsCheck = null;
        if (!statsOwns) {
            try { combatCheck = typeof combatServices.checkPromptInput === 'function' ? combatServices.checkPromptInput(generationType) : null; } catch (error) { combatCheck = null; }
            try { statsCheck = typeof app.statsRuntime?.checkPromptInput === 'function' ? app.statsRuntime.checkPromptInput(generationType) : null; } catch (error) { statsCheck = null; }
        }
        const merged = mergeCheckInputs(statsCheck, combatCheck);
        const checks = merged ? resolveCheckRollsSegment(readerSettings, merged) : null;
        let partyInput = null;
        if (!narration && !statsOwns) {
            try { partyInput = typeof combatServices.partyPromptInput === 'function' ? combatServices.partyPromptInput(generationType) : null; } catch (error) { partyInput = null; }
        }
        const party = partyInput ? resolveCombatPartySegment(readerSettings, partyInput) : null;
        let challenge = null;
        const quota = (() => { try { return typeof combatServices.challengePromptQuota === 'function' ? combatServices.challengePromptQuota(undefined, generationType) : null; } catch (error) { return null; } })();
        const extras = combatPromptExtras(readerSettings, generationType, quota);
        if (normalizeFxPromptsSettings(readerSettings && readerSettings.fxPrompts).inject) {
            try { challenge = resolveChallengePromptSegment({ ...readerSettings, ...extras }, quota); } catch (error) { challenge = null; }
        }
        return { statsOwns, extras, segments: [narration, party, checks, challenge].filter(Boolean) };
    }

    function asCombatRulePrompt(readerSettings) {
        const value = readerSettings && readerSettings.combatExpansion && readerSettings.combatExpansion.rulePrompt;
        return typeof value === 'string' ? value : '';
    }

    // 战斗提示词的附加快照字段：combatSinceStart 为距离上一场开战楼的楼数（设置了间隔楼数时才扫描，重新生成或滑动换页跳过正被替换的末尾楼），
    // challengeOpen 为两者模式下日常挑战额度与冷却是否通过（决定同层只写一个对决的提示）。
    function combatPromptExtras(readerSettings, generationType, quota) {
        const extras = {};
        const cooldown = combatCooldownFloorsOf(readerSettings);
        if (cooldown && combatGrammarEnabled(readerSettings) && typeof combatServices.combatSinceStart === 'function') {
            try {
                const since = combatServices.combatSinceStart(cooldown, generationType);
                if (Number.isFinite(since)) extras.combatSinceStart = since;
            } catch (error) { /* 扫描失败按没有冷却处理 */ }
        }
        if (quota && quota.ok === true) extras.challengeOpen = true;
        // 主角或在场角色挂有「战斗狂」：开战冷却减半、频率行改为积极安排（名单由数值系统算好，没有数值系统时不传）。
        try {
            const eager = app.statsRuntime && typeof app.statsRuntime.combatEager === 'function' ? app.statsRuntime.combatEager() : null;
            if (eager && Array.isArray(eager.names) && eager.names.length) extras.combatEager = { names: eager.names };
        } catch (error) { /* 读取失败按没有好战者处理 */ }
        try { if (combatServices.intimatePrepared() === true) extras.intimateOn = true; } catch (error) { /* 判断失败按未开启处理 */ }
        return extras;
    }

    function syncSceneAssetsInjection(generationType = null) {
        const unified = getUnifiedSettingsSnapshot();
        const sceneAssets = sceneAssetsNow(unified.bridge && unified.bridge.sceneAssets);
        // 世界观：与之冲突的演出开关在这里拨成关，AI 不会收到它们的语法说明；时代规则按世界观追加（现代为空）。
        const worldview = resolveWorldview(sceneAssets);
        const ancient = worldview === 'ancient';
        // 随身带着现代手机：提示句追加在时代规则后面（开关关或世界观为现代时为空）。
        const carryPhoneRule = resolveCarryPhonePrompt(worldview, sceneAssets);
        const eraRule = [resolveWorldviewPromptRule(worldview, sceneAssets), carryPhoneRule].filter(Boolean).join('\n');
        // 论坛体勾了「屏蔽演出」：没保留的演出不发写法（见 forum-fx-block.js）。
        const worldviewSettings = applyForumFxBlock(applyFxWorldview(unified.readerSettings, worldview, { carryPhone: Boolean(carryPhoneRule) }));
        // 手机社区按世界观换平台：把世界观写进传给提示词的快照（新对象，不改原设置）。
        // 数值系统接管检定与队伍状态时，战斗规则只留装备与道具两类标签（combatMerged）。
        const combatPrompt = resolveCombatPromptSegments(worldviewSettings, generationType);
        const forumOn = Boolean(worldviewSettings && worldviewSettings.forumReader && worldviewSettings.forumReader.on === true);
        const forumMeta = forumOn ? resolveTavernContext()?.chatMetadata?.igs_forum : null;
        // 上一轮 AI 回帖：交给提示词，让本轮路人能用 >上N 接话。
        const forumChat = forumOn ? resolveTavernContext()?.chat : null;
        // 重写/续写时最后一楼就是本轮自己，从它前面找。
        const forumRedo = ['swipe', 'regenerate', 'continue'].includes(generationType) && Array.isArray(forumChat) && forumChat.length && !forumChat[forumChat.length - 1]?.is_user;
        const forumPrev = Array.isArray(forumChat) ? forumPrevRepliesOf(forumChat, forumChat.length - (forumRedo ? 1 : 0)) : [];
        // User 引用了内置楼 / 候选楼（>>No.N）：这些楼不在正文里，把楼号和内容交给提示词。
        const forumLastUser = Array.isArray(forumChat) ? [...forumChat].reverse().find((m) => m && m.is_user) : null;
        const forumQuoted = forumOn && forumLastUser ? ankeQuotedFloors(resolveTavernContext()?.chatMetadata?.igs_forum_anke, forumLastUser.mes) : [];
        const readerSettings = worldviewSettings && typeof worldviewSettings === 'object'
            ? { ...worldviewSettings, feedFx: { ...(worldviewSettings.feedFx || {}), worldview }, ...(combatPrompt.statsOwns ? { combatMerged: true } : {}), ...combatPrompt.extras, ...(forumMeta ? { _forum: normalizeForum(forumMeta) } : {}), ...(forumPrev.length ? { _forumPrev: forumPrev } : {}), ...(forumQuoted.length ? { _forumQuoted: forumQuoted } : {}) }
            : worldviewSettings;
        const placement = normalizePromptPlacement(sceneAssets && sceneAssets.promptPlacement);
        // 交互摘要：只在有待送出的事件时注入，生成结束后清空（见 attachMetaDigestSync）。
        // 直播互动与 Meta 互动共用待送出事件，各自开关、各自成段，合并后走同一条注入路径。
        const metaDigestRule = [resolveMetaDigestRule(readerSettings && readerSettings.metaFx), resolveLiveDigestRule(readerSettings)].filter(Boolean).join('\n\n');
        const promptContext = collectPromptContext(resolveTavernContext(), { document: globalObject.document });
        const outfitContext = { previousAiTexts: promptContext.previousAiTexts,
            sourceFilter: unified.bridge?.sourceFilter, virtualRegex: unified.bridge?.virtualRegex };
        if (sceneAssets && sceneAssets.promptAdaptive === false) {
            return injectLegacyPromptRules(sceneAssets, readerSettings, { ancient, eraRule, placement, metaDigestRule, outfitContext, combatSegments: combatPrompt.segments });
        }
        if (generationType === 'impersonate' || generationType === 'quiet') {
            promptInjector.clear();
            return { ok: true, reason: 'generation-type-skipped' };
        }
        // 社区平台写法只展开最近提到的平台，其余只列名字。
        // 偷看专用平台（搜索记录、备忘录、相册、聊天列表）只在有偷看迹象时进名单。
        if (readerSettings && readerSettings.feedFx) {
            const feedContext = [promptContext.userText, ...(promptContext.recentAiTexts || []).slice(-2)];
            readerSettings.feedFx.mentioned = mentionedFeedPlatforms(feedContext);
            readerSettings.feedFx.peekHint = hasFeedPeekHint(feedContext);
        }
        // 隐藏模式（只用数值系统）：不给模型发场景、立绘、演出、战斗等 IGS 标签提示词；数值系统的提示词走自己的通道，不受影响。
        if (isPopupBridgeOn(globalObject)) {
            promptInjector.clear();
            return { ok: true, reason: 'hidden-mode' };
        }
        const sceneOn = Boolean(sceneAssets && sceneAssets.enabled && scenePromptRuleEnabled(sceneAssets) && sceneAssets.promptRule);
        const entries = sceneAssets && sceneAssets.promptEntries;
        const triggers = resolvePromptTriggers({ ...promptContext, entries });
        const grammar = buildTagGrammar({
            readerSettings,
            sceneRule: sceneOn ? resolvePromptRuleContent(sceneAssets, { compact: true, presentText: promptContext.presentText, ...outfitContext }) : '',
            ancient,
            expand: triggers.hits,
            tailRules: eraRule ? [eraRule] : [],
            dynamicRules: metaDigestRule ? [metaDigestRule] : [],
            moodWord: firstMoodWord(sceneAssets),
            entries,
        });
        // 记下每块展开与否、原因和字数，诊断与设置页拿来对着调关键词。
        setLastPromptReport({ at: Date.now(), blocks: Object.fromEntries(Object.entries(triggers.report).filter(([key]) => key in grammar.sizes || triggers.report[key].reason === 'off').map(([key, item]) => [key, { ...item, chars: grammar.sizes[key] || 0, ...(grammar.placements && grammar.placements[key] ? grammar.placements[key] : {}) }])) });
        if (!grammar.system) {
            promptInjector.clear();
            return { ok: true, reason: 'scene-assets-disabled' };
        }
        const depth0Content = [placement === 'system' ? DEPTH0_REMINDER : '', grammar.depth0].filter(Boolean).join('\n\n');
        // 卡牌战斗规则按「卡牌战斗」条目的模式与位置单独成段；战斗开关关着时 resolveCombatPromptRule 返回空串。
        const combatEntry = normalizePromptEntries(entries).combat;
        const combatInject = normalizeFxPromptsSettings(readerSettings && readerSettings.fxPrompts).inject;
        const combatRule = combatEntry.mode === 'off' || !combatInject || !combatGrammarEnabled(readerSettings) ? '' : (combatEntry.text.trim() ? applyCombatRuleModifiers(combatEntry.text, readerSettings) : resolveCombatPromptRule(readerSettings));
        const combatPlace = resolveEntryPlacement(combatEntry);
        const combatRuleSegment = combatRule
            ? { id: 'igs-combat-rule', position: combatPlace ? combatPlace.position : 'system', depth: combatPlace ? combatPlace.depth : 0, content: combatRule, keys: ['combat'] }
            : null;
        const segments = [...(grammar.segments || []), combatRuleSegment, ...combatPrompt.segments].filter(Boolean);
        return promptInjector.inject(grammar.system, { placement, depth0Content, segments });
    }

    // 关闭按需注入时的旧行为：各块完整拼接；未自定义的场景规则用改版前的长版原文。
    function injectLegacyPromptRules(sceneAssets, readerSettings, { ancient, eraRule, placement, metaDigestRule, outfitContext, combatSegments = [] }) {
        const rules = [];
        // 场景规则自带 [igs标签语法] 头部（含通用机制）；没有它时，若后面有演出规则就补一次兜底，
        // 因为各演出块已把通用机制抽到头部、自身不再复述。
        let hasHeader = false;
        if (sceneAssets && sceneAssets.enabled && scenePromptRuleEnabled(sceneAssets) && sceneAssets.promptRule) {
            const promptRule = sceneAssets.promptRule === DEFAULT_SCENE_PROMPT_RULE
                ? `${LEGACY_DEFAULT_SCENE_PROMPT_RULE_V3}\n{{previous_outfit_dna}}`
                : sceneAssets.promptRule;
            rules.push(resolvePromptRuleContent({ ...sceneAssets, promptRule }, outfitContext));
            hasHeader = true;
        }
        const rs = readerSettings || {};
        const fxStart = rules.length;
        const chatShow = rs.chatShow;
        // 随身手机：聊天与来电等手机演出按现代写法。
        const phoneAncient = ancient && !(rs.feedFx && rs.feedFx.carryPhone === true);
        // 演出提示词入口：inject 关掉就不发任何演出标签用法；某块覆盖文本非空时用用户自己写的（功能本身关着则不发）。
        const fxPrompts = normalizeFxPromptsSettings(rs.fxPrompts);
        const pushFx = (key, builtin) => {
            if (!fxPrompts.inject || !builtin) return;
            rules.push(fxPrompts[key].trim() || builtin);
        };
        if (normalizeChatShowSettings(chatShow).enabled) pushFx('chat', resolveChatShowPromptRule(chatShow, { ancient: phoneAncient }));
        pushFx('fx', resolveFxPromptRule(rs.fxTags, { ancient: phoneAncient }));
        pushFx('dlc', resolveDlcFxPromptRule(rs.dlcFx));
        pushFx('item', resolveItemFxPromptRule(Boolean(rs.itemFx && rs.itemFx.enabled)));
        pushFx('text', resolveTextFxPromptRule(Boolean(rs.textFx && rs.textFx.enabled)));
        pushFx('bilingual', resolveBilingualPromptRule(rs.bilingual));
        pushFx('daily', resolveDailyFxPromptRule(rs.dailyFx));
        // 卡牌战斗开启时，战斗规则取代旧的战斗演出规则。
        if (combatExpansionEnabled(rs)) { if (fxPrompts.inject && combatGrammarEnabled(rs)) rules.push(resolveCombatPromptRule(rs)); }
        else pushFx('battle', resolveBattleFxPromptRule(Boolean(rs.battleFx && rs.battleFx.enabled)));
        // 非人角色标签：与 pushFx 同一注入条件（inject 打开且战斗演出开启）；条目关闭则不发，条目正文非空时用用户的覆盖文本。
        { const entry = normalizePromptEntries(sceneAssets && sceneAssets.promptEntries).creature;
            const creatureRule = resolveCreatureFxPromptRule(Boolean(rs.battleFx && rs.battleFx.enabled && rs.battleFx.creature !== false) && creatureSystemEnabled());
            if (fxPrompts.inject && creatureRule && entry.mode !== 'off') rules.push(entry.text.trim() || creatureRule); }
        pushFx('romance', resolveRomanceFxPromptRule(rs.romanceFx));
        pushFx('bgm', resolveBgmPromptRule(rs.bgm));
        pushFx('cast', resolveStageCastFxPromptRule(rs.stageCast));
        const danmakuRule = resolveDanmakuPromptRule(readerSettings, fxPrompts.inject
            ? { live: fxPrompts.live, audience: fxPrompts.audience }
            : { live: false, audience: false });
        if (danmakuRule) rules.push(danmakuRule);
        pushFx('feed', resolveFeedPromptRule(readerSettings));
        // 没有场景头部、但确实注入了演出规则时，在演出规则前补一次通用机制说明。
        if (!hasHeader && rules.length > fxStart) rules.splice(fxStart, 0, GRAMMAR_HEADER);
        const split = placement === 'system';
        if (metaDigestRule && !split) rules.push(metaDigestRule);
        if (rules.length && eraRule) rules.push(eraRule);
        if (!rules.length) {
            promptInjector.clear();
            return { ok: true, reason: 'scene-assets-disabled' };
        }
        const depth0Content = split ? [DEPTH0_REMINDER, metaDigestRule].filter(Boolean).join('\n\n') : '';
        return promptInjector.inject(rules.join('\n\n'), combatSegments.length ? { placement, depth0Content, segments: combatSegments } : { placement, depth0Content });
    }

    function syncSceneAssetsInjectionWithRetry(attempt) {
        const result = syncSceneAssetsInjection();
        if (shouldRetrySceneAssetsInjection(result, attempt)) {
            scheduleSceneAssetsInjection(Math.min(30000,
                SCENE_ASSETS_INJECTION_RETRY_MS * 2 ** Math.min(attempt, 5)), attempt + 1);
        }
        return result;
    }

    function scheduleSceneAssetsInjection(delayMs, attempt) {
        clearSceneAssetsInjectionTimer();
        const schedule = typeof globalObject.setTimeout === 'function'
            ? globalObject.setTimeout.bind(globalObject)
            : setTimeout;
        sceneAssetsInjectionTimer = schedule(() => {
            sceneAssetsInjectionTimer = null;
            syncSceneAssetsInjectionWithRetry(attempt);
        }, delayMs);
    }

    function clearSceneAssetsInjectionTimer() {
        if (sceneAssetsInjectionTimer == null) return;
        const cancel = typeof globalObject.clearTimeout === 'function'
            ? globalObject.clearTimeout.bind(globalObject)
            : typeof clearTimeout === 'function' ? clearTimeout : null;
        if (cancel) cancel(sceneAssetsInjectionTimer);
        sceneAssetsInjectionTimer = null;
    }

    function shouldRetrySceneAssetsInjection(result, attempt) {
        if (!result || result.ok !== false) return false;
        if (state.destroyed) return false;
        // 退避到 30 秒后最多再试十来次；之后靠设置变化、切聊天等事件重新同步，不无限每 30 秒空跑。
        if (attempt >= 16) return false;
        return result.reason !== 'empty-content';
    }

    function resolveTavernContext() {
        try {
            const candidates = [globalObject, globalThis, typeof window !== 'undefined' ? window : null];
            for (const root of candidates) {
                if (root && root.SillyTavern && typeof root.SillyTavern.getContext === 'function') {
                    return root.SillyTavern.getContext();
                }
            }
        } catch (error) { /* */ }
        return null;
    }

    // 换聊天时重算；生成开始时按本轮上下文重算（按需块与在场角色服装），代写与静默生成期间清空，结束后恢复。
    function attachChatChangedReinjection() {
        const context = resolveTavernContext();
        const eventSource = context && context.eventSource;
        const eventTypes = (context && (context.event_types || context.eventTypes)) || {};
        if (!eventSource || typeof eventSource.on !== 'function') return;
        const resync = () => {
            if (state.destroyed) return;
            syncSceneAssetsInjectionWithRetry(1);
        };
        const onGenerationStarted = (type) => {
            if (state.destroyed) return;
            syncSceneAssetsInjection(typeof type === 'string' ? type : null);
        };
        // 换聊天先清旧聊天缓存；若仍在启动缓冲期内，只合并等待缓冲到期按最新聊天启动，不提前发起请求。
        const onChatChanged = () => {
            if (state.destroyed) return;
            clearChatChangedTimer();
            chatStore.reset();
            combatServices.resetChat();
            if (!startupReady) {
                resync();
                return;
            }
            combatServices.refreshGrowth();
            prepareCombatProtagonist();
            // 换聊天瞬间聊天 ID / 主角名可能尚未就绪，可取消延时再幂等触发一次。
            chatChangedTimer = setTimer(() => {
                chatChangedTimer = null;
                if (state.destroyed || !startupReady) return;
                prepareCombatProtagonist();
            }, 2000);
            chatChangedTimer?.unref?.();
            resync();
        };
        const onGenerationEnded = () => {
            if (state.destroyed) return;
            resync();
        };
        const bindings = [
            [eventTypes.CHAT_CHANGED, onChatChanged],
            [eventTypes.GENERATION_STARTED, onGenerationStarted],
            [eventTypes.GENERATION_ENDED, onGenerationEnded],
            [eventTypes.GENERATION_STOPPED, resync],
        ].filter(([name]) => name);
        const bound = [];
        for (const [name, handler] of bindings) {
            try {
                eventSource.on(name, handler);
                bound.push([name, handler]);
            } catch (error) { /* */ }
        }
        state.chatChangedCleanup = () => {
            for (const [name, handler] of bound) {
                try {
                    if (typeof eventSource.removeListener === 'function') eventSource.removeListener(name, handler);
                    else if (typeof eventSource.off === 'function') eventSource.off(name, handler);
                } catch (error) { /* */ }
            }
        };
    }

    // 交互摘要：事件变化后 1 秒内合并重注入；生成开始时记下已送出的事件，结束后只清掉这部分；换聊天时全部清空。
    function attachMetaDigestSync() {
        let timer = null;
        const offChange = onMetaDigestChange(() => {
            if (timer != null) clearTimeout(timer);
            timer = setTimeout(() => {
                timer = null;
                if (!state.destroyed) syncSceneAssetsInjectionWithRetry(1);
            }, 1000);
        });
        const context = resolveTavernContext();
        const eventSource = context && context.eventSource;
        const eventTypes = (context && (context.event_types || context.eventTypes)) || {};
        const bindings = [
            [eventTypes.GENERATION_STARTED, (type, params, dryRun) => { if (dryRun !== true) beginMetaDigestSend(); }],
            [eventTypes.GENERATION_ENDED, finishMetaDigestSend],
            [eventTypes.CHAT_CHANGED, clearMetaDigest],
        ].filter(([name]) => name);
        if (eventSource && typeof eventSource.on === 'function') {
            for (const [name, handler] of bindings) {
                try { eventSource.on(name, handler); } catch (error) { /* */ }
            }
        }
        state.metaDigestCleanup = () => {
            if (timer != null) clearTimeout(timer);
            offChange();
            if (!eventSource) return;
            for (const [name, handler] of bindings) {
                try {
                    if (typeof eventSource.removeListener === 'function') eventSource.removeListener(name, handler);
                    else if (typeof eventSource.off === 'function') eventSource.off(name, handler);
                } catch (error) { /* */ }
            }
        };
    }

    function detachChatChangedReinjection() {
        if (typeof state.chatChangedCleanup === 'function') {
            state.chatChangedCleanup();
            state.chatChangedCleanup = null;
        }
    }

    function destroy() {
        if (state.destroyed) return { ok: true, reason: 'already-destroyed' };
        state.destroyed = true;
        state.status = 'destroyed';
        let finish;
        destroying = new Promise(resolve => { finish = resolve; });
        const tasks = [];
        const close = callback => {
            try { tasks.push(Promise.resolve(callback())); }
            catch (error) { tasks.push(Promise.reject(error)); }
        };
        close(clearStartupTimer);
        close(clearChatChangedTimer);
        close(clearSceneAssetsInjectionTimer);
        close(detachChatChangedReinjection);
        close(() => state.settingsSync?.stop());
        close(() => state.notesFile?.flush());
        close(() => state.metaDigestCleanup?.());
        state.metaDigestCleanup = null;
        close(() => state.combatSettingsOff?.());
        close(() => state.combatFloorOff?.());
        close(() => state.combatProtagonistOff?.());
        close(() => combatServices.dispose?.());
        close(() => state.statsSettingsOff?.());
        close(() => state.statsFxOff?.());
        close(() => state.statusBarOff?.());
        close(() => app.statsRuntime?.destroy());
        close(() => statsModelRoute.dispose());
        close(() => state.originSettingsOff?.());
        close(() => app.originRuntime?.destroy());
        close(() => chatStore.dispose());
        close(() => imageTaskRuntime.dispose());
        close(() => promptInjector.clear());
        close(() => storyOutfits?.dispose());
        close(() => illustrationService.stop());
        close(() => assetGenerationService.stop());
        close(() => itemCg.itemImages.stop());
        close(() => itemCg.itemLedger.stop());
        close(offMediaClear);
        close(offRecoveryWake);
        close(() => readerImageService.destroy?.());
        close(() => app.igsUi?.destroy?.());
        close(() => app.magicWandEntry?.destroy?.());
        close(() => app.extensionPanel?.destroy?.());
        close(() => media.destroy());
        close(() => detachPublicApi(globalObject, publicApi));
        close(() => events.emit('igs:destroy', publicApi));
        close(() => events.clear());
        Promise.allSettled(tasks).then(results => {
            const failed = results.find(result => result.status === 'rejected');
            finish(failed ? { ok: false, reason: 'shutdown-failed', error: failed.reason?.message || String(failed.reason) } : { ok: true });
        });
        return { ok: true };
    }

    function shutdown() {
        if (!state.destroyed) destroy();
        return destroying;
    }

    function ensureAlive() {
        if (state.destroyed) {
            throw new Error('IGS instance has been destroyed.');
        }
    }

    async function resolveContextMessage(messageId) {
        if (messageId == null || !hostAdapter || typeof hostAdapter.getMessageById !== 'function') {
            return null;
        }
        return hostAdapter.getMessageById(messageId);
    }

    async function resolveAdjacentMessage(messageId, delta = 1) {
        if (messageId == null || !hostAdapter) return null;
        if (typeof hostAdapter.getAdjacentMessage === 'function') {
            return hostAdapter.getAdjacentMessage(messageId, delta);
        }
        if (typeof hostAdapter.listMessages !== 'function') {
            return null;
        }
        const normalizedId = Number(messageId);
        const messages = await hostAdapter.listMessages();
        const step = Number(delta) < 0 ? -1 : 1;
        const aiTurns = Array.isArray(messages) ? messages.filter(isVisibleAiTurn) : [];
        const currentTurnIndex = aiTurns.findIndex((message) => Number(message && message.id) === normalizedId);
        if (currentTurnIndex >= 0) {
            return aiTurns[currentTurnIndex + step] || null;
        }
        const currentIndex = messages.findIndex((message) => Number(message && message.id) === normalizedId);
        if (currentIndex < 0) return null;
        for (let index = currentIndex + step; index >= 0 && index < messages.length; index += step) {
            if (isVisibleAiTurn(messages[index])) return messages[index];
        }
        return null;
    }

    async function listReaderTurns() {
        if (typeof hostAdapter.listTurns === 'function') return hostAdapter.listTurns();
        if (typeof hostAdapter.listMessages !== 'function') return [];
        const messages = await hostAdapter.listMessages();
        return Array.isArray(messages) ? messages.filter(isVisibleAiTurn) : [];
    }

    function hasAdjacentMessageCapability() {
        return Boolean(
            hostAdapter
            && (
                typeof hostAdapter.getAdjacentMessage === 'function'
                || typeof hostAdapter.listMessages === 'function'
            ),
        );
    }

    function isVisibleAiTurn(message) {
        return Boolean(
            message
            && !isTruthyTurnFlag(message.isUser)
            && !isTruthyTurnFlag(message.isSystem)
            && !isTruthyTurnFlag(message.isHidden),
        );
    }

    function isTruthyTurnFlag(value) {
        return value === true || value === 1 || value === '1' || value === 'true';
    }

    async function jumpToMessage(messageId) {
        if (!hostAdapter || typeof hostAdapter.jumpToMessage !== 'function') {
            return { ok: false, reason: 'missing-jump-api', messageId };
        }
        return hostAdapter.jumpToMessage(messageId);
    }

    function getImageProviders() {
        if (!publicApi || !publicApi.api || !publicApi.api.imageProviders || typeof publicApi.api.imageProviders.list !== 'function') {
            return [];
        }
        return publicApi.api.imageProviders.list();
    }

    function resolvePresetInput(context, contextKey, presetType, fallbackConfig) {
        if (Object.prototype.hasOwnProperty.call(context, contextKey)) {
            return context[contextKey];
        }

        const currentPreset = presetRegistry.getCurrentData(presetType);
        if (currentPreset) return currentPreset;

        return fallbackConfig;
    }
}

export function destroyIGS(globalObject = globalThis.window || globalThis) {
    if (globalObject && globalObject.IGS && typeof globalObject.IGS.destroy === 'function') {
        return globalObject.IGS.destroy();
    }
    return { ok: true, reason: 'not-running' };
}

function getMessageText(message) {
    if (typeof message === 'string') return message;
    if (!message || typeof message !== 'object') return '';
    return message.text || message.message || message.content || message.mes || '';
}

function getStorageLike(globalObject) {
    try {
        return globalObject && globalObject.localStorage ? globalObject.localStorage : null;
    } catch (error) {
        return null;
    }
}

function getViewport(globalObject) {
    const visualViewport = globalObject && globalObject.visualViewport;
    if (visualViewport && Number.isFinite(visualViewport.width) && Number.isFinite(visualViewport.height)) {
        return {
            width: visualViewport.width,
            height: visualViewport.height,
        };
    }

    const width = Number(globalObject && globalObject.innerWidth);
    const height = Number(globalObject && globalObject.innerHeight);
    if (Number.isFinite(width) && Number.isFinite(height)) {
        return { width, height };
    }

    return { width: 0, height: 0 };
}

function mergeInitialConfig(explicitConfig, legacyIgs) {
    const nextConfig = cloneData(explicitConfig || {});
    if (!legacyIgs || legacyIgs.ok === false) return nextConfig;
    return {
        ...cloneData(legacyIgs.bridge || {}),
        ...nextConfig,
    };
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
