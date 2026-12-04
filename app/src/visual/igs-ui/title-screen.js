import { esc } from './reader-value-utils.js';
import { ensureStyleTag } from './reader-dom-utils.js';
import { prefersReducedMotion } from './reduced-motion.js';
import { WORLDVIEWS, normalizeWorldview, worldSkinOf } from '../../scene/worldview.js';
import { resolveAssetScope } from '../../scene/asset-scope.js';
import { applySceneAudio } from './scene-audio.js';
import { applyDialogSkinAssets, normalizeDialogSkin } from './classic-dialog-skin.js';
import { syncDialogSkinStyle } from './dialog-skin-style.js';
import { getBattleTheme } from './fx-battle-themes.js';
import { DIALOG_SKIN_CHOICES, dialogSkinLabel, getDialogSkinChoices } from './dialog-skin-catalog.js';
import { dlcBorrowSkin, dlcSkinVersion, getDlcSkin, listDlcSkins } from './dlc-skin-registry.js';
import { pickWorldviewDialogSkin, worldviewDialogSkins } from './worldview-skins.js';
import { getReferenceDialogTypography, preloadDialogFonts } from './dialog-theme-typography.js';
import { cachedCoverPalette, coverPaletteOf, inkFor } from './title-cover-color.js';
import { WX_BAR, WX_HSTROKE, WX_RUBBING, WX_SEAL_MASK_SMALL, WX_SLASH, maskOf, wxEdge } from './wuxia-ink-svg.js';
import { WUXIA_MOON } from './dialog-theme-wuxia.js';
import { MONITOR_TITLE_SCREEN_TONE } from './dialog-theme-horror-monitor.js';
import { WARD_TITLE_SCREEN_TONE } from './dialog-theme-horror-ward.js';
import { MAGIC_SPARKLE_MASK } from './dialog-theme-css-skins.js';

// 第 0 层的主界面：阅读器停在开场白第一页时先盖一层标题画面（开始 / 继续 / 世界风格 / 设置 / 生成主角立绘），
// 点开始直接过开场标题卡再演出第 0 层；世界风格页只负责保存选择。
// 画面只读快照与传入的回调，不碰存档；外观按皮肤取过场标题卡同一份主题（字体、墨色、底纱、卡片底）。
export const TITLE_SCREEN_ID = 'igs-title-screen';
export const TITLE_SKIN_ATTR = 'data-igs-title-skin';
export const TITLE_LAYOUT_ATTR = 'data-igs-ts-layout';
export const TITLE_SCREEN_STYLE_DEFAULT = 'tactical';
export const TITLE_SCREEN_STYLES = Object.freeze([
    Object.freeze(['tactical', '经典机能']),
    Object.freeze(['ginza', '时尚画报 · 浅']),
    Object.freeze(['ginza-dark', '时尚画报 · 暗']),
    Object.freeze(['032c', '先锋画刊']),
    Object.freeze(['literary', '日系文艺']),
]);
const TITLE_SCREEN_STYLE_IDS = new Set(TITLE_SCREEN_STYLES.map(([id]) => id));
export function normalizeTitleScreenStyle(value) {
    const id = String(value || '').trim();
    return TITLE_SCREEN_STYLE_IDS.has(id) ? id : TITLE_SCREEN_STYLE_DEFAULT;
}
const STYLE_ID = 'igs-title-screen-style';
const OPENING_CARD_MS = 2200;
// 水墨武侠开场：朱砂印 1.76s 起钤、2.08s 落定，再留约 1.5s 才随卡淡出，不让印没看清就跳走。
const WUXIA_OPENING_CARD_MS = 3600;

// 世界观名录旁的英文小字，没有立绘时也作背景右侧的大号描边字。
const WORLD_EN = Object.freeze({ modern: 'MODERN', ancient: 'ANCIENT', fantasy: 'FANTASY', scifi: 'SCI-FI', apocalypse: 'WASTELAND', taisho: 'TAISHO', magic: 'MAGIC', horror: 'HORROR' });

const handlersByLayer = new WeakMap();
const htmlByLayer = new WeakMap();

// 第 0 层、第一页、不是从末尾打开、设置没关时才拦。
export function shouldGateTitleScreen({ readerSettings, messageId, index, startAtEnd } = {}) {
    if (!readerSettings || readerSettings.titleScreen === false || startAtEnd === true) return false;
    if (messageId == null || messageId === '' || Number(messageId) !== 0) return false;
    return Number(index) === 0;
}

// resume：重开酒馆后的续读入口（{ label: '18 楼 · 第 74 页' }），菜单只留继续 / 最新一层 / 设置。
export function createTitleGate({ coverTurn = 0, resume = null } = {}) {
    return { view: 'menu', hasLater: resume ? true : null, pick: null, busy: false, coverTurn, resume: resume && resume.label ? { label: String(resume.label) } : null };
}

const COVER_TURN_KEY = 'igs:title-cover-turn';

// 封面轮换序号：每打开一次主界面进一格，存本机，刷新页面后接着轮。
export function nextTitleCoverTurn(storage) {
    try {
        const next = (Number(storage.getItem(COVER_TURN_KEY)) || 0) + 1;
        storage.setItem(COVER_TURN_KEY, String(next % 1000));
        return next;
    } catch (error) {
        return 0;
    }
}

function plain(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

// 标题用角色卡名（群聊用群名）；头像给背景兜底用。
export function titleCardOf(ctx) {
    const scope = resolveAssetScope(ctx);
    const characters = ctx && Array.isArray(ctx.characters) ? ctx.characters : [];
    const card = ctx && ctx.characterId != null ? characters[ctx.characterId] : null;
    const avatar = card && card.avatar ? String(card.avatar).trim() : '';
    return {
        name: scope.kind === 'global' ? '' : scope.label,
        avatarUrl: avatar && scope.kind === 'card' ? `/characters/${encodeURIComponent(avatar)}` : '',
    };
}

// 主界面按钮 → 新的界面状态，以及要阅读器去做的事：start / continue / settings / close / save / save-start / user-char / my-stats。
export function reduceTitleAction(gate, model, act, value) {
    const base = { ...(gate || createTitleGate()) };
    const pickFor = (id) => pickWorldviewDialogSkin(id, { cardSkin: model.cardSkin, globalSkin: model.globalSkin, horrorStyle: model.horrorStyle });
    switch (act) {
        case 'start':
            return { gate: base, effect: 'start' };
        case 'continue':
        case 'latest':
        case 'settings':
        case 'close':
        case 'user-char':
        case 'my-stats':
            return { gate: base, effect: act };
        case 'worldview':
            return { gate: { ...base, view: 'worldview', pick: null } };
        case 'back':
            return { gate: { ...base, view: 'menu', pick: null } };
        case 'world': {
            const id = normalizeWorldview(value);
            return { gate: { ...base, pick: { worldview: id, skin: pickFor(id) } } };
        }
        case 'skin':
            return { gate: { ...base, pick: { worldview: model.pick.worldview, skin: normalizeDialogSkin(value) } } };
        case 'confirm':
            return { gate: base, effect: 'save', pick: { ...model.pick } };
        default:
            return { gate: base };
    }
}

// 开着配乐时主界面就按所选世界观的曲包放一首；正文开演后由同一个 overlay 的配乐状态接着走。
export function playTitleBgm(overlay, snapshot) {
    const readerSettings = plain(snapshot && snapshot.readerSettings);
    const content = plain(snapshot && snapshot.content);
    return applySceneAudio(overlay, {
        master: readerSettings.audioMaster,
        bgm: readerSettings.bgm,
        ambient: { enabled: false },
        context: { location: content.sceneLocation, time: content.sceneTime, worldview: readerSettings._worldview, pageKey: 'title' },
        active: true,
    });
}

// 主界面要画的东西全在这里算好；renderTitleScreen 只拼 HTML。
// userName：酒馆当前用户名。有名字时主菜单「设置」下多一个「生成主角立绘」，开局前就能按用户设定画好主角。
// cgCovers：0 楼已有的 CG 地址，和封面一起按 gate.coverTurn 轮换。
export function buildTitleScreenModel({ snapshot, gate, card = {}, globalSkin, resolveUrl, userName = '', cgCovers = [] } = {}) {
    const readerSettings = plain(snapshot && snapshot.readerSettings);
    const content = plain(snapshot && snapshot.content);
    const sceneAssets = plain(readerSettings._sceneAssets);
    const resolve = typeof resolveUrl === 'function' ? resolveUrl : (url) => String(url || '').trim();
    const title = String(card.name || '').trim();
    const worldview = normalizeWorldview(readerSettings._worldview);
    const cardSkin = typeof sceneAssets.dialogSkin === 'string' ? sceneAssets.dialogSkin : '';
    const skin = normalizeDialogSkin(readerSettings.dialogSkin);
    const state = gate || createTitleGate();
    const pick = state.pick || { worldview, skin: cardSkin ? skin : pickWorldviewDialogSkin(worldview, { cardSkin, globalSkin, horrorStyle: sceneAssets.horrorStyle }) };
    // 主图用角色卡封面（群聊等没有封面时退到第一页场景背景）；0 楼出过 CG 时每次打开轮到下一张。
    const covers = [...new Set([String(card.avatarUrl || '') || (content.backgroundImage ? resolve(content.backgroundImage) : ''), ...cgCovers.map((url) => String(url || '').trim())].filter(Boolean))];
    const cover = covers.length ? covers[Math.abs(Math.trunc(Number(state.coverTurn) || 0)) % covers.length] : '';
    return {
        view: state.view === 'worldview' ? 'worldview' : 'menu',
        title: title || '序章',
        cover,
        worldview,
        skin,
        titleStyle: normalizeTitleScreenStyle(readerSettings.titleScreenStyle),
        hasLater: state.hasLater === true,
        busy: state.busy === true,
        newChat: state.hasLater === false,
        pick: { worldview: normalizeWorldview(pick.worldview), skin: normalizeDialogSkin(pick.skin) },
        cardSkin,
        globalSkin: String(globalSkin || ''),
        horrorStyle: sceneAssets.horrorStyle,
        userName: String(userName || '').trim(),
        resume: state.resume || null,
    };
}

function worldLabel(id) {
    const hit = WORLDVIEWS.find((item) => item.id === id);
    return hit ? hit.label : '现代';
}

function worldCode(id) {
    const index = WORLDVIEWS.findIndex((item) => item.id === id);
    return 'WV-' + String(Math.max(0, index) + 1).padStart(2, '0');
}

// 标题按显示宽度分档：中文记 1、西文记 0.55，越长字越小，最长一档允许折两行。
function titleSize(title) {
    const width = Array.from(String(title || '')).reduce((sum, ch) => sum + (ch.charCodeAt(0) < 0x250 ? 0.55 : 1), 0);
    return width <= 4 ? 'xl' : width <= 8 ? 'l' : width <= 13 ? 'm' : 's';
}

// 标题做成字标：首字放大领起、末个实字收尾，虚词缩小上提，标点缩小居中，其余字轻微起伏；英文与版本号连写成一段。具体形变由各调性 CSS 决定。
const TITLE_MINOR = /^[的了又之与和及也着过吗呢吧啊么而其乃于以の]$/;
const TITLE_PUNCT = /^[・·，、。！？!?…：:—~～「」『』《》()（）【】\-]$/;
function titleGlyphsHtml(title) {
    const parts = String(title || '').match(/[A-Za-z0-9][A-Za-z0-9'’.\-]*(?:\s+[A-Za-z0-9][A-Za-z0-9'’.\-]*)*|\s+|[\s\S]/gu) || [];
    const solid = (p) => p.trim() && !TITLE_MINOR.test(p) && !TITLE_PUNCT.test(p) && !/^[A-Za-z0-9]/.test(p);
    const last = parts.findLastIndex(solid);
    let lead = -1;
    let beat = 0;
    return parts.map((part, i) => {
        if (!part.trim()) return ' ';
        let kind;
        if (/^[A-Za-z0-9]/.test(part)) kind = 'is-latin';
        else if (TITLE_PUNCT.test(part)) kind = 'is-punct';
        else if (TITLE_MINOR.test(part)) kind = 'is-minor';
        else if (lead < 0) { lead = i; kind = 'is-lead'; }
        else if (i === last && parts.filter(solid).length > 2) kind = 'is-tail';
        else kind = beat++ === 0 ? 'is-dip' : beat % 2 ? 'is-rise' : 'is-flat';
        return `<span class="igs-ts-g ${kind}">${esc(part)}</span>`;
    }).join('');
}

// 封面地址可能是很长的 data URL：HTML 里只放占位，地址由 syncMedia 直接写到元素上。
const COVER_IMG = '<img class="igs-ts-cover-img" alt="" decoding="async">';
const PHASE_ATTR = 'data-igs-ts-phase';
const TONE_ATTR = 'data-igs-ts-tone';
const WORLD_ATTR = 'data-igs-ts-world';
// 主界面调性：先看对话框风格，没有专属调性再看世界观；DLC 皮肤按所借的内置皮肤算。
const SKIN_TONES = Object.freeze({
    'scifi-holo': 'tech', 'wasteland-rust': 'tech',
    'plant-coffee': 'soft', 'bread-diary': 'soft', 'warm-picturebook': 'soft', 'fairy-tale': 'soft', 'cute-pink': 'soft', 'yume-kawaii': 'soft', 'day-minimal': 'soft',
    'qinglv-shanshui': 'ink', 'xianxia-ink': 'ink', 'wuxia-ink': 'ink', 'retro-japanese': 'classic',
    'western-classic': 'mystic', 'elegant-european': 'mystic', 'luminous-folio': 'mystic', 'champagne-star': 'modern', 'magic-academy': 'mystic', 'mermaid-deep': 'mystic', 'adventure-journey': 'mystic',
    'horror-gore': 'dark', 'horror-monitor': MONITOR_TITLE_SCREEN_TONE, 'horror-ward': WARD_TITLE_SCREEN_TONE, 'horror-psych': 'dark',
});
const WORLD_TONES = Object.freeze({ scifi: 'tech', apocalypse: 'tech', ancient: 'ink', taisho: 'classic', fantasy: 'mystic', magic: 'mystic', horror: 'dark' });

export function titleTone(skin, worldview) {
    const own = SKIN_TONES[skin] || (getDlcSkin(skin) ? SKIN_TONES[dlcBorrowSkin(skin)] : '');
    return own || WORLD_TONES[normalizeWorldview(worldview)] || 'modern';
}
const INTRO_MS = 1100;
const COVER_WAIT_MS = 1500;
const PALETTE_VARS = Object.freeze([['--igs-ts-cblock', 'block'], ['--igs-ts-cdeep', 'deep'], ['--igs-ts-cink', 'ink'], ['--igs-ts-cmuted', 'muted'], ['--igs-ts-cmink', 'mutedInk'], ['--igs-ts-cprint', 'print']]);

function coverHtml(model) {
    if (!model.cover) return '<div class="igs-ts-cover is-empty" aria-hidden="true"><span class="igs-ts-cover-mono">IGS</span></div>';
    return `<div class="igs-ts-cover" aria-hidden="true">${COVER_IMG}</div><div class="igs-ts-sliver" aria-hidden="true">${COVER_IMG}</div>`;
}

function later(layer, fn, ms) {
    const win = layer.ownerDocument && layer.ownerDocument.defaultView;
    (win || globalThis).setTimeout(fn, ms);
}

// 进场只播一次：封面与配色就绪再切入，之后重绘（如「继续」晚到）不重播。
function startIntro(layer) {
    if (layer.getAttribute(PHASE_ATTR) !== 'wait') return;
    layer.setAttribute(PHASE_ATTR, 'intro');
    later(layer, () => layer.setAttribute(PHASE_ATTR, 'idle'), INTRO_MS);
}

function applyPalette(layer, palette) {
    for (const [name, key] of PALETTE_VARS) {
        if (palette) layer.style.setProperty(name, palette[key]);
        else layer.style.removeProperty(name);
    }
}

function syncMedia(layer, model) {
    const url = model.cover;
    const imgs = layer.querySelectorAll('.igs-ts-cover-img');
    for (const img of imgs) if (img.getAttribute('src') !== url) img.setAttribute('src', url);
    const first = imgs[0];
    if (!url || !first) {
        applyPalette(layer, null);
        startIntro(layer);
        return;
    }
    const cached = cachedCoverPalette(url);
    if (cached.hit) {
        applyPalette(layer, cached.palette);
        startIntro(layer);
        return;
    }
    const ready = () => {
        if (first.getAttribute('src') !== url) return;
        applyPalette(layer, coverPaletteOf(first, url));
        startIntro(layer);
    };
    if (first.complete && first.naturalWidth) ready();
    else {
        first.addEventListener('load', ready, { once: true });
        first.addEventListener('error', () => startIntro(layer), { once: true });
        later(layer, () => startIntro(layer), COVER_WAIT_MS);
    }
}

const MENU_EN = Object.freeze({ start: 'START', replay: 'REPLAY', continue: 'CONTINUE', worldview: 'WORLD', settings: 'CONFIG', 'user-char': 'PORTRAIT', 'my-stats': 'STATUS', latest: 'LATEST' });

// GINZA 款品牌刊头（B版）：Cormorant Garamond 高定细衬线巨字 G + 实心色带 Cinzel IGS。
const GINZA_IGS_MASTHEAD_SVG = '<svg viewBox="0 0 240 296" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
    + '<text x="120" y="248" text-anchor="middle" fill="currentColor" font-family="Cormorant Garamond, Georgia, serif" font-size="308" font-weight="600" letter-spacing="-6">G</text>'
    + '<rect x="70" y="122" width="144" height="44" fill="currentColor"/>'
    + '<text x="142" y="155" text-anchor="middle" fill="#f7f5f0" font-family="Cinzel, Cormorant Garamond, serif" font-size="31" font-weight="700" letter-spacing="7">IGS</text>'
    + '<text x="120" y="282" text-anchor="middle" fill="currentColor" font-family="IGS Oswald, Oswald, Arial Narrow, sans-serif" font-size="10.2" font-weight="600" letter-spacing="4" opacity="0.86">IMMERSIVE GALGAME SYSTEM</text>'
    + '</svg>';

function menuEntriesOf(model) {
    const replay = !model.newChat && model.hasLater;
    return (model.resume ? [
        ['continue', '继续', model.resume.label],
        ['latest', '最新楼', MENU_EN.latest],
        ['settings', '设置', MENU_EN.settings],
    ] : [
        ['start', replay ? '从头重播' : '开始', replay ? MENU_EN.replay : MENU_EN.start],
        model.hasLater ? ['continue', '继续', MENU_EN.continue] : null,
        ['my-stats', '我的数值', MENU_EN['my-stats']],
        model.userName ? ['user-char', '我的立绘', MENU_EN['user-char']] : null,
        ['worldview', '世界风格', MENU_EN.worldview],
        ['settings', '设置', MENU_EN.settings],
    ]).filter(Boolean);
}

function ginzaMenuHtml(model, entries) {
    const btns = entries.map(([act, label, en], i) => `<button type="button" class="igs-gz-btn${i === 0 ? ' is-primary' : ''}" data-ts-act="${act}"${model.busy ? ' disabled' : ''}>`
        + `<span class="igs-gz-btn-zh">${esc(label)}</span><span class="igs-gz-btn-en">${esc(en)}</span></button>`).join('');
    const wCode = worldCode(model.worldview);
    const wEn = WORLD_EN[model.worldview] || 'MODERN';
    const wZh = worldLabel(model.worldview);
    const sZh = dialogSkinLabel(model.skin);
    const photo = model.cover
        ? `<div class="igs-gz-photo" aria-hidden="true">${COVER_IMG}</div>`
        : '<div class="igs-gz-photo is-empty" aria-hidden="true"><span class="igs-gz-empty-mono">IGS</span></div>';
    return `<div class="igs-gz-root">${photo}`
        + `<div class="igs-gz-masthead" aria-hidden="true">${GINZA_IGS_MASTHEAD_SVG}</div>`
        + `<div class="igs-gz-top" aria-hidden="true"><div class="igs-gz-top-lead">${esc(wZh)} · ${esc(sZh)}特辑</div>`
        + `<div class="igs-gz-top-meta">IMMERSIVE GALGAME SYSTEM / PROLOGUE ISSUE00 / N°000</div></div>`
        + '<button type="button" class="igs-gz-close" data-ts-act="close" aria-label="关闭阅读器">×</button>'
        + `<div class="igs-gz-rail"><div class="igs-gz-issue" aria-hidden="true"><div class="igs-gz-issue-num">00</div><div class="igs-gz-issue-lines"><span>IGS ISSUE00</span><span>PROLOGUE</span></div></div>`
        + `<nav class="igs-gz-menu" aria-label="主界面">${btns}</nav>`
        + `<div class="igs-gz-note" aria-hidden="true"><div class="igs-gz-note-main">${esc(wCode)} · ${esc(wEn)}</div><div class="igs-gz-note-sub">${esc(wZh)} · ${esc(sZh)}</div></div></div>`
        + `<div class="igs-gz-colophon" aria-hidden="true"><span>IMMERSIVE GALGAME SYSTEM · EDITION N°000</span><span>${esc(wCode)} ${esc(wEn)}</span></div>`
        + `<div class="igs-gz-bottom"><div class="igs-gz-title" data-size="${titleSize(model.title)}">${esc(model.title)}</div>`
        + '<div class="igs-gz-stamp" aria-hidden="true">Immersive Galgame System</div>'
        + `<nav class="igs-gz-mobile-menu" aria-label="主界面">${btns}</nav></div></div>`;
}

function zero32cMenuHtml(model, entries) {
    const btns = entries.map(([act, label, en], i) => `<button type="button" class="igs-z-btn${i === 0 ? ' is-primary' : ''}" data-ts-act="${act}"${model.busy ? ' disabled' : ''}>`
        + `<span class="igs-z-btn-zh">${esc(label)}</span><span class="igs-z-btn-by" aria-hidden="true">·</span><span class="igs-z-btn-en">${esc(en)}</span></button>`).join('');
    const wCode = worldCode(model.worldview);
    const wEn = WORLD_EN[model.worldview] || 'MODERN';
    const wZh = worldLabel(model.worldview);
    const sZh = dialogSkinLabel(model.skin);
    const photo = model.cover
        ? `<div class="igs-z-photo" aria-hidden="true">${COVER_IMG}</div>`
        : '<div class="igs-z-photo is-empty" aria-hidden="true"></div>';
    return `<div class="igs-z-root">`
        + `<div class="igs-z-spine" aria-hidden="true"><span class="igs-z-spine-txt">IGS MAGAZINE · N°000</span><span class="igs-z-spine-txt">${esc(wCode)} ${esc(wEn)}</span></div>`
        + `${photo}<div class="igs-z-scrim-top" aria-hidden="true"></div><div class="igs-z-scrim-bottom" aria-hidden="true"></div>`
        + '<div class="igs-z-masthead" aria-hidden="true"><div class="igs-z-masthead-word">IGS</div><div class="igs-z-tagline">Immersive Galgame System · Manual for Stories, Worlds, and Choices</div></div>'
        + '<button type="button" class="igs-z-close" data-ts-act="close" aria-label="关闭阅读器">×</button>'
        + `<div class="igs-z-dock"><div class="igs-z-title-wrap"><div class="igs-z-kicker"><span class="igs-z-kicker-dot" aria-hidden="true"></span><span>${esc(wCode)} ${esc(wEn)}</span><span>/</span><span>${esc(wZh)} · ${esc(sZh)}</span></div>`
        + `<div class="igs-z-title" data-size="${titleSize(model.title)}">${esc(model.title)}</div></div>`
        + `<nav class="igs-z-menu" aria-label="主界面">${btns}</nav></div>`
        + '<div class="igs-z-foot" aria-hidden="true"><div class="igs-z-bc-wrap"><div class="igs-z-bc-card"><span class="igs-z-bc-bars"></span><div class="igs-z-bc-num"><span>000</span><span>IGS · PROLOGUE</span><span>00</span></div></div>'
        + `<div class="igs-z-col-l">ISSUE000 · ${esc(wCode)} · ${esc(wEn)}</div></div>`
        + '<div class="igs-z-col-r">Immersive Galgame System · Interactive Edition</div></div></div>';
}

function literaryMenuHtml(model, entries) {
    const btns = entries.map(([act, label], i) => {
        const pri = i === 0;
        const dot = pri ? '<span class="igs-lit-btn-dot" aria-hidden="true"></span>' : '';
        const arrow = pri ? '<span class="igs-lit-btn-arrow" aria-hidden="true">→</span>' : '';
        const btn = `<button type="button" class="igs-lit-btn${pri ? ' is-primary' : ''}" data-ts-act="${act}"${model.busy ? ' disabled' : ''}>${dot}<span class="igs-lit-btn-zh">${esc(label)}</span>${arrow}</button>`;
        return pri && entries.length > 1 ? btn + '<span class="igs-lit-sep" aria-hidden="true"></span>' : btn;
    }).join('');
    const wZh = worldLabel(model.worldview);
    const sZh = dialogSkinLabel(model.skin);
    const photo = model.cover
        ? `<div class="igs-lit-photo" aria-hidden="true">${COVER_IMG}</div>`
        : '<div class="igs-lit-photo is-empty" aria-hidden="true"><span class="igs-lit-empty-mono">IGS</span></div>';
    return `<div class="igs-lit-root">${photo}`
        + '<div class="igs-lit-veil-bot" aria-hidden="true"></div><div class="igs-lit-veil-side" aria-hidden="true"></div>'
        + '<div class="igs-lit-brand" aria-hidden="true"><span class="igs-lit-brand-dot"></span><span class="igs-lit-brand-mark">IGS</span><span class="igs-lit-brand-rule"></span><span class="igs-lit-brand-sub">Prologue</span><span class="igs-lit-brand-zh">静候启幕</span></div>'
        + '<button type="button" class="igs-lit-close" data-ts-act="close" aria-label="关闭阅读器">×</button>'
        + `<div class="igs-lit-stage" aria-hidden="true"><div class="igs-lit-vmeta"><span class="igs-lit-vdot"></span><span class="igs-lit-vworld">${esc(wZh)} · 序章</span><span class="igs-lit-vline"></span><span class="igs-lit-vskin">${esc(sZh)}</span></div>`
        + `<div class="igs-lit-title" data-size="${titleSize(model.title)}">${esc(model.title)}</div></div>`
        + `<div class="igs-lit-bar"><nav class="igs-lit-menu" aria-label="主界面">${btns}</nav>`
        + '<div class="igs-lit-colophon" aria-hidden="true"><span class="igs-lit-col-txt">Immersive Galgame System · Prologue Edition</span><span class="igs-lit-seal">幕</span></div>'
        + '<div class="igs-lit-mfoot" aria-hidden="true"><span class="igs-lit-mfoot-txt">Immersive Galgame System · 静候启幕</span><span class="igs-lit-seal">幕</span></div></div></div>';
}

function menuHtml(model) {
    const entries = menuEntriesOf(model);
    if (model.titleStyle === 'ginza' || model.titleStyle === 'ginza-dark') return ginzaMenuHtml(model, entries);
    if (model.titleStyle === '032c') return zero32cMenuHtml(model, entries);
    if (model.titleStyle === 'literary') return literaryMenuHtml(model, entries);
    const items = entries.map(([act, label, en], i) => `<button type="button" class="igs-ts-btn${i === 0 ? ' is-primary' : ''}" data-ts-act="${act}"${model.busy ? ' disabled' : ''}>`
        + `<span class="igs-ts-no">${String(i + 1).padStart(2, '0')}</span><span class="igs-ts-zh">${esc(label)}</span><span class="igs-ts-btn-en">${esc(en)}</span></button>`).join('');
    return `<div class="igs-ts-base"></div>${coverHtml(model)}<div class="igs-ts-edge" aria-hidden="true"></div>${ARC_HTML}
<div class="igs-ts-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<div class="igs-ts-topbar" aria-hidden="true"><span class="igs-ts-mono">IGS</span><span class="igs-ts-code">Immersive Galgame System</span><span class="igs-ts-code is-dim">// Main Menu</span></div>
<button type="button" class="igs-ts-close" data-ts-act="close" aria-label="关闭阅读器">×</button>
<div class="igs-ts-slab">
  <div class="igs-ts-script" aria-hidden="true">Immersive Galgame System</div>
  <div class="igs-ts-dots" aria-hidden="true"></div>
  <div class="igs-ts-chip" aria-hidden="true"></div>
  <div class="igs-ts-slab-mark" aria-hidden="true">${esc(WORLD_EN[model.worldview] || '')}</div>
  <div class="igs-ts-tag"><span class="igs-ts-en">${worldCode(model.worldview)} ${esc(WORLD_EN[model.worldview] || '')}</span><span>${esc(worldLabel(model.worldview))} · ${esc(dialogSkinLabel(model.skin))}</span></div>
  <div class="igs-ts-title" data-size="${titleSize(model.title)}">${titleGlyphsHtml(model.title)}<span class="igs-ts-title-seal" aria-hidden="true">${esc(Array.from(model.title)[0] || '')}</span></div>
</div>
<nav class="igs-ts-menu" aria-label="主界面">${items}</nav>
<div class="igs-ts-foot" aria-hidden="true"><span class="igs-ts-barcode"></span><span class="igs-ts-code">Prologue · N°000</span><span class="igs-ts-hazard"></span></div>`;
}

// 预览直接用真对话框：同一套 .igs-dialog 结构与皮肤样式压在开场背景上，所见即开场后的样子。
function previewDialogHtml(skin, name) {
    const type = getReferenceDialogTypography(skin) || {};
    const css = (font, color) => [font ? 'font-family:' + font : '', color ? 'color:' + color : ''].filter(Boolean).join(';');
    return '<div class="igs-ts-stage"><div class="igs-dialog igs-ts-preview" data-igs-dialog-skin="' + esc(skin) + '" data-igs-has-speaker="1" aria-hidden="true">'
        + '<div class="igs-speaker" style="display:block;' + esc(css(type.nameFont, type.nameColor)) + '">' + esc(name) + '</div>'
        + '<div class="igs-text" style="' + esc(css(type.textFont, type.textColor)) + '">……就从这里开始吧。</div></div></div>';
}

// 世界观页：不铺面板，左侧竖排世界观名录，选中那一项下面一行列出可用的对话框；底部就是所选皮肤的真对话框。
function worldviewHtml(model) {
    const name = model.title === '序章' ? '旁白' : model.title;
    const recommended = worldviewDialogSkins(model.pick.worldview);
    const others = getDialogSkinChoices(model.pick.skin).filter(([skin]) => !recommended.includes(skin));
    const otherOn = !recommended.includes(model.pick.skin);
    const skinButtons = recommended.map((skin) => {
        const on = skin === model.pick.skin;
        return '<button type="button" class="igs-ts-skin' + (on ? ' is-on' : '') + '" data-ts-act="skin:' + esc(skin) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(dialogSkinLabel(skin)) + '</button>';
    }).join('');
    const options = others.map(([skin, label]) => '<option value="' + esc(skin) + '"' + (skin === model.pick.skin ? ' selected' : '') + '>' + esc(label) + '</option>').join('');
    const more = '<label class="igs-ts-skin igs-ts-more' + (otherOn ? ' is-on' : '') + '"><span>' + (otherOn ? esc(dialogSkinLabel(model.pick.skin)) : '其他') + '</span>'
        + '<select data-ts-skin-select aria-label="其他对话框风格"><option value=""' + (otherOn ? '' : ' selected') + '>其他</option>' + options + '</select></label>';
    const worlds = WORLDVIEWS.filter((item) => item.ready).map(({ id, label }) => {
        const on = id === model.pick.worldview;
        const skins = on ? '<div class="igs-ts-skins" role="group" aria-label="对话框">' + skinButtons + more + '</div>' : '';
        return '<li class="igs-ts-world' + (on ? ' is-on' : '') + '"><button type="button" class="igs-ts-world-name" data-ts-act="world:' + esc(id) + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span class="igs-ts-world-zh">' + esc(label) + '</span><span class="igs-ts-world-en">' + esc(WORLD_EN[id] || '') + '</span></button>' + skins + '</li>';
    }).join('');
    const disabled = model.busy ? ' disabled' : '';
    const backdrop = '<div class="igs-ts-base"></div>' + (model.cover ? '<div class="igs-ts-wv-bg" aria-hidden="true">' + COVER_IMG + '</div>' : '') + '<div class="igs-ts-wv-panel" aria-hidden="true"></div>';
    const mark = '<div class="igs-ts-mark" aria-hidden="true">' + esc(WORLD_EN[model.pick.worldview] || '') + '</div>';
    return backdrop + mark + '\n' + previewDialogHtml(model.pick.skin, name)
        + '\n<div class="igs-ts-pick" role="dialog" aria-label="选择世界风格"><ul class="igs-ts-worlds">' + worlds + '</ul></div>'
        + '\n<div class="igs-ts-actions">'
        + '<button type="button" class="igs-ts-link" data-ts-act="back"' + disabled + '>返回</button>'
        + '<button type="button" class="igs-ts-link is-primary" data-ts-act="confirm"' + disabled + '>保存<span aria-hidden="true">›</span></button></div>';
}

function dispatch(layer, act, value) {
    const handlers = handlersByLayer.get(layer);
    if (handlers && typeof handlers.onAction === 'function') handlers.onAction(act, value);
}

function ensureLayer(overlay) {
    let layer = overlay.querySelector(`#${TITLE_SCREEN_ID}`);
    if (layer) return layer;
    const doc = overlay.ownerDocument;
    layer = doc.createElement('div');
    layer.id = TITLE_SCREEN_ID;
    layer.className = 'igs-title-screen';
    layer.setAttribute(PHASE_ATTR, 'wait');
    // 主界面盖住整个阅读器：点击不往下传，免得点到底下的翻页层。
    layer.addEventListener('click', (event) => {
        event.stopPropagation();
        const button = event.target && typeof event.target.closest === 'function' ? event.target.closest('[data-ts-act]') : null;
        if (!button || button.disabled) {
            if (layer.getAttribute('data-igs-title-view') === 'opening') dispatch(layer, 'skip-opening');
            return;
        }
        const [act, ...rest] = String(button.getAttribute('data-ts-act') || '').split(':');
        dispatch(layer, act, rest.join(':'));
    });
    layer.addEventListener('change', (event) => {
        const select = event.target;
        if (!select || typeof select.hasAttribute !== 'function' || !select.hasAttribute('data-ts-skin-select')) return;
        if (select.value) dispatch(layer, 'skin', select.value);
    });
    overlay.appendChild(layer);
    return layer;
}

export function renderTitleScreen(overlay, model, handlers = {}) {
    if (!overlay || !model) return null;
    ensureStyleTag(overlay.ownerDocument, STYLE_ID, getTitleScreenStyleText());
    const layer = ensureLayer(overlay);
    handlersByLayer.set(layer, handlers);
    const view = model.view === 'worldview' ? 'worldview' : 'menu';
    const skin = view === 'worldview' ? model.pick.skin : model.skin;
    const html = view === 'worldview' ? worldviewHtml(model) : menuHtml(model);
    layer.setAttribute(TITLE_SKIN_ATTR, skin);
    layer.setAttribute('data-igs-title-view', view);
    const layout = normalizeTitleScreenStyle(model.titleStyle);
    layer.setAttribute(TITLE_LAYOUT_ATTR, layout);
    const world = view === 'worldview' ? model.pick.worldview : model.worldview;
    layer.setAttribute(TONE_ATTR, titleTone(skin, world));
    layer.setAttribute(WORLD_ATTR, normalizeWorldview(world));
    if (view === 'menu' && layout !== 'tactical') {
        const fonts = layout === 'literary'
            ? ['"Huiwen Mincho",serif', '"Cormorant Garamond",serif']
            : ['"Cinzel",serif', '"Cormorant Garamond",serif'];
        preloadDialogFonts(overlay.ownerDocument, fonts);
    }
    if (htmlByLayer.get(layer) !== html) {
        layer.innerHTML = html;
        htmlByLayer.set(layer, html);
    }
    syncLegacyUnits(layer);
    syncMedia(layer, model);
    return layer;
}

export function removeTitleScreen(overlay) {
    const layer = overlay && typeof overlay.querySelector === 'function' ? overlay.querySelector(`#${TITLE_SCREEN_ID}`) : null;
    if (!layer) return false;
    handlersByLayer.delete(layer);
    htmlByLayer.delete(layer);
    layer.remove();
    return true;
}

// 主界面画在阅读器 overlay 里：对话框皮肤标记与皮肤样式先挂上，过场标题卡的皮肤主题才认得出来。
export function applyTitleSkin(overlay, readerSettings) {
    if (!overlay) return;
    applyDialogSkinAssets(overlay, readerSettings);
    syncDialogSkinStyle(overlay, readerSettings);
}

// 开场标题卡：复用过场标题卡的类名，皮肤主题与古代竖幅自动生效；点一下或到时自动收起。
export function playOpeningCard(overlay, { main = '序章', sub = '', worldview = '', schedule } = {}) {
    const layer = overlay && typeof overlay.querySelector === 'function' ? overlay.querySelector(`#${TITLE_SCREEN_ID}`) : null;
    if (!layer) return Promise.resolve(false);
    const id = normalizeWorldview(worldview);
    const ancient = id === 'ancient';
    const worldSkin = !ancient && worldSkinOf(id) ? ` is-${id}` : '';
    const wuxia = typeof overlay.getAttribute === 'function' && overlay.getAttribute('data-igs-dialog-skin') === 'wuxia-ink';
    const life = prefersReducedMotion() ? 900 : (wuxia ? WUXIA_OPENING_CARD_MS : OPENING_CARD_MS);
    const subText = ancient ? String(sub || '').replace(/^——\s*/, '') : sub;
    layer.setAttribute('data-igs-title-view', 'opening');
    const html = `<div class="igs-ts-backdrop"></div><div class="${ancient ? 'igs-fx-title-card is-ancient' : 'igs-fx-title-card'}${worldSkin}" data-igs-seal="${esc(Array.from(String(main || ''))[0] || '')}" style="--igs-fx-life:${life}ms"><div class="igs-fx-title-main">${esc(main)}</div>${subText ? `<div class="igs-fx-title-sub">${esc(subText)}</div>` : ''}</div>`;
    layer.innerHTML = html;
    htmlByLayer.set(layer, html);
    const wait = typeof schedule === 'function' ? schedule : (fn, ms) => setTimeout(fn, ms);
    return new Promise((resolve) => {
        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            handlersByLayer.delete(layer);
            resolve(true);
        };
        handlersByLayer.set(layer, { onAction: (act) => { if (act === 'skip-opening') finish(); } });
        wait(finish, life);
    });
}

const FALLBACK_THEME = Object.freeze({
    font: '',
    accent: '#ffd98a',
    vars: Object.freeze({ veil: 'rgba(10,12,20,.58)', rule: 'rgba(255,255,255,.3)', ink: '#fff', halo: '0 1px 3px rgba(0,0,0,.85)', 'title-halo': '0 2px 14px rgba(0,0,0,.7)' }),
});

function themeRules(skin) {
    // DLC 皮肤借内置那套的字体与纱色，主色用作者给的 accent。
    const dlc = getDlcSkin(skin);
    const borrowed = getBattleTheme(skin) || (dlc && getBattleTheme(dlcBorrowSkin(skin))) || FALLBACK_THEME;
    const theme = dlc && dlc.accent ? { ...borrowed, accent: dlc.accent } : borrowed;
    const v = theme.vars || {};
    const scope = `[${TITLE_SKIN_ATTR}="${skin}"]`;
    const veil = v.veil || v.wipe || FALLBACK_THEME.vars.veil;
    const rule = v.rule && v.rule !== 'transparent' ? v.rule : 'rgba(255,255,255,.22)';
    const vars = [
        theme.font ? `--igs-ts-font:${theme.font};` : '',
        `--igs-ts-accent-ink:${inkFor(theme.accent) || '#101014'};`,
        `--igs-ts-ink:${v.ink || '#fff'};`,
        `--igs-ts-halo:${v.halo || 'none'};`,
        `--igs-ts-title-halo:${v['title-halo'] || v.halo || 'none'};`,
        `--igs-ts-veil:${veil};`,
        `--igs-ts-rule:${rule};`,
        `--igs-ts-accent:${theme.accent || FALLBACK_THEME.accent};`,
    ].join('');
    const rules = [`${scope}{${vars}}`];
    return rules.join('\n');
}

// 条形码：按 IGS 三个字母的二进制位画粗细条，所有卡一致。
const BARCODE = (() => {
    const stops = [];
    let x = 0;
    for (const bit of Array.from('IGS', (ch) => ch.charCodeAt(0).toString(2).padStart(8, '0')).join('')) {
        const w = bit === '1' ? 3 : 1;
        stops.push(`currentColor ${x}px ${x + w}px`, `transparent ${x + w}px ${x + w + 2}px`);
        x += w + 2;
    }
    return { image: `linear-gradient(90deg,${stops.join(',')})`, width: x };
})();

// 点线面：一道弧线从封面穿到色块底下再冒出来，线上落几颗色点，切线旁再压一只细圆环。
// 弧线画在 0–1000 的拉伸坐标里，点按同一条贝塞尔曲线算百分比位置，拉伸后仍落在线上。宽屏与竖屏各一条。
const ARCS = Object.freeze({
    wide: [[[-20, 760], [180, 560], [420, 520], [560, 640]], [[560, 640], [700, 760], [860, 980], [1020, 900]]],
    tall: [[[-20, 420], [180, 330], [320, 500], [520, 430]], [[520, 430], [720, 360], [880, 300], [1020, 380]]],
});
const ARC_DOTS = Object.freeze([[0, 0.34], [0, 0.72], [1, 0.62]]);

function arcPoint([p0, p1, p2, p3], t) {
    const u = 1 - t;
    const at = (i) => u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i];
    return [at(0) / 10, at(1) / 10];
}

const arcPath = (segs) => `M${segs[0][0].join(' ')} ` + segs.map((seg) => `C${seg.slice(1).map((p) => p.join(' ')).join(' ')}`).join(' ');
const ARC_HTML = '<svg class="igs-ts-arc" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">'
    + Object.entries(ARCS).map(([kind, segs]) => `<path class="is-${kind}" d="${arcPath(segs)}"/>`).join('') + '</svg>'
    + Object.keys(ARCS).map((kind) => ARC_DOTS.map((_, i) => `<i class="igs-ts-dot is-${kind} is-d${i}" aria-hidden="true"></i>`).join('')).join('')
    + '<i class="igs-ts-ring" aria-hidden="true"></i>';
const ARC_DOT_STYLE = Object.entries(ARCS).map(([kind, segs]) => ARC_DOTS.map(([seg, t], i) => {
    const [x, y] = arcPoint(segs[seg], t);
    return `.igs-ts-dot.is-${kind}.is-d${i}{left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;}`;
}).join('')).join('\n');

// 奇幻调性的色块不走硬斜边：竖屏上下两边是缓波，宽屏左缘是一道微弓的弧。
const svgMask = (d) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='${d}' fill='#fff'/></svg>`)}")`;
const WAVE_BAND = svgMask('M0 10 C22 2 42 16 66 8 C82 3 94 2 100 6 L100 90 C84 98 64 86 40 94 C22 100 8 98 0 92 Z');
const BOW_SIDE = svgMask('M14 0 L100 0 L100 100 L0 100 C3 68 6 34 14 0 Z');
const S = `#${TITLE_SCREEN_ID}`;
const EASE = 'cubic-bezier(.2,.8,.2,1)';
const BASE_STYLE = `
${S}{position:absolute;inset:0;z-index:36;overflow:hidden;color:#fff;font-family:var(--igs-ts-font,inherit);container-type:size;-webkit-tap-highlight-color:transparent;
  --igs-ts-block:var(--igs-ts-cblock,var(--igs-ts-accent,#ffd98a));--igs-ts-deep:var(--igs-ts-cdeep,#0c0d11);--igs-ts-on-block:var(--igs-ts-cink,var(--igs-ts-accent-ink,#101014));
  --igs-ts-en:"IGS Oswald","Oswald","Bahnschrift","Arial Narrow",sans-serif;--igs-ts-zh:"PingFang SC","Microsoft YaHei UI","Microsoft YaHei","Source Han Sans CN","Noto Sans SC",sans-serif;--igs-ts-script:"Pinyon Script","Great Vibes",cursive;
  --igs-ts-cw:56cqw;--igs-ts-angle:10deg;--igs-ts-pangle:7deg;--igs-ts-cut:calc(100cqh * tan(var(--igs-ts-angle)));--igs-ts-line:rgba(255,255,255,.07);
  --igs-ts-title-font:"Smiley Sans",var(--igs-ts-zh);--igs-ts-title-weight:400;--igs-ts-menu-font:"Smiley Sans",var(--igs-ts-zh);--igs-ts-menu-weight:400;--igs-ts-radius:0px;}
${S} *{box-sizing:border-box;}
.igs-ts-base{position:absolute;inset:0;background-color:var(--igs-ts-deep);background-image:linear-gradient(var(--igs-ts-line) 1px,transparent 1px),linear-gradient(90deg,var(--igs-ts-line) 1px,transparent 1px);background-size:44px 44px;background-position:-1px -1px;transition:background-color .4s ease;}
.igs-ts-base::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 90% 80% at 80% 40%,transparent 30%,var(--igs-ts-deep) 100%);opacity:.85;}
.igs-ts-cover{position:absolute;left:0;top:0;bottom:0;width:var(--igs-ts-cw);overflow:hidden;background:var(--igs-ts-deep);clip-path:polygon(0 0,100% 0,calc(100% - var(--igs-ts-cut)) 100%,0 100%);}
.igs-ts-cover-img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:50% 22%;}
.igs-ts-cover.is-empty{display:flex;align-items:center;justify-content:center;background:linear-gradient(150deg,color-mix(in srgb,var(--igs-ts-block) 34%,var(--igs-ts-deep)),var(--igs-ts-deep) 75%);}
.igs-ts-cover-mono{font-family:var(--igs-ts-script);font-size:min(46cqh,30cqw);line-height:1;color:var(--igs-ts-block);opacity:.55;transform:translateX(-6%);}
.igs-ts-sliver{position:absolute;top:0;bottom:0;left:calc(var(--igs-ts-cw) - var(--igs-ts-cut) + 1.4cqw);width:calc(var(--igs-ts-cut) + 3.4cqw);overflow:hidden;opacity:.5;clip-path:polygon(var(--igs-ts-cut) 0,100% 0,calc(100% - var(--igs-ts-cut)) 100%,0 100%);}
.igs-ts-sliver .igs-ts-cover-img{object-position:50% 62%;filter:grayscale(1) contrast(1.35);-webkit-mask:radial-gradient(circle,#000 40%,transparent 46%) 0 0/4px 4px;mask:radial-gradient(circle,#000 40%,transparent 46%) 0 0/4px 4px;}
.igs-ts-edge{position:absolute;top:0;bottom:0;left:calc(var(--igs-ts-cw) - var(--igs-ts-cut));width:calc(var(--igs-ts-cut) + 4px);background:var(--igs-ts-block);clip-path:polygon(var(--igs-ts-cut) 0,100% 0,calc(100% - var(--igs-ts-cut)) 100%,0 100%);}
.igs-ts-corners{position:absolute;inset:max(12px,2.2cqmin);pointer-events:none;}
.igs-ts-corners i{position:absolute;width:14px;height:14px;border:0 solid rgba(255,255,255,.55);}
.igs-ts-corners i:nth-child(1){left:0;top:0;border-width:1px 0 0 1px;}
.igs-ts-corners i:nth-child(2){display:none;}
.igs-ts-corners i:nth-child(3){left:0;bottom:0;border-width:0 0 1px 1px;}
.igs-ts-corners i:nth-child(4){right:0;bottom:0;border-width:0 1px 1px 0;}
.igs-ts-topbar{position:absolute;left:calc(var(--igs-ts-cw) + 6cqw);top:max(20px,5cqh);display:flex;align-items:baseline;gap:12px;white-space:nowrap;pointer-events:none;}
.igs-ts-mono{font-family:"Great Vibes",var(--igs-ts-script);font-size:32px;line-height:1;color:var(--igs-ts-block);}
.igs-ts-code{font-family:var(--igs-ts-en);font-size:11px;font-weight:400;letter-spacing:.28em;text-transform:uppercase;color:rgba(255,255,255,.72);}
.igs-ts-code.is-dim{color:rgba(255,255,255,.4);}
.igs-ts-close{appearance:none;position:absolute;right:max(16px,env(safe-area-inset-right,0px));top:max(14px,env(safe-area-inset-top,0px));z-index:4;width:38px;height:38px;padding:0;border:1px solid rgba(255,255,255,.3);border-radius:0;background:rgba(0,0,0,.2);color:#fff;font-family:var(--igs-ts-en);font-size:22px;font-weight:300;line-height:36px;cursor:pointer;opacity:.75;transition:opacity .2s ease,background-color .2s ease,color .2s ease;}
.igs-ts-close:hover,.igs-ts-close:focus-visible{opacity:1;outline:none;background:var(--igs-ts-block);color:var(--igs-ts-on-block);border-color:var(--igs-ts-block);}
.igs-ts-slab{position:absolute;left:30cqw;right:0;bottom:16cqh;z-index:2;isolation:isolate;padding:2.6cqh 6cqw 3cqh 8cqw;color:var(--igs-ts-on-block);}
.igs-ts-slab::before{content:"";position:absolute;inset:0 -14cqw 0 0;z-index:-1;border-radius:var(--igs-ts-radius);background:var(--igs-ts-block);transform:skewX(calc(-1 * var(--igs-ts-angle)));transform-origin:0 100%;}
.igs-ts-slab::after{content:"";position:absolute;right:4cqw;bottom:1.4cqh;width:72px;height:6px;background:repeating-linear-gradient(-45deg,currentColor 0 3px,transparent 3px 7px);opacity:.35;}
.igs-ts-script{position:absolute;left:-27cqw;bottom:calc(100% - .16em);font-family:var(--igs-ts-script);font-size:clamp(34px,8.4cqh,104px);font-weight:400;line-height:1.1;color:#fff;white-space:nowrap;text-shadow:0 2px 16px rgba(0,0,0,.45);opacity:.78;pointer-events:none;}
.igs-ts-slab-mark{position:absolute;right:5cqw;top:50%;z-index:-1;transform:translateY(-50%);font-family:var(--igs-ts-en);font-size:min(15cqh,9cqw);font-weight:700;line-height:1;letter-spacing:.02em;color:transparent;-webkit-text-stroke:1.5px currentColor;opacity:.3;white-space:nowrap;pointer-events:none;}
.igs-ts-tag{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 14px;margin-bottom:.8cqh;font-family:var(--igs-ts-menu-font);font-size:clamp(12px,1.9cqh,15px);font-weight:600;letter-spacing:.2em;opacity:.85;}
.igs-ts-en{font-family:var(--igs-ts-en);font-weight:600;letter-spacing:.24em;}
.igs-ts-title{--igs-ts-title-size:min(11cqh,7.4cqw);font-family:var(--igs-ts-title-font);font-size:var(--igs-ts-title-size);font-weight:var(--igs-ts-title-weight);line-height:1.1;letter-spacing:.04em;font-synthesis:none;overflow-wrap:anywhere;text-wrap:balance;}
.igs-ts-title[data-size="xl"]{--igs-ts-title-size:min(15cqh,10cqw);letter-spacing:.1em;}
.igs-ts-title[data-size="m"]{--igs-ts-title-size:min(8cqh,5cqw);}
.igs-ts-title[data-size="s"]{--igs-ts-title-size:min(6cqh,3.6cqw);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;}
.igs-ts-menu{position:absolute;left:calc(var(--igs-ts-cw) + 6cqw);right:max(5cqw,env(safe-area-inset-right,0px));top:15cqh;display:flex;flex-direction:column;}
.igs-ts-btn{appearance:none;position:relative;isolation:isolate;display:grid;grid-template-columns:2.6em auto 1fr;align-items:baseline;align-content:center;gap:0 14px;min-height:max(44px,8.2cqh);padding:0 16px 0 12px;border:0;border-bottom:1px solid var(--igs-ts-line);background:none;color:#fff;font:inherit;text-align:left;cursor:pointer;transition:color .2s ease;}
.igs-ts-btn::before{content:"";position:absolute;inset:0 -6px 0 0;z-index:-1;border-radius:var(--igs-ts-radius);background:var(--igs-ts-block);transform:skewX(calc(-1 * var(--igs-ts-angle))) scaleX(0);transform-origin:0 50%;transition:transform .26s ${EASE};}
.igs-ts-no{font-family:var(--igs-ts-en);font-size:13px;font-weight:500;letter-spacing:.08em;color:var(--igs-ts-block);transition:color .2s ease;}
.igs-ts-zh{font-family:var(--igs-ts-menu-font);font-size:clamp(18px,3.4cqh,26px);font-weight:var(--igs-ts-menu-weight);font-synthesis:none;letter-spacing:.18em;white-space:nowrap;}
.igs-ts-btn-en{justify-self:end;margin-right:-.3em;font-family:var(--igs-ts-en);font-size:12px;font-weight:300;letter-spacing:.3em;opacity:.5;white-space:nowrap;transition:font-weight .26s ease,opacity .2s ease;}
.igs-ts-btn.is-primary .igs-ts-zh{font-size:clamp(21px,4.2cqh,32px);}
.igs-ts-btn.is-primary .igs-ts-btn-en{color:var(--igs-ts-block);opacity:1;font-weight:500;}
.igs-ts-btn:focus-visible,.igs-ts-btn:active:not(:disabled){outline:none;color:var(--igs-ts-on-block);}
.igs-ts-btn:focus-visible::before,.igs-ts-btn:active:not(:disabled)::before{transform:skewX(calc(-1 * var(--igs-ts-angle))) scaleX(1);}
.igs-ts-btn:focus-visible .igs-ts-no,.igs-ts-btn:focus-visible .igs-ts-btn-en,.igs-ts-btn:active:not(:disabled) .igs-ts-no,.igs-ts-btn:active:not(:disabled) .igs-ts-btn-en{color:var(--igs-ts-on-block);opacity:.9;font-weight:600;}
@media (hover:hover){
  .igs-ts-btn:hover:not(:disabled){color:var(--igs-ts-on-block);}
  .igs-ts-btn:hover:not(:disabled)::before{transform:skewX(calc(-1 * var(--igs-ts-angle))) scaleX(1);}
  .igs-ts-btn:hover:not(:disabled) .igs-ts-no,.igs-ts-btn:hover:not(:disabled) .igs-ts-btn-en{color:var(--igs-ts-on-block);opacity:.9;font-weight:600;}
}
.igs-ts-btn:disabled{opacity:.45;cursor:default;}
.igs-ts-foot{position:absolute;right:max(5cqw,env(safe-area-inset-right,0px));bottom:max(4.5cqh,env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:16px;color:rgba(255,255,255,.6);pointer-events:none;}
.igs-ts-barcode{display:block;width:${BARCODE.width}px;height:18px;background:${BARCODE.image};}
.igs-ts-hazard{display:none;width:56px;height:8px;background:repeating-linear-gradient(-45deg,var(--igs-ts-block) 0 3px,transparent 3px 7px);}
.igs-ts-title-seal{display:none;}
.igs-ts-g{display:inline-block;font-size:.8em;line-height:1;transform-origin:50% 85%;}
.igs-ts-g.is-lead{font-size:1.3em;margin-right:.03em;transform:rotate(-6deg);}
.igs-ts-g.is-minor{font-size:.56em;vertical-align:.32em;margin-inline:.06em;opacity:.85;}
.igs-ts-g.is-punct{font-size:.6em;vertical-align:.12em;opacity:.7;}
.igs-ts-g.is-rise{transform:translateY(-.05em);}
.igs-ts-g.is-dip{font-size:.72em;}
.igs-ts-g.is-tail{font-size:.94em;transform:rotate(5deg);}
.igs-ts-g.is-latin{font-family:var(--igs-ts-en);font-size:.5em;font-weight:600;letter-spacing:.06em;}
${S}[${TONE_ATTR}="tech"] .igs-ts-g.is-lead{transform:skewX(-10deg);}
${S}[${TONE_ATTR}="tech"] .igs-ts-g.is-tail{transform:none;}
${S}[${TONE_ATTR}="soft"] .igs-ts-g.is-lead{transform:rotate(-9deg) translateY(.04em);}
${S}[${TONE_ATTR}="soft"] .igs-ts-g.is-rise{transform:translateY(-.1em) rotate(-5deg);}
${S}[${TONE_ATTR}="soft"] .igs-ts-g.is-flat{transform:rotate(4deg);}
/* 宋体、书法不歪字：只靠大小对比与上下错落立出字标。 */
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="dark"],[${TONE_ATTR}="mystic"],[${TONE_ATTR}="ink"]) .igs-ts-g{transform:none;}
${S}:is([${TONE_ATTR}="dark"],[${TONE_ATTR}="mystic"]) .igs-ts-g.is-lead{font-size:1.3em;}
/* 古风：庞门正道粗书毛笔字标，只留轻微大小差，靠上下错落成行气。 */
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-g{font-size:.98em;letter-spacing:-.06em;}
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-tag{margin-bottom:0;}
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-g.is-lead{font-size:1.16em;}
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-g.is-dip{font-size:.88em;}
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-g.is-tail{font-size:1.04em;}
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-g.is-minor{font-size:.62em;}
${S}[${TONE_ATTR}="ink"] .igs-ts-g.is-dip{transform:translateY(.1em);}
${S}[${TONE_ATTR}="ink"] .igs-ts-g.is-rise{transform:translateY(-.06em);}
${S}[${TONE_ATTR}="ink"] .igs-ts-g.is-tail{transform:translateY(.04em);}
.igs-ts-slab::after{display:none;}
${S}[${PHASE_ATTR}="wait"] :is(.igs-ts-cover,.igs-ts-sliver,.igs-ts-edge,.igs-ts-slab,.igs-ts-menu,.igs-ts-topbar,.igs-ts-foot,.igs-ts-corners){opacity:0;}
${S}[${PHASE_ATTR}="intro"] .igs-ts-cover{animation:igs-ts-cut .6s ${EASE} both;}
${S}[${PHASE_ATTR}="intro"] .igs-ts-sliver{animation:igs-ts-cut .6s ${EASE} .08s both;}
${S}[${PHASE_ATTR}="intro"] .igs-ts-edge{animation:igs-ts-drop .5s ${EASE} .12s both;}
${S}[${PHASE_ATTR}="intro"] .igs-ts-slab{animation:igs-ts-wipe .5s ${EASE} .2s both;}
${S}[${PHASE_ATTR}="intro"] .igs-ts-title{animation:igs-ts-up .45s ${EASE} .36s both;}
${S}[${PHASE_ATTR}="intro"] .igs-ts-script{animation:igs-ts-slide .7s ${EASE} .42s both;}
${S}[${PHASE_ATTR}="intro"] .igs-ts-btn{animation:igs-ts-slide .42s ${EASE} both;}
${S}[${PHASE_ATTR}="intro"] .igs-ts-btn:nth-child(1){animation-delay:.3s;}
${S}[${PHASE_ATTR}="intro"] .igs-ts-btn:nth-child(2){animation-delay:.35s;}
${S}[${PHASE_ATTR}="intro"] .igs-ts-btn:nth-child(3){animation-delay:.4s;}
${S}[${PHASE_ATTR}="intro"] .igs-ts-btn:nth-child(4){animation-delay:.45s;}
${S}[${PHASE_ATTR}="intro"] .igs-ts-btn:nth-child(5){animation-delay:.5s;}
${S}[${PHASE_ATTR}="intro"] :is(.igs-ts-topbar,.igs-ts-foot,.igs-ts-corners){animation:igs-ts-fade .5s ease .25s both;}
.igs-ts-wv-bg{position:absolute;inset:0;}
.igs-ts-wv-bg .igs-ts-cover-img{filter:brightness(.6) saturate(1.05);}
.igs-ts-wv-panel{position:absolute;left:0;top:0;bottom:0;width:48cqw;background:color-mix(in srgb,var(--igs-ts-deep) 90%,transparent);clip-path:polygon(0 0,100% 0,calc(100% - var(--igs-ts-cut)) 100%,0 100%);animation:igs-ts-cut .45s ${EASE} both;}
.igs-ts-wv-panel::after{content:"";position:absolute;top:0;bottom:0;right:0;width:calc(var(--igs-ts-cut) + 3px);background:var(--igs-ts-block);clip-path:polygon(calc(100% - 3px) 0,100% 0,calc(var(--igs-ts-cut)) 100%,calc(var(--igs-ts-cut) - 3px) 100%);}
.igs-ts-pick{position:absolute;left:max(6%,env(safe-area-inset-left,0px));top:9%;bottom:calc(var(--igs-ts-dialog-h,210px) + 30px);display:flex;align-items:center;min-width:0;max-width:60%;font-family:var(--igs-ts-menu-font);animation:igs-ts-fade .35s ease both;}
.igs-ts-worlds{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px;max-height:100%;overflow:auto;scrollbar-width:none;}
.igs-ts-worlds::-webkit-scrollbar{display:none;}
.igs-ts-world-name{appearance:none;position:relative;display:flex;align-items:baseline;gap:14px;padding:4px 0 4px 22px;border:0;background:none;color:#fff;font:inherit;font-size:clamp(17px,3.4cqmin,22px);font-weight:600;line-height:1.35;letter-spacing:.26em;text-align:left;opacity:.5;cursor:pointer;transition:opacity .25s ease,font-size .32s ${EASE};}
.igs-ts-world-name::before{content:"";position:absolute;left:0;top:50%;width:6px;height:.9em;background:var(--igs-ts-block);transform:translateY(-50%) skewX(calc(-1 * var(--igs-ts-angle))) scaleY(0);transition:transform .28s ${EASE};}
.igs-ts-world-en{font-family:var(--igs-ts-en);font-size:11px;font-weight:400;letter-spacing:.3em;opacity:0;transform:translateX(-6px);transition:opacity .25s ease,transform .28s ${EASE};}
.igs-ts-world-name:hover,.igs-ts-world-name:focus-visible{opacity:.9;outline:none;}
.igs-ts-world-name:hover .igs-ts-world-en,.igs-ts-world-name:focus-visible .igs-ts-world-en{opacity:.55;transform:none;}
.igs-ts-world.is-on .igs-ts-world-name{opacity:1;font-size:clamp(28px,6.6cqmin,44px);font-weight:900;letter-spacing:.16em;}
.igs-ts-world.is-on .igs-ts-world-name::before{transform:translateY(-50%) skewX(calc(-1 * var(--igs-ts-angle))) scaleY(1);}
.igs-ts-world.is-on .igs-ts-world-en{opacity:1;transform:none;color:var(--igs-ts-block);font-weight:600;}
.igs-ts-mark{position:absolute;right:4%;top:40%;transform:translateY(-50%);font-family:var(--igs-ts-en);font-size:clamp(56px,14cqw,180px);font-weight:700;line-height:1;letter-spacing:.02em;color:transparent;-webkit-text-stroke:1px rgba(255,255,255,.32);pointer-events:none;white-space:nowrap;animation:igs-ts-fade .5s ease both;}
.igs-ts-skins{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;padding:4px 0 12px 22px;animation:igs-ts-fade .3s ease both;}
.igs-ts-skin{appearance:none;position:relative;display:inline-flex;align-items:center;min-height:30px;padding:0 10px;border:1px solid rgba(255,255,255,.22);background:none;color:#fff;font:inherit;font-size:14px;font-weight:500;letter-spacing:.12em;opacity:.75;cursor:pointer;transition:opacity .2s ease,background-color .2s ease,border-color .2s ease;}
.igs-ts-skin:hover,.igs-ts-skin:focus-within,.igs-ts-skin:focus-visible{opacity:1;outline:none;border-color:rgba(255,255,255,.6);}
.igs-ts-skin.is-on{opacity:1;background:var(--igs-ts-block);border-color:var(--igs-ts-block);color:var(--igs-ts-on-block);font-weight:700;}
.igs-ts-more select{position:absolute;inset:0;width:100%;opacity:0;cursor:pointer;font-size:16px;}
.igs-ts-more option{color:#222;background:#fff;}
.igs-ts-actions{position:absolute;right:calc(max(16px,env(safe-area-inset-right,0px)) + 54px);top:max(14px,env(safe-area-inset-top,0px));display:flex;align-items:center;gap:22px;font-family:var(--igs-ts-zh);animation:igs-ts-fade .35s ease both;}
${S}[data-igs-title-view="worldview"] .igs-ts-actions{right:max(16px,env(safe-area-inset-right,0px));}
.igs-ts-link{appearance:none;display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 4px;border:0;background:none;color:#fff;font:inherit;font-size:16px;font-weight:500;letter-spacing:.24em;text-shadow:0 1px 3px rgba(0,0,0,.85);opacity:.75;cursor:pointer;transition:opacity .18s ease;}
.igs-ts-link:hover:not(:disabled),.igs-ts-link:focus-visible{opacity:1;outline:none;}
.igs-ts-link.is-primary{opacity:1;min-height:38px;padding:0 18px;background:var(--igs-ts-block);color:var(--igs-ts-on-block);font-size:17px;font-weight:700;text-shadow:none;clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);}
.igs-ts-link.is-primary span{font-family:var(--igs-ts-en);font-size:1.2em;transition:transform .18s ease;}
.igs-ts-link.is-primary:hover span{transform:translateX(3px);}
.igs-ts-link:disabled{opacity:.4;cursor:default;}
.igs-ts-stage{position:absolute;inset:0;pointer-events:none;}
${S} .igs-ts-preview{pointer-events:none;transition:none;animation:igs-ts-fade .3s ease both;}
.igs-ts-backdrop{position:absolute;inset:0;background:#000;animation:igs-ts-fade .4s ease both;}
${S} .igs-fx-title-card{top:40%;z-index:1;pointer-events:none;}
@keyframes igs-ts-fade{from{opacity:0;}to{opacity:1;}}
@keyframes igs-ts-cut{from{opacity:0;transform:translateX(-5cqw);}to{opacity:1;transform:none;}}
@keyframes igs-ts-drop{from{transform:translateY(-100%);}to{transform:none;}}
@keyframes igs-ts-wipe{from{clip-path:inset(-60% 100% -20% 0);}to{clip-path:inset(-60% -20% -20% 0);}}
@keyframes igs-ts-up{from{opacity:0;transform:translateY(.3em);}to{opacity:1;transform:none;}}
@keyframes igs-ts-slide{from{opacity:0;transform:translateX(2.4cqw);}to{opacity:1;transform:none;}}
/* 调性：tech 保留整套机械细节；modern 去掉警示条；soft 圆角点阵；classic 直切竖格配印章；mystic 星点与菱形；dark 不铺网格、压暗色块。 */
${S}[${TONE_ATTR}="tech"]{--igs-ts-angle:12deg;--igs-ts-line:rgba(255,255,255,.12);}
${S}[${TONE_ATTR}="tech"] .igs-ts-hazard,${S}[${TONE_ATTR}="tech"] .igs-ts-slab::after{display:block;}
${S}[${TONE_ATTR}="soft"]{--igs-ts-angle:5deg;--igs-ts-pangle:4deg;--igs-ts-radius:18px;--igs-ts-title-font:"ChillRoundF","IGS Rounded",var(--igs-ts-zh);--igs-ts-title-weight:700;--igs-ts-menu-font:"ChillRoundF","IGS Rounded",var(--igs-ts-zh);--igs-ts-menu-weight:700;}
${S}[${TONE_ATTR}="soft"] .igs-ts-base{background-image:radial-gradient(circle,rgba(255,255,255,.1) 1.2px,transparent 1.8px);background-size:22px 22px;}
${S}[${TONE_ATTR}="soft"] :is(.igs-ts-sliver,.igs-ts-barcode,.igs-ts-corners){display:none;}
${S}[${TONE_ATTR}="soft"] .igs-ts-btn::before{inset:4px -6px 4px -4px;border-radius:999px;}
${S}[${TONE_ATTR}="soft"] :is(.igs-ts-close,.igs-ts-skin,.igs-ts-link.is-primary){border-radius:999px;clip-path:none;}
${S}[${TONE_ATTR}="soft"] .igs-ts-hazard{display:block;width:44px;height:6px;background:radial-gradient(circle,var(--igs-ts-block) 2px,transparent 2.5px) 0 50%/11px 6px repeat-x;}
${S}[${TONE_ATTR}="classic"]{--igs-ts-angle:0deg;--igs-ts-pangle:0deg;--igs-ts-title-font:"IGS-PangMen","Source Han Serif CN",serif;--igs-ts-menu-font:"Source Han Serif CN","Huiwen Mincho",serif;}
${S}[${TONE_ATTR}="classic"] .igs-ts-base{background-image:linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px);background-size:56px 100%;}
${S}[${TONE_ATTR}="classic"] :is(.igs-ts-sliver,.igs-ts-barcode){display:none;}
${S}[${TONE_ATTR}="classic"] .igs-ts-title{letter-spacing:.14em;}
${S}[${TONE_ATTR}="classic"] .igs-ts-slab::after{display:block;left:8cqw;right:5cqw;top:1.1cqh;bottom:auto;width:auto;height:4px;background:none;border-block:1px solid currentColor;}
${S}[${TONE_ATTR}="mystic"]{--igs-ts-angle:8deg;--igs-ts-pangle:5deg;--igs-ts-title-font:"Tsanger YuYang","LXGW Neo ZhiSong","Source Han Serif CN",serif;--igs-ts-menu-font:"Source Han Serif CN","LXGW Neo ZhiSong",serif;}
${S}[${TONE_ATTR}="mystic"] .igs-ts-base{background-image:radial-gradient(circle,rgba(255,255,255,.26) 1px,transparent 1.6px),radial-gradient(circle,rgba(255,255,255,.13) .8px,transparent 1.4px);background-size:97px 89px,53px 61px;background-position:13px 29px,41px 7px;}
${S}[${TONE_ATTR}="mystic"] :is(.igs-ts-sliver,.igs-ts-barcode){display:none;}
${S}[${TONE_ATTR}="mystic"] .igs-ts-hazard{display:block;position:relative;width:72px;height:9px;background:linear-gradient(var(--igs-ts-block),var(--igs-ts-block)) 0 50%/100% 1px no-repeat;}
${S}[${TONE_ATTR}="mystic"] .igs-ts-hazard::after{content:"";position:absolute;left:50%;top:50%;width:6px;height:6px;background:var(--igs-ts-block);transform:translate(-50%,-50%) rotate(45deg);}
${S}[${TONE_ATTR}="mystic"] .igs-ts-corners i{border-color:color-mix(in srgb,var(--igs-ts-block) 70%,transparent);}
${S}[${TONE_ATTR}="dark"]{--igs-ts-angle:4deg;--igs-ts-pangle:3deg;--igs-ts-line:transparent;--igs-ts-block:color-mix(in srgb,var(--igs-ts-cblock,var(--igs-ts-accent,#8a1c1c)) 62%,#000);--igs-ts-on-block:#f1ece4;--igs-ts-title-font:"Huiwen Mincho","Source Han Serif CN",serif;--igs-ts-menu-font:"Source Han Serif CN","Huiwen Mincho",serif;}
${S}[${TONE_ATTR}="dark"] :is(.igs-ts-sliver,.igs-ts-barcode,.igs-ts-corners){display:none;}
${S}[${TONE_ATTR}="dark"] .igs-ts-base::after{opacity:1;background:radial-gradient(ellipse 80% 70% at 70% 45%,transparent 10%,#000 100%);}
${S}[${TONE_ATTR}="dark"] .igs-ts-script{opacity:.7;}
${ARC_DOT_STYLE}
.igs-ts-arc{position:absolute;inset:0;z-index:1;width:100%;height:100%;overflow:visible;fill:none;stroke:rgba(255,255,255,.42);stroke-width:1.2;pointer-events:none;}
.igs-ts-arc path{vector-effect:non-scaling-stroke;}
.igs-ts-arc .is-tall,.igs-ts-dot.is-tall{display:none;}
.igs-ts-dot{position:absolute;z-index:1;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:50%;background:var(--igs-ts-block);box-shadow:0 0 0 3px color-mix(in srgb,var(--igs-ts-block) 22%,transparent);pointer-events:none;}
.igs-ts-dot.is-d1{width:4px;height:4px;margin:-2px 0 0 -2px;background:#fff;box-shadow:none;}
/* 细圆环只露出一段弧，两端淡出，弧上挂一颗色点。 */
.igs-ts-ring{position:absolute;z-index:1;left:calc(var(--igs-ts-cw) - var(--igs-ts-cut) * .22 - 9cqh);top:13cqh;width:18cqh;height:18cqh;border:1px solid rgba(255,255,255,.26);border-radius:50%;-webkit-mask:conic-gradient(transparent 20deg,#000 80deg 240deg,transparent 300deg);mask:conic-gradient(transparent 20deg,#000 80deg 240deg,transparent 300deg);pointer-events:none;}
.igs-ts-ring::after{content:"";position:absolute;right:-3px;top:calc(50% - 2.5px);width:5px;height:5px;border-radius:50%;background:var(--igs-ts-block);}
.igs-ts-chip{position:absolute;right:14cqw;top:-2.6cqh;width:8cqw;height:1.2cqh;background:var(--igs-ts-block);transform:skewX(calc(-1 * var(--igs-ts-angle)));}
.igs-ts-no,.igs-ts-zh{display:inline-block;transform-origin:0 75%;transition:transform .26s ${EASE},color .2s ease;}
.igs-ts-btn:focus-visible :is(.igs-ts-no),.igs-ts-btn:active:not(:disabled) :is(.igs-ts-no){transform:scale(1.45);}
.igs-ts-btn:focus-visible .igs-ts-zh,.igs-ts-btn:active:not(:disabled) .igs-ts-zh{transform:translateX(.16em) scale(1.12);}
@media (hover:hover){
  .igs-ts-btn:hover:not(:disabled) .igs-ts-no{transform:scale(1.45);}
  .igs-ts-btn:hover:not(:disabled) .igs-ts-zh{transform:translateX(.16em) scale(1.12);}
}
${S}[${TONE_ATTR}="tech"] .igs-ts-arc{stroke-dasharray:2 5;}
${S}[${TONE_ATTR}="soft"] .igs-ts-arc{stroke:color-mix(in srgb,var(--igs-ts-block) 70%,transparent);stroke-width:3;stroke-linecap:round;stroke-dasharray:.1 9;}
${S}[${TONE_ATTR}="soft"] .igs-ts-chip{border-radius:999px;transform:none;}
${S}[${TONE_ATTR}="mystic"] .igs-ts-dot{border-radius:0;transform:rotate(45deg);}
${S}[${TONE_ATTR}="mystic"] .igs-ts-slab::before{inset:0 -14cqw 0 -3cqw;transform:none;${maskOf(BOW_SIDE)}}
${S}[${TONE_ATTR}="mystic"] .igs-ts-title{letter-spacing:.08em;}
${S}[${TONE_ATTR}="dark"] .igs-ts-arc{stroke:rgba(255,255,255,.2);}
${S}[${TONE_ATTR}="dark"] .igs-ts-ring{display:none;}
/* 水墨：照水墨武侠皮肤的笔形——色块是一道干笔横扫，选中项是一笔短捺，标题旁落朱砂小印，底铺拓本石纹。 */
${S}:is([${TONE_ATTR}="ink"],[${TONE_ATTR}="classic"]){--igs-ts-block:var(--igs-ts-cmuted,var(--igs-ts-accent,#8c7a5b));--igs-ts-on-block:var(--igs-ts-cmink,var(--igs-ts-accent-ink,#101014));}
${S}:is([${TONE_ATTR}="ink"],[${TONE_ATTR}="classic"]) :is(.igs-ts-no,.igs-ts-btn.is-primary .igs-ts-btn-en,.igs-ts-mono,.igs-ts-world.is-on .igs-ts-world-en){color:color-mix(in srgb,var(--igs-ts-block) 55%,#fff);}
${S}[${TONE_ATTR}="ink"]{--igs-ts-angle:0deg;--igs-ts-pangle:0deg;--igs-ts-title-font:"IGS-PangMen","Source Han Serif CN",serif;--igs-ts-menu-font:"Source Han Serif CN","LXGW WenKai",serif;}
${S}[${TONE_ATTR}="ink"] .igs-ts-base{background-image:${WX_RUBBING};background-size:1024px 512px;}
${S}[${TONE_ATTR}="ink"] :is(.igs-ts-sliver,.igs-ts-barcode,.igs-ts-corners){display:none;}
${S}[${TONE_ATTR}="ink"] .igs-ts-edge{left:calc(var(--igs-ts-cw) - 4px);width:8px;clip-path:none;background:${wxEdge(WUXIA_MOON)} center/100% 100% no-repeat;opacity:.75;}
${S}[${TONE_ATTR}="ink"] .igs-ts-slab::before{inset:-2.4cqh -12cqw -2.4cqh -5cqw;transform:none;border-radius:0;${maskOf(WX_HSTROKE)}}
${S}[${TONE_ATTR}="ink"] .igs-ts-chip{right:10cqw;top:-3.4cqh;width:12cqw;height:2.6cqh;transform:none;${maskOf(WX_SLASH)}}
/* 古风破框：笔触收窄压在字的中下部，大字冲出笔触上沿，标签落到笔触里。 */
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-slab{display:flex;flex-direction:column;align-items:flex-start;}
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-tag{order:2;margin:.6cqh 0 0;}
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-title{font-size:calc(var(--igs-ts-title-size) * 1.32);line-height:1;text-shadow:0 2px 14px rgba(0,0,0,.35);}
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-title[data-size="xl"]{font-size:calc(var(--igs-ts-title-size) * 1.62);}
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-title[data-size="l"]{font-size:calc(var(--igs-ts-title-size) * 1.44);}
${S}[${TONE_ATTR}="ink"] .igs-ts-slab::before{inset:40% -12cqw -1.6cqh -5cqw;}
${S}[${TONE_ATTR}="classic"] .igs-ts-slab::before{inset:40% -14cqw 0 0;}
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-script{left:auto;right:5cqw;bottom:.4cqh;font-size:clamp(24px,4.6cqh,56px);opacity:.72;}
${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-chip{top:auto;bottom:-3.2cqh;}
${S}[${TONE_ATTR}="ink"] .igs-ts-btn::before{inset:3px -16px 3px -18px;${maskOf(WX_SLASH)}}
${S}[${TONE_ATTR}="ink"] .igs-ts-arc{stroke:rgba(236,231,221,.38);}
${S}[${TONE_ATTR}="ink"] .igs-ts-ring{border-color:rgba(236,231,221,.32);}
${S}[${TONE_ATTR}="ink"] .igs-ts-hazard{display:block;width:64px;height:6px;background:var(--igs-ts-block);${maskOf(WX_BAR)}}
${S}[${TONE_ATTR}="ink"] .igs-ts-title{letter-spacing:.1em;}
${S}[${TONE_ATTR}="ink"] .igs-ts-title-seal{display:inline-grid;place-items:center;width:1.7em;height:1.7em;margin-left:.5em;vertical-align:middle;font:400 max(13px,.26em)/1 "IGS-MaShanZheng","LXGW WenKai",serif;letter-spacing:0;color:#f5ece0;background:#a8382a;${maskOf(WX_SEAL_MASK_SMALL)}}
/* 底纹跟世界观走；柔和与水墨两种皮肤自带纹理，不换。 */
${S}[${WORLD_ATTR}="scifi"]:not([${TONE_ATTR}="ink"]):not([${TONE_ATTR}="soft"]) .igs-ts-base{background-image:linear-gradient(var(--igs-ts-line) 1px,transparent 1px),linear-gradient(90deg,var(--igs-ts-line) 1px,transparent 1px);background-size:22px 22px;}
${S}[${WORLD_ATTR}="apocalypse"]:not([${TONE_ATTR}="ink"]):not([${TONE_ATTR}="soft"]) .igs-ts-base{background-image:repeating-linear-gradient(45deg,var(--igs-ts-line) 0 1px,transparent 1px 16px);background-size:auto;}
${S}[${WORLD_ATTR}="fantasy"]:not([${TONE_ATTR}="ink"]):not([${TONE_ATTR}="soft"]) .igs-ts-base{background-image:repeating-linear-gradient(60deg,var(--igs-ts-line) 0 1px,transparent 1px 46px),repeating-linear-gradient(-60deg,var(--igs-ts-line) 0 1px,transparent 1px 46px);background-size:auto;}
${S}[${WORLD_ATTR}="ancient"]:not([${TONE_ATTR}="ink"]):not([${TONE_ATTR}="soft"]) .igs-ts-base,${S}[${WORLD_ATTR}="taisho"]:not([${TONE_ATTR}="ink"]):not([${TONE_ATTR}="soft"]) .igs-ts-base{background-image:linear-gradient(90deg,var(--igs-ts-line) 1px,transparent 1px,transparent 5px,var(--igs-ts-line) 5px,transparent 6px);background-size:64px 100%;}
${S}[${WORLD_ATTR}="horror"]:not([${TONE_ATTR}="ink"]):not([${TONE_ATTR}="soft"]) .igs-ts-base{background-image:none;}
/* 色块上的波点：从左往右渐显的网点，只给现代、科技、柔和三种调性。 */
.igs-ts-dots{display:none;position:absolute;z-index:-1;left:42%;right:-14cqw;top:0;bottom:0;background:radial-gradient(circle,color-mix(in srgb,var(--igs-ts-on-block) 24%,transparent) 32%,transparent 36%) 0 0/9px 9px;transform:skewX(calc(-1 * var(--igs-ts-angle)));transform-origin:0 100%;-webkit-mask:linear-gradient(90deg,transparent,#000 75%);mask:linear-gradient(90deg,transparent,#000 75%);pointer-events:none;}
:is(${S}[${TONE_ATTR}="modern"],${S}[${TONE_ATTR}="tech"],${S}[${TONE_ATTR}="soft"]) .igs-ts-dots{display:block;}
${S}[${TONE_ATTR}="tech"] .igs-ts-dots{background-size:6px 6px;}
${S}[${TONE_ATTR}="soft"] .igs-ts-dots{background:radial-gradient(circle,color-mix(in srgb,#fff 34%,transparent) 30%,transparent 34%) 0 0/16px 16px;border-radius:0 0 0 18px;}
/* 魔法世界观：圆环换成一弯发光新月，弧线上的点换成四芒星光（与魔法星夜皮肤同一笔形），星点再亮一档。 */
${S}[${WORLD_ATTR}="magic"]:not([${TONE_ATTR}="ink"]){--igs-ts-moon:#f3f1ff;}
${S}[${WORLD_ATTR}="magic"]:not([${TONE_ATTR}="ink"]) .igs-ts-base{background-image:radial-gradient(circle,rgba(243,241,255,.5) 1.1px,transparent 1.8px),radial-gradient(circle,rgba(243,241,255,.24) .8px,transparent 1.4px),radial-gradient(circle,rgba(200,190,255,.16) .7px,transparent 1.3px);background-size:97px 89px,53px 61px,31px 37px;background-position:13px 29px,41px 7px,5px 19px;}
${S}[${WORLD_ATTR}="magic"]:not([${TONE_ATTR}="ink"]) .igs-ts-ring{left:calc(var(--igs-ts-cw) - var(--igs-ts-cut) * .2 - 5cqh);top:14cqh;width:10cqh;height:10cqh;border:0;-webkit-mask:none;mask:none;box-shadow:inset -1.6cqh .8cqh 0 0 var(--igs-ts-moon);filter:drop-shadow(0 0 8px rgba(243,241,255,.55));transform:rotate(-18deg);}
${S}[${WORLD_ATTR}="magic"]:not([${TONE_ATTR}="ink"]) .igs-ts-ring::after{display:none;}
${S}[${WORLD_ATTR}="magic"]:not([${TONE_ATTR}="ink"]) .igs-ts-arc{stroke:rgba(243,241,255,.45);}
${S}[${WORLD_ATTR}="magic"]:not([${TONE_ATTR}="ink"]) .igs-ts-dot{width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:0;transform:none;box-shadow:none;background:var(--igs-ts-moon);${maskOf(MAGIC_SPARKLE_MASK, 'contain')}filter:drop-shadow(0 0 5px rgba(243,241,255,.85));}
${S}[${WORLD_ATTR}="magic"]:not([${TONE_ATTR}="ink"]) .igs-ts-dot.is-d1{width:10px;height:10px;margin:-5px 0 0 -5px;}
@container (max-aspect-ratio:1/1){
  ${S} > *{--igs-ts-cover-h:51cqh;--igs-ts-tilt:calc(100cqw * tan(var(--igs-ts-pangle)));}
  .igs-ts-cover{right:0;bottom:auto;width:auto;height:var(--igs-ts-cover-h);clip-path:polygon(0 0,100% 0,100% calc(100% - var(--igs-ts-tilt)),0 100%);}
  .igs-ts-cover-img{object-position:50% 18%;}
  .igs-ts-sliver,.igs-ts-edge{display:none;}
  .igs-ts-topbar{left:max(18px,env(safe-area-inset-left,0px));top:max(16px,env(safe-area-inset-top,0px));text-shadow:0 1px 4px rgba(0,0,0,.7);}
  .igs-ts-topbar .is-dim{display:none;}
  .igs-ts-mono{font-size:28px;}
  .igs-ts-slab{left:0;right:0;bottom:auto;top:calc(var(--igs-ts-cover-h) - var(--igs-ts-tilt) - 3cqh);padding:2.4cqh 7cqw 1cqh;}
  .igs-ts-slab::before{inset:calc(var(--igs-ts-tilt) / -2) 0;transform:skewY(calc(-1 * var(--igs-ts-pangle)));transform-origin:50% 50%;}
  .igs-ts-slab::after{right:7cqw;bottom:1.2cqh;}
  .igs-ts-script{left:4cqw;bottom:calc(100% - .2em);font-size:clamp(30px,9.4cqw,80px);}
  .igs-ts-slab-mark,.igs-ts-corners i:nth-child(1){display:none;}
  .igs-ts-arc .is-wide,.igs-ts-dot.is-wide{display:none;}
  .igs-ts-arc .is-tall,.igs-ts-dot.is-tall{display:block;}
  .igs-ts-ring{left:auto;right:-6cqw;top:24cqh;width:28cqw;height:28cqw;}
  ${S}[${WORLD_ATTR}="magic"]:not([${TONE_ATTR}="ink"]) .igs-ts-ring{left:auto;right:12cqw;top:20cqh;width:13cqw;height:13cqw;box-shadow:inset -2.2cqw 1.1cqw 0 0 var(--igs-ts-moon);}
  .igs-ts-chip{right:8cqw;top:-1.8cqh;width:16cqw;height:.9cqh;}
  .igs-ts-dots{left:38%;right:0;top:calc(var(--igs-ts-tilt) / -2);bottom:calc(var(--igs-ts-tilt) / -2);transform:skewY(calc(-1 * var(--igs-ts-pangle)));transform-origin:50% 50%;}
  ${S}[${TONE_ATTR}="ink"] .igs-ts-chip{top:auto;bottom:-1.4cqh;height:2.2cqh;}
  ${S}[${TONE_ATTR}="mystic"] .igs-ts-slab::before{inset:-2.6cqh 0 -3.6cqh;transform:none;${maskOf(WAVE_BAND)}}
  .igs-ts-tag{font-size:clamp(11px,3.2cqw,14px);gap:2px 10px;}
  .igs-ts-title{--igs-ts-title-size:min(13cqw,7cqh);margin-top:2.2cqh;rotate:-4deg;transform-origin:0 100%;}
  .igs-ts-title[data-size="xl"]{--igs-ts-title-size:min(15cqw,8cqh);}
  .igs-ts-title[data-size="m"]{--igs-ts-title-size:min(12.2cqw,6.6cqh);}
  .igs-ts-title[data-size="s"]{--igs-ts-title-size:min(7.4cqw,4.2cqh);}
  ${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-slab{top:calc(var(--igs-ts-cover-h) - var(--igs-ts-tilt) - 12cqh);padding-bottom:2.6cqh;}
  ${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-title{font-size:calc(var(--igs-ts-title-size) * 1.2);}
  ${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-title[data-size="xl"]{font-size:calc(var(--igs-ts-title-size) * 1.42);}
  ${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-title[data-size="l"]{font-size:calc(var(--igs-ts-title-size) * 1.3);}
  ${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-script{right:6cqw;bottom:calc(100% - .3em);font-size:clamp(20px,6cqw,40px);}
  ${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-title{margin-top:0;rotate:none;}
  ${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-tag{margin-bottom:.8cqh;}
  ${S}:is([${TONE_ATTR}="classic"],[${TONE_ATTR}="ink"]) .igs-ts-title[data-size="m"]{--igs-ts-title-size:min(9.8cqw,5.2cqh);}
  .igs-ts-menu{left:6cqw;right:6cqw;top:auto;bottom:calc(max(14px,env(safe-area-inset-bottom,0px)) + 34px);}
  .igs-ts-btn{min-height:max(46px,6.2cqh);}
  .igs-ts-zh{font-size:clamp(18px,5.4cqw,24px);}
  .igs-ts-btn.is-primary .igs-ts-zh{font-size:clamp(21px,6.6cqw,30px);}
  .igs-ts-foot{left:6cqw;right:6cqw;bottom:max(14px,env(safe-area-inset-bottom,0px));justify-content:space-between;}
  .igs-ts-wv-panel{width:auto;right:0;clip-path:none;background:linear-gradient(180deg,color-mix(in srgb,var(--igs-ts-deep) 92%,transparent) 0,color-mix(in srgb,var(--igs-ts-deep) 80%,transparent) 60%,transparent);}
  .igs-ts-wv-panel::after{display:none;}
  .igs-ts-pick{left:5%;top:max(64px,8%);max-width:90%;align-items:flex-start;}
  .igs-ts-world-name{font-size:20px;letter-spacing:.22em;padding:5px 0 5px 20px;}
  .igs-ts-world.is-on .igs-ts-world-name{font-size:34px;}
  .igs-ts-mark{top:6%;right:1%;transform:none;writing-mode:vertical-rl;font-size:min(20cqw,9cqh);letter-spacing:0;}
  .igs-ts-skins{padding-left:20px;}
}
@container (min-aspect-ratio:1/1) and (max-height:460px){
  ${S} > *{--igs-ts-cw:46cqw;}
  .igs-ts-script,.igs-ts-slab-mark,.igs-ts-foot,.igs-ts-topbar .is-dim,.igs-ts-ring,.igs-ts-chip{display:none;}
  .igs-ts-topbar{top:max(12px,env(safe-area-inset-top,0px));left:calc(var(--igs-ts-cw) + 4cqw);}
  .igs-ts-mono{font-size:24px;}
  .igs-ts-slab{left:0;right:calc(100% - var(--igs-ts-cw) + 2cqw);bottom:max(8cqh,env(safe-area-inset-bottom,0px));padding:2cqh 5cqw 2.4cqh max(4cqw,env(safe-area-inset-left,0px));}
  .igs-ts-slab::before{inset:0 0 0 -10cqw;}
  .igs-ts-slab::after{display:none;}
  .igs-ts-title{--igs-ts-title-size:min(12cqh,5.4cqw);}
  .igs-ts-title[data-size="xl"]{--igs-ts-title-size:min(16cqh,7cqw);}
  .igs-ts-title[data-size="m"]{--igs-ts-title-size:min(9cqh,3.8cqw);}
  .igs-ts-title[data-size="s"]{--igs-ts-title-size:min(7cqh,3cqw);}
  .igs-ts-menu{left:calc(var(--igs-ts-cw) + 4cqw);top:50%;transform:translateY(-44%);}
  .igs-ts-btn{min-height:max(36px,10cqh);}
  .igs-ts-zh{font-size:17px;}
  .igs-ts-btn.is-primary .igs-ts-zh{font-size:20px;}
  .igs-ts-pick{top:max(8px,env(safe-area-inset-top,0px));left:4%;right:4%;max-width:none;bottom:auto;align-items:flex-start;}
  .igs-ts-worlds{flex-direction:row;flex-wrap:wrap;gap:0 14px;padding-right:180px;}
  .igs-ts-world{display:contents;}
  .igs-ts-world-name{font-size:15px;letter-spacing:.2em;padding:3px 0 3px 14px;}
  .igs-ts-world.is-on .igs-ts-world-name{font-size:21px;}
  .igs-ts-world-en,.igs-ts-mark{display:none;}
  .igs-ts-skins{order:99;flex-basis:100%;padding:0 0 0 14px;}
  .igs-ts-wv-panel{width:auto;right:0;bottom:auto;height:46cqh;clip-path:none;background:linear-gradient(180deg,color-mix(in srgb,var(--igs-ts-deep) 90%,transparent),transparent);}
  .igs-ts-wv-panel::after{display:none;}
  .igs-ts-actions{top:max(4px,env(safe-area-inset-top,0px));gap:16px;}
}
@media (prefers-reduced-motion:reduce){
  ${S} *{animation-duration:.01ms!important;animation-delay:0s!important;transition:none!important;}
}
/* =====================================================================
   时尚潮流海报款 1：IGS × GINZA（暖石纸 / 暗黑特刊）
   重图像 · 轻描边 · L形纸面留白 · 手刷 IGS 刊头 · 原版取色同源专色
   ===================================================================== */
${S}:is([${TITLE_LAYOUT_ATTR}="ginza"],[${TITLE_LAYOUT_ATTR}="ginza-dark"]){
  --igs-ts-print:var(--igs-ts-cprint,color-mix(in srgb,var(--igs-ts-block) 78%,#1a1414));
  --igs-gz-paper:#eae6de;
  --igs-gz-sub:rgba(24,22,20,.56);
  --igs-gz-ink:var(--igs-ts-print);
  --igs-gz-strong:color-mix(in srgb,var(--igs-ts-print) 92%,#181010);
  --igs-gz-rule:color-mix(in srgb,var(--igs-ts-print) 22%,transparent);
  --igs-gz-colophon:rgba(255,255,255,.72);
  --igs-gz-serif:"Cormorant Garamond","Source Han Serif CN",Georgia,serif;
  font-family:"Noto Sans SC","Source Han Sans CN","PingFang SC","Microsoft YaHei",sans-serif;
}
${S}[${TITLE_LAYOUT_ATTR}="ginza-dark"]{
  --igs-gz-paper:#111216;
  --igs-gz-sub:rgba(238,236,230,.56);
  --igs-gz-ink:color-mix(in srgb,var(--igs-ts-block) 88%,#fff);
  --igs-gz-strong:color-mix(in srgb,var(--igs-ts-block) 84%,#fff);
  --igs-gz-rule:rgba(255,255,255,.14);
  --igs-gz-colophon:rgba(238,236,230,.44);
}
.igs-gz-root{position:absolute;inset:0;overflow:hidden;background:var(--igs-gz-paper);color:var(--igs-gz-ink);}
.igs-gz-photo{position:absolute;left:27.5cqw;top:9.5cqh;right:0;bottom:16.5cqh;overflow:hidden;background:var(--igs-ts-deep);}
.igs-gz-photo::after{content:"";position:absolute;top:0;right:0;bottom:0;width:44px;background:linear-gradient(270deg,rgba(10,10,14,.36),transparent);pointer-events:none;}
.igs-gz-photo.is-empty{display:flex;align-items:center;justify-content:center;background:linear-gradient(150deg,color-mix(in srgb,var(--igs-ts-block) 28%,var(--igs-ts-deep)),var(--igs-ts-deep) 78%);}
.igs-gz-empty-mono{font-family:var(--igs-gz-serif);font-size:min(32cqh,22cqw);letter-spacing:.18em;color:rgba(255,255,255,.22);}
.igs-gz-masthead{position:absolute;left:0;top:1.4cqh;z-index:6;width:27.5cqw;display:flex;justify-content:center;color:var(--igs-gz-strong);pointer-events:none;}
.igs-gz-masthead svg{display:block;width:min(21cqw,29.5cqh);height:auto;overflow:visible;}
.igs-gz-top{position:absolute;top:2.4cqh;right:5.2cqw;z-index:5;display:flex;flex-direction:column;align-items:flex-end;gap:.35cqh;text-align:right;pointer-events:none;}
.igs-gz-top-lead{font-size:clamp(12px,1.85cqh,15px);font-weight:800;letter-spacing:.06em;color:var(--igs-gz-strong);}
.igs-gz-top-meta{font-family:var(--igs-ts-en);font-size:clamp(10px,1.35cqh,12px);font-weight:500;letter-spacing:.12em;color:var(--igs-gz-ink);opacity:.84;}
.igs-gz-close{appearance:none;position:absolute;top:max(12px,2cqh);right:max(12px,1.4cqw);z-index:10;width:34px;height:34px;padding:0;border:0;background:none;color:var(--igs-gz-strong);font-family:var(--igs-ts-en);font-size:24px;font-weight:300;line-height:1;cursor:pointer;opacity:.65;transition:opacity .18s ease,transform .18s ease;}
.igs-gz-close:hover,.igs-gz-close:focus-visible{outline:none;opacity:1;transform:scale(1.1);}
.igs-gz-rail{position:absolute;left:3.4cqw;top:40cqh;width:20.7cqw;bottom:17.2cqh;z-index:6;display:flex;flex-direction:column;justify-content:space-between;}
.igs-gz-issue{display:flex;align-items:flex-end;gap:12px;}
.igs-gz-issue-num{font-family:var(--igs-ts-en);font-size:clamp(34px,6.8cqh,60px);font-weight:700;line-height:.82;letter-spacing:-.02em;color:var(--igs-gz-strong);}
.igs-gz-issue-lines{display:flex;flex-direction:column;gap:2px;padding-bottom:2px;font-family:var(--igs-ts-en);font-size:clamp(9px,1.35cqh,11px);font-weight:600;letter-spacing:.14em;line-height:1.25;text-transform:uppercase;color:var(--igs-gz-ink);}
.igs-gz-menu{display:flex;flex-direction:column;gap:.4cqh;margin:auto 0;padding:1.4cqh 0;}
.igs-gz-btn{appearance:none;position:relative;display:flex;align-items:baseline;justify-content:space-between;gap:10px;width:100%;padding:.72cqh 0;border:0;border-bottom:1px solid var(--igs-gz-rule);background:none;color:var(--igs-gz-strong);font:inherit;text-align:left;cursor:pointer;transition:padding-left .22s ${EASE},opacity .18s ease;}
.igs-gz-btn:last-child{border-bottom-color:transparent;}
.igs-gz-btn:disabled{opacity:.42;cursor:default;}
.igs-gz-btn-zh{font-size:clamp(14px,2.3cqh,19px);font-weight:600;letter-spacing:.12em;white-space:nowrap;}
.igs-gz-btn-en{font-family:var(--igs-ts-en);font-size:clamp(10px,1.4cqh,12px);font-weight:400;letter-spacing:.18em;opacity:.56;text-transform:uppercase;white-space:nowrap;transition:opacity .2s ease,transform .2s ease;}
.igs-gz-btn.is-primary{padding:.9cqh 0 1cqh;border-bottom:1.5px solid var(--igs-gz-strong);}
.igs-gz-btn.is-primary .igs-gz-btn-zh{font-size:clamp(19px,3.2cqh,26px);font-weight:900;letter-spacing:.14em;}
.igs-gz-btn.is-primary .igs-gz-btn-en{opacity:1;font-weight:700;}
.igs-gz-btn:hover:not(:disabled),.igs-gz-btn:focus-visible{outline:none;padding-left:10px;}
.igs-gz-btn:hover:not(:disabled) .igs-gz-btn-en,.igs-gz-btn:focus-visible .igs-gz-btn-en{opacity:1;transform:translateX(-2px);}
.igs-gz-btn:hover:not(:disabled)::after,.igs-gz-btn:focus-visible::after{content:"";position:absolute;left:0;top:50%;width:4px;height:4px;border-radius:50%;background:var(--igs-gz-strong);transform:translateY(-50%);}
.igs-gz-note{display:flex;flex-direction:column;gap:2px;}
.igs-gz-note-main{font-family:var(--igs-ts-en);font-size:clamp(12px,1.9cqh,15px);font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--igs-gz-strong);}
.igs-gz-note-sub{font-size:clamp(10px,1.45cqh,12px);font-weight:600;letter-spacing:.06em;color:var(--igs-gz-ink);opacity:.8;}
.igs-gz-colophon{position:absolute;right:10px;top:11.5cqh;bottom:18cqh;z-index:7;writing-mode:vertical-rl;display:flex;justify-content:space-between;font-family:var(--igs-ts-en);font-size:9px;font-weight:500;letter-spacing:.18em;color:var(--igs-gz-colophon);pointer-events:none;}
.igs-gz-bottom{position:absolute;left:3.4cqw;right:3.4cqw;bottom:0;height:16.5cqh;z-index:6;display:flex;align-items:center;justify-content:space-between;gap:24px;}
.igs-gz-title{font-weight:900;line-height:1.04;letter-spacing:.03em;color:var(--igs-gz-strong);font-size:clamp(28px,7.6cqh,66px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.igs-gz-title[data-size="xl"]{font-size:clamp(36px,8.8cqh,76px);letter-spacing:.08em;}
.igs-gz-title[data-size="m"]{font-size:clamp(24px,6.2cqh,52px);}
.igs-gz-title[data-size="s"]{font-size:clamp(19px,4.3cqh,36px);white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;}
.igs-gz-stamp{flex:none;text-align:right;font-family:var(--igs-gz-serif);font-style:italic;font-size:clamp(13px,2.2cqh,18px);letter-spacing:.04em;color:var(--igs-gz-sub);white-space:nowrap;}
.igs-gz-mobile-menu{display:none;}
${S}[${PHASE_ATTR}="wait"] :is(.igs-gz-photo,.igs-gz-masthead,.igs-gz-rail,.igs-gz-bottom,.igs-gz-top){opacity:0;}
${S}[${PHASE_ATTR}="intro"] .igs-gz-photo{animation:igs-ts-fade .55s ease both;}
${S}[${PHASE_ATTR}="intro"] .igs-gz-masthead{animation:igs-ts-up .5s ${EASE} .1s both;}
${S}[${PHASE_ATTR}="intro"] :is(.igs-gz-rail,.igs-gz-bottom,.igs-gz-top){animation:igs-ts-fade .5s ease .18s both;}

/* =====================================================================
   时尚潮流海报款 2：IGS × 032c（奢牌罗马 Cinzel 刊头）
   100% 满出血大片 · 左缘实体书脊色带 · Cinzel 罗马刊头 · 无框演职员表目录
   ===================================================================== */
${S}[${TITLE_LAYOUT_ATTR}="032c"]{
  --igs-z-spine-w:26px;
  --igs-z-serif:"Cormorant Garamond","Source Han Serif CN",Georgia,serif;
  --igs-z-cinzel:"Cinzel","Cormorant Garamond",Georgia,serif;
  color:#fff;
  font-family:"Noto Sans SC","Source Han Sans CN","PingFang SC","Microsoft YaHei",sans-serif;
}
.igs-z-root{position:absolute;inset:0;overflow:hidden;background:var(--igs-ts-deep);}
.igs-z-photo{position:absolute;top:0;right:0;bottom:0;left:var(--igs-z-spine-w);overflow:hidden;background:var(--igs-ts-deep);}
.igs-z-photo.is-empty{background:radial-gradient(ellipse at 50% 35%,color-mix(in srgb,var(--igs-ts-block) 28%,var(--igs-ts-deep)),var(--igs-ts-deep) 78%);}
.igs-z-scrim-top{position:absolute;top:0;left:var(--igs-z-spine-w);right:0;height:36cqh;background:linear-gradient(180deg,rgba(8,9,12,.38) 0%,rgba(8,9,12,.08) 58%,transparent 100%);pointer-events:none;}
.igs-z-scrim-bottom{position:absolute;bottom:0;left:var(--igs-z-spine-w);right:0;height:52cqh;background:linear-gradient(0deg,color-mix(in srgb,var(--igs-ts-deep) 92%,#050608) 0%,color-mix(in srgb,var(--igs-ts-deep) 60%,transparent) 48%,transparent 100%);pointer-events:none;}
.igs-z-spine{position:absolute;left:0;top:0;bottom:0;width:var(--igs-z-spine-w);z-index:8;background:var(--igs-ts-block);color:var(--igs-ts-on-block);display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:20px 0;box-shadow:inset -1px 0 0 rgba(0,0,0,.22),2px 0 12px rgba(0,0,0,.26);pointer-events:none;}
.igs-z-spine-txt{writing-mode:vertical-rl;transform:rotate(180deg);font-family:var(--igs-ts-en);font-size:10px;font-weight:600;letter-spacing:.26em;text-transform:uppercase;opacity:.86;white-space:nowrap;}
.igs-z-masthead{position:absolute;top:1.4cqh;left:calc(var(--igs-z-spine-w) + 2.4cqw);right:2.4cqw;z-index:5;display:flex;flex-direction:column;align-items:center;pointer-events:none;}
.igs-z-masthead-word{font-family:var(--igs-z-cinzel);font-size:clamp(72px,23.5cqh,194px);font-weight:700;line-height:.84;letter-spacing:.22em;padding-left:.22em;color:rgba(238,240,244,.88);text-transform:uppercase;white-space:nowrap;}
.igs-z-tagline{margin-top:1cqh;font-family:var(--igs-z-serif);font-size:clamp(13px,2.4cqh,22px);font-weight:400;letter-spacing:.06em;color:rgba(255,255,255,.92);text-shadow:0 2px 14px rgba(0,0,0,.55);text-align:center;white-space:nowrap;}
.igs-z-close{appearance:none;position:absolute;top:max(12px,env(safe-area-inset-top,0px));right:max(14px,env(safe-area-inset-right,0px));z-index:12;width:36px;height:36px;padding:0;border:0;background:none;color:rgba(255,255,255,.78);font-family:var(--igs-ts-en);font-size:26px;font-weight:300;line-height:1;cursor:pointer;transition:color .18s ease,transform .18s ease;}
.igs-z-close:hover,.igs-z-close:focus-visible{outline:none;color:#fff;transform:scale(1.1);}
.igs-z-dock{position:absolute;left:calc(var(--igs-z-spine-w) + 5cqw);right:5cqw;bottom:13.2cqh;z-index:7;display:flex;flex-direction:column;align-items:center;text-align:center;gap:2cqh;}
.igs-z-title-wrap{display:flex;flex-direction:column;align-items:center;gap:.7cqh;}
.igs-z-kicker{display:inline-flex;align-items:center;gap:10px;font-family:var(--igs-ts-en);font-size:clamp(10px,1.45cqh,12px);font-weight:500;letter-spacing:.26em;text-transform:uppercase;color:rgba(255,255,255,.74);}
.igs-z-kicker-dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--igs-ts-block);}
.igs-z-title{font-size:clamp(28px,6.4cqh,58px);font-weight:900;line-height:1.08;letter-spacing:.08em;color:#fff;text-shadow:0 4px 24px rgba(0,0,0,.45);}
.igs-z-title[data-size="xl"]{font-size:clamp(36px,7.6cqh,68px);letter-spacing:.14em;}
.igs-z-title[data-size="m"]{font-size:clamp(24px,5.4cqh,48px);}
.igs-z-title[data-size="s"]{font-size:clamp(19px,3.8cqh,34px);max-width:24em;}
.igs-z-menu{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 24px;max-width:84cqw;}
.igs-z-btn{appearance:none;position:relative;display:inline-flex;align-items:baseline;gap:7px;padding:6px 10px;border:0;background:none;color:rgba(255,255,255,.88);font:inherit;cursor:pointer;transition:color .18s ease,transform .18s ease,filter .18s ease;}
.igs-z-btn:disabled{opacity:.42;cursor:default;}
.igs-z-btn-zh{font-size:clamp(14px,2.35cqh,19px);font-weight:800;letter-spacing:.12em;white-space:nowrap;}
.igs-z-btn-by{font-family:var(--igs-z-serif);font-style:italic;font-size:clamp(11px,1.7cqh,14px);opacity:.6;}
.igs-z-btn-en{font-family:var(--igs-ts-en);font-size:clamp(11px,1.65cqh,14px);font-weight:500;letter-spacing:.18em;text-transform:uppercase;opacity:.72;white-space:nowrap;}
.igs-z-btn.is-primary{padding:8px 22px;background:var(--igs-ts-block);color:var(--igs-ts-on-block);}
.igs-z-btn.is-primary .igs-z-btn-zh{font-size:clamp(16px,2.6cqh,21px);font-weight:900;}
.igs-z-btn.is-primary .igs-z-btn-by,.igs-z-btn.is-primary .igs-z-btn-en{opacity:.86;}
.igs-z-btn:not(.is-primary):hover:not(:disabled),.igs-z-btn:not(.is-primary):focus-visible{outline:none;color:#fff;transform:translateY(-2px);}
.igs-z-btn:not(.is-primary):hover:not(:disabled)::after,.igs-z-btn:not(.is-primary):focus-visible::after{content:"";position:absolute;left:10px;right:10px;bottom:1px;height:2px;background:var(--igs-ts-block);}
.igs-z-btn.is-primary:hover:not(:disabled),.igs-z-btn.is-primary:focus-visible{outline:none;filter:brightness(1.08);transform:translateY(-2px);}
.igs-z-foot{position:absolute;left:calc(var(--igs-z-spine-w) + 2.4cqw);right:2.4cqw;bottom:max(10px,2.2cqh);z-index:7;display:flex;align-items:flex-end;justify-content:space-between;pointer-events:none;}
.igs-z-bc-wrap{display:flex;flex-direction:column;gap:4px;}
.igs-z-bc-card{display:inline-flex;flex-direction:column;padding:4px 6px 3px;background:rgba(255,255,255,.94);color:#101014;width:fit-content;}
.igs-z-bc-bars{display:block;width:${BARCODE.width}px;height:18px;background:${BARCODE.image};}
.igs-z-bc-num{display:flex;justify-content:space-between;gap:8px;margin-top:2px;font-family:var(--igs-ts-en);font-size:7.5px;letter-spacing:.14em;}
.igs-z-col-l,.igs-z-col-r{font-family:var(--igs-z-serif);font-size:clamp(10px,1.45cqh,12px);letter-spacing:.04em;color:rgba(255,255,255,.74);}
.igs-z-col-r{text-align:right;}
${S}[${PHASE_ATTR}="wait"] :is(.igs-z-photo,.igs-z-spine,.igs-z-masthead,.igs-z-dock,.igs-z-foot){opacity:0;}
${S}[${PHASE_ATTR}="intro"] .igs-z-photo{animation:igs-ts-fade .55s ease both;}
${S}[${PHASE_ATTR}="intro"] .igs-z-spine{animation:igs-ts-drop .5s ${EASE} .08s both;}
${S}[${PHASE_ATTR}="intro"] .igs-z-masthead{animation:igs-ts-up .5s ${EASE} .14s both;}
${S}[${PHASE_ATTR}="intro"] :is(.igs-z-dock,.igs-z-foot){animation:igs-ts-fade .5s ease .22s both;}

/* =====================================================================
   日系温柔文艺（100%无边框满出血 · 默认柔暗雾 · 纯汉字三层虚化柔影）
   ===================================================================== */
${S}[${TITLE_LAYOUT_ATTR}="literary"]{
  --igs-lit-zh:"Huiwen Mincho","Source Han Serif CN","Songti SC",serif;
  --igs-lit-en:"Cormorant Garamond",Georgia,serif;
  --igs-lit-ink:#faf8f4;
  --igs-lit-sub:rgba(250,248,244,.92);
  --igs-lit-faint:rgba(250,248,244,.62);
  --igs-lit-muted:var(--igs-ts-cmuted,#7c645e);
  --igs-lit-accent:color-mix(in srgb,var(--igs-lit-muted) 48%,#faf8f4);
  --igs-lit-accent-line:color-mix(in srgb,var(--igs-ts-block) 68%,#faf8f4);
  --igs-lit-seal-bg:color-mix(in srgb,var(--igs-lit-muted) 72%,#221e1c);
  --igs-lit-rule:rgba(250,248,244,.34);
  --igs-lit-veil:color-mix(in srgb,var(--igs-ts-deep) 74%,#0c0e12);
  --igs-lit-sh-btn:0 1px 4px rgba(6,8,12,.74),0 3px 14px rgba(6,8,12,.64),0 0 28px rgba(6,8,12,.56);
  --igs-lit-sh-pri:0 1px 5px rgba(6,8,12,.8),0 4px 18px rgba(6,8,12,.68),0 0 26px color-mix(in srgb,var(--igs-ts-block) 34%,rgba(6,8,12,.5));
  --igs-lit-sh:0 2px 18px rgba(8,10,14,.52),0 0 28px rgba(8,10,14,.26);
  --igs-lit-sh-soft:0 1px 14px rgba(8,10,14,.48),0 0 22px rgba(8,10,14,.22);
  color:var(--igs-lit-ink);
  font-family:var(--igs-lit-zh);
}
.igs-lit-root{position:absolute;inset:0;overflow:hidden;background:var(--igs-ts-deep);}
.igs-lit-photo{position:absolute;inset:0;overflow:hidden;background:var(--igs-ts-deep);}
.igs-lit-photo .igs-ts-cover-img{object-position:50% 18%;}
.igs-lit-photo.is-empty{display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 36%,color-mix(in srgb,var(--igs-lit-muted) 26%,var(--igs-ts-deep)),var(--igs-ts-deep) 80%);}
.igs-lit-empty-mono{font-family:var(--igs-lit-en);font-size:min(30cqh,22cqw);letter-spacing:.28em;color:rgba(250,248,244,.16);}
.igs-lit-veil-bot{position:absolute;inset:0;pointer-events:none;background:linear-gradient(0deg,color-mix(in srgb,var(--igs-lit-veil) 72%,transparent) 0%,color-mix(in srgb,var(--igs-lit-veil) 40%,transparent) 18%,color-mix(in srgb,var(--igs-lit-veil) 12%,transparent) 36%,transparent 52%);}
.igs-lit-veil-side{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 35% 74% at 94% 34%,color-mix(in srgb,var(--igs-lit-veil) 48%,transparent) 0%,color-mix(in srgb,var(--igs-lit-veil) 18%,transparent) 52%,transparent 100%),radial-gradient(ellipse 44% 28% at 11% 4%,color-mix(in srgb,var(--igs-lit-veil) 44%,transparent) 0%,color-mix(in srgb,var(--igs-lit-veil) 16%,transparent) 55%,transparent 100%);}
.igs-lit-brand{position:absolute;left:4.4cqw;top:max(14px,4.2cqh);z-index:6;display:flex;align-items:center;gap:10px;pointer-events:none;text-shadow:var(--igs-lit-sh-soft);}
.igs-lit-brand-dot{width:5px;height:5px;border-radius:50%;background:var(--igs-lit-accent);flex:none;opacity:.92;}
.igs-lit-brand-mark{font-family:var(--igs-lit-en);font-size:clamp(13px,2.05cqh,17px);font-weight:500;letter-spacing:.28em;color:var(--igs-lit-ink);line-height:1;}
.igs-lit-brand-rule{width:22px;height:1px;background:var(--igs-lit-rule);flex:none;}
.igs-lit-brand-sub{font-family:var(--igs-lit-en);font-style:italic;font-size:clamp(11px,1.65cqh,14px);letter-spacing:.12em;color:var(--igs-lit-sub);white-space:nowrap;}
.igs-lit-brand-zh{font-family:var(--igs-lit-zh);font-size:clamp(10.5px,1.45cqh,12.5px);letter-spacing:.22em;color:var(--igs-lit-sub);margin-left:2px;white-space:nowrap;}
.igs-lit-close{appearance:none;position:absolute;top:max(12px,3.1cqh);right:max(12px,2.2cqw);z-index:10;width:36px;height:36px;padding:0;border:0;background:none;color:var(--igs-lit-sub);font-family:var(--igs-lit-en);font-size:25px;font-weight:300;line-height:1;cursor:pointer;text-shadow:var(--igs-lit-sh-soft);transition:color .22s ease,transform .22s ease;}
.igs-lit-close:hover,.igs-lit-close:focus-visible{outline:none;color:var(--igs-lit-ink);transform:scale(1.08);}
.igs-lit-stage{position:absolute;right:5.4cqw;top:11.2cqh;z-index:6;display:flex;flex-direction:row-reverse;align-items:flex-start;gap:1.5cqw;max-height:62cqh;pointer-events:none;}
.igs-lit-vmeta{writing-mode:vertical-rl;text-orientation:mixed;display:flex;align-items:center;gap:10px;padding-top:4px;color:var(--igs-lit-sub);text-shadow:var(--igs-lit-sh-soft);}
.igs-lit-vdot{width:4px;height:4px;border-radius:50%;background:var(--igs-lit-accent);flex:none;}
.igs-lit-vworld{font-family:var(--igs-lit-zh);font-size:clamp(11px,1.55cqh,13.5px);font-weight:400;letter-spacing:.26em;white-space:nowrap;}
.igs-lit-vline{width:1px;height:22px;background:var(--igs-lit-rule);flex:none;}
.igs-lit-vskin{font-family:var(--igs-lit-zh);font-size:clamp(10.5px,1.45cqh,12.5px);letter-spacing:.24em;color:var(--igs-lit-faint);white-space:nowrap;}
.igs-lit-title{writing-mode:vertical-rl;text-orientation:upright;text-wrap:balance;font-family:var(--igs-lit-zh);font-weight:400;color:var(--igs-lit-ink);letter-spacing:.22em;line-height:1.48;max-height:58cqh;font-size:clamp(27px,4.9cqh,44px);text-shadow:var(--igs-lit-sh);}
.igs-lit-title[data-size="xl"]{font-size:clamp(34px,6.2cqh,56px);letter-spacing:.28em;}
.igs-lit-title[data-size="m"]{font-size:clamp(23px,4.1cqh,36px);letter-spacing:.2em;line-height:1.56;max-height:40cqh;}
.igs-lit-title[data-size="s"]{font-size:clamp(20px,3.45cqh,30px);letter-spacing:.16em;line-height:1.62;max-height:39cqh;}
.igs-lit-bar{position:absolute;left:4.4cqw;right:4.4cqw;bottom:max(14px,4.1cqh);z-index:7;display:flex;align-items:baseline;justify-content:space-between;gap:20px;}
.igs-lit-menu{display:flex;flex-wrap:wrap;align-items:center;gap:8px 2.4cqw;}
.igs-lit-btn{appearance:none;position:relative;display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:6px 2px;border:0;background:none;color:var(--igs-lit-sub);font-family:var(--igs-lit-zh);text-align:left;cursor:pointer;text-shadow:var(--igs-lit-sh-btn);transition:color .24s ease,transform .22s ease;}
.igs-lit-btn:disabled{opacity:.42;cursor:default;}
.igs-lit-btn-dot{width:6px;height:6px;border-radius:50%;background:var(--igs-lit-accent-line);box-shadow:0 0 10px color-mix(in srgb,var(--igs-lit-accent-line) 65%,transparent);flex:none;transition:transform .24s ease;}
.igs-lit-btn-zh{font-size:clamp(15px,2.25cqh,18.5px);font-weight:400;letter-spacing:.16em;line-height:1.2;white-space:nowrap;transition:letter-spacing .24s ease;}
.igs-lit-btn-arrow{font-family:var(--igs-lit-en);font-size:clamp(15px,2.2cqh,19px);line-height:1;color:var(--igs-lit-accent-line);transition:transform .26s ${EASE};}
.igs-lit-btn.is-primary{padding:6px 4px 6px 0;margin-right:.35cqw;color:var(--igs-lit-ink);gap:10px;text-shadow:var(--igs-lit-sh-pri);}
.igs-lit-btn.is-primary .igs-lit-btn-zh{font-size:clamp(19.5px,3.1cqh,25px);letter-spacing:.24em;}
.igs-lit-btn.is-primary .igs-lit-btn-arrow{margin-left:2px;}
.igs-lit-sep{width:3px;height:3px;border-radius:50%;background:var(--igs-lit-rule);opacity:.72;margin-right:.2cqw;pointer-events:none;}
.igs-lit-btn::after{content:"";position:absolute;left:0;right:0;bottom:2px;height:1px;background:var(--igs-lit-accent-line);transform:scaleX(0);transform-origin:0 50%;opacity:.9;transition:transform .28s ${EASE};}
.igs-lit-btn.is-primary::after{left:16px;}
.igs-lit-btn:hover:not(:disabled),.igs-lit-btn:focus-visible{outline:none;color:var(--igs-lit-ink);transform:translateY(-1px);}
.igs-lit-btn:hover:not(:disabled) .igs-lit-btn-zh,.igs-lit-btn:focus-visible .igs-lit-btn-zh{letter-spacing:.22em;}
.igs-lit-btn.is-primary:hover:not(:disabled) .igs-lit-btn-dot,.igs-lit-btn.is-primary:focus-visible .igs-lit-btn-dot{transform:scale(1.25);}
.igs-lit-btn.is-primary:hover:not(:disabled) .igs-lit-btn-zh,.igs-lit-btn.is-primary:focus-visible .igs-lit-btn-zh{letter-spacing:.28em;}
.igs-lit-btn.is-primary:hover:not(:disabled) .igs-lit-btn-arrow,.igs-lit-btn.is-primary:focus-visible .igs-lit-btn-arrow{transform:translateX(5px);}
.igs-lit-btn:hover:not(:disabled)::after,.igs-lit-btn:focus-visible::after{transform:scaleX(1);}
.igs-lit-colophon{flex:none;display:flex;align-items:center;gap:10px;pointer-events:none;text-shadow:var(--igs-lit-sh-soft);}
.igs-lit-col-txt{font-family:var(--igs-lit-en);font-style:italic;font-size:clamp(11px,1.55cqh,13.5px);letter-spacing:.14em;color:var(--igs-lit-faint);white-space:nowrap;}
.igs-lit-seal{width:19px;height:19px;border-radius:2px;background:var(--igs-lit-seal-bg);color:#faf8f4;display:inline-flex;align-items:center;justify-content:center;font-family:var(--igs-lit-zh);font-size:10px;line-height:1;opacity:.88;text-shadow:none;}
.igs-lit-mfoot{display:none;}
${S}[${PHASE_ATTR}="wait"] :is(.igs-lit-photo,.igs-lit-brand,.igs-lit-stage,.igs-lit-bar){opacity:0;}
${S}[${PHASE_ATTR}="intro"] .igs-lit-photo{animation:igs-ts-fade .6s ease both;}
${S}[${PHASE_ATTR}="intro"] .igs-lit-stage{animation:igs-ts-fade .55s ease .14s both;}
${S}[${PHASE_ATTR}="intro"] :is(.igs-lit-brand,.igs-lit-bar){animation:igs-ts-fade .5s ease .24s both;}

@container (max-aspect-ratio:1/1){
  .igs-gz-photo{left:24cqw;top:16.8cqh;right:0;bottom:32.6cqh;}
  .igs-gz-masthead{left:3.2cqw;top:1.2cqh;width:26cqw;justify-content:flex-start;}
  .igs-gz-masthead svg{width:100%;}
  .igs-gz-top{top:2.4cqh;right:11cqw;left:32cqw;}
  .igs-gz-top-lead{font-size:clamp(11px,3.1cqw,14px);}
  .igs-gz-top-meta{font-size:clamp(8.5px,2.2cqw,10.5px);line-height:1.35;}
  .igs-gz-close{top:1.4cqh;right:2.2cqw;}
  .igs-gz-rail{left:3.6cqw;top:24cqh;width:18.5cqw;bottom:33.2cqh;}
  .igs-gz-issue{flex-direction:column;align-items:flex-start;gap:4px;}
  .igs-gz-issue-num{font-size:clamp(32px,10.6cqw,44px);}
  .igs-gz-issue-lines{font-size:8.5px;letter-spacing:.08em;}
  .igs-gz-rail .igs-gz-menu{display:none;}
  .igs-gz-note-main{font-size:9.5px;letter-spacing:.06em;line-height:1.25;}
  .igs-gz-note-sub{font-size:8.5px;line-height:1.3;}
  .igs-gz-colophon{top:18cqh;bottom:34cqh;right:6px;font-size:8px;}
  .igs-gz-bottom{left:4.6cqw;right:4.6cqw;top:67.8cqh;bottom:max(10px,2.2cqh);height:auto;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:1.2cqh;}
  .igs-gz-title{flex:none;overflow:visible;font-size:clamp(24px,8.2cqw,36px);line-height:1.12;padding-top:.5cqh;}
  .igs-gz-title[data-size="xl"]{font-size:clamp(30px,10cqw,44px);}
  .igs-gz-title[data-size="m"]{font-size:clamp(21px,7cqw,31px);}
  .igs-gz-title[data-size="s"]{font-size:clamp(17px,5cqw,23px);}
  .igs-gz-stamp{display:none;}
  .igs-gz-mobile-menu{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.35cqh 5cqw;padding-top:.7cqh;border-top:1px solid var(--igs-gz-rule);}
  .igs-gz-mobile-menu .igs-gz-btn{padding:.95cqh 0;}
  .igs-gz-mobile-menu .igs-gz-btn.is-primary{grid-column:1/-1;padding:.85cqh 0 1.05cqh;}
  .igs-gz-mobile-menu .igs-gz-btn-zh{font-size:clamp(13.5px,3.8cqw,16px);}
  .igs-gz-mobile-menu .igs-gz-btn.is-primary .igs-gz-btn-zh{font-size:clamp(18px,5.4cqw,22px);}

  ${S}[${TITLE_LAYOUT_ATTR}="032c"]{--igs-z-spine-w:15px;}
  .igs-z-spine{padding:16px 0;}
  .igs-z-spine-txt{font-size:8px;letter-spacing:.22em;}
  .igs-z-masthead{top:2.2cqh;left:calc(var(--igs-z-spine-w) + 3cqw);right:3cqw;}
  .igs-z-masthead-word{font-size:clamp(64px,26cqw,124px);letter-spacing:.2em;padding-left:.2em;}
  .igs-z-tagline{margin-top:1.2cqh;font-size:clamp(11px,3.2cqw,14px);white-space:normal;max-width:88%;line-height:1.3;}
  .igs-z-scrim-bottom{height:55cqh;}
  .igs-z-dock{left:calc(var(--igs-z-spine-w) + 5cqw);right:5cqw;bottom:11.4cqh;gap:1.7cqh;}
  .igs-z-title{font-size:clamp(24px,8cqw,34px);}
  .igs-z-title[data-size="xl"]{font-size:clamp(30px,10cqw,42px);}
  .igs-z-title[data-size="m"]{font-size:clamp(21px,6.8cqw,30px);}
  .igs-z-title[data-size="s"]{font-size:clamp(16px,4.9cqw,22px);}
  .igs-z-menu{max-width:100%;gap:6px 14px;}
  .igs-z-btn{padding:5px 6px;}
  .igs-z-btn.is-primary{flex:0 0 76%;margin:0 12% 4px;justify-content:center;padding:9px 20px;}
  .igs-z-btn-zh{font-size:14px;}
  .igs-z-btn-by{display:none;}
  .igs-z-btn-en{font-size:10.5px;letter-spacing:.14em;}
  .igs-z-foot{left:calc(var(--igs-z-spine-w) + 4cqw);right:4cqw;bottom:max(10px,2cqh);}
  .igs-z-bc-bars{height:15px;}
  .igs-z-col-l,.igs-z-col-r{font-size:9.5px;}

  .igs-lit-veil-side{background:linear-gradient(180deg,color-mix(in srgb,var(--igs-lit-veil) 38%,transparent) 0%,transparent 16%);}
  .igs-lit-veil-bot{background:linear-gradient(0deg,color-mix(in srgb,var(--igs-lit-veil) 78%,transparent) 0%,color-mix(in srgb,var(--igs-lit-veil) 48%,transparent) 24%,color-mix(in srgb,var(--igs-lit-veil) 14%,transparent) 38%,transparent 48%);}
  .igs-lit-brand{left:5.5cqw;top:max(12px,2.6cqh);gap:8px;}
  .igs-lit-brand-mark{font-size:13px;letter-spacing:.24em;}
  .igs-lit-brand-rule{width:14px;}
  .igs-lit-brand-sub{font-size:11px;letter-spacing:.16em;}
  .igs-lit-brand-zh{display:none;}
  .igs-lit-close{top:max(10px,1.7cqh);right:3.2cqw;font-size:24px;}
  .igs-lit-stage{right:6cqw;left:6cqw;top:auto;bottom:24.4cqh;max-height:none;flex-direction:column;align-items:center;text-align:center;gap:.85cqh;}
  .igs-lit-vmeta{writing-mode:horizontal-tb;justify-content:center;padding-top:0;gap:8px;}
  .igs-lit-vworld,.igs-lit-vskin{font-size:11px;letter-spacing:.22em;}
  .igs-lit-vline{width:16px;height:1px;}
  .igs-lit-title{writing-mode:horizontal-tb;text-orientation:mixed;max-height:none;font-size:clamp(23px,7.2cqw,30px);letter-spacing:.18em;padding-left:.18em;line-height:1.32;}
  .igs-lit-title[data-size="xl"]{font-size:clamp(28px,8.8cqw,36px);letter-spacing:.26em;padding-left:.26em;}
  .igs-lit-title[data-size="m"]{font-size:clamp(21px,6.2cqw,26px);letter-spacing:.14em;padding-left:.14em;}
  .igs-lit-title[data-size="s"]{font-size:clamp(17.5px,5cqw,22px);letter-spacing:.1em;padding-left:.1em;max-width:16em;}
  .igs-lit-bar{left:5cqw;right:5cqw;bottom:max(12px,2.5cqh);flex-direction:column;align-items:center;gap:1.05cqh;}
  .igs-lit-menu{width:100%;max-width:312px;justify-content:center;align-items:center;gap:4px 26px;}
  .igs-lit-sep,.igs-lit-colophon{display:none;}
  .igs-lit-btn{justify-content:center;text-align:center;min-height:42px;padding:6px 4px;}
  .igs-lit-btn-zh{font-size:15px;letter-spacing:.16em;padding-left:.16em;}
  .igs-lit-btn.is-primary{flex:0 0 100%;margin:0 0 4px;padding:6px 0;min-height:46px;justify-content:center;gap:12px;}
  .igs-lit-btn.is-primary .igs-lit-btn-zh{font-size:19.5px;letter-spacing:.28em;padding-left:.28em;}
  .igs-lit-btn.is-primary .igs-lit-btn-arrow{font-size:16px;margin-left:0;}
  .igs-lit-btn.is-primary::after{left:28%;right:28%;}
  .igs-lit-mfoot{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:.4cqh;pointer-events:none;text-shadow:var(--igs-lit-sh-soft);}
  .igs-lit-mfoot-txt{font-family:var(--igs-lit-en);font-style:italic;font-size:10.5px;letter-spacing:.14em;color:var(--igs-lit-faint);}
  .igs-lit-mfoot .igs-lit-seal{width:15px;height:15px;font-size:8.5px;}
}
@container (min-aspect-ratio:1/1) and (max-height:460px){
  .igs-gz-top,.igs-gz-note,.igs-gz-stamp,.igs-gz-colophon{display:none;}
  .igs-gz-photo{top:4cqh;bottom:15cqh;}
  .igs-gz-masthead{width:min(22cqw,28cqh);top:1.5cqh;}
  .igs-gz-rail{top:29cqh;bottom:15cqh;}
  .igs-gz-issue{display:none;}
  .igs-gz-bottom{height:15cqh;}
  .igs-gz-title{font-size:clamp(20px,8cqh,38px);}

  .igs-z-tagline,.igs-z-foot{display:none;}
  .igs-z-masthead-word{font-size:clamp(46px,22cqh,104px);}
  .igs-z-dock{bottom:6cqh;gap:1.4cqh;}
  .igs-z-title{font-size:clamp(20px,8cqh,36px);}

  .igs-lit-brand-zh,.igs-lit-colophon{display:none;}
  .igs-lit-stage{top:6cqh;max-height:56cqh;}
  .igs-lit-title{font-size:clamp(20px,5.6cqh,32px);max-height:54cqh;}
  .igs-lit-bar{bottom:2.5cqh;}
  .igs-lit-menu{gap:6px 1.8cqw;}
}
`;

export const TITLE_SCREEN_STYLE_TEXT = [BASE_STYLE.trim(), ...DIALOG_SKIN_CHOICES.map(([skin]) => themeRules(skin))].join('\n');

// 含已登记 DLC 皮肤的主界面样式；登记表没变就复用上次的结果。
// 旧内核兜底：安卓系统 WebView 低于 105 不认容器单位（cqw/cqh）和 @container，低于 111 不认 tan()。
// 不认时整页的位置、宽高、字号都会失效（封面宽度成 0、菜单堆在左上角）。
// 做法：容器单位换成「JS 量出来的像素变量 × 数值」，@container 换成视口 @media，tan() 换成 JS 算好的数值变量。
function cssSupports(prop, value) {
    try {
        return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports(prop, value);
    } catch {
        return true;
    }
}
const LEGACY_NO_CQ = !cssSupports('width', '1cqw');
const LEGACY_NO_TAN = !cssSupports('width', 'calc(1px * tan(1deg))');

function legacyStyleText(text) {
    let out = text;
    if (LEGACY_NO_CQ) {
        out = out
            .replace(/@container\s*\(/g, '@media (')
            .replace(/(-?\d*\.?\d+)cq(w|h|min|max)\b/g, (_, n, unit) => `calc(var(--igs-cq${unit}) * ${n})`);
    }
    if (LEGACY_NO_TAN) {
        out = out.replace(/tan\(var\(--igs-ts-angle\)\)/g, 'var(--igs-ts-tan-a)').replace(/tan\(var\(--igs-ts-pangle\)\)/g, 'var(--igs-ts-tan-p)');
    }
    return out;
}

// 旧内核下把图层尺寸（1% 的像素值）和斜切角的正切写到图层上；新内核什么也不做。
function syncLegacyUnits(layer) {
    if (!layer || (!LEGACY_NO_CQ && !LEGACY_NO_TAN)) return;
    const style = layer.style;
    if (LEGACY_NO_CQ) {
        const w = (layer.clientWidth || (layer.ownerDocument.defaultView || {}).innerWidth || 0) / 100;
        const h = (layer.clientHeight || (layer.ownerDocument.defaultView || {}).innerHeight || 0) / 100;
        style.setProperty('--igs-cqw', `${w}px`);
        style.setProperty('--igs-cqh', `${h}px`);
        style.setProperty('--igs-cqmin', `${Math.min(w, h)}px`);
        style.setProperty('--igs-cqmax', `${Math.max(w, h)}px`);
        if (!legacyObservers.has(layer) && typeof ResizeObserver === 'function') {
            const observer = new ResizeObserver(() => syncLegacyUnits(layer));
            observer.observe(layer);
            legacyObservers.set(layer, observer);
        }
    }
    if (LEGACY_NO_TAN) {
        const view = layer.ownerDocument.defaultView;
        const computed = view && typeof view.getComputedStyle === 'function' ? view.getComputedStyle(layer) : null;
        const tanOf = (name) => {
            const deg = computed ? parseFloat(computed.getPropertyValue(name)) : 0;
            return Number.isFinite(deg) ? Math.tan((deg * Math.PI) / 180) : 0;
        };
        style.setProperty('--igs-ts-tan-a', String(tanOf('--igs-ts-angle')));
        style.setProperty('--igs-ts-tan-p', String(tanOf('--igs-ts-pangle')));
    }
}
const legacyObservers = new WeakMap();

let titleStyleCache = { version: -1, text: legacyStyleText(TITLE_SCREEN_STYLE_TEXT) };
export function getTitleScreenStyleText() {
    const version = dlcSkinVersion();
    if (titleStyleCache.version !== version) {
        const extra = listDlcSkins().map((def) => themeRules(def.id));
        titleStyleCache = { version, text: legacyStyleText(extra.length ? [TITLE_SCREEN_STYLE_TEXT, ...extra].join('\n') : TITLE_SCREEN_STYLE_TEXT) };
    }
    return titleStyleCache.text;
}
