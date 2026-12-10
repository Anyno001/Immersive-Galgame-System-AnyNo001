// 近景地图实时测绘运行时（四方世界式「测绘书记」）：
// 1. 监听每轮 AI 回复落地（onImageFloorReady）：
//    - mode === 'auto'：等待数据库填表空闲后，后台静默调用副模型（同地走增量 delta，换地或 scene_changed 走全量 full）；
//    - mode === 'on-demand'：后台零额度消耗，仅记录最新楼层现场上下文，待用户点开近景地图时即时触发测绘；
// 2. 自动写入数据库地点表（AutoCardUpdaterAPI）：
//    - 若当前场景尚不在地点表/场景地点表中且开启 autoAddPlace，自动分配不重叠坐标插入新行（同步点亮「大地图」新地点）；
//    - 若表内含「场景布局」列，同步把校验通过的 SceneMap JSON 落表持久化；
// 3. 本地按会话 + 地点 + 楼层分支持久化存储，支持切换 swipe 与删楼回退。

import { BATCH_WRITE_OPTIONS, createShujukuClient } from '../data/shujuku/client.js';
import { locateMapScene, readMapModel } from '../data/shujuku/map-model.js';
import { isImportantCharactersTable } from '../data/shujuku/record-tables.js';
import { parseTables } from '../data/shujuku/table-parser.js';
import { getSillyTavernContext } from '../host/tavern-helper-adapter.js';
import { extractSceneDirectives, stripIllustrationMarkers } from '../scene/scene-directives.js';
import { stripMarkerDirectives } from '../scene/directive-tags.js';
import { normalizeSceneMapSettings, sceneMapRequestRoute } from '../scene/scene-map-settings.js';
import { applyDelta, checkMap, coerceDelta, coerceMap, ensureCheckedSceneMap, parseJson, placeKey, sketch } from '../scene/scene-map-validate.js';
import { buildReaskHint, buildScribeMessages } from '../scene/scene-map-scribe-prompt.js';
import { dressCheckedSceneMap } from '../visual/map-gen/scene-map-dresser.js';
import { resolveSceneMapWorldview } from '../visual/map-gen/scene-map-themes.js';

const STORAGE_PREFIX = 'igs:scene-maps:v2:';
const MAX_PLACES_PER_CHAT = 28;
const MAX_FLOORS_PER_CHAT = 40;
const NON_NAME_WORDS = new Set([
    '旁白', '系统', '提示', '说明', '注释', '选项', '时间', '地点', '天气', '场景', '状态', '手记',
    '你', '我', '他', '她', '它', '主角', '众人', '大家', '少女', '少年', '青年', '男人', '女人', '老者', '店员', '路人',
]);

function extractPlainDialogueSpeakers(cleanText, heroName) {
    const found = [];
    const lines = String(cleanText || '').split('\n');
    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;
        // 兼容常见酒馆剧本格式：[角色|表情|「台词」] 或 角色：「台词」 / 角色：“台词”
        const bracketMatch = line.match(/^\[([^\]|:\s]{1,12})\|[^\]\n]+\]$/);
        const colonMatch = !bracketMatch && line.match(/^([\u4e00-\u9fa5A-Za-z·・]{1,10})\s*[：:]\s*[「『“"]/);
        const candidate = (bracketMatch?.[1] || colonMatch?.[1] || '').trim();
        if (!candidate || candidate === heroName || NON_NAME_WORDS.has(candidate) || /^[?？\d]+$/.test(candidate)) continue;
        if (!found.includes(candidate)) found.push(candidate);
        if (found.length >= 8) break;
    }
    return found;
}

function cleanStoryForScribe(rawText) {
    const raw = stripIllustrationMarkers(String(rawText || ''))
        .replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, '')
        .replace(/<thinking\b[^>]*>[\s\S]*?<\/thinking>/gi, '')
        .replace(/<tucao\b[^>]*>[\s\S]*?<\/tucao>/gi, '')
        .replace(/<UpdateVariable\b[^>]*>[\s\S]*?<\/UpdateVariable>/gi, '')
        .replace(/<Analysis\b[^>]*>[\s\S]*?<\/Analysis>/gi, '')
        .replace(/<JSONPatch\b[^>]*>[\s\S]*?<\/JSONPatch>/gi, '')
        .replace(/<options\b[^>]*>[\s\S]*?<\/options>/gi, '')
        .replace(/<StatusPlaceHolder[^>]*\/?>/gi, '')
        .replace(/<act\b[^>]*>[\s\S]*?(?:<\/act>|$)/gi, '')
        .replace(/<meta:[^>]*>[\s\S]*?<\/meta:[^>]*>/gi, '')
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<(?:SceneMap|igs-scene-map|书记)\b[^>]*>[\s\S]*?(?:<\/(?:SceneMap|igs-scene-map|书记)>|$)/gi, '')
        .replace(/^\s*[（(]第\s*\d+\s*楼[）)]\s*$/gm, '');
    const { strippedText } = extractSceneDirectives(raw);
    return stripMarkerDirectives(strippedText).replace(/\n{3,}/g, '\n\n').trim().slice(0, 3600);
}

function cleanUserLineForScribe(rawUserText) {
    return String(rawUserText || '')
        .replace(/<act\b[^>]*>[\s\S]*$/i, '')
        .replace(/\n*以上是用户的本轮输入[\s\S]*$/i, '')
        .replace(/<meta:[^>]*>[\s\S]*?<\/meta:[^>]*>/gi, '')
        .trim()
        .slice(0, 480);
}

function extractInlineScribeJson(rawText) {
    const source = String(rawText || '');
    const re = /<(?:SceneMap|igs-scene-map|书记)\b[^>]*>([\s\S]*?)(?:<\/(?:SceneMap|igs-scene-map|书记)>|$)/gi;
    let m;
    let last = null;
    while ((m = re.exec(source))) {
        const body = String(m[1] || '').trim();
        if (body) last = body;
    }
    return last;
}

function summarizeDescription(storyText, timeText, weatherText) {
    const clean = String(storyText || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [timeText, weatherText].filter(Boolean).join(' · ') || '剧情探索新抵达的场所。';
    const sentences = clean.split(/(?<=[。！？；!?])/).map(s => s.trim()).filter(Boolean);
    const first = sentences.find(s => s.length >= 6 && s.length <= 56) || sentences[0] || clean;
    return first.length > 60 ? `${first.slice(0, 58)}…` : first;
}

function computeNextMapCoords(existingLocations, seedText = '') {
    const pts = (existingLocations || [])
        .filter(loc => Number.isFinite(loc.x) && Number.isFinite(loc.y))
        .map(loc => [loc.x, loc.y]);
    let hash = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
        hash ^= seedText.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    const baseAngle = ((hash >>> 0) % 360) * (Math.PI / 180);
    const golden = Math.PI * (3 - Math.sqrt(5));
    let best = [0.5, 0.5];
    let bestMinDist = -1;
    for (let k = 0; k < 36; k++) {
        const r = 0.14 + 0.30 * Math.sqrt(((k + 1) / 36));
        const theta = baseAngle + k * golden;
        const cx = Math.max(0.12, Math.min(0.88, 0.5 + Math.cos(theta) * r * 1.12));
        const cy = Math.max(0.14, Math.min(0.86, 0.5 + Math.sin(theta) * r));
        if (!pts.length) return [Number(cx.toFixed(3)), Number(cy.toFixed(3))];
        const minDist = Math.min(...pts.map(([px, py]) => Math.hypot(cx - px, cy - py)));
        if (minDist > bestMinDist) {
            bestMinDist = minDist;
            best = [Number(cx.toFixed(3)), Number(cy.toFixed(3))];
        }
        if (minDist >= 0.16) break;
    }
    return best;
}

function nextTableRowId(table) {
    const rows = Array.isArray(table?.rows) ? table.rows : [];
    let maxNum = 0;
    let prefix = table?.place ? '' : 'loc_';
    let sawPlainNumber = false;
    for (const row of rows) {
        const raw = String(row?.[0] ?? '').trim();
        if (!raw) continue;
        if (/^\d+$/.test(raw)) {
            sawPlainNumber = true;
            maxNum = Math.max(maxNum, Number.parseInt(raw, 10));
        } else {
            const m = raw.match(/^([a-zA-Z_]+)(\d+)$/);
            if (m) {
                prefix = m[1];
                maxNum = Math.max(maxNum, Number.parseInt(m[2], 10));
            }
        }
    }
    if (table?.place || sawPlainNumber) return String(maxNum + 1);
    return `${prefix}${maxNum + 1}`;
}

export function createSceneMapRuntime(options = {}) {
    const globalObject = options.global || globalThis;
    const messageHost = options.messageHost || null;
    const secondaryLlm = options.secondaryLlm || null;
    const readSettings = typeof options.readSettings === 'function' ? options.readSettings : () => null;
    const readLlm = typeof options.readLlm === 'function' ? options.readLlm : () => null;
    const readProfiles = typeof options.readProfiles === 'function' ? options.readProfiles : () => [];
    const readWorldview = typeof options.readWorldview === 'function' ? options.readWorldview : () => '';
    const saveModeSetting = typeof options.saveModeSetting === 'function' ? options.saveModeSetting : null;

    const storage = () => {
        if (options.storage) return options.storage;
        try { return globalObject.localStorage || null; } catch { return null; }
    };
    const context = () => (typeof options.getContext === 'function' ? options.getContext() : getSillyTavernContext(globalObject));
    const getChatId = () => {
        if (messageHost && typeof messageHost.getChatId === 'function') {
            const id = String(messageHost.getChatId() || '');
            if (id) return id;
        }
        const ctx = context();
        if (!ctx) return 'default';
        return String((typeof ctx.getCurrentChatId === 'function' ? ctx.getCurrentChatId() : ctx.chatId) || 'default');
    };
    const getHeroName = () => {
        if (messageHost && typeof messageHost.getUserName === 'function') {
            const u = String(messageHost.getUserName() || '').trim();
            if (u) return u;
        }
        const ctx = context();
        return String(ctx?.name1 || '你').trim() || '你';
    };

    const listeners = new Set();
    const memoryCache = new Map();
    const inFlight = new Map(); // `${chatId}:${pKey}` -> Promise
    const surveyedFloorDigests = new Map(); // `${chatId}:${messageId}:${swipeId}` -> digest（过滤自动插图写回 [igs-img] 引发的同楼重复调用）
    let activeAbort = null;
    let statusState = { busy: false, phase: 'idle', placeKey: '', placeName: '', error: '', lastUpdatedAt: 0 };
    let pendingFloorContext = null;
    let destroyed = false;
    const cleanups = [];

    function emit() {
        if (destroyed) return;
        const snap = getStatus();
        for (const fn of [...listeners]) {
            try { fn(snap); } catch { /* 单个监听异常不阻断通知 */ }
        }
    }

    function readChatRecord(chatId = getChatId()) {
        const id = chatId || 'default';
        if (memoryCache.has(id)) return memoryCache.get(id);
        let parsed = null;
        try {
            const raw = storage()?.getItem(`${STORAGE_PREFIX}${id}`);
            if (raw) parsed = JSON.parse(raw);
        } catch { parsed = null; }
        const rec = parsed && typeof parsed === 'object'
            ? {
                places: parsed.places && typeof parsed.places === 'object' ? parsed.places : {},
                floors: parsed.floors && typeof parsed.floors === 'object' ? parsed.floors : {},
            }
            : { places: {}, floors: {} };
        memoryCache.set(id, rec);
        return rec;
    }

    function writeChatRecord(chatId, rec) {
        const id = chatId || 'default';
        // LRU 容量裁剪，防止单聊天存图过多撑满 localStorage
        const placeKeys = Object.keys(rec.places);
        if (placeKeys.length > MAX_PLACES_PER_CHAT) {
            placeKeys
                .sort((a, b) => (rec.places[a]?.updatedAt || 0) - (rec.places[b]?.updatedAt || 0))
                .slice(0, placeKeys.length - MAX_PLACES_PER_CHAT)
                .forEach(k => { delete rec.places[k]; });
        }
        const floorKeys = Object.keys(rec.floors);
        if (floorKeys.length > MAX_FLOORS_PER_CHAT) {
            floorKeys
                .sort((a, b) => (rec.floors[a]?.updatedAt || 0) - (rec.floors[b]?.updatedAt || 0))
                .slice(0, floorKeys.length - MAX_FLOORS_PER_CHAT)
                .forEach(k => { delete rec.floors[k]; });
        }
        memoryCache.set(id, rec);
        try {
            storage()?.setItem(`${STORAGE_PREFIX}${id}`, JSON.stringify(rec));
        } catch { /* 存储配额满时保留内存态 */ }
    }

    // 解析某一 AI 楼层的地点、时段、天气、在场人物与前楼玩家发言
    function collectFloorContext(messageId, floorTextOverride = '') {
        const ctx = context();
        const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
        const idx = Number.isInteger(messageId) && messageId >= 0 ? messageId : chat.length - 1;
        const msg = chat[idx] || null;
        const rawText = floorTextOverride || (typeof msg?.mes === 'string' ? msg.mes : '');
        const swipeId = Number.isInteger(msg?.swipe_id) ? msg.swipe_id : 0;

        // 沿最近 6 层查找当前生效的 [igs-scene:...]
        let sceneName = '';
        let timeText = '';
        let weatherText = '';
        const presentSet = new Set();
        const foeSet = new Set();

        const parsedCur = extractSceneDirectives(rawText);
        const curScenes = parsedCur.directives.filter(d => d.type === 'scene');
        if (curScenes.length) {
            const last = curScenes[curScenes.length - 1];
            sceneName = last.scene;
            timeText = last.time;
            weatherText = last.weather;
            (last.present || []).forEach(n => presentSet.add(n));
        } else {
            // 当前楼若使用中文场景栏（如 [场景: 朔北驿站] / 【当前地点：朔北驿站】），优先采用当前楼而非旧楼
            const altScene = rawText.match(/(?:\[|【)(?:当前)?(?:场景|地点)\s*[:：]\s*([^\]】|\n]+)(?:\]|】)/);
            if (altScene) {
                sceneName = altScene[1].trim();
                const altTime = rawText.match(/(?:\[|【)(?:当前)?时间\s*[:：]\s*([^\]】|\n]+)(?:\]|】)/);
                if (altTime) timeText = altTime[1].trim();
                const altWeather = rawText.match(/(?:\[|【)(?:当前)?天气\s*[:：]\s*([^\]】|\n]+)(?:\]|】)/);
                if (altWeather) weatherText = altWeather[1].trim();
            } else {
                for (let i = idx - 1; i >= Math.max(0, idx - 6); i--) {
                    const prevMes = chat[i]?.mes;
                    if (typeof prevMes !== 'string') continue;
                    const prevScenes = extractSceneDirectives(prevMes).directives.filter(d => d.type === 'scene');
                    if (prevScenes.length) {
                        const last = prevScenes[prevScenes.length - 1];
                        sceneName = last.scene;
                        timeText = last.time;
                        weatherText = last.weather;
                        (last.present || []).forEach(n => presentSet.add(n));
                        break;
                    }
                    const prevAlt = prevMes.match(/(?:\[|【)(?:当前)?(?:场景|地点)\s*[:：]\s*([^\]】|\n]+)(?:\]|】)/);
                    if (prevAlt) {
                        sceneName = prevAlt[1].trim();
                        break;
                    }
                }
            }
        }

        // 收集本楼开口说话的角色加入在场名单
        for (const d of parsedCur.directives) {
            if ((d.type === 'char' || d.type === 'thought') && d.character && !/^[?？]+$/.test(d.character)) {
                presentSet.add(d.character);
            }
        }
        // 提取敌对标记（若有）
        const foeMatches = rawText.matchAll(/\[igs-foe:([^|\]]+)/gi);
        for (const fm of foeMatches) {
            const fn = String(fm[1] || '').trim();
            if (fn) foeSet.add(fn);
        }
        // 兼容 MVU / JSONPatch "/在场" 对象中登记的同场角色
        const mvuPresent = rawText.match(/"path"\s*:\s*"\/在场"\s*,\s*"value"\s*:\s*\{([\s\S]*?)\}\s*\}/);
        if (mvuPresent) {
            const hero = getHeroName();
            for (const km of mvuPresent[1].matchAll(/"([^"\\]+)"\s*:\s*\{/g)) {
                const nm = km[1].trim();
                if (nm && nm !== hero && nm !== '你' && nm !== '主角') presentSet.add(nm);
            }
        }

        // 若无场景标签，或无指令式在场人物，尝试从数据库地点表与重要角色表补齐所在地与同场人物
        if (globalObject.AutoCardUpdaterAPI && (!sceneName || presentSet.size === 0)) {
            try {
                const rawRead = createShujukuClient(globalObject.AutoCardUpdaterAPI).readTables();
                if (rawRead?.ok !== false && rawRead?.data) {
                    const parsedTables = parseTables(rawRead.data);
                    const model = readMapModel(rawRead);
                    const hero = getHeroName();
                    if (!sceneName && model.status === 'ready' && model.tables[0]?.locations?.length) {
                        const withHero = model.tables[0].locations.find(l => l.characters?.includes(hero));
                        if (withHero) sceneName = withHero.name;
                    }
                    if (sceneName && presentSet.size === 0) {
                        const targetFullKey = placeKey(sceneName);
                        const parts = String(sceneName).split(/\s*[·・\-—/]\s*/).filter(Boolean);
                        const targetLeafKey = placeKey(parts[parts.length - 1] || sceneName);
                        const charTable = parsedTables.find(isImportantCharactersTable);
                        const nameIdx = charTable?.columns?.indexOf('姓名') ?? -1;
                        const locIdx = charTable?.columns?.indexOf('所在地点') ?? -1;
                        if (nameIdx >= 0 && locIdx >= 0) {
                            for (const row of charTable.rows || []) {
                                if (!Array.isArray(row)) continue;
                                const cName = String(row[nameIdx] ?? '').trim();
                                const cLoc = String(row[locIdx] ?? '').trim();
                                if (!cName || !cLoc || cName === hero) continue;
                                const cKey = placeKey(cLoc);
                                if (cKey && (cKey === targetFullKey || (targetLeafKey.length >= 2 && cKey === targetLeafKey))) {
                                    presentSet.add(cName);
                                }
                            }
                        }
                    }
                }
            } catch { /* ignore */ }
        }

        // 查找紧邻的上一条用户发言与上一轮 AI 剧情尾段（用于换地重绘时推演来路方向）
        let userLine = '';
        for (let i = idx - 1; i >= Math.max(0, idx - 3); i--) {
            if (chat[i]?.is_user && typeof chat[i].mes === 'string') {
                userLine = cleanUserLineForScribe(chat[i].mes);
                break;
            }
        }
        let earlierText = '';
        for (let i = idx - 1; i >= Math.max(0, idx - 4); i--) {
            if (chat[i] && !chat[i].is_user && !chat[i].is_system && typeof chat[i].mes === 'string') {
                const prevClean = cleanStoryForScribe(chat[i].mes);
                if (prevClean) {
                    earlierText = prevClean.length > 320 ? `…${prevClean.slice(-320)}` : prevClean;
                    break;
                }
            }
        }

        const storyText = cleanStoryForScribe(rawText);
        // 非 [igs-char] 卡片兜底：若仍未识别到同场角色，从正文标准对话行提取说话人
        if (presentSet.size === 0 && storyText) {
            const hero = getHeroName();
            for (const sp of extractPlainDialogueSpeakers(storyText, hero)) {
                presentSet.add(sp);
            }
        }
        const worldview = resolveSceneMapWorldview({
            worldview: readWorldview(),
            texts: [sceneName, storyText],
        });

        return {
            chatId: getChatId(),
            messageId: idx,
            swipeId,
            placeName: sceneName,
            timeText,
            weatherText,
            present: [...presentSet],
            foes: [...foeSet],
            userLine,
            earlierText,
            storyText,
            inlineJson: extractInlineScribeJson(rawText),
            worldview,
        };
    }

    // 查找同地点或上一楼层已存的 Checked 地图，用于增量更新或直接展示
    function findPreviousSnapshot(chatId, pKey, beforeMessageId = Infinity) {
        if (!pKey) return null;
        const rec = readChatRecord(chatId);
        // 优先从当前聊天栈 <= beforeMessageId 的最近楼层找同地点快照（兼容删楼与切 swipe）
        const ctx = context();
        const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
        if (chat.length && Number.isFinite(beforeMessageId)) {
            for (let i = Math.min(chat.length - 1, beforeMessageId); i >= 0; i--) {
                const msg = chat[i];
                if (!msg || msg.is_user || msg.is_system) continue;
                const sw = Number.isInteger(msg.swipe_id) ? msg.swipe_id : 0;
                const hit = rec.floors[`${i}:${sw}`];
                if (hit && hit.placeKey === pKey && hit.map) return hit;
            }
        }
        const byPlace = rec.places[pKey];
        if (byPlace && byPlace.map) return byPlace;
        return null;
    }

    function saveSnapshot(chatId, pKey, placeName, worldview, checked, messageId = -1, swipeId = 0, previousDressing = null) {
        const rec = readChatRecord(chatId);
        const now = Date.now();
        const dressed = dressCheckedSceneMap(checked, {
            worldview,
            placeKey: pKey,
            previousDressing,
        });
        const entry = {
            placeKey: pKey,
            placeName: placeName || checked.map?.place?.name || pKey,
            worldview,
            map: checked.map,
            derived: checked.derived,
            dressing: dressed?.dressing || null,
            updatedMessageId: messageId,
            updatedSwipeId: swipeId,
            updatedAt: now,
        };
        rec.places[pKey] = entry;
        if (Number.isInteger(messageId) && messageId >= 0) {
            rec.floors[`${messageId}:${swipeId}`] = entry;
        }
        writeChatRecord(chatId, rec);
        return entry;
    }

    // 从最近聊天楼层栈查找上一站不同地点名，供换地重绘时推演来路方向
    function findPreviousPlaceName(currentPlaceName = '') {
        const curKey = placeKey(currentPlaceName);
        const ctx = context();
        const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
        for (let i = chat.length - 1; i >= Math.max(0, chat.length - 12); i--) {
            const msg = chat[i];
            if (!msg || msg.is_user || msg.is_system || typeof msg.mes !== 'string') continue;
            const parsed = extractSceneDirectives(msg.mes);
            const scenes = parsed.directives.filter(d => d.type === 'scene');
            let pName = scenes.length ? scenes[scenes.length - 1].scene : '';
            if (!pName) {
                const alt = msg.mes.match(/(?:\[|【)(?:当前)?(?:场景|地点)\s*[:：]\s*([^\]】|\n]+)(?:\]|】)/);
                if (alt) pName = alt[1].trim();
            }
            if (pName && placeKey(pName) !== curKey) return pName;
        }
        return '';
    }

    // 默认不改写用户数据库表；仅当玩家显式开启 autoAddPlace 时，向地点表插入轻量基础行（绝不写入大段「场景布局」JSON，防止世界书上下文膨胀）
    async function syncPlaceToDatabase({ placeName, storyText, timeText, weatherText, present, settings }) {
        if (settings.autoAddPlace !== true) {
            return { ok: false, reason: 'auto-add-disabled' };
        }
        const api = globalObject.AutoCardUpdaterAPI;
        if (!api || !placeName) return { ok: false, reason: 'no-api-or-place' };
        const client = createShujukuClient(api);
        try {
            await client.waitForTableFillIdle({ timeoutMs: 22000 });
        } catch { /* 超时后仍尝试读取 */ }
        if (destroyed) return { ok: false, reason: 'destroyed' };

        const model = readMapModel(client.readTables());
        if (model.status !== 'ready' || !model.tables.length) {
            return { ok: false, reason: model.status };
        }

        const parts = String(placeName).split(/\s*[·・\-—/]\s*/).map(s => s.trim()).filter(Boolean);
        const leafName = parts[parts.length - 1] || placeName;
        const parentName = parts.length >= 2 ? parts[parts.length - 2] : '';

        let match = locateMapScene(model, placeName);
        if (!match.location && leafName !== placeName) {
            match = locateMapScene(model, leafName);
        }
        if (match.location) {
            return { ok: true, action: 'matched-existing', tableName: match.location.table.name };
        }

        const table = model.tables[0];
        let parentRowId = '';
        if (parentName) {
            const pHit = table.locations.find(l => l.name === parentName && l.rowId);
            if (pHit) parentRowId = pHit.rowId;
        }
        const siblingLocs = table.locations.filter(l => (l.parentRowId || '') === parentRowId);
        const [nx, ny] = computeNextMapCoords(siblingLocs, placeName);
        const newId = nextTableRowId(table);
        const desc = summarizeDescription(storyText, timeText, weatherText);
        const charText = (present || []).filter(Boolean).join('、');

        const rowData = {};
        for (const col of table.columns) {
            if (col === 'row_id' || col === '地点ID') rowData[col] = newId;
            else if (col === '上级地点ID') rowData[col] = parentRowId;
            else if (col === '地点名称' || col === '名称') rowData[col] = parentRowId ? leafName : placeName;
            else if (col === 'x') rowData[col] = String(nx);
            else if (col === 'y') rowData[col] = String(ny);
            else if (col === '场景描述' || col === '说明') rowData[col] = desc;
            else if (col === '角色') rowData[col] = charText;
            else if (col === '排序') rowData[col] = String(table.rows.length + 1);
            else rowData[col] = '';
        }

        const ins = await client.insertRow(table.name, rowData);
        if (ins.ok) {
            await client.refresh();
            return { ok: true, action: 'inserted-place', tableName: table.name, rowId: newId, x: nx, y: ny };
        }
        return { ok: false, reason: ins.reason || 'insert-failed' };
    }

    async function callScribeModel(promptInput, routeLlm, signal, shouldStart) {
        if (!secondaryLlm || typeof secondaryLlm.request !== 'function') {
            throw new Error('副模型接口未就绪');
        }
        const req = buildScribeMessages(promptInput);
        return secondaryLlm.request(req, {
            ...routeLlm,
            timeoutMs: 75000,
            retries: 1,
            signal,
            shouldStart,
        });
    }

    async function executeSurvey(taskInput) {
        const settings = normalizeSceneMapSettings(readSettings());
        const chatId = taskInput.chatId || getChatId();
        const placeName = String(taskInput.placeName || '').trim() || '当前场所';
        const pKey = placeKey(placeName) || 'current';
        const heroName = getHeroName();
        const worldview = taskInput.worldview || resolveSceneMapWorldview({ worldview: readWorldview(), texts: [placeName, taskInput.storyText || ''] });

        const roster = [{ name: heroName, side: 'player' }];
        for (const name of taskInput.present || []) {
            const clean = String(name || '').trim();
            if (clean && clean !== heroName && !roster.some(r => r.name === clean)) {
                roster.push({ name: clean, side: 'ally' });
            }
        }
        for (const name of taskInput.foes || []) {
            const clean = String(name || '').trim();
            if (clean && clean !== heroName && !roster.some(r => r.name === clean)) {
                roster.push({ name: clean, side: 'foe' });
            }
        }

        // 若本楼直接附带了内联 <SceneMap> 或 <书记> JSON，优先直接校验落盘，省去副模型调用
        if (taskInput.inlineJson && !taskInput.force) {
            const parsedInline = parseJson(taskInput.inlineJson);
            if (parsedInline.value) {
                const checkedInline = ensureCheckedSceneMap(parsedInline.value, { roster, hero: heroName, placeName, fillMissingRoster: true });
                if (checkedInline && checkedInline.map.areas.length) {
                    const entry = saveSnapshot(chatId, pKey, placeName, worldview, checkedInline, taskInput.messageId, taskInput.swipeId);
                    await syncPlaceToDatabase({ ...taskInput, placeName, checkedMap: checkedInline.map, settings });
                    statusState = { busy: false, phase: 'ready', placeKey: pKey, placeName, error: '', lastUpdatedAt: entry.updatedAt };
                    emit();
                    return { ok: true, entry, mode: 'inline' };
                }
            }
        }

        const prev = taskInput.force ? null : findPreviousSnapshot(chatId, pKey, Number.isInteger(taskInput.messageId) ? taskInput.messageId - 1 : Infinity);
        let mode = prev && prev.map ? 'delta' : 'full';

        // 若数据库表「场景布局」里已有现成的 SceneMap 且非强制重绘，也可作为 delta 的基准图
        let storedBase = prev;
        if (!storedBase && !taskInput.force && taskInput.tableSceneLayout) {
            const fromTable = ensureCheckedSceneMap(taskInput.tableSceneLayout, { roster, hero: heroName, placeName, fillMissingRoster: true });
            if (fromTable && fromTable.map.areas.length) {
                storedBase = fromTable;
                mode = 'delta';
            }
        }

        if (activeAbort) activeAbort.abort();
        const controller = new (globalObject.AbortController || AbortController)();
        activeAbort = controller;
        const shouldStart = () => !destroyed && !controller.signal.aborted && getChatId() === chatId;

        statusState = { busy: true, phase: mode === 'delta' ? 'updating' : 'surveying', placeKey: pKey, placeName, error: '', lastUpdatedAt: statusState.lastUpdatedAt };
        emit();

        try {
            const profiles = await Promise.resolve(readProfiles()).catch(() => []);
            const { llm: routeLlm } = sceneMapRequestRoute(settings, readLlm(), Array.isArray(profiles) ? profiles : profiles?.list);

            // 等待数据库填表插件空闲后再读取与测绘，避免与数据库自动填表争抢连接
            if (globalObject.AutoCardUpdaterAPI && taskInput.waitTableIdle !== false) {
                const client = createShujukuClient(globalObject.AutoCardUpdaterAPI);
                await client.waitForTableFillIdle({ timeoutMs: 20000 }).catch(() => {});
            }
            if (!shouldStart()) return { ok: false, reason: 'cancelled' };

            const prevPlace = findPreviousPlaceName(placeName);

            const basePrompt = {
                placeName,
                previousPlaceName: prevPlace,
                regionName: taskInput.regionName || '',
                timeText: taskInput.timeText || '',
                weatherText: taskInput.weatherText || '',
                heroName,
                roster,
                userLine: taskInput.userLine || '',
                earlierText: taskInput.earlierText || '',
                storyText: taskInput.storyText || '',
                placeDescription: taskInput.placeDescription || '',
                worldview,
            };

            let checked = null;

            if (mode === 'delta' && storedBase?.map) {
                const rawReply = await callScribeModel({
                    ...basePrompt,
                    mode: 'delta',
                    storedMap: storedBase.map,
                    storedSketch: sketch(storedBase),
                }, routeLlm, controller.signal, shouldStart);

                const parsed = parseJson(rawReply);
                if (parsed.value && typeof parsed.value === 'object') {
                    // 若模型直接返回了整张新图（带 place.grid），按整张新图接收
                    if (parsed.value.place && parsed.value.place.grid) {
                        const c = coerceMap(parsed.value);
                        if (c.map && c.map.areas.length) {
                            checked = checkMap(c.map, { roster, hero: heroName, mode: 'full', fillMissingRoster: true });
                        }
                    } else {
                        const d = coerceDelta(parsed.value);
                        if (d.delta?.scene_changed) {
                            mode = 'full';
                        } else if (d.delta) {
                            const merged = applyDelta(storedBase.map, d.delta);
                            checked = checkMap(merged, { roster, hero: heroName, mode: 'delta', fillMissingRoster: true });
                        }
                    }
                } else {
                    // delta 解析失败时保留原图并仅同步人物站位，不轻易丢弃已绘好的空间
                    checked = checkMap(storedBase.map, { roster, hero: heroName, mode: 'delta', fillMissingRoster: true });
                }
            }

            if (mode === 'full' && !checked) {
                let rawReply = await callScribeModel({ ...basePrompt, mode: 'full' }, routeLlm, controller.signal, shouldStart);
                let parsed = parseJson(rawReply);
                let coerced = parsed.value ? coerceMap(parsed.value) : { map: null, errors: [parsed.error || '返回格式无效'] };
                let candidate = coerced.map && coerced.map.areas.length
                    ? checkMap(coerced.map, { roster, hero: heroName, mode: 'full', fillMissingRoster: true })
                    : null;

                // 四方世界式单次纠错重问：仅在无有效区域或存在致命结构断连（fatal）时才重问一次，避免因轻微家具摆位或漏标人物白耗一次模型调用
                const criticalErrors = [
                    ...(coerced.errors || []),
                    ...(candidate ? candidate.errors : ['未生成任何有效区域多边形']),
                ];
                const needsRetry = !candidate || !candidate.map.areas.length || candidate.fatal === true;
                if (needsRetry && shouldStart()) {
                    const retryReply = await callScribeModel({
                        ...basePrompt,
                        mode: 'full',
                        repairHint: buildReaskHint(criticalErrors),
                    }, routeLlm, controller.signal, shouldStart);
                    const retryParsed = parseJson(retryReply);
                    const retryCoerced = retryParsed.value ? coerceMap(retryParsed.value) : { map: null };
                    if (retryCoerced.map && retryCoerced.map.areas.length) {
                        const retryChecked = checkMap(retryCoerced.map, { roster, hero: heroName, mode: 'full', fillMissingRoster: true });
                        if (!candidate || retryChecked.errors.length <= candidate.errors.length) {
                            candidate = retryChecked;
                        }
                    }
                }

                if (candidate && candidate.map.areas.length) {
                    checked = candidate;
                } else {
                    throw new Error(criticalErrors[0] || '副模型未返回有效的空间平面数据');
                }
            }

            if (!checked || !checked.map?.areas?.length) {
                throw new Error('测绘结果缺少可绘制的空间区域');
            }
            if (!checked.map.place.name) checked.map.place.name = placeName;

            const entry = saveSnapshot(chatId, pKey, placeName, worldview, checked, taskInput.messageId, taskInput.swipeId, storedBase?.dressing || null);
            const dbSync = await syncPlaceToDatabase({
                placeName,
                storyText: taskInput.storyText || '',
                timeText: taskInput.timeText || '',
                weatherText: taskInput.weatherText || '',
                present: roster.filter(r => r.side !== 'player').map(r => r.name),
                settings,
            });

            statusState = { busy: false, phase: 'ready', placeKey: pKey, placeName, error: '', lastUpdatedAt: entry.updatedAt };
            emit();
            return { ok: true, entry, mode, dbSync };
        } catch (error) {
            if (error?.reason === 'request-stale' || controller.signal.aborted) {
                statusState = { ...statusState, busy: false, phase: 'idle' };
                emit();
                return { ok: false, reason: 'cancelled' };
            }
            const msg = String(error?.message || error || '测绘失败').slice(0, 120);
            statusState = { busy: false, phase: 'error', placeKey: pKey, placeName, error: msg, lastUpdatedAt: statusState.lastUpdatedAt };
            emit();
            return { ok: false, reason: 'survey-failed', error: msg };
        } finally {
            if (activeAbort === controller) activeAbort = null;
        }
    }

    function surveyScene(input = {}) {
        const chatId = input.chatId || getChatId();
        const latestCtx = collectFloorContext(input.messageId);
        const baseCtx = pendingFloorContext && pendingFloorContext.chatId === chatId ? pendingFloorContext : {};
        const sameCurrentPlace = !input.placeName || !latestCtx.placeName || placeKey(input.placeName) === placeKey(latestCtx.placeName);
        const floorRef = sameCurrentPlace ? { ...baseCtx, ...latestCtx } : {};

        // 合并全楼角色名单与完整正文，防止阅读器停在楼首标题子页（如「（第41楼） ###」）时覆盖掉全楼正文与同场角色
        const mergedPresent = [...new Set([...(floorRef.present || []), ...(input.present || [])].filter(Boolean))];
        const mergedFoes = [...new Set([...(floorRef.foes || []), ...(input.foes || [])].filter(Boolean))];
        const inStory = cleanStoryForScribe(input.storyText || '');
        const floorStory = String(floorRef.storyText || '');
        const bestStory = floorStory.length >= inStory.length ? floorStory : inStory;

        const merged = {
            ...floorRef,
            ...input,
            present: mergedPresent,
            foes: mergedFoes,
            storyText: bestStory || input.placeDescription || '',
            chatId,
        };
        const pName = String(merged.placeName || '').trim() || '当前场所';
        const pKey = placeKey(pName) || 'current';
        const flightKey = `${chatId}:${pKey}`;
        if (inFlight.has(flightKey) && !merged.force) return inFlight.get(flightKey);

        const job = executeSurvey({ ...merged, placeName: pName }).finally(() => {
            if (inFlight.get(flightKey) === job) inFlight.delete(flightKey);
        });
        inFlight.set(flightKey, job);
        return job;
    }

    function getStoredMap(placeName, { chatId = getChatId(), messageId } = {}) {
        const pKey = placeKey(placeName);
        if (!pKey) return null;
        return findPreviousSnapshot(chatId, pKey, Number.isInteger(messageId) ? messageId : Infinity);
    }

    function getStatus() {
        const settings = normalizeSceneMapSettings(readSettings());
        return {
            defaultView: settings.defaultView,
            mode: settings.mode,
            route: settings.route,
            autoAddPlace: settings.autoAddPlace,
            ...statusState,
        };
    }

    async function setMode(nextMode) {
        const current = normalizeSceneMapSettings(readSettings());
        const normalized = normalizeSceneMapSettings({ ...current, mode: nextMode });
        if (saveModeSetting) {
            await Promise.resolve(saveModeSetting(normalized));
        }
        emit();
        return normalized;
    }

    function subscribe(listener) {
        if (typeof listener !== 'function') return () => {};
        listeners.add(listener);
        return () => { listeners.delete(listener); };
    }

    // 绑定宿主楼层完成与聊天切换事件
    if (messageHost && typeof messageHost.onImageFloorReady === 'function') {
        cleanups.push(messageHost.onImageFloorReady((messageId, floor) => {
            if (destroyed) return;
            const floorCtx = collectFloorContext(messageId, floor?.text || '');
            pendingFloorContext = floorCtx;
            const settings = normalizeSceneMapSettings(readSettings());
            if (!floorCtx.placeName && !floorCtx.storyText) return;

            // 按剔除插图标记/变量块后的纯净剧情签名去重：防止自动插图写回 [igs-img:1..6] 或 MVU 更新变量块时对同一楼重复处理
            const floorSlotKey = `${floorCtx.chatId}:${floorCtx.messageId}:${floorCtx.swipeId}`;
            const digest = `${placeKey(floorCtx.placeName)}|${[...floorCtx.present].sort().join(',')}|${floorCtx.storyText}`;
            if (surveyedFloorDigests.get(floorSlotKey) === digest) return;
            surveyedFloorDigests.set(floorSlotKey, digest);

            if (settings.mode === 'off' || settings.mode === 'on-demand') {
                // 若离线/按需模式下楼层正文中自带了 <SceneMap>/<书记> 内联 JSON，零请求校验落盘至本地存储
                if (floorCtx.inlineJson) {
                    const parsedInline = parseJson(floorCtx.inlineJson);
                    if (parsedInline.value) {
                        const checkedInline = ensureCheckedSceneMap(parsedInline.value, {
                            roster: [{ name: getHeroName(), side: 'player' }, ...floorCtx.present.map(n => ({ name: n, side: 'ally' }))],
                            hero: getHeroName(),
                            placeName: floorCtx.placeName || '当前场所',
                            fillMissingRoster: true,
                        });
                        if (checkedInline?.map?.areas?.length) {
                            const pKeyInline = placeKey(floorCtx.placeName || checkedInline.map.place?.name) || 'current';
                            saveSnapshot(floorCtx.chatId, pKeyInline, floorCtx.placeName, floorCtx.worldview, checkedInline, floorCtx.messageId, floorCtx.swipeId);
                        }
                    }
                }
                if (settings.autoAddPlace && floorCtx.placeName && globalObject.AutoCardUpdaterAPI) {
                    void syncPlaceToDatabase({
                        placeName: floorCtx.placeName,
                        storyText: floorCtx.storyText,
                        timeText: floorCtx.timeText,
                        weatherText: floorCtx.weatherText,
                        present: floorCtx.present,
                        settings,
                    }).catch(() => {});
                }
                emit();
                return;
            }
            // 仅当玩家主动开启 auto 模式时：每轮回复后后台静默自动测绘（同地增量 delta，换地重绘 full）
            void surveyScene({ ...floorCtx, waitTableIdle: true });
        }));
    }

    if (messageHost && typeof messageHost.on === 'function') {
        cleanups.push(messageHost.on('CHAT_CHANGED', () => {
            if (activeAbort) { activeAbort.abort(); activeAbort = null; }
            pendingFloorContext = null;
            surveyedFloorDigests.clear();
            statusState = { busy: false, phase: 'idle', placeKey: '', placeName: '', error: '', lastUpdatedAt: 0 };
            emit();
        }));
        cleanups.push(messageHost.on('MESSAGE_DELETED', () => {
            // 删楼回退后清理越界楼层索引，使后续增量更新自动对齐存活楼层快照
            const chatId = getChatId();
            const ctx = context();
            const len = Array.isArray(ctx?.chat) ? ctx.chat.length : -1;
            if (len < 0) return;
            const rec = readChatRecord(chatId);
            let changed = false;
            for (const key of Object.keys(rec.floors)) {
                const mId = Number.parseInt(key.split(':')[0], 10);
                if (Number.isInteger(mId) && mId >= len) {
                    delete rec.floors[key];
                    changed = true;
                }
            }
            if (changed) writeChatRecord(chatId, rec);
            emit();
        }));
    }

    function sync() {
        emit();
    }

    function destroy() {
        if (destroyed) return;
        destroyed = true;
        if (activeAbort) { activeAbort.abort(); activeAbort = null; }
        inFlight.clear();
        listeners.clear();
        while (cleanups.length) {
            try { cleanups.pop()(); } catch { /* ignore */ }
        }
    }

    return {
        getStoredMap,
        getStatus,
        surveyScene,
        setMode,
        subscribe,
        sync,
        destroy,
        collectFloorContext,
    };
}
