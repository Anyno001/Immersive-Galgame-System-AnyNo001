import { characterDnaNeedsViews } from '../../scene/character-dna.js';
import { resolveSpriteAsset } from '../../scene/asset-match.js';
import { esc } from './reader-value-utils.js';
import { BUILTIN_NUDE_OUTFIT, OUTFIT_RESET, isBuiltinNudeOutfit, isOutfitHidden, resolveWardrobePrompt } from '../../scene/character-outfits.js';
import { readDefaultOutfit, readVisibleDefaultOutfit, outfitSpriteSlots, pickOutfitSprite, resolveCharacterAppearance } from '../../scene/character-appearance.js';
import { characterPromptRecovery } from '../../generated-images/illustration/character-prompt-task.js';
import { promptProvenance } from '../../generated-images/generation-prompt.js';

const encSeg = (value) => encodeURIComponent(String(value == null ? '' : value));

const plain = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const isImageUrl = (url) => /^(?:https?:\/\/|data:image\/|blob:)/i.test(String(url || '').trim());

const MORE_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>';

// 一行末尾的「⋯」：不常用的操作收进下拉，一行只留一个入口，不再叠一排小图标。
export function renderRowMenu(items, label = '更多操作') {
    const list = items.filter(Boolean).join('');
    if (!list) return '';
    return `<details class="igs-add-menu igs-row-menu"><summary class="igs-btn-mgr-icon" title="${esc(label)}" aria-label="${esc(label)}">${MORE_SVG}</summary>`
        + `<div class="igs-add-menu-list" role="menu">${list}</div></details>`;
}

// 下拉默认贴着按钮右缘往左、往下开。靠左的 ⋯ 左边放不下就改往右开；靠近滚动区底部往上开。
// 两边都放不下就限高，菜单内滚动。
export function placeRowMenu(details, win = globalThis) {
    // 情绪列表外框为了圆角设了 overflow:hidden，菜单开着时放开，否则下拉被裁、只剩一截。
    const clipper = details && typeof details.closest === 'function' ? details.closest('.igs-btn-mgr-list') : null;
    if (clipper) clipper.classList.toggle('is-menu-open', details.open === true);
    if (details && details.classList) {
        details.classList.remove('is-up');
        details.classList.remove('is-flip-x');
    }
    if (!details || !details.open || typeof details.querySelector !== 'function') return;
    const list = details.querySelector('.igs-add-menu-list');
    if (!list || typeof list.getBoundingClientRect !== 'function') return;
    if (list.style) list.style.maxHeight = '';
    const getStyle = win && typeof win.getComputedStyle === 'function' ? (el) => win.getComputedStyle(el) : null;
    let top = 0;
    let bottom = Number(win && win.innerHeight) || 0;
    let left = 0;
    let right = Number(win && win.innerWidth) || 0;
    // 只往上查到设置正文滚动区为止：再往外都是固定的遮罩与面板，逐层取样式只会白白强制排版。
    const stop = typeof details.closest === 'function' ? details.closest('.igs-settings-body') : null;
    for (let el = details.parentElement; el && getStyle; el = el === stop ? null : el.parentElement) {
        const style = getStyle(el) || {};
        const box = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
        if (!box) continue;
        if (/(auto|scroll|hidden)/.test(String(style.overflowY || ''))) {
            top = Math.max(top, box.top);
            bottom = bottom ? Math.min(bottom, box.bottom) : box.bottom;
        }
        if (/(auto|scroll|hidden)/.test(`${style.overflowX || ''}${style.overflow || ''}`)) {
            left = Math.max(left, box.left);
            right = right ? Math.min(right, box.right) : box.right;
        }
    }
    const anchor = details.getBoundingClientRect();
    const menuBox = list.getBoundingClientRect();
    const gap = 8;
    const width = Math.max(Number(list.scrollWidth) || 0, Number(menuBox.width) || 0);
    const anchorLeft = Number(anchor.left);
    const anchorRight = Number(anchor.right);
    if (width && right && Number.isFinite(anchorLeft) && Number.isFinite(anchorRight)) {
        const roomLeft = anchorRight - left;
        const roomRight = right - anchorLeft;
        if (width + gap > roomLeft && roomRight > roomLeft) details.classList.add('is-flip-x');
    }
    if (!bottom) return;
    const need = list.scrollHeight || menuBox.height;
    const below = bottom - anchor.bottom - gap;
    const above = anchor.top - top - gap;
    if (need <= below) return;
    const up = above > below;
    if (up) details.classList.add('is-up');
    const room = Math.floor(up ? above : below);
    if (need > room && room > 0 && list.style) list.style.maxHeight = `${room}px`;
}

// 词写好了、图还没出的格子：已有空槽的出图失败，或者停下时还没轮到、没建槽的。
// 用户删掉的格子注记可能还在，但它不是「已停止」，不算进来。
export function pendingExpressionCaptions(notes, slots) {
    const own = slots && typeof slots === 'object' ? slots : {};
    return Object.entries(notes && typeof notes === 'object' ? notes : {})
        .filter(([mood, note]) => note && note.caption && mood !== '默认' && !String(own[mood] || '').trim()
            && (Object.prototype.hasOwnProperty.call(own, mood) || note.error === '已停止'))
        .map(([mood, note]) => ({ mood, caption: note.caption, ...promptProvenance(note), ...characterPromptRecovery(note) }));
}

export const menuItem = (action, label, extra = '') => `<button type="button" class="igs-add-menu-item${extra}" data-action="${action}" role="menuitem">${esc(label)}</button>`;

const svg12 = (body) => `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const SLOT_ICONS = {
    download: svg12('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>'),
    upload: svg12('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>'),
    retry: svg12('<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>'),
    rename: svg12('<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>'),
    outfit: svg12('<path d="M12 6a2 2 0 1 1 2-2"/><path d="M12 6v2L2.5 15.5A1.5 1.5 0 0 0 3.4 18h17.2a1.5 1.5 0 0 0 .9-2.5L12 8"/>'),
    mood: svg12('<circle cx="11" cy="12" r="8"/><path d="M7.5 14.5a4.5 4.5 0 0 0 7 0"/><line x1="8.5" y1="9.5" x2="8.51" y2="9.5"/><line x1="13.5" y1="9.5" x2="13.51" y2="9.5"/><line x1="20" y1="2" x2="20" y2="8"/><line x1="17" y1="5" x2="23" y2="5"/>'),
    variants: svg12('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2"/><path d="M19 3a3 3 0 0 0 2 5 4 4 0 0 1-4-5z"/>'),
};

// 下载 / 上传成对外露、同一套图标：没存图（外链或空格）时下载位留空占位，整列按钮才对得齐。
// pick 为 [action, title]，不给就只放下载位。
export function transferIcons(url, fileName, pick) {
    const raw = String(url || '').trim();
    const id = raw.startsWith('igs-gen:') ? raw.slice('igs-gen:'.length) : '';
    const down = id
        ? `<button type="button" class="igs-btn-mgr-icon igs-asset-transfer" data-action="gen-asset-download:${encSeg(id)}:${encSeg(fileName)}" title="下载" aria-label="下载">${SLOT_ICONS.download}</button>`
        : `<span class="igs-btn-mgr-icon igs-asset-transfer is-spacer" aria-hidden="true">${SLOT_ICONS.download}</span>`;
    const up = pick ? `<button type="button" class="igs-btn-mgr-icon igs-asset-transfer" data-action="${pick[0]}" title="${esc(pick[1])}" aria-label="${esc(pick[1])}">${SLOT_ICONS.upload}</button>` : '';
    return down + up;
}

// 差分格的重新生成：任何宽度都外露成图标，紧挨下载 / 上传，⋯ 里不再放同名项。
// list：[action, label, iconKey]，空项跳过。返回 { inline }。
export function slotActions(list) {
    const shown = list.filter(Boolean);
    return {
        inline: shown.map(([action, label, icon]) => `<button type="button" class="igs-btn-mgr-icon igs-slot-act" data-action="${action}" title="${esc(label)}" aria-label="${esc(label)}">${SLOT_ICONS[icon]}</button>`).join(''),
    };
}

const PERSON_SVG = '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="3.4"/><path d="M5.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/></svg>';

function shownUrl(url, resolveUrl) {
    const raw = String(url || '').trim();
    if (!raw || typeof resolveUrl !== 'function') return raw;
    try { return String(resolveUrl(raw) || ''); } catch (error) { return ''; }
}

// note：点开大图时底部的说明（淡色借图要说清楚这不是这一格自己的图）。
export function thumb(url, alt, extraClass = '', resolveUrl, note = '') {
    const value = shownUrl(url, resolveUrl);
    if (isImageUrl(value)) {
        return `<img loading="lazy" decoding="async" class="igs-outfit-thumb${extraClass}" src="${esc(value)}" alt="${esc(alt)}" data-action="sprite-preview"${note ? ` data-preview-note="${esc(note)}"` : ''} onerror="this.classList.add('igs-sprite-thumb-broken')">`;
    }
    return `<span class="igs-outfit-thumb igs-outfit-thumb-empty${extraClass}" aria-hidden="true">${value ? '生成' : PERSON_SVG}</span>`;
}

// 表情批量删除：多选时每格变成勾选按钮，不开菜单、不弹大图。o 为空表示角色原装。
export function moodPickRow(c, o, mood, url, picked, resolveUrl) {
    const value = shownUrl(url, resolveUrl);
    const img = isImageUrl(value)
        ? `<img loading="lazy" decoding="async" class="igs-outfit-thumb" src="${esc(value)}" alt="" onerror="this.classList.add('igs-sprite-thumb-broken')">`
        : '<span class="igs-outfit-thumb igs-outfit-thumb-empty" aria-hidden="true"></span>';
    return `<button type="button" class="igs-outfit-slot is-selectable${picked ? ' is-picked' : ''}" data-action="mood-pick:${c}:${o}:${encSeg(mood)}" aria-pressed="${picked}">`
        + `${img}<span class="igs-btn-mgr-label">${esc(mood)}</span><span class="igs-asset-tile-check" aria-hidden="true"></span></button>`;
}

export function moodSelectBar(picking, total) {
    return `<div class="igs-asset-select-bar"><span>已选 ${picking.size} 项</span>`
        + `<button type="button" class="igs-settings-action" data-action="mood-pick-all">${picking.size === total ? '全不选' : '全选'}</button>`
        + `<button type="button" class="igs-settings-action is-danger" data-action="mood-delete-picked"${picking.size ? '' : ' disabled'}>删除选中</button>`
        + `<button type="button" class="igs-settings-action" data-action="mood-select-done">完成</button></div>`;
}

// 当前多选是否落在这个角色 / 这套服装上；是则返回已选集合。
export function moodPicking(moodSelect, charName, outfitName = '') {
    return moodSelect && moodSelect.char === charName && moodSelect.outfit === outfitName && moodSelect.names instanceof Set ? moodSelect.names : null;
}

// 缺格预览与统一衣装解析同源，不把旧原装图当作新默认。
function previewOf(sceneAssets, charName, mood, outfit) {
    const hit = resolveSpriteAsset(charName, mood, { sceneAssets }, outfit);
    // 缺格使用的现有图片不算作本格专属图片。
    if (hit.source === 'user-outfit' && hit.slot !== '默认') return { url: hit.url, label: `借用「${hit.slot}」`, kind: 'borrow', slot: hit.slot };
    if (hit.url) return { url: hit.url, label: `改用现有立绘「${hit.slot || mood}」`, kind: 'base', slot: hit.slot || mood };
    return { url: '', label: '无图可显示', kind: 'none', slot: '' };
}

// 借来的图多半和本格情绪接近（回退链按同方向找），不写明就会被当成本格自己的图。
function ghostNote(mood, preview, status) {
    if (!preview.url) return '';
    const lead = preview.kind === 'borrow'
        ? `「${mood}」尚无专属图片，此处显示的是阅读器暂时借用的「${preview.slot}」。`
        : `「${mood}」尚无专属图片，此处显示的是阅读器暂时改用的现有立绘「${preview.slot}」。`;
    return status ? `${lead}\n${status.text}` : lead;
}

// 表情差分没画出来的格子：注记里记着原因或写好的词，直接写在格子上，不再只剩一张淡色借图。
export function expressionSlotStatus(note) {
    if (!note || typeof note !== 'object') return null;
    const error = String(note.error || '').trim();
    if (error && error !== '已停止') return { text: `未能生成：${error}`, failed: true };
    if (note.caption || error === '已停止') return { text: '提示词已写好，尚未出图', failed: false };
    return null;
}

// 有原因时分两行：上行原因、下行借谁，各自省略，窄屏上「借用」那行也不会被原因挤掉。
function fallbackHint(preview, status) {
    if (!status) return `<span class="igs-outfit-hint">${esc(preview.label)}</span>`;
    return `<span class="igs-outfit-hint is-stacked" title="${esc(`${status.text} · ${preview.label}`)}">`
        + `<span class="igs-outfit-status">${esc(status.text)}</span><span>${esc(preview.label)}</span></span>`;
}

function chipList(items, removeAction, addAction, emptyText, addTitle) {
    const tags = items.map((item) => (
        `<span class="igs-mood-word-tag">${esc(item)}<button type="button" class="igs-mood-word-del" data-action="${removeAction}:${encSeg(item)}" title="删除">×</button></span>`
    )).join('');
    return `<div class="igs-mood-word-list">${tags || (emptyText ? `<span class="igs-outfit-muted">${esc(emptyText)}</span>` : '')}<button type="button" class="igs-btn-mgr-icon" data-action="${addAction}" title="${esc(addTitle)}">+</button></div>`;
}

// 衣柜提示词在「规则」页。这里只选用哪一条。「裸体」是内置项，不进服装库，选中后生图按这个角色写裸体。
function wardrobeChoices(charName, outfitName, entry, wardrobe) {
    const names = Object.keys(plain(wardrobe)).filter((item) => !isBuiltinNudeOutfit(item));
    const selected = typeof entry.wardrobe === 'string' ? entry.wardrobe.trim() : '';
    const nude = isBuiltinNudeOutfit(selected);
    const choice = (value, label) => `<option value="${esc(value)}"${(value ? value === selected : !selected) ? ' selected' : ''}>${esc(label)}</option>`;
    const options = [choice('', '同名服装'), choice(BUILTIN_NUDE_OUTFIT, BUILTIN_NUDE_OUTFIT)]
        .concat(names.map((item) => choice(item, item)));
    if (selected && !nude && !names.includes(selected)) options.push(choice(selected, selected));
    const edit = nude ? '' : `<button type="button" class="igs-outfit-tab igs-outfit-tab-add igs-outfit-wardrobe-edit" data-action="scene-outfit-dna:${encSeg(charName)}:${encSeg(outfitName)}">编辑服装描述</button>`
        + `<button type="button" class="igs-outfit-tab igs-outfit-tab-add igs-outfit-wardrobe-edit" data-action="scene-outfit-half-dna:${encSeg(charName)}:${encSeg(outfitName)}" title="从完整服装描述删减画外部分，留空时下次生成立绘自动补齐">半身装描述</button>`;
    return `<select class="igs-asset-move igs-wardrobe-pick" aria-label="使用衣柜" data-outfit-wardrobe-char="${esc(charName)}" data-outfit-wardrobe="${esc(outfitName)}">${options.join('')}</select>${edit}`;
}

// 变身形态（性转 / 成长）：这套的生图词替换 DNA 的身份与外观，性别盖过 DNA；切入切出时播变身转场。
const FORM_CHOICES = [['', '不是变身'], ['keep', '变身·性别不变'], ['female', '变身·女'], ['male', '变身·男']];
function formChoices(charName, outfitName, entry) {
    const form = entry.form && typeof entry.form === 'object' ? entry.form : null;
    const selected = form ? (form.gender || 'keep') : '';
    const options = FORM_CHOICES.map(([value, label]) => `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`);
    const attrs = (fieldName) => `data-outfit-form-char="${esc(charName)}" data-outfit-form="${esc(outfitName)}" data-outfit-form-field="${fieldName}"`;
    const age = FORM_AGE_CHOICES.map(([value, label]) => `<option value="${esc(value)}"${value === ((form && form.age) || '') ? ' selected' : ''}>${esc(label)}</option>`);
    return `<select class="igs-asset-move igs-wardrobe-pick" aria-label="变身性别" ${attrs('gender')}>${options.join('')}</select>`
        + `<select class="igs-asset-move igs-wardrobe-pick" aria-label="变身年龄" ${attrs('age')}>${age.join('')}</select>`
        + `<input class="igs-scene-url-input" aria-label="其他变化" ${attrs('note')} value="${esc((form && form.note) || '')}" placeholder="其他变化，如兽耳化">`;
}
const FORM_AGE_CHOICES = [['', '年龄不变'], ['child', '幼'], ['teen', '少年'], ['adult', '成年'], ['elder', '年长']];

// 服装标签上的变身徽章：性转 / 年龄 / 其他变化，可同时出现。
function formBadges(entry) {
    if (!entry || !entry.form || typeof entry.form !== 'object') return '';
    const form = entry.form;
    const ages = Object.fromEntries(FORM_AGE_CHOICES);
    return [
        form.gender === 'male' || form.gender === 'female' ? ['sex', '⚧', `性转·${form.gender === 'male' ? '男' : '女'}`] : null,
        form.age ? ['age', '⏳', `年龄·${ages[form.age]}`] : null,
        form.note ? ['other', '✦', `变身·${form.note}`] : null,
        !form.gender && !form.age && !form.note ? ['other', '✦', '变身'] : null,
    ].filter(Boolean).map(([kind, icon, title]) => `<span class="igs-form-badge is-${kind}" title="${esc(title)}">${icon}</span>`).join('');
}

function renderOutfitPanel(charName, name, entry, baseMoods, sceneAssets, icons, expressionNotes, resolveUrl, isOpen, picking = null) {
    const c = encSeg(charName);
    const o = encSeg(name);
    const moods = { ...plain(entry.moods), ...(!isBuiltinNudeOutfit(entry.wardrobe) && entry.base ? { 默认: entry.base } : {}) };
    const words = Array.isArray(entry.words) ? entry.words : [];
    const scenes = Array.isArray(entry.scenes) ? entry.scenes : [];
    const note = typeof entry.note === 'string' ? entry.note : '';
    const avatar = typeof entry.avatar === 'string' ? entry.avatar : '';
    const notes = expressionNotes && typeof expressionNotes === 'object' ? expressionNotes[`${charName}\u0001${name}`] : null;
    const metaKey = `outfit-meta:${charName}\u0001${name}`;
    const metaOpen = isOpen(metaKey);
    const meta = !metaOpen ? '' : `<div class="igs-outfit-meta-body"><div class="igs-outfit-meta-row"><span class="igs-outfit-meta-label">衣柜</span>${wardrobeChoices(charName, name, entry, sceneAssets.wardrobe)}</div>`
        + `<div class="igs-outfit-meta-row"><span class="igs-outfit-meta-label">变身形态</span>${formChoices(charName, name, entry)}</div>`
        + `<div class="igs-outfit-meta-row"><span class="igs-outfit-meta-label">说明</span><input class="igs-scene-url-input" data-scene-outfit-note-char="${esc(charName)}" data-scene-outfit-note="${esc(name)}" value="${esc(note)}" placeholder="什么情形穿这套"></div>`
        + `<div class="igs-outfit-meta-row"><span class="igs-outfit-meta-label">别名</span>${chipList(words, `scene-remove-outfit-word:${c}:${o}`, `scene-add-outfit-word:${c}:${o}`, '', '添加别名：正文或表格里出现这个词，就按这套服装显示')}</div>`
        + `<div class="igs-outfit-meta-row"><span class="igs-outfit-meta-label">适用场景</span>${chipList(scenes, `scene-remove-outfit-scene:${c}:${o}`, `scene-add-outfit-scene:${c}:${o}`, '不限', '添加适用场景（换到其他场景时，继承来的这套服装自动失效）')}</div>`
        + `<div class="igs-outfit-meta-row"><span class="igs-outfit-meta-label">状态栏头像</span>${thumb(avatar, `${name}头像`, ' igs-outfit-avatar', resolveUrl)}`
        + `<input class="igs-scene-url-input" data-scene-outfit-avatar-char="${esc(charName)}" data-scene-outfit-avatar="${esc(name)}" value="${esc(avatar)}" placeholder="留空沿用角色头像">`
        + (avatar ? `<button type="button" class="igs-btn-mgr-icon" data-action="scene-clear-outfit-avatar:${c}:${o}" title="清除服装头像">${icons.trash}</button>` : '')
        + `</div></div>`;
    if (picking) {
        const list = Object.entries(moods).map(([mood, url]) => moodPickRow(c, o, mood, url, picking.has(mood), resolveUrl)).join('');
        return `<div class="igs-outfit-panel" data-outfit-panel="${esc(name)}">${moodSelectBar(picking, Object.keys(moods).length)}<div class="igs-btn-mgr-list igs-outfit-slots">${list || '<div class="igs-scene-empty">暂无表情立绘</div>'}</div></div>`;
    }
    const ownRows = Object.entries(moods).map(([mood, url]) => {
        const filled = Boolean(String(url || '').trim());
        const preview = filled ? null : previewOf(sceneAssets, charName, mood, name);
        const note = notes && notes[mood];
        const raw = String(url || '').trim();
        const imageId = raw.startsWith('igs-gen:') ? raw.slice('igs-gen:'.length) : '';
        const canPrompt = Boolean(imageId) || Boolean(note && (note.caption || note.positive || note.negative));
        const acts = slotActions([
            [`outfit-expression-retry:${c}:${o}:${encSeg(mood)}`, filled ? '重新生成' : '生成立绘', 'retry'],
        ]);
        const slotMenu = acts.inline + transferIcons(raw, `${charName}-${name}-${mood}-立绘.png`, [`scene-pick-outfit-mood:${c}:${o}:${encSeg(mood)}`, `上传${mood}立绘`]) + renderRowMenu([
            canPrompt ? menuItem(`outfit-expression-prompt:${c}:${o}:${encSeg(mood)}`, '提示词') : '',
            imageId && (mood === '默认' || mood === '平和') ? menuItem(`outfit-face-box:${c}:${o}:${encSeg(mood)}`, '调整脸部位置') : '',
            menuItem(`outfit-mood-url-ask:${c}:${o}:${encSeg(mood)}`, raw && !imageId ? '修改网址' : '填写网址'),
            mood === '默认' ? '' : menuItem(`scene-rename-outfit-mood:${c}:${o}:${encSeg(mood)}`, '重命名'),
            menuItem(`scene-remove-outfit-mood:${c}:${o}:${encSeg(mood)}`, '删除', ' is-danger'),
        ], `「${mood}」的操作`);
        const status = filled ? null : expressionSlotStatus(note);
        // 行内不放地址框：网址从 ⋯ 的「填写网址 / 修改网址」弹窗填写。
        return `<div class="igs-outfit-slot${filled ? '' : ' is-fallback'}${status && status.failed ? ' is-failed' : ''}" data-outfit-slot="${esc(mood)}">`
            + (filled ? thumb(url, mood, '', resolveUrl) : thumb(preview.url, mood, ' is-ghost', resolveUrl, ghostNote(mood, preview, status)))
            + `<span class="igs-btn-mgr-label">${esc(mood)}</span>`
            + (filled ? '' : fallbackHint(preview, status))
            + `<span class="igs-outfit-acts">${slotMenu}</span>`
            + `</div>`;
    }).join('');
    const missing = baseMoods.filter((mood) => mood !== OUTFIT_RESET && !Object.prototype.hasOwnProperty.call(moods, mood));
    // 缺的格子和有的排在同一个列表里，淡色显示阅读器暂时用哪张，右边一个 + 补上。
    const fallbackRows = missing.map((mood) => {
        const preview = previewOf(sceneAssets, charName, mood, name);
        const status = expressionSlotStatus(notes && notes[mood]);
        return `<div class="igs-outfit-slot is-fallback" data-outfit-fallback="${esc(mood)}">${thumb(preview.url, mood, ' is-ghost', resolveUrl, ghostNote(mood, preview, status))}`
            + `<span class="igs-btn-mgr-label">${esc(mood)}</span>${fallbackHint(preview, status)}`
            + `<span class="igs-outfit-acts"><button type="button" class="igs-btn-mgr-icon" data-action="scene-add-outfit-mood:${c}:${o}:${encSeg(mood)}" title="给这套补上「${esc(mood)}」">+</button></span></div>`;
    }).join('');
    const fillAll = missing.length > 1
        ? `<div class="igs-outfit-fill-all"><button type="button" class="igs-review-link" data-action="scene-outfit-copy-slots:${c}:${o}">补齐缺少的 ${missing.length} 项</button></div>`
        : '';
    const rows = ownRows + fallbackRows || '<div class="igs-scene-empty">暂无表情立绘</div>';
    return `<div class="igs-outfit-panel" data-outfit-panel="${esc(name)}">${meta}<div class="igs-btn-mgr-list igs-outfit-slots">${rows}</div>${fillAll}</div>`;
}

// 直接选中真实衣装，初次打开优先显示默认衣装；所有操作固定真实衣装键。
export function renderCharacterSlotTabs({ charName, baseMoods, baseListHtml, baseMenuItems = [], outfits, activeOutfit, sceneAssets, icons, expressionNotes, resolveUrl, builtinImageSource = true, isOpen = () => false, moodSelect = null, basePickHtml = '' }) {
    const map = plain(outfits);
    const names = Object.keys(map);
    const stored = readDefaultOutfit(sceneAssets, charName);
    // 默认那套在本卡隐藏时，「（默认）」标在实际顶替它的那套上。
    const selected = readVisibleDefaultOutfit(sceneAssets, charName);
    const defaultName = selected.ok ? selected.outfitName : '';
    const hidden = (name) => isOutfitHidden(sceneAssets, charName, name);
    const active = names.includes(activeOutfit) ? activeOutfit : names.includes(defaultName) ? defaultName : names[0] || '';
    const target = active;
    const c = encSeg(charName);
    const tab = (value, label, extra = '', title = '') => (
        `<button type="button" class="igs-outfit-tab${active === value ? ' is-active' : ''}" role="tab" aria-selected="${active === value ? 'true' : 'false'}" data-action="scene-outfit-tab:${c}:${encSeg(value)}"${title ? ` title="${esc(title)}"` : ''}>${label}${extra}</button>`
    );
    const tabs = names.map((name) => {
        const filled = Object.keys(outfitSpriteSlots(map[name])).length;
        if (hidden(name)) return tab(name, esc(name) + '（本卡隐藏）' + formBadges(map[name]), `<span class="igs-outfit-tab-count">${filled}</span>`, '这套服装在本卡不显示，也不列入 AI 可用服装');
        return tab(name, esc(name) + (name === defaultName ? '（默认）' : '') + formBadges(map[name]), `<span class="igs-outfit-tab-count">${filled}</span>`, `AI 写法：[igs-char:${charName}|表情|${name}|对白]`);
    }).join('');
    const o = encSeg(target);
    const metaKey = `outfit-meta:${charName}\u0001${target}`;
    // 已有衣装的全部图槽动作都携带真实衣装键。
    const exprAction = target ? `outfit-expression-set:${c}:${o}` : `char-expression-set:${c}`;
    const notesMap = plain(expressionNotes);
    const pending = target
        ? pendingExpressionCaptions(notesMap[`${charName}\u0001${target}`], plain(map[target]?.moods))
        : pendingExpressionCaptions(notesMap[charName], plain(sceneAssets?.characters?.[charName]));
    const resumeAction = target ? `outfit-expression-resume:${c}:${o}` : `char-expression-resume:${c}`;
    const slots = target ? outfitSpriteSlots(map[target]) : plain(sceneAssets?.characters?.[charName]);
    const hasSprite = Object.values(slots).some(value => typeof value === 'string' && value.trim());
    // 表情差分的底图：先「默认」后「平和」，必须是生成图。
    const faceMood = ['默认', '平和'].find((label) => String(slots[label] || '').trim().startsWith('igs-gen:')) || '';
    const spriteMood = Object.hasOwn(slots, '默认') ? '默认' : Object.hasOwn(slots, '平和') ? '平和' : Object.keys(slots)[0] || '平和';
    const needsViews = builtinImageSource && characterDnaNeedsViews(sceneAssets?.characterDna?.[charName]);
    const spriteAction = needsViews ? `char-generate-sprite:${c}` : target
        ? `outfit-expression-retry:${c}:${o}:${encSeg(spriteMood)}`
        : `char-generate-sprite:${c}`;
    // 已有立绘时，重画走各格的 ↻；顶栏只留首次「生成立绘」和需补齐三景别 DNA 时的入口，不和格子重复。
    const spriteButton = !hasSprite ? `<button type="button" class="igs-review-link igs-outfit-quick-btn" data-action="${spriteAction}">生成立绘</button>`
        : needsViews ? `<button type="button" class="igs-review-link igs-outfit-quick-btn" data-action="${spriteAction}" title="补齐分景别外貌设定后重画默认立绘，成功前保留原图">补齐外貌重画</button>`
        : '';
    const quickButtons = `<span class="igs-outfit-quick">`
        + spriteButton
        + (exprAction ? `<button type="button" class="igs-review-link igs-outfit-quick-btn" data-action="${exprAction}" title="按档位批量生成表情差分">+差分</button>` : '')
        + (pending.length ? `<button type="button" class="igs-review-link igs-outfit-quick-btn" data-action="${resumeAction}" title="提示词已写好，将直接出图，不重写">继续生图（${pending.length}）</button>` : '')
        + `</span>`;
    const menu = target
        ? renderRowMenu([
            target !== (stored.ok ? stored.outfitName : '') && !hidden(target) && Object.keys(outfitSpriteSlots(map[target])).length
                ? menuItem(`scene-set-default-outfit:${c}:${o}`, '设为默认') : '',
            menuItem(`ui-toggle-open:${encSeg(metaKey)}`, isOpen(metaKey) ? '收起服装设置' : '服装设置（衣柜、别名…）'),
            menuItem(`scene-hide-outfit:${c}:${o}`, hidden(target) ? '在本卡恢复显示' : '在本卡隐藏这套'),
            faceMood ? menuItem(`outfit-face-box:${c}:${o}:${encSeg(faceMood)}`, '调整脸部位置') : '',
            Object.keys(plain(map[target]?.moods)).length || map[target]?.base ? menuItem(`mood-select:${c}:${o}`, '批量删除表情') : '',
            menuItem(`scene-rename-outfit:${c}:${o}`, '重命名这套'),
            menuItem(`scene-remove-outfit:${c}:${o}`, '删除这套', ' is-danger'),
        ], `「${target}」的操作`)
        : renderRowMenu([...baseMenuItems, faceMood ? menuItem(`char-face-box:${c}:${encSeg(faceMood)}`, '调整脸部位置') : '',
            baseMoods.length ? menuItem(`mood-select:${c}:`, '批量删除表情') : ''], '角色立绘的操作');
    const bar = `<div class="igs-outfit-tabs" role="tablist" data-outfit-tabs="${esc(charName)}">${tabs}`
        + `<button type="button" class="igs-outfit-tab igs-outfit-tab-add" data-action="scene-add-outfit:${c}" title="添加服装">+服装</button>`
        + `<button type="button" class="igs-outfit-tab igs-outfit-tab-add igs-outfit-tab-mood" data-action="${target ? `scene-add-outfit-mood:${c}:${o}` : `scene-add-mood:${c}`}">+情绪</button>`
        + `${quickButtons}${menu}</div>`;
    const panel = target
        ? renderOutfitPanel(charName, target, plain(map[target]), baseMoods, sceneAssets, icons, expressionNotes, resolveUrl, isOpen, moodPicking(moodSelect, charName, target))
        : (basePickHtml || baseListHtml);
    return `<div class="igs-outfit-area" data-outfit-area="${esc(charName)}">${bar}${panel}</div>`;
}

// 规则页的衣柜提示词。focus 是从服装面板跳过来的那一条，高亮显示。
// select 是多选时已勾的名字集合（null 为不在多选）：整张卡变成勾选按钮，不开菜单、不弹大图。
export function renderWardrobe(wardrobe, { sceneAssets = {}, resolveUrl, scopeTag, scopeMenu, focus = '', lead = '', select = null } = {}) {
    const picking = select instanceof Set ? select : null;
    const tag = typeof scopeTag === 'function' ? scopeTag : () => '';
    const ownItem = typeof scopeMenu === 'function' ? scopeMenu : () => '';
    const linkedSprites = new Map();
    for (const outfits of Object.values(plain(sceneAssets.characterOutfits))) {
        for (const [outfitName, outfit] of Object.entries(plain(outfits))) {
            const linked = resolveWardrobePrompt(wardrobe, outfit, outfitName);
            if (!linked || linkedSprites.has(linked.name)) continue;
            const sprite = pickOutfitSprite(outfit, '平和', sceneAssets);
            if (sprite.ok) linkedSprites.set(linked.name, sprite.url);
        }
    }
    const entries = Object.entries(plain(wardrobe)).filter(([name]) => !isBuiltinNudeOutfit(name));
    const rows = entries.map(([name, entry]) => {
        const reference = entry && typeof entry.reference === 'string' ? entry.reference.trim() : '';
        const preview = reference || linkedSprites.get(name) || '';
        const encoded = encSeg(name);
        if (picking) {
            const on = picking.has(name);
            const url = shownUrl(preview, resolveUrl);
            const img = isImageUrl(url)
                ? `<img loading="lazy" decoding="async" class="igs-outfit-thumb" src="${esc(url)}" alt="" onerror="this.classList.add('igs-sprite-thumb-broken')">`
                : '<span class="igs-outfit-thumb igs-outfit-thumb-empty" aria-hidden="true"></span>';
            return `<button type="button" class="igs-sprite-slot igs-wardrobe-item is-selectable${on ? ' is-picked' : ''}" data-action="asset-pick:wardrobe:${encoded}" aria-pressed="${on}">`
                + `<span class="igs-btn-mgr-row igs-scene-mood-row">${img}<span class="igs-btn-mgr-label igs-wardrobe-name">${esc(name)}</span></span><span class="igs-asset-tile-check" aria-hidden="true"></span></button>`;
        }
        const nsfwBoost = Boolean(entry && entry.nsfwBoost);
        const menu = renderRowMenu([
            menuItem(`wardrobe-prompt:${encoded}`, '提示词'),
            menuItem(`wardrobe-half-prompt:${encoded}`, '半身装描述'),
            menuItem(`wardrobe-generate-prompt:${encoded}`, '生成提示词'),
            menuItem(`wardrobe-reference:${encoded}`, '生图参考'),
            `<button type="button" class="igs-add-menu-item igs-wardrobe-nsfw${nsfwBoost ? ' is-on' : ''}" data-action="wardrobe-nsfw:${encoded}" role="menuitem" aria-pressed="${nsfwBoost ? 'true' : 'false'}">${nsfwBoost ? '关闭 NSFW 加强' : 'NSFW 加强'}</button>`,
            menuItem(`wardrobe-rename:${encoded}`, '重命名'),
            ownItem('wardrobe', name),
            menuItem(`wardrobe-remove:${encoded}`, '删除', ' is-danger'),
        ], `「${name}」的操作`);
        const rowThumb = preview
            ? thumb(preview, `${name}${reference ? '参考图' : '立绘'}`, '', resolveUrl)
            : '<span class="igs-outfit-thumb igs-outfit-thumb-empty" aria-hidden="true"></span>';
        return `<div class="igs-sprite-slot igs-wardrobe-item${name === focus ? ' is-focus' : ''}" data-wardrobe-item="${esc(name)}"><div class="igs-btn-mgr-row igs-scene-mood-row">`
            + rowThumb
            + `<button type="button" class="igs-btn-mgr-label igs-wardrobe-name" data-action="wardrobe-prompt:${encoded}" title="查看和修改提示词">${esc(name)}</button>${tag('wardrobe', name)}`
            + `${menu}</div></div>`;
    }).join('');
    const body = rows
        ? `<div class="igs-btn-mgr-list igs-wardrobe-list is-tall">${rows}</div>`
        : '<div class="igs-scene-empty">暂无衣柜提示词</div>';
    const bar = picking ? `<div class="igs-asset-select-bar"><span>已选 ${picking.size} 项</span>`
        + `<button type="button" class="igs-settings-action" data-action="asset-pick-all:wardrobe">${picking.size === entries.length ? '全不选' : '全选'}</button>`
        + `<button type="button" class="igs-settings-action is-danger" data-action="asset-delete-picked:wardrobe"${picking.size ? '' : ' disabled'}>删除选中</button></div>` : '';
    return `<div class="igs-wardrobe-group">${lead ? `<div class="igs-asset-folder-bar">${lead}</div>` : ''}${bar}${body}</div>`;
}

function field(attrs, charName, value, placeholder) {
    return `<input class="igs-scene-url-input igs-mig-field" ${attrs} data-mig-char="${esc(charName)}" value="${esc(value || '')}" placeholder="${esc(placeholder)}">`;
}

export function renderMigrationRow({ character, name, words, note, stat = '', warned = false }) {
    const c = encSeg(character);
    const pick = (key) => `data-mig-field="${key}" data-mig-char="${esc(character)}"`;
    return `<div class="igs-mig-row" data-mig-row="${esc(character)}">`
        + `<div class="igs-mig-head"><span class="igs-mig-name">${esc(character)}</span><span class="igs-mig-stat${warned ? ' is-warn' : ''}">${esc(stat)}</span></div>`
        + `<div class="igs-mig-fields">`
        + `<label class="igs-mig-label"><span>服装名</span>${field(pick('name'), character, name, '如 睡衣')}</label>`
        + `<label class="igs-mig-label"><span>别名</span>${field(pick('words'), character, (Array.isArray(words) ? words : []).join('、'), '正文里怎么写，如 睡衣、家居服')}</label>`
        + `<label class="igs-mig-label"><span>说明</span>${field(pick('note'), character, note, '什么情形穿这套（可留空）')}</label>`
        + `</div>`
        + `<div class="igs-mig-foot"><span class="igs-mig-hint">提示词会从旧版默认立绘中提取，取不到则留空</span>`
        + `<button type="button" class="igs-review-link" data-action="scene-migrate-outfit-skip:${c}">不迁移</button></div>`
        + `</div>`;
}

// 原装迁移清单：点功能键先出这块，逐行确认服装名、别名、说明，再一次性搬。
export function renderMigrateOutfitPanel(rows, { skipped = [], busy = false } = {}) {
    const list = Array.isArray(rows) ? rows : [];
    const drop = Array.isArray(skipped) ? skipped : [];
    if (!list.length) {
        const why = drop.length
            ? `<div class="igs-mig-list">${drop.map((item) => `<div class="igs-mig-skip">${esc(item.character)}：${esc(item.reason)}</div>`).join('')}</div>`
            : '<div class="igs-scene-empty">没有可迁移的旧版默认立绘</div>';
        return `<section class="igs-review-card is-empty" data-migrate-outfit-panel="1"><div class="igs-review-card-head"><span class="igs-review-card-title">默认立绘迁移</span>`
            + `<button type="button" class="igs-review-link" data-action="scene-migrate-outfit-cancel">关闭</button></div>${why}</section>`;
    }
    const body = `<div class="igs-mig-list">${list.map(renderMigrationRow).join('')}</div>`
        + (drop.length ? `<div class="igs-mig-skip-head">已跳过</div><div class="igs-mig-list">${drop.map((item) => `<div class="igs-mig-skip">${esc(item.character)}：${esc(item.reason)}</div>`).join('')}</div>` : '');
    return renderReviewCard({
        key: 'migrate-outfit',
        title: '默认立绘迁移',
        count: list.length,
        hint: '把旧版默认立绘转为正式服装：默认立绘与各表情图都会保留，位置和头部标定也会一起迁移。未指定过新默认时自动关联这套服装，保存失败会保留原数据。',
        clearAction: 'scene-migrate-outfit-cancel',
        headerAction: `<button type="button" class="igs-review-link is-primary" data-action="scene-migrate-outfit-apply"${busy ? ' disabled' : ''}>${busy ? '迁移中…' : `迁移 ${list.length} 个`}</button>`,
        body,
    });
}

// 清单仍显示在角色立绘区顶部；入口只存在于各角色行菜单。
export function renderMigrateEntry(rows) {
    if (Array.isArray(rows)) return renderMigrateOutfitPanel(rows);
    return '';
}

// 待确认页的一块：标题、数量、一句说明、清空，下面是条目。三块（服装词 / 情绪词 / 刚生成的图）长得一样。
export function renderReviewCard({ key, title, count = 0, hint = '', clearAction = '', headerAction = '', body = '', empty = '' }) {
    const badge = count ? `<span class="igs-review-card-count">${count}</span>` : '';
    const clear = count && clearAction ? `<button type="button" class="igs-review-clear" data-action="${clearAction}">清空</button>` : '';
    const idle = !count && !body;
    return `<section class="igs-review-card${idle ? ' is-empty' : ''}" data-review-card="${esc(key)}">`
        + `<div class="igs-review-card-head"><span class="igs-review-card-title">${esc(title)}</span>${badge}${headerAction}${clear}${idle ? `<span class="igs-review-card-empty">${esc(empty)}</span>` : ''}</div>`
        + (hint && !idle ? `<div class="igs-review-card-hint">${esc(hint)}</div>` : '')
        + (idle ? '' : body) + `</section>`;
}

// 待确认服装词：AI 写了、但该角色没登记的服装名。下拉归入已有服装当服装词，或直接新建为服装。
export function renderOutfitReviewList(items, characterOutfits, characters) {
    const list = Array.isArray(items) ? items : [];
    const chars = plain(characters);
    const outfitMap = plain(characterOutfits);
    const rows = list.map(({ character, word }) => {
        const c = encSeg(character);
        const w = encSeg(word);
        const known = Object.prototype.hasOwnProperty.call(chars, character);
        const outfits = known ? Object.keys(plain(outfitMap[character])) : [];
        const assign = outfits.length
            ? `<select class="igs-asset-move igs-review-select" data-outfit-review-char="${esc(character)}" data-outfit-review-word="${esc(word)}" aria-label="把「${esc(word)}」归入已有服装"><option value="">归入…</option>`
                + outfits.map((name) => `<option value="${esc(name)}">${esc(name)}</option>`).join('') + '</select>'
            : '';
        const actions = known
            ? `${assign}<button type="button" class="igs-review-link is-primary" data-action="outfit-review-create:${c}:${w}" title="新建为「${esc(character)}」的服装">新建</button>`
            : '<span class="igs-review-card-note">角色未登记立绘</span>';
        return `<div class="igs-review-item"><span class="igs-mood-review-chip"><b>${esc(word)}</b><span class="igs-review-who">${esc(character)}</span></span>`
            + `<span class="igs-review-actions">${actions}<button type="button" class="igs-review-link" data-action="outfit-review-dismiss:${c}:${w}">忽略</button></span></div>`;
    }).join('');
    return renderReviewCard({
        key: 'outfit',
        title: '服装词',
        count: list.length,
        hint: 'AI 写出、尚未在该角色名下登记的服装词。归入已有服装后，之后即可识别。',
        clearAction: 'outfit-review-clear',
        body: rows ? `<div class="igs-review-list">${rows}</div>` : '',
        empty: '没有待确认的服装词',
    });
}

export const OUTFIT_SETTINGS_STYLE_TEXT = `
.igs-outfit-area{margin-top:8px;min-width:0}
.igs-char-card{padding:6px 4px}
.igs-char-card.is-open{padding-bottom:12px}
.igs-char-body{margin-top:6px}
.igs-folder-pick{position:relative;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:28px;height:28px;border-radius:var(--igs-settings-radius-small);color:var(--igs-settings-ink-4);cursor:pointer}
.igs-folder-pick.is-set{color:var(--igs-settings-ink-2)}
.igs-folder-pick:hover,.igs-folder-pick:focus-within{background:var(--igs-settings-highlight);color:var(--igs-settings-ink)}
.igs-folder-pick-select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;font-size:16px}
.igs-char-body .igs-outfit-area{margin-top:0}
.igs-char-card .igs-btn-mgr-list{padding:0;background:transparent;border-radius:0}
.igs-char-head{display:flex;align-items:center;gap:6px;min-width:0;min-height:36px}
.igs-char-avatar{display:inline-flex;flex-shrink:0;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer}
.igs-char-avatar .igs-status-avatar-thumb{width:32px;height:32px;cursor:pointer}
.igs-char-avatar:hover .igs-status-avatar-thumb,.igs-char-avatar:focus-visible .igs-status-avatar-thumb{outline:2px solid var(--igs-settings-line-strong);outline-offset:1px}
.igs-char-avatar:focus-visible{outline:none}
.igs-char-head .igs-asset-move{flex:0 0 96px;width:96px}
.igs-char-info-row>.igs-asset-move{flex:1;width:auto}
@media (max-width:420px){.igs-char-head .igs-asset-move{flex-basis:80px;width:80px}}
.igs-char-title{display:flex;align-items:baseline;gap:8px;flex:1 1 120px;min-width:0;padding:4px 0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.igs-char-title:focus-visible{outline:2px solid var(--igs-settings-line-strong);outline-offset:2px;border-radius:var(--igs-settings-radius-small)}
.igs-char-name{flex-shrink:0;font-size:14px;font-weight:600;color:var(--igs-settings-ink)}
.igs-char-user-tag{flex-shrink:0;padding:0 5px;border:1px solid var(--igs-settings-line-strong);border-radius:var(--igs-settings-radius-small);font-size:10px;line-height:15px;color:var(--igs-settings-ink-3)}
.igs-char-aliases{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--igs-settings-ink-4)}
.igs-char-info-row{display:flex;align-items:center;gap:8px;min-width:0}
.igs-char-info-row.is-block{flex-direction:column;align-items:stretch;gap:6px;padding-top:6px;border-top:1px solid var(--igs-settings-line)}
.igs-char-info-row>.igs-mood-word-list,.igs-char-info-value{flex:1;min-width:0}
.igs-char-info-value{display:flex;align-items:center;gap:6px}
.igs-char-name-color-row input[type="color"]{width:42px;height:30px;padding:2px;border:0;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-field);cursor:pointer}
.igs-char-name-color-row input[type="color"]::-webkit-color-swatch-wrapper{padding:0}
.igs-char-name-color-row input[type="color"]::-webkit-color-swatch{border:0;border-radius:var(--igs-settings-radius-small)}
.igs-char-name-color-row .igs-char-name-color-auto{font-size:11px;color:var(--igs-settings-ink-4)}
.igs-char-info-label{flex:0 0 72px;font-size:12px;color:var(--igs-settings-ink-3)}
.igs-char-info-row.igs-char-height-row{margin-bottom:6px}
.igs-char-info-row.igs-char-height-row>.igs-asset-move{flex:0 0 76px;width:76px;cursor:text}
.igs-char-height-hint{flex:1;min-width:0;font-size:12px;line-height:1.4;color:var(--igs-settings-ink-3)}
.igs-char-info-row.is-block>.igs-char-info-label{flex:none}
.igs-char-voice-row,.igs-char-tts{display:flex;flex-direction:column;gap:14px;min-width:0}
.igs-char-voice-group{display:flex;flex-direction:column;gap:6px;min-width:0}
.igs-char-voice-title{font-size:12px;font-weight:600;color:var(--igs-settings-ink-2)}
.igs-char-voice-main{display:flex;align-items:center;gap:8px;min-width:0}
.igs-char-voice-main>.igs-asset-move{flex:1;min-width:0;width:auto}
.igs-char-voice-main>.igs-settings-inline-action{flex:0 0 auto;width:auto;height:28px}
.igs-char-voice-tunes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.igs-char-voice-tune{display:flex;flex-direction:column;gap:3px;min-width:0}
.igs-char-voice-tune>.igs-asset-move{width:100%;min-width:0}
.igs-char-voice-sub{font-size:11px;color:var(--igs-settings-ink-4)}
.igs-char-info .igs-dna-fields{margin-top:0}
.igs-settings-section-actions{display:flex;align-items:center;gap:2px}
.igs-btn-mgr-icon.igs-char-dna-btn.is-on{color:var(--igs-settings-ink-2)}
.igs-char-dna-btn.is-open{background:var(--igs-settings-highlight);color:var(--igs-settings-ink)}
span.igs-char-dna-btn{display:inline-flex;color:var(--igs-settings-ink-3)}
.igs-char-dna-panel{display:flex;flex-direction:column;gap:8px;min-width:0;margin-top:8px;padding:8px 10px 10px;border:1px solid var(--igs-settings-line);border-radius:var(--igs-settings-radius-control)}
.igs-char-dna-panel-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;font-size:12px;font-weight:600;color:var(--igs-settings-ink-2)}
.igs-dna-input{padding:8px 10px;line-height:1.6}
.igs-char-dna-panel .igs-dna-fields{margin-top:0}
.igs-char-dna-panel .igs-dna-input{height:60px;min-height:60px}
.igs-char-setup-tabs{display:flex;flex-wrap:nowrap;margin:0}
.igs-char-setup-tabs>.igs-outfit-tab{flex:1 1 0;min-width:0;justify-content:center;padding:0 6px}
.igs-char-setup-page{display:flex;flex-direction:column;gap:8px;min-width:0}
.igs-char-setup-page>.igs-char-info-row.is-block{padding-top:0;border-top:0}
.igs-dna-fields>.igs-char-setup-tabs{grid-column:1/-1}
.igs-dna-fields>.igs-char-setup-tabs{margin-top:4px}
.igs-outfit-area{min-width:0;font-size:12px;line-height:1.5;-webkit-text-size-adjust:100%;text-size-adjust:100%}
.igs-outfit-tabs{display:flex;flex-wrap:wrap;align-items:center;gap:2px;padding:3px;margin:0 0 8px;background:var(--igs-settings-field);border-radius:var(--igs-settings-radius-control)}
.igs-outfit-tab{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 11px;border:0;background:transparent;color:var(--igs-settings-ink-3);border-radius:var(--igs-settings-radius-small);font:inherit;font-size:12px;white-space:nowrap;cursor:pointer;transition:background-color .14s,color .14s}
.igs-outfit-tab:hover,.igs-outfit-tab:focus-visible{background:var(--igs-settings-highlight);color:var(--igs-settings-ink);outline:none}
.igs-outfit-tab.is-active{background:var(--igs-settings-raised);color:var(--igs-settings-ink);font-weight:600}
.igs-outfit-tab-add{margin-left:auto;padding:0 9px;border:1px dashed var(--igs-settings-line-strong,rgba(128,128,128,.4));color:var(--igs-settings-ink-3);white-space:nowrap}
.igs-outfit-tab-add.igs-outfit-tab-mood{margin-left:0}
.igs-outfit-wardrobe-edit{margin-left:0;flex-shrink:0}
.igs-outfit-quick{display:inline-flex;align-items:center;gap:4px;margin-left:4px;padding-left:6px;border-left:1px solid var(--igs-settings-line)}
.igs-outfit-quick .igs-outfit-quick-btn{flex:0 0 auto;height:28px;padding:0 8px;font-size:12px;line-height:18px;white-space:nowrap}
.igs-outfit-quick .igs-outfit-quick-btn:hover,.igs-outfit-quick .igs-outfit-quick-btn:focus-visible{background:var(--igs-settings-highlight);color:var(--igs-settings-ink);outline:none}
.igs-outfit-tabs>.igs-row-menu>summary{height:28px}
/* 窄屏按内容宽度自然换行，保留页面通用的紧凑文字操作。 */
@media (max-width:640px){.igs-outfit-tab{height:28px;padding:0 7px;font-size:11px}.igs-outfit-quick{flex:0 1 auto;flex-wrap:wrap;gap:2px;margin-left:0;padding-left:0;border-left:0}.igs-outfit-quick .igs-outfit-quick-btn{padding:0 6px;font-size:11px}.igs-outfit-meta-row{flex-wrap:wrap}}
.igs-add-menu-item.is-danger{color:var(--igs-settings-danger)}
.igs-add-menu>.igs-add-menu-list{overflow-y:auto;overscroll-behavior:contain}
.igs-btn-mgr-list.is-menu-open{overflow:visible}
.igs-add-menu.is-up>.igs-add-menu-list{top:auto;bottom:calc(100% + 6px);transform-origin:bottom right}
.igs-add-menu.is-flip-x>.igs-add-menu-list{left:0;right:auto;transform-origin:top left}
.igs-add-menu.is-up.is-flip-x>.igs-add-menu-list{transform-origin:bottom left}
.igs-wardrobe-pick{flex:1;min-width:0}
.igs-wardrobe-pick>summary.igs-asset-move{display:flex;align-items:center;width:100%;gap:8px}
.igs-wardrobe-pick>summary.igs-asset-move::after{content:"";flex-shrink:0;width:6px;height:6px;margin-left:auto;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(45deg) translateY(-2px);opacity:.55}
.igs-wardrobe-pick>.igs-add-menu-list,.igs-wardrobe-pick.is-flip-x>.igs-add-menu-list{left:0;right:auto;width:100%;min-width:100%;max-width:none;transform-origin:top left}
.igs-wardrobe-pick.is-up>.igs-add-menu-list,.igs-wardrobe-pick.is-up.is-flip-x>.igs-add-menu-list{transform-origin:bottom left}
.igs-add-menu-item.is-current{color:var(--igs-settings-ink);font-weight:600}
.igs-folder-pick-item{position:relative;gap:8px}
.igs-folder-pick-where{margin-left:auto;padding-left:12px;color:var(--igs-settings-ink-4)}
.igs-outfit-tab-count{min-width:16px;padding:0 4px;border-radius:8px;background:var(--igs-settings-highlight);color:var(--igs-settings-ink-3);font-size:10px;font-weight:500;line-height:16px;text-align:center}
.igs-outfit-tab.is-active .igs-outfit-tab-count{background:var(--igs-settings-field)}
.igs-outfit-panel{display:flex;flex-direction:column;gap:6px;min-width:0}
.igs-outfit-meta-toggle.is-open{background:var(--igs-settings-highlight);color:var(--igs-settings-ink)}
.igs-outfit-hint{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--igs-settings-ink-4)}
.igs-outfit-hint.is-stacked{display:flex;flex-direction:column;justify-content:center;line-height:1.4}
.igs-outfit-hint.is-stacked>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.igs-outfit-status{color:var(--igs-settings-ink-3)}
.igs-outfit-slot.is-failed .igs-outfit-status{color:var(--igs-settings-danger)}
/* 窄屏上空格子的地址框让出位置，「借用谁」按原长显示。 */
@media (max-width:640px){.igs-outfit-slot.is-fallback>.igs-scene-url-input{flex:1 1 0;min-width:44px;margin-right:0}.igs-outfit-slot.is-fallback>.igs-outfit-hint{flex:0 1 auto}}
.igs-outfit-slot.is-fallback>.igs-btn-mgr-label{color:var(--igs-settings-ink-4)}
.igs-outfit-fill-all{display:flex;justify-content:flex-end;margin-top:2px}
.igs-outfit-meta-body{display:flex;flex-direction:column;gap:6px;margin:2px 0 6px 6px;padding:2px 0 2px 12px;border-left:1px solid var(--igs-settings-line)}
.igs-outfit-meta-row{display:flex;align-items:center;gap:8px;min-width:0}
.igs-outfit-meta-row .igs-mood-word-list{flex:1;min-width:0}
.igs-outfit-meta-label{flex:0 0 64px;font-size:12px;color:var(--igs-settings-ink-3)}
.igs-outfit-muted{font-size:11px;color:var(--igs-settings-ink-4);font-weight:400}
.igs-outfit-slot{display:flex;align-items:center;gap:8px;min-width:0;padding:4px 6px;border-bottom:1px solid var(--igs-settings-line)}
.igs-outfit-slot:last-child{border-bottom:0}
.igs-outfit-slot>.igs-btn-mgr-label{flex:0 0 64px}
.igs-outfit-slot .igs-scene-url-input{flex:0 1 160px;min-width:0;margin-right:auto}
.igs-outfit-acts{display:flex;align-items:center;gap:inherit;margin-left:auto;flex-shrink:0}
.igs-scene-mood-row .igs-scene-url-input{flex:0 1 160px}
.igs-outfit-tab-icon{color:var(--igs-settings-ink-4)}
.igs-asset-transfer.is-spacer{visibility:hidden;pointer-events:none}
.igs-outfit-slot.is-fallback>.igs-btn-mgr-label{color:var(--igs-settings-ink-3)}
.igs-outfit-fallbacks{padding:0 6px}
.igs-outfit-fallbacks .igs-outfit-slot{border-bottom:0;padding:2px 6px}
.igs-outfit-thumb{width:36px;height:36px;flex-shrink:0;object-fit:contain;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-paper);cursor:zoom-in}
.igs-outfit-thumb.is-ghost{opacity:.38;filter:grayscale(.6)}
.igs-outfit-thumb-empty{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:6px;font-size:10px;color:var(--igs-settings-ink-4);cursor:default}
.igs-outfit-avatar{width:28px;height:28px;border-radius:50%;object-fit:cover;padding:4px}
img.igs-outfit-avatar{padding:0}

.igs-outfit-badge{flex-shrink:0;font-size:11px;padding:1px 6px;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-highlight);color:var(--igs-settings-ink-3);white-space:nowrap}
.igs-outfit-badge.is-none{color:var(--igs-settings-ink-4)}
.igs-outfit-slot.is-fallback .igs-outfit-badge{margin-right:auto}
.igs-outfit-subhead{display:flex;align-items:center;gap:6px;margin:8px 0 2px;font-size:12px;color:var(--igs-settings-ink-2)}
.igs-outfit-subhead .igs-outfit-fill{margin-left:auto}
.igs-outfit-fill{height:24px;padding:0 8px;font-size:11px}
.igs-wardrobe-group{display:flex;flex-direction:column;gap:6px;min-width:0}
.igs-wardrobe-group+.igs-wardrobe-group{margin-top:4px;padding-top:12px;border-top:1px solid var(--igs-settings-line)}
.igs-wardrobe-list{padding:0;background:transparent;border-radius:0}
/* 衣柜与角色缩略图同一种竖长条卡：参考图在上、名字和 ⋯ 在下。 */
.igs-wardrobe-list.is-tall{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:10px 8px}
.igs-wardrobe-list.is-tall>.igs-wardrobe-item>.igs-btn-mgr-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:2px;height:auto;padding:0;background:transparent}
.igs-wardrobe-list.is-tall .igs-outfit-thumb{grid-column:1/-1;width:100%;height:auto;aspect-ratio:9/20;object-fit:cover;object-position:50% 8%;border-radius:var(--igs-settings-radius-control)}
.igs-wardrobe-list.is-tall .igs-outfit-thumb-empty{padding:0}
.igs-wardrobe-list.is-tall .igs-wardrobe-name{font-size:11px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.igs-wardrobe-list.is-tall>.igs-wardrobe-item>.igs-btn-mgr-row>:not(.igs-outfit-thumb):not(.igs-wardrobe-name):not(.igs-row-menu){grid-column:1/-1;justify-self:start}
.igs-wardrobe-list.is-tall .igs-wardrobe-item.is-focus .igs-outfit-thumb{outline:2px solid var(--igs-settings-accent);outline-offset:-2px}
button.igs-wardrobe-name{min-width:0;padding:0;border:0;background:transparent;text-align:left;cursor:pointer}
.igs-wardrobe-nsfw.is-on{color:var(--igs-settings-accent)}
.igs-wardrobe-item.is-focus>.igs-btn-mgr-row{background:var(--igs-settings-highlight)}
/* 多选：整张卡是勾选按钮，勾选圆点与素材缩略图同一套（igs-asset-tile-check）。 */
.igs-wardrobe-item.is-selectable{position:relative;display:block;width:100%;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.igs-wardrobe-item.is-selectable .igs-outfit-thumb{transition:opacity .12s}
.igs-wardrobe-item.is-selectable:not(.is-picked) .igs-outfit-thumb{opacity:.72}
.igs-wardrobe-list.is-tall .igs-wardrobe-item.is-picked .igs-outfit-thumb{outline:2px solid var(--igs-settings-accent);outline-offset:-2px}
.igs-wardrobe-item.is-picked .igs-asset-tile-check{background:var(--igs-settings-accent);border-color:var(--igs-settings-accent)}
.igs-wardrobe-item.is-picked .igs-asset-tile-check::after{content:"";position:absolute;left:5px;top:2px;width:4px;height:8px;border-right:2px solid #fff;border-bottom:2px solid #fff;transform:rotate(45deg)}
.igs-outfit-slot.is-selectable{position:relative;width:100%;border-left:0;border-right:0;border-top:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.igs-outfit-slot.is-selectable:not(.is-picked) .igs-outfit-thumb{opacity:.72}
.igs-outfit-slot.is-selectable .igs-asset-tile-check{top:50%;right:10px;margin-top:-9px}
.igs-outfit-slot.is-picked .igs-asset-tile-check{background:var(--igs-settings-accent);border-color:var(--igs-settings-accent)}
.igs-outfit-slot.is-picked .igs-asset-tile-check::after{content:"";position:absolute;left:5px;top:2px;width:4px;height:8px;border-right:2px solid #fff;border-bottom:2px solid #fff;transform:rotate(45deg)}
/* 标题行的「多选」与 ＋ 并排靠右，做成文字按钮。 */
.igs-source-filter-title>.igs-asset-select-toggle{margin-left:auto;height:24px;padding:0 4px;background:transparent;color:var(--igs-settings-ink-3);font-weight:400}
.igs-source-filter-title>.igs-asset-select-toggle:hover,.igs-source-filter-title>.igs-asset-select-toggle:focus-visible{background:transparent;color:var(--igs-settings-ink);outline:none}
.igs-source-filter-title>.igs-asset-select-toggle.is-on{background:transparent;color:var(--igs-settings-accent)}
.igs-source-filter-title>.igs-asset-select-toggle+.igs-title-add{margin-left:0}
.igs-asset-scope-switch{display:inline-flex;flex-shrink:0;gap:2px;padding:2px;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-field)}
.igs-scope-seg{display:inline-flex;align-items:center;height:22px;padding:0 8px;border:0;border-radius:var(--igs-settings-radius-small);background:transparent;color:var(--igs-settings-ink-4);font:inherit;font-size:11px;white-space:nowrap}
button.igs-scope-seg{cursor:pointer}
button.igs-scope-seg:hover,button.igs-scope-seg:focus-visible{color:var(--igs-settings-ink);outline:none}
.igs-scope-seg.is-on{background:var(--igs-settings-raised);color:var(--igs-settings-ink);font-weight:600}
.igs-asset-scope-note{flex-shrink:0;font-size:11px;color:var(--igs-settings-ink-4);white-space:nowrap}
.igs-asset-scope-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 10px}
.igs-asset-scope-name{flex:1;min-width:0;font-size:12px;color:var(--igs-settings-ink-2)}
.igs-asset-presets{margin:0 0 10px;border:1px solid var(--igs-settings-line);border-radius:var(--igs-settings-radius-control)}
.igs-asset-presets-summary{display:flex;align-items:center;gap:8px;min-height:34px;padding:0 12px;font-size:12px;font-weight:600;color:var(--igs-settings-ink-2);cursor:pointer;list-style:none;user-select:none}
.igs-asset-presets-summary::-webkit-details-marker{display:none}
.igs-asset-presets-summary::before{content:"";flex-shrink:0;width:5px;height:5px;border-right:1.5px solid currentColor;border-bottom:1.5px solid currentColor;transform:rotate(-45deg);opacity:.55;transition:transform .14s}
.igs-asset-presets[open]>.igs-asset-presets-summary::before{transform:rotate(45deg)}
.igs-asset-presets-body{display:flex;flex-direction:column;padding:0 12px 10px}
.igs-asset-preset-row{display:flex;align-items:center;gap:6px;min-width:0;min-height:36px;border-top:1px solid var(--igs-settings-line)}
.igs-asset-preset-row:first-child{border-top:0}
.igs-asset-preset-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:var(--igs-settings-ink)}
.igs-asset-preset-row .igs-review-link{min-width:52px;min-height:28px;padding:2px 10px;background:var(--igs-settings-field);text-align:center;color:var(--igs-settings-ink)}
.igs-asset-preset-where{flex-shrink:1;min-width:0;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--igs-settings-ink-4)}
.igs-asset-preset-apply>summary{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;list-style:none}
.igs-asset-preset-apply>summary::-webkit-details-marker{display:none}
.igs-asset-presets-empty{padding:4px 0 8px;font-size:11px;color:var(--igs-settings-ink-4)}
.igs-asset-presets-tools{display:flex;gap:8px;padding-top:8px;border-top:1px solid var(--igs-settings-line)}
.igs-asset-presets-tools>.igs-settings-action{flex:1}
.igs-asset-scope-bar+.igs-source-filter-note{margin:-4px 0 10px}
.igs-source-filter-title>.igs-title-add{margin-left:auto}
.igs-outfit-wardrobe-edit{flex-shrink:0;white-space:nowrap}
.igs-asset-filter-group{display:inline-flex;gap:2px;padding:2px;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-field)}
.igs-asset-filter{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 10px;border:0;border-radius:var(--igs-settings-radius-small);background:transparent;color:var(--igs-settings-ink-3);font:inherit;font-size:12px;cursor:pointer}
.igs-asset-filter.is-active{background:var(--igs-settings-raised);color:var(--igs-settings-ink);font-weight:600}
.igs-asset-filter:hover,.igs-asset-filter:focus-visible{color:var(--igs-settings-ink);outline:none}
.igs-asset-filter-count{font-size:10px;color:var(--igs-settings-ink-4);font-weight:400}
.igs-asset-bulk{width:28px;height:28px;color:var(--igs-settings-ink-3)}
.igs-asset-bulk:hover,.igs-asset-bulk:focus-visible{color:var(--igs-settings-ink);background:var(--igs-settings-highlight);outline:none}
.igs-add-menu-item:disabled{color:var(--igs-settings-ink-4);background:transparent;cursor:default}
.igs-review-card{display:flex;flex-direction:column;gap:8px;min-width:0;padding:12px;border:1px solid var(--igs-settings-line);border-radius:var(--igs-settings-radius-control)}
.igs-review-card+.igs-review-card{margin-top:10px}
.igs-review-card.is-empty{gap:0;padding:10px 12px}
.igs-review-card-head{display:flex;align-items:center;gap:8px;min-width:0}
.igs-review-card-title{font-size:13px;font-weight:600;color:var(--igs-settings-ink)}
.igs-review-card.is-empty .igs-review-card-title{font-weight:500;color:var(--igs-settings-ink-3)}
.igs-review-card-count{min-width:18px;padding:0 5px;box-sizing:border-box;border-radius:9px;background:var(--igs-settings-highlight);color:var(--igs-settings-ink-2);font-size:11px;line-height:18px;text-align:center}
.igs-review-card-head .igs-review-clear{margin-left:auto}
.igs-review-card-hint{margin-top:-4px;font-size:11px;line-height:1.5;color:var(--igs-settings-ink-4)}
.igs-review-card-empty{margin-left:auto;font-size:11px;color:var(--igs-settings-ink-4)}
.igs-review-card-note{font-size:11px;color:var(--igs-settings-ink-4)}
.igs-review-list{display:flex;flex-direction:column;min-width:0}
.igs-review-item{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;min-width:0;padding:7px 0;border-top:1px solid var(--igs-settings-line)}
.igs-review-item:first-child{border-top:0;padding-top:0}
.igs-review-item:last-child{padding-bottom:0}
.igs-review-who{font-size:11px;color:var(--igs-settings-ink-4)}
.igs-review-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:6px;margin-left:auto}
.igs-review-actions .igs-review-link{min-width:52px;min-height:28px;padding:2px 10px;text-align:center;background:var(--igs-settings-field)}
.igs-review-actions .igs-review-link.is-primary{color:var(--igs-settings-ink)}
.igs-gen-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;min-width:0}
.igs-gen-tile{display:flex;flex-direction:column;gap:6px;min-width:0}
.igs-gen-tile-img{display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:1/1;object-fit:contain;border-radius:var(--igs-settings-radius-small);background:var(--igs-settings-field);font-size:11px;color:var(--igs-settings-ink-4);cursor:zoom-in}
.igs-gen-tile.is-wide .igs-gen-tile-img{object-fit:cover}
.igs-gen-tile-empty{cursor:default}
.igs-gen-tile-meta{display:flex;flex-direction:column;gap:2px;min-width:0}
.igs-gen-tile-meta b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:600;color:var(--igs-settings-ink)}
.igs-gen-tile-meta span{font-size:11px;color:var(--igs-settings-ink-4)}
.igs-gen-tile-actions{display:flex;align-items:center;gap:4px}
.igs-gen-tile-actions>.igs-review-link{flex:1;min-height:28px;background:var(--igs-settings-field);text-align:center}
.igs-gen-tile-actions>.igs-review-link.is-primary{color:var(--igs-settings-ink)}
.igs-gen-page-note{flex:1;min-width:0;margin:0;font-size:11px;line-height:1.5;text-align:center;color:var(--igs-settings-ink-4)}
@media (max-width:420px){.igs-gen-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
.igs-review-select{width:auto;max-width:8em;height:28px;padding:0 6px;font-size:12px}
.igs-scene-subtab-count{margin-left:4px;padding:0 5px;border-radius:8px;background:var(--igs-settings-accent);color:#fff;font-size:10px;line-height:16px}
.igs-mig-entry{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0 2px}
.igs-mig-entry-note{font-size:12px;color:var(--igs-settings-ink-3)}
.igs-mig-list{display:flex;flex-direction:column;gap:8px;margin-top:8px}
.igs-mig-row{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border:1px solid var(--igs-settings-line);border-radius:var(--igs-settings-radius-control)}
.igs-mig-head{display:flex;align-items:baseline;gap:8px;min-width:0}
.igs-mig-name{font-size:13px;font-weight:600;color:var(--igs-settings-ink)}
.igs-mig-stat{margin-left:auto;font-size:12px;color:var(--igs-settings-ink-3);white-space:nowrap}
.igs-mig-stat.is-warn{color:var(--igs-settings-accent)}
.igs-mig-fields{display:flex;flex-direction:column;gap:6px}
.igs-mig-label{display:flex;align-items:center;gap:8px;min-width:0}
.igs-mig-label>span{flex:0 0 48px;font-size:12px;color:var(--igs-settings-ink-3)}
.igs-mig-field{flex:1;min-width:0}
.igs-mig-foot{display:flex;align-items:center;gap:8px}
.igs-mig-hint{flex:1;min-width:0;font-size:12px;line-height:1.4;color:var(--igs-settings-ink-3)}
.igs-mig-skip-head{margin-top:10px;font-size:12px;color:var(--igs-settings-ink-3)}
.igs-mig-skip{padding:4px 0;font-size:12px;line-height:1.4;color:var(--igs-settings-ink-3)}
@media (max-width:420px){.igs-mig-label{flex-direction:column;align-items:stretch;gap:2px}.igs-mig-label>span{flex:none}.igs-mig-stat{margin-left:0}}
`.trim();
