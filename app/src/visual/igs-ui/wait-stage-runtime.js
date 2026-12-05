import { extractSceneDirectives } from '../../scene/scene-directives.js';
import { getMessagePrimaryText } from '../../scene/message-source.js';
import { createOutfitResolver, isBuiltinNudeOutfit, outfitsOfCharacter, visibleOutfitsOf } from '../../scene/character-outfits.js';
import { outfitSpriteSlots, readVisibleDefaultOutfit } from '../../scene/character-appearance.js';
import { moodFallbackChain, moodPresetWords } from '../../scene/mood-groups.js';
import { HEAD_ASPECT, resolveSpriteHead } from './fx-anchor.js';
import {
    WAIT_STAGE_FALLBACK_LINES,
    WAIT_STAGE_FAILURES,
    normalizeWaitStageSettings,
    weaveWaitStageLines,
} from './wait-stage.js';
import { getWaitStageGamePack, listWaitStageGameIds, startWaitStageGamePack, subscribeWaitStageGamePack } from './wait-stage-games-api.js';
import { ORIGINAL_READER_ICONS } from './reader-icons.js';

const QUOTE_MAX = 34;
const TURN_LOOKBACK = 6;
const WAIT_CG_ICONS = Object.freeze({
    star: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
});

// 回放池：最近几楼的 AI 正文里角色说过的话（去标签、截断、去重）。
export function collectWaitStageLines(turns, options = {}) {
    const random = typeof options.random === 'function' ? options.random : Math.random;
    const list = Array.isArray(turns) ? turns : [];
    const out = [];
    const seen = new Set();
    // 带服装栏的四栏标签 [igs-char:角色|表情|服装|对白] 只有传了 resolver 才识别；不传就整条当正文，台词池常年是空的。
    const outfitResolver = createOutfitResolver(options.sceneAssets);
    for (const turn of list.slice(-Math.max(1, Math.round(options.turns || TURN_LOOKBACK)))) {
        const raw = getMessagePrimaryText(turn && (turn.raw || turn)) || getMessagePrimaryText(turn);
        if (!raw) continue;
        let directives = [];
        try {
            directives = extractSceneDirectives(raw, { outfitResolver }).directives || [];
        } catch (error) {
            directives = [];
        }
        for (const item of directives) {
            if (!item || item.type !== 'char') continue;
            const who = String(item.character || '').trim();
            const full = String(item.dialogue || '').replace(/\s+/g, ' ').trim();
            // 长句截断而不是丢掉：正经对白大多超过一行，丢掉后回放池常年是空的。
            const text = Array.from(full).length > QUOTE_MAX ? `${Array.from(full).slice(0, QUOTE_MAX - 1).join('')}…` : full;
            if (!who || !text) continue;
            const key = `${who}\u0000${text}`;
            if (seen.has(key)) continue;
            seen.add(key);
            out.push({ who, text, mood: String(item.mood || '').trim() });
        }
    }
    // 越靠后的楼越贴近当下语境，打散后也不会整轮都是老台词。
    const pool = (out.slice(-14).length ? out.slice(-14) : out).slice();
    for (let i = pool.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        const swap = pool[i];
        pool[i] = pool[j];
        pool[j] = swap;
    }
    return pool;
}

// 牌面素材：本卡的立绘差分（带情绪标签）、服装底图与场景图。小游戏脚本装上后按这些素材决定能玩哪些。
export function collectWaitStageArt(sceneAssets, options = {}) {
    const assets = sceneAssets && typeof sceneAssets === 'object' ? sceneAssets : {};
    const resolveUrl = typeof options.resolveUrl === 'function' ? options.resolveUrl : (url) => String(url || '');
    const sprites = [];
    const pictures = [];
    const addSprite = (character, outfit, mood, url) => {
        const resolved = url ? String(resolveUrl(url) || '') : '';
        if (!resolved) return;
        if (mood && mood !== '默认') sprites.push({ character, outfit, mood, url: resolved });
        pictures.push({ character, label: mood, url: resolved });
    };
    for (const [character, moods] of Object.entries(assets.characters || {})) {
        for (const [mood, url] of Object.entries(moods || {})) addSprite(character, '', mood, url);
    }
    for (const character of Object.keys(assets.characterOutfits || {})) {
        const { outfits } = outfitsOfCharacter(assets.characterOutfits, assets.characterAliases, character);
        for (const [outfitName, outfit] of Object.entries(outfits || {})) {
            for (const [mood, url] of Object.entries((outfit && outfit.moods) || {})) {
                addSprite(character, outfitName, String(mood || '').trim(), url);
            }
            const base = outfit && outfit.base ? String(resolveUrl(outfit.base) || '') : '';
            if (base) pictures.push({ character, label: outfitName, url: base });
        }
    }
    const addPicture = (url) => {
        const resolved = url ? String(resolveUrl(url) || '') : '';
        if (resolved) pictures.push({ character: '', label: '', url: resolved });
    };
    for (const scene of Object.values(assets.scenes || {})) {
        if (typeof scene === 'string') { addPicture(scene); continue; }
        if (!scene || typeof scene !== 'object') continue;
        addPicture(scene.url);
        for (const time of Object.values(scene.times || {})) {
            if (typeof time === 'string') { addPicture(time); continue; }
            if (!time || typeof time !== 'object') continue;
            addPicture(time.url);
            for (const weather of Object.values(time.weathers || {})) addPicture(typeof weather === 'string' ? weather : weather && weather.url);
        }
    }
    for (const entry of Array.isArray(options.pictures) ? options.pictures : []) {
        if (entry && entry.url) pictures.push(entry);
    }
    return { sprites, pictures };
}

export const WAIT_STAGE_FACE_MOODS = ['平和', '喜悦', '愤怒', '悲伤', '惊讶', '害羞', '紧张', '思考'];

function faceSlot(slots, label) {
    for (const name of [label, ...moodPresetWords(label)]) if (slots[name]) return name;
    return '';
}

// 小游戏头像：每人一套当前衣装（默认衣装优先，没设取第一套），八种基本表情各给一张图，缺的按回退链落到平和。
// wardrobe 列出这个人所有能换的衣装（裸体除外，当前那套排第一），nude 是裸体那套，留给成人向惩罚后的下一场。
export function collectWaitStageCast(sceneAssets, options = {}) {
    const assets = sceneAssets && typeof sceneAssets === 'object' ? sceneAssets : {};
    const resolveUrl = typeof options.resolveUrl === 'function' ? options.resolveUrl : (url) => String(url || '');
    const heads = options.spriteHeads && typeof options.spriteHeads === 'object' ? options.spriteHeads : null;
    const names = Array.from(new Set([...Object.keys(assets.characterOutfits || {}), ...Object.keys(assets.characters || {})]
        .map((name) => String(name || '').trim()).filter(Boolean)));
    const cast = [];
    for (const name of names) {
        const found = outfitsOfCharacter(assets.characterOutfits, assets.characterAliases, name);
        const outfits = visibleOutfitsOf(assets, found.key || name, found.outfits);
        const keys = Object.keys(outfits || {});
        const preferred = readVisibleDefaultOutfit(assets, name);
        const lead = preferred.ok ? preferred.outfitName : (keys.find((key) => !isNudeOutfit(key, outfits[key])) || '');
        const wardrobe = [];
        for (const key of [lead, ...keys.filter((key) => key !== lead)]) {
            if (!key || !outfits[key] || (isNudeOutfit(key, outfits[key]) && key !== lead)) continue;
            const faces = outfitFaces(outfitSpriteSlots(outfits[key]), name, key, resolveUrl, heads);
            if (faces) wardrobe.push({ outfit: key, faces });
        }
        if (!wardrobe.length) {
            const raw = assets.characters && assets.characters[name] && typeof assets.characters[name] === 'object' ? assets.characters[name] : {};
            const faces = outfitFaces(raw, name, '', resolveUrl, heads);
            if (faces) wardrobe.push({ outfit: '', faces });
        }
        if (!wardrobe.length) continue;
        const { outfit, faces } = wardrobe[0];
        const bare = keys.find((key) => key !== outfit && isNudeOutfit(key, outfits[key]));
        const nude = bare ? outfitFaces(outfitSpriteSlots(outfits[bare]), name, bare, resolveUrl, heads) : null;
        cast.push({ name, outfit, faces, wardrobe, ...(nude && { nude }) });
    }
    return cast;
}

function isNudeOutfit(name, entry) {
    return isBuiltinNudeOutfit(name) || isBuiltinNudeOutfit(entry && entry.wardrobe);
}

function outfitFaces(raw, name, outfit, resolveUrl, heads) {
    const slots = {};
    for (const [mood, url] of Object.entries(raw)) {
        const resolved = url ? String(resolveUrl(url) || '') : '';
        if (resolved) slots[String(mood).trim()] = resolved;
    }
    const base = ['默认', '裸体'].find((label) => slots[label]) || '';
    const fallback = faceSlot(slots, '平和') || base || Object.keys(slots)[0];
    if (!fallback) return null;
    const faces = {};
    for (const label of WAIT_STAGE_FACE_MOODS) {
        let slot = faceSlot(slots, label);
        for (const parent of moodFallbackChain(label)) slot = slot || faceSlot(slots, parent);
        slot = slot || fallback;
        const head = resolveSpriteHead(heads, name, slot === base ? '' : slot, outfit);
        faces[label] = {
            url: slots[slot],
            ...(head && { head: { x: head.x, top: head.top, w: head.w, hh: head.w * HEAD_ASPECT } }),
        };
    }
    return faces;
}

export function buildWaitStageModel(options = {}) {
    const settings = normalizeWaitStageSettings(options.settings);
    const lines = collectWaitStageLines(options.turns, options);
    const art = collectWaitStageArt(options.sceneAssets, options);
    const cast = collectWaitStageCast(options.sceneAssets, options);
    const fallback = Array.isArray(options.fallback) && options.fallback.length ? options.fallback : WAIT_STAGE_FALLBACK_LINES;
    const playlist = weaveWaitStageLines(lines, fallback, { limit: 14, random: options.random });
    // 名字池把本卡角色也算进去，装了小游戏之后可以拿来当干扰项。
    const assets = options.sceneAssets && typeof options.sceneAssets === 'object' ? options.sceneAssets : {};
    const names = Array.from(new Set([
        ...lines.map((line) => line.who),
        ...Object.keys(assets.characters || {}),
        ...Object.keys(assets.characterOutfits || {}),
    ].map((name) => String(name || '').trim()).filter(Boolean)));
    return {
        settings,
        playlist: playlist.length ? playlist : [{ who: '', text: fallback[0] }],
        replay: lines,
        names,
        art,
        cast,
        games: listWaitStageGameIds({ art, replay: lines, names }),
    };
}

function mountNode(doc, className, html) {
    const node = doc.createElement('div');
    node.className = className;
    if (html != null) node.innerHTML = html;
    return node;
}

// 等待过场本体：五种模式共用一层；回复结束由宿主直接关闭。
export function createWaitStageRuntime(options = {}) {
    // 内嵌模式的宿主文档与主文档可能不是同一份，开层时现取。
    const resolveDoc = typeof options.getDoc === 'function'
        ? options.getDoc
        : () => options.doc || (typeof document !== 'undefined' ? document : null);
    const random = typeof options.random === 'function' ? options.random : Math.random;
    const onVoice = typeof options.onVoice === 'function' ? options.onVoice : () => {};
    const onExitReady = typeof options.onExitReady === 'function' ? options.onExitReady : () => {};
    const onDismiss = typeof options.onDismiss === 'function' ? options.onDismiss : () => {};
    // 全屏等待层盖住了工具栏的退出键：右上角另放一个，生成照常在酒馆里跑。
    const onClose = typeof options.onClose === 'function' ? options.onClose : null;
    const onCgRedraw = typeof options.onCgRedraw === 'function' ? options.onCgRedraw : null;
    const onCgToggleFavorite = typeof options.onCgToggleFavorite === 'function' ? options.onCgToggleFavorite : null;
    const onCgRemove = typeof options.onCgRemove === 'function' ? options.onCgRemove : null;
    const onCgAbort = typeof options.onCgAbort === 'function' ? options.onCgAbort : () => {};
    const loadImage = typeof options.loadImage === 'function' ? options.loadImage : (url) => String(url || '');
    const releaseImages = typeof options.releaseImages === 'function' ? options.releaseImages : () => {};
    const timers = options.timers || globalThis;
    let doc = null;
    let root = null;
    let body = null;
    let lineBox = null;
    let noteBox = null;
    let gamesRow = null;
    let board = null;
    let actions = null;
    let timer = null;
    let phase = 'wait';
    let model = null;
    let settings = normalizeWaitStageSettings(null);
    let index = 0;
    let game = null;
    let gameState = null;
    let backButton = null;
    let nextButton = null;
    let nextCaption = '下一楼';
    let replyReady = false;
    let imageHold = false;
    let imageGate = 0;
    // 关掉等待过场时退化成纯三点：等还是要有反馈，只是不轮台词、不给小游戏。
    let minimal = false;
    // 从工具栏主动打开的「小游戏」：没有在等的回复，返回就是收起这一层。
    let play = false;
    let dotsBox = null;
    // 过场等待CG 运行状态：零解释文字，仅在开启且有图或生图中时展示。
    let cgItems = [];
    let cgCurrentId = '';
    let cgBusy = false;
    let cgHoldNew = false;
    let cgPure = false;
    let cgShowGames = false;
    let cgCardBox = null;
    let cgCardImg = null;
    let cgCardBusy = null;
    let cgCardBar = null;
    let cgCardFavBtn = null;
    let cgCardSaveBtn = null;
    let cgCardDelBtn = null;
    let cgPureToolBtn = null;
    let cgSwitchBtn = null;
    let cgRedrawBtn = null;
    let cgGamesToggleBtn = null;

    function clearTimer() {
        if (timer != null) timers.clearTimeout(timer);
        timer = null;
    }

    function scheduleLine() {
        clearTimer();
        if (minimal || play || !root || phase !== 'wait' || game) return;
        timer = timers.setTimeout(() => {
            timer = null;
            if (!root || phase !== 'wait' || game) return;
            index += 1;
            renderLine();
            scheduleLine();
        }, Math.max(2000, (settings.lineSeconds || 6) * 1000));
    }

    function renderLine() {
        if (!lineBox || minimal) return;
        // 兜底台词都是「正在写」的口吻，没在等回复时不轮播。
        if (play) {
            lineBox.innerHTML = '';
            lineBox.appendChild(mountNode(doc, 'igs-ws-note', '挑一个玩吧'));
            return;
        }
        if (!model) return;
        const line = model.playlist[index % model.playlist.length] || { who: '', text: '' };
        lineBox.innerHTML = '';
        const text = doc.createElement('div');
        text.className = line.who ? 'igs-ws-quote' : 'igs-ws-note';
        text.textContent = line.text;
        lineBox.appendChild(text);
        if (line.who) {
            const who = doc.createElement('div');
            who.className = 'igs-ws-who';
            who.textContent = line.who;
            lineBox.appendChild(who);
            if (settings.voice) {
                try {
                    onVoice(line);
                } catch (error) {
                    // 语气音失败不影响过场。
                }
            }
        }
    }

    function setNote(text) {
        if (noteBox) noteBox.textContent = text || '';
    }

    function syncGameAttr() {
        if (root) root.setAttribute('data-igs-waitstage-game', game ? game.id : '');
    }

    function hostState() {
        const shown = (node) => Boolean(node && actions && !actions.hidden && !node.hidden);
        return {
            back: shown(backButton) ? backButton.textContent : '',
            next: shown(nextButton),
            nextBusy: Boolean(nextButton && !nextButton.hidden && nextButton.disabled),
            nextText: shown(nextButton) ? nextCaption : '',
        };
    }

    function notifyHost() {
        if (!gameState) return;
        const state = hostState();
        for (const listener of [...gameState.hostListeners]) {
            try { listener(state); } catch (error) { /* 游戏工具栏出错不影响等待层 */ }
        }
    }

    function activeCgItem() {
        if (!cgItems.length) return null;
        return cgItems.find((item) => item && item.id === cgCurrentId) || cgItems[0] || null;
    }

    function isWaitCgShown() {
        return Boolean(root && !minimal && !play && settings.cgEnabled && phase === 'wait' && !game && (activeCgItem() || cgBusy));
    }

    function downloadWaitCg(item) {
        if (!doc || !item || !item.dataUrl) return;
        try {
            const link = doc.createElement('a');
            link.href = item.dataUrl;
            link.download = `${item.id || 'igs-wait-cg'}.png`;
            if (doc.body && typeof doc.body.appendChild === 'function') {
                doc.body.appendChild(link);
                link.click();
                if (typeof link.remove === 'function') link.remove();
            } else if (typeof link.click === 'function') {
                link.click();
            }
        } catch (error) {
            // 下载失败不影响等待层。
        }
    }

    function switchWaitCg() {
        if (cgItems.length < 2) return;
        const candidates = cgItems.filter((item) => item && item.id && item.id !== cgCurrentId);
        if (!candidates.length) return;
        const pickIndex = Math.min(candidates.length - 1, Math.max(0, Math.floor(random() * candidates.length)));
        const nextItem = candidates[pickIndex];
        if (!nextItem) return;
        cgCurrentId = nextItem.id;
        renderWaitCg();
    }

    function renderWaitCg() {
        if (!root) return;
        const item = activeCgItem();
        const active = isWaitCgShown();
        root.classList.toggle('has-cg', active);
        root.classList.toggle('is-pure', active && cgPure);

        if (cgCardBox) {
            cgCardBox.hidden = !active;
            cgCardBox.classList.toggle('is-empty', !item);
        }
        if (cgCardImg) {
            if (active && item && item.dataUrl) {
                if (cgCardImg.getAttribute('src') !== item.dataUrl) cgCardImg.setAttribute('src', item.dataUrl);
                cgCardImg.hidden = false;
            } else {
                cgCardImg.hidden = true;
            }
        }
        if (cgCardBusy) cgCardBusy.classList.toggle('is-on', active && cgBusy);
        if (cgCardBar) cgCardBar.hidden = !active || !item;

        const fav = Boolean(item && item.favorite);
        if (cgCardFavBtn) {
            cgCardFavBtn.classList.toggle('is-fav', fav);
            cgCardFavBtn.title = fav ? '取消收藏' : '收藏';
            cgCardFavBtn.setAttribute('aria-pressed', fav ? 'true' : 'false');
        }
        if (cgPureToolBtn) cgPureToolBtn.hidden = !active;

        const showCgActions = Boolean(root && !minimal && !play && settings.cgEnabled && phase === 'wait' && !game);
        if (cgSwitchBtn) cgSwitchBtn.hidden = !showCgActions || cgItems.length < 2;
        if (cgRedrawBtn) {
            cgRedrawBtn.hidden = !showCgActions || !onCgRedraw;
            cgRedrawBtn.disabled = cgBusy;
            cgRedrawBtn.textContent = cgBusy ? '绘图中…' : '再画一张';
        }
        const hasGames = Boolean(gamesRow && gamesRow.children.length > 0 && settings.games);
        if (cgGamesToggleBtn) {
            cgGamesToggleBtn.hidden = !active || !hasGames;
            cgGamesToggleBtn.classList.toggle('is-on', cgShowGames);
        }
        if (gamesRow && active) {
            gamesRow.hidden = Boolean(game) || phase !== 'wait' || !cgShowGames;
        }
        if (dotsBox && !play) {
            dotsBox.hidden = Boolean(replyReady && active);
        }
        if (actions && phase === 'wait' && !game) {
            const hasVisibleAction = Array.from(actions.children).some((node) => !node.hidden);
            actions.hidden = !hasVisibleAction;
        }
    }

    function closeRoot() {
        clearTimer();
        onCgAbort();
        releaseImages();
        if (root && root.parentNode && typeof root.parentNode.removeChild === 'function') {
            root.parentNode.removeChild(root);
        }
        doc = null;
        root = null;
        body = null;
        lineBox = null;
        noteBox = null;
        gamesRow = null;
        board = null;
        actions = null;
        backButton = null;
        nextButton = null;
        game = null;
        gameState = null;
        replyReady = false;
        imageHold = false;
        imageGate += 1;
        nextCaption = '下一楼';
        phase = 'wait';
        play = false;
        dotsBox = null;
        cgItems = [];
        cgCurrentId = '';
        cgBusy = false;
        cgHoldNew = false;
        cgPure = false;
        cgShowGames = false;
        cgCardBox = null;
        cgCardImg = null;
        cgCardBusy = null;
        cgCardBar = null;
        cgCardFavBtn = null;
        cgCardSaveBtn = null;
        cgCardDelBtn = null;
        cgPureToolBtn = null;
        cgSwitchBtn = null;
        cgRedrawBtn = null;
        cgGamesToggleBtn = null;
    }

    // 玩着的时候开始等回复：层留着、牌局不断，只把它变回等待过场。
    function enterWait() {
        if (!root || !play) return false;
        play = false;
        root.classList.remove('is-play');
        if (dotsBox) dotsBox.hidden = false;
        if (backButton) backButton.textContent = '返回当前楼';
        if (actions) actions.hidden = true;
        root.setAttribute('role', 'status');
        if (!game) setNote('');
        renderLine();
        scheduleLine();
        notifyHost();
        return true;
    }

    function showNextFloorAction() {
        if (!nextButton || !actions) return;
        nextButton.hidden = false;
        nextButton.classList.add('is-on');
        if (backButton) backButton.hidden = true;
        actions.hidden = false;
        renderWaitCg();
        notifyHost();
    }

    function confirmNextFloor() {
        if (!root || !replyReady || imageHold) return;
        replyReady = false;
        imageGate += 1;
        if (nextButton) nextButton.disabled = true;
        setNote('正在打开下一楼…');
        notifyHost();
        onExitReady();
    }

    // 「下一楼」只在这一楼的 CG 已经稳定（画成、没画成，或确定不画）时出现。还在画时只写「CG 生成中」。
    function revealNext(status) {
        imageHold = false;
        nextCaption = '下一楼';
        if (nextButton) {
            nextButton.disabled = false;
            nextButton.textContent = '加载下一楼';
        }
        if (isWaitCgShown()) {
            setNote('');
        } else {
            const note = status === 'failed'
                ? '下一楼 · CG 生成失败'
                : status === 'done'
                    ? '下一楼 · CG 已生成'
                    : '下一楼已就绪，点「加载下一楼」继续阅读';
            setNote(note);
        }
        showNextFloorAction();
    }

    function holdFloorImages(images) {
        if (!root || !replyReady || imageHold || !images || typeof images.then !== 'function') return;
        imageHold = true;
        const gate = ++imageGate;
        nextCaption = '生图中';
        if (nextButton) {
            nextButton.hidden = false;
            nextButton.disabled = true;
            nextButton.textContent = 'CG 生成中';
        }
        if (backButton) backButton.hidden = true;
        if (actions) actions.hidden = false;
        setNote('CG 生成中');
        notifyHost();
        Promise.resolve(images).then((result) => {
            if (gate !== imageGate || !root || !replyReady) return;
            revealNext(result && result.status);
        }, () => {
            if (gate !== imageGate || !root || !replyReady) return;
            revealNext('failed');
        });
    }

    function closeGame() {
        if (!board) return;
        releaseImages();
        board.innerHTML = '';
        board.hidden = true;
        game = null;
        gameState = null;
        syncGameAttr();
        renderGames();
        renderWaitCg();
        scheduleLine();
    }

    // model 是开局那一刻的；图库里的立绘读回后模型会重建，玩着的游戏用 onModel 接新的。
    function gameContext(id) {
        const own = gameState;
        return {
            id,
            doc,
            board,
            model,
            getModel: () => model,
            onModel(listener) {
                if (!own || typeof listener !== 'function') return () => {};
                own.listeners.add(listener);
                return () => own.listeners.delete(listener);
            },
            random,
            timers,
            settings,
            setNote(text) {
                if (replyReady) return;
                setNote(text);
            },
            onVoice(line) {
                if (!settings.voice) return;
                try { onVoice(line); } catch (error) { /* 语气音失败不影响这一局 */ }
            },
            // 牌面地址可能是图库原地址：返回能直接显示的地址，还没读回时返回 Promise，读不到给空串。
            loadImage: (url) => loadImage(url),
            penalty: options.penalty || null,
            persona: options.persona || null,
            // 主程序混音总线：{ context(), input(), resume() }，游戏音效接进 sfx 子总线。
            audio: options.audio || null,
            isExiting: () => phase === 'exit',
            isSettled: () => gameState !== own || Boolean(own && own.done),
            markDone() {
                if (gameState !== own || !own || own.done) return;
                own.done = true;
            },
            requestClose: () => closeGame(),
            // 等待层自己的「返回」「加载下一楼」：铺满整层的游戏把它们放进自己的工具栏，底栏就不用留。
            // state().back 是按钮文字（返回阅读 / 返回当前楼），空串表示这会儿不给返回。
            host: {
                state: hostState,
                back() {
                    if (!hostState().back) return;
                    if (play) closeRoot();
                    else onDismiss();
                },
                next() {
                    const state = hostState();
                    if (!state.next || state.nextBusy) return;
                    confirmNextFloor();
                },
                onChange(listener) {
                    if (!own || typeof listener !== 'function') return () => {};
                    own.hostListeners.add(listener);
                    return () => own.hostListeners.delete(listener);
                },
            },
        };
    }

    function openGame(id) {
        const pack = getWaitStageGamePack();
        if (!settings.games || !pack || typeof pack.start !== 'function' || !board || !model || phase !== 'wait') return;
        clearTimer();
        game = { id };
        gameState = { listeners: new Set(), hostListeners: new Set() };
        board.hidden = false;
        if (gamesRow) gamesRow.hidden = true;
        syncGameAttr();
        renderWaitCg();
        if (typeof pack.ensureStyle === 'function') pack.ensureStyle(doc);
        try {
            const own = gameState;
            const rounds = id === 'mahjong'
                ? options.mahjongPointsRounds?.(options.getPointsMessageId?.())
                : options.gamePointsRounds?.(id, options.getPointsMessageId?.());
            startWaitStageGamePack(gameContext(id), typeof rounds === 'function'
                ? (...args) => gameState === own && settings.games ? rounds(...args) : null : undefined);
        } catch (error) {
            closeGame();
        }
    }

    function renderGames() {
        if (!gamesRow) return;
        gamesRow.innerHTML = '';
        const pack = getWaitStageGamePack();
        const list = (!minimal && settings.games && pack && model) ? listWaitStageGameIds(model) : [];
        if (play && !game) {
            if (!settings.games) setNote('小游戏已关闭。');
            else if (!pack) setNote('小游戏暂不可用。');
            else if (!model) setNote('正在摆桌…');
            else setNote(list.length ? '' : '最近几楼里的角色和台词还不够多，多读几楼再来吧。');
        }
        if (!list.length) {
            gamesRow.hidden = true;
            renderWaitCg();
            return;
        }
        if (typeof pack.ensureStyle === 'function') pack.ensureStyle(doc);
        gamesRow.hidden = Boolean(game) || phase !== 'wait' || (isWaitCgShown() && !cgShowGames);
        list.forEach((id, index) => {
            const button = doc.createElement('button');
            button.type = 'button';
            button.className = 'igs-ws-chip';
            button.textContent = (pack.label && pack.label(id)) || id;
            // 游戏包可以把按钮画成卡片；旧版游戏包没有这一项，照旧用文字按钮。
            if (typeof pack.decorate === 'function') {
                try { pack.decorate(button, id, index); } catch (error) { /* 卡片画失败就留文字按钮 */ }
            }
            button.addEventListener('click', () => openGame(id));
            gamesRow.appendChild(button);
        });
        renderWaitCg();
    }

    const offGamePack = subscribeWaitStageGamePack(() => {
        if (!root || phase !== 'wait' || game) return;
        renderGames();
    });

    function setWaitCgState(patch = {}) {
        if (!root) return;
        if (typeof patch.aspectRatio === 'string' && patch.aspectRatio && cgCardBox && cgCardBox.style && typeof cgCardBox.style.setProperty === 'function') {
            cgCardBox.style.setProperty('--igs-ws-cg-ratio', patch.aspectRatio);
        }
        if (Array.isArray(patch.items)) {
            cgItems = patch.items.filter((item) => item && item.id && item.dataUrl);
            if (!cgItems.some((item) => item.id === cgCurrentId)) {
                cgCurrentId = cgItems[0] ? cgItems[0].id : '';
            }
        }
        if (typeof patch.currentId === 'string') cgCurrentId = patch.currentId;
        if (typeof patch.busy === 'boolean') cgBusy = patch.busy;
        if (patch.isNew === true && activeCgItem()) cgHoldNew = true;
        if (patch.isNew === false) cgHoldNew = false;
        renderWaitCg();
    }

    return {
        syncSettings(value) {
            settings = normalizeWaitStageSettings(value);
            if (!root) return;
            if (!settings.games && play) { closeRoot(); return; }
            if (!settings.games && game) {
                closeGame();
                if (replyReady && !imageHold) showNextFloorAction();
            } else if (phase === 'wait' && !game) renderGames();
            renderWaitCg();
        },
        setWaitCgState,
        isHoldingForWaitCg: () => Boolean(root && !minimal && !play && settings.cgEnabled && cgHoldNew && activeCgItem()),
        dispose() {
            closeRoot();
            offGamePack();
        },
        open(host, opts = {}) {
            if (!host || !host.appendChild) return null;
            const nextDoc = host.ownerDocument || resolveDoc();
            if (!nextDoc || typeof nextDoc.createElement !== 'function') return null;
            closeRoot();
            doc = nextDoc;
            model = opts.model || null;
            phase = 'wait';
            settings = normalizeWaitStageSettings(opts.settings || settings);
            play = Boolean(opts.play);
            // 关掉等待过场时内嵌也不能开天窗：退化成纯三点，等还是要有反馈。主动来玩的不受这个开关管。
            minimal = !play && settings.enabled === false;
            index = 0;
            game = null;
            gameState = null;
            root = mountNode(doc, `igs-waitstage${opts.embedded ? ' igs-embedded-loading' : ''}${play ? ' is-play' : ''}`);
            root.setAttribute('data-igs-waitstage-phase', phase);
            root.setAttribute('role', play ? 'dialog' : 'status');
            root.setAttribute('aria-live', 'polite');
            const openedRoot = root;

            body = mountNode(doc, 'igs-ws-body');
            dotsBox = mountNode(doc, 'igs-ws-dots', '<span class="igs-embedded-loading-dot"></span><span class="igs-embedded-loading-dot"></span><span class="igs-embedded-loading-dot"></span>');
            dotsBox.hidden = play;
            body.appendChild(dotsBox);

            // 卡片模式纯图容器（零解释文字，仅右下角收藏/保存/删除三个轻图标）
            cgCardBox = mountNode(doc, 'igs-ws-cg-card');
            cgCardBox.hidden = true;
            cgCardImg = doc.createElement('img');
            cgCardImg.alt = '';
            cgCardImg.hidden = true;
            cgCardBusy = mountNode(doc, 'igs-ws-cg-busy', '<span class="igs-ws-cg-spinner"></span>');
            cgCardBar = mountNode(doc, 'igs-ws-cg-card-bar');
            cgCardBar.hidden = true;
            const makeCardIconBtn = (attr, label, icon, handler) => {
                const btn = doc.createElement('button');
                btn.type = 'button';
                btn.className = 'igs-ws-chip';
                btn.innerHTML = `<span aria-hidden="true">${icon}</span>`;
                btn.title = label;
                btn.setAttribute('aria-label', label);
                btn.setAttribute(attr, '1');
                btn.addEventListener('click', (event) => {
                    event.stopPropagation();
                    if (root === openedRoot) handler();
                });
                return btn;
            };
            const triggerFav = () => {
                const item = activeCgItem();
                if (item && onCgToggleFavorite) onCgToggleFavorite(item);
            };
            const triggerSave = () => {
                const item = activeCgItem();
                if (item) downloadWaitCg(item);
            };
            const triggerDel = () => {
                const item = activeCgItem();
                if (item && onCgRemove) onCgRemove(item);
            };
            cgCardFavBtn = makeCardIconBtn('data-igs-waitcg-fav', '收藏', WAIT_CG_ICONS.star, triggerFav);
            cgCardSaveBtn = makeCardIconBtn('data-igs-waitcg-save', '保存原图', ORIGINAL_READER_ICONS.save, triggerSave);
            cgCardDelBtn = makeCardIconBtn('data-igs-waitcg-del', '删除', ORIGINAL_READER_ICONS.clearCg, triggerDel);
            cgCardBar.appendChild(cgCardFavBtn);
            cgCardBar.appendChild(cgCardSaveBtn);
            cgCardBar.appendChild(cgCardDelBtn);
            cgCardBox.appendChild(cgCardImg);
            cgCardBox.appendChild(cgCardBusy);
            cgCardBox.appendChild(cgCardBar);
            body.appendChild(cgCardBox);

            lineBox = mountNode(doc, 'igs-ws-line');
            lineBox.hidden = minimal;
            noteBox = mountNode(doc, 'igs-ws-note igs-ws-state');
            body.appendChild(lineBox);
            body.appendChild(noteBox);
            if (!minimal) {
                gamesRow = mountNode(doc, 'igs-ws-games');
                board = mountNode(doc, 'igs-ws-board');
                board.hidden = true;
                body.appendChild(gamesRow);
                body.appendChild(board);
            }
            actions = mountNode(doc, 'igs-ws-actions');
            actions.hidden = !play;

            // 过场等待CG 底部原生小胶囊文字按钮
            const makeActionChip = (attr, text, extraClass, handler) => {
                const btn = doc.createElement('button');
                btn.type = 'button';
                btn.className = extraClass ? `igs-ws-chip ${extraClass}` : 'igs-ws-chip';
                btn.textContent = text;
                btn.hidden = true;
                btn.setAttribute(attr, '1');
                btn.addEventListener('click', () => {
                    if (root === openedRoot) handler();
                });
                return btn;
            };
            cgSwitchBtn = makeActionChip('data-igs-waitcg-switch', '换一张', '', () => switchWaitCg());
            cgRedrawBtn = makeActionChip('data-igs-waitcg-redraw', '再画一张', '', () => {
                if (onCgRedraw && !cgBusy) onCgRedraw();
            });
            cgGamesToggleBtn = makeActionChip('data-igs-waitcg-games', '小游戏', '', () => {
                cgShowGames = !cgShowGames;
                renderWaitCg();
            });
            actions.appendChild(cgSwitchBtn);
            actions.appendChild(cgRedrawBtn);
            actions.appendChild(cgGamesToggleBtn);

            backButton = doc.createElement('button');
            backButton.type = 'button';
            backButton.className = 'igs-ws-chip';
            backButton.textContent = play ? '返回阅读' : '返回当前楼';
            backButton.setAttribute('data-igs-waitstage-back', '1');
            backButton.addEventListener('click', () => {
                if (root !== openedRoot) return;
                if (play) closeRoot();
                else onDismiss();
            });
            nextButton = doc.createElement('button');
            nextButton.type = 'button';
            nextButton.className = 'igs-ws-chip';
            nextButton.textContent = '加载下一楼';
            nextButton.hidden = true;
            nextButton.setAttribute('data-igs-waitstage-next', '1');
            nextButton.addEventListener('click', () => { if (root === openedRoot) confirmNextFloor(); });
            actions.appendChild(backButton);
            actions.appendChild(nextButton);
            body.appendChild(actions);
            const tools = mountNode(doc, 'igs-ws-tools');
            tools.setAttribute('aria-label', '等待页菜单');
            tools.setAttribute('role', 'group');
            const makeToolButton = (action, label, icon, callback) => {
                const button = doc.createElement('button');
                button.type = 'button';
                button.className = 'igs-ws-chip';
                button.innerHTML = `<span aria-hidden="true">${icon}</span>`;
                button.title = label;
                button.setAttribute('aria-label', label);
                button.setAttribute(`data-igs-waitstage-${action}`, '1');
                button.addEventListener('click', (event) => {
                    event.stopPropagation();
                    if (root === openedRoot) callback(openedRoot);
                });
                return button;
            };
            cgPureToolBtn = makeToolButton('pure', '纯看图', ORIGINAL_READER_ICONS.hide, () => {
                cgPure = !cgPure;
                renderWaitCg();
            });
            cgPureToolBtn.hidden = true;
            tools.appendChild(cgPureToolBtn);
            const closeCallback = onClose
                ? () => {
                    if (play) closeRoot();
                    else onClose();
                }
                : null;
            for (const [action, label, icon, callback] of [
                ['directory', '目录', ORIGINAL_READER_ICONS.firstTurn, options.onDirectory],
                ['settings', '设置', ORIGINAL_READER_ICONS.settings, options.onSettings],
                ['close', '关闭', ORIGINAL_READER_ICONS.close, closeCallback],
            ]) {
                if (typeof callback !== 'function') continue;
                tools.appendChild(makeToolButton(action, label, icon, callback));
            }
            if (tools.children.length) root.appendChild(tools);
            root.appendChild(body);
            host.appendChild(root);
            syncGameAttr();
            renderLine();
            if (minimal) setNote('正在等待回复…');
            renderGames();
            renderWaitCg();
            scheduleLine();
            return root;
        },
        // 楼层读完后再补一遍回放台词与牌面素材：开层时不等数据，先显示兜底句。
        // 图片每读回一张就会补一次模型：台词池只在回放首次到位时换，否则每次都洗牌重画、计时不重置，台词忽快忽慢地乱跳。
        update(nextModel) {
            if (!nextModel || !root) return;
            const prev = model;
            const swap = !prev || (!(prev.replay || []).length && (nextModel.replay || []).length > 0);
            model = swap ? nextModel : { ...nextModel, playlist: prev.playlist, replay: prev.replay };
            if (game && gameState) {
                for (const listener of [...gameState.listeners]) {
                    try { listener(model); } catch (error) { /* 游戏换图失败不影响等待层 */ }
                }
            }
            if (!game && phase === 'wait') {
                if (swap) {
                    renderLine();
                    scheduleLine();
                }
                renderGames();
            }
        },
        // 正在玩小游戏或刚画完新过场图时不自动切楼；仅轮播旧图时回复到达直接进下一楼。
        replyArrived(detail) {
            if (phase === 'error') return false;
            if (replyReady) return false;
            const holdNewCg = Boolean(root && !minimal && !play && settings.cgEnabled && cgHoldNew && activeCgItem());
            if (!root || (!game && !holdNewCg)) {
                onCgAbort();
                return true;
            }
            replyReady = true;
            const known = detail && detail.status;
            if (known && known.status) {
                revealNext(known.status);
                return false;
            }
            if (detail && detail.images) {
                holdFloorImages(detail.images);
                return false;
            }
            revealNext('none');
            return false;
        },
        holdFloorImages,
        showFailure(kind = 'failed') {
            if (!root) return false;
            const failure = WAIT_STAGE_FAILURES[kind] || WAIT_STAGE_FAILURES.failed;
            phase = 'error';
            clearTimer();
            onCgAbort();
            cgBusy = false;
            cgHoldNew = false;
            cgPure = false;
            game = null;
            gameState = null;
            syncGameAttr();
            root.classList.remove('is-exit', 'has-cg', 'is-pure');
            root.classList.add('is-error');
            root.setAttribute('data-igs-waitstage-phase', phase);
            root.setAttribute('data-igs-waitstage-error', kind);
            root.setAttribute('role', 'alert');
            if (cgCardBox) cgCardBox.hidden = true;
            for (const btn of [cgPureToolBtn, cgSwitchBtn, cgRedrawBtn, cgGamesToggleBtn]) {
                if (btn) btn.hidden = true;
            }
            if (gamesRow) gamesRow.hidden = true;
            if (board) board.hidden = true;
            replyReady = false;
            imageHold = false;
            imageGate += 1;
            nextCaption = '下一楼';
            if (backButton) backButton.hidden = false;
            if (nextButton) nextButton.hidden = true;
            lineBox.hidden = false;
            lineBox.innerHTML = '';
            const mark = mountNode(doc, 'igs-ws-error-mark');
            mark.textContent = '!';
            mark.setAttribute('aria-hidden', 'true');
            const title = mountNode(doc, 'igs-ws-error-title');
            title.textContent = failure.title;
            lineBox.appendChild(mark);
            lineBox.appendChild(title);
            setNote(failure.text);
            actions.hidden = false;
            return true;
        },
        showSlow() {
            if (!root || play || phase !== 'wait' || replyReady) return;
            setNote('等待时间较长，回复可能仍在生成中，也可返回聊天检查。');
            actions.hidden = false;
            notifyHost();
        },
        // 生成期间宿主每 150ms 报一次活动：层已经挂着就别重建，否则台词永远停在第一句、点开的小游戏会被抹掉。
        isOpen(host) {
            if (!root) return false;
            if (host && root.parentNode !== host) return false;
            return true;
        },
        isPlaying: () => Boolean(root && play),
        // 等待层里点开了某个小游戏（不论是否从工具栏主动打开）：方向键等按键归游戏。
        hasGame: () => Boolean(root && game),
        enterWait,
        close: closeRoot,
    };
}
