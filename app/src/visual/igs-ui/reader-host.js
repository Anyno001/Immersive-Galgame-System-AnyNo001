import { createTtsFloorPreloader } from './tts-floor-preloader.js';
import { prepareTtsFloorPlan, ttsPageHint, ttsPageWhisper } from './tts-floor-plan.js';
import { recoverOperation, linkRecoverySignals, wakeRecoveringOperations } from '../../storage/automatic-recovery.js';
import { applyOperationEdits } from '../../storage/operation-edits.js';
import { appendInputDraft } from '../../host/input-channel.js';
import { readLive2dConfigShared, resolveCharacterLive2dBinding } from './live2d-config.js';
import { disposeLive2dStage } from './live2d-stage.js';
import { openLive2dPanel } from './live2d-panel.js';
import { createMediaLeaseScope } from '../../media/media-lease-scope.js';
import { bindImageCacheDocument } from '../../media/tavern-image-cache.js';
import { buildIgsTextPayload, getMessagePrimaryText, getVisibleMessageTextFromElement, normalizeSourceFilter, normalizeVirtualRegex, visibleDirectiveSource } from '../../scene/message-source.js';
import { applyVoiceBark, canonicalName, normalizeCharacterVoices, noteFormGender, setActiveFormGenders } from './voice-bark.js';
import { knownCharacterNames } from '../../scene/creature-registry.js';
import { confirmedCreatureOf, storedCreatureOf } from '../../scene/creature-profile.js';
import { creatureVoiceKind, creatureVoiceText } from './creature-voice.js';
import { createSettingsHost } from './settings-host.js';
import { createCombatPanelController } from './combat-panel.js';
import { createCombatDeckPanelController } from './combat-deck-panel.js';
import { createHeroManualModal } from './hero-manual-modal.js';
import { combatBattleOn, normalizeCombatExpansionSettings } from './combat-settings.js';
import { growthTagsByPage, planGrowthFx } from './combat-growth-fx-model.js';
import { cancelGrowthFx } from './combat-growth-fx.js';
import { cancelCheckBadges, checksByPage } from './combat-check-badge.js';
import { syncCombatResume } from './combat-resume-button.js';
import { probeCombatStart, resolveCombatEntry, sessionMatchesEntry, syncCombatEntry, unfinishedCombatState } from './combat-entry.js';
import { syncIntimateLaunch } from './intimate-launch-button.js';
import { computeIntimateFloorGate, pageIsIntimateRise } from './intimate-floor.js';
import { INTIMATE_DUEL_MOOD, INTIMATE_DUEL_MOOD_STRONG, advanceIntimateDuel, getIntimateDuel, getIntimateGate, setIntimateDuel, setIntimateGate } from '../../scene/intimate-duel.js';
import { createRecoveryNotice } from './recovery-notice.js';
import { handleSettingsAction } from './settings-actions.js';
import { normalizeBridgeConfig, normalizeReaderSettings } from './settings-host-normalize.js';
import { extractSceneDirectives, resolveLatestSceneDirective, resolveSceneAtSourceOffset, resolveIllustrationForPage, resolveHeldSourceOffsets, locateNarrativeOffset, stripIllustrationMarkers, classifySceneKey, resolveCharacterKey, setCharacterNameFallback, lookupAssetValue } from '../../scene/scene-directives.js';

import { recordOutfitReview, dropConfirmedOutfitReview, removeOutfitReview, storyOutfitSourceHash } from '../../scene/outfit-review-store.js';
import { assetOwnerKey, draftAssetLibrary, draftEffectiveAssets, effectiveSceneAssets, ensureCardLibrary, relocateLegacyCard, rememberAssetScope, resolveAssetScope, sceneAssetsForContext } from '../../scene/asset-scope.js';
import { createStoryOutfitService } from '../../generated-images/illustration/story-outfit-service.js';
import { getSillyTavernContext } from '../../host/tavern-helper-adapter.js';
import { secondaryLlmText } from '../../host/secondary-llm-result.js';

import { isMarkerDirectiveLine, stripMarkerDirectives } from '../../scene/directive-tags.js';
import { composeStatsHud, dropUserFavor, isUserName } from '../../scene/stats/stat-metrics.js';
import { PROTAGONIST } from '../../scene/stats/stat-engine.js';
import { readStoryNow, resolveDuePromises } from '../../scene/promise-reminder.js';
import { normalizeItemImageSettings } from '../../generated-images/illustration/item-image-settings.js';
import { createCgGalleryPanel } from './cg-gallery-panel.js';
import { closeItemImageViewer } from './item-image-viewer.js';
import { createRewindController, REWIND_NOTICE } from './rewind.js';
import { createReadingProgress, resolvePositionFloor, resolvePositionPage, segmentText, textHash, textHead, READING_METADATA_KEY } from './reading-progress.js';
import { createTurnIndexPanel, positionLabel } from './turn-index-panel.js';
import { createGenerationStrip } from './generation-strip.js';
import { createMissedHint, detectMissedAssets } from './missed-assets.js';
import { createStatsChip } from './stats-chip.js';
import { cancelFxEffects, playExternalNotify, playStatsFeedbackWithHud } from './fx-runtime.js';
import { cancelDanmaku } from './danmaku-runtime.js';
import { normalizeLiveFxSettings } from './danmaku-settings.js';
import { cancelStageDirection } from './stage-direction-runtime.js';
import { cancelSceneGrade } from './scene-grade.js';
import { closeRomanceFx } from './romance-runtime.js';
import { closeMetaFx } from './meta-runtime.js';
import { normalizeRomanceFxSettings, resolveRomanceRivalTarget } from './romance-settings.js';
import { mergeItemEvents, normalizeItemFxSettings } from './fx-item-model.js';
import { applyEatToItems } from './fx-eat-model.js';
import { normalizeDailyFxSettings } from './fx-daily-model.js';
import { cancelDailyFx } from './fx-daily.js';
import { cancelSceneAudio, setBgmMoodOverride, skipBgmTrack } from './scene-audio.js';
import { applyBgmNoteToDom, toggleBgmNote } from './bgm-note.js';
import { audioBusContext, busInput, parkAudioBus, resumeAudioBus, unparkAudioBus } from './audio-bus.js';
import { isStagePaused, markStageActive, watchStagePause } from './stage-pause.js';
import { scheduleFontGuard } from './font-guard.js';
import { createReaderAutoPlay } from './reader-auto-play.js';
import { cancelPendingTts, decideTts, guessTtsLine, isTtsSpeaking, listSystemVoices, normalizeTtsSettings, replayTts, rerollTts, setTtsErrorHandler, setTtsGenderAsker, speakTtsLine, stopTts } from './tts.js';
import { resolveRegionCrop } from './stage-snapshot.js';
import { playUiSfx } from './ui-sfx.js';
import { parseHtmlCardMarker } from '../../scene/html-cards.js';
import { isGeneratedAssetUrl, generatedAssetIdOf, bindGeneratedBackground, bindGeneratedSprite } from '../../scene/asset-match.js';
import { STAGE_CAST_MAX_SEATS, pickCastMembers } from '../../scene/stage-cast.js';
import { resolveReaderSpriteAsset } from './reader-sprite-asset.js';
import { normalizeSpriteMotionSettings, normalizeStageCastSettings } from './stage-direction-settings.js';
import { normalizeFxSoundSettings } from './fx-settings.js';
import { playBattleSfx } from './fx-battle-sfx.js';
import { playCreatureSfx } from './creature-battle-sfx.js';
import { playFxSfx } from './fx-sfx.js';
import { SPRITE_BACK_MOOD } from './sprite-turn.js';
import { isReactMoodHit } from '../../scene/react-mood.js';

import { clearCastDom } from './stage-cast-render.js';
import { combatPortraitNames, fuzzyPortraitNames, hasGroupSuffix, sameFoeName, splitFoeNames } from '../../scene/creature-battle.js';
import { foeIsDown } from './creature-battle-model.js';
import { CREATURE_FOE_SLOTS, composeCreatureStage, creatureProfileOf, isGiantCreature, resolveCreatureFoes } from './creature-layout.js';
import { BUILTIN_NUDE_OUTFIT, createOutfitResolver, fuzzyOutfitName, normalizeWardrobe, spriteIdentity } from '../../scene/character-outfits.js';
import { isStrictBackgroundMatch, normalizeAutoIllustrationSettings } from '../../generated-images/illustration/auto-illustration-settings.js';
import { clearCurrentCg } from '../../generated-images/illustration/clear-current-cg.js';
import { floorKeyOf } from '../../media/illustration-store.js';
import { cgEntryFromPhoto } from '../../media/cg-library.js';
import { normalizeMoodGroups, resolveMoodGroup } from '../../scene/mood-groups.js';

import { getCoreReaderStyleText, getOriginalReaderHtml, getOriginalReaderSource, ORIGINAL_READER_REQUIRED_SELECTORS, ORIGINAL_READER_STYLE_CONTRACT } from './original-reader-source.js';
import { ensureReaderFeatureStyle, syncReaderFeatureStyles } from './reader-lazy-styles.js';
import { SETTINGS_CATEGORIES, categoryOfPage, currentSettingsPage, openSettingsPage } from './settings-pages.js';
import { normalizeSettingsTheme } from './settings-theme.js';
import { DEFAULT_IMAGE_API, DIALOG_FONT_OPTIONS, DEFAULT_PINNED_TOOLBAR_BUTTONS, DEFAULT_SCENE_PROMPT_RULE, normalizeScenePromptRule, PROMPT_RULE_OUTFIT_HINT, scenePromptRuleOutfitHint, READER_SETTINGS_SCHEMA_VERSION, SETTINGS_PANEL_REQUIRED_SELECTORS, SETTINGS_PANEL_TAB_CONTRACT, TOOLBAR_ACTIONS, VN_THEME_PRESETS } from './reader-host-constants.js';
import { eventToShortcut, findShortcutAction, resolveShortcuts } from './reader-shortcuts.js';
import { isDockReaderMode, isEmbeddedReaderMode } from '../../schemas/reader-mode.js';
import { buildWaitStageModel, createWaitStageRuntime } from './wait-stage-runtime.js';
import { normalizeWaitStageSettings } from './wait-stage.js';
import { getWaitStageGamePack, subscribeWaitStageGamePack } from './wait-stage-games-api.js';
import { createIndexedDbWaitCgStore } from '../../media/wait-cg-store.js';
import { createWaitCgService } from '../../generated-images/illustration/wait-cg-service.js';
import { onDlcSkinsChange } from './dlc-skin-registry.js';
import { onDlcFxChange } from '../../scene/fx-registry.js';
import { cloneData, esc, firstDefined, firstNonEmptyString, firstRenderableText, clampNumber, normalizeBoolean, normalizeFiniteIndex, normalizeFiniteNumber, normalizeNullableNumber, normalizeOpacity, toHex } from './reader-value-utils.js';
import { checkbox, colorInput, field, renderCharacterAssetList, renderMoodGroupList, renderMoodReviewList, renderPinnedButtons, renderSceneAssetList, renderGeneratedAssetPane, countGeneratedWaiting, renderStageShakeSettings, renderChatShowSettings, renderSystemRoleSettings, renderWeatherFxSettings, renderTemplate, rangeInput, secretInput, segmentedInput, selectInput, textInput, textareaInput, numberInput, disabledAttr, hiddenAttr, modelPicker, tableMultiSelect } from './settings-fields.js';
import { renderAssetReviewPanel } from './asset-review-panel.js';
import { revertProfileWrite } from '../../scene/profile-write.js';
import { ensureEmbeddedHost, findEmbeddedHost, hideEmbeddedSourceText, hideStorySpan, isEmbeddedEditTrigger, isStoryHidden, resolveEmbeddedHostParent, restoreEmbeddedSourceText, restoreStorySpan, storyLines } from './embedded-reader-runtime.js';
import { createReaderSourceCache } from './reader-source-cache.js';
import { createFloorSourceLocator, lastBefore, prepareReaderFloor, stripWrappingQuotes } from './reader-floor-plan.js';
import { prepareReaderFloorAssets } from './reader-floor-assets.js';
import { createReaderTableData } from '../../data/shujuku/reader-table-data.js';
import { createImageResourceCache } from '../../media/resource-cache.js';
import { collectFloorAssetUrls } from './floor-asset-prefetch.js';
import { createChatStreamObserver, isUserFloorNode } from '../../host/chat-stream-observer.js';
import { d20Bonus, findAcuDice, formatCheckMessage, resolveDiceCommand } from '../../choices/dice-check.js';
import { abilitiesForName } from '../../combat/ledger.js';
import { buildResultFxPlan, normalizeResultFxSettings, resultDetailOf } from './fx-result-model.js';
import { cancelResultFx, playResultFx } from './fx-result.js';
import { pickFxAccent } from './fx-symbols.js';
import { prefersReducedMotion } from './reduced-motion.js';
import { applyImageCountOverride, buildImageActionContext, buildProgressText, countBoundImageSlots, normalizePollAttempts, normalizePollInterval, normalizeSnapshotImageState, resolveSegmentImageIndex, shouldPollReaderImages, waitForReaderImagePoll } from './reader-image-state.js';
import { attachSettingsViewportEvents, clearChildren, detachSettingsViewportEvents, ensureImageLoadingSpinner, ensureStyleTag, getOwnerWindow, getRootDocument, removeImageLoadingSpinner, setImageRetryState, syncSettingsViewportVars, unmountNode } from './reader-dom-utils.js';
import { buildTextSegments, getPath, normalizeBtnOrder, normalizeHiddenButtons, normalizePerformanceSettings, normalizePinnedButtons, normalizeReaderMode, normalizeSettingsTab, normalizeSettingsValue, normalizeSpriteDefaultScale, normalizeSpriteDisplayScale, normalizeSpriteGenderScale, normalizeSpriteLayouts, setPath } from './settings-normalize.js';
import { clearReaderModeRuntime, exitDocumentFullscreen } from './reader-runtime.js';
import { enterSpriteEditMode } from './sprite-edit.js';
import { enterCgPortraitEdit } from './cg-portrait.js';
import { enterLivePortraitEdit } from './danmaku-live.js';
import { enterCastSlotEdit } from './cast-slot-edit.js';
import { createDbPanelController } from '../../shujuku-panel/panel-controller.js';
import { createMapPanelController } from './map-panel.js';
import { extractInlineSceneMap } from '../../scene/scene-map-layout.js';
import { createRecordPanelController } from './record-panel.js';
import { createOriginPageController } from './origin-panel.js';
import { createShujukuClient } from '../../data/shujuku/client.js';
import { parseTables } from '../../data/shujuku/table-parser.js';
import { lookupSkillValue } from '../../data/shujuku/skill-table.js';
import { STATUS_HUD_PHONE_MEDIA, buildStatusHudModel, normalizeStatusHudSettings, resolveStatusAvatar, resolveStatusHudPicks, statusHudUsesTables } from '../../data/shujuku/status-hud-model.js';
import { readOptionItems } from '../../choices/option-table.js';
import { buildItemActionText, extractBodyChoices, listPresentNames, normalizeOptionSources, splitQuickActions } from '../../choices/option-sources.js';
import { buildItemCatalog } from '../../data/shujuku/item-catalog.js';
import { createIgsModal } from './igs-modal.js';
import { runCgConsistencyAction } from './cg-consistency-action.js';
import { createOnboardingController } from './onboarding-guide-controller.js';
import { applyPerformanceProfile, applyProfileDetails } from './performance-profile.js';
import { applyFxWorldview } from '../../scene/fx-era.js';
import { applyWorldview, resolveWorldview } from '../../scene/worldview.js';
import { effectiveDialogSkin, sceneDialogSkin } from './worldview-skins.js';
import { applyTitleSkin, buildTitleScreenModel, createTitleGate, nextTitleCoverTurn, playOpeningCard, playTitleBgm, reduceTitleAction, removeTitleScreen, renderTitleScreen, shouldGateTitleScreen, titleCardOf } from './title-screen.js';
import { loadMoodReview, recordMoodReview, removeMoodReview } from '../../scene/mood-review-store.js';
import { applyMoodAssignments, buildMoodClassificationRequest, parseMoodClassification, resolveSecondaryLlm } from '../../scene/mood-classify.js';
import { CLASSIC_DIALOG_HEIGHT, CLASSIC_DIALOG_WIDTH_PERCENT_DEFAULT, CLASSIC_DIALOG_THEME_DEFAULTS, DIALOG_SKIN_ADVENTURE_JOURNEY, DIALOG_SKIN_BLACK_WHITE_MANGA, DIALOG_SKIN_CUTE_PINK, DIALOG_SKIN_DAY_MINIMAL, DIALOG_SKIN_ELEGANT_EUROPEAN, DIALOG_SKIN_GRADIENT_VEIL, DIALOG_SKIN_PLANT_COFFEE, DIALOG_SKIN_RETRO_JAPANESE, DIALOG_SKIN_WARM_PICTUREBOOK, DIALOG_SKIN_WESTERN_CLASSIC, isIllustratedDialogSkin, normalizeClassicDialogWidthPercent, normalizeDialogSkin } from './classic-dialog-skin.js';
import { TYPEWRITER_DEFAULTS, cancelTypewriter, normalizeTypewriterSettings } from './typewriter-runtime.js';
import { cancelStageShakeEffect } from './stage-shake-runtime.js';
import { advanceChatReveal, cancelChatShow, getChatRevealState } from './chat-layer.js';
import { buildChatPageModel, normalizeChatShowSettings } from './chat-show-runtime.js';
import { resolveChatTheme } from './chat-themes.js';
import { isSystemRole, normalizeSystemRoleSettings } from './system-role.js';
import { formatChatBlockAsText, parseChatMarker } from '../../scene/chat-blocks.js';
import { comicContentKey, isComicModeActive } from './comic-settings.js';
import { batchStartsUpTo, isLogReaderActive, logRowsOf, nextBatchEnd, normalizeLogReaderSettings } from './log-reader-model.js';
import { syncPageScrubber } from './page-scrubber.js';
import { createLogHtml, logCardsOf, logFontsOf, logRenderSnapshot, logSettingsOf, logSkinOf } from './log-reader-view.js';
import { dialogTextEffectCss } from './dialog-text-effect.js';
import { manualNameColor } from './character-name-color.js';
import { finishLogReveal, isLogEditing, syncLogReader, toggleLogEdit } from './log-reader-layer.js';
import { finishChatReveal, isChatEditing, syncChatReader, toggleChatEdit } from './chat-reader-layer.js';
import { chatSettingsOf, isChatCont } from './chat-reader-model.js';
import { normalizeChatReaderSettings } from './chat-reader-settings.js';
import { finishForumReveal, syncForumReader, syncForumStagePause } from './forum-reader-layer.js';
import { normalizeStickerSettings } from '../../stickers/sticker-settings.js';
import { personaOfTraits } from '../../stickers/sticker-persona.js';
import { shotGroupsOf } from './forum-reader-chat-shot.js';
import { storyClock } from './phone-sense.js';
import { PHONE_CASE_DEFAULT, myPhoneOf } from './my-phone.js';
import { FORUM_USER_KEY, applyFloorTags, ensureAliases, floorMarks, forumBoardOf, forumChainTail, forumTailCount, forumTailOf, forumWithTail, threadAt, forumFallbackTitle, forumKeyResolver, forumImagesOf, forumFixedOf, forumNamePairs, replaceNames, forumPairOf, forumPlan, forumNo, forumPoId, forumPrevRepliesOf, forumRepliesOf, forumRepliesNamed, forumAnkeOf, forumAnkeLockKey, forumMinutesAfter, forumPasserId, forumNameMap, forumRowsOf, forumSettingsOf, forumTagsOf, forumThreadById, replaceForumThread, resolvePoster, titleAt } from './forum-reader-model.js';
import { createForumRegistry } from './forum-reader-registry.js';
import { createAnkeStore } from './forum-anke-store.js';
import { ankeVisibleVotes, ankeVoteOf } from './forum-anke-play.js';
import { normalizeForumReaderSettings } from './forum-reader-settings.js';
import { commSettingsOf } from './comm-reader-settings.js';
import { COMM_TAIL_LIMIT, commPlanOf, commSameSpeaker, commTailItems, markCommGapRows } from './comm-reader-model.js';
import { finishCommReveal, syncCommReader } from './comm-reader-layer.js';
import { forumBlocksImages } from '../../generated-images/image-block.js';
import { applyForumFxBlock } from './forum-fx-block.js';
import { normalizeMangaFxSettings, pickMangaSymbol } from './fx-settings.js';
import { nextBilingualDisplay, normalizeBilingualSettings, resolveBilingualDisplay } from './bilingual-text.js';

import { applyReaderSnapshotToDom, applyToolbarState, buildFallbackReaderOverlay, buildFallbackSettingsOverlay, normalizeReaderStableLayers, pinEmbeddedHostFrame, applyFrameRadius, watchTitleEmbeddedFrame } from './reader-dom-render.js';

const CHARACTER_COLLECTIONS = ['characters', 'characterOutfits', 'characterDna', 'characterAliases', 'statusAvatars'];
// 窄屏阅读模式一批里逐行推进：出字完等朗读起声（最多 LOG_TTS_START_MS）、念完（最多 LOG_TTS_MAX_MS），行间停 LOG_ROW_GAP_MS。
const LOG_TTS_START_MS = 2500;
const LOG_TTS_MAX_MS = 20000;
const LOG_ROW_GAP_MS = 180;
const logWait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 盖住舞台的面板（地图、资料、战斗、卡组构筑）同一时刻只开一个。
const anyPanelOpen = (dom) => Boolean(dom && (dom.mapController?.isOpen() || dom.recordController?.isOpen()
    || dom.combatController?.isOpen() || dom.combatDeckController?.isOpen() || dom.originPageController?.isOpen() || dom.heroManualModal?.isOpen()));

const systemRoleKeyCache = new WeakMap();
const live2dBindingsKeyCache = new WeakMap();

function systemRolePrepareKey(systemRole) {
    if (!systemRole || typeof systemRole !== 'object') return '';
    let key = systemRoleKeyCache.get(systemRole);
    if (key === undefined) {
        key = JSON.stringify(systemRole);
        systemRoleKeyCache.set(systemRole, key);
    }
    return key;
}

function live2dBindingsPrepareKey(bindings) {
    if (!bindings || typeof bindings !== 'object') return '';
    let key = live2dBindingsKeyCache.get(bindings);
    if (key === undefined) {
        key = Object.keys(bindings).join('\0');
        live2dBindingsKeyCache.set(bindings, key);
    }
    return key;
}

function clonePageFx(fx) {
    if (!fx || typeof fx !== 'object') return {};
    return {
        ...fx,
        items: Array.isArray(fx.items) ? fx.items.map((item) => (item && typeof item === 'object' ? { ...item } : item)) : fx.items,
    };
}

// 翻页时设置没变就复用上次整理好的阅读器设置：每次整份深拷贝再跑几十项整理，是翻页最大的一块 JS 开销。
// 存储配置是共享只读的，改设置会换新引用，按引用判断即可。返回浅拷贝：调用方只改顶层字段，下层对象只读。
let normalizedReaderMemo = null;
// legacyTheme（bridge.vnTheme）每次都是整理出的新对象，按引用比较永远不命中；按顶层值比较，含嵌套对象时保守判为不同。
function sameThemeValue(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    const keys = Object.keys(a);
    if (keys.length !== Object.keys(b).length) return false;
    return keys.every((key) => Object.hasOwn(b, key) && Object.is(a[key], b[key]));
}
function normalizeReaderSettingsCached(settings, legacyTheme) {
    const memo = normalizedReaderMemo;
    if (memo && settings && memo.settings === settings && sameThemeValue(memo.legacyTheme, legacyTheme)) return { ...memo.value };
    const value = normalizeReaderSettings(settings, legacyTheme);
    normalizedReaderMemo = settings && typeof settings === 'object' ? { settings, legacyTheme, value } : null;
    return { ...value };
}

// 只在确有图本体读空时才交给素材匹配：平时不传，匹配不必逐槽检查、也不复制素材表。
function missingImageProbe(generatedAssets) {
    return generatedAssets && typeof generatedAssets.hasMissingImages === 'function' && generatedAssets.hasMissingImages()
        ? generatedAssets.isMissingImage : undefined;
}

function unavailableImageProbe(generatedAssets) {
    return generatedAssets && typeof generatedAssets.hasUnavailableImages === 'function' && generatedAssets.hasUnavailableImages()
        ? generatedAssets.isUnavailableImage : undefined;
}

// 阅读器认领的 Esc：IGS 自己的面板、弹窗照常收到（冒泡途经它们），到 <html> 再截住，不让酒馆 document 上的「中止生成」收到。
const claimedReaderEscapes = new WeakSet();
const escapeGuardDocs = new WeakSet();

function installReaderEscapeGuard(doc) {
    const html = doc && doc.documentElement;
    if (!html || escapeGuardDocs.has(doc) || typeof html.addEventListener !== 'function') return;
    escapeGuardDocs.add(doc);
    html.addEventListener('keydown', (event) => {
        if (claimedReaderEscapes.has(event)) event.stopPropagation();
    });
}

function claimReaderEscape(event) {
    if (event && typeof event === 'object') claimedReaderEscapes.add(event);
}

export function createIgsReaderHost(options = {}) {
    bindImageCacheDocument(getRootDocument(options.global), options.media?.cache);
    // 快速连翻的整页渲染最小间隔（见 renderTurnedPage）；放闭包开头，避免提前调用时未初始化。
    const PAGE_RENDER_GAP_MS = Number.isFinite(options.pageRenderGapMs) ? options.pageRenderGapMs : 32;
    let statusHudClient = null;
    let statusHudCallback = null;
    let statusHudApi = null;
    let statusHudTimer = 0;
    // 翻旧楼补插图：每楼每次刷新页面只试一次，同一时间只画一楼。
    const backfillTried = new Set();
    let backfillBusy = false;
    const state = {
        activeReader: null,
        activeSettings: null,
        // T 键临时切换的双语显示方式 { base, value }：只在本次会话内有效，不写入设置；设置里改了显示方式即失效。
        bilingualDisplay: null,
    };
    // 阅读中朗读出错（接口挂了、Key 错、浏览器拦自动朗读）在阅读器里提示，同一条 30 秒内只弹一次。
    setTtsErrorHandler((message) => applyToastToReader(state.activeReader, true, message, null, 4000));
    // 阅读器里的确认和提示挂在遮罩上。浏览器 alert/confirm 会把全屏模式退出去。
    const pageModal = createIgsModal({
        getHost: () => {
            const overlay = state.activeReader && state.activeReader.dom && state.activeReader.dom.overlay;
            if (overlay) return overlay;
            const doc = (options.global || globalThis).document;
            return doc && (doc.body || doc.documentElement);
        },
        getTheme: () => readSettingsTheme(),
        global: options.global || globalThis,
    });
    // 朗读判断不出说话人性别时问一次，选定的存进本卡角色声音（角色设定的「声音性别」可改）。别的弹窗开着时不抢，返回 null 等下次再问。
    setTtsGenderAsker(async (name) => {
        if (pageModal.isOpen()) return null;
        const gender = await pageModal.pick(`无法判断「${name}」的性别，朗读声音按哪种分配？`,
            [['male', '男声'], ['female', '女声']], { cancelLabel: '稍后' });
        if (gender !== 'male' && gender !== 'female') return '';
        // characterVoices 存在素材库根层（与设置器一致，不分卡）；配置只读，浅拷后替换。
        const withGender = (root) => {
            const voices = normalizeCharacterVoices(root && root.characterVoices);
            return { ...(root || {}), characterVoices: { ...voices, [name]: { ...(voices[name] || {}), ttsGender: gender } } };
        };
        let saved;
        if (state.activeSettings) {
            const bridge = state.activeSettings.draft.bridge;
            bridge.sceneAssets = withGender(bridge.sceneAssets);
            saved = persistSettingsDraft();
            if (saved.ok !== false) rerenderSettings();
        } else saved = saveBridgePatch((bridge) => ({ sceneAssets: withGender(bridge.sceneAssets) }));
        if (!saved || saved.ok === false) writeToastSafe(`「${name}」的声音性别未能保存，本次阅读内有效`);
        return gender;
    });
    // 目录、提示弹窗、续读弹窗跟设置器同一个配色。
    function readSettingsTheme() {
        try { return resolveRenderConfig(state.activeReader ? state.activeReader.mode : 'default').bridge.settingsTheme || ''; } catch (_) { return ''; }
    }
    // 阅读进度：上次位置 / 最远 / 已读 / 存档位，按聊天存本机；真正关闭阅读器或存档时同步进聊天元数据。
    const readingProgress = createReadingProgress({
        getChatId: () => (typeof options.getCurrentChatId === 'function' ? options.getCurrentChatId() : ''),
        storage: () => (options.global || globalThis).localStorage,
    });
    const rewindController = createRewindController({
        getContext: () => getSillyTavernContext(options.global || globalThis),
        getChatId: () => (typeof options.getCurrentChatId === 'function' ? options.getCurrentChatId() : ''),
        storage: () => (options.global || globalThis).localStorage,
        progress: readingProgress,
        loadBranchApi: async () => {
            const g = options.global || globalThis;
            for (const win of [g, g.parent, g.top]) {
                try {
                    const origin = win && win.location && win.location.origin;
                    if (origin && origin !== 'null') return await import(/* @vite-ignore */ `${origin}/scripts/bookmarks.js`);
                } catch (_) { /* 换下一层窗口 */ }
            }
            return null;
        },
    });
    const progressRuntime = { navigating: false, offered: new Set(), pulled: new Set(), pushed: new Map(), newFloorToastAt: 0 };
    const PROGRESS_NAV_ACTIONS = new Set(['prev', 'next', 'first-page', 'last-page', 'prev-turn', 'next-turn', 'resume-reading', 'turn-first', 'turn-latest', 'skip-read', 'quick-load']);
    let turnIndexPanel = null;
    // 最近一次列出的楼（含隐藏楼）：回想里查某楼是否隐藏、往前追溯继承的 NSFW 场景用。
    let lastTurnList = [];
    // 各楼末尾回帖（楼层计划算出来的）；下一楼开头要接，按聊天 + 楼号 + 正文长度 + 回帖设置存。
    const forumTails = new Map();
    let generationStripRemount = false;
    // 对话框顶边的生成细线：手动 / 自动出图共用，代替原来常驻的「生图中」提示。
    const generationStrip = createGenerationStrip({
        timers: options.autoPlayTimers || globalThis,
        getDialog: () => (state.activeReader && state.activeReader.dom && state.activeReader.dom.dialog) || null,
    });
    const missedHint = createMissedHint({
        getDialog: () => (state.activeReader && state.activeReader.dom && state.activeReader.dom.dialog) || null,
        onRetry: () => runManualIllustration(),
    });
    // 数值系统提示条（v2 §6.4、§9.5）：开局引导、新角色生成数值、手动掷骰的掷骰键。
    const statsChip = createStatsChip({
        timers: options.autoPlayTimers || globalThis,
        getDialog: () => (state.activeReader && state.activeReader.dom && state.activeReader.dom.dialog) || null,
        getNotices: () => { try { return typeof options.statsNotices === 'function' ? options.statsNotices() : []; } catch (error) { return []; } },
        onAction: async (id, act) => {
            if (typeof options.statsNoticeAction !== 'function') return;
            let result = null;
            try { result = await options.statsNoticeAction(id, act); }
            catch (error) {
                try { console.warn('[IGS 数值提示条] 操作异常', id, act, error); } catch { /* */ }
                result = null;
            }
            if (result && result.ok === false && result.reason && result.reason !== 'stats-notice-gone' && result.reason !== 'request-stale') {
                try { console.warn('[IGS 数值提示条] 操作未完成', id, act, result.reason); } catch { /* */ }
            }
            if (result && result.openSettings) openSettings({ page: result.openSettings, tab: result.openSettings, mode: state.activeReader ? state.activeReader.mode : undefined });
            // 主角开局「自行填写」独立弹窗（不依赖人物状态页，未开启卡片战斗也可填）。
            if (result && result.openPanel === 'hero-manual-setup') {
                const current = state.activeReader;
                const overlay = current?.dom?.overlay;
                if (overlay && current.dom.heroManualModal && !anyPanelOpen(current.dom)) current.dom.heroManualModal.open(overlay);
            }
            // 手动建档逐角色询问「填写」（P8c）：仅在卡片战斗开启时打开人物状态面板。
            if (result && result.openPanel === 'build') {
                const current = state.activeReader;
                const overlay = current?.dom?.overlay;
                if (overlay && current.dom.combatDeckController && combatBattleOn(current.snapshot?.readerSettings?.combatExpansion) && !anyPanelOpen(current.dom)) {
                    ensureReaderFeatureStyle(overlay.ownerDocument, 'panels');
                    ensureReaderFeatureStyle(overlay.ownerDocument, 'combat-deck');
                    current.dom.combatDeckController.open(overlay, { build: result.name });
                }
            }
        },
    });
    // 新手引导：会话标记与当前步骤挂在宿主实例上，状态只存独立的 localStorage 键。
    const onboarding = createOnboardingController({
        getStorage: () => { try { return (options.global || globalThis).localStorage || null; } catch (_) { return null; } },
        openSettings: (tab) => openSettings({ tab, mode: state.activeReader ? state.activeReader.mode : undefined }),
        getSettingsController: () => (state.activeSettings ? state.activeSettings.controller : null),
        rerenderSettings: () => rerenderSettings(),
        getDocument: () => getRootDocument(options.global),
        getCurrentPage: () => (state.activeSettings ? currentSettingsPage(state.activeSettings) : ''),
        getLlmSettings: () => state.activeSettings?.draft?.bridge?.autoIllustration?.llm || null,
        applyPerformanceProfile: (answers) => {
            if (!state.activeSettings) return { ok: false, reason: 'settings-not-open' };
            const draft = state.activeSettings.draft;
            draft.readerSettings = draft.readerSettings || {};
            applyPerformanceProfile(draft.readerSettings, answers);
            applyProfileDetails(draft.readerSettings, answers);
            return { ok: true };
        },
    });

    const sourceCache = createReaderSourceCache({
        parse: (input) => buildIgsTextPayload(input.liveMessage, input.parseOptions),
    });
    const tableData = createReaderTableData(() => (options.global || globalThis).AutoCardUpdaterAPI || null);
    const preparedFloorKey = Symbol('reader-floor-preparation');
    const imageResourceCache = createImageResourceCache(options.global || globalThis, { limit: 96 });
    let mediaHostDisposed = false;
    const offMediaClear = options.media?.cache?.onClear(() => {
        state.activeReader?.assetLoadRequests?.clear();
        queueMicrotask(() => {
            if (mediaHostDisposed) return;
            if (state.activeReader) rerenderActiveReader();
            if (state.activeSettings && isAssetSettingsPage(state.activeSettings)) scheduleImageRefresh({ settings: true });
        });
    }) || (() => {});
    let moodAutoTimer = 0;
    let moodAutoRunning = false;
    let moodAutoAgain = false;
    let moodAutoDisposed = false;
    let moodAutoFloorSent = '';
    let moodAutoFloorWaiting = '';
    let embeddedStoryObserver = null;
    let embeddedStoryTimer = null;
    const streamObserver = createChatStreamObserver({
        global: options.global || globalThis,
        getDocument: () => resolveEmbeddedDocument(state.activeReader),
        onActivity: () => handleChatStreamActivity(),
        onStable: (settled) => handleChatStreamStable(settled),
        isUserFloor: (messageId) => isUserFloorId(messageId),
        onTimeout: () => {
            waitStage.showSlow();
        },
    });
    // 等待过场：五种阅读器模式共用黑屏 + 一句台词（回放角色说过的话 + 通用兜底）。
    // 回复写完后，没在玩就地换页；正在玩小游戏时先留在这一层，等玩家点「加载下一楼」。
    // 等待小游戏的惩罚 CG：写词出图沿用楼内 CG 的来源，成图原样存进 CG 库相册，小游戏只记照片 id。
    const waitStagePenalty = {
        status() {
            const service = options.illustrations;
            if (!service || typeof service.paintStandaloneCg !== 'function') return { ok: false, nsfw: false };
            return service.standaloneCgStatus();
        },
        async paint({ characters, outfits, nude, description, nsfw, caption, aspect } = {}) {
            const service = options.illustrations;
            if (!service || typeof service.paintStandaloneCg !== 'function') return { ok: false, error: '尚未启用生图服务' };
            const result = await service.paintStandaloneCg({ characters, outfits, nude, description, nsfw, aspect });
            if (!result || !result.ok) return { ok: false, error: (result && result.error) || 'CG 生成失败' };
            const album = options.cgGallery;
            let id = '';
            if (album && typeof album.keepPhoto === 'function') {
                const chatId = typeof options.getCurrentChatId === 'function' ? options.getCurrentChatId() : '';
                const saved = await Promise.resolve(album.keepPhoto({ dataUrl: result.dataUrl, chatId, caption })).catch(() => null);
                id = saved && saved.ok && saved.photo ? saved.photo.id : '';
            }
            return { ok: true, url: result.dataUrl, id, size: result.size, request: result.request, prompt: result.prompt };
        },
        async read(id) {
            const album = options.cgGallery;
            if (!id || !album || typeof album.readFull !== 'function') return { ok: false };
            const got = await Promise.resolve(album.readFull(cgEntryFromPhoto({ id }))).catch(() => null);
            return got && got.ok ? { ok: true, url: got.dataUrl } : { ok: false };
        },
    };
    // 麻将对手的打法：宿主只交出角色卡世界书里按名字命中的条目和一次副 API 文本请求，怎么问、怎么用由小游戏定。
    const waitStagePersona = {
        status() {
            if (typeof options.readCardWorldbook !== 'function' || typeof options.requestSecondaryText !== 'function') {
                return { ok: false, reason: 'unavailable' };
            }
            const via = moodAutoContext().llm.source === 'openai' ? 'secondary' : 'tavern';
            // 没单独配副 API 时走酒馆当前连接，正文还在写就别去抢。
            const current = state.activeReader;
            if (via === 'tavern' && current && current.streamPhase === 'streaming') return { ok: false, reason: 'busy', via };
            return { ok: true, via, chat: typeof options.getCurrentChatId === 'function' ? String(options.getCurrentChatId() || '') : '' };
        },
        async lore(names) {
            try {
                const list = await options.readCardWorldbook(Array.isArray(names) ? names : []);
                return { ok: true, list: Array.isArray(list) ? list : [] };
            } catch (error) {
                return { ok: false, list: [] };
            }
        },
        async ask({ system, user } = {}) {
            const status = waitStagePersona.status();
            if (!status.ok) return { ok: false, reason: status.reason };
            try {
                const raw = await options.requestSecondaryText({ system, user }, moodAutoContext().llm);
                const text = secondaryLlmText(raw);
                return text.trim() ? { ok: true, text } : { ok: false, reason: 'empty' };
            } catch (error) {
                return { ok: false, reason: 'failed', error: String(error && error.message || '') };
            }
        },
    };
    // 小游戏的图在显示时才读、读一张租一张：整卡几百张立绘一起读会挤爆图片缓存，排在后面的超时后被记成读不到。
    const WAIT_STAGE_IMAGE_TIMEOUT_MS = 90000;
    const waitStageImageWaiters = new Map();
    let waitStageLeases = null;
    function loadWaitStageImage(url) {
        const source = String(url || '').trim();
        if (!source || !isGeneratedAssetUrl(source)) return source;
        const id = generatedAssetIdOf(source);
        waitStageLeases ||= options.media?.cache ? createMediaLeaseScope(options.media.cache) : null;
        waitStageLeases?.use(`asset:${id}`);
        const service = options.generatedAssets;
        const stored = service?.imageAvailability?.(source);
        if (stored?.status === 'missing') return '';
        const ready = stored?.status === 'read-error' && typeof service.retryImageRead === 'function'
            ? String(service.retryImageRead(source) || '') : concreteReaderAssetUrl(source);
        if (ready) return ready;
        return new Promise((resolve) => {
            const g = options.global || globalThis;
            const waiters = waitStageImageWaiters.get(id) || new Set();
            waitStageImageWaiters.set(id, waiters);
            const waiter = (value) => {
                g.clearTimeout(timer);
                waiters.delete(waiter);
                if (!waiters.size) waitStageImageWaiters.delete(id);
                resolve(value);
            };
            waiter.source = source;
            const timer = g.setTimeout(() => waiter(''), WAIT_STAGE_IMAGE_TIMEOUT_MS);
            waiters.add(waiter);
        });
    }
    function settleWaitStageImage(detail) {
        const waiters = detail && detail.imageId ? waitStageImageWaiters.get(detail.imageId) : null;
        if (!waiters) return;
        for (const waiter of [...waiters]) {
            if (detail.reason === 'image-lost') { waiter(''); continue; }
            if (detail.reason !== 'image-loaded') continue;
            const value = concreteReaderAssetUrl(waiter.source);
            if (value) waiter(value);
        }
    }
    function releaseWaitStageImages() {
        waitStageLeases?.releaseAll();
    }
    const activeStoryImages = new Set();
    const waitCgService = options.waitCgService || createWaitCgService({
        store: createIndexedDbWaitCgStore(options.global || globalThis),
        getBackend: () => options.imageEditBackend || null,
        getUnifiedSettings: () => resolveBridgeConfigSnapshot({ mode: state.activeReader?.mode }),
        requestSecondaryText: options.requestSecondaryText,
        isStoryBusy: () => activeStoryImages.size > 0,
        random: options.random,
    });
    let waitCgToken = 0;
    let lastWaitCgId = '';
    let waitCgRecentLines = [];

    function waitCgCardKey() {
        const ctx = getSillyTavernContext(options.global || globalThis);
        return resolveAssetScope(ctx).key || 'global';
    }

    function waitCgContextOf(current) {
        const ctx = getSillyTavernContext(options.global || globalThis);
        const liveUnified = resolveBridgeConfigSnapshot({ mode: current && current.mode }) || {};
        const snap = current && current.snapshot && current.snapshot.readerSettings;
        const liveWait = liveUnified.readerSettings && liveUnified.readerSettings.waitStage;
        const waitSettings = normalizeWaitStageSettings(liveWait || (snap && snap.waitStage));
        const rawSceneAssets = (liveUnified.bridge || {}).sceneAssets || {};
        const sceneAssets = (snap && snap._sceneAssets)
            || sceneAssetsForContext(rawSceneAssets, ctx)
            || {};
        const presentNames = [];
        const currentOutfits = {};
        const directives = current && current.payload && Array.isArray(current.payload.sceneDirectives)
            ? current.payload.sceneDirectives
            : [];
        for (let i = directives.length - 1; i >= 0; i -= 1) {
            const item = directives[i];
            const name = String((item && item.character) || '').trim();
            if (name && !presentNames.includes(name)) presentNames.push(name);
            const outfit = String((item && item.outfit) || '').trim();
            if (name && outfit && !Object.prototype.hasOwnProperty.call(currentOutfits, name)) {
                currentOutfits[name] = outfit;
            }
        }
        return {
            cardKey: waitCgCardKey(),
            settings: waitSettings,
            sceneAssets,
            presentNames,
            currentOutfits,
            userName: String((ctx && ctx.name1) || '').trim(),
            recentLines: waitCgRecentLines,
        };
    }

    async function runWaitCgGeneration(current, { force = false } = {}) {
        if (!current || !waitStage.isOpen() || waitStage.isPlaying()) return;
        const token = waitCgToken;
        const ctx = waitCgContextOf(current);
        if (!ctx.settings.cgEnabled) return;
        const rawSize = String((resolveBridgeConfigSnapshot({ mode: current && current.mode }).bridge?.autoIllustration?.assets?.waitCgSize) || '').trim();
        const sizeMatch = rawSize.replace(/[×*X]/g, 'x').match(/^(\d{2,4})x(\d{2,4})$/);
        const aspectRatio = sizeMatch ? `${sizeMatch[1]}/${sizeMatch[2]}` : '1216/832';
        waitStage.setWaitCgState({ busy: true, aspectRatio });
        const result = await waitCgService.generate({
            cardKey: ctx.cardKey,
            sceneAssets: ctx.sceneAssets,
            presentNames: ctx.presentNames,
            currentOutfits: ctx.currentOutfits,
            userName: ctx.userName,
            recentLines: ctx.recentLines,
            castMode: ctx.settings.cgCastMode,
            promptMode: ctx.settings.cgPromptMode,
            maxCount: ctx.settings.cgMaxCount,
            force,
        });
        if (token !== waitCgToken || state.activeReader !== current || !waitStage.isOpen()) return;
        if (result && result.ok && result.record) {
            const items = await waitCgService.list(ctx.cardKey);
            if (token !== waitCgToken || state.activeReader !== current || !waitStage.isOpen()) return;
            lastWaitCgId = result.record.id;
            waitStage.setWaitCgState({ items, currentId: result.record.id, busy: false, isNew: true });
        } else {
            waitStage.setWaitCgState({ busy: false });
        }
    }

    async function prepareWaitCgForWait(current, { allowGenerate = true } = {}) {
        if (!current || !waitStage.isOpen() || waitStage.isPlaying()) return;
        const ctx = waitCgContextOf(current);
        if (!ctx.settings.cgEnabled) return;
        const token = ++waitCgToken;
        const items = await waitCgService.list(ctx.cardKey);
        if (token !== waitCgToken || state.activeReader !== current || !waitStage.isOpen()) return;
        if (items.length) {
            const pool = items.length > 1 ? items.filter((item) => item.id !== lastWaitCgId) : items;
            const pick = pool[Math.floor((options.random || Math.random)() * pool.length)] || items[0];
            lastWaitCgId = pick.id;
            waitStage.setWaitCgState({ items, currentId: pick.id, busy: false, isNew: false });
        }
        if (!allowGenerate) return;
        const waitCount = waitCgService.bumpWaitCount(ctx.cardKey);
        if (waitCgService.shouldGenerate({
            frequency: ctx.settings.cgFrequency,
            waitCount,
            galleryCount: items.length,
            maxCount: ctx.settings.cgMaxCount,
            force: false,
        })) {
            void runWaitCgGeneration(current, { force: false });
        }
    }

    const waitStage = createWaitStageRuntime({
        gamePointsRounds: options.gamePointsRounds,
        mahjongPointsRounds: options.mahjongPointsRounds,
        getPointsMessageId: () => currentTurnMessageId(state.activeReader || {}),
        penalty: waitStagePenalty,
        persona: waitStagePersona,
        loadImage: (url) => loadWaitStageImage(url),
        releaseImages: () => releaseWaitStageImages(),
        audio: { context: () => audioBusContext(), input: () => busInput('sfx'), resume: () => resumeAudioBus() },
        getDoc: () => resolveEmbeddedDocument(state.activeReader),
        onVoice: (line) => playWaitStageVoice(line),
        onExitReady: () => finishPendingWaitExit(),
        onDismiss: () => {
            streamObserver.cancelPending();
            exitEmbeddedLoading();
        },
        onClose: () => closeReader(),
        onSettings: () => openSettings({ mode: state.activeReader?.mode }),
        onDirectory: (root) => openTurnIndex(undefined, { host: root.parentNode, fromWait: !waitStage.isPlaying() }),
        onCgRedraw: () => {
            const current = state.activeReader;
            if (current && waitStage.isOpen()) void runWaitCgGeneration(current, { force: true });
        },
        onCgToggleFavorite: async (item) => {
            if (!item || !item.id) return;
            await waitCgService.toggleFavorite(item.id, !item.favorite);
            if (!waitStage.isOpen()) return;
            const items = await waitCgService.list(waitCgCardKey());
            if (waitStage.isOpen()) waitStage.setWaitCgState({ items, currentId: item.id });
        },
        onCgRemove: async (item) => {
            if (!item || !item.id) return;
            await waitCgService.remove(item.id);
            if (!waitStage.isOpen()) return;
            const items = await waitCgService.list(waitCgCardKey());
            if (waitStage.isOpen()) waitStage.setWaitCgState({ items, currentId: items[0] ? items[0].id : '', isNew: false });
        },
        onCgAbort: () => {
            waitCgToken += 1;
            waitCgService.abortPending();
        },
    });
    let pendingReplyMessage = null;
    const ttsFloorPreloader = createTtsFloorPreloader({
        onFloorReady: options.onTtsFloorReady,
        onInvalidated: options.onTtsFloorInvalidated,
        prepare: floor => {
            const unified = resolveRenderConfig(state.activeReader?.mode);
            const readerSettings = normalizeReaderSettingsCached(unified.readerSettings, unified.bridge.vnTheme);
            attachBridgeReaderExtras(readerSettings, unified.bridge);
            const tts = normalizeTtsSettings(readerSettings.tts);
            if (!tts.enabled || !tts.api.prefetchFloor || (tts.provider !== 'api' && !tts.narratorApi.enabled)) return null;
            const userName = String(getSillyTavernContext(options.global || globalThis)?.name1 || '');
            return { readerSettings, userName, prepared: prepareTtsFloorPlan(floor, readerSettings, {
                sourceFilter: unified.bridge.sourceFilter, virtualRegex: unified.bridge.virtualRegex, userName, readFloor: options.readTtsFloor,
            }) };
        },
    });
    // 小游戏脚本可能比阅读器晚装上：装上或卸掉都要重排一次工具栏里的「小游戏」。
    const offWaitGamePack = subscribeWaitStageGamePack((pack) => {
        const current = state.activeReader;
        if (!pack && waitStage.isPlaying()) waitStage.close();
        if (current) applyToolbarState(current.dom && current.dom.overlay, current);
    });
    // 物品图到达后重绘阅读器：演出占位与背包格位据此替换为生图。
    const offItemImageUpdatedRaw = typeof options.onItemImageUpdated === 'function'
        // 物品图可能一批连着到，和生图一样按窗口合并成一次重绘。
        ? options.onItemImageUpdated(() => { if (state.activeReader) scheduleImageRefresh({ reader: true }); })
        : null;
    const offItemImageUpdated = typeof offItemImageUpdatedRaw === 'function' ? offItemImageUpdatedRaw : () => {};
    // 战斗成长数据更新后重绘阅读器（成长提示、检定徽章据此刷新）；销毁时必须退订。
    const offCombatGrowthRaw = typeof options.onCombatGrowthUpdated === 'function'
        ? options.onCombatGrowthUpdated(() => { if (state.activeReader) scheduleImageRefresh({ reader: true }); })
        : null;
    const offCombatGrowth = typeof offCombatGrowthRaw === 'function' ? offCombatGrowthRaw : () => {};
    // 下面几项被 return host 之后的函数引用，必须声明在 return 之前，否则压缩时会被当作死代码删掉。
    const itemEventsShown = new Set();
    const ROMANCE_MEMORY_KEYS = 'igs-romance-memory-keys';
    const ROMANCE_MEMORY_KEYS_LIMIT = 300;
    const ALBUM_WALL_GAP_MS = 60000;
    const albumWall = { chatId: '', stamp: '', url: '', at: 0, busy: false };
    // 生图从 IndexedDB 一张张异步补回，每张都会发 image-loaded。按窗口合并成一次重绘，
    // 否则 N 张图触发 N 次整页重绘、每次又带上已到的全部 dataUrl，开销随张数平方增长。
    const IMAGE_REFRESH_BATCH_MS = 120;
    let imageRefreshTimer = 0;
    let floorAssetPlan = { key: '', reader: null, urls: [] };
    let readerImageRefreshPending = false;
    let settingsImageRefreshPending = false;
    // 设置面板全屏盖住阅读器时不重绘后面的舞台，记一笔，关面板时补一次。
    let readerStaleBehindSettings = false;
    function flushDeferredImageRefresh() {
        if (settingsImageRefreshPending && !imageRefreshTimer) scheduleImageRefresh();
    }
    function scheduleImageRefresh({ reader = false, settings = false } = {}) {
        if (reader) readerImageRefreshPending = true;
        if (settings) settingsImageRefreshPending = true;
        if (imageRefreshTimer) return;
        const g = options.global || globalThis;
        const schedule = typeof g.setTimeout === 'function' ? g.setTimeout.bind(g) : setTimeout;
        imageRefreshTimer = schedule(() => {
            imageRefreshTimer = 0;
            const doReader = readerImageRefreshPending;
            const doSettings = settingsImageRefreshPending;
            readerImageRefreshPending = false;
            settingsImageRefreshPending = false;
            if (doReader && state.activeReader) {
                if (waitStage.isOpen()) void refreshWaitStageModel(state.activeReader);
                else if (state.activeSettings) readerStaleBehindSettings = true;
                else rerenderActiveReader();
            }
            if (doSettings && state.activeSettings && isAssetSettingsPage(state.activeSettings)) {
                // 交互中先搁着，松手或菜单收起时由 flushDeferredImageRefresh 补刷。
                if (settingsInteracting()) settingsImageRefreshPending = true;
                else rerenderSettings();
            }
        }, IMAGE_REFRESH_BATCH_MS);
    }
    const offGeneratedAssetUpdated = typeof options.onGeneratedAssetUpdated === 'function'
        ? options.onGeneratedAssetUpdated((detail) => {
            settleWaitStageImage(detail);
            sourceCache.visitPrepared(floor => floor.assets?.invalidate(detail));
            const settings = state.activeSettings;
            const imageLost = Boolean(detail && detail.reason === 'image-lost');
            // 图本体读空和读回都合并重绘；只使这张图相关的匹配失效。
            const imageLoaded = imageLost || Boolean(detail && detail.reason === 'image-loaded');
            if (state.activeReader) {
                if (imageLoaded && !imageLost) warmActiveFloorImages(null, detail.imageId);
                if (settings) readerStaleBehindSettings = true;
                if (imageLoaded) {
                    if (waitStage.isOpen() || !settings) scheduleImageRefresh({ reader: true });
                // 生成完成 / 状态变化也合并重绘：批量出图、整批读回时一张一次整页重渲染太费。
                } else if (!settings) scheduleImageRefresh({ reader: true });
            }
            if (!settings) return;
            if (imageLoaded) {
                if (isAssetSettingsPage(settings)) scheduleImageRefresh({ settings: true });
                return;
            }
            if (['review', 'scene-review'].includes(currentSettingsPage(settings))) rerenderSettings();
        })
        : () => {};
    const offSettingsUpdated = typeof options.onSettingsUpdated === 'function'
        ? options.onSettingsUpdated(() => {
            renderConfigCache = null;
            ttsFloorPreloader.refresh();
            floorAssetPlan = { key: '', reader: null, urls: [] };
            if (!state.activeReader) return;
            if (state.activeSettings) readerStaleBehindSettings = true;
            else if (state.activeReader) scheduleImageRefresh({ reader: true });
        })
        : () => {};
    // 日志更新时只替换列表 DOM，不整页重渲染，避免打断正在输入的设置项。
    const offImageJobLog = options.imageJobLog && typeof options.imageJobLog.onChange === 'function'
        ? options.imageJobLog.onChange(() => {
            const current = state.activeSettings;
            if (!current || currentSettingsPage(current) !== 'logs') return;
            const list = current.dom && current.dom.root && current.dom.root.querySelector
                ? current.dom.root.querySelector('[data-image-log-list]') : null;
            if (list) list.innerHTML = renderImageJobLogList();
            else rerenderSettings();
        })
        : () => {};
    const offLlmCallLog = options.llmCallLog && typeof options.llmCallLog.onChange === 'function'
        ? options.llmCallLog.onChange(() => {
            const current = state.activeSettings;
            if (!current || currentSettingsPage(current) !== 'logs') return;
            const list = current.dom && current.dom.root && current.dom.root.querySelector
                ? current.dom.root.querySelector('[data-llm-log-list]') : null;
            if (list) list.innerHTML = renderLlmCallLogList();
            else rerenderSettings();
        })
        : () => {};
    // DLC 中途登记 / 注销：重绘当前阅读器与设置页（皮肤样式、下拉、演出开关），同一轮里多次登记只重绘一次。
    let dlcRerenderQueued = false;
    const onDlcChange = () => {
        sourceCache.invalidate();
        if (dlcRerenderQueued) return;
        dlcRerenderQueued = true;
        Promise.resolve().then(() => {
            dlcRerenderQueued = false;
            try {
                if (state.activeReader) rerenderActiveReader();
                if (state.activeSettings) rerenderSettings();
            } catch (error) { /* 重绘失败不影响登记，下一次翻页照常生效 */ }
        });
    };
    const offDlcSkins = onDlcSkinsChange(onDlcChange);
    const offDlcFx = onDlcFxChange(onDlcChange);
    const offIllustrationUpdated = typeof options.onIllustrationUpdated === 'function'
        ? options.onIllustrationUpdated((payload) => {
            const current = state.activeReader;
            if (!current || !payload) return;
            const messageId = Number(payload.messageId);
            const contentId = current.payload && current.payload.messageId != null
                ? current.payload.messageId : current.contentMessageId;
            if (contentId == null || Number(contentId) !== messageId) return;
            const floor = typeof options.getIllustrationSource === 'function'
                ? options.getIllustrationSource(messageId)
                : null;
            if (!floor || floor.chatId !== payload.chatId || floor.swipeId !== payload.swipeId) return;
            if (current.illustrationIdentity && (current.illustrationIdentity.chatId !== floor.chatId
                || current.illustrationIdentity.swipeId !== floor.swipeId)) return;
            const previous = current.payload.message;
            current.payload.raw = floor.text;
            current.payload.message = previous && typeof previous === 'object'
                ? { ...previous, text: floor.text, raw: floor.text }
                : floor.text;
            current.payload.formattedText = null;
            current.payload.textSegments = null;
            current.payload.sceneDirectives = null;
            rerenderActiveReader();
            scheduleEmbeddedStoryHide();
        })
        : () => {};
    const offIllustrationProgress = typeof options.onIllustrationProgress === 'function'
        ? options.onIllustrationProgress((payload) => showIllustrationProgress(payload))
        : () => {};
    const offImageActivity = typeof options.onImageActivity === 'function'
        ? options.onImageActivity((event) => {
            if (event && event.id && event.kind !== 'waitCg') {
                if (event.type === 'start') activeStoryImages.add(event.id);
                else if (event.type === 'end') activeStoryImages.delete(event.id);
            }
            generationStrip.activity(event);
        })
        : () => {};

    const ankeStore = createAnkeStore({
        getContext: () => getSillyTavernContext(options.global || globalThis),
        getChatId: currentChatIdText,
    });
    const forumRegistry = createForumRegistry({
        getContext: () => getSillyTavernContext(options.global || globalThis),
        getChatId: currentChatIdText,
    });

    const {
        settingsInteracting, openSettings, syncSettingsStagePause, rerenderSettings, closeSettings,
        persistSettingsDraft, reportSettingsFailure, renderImageJobLogList, renderLlmCallLogList, withCharacterDnaDraftSync,
    } = createSettingsHost({
        flushDeferredImageRefresh, normalizeUnifiedSettings, onboarding, openCgGallery, options, pageModal,
        playReaderUiSfx, rerenderActiveReader, resolveBridgeConfigSnapshot, scheduleMoodAutoClassify, sourceCache,
        state, openLive2dManager, forumRegistry,
        invalidateFloorAssetPlan() { floorAssetPlan.key = ''; },
        takeReaderStaleBehindSettings() {
            const stale = readerStaleBehindSettings;
            readerStaleBehindSettings = false;
            return stale;
        },
    });

    const recoveryNotice = createRecoveryNotice({
        global: options.global || globalThis,
        getDocument: () => getRootDocument(options.global),
        getTheme: readSettingsTheme,
        openSettings,
    });

    const host = {
        openReader,
        replaceReader,
        openSettings,
        withCharacterDnaDraftSync,
        syncStoryOutfitDraft(before, next) {
            const draft = state.activeSettings?.draft.bridge;
            if (!draft) return;
            draft.sceneAssets = applyOperationEdits(before, next, draft.sceneAssets);
            rerenderSettings();
        },
        closeReader,
        closeSettings,
        getState,
        destroy,
        // 生图服务的进度 / 结果：阅读器开着时进生成细线，返回 true；没开返回 false，由调用方退回酒馆 toastr。
        showImageNotice(level, message) {
            if (!state.activeReader || !generationStrip.getDialogReady()) return false;
            imageNotice(level, message);
            return true;
        },
        // 数值系统：提示条有变化时重画；检定掷骰卡（v2 §9.1）。阅读器没开时不补播。
        syncStatsNotices() {
            if (state.activeReader) statsChip.sync();
        },
        playStatsCheck(detail) {
            return playOptionResultFx({ ok: true, detail }, { force: true });
        },
        // 数值结算反馈（好感飘字、成长、关系阶段）：状态栏关着时直接丢弃，开着时用现有飘字样式；阅读器没开不补播。
        playStatsFeedback(fx) {
            const current = state.activeReader;
            const snapshot = current && current.snapshot;
            const overlay = current && current.dom && current.dom.overlay;
            const readerSettings = snapshot && snapshot.readerSettings;
            if (!overlay || !readerSettings) return false;
            const hud = snapshot.content && snapshot.content.statusHud;
            return playStatsFeedbackWithHud(overlay, fx, { readerSettings, speaker: hud && hud.character, reducedMotion: prefersReducedMotion() }).played > 0;
        },
        // 对外通知卡（IGS.api.notify.show）：阅读器没开直接返回，不排队、不补播。
        playExternalNotify(message) {
            const current = state.activeReader;
            const snapshot = current && current.snapshot;
            const overlay = current && current.dom && current.dom.overlay;
            const readerSettings = snapshot && snapshot.readerSettings;
            if (!overlay || !readerSettings) return { played: 0, reason: 'reader-closed' };
            return playExternalNotify(overlay, message, { readerSettings, reducedMotion: prefersReducedMotion() });
        },
        getReaderSnapshotContract() {
            return {
                selectors: Array.from(ORIGINAL_READER_REQUIRED_SELECTORS),
                styleContract: { ...ORIGINAL_READER_STYLE_CONTRACT },
            };
        },
        getSettingsSnapshotContract() {
            return {
                selectors: Array.from(SETTINGS_PANEL_REQUIRED_SELECTORS),
                tabs: SETTINGS_CATEGORIES.map(([id, label]) => ({
                    id,
                    label,
                    requiredPaths: Array.from((SETTINGS_PANEL_TAB_CONTRACT[id] || {}).requiredPaths || []),
                    requiredActions: Array.from((SETTINGS_PANEL_TAB_CONTRACT[id] || {}).requiredActions || []),
                })),
            };
        },
    };

    // 角色、场景两个分类的页面里有缩略图：图片到了要刷新它们。
    function isAssetSettingsPage(settings) {
        const category = categoryOfPage(currentSettingsPage(settings));
        return category === 'chars' || category === 'scenes';
    }

    // 翻页配置缓存（见 resolveRenderConfig）；闭包变量必须写在 return 之前。
    let renderConfigCache = null;
    const reviewRecoveries = new Map();
    const readerRecoveryController = new AbortController();
    // 正文出现衣柜没有的新衣服：排队到本楼最后一页，和新素材入库同一个面板里问。
    const pendingOutfitAsks = [];
    const storyOutfits = options.storyOutfits || (options.generatedAssets?.writeWardrobePrompt && (options.global || globalThis).localStorage
        ? createStoryOutfitService({
            storage: (options.global || globalThis).localStorage,
            assets: options.generatedAssets,
            getContext: storyOutfitContext,
            commit: commitStoryOutfit,
            onAutoResult(row, result) {
                if (result?.saved) {
                    for (let i = pendingOutfitAsks.length - 1; i >= 0; i--)
                        if (pendingOutfitAsks[i].character === row.character && pendingOutfitAsks[i].word === row.word)
                            pendingOutfitAsks.splice(i, 1);
                    if (state.activeReader) rerenderActiveReader();
                }
            },
            onChanged() {
                const current = state.activeReader;
                if (current) syncAssetReviewAfterRender(current, current.snapshot);
            },
        }) : null);
    const offStoryOutfits = options.storyOutfits?.subscribe?.(() => {
        const current = state.activeReader;
        if (current) syncAssetReviewAfterRender(current, current.snapshot);
    }) || (() => {});
    // 等待巡检计时器（startReplyWatchdog 用）；必须在 return 之前声明。
    let replyWatchdog = null;
    return host;

    function openReader(payload = {}, openOptions = {}) {
        // 开着时重开（切轮、报错后重建）带上没发出去的草稿；关掉再开是新输入框。
        const draft = state.activeReader ? String(state.activeReader.inputValue || '') : '';
        const prevInput = state.activeReader && state.activeReader.dom && state.activeReader.dom.input;
        const draftFocused = Boolean(prevInput && prevInput.ownerDocument && prevInput.ownerDocument.activeElement === prevInput);
        closeReader({ keepFullscreen: true });
        payload = cloneReaderPayload(payload);
        unparkAudioBus();
        const nextMode = normalizeReaderMode(
            firstDefined(
                openOptions.mode,
                payload.mode,
                payload.viewerMode,
                payload.readerMode,
            ),
            resolveBridgeConfigSnapshot({ mode: openOptions.mode }).bridge,
        );
        const unified = resolveRenderConfig(nextMode);
        const readerSettings = normalizeReaderSettingsCached(unified.readerSettings, unified.bridge.vnTheme);
        attachBridgeReaderExtras(readerSettings, unified.bridge);
        const snapshot = buildReaderSnapshot(
            payload,
            nextMode,
            readerSettings,
            payload.startAtEnd === true ? Number.MAX_SAFE_INTEGER : 0,
        );
        if (!snapshot.content.segments.length) {
            return { ok: false, reason: 'no-readable-text' };
        }
        const controller = createReaderController();
        const domState = mountReaderDom(snapshot, controller, payload);

        state.activeReader = {
            illustrationIdentity: readIllustrationIdentity(snapshot.messageId),
            payload,
            mode: nextMode,
            index: snapshot.content.currentIndex,
            mountMessageId: snapshot.messageId,
            contentMessageId: snapshot.messageId,
            turnOffset: Math.max(0, Number(firstDefined(openOptions.turnOffset, payload.turnOffset, 0)) || 0),
            streamPhase: 'idle',
            mountBaselineRaw: getMessagePrimaryText(payload.message && (payload.message.raw || payload.message) || payload.raw || ''),
            mountBaselineVisible: String(payload.visibleText || ''),
            inputValue: draft,
            hidden: false,
            dragSuppressClick: false,
            toolbarCollapsed: true,
            lastAction: '',
            toastMessage: '',
            snapshot,
            // 人物状态入口（P8c）：只开数值系统、本聊天为手动建档时也显示，面板只有建档页。
            buildEntry: () => { try { return typeof options.statsBuildEntry === 'function' && options.statsBuildEntry() === true; } catch (error) { return false; } },
            combatResumable: () => Boolean(unfinishedCombatState(typeof options.getCombatSession === 'function' ? options.getCombatSession() : null)),
            controller,
            dom: domState,
            floatingState: {
                dragged: false,
                left: null,
                top: null,
            },
            runtime: null,
            toastTimer: null,
            imagePollToken: 0,
            assetLoadRequests: new Map(),
        };
        const current = state.activeReader;
        current.progressArmed = progressRuntime.navigating;
        // 重来待办先取：分支会带着原聊天的阅读进度元数据，先按截断后的进度覆盖，再跳过元数据合并。
        arriveAtRewind(current);
        pullProgressFromMetadata();
        current.titleGate = openOptions.skipTitle !== true && payload.skipTitle !== true && shouldGateTitleScreen({
            readerSettings,
            messageId: snapshot.messageId,
            index: snapshot.content.currentIndex,
            startAtEnd: payload.startAtEnd === true,
        }) ? createTitleGate({ coverTurn: nextTitleCoverTurn((options.global || globalThis).localStorage) }) : null;
        if (current.titleGate) void resolveTitleHasLater(current);
        current.autoPlayer = createReaderAutoPlay({
            timers: options.autoPlayTimers || globalThis,
            read: () => {
                const overlay = current.dom?.overlay;
                const chat = current.snapshot.content.textType === 'chat' ? getChatRevealState(overlay) : null;
                const chatUnfinished = Boolean(chat && chat.revealed < chat.total);
                return {
                    closed: state.activeReader !== current,
                    page: `${current.snapshot.messageId}:${current.index}:${chat?.revealed || 0}`,
                    blocked: current.hidden || current.streamPhase !== 'idle' || current.spriteEditMode || isLogEditing(overlay) || isChatEditing(overlay)
                        || Boolean(current.titleGate)
                        || Boolean(state.activeSettings) || isStagePaused(overlay)
                        || Boolean(overlay?.ownerDocument?.hidden)
                        || Boolean(overlay?.classList?.contains('igs-options-visible')),
                    // 台词朗读没念完也算忙，念完再翻页。
                    busy: current.dom?.text?.dataset?.igsTypewriter === 'running' || isTtsSpeaking() || Boolean(current.logReader?.running)
                        || Boolean(chatUnfinished && chat.pending),
                    last: isReaderLastPage(current.snapshot) && !chatUnfinished,
                };
            },
            advance: () => handleReaderAction('next'),
            sync: (autoPlay) => {
                current.autoPlay = autoPlay;
                applyToolbarState(current.dom?.overlay, current);
            },
        });
        current.autoPlay = current.autoPlayer.getState();
        updateMountedReader(snapshot);
        // 正打着字被重开：焦点也接回新输入框，后续按键不会落到翻页快捷键上。
        if (draftFocused && current.dom && current.dom.input && typeof current.dom.input.focus === 'function') {
            current.dom.input.focus();
        }
        startReaderImagePolling(state.activeReader);
        if (!progressRuntime.navigating) void offerResume(current);
        if (domState && domState.overlay) {
            state.activeReader.stopStagePause = watchStagePause(domState.overlay, { offscreen: isEmbeddedReaderMode(nextMode), root: domState.root });
            scheduleFontGuard(domState.overlay);
        }
        syncSettingsStagePause();
        syncStatusHudSubscription();
        if (isEmbeddedReaderMode(nextMode)) {
            streamObserver.start();
            startEmbeddedStoryWatch();
        } else {
            stopEmbeddedStoryWatch();
            if (followsHostReply(nextMode)) streamObserver.start();
            else streamObserver.stop();
        }

        if (domState && domState.overlay) onboarding.syncInvite(domState.overlay);
        return withLazySnapshot({
            ok: true,
            mode: nextMode,
            readerMode: nextMode,
            snapshot: lazySnapshotCopy(snapshot),
            domMounted: Boolean(domState),
            controller,
        });
    }

    // 已打开阅读器时原地替换阅读源：复用同一 reader root、controller 与事件绑定，
    // 不 closeReader→openReader 重建，避免内嵌轮次切换和流式完成时反复重建 DOM。
    function replaceReader(payload = {}, replaceOptions = {}) {
        const current = state.activeReader;
        if (!current) return openReader(payload, replaceOptions);
        payload = cloneReaderPayload(payload);
        const mode = normalizeReaderMode(current.mode, resolveBridgeConfigSnapshot({ mode: current.mode }).bridge);
        const merged = applyReaderPayloadToState(current, mode, { payload, index: 0 });
        if (!merged.content.segments.length) return { ok: false, reason: 'no-readable-text' };
        current.contentMessageId = payload.messageId != null ? payload.messageId : current.contentMessageId;
        current.illustrationIdentity = readIllustrationIdentity(current.contentMessageId);
        if (replaceOptions.turnOffset != null) current.turnOffset = Math.max(0, Number(replaceOptions.turnOffset) || 0);
        current.payload = payload;
        if (current.turnOffset === 0 || payload.messageId === current.mountMessageId) {
            current.mountBaselineRaw = getMessagePrimaryText(payload.message && (payload.message.raw || payload.message) || payload.raw || '');
            current.mountBaselineVisible = String(payload.visibleText || '');
        }
        current.index = 0;
        // 输入框里没发出去的草稿留着：出图写回、回复失败都会走这里原地换源。
        current.awaitingReply = false;
        current.mountMessageId = replaceOptions.mountMessageId != null ? replaceOptions.mountMessageId : current.mountMessageId;
        current.mode = mode;
        current.snapshot = merged;
        if (current.titleGate && Number(current.contentMessageId) !== 0) dropTitleGate(current);
        updateMountedReader(merged);
        exitEmbeddedLoading();
        if ((isEmbeddedReaderMode(mode) || followsHostReply(mode)) && current.turnOffset === 0) startReaderImagePolling(current);
        return withLazySnapshot({
            ok: true,
            mode,
            readerMode: mode,
            snapshot: lazySnapshotCopy(merged),
            domMounted: Boolean(current.dom),
            controller: current.controller,
            replaced: true,
        });
    }

    // 物品演出：账本补上物品表变动的获得 / 失去，标出初次获得，并给正文点亮备好已知物品名。
    function decorateItemFx(pageFx, payload, segments, index, prepared, readerSettings) {
        const ledger = options.itemLedger;
        const itemFx = normalizeItemFxSettings(readerSettings && readerSettings.itemFx);
        if (!ledger || !itemFx.enabled || !pageFx || !Array.isArray(pageFx.items)) return;
        const messageId = Number(firstDefined(payload.messageId, payload.message && payload.message.id, null));
        if (!Number.isInteger(messageId)) return;
        const identity = state.activeReader && Number(state.activeReader.payload.messageId) === messageId && state.activeReader.illustrationIdentity
            ? state.activeReader.illustrationIdentity : readIllustrationIdentity(messageId);
        const chatId = identity && identity.chatId;
        if (!chatId) return;
        const identityKey = `${chatId}|${messageId}|${identity.swipeId}`;
        if (prepared.ledgerTagKey !== identityKey) {
            ledger.noteTagItems(chatId, prepared.tagItems, messageId);
            prepared.ledgerTagKey = identityKey;
        }
        mergeItemEvents(pageFx, {
            events: ledger.eventsFor(chatId, messageId, identity.swipeId),
            segments,
            index,
            tagNames: prepared.tagNames,
            pageFor: prepared.itemPageFor,
            shown: itemEventsShown,
            floorKey: `${chatId}|${messageId}|${Number(identity.swipeId) || 0}`,
        });
        for (const item of pageFx.items) if (item.action === 'gain') item.first = ledger.isFirst(chatId, item.name, messageId);
        if (itemFx.mention) pageFx.itemMentions = ledger.knownItems(chatId);
    }

    // 成长演出：只读 combat-services 缓存的已入库成长事件与待生成项，按「楼层 + swipe + 本页标签」挑出本页条目。
    // 扩展关闭、缓存不属于当前聊天或尚未刷新时不出演出，不当作没有成长。
    function decorateGrowthFx(pageFx, payload, index, prepared, readerSettings) {
        if (!pageFx || !normalizeCombatExpansionSettings(readerSettings && readerSettings.combatExpansion).enabled) return;
        const growth = typeof options.getCombatGrowth === 'function' ? options.getCombatGrowth() : null;
        if (!growth || growth.ok !== true) return;
        const messageId = Number(firstDefined(payload.messageId, payload.message && payload.message.id, null));
        if (!Number.isInteger(messageId)) return;
        const identity = state.activeReader && Number(state.activeReader.payload.messageId) === messageId && state.activeReader.illustrationIdentity
            ? state.activeReader.illustrationIdentity : readIllustrationIdentity(messageId);
        if (!identity || !identity.chatId || identity.chatId !== growth.chatId) return;
        if (!prepared.growthPages) prepared.growthPages = growthTagsByPage(prepared.source, (prepared.pages || []).map((p) => p.fxOffset));
        const keys = prepared.growthPages[index];
        if (!keys || !keys.size) return;
        const swipeId = Number(identity.swipeId) || 0;
        const plan = planGrowthFx({ growth: growth.growth, pending: growth.pending, messageId, swipeId, keys,
            identity: { chatId: identity.chatId, messageId, swipeId, page: index } });
        if (plan.items.length) pageFx.growth = plan;
    }

    // 正文 d20 判定徽记（v3 §3.9、合并计划 P3）：以本楼排版原文复算（下标与页偏移同源），按页归位；复算不可用时不出徽记，不当作没有判定。
    // 战斗扩展与数值系统各自决定是否复算（都未启用时复算口返回 null），这里不再只看战斗开关。
    // 复算结果按「成长缓存对象 + 原文」缓存在 prepared 上，属性刷新后自然重算。
    function decorateCheckBadges(pageFx, payload, index, prepared, readerSettings) {
        if (!pageFx) return;
        if (typeof options.getCombatCheckReplay !== 'function' || !/\[igs-check:/.test(String(prepared.source || ''))) return;
        const messageId = Number(firstDefined(payload.messageId, payload.message && payload.message.id, null));
        if (!Number.isInteger(messageId)) return;
        const identity = state.activeReader && Number(state.activeReader.payload.messageId) === messageId && state.activeReader.illustrationIdentity
            ? state.activeReader.illustrationIdentity : readIllustrationIdentity(messageId);
        if (!identity || !identity.chatId) return;
        const growth = typeof options.getCombatGrowth === 'function' ? options.getCombatGrowth() : null;
        if (prepared.checkGrowth !== growth || prepared.checkMessageId !== messageId) {
            let replay = null;
            try { replay = options.getCombatCheckReplay(messageId, prepared.source); } catch (error) { replay = null; }
            prepared.checkGrowth = growth;
            prepared.checkMessageId = messageId;
            prepared.checkPages = replay && replay.ok === true && replay.chatId === identity.chatId
                ? checksByPage(replay.results, (prepared.pages || []).map((p) => p.fxOffset)) : null;
        }
        const items = prepared.checkPages && prepared.checkPages[index];
        if (!items || !items.length) return;
        pageFx.checks = { items, identity: [identity.chatId, messageId, Number(identity.swipeId) || 0, index, items.map((r) => `${r.order}:${r.total}:${r.tier}`).join(',')].join('|') };
    }

    function readIllustrationIdentity(messageId) {
        const floor = messageId != null && typeof options.getIllustrationSource === 'function'
            ? options.getIllustrationSource(messageId) : null;
        return floor ? { chatId: floor.chatId, swipeId: floor.swipeId } : null;
    }

    // 由当前 payload 重新构建 snapshot：正文解析走 source 缓存，普通换源不会重复整楼解析。
    function applyReaderPayloadToState(current, mode, optionsForRender = {}) {
        const unified = resolveRenderConfig(mode);
        const readerSettings = normalizeReaderSettingsCached(unified.readerSettings, unified.bridge.vnTheme);
        attachBridgeReaderExtras(readerSettings, unified.bridge);
        return buildReaderSnapshot(optionsForRender.payload || current.payload, mode, readerSettings,
            optionsForRender.index ?? current.index);
    }

    function teardownStatusHudSubscription() {
        if (statusHudClient && statusHudCallback) {
            statusHudClient.unregisterCallback(statusHudCallback);
        }
        statusHudClient = null;
        statusHudCallback = null;
        statusHudApi = null;
        if (statusHudTimer) {
            const g = options.global || globalThis;
            (g.clearTimeout || clearTimeout).call(g, statusHudTimer);
            statusHudTimer = 0;
        }
    }

    function syncStatusHudSubscription() {
        const current = state.activeReader;
        const settings = current && current.snapshot && current.snapshot.readerSettings;
        const statusHud = normalizeStatusHudSettings(settings && settings.statusHud);
        const shouldSubscribe = Boolean(current) && ((statusHud.enabled && statusHudUsesTables(statusHud))
            || Boolean(settings?._sceneAssets?.enabled && Object.keys(settings._sceneAssets.characterOutfits || {}).length)
            || Boolean(current.payload?.promiseHistory?.length));
        if (!shouldSubscribe) {
            teardownStatusHudSubscription();
            return;
        }
        const api = (options.global || globalThis).AutoCardUpdaterAPI || null;
        if (statusHudClient && statusHudCallback && statusHudApi === api) return;
        teardownStatusHudSubscription();
        statusHudApi = api;
        statusHudClient = createShujukuClient(api);
        // 数据库插件后台填表时会连发回调：合并成 250ms 一次，内容没变就不整页重绘。
        statusHudCallback = () => {
            tableData.invalidate();
            if (!state.activeReader || statusHudTimer) return;
            const g = options.global || globalThis;
            const schedule = typeof g.setTimeout === 'function' ? g.setTimeout.bind(g) : setTimeout;
            statusHudTimer = schedule(() => {
                statusHudTimer = 0;
                if (state.activeReader) rerenderActiveReader();
            }, 250);
        };
        statusHudClient.registerCallback(statusHudCallback);
    }

    function readStatusHudTablesSafe() {
        return tableData.read();
    }

    function readerPageAssetUrls(content) {
        if (!content) return [];
        return [content.backgroundImage, content.spriteImage, content.pendingSpriteRef, content.nsfwCgPortrait,
            content.fx && content.fx.foeImage,
            content.giantSprite && content.giantSprite.image,
            ...(Array.isArray(content.castSprites) ? content.castSprites.map(member => member && member.image) : []),
            ...(Array.isArray(content.pendingCastRefs) ? content.pendingCastRefs : [])].filter(Boolean);
    }

    function pageUsesAsset(content, source) {
        return Boolean(source) && readerPageAssetUrls(content).includes(source);
    }

    function concreteReaderAssetUrl(url, priority) {
        const source = String(url || '').trim();
        if (!source) return '';
        if (!isGeneratedAssetUrl(source)) return source;
        const generatedAssets = options.generatedAssets || null;
        return generatedAssets && typeof generatedAssets.resolveUrl === 'function'
            ? String(generatedAssets.resolveUrl(source, priority ? { priority } : undefined) || '')
            : '';
    }

    // 选图只使用已知资源状态；缓存未命中先加载，不伪装成图片丢失或换衣许可。
    function readerSpriteAvailability(url) {
        const current = state.activeReader;
        const service = options.generatedAssets;
        const stored = isGeneratedAssetUrl(url) ? service?.imageAvailability?.(url) : null;
        if (stored && ['missing', 'read-error'].includes(stored.status)) return stored;
        const concrete = concreteReaderAssetUrl(url);
        if (!concrete) return { status: stored?.status === 'unverified' ? 'loading' : stored?.status || 'unverified' };
        const status = imageResourceCache.inspect(concrete);
        if (status.status !== 'unverified' || imageResourceCache.get(concrete)) return status;
        if (current) resolveReaderAssetUrl(concrete, current);
        return imageResourceCache.inspect(concrete);
    }

    // 战斗面板立绘：素材模式开启时按角色名取素材库默认立绘（含本聊天临时立绘），取不到再用状态栏头像；都没有返回空串，面板改用剪影。
    // 战斗单位立绘：按候选名（原名、去编号后缀「甲乙…」、去群体后缀）依次找，每个候选先换成登记名（别名兜底），第一个有图的胜出。
    function resolveCombatPortrait(name) {
        const current = state.activeReader;
        const readerSettings = current && current.snapshot && current.snapshot.readerSettings;
        const sceneAssets = readerSettings && readerSettings._sceneAssets;
        const candidates = combatPortraitNames(name);
        if (!candidates.length || !sceneAssets || !sceneAssets.enabled) return '';
        const generatedAssets = options.generatedAssets || null;
        const chatId = current.illustrationIdentity && current.illustrationIdentity.chatId || '';
        const lookup = (character) => {
            let hit = { url: '' };
            try {
                hit = resolveReaderSpriteAsset(character, '', {
                    chatId, sceneAssets, generatedAssets: sceneAssets.generated, imageAvailability: readerSpriteAvailability,
                    tempSprite: generatedAssets ? generatedAssets.tempSprite : null,
                    tempSpriteForOutfit: generatedAssets ? generatedAssets.tempSpriteForOutfit : null,
                });
            } catch (error) { hit = { url: '' }; }
            return concreteReaderAssetUrl(hit.url) || concreteReaderAssetUrl(resolveStatusAvatar(sceneAssets.statusAvatars, character));
        };
        for (const candidate of candidates) {
            const canonical = canonicalName(sceneAssets, candidate);
            const url = lookup(canonical) || (canonical !== candidate ? lookup(candidate) : '');
            if (url) return url;
        }
        for (const candidate of fuzzyPortraitNames(name, knownCharacterNames(sceneAssets))) {
            const url = lookup(canonicalName(sceneAssets, candidate));
            if (url) return url;
        }
        return '';
    }

    // 资料页（人际关系 / 好感总览）角色默认立绘：按当前素材库解析角色默认立绘（主角优先查「设为User立绘」）。
    function resolveRecordPersonPortrait(name) {
        const current = state.activeReader;
        const readerSettings = current && current.snapshot && current.snapshot.readerSettings;
        const sceneAssets = (readerSettings && readerSettings._sceneAssets)
            || resolveRenderConfig(current ? current.mode : 'default').bridge?.sceneAssets;
        if (!sceneAssets) return '';
        const raw = String(name || '').trim();
        if (!raw) return '';
        const stCtx = getSillyTavernContext(options.global || globalThis);
        const userName = String(stCtx?.name1 || '').trim();
        const userChar = String(sceneAssets.userCharacter || '').trim();
        const isHeroTarget = isUserName(raw, userName) || (Boolean(userChar) && raw === userChar);
        const seedNames = isHeroTarget
            ? [...new Set([userChar, raw, userName, '主角'].filter(Boolean))]
            : [raw];
        const generatedAssets = options.generatedAssets || null;
        const chatId = current?.illustrationIdentity?.chatId || '';
        const lookup = (character) => {
            let hit = { url: '' };
            try {
                hit = resolveReaderSpriteAsset(character, '', {
                    chatId, sceneAssets, generatedAssets: sceneAssets.generated, imageAvailability: readerSpriteAvailability,
                    tempSprite: generatedAssets ? generatedAssets.tempSprite : null,
                    tempSpriteForOutfit: generatedAssets ? generatedAssets.tempSpriteForOutfit : null,
                });
            } catch (error) { hit = { url: '' }; }
            return concreteReaderAssetUrl(hit.url, 'high');
        };
        for (const seed of seedNames) {
            const canonical = canonicalName(sceneAssets, seed);
            const url = lookup(canonical) || (canonical !== seed ? lookup(seed) : '');
            if (url) return url;
        }
        return '';
    }

    // 状态栏头像存在图库（igs-gen:）时换成已读回的图；还没读回先空着，读回后 image-loaded 会重绘。
    function withConcreteAvatar(model) {
        if (model && isGeneratedAssetUrl(model.avatar)) model.avatar = concreteReaderAssetUrl(model.avatar);
        return model;
    }

    function warmActiveFloorImages(mountedSnapshot, loadedImageId = '') {
        const current = state.activeReader;
        const payload = current && current.payload;
        const snapshot = mountedSnapshot || (current && current.snapshot);
        if (!payload || !snapshot) return;
        const readerSettings = snapshot.readerSettings || {};
        const liveMessage = (payload.message && payload.message.raw) || payload.message || payload.raw || '';
        const source = String(payload.raw || (typeof liveMessage === 'string' ? liveMessage : '') || '');
        const slots = snapshot.content && Array.isArray(snapshot.content.imageSlots) ? snapshot.content.imageSlots : [];
        const floor = snapshot[preparedFloorKey];
        const key = `${firstDefined(payload.messageId, payload.message && payload.message.id, '')}:${source.length}:${slots.map((slot) => (slot && slot.url) || '').join('|')}`;
        const live2dKey = JSON.stringify([readerSettings._live2d?.enabled, Object.keys(readerSettings._live2d?.bindings || {})]);
        const planKey = key + ':' + live2dKey;
        const planChanged = floorAssetPlan.key !== planKey || floorAssetPlan.reader !== current || floorAssetPlan.floor !== floor;
        if (planChanged) {
            floorAssetPlan = {
                key: planKey, reader: current, floor,
                urls: collectFloorAssetUrls({ prepared: floor, imageSlots: slots }),
            };
        }
        const updatedUrls = floor?.assets?.takeUpdatedUrls() || [];
        if (!planChanged) for (const url of updatedUrls) {
            const concrete = concreteReaderAssetUrl(url);
            if (concrete) imageResourceCache.load(concrete);
        }
        // 每楼只完整预热一次；缓存放不下的后续页图片由出场页按需读，不能在每次重绘中反复补满。
        const spriteRef = loadedImageId ? `igs-gen:${loadedImageId}` : '';
        if (!planChanged) {
            if (!spriteRef || !floorAssetPlan.urls.includes(spriteRef)) return;
            const ready = concreteReaderAssetUrl(spriteRef);
            if (ready) imageResourceCache.load(ready);
            return;
        }
        // 整楼预热用低优先级，让当前页要显示的图先下载。
        for (const url of floorAssetPlan.urls) {
            const concrete = concreteReaderAssetUrl(url, 'low');
            if (concrete) imageResourceCache.load(concrete);
        }
    }

    function resolveReaderAssetUrl(url, current) {
        const source = String(url || '').trim();
        if (!source) return '';
        const leases = current.assetLeases ||= options.media?.cache ? createMediaLeaseScope(options.media.cache) : null;
        if (isGeneratedAssetUrl(source)) { leases?.use(`asset:${source.slice(8)}`); return concreteReaderAssetUrl(source); }
        const ownedKey = options.media?.cache?.sourceId?.(source);
        if (ownedKey) leases?.use(ownedKey);
        const ready = imageResourceCache.get(source);
        if (ready) { const key = options.media?.cache?.sourceId?.(ready); if (key) leases?.use(key); return ready; }
        // data / blob 已经是本地像素。先原样画上，解码只为了预热缓存；
        // 等解码完再补地址会先把背景清成空的，播 CG 时整屏闪一下。
        const inline = /^(?:data:|blob:)/i.test(source);
        if (!current.assetLoadRequests.has(source)) {
            const request = {};
            current.assetLoadRequests.set(source, request);
            const loading = imageResourceCache.load(source);
            const immediate = imageResourceCache.get(source);
            loading.then(() => {
                if (current.assetLoadRequests.get(source) !== request) return;
                current.assetLoadRequests.delete(source);
                if (inline || state.activeReader !== current) return;
                // 读取结束不等于出现可显示的新图；读空或被预算淘汰时不能自行重绘、重读。
                const loaded = imageResourceCache.get(source);
                if (!loaded || loaded === immediate) return;
                const content = current.snapshot && current.snapshot.content;
                if (!pageUsesAsset(content, source)) return;
                updateMountedReader(current.snapshot);
            }, () => {
                if (current.assetLoadRequests.get(source) === request) current.assetLoadRequests.delete(source);
            });
            if (immediate) return immediate;
        }
        return inline ? source : '';
    }

    function closeReader(closeOptions = {}) {
        const current = state.activeReader;
        if (!current) return { ok: true, reason: 'reader-not-open' };
        current.replyRecoveryController?.abort();
        if (closeOptions.keepSettings !== true) {
            const closed = closeSettings();
            if (closed.ok === false) {
                reportSettingsFailure(closed);
                return closed;
            }
        }
        if (turnIndexPanel) turnIndexPanel.close();
        current.consistencyTask?.controller.abort();
        if (current.consistencyTask) pageModal.cancel();
        // 真正关闭（不是切轮重开）时把阅读进度同步进聊天元数据，换设备也能续读。
        if (closeOptions.keepFullscreen !== true) pushProgressToMetadata();
        teardownStatusHudSubscription();
        current.autoPlayer?.stop();
        stopTts();
        clearReaderToast(current);
        cancelTypewriter(current.dom && current.dom.text, { finish: false });
        current.spriteTextWait?.release();
        const stageMotion = current.dom && current.dom.overlay && current.dom.overlay.querySelector
            ? current.dom.overlay.querySelector('#igs-stage-motion')
            : null;
        cancelStageShakeEffect(stageMotion);
        if (current.dom && current.dom.overlay) cancelChatShow(current.dom.overlay);
        if (current.dom && current.dom.overlay) cancelFxEffects(current.dom.overlay);
        if (current.dom && current.dom.overlay) cancelDanmaku(current.dom.overlay);
        if (current.dom && current.dom.overlay) cancelStageDirection(current.dom.overlay);
        if (current.dom && current.dom.overlay) clearCastDom(current.dom.overlay);
        current.castCollapsedFrom = null;
        if (current.dom && current.dom.overlay) cancelSceneGrade(current.dom.overlay);
        if (current.dom && current.dom.overlay) closeRomanceFx(current.dom.overlay);
        if (current.dom && current.dom.overlay) closeMetaFx(current.dom.overlay);
        if (current.dom && current.dom.overlay) cancelDailyFx(current.dom.overlay);
        if (current.dom && current.dom.overlay) cancelResultFx(current.dom.overlay);
        if (current.dom && current.dom.overlay) cancelGrowthFx(current.dom.overlay);
        if (current.dom && current.dom.overlay) cancelCheckBadges(current.dom.overlay);
        if (current.dom && current.dom.overlay) cancelSceneAudio(current.dom.overlay);
        parkAudioBus();
        if (typeof current.stopStagePause === 'function') current.stopStagePause();
        stopTitleFrameWatch(current);
        if (current.pageRenderTimer) clearTimeout(current.pageRenderTimer);
        current.pageRenderTimer = 0;
        clearReaderModeRuntime(current);
        if (closeOptions.keepFullscreen !== true) {
            exitDocumentFullscreen(getRootDocument(options.global));
        }
        current.assetLeases?.releaseAll();
        if (floorAssetPlan.reader === current) floorAssetPlan = { key: '', reader: null, urls: [] };
        current.imagePollToken += 1;
        streamObserver.stop();
        stopReplyWatchdog();
        stopEmbeddedStoryWatch();
        // 关阅读器时把等待过场一并收掉，别留下还在轮台词的一层和等着换页的旧楼。
        waitStage.close();
        pendingReplyMessage = null;
        sourceCache.invalidate();
        tableData.invalidate();
        if (current.dom && typeof current.dom.dispose === 'function') {
            current.dom.dispose();
        }
        unmountNode(current.dom && current.dom.root);
        state.activeReader = null;
        wakeRecoveringOperations(options.global || globalThis);
        return { ok: true };
    }

    function getState() {
        return {
            ttsPreload: ttsFloorPreloader.getProgress(),
            activeReader: state.activeReader ? {
                mode: state.activeReader.mode,
                index: state.activeReader.index,
                hidden: state.activeReader.hidden,
                dragSuppressClick: state.activeReader.dragSuppressClick,
                toolbarCollapsed: state.activeReader.toolbarCollapsed,
                autoPlay: { ...state.activeReader.autoPlay },
                lastAction: state.activeReader.lastAction,
                inputValue: state.activeReader.inputValue,
                toastMessage: state.activeReader.toastMessage,
                generationTip: generationStrip.getState().tip,
                floatingState: cloneData(state.activeReader.floatingState),
                snapshot: cloneSnapshotKeepAssets(state.activeReader.snapshot),
            } : null,
            activeSettings: state.activeSettings ? {
                tab: state.activeSettings.tab,
                snapshot: cloneSnapshotKeepAssets(state.activeSettings.snapshot),
            } : null,
        };
    }

    function destroy() {
        ttsFloorPreloader.dispose();
        readerRecoveryController.abort();
        recoveryNotice.dispose();
        state.activeSettings?.recoveryController?.abort();
        moodAutoDisposed = true;
        if (moodAutoTimer) moodAutoTimers().clearTimeout(moodAutoTimer);
        moodAutoTimer = 0;
        const closed = closeSettings();
        if (closed.ok === false) return closed;
        mediaHostDisposed = true; offMediaClear();
        offIllustrationUpdated();
        offDlcSkins();
        offDlcFx();
        offIllustrationProgress();
        offImageActivity();
        generationStrip.dispose();
        offGeneratedAssetUpdated();
        offSettingsUpdated();
        offStoryOutfits();
        if (!options.storyOutfits) storyOutfits?.dispose();
        offItemImageUpdated();
        offCombatGrowth();
        offWaitGamePack();
        offImageJobLog();
        offLlmCallLog();
        teardownStatusHudSubscription();
        closeReader();
        waitStage.dispose();
        sourceCache.invalidate();
        tableData.invalidate();
        disarmEditReopen();
        streamObserver.stop();
        imageResourceCache.destroy();
        return { ok: true };
    }

    // 五种模式都跟宿主回复：发送后进等待过场，新回复写完原地换源。内嵌另有一套挂载路径。
    function tracksHostReply(mode) {
        return Boolean(mode);
    }

    // 旧调用点按模式判定的写法保留：现在五种模式一律跟回复，统一由等待过场承接。
    function followsHostReply() {
        return true;
    }

    function handleChatStreamActivity() {
        const current = state.activeReader;
        if (!current || !tracksHostReply(current.mode)) return;
        // 正在读旧楼且不是自己发的：不拉回最新，只提示一句。
        if (Number(current.turnOffset) > 0 && !current.awaitingReply) { noticeNewFloor(); return; }
        if (isEmbeddedReaderMode(current.mode)) {
            syncEmbeddedStreamMount(current);
            enterEmbeddedLoading({ observed: true });
            return;
        }
        enterReplyWait(current, { observed: true });
    }

    function resolveEmbeddedDocument(current) {
        const mount = current && current.dom && current.dom.embeddedMount;
        return mount && mount.host && mount.host.ownerDocument
            || current && current.dom && current.dom.root && current.dom.root.ownerDocument
            || current && current.dom && current.dom.doc
            || getRootDocument(options.global);
    }

    function syncEmbeddedStreamMount(current) {
        const message = resolveLatestLiveAiMessage(resolveEmbeddedDocument(current));
        return message ? syncEmbeddedReaderMount(current, message) : false;
    }

    function resolveLatestLiveAiMessage(doc) {
        const chat = doc && typeof doc.querySelector === 'function' ? doc.querySelector('#chat') : null;
        if (!chat) return null;
        // 从末尾往前找，不复制整份 children（长对话有上千个楼层节点）；不支持 lastElementChild 的环境退回数组遍历。
        if ('lastElementChild' in chat) {
            for (let element = chat.lastElementChild; element; element = element.previousElementSibling) {
                const found = readLiveAiMessage(element);
                if (found) return found;
            }
            return null;
        }
        const children = chat.children ? Array.from(chat.children) : [];
        for (let index = children.length - 1; index >= 0; index -= 1) {
            const found = readLiveAiMessage(children[index]);
            if (found) return found;
        }
        return null;
    }

    function readLiveAiMessage(element) {
        if (!element || !element.classList || !element.classList.contains('mes')) return null;
        if (readHostBooleanAttribute(element, ['is_user', 'data-is-user'])) return null;
        if (readHostBooleanAttribute(element, ['is_system', 'data-is-system'])) return null;
        const messageId = readLiveMessageId(element);
        if (messageId == null || isUserFloorId(messageId)) return null;
        return { id: messageId, element };
    }

    // 以聊天数据为准：插件改写用户楼时 DOM 的 is_user 可能丢失。
    function isUserFloorId(messageId) {
        if (typeof options.isUserFloor !== 'function') return false;
        try { return options.isUserFloor(messageId) === true; } catch (error) { return false; }
    }

    function readHostBooleanAttribute(element, names) {
        if (!element || typeof element.getAttribute !== 'function') return false;
        return names.some((name) => {
            const value = element.getAttribute(name);
            return value === true || value === 1 || value === '1' || value === 'true';
        });
    }

    function readLiveMessageId(element) {
        if (!element || typeof element.getAttribute !== 'function') return null;
        for (const name of ['mesid', 'data-mesid', 'data-message-id', 'data-id']) {
            const raw = element.getAttribute(name);
            const id = Number(raw);
            if (raw != null && Number.isFinite(id) && id >= 0) return id;
        }
        return null;
    }

    function syncEmbeddedReaderMount(current, message) {
        if (!current || !current.dom || !current.dom.root || !message || message.id == null) return false;
        const doc = resolveEmbeddedDocument(current);
        const element = message.element || resolveLiveMessageElement(doc, message.id);
        const resolved = resolveEmbeddedHostParent(element);
        if (!resolved) return false;
        const mount = current.dom.embeddedMount;
        const sameMount = Boolean(
            mount
            && mount.messageId === message.id
            && mount.mesText === resolved.mesText
            && mount.host
            && mount.host.parentNode === resolved.parent
        );
        if (sameMount) {
            hideMountedStory(resolved.mesText, message);
            return false;
        }
        remountEmbeddedReader(current, { ...message, element });
        if (current.dom.embeddedMount) current.mountMessageId = message.id;
        return Boolean(current.dom.embeddedMount);
    }

    // 观察器只在“稳定”后调用一次：读取最新 AI 消息并原地换源。
    // 流式 token 期间不解析正文、不收集图片，避免酒馆卡顿与页面抖动。
    async function handleChatStreamStable(settled) {
        const current = state.activeReader;
        if (!current || !tracksHostReply(current.mode)) return true;
        if (!streamObserver.hasGenerationSettled()) return false;
        if (Number(current.turnOffset) > 0 && !current.awaitingReply && current.streamPhase !== 'streaming') {
            noticeNewFloor();
            return true;
        }
        if (typeof options.getCurrentMessage !== 'function'
            || typeof options.openViewerFromMessage !== 'function') {
            showReplyFailure(current, 'read');
            return false;
        }
        if (settled.reason === 'stopped' || settled.reason === 'failed') {
            showReplyFailure(current, settled.reason);
            return settled.reason === 'stopped';
        }
        let message;
        try {
            message = await readReplyMessage();
        } catch (error) {
            if (state.activeReader === current && streamObserver.isCurrentRevision(settled.revision)) {
                showReplyFailure(current, 'read');
            }
            return false;
        }
        if (state.activeReader !== current || !streamObserver.isCurrentRevision(settled.revision)) return false;
        if (!streamObserver.hasGenerationSettled()) return false;
        if (!message || message.id == null || message.isUser || message.isSystem
            || message.is_user || message.is_system || isUserFloorId(message.id)) {
            showReplyFailure(current, 'empty');
            return false;
        }
        const nextRaw = getMessagePrimaryText(message.raw || message);
        const nextVisible = String(message.visibleText || '');
        const baselineId = current.replyBaselineMessageId ?? current.contentMessageId;
        const changed = Number(message.id) !== Number(baselineId)
            || nextRaw.trim() !== String(current.streamBaselineRaw || '').trim();
        const parsed = buildIgsTextPayload(message, {
            sourceFilter: current.payload.sourceFilter,
            virtualRegex: current.payload.virtualRegex,
            sceneAssets: current.snapshot.readerSettings._sceneAssets,
            visibleText: nextVisible,
        });
        if (!changed || !(parsed.textSegments.length || parsed.htmlCards.length || parsed.chats.length)) {
            showReplyFailure(current, 'empty');
            return false;
        }
        // 回复已写完：正在玩就先记下这一楼。CG 还在画时不亮「下一楼」，画成或失败后再亮。
        if (!waitStage.replyArrived(nextFloorArrival(message))) {
            pendingReplyMessage = { reader: current, message, revision: settled.revision };
            return true;
        }
        await applyReplyMessage(current, message, settled.revision);
        return true;
    }

    // 换到新写的这一楼：内嵌要先把阅读器挂到新楼层里，其余模式就地换源。
    async function applyReplyMessage(current, message, revision, { confirmed = false } = {}) {
        const canReplace = () => state.activeReader === current && (confirmed || streamObserver.isCurrentRevision(revision));
        if (!current || !canReplace()) return;
        const embedded = isEmbeddedReaderMode(current.mode);
        const previous = { turnOffset: current.turnOffset, mountMessageId: current.mountMessageId };
        current.turnOffset = 0;
        current.mountMessageId = message.id;
        if (embedded) syncEmbeddedReaderMount(current, message);
        try {
            const result = await recoverOperation(() => options.openViewerFromMessage(message.id, current.mode, {
                replaceActive: true,
                turnOffset: 0,
                mountMessageId: message.id,
                message,
                canReplace,
            }), { signal: readerRecoveryController.signal, isActive: canReplace,
                global: options.global || globalThis, repair: () => sourceCache.invalidate() });
            if (!canReplace()) return;
            if (result && result.ok === false) {
                current.turnOffset = previous.turnOffset;
                current.mountMessageId = previous.mountMessageId;
                showReplyFailure(current, result.reason === 'no-readable-text' ? 'empty' : 'read');
                return;
            }
            exitEmbeddedLoading();
        } catch (error) {
            if (canReplace()) {
                current.turnOffset = previous.turnOffset;
                current.mountMessageId = previous.mountMessageId;
                showReplyFailure(current, 'read');
            }
        }
    }

    // 玩家点「加载下一楼」：之后 #chat 的任何变动（含别的插件改按钮）都会让观察器版本号前进，
    // 这里不再核对版本号，否则静默放弃、等待层卡在「正在打开下一楼…」。记录丢了就现读最新楼。
    async function finishPendingWaitExit() {
        const current = state.activeReader;
        const pending = pendingReplyMessage;
        pendingReplyMessage = null;
        if (!current) return;
        // 等 CG 的这会儿标记会写回正文。先重读最新楼，读不到再用当初记下的那份。
        let message = null;
        try { message = await readReplyMessage(); } catch (error) { /* 读不到就用记下的那份 */ }
        if (state.activeReader !== current) return;
        if (message && message.id != null && !message.isUser && !message.is_user && !isUserFloorId(message.id)) {
            await applyReplyMessage(current, message, null, { confirmed: true });
            return;
        }
        if (pending && pending.reader === current) {
            await applyReplyMessage(current, pending.message, pending.revision, { confirmed: true });
            return;
        }
        exitEmbeddedLoading();
    }

    // 正文写好不等于 CG 写好。已经有结果就直接用；正在画就等到画完。
    // 这一楼的自动出图若始终没开始，等 1.5 秒后当作不画，避免按钮一直停在「CG 生成中」。
    function nextFloorArrival(message) {
        const service = options.illustrations;
        const messageId = message && message.id;
        if (!service || messageId == null || typeof service.whenFloorSettled !== 'function') return undefined;
        const known = typeof service.floorCgStatus === 'function' ? service.floorCgStatus(messageId) : null;
        if (known && known.status !== 'running') return { status: known };
        const timers = options.global || globalThis;
        const settled = service.whenFloorSettled(messageId);
        return { images: new Promise((resolve) => {
            let done = false;
            let timer = null;
            const finish = (value) => {
                if (done) return;
                done = true;
                if (timer != null && typeof timers.clearTimeout === 'function') timers.clearTimeout(timer);
                resolve(value && value.status ? value : { status: 'none' });
            };
            timer = typeof timers.setTimeout === 'function'
                ? timers.setTimeout(() => {
                    const later = typeof service.floorCgStatus === 'function' ? service.floorCgStatus(messageId) : null;
                    if (later && later.status === 'running') return;
                    finish(later || { status: 'none' });
                }, 1500)
                : null;
            settled.then(finish, () => finish({ status: 'failed' }));
        }) };
    }

    async function readReplyMessage() {
        const timers = options.global || globalThis;
        let timeout;
        try {
            return await Promise.race([
                Promise.resolve().then(() => options.getCurrentMessage()),
                new Promise((_, reject) => {
                    timeout = timers.setTimeout(() => reject(new Error('reply-read-timeout')), 5000);
                }),
            ]);
        } finally {
            timers.clearTimeout(timeout);
        }
    }

    function showReplyFailure(current, kind) {
        if (state.activeReader !== current) return;
        if (kind !== 'stopped') {
            current.streamPhase = 'streaming';
            current.awaitingReply = true;
            mountWaitStage(current, { embedded: isEmbeddedReaderMode(current.mode) });
            waitStage.showSlow();
            if (kind === 'read') return; // 稳定观察器自动续读现有回复，不重发故事请求。
            if (current.replyRecovery) return;
            const controller = new AbortController();
            const chatId = options.getCurrentChatId?.();
            current.replyRecoveryController = controller;
            const linked = linkRecoverySignals([controller.signal, readerRecoveryController.signal]), signal = linked.signal;
            current.replyRecovery = recoverOperation(async () => {
                streamObserver.prepareForReply();
                return await options.resumeReply?.() || { ok: false, reason: 'reply-host-not-ready' };
            }, { signal, global: options.global || globalThis, initialDelayMs: 1000,
                isActive: () => state.activeReader === current && options.getCurrentChatId?.() === chatId,
            }).finally(() => { linked.release(); current.replyRecovery = null; current.replyRecoveryController = null; });
            return;
        }
        current.replyRecoveryController?.abort();
        pendingReplyMessage = null;
        streamObserver.cancelPending();
        current.streamPhase = 'error';
        wakeRecoveringOperations(options.global || globalThis);
        current.awaitingReply = false;
        const overlay = current.dom && current.dom.overlay;
        if (overlay && overlay.classList) overlay.classList.remove('igs-awaiting-reply');
        mountWaitStage(current, { embedded: isEmbeddedReaderMode(current.mode) });
        waitStage.showFailure(kind);
    }

    // 等待过场的台词池是从最近几楼的正文里现抽的，等树跑完再补一次即可。
    async function refreshWaitStageModel(current) {
        if (!current) return null;
        const turns = await listTurnsSafe();
        if (state.activeReader !== current || !waitStage.isOpen()) return null;
        const all = turns.length ? turns.slice(-7) : (Array.isArray(current.payload && current.payload.turns) ? current.payload.turns.slice(-7) : []);
        // 牌面保留图库原地址（igs-gen:），这里不读图；小游戏显示哪张再用 loadImage 读哪张。
        const model = buildWaitStageModel({
            settings: current.snapshot && current.snapshot.readerSettings && current.snapshot.readerSettings.waitStage,
            turns: all,
            sceneAssets: current.snapshot && current.snapshot.readerSettings && current.snapshot.readerSettings._sceneAssets,
            spriteHeads: current.snapshot && current.snapshot.readerSettings && current.snapshot.readerSettings.spriteHeads,
        });
        waitCgRecentLines = Array.isArray(model.replay) ? model.replay.slice(0, 4) : [];
        waitStage.update(model);
        return model;
    }

    // 语气音：回放角色自己的台词时配一声短音；通用兜底句不放。
    function playWaitStageVoice(line) {
        const current = state.activeReader;
        if (!current || !line || !line.who) return;
        const settings = current.snapshot && current.snapshot.readerSettings;
        if (!settings) return;
        const root = current.dom && (current.dom.overlay || (current.dom.embeddedMount && current.dom.embeddedMount.host));
        if (!root) return;
        try {
            applyVoiceBark(root, {
                key: `waitstage:${line.who}:${line.text}`,
                textType: 'dialogue',
                speaker: line.who,
                mood: line.mood || '',
                cast: [line.who],
            }, settings.voiceBark, settings._sceneAssets);
        } catch (error) {
            // 语气音失败不影响过场。
        }
    }

    // 关掉「等待过场」只收起台词与小游戏，三点等待反馈五种模式都留着（内嵌关了就是开天窗）。
    function mountWaitStage(current, { embedded = false } = {}) {
        const host = embedded
            ? (current.dom && current.dom.embeddedMount && current.dom.embeddedMount.host)
            : (current.dom && current.dom.overlay);
        if (!host) return;
        // 层已经在等就别重建：重建会把台词轮换打回第一句，也会抹掉玩家点开的小游戏。
        if (waitStage.isOpen(host)) {
            waitStage.enterWait();
            return;
        }
        const settings = (current.snapshot && current.snapshot.readerSettings && current.snapshot.readerSettings.waitStage) || null;
        waitStage.open(host, { embedded, settings, model: null });
        void refreshWaitStageModel(current);
        void prepareWaitCgForWait(current, { allowGenerate: true });
    }

    // 工具栏「小游戏」：不等回复也把这一层叫出来玩，再按一次或点「返回阅读」收起。
    function toggleMiniGames() {
        const current = state.activeReader;
        const host = current && current.dom && current.dom.overlay;
        if (!host) return { ok: false, reason: 'reader-not-open' };
        if (waitStage.isPlaying()) {
            waitStage.close();
            return { ok: true, open: false };
        }
        // 正在等回复时小游戏本来就摆在等待层里。
        if (waitStage.isOpen()) return { ok: false, reason: 'awaiting-reply' };
        if (!getWaitStageGamePack()) return { ok: false, reason: 'wait-games-not-installed' };
        const settings = (current.snapshot && current.snapshot.readerSettings && current.snapshot.readerSettings.waitStage) || null;
        if (settings && settings.games === false) return { ok: false, reason: 'wait-games-disabled' };
        waitStage.open(host, { settings, model: null, play: true });
        void refreshWaitStageModel(current);
        return { ok: true, open: true };
    }

    // observed：观察器自己报的活动，本轮生命周期已武装；再 prepareForReply 会抹掉刚记下的活动与结束标记，等待层就退不掉。
    function enterReplyWait(current, { observed = false } = {}) {
        if (!current) return;
        if (current.streamPhase !== 'streaming') {
            // 正在玩的小游戏留着，下面 mountWaitStage 会把它就地变成等待层。
            if (!waitStage.isPlaying()) waitStage.close();
            pendingReplyMessage = null;
            current.imagePollToken += 1;
            current.imagePolling = false;
            current.streamBaselineRaw = String(current.mountBaselineRaw || '');
            current.replyBaselineMessageId = current.contentMessageId;
            if (!observed) streamObserver.prepareForReply();
        }
        current.streamPhase = 'streaming';
        current.awaitingReply = true;
        const overlay = current.dom && current.dom.overlay;
        if (overlay && overlay.classList) overlay.classList.add('igs-awaiting-reply');
        mountWaitStage(current);
        startReplyWatchdog();
    }

    // 等待中兜底：生成结束信号丢了时等待层会一直轮台词。每几秒看一眼，新 AI 楼已落地就补一次稳定处理。
    // 只认楼号比发送前大的 AI 楼，回复没到时不触发，免得读到用户楼当成空回复去重发。
    // 计时器变量声明在上面 return host 之前：写在 return 之后会被压缩器当死代码删掉，线上报 cl is not defined。

    function startReplyWatchdog() {
        if (replyWatchdog != null) return;
        const timers = options.global || globalThis;
        if (typeof timers.setInterval !== 'function') return;
        replyWatchdog = timers.setInterval(checkReplyLanded, 4000);
    }

    function stopReplyWatchdog() {
        if (replyWatchdog == null) return;
        const timers = options.global || globalThis;
        if (typeof timers.clearInterval === 'function') timers.clearInterval(replyWatchdog);
        replyWatchdog = null;
    }

    function checkReplyLanded() {
        const current = state.activeReader;
        if (!current || current.streamPhase !== 'streaming') { stopReplyWatchdog(); return; }
        const latest = resolveLatestLiveAiMessage(resolveEmbeddedDocument(current));
        const baselineId = current.replyBaselineMessageId ?? current.contentMessageId;
        if (!latest || baselineId == null || !(Number(latest.id) > Number(baselineId))) return;
        streamObserver.kick();
    }

    function enterEmbeddedLoading({ observed = false } = {}) {
        const current = state.activeReader;
        const mount = current && current.dom && current.dom.embeddedMount;
        if (!current || !isEmbeddedReaderMode(current.mode) || !mount || !mount.host) return;
        if (current.streamPhase !== 'streaming') {
            waitStage.close();
            pendingReplyMessage = null;
            current.imagePollToken += 1;
            current.imagePolling = false;
            current.streamBaselineRaw = String(current.mountBaselineRaw || '');
            current.replyBaselineMessageId = current.contentMessageId;
            if (!observed) streamObserver.prepareForReply();
        }
        current.streamPhase = 'streaming';
        current.turnOffset = 0;
        mount.host.setAttribute('data-igs-embedded-loading', '1');
        if (current.dom.root && current.dom.root.style) current.dom.root.style.display = 'none';
        mountWaitStage(current, { embedded: true });
        startReplyWatchdog();
    }

    function exitEmbeddedLoading() {
        const current = state.activeReader;
        if (!current) return;
        pendingReplyMessage = null;
        stopReplyWatchdog();
        current.streamBaselineRaw = '';
        current.replyBaselineMessageId = null;
        current.streamPhase = 'idle';
        wakeRecoveringOperations(options.global || globalThis);
        current.awaitingReply = false;
        const waitingOverlay = current.dom && current.dom.overlay;
        if (waitingOverlay && waitingOverlay.classList) waitingOverlay.classList.remove('igs-awaiting-reply');
        if (moodAutoFloorWaiting && moodAutoFloorWaiting !== moodAutoFloorSent) {
            moodAutoFloorSent = moodAutoFloorWaiting;
            moodAutoFloorWaiting = '';
            scheduleMoodAutoClassify();
        }
        const mount = current.dom && current.dom.embeddedMount;
        const host = mount && mount.host;
        if (host && host.removeAttribute) host.removeAttribute('data-igs-embedded-loading');
        waitStage.close();
        if (current.dom && current.dom.root && current.dom.root.style) current.dom.root.style.display = '';
        if (current.deferredReviewKey) syncAssetReviewAfterRender(current, current.snapshot);
        if (current.snapshot) syncCombatEntryAfterRender(current, current.snapshot);
    }

    function remountEmbeddedReader(current, message) {
        if (!current || !current.dom || !current.dom.root) return;
        const root = current.dom.root;
        const doc = resolveEmbeddedDocument(current);
        // 换楼要换宿主节点，留在旧宿主里的层一并作废（同 syncReaderMountForMode）。
        waitStage.close();
        teardownEmbeddedMount(current.dom.embeddedMount);
        current.dom.embeddedMount = mountEmbeddedRoot(doc, root, message, message && message.id);
        if (turnIndexPanel?.isOpen()) turnIndexPanel.open(current.dom.embeddedMount?.host || current.dom.overlay);
        if (!current.dom.embeddedMount) {
            (doc.documentElement || doc.body).appendChild(root);
            return;
        }
        // 酒馆重画楼层（开场白最常见）后宿主是新建的，没钉过比例，只剩最小高度、宽度占满，看着就是横屏。
        // 主界面盖着时正文不渲染，不会再钉，这里补钉，观察器改绑到新宿主。
        if (current.titleGate) {
            stopTitleFrameWatch(current);
            pinTitleFrame(current, current.dom.overlay);
        } else if (current.snapshot) {
            const reader = current.snapshot.readerSettings || {};
            pinEmbeddedHostFrame(current.dom.overlay, reader._cgBackgroundSize, current.snapshot.mode, reader.embeddedHeight);
            applyFrameRadius(current.dom.overlay, reader.frameRadius);
        }
    }

    function syncReaderMountForMode(current, mode) {
        if (!current || !current.dom || !current.dom.root) return;
        const doc = current.dom.doc;
        const root = current.dom.root;
        if (isEmbeddedReaderMode(mode)) {
            if (!current.dom.embeddedMount) {
                current.dom.embeddedMount = mountEmbeddedRoot(doc, root, current.payload.message, current.mountMessageId);
            }
            streamObserver.start();
            startEmbeddedStoryWatch();
            return;
        }
        stopEmbeddedStoryWatch();
        if (current.dom.embeddedMount) {
            const wasStreaming = current.streamPhase === 'streaming';
            exitEmbeddedLoading();
            // 宿主节点马上要被拆掉，先清理过场层与小游戏状态。
            waitStage.close();
            (doc.documentElement || doc.body).appendChild(root);
            teardownEmbeddedMount(current.dom.embeddedMount);
            current.dom.embeddedMount = null;
            if (turnIndexPanel?.isOpen()) turnIndexPanel.open(current.dom.overlay);
            if (followsHostReply(mode)) {
                streamObserver.start();
                if (wasStreaming) enterReplyWait(current);
            } else streamObserver.stop();
            return;
        }
        if (followsHostReply(mode)) {
            streamObserver.start();
            return;
        }
        streamObserver.stop();
        exitEmbeddedLoading();
    }

    function createReaderController() {
        return {
            getSnapshot() {
                return state.activeReader ? cloneSnapshotKeepAssets(state.activeReader.snapshot) : null;
            },
            setInputValue(value) {
                if (!state.activeReader) return { ok: false, reason: 'reader-not-open' };
                state.activeReader.inputValue = String(value || '');
                if (state.activeReader.dom && state.activeReader.dom.input) {
                    state.activeReader.dom.input.value = state.activeReader.inputValue;
                }
                return { ok: true, value: state.activeReader.inputValue };
            },
            async submit(text) {
                return submitReaderInput(text);
            },
            async keydown(event = {}) {
                if (event.key !== 'Enter') {
                    return { ok: true, sent: false, reason: 'ignored-key' };
                }
                if (event.shiftKey) {
                    return { ok: true, sent: false, reason: 'shift-enter-kept' };
                }
                return submitReaderInput(firstDefined(event.value, state.activeReader && state.activeReader.inputValue, ''));
            },
            toggleHidden() {
                if (!state.activeReader) return { ok: false, reason: 'reader-not-open' };
                state.activeReader.hidden = !state.activeReader.hidden;
                rerenderActiveReader();
                return { ok: true, hidden: state.activeReader.hidden };
            },
            toggleToolbar() {
                if (!state.activeReader) return { ok: false, reason: 'reader-not-open' };
                state.activeReader.toolbarCollapsed = !state.activeReader.toolbarCollapsed;
                applyToolbarState(state.activeReader.dom && state.activeReader.dom.overlay, state.activeReader);
                return { ok: true, collapsed: state.activeReader.toolbarCollapsed };
            },
            toggleStatusHud() {
                const current = state.activeReader;
                if (!current) return { ok: false, reason: 'reader-not-open' };
                const hudSettings = current.snapshot && current.snapshot.readerSettings && current.snapshot.readerSettings.statusHud || {};
                const effectiveCollapsed = hudSettings.collapsed === true || current.toolbarCollapsed === false;
                if (effectiveCollapsed) {
                    current.toolbarCollapsed = true;
                    if (hudSettings.collapsed === true) {
                        const result = saveReaderSettingsPatch({ statusHud: { ...hudSettings, collapsed: false } });
                        if (result && result.ok === false) return result;
                    } else {
                        applyToolbarState(current.dom && current.dom.overlay, current);
                    }
                    return { ok: true, collapsed: false };
                }
                const result = saveReaderSettingsPatch({ statusHud: { ...hudSettings, collapsed: true } });
                if (result && result.ok === false) return result;
                return { ok: true, collapsed: true };
            },
            invokeAction(action) {
                return handleReaderAction(action);
            },
            openSettings(tab) {
                return openSettings({ tab, mode: state.activeReader ? state.activeReader.mode : 'pc' });
            },
            close() {
                return closeReader();
            },
        };
    }

    async function submitReaderInput(text) {
        if (!state.activeReader) return { ok: false, reason: 'reader-not-open' };
        if (state.activeReader.streamPhase === 'streaming') {
            text = firstDefined(text, state.activeReader.inputValue, '');
            await recoverOperation(() => ({ ok: state.activeReader?.streamPhase !== 'streaming' }), {
                signal: readerRecoveryController.signal, global: options.global || globalThis,
                isActive: () => Boolean(state.activeReader),
                retryUnchanged: false,
                waitFor: { message: '当前回复还没写完，完成后会自动发出你的消息' },
                canResume: () => state.activeReader?.streamPhase !== 'streaming',
            });
            if (!state.activeReader) return { ok: true, cancelled: true };
        }
        // 停在旧楼时发送：剧情会接在最新楼后面，先确认，免得以为是在旧楼的语境里接着写。
        if (Number(state.activeReader.turnOffset) > 0) {
            const floorId = currentTurnMessageId(state.activeReader);
            const confirmed = await pageModal.confirm(`当前正在浏览旧楼（第 ${floorId} 楼），发送后会在最新楼继续剧情并自动跳转，确认发送？`);
            if (!confirmed) return { ok: false, sent: false, reason: 'old-floor-cancelled' };
            if (!state.activeReader) return { ok: false, reason: 'reader-not-open' };
        }
        const current = state.activeReader;
        const nextText = String(firstDefined(text, current.inputValue, '') || '');
        if (!nextText.trim()) return { ok: false, sent: false, reason: 'empty-input' };
        const embedded = isEmbeddedReaderMode(current.mode);
        const fullscreen = followsHostReply(current.mode);
        if (embedded) enterEmbeddedLoading();
        else if (fullscreen) enterReplyWait(current);
        current.inputValue = nextText;
        if (typeof options.getCurrentMessage === 'function') {
            try {
                const baseline = await readReplyMessage();
                if (state.activeReader !== current) return { ok: false, sent: false, reason: 'reader-changed' };
                if (baseline && baseline.id != null) {
                    current.replyBaselineMessageId = baseline.id;
                    current.streamBaselineRaw = getMessagePrimaryText(baseline.raw || baseline);
                }
            } catch (error) {
                // 尚未发送时读取不到最新楼，保留打开阅读器时的基线。
            }
        }
        if (state.activeReader !== current) return { ok: false, sent: false, reason: 'reader-changed' };
        const send = typeof options.typeAndSend === 'function'
            ? options.typeAndSend
            : async () => ({ ok: false, reason: 'missing-send-handler' });
        let result;
        result = await recoverOperation(async () => await send(nextText) || { ok: true }, {
            signal: readerRecoveryController.signal,
            isActive: () => state.activeReader === current, global: options.global || globalThis,
        });
        if (state.activeReader !== current) return { ok: result.ok !== false, sent: result.ok !== false, text: nextText, result };
        if (result.ok === false) {
            showReplyFailure(current, 'send');
        } else {
            if (current.streamPhase === 'streaming') streamObserver.noteActivity();
            current.inputValue = '';
        }
        // 漫画模式：发出去后输入框收起，新回复到了再出来。
        const sentSnapshot = current.snapshot;
        if (result.ok !== false && current.streamPhase === 'streaming' && sentSnapshot && isComicModeActive(sentSnapshot.readerSettings)) {
            state.activeReader.comicInputSent = comicContentKey(sentSnapshot);
            const overlay = state.activeReader.dom && state.activeReader.dom.overlay;
            const controls = overlay && overlay.querySelector ? overlay.querySelector('.igs-controls') : null;
            if (controls && controls.setAttribute) controls.setAttribute('data-igs-comic-sent', '1');
        }
        if (current.dom && current.dom.input) {
            current.dom.input.value = current.inputValue;
        }
        if (!(embedded || fullscreen)) {
            writeToast(result.ok === false ? (result.reason || '发送失败') : '已发送');
        }
        return {
            ok: result.ok !== false,
            sent: result.ok !== false,
            text: nextText,
            result,
        };
    }

    // 翻页时传入本页快照的 readerSettings（已带 _optionBubble），不再为两个字段重新克隆、整理整份配置。
    function getOptionBubbleConfig(rendered) {
        let ob;
        let reader;
        if (rendered && Object.prototype.hasOwnProperty.call(rendered, '_optionBubble')) {
            ob = rendered._optionBubble;
            reader = rendered;
        } else {
            const mode = state.activeReader && state.activeReader.mode ? state.activeReader.mode : undefined;
            const unified = resolveRenderConfig(mode);
            const bridge = unified.bridge;
            ob = bridge.optionBubble && typeof bridge.optionBubble === 'object' ? bridge.optionBubble : {};
            reader = normalizeReaderSettingsCached(unified.readerSettings, bridge.vnTheme);
        }
        const position = (ob.position === 'top-center' || ob.position === 'top-right') ? ob.position : 'top-left';
        return {
            enabled: ob.enabled === true,
            position,
            clickAction: ob.clickAction === 'fill' ? 'fill' : 'send',
            widthFollowsText: ob.widthFollowsText === true,
            fontSize: reader.optionFontSize,
            sources: normalizeOptionSources(ob),
        };
    }

    function readOptionItemCatalog(api) {
        try {
            const catalog = buildItemCatalog(createShujukuClient(api).readTables());
            return catalog && Array.isArray(catalog.items) ? catalog.items : [];
        } catch (error) {
            return [];
        }
    }

    function showItemPanel(container, cfg, catalog) {
        const doc = container.ownerDocument || getRootDocument(options.global);
        const overlay = container.closest && container.closest('#igs-overlay');
        const content = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.content;
        const context = getSillyTavernContext(options.global || globalThis);
        const present = listPresentNames(content, context && context.name1 ? String(context.name1) : '');
        const make = (className, text) => {
            const button = doc.createElement('button');
            button.type = 'button';
            button.className = `igs-option-bubble igs-bubble ${className}`;
            button.textContent = text;
            return button;
        };
        const bind = (button, handler) => {
            button.addEventListener('pointerenter', () => playReaderUiSfx('hover'));
            button.addEventListener('click', (event) => {
                if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
                playReaderUiSfx('confirm');
                handler();
            });
            return button;
        };
        const back = (label, handler) => bind(make('igs-option-mini', label), handler);
        const toList = () => showOptionBubbles(container, cfg, { silent: true });
        const startPanel = (className) => {
            clearChildren(container);
            container.setAttribute('data-igs-panel', 'item');
            // 图片、状态栏等同页异步更新会重绘阅读器；目录与动作菜单应继续留在当前页。
            const snapshot = state.activeReader && state.activeReader.snapshot;
            container.setAttribute('data-igs-panel-page', `${snapshot && snapshot.chatId || ''}|${snapshot && snapshot.messageId}|${snapshot && snapshot.swipeId || 0}|${snapshot && snapshot.content && snapshot.content.currentIndex}`);
            const panel = doc.createElement('div');
            panel.className = `igs-option-panel ${className}`;
            container.appendChild(panel);
            return panel;
        };
        const sendAction = (action, item, target) => {
            const text = buildItemActionText(action, item.name, target);
            if (!text) return;
            container.removeAttribute('data-igs-panel');
            onOptionBubbleClick(container, text, cfg);
        };
        const chooseAction = (item) => {
            const panel = startPanel('igs-option-actions');
            const title = doc.createElement('div');
            title.className = 'igs-option-panel-title';
            title.textContent = `【${item.name}】`;
            panel.appendChild(title);
            if (item.description) {
                const desc = doc.createElement('div');
                desc.className = 'igs-option-panel-desc';
                desc.textContent = item.description;
                panel.appendChild(desc);
            }
            const row = doc.createElement('div');
            row.className = 'igs-option-row';
            row.appendChild(bind(make('igs-option-mini', '使用'), () => sendAction('use', item)));
            if (present.length) {
                for (const name of present) row.appendChild(bind(make('igs-option-mini', `交给${name}`), () => sendAction('give', item, name)));
            } else {
                row.appendChild(bind(make('igs-option-mini', '交给…'), () => {
                    const text = buildItemActionText('give', item.name, '');
                    container.removeAttribute('data-igs-panel');
                    hideOptionBubbles(container);
                    if (overlay && overlay.classList) overlay.classList.add('igs-free-input');
                    onOptionBubbleClick(container, text, cfg, null, true);
                }));
            }
            row.appendChild(bind(make('igs-option-mini', '查看'), () => sendAction('inspect', item)));
            row.appendChild(back('返回', () => choosePick()));
            panel.appendChild(row);
        };
        const choosePick = () => {
            const panel = startPanel('igs-option-items');
            const grid = doc.createElement('div');
            grid.className = 'igs-option-grid';
            for (const item of catalog) {
                const button = make('igs-option-item', '');
                let url = '';
                try { url = options.itemImages && typeof options.itemImages.imageUrlFor === 'function' ? options.itemImages.imageUrlFor(item.name) : ''; } catch (error) { url = ''; }
                if (url) {
                    const img = doc.createElement('img');
                    img.className = 'igs-option-item-img';
                    img.setAttribute('src', url);
                    img.setAttribute('alt', '');
                    img.setAttribute('draggable', 'false');
                    button.appendChild(img);
                }
                const name = doc.createElement('span');
                name.className = 'igs-option-item-name';
                name.textContent = item.name;
                button.appendChild(name);
                if (item.description) {
                    const desc = doc.createElement('span');
                    desc.className = 'igs-option-item-desc';
                    desc.textContent = item.description;
                    button.appendChild(desc);
                }
                grid.appendChild(bind(button, () => chooseAction(item)));
            }
            panel.appendChild(grid);
            const row = doc.createElement('div');
            row.className = 'igs-option-row';
            row.appendChild(back('返回', toList));
            panel.appendChild(row);
        };
        choosePick();
    }

    function isReaderLastPage(snapshot) {
        const segs = snapshot && snapshot.content && Array.isArray(snapshot.content.segments)
            ? snapshot.content.segments.length : 0;
        const idx = snapshot && snapshot.content ? Number(snapshot.content.currentIndex) : 0;
        return segs <= 0 || idx >= segs - 1;
    }

    function handleOptionBubbleBlankClick(current, snapshot) {
        // 历史楼层只读；末页的点击用于继续阅读下一轮，不打开当前数据库的选项。
        if (Number(current && current.turnOffset) > 0) return false;
        const cfg = getOptionBubbleConfig();
        if (!cfg.enabled || !isReaderLastPage(snapshot)) return false;
        const overlay = current && current.dom && current.dom.overlay;
        const container = overlay && overlay.querySelector ? overlay.querySelector('#igs-option-bubbles') : null;
        if (!container) return false;
        if (!container.hasAttribute('hidden')) {
            hideOptionBubbles(container);
            return true;
        }
        showOptionBubbles(container, cfg);
        return true;
    }

    function syncStatusHudOptionSuppression(container, visible) {
        const doc = container && container.ownerDocument;
        const overlay = doc && typeof doc.getElementById === 'function' ? doc.getElementById('igs-overlay') : null;
        const hud = doc && typeof doc.getElementById === 'function' ? doc.getElementById('igs-status-hud') : null;
        if (overlay && overlay.classList) {
            if (visible) overlay.classList.add('igs-options-visible');
            else overlay.classList.remove('igs-options-visible');
            syncForumStagePause(overlay);
        }
        if (hud && hud.classList) {
            if (visible) hud.classList.add('igs-hud-suppressed');
            else hud.classList.remove('igs-hud-suppressed');
        }
    }

    function hideOptionBubbles(container) {
        if (!container) return;
        container.setAttribute('hidden', '');
        container.removeAttribute('data-igs-panel');
        container.removeAttribute('data-igs-panel-page');
        syncStatusHudOptionSuppression(container, false);
        clearChildren(container);
    }

    function showOptionBubbles(container, cfg, optionsForShow = {}) {
        const doc = container.ownerDocument || getRootDocument(options.global);
        const api = (options.global || globalThis).AutoCardUpdaterAPI || null;
        const sources = cfg.sources || normalizeOptionSources(null);
        let items = readOptionItems(createShujukuClient(api));
        // 有选项表时以表为准；表缺失或为空才读正文末尾的编号选项。
        if (!items.length && sources.bodyFallback) {
            const content = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.content;
            items = extractBodyChoices(content && (content.fullText || content.text));
        }
        const quick = splitQuickActions(sources.quickActions);
        const itemCatalog = sources.itemButton ? readOptionItemCatalog(api) : [];
        const floatOverlay = container.closest && container.closest('#igs-overlay');
        const floatInput = Boolean(floatOverlay && floatOverlay.getAttribute('data-igs-input') === 'float');
        // 悬浮输入框没有选项时也只给一条「采取其他行动」，点了才出框。
        if (!items.length && !quick.length && !itemCatalog.length && !floatInput) {
            hideOptionBubbles(container);
            if (!optionsForShow.silent) writeToastSafe('当前没有可用选项（选项表为空）');
            return;
        }
        container.setAttribute('data-igs-pos', cfg.position);
        container.setAttribute('data-igs-width', cfg.widthFollowsText ? 'text' : 'dialog');
        if (container.style && typeof container.style.setProperty === 'function') container.style.setProperty('--igs-option-font-size', `${cfg.fontSize}px`);
        clearChildren(container);
        for (const item of items) {
            const display = (item && typeof item === 'object') ? String(item.display || '') : String(item || '');
            const send = (item && typeof item === 'object') ? String(item.send || item.display || '') : String(item || '');
            const dice = (item && typeof item === 'object') ? String(item.dice || '').trim() : '';
            const bubble = doc.createElement('button');
            bubble.type = 'button';
            bubble.className = 'igs-option-bubble igs-bubble';
            bubble.textContent = display;
            // 数值系统：带检定的选项显示预估成功率（v2 §5.1）。
            if (dice && typeof options.statsDiceChance === 'function') {
                let est = null;
                try { est = options.statsDiceChance(dice); } catch (error) { est = null; }
                if (est && Number.isFinite(est.chance)) {
                    const tag = doc.createElement('span');
                    tag.className = 'igs-option-chance';
                    tag.textContent = `${est.skill}${est.difficulty && est.difficulty !== '普通' ? `·${est.difficulty}` : ''} 约 ${Math.round(est.chance * 100)}%`;
                    bubble.appendChild(tag);
                }
            }
            bubble.addEventListener('pointerenter', () => playReaderUiSfx('hover'));
            bubble.addEventListener('click', (event) => {
                if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
                playReaderUiSfx('confirm');
                onOptionBubbleClick(container, send, cfg, dice ? { display, dice } : null);
            });
            container.appendChild(bubble);
        }
        container.removeAttribute('data-igs-panel');
        container.removeAttribute('data-igs-panel-page');
        if (quick.length) {
            const row = doc.createElement('div');
            row.className = 'igs-option-row';
            for (const phrase of quick) {
                const mini = doc.createElement('button');
                mini.type = 'button';
                mini.className = 'igs-option-bubble igs-bubble igs-option-mini';
                mini.textContent = phrase;
                mini.addEventListener('pointerenter', () => playReaderUiSfx('hover'));
                mini.addEventListener('click', (event) => {
                    if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
                    playReaderUiSfx('confirm');
                    onOptionBubbleClick(container, phrase, cfg);
                });
                row.appendChild(mini);
            }
            container.appendChild(row);
        }
        if (itemCatalog.length) {
            const entry = doc.createElement('button');
            entry.type = 'button';
            entry.className = 'igs-option-bubble igs-bubble igs-item-entry-bubble';
            entry.textContent = '使用物品';
            entry.addEventListener('pointerenter', () => playReaderUiSfx('hover'));
            entry.addEventListener('click', (event) => {
                if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
                playReaderUiSfx('confirm');
                showItemPanel(container, cfg, itemCatalog);
            });
            container.appendChild(entry);
        }
        const overlayForInput = container.closest && container.closest('#igs-overlay');
        if (overlayForInput && overlayForInput.classList) overlayForInput.classList.remove('igs-free-input');
        if (overlayForInput && overlayForInput.getAttribute('data-igs-input') === 'float') {
            const free = doc.createElement('button');
            free.type = 'button';
            free.className = 'igs-option-bubble igs-bubble igs-free-input-bubble';
            free.textContent = '采取其他行动';
            free.addEventListener('click', (event) => {
                if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
                playReaderUiSfx('confirm');
                hideOptionBubbles(container);
                overlayForInput.classList.add('igs-free-input');
                const input = overlayForInput.querySelector('#igs-input');
                if (input && typeof input.focus === 'function') input.focus();
            });
            container.appendChild(free);
        }
        container.removeAttribute('hidden');
        syncStatusHudOptionSuppression(container, true);
    }

    // d20 检定的六维来源：卡牌战斗开启时读战斗账本；没开或账本不可用时返回 undefined，检定按「六维不可用」处理。
    function combatAbilityReader(userName) {
        const settings = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.readerSettings;
        if (!normalizeCombatExpansionSettings(settings && settings.combatExpansion).enabled || typeof options.getCombatLedger !== 'function') return undefined;
        return async (name) => {
            const ledger = options.getCombatLedger();
            if (!ledger || typeof ledger.effectiveState !== 'function') return null;
            return abilitiesForName(await ledger.effectiveState(), name, userName);
        };
    }

    // 才艺技能表取值：骰子系统读不到属性时按 角色姓名 + 技能 查表；主角名「<user>」与当前用户名视为同一人。
    function skillTableReader(global, userName) {
        return (name, skill) => {
            const api = (global || globalThis).AutoCardUpdaterAPI || null;
            const read = createShujukuClient(api).readTables();
            if (!read.ok) return null;
            const isUser = (text) => /^(?:<user>|user|主角)$/i.test(text) || (userName && text === userName);
            return lookupSkillValue(parseTables(read.data), name, skill, { keyOf: (text) => (isUser(String(text).trim()) ? '主角' : String(text).trim()) });
        };
    }

    // 骰子命令在点击时才判定（fill 模式重点一次即重掷一次）；判定不可用时按原命令文本降级发送。
    async function resolveOptionSendText(fallback, check) {
        if (!check) return fallback;
        const global = options.global || globalThis;
        const context = getSillyTavernContext(global);
        const userName = context && context.name1 ? String(context.name1) : '';
        // 数值系统启用时选项骰子走 IGS 引擎（v2 §5.1）；返回 null 表示未接管，照旧交给 AcuDice。
        // 未接管时 AcuDice 检定仍读战斗六维（readAbilities）。
        let result = null;
        try { result = typeof options.statsDice === 'function' ? options.statsDice(check.dice, { userName }) : null; } catch (error) { result = null; }
        if (!result) result = await resolveDiceCommand(check.dice, findAcuDice(global), { random: options.random, userName, readAbilities: combatAbilityReader(userName), readSkillTable: skillTableReader(global, userName) });
        if (!result || !result.ok) {
            writeToastSafe(`未能完成检定：${result && result.reason || '未知原因'}，已直接发送原选项`);
            return fallback;
        }
        await playOptionResultFx(result, { force: Boolean(result.statsFx) });
        return formatCheckMessage(check.display, result.line);
    }

    // 掷骰展示默认关闭；开启后等结论定格再发送，被关闭阅读器等取消时立即继续，不阻塞发送。
    // force：数值系统的检定按数值设置里的「掷骰卡」播放，不看这里的开关。
    async function playOptionResultFx(result, { force = false } = {}) {
        const current = state.activeReader;
        const readerSettings = current && current.snapshot && current.snapshot.readerSettings;
        if (!readerSettings || (!force && !normalizeResultFxSettings(readerSettings.resultFx).enabled)) return;
        const overlay = current.dom && current.dom.overlay;
        const plan = buildResultFxPlan(resultDetailOf(result));
        if (!overlay || !plan) return;
        // 强调色跟随当前对话框皮肤（与物品演出同一取色链路）；取不到时卡片用默认色。
        let accent = '';
        try { accent = pickFxAccent(resolveChatTheme(readerSettings.dialogSkin)) || ''; } catch (error) { accent = ''; }
        let played = null;
        try {
            played = playResultFx(overlay, plan, { reducedMotion: prefersReducedMotion(), random: options.random, accent });
        } catch (error) {
            played = null;
        }
        if (played && played.settled) await played.settled;
    }

    async function onOptionBubbleClick(container, rawText, cfg, check = null, forceFill = false) {
        hideOptionBubbles(container);
        const text = await resolveOptionSendText(rawText, check);
        if (cfg.clickAction === 'fill' || forceFill) {
            if (state.activeReader && (isEmbeddedReaderMode(state.activeReader.mode) || isDockReaderMode(state.activeReader.mode))) {
                const fill = typeof options.setInputText === 'function'
                    ? options.setInputText
                    : async () => ({ ok: false, reason: 'missing-input-api' });
                const result = await fill(text);
                if (!result || result.ok === false) writeToastSafe(result && result.reason || '酒馆输入框不可用');
            } else if (state.activeReader) {
                state.activeReader.inputValue = text;
                const input = state.activeReader.dom && state.activeReader.dom.input;
                if (input) { input.value = text; if (typeof input.focus === 'function') input.focus(); }
            }
            return;
        }
        await submitReaderInput(text);
    }

    // 界面音效只在阅读器打开时发声，设置读自当前阅读器快照。
    function playReaderUiSfx(kind) {
        const readerSettings = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.readerSettings;
        if (readerSettings) playUiSfx(kind, readerSettings);
    }

    function writeToastSafe(message) {
        try { if (state.activeReader) writeToast(message); } catch (error) { /* ignore */ }
    }

    // 插图服务的楼层进度（含写词阶段）：任何楼都点亮生成细线，不再只认当前楼、不弹提示。
    function showIllustrationProgress(payload) {
        if (!payload || payload.messageId == null) return;
        if (payload.kind === 'consistency') return; // 当前任务由阅读器身份绑定的回调展示。
        generationStrip.floor(payload.messageId, payload.phase === 'done');
        // 亮过「下一楼」之后这一楼又开始画：先收回按钮，等这次画完再亮。
        if (payload.phase === 'done' || !pendingReplyMessage) return;
        if (Number(pendingReplyMessage.message && pendingReplyMessage.message.id) !== Number(payload.messageId)) return;
        const again = nextFloorArrival(pendingReplyMessage.message);
        if (again && again.images) waitStage.holdFloorImages(again.images);
    }

    function openLive2dManager(character = '') {
        state.live2dEditor?.close(true);
        const win = options.global || globalThis;
        let storage; try { storage = win.localStorage; } catch { /* 编辑器会报告保存错误 */ }
        const settings = state.activeSettings;
        const scope = settings ? rememberAssetScope(settings, getSillyTavernContext(win)).assetScopeKey || '' : resolveAssetScope(getSillyTavernContext(win)).key;
        const assets = settings ? draftEffectiveAssets(settings) : state.activeReader?.snapshot?.readerSettings?._sceneAssets || {};
        const current = state.activeReader || { dom: { overlay: settings?.dom?.root }, snapshot: { content: {} } };
        state.live2dEditor = openLive2dPanel(current, storage, () => {
            if (state.activeSettings) rerenderSettings();
            if (state.activeReader) rerenderActiveReader();
        }, { root: current.dom?.overlay || settings?.dom?.root, scope, scopeLabel: settings?.asyncState?.assetScopeLabel || '当前角色卡', character, characters: assets.characters || {}, moodGroups: assets.moodGroups, onClose: () => { state.live2dEditor = null; } });
        return state.live2dEditor;
    }

    async function handleReaderAction(action) {
        if (!state.activeReader) return { ok: false, reason: 'reader-not-open' };
        const normalizedAction = String(action || '').trim();
        if (state.activeReader.titleGate && normalizedAction !== 'settings' && normalizedAction !== 'close') {
            return { ok: false, reason: 'title-screen' };
        }
        state.activeReader.lastAction = normalizedAction;
        if (PROGRESS_NAV_ACTIONS.has(normalizedAction)) armReadingProgress(state.activeReader);

        if (normalizedAction === 'live2d-settings') {
            const name = state.activeReader.snapshot.content.spriteCharacter || state.activeReader.snapshot.content.speaker || '';
            openSettings({ tab: 'chars', page: 'chars' });
            return openLive2dManager(name);
        }
        if (normalizedAction === 'auto-play') {
            const player = state.activeReader.autoPlayer;
            return { ok: true, ...player.toggle() };
        }
        if (normalizedAction === 'generate-assets') {
            return runManualAssetGeneration();
        }
        if (normalizedAction === 'settings') {
            return state.activeReader.controller.openSettings();
        }
        if (normalizedAction === 'hide') {
            return state.activeReader.controller.toggleHidden();
        }
        if (normalizedAction === 'close') {
            return state.activeReader.controller.close();
        }
        // 地点栏 ♪：点音符展开曲名；换一首在当前情绪池里轮到下一首，并保持展开。
        if (normalizedAction === 'bgm-note') {
            const open = toggleBgmNote(state.activeReader.dom?.overlay);
            return open === null ? { ok: false, reason: 'bgm-not-playing' } : { ok: true, expanded: open };
        }
        if (normalizedAction === 'bgm-next') {
            const skipped = skipBgmTrack();
            if (!skipped || !skipped.track) return { ok: false, reason: 'bgm-not-playing' };
            applyBgmNoteToDom(skipped.root, skipped.track, { open: true });
            return { ok: true, track: skipped.track.name };
        }
        if (normalizedAction === 'toggle-record-menu' || ['map', 'diary', 'inventory', 'relationships', 'favor', 'combat', 'origin'].includes(normalizedAction)) {
            const current = state.activeReader;
            const hud = current.snapshot?.content?.statusHud;
            const settings = current.snapshot?.readerSettings;
            const overlay = current.dom?.overlay;
            const host = overlay?.querySelector?.('#igs-status-hud');
            const arrow = host?.querySelector?.('.igs-hud-entry-arrow');
            const menu = host?.querySelector?.('#igs-hud-record-menu');
            if (!hud?.enabled || (!hud.character && !hud.location && !hud.hero && !hud.alwaysShow) || settings?.statusHud?.collapsed || !current.toolbarCollapsed
                || overlay?.classList?.contains('igs-options-visible') || !host || !menu || host.classList?.contains('igs-hud-collapsed'))
                return { ok: false, reason: 'record-entry-not-visible' };
            if (normalizedAction === 'toggle-record-menu') {
                if (anyPanelOpen(current.dom)) return { ok: false, reason: 'panel-open' };
                const expanded = menu.hasAttribute('hidden');
                if (expanded) menu.removeAttribute('hidden');
                else menu.setAttribute('hidden', '');
                arrow?.setAttribute('aria-expanded', String(expanded));
                return { ok: true, expanded };
            }
            if (normalizedAction === 'map' && !hud.character && !hud.location && !hud.alwaysShow) return { ok: false, reason: 'record-entry-not-visible' };
            if (normalizedAction === 'favor' && !hud.favorData && !(hud.metrics || []).some(metric => /好感/.test(String(metric?.label || '')))) return { ok: false, reason: 'favor-bar-missing' };
            if (normalizedAction === 'combat' && !combatBattleOn(settings?.combatExpansion)) return { ok: false, reason: 'combat-disabled' };
            if (anyPanelOpen(current.dom)) return { ok: false, reason: 'panel-open' };
            if (!menu.hasAttribute('hidden')) {
                menu.setAttribute('hidden', '');
                arrow?.setAttribute('aria-expanded', 'false');
                arrow?.focus?.();
            }
            if (normalizedAction === 'combat') {
                ensureReaderFeatureStyle(overlay.ownerDocument, 'panels');
                ensureReaderFeatureStyle(overlay.ownerDocument, 'combat-deck');
                return current.dom.combatDeckController.open(overlay);
            }
            ensureReaderFeatureStyle(overlay.ownerDocument, 'panels');
            return normalizedAction === 'map'
                ? current.dom.mapController.open(overlay, settings, current.snapshot?.content?.sceneLocation, current.snapshot?.content?.sceneTime, current.snapshot?.content?.sceneWeather, current.snapshot?.content?.sceneMapContext)
                : normalizedAction === 'origin'
                    ? current.dom.originPageController.open(overlay)
                    : current.dom.recordController.open(overlay, settings, normalizedAction);
        }
        if (normalizedAction === 'toggle-status-hud') {
            return state.activeReader.controller.toggleStatusHud();
        }
        if (normalizedAction === 'toggle-bar') {
            return state.activeReader.controller.toggleToolbar();
        }
        if (normalizedAction === 'prev') {
            // 窄屏阅读模式弹出选项时列表是隐藏的：上一页先收起选项、露出刚才在看的内容，不再往回退。
            const optionBox = state.activeReader.logBase && state.activeReader.dom?.overlay?.querySelector?.('#igs-option-bubbles');
            if (optionBox && !optionBox.hasAttribute('hidden')) {
                hideOptionBubbles(optionBox);
                // 论坛体：收起选项就停在帖子底部，不再往回退一批。
                if (state.activeReader.forumBase || state.activeReader.commBase || state.activeReader.dom.overlay.getAttribute('data-igs-log-reader') !== 'on') {
                    return { ok: true, moved: false, reason: 'option-bubbles-hidden', index: state.activeReader.index };
                }
            }
            const batch = state.activeReader.logBase ? logPrev(state.activeReader) : null;
            return batch || moveReaderSegment(-1);
        }
        if (normalizedAction === 'next') {
            const current = state.activeReader;
            if (cancelTypewriter(current.dom && current.dom.text, { finish: true })) {
                return {
                    ok: true,
                    moved: false,
                    reason: 'typewriter-completed',
                    index: current.index,
                };
            }
            if (advanceChatReveal(current.dom && current.dom.overlay)) {
                return { ok: true, moved: false, reason: 'chat-revealed', index: current.index };
            }
            if (isReaderLastPage(current.snapshot) && handleOptionBubbleBlankClick(current, current.snapshot)) {
                return { ok: true, moved: false, reason: 'option-bubbles-toggled', index: current.index };
            }
            // 窄屏阅读模式：一次出一批；楼尾照旧进下一楼。
            if (current.logBase) {
                const batch = logNext(current);
                if (batch) return batch;
            }
            // 读到最后一页：后面还有楼就接着进下一楼。不只看 turnOffset：新楼生成时阅读器没跟过去（设置开着、
            // 生成没走阅读器等），turnOffset 仍是 0，后面却已经有楼了。
            if (isReaderLastPage(current.snapshot) && (Number(current.turnOffset) > 0
                || (!current.awaitingReply && current.streamPhase !== 'streaming'))) {
                const moved = await moveReaderTurn(1, { quiet: true });
                if (moved.reason !== 'turn-not-found') return moved;
            }
            return moveReaderSegment(1);
        }
        if (normalizedAction === 'first-page') {
            return jumpReaderSegment(0);
        }
        if (normalizedAction === 'last-page') {
            return jumpReaderSegment(Number.MAX_SAFE_INTEGER);
        }
        if (normalizedAction === 'clear-cg') {
            return clearCurrentIllustration();
        }
        if (normalizedAction === 'clear-floor-cg') {
            return clearFloorIllustrations();
        }
        if (normalizedAction === 'reroll-cg') {
            return rerollCurrentIllustration();
        }
        if (normalizedAction === 'retry-failed-cg') {
            return rerollCurrentIllustration({ skipConfirm: true });
        }
        if (normalizedAction === 'consistency-cg') {
            return redrawCurrentConsistency();
        }
        // 工具栏「人物状态」：仅在卡牌战斗开启（非纯日常模式）时打开人物状态面板；未开启卡片战斗时不显示、不打开。
        if (normalizedAction === 'combat-status') {
            const current = state.activeReader;
            if (!combatBattleOn(current.snapshot?.readerSettings?.combatExpansion)) return { ok: false, reason: 'combat-disabled' };
            if (anyPanelOpen(current.dom)) return { ok: false, reason: 'panel-open' };
            const overlay = current.dom?.overlay;
            if (!overlay || !current.dom?.combatDeckController) return { ok: false, reason: 'combat-entry-missing' };
            ensureReaderFeatureStyle(overlay.ownerDocument, 'panels');
            ensureReaderFeatureStyle(overlay.ownerDocument, 'combat-deck');
            return current.dom.combatDeckController.open(overlay);
        }
        if (normalizedAction === 'combat-resume') return resumeCombatFromReader();
        if (normalizedAction === 'cg-gallery') {
            return openCgGallery();
        }
        if (normalizedAction === 'mini-games') {
            return toggleMiniGames();
        }
        if (normalizedAction === 'fill-item-images') {
            return runFillItemImages();
        }
        if (normalizedAction === 'tts-replay') {
            return replayTts();
        }
        if (normalizedAction === 'log-chain') {
            const rs = state.activeReader.snapshot.readerSettings || {};
            const kind = readerKindOf(state.activeReader);
            if (kind === 'comm') return saveReaderSettingsPatch({ commReader: { ...(rs.commReader || {}), chain: !commSettingsOf(rs).chain } });
            if (kind === 'forum') return saveReaderSettingsPatch({ forumReader: { ...(rs.forumReader || {}), chain: !forumSettingsOf(rs).chain } });
            return kind === 'chat'
                ? saveReaderSettingsPatch({ chatReader: { ...(rs.chatReader || {}), chain: !chatSettingsOf(rs).chain } })
                : saveReaderSettingsPatch({ logReader: { ...(rs.logReader || {}), chain: !logSettingsOf(rs).chain } });
        }
        if (normalizedAction === 'log-mode') {
            const rs = state.activeReader.snapshot.readerSettings || {};
            const turnOn = !normalizeLogReaderSettings(rs.logReader).on;
            return saveReaderSettingsPatch(turnOn
                ? { logReader: { ...(rs.logReader || {}), on: true }, chatReader: { ...(rs.chatReader || {}), on: false }, forumReader: { ...(rs.forumReader || {}), on: false }, commReader: { ...(rs.commReader || {}), on: false } }
                : { logReader: { ...(rs.logReader || {}), on: false } });
        }
        if (normalizedAction === 'chat-mode') {
            const rs = state.activeReader.snapshot.readerSettings || {};
            const turnOn = !normalizeChatReaderSettings(rs.chatReader).on;
            return saveReaderSettingsPatch(turnOn
                ? { chatReader: { ...(rs.chatReader || {}), on: true }, logReader: { ...(rs.logReader || {}), on: false }, forumReader: { ...(rs.forumReader || {}), on: false }, commReader: { ...(rs.commReader || {}), on: false } }
                : { chatReader: { ...(rs.chatReader || {}), on: false } });
        }
        if (normalizedAction === 'forum-mode') {
            const rs = state.activeReader.snapshot.readerSettings || {};
            const turnOn = !normalizeForumReaderSettings(rs.forumReader).on;
            return saveReaderSettingsPatch(turnOn
                ? { forumReader: { ...(rs.forumReader || {}), on: true }, logReader: { ...(rs.logReader || {}), on: false }, chatReader: { ...(rs.chatReader || {}), on: false }, commReader: { ...(rs.commReader || {}), on: false } }
                : { forumReader: { ...(rs.forumReader || {}), on: false } });
        }
        if (normalizedAction === 'comm-mode') {
            const rs = state.activeReader.snapshot.readerSettings || {};
            const turnOn = !commSettingsOf(rs).on;
            return saveReaderSettingsPatch(turnOn
                ? { commReader: { ...(rs.commReader || {}), on: true }, logReader: { ...(rs.logReader || {}), on: false }, chatReader: { ...(rs.chatReader || {}), on: false }, forumReader: { ...(rs.forumReader || {}), on: false } }
                : { commReader: { ...(rs.commReader || {}), on: false } });
        }
        if (normalizedAction === 'tts-reroll') {
            return rerollTts();
        }
        if (normalizedAction === 'regen') {
            return generateOrRegenerate();
        }
        if (normalizedAction === 'rescan') {
            return reloadActiveReader();
        }
        if (normalizedAction === 'save') {
            return saveCurrentImage();
        }
        if (['prev-turn', 'next-turn'].includes(normalizedAction)) {
            return moveReaderTurn(normalizedAction === 'prev-turn' ? -1 : 1);
        }
        // 工具栏按钮 id 沿用 first-turn（用户的工具栏排序 / 固定记的是 id），功能改为打开目录。
        if (normalizedAction === 'first-turn' || normalizedAction === 'turn-index') {
            return openTurnIndex();
        }
        if (normalizedAction === 'turn-first' || normalizedAction === 'turn-latest') {
            return jumpToPosition({ edge: normalizedAction === 'turn-first' ? 'first' : 'latest' });
        }
        if (normalizedAction === 'resume-reading') {
            return resumeReading();
        }
        if (normalizedAction === 'skip-read') {
            return skipToUnread();
        }
        if (normalizedAction === 'quick-save') {
            const slot = quickSaveReading();
            writeToast(slot ? `已快速存档：${positionLabel(slot)}` : '存档失败');
            return { ok: Boolean(slot), slot };
        }
        if (normalizedAction === 'quick-load') {
            const quick = readingProgress.getQuick();
            if (!quick) { writeToast('还没有快速存档'); return { ok: true, moved: false, reason: 'no-quick-save' }; }
            return jumpToPosition({ pos: quick });
        }
        if (normalizedAction === 'sprite-edit') {
            const overlay = state.activeReader.dom && state.activeReader.dom.overlay;
            // 窄屏阅读模式没有立绘：调整的是 log 头像的取景。
            if (overlay && state.activeReader.logReaderActive && state.activeReader.forumBase) return { ok: true, log: true };
            if (overlay && state.activeReader.logReaderActive && (state.activeReader.chatBase ? toggleChatEdit(overlay) : toggleLogEdit(overlay))) return { ok: true, log: true };
            if (overlay && !enterLivePortraitEdit(overlay, buildSpriteEditContext()) && !enterCgPortraitEdit(overlay, buildSpriteEditContext()) && !enterCastSlotEdit(overlay, state.activeReader, buildSpriteEditContext())) enterSpriteEditMode(overlay, state.activeReader, buildSpriteEditContext());
            return { ok: true };
        }
        if (normalizedAction === 'db-panel') {
            const db = state.activeReader.dom && state.activeReader.dom.dbController;
            if (db) db.toggle(
                state.activeReader.dom.overlay,
                state.activeReader.snapshot && state.activeReader.snapshot.readerSettings,
            );
            return { ok: true };
        }

        return { ok: false, reason: 'unknown-reader-action', action: normalizedAction };
    }

    // 快速连翻：距上次整页渲染不到 PAGE_RENDER_GAP_MS 只记页码，到点按最后停的那页渲染一次；中间页不放演出、不起音效。
    function renderTurnedPage(current) {
        if (current.pageRenderTimer) return;
        const wait = PAGE_RENDER_GAP_MS - (Date.now() - (current.pageRenderAt || 0));
        if (wait <= 0) {
            current.pageRenderAt = Date.now();
            rerenderActiveReader();
            return;
        }
        current.pageRenderTimer = setTimeout(() => {
            current.pageRenderTimer = 0;
            if (state.activeReader !== current) return;
            current.pageRenderAt = Date.now();
            rerenderActiveReader();
        }, wait);
    }

    function moveReaderSegment(delta) {
        if (!state.activeReader) return { ok: false, reason: 'reader-not-open' };
        const segments = state.activeReader.snapshot && state.activeReader.snapshot.content
            ? state.activeReader.snapshot.content.segments || []
            : [];
        const maxIndex = Math.max(0, segments.length - 1);
        const nextIndex = Math.max(0, Math.min(maxIndex, Number(state.activeReader.index || 0) + delta));
        if (nextIndex === state.activeReader.index) {
            writeToast(delta > 0 ? '已经是最后一段' : '已经是第一段');
            return {
                ok: true,
                moved: false,
                index: state.activeReader.index,
                progress: state.activeReader.snapshot && state.activeReader.snapshot.content
                    ? state.activeReader.snapshot.content.progress
                    : '',
            };
        }
        state.activeReader.index = nextIndex;
        state.activeReader.autoPlayer?.refresh();
        renderTurnedPage(state.activeReader);
        playReaderUiSfx('page');
        return {
            ok: true,
            moved: true,
            index: state.activeReader.index,
            progress: state.activeReader.snapshot.content.progress,
        };
    }

    function jumpReaderSegment(targetIndex) {
        if (!state.activeReader) return { ok: false, reason: 'reader-not-open' };
        const segments = state.activeReader.snapshot && state.activeReader.snapshot.content
            ? state.activeReader.snapshot.content.segments || []
            : [];
        const maxIndex = Math.max(0, segments.length - 1);
        const nextIndex = Math.max(0, Math.min(maxIndex, Number(targetIndex) || 0));
        if (nextIndex === state.activeReader.index) {
            return { ok: true, moved: false, index: state.activeReader.index };
        }
        state.activeReader.index = nextIndex;
        state.activeReader.autoPlayer?.refresh();
        rerenderActiveReader();
        return { ok: true, moved: true, index: state.activeReader.index };
    }

    function rerenderActiveReader(optionsForRender = {}) {
        if (!state.activeReader) return { ok: true, reason: 'reader-not-open' };
        // Veridis 等关键词过滤插件在生成结束后异步写回 DOM，用 readLiveVisibleText
        // 拿当前最新渲染文本，确保翻页/重渲染时阅读器反映真实替换后的词。
        const freshVisible = readLiveVisibleText(state.activeReader);
        if (freshVisible) state.activeReader.payload.visibleText = freshVisible;
        // 普通设置保存必须保留当前 reader mode；只有 openMode 设置本身变化时才同步切换。
        // 确保 readerSettings 与立绘位置始终来自同一个 mode，避免 spriteLayouts 取错 key。
        const syncModeFromSettings = optionsForRender.syncModeFromSettings === true;
        const baseSnapshot = resolveRenderConfig(state.activeReader.mode);
        const nextMode = syncModeFromSettings
            ? normalizeReaderMode(
                firstDefined(baseSnapshot.bridge.openMode, state.activeReader.mode),
                baseSnapshot.bridge,
            )
            : normalizeReaderMode(state.activeReader.mode, baseSnapshot.bridge);
        // 模式没变时第二次读取结果完全相同；整份配置克隆 + 整理随素材库变大，翻页时省掉这一遍。
        const unified = nextMode === state.activeReader.mode ? baseSnapshot : resolveRenderConfig(nextMode);
        const readerSettings = normalizeReaderSettingsCached(unified.readerSettings, unified.bridge.vnTheme);
        attachBridgeReaderExtras(readerSettings, unified.bridge);
        const snapshot = buildReaderSnapshot(state.activeReader.payload, nextMode, readerSettings, state.activeReader.index);
        if (!snapshot.content.segments.length) {
            closeReader({ keepSettings: true });
            return { ok: false, reason: 'no-readable-text' };
        }
        state.activeReader.mode = nextMode;
        syncReaderMountForMode(state.activeReader, nextMode);
        state.activeReader.snapshot = snapshot;
        waitStage.syncSettings(readerSettings.waitStage);
        if (waitStage.isOpen() && !waitStage.isPlaying() && readerSettings.waitStage && readerSettings.waitStage.cgEnabled) {
            void prepareWaitCgForWait(state.activeReader, { allowGenerate: false });
        }
        updateMountedReader(snapshot);
        readerStaleBehindSettings = false;
        return { ok: true };
    }

    // 切轮只换阅读源，不调用宿主跳楼：/chat-jump 到截断范围外的旧楼会让酒馆把中间楼层全部渲染出来。
    async function moveReaderTurn(delta, { quiet = false } = {}) {
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        const getAdjacentMessage = typeof options.getAdjacentMessage === 'function'
            ? options.getAdjacentMessage
            : null;
        const currentMessageId = currentTurnMessageId(current);
        if (currentMessageId == null || !getAdjacentMessage) {
            writeToast('暂时无法读取聊天记录，无法切换楼层');
            return { ok: true, moved: false, reason: 'turn-switch-host-required' };
        }
        const target = await getAdjacentMessage(currentMessageId, delta);
        if (!target) {
            if (!quiet) writeToast(delta > 0 ? '没有下一楼' : '没有上一楼');
            return { ok: true, moved: false, reason: 'turn-not-found', messageId: currentMessageId };
        }
        const nextOffset = Math.max(0, (Number(current.turnOffset) || 0) - Number(delta));
        return openReaderTurn(current, target, nextOffset, delta > 0 ? '已切到下一楼' : '已切到上一楼');
    }

    function currentTurnMessageId(current) {
        return current.contentMessageId != null
            ? current.contentMessageId
            : (current.snapshot && current.snapshot.messageId);
    }

    async function openReaderTurn(current, target, nextOffset, toast) {
        if (typeof options.openViewerFromMessage !== 'function') {
            return { ok: false, reason: 'missing-open-viewer-handler', messageId: target.id };
        }
        // 内嵌：容器留在最新 AI 楼层原地换源；历史轮次只读文字，不收集 provider 图片、不扫不可见 DOM、不开轮询。
        const embedded = isEmbeddedReaderMode(current.mode);
        // 切轮是用户动作：新开的阅读器直接开始记进度，不出续读提示。
        progressRuntime.navigating = true;
        let result;
        try {
            result = await recoverOperation(() => options.openViewerFromMessage(target.id, current.mode, embedded
                ? { startAtEnd: false, message: target, replaceActive: true, skipImageCollection: nextOffset > 0, turnOffset: nextOffset, skipTitle: true }
                : { startAtEnd: false, message: target, turnOffset: nextOffset, skipTitle: true }), {
                    signal: readerRecoveryController.signal,
                    isActive: () => Boolean(state.activeReader), global: options.global || globalThis });
        } finally {
            progressRuntime.navigating = false;
        }
        if (result && result.ok !== false) {
            if (state.activeReader) armReadingProgress(state.activeReader);
            writeToast(toast);
            return { ok: true, moved: true, messageId: target.id, reader: result.reader };
        }
        return {
            ok: false,
            moved: false,
            reason: result && result.reason || 'turn-open-failed',
            messageId: target.id,
        };
    }

    // ── 阅读进度 ──
    // 只在用户动过（翻页、切轮、跳转）之后才记位置：刚打开停在最新楼不算，否则会把上次的书签冲掉。
    function armReadingProgress(current) {
        if (!current || current.progressArmed) return;
        current.progressArmed = true;
    }

    function noteReadingProgress(current, snapshot) {
        if (!current || !current.progressArmed || current.titleGate) return;
        const content = snapshot && snapshot.content;
        const segments = content && Array.isArray(content.segments) ? content.segments : [];
        const id = Number(currentTurnMessageId(current));
        if (!Number.isInteger(id) || !segments.length) return;
        const page = Math.max(0, Math.min(segments.length - 1, Number(current.index) || 0));
        const key = `${id}:${page}:${segments.length}`;
        if (current.progressNotedKey === key) return;
        current.progressNotedKey = key;
        readingProgress.notePage({
            id,
            page,
            total: segments.length,
            text: segmentText(segments[page]),
            floorText: content.fullText,
            place: content.sceneLocation,
        });
    }

    async function listTurnsSafe() {
        if (typeof options.listTurns !== 'function') return [];
        try {
            const turns = await options.listTurns();
            if (Array.isArray(turns)) lastTurnList = turns;
            return Array.isArray(turns) ? turns : [];
        } catch (error) {
            return [];
        }
    }

    // 跳到某楼某页。target：{ id, page } / { edge: 'first'|'latest' } / { pos }（记下的位置：楼没了退到前一楼，按页首指纹找页）。
    // 只换阅读源，不调宿主跳楼。
    async function jumpToPosition(target = {}, { fromWait = false } = {}) {
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        const turns = await listTurnsSafe();
        if (!turns.length) {
            writeToast('暂时无法读取聊天记录，无法切换楼层');
            return { ok: true, moved: false, reason: 'turn-switch-host-required' };
        }
        const ids = turns.map((turn) => Number(turn && turn.id));
        const pos = target.pos || null;
        let index = -1;
        let note = '';
        if (pos) {
            const floor = resolvePositionFloor(pos, ids);
            index = floor.index;
            if (floor.reason === 'missing') note = `原来的第 ${pos.id} 楼已不存在，退到第 ${ids[index]} 楼`;
        } else if (target.edge) {
            index = target.edge === 'first' ? 0 : ids.length - 1;
        } else {
            index = ids.indexOf(Number(target.id));
        }
        if (index < 0) {
            writeToast(`没有第 ${target.id} 楼`);
            return { ok: true, moved: false, reason: 'turn-not-found' };
        }
        if (state.activeReader !== current) return { ok: false, reason: 'reader-changed' };
        armReadingProgress(current);
        const targetId = ids[index];
        const returnToLatest = Number(current.turnOffset) > 0 && index === ids.length - 1;
        if (targetId !== Number(currentTurnMessageId(current)) || fromWait || returnToLatest) {
            const toast = index === ids.length - 1 ? '已到最新楼' : index === 0 ? '已回到第一楼' : `已跳到第 ${targetId} 楼`;
            // 等待时也允许重开当前已完成楼：把它作为历史阅读源，后续 token 不再盖回等待层。
            const offset = Math.max(fromWait ? 1 : 0, ids.length - 1 - index);
            const result = await openReaderTurn(current, turns[index], offset, toast);
            if (!result.moved) return result;
        }
        const reader = state.activeReader;
        if (!reader) return { ok: false, reason: 'reader-not-open' };
        const content = reader.snapshot && reader.snapshot.content || {};
        let page = Math.max(0, Number(target.page) || 0);
        if (pos && !note) {
            const resolved = resolvePositionPage(pos, content.segments, content.fullText);
            page = resolved.page;
            if (resolved.reason === 'changed') note = `第 ${targetId} 楼内容变了，从第 1 页读`;
            else if (resolved.reason === 'repaged' || resolved.reason === 'clamped') note = '分页变了，已尽量回到原来的位置';
        } else if (pos) {
            page = 0;
        }
        if (page !== reader.index) jumpReaderSegment(page);
        if (pos) writeToast(note || `续读 ${positionLabel({ id: targetId, page: reader.index })}`);
        else if (note) writeToast(note);
        return { ok: true, moved: true, messageId: targetId, page: reader.index };
    }

    // 上次位置之后是否还有没读完的：上次楼到最新楼之前有未读 / 读了一半的楼，或上次就停在最新楼且还没读完、比现在这页靠后。
    function hasUnreadSince(last, ids, currentPage) {
        if (!last || !ids.length) return false;
        const latest = ids[ids.length - 1];
        if (ids.some((id) => id >= last.id && id < latest && readingProgress.floorState(id) !== 'read')) return true;
        return last.id === latest && readingProgress.floorState(latest) !== 'read' && last.page > (Number(currentPage) || 0);
    }

    // 断点续读：上次位置之后还有没读的（unread），或上次是自己翻回旧楼才退出的（back：比读到过的最远处靠前）。
    // 只追最新楼的人两样都不沾，不打扰。
    function resumeKind(last, ids, currentPage) {
        if (!last || !ids.length) return '';
        if (hasUnreadSince(last, ids, currentPage)) return 'unread';
        const far = readingProgress.getFarthest();
        const latest = ids[ids.length - 1];
        return far && ids.includes(last.id) && last.id < latest && last.id < far.id ? 'back' : '';
    }

    // 续读：上次那楼没读完就回原页；已读完就跳到它后面第一处没读的。
    async function resumeReading() {
        const last = readingProgress.getLast();
        if (!last) return { ok: true, moved: false, reason: 'no-bookmark' };
        if (readingProgress.floorState(last.id) === 'read') return skipToUnread(last.id);
        return jumpToPosition({ pos: last });
    }

    // 跳到下一处没读过的地方：从 fromId（默认当前楼）往后找第一页没读的。
    async function skipToUnread(fromId, jumpOptions) {
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        const turns = await listTurnsSafe();
        const ids = turns.map((turn) => Number(turn && turn.id));
        const start = fromId != null && Number.isInteger(Number(fromId)) ? Number(fromId) : Number(currentTurnMessageId(current));
        const partial = readingProgress.load().partial;
        for (const id of ids) {
            if (id < start || readingProgress.floorState(id) === 'read') continue;
            return jumpToPosition({ id, page: partial[id] != null ? partial[id] + 1 : 0 }, jumpOptions);
        }
        writeToast('后面都读过了');
        return { ok: true, moved: false, reason: 'all-read' };
    }

    function openTurnIndex(tab, { host, fromWait = false } = {}) {
        const current = state.activeReader;
        const overlay = current && current.dom && current.dom.overlay;
        if (!overlay || !overlay.ownerDocument) return { ok: false, reason: 'reader-not-open' };
        if (turnIndexPanel && turnIndexPanel.isOpen()) return turnIndexPanel.close();
        ensureReaderFeatureStyle(overlay.ownerDocument, 'panels');
        // 等待期间打开、点击时宿主仍在生成才按历史阅读处理；回复写完后目录还开着时，点「最新」照常读最新楼。
        const waitingNow = () => fromWait && !streamObserver.hasGenerationSettled();
        turnIndexPanel = createTurnIndexPanel(overlay.ownerDocument, {
            progress: readingProgress,
            tab,
            userName: String((getSillyTavernContext(options.global || globalThis) || {}).name1 || ''),
            listTurns: listTurnsSafe,
            snippetOf: (turn) => (turn && (turn.visibleText || getMessagePrimaryText(turn.raw || turn))) || '',
            rawOf: (turn) => getMessagePrimaryText(turn && (turn.raw || turn)) || '',
            linesOf: (turn) => backlogLinesOf(turn),
            avatarOf: (name) => backlogAvatarOf(name, overlay.ownerDocument),
            currentPage: () => (state.activeReader ? Number(state.activeReader.index) || 0 : -1),
            ttsOn: () => Boolean(state.activeReader && normalizeTtsSettings(state.activeReader.snapshot?.readerSettings?.tts).enabled),
            isTurnHidden: (turnId) => isTurnHidden(turnId),
            canSpeak: (line) => {
                const readerSettings = state.activeReader?.snapshot?.readerSettings || {};
                const plan = decideTts({}, { key: '', textType: line.textType, speaker: line.speaker, text: line.text, nsfw: line.nsfw === true }, readerSettings.tts, { sceneAssets: readerSettings._sceneAssets, voices: listSystemVoices(), record: false });
                return Boolean(plan && !plan.skip);
            },
            speak: (line) => {
                const readerSettings = state.activeReader?.snapshot?.readerSettings || {};
                // 原样返回 { ok, done, cancel }：done 在念完 / 被掐掉 / 失败时 resolve 为 { completed, cancelled, failed }。
                return speakTtsLine({ key: '', textType: line.textType, speaker: line.speaker, text: line.text, nsfw: line.nsfw === true }, readerSettings.tts, readerSettings._sceneAssets);
            },
            currentId:() => (state.activeReader ? currentTurnMessageId(state.activeReader) : null),
            onJump: (target) => (state.activeReader ? jumpToPosition(target, { fromWait: waitingNow() }) : null),
            onUnread: () => {
                const far = readingProgress.getFarthest();
                return state.activeReader ? skipToUnread(far ? far.id : 0, { fromWait: waitingNow() }) : null;
            },
            onRewind: (pos) => rewindFromPosition(pos),
            onSaveSlot: (key) => saveReadingSlot(key),
            onQuickSave: () => quickSaveReading(),
            confirm: (message, labels) => pageModal.confirm(message, labels),
            prompt: (message, value) => pageModal.prompt(message, value),
            getTheme: () => readSettingsTheme(),
            setTheme: (settingsTheme) => saveBridgePatch({ settingsTheme }),
        });
        // 内嵌等待时阅读器根节点被隐藏；目录挂在等待层的可见宿主上，回复到达收起等待层时也不会丢掉目录。
        return turnIndexPanel.open(host || overlay);
    }

    // 该楼是否被隐藏（/hide 或总结插件隐藏的旧楼，阅读器照样能读）；查不到按未隐藏。
    function isTurnHidden(turnId) {
        const id = Number(turnId);
        const turn = lastTurnList.find((item) => Number(item && item.id) === id);
        return Boolean(turn && turn.isHidden);
    }

    // 回想用的 NSFW 判定，口径同阅读器：页首之前最近的 [igs-scene] 标签说了算；本楼一个场景标签都没有时，向前最多 3 楼找最近的场景状态。
    function backlogNsfwAt(turn, source) {
        const scenes = extractSceneDirectives(source).directives.filter((d) => d.type === 'scene');
        let inherited = false;
        if (!scenes.length) {
            const index = lastTurnList.findIndex((item) => Number(item && item.id) === Number(turn && turn.id));
            for (let step = 1; index > 0 && step <= 3 && index - step >= 0; step += 1) {
                const previous = lastTurnList[index - step];
                const found = resolveLatestSceneDirective(extractSceneDirectives(getMessagePrimaryText((previous && previous.raw) || previous) || '').directives);
                if (found) { inherited = found.nsfw === true; break; }
            }
        }
        return (offset) => {
            const own = offset >= 0 ? lastBefore(scenes, offset, false) : null;
            return own && own.scene ? own.nsfw === true : inherited;
        };
    }

    // 回想：按阅读器同一套分页拆出这一楼的每一页，page 与阅读器页号对应（点一句可跳回那页）。
    // 每行带 nsfw（该页所在场景是否 NSFW）与 hidden（该楼是否被隐藏）。
    function backlogLinesOf(turn) {
        const current = state.activeReader;
        const readerSettings = (current && current.snapshot && current.snapshot.readerSettings) || {};
        let extracted = {};
        let segments = [];
        try {
            extracted = buildIgsTextPayload(turn && (turn.raw || turn), {
                sourceFilter: current && current.payload && current.payload.sourceFilter,
                virtualRegex: current && current.payload && current.payload.virtualRegex,
                visibleText: turn && turn.visibleText,
                sceneAssets: readerSettings._sceneAssets,
                sentencePaging: readerSettings._sentencePaging,
                dialogueSentencePaging: readerSettings._dialogueSentencePaging,
            }) || {};
            segments = extracted.textSegments || [];
        } catch (_) { segments = []; }
        const pages = segments
            .map((seg) => stripSceneDirectivesInline(String(seg || '').replace(/[\u200B-\u200C\u2060-\u2064]/g, '')).trim())
            .filter(Boolean);
        const hidden = Boolean(turn && turn.isHidden);
        let nsfwAt = () => false;
        let locator = null;
        try {
            const source = String(extracted.markerLayoutSource || getMessagePrimaryText(turn && (turn.raw || turn)) || '');
            nsfwAt = backlogNsfwAt(turn, source);
            locator = createFloorSourceLocator(source);
        } catch (_) { locator = null; }
        let held = -1;
        return pages.map((seg, page) => {
            if (locator) {
                const found = locator.segment(seg, held < 0 ? 0 : held + 1);
                if (found >= 0) held = found;
            }
            return { ...guessTtsLine(seg), page, hidden, nsfw: nsfwAt(held) };
        });
    }

    // 回想头像：状态栏头像优先，没有就裁默认立绘的脸；都没有返回 null（面板显示姓名首字）。
    function backlogAvatarOf(name, doc) {
        const current = state.activeReader;
        const assets = (current && current.snapshot && current.snapshot.readerSettings && current.snapshot.readerSettings._sceneAssets) || {};
        const key = resolveCharacterKey(assets.characters || {}, assets.characterAliases, name) || name;
        if (!current || !key) return null;
        const status = resolveStatusAvatar(assets.statusAvatars, key);
        if (status) return { url: resolveReaderAssetUrl(status, current) };
        const characters = assets.characters || {};
        const sprite = lookupAssetValue(characters[key], '', assets.moodGroups).url;
        const url = sprite ? resolveReaderAssetUrl(sprite, current) : '';
        return url ? { url, crop: resolveRegionCrop({ url }, 'face', 1, doc) } : null;
    }

    // ── 窄屏阅读模式（log 列表）：取数、翻批、朗读在这里，DOM 在 log-reader-layer。──
    // 窄屏或内嵌长屏、开关开着、没开漫画模式时为 true（不看当前页是不是聊天 / 卡片页）。
    // 本页正在直播且手机能亮出（回忆、梦境、聊天页、卡片页里手机收起，不算）：返回直播信息，否则 null。
    function liveOfPage(snapshot) {
        const rs = (snapshot && snapshot.readerSettings) || {};
        const content = (snapshot && snapshot.content) || {};
        const fx = content.fx || {};
        const live = normalizeLiveFxSettings(rs.liveFx);
        if (!live.enabled || !fx.live || (live.muteOnNsfw && content.sceneNsfw === true)) return null;
        if (content.chatPage === true || content.htmlCardPage === true || fx.flashback === true || fx.dream === true) return null;
        return fx.live;
    }

    // 纵向模式里点了直播手机：这段直播按普通直播间看，直播收了（本页不再有直播）自动回到纵向列表。
    function logReaderBase(current, snapshot) {
        current.chatBase = false;
        current.forumBase = false;
        current.commBase = false;
        const overlay = current.dom && current.dom.overlay;
        if (!overlay || !snapshot || !snapshot.readerSettings) return false;
        if (current.logLiveOpen) {
            if (liveOfPage(snapshot)) return false;
            current.logLiveOpen = false;
        }
        const rect = overlay.getBoundingClientRect ? overlay.getBoundingClientRect() : { width: 0, height: 0 };
        const win = overlay.ownerDocument && overlay.ownerDocument.defaultView;
        const phone = Boolean(win && typeof win.matchMedia === 'function' && win.matchMedia(STATUS_HUD_PHONE_MEDIA).matches);
        const probe = { mode: snapshot.mode, embedded: isEmbeddedReaderMode(snapshot.mode), width: rect.width, height: rect.height, phone, comic: isComicModeActive(snapshot.readerSettings) };
        // 线上聊天模式与纵向互斥；都开着（旧存档）时聊天优先。chatBase 只标明是哪一种，logBase 表示任一种阅读模式生效。
        // 论坛体是第三种，同样互斥；旧存档多开时论坛 > 聊天 > 纵向。
        // 通讯模式是第四种，同样互斥；旧存档多开时通讯 > 论坛 > 聊天 > 纵向。
        current.commBase = isLogReaderActive({ settings: snapshot.readerSettings.commReader, ...probe });
        current.forumBase = !current.commBase && isLogReaderActive({ settings: snapshot.readerSettings.forumReader, ...probe });
        current.chatBase = !current.commBase && !current.forumBase && isLogReaderActive({ settings: snapshot.readerSettings.chatReader, ...probe });
        return current.commBase || current.forumBase || current.chatBase || isLogReaderActive({ settings: snapshot.readerSettings.logReader, ...probe });
    }

    // 本楼的 log 行：按分页计划算一次，楼层原文变了（流式、重新生成）才重算。
    function logRowsFor(current, snapshot) {
        const floor = snapshot[preparedFloorKey];
        if (!floor) return null;
        const log = current.logReader || (current.logReader = { rev: 0 });
        if (log.floor !== floor) {
            const rs = snapshot.readerSettings || {};
            const chatOn = normalizeChatShowSettings(rs.chatShow).enabled;
            log.floor = floor;
            log.rev += 1;
            log.key = `${snapshot.messageId}:${log.rev}`;
            log.avatars = new Map();
            log.commPrev = null;
            log.rows = logRowsOf(floor.pages, {
                keyOf: floor.keyOf, userKey: floor.userKey, inherited: floor.inheritedSceneState,
                groupOf: (mood) => resolveMoodGroup(mood, rs._sceneAssets && rs._sceneAssets.moodGroups) || mood,
                showSystemName: normalizeSystemRoleSettings(rs.systemRole).showName,
                // 聊天页、HTML 卡片页由原渲染接管，列表里留一个重播按钮；没开聊天演出时聊天块照对话框转成文字。
                solo: (i) => (parseHtmlCardMarker(floor.segments[i]) >= 0 ? '重看卡片' : chatOn && logChatOf(floor, i) && !logChatSystemOnly(logChatOf(floor, i), rs) ? '重播聊天' : ''),
                textOf: (i) => {
                    const chat = logChatOf(floor, i);
                    if (!chat) return parseChatMarker(floor.segments[i]) >= 0 ? '' : null;
                    if (logChatSystemOnly(chat, rs)) return chat.messages.map((m) => m.text).filter(Boolean).join('\n');
                    return chatOn ? '' : formatChatBlockAsText(chat);
                },
            });
            if (current.commBase) markCommGapRows(log.rows, floor.source);
        }
        return log;
    }

    function logChatOf(floor, i) {
        const at = parseChatMarker(floor.segments[i]);
        return at >= 0 ? floor.chats[at] || null : null;
    }
    // 整段没有真人消息、只有系统角色：与对话框一致，按旁白显示，不开聊天页。
    function logChatSystemOnly(chat, rs) {
        return chat.messages.every((m) => m.kind !== 'msg' || isSystemRole(m.sender, rs.systemRole));
    }

    // 头颈肩头像：跟本页衣服与情绪取立绘（与舞台同一套查找），没有立绘时用状态栏头像。
    function logAvatarOf(current, snapshot, row) {
        const log = current.logReader;
        const floor = log.floor;
        const assets = (snapshot.readerSettings && snapshot.readerSettings._sceneAssets) || {};
        let outfit = '';
        try { outfit = assets.enabled && floor.assets ? floor.assets.outfitFor(row.index, row.speaker).outfit || '' : ''; } catch (_) { outfit = ''; }
        const id = spriteIdentity(row.key, outfit);
        const cacheKey = `${id}\n${row.mood}`;
        if (log.avatars.has(cacheKey)) return log.avatars.get(cacheKey);
        let found = null;
        if (assets.enabled && floor.assets) {
            let raw = '';
            try { raw = floor.assets.sprite(row.speaker, row.mood, outfit).url || ''; } catch (_) { raw = ''; }
            const generated = options.generatedAssets || null;
            const url = isGeneratedAssetUrl(raw) ? (generated ? generated.resolveUrl(raw) : '') : raw;
            // 这个情绪查到的图与默认立绘是同一张（例如只有一张立绘）时按角色取景，避免同一张图各情绪大小不一。
            let base = '';
            if (raw && row.mood) {
                try { base = floor.assets.sprite(row.speaker, '', outfit).url || ''; } catch (_) { base = ''; }
            }
            const ownMood = row.mood && raw !== base;
            // 取景按情绪组存（同组情绪共用一个取景）；legacyKey 是旧版按单个情绪存的键，没调过组取景时沿用。
            if (url) {
                found = {
                    url: resolveReaderAssetUrl(url, current),
                    adjustKey: id,
                    groupKey: ownMood ? `${id}::${row.moodGroup || row.mood}` : '',
                    legacyKey: ownMood ? `${id}::${row.mood}` : '',
                };
            }
        }
        if (!found) {
            const status = resolveStatusAvatar(assets.statusAvatars, row.key);
            if (status) found = { url: resolveReaderAssetUrl(status, current), adjustKey: id, cover: true };
        }
        // 生成图还没读回时不记，下次渲染再查。
        if (found) log.avatars.set(cacheKey, found);
        return found;
    }

    // 名字色的来源：资料里设的主色；没设时取默认服装的默认立绘（所有衣服同一个色），再退到状态栏头像。
    function logNameColorOf(current, snapshot, row) {
        const assets = (snapshot.readerSettings && snapshot.readerSettings._sceneAssets) || {};
        const color = manualNameColor(assets, row.key);
        if (color) return { color };
        const log = current.logReader;
        const cacheKey = `name
${row.key}`;
        if (log.avatars.has(cacheKey)) return log.avatars.get(cacheKey);
        let raw = '';
        if (assets.enabled && log.floor.assets) { try { raw = log.floor.assets.sprite(row.speaker, '').url || ''; } catch (_) { raw = ''; } }
        const generated = options.generatedAssets || null;
        let url = raw && isGeneratedAssetUrl(raw) ? (generated ? generated.resolveUrl(raw) : '') : raw;
        if (raw && !url) return null;
        if (!url) url = resolveStatusAvatar(assets.statusAvatars, row.key) || '';
        const found = url ? { url: resolveReaderAssetUrl(url, current) } : null;
        log.avatars.set(cacheKey, found);
        return found;
    }

    function logTtsLine(row) {
        const snapshot = state.activeReader?.snapshot;
        const floor = snapshot?.[preparedFloorKey];
        const rs = snapshot?.readerSettings || {};
        const page = floor?.pages[row.index];
        return {
            ...ttsPageHint(page, floor?.keyOf, rs),
            key: '', textType: row.kind === 'narr' ? (row.thought ? 'thought' : 'narration') : row.thought ? 'thought' : 'dialogue',
            speaker: row.speaker, text: row.text, nsfw: row.nsfw, context: floor?.text || '', spriteTags: rs._tempSpriteTags,
            whisper: ttsPageWhisper(page, rs),
        };
    }

    // 没开朗读、或这一行按设置不念（旁白关了、User 不念等）时不出 ▶。
    function logCanSpeak(row) {
        const rs = (state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.readerSettings) || {};
        if (!row.text || !normalizeTtsSettings(rs.tts).enabled) return false;
        const plan = decideTts({}, logTtsLine(row), rs.tts, { sceneAssets: rs._sceneAssets, voices: listSystemVoices(), record: false });
        return Boolean(plan && !plan.skip);
    }

    // 往回翻时背景跟着越过中线的那段场景：记下那段的起始行，与当前页同一段就不覆盖。
    function logSceneStart(rows, i) {
        let at = Math.max(0, Math.min(rows.length - 1, i));
        while (at > 0 && !rows[at].scene) at--;
        return at;
    }
    function logSceneRow(current, index) {
        const log = current.logReader;
        if (!log || !log.rows || state.activeReader !== current) return;
        const here = logSceneStart(log.rows, Number(current.index) || 0);
        const start = logSceneStart(log.rows, index);
        const next = start === here ? -1 : start;
        if (next === (log.bgFor === log.key ? log.bgRow : -1)) return;
        log.bgRow = next;
        log.bgFor = log.key;
        rerenderActiveReader();
    }
    // 背景、时段、天气、地点、恐怖度换成那段场景的；CG、演出、配乐仍按当前页。
    const LOG_SCENE_FIELDS = ['backgroundImage', 'backgroundTimed', 'sceneTime', 'sceneWeather', 'sceneLocation', 'sceneDread'];
    function logSceneSnapshot(current, snapshot) {
        const log = current.logReader;
        if (!log || log.bgFor !== log.key || !(log.bgRow >= 0) || log.bgRow === Number(current.index)) return snapshot;
        const cacheKey = `${log.key}:${log.bgRow}`;
        let other = log.bgCache && log.bgCache.key === cacheKey ? log.bgCache.snapshot : null;
        if (!other) {
            try { other = buildReaderSnapshot(current.payload, current.mode, snapshot.readerSettings, log.bgRow); } catch (_) { other = null; }
            log.bgCache = { key: cacheKey, snapshot: other };
        }
        if (!other || !other.content) return snapshot;
        const content = { ...snapshot.content };
        for (const field of LOG_SCENE_FIELDS) content[field] = other.content[field];
        return { ...snapshot, content };
    }

    // 重播一组：组头与续行依次念，前一句念完再念下一句；再点别的 ▶ 时这一组停下。
    let logSpeakToken = 0;
    async function logSpeak(indices) {
        const current = state.activeReader;
        const log = current && current.logReader;
        if (!log) return;
        const token = ++logSpeakToken;
        const rs = current.snapshot.readerSettings || {};
        const list = (Array.isArray(indices) ? indices : [indices]).map((i) => log.rows[i]).filter((row) => row && logCanSpeak(row));
        for (let n = 0; n < list.length; n++) {
            if (token !== logSpeakToken || state.activeReader !== current) return;
            speakTtsLine(logTtsLine(list[n]), rs.tts, rs._sceneAssets);
            if (n === list.length - 1) return;
            const start = Date.now();
            while (!isTtsSpeaking() && token === logSpeakToken && Date.now() - start < LOG_TTS_START_MS) await logWait(80);
            while (isTtsSpeaking() && token === logSpeakToken && Date.now() - start < LOG_TTS_MAX_MS) await logWait(120);
        }
    }

    // 出字完后等朗读：先等它起声（接口可能要先取音频），再等念完；批次中再点一下直接放行。
    async function waitLogTts(current, row) {
        if (!logCanSpeak(row)) return;
        const log = current.logReader;
        const start = Date.now();
        while (!isTtsSpeaking() && !log.skip && Date.now() - start < LOG_TTS_START_MS) await logWait(80);
        while (isTtsSpeaking() && !log.skip && Date.now() - start < LOG_TTS_MAX_MS) await logWait(120);
    }
    // 一批：逐页前进（每页照常放配乐、音效、朗读），出字、念完再走下一页；中途再点一下直接跳到批末。
    async function runLogBatch(current, from) {
        const log = current.logReader;
        if (!log || log.running) return;
        const per = logBatchSize(current);
        const unit = logUnitOf(current);
        const end = nextBatchEnd(log.rows, from, per, logContOf(current));
        const key = log.key;
        log.running = true;
        log.skip = false;
        log.bgRow = -1;
        log.batchStart = from;
        log.batchStartFor = key;
        current.autoPlayer?.refresh();
        try {
            if (per >= 1e6 && ['forum', 'comm'].includes(readerKindOf(current)) && end - 1 > from) {
                log.live = -1;
                current.index = end - 1;
                current.pageRenderAt = Date.now();
                rerenderActiveReader();
                return;
            }
            for (let i = from; i < end; i++) {
                if (state.activeReader !== current || log.key !== key) return;
                if (log.skip) {
                    log.live = -1;
                    current.index = end - 1;
                    rerenderActiveReader();
                    break;
                }
                let last = i;
                if (unit && !log.rows[i].solo) while (last + 1 < end && unit(log.rows, last + 1)) last++;
                log.live = log.rows[i].solo ? -1 : i;
                log.liveEnd = last;
                if (current.index !== i) {
                    current.index = i;
                    current.pageRenderAt = Date.now();
                    rerenderActiveReader();
                } else syncLogLayer(current, current.snapshot);
                if (log.revealing) await log.revealing;
                log.live = -1;
                if (log.rows[i].solo) { log.liveEnd = -1; break; }
                await waitLogTts(current, log.rows[i]);
                // 组内后几行：逐行翻到该行（走页面自己的朗读与去重，每行只念一次），liveEnd 留着让 upto 不回缩。
                for (let n = i + 1; n <= last && !log.skip; n++) {
                    if (state.activeReader !== current || log.key !== key) return;
                    current.index = n;
                    current.pageRenderAt = Date.now();
                    rerenderActiveReader();
                    await waitLogTts(current, log.rows[n]);
                }
                log.liveEnd = -1;
                current.index = last;
                i = last;
                if (i < end - 1 && !log.skip) await logWait(LOG_ROW_GAP_MS);
            }
        } finally {
            log.running = false;
            log.skip = false;
            log.live = -1;
            log.liveEnd = -1;
            if (state.activeReader === current) {
                syncLogLayer(current, current.snapshot);
                current.autoPlayer?.refresh();
            }
        }
    }

    function readerKindOf(current) {
        return current.commBase ? 'comm' : current.forumBase ? 'forum' : current.chatBase ? 'chat' : 'log';
    }
    // 停在这一行时交回原渲染（播聊天演出 / 开卡片）。论坛体的聊天页画成帖内截图，留在列表里不交回。
    function logHandoff(current, snapshot, row) {
        if (!row || !row.solo) return false;
        return !(readerKindOf(current) === 'forum' && snapshot[preparedFloorKey] && logChatOf(snapshot[preparedFloorKey], row.index));
    }

    // 气泡模式一批按「同侧一组」计数、整组一起出现；其余模式逐行。
    function logUnitOf(current) {
        return readerKindOf(current) === 'chat' ? isChatCont : null;
    }
    // 通讯模式不连续播放时，一次点击把同一个人连着说的几行逐行放完，遇到时间跨度或换人才停。
    function logContOf(current) {
        const kind = readerKindOf(current);
        if (kind === 'comm') {
            const s = commSettingsOf(current.snapshot.readerSettings);
            return !s.chain && s.perTap < 1e6 ? commSameSpeaker : null;
        }
        return kind === 'chat' ? isChatCont : null;
    }
    function logBatchSize(current) {
        const rs = current.snapshot.readerSettings;
        const settingsOf = { comm: commSettingsOf, forum: forumSettingsOf, chat: chatSettingsOf, log: logSettingsOf }[readerKindOf(current)];
        return settingsOf(rs).perTap;
    }

    // 下一批；批次中再点一下补完当前出字并跳到批末。返回 null 表示交回原翻页（楼尾进下一楼等）。
    function logNext(current) {
        const log = current.logReader;
        if (!log || !log.rows) return null;
        if (log.running) {
            log.skip = true;
            ({ comm: finishCommReveal, forum: finishForumReveal, chat: finishChatReveal, log: finishLogReveal })[readerKindOf(current)](current.dom && current.dom.overlay);
            return { ok: true, moved: false, reason: 'log-batch-skipped', index: current.index };
        }
        const from = Number(current.index) + 1;
        if (from >= log.rows.length) return null;
        playReaderUiSfx('page');
        void runLogBatch(current, from);
        return { ok: true, moved: true, reason: 'log-batch', index: from };
    }

    // 上一批：退回上一批的起点，列表删到那一批末尾。第一批里再退交回原翻页（提示已是第一段）。
    function logPrev(current) {
        const log = current.logReader;
        if (!log || !log.rows) return null;
        if (log.running) return logNext(current);
        const per = logBatchSize(current);
        const starts = batchStartsUpTo(log.rows, Number(current.index) || 0, per, logContOf(current));
        if (starts.length < 2) return null;
        const target = starts[starts.length - 1] - 1;
        log.batchStart = starts[starts.length - 2];
        log.batchStartFor = log.key;
        current.index = target;
        current.autoPlayer?.refresh();
        rerenderActiveReader();
        playReaderUiSfx('page');
        return { ok: true, moved: true, reason: 'log-batch-back', index: target };
    }

    // 页码进度条：窄屏阅读模式或漫画演出模式下、各自开关开着时显示；拖到哪页就跳到哪页。
    function syncScrubber(current, snapshot) {
        const rs = snapshot.readerSettings || {};
        const on = current.logBase ? rs[{ comm: 'commReader', forum: 'forumReader', chat: 'chatReader', log: 'logReader' }[readerKindOf(current)]]?.scrubber === true : isComicModeActive(rs) && rs.comicMode?.scrubber === true;
        const total = (snapshot.content && snapshot.content.segments || []).length;
        syncPageScrubber(current.dom.overlay, on && !current.hidden ? {
            index: current.index, total,
            onSeek: (page) => { if (state.activeReader === current) jumpReaderSegment(page); },
        } : null);
    }

    // 每次渲染后同步 log 层。当前页是聊天 / 卡片页时让开，交给原渲染。
    function syncLogLayer(current, snapshot) {
        const overlay = current.dom && current.dom.overlay;
        const log = current.logReader;
        const kind = readerKindOf(current);
        const chat = kind === 'chat';
        // 先收起没启用的那两种（收起会摘掉共用的开关属性），再同步启用的。
        if (kind !== 'comm') syncCommReader(overlay, null);
        if (kind !== 'forum') syncForumReader(overlay, null);
        if (kind !== 'chat') syncChatReader(overlay, null);
        if (kind !== 'log') syncLogReader(overlay, null);
        const sync = { comm: syncCommReader, forum: syncForumReader, chat: syncChatReader, log: syncLogReader }[kind];
        if (!overlay || !log || !log.rows || !current.logBase) { sync(overlay, null); return; }
        const index = Math.max(0, Math.min(log.rows.length - 1, Number(current.index) || 0));
        if (logHandoff(current, snapshot, log.rows[index])) { sync(overlay, null); return; }
        const rs = snapshot.readerSettings || {};
        // personaOf：说话人 → 表情包性格标签，来自数值系统的特质（没启用时为空，挑图退回种子哈希）。
        const stickers = { ...normalizeStickerSettings(rs.stickers), personaOf: (name) => { try { return personaOfTraits(typeof options.traitNamesOf === 'function' ? options.traitNamesOf(name) : null); } catch (error) { return []; } } };
        const settings = kind === 'comm' ? commSettingsOf(rs) : kind === 'forum' ? { ...forumSettingsOf(rs), stickers } : chat ? { ...chatSettingsOf(rs), adjust: normalizeLogReaderSettings(rs.logReader).adjust, stickers } : logSettingsOf(rs);
        const manga = normalizeMangaFxSettings(rs.mangaFx);
        const anyManga = { ...manga, enabled: true };
        // 论坛体是纯文字帖：文字特效 {抖:…} 只留内容，不做动效。
        const html = createLogHtml(kind === 'forum' ? { ...snapshot, readerSettings: { ...rs, textFx: { ...rs.textFx, enabled: false } } } : snapshot);
        // 跳页（目录、续读、最后一页）后没有批次记录：按当前页推出所在那一批的起点。
        const inBatch = log.batchStart <= index && index < nextBatchEnd(log.rows, log.batchStart, settings.perTap, logContOf(current));
        if (!inBatch || log.batchStartFor !== log.key) {
            const starts = batchStartsUpTo(log.rows, index, settings.perTap, logContOf(current));
            log.batchStart = starts[starts.length - 1];
            log.batchStartFor = log.key;
        }
        if (kind === 'comm') {
            log.revealing = syncCommLayer(current, snapshot, { overlay, log, index, settings }).revealing;
            return;
        }
        if (kind === 'forum') {
            log.revealing = syncForumLayer(current, snapshot, { overlay, log, index, settings, html }).revealing;
            return;
        }
        const { skin, tone } = logSkinOf(rs);
        const result = sync(overlay, {
            theme: chat && settings.followTheme ? resolveChatTheme(rs.dialogSkin) : null,
            floorKey: log.key,
            rows: log.rows,
            upto: log.fresh ? -1 : Math.max(index, log.liveEnd >= 0 ? log.liveEnd : -1),
            batchStart: log.batchStart,
            live: log.live == null ? -1 : log.live,
            liveEnd: log.liveEnd == null ? -1 : log.liveEnd,
            running: Boolean(log.running),
            more: index < log.rows.length - 1,
            sound: chat ? normalizeChatShowSettings(rs.chatShow).sound : null,
            settings, skin, tone,
            fonts: logFontsOf(snapshot),
            textEffect: dialogTextEffectCss(rs),
            hidden: Boolean(current.hidden),
            avatarOf: (row) => logAvatarOf(current, snapshot, row),
            nameColorOf: (row) => logNameColorOf(current, snapshot, row),
            nameColorSig: JSON.stringify((rs._sceneAssets && rs._sceneAssets.characterNameColors) || {}),
            symbolOf: (row) => (settings.emotion === 'off' || row.nsfw || !row.mood ? '' : pickMangaSymbol(row.mood, manga)),
            chipKindOf: (row) => (row.mood ? pickMangaSymbol(row.mood, anyManga) : ''),
            htmlOf: html,
            canSpeak: logCanSpeak,
            cardsOf: (row) => logCardsOf(log.floor.pages[row.index], rs),
            onTap: () => {
                const live = state.activeReader;
                if (live !== current || overlay.getAttribute('data-igs-cg-only') === '1') return;
                if (current.hidden) { current.controller.toggleHidden(); return; }
                if (state.activeSettings) { closeSettings(); return; }
                if (handleOptionBubbleBlankClick(current, current.snapshot)) return;
                void handleReaderAction('next');
            },
            liveRoom: liveOfPage(snapshot),
            onLiveRoom: () => {
                if (state.activeReader !== current) return;
                current.logLiveOpen = true;
                rerenderActiveReader();
            },
            onPlay: (i) => logSpeak(i),
            onReplay: (i) => { if (state.activeReader === current) jumpReaderSegment(i); },
            onSceneRow: (i) => logSceneRow(current, i),
            unified: Boolean(rs._sceneAssets && rs._sceneAssets.unifiedSpriteLayout === true),
            onSaveAdjust: (adjust, unified) => {
                // 「统一」与立绘设置的「统一角色立绘位置」是同一个开关。
                if (typeof unified === 'boolean' && unified !== Boolean(rs._sceneAssets && rs._sceneAssets.unifiedSpriteLayout === true)) {
                    saveBridgePatch((bridge) => ({ sceneAssets: { ...(bridge.sceneAssets || {}), unifiedSpriteLayout: unified } }));
                }
                return saveReaderSettingsPatch({ logReader: { ...(rs.logReader || {}), adjust } });
            },
        });
        log.revealing = result.revealing;
    }

    // 通讯模式：取上一 AI 楼末尾 + 紧随的用户发言（共约 3 条），用于无缝承接在新楼开头。
    function commTailFor(current, snapshot, { log, settings, byRow, messageId }) {
        if (!settings.chainTail || messageId <= 0) return [];
        const ctx = getSillyTavernContext(options.global || globalThis) || {};
        const chat = ctx.chat;
        if (!Array.isArray(chat)) return [];
        const userTexts = [];
        let prevAiId = -1;
        let prevAiMsg = null;
        for (let i = Math.min(chat.length, messageId) - 1; i >= 0; i--) {
            const m = chat[i];
            if (!m || m.is_system) continue;
            if (m.is_user) {
                const text = String(m.mes || '').trim();
                if (text) userTexts.unshift(text);
                if (userTexts.length >= COMM_TAIL_LIMIT) break;
                continue;
            }
            prevAiId = i;
            prevAiMsg = m;
            break;
        }
        if (prevAiId < 0 && !userTexts.length) return [];
        let prevByRow = [];
        let prevFloor = null;
        if (prevAiId >= 0 && userTexts.length < COMM_TAIL_LIMIT) {
            const rs = snapshot.readerSettings || {};
            const prevRaw = String((prevAiMsg && prevAiMsg.mes) || '');
            const userName = String(ctx.name1 || (log.floor && log.floor.userName) || '');
            const prevKey = JSON.stringify([
                prevAiId, prevRaw.length, textHash(prevRaw),
                settings.narration, settings.thought, userName,
                Boolean(rs._sceneAssets && rs._sceneAssets.enabled),
            ]);
            if (log.commPrev && log.commPrev.key === prevKey) {
                prevByRow = log.commPrev.byRow;
                prevFloor = log.commPrev.floor;
            } else {
                try {
                    const extracted = buildIgsTextPayload(prevRaw, {
                        sourceFilter: current.payload && current.payload.sourceFilter,
                        virtualRegex: current.payload && current.payload.virtualRegex,
                        sceneAssets: rs._sceneAssets,
                        sentencePaging: rs._sentencePaging,
                        dialogueSentencePaging: rs._dialogueSentencePaging,
                    }) || {};
                    const enforceExcluded = extracted.hasExcludedTextBlocks === true;
                    const text = enforceExcluded
                        ? extracted.formattedText
                        : firstRenderableText(extracted.formattedText, extracted.visibleText, extracted.cleanedRaw, prevRaw);
                    const extractedSegments = Array.isArray(extracted.textSegments) ? extracted.textSegments : [];
                    const rawSegments = enforceExcluded
                        ? extractedSegments
                        : extractedSegments.some((seg) => String(seg || '').trim())
                            ? extractedSegments
                            : buildTextSegments(stripSceneDirectiveLines(text));
                    const dialogueBody = (value) => {
                        const src = String(value == null ? '' : value).trim();
                        const matched = src.match(/^\[([^\]\n]+)\]\s*[:：]\s*([\s\S]*)$/);
                        return matched ? matched[2].trim() : src;
                    };
                    const segments = rawSegments
                        .map((seg) => stripSceneDirectivesInline(String(seg || '').replace(/[\u200B-\u200C\u2060-\u2064]/g, '')))
                        .filter((seg) => {
                            const visible = String(seg || '').trim();
                            const readable = visible.replace(/\u200D/g, '');
                            return readable.length > 0 && (!/^\[[^\]\n]+\]\s*[:：]/.test(readable)
                                || stripWrappingQuotes(dialogueBody(readable)).length > 0);
                        });
                    if (segments.length) {
                        prevFloor = prepareReaderFloor({
                            text, segments, extracted,
                            payload: { raw: prevRaw, messageId: prevAiId },
                            scene: {},
                            readerSettings: rs,
                            userName,
                        });
                        const prevRows = logRowsOf(prevFloor.pages, {
                            keyOf: prevFloor.keyOf,
                            userKey: prevFloor.userKey,
                            groupOf: (mood) => resolveMoodGroup(mood, rs._sceneAssets && rs._sceneAssets.moodGroups) || mood,
                            showSystemName: normalizeSystemRoleSettings(rs.systemRole).showName,
                            solo: (i) => (parseHtmlCardMarker(prevFloor.segments[i]) >= 0 ? '重看卡片' : ''),
                            textOf: (i) => {
                                const chatBlock = logChatOf(prevFloor, i);
                                if (!chatBlock) return parseChatMarker(prevFloor.segments[i]) >= 0 ? '' : null;
                                if (logChatSystemOnly(chatBlock, rs)) return chatBlock.messages.map((item) => item.text).filter(Boolean).join('\n');
                                return formatChatBlockAsText(chatBlock);
                            },
                        });
                        prevByRow = commPlanOf(prevRows, {
                            source: prevFloor.source,
                            userNames: [userName, '{{user}}'].filter(Boolean),
                            narration: settings.narration,
                            thought: settings.thought,
                        });
                    }
                } catch (_) {
                    prevByRow = [];
                    prevFloor = null;
                }
                log.commPrev = { key: prevKey, byRow: prevByRow, floor: prevFloor };
            }
        }
        const rs = snapshot.readerSettings || {};
        const assets = rs._sceneAssets || {};
        const prevIdentity = prevFloor && prevAiId >= 0 ? readIllustrationIdentity(prevAiId) : null;
        const photoOf = (item) => {
            if (!prevFloor) return '';
            const hit = prevFloor.illustrations && prevFloor.illustrations[item.row];
            if (hit && typeof options.getIllustrationUrl === 'function') {
                const url = String(options.getIllustrationUrl({
                    chatId: prevIdentity && prevIdentity.chatId,
                    messageId: prevAiId,
                    swipeId: prevIdentity && prevIdentity.swipeId,
                    slot: hit.slot,
                }) || '');
                if (url) return url;
            }
            if (assets.enabled && assets.eventCgs && prevFloor.eventCgs && prevFloor.eventCgs[item.row]) {
                return concreteReaderAssetUrl(prevFloor.eventCgs[item.row].url);
            }
            return '';
        };
        return commTailItems(prevByRow, userTexts, { limit: COMM_TAIL_LIMIT, nextByRow: byRow, photoOf });
    }

    // 通讯模式：楼层原文里的标签与 log 行整理成条目（见 comm-reader-model.js），渲染只认结果。
    // 回复选项留痕：拿紧接着的用户楼层原文去比对；最新一楼不传，选项还能点。
    function syncCommLayer(current, snapshot, { overlay, log, index, settings }) {
        const rs = snapshot.readerSettings || {};
        const floor = log.floor;
        const messageId = Number(snapshot.messageId) || 0;
        let next;
        try {
            const chat = getSillyTavernContext(options.global || globalThis)?.chat;
            if (Array.isArray(chat) && messageId < chat.length - 1) next = chat[messageId + 1] && chat[messageId + 1].is_user ? String(chat[messageId + 1].mes || '') : '';
        } catch (_) { next = undefined; }
        const byRow = commPlanOf(log.rows, { source: floor.source, next, userNames: [floor.userName, '{{user}}'].filter(Boolean), narration: settings.narration, thought: settings.thought });
        const tail = commTailFor(current, snapshot, { log, settings, byRow, messageId });
        // 照片：读本页的 CG（生成插图 / 绑定槽位 / CG 库），图还没读回时先显示占位。
        const photoUrls = new Map();
        for (const items of byRow) for (const item of items) {
            if (item.t !== 'photo') continue;
            const pick = forumImagePick(current, floor, rs, item.row, messageId);
            // 生成的照片优先；风景照没有生成图时用素材库里本页的背景（出图端已在有现成背景时跳过生成）。
            photoUrls.set(item, (pick.cg && pick.cg.url) || (item.kind === '风景' && pick.scene && pick.scene.url) || '');
        }
        const fill = async (text) => {
            if (state.activeReader !== current) return;
            if (isEmbeddedReaderMode(current.mode) || isDockReaderMode(current.mode)) {
                const put = typeof options.setInputText === 'function' ? options.setInputText : async () => ({ ok: false, reason: 'missing-input-api' });
                const result = await put(text);
                if (!result || result.ok === false) writeToastSafe(result && result.reason || '酒馆输入框不可用');
                return;
            }
            current.inputValue = text;
            const input = current.dom && current.dom.input;
            if (input) { input.value = text; if (typeof input.focus === 'function') input.focus(); }
        };
        const page = floor.pages[index] || {};
        const st = page.sceneStateForBg || floor.inheritedSceneState || null;
        let sceneUrl = '';
        if (st && st.scene && rs._sceneAssets && rs._sceneAssets.enabled && floor.assets) {
            try { sceneUrl = concreteReaderAssetUrl(floor.assets.background(st).url); } catch (_) { sceneUrl = ''; }
        }
        if (!sceneUrl) sceneUrl = concreteReaderAssetUrl((snapshot.content && snapshot.content.backgroundImage) || '');
        const sceneInfo = {
            url: sceneUrl,
            loc: String((st && st.scene) || '').trim(),
            time: String((st && st.time) || '').trim(),
        };
        return syncCommReader(overlay, {
            floorKey: log.key,
            sig: JSON.stringify([
                settings.narration, settings.thought, settings.skin, settings.chainTail,
                next === undefined ? null : next, [...photoUrls.values()],
                tail.map((x) => [x.t, x.text || x.cap || '', x.url || '', Boolean(x.me)]),
            ]),
            sceneInfo,
            tail,
            byRow,
            upto: log.fresh ? -1 : index,
            live: log.live == null ? -1 : log.live,
            settings,
            hidden: Boolean(current.hidden),
            photoOf: (item) => photoUrls.get(item) || '',
            onPick: (text) => { void fill(text); },
            onPop: () => playReaderUiSfx('message'),
            onTap: () => {
                const live = state.activeReader;
                if (live !== current || overlay.getAttribute('data-igs-cg-only') === '1') return;
                if (current.hidden) { current.controller.toggleHidden(); return; }
                if (state.activeSettings) { closeSettings(); return; }
                void handleReaderAction('next');
            },
        });
    }

    // 第一个 AI 楼：兜底帖子从这里起算。
    function forumFirstFloor(messageId) {
        try {
            const chat = getSillyTavernContext(options.global || globalThis)?.chat;
            if (!Array.isArray(chat)) return Number(messageId) || 0;
            const first = chat.findIndex((m) => m && !m.is_user && !m.is_system);
            return first < 0 ? Number(messageId) || 0 : Math.min(first, Number(messageId) || 0);
        } catch (_) { return Number(messageId) || 0; }
    }

    // 论坛附图的来源：本页场景图（素材模式）与本页 CG（生成插图 / 绑定槽位 / CG 库）。图还没读回时 url 为空，不附。
    function forumImagePick(current, floor, rs, i, messageId) {
        const page = floor.pages[i] || {};
        const st = page.sceneStateForBg || null;
        const assets = rs._sceneAssets || {};
        const out = {};
        if (st && st.scene && assets.enabled && floor.assets) {
            let url = '';
            try { url = concreteReaderAssetUrl(floor.assets.background(st).url); } catch (_) { url = ''; }
            out.scene = { key: `${st.scene}|${st.time || ''}`, url, nsfw: st.nsfw === true };
        }
        const hit = floor.illustrations && floor.illustrations[i];
        if (hit) {
            const identity = current.illustrationIdentity || readIllustrationIdentity(messageId);
            let url = typeof options.getIllustrationUrl === 'function'
                ? String(options.getIllustrationUrl({ chatId: identity && identity.chatId, messageId, swipeId: identity && identity.swipeId, slot: hit.slot }) || '')
                : '';
            if (!url) url = resolveBoundSlotImageUrl(normalizeSnapshotImageState(current.payload && current.payload.imageState, 0), hit.slot);
            out.cg = { key: `slot:${hit.slot}`, url, nsfw: Boolean(st && st.nsfw) };
        } else if (assets.enabled && assets.eventCgs && floor.eventCgs && floor.eventCgs[i]) {
            const ev = floor.eventCgs[i];
            out.cg = { key: `ev:${ev.name}`, url: concreteReaderAssetUrl(ev.url), nsfw: ev.nsfw === true || Boolean(st && st.nsfw) };
        }
        return out;
    }

    // 论坛体：登记（帖子、标题、楼主、代号）与楼层计划都在这里按需算出，渲染只认结果。
    // 每楼只处理自己的标签，写在本楼 messageId 上；显示时按 messageId 查 timeline / titles。
    function syncForumLayer(current, snapshot, { overlay, log, index, settings, html }) {
        const rs = snapshot.readerSettings || {};
        const floor = log.floor;
        const ctx = getSillyTavernContext(options.global || globalThis) || {};
        const messageId = Number(snapshot.messageId) || 0;
        const assets = rs._sceneAssets || {};
        const worldview = String(rs._worldview || '');
        const rowKeys = new Set(log.rows.map((row) => row.key).filter(Boolean));
        const known = (name) => resolveCharacterKey(assets.characters || {}, assets.characterAliases, name) || (rowKeys.has(name) ? name : '');
        const userNames = [floor.userName, '{{user}}', ctx.name1].filter(Boolean);
        const idle = current.streamPhase === 'idle';
        const chatId = currentChatIdText();
        const firstSpeaker = (log.rows.find((row) => row.key && row.key !== floor.userKey) || {}).key || '';
        const defaultChar = ctx.name2 ? known(ctx.name2) : '';
        const pair = forumPairOf(rs.forumReader, forumKeyResolver(known, userNames));
        const fixed = forumFixedOf(rs.forumReader, forumKeyResolver(known, userNames));
        const firstScene = String((log.rows.find((row) => row.scene) || {}).scene || '').split(' · ').pop();
        let data = forumRegistry.read();
        const fallbackPo = resolvePoster({ thread: null, settings: rs.forumReader, defaultChar, firstSpeaker, pair, fixed });
        if (idle) {
            data = applyFloorTags(data, messageId, forumTagsOf(floor.source), {
                chatId, known, userNames, posterLock: settings.poster, pair, fixed, fallbackPo,
                firstFloor: forumFirstFloor(messageId), fallbackTitle: forumFallbackTitle(fallbackPo, firstScene),
            }).data;
        }
        const marks = floorMarks(data, messageId);
        let thread = marks.thread;
        const poster = resolvePoster({ thread, settings: rs.forumReader, defaultChar, firstSpeaker, pair, fixed });
        const posterKey = poster.kind === 'char' ? poster.key : poster.kind === 'user' ? FORUM_USER_KEY : '';
        const nameMap = forumNameMap(thread);
        const forumRowsIn = nameMap.size ? log.rows.map((row) => (nameMap.has(row.key) ? { ...row, key: nameMap.get(row.key) } : row)) : log.rows;
        const rawReplies = forumRepliesOf(floor.source);
        const ankeRaw = settings.anke === 'off' ? null : forumAnkeOf(floor.source);
        // 数值规则是 CoC 时，AI 误写成「判定|问题|对象|技能|数值」也按 CoC 检定算；锁仍按原标签记，已掷过的楼不丢结果。
        let cocOn = false;
        try { cocOn = ankeRaw && ankeRaw.kind === 'check' && ankeRaw.abilityText && typeof options.statsIsCoc === 'function' && !!options.statsIsCoc(); } catch (_) { cocOn = false; }
        const ankeFound = cocOn ? { kind: 'coc', question: ankeRaw.question, options: [], actor: ankeRaw.actor, skill: ankeRaw.abilityText, value: ankeRaw.line, level: '普通', code: '' } : ankeRaw;
        if (idle && thread) {
            const order = [...new Set(forumRowsIn.map((row) => (row.key && row.key === floor.userKey ? FORUM_USER_KEY : row.key)).filter(Boolean))];
            // 只在安科或 AI 回帖里点到名的人也要有代号，否则替换时没有对照、真名原样露出。
            const ankeText = ankeFound ? [ankeFound.question, ankeFound.actor, ...(ankeFound.options || [])].join(' ') : '';
            const bodyText = [...forumRowsIn.map((row) => String(row.text || '')), ankeText, ...rawReplies.map((r) => `${r.text || ''} ${r.cite || ''}`)].join(' ');
            for (const key of Object.keys(assets.characters || {})) {
                if (key && !nameMap.has(key) && !order.includes(key) && [key, ...(assets.characterAliases && Array.isArray(assets.characterAliases[key]) ? assets.characterAliases[key] : []), ...((thread.names || {})[key] || [])].some((n) => n && bodyText.includes(n))) order.push(key);
            }
            const aliased = ensureAliases(thread, order, posterKey);
            if (aliased.changed) { thread = aliased.thread; data = replaceForumThread(data, thread); }
        }
        if (idle) {
            if (!data.board) data = { ...data, board: forumBoardOf(data, worldview) };
            if (forumRegistry.stage(data)) forumRegistry.flush();
        }
        // 已登记为别人别名的名字不再单独占代号，免得和本名的代号抢同一个词。
        const threadAlias = Object.fromEntries(Object.entries((thread && thread.alias) || {}).filter(([key]) => !nameMap.has(key)));
        const threadManual = (thread && thread.manual) || { alias: {}, asked: {} };
        // 新角色首次出场：已有（自动）代号但还没问过用户的，弹小卡片让他确认或改名；问过（改名或沿用）就记下不再问。按本帖问。
        const askedKeys = threadManual.asked || {};
        const pendingAlias = [];
        for (const row of forumRowsIn.slice(0, log.fresh ? 0 : index + 1)) {
            const key = row.key && row.key === floor.userKey ? FORUM_USER_KEY : row.key;
            if (!key || key === posterKey || askedKeys[key] || !threadAlias[key] || pendingAlias.some((p) => p.key === key)) continue;
            pendingAlias.push({ key, label: key === FORUM_USER_KEY ? 'User' : key, code: threadAlias[key], real: key === FORUM_USER_KEY ? '' : key });
        }
        const threadId = thread ? thread.id : '';
        const onAlias = (key, text) => {
            let cur = forumRegistry.read();
            let t = forumThreadById(cur, threadId);
            // 登记里一时读不到本帖（聊天元数据暂不可用）时，用渲染这张卡时的登记兜底，别让点击悄悄失效。
            if (!t && thread) { cur = data; t = forumThreadById(cur, threadId) || thread; }
            if (!t) { if (state.activeReader) rerenderActiveReader(); return; }
            const alias = { ...t.alias };
            const manual = { ...t.manual, alias: { ...t.manual.alias }, asked: { ...t.manual.asked, [key]: true } };
            const code = String(text || '').trim();
            if (code && code !== alias[key]) { alias[key] = code; manual.alias[key] = true; }
            forumRegistry.commit(replaceForumThread(cur, { ...t, alias, manual }));
            if (state.activeReader) rerenderActiveReader();
        };
        const namesOf = (key) => (Array.isArray(assets.characterAliases && assets.characterAliases[key]) ? assets.characterAliases[key] : []);
        const nameCtx = { poster, alias: threadAlias, userKey: floor.userKey, userNames, namesOf, extraNames: (thread && thread.names) || {}, settings: rs.forumReader };
        const rows = forumRowsOf(forumRowsIn, nameCtx);
        const namePairs = forumNamePairs(nameCtx);
        const firstPage = (floor.pages[0] && floor.pages[0].sceneStateForBg) || floor.inheritedSceneState || {};
        const sendDate = Array.isArray(ctx.chat) && ctx.chat[messageId] ? ctx.chat[messageId].send_date : '';
        const poId = (thread && thread.poId) || forumPoId(chatId, threadId);
        const aiReplies = forumRepliesNamed(rawReplies, namePairs);
        const images = forumImagesOf(rows, (row) => forumImagePick(current, floor, rs, row.index, messageId), `${chatId}:${messageId}`);
        const prevReplies = aiReplies.some((r) => r.prev) ? forumRepliesNamed(forumPrevRepliesOf(ctx.chat, messageId), namePairs) : [];
        const reserve = ankeFound && ankeFound.kind !== 'pick' ? 1 + (ankeFound.kind === 'anchor' || ankeFound.kind === 'collect' ? ankeFound.options.length : 0) : 0;
        const plan = forumPlan(rows, { chatId, messageId, settings: rs.forumReader, poId, threadId, aiReplies, sceneTime: firstPage.time || '', sendDate, images, posterKind: poster.kind, threadStart: marks.start, prevReplies, reserve });
        const tailSig = (id) => `${(ctx.chat && ctx.chat[id] && String(ctx.chat[id].mes || '').length) || 0}:${settings.replies}:${settings.perPost}:${settings.posterText}`;
        if (idle) {
            const mine = { sig: tailSig(messageId), replies: forumTailOf(plan, 3) };
            forumTails.set(`${chatId}:${messageId}`, mine);
            const kept = data.tails && data.tails[messageId];
            const items = mine.replies.map((r) => ({ k: r.k, no: r.no, id: r.id, po: r.po === true, time: r.time || '', ...(r.name ? { name: r.name } : {}), text: r.text, quote: r.quote || '', ref: r.ref || 0 }));
            if (items.length && !(kept && kept.sig === mine.sig && JSON.stringify(kept.items) === JSON.stringify(items))) {
                data = forumWithTail(data, messageId, { sig: mine.sig, items });
                if (forumRegistry.stage(data)) forumRegistry.flush();
            }
        }
        const chainTail = settings.chainTail ? forumChainTail({
            chat: ctx.chat, messageId, start: marks.start, count: forumTailCount(chatId, messageId),
            sameThread: (id) => Boolean(thread) && (threadAt(data, id) || {}).id === thread.id,
            lookup: (id) => {
                const kept = data.tails && data.tails[id];
                const hit = forumTails.get(`${chatId}:${id}`) || (kept && { sig: kept.sig, replies: kept.items });
                return hit && hit.sig === tailSig(id) ? hit.replies : null;
            },
        }) : [];
        // 上一 AI 楼的安科掷过后补的内置短楼：只在本楼开头续上显示，不进上一轮回帖，不喂给 AI。
        if (settings.chainTail && settings.anke !== 'off' && !marks.start && Array.isArray(ctx.chat)) {
            for (let i = Math.min(ctx.chat.length, messageId) - 1; i >= 0; i--) {
                const m = ctx.chat[i];
                if (!m || m.is_user || m.is_system) continue;
                const prevAnke = thread && (threadAt(data, i) || {}).id === thread.id ? forumAnkeOf(m.mes) : null;
                const prevLock = prevAnke ? ankeStore.get(forumAnkeLockKey(chatId, i, prevAnke)) : null;
                if (prevLock && Array.isArray(prevLock.react)) {
                    for (const r of prevLock.react) chainTail.push({ k: 0, no: r.no, id: r.id, po: false, time: r.time || '', text: r.text, quote: '', ref: 0, builtin: true });
                }
                break;
            }
        }
        // 聊天页在帖子里画成手机截图：名字换论坛代号，配色与手机壳跟聊天演出一致，顶栏时间取剧情时间。
        const shotOf = (row) => {
            const block = logChatOf(floor, row.index);
            if (!block) return null;
            const chatShow = normalizeChatShowSettings(rs.chatShow);
            const model = buildChatPageModel(block, { ...chatShow, showAvatars: false }, {
                userName: ctx.name1 ? String(ctx.name1) : '',
                characterAliases: assets.characterAliases,
                theme: resolveChatTheme(rs.dialogSkin),
                systemRole: rs.systemRole,
            });
            const codeOf = (m) => {
                const key = m.self ? FORUM_USER_KEY : nameMap.get(m.key) || known(m.key) || m.key;
                return key === posterKey ? '我' : threadAlias[key] || m.displayName;
            };
            const lefts = [];
            const messages = model.messages.map((m) => {
                if (m.kind === 'msg') {
                    const name = codeOf(m);
                    if (!m.self && !lefts.includes(name)) lefts.push(name);
                    const text = m.type !== 'sticker' ? replaceNames(m.text, namePairs.filter(([, to]) => to !== name)) : m.text;
                    return { kind: 'msg', type: m.type, text, side: m.side, name, showName: m.showName, color: m.color, textColor: m.textColor };
                }
                if (m.kind === 'recall') return { kind: 'recall', text: `${m.self ? '你' : codeOf(m)}撤回了一条消息` };
                return m;
            });
            const page = floor.pages[row.index];
            const clock = storyClock(((page && page.sceneStateForBg) || floor.inheritedSceneState || {}).time);
            const groups = shotGroupsOf(messages);
            const caseColor = myPhoneOf(rs).caseColor;
            return {
                title: lefts.join('、'),
                time: clock ? clock.time : '',
                night: Boolean(clock && clock.night),
                theme: model.theme || resolveChatTheme(''),
                caseColor: caseColor === PHONE_CASE_DEFAULT ? '' : caseColor,
                groups: groups.length ? groups : [[]],
            };
        };
        // 安科楼：旧四选一接在本楼最后一条之后；新四种形式排在最后一个主楼与它的 AI 回帖之间（楼号已在 forumPlan 里占好）。
        const ankeHeroNames = [floor.userName, ctx.name1].filter(Boolean);
        const ankeBonus = (actor, key) => {
            if (!key || typeof options.statsAbilities !== 'function') return null;
            const text = String(actor || '').trim();
            let name = '';
            if (text === '楼主') name = poster.kind === 'char' ? poster.key : poster.kind === 'user' ? ctx.name1 || '主角' : '';
            else if (/^\{\{\s*user\s*\}\}$/i.test(text) || text === '我' || text === '主角' || ankeHeroNames.includes(text)) name = ctx.name1 || '主角';
            else name = known(text) || text;
            if (!name) return null;
            let abilities = null;
            try { abilities = options.statsAbilities(name); } catch (_) { abilities = null; }
            const bonus = d20Bonus(abilities, key);
            return bonus === null ? null : Math.round(bonus) * 5;
        };
        // 检定对象是主角/楼主(玩家)/{{user}} 且 coc7 有调查员档时，技能值取档里的生效值，否则沿用标签里的值。
        const ankeCocValue = (actor, skill, fallback) => {
            if (typeof options.statsCocSkill !== 'function') return fallback;
            const text = String(actor || '').trim();
            const isHero = text === '楼主' ? poster.kind === 'user' : (/^\{\{\s*user\s*\}\}$/i.test(text) || text === '我' || text === '主角' || ankeHeroNames.includes(text));
            if (!isHero) return fallback;
            let v = null;
            try { v = options.statsCocSkill(skill); } catch (_) { v = null; }
            return Number.isFinite(v) && v > 0 ? v : fallback;
        };
        const anke = (() => {
            if (!ankeFound || !plan.length) return null;
            const key = forumAnkeLockKey(chatId, messageId, ankeRaw);
            const lock = ankeStore.get(key);
            const readonly = Array.isArray(ctx.chat) && ctx.chat.slice(messageId + 1).some((m) => m && m.is_user);
            const flat = plan.flatMap((p) => [p, ...(p.replies || [])]);
            const lastItem = flat[flat.length - 1];
            if (ankeFound.kind === 'pick') return { ...ankeFound, key, id: poId, no: forumNo(chatId, messageId, Math.max(...flat.map((p) => p.k)) + 1), time: lastItem.time || '', lock, readonly };
            const lastPost = plan[plan.length - 1];
            const slots = lastPost.reserved || [];
            if (!slots.length) return null;
            const aiReplies2 = flat.filter((p) => p.text && p.po !== true && p.id !== poId);
            const passers = [...new Set([...aiReplies2.map((p) => p.id), ...slots.slice(1).map((r) => r.id)])];
            const nextK = lastPost.nextK || slots[slots.length - 1].k + 1;
            const count = ankeFound.options.length;
            return {
                ...ankeFound, key, id: poId, no: slots[0].no, time: slots[0].time, lock, readonly,
                floors: slots.slice(1).map((r, i) => ({ no: r.no, id: r.id, time: r.time, text: ankeFound.options[i] })),
                actorLabel: ankeFound.actor === '楼主' && poster.kind === 'char' ? poster.key : ankeFound.actor,
                bonus: ankeFound.kind === 'check' ? ankeBonus(ankeFound.actor, ankeFound.ability) : null,
                ...(ankeFound.kind === 'coc' ? { value: ankeCocValue(ankeFound.actor, ankeFound.skill, ankeFound.value) } : {}),
                visible: ankeFound.kind === 'vote' ? ankeVisibleVotes(count, aiReplies2.map((p) => p.text)) : [],
                voters: ankeFound.kind === 'vote' ? aiReplies2.map((p) => ({ id: p.id, n: ankeVoteOf(p.text, count) })).filter((v) => v.n) : [],
                passers: passers.length ? passers : [0, 1, 2, 3, 4, 5].map((i) => forumPasserId(chatId, i, threadId)),
                aiTexts: aiReplies2.map((p) => p.text),
                reactSlots: Array.from({ length: 5 }, (_, j) => ({ no: forumNo(chatId, messageId, nextK + j), time: forumMinutesAfter(lastItem.time || '', j + 1) })),
            };
        })();
        const onAnke = async (text, replace) => {
            if (state.activeReader !== current) return { ok: false, reason: 'reader-not-open' };
            // 不聚焦输入框：手机上会弹键盘、视口变矮，论坛重排后跳回顶楼。
            if (isEmbeddedReaderMode(current.mode) || isDockReaderMode(current.mode)) {
                return typeof options.fillEmptyInputText === 'function'
                    ? options.fillEmptyInputText(text, { append: true, replace, focus: false })
                    : { ok: false, reason: 'missing-readable-input' };
            }
            const input = current.dom?.input;
            if (!input) return { ok: false, reason: 'missing-reader-input' };
            input.value = appendInputDraft(input.value, text, replace);
            current.inputValue = input.value;
            return { ok: true };
        };
        return syncForumReader(overlay, {
            anke, onAnke, ankeBonus, ankeNamed: (text, other) => replaceNames(text, other ? namePairs.map(([from, to]) => [from, to === '我' ? '楼主' : to]) : namePairs),
            ankeNameSig: JSON.stringify(namePairs),
            onAnkeLock: (key, value) => ankeStore.put(key, value),
            ankeLockOf: (key) => ankeStore.get(key),
            floorKey: log.key,
            sig: JSON.stringify([anke && { ...anke, lock: null }, rs.dialogSkin, rs.bilingual, rs._bilingualDisplay, settings.stickers && settings.stickers.disabled, settings.stickers && settings.stickers.set, settings.stickers && settings.stickers.overrides, rs.myPhone, rs.chatShow, threadAlias, thread && thread.names, thread && thread.titles, marks.start, marks.retitle, data.board, poster, settings.mood, settings.quote, aiReplies, prevReplies, chainTail, settings.othersThoughts, settings.perPost, settings.replies, poId, settings.foldNsfw, [...images].map(([i, img]) => `${i}:${img.url}`)]),
            rows, plan, chainTail, pendingAlias, onAlias, images, shotOf,
            board: forumBoardOf(data, worldview),
            threadNo: (() => { const froms = thread ? (data.timeline || []).filter((e) => e.thread === thread.id).map((e) => Number(e.from)).filter(Number.isFinite) : []; return froms.length ? forumNo(chatId, Math.min(...froms), 0) : (plan[0] ? plan[0].no : ''); })(),
            head: marks.start ? { title: titleAt(thread, messageId), poId, board: forumBoardOf(data, worldview) } : null,
            retitle: marks.retitle,
            upto: log.fresh ? -1 : index,
            live: log.live == null ? -1 : log.live,
            settings,
            fonts: logFontsOf(snapshot),
            hidden: Boolean(current.hidden),
            htmlOf: html,
            canSpeak: logCanSpeak,
            cardsOf: (row) => logCardsOf(floor.pages[row.index], rs),
            onTap: () => {
                const live = state.activeReader;
                if (live !== current || overlay.getAttribute('data-igs-cg-only') === '1') return;
                if (current.hidden) { current.controller.toggleHidden(); return; }
                if (state.activeSettings) { closeSettings(); return; }
                if (handleOptionBubbleBlankClick(current, current.snapshot)) return;
                void handleReaderAction('next');
            },
            liveRoom: liveOfPage(snapshot),
            onLiveRoom: () => {
                if (state.activeReader !== current) return;
                current.logLiveOpen = true;
                rerenderActiveReader();
            },
            onPlay: (i) => logSpeak(i),
            onReplay: (i) => { if (state.activeReader === current) jumpReaderSegment(i); },
            onSceneRow: (i) => logSceneRow(current, i),
        });
    }

    function currentReadingPosition() {
        const current = state.activeReader;
        const content = current && current.snapshot && current.snapshot.content;
        const segments = content && Array.isArray(content.segments) ? content.segments : [];
        const id = current ? Number(currentTurnMessageId(current)) : NaN;
        if (!Number.isInteger(id) || !segments.length) return null;
        const page = Math.max(0, Math.min(segments.length - 1, Number(current.index) || 0));
        const thumb = [content.illustrationUrl, content.currentImageUrl, content.backgroundImage]
            .find((url) => typeof url === 'string' && /^(https?:|\/|user\/)/.test(url)) || '';
        return { id, page, head: textHead(segmentText(segments[page])), hash: textHash(content.fullText), thumb, place: content.sceneLocation || '', swipe: messageSwipeId(id) };
    }

    // 该楼当前选中的版本号；读不到记 null。
    function messageSwipeId(id) {
        try {
            const ctx = getSillyTavernContext(options.global || globalThis);
            const swipe = ctx && Array.isArray(ctx.chat) && ctx.chat[id] ? ctx.chat[id].swipe_id : null;
            return Number.isInteger(swipe) && swipe >= 0 ? swipe : null;
        } catch (_) { return null; }
    }

    // 从存档位或某一楼重来：建分支并切过去。失败不改动，只提示。
    async function rewindFromPosition(pos) {
        const result = await rewindController.rewind(pos);
        if (!result.ok) { if (!result.canUseCurrent) writeToast(result.text); return result; }
        // 阅读器若随聊天切换留着就立刻定位，否则等新聊天里阅读器打开时取走待办。
        if (state.activeReader) arriveAtRewind(state.activeReader);
        return result;
    }

    // 新分支里取走重来待办：导入截断后的进度，阅读器停在存档那页并提示一行。
    function arriveAtRewind(current) {
        const target = rewindController.consumePending();
        if (!target) return;
        progressRuntime.offered.add(currentChatIdText());
        progressRuntime.pulled.add(currentChatIdText());
        pushProgressToMetadata();
        setTimeout(async () => {
            if (state.activeReader !== current) return;
            await jumpToPosition({ pos: target });
            writeToast(REWIND_NOTICE);
        }, 400);
    }

    function saveReadingSlot(key) {
        const pos = currentReadingPosition();
        if (!pos) return { ok: false, reason: 'no-position' };
        const result = readingProgress.saveSlot(pos, key ? { key } : {});
        if (result.ok) pushProgressToMetadata();
        return result;
    }

    function quickSaveReading() {
        const pos = currentReadingPosition();
        const slot = pos ? readingProgress.quickSave(pos) : null;
        if (slot) pushProgressToMetadata();
        return slot;
    }

    // 打开阅读器停在最新楼、上次读到别处时弹窗问：回上次那楼，还是留在最新楼。每个聊天每次只问一次。
    async function offerResume(current) {
        const chatId = typeof options.getCurrentChatId === 'function' ? String(options.getCurrentChatId() || '') : '';
        const last = readingProgress.getLast();
        if (!chatId || !last || progressRuntime.offered.has(chatId) || current.titleGate || Number(current.turnOffset) > 0) return;
        if (last.id === Number(currentTurnMessageId(current)) && last.page === current.index) return;
        progressRuntime.offered.add(chatId);
        const ids = (await listTurnsSafe()).map((turn) => Number(turn && turn.id));
        if (state.activeReader !== current || current.progressArmed) return;
        if (!resumeKind(last, ids, current.index)) return;
        const far = readingProgress.getFarthest();
        const unread = far ? ids.filter((id) => id > far.id).length : 0;
        // 正文已先渲染、朗读可能已开口：提示盖上前先停，选「最新一层」后这一页重新朗读。
        stopTts();
        cancelPendingTts(current.dom && current.dom.overlay, options.autoPlayTimers || globalThis, { forget: true });
        // 默认用主界面样式（继续 / 最新一层）；设置里可改回简易弹窗。
        if (current.snapshot?.readerSettings?.resumePrompt !== 'simple') {
            current.titleGate = createTitleGate({ coverTurn: nextTitleCoverTurn((options.global || globalThis).localStorage), resume: { label: positionLabel(last) } });
            renderTitleGate(current);
            return;
        }
        const message = `上次读到 ${positionLabel(last)}${unread ? `，后面还有 ${unread} 楼没读` : ''}。\n接着上次阅读的地方，还是阅读最新楼？`;
        const resume = await pageModal.confirm(message, { okLabel: '继续上次', cancelLabel: '最新楼' });
        if (state.activeReader !== current || current.progressArmed) return;
        if (!resume) {
            updateMountedReader(current.snapshot);
            return;
        }
        await jumpToPosition({ pos: last });
    }

    function noticeNewFloor() {
        const at = Date.now();
        if (at - progressRuntime.newFloorToastAt < 20000) return;
        progressRuntime.newFloorToastAt = at;
        writeToast('有新回复啦，想看可点目录里的「最新」');
    }

    function currentChatIdText() {
        return typeof options.getCurrentChatId === 'function' ? String(options.getCurrentChatId() || '') : '';
    }

    // 聊天元数据里的进度每次会话只合并一次（取更新的位置、已读并集、存档位按更新时间）。
    function pullProgressFromMetadata() {
        const chatId = currentChatIdText();
        if (!chatId || progressRuntime.pulled.has(chatId)) return;
        progressRuntime.pulled.add(chatId);
        try {
            const ctx = getSillyTavernContext(options.global || globalThis);
            const saved = ctx && ctx.chatMetadata && ctx.chatMetadata[READING_METADATA_KEY];
            if (saved) {
                readingProgress.importData(saved);
                progressRuntime.pushed.set(chatId, JSON.stringify(saved));
            }
        } catch (error) {
            // 元数据读不到时只用本机进度。
        }
    }

    // 只在真正关闭阅读器或手动存档时写一次，内容没变不写。
    function pushProgressToMetadata() {
        const chatId = currentChatIdText();
        if (!chatId) return;
        try {
            const ctx = getSillyTavernContext(options.global || globalThis);
            if (!ctx || !ctx.chatMetadata || typeof ctx.saveMetadata !== 'function') return;
            const data = readingProgress.exportData();
            const text = JSON.stringify(data);
            if (progressRuntime.pushed.get(chatId) === text) return;
            progressRuntime.pushed.set(chatId, text);
            ctx.chatMetadata[READING_METADATA_KEY] = data;
            Promise.resolve(ctx.saveMetadata()).catch(() => null);
        } catch (error) {
            // 写元数据失败不影响本机进度。
        }
    }

    function formatReaderProgress(snapshot) {
        if (!snapshot || !snapshot.readerSettings || !snapshot.readerSettings.showStatusLine) return '';
        return snapshot && snapshot.content ? snapshot.content.progress : '';
    }

    // 社区手机锁屏壁纸：本聊天相册里最近一张合照 / CG。渲染同步取缓存地址，缓存由这里按需异步刷新（最短隔 ALBUM_WALL_GAP_MS），
    // 拿不到（没有相册、没有图、读取失败）就返回空串，锁屏照旧用场景背景。只留最新一张的地址，换聊天或有更新的图时重取。
    function albumWallUrl() {
        const album = options.cgGallery;
        if (!album || typeof album.readIndex !== 'function' || typeof album.readFull !== 'function') return '';
        const chatId = typeof options.getCurrentChatId === 'function' ? String(options.getCurrentChatId() || '') : '';
        if (albumWall.chatId !== chatId) Object.assign(albumWall, { chatId, stamp: '', url: '', at: 0 });
        const nowMs = Date.now();
        if (!albumWall.busy && nowMs - albumWall.at >= ALBUM_WALL_GAP_MS) {
            albumWall.busy = true;
            albumWall.at = nowMs;
            Promise.resolve(album.readIndex()).then(async (index) => {
                // 只用拍照时明确不是 NSFW 的照片：剧情 CG 与旧照片没有分级标记，不拿来当锁屏壁纸。
                const list = ((index && index.entries) || []).filter((e) => e && e.ready && !e.hidden && e.chatId === chatId && e.kind === 'photo' && e.nsfw === false);
                list.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
                const top = list[0];
                if (!top) { albumWall.stamp = ''; albumWall.url = ''; return; }
                const stamp = `${top.key}|${top.updatedAt}`;
                if (stamp === albumWall.stamp) return;
                const got = await album.readFull(top);
                if (albumWall.chatId === chatId && got && got.ok && got.dataUrl) Object.assign(albumWall, { stamp, url: String(got.dataUrl) });
            }).catch(() => null).finally(() => { albumWall.busy = false; });
        }
        return albumWall.url;
    }

    // 日常演出拍照：合成当前背景与立绘存入相册（CG 库中的照片），失败静默。
    function saveDailyPhoto(photo) {
        const album = options.cgGallery;
        if (!album || typeof album.capturePhoto !== 'function') return;
        const chatId = typeof options.getCurrentChatId === 'function' ? options.getCurrentChatId() : '';
        Promise.resolve(album.capturePhoto({ ...photo, chatId })).catch(() => null);
    }

    // 亲密演出的恋爱回忆：与日常演出拍照共用相册；同一聊天同一楼层同一名称只存一次（跨阅读器会话，记在 localStorage）。
    function saveRomanceMemory(photo) {
        const album = options.cgGallery;
        if (!album || typeof album.capturePhoto !== 'function' || !photo) return;
        const chatId = typeof options.getCurrentChatId === 'function' ? options.getCurrentChatId() : '';
        const key = [chatId, photo.messageId, photo.caption].join('|');
        const storage = (options.global || globalThis).localStorage;
        let keys = [];
        try { keys = JSON.parse((storage && storage.getItem(ROMANCE_MEMORY_KEYS)) || '[]'); } catch { keys = []; }
        if (!Array.isArray(keys)) keys = [];
        if (keys.includes(key)) return;
        keys.push(key);
        try { if (storage) storage.setItem(ROMANCE_MEMORY_KEYS, JSON.stringify(keys.slice(-ROMANCE_MEMORY_KEYS_LIMIT))); } catch { /* 存储满时只影响去重 */ }
        Promise.resolve(album.capturePhoto({ ...photo, chatId })).catch(() => null);
    }

    // CG 库面板：只展示 IGS 已出图的 CG，同时支持切换查看与管理本卡过场等待CG。
    function openCgGallery(opts = {}) {
        const current = state.activeReader;
        const overlay = current && current.dom && current.dom.overlay;
        if (!overlay || !overlay.ownerDocument || !options.cgGallery) return { ok: false, reason: 'cg-gallery-unavailable' };
        ensureReaderFeatureStyle(overlay.ownerDocument, 'panels');
        const cardKey = waitCgCardKey();
        const panel = createCgGalleryPanel(overlay.ownerDocument, {
            service: options.cgGallery,
            initialTab: opts && opts.tab === 'waitCg' ? 'waitCg' : 'story',
            waitCg: {
                list: () => waitCgService.list(cardKey),
                setFavorite: async (id, favorite) => {
                    const res = await waitCgService.toggleFavorite(id, favorite);
                    if (waitStage.isOpen()) {
                        const items = await waitCgService.list(cardKey);
                        if (waitStage.isOpen()) waitStage.setWaitCgState({ items });
                    }
                    return res;
                },
                remove: async (id) => {
                    const res = await waitCgService.remove(id);
                    if (waitStage.isOpen()) {
                        const items = await waitCgService.list(cardKey);
                        if (waitStage.isOpen()) waitStage.setWaitCgState({ items });
                    }
                    return res;
                },
            },
            storage: (options.global || globalThis).localStorage,
            getChatId: () => (typeof options.getCurrentChatId === 'function' ? options.getCurrentChatId() : ''),
            confirm: (message) => pageModal.confirm(message),
            onReroll: (entry) => {
                const service = options.illustrations;
                if (!service || typeof service.rerollSlot !== 'function') return Promise.resolve({ ok: false, error: '暂不支持单张重画' });
                return service.rerollSlot({ chatId: entry.chatId, messageId: entry.messageId, swipeId: entry.swipeId, slot: entry.slot });
            },
            onJump: (entry) => {
                panel.close();
                if (typeof options.jumpToMessage === 'function') {
                    try { options.jumpToMessage(entry.messageId); } catch (error) { /* 跳转失败不影响面板 */ }
                }
            },
        });
        return panel.open(overlay);
    }

    // 手动「补全物品图」：只补表格里缺图的物品；物品图未开启时直接提示，不联网。
    async function runFillItemImages() {
        const service = options.itemImages;
        if (!service || typeof service.fillMissing !== 'function') return { ok: false, reason: 'item-images-unavailable' };
        const result = await service.fillMissing();
        const toast = typeof writeToastSafe === 'function' ? writeToastSafe : () => {};
        if (result && result.reason === 'disabled') toast('物品图未开启，请先在设置里打开');
        else if (result && result.reason === 'nothing-missing') toast('物品都已有图');
        else if (result && result.ok) toast(`已补全 ${result.count} 张物品图`);
        else toast(`物品图补全失败：${(result && result.error) || '未知原因'}`);
        return result;
    }

    async function clearCurrentIllustration() {
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        const content = current.snapshot && current.snapshot.content || {};
        if (!content.illustrationActive || !content.illustrationUrl || !content.illustrationSlot) {
            writeToastSafe('当前页没有可删除的 CG');
            return { ok: true, reason: 'no-current-cg', removed: false, rendered: false };
        }
        const service = options.illustrations;
        if (!service || typeof service.clearIllustration !== 'function') {
            writeToastSafe('暂不支持删除当前 CG');
            return { ok: false, reason: 'clear-unavailable', removed: false, rendered: false };
        }
        if (!(await pageModal.confirm('确定删除当前这张 CG？正文中对应的插图标记也会一并移除。'))) {
            return { ok: true, reason: 'cancelled', removed: false, rendered: false };
        }
        const messageId = current.contentMessageId != null ? current.contentMessageId : current.payload.messageId;
        const result = await clearCurrentCg({
            identity: { ...(current.illustrationIdentity || {}), messageId },
            slot: content.illustrationSlot,
            url: content.illustrationUrl,
            clear: (query) => service.clearIllustration(query),
            forceRender: () => {
                if (state.activeReader !== current) return { ok: true, reason: 'reader-changed' };
                const rendered = rerenderActiveReader();
                if (rendered && rendered.ok === false) throw new Error(rendered.reason || 'render-failed');
                return rendered;
            },
        });
        if (result.ok) {
            writeToastSafe(result.removed ? '已删除当前 CG' : '当前页没有可删除的 CG');
        } else if (result.removed) {
            writeToastSafe('当前 CG 已删除，画面未能自动刷新，请点「重新加载」');
        } else {
            writeToastSafe(`删除当前 CG 失败：${result.reason || '未知错误'}`);
        }
        return result;
    }

    // 工具栏「绘制 CG」：已有挂载点时确认后重写提示词再出图；没有则补画过场 / NSFW，补不了再重画当前图。
    async function generateOrRegenerate() {
        const service = options.illustrations;
        const hasCg = service && typeof service.processMessage === 'function';
        if (!hasCg) return regenerateCurrentImage();
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        const target = readManualFloor(current);
        if (target.floor && /(?:\[igs-img:|<IMG>)/i.test(target.floor.text)) {
            if (!(await pageModal.confirm('重写本楼提示词并重画全部 CG？原有插图和插图标记都会替换。'))) {
                return { ok: true, reason: 'cancelled' };
            }
            return runManualIllustration({ reroll: true });
        }
        const cg = await runManualIllustration({ deferSkip: true });
        if (!cg || !cg.skipMessage) return cg;
        const regen = await regenerateCurrentImage();
        if (regen && regen.reason === 'provider-not-enabled') {
            imageNotice(cg.reason === 'nothing-missing' ? 'skipped' : 'warn', cg.skipMessage);
            return cg;
        }
        return regen;
    }

    async function rerollCurrentIllustration({ skipConfirm = false } = {}) {
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        const content = current.snapshot && current.snapshot.content || {};
        if (!content.illustrationSlot) {
            writeToastSafe('当前页没有可重画的 CG');
            return { ok: true, reason: 'no-current-cg' };
        }
        const service = options.illustrations;
        if (!service || typeof service.rerollSlot !== 'function') {
            writeToastSafe('暂不支持单张重画');
            return { ok: false, reason: 'reroll-unavailable' };
        }
        if (!skipConfirm && !(await pageModal.confirm('只重画这一张？提示词不变。'))) {
            return { ok: true, reason: 'cancelled' };
        }
        const messageId = current.contentMessageId != null ? current.contentMessageId : current.payload.messageId;
        const identity = current.illustrationIdentity || {};
        if (current.illustrationPending) {
            writeGenerating();
            return { ok: true, reason: 'busy' };
        }
        setIllustrationPending(current, true);
        writeGenerating();
        paintRetryPlaceholder(current, { busy: true });
        try {
            const result = await service.rerollSlot({
                chatId: identity.chatId,
                messageId,
                swipeId: identity.swipeId,
                slot: content.illustrationSlot,
            });
            if (state.activeReader === current) {
                if (!result || result.ok === false) imageNotice('error', `重画失败：${(result && result.error) || '未返回具体原因'}`);
                else if (result.reason === 'not-eligible') imageNotice('warn', '请先切到最新的 AI 回复楼层');
                else imageNotice('success', '这一张已重画');
            }
            current.imageFailureReason = result && result.ok !== false ? '' : retryFailureReason(result);
            return result || { ok: false, reason: 'error' };
        } catch (error) {
            current.imageFailureReason = retryFailureReason(error);
            if (state.activeReader === current) imageNotice('error', `重画异常：${(error && error.message) || error || '未知错误'}`);
            return { ok: false, reason: 'error' };
        } finally {
            setIllustrationPending(current, false);
            if (state.activeReader === current) paintRetryPlaceholder(current, { busy: false, reason: current.imageFailureReason });
        }
    }

    function retryFailureReason(source) {
        const failure = source && source.failure;
        return String((failure && failure.reason) || '').trim();
    }

    function paintRetryPlaceholder(current, retry) {
        const overlay = current && current.dom && current.dom.overlay;
        const bg = overlay && overlay.querySelector ? overlay.querySelector('#igs-bg') : null;
        setImageRetryState(bg, retry);
    }

    function setIllustrationPending(current, pending) {
        current.illustrationPending = pending;
        if (current.snapshot?.content) current.snapshot.content.imageRetrying = pending;
        if (state.activeReader === current) applyToolbarState(current.dom?.overlay, current);
    }

    async function redrawCurrentConsistency() {
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        const content = current.snapshot?.content || {};
        const service = options.illustrations;
        if (!content.illustrationSlot || !content.illustrationActive || !content.illustrationUrl)
            return { ok: false, reason: 'no-current-cg', error: '当前页没有已保存的 IGS CG' };
        if (!service?.redrawConsistency || !service?.acceptConsistency || !service?.cancelConsistency) {
            imageNotice('warn', '暂不支持角色一致性重绘');
            return { ok: false, reason: 'consistency-unavailable' };
        }
        if (current.consistencyTask) {
            current.consistencyTask.controller.abort();
            return { ok: true, reason: 'cancelled' };
        }
        if (current.illustrationPending) return { ok: false, reason: 'consistency-busy' };
        const identity = current.illustrationIdentity || {};
        const query = { chatId: identity.chatId,
            messageId: current.contentMessageId ?? current.payload.messageId,
            swipeId: identity.swipeId, slot: content.illustrationSlot };
        const controller = new AbortController();
        const stillCurrent = () => state.activeReader === current
            && String(current.illustrationIdentity?.chatId) === String(query.chatId)
            && Number(current.illustrationIdentity?.swipeId) === Number(query.swipeId)
            && Number(current.contentMessageId ?? current.payload.messageId) === Number(query.messageId)
            && Number(current.snapshot?.content?.illustrationSlot) === Number(query.slot);
        const task = { controller, stillCurrent };
        current.consistencyTask = task;
        setIllustrationPending(current, true);
        rerenderActiveReader();
        try {
            const result = await runCgConsistencyAction({ service, query, modal: pageModal,
                signal: controller.signal, stillCurrent,
                onProgress: (detail) => {
                    if (current.consistencyTask === task && stillCurrent())
                        generationStrip.progress(task, detail);
                } });
            if (state.activeReader === current && !controller.signal.aborted) {
                if (result?.ok && result.reason === 'accepted') {
                    rerenderActiveReader();
                    imageNotice(result.warning ? 'warn' : 'success', result.warning
                        ? 'CG 已保存，列表或画面同步需刷新重试' : '已替换为重绘后的 CG');
                } else if (result?.reason !== 'cancelled') {
                    imageNotice('warn', result?.error || `一致性重绘未保存：${result?.reason || '未知原因'}`);
                }
            }
            return result;
        } finally {
            controller.abort();
            generationStrip.progress(task, { phase: 'done' });
            if (current.consistencyTask === task) current.consistencyTask = null;
            setIllustrationPending(current, false);
            if (state.activeReader === current) rerenderActiveReader();
        }
    }

    async function clearFloorIllustrations() {
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        const service = options.illustrations;
        if (!service || typeof service.clearFloorIllustrations !== 'function') {
            writeToastSafe('暂不支持清空本楼 CG');
            return { ok: false, reason: 'clear-unavailable' };
        }
        if (!(await pageModal.confirm('确定清空本楼全部 CG？正文中的插图标记也会一并移除，不会自动重画。'))) {
            return { ok: true, reason: 'cancelled' };
        }
        const messageId = current.contentMessageId != null ? current.contentMessageId : current.payload.messageId;
        const identity = current.illustrationIdentity || {};
        const result = await service.clearFloorIllustrations({
            chatId: identity.chatId,
            messageId,
            swipeId: identity.swipeId,
        });
        if (state.activeReader === current) {
            rerenderActiveReader();
            if (result && result.ok && result.reason === 'cleared') writeToastSafe('已清空本楼 CG');
            else if (result && result.ok) writeToastSafe('本楼没有可清空的 CG');
            else writeToastSafe(`清空本楼 CG 失败：${(result && result.reason) || '未知错误'}`);
        }
        return result || { ok: false, reason: 'error' };
    }

    function readManualFloor(current) {
        const messageId = current.contentMessageId != null ? current.contentMessageId : current.payload.messageId;
        const floor = messageId != null && typeof options.getIllustrationSource === 'function'
            ? options.getIllustrationSource(messageId) : null;
        // 工具栏按阅读器当前楼层出图：续读停在旧楼就画旧楼，不再要求最新楼。
        if (!floor || !floor.isAi || !floor.chatId || !String(floor.text || '').trim()) {
            return { messageId, reason: 'not-eligible', message: '当前楼层没有可处理的 AI 回复' };
        }
        const identity = current.illustrationIdentity;
        if (!identity || floor.chatId !== identity.chatId || floor.swipeId !== identity.swipeId
            || Number(floor.messageId) !== Number(messageId)) {
            return { messageId, reason: 'stale-floor', message: '聊天或回复版本已变化，请重新打开最新楼层' };
        }
        return { messageId, floor };
    }

    // 过场 / NSFW 插图：手动时跳过过场概率，并重试之前失败的张。
    async function runManualIllustration({ deferSkip = false, reroll = false } = {}) {
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        const feedback = (level, message, generating = false) => {
            if (options.imageJobLog && typeof options.imageJobLog.add === 'function') options.imageJobLog.add(level, message);
            if (state.activeReader !== current) return;
            if (generating) writeGenerating();
            else imageNotice(level, message);
        };
        const skip = (result, message) => {
            if (!deferSkip) {
                feedback(result && result.reason === 'nothing-missing' ? 'skipped' : 'warn', message);
                return result;
            }
            return { ...result, skipMessage: message };
        };
        const service = options.illustrations;
        if (!service || (reroll ? typeof service.rerollFloor !== 'function' : typeof service.processMessage !== 'function')) {
            return skip({ ok: false, reason: 'service-unavailable' }, '插图已跳过：插图服务未就绪');
        }
        const target = readManualFloor(current);
        if (!target.floor) return skip({ ok: true, reason: target.reason }, `插图已跳过：${target.message}`);
        if (current.illustrationPending) {
            feedback('info', '插图处理中，请等待当前任务完成', true);
            return { ok: true, reason: 'busy' };
        }
        setIllustrationPending(current, true);
        feedback('info', reroll
            ? `第 ${target.messageId} 楼正在重写提示词并重画…`
            : `第 ${target.messageId} 楼插图：正在检查过场 / NSFW 插图…`, true);
        try {
            const result = reroll
                ? await service.rerollFloor(Number(target.messageId))
                : await service.processMessage(Number(target.messageId), { manual: true });
            const skipped = {
                disabled: '请在设置「模型与提示词 › 画师与模型」开启 NSFW 或过场插图并保存',
                'not-eligible': '请先切到最新的 AI 回复楼层',
                'nothing-missing': '本楼插图都已生成',
                'not-selected': (result && result.why) || '本楼不需要插图',
            };
            if (!result || !result.ok) {
                feedback('error', `插图生成失败：${(result && result.error) || '未返回具体原因'}`);
            } else if (skipped[result.reason]) {
                return skip(result, `插图已跳过：${skipped[result.reason]}`);
            } else {
                feedback('success', `插图完成：已生成 ${result.count || 0} 张`);
            }
            return result || { ok: false, reason: 'error' };
        } catch (error) {
            feedback('error', `插图异常：${(error && error.message) || error || '未知错误'}`);
            return { ok: false, reason: 'error' };
        } finally {
            setIllustrationPending(current, false);
        }
    }

    async function runManualAssetGeneration({ deferSkip = false } = {}) {
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        const feedback = (level, message, generating = false) => {
            if (options.imageJobLog && typeof options.imageJobLog.add === 'function') options.imageJobLog.add(level, message);
            if (state.activeReader !== current) return;
            if (generating) writeGenerating();
            else imageNotice(level, message);
        };
        // 没有可补全素材时交给重画当前图，这类跳过不必单独提示。
        const skip = (result, message) => {
            if (!deferSkip) {
                feedback(result && result.reason === 'nothing-missing' ? 'skipped' : 'warn', message);
                return result;
            }
            return { ...result, skipMessage: message };
        };
        const service = options.generatedAssets;
        if (!service || typeof service.processMessage !== 'function') {
            feedback('error', '补全素材不可用：素材生成服务未就绪');
            return { ok: false, reason: 'service-unavailable' };
        }
        const target = readManualFloor(current);
        const messageId = target.messageId;
        if (!target.floor) return skip({ ok: true, reason: target.reason }, `补全素材已跳过：${target.message}`);
        if (current.assetGenerationPending) {
            feedback('info', '补全素材处理中，请等待当前任务完成', true);
            return { ok: true, reason: 'busy' };
        }
        current.assetGenerationPending = true;
        feedback('info', `第 ${messageId} 楼补全素材：正在检查未登记的人物和场景…`, true);
        try {
            const result = await service.processMessage(Number(messageId), { manual: true });
            const skipped = {
                disabled: '请在设置中开启自动背景或自动立绘并保存',
                'scene-assets-disabled': '请在设置中开启场景素材并保存',
                'not-eligible': '请先切到最新的 AI 回复楼层',
                'nothing-missing': '本楼素材已齐全，无需重复生成',
            };
            if (!result || !result.ok) {
                feedback('error', `补全素材失败：${(result && result.error) || '未返回具体原因'}`);
            } else if (result.reason === 'already-decided') {
                feedback('warn', '补全素材已跳过：本楼正在处理或已完成');
            } else if (skipped[result.reason]) {
                return skip(result || { ok: false, reason: 'error' }, `补全素材已跳过：${skipped[result.reason]}`);
            } else {
                feedback('success', `已生成 ${result.count || 0} 项素材，可在「角色」与「场景 › 待确认」中查看入库`);
            }
            return result || { ok: false, reason: 'error' };
        } catch (error) {
            feedback('error', `补全素材异常：${(error && error.message) || error || '未知错误'}`);
            return { ok: false, reason: 'error' };
        } finally {
            current.assetGenerationPending = false;
        }
    }

    async function regenerateCurrentImage() {
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        if (typeof options.regenerateImage !== 'function') {
            writeToast('暂不支持重画图片');
            return { ok: false, reason: 'provider-not-enabled' };
        }
        if (current.regenPending) {
            writeGenerating();
            return { ok: false, reason: 'regen-pending' };
        }
        current.regenPending = true;
        const overlay = current.dom && current.dom.root;
        const bgContainer = overlay && overlay.querySelector ? overlay.querySelector('#igs-bg') : null;
        ensureImageLoadingSpinner(bgContainer);
        writeGenerating();
        let result;
        try {
            result = await options.regenerateImage(buildImageActionContext(
                current,
                resolveBridgeConfigSnapshot({ mode: current.mode }),
            ));
        } catch (error) {
            result = { ok: false, reason: error && error.message || 'regen-failed' };
        } finally {
            current.regenPending = false;
            removeImageLoadingSpinner(bgContainer);
        }
        if (state.activeReader !== current) return result;
        if (result && result.ok !== false && result.imageState) {
            // 重画已经落定：在跑的后台轮询可能还拿着旧一版（绑定数为 0）的收集结果，
            // 让它作废，否则签名一变就整页重绘，把刚画好的图盖回去。
            current.imagePollToken += 1;
            current.imagePolling = false;
            current.payload.imageState = cloneData(result.imageState);
            rerenderActiveReader();
        }
        if (result && result.ok !== false) imageNotice('success', '图片已更新');
        else imageNotice('error', `重新生图失败：${describeRegenFailure(result && result.reason)}`);
        return result;
    }

    function readLiveVisibleText(current) {
        if (!current) return '';
        const messageId = current.snapshot && current.snapshot.messageId != null
            ? current.snapshot.messageId
            : (current.payload && current.payload.messageId);
        const doc = getRootDocument(options.global);
        let element = null;
        if (doc && messageId != null) {
            element = doc.querySelector(`#chat .mes[mesid="${messageId}"]`)
                || doc.querySelector(`#chat .mes[data-mesid="${messageId}"]`);
        }
        if (!element && current.payload && current.payload.message) {
            element = current.payload.message.element || null;
        }
        if (!element) return '';
        // 取可见正文要深克隆整条消息 DOM，翻页时每次都做代价不小；宿主回写正文必然改变
        // textContent，所以同一节点且 textContent 未变时复用上次结果。
        const sourceElement = element.querySelector?.('.mes_text') || element;
        const fingerprint = typeof sourceElement.textContent === 'string' ? sourceElement.textContent : null;
        const memo = current.liveTextMemo;
        if (fingerprint !== null && memo && memo.element === element && memo.fingerprint === fingerprint) {
            return memo.text;
        }
        const text = getVisibleMessageTextFromElement(element);
        current.liveTextMemo = fingerprint === null ? null : { element, fingerprint, text };
        return text;
    }

    // 工具栏「重新加载」：清缓存后按当前楼层走完整打开流程重建阅读器，近似插件重载。
    async function reloadActiveReader() {
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        // 只在用户显式刷新时重试失败资源；普通翻页/重绘不清失败状态。
        imageResourceCache.clearFailures();
        options.generatedAssets?.clearImageReadFailures?.();
        floorAssetPlan = { key: '', urls: [] };
        if (typeof options.openViewerFromMessage !== 'function') return rescanCurrentImages();
        const messageId = isEmbeddedReaderMode(current.mode)
            ? current.mountMessageId
            : current.snapshot && current.snapshot.messageId;
        if (messageId == null) return rescanCurrentImages();
        const keepIndex = isEmbeddedReaderMode(current.mode) && current.turnOffset > 0 ? 0 : current.index;
        const turnOffset = isEmbeddedReaderMode(current.mode) ? 0 : current.turnOffset;
        sourceCache.invalidate();
        tableData.invalidate();
        const result = await options.openViewerFromMessage(messageId, current.mode, { startAtEnd: false, turnOffset });
        if (!result || result.ok === false) {
            writeToast('重新加载失败');
            return result || { ok: false, reason: 'reload-failed' };
        }
        const next = state.activeReader;
        if (next && keepIndex > 0) {
            const segments = next.snapshot && next.snapshot.content ? next.snapshot.content.segments || [] : [];
            next.index = Math.min(keepIndex, Math.max(0, segments.length - 1));
            rerenderActiveReader();
        }
        writeToast('已重新加载');
        return { ok: true, reloaded: true, messageId };
    }

    async function rescanCurrentImages() {
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        sourceCache.invalidate();
        tableData.invalidate();
        if (typeof options.collectMessageImages !== 'function') {
            writeToast('当前无法加载图片');
            return { ok: false, reason: 'collect-not-available' };
        }
        const overlay = current.dom && current.dom.root || (options.global || globalThis).document && (options.global || globalThis).document.querySelector('#igs-overlay');
        const bgContainer = overlay && overlay.querySelector('#igs-bg');
        ensureImageLoadingSpinner(bgContainer);

        const unified = resolveBridgeConfigSnapshot({ mode: current.mode });
        const context = buildImageActionContext(current, unified);
        // 并行：重扫图片 + 重扫正文（用最新 bridge 配置重新解析）。
        const [imageResult] = await Promise.all([
            options.collectMessageImages({
                ...context,
                messageId: current.snapshot && current.snapshot.messageId,
                preferredImageIndex: context.imageIndex,
                skipCache: true,
                requiresMessageScope: Array.isArray(context.imageState && context.imageState.slots)
                    && context.imageState.slots.length > 0,
            }),
            Promise.resolve().then(() => {
                // 重扫正文：把最新筛选/格式化配置写回 payload，并清掉缓存的分段，
                // 让 rerender 时 buildReaderSnapshot 用最新配置重新解析正文。
                current.payload.sourceFilter = unified.bridge.sourceFilter;
                current.payload.virtualRegex = unified.bridge.virtualRegex;
                current.payload.textSegments = null;
                current.payload.segmentImageSlots = null;
                current.payload.sceneDirectives = null;
                // 重抓 DOM 可见文本：关键词过滤插件（如 Veridis）只改 .mes_text 渲染层、
                // 移动端宿主回写 chat[n].mes 滞后时，刷新需拿到最新渲染文本而非打开时的旧快照。
                const freshVisible = readLiveVisibleText(current);
                if (freshVisible) current.payload.visibleText = freshVisible;
            }),
        ]);

        removeImageLoadingSpinner(bgContainer);
        if (!imageResult || imageResult.ok === false) {
            // 图片没扫到也要应用正文重扫并回到第一页。
            current.index = 0;
            rerenderActiveReader();
            writeToast('已刷新正文（未找到图片）');
            return imageResult || { ok: false, reason: 'rescan-failed' };
        }
        const nextBoundCount = countBoundImageSlots(imageResult);
        current.payload.imageState = cloneData(imageResult);
        current.index = 0;
        rerenderActiveReader();
        writeToast(`已刷新，已加载 ${nextBoundCount}/${imageResult.expectedCount || imageResult.count || 0} 张图`);
        return { ok: true, boundCount: nextBoundCount, imageState: imageResult };
    }

    async function saveCurrentImage() {
        const current = state.activeReader;
        if (!current) return { ok: false, reason: 'reader-not-open' };
        const context = buildImageActionContext(
            current,
            resolveBridgeConfigSnapshot({ mode: current.mode }),
        );
        const content = current.snapshot && current.snapshot.content || {};
        const identity = current.illustrationIdentity || null;
        const targetUrl = String(content.illustrationUrl || context.currentUrl || '').trim();
        const saveImage = typeof options.saveImage === 'function'
            ? options.saveImage
            : async () => ({ ok: false, reason: 'missing-save-handler' });
        const result = await saveImage({
            ...context,
            url: targetUrl,
            chatId: String(identity && identity.chatId || ''),
            ...(identity && identity.swipeId != null ? { swipeId: Number(identity.swipeId) } : {}),
            illustrationActive: Boolean(content.illustrationActive),
            illustrationSlot: content.illustrationSlot ?? null,
            illustrationUrl: String(content.illustrationUrl || ''),
            backgroundImage: String(content.backgroundImage || ''),
            backgroundSourceUrl: String(content.backgroundSourceUrl || ''),
            backgroundMatch: content.backgroundMatch ? cloneData(content.backgroundMatch) : null,
        });
        writeToast(resolveReaderActionToast(result, {
            success: '已开始保存图片',
            fallback: '当前图片无法保存',
        }));
        return result;
    }

    function startReaderImagePolling(current) {
        if (!current || typeof options.collectMessageImages !== 'function') return;
        if (!shouldPollReaderImages(current.snapshot && current.snapshot.content)) return;
        const token = (current.imagePollToken || 0) + 1;
        current.imagePollToken = token;
        current.imagePolling = true;
        pollReaderImages(current, token);
    }

    async function pollReaderImages(current, token) {
        const unified = resolveBridgeConfigSnapshot({ mode: current.mode });
        const imageApi = unified.bridge && unified.bridge.imageApi || {};
        const intervalMs = normalizePollInterval(imageApi.initialPollIntervalMs || imageApi.pollIntervalMs);
        const attempts = normalizePollAttempts(imageApi.initialPollAttempts);
        let previousSignature = String(current.snapshot && current.snapshot.content && current.snapshot.content.imageSignature || '');
        let previousBoundCount = Number(current.snapshot && current.snapshot.content && current.snapshot.content.imageBoundCount || 0) || 0;
        // 只在拿到新的图片地址时重渲染；同一地址反复命中不再整页重绘。
        let previousUrl = '';

        for (let attempt = 0; attempt < attempts; attempt += 1) {
            await waitForReaderImagePoll(intervalMs, options.global);
            if (!state.activeReader || state.activeReader !== current || current.imagePollToken !== token) return;
            const context = buildImageActionContext(current, resolveBridgeConfigSnapshot({ mode: current.mode }));
            const result = await options.collectMessageImages({
                ...context,
                messageId: current.snapshot && current.snapshot.messageId,
                preferredImageIndex: context.imageIndex,
                requiresMessageScope: Array.isArray(context.imageState && context.imageState.slots)
                    && context.imageState.slots.length > 0,
            });
            // 收集期间可能已经重画过：这一份是旧结果，套用会把刚画好的图盖掉。
            if (!state.activeReader || state.activeReader !== current || current.imagePollToken !== token) return;
            if (!result || result.ok === false) continue;
            const nextBoundCount = countBoundImageSlots(result);
            const nextSignature = String(result.signature || '');
            const currentUrl = String(result.currentUrl || result.displayUrl || '').trim();
            if (nextSignature !== previousSignature || nextBoundCount > previousBoundCount || (currentUrl && currentUrl !== previousUrl)) {
                current.payload.imageState = cloneData(result);
                rerenderActiveReader();
                previousSignature = nextSignature;
                previousBoundCount = nextBoundCount;
                previousUrl = currentUrl;
                if (!shouldPollReaderImages(current.snapshot && current.snapshot.content)) {
                    current.imagePolling = false;
                    return;
                }
            }
        }
        if (state.activeReader === current && current.imagePollToken === token) {
            current.imagePolling = false;
            rerenderActiveReader();
        }
    }

    function moodAutoTimers() {
        const clock = options.global || globalThis;
        return {
            setTimeout: typeof clock.setTimeout === 'function' ? clock.setTimeout.bind(clock) : globalThis.setTimeout.bind(globalThis),
            clearTimeout: typeof clock.clearTimeout === 'function' ? clock.clearTimeout.bind(clock) : globalThis.clearTimeout.bind(globalThis),
        };
    }

    function moodAutoContext() {
        const draft = state.activeSettings && state.activeSettings.draft && state.activeSettings.draft.bridge;
        if (draft) {
            return {
                enabled: draft.sceneAssets && draft.sceneAssets.moodAutoClassify === true,
                groups: normalizeMoodGroups(draft.sceneAssets && draft.sceneAssets.moodGroups),
                llm: resolveSecondaryLlm(draft.autoIllustration),
            };
        }
        const unified = resolveBridgeConfigSnapshot({ mode: state.activeReader ? state.activeReader.mode : 'default' });
        const assets = unified.bridge && unified.bridge.sceneAssets;
        return {
            enabled: Boolean(assets && assets.moodAutoClassify === true),
            groups: normalizeMoodGroups(assets && assets.moodGroups),
            llm: resolveSecondaryLlm(unified.bridge && unified.bridge.autoIllustration),
        };
    }

    function reportMoodAuto(message) {
        if (state.activeSettings) {
            state.activeSettings.asyncState.moodAutoStatus = message;
            if (!moodAutoDisposed) rerenderSettings();
            return;
        }
        if (message) writeToastSafe(message);
    }

    function commitAutoMoodGroups(nextGroups) {
        if (state.activeSettings && state.activeSettings.draft && state.activeSettings.draft.bridge) {
            const assets = state.activeSettings.draft.bridge.sceneAssets || (state.activeSettings.draft.bridge.sceneAssets = {});
            assets.moodGroups = cloneData(nextGroups);
            return persistSettingsDraft();
        }
        const save = typeof options.saveUnifiedSettings === 'function' ? options.saveUnifiedSettings : null;
        if (!save) return { ok: false, reason: 'missing-save-handler' };
        const unified = resolveBridgeConfigSnapshot({ mode: state.activeReader ? state.activeReader.mode : 'default' });
        const result = save({
            bridge: { ...unified.bridge, sceneAssets: { ...(unified.bridge.sceneAssets || {}), moodGroups: nextGroups } },
            readerMode: unified.readerMode,
            readerSettings: unified.readerSettings,
        });
        return result || { ok: false, reason: 'save-failed' };
    }

    function scheduleMoodAutoClassify() {
        if (moodAutoDisposed) return;
        const clock = moodAutoTimers();
        if (moodAutoTimer) clock.clearTimeout(moodAutoTimer);
        moodAutoTimer = clock.setTimeout(() => {
            moodAutoTimer = 0;
            void runMoodAutoClassify();
        }, 280);
    }

    async function runMoodAutoClassify() {
        if (moodAutoDisposed) return;
        if (moodAutoRunning) {
            moodAutoAgain = true;
            return;
        }
        const storage = (options.global || globalThis).localStorage;
        const context = moodAutoContext();
        if (!context.enabled || !storage || typeof options.requestMoodClassification !== 'function') return;
        const labels = context.groups.map((group) => String(group.label || '').trim()).filter(Boolean);
        if (!labels.length) return;
        const pending = loadMoodReview(storage);
        const fresh = [];
        for (const item of pending) {
            const word = String(item && item.word || '').trim();
            if (!word) continue;
            if (resolveMoodGroup(word, context.groups)) removeMoodReview(storage, word);
            else fresh.push(word);
        }
        if (!fresh.length) return;
        const groupsSnapshot = JSON.stringify(context.groups);
        moodAutoRunning = true;
        try {
            const raw = await options.requestMoodClassification(
                buildMoodClassificationRequest(context.groups, fresh),
                context.llm,
            );
            if (moodAutoDisposed) return;
            const live = moodAutoContext();
            if (!live.enabled || JSON.stringify(live.groups) !== groupsSnapshot) {
                moodAutoAgain = true;
                return;
            }
            const results = parseMoodClassification(raw, fresh, labels);
            const still = fresh.filter((word) => loadMoodReview(storage).some((item) => item.word === word));
            if (!still.length) return;
            const kept = new Map([...results].filter(([word]) => still.includes(word)));
            const saved = commitAutoMoodGroups(applyMoodAssignments(live.groups, kept));
            if (!saved || saved.ok === false) {
                reportMoodAuto('归类失败，新情绪仍留在待确认');
                return;
            }
            for (const word of still) removeMoodReview(storage, word);
            if (state.activeReader) rerenderActiveReader();
            reportMoodAuto(state.activeSettings ? `已归入 ${still.length} 个新情绪` : `已把 ${still.length} 个新情绪归入情绪组`);
        } catch {
            if (!moodAutoDisposed) reportMoodAuto('归类失败，新情绪仍留在待确认');
        } finally {
            moodAutoRunning = false;
            if (moodAutoAgain && !moodAutoDisposed) {
                moodAutoAgain = false;
                scheduleMoodAutoClassify();
            }
        }
    }

    function noteUnlistedMood(spriteHit, mood, sceneAssets) {
        const word = String(mood || '').trim();
        const quality = spriteHit && spriteHit.quality;
        if (!word || !['fuzzy', 'default', 'none'].includes(quality)) return;
        if (resolveMoodGroup(word, sceneAssets.moodGroups)) return;
        const slots = sceneAssets.characters && sceneAssets.characters[spriteHit.character];
        if (slots && Object.prototype.hasOwnProperty.call(slots, word)) return;
        const storage = (options.global || globalThis).localStorage;
        if (!storage) return;
        recordMoodReview(storage, { word, character: spriteHit.character, quality, group: spriteHit.slot });
    }

    // 一楼里的新情绪收成一份，只请求一次副 API。翻页不再逐条请求。
    function noteFloorMoods(messageId, directives, sceneAssets) {
        if (!sceneAssets || sceneAssets.enabled !== true) return;
        const storage = (options.global || globalThis).localStorage;
        if (!storage || !Array.isArray(directives)) return;
        const seen = new Set();
        const words = [];
        for (const directive of directives) {
            if (!directive || (directive.type !== 'char' && directive.type !== 'thought')) continue;
            const word = String(directive.mood || '').trim();
            if (!word || seen.has(word)) continue;
            seen.add(word);
            if (resolveMoodGroup(word, sceneAssets.moodGroups)) continue;
            const character = resolveCharacterKey(sceneAssets.characters, sceneAssets.characterAliases, directive.character) || directive.character;
            const slots = sceneAssets.characters && sceneAssets.characters[character];
            if (slots && Object.prototype.hasOwnProperty.call(slots, word)) continue;
            words.push(word);
            recordMoodReview(storage, { word, character, quality: 'default' });
        }
        if (sceneAssets.moodAutoClassify !== true || !words.length) return;
        const signature = `${messageId}|${words.join('\n')}`;
        if (signature === moodAutoFloorSent) return;
        if (state.activeReader && state.activeReader.streamPhase === 'streaming') {
            moodAutoFloorWaiting = signature;
            return;
        }
        moodAutoFloorSent = signature;
        moodAutoFloorWaiting = '';
        scheduleMoodAutoClassify();
    }

    // 服装栏写了该角色没登记的服装名：记入待确认服装词，供设置页一键归入或新建。
    function noteUnlistedOutfits(directives, sceneAssets) {
        const storage = (options.global || globalThis).localStorage;
        if (!storage) return;
        const resolveOutfit = createOutfitResolver(sceneAssets);
        dropConfirmedOutfitReview(storage, (character, word) => Boolean(resolveOutfit(character, word)));
        const fresh = [];
        for (const d of directives) {
            if (!d || !d.unknownOutfit || !d.character) continue;
            const character = resolveCharacterKey(sceneAssets.characters, sceneAssets.characterAliases, d.character) || d.character;
            if (recordOutfitReview(storage, { character, word: d.unknownOutfit })) fresh.push({ character, word: d.unknownOutfit });
        }
        if (!fresh.length) return;
        // 自动衣柜开着（默认）时不打断阅读：排到本楼最后一页的入库面板里，用下拉菜单选归入已有 / 用衣柜 / 生成新衣服。
        if (sceneAssets.wardrobeAutoFlow !== false) {
            const wardrobe = normalizeWardrobe(sceneAssets.wardrobe);
            for (const { character, word } of fresh) {
                if (pendingOutfitAsks.some((a) => a.character === character && a.word === word)) continue;
                const fuzzy = Object.prototype.hasOwnProperty.call(wardrobe, word) ? word : fuzzyOutfitName(wardrobe, word);
                const outfits = (sceneAssets.characterOutfits && sceneAssets.characterOutfits[character]) || {};
                pendingOutfitAsks.push({ character, word, choices: [
                    ...(fuzzy ? [{ value: `w:${fuzzy}`, label: `用衣柜里的「${fuzzy}」` }] : []),
                    ...Object.keys(outfits).map((name) => ({ value: `o:${name}`, label: `归入「${name}」（加别名）` })),
                    { value: 'new', label: `生成新衣服「${word}」` },
                ] });
            }
            return;
        }
        writeToast(`有新服装待确认：${fresh.map((f) => `「${f.character}」的「${f.word}」`).join('、')}，可到「角色 › 待确认」处理`, 4200);
    }

    function buildReaderSnapshot(payload, mode, readerSettings, index = 0) {
        const scene = payload.scene || (payload.render && payload.render.scene) || {};
        const buildStatusHudForSnapshot = (settings, speaker, emotion, sceneInfo, isNarration, outfitFor, spriteAvatar) => {
            const statusHud = normalizeStatusHudSettings(settings && settings.statusHud);
            // 状态栏显示权始终归状态栏自身开关；开启数值系统时只负责联动打开状态栏开关，不接管或覆盖用户的手动关闭。
            if (!statusHud.enabled) return buildStatusHudModel({ settings: statusHud, character: '', emotion: '', location: '' });
            const tavernLookup = typeof options.statsLookup === 'function' ? options.statsLookup() : null;
            const statsSystemOn = Boolean((typeof options.isStatsEnabled === 'function' && options.isStatsEnabled()) || tavernLookup);
            const sceneAssets = (settings && settings._sceneAssets) || {};
            const usesTables = statusHudUsesTables(statusHud);
            const readResult = usesTables ? readStatusHudTables() : null;
            const info = sceneInfo && typeof sceneInfo === 'object' ? sceneInfo : {};
            const hud = buildStatusHudModel({ settings: statusHud, sceneAssets, character: speaker, emotion, location: info.location, time: info.time, weather: info.weather, isNarration, readResult, outfitFor, spriteAvatar, parsedTables: usesTables ? tableData.parsed() : [], rowFor: tableData.rowFor });
            // 开启数值系统时状态栏常驻显示主角区（生命、体力、压力、金钱）；说话人是主角时只显示一块不重复，其余角色叠加好感等人际数值。
            const protagonistLookup = tavernLookup && typeof options.statsProtagonistLookup === 'function' ? options.statsProtagonistLookup() : null;
            const statsLookup = protagonistLookup ? (name) => protagonistLookup(name) || tavernLookup(name) : tavernLookup;
            const heroBlock = tavernLookup && typeof options.statsProtagonistBlock === 'function' ? options.statsProtagonistBlock() : null;
            const userName = String((getSillyTavernContext(options.global || globalThis) || {}).name1 || '');
            // 「设为User立绘」的角色名常与酒馆用户名不同，也按主角处理。
            const userCharacter = String(sceneAssets.userCharacter || '').trim();
            const asHero = Boolean(userCharacter) && (speaker === userCharacter || hud.character === userCharacter);
            const heroSpeaker = asHero ? PROTAGONIST : speaker;
            const composed = withConcreteAvatar(dropUserFavor(composeStatsHud(hud, { lookup: statsLookup, heroLookup: protagonistLookup, heroBlock, speaker: heroSpeaker }), heroSpeaker, userName));
            if (composed && statsSystemOn) composed.alwaysShow = true;
            // 好感总览数据信号：数值系统有已登记角色，或状态栏已选到读取表；旁白页、只有主角条的页面据此也显示入口。
            let favorData = false;
            try {
                const live = typeof options.statsFavorOverview === 'function' ? options.statsFavorOverview() : null;
                favorData = live ? Boolean(live.people && live.people.length) : Boolean(usesTables && resolveStatusHudPicks(statusHud, readResult, tableData.parsed()).length);
            } catch (_) { favorData = false; }
            if (composed && favorData) composed.favorData = true;
            return composed;
        };
        const readStatusHudTables = () => tableData.read();
        const render = payload.render || {};
        const stage = render.stage || {};
        const liveMessage = (payload.message && payload.message.raw) || payload.message || payload.raw || '';
        const parseOptions = {
            sourceFilter: payload.sourceFilter,
            virtualRegex: payload.virtualRegex,
            visibleText: payload.visibleText,
            sceneAssets: readerSettings._sceneAssets,
            sentencePaging: readerSettings._sentencePaging,
            dialogueSentencePaging: readerSettings._dialogueSentencePaging,
        };
        const sourceSignature = sourceCache.signature({
            messageId: payload.messageId,
            rawText: getMessagePrimaryText(liveMessage),
            visibleText: payload.visibleText,
            sourceFilter: payload.sourceFilter,
            virtualRegex: payload.virtualRegex,
            sceneAssetsEnabled: Boolean(readerSettings._sceneAssets && readerSettings._sceneAssets.enabled),
            sentencePaging: Boolean(readerSettings._sentencePaging),
            dialogueSentencePaging: Boolean(readerSettings._dialogueSentencePaging),
        });
        const cached = sourceCache.get(sourceSignature, { liveMessage, parseOptions });
        const extracted = cached.value || buildIgsTextPayload(liveMessage, parseOptions);
        const chatId = typeof options.getCurrentChatId === 'function' ? options.getCurrentChatId() : '';
        tableData.useFloor(`${chatId}|${payload.messageId ?? ''}`);
        const userName = String((getSillyTavernContext(options.global || globalThis) || {}).name1 || '');
        const prepared = sourceCache.prepare(sourceSignature, [
            scene.text, scene.formattedText, scene.speaker, payload.formattedText, payload.textSegments, payload.raw,
            payload.inheritedSceneState, payload.inheritedOutfits, payload.inheritedDread,
            payload.liveContext, payload.stormContext, payload.battleContext, readerSettings._sceneAssets,
            systemRolePrepareKey(readerSettings.systemRole), readerSettings.liveFx?.enabled === true,
            readerSettings.liveFx?.darkAll, readerSettings.liveFx?.darkSkin, readerSettings.liveFx?.terminalTone,
            readerSettings.feedFx?.enabled === true, readerSettings.feedFx?.storm?.enabled !== false,
            readerSettings.cgHoldPages, userName, chatId,
            readerSettings._live2d?.enabled === true, live2dBindingsPrepareKey(readerSettings._live2d?.bindings),
        ], () => {
            // A matched exclusion must never be undone by stale scene/payload text.
            const enforceExcludedText = extracted.hasExcludedTextBlocks === true;
            const text = enforceExcludedText ? extracted.formattedText : firstRenderableText(
                scene.text,
                scene.formattedText,
                payload.formattedText,
                extracted.formattedText,
                extracted.visibleText,
                extracted.cleanedRaw,
                getMessagePrimaryText(liveMessage),
                payload.raw,
            );
            // 剥离空台词分段里的 [人名]：前缀后，再判断是否有可见正文。
            const dialogueBody = (value) => {
                const source = String(value == null ? '' : value).trim();
                const match = source.match(/^\[([^\]\n]+)\]\s*[:：]\s*([\s\S]*)$/);
                return match ? match[2].trim() : source;
            };
            const extractedSegments = Array.isArray(extracted.textSegments) ? extracted.textSegments : [];
            const hasExtractedSegments = extractedSegments.some((segment) => String(segment || '').trim());
            let segments = enforceExcludedText
                ? extractedSegments
                : Array.isArray(payload.textSegments) && payload.textSegments.length
                ? payload.textSegments
                : hasExtractedSegments
                    ? extractedSegments
                    : buildTextSegments(stripSceneDirectiveLines(text));
            // 场景指令可能紧贴正文（如「正文。[igs-scene:…]」），所有分段来源都必须再剥离一次，
            // 否则标签会作为正文渲染进对话框。
            // 剥离后为空的段（场景标签、空台词、不可见格式字符）直接丢弃。
            const visibleSegments = segments
                .map((seg) => stripSceneDirectivesInline(String(seg || '').replace(/[\u200B-\u200C\u2060-\u2064]/g, '')))
                .filter((seg) => {
                    const visible = String(seg || '').trim();
                    // ZWJ can join emoji: ignore it when deciding if a page is empty, but preserve it in readable text.
                    const readable = visible.replace(/\u200D/g, '');
                    return readable.length > 0 && (!/^\[[^\]\n]+\]\s*[:：]/.test(readable)
                        || stripWrappingQuotes(dialogueBody(readable)).length > 0);
                });
            segments = visibleSegments.length ? visibleSegments : enforceExcludedText ? [] : [''];

            const floor = prepareReaderFloor({ text, segments, extracted, payload, scene, readerSettings, userName });
            noteFloorMoods(firstDefined(payload.messageId, payload.message && payload.message.id, ''), floor.sceneDirectives, readerSettings._sceneAssets);
            if (readerSettings._sceneAssets?.enabled) noteUnlistedOutfits(floor.outfitDirectives, readerSettings._sceneAssets);
            return floor;
        });
        const { text, segments } = prepared;
        queueMicrotask(() => {
            const current = state.activeReader;
            if (mediaHostDisposed || current?.snapshot?.[preparedFloorKey] !== prepared || current.awaitingReply || current.streamPhase === 'streaming') return;
            const floor = options.readTtsFloor?.(payload.messageId);
            const identity = `${chatId}|${payload.messageId}|${floor?.swipeId || 0}`;
            ttsFloorPreloader.startPrepared(prepared, readerSettings, { identity, userName });
        });
        if (!segments.length) return { content: { segments: [] } };
        const normalizedIndex = Math.max(0, Math.min(segments.length - 1, Number(index) || 0));
        const segmentImageSlots = Array.isArray(payload.segmentImageSlots) && payload.segmentImageSlots.length
            ? payload.segmentImageSlots
            : extracted.segmentImageSlots;
        const imageState = normalizeSnapshotImageState(
            payload.imageState,
            resolveSegmentImageIndex({ imageState: payload.imageState, segmentImageSlots }, normalizedIndex),
        );
        const displayImageState = applyImageCountOverride(imageState, readerSettings.imageCountOverride);
        // 分段缺失时给空串：绝不用整篇 text 兜底，否则会凭空多出一页「全文」。
        const currentText = segments[normalizedIndex] == null ? '' : String(segments[normalizedIndex]);
        const htmlCardIndex = parseHtmlCardMarker(currentText);
        const htmlCard = htmlCardIndex >= 0 && Array.isArray(extracted.htmlCards)
            ? String(extracted.htmlCards[htmlCardIndex] || '')
            : '';
        const sceneAssetsEnabled = readerSettings._sceneAssets && readerSettings._sceneAssets.enabled;
        const backgroundImage = firstNonEmptyString(
            displayImageState.displayUrl,
            displayImageState.currentUrl,
            scene.generatedImage && scene.generatedImage.value,
            stage.layers && stage.layers.generated && stage.layers.generated.resource && stage.layers.generated.resource.value,
            stage.layers && stage.layers.background && stage.layers.background.resource && stage.layers.background.resource.url,
            '',
        );
        const sceneAssets = readerSettings._sceneAssets || null;
        const chatIndex = parseChatMarker(currentText);
        const chatBlock = chatIndex >= 0 && Array.isArray(extracted.chats) ? extracted.chats[chatIndex] || null : null;
        const chatSettings = normalizeChatShowSettings(readerSettings.chatShow);
        // AI 把系统角色写成 [igs-msg] 且整段没有真人消息时，不开聊天页，按系统角色旁白显示。
        const systemOnlyChat = Boolean(chatBlock) && chatBlock.messages.every((m) => m.kind !== 'msg' || isSystemRole(m.sender, readerSettings.systemRole));
        const chatPage = Boolean(chatBlock) && chatSettings.enabled && !systemOnlyChat;
        const chatContext = chatPage ? getSillyTavernContext(options.global || globalThis) : null;
        const chat = chatPage ? buildChatPageModel(chatBlock, chatSettings, {
            userName: chatContext && chatContext.name1 ? String(chatContext.name1) : '',
            characterAliases: sceneAssets && sceneAssets.characterAliases,
            theme: resolveChatTheme(readerSettings.dialogSkin),
            systemRole: readerSettings.systemRole,
            nameColorOf: (key) => manualNameColor(sceneAssets, key),
            pagesAfter: segments.length - 1 - normalizedIndex,
            avatarFor: (key) => concreteReaderAssetUrl(resolveStatusAvatar(sceneAssets && sceneAssets.statusAvatars, key)),
        }) : null;
        const hideChatSprite = chatPage && chatSettings.hideSprites;
        const generatedAssets = options.generatedAssets || null;
        const resolveGenerated = (url) => (isGeneratedAssetUrl(url)
            ? (generatedAssets ? generatedAssets.resolveUrl(url) : '')
            : (url || ''));
        const assetMatchCtx = {
            chatId,
            sceneAssets,
            generatedAssets: sceneAssets && sceneAssets.generated,
            imageAvailability: readerSpriteAvailability,
            strict: readerSettings._strictBackgroundMatch === true,
            live2dConfig: readerSettings._live2d,
            tempBackground: generatedAssets ? generatedAssets.tempBackground : null,
            tempSceneTime: generatedAssets ? generatedAssets.tempSceneTime : null,
            tempSprite: generatedAssets ? generatedAssets.tempSprite : null,
            isMissingImage: missingImageProbe(generatedAssets),
            isUnavailableImage: unavailableImageProbe(generatedAssets),
            tempSpriteForOutfit: generatedAssets ? generatedAssets.tempSpriteForOutfit : null,
        };
        const floorAssets = prepareReaderFloorAssets(prepared, { payload, readerSettings, assetMatchCtx, tableData });
        const page = prepared.pages[normalizedIndex];
        let finalBackgroundImage = backgroundImage;
        let finalBackgroundTimed = false;
        const hideSpriteOnNsfw = !normalizeStatusHudSettings(readerSettings && readerSettings.statusHud).showSpriteOnNsfw;
        let spriteImage = null;
        let spriteLive2d = null;
        let pendingSpriteRef = '';
        let resolvedSpeaker = scene.speaker || '';
        let spriteCharacter = '';
        let spriteOutfit = '';
        // 本页说话人立绘已换成登记的「背影」图：渲染层不再镜像、不再压暗缩小。
        let spriteBackArt = false;
        let nsfwCgPortrait = '';
        let castSprites = [];
        // 非人角色：巨型候选（不占同屏槽位，渲染在立绘层后的独立层）与战斗对手。
        let castGiants = [];
        let creatureFoes = [];
        let pendingCastRefs = [];
        let spriteLeft = false;
        let speakerCastOrder = null;
        // 只给「复制本页诊断」用：记下立绘 / 背景这一页实际命中了哪一路。
        let spriteMatch = null;
        let backgroundMatch = null;
        const extractedSegmentImageSlots = Array.isArray(extracted.segmentImageSlots) ? extracted.segmentImageSlots : [];
        const rawSegmentSlotValue = extractedSegmentImageSlots[normalizedIndex];
        const segmentHasBoundSlot = rawSegmentSlotValue != null
            && Number.isFinite(Number(rawSegmentSlotValue))
            && Number(rawSegmentSlotValue) >= 0;
        const slotBoundUrl = segmentHasBoundSlot
            && Array.isArray(displayImageState.slots)
            && displayImageState.slots[Math.floor(Number(rawSegmentSlotValue))]
            ? String(displayImageState.slots[Math.floor(Number(rawSegmentSlotValue))].url || '').trim()
            : '';
        const { sceneStateForBg, sceneDread } = page;
        const inheritedSceneState = prepared.inheritedSceneState;
        const nsfwSpan = normalizeRomanceFxSettings(readerSettings.romanceFx).enabled ? page.nsfwSpan || null : null;
        const pageFx = clonePageFx(page.fx);
        decorateItemFx(pageFx, payload, segments, normalizedIndex, prepared, readerSettings);
        decorateGrowthFx(pageFx, payload, normalizedIndex, prepared, readerSettings);
        decorateCheckBadges(pageFx, payload, normalizedIndex, prepared, readerSettings);
        // 食物被吃掉 / 喝掉：表格少了食物、AI 写「使用」食物、或本页有进食标签时，角落卡片换成吃掉 / 喝掉。
        const dailyForEat = normalizeDailyFxSettings(readerSettings && readerSettings.dailyFx);
        applyEatToItems(pageFx, { itemOn: normalizeItemFxSettings(readerSettings && readerSettings.itemFx).enabled, eatOn: dailyForEat.enabled && dailyForEat.eat });
        // 约定到期：payload 带近楼约定时（仅「约定」标签开启），按表名含「全局」的表的当前时间判定当天到期项；读不到则不提醒。
        if (Array.isArray(payload.promiseHistory) && payload.promiseHistory.length) {
            if (prepared.promiseRevision !== tableData.revision || prepared.promiseHistory !== payload.promiseHistory) {
                const promiseTables = readStatusHudTablesSafe();
                const storyNow = promiseTables && promiseTables.ok !== false ? readStoryNow(tableData.parsed()) : null;
                prepared.promiseDue = resolveDuePromises(payload.promiseHistory, storyNow);
                prepared.promiseRevision = tableData.revision;
                prepared.promiseHistory = payload.promiseHistory;
            }
            pageFx.promiseDue = Array.isArray(prepared.promiseDue)
                ? prepared.promiseDue.map((item) => (item && typeof item === 'object' ? { ...item } : item))
                : prepared.promiseDue;
        }
        // 对手立绘：素材模式下按对手名取默认立绘，供遭遇演出与打对手的出招使用；找不到就不显示。
        const battleContext = payload.battleContext || null;
        const battleFoe = pageFx.battle && pageFx.battle.foe;
        if (battleContext && battleFoe && sceneAssets && sceneAssets.enabled) {
            pageFx.foeImage = resolveGenerated(floorAssets.sprite(battleFoe, '').url) || '';
        }
        // 非人对手（有 creature 档案；可写多个）：战斗未结束的页面自动上台，结束那一页也认得对手（击倒 / 败北 / 撤退演出）。
        // 人类对手与待定档不取图、行为不变。二阶段后的页面基准立绘换成狂暴档；演出用的威吓 / 受创 / 狂暴三档图随 fx 带给战斗演出。
        const creatureFoeRaw = battleFoe || (pageFx.battleOver && pageFx.battleOver.foe) || '';
        if (creatureFoeRaw && sceneAssets && sceneAssets.enabled && !(readerSettings.battleFx && readerSettings.battleFx.creature === false)) {
            const foeState = pageFx.battle || pageFx.battleOver || {};
            creatureFoes = resolveCreatureFoes({
                raw: creatureFoeRaw, dnaMap: sceneAssets.characterDna, canonical: (name) => canonicalName(sceneAssets, name),
                spriteOf: (name, mood) => floorAssets.sprite(name, mood), resolve: resolveGenerated,
                frenzy: foeState.frenzy, phases: pageFx.phases, withTiers: Boolean(battleContext),
            });
            // 本场战斗里已被击倒 / 收服的对手（群怪要所有身影都倒了）不再上台；本页自己的击倒与收服由演出播放。
            creatureFoes = creatureFoes.filter((f) => !foeIsDown(pageFx, f.raw, {
                group: f.profile.group === true || hasGroupSuffix(f.raw) || (pageFx.hits || []).some((h) => hasGroupSuffix(h.target) && sameFoeName(h.target, f.raw)),
                size: f.profile.size,
            }));
            if (battleContext && creatureFoes.length) {
                if (creatureFoes.length === 1 && splitFoeNames(creatureFoeRaw).length === 1) pageFx.foeTiers = creatureFoes[0].tiers;
                else pageFx.foes = creatureFoes.map((f) => ({ name: f.raw, image: f.image, tiers: f.tiers }));
            }
        }
        // NSFW 页整楼挂图；SFW 页只在事件那几页显示，之后回到背景和立绘。
        const illustrationHit = prepared.illustrations[normalizedIndex];
        const floorIdentity = state.activeReader && Number(state.activeReader.payload.messageId) === Number(payload.messageId)
            ? state.activeReader.illustrationIdentity
            : readIllustrationIdentity(payload.messageId);
        const illustrationUrl = illustrationHit && typeof options.getIllustrationUrl === 'function'
            ? String(options.getIllustrationUrl({
                chatId: floorIdentity && floorIdentity.chatId,
                messageId: firstDefined(payload.messageId, payload.message && payload.message.id, null),
                swipeId: floorIdentity && floorIdentity.swipeId,
                slot: illustrationHit.slot,
            }) || '')
            : '';
        // 没生成出自己的图时，只用这条标记已经绑上的槽位图（数据库生图）。
        // 不拿未绑定的图、也不拿别的数组位置上的图来顶。
        const boundMarkerUrl = illustrationHit && !illustrationUrl
            ? resolveBoundSlotImageUrl(displayImageState, illustrationHit.slot)
            : '';
        // CG 库：本页没有生成 / 插件 CG 时，按关键词或 [igs-cg:名字] 显示作者预置的那张，停留同 CG 停留页数。
        const eventCg = !illustrationHit && !slotBoundUrl && sceneAssets && sceneAssets.enabled && sceneAssets.eventCgs
            ? prepared.eventCgs[normalizedIndex]
            : null;
        const eventCgUrl = eventCg ? String(resolveGenerated(eventCg.url) || '') : '';
        // 标记只定位 CG；没有可显示图片时保留正常舞台，读回后再切入 CG。
        const cgWaiting = Boolean(illustrationHit) && !illustrationUrl && !boundMarkerUrl;
        let backgroundSourceUrl = '';
        if (illustrationUrl) {
            finalBackgroundImage = illustrationUrl;
            spriteImage = null;
            backgroundMatch = { source: 'cg' };
        } else if (boundMarkerUrl) {
            finalBackgroundImage = boundMarkerUrl;
            spriteImage = null;
            backgroundMatch = { source: 'bound-slot' };
        } else if (eventCgUrl) {
            finalBackgroundImage = eventCgUrl;
            backgroundSourceUrl = String(eventCg.url || '');
            spriteImage = null;
            backgroundMatch = { source: 'event-cg' };
        } else if (slotBoundUrl) {
            finalBackgroundImage = slotBoundUrl;
            spriteImage = null;
            backgroundMatch = { source: 'slot' };
        } else if (sceneAssets && sceneAssets.enabled) {
            if (sceneStateForBg && sceneStateForBg.scene) {
                const bgHit = floorAssets.background(sceneStateForBg);
                backgroundMatch = { source: bgHit.source, quality: bgHit.quality || '' };
                finalBackgroundImage = resolveGenerated(bgHit.url);
                backgroundSourceUrl = finalBackgroundImage ? String(bgHit.url || '') : '';
                finalBackgroundTimed = Boolean(finalBackgroundImage) && bgHit.timed === true;
                // 本楼写了新场景但图还没生成：先暂用上一楼场景的背景顶替，免得整屏空白；
                // 本楼场景图一生成就按上面的正常路径覆盖，不需要额外撤销。
                if (!finalBackgroundImage && bgHit.needsGeneration && inheritedSceneState
                    && inheritedSceneState.scene && inheritedSceneState.scene !== sceneStateForBg.scene) {
                    const inheritedHit = floorAssets.background(inheritedSceneState);
                    const inheritedUrl = resolveGenerated(inheritedHit.url);
                    if (inheritedUrl) {
                        finalBackgroundImage = inheritedUrl;
                        backgroundSourceUrl = String(inheritedHit.url || '');
                        finalBackgroundTimed = false;
                        backgroundMatch = { source: 'inherited', quality: inheritedHit.quality || '' };
                    }
                }
            } else {
                finalBackgroundImage = '';
            }
            spriteImage = null;
        }
        const cgActive = Boolean(illustrationUrl || boundMarkerUrl || eventCgUrl);
        // 挂 CG 的页另记本页的普通场景背景：战斗面板打开时背景换回它，不显示 CG。
        let sceneBackdrop = '';
        if (cgActive && sceneAssets && sceneAssets.enabled) {
            for (const st of [sceneStateForBg, inheritedSceneState]) {
                if (!st || !st.scene) continue;
                sceneBackdrop = resolveGenerated(floorAssets.background(st).url) || '';
                if (sceneBackdrop) break;
            }
        }
        // Per-segment classification from the formatted segment text itself.
        // Order matters: thought (*...*) is checked before dialogue ([名字]：) because
        // a thought segment looks like *[名字]：...* and would otherwise match dialogue.
        // Fallback: when the prefix was stripped (single-segment messages), use the
        // directive that lands on this exact segment index.
        // 角色台词若被成对引号整体包裹（AI 偶发额外输出中英文引号），前端不渲染引号。
        let { textType, bubbleSpeaker, segmentBody, bubbleMood, spriteMood, systemSpeaker } = page;
        const { spriteChar, narrationDropped } = page;
        spriteLeft = page.spriteLeft;
        if (sceneAssetsEnabled) {
            resolvedSpeaker = bubbleSpeaker;
            // NSFW 挂 CG 时对话框左侧的裸体头像：只跟本页自己的说话人（旁白页不继承上一位，直接不显示）。
            if (cgActive && htmlCardIndex < 0 && bubbleSpeaker && sceneStateForBg && sceneStateForBg.nsfw && sceneAssets && sceneAssets.enabled
                && (textType === 'dialogue' || textType === 'thought')
                && normalizeStatusHudSettings(readerSettings.statusHud).nsfwCgPortrait) {
                nsfwCgPortrait = resolveGenerated(floorAssets.nude(bubbleSpeaker, bubbleMood).url) || '';
            }
            // HTML 卡片独占舞台前景：不继承上一段角色的立绘，也不发起素材解析。
            if (htmlCardIndex < 0 && !hideChatSprite && !slotBoundUrl && !cgActive && sceneAssets && sceneAssets.enabled && (spriteChar || narrationDropped) && !(sceneStateForBg && sceneStateForBg.nsfw && hideSpriteOnNsfw)) {
                // 服装与偏移已按整楼原文准备；本页直接取对应结果，表格更新后按现有通知补齐。
                const outfitMap = sceneAssets.characterOutfits;
                const outfitOffset = page.outfitOffset;
                setActiveFormGenders([]);
                let outfitTrace = null;
                const outfitFor = (character) => withFormGender(character,
                    (outfitTrace = floorAssets.outfitFor(normalizedIndex, character)).outfit);
                // 变身形态：记下这一页在场角色的形态性别，供高度 / 语气音 / 朗读读取。
                const withFormGender = (character, outfit) => {
                    const name = canonicalName(sceneAssets, character);
                    const own = name && outfitMap && Object.hasOwn(outfitMap, name) ? outfitMap[name] : null;
                    const entry = own && outfit && Object.hasOwn(own, outfit) ? own[outfit] : null;
                    noteFormGender(name, entry && entry.form ? entry.form.gender : '');
                    return outfit;
                };
                const duel = getIntimateDuel();
                const duelOn = Boolean(duel && spriteChar && canonicalName(sceneAssets, spriteChar) === canonicalName(sceneAssets, duel.partner));
                const duelNude = duelOn && duel.stage >= 2 && Boolean(outfitMap && outfitMap[canonicalName(sceneAssets, spriteChar)] && Object.hasOwn(outfitMap[canonicalName(sceneAssets, spriteChar)], BUILTIN_NUDE_OUTFIT));
                if (duelOn) spriteMood = duel.stage >= 1 ? (INTIMATE_DUEL_MOOD_STRONG.find((word) => floorAssets.sprite(spriteChar, word, outfitFor(spriteChar)).quality === 'exact') || INTIMATE_DUEL_MOOD) : INTIMATE_DUEL_MOOD;
                const wantedOutfit = spriteChar ? (duelNude ? BUILTIN_NUDE_OUTFIT : outfitFor(spriteChar)) : '';
                const outfitWhy = { outfitSource: (outfitTrace && outfitTrace.source) || '', outfitReason: (outfitTrace && outfitTrace.reason) || '', outfitOffset };
                // 模型按剧情原始情绪取绑定；即使加载失败也不回退普通静态差分。
                spriteLive2d = resolveCharacterLive2dBinding(readerSettings._live2d, sceneAssets, spriteChar, spriteMood);
                let spriteHit = !spriteLive2d && spriteChar ? floorAssets.sprite(spriteChar, spriteMood, wantedOutfit) : { url: '', source: '' };
                if (spriteLive2d) {
                    spriteCharacter = spriteChar;
                    spriteOutfit = wantedOutfit;
                }
                // 陪衬反应换表情（stageCast.enabled && castReact）：react 写的情绪保持到这个人下次开口；
                // 只在真有这张表情图时换，落到默认 / 平和兜底就维持原表情。
                const castForReact = normalizeStageCastSettings(readerSettings.stageCast);
                const reactMoodOf = castForReact.enabled && castForReact.castReact
                    ? page.reactMoodOf
                    : () => '';
                const speakerReactMood = spriteChar ? reactMoodOf(spriteChar) : '';
                if (speakerReactMood && !spriteLive2d) {
                    const reactHit = floorAssets.sprite(spriteChar, speakerReactMood, wantedOutfit);
                    if (isReactMoodHit(reactHit)) {
                        spriteHit = reactHit;
                        spriteMood = speakerReactMood;
                    }
                }
                if (spriteChar && !spriteLive2d) spriteMatch = { character: spriteChar, mood: spriteMood || '', outfit: wantedOutfit || '', source: spriteHit.source, quality: spriteHit.quality || '', slot: spriteHit.slot || '', reason: spriteHit.reason || '', ...outfitWhy };
                if (spriteChar && !spriteLive2d) noteUnlistedMood(spriteHit, spriteMood, sceneAssets);
                spriteImage = spriteChar ? resolveGenerated(spriteHit.url) || null : null;
                if (!spriteImage && spriteChar && isGeneratedAssetUrl(spriteHit.url)) pendingSpriteRef = spriteHit.url;
                if (spriteImage) {
                    spriteCharacter = spriteHit.character || spriteChar;
                    spriteOutfit = withFormGender(spriteCharacter, spriteHit.outfit || '');
                    // Position keys follow the resolved image slot (exact mood / group /
                    // 默认), not the raw mood word, so every mood that maps to the same
                    // sprite image shares one position across pages.
                    spriteMood = spriteHit.slot || spriteMood;
                    // 背影：本页该角色处于背对姿态（castStage 开）且登记了名为「背影」的表情立绘时换成这张图；
                    // 只认精确槽位，不走情绪组 / 默认兜底；站位仍按原表情槽位取，前后不跳位。没有这张图时渲染层退回镜像 + 压暗 + 缩小。
                    if (normalizeStageCastSettings(readerSettings.stageCast).castStage && pageFx && pageFx.poses) {
                        const backKey = resolveCharacterKey(sceneAssets.characters, sceneAssets.characterAliases, spriteCharacter) || spriteCharacter;
                        const backPose = Object.entries(pageFx.poses).find(([name]) => (resolveCharacterKey(sceneAssets.characters, sceneAssets.characterAliases, name) || name) === backKey);
                        if (backPose && backPose[1] && backPose[1].back === true) {
                            const backHit = floorAssets.sprite(spriteChar, SPRITE_BACK_MOOD, wantedOutfit);
                            const backUrl = backHit.slot === SPRITE_BACK_MOOD && backHit.quality === 'exact' ? resolveGenerated(backHit.url) : '';
                            if (backUrl) {
                                spriteImage = backUrl;
                                spriteBackArt = true;
                            }
                        }
                    }
                }
                // 巨型非人角色不进同屏槽位：说话人是巨型时，图交给巨型层。
                if (spriteImage && isGiantCreature(creatureProfileOf(sceneAssets.characterDna, spriteCharacter))) {
                    castGiants.push({ character: spriteCharacter, image: spriteImage, speaker: true });
                    spriteImage = null;
                }
                if (!chatPage && normalizeStageCastSettings(readerSettings.stageCast).enabled) {
                    // 与同屏名单同一套主名换算（上传区 + 生成区）。
                    const castKeyOf = (name) => prepared.keyOf(name);
                    const speakerKey = spriteChar ? castKeyOf(spriteChar) : '';
                    // 修罗场：恋爱对象先于最近开口的人入选，保证对象在台上（romanceDuo 关闭时不钉）。
                    const castPin = speakerKey && normalizeStageCastSettings(readerSettings.stageCast).romanceDuo
                        ? resolveRomanceRivalTarget(pageFx, speakerKey, castKeyOf) : '';
                    const cast = page.cast;
                    const picked = pickCastMembers(cast, {
                        speakerKey,
                        pin: castPin,
                        seats: STAGE_CAST_MAX_SEATS - (spriteImage || spriteLive2d ? 1 : 0),
                        speakerTemp: Boolean((spriteImage || spriteLive2d) && page.focusTemp),
                        resolve: (m) => {
                            if (resolveCharacterLive2dBinding(readerSettings._live2d, sceneAssets, m.character, m.mood)) return null;
                            const memberOutfit = outfitFor(m.character);
                            let hit = floorAssets.sprite(m.character, m.mood, memberOutfit);
                            const memberReact = reactMoodOf(m.character);
                            if (memberReact) {
                                const reactHit = floorAssets.sprite(m.character, memberReact, memberOutfit);
                                if (isReactMoodHit(reactHit)) hit = reactHit;
                            }
                            const image = resolveGenerated(hit.url);
                            if (!image && isGeneratedAssetUrl(hit.url)) pendingCastRefs.push(hit.url);
                            if (image && isGiantCreature(creatureProfileOf(sceneAssets.characterDna, hit.character || m.character))) {
                                castGiants.push({ character: hit.character || m.character, image });
                                return null;
                            }
                            return image ? { character: hit.character || m.character, mood: hit.slot || m.mood, outfit: hit.outfit || '', image } : null;
                        },
                    });
                    // 旁白点名的临时焦点不挤掉已开口坐满的人：这一页主立绘不上台。
                    if (picked.hideSpeaker) { spriteImage = null; spriteLive2d = null; }
                    if ((spriteImage || spriteLive2d) && picked.speakerOrder != null) speakerCastOrder = picked.speakerOrder;
                    castSprites.push(...picked.members);
                }
            }
        }
        // 非人角色编排：巨型取代、对手自动上台。没有非人角色时 composeCreatureStage 不会运行，人类页面原样。
        let giantSprite = null;
        let creatureFoePin = '';
        const creatureStageOpen = sceneAssetsEnabled && htmlCardIndex < 0 && !chatPage && !slotBoundUrl && !cgActive && sceneAssets && sceneAssets.enabled
            && !(sceneStateForBg && sceneStateForBg.nsfw && hideSpriteOnNsfw);
        if (creatureStageOpen && (castGiants.length || (creatureFoes.length && !spriteLive2d))) {
            const foeOne = creatureFoes.length === 1 ? creatureFoes[0] : null;
            // 后来者取代：陪衬巨型 < 战斗对手巨型（多个时最后一个）< 说话人巨型。
            const foeGiants = creatureFoes.filter((f) => f.image && isGiantCreature(f.profile) && !castGiants.some((g) => g.character === f.name))
                .map((f) => ({ character: f.name, image: f.image }));
            const giants = [...castGiants.filter((g) => !g.speaker), ...foeGiants, ...castGiants.filter((g) => g.speaker)];
            const slotFoes = creatureFoes.filter((f) => f.image && !isGiantCreature(f.profile) && !spriteLive2d);
            const speakerBefore = spriteImage ? { character: spriteCharacter, image: spriteImage, mood: spriteMood, outfit: spriteOutfit, order: speakerCastOrder } : null;
            const composed = composeCreatureStage({
                speaker: speakerBefore, members: castSprites, giants,
                foe: foeOne && slotFoes.length ? { character: foeOne.name, image: foeOne.image, mood: '', outfit: '' } : null,
                foes: foeOne ? [] : slotFoes.slice(0, CREATURE_FOE_SLOTS).map((f) => ({ character: f.name, image: f.image, mood: '', outfit: '' })),
                castOn: normalizeStageCastSettings(readerSettings.stageCast).enabled,
            });
            if (composed.speaker !== speakerBefore) {
                const next = composed.speaker;
                spriteImage = next ? next.image : null;
                if (next) {
                    spriteCharacter = next.character;
                    spriteMood = next.mood || '';
                    spriteOutfit = next.outfit || '';
                    speakerCastOrder = Number.isFinite(next.order) ? next.order : null;
                }
            }
            castSprites = composed.members;
            giantSprite = composed.giant;
            creatureFoePin = composed.pin;
        }
        if (systemSpeaker && normalizeSystemRoleSettings(readerSettings.systemRole).showName) resolvedSpeaker = systemSpeaker;
        if (systemOnlyChat) {
            textType = 'system';
            resolvedSpeaker = normalizeSystemRoleSettings(readerSettings.systemRole).showName
                ? (chatBlock.messages.find((m) => m.kind === 'msg') || {}).sender || '' : '';
            bubbleMood = '';
        }
        if (chatPage) {
            textType = 'chat';
            resolvedSpeaker = '';
            bubbleMood = '';
            if (hideChatSprite) { spriteImage = null; spriteLive2d = null; }
            castSprites = [];
            pendingCastRefs = [];
            speakerCastOrder = null;
        }
        const statusSceneInfo = {
            location: firstDefined(sceneStateForBg && sceneStateForBg.scene, scene.location, ''),
            time: firstDefined(sceneStateForBg && sceneStateForBg.time, scene.time, ''),
            weather: firstDefined(sceneStateForBg && sceneStateForBg.weather, scene.weather, ''),
        };
        const isDialogueText = textType === 'dialogue' || textType === 'system' || (!sceneAssetsEnabled && Boolean(scene.speaker) && Boolean(currentText));
        const displayText = htmlCardIndex >= 0 || chatPage ? '' : systemOnlyChat ? chatBlock.messages.map((m) => m.text).filter(Boolean).join('\n') : chatBlock ? formatChatBlockAsText(chatBlock) : (!sceneAssetsEnabled && scene.speaker && currentText)
            ? `${scene.speaker}: ${stripWrappingQuotes(currentText)}`
            : (sceneAssetsEnabled
                ? (isDialogueText ? stripWrappingQuotes(segmentBody) : segmentBody)
                : currentText);
        const overlayClasses = ['igs-stage', 'igs-mode-' + mode];
        if (mode === 'pc' || mode === 'mobile') overlayClasses.push('igs-floating');
        if (mode === 'mobile') overlayClasses.push('igs-floating-mobile');
        if (isEmbeddedReaderMode(mode)) overlayClasses.push('igs-embedded-overlay');

        return {
            mode,
            [preparedFloorKey]: prepared,
            messageId: firstDefined(payload.messageId, payload.message && payload.message.id, scene.messageId, null),
            selectors: Array.from(ORIGINAL_READER_REQUIRED_SELECTORS),
            classes: overlayClasses,
            styles: {
                '#igs-overlay': {
                    zIndex: ORIGINAL_READER_STYLE_CONTRACT.overlayZIndex,
                },
                '.igs-dialog': {
                    width: ORIGINAL_READER_STYLE_CONTRACT.dialogWidth,
                    borderRadius: '8px',
                    padding: '22px 26px 18px',
                },
                '.igs-input': {
                    height: ORIGINAL_READER_STYLE_CONTRACT.inputHeight,
                },
                '.igs-send-btn': {
                    minWidth: ORIGINAL_READER_STYLE_CONTRACT.sendButtonMinWidth,
                },
                '.igs-icon-btn': {
                    width: ORIGINAL_READER_STYLE_CONTRACT.toolbarButtonSize,
                    height: ORIGINAL_READER_STYLE_CONTRACT.toolbarButtonSize,
                },
                '#igs-sprite': {
                    display: spriteImage ? 'block' : 'none',
                },
            },
            content: {
                speaker: resolvedSpeaker,
                // 台词、心里话的说话人主名（别名、酒馆用户名已解析），朗读按它查角色声音；旁白与系统角色为空。
                speakerKey: resolvedSpeaker && (textType === 'dialogue' || textType === 'thought') ? prepared.keyOf(resolvedSpeaker) : '',
                spriteCharacter,
                spriteMood,
                spriteOutfit,
                spriteLeft,
                spriteBackArt,
                statusEmotion: bubbleMood,
                // 台词朗读提前生成下一页用：下一页的类型、说话人与情绪（取分页计划里现成的值，不重算）。
                nextTtsHint: ttsPageHint(prepared.pages[normalizedIndex + 1], prepared.keyOf, readerSettings),
                textType,
                text: currentText,
                fullText: text,
                ttsWhisper: ttsPageWhisper(page, readerSettings),
                displayText,
                htmlCard,
                htmlCardPage: htmlCardIndex >= 0,
                chatPage,
                chat,
                fx: pageFx,
                nsfwSpan,
                segments,
                currentIndex: normalizedIndex,
                progress: buildProgressText(normalizedIndex, segments.length, displayImageState),
                backgroundImage: finalBackgroundImage,
                backgroundSourceUrl,
                backgroundTimed: finalBackgroundTimed,
                sceneBackdrop,
                spriteImage,
                spriteLive2d,
                pendingSpriteRef,
                spriteMatch,
                backgroundMatch,
                castSprites,
                giantSprite,
                creatureFoePin,
                userChar: { key: prepared.userKey || '', source: prepared.userSource || '' },
                pendingCastRefs,
                speakerCastOrder,
                images: cloneData(displayImageState.images),
                imageSlots: cloneData(displayImageState.slots),
                unboundImages: cloneData(displayImageState.unboundImages),
                imageCount: displayImageState.count,
                imageExpectedCount: displayImageState.expectedCount,
                imageBoundCount: displayImageState.boundCount,
                imageUnboundCount: displayImageState.unboundCount,
                imageAvailableCount: displayImageState.availableCount,
                imageSignature: displayImageState.signature,
                activeImageIndex: displayImageState.currentIndex,
                currentImageUrl: displayImageState.displayUrl || displayImageState.currentUrl,
                currentSlotImageUrl: displayImageState.slotUrl,
                imageLoading: Boolean(state.activeReader && state.activeReader.imagePolling),
                imageRetrying: Boolean(state.activeReader && state.activeReader.illustrationPending),
                imageFailureReason: (state.activeReader && state.activeReader.imageFailureReason) || '',
                sourceKind: firstDefined(scene.sourceKind, payload.sourceKind, 'raw-text'),
                warnings: extracted.warnings,
                errors: extracted.errors,
                sceneLocation: statusSceneInfo.location,
                sceneTime: statusSceneInfo.time,
                sceneWeather: statusSceneInfo.weather,
                sceneMapContext: (() => {
                    const heroKey = prepared.userKey || '';
                    const presentSet = new Set();
                    const foeSet = new Set();
                    const pushPerson = (rawName) => {
                        const clean = String(rawName || '').trim();
                        if (!clean || clean === '旁白' || clean === '系统' || /^[?？]+$/.test(clean)) return;
                        const resolved = typeof prepared.keyOf === 'function' ? (prepared.keyOf(clean) || clean) : clean;
                        if (resolved && resolved !== heroKey && resolved !== '你' && resolved !== '主角') presentSet.add(resolved);
                    };
                    for (const n of (sceneStateForBg?.present || [])) pushPerson(n);
                    // 汇总整楼的指令角色（解决翻在楼首标题页时当前子页尚无立绘/对白导致漏掉同场角色的问题）
                    for (const d of (extracted?.directives || [])) {
                        if (d.type === 'scene' && Array.isArray(d.present)) {
                            for (const n of d.present) pushPerson(n);
                        } else if ((d.type === 'char' || d.type === 'thought') && d.character) {
                            pushPerson(d.character);
                        }
                    }
                    for (const n of (speakerCastOrder || [])) pushPerson(n);
                    pushPerson(spriteCharacter || resolvedSpeaker);
                    for (const c of (castSprites || [])) pushPerson(c?.character);
                    for (const c of (page?.cast || [])) pushPerson(c?.character);
                    // 兼容 MVU / JSONPatch "/在场" 变量块中登记的同场角色
                    const mvuPresent = String(text || '').match(/"path"\s*:\s*"\/在场"\s*,\s*"value"\s*:\s*\{([\s\S]*?)\}\s*\}/);
                    if (mvuPresent) {
                        for (const km of mvuPresent[1].matchAll(/"([^"\\]+)"\s*:\s*\{/g)) pushPerson(km[1]);
                    }
                    for (const f of (creatureFoes || [])) {
                        const fn = String(f?.name || f?.raw || '').trim();
                        if (fn) { foeSet.add(fn); presentSet.add(fn); }
                    }
                    if (pageFx?.battle?.foe) {
                        for (const fn of splitFoeNames(pageFx.battle.foe)) {
                            if (fn) { foeSet.add(fn); presentSet.add(fn); }
                        }
                    }
                    const cleanSeg = (seg) => String(seg || '')
                        .replace(/^\s*\*?\s*\[[^\]\n]+\]\s*[:：]\s*/, '')
                        .replace(/^\s*[（(]第\s*\d+\s*楼[）)]\s*/g, '')
                        .replace(/^\s*#+\s*(?:[【\[][^】\]]*[】\]])?\s*$/gm, '')
                        .trim();
                    const winSegs = Array.isArray(segments)
                        ? segments.slice(Math.max(0, normalizedIndex - 3), Math.min(segments.length, normalizedIndex + 4)).map(cleanSeg).filter(s => s.length >= 4)
                        : [];
                    const fallbackSegs = (!winSegs.length && Array.isArray(segments))
                        ? segments.map(cleanSeg).filter(s => s.length >= 4).slice(0, 6)
                        : winSegs;
                    const narration = fallbackSegs.join(' ').slice(0, 420);
                    if (prepared.inlineSceneMap === undefined) {
                        prepared.inlineSceneMap = extractInlineSceneMap(text);
                    }
                    return {
                        present: Array.from(presentSet).slice(0, 12),
                        foes: Array.from(foeSet),
                        heroName: heroKey,
                        narration,
                        inlineLayout: prepared.inlineSceneMap?.status === 'ready' ? prepared.inlineSceneMap.layout : null,
                    };
                })(),
                sceneDread,
                sceneNsfw: Boolean(sceneStateForBg && sceneStateForBg.nsfw),
                cgNsfw: Boolean(eventCgUrl && eventCg.nsfw),
                illustrationActive: Boolean(illustrationUrl),
                cgActive,
                cgWaiting,
                nsfwCgPortrait,
                illustrationSlot: illustrationHit ? illustrationHit.slot : null,
                illustrationUrl,
                statusHud: buildStatusHudForSnapshot(readerSettings, sceneStateForBg && sceneStateForBg.nsfw ? '' : resolvedSpeaker, sceneStateForBg && sceneStateForBg.nsfw ? '' : bubbleMood, statusSceneInfo, textType === 'narration' || textType === 'thought' || textType === 'chat' || textType === 'system' || Boolean(sceneStateForBg && sceneStateForBg.nsfw && hideSpriteOnNsfw), { character: spriteCharacter, outfit: spriteOutfit },
                    spriteImage && !spriteBackArt ? { character: spriteCharacter, url: spriteImage } : null),
            },
            // _sceneAssets 是整份有效素材库，只读不改；跟着整份深拷贝会让翻页随素材库变大而变慢。
            readerSettings: sceneDialogSkin(cloneReaderSettingsShallowAssets(readerSettings), statusSceneInfo.location),
            input: {
                placeholder: '输入内容后按 Enter 发送',
                enterSends: true,
                shiftEnterSends: false,
            },
            html: `<div id="igs-overlay" class="${overlayClasses.join(' ')}" data-igs-igs-ui="true">${getOriginalReaderHtml()}</div>`,
            source: getOriginalReaderSource(options.version || '0.5.4'),
        };
    }

    // 顶部固定工具栏按钮区横向滚动：移动端 overlay 区域吞掉了原生触摸滚动，
    // 故照搬数据库标签栏的 JS 拖拽滚动（pointerdown 起点 → pointermove 改 scrollLeft），
    // 仅在内容溢出时启动，拖动后抑制紧随的 click 避免误触按钮。参照 panel-controller 的标签栏拖拽。
    function installToolbarDragScroll(root, doc) {
        if (!root || !doc || typeof root.addEventListener !== 'function') return;
        let strip = null;
        let active = false;
        let moved = false;
        let startX = 0;
        let startScroll = 0;
        let pointerId = null;
        let captured = false;
        let suppressClick = false;

        root.addEventListener('pointerdown', (event) => {
            const s = event.target && event.target.closest ? event.target.closest('#igs-bar-btns') : null;
            if (!s) return;
            if (s.scrollWidth <= s.clientWidth + 1) return;
            strip = s;
            active = true;
            moved = false;
            startX = Number(event.clientX) || 0;
            startScroll = Number(s.scrollLeft) || 0;
            pointerId = event.pointerId !== undefined ? event.pointerId : null;
            captured = false;
        });
        root.addEventListener('pointermove', (event) => {
            if (!active || !strip) return;
            const dx = (Number(event.clientX) || 0) - startX;
            if (!moved && Math.abs(dx) < 4) return;
            if (!moved) {
                moved = true;
                try {
                    if (pointerId != null && strip.setPointerCapture) {
                        strip.setPointerCapture(pointerId);
                        captured = true;
                    }
                } catch (err) { /* ignore */ }
                strip.classList.add('igs-bar-dragging');
            }
            strip.scrollLeft = startScroll - dx;
            if (event.cancelable) event.preventDefault();
        });
        const end = () => {
            if (!active) return;
            active = false;
            if (strip) {
                try { if (captured && pointerId != null && strip.releasePointerCapture) strip.releasePointerCapture(pointerId); } catch (err) { /* ignore */ }
                strip.classList.remove('igs-bar-dragging');
            }
            if (moved) {
                suppressClick = true;
                const win = doc.defaultView || globalThis;
                if (win && typeof win.setTimeout === 'function') win.setTimeout(() => { suppressClick = false; }, 160);
            }
            strip = null;
            pointerId = null;
            captured = false;
        };
        root.addEventListener('pointerup', end);
        root.addEventListener('pointercancel', end);
        // 拖动后抑制紧随的 click（capture 阶段拦在按钮 click 处理之前）。
        root.addEventListener('click', (event) => {
            if (!suppressClick) return;
            suppressClick = false;
            event.stopPropagation();
            event.preventDefault();
        }, true);
    }

    function mountReaderDom(snapshot, controller, payload = {}) {
        const rootDoc = getRootDocument(options.global);
        const messageDoc = isEmbeddedReaderMode(snapshot.mode)
            && payload.message
            && payload.message.element
            && payload.message.element.ownerDocument;
        const doc = messageDoc || rootDoc;
        if (!doc) return null;
        bindImageCacheDocument(doc, options.media?.cache);
        ensureStyleTag(doc, 'igs-overlay-style', getCoreReaderStyleText());
        syncReaderFeatureStyles(doc, snapshot);
        const existing = doc.getElementById('igs-overlay');
        if (existing) existing.remove();

        const root = doc.createElement('div');
        const embeddedMount = isEmbeddedReaderMode(snapshot.mode) ? mountEmbeddedRoot(doc, root, payload.message, snapshot.messageId) : null;
        if (!embeddedMount) {
            // 挂到 documentElement 而非 body：宿主移动端把 body 设为 position:fixed 且尺寸受限，
            // 会成为 overlay fixed 定位的包含块，导致 100% 取到 body 尺寸而非视口（阅读器被压成一小块）。
            (doc.documentElement || doc.body).appendChild(root);
        }
        installToolbarDragScroll(root, doc);
        root.addEventListener('click', async (event) => {
            const button = event.target?.closest?.('[data-act]');
            if (!button) return;
            event.preventDefault();
            event.stopPropagation();
            const action = button.getAttribute('data-act');
            await controller.invokeAction(action);
        });
        root.addEventListener('keydown', async (event) => {
            if (event.target && event.target.id === 'igs-input') {
                const result = await controller.keydown({
                    key: event.key,
                    shiftKey: event.shiftKey,
                    value: event.target.value,
                });
                if (result.sent) {
                    event.preventDefault();
                }
            }
        });
        // 草稿随打随记：出图写回、生成报错会重绘或重开阅读器，按记下的值回填，打到一半的字不丢。
        root.addEventListener('input', (event) => {
            if (event.target && event.target.id === 'igs-input' && state.activeReader) {
                state.activeReader.inputValue = String(event.target.value || '');
            }
        });
        const keydownHandler = (event) => {
            // 全屏阅读器里的 Esc 归 IGS：酒馆在 document 上把 Esc 当「中止生成」，不能让它冒泡过去。
            // 全屏留输入框：焦点在酒馆输入区时，按键全部归酒馆。
            if (state.activeReader && state.activeReader.mode === 'dock' && event.target?.closest?.('#form_sheld')) return;
            if (event.key === 'Escape' && state.activeReader && !isEmbeddedReaderMode(state.activeReader.mode)) {
                claimReaderEscape(event);
            }
            if (onboarding.keydown(event)) return;
            if (!state.activeReader) return;
            if (state.activeSettings?.asyncState?.shortcutRecording) return;
            if (state.activeReader.live2dPanel) {
                if (event.key === 'Escape') {
                    event.preventDefault(); event.stopPropagation?.();
                    state.activeReader.live2dPanel.close();
                }
                return;
            }

            if (pageModal.isOpen()) {
                if (event.key === 'Escape') {
                    event.preventDefault();
                    event.stopPropagation?.();
                    pageModal.cancel();
                }
                return;
            }
            const mapPanel = state.activeReader.dom?.mapController;
            const recordPanel = state.activeReader.dom?.recordController;
            const combatPanel = state.activeReader.dom?.combatController;
            const deckPanel = state.activeReader.dom?.combatDeckController;
            const originPage = state.activeReader.dom?.originPageController;
            // 随身系统整页：Esc 逐级退（页内弹窗开着时交给弹窗自己）；其余按键留给页内输入框，不翻页。
            if (originPage?.isOpen()) {
                if (event.key === 'Escape') {
                    if (originPage.escape()) { event.preventDefault(); event.stopPropagation?.(); }
                } else if (['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.stopPropagation?.();
                return;
            }
            if (mapPanel?.isOpen() || recordPanel?.isOpen() || combatPanel?.isOpen() || deckPanel?.isOpen()) {
                if (event.key === 'Escape') {
                    event.preventDefault(); event.stopPropagation?.();
                    // 战斗面板里有选中的牌 / 技能时，Esc 先撤销选中，再按一次才关闭面板。
                    // 物品大图开着时 Esc 只收起大图，再按一次才关面板。
                    if (closeItemImageViewer(doc)) { /* 已收起物品大图 */ } else if (combatPanel?.isOpen()) { if (!combatPanel.cancelSelection?.()) combatPanel.close(); } else if (deckPanel?.isOpen()) deckPanel.close(); else if (mapPanel?.isOpen()) mapPanel.close(); else recordPanel.close();
                } else if (['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.stopPropagation?.();
                return;
            }
            const host = state.activeReader.dom?.overlay?.querySelector?.('#igs-status-hud');
            const menu = host?.querySelector?.('#igs-hud-record-menu');
            if (event.key === 'Escape' && menu && !menu.hasAttribute('hidden')) {
                event.preventDefault(); event.stopPropagation?.();
                menu.setAttribute('hidden', '');
                const arrow = host.querySelector?.('.igs-hud-entry-arrow');
                arrow?.setAttribute('aria-expanded', 'false'); arrow?.focus?.();
                return;
            }
            // 牌桌盖在正文上：Esc 只收起小游戏，翻页类快捷键也别穿过去改动底下的楼层。
            if (waitStage.isPlaying()) {
                if (event.key === 'Escape') {
                    event.preventDefault(); event.stopPropagation?.();
                    waitStage.close();
                }
                return;
            }
            // 等回复时点开的小游戏同样盖在正文上：方向键、空格等交给游戏，不翻底下的楼层；Esc 仍走下面的关闭流程。
            if (waitStage.hasGame?.() && event.key !== 'Escape') return;
            const optionLayer = state.activeReader.dom?.overlay?.querySelector?.('#igs-option-bubbles');
            if (event.key === 'Escape' && optionLayer && !optionLayer.hasAttribute('hidden') && optionLayer.hasAttribute('data-igs-panel')) {
                event.preventDefault(); event.stopPropagation?.();
                hideOptionBubbles(optionLayer);
                return;
            }
            // Focused controls own their keyboard input; sliders must not turn pages.
            if (event.key !== 'Escape' && event.target?.closest?.('button, input, select, textarea, [role="button"], [role="slider"], .igs-dfx-document-scroll, .igs-ancient-panel-scroll')) return;
            const input = state.activeReader.dom && state.activeReader.dom.input;
            if (doc.activeElement === input && event.key !== 'Escape') return;
            if (event.key === 'Escape') {
                event.preventDefault();
                controller.close();
                return;
            }
            const reader = state.activeReader.snapshot && state.activeReader.snapshot.readerSettings;
            const action = findShortcutAction(resolveShortcuts(reader && reader.shortcuts), eventToShortcut(event));
            if (!action) return;
            event.preventDefault();
            if (action === 'bilingual-toggle') {
                const reader = state.activeReader.snapshot && state.activeReader.snapshot.readerSettings;
                const display = reader ? resolveBilingualDisplay(reader.bilingual, reader._bilingualDisplay) : '';
                if (!display) return;
                state.bilingualDisplay = { base: normalizeBilingualSettings(reader.bilingual).display, value: nextBilingualDisplay(display) };
                rerenderActiveReader();
                return;
            }
            controller.invokeAction(action);
        };
        // 内嵌模式：点挂载楼层的小铅笔（.mes_edit）时先关闭阅读器并恢复原文；
        // 捕获阶段执行且不拦截事件，酒馆随后在冒泡阶段照常打开编辑框（编辑框渲染在 .mes_text 内）。
        const hostEditHandler = (event) => {
            const current = state.activeReader;
            const mount = current && current.dom && current.dom.embeddedMount;
            if (!mount || !isEmbeddedReaderMode(current.mode)) return;
            const mode = current.mode;
            const messageId = mount.messageId != null ? mount.messageId : current.mountMessageId;
            if (!isEmbeddedEditTrigger(event && event.target, mount.mesText, { host: mount.host, messageId })) return;
            const closed = closeReader();
            if (closed.ok !== false) armEditReopen(doc, messageId, mode);
        };
        if (typeof doc.addEventListener === 'function') {
            doc.addEventListener('keydown', keydownHandler, true);
            doc.addEventListener('click', hostEditHandler, true);
        }
        installReaderEscapeGuard(doc);
        const dbController = createDbPanelController(doc, options.global);
        // 「前往 / 使用」保留原草稿并追加命令，不发送消息。
        const fillRecordDraft = async (text, replace = '') => {
            const current = state.activeReader;
            if (!current) return { ok: false, reason: 'reader-not-open' };
            if (isEmbeddedReaderMode(current.mode) || isDockReaderMode(current.mode)) {
                return typeof options.fillEmptyInputText === 'function'
                    ? options.fillEmptyInputText(text, { append: true, replace })
                    : { ok: false, reason: 'missing-readable-input' };
            }
            const input = current.dom?.input;
            if (!input) return { ok: false, reason: 'missing-reader-input' };
            input.value = appendInputDraft(input.value, text, replace);
            current.inputValue = input.value;
            input.focus?.();
            return { ok: true };
        };
        const recordController = createRecordPanelController(doc, options.global, fillRecordDraft, {
            // 背包格位图标是用户选择：生图 / SVG；物品图只读本聊天本地缓存。
            getItemIconMode: () => normalizeItemImageSettings(resolveRenderConfig(state.activeReader ? state.activeReader.mode : 'default').bridge.itemImages).inventoryIcon,
            resolveItemImage: (name) => (options.itemImages && typeof options.itemImages.imageUrlFor === 'function' ? options.itemImages.imageUrlFor(name) : ''),
            subscribeItemImages: (handler) => (typeof options.onItemImageUpdated === 'function' ? options.onItemImageUpdated(handler) : null),
            getTheme: () => resolveRenderConfig(state.activeReader ? state.activeReader.mode : 'default').bridge.settingsTheme,
            setTheme: (settingsTheme) => saveBridgePatch({ settingsTheme }),
            // 数值系统接管已登记角色的人物数值；未接管时返回 null，人际关系页照旧读表格。
            statsLookup: () => (typeof options.statsLookup === 'function' ? options.statsLookup() : null),
            statsProtagonistLookup: () => (typeof options.statsProtagonistLookup === 'function' ? options.statsProtagonistLookup() : null),
            statsFavorOverview: () => (typeof options.statsFavorOverview === 'function' ? options.statsFavorOverview() : null),
            statsGenerate: (name) => (typeof options.statsOp === 'function' ? options.statsOp('generate', '', name) : null),
            statsAssignHero: () => (typeof options.statsOp === 'function' ? options.statsOp('hero', 'assign', '', { overwrite: false }) : null),
            resolvePersonPortrait: (name) => resolveRecordPersonPortrait(name),
            subscribePortraits: (handler) => (typeof options.onGeneratedAssetUpdated === 'function'
                ? options.onGeneratedAssetUpdated((detail) => { if (detail && (detail.reason === 'image-loaded' || detail.reason === 'image-lost' || detail.reason === 'combat-prewarm')) handler(detail); }) : null),
            subscribeStats: (handler) => (typeof options.onStatsUpdated === 'function' ? options.onStatsUpdated(handler) : null),
            // 背包「使用」（P7c）：有装配定义的回复道具走场外使用；返回 draft 时照旧填草稿。
            useInventoryItem: typeof options.useCombatInventoryItem === 'function' ? (name) => options.useCombatInventoryItem(name) : null,
            // 背包分组、已装备标记与装备映射（P7e）：战斗开启时读主角背包投影；装上 / 卸下走现有换装服务。
            getHeroInventory: typeof options.getCombatHeroInventory === 'function' ? () => options.getCombatHeroInventory() : null,
            setHeroGear: typeof options.setCombatHeroGear === 'function' ? (gearId, equip, slotIndex) => options.setCombatHeroGear(gearId, equip, slotIndex) : null,
            // 背包卖出（v0.39.2）：人物状态面板的背包页已取消，主角装备与杂物统一在这里卖出。
            sellHeroItem: typeof options.sellCombatHeroItem === 'function' ? (kind, id, count) => options.sellCombatHeroItem(kind, id, count) : null,
        });
        const mapController = createMapPanelController(doc, options.global, fillRecordDraft, {
            mediaCache: options.media?.cache,
            avatarFor: resolveCombatPortrait,
            sceneMapRuntime: typeof options.sceneMapRuntime === 'function' ? options.sceneMapRuntime : () => options.sceneMapRuntime || null,
            getChatId: () => {
                const ctx = getSillyTavernContext(options.global || globalThis);
                return ctx && (typeof ctx.getCurrentChatId === 'function' ? ctx.getCurrentChatId() : ctx.chatId) || '';
            },
        });
        // 卡牌战斗面板：会话、账本与建表由 bootstrap 注入；扩展关闭或宿主不可用时 getSession 返回 null，面板不打开。
        const combatController = createCombatPanelController(doc, {
            getSession: () => (typeof options.getCombatSession === 'function' ? options.getCombatSession() : null),
            // 流式生成落定期间若楼号暂未对齐或越界，重新定位当前活跃 AI 楼号，避免战斗准备报找不到 ID。
            resolveMessageId: (currentId) => {
                const reader = state.activeReader;
                const activeId = reader && (reader.contentMessageId != null ? reader.contentMessageId : reader.payload?.messageId);
                const candidate = Number(activeId ?? currentId);
                if (Number.isInteger(candidate) && candidate >= 0 && typeof options.getIllustrationSource === 'function') {
                    const floor = options.getIllustrationSource(candidate);
                    if (floor && floor.isAi) return floor.messageId;
                }
                const ctx = getSillyTavernContext(options.global || globalThis);
                const chat = ctx && Array.isArray(ctx.chat) ? ctx.chat : [];
                for (let i = chat.length - 1; i >= 0; i -= 1) {
                    if (chat[i]?.is_user) break;
                    if (chat[i] && !chat[i].is_system) return i;
                }
                return Number.isInteger(candidate) && candidate >= 0 ? candidate : null;
            },
            // 对阵界面没做选择、或战斗打到一半就关闭（含关闭阅读器）：在入口位置留「返回战斗 / 返回挑战」标签；已发送、已放弃、已托管、已跳过则清除。
            onClose: ({ dismissed }) => {
                setIntimateDuel(null);
                const entry = state.combatLastEntry;
                state.combatReturnKey = dismissed && entry ? entry.key : '';
                if (state.activeReader) setTimeout(() => { if (state.activeReader) rerenderActiveReader(); }, 0);
            },
            getLedger: () => (typeof options.getCombatLedger === 'function' ? options.getCombatLedger() : null),
            ensureTables: typeof options.ensureCombatTables === 'function' ? () => options.ensureCombatTables() : null,
            challengeHistory: typeof options.getChallengeHistory === 'function' ? () => options.getChallengeHistory() : null,
            resolvePortrait: (name) => resolveCombatPortrait(name),
            // 缺立绘：按开战楼补发战斗立绘预热（旧楼、续打也补）。
            requestPortraits: (messageId) => (options.generatedAssets && typeof options.generatedAssets.prewarmCombatFloor === 'function'
                ? options.generatedAssets.prewarmCombatFloor(messageId) : null),
            // 登记角色（决定倒下的动作）：素材库里有 DNA / 立绘 / 衣柜 / 别名登记，且不是战斗临时档。
            isRegisteredCharacter: (name) => {
                const rs = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.readerSettings;
                const assets = rs && rs._sceneAssets;
                if (!assets || !name) return false;
                const key = canonicalName(assets, String(name));
                if (!knownCharacterNames(assets).has(key)) return false;
                return storedCreatureOf((assets.characterDna || {})[key])?.temp !== true;
            },
            // 非人敌人的种族声线与体型（挨打 / 倒下时叫一声）；人类、没有档案、关了非人演出时返回 null。
            creatureVoiceOf: (name) => {
                const rs = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.readerSettings;
                const assets = rs && rs._sceneAssets;
                if (!assets || !name || (rs.battleFx && rs.battleFx.creature === false)) return null;
                const dnaMap = assets.characterDna || {};
                for (const candidate of [String(name), ...combatPortraitNames(String(name))]) {
                    const key = canonicalName(assets, candidate);
                    const profile = confirmedCreatureOf(dnaMap[key]);
                    if (profile) return { kind: creatureVoiceKind(creatureVoiceText(key, dnaMap[key])), size: profile.size };
                }
                return null;
            },
            // VS 对撞的场景图底：阅读器背景层正在显示的那张图（挂 CG 的页取本页普通场景背景）；没有时返回空串。
            getCombatBackdrop: () => {
                const c = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.content;
                const url = c ? (c.sceneBackdrop || c.backgroundImage || '') : '';
                return url ? resolveReaderAssetUrl(url, state.activeReader) : '';
            },
            // 战斗台词开关与朗读：读当前阅读器快照的设置与素材（声线按角色取）。
            getCombatExpansion: () => {
                const rs = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.readerSettings;
                return (rs && rs.combatExpansion) || {};
            },
            getTtsContext: () => {
                const rs = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.readerSettings;
                return rs ? { settings: rs.tts, sceneAssets: rs._sceneAssets } : null;
            },
            getUserName: () => String((getSillyTavernContext(options.global || globalThis) || {}).name1 || ''),
            // 演出速度（原速 / 二倍速）记在 localStorage，跨战斗保留。
            storage: (options.global || globalThis).localStorage,
            // 手牌卡面只读本聊天本地缓存；无图时渲染层用线条 SVG，图片补载完成后经订阅刷新。
            resolveCardImage: (cardId) => (options.cardImages && typeof options.cardImages.imageUrlFor === 'function' ? options.cardImages.imageUrlFor(cardId) : ''),
            subscribeCardImages: (handler) => (typeof options.onCardImageUpdated === 'function' ? options.onCardImageUpdated(handler) : null),
            // 道具菜单图标：物品图只读本聊天本地缓存（与背包同键），补载完成后经订阅刷新。
            resolveItemImage: (name) => (options.itemImages && typeof options.itemImages.imageUrlFor === 'function' ? options.itemImages.imageUrlFor(name) : ''),
            subscribeItemImages: (handler) => (typeof options.onItemImageUpdated === 'function' ? options.onItemImageUpdated(handler) : null),
            // 立绘读回：素材库立绘（igs-gen:）读回或丢失时通知面板重算立绘地址；生成进度等其他变化不转发。
            subscribePortraits: (handler) => (typeof options.onGeneratedAssetUpdated === 'function'
                ? options.onGeneratedAssetUpdated((detail) => { if (detail && (detail.reason === 'image-loaded' || detail.reason === 'image-lost' || detail.reason === 'combat-prewarm')) handler(detail); }) : null),
            // 战斗单位呼吸跟随「立绘活动」总开关与其中的「待机呼吸」，读当前阅读器快照的设置。
            breathing: () => {
                const rs = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.readerSettings;
                const motion = normalizeSpriteMotionSettings(rs && rs.spriteMotion);
                return motion.enabled && motion.breathing;
            },
            // 面板皮肤（初始方案 / 黑幕）：读当前阅读器快照的 combatExpansion.skin，打开面板时取一次。
            skin: () => {
                const rs = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.readerSettings;
                return normalizeCombatExpansionSettings(rs && rs.combatExpansion).skin;
            },
            // 战斗演出：世界观决定音效变体；音效按「演出音效」开关与音量合成，与阅读器正文战斗同一套。
            getFxSkin: () => {
                const rs = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.readerSettings;
                return { worldview: String((rs && rs._worldview) || '') };
            },
            playSfx: (kind) => {
                const rs = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.readerSettings;
                const sound = normalizeFxSoundSettings(rs && rs.fxSound);
                if (String(kind).startsWith('creature-')) return playCreatureSfx(kind, sound);
                return playBattleSfx(kind, sound) || playFxSfx(kind, sound);
            },
            getDuelFx: () => {
                const rs = state.activeReader && state.activeReader.snapshot && state.activeReader.snapshot.readerSettings;
                return { rhythmSound: !(rs && rs.romanceFx) || rs.romanceFx.rhythmSound !== false };
            },
            onDuelProgress: (ratio) => {
                if (advanceIntimateDuel(ratio) && state.activeReader) setTimeout(() => { if (state.activeReader) rerenderActiveReader(); }, 0);
            },
            // 战斗音乐：面板打开时把本阅读器的配乐临时切到 battle 情绪（沿用 BGM 开关与曲库），关闭后放回原来那首剧情曲。
            setBattleMusic: (overlay, on) => setBgmMoodOverride(overlay, on ? 'battle' : ''),
        });
        // 人物状态面板：工具栏「人物状态」按钮与资料菜单「人物状态」项打开；账本、会话与手动生成都由 bootstrap 注入。
        const combatDeckController = createCombatDeckPanelController(doc, {
            getLedger: () => (typeof options.getCombatLedger === 'function' ? options.getCombatLedger() : null),
            getSession: () => (typeof options.getCombatSession === 'function' ? options.getCombatSession() : null),
            generateDeckProfile: typeof options.generateCombatDeckProfile === 'function' ? (input, opts) => options.generateCombatDeckProfile(input, opts) : null,
            inspectGenerationMaterials: typeof options.inspectCombatGenerationMaterials === 'function' ? (input) => options.inspectCombatGenerationMaterials(input) : null,
            regenerateDeck: typeof options.regenerateCombatDeck === 'function' ? (opts) => options.regenerateCombatDeck(opts) : null,
            respecClass: typeof options.respecCombatClass === 'function' ? (opts) => options.respecCombatClass(opts) : null,
            ascendClass: typeof options.ascendCombatClass === 'function' ? (opts) => options.ascendCombatClass(opts) : null,
            drawTrait: typeof options.drawCombatTrait === 'function' ? (opts) => options.drawCombatTrait(opts) : null,
            pickTrait: typeof options.pickCombatTrait === 'function' ? (opts) => options.pickCombatTrait(opts) : null,
            unlockTraitSlot: typeof options.unlockCombatTraitSlot === 'function' ? () => options.unlockCombatTraitSlot() : null,
            drawCard: typeof options.drawCombatCard === 'function' ? (opts) => options.drawCombatCard(opts) : null,
            upgradeCard: typeof options.upgradeCombatCard === 'function' ? (opts) => options.upgradeCombatCard(opts) : null,
            forgetLearnedCard: typeof options.forgetCombatLearnedCard === 'function' ? (opts) => options.forgetCombatLearnedCard(opts) : null,
            flipCard: typeof options.flipCombatCard === 'function' ? (opts) => options.flipCombatCard(opts) : null,
            pickCard: typeof options.pickCombatCard === 'function' ? (opts) => options.pickCombatCard(opts) : null,
            inscribeRelic: typeof options.inscribeCombatRelic === 'function' ? (opts) => options.inscribeCombatRelic(opts) : null,
            setGear: typeof options.setCombatGear === 'function' ? (id, gearId, equip, slotIndex) => options.setCombatGear(id, gearId, equip, slotIndex) : null,
            // 手动建档（P8c）：本聊天建档方式为「手动」时，加点页给尚无建档记录的角色逐项加点，确认后写属性表 init。
            writeManualInit: typeof options.writeCombatManualInit === 'function' ? (name, raw, guard) => options.writeCombatManualInit(name, raw, guard) : null,
            buildMode: () => (typeof options.statsBuildMode === 'function' ? options.statsBuildMode() : null),
            // 待建档名单与只开数值系统时的入口（P8c）。
            buildEntry: () => (typeof options.statsBuildEntry === 'function' ? options.statsBuildEntry() === true : false),
            getBuildCandidates: typeof options.getCombatBuildCandidates === 'function' ? () => options.getCombatBuildCandidates() : null,

            getGrowth: () => (typeof options.getCombatGrowth === 'function' ? options.getCombatGrowth() : null),
            retryGrowth: typeof options.retryCombatGrowth === 'function' ? () => options.retryCombatGrowth() : null,
            setAllyTier: typeof options.setCombatAllyTier === 'function' ? (id, tier) => options.setCombatAllyTier(id, tier) : null,
            // 主角卡组预生成：状态只读、订阅后重绘；「重试」手动触发。建表只在面板内二次确认后执行。
            getProtagonist: () => (typeof options.getCombatProtagonist === 'function' ? options.getCombatProtagonist() : null),
            retryProtagonist: typeof options.retryCombatProtagonist === 'function' ? (input) => options.retryCombatProtagonist(input) : null,
            onProtagonistUpdated: (handler) => (typeof options.onCombatProtagonistUpdated === 'function' ? options.onCombatProtagonistUpdated(handler) : null),
            ensureTables: typeof options.ensureCombatTables === 'function' ? () => options.ensureCombatTables() : null,
            // 卡面：getCardArt 只读本地状态；generateCardArt 只由「生成卡面」按钮调用。
            getCardArt: (cardId) => (options.cardImages && typeof options.cardImages.stateFor === 'function' ? options.cardImages.stateFor(cardId) : null),
            generateCardArt: options.cardImages && typeof options.cardImages.generate === 'function' ? (card) => options.cardImages.generate(card) : null,
            subscribeCardImages: (handler) => (typeof options.onCardImageUpdated === 'function' ? options.onCardImageUpdated(handler) : null),
            // 装备栏与道具的物品图：只读本聊天本地缓存，补载完成后经订阅重绘。
            resolveItemImage: (name) => (options.itemImages && typeof options.itemImages.imageUrlFor === 'function' ? options.itemImages.imageUrlFor(name) : ''),
            subscribeItemImages: (handler) => (typeof options.onItemImageUpdated === 'function' ? options.onItemImageUpdated(handler) : null),
            // 配色与日记、目录同一份（设置器四套配色）。
            getTheme: () => readSettingsTheme(),
            setTheme: (settingsTheme) => saveBridgePatch({ settingsTheme }),
        });
        // 随身系统整页：资料菜单「随身系统」项打开；引擎经 origin-attach 登记表取得，配色与日记同一份。
        const originPageController = createOriginPageController(doc, {
            getTheme: () => readSettingsTheme(),
            setTheme: (settingsTheme) => saveBridgePatch({ settingsTheme }),
        });
        const heroManualModal = createHeroManualModal(doc, {
            onSubmit: (payload) => (typeof options.statsOp === 'function'
                ? Promise.resolve(options.statsOp('hero', 'manual-init', '', payload)).finally(() => statsChip.sync())
                : Promise.resolve({ ok: false, reason: 'stats-runtime-missing' })),
        });
        const domState = {
            root,
            doc,
            dbController,
            mapController,
            recordController,
            combatController,
            combatDeckController,
            originPageController,
            heroManualModal,
            embeddedMount,
            dispose() {
                if (typeof doc.removeEventListener === 'function') {
                    doc.removeEventListener('keydown', keydownHandler, true);
                    doc.removeEventListener('click', hostEditHandler, true);
                }
                state.activeReader?.live2dPanel?.close(true);
                if (state.activeReader) disposeLive2dStage(state.activeReader);
                mapController.dispose();
                recordController.close();
                combatController.dispose();
                combatDeckController.dispose();
                originPageController.dispose();
                heroManualModal.close();
                dbController.close();
                teardownEmbeddedMount(domState.embeddedMount);
                domState.embeddedMount = null;
            },
        };
        return domState;
    }

    // 酒馆先把正则界面画进 .mes_text。gal 挂在这一层上面，正文从第一句藏到最后一句。
    function mountEmbeddedRoot(doc, root, message, messageId) {
        const element = message && message.element ? message.element : resolveLiveMessageElement(doc, messageId);
        if (!element) return null;
        const resolved = resolveEmbeddedHostParent(element);
        if (!resolved) return null;
        const targetDoc = resolved.mesText.ownerDocument || element.ownerDocument || doc;
        const host = ensureEmbeddedHost(resolved.parent, targetDoc, findEmbeddedHost(targetDoc));
        if (!host) return null;
        if (root.classList) root.classList.add('igs-embedded-root');
        if (root.style) {
            root.style.width = '100%';
            root.style.height = '100%';
            root.style.position = 'relative';
            root.style.overflow = 'hidden';
        }
        host.appendChild(root);
        hideMountedStory(resolved.mesText, message);
        return { host, mesText: resolved.mesText, messageId, root };
    }

    function hideMountedStory(mesText, message) {
        const reader = state.activeReader;
        const messageId = message && message.id != null
            ? message.id
            : (reader && (reader.mountMessageId != null ? reader.mountMessageId : reader.payload && reader.payload.messageId));
        const floor = messageId != null && typeof options.getIllustrationSource === 'function'
            ? options.getIllustrationSource(messageId) : null;
        const raw = (floor && floor.text)
            || getMessagePrimaryText(message)
            || getMessagePrimaryText(reader && reader.payload && reader.payload.raw)
            || '';
        const tags = reader && reader.sourceFilter && reader.sourceFilter.textIncludeTags;
        const lines = storyLines(raw, tags || 'content');
        // 只藏故事片段；片段定位不到（原文与渲染不一致、宿主缺 Range 等）时整段藏起，避免正文与阅读器重复显示。
        if (lines.length && hideStorySpan(mesText, lines)) {
            if (mesText && typeof mesText.getAttribute === 'function' && mesText.getAttribute('data-igs-embedded-hidden') === '1') restoreEmbeddedSourceText(mesText);
            return;
        }
        hideEmbeddedSourceText(mesText);
    }

    // 酒馆重画 .mes_text（生图写回、铅笔保存）会丢掉藏好的正文。楼层还在就再藏一次。
    function keepEmbeddedStoryHidden() {
        const current = state.activeReader;
        if (!current || !isEmbeddedReaderMode(current.mode) || !current.dom) return;
        const doc = resolveEmbeddedDocument(current);
        const messageId = current.mountMessageId != null
            ? current.mountMessageId
            : (current.payload && current.payload.messageId);
        const element = resolveLiveMessageElement(doc, messageId);
        if (!element) return;
        const resolved = resolveEmbeddedHostParent(element);
        if (!resolved) return;
        const mount = current.dom.embeddedMount;
        const host = mount && mount.host;
        if (!host || host.parentNode !== resolved.parent) {
            syncEmbeddedReaderMount(current, { id: messageId, element });
            return;
        }
        if (mount.mesText !== resolved.mesText) mount.mesText = resolved.mesText;
        if (isStoryHidden(resolved.mesText)) return;
        hideMountedStory(resolved.mesText, { id: messageId, element });
    }

    function scheduleEmbeddedStoryHide() {
        if (embeddedStoryTimer != null) return;
        const globalObject = options.global || globalThis;
        const setter = typeof globalObject.setTimeout === 'function' ? globalObject.setTimeout.bind(globalObject) : setTimeout;
        embeddedStoryTimer = setter(() => {
            embeddedStoryTimer = null;
            keepEmbeddedStoryHidden();
        }, 0);
    }

    function stopEmbeddedStoryWatch() {
        const globalObject = options.global || globalThis;
        const clearer = typeof globalObject.clearTimeout === 'function' ? globalObject.clearTimeout.bind(globalObject) : clearTimeout;
        if (embeddedStoryTimer != null) clearer(embeddedStoryTimer);
        embeddedStoryTimer = null;
        if (embeddedStoryObserver && typeof embeddedStoryObserver.disconnect === 'function') embeddedStoryObserver.disconnect();
        embeddedStoryObserver = null;
    }

    function startEmbeddedStoryWatch() {
        stopEmbeddedStoryWatch();
        const doc = getRootDocument(options.global);
        const chat = doc && typeof doc.querySelector === 'function' ? doc.querySelector('#chat') : null;
        const view = doc && doc.defaultView;
        const Ctor = (options.global && options.global.MutationObserver)
            || (view && view.MutationObserver)
            || (typeof MutationObserver === 'function' ? MutationObserver : null);
        if (!Ctor || !chat) return;
        embeddedStoryObserver = new Ctor((records) => {
            const external = Array.isArray(records) && records.some((record) => {
                const target = record && record.target;
                // 挪出去的插件面板（状态栏、动画小部件）自己刷新不碰正文，不算外部改动，免得每次都重跑一遍藏正文。
                if (target && target.closest && target.closest('[data-igs-internal-reader="1"], [data-igs-parallel-blocks="1"]')) return false;
                // 插件改写用户楼不碰 AI 正文，不必重跑。
                if (isUserFloorNode(target, isUserFloorId)) return false;
                return true;
            });
            if (external) scheduleEmbeddedStoryHide();
        });
        try {
            embeddedStoryObserver.observe(chat, { childList: true, subtree: true });
        } catch (error) {
            embeddedStoryObserver = null;
        }
    }

    function teardownEmbeddedMount(mount) {
        if (!mount) return;
        restoreStorySpan(mount.mesText);
        restoreEmbeddedSourceText(mount.mesText);
        if (mount.root && mount.root.classList) mount.root.classList.remove('igs-embedded-root');
        if (mount.root && mount.root.style) {
            mount.root.style.width = '';
            mount.root.style.height = '';
            mount.root.style.position = '';
            mount.root.style.overflow = '';
        }
        if (mount.host && typeof mount.host.remove === 'function') mount.host.remove();
    }

    // 点小铅笔关闭内嵌阅读器后，等该楼层编辑框的「完成 / 取消」再按原模式重开；
    // 只等一次；期间阅读器已被其他入口打开、宿主销毁或未注入重开回调时不重开。
    function armEditReopen(doc, messageId, mode) {
        disarmEditReopen();
        if (!doc || typeof doc.addEventListener !== 'function' || typeof options.reopenReader !== 'function') return;
        const root = options.global && typeof options.global.setTimeout === 'function' ? options.global : globalThis;
        const handler = (event) => {
            const finish = resolveHostEditFinish(event && event.target, messageId);
            if (!finish) return;
            disarmEditReopen();
            // 稍等片刻，让酒馆先写回楼层并重渲染，再重新读取最新楼层。
            const timer = root.setTimeout(() => {
                if (state.editReopen && state.editReopen.timer === timer) state.editReopen = null;
                if (state.activeReader) return;
                Promise.resolve()
                    .then(() => options.reopenReader(mode))
                    .catch((error) => console.warn('[IGS] 编辑后重开阅读器失败', error));
            }, 150);
            state.editReopen = { timer, clear: () => root.clearTimeout(timer) };
        };
        doc.addEventListener('click', handler, true);
        state.editReopen = { clear: () => doc.removeEventListener('click', handler, true) };
    }

    function disarmEditReopen() {
        const pending = state.editReopen;
        state.editReopen = null;
        if (pending && typeof pending.clear === 'function') pending.clear();
    }

    function resolveLiveMessageElement(doc, messageId) {
        if (doc && messageId != null && typeof doc.querySelector === 'function') {
            const found = doc.querySelector(`#chat .mes[mesid="${messageId}"]`)
                || doc.querySelector(`#chat .mes[data-mesid="${messageId}"]`);
            if (found) return found;
        }
        const message = state.activeReader && state.activeReader.payload && state.activeReader.payload.message;
        return message && message.element ? message.element : null;
    }

    // 翻到旧楼时补插图（设置里默认关；开关由插图服务判断）。最新楼归自动出图管。
    // 每楼每次刷新页面只试一次，失败也不反复重试；同一时间只画一楼，不和工具栏手动出图抢。
    function backfillOldFloor(current) {
        if (!current || !current.progressArmed || current.titleGate || backfillBusy || current.illustrationPending) return;
        const service = options.illustrations;
        if (!service || typeof service.processMessage !== 'function') return;
        const target = readManualFloor(current);
        if (!target.floor || target.floor.isLatest) return;
        const key = `${target.floor.chatId}:${target.messageId}:${target.floor.swipeId}`;
        if (backfillTried.has(key)) return;
        backfillTried.add(key);
        backfillBusy = true;
        setIllustrationPending(current, true);
        Promise.resolve().then(() => service.processMessage(Number(target.messageId), { backfill: true }))
            .then((result) => {
                if (result && result.ok && result.count) imageNotice('success', `第 ${target.messageId} 楼已补全 ${result.count} 张插图`);
                else if (result && !result.ok) imageNotice('error', `第 ${target.messageId} 楼插图补全失败：${result.error || '未返回具体原因'}`);
            })
            .catch(() => {})
            .finally(() => {
                backfillBusy = false;
                setIllustrationPending(current, false);
            });
    }

    function updateMountedReader(snapshot) {
        const current = state.activeReader;
        if (!current) return;
        markStageActive(current.dom?.overlay);
        const leases = current.assetLeases ||= options.media?.cache ? createMediaLeaseScope(options.media.cache) : null;
        leases?.begin();
        for (const url of readerPageAssetUrls(snapshot.content)) {
            const key = isGeneratedAssetUrl(url) ? `asset:${url.slice(8)}`
                : options.media?.cache?.sourceId?.(url) || imageResourceCache.keyOf(url);
            leases?.use(key);
        }
        if (current.consistencyTask && !current.consistencyTask.stillCurrent()) current.consistencyTask.controller.abort();
        warmActiveFloorImages(snapshot);
        current.autoPlayer?.setSpeed(snapshot.readerSettings?.typewriter?.speed);
        noteReadingProgress(current, snapshot);
        backfillOldFloor(current);
        if (!current.dom || !current.dom.root) { current.assetLeases?.releaseAll(); return; }
        generationStripRemount = true;
        const refs = hydrateReaderMount(current.dom.root, snapshot);
        current.dom.overlay = refs.overlay;
        current.dom.dialog = refs.dialog;
        current.dom.input = refs.input;
        current.dom.sendButton = refs.sendButton;
        current.dom.toast = refs.toast;
        current.dom.clickLayer = refs.clickLayer;
        current.dom.text = refs.text;
        current.dom.progress = refs.progress;
        if (current.titleGate) {
            // 主界面盖着时正文不渲染：不打字、不放演出和音效，点「开始」后才从第一页演起。
            const titleOn = !snapshot.readerSettings || snapshot.readerSettings.titleScreen !== false;
            if (current.titleGate.resume || (titleOn && Number(snapshot.content && snapshot.content.currentIndex) === 0)) {
                renderTitleGate(current);
                current.assetLeases?.releaseAll();
                return;
            }
            dropTitleGate(current);
        }
        // 窄屏阅读模式：先定下这次是不是 log 模式，渲染用去掉立绘 / 运镜 / 打字机的副本；聊天 / 卡片页照原样渲染。
        current.logBase = logReaderBase(current, snapshot);
        const logRows = current.logBase ? logRowsFor(current, snapshot) : null;
        const logPage = logRows && logRows.rows[Math.max(0, Number(current.index) || 0)];
        current.logReaderActive = Boolean(logRows && logPage && !logHandoff(current, snapshot, logPage));
        if (logRows && logRows.enteredKey !== logRows.key) {
            // 刚进这一楼、停在楼首且不在生成中：自动播第一批（第一行也走出字）。
            logRows.enteredKey = logRows.key;
            logRows.fresh = Number(current.index) === 0 && !logRows.running && !current.awaitingReply && current.streamPhase === 'idle';
            const showAll = ['forum', 'comm'].includes(readerKindOf(current)) && (readerKindOf(current) === 'comm' ? commSettingsOf : forumSettingsOf)(snapshot.readerSettings || {}).perTap >= 1e6 && !logRows.running && !current.awaitingReply && current.streamPhase === 'idle';
            if (showAll) {
                logRows.fresh = false;
                let last = logRows.rows.length - 1;
                while (last > 0 && logRows.rows[last].solo) last -= 1;
                if (last > Number(current.index || 0)) setTimeout(() => {
                    if (state.activeReader !== current || current.logReader !== logRows || logRows.running) return;
                    logRows.live = -1;
                    current.index = last;
                    current.pageRenderAt = Date.now();
                    rerenderActiveReader();
                }, 0);
            }
            if (logRows.fresh) setTimeout(() => {
                logRows.fresh = false;
                if (state.activeReader === current && current.logReader === logRows) void runLogBatch(current, 0);
            }, 0);
        }
        const renderSnapshot = current.logReaderActive ? logRenderSnapshot(logSceneSnapshot(current, snapshot)) : snapshot;
        if (current.dom.overlay) {
            syncReaderFeatureStyles(current.dom.overlay.ownerDocument, renderSnapshot, current);
            applyReaderSnapshotToDom(current.dom.overlay, renderSnapshot, current, {
            hasActiveSettings: () => Boolean(state.activeSettings),
            closeSettings,
            handleReaderAction,
            // 点击层监听只绑一次，闭包里的 current/snapshot 是首次渲染的；必须读当前阅读器，否则按旧页判断「末页」会吞掉翻页。
            handleBlankClick: () => {
                const live = state.activeReader || current;
                return handleOptionBubbleBlankClick(live, live.snapshot || snapshot);
            },
            isActiveReader: (reader) => state.activeReader === reader,
            closeReader,
            resolveAssetUrl: (url) => resolveReaderAssetUrl(url, current),
            // 获得物品演出：只读本聊天物品图本地缓存。
            resolveItemImage: (name) => (options.itemImages && typeof options.itemImages.imageUrlFor === 'function' ? options.itemImages.imageUrlFor(name) : ''),
            chatId: typeof options.getCurrentChatId === 'function' ? options.getCurrentChatId() : '',
            // 用户角色名：直播主播名与之相同时自动切主播视角；用 getter 跟随切换角色。
            get userName() { return String((getSillyTavernContext(options.global || globalThis) || {}).name1 || ''); },
            onDailyPhoto: saveDailyPhoto,
            albumWallUrl,
            onRomanceMemory: saveRomanceMemory,
            onCgPortraitMove: (statusHud) => saveReaderSettingsPatch({ statusHud }),
            onLivePortraitMove: (liveFx) => saveReaderSettingsPatch({ liveFx }),
        });
        }
        syncLogLayer(current, snapshot);
        syncScrubber(current, snapshot);
        // 首次挂载时阅读器可能还没量出尺寸：量出来后判断变了就补渲染一次（每次打开只补一次）。
        if (!current.logBase && !current.logRecheck && logReaderBase(current, snapshot)) {
            current.logRecheck = true;
            setTimeout(() => { if (state.activeReader === current) rerenderActiveReader(); }, 0);
        }
        current.assetLeases?.end();
        if (current.dom.progress) {
            const progressText = formatReaderProgress(snapshot);
            current.dom.progress.textContent = progressText;
            current.dom.progress.style.display = progressText ? 'block' : 'none';
        }
        syncOptionBubblesAfterRender(current, snapshot);
        syncAssetReviewAfterRender(current, snapshot);
        syncMissedAssetsHint(current, snapshot);
        syncCombatEntryAfterRender(current, snapshot);
        if (generationStripRemount) { generationStripRemount = false; generationStrip.remount(); }
    }

    // 「返回战斗」悬浮按钮与 combat-resume 动作共用：有未打完的战斗时回到最新楼，阅读器渲染时按存档断点续打。
    function resumeCombatFromReader() {
        const current = state.activeReader;
        if (!current || !current.combatResumable?.()) return { ok: false, reason: 'combat-none' };
        if (anyPanelOpen(current.dom)) return { ok: false, reason: 'panel-open' };
        state.combatResumeAt = Date.now();
        if (!(Number(current.turnOffset) > 0) || typeof options.reopenReader !== 'function') { rerenderActiveReader(); return { ok: true }; }
        return Promise.resolve(options.reopenReader(current.mode));
    }

    // 开战楼入口：最新 AI 楼末页、正文末尾有开战标签时显示遭遇卡片；历史楼层与流式输出期间不显示。
    function syncCombatEntryAfterRender(current, snapshot) {
        const overlay = current && current.dom && current.dom.overlay;
        if (!overlay) return;
        const messageId = current.contentMessageId != null ? current.contentMessageId : current.payload && current.payload.messageId;
        const live = current.streamPhase !== 'streaming' && !(Number(current.turnOffset) > 0);
        const floor = live && messageId != null && typeof options.getIllustrationSource === 'function'
            ? options.getIllustrationSource(messageId) : null;
        const lastPage = isReaderLastPage(snapshot);
        const sourceFilter = current.payload && current.payload.sourceFilter;
        const quota = floor && typeof options.getChallengeQuota === 'function' ? options.getChallengeQuota(Number(messageId)) : null;
        // floorEntry 不看页码：持久会话里有这一楼未打完的战斗时，任意一页都留「返回战斗」，重开阅读器落在首页也能续打。
        const intimateOn = Boolean(floor) && typeof options.getIntimateGate === 'function' && options.isIntimatePrepared?.() === true;
        let intimate = null;
        if (intimateOn) {
            const prepared = snapshot[preparedFloorKey];
            const userName = String((getSillyTavernContext(options.global || globalThis) || {}).name1 || '');
            const gate = computeIntimateFloorGate({ pages: prepared && prepared.pages, messageId: Number(messageId), userName, assets: snapshot.readerSettings && snapshot.readerSettings._sceneAssets, previous: getIntimateGate(floor.chatId, Number(messageId)) });
            setIntimateGate(floor.chatId, Number(messageId), gate);
            try { intimate = options.getIntimateGate(Number(messageId)); } catch (error) { intimate = null; }
        }
        const floorEntry = floor ? resolveCombatEntry({ readerSettings: snapshot.readerSettings, floor, lastPage: true, sourceFilter, challengeQuota: quota, intimate }) : null;
        const entry = lastPage ? floorEntry : null;
        state.combatAutoOpened ||= new Set();
        const combatSettings = normalizeCombatExpansionSettings(snapshot.readerSettings && snapshot.readerSettings.combatExpansion);
        const skin = combatSettings.skin;
        // 本页诊断「战斗入口」行：记下这次判断时各条件的取值，入口没出现时可以看出卡在哪一条。
        const probe = {
            messageId, streamPhase: current.streamPhase || '', turnOffset: Number(current.turnOffset) || 0, lastPage,
            enabled: combatSettings.enabled, kind: combatSettings.kind,
            floor: floor ? { isAi: floor.isAi, isLatest: floor.isLatest, chatId: Boolean(floor.chatId) } : null,
            entry: entry ? { key: entry.key, name: entry.encounter || entry.event || '' } : null,
            start: null, seen: Boolean(entry && state.combatAutoOpened.has(entry.key)), returnTag: Boolean(entry && state.combatReturnKey === entry.key), opened: null,
        };
        if (floor && !entry) {
            try { probe.start = probeCombatStart(floor.text, sourceFilter); } catch (error) { probe.start = { error: String(error && error.message || error) }; }
        }
        state.combatEntryProbe = probe;
        // 入口卡只是回头路：对阵界面没做选择就关闭、或自动打开失败时，才在原位置留「返回战斗 / 返回挑战」小标签。
        // 持久会话里有同一开战楼的未结束战斗时同样留标签：刷新或重开后内存标记已丢，以存档为准；面板开着时不显示。
        const panelOpen = Boolean(current.dom.combatController && current.dom.combatController.isOpen());
        const combatSession = typeof options.getCombatSession === 'function' ? options.getCombatSession() : null;
        const sessionState = combatSession?.state?.();
        probe.session = sessionState ? { status: sessionState.status, anchor: sessionState.anchor, reportId: sessionState.reportId, resumable: sessionState.resumable, reportDelivered: sessionState.reportDelivered, settlementError: sessionState.settlementError || '' } : null;
        const persisted = Boolean(floorEntry) && !panelOpen && sessionMatchesEntry(unfinishedCombatState(combatSession), floorEntry);
        probe.returnTag = probe.returnTag || persisted;
        const showTag = persisted ? floorEntry : entry && state.combatReturnKey === entry.key ? entry : null;
        if (showTag) ensureReaderFeatureStyle(overlay.ownerDocument, 'combat-panel');
        syncCombatEntry(overlay, showTag, { skin, onOpen: () => openCombatPanel(current, showTag), onFail: (r) => notifyCombatOpenFail(r) });
        const prepared = snapshot[preparedFloorKey];
        const pageNow = prepared && prepared.pages ? prepared.pages[Number(snapshot.content && snapshot.content.currentIndex) || 0] : null;
        const launchable = Boolean(intimate) && combatSettings.intimate.launch && intimate.newRise && !intimate.fought && !intimate.ageBlocked && !intimate.launch
            && !floorEntry && !panelOpen && pageIsIntimateRise(pageNow);
        if (launchable) ensureReaderFeatureStyle(overlay.ownerDocument, 'combat-panel');
        syncIntimateLaunch(overlay, launchable ? { skin, onLaunch: () => launchIntimate(current, snapshot, floor, Number(messageId)) } : null);
        // 悬浮「返回战斗」：有未打完的战斗、没有面板开着、原位置没有小标签时显示（小标签与它指向同一件事，不重复）。
        // 本楼有更晚的开战标签时，旧的未发送战斗会被新战斗顶替，不再提示返回。
        const unfinishedRaw = combatSettings.enabled && !showTag && !anyPanelOpen(current.dom)
            ? unfinishedCombatState(typeof options.getCombatSession === 'function' ? options.getCombatSession() : null) : null;
        const unfinished = unfinishedRaw && floorEntry && Number(floorEntry.messageId) > Number(unfinishedRaw.anchor.messageId) ? null : unfinishedRaw;
        if (unfinished) ensureReaderFeatureStyle(overlay.ownerDocument, 'combat-panel');
        syncCombatResume(overlay, unfinished ? { kind: unfinished.kind, skin, onResume: () => resumeCombatFromReader() } : null);
        // 开战标签翻到末页即自动打开对阵界面（战斗与日常挑战相同）；只记成功打开的，地图、资料或构筑面板开着时不记，等下一次渲染再弹。
        // 设置页「返回战斗」：同一开战楼有未结束会话时，不论是否自动打开过、在哪一页，都直接续打（2 分钟内有效）。
        const wantResume = Boolean(state.combatResumeAt) && Date.now() - state.combatResumeAt < 120000;
        if (wantResume && persisted && !state.combatAutoOpened.has(floorEntry.key)) state.combatAutoOpened.add(floorEntry.key);
        if (wantResume && persisted) {
            state.combatResumeAt = 0;
            let resumed;
            try { resumed = openCombatPanel(current, floorEntry); } catch (error) { resumed = { ok: false, reason: 'combat-open-threw' }; }
            if (resumed && resumed.ok === false) notifyCombatOpenFail(resumed);
        } else if (entry && !state.combatAutoOpened.has(entry.key)) {
            let opened;
            try { opened = openCombatPanel(current, entry); } catch (error) { opened = { ok: false, reason: 'combat-open-threw', error: String(error && error.message || error) }; }
            probe.opened = opened ? { ok: opened.ok === true, reason: opened.reason || '', error: opened.error || '' } : { ok: false, reason: 'no-result' };
            if (opened?.ok === true) state.combatAutoOpened.add(entry.key);
            else if (opened) {
                // 打开失败：留「返回」标签；被其他面板占用会在下一次渲染重试，其余原因每个开战楼只提示一次。
                if (state.combatReturnKey !== entry.key) { state.combatReturnKey = entry.key; setTimeout(() => { if (state.activeReader === current) rerenderActiveReader(); }, 0); }
                if (opened.reason !== 'panel-open') {
                    state.combatOpenNotified ||= new Set();
                    if (!state.combatOpenNotified.has(entry.key)) { state.combatOpenNotified.add(entry.key); notifyCombatOpenFail(opened); }
                } else if (!state.combatPanelOpenNotified?.has(entry.key)) {
                    (state.combatPanelOpenNotified ||= new Set()).add(entry.key);
                    notifyCombatOpenFail(opened);
                }
            }
        }
    }

    function launchIntimate(current, snapshot, floor, messageId) {
        setIntimateGate(floor.chatId, messageId, { ...getIntimateGate(floor.chatId, messageId), launch: true });
        const entry = resolveCombatEntry({ readerSettings: snapshot.readerSettings, floor, lastPage: true, sourceFilter: current.payload && current.payload.sourceFilter, intimate: options.getIntimateGate(messageId) });
        if (!entry) return { ok: false, reason: 'combat-entry-missing' };
        const opened = openCombatPanel(current, entry);
        state.combatAutoOpened ||= new Set();
        if (opened && opened.ok === true) state.combatAutoOpened.add(entry.key);
        else notifyCombatOpenFail(opened);
        syncIntimateLaunch(current.dom.overlay, null);
        return opened;
    }

    // 入口卡打开战斗面板失败时的阅读器内提示。
    function notifyCombatOpenFail(result) {
        if (!result || result.ok !== false) return;
        writeToastSafe(result.reason === 'panel-open' ? '请先关闭当前面板，再进入战斗' : '战斗面板暂时无法打开，请稍后重试');
    }

    function openCombatPanel(current, entry, { then = '' } = {}) {
        const dom = current && current.dom;
        if (!dom || !dom.overlay || !entry) return { ok: false, reason: 'combat-entry-missing' };
        if (dom.mapController.isOpen() || dom.recordController.isOpen() || dom.combatDeckController?.isOpen() || dom.originPageController?.isOpen()) return { ok: false, reason: 'panel-open' };
        ensureReaderFeatureStyle(dom.overlay.ownerDocument, 'panels');
        ensureReaderFeatureStyle(dom.overlay.ownerDocument, 'combat-fx');
        ensureReaderFeatureStyle(dom.overlay.ownerDocument, 'combat-panel');
        const menu = dom.overlay.querySelector?.('#igs-hud-record-menu');
        if (menu && !menu.hasAttribute('hidden')) menu.setAttribute('hidden', '');
        state.combatLastEntry = entry;
        setIntimateDuel(entry.intimate ? { partner: options.getIntimateGate?.(entry.messageId)?.partner } : null);
        // 开战标签里的名字先交给面板：对撞过场不等准备完成。
        const preview = entry.kind === 'challenge'
            ? { challenge: true, encounter: entry.event, enemies: [{ name: entry.event, count: 1 }] }
            : { encounter: entry.encounter, enemies: Array.isArray(entry.enemies) ? entry.enemies.map((e) => ({ name: e.name, count: e.count })) : [] };
        const result = dom.combatController.open(dom.overlay, { messageId: entry.messageId, preview, ...(then ? { then } : {}), ...(entry.intimate ? { duel: true } : {}) });
        if (result && result.ok === true && state.combatReturnKey === entry.key) state.combatReturnKey = '';
        if (entry.intimate) {
            if (result && result.ok === true) setTimeout(() => { if (state.activeReader) rerenderActiveReader(); }, 0);
            else setIntimateDuel(null);
        }
        return result;
    }

    function syncMissedAssetsHint(current, snapshot) {
        const idle = current.awaitingReply !== true && current.streamPhase !== 'streaming' && !current.illustrationPending
            && !(snapshot.content && snapshot.content.imageLoading) && generationStrip.getState().phase === 'idle';
        const target = idle && typeof options.isIllustrationEnabled === 'function' && options.isIllustrationEnabled()
            ? readManualFloor(current) : {};
        const floor = target.floor;
        const content = snapshot.content || {};
        const detection = floor ? detectMissedAssets({
            enabled: true,
            busy: false,
            isLatest: floor.isLatest !== false,
            text: floor.text,
            expected: content.imageExpectedCount,
            bound: content.imageBoundCount,
        }) : { missed: false };
        missedHint.sync(detection, floor ? `${floor.chatId}:${floor.messageId}:${floor.swipeId}:${detection.reason}` : '');
        statsChip.sync();
    }

    // 第 0 层之后有没有 AI 楼层：决定「开始」先进世界观页还是直接重播，以及出不出「继续」。
    async function resolveTitleHasLater(current) {
        let hasLater = false;
        if (typeof options.getAdjacentMessage === 'function') {
            try {
                hasLater = Boolean(await options.getAdjacentMessage(0, 1));
            } catch (error) {
                hasLater = false;
            }
        }
        if (state.activeReader !== current || !current.titleGate) return;
        current.titleGate = { ...current.titleGate, hasLater };
        renderTitleGate(current);
    }

    // 0 楼已有的 CG（生成插图与 CG 库事件图）：主界面封面拿来轮换。插图还在后台读的先跳过，下次打开再轮到。
    function titleCgCovers(current) {
        const snapshot = current.snapshot;
        const floor = snapshot && snapshot[preparedFloorKey];
        if (!floor) return [];
        const urls = [];
        const slots = new Set();
        const identity = current.illustrationIdentity || readIllustrationIdentity(0);
        if (typeof options.getIllustrationUrl === 'function') {
            for (const hit of floor.illustrations || []) {
                if (!hit || slots.has(hit.slot)) continue;
                slots.add(hit.slot);
                urls.push(String(options.getIllustrationUrl({ chatId: identity && identity.chatId, messageId: 0, swipeId: identity && identity.swipeId, slot: hit.slot }) || ''));
            }
        }
        const sceneAssets = snapshot.readerSettings && snapshot.readerSettings._sceneAssets;
        if (sceneAssets && sceneAssets.enabled && sceneAssets.eventCgs) {
            const generatedAssets = options.generatedAssets || null;
            for (const hit of floor.eventCgs || []) {
                if (!hit || !hit.url) continue;
                urls.push(String((isGeneratedAssetUrl(hit.url) ? (generatedAssets ? generatedAssets.resolveUrl(hit.url) : '') : resolveReaderAssetUrl(hit.url, current)) || ''));
            }
        }
        return urls.filter(Boolean);
    }

    function titleModelOf(current) {
        return buildTitleScreenModel({
            cgCovers: titleCgCovers(current),
            snapshot: current.snapshot,
            gate: current.titleGate,
            card: titleCardOf(getSillyTavernContext(options.global || globalThis)),
            userName: (getSillyTavernContext(options.global || globalThis) || {}).name1 || '',
            globalSkin: resolveBridgeConfigSnapshot({ mode: current.mode }).readerSettings.dialogSkin,
            resolveUrl: (url) => resolveReaderAssetUrl(url, current),
        });
    }

    function renderTitleGate(current) {
        const overlay = current && current.dom && current.dom.overlay;
        if (!overlay || !current.titleGate || current.titleGate.view === 'opening') return;
        const snapshot = current.snapshot;
        const model = titleModelOf(current);
        // 世界观页底部是所选皮肤的真对话框：先按正在选的皮肤挂样式，确认前不写设置。
        applyTitleSkin(overlay, model.view === 'worldview' ? { ...snapshot.readerSettings, dialogSkin: model.pick.skin } : snapshot.readerSettings);
        pinTitleFrame(current, overlay);
        renderTitleScreen(overlay, model, {
            onAction: (act, value) => { void handleTitleAction(current, act, value); },
        });
        playTitleBgm(overlay, snapshot);
    }

    function pinTitleFrame(current, overlay) {
        const snapshot = current.snapshot;
        if (!overlay || !snapshot) return;
        // 主界面盖着时不走正文渲染，原地切到内嵌的 overlay 拿不到内嵌类名，钉框会直接跳过。
        if (isEmbeddedReaderMode(snapshot.mode) && overlay.classList) overlay.classList.add('igs-mode-embedded');
        pinEmbeddedHostFrame(overlay, snapshot.readerSettings && snapshot.readerSettings._cgBackgroundSize, snapshot.mode, snapshot.readerSettings && snapshot.readerSettings.embeddedHeight);
        applyFrameRadius(overlay, snapshot.readerSettings && snapshot.readerSettings.frameRadius);
        if (!current.stopTitleFrameWatch && isEmbeddedReaderMode(snapshot.mode)) {
            current.stopTitleFrameWatch = watchTitleEmbeddedFrame(overlay, () => {
                const live = current.snapshot;
                const reader = (live && live.readerSettings) || {};
                return live ? { backgroundSize: reader._cgBackgroundSize, mode: live.mode, heightScale: reader.embeddedHeight } : null;
            });
        }
    }

    function stopTitleFrameWatch(current) {
        if (typeof current.stopTitleFrameWatch === 'function') current.stopTitleFrameWatch();
        current.stopTitleFrameWatch = null;
    }

    function dropTitleGate(current) {
        if (!current) return;
        stopTitleFrameWatch(current);
        current.titleGate = null;
        if (current.dom && current.dom.overlay) removeTitleScreen(current.dom.overlay);
    }

    async function handleTitleAction(current, act, value) {
        if (state.activeReader !== current || !current.titleGate || current.titleGate.view === 'opening') return;
        const next = reduceTitleAction(current.titleGate, titleModelOf(current), act, value);
        current.titleGate = next.gate;
        if (next.effect === 'close') return current.controller.close();
        if (next.effect === 'settings') return current.controller.openSettings();
        if (next.effect === 'user-char') return generateUserCharFromTitle(current);
        if (next.effect === 'my-stats') return openStatsFromTitle(current);
        if (next.effect === 'continue') return continueFromTitle(current);
        if (next.effect === 'latest') {
            dropTitleGate(current);
            updateMountedReader(current.snapshot);
            return null;
        }
        if (next.effect === 'start') return playOpeningFromTitle(current);
        if (next.effect === 'save' || next.effect === 'save-start') {
            const saved = saveTitlePick(next.pick);
            if (!saved || saved.ok === false) {
                writeToast('世界风格保存失败，请稍后重试');
                renderTitleGate(current);
                return saved;
            }
            current.snapshot = applyReaderPayloadToState(current, current.mode, { index: 0 });
            if (next.effect === 'save-start') return playOpeningFromTitle(current);
            current.titleGate = { ...current.titleGate, view: 'menu', pick: null };
            updateMountedReader(current.snapshot);
            return saved;
        }
        renderTitleGate(current);
        return null;
    }

    // 主菜单「我的立绘」：打开设置的角色页，走和「＋ › 用酒馆用户设定生成主角」同一个动作，进度和结果都在那里看；关掉设置回到主菜单。
    async function generateUserCharFromTitle(current) {
        openSettings({ page: 'chars', mode: current.mode });
        const settings = state.activeSettings;
        if (!settings || !settings.controller || typeof settings.controller.invoke !== 'function') return { ok: false, reason: 'settings-not-open' };
        openSettingsPage(settings, 'chars');
        rerenderSettings();
        return settings.controller.invoke('scene-add-user-char');
    }

    // 主菜单「我的数值」：打开设置并直接定位到数值系统的「我的角色」子页（stats）；总开关「启用数值系统」就在该页顶部，开关关闭时同样落在这一页。
    function openStatsFromTitle(current) {
        openSettings({ page: 'stats', mode: current.mode });
        const settings = state.activeSettings;
        if (!settings) return { ok: false, reason: 'settings-not-open' };
        openSettingsPage(settings, 'stats');
        rerenderSettings();
        return { ok: true };
    }

    async function continueFromTitle(current) {
        dropTitleGate(current);
        // 上次位置之后还有没读完的楼时「继续」接着读；上次是翻回旧楼才退出的就回那一页；已经追平最新就照旧打开最新楼。
        const last = readingProgress.getLast();
        const kind = last ? resumeKind(last, (await listTurnsSafe()).map((turn) => Number(turn && turn.id)), 0) : '';
        if (kind) {
            try {
                const resumed = kind === 'back' ? await jumpToPosition({ pos: last }) : await resumeReading();
                if (resumed && resumed.ok !== false && resumed.moved !== false) return resumed;
            } catch (error) {
                // 续读失败时退回打开最新楼。
            }
        }
        if (typeof options.reopenReader === 'function') {
            try {
                const reopened = await options.reopenReader(current.mode);
                if (reopened && reopened.ok !== false) return reopened;
            } catch (error) {
                // 打开最新楼层失败时退回从第 0 层开始演。
            }
        }
        if (state.activeReader === current) updateMountedReader(current.snapshot);
        return null;
    }

    // 开场标题卡（序章 · 卡名）点一下或到时收起，再从第一页演出第 0 层；地点卡仍由第 0 层自己的过场标题卡出。
    async function playOpeningFromTitle(current) {
        const overlay = current.dom && current.dom.overlay;
        current.titleGate = { ...current.titleGate, view: 'opening' };
        if (overlay) {
            const readerSettings = current.snapshot.readerSettings;
            const timers = options.autoPlayTimers || globalThis;
            applyTitleSkin(overlay, readerSettings);
            await playOpeningCard(overlay, {
                main: '序章',
                sub: titleCardOf(getSillyTavernContext(options.global || globalThis)).name,
                worldview: readerSettings && readerSettings._worldview,
                schedule: (fn, ms) => timers.setTimeout(fn, ms),
            });
        }
        if (state.activeReader !== current) return null;
        dropTitleGate(current);
        current.index = 0;
        current.snapshot = applyReaderPayloadToState(current, current.mode, { index: 0 });
        updateMountedReader(current.snapshot);
        return { ok: true };
    }

    // 有角色卡（或群聊）时世界观与对话框皮肤记在卡上；没有卡时世界观写全局素材、皮肤写阅读器设置。
    function saveTitlePick(pick) {
        if (!pick) return { ok: false, reason: 'no-pick' };
        const scope = resolveAssetScope(getSillyTavernContext(options.global || globalThis));
        if (scope.key) {
            return mutateSceneLibrary((assets) => {
                if (!applyWorldview(assets, pick.worldview)) return { ok: false, reason: 'invalid-worldview' };
                assets.dialogSkin = pick.skin;
                return { ok: true };
            });
        }
        const save = typeof options.saveUnifiedSettings === 'function' ? options.saveUnifiedSettings : null;
        if (!save) return { ok: false, reason: 'missing-save-handler' };
        const unified = resolveBridgeConfigSnapshot({ mode: state.activeReader ? state.activeReader.mode : 'default' });
        const sceneAssets = { ...(unified.bridge.sceneAssets || {}) };
        if (!applyWorldview(sceneAssets, pick.worldview)) return { ok: false, reason: 'invalid-worldview' };
        return save({
            bridge: { ...unified.bridge, sceneAssets },
            readerMode: unified.readerMode,
            readerSettings: { ...unified.readerSettings, dialogSkin: pick.skin },
        }) || { ok: false, reason: 'save-failed' };
    }

    function currentFloorKey(current) {
        const identity = current && current.illustrationIdentity;
        const messageId = current && (current.contentMessageId != null
            ? current.contentMessageId
            : current.snapshot && current.snapshot.messageId);
        if (!identity || !identity.chatId || messageId == null) return '';
        return floorKeyOf({ chatId: identity.chatId, messageId, swipeId: identity.swipeId });
    }

    function syncAssetReviewAfterRender(current, snapshot) {
        const overlay = current && current.dom && current.dom.overlay;
        const service = options.generatedAssets;
        if (!service) return;
        // 论坛体屏蔽生图：不入库剧情衣装，也不弹待确认素材（留着的项取消屏蔽后照常问）。
        if (forumBlocksImages(snapshot && snapshot.readerSettings)) {
            const hidden = current && current.dom && current.dom.overlay && current.dom.overlay.querySelector && current.dom.overlay.querySelector('#igs-asset-review');
            if (hidden) hidden.setAttribute('hidden', '');
            return;
        }
        const context = storyOutfitContext();
        if (current.streamPhase !== 'streaming' && storyOutfits && context && snapshot.readerSettings?._sceneAssets?.enabled) {
            const prepared = typeof storyOutfits.prepareFloorDirectives === 'function'
                ? storyOutfits.prepareFloorDirectives(context)
                : {
                    context,
                    directives: extractSceneDirectives(
                        visibleDirectiveSource(context.text, snapshot.readerSettings?._sourceFilter),
                        { outfitResolver: createOutfitResolver(effectiveSceneAssets(context.root, context.scopeKey)) },
                    ).directives,
                };
            if (prepared.context) {
                const observed = storyOutfits.observe(prepared.directives, prepared.context);
                if (observed.ok) void storyOutfits.autoGenerate(prepared.context);
            }
        }
        if (!overlay || !overlay.querySelector) return;
        let container = overlay.querySelector('#igs-asset-review');
        const floorKey = currentFloorKey(current);
        // 没读完就重 roll：流式期间不弹，记下旧楼，等新回复载入完在最后一页一并补问。
        if (current.streamPhase === 'streaming') {
            if (floorKey && !current.deferredReviewKey && service.listReview(floorKey).length) current.deferredReviewKey = floorKey;
            if (container) container.setAttribute('hidden', '');
            return;
        }
        const lastPage = isReaderLastPage(snapshot);
        let items = floorKey && lastPage
            ? service.listReview(floorKey)
            : [];
        const deferredKey = current.deferredReviewKey;
        if (deferredKey && deferredKey !== floorKey) {
            const deferred = service.listReview(deferredKey);
            if (!deferred.length) current.deferredReviewKey = '';
            else if (lastPage) items = deferred.concat(items);
        } else if (deferredKey) current.deferredReviewKey = '';
        const storyAsks = lastPage ? storyOutfits?.list({ context }) || [] : [];
        const allStoryAsks = storyOutfits?.list({ includeDeferred: true, context }) || [];
        const outfitAsks = lastPage ? [...storyAsks, ...pendingOutfitAsks.filter(ask =>
            !createOutfitResolver(snapshot.readerSettings?._sceneAssets || {})(ask.character, ask.word)
            && !service.tempSpriteForOutfit?.(ask.character, ask.word)
            && !allStoryAsks.some(row => row.character === ask.character && row.word === ask.word))] : [];
        if (!items.length && !outfitAsks.length) {
            if (container) container.setAttribute('hidden', '');
            return;
        }
        if (!container) {
            container = overlay.ownerDocument.createElement('div');
            container.id = 'igs-asset-review';
            container.addEventListener('click', (event) => event.stopPropagation());
            overlay.appendChild(container);
        }
        renderAssetReviewPanel(container, items.map((item) => ({
            ...item,
            busy: reviewRecoveries.has(item.key),
            previewUrl: typeof service.resolveUrl === 'function' ? service.resolveUrl(item.url) : item.url,
        })), {
            onResolve: completeGeneratedReview,
            outfitAsks,
            onOutfit: (ask, picked) => resolveOutfitAsk(ask, picked),
        });
    }

    function storyOutfitContext() {
        const current = state.activeReader;
        if (!current) return null;
        const { floor } = readManualFloor(current);
        if (!floor) return null;
        const scope = resolveAssetScope(getSillyTavernContext(options.global || globalThis));
        const { bridge } = resolveBridgeConfigSnapshot({ mode: current.mode });
        const root = cloneData(bridge.sceneAssets || {});
        relocateLegacyCard(root, scope.key, scope.legacyKey);
        return { root, scopeKey: scope.key, floorKey: floorKeyOf(floor), messageId: Number(floor.messageId),
            sourceHash: storyOutfitSourceHash(floor.text), text: floor.text,
            autoGenerate: bridge.autoIllustration?.assets?.outfitAutoGenerate === true };
    }

    function commitStoryOutfit(next, expected, guard) {
        const context = storyOutfitContext();
        if (!guard() || !context)
            return { ok: false, reason: 'OUTFIT_ADOPTION_CONFLICT' };
        if (state.activeSettings) {
            const draft = state.activeSettings.draft.bridge;
            const previous = draft.sceneAssets;
            draft.sceneAssets = applyOperationEdits(expected, draft.sceneAssets, next);
            const result = persistSettingsDraft();
            if (!result?.ok) draft.sceneAssets = previous;
            else rerenderSettings();
            return result;
        }
        return saveBridgePatch(bridge => guard() ? { sceneAssets: applyOperationEdits(expected, bridge.sceneAssets, next) } : null);
    }

    async function resolveStoryOutfit(ask, picked) {
        if (!picked) {
            storyOutfits.defer(ask.id);
            return;
        }
        // adopt 同步登记在途选择并通知面板收起，随后等待后台处理。
        const aliasName = picked.startsWith('o:') ? picked.slice(2) : '';
        const pending = picked === 'retry' ? storyOutfits.retry(ask.id)
            : aliasName ? storyOutfits.alias(ask.id, aliasName) : storyOutfits.adopt(ask.id, picked);
        const current = state.activeReader;
        if (current) syncAssetReviewAfterRender(current, current.snapshot);
        const result = await pending;
        if (result?.saved || (result?.ok && picked !== 'retry')) {
            for (let i = pendingOutfitAsks.length - 1; i >= 0; i--)
                if (pendingOutfitAsks[i].character === ask.character && pendingOutfitAsks[i].word === ask.word)
                    pendingOutfitAsks.splice(i, 1);
            if (state.activeReader) rerenderActiveReader();
        }
        if (result?.ok && !result.alreadyHandled && picked !== 'retry') {
            imageNotice('success', aliasName ? `已把「${ask.word}」归入「${aliasName}」` : picked === 'sprite' ? '衣装和对应立绘已入库' : '衣装已入库衣柜');
        }
        // 失败的候选会退回待确认、面板重新弹出；不提示原因就像点了没生效。
        if (result && result.ok === false && result.reason !== 'stale-target') {
            const why = result.error || result.reason || '未返回具体原因';
            imageNotice('error', result.saved ? `「${ask.word}」已入库衣柜，立绘未完成：${why}` : `「${ask.word}」入库未完成：${why}`);
        }
        if (state.activeReader) syncAssetReviewAfterRender(state.activeReader, state.activeReader.snapshot);
        return result;
    }

    // 段末新衣服面板的确认：加别名原地完成；用衣柜 / 生成新衣服要出图，交给素材页的自动衣柜流程（带上已选项，不再二次询问）。
    function resolveOutfitAsk(ask, picked) {
        if (ask.id && storyOutfits) return resolveStoryOutfit(ask, picked);
        const at = pendingOutfitAsks.indexOf(ask);
        if (at >= 0) pendingOutfitAsks.splice(at, 1);
        if (picked && picked.startsWith('o:')) {
            const name = picked.slice(2);
            const added = mutateSceneLibrary((assets) => {
                const entry = assets.characterOutfits && assets.characterOutfits[ask.character] && assets.characterOutfits[ask.character][name];
                if (!entry || typeof entry !== 'object') return { ok: false };
                entry.words = Array.isArray(entry.words) ? entry.words : [];
                if (!entry.words.includes(ask.word)) entry.words.push(ask.word);
                return { ok: true };
            }, { character: ask.character });
            if (added && added.ok !== false) {
                removeOutfitReview((options.global || globalThis).localStorage, ask.character, ask.word);
                writeToastSafe(`已把「${ask.word}」归入「${ask.character}」的「${name}」`);
            } else writeToastSafe('归入失败，可到「角色 › 待确认」里处理');
        } else if (picked) {
            if (!state.activeSettings) openSettings({ page: 'review', mode: state.activeReader ? state.activeReader.mode : 'pc' });
            const settings = state.activeSettings;
            if (settings && settings.controller && typeof settings.controller.invoke === 'function') {
                settings.controller.invoke(`outfit-review-auto:${encodeURIComponent(ask.character)}:${encodeURIComponent(ask.word)}:${encodeURIComponent(picked)}`);
            }
        }
        if (state.activeReader) rerenderActiveReader();
    }

    // character：改的是哪个角色。写回本卡或全局里已有的那一份，不改别的卡。
    function mutateSceneLibrary(mutator, { character = '' } = {}) {
        const target = character ? { collections: CHARACTER_COLLECTIONS, name: character } : undefined;
        if (state.activeSettings) {
            rememberAssetScope(state.activeSettings, getSillyTavernContext(options.global || globalThis));
            const sceneAssets = draftAssetLibrary(state.activeSettings, target);
            const result = mutator(sceneAssets);
            if (!result || result.ok === false) return result || { ok: false };
            const persisted = persistSettingsDraft();
            if (persisted.ok !== false) rerenderSettings();
            return persisted.ok === false ? persisted : result;
        }
        let result = null;
        const saved = saveBridgePatch((bridge) => {
            // 存储里的配置只读：mutator 会原地改素材库，先拷一份再改（只在这类低频的入库操作上发生）。
            const root = cloneData(bridge.sceneAssets || {});
            const scope = resolveAssetScope(getSillyTavernContext(options.global || globalThis));
            relocateLegacyCard(root, scope.key, scope.legacyKey);
            const owner = scope.key ? (character ? assetOwnerKey(root, scope.key, CHARACTER_COLLECTIONS, character) : scope.key) : '';
            const bucket = owner ? ensureCardLibrary(root, owner) : root;
            result = mutator(bucket);
            if (!result || result.ok === false) return null;
            return { sceneAssets: root };
        });
        if (!result || result.ok === false) return saved.reason === 'missing-save-handler' ? saved : (result || { ok: false });
        return saved && saved.ok !== false ? result : (saved || { ok: false, reason: 'save-failed' });
    }

    // 设置面板未打开时直接改存档里的 bridge；patch 返回 null 表示放弃保存。
    function saveBridgePatch(buildPatch) {
        const save = typeof options.saveUnifiedSettings === 'function' ? options.saveUnifiedSettings : null;
        if (!save) return { ok: false, reason: 'missing-save-handler' };
        const unified = resolveBridgeConfigSnapshot({ mode: state.activeReader ? state.activeReader.mode : 'default' });
        const patch = typeof buildPatch === 'function' ? buildPatch(unified.bridge) : buildPatch;
        if (!patch) return { ok: false, reason: 'no-change' };
        return save({ bridge: { ...unified.bridge, ...patch }, readerMode: unified.readerMode, readerSettings: unified.readerSettings })
            || { ok: false, reason: 'save-failed' };
    }

    // 「重画」：丢掉这张（不问清空 DNA，重画要沿用同一身份），再按本楼补全素材重新出图。
    async function rerollGeneratedReview(item) {
        const service = options.generatedAssets;
        if (!service || typeof service.setStatus !== 'function') return { ok: false, reason: 'service-unavailable' };
        let updated;
        try { updated = await service.setStatus(item.key, 'discarded'); } catch { updated = { ok: false }; }
        if (!updated || updated.ok === false) {
            writeToastSafe('无法丢弃原图，重画已取消');
            return updated || { ok: false, reason: 'generated-asset-status-failed' };
        }
        if (state.activeReader) rerenderActiveReader();
        return runManualAssetGeneration();
    }

    function completeGeneratedReview(item, status, name) {
        if (reviewRecoveries.has(item.key)) {
            writeToastSafe('正在入库，图片保存完成后自动继续');
            return reviewRecoveries.get(item.key);
        }
        if (status === 'reroll') return rerollGeneratedReview(item);
        const scope = resolveAssetScope(getSillyTavernContext(options.global || globalThis)).key;
        const chatId = options.getCurrentChatId?.();
        const job = recoverOperation(async () => {
            const latest = await options.generatedAssets?.readRecord?.(item.key);
            return resolveGeneratedReview(latest || item, status, name);
        }, { global: options.global || globalThis, signal: readerRecoveryController.signal,
            isActive: () => Boolean(state.activeReader)
                && options.getCurrentChatId?.() === chatId
                && resolveAssetScope(getSillyTavernContext(options.global || globalThis)).key === scope,
            onRecover: ({ attempt }) => { if (attempt === 1) writeToastSafe('正在自动完成素材入库'); },
        }).finally(() => {
            reviewRecoveries.delete(item.key);
            if (state.activeReader) rerenderActiveReader();
        });
        reviewRecoveries.set(item.key, job);
        return job;
    }

    // 丢弃立绘时：写词阶段存过 DNA 或新衣装、且之后没再改过，就问一句是否一并清空。
    async function offerProfileRevert(write) {
        if (!write?.character) return;
        const { bridge } = resolveBridgeConfigSnapshot({ mode: 'default' });
        const root = state.activeSettings?.draft?.bridge?.sceneAssets || bridge.sceneAssets || {};
        const library = write.owner ? root.cards?.[write.owner] || {} : root;
        const plan = revertProfileWrite(library, write);
        if (!plan.changed) return;
        const parts = [plan.dna && '外貌设定', plan.outfit && `服装「${plan.outfit}」`].filter(Boolean).join('与');
        const confirmed = await pageModal.confirm(`是否一并清空生成这张图时写入的「${write.character}」${parts}？`,
            { okLabel: '一并清空', cancelLabel: '保留' });
        if (!confirmed) return;
        const done = mutateSceneLibrary((assets) => {
            const live = revertProfileWrite(assets, write);
            if (!live.changed) return { ok: false };
            Object.assign(assets, live.patch);
            return { ok: true };
        }, { character: write.character });
        writeToastSafe(done && done.ok !== false ? `已清空「${write.character}」本次写入的${parts}` : '未能清空资料，原有设定未变动');
    }

    async function resolveGeneratedReview(item, status, name) {
        const service = options.generatedAssets;
        if (!service || !item) return;
        const withDna = status === 'library-dna' && item.type === 'sprite';
        if (status === 'library-dna') status = 'library';
        if (status === 'library' && item.type === 'sprite') {
            const activeSettings = state.activeSettings;
            const scope = () => resolveAssetScope(getSillyTavernContext(options.global || globalThis)).key;
            const sourceScope = scope();
            const snapshot = resolveBridgeConfigSnapshot({ mode: 'default' });
            const settingsState = activeSettings || { draft: cloneData(snapshot), asyncState: {} };
            let committedAssets = cloneData(snapshot.bridge.sceneAssets);
            const save = () => {
                if (state.activeSettings !== activeSettings || scope() !== sourceScope)
                    return { ok: false, reason: 'DNA_ADOPTION_CONFLICT', writeAttempted: false };
                if (activeSettings) return persistSettingsDraft();
                const current = resolveBridgeConfigSnapshot({ mode: 'default' });
                if (typeof options.saveUnifiedSettings !== 'function') return { ok: false, reason: 'missing-save-handler', writeAttempted: false };
                const merged = applyOperationEdits(committedAssets, current.bridge.sceneAssets,
                    settingsState.draft.bridge.sceneAssets);
                let saved;
                try { saved = options.saveUnifiedSettings({ bridge: { ...current.bridge,
                    sceneAssets: merged }, readerMode: 'default', readerSettings: current.readerSettings }); }
                catch { return { ok: false, reason: 'save-failed' }; }
                if (!saved || saved.ok === false) return saved || { ok: false, reason: 'save-failed' };
                committedAssets = cloneData(merged);
                settingsState.draft.bridge.sceneAssets = merged;
                return saved;
            };
            let adoptionError = '';
            const result = await handleSettingsAction(`gen-temp-accept:${encodeURIComponent(item.key)}`, {
                state: { activeSettings: settingsState },
                options: { ...options, generatedAssets: service },
                dialogs: { prompt: async () => String(name || item.name || '').trim(),
                    alert: (message) => { adoptionError = String(message || ''); } },
                persistSettingsDraft: save, rerenderSettings: () => ({ ok: true }),
            });
            if (!result?.ok || service.getRecord?.(item.key)?.status !== 'library') {
                const failure = result?.ok === false ? result
                    : { ok: false, reason: 'DNA_ADOPTION_CONFLICT' };
                // 入库核验的报错走 alert 回调；面板入口没有弹窗，必须提示出来，否则看起来像点了没反应。
                writeToastSafe(adoptionError || failure.error || '素材入库失败，原有设定未变动');
                return failure;
            }
            if (activeSettings) rerenderSettings();
            if (state.activeReader) rerenderActiveReader();
            const assets = sceneAssetsForContext(settingsState.draft.bridge.sceneAssets,
                getSillyTavernContext(options.global || globalThis));
            const known = { ...assets.characterDna, ...assets.characters };
            const addedName = resolveCharacterKey(known, assets.characterAliases, name || item.name) || name || item.name;
            writeToastSafe(`已放入角色立绘「${addedName}」`);
            if (withDna) {
                if (!state.activeSettings) openSettings({ tab: 'scene', mode: state.activeReader?.mode || 'pc' });
                await state.activeSettings?.controller?.invoke('open-character-dna');
                const settings = state.activeSettings;
                if (!settings?.asyncState?.advancedOpen?.[`char-dna:${addedName}`]) {
                    await settings?.controller?.invoke(`scene-toggle-dna:${encodeURIComponent(addedName)}`);
                }
            }
            return result;
        }
        if (status === 'library' && item.type === 'background') {
            const added = mutateSceneLibrary((assets) => {
                const bound = bindGeneratedBackground(assets, item, name || item.name);
                if (!bound.ok) return bound;
                assets.scenes = bound.scenes;
                return bound;
            });
            if (!added || added.ok === false) return added || { ok: false, reason: 'save-failed' };
            writeToastSafe(`已放入场景素材「${added.name}」`);
        }
        if (status === 'discarded' && item.profileWrite) await offerProfileRevert(item.profileWrite);
        let updated;
        try { updated = typeof service.setStatus === 'function' ? await service.setStatus(item.key, status) : { ok: false }; }
        catch (error) { updated = { ok: false }; }
        if (!updated || updated.ok === false) {
            return updated || { ok: false, reason: 'generated-asset-status-failed' };
        }
        if (state.activeReader) rerenderActiveReader();
        return { ok: true };
    }

    function openDnaCandidate(characterName, tags) {
        if (!state.activeSettings) openSettings({ page: 'chars', mode: state.activeReader ? state.activeReader.mode : 'pc' });
        if (!state.activeSettings) return { ok: false, reason: 'settings-not-open' };
        openSettingsPage(state.activeSettings, 'chars');
        state.activeSettings.asyncState.dnaCandidate = { name: String(characterName || ''), tags: String(tags || '') };
        return rerenderSettings();
    }

    function syncOptionBubblesAfterRender(current, snapshot) {
        const overlay = current && current.dom && current.dom.overlay;
        if (!overlay || !overlay.querySelector) return;
        const container = overlay.querySelector('#igs-option-bubbles');
        if (!container) return;
        const cfg = getOptionBubbleConfig(snapshot && snapshot.readerSettings);
        if (container.style && typeof container.style.setProperty === 'function') {
            container.style.setProperty('--igs-option-font-size', `${cfg.fontSize}px`);
        }
        // 同页重绘不打断正在挑选的物品；翻页、切楼、换 swipe 或回读旧楼时必须清掉。
        const panelPage = `${snapshot && snapshot.chatId || ''}|${snapshot && snapshot.messageId}|${snapshot && snapshot.swipeId || 0}|${snapshot && snapshot.content && snapshot.content.currentIndex}`;
        const keepItemPanel = cfg.enabled && Number(current.turnOffset) === 0 && isReaderLastPage(snapshot)
            && container.getAttribute('data-igs-panel') === 'item'
            && !container.hasAttribute('hidden') && container.getAttribute('data-igs-panel-page') === panelPage;
        if (keepItemPanel) syncStatusHudOptionSuppression(container, true);
        else hideOptionBubbles(container);
        // 悬浮输入框 + 选项气泡：框先藏着，等选项里点「采取其他行动」才出现；翻离最后一页就收回。
        if (cfg.enabled && !(Number(current.turnOffset) > 0)) overlay.setAttribute('data-igs-options-on', '1');
        else overlay.removeAttribute('data-igs-options-on');
        if ((!isReaderLastPage(snapshot) || Number(current.turnOffset) > 0) && overlay.classList) overlay.classList.remove('igs-free-input');
        // 把对话框实际高度/宽度写入 CSS 变量，供气泡定位在对话框正上方、宽度跟随对话框。
        const dialog = overlay.querySelector('#igs-dialog');
        if (dialog && typeof dialog.getBoundingClientRect === 'function') {
            const rect = dialog.getBoundingClientRect();
            const h = Math.round(rect.height || 0);
            if (h > 0) overlay.style.setProperty('--igs-dialog-h', `${h}px`);
            const w = Math.round(rect.width || 0);
            if (w > 0) overlay.style.setProperty('--igs-dialog-w', `${w}px`);
        }
        const toolbar = overlay.querySelector('#igs-ctrl-bar');
        if (toolbar && typeof toolbar.getBoundingClientRect === 'function') {
            const h = Math.round(toolbar.getBoundingClientRect().height || 0);
            if (h > 0) overlay.style.setProperty('--igs-toolbar-h', `${h}px`);
        }
    }

    function hydrateReaderMount(container, snapshot) {
        // 只在首次挂载时重建 DOM；后续渲染复用已有节点，
        // 避免浏览器对相同 URL 的背景图/立绘重新发起加载请求。
        let overlay = container.querySelector('#igs-overlay');
        if (!overlay) {
            clearChildren(container);
            container.innerHTML = snapshot.html;
            overlay = container.querySelector('#igs-overlay');
            if (!overlay) {
                overlay = buildFallbackReaderOverlay(container.ownerDocument || getRootDocument(options.global));
                if (overlay) container.appendChild(overlay);
            }
            normalizeReaderStableLayers(overlay);
        }
        return {
            overlay,
            dialog: overlay ? overlay.querySelector('#igs-dialog') : null,
            input: overlay ? overlay.querySelector('#igs-input') : null,
            sendButton: overlay ? overlay.querySelector('#igs-send-btn') : null,
            toast: overlay ? overlay.querySelector('#igs-toast') : null,
            clickLayer: overlay ? overlay.querySelector('#igs-click-layer') : null,
            text: overlay ? overlay.querySelector('#igs-text') : null,
            progress: overlay ? overlay.querySelector('#igs-progress') : null,
        };
    }

    function attachBridgeReaderExtras(readerSettings, bridge) {
        // readerSettings 是每次新克隆的快照，按世界观拨掉冲突演出不会写回存档。
        const sceneAssets = bridge.sceneAssets
            ? sceneAssetsForContext(bridge.sceneAssets, getSillyTavernContext(options.global || globalThis))
            : null;
        const worldview = resolveWorldview(sceneAssets);
        setCharacterNameFallback(!sceneAssets || sceneAssets.nameFallback !== false);
        readerSettings.dialogSkin = effectiveDialogSkin(readerSettings.dialogSkin, sceneAssets);
        Object.assign(readerSettings, applyForumFxBlock(applyFxWorldview(readerSettings, worldview, { carryPhone: Boolean(sceneAssets && sceneAssets.carryPhone === true) })));
        // 演出与聊天层据此换皮：_ancientEra 保留给既有古风分支，_worldview 供西幻 / 科幻 / 末日换皮。
        readerSettings._ancientEra = worldview === 'ancient';
        // 随身手机：线上聊天换回手机样式（chat-layer 读这个标记）。
        readerSettings._carryPhone = Boolean(readerSettings.feedFx && readerSettings.feedFx.carryPhone === true);
        readerSettings._worldview = worldview;
        readerSettings._sceneAssets = sceneAssets;
        readerSettings._live2dScope = resolveAssetScope(getSillyTavernContext(options.global || globalThis)).key;
        let live2dStorage;
        try { live2dStorage = (options.global || globalThis).localStorage; } catch { /* 存储不可用时默认关闭绑定 */ }
        readerSettings._live2d = readLive2dConfigShared(live2dStorage, readerSettings._live2dScope);
        // 还没入库的生成立绘的 tag：立绘默认高度据此判断没有 DNA 的角色性别与老人 / 儿童。
        const spriteTagService = options.generatedAssets;
        readerSettings._tempSpriteTags = spriteTagService && typeof spriteTagService.tempSpriteTags === 'function'
            ? spriteTagService.tempSpriteTags() : {};
        readerSettings._sentencePaging = Boolean(bridge.sentencePaging);
        readerSettings._dialogueSentencePaging = Boolean(bridge.dialogueSentencePaging);
        readerSettings._optionBubble = bridge.optionBubble && typeof bridge.optionBubble === 'object' ? bridge.optionBubble : {};
        const bilingualOverride = state.bilingualDisplay;
        readerSettings._bilingualDisplay = bilingualOverride && bilingualOverride.base === normalizeBilingualSettings(readerSettings.bilingual).display ? bilingualOverride.value : '';
        readerSettings._vnTheme = readerSettings.vnTheme || null;
        readerSettings._strictBackgroundMatch = isStrictBackgroundMatch(bridge.autoIllustration);
        readerSettings._cgBackgroundSize = normalizeAutoIllustrationSettings(bridge.autoIllustration).assets.backgroundSize;
        return readerSettings;
    }

    // 翻页重绘只读配置：设置修订号没变就复用上次整理的结果，不再每页深拷贝、整理整份素材库（素材越多翻页越顿）。
    // 宿主不提供修订号时照旧每次重读。
    // 快照只会改顶层字段（如 sceneDialogSkin 换皮），浅拷贝就够；下层对象一律只读。
    function cloneReaderSettingsShallowAssets(readerSettings) {
        return readerSettings && typeof readerSettings === 'object' ? { ...readerSettings } : readerSettings;
    }

    // 对外返回的快照副本：深拷贝但 _sceneAssets（整份素材库，只读）按引用带过去，避免每次随素材库变大而变慢。
    function cloneSnapshotKeepAssets(snapshot) {
        const rs = snapshot && snapshot.readerSettings;
        if (!rs || typeof rs !== 'object' || !('_sceneAssets' in rs)) return cloneData(snapshot);
        const { _sceneAssets: assets, ...rest } = rs;
        const copy = cloneData({ ...snapshot, readerSettings: rest });
        copy.readerSettings._sceneAssets = assets;
        return copy;
    }

    // 返回值里的 snapshot 改惰性：首次访问才深拷并缓存，没人读就零开销（外部拿到的仍是独立副本）。
    function lazySnapshotCopy(snapshot) {
        return { __lazySnapshot: snapshot };
    }

    function withLazySnapshot(result) {
        const source = result.snapshot && result.snapshot.__lazySnapshot;
        let copy;
        let done = false;
        Object.defineProperty(result, 'snapshot', {
            enumerable: true,
            configurable: true,
            get() {
                if (!done) { copy = cloneSnapshotKeepAssets(source); done = true; }
                return copy;
            },
            set(value) { copy = value; done = true; },
        });
        return result;
    }

    function resolveRenderConfig(mode) {
        const revision = typeof options.getSettingsRevision === 'function' ? options.getSettingsRevision() : null;
        if (revision == null) return resolveBridgeConfigSnapshot({ mode });
        if (renderConfigCache && renderConfigCache.revision === revision && renderConfigCache.mode === mode) return renderConfigCache.value;
        const value = resolveBridgeConfigSnapshot({ mode });
        renderConfigCache = { revision, mode, value };
        return value;
    }

    function resolveBridgeConfigSnapshot(optionsForSnapshot = {}) {
        const getter = typeof options.getUnifiedSettings === 'function'
            ? options.getUnifiedSettings
            : () => ({ bridge: {}, readerSettings: {}, readerMode: 'pc', version: options.version || '0.5.4' });
        const snapshot = getter(optionsForSnapshot) || {};
        return normalizeUnifiedSettings(snapshot, optionsForSnapshot.mode);
    }

    // normalizeOptions.mutableSource：入参是设置页里可原地修改的草稿，不能走按引用的整理缓存。
    function normalizeUnifiedSettings(snapshot, preferredMode, normalizeOptions) {
        const bridge = normalizeBridgeConfig(snapshot.bridge);
        const readerMode = normalizeReaderMode(firstDefined(snapshot.readerMode, preferredMode, bridge.openMode), bridge);
        const readerSettings = normalizeOptions && normalizeOptions.mutableSource === true
            ? normalizeReaderSettings(snapshot.readerSettings, bridge.vnTheme)
            : normalizeReaderSettingsCached(snapshot.readerSettings, bridge.vnTheme);

        return {
            version: snapshot.version || options.version || '0.5.4',
            bridge,
            imageApi: bridge.imageApi,
            readerMode,
            readerSettings,
        };
    }

    function writeToast(message, durationMs) {
        const current = state.activeReader;
        if (!current) return;
        const bridge = resolveRenderConfig(current.mode).bridge;
        applyToastToReader(current, bridge.showToasts !== false, message, normalizeSettingsTheme(bridge.settingsTheme), durationMs);
    }

    // 出图结果进生成细线：失败停红线展开原因；成功 / 跳过弹一下小字。关了「显示提示弹窗」时只留失败的红线。
    function imageNotice(level, message) {
        const current = state.activeReader;
        if (!current || !message) return;
        if (level !== 'error' && resolveRenderConfig(current.mode).bridge.showToasts === false) return;
        generationStrip.notice(level, message);
    }

    // 手动出图：点亮生成细线并在线上方弹一下小字，不再盖一个常驻提示。
    function writeGenerating() {
        if (!state.activeReader) return;
        generationStrip.manual('生图中…');
    }

    function buildSpriteEditContext() {
        return {
            writeToast,
            closeSettings,
            resolveUnifiedSettings: (opts) => resolveBridgeConfigSnapshot(opts),
            saveReaderSettingsPatch,
        };
    }

    function saveReaderSettingsPatch(patch) {
        const save = typeof options.saveUnifiedSettings === 'function' ? options.saveUnifiedSettings : null;
        if (!save || !state.activeReader) return { ok: false, reason: 'missing-save-handler' };
        const mode = state.activeReader.mode;
        const unified = resolveBridgeConfigSnapshot({ mode });
        const result = save({ bridge: unified.bridge, readerMode: unified.readerMode, readerSettings: { ...unified.readerSettings, ...patch } });
        if (!result || result.ok === false) return result || { ok: false, reason: 'save-failed' };
        const refreshed = resolveBridgeConfigSnapshot({ mode });
        const readerSettings = normalizeReaderSettingsCached(refreshed.readerSettings, refreshed.bridge.vnTheme);
        attachBridgeReaderExtras(readerSettings, refreshed.bridge);
        state.activeReader.snapshot = buildReaderSnapshot(state.activeReader.payload, mode, readerSettings, state.activeReader.index);
        updateMountedReader(state.activeReader.snapshot);
        return result;
    }
}

function applyToastToReader(current, allowed, message, theme, durationMs, options) {
    if (!current || !message || allowed === false) return;
    clearReaderToast(current);
    current.toastMessage = String(message);
    const toast = current.dom && current.dom.overlay ? current.dom.overlay.querySelector("#igs-toast") : null;
    if (toast) {
        if (theme) toast.setAttribute("data-igs-toast-theme", theme);
        toast.textContent = current.toastMessage;
        toast.style.opacity = "1";
    }
    if (options && options.sticky === true) return;
    const win = current.dom && current.dom.overlay ? getOwnerWindow(current.dom.overlay) : null;
    const setter = win && typeof win.setTimeout === "function" ? win.setTimeout.bind(win) : setTimeout;
    const stay = Number(durationMs) > 0 ? Number(durationMs) : 1800;
    current.toastTimer = setter(() => {
        current.toastMessage = "";
        if (toast) toast.style.opacity = "0";
        current.toastTimer = null;
    }, stay);
}

function clearReaderToast(current) {
    if (!current) return;
    const win = current.dom && current.dom.overlay ? getOwnerWindow(current.dom.overlay) : null;
    const clearer = win && typeof win.clearTimeout === "function" ? win.clearTimeout.bind(win) : clearTimeout;
    if (current.toastTimer) {
        clearer(current.toastTimer);
        current.toastTimer = null;
    }
    current.toastMessage = "";
    const toast = current.dom && current.dom.overlay ? current.dom.overlay.querySelector("#igs-toast") : null;
    if (toast) {
        toast.textContent = "";
        toast.style.opacity = "0";
    }
}

const REGEN_FAILURE_TEXT = Object.freeze({
    'provider-not-enabled': '当前生图来源不支持重画，请在「API配置 › 生图API」选择内置 NAI 或数据库生图并完成配置',
    'invalid-message-id': '找不到当前楼层',
    'regen-failed': '重画请求失败',
    'regen-button-not-found': '当前楼层未找到插图插件的重画按钮；如未安装智绘姬，请在「API配置 › 生图API」改选内置 NAI 或数据库生图',
    'image-poll-timeout': '已触发插图插件重画，但等待超时未获取到新图，请检查插件状态',
});

function describeRegenFailure(reason) {
    const text = String(reason || '').trim();
    if (!text) return '未能获取新图片';
    if (REGEN_FAILURE_TEXT[text]) return REGEN_FAILURE_TEXT[text];
    return /^[a-z0-9-]+$/i.test(text) ? '未能获取新图片，请稍后重试' : text;
}

function resolveReaderActionToast(result, messages) {
    if (!result) return messages.fallback;
    if (result.ok === false) {
        return result.reason || messages.fallback;
    }
    return messages.success;
}

function cloneReaderPayload(payload = {}) {
    const clone = {};
    for (const [key, value] of Object.entries(payload || {})) {
        clone[key] = key === "message" ? (value || null) : cloneData(value);
    }
    return clone;
}

function stripSceneDirectivesInline(rawText) {
    return stripMarkerDirectives(stripIllustrationMarkers(rawText)).trim();
}

// 逐行剥离 [igs-scene:] / [igs-fx:] 标签，丢弃剥离后为空的行，供兜底分段使用。
function stripSceneDirectiveLines(rawText) {
    return stripIllustrationMarkers(rawText).split('\n')
        .map((line) => stripMarkerDirectives(line).trim())
        .filter((line) => line.length > 0 && !isMarkerDirectiveLine(line))
        .join('\n');
}

function resolveBoundSlotImageUrl(imageState, slot) {
    const numericSlot = Number(slot);
    if (!Number.isInteger(numericSlot) || numericSlot < 1) return '';
    const targetIndex = numericSlot - 1;
    const unbound = new Set((Array.isArray(imageState.unboundImages) ? imageState.unboundImages : [])
        .map((image) => String(image && image.url || '').trim())
        .filter(Boolean));
    const sources = [imageState.slots, imageState.images];
    for (const source of sources) {
        if (!Array.isArray(source)) continue;
        const exact = source.find((image) => Number(image && image.slotIndex) === targetIndex);
        const indexed = source[targetIndex];
        for (const image of [exact, indexed]) {
            const url = String(image && image.url || '').trim();
            if (url && !unbound.has(url)) return url;
        }
    }
    return '';
}
