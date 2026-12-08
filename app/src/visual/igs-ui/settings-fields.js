import { resolveCharacterLive2dBinding } from './live2d-config.js';
import { esc } from './reader-value-utils.js';
import { normalizeMoodGroups } from '../../scene/mood-groups.js';
import { TOOLBAR_ACTIONS } from './reader-host-constants.js';
import { SHORTCUT_ACTIONS, findShortcutConflicts, resolveShortcuts, shortcutLabel } from './reader-shortcuts.js';
import { STAGE_SHAKE_INTENSITIES } from './stage-shake-runtime.js';
import { CHAT_SHOW_BUBBLE_RADIUS_LEVELS, CHAT_SHOW_DIM_LEVELS, CHAT_SHOW_PROMPT_RULE } from './chat-show-runtime.js';
import { CHAT_SFX_PRESET_LABELS } from './chat-sfx.js';
import { SLOT_ICONS, menuItem, transferIcons, renderCharacterSlotTabs, renderReviewCard, renderRowMenu, slotActions, moodPickRow, moodSelectBar, moodPicking } from './settings-outfit-fields.js';
import { MAGIC_HOUSES, normalizeMagicHouse } from './dialog-theme-css-skins.js';
import { resolveCharacterMagicHouse } from './magic-house.js';
import { manualNameColor } from './character-name-color.js';
import { VOICE_PITCH_LIMIT, VOICE_SPEED_RANGE, normalizeCharacterVoice, resolveCharacterVoice, voicePackOptions, creatureVoiceLabel } from './voice-bark.js';
import { TTS_CHARACTER_VOLUMES, findSystemVoice, listSystemVoices, resolveTtsVoice, systemVoiceOptions, ttsApiVoiceGroups } from './tts.js';
import { renderTtsVoiceOptions } from './tts-voice-options.js';
import { renderTtsVoiceSearch } from './tts-voice-search.js';
import { renderCharacterCreatureMenuItem, renderCharacterCreatureRows, renderCharacterCreatureTag } from './creature-settings.js';
import { resolveSpriteBaseScale } from './sprite-height.js';
import { hasCharacterSpriteLayout } from './sprite-key-migration.js';
import { isMatteUnlocked } from '../../media/matte-unlock.js';
import { normalizePreciseRef, preciseRefModelFamily } from '../../scene/precise-ref.js';


const encSeg = (value) => encodeURIComponent(String(value == null ? '' : value));

// 「本卡 / 全局」标签由素材页按当前角色卡给出；没打开角色卡时没有标签。
function scopeTag(options, collection, name) {
    return options && typeof options.scopeTag === 'function' ? options.scopeTag(collection, name) : '';
}

const STORED_IMAGE_DOWNLOAD_ICON = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';

function storedImageId(url) {
    const raw = String(url || '').trim();
    return raw.startsWith('igs-gen:') ? raw.slice('igs-gen:'.length) : '';
}

// 「提示词」只进 ⋯ 菜单；下载与上传成对外露（transferIcons）。
function storedImagePromptItem(url) {
    const id = storedImageId(url);
    if (!id) return '';
    return menuItem(`gen-asset-prompt:${encSeg(id)}`, '提示词');
}

const STATUS_AVATAR_PLACEHOLDER_SVG = '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="3.4"/><path d="M5.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/></svg>';

export function renderTemplate(template, values) {
    return String(template || '').replace(/\{\{(\w+)\}\}/g, (_, key) => {
        return Object.prototype.hasOwnProperty.call(values, key) ? values[key] : '';
    });
}

export function field(path, label, inputHtml, note) {
    return `<label class="igs-settings-field"><span>${esc(label)}</span>${inputHtml}${note ? `<em>${esc(note)}</em>` : ''}</label>`;
}

export function disabledAttr(disabled) {
    return disabled ? ' disabled aria-disabled="true"' : '';
}

export function hiddenAttr(hidden) {
    return hidden ? ' hidden' : '';
}

export function textInput(path, value, placeholder, type = 'text', disabled = false) {
    return `<input data-path="${esc(path)}" type="${esc(type)}" value="${esc(value || '')}" placeholder="${esc(placeholder || '')}"${disabledAttr(disabled)}>`;
}

export function colorInput(path, value, disabled = false) {
    return `<input data-path="${esc(path)}" type="color" value="${esc(value || '#ffffff')}"${disabledAttr(disabled)}>`;
}

export function textareaInput(path, value, placeholder = '') {
    return `<textarea data-path="${esc(path)}" placeholder="${esc(placeholder)}">${esc(value || '')}</textarea>`;
}

export function secretInput(path, value, placeholder, disabled) {
    return `<div class="igs-settings-secret">${textInput(path, value, placeholder, 'password', disabled)}<button type="button" class="igs-settings-secret-toggle" data-action="toggle-secret" aria-label="显示或隐藏密钥" aria-pressed="false"${disabledAttr(disabled)}>显示</button></div>`;
}

export function numberInput(path, value, min, max, disabled, step) {
    const minAttr = min == null || min === '' ? '' : ` min="${esc(min)}"`;
    const maxAttr = max == null || max === '' ? '' : ` max="${esc(max)}"`;
    return `<input data-path="${esc(path)}" type="number"${minAttr}${maxAttr}${step == null ? '' : ` step="${esc(step)}"`} value="${esc(value)}"${disabledAttr(disabled)}>`;
}

export function rangeInput(path, value, label = '音量') {
    const percent = Math.round(Number(value) * 100);
    return `<span class="igs-settings-range"><input data-path="${esc(path)}" type="range" min="0" max="1" step="0.05" value="${esc(value)}" aria-label="${esc(label)}"><output data-range-value="${esc(path)}">${esc(percent)}%</output></span>`;
}

// 把「主文案（补充说明）」拆成主文案与辅助说明；无尾部括号时原样返回。
export function splitLabelNote(label) {
    const text = String(label ?? '');
    const match = text.match(/^(.+?)\s*[（(]([^（）()]+)[）)]$/);
    return match ? [match[1], match[2]] : [text, ''];
}

export function checkbox(path, value, label, disabled = false) {
    const [main, note] = splitLabelNote(label);
    const noteHtml = note ? `<small class="igs-switch-note">${esc(note)}</small>` : '';
    const ariaLabel = note ? ` aria-label="${esc(label)}"` : '';
    return `<button type="button" class="igs-switch${value ? ' is-on' : ''}" data-switch="${esc(path)}" aria-pressed="${value ? 'true' : 'false'}"${ariaLabel}${disabledAttr(disabled)}><i></i><span>${esc(main)}${noteHtml}</span></button>`;
}

export function tableMultiSelect(paths, selected, catalog, options = {}) {
    const picked = Array.isArray(selected) ? selected : [];
    const normalize = (value) => String(value == null ? '' : value).trim();
    const isPicked = (uid, name) => picked.some((item) => (uid && normalize(item.uid) === normalize(uid))
        || (!uid && name && normalize(item.name) === normalize(name)));
    const rows = [];
    for (const table of Array.isArray(catalog) ? catalog : []) {
        const uid = normalize(table && table.uid);
        const name = normalize(table && table.name) || uid;
        if (!uid && !name) continue;
        const on = isPicked(uid, name);
        const action = `status-hud-toggle-table:${encSeg(uid)}:${encSeg(name)}`;
        rows.push(`<button type="button" class="igs-table-pick${on ? ' is-on' : ''}" data-action="${esc(action)}" data-table-uid="${esc(uid)}" data-table-name="${esc(name)}" aria-pressed="${on ? 'true' : 'false'}"><i></i><span>${esc(name)}</span></button>`);
    }
    for (const item of picked) {
        const uid = normalize(item.uid);
        const name = normalize(item.name) || uid;
        const exists = (Array.isArray(catalog) ? catalog : []).some((table) => (uid && normalize(table && table.uid) === uid)
            || (!uid && name && normalize(table && table.name) === name));
        if (!exists) {
            const action = `status-hud-toggle-table:${encSeg(uid)}:${encSeg(name)}`;
            rows.push(`<button type="button" class="igs-table-pick is-on is-missing" data-action="${esc(action)}" data-table-uid="${esc(uid)}" data-table-name="${esc(name)}" aria-pressed="true"><i></i><span>${esc(name)}（未找到）</span></button>`);
        }
    }
    const empty = options.emptyText || '未检测到可读表格';
    const note = options.note ? `<em>${esc(options.note)}</em>` : '';
    return `<div class="igs-status-hud-tables" data-status-hud-tables data-path="${esc(paths)}">${rows.join('') || `<div class="igs-scene-empty">${esc(empty)}</div>`}${note}</div>`;
}

export function selectInput(path, value, items, disabled = false) {
    const options = items.map(([itemValue, itemLabel]) => {
        const selected = String(itemValue) === String(value) ? ' selected' : '';
        return `<option value="${esc(itemValue)}"${selected}>${esc(itemLabel)}</option>`;
    }).join('');
    return `<select data-path="${esc(path)}"${disabled ? ' disabled' : ''}>${options}</select>`;
}

// options.action：按钮改发 data-action="<action>:<值>"，用于只切界面状态、不写设置的分段按钮。
export function segmentedInput(path, value, items, label, options = {}) {
    const activeIndex = Math.max(0, items.findIndex((item) => String(item[0]) === String(value)));
    const target = (item) => (options.action
        ? `data-action="${esc(`${options.action}:${item[0]}`)}"`
        : `data-segment-path="${esc(path)}" data-segment-value="${esc(item[0])}"`);
    return `<div class="igs-segmented" role="radiogroup" aria-label="${esc(label || '')}" data-count="${esc(items.length)}" data-active-index="${esc(activeIndex)}" style="--igs-segment-count:${esc(items.length)};--igs-active-index:${esc(activeIndex)};"><span class="igs-segmented-indicator" aria-hidden="true"></span>${items.map((item) => {
        const selected = String(item[0]) === String(value);
        const icon = item[2] ? `<span class="igs-segmented-btn-icon" aria-hidden="true">${item[2]}</span>` : '';
        const [main, note] = splitLabelNote(item[1]);
        const noteHtml = note ? `<small class="igs-segmented-btn-note">${esc(note)}</small>` : '';
        const ariaLabel = note ? ` aria-label="${esc(item[1])}"` : '';
        return `<button type="button" class="igs-segmented-btn${item[2] ? ' has-icon' : ''}${selected ? ' is-active' : ''}" ${target(item)} role="radio" aria-checked="${selected ? 'true' : 'false'}" aria-pressed="${selected ? 'true' : 'false'}"${ariaLabel}>${icon}<span class="igs-segmented-btn-label">${esc(main)}${noteHtml}</span></button>`;
    }).join('')}</div>`;
}

export function renderStageShakeSettings(settings) {
    const source = settings && typeof settings === 'object' ? settings : {};
    const emotions = Array.isArray(source.emotions) ? source.emotions : [];
    const intensity = STAGE_SHAKE_INTENSITIES.includes(source.intensity) ? source.intensity : 'medium';
    const intensityField = field('readerSettings.stageShake.intensity', '震动强度', segmentedInput(
        'readerSettings.stageShake.intensity',
        intensity,
        [['weak', '弱'], ['medium', '中'], ['strong', '强']],
        '震动强度',
    ));
    const tags = emotions.map((emotion) => `<span class="igs-mood-word-tag">${esc(emotion)}<button type="button" class="igs-mood-word-del" data-action="stage-shake-remove-emotion:${encSeg(emotion)}" title="删除触发情绪">×</button></span>`).join('');
    return `<div class="igs-settings-sub igs-stage-shake-settings">${intensityField}<div class="igs-settings-field"><span>触发情绪</span><div class="igs-mood-word-list">${tags || '<div class="igs-scene-empty">暂无触发情绪</div>'}<button type="button" class="igs-btn-mgr-icon" data-action="stage-shake-add-emotion" title="添加触发情绪">+</button></div></div></div>`;
}

export function renderChatShowSettings(settings, options = {}) {
    const s = settings;
    const p = 'readerSettings.chatShow';
    const segment = (key, label, items) => field(`${p}.${key}`, label, segmentedInput(`${p}.${key}`, s[key], items, label));
    const dimItems = CHAT_SHOW_DIM_LEVELS.includes(s.dim) ? CHAT_SHOW_DIM_LEVELS : CHAT_SHOW_DIM_LEVELS.concat(s.dim).sort((a, b) => a - b);
    const radiusItems = CHAT_SHOW_BUBBLE_RADIUS_LEVELS.includes(s.bubbleRadius) ? CHAT_SHOW_BUBBLE_RADIUS_LEVELS : CHAT_SHOW_BUBBLE_RADIUS_LEVELS.concat(s.bubbleRadius).sort((a, b) => a - b);
    const grid = [
        '<div class="igs-source-filter-grid">',
        segment('frame', '聊天外框', [['phone', '手机框'], ['none', '无框']]),
        segment('revealMode', '冒泡节奏', [['click', '点击逐条'], ['auto', '自动连发']]),
        s.revealMode === 'auto' ? segment('autoSpeed', '连发速度', [['fast', '快'], ['medium', '中'], ['slow', '慢']]) : '',
        segment('returnMode', '返回看过的聊天页', [['full', '一次平铺'], ['replay', '逐条重播'], ['restart', '重新点击']]),
        field(`${p}.dim`, '背景压暗', selectInput(`${p}.dim`, s.dim, dimItems.map((n) => [n, `${Math.round(n * 100)}%`]))),
        field(`${p}.bubbleRadius`, '气泡圆角', selectInput(`${p}.bubbleRadius`, s.bubbleRadius, radiusItems.map((n) => [n, n === 0 ? '直角' : `${n}px`]))),
        field(`${p}.selfName`, '自己的名字', textInput(`${p}.selfName`, s.selfName, '留空使用 {{user}}')),
        segment('unknownSide', '未登记发送者', [['left', '左'], ['right', '右']]),
        s.followTheme ? '' : field(`${p}.defaultColors.left`, '对方气泡色', colorInput(`${p}.defaultColors.left`, s.defaultColors.left)),
        s.followTheme ? '' : field(`${p}.defaultColors.right`, '自己气泡色', colorInput(`${p}.defaultColors.right`, s.defaultColors.right)),
        '</div>',
    ].join('');
    const toggles = checkbox(`${p}.followTheme`, s.followTheme, '气泡跟随对话框风格')
        + checkbox(`${p}.showAvatars`, s.showAvatars, '显示头像')
        + (s.revealMode === 'auto' ? checkbox(`${p}.typingIndicator`, s.typingIndicator, '对方消息前显示「正在输入」') : '')
        + checkbox(`${p}.hideSprites`, s.hideSprites, '聊天时隐藏立绘')
        + checkbox(`${p}.sound.enabled`, s.sound.enabled, '启用收发音效')
        + (s.sound.enabled ? `<div class="igs-settings-sub">${field(`${p}.sound.preset`, '音色', selectInput(`${p}.sound.preset`, s.sound.preset, CHAT_SFX_PRESET_LABELS))}${field(`${p}.sound.volume`, '音效音量', rangeInput(`${p}.sound.volume`, s.sound.volume, '音效音量'))}<button type="button" class="igs-settings-action igs-settings-inline-action" data-action="chat-show-preview-sound">试听</button></div>` : '');
    const contacts = Object.entries(s.contacts).map(([name, c]) => {
        const n = encSeg(name);
        const aliasTags = c.aliases.map((alias) => `<span class="igs-mood-word-tag">${esc(alias)}<button type="button" class="igs-mood-word-del" data-action="chat-show-remove-alias:${n}:${encSeg(alias)}" title="删除别名">×</button></span>`).join('');
        const side = segmentedInput(`${p}.contacts.${name}.side`, c.side, [['auto', '自动'], ['left', '固定左'], ['right', '固定右']], '气泡位置');
        return `<div class="igs-chat-contact"><div class="igs-chat-contact-head"><b>${esc(name)}</b>${colorInput(`${p}.contacts.${name}.color`, c.color || s.defaultColors.left)}${side}<button type="button" class="igs-mood-word-del" data-action="chat-show-remove-contact:${n}" title="删除联系人">×</button></div><div class="igs-mood-word-list"><span class="igs-chat-contact-label">别名</span>${aliasTags}<button type="button" class="igs-btn-mgr-icon" data-action="chat-show-add-alias:${n}" title="添加别名">+</button></div></div>`;
    }).join('');
    const contactList = `<div class="igs-settings-field"><span>联系人</span><div class="igs-chat-contacts">${contacts || '<div class="igs-scene-empty">暂无联系人</div>'}<button type="button" class="igs-settings-action igs-settings-inline-action" data-action="chat-show-add-contact">添加</button></div></div>`;
    const promptDraft = typeof options.promptDraft === 'string' ? options.promptDraft : (s.promptRule || CHAT_SHOW_PROMPT_RULE);
    const promptStatus = options.promptStatus || (s.promptRule ? '正在使用自定义提示词。' : '正在使用默认提示词。');
    const promptField = `<div class="igs-settings-field"><span>线上交流规则（启用后随消息发送至 AI）</span><textarea class="igs-chat-prompt" data-chat-prompt-draft="1" aria-label="线上交流规则" placeholder="聊天标签规则...">${esc(promptDraft)}</textarea><div class="igs-chat-prompt-actions"><button type="button" class="igs-settings-action igs-settings-inline-action" data-action="chat-show-save-prompt">保存</button><button type="button" class="igs-settings-action igs-settings-inline-action" data-action="chat-show-reset-prompt">恢复默认</button></div><div class="igs-settings-result" data-result="chat-prompt">${esc(promptStatus)}</div></div>`;
    return `<div class="igs-settings-sub igs-chat-show-settings">${grid}${toggles}${contactList}${promptField}</div>`;
}

export function renderSystemRoleSettings(settings, options = {}) {
    const s = settings;
    const p = 'readerSettings.systemRole';
    const disabled = options.disabled === true;
    const fontItems = [['', '跟随旁白']].concat((options.fontOptions || []).filter(([value]) => value !== 'inherit'));
    const followBtn = s.color ? '<button type="button" class="igs-settings-action igs-settings-inline-action" data-action="system-role-follow-color">跟随旁白</button>' : '';
    return [
        '<div class="igs-settings-row">',
        field(`${p}.font`, '字体', selectInput(`${p}.font`, s.font, fontItems, disabled)),
        `<label class="igs-settings-field"><span>颜色</span>${colorInput(`${p}.color`, s.color || options.narrationColor, disabled)}</label>`,
        followBtn,
        '</div>',
    ].join('');
}

// 系统消息的折叠设置：显示发送者名称、识别名单。默认收起，展开状态走 advancedOpen。
export function renderSystemRoleAdvanced(settings, options = {}) {
    const s = settings;
    const p = 'readerSettings.systemRole';
    const tags = s.words.map((word) => `<span class="igs-mood-word-tag">${esc(word)}<button type="button" class="igs-mood-word-del" data-action="system-role-remove-word:${encSeg(word)}" title="删除">×</button></span>`).join('');
    return `<details class="igs-settings-sub igs-settings-advanced igs-system-role-advanced" data-advanced="system-role"${options.open ? ' open' : ''}${options.hidden || ''}><summary>系统消息设置</summary>`
        + checkbox(`${p}.showName`, s.showName, '显示发送者名称')
        + `<div class="igs-settings-field"><span>识别名单</span><div class="igs-mood-word-list">${tags || '<div class="igs-scene-empty">暂无</div>'}<button type="button" class="igs-btn-mgr-icon" data-action="system-role-add-word" title="添加系统类发送者">+</button></div><em>名单内的发送者使用此样式，线上交流中显示为居中提示条</em></div>`
        + '</details>';
}

export function renderWeatherFxSettings(settings) {
    const source = settings && typeof settings === 'object' ? settings : {};
    const intensity = ['weak', 'medium', 'strong'].includes(source.intensity) ? source.intensity : 'medium';
    const intensityField = field('readerSettings.weatherFx.intensity', '演出强度', segmentedInput(
        'readerSettings.weatherFx.intensity',
        intensity,
        [['weak', '弱'], ['medium', '中'], ['strong', '强']],
        '演出强度',
    ));
    const wordList = (scene, label, words) => {
        const tags = (Array.isArray(words) ? words : []).map((word) => `<span class="igs-mood-word-tag">${esc(word)}<button type="button" class="igs-mood-word-del" data-action="weather-fx-remove-${scene}:${encSeg(word)}" title="删除${label}">×</button></span>`).join('');
        return `<div class="igs-mood-word-list">${tags || `<div class="igs-scene-empty">暂无${label}</div>`}<button type="button" class="igs-btn-mgr-icon" data-action="weather-fx-add-${scene}" title="添加${label}">+</button></div>`;
    };
    return `<div class="igs-settings-sub igs-weather-fx-settings">${intensityField}<div class="igs-source-filter-note">背景与立绘随天气调色；回忆、梦境中暂停。</div><div class="igs-settings-field"><span>室内地点词</span>${wordList('indoor', '室内地点词', source.indoorWords)}</div><div class="igs-settings-field"><span>室外地点词</span>${wordList('outdoor', '室外地点词', source.outdoorWords)}</div></div>`;
}

// 与数据库生图插件的模型框同一套：列表里选，也可以手填任意编号。留空表示跟随来源自己的模型。
const KIND_MODEL_OPTIONS = Object.freeze([
    ['nai-diffusion-5-curated', 'NAI Diffusion V5 Curated'],
    ['nai-diffusion-5-full', 'NAI Diffusion V5 Full'],
    ['nai-diffusion-5-full-inpainting', 'NAI Diffusion V5 Full Inpainting'],
    ['nai-diffusion-4-5-curated', 'NAI Diffusion V4.5 Curated'],
    ['nai-diffusion-4-5-full', 'NAI Diffusion V4.5 Full'],
    ['nai-diffusion-4-5-curated-inpainting', 'NAI Diffusion V4.5 Curated Inpainting'],
    ['nai-diffusion-4-5-full-inpainting', 'NAI Diffusion V4.5 Full Inpainting'],
    ['nai-diffusion-4-curated-preview', 'NAI Diffusion V4 Curated'],
    ['nai-diffusion-4-full', 'NAI Diffusion V4 Full'],
    ['nai-diffusion-4-curated-inpainting', 'NAI Diffusion V4 Curated Inpainting'],
    ['nai-diffusion-4-full-inpainting', 'NAI Diffusion V4 Full Inpainting'],
]);

const WAIT_CG_SIZE_OPTIONS = Object.freeze([
    ['1216x832', '横图 · 1216×832（默认）'],
    ['832x1216', '竖图 · 832×1216'],
    ['1024x1024', '方图 · 1024×1024'],
]);

// 输入框手填；右侧箭头展开横图/竖图/方图常用尺寸，选中即写入输入框。
export function sizePresetPicker(path, value, presets = WAIT_CG_SIZE_OPTIONS, placeholder = '手填尺寸或右侧选择，留空默认 1216x832') {
    const current = String(value || '').trim();
    const options = ['<option value="" selected hidden></option>'].concat(
        (Array.isArray(presets) ? presets : []).map(([id, label]) => `<option value="${esc(id)}">${esc(label)}</option>`),
    ).join('');
    return `<div class="igs-settings-model igs-settings-kind-model"><input data-path="${esc(path)}" value="${esc(current)}" placeholder="${esc(placeholder)}"><select data-model-sync="${esc(path)}" aria-label="选择常用尺寸" title="选择常用尺寸">${options}</select></div>`;
}

// 输入框手填；右侧箭头展开内置列表与已拉取的模型，选中即写入输入框。
export function kindModelPicker(path, value, extraModels, placeholder = '手填模型编号，留空跟随默认', emptyLabel = '跟随默认') {
    const current = String(value || '').trim();
    const known = new Set(KIND_MODEL_OPTIONS.map(([id]) => id));
    const pulled = (Array.isArray(extraModels) ? extraModels : []).map((id) => String(id || '').trim())
        .filter((id) => id && !known.has(id) && (known.add(id), true));
    const options = [`<option value="" selected hidden></option>`, `<option value="">${esc(emptyLabel)}</option>`].concat(
        KIND_MODEL_OPTIONS.map(([id, label]) => `<option value="${esc(id)}">${esc(`${label}（${id}）`)}</option>`),
        pulled.map((id) => `<option value="${esc(id)}">${esc(id)}</option>`),
    ).join('');
    return `<div class="igs-settings-model igs-settings-kind-model"><input data-path="${esc(path)}" value="${esc(current)}" placeholder="${esc(placeholder)}"><select data-model-sync="${esc(path)}" aria-label="读取模型列表" title="读取模型列表">${options}</select></div>`;
}

// 文字样式 › 上传字体：已上传的字体列成一行一个，可删除；上传后出现在上面四个字体下拉的末尾。
export function renderCustomFontManager(fonts, message = '') {
    const list = Array.isArray(fonts) ? fonts : [];
    const rows = list.map((font) => `<div class="igs-settings-row igs-custom-font-row"><span style="font-family:${esc(`"${font.family}",serif`)}">${esc(font.label)}　永字八法Aa</span><button class="igs-settings-action" data-action="custom-font-remove:${esc(encodeURIComponent(font.id))}" type="button">删除</button></div>`).join('');
    return `<div class="igs-custom-fonts">
        ${rows}
        <div class="igs-settings-row"><button class="igs-settings-action igs-custom-font-upload" data-action="custom-font-upload" type="button">上传字体</button></div>
        <div class="igs-source-filter-note">支持 ttf / otf / woff / woff2，单个 ≤ 32 MB</div>
        ${message ? `<div class="igs-settings-result" data-result="custom-font">${esc(message)}</div>` : ''}
    </div>`;
}

export function modelPicker(path, value, models, action, placeholder, disabled) {
    const items = Array.isArray(models) ? models.filter(Boolean) : [];
    const options = ['<option value="">从已拉取模型中选择</option>'].concat(items.map((model) => {
        const selected = model === value ? ' selected' : '';
        return `<option value="${esc(model)}"${selected}>${esc(model)}</option>`;
    })).join('');
    return `<div class="igs-settings-model"><div class="igs-settings-model-row"><input data-path="${esc(path)}" value="${esc(value || '')}" placeholder="${esc(placeholder || '')}"${disabledAttr(disabled)}><button type="button" class="igs-settings-action igs-settings-inline-action" data-action="${esc(action)}"${disabledAttr(disabled)}>拉取模型</button></div><select data-model-sync="${esc(path)}"${items.length && !disabled ? '' : ' disabled'}>${options}</select></div>`;
}

export function renderSceneAssetList(scenes, options = {}) {
    const expandedSlots = options.expandedSlots instanceof Set ? options.expandedSlots : new Set();
    const folderSelect = typeof options.folderSelect === 'function' ? options.folderSelect : () => '';
    const timeGroups = Array.isArray(options.timeGroups) ? options.timeGroups : [];
    const weatherGroups = Array.isArray(options.weatherGroups) ? options.weatherGroups : [];
    const chevronDown = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
    const chevronUp = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>';
    const entries = Object.entries(scenes || {});
    if (!entries.length) return '<div class="igs-scene-empty">暂无背景图配置</div>';
    return entries.map(([sceneName, sceneVal]) => {
        const sceneObj = typeof sceneVal === 'string' ? { url: sceneVal, times: {} } : (sceneVal || { url: '', times: {} });
        const sceneWords = Array.isArray(sceneObj.words) ? sceneObj.words : [];
        const canVary = Boolean(storedImageId(sceneObj.url));
        const bgExpanded = expandedSlots.has('bg\x00' + sceneName);
        const badge = (text) => `<span class="igs-scene-badge">${text}</span>`;
        const timeEntries = Object.entries(sceneObj.times || {});
        // 时间 / 天气行默认收起：场景行上只放「N 个时间 · M 个天气」，点开才画。
        const timesOpen = expandedSlots.has('times\x00' + sceneName);
        const weatherCount = timeEntries.reduce((sum, [, timeVal]) => sum + Object.keys((timeVal && typeof timeVal === 'object' && timeVal.weathers) || {}).length, 0);
        const timesToggle = timeEntries.length
            ? `<button type="button" class="igs-scene-times-toggle" data-action="scene-toggle-times:${encSeg(sceneName)}" aria-expanded="${timesOpen}">${timeEntries.length} 个时间${weatherCount ? ` · ${weatherCount} 个天气` : ''}</button>`
            : '';
        const timeRows = !timesOpen ? '' : timeEntries.map(([timeName, timeVal]) => {
            const timeObj = typeof timeVal === 'string' ? { url: timeVal, weathers: {} } : (timeVal || { url: '', weathers: {} });
            const timeExpanded = expandedSlots.has('time\x00' + sceneName + '\x00' + timeName);
            const weatherEntries = Object.entries(timeObj.weathers || {});
            const weatherRows = weatherEntries.map(([weatherName, weatherVal]) => {
                const weatherObj = typeof weatherVal === 'string' ? { url: weatherVal } : (weatherVal || { url: '' });
                const wExpanded = expandedSlots.has('weather\x00' + sceneName + '\x00' + timeName + '\x00' + weatherName);
                const wBody = wExpanded ? renderSceneGroupExpansion('weather', weatherName, weatherObj.url || '', weatherGroups, options.resolveUrl, sceneUrlField(weatherObj.url, `data-scene-weather-bg="${esc(sceneName)}" data-scene-time="${esc(timeName)}" data-scene-weather="${esc(weatherName)}"`, true)) : '';
                return `<div class="igs-sprite-slot"><div class="igs-btn-mgr-row igs-scene-mood-row igs-scene-weather-row">`
                    + sceneThumb(weatherObj.url, weatherName, options.resolveUrl)
                    + badge('天气')
                    + `<span class="igs-btn-mgr-label">${esc(weatherName)}</span>`
                    + sceneUrlField(weatherObj.url, `data-scene-weather-bg="${esc(sceneName)}" data-scene-time="${esc(timeName)}" data-scene-weather="${esc(weatherName)}"`)
                    + transferIcons(weatherObj.url, `${sceneName}-${timeName}-${weatherName}-背景.png`, [`scene-pick-weather:${encSeg(sceneName)}:${encSeg(timeName)}:${encSeg(weatherName)}`, '上传天气背景图'])
                    + renderRowMenu([
                        menuItem(`scene-rename-weather:${encSeg(sceneName)}:${encSeg(timeName)}:${encSeg(weatherName)}`, '重命名'),
                        storedImagePromptItem(weatherObj.url),
                        canVary ? menuItem(`scene-variant-retry:${encSeg(sceneName)}:${encSeg(timeName)}:${encSeg(weatherName)}`, storedImageId(weatherObj.url) ? '重新生成' : '按场景提示词生成') : '',
                        menuItem(`scene-remove-weather:${encSeg(sceneName)}:${encSeg(timeName)}:${encSeg(weatherName)}`, '删除', ' is-danger'),
                    ], `「${weatherName}」的操作`)
                    + `<button type="button" class="igs-btn-mgr-icon" data-action="scene-toggle-weather:${encSeg(sceneName)}:${encSeg(timeName)}:${encSeg(weatherName)}" title="展开/折叠">${wExpanded ? chevronUp : chevronDown}</button>`
                    + `</div>${wBody}</div>`;
            }).join('');
            const timeBody = timeExpanded ? renderSceneGroupExpansion('time', timeName, timeObj.url || '', timeGroups, options.resolveUrl, sceneUrlField(timeObj.url, `data-scene-time-bg="${esc(sceneName)}" data-scene-time="${esc(timeName)}"`, true)) : '';
            return `<div class="igs-scene-char-group igs-scene-time-group"><div class="igs-sprite-slot"><div class="igs-btn-mgr-row">`
                + sceneThumb(timeObj.url, timeName, options.resolveUrl)
                + badge('时间')
                + `<span class="igs-btn-mgr-label">${esc(timeName)}</span>`
                + sceneUrlField(timeObj.url, `data-scene-time-bg="${esc(sceneName)}" data-scene-time="${esc(timeName)}"`)
                + transferIcons(timeObj.url, `${sceneName}-${timeName}-背景.png`, [`scene-pick-time:${encSeg(sceneName)}:${encSeg(timeName)}`, '上传时间背景图'])
                + renderRowMenu([
                    menuItem(`scene-rename-time:${encSeg(sceneName)}:${encSeg(timeName)}`, '重命名'),
                    storedImagePromptItem(timeObj.url),
                    canVary ? menuItem(`scene-variant-retry:${encSeg(sceneName)}:${encSeg(timeName)}:`, storedImageId(timeObj.url) ? '重新生成' : '按场景提示词生成') : '',
                    menuItem(`scene-add-weather:${encSeg(sceneName)}:${encSeg(timeName)}`, '添加天气'),
                    menuItem(`scene-remove-time:${encSeg(sceneName)}:${encSeg(timeName)}`, '删除', ' is-danger'),
                ], `「${timeName}」的操作`)
                + `<button type="button" class="igs-btn-mgr-icon" data-action="scene-toggle-time:${encSeg(sceneName)}:${encSeg(timeName)}" title="展开/折叠">${timeExpanded ? chevronUp : chevronDown}</button>`
                + `</div>${timeBody}</div>${weatherRows}</div>`;
        }).join('');
        const bgBody = bgExpanded ? renderSceneBgExpansion(sceneName, sceneObj.url || '', sceneWords, options.resolveUrl, sceneUrlField(sceneObj.url, `data-scene-bg="${esc(sceneName)}"`, true)) : '';
        return `<div class="igs-scene-char-group"><div class="igs-sprite-slot"><div class="igs-btn-mgr-row">`
            + sceneThumb(sceneObj.url, sceneName, options.resolveUrl)
            + badge('场景')
            + `<span class="igs-btn-mgr-label" style="font-weight:600">${esc(sceneName)}</span>`
            + scopeTag(options, 'scenes', sceneName)
            + timesToggle
            + sceneUrlField(sceneObj.url, `data-scene-bg="${esc(sceneName)}"`)
            + (canVary ? `<button type="button" class="igs-btn-mgr-icon igs-slot-act" data-action="scene-variant-set:${encSeg(sceneName)}" title="按这张的提示词生成时间/天气差分" aria-label="时间/天气差分">${SLOT_ICONS.variants}</button>` : '')
            + transferIcons(sceneObj.url, `${sceneName}-背景.png`, [`scene-pick-bg:${encSeg(sceneName)}`, '上传场景背景图'])
            + renderRowMenu([
                menuItem(`scene-rename-bg:${encSeg(sceneName)}`, '重命名'),
                folderSelect(sceneName, { menu: true }),
                storedImagePromptItem(sceneObj.url),
                menuItem(`scene-add-time:${encSeg(sceneName)}`, '添加时间'),
                menuItem(`scene-remove-bg:${encSeg(sceneName)}`, '删除场景', ' is-danger'),
            ], `「${sceneName}」的操作`)
            + `<button type="button" class="igs-btn-mgr-icon" data-action="scene-toggle-bg:${encSeg(sceneName)}" title="展开/折叠">${bgExpanded ? chevronUp : chevronDown}</button>`
            + `</div>${bgBody}</div>${timeRows}</div>`;
    }).join('');
}

// 行首固定一格 16:9 小图：存图、外链都显示，空着留同样大小的空格，名字和按钮列才对得齐。
function sceneThumb(url, alt, resolveUrl) {
    const shown = shownAssetUrl(url, resolveUrl);
    return /^(?:https?:\/\/|data:image\/|blob:)/i.test(shown)
        ? `<img loading="lazy" decoding="async" class="igs-scene-thumb" src="${esc(shown)}" alt="${esc(alt)}" data-action="sprite-preview" onerror="this.classList.add('igs-sprite-thumb-broken')">`
        : '<span class="igs-scene-thumb is-empty" aria-hidden="true"></span>';
}

// 存图不放地址框；手填地址才有。inExpansion：展开区里的那份，只在窄屏显示（窄屏行内地址框都收起）。
function sceneUrlField(url, attrs, inExpansion = false) {
    const raw = String(url || '').trim();
    if (storedImageId(raw)) return '';
    const cls = inExpansion ? 'igs-scene-url-input igs-scene-url-expanded' : `igs-scene-url-input${raw ? ' is-filled' : ''}`;
    return `<input class="${cls}" ${attrs} value="${esc(raw)}" placeholder="URL 或 data:image/...">`;
}

function shownAssetUrl(url, resolveUrl) {
    const raw = String(url || '').trim();
    if (!raw.startsWith('igs-gen:') || typeof resolveUrl !== 'function') return raw;
    try { return String(resolveUrl(raw) || ''); } catch (error) { return ''; }
}

function renderSceneBgExpansion(sceneName, url, words, resolveUrl, urlField = '') {
    const trimmedUrl = String(url || '').trim();
    const shown = shownAssetUrl(trimmedUrl, resolveUrl);
    const thumb = /^(?:https?:\/\/|data:image\/|blob:)/i.test(shown)
        ? `<img loading="lazy" decoding="async" class="igs-sprite-thumb" src="${esc(shown)}" alt="" data-action="sprite-preview" onerror="this.classList.add('igs-sprite-thumb-broken')">`
        : `<div class="igs-sprite-thumb igs-sprite-thumb-empty">${trimmedUrl ? '等待载入' : '未配置'}</div>`;
    const tags = words.map((alias) =>
        `<span class="igs-mood-word-tag">${esc(alias)}<button type="button" class="igs-mood-word-del" data-action="scene-remove-bg-word:${encSeg(sceneName)}:${encSeg(alias)}" title="删除别名">×</button></span>`
    ).join('');
    const wHtml = `<div class="igs-sprite-words"><div class="igs-source-filter-note">场景别名</div><div class="igs-mood-word-list">${tags || '<div class="igs-scene-empty">暂无别名</div>'}<button type="button" class="igs-btn-mgr-icon" data-action="scene-add-bg-word:${encSeg(sceneName)}" title="添加别名">+</button></div></div>`;
    return `<div class="igs-sprite-slot-body">${urlField}${thumb}${wHtml}</div>`;
}

function renderSceneGroupExpansion(type, label, url, groups, resolveUrl, urlField = '') {
    const trimmedUrl = String(url || '').trim();
    const shown = shownAssetUrl(trimmedUrl, resolveUrl);
    const thumb = /^(?:https?:\/\/|data:image\/|blob:)/i.test(shown)
        ? `<img loading="lazy" decoding="async" class="igs-sprite-thumb" src="${esc(shown)}" alt="" data-action="sprite-preview" onerror="this.classList.add('igs-sprite-thumb-broken')">`
        : `<div class="igs-sprite-thumb igs-sprite-thumb-empty">${trimmedUrl ? '等待载入' : '未配置'}</div>`;
    const isTime = type === 'time';
    const addAction = isTime ? `time-add-word:${encSeg(label)}` : `weather-add-word:${encSeg(label)}`;
    const removePrefix = isTime ? `time-remove-word:${encSeg(label)}` : `weather-remove-word:${encSeg(label)}`;
    const createAction = isTime ? `time-create-group:${encSeg(label)}` : `weather-create-group:${encSeg(label)}`;
    const typeName = isTime ? '时间' : '天气';
    const group = groups.find((g) => g && g.label === label);
    let wHtml;
    if (group) {
        const words = Array.isArray(group.words) ? group.words : [];
        const tags = words.map((w) =>
            `<span class="igs-mood-word-tag">${esc(w)}<button type="button" class="igs-mood-word-del" data-action="${removePrefix}:${encSeg(w)}" title="删除词">×</button></span>`
        ).join('');
        wHtml = `<div class="igs-sprite-words"><div class="igs-mood-word-list">${tags || '<div class="igs-scene-empty">暂无词</div>'}<button type="button" class="igs-btn-mgr-icon" data-action="${addAction}" title="添加词">+</button></div></div>`;
    } else {
        wHtml = `<div class="igs-sprite-words"><div class="igs-source-filter-note">「${esc(label)}」在${typeName}词库中无对应组。</div><button type="button" class="igs-settings-action" data-action="${createAction}">建${typeName}组</button></div>`;
    }
    return `<div class="igs-sprite-slot-body">${urlField}${thumb}${wHtml}</div>`;
}

export function renderCharacterAssetList(characters, options = {}) {
    const moodGroups = Array.isArray(options.moodGroups) ? options.moodGroups : [];
    const folderSelect = typeof options.folderSelect === 'function' ? options.folderSelect : () => '';
    const expandedSlots = options.expandedSlots instanceof Set ? options.expandedSlots : new Set();
    const aliasesByCharacter = options.aliases && typeof options.aliases === 'object' && !Array.isArray(options.aliases)
        ? options.aliases : {};
    const statusAvatars = options.statusAvatars && typeof options.statusAvatars === 'object' && !Array.isArray(options.statusAvatars)
        ? options.statusAvatars : {};
    const dnaMap = options.characterDna && typeof options.characterDna === 'object' && !Array.isArray(options.characterDna)
        ? options.characterDna : {};
    const outfitMap = options.characterOutfits && typeof options.characterOutfits === 'object' && !Array.isArray(options.characterOutfits)
        ? options.characterOutfits : {};
    const outfitTabs = options.outfitTabs && typeof options.outfitTabs === 'object' ? options.outfitTabs : {};
    // 折叠区的展开状态由宿主按 data-advanced 记住，重渲染后不会收起。
    const isOpen = typeof options.isOpen === 'function' ? options.isOpen : () => false;
    // 魔法星夜才显示学院行；未指定时按 DNA 自动识别，识别不出用全局配色。
    const magicHouse = options.magicHouse && typeof options.magicHouse === 'object' ? options.magicHouse : null;
    const voiceRow = options.voice && typeof options.voice === 'object' ? options.voice : null;
    const heightRow = options.spriteHeight && typeof options.spriteHeight === 'object' ? options.spriteHeight : null;
    const pencil = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
    const trash = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
    const chevronDown = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
    const chevronUp = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>';
    const charEntries = Object.entries(characters || {});
    if (!charEntries.length) return '<div class="igs-scene-empty">暂无角色立绘配置</div>';
    return charEntries.map(([charName, moods]) => {
        const aliases = Array.isArray(aliasesByCharacter[charName]) ? aliasesByCharacter[charName] : [];
        const aliasTags = aliases.map((alias) => (
            `<span class="igs-mood-word-tag">${esc(alias)}<button type="button" class="igs-mood-word-del" data-action="scene-remove-char-alias:${encSeg(charName)}:${encSeg(alias)}" title="删除别名">×</button></span>`
        )).join('');
        const aliasesHtml = `<div class="igs-mood-word-list">${aliasTags}<button type="button" class="igs-btn-mgr-icon" data-action="scene-add-char-alias:${encSeg(charName)}" title="添加别名">+</button></div>`;
        const avatarUrl = String(statusAvatars[charName] || '').trim();
        // 上传 / 生成的头像存在本机图库（igs-gen:）：只显示图，编号地址不进输入框，输入框留给自填网址。
        const avatarStored = avatarUrl.startsWith('igs-gen:');
        const avatarSrc = avatarStored ? String((typeof options.resolveUrl === 'function' && options.resolveUrl(avatarUrl)) || '') : avatarUrl;
        const avatarPreview = avatarSrc
            ? `<img loading="lazy" decoding="async" class="igs-status-avatar-thumb" src="${esc(avatarSrc)}" alt="" onerror="this.classList.add('igs-sprite-thumb-broken')">`
            : `<span class="igs-status-avatar-thumb igs-status-avatar-empty" aria-hidden="true">${STATUS_AVATAR_PLACEHOLDER_SVG}</span>`;
        const avatarHtml = `<div class="igs-char-info-value igs-status-avatar-row"><input class="igs-scene-url-input igs-status-avatar-url" data-status-avatar-char="${esc(charName)}" value="${avatarStored ? '' : esc(avatarUrl)}" placeholder="${avatarStored ? '已上传到本机，也可改填 https://...' : 'https://... 或 data:image/...'}">${transferIcons(avatarUrl, `${charName}-头像.png`, [`status-avatar-pick:${encSeg(charName)}`, '上传头像'])}<button type="button" class="igs-settings-action igs-status-avatar-gen" data-action="status-avatar-generate:${encSeg(charName)}" title="按角色设定生成 Q 版头像">${avatarUrl ? '重画 Q 版' : '生成 Q 版'}</button>${avatarUrl ? `<button type="button" class="igs-btn-mgr-icon" data-action="status-avatar-clear:${encSeg(charName)}" title="清除头像">${trash}</button>` : ''}</div>`;
        const avatarCropHtml = `<button type="button" class="igs-settings-action igs-status-avatar-gen" data-action="status-avatar-crop:${encSeg(charName)}" title="头像来源选「跟随立绘」时，从立绘裁出的头像位置">调整取景</button>`;
        const outfitSlots = Object.values((outfitMap[charName] && typeof outfitMap[charName] === 'object') ? outfitMap[charName] : {})
            .flatMap((entry) => [entry && entry.base, ...Object.values((entry && entry.moods) || {})]);
        const hasSprite = [...Object.values(moods || {}), ...outfitSlots].some((value) => typeof value === 'string' && value.trim());
        const avatarCrop = Boolean(options.statusAvatarCrops && options.statusAvatarCrops[charName]);
        const houseHtml = magicHouse ? renderCharacterHouseRow(charName, magicHouse) : '';
        const nameColorHtml = renderCharacterNameColorRow(charName, options.sceneAssets);
        const voiceHtml = voiceRow ? renderCharacterVoiceRow(charName, voiceRow) : '';
        const dna = Object.prototype.hasOwnProperty.call(dnaMap, charName) ? dnaMap[charName] : null;
        const dnaOpen = isOpen(`char-dna:${charName}`);
        const outfitForChar = Object.prototype.hasOwnProperty.call(outfitMap, charName) ? outfitMap[charName] : null;
        const outfitNames = outfitForChar && typeof outfitForChar === 'object' ? Object.keys(outfitForChar) : [];
        const activeOutfit = outfitNames.includes(outfitTabs[charName]) ? outfitTabs[charName] : '';
        const expressionNotes = options.expressionNotes && typeof options.expressionNotes === 'object' ? options.expressionNotes[charName] : null;
        const moodEntries = Object.entries(moods || {});
        // 和场景一样，每个角色平时只有一行；点名字或右边箭头才展开服装和立绘。
        const openKey = `char-open:${charName}`;
        const open = isOpen(openKey);
        // 折叠着的角色不拼立绘格子：拼的时候就会去读缩略图，整页角色的差分会一起排队。
        const moodRows = !open ? '' : moodEntries.map(([mood, url]) => {
            const expanded = expandedSlots.has(charName + "\x00" + mood);
            const note = expressionNotes && expressionNotes[mood];
            const rawUrl = String(url || '').trim();
            const imageId = rawUrl.startsWith('igs-gen:') ? rawUrl.slice('igs-gen:'.length) : '';
            const canPrompt = Boolean(imageId) || Boolean(note && (note.caption || note.positive || note.negative));
            const shown = imageId && typeof options.resolveUrl === 'function' ? String(options.resolveUrl(rawUrl) || '') : '';
            // 生成图的格子只留缩略图和名字：编号地址对用户没用，不再放输入框和「已绑定」说明；其余操作收进 ⋯。
            // 每格都留缩略图位置，名字才对得齐：生成图看解析结果，自填地址直接显示，没图放空位。
            const thumbUrl = imageId ? shown : rawUrl;
            const rowThumb = /^(?:https?:\/\/|data:image\/|blob:)/i.test(thumbUrl)
                ? `<img loading="lazy" decoding="async" class="igs-outfit-thumb" src="${esc(thumbUrl)}" alt="${esc(mood)}" data-action="sprite-preview" onerror="this.classList.add('igs-sprite-thumb-broken')">`
                : `<span class="igs-outfit-thumb igs-outfit-thumb-empty" aria-hidden="true">${imageId ? '载入中' : ''}</span>`;
            const c = encSeg(charName);
            const m = encSeg(mood);
            const acts = slotActions([
                mood !== '默认' ? [`char-expression-retry:${c}:${m}`, rawUrl ? '重新生成' : '生成立绘', 'retry'] : null,
                mood === '默认' && rawUrl ? [`char-redraw-sprite:${c}`, '重新生成', 'retry'] : null,
            ]);
            const slotMenu = renderRowMenu([
                canPrompt ? menuItem(`char-expression-prompt:${c}:${m}`, '提示词') : '',
                imageId && (mood === '默认' || mood === '平和') ? menuItem(`char-face-box:${c}:${m}`, '调整脸部位置') : '',
                menuItem(`char-mood-url-ask:${c}:${m}`, rawUrl && !imageId ? '修改网址' : '填写网址'),
                menuItem(`scene-rename-mood:${c}:${m}`, '重命名'),
                menuItem(`scene-remove-mood:${c}:${m}`, '删除', ' is-danger'),
            ], `「${mood}」的操作`);
            const collapsedRow = `<div class="igs-btn-mgr-row igs-scene-mood-row">`
                + rowThumb
                + `<span class="igs-btn-mgr-label">${esc(mood)}</span>`
                // 重新生成 / 下载 / 上传任何宽度都外露在 ⋯ 前，菜单里不再重复；网址不占行内，从 ⋯ 弹窗填写。
                + acts.inline
                + transferIcons(rawUrl, `${charName}-${mood}-立绘.png`, [`scene-pick-mood:${c}:${m}`, `上传${mood}立绘`])
                + slotMenu
                + `<button type="button" class="igs-btn-mgr-icon" data-action="scene-toggle-mood:${c}:${m}" title="展开/折叠">${expanded ? chevronUp : chevronDown}</button>`
                + `</div>`;
            const expandedBody = expanded ? renderSpriteSlotExpansion(charName, mood, url, moodGroups, { pencil, trash, resolveUrl: options.resolveUrl }) : '';
            return `<div class="igs-sprite-slot">${collapsedRow}${expandedBody}</div>`;
        }).join('');
        const basePicking = open ? moodPicking(options.moodSelect, charName, '') : null;
        const basePickHtml = basePicking
            ? `<div class="igs-outfit-panel">${moodSelectBar(basePicking, moodEntries.length)}<div class="igs-btn-mgr-list">${moodEntries.map(([mood, url]) => moodPickRow(encSeg(charName), '', mood, url, basePicking.has(mood), options.resolveUrl)).join('') || '<div class="igs-scene-empty">暂无情绪</div>'}</div></div>`
            : '';
        const slotArea = open && renderCharacterSlotTabs({
            charName,
            moodSelect: options.moodSelect,
            basePickHtml,
            builtinImageSource: options.imageSourceMode === undefined || options.imageSourceMode === 'nai',
            baseMoods: moodEntries.map(([mood]) => mood),
            baseListHtml: `<div class="igs-outfit-panel"><div class="igs-btn-mgr-list">${moodRows || '<div class="igs-scene-empty">暂无情绪</div>'}</div></div>`,
            outfits: outfitForChar,
            activeOutfit,
            expressionNotes: options.expressionNotes,
            resolveUrl: options.resolveUrl,
            sceneAssets: options.sceneAssets || { characters, characterAliases: aliasesByCharacter, characterOutfits: outfitMap, moodGroups },
            icons: { pencil, trash },
            isOpen,
        });
        const toggle = `ui-toggle-open:${encSeg(openKey)}`;
        const isUserChar = String((options.sceneAssets || {}).userCharacter || '').trim() === charName;
        const live2dOn = Boolean(resolveCharacterLive2dBinding(options.live2dConfig, options.sceneAssets || { characters, characterAliases: aliasesByCharacter }, charName));
        const meta = [aliases.join('、'), live2dOn ? 'Live2D 已启用 · 静态差分暂停' : ''].filter(Boolean).join(' · ');
        const head = `<div class="igs-char-head"><button type="button" class="igs-char-avatar" data-action="status-avatar-pick:${encSeg(charName)}" title="上传状态栏头像">${avatarPreview}</button>`
            + `<button type="button" class="igs-char-title" data-action="${toggle}" aria-expanded="${open}"><b class="igs-char-name">${esc(charName)}</b>${isUserChar ? '<span class="igs-char-user-tag" title="旁白里的「你」和酒馆主角名都用这个角色的立绘">主角</span>' : ''}${renderCharacterCreatureTag(dna)}<span class="igs-char-aliases">${esc(meta)}</span></button>`
            + `${scopeTag(options, 'characters', charName)}`
            + renderRowMenu([
                menuItem(`scene-toggle-dna:${encSeg(charName)}`, dnaOpen ? '收起角色设定' : `角色设定${characterDnaFilled(dna) ? '' : '（外貌未填）'}`),
                menuItem(`scene-set-user-char:${encSeg(charName)}`, isUserChar ? '取消主角立绘' : '设为主角立绘'),
                hasSprite ? menuItem(`status-avatar-crop:${encSeg(charName)}`, '调整头像取景') : '',
                avatarCrop ? menuItem(`status-avatar-crop-clear:${encSeg(charName)}`, '头像取景恢复默认') : '',
                avatarUrl ? menuItem(`status-avatar-clear:${encSeg(charName)}`, '清除当前头像') : '',
                hasSprite && options.statusAvatarSource !== 'sprite' ? menuItem('status-avatar-follow-sprite', '头像跟随当前立绘') : '',
                renderCharacterCreatureMenuItem(charName, dna),
                folderSelect(charName, { menu: true }),
                String((moods || {}).默认 || '').trim() ? menuItem(`scene-migrate-outfit:${encSeg(charName)}`, '旧版立绘转为服装') : '',
                menuItem(`scene-rename-char:${encSeg(charName)}`, '重命名'),
                options && typeof options.scopeMenu === 'function' ? options.scopeMenu('characters', charName) : '',
                menuItem(`scene-remove-char:${encSeg(charName)}`, '删除角色', ' is-danger'),
            ], `「${charName}」的操作`)
            + `<button type="button" class="igs-btn-mgr-icon" data-action="${toggle}" title="${open ? '收起' : '展开服装和立绘'}" aria-expanded="${open}">${open ? chevronUp : chevronDown}</button></div>`;
        const setup = dnaOpen
            ? renderCharacterSetupPanel(charName, dna, {
                profile: [
                    `<div class="igs-char-info-row"><span class="igs-char-info-label">别名</span>${aliasesHtml}</div>`,
                    `<div class="igs-char-info-row"><span class="igs-char-info-label">状态栏头像</span>${avatarHtml}</div>`,
                    hasSprite ? `<div class="igs-char-info-row"><span class="igs-char-info-label">立绘头像取景</span><div class="igs-char-info-value igs-status-avatar-row">${avatarCropHtml}</div></div>` : '',
                    nameColorHtml,
                    houseHtml,
                ].join(''),
                look: renderCharacterPreciseRefSection(charName, dna, {
                    resolveUrl: options.resolveUrl,
                    hasSprite,
                    naiModel: options.naiModel,
                    imageSourceMode: options.imageSourceMode,
                }) + renderCharacterCreatureRows(charName, dna),
                voice: voiceHtml,
            }, isOpen)
            : '';
        return `<div class="igs-scene-char-group igs-char-card${open ? ' is-open' : ''}">${head}${setup}${open ? `<div class="igs-char-body">${heightRow ? renderCharacterSpriteHeightRow(charName, heightRow) : ''}${slotArea}</div>` : ''}</div>`;
    }).join('');
}

const houseLabel = (id) => (MAGIC_HOUSES.find((house) => house.id === id) || {}).label || '';

function renderCharacterHouseRow(charName, { sceneAssets, fallback }) {
    const houses = sceneAssets && typeof sceneAssets.characterHouses === 'object' ? sceneAssets.characterHouses || {} : {};
    const manual = Object.prototype.hasOwnProperty.call(houses, charName) ? houses[charName] : '';
    const auto = resolveCharacterMagicHouse({ ...sceneAssets, characterHouses: {} }, charName).house;
    const autoText = auto ? `自动（按外貌识别为${houseLabel(auto)}）` : `自动（跟随全局：${houseLabel(normalizeMagicHouse(fallback))}）`;
    const opts = [['', autoText], ...MAGIC_HOUSES.map((house) => [house.id, house.label])]
        .map(([id, label]) => `<option value="${esc(id)}"${id === manual ? ' selected' : ''}>${esc(label)}</option>`).join('');
    return `<div class="igs-char-info-row igs-char-house-row"><span class="igs-char-info-label">学院</span><select class="igs-asset-move" data-char-house="${esc(charName)}" aria-label="角色学院">${opts}</select></div>`;
}

// 名字颜色：窄屏阅读模式等处的名字用色，所有衣服通用；未设置时从默认立绘取色。
function renderCharacterNameColorRow(charName, sceneAssets) {
    const manual = manualNameColor(sceneAssets, charName);
    const reset = manual ? `<button type="button" class="igs-settings-action igs-settings-inline-action" data-action="char-name-color:${encSeg(charName)}:">恢复自动</button>` : '<span class="igs-char-name-color-auto">自动（从默认立绘取色）</span>';
    return `<div class="igs-char-info-row igs-char-name-color-row"><span class="igs-char-info-label">名字颜色</span><div class="igs-char-info-value"><input type="color" data-char-name-color="${esc(charName)}" value="${esc(manual || '#9a9aa2')}" aria-label="名字颜色">${reset}</div></div>`;
}

const VOICE_GENDER_GROUPS = [['female', '女声'], ['male', '男声 / 少年'], ['', '其他']];

// 角色音高（半音）与语速的下拉选项，语气音和朗读共用。
function voiceTuneOptions(manual) {
    const pitches = [];
    for (let v = -VOICE_PITCH_LIMIT; v <= VOICE_PITCH_LIMIT; v += 0.5) pitches.push(v);
    const pitchOpts = pitches.map((v) => `<option value="${v}"${v === manual.pitch ? ' selected' : ''}>${v === 0 ? '原调' : `${v > 0 ? '+' : ''}${v}`}</option>`).join('');
    const speeds = [];
    for (let v = VOICE_SPEED_RANGE[0]; v <= VOICE_SPEED_RANGE[1] + 1e-6; v += 0.1) speeds.push(Math.round(v * 10) / 10);
    const speedOpts = speeds.map((v) => `<option value="${v}"${v === manual.speed ? ' selected' : ''}>${v === 1 ? '原速' : `${v}×`}</option>`).join('');
    return { pitchOpts, speedOpts };
}

// 声音页一组：小标题；声音下拉 + 试听独占一行；调节项固定三列、标签在上，各组列宽对齐。
const voiceGroup = (title, main, tunes = []) => `<div class="igs-char-voice-group"><div class="igs-char-voice-title">${title}</div>`
    + `<div class="igs-char-voice-main">${main}</div>`
    + (tunes.filter(Boolean).length ? `<div class="igs-char-voice-tunes">${tunes.filter(Boolean).map(([label, html]) => `<label class="igs-char-voice-tune"><span class="igs-char-voice-sub">${label}</span>${html}</label>`).join('')}</div>` : '')
    + '</div>';

// 台词朗读开着时：这个角色的台词声音与心里话声音（自动按 DNA 性别分配，或单独指定），外加音高、语速、音量、风格与试听。
function renderCharacterTtsRow(charName, { sceneAssets, tts }) {
    const voices = sceneAssets && typeof sceneAssets.characterVoices === 'object' ? sceneAssets.characterVoices || {} : {};
    const manual = normalizeCharacterVoice(Object.prototype.hasOwnProperty.call(voices, charName) ? voices[charName] : null);
    const systemVoices = tts.provider === 'system' ? listSystemVoices() : [];
    // 自动声音只保留选定的性别，不带单独指定的声音。
    const autoVoices = manual.ttsGender ? { [charName]: { ttsGender: manual.ttsGender } } : {};
    const auto = resolveTtsVoice({ textType: 'dialogue', speaker: charName }, tts, { ...sceneAssets, characterVoices: autoVoices }, systemVoices);
    const autoName = auto.undecided ? '性别未定' : auto.voice ? auto.voice.replace(/^Microsoft\s+/i, '') : '默认声音';
    const groups = tts.provider === 'system' ? [{ label: '', items: systemVoiceOptions(systemVoices, { all: tts.allVoices }) }] : ttsApiVoiceGroups(tts);
    const name = esc(charName);
    // 已保存的是 voiceURI 时按它对应的声音名显示。
    const voiceSelect = (field, saved, first, label) => {
        const found = tts.provider === 'system' ? findSystemVoice(systemVoices, saved) : null;
        const savedId = found ? found.name : saved;
        const opts = renderTtsVoiceOptions(groups, savedId, { leading: [['', first]], missingNote: '不可用' });
        return renderTtsVoiceSearch(`character:${field}:${charName}`, `<select class="igs-asset-move" data-char-voice-${field}="${name}" aria-label="${label}">${opts}</select>`, { label });
    };
    const preview = (action) => `<button type="button" class="igs-settings-action igs-settings-inline-action" data-action="${action}:${encSeg(charName)}">试听</button>`;
    const { pitchOpts, speedOpts } = voiceTuneOptions(manual);
    const plainSpeeds = speedOpts.replace(/ selected/g, '');
    const pick = (opts, saved) => opts.replace(`value="${saved}"`, `value="${saved}" selected`);
    // 台词、心里话各占一行：声音、语速、音量、试听。台词语速未单独设时显示角色原有语速；心里话语速、音量可设「同台词」。
    const select = (field, label, opts) => `<select class="igs-asset-move" data-char-voice-${field}="${name}" aria-label="${label}" title="${label}">${opts}</select>`;
    const volumeOpts = (list) => list.map(([v, text]) => `<option value="${v}">${esc(text)}</option>`).join('');
    const speed = select('ttsSpeed', '台词语速', pick(plainSpeeds, manual.ttsSpeed || manual.speed));
    const thoughtSpeed = select('ttsThoughtSpeed', '心里话语速', pick(`<option value="0">同台词</option>${plainSpeeds}`, manual.ttsThoughtSpeed));
    const volume = select('ttsVolume', '台词音量', pick(volumeOpts(TTS_CHARACTER_VOLUMES), manual.ttsVolume));
    const thoughtVolume = select('ttsThoughtVolume', '心里话音量', pick(volumeOpts([[-1, '同台词'], ...TTS_CHARACTER_VOLUMES]), manual.ttsThoughtVolume));
    // 接口来源不支持调音高。
    const pitch = tts.provider === 'system' ? ['音高', select('pitch', '朗读音高', pitchOpts)] : null;
    const genderOpts = [['', '自动判断'], ['female', '女声'], ['male', '男声']].map(([v, text]) => `<option value="${v}"${v === manual.ttsGender ? ' selected' : ''}>${text}</option>`).join('');
    const gender = ['声音性别', select('ttsGender', '声音性别', genderOpts)];
    return `<div class="igs-char-tts">`
        + voiceGroup('台词', voiceSelect('tts', manual.tts, `自动（${autoName}）`, '台词声音') + preview('tts-preview'), [['语速', speed], ['音量', volume], pitch, gender])
        + voiceGroup('心里话', voiceSelect('ttsThought', manual.ttsThought, '同台词', '心里话声音') + preview('tts-preview-thought'), [['语速', thoughtSpeed], ['音量', thoughtVolume]])
        + voiceGroup('朗读风格', `<input class="igs-asset-move" type="text" data-char-voice-ttsStyle="${name}" value="${esc(manual.ttsStyle)}" placeholder="仅 OpenAI 兼容与自定义接口生效" aria-label="朗读风格">`)
        + '</div>';
}

// 角色声线：自动（按 DNA 性别分配）/ 不发声 / 指定声线，外加音高微调与试听。
function renderCharacterVoiceRow(charName, { sceneAssets, tts }) {
    if (tts) return renderCharacterTtsRow(charName, { sceneAssets, tts });
    const voices = sceneAssets && typeof sceneAssets.characterVoices === 'object' ? sceneAssets.characterVoices || {} : {};
    const manual = normalizeCharacterVoice(Object.prototype.hasOwnProperty.call(voices, charName) ? voices[charName] : null);
    const auto = resolveCharacterVoice({ ...sceneAssets, characterVoices: {} }, charName);
    const autoText = auto.creature ? `自动（非人声线：${creatureVoiceLabel(auto.creature)}）` : auto.pack ? `自动（${auto.pack.name}）` : '自动（未识别性别，不发声）';
    const option = (id, label) => `<option value="${esc(id)}"${id === manual.pack ? ' selected' : ''}>${esc(label)}</option>`;
    const packs = voicePackOptions();
    const groups = VOICE_GENDER_GROUPS.map(([gender, label]) => {
        const items = packs.filter(([, , g]) => g === gender).map(([id, name]) => option(id, name)).join('');
        return items ? `<optgroup label="${esc(label)}">${items}</optgroup>` : '';
    }).join('');
    const { pitchOpts, speedOpts } = voiceTuneOptions(manual);
    return `<div class="igs-char-voice-row">`
        + voiceGroup('语气音声线', `<select class="igs-asset-move" data-char-voice="${esc(charName)}" aria-label="角色声线">${option('', autoText)}${option('off', '不发声')}${groups}</select>`
            + `<button type="button" class="igs-settings-action igs-settings-inline-action" data-action="voice-bark-preview:${encSeg(charName)}">试听</button>`, [
            ['音高', `<select class="igs-asset-move" data-char-voice-pitch="${esc(charName)}" aria-label="声线音高" title="音高（半音）">${pitchOpts}</select>`],
            ['语速', `<select class="igs-asset-move" data-char-voice-speed="${esc(charName)}" aria-label="声线语速" title="语速，不影响音高">${speedOpts}</select>`],
        ])
        + '</div>';
}

const SPRITE_HEIGHT_SOURCE_LABELS = { female: '女性', male: '男性', other: '其他', base: '基准高度' };
const SPRITE_HEIGHT_AGE_LABELS = { elder: '老人', child: '儿童' };

// 角色立绘高度（角色展开后放在立绘列表最上面）：留空跟随性别默认 / 基准高度；填了就固定这个角色的高度，「调整立绘」调过的表情仍按调整结果。
function renderCharacterSpriteHeightRow(charName, { sceneAssets, reader }) {
    const assets = sceneAssets && typeof sceneAssets === 'object' ? sceneAssets : {};
    const manual = resolveSpriteBaseScale(assets, reader, charName);
    const auto = manual.source === 'manual' ? resolveSpriteBaseScale({ ...assets, characterSpriteScales: {} }, reader, charName) : manual;
    const ageLabel = SPRITE_HEIGHT_AGE_LABELS[auto.age] ? ` · ${SPRITE_HEIGHT_AGE_LABELS[auto.age]}` : '';
    const autoText = `${SPRITE_HEIGHT_SOURCE_LABELS[auto.source]}${ageLabel} ${auto.defaultScale}%`;
    const placed = hasCharacterSpriteLayout(reader && reader.spriteLayouts, charName);
    const note = placed ? ' title="在「调整立绘」里单独调过的表情，按调整结果显示"' : '';
    return `<div class="igs-char-info-row igs-char-height-row"><span class="igs-char-info-label">立绘高度 %</span>`
        + `<input class="igs-asset-move" type="number" step="1" data-char-height="${esc(charName)}" value="${manual.source === 'manual' ? esc(manual.characterScale) : ''}" placeholder="${esc(auto.defaultScale)}" aria-label="角色立绘高度">`
        + `<span class="igs-char-height-hint"${note}>默认 ${esc(autoText)}${placed ? ' · 已单独调整' : ''}</span></div>`;
}

const CHARACTER_DNA_FIELD_LABELS = [
    ['identity', '基础外貌', '发色、瞳色、脸型、体型、年龄感、标志特征'],
    ['defaultAppearance', '默认外观', '默认发型、服装、饰品'],
    ['negative', '负面词', '防止漂移的排除词'],
    ['triggerWords', '触发词', 'LoRA 触发词'],
    ['personality', '性格', '稳定的性格特点，不含外貌与表情'],
    ...[['full_body', '全身'], ['half_body', '半身'], ['portrait', '头像']].flatMap(([view, label]) => [
        [`views.${view}.subject`, `${label}外貌`, '英文 tag：年龄感、发色、瞳色、标志特征，不含服装与表情'],
        [`views.${view}.negative`, `${label}负面词`, '英文 tag'],
    ]),
];

// 角色 DNA 折叠编辑器：角色名只进 data 属性，不拼入点号路径；输入只更新草稿。
const dnaValue = (dna, field) => {
    const value = field.split('.').reduce((node, key) => node?.[key], dna);
    return typeof value === 'string' ? value : '';
};

function characterDnaFilled(dna) {
    return characterDnaEditFields(dna).some(([field]) => dnaValue(dna, field).trim());
}

function characterDnaEditFields(dna) {
    const legacy = dna?.version !== 2 && (dna?.identityInitialized === true
        || ['identity', 'defaultAppearance', 'negative', 'triggerWords'].some(field => dnaValue(dna, field).trim()));
    return CHARACTER_DNA_FIELD_LABELS.filter(([field]) => legacy
        ? !field.startsWith('views.') : field === 'personality' || field.startsWith('views.'));
}

const DNA_VIEWS = [['full_body', '全身'], ['half_body', '半身'], ['portrait', '头像']];

// 页签条：沿用服装页签的样式；group 为 ui-pick-open 的组名，选中项记在界面状态里。
function setupTabs(group, items, active, label) {
    return `<div class="igs-outfit-tabs igs-char-setup-tabs" role="tablist" aria-label="${esc(label)}">`
        + items.map(([value, text, extra = '']) => `<button type="button" class="igs-outfit-tab${value === active ? ' is-active' : ''}" role="tab" aria-selected="${value === active}" data-action="ui-pick-open:${encSeg(`${group}=${value}`)}">${esc(text)}${extra}</button>`).join('')
        + '</div>';
}

function pickedTab(isOpen, group, values, fallback) {
    return values.find((value) => isOpen(`${group}=${value}`)) || fallback;
}

// 设置搜索建索引时所有开合都视为打开：这时各页、各景别全部渲染，搜得到每个字段。
const indexingAll = (isOpen, group) => isOpen(`${group}=\u0000`);

function dnaField(charName, dna, [field, label, hint], { wide = field === 'personality' } = {}) {
    return `<label class="igs-dna-field${wide ? ' is-wide' : ''}"><span class="igs-btn-mgr-label">${esc(label)}</span>`
        + `<textarea class="igs-scene-url-input igs-dna-input" rows="2" data-dna-char="${esc(charName)}" data-dna-field="${field}" placeholder="${esc(hint)}">${esc(dnaValue(dna, field))}</textarea></label>`;
}

// 三景别外貌一次只露一个景别：身份、负面词两个框。
function renderDnaViewFields(charName, dna, fields, isOpen) {
    const group = `dna-view:${charName}`;
    const view = pickedTab(isOpen, group, DNA_VIEWS.map(([id]) => id), 'full_body');
    if (indexingAll(isOpen, group)) return fields.filter(([field]) => field.startsWith('views.')).map((entry) => dnaField(charName, dna, entry)).join('');
    const subject = fields.find(([field]) => field === `views.${view}.subject`);
    const negative = fields.find(([field]) => field === `views.${view}.negative`);
    const tabs = setupTabs(group, DNA_VIEWS.map(([id, text]) => [id, text,
        dnaValue(dna, `views.${id}.subject`).trim() ? '' : '<span class="igs-outfit-tab-count">空</span>']), view, '外貌景别');
    return `${tabs}${[subject, negative].filter(Boolean).map((entry) => dnaField(charName, dna, entry, { wide: true })).join('')}`;
}

const PRECISE_REF_TYPE_LABELS = [
    ['character', '角色'],
    ['character&style', '角色+画风'],
    ['style', '画风'],
    ['outfit', '服装'],
];

function renderCharacterPreciseRefSection(charName, dna, options = {}) {
    const ref = normalizePreciseRef(dna?.preciseRef);
    const family = preciseRefModelFamily(options.naiModel);
    const isV5 = family === 'v5';
    const maxStrength = isV5 ? 5 : 1;
    const isBuiltinNai = options.imageSourceMode === undefined || options.imageSourceMode === 'nai';
    const shownUrl = ref?.url && typeof options.resolveUrl === 'function' ? options.resolveUrl(ref.url) : (ref?.url || '');
    const statusText = ref?.enabled ? '已启用 · +5 Anlas/张' : '未启用';
    const compatHint = !isBuiltinNai
        ? '<div class="igs-pref-warn">当前生图来源不是内置 NAI，精确参考仅在内置 NAI（V4.5 / V5）生效。</div>'
        : (!family ? '<div class="igs-pref-warn">当前 NAI 模型不支持精确参考，切换为 V4.5 或 V5 模型后即可生效。</div>' : '');
    const modeChips = ref?.url ? PRECISE_REF_TYPE_LABELS
        .filter(([val]) => val !== 'outfit' || isV5 || ref.type === 'outfit')
        .map(([val, label]) => `<button type="button" class="igs-pref-chip${ref.type === val ? ' is-active' : ''}" aria-pressed="${ref.type === val}" data-action="char-precise-ref-type:${encSeg(charName)}:${val}">${esc(label)}</button>`)
        .join('') : '';
    const strengthVal = ref ? Math.min(maxStrength, Number(ref.strength ?? 1)) : 1;
    const fidelityVal = ref ? Math.min(1, Math.max(0, Number(ref.fidelity ?? 1))) : 1;
    const controls = ref?.url ? `<div class="igs-pref-body">`
        + `<div class="igs-pref-preview-row">${shownUrl ? `<img class="igs-pref-thumb" src="${esc(shownUrl)}" alt="${esc(charName)} 参考图" loading="lazy">` : '<div class="igs-pref-thumb is-empty">加载中</div>'}`
        + `<div class="igs-pref-controls">`
        + `<label class="igs-pref-check"><input type="checkbox" data-precise-ref-char="${esc(charName)}" data-precise-ref-field="enabled"${ref.enabled ? ' checked' : ''}><span>启用精确参考（出图时每张额外消耗 5 Anlas）</span></label>`
        + `<div class="igs-pref-scopes">`
        + `<label class="igs-pref-check"><input type="checkbox" data-precise-ref-char="${esc(charName)}" data-precise-ref-field="forSprite"${ref.forSprite ? ' checked' : ''}><span>用于立绘 / 换装 / 差分</span></label>`
        + `<label class="igs-pref-check" title="多人 CG 中每位开启该项的出场角色各占 1 张参考图"><input type="checkbox" data-precise-ref-char="${esc(charName)}" data-precise-ref-field="forCg"${ref.forCg ? ' checked' : ''}><span>用于剧情 CG</span></label>`
        + `</div>`
        + `<div class="igs-pref-chips" role="group" aria-label="参考模式">${modeChips}</div>`
        + `</div></div>`
        + `<div class="igs-pref-sliders">`
        + `<label class="igs-pref-slider"><span>强度 <b class="igs-pref-val">${strengthVal.toFixed(2)}</b></span><input type="range" min="0" max="${maxStrength}" step="0.05" value="${strengthVal}" data-precise-ref-char="${esc(charName)}" data-precise-ref-field="strength"></label>`
        + (!isV5 ? `<label class="igs-pref-slider"><span>保真度 <b class="igs-pref-val">${fidelityVal.toFixed(2)}</b></span><input type="range" min="0" max="1" step="0.05" value="${fidelityVal}" data-precise-ref-char="${esc(charName)}" data-precise-ref-field="fidelity"></label>` : '')
        + `</div>`
        + (isV5 && (ref.type === 'character' || ref.type === 'character&style')
            ? `<label class="igs-pref-check"><input type="checkbox" data-precise-ref-char="${esc(charName)}" data-precise-ref-field="preferSameOutfit"${ref.preferSameOutfit ? ' checked' : ''}><span>偏好同款服装（V5 专属，换装立绘会自动关闭）</span></label>` : '')
        + `</div>` : '';
    return `<div class="igs-pref-box">`
        + `<div class="igs-pref-head"><span class="igs-pref-title">NAI 精确参考（可选）</span><span class="igs-pref-badge${ref?.enabled ? ' is-on' : ''}">${esc(statusText)}</span></div>`
        + `<div class="igs-pref-hint">不强制开启；启用后由内置 NAI（V4.5 / V5）按原图锁角色长相，官方每附带 1 张参考图额外消耗 5 Anlas。</div>`
        + compatHint
        + `<div class="igs-pref-actions">`
        + `<label class="igs-settings-action igs-pref-btn igs-pref-upload-btn"><input type="file" accept="image/*" class="igs-pref-file-input" data-precise-ref-file="${esc(charName)}"><span>${ref?.url ? '更换参考图' : '上传参考图'}</span></label>`
        + (options.hasSprite ? `<button type="button" class="igs-settings-action igs-pref-btn" data-action="char-precise-ref-from-sprite:${encSeg(charName)}">用当前立绘</button>` : '')
        + (ref?.url ? `<button type="button" class="igs-settings-action igs-pref-btn" data-action="char-precise-ref-clear:${encSeg(charName)}">清除参考图</button>` : '')
        + `</div>${controls}</div>`;
}

function renderCharacterDnaFields(charName, dna, isOpen) {
    const fields = characterDnaEditFields(dna);
    const legacy = fields.some(([field]) => field === 'identity');
    const filled = characterDnaFilled(dna);
    const hasRef = Boolean(normalizePreciseRef(dna?.preciseRef)?.url);
    const rows = legacy || typeof isOpen !== 'function'
        ? fields.map((entry) => dnaField(charName, dna, entry)).join('')
        : fields.filter(([field]) => !field.startsWith('views.')).map((entry) => dnaField(charName, dna, entry)).join('')
            + renderDnaViewFields(charName, dna, fields, isOpen);
    const aiBar = `<div class="igs-dna-ai-bar">`
        + `<button type="button" class="igs-settings-action igs-dna-ai-btn" data-action="char-write-dna:${encSeg(charName)}">${filled ? 'AI 补齐 / 重写 DNA' : '拜托 AI 写 DNA'}</button>`
        + `<span class="igs-outfit-muted">${hasRef ? '已附精确参考图，可让备用模型看图提取外貌并自动入库' : '调用备用模型按人设 / 世界书生成三景别 DNA 并自动入库'}</span></div>`;
    const protocol = legacy ? `<div class="igs-dna-protocol"><span class="igs-outfit-muted">旧版外貌资料</span>`
        + `<button type="button" class="igs-review-link" data-action="char-upgrade-dna:${encSeg(charName)}">升级为分景别外貌</button></div>` : '';
    return `${aiBar}${protocol}<div class="igs-dna-fields" data-dna-editor="${esc(charName)}">${rows}</div>`;
}

// 「角色立绘」标题旁的 ＋：和场景页一样是个下拉，新增角色或只有 DNA 的角色。
export const CHARACTER_ADD_MENU = `<details class="igs-add-menu" data-add-menu="characters"><summary class="igs-btn-mgr-icon" title="新增角色" aria-label="新增角色">+</summary>`
    + '<div class="igs-add-menu-list" role="menu"><button class="igs-add-menu-item" data-action="scene-add-char" type="button" role="menuitem">新增角色</button>'
    + '<button class="igs-add-menu-item" data-action="scene-add-dna-char" type="button" role="menuitem">新增只登记外貌的角色</button>'
    + '<button class="igs-add-menu-item" data-action="scene-add-user-char" type="button" role="menuitem">用酒馆人设生成主角</button>'
    + '<button class="igs-add-menu-item" data-action="live2d-open" type="button" role="menuitem">Live2D 模型（高级）</button></div></details>';

// 角色设定分「外貌 / 资料 / 声音」三页，一次只看一类；没有声音设置时不出声音页。
function renderCharacterSetupPanel(charName, dna, { profile = '', look: lookExtra = '', voice = '' } = {}, isOpen = () => false) {
    const group = `char-setup:${charName}`;
    const pages = [['look', '外貌', characterDnaFilled(dna) ? '' : '<span class="igs-outfit-tab-count">未填</span>'], ['profile', '资料'], voice ? ['voice', '声音'] : null].filter(Boolean);
    const page = pickedTab(isOpen, group, pages.map(([id]) => id), 'look');
    const look = `<div class="igs-char-info-row is-block">${renderCharacterDnaFields(charName, dna, isOpen)}</div>${lookExtra}`;
    const body = indexingAll(isOpen, group) ? look + profile + voice
        : page === 'profile' ? profile
        : page === 'voice' ? voice
        : look;
    return `<div class="igs-char-dna-panel"><div class="igs-char-dna-panel-head">角色设定`
        + `<button type="button" class="igs-review-link" data-action="scene-toggle-dna:${encSeg(charName)}">收起</button></div>`
        + setupTabs(group, pages, page, '角色设定分类')
        + `<div class="igs-char-setup-page">${body}</div></div>`;
}

export function renderCharacterDnaEditor(charName, dna, options = {}) {
    return `<details class="igs-dna-editor"><summary class="igs-dna-summary">外貌设定（DNA）${characterDnaFilled(dna) ? '' : '（未填写）'}</summary>${renderCharacterDnaFields(charName, dna, options.isOpen)}${renderCharacterPreciseRefSection(charName, dna, options)}</details>`;
}

// 历史审核候选可能混合人物、衣装和动作，只供查看，不写入人物或服装 DNA。
export function renderDnaCandidateBar(candidate) {
    const name = candidate && typeof candidate.name === 'string' ? candidate.name.trim() : '';
    if (!name) return '';
    const tags = String(candidate.tags || '').trim();
    return `<div class="igs-dna-candidate" data-dna-candidate="${esc(name)}"><div class="igs-settings-subhead">「${esc(name)}」的外貌设定（DNA）候选</div>`
        + `<div class="igs-source-filter-note">${tags ? `生成时使用的 tag：${esc(tags)}` : '生成记录中没有可用的 tag，可在下方手动填写。'}</div>`
        + `<div class="igs-settings-row"><button type="button" class="igs-settings-action" data-action="scene-accept-dna-candidate">采用为默认外观</button>`
        + `<button type="button" class="igs-settings-action" data-action="scene-dismiss-dna-candidate">忽略</button></div></div>`;
}

// 仅有 DNA、尚无立绘的角色：在这里直接生成默认立绘，生成后进入角色立绘列表。
export function renderDnaOnlyCharacterList(characterDna, characters, options = {}) {
    const dnaMap = characterDna && typeof characterDna === 'object' && !Array.isArray(characterDna) ? characterDna : {};
    const chars = characters && typeof characters === 'object' && !Array.isArray(characters) ? characters : {};
    const pencil = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
    const trash = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
    const names = Object.keys(dnaMap).filter((name) => !Object.prototype.hasOwnProperty.call(chars, name));
    const head = `<div class="igs-settings-section-head"><div class="igs-settings-subhead">只登记外貌的角色</div><button class="igs-btn-mgr-icon" data-action="scene-add-dna-char" type="button" title="新增只登记外貌的角色">+</button></div>`;
    // 没有时整块不出现，入口在「角色立绘」标题旁的 ＋ 里。
    if (!names.length) return '';
    const rows = names.map((name) => (
        `<div class="igs-scene-char-group igs-dna-only-char"><div class="igs-btn-mgr-row"><span class="igs-btn-mgr-label" style="font-weight:600">${esc(name)}</span>`
        + `<button type="button" class="igs-settings-action" data-action="char-write-dna:${encSeg(name)}">${characterDnaFilled(dnaMap[name]) ? 'AI 补写 DNA' : 'AI 写 DNA'}</button>`
        + `<button type="button" class="igs-settings-action" data-action="char-generate-sprite:${encSeg(name)}">生成立绘</button>`
        + `<button type="button" class="igs-btn-mgr-icon" data-action="scene-rename-dna-char:${encSeg(name)}" title="重命名">${pencil}</button>`
        + `<button type="button" class="igs-btn-mgr-icon" data-action="scene-remove-dna-char:${encSeg(name)}" title="删除角色外貌">${trash}</button></div>`
        + `${renderCharacterDnaEditor(name, dnaMap[name], options)}</div>`
    )).join('');
    return `<div class="igs-dna-only-list">${head}${rows}</div>`;
}

// 待确认情绪词：词库外的情绪词。标签里只放词本身，不带所属角色；「加入」「忽略」放在标签外，避免用户只注意到 ×。
function storedMoodGroups(value) {
    if (!Array.isArray(value)) return normalizeMoodGroups(value);
    return value.filter((group) => group && String(group.label || '').trim());
}

// 情绪组是词库里的容器，和角色上的表情槽分开列。标题上的数字就是当前有多少组。
export function renderMoodGroupList(groups, options = {}) {
    const list = storedMoodGroups(groups);
    const isOpen = typeof options.isOpen === 'function' ? options.isOpen : () => false;
    const chevronDown = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
    const chevronUp = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>';
    const rows = list.map((group) => {
        const label = String(group.label || '').trim();
        const words = Array.isArray(group.words) ? group.words.map((word) => String(word || '').trim()).filter(Boolean) : [];
        const key = `mood-group:${label}`;
        const open = isOpen(key);
        const toggle = `ui-toggle-open:${encSeg(key)}`;
        const tags = words.map((word) => (
            `<span class="igs-mood-word-tag">${esc(word)}<button type="button" class="igs-mood-word-del" data-action="mood-remove-word:${encSeg(label)}:${encSeg(word)}" title="删除词">×</button></span>`
        )).join('');
        const wordsHtml = open
            ? `<div class="igs-mood-word-list">${tags || '<div class="igs-scene-empty">暂无情绪词</div>'}<button type="button" class="igs-btn-mgr-icon" data-action="mood-add-word:${encSeg(label)}" title="添加词">+</button></div>`
            : '';
        return `<div class="igs-mood-group" data-mood-group="${esc(label)}">`
            + `<div class="igs-btn-mgr-row">`
            + `<span class="igs-btn-mgr-label">${esc(label)}</span>`
            + `<span class="igs-mood-group-words">${words.length} 个词</span>`
            + renderRowMenu([
                menuItem(`mood-rename-group:${encSeg(label)}`, '重命名'),
                menuItem(`mood-remove-group:${encSeg(label)}`, '删除', ' is-danger'),
            ], `情绪组「${label}」的操作`)
            + `<button type="button" class="igs-btn-mgr-icon" data-action="${toggle}" title="${open ? '收起' : '展开这个组里的词'}" aria-expanded="${open}">${open ? chevronUp : chevronDown}</button>`
            + `</div>${wordsHtml}</div>`;
    }).join('');
    return `<div class="igs-mood-groups" data-mood-group-count="${list.length}">`
        + `<div class="igs-settings-section-head"><div class="igs-settings-subhead">情绪组 <span class="igs-mood-group-total">${list.length}</span></div>`
        + `<button type="button" class="igs-btn-mgr-icon" data-action="mood-add-group" title="新增情绪组" aria-label="新增情绪组">+</button></div>`
        + `<div class="igs-source-filter-note">组名就是情绪名，组里的词是正文里的叫法。</div>`
        + `<div class="igs-btn-mgr-list">${rows || '<div class="igs-scene-empty">还没有情绪组</div>'}</div>`
        + `</div>`;
}

export function renderMoodReviewList(items, groups, { busy = false } = {}) {
    const list = Array.isArray(items) ? items : [];
    const labels = storedMoodGroups(groups).map((group) => String(group.label || '').trim()).filter(Boolean);
    const rows = list.map((item) => {
        const suggested = item && labels.includes(String(item.group || '').trim()) ? String(item.group).trim() : '';
        const ordered = suggested ? [suggested, ...labels.filter((label) => label !== suggested)] : labels;
        const options = ordered.map((label) => `<option value="${esc(label)}">${esc(label)}</option>`).join('');
        const select = `<select class="igs-asset-move igs-review-select" data-mood-review-word="${esc(item.word)}" aria-label="把「${esc(item.word)}」归入哪一组"><option value="">加入…</option>${options}</select>`;
        return `<div class="igs-review-item"><span class="igs-mood-review-chip"><b>${esc(item.word)}</b></span>`
            + `<span class="igs-review-actions">${select}`
            + `<button type="button" class="igs-review-link" data-action="mood-review-dismiss:${encSeg(item.word)}" aria-label="忽略「${esc(item.word)}」">忽略</button>`
            + `</span></div>`;
    }).join('');
    return renderReviewCard({
        key: 'mood',
        title: '情绪词',
        count: list.length,
        headerAction: `<button type="button" class="igs-review-link" data-action="mood-review-ai-classify"${!list.length || busy ? ' disabled' : ''}${busy ? ' aria-busy="true"' : ''}${!list.length ? ' title="暂无待分类情绪词"' : ''}>${busy ? '分类中…' : 'AI 分类'}</button>`,
        hint: '词库里没有的情绪词。从已有情绪组里选一个加入，相近的组排在最前。',
        clearAction: 'mood-review-clear',
        body: rows ? `<div class="igs-review-list">${rows}</div>` : '',
        empty: '暂无，词库外的情绪词出现时会记在这里',
    });
}

function renderSpriteSlotExpansion(charName, mood, url, moodGroups, icons) {
    const trimmedUrl = String(url || '').trim();
    const shownUrl = trimmedUrl.startsWith('igs-gen:') && typeof icons.resolveUrl === 'function'
        ? String(icons.resolveUrl(trimmedUrl) || '')
        : trimmedUrl;
    const thumb = shownUrl
        ? `<img loading="lazy" decoding="async" class="igs-sprite-thumb" src="${esc(shownUrl)}" alt="${esc(mood)}" data-action="sprite-preview" onerror="this.classList.add('igs-sprite-thumb-broken')">`
        : `<div class="igs-sprite-thumb igs-sprite-thumb-empty">${trimmedUrl ? '等待载入' : '未配置'}</div>`;
    const group = moodGroups.find((g) => g && g.label === mood);
    if (!group) return `<div class="igs-sprite-slot-body">${thumb}</div>`;
    const words = Array.isArray(group.words) ? group.words : [];
    const tags = words.map((word) => {
        return `<span class="igs-mood-word-tag">${esc(word)}<button type="button" class="igs-mood-word-del" data-action="mood-remove-word:${encSeg(mood)}:${encSeg(word)}" title="删除词">×</button></span>`;
    }).join('');
    const wordsHtml = `<div class="igs-sprite-words"><div class="igs-mood-word-list">${tags || '<div class="igs-scene-empty">暂无情绪词</div>'}<button type="button" class="igs-btn-mgr-icon" data-action="mood-add-word:${encSeg(mood)}" title="添加词">+</button></div></div>`;
    return `<div class="igs-sprite-slot-body">${thumb}${wordsHtml}</div>`;
}


export function renderPinnedButtons(pinnedValue, hiddenValue, orderValue, dialogValue = null, splitValue = 'split', open = false) {
    const dialogIds = Array.isArray(dialogValue) ? dialogValue : [];
    const splitMode = splitValue === 'split';
    const dialogIcon = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"/><line x1="7" y1="16" x2="17" y2="16"/></svg>';
    const pins = Array.isArray(pinnedValue) ? pinnedValue : [];
    const hidden = Array.isArray(hiddenValue) ? hiddenValue : [];
    const canonical = TOOLBAR_ACTIONS.map(([id]) => id);
    // 旧顺序缺少的新按钮补到末尾，保证每个按钮都能在这里显示 / 隐藏。
    const saved = Array.isArray(orderValue) ? orderValue.filter((id) => canonical.includes(id)) : [];
    const order = saved.concat(canonical.filter((id) => !saved.includes(id)));
    const labelMap = Object.fromEntries(TOOLBAR_ACTIONS);
    const eyeOn = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    const eyeOff = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    const pinIcon = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l1.09 3.27L16 6l-2.18 2.18L14.55 12 12 10.18 9.45 12l.73-3.82L8 6l2.91-.73z"/><line x1="12" y1="12" x2="12" y2="22"/></svg>';
    const rows = order.map((id) => {
        const label = labelMap[id] || id;
        const isHidden = hidden.includes(id);
        const isPinned = pins.includes(id) && !isHidden;
        const canHide = id !== 'settings';
        const eyeBtn = canHide
            ? `<button type="button" class="igs-btn-mgr-icon${isHidden ? '' : ' is-on'}" data-action="toolbar-toggle-visible:${esc(id)}" title="显示/隐藏">${isHidden ? eyeOff : eyeOn}</button>`
            : `<span class="igs-btn-mgr-icon" title="此按钮不可隐藏" style="opacity:.3;cursor:default">${eyeOn}</span>`;
        // 分布为「顶栏+对话框下」时每个按钮可单独放到对话框下（设置键除外）。
        const inDialog = dialogIds.includes(id);
        const dialogBtn = splitMode && id !== 'settings'
            ? `<button type="button" class="igs-btn-mgr-icon${inDialog ? ' is-on' : ''}" data-action="toolbar-toggle-dialog:${esc(id)}" title="放在对话框下">${dialogIcon}</button>`
            : '';
        return `<div class="igs-btn-mgr-row${isHidden ? ' is-hidden-btn' : ''}"><span class="igs-btn-mgr-handle" data-action="toolbar-move-up:${esc(id)}" title="上移">☰</span><span class="igs-btn-mgr-label">${esc(label)}</span>${eyeBtn}<button type="button" class="igs-btn-mgr-icon${isPinned ? ' is-on' : ''}" data-action="toggle-toolbar-pin:${esc(id)}" title="常驻">${pinIcon}</button>${dialogBtn}</div>`;
    }).join('');
    const head = `<div class="igs-btn-mgr-legend">右侧图标依次为：显示、常驻${splitMode ? '、放在对话框下' : ''}</div>`;
    return `<details class="igs-settings-advanced" data-advanced="toolbar-buttons"${open ? ' open' : ''}><summary>按钮管理（${order.length} 个）</summary><div class="igs-btn-mgr-list">${head}${rows}</div></details>`;
}


// 状态栏资料入口的显示开关：沿用工具栏「按钮管理」的行与眼睛图标，只有显示一项。
export function renderStatusHudEntryToggles(items, hiddenValue, open = false) {
    const hidden = Array.isArray(hiddenValue) ? hiddenValue : [];
    const eyeOn = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
    const eyeOff = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    const rows = items.map(([id, label]) => {
        const isHidden = hidden.includes(id);
        return `<div class="igs-btn-mgr-row${isHidden ? ' is-hidden-btn' : ''}"><span class="igs-btn-mgr-label">${esc(label)}</span><button type="button" class="igs-btn-mgr-icon${isHidden ? '' : ' is-on'}" data-action="status-hud-toggle-entry:${esc(id)}" title="显示/隐藏">${isHidden ? eyeOff : eyeOn}</button></div>`;
    }).join('');
    return `<details class="igs-settings-advanced" data-advanced="status-hud-entries"${open ? ' open' : ''}><summary>资料入口（${items.length} 个）</summary><div class="igs-btn-mgr-list">${rows}</div></details>`;
}


export function renderShortcutSettings(value, globalObject = globalThis, asyncState = {}) {
    let isPc = false;
    try { isPc = Boolean(globalObject && globalObject.matchMedia && globalObject.matchMedia('(hover: hover) and (pointer: fine)').matches); } catch { isPc = false; }
    if (!isPc) return '';
    const resolved = resolveShortcuts(value);
    const recording = String(asyncState.shortcutRecording || '');
    const conflicts = findShortcutConflicts(resolved);
    const labelOf = new Map(SHORTCUT_ACTIONS);
    const rows = SHORTCUT_ACTIONS.map(([id, label]) => {
        const keys = resolved[id] || [];
        const shown = keys.length ? keys.map(shortcutLabel).join(' / ') : '未设置';
        const active = recording === id;
        const clash = conflicts[id] || [];
        const clashNote = clash.length ? `<span class="igs-shortcut-conflict" role="alert">与「${clash.map((other) => esc(labelOf.get(other) || other)).join('」「')}」冲突</span>` : '';
        return `<div class="igs-btn-mgr-row igs-shortcut-row${clash.length ? ' is-conflict' : ''}" data-shortcut-id="${esc(id)}"><span class="igs-btn-mgr-label">${esc(label)}</span><button type="button" class="igs-shortcut-keys" data-action="shortcut-record:${esc(id)}" title="点击修改">${active ? '请按下新按键，Esc 取消' : esc(shown)}</button><details class="igs-add-menu igs-shortcut-menu" data-add-menu="shortcut"><summary class="igs-btn-mgr-icon" title="更多" aria-label="更多">⋯</summary><div class="igs-add-menu-list" role="menu"><button class="igs-add-menu-item" data-action="shortcut-clear:${esc(id)}" type="button" role="menuitem">清除</button><button class="igs-add-menu-item" data-action="shortcut-reset:${esc(id)}" type="button" role="menuitem">默认</button></div></details>${clashNote}</div>`;
    }).join('');
    const conflictCount = Object.keys(conflicts).length;
    const summary = conflictCount ? `<div class="igs-shortcut-conflict-summary" role="status">有 ${conflictCount} 个动作的快捷键冲突，冲突时只会触发列表中靠前的动作。</div>` : '';
    return `<div class="igs-source-filter"><div class="igs-source-filter-title">快捷键<button type="button" class="igs-settings-section-reset" data-action="settings-reset-section:reader-interface-shortcuts" title="把快捷键恢复为默认值">重置本区</button></div><div class="igs-shortcuts-field"><div class="igs-source-filter-note">仅电脑端生效。</div>${summary}${rows}</div></div>`;
}
function heldGeneratedIds(value) {
    const ids = [];
    const walk = (node) => {
        if (typeof node === 'string' && node.startsWith('igs-gen:')) ids.push(node);
        else if (node && typeof node === 'object') for (const child of Object.values(node)) walk(child);
    };
    walk(value);
    return ids;
}

// 生成库里还没放进角色 / 场景的条目名（图都已经放进去的不算）。
function generatedLeftovers(library, characters, scenes) {
    const source = library && typeof library === 'object' ? library : {};
    const pending = (bucket, placedIn) => Object.entries(bucket && typeof bucket === 'object' ? bucket : {})
        .filter(([name, value]) => {
            const placed = new Set(heldGeneratedIds(placedIn && placedIn[name]));
            return !heldGeneratedIds(value).every((url) => placed.has(url));
        })
        .map(([name]) => name);
    return { sprites: pending(source.characters, characters), backgrounds: pending(source.scenes, scenes) };
}

// 「待确认」页签上的数字：刚生成的临时图 + 还没入库的生成素材。kind 为 sprite / background 时只数这一类。
export function countGeneratedWaiting({ library = {}, temp = [], tempPage, characters = {}, scenes = {}, kind = '' } = {}) {
    const left = generatedLeftovers(library, characters, scenes);
    const leftovers = (kind !== 'background' ? left.sprites.length : 0) + (kind !== 'sprite' ? left.backgrounds.length : 0);
    return (tempPage?.total ?? (Array.isArray(temp) ? temp.length : 0)) + leftovers;
}

export function renderGeneratedAssetPane({ library = {}, temp = [], tempPage, readError = '', resolveUrl, characters = {}, scenes = {}, kind = '' } = {}) {
    // 修复抠图只给刚生成的立绘，背景不提供入口。
    const resolve = (url) => {
        const raw = String(url || '').trim();
        if (!raw) return '';
        try { return typeof resolveUrl === 'function' ? String(resolveUrl(raw) || '') : raw; }
        catch (error) { return ''; }
    };
    // 每张图一张同样大小的卡：方形图框（立绘完整放进去，背景铺满裁切），下面是名字、类型和「入库」，修复抠图、丢弃收进 ⋯。
    const tile = ({ url, name, type, status, adopt, adoptLabel, extra = [] }) => {
        const resolved = resolve(url);
        const img = resolved
            ? `<img loading="lazy" decoding="async" class="igs-gen-tile-img" src="${esc(resolved)}" alt="${esc(name)}" data-action="sprite-preview" onerror="this.classList.add('igs-sprite-thumb-broken')">`
            : '<span class="igs-gen-tile-img igs-gen-tile-empty">等待载入</span>';
        return `<div class="igs-gen-tile${type === 'background' ? ' is-wide' : ''}">${img}`
            + `<div class="igs-gen-tile-meta"><b title="${esc(name)}">${esc(name)}</b><span>${type === 'background' ? '背景' : '立绘'} · ${esc(status)}</span></div>`
            + `<div class="igs-gen-tile-actions"><button type="button" class="igs-review-link is-primary" data-action="${adopt}"${adopt ? '' : ' disabled'}>${adoptLabel}</button>${renderRowMenu(extra, `「${name}」的操作`)}</div></div>`;
    };
    const matteItem = (imageId, type) => {
        const id = String(imageId || '').trim();
        return id && type === 'sprite' && isMatteUnlocked() ? menuItem(`gen-matte-edit:${encSeg(id)}`, '修复抠图') : '';
    };
    const source = library && typeof library === 'object' ? library : {};
    const all = generatedLeftovers(source, characters, scenes);
    const left = { sprites: kind === 'background' ? [] : all.sprites, backgrounds: kind === 'sprite' ? [] : all.backgrounds };
    const leftoverRows = [];
    for (const name of left.sprites) {
        const value = source.characters[name];
        const raw = value && typeof value === 'object' ? String(value['默认'] || '') : '';
        const imageId = raw.startsWith('igs-gen:') ? raw.slice('igs-gen:'.length) : '';
        leftoverRows.push(tile({ url: raw, name, type: 'sprite', status: '未存为立绘', adopt: `gen-adopt-sprite:${encSeg(name)}`, adoptLabel: '存为立绘', extra: [matteItem(imageId, 'sprite')] }));
    }
    for (const name of left.backgrounds) {
        const value = source.scenes[name];
        const raw = value && typeof value === 'object' ? String(value.url || '') : '';
        leftoverRows.push(tile({ url: raw, name, type: 'background', status: '未存为背景', adopt: `gen-file-scene:${encSeg(name)}`, adoptLabel: '存为背景' }));
    }
    const tempRows = (Array.isArray(temp) ? temp : []).map((record) => {
        const item = record && typeof record === 'object' ? record : {};
        const key = String(item.key || '');
        const type = item.type === 'background' ? 'background' : 'sprite';
        return tile({
            url: item.url || (item.imageId ? `igs-gen:${item.imageId}` : ''),
            name: item.name || '未命名素材',
            type,
            status: item.status || '临时',
            adopt: key ? `gen-temp-accept:${encSeg(key)}` : '',
            adoptLabel: type === 'background' ? '存为背景' : '存为立绘',
            extra: [matteItem(item.imageId, item.type), key ? menuItem(`gen-temp-discard:${encSeg(key)}`, '丢弃', ' is-danger') : ''],
        });
    }).join('');
    const count = (tempPage?.total ?? (Array.isArray(temp) ? temp.length : 0)) + leftoverRows.length;
    const error = readError || tempPage?.error;
    const pageKind = kind ? `:${kind}` : '';
    const controls = tempPage ? `<div class="igs-gen-tile-actions">`
        + `<button type="button" class="igs-review-link" data-action="gen-temp-page:previous${pageKind}"${tempPage.hasPrevious ? '' : ' disabled'}>上一页</button>`
        + `<span class="igs-gen-page-note">${tempPage.loading ? '正在读取素材…' : `共 ${tempPage.total || 0} 项，每页 24 项`}</span>`
        + `<button type="button" class="igs-review-link" data-action="gen-temp-page:next${pageKind}"${tempPage.hasNext ? '' : ' disabled'}>下一页</button>`
        + `<button type="button" class="igs-review-link" data-action="gen-records-retry">重新读取</button></div>`
        + (error ? '<p role="alert" class="igs-gen-page-note">素材或物品记录正在自动恢复，读取完成后继续原操作。</p>' : '') : '';
    const bulk = kind && count
        ? `<button type="button" class="igs-review-clear" data-action="gen-temp-bulk:accept:${kind}">全部入库</button>`
            + `<button type="button" class="igs-review-clear" data-action="gen-temp-bulk:discard:${kind}">全部丢弃</button>`
        : '';
    return renderReviewCard({
        key: kind ? `generated-${kind}` : 'generated',
        headerAction: bulk,
        title: kind === 'sprite' ? '刚生成的立绘' : kind === 'background' ? '刚生成的背景' : '刚生成的图',
        count,
        hint: '存入后从此处移除。',
        body: controls + (tempRows || leftoverRows.length ? `<div class="igs-gen-grid">${tempRows}${leftoverRows.join('')}</div>` : ''),
        empty: kind === 'sprite' ? '暂无刚生成的立绘' : kind === 'background' ? '暂无刚生成的背景' : '暂无刚生成的素材',
    });
}
