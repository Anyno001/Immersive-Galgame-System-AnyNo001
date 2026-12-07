import { ensureAliases, forumPoFromText } from './forum-reader-model.js';
import { cocAllocCheck, cocOccSkills, cocOccupation, parseCocSheet, rollCocAttributes } from '../../scene/stats/coc-investigator.js';
import { clearNaiQuota, syncNaiQuota, querySettingsNaiQuota, renderNaiQuota } from './settings-nai-quota.js';
import { recoverOperation, createOperationCheckpoint, checkpointService, wakeRecoveringOperations } from '../../storage/automatic-recovery.js';
// 设置器的打开 / 关闭、挂载、事件委托、草稿写入与保存。reader-host 只负责把阅读器侧的依赖交进来。
import { updateCharCounts } from './prompt-entries-fields.js';
import { applyTtsVoiceSearch, restoreTtsVoiceSearch } from './tts-voice-search.js';
import { withCharacterDnaDraftSync } from './settings-external-sprite-dna.js';
import { draftAssetLibrary, effectiveSceneAssets, rememberAssetScope, sceneAssetsForContext } from '../../scene/asset-scope.js';
import { resolveWorldview } from '../../scene/worldview.js';
import { getSillyTavernContext } from '../../host/tavern-helper-adapter.js';
import { placeRowMenu } from './settings-outfit-fields.js';
import { splitMigrationWords } from '../../scene/outfit-migration.js';
import { cgReasonText } from '../../media/cg-library.js';
import { setStagePauseReason } from './stage-pause.js';
import { scheduleFontGuard } from './font-guard.js';
import { fileGeneratedHoldings, normalizeGeneratedLibrary, collectGeneratedImageIds } from '../../scene/asset-match.js';
import { CHARACTER_DNA_EDIT_FIELDS, editCharacterDnaField, resolveCharacterDna } from '../../scene/character-dna.js';
import { editCharacterPreciseRef } from '../../scene/precise-ref.js';
import { loadMatteEditor } from './sprite-matte-editor.js';
import { mountMatteEditor } from './sprite-matte-editor-mount.js';
import { createCanvasImageCodec } from './sprite-matte-editor-view.js';
import { createInpaintTransaction } from '../../generated-images/illustration/inpaint-transaction.js';
import { normalizeAutoIllustrationSettings } from '../../generated-images/illustration/auto-illustration-settings.js';
import { readWindowViewport, resolutionNearCap } from '../../generated-images/illustration/auto-illustration-service.js';
import { mergeLegacyNaiSettings } from '../../generated-images/image-backend.js';
import { getSettingsStyleText } from './settings-style.js';
import { categoryOfPage, currentSettingsPage, defaultPageOfCategory, isSettingsCategory, isSettingsPage, normalizeSettingsPage, openSettingsPage, resolveSettingsPage, resolveSettingsTarget } from './settings-pages.js';
import { recordSettingsRecent, settingsRecentLabel } from './settings-recent.js';
import { migrateTables, MIGRATE_BACKUP_KEY } from '../../data/shujuku/table-migrate.js';
import { downloadStatsTemplate, fetchStatsTemplate, importStatsTemplate, statsTemplateChatDiff, STATS_TEMPLATE_PRESET_NAME } from './stats-template-link.js';
import { FAME_TEMPLATES, FAME_TEMPLATE_GROUPS, fameDraftText, parseFameDraft } from '../../scene/stats/stat-fame.js';
import { fameBarFromForm, fameFormFields, fameFormProblem } from './fame-form.js';
import { createShujukuClient } from '../../data/shujuku/client.js';
import { VN_THEME_PRESETS } from './reader-host-constants.js';
import { cloneData } from './reader-value-utils.js';
import { attachSettingsViewportEvents, clearChildren, detachSettingsViewportEvents, ensureStyleTag, getRootDocument, unmountNode } from './reader-dom-utils.js';
import { getPath, normalizeReaderMode, normalizeSettingsValue, setPath } from './settings-normalize.js';
import { FX_PACKS_ACTIVE, packSwitchPath } from '../../scene/fx-packs.js';
import { handleSettingsAction as runSettingsAction, importCharacterPreciseRefFile, releasedGeneratedImageIds } from './settings-actions.js';
import { ensureModelProfilesLoaded, handleModelProfileAction, isImmediateSavePath, setModelProfileSelection } from './settings-model-profiles.js';
import { handleWorldInfoFilterAction, WORLD_INFO_FILTER_GROUP } from './settings-world-info-filter.js';
import { SETTINGS_NOTICE_MS, beginSettingsProgress, describeSettingsFailure, markSettingsButtonBusy, remountSettingsNotice, remountSettingsProgress, settingsBusyLabel } from './settings-notice.js';
import { createSettingsDialogs } from './settings-dialog.js';
import { captureSettingsFocus, restoreSettingsFocus } from './settings-focus.js';
import { CLASSIC_DIALOG_THEME_DEFAULTS } from './classic-dialog-skin.js';
import { SETTINGS_SEARCH_INDEX, createSettingsSearchIndexBuilder, findSettingNode, renderSettingsSearchResults } from './settings-search.js';
import { tryTogglePopupBridge } from '../../media/popup-bridge-unlock.js';
import { isMatteEntry, isMatteQueryBlocked, isMatteUnlocked, tryToggleMatteUnlock } from '../../media/matte-unlock.js';
import { eventToShortcut } from './reader-shortcuts.js';
import { canMorph, morphChildren } from './settings-dom-morph.js';
import { buildFallbackSettingsOverlay } from './reader-dom-render.js';
import { createSettingsRenderer } from './settings-host-render.js';
import { createImagePromptEditor } from './settings-image-prompt-editor.js';
import { handleImagePromptAction } from './settings-image-prompt-actions.js';
import { describeFailure, imagePromptStatusClass, imagePromptStatusText } from './settings-image-prompt-labels.js';
import { handleArtistLibraryAction, setArtistSelection } from './settings-artist-library.js';
import { preserveConfiguredArtists } from '../../generated-images/artist-library.js';
import { pickImagePromptFile } from './settings-image-prompt-io.js';
import { previewStatusHudAvatarFraming, previewStatusHudPosition } from './status-hud-position-fields.js';
import { formatUpscaleStats } from './upscale-settings-fields.js';
import { listSystemVoices, onSystemVoicesChanged } from './tts.js';
import { BUILD_CUSTOM_OPTION, normalizeBuild, pickSummary, validCustomSkillName } from '../../scene/stats/stat-build.js';
import { BASE_ATTRIBUTES } from '../../scene/stats/stat-state.js';
import { describeCurrencyFailure } from '../../scene/stats/stat-currency.js';
import { getStatusDef } from '../../scene/stats/stat-status-defs.js';
import { refreshStatsWallets } from './stats-hero-card.js';
import { refreshCocAlloc, refreshStatsBuildStatus } from './stats-settings-fields.js';
import { ABILITY_KEYS, ABILITY_LABELS, MANUAL_BUILD, MANUAL_TOTAL } from '../../combat/abilities.js';
import { BATTLE_MODE_PATH, COMBAT_PRESET_PATH, checkCombatExpansionReady, planBattleMode, planCombatPreset } from './combat-settings.js';
import { PLAY_MODE_PAGES, PLAY_MODE_PATH, currentPlayMode, planPlayModeWrites } from './fx-settings-fields.js';
import { ensureEnemyAtlas } from './combat-enemy-atlas.js';
import { probeCombatTableSupport } from '../../data/shujuku/combat-tables.js';
import { getAttachedOrigin, originChatStatus, runAttachedOriginOp } from './origin-attach.js';
import { resolveSecondaryLlm } from '../../scene/mood-classify.js';
import { secondaryLlmText } from '../../host/secondary-llm-result.js';

// 「我对TA」备注最多字数（与存档 sanitizeCatalog 一致）。
const HERO_NOTE_MAX = 40;

// 设置页改角色的某一项时，按这些字段里有没有这个角色名判断它在本卡还是全局。
const ASSET_CHARACTER_FIELDS = ['characters', 'characterOutfits', 'characterDna', 'characterAliases', 'statusAvatars'];
const LAST_SETTINGS_PAGE_KEY = 'igs:settings-last-page:v1';
// 建卡分配的默认值（基础属性 40、默认预选的特有技能）只在规范化时补出，原始草稿里没有。
// 改动前先把规范化结果写回草稿：开关按界面显示值取反，默认选中的技能才能取消，其余技能才能选上。
const STATS_BUILD_PATH = 'bridge.stats.build';
function materializeStatsBuild(draft, path) {
    if (!draft || !String(path).startsWith(`${STATS_BUILD_PATH}.`)) return;
    setPath(draft, STATS_BUILD_PATH, normalizeBuild(getPath(draft, STATS_BUILD_PATH)));
}

export function createSettingsHost(deps) {
    const {
        flushDeferredImageRefresh, normalizeUnifiedSettings, onboarding, openCgGallery, options, pageModal,
        playReaderUiSfx, rerenderActiveReader, resolveBridgeConfigSnapshot, scheduleMoodAutoClassify, sourceCache,
        state, takeReaderStaleBehindSettings, invalidateFloorAssetPlan, openLive2dManager, forumRegistry,
    } = deps;
    const settingsDialogs = createSettingsDialogs({
        getContainer: () => (state.activeSettings && state.activeSettings.dom ? state.activeSettings.dom.root : null),
        global: options.global || globalThis,
    });
    // 快照 → 遮罩内层 HTML；不放进快照字段，免得 getSnapshot/克隆多带一份。
    const settingsShellHtml = new WeakMap();
    const settingsBusyActions = new Set();
    // 手指按着或 ⋯ 菜单开着时不整页重绘：重绘会收掉菜单、换掉按下的按钮，点击落空。
    let settingsPointerDown = false;
    const { buildSettingsSnapshot, renderSettingsBody, renderPageForIndex, renderImageJobLogList, renderLlmCallLogList, buildRegexPreview, settingsLowQuality } = createSettingsRenderer({
        normalizeUnifiedSettings, options, rerenderSettings, settingsShellHtml, state, forumRegistry,
    });

    function settingsInteracting() {
        const root = state.activeSettings && state.activeSettings.dom && state.activeSettings.dom.root;
        if (settingsPointerDown) return true;
        return Boolean(root && typeof root.querySelector === 'function' && root.querySelector('details.igs-add-menu[open]'));
    }

    function rememberSettingsPage(current) {
        try {
            const storage = (options.global || globalThis).localStorage;
            if (!storage || typeof storage.setItem !== 'function') return;
            const page = currentSettingsPage(current);
            storage.setItem(LAST_SETTINGS_PAGE_KEY, JSON.stringify({ tab: categoryOfPage(page), page }));
        } catch (error) {
            try { console.warn('[IGS] 设置页记忆写入失败：', error); } catch { /* 控制台不可用时不影响切页 */ }
        }
    }

    // 上次停留的页面。新格式 { tab, page }；旧格式 { tab, readerSubTab, sceneSubTab, imageSubTab } 走旧 id 映射。
    function readLastSettingsPage() {
        try {
            const storage = (options.global || globalThis).localStorage;
            const stored = storage && storage.getItem(LAST_SETTINGS_PAGE_KEY);
            const parsed = stored ? JSON.parse(stored) : null;
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return '';
            return resolveSettingsPage(parsed);
        } catch { /* 无存储权限或存档损坏时仍可打开设置 */ }
        return '';
    }

    // 显式指定（阅读器工具按钮、引导跳转）始终优先于上次停留的位置；只给了新分类 id 时，上次停在这一类里就回到那一页。
    function explicitSettingsPage(openOptions, lastPage) {
        const raw = openOptions && typeof openOptions === 'object' ? openOptions : {};
        if (isSettingsPage(raw.page)) return normalizeSettingsPage(raw.page);
        const tab = String(raw.tab || '').trim();
        if (!tab) return '';
        const page = resolveSettingsPage(raw);
        if (isSettingsCategory(tab) && lastPage && categoryOfPage(lastPage) === tab && defaultPageOfCategory(tab) === page) return lastPage;
        return page;
    }

    function openSettings(openOptions = {}) {
        const lastPage = readLastSettingsPage();
        const explicit = explicitSettingsPage(openOptions, lastPage);
        if (state.activeSettings) {
            if (explicit) openSettingsPage(state.activeSettings, explicit);
            rememberSettingsPage(state.activeSettings);
            return rerenderSettings();
        }

        const initialSnapshot = resolveBridgeConfigSnapshot({ mode: 'default' });
        // 旧版「其他生图」的 NAI Key 在打开设置时并入统一的 NAI 设置，保存后即完成迁移。
        if (initialSnapshot.bridge) {
            initialSnapshot.bridge.autoIllustration = mergeLegacyNaiSettings(initialSnapshot.bridge.autoIllustration, initialSnapshot.bridge.imageApi);
        }
        const controller = createSettingsController();
        const settingsState = {
            tab: 'dash',
            // 草稿是设置里唯一可原地改的副本：打开时整份拷一次，存储里那份是共享只读的。
            draft: cloneData(initialSnapshot),
            initialOpenMode: initialSnapshot.bridge.openMode,
            asyncState: {},
            recoveryController: new AbortController(),
            committedImageIds: collectGeneratedImageIds(initialSnapshot.bridge && initialSnapshot.bridge.sceneAssets),
            controller,
            dom: null,
        };
        openSettingsPage(settingsState, explicit || lastPage || 'dash');
        state.activeSettings = settingsState;
        const naiDraft = settingsState.draft.bridge.autoIllustration.nai;
        const preserved = preserveConfiguredArtists(naiDraft);
        if (preserved.ok) settingsState.draft.bridge.autoIllustration.nai = preserved.value;
        else settingsState.asyncState.artistLibrary = { status: preserved.reason };
        if (options.presetRegistry) {
            const editor = createImagePromptEditor(options.presetRegistry);
            settingsState.asyncState.imagePromptEditor = editor;
            const initialized = editor.initialize();
            if (!initialized.ok) editor.state.status = `初始化失败：${initialized.reason}`;
        }
        settingsState.dom = mountSettingsDom(controller);
        const eventHost = options.global || doc.defaultView;
        let walletQueued = false;
        const syncWallet = () => {
            if (walletQueued || state.activeSettings !== settingsState) return;
            walletQueued = true;
            queueMicrotask(() => {
                walletQueued = false;
                if (state.activeSettings !== settingsState || settingsState.recoveryController.signal.aborted) return;
                const root = settingsState.dom?.root;
                if (!root?.querySelector('.igs-stats-wallets')) return;
                try { refreshStatsWallets(root, options.statsArchive?.()); } catch { /* 下次状态更新时重读。 */ }
            });
        };
        if (typeof eventHost?.addEventListener === 'function') {
            eventHost.addEventListener('igs:stats-changed', syncWallet);
            settingsState.recoveryController.signal.addEventListener('abort',
                () => eventHost.removeEventListener('igs:stats-changed', syncWallet), { once: true });
        }
        // 浏览器的系统声音是异步加载的：打开时还是空的就等 voiceschanged，到了就刷新设置页，设置关闭时取消。
        if (!listSystemVoices().length) {
            const stop = onSystemVoicesChanged(() => {
                if (state.activeSettings !== settingsState || !listSystemVoices().length) return;
                stop();
                settingsState.stopVoicesWatch = null;
                rerenderSettings();
            });
            settingsState.stopVoicesWatch = stop;
        }
        syncSettingsStagePause();
        playReaderUiSfx('open');
        rememberSettingsPage(settingsState);
        const rendered = rerenderSettings();
        scheduleSearchIndexPrebuild(settingsState);
        return rendered;
    }

    // 设置面板盖住整个舞台（遮罩带全屏模糊），打开期间舞台动画与粒子暂停。
    function syncSettingsStagePause() {
        const overlay = state.activeReader && state.activeReader.dom && state.activeReader.dom.overlay;
        if (overlay) setStagePauseReason(overlay, 'panel:settings', Boolean(state.activeSettings));
    }

    // 写草稿的入口都要调：递增修订号，让设置页缓存的整理结果作废。
    function touchDraft() {
        const current = state.activeSettings;
        if (current) current.draftRevision = (current.draftRevision || 0) + 1;
    }

    function syncOriginWatch(panel) {
        const signal = panel.recoveryController.signal;
        const engine = !signal.aborted && currentSettingsPage(panel) === 'origin' ? getAttachedOrigin()?.engine : null;
        if (panel.originWatch?.engine === engine) return;
        panel.originWatch?.off();
        panel.originWatch = null;
        if (!engine) return;
        const status = () => {
            try { return JSON.stringify(typeof options.originChat === 'function' ? options.originChat() : originChatStatus()); }
            catch { return 'null'; }
        };
        const watch = { engine, signature: status(), pending: false, off: () => {} };
        panel.originWatch = watch;
        const unsubscribe = engine.subscribe(() => {
            if (watch.pending || state.activeSettings !== panel || panel.originWatch !== watch) return;
            watch.pending = true;
            queueMicrotask(() => {
                watch.pending = false;
                if (state.activeSettings !== panel || panel.originWatch !== watch || panel.recoveryController.signal.aborted) return;
                const signature = status();
                if (signature === watch.signature) return;
                watch.signature = signature;
                rerenderSettings({ draftUnchanged: true });
            });
        });
        watch.off = () => {
            unsubscribe();
            signal.removeEventListener('abort', watch.off);
            if (panel.originWatch === watch) panel.originWatch = null;
        };
        signal.addEventListener('abort', watch.off, { once: true });
    }

    // renderOptions.draftUnchanged：只换页、展开折叠这类不碰草稿的重绘，草稿修订号没变就复用上次整理结果。
    function rerenderSettings(renderOptions) {
        if (!state.activeSettings) {
            return { ok: false, reason: 'settings-not-open' };
        }
        syncOriginWatch(state.activeSettings);
        state.activeSettings.reuseNormalized = Boolean(renderOptions && renderOptions.draftUnchanged === true);
        syncNaiQuota(state.activeSettings);
        const snapshot = buildSettingsSnapshot(state.activeSettings);
        state.activeSettings.snapshot = snapshot;
        updateMountedSettings(snapshot);
        if (['source', 'llm', 'origin'].includes(state.activeSettings.asyncState.page)) {
            ensureModelProfilesLoaded(state.activeSettings, { global: options.global || globalThis, onChange: (panel) => { if (state.activeSettings === panel) rerenderSettings(); } });
        }
        if (state.activeSettings.asyncState.page === 'perf-stage' && options.media?.upscaler?.stats && !state.activeSettings.asyncState.upscaleStatsLoading) {
            const panel = state.activeSettings;
            panel.asyncState.upscaleStatsLoading = true;
            void Promise.resolve(options.media.upscaler.stats()).then((stats) => {
                if (state.activeSettings !== panel) return;
                if (panel.asyncState.upscaleStatus) return;
                const statusNode = panel.dom?.root?.querySelector?.('[data-upscale-status]');
                if (statusNode) {
                    const draftModel = panel.draft?.readerSettings?.performance?.upscale?.model;
                    statusNode.textContent = formatUpscaleStats(stats, draftModel);
                }
            }).catch(() => {}).finally(() => {
                panel.asyncState.upscaleStatsLoading = false;
            });
        }
        return {
            ok: true,
            tab: state.activeSettings.tab,
            // draft 已是本次归一化出的新副本，不再整份深拷贝第二遍（每次点按钮、改字段都会走到这里）。
            snapshot: { ...cloneData({ ...snapshot, draft: null }), draft: snapshot.draft },
            domMounted: Boolean(state.activeSettings.dom),
            controller: state.activeSettings.controller,
        };
    }

    // 提示词编辑器自动保存：输入停顿 1.2 秒、失焦、折叠、切换预设、关闭设置时保存一次；只就地更新状态行，不重绘。
    let imagePromptSaveTimer = null;
    function clearImagePromptSaveTimer() {
        if (imagePromptSaveTimer) clearTimeout(imagePromptSaveTimer);
        imagePromptSaveTimer = null;
    }
    function flushImagePromptSave(root) {
        clearImagePromptSaveTimer();
        const panel = state.activeSettings, editor = panel?.asyncState.imagePromptEditor;
        if (!editor || !editor.state.dirty) return;
        editor.autoSave();
        showImagePromptStatus(root || panel.dom?.root, editor);
    }
    function scheduleImagePromptSave(root) {
        clearImagePromptSaveTimer();
        const panel = state.activeSettings;
        imagePromptSaveTimer = setTimeout(() => {
            imagePromptSaveTimer = null;
            if (state.activeSettings === panel) flushImagePromptSave(root);
        }, 1200);
    }
    function showImagePromptStatus(root, editor) {
        const el = root?.querySelector?.('[data-image-prompt-status]');
        if (!el) return;
        el.textContent = imagePromptStatusText(editor.state);
        el.className = `igs-settings-result ${imagePromptStatusClass(editor.state)}`.trim();
    }

    // 关闭设置时：提示词编辑器有未保存修改时先自动保存，再落盘设置。
    function saveSettingsNow(panel, persistOptions = {}) {
        const editor = panel.asyncState.imagePromptEditor;
        clearImagePromptSaveTimer();
        if (editor?.state.dirty) {
            const draftResult = editor.autoSave();
            if (!draftResult.ok) return draftResult;
        }
        return persistSettingsDraft(persistOptions);
    }

    // 后台生图任务读已保存配置：接口地址、密钥、模型等字段改完（change）即落盘，不等关闭设置。
    // 打字途中停顿 800ms 也落盘，不必等失焦；同一面板内只保留最后一次。
    let immediateSaveTimer = null;
    function persistImmediateField(path, { debounce = false } = {}) {
        if (!state.activeSettings || !isImmediateSavePath(path)) return;
        clearTimeout(immediateSaveTimer);
        immediateSaveTimer = null;
        const panel = state.activeSettings;
        const run = () => {
            immediateSaveTimer = null;
            if (state.activeSettings !== panel) return;
            const result = persistSettingsDraft();
            if (result && result.ok === false) reportSettingsFailure(result);
        };
        if (debounce) immediateSaveTimer = setTimeout(run, 800);
        else run();
    }

    function closeSettings() {
        const current = state.activeSettings;
        if (!current) return { ok: true, reason: 'settings-not-open' };
        const saveForClose = () => saveSettingsNow(current, { syncActiveModeFromSettings: current.initialOpenMode !== current.draft.bridge.openMode });
        const saved = saveForClose();
        if (saved.ok === false) {
            if (!current.asyncState.closingRecovery) {
                current.asyncState.closingRecovery = recoverOperation(saveForClose, { signal: current.recoveryController.signal,
                    repeatable: 'save',
                    isActive: () => state.activeSettings === current,
                    global: options.global || globalThis }).then(result => {
                    delete current.asyncState.closingRecovery;
                    if (result?.ok === false || result === false) { reportSettingsFailure(result); return result; }
                    return closeSettings();
                });
            }
            return { ok: true, pending: true, completion: current.asyncState.closingRecovery };
        }
        clearNaiQuota(current);
        cancelSearchIndexPrebuild(current);
        state.live2dEditor?.close(true);
        settingsDialogs.cancel();
        if (current.stopVoicesWatch) current.stopVoicesWatch();
        current.stopVoicesWatch = null;
        current.originWatch?.off();
        current.originWatch = null;
        if (current.dom && typeof current.dom.dispose === 'function') {
            current.dom.dispose();
        }
        unmountNode(current.dom && current.dom.root);
        state.activeSettings = null;
        current.recoveryController.abort();
        settingsPointerDown = false;
        onboarding.onSettingsClosed();
        syncSettingsStagePause();
        scheduleMoodAutoClassify();
        // persistSettingsDraft 已用最新配置同步重绘；消费延迟到图标记即可，避免关页重复构建快照。
        takeReaderStaleBehindSettings();
        playReaderUiSfx('close');
        return { ok: true };
    }

    function getCachedSearchIndex() {
        const cache = state.settingsSearchIndexCache;
        const matteUnlocked = isMatteUnlocked(options.global || globalThis);
        if (cache && cache.matteUnlocked === matteUnlocked) return cache.index;
        return null;
    }

    function storeSearchIndex(panel, index) {
        const matteUnlocked = isMatteUnlocked(options.global || globalThis);
        state.settingsSearchIndexCache = { index, matteUnlocked };
        if (panel) {
            panel.searchIndex = index;
            panel.searchIndexBuilder = null;
        }
        return index;
    }

    function getSearchIndexBuilder(panel) {
        if (!panel.searchIndexBuilder) {
            const cache = panel.normalizedDraftCache;
            const indexDraft = (cache && cache.source === panel.draft && cache.revision === (panel.draftRevision || 0))
                ? cache.value
                : normalizeUnifiedSettings(panel.draft, undefined, { mutableSource: true });
            panel.searchIndexBuilder = createSettingsSearchIndexBuilder((page) => renderPageForIndex(panel, page, indexDraft));
        }
        return panel.searchIndexBuilder;
    }

    // 打开设置后趁空闲分片预建搜索索引，每次只跑 1–2 页，避免阻塞主线程；完成后缓存在 state 上跨开合复用。
    function scheduleSearchIndexPrebuild(panel) {
        if (!panel || state.activeSettings !== panel) return;
        const cached = getCachedSearchIndex();
        if (cached) {
            panel.searchIndex = cached;
            return;
        }
        if (panel.searchIndex || panel.searchIndexIdle) return;
        const host = options.global || globalThis;
        const hasIdle = typeof host.requestIdleCallback === 'function';
        const scheduleNext = (delay) => {
            const run = (deadline) => {
                panel.searchIndexIdle = null;
                if (state.activeSettings !== panel || panel.searchIndex) return;
                const hit = getCachedSearchIndex();
                if (hit) { panel.searchIndex = hit; return; }
                try {
                    const builder = getSearchIndexBuilder(panel);
                    const pagesPerSlice = hasIdle && deadline && typeof deadline.timeRemaining === 'function' && deadline.timeRemaining() >= 12 ? 2 : 1;
                    if (builder.step(pagesPerSlice)) {
                        storeSearchIndex(panel, builder.result);
                        return;
                    }
                } catch (error) {
                    try { console.warn('[IGS] 设置搜索索引构建失败：', error); } catch { /* 控制台不可用时忽略 */ }
                    panel.searchIndexBuilder = null;
                    panel.searchIndex = SETTINGS_SEARCH_INDEX;
                    return;
                }
                scheduleNext(16);
            };
            if (hasIdle) {
                const id = host.requestIdleCallback(run, { timeout: 2000 });
                panel.searchIndexIdle = { cancel: () => { if (typeof host.cancelIdleCallback === 'function') host.cancelIdleCallback(id); } };
            } else {
                const id = setTimeout(run, delay);
                if (id && typeof id.unref === 'function') id.unref();
                panel.searchIndexIdle = { cancel: () => clearTimeout(id) };
            }
        };
        scheduleNext(120);
    }

    function cancelSearchIndexPrebuild(panel) {
        if (!panel) return;
        const idle = panel.searchIndexIdle;
        panel.searchIndexIdle = null;
        if (idle) idle.cancel();
    }

    // 搜索索引：预建完成直接复用 state 缓存；预建途中被搜索触发则只同步补跑剩余页。
    function ensureSearchIndex() {
        const current = state.activeSettings;
        if (!current) return null;
        const matteUnlocked = isMatteUnlocked(options.global || globalThis);
        const cache = state.settingsSearchIndexCache;
        if (cache && cache.matteUnlocked === matteUnlocked) {
            cancelSearchIndexPrebuild(current);
            current.searchIndex = cache.index;
            current.searchIndexBuilder = null;
            return cache.index;
        }
        if (cache && cache.matteUnlocked !== matteUnlocked) {
            state.settingsSearchIndexCache = null;
            current.searchIndex = null;
            current.searchIndexBuilder = null;
        }
        if (!current.searchIndex) {
            cancelSearchIndexPrebuild(current);
            try {
                const builder = getSearchIndexBuilder(current);
                storeSearchIndex(current, builder.finish());
            } catch (error) {
                try { console.warn('[IGS] 设置搜索索引构建失败：', error); } catch { /* 控制台不可用时忽略 */ }
                current.searchIndexBuilder = null;
                current.searchIndex = SETTINGS_SEARCH_INDEX;
            }
        }
        return current.searchIndex;
    }

    function jumpToTarget(rawTarget, entry) {
        const current = state.activeSettings;
        const target = resolveSettingsTarget(rawTarget);
        const asyncState = current.asyncState;
        openSettingsPage(current, target.page);
        asyncState.advancedOpen = { ...(asyncState.advancedOpen || {}) };
        for (const key of target.open) asyncState.advancedOpen[key] = true;
        asyncState.settingsSearch = '';
        rememberSettingsPage(current);
        const result = rerenderSettings({ draftUnchanged: true });
        revealSetting({ ...entry, target });
        return result;
    }

    // open：要自动展开的折叠 key（新手引导用）；不传则不动折叠状态。
    function switchPage(page, open) {
        if (!state.activeSettings) return { ok: false, reason: 'settings-not-open' };
        openSettingsPage(state.activeSettings, page);
        if (Array.isArray(open) && open.length) {
            const asyncState = state.activeSettings.asyncState;
            asyncState.advancedOpen = { ...(asyncState.advancedOpen || {}) };
            for (const key of open) asyncState.advancedOpen[key] = true;
        }
        state.activeSettings.asyncState.wardrobeFocus = '';
        delete state.activeSettings.asyncState.migrateRows;
        rememberSettingsPage(state.activeSettings);
        return rerenderSettings({ draftUnchanged: true });
    }

    function createSettingsController() {
        return {
            getSnapshot() {
                return state.activeSettings ? cloneData(state.activeSettings.snapshot) : null;
            },
            // 点分类：进该分类的默认页；上次停在这一类里就回到那一页。旧的 basic / reader / scene / image 也认。
            switchTab(tab) {
                if (!state.activeSettings) return { ok: false, reason: 'settings-not-open' };
                const page = resolveSettingsPage({ tab });
                const remembered = state.activeSettings.asyncState.pageByCategory && state.activeSettings.asyncState.pageByCategory[String(tab).trim()];
                const keep = isSettingsCategory(tab) && isSettingsPage(remembered) && defaultPageOfCategory(tab) === page;
                const activeModePage = !keep && String(tab).trim() === 'mode'
                    ? PLAY_MODE_PAGES[currentPlayMode(state.activeSettings.draft && state.activeSettings.draft.readerSettings)] || ''
                    : '';
                openSettingsPage(state.activeSettings, keep ? remembered : (activeModePage || page));
                state.activeSettings.asyncState.wardrobeFocus = '';
                rememberSettingsPage(state.activeSettings);
                return rerenderSettings({ draftUnchanged: true });
            },
            switchPage,
            // 旧的子页切换：只作兼容入口，映射到新页面。
            switchImageSubTab(subTab) {
                return switchPage(resolveSettingsPage({ tab: 'image', imageSubTab: subTab }));
            },
            switchReaderSubTab(subTab) {
                return switchPage(resolveSettingsPage({ tab: 'reader', readerSubTab: subTab }));
            },
            switchSceneSubTab(subTab) {
                return switchPage(resolveSettingsPage({ tab: 'scene', sceneSubTab: subTab }));
            },
            // 设置搜索：跳到搜索结果所在页面，并展开所在折叠区。
            goToSetting(id) {
                if (!state.activeSettings) return { ok: false, reason: 'settings-not-open' };
                if (id === 'image-prompt-presets'
                    && state.activeSettings.draft.bridge.imageApi.mode !== 'nai')
                    return { ok: false, reason: 'nai-settings-source-required' };
                const entry = (ensureSearchIndex() || SETTINGS_SEARCH_INDEX).find((item) => item.id === id) || SETTINGS_SEARCH_INDEX.find((item) => item.id === id);
                if (!entry) return { ok: false, reason: 'unknown-setting' };
                return jumpToTarget(entry.target, entry);
            },
            // 搜索索引（手写条目 + 自动索引）；第一次取时才按页面渲染建一次，缓存在本次打开的设置状态上。
            getSearchIndex() {
                return state.activeSettings ? ensureSearchIndex() : null;
            },
            // 仪表盘「最近改过」：回到那一项所在页，找得到折叠位置就一并展开。
            goToPath(path, page) {
                if (!state.activeSettings) return { ok: false, reason: 'settings-not-open' };
                const wanted = String(path || '');
                const hit = (ensureSearchIndex() || []).find((item) => item.target.path === wanted && (!isSettingsPage(page) || item.target.page === page));
                const target = hit ? hit.target : { page: isSettingsPage(page) ? page : 'dash', open: [], path: wanted };
                return jumpToTarget(target, { label: '', target });
            },
            setValue(path, value, editOptions) {
                return updateSettingsValue(path, value, editOptions);
            },
            setArtistSelection(target, id) {
                touchDraft();
                const panel = state.activeSettings;
                if (!panel) return { ok: false, reason: 'settings-not-open' };
                let result = setArtistSelection(panel, target, id);
                if (result.ok) result = persistSettingsDraft();
                if (!result.ok) (panel.asyncState.artistLibrary ||= {}).status = result.reason;
                rerenderSettings();
                return result;
            },
            // render：true 总是重绘；'auto' 只在字段联动影响其他控件时重绘；false 不重绘。
            setImagePromptField(address, value, { render = true } = {}) {
                touchDraft();
                const panel = state.activeSettings, editor = panel?.asyncState.imagePromptEditor;
                if (panel && panel.draft.bridge.imageApi.mode !== 'nai')
                    return { ok: false, reason: 'nai-settings-source-required' };
                if (!editor) return { ok: false, reason: 'prompt-editor-unavailable' };
                const result = editor.edit(address, value);
                editor.state.status = result.ok ? '' : `字段错误：${describeFailure(result)}`;
                if (render === 'auto' ? result.rerender === true : render) rerenderSettings();
                return result;
            },
            toggle(path) {
                touchDraft();
                const draft = state.activeSettings && state.activeSettings.draft;
                materializeStatsBuild(draft, path);
                const current = getPath(draft, path);
                return updateSettingsValue(path, !current);
            },
            async invoke(action) {
                touchDraft();
                let result;
                try {
                    result = await handleSettingsAction(action);
                } catch (error) {
                    result = { ok: false, reason: 'action-threw', thrown: error };
                }
                reportSettingsFailure(result);
                return result;
            },
            close() {
                const result = closeSettings();
                reportSettingsFailure(result);
                return result;
            },
        };
    }

    function updateSettingsValue(path, value, editOptions = {}) {
        if (!state.activeSettings) return { ok: false, reason: 'settings-not-open' };
        touchDraft();
        const draft = state.activeSettings.draft;
        if (/^bridge\.autoIllustration\.nai\.(apiKey|endpoint|transport)$/.test(path)) {
            clearNaiQuota(state.activeSettings);
            const quota = state.activeSettings.dom?.root?.querySelector('[data-nai-quota]');
            if (quota) quota.outerHTML = renderNaiQuota();
        }

        if (path === 'bridge.openMode') {
            const nextMode = normalizeReaderMode(value, draft.bridge);
            setPath(draft, path, nextMode);
            return rerenderSettings();
        }

        // 论坛登记（标题、板块、代号）随聊天存在 chatMetadata，不进设置草稿：虚拟 path 直接写登记。
        const forumField = /^forum\.(title|board|alias|names|add|po|drop)(?:\.(t\d+))?(?:\.(.+))?$/.exec(path);
        if (forumField && forumRegistry) {
            const registry = forumRegistry;
            const data = registry.read();
            const text = String(value == null ? '' : value).trim();
            if (forumField[1] === 'board') {
                registry.commit({ ...data, board: text, manualBoard: Boolean(text) });
                return { ok: true };
            }
            const thread = data.threads.find((t) => t.id === forumField[2]);
            if (!thread) return { ok: true };
            const manual = { ...thread.manual, alias: { ...thread.manual.alias } };
            const next = { ...thread, manual };
            if (forumField[1] === 'alias') {
                const key = decodeURIComponent(forumField[3] || '');
                next.alias = { ...thread.alias };
                if (text) { next.alias[key] = text; manual.alias[key] = true; } else { delete next.alias[key]; delete manual.alias[key]; }
            } else if (forumField[1] === 'drop') {
                const key = decodeURIComponent(forumField[3] || '');
                if (thread.po && thread.po.kind === 'char' && thread.po.key === key) return { ok: true };
                const without = (obj) => { const o = { ...obj }; delete o[key]; return o; };
                next.alias = without(thread.alias);
                next.names = without(thread.names);
                manual.alias = without(manual.alias);
                manual.asked = without(manual.asked);
                registry.commit({ ...data, threads: data.threads.map((t) => (t.id === thread.id ? next : t)) });
                return rerenderSettings();
            } else if (forumField[1] === 'po') {
                const po = forumPoFromText(text);
                if (!po) return { ok: true };
                next.po = po;
                registry.commit({ ...data, threads: data.threads.map((t) => (t.id === thread.id ? next : t)) });
                return rerenderSettings();
            } else if (forumField[1] === 'add') {
                const name = text.slice(0, 24);
                if (!name || next.alias[name]) return { ok: true };
                const made = ensureAliases(next, [name]);
                next.alias = made.thread.alias;
                next.seq = made.thread.seq;
                registry.commit({ ...data, threads: data.threads.map((t) => (t.id === thread.id ? next : t)) });
                return rerenderSettings();
            } else if (forumField[1] === 'names') {
                const key = decodeURIComponent(forumField[3] || '');
                const names = { ...thread.names };
                const list = text.split(/[,，、;；\s]+/).filter(Boolean);
                if (list.length) names[key] = list; else delete names[key];
                next.names = names;
            } else {
                // 手动改的是当前生效的标题：覆盖最后一条（标记为非兜底）；留空则恢复自动。
                manual.title = Boolean(text);
                const titles = thread.titles.filter((t) => !text || t !== thread.titles[thread.titles.length - 1]);
                if (text) titles.push({ from: (thread.titles[thread.titles.length - 1] || { from: 0 }).from, title: text });
                next.titles = titles;
            }
            registry.commit({ ...data, threads: data.threads.map((t) => (t.id === thread.id ? next : t)) });
            return { ok: true };
        }
        // 仪表盘「阅读模式」五选一：虚拟 path，互斥写入四个阅读模式的开关（选 GAL模式 时四个全关）。
        if (path === PLAY_MODE_PATH) {
            for (const [writePath, writeValue] of planPlayModeWrites(value)) setPath(draft, writePath, writeValue);
            return editOptions.liveInput ? { ok: true } : rerenderSettings();
        }
        // 纵向阅读、线上聊天、论坛体、通讯模式四种模式并列互斥：打开一个，自动关掉其余三个。
        const readerModePath = /^readerSettings\.(logReader|chatReader|forumReader|commReader)\.on$/.exec(path);
        if (readerModePath && value === true) {
            for (const name of ['logReader', 'chatReader', 'forumReader', 'commReader']) if (name !== readerModePath[1]) setPath(draft, `readerSettings.${name}.on`, false);
        }

        // 对话框高度下拉里的「自适应 / 固定」：写 dialogAutoHeight，不动高度比例；选具体比例时顺手关掉自适应。
        if (path === 'readerSettings.skinDialogScale' && (value === 'auto' || value === 'fixed')) {
            setPath(draft, 'readerSettings.dialogAutoHeight', value === 'auto');
            return editOptions.liveInput ? { ok: true } : rerenderSettings();
        }
        // 「战斗」页三选一：虚拟 path，拆成 battleFx / combatExpansion 两个字段；选卡牌战斗走同一套开启前检查，不通过则退回原选项。
        if (path === BATTLE_MODE_PATH) {
            const plan = planBattleMode(value, value === 'card' ? checkCombatExpansionReady({
                api: (options.global || globalThis).AutoCardUpdaterAPI || null,
                autoIllustration: draft.bridge && draft.bridge.autoIllustration,
            }) : null);
            for (const [writePath, writeValue] of plan.writes) setPath(draft, writePath, writeValue);
            if (!plan.ok && plan.message) showSettingsNotice(plan.message);
            rerenderSettings();
            return plan.ok ? { ok: true } : { ok: false, reason: plan.reason, missing: plan.missing };
        }
        // 「仅日常挑战」预设：虚拟 path，写对决类型与日常字段的缺省值。
        if (path === COMBAT_PRESET_PATH) {
            const plan = planCombatPreset(value);
            for (const [writePath, writeValue] of plan.writes) setPath(draft, writePath, writeValue);
            rerenderSettings();
            return { ok: plan.ok };
        }
        // 卡牌战斗开启前检查数据库表与副 LLM；通过后数值系统一并打开，战斗开着时数值系统不能单独关。
        if (path === 'readerSettings.combatExpansion.enabled' && value === true) {
            const ready = checkCombatExpansionReady({
                api: (options.global || globalThis).AutoCardUpdaterAPI || null,
                autoIllustration: draft.bridge && draft.bridge.autoIllustration,
            });
            if (!ready.ok) {
                setPath(draft, path, false);
                showSettingsNotice(ready.message);
                return { ok: false, reason: ready.reason, missing: ready.missing };
            }
            setPath(draft, 'bridge.stats.enabled', true);
            setPath(draft, 'readerSettings.statusHud.enabled', true);
            setPath(draft, 'readerSettings.waitStage.games', true);
        }
        if (path === 'bridge.stats.enabled' && value !== true && draft.readerSettings && draft.readerSettings.combatExpansion && draft.readerSettings.combatExpansion.enabled === true) {
            setPath(draft, path, true);
            showSettingsNotice('卡牌战斗开启时数值系统不能单独关闭');
            rerenderSettings();
            return { ok: false, reason: 'stats-combat-locked' };
        }
        if (path === 'bridge.stats.enabled' && value === true) {
            const api = (options.global || globalThis).AutoCardUpdaterAPI || null;
            const support = probeCombatTableSupport(api);
            if (!support.ok) {
                setPath(draft, path, false);
                showSettingsNotice(api ? `酒馆数据库插件不支持数值系统所需的表：缺少 ${support.missing.join('、')}` : '未检测到酒馆数据库插件，无法开启数值系统');
                return { ok: false, reason: support.reason, missing: support.missing };
            }
            // 开启数值系统时同步打开状态栏开关，但不接管控制权，用户后续仍可单独关闭状态栏。
            setPath(draft, 'readerSettings.statusHud.enabled', true);
        }
        materializeStatsBuild(draft, path);
        setPath(draft, path, normalizeSettingsValue(path, value));
        if (path.startsWith('readerSettings.performance.upscale.') && state.activeSettings.asyncState) {
            state.activeSettings.asyncState.upscaleStatus = '';
        }
        if (path === 'readerSettings.skinDialogScale') setPath(draft, 'readerSettings.dialogAutoHeight', false);
        // 题材包总开关打开时，该包全部细项一起开（defaultOn 通用包的细项本来就默认开，不再逐个写脏草稿）；关掉时细项原样保留。
        if (value === true && path.startsWith('readerSettings.')) {
            const pack = FX_PACKS_ACTIVE.find((p) => !p.defaultOn && `readerSettings.${packSwitchPath(p)}` === path);
            if (pack) for (const kind of pack.kinds) setPath(draft, `readerSettings.dailyFx.${kind}`, true);
        }
        // 台词朗读与角色语气音二选一：打开一个就关掉另一个。
        if (value === true && (path === 'readerSettings.tts.enabled' || path === 'readerSettings.voiceBark.enabled')) {
            setPath(draft, path === 'readerSettings.tts.enabled' ? 'readerSettings.voiceBark.enabled' : 'readerSettings.tts.enabled', false);
        }
        // 主界面选的皮肤记在角色卡上、会盖过全局；用户在这里亲手换风格时以此为准，清掉卡上那份。
        if (path === 'readerSettings.dialogSkin' && state.activeSettings.asyncState && state.activeSettings.asyncState.assetScopeKey) {
            delete draftAssetLibrary(state.activeSettings).dialogSkin;
        }
        const themeKey = path.startsWith('readerSettings.classicVnTheme.') ? 'classicVnTheme' : 'vnTheme';
        const themeRoot = `readerSettings.${themeKey}`;
        if (path === `${themeRoot}.preset` && value === 'custom') {
            const currentTheme = draft.readerSettings[themeKey] || {};
            const prevName = currentTheme._prevPreset || 'genshin';
            const source = themeKey === 'classicVnTheme'
                ? CLASSIC_DIALOG_THEME_DEFAULTS
                : (VN_THEME_PRESETS[prevName] || VN_THEME_PRESETS.genshin);
            const fields = ['nameAlign', 'textAlign', 'narrationAlign', 'thoughtAlign', 'dividerSymbol', 'nameFont', 'textFont', 'thoughtFont', 'narrationFont', 'nameColor', 'textColor', 'thoughtColor', 'narrationColor', 'dividerColor'];
            for (const f of fields) {
                setPath(draft, `${themeRoot}.${f}`, source[f]);
            }
        }
        if (path === `${themeRoot}.preset` && value !== 'custom') {
            setPath(draft, `${themeRoot}._prevPreset`, value);
        }
        if (path.startsWith(`${themeRoot}.`) && path !== `${themeRoot}.preset` && path !== `${themeRoot}._prevPreset`) {
            setPath(draft, `${themeRoot}.preset`, 'custom');
        }
        if (editOptions.liveInput) {
            // getSnapshot() clones before exposing this value; do not deep-copy the entire
            // asset library for every keystroke (including long prompts and API keys).
            state.activeSettings.snapshot.draft = draft;
            // 建卡分配数字框：剩余点数与「按分配启用」就地刷新，不整页重绘。
            if (path.startsWith(`${STATS_BUILD_PATH}.`)) refreshStatsBuildStatus(state.activeSettings.dom && state.activeSettings.dom.root, getPath(draft, STATS_BUILD_PATH));
            return { ok: true };
        }
        if (path === 'bridge.sceneAssets.moodAutoClassify' && value === true) scheduleMoodAutoClassify();
        return rerenderSettings();
    }

    function persistSettingsDraft(optionsForPersist = {}) {
        if (!state.activeSettings) return { ok: false, reason: 'settings-not-open' };
        const draft = state.activeSettings.draft;
        const save = typeof options.saveUnifiedSettings === 'function'
            ? options.saveUnifiedSettings
            : null;
        if (!save) return { ok: false, reason: 'missing-save-handler' };

        if (draft.bridge && draft.bridge.sceneAssets) fileGeneratedHoldings(draft.bridge.sceneAssets);
        // The next settings open trims and validates asset templates. Persist the same
        // canonical values now, otherwise an unchanged second close rewrites the bridge.
        // Keep the draft intact on failure and avoid copying the large sceneAssets tree.
        const auto = draft.bridge && draft.bridge.autoIllustration;
        const bridgeToSave = auto && auto.assets && auto.assets.templates
            ? { ...draft.bridge, autoIllustration: {
                ...auto, assets: { ...auto.assets, templates: normalizeAutoIllustrationSettings(auto).assets.templates },
            } }
            : draft.bridge;
        let result;
        try {
            result = save({
                bridge: bridgeToSave,
                readerMode: 'default',
                readerSettings: draft.readerSettings,
            });
        } catch (error) {
            return { ok: false, reason: 'save-failed', saveError: error };
        }
        if (!result || result.ok === false) {
            return {
                ok: false,
                reason: 'save-failed',
                saveError: result && (result.message || result.reason),
                ...(result && result.rollbackFailed ? { rollbackFailed: true } : {}),
            };
        }

        const snapshot = resolveBridgeConfigSnapshot({ mode: 'default' });
        const savedAssets = snapshot.bridge && snapshot.bridge.sceneAssets;
        const previousIds = state.activeSettings.committedImageIds || [];
        const savedIds = collectGeneratedImageIds(savedAssets);
        state.activeSettings.committedImageIds = savedIds;
        const released = releasedGeneratedImageIds(previousIds, savedAssets, (options.global || globalThis).localStorage, savedIds);
        const imageService = options.generatedAssets;
        if (released.length && imageService && typeof imageService.deleteImages === 'function') {
            const reportDeleteFailure = () => {
                const message = '配置已保存，但部分图片未能从本机清除。';
                if (state.activeSettings) settingsDialogs.alert(message);
                else pageModal.alert(message);
            };
            Promise.resolve().then(() => imageService.deleteImages(released)).then((result) => {
                if (result === false || (result && result.ok === false)) reportDeleteFailure();
            }).catch(reportDeleteFailure);
        }
        // 草稿不重拷：存储那份是从草稿深拷出来的，两边不共享；草稿继续作为设置里唯一可原地改的副本。
        if (state.activeReader) {
            const current = state.activeReader.payload;
            const filterChanged = JSON.stringify(current.sourceFilter) !== JSON.stringify(snapshot.bridge.sourceFilter);
            const formatChanged = JSON.stringify(current.virtualRegex) !== JSON.stringify(snapshot.bridge.virtualRegex);
            const pagingChanged = snapshot.bridge.sentencePaging !== state.activeReader.snapshot?.readerSettings?._sentencePaging
                || snapshot.bridge.dialogueSentencePaging !== state.activeReader.snapshot?.readerSettings?._dialogueSentencePaging;
            if (filterChanged || formatChanged || pagingChanged) {
                current.sourceFilter = cloneData(snapshot.bridge.sourceFilter);
                current.virtualRegex = cloneData(snapshot.bridge.virtualRegex);
                // These values were produced with the old rules; the reader must reparse its message.
                current.textSegments = null;
                current.segmentImageSlots = null;
                current.sceneDirectives = null;
                current.formattedText = '';
                sourceCache.invalidate();
            }
        }
        if (optionsForPersist.spriteAssetChanged === true) invalidateFloorAssetPlan?.();
        rerenderActiveReader({
            syncModeFromSettings: optionsForPersist.syncActiveModeFromSettings === true,
        });
        return result;
    }

    // 「按剧情拟写」：取最近正文拼好的请求，调副模型一次，结果只填进输入框草稿，保存才写进存档。
    async function draftHeroNote(op, name) {
        if (typeof options.requestSecondaryText !== 'function') return { ok: false, reason: 'stats-no-model' };
        const req = await op('relation', 'note-prompt', name, {});
        if (!req || !req.ok) return req || { ok: false };
        const panel = state.activeSettings;
        const busy = typeof settingsDialogs.busy === 'function' ? settingsDialogs.busy('正在拟写…') : null;
        let text = '';
        try {
            const raw = await options.requestSecondaryText({ system: req.system, user: req.user }, resolveSecondaryLlm(panel && panel.draft && panel.draft.bridge && panel.draft.bridge.autoIllustration));
            text = secondaryLlmText(raw).replace(/\s+/g, ' ').trim().replace(/^[「“"']+|[」”"']+$/g, '').slice(0, HERO_NOTE_MAX);
        } catch (error) {
            return { ok: false, reason: 'stats-note-failed' };
        } finally { if (busy) busy.close(); }
        if (!text) return { ok: false, reason: 'stats-note-failed' };
        if (state.activeSettings !== panel) return { ok: false, reason: 'settings-closed' };
        const drafts = panel.asyncState.statsNoteDrafts || (panel.asyncState.statsNoteDrafts = Object.create(null));
        drafts[name] = text;
        return { ok: true };
    }

    // 「按剧情估算」：副模型读最近正文给出主角侧各项，结果只用来预填数字框，确认后才写入。
    async function estimateHeroDims(op, name, dims) {
        if (typeof options.requestSecondaryText !== 'function') return { ok: false, reason: 'stats-no-model' };
        const req = await op('relation', 'hero-prompt', name, {});
        if (!req || !req.ok) return req || { ok: false };
        const panel = state.activeSettings;
        const busy = typeof settingsDialogs.busy === 'function' ? settingsDialogs.busy('正在估算…') : null;
        let text = '';
        try {
            text = secondaryLlmText(await options.requestSecondaryText({ system: req.system, user: req.user }, resolveSecondaryLlm(panel && panel.draft && panel.draft.bridge && panel.draft.bridge.autoIllustration)));
        } catch (error) {
            return { ok: false, reason: 'stats-estimate-failed' };
        } finally { if (busy) busy.close(); }
        const values = {};
        for (const key of dims) {
            const hit = new RegExp(`${key}\\s*[=:：]\\s*(-?\\d+)`).exec(text);
            if (hit) values[key] = Math.max(key === '欲望' || key === '芥蒂' ? 0 : -100, Math.min(100, Number(hit[1])));
        }
        if (!Object.keys(values).length) return { ok: false, reason: 'stats-estimate-failed' };
        if (state.activeSettings !== panel) return { ok: false, reason: 'settings-closed' };
        return { ok: true, values };
    }

    // CoC 调查员档界面动作。草稿记在 asyncState.cocDraft（choose / roll / alloc 三步），保存走 options.statsCoc。
    async function runCocAction(kind) {
        const panel = state.activeSettings;
        const coc = typeof options.statsCoc === 'function' ? options.statsCoc : null;
        if (!panel || !coc) return { ok: false, reason: 'stats-runtime-missing' };
        const as = panel.asyncState;
        const redraw = () => { if (state.activeSettings === panel) rerenderSettings(); };
        const reasonText = (reason) => ({ ruleset: '数值规则不是 CoC 第七版。', invalid: '车卡数据不完整，请检查八项属性。', 'request-stale': '聊天已切换或数值存档尚未载入，请回到该聊天后重试。', 'stats-attribute-conflict': '属性正被其他操作修改。', 'no-sheet': '尚未建立调查员档。', 'stats-runtime-missing': '数值系统尚未就绪。', 'no-model': '请先在「API配置 › 备用模型」配置好备用模型。', 'stats-inactive': '本聊天的数值系统尚未启用。', busy: '另一项调查员档任务正在进行，结束后再试。' })[reason] || `原因：${reason || '未知'}`;
        const save = async (job) => {
            as.cocSaving = true; as.cocError = ''; as.cocNotice = '';
            redraw();
            let res;
            try { res = await job(); } catch (error) { res = { ok: false, reason: String((error && error.message) || error) }; }
            as.cocSaving = false;
            if (res && res.ok) {
                delete as.cocDraft;
            } else as.cocError = reasonText(res && res.reason);
            redraw();
            return res || { ok: false };
        };
        if (kind.startsWith('mode:')) {
            const res = coc('setMode', kind.slice(5));
            as.cocError = res && res.ok ? '' : reasonText(res && res.reason);
            redraw();
            return res || { ok: false };
        }
        if (kind === 'redo') { as.cocDraft = { stage: 'choose' }; as.cocError = ''; as.cocNotice = ''; redraw(); return { ok: true }; }
        if (kind === 'cancel') { delete as.cocDraft; as.cocError = ''; as.cocNotice = ''; redraw(); return { ok: true }; }
        if (kind === 'roll') {
            const rolled = rollCocAttributes();
            as.cocDraft = { ...(as.cocDraft || {}), stage: 'roll', attrs: rolled.attrs, luck: rolled.luck };
            as.cocError = ''; redraw();
            return { ok: true };
        }
        if (kind === 'alloc') {
            const d = as.cocDraft;
            if (!d || !d.attrs) return { ok: false };
            as.cocDraft = { occupation: '', occId: '', occPicks: [], occFormula: 'edu4', occPoints: 0, alloc: {}, ...d, stage: 'alloc' };
            redraw();
            return { ok: true };
        }
        if (kind === 'clear') {
            if (!await settingsDialogs.confirm('清除调查员档？属性、技能分配都会删除，并回到日常模式。', { okLabel: '清除' })) return { ok: true, cancelled: true };
            return save(() => coc('clear'));
        }
        if (kind === 'apply') {
            const d = as.cocDraft;
            if (!d || d.stage !== 'alloc') return { ok: false };
            if (!cocAllocCheck(d).ok) return { ok: false, reason: 'stats-coc-alloc-invalid' };
            return save(() => coc('apply', { v: 1, attrs: d.attrs, luck: d.luck, occupation: d.occupation, occId: d.occId, occPicks: d.occPicks, occFormula: d.occFormula, occPoints: d.occPoints, alloc: d.alloc, san: d.attrs.意志, source: 'roll', at: Date.now() }));
        }
        // 粘贴车卡：解析、第六版换算、预览确认；返回档或 null（取消）。主角与 NPC 共用。
        const pasteSheet = async (who) => {
            const text = await settingsDialogs.edit(who ? `粘贴${who}的车卡文本（骰娘 .st 格式或属性列表）：` : '粘贴车卡文本（骰娘 .st 格式或属性列表）：', '', { okLabel: '解析' });
            if (text == null || !String(text).trim()) return null;
            const p = parseCocSheet(text);
            const list = (obj) => Object.entries(obj).map(([k, v]) => `${k}${v}`).join('，');
            let attrs = p.attrs; let luck = p.luck;
            const preview = () => `属性：${list(attrs) || '无'}\n幸运：${luck ?? '未给出（按 50）'}\n理智：${p.san ?? '未给出（按意志）'}\n技能（${Object.keys(p.skills).length} 项）：${list(p.skills) || '无'}\n认不出的片段：${p.unknown.length ? p.unknown.join('、') : '无'}`;
            if (p.missing.length) { await settingsDialogs.alert(`${preview()}\n缺少属性：${p.missing.join('、')}，补全后才能应用。`); return null; }
            if (p.legacy6) {
                if (!await settingsDialogs.confirm('可能是第六版车卡（属性 3–18），是否按×5换算为 1–99？选「取消」则不应用。', { okLabel: '按×5换算' })) return null;
                attrs = Object.fromEntries(Object.entries(attrs).map(([k, v]) => [k, Math.min(99, v * 5)]));
                if (luck != null && luck <= 18) luck *= 5;
            }
            if (!await settingsDialogs.confirm(preview(), { okLabel: '应用' })) return null;
            return { v: 1, attrs, luck: luck ?? 50, occupation: '', occFormula: 'edu4', occPoints: 0, totals: p.skills, san: p.san ?? attrs.意志, source: 'paste', at: Date.now() };
        };
        if (kind === 'paste') {
            const sheet = await pasteSheet('');
            return sheet ? save(() => coc('apply', sheet)) : { ok: true, cancelled: true };
        }
        if (kind.startsWith('npc-')) {
            const [op, enc = ''] = kind.slice(4).split(':');
            const name = enc ? decodeURIComponent(enc) : '';
            if (op === 'paste') {
                const sheet = await pasteSheet(`「${name}」`);
                return sheet ? save(() => coc('npcApply', { name, sheet })) : { ok: true, cancelled: true };
            }
            if (op === 'clear') {
                if (!await settingsDialogs.confirm(`清除「${name}」的调查员档？清除后检定改按日常数值临时换算。`, { okLabel: '清除' })) return { ok: true, cancelled: true };
                return save(() => coc('npcClear', name));
            }
            if (op === 'gen' || op === 'gen-all') {
                const res = await save(() => coc('npcGenerate', op === 'gen' ? [name] : null));
                if (res && res.ok && !(res.created || []).length) { as.cocNotice = (res.skipped || []).length ? '模型没有给出可用的调查员档。' : '没有需要生成的角色。'; redraw(); }
                return res;
            }
            return { ok: false, reason: 'stats-coc-unknown' };
        }
        return { ok: false, reason: 'stats-coc-unknown' };
    }

    async function runStatsOp(spec) {
        const op = typeof options.statsOp === 'function' ? options.statsOp : null;
        if (!op) return { ok: false, reason: 'stats-runtime-missing' };
        const [kind, raw = ''] = spec.split(/:(.*)/s);
        const panel = state.activeSettings;
        // hero-set 的参数是「编码后的技能名|数值」，数值为空表示清除手改。
        // relation-set 的参数是「编码后的角色名|好感,信任,了解[,欲望]」（当前值，用来预填数字框）。
        // skill-attr 的参数是「编码后的技能名|属性」（来自剧情技能的属性下拉）。
        const [namePart, valuePart = '', oldPart = ''] = kind === 'hero-slot' || kind === 'hero-set' || kind === 'money-set' || kind === 'address-set' || kind === 'relation-set' || kind === 'hero-dims' || kind === 'hero-estimate' || kind === 'relation-forced' || kind === 'trait' || kind === 'trait-id' || kind === 'trait-note' || kind === 'skill-attr' || kind === 'skill-tier' || kind.startsWith('status-') || kind.startsWith('cycle-') ? raw.split('|') : [raw];
        const name = namePart ? decodeURIComponent(namePart) : '';
        let result;
        try {
            // 「补全角色数值」：依次为缺角色卡的角色生成角色卡、补剧情新技能（全员含主角）、CoC 下按人设分配主角核心技能。
            // 原「为缺数值的角色生成」「补全新技能」与「我的角色」里的「按人设分配技能」并入这里；任一步失败报第一个失败原因，其余照做。
            if (kind === 'fill-all') {
                const steps = [await op('generate')];
                steps.push(await op('backfill'));
                const assign = await op('hero', 'assign', '', {});
                if (assign && assign.reason === 'needs-confirm') {
                    if (await settingsDialogs.confirm('其他角色已补全。主角技能已分配过，重新分配会覆盖已分配与手改的技能值，是否覆盖？')) steps.push(await op('hero', 'assign', '', { overwrite: true }));
                }
                else if (!(assign && assign.reason === 'stats-hero-skills-coc-only')) steps.push(assign);
                result = steps.find((r) => r && r.ok === false) || { ok: true };
            }
            else if (kind === 'generate' || kind === 'backfill' || kind === 'backup') {
                result = await op(kind);
                if (kind === 'generate' && result && result.ok && result.skipped && typeof settingsDialogs.alert === 'function') await settingsDialogs.alert('没有缺数值的角色。');
            }
            else if (kind === 'relation-import') {
                result = await op('relation', 'import-table', '', {});
                if (result && result.ok && typeof settingsDialogs.alert === 'function') await settingsDialogs.alert(`已导入：${result.imported.join('、')}`);
            }
            else if (kind === 'sheet-new') result = await op('generate', name);
            else if (kind === 'relation-forced') result = await op('relation', 'forced', name, { forced: valuePart === '1' });
            else if (kind === 'trait') result = await op('relation', 'trait', name, { key: valuePart, on: oldPart === '1' });
            else if (kind === 'trait-id') result = await op('relation', 'trait-id', name, { id: decodeURIComponent(valuePart), on: oldPart === '1' });
            else if (kind === 'status-pick' || kind === 'status-days') {
                // 挂上状态与改天数：持续类状态询问天数，留空沿用默认；取消则不改。
                const key = decodeURIComponent(valuePart);
                const def = getStatusDef(key);
                const timed = kind === 'status-days' || (def && (def.kind === 'timer' || def.kind === 'cycle'));
                let days;
                let cancelled = false;
                if (timed) {
                    const raw = await settingsDialogs.prompt(kind === 'status-days' ? `「${key}」从今天起还剩几天：` : `「${key}」持续几天（留空为默认）：`, '');
                    if (raw == null) cancelled = true;
                    else if (String(raw).trim()) days = Number(raw);
                }
                if (cancelled || (kind === 'status-days' && !(days >= 1))) result = { ok: true, cancelled: true };
                else result = await op('relation', kind === 'status-pick' ? 'status-add' : 'status-days', name, { key, days });
            }
            else if (kind === 'status-drop') result = await op('relation', 'status-drop', name, { key: decodeURIComponent(valuePart) });
            else if (kind === 'status-inject') result = await op('relation', 'status-inject', name, { key: decodeURIComponent(valuePart), on: oldPart === '1' });
            else if (kind === 'cycle-start') result = await op('relation', 'cycle-start', name, { key: decodeURIComponent(valuePart) });
            else if (kind === 'cycle-set') {
                const [period, length, last] = oldPart.split(',').map(Number);
                result = await op('relation', 'cycle-set', name, { key: decodeURIComponent(valuePart), period, length, last });
            }
            else if (kind === 'set-worlds') result = await op('relation', 'set-worlds', '', { worlds: raw ? raw.split(',').map(decodeURIComponent) : [] });
            else if (kind === 'trait-note') result = await op('relation', 'trait-note', name, { text: decodeURIComponent(valuePart) });
            else if (kind === 'fame-add' || kind === 'fame-edit') {
                // 开条或改条：模板、一句话补全、已有条各自生成草稿文本，用户确认可改后再写入。
                let draft = null;
                const editing = kind === 'fame-edit';
                // 新建时参数是归属角色名（从角色卡里点进来），空为主角。
                const presetOwner = editing ? '' : name;
                if (editing) { const got = await op('relation', 'fame-draft', name, {}); draft = got && got.ok ? got.draft : null; }
                else {
                    const way = await settingsDialogs.choose('选择创建声望的方式：', [{ value: 'template', label: '模板', note: '按世界观分组，一键填好' }, { value: 'sentence', label: '一句话', note: '由备用模型补全' }], 'template');
                    if (way === 'template') {
                        const group = await settingsDialogs.choose('选择世界观分组：', FAME_TEMPLATE_GROUPS.map((value) => ({ value, label: value })), FAME_TEMPLATE_GROUPS[0], { dropdown: true });
                        const list = FAME_TEMPLATES.filter((t) => t.group === group);
                        const picked = list.length ? await settingsDialogs.choose('选择模板：', list.map((t) => ({ value: t.name, label: t.name, note: `${t.cls} · ${t.zero}到${t.full}` })), list[0].name, { dropdown: true }) : null;
                        if (picked && list.some((t) => t.name === picked)) { const got = await op('relation', 'fame-draft', '', { template: picked, owner: presetOwner }); draft = got && got.ok ? got.draft : null; }
                    } else if (way === 'sentence') {
                        const sentence = await settingsDialogs.prompt(presetOwner ? `用一句话描述「${presetOwner}」的这条声望，如「${presetOwner}在陈塘关百姓中的声望」：` : '用一句话描述这条声望，如「哪吒在陈塘关百姓中的声望」：', '');
                        if (sentence != null && String(sentence).trim()) {
                            const busy = typeof settingsDialogs.busy === 'function' ? settingsDialogs.busy('正在补全…') : null;
                            let got;
                            try { got = await op('relation', 'fame-fill', '', { sentence: String(sentence).trim() }); } finally { if (busy) busy.close(); }
                            if (got && got.ok) draft = got.draft;
                            else result = got || { ok: false };
                        }
                    }
                }
                if (result) { /* 补全失败，沿用其原因提示 */ }
                else if (typeof draft !== 'string') result = { ok: true, cancelled: true };
                else {
                    const parsed = parseFameDraft(draft);
                    const context = await op('relation', 'fame-context', '', {});
                    if (!parsed.ok) result = { ok: false, reason: 'stats-fame-draft', field: parsed.field };
                    else {
                        const values = await settingsDialogs.form(editing ? `修改声望「${name}」` : '确认这条声望的设定，可直接修改', fameFormFields(parsed.bar, { editing, presetOwner, people: context && context.people }), {
                            okLabel: editing ? '保存' : '建立',
                            advancedLabel: '各档描写与满值/归零触发事项（留空则按上面的设定自动生成）',
                            validate: (v) => fameFormProblem(v, editing ? [] : (context && context.names) || []),
                        });
                        result = values == null ? { ok: true, cancelled: true } : await op('relation', 'fame-add', '', { draft: fameDraftText(fameBarFromForm(values)), replace: editing ? name : '' });
                    }
                }
            }
            else if (kind === 'fame-remove') {
                result = await settingsDialogs.confirm(`关闭声望「${name}」？关闭后不再写入提示词，也不再结算；再次开启同名声望时沿用原有数值。`) ? await op('relation', 'fame-remove', name) : { ok: true, cancelled: true };
            }
            else if (kind === 'aptitude') {
                // 参数为「编码后的角色名:档」，主角为「主角」。
                const [who, level = ''] = raw.split(':');
                result = await op('relation', 'aptitude', decodeURIComponent(who), { level: decodeURIComponent(level) });
            }
            else if (kind === 'note-save') {
                const drafts = state.activeSettings && state.activeSettings.asyncState.statsNoteDrafts;
                result = drafts && typeof drafts[name] === 'string' ? await op('relation', 'note', name, { text: drafts[name] }) : { ok: true, cancelled: true };
                if (result && result.ok && drafts) delete drafts[name];
            }
            else if (kind === 'note-draft') result = await draftHeroNote(op, name);
            else if (kind === 'currency-retry') result = await op('currency', 'retry');
            else if (kind === 'currency-cancel') result = await op('currency', 'cancel');
            else if (kind === 'currency-restart') result = await op('currency', 'restart');
            else if (kind === 'hero-set') result = await op('hero', 'set', name, { value: valuePart });
            else if (kind === 'skill-tier') result = valuePart ? await op('hero', 'edit', name, { tier: valuePart }) : { ok: true, cancelled: true };
            else if (kind === 'hero-slot') {
                // 3+5 换格：valuePart 为新技能，oldPart 为原占格技能；原格有技能时先确认一次，选「自定义…」时再问名字与所属属性。
                let skill = valuePart ? decodeURIComponent(valuePart) : '';
                const old = oldPart ? decodeURIComponent(oldPart) : '';
                let attribute;
                // 自定义技能（新填的或建卡里已有的）只认同名，不按别名并进内置技能。
                const draftCustom = normalizeBuild(getPath(state.activeSettings && state.activeSettings.draft, STATS_BUILD_PATH)).custom;
                let custom = draftCustom.includes(skill);
                if (!skill) result = { ok: true, cancelled: true };
                else {
                    if (skill === BUILD_CUSTOM_OPTION) {
                        custom = true;
                        const raw = await settingsDialogs.prompt(`自定义技能名（1–8 字，不含数字和符号）：`, '');
                        skill = validCustomSkillName(raw == null ? '' : raw) || '';
                        if (!skill) result = raw == null || !String(raw).trim() ? { ok: true, cancelled: true } : { ok: false, reason: 'stats-build-skill-invalid' };
                    }
                    if (skill) {
                        const sure = !old || await settingsDialogs.confirm(`将「${name.startsWith('strong') ? '擅长' : '比较擅长'}${'一二三四五'[Number(name.replace(/[^0-9]/g, '')) - 1] || ''}」由「${old}」换成「${skill}」？「${old}」会回到未学，「${skill}」按该格起步值重新计算。`);
                        if (!sure) result = { ok: true, cancelled: true };
                        else {
                            result = await op('hero', 'slot', name, { skill, attribute, custom });
                            if (result && result.reason === 'stats-slot-needs-attribute') {
                                attribute = await settingsDialogs.choose(`「${skill}」所属的属性：`, BASE_ATTRIBUTES.map((value) => ({ value, label: value })), BASE_ATTRIBUTES[1], { dropdown: true });
                                result = BASE_ATTRIBUTES.includes(attribute) ? await op('hero', 'slot', name, { skill, attribute, custom }) : { ok: true, cancelled: true };
                            }
                        }
                    }
                }
            }
            else if (kind === 'hero-pick-open') {
                result = await op('hero', 'pick-open', '', {});
            }
            else if (kind === 'hero-pick') {
                // 选擅长技能：读设置草稿里的 8 格（与建卡同一份），确定后写进本聊天。
                const draftBuild = state.activeSettings && state.activeSettings.draft && state.activeSettings.draft.bridge && state.activeSettings.draft.bridge.stats && state.activeSettings.draft.bridge.stats.build;
                const picked = pickSummary(draftBuild);
                result = picked.ok ? await op('hero', 'pick', '', { skills: picked.skills, attributes: picked.attributes, slots: picked.slots }) : { ok: false, reason: picked.errors[0] };
            }
            else if (kind === 'hero-attrs') {
                // 修改属性：六维底数 3–18、合计不超过 72；剧情与升级加的点另算，不受这个上限。
                const read = await op('hero', 'attrs', '', {});
                const attrs = read && read.attrs;
                if (!attrs) result = { ok: false, reason: 'combat-attribute-table-missing' };
                else {
                    const draft = panel.asyncState.heroAttributeDraft;
                    const initial = draft?.chatId === attrs.chatId && draft.ownerGeneration === attrs.ownerGeneration ? draft.scores : attrs.base;
                    const values = await settingsDialogs.numbers(`修改属性（常规单项 ${MANUAL_BUILD.min}–${MANUAL_BUILD.max}，合计 ≤ ${MANUAL_TOTAL}；超限时可选择解除上限）`, ABILITY_KEYS.map((key) => ({ key, label: ABILITY_LABELS[key], value: initial[key], min: 1, max: 9999 })), { okLabel: '保存', total: { max: MANUAL_TOTAL, note: (left, total) => (left < 0 ? `超出 ${-left} 点 · 合计 ${total}/${MANUAL_TOTAL}（提交时可选择解除上限）` : `剩余 ${left} 点 · 合计 ${total}/${MANUAL_TOTAL}`) } });
                    if (state.activeSettings !== panel) return { ok: false, reason: 'request-stale' };
                    if (!values) { delete panel.asyncState.heroAttributeDraft; result = { ok: true, cancelled: true }; }
                    else {
                        const scores = Object.fromEntries(ABILITY_KEYS.map((key) => [key, Math.round(Number(values[key]))]));
                        const submission = { chatId: attrs.chatId, ownerGeneration: attrs.ownerGeneration, scores };
                        panel.asyncState.heroAttributeDraft = submission;
                        const total = Object.values(scores).reduce((sum, v) => sum + v, 0);
                        const overCap = total > MANUAL_TOTAL || ABILITY_KEYS.some((key) => !(scores[key] >= MANUAL_BUILD.min && scores[key] <= MANUAL_BUILD.max));
                        let uncapped = Boolean(attrs.uncapped);
                        if (overCap && !uncapped) {
                            const allowCheat = await settingsDialogs.confirm('当前属性已超出常规上限（单项 3–18，总分 ≤ 72）。是否解除属性上限并继续保存？');
                            if (state.activeSettings !== panel) return { ok: false, reason: 'request-stale' };
                            if (allowCheat) uncapped = true;
                        }
                        result = (overCap && !uncapped) ? { ok: false, reason: total > MANUAL_TOTAL ? 'stats-build-over-total' : 'stats-build-score-range' }
                            : ABILITY_KEYS.every((key) => scores[key] === attrs.base[key]) && uncapped === Boolean(attrs.uncapped) ? { ok: true, cancelled: true }
                                : await op('attrs', 'set', '', { ...submission, uncapped, className: attrs.className, role: attrs.hasCombatInit ? attrs.role : undefined,
                                    expectedRevision: attrs.revision, signal: panel.recoveryController.signal });
                        if (panel.asyncState.heroAttributeDraft === submission && result?.ok) delete panel.asyncState.heroAttributeDraft;
                        if (state.activeSettings === panel && result?.reason === 'stats-attribute-conflict')
                            await settingsDialogs.alert('属性已变化，未覆盖新值。再次打开可复核并提交保留的输入。');
                        else if (state.activeSettings === panel && result?.ok === false && !['stats-build-over-total', 'stats-build-score-range', 'request-stale'].includes(result.reason))
                            await settingsDialogs.alert(`未保存主角属性修改（${result.reason}）。输入草稿已保留。`);
                    }
                }
            }
            else if (kind === 'hero-assign') {
                result = await op('hero', 'assign', '', {});
                if (result && result.reason === 'needs-confirm') {
                    result = await settingsDialogs.confirm('重新分配会覆盖已分配与手改的技能值，继续？') ? await op('hero', 'assign', '', { overwrite: true }) : { ok: true, cancelled: true };
                }
            }
            else if (kind === 'skill-attr') {
                result = valuePart ? await op('skill', 'edit', name, { attribute: valuePart }) : { ok: true, cancelled: true };
            } else if (kind === 'skill-rename') {
                const to = String((await settingsDialogs.prompt(`把「${name}」改名为：`, name)) || '').trim();
                result = to && to !== name ? await op('skill', 'edit', name, { name: to }) : { ok: true, cancelled: true };
            } else if (kind === 'skill-merge') {
                const to = String((await settingsDialogs.prompt(`把「${name}」合并到哪项技能（填技能名）：`, '')) || '').trim();
                result = to ? await op('skill', 'merge', name, { to }) : { ok: true, cancelled: true };
            } else if (kind === 'story-tidy') {
                const busy = typeof settingsDialogs.busy === 'function' ? settingsDialogs.busy('正在整理剧情技能，需要几十秒。') : null;
                try { result = await op('skill', 'tidy-suggest', ''); } finally { if (busy) busy.close(); }
                if (result && result.reason === 'stats-tidy-failed') { await settingsDialogs.alert('整理失败，备用模型未返回结果，可稍后重试。'); result = { ok: true, cancelled: true }; }
                else if (result && result.ok) {
                    const items = result.items || [];
                    if (!items.length) { await settingsDialogs.alert('没有需要整理的剧情技能。'); result = { ok: true, cancelled: true }; }
                    else {
                        const choices = items.map((item, i) => ({ value: String(i), label: item.type === 'rename' ? `${item.from} 改名为 ${item.to}` : `${item.from} → ${item.to}`, note: item.reason }));
                        const picked = await settingsDialogs.pick('整理结果由模型判断，可能把不该合并的技能合在一起，请逐条核对。', choices, choices.map((c) => c.value));
                        const chosen = Array.isArray(picked) ? picked.map((v) => items[Number(v)]).filter(Boolean) : [];
                        if (!chosen.length) result = { ok: true, cancelled: true };
                        else {
                            result = await op('skill', 'tidy-apply', '', { items: chosen });
                            if (result && result.ok) await settingsDialogs.alert(`已整理 ${result.applied} 项`);
                        }
                    }
                }
            } else if (kind === 'skill-remove') {
                result = await settingsDialogs.confirm(`删除技能「${name}」？主角这项技能改为未学。`) ? await op('skill', 'remove', name) : { ok: true, cancelled: true };
                // 建卡里的同名自定义技能一并删掉，否则 3+5 下拉里还会列出它。
                const draft = state.activeSettings && state.activeSettings.draft;
                const build = result && result.ok && !result.cancelled ? normalizeBuild(getPath(draft, STATS_BUILD_PATH)) : null;
                if (build && build.custom.includes(name)) {
                    const customAttrs = { ...build.customAttrs };
                    delete customAttrs[name];
                    const picks = Object.fromEntries(Object.entries(build.picks).map(([slot, v]) => [slot, v === name ? '' : v]));
                    setPath(draft, STATS_BUILD_PATH, { ...build, custom: build.custom.filter((x) => x !== name), customAttrs, picks });
                    touchDraft();
                    persistSettingsDraft();
                }
            } else if (kind === 'sheet-edit') {
                const stamp = await op('sheet', 'draft', name);
                if (!stamp?.ok || state.activeSettings !== panel) return stamp?.ok ? { ok: false, reason: 'request-stale' } : stamp;
                const drafts = panel.asyncState.sheetDrafts ||= new Map();
                const key = JSON.stringify([stamp.chatId, stamp.ownerGeneration, name]);
                const text = String((await settingsDialogs.prompt(`修改「${name}」的一项数值，格式：项目 档位（如「话术 精通」「敏捷 出众」）。技能档：未学、入门、熟练、精通、大师；属性档：很弱、偏弱、普通、出众、顶尖。`, drafts.get(key) || '')) || '').trim();
                if (state.activeSettings !== panel) return { ok: false, reason: 'request-stale' };
                const [skill, tier] = text.split(/\s+/);
                drafts.set(key, text);
                result = !text ? { ok: true, cancelled: true } : !tier ? { ok: false, reason: 'stats-sheet-edit-invalid' }
                    : await op('sheet', 'edit', name, { ...stamp, skill, tier, signal: panel.recoveryController.signal });
                if (result?.ok && drafts.get(key) === text) drafts.delete(key);
                if (state.activeSettings === panel && result?.ok === false && !['stats-sheet-edit-invalid', 'request-stale'].includes(result.reason))
                    await settingsDialogs.alert(`未保存「${name}」的修改（${result.reason}）。输入已保留。`);
            } else if (kind === 'trait-fill') {
                const busy = typeof settingsDialogs.busy === 'function' ? settingsDialogs.busy('正在按人设评定角色特质，角色较多时需要几十秒。') : null;
                try { result = await op('relation', 'fill-traits', '', {}); } finally { if (busy) busy.close(); }
                if (result && result.ok && typeof settingsDialogs.alert === 'function') {
                    await settingsDialogs.alert(!result.asked ? '所有角色都已有特质。' : result.filled.length ? `已补全特质：${result.filled.join('、')}` : '按人设判断，暂无可给出的特质。');
                }
            } else if (kind === 'relation-fill') {
                const busy = typeof settingsDialogs.busy === 'function' ? settingsDialogs.busy('正在按人设计算初始关系，角色较多时需要几十秒。') : null;
                try { result = await op('relation', 'fill-start', '', {}); } finally { if (busy) busy.close(); }
                if (result && result.ok && typeof settingsDialogs.alert === 'function') {
                    await settingsDialogs.alert(result.filled.length ? `已补填初始关系：${result.filled.join('、')}` : '按人设判断，这些角色与主角都还是陌生关系，数值未改动。');
                }
            } else if (kind === 'money-set') {
                const raw = await settingsDialogs.prompt(`修改「${name}」的金钱余额：`, valuePart);
                const next = raw == null ? '' : String(raw).trim();
                result = /^\d+$/.test(next) && next !== valuePart ? await op('relation', 'money-set', name, { value: Number(next) }) : { ok: true, cancelled: true };
            } else if (kind === 'address-set') {
                const oldPrivate = decodeURIComponent(valuePart);
                const oldPublic = decodeURIComponent(oldPart);
                const rawPrivate = await settingsDialogs.prompt(`修改「${name}」私下对主角的称呼（清空即删除）：`, oldPrivate);
                const rawPublic = rawPrivate == null ? null : await settingsDialogs.prompt(`修改「${name}」人前对主角的称呼（清空即沿用私下的称呼）：`, oldPublic);
                const payload = {};
                if (rawPrivate != null && String(rawPrivate).trim() !== oldPrivate) payload.private = String(rawPrivate).trim();
                if (rawPublic != null && String(rawPublic).trim() !== oldPublic) payload.public = String(rawPublic).trim();
                result = Object.keys(payload).length ? await op('relation', 'address-set', name, payload) : { ok: true, cancelled: true };
            } else if (kind === 'money-config') {
                const model = await op('relation', 'money-config-read', '', {});
                if (!model || model.ok === false || !model.config) result = model || { ok: false, reason: 'stats-currency-unset' };
                else {
                    const cur = model.config;
                    const tiers = ['少量', '普通', '昂贵', '巨额'];
                    const values = await settingsDialogs.currency(cur);
                    result = values && (values.name !== cur.name || values.rate !== cur.rate
                        || tiers.some((key) => values.table[key] !== cur.table[key]))
                        ? await op('relation', 'money-config', '', { ...values, base: model.base }) : { ok: true, cancelled: true };
                }
            } else if (kind === 'money-config-manual') {
                const values = await settingsDialogs.currency({ name: '', table: { 少量: 10, 普通: 100, 昂贵: 1000, 巨额: 10000 }, rate: 1, initial: 1000 }, { withInitial: true });
                result = values ? await op('relation', 'money-config-manual', '', values) : { ok: true, cancelled: true };
            } else if (kind === 'expenses-toggle') {
                const open = state.activeSettings.asyncState.advancedOpen || {};
                state.activeSettings.asyncState.advancedOpen = { ...open, 'stats-expenses': !open['stats-expenses'] };
                result = { ok: true, cancelled: true };
            } else if (kind === 'expenses-add' || kind === 'expenses-del' || kind === 'expenses-save') {
                const cur = ((await op('relation', 'expenses-read', '', {})) || {}).expenses || [];
                const list = kind === 'expenses-add' ? [...cur, { name: '支出', amount: 1, every: 1 }]
                    : kind === 'expenses-del' ? cur.filter((e, i) => i !== Number(raw))
                        // 某行填了不合法的值时保留该行原来的内容，不让整行消失。
                        : JSON.parse(decodeURIComponent(raw)).map((row, i) => {
                            const whole = (v, max) => /^\d+$/.test(String(v ?? '').trim()) && Number(v) >= 1 && Number(v) <= max;
                            return String(row.name ?? '').trim() && whole(row.amount, Number.MAX_SAFE_INTEGER) && whole(row.every, 365) ? row : cur[i] || row;
                        });
                result = await op('relation', 'expenses-set', '', { expenses: list });
            } else if (kind === 'relation-set') {
                const before = valuePart.split(',').map((v) => (v === '' ? NaN : Number(v)));
                // 第四项是欲望，只有开启 NSFW 后建档的角色才带。
                const dims = ['好感', '信任', '了解', '欲望'].slice(0, Math.max(3, before.length));
                const values = await settingsDialogs.numbers(`修改「${name}」的关系数值`, dims.map((key, i) => ({ key, label: key, value: Number.isFinite(before[i]) ? before[i] : 0, min: key === '欲望' ? 0 : -100, max: 100 })), { okLabel: '保存' });
                // 只提交改动过的项，没改的维度不记手改。
                const payload = values ? Object.fromEntries(dims.filter((key, i) => values[key] !== before[i]).map((key) => [key, values[key]])) : {};
                result = Object.keys(payload).length ? await op('relation', 'set', name, payload) : { ok: true, cancelled: true };
            } else if (kind === 'hero-dims' || kind === 'hero-estimate') {
                const before = valuePart.split(',').map((v) => (v === '' ? NaN : Number(v)));
                const dims = ['好感', '信任', '了解', '芥蒂', '欲望'].slice(0, Math.max(4, before.length));
                const guess = kind === 'hero-estimate' ? await estimateHeroDims(op, name, dims) : null;
                const fill = (guess && guess.values) || {};
                const values = guess && !guess.ok ? null : await settingsDialogs.numbers(`修改主角对「${name}」的态度`, dims.map((key, i) => ({ key, label: key, value: Number.isFinite(fill[key]) ? fill[key] : Number.isFinite(before[i]) ? before[i] : 0, min: key === '欲望' || key === '芥蒂' ? 0 : -100, max: 100 })), { okLabel: '保存' });
                const payload = values ? Object.fromEntries(dims.filter((key, i) => values[key] !== before[i]).map((key) => [key, values[key]])) : {};
                result = guess && !guess.ok ? guess : Object.keys(payload).length ? await op('relation', 'set-hero', name, payload) : { ok: true, cancelled: true };
            } else if (kind === 'npc-policy') {
                result = await op('npc', 'policy', name, { policy: name });
                if (state.activeSettings === panel && result?.ok === false && result.reason !== 'request-stale')
                    await settingsDialogs.alert(`未保存 NPC 建档策略（${result.reason}）。`);
            } else if (kind === 'npc-choice') {
                result = await op('npc', 'choice', name, { choice: valuePart });
                if (state.activeSettings === panel && result?.ok === false && result.reason !== 'request-stale')
                    await settingsDialogs.alert(`未保存「${name}」的建档选择（${result.reason}）。`);
            } else if (kind === 'sheet-regen') {
                result = await settingsDialogs.confirm(`重新生成「${name}」的数值？手改过的内容会被覆盖。`) ? await op('sheet', 'regen', name) : { ok: true, cancelled: true };
            } else if (kind === 'person-rename') {
                const to = String((await settingsDialogs.prompt(`把「${name}」改名为：`, name)) || '').trim();
                result = to && to !== name ? await op('relation', 'rename', name, { to }) : { ok: true, cancelled: true };
                if (result && result.reason === 'stats-rename-exists') {
                    result = await settingsDialogs.confirm(`已有名为「${to}」的角色。是否把「${name}」并入「${to}」？两份数值相加，特质、角色卡与备注以「${to}」为准。`) ? await op('relation', 'rename', name, { to, merge: true }) : { ok: true, cancelled: true };
                }
            } else if (kind === 'person-remove') {
                result = await settingsDialogs.confirm(`删除角色「${name}」？人际数值、角色卡、特质、声望和变动记录都会清掉。之后正文若再写到「${name}」，会重新建档。`) ? await op('relation', 'remove', name, {}) : { ok: true, cancelled: true };
            } else if (kind === 'alias-drop') {
                result = await settingsDialogs.confirm(`移除曾用名「${name}」？之后正文再写「${name}」会当作另一个人。`) ? await op('relation', 'rename-drop', name, {}) : { ok: true, cancelled: true };
            } else if (kind === 'sheet-remove') {
                result = await settingsDialogs.confirm(`删除「${name}」的角色卡？之后按普通人参与检定。`) ? await op('sheet', 'remove', name) : { ok: true, cancelled: true };
            } else result = { ok: false, reason: 'stats-op-unknown' };
        } catch (error) {
            result = { ok: false, reason: 'stats-op-threw', thrown: error };
        }
        if (['currency-retry', 'currency-restart', 'money-config', 'money-config-manual'].includes(kind) && result?.ok === false) {
            if (state.activeSettings === panel && result.reason !== 'request-stale' && typeof settingsDialogs.alert === 'function')
                await settingsDialogs.alert(describeCurrencyFailure(result));
        } else if (result && result.ok === false && result.reason && !result.cancelled && typeof settingsDialogs.alert === 'function') {
            const text = { 'stats-no-model': '没有可用的备用模型，请先在「API配置 › 备用模型」配置好备用模型。', 'stats-generating': '正在生成回复，结束后再试。', 'stats-sheet-busy': '正在生成其他角色的数值，结束后再试。', 'stats-generation-save-pending': '上次数值结果尚未确认保存，请先在提示条里恢复。', 'stats-sheet-edit-invalid': '格式不对，请写成「项目 档位」。', 'stats-relation-invalid': '关系数值须为 -100 到 100 的整数。', 'stats-relation-missing': '该角色还没有结算记录，下一楼回复后再改。', 'stats-note-no-text': '还没有可参考的剧情正文。', 'stats-estimate-failed': '估算失败，备用模型未返回结果，可稍后重试。', 'stats-note-failed': '拟写失败，备用模型未返回结果，可稍后重试。', 'stats-table-none': '数据库表格里没有可导入的新角色。', 'stats-import-no-floor': '本聊天启用数值后还没有结算过回复，下一楼回复后再导入。', 'stats-inactive': '本聊天未启用数值系统。', 'stats-no-ledger': '本聊天还没有数值存档。', 'stats-start-none': '没有需要补填的角色：已登记角色的关系数值都已定过。', 'stats-start-failed': `补填失败${result.detail ? `：${result.detail}` : '，备用模型的回复无法解析'}。可稍后重试。`, 'stats-chat-changed': '计算期间切换了聊天，未写入。', 'stats-hero-skill-invalid': '技能值须为 1 到 99 的整数。', 'stats-hero-edit-invalid': '格式不对，请写成「技能 档位」或「技能 数值」。', 'stats-hero-edit-attribute': '六维属性不能在这里修改。', 'stats-hero-tier-over-cap': '熟练度不能高于当前成长档位。', 'stats-hero-edit-unknown': '没有这项技能，请在擅长技能八格里选择。', 'stats-build-skill-invalid': '技能名须为 1 到 8 个字，不含数字和符号。', 'stats-hero-skills-coc-only': '主角技能分配仅适用于 CoC 规则。', 'stats-hero-skills-busy': '另一个聊天的分配尚未完成。', 'stats-hero-skills-invalid': '分配失败，回复无法解析。', 'stats-hero-skills-empty': '分配失败，回复中没有有效档位。', 'stats-build-pick-duplicate': '同一项技能只能选一次。', 'stats-build-strong-missing': '擅长技能须选满 3 项。', 'stats-build-over-total': `六维合计不能超过 ${MANUAL_TOTAL}。`, 'stats-build-score-range': `每项须在 ${MANUAL_BUILD.min} 到 ${MANUAL_BUILD.max} 之间。`, 'combat-attribute-table-missing': '战斗属性表尚未建立，暂时无法修改属性。', 'combat-init-write-failed': '属性写入失败，请稍后重试。', 'stats-fame-name': '声望名称须为 1 到 8 个字，不含数字和符号。', 'stats-fame-dup': '已有同名的声望。', 'stats-fame-max': '声望最多创建 10 条。', 'stats-fame-draft': '声望设定不完整，请检查声望名称、评价群体、声望类型与最低/最高档称呼。', 'stats-fame-missing': '该声望已不存在。', 'stats-fame-fill-bad': '备用模型返回的内容无法使用，未建立声望，可稍后重试。', 'stats-fame-fill-failed': '补全失败，备用模型未返回结果，可稍后重试。', 'stats-fame-sentence': '请先写一句话。', 'stats-fame-kind': '请选择声望的性质。', 'stats-trait-full': '特质已满，请先移除一项。', 'stats-trait-refused': '该特质当前无法添加。', 'stats-trait-initial-failed': '评定失败，备用模型未返回结果，可稍后重试。', 'stats-trait-busy': '正在复核特质，稍后再试。', 'stats-rename-invalid': '名字须为 1 到 20 个字，不含竖线、方括号和冒号。', 'stats-rename-hero': '不能改成主角的名字。' }[result.reason];
            if (text) await settingsDialogs.alert(text);
        }
        if (state.activeSettings) rerenderSettings();
        return result || { ok: false };
    }

    // 随身系统存档区操作（重算、清空）与本聊天暂停 / 恢复：交给宿主 options.originOp，结束后重绘。引擎未接入时返回 origin-engine-missing。
    async function runOriginOp(kind) {
        // 宿主没给 originOp 时走接入点登记的引擎（origin-attach.js）；也没登记时返回 origin-engine-missing。
        const op = typeof options.originOp === 'function' ? options.originOp : runAttachedOriginOp;
        let result;
        try {
            if (kind === 'recalc' || kind === 'retry' || kind === 'retry-read') result = await op(kind);
            else if (kind === 'reset') result = await settingsDialogs.confirm('清空本聊天的随身系统存档？任务、积分、属性与记录都会移除。') ? await op('reset') : { ok: true, cancelled: true };
            else if (kind === 'pause' || kind === 'resume' || kind === 'import') result = await op(kind);
            else if (kind === 'world') {
                const current = (typeof options.originChat === 'function' ? options.originChat() : originChatStatus()) || {};
                const next = await settingsDialogs.prompt('本聊天的世界名或简述', current.world || '');
                result = next === null ? { ok: true, cancelled: true } : await op('world', next);
            }
            else result = { ok: false, reason: 'origin-op-unknown' };
        } catch (error) {
            result = { ok: false, reason: 'origin-op-threw', thrown: error };
        }
        if (result && result.ok === false && result.reason && !result.cancelled && typeof settingsDialogs.alert === 'function') {
            const text = (typeof result.text === 'string' && result.text.trim())
                || { 'origin-engine-missing': '随身系统尚未就绪，请打开一个聊天后再试。', busy: '系统正在处理上一项请求，请稍后再试。', disabled: '请先开启随身系统。' }[result.reason];
            if (text) await settingsDialogs.alert(text);
        }
        if (state.activeSettings) rerenderSettings();
        return result || { ok: false };
    }

    const recoveringSettingsActions = new Map();
    function anchorCgViewport() {
        const draft = state.activeSettings && state.activeSettings.draft;
        if (!draft) return { ok: false, reason: 'settings-not-open' };
        const live = readWindowViewport(options.global || globalThis);
        const size = resolutionNearCap(live.width, live.height);
        if (!size) {
            showSettingsNotice('未能获取当前画面尺寸');
            return { ok: false, reason: 'viewport-unavailable' };
        }
        const { width, height } = size;
        setPath(draft, 'bridge.autoIllustration.assets.anchoredWidth', normalizeSettingsValue('bridge.autoIllustration.assets.anchoredWidth', width));
        setPath(draft, 'bridge.autoIllustration.assets.anchoredHeight', normalizeSettingsValue('bridge.autoIllustration.assets.anchoredHeight', height));
        rerenderSettings();
        persistImmediateField('bridge.autoIllustration.assets.anchoredWidth');
        showSettingsNotice(`已按当前画面比例锁定：${width}×${height}`);
        return { ok: true, width, height };
    }

    function handleSettingsAction(action) {
        if (action === 'query-nai-quota') return querySettingsNaiQuota({ state, options, rerenderSettings });
        if (String(action).startsWith('forum-drop:')) {
            const [, tid, ...rest] = String(action).split(':');
            return Promise.resolve(updateSettingsValue(`forum.drop.${tid}.${rest.join(':')}`, ''));
        }
        if (action === 'anchor-cg-viewport') return Promise.resolve(anchorCgViewport());
        if (String(action).startsWith('origin-op:')) return runOriginOp(String(action).slice('origin-op:'.length));
        if (action === 'origin-chat-pause') return runOriginOp('pause');
        if (action === 'origin-chat-resume') return runOriginOp('resume');
        if (String(action).startsWith('live2d-edit:')) return Promise.resolve(openLive2dManager?.(decodeURIComponent(String(action).slice('live2d-edit:'.length))));
        // 数值系统提示词「恢复默认」：清空覆盖值，规范化后回到默认模板（§9）。
        if (String(action).startsWith('stats-prompt-reset:')) {
            const id = String(action).slice('stats-prompt-reset:'.length);
            if (!/^[a-zA-Z]+$/.test(id)) return Promise.resolve({ ok: false, reason: 'stats-prompt-unknown' });
            return Promise.resolve(updateSettingsValue(`bridge.stats.prompts.${id}`, ''));
        }
        if (action === 'combat-rule-prompt-reset') return Promise.resolve(updateSettingsValue('readerSettings.combatExpansion.rulePrompt', ''));
        // 敌人图集：只在用户点击时才下载或删除；管理器首次使用时才创建。
        if (action === 'combat-enemy-atlas-download' || action === 'combat-enemy-atlas-remove') {
            const atlas = ensureEnemyAtlas(options.global || globalThis);
            const job = action === 'combat-enemy-atlas-download' ? atlas.download() : atlas.remove();
            return Promise.resolve(job).then((result) => { if (state.activeSettings) rerenderSettings(); return result; });
        }
        // 失效提示词提醒「知道了」：之后不再显示。
        if (action === 'stats-prompt-stale-ack') return Promise.resolve(updateSettingsValue('bridge.stats.staleNoticeSeen', true));
        // 建档方式（快速 / 手动等）：交给运行时，结束后重绘。
        if (String(action).startsWith('stats-build-mode:')) {
            let result;
            try {
                result = typeof options.statsChatAction === 'function'
                    ? options.statsChatAction('mode', { mode: String(action).slice('stats-build-mode:'.length) })
                    : { ok: false, reason: 'stats-runtime-missing' };
            } catch (error) {
                result = { ok: false, reason: 'stats-chat-action-threw', thrown: error };
            }
            if (state.activeSettings) rerenderSettings();
            return Promise.resolve(result || { ok: false, reason: 'stats-runtime-missing' });
        }
        // 变动记录「按时间 / 按角色」：只是界面视图，记在折叠状态里，不进设置。
        if (String(action).startsWith('stats-log-view:')) {
            if (state.activeSettings && state.activeSettings.asyncState) {
                const asyncState = state.activeSettings.asyncState;
                asyncState.advancedOpen = { ...(asyncState.advancedOpen || {}), 'stats-log-by-role': String(action).endsWith(':role') };
                rerenderSettings();
            }
            return Promise.resolve({ ok: true });
        }
        // 数值 v2 存档区操作（角色卡、剧情技能、补全、旧版备份）：交给运行时，结束后重绘。
        if (String(action).startsWith('stats-op:')) return runStatsOp(String(action).slice('stats-op:'.length));
        // CoC 调查员档：粘贴 / 掷属性 / 分配点数 / 应用 / 清除。
        if (String(action).startsWith('stats-coc:')) return runCocAction(String(action).slice('stats-coc:'.length));
        // 适配版表格模板下载（§8C）。
        // 推送映射「确认映射」：给当前模板指纹写一个空覆盖，之后不再提示「新的表格模板」（§8B 第 5 条）。
        if (String(action).startsWith('stats-mapping-confirm:')) {
            const fp = String(action).slice('stats-mapping-confirm:'.length);
            if (!/^tpl-[0-9a-f]{1,8}$/.test(fp)) return Promise.resolve({ ok: false, reason: 'stats-mapping-unknown' });
            const draft = state.activeSettings && state.activeSettings.draft;
            const existing = draft && draft.bridge && draft.bridge.stats && draft.bridge.stats.push && draft.bridge.stats.push.mappings && draft.bridge.stats.push.mappings[fp];
            return Promise.resolve(updateSettingsValue(`bridge.stats.push.mappings.${fp}`, existing && typeof existing === 'object' ? { ...existing } : {}));
        }
        if (action === 'stats-template-download') {
            return Promise.resolve()
                .then(() => downloadStatsTemplate((options.global || globalThis).document))
                .catch((error) => ({ ok: false, reason: 'stats-template-download-threw', thrown: error }));
        }
        // 适配版模板直接导入数据库：global 存进模板预设库；chat 替换当前聊天的模板，先确认。
        if (action === 'stats-template-import' || action === 'stats-template-apply-chat') {
            return (async () => {
                const api = (options.global || globalThis).AutoCardUpdaterAPI || null;
                if (!api || typeof api.importTemplateFromData !== 'function') {
                    showSettingsNotice('未检测到酒馆数据库插件的模板导入接口，请改用下载后手动导入');
                    return { ok: false, reason: 'missing-api' };
                }
                const client = createShujukuClient(api);
                const fetched = await fetchStatsTemplate();
                if (!fetched.ok) {
                    showSettingsNotice('适配版表格模板读取失败，请稍后重试或改用下载');
                    return fetched;
                }
                const scope = action === 'stats-template-apply-chat' ? 'chat' : 'global';
                if (scope === 'chat') {
                    const current = client.getTableTemplate();
                    const hidden = current.ok ? statsTemplateChatDiff(current.data, fetched.data).hidden : [];
                    const extra = hidden.length ? `\n当前聊天的以下表不在模板中，导入后将被隐藏：${hidden.join('、')}` : '';
                    if (!await settingsDialogs.confirm(`以适配版模板替换当前聊天的表格模板？已有数据保留。${extra}`, { okLabel: '替换' })) return { ok: true, cancelled: true };
                }
                const result = await importStatsTemplate(client, fetched.data, scope);
                showSettingsNotice(result.ok
                    ? (scope === 'chat' ? '已用于本聊天' : `已存入数据库模板预设「${STATS_TEMPLATE_PRESET_NAME}」`)
                    : `导入失败${result.message ? `：${result.message}` : ''}`);
                return result;
            })().catch((error) => ({ ok: false, reason: 'stats-template-import-threw', thrown: error }));
        }
        // 旧聊天迁移到新表结构：先备份旧表进 chatMetadata，再换模板并搬数据；不自动执行。
        if (action === 'stats-table-migrate') {
            return (async () => {
                const global = options.global || globalThis;
                const api = global.AutoCardUpdaterAPI || null;
                if (!api || typeof api.importTemplateFromData !== 'function') {
                    showSettingsNotice('未检测到酒馆数据库插件的模板导入接口，无法更新');
                    return { ok: false, reason: 'missing-api' };
                }
                if (!await settingsDialogs.confirm('更新本聊天的数据表格式？更新前会自动备份旧表；秘密与属性栏会迁移到新位置，随身财物不会移动。', { okLabel: '更新' })) return { ok: true, cancelled: true };
                const fetched = await fetchStatsTemplate();
                if (!fetched.ok) {
                    showSettingsNotice('适配版表格模板读取失败，请稍后重试');
                    return fetched;
                }
                const backup = (text) => {
                    const ctx = getSillyTavernContext(global);
                    if (!ctx || !ctx.chatMetadata || typeof ctx.chatMetadata !== 'object') return { ok: false, reason: 'no-chat-metadata' };
                    ctx.chatMetadata[MIGRATE_BACKUP_KEY] = text;
                    const persist = typeof ctx.saveMetadata === 'function' ? ctx.saveMetadata : null;
                    if (!persist) return { ok: false, reason: 'no-save-metadata' };
                    persist.call(ctx);
                    return { ok: true };
                };
                const result = await migrateTables(createShujukuClient(api), fetched.data, { backup });
                if (result.skipped) showSettingsNotice('本聊天已是最新数据表格式或没有角色数值表，无需更新');
                else if (result.ok) {
                    showSettingsNotice(`迁移完成：补写 ${result.wrote} 格，新增 ${result.inserted} 行`);
                    if (result.warnings.some((w) => w.code === 'migrate-belongings-not-moved') && typeof settingsDialogs.alert === 'function') await settingsDialogs.alert('主角信息表原有的「随身财物」未迁移：钱请在角色数值表的金钱里填，物品请在物品表里补记。旧内容已在备份里。');
                } else showSettingsNotice(`迁移未完成：${result.reason}${result.backedUp ? '（旧表已备份，可重试）' : ''}`);
                return result;
            })().catch((error) => ({ ok: false, reason: 'stats-table-migrate-threw', thrown: error }));
        }
        // 数值系统「本聊天」启用 / 暂停：直接交给运行时，结果重绘后反映到按钮与状态说明。
        if (action === 'stats-chat-enable' || action === 'stats-chat-disable' || action === 'stats-chat-enable-build') {
            let result;
            try {
                // 「按分配启用」用草稿里的分配（可能还没保存），不读已落盘的设置。
                const draftStats = state.activeSettings && state.activeSettings.draft && state.activeSettings.draft.bridge && state.activeSettings.draft.bridge.stats;
                // 世界观附加技能按设置页当前世界观计入，与建卡区显示的候选一致。
                const draftBridge = state.activeSettings && state.activeSettings.draft && state.activeSettings.draft.bridge;
                const scopeKey = state.activeSettings && state.activeSettings.asyncState && state.activeSettings.asyncState.assetScopeKey;
                const worldAssets = draftBridge ? (scopeKey ? effectiveSceneAssets(draftBridge.sceneAssets, scopeKey) : draftBridge.sceneAssets) : null;
                const payload = action === 'stats-chat-enable-build' ? { build: draftStats ? draftStats.build : undefined, worldview: resolveWorldview(worldAssets) } : undefined;
                result = typeof options.statsChatAction === 'function'
                    ? options.statsChatAction(action === 'stats-chat-disable' ? 'disable' : 'enable', payload)
                    : { ok: false, reason: 'stats-runtime-missing' };
            } catch (error) {
                result = { ok: false, reason: 'stats-chat-action-threw', thrown: error };
            }
            if (state.activeSettings) rerenderSettings();
            return Promise.resolve(result || { ok: false, reason: 'stats-runtime-missing' });
        }
        if (recoveringSettingsActions.has(action)) return recoveringSettingsActions.get(action);
        const panel = state.activeSettings;
        if (!panel) return Promise.resolve({ ok: true, cancelled: true });
        const checkpoint = createOperationCheckpoint();
        let dialogIndex = 0, recoveryProgress;
        const dialogs = new Proxy(settingsDialogs, { get(target, method) {
            const fn = target[method];
            if (typeof fn !== 'function') return fn;
            if (['confirm', 'prompt', 'edit', 'choose', 'pick'].includes(method))
                return (...args) => checkpoint.step(`dialog:${dialogIndex++}`, () => fn.apply(target, args));
            return fn.bind(target);
        } });
        const recoveryOptions = { ...options,
            generatedAssets: checkpointService(options.generatedAssets, checkpoint, 'assets'),
            itemImages: checkpointService(options.itemImages, checkpoint, 'items') };
        const job = recoverOperation(async () => {
            dialogIndex = 0;
            return performSettingsAction(action, recoveryOptions, dialogs, checkpoint);
        }, {
            global: options.global || globalThis,
            signal: panel.recoveryController.signal,
            isActive: () => state.activeSettings === panel,
            onRecover({ result, phase, message }) {
                panel.asyncState.operationRecovery = { action, phase, reason: String(result?.reason || 'operation-pending') };
                recoveryProgress ||= beginSettingsProgress(() => panel.dom?.root, '正在自动恢复操作…');
                recoveryProgress.update(message || '正在修复并续接原操作…');
                // 保留现有表单、文件和已完成结果，下一轮从原操作继续。
                rerenderSettings();
            },
            async repair() {
                await Promise.allSettled([options.generatedAssets?.retryMetadata?.(), options.itemImages?.retryMetadata?.()]);
            },
        }).then(result => {
            if (result?.ok && !result.cancelled && ['image-cache-clear', 'purge-asset-cache', 'upscale-cache-clear', 'upscale-models-clear', 'upscale-import-model'].includes(action)) {
                if (action === 'image-cache-clear' || action === 'purge-asset-cache') {
                    wakeRecoveringOperations(options.global || globalThis, { type: 'storage-capacity-changed' });
                }
                if (state.activeReader) rerenderActiveReader();
            }
            return result;
        }).finally(() => {
            checkpoint.clear();
            recoveryProgress?.end();
            delete panel.asyncState.operationRecovery;
            recoveringSettingsActions.delete(action);
        });
        recoveringSettingsActions.set(action, job);
        return job;
    }

    async function performSettingsAction(action, recoveryOptions = options, recoveryDialogs = settingsDialogs, checkpoint) {
        if (action.startsWith('artist-library:')) {
            const panel = state.activeSettings;
            if (!panel) return { ok: false, reason: 'settings-not-open' };
            if (panel.asyncState.artistLibraryBusy) return { ok: false, reason: '画师操作正在进行' };
            panel.asyncState.artistLibraryBusy = true;
            try {
                const result = await handleArtistLibraryAction(action, {
                    panel, dialogs: recoveryDialogs, global: options.global || globalThis,
                    readFile: global => checkpoint.step('file:artist-import', () => pickImagePromptFile(global)),
                    persistSettingsDraft, isCurrent: () => state.activeSettings === panel,
                });
                if (state.activeSettings === panel) {
                    const libraryState = panel.asyncState.artistLibrary ||= {};
                    if (!result.ok) libraryState.status = `操作失败：${result.reason}`;
                    else if (result.cancelled) libraryState.status = '已取消；配置未修改。';
                    rerenderSettings();
                }
                return result;
            } finally {
                panel.asyncState.artistLibraryBusy = false;
            }
        }
        if (action.startsWith('image-prompt:')) {
            const panel = state.activeSettings, editor = panel?.asyncState.imagePromptEditor;
            if (panel && panel.draft.bridge.imageApi.mode !== 'nai')
                return { ok: false, reason: 'nai-settings-source-required' };
            if (!editor) return { ok: false, reason: 'prompt-editor-unavailable' };
            if (panel.asyncState.imagePromptBusy) return { ok: false, reason: 'prompt-editor-busy' };
            // 动作（含切换提示词组）开始前先冲刷并清掉防抖计时器。
            flushImagePromptSave();
            panel.asyncState.imagePromptBusy = true;
            try {
                const result = await handleImagePromptAction(action, {
                    editor, dialogs: recoveryDialogs, global: options.global || globalThis,
                    readFile: global => checkpoint.step('file:prompt-import', () => pickImagePromptFile(global)),
                    isCurrent: () => state.activeSettings === panel && panel.asyncState.imagePromptEditor === editor
                        && panel.draft.bridge.imageApi.mode === 'nai',
                });
                if (state.activeSettings === panel) {
                    editor.state.status = result.ok ? '' : `操作失败：${describeFailure(result, editor.state.preset?.data)}`;
                    rerenderSettings();
                }
                return result;
            } finally {
                panel.asyncState.imagePromptBusy = false;
            }
        }
        if (action.startsWith('wi-filter:')) {
            const panel = state.activeSettings;
            if (!panel) return { ok: false, reason: 'settings-not-open' };
            return handleWorldInfoFilterAction(action, { panel, global: options.global || globalThis,
                persistSettingsDraft, rerenderSettings, isCurrent: () => state.activeSettings === panel });
        }
        if (action.startsWith('model-profile:')) {
            const panel = state.activeSettings;
            if (!panel) return { ok: false, reason: 'settings-not-open' };
            return handleModelProfileAction(action, { panel, dialogs: recoveryDialogs, global: options.global || globalThis,
                persistSettingsDraft, rerenderSettings, isCurrent: () => state.activeSettings === panel });
        }
        const onboardingResult = onboarding.handleAction(action);
        if (onboardingResult) return onboardingResult;
        return runSettingsAction(action, {
            state,
            options: { ...recoveryOptions, recoveryCheckpoint: checkpoint, openMatteEditor, openCgGallery },
            closeSettings,
            persistSettingsDraft,
            rerenderSettings,
            buildRegexPreview,
            dialogs: recoveryDialogs,
            getDefaultSettings: () => normalizeUnifiedSettings({}),
            normalizeImportedSettings: (imported) => normalizeUnifiedSettings(imported),
        });
    }

    // 打开遮罩修复编辑器：只编辑 igs-gen: 生成立绘；取消/关闭不写任何资产，保存按 revision 提交。
    async function openMatteEditor(imageId) {
        const globalObj = options.global || globalThis;
        const doc = globalObj && globalObj.document;
        if (!doc || !doc.body) return { ok: false, reason: 'no-document' };
        const codec = createCanvasImageCodec(globalObj);
        if (!codec.available) return { ok: false, reason: 'no-canvas' };
        // AI 局部重绘只在后端协商支持时启用；否则按钮置灰并给出原因，绝不退化为整张重画。
        const backend = options.imageEditBackend;
        const capability = backend && typeof backend.describeEdit === 'function'
            ? backend.describeEdit()
            : { supported: false, message: '当前图像来源不支持局部重绘' };
        const inpaint = capability.supported && typeof options.alphaMatte === 'function'
            ? createInpaintTransaction({ service: options.generatedAssets, backend, matte: options.alphaMatte })
            : null;
        const editor = await loadMatteEditor(options.generatedAssets, imageId, {
            decodeImage: codec.decodeImage,
            encodePixels: codec.encodePixels,
            inpaint,
            aiUnavailableReason: inpaint ? '' : (capability.message || '当前图像来源不支持局部重绘'),
            dna: findDnaForGeneratedImage(imageId),
        });
        mountMatteEditor(doc, editor, {
            onSaved: () => {
                if (state.activeSettings) rerenderSettings();
                if (state.activeReader) rerenderActiveReader();
            },
        });
        return { ok: true, mode: editor.mode, reason: editor.reason || '' };
    }

    // 按生成素材库里引用该图片的角色名取 DNA（经 DNA 主名/原名匹配）；找不到时不注入。
    function findDnaForGeneratedImage(imageId) {
        const draft = state.activeSettings && state.activeSettings.draft;
        const raw = (draft && draft.bridge && draft.bridge.sceneAssets) || {};
        const sa = sceneAssetsForContext(raw, getSillyTavernContext(options.global || globalThis)) || {};
        const chars = normalizeGeneratedLibrary(sa.generated).characters;
        const token = `igs-gen:${imageId}`;
        const name = Object.keys(chars).find((n) => JSON.stringify(chars[n] || {}).includes(token));
        const hit = name ? resolveCharacterDna(sa.characterDna, name) : null;
        return hit ? hit.dna : null;
    }

    function mountSettingsDom(controller) {
        const doc = getRootDocument(options.global);
        if (!doc) return null;
        ensureStyleTag(doc, 'igs-unified-settings-style', getSettingsStyleText());
        const existing = doc.getElementById('igs-unified-settings');
        if (existing) existing.remove();

        const root = doc.createElement('div');
        // 与 #igs-overlay 一致挂到 documentElement：宿主移动端 body 为 position:fixed 时会成为
        // 独立层叠上下文，设置面板挂在 body 内时整体被压在 overlay 之下（z-index 翻不出 body），
        // 且 100vw/100dvh 取到受限的 body 尺寸而非视口。
        (doc.documentElement || doc.body).appendChild(root);
        scheduleFontGuard(root);
        root.addEventListener('click', async (event) => {
            // 窄屏侧边栏：☰ 和遮罩切换抽屉，开关记在遮罩根节点上（重绘不会丢）。
            const navToggle = event.target.closest('[data-nav-toggle]');
            if (navToggle) {
                setNavOpen(root, !isNavOpen(root));
                return;
            }
            const category = event.target.closest('[data-cat]');
            if (category) {
                setNavOpen(root, false);
                controller.switchTab(category.getAttribute('data-cat'));
                return;
            }
            const pageTab = event.target.closest('[data-page]');
            if (pageTab) {
                controller.switchPage(pageTab.getAttribute('data-page'));
                return;
            }
            const recent = event.target.closest('[data-recent-path]');
            if (recent) {
                controller.goToPath(recent.getAttribute('data-recent-path'), recent.getAttribute('data-recent-page'));
                return;
            }
            const legacyTab = event.target.closest('[data-tab]');
            if (legacyTab) {
                controller.switchTab(legacyTab.getAttribute('data-tab'));
                return;
            }
            const imageSubTab = event.target.closest('[data-image-subtab]');
            if (imageSubTab) {
                controller.switchImageSubTab(imageSubTab.getAttribute('data-image-subtab'));
                return;
            }
            const readerSubTab = event.target.closest('[data-reader-subtab]');
            if (readerSubTab) {
                controller.switchReaderSubTab(readerSubTab.getAttribute('data-reader-subtab'));
                return;
            }
            const settingGo = event.target.closest('[data-setting-go]');
            if (settingGo) {
                controller.goToSetting(settingGo.getAttribute('data-setting-go'));
                return;
            }
            const sceneSubTab = event.target.closest('[data-scene-subtab]');
            if (sceneSubTab) {
                controller.switchSceneSubTab(sceneSubTab.getAttribute('data-scene-subtab'));
                return;
            }
            const sw = event.target.closest('[data-switch]');
            if (sw) {
                noteRecentChange(sw, sw.getAttribute('data-switch'));
                controller.toggle(sw.getAttribute('data-switch'));
                return;
            }
            const segment = event.target.closest('[data-segment-path]');
            if (segment) {
                noteRecentChange(segment, segment.getAttribute('data-segment-path'));
                controller.setValue(segment.getAttribute('data-segment-path'), segment.getAttribute('data-segment-value'));
                persistImmediateField(segment.getAttribute('data-segment-path'));
                return;
            }
            const action = event.target.closest('[data-action]');
            if (action) {
                const actName = action.getAttribute('data-action');
                if (actName === 'toggle-secret') {
                    const wrap = action.closest('.igs-settings-secret');
                    const input = wrap ? wrap.querySelector('input') : null;
                    if (input) {
                        const show = input.type === 'password';
                        input.type = show ? 'text' : 'password';
                        action.textContent = show ? '隐藏' : '显示';
                        action.setAttribute('aria-pressed', show ? 'true' : 'false');
                    }
                    return;
                }
                // 缩略图大图预览：URL 直接取 <img> 自己的 src，不在 data-action 里再嵌一份（dataUrl 动辄几百 KB）。
                if (actName === 'sprite-preview' || actName.startsWith('sprite-preview:')) {
                    event.preventDefault();
                    const url = actName === 'sprite-preview'
                        ? String(action.getAttribute('src') || '')
                        : decodeURIComponent(actName.slice('sprite-preview:'.length));
                    if (url) showSpritePreviewOverlay(root, url, action.getAttribute('data-preview-note') || '');
                    // 列表里是 160 宽小图：先放小图，原图读到再换上。
                    const service = options.generatedAssets;
                    const fullId = url && service && typeof service.thumbSourceId === 'function' ? service.thumbSourceId(url) : '';
                    if (fullId && typeof service.getImageDataUrl === 'function') {
                        service.getImageDataUrl(fullId).then((full) => {
                            const img = full && root.querySelector ? root.querySelector('#igs-sprite-preview-overlay .igs-sprite-preview-img') : null;
                            if (img) img.src = full;
                        }).catch(() => {});
                    }
                    return;
                }
                // 生图 › CG 库：先用缩略图铺满，原图读到再换（预览已关就不再弹）；读失败的格子点一下重试。
                if (actName.startsWith('image-cg-view:')) {
                    event.preventDefault();
                    const cgView = state.activeSettings && state.activeSettings.asyncState && state.activeSettings.asyncState.imageCg;
                    const cgEntry = cgView ? cgView.state.entries[Number(actName.slice('image-cg-view:'.length))] : null;
                    if (!cgEntry) return;
                    const cgTile = cgView.tileOf(cgEntry.key);
                    if (cgTile.state === 'failed') { cgView.retry(cgEntry.key); return; }
                    if (cgTile.url) showSpritePreviewOverlay(root, cgTile.url);
                    else showSettingsNotice('正在读取原图…');
                    cgView.readFull(cgEntry).then((result) => {
                        const stillOpen = !cgTile.url || Boolean(root.querySelector && root.querySelector('#igs-sprite-preview-overlay'));
                        if (result && result.ok) { if (stillOpen) showSpritePreviewOverlay(root, result.dataUrl); }
                        else showSettingsNotice(`原图读取失败：${cgReasonText(result && result.reason)}`);
                    });
                    return;
                }
                event.preventDefault();
                const busyLabel = settingsBusyLabel(actName);
                if (busyLabel) {
                    // 菜单项点完就收起菜单，进度看底部进度条；同一格还在画时说一声，不再静默吞掉。
                    const menu = action.closest('details.igs-add-menu');
                    if (menu) menu.open = false;
                    if (settingsBusyActions.has(actName)) {
                        showSettingsNotice(actName.startsWith('gen-temp-accept:') ? '正在入库，请稍候。' : '这一张仍在生成，完成后会自动替换。');
                        return;
                    }
                    settingsBusyActions.add(actName);
                    const restore = markSettingsButtonBusy(action, busyLabel);
                    try {
                        await controller.invoke(actName);
                    } finally {
                        settingsBusyActions.delete(actName);
                        restore();
                    }
                    return;
                }
                await controller.invoke(actName);
                return;
            }
        });
        root.addEventListener('input', (event) => {
            const target = event.target;
            if (!target || !target.getAttribute) return;
            const cocDraft = state.activeSettings?.asyncState.cocDraft;
            if (cocDraft && cocDraft.stage === 'alloc') {
                const cocField = target.getAttribute('data-coc-field');
                const cocOcc = target.getAttribute('data-coc-occ');
                const cocHobby = target.getAttribute('data-coc-hobby');
                const digits = (max) => {
                    const clean = String(target.value || '').replace(/\D+/g, '');
                    if (clean !== target.value) target.value = clean;
                    return Math.min(max, Number(clean) || 0);
                };
                if (cocField === 'occupation') { cocDraft.occupation = String(target.value); return; }
                if (cocField === 'occPoints') { cocDraft.occPoints = digits(999); refreshCocAlloc(root, cocDraft); return; }
                if (cocOcc != null || cocHobby != null) {
                    const skill = cocOcc != null ? cocOcc : cocHobby;
                    cocDraft.alloc = cocDraft.alloc || {};
                    cocDraft.alloc[skill] = { occ: 0, hobby: 0, ...cocDraft.alloc[skill], [cocOcc != null ? 'occ' : 'hobby']: digits(99) };
                    refreshCocAlloc(root, cocDraft, skill);
                    return;
                }
            }
            // 「我对TA」输入：只记在界面草稿里，点「保存」才写进聊天存档。
            const statsNote = target.getAttribute('data-stats-note');
            if (statsNote !== null) {
                const drafts = state.activeSettings.asyncState.statsNoteDrafts || (state.activeSettings.asyncState.statsNoteDrafts = Object.create(null));
                drafts[statsNote] = String(target.value || '').slice(0, HERO_NOTE_MAX);
                return;
            }
            const voiceSearch = target.getAttribute('data-tts-voice-search');
            if (voiceSearch !== null) {
                const queries = state.activeSettings.asyncState.ttsVoiceSearch || (state.activeSettings.asyncState.ttsVoiceSearch = Object.create(null));
                queries[voiceSearch] = target.value;
                applyTtsVoiceSearch(target);
                return;
            }
            const promptField = target.getAttribute('data-image-prompt-field');
            if (promptField !== null && target.tagName !== 'SELECT' && target.type !== 'checkbox') {
                const edited = controller.setImagePromptField(promptField, target.value, { render: false });
                const editor = state.activeSettings?.asyncState.imagePromptEditor;
                if (editor) {
                    showImagePromptStatus(root, editor);
                    if (edited?.ok) scheduleImagePromptSave(root);
                }
                return;
            }
            // 设置搜索只就地刷新结果列表，不写草稿、不整页重绘，保留输入焦点与软键盘。
            if (target.getAttribute('data-settings-search') !== null) {
                const list = root.querySelector('[data-settings-search-results]');
                const searchGlobal = options.global || globalThis;
                // 暗号：切换抠图设置的显示，重建搜索索引并重绘当前页。
                const unlocked = tryToggleMatteUnlock(target.value, searchGlobal);
                if (unlocked !== null) {
                    state.settingsSearchIndexCache = null;
                    if (state.activeSettings) {
                        cancelSearchIndexPrebuild(state.activeSettings);
                        state.activeSettings.searchIndex = null;
                        state.activeSettings.searchIndexBuilder = null;
                        scheduleSearchIndexPrebuild(state.activeSettings);
                    }
                    target.value = '';
                    rerenderSettings({ draftUnchanged: true });
                    const freshList = root.querySelector('[data-settings-search-results]');
                    if (freshList) freshList.innerHTML = `<div class="igs-settings-search-empty">${unlocked ? '已开启抠图设置。' : '已隐藏抠图设置。'}</div>`;
                    return;
                }
                const popupOn = tryTogglePopupBridge(target.value, searchGlobal);
                if (popupOn !== null) {
                    target.value = '';
                    const freshList = root.querySelector('[data-settings-search-results]');
                    if (freshList) freshList.innerHTML = `<div class="igs-settings-search-empty">${popupOn ? '已开启弹窗外放与数值状态栏。' : '已关闭弹窗外放与数值状态栏。'}</div>`;
                    return;
                }
                if (isMatteQueryBlocked(target.value, searchGlobal)) {
                    if (list) list.innerHTML = '<div class="igs-settings-search-empty">未找到相关设置，可尝试换一种说法。</div>';
                    return;
                }
                const matteOpen = isMatteUnlocked(searchGlobal);
                const index = target.value && String(target.value).trim() ? ensureSearchIndex() || SETTINGS_SEARCH_INDEX : SETTINGS_SEARCH_INDEX;
                // 提示词组编辑器只在内置 NAI 下渲染，外部图像来源不给找不到的入口。
                const nai = state.activeSettings?.draft?.bridge?.imageApi?.mode === 'nai';
                if (list) list.innerHTML = renderSettingsSearchResults(target.value,
                    index.filter(entry => (nai || !entry.target?.open?.includes('image-prompt-editor')) && (matteOpen || !isMatteEntry(entry))));
                return;
            }
            if (target.tagName === 'SELECT') return; // change handles dependent fields once
            if (target.getAttribute('data-chat-prompt-draft') !== null) {
                state.activeSettings.asyncState.chatPromptDraft = target.value;
                state.activeSettings.asyncState.chatPromptStatus = '有未保存的修改。';
                const status = root.querySelector('[data-result="chat-prompt"]');
                if (status) status.textContent = state.activeSettings.asyncState.chatPromptStatus;
                return;
            }
            const ttsBatch = target.getAttribute('data-tts-batch');
            if (ttsBatch) {
                const batches = state.activeSettings.asyncState.ttsBatch || (state.activeSettings.asyncState.ttsBatch = {});
                batches[ttsBatch] = { open: true, text: target.value };
                return;
            }
            if (target.getAttribute('data-prompt-rule-draft') !== null) {
                state.activeSettings.asyncState.promptRuleDraft = target.value;
                state.activeSettings.asyncState.promptRuleStatus = '有未保存的修改。';
                const status = root.querySelector('[data-result="prompt-rule"]');
                if (status) status.textContent = state.activeSettings.asyncState.promptRuleStatus;
                return;
            }
            // 状态栏位置拉杆：拖动中只挪小舞台，松手（change）才写草稿。
            if (target.type === 'range' && target.hasAttribute('data-hud-pos-axis')) {
                previewStatusHudPosition(target);
                return;
            }
            if (target.type === 'range' && target.hasAttribute('data-hud-avatar-axis')) {
                previewStatusHudAvatarFraming(target);
                return;
            }
            if (target.type === 'range' && target.getAttribute('data-path') === 'readerSettings.typewriter.sound.volume') {
                const label = root.querySelector('[data-range-value="readerSettings.typewriter.sound.volume"]');
                if (label) label.textContent = `${Math.round(Number(target.value) * 100)}%`;
                return;
            }
            if (target.type === 'color') return;
            const path = target.getAttribute('data-path');
            if (path) {
                if (target.tagName === 'TEXTAREA') updateCharCounts(root, path, target.value);
                controller.setValue(path, target.value, { liveInput: true });
                persistImmediateField(path, { debounce: true });
                return;
            }
            const statusAvatarChar = target.getAttribute('data-status-avatar-char');
            if (statusAvatarChar) {
                rememberAssetScope(state.activeSettings, getSillyTavernContext(options.global || globalThis));
                const assets = draftAssetLibrary(state.activeSettings, { collections: ASSET_CHARACTER_FIELDS, name: statusAvatarChar });
                const avatars = assets.statusAvatars || (assets.statusAvatars = {});
                if (Object.hasOwn(avatars, statusAvatarChar) || !['__proto__', 'constructor', 'prototype'].includes(statusAvatarChar)) {
                    avatars[statusAvatarChar] = target.value;
                    touchDraft();
                    state.activeSettings.snapshot.draft = state.activeSettings.draft;
                }
                return;
            }
            const wardrobeName = target.getAttribute('data-wardrobe-name');
            if (wardrobeName) {
                if (['__proto__', 'constructor', 'prototype'].includes(wardrobeName)) return;
                rememberAssetScope(state.activeSettings, getSillyTavernContext(options.global || globalThis));
                const assets = draftAssetLibrary(state.activeSettings, { collections: ['wardrobe'], name: wardrobeName });
                const wardrobe = assets.wardrobe && typeof assets.wardrobe === 'object' && !Array.isArray(assets.wardrobe)
                    ? assets.wardrobe : (assets.wardrobe = {});
                const entry = wardrobe[wardrobeName] && typeof wardrobe[wardrobeName] === 'object' && !Array.isArray(wardrobe[wardrobeName])
                    ? wardrobe[wardrobeName] : (wardrobe[wardrobeName] = { prompt: '' });
                entry.prompt = target.value;
                touchDraft();
                state.activeSettings.snapshot.draft = state.activeSettings.draft;
                return;
            }
            const dnaChar = target.getAttribute('data-dna-char');
            const dnaField = target.getAttribute('data-dna-field');
            if (dnaChar && dnaField) {
                // 角色 DNA 输入只更新草稿，关闭设置时统一保存；不重绘，避免丢焦点。
                if (!CHARACTER_DNA_EDIT_FIELDS.includes(dnaField) || ['__proto__', 'constructor', 'prototype'].includes(dnaChar)) return;
                rememberAssetScope(state.activeSettings, getSillyTavernContext(options.global || globalThis));
                const assets = draftAssetLibrary(state.activeSettings, { collections: ASSET_CHARACTER_FIELDS, name: dnaChar });
                const dnaMap = assets.characterDna && typeof assets.characterDna === 'object' && !Array.isArray(assets.characterDna)
                    ? assets.characterDna : (assets.characterDna = {});
                const entry = Object.hasOwn(dnaMap, dnaChar) && dnaMap[dnaChar] && typeof dnaMap[dnaChar] === 'object' ? dnaMap[dnaChar] : (dnaMap[dnaChar] = {});
                dnaMap[dnaChar] = editCharacterDnaField(entry, dnaField, target.value);
                touchDraft();
                state.activeSettings.snapshot.draft = state.activeSettings.draft;
                return;
            }
            const prefChar = target.getAttribute('data-precise-ref-char');
            const prefField = target.getAttribute('data-precise-ref-field');
            if (prefChar && (prefField === 'strength' || prefField === 'fidelity') && !['__proto__', 'constructor', 'prototype'].includes(prefChar)) {
                rememberAssetScope(state.activeSettings, getSillyTavernContext(options.global || globalThis));
                const assets = draftAssetLibrary(state.activeSettings, { collections: ASSET_CHARACTER_FIELDS, name: prefChar });
                const dnaMap = assets.characterDna && typeof assets.characterDna === 'object' && !Array.isArray(assets.characterDna)
                    ? assets.characterDna : (assets.characterDna = {});
                const entry = Object.hasOwn(dnaMap, prefChar) && dnaMap[prefChar] && typeof dnaMap[prefChar] === 'object' ? dnaMap[prefChar] : (dnaMap[prefChar] = {});
                const num = Number(target.value);
                dnaMap[prefChar] = editCharacterPreciseRef(entry, { [prefField]: num });
                const valEl = target.closest?.('.igs-pref-slider')?.querySelector?.('.igs-pref-val');
                if (valEl && Number.isFinite(num)) valEl.textContent = num.toFixed(2);
                touchDraft();
                state.activeSettings.snapshot.draft = state.activeSettings.draft;
                return;
            }
            // 原装迁移清单：服装名 / 别名 / 说明只改草稿，不重绘（保焦点），点「迁移」时才落盘。
            const migChar = target.getAttribute('data-mig-char');
            const migField = target.getAttribute('data-mig-field');
            if (migChar && migField) {
                const rows = state.activeSettings.asyncState.migrateRows;
                const row = Array.isArray(rows) ? rows.find((item) => item.character === migChar) : null;
                if (row) {
                    if (migField === 'words') row.words = splitMigrationWords(target.value);
                    else if (migField === 'name' || migField === 'note') row[migField] = String(target.value || '');
                    state.activeSettings.snapshot.draft = state.activeSettings.draft;
                }
                return;
            }
            const sceneBg = target.getAttribute('data-scene-bg');
            if (sceneBg) {
                controller.invoke('scene-set-bg-url:' + encodeURIComponent(sceneBg) + ':' + target.value);
                return;
            }
            const sceneTimeBg = target.getAttribute('data-scene-time-bg');
            const sceneTime = target.getAttribute('data-scene-time');
            const sceneWeatherBg = target.getAttribute('data-scene-weather-bg');
            const sceneWeather = target.getAttribute('data-scene-weather');
            if (sceneWeatherBg && sceneTime && sceneWeather) {
                controller.invoke('scene-set-weather-url:' + encodeURIComponent(sceneWeatherBg) + ':' + encodeURIComponent(sceneTime) + ':' + encodeURIComponent(sceneWeather) + ':' + target.value);
                return;
            }
            if (sceneTimeBg && sceneTime) {
                controller.invoke('scene-set-time-url:' + encodeURIComponent(sceneTimeBg) + ':' + encodeURIComponent(sceneTime) + ':' + target.value);
                return;
            }
            const outfitNoteChar = target.getAttribute('data-scene-outfit-note-char');
            if (outfitNoteChar) {
                controller.invoke('scene-set-outfit-note:' + [outfitNoteChar, target.getAttribute('data-scene-outfit-note')].map((v) => encodeURIComponent(v || '')).join(':') + ':' + target.value);
                return;
            }
            const outfitAvatarChar = target.getAttribute('data-scene-outfit-avatar-char');
            if (outfitAvatarChar) {
                controller.invoke('scene-set-outfit-avatar-url:' + [outfitAvatarChar, target.getAttribute('data-scene-outfit-avatar')].map((v) => encodeURIComponent(v || '')).join(':') + ':' + target.value);
                return;
            }
            const outfitChar = target.getAttribute('data-scene-outfit-char');
            if (outfitChar) {
                controller.invoke('scene-set-outfit-mood-url:' + [outfitChar, target.getAttribute('data-scene-outfit'), target.getAttribute('data-scene-outfit-mood')].map((v) => encodeURIComponent(v || '')).join(':') + ':' + target.value);
                return;
            }
            const sceneChar = target.getAttribute('data-scene-char');
            const sceneMood = target.getAttribute('data-scene-mood');
            if (sceneChar && sceneMood) {
                controller.invoke('scene-set-mood-url:' + encodeURIComponent(sceneChar) + ':' + encodeURIComponent(sceneMood) + ':' + target.value);
            }
        });
        root.addEventListener('change', (event) => {
            const target = event.target;
            const prefFileChar = target?.getAttribute?.('data-precise-ref-file');
            if (prefFileChar && target.type === 'file' && !['__proto__', 'constructor', 'prototype'].includes(prefFileChar)) {
                const file = target.files && target.files[0];
                try { target.value = ''; } catch { /* ignore */ }
                if (!file || !state.activeSettings) return;
                void importCharacterPreciseRefFile(prefFileChar, file, {
                    state,
                    options,
                    dialogs: settingsDialogs,
                    persistSettingsDraft,
                    rerenderSettings,
                });
                return;
            }
            const prefChar = target?.getAttribute?.('data-precise-ref-char');
            const prefField = target?.getAttribute?.('data-precise-ref-field');
            if (prefChar && prefField && !['__proto__', 'constructor', 'prototype'].includes(prefChar)) {
                rememberAssetScope(state.activeSettings, getSillyTavernContext(options.global || globalThis));
                const assets = draftAssetLibrary(state.activeSettings, { collections: ASSET_CHARACTER_FIELDS, name: prefChar });
                const dnaMap = assets.characterDna && typeof assets.characterDna === 'object' && !Array.isArray(assets.characterDna)
                    ? assets.characterDna : (assets.characterDna = {});
                const entry = Object.hasOwn(dnaMap, prefChar) && dnaMap[prefChar] && typeof dnaMap[prefChar] === 'object' ? dnaMap[prefChar] : (dnaMap[prefChar] = {});
                if (['enabled', 'forSprite', 'forCg', 'preferSameOutfit'].includes(prefField)) {
                    dnaMap[prefChar] = editCharacterPreciseRef(entry, { [prefField]: Boolean(target.checked) });
                    touchDraft();
                    state.activeSettings.snapshot.draft = state.activeSettings.draft;
                    persistSettingsDraft();
                    rerenderSettings();
                    return;
                }
                if (prefField === 'strength' || prefField === 'fidelity') {
                    dnaMap[prefChar] = editCharacterPreciseRef(entry, { [prefField]: Number(target.value) });
                    touchDraft();
                    state.activeSettings.snapshot.draft = state.activeSettings.draft;
                    persistSettingsDraft();
                    return;
                }
            }
            // 数值页「我的角色」的技能值输入：不进设置草稿，直接写聊天存档。
            if (target?.getAttribute?.('data-stats-expense') != null) {
                const rows = [...root.querySelectorAll('[data-stats-expense-row]')].map((row) => Object.fromEntries(['name', 'amount', 'every'].map((f) => [f, row.querySelector(`[data-stats-expense="${f}"]`)?.value ?? ''])));
                controller.invoke(`stats-op:expenses-save:${encodeURIComponent(JSON.stringify(rows))}`);
                return;
            }
            // 调查员档：只有换职业点公式要重绘（自填点数框出现/消失）；点数与职业名在 input 事件里就地更新。
            const cocDraft = state.activeSettings?.asyncState.cocDraft;
            if (cocDraft && cocDraft.stage === 'alloc' && target?.getAttribute) {
                if (target.getAttribute('data-coc-field') === 'occFormula') { cocDraft.occFormula = String(target.value); rerenderSettings(); return; }
                // 换职业：公式跟职业走，自选与已加的职业点清零，避免旧职业的点数留在非本职技能上。
                if (target.getAttribute('data-coc-field') === 'occId') {
                    const occ = cocOccupation(target.value);
                    cocDraft.occId = occ ? occ.id : '';
                    cocDraft.occupation = occ ? occ.name : '';
                    cocDraft.occFormula = occ ? occ.f : 'edu4';
                    cocDraft.occPicks = [];
                    for (const a of Object.values(cocDraft.alloc || {})) if (a) a.occ = 0;
                    rerenderSettings();
                    return;
                }
                const pickIndex = target.getAttribute('data-coc-pick');
                if (pickIndex != null) {
                    const picks = [...(cocDraft.occPicks || [])];
                    picks[Number(pickIndex)] = String(target.value);
                    cocDraft.occPicks = picks;
                    const own = cocOccSkills(cocOccupation(cocDraft.occId), picks);
                    if (own) for (const [k, a] of Object.entries(cocDraft.alloc || {})) if (a && !own.has(k)) a.occ = 0;
                    rerenderSettings();
                    return;
                }
                if (target.getAttribute('data-coc-occ') != null || target.getAttribute('data-coc-hobby') != null || target.getAttribute('data-coc-field') != null) return;
            }
            const heroSkill = target?.getAttribute?.('data-stats-hero-skill');
            if (heroSkill != null) {
                controller.invoke(`stats-op:hero-set:${encodeURIComponent(heroSkill)}|${String(target.value).trim()}`);
                return;
            }
            // 周期设置：三个数字框同写一条，取同组框的当前值。
            const cycleKey = target?.getAttribute?.('data-stats-cycle');
            if (cycleKey != null) {
                const vals = ['period', 'length', 'last'].map((f) => root.querySelector(`[data-stats-cycle="${cycleKey}"][data-cycle-field="${f}"]`)?.value ?? '');
                controller.invoke(`stats-op:cycle-set:${cycleKey}|${vals.join(',')}`);
                return;
            }
            // 特质「评定注意」：失焦即写聊天存档。
            const traitNote = target?.getAttribute?.('data-stats-trait-note');
            if (traitNote != null) {
                controller.invoke(`stats-op:trait-note:${encodeURIComponent(traitNote)}|${encodeURIComponent(String(target.value || ''))}`);
                return;
            }
            // 「编辑技能」的所属属性、熟练度下拉与新增输入框：同样直接写聊天存档。
            const skillAttr = target?.getAttribute?.('data-stats-skill-attr');
            if (skillAttr != null) {
                controller.invoke(`stats-op:skill-attr:${encodeURIComponent(skillAttr)}|${String(target.value)}`);
                return;
            }
            const skillTier = target?.getAttribute?.('data-stats-skill-tier');
            if (skillTier != null) {
                controller.invoke(`stats-op:skill-tier:${encodeURIComponent(skillTier)}|${String(target.value)}`);
                return;
            }
            // 选完之后常驻的 3+5 八格：换格直接写聊天存档。
            const heroSlot = target?.getAttribute?.('data-stats-hero-slot');
            if (heroSlot != null) {
                controller.invoke(`stats-op:hero-slot:${heroSlot}|${encodeURIComponent(String(target.value))}|${encodeURIComponent(target.getAttribute('data-stats-hero-slot-old') || '')}`);
                return;
            }
            const artistSelection = target?.getAttribute?.('data-artist-selection');
            if (artistSelection != null) {
                controller.setArtistSelection(artistSelection, target.value);
                return;
            }
            if (target?.getAttribute && state.activeSettings?.asyncState.imagePromptEditor) {
                const editor = state.activeSettings.asyncState.imagePromptEditor;
                const address = target.getAttribute('data-image-prompt-field');
                if (address !== null) {
                    controller.setImagePromptField(address, target.type === 'checkbox' ? target.checked : target.value, { render: 'auto' });
                    flushImagePromptSave(root);
                    return;
                }
                if (target.getAttribute('data-image-prompt-select') !== null) {
                    if (target.value) controller.invoke(`image-prompt:select:${encodeURIComponent(target.value)}`);
                    return;
                }
                const formatAdd = target.getAttribute('data-image-prompt-format-add');
                if (formatAdd !== null) {
                    const [group, ...rest] = formatAdd.split('|');
                    // 新添加的场合默认展开。
                    if (target.value && state.activeSettings) {
                        const asyncState = state.activeSettings.asyncState;
                        asyncState.advancedOpen = { ...(asyncState.advancedOpen || {}), [`perf-ip-occrow-${group}-${rest.join('|')}-${target.value}`]: true };
                    }
                    if (target.value) controller.invoke(`image-prompt:format-add:${encodeURIComponent(group)}:${encodeURIComponent(rest.join('|'))}:${encodeURIComponent(target.value)}`);
                    return;
                }
                const importId = target.getAttribute('data-image-prompt-import-choice');
                if (importId !== null) {
                    editor.state.importChoices[importId] = target.value; return;
                }
            }
            const profileKind = target?.getAttribute?.('data-model-profile-select');
            if (profileKind) {
                // 下拉选中即切换：写入草稿并落盘，后台任务随即改用新预设。
                if (!state.activeSettings) return;
                setModelProfileSelection(state.activeSettings, profileKind, target.value);
                if (target.value) controller.invoke(`model-profile:apply:${profileKind}`);
                return;
            }
            const modelSync = event.target && event.target.getAttribute ? event.target.getAttribute('data-model-sync') : '';
            if (modelSync) {
                controller.setValue(modelSync, event.target.value);
                persistImmediateField(modelSync);
                return;
            }
            // 角色学院 / 声线下拉：交给动作层写草稿并保存（input 监听不处理 SELECT）。
            const charSelect = event.target && event.target.getAttribute ? event.target : null;
            const charHouse = charSelect ? charSelect.getAttribute('data-char-house') : null;
            if (charHouse) {
                controller.invoke(`char-house:${encodeURIComponent(charHouse)}:${encodeURIComponent(charSelect.value || '')}`);
                return;
            }
            const charNameColor = charSelect ? charSelect.getAttribute('data-char-name-color') : null;
            if (charNameColor) {
                controller.invoke(`char-name-color:${encodeURIComponent(charNameColor)}:${encodeURIComponent(charSelect.value || '')}`);
                return;
            }
            // 声音库条目：改完（失焦或回车）才保存。
            const voiceFolder = charSelect?.getAttribute('data-tts-folder-move');
            if (voiceFolder) {
                controller.invoke(`tts-voice-folder-move:${voiceFolder}:${encodeURIComponent(charSelect.getAttribute('data-asset-name') || '')}:${encodeURIComponent(charSelect.value || '')}`);
                return;
            }
            const voiceLib = charSelect ? charSelect.getAttribute('data-tts-voice') : null;
            if (voiceLib) {
                controller.invoke(`tts-voice-edit:${voiceLib}:${charSelect.getAttribute('data-voice-index')}:${charSelect.getAttribute('data-voice-part')}:${encodeURIComponent(charSelect.value || '')}`);
                return;
            }
            const voiceField = !charSelect ? '' : charSelect.hasAttribute('data-char-voice') ? 'pack'
                : charSelect.hasAttribute('data-char-voice-pitch') ? 'pitch'
                    : charSelect.hasAttribute('data-char-voice-speed') ? 'speed'
                        : charSelect.hasAttribute('data-char-voice-tts') ? 'tts'
                            : charSelect.hasAttribute('data-char-voice-ttsThought') ? 'ttsThought'
                            : charSelect.hasAttribute('data-char-voice-ttsVolume') ? 'ttsVolume'
                                : charSelect.hasAttribute('data-char-voice-ttsSpeed') ? 'ttsSpeed'
                                    : charSelect.hasAttribute('data-char-voice-ttsThoughtSpeed') ? 'ttsThoughtSpeed'
                                        : charSelect.hasAttribute('data-char-voice-ttsThoughtVolume') ? 'ttsThoughtVolume'
                                : charSelect.hasAttribute('data-char-voice-ttsGender') ? 'ttsGender'
                                : charSelect.hasAttribute('data-char-voice-ttsStyle') ? 'ttsStyle' : '';
            if (voiceField) {
                const voiceChar = charSelect.getAttribute(voiceField === 'pack' ? 'data-char-voice' : `data-char-voice-${voiceField}`) || '';
                controller.invoke(`char-voice:${voiceField}:${encodeURIComponent(voiceChar)}:${encodeURIComponent(charSelect.value || '')}`);
                return;
            }
            const creatureChar = charSelect ? charSelect.getAttribute('data-char-creature') : null;
            if (creatureChar) {
                const creatureField = charSelect.getAttribute('data-creature-field') || '';
                const creatureValue = charSelect.type === 'checkbox' ? String(charSelect.checked) : charSelect.value || '';
                controller.invoke(`char-creature:${creatureField}:${encodeURIComponent(creatureChar)}:${encodeURIComponent(creatureValue)}`);
                return;
            }
            // 角色立绘高度：输完（失焦或回车）才保存，打字途中不重绘。
            const heightChar = charSelect ? charSelect.getAttribute('data-char-height') : null;
            if (heightChar) {
                controller.invoke(`char-height:${encodeURIComponent(heightChar)}:${encodeURIComponent(charSelect.value || '')}`);
                return;
            }
            // 素材「移到文件夹」只改本地界面归类，不写入设置草稿。
            const folderMoveKind = event.target && event.target.getAttribute ? event.target.getAttribute('data-asset-folder-move') : '';
            if (folderMoveKind) {
                const assetName = event.target.getAttribute('data-asset-name') || '';
                controller.invoke(`asset-folder-move:${folderMoveKind}:${encodeURIComponent(assetName)}:${encodeURIComponent(event.target.value)}`);
                return;
            }
            const reviewChar = event.target && event.target.getAttribute ? event.target.getAttribute('data-outfit-review-char') : '';
            if (reviewChar) {
                if (!event.target.value) return;
                const reviewWord = event.target.getAttribute('data-outfit-review-word') || '';
                controller.invoke(`outfit-review-assign:${[reviewChar, reviewWord, event.target.value].map((value) => encodeURIComponent(value || '')).join(':')}`);
                return;
            }
            const moodReviewWord = event.target && event.target.getAttribute ? event.target.getAttribute('data-mood-review-word') : '';
            if (moodReviewWord) {
                if (!event.target.value) return;
                controller.invoke(`mood-review-assign:${encodeURIComponent(moodReviewWord)}:${encodeURIComponent(event.target.value)}`);
                return;
            }
            const formChar = event.target && event.target.getAttribute ? event.target.getAttribute('data-outfit-form-char') : '';
            if (formChar) {
                controller.invoke(`scene-set-outfit-form:${[formChar, event.target.getAttribute('data-outfit-form') || '', event.target.value, event.target.getAttribute('data-outfit-form-field') || 'gender'].map((value) => encodeURIComponent(value || '')).join(':')}`);
                return;
            }
            const wardrobeChar = event.target && event.target.getAttribute ? event.target.getAttribute('data-outfit-wardrobe-char') : '';
            if (wardrobeChar) {
                const wardrobeOutfit = event.target.getAttribute('data-outfit-wardrobe') || '';
                controller.invoke(`scene-set-outfit-wardrobe-url:${[wardrobeChar, wardrobeOutfit, event.target.value].map((value) => encodeURIComponent(value || '')).join(':')}`);
                return;
            }
            // 一键档位条的「适配世界」下拉：转成 worldview:<id> 动作，未就绪的世界观由动作层拒绝。
            if (event.target && event.target.getAttribute && event.target.getAttribute('data-worldview-select') !== null) {
                controller.invoke('worldview:' + String(event.target.value || ''));
                return;
            }
            if (event.target && event.target.getAttribute && event.target.getAttribute('data-carry-phone') !== null) {
                controller.invoke(event.target.checked ? 'carry-phone:on' : 'carry-phone:off');
                return;
            }
            if (event.target && event.target.getAttribute && event.target.getAttribute('data-carry-phone-prompt') !== null) {
                controller.invoke('carry-phone-prompt:' + encodeURIComponent(String(event.target.value || '')));
                return;
            }
            const horrorKind = event.target && event.target.getAttribute ? event.target.getAttribute('data-horror-select') : null;
            if (horrorKind === 'style' || horrorKind === 'gore') {
                controller.invoke(`horror-${horrorKind}:` + String(event.target.value || ''));
                return;
            }
            const path = event.target && event.target.getAttribute ? event.target.getAttribute('data-path') : '';
            // 3+5 技能下拉选了「自定义…」：不写草稿，交给弹框流程（取消时重绘恢复原值）。
            const pickSlot = target?.getAttribute?.('data-stats-pick-slot');
            if (pickSlot && target.value === BUILD_CUSTOM_OPTION) {
                controller.invoke(`stats-build-pick-custom:${pickSlot}`);
                return;
            }
            if (path) noteRecentChange(target, path);
            if (event.target && event.target.type === 'range' && !/^readerSettings\.(typewriter\.sound\.|statusHud\.position\.|statusHud\.avatar(ShiftX|ShiftY|Zoom)$)/.test(path || '')) return;
            if (!path) return;
            controller.setValue(path, target.value, { liveInput: target.tagName !== 'SELECT' && target.type !== 'color' });
            persistImmediateField(path);
        });
        // 点下拉菜单（⋯、＋）以外的地方，把开着的菜单收起。
        root.addEventListener('click', (event) => {
            const target = event.target;
            if (!root.querySelectorAll) return;
            for (const menu of root.querySelectorAll('details.igs-add-menu[open]')) {
                if (!(target && typeof menu.contains === 'function' && menu.contains(target))) menu.open = false;
            }
        }, true);
        const pointerDown = () => { settingsPointerDown = true; };
        const pointerUp = () => {
            settingsPointerDown = false;
            // 让这次点击先落到按钮上，再补刷搁着的缩略图。
            (doc.defaultView || globalThis).setTimeout(flushDeferredImageRefresh, 0);
        };
        // 工具栏「按钮管理」：按住 ☰ 拖动换行，松手提交顺序；没拖动时仍按点击上移处理。
        let btnDrag = null;
        const btnRowId = (row) => {
            const handle = row && row.querySelector ? row.querySelector('.igs-btn-mgr-handle') : null;
            return handle ? String(handle.getAttribute('data-action') || '').replace(/^toolbar-move-up:/, '') : '';
        };
        root.addEventListener('pointerdown', (event) => {
            const handle = event.target && event.target.closest ? event.target.closest('.igs-btn-mgr-handle') : null;
            const row = handle && handle.closest('.igs-btn-mgr-row');
            if (row && row.parentNode) btnDrag = { row, list: row.parentNode, startY: Number(event.clientY) || 0, moved: false };
        });
        root.addEventListener('pointermove', (event) => {
            if (!btnDrag) return;
            const y = Number(event.clientY) || 0;
            if (!btnDrag.moved && Math.abs(y - btnDrag.startY) < 6) return;
            btnDrag.moved = true;
            if (event.cancelable) event.preventDefault();
            for (const other of btnDrag.list.children) {
                if (other === btnDrag.row) continue;
                const rect = other.getBoundingClientRect();
                if (y < rect.top || y > rect.bottom) continue;
                btnDrag.list.insertBefore(btnDrag.row, y < rect.top + rect.height / 2 ? other : other.nextSibling);
                break;
            }
        });
        const btnDragEnd = () => {
            const drag = btnDrag;
            btnDrag = null;
            if (!drag || !drag.moved) return;
            const swallow = (event) => { event.stopPropagation(); event.preventDefault(); };
            root.addEventListener('click', swallow, true);
            (doc.defaultView || globalThis).setTimeout(() => root.removeEventListener('click', swallow, true), 0);
            controller.invoke('toolbar-reorder:' + Array.from(drag.list.children, btnRowId).filter(Boolean).join(','));
        };
        root.addEventListener('pointerup', btnDragEnd);
        root.addEventListener('pointercancel', btnDragEnd);
        root.addEventListener('pointerdown', pointerDown, true);
        root.addEventListener('pointerup', pointerUp, true);
        root.addEventListener('pointercancel', pointerUp, true);
        // 草稿修订号：只在实际编辑类事件时递增，避免点击空白、搜索框或展开折叠破坏整理缓存；
        // 通过 controller 触发的写操作已各自调用 touchDraft()。
        const DRAFT_EVENTS = ['input', 'change', 'paste', 'cut', 'drop', 'compositionend'];
        const PURE_NAV = '[data-cat],[data-page],[data-tab],[data-image-subtab],[data-reader-subtab],[data-scene-subtab],[data-setting-go],[data-recent-path],[data-nav-toggle],[data-settings-search],summary';
        for (const type of DRAFT_EVENTS) {
            root.addEventListener(type, (event) => {
                const el = event.target;
                if (el && typeof el.closest === 'function' && el.closest(PURE_NAV) && !el.closest('[data-action]')) return;
                touchDraft();
            }, true);
        }
        // toggle 不冒泡，用捕获阶段记住「高级」折叠区的展开状态，避免重渲染后被收起。
        root.addEventListener('toggle', (event) => {
            const target = event.target;
            if (target && target.classList && target.classList.contains('igs-add-menu')) {
                placeRowMenu(target, doc.defaultView || globalThis);
                if (!target.open) flushDeferredImageRefresh();
            }
            const key = target && target.getAttribute ? target.getAttribute('data-advanced') : '';
            if (!key || !state.activeSettings || !state.activeSettings.asyncState) return;
            const asyncState = state.activeSettings.asyncState;
            asyncState.advancedOpen = { ...(asyncState.advancedOpen || {}), [key]: target.open === true };
            // 世界书筛选：首次展开时读当前启用的书，之后重绘不再自动读；收起不重绘。
            if (key === WORLD_INFO_FILTER_GROUP) {
                if (target.open) handleSettingsAction('wi-filter:open').catch(() => {});
                return;
            }
            if (key.startsWith('image-prompt-') || key.startsWith('perf-ip-')) {
                if (!target.open) flushImagePromptSave(root);
                // 折叠的组不渲染内容：展开时重绘一次补出内容。
                else if (key.startsWith('image-prompt-group-')) rerenderSettings({ draftUnchanged: true });
            }
            // 敌人立绘管理折叠时不渲染行：展开时重绘一次补出内容。
            if (key === 'combat-enemy-sprites' && target.open) rerenderSettings({ draftUnchanged: true });
            // 角色「编辑」折叠（含整张特质候选表）收起时不渲染：展开时重绘一次补出内容。
            if ((key === 'stats-hero-edit' || key.startsWith('stats-edit-')) && target.open && !target.querySelector('summary ~ *')) rerenderSettings({ draftUnchanged: true });
        }, true);
        root.addEventListener('keydown', (event) => {
            if (onboarding.keydown(event, doc)) return;
            const recording = state.activeSettings && state.activeSettings.asyncState && state.activeSettings.asyncState.shortcutRecording;
            if (recording) {
                event.preventDefault();
                event.stopPropagation();
                if (event.key === 'Escape') {
                    state.activeSettings.asyncState.shortcutRecording = '';
                    rerenderSettings();
                    return;
                }
                const combo = eventToShortcut(event);
                if (combo) controller.invoke(`shortcut-set:${recording}:${combo}`);
                return;
            }
            if (event.key === 'Escape') {
                event.preventDefault();
                if (isNavOpen(root)) { setNavOpen(root, false); return; }
                controller.close();
            }
        });

        const domState = {
            root,
            doc,
            overlay: null,
            viewportHandler: null,
            viewportWindow: null,
            viewportRaf: null,
            dispose() {
                detachSettingsViewportEvents(domState);
            },
        };
        return domState;
    }

    // 「最近改过」：用户改了某一项时记一笔（path / 标签 / 所在页）。只在事件里写，失败静默。
    function noteRecentChange(target, path) {
        try {
            const current = state.activeSettings;
            if (!current || !path) return;
            const label = settingsRecentLabel(target);
            if (!label) return;
            recordSettingsRecent((options.global || globalThis).localStorage, { path, label, page: currentSettingsPage(current) });
        } catch { /* 记录失败不影响设置本身 */ }
    }

    // 重绘会沿用上一页的滚动位置，跳到别的分页后停在随机位置：这里改为滚到目标项并闪一下，找不到就回顶部。
    function revealSetting(entry) {
        const root = state.activeSettings && state.activeSettings.dom && state.activeSettings.dom.root;
        const body = root && root.querySelector('.igs-settings-body');
        if (!body) return;
        const node = findSettingNode(body, entry);
        if (!node || typeof node.getBoundingClientRect !== 'function' || typeof body.getBoundingClientRect !== 'function') {
            body.scrollTop = 0;
            return;
        }
        body.scrollTop = Math.max(0, body.scrollTop + node.getBoundingClientRect().top - body.getBoundingClientRect().top - 48);
        if (!node.classList) return;
        node.classList.add('igs-settings-search-flash');
        (options.global || globalThis).setTimeout(() => node.classList.remove('igs-settings-search-flash'), 1600);
    }

    function updateMountedSettings(snapshot) {
        const current = state.activeSettings;
        if (!current || !current.dom || !current.dom.root) return;
        // 输入弹窗期间保留真实输入节点；整页重建会反复关闭、唤起手机软键盘。
        if (settingsDialogs.hasTextInput()) return;
        const container = current.dom.root;
        const prevBody = container.querySelector('.igs-settings-body');
        const scrollTop = prevBody ? prevBody.scrollTop : 0;
        const focus = captureSettingsFocus(container);
        // 遮罩层带全屏 backdrop-filter 与焦散动画：重绘只换遮罩里的内容，遮罩节点本身留着，
        // 免得每次改设置都重建一次全屏模糊合成层、焦散动画从头播。
        // 兜底遮罩（宿主不解析 innerHTML 时手搭的）不复用，仍按旧路整块重建。
        const prevOverlay = current.dom.overlayParsed && current.dom.overlay && current.dom.overlay.parentNode === container
            ? current.dom.overlay : null;
        const shell = settingsShellHtml.get(snapshot);
        if (prevOverlay && shell) {
            prevOverlay.setAttribute('data-igs-settings-theme', shell.theme);
            if (settingsLowQuality(current.draft)) prevOverlay.setAttribute('data-igs-quality', 'low');
            else prevOverlay.removeAttribute('data-igs-quality');
            if (canMorph(prevOverlay)) morphChildren(prevOverlay, shell.html);
            else prevOverlay.innerHTML = shell.html;
        } else {
            clearChildren(container);
            container.innerHTML = snapshot.html;
            current.dom.overlay = container.querySelector('#igs-unified-settings');
            current.dom.overlayParsed = Boolean(current.dom.overlay);
        }
        if (!current.dom.overlay) {
            current.dom.overlay = buildFallbackSettingsOverlay(container.ownerDocument || getRootDocument(options.global), snapshot, {
                version: options.version,
                renderSettingsBody,
            });
            if (current.dom.overlay) container.appendChild(current.dom.overlay);
        }
        if (current.dom.overlay) {
            attachSettingsViewportEvents(current.dom, current.dom.overlay);
        }
        // 换了页面就回到顶部，同一页内重绘沿用滚动位置。
        const pageChanged = current.renderedPage !== snapshot.page;
        current.renderedPage = snapshot.page;
        const nextBody = container.querySelector('.igs-settings-body');
        if (nextBody && pageChanged) nextBody.scrollTop = 0;
        else if (nextBody && scrollTop) nextBody.scrollTop = scrollTop;
        restoreTtsVoiceSearch(container, current.asyncState.ttsVoiceSearch);
        restoreSettingsFocus(container, focus);
        remountSettingsNotice(container, current.notice);
        remountSettingsProgress(container);
        settingsDialogs.remount(container);
        onboarding.mountInSettings(container);
    }

    // 保存失败或动作抛异常时在面板内提示原因；面板重绘时由 updateMountedSettings 补回。
    function reportSettingsFailure(result) {
        const message = describeSettingsFailure(result);
        if (!message) return;
        if (result && result.thrown) console.warn('[IGS] 设置操作失败', result.thrown);
        showSettingsNotice(message);
    }

    function showSettingsNotice(message) {
        const current = state.activeSettings;
        if (!current || !message) return;
        const notice = { message, until: Date.now() + SETTINGS_NOTICE_MS };
        current.notice = notice;
        remountSettingsNotice(current.dom && current.dom.root, notice);
        setTimeout(() => {
            if (state.activeSettings !== current || current.notice !== notice) return;
            current.notice = null;
            remountSettingsNotice(current.dom && current.dom.root, null);
        }, SETTINGS_NOTICE_MS);
    }

    return {
        settingsInteracting, openSettings, syncSettingsStagePause, rerenderSettings, closeSettings,
        persistSettingsDraft, reportSettingsFailure, renderImageJobLogList, renderLlmCallLogList,
        withCharacterDnaDraftSync: target => {
            const wrapped = withCharacterDnaDraftSync(target, () => state.activeSettings);
            if (!wrapped) return wrapped;
            return {
                ...wrapped,
                save(dna) { const result = wrapped.save(dna); if (result?.ok === true) touchDraft(); return result; },
                saveOutfit(clothing) { const result = wrapped.saveOutfit(clothing); if (result?.ok === true && result.created) touchDraft(); return result; },
            };
        },
    };
}

// 窄屏分类抽屉的开关记在 #igs-unified-settings 的 data-igs-nav 上，整页重绘（只换内部）不会丢。
function navHost(root) {
    return root && typeof root.querySelector === 'function' ? root.querySelector('#igs-unified-settings') : null;
}

function isNavOpen(root) {
    const host = navHost(root);
    return Boolean(host && host.getAttribute('data-igs-nav') === 'open');
}

function setNavOpen(root, open) {
    const host = navHost(root);
    if (!host) return;
    if (open) host.setAttribute('data-igs-nav', 'open');
    else host.removeAttribute('data-igs-nav');
}

// note：大图底部的一行说明，比如淡色借图「这一格还没有自己的图」。
function showSpritePreviewOverlay(root, url, note = '') {
    if (!root || !url) return;
    // 挂到设置面板的全屏容器 #igs-unified-settings（position:fixed + 视口变量，已知正常全屏），
    // 而非 doc.body —— 移动端宿主把 body 设为 position:fixed 且高度坍缩，挂 body 会被裁成顶部一条。
    const host = (root.id === 'igs-unified-settings' ? root : root.querySelector && root.querySelector('#igs-unified-settings'))
        || root;
    const doc = root.ownerDocument || root;
    const existing = host.querySelector ? host.querySelector('#igs-sprite-preview-overlay') : null;
    if (existing) existing.remove();
    const overlay = doc.createElement('div');
    overlay.id = 'igs-sprite-preview-overlay';
    overlay.className = 'igs-sprite-preview-overlay';
    const img = doc.createElement('img');
    img.className = 'igs-sprite-preview-img';
    img.src = url;
    overlay.appendChild(img);
    if (note) {
        const caption = doc.createElement('div');
        caption.className = 'igs-sprite-preview-note';
        caption.textContent = note;
        overlay.appendChild(caption);
    }
    overlay.addEventListener('click', () => overlay.remove());
    host.appendChild(overlay);
}
