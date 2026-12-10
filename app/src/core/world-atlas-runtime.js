// 随探索生长大地图本地运行时（零 Token · 零写表 · 独立本地持久化）：
// 1. 监听每轮 AI 回复完成（onImageFloorReady），按楼层纯净正文签名去重，不发起任何副模型请求、不改写用户数据库表；
// 2. 在本地存储（igs:world-atlas:v1:<chatId>）中维护：
//    - 探索行迹与固定世界坐标（coords / walk），新踏足地点经四层空间锚定与 100% 防落水吸附后持久锁位；
//    - 零 Token 离线正文传闻嗅探（rumors），支持原句防幻觉核验、后续更精确方位/里程升级以及抵达后自动转正继承坐标；
//    - 跨卡离队角色轨迹记忆（lastSeenByPlace / lastSeenList），兼容 [igs-scene]/[igs-char]、MVU "/在场"、纯文本普通对话与已知角色现身动作，归队自动清除旧地暂留态；
// 3. 随 CHAT_CHANGED / MESSAGE_DELETED 同步回退越界楼层记忆，确保删楼与切 swipe 状态严格一致。

import { createShujukuClient } from '../data/shujuku/client.js';
import { readMapModel } from '../data/shujuku/map-model.js';
import { getSillyTavernContext } from '../host/tavern-helper-adapter.js';
import { extractSceneDirectives, stripIllustrationMarkers } from '../scene/scene-directives.js';
import { stripMarkerDirectives } from '../scene/directive-tags.js';
import { hashString } from '../visual/map-gen/seed-random.js';
import { MAP_GEN_VERSION } from '../visual/map-gen/index.js';
import {
    classifyAtlasPlace, createWorldAtlasField, dbNormalizedToWorld, extractOfflineStoryRumors,
    extractSettlementHierarchy, inferAtlasAnchorPlacement, isShorePlace, normalizePlaceKey,
    resolveAtlasWorldview, snapPointToTerrain, verifyRumorQuote, worldToDbNormalized,
} from '../visual/map-gen/world-atlas-field.js';

const STORAGE_PREFIX = 'igs:world-atlas:v1:';
const NON_NAME_WORDS = new Set([
    '旁白', '系统', '提示', '说明', '注释', '选项', '时间', '地点', '天气', '场景', '状态', '手记',
    '你', '我', '他', '她', '它', '主角', '众人', '大家', '少女', '少年', '青年', '男人', '女人', '老者', '店员', '路人',
]);
const REMOTE_MENTION_PREFIX_RE = /(?:想起|回忆|听说|听闻|留在|还在|不见|没见|离开前|之前|关于|提起|说起|担心|寻找|去找)$/;

function detectKnownNpcPresence(cleanText, knownNames) {
    const present = [];
    const text = String(cleanText || '');
    if (!text || !knownNames?.size) return present;
    for (const rawName of (typeof knownNames.keys === 'function' ? knownNames.keys() : knownNames)) {
        const name = String(rawName || '').trim();
        if (!name) continue;
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(
            `${escaped}(?:[^。！？\\n]{0,14}(?:[：:]\\s*[「『“"]|(?:说道|道|笑道|问|问道|喊道|叫道|叹道|答道|低声道|轻声道)\\s*[：:]?\\s*[「『“"])|(?:推门|走进|走入|迈步|快步|赶来|赶过|来到|起身|站起|坐下|坐到|凑近|走近|转身|抬头|望向|看向|递过|伸手|拍了拍|拉住|笑着|轻声|低声|点头|摇头))`,
            'g',
        );
        let m;
        while ((m = re.exec(text))) {
            const prefix = text.slice(Math.max(0, m.index - 8), m.index);
            if (REMOTE_MENTION_PREFIX_RE.test(prefix)) continue;
            present.push(name);
            break;
        }
    }
    return present;
}

function extractPlainDialogueSpeakers(cleanText, heroName) {
    const found = [];
    const lines = String(cleanText || '').split('\n');
    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;
        const bracketMatch = line.match(/^\[([^\]|:\s]{1,12})\|[^\]\n]+\]$/);
        const colonMatch = !bracketMatch && line.match(/^([\u4e00-\u9fa5A-Za-z·・]{1,10})\s*[：:]\s*[「『“"]/);
        const candidate = (bracketMatch?.[1] || colonMatch?.[1] || '').trim();
        if (!candidate || candidate === heroName || NON_NAME_WORDS.has(candidate) || /^[?？\d]+$/.test(candidate)) continue;
        if (!found.includes(candidate)) found.push(candidate);
        if (found.length >= 8) break;
    }
    return found;
}

function cleanStoryForAtlas(rawText) {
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
        .replace(/^\s*[（(]第\s*\d+\s*楼[）)]\s*$/gm, '');
    const { strippedText } = extractSceneDirectives(raw);
    return stripMarkerDirectives(strippedText).replace(/\n{3,}/g, '\n\n').trim().slice(0, 3600);
}

export function createWorldAtlasRuntime(options = {}) {
    const globalObject = options.global || globalThis;
    const messageHost = options.messageHost || null;
    const readWorldview = typeof options.readWorldview === 'function' ? options.readWorldview : () => '';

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

    const memoryCache = new Map();
    const processedDigests = new Map();
    let destroyed = false;
    const cleanups = [];

    function readRecord(chatId = getChatId()) {
        const id = chatId || 'default';
        if (memoryCache.has(id)) return memoryCache.get(id);
        let parsed = null;
        try {
            const raw = storage()?.getItem(`${STORAGE_PREFIX}${id}`);
            if (raw) parsed = JSON.parse(raw);
        } catch { parsed = null; }
        const rec = parsed && typeof parsed === 'object'
            ? {
                coords: parsed.coords && typeof parsed.coords === 'object' ? parsed.coords : {},
                walk: Array.isArray(parsed.walk) ? parsed.walk : [],
                rumors: parsed.rumors && typeof parsed.rumors === 'object' ? parsed.rumors : {},
                lastSeen: parsed.lastSeen && typeof parsed.lastSeen === 'object' ? parsed.lastSeen : {},
            }
            : { coords: {}, walk: [], rumors: {}, lastSeen: {} };
        memoryCache.set(id, rec);
        return rec;
    }

    function writeRecord(chatId, rec) {
        const id = chatId || 'default';
        memoryCache.set(id, rec);
        try {
            storage()?.setItem(`${STORAGE_PREFIX}${id}`, JSON.stringify(rec));
        } catch { /* 存储配额满时保留内存态 */ }
    }

    function extractFloorInfo(messageId, floorTextOverride = '') {
        const ctx = context();
        const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
        const idx = Number.isInteger(messageId) && messageId >= 0 ? messageId : chat.length - 1;
        const msg = chat[idx] || null;
        const rawText = floorTextOverride || (typeof msg?.mes === 'string' ? msg.mes : '');
        const swipeId = Number.isInteger(msg?.swipe_id) ? msg.swipe_id : 0;
        const hero = getHeroName();

        let sceneName = '';
        let timeText = '';
        const presentSet = new Set();
        const foeSet = new Set();

        const parsedCur = extractSceneDirectives(rawText);
        const curScenes = parsedCur.directives.filter(d => d.type === 'scene');
        if (curScenes.length) {
            const last = curScenes[curScenes.length - 1];
            sceneName = last.scene;
            timeText = last.time || '';
            (last.present || []).forEach(n => presentSet.add(n));
        } else {
            const altScene = rawText.match(/(?:\[|【)(?:当前)?(?:场景|地点)\s*[:：]\s*([^\]】|\n]+)(?:\]|】)/);
            if (altScene) {
                sceneName = altScene[1].trim();
                const altTime = rawText.match(/(?:\[|【)(?:当前)?时间\s*[:：]\s*([^\]】|\n]+)(?:\]|】)/);
                if (altTime) timeText = altTime[1].trim();
            } else {
                for (let i = idx - 1; i >= Math.max(0, idx - 6); i--) {
                    const prevMes = chat[i]?.mes;
                    if (typeof prevMes !== 'string') continue;
                    const prevScenes = extractSceneDirectives(prevMes).directives.filter(d => d.type === 'scene');
                    if (prevScenes.length) {
                        sceneName = prevScenes[prevScenes.length - 1].scene;
                        timeText = prevScenes[prevScenes.length - 1].time || '';
                        break;
                    }
                    const prevAlt = prevMes.match(/(?:\[|【)(?:当前)?(?:场景|地点)\s*[:：]\s*([^\]】|\n]+)(?:\]|】)/);
                    if (prevAlt) { sceneName = prevAlt[1].trim(); break; }
                }
            }
        }

        for (const d of parsedCur.directives) {
            if ((d.type === 'char' || d.type === 'thought') && d.character && !/^[?？]+$/.test(d.character)) {
                presentSet.add(d.character);
            }
        }
        for (const fm of rawText.matchAll(/\[igs-foe:([^|\]]+)/gi)) {
            const fn = String(fm[1] || '').trim();
            if (fn) { foeSet.add(fn); presentSet.add(fn); }
        }
        const mvuPresent = rawText.match(/"path"\s*:\s*"\/在场"\s*,\s*"value"\s*:\s*\{([\s\S]*?)\}\s*\}/);
        if (mvuPresent) {
            for (const km of mvuPresent[1].matchAll(/"([^"\\]+)"\s*:\s*\{/g)) {
                const nm = km[1].trim();
                if (nm && nm !== hero && !NON_NAME_WORDS.has(nm)) presentSet.add(nm);
            }
        }

        const storyText = cleanStoryForAtlas(rawText);
        if (storyText) {
            for (const sp of extractPlainDialogueSpeakers(storyText, hero)) {
                presentSet.add(sp);
            }
        }
        const worldview = resolveAtlasWorldview({
            worldview: readWorldview(),
            texts: [sceneName, storyText],
        });

        return {
            chatId: getChatId(),
            messageId: idx,
            swipeId,
            placeName: sceneName,
            timeText,
            present: [...presentSet].filter(n => n && n !== hero && !NON_NAME_WORDS.has(n)),
            foes: [...foeSet],
            storyText,
            worldview,
        };
    }

    function getAtlasFootprints(chatId = getChatId()) {
        const rec = readRecord(chatId);
        const ctx = context();
        const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
        const walkNames = [];
        const walkTimes = [];
        const firstFloorByKey = new Map();
        const charLastSeen = new Map();
        const heroName = getHeroName();
        let lastAiFloorIdx = -1;
        let lastAiKey = '';
        let lastAiLeafKey = '';
        let curFloorPlaceName = '';
        let curFloorTime = '';
        let latestFloorChars = new Set();

        for (let i = 0; i < chat.length; i++) {
            const msg = chat[i];
            if (!msg || msg.is_user || msg.is_system || typeof msg.mes !== 'string') continue;
            lastAiFloorIdx = i;
            let pName = '';
            let pTime = '';
            const parsedFloor = extractSceneDirectives(msg.mes);
            const scenes = parsedFloor.directives.filter(d => d.type === 'scene');
            const floorChars = new Set();
            const floorFoes = new Set();
            if (scenes.length) {
                const lastSc = scenes[scenes.length - 1];
                pName = lastSc.scene;
                pTime = lastSc.time || '';
                (lastSc.present || []).forEach(c => floorChars.add(c));
            } else {
                const alt = msg.mes.match(/(?:\[|【)(?:当前)?(?:场景|地点)\s*[:：]\s*([^\]】|\n]+)(?:\]|】)/);
                if (alt) pName = alt[1].trim();
                const altT = msg.mes.match(/(?:\[|【)(?:当前)?时间\s*[:：]\s*([^\]】|\n]+)(?:\]|】)/);
                if (altT) pTime = altT[1].trim();
            }
            for (const d of parsedFloor.directives) {
                if ((d.type === 'char' || d.type === 'thought') && d.character && !/^[?？]+$/.test(d.character)) {
                    floorChars.add(d.character);
                }
            }
            for (const fm of msg.mes.matchAll(/\[igs-foe:([^|\]]+)/gi)) {
                const fn = String(fm[1] || '').trim();
                if (fn) { floorFoes.add(fn); floorChars.add(fn); }
            }
            const mvuPresent = msg.mes.match(/"path"\s*:\s*"\/在场"\s*,\s*"value"\s*:\s*\{([\s\S]*?)\}\s*\}/);
            if (mvuPresent) {
                for (const km of mvuPresent[1].matchAll(/"([^"\\]+)"\s*:\s*\{/g)) {
                    const nm = km[1].trim();
                    if (nm && nm !== heroName && !NON_NAME_WORDS.has(nm)) floorChars.add(nm);
                }
            }
            const cleanBody = cleanStoryForAtlas(msg.mes);
            if (cleanBody) {
                for (const sp of extractPlainDialogueSpeakers(cleanBody, heroName)) floorChars.add(sp);
                if (charLastSeen.size) {
                    for (const presentKnown of detectKnownNpcPresence(cleanBody, charLastSeen)) floorChars.add(presentKnown);
                }
            }

            if (pName) curFloorPlaceName = pName;
            if (pTime) curFloorTime = pTime;

            const activePlaceName = pName || curFloorPlaceName;
            latestFloorChars = new Set();
            for (const rawC of floorChars) {
                const cn = String(rawC || '').trim();
                if (!cn || cn === heroName || NON_NAME_WORDS.has(cn)) continue;
                latestFloorChars.add(cn);
            }

            if (!activePlaceName) continue;
            const k = normalizePlaceKey(activePlaceName);
            if (!k) continue;
            const parts = activePlaceName.split(/\s*[·・\-—/]\s*/).filter(Boolean);
            const leafKey = parts.length >= 2 ? normalizePlaceKey(parts[parts.length - 1]) : '';
            const rootKey = parts.length >= 2 ? normalizePlaceKey(parts[0]) : '';

            for (const cn of latestFloorChars) {
                charLastSeen.set(cn, {
                    name: cn,
                    pKey: k,
                    leafKey,
                    placeName: activePlaceName,
                    floor: i + 1,
                    time: curFloorTime || pTime || '',
                    foe: floorFoes.has(cn),
                });
            }

            if (!firstFloorByKey.has(k)) firstFloorByKey.set(k, i);
            if (walkNames[walkNames.length - 1] !== activePlaceName) {
                walkNames.push(activePlaceName);
                walkTimes.push(pTime || curFloorTime || '');
            } else if (pTime) {
                walkTimes[walkTimes.length - 1] = pTime;
            }
            lastAiKey = k;
            lastAiLeafKey = leafKey || k;

            if (parts.length >= 2) {
                if (leafKey && !firstFloorByKey.has(leafKey)) firstFloorByKey.set(leafKey, i);
                if (rootKey && !firstFloorByKey.has(rootKey)) firstFloorByKey.set(rootKey, i);
            }
        }

        if (!chat.length && rec.lastSeen && typeof rec.lastSeen === 'object') {
            for (const entry of Object.values(rec.lastSeen)) {
                if (!entry?.name || !entry?.pKey) continue;
                charLastSeen.set(entry.name, entry);
            }
            const lastWalk = (rec.walk || [])[rec.walk.length - 1] || '';
            if (lastWalk) {
                lastAiKey = normalizePlaceKey(lastWalk);
                const wParts = lastWalk.split(/\s*[·・\-—/]\s*/).filter(Boolean);
                lastAiLeafKey = wParts.length >= 2 ? normalizePlaceKey(wParts[wParts.length - 1]) : lastAiKey;
            }
        }

        for (const wName of rec.walk || []) {
            const k = normalizePlaceKey(wName);
            if (k && !firstFloorByKey.has(k)) firstFloorByKey.set(k, 0);
            if (!chat.length && walkNames[walkNames.length - 1] !== wName) walkNames.push(wName);
        }

        const freshKey = (lastAiFloorIdx > 0 && lastAiKey && firstFloorByKey.get(lastAiKey) === lastAiFloorIdx)
            ? lastAiKey
            : '';
        const previousPlaceName = walkNames.length >= 2 ? walkNames[walkNames.length - 2] : (walkNames[0] || '');
        const previousTimeText = walkTimes.length >= 2 ? walkTimes[walkTimes.length - 2] : '';

        const visitedExtendedKeys = new Set(firstFloorByKey.keys());
        for (const nm of walkNames) {
            const h = extractSettlementHierarchy(nm, '');
            if (h.hubKey) visitedExtendedKeys.add(h.hubKey);
            const lk = normalizePlaceKey(h.leafName);
            if (lk) visitedExtendedKeys.add(lk);
        }
        const activeRumors = [];
        for (const [rKey, rVal] of Object.entries(rec.rumors || {})) {
            if (!rVal?.name || visitedExtendedKeys.has(rKey)) continue;
            if (chat.length && Number.isInteger(rVal.messageId) && rVal.messageId >= chat.length) continue;
            activeRumors.push({ pKey: rKey, ...rVal });
        }

        const lastSeenByPlace = {};
        const lastSeenList = [];
        const pushIntoKey = (bucketKey, item) => {
            if (!bucketKey) return;
            if (!lastSeenByPlace[bucketKey]) lastSeenByPlace[bucketKey] = [];
            if (!lastSeenByPlace[bucketKey].some(existing => existing.name === item.name)) {
                lastSeenByPlace[bucketKey].push(item);
            }
        };
        const sortedInfos = [...charLastSeen.values()].sort((a, b) => (b.floor || 0) - (a.floor || 0));
        for (const info of sortedInfos) {
            if (!info.pKey) continue;
            const atCurrentPlace = info.pKey === lastAiKey
                || (lastAiLeafKey && (info.pKey === lastAiLeafKey || info.leafKey === lastAiLeafKey))
                || latestFloorChars.has(info.name);
            if (atCurrentPlace) continue;
            const recordItem = {
                name: info.name,
                floor: info.floor,
                placeName: info.placeName || '',
                pKey: info.pKey,
                leafKey: info.leafKey || '',
                time: info.time || '',
                foe: Boolean(info.foe),
            };
            lastSeenList.push(recordItem);
            pushIntoKey(info.pKey, recordItem);
            if (info.leafKey && info.leafKey !== info.pKey && info.leafKey !== lastAiKey && info.leafKey !== lastAiLeafKey) {
                pushIntoKey(info.leafKey, recordItem);
            }
        }

        return {
            visitedKeys: [...firstFloorByKey.keys()],
            walkSequence: walkNames,
            freshKey,
            previousPlaceName,
            previousTimeText,
            savedCoords: { ...(rec.coords || {}) },
            rumors: activeRumors,
            lastSeenByPlace,
            lastSeenList,
        };
    }

    function resolveAndSaveAtlasCoords({
        chatId, tableUid = '', parentRowId = '', placeName, leafName, storyText = '',
        previousPlaceName = '', prevTimeText = '', curTimeText = '', worldview = 'fantasy',
        scribeDir = '', scribeSpan = '', scribeDistance = '', siblingLocs = [], isRumor = false,
        forceReanchor = false,
    }) {
        const rec = readRecord(chatId);
        const displayName = parentRowId ? leafName : placeName;
        const pKey = normalizePlaceKey(displayName) || normalizePlaceKey(placeName);
        const existingSaved = rec.coords[pKey];
        if (!forceReanchor && existingSaved && Number.isFinite(existingSaved.wx) && Number.isFinite(existingSaved.wy)) {
            if (!isRumor && rec.walk[rec.walk.length - 1] !== displayName) {
                rec.walk.push(displayName);
                writeRecord(chatId, rec);
            }
            return { wx: existingSaved.wx, wy: existingSaved.wy, db: worldToDbNormalized(existingSaved.wx, existingSaved.wy) };
        }
        if (!isRumor && !forceReanchor) {
            const hier = extractSettlementHierarchy(displayName, storyText);
            const candidateKeys = [hier.hubKey, normalizePlaceKey(hier.leafName)].filter(Boolean);
            for (const ck of candidateKeys) {
                const rm = rec.rumors?.[ck];
                const rmCoord = rec.coords?.[ck];
                const inherit = (rmCoord && Number.isFinite(rmCoord.wx) && Number.isFinite(rmCoord.wy)) ? rmCoord
                    : (rm && Number.isFinite(rm.wx) && Number.isFinite(rm.wy)) ? rm : null;
                if (inherit) {
                    rec.coords[pKey] = {
                        name: displayName,
                        wx: inherit.wx,
                        wy: inherit.wy,
                        dir: inherit.dir || scribeDir || '',
                        span: inherit.span || scribeSpan || '',
                        distance: inherit.distance || scribeDistance || '',
                        hubKey: hier.hubKey || ck,
                        prevTime: prevTimeText || '',
                        curTime: curTimeText || '',
                        fromKey: normalizePlaceKey(previousPlaceName) || '',
                    };
                    if (rec.walk[rec.walk.length - 1] !== displayName) rec.walk.push(displayName);
                    writeRecord(chatId, rec);
                    return { wx: inherit.wx, wy: inherit.wy, db: worldToDbNormalized(inherit.wx, inherit.wy) };
                }
            }
        }

        const seed = hashString([MAP_GEN_VERSION, 'atlas', chatId, tableUid, parentRowId, 0].map(s => String(s ?? '')).join('\u0001'));
        const hasSea = /(?:海|港|沙滩|码头|海湾|岛)/.test(`${displayName} ${storyText}`);
        const field = createWorldAtlasField(seed, { hasSeaHint: hasSea });
        const category = classifyAtlasPlace(displayName, storyText);

        const placedPts = [];
        const hubs = new Map();
        const registerHub = (nm, wx, wy, savedHubKey = '') => {
            const hier = extractSettlementHierarchy(nm, '');
            const hk = savedHubKey || hier.hubKey || (hier.zone === 'macro' ? normalizePlaceKey(nm) : (placedPts.length === 1 ? '__origin_hub__' : ''));
            if (!hk || hier.zone === 'outskirts') return hk;
            const cur = hubs.get(hk);
            if (!cur) hubs.set(hk, { hubKey: hk, name: hier.hubName || nm, cx: wx, cy: wy, count: 1 });
            else cur.count += 1;
            return hk;
        };

        for (const loc of siblingLocs) {
            const lk = normalizePlaceKey(loc.name);
            if (rec.coords[lk]) {
                const c = rec.coords[lk];
                const hk = registerHub(loc.name, c.wx, c.wy, c.hubKey);
                placedPts.push({ wx: c.wx, wy: c.wy, name: loc.name, pKey: lk, hubKey: hk });
            } else if (Number.isFinite(loc.x) && Number.isFinite(loc.y)) {
                const [wx, wy] = dbNormalizedToWorld(loc.x, loc.y, siblingLocs.length <= 3 ? 0.36 : 0.62);
                const hk = registerHub(loc.name, wx, wy);
                placedPts.push({ wx, wy, name: loc.name, pKey: lk, hubKey: hk });
            }
        }
        for (const [ck, cv] of Object.entries(rec.coords)) {
            if (!Number.isFinite(cv?.wx) || !Number.isFinite(cv?.wy)) continue;
            if (placedPts.some(p => p.pKey === ck)) continue;
            const nm = cv.name || ck;
            const hk = registerHub(nm, cv.wx, cv.wy, cv.hubKey);
            placedPts.push({ wx: cv.wx, wy: cv.wy, name: nm, pKey: ck, hubKey: hk });
        }

        const prevKey = normalizePlaceKey(previousPlaceName);
        const prevAnchor = (prevKey && placedPts.find(p => p.pKey === prevKey))
            || (prevKey && rec.coords[prevKey] && { ...rec.coords[prevKey], name: previousPlaceName, pKey: prevKey })
            || placedPts[placedPts.length - 1]
            || null;

        let targetWx = 0, targetWy = 0;
        let hubKey = '';
        let dir = scribeDir;
        let span = scribeSpan;
        let sideConstraint = null;

        if (prevAnchor || placedPts.length > 0) {
            const anchored = inferAtlasAnchorPlacement({
                placeName: displayName,
                description: storyText,
                category,
                prevAnchor,
                hubs,
                field,
                worldview,
                explicitDir: scribeDir,
                explicitSpan: scribeSpan,
                explicitDistance: scribeDistance,
                prevTimeText,
                curTimeText,
                saltSeed: hashString(`${seed}|${displayName}`),
            });
            targetWx = anchored.wx;
            targetWy = anchored.wy;
            hubKey = anchored.hubKey || '';
            dir = anchored.dir || dir;
            span = anchored.span || span;
            sideConstraint = anchored.sideConstraint || null;
        }

        const snapped = snapPointToTerrain(field, targetWx, targetWy, {
            category,
            shore: isShorePlace(displayName, storyText, category),
            existing: placedPts.filter(p => p.pKey !== pKey),
            minClearance: hubKey ? 0.24 : 0.42,
            sideConstraint,
            salt: hashString(displayName),
        });
        const wx = Number(snapped.wx.toFixed(3));
        const wy = Number(snapped.wy.toFixed(3));
        rec.coords[pKey] = {
            name: displayName,
            wx,
            wy,
            dir: dir || '',
            span: span || '',
            distance: scribeDistance || '',
            hubKey,
            prevTime: prevTimeText || '',
            curTime: curTimeText || '',
            fromKey: prevKey || '',
        };
        if (!isRumor && rec.walk[rec.walk.length - 1] !== displayName) rec.walk.push(displayName);
        writeRecord(chatId, rec);
        return { wx, wy, db: worldToDbNormalized(wx, wy) };
    }

    function recordVerifiedRumors({ chatId = getChatId(), currentPlaceName = '', storyText = '', rawRumors = [], worldview = 'fantasy', messageId = -1, source = 'offline' }) {
        if (!Array.isArray(rawRumors) || !rawRumors.length || !storyText) return [];
        const rec = readRecord(chatId);
        const accepted = [];
        for (const r of rawRumors) {
            if (!r || !verifyRumorQuote(r.quote, storyText, r.name, currentPlaceName)) continue;
            const rKey = normalizePlaceKey(r.name);
            if (!rKey) continue;
            const prevEntry = rec.rumors[rKey] || null;
            const nextDir = r.dir || prevEntry?.dir || '';
            const nextDistance = r.distance || prevEntry?.distance || '';
            const gainedPrecision = Boolean(
                prevEntry && ((!prevEntry.distance && r.distance) || (!prevEntry.dir && r.dir)),
            );
            const fromPlace = (r.distance || r.dir || !prevEntry?.from) ? (r.from || currentPlaceName) : prevEntry.from;
            const coord = resolveAndSaveAtlasCoords({
                chatId,
                placeName: r.name,
                leafName: r.name,
                storyText: `${nextDistance} ${r.quote || ''}`,
                previousPlaceName: fromPlace,
                worldview,
                scribeDir: nextDir,
                scribeDistance: nextDistance,
                isRumor: true,
                forceReanchor: gainedPrecision,
            });
            const effectiveFloor = Number.isInteger(messageId) && messageId >= 0 ? messageId + 1 : (prevEntry?.floor || 0);
            const entry = {
                name: r.name,
                kind: (r.kind && r.kind !== 'other') ? r.kind : (prevEntry?.kind || classifyAtlasPlace(r.name, r.quote || '')),
                from: fromPlace,
                dir: nextDir,
                distance: nextDistance,
                quote: r.quote || prevEntry?.quote || '',
                source: r.source || source || prevEntry?.source || 'offline',
                floor: effectiveFloor,
                description: nextDistance
                    ? `传闻（距${fromPlace || '此前所在'}${nextDistance}）：「${r.quote || prevEntry?.quote || ''}」`
                    : `传闻提及：「${r.quote || prevEntry?.quote || ''}」`,
                wx: coord.wx,
                wy: coord.wy,
                messageId: Number.isInteger(messageId) && messageId >= 0 ? messageId : (prevEntry?.messageId ?? -1),
            };
            rec.rumors[rKey] = entry;
            accepted.push(entry);
        }
        if (accepted.length) writeRecord(chatId, rec);
        return accepted;
    }

    function recordLocalFootprint({ chatId = getChatId(), placeName, previousPlaceName = '', prevTimeText = '', curTimeText = '', worldview = 'fantasy', storyText = '' }) {
        if (!placeName) return null;
        const parts = String(placeName).split(/\s*[·・\-—/]\s*/).map(s => s.trim()).filter(Boolean);
        const leafName = parts[parts.length - 1] || placeName;
        const parentName = parts.length >= 2 ? parts[parts.length - 2] : '';

        let tableUid = '';
        let parentLocId = '';
        let siblingLocs = [];
        const api = globalObject.AutoCardUpdaterAPI;
        if (api) {
            try {
                const model = readMapModel(createShujukuClient(api).readTables());
                if (model.status === 'ready' && model.tables.length) {
                    const table = model.tables[0];
                    tableUid = table.uid || '';
                    const pHit = parentName ? table.locations.find(l => l.name === parentName && l.rowId) : null;
                    const parentRowId = pHit ? pHit.rowId : '';
                    parentLocId = pHit ? pHit.id : '';
                    siblingLocs = table.locations.filter(l => (l.parentRowId || '') === parentRowId);
                }
            } catch { /* ignore */ }
        }
        return resolveAndSaveAtlasCoords({
            chatId,
            tableUid,
            parentRowId: parentLocId,
            placeName,
            leafName,
            storyText,
            previousPlaceName,
            prevTimeText,
            curTimeText,
            worldview,
            siblingLocs,
        });
    }

    if (messageHost && typeof messageHost.onImageFloorReady === 'function') {
        cleanups.push(messageHost.onImageFloorReady((messageId, floor) => {
            if (destroyed) return;
            const info = extractFloorInfo(messageId, floor?.text || '');
            if (!info.placeName) return;
            const slotKey = `${info.chatId}:${info.messageId}:${info.swipeId}`;
            const digest = `${normalizePlaceKey(info.placeName)}|${[...info.present].sort().join(',')}|${info.storyText}`;
            if (processedDigests.get(slotKey) === digest) return;
            processedDigests.set(slotKey, digest);

            const fp = getAtlasFootprints(info.chatId);
            const prevPlace = fp.walkSequence.filter(n => normalizePlaceKey(n) !== normalizePlaceKey(info.placeName)).pop() || '';
            const prevTime = fp.previousTimeText || '';
            recordLocalFootprint({
                chatId: info.chatId,
                placeName: info.placeName,
                previousPlaceName: prevPlace,
                prevTimeText: prevTime,
                curTimeText: info.timeText || '',
                worldview: info.worldview,
                storyText: info.storyText,
            });
            if (info.present.length || info.foes.length) {
                const rec = readRecord(info.chatId);
                const pKeyHere = normalizePlaceKey(info.placeName);
                const pParts = String(info.placeName).split(/\s*[·・\-—/]\s*/).filter(Boolean);
                const leafKeyHere = pParts.length >= 2 ? normalizePlaceKey(pParts[pParts.length - 1]) : '';
                const foeSetHere = new Set(info.foes || []);
                let changed = false;
                for (const cn of new Set([...info.present, ...info.foes])) {
                    if (!cn || cn === getHeroName() || NON_NAME_WORDS.has(cn)) continue;
                    rec.lastSeen[cn] = {
                        name: cn,
                        pKey: pKeyHere,
                        leafKey: leafKeyHere,
                        placeName: info.placeName,
                        floor: (Number.isInteger(info.messageId) && info.messageId >= 0 ? info.messageId : 0) + 1,
                        messageId: Number.isInteger(info.messageId) ? info.messageId : -1,
                        time: info.timeText || '',
                        foe: foeSetHere.has(cn),
                    };
                    changed = true;
                }
                if (changed) writeRecord(info.chatId, rec);
            }
            const offlineRumors = extractOfflineStoryRumors(info.storyText, info.placeName, info.worldview);
            if (offlineRumors.length) {
                recordVerifiedRumors({
                    chatId: info.chatId,
                    currentPlaceName: info.placeName,
                    storyText: info.storyText,
                    rawRumors: offlineRumors,
                    worldview: info.worldview,
                    messageId: info.messageId,
                    source: 'offline',
                });
            }
        }));
    }

    if (messageHost && typeof messageHost.on === 'function') {
        cleanups.push(messageHost.on('CHAT_CHANGED', () => {
            processedDigests.clear();
        }));
        cleanups.push(messageHost.on('MESSAGE_DELETED', () => {
            const chatId = getChatId();
            const ctx = context();
            const len = Array.isArray(ctx?.chat) ? ctx.chat.length : -1;
            if (len < 0) return;
            const rec = readRecord(chatId);
            let changed = false;
            for (const [npcName, item] of Object.entries(rec.lastSeen || {})) {
                if (Number.isInteger(item?.messageId) && item.messageId >= len) {
                    delete rec.lastSeen[npcName];
                    changed = true;
                }
            }
            for (const [rKey, rVal] of Object.entries(rec.rumors || {})) {
                if (Number.isInteger(rVal?.messageId) && rVal.messageId >= len) {
                    delete rec.rumors[rKey];
                    changed = true;
                }
            }
            if (changed) writeRecord(chatId, rec);
        }));
    }

    function destroy() {
        if (destroyed) return;
        destroyed = true;
        while (cleanups.length) {
            try { cleanups.pop()(); } catch { /* ignore */ }
        }
    }

    return {
        getAtlasFootprints,
        recordVerifiedRumors,
        destroy,
    };
}
