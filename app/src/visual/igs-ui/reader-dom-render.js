import { syncLive2dStage } from './live2d-stage.js';
import { normalizeFrameRadius } from '../../schemas/reader-mode.js';
import { DIALOG_SKIN_MAGIC_ACADEMY, magicHouseFor, magicHouseVars } from './dialog-theme-css-skins.js';
import { DIALOG_SKIN_MERMAID, mermaidToneVars } from './dialog-theme-mermaid.js';
import { DIALOG_SKIN_FOLIO, folioThemeVars, normalizeFolioTone, resolveFolioTone } from './dialog-theme-folio.js';
import { syncReaderFeatureStyles } from './reader-lazy-styles.js';
import { resolveSpeakerMagicHouse } from './magic-house.js';
import { normalizeSkinDialogScale } from './dialog-skin-frame.js';
import { RECORD_ICONS } from './record-icons.js';
import { SETTINGS_NAV_GROUPS } from './settings-pages.js';
import { combatBattleOn, normalizeCombatExpansionSettings } from './combat-settings.js';
import { resolveOriginBinding } from './origin-panel.js';
import { ORIGINAL_READER_ICONS, ORIGINAL_READER_TOOLBAR_BUTTONS } from './original-reader-source.js';
import { DIALOG_ONLY_BUTTONS, TOOLBAR_ACTIONS } from './reader-host-constants.js';
import { normalizeDialogBarAlign, normalizeDialogBarButtons, normalizeToolbarSplit, applySpriteDisplayScale, renderDialogueHtml, resolveActiveTheme, resolveSpriteLayout, spriteHeightLayoutKey } from './settings-normalize.js';
import { ensureImageLoadingSpinner, ensureImageEmptyPlaceholder, isImageRetryTap, getOwnerWindow, readElementHeight, readElementWidth, removeImageEmptyPlaceholder, removeImageLoadingSpinner } from './reader-dom-utils.js';
import { applyTransparentGlassMaterial } from '../../styles/glass-material.js';
import { resolveStatusHudScale, resolveStatusHudLocationScale, NSFW_VEIL_LEVEL_STYLE, normalizeStatusHudPosition, normalizeStatusHudSettings } from '../../data/shujuku/status-hud-model.js';
import { computeLineHeight, igsDebug } from './reader-value-utils.js';

import { applyReaderModeRuntime } from './reader-runtime.js';
import { applyTypewriterEffect, cancelTypewriter } from './typewriter-runtime.js';
import { applyVoiceBark } from './voice-bark.js';
import { applyTts, cancelPendingTts, normalizeTtsSettings } from './tts.js';
import { getWaitStageGamePack } from './wait-stage-games-api.js';
import { resolveSpriteBaseScale } from './sprite-height.js';
import { applyStageShakeEffect } from './stage-shake-runtime.js';
import { playCameraImpactSfx } from './camera-impact.js';
import { normalizeFxSoundSettings } from './fx-settings.js';
import { normalizeSpriteMotionSettings, normalizeStageCastSettings } from './stage-direction-settings.js';
import { applyFxToDom, repositionFxSymbols } from './fx-runtime.js';
import { applyDanmakuToDom } from './danmaku-runtime.js';
import { feedMarksForSnapshot } from './feed-extras.js';
import { applyItemMentionMarkup, itemMentionsOf, renderItemFx, showItemMention } from './fx-item-render.js';
import { renderBattleFx } from './fx-battle-render.js';
import { renderGrowthFx } from './combat-growth-fx.js';
import { renderCheckBadges } from './combat-check-badge.js';
import { repositionBattleImpacts } from './fx-battle.js';
import { renderDailyFx } from './fx-daily.js';
import { enabledPackIds } from './fx-daily-model.js';
import { audioCuesOf } from './fx-camera-gate.js';
import { FALLBACK_HEAD, HEAD_ASPECT, peekSpriteHead, probeSpriteHead, resolveSpriteHead, spriteBackgroundSize, spriteWidthPercent } from './fx-anchor.js';
import { applyCreatureScale, applyGiantLayer, creatureDisplayProfileOf, giantAsideCenter, placeCreature, posXForCenterPct, setCreatureFloat, syncCastFloat } from './creature-layout.js';
import { applyWeatherFx, resolveWeatherFxTime } from './weather-fx-runtime.js';
import { applySceneGrade } from './scene-grade.js';
import { applyStageDirection, cancelCgReveal, decodeSpriteImage, revealCgImage } from './stage-direction-runtime.js';
import { applyCastToDom, castDuoAttr, castRomanceAttr, castSlotKey, clearCastDom, isCastAlignEnabled, isCastCollapsed, isCastRomanceDuoEnabled, isStageCastEnabled, layoutCastSlots, resolveCastCapacity, resolveCastRomanceMode, resolveCastRomanceTarget, isCastLeanEnabled, markCalledCast, playCastBeats, resolveCastPosePlan, resolveCastReactPage, applySpeakerFlip, castStageEntrances, castKeyOfSnapshot, resolveSpeakerPose } from './stage-cast-render.js';
import { BACK_HINT_DEFAULT, SPRITE_BACK_SCALE, cancelSpriteTurn, playSpriteTurn } from './sprite-turn.js';
import { applySavedCastSlot } from './cast-slot-edit.js';
import { spriteIdentity } from '../../scene/character-outfits.js';
import { planCastLayouts, playSpeakerCastMotion, playSpeakerMove, resolveCastHandoff } from './stage-cast-motion.js';
import { prefersReducedMotion } from './reduced-motion.js';
import { applyRenderQualityToDom } from './render-quality.js';
import { applyRomanceToDom } from './romance-runtime.js';
import { applyMetaFx } from './meta-runtime.js';
import { applyCgPortrait } from './cg-portrait.js';
import { applySceneAudio } from './scene-audio.js';
import { applyBgmNoteToDom } from './bgm-note.js';
import { isConfessionLine } from './bgm-library.js';
import { applyTextFxMarkup, armTextFx, disarmTextFx } from './text-fx.js';
import { dialogTextEffectCss } from './dialog-text-effect.js';
import { fitBilingualRuby, isBilingualRuby, normalizeBilingualSettings, renderBilingualHtml, resolveBilingualDisplay } from './bilingual-text.js';
import { getReferenceDialogTypography, preloadDialogFonts, resolveDialogFontMetrics } from './dialog-theme-typography.js';
import { loadCustomFonts, registerCustomFonts } from '../../media/custom-fonts.js';
import { clearSpriteOutfitSwap, isFormOutfit, isOutfitSwap, playSpriteFormShift, spriteLookOf } from './sprite-outfit-swap.js';
import { spriteEnhanceFilter } from './sprite-enhance.js';
import { cgSizeForMode, EMBEDDED_PHONE_MAX_WIDTH, isPortraitTouchWindow } from '../../generated-images/illustration/auto-illustration-service.js';
import { applyClickWaitMark } from './click-wait-mark.js';
import { applyHorrorDread, resolveHorrorDread } from './horror-dread.js';
import { resolveHorrorTypewriterLevel } from './typewriter-horror.js';
import { isUnderwaterScene } from './typewriter-underwater.js';
import { applyHtmlCardToDom } from './html-card-layer.js';
import { applyChatToDom } from './chat-layer.js';
import { comicContentKey, dialogRenderSettings, isComicModeActive } from './comic-settings.js';
import { applyMangaBack } from './manga-back.js';
import { applyCrowdFx } from './crowd-fx.js';
import { applyComicToDom, finishComicReveal, isComicGhostTarget, relayoutComic } from './comic-bubble.js';
import { normalizeSystemRoleSettings } from './system-role.js';
import { applyDialogSkinAssets, isClassicDialogSkin, isGradientVeilDialogSkin, isMaterialDialogSkin, supportsDialogAutoHeight, normalizeClassicDialogWidthPercent } from './classic-dialog-skin.js';
import { syncDialogSkinStyle } from './dialog-skin-style.js';
import { gradientVeilColorToRgba, normalizeGradientVeil } from './gradient-veil-dialog-skin.js';

// 直播全屏（layout=full）时点在舞台左半边。
export function isLiveFullLeftTap(root, clientX) {
    if (!root || typeof root.getAttribute !== 'function' || !root.getAttribute('data-igs-live-full') || !Number.isFinite(clientX)) return false;
    const rect = typeof root.getBoundingClientRect === 'function' ? root.getBoundingClientRect() : null;
    return Boolean(rect && rect.width > 0 && clientX < rect.left + rect.width / 2);
}

export function isBackgroundLeftTap(root, clientX) {
    if (!root || !Number.isFinite(clientX)) return false;
    const rect = typeof root.getBoundingClientRect === 'function' ? root.getBoundingClientRect() : null;
    return Boolean(rect && rect.width > 0 && clientX >= rect.left && clientX < rect.left + rect.width / 2);
}

export function createReaderButton(doc, id, title, html) {
    const button = doc.createElement('button');
    button.id = `igs-btn-${id}`;
    button.className = 'igs-icon-btn';
    button.type = 'button';
    button.setAttribute('data-act', id);
    button.setAttribute('title', title);
    button.setAttribute('aria-label', title);
    button.innerHTML = html;
    return button;
}

function addClasses(element, classNames) {
    if (!element) return;
    const current = String(element.className || '').split(/\s+/).filter(Boolean);
    const next = new Set(current);
    for (const name of String(classNames || '').split(/\s+/).filter(Boolean)) next.add(name);
    element.className = Array.from(next).join(' ');
}

function ensureReaderLayer(doc, overlay, id, className, beforeNode = null) {
    if (!doc || !overlay || typeof doc.createElement !== 'function') return null;
    let layer = overlay.querySelector ? overlay.querySelector(`#${id}`) : null;
    if (!layer) {
        layer = doc.createElement('div');
        layer.id = id;
        layer.className = className;
        if (beforeNode && beforeNode.parentNode === overlay && typeof overlay.insertBefore === 'function') {
            overlay.insertBefore(layer, beforeNode);
        } else if (typeof overlay.appendChild === 'function') {
            overlay.appendChild(layer);
        }
    } else {
        addClasses(layer, className);
    }
    return layer;
}

export function normalizeReaderStableLayers(overlay) {
    if (!overlay || !overlay.ownerDocument) return overlay;
    const doc = overlay.ownerDocument;
    addClasses(overlay, 'igs-stage');

    let motionLayer = overlay.querySelector ? overlay.querySelector('#igs-stage-motion') : null;
    if (!motionLayer && typeof doc.createElement === 'function') {
        motionLayer = doc.createElement('div');
        motionLayer.id = 'igs-stage-motion';
        const firstChild = overlay.firstChild || null;
        if (firstChild && typeof overlay.insertBefore === 'function') overlay.insertBefore(motionLayer, firstChild);
        else if (typeof overlay.appendChild === 'function') overlay.appendChild(motionLayer);
        const movableIds = ['igs-bg-blur', 'igs-bg', 'igs-cast', 'igs-sprite', 'igs-effect-layer', 'igs-effect-front-layer', 'igs-click-layer', 'igs-option-layer', 'igs-dialog-layer', 'igs-toolbar-layer', 'igs-db-layer', 'igs-status-hud'];
        for (const id of movableIds) {
            const node = overlay.querySelector ? overlay.querySelector(`#${id}`) : null;
            if (node && node !== motionLayer && node.parentNode === overlay && typeof motionLayer.appendChild === 'function') motionLayer.appendChild(node);
        }
    }

    const bgBlur = overlay.querySelector ? overlay.querySelector('#igs-bg-blur') : null;
    const bg = overlay.querySelector ? overlay.querySelector('#igs-bg') : null;
    const sprite = overlay.querySelector ? overlay.querySelector('#igs-sprite') : null;
    addClasses(bgBlur, 'igs-background-layer igs-background-blur-layer');
    addClasses(bg, 'igs-background-layer');
    addClasses(sprite, 'igs-character-layer');
    // 天气演出双层：后景 #igs-effect-layer（背景之上、立绘之下）、前景 #igs-effect-front-layer（立绘之上、对话层之下），层级由 z-index 决定。
    const fxParent = motionLayer || overlay;
    const fxBefore = overlay.querySelector ? overlay.querySelector('#igs-click-layer') : null;
    ensureReaderLayer(doc, fxParent, 'igs-effect-layer', 'igs-effect-layer', fxBefore);
    ensureReaderLayer(doc, fxParent, 'igs-effect-front-layer', 'igs-effect-front-layer', fxBefore);

    if (motionLayer) {
        const movableIds =['igs-bg-blur', 'igs-bg', 'igs-cast', 'igs-sprite', 'igs-effect-layer', 'igs-effect-front-layer', 'igs-click-layer', 'igs-option-layer', 'igs-dialog-layer', 'igs-toolbar-layer', 'igs-db-layer', 'igs-status-hud'];
        for (const id of movableIds) {
            const node = overlay.querySelector ? overlay.querySelector(`#${id}`) : null;
            if (node && node !== motionLayer && node.parentNode === overlay && typeof motionLayer.appendChild === 'function') {
                motionLayer.appendChild(node);
            }
        }
    }
    if (sprite && sprite.parentNode) ensureReaderLayer(doc, sprite.parentNode, 'igs-cast', 'igs-cast-layer', sprite);

    const optionBubbles = overlay.querySelector ? overlay.querySelector('#igs-option-bubbles') : null;
    const dialog = overlay.querySelector ? overlay.querySelector('#igs-dialog') : null;
    const toolbar = overlay.querySelector ? overlay.querySelector('#igs-ctrl-bar') : null;
    addClasses(toolbar, 'igs-toolbar');
    const optionLayer = ensureReaderLayer(doc, overlay, 'igs-option-layer', 'igs-choice-layer', dialog || toolbar);
    const dialogLayer = ensureReaderLayer(doc, overlay, 'igs-dialog-layer', 'igs-dialogue-layer', toolbar);
    const toolbarLayer = ensureReaderLayer(doc, overlay, 'igs-toolbar-layer', 'igs-hud-layer');
    ensureReaderLayer(doc, overlay, 'igs-db-layer', 'igs-system-layer');
    if (overlay.querySelector && !overlay.querySelector('#igs-status-hud')) {
        const statusHud = doc.createElement('div');
        statusHud.id = 'igs-status-hud';
        statusHud.setAttribute('hidden', '');
        overlay.appendChild(statusHud);
    }

    if (optionBubbles && optionLayer && optionBubbles.parentNode !== optionLayer) optionLayer.appendChild(optionBubbles);
    if (dialog && dialogLayer && dialog.parentNode !== dialogLayer) dialogLayer.appendChild(dialog);
    const existingGradientVeil = overlay.querySelector ? overlay.querySelector('#igs-gradient-veil') : null;
    const gradientVeil = existingGradientVeil && existingGradientVeil.parentNode !== dialogLayer
        ? existingGradientVeil
        : ensureReaderLayer(doc, dialogLayer, 'igs-gradient-veil', 'igs-dialog-gradient-veil', dialog);
    if (gradientVeil && dialogLayer && gradientVeil.parentNode !== dialogLayer && typeof dialogLayer.appendChild === 'function') {
        dialogLayer.appendChild(gradientVeil);
    }
    if (gradientVeil && dialog && gradientVeil.parentNode === dialogLayer && typeof dialogLayer.insertBefore === 'function') {
        dialogLayer.insertBefore(gradientVeil, dialog);
    }
    if (toolbar && toolbarLayer && toolbar.parentNode !== toolbarLayer) toolbarLayer.appendChild(toolbar);
    return overlay;
}

function applyGradientVeilToDom(root, dialog, readerSettings) {
    const veil = root && root.querySelector ? root.querySelector('#igs-gradient-veil') : null;
    const active = isGradientVeilDialogSkin(readerSettings);
    if (!root || !dialog) return;
    if (!active) {
        root.classList && root.classList.remove('igs-gradient-veil-active');
        if (root.style && typeof root.style.removeProperty === 'function') {
            root.style.removeProperty('--igs-gradient-veil-height');
            root.style.removeProperty('--igs-gradient-veil-color');
        }
        dialog.removeAttribute && dialog.removeAttribute('data-igs-speaker-style');
        if (veil) {
            veil.hidden = true;
            veil.style.display = 'none';
        }
        return;
    }
    const normalized = normalizeGradientVeil(readerSettings.gradientVeil);
    const color = gradientVeilColorToRgba(normalized.color, normalized.opacity);
    root.classList && root.classList.add('igs-gradient-veil-active');
    if (root.style && typeof root.style.setProperty === 'function') {
        root.style.setProperty('--igs-gradient-veil-height', `${normalized.heightPercent}%`);
        root.style.setProperty('--igs-gradient-veil-color', color);
        // HUD 的 color-mix 仍要求这里是纯色，不能写入 linear-gradient。
        root.style.setProperty('--igs-dialog-bg', color);
    }
    dialog.setAttribute && dialog.setAttribute('data-igs-speaker-style', normalized.speakerStyle);
    if (veil) {
        veil.hidden = false;
        veil.style.display = 'block';
    }
}

export function buildFallbackReaderOverlay(doc) {
    if (!doc || typeof doc.createElement !== 'function') return null;
    const overlay = doc.createElement('div');
    overlay.id = 'igs-overlay';
    const motionLayer = doc.createElement('div');
    motionLayer.id = 'igs-stage-motion';
    overlay.appendChild(motionLayer);

    const bgBlur = doc.createElement('div');
    bgBlur.id = 'igs-bg-blur';
    overlay.appendChild(bgBlur);

    const bg = doc.createElement('div');
    bg.id = 'igs-bg';
    overlay.appendChild(bg);

    const sprite = doc.createElement('div');
    sprite.id = 'igs-sprite';
    overlay.appendChild(sprite);

    const effectLayer = doc.createElement('div');
    effectLayer.id = 'igs-effect-layer';
    effectLayer.className = 'igs-effect-layer';
    overlay.appendChild(effectLayer);

    const effectFrontLayer = doc.createElement('div');
    effectFrontLayer.id = 'igs-effect-front-layer';
    effectFrontLayer.className = 'igs-effect-front-layer';
    overlay.appendChild(effectFrontLayer);

    const clickLayer = doc.createElement('div');
    clickLayer.id = 'igs-click-layer';
    overlay.appendChild(clickLayer);

    const optionBubbles = doc.createElement('div');
    optionBubbles.id = 'igs-option-bubbles';
    optionBubbles.setAttribute('data-igs-pos', 'top-left');
    optionBubbles.setAttribute('data-igs-width', 'dialog');
    optionBubbles.setAttribute('hidden', '');
    overlay.appendChild(optionBubbles);

    const dialog = doc.createElement('div');
    dialog.id = 'igs-dialog';
    dialog.className = 'igs-dialog';
    overlay.appendChild(dialog);

    const gradientVeil = doc.createElement('div');
    gradientVeil.id = 'igs-gradient-veil';
    gradientVeil.className = 'igs-dialog-gradient-veil';
    gradientVeil.hidden = true;
    overlay.appendChild(gradientVeil);

    const ctrlBar = doc.createElement('div');
    ctrlBar.id = 'igs-ctrl-bar';
    ctrlBar.className = 'igs-ctrl-bar igs-toolbar';
    dialog.appendChild(ctrlBar);

    const barBtns = doc.createElement('div');
    barBtns.id = 'igs-bar-btns';
    ctrlBar.appendChild(barBtns);
    for (const button of ORIGINAL_READER_TOOLBAR_BUTTONS) {
        barBtns.appendChild(createReaderButton(doc, button.id, button.title, button.html));
    }

    const settings = doc.createElement('div');
    settings.id = 'igs-settings';
    settings.setAttribute('aria-hidden', 'true');
    ctrlBar.appendChild(settings);

    const pinned = doc.createElement('div');
    pinned.id = 'igs-bar-pinned';
    ctrlBar.appendChild(pinned);

    ctrlBar.appendChild(createReaderButton(doc, 'toggle-bar', '展开/收起工具栏', ORIGINAL_READER_ICONS.toggleBar));
    ctrlBar.appendChild(createReaderButton(doc, 'close', '退出', ORIGINAL_READER_ICONS.close));

    const progress = doc.createElement('div');
    progress.id = 'igs-progress';
    progress.className = 'igs-progress';
    dialog.appendChild(progress);

    const speakerEl = doc.createElement('div');
    speakerEl.id = 'igs-speaker';
    speakerEl.className = 'igs-speaker';
    dialog.appendChild(speakerEl);

    const dividerEl = doc.createElement('div');
    dividerEl.id = 'igs-divider';
    dividerEl.className = 'igs-divider';
    dialog.appendChild(dividerEl);

    const text = doc.createElement('div');
    text.id = 'igs-text';
    text.className = 'igs-text';
    dialog.appendChild(text);

    const controls = doc.createElement('div');
    controls.className = 'igs-controls';
    // id 含 shujuku_v120- 子串以命中 Veridis 关键词过滤插件的输入框豁免，
    // 避免其全局 input 监听器替换 #igs-input 里用户正在输入的文字。
    controls.id = 'igs-controls-shujuku_v120-guard';
    dialog.appendChild(controls);

    const sendStatus = doc.createElement('div');
    sendStatus.id = 'igs-send-status';
    sendStatus.setAttribute('aria-live', 'polite');
    controls.appendChild(sendStatus);

    for (let i = 0; i < 3; i += 1) {
        const dot = doc.createElement('span');
        dot.className = 'igs-send-status-dot';
        sendStatus.appendChild(dot);
    }

    const sendStatusText = doc.createElement('span');
    sendStatusText.id = 'igs-send-status-text';
    sendStatusText.textContent = '正在生成…';
    sendStatus.appendChild(sendStatusText);

    const input = doc.createElement('input');
    input.id = 'igs-input';
    input.className = 'igs-input';
    input.type = 'text';
    input.placeholder = '输入内容后按 Enter 发送';
    controls.appendChild(input);

    const sendButton = doc.createElement('button');
    sendButton.id = 'igs-send-btn';
    sendButton.className = 'igs-send-btn';
    sendButton.type = 'button';
    sendButton.textContent = '发送';
    controls.appendChild(sendButton);

    // 对话框底部快捷栏：按钮由 applyToolbarState 按「按钮分布」从工具栏挪进来。
    const dialogBar = doc.createElement('div');
    dialogBar.id = 'igs-dialog-bar';
    dialogBar.className = 'igs-dialog-bar';
    dialogBar.setAttribute('role', 'toolbar');
    dialogBar.setAttribute('aria-label', '快捷操作');
    dialogBar.setAttribute('hidden', '');
    dialog.appendChild(dialogBar);

    const toast = doc.createElement('div');
    toast.id = 'igs-toast';
    toast.setAttribute('aria-live', 'polite');
    overlay.appendChild(toast);

    const statusHud = doc.createElement('div');
    statusHud.id = 'igs-status-hud';
    statusHud.setAttribute('hidden', '');
    overlay.appendChild(statusHud);

    return normalizeReaderStableLayers(overlay);
}

export function buildFallbackSettingsOverlay(doc, snapshot, ctx = {}) {
    if (!doc || typeof doc.createElement !== 'function') return null;
    const overlay = doc.createElement('div');
    overlay.id = 'igs-unified-settings';
    overlay.setAttribute('data-igs-igs-ui', 'true');
    overlay.setAttribute('data-igs-settings-theme', snapshot.settingsTheme || 'cream');

    const shell = doc.createElement('div');
    shell.className = 'igs-settings-shell';
    shell.setAttribute('role', 'dialog');
    shell.setAttribute('aria-modal', 'true');
    shell.setAttribute('aria-label', '设置');
    overlay.appendChild(shell);

    const head = doc.createElement('div');
    head.className = 'igs-settings-head';
    shell.appendChild(head);

    const navToggle = doc.createElement('button');
    navToggle.className = 'igs-settings-nav-toggle';
    navToggle.type = 'button';
    navToggle.setAttribute('data-nav-toggle', '');
    navToggle.setAttribute('aria-label', '分类菜单');
    head.appendChild(navToggle);

    const title = doc.createElement('div');
    title.className = 'igs-settings-title';
    title.textContent = snapshot.tab && snapshot.tab !== 'dash' ? ((snapshot.tabs || []).find((tab) => tab.active) || {}).label || '设置' : '设置';
    head.appendChild(title);

    const themeSwitch = doc.createElement('div');
    themeSwitch.className = 'igs-settings-theme-switch';
    themeSwitch.setAttribute('role', 'radiogroup');
    themeSwitch.setAttribute('aria-label', '设置配色');
    themeSwitch.innerHTML = snapshot.settingsThemeSwitch || '';
    head.appendChild(themeSwitch);

    const headSpacer = doc.createElement('div');
    headSpacer.className = 'igs-settings-head-spacer';
    head.appendChild(headSpacer);

    const badge = doc.createElement('div');
    badge.className = 'igs-settings-badge';
    badge.textContent = ctx.version || '0.5.4';
    head.appendChild(badge);

    const close = doc.createElement('button');
    close.className = 'igs-settings-close';
    close.type = 'button';
    close.setAttribute('data-action', 'close');
    close.setAttribute('aria-label', '关闭');
    // × 用关于视框中心对称的 SVG，不用文本字符：字形按基线排版，在 34px 方块里会偏上偏左。
    close.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    head.appendChild(close);

    const main = doc.createElement('div');
    main.className = 'igs-settings-main';
    shell.appendChild(main);

    const nav = doc.createElement('nav');
    nav.className = 'igs-settings-nav';
    main.appendChild(nav);
    for (const tab of snapshot.tabs || []) {
        if (SETTINGS_NAV_GROUPS[tab.id]) {
            const group = doc.createElement('div');
            group.className = 'igs-settings-nav-group';
            group.textContent = SETTINGS_NAV_GROUPS[tab.id];
            nav.appendChild(group);
        }
        const button = doc.createElement('button');
        button.className = `igs-settings-nav-item${tab.active ? ' is-active' : ''}`;
        button.type = 'button';
        button.setAttribute('data-cat', tab.id);
        button.textContent = tab.label;
        nav.appendChild(button);
    }

    const mask = doc.createElement('div');
    mask.className = 'igs-settings-nav-mask';
    mask.setAttribute('data-nav-toggle', '');
    main.appendChild(mask);

    const content = doc.createElement('div');
    content.className = 'igs-settings-content';
    main.appendChild(content);

    const body = doc.createElement('div');
    body.className = 'igs-settings-body';
    if (typeof ctx.renderSettingsBody === 'function') {
        body.innerHTML = ctx.renderSettingsBody(snapshot.page, snapshot.draft, {
            page: snapshot.page,
            promptRuleStatus: snapshot.resultText && snapshot.resultText.promptRule,
            promptRuleDraft: snapshot.resultText && snapshot.resultText.promptRuleDraft,
            imageResult: snapshot.resultText && snapshot.resultText.image,
            imageModelsMessage: snapshot.resultText && snapshot.resultText.imageModels,
            virtualRegexPreview: snapshot.resultText && snapshot.resultText.virtualRegex,
        });
    }
    content.appendChild(body);
    return overlay;
}

// 同值 setAttribute 也会排一次属性变动、让样式重算；翻页时每页都走，值没变就不写。
function setAttrIfChanged(element, name, value) {
    if (element.getAttribute(name) !== value) element.setAttribute(name, value);
}

export function applyToolbarState(root, current) {
    if (!root || !current) return;
    const collapsible = root.querySelector('#igs-bar-btns');
    const pinned = root.querySelector('#igs-bar-pinned');
    const dialogBar = root.querySelector('#igs-dialog-bar');
    const readerSettings = current.snapshot && current.snapshot.readerSettings || {};
    // 按钮分布：split 顶栏+对话框下（dialogBarBtns 放对话框底部快捷栏）/ top 全在顶栏 / dialog 除设置外全放对话框下。
    const split = normalizeToolbarSplit(readerSettings.toolbarSplit);
    const dialogIds = new Set(normalizeDialogBarButtons(readerSettings.dialogBarBtns));
    // 用户固定在顶栏的按钮优先留在顶栏。
    const toDialog = (id) => Boolean(dialogBar) && id !== 'settings' && !pins.has(id) && (split === 'dialog' || (split === 'split' && dialogIds.has(id)));
    const pins = new Set(Array.isArray(readerSettings.pinnedBtns) ? readerSettings.pinnedBtns : []);
    const hiddenSet = new Set(Array.isArray(readerSettings.hiddenBtns) ? readerSettings.hiddenBtns : []);
    // 「重听这句」只在开了台词朗读时显示。
    const ttsConfig = normalizeTtsSettings(readerSettings.tts);
    if (!ttsConfig.enabled) hiddenSet.add('tts-replay');
    // 「重新生成这句」只对接口来源有意义（系统语音没有缓存可丢）。
    if (!ttsConfig.enabled || (ttsConfig.provider !== 'api' && !ttsConfig.narratorApi.enabled)) hiddenSet.add('tts-reroll');
    // 等待页与工具栏共用独立的小游戏开关。
    if (!getWaitStageGamePack() || readerSettings.waitStage?.games === false) hiddenSet.add('mini-games');
    // 「人物状态」只在卡牌战斗开启（enabled 且非纯日常模式）时显示。未开启卡片战斗时不显示。
    if (!combatBattleOn(readerSettings.combatExpansion)) hiddenSet.add('combat-status');
    // 窄屏阅读模式：列表盖住大半画面，「隐藏对话框」总要放出来，才能看清背景和 CG；「自动播放」也总放出来（一批出完、念完再出下一批）。
    if (current.logReaderActive) { hiddenSet.delete('hide'); hiddenSet.delete('auto-play'); }
    // 「连续播放」开关只在窄屏阅读模式出现。
    if (!current.logReaderActive) hiddenSet.add('log-chain');
    const chainButton = root.querySelector('#igs-btn-log-chain');
    if (chainButton) {
        const on = ((current.commBase ? readerSettings.commReader : current.forumBase ? readerSettings.forumReader : current.chatBase ? readerSettings.chatReader : readerSettings.logReader) || {}).chain !== false;
        const key = on ? 'on' : 'off';
        if (chainButton.getAttribute('data-igs-icon') !== key) {
            chainButton.innerHTML = on ? ORIGINAL_READER_ICONS.chainOn : ORIGINAL_READER_ICONS.chainOff;
            chainButton.setAttribute('data-igs-icon', key);
        }
        const title = on ? '连续播放：开（点击出一批）' : '连续播放：关（点击出一条）';
        setAttrIfChanged(chainButton, 'title', title);
        setAttrIfChanged(chainButton, 'aria-label', title);
        setAttrIfChanged(chainButton, 'aria-pressed', String(on));
    }
    const modeButton = root.querySelector('#igs-btn-log-mode');
    if (modeButton) {
        const on = (readerSettings.logReader || {}).on === true;
        const key = on ? 'on' : 'off';
        if (modeButton.getAttribute('data-igs-icon') !== key) {
            modeButton.innerHTML = on ? ORIGINAL_READER_ICONS.logModeOn : ORIGINAL_READER_ICONS.logModeOff;
            modeButton.setAttribute('data-igs-icon', key);
        }
        const title = on ? '纵向阅读模式：开（点击关闭）' : '纵向阅读模式：关（点击开启）';
        setAttrIfChanged(modeButton, 'title', title);
        setAttrIfChanged(modeButton, 'aria-label', title);
        setAttrIfChanged(modeButton, 'aria-pressed', String(on));
    }
    const chatModeButton = root.querySelector('#igs-btn-chat-mode');
    if (chatModeButton) {
        const on = (readerSettings.chatReader || {}).on === true;
        const key = on ? 'on' : 'off';
        if (chatModeButton.getAttribute('data-igs-icon') !== key) {
            chatModeButton.innerHTML = on ? ORIGINAL_READER_ICONS.chatModeOn : ORIGINAL_READER_ICONS.chatModeOff;
            chatModeButton.setAttribute('data-igs-icon', key);
        }
        const title = on ? '线上聊天模式：开（点击关闭）' : '线上聊天模式：关（点击开启）';
        setAttrIfChanged(chatModeButton, 'title', title);
        setAttrIfChanged(chatModeButton, 'aria-label', title);
        setAttrIfChanged(chatModeButton, 'aria-pressed', String(on));
    }
    const forumModeButton = root.querySelector('#igs-btn-forum-mode');
    if (forumModeButton) {
        const on = (readerSettings.forumReader || {}).on === true;
        const key = on ? 'on' : 'off';
        if (forumModeButton.getAttribute('data-igs-icon') !== key) {
            forumModeButton.innerHTML = on ? ORIGINAL_READER_ICONS.forumModeOn : ORIGINAL_READER_ICONS.forumModeOff;
            forumModeButton.setAttribute('data-igs-icon', key);
        }
        const title = on ? '论坛体模式：开（点击关闭）' : '论坛体模式：关（点击开启）';
        setAttrIfChanged(forumModeButton, 'title', title);
        setAttrIfChanged(forumModeButton, 'aria-label', title);
        setAttrIfChanged(forumModeButton, 'aria-pressed', String(on));
    }
    const commModeButton = root.querySelector('#igs-btn-comm-mode');
    if (commModeButton) {
        const on = (readerSettings.commReader || {}).on === true;
        const key = on ? 'on' : 'off';
        if (commModeButton.getAttribute('data-igs-icon') !== key) {
            commModeButton.innerHTML = on ? ORIGINAL_READER_ICONS.commModeOn : ORIGINAL_READER_ICONS.commModeOff;
            commModeButton.setAttribute('data-igs-icon', key);
        }
        const title = on ? '通讯模式：开（点击关闭）' : '通讯模式：关（点击开启）';
        setAttrIfChanged(commModeButton, 'title', title);
        setAttrIfChanged(commModeButton, 'aria-label', title);
        setAttrIfChanged(commModeButton, 'aria-pressed', String(on));
    }
    const embeddedMode = current.snapshot && current.snapshot.mode === 'embedded';
    const defaultChrome = Boolean(root.classList && root.classList.contains('igs-default-reader-chrome'));
    // 默认顶部固定：只有明确选了「紧贴对话框」才是 float。
    const dockTop = !embeddedMode && readerSettings.toolbarDock !== 'float';
    const compactChrome = embeddedMode || defaultChrome || dockTop;
    const toolbarExpanded = current.toolbarCollapsed === false;
    if (root.classList) {
        root.classList.toggle('igs-toolbar-expanded', toolbarExpanded);
    }
    // 旧存档的 btnOrder 可能缺少后来新增的按钮（如 CG 库）：补在末尾，否则这些按钮既不能隐藏也不进管理列表。
    const canonicalOrder = TOOLBAR_ACTIONS.map(([id]) => id);
    const savedOrder = Array.isArray(readerSettings.btnOrder) ? readerSettings.btnOrder.filter((id) => canonicalOrder.includes(id)) : [];
    const order = savedOrder.concat(canonicalOrder.filter((id) => !savedOrder.includes(id)));

    const contentForCg = current.snapshot && current.snapshot.content || {};
    const autoPlay = current.autoPlay || { enabled: false, speed: 'medium' };
    const playButton = root.querySelector('#igs-btn-auto-play');
    if (playButton) {
        const title = autoPlay.enabled ? '停止自动播放' : '自动播放';
        const icon = autoPlay.enabled ? ORIGINAL_READER_ICONS.stop : ORIGINAL_READER_ICONS.play;
        // 读回的 innerHTML 是浏览器重新序列化的，和原串比永远不等；按状态记号判断。
        const iconKey = autoPlay.enabled ? 'stop' : 'play';
        if (playButton.getAttribute('data-igs-icon') !== iconKey) {
            playButton.innerHTML = icon;
            playButton.setAttribute('data-igs-icon', iconKey);
        }
        setAttrIfChanged(playButton, 'title', title);
        setAttrIfChanged(playButton, 'aria-label', title);
        setAttrIfChanged(playButton, 'aria-pressed', String(autoPlay.enabled));
    }
    const currentCgShown = Boolean(contentForCg.illustrationActive && contentForCg.illustrationUrl);
    const currentCgSlot = Boolean(contentForCg.illustrationSlot);
    for (const id of ['clear-cg', 'reroll-cg', 'consistency-cg']) {
        const button = root.querySelector(`#igs-btn-${id}`);
        if (!button) continue;
        // 没画出来的 CG 点没有图，清扫仍不可用；重画只认挂载点，失败的那张也能点。
        const enabled = id === 'reroll-cg' ? currentCgSlot
            : id === 'consistency-cg' ? Boolean(current.consistencyTask) || currentCgSlot && currentCgShown && !current.illustrationPending : currentCgShown;
        if (id === 'consistency-cg') {
            const title = current.consistencyTask ? '停止一致性重绘' : '角色一致性重绘';
            setAttrIfChanged(button, 'title', title);
            setAttrIfChanged(button, 'aria-label', title);
        }
        if (button.disabled !== !enabled) button.disabled = !enabled;
        setAttrIfChanged(button, 'aria-disabled', String(!enabled));
    }

    // 每次翻页都会走到这里：先排出各容器应有的顺序，与现状一致就不挪，否则整栏按钮反复拔插、重排版。
    const placement = new Map();
    for (const id of order) {
        const button = root.querySelector(`#igs-btn-${id}`);
        if (!button) continue;
        const hidden = hiddenSet.has(id) || (split === 'top' && DIALOG_ONLY_BUTTONS.includes(id));
        if (button.style.display !== (hidden ? 'none' : '')) button.style.display = hidden ? 'none' : '';
        if (hidden) continue;
        const target = toDialog(id) ? dialogBar
            // 顶部固定模式下，按钮区横向滚动；设置键固定到右侧不随之滚动。
            : (pins.has(id) || (dockTop && id === 'settings')) && pinned ? pinned
                : collapsible;
        if (!target) continue;
        if (!placement.has(target)) placement.set(target, []);
        placement.get(target).push(button);
    }
    for (const [container, buttons] of placement) {
        const children = Array.from(container.children || []);
        const tail = children.slice(children.length - buttons.length);
        if (tail.length === buttons.length && buttons.every((button, i) => tail[i] === button)) continue;
        for (const button of buttons) container.appendChild(button);
    }

    // 工具栏分组：按实际可见顺序在每组第一个按钮上标记分隔；用户重排、隐藏、固定后同样成立，不改按钮尺寸。
    const groupOf = new Map(ORIGINAL_READER_TOOLBAR_BUTTONS.map((item) => [item.id, item.group || '']));
    if (dialogBar) {
        const align = normalizeDialogBarAlign(readerSettings.dialogBarAlign);
        if (align === 'auto') dialogBar.removeAttribute('data-igs-align');
        else dialogBar.setAttribute('data-igs-align', align);
        const anyVisible = Array.from(dialogBar.children || []).some((button) => !(button.style && button.style.display === 'none'));
        if (anyVisible) dialogBar.removeAttribute('hidden');
        else dialogBar.setAttribute('hidden', '');
    }
    for (const container of [collapsible, pinned, dialogBar]) {
        if (!container) continue;
        let prevGroup = null;
        for (const button of Array.from(container.children || [])) {
            if (!button || !button.classList || typeof button.classList.toggle !== 'function') continue;
            const id = typeof button.getAttribute === 'function' ? button.getAttribute('data-act') : '';
            const visible = !(button.style && button.style.display === 'none');
            const group = visible && groupOf.has(id) ? groupOf.get(id) : null;
            button.classList.toggle('igs-group-start', group !== null && prevGroup !== null && group !== prevGroup);
            if (group !== null) prevGroup = group;
        }
    }

    if (collapsible) {
        collapsible.style.display = current.toolbarCollapsed ? 'none' : 'flex';
        collapsible.style.gap = compactChrome ? '2px' : '6px';
        collapsible.style.alignItems = 'center';
    }
    if (pinned) {
        pinned.style.display = 'flex';
        pinned.style.gap = compactChrome ? '2px' : '6px';
        pinned.style.alignItems = 'center';
    }

    const statusHud = root.querySelector('#igs-status-hud');
    if (statusHud) {
        const persistedCollapsed = Boolean(readerSettings.statusHud && readerSettings.statusHud.collapsed);
        statusHud.classList.toggle('igs-hud-collapsed', persistedCollapsed || toolbarExpanded);
    }

    // 顶部固定栏：按钮放得下时平均铺满（space-evenly），放不下时改左对齐以便横向滚动查看
    // （space-evenly 在溢出时会把首尾按钮推出可视区且滚不到，故溢出时切 flex-start）。
    if (collapsible && typeof collapsible.classList !== 'undefined') {
        const measureOverflow = () => {
            if (!dockTop) {
                collapsible.classList.remove('igs-bar-overflow');
                return;
            }
            const overflowing = collapsible.scrollWidth > collapsible.clientWidth + 1;
            collapsible.classList.toggle('igs-bar-overflow', overflowing);
        };
        const win = getOwnerWindow(root);
        if (win && typeof win.requestAnimationFrame === 'function') {
            win.requestAnimationFrame(measureOverflow);
        } else {
            measureOverflow();
        }
    }
}

function applyDialogBgOverride(root, snapshot, materialDialog) {
    if (!root || !root.style || typeof root.style.setProperty !== 'function') return;
    if (materialDialog) {
        root.style.removeProperty('--igs-dialog-bg');
        return;
    }
    const value = resolveActiveTheme(snapshot).dialogBg;
    if (value) {
        const theme = resolveActiveTheme(snapshot);
        const explicit = Number(theme.bgOpacity);
        const opacity = theme.bgOpacity != null && Number.isFinite(explicit)
            ? Math.min(1, Math.max(0, explicit))
            : (snapshot.readerSettings && snapshot.readerSettings.glassOpacity);
        root.style.setProperty('--igs-dialog-bg', hexToRgba(value, opacity));
    } else {
        root.style.removeProperty('--igs-dialog-bg');
    }
}


function readPluginIframeHeight(win, fallback) {
    try {
        const viewport = win && win.__IGS_PLUGIN_VIEWPORT__;
        const bridged = viewport && typeof viewport.getHeight === 'function'
            ? Number(viewport.getHeight())
            : Number(viewport && viewport.initialHeight);
        if (bridged > 0) return bridged;
    } catch (error) {
        // Direct/local runs do not have the loader iframe bridge.
    }
    const innerHeight = Number(win && win.innerHeight);
    return innerHeight > 0 ? innerHeight : Number(fallback) || 680;
}

function resolveFrozenDialogHeight(current, snapshot, requestedHeight, win, overlayHeight) {
    const numeric = Number(requestedHeight);
    const ratioMode = Number.isFinite(numeric) && numeric > 0 && numeric <= 1;
    const cacheKey = `${snapshot.mode}:${numeric}`;
    const cached = current && current.dialogHeightFreeze;
    if (cached && cached.key === cacheKey && Number.isFinite(cached.px)) {
        return cached.px;
    }

    const iframeHeight = readPluginIframeHeight(win, overlayHeight);
    const target = ratioMode ? Math.round(iframeHeight * numeric) : numeric;
    const px = Math.max(ratioMode ? 1 : 60, Number.isFinite(target) ? target : 60);
    if (current) {
        current.dialogHeightFreeze = {
            key: cacheKey,
            px,
        };
    }
    return px;
}

// 三片素材两端按「实际高 ÷ 设计高」等比缩放（--igs-slice-k），框被压矮（自适应、内嵌封顶、窗口拖小）
// 或被长文本撑高时都不纵向拉伸。设计高读主题写的 --igs-slice-h × --igs-skin-scale，不读已被封顶的 max-height。
// 放大时两端之和不超过框宽一半，免得花纹吃掉正文区。九宫格素材写 --igs-slice-h:0，恒为 1。
// 改两端宽度不影响布局高度，观察回调不会自激。
const sliceScaleWatchers = new WeakMap();
function watchSliceScale(dialog, win) {
    if (!dialog || !dialog.style || typeof dialog.style.getPropertyValue !== 'function') return;
    const update = () => {
        let k = 1;
        if (win && typeof win.getComputedStyle === 'function') {
            const style = win.getComputedStyle(dialog);
            const read = (name) => parseFloat(style.getPropertyValue(name));
            const scale = read('--igs-skin-scale') > 0 ? read('--igs-skin-scale') : 1;
            const full = read('--igs-slice-h') * scale;
            const ends = read('--igs-slice-w') * scale;
            const now = dialog.offsetHeight;
            const width = dialog.offsetWidth;
            if (full > 0 && now > 0) {
                k = Math.max(0.3, now / full);
                if (k > 1 && ends > 0 && width > 0) k = Math.max(1, Math.min(k, (width * 0.5) / ends));
            }
        }
        const value = Math.abs(k - 1) < 0.005 ? '' : k.toFixed(3);
        if (dialog.style.getPropertyValue('--igs-slice-k') === value) return;
        if (value) dialog.style.setProperty('--igs-slice-k', value);
        else dialog.style.removeProperty('--igs-slice-k');
    };
    if (!sliceScaleWatchers.has(dialog) && win && typeof win.ResizeObserver === 'function') {
        const observer = new win.ResizeObserver(update);
        observer.observe(dialog);
        sliceScaleWatchers.set(dialog, observer);
    }
    update();
}

// Each page starts at its configured height. Only a measured text overflow may expand the
// frame; the next render resets it, and the stage boundary remains the hard safety limit.
export function growDialogForOverflow(root, dialog, textEl, { comic = false } = {}) {
    if (!dialog || !textEl || !dialog.style || !textEl.style) return false;
    textEl.style.overflowY = '';
    if (comic || !root || typeof dialog.getBoundingClientRect !== 'function'
        || typeof root.getBoundingClientRect !== 'function') return false;
    const textHeight = Number(textEl.clientHeight);
    const overflow = Number(textEl.scrollHeight) - textHeight;
    if (!(textHeight > 0 && overflow > 1)) return false;
    const frame = dialog.getBoundingClientRect();
    const stage = root.getBoundingClientRect();
    if (!(frame.height > 0 && stage.height > 0)) return false;
    const bottomGap = Math.max(0, stage.bottom - frame.bottom);
    const limit = Math.floor(stage.height - bottomGap - 16);
    const target = Math.min(limit, Math.ceil(frame.height + overflow + 2));
    if (!(target > frame.height + 1)) return false;
    dialog.style.maxHeight = `${target}px`;
    dialog.style.height = `${target}px`;
    // Keep auto overflow: a fitting page shows no scrollbar; late font reflow must not clip text.
    return true;
}

const fontDialogRechecks = new WeakMap();

// Font loading can change line wrapping after this page's synchronous measurement.
// Recheck the same page once when its fonts settle; never redraw or poll the reader.
export function recheckDialogAfterFonts(root, dialog, textEl, key, { comic = false } = {}) {
    if (!dialog || !textEl || comic) return;
    const fonts = textEl.ownerDocument && textEl.ownerDocument.fonts;
    if (fonts?.status !== 'loading' || typeof fonts.ready?.then !== 'function') return;
    const previous = fontDialogRechecks.get(dialog);
    if (previous?.key === key && previous?.ready === fonts.ready) return;
    const job = { key, ready: fonts.ready };
    fontDialogRechecks.set(dialog, job);
    fonts.ready.then(() => {
        if (fontDialogRechecks.get(dialog) !== job || root?.isConnected === false) return;
        if (root?.querySelector?.('#igs-dialog') !== dialog || root?.querySelector?.('#igs-text') !== textEl) return;
        if (textEl.dataset?.igsTextRenderKey !== key) return;
        growDialogForOverflow(root, dialog, textEl);
    }).catch(() => { /* Font failure keeps the existing scroll fallback. */ });
}

function clearFrozenDialogHeight(current) {
    if (current) current.dialogHeightFreeze = null;
}

const rootSettingsCache = new WeakMap();

function removeStyleProps(style, keys) {
    if (!style || typeof style.removeProperty !== 'function' || !keys) return;
    for (const key of keys) style.removeProperty(key);
}

export function applyReaderSettingsToDom(root, snapshot, current, refs = {}) {
    const dialog = refs.dialog || root.querySelector('#igs-dialog');
    const textEl = refs.textEl || root.querySelector('#igs-text');
    const toolbar = refs.toolbar || root.querySelector('#igs-ctrl-bar');
    const controls = root.querySelector('.igs-controls');
    const bg = root.querySelector('#igs-bg');
    const bgBlur = root.querySelector('#igs-bg-blur');
    // 漫画模式下对话框本体按默认外观渲染（皮肤素材、九宫格都不挂），泡的配色由 comic-bubble 另取。
    const rawSettings = snapshot.readerSettings || {};
    const readerSettings = dialogRenderSettings(rawSettings);
    const classicDialog = isClassicDialogSkin(readerSettings);
    const materialDialog = isMaterialDialogSkin(readerSettings);
    const inlineMode = snapshot.mode === 'pc' || snapshot.mode === 'mobile';
    const pcMode = snapshot.mode === 'pc';
    const embeddedMode = snapshot.mode === 'embedded';
    const win = getOwnerWindow(root);
    const overlayWidth = readElementWidth(root, win && win.innerWidth);
    const overlayHeight = readElementHeight(root, win && win.innerHeight);
    let cache = rootSettingsCache.get(root);
    if (!cache) {
        cache = {};
        rootSettingsCache.set(root, cache);
    }
    const activeTheme = materialDialog ? null : resolveActiveTheme(snapshot);
    const glassSig = `${readerSettings.glassOpacity ?? ''}|${readerSettings.glassBackdropFilter ?? ''}|${materialDialog ? 1 : 0}|${activeTheme?.dialogBg || ''}|${activeTheme?.bgOpacity ?? ''}`;
    if (cache.glassSig !== glassSig) {
        applyTransparentGlassMaterial(root, readerSettings.glassOpacity, {
            backdropFilter: readerSettings.glassBackdropFilter,
        });
        applyDialogBgOverride(root, snapshot, materialDialog);
        cache.glassSig = glassSig;
    }
    if (root.style) {
        const skinScale = String(normalizeSkinDialogScale(readerSettings.skinDialogScale));
        if (cache.skinScale !== skinScale) {
            root.style.setProperty('--igs-skin-scale', skinScale);
            cache.skinScale = skinScale;
        }
        const activeSkin = readerSettings.dialogSkin;
        const commSkin = rawSettings.commReader && rawSettings.commReader.on ? rawSettings.commReader.skin : '';
        if (activeSkin === DIALOG_SKIN_MAGIC_ACADEMY || commSkin === 'magic') {
            // 魔法世界观下魔法星夜随说话角色换学院色；旁白、系统台词、没学院的角色与其他世界观一律用全局配色。
            const content = snapshot.content || {};
            const byCharacter = readerSettings._worldview === 'magic' && content.textType !== 'narration' && content.textType !== 'system';
            const speaker = byCharacter ? (content.spriteCharacter || content.speaker) : '';
            const house = magicHouseFor(resolveSpeakerMagicHouse(readerSettings._sceneAssets, speaker, readerSettings.magicHouse), readerSettings._worldview);
            const magicSig = `${house}|${readerSettings.magicAccent || ''}`;
            if (cache.magicSig !== magicSig) {
                const vars = magicHouseVars(house, readerSettings.magicAccent);
                for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
                cache.magicSig = magicSig;
                cache.magicKeys = Object.keys(vars);
            }
        } else if (cache.magicKeys) {
            removeStyleProps(root.style, cache.magicKeys);
            cache.magicKeys = null;
            cache.magicSig = '';
        }
        if (activeSkin === DIALOG_SKIN_MERMAID || commSkin === 'mermaid') {
            const mermaidSig = `${readerSettings.mermaidTone || ''}|${readerSettings.mermaidAccent || ''}`;
            if (cache.mermaidSig !== mermaidSig) {
                const vars = mermaidToneVars(readerSettings.mermaidTone, readerSettings.mermaidAccent);
                for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
                cache.mermaidSig = mermaidSig;
                cache.mermaidKeys = Object.keys(vars);
            }
        } else if (cache.mermaidKeys) {
            removeStyleProps(root.style, cache.mermaidKeys);
            cache.mermaidKeys = null;
            cache.mermaidSig = '';
        }
        const activeSceneTime = resolveWeatherFxTime(snapshot.content && snapshot.content.sceneTime) || '';
        const folioMode = normalizeFolioTone(readerSettings.folioTone);
        const effectiveFolioTone = resolveFolioTone(folioMode, activeSceneTime);
        if (activeSkin === DIALOG_SKIN_FOLIO || commSkin === 'folio') {
            const folioSig = `${folioMode}|${readerSettings.folioAccent || ''}|${folioMode === 'auto' ? activeSceneTime : ''}`;
            if (cache.folioSig !== folioSig) {
                const vars = folioThemeVars(folioMode, readerSettings.folioAccent, activeSceneTime);
                for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
                cache.folioSig = folioSig;
                cache.folioKeys = Object.keys(vars);
            }
        } else if (cache.folioKeys) {
            removeStyleProps(root.style, cache.folioKeys);
            cache.folioKeys = null;
            cache.folioSig = '';
        }
        if (typeof root.setAttribute === 'function') {
            const qlvLayout = readerSettings.qinglvLayout === 'float' ? 'float' : 'flush';
            const qlvArt = readerSettings.qinglvArt === 'rich' ? 'rich' : 'subtle';
            const breadPaper = readerSettings.breadDiaryPaper === 'grid' ? 'grid' : 'flat';
            if (cache.folioTone !== effectiveFolioTone) { root.setAttribute('data-igs-folio-tone', effectiveFolioTone); cache.folioTone = effectiveFolioTone; }
            if (cache.qlvLayout !== qlvLayout) { root.setAttribute('data-igs-qlv-layout', qlvLayout); cache.qlvLayout = qlvLayout; }
            if (cache.qlvArt !== qlvArt) { root.setAttribute('data-igs-qlv-art', qlvArt); cache.qlvArt = qlvArt; }
            if (cache.breadPaper !== breadPaper) { root.setAttribute('data-igs-bread-paper', breadPaper); cache.breadPaper = breadPaper; }
        }
    }
    applyGradientVeilToDom(root, dialog, readerSettings);

    if (textEl) {
        applyDialogTextSize(textEl, readerSettings.fontSize);
        textEl.style.minHeight = '0';
    }

    if (dialog) {
        applyDialogSkinAssets(dialog, readerSettings);
        dialog.style.height = '';
        if (materialDialog) {
            clearFrozenDialogHeight(current);
            dialog.style.minHeight = '';
            dialog.style.maxHeight = '';
            if (readerSettings.dialogAutoHeight === true && supportsDialogAutoHeight(readerSettings)) dialog.setAttribute('data-igs-auto-h', '');
            else dialog.removeAttribute('data-igs-auto-h');
            watchSliceScale(dialog, win);
        } else {
            const viewportHeight = Number(win && win.visualViewport && win.visualViewport.height)
                || Number(win && win.innerHeight)
                || overlayHeight;
            const designHeight = snapshot.mode === 'pc' ? 540 : 680;
            const runtimeHeight = Math.min(designHeight, Math.max(180, viewportHeight - 32), inlineMode && overlayHeight > 0 ? overlayHeight : Infinity);
            const floatingMax = Math.max(140, Math.floor(runtimeHeight * 0.86));
            const availableHeight = embeddedMode
                ? overlayHeight - 28
                : inlineMode
                    ? floatingMax
                    : viewportHeight - 48;
            const maxDialogHeight = Math.max(60, Math.min(600, Math.floor(availableHeight)));
            if (readerSettings.dialogHeight == null) {
                clearFrozenDialogHeight(current);
                dialog.style.height = 'auto';
                dialog.style.minHeight = '0';
                dialog.style.maxHeight = `${maxDialogHeight}px`;
            } else {
                // 新档位按插件 iframe 高度计算一次并冻结；历史 px 设置保持原值。
                // 台词、分页、流式更新及宿主后续 resize 均只复用当前阅读器实例的冻结值。
                const target = resolveFrozenDialogHeight(current, snapshot, readerSettings.dialogHeight, win, overlayHeight);
                dialog.style.height = `${target}px`;
                dialog.style.minHeight = '0';
                dialog.style.maxHeight = 'none';
            }
            if (embeddedMode) dialog.style.width = '';
        }

        dialog.style.left = '';
        dialog.style.right = '';
        dialog.style.marginLeft = '';
        dialog.style.marginRight = '';
        const minimumDialogWidth = materialDialog ? 280 : (inlineMode ? 180 : 260);
        if (classicDialog && pcMode) {
            const widthPercent = normalizeClassicDialogWidthPercent(readerSettings.classicDialogWidthPercent);
            const horizontalGap = Math.round(24 * widthPercent) / 100;
            dialog.style.left = '0';
            dialog.style.right = '0';
            dialog.style.marginLeft = 'auto';
            dialog.style.marginRight = 'auto';
            dialog.style.width = `max(${minimumDialogWidth}px,calc(${widthPercent}% - ${horizontalGap}px))`;
        } else if (embeddedMode || materialDialog || readerSettings.dialogWidth == null) {
            dialog.style.width = '';
        } else if (inlineMode) {
            const clampedWidth = Math.max(minimumDialogWidth, Math.min(readerSettings.dialogWidth, Math.max(minimumDialogWidth, (overlayWidth || readerSettings.dialogWidth) - 24)));
            dialog.style.width = `${clampedWidth}px`;
        } else {
            const viewportWidth = Number(win && win.innerWidth) || readerSettings.dialogWidth;
            dialog.style.width = `${Math.max(minimumDialogWidth, Math.min(readerSettings.dialogWidth, Math.max(minimumDialogWidth, viewportWidth - 8)))}px`;
        }
        dialog.style.background = '';
    }

    const compactChrome = embeddedMode;
    const toolbarDock = embeddedMode ? 'float' : (readerSettings.toolbarDock === 'float' ? 'float' : 'top');
    if (root && root.classList) {
        root.classList.toggle('igs-toolbar-top', toolbarDock === 'top');
        root.classList.toggle('igs-cinema-bars', readerSettings.cinemaBars === true);
    }
    if (root && typeof root.setAttribute === 'function') {
        const plateMode = ['blur', 'solid', 'off'].includes(readerSettings.toolbarPlate) ? readerSettings.toolbarPlate : 'off';
        root.setAttribute('data-igs-bar-plate', plateMode);
        if (/^#[0-9a-fA-F]{6}$/.test(readerSettings.toolbarColor)) root.style.setProperty('--igs-bar-color', readerSettings.toolbarColor); else root.style.removeProperty('--igs-bar-color');
        if (/^#[0-9a-fA-F]{6}$/.test(readerSettings.dialogBarColor)) root.style.setProperty('--igs-dialog-bar-color', readerSettings.dialogBarColor); else root.style.removeProperty('--igs-dialog-bar-color');
    }
    if (toolbar) {
        toolbar.setAttribute('data-igs-toolbar-dock', toolbarDock);
        // 顶部固定栏铺满整条，不做缩放（缩放是悬浮小条用的，全宽栏缩放会从角落缩成异形）。
        if (toolbarDock === 'top') {
            toolbar.style.transform = '';
            toolbar.style.transformOrigin = '';
        } else {
            toolbar.style.transform = `scale(${Number(readerSettings.toolbarScale || 100) / 100})`;
            toolbar.style.transformOrigin = compactChrome ? 'right top' : 'right bottom';
        }
        // The shared glass material is applied through CSS variables on the overlay.
        toolbar.style.background = '';
    }

    if (controls) {
        // 不用 zoom：zoom 会改变 .igs-controls 的实际占位高度并干扰 floating 对话框的 flex 计算，
        // 放大时把输入框/发送按钮挤出对话框。直接按比例设输入框与发送按钮高度（基准 32px）。
        controls.style.zoom = '';
        const inputScale = Number(readerSettings.inputScale || 100) / 100;
        const inputHeight = Math.max(20, Math.round(32 * inputScale));
        const inputEl = controls.querySelector('#igs-input');
        const sendBtn = controls.querySelector('#igs-send-btn');
        if (inputEl) inputEl.style.height = `${inputHeight}px`;
        if (sendBtn) sendBtn.style.height = `${inputHeight}px`;
    }

    if (bg) {
        const cg = Boolean(snapshot.content && (snapshot.content.cgActive || snapshot.content.illustrationActive));
        bg.style.backgroundSize = 'cover';
        bg.style.backgroundPosition = 'center';
        const brightness = Number(readerSettings.imgBrightness);
        const level = (Number.isFinite(brightness) ? brightness : 100) / 100;
        // 亮度、环境滤镜与回忆滤镜都由样式表按变量合成（见 scene-grade.js）。
        // CG 出场的先模糊再清晰写在行内 filter 上，这里不能清掉。
        if (!cg) bg.style.filter = '';
        if (typeof bg.style.setProperty === 'function') bg.style.setProperty('--igs-bg-brightness', String(level));
    }
    if (bgBlur) {
        bgBlur.style.backgroundSize = readerSettings.imgMode === 'contain' ? 'cover' : 'cover';
    }
}

function toggleCgOnly(root) {
    if (root.getAttribute('data-igs-cg-only') === '1') root.removeAttribute('data-igs-cg-only');
    else root.setAttribute('data-igs-cg-only', '1');
}

export function applyAlignStyle(element, align) {
    applyAlignStyleImpl(element, align);
}

// 字号仍由用户设置决定；皮肤只通过 --igs-skin-text-scale、字体只通过 --igs-font-optical/--igs-font-leading 按比例微调，不改变用户档位。
function applyDialogTextSize(textEl, fontSize) {
    textEl.style.fontSize = `calc(${fontSize}px * var(--igs-skin-text-scale, 1) * var(--igs-font-optical, 1))`;
    textEl.style.lineHeight = `calc(${computeLineHeight(fontSize)} * var(--igs-font-leading, 1))`;
}

function applyDialogFontMetrics(textEl, fontStack) {
    const metrics = resolveDialogFontMetrics(fontStack);
    if (typeof textEl.style.setProperty !== 'function') return;
    textEl.style.setProperty('--igs-font-optical', String(metrics.scale));
    textEl.style.setProperty('--igs-font-leading', String(metrics.leading));
}

const STATUS_HUD_PLACEHOLDER = '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="3.4"/><path d="M5.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/></svg>';
// 折叠态加号保持原来的 18px 小号（随 --igs-hud-scale）；外框 38px，加号在框内正中不再下移，左列入口按外框中线对齐。
const STATUS_HUD_TOGGLE_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path class="igs-hud-icon-expand" d="M12 5v14M5 12h14"/></svg>';
const STATUS_HUD_LOCATION_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="9" r="2.3"/></svg>';

const STATUS_HUD_COLOR_VARS = Object.freeze({
    trust: 'var(--igs-hud-bar-trust,#2fb8e0)',
    like: 'var(--igs-hud-bar-like,#f27ab0)',
    grudge: 'var(--igs-hud-bar-grudge,#1f6f66)',
    desire: 'var(--igs-hud-bar-desire,#e03a4e)',
    cold: 'var(--igs-hud-bar-cold,#5b72e0)',
    know: 'var(--igs-hud-bar-know,#e8d03a)',
    'slot-1': 'var(--igs-hud-bar-1,#57aaee)',
    'slot-2': 'var(--igs-hud-bar-2,#5cc46a)',
    'slot-3': 'var(--igs-hud-bar-3,#f5b52e)',
    'slot-4': 'var(--igs-hud-bar-4,#b45be0)',
    'slot-5': 'var(--igs-hud-bar-5,#f0584f)',
    'slot-6': 'var(--igs-hud-bar-6,#f58a3a)',
});

const STATUS_HUD_RADIUS = Object.freeze({ square: 0, soft: 6, small: 10, medium: 16, large: 24, circle: '50%' });

// 说话人立绘按角色记住的上次朝向 { page, flip }：只在同一楼内有效，换楼清空（姿态标签按楼解析，跨楼不延续）。
function spriteFacingOf(current, messageId) {
    const id = String(messageId == null ? '' : messageId);
    if (!current.spriteFacing || current.spriteFacing.id !== id) current.spriteFacing = { id, map: new Map() };
    return current.spriteFacing.map;
}


function findStatusHudHost(root) {
    if (!root) return null;
    const doc = root.ownerDocument;
    if (doc && typeof doc.getElementById === 'function') {
        const byId = doc.getElementById('igs-status-hud');
        if (byId) return byId;
    }
    return typeof root.querySelector === 'function' ? root.querySelector('#igs-status-hud') : null;
}

// 状态栏按输入内容签名跳过重建：图片轮询、素材加载等与 HUD 无关的重渲染不再销毁重建整块 DOM。
const statusHudKeys = new WeakMap();

function statusHudKey(root, snapshot, hud, radius) {
    const hudSettings = snapshot && snapshot.readerSettings && snapshot.readerSettings.statusHud;
    const optionsVisible = Boolean(root.classList && root.classList.contains('igs-options-visible'));
    // 资料菜单的「人物状态」项随卡牌战斗开关增减（纯日常模式不显示），必须进重建签名。
    const combat = combatBattleOn(snapshot && snapshot.readerSettings && snapshot.readerSettings.combatExpansion);
    try {
        return JSON.stringify([hud || null, hudSettings ? [hudSettings.collapsed, hudSettings.size, hudSettings.hiddenEntries] : null, optionsVisible, radius, combat]);
    } catch {
        return '';
    }
}

// 位置只写 CSS 变量，不进重建签名：拖完位置不重建 HUD。两份都在默认左上角时不挂属性，样式与改版前完全一致。
const STATUS_HUD_POSITION_VARS = Object.freeze([['--igs-hud-x', 'pc', 'x'], ['--igs-hud-y', 'pc', 'y'], ['--igs-hud-mx', 'mobile', 'x'], ['--igs-hud-my', 'mobile', 'y']]);

export function applyStatusHudPosition(host, position) {
    if (!host || !host.style || typeof host.setAttribute !== 'function') return;
    const pos = normalizeStatusHudPosition(position);
    const custom = STATUS_HUD_POSITION_VARS.some(([, device, axis]) => pos[device][axis] !== 0);
    if (!custom) {
        if (!host.hasAttribute?.('data-igs-hud-pos')) return;
        host.removeAttribute('data-igs-hud-pos');
        for (const [name] of STATUS_HUD_POSITION_VARS) host.style.removeProperty?.(name);
        return;
    }
    host.setAttribute('data-igs-hud-pos', '');
    for (const [name, device, axis] of STATUS_HUD_POSITION_VARS) {
        const value = String(pos[device][axis]);
        if (host.style.getPropertyValue?.(name) !== value) host.style.setProperty(name, value);
    }
}

// 状态栏头像跟随立绘：方框里放整张立绘，按头位把脸摆到框中心；取景框约 2.4 个头宽，再叠用户设的缩放与偏移。
// 偏移、缩放单位：头像框宽的百分比 / 百分比倍率。头位没探测过时先按默认头位摆，探测完再挪到位。
export function statusHudSpriteCrop(probe, crop) {
    const head = probe && probe.head && Number(probe.head.w) > 0 ? probe.head : FALLBACK_HEAD;
    const aspect = probe && probe.naturalW > 0 && probe.naturalH > 0 ? probe.naturalH / probe.naturalW : 1.6;
    const zoom = crop && Number(crop.zoom) > 0 ? Number(crop.zoom) / 100 : 1;
    const w = Math.max(0.02, Number(head.w));
    const imgW = zoom / (w * 2.4);
    const faceX = Number(head.x) * imgW;
    const faceY = (Number(head.top) * aspect + w * HEAD_ASPECT * 0.55) * imgW;
    const round = (n) => Math.round(n * 100) / 100;
    return {
        width: round(imgW * 100),
        left: round((0.5 - faceX) * 100 + (Number(crop && crop.x) || 0)),
        top: round((0.5 - faceY) * 100 + (Number(crop && crop.y) || 0)),
    };
}

function statusHudSpriteAvatar(doc, url, crop, radius) {
    const box = doc.createElement('div');
    box.className = 'igs-hud-avatar igs-hud-avatar-sprite';
    box.style.borderRadius = typeof radius === 'number' ? `calc(${radius}px * var(--igs-hud-scale,1))` : radius;
    const img = doc.createElement('img');
    img.setAttribute('src', url);
    img.setAttribute('alt', '');
    const place = (probe) => {
        const at = statusHudSpriteCrop(probe, crop);
        img.style.width = `${at.width}%`;
        img.style.left = `${at.left}%`;
        img.style.top = `${at.top}%`;
    };
    const known = peekSpriteHead(url, doc);
    place(known);
    if (!known) probeSpriteHead(url, doc).then((probe) => { if (probe && img.isConnected) place(probe); }, () => {});
    box.appendChild(img);
    return box;
}

export function applyStatusHudToDom(root, snapshot) {
    const host = findStatusHudHost(root);
    if (!host) return;
    const hud = snapshot && snapshot.content && snapshot.content.statusHud;
    const doc = host.ownerDocument;
    const radius = STATUS_HUD_RADIUS[hud && hud.avatarRadius] != null ? STATUS_HUD_RADIUS[hud && hud.avatarRadius] : '50%';
    const scale = snapshot && snapshot.readerSettings && snapshot._statusHudScale;
    host.style.setProperty('--igs-hud-scale', String(Number(scale) > 0 ? Number(scale) : 1));
    applyStatusHudPosition(host, snapshot && snapshot.readerSettings && snapshot.readerSettings.statusHud && snapshot.readerSettings.statusHud.position);
    const key = statusHudKey(root, snapshot, hud, radius);
    if (key && statusHudKeys.get(host) === key && (host.firstChild || host.hasAttribute?.('hidden'))) return;
    statusHudKeys.set(host, key);
    const previousRecordEntry = host.querySelector?.('.igs-hud-entry-arrow');
    const previousRecordMenuOpen = previousRecordEntry?.getAttribute('aria-expanded') === 'true';
    const previousHadMetricsRecord = host.classList?.contains('igs-hud-character-emotion-with-metrics');
    const hudSettings = snapshot && snapshot.readerSettings && snapshot.readerSettings.statusHud;
    host.className = '';
    const hasEmotion = Boolean(hud && hud.emotion);
    const hasLocation = Boolean(hud && hud.location);
    const hasMetrics = Boolean(hud && Array.isArray(hud.metrics) && hud.metrics.length);
    const heroRows = hud && hud.hero && Array.isArray(hud.hero.metrics) ? hud.hero.metrics.slice(0, 4) : [];
    const alwaysShow = Boolean(hud && hud.alwaysShow);
    const grayscaleBars = Boolean(hud && hud.barColor === 'grayscale');
    const shouldShow = Boolean(hud && hud.enabled && (hud.character || hasLocation || heroRows.length || alwaysShow));
    if (globalThis.__IGS_HUD_DEBUG__) {
        console.log('[HUD-PROBE]', JSON.stringify({ hud: hud ? { enabled: hud.enabled, alwaysShow, character: hud.character, emotion: hud.emotion, location: hud.location, avatar: Boolean(hud.avatar), metrics: hud.metrics && hud.metrics.length, hero: heroRows.length } : null, hasEmotion, hasLocation, hasMetrics, shouldShow }));
    }
    if (!shouldShow) {
        host.setAttribute('hidden', '');
        while (host.firstChild) host.removeChild(host.firstChild);
        return;
    }
    host.removeAttribute('hidden');
    // 背景只在有 HUD 条时出现：只有头像/情绪/地点栏时不加背景，即使背景开关开着。
    if (hud.background === 'dialog' && (hasMetrics || heroRows.length)) host.classList.add('igs-hud-bg-dialog');
    if (root.classList && root.classList.contains('igs-options-visible')) host.classList.add('igs-hud-suppressed');
    // 仅头像/情绪/地点、无 HUD 条时挂修饰类，anchor 恢复加菜单前的列式几何，情绪与头像间距回到旧值；有 HUD 条时保持现状。
    host.classList.toggle('igs-hud-no-metrics', !hasMetrics && !heroRows.length);
    host.classList.toggle('igs-hud-no-avatar', !hud.character);
    host.classList.toggle('igs-hud-character-emotion-only', Boolean(hud && hud.character && hasEmotion && !hasLocation && !hasMetrics));
    host.classList.toggle('igs-hud-character-emotion-with-metrics', Boolean(hud && hud.character && hasEmotion && hasMetrics));
    if (hudSettings && hudSettings.collapsed) host.classList.add('igs-hud-collapsed');
    host.classList.toggle('igs-hud-size-large', hudSettings?.size === 'large');
    host.classList.toggle('igs-hud-bars-grayscale', grayscaleBars);
    while (host.firstChild) host.removeChild(host.firstChild);

    const identity = doc.createElement('div');
    identity.className = 'igs-hud-identity';
    if (hud.character) {
        const avatarFrame = doc.createElement('div');
        avatarFrame.className = 'igs-hud-avatar-frame';
        if (hud.avatar && hud.avatarCrop) {
            avatarFrame.appendChild(statusHudSpriteAvatar(doc, hud.avatar, hud.avatarCrop, radius));
        } else if (hud.avatar) {
            const img = doc.createElement('img');
            img.className = 'igs-hud-avatar';
            img.setAttribute('src', hud.avatar);
            img.setAttribute('alt', '');
            img.style.borderRadius = typeof radius === 'number' ? `calc(${radius}px * var(--igs-hud-scale,1))` : radius;
            avatarFrame.appendChild(img);
        } else {
            const placeholder = doc.createElement('div');
            placeholder.className = 'igs-hud-avatar igs-hud-avatar-empty';
            placeholder.innerHTML = STATUS_HUD_PLACEHOLDER;
            placeholder.style.borderRadius = typeof radius === 'number' ? `calc(${radius}px * var(--igs-hud-scale,1))` : radius;
            avatarFrame.appendChild(placeholder);
        }
        identity.appendChild(avatarFrame);
    }
    const entryAnchor = doc.createElement('div');
    entryAnchor.className = 'igs-hud-entry-anchor';
    if (hud.character && hasEmotion) {
        const chip = doc.createElement('span');
        chip.className = 'igs-hud-emotion';
        chip.textContent = hud.emotion;
        entryAnchor.appendChild(chip);
    } else if (!hud.character && !hasLocation && (heroRows.length || alwaysShow)) {
        const chip = doc.createElement('span');
        chip.className = 'igs-hud-emotion';
        chip.textContent = (hud.hero && hud.hero.name) || '状态';
        entryAnchor.appendChild(chip);
    }
    if (hasLocation) {
        const location = doc.createElement('div');
        location.className = 'igs-hud-location';
        const icon = doc.createElement('span');
        icon.className = 'igs-hud-location-icon';
        icon.innerHTML = RECORD_ICONS.pin;
        location.appendChild(icon);
        const chip = doc.createElement('span');
        chip.className = 'igs-hud-location-label';
        const context = [hud.weather, hud.time].filter(Boolean).join(' · ');
        chip.textContent = hud.showLocationDetails && context
            ? `${context} · ${hud.location}`
            : hud.location;
        location.appendChild(chip);
        entryAnchor.appendChild(location);
    }
    const arrow = doc.createElement('button');
    arrow.className = 'igs-hud-entry-arrow';
    arrow.type = 'button';
    arrow.setAttribute('data-act', 'toggle-record-menu');
    arrow.setAttribute('aria-label', '打开资料菜单');
    arrow.setAttribute('aria-haspopup', 'true');
    const hasCharacterEmotionMetrics = Boolean(hud && hud.character && hasEmotion && hasMetrics);
    const recordMenuOpen = hasCharacterEmotionMetrics
        && !hudSettings?.collapsed
        && !(root.classList && root.classList.contains('igs-options-visible'))
        && (!previousRecordEntry || !previousHadMetricsRecord || previousRecordMenuOpen);
    arrow.setAttribute('aria-expanded', String(recordMenuOpen));
    arrow.setAttribute('aria-controls', 'igs-hud-record-menu');
    arrow.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="m7 10 5 5 5-5"/></svg>';
    entryAnchor.appendChild(arrow);
    const menu = doc.createElement('div');
    menu.id = 'igs-hud-record-menu';
    menu.className = 'igs-hud-entry-menu';
    menu.setAttribute('aria-label', '资料入口');
    if (!recordMenuOpen) menu.setAttribute('hidden', '');
    // 好感总览入口：当前 HUD 有好感度条，或本聊天有好感数据可看（hud.favorData：数值系统有已登记角色 / 状态栏已选读取表）。
    const hasFavorBar = Boolean(hud && hud.favorData) || (hasMetrics && hud.metrics.some(metric => /好感/.test(String(metric?.label || ''))));
    // 「人物状态」项只在卡牌战斗开启（enabled 且非纯日常模式）时出现。
    const hasCombat = combatBattleOn(snapshot && snapshot.readerSettings && snapshot.readerSettings.combatExpansion);
    // 「随身系统」项只在接了引擎且总开关开着时出现，名字跟随设置里的系统名。
    const origin = resolveOriginBinding({});
    const hiddenEntries = Array.isArray(hudSettings?.hiddenEntries) ? hudSettings.hiddenEntries : [];
    const items = ['map', 'diary', 'inventory', 'relationships', ...(hasFavorBar ? ['favor'] : []), ...(hasCombat ? ['combat'] : []), ...(origin ? ['origin'] : [])].filter(name => !hiddenEntries.includes(name));
    // 入口全部隐藏时连展开箭头一起不放。
    if (!items.length) arrow.remove?.();
    for (const [category, label] of items.map(name => [name, ({ map: '地图', diary: '日记', inventory: '物品', relationships: '人际关系', favor: '好感度', combat: '人物状态', origin: origin ? origin.settings.sysName || '随身系统' : '' })[name]])) {
        const button = doc.createElement('button');
        button.type = 'button';
        button.className = 'igs-hud-entry-item';
        button.setAttribute('data-act', category);
        button.setAttribute('aria-label', label);
        button.setAttribute('title', label);
        button.innerHTML = RECORD_ICONS[category];
        menu.appendChild(button);
    }
    entryAnchor.appendChild(menu);
    identity.appendChild(entryAnchor);
    host.appendChild(identity);

    const appendMetricRows = (metrics, rows) => {
        for (const metric of rows) {
            const row = doc.createElement('div');
            row.className = 'igs-hud-metric';
            const label = doc.createElement('span');
            label.className = 'igs-hud-metric-label';
            label.textContent = metric.label;
            const track = doc.createElement('div');
            track.className = 'igs-hud-track';
            const fill = doc.createElement('div');
            fill.className = 'igs-hud-fill';
            const color = STATUS_HUD_COLOR_VARS[metric.colorKey] || STATUS_HUD_COLOR_VARS['slot-1'];
            fill.style.backgroundImage = grayscaleBars
                ? 'linear-gradient(90deg, rgba(255,255,255,.46), rgba(255,255,255,.86))'
                : `linear-gradient(90deg, color-mix(in srgb, ${color} 42%, #ffffff), ${color})`;
            fill.style.width = `${Math.max(0, Math.min(100, Number(metric.percent) || 0))}%`;
            // 主题 HUD 用这个变量重绘填充；灰白模式交给主题自己的中性色。
            fill.style.setProperty('--igs-hud-fill-color', grayscaleBars ? 'var(--igs-hud-fill-neutral,rgba(255,255,255,.8))' : color);
            track.appendChild(fill);
            const value = doc.createElement('span');
            value.className = 'igs-hud-metric-value';
            value.textContent = metric.display;
            row.appendChild(label);
            row.appendChild(track);
            row.appendChild(value);
            // 心意槽：好感条旁五个小点，亮几个就是槽里几格。
            if (Number.isFinite(Number(metric.heart))) {
                const dots = doc.createElement('span');
                dots.className = 'igs-hud-heart';
                dots.setAttribute('role', 'img');
                dots.setAttribute('aria-label', `心意槽 ${metric.heart} / 5`);
                for (let i = 0; i < 5; i += 1) {
                    const dot = doc.createElement('i');
                    dot.className = i < Number(metric.heart) ? 'igs-hud-heart-dot is-on' : 'igs-hud-heart-dot';
                    dots.appendChild(dot);
                }
                value.appendChild(dots);
            }
            metrics.appendChild(row);
        }
    };
    if (heroRows.length) {
        const hero = doc.createElement('div');
        hero.className = 'igs-hud-metrics igs-hud-hero';
        appendMetricRows(hero, heroRows);
        host.appendChild(hero);
    }
    if (hasMetrics || !heroRows.length) {
        const metrics = doc.createElement('div');
        metrics.className = 'igs-hud-metrics';
        appendMetricRows(metrics, hasMetrics ? hud.metrics.slice(0, 6) : []);
        host.appendChild(metrics);
    }
    const toggle = doc.createElement('button');
    toggle.className = 'igs-icon-btn igs-hud-toggle';
    toggle.setAttribute('data-act', 'toggle-status-hud');
    toggle.setAttribute('title', '展开/收起状态栏');
    toggle.setAttribute('type', 'button');
    toggle.innerHTML = STATUS_HUD_TOGGLE_ICON;
    host.appendChild(toggle);
    if (hasMetrics && Number(hud.hiddenCount) > 0) {
        const overflow = doc.createElement('span');
        overflow.className = 'igs-hud-overflow';
        overflow.textContent = `+${Number(hud.hiddenCount)}`;
        host.appendChild(overflow);
    }
}

export function applyStatusHudScale(root, snapshot) {
    const host = findStatusHudHost(root);
    if (!host) return;
    const settings = snapshot && snapshot.readerSettings;
    const hudSettings = settings && settings.statusHud;
    if (!hudSettings || !hudSettings.enabled) return;
    const overlayWidth = readElementWidth(root, 0);
    const overlayHeight = readElementHeight(root, 0);
    const scale = resolveStatusHudScale(hudSettings && hudSettings.size, overlayWidth, overlayHeight);
    snapshot._statusHudScale = scale;
    host.style.setProperty('--igs-hud-scale', String(scale));
    const locationScale = resolveStatusHudLocationScale(hudSettings && hudSettings.size);
    snapshot._statusHudLocationScale = locationScale;
    host.style.setProperty('--igs-hud-location-scale', String(locationScale));
}

function applyAlignStyleImpl(element, align) {
    if (!element) return;
    // align 取值：left / center / indent（首行缩进2字符）。indent 等价左对齐 + text-indent:2em。
    if (align === 'center') {
        element.style.textAlign = 'center';
        element.style.textIndent = '';
    } else if (align === 'indent') {
        element.style.textAlign = 'left';
        element.style.textIndent = '2em';
    } else if (align === 'left') {
        element.style.textAlign = 'left';
        element.style.textIndent = '';
    } else {
        element.style.textAlign = '';
        element.style.textIndent = '';
    }
}

// 背景与立绘图地址可能是数 MB 的 data: URL；同值重写仍要重新解析整段 CSS，所以只在变化时写入。
// 这三个节点的 backgroundImage 只由本文件写，记住上次写入值即可，不必回读样式。
// 同时记住是哪一个素材地址画上去的，避免 CG 还没解码时把上一张场景背景留在画面上。
const backgroundImageKeys = new WeakMap();
const backgroundImageSources = new WeakMap();
const backgroundUpscaleStates = new WeakMap();

// 内嵌框比图再高一截：楼层里读起来更舒展，背景按 cover 铺满，只多裁左右一点。
export const EMBEDDED_FRAME_TALLER = 1.15;

export const EMBEDDED_HEIGHT_SCALES = Object.freeze([0.8, 1, 1.25, 1.5]);

export function normalizeEmbeddedHeightScale(value) {
    const n = Number(value);
    return EMBEDDED_HEIGHT_SCALES.includes(n) ? n : 1;
}

function embeddedAspectRatio(width, height, scale = 1) {
    return `${width} / ${Math.round(Number(height) * EMBEDDED_FRAME_TALLER * normalizeEmbeddedHeightScale(scale))}`;
}

// 内嵌框只跟横竖尺寸走。横屏钉背景尺寸，竖屏钉对调后的尺寸。图的像素不参与。
export function syncEmbeddedHostFrame(root, sizeText) {
    if (!root || !String(root.className || '').includes('igs-mode-embedded')) return;
    const host = typeof root.closest === 'function' ? root.closest('.igs-embedded-host') : null;
    if (!host || !host.style) return;
    const match = String(sizeText || '').trim().match(/^(\d+)\s*[xX×]\s*(\d+)$/);
    if (!match) {
        host.style.aspectRatio = '';
        if (typeof host.removeAttribute === 'function') host.removeAttribute('data-igs-frame');
        return;
    }
    const scale = typeof host.getAttribute === 'function' ? host.getAttribute('data-igs-frame-scale') : 1;
    host.style.aspectRatio = embeddedAspectRatio(match[1], match[2], scale);
    if (typeof host.setAttribute === 'function') host.setAttribute('data-igs-frame', 'size');
}

// 楼层被酒馆重绘或暂时隐藏时量到宽 0。这时不能按「不是手机」钉横屏，沿用上次钉好的比例；
// 还没钉过就按窗口宽度判断。
export function applyFrameRadius(root, radius) {
    const value = normalizeFrameRadius(radius);
    const host = root && typeof root.closest === 'function' ? root.closest('.igs-embedded-host') : null;
    for (const el of [root, host]) {
        if (!el || !el.style) continue;
        if (value === null) el.style.removeProperty('--igs-frame-radius');
        else el.style.setProperty('--igs-frame-radius', `${value}px`);
    }
}

export function pinEmbeddedHostFrame(root, backgroundSize, mode, heightScale) {
    const host = root && typeof root.closest === 'function' ? root.closest('.igs-embedded-host') : null;
    if (host && typeof host.setAttribute === 'function') host.setAttribute('data-igs-frame-scale', String(normalizeEmbeddedHeightScale(heightScale)));
    const rect = host && typeof host.getBoundingClientRect === 'function' ? host.getBoundingClientRect() : null;
    const measured = Boolean(rect && rect.width > 0);
    const pinned = Boolean(host && typeof host.getAttribute === 'function' && host.getAttribute('data-igs-frame') === 'size');
    if (!measured && pinned) return;
    const win = root && root.ownerDocument && root.ownerDocument.defaultView;
    const portrait = isPortraitTouchWindow(win);
    const viewport = measured
        ? { width: rect.width, height: rect.height, portrait }
        : (win && win.innerWidth > 0 ? { width: win.innerWidth, height: win.innerHeight, portrait } : null);
    syncEmbeddedHostFrame(root, cgSizeForMode(backgroundSize, mode, viewport));
}

// 内嵌框横竖恢复：旋转屏幕只改宿主栏宽，渲染快照不会自动重跑，钉错的 aspect-ratio 会一直残留。
// 观察宿主宽度跨过手机阈值（EMBEDDED_PHONE_MAX_WIDTH）时按同一 cgSizeForMode 规则重钉一次，
// 只写宿主 aspect-ratio，不重绘阅读器。宿主断开或阅读器退出内嵌时解绑。
export function watchEmbeddedFrameResize(overlay, frameState) {
    if (!overlay || !frameState) return null;
    const host = typeof overlay.closest === 'function' ? overlay.closest('.igs-embedded-host') : null;
    const doc = overlay.ownerDocument || null;
    const win = (doc && doc.defaultView) || null;
    if (!host || !win || typeof win.ResizeObserver !== 'function') return null;
    const measure = () => {
        const rect = typeof host.getBoundingClientRect === 'function' ? host.getBoundingClientRect() : null;
        return rect ? Number(rect.width) || 0 : 0;
    };
    const isPhoneWidth = (width) => (width > 0 && width <= EMBEDDED_PHONE_MAX_WIDTH) || isPortraitTouchWindow(win);
    let lastPhone = isPhoneWidth(measure());
    let observer = null;
    const unobserve = () => {
        if (!observer) return;
        try { observer.disconnect(); } catch (error) { /* best-effort */ }
        observer = null;
    };
    observer = new win.ResizeObserver(() => {
        if (host.isConnected === false) { unobserve(); return; }
        const width = measure();
        const phone = isPhoneWidth(width);
        if (phone === lastPhone) return;
        lastPhone = phone;
        const sizeText = cgSizeForMode(frameState.backgroundSize, frameState.mode, { width, height: 0, portrait: phone });
        const match = String(sizeText || '').match(/^(\d+)\s*[xX×]\s*(\d+)$/);
        if (!match) return;
        if (host.style && host.style.aspectRatio === embeddedAspectRatio(match[1], match[2], host.getAttribute('data-igs-frame-scale'))) return;
        syncEmbeddedHostFrame(overlay, sizeText);
    });
    observer.observe(host);
    return unobserve;
}

// 主界面盖着时正文不渲染，上面的观察器装不上。打开那一刻楼层还没排好，量到的宽度不准，会钉成横屏。
// 主界面期间宿主尺寸或窗口尺寸一变就按同一规则重钉；结果相同时写入同值，不会再触发尺寸变化。
export function watchTitleEmbeddedFrame(overlay, readFrame) {
    const host = overlay && typeof overlay.closest === 'function' ? overlay.closest('.igs-embedded-host') : null;
    const win = (overlay && overlay.ownerDocument && overlay.ownerDocument.defaultView) || null;
    if (!host || !win || typeof win.ResizeObserver !== 'function' || typeof readFrame !== 'function') return null;
    const repin = () => {
        const frame = readFrame();
        if (frame) pinEmbeddedHostFrame(overlay, frame.backgroundSize, frame.mode, frame.heightScale);
    };
    const observer = new win.ResizeObserver(repin);
    observer.observe(host);
    win.addEventListener('resize', repin, { passive: true });
    return () => {
        win.removeEventListener('resize', repin);
        try { observer.disconnect(); } catch (error) { /* best-effort */ }
    };
}

function writeBackgroundImage(element, url, source = url) {
    const value = url ? `url("${url.replace(/"/g, '&quot;')}")` : '';
    if (backgroundImageKeys.get(element) === value && backgroundImageSources.get(element) === source) return;
    backgroundImageKeys.set(element, value);
    backgroundImageSources.set(element, source);
    element.style.backgroundImage = value;
}

// 立绘出现：新图还没解码时不要先把全屏立绘层亮出来。
// 这一轮渲染后面会读布局，浏览器会把当时那一帧画出来。图没好就是空的，带滤镜的空层是一闪黑。
// 和换 CG 一样：等解码完再换上，回调里不再读布局。
const spriteRevealToken = new WeakMap();

function cancelSpriteReveal(element) {
    if (element) spriteRevealToken.delete(element);
}

function cancelSpriteExit(current, element) {
    const exit = current && current.spriteExit;
    if (!exit) return;
    current.spriteExit = null;
    try { exit.anim.cancel(); } catch (error) { /* 动画已结束 */ }
    if (element) element.style.opacity = '';
}

// 立绘动效开关：slide 为登场 / 退场的侧滑（spriteMotion.enabled 且 enterExit）；
// move 为换位平移，属于「走位」，登场 / 退场与转身与走位都关掉时不播。
export function resolveSpriteSlideGates(readerSettings) {
    const reader = readerSettings || {};
    const motion = normalizeSpriteMotionSettings(reader.spriteMotion);
    const slide = motion.enabled && motion.enterExit;
    return { slide, move: slide || normalizeStageCastSettings(reader.stageCast).castStage };
}

// 旁白写了这个人离场：立绘朝画外淡出；登场 / 退场关闭、减少动效或低画质时直接消失。
function playSpriteExit(current, element, { reduced = false, lowQuality = false, enabled = true } = {}) {
    if (!enabled || reduced || lowQuality || !element || typeof element.animate !== 'function') return false;
    const x = parseFloat(String(element.style.backgroundPosition || '').split(/\s+/)[0]);
    const shift = Number.isFinite(x) && x < 50 ? '-9%' : '9%';
    const token = {};
    const finish = () => {
        if (current.spriteExit !== token) return;
        current.spriteExit = null;
        element.style.display = 'none';
        writeBackgroundImage(element, '');
        element.style.opacity = '';
        // fill:'forwards' 会把透明度 0 一直留在 #igs-sprite 上；不取消，之后每个说话人的立绘都看不见。
        try { token.anim.cancel(); } catch (error) { /* 已取消 */ }
    };
    token.anim = element.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: shift + ' 0' }], { duration: 320, easing: 'ease-in', fill: 'forwards' });
    current.spriteExit = token;
    token.anim.onfinish = finish;
    token.anim.oncancel = finish;
    return true;
}

function revealSpriteImage(element, url, paint) {
    if (!element || typeof paint !== 'function') return false;
    const token = {};
    spriteRevealToken.set(element, token);
    const pending = decodeSpriteImage(element.ownerDocument, String(url || ''));
    const apply = () => {
        if (spriteRevealToken.get(element) !== token) return;
        spriteRevealToken.delete(element);
        paint();
    };
    if (!pending) {
        apply();
        return false;
    }
    pending.then(apply);
    return true;
}

// 静态台词只在本页立绘未就绪时短暂等图；不读像素、不复制 DOM、不触发重绘。
export function syncSpriteTextWait(current, text, { page, pending = false, schedule = setTimeout, cancel = clearTimeout } = {}) {
    const wait = current.spriteTextWait;
    if (wait && (!pending || wait.page !== page || wait.text !== text)) wait.release();
    if (current.spriteTextWaitKey !== page) current.spriteTextWaitKey = '';
    if (!pending || !text || current.spriteTextWait || current.spriteTextWaitKey) return;
    const visibility = text.style.visibility;
    const job = { page, text, timer: null, release: null };
    job.release = () => {
        cancel(job.timer);
        if (current.spriteTextWait !== job) return;
        current.spriteTextWait = null;
        text.style.visibility = visibility;
    };
    current.spriteTextWait = job;
    current.spriteTextWaitKey = page;
    text.style.visibility = 'hidden';
    job.timer = schedule(job.release, 160);
}

const ROOT_TOGGLED_CLASSES = new Set(['igs-default-reader-chrome', 'igs-gradient-veil-active', 'igs-scene-nsfw']);
// 盖住舞台的面板（资料 / 地图 / 战斗 / 卡组构筑共用 igs-record-screen-open，楼层目录用 igs-turn-index-open）自己挂在根节点上的开关类，
// 不在快照里；整串改写类名时必须原样保留，否则面板打开期间一次重渲染就会让工具栏、对话层、状态栏重新露出来。
const PANEL_OPEN_CLASSES = Object.freeze(['igs-record-screen-open', 'igs-turn-index-open']);
const chromeColorCache = new WeakMap();

export function applyReaderSnapshotToDom(root, snapshot, current, ctx = {}) {
    syncReaderFeatureStyles(root && root.ownerDocument, snapshot, current);
    const comicActive = isComicModeActive(snapshot.readerSettings);
    const dialogSettings = dialogRenderSettings(snapshot.readerSettings);
    const materialDialog = isMaterialDialogSkin(dialogSettings);
    const gradientVeilDialog = isGradientVeilDialogSkin(dialogSettings);
    const nsfwVeilActive = snapshot.content.sceneNsfw === true && snapshot.content.illustrationActive !== true;
    // 先算出最终类名再整串比较：覆盖后再 toggle 会让同一组类每次渲染都先删后加，反复触发样式失效。
    const rootClasses = snapshot.classes.filter((name) => !ROOT_TOGGLED_CLASSES.has(name));
    if (!materialDialog) rootClasses.push('igs-default-reader-chrome');
    if (gradientVeilDialog) rootClasses.push('igs-gradient-veil-active');
    if (nsfwVeilActive) rootClasses.push('igs-scene-nsfw');
    if (current && current.awaitingReply) rootClasses.push('igs-awaiting-reply');
    // applyReaderSettingsToDom 随后还会 toggle 这两个类：先按同样条件带上，免得每次翻页先删后加、整页样式失效。
    if (snapshot.mode !== 'embedded' && snapshot.readerSettings.toolbarDock !== 'float') rootClasses.push('igs-toolbar-top');
    if (snapshot.readerSettings.cinemaBars === true) rootClasses.push('igs-cinema-bars');
    if (root.classList) for (const name of PANEL_OPEN_CLASSES) if (root.classList.contains(name)) rootClasses.push(name);
    const rootClassName = rootClasses.join(' ');
    if (root.className !== rootClassName) root.className = rootClassName;
    root.setAttribute('data-igs-igs-ui', 'true');
    // 粒子模块在本轮渲染里读取档位，必须先于天气、日常演出写入。
    const appliedRenderQuality = applyRenderQualityToDom(root, snapshot.readerSettings && snapshot.readerSettings.performance && snapshot.readerSettings.performance.quality);
    const stageMotion = root.querySelector('#igs-stage-motion') || root;
    let typewriterTextType = '';
    let typewriterRenderKey = '';

    const bg = root.querySelector('#igs-bg');
    const bgBlur = root.querySelector('#igs-bg-blur');
    const textEl = root.querySelector('#igs-text');
    const input = root.querySelector('#igs-input');
    const send = root.querySelector('#igs-send-btn');
    const dialog = root.querySelector('#igs-dialog');
    // 根节点同步皮肤标记，供对话框之外的选项气泡跟随皮肤。
    applyDialogSkinAssets(root, dialogSettings);
    syncDialogSkinStyle(root, dialogSettings);
    const toolbar = root.querySelector('#igs-ctrl-bar');
    const clickLayer = root.querySelector('#igs-click-layer');
    const toast = root.querySelector('#igs-toast');
    const segmentsLen = snapshot.content && Array.isArray(snapshot.content.segments) ? snapshot.content.segments.length : 0;
    const isLastPage = segmentsLen <= 0 || (snapshot.content && snapshot.content.currentIndex >= segmentsLen - 1);
    const resolveAssetUrl = typeof ctx.resolveAssetUrl === 'function'
        ? ctx.resolveAssetUrl
        : (url) => String(url || '').trim();
    // NSFW 黑幕强度：档位写入 CSS 变量驱动 veil 与背景亮度；非 NSFW 场景清除，回落 CSS 内默认值。
    const nsfwVeilLevel = nsfwVeilActive
        ? (((snapshot.readerSettings || {}).statusHud) || {}).nsfwVeilLevel
        : '';
    const nsfwVeilStyle = nsfwVeilActive
        ? (NSFW_VEIL_LEVEL_STYLE[nsfwVeilLevel] || NSFW_VEIL_LEVEL_STYLE.medium)
        : null;
    if (root.style && typeof root.style.setProperty === 'function') {
        const nsfwVeilPairs = [['--igs-nsfw-veil-center', 'center'], ['--igs-nsfw-veil-edge', 'edge']];
        for (const [prop, key] of nsfwVeilPairs) {
            if (nsfwVeilStyle) root.style.setProperty(prop, nsfwVeilStyle[key]);
            else if (typeof root.style.removeProperty === 'function') root.style.removeProperty(prop);
        }
    }
    const backgroundSource = String(snapshot.content.backgroundImage || '');
    const backgroundAssetUrl = resolveAssetUrl(snapshot.content.backgroundImage);
    const cgActive = Boolean(snapshot.content && (snapshot.content.cgActive || snapshot.content.illustrationActive));
    if (stageMotion && stageMotion.setAttribute) {
        if (cgActive) stageMotion.setAttribute('data-igs-cg', '1');
        else stageMotion.removeAttribute('data-igs-cg');
    }
    if (current && typeof current === 'object') {
        // 渲染主路径每张快照刷新钉尺寸输入；宽度观察器跨阈值时按同一份输入重算。
        const frameState = current.embeddedFrame || (current.embeddedFrame = {});
        frameState.backgroundSize = snapshot.readerSettings ? snapshot.readerSettings._cgBackgroundSize : '';
        frameState.mode = snapshot.mode;
    }
    pinEmbeddedHostFrame(root, snapshot.readerSettings && snapshot.readerSettings._cgBackgroundSize, snapshot.mode, snapshot.readerSettings && snapshot.readerSettings.embeddedHeight);
    applyFrameRadius(root, snapshot.readerSettings && snapshot.readerSettings.frameRadius);

    let deferCgFocus = false;
    if (bg && backgroundAssetUrl) {
        const prevUpscale = backgroundUpscaleStates.get(bg);
        const upscaleToken = (prevUpscale?.token || 0) + 1;
        const upscaleState = { token: upscaleToken, source: backgroundSource, committed: false, activeUrl: backgroundAssetUrl };
        backgroundUpscaleStates.set(bg, upscaleState);
        const upscaleSettings = snapshot.readerSettings && snapshot.readerSettings.performance && snapshot.readerSettings.performance.upscale;
        const upscaleResult = ctx.upscaler && typeof ctx.upscaler.request === 'function'
            ? ctx.upscaler.request({
                kind: cgActive ? 'cg' : 'background',
                source: backgroundSource,
                assetUrl: backgroundAssetUrl,
                settings: upscaleSettings,
                context: { readerMode: snapshot.mode, renderQuality: appliedRenderQuality },
                onReady: (upscaledUrl) => {
                    const live = backgroundUpscaleStates.get(bg);
                    if (!live || live.token !== upscaleToken || bg.isConnected === false) return;
                    live.activeUrl = upscaledUrl;
                    if (live.committed) {
                        writeBackgroundImage(bg, upscaledUrl, backgroundSource);
                    }
                },
            })
            : null;
        if (upscaleResult && upscaleResult.url) {
            upscaleState.activeUrl = upscaleResult.url;
        }
        const displayBgUrl = upscaleState.activeUrl;
        const cgImageChanged = cgActive && backgroundImageSources.get(bg) !== backgroundSource;
        if (cgImageChanged) {
            const source = backgroundSource;
            const deferred = revealCgImage(root, snapshot, bg, displayBgUrl, source, () => {
                if (backgroundUpscaleStates.get(bg) === upscaleState) upscaleState.committed = true;
                writeBackgroundImage(bg, upscaleState.activeUrl, source);
                bg.setAttribute('data-igs-has-image', '1');
                removeImageLoadingSpinner(bg);
                removeImageEmptyPlaceholder(bg);
            });
            if (deferred) {
                deferCgFocus = true;
                if (backgroundImageKeys.get(bg)) {
                    bg.setAttribute('data-igs-has-image', '1');
                    removeImageLoadingSpinner(bg);
                    removeImageEmptyPlaceholder(bg);
                }
            } else {
                upscaleState.committed = true;
            }
        } else {
            cancelCgReveal(bg);
            upscaleState.committed = true;
            writeBackgroundImage(bg, displayBgUrl, backgroundSource);
            bg.setAttribute('data-igs-has-image', '1');
            removeImageLoadingSpinner(bg);
            removeImageEmptyPlaceholder(bg);
        }
    } else if (bg && backgroundSource && backgroundImageSources.get(bg) === backgroundSource && backgroundImageKeys.get(bg)) {
        // 同一张还没解码出来：留着已经画上的这张。换了素材（比如场景背景换成 CG）就不能留。
    } else if (bg && cgActive && backgroundImageKeys.get(bg)) {
        // 下一张 CG 还没有可画的地址：留着当前这张，不要先清成空白再补上。
    } else if (bg) {
        const prevUpscale = backgroundUpscaleStates.get(bg);
        if (prevUpscale) backgroundUpscaleStates.set(bg, { token: prevUpscale.token + 1, source: '', committed: false, activeUrl: '' });
        cancelCgReveal(bg);
        writeBackgroundImage(bg, '', backgroundSource);
        bg.removeAttribute('data-igs-has-image');
        const expectsImage = snapshot.content.imageExpectedCount > 0
            && snapshot.content.imageBoundCount < snapshot.content.imageExpectedCount;
        const sceneAssetLoading = Boolean(snapshot.content.backgroundImage) && !backgroundAssetUrl;
        if (sceneAssetLoading) {
            removeImageEmptyPlaceholder(bg);
            ensureImageLoadingSpinner(bg);
        } else if (expectsImage && snapshot.content.imageLoading) {
            removeImageEmptyPlaceholder(bg);
            ensureImageLoadingSpinner(bg);
        } else if (expectsImage) {
            ensureImageEmptyPlaceholder(bg, '图片未生成', snapshot.content.illustrationSlot
                ? { busy: snapshot.content.imageRetrying === true, reason: snapshot.content.imageFailureReason }
                : null);
        } else {
            removeImageLoadingSpinner(bg);
            removeImageEmptyPlaceholder(bg);
        }
    }
    // 挂 CG 的页记下本页普通场景背景，战斗面板打开时由样式换上（没有场景图时换成空底色），不显示 CG。
    if (bg && bg.style && typeof bg.style.setProperty === 'function') {
        const backdropUrl = cgActive ? resolveAssetUrl(snapshot.content.sceneBackdrop) : '';
        if (cgActive) bg.style.setProperty('--igs-combat-backdrop', backdropUrl ? `url("${backdropUrl.replace(/"/g, '&quot;')}")` : 'none');
        else bg.style.removeProperty('--igs-combat-backdrop');
    }
    if (!cgActive && bg && bg.style && typeof bg.style.removeProperty === 'function') {
        bg.style.removeProperty('filter');
        bg.style.removeProperty('-webkit-filter');
    }
    if (bgBlur && backgroundAssetUrl && !cgActive) {
        writeBackgroundImage(bgBlur, backgroundAssetUrl);
        bgBlur.style.opacity = '0.72';
        bgBlur.style.display = '';
    } else if (bgBlur) {
        writeBackgroundImage(bgBlur, '');
        bgBlur.style.opacity = '0';
        if (cgActive) bgBlur.style.display = 'none';
    }
    const spriteEl = root.querySelector('#igs-sprite');
    const sceneAssets = snapshot.readerSettings && snapshot.readerSettings._sceneAssets;
    const spriteEnhance = current.spriteEditMode ? '' : spriteEnhanceFilter(sceneAssets && sceneAssets.enabled === true
        ? sceneAssets.spriteEnhance : null);
    let stageSprite = null;
    let fxSprite = null;
    // 同屏重排（探测完成后）算出的说话人位置：图解码回调晚于重排时以它为准，不被首轮的旧位置盖回去。
    let castSpeakerReplan = null;
    const spriteSettings = (snapshot.readerSettings && snapshot.readerSettings.statusHud) || {};
    const hideSpriteNsfw = snapshot.content.sceneNsfw === true && normalizeStatusHudSettings(spriteSettings).nsfwSpriteMode === 'hide';
    const spriteAssetUrl = hideSpriteNsfw || snapshot.content.htmlCardPage === true
        ? null
        : resolveAssetUrl(snapshot.content.spriteImage);
    const live2dBinding = hideSpriteNsfw || snapshot.content.htmlCardPage === true || current.spriteEditMode
        ? null : snapshot.content.spriteLive2d;
    const spritePage = `${snapshot.messageId}:${snapshot.content.currentIndex}`;
    let spriteDecodePending = false;
    const castEnabled = isStageCastEnabled(snapshot);
    const castOn = castEnabled && !hideSpriteNsfw && !isCastCollapsed(snapshot, { spriteEditMode: Boolean(current.spriteEditMode) });
    // 恋爱演出同屏：暧昧档陪衬整层退到背景（recede），修罗场钉住并提亮恋爱对象（rival）。
    const castRomanceMode = castOn ? resolveCastRomanceMode(snapshot) : 'none';
    const castRomancePin = castRomanceMode === 'rival' ? resolveCastRomanceTarget(snapshot) : '';
    // 恋爱演出收成单人（romanceDuo 开启时）：记住说话人站位，进出单人时平移而不瞬移。
    const castRomanceCollapse = castEnabled && !hideSpriteNsfw && !current.spriteEditMode && isCastRomanceDuoEnabled(snapshot) && resolveCastRomanceMode(snapshot) === 'collapse';
    const castView = (root.ownerDocument && root.ownerDocument.defaultView) || {};
    // 窄舞台（宽/高 < 1）上有巨型怪：前景只留说话人，陪衬不上台，让巨型怪的脸露出来。
    const giantNarrow = Boolean(snapshot.content.giantSprite) && !current.spriteEditMode
        && (stageMotion.clientWidth || castView.innerWidth) < (stageMotion.clientHeight || castView.innerHeight);
    const castLayout = layoutCastSlots({
        members: castOn && !giantNarrow && Array.isArray(snapshot.content.castSprites) ? snapshot.content.castSprites : [],
        pin: castRomancePin || snapshot.content.creatureFoePin || '',
        speakerOrder: snapshot.content.speakerCastOrder,
        hasSpeaker: Boolean(spriteAssetUrl || live2dBinding),
        capacity: resolveCastCapacity(snapshot.mode, {
            width: stageMotion.clientWidth || castView.innerWidth,
            height: stageMotion.clientHeight || castView.innerHeight,
        }),
    });
    const speakerSlotX = castLayout.multi && castLayout.speakerPosX != null ? castLayout.speakerPosX : null;
    const castSpeakerKey = snapshot.content.spriteCharacter || snapshot.content.speaker || '';
    const castSpeakerMood = snapshot.content.spriteMood || '';
    const castSpeakerOutfit = snapshot.content.spriteOutfit || '';
    const castSlotLayouts = snapshot.readerSettings.castSlotLayouts || {};
    const spriteLayouts = snapshot.readerSettings.spriteLayouts;
    // 非人角色（characterDna[名].creature）：体型缩放交给 creature-layout；人类角色查不到档案，原样返回。
    const creatureDna = snapshot.readerSettings._sceneAssets && snapshot.readerSettings._sceneAssets.characterDna;
    const creatureOfName = (name) => creatureDisplayProfileOf(creatureDna, name);
    const presentSpriteLayout = (character, mood, outfit) => {
        const height = resolveSpriteBaseScale(snapshot.readerSettings._sceneAssets, snapshot.readerSettings, character);
        const shown = applySpriteDisplayScale(
            resolveSpriteLayout(spriteLayouts, snapshot.mode, character, mood, outfit, height.defaultScale, height.characterScale),
            snapshot.readerSettings.spriteDisplayScale,
        );
        const creature = creatureOfName(character);
        if (!creature) return shown;
        const manual = height.characterScale != null || Boolean(spriteLayouts && spriteLayouts[spriteHeightLayoutKey(spriteLayouts, snapshot.mode, character, mood, outfit)]);
        return applyCreatureScale(creature, shown, snapshot.readerSettings.creatureDisplay, manual);
    };
    const heightMeta = (character, mood, outfit, layout) => ({
        layoutKey: spriteHeightLayoutKey(spriteLayouts, snapshot.mode, character, mood, outfit),
        heightPos: { posX: layout.posX, posY: layout.posY },
    });
    const withCastSlot = (entry, character, outfit, slotIndex) => {
        const slotKey = slotIndex == null ? '' : castSlotKey(snapshot.mode, castLayout.count, slotIndex, spriteIdentity(character, outfit));
        const saved = slotKey ? castSlotLayouts[slotKey] : null;
        return { ...applySavedCastSlot(entry, saved), slotKey };
    };
    const speakerLayout = presentSpriteLayout(castSpeakerKey, castSpeakerMood, castSpeakerOutfit);
    const castPlanInput = castLayout.multi && !current.spriteEditMode ? {
        stageW: stageMotion.clientWidth,
        stageH: stageMotion.clientHeight,
        align: isCastAlignEnabled(snapshot),
        speaker: spriteAssetUrl ? withCastSlot({
            ...speakerLayout,
            ...(speakerSlotX != null ? { posX: speakerSlotX, centerX: castLayout.speakerCenterX } : {}),
            ...heightMeta(castSpeakerKey, castSpeakerMood, castSpeakerOutfit, speakerLayout),
            character: castSpeakerKey,
            ...(creatureOfName(castSpeakerKey) ? { creature: creatureOfName(castSpeakerKey) } : {}),
            url: spriteAssetUrl,
            order: Number.isFinite(snapshot.content.speakerCastOrder) ? snapshot.content.speakerCastOrder : Number.MAX_SAFE_INTEGER,
            head: resolveSpriteHead(snapshot.readerSettings.spriteHeads, castSpeakerKey, castSpeakerMood, castSpeakerOutfit),
        }, castSpeakerKey, castSpeakerOutfit, castLayout.speakerSlot) : null,
        members: castLayout.members.map((m) => {
            const layout = presentSpriteLayout(m.character, m.mood, m.outfit);
            return withCastSlot({
                character: m.character,
                ...(creatureOfName(m.character) ? { creature: creatureOfName(m.character) } : {}),
                url: resolveAssetUrl(m.image),
                order: m.order,
                posX: m.posX == null ? layout.posX : m.posX,
                centerX: m.centerX,
                posY: layout.posY,
                scale: layout.scale,
                head: resolveSpriteHead(snapshot.readerSettings.spriteHeads, m.character, m.mood, m.outfit),
                ...heightMeta(m.character, m.mood, m.outfit, layout),
            }, m.character, m.outfit, m.slotIndex);
        }).filter((m) => m.url),
        peek: url => peekSpriteHead(url, root.ownerDocument),
    } : null;
    // 站位姿态（castStage）只作用于多人布局：收成单人或槽位编辑时 castPlanInput 为空，姿态自然暂停。
    const castPlan = castPlanInput ? resolveCastPosePlan(snapshot, planCastLayouts(castPlanInput), castSpeakerKey) : null;
    const castFocus = castRomancePin;
    let speakerBack = null;
    const castTurnKinds = {};
    if (castPlan) {
        const turnKey = castKeyOfSnapshot(snapshot);
        for (const [name, kind] of Object.entries((snapshot.content.fx && snapshot.content.fx.turns) || {})) castTurnKinds[turnKey(name) || name] = kind;
    }
    const castFxTargets = castPlan ? castPlan.members.map((m) => ({ character: m.character, url: m.url, posX: m.posX, posY: m.posY, scale: m.scale, head: m.head, flip: m.flip === true })) : [];
    if (spriteEl && spriteAssetUrl) {
        cancelSpriteExit(current, spriteEl);
        if (spriteEnhance && !current.spriteEditMode) spriteEl.style.setProperty('--igs-sprite-enhance', spriteEnhance);
        else spriteEl.style.removeProperty('--igs-sprite-enhance');
        const spriteNarration = ['narration', 'chat', 'system'].includes(snapshot.content.textType) && spriteSettings.dimSpriteOnNarration !== false;
        // 旁白压暗由 .igs-sprite-narration 写入 --igs-sprite-dim，与环境滤镜在样式表里合成。
        spriteEl.classList.toggle('igs-sprite-narration', spriteNarration);
        const nextLook = spriteLookOf(snapshot.content, spriteAssetUrl);
        const formAssets = snapshot.readerSettings && snapshot.readerSettings._sceneAssets;
        if (!current.spriteEditMode && isOutfitSwap(current.spriteLook, nextLook)
            && (isFormOutfit(formAssets, nextLook.character, current.spriteLook.outfit) || isFormOutfit(formAssets, nextLook.character, nextLook.outfit))) playSpriteFormShift(spriteEl);
        current.spriteLook = nextLook;
        // 尺寸在换图之前读完。换上还没解码的图再读布局，会把空的全屏立绘层画出来，就是一闪黑。
        const stageW = stageMotion.clientWidth || castView.innerWidth;
        const stageH = stageMotion.clientHeight || castView.innerHeight;
        let spritePose = null;
        let speakerCreature = null;
        speakerBack = null;
        if (!current.spriteEditMode) {
            const spriteKey = snapshot.content.spriteCharacter || snapshot.content.speaker;
            const spriteMood = snapshot.content.spriteMood || '';
            const spriteOutfit = snapshot.content.spriteOutfit || '';
            const layout = { ...presentSpriteLayout(spriteKey, spriteMood, spriteOutfit) };
            const speakerPose = castPlan && castPlan.speaker
                ? { flip: castPlan.speaker.flip === true, back: castPlan.speaker.back === true, backText: castPlan.speaker.backText || '', turn: resolveSpeakerPose(snapshot, spriteKey).turn }
                : resolveSpeakerPose(snapshot, spriteKey);
            if (castPlan && castPlan.speaker) Object.assign(layout, { posX: castPlan.speaker.posX, posY: castPlan.speaker.posY, scale: castPlan.speaker.scale });
            else if (speakerSlotX != null) layout.posX = speakerSlotX;
            // 非人角色单人显示：悬浮、溢出按头部对齐交给 creature-layout（图的探测结果按地址缓存，没有时探测完回头重摆）。
            speakerCreature = castPlan && castPlan.speaker ? null : creatureOfName(spriteKey);
            // 窄舞台巨型怪在场：说话人站到与巨型怪头部相反的一侧。
            const asideOn = giantNarrow && !(castPlan && castPlan.speaker);
            if (speakerCreature || asideOn) {
                const speakerHead = resolveSpriteHead(snapshot.readerSettings.spriteHeads, spriteKey, spriteMood, spriteOutfit);
                const giantUrl = asideOn ? resolveAssetUrl(snapshot.content.giantSprite.image) : '';
                const creaturePlace = (info, giantInfo) => {
                    const aside = asideOn ? giantAsideCenter({ stageW, stageH, probed: giantInfo }) : null;
                    if (speakerCreature) return placeCreature({ stageW, stageH, profile: speakerCreature, sprite: layout, probed: info, head: speakerHead, centerX: aside });
                    const posX = posXForCenterPct(stageW, stageH, layout.scale, info, aside);
                    return { scale: Number(layout.scale), posX: posX == null ? layout.posX : posX, posY: Number(layout.posY) };
                };
                const early = peekSpriteHead(spriteAssetUrl, root.ownerDocument);
                const earlyGiant = giantUrl ? peekSpriteHead(giantUrl, root.ownerDocument) : null;
                Object.assign(layout, creaturePlace(early, earlyGiant));
                if (!early || (giantUrl && !earlyGiant)) {
                    const token = {};
                    current.creatureSingleToken = token;
                    Promise.all([probeSpriteHead(spriteAssetUrl, root.ownerDocument), giantUrl ? probeSpriteHead(giantUrl, root.ownerDocument) : null]).then(([info, giantInfo]) => {
                        if (!info || current.creatureSingleToken !== token || current.spriteEditMode || !spritePose || !spriteEl) return;
                        const placed = creaturePlace(info, giantInfo);
                        Object.assign(spritePose.layout, placed);
                        spriteEl.style.backgroundSize = spriteBackgroundSize(placed.scale);
                        spriteEl.style.backgroundPosition = `${placed.posX}% ${placed.posY}%`;
                        if (fxSprite) Object.assign(fxSprite, { posX: placed.posX, posY: placed.posY, scale: placed.scale });
                        if (stageSprite) stageSprite.posX = placed.posX;
                        if (spritePose.flip) applySpeakerFlip(spriteEl, true, placed.posX, spriteWidthPercent(stageW, stageH, { ...placed, naturalW: info.naturalW, naturalH: info.naturalH }));
                    }, () => {});
                }
            }
            // 背影：已换成登记的「背影」图时不再镜像、不压暗；没有这张图时镜像 + 压暗 + 略缩小。
            const backArt = speakerPose.back === true && snapshot.content.spriteBackArt === true;
            const visualFlip = backArt ? false : speakerPose.flip;
            const backFallback = speakerPose.back === true && !backArt;
            if (backFallback) layout.scale = Math.round(Number(layout.scale) * SPRITE_BACK_SCALE * 100) / 100;
            stageSprite = { url: spriteAssetUrl, key: spriteKey, posX: Number(layout.posX) };
            fxSprite = { url: spriteAssetUrl, posX: Number(layout.posX), posY: Number(layout.posY), scale: Number(layout.scale), head: resolveSpriteHead(snapshot.readerSettings.spriteHeads, spriteKey, spriteMood, spriteOutfit), multi: Boolean(castPlan && castPlan.members.length), flip: visualFlip };
            const probed = peekSpriteHead(spriteAssetUrl, root.ownerDocument);
            speakerBack = speakerPose.back ? speakerPose.backText || BACK_HINT_DEFAULT : null;
            spritePose = { layout, flip: fxSprite.flip, back: backFallback, turn: backArt ? '' : speakerPose.turn, widthPct: spriteWidthPercent(stageW, stageH, { ...layout, naturalW: probed && probed.naturalW, naturalH: probed && probed.naturalH }), spriteKey, spriteMood, spriteOutfit };
        }
        spriteDecodePending = revealSpriteImage(spriteEl, spriteAssetUrl, () => {
            writeBackgroundImage(spriteEl, spriteAssetUrl);
            spriteEl.style.display = 'block';
            spriteEl.style.position = 'absolute';
            spriteEl.style.inset = '0';
            spriteEl.style.width = '100%';
            spriteEl.style.height = '100%';
            spriteEl.style.transform = 'none';
            // 立绘编辑时显示基础站位：先清翻转，非编辑时在下方按姿态重新写入。
            applySpeakerFlip(spriteEl, false);
            spriteEl.style.bottom = 'auto';
            spriteEl.style.left = 'auto';
            spriteEl.style.filter = '';
            spriteEl.style.setProperty('-webkit-filter', '');
            const wait = current.spriteTextWait;
            if (wait && wait.page === spritePage) wait.release();
            setCreatureFloat(spriteEl, Boolean(spritePose && speakerCreature && speakerCreature.anchor === 'float'));
            if (!spritePose) return;
            if (castSpeakerReplan) Object.assign(spritePose.layout, { posX: castSpeakerReplan.posX, posY: castSpeakerReplan.posY, scale: castSpeakerReplan.scale });
            spriteEl.style.backgroundSize = spriteBackgroundSize(spritePose.layout.scale);
            spriteEl.style.backgroundPosition = `${spritePose.layout.posX}% ${spritePose.layout.posY}%`;
            applySpeakerFlip(spriteEl, spritePose.flip, spritePose.layout.posX, spritePose.widthPct);
            if (spritePose.back) spriteEl.setAttribute('data-igs-sprite-back', '1');
            else spriteEl.removeAttribute('data-igs-sprite-back');
            // 转身判定按角色记住上次朝向（同一楼内），中间隔了旁白页 / 别人说话也能接上；同一页重绘不重播。
            const turnPage = `${snapshot.messageId}:${snapshot.content.currentIndex}`;
            const facing = spriteFacingOf(current, snapshot.messageId);
            const memo = facing.get(spritePose.spriteKey);
            const freshPage = !memo || memo.page !== turnPage;
            if (!current.spriteTurn || current.spriteTurn.page !== turnPage) cancelSpriteTurn(spriteEl);
            const fromFlip = memo ? memo.flip : false;
            const shouldTurn = freshPage && (fromFlip !== spritePose.flip || spritePose.turn === 'glance');
            if (shouldTurn) {
                playSpriteTurn(spriteEl, {
                    from: fromFlip, to: spritePose.flip, prop: 'rotate', variant: spritePose.turn, posX: spritePose.layout.posX,
                    reduced: prefersReducedMotion(), lowQuality: root.getAttribute('data-igs-quality') === 'low', stage: stageMotion,
                    sound: normalizeFxSoundSettings(snapshot.readerSettings && snapshot.readerSettings.fxSound),
                });
            }
            igsDebug('[DEBUG-sprite] pose', { speaker: spritePose.spriteKey, from: fromFlip, to: spritePose.flip, turn: spritePose.turn, backFallback: spritePose.back, backArt: snapshot.content.spriteBackArt === true, played: shouldTurn });
            // 甩头离开那一页之后视为回台正面：记成正面，免得回来时多播一次转回。
            facing.set(spritePose.spriteKey, { page: turnPage, flip: spritePose.turn === 'storm' ? false : spritePose.flip });
            current.spriteTurn = { page: turnPage, key: spritePose.spriteKey, flip: spritePose.flip };
            igsDebug('[DEBUG-sprite] apply-layout', { mode: snapshot.mode, speaker: spritePose.spriteKey, mood: spritePose.spriteMood, outfit: spritePose.spriteOutfit, index: snapshot.content.currentIndex, layout: { ...spritePose.layout } });
        });
    } else if (spriteEl && current.spriteExit) {
        cancelSpriteReveal(spriteEl);
    } else if (spriteEl) {
        cancelSpriteReveal(spriteEl);
        const exiting = snapshot.content.spriteLeft === true && Boolean(current.spriteLook) && spriteEl.style.display === 'block' && !current.spriteEditMode;
        setCreatureFloat(spriteEl, false);
        spriteEl.style.removeProperty('--igs-sprite-enhance');
        current.spriteLook = null;
        current.spriteTurn = null;
        cancelSpriteTurn(spriteEl);
        spriteEl.removeAttribute('data-igs-sprite-back');
        clearSpriteOutfitSwap(spriteEl);
        const fading = exiting && playSpriteExit(current, spriteEl, { reduced: prefersReducedMotion(), lowQuality: root.getAttribute('data-igs-quality') === 'low', enabled: resolveSpriteSlideGates(snapshot.readerSettings).slide });
        if (!fading) {
            applySpeakerFlip(spriteEl, false);
            spriteEl.classList.remove('igs-sprite-narration');
            applySpeakerFlip(spriteEl, false);
            // 先藏再清图。清掉图时层还亮着，下一回读布局会把空层画成一闪黑。
            spriteEl.style.display = 'none';
            writeBackgroundImage(spriteEl, '');
            spriteEl.style.filter = '';
            spriteEl.style.setProperty('-webkit-filter', '');
        }
    }
    if (spriteEl) {
        const liveLayout = { ...presentSpriteLayout(castSpeakerKey, castSpeakerMood, castSpeakerOutfit) };
        if (speakerSlotX != null) liveLayout.posX = speakerSlotX;
        syncLive2dStage(root, spriteEl, current, live2dBinding, liveLayout);
        if (live2dBinding) {
            spriteEl.classList.toggle('igs-sprite-narration', ['narration', 'chat', 'system'].includes(snapshot.content.textType) && spriteSettings.dimSpriteOnNarration !== false);
            // 图片专用的裁切/换装/头像探测不得处理 WebGL 模型；静态陪衬仍走原布局。
            stageSprite = null; fxSprite = null;
        }
    }
    const castReduced = prefersReducedMotion();
    const slideGates = resolveSpriteSlideGates(snapshot.readerSettings);
    // 陪衬朝向说话人：减少动效、暧昧退场或开关关闭时不倾；旁白页（无说话人槽位）保持上一页朝向。
    const castLean = !castReduced && castRomanceMode !== 'recede' && isCastLeanEnabled(snapshot)
        ? { speakerX: speakerSlotX, keep: speakerSlotX == null }
        : null;
    let castSpeakerMotion = null;
    let castCollapseMove = null;
    let castReactMarks = [];
    current.castAlignToken = null;
    const castEditing = Boolean(current.spriteEditMode && current.spriteEditMode.kind === 'cast');
    if (!castEditing && castPlan && castPlan.members.length) {
        const collapsedFrom = current.castCollapsedFrom && current.castCollapsedFrom.messageId === snapshot.messageId ? current.castCollapsedFrom : null;
        const prevStage = current.castStage || (collapsedFrom ? { speaker: collapsedFrom.speaker, speakerX: collapsedFrom.speakerX, members: [], memberX: {} } : null);
        current.castCollapsedFrom = null;
        const speakerKey = stageSprite ? stageSprite.key : '';
        const handoff = resolveCastHandoff(prevStage, { speaker: speakerKey, members: castPlan.members.map((m) => m.character) });
        // 陪衬反应：点名提亮每次渲染都带上；动作只在进入新页时播一次，同页重绘不重播。
        const castReact = resolveCastReactPage(snapshot, castPlan.members);
        castReactMarks = castReact.marks;
        // 贴底探测未就绪时，新上台的陪衬等下方重排完成再滑入（applyCastToDom 内有超时兜底）。
        let releaseCastAlign = () => {};
        const castAlignReady = castPlan.pending.length ? new Promise((resolve) => { releaseCastAlign = resolve; }) : null;
        applyCastToDom(root, markCalledCast(castPlan.members, castReact.called), { reduced: castReduced, slide: slideGates.slide, move: slideGates.move, handoff, focus: castFocus, lean: castLean, entrances: castStageEntrances(snapshot), ready: castAlignReady, spriteEnhance, turn: castTurnKinds, lowQuality: root.getAttribute('data-igs-quality') === 'low', turnStage: stageMotion, turnSound: normalizeFxSoundSettings(snapshot.readerSettings && snapshot.readerSettings.fxSound) });
        if (creatureDna) syncCastFloat(root, (name) => { const c = creatureOfName(name); return Boolean(c && c.anchor === 'float'); });
        const castReactKey = `${snapshot.messageId}:${snapshot.content.currentIndex}`;
        if (current.castReactKey !== castReactKey) {
            current.castReactKey = castReactKey;
            playCastBeats(root, castReact.beats, { reduced: castReduced });
        }
        if (stageSprite && fxSprite && prevStage && !castReduced) {
            castSpeakerMotion = { prevStage, handoff, speaker: { key: speakerKey, posX: stageSprite.posX, posY: fxSprite.posY } };
        }
        current.castStage = {
            speaker: speakerKey,
            speakerX: stageSprite ? stageSprite.posX : null,
            members: castPlan.members.map((m) => m.character),
            memberX: Object.fromEntries(castPlan.members.map((m) => [m.character, m.posX])),
            entries: [
                ...(castPlan.speaker && stageSprite ? [{ character: speakerKey, speaker: true, key: castPlan.speaker.slotKey, layoutKey: castPlan.speaker.layoutKey, heightPos: castPlan.speaker.heightPos, heightScale: castPlan.speaker.heightScale, url: castPlan.speaker.url, posX: castPlan.speaker.posX, posY: castPlan.speaker.posY, scale: castPlan.speaker.scale, auto: castPlan.speaker.auto }] : []),
                ...castPlan.members.map((m) => ({ character: m.character, speaker: false, key: m.slotKey, layoutKey: m.layoutKey, heightPos: m.heightPos, heightScale: m.heightScale, url: m.url, posX: m.posX, posY: m.posY, scale: m.scale, auto: m.auto })),
            ],
        };
        if (castPlan.pending.length) {
            const token = {};
            current.castAlignToken = token;
            Promise.all(castPlan.pending.map((url) => probeSpriteHead(url, root.ownerDocument).catch(() => null))).then(() => {
                if (current.castAlignToken !== token || current.spriteEditMode) return;
                const again = resolveCastPosePlan(snapshot, planCastLayouts(castPlanInput), castSpeakerKey);
                if (again.speaker && spriteEl) {
                    castSpeakerReplan = again.speaker;
                    spriteEl.style.backgroundSize = spriteBackgroundSize(again.speaker.scale);
                    spriteEl.style.backgroundPosition = `${again.speaker.posX}% ${again.speaker.posY}%`;
                    if (fxSprite) Object.assign(fxSprite, { posY: Number(again.speaker.posY), scale: Number(again.speaker.scale) });
                }
                applyCastToDom(root, markCalledCast(again.members, castReact.called), { reduced: true, focus: castFocus, lean: castLean, spriteEnhance });
                if (creatureDna) syncCastFloat(root, (name) => { const c = creatureOfName(name); return Boolean(c && c.anchor === 'float'); });
                const fxTargetOf = new Map(castFxTargets.map((t) => [t.character, t]));
                for (const m of again.members) {
                    const t = fxTargetOf.get(m.character);
                    if (t) Object.assign(t, { posX: m.posX, posY: m.posY, scale: m.scale });
                }
                relayoutComic(root);
                repositionFxSymbols(root, { speaker: fxSprite, cast: castFxTargets });
                repositionBattleImpacts(root, { speaker: fxSprite, cast: castFxTargets });
                // 贴底改了位置，槽位编辑的起点要跟着更新，否则拖动从旧值开始。高度不变。
                if (current.castStage && Array.isArray(current.castStage.entries)) {
                    const byChar = new Map(again.members.map((m) => [m.character, m]));
                    current.castStage.entries = current.castStage.entries.map((e) => {
                        const next = e.speaker ? again.speaker : byChar.get(e.character);
                        return next ? { ...e, posX: next.posX, posY: next.posY, scale: next.scale, auto: next.auto || e.auto, heightScale: next.heightScale ?? e.heightScale } : e;
                    });
                }
            }).finally(() => releaseCastAlign());
        }
    } else if (!castEditing) {
        const prevStage = current.castStage || null;
        if (castRomanceCollapse && prevStage && stageSprite && fxSprite && !castReduced && prevStage.speaker === stageSprite.key && prevStage.speakerX != null) {
            castCollapseMove = { fromX: prevStage.speakerX, toX: stageSprite.posX, posY: fxSprite.posY };
        }
        current.castCollapsedFrom = castRomanceCollapse && stageSprite
            ? { messageId: snapshot.messageId, speaker: stageSprite.key, speakerX: stageSprite.posX, posY: fxSprite ? fxSprite.posY : null }
            : null;
        current.castStage = null;
        if (castEnabled) applyCastToDom(root, [], { reduced: castReduced, slide: slideGates.slide, move: slideGates.move });
        else clearCastDom(root);
    }
    // 巨型层：立绘层之后、背景之上，铺满舞台并溢出；不占同屏槽位，同时最多一只。无巨型且从未显示过时不碰 DOM。
    const giantContent = !current.spriteEditMode ? snapshot.content.giantSprite : null;
    if (giantContent || current.giantShown) {
        const giantUrl = giantContent ? resolveAssetUrl(giantContent.image) : '';
        // 窄舞台且前景有人物：巨型怪头部偏到与人物相反的一侧（人物 82% 侧时约 36%，镜像 64%）。
        const giantInfo = giantUrl && giantNarrow ? peekSpriteHead(giantUrl, root.ownerDocument) : null;
        const giantHeadX = giantUrl && giantNarrow && snapshot.content.spriteImage ? (giantAsideCenter({ stageW: stageMotion.clientWidth || castView.innerWidth, stageH: stageMotion.clientHeight || castView.innerHeight, probed: giantInfo }) === 82 ? 0.36 : 0.64) : 0.5;
        applyGiantLayer(root, giantUrl ? { character: giantContent.character, url: giantUrl } : null, {
            headX: giantHeadX,
            stageW: stageMotion.clientWidth || castView.innerWidth,
            stageH: stageMotion.clientHeight || castView.innerHeight,
            reduced: castReduced,
            peek: (url) => peekSpriteHead(url, root.ownerDocument),
            probe: (url) => probeSpriteHead(url, root.ownerDocument),
        });
        current.giantShown = Boolean(giantUrl);
    }
    const castRomanceMark = !castEditing && castPlan && castPlan.members.length ? castRomanceAttr(snapshot.mode, castRomanceMode) : '';
    if (stageMotion && typeof stageMotion.setAttribute === 'function') {
        if (castRomanceMark) stageMotion.setAttribute('data-igs-cast-romance', castRomanceMark);
        else if (typeof stageMotion.removeAttribute === 'function') stageMotion.removeAttribute('data-igs-cast-romance');
        // 同屏正好两人：标出说话人侧别，供撑伞等区间演出让两人略向中间靠拢（样式见 fx-range-style）。
        const castDuo = !castEditing && castPlan && castPlan.members.length ? castDuoAttr(castPlan) : '';
        if (castDuo) stageMotion.setAttribute('data-igs-cast-duo', castDuo);
        else if (typeof stageMotion.removeAttribute === 'function') stageMotion.removeAttribute('data-igs-cast-duo');
    }
    if (textEl) {
        const theme = resolveActiveTheme(snapshot);
        const sceneAssetsEnabled = snapshot.readerSettings._sceneAssets && snapshot.readerSettings._sceneAssets.enabled;
        const textType = snapshot.content.textType || 'narration';
        const textFxOn = Boolean(snapshot.readerSettings.textFx && snapshot.readerSettings.textFx.enabled);
        const bilingualDisplay = resolveBilingualDisplay(snapshot.readerSettings.bilingual, snapshot.readerSettings._bilingualDisplay);
        const renderedHtml = applyItemMentionMarkup(applyTextFxMarkup(renderBilingualHtml(renderDialogueHtml(snapshot.content.displayText, theme, sceneAssetsEnabled), bilingualDisplay, normalizeBilingualSettings(snapshot.readerSettings.bilingual).layout), textFxOn), itemMentionsOf(snapshot));
        const textRenderKey = [snapshot.messageId, snapshot.content.currentIndex, textType, renderedHtml].join(':');

        typewriterTextType = textType === 'system' ? 'narration' : textType;
        typewriterRenderKey = textRenderKey;
        const sameTextRender = Boolean(textEl.dataset && textEl.dataset.igsTextRenderKey === textRenderKey);
        if (!sameTextRender) {
            cancelTypewriter(textEl, { finish: false });
            disarmTextFx(textEl);
            textEl.innerHTML = renderedHtml;
            if (textEl.dataset) textEl.dataset.igsTextRenderKey = textRenderKey;
        }
        applyDialogTextSize(textEl, snapshot.readerSettings.fontSize);
        textEl.style.fontWeight = snapshot.readerSettings.dialogFontWeight == null ? '' : String(snapshot.readerSettings.dialogFontWeight);
        const textEffect = dialogTextEffectCss(snapshot.readerSettings);
        textEl.style.paintOrder = textEffect.paintOrder;
        textEl.style.webkitTextStroke = textEffect.stroke;
        textEl.style.textShadow = textEffect.shadow || (textEffect.stroke ? 'none' : '');
        textEl.style.marginTop = '';
        textEl.style.paddingTop = '';
        const isNarration = textType === 'narration';
        const isThought = textType === 'thought';
        if (dialog) dialog.setAttribute('data-igs-text-type', textType);
        const systemRole = textType === 'system' ? normalizeSystemRoleSettings(snapshot.readerSettings.systemRole) : null;
        const segFont = systemRole ? systemRole.font || theme.narrationFont : isThought ? theme.thoughtFont : isNarration ? theme.narrationFont : theme.textFont;
        const segColor = systemRole ? systemRole.color || theme.narrationColor : isThought ? theme.thoughtColor : isNarration ? theme.narrationColor : theme.textColor;
        const segAlign = systemRole ? systemRole.align : isThought ? theme.thoughtAlign : isNarration ? theme.narrationAlign : theme.textAlign;
        const themeEnabled = sceneAssetsEnabled || materialDialog;
        applyAlignStyle(textEl, themeEnabled ? segAlign : '');
        if (themeEnabled && segFont && segFont !== 'inherit') {
            textEl.style.fontFamily = segFont;
            const themeFonts = [theme.nameFont, theme.textFont, theme.thoughtFont, theme.narrationFont];
            // 选了上传字体才读字体表注册，其余页面不碰 localStorage。
            if (themeFonts.some((stack) => String(stack || '').includes('IGSUserFont-'))) {
                const hostDoc = textEl.ownerDocument;
                registerCustomFonts(hostDoc, loadCustomFonts((hostDoc && hostDoc.defaultView) || globalThis));
            }
            preloadDialogFonts(textEl.ownerDocument, themeFonts);
        } else {
            textEl.style.fontFamily = '';
        }
        // 手机演出（社区 / 风暴 / 直播）的文字跟随旁白字体：自选了就写变量，没选就移除，样式里回落到阅读器默认字体。
        const narrationFont = themeEnabled && theme.narrationFont && theme.narrationFont !== 'inherit' ? theme.narrationFont : '';
        if (root.style) {
            if (narrationFont) root.style.setProperty('--igs-narration-font', narrationFont);
            else root.style.removeProperty('--igs-narration-font');
        }
        applyDialogFontMetrics(textEl, themeEnabled ? segFont : '');
        if (themeEnabled && segColor) {
            textEl.style.color = segColor;
        } else {
            textEl.style.color = '';
        }
        // 对话框底部快捷栏跟正文同色：颜色只写在正文上，按钮栏继承到的是对话框外层的浅色，浅色对话框上就看不见。
        const quickBar = dialog && dialog.querySelector('#igs-dialog-bar');
        const view = textEl.ownerDocument && textEl.ownerDocument.defaultView;
        const barRs = snapshot.readerSettings;
        const quality = typeof root.getAttribute === 'function' ? (root.getAttribute('data-igs-quality') || '') : '';
        const chromeSceneTime = resolveWeatherFxTime(snapshot.content && snapshot.content.sceneTime) || '';
        const chromeSig = [
            dialogSettings.dialogSkin || '',
            textType,
            chromeSceneTime,
            themeEnabled ? 1 : 0,
            segColor || '',
            theme.textColor || '',
            theme.thoughtColor || '',
            theme.narrationColor || '',
            theme.dialogBg || '',
            theme.bgOpacity ?? '',
            barRs.glassOpacity ?? '',
            barRs.glassBackdropFilter ?? '',
            barRs.dialogBarColor || '',
            barRs.toolbarColor || '',
            barRs.folioTone || '',
            barRs.magicHouse || '',
            barRs.magicAccent || '',
            barRs.mermaidTone || '',
            barRs.mermaidAccent || '',
            materialDialog ? 1 : 0,
            quality,
        ].join('|');
        const cachedChrome = chromeColorCache.get(root);
        if (!cachedChrome || cachedChrome.sig !== chromeSig || cachedChrome.quickBar !== quickBar) {
            // 正文与对话框的计算样式各只取一次，先读后写（下面写样式不会再触发重算）。
            const canComputed = Boolean(view && typeof view.getComputedStyle === 'function');
            const textComputed = canComputed ? view.getComputedStyle(textEl) : null;
            const dialogComputed = canComputed && dialog ? view.getComputedStyle(dialog) : null;
            const inkNow = textComputed ? textComputed.color || '' : '';
            const plateRaw = dialogComputed ? dialogComputed.backgroundColor : '';
            const blurRaw = dialogComputed ? dialogComputed.backdropFilter : '';
            const customBarColor = /^#[0-9a-fA-F]{6}$/.test(barRs.dialogBarColor) || /^#[0-9a-fA-F]{6}$/.test(barRs.toolbarColor);
            if (quickBar && canComputed) quickBar.style.color = customBarColor ? '' : inkNow;
            // 顶部工具栏淡淡跟随皮肤：底板取对话框底色、图标取正文色；切图皮肤的对话框没有底色，按正文深浅配一块反差底。
            if (canComputed && root.style && typeof root.style.setProperty === 'function') {
                const ink = inkNow;
                const rgba = (value) => (String(value).match(/[\d.]+/g) || []).map(Number);
                const [r = 255, g = 255, b = 255] = rgba(ink);
                const plateParts = rgba(plateRaw);
                const plateAlpha = plateParts.length > 3 ? plateParts[3] : (plateParts.length ? 1 : 0);
                const lightInk = (r * 299 + g * 587 + b * 114) / 1000 > 140;
                const plateLight = plateParts.length >= 3 && (plateParts[0] * 299 + plateParts[1] * 587 + plateParts[2] * 114) / 1000 > 140;
                const plate = plateAlpha >= 0.15 && plateLight !== lightInk ? `rgb(${plateParts.slice(0, 3).join(',')})` : (lightInk ? 'rgb(18,18,20)' : 'rgb(246,244,240)');
                if (ink) root.style.setProperty('--igs-bar-ink', ink);
                root.style.setProperty('--igs-bar-plate', plate);
                const dialogBlur = dialog ? Number((String(blurRaw || '').match(/blur\(([\d.]+)px\)/) || [])[1]) : 0;
                root.style.setProperty('--igs-bar-blur', dialogBlur > 0 && quality !== 'low' ? `blur(${Math.min(dialogBlur, 10)}px)` : 'none');
            }
            chromeColorCache.set(root, { sig: chromeSig, quickBar });
        }
        // 字体、字号定下后再量：放不下一行的注音改成译文单独成行，打字机随后按改好的排版测量。
        if (isBilingualRuby(bilingualDisplay)) fitBilingualRuby(textEl);
    }
    const stageShakeSettings = snapshot.readerSettings && snapshot.readerSettings.stageShake;
    const stageShakeKey = [
        snapshot.messageId,
        snapshot.content && snapshot.content.currentIndex,
        snapshot.content && snapshot.content.statusEmotion,
        snapshot.content && snapshot.content.displayText,
    ].join(':');
    const stageShake = applyStageShakeEffect(stageMotion, {
        settings: stageShakeSettings,
        emotion: snapshot.content && snapshot.content.statusEmotion,
        key: stageShakeKey,
        playSfx: () => playCameraImpactSfx(normalizeFxSoundSettings(snapshot.readerSettings && snapshot.readerSettings.fxSound)),
    });
    const fxTheme = resolveActiveTheme(snapshot);
    // 社区手机里牵涉到在场角色的新帖：该角色头顶冒一个漫符（已有陪衬反应符号的角色不重复）。
    const feedMarks = feedMarksForSnapshot(snapshot, { userName: ctx.userName, speakerKey: castSpeakerKey, members: castFxTargets.map((t) => t.character) })
        .filter((mark) => !castReactMarks.some((m) => m.character === mark.character));
    const fxResult = applyFxToDom(root, snapshot, {
        sprite: fxSprite,
        cast: castFxTargets,
        castMarks: feedMarks.length ? [...castReactMarks, ...feedMarks] : castReactMarks,
        resolveAssetUrl,
        theme: fxTheme,
        userName: ctx.userName,
    });
    // 获得物品演出：默认关闭；图片只读本聊天本地缓存，同页重绘不重播。
    renderItemFx(root, snapshot, { resolveItemImage: ctx.resolveItemImage, chatId: ctx.chatId, theme: fxTheme });
    // 卡牌战斗成长演出：只播已入库的成长事件，同页重绘不重播。
    renderGrowthFx(root, snapshot);
    // 正文 d20 判定徽记：只显示程序复算结果，本页常驻，换页撤下。
    renderCheckBadges(root, snapshot);
    // 战斗演出：默认关闭；只读 igs-fx:battle / hit 标签，不显示数值。
    renderBattleFx(root, snapshot, {
        chatId: ctx.chatId,
        theme: fxTheme,
        sprite: fxSprite,
        cast: castFxTargets,
        resolveAssetUrl,
    });
    // 照片记下拍摄时场景是否 NSFW，锁屏壁纸只用明确不是 NSFW 的照片。
    const onDailyPhoto = typeof ctx.onDailyPhoto === 'function'
        ? (photo) => ctx.onDailyPhoto({ ...photo, nsfw: Boolean(snapshot.content && (snapshot.content.sceneNsfw === true || snapshot.content.cgNsfw === true)) })
        : ctx.onDailyPhoto;
    const dailyFxResult = renderDailyFx(root, snapshot, { onPhoto: onDailyPhoto, sprite: fxSprite, cast: castFxTargets });
    // 弹幕：直播间 / 观众弹幕 / 内心弹幕，默认全关，全关时不建层。
    // userName 为用户角色名：直播主播名与之相同时自动切主播视角。
    applyDanmakuToDom(root, snapshot, { autoPlay: Boolean(current && current.autoPlay && current.autoPlay.enabled), sprite: fxSprite, resolveAssetUrl, userName: ctx.userName, chatId: ctx.chatId, onLivePortraitMove: ctx.onLivePortraitMove, albumWallUrl: ctx.albumWallUrl });
    applyHtmlCardToDom(root, snapshot.content, ctx);
    applyChatToDom(root, snapshot, ctx);
    const effectLayer = root.querySelector('#igs-effect-layer');
    const effectFrontLayer = root.querySelector('#igs-effect-front-layer');
    // NSFW 场景关闭天气粒子与天气调色，避免遮挡 NSFW 图与立绘；离开 NSFW 场景后按原设置恢复。
    const rawWeatherSettings = snapshot.readerSettings && snapshot.readerSettings.weatherFx;
    const nsfwScene = Boolean(snapshot.content && snapshot.content.sceneNsfw === true);
    const weatherSettings = nsfwScene && rawWeatherSettings && typeof rawWeatherSettings === 'object'
        ? { ...rawWeatherSettings, enabled: false }
        : rawWeatherSettings;
    const weatherFx = applyWeatherFx(effectLayer, {
        settings: weatherSettings,
        weather: snapshot.content && snapshot.content.sceneWeather,
        location: snapshot.content && snapshot.content.sceneLocation,
        time: snapshot.content && snapshot.content.sceneTime,
        front: effectFrontLayer,
    });
    applySceneGrade(root, {
        settings: snapshot.readerSettings && snapshot.readerSettings.timeTint,
        weatherSettings,
        weather: snapshot.content && snapshot.content.sceneWeather,
        location: snapshot.content && snapshot.content.sceneLocation,
        time: snapshot.content && snapshot.content.sceneTime,
        ranges: fxResult && fxResult.ranges,
        asset: Boolean(snapshot.content && snapshot.content.illustrationActive === true),
        // 背景是素材自带时段变体（如夜景图）时不再叠时段调色。
        timedAsset: Boolean(snapshot.content && snapshot.content.backgroundTimed === true && snapshot.content.illustrationActive !== true),
    });
    // 人群氛围与漫画背景：前者按地点铺在背景之后（随时段叠色），后者按情绪铺在立绘之前。
    applyCrowdFx(root, snapshot);
    applyMangaBack(root, snapshot, { sprite: fxSprite });
    // 场景时段挂到 overlay 上，供对话框等界面随昼夜调整明暗；不受天气/夜间调色开关影响，夜景底图本身就暗。
    const sceneTime = resolveWeatherFxTime(snapshot.content && snapshot.content.sceneTime);
    if (sceneTime) root.setAttribute('data-igs-scene-time', sceneTime);
    else root.removeAttribute('data-igs-scene-time');
    // 水下：立绘的呼吸换成随水漂浮（样式见 fx-daily-style），不分世界观。
    if (isUnderwaterScene(snapshot.content, snapshot.readerSettings)) root.setAttribute('data-igs-underwater', '1');
    else root.removeAttribute('data-igs-underwater');
    applyClickWaitMark(root, snapshot.readerSettings && snapshot.readerSettings.clickWaitMark);
    applyHorrorDread(root, { level: snapshot.content && snapshot.content.sceneDread, cap: snapshot.readerSettings && snapshot.readerSettings.horrorDreadCap });
    const stageDirection = applyStageDirection(root, snapshot, {
        bgUrl: backgroundAssetUrl,
        bgKey: backgroundSource,
        deferCgFocus,
        spriteUrl: stageSprite ? stageSprite.url : '',
        spriteKey: stageSprite ? stageSprite.key : '',
        spritePosX: stageSprite ? stageSprite.posX : 50,
        spriteEditMode: Boolean(current.spriteEditMode),
        // 同页演出预算：震动在播时冲击推近让位。
        stageShakeActive: Boolean(stageShake && (stageShake.played || stageShake.active)),
        castKeys: stageSprite && castPlan ? [stageSprite.key, ...castPlan.members.map((m) => m.character)] : [],
        // 有人说话但没有立绘（系统角色、只配头像）：舞台调度按换说话人处理，不播旧立绘退场。
        noSpriteSpeaker: !stageSprite && (Boolean(snapshot.content.speaker) || snapshot.content.textType === 'system'),
    });
    if (castCollapseMove && slideGates.move) playSpeakerMove(spriteEl, castCollapseMove.fromX, castCollapseMove.toX, castCollapseMove.posY);
    if (castSpeakerMotion) {
        playSpeakerCastMotion(spriteEl, castSpeakerMotion.prevStage, castSpeakerMotion.speaker, castSpeakerMotion.handoff, {
            // 同场景内直接切回（旁白 / 系统页后回到说话人）也不播同屏上台淡入。
            skipEnter: stageDirection.directSprite === true || stageDirection.played.some((kind) => kind.startsWith('sprite:') && kind.includes('enter')),
            slide: slideGates.slide,
            move: slideGates.move,
        });
    }
    // 亲密演出与 NSFW 仅露脸剪影：复用 fxSprite（布局 + 手动头部标定），编辑立绘时 fxSprite 为 null、不逼近不剪影。
    const romanceResult = applyRomanceToDom(root, snapshot, { sprite: fxSprite, onMemory: ctx.onRomanceMemory, resolveAssetUrl, userName: ctx.userName });
    // Meta 互动：头部热区在亲密演出之后同步，心形快捷按钮已在前层时热区插到它下面。
    applyMetaFx(root, snapshot, { sprite: fxSprite, chatId: ctx.chatId, cast: castFxTargets });
    // NSFW 挂 CG 时对话框左侧的裸体头像（开关默认关，旁白页为空即撤下）。
    applyCgPortrait(root, snapshot, { resolveAssetUrl, onMove: ctx.onCgPortraitMove });
    const sceneAudio = applySceneAudio(root, {
        master: snapshot.readerSettings && snapshot.readerSettings.audioMaster,
        bgm: snapshot.readerSettings && snapshot.readerSettings.bgm,
        ambient: snapshot.readerSettings && snapshot.readerSettings.ambientSound,
        weatherSettings: snapshot.readerSettings && snapshot.readerSettings.weatherFx,
        context: {
            location: snapshot.content && snapshot.content.sceneLocation,
            time: snapshot.content && snapshot.content.sceneTime,
            weather: snapshot.content && snapshot.content.sceneWeather,
            emotion: snapshot.content && snapshot.content.statusEmotion,
            lightningSynced: Boolean(weatherFx && weatherFx.lightning),
            fxRanges: fxResult && fxResult.ranges,
            textType: typewriterTextType,
            // 选曲：本页的配乐情绪标签、战斗 / 亲密区间与世界观曲包。
            bgmMood: snapshot.content && snapshot.content.fx && snapshot.content.fx.bgmMood,
            battle: Boolean(snapshot.content && snapshot.content.fx && snapshot.content.fx.battle),
            romance: Boolean(snapshot.content && snapshot.content.fx && snapshot.content.fx.romance),
            worldview: snapshot.readerSettings && snapshot.readerSettings._worldview,
            packs: enabledPackIds(snapshot.readerSettings),
            ...audioCuesOf(snapshot.content && snapshot.content.fx, snapshot.readerSettings),
            // 留白：告白标签或说出口的告白台词让音乐停几页；按页计数，同一页重绘不重复算。
            confess: Boolean(snapshot.content && snapshot.content.fx && snapshot.content.fx.confess),
            confessText: typewriterTextType === 'dialogue' && isConfessionLine(snapshot.content && snapshot.content.text),
            pageKey: `${snapshot.messageId}:${snapshot.content && snapshot.content.currentIndex}`,
        },
        active: true,
    });
    const speakerEl = root.querySelector('#igs-speaker');
    if (speakerEl) {
        if (speakerBack && normalizeStageCastSettings(snapshot.readerSettings.stageCast).backHint) speakerEl.setAttribute('data-igs-back-hint', speakerBack);
        else speakerEl.removeAttribute('data-igs-back-hint');
        const theme = resolveActiveTheme(snapshot);
        const sceneAssetsEnabled = snapshot.readerSettings._sceneAssets && snapshot.readerSettings._sceneAssets.enabled;
        if (sceneAssetsEnabled && snapshot.content.speaker) {
            speakerEl.textContent = snapshot.content.speaker;
            speakerEl.style.display = 'block';
            // 素材 / 插画皮肤的姓名牌是成套设计：字体、字重、颜色、对齐只认皮肤自带排版，不跟用户在主题页自选的文字。
            const plate = materialDialog ? (getReferenceDialogTypography(dialogSettings.dialogSkin) || {}) : null;
            const nameTheme = plate ? { nameAlign: plate.nameAlign, nameFont: plate.nameFont, nameColor: plate.nameColor } : theme;
            applyAlignStyle(speakerEl, nameTheme.nameAlign);
            speakerEl.style.fontFamily = nameTheme.nameFont && nameTheme.nameFont !== 'inherit' ? nameTheme.nameFont : '';
            if (String(nameTheme.nameFont || '').includes('IGSUserFont-')) {
                const hostDoc = speakerEl.ownerDocument;
                registerCustomFonts(hostDoc, loadCustomFonts((hostDoc && hostDoc.defaultView) || globalThis));
            }
            speakerEl.style.fontWeight = plate || snapshot.readerSettings.dialogFontWeight == null ? '' : String(snapshot.readerSettings.dialogFontWeight);
            speakerEl.style.color = nameTheme.nameColor || '';
        } else {
            speakerEl.style.display = 'none';
            speakerEl.style.fontWeight = '';
        }
    }
    const dividerEl = root.querySelector('#igs-divider');
    if (dividerEl) {
        const theme = resolveActiveTheme(snapshot);
        const sceneAssetsEnabled = snapshot.readerSettings._sceneAssets && snapshot.readerSettings._sceneAssets.enabled;
        if (!materialDialog && sceneAssetsEnabled && snapshot.content.speaker && theme.dividerSymbol !== 'none') {
            if (theme.dividerSymbol === 'gradient') {
                dividerEl.textContent = '';
                dividerEl.style.display = 'block';
                dividerEl.style.height = '1px';
                dividerEl.style.background = `linear-gradient(90deg, transparent, ${theme.dividerColor || 'rgba(255,255,255,.15)'}, transparent)`;
                dividerEl.style.color = '';
            } else {
                dividerEl.textContent = theme.dividerSymbol;
                dividerEl.style.display = 'block';
                dividerEl.style.height = '';
                dividerEl.style.background = '';
                dividerEl.style.color = theme.dividerColor || '';
            }
        } else {
            dividerEl.style.display = 'none';
        }
    }
    const controls = root.querySelector('.igs-controls');
    // 漫画模式的输入框样式写在对话框里，悬浮时一律放回去。
    const floatInput = snapshot.mode !== 'embedded' && snapshot.mode !== 'dock' && !comicActive && snapshot.readerSettings.inputPlacement === 'float';
    if (root.setAttribute) root.setAttribute('data-igs-input', floatInput ? 'float' : 'dialog');
    if (controls && dialog) {
        if (floatInput && controls.parentNode !== root) root.appendChild(controls);
        else if (!floatInput && controls.parentNode !== dialog) dialog.insertBefore(controls, dialog.querySelector('#igs-dialog-bar'));
    }
    if (controls) {
        // 内嵌和全屏留输入框模式使用酒馆默认输入框；回读旧楼不提供输入区，其它模式仅在最新楼末页显示。
        const comicSent = isComicModeActive(snapshot.readerSettings) && current.comicInputSent && current.comicInputSent === comicContentKey(snapshot);
        controls.style.display = snapshot.mode === 'embedded' || snapshot.mode === 'dock' || Number(current.turnOffset) > 0 ? 'none' : (isLastPage ? '' : 'none');
        if (comicSent) controls.setAttribute('data-igs-comic-sent', '1');
        else controls.removeAttribute('data-igs-comic-sent');
    }
    applyStatusHudToDom(root, snapshot);
    applyBgmNoteToDom(root, sceneAudio.track);
    applyStatusHudScale(root, snapshot);
    if (dialog) {
        applyDialogSkinAssets(dialog, dialogSettings);
        const sceneAssetsEnabled = snapshot.readerSettings._sceneAssets && snapshot.readerSettings._sceneAssets.enabled;
        if (materialDialog && sceneAssetsEnabled && snapshot.content.speaker) {
            dialog.setAttribute('data-igs-has-speaker', '1');
        } else {
            dialog.removeAttribute('data-igs-has-speaker');
        }
        if (!materialDialog && !snapshot.content.speaker) {
            dialog.setAttribute('data-igs-narration', '1');
        } else {
            dialog.removeAttribute('data-igs-narration');
        }
        dialog.style.paddingTop = '';
    }
    if (input) {
        input.placeholder = snapshot.input.placeholder;
        // 边打字边重绘（出图、报错都会重绘）：草稿由宿主的 input 监听实时记下，值没变就不回写，免得吞字、打断输入法。
        if (input.value !== current.inputValue) input.value = current.inputValue;
    }
    if (send && !(send.dataset && send.dataset.igsBound)) {
        if (send.dataset) send.dataset.igsBound = '1';
        send.addEventListener('click', async () => {
            await current.controller.submit(input ? input.value : current.inputValue);
        });
    }
    if (root && root.getAttribute && root.getAttribute('data-igs-cg-only-bound') !== '1') {
        root.setAttribute('data-igs-cg-only-bound', '1');
        // 隐藏对话框只留 CG：电脑右键，手机三击（见点击层）。只认对话框以外的画面。
        root.addEventListener('pointerdown', (event) => {
            current.lastPointerType = event.pointerType || '';
        }, true);
        root.addEventListener('contextmenu', (event) => {
            if (current.lastPointerType === 'touch') return;
            const target = event.target;
            if (target && typeof target.closest === 'function' && target.closest('button,input,textarea,select,a,#igs-settings,#igs-map-panel,#igs-record-panel,#igs-cg-gallery,#igs-turn-index,#igs-resume-bar,#igs-dialog,.igs-dialog')) return;
            const live = current.snapshot || snapshot;
            if (!(live && live.readerSettings && live.readerSettings.dblclickCgOnly === true)) return;
            event.preventDefault();
            toggleCgOnly(root);
        });
    }
    if (clickLayer && !(clickLayer.dataset && clickLayer.dataset.igsBound)) {
        if (clickLayer.dataset) clickLayer.dataset.igsBound = '1';
        const blankTap = (clientX) => {
            if (root && root.getAttribute && root.getAttribute('data-igs-cg-only') === '1') return;
            if (current.hidden) {
                current.controller.toggleHidden();
                return;
            }
            if (ctx.hasActiveSettings && ctx.hasActiveSettings()) {
                if (typeof ctx.closeSettings === 'function') ctx.closeSettings();
                return;
            }
            // 窄屏阅读模式的选项页：点左半照常回上一页（prev 会先收起选项、露出列表），不被气泡显隐吞掉。
            if (root && root.getAttribute && root.getAttribute('data-igs-log-reader') === 'on'
                && root.classList && root.classList.contains('igs-options-visible')
                && isBackgroundLeftTap(root, clientX) && typeof ctx.handleReaderAction === 'function') {
                ctx.handleReaderAction('prev');
                return;
            }
            // 最后一页且启用选项气泡时，点击空白处切换气泡显隐（消费本次点击，不翻页）。
            if (typeof ctx.handleBlankClick === 'function' && ctx.handleBlankClick()) return;
            // 漫画模式没有对话框可点：点画面空白处翻页。
            if (current.snapshot && isComicModeActive(current.snapshot.readerSettings)) {
                if (finishComicReveal(root)) return;
                if (typeof ctx.handleReaderAction === 'function') ctx.handleReaderAction('next');
                return;
            }
            // 背景空白区左半回上一页、右半进下一页；直播全屏沿用原有左半回退。
            if (typeof ctx.handleReaderAction === 'function') ctx.handleReaderAction(
                isLiveFullLeftTap(root, clientX) || isBackgroundLeftTap(root, clientX) ? 'prev' : 'next');
        };
        clickLayer.addEventListener('click', (event) => {
            const tapX = Number(event && event.clientX);
            if (current.dragSuppressClick || (current.runtime && current.runtime.dragSuppressClick)) {
                current.dragSuppressClick = false;
                if (current.runtime) current.runtime.dragSuppressClick = false;
                return;
            }
            if (isImageRetryTap(bg, Number(event && event.clientX), Number(event && event.clientY))
                && typeof ctx.handleReaderAction === 'function') {
                ctx.handleReaderAction('retry-failed-cg');
                return;
            }
            const live = current.snapshot || snapshot;
            const tripleOn = current.lastPointerType === 'touch' && live && live.readerSettings && live.readerSettings.dblclickCgOnly === true;
            if (!tripleOn) {
                blankTap(tapX);
                return;
            }
            // 手机三击隐藏：开关打开时单击稍等一下排除连击；关掉时单击立即生效。
            current.blankTapCount = (current.blankTapCount || 0) + 1;
            clearTimeout(current.blankTapTimer);
            if (current.blankTapCount >= 3) {
                current.blankTapCount = 0;
                toggleCgOnly(root);
                return;
            }
            current.blankTapTimer = setTimeout(() => {
                const taps = current.blankTapCount;
                current.blankTapCount = 0;
                for (let i = 0; i < taps; i++) blankTap(tapX);
            }, 320);
        });
    }
    if (dialog && !(dialog.dataset && dialog.dataset.igsBound)) {
        if (dialog.dataset) dialog.dataset.igsBound = '1';
        dialog.addEventListener('click', (event) => {
            if (current.hidden) return;
            // 点亮的物品名：弹物品卡，不翻页、不跳过打字机。
            const mention = event.target && event.target.closest && event.target.closest('.igs-item-mention');
            if (mention && current.snapshot) {
                event.preventDefault();
                showItemMention(root, current.snapshot, mention.getAttribute('data-igs-item'), { resolveItemImage: ctx.resolveItemImage, theme: resolveActiveTheme(current.snapshot) });
                return;
            }
            if (event.target && event.target.closest && (
                event.target.closest('.igs-controls')
                || event.target.closest('#igs-dialog-bar')
                || event.target.closest('#igs-gen-strip')
                || event.target.closest('#igs-missed-hint')
                || event.target.closest('#igs-stats-chip')
                || event.target.closest('#igs-ctrl-bar')
                || event.target.closest('#igs-settings')
            )) {
                return;
            }
            if (current.snapshot && isComicModeActive(current.snapshot.readerSettings)) {
                // 漫画模式：先把还在弹出的泡放完；点淡化的上一句回上一页，点泡翻下一页。
                if (finishComicReveal(root)) {
                    event.preventDefault();
                    return;
                }
                if (root && root.getAttribute && root.getAttribute('data-igs-cg-only') === '1') return;
                if (typeof ctx.handleReaderAction === 'function') ctx.handleReaderAction(isComicGhostTarget(event.target) ? 'prev' : 'next');
                return;
            }
            if (cancelTypewriter(textEl, { finish: true })) {
                event.preventDefault();
                return;
            }
            const rect = typeof dialog.getBoundingClientRect === 'function'
                ? dialog.getBoundingClientRect()
                : { left: 0, width: 0 };
            const clientX = Number(event.clientX);
            const action = !Number.isFinite(clientX) || clientX < rect.left + rect.width / 2 ? 'prev' : 'next';
            if (root && root.getAttribute && root.getAttribute('data-igs-cg-only') === '1') return;
            if (typeof ctx.handleReaderAction === 'function') ctx.handleReaderAction(action);
        });
    }
    if (dialog) {
        dialog.classList.toggle('igs-hidden', current.hidden);
    }
    if (toolbar) {
        toolbar.classList.toggle('igs-hidden', current.hidden);
    }
    applyToolbarState(root, current);
    applyReaderSettingsToDom(root, snapshot, current, { dialog, textEl, toolbar });
    growDialogForOverflow(root, dialog, textEl, { comic: comicActive });
    recheckDialogAfterFonts(root, dialog, textEl, typewriterRenderKey, { comic: comicActive });
    applyReaderModeRuntime(root, snapshot, current, {
        isActiveReader: (reader) => (typeof ctx.isActiveReader === 'function' ? ctx.isActiveReader(reader) : true),
        requestClose: () => { if (typeof ctx.closeReader === 'function') ctx.closeReader(); },
        watchEmbeddedFrame: () => watchEmbeddedFrameResize(root, current && current.embeddedFrame),
    });
    if (textEl && typewriterRenderKey) {
        const typewriterSettings = snapshot.readerSettings.typewriter || {};
        const typewriter = applyTypewriterEffect(textEl, {
            // 漫画模式的台词在对话泡里整句弹出，隐藏的源文字不跑打字机。
            enabled: typewriterSettings.enabled === true && !comicActive,
            // 告白段打字机降一档、回答页文字出现前停顿（romance-moments）。
            speed: (romanceResult.typewriter && romanceResult.typewriter.speed) || typewriterSettings.speed,
            delay: romanceResult.typewriter && romanceResult.typewriter.delay,
            mode: typewriterSettings.mode,
            punctuationPause: typewriterSettings.punctuationPause === true,
            prosody: typewriterSettings.prosody === true,
            sound: typewriterSettings.sound,
            textType: typewriterTextType,
            speaker: snapshot.content.speaker || '',
            // 角色声线：情绪微调音高；立绘就是说话人本人时才按其位置分声道。亲密 / 情事声画开启且没有情绪时压成耳语。
            emotion: snapshot.content.statusEmotion || (romanceResult.whisper ? '耳语' : ''),
            posX: stageSprite && (!snapshot.content.spriteCharacter || snapshot.content.spriteCharacter === snapshot.content.speaker) ? stageSprite.posX : undefined,
            key: typewriterRenderKey,
            phone: fxResult.phone === true,
            // 恐怖题材的打字机特化：随恐怖档位变闷、变低（非恐怖时为 null，打字机原样）。
            horror: resolveHorrorTypewriterLevel(snapshot.readerSettings, resolveHorrorDread(snapshot.content.sceneDread, snapshot.readerSettings.horrorDreadCap)),
            // 水下：打字音变闷、冒泡，文字逐行浮起（不分世界观）。
            underwater: isUnderwaterScene(snapshot.content, snapshot.readerSettings),
        });
        armTextFx(textEl, typewriter && typewriter.animated ? typewriter.revealDelay : null);
        // 冷缓存尚无 URL 或本页立绘还在解码时，静态台词最多等一小段时间；
        // 立绘先画好则立即放开。朗读/打字机已有自己的节奏，不额外隐藏台词。
        // 每页只等一次，不因图片事件重渲染反复藏字。
        const needsWait = Boolean(!comicActive && spriteEl && (snapshot.content.pendingSpriteRef || (spriteDecodePending && spriteAssetUrl))
            && !snapshot.content.cgActive && typewriterSettings.enabled !== true && !typewriter.animated
            && (typewriterTextType === 'dialogue' || typewriterTextType === 'thought')
            && !normalizeTtsSettings(snapshot.readerSettings.tts).enabled);
        syncSpriteTextWait(current, textEl, { page: spritePage, pending: needsWait });
    } else syncSpriteTextWait(current, textEl, { page: spritePage });
    if (textEl && typewriterRenderKey) {
        // 台词朗读与角色语气音二选一，朗读优先。去重只看消息与句序号，换主题、调字号等重绘不重播。
        const content = snapshot.content;
        const posX = stageSprite && (!content.spriteCharacter || content.spriteCharacter === content.speaker) ? stageSprite.posX : undefined;
        const mood = content.statusEmotion || (content.spriteCharacter === content.speaker ? content.spriteMood : '') || '';
        // 台词朗读只认这一页自己的情绪标签；立绘情绪可能是继承、兜底或反应表情，不拿来用。
        const ttsMood = content.statusEmotion || '';
        // 聊天页：正文为空，朗读由聊天气泡层（chat-layer.js）逐条接管，这里不再起页面台词朗读，免得互相掐断。
        if (content.chatPage === true && normalizeTtsSettings(snapshot.readerSettings.tts).enabled) cancelPendingTts(root);
        else if (normalizeTtsSettings(snapshot.readerSettings.tts).enabled) applyTts(root, {
            key: `${snapshot.messageId}:${content.currentIndex}`,
            textType: typewriterTextType,
            text: content.displayText,
            context: content.fullText || '',
            spriteTags: snapshot.readerSettings._tempSpriteTags || null,
            speaker: content.speaker || '',
            speakerKey: content.speakerKey || '',
            mood: ttsMood,
            phone: fxResult.phone === true,
            nsfw: Boolean(content.sceneNsfw),
            posX,
            whisper: content.ttsWhisper === true,
            next: Array.isArray(content.segments) ? content.segments[content.currentIndex + 1] : '',
            nextHint: content.nextTtsHint || null,
            // 报幕卡、睁眼、时间跳跃、醒来这类铺满画面的演出播完再念。
            delay: Math.max(Number(fxResult && fxResult.ttsLead) || 0, Number(dailyFxResult && dailyFxResult.ttsLead) || 0),
        }, snapshot.readerSettings.tts, snapshot.readerSettings._sceneAssets);
        else applyVoiceBark(root, {
            key: `${snapshot.messageId}:${content.currentIndex}`,
            textType: typewriterTextType,
            speaker: content.speaker || '',
            mood,
            phone: fxResult.phone === true,
            nsfw: Boolean(content.sceneNsfw),
            // 声像与力度：立绘就是说话人时按其位置分左右；亲密演出压成耳语时轻声贴耳。
            posX,
            whisper: romanceResult.whisper === true,
            // 场上角色的声线提前备好，第一次开口不用等下载。
            cast: [content.speaker, content.spriteCharacter, ...(Array.isArray(content.castSprites) ? content.castSprites.map((m) => m && m.character) : [])],
        }, snapshot.readerSettings.voiceBark, snapshot.readerSettings._sceneAssets);
    }
    // 漫画演出模式：台词排进竖排对话泡，底部对话框整个收起。
    const comicOpts = {
        dialog,
        textEl,
        sprite: fxSprite,
        cast: castFxTargets,
        renderKey: typewriterRenderKey,
        textType: typewriterTextType,
        whisper: Boolean(fxResult && fxResult.whisper),
        phone: Boolean(fxResult && fxResult.phone),
        isLastPage,
        theme: resolveActiveTheme(snapshot),
    };
    applyComicToDom(root, snapshot, comicOpts);
    if (toast) {
        toast.textContent = current.toastMessage || '';
        toast.style.opacity = current.toastMessage ? '1' : '0';
    }
}
