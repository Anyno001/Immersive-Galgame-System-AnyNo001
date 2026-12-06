import { normalizeMyPhone } from './my-phone.js';
import { normalizeFrameRadius } from '../../schemas/reader-mode.js';
import { normalizeQuickActions } from '../../choices/option-sources.js';
import { normalizePromptEntries } from '../../scene/prompt-entries.js';
import { normalizeDlcFxSettings } from '../../scene/fx-registry.js';
// 设置快照的规范化（bridge 配置与阅读器设置）：纯函数，阅读器和设置器共用。
import { MERMAID_ACCENT_DEFAULT, MERMAID_TONE_DEFAULT, normalizeMermaidAccent, normalizeMermaidTone } from './dialog-theme-mermaid.js';
import { FOLIO_ACCENT_DEFAULT, FOLIO_TONE_DEFAULT, normalizeFolioAccent, normalizeFolioTone } from './dialog-theme-folio.js';
import { QINGLV_ART_DEFAULT, QINGLV_LAYOUT_DEFAULT, normalizeQinglvArt, normalizeQinglvLayout } from './dialog-theme-guofeng.js';
import { BREAD_DIARY_PAPER_DEFAULT, normalizeBreadDiaryPaper } from './dialog-theme-bread-diary.js';
import { TITLE_SCREEN_STYLE_DEFAULT, normalizeTitleScreenStyle } from './title-screen.js';
import { normalizeEventCgs } from '../../scene/event-cg.js';
import { normalizeSourceFilter, normalizeVirtualRegex } from '../../scene/message-source.js';
import { normalizeSpriteEnhance } from './sprite-enhance.js';
import { normalizeWorldInfoExclude } from '../../host/world-info-filter.js';
import { normalizeAssetCards } from '../../scene/asset-scope.js';
import { FX_SETTINGS_NORMALIZERS } from './fx-settings.js';
import { normalizeSpriteHeads } from './fx-anchor.js';
import { normalizeGeneratedLibrary } from '../../scene/asset-match.js';
import { normalizeCharacterDnaMap } from '../../scene/character-dna.js';
import { normalizeCharacterOutfits, normalizeWardrobe } from '../../scene/character-outfits.js';
import { normalizeCharacterDefaultOutfits } from '../../scene/character-appearance.js';
import { normalizeCharacterSeeds } from '../../scene/generation-seeds.js';
import { normalizeMoodGroups } from '../../scene/mood-groups.js';
import { normalizeAutoIllustrationSettings } from '../../generated-images/illustration/auto-illustration-settings.js';
import { normalizeSettingsTheme } from './settings-theme.js';
import { DEFAULT_IMAGE_API, DIALOG_FONT_OPTIONS, DEFAULT_PINNED_TOOLBAR_BUTTONS, normalizeScenePromptRule, READER_SETTINGS_SCHEMA_VERSION, VN_THEME_PRESETS } from './reader-host-constants.js';
import { normalizeShortcutOverrides } from './reader-shortcuts.js';
import { clampNumber, normalizeBoolean, normalizeFiniteNumber, normalizeNullableNumber, normalizeOpacity } from './reader-value-utils.js';
import { normalizeBtnOrder, normalizeCastSlotLayouts, normalizeDialogBarAlign, normalizeDialogBarButtons, normalizeToolbarPlate, normalizeToolbarSplit, normalizeHiddenButtons, normalizePerformanceSettings, normalizePinnedButtons, normalizeReaderMode, normalizeSpriteDefaultScale, normalizeSpriteDisplayScale, normalizeSpriteGenderScale, normalizeSpriteLayouts } from './settings-normalize.js';
import { normalizeCharacterSpriteScales } from './sprite-height.js';
import { normalizeStatusAvatarCrops, normalizeStatusHudSettings } from '../../data/shujuku/status-hud-model.js';
import { CLASSIC_DIALOG_WIDTH_PERCENT_DEFAULT, CLASSIC_DIALOG_THEME_DEFAULTS, normalizeClassicDialogWidthPercent, normalizeDialogSkin } from './classic-dialog-skin.js';
import { MAGIC_ACCENT_DEFAULT, MAGIC_HOUSE_DEFAULT, normalizeMagicAccent, normalizeMagicHouse } from './dialog-theme-css-skins.js';
import { normalizeCharacterHouses } from './magic-house.js';
import { normalizeCharacterNameColors } from './character-name-color.js';
import { normalizeCharacterVoices, normalizeVoiceBarkSettings } from './voice-bark.js';
import { normalizeTtsSettings } from './tts.js';
import { HORROR_DREAD_CAP_DEFAULT, normalizeHorrorDreadCap } from './horror-dread.js';
import { normalizeGradientVeil } from './gradient-veil-dialog-skin.js';
import { SKIN_DIALOG_SCALE_DEFAULT, normalizeSkinDialogScale } from './dialog-skin-frame.js';
import { normalizeStageShakeSettings } from './stage-shake-runtime.js';
import { normalizeWeatherFxSettings } from './weather-fx-runtime.js';
import { normalizeTypewriterSettings } from './typewriter-runtime.js';
import { normalizeChatShowSettings } from './chat-show-runtime.js';
import { normalizeSystemRoleSettings } from './system-role.js';
import { normalizePromptPlacement } from './tag-grammar.js';
import { normalizeImageCacheCount } from '../../media/tavern-image-cache.js';
import { normalizeStatsSettings } from '../../scene/stats/stat-settings.js';
import { normalizeOriginSettings } from './origin-settings.js';
import { normalizeSceneMapSettings } from '../../scene/scene-map-settings.js';

export const SENTENCE_PAGING_MIGRATION_VERSION = 1;

// 旁白按句分页与对白/心理话按句分页默认开启；旧版持久化配置未带最新迁移版本时强制一次性覆盖为开启，
// 落盘版本标记后尊重用户后续手动关闭。
export function resolveSentencePagingMigration(bridge) {
    const src = bridge && typeof bridge === 'object' && !Array.isArray(bridge) ? bridge : {};
    const currentVersion = Number.isInteger(src.sentencePagingMigrationVersion) && src.sentencePagingMigrationVersion >= 0
        ? src.sentencePagingMigrationVersion
        : 0;
    const needsOverride = currentVersion < SENTENCE_PAGING_MIGRATION_VERSION;
    const sentencePaging = needsOverride ? true : normalizeBoolean(src.sentencePaging, true);
    const dialogueSentencePaging = needsOverride ? true : normalizeBoolean(src.dialogueSentencePaging, true);
    const sentencePagingMigrationVersion = Math.max(currentVersion, SENTENCE_PAGING_MIGRATION_VERSION);
    const changed = needsOverride
        || src.sentencePaging !== sentencePaging
        || src.dialogueSentencePaging !== dialogueSentencePaging
        || src.sentencePagingMigrationVersion !== sentencePagingMigrationVersion;
    return {
        changed,
        needsOverride,
        sentencePaging,
        dialogueSentencePaging,
        sentencePagingMigrationVersion,
    };
}

export function normalizeBridgeConfig(bridge) {
    // 不改入参、不深拷：入参可能是存储里共享的只读配置。改到哪层就浅拷哪层，没动的子树（素材库）原样共享。
    const normalized = { ...(bridge || {}) };
    normalized.openMode = normalizeReaderMode(normalized.openMode, normalized);
    normalized.showToasts = normalizeBoolean(normalized.showToasts, true);
    normalized.settingsTheme = normalizeSettingsTheme(normalized.settingsTheme);
    normalized.debug = normalizeBoolean(normalized.debug, false);
    normalized.sourceFilter = normalizeSourceFilter(normalized.sourceFilter);
    normalized.virtualRegex = normalizeVirtualRegex(normalized.virtualRegex);
    const paging = resolveSentencePagingMigration(normalized);
    normalized.sentencePaging = paging.sentencePaging;
    normalized.dialogueSentencePaging = paging.dialogueSentencePaging;
    normalized.sentencePagingMigrationVersion = paging.sentencePagingMigrationVersion;
    normalized.imageApi = normalizeImageApi(normalized.imageApi);
    normalized.imageCache = { ...normalized.imageCache,
        maxCount: normalizeImageCacheCount(normalized.imageCache?.maxCount),
        compressDisplay: normalized.imageCache?.compressDisplay !== false };
    normalized.sceneAssets = normalizeSceneAssets(normalized.sceneAssets);
    normalized.vnTheme = normalizeVnTheme(normalized.vnTheme);
    normalized.entry = normalizeEntryConfig(normalized.entry);
    normalized.optionBubble = normalizeOptionBubble(normalized.optionBubble);
    normalized.autoIllustration = normalizeAutoIllustrationSettings(normalized.autoIllustration);
    normalized.stats = normalizeStatsSettings(normalized.stats);
    normalized.origin = normalizeOriginSettings(normalized.origin);
    normalized.sceneMap = normalizeSceneMapSettings(normalized.sceneMap);
    return normalized;
}

export function normalizeOptionBubble(value) {
    const src = value && typeof value === 'object' ? value : {};
    const position = (src.position === 'top-center' || src.position === 'top-right')
        ? src.position
        : 'top-left';
    return {
        enabled: normalizeBoolean(src.enabled, false),
        position,
        clickAction: src.clickAction === 'fill' ? 'fill' : 'send',
        widthFollowsText: normalizeBoolean(src.widthFollowsText, false),
        itemButton: normalizeBoolean(src.itemButton, true),
        bodyFallback: normalizeBoolean(src.bodyFallback, true),
        quickActions: normalizeQuickActions(src.quickActions),
    };
}

export function normalizeEntryConfig(value) {
    const src = value && typeof value === 'object' ? value : {};
    return {
        magic: normalizeBoolean(src.magic, true),
    };
}

const SPRITE_MATTE_COLORS = Object.freeze(['auto', 'white', 'grey', 'green', 'purple']);

export function normalizeImageApi(value) {
    const src = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    const normalized = { ...DEFAULT_IMAGE_API, ...src };
    normalized.availableModels = Array.isArray(normalized.availableModels)
        ? normalized.availableModels.filter(Boolean)
        : [];
    normalized.dbgenSpriteTransparent = normalized.dbgenSpriteTransparent !== false;
    normalized.naiSpriteTransparent = normalized.naiSpriteTransparent !== false;
    normalized.autoMatte = normalized.autoMatte !== false;
    normalized.spriteMatteColor = SPRITE_MATTE_COLORS.includes(normalized.spriteMatteColor) ? normalized.spriteMatteColor : 'auto';
    normalized.externalSpriteDna = normalized.externalSpriteDna === true;
    normalized.worldInfoExclude = normalizeWorldInfoExclude(normalized.worldInfoExclude);
    return normalized;
}

export function normalizeSceneAssets(value) {
    // 写时复制：顶层与场景三层（场景/时段/天气，条目很少）浅拷后再迁移，角色等大库原样共享，入参不被改动。
    const normalized = { ...(value || {}) };
    normalized.enabled = normalizeBoolean(normalized.enabled, false);
    normalized.generated = normalizeGeneratedLibrary(normalized.generated);
    normalized.promptRule = normalizeScenePromptRule(normalized.promptRule);
    normalized.promptPlacement = normalizePromptPlacement(normalized.promptPlacement);
    normalized.spriteEnhance = normalizeSpriteEnhance(normalized.spriteEnhance);
    normalized.promptAdaptive = normalized.promptAdaptive !== false;
    if (normalized.promptEntries != null) normalized.promptEntries = normalizePromptEntries(normalized.promptEntries);
    normalized.promptRuleEnabled = normalized.promptRuleEnabled !== false;
    if (!normalized.scenes || typeof normalized.scenes !== 'object' || Array.isArray(normalized.scenes)) {
        normalized.scenes = {};
    }
    // migrate old string-value scenes to object format
    normalized.scenes = { ...normalized.scenes };
    for (const key of Object.keys(normalized.scenes)) {
        const v = normalized.scenes[key];
        if (typeof v === 'string') normalized.scenes[key] = { url: v, times: {} };
        else if (v && typeof v === 'object') normalized.scenes[key] = { ...v, times: { ...(v.times || {}) } };
        const sceneObj = normalized.scenes[key];
        if (!sceneObj || typeof sceneObj !== 'object') continue;
        for (const tKey of Object.keys(sceneObj.times)) {
            const tv = sceneObj.times[tKey];
            if (typeof tv === 'string') sceneObj.times[tKey] = { url: tv, weathers: {} };
            else if (tv && typeof tv === 'object') sceneObj.times[tKey] = { ...tv, weathers: { ...(tv.weathers || {}) } };
            const timeObj = sceneObj.times[tKey];
            if (!timeObj || typeof timeObj !== 'object') continue;
            for (const wKey of Object.keys(timeObj.weathers)) {
                const wv = timeObj.weathers[wKey];
                if (typeof wv === 'string') timeObj.weathers[wKey] = { url: wv, words: [] };
                else if (wv && typeof wv === 'object') timeObj.weathers[wKey] = { ...wv };
            }
        }
    }
    if (!normalized.characters || typeof normalized.characters !== 'object' || Array.isArray(normalized.characters)) {
        normalized.characters = {};
    }
    const rawCharacterAliases = normalized.characterAliases && typeof normalized.characterAliases === 'object' && !Array.isArray(normalized.characterAliases)
        ? normalized.characterAliases
        : {};
    normalized.characterAliases = {};
    const claimedCharacterNames = new Set(Object.keys(normalized.characters));
    for (const characterName of Object.keys(normalized.characters)) {
        const aliases = Array.isArray(rawCharacterAliases[characterName]) ? rawCharacterAliases[characterName] : [];
        const nextAliases = [];
        for (const aliasValue of aliases) {
            const alias = String(aliasValue || '').trim();
            if (!alias || claimedCharacterNames.has(alias)) continue;
            claimedCharacterNames.add(alias);
            nextAliases.push(alias);
        }
        normalized.characterAliases[characterName] = nextAliases;
    }
    normalized.characterDna = normalizeCharacterDnaMap(normalized.characterDna);
    if (Object.hasOwn(normalized, 'characterSeeds')) normalized.characterSeeds = normalizeCharacterSeeds(normalized.characterSeeds);
    normalized.characterOutfits = normalizeCharacterOutfits(normalized.characterOutfits);
    if (Object.hasOwn(normalized, 'characterDefaultOutfits')) {
        normalized.characterDefaultOutfits = normalizeCharacterDefaultOutfits(normalized.characterDefaultOutfits);
    }
    normalized.characterHouses = normalizeCharacterHouses(normalized.characterHouses);
    if (Object.hasOwn(normalized, 'characterNameColors')) normalized.characterNameColors = normalizeCharacterNameColors(normalized.characterNameColors);
    normalized.characterVoices = normalizeCharacterVoices(normalized.characterVoices);
    normalized.characterSpriteScales = normalizeCharacterSpriteScales(normalized.characterSpriteScales);
    normalized.statusAvatarCrops = normalizeStatusAvatarCrops(normalized.statusAvatarCrops);
    // 指定为 USER 立绘的角色名，空 = 不指定。
    normalized.userCharacter = typeof normalized.userCharacter === 'string' ? normalized.userCharacter.trim() : '';
    normalized.wardrobe = normalizeWardrobe(normalized.wardrobe);
    normalized.eventCgs = normalizeEventCgs(normalized.eventCgs);
    normalized.moodGroups = normalizeMoodGroups(normalized.moodGroups);
    // init group arrays（组内 words 会被下面的迁移追加，按组浅拷）
    normalized.timeGroups = Array.isArray(normalized.timeGroups) ? normalized.timeGroups.map((g) => (g && typeof g === 'object' ? { ...g, words: Array.isArray(g.words) ? [...g.words] : g.words } : g)) : [];
    normalized.weatherGroups = Array.isArray(normalized.weatherGroups) ? normalized.weatherGroups.map((g) => (g && typeof g === 'object' ? { ...g, words: Array.isArray(g.words) ? [...g.words] : g.words } : g)) : [];
    // migrate any embedded time/weather words into global groups
    for (const sceneObj of Object.values(normalized.scenes)) {
        for (const [tKey, timeObj] of Object.entries(sceneObj.times || {})) {
            if (!timeObj || typeof timeObj !== 'object') continue;
            if (Array.isArray(timeObj.words) && timeObj.words.length) {
                let tg = normalized.timeGroups.find((g) => g.label === tKey);
                if (!tg) { tg = { label: tKey, words: [] }; normalized.timeGroups.push(tg); }
                for (const w of timeObj.words) if (!tg.words.includes(w)) tg.words.push(w);
                delete timeObj.words;
            }
            for (const [wKey, wObj] of Object.entries(timeObj.weathers || {})) {
                if (!wObj || typeof wObj !== 'object') continue;
                if (Array.isArray(wObj.words) && wObj.words.length) {
                    let wg = normalized.weatherGroups.find((g) => g.label === wKey);
                    if (!wg) { wg = { label: wKey, words: [] }; normalized.weatherGroups.push(wg); }
                    for (const w of wObj.words) if (!wg.words.includes(w)) wg.words.push(w);
                    delete wObj.words;
                }
            }
        }
    }
    normalized.unifiedSpriteLayout = normalizeBoolean(normalized.unifiedSpriteLayout, false);
    normalized.moodFuzzyMatch = normalizeBoolean(normalized.moodFuzzyMatch, false);
    normalized.moodAutoClassify = normalizeBoolean(normalized.moodAutoClassify, false);
    normalized.nameFallback = normalizeBoolean(normalized.nameFallback, true);
    normalized.narrationNameSwitch = normalizeBoolean(normalized.narrationNameSwitch, true);
    normalized.sceneCarryMode = ['strict', 'smart', 'loose'].includes(normalized.sceneCarryMode) ? normalized.sceneCarryMode : 'smart';
    normalizeAssetCards(normalized);
    return normalized;
}

export function normalizeVnTheme(value, fallback = VN_THEME_PRESETS.genshin) {
    const normalized = value && typeof value === 'object' && !Array.isArray(value) ? { ...value } : {};
    // 对话主题已取消预设选择，恒为自定义；用 genshin 作为各字段的初值来源（fallback）。
    normalized.preset = 'custom';
    const normalizeAlign = (value, def) => (value === 'left' || value === 'center' || value === 'indent') ? value : def;
    normalized.nameAlign = normalizeAlign(normalized.nameAlign, fallback.nameAlign);
    normalized.textAlign = normalizeAlign(normalized.textAlign, fallback.textAlign || 'left');
    normalized.narrationAlign = normalizeAlign(normalized.narrationAlign, fallback.narrationAlign || 'left');
    normalized.thoughtAlign = normalizeAlign(normalized.thoughtAlign, fallback.thoughtAlign || 'left');
    // 分割线只保留「渐变线(gradient)」与「无(none)」；旧符号样式一律归到渐变线。
    const dividerSymbol = normalized.dividerSymbol == null ? fallback.dividerSymbol : normalized.dividerSymbol;
    normalized.dividerSymbol = dividerSymbol === 'none' ? 'none' : 'gradient';
    normalized.nameFont = normalized.nameFont || fallback.nameFont;
    normalized.textFont = normalized.textFont || fallback.textFont;
    normalized.thoughtFont = normalized.thoughtFont || fallback.thoughtFont;
    normalized.narrationFont = normalized.narrationFont || fallback.narrationFont;
    normalized.nameColor = normalized.nameColor || fallback.nameColor;
    normalized.textColor = normalized.textColor || fallback.textColor;
    normalized.thoughtColor = normalized.thoughtColor || fallback.thoughtColor;
    normalized.narrationColor = normalized.narrationColor || fallback.narrationColor;
    normalized.dividerColor = normalized.dividerColor || fallback.dividerColor;
    normalized.dialogBg = normalized.dialogBg || fallback.dialogBg;
    normalized.bgOpacity = normalized.bgOpacity == null
        ? null
        : clampNumber(normalizeFiniteNumber(normalized.bgOpacity, 0.62), 0, 1);
    return normalized;
}

// 设置 schema 版本比较；缺失或无法解析视为最旧。
function schemaBefore(value, target) {
    const parse = v => String(v || '').split('.').map(n => Number.parseInt(n, 10));
    const a = parse(value), b = parse(target);
    if (a.some(n => !Number.isFinite(n))) return true;
    for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0);
    return false;
}

const FX_NORMALIZER_ENTRIES = Object.entries(FX_SETTINGS_NORMALIZERS).filter(([key]) => key !== 'myPhone');

const READER_SETTINGS_BASE = Object.freeze({
    // 新装默认用渐变黑幕；已存过的皮肤（含原来的「磨砂玻璃」= default）照旧。
    dialogSkin: 'gradient-veil',
    classicDialogWidthPercent: CLASSIC_DIALOG_WIDTH_PERCENT_DEFAULT,
    skinDialogScale: SKIN_DIALOG_SCALE_DEFAULT,
    magicHouse: MAGIC_HOUSE_DEFAULT,
    horrorDreadCap: HORROR_DREAD_CAP_DEFAULT,
    magicAccent: MAGIC_ACCENT_DEFAULT,
    fontSize: 18,
    dialogFontWeight: null,
    dialogTextEffect: 'off',
    dialogTextEffectColor: '#000000',
    dialogTextEffectStrength: 20,
    dialogTextEffectSize: 0.8,
    optionFontSize: 14,
    dialogWidth: null,
    dialogHeight: null,
    glassOpacity: 0.62,
    glassBackdropFilter: false,
    toolbarScale: 100,
    toolbarDock: 'top',
    inputPlacement: 'dialog',
    inputScale: 100,
    imgMode: 'adaptive',
    imgBrightness: 100,
    cgHoldPages: 4,
    spriteDefaultScale: 100,
    spriteDisplayScale: 100,
    showStatusLine: false,
    dblclickCgOnly: false,
    dockCoverStatusBar: false,
    titleScreen: true,
    titleScreenStyle: TITLE_SCREEN_STYLE_DEFAULT,
    resumePrompt: 'title',
    dialogAutoHeight: false,
    embeddedHeight: 1,
    frameRadius: null,
    // 场景在水下时对话框自动换成深海人鱼。
    underwaterSkin: true,
    mermaidTone: MERMAID_TONE_DEFAULT,
    mermaidAccent: MERMAID_ACCENT_DEFAULT,
    folioTone: FOLIO_TONE_DEFAULT,
    folioAccent: FOLIO_ACCENT_DEFAULT,
    qinglvLayout: QINGLV_LAYOUT_DEFAULT,
    qinglvArt: QINGLV_ART_DEFAULT,
    breadDiaryPaper: BREAD_DIARY_PAPER_DEFAULT,
    cinemaBars: false,
    imageCountOverride: null,
    pinnedBtns: DEFAULT_PINNED_TOOLBAR_BUTTONS,
    // Live2D 是少数人用的实验功能：工具栏按钮默认隐藏，需要时在按钮管理里打开。
    hiddenBtns: Object.freeze(['live2d-settings']),
    toolbarSplit: 'split',
    toolbarPlate: 'off',
    toolbarColor: '',
    dialogBarColor: '',
    dialogBarAlign: 'auto',
});

export function normalizeReaderSettings(settings, legacyTheme) {
    const currentVersion = READER_SETTINGS_SCHEMA_VERSION;
    const src = (settings && typeof settings === 'object' && !Array.isArray(settings))
        ? settings
        : {};
    const base = READER_SETTINGS_BASE;
    const normalized = { ...base, ...src, _v: currentVersion };
    delete normalized.emptyBackgroundColor;
    normalized.dialogSkin = normalizeDialogSkin(normalized.dialogSkin);
    // DLC 演出开关只记关掉的；对应 DLC 这次没加载也保留，下次加载照旧关着。
    normalized.dlcFx = normalizeDlcFxSettings(normalized.dlcFx);
    normalized.gradientVeil = normalizeGradientVeil(normalized.gradientVeil);
    // 仙侠水墨的姓名排布：left（默认，左侧落款式）| center（名字+下划线居中）。
    normalized.xianxiaSpeaker = normalized.xianxiaSpeaker === 'center' ? 'center' : 'left';
    normalized.qinglvLayout = normalizeQinglvLayout(normalized.qinglvLayout);
    normalized.qinglvArt = normalizeQinglvArt(normalized.qinglvArt);
    normalized.classicDialogWidthPercent = normalizeClassicDialogWidthPercent(normalized.classicDialogWidthPercent);
    normalized.skinDialogScale = normalizeSkinDialogScale(normalized.skinDialogScale);
    normalized.magicHouse = normalizeMagicHouse(normalized.magicHouse);
    normalized.horrorDreadCap = normalizeHorrorDreadCap(normalized.horrorDreadCap);
    normalized.magicAccent = normalizeMagicAccent(normalized.magicAccent);
    normalized.fontSize = normalizeFiniteNumber(normalized.fontSize, base.fontSize);
    normalized.dialogFontWeight = normalized.dialogFontWeight != null
        && [300, 400, 500, 700].includes(Number(normalized.dialogFontWeight))
        ? Number(normalized.dialogFontWeight) : null;
    normalized.dialogTextEffect = ['off', 'outline', 'shadow'].includes(normalized.dialogTextEffect)
        ? normalized.dialogTextEffect : base.dialogTextEffect;
    normalized.dialogTextEffectColor = /^#[0-9a-fA-F]{6}$/.test(normalized.dialogTextEffectColor)
        ? normalized.dialogTextEffectColor : base.dialogTextEffectColor;
    normalized.dialogTextEffectStrength = clampNumber(
        normalizeFiniteNumber(normalized.dialogTextEffectStrength, base.dialogTextEffectStrength), 5, 50);
    normalized.dialogTextEffectSize = [0.4, 0.6, 0.8, 1, 1.2, 1.6, 2].includes(Number(normalized.dialogTextEffectSize))
        ? Number(normalized.dialogTextEffectSize) : base.dialogTextEffectSize;
    normalized.optionFontSize = clampNumber(normalizeFiniteNumber(normalized.optionFontSize, base.optionFontSize), 10, 30);
    normalized.dialogWidth = normalizeNullableNumber(normalized.dialogWidth);
    const normalizedDialogHeight = normalizeNullableNumber(normalized.dialogHeight);
    if (normalizedDialogHeight == null) {
        normalized.dialogHeight = null;
    } else if (normalizedDialogHeight >= 0 && normalizedDialogHeight <= 1) {
        normalized.dialogHeight = clampNumber(normalizedDialogHeight, 0.05, 0.4);
    } else {
        // 兼容历史 px 设置；用户改选新档位后即保存为 iframe 高度比例。
        normalized.dialogHeight = clampNumber(normalizedDialogHeight, 60, 600);
    }
    normalized.glassOpacity = normalizeOpacity(normalized.glassOpacity, base.glassOpacity);
    normalized.glassBackdropFilter = normalizeBoolean(normalized.glassBackdropFilter, base.glassBackdropFilter);
    normalized.toolbarScale = normalizeFiniteNumber(normalized.toolbarScale, base.toolbarScale);
    normalized.toolbarDock = normalized.toolbarDock === 'float' ? 'float' : 'top';
    normalized.inputPlacement = normalized.inputPlacement === 'float' ? 'float' : 'dialog';
    normalized.inputScale = normalizeFiniteNumber(normalized.inputScale, base.inputScale);
    normalized.imgMode = normalized.imgMode === 'contain' ? 'contain' : 'adaptive';
    normalized.imgBrightness = clampNumber(normalizeFiniteNumber(normalized.imgBrightness, base.imgBrightness), 10, 100);
    normalized.showStatusLine = normalizeBoolean(normalized.showStatusLine, false);
    normalized.dblclickCgOnly = normalizeBoolean(normalized.dblclickCgOnly, false);
    normalized.dockCoverStatusBar = normalizeBoolean(normalized.dockCoverStatusBar, false);
    normalized.titleScreen = normalizeBoolean(normalized.titleScreen, true);
    normalized.titleScreenStyle = normalizeTitleScreenStyle(normalized.titleScreenStyle);
    normalized.resumePrompt = normalized.resumePrompt === 'simple' ? 'simple' : 'title';
    normalized.dialogAutoHeight = normalizeBoolean(normalized.dialogAutoHeight, false);
    normalized.embeddedHeight = [0.8, 1, 1.25, 1.5].includes(Number(normalized.embeddedHeight)) ? Number(normalized.embeddedHeight) : 1;
    normalized.frameRadius = normalizeFrameRadius(normalized.frameRadius);
    normalized.underwaterSkin = normalizeBoolean(normalized.underwaterSkin, true);
    normalized.mermaidTone = normalizeMermaidTone(normalized.mermaidTone);
    normalized.mermaidAccent = normalizeMermaidAccent(normalized.mermaidAccent);
    normalized.folioTone = normalizeFolioTone(normalized.folioTone);
    normalized.folioAccent = normalizeFolioAccent(normalized.folioAccent);
    normalized.breadDiaryPaper = normalizeBreadDiaryPaper(normalized.breadDiaryPaper);
    normalized.cinemaBars = normalizeBoolean(normalized.cinemaBars, false);
    normalized.typewriter = normalizeTypewriterSettings(normalized.typewriter);
    normalized.stageShake = normalizeStageShakeSettings(normalized.stageShake);
    normalized.voiceBark = normalizeVoiceBarkSettings(normalized.voiceBark);
    normalized.tts = normalizeTtsSettings(normalized.tts);
    normalized.chatShow = normalizeChatShowSettings(normalized.chatShow);
    normalized.systemRole = normalizeSystemRoleSettings(normalized.systemRole);
    normalized.weatherFx = normalizeWeatherFxSettings(normalized.weatherFx);
    normalized.performance = normalizePerformanceSettings(normalized.performance);
    for (const [key, normalize] of FX_NORMALIZER_ENTRIES) normalized[key] = normalize(normalized[key]);
    normalized.myPhone = normalizeMyPhone(src.myPhone, src.liveFx);
    normalized.statusHud = normalizeStatusHudSettings(normalized.statusHud);
    normalized.imageCountOverride = normalizeNullableNumber(normalized.imageCountOverride);
    normalized.shortcuts = normalizeShortcutOverrides(normalized.shortcuts);
    normalized.pinnedBtns = normalizePinnedButtons(normalized.pinnedBtns);
    normalized.hiddenBtns = normalizeHiddenButtons(normalized.hiddenBtns);
    // 0.5.7 之前保存的设置里没有 Live2D 按钮，补进隐藏列表一次；此后用户手动打开会随 _v 保留。
    if (schemaBefore(src._v, '0.5.7') && !normalized.hiddenBtns.includes('live2d-settings')) normalized.hiddenBtns.push('live2d-settings');
    normalized.btnOrder = normalizeBtnOrder(normalized.btnOrder);
    normalized.toolbarSplit = normalizeToolbarSplit(normalized.toolbarSplit);
    normalized.toolbarPlate = normalizeToolbarPlate(normalized.toolbarPlate);
    normalized.toolbarColor = /^#[0-9a-fA-F]{6}$/.test(normalized.toolbarColor) ? normalized.toolbarColor.toLowerCase() : '';
    normalized.dialogBarColor = /^#[0-9a-fA-F]{6}$/.test(normalized.dialogBarColor) ? normalized.dialogBarColor.toLowerCase() : '';
    normalized.dialogBarAlign = normalizeDialogBarAlign(normalized.dialogBarAlign);
    normalized.dialogBarBtns = normalizeDialogBarButtons(normalized.dialogBarBtns);
    normalized.spriteLayouts = normalizeSpriteLayouts(normalized.spriteLayouts);
    normalized.spriteDefaultScale = normalizeSpriteDefaultScale(normalized.spriteDefaultScale);
    normalized.spriteGenderScale = normalizeSpriteGenderScale(normalized.spriteGenderScale);
    normalized.spriteDisplayScale = normalizeSpriteDisplayScale(normalized.spriteDisplayScale);
    normalized.spriteHeads = normalizeSpriteHeads(normalized.spriteHeads);
    normalized.castSlotLayouts = normalizeCastSlotLayouts(normalized.castSlotLayouts);
    // 对话主题（vnTheme）按模式存进 readerSettings。独立于 _v 门控处理，避免 schema 版本
    // 不符时被清空。settings.vnTheme 缺失时回退到旧的全局 bridge.vnTheme（legacyTheme），
    // 实现从全局存储到按模式存储的平滑迁移。旧的全局 dialogFont 只在读取时迁移为
    // 分类台词字体，避免继续以全局覆盖项压过 textFont。
    const legacyDialogFont = DIALOG_FONT_OPTIONS.some(([font]) => font === src.dialogFont) && src.dialogFont !== 'inherit'
        ? src.dialogFont : '';
    const rawTheme = (src.vnTheme && typeof src.vnTheme === 'object')
        ? src.vnTheme
        : (legacyTheme && typeof legacyTheme === 'object' ? legacyTheme : null);
    const rawClassicTheme = src.classicVnTheme && typeof src.classicVnTheme === 'object'
        ? src.classicVnTheme : null;
    const migratedTheme = legacyDialogFont ? { ...(rawTheme || {}), textFont: legacyDialogFont } : rawTheme;
    const migratedClassicTheme = legacyDialogFont ? { ...(rawClassicTheme || {}), textFont: legacyDialogFont } : rawClassicTheme;
    normalized.vnTheme = normalizeVnTheme(migratedTheme || {});
    normalized.classicVnTheme = normalizeVnTheme(migratedClassicTheme || {}, CLASSIC_DIALOG_THEME_DEFAULTS);
    delete normalized.dialogFont;
    return normalized;
}
