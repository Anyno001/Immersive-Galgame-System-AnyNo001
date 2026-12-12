// Origin 系统核心 · 对外接口 createOriginEngine(host)。
// 来源：vicliaaa/origin-sillytavern v1.5（作者已授权移植）。酒馆事件绑定、注入、收块全在这里，界面只调下面返回的方法。
// host：getContext() / generate(kind, prompt) / saveMetadata() / settings() / saveSettings() / notify({kind,text})；可选 legacyActive()。
// 状态共享只读：getState 返回冻结对象，修改一律走 dispatch（写时浅拷）。
import {
    ORIGIN_LEGACY_KEY, ORIGIN_META_KEY, cloneForWrite, createInitialState, deepFreeze, fillSettings, hash53, hostOf, isAiMsg, newSeed, scaleOfRuleset, seededRandom, statFromPercent,
} from './origin-state.js';
import { pickTaskLine, parseGachaLines, parseRpChatLines, parseShopLines, splitBlock, splitReplyBlock } from './origin-parse.js';
import { createCx, applyManual } from './origin-apply.js';
import { buildInjection, injectInto } from './origin-inject.js';
import { flatChat, gachaPrompt, rpChatPrompt, shopPrompt, stripHtml, sysChatPrompt, taskPrompt } from './origin-gen.js';
import {
    bindPending, buildPath, compact, createLedger, removeFloors, deserializeLedger, dropFloor, getEntry, makeEntry, pendingFor, recordOp, relocateBase, replay, serializeLedger, setEntry, stepOnce, truncate,
} from './origin-ledger.js';
import { collectOriginGrants, economyContext, economyPlan, originCreditText } from './origin-economy.js';
import { anchorKey, pointFloors } from '../points/points-policy.js';
import { createGenerationTasks } from '../../host/generation-tasks.js';

export const ORIGIN_ENGINE_SYMBOL = Symbol.for('origin.engine');
// 界面允许通过 dispatch 发起的操作（计划里的列表 + 清空对话）；其余是核心内部用的。
const EXTERNAL = new Set(['buy', 'use', 'draw', 'addTask', 'editTask', 'completeTask', 'deleteTask', 'addItem', 'deleteItem', 'addShop', 'deleteShop', 'addGacha', 'deleteGacha', 'addStat', 'deleteStat', 'addSkill', 'deleteSkill', 'addPerk', 'deletePerk', 'setWorld', 'setDirection', 'pause', 'resume', 'reset', 'chatClear']);
const BY_INDEX = { buy: 'shop', use: 'bag', deleteItem: 'bag', deleteShop: 'shop', deleteGacha: 'gachaPool', deleteStat: 'stats', deleteSkill: 'skills', deletePerk: 'perks' };
const TASK_OPS = new Set(['completeTask', 'deleteTask', 'editTask']);

// 同一页面里 IGS 与天音共用一份核心：先加载的一方创建，后加载的一方复用，各自用 getSharedOriginEngine(host) 登记自己的 host。
// 核心实际用的 host 是「总开关开着的那一方」（都开时取先登记的）：只开一边时只有那一边的设置、生成通道、通知生效。
// 返回的引擎多一个 release()：本方卸载时调用，撤下本方 host 并重新同步。
export function getSharedOriginEngine(host) {
    const g = globalThis;
    let hub = g[ORIGIN_ENGINE_SYMBOL];
    if (hub && !hub.hosts.length) {
        hub.engine.stop();
        hub = null;
    }
    if (!hub) {
        const hosts = [];
        const enabledOf = (h) => { try { return Boolean(h.settings() && h.settings().enabled); } catch (e) { return false; } };
        const pick = () => hosts.find(enabledOf) || hosts[0] || null;
        const call = (name) => (...args) => { const h = pick(); return h && typeof h[name] === 'function' ? h[name](...args) : undefined; };
        // 可选字段（体系）：被选中的 host 自己提供就用它的，否则按登记顺序取第一个提供了的 host。
        const callOpt = (name) => (...args) => {
            const h = pick();
            const t = h && typeof h[name] === 'function' ? h : hosts.find((x) => typeof x[name] === 'function');
            return t ? t[name](...args) : undefined;
        };
        const proxy = {
            getContext: call('getContext'), settings: call('settings'), saveMetadata: call('saveMetadata'), saveSettings: call('saveSettings'),
            database: call('database'), wallet: call('wallet'), walletSnapshot: call('walletSnapshot'), spendingGate: call('spendingGate'),
            databaseReadiness: call('databaseReadiness'),
            generationOwner: () => pick(),
            generationIdentity: call('generationIdentity'),
            pointsEconomy: call('pointsEconomy'), ensurePointsFloor: call('ensurePointsFloor'), ensurePointsFloors: call('ensurePointsFloors'),
            creditSharedPoints: call('creditSharedPoints'), spendSharedPoints: call('spendSharedPoints'),
            recoverSharedPointsOp: call('recoverSharedPointsOp'),
            withPointsLock: (task) => {
                const h = pick();
                return typeof h?.withPointsLock === 'function' ? h.withPointsLock(task) : task();
            },
            generate: call('generate'), notify: call('notify'), legacyActive: call('legacyActive'), readRuleset: callOpt('readRuleset'),
            // 任何一方在跑自己的后台请求时都不注入。
            isBackground: () => hosts.some((h) => { try { return typeof h.isBackground === 'function' && h.isBackground(); } catch (e) { return false; } }),
        };
        const engine = createOriginEngine(proxy);
        hub = { engine, hosts };
        g[ORIGIN_ENGINE_SYMBOL] = hub;
    }
    if (host && !hub.hosts.includes(host)) hub.hosts.push(host);
    const { engine, hosts } = hub;
    let released = false;
    return Object.assign(Object.create(engine), {
        release: () => {
            if (released) return;
            released = true;
            const i = hosts.indexOf(host);
            if (i < 0) return;
            hosts.splice(i, 1);
            if (!hosts.length) {
                engine.stop();
                if (g[ORIGIN_ENGINE_SYMBOL] === hub) delete g[ORIGIN_ENGINE_SYMBOL];
            } else engine.sync();
        },
    });
}

export function createOriginEngine(host) {
    let ledger = null;
    let meta = { world: '', direction: '' };
    let chatId = null;
    let blocked = null;
    let cache = null;
    let generating = null;
    let warnedLegacy = false;
    let offs = [];
    const subs = new Set();
    let database = null;
    let databaseState = null;
    let databaseTail = Promise.resolve();
    let databaseEpoch = 0;
    let databaseOff = null;
    let databaseRecovery = null;
    let databaseReadBlocked = false;
    let readiness = null;
    let databaseLoadTask = null;
    let databaseRetryTask = null;
    let recovery = { stage: 'read', status: 'ready', reason: '', busy: false };
    let pendingSave = null;
    const pendingSaves = new Map();
    let deferredEvents = [];
    let staging = null;
    let walletValue = 0;
    let walletMode = 'legacy'; // 'legacy' | 'shared' | 'pending'
    const publishedRevisions = new Set();
    const databaseOf = () => typeof host.database === 'function' ? host.database() : null;
    const isV2Store = () => databaseState?.layout === 'v2' || database?.layout?.()?.layout === 'v2';
    const pointsEconomyReady = () => host.pointsEconomy?.() === true && walletMode !== 'pending';

    const ctx = () => { try { return host.getContext(); } catch (e) { return null; } };
    const settings = () => fillSettings(host.settings());
    // 当前体系（宿主可选提供 readRuleset()，返回 coc7 或 dnd5e）；没提供、数值系统没开或读不到按 CoC。
    const ruleId = () => { try { return typeof host.readRuleset === 'function' && host.readRuleset() === 'dnd5e' ? 'dnd5e' : 'coc7'; } catch (e) { return 'coc7'; } };
    // 回放、手动操作用的设置：带上体系 id 与倍数；倍数进回放签名，旧档没有倍数快照的记录按它重放。
    const calcSettings = () => { const s = settings(); const id = ruleId(); return { ...s, ruleId: id, ruleScale: scaleOfRuleset(id) }; };
    // 记账时的体系倍数快照。
    const snapNow = () => ({ scale: scaleOfRuleset(ruleId()), cost: settings().drawCost });
    // 展示用状态：属性加成按当前体系显示（D&D 为属性点，CoC 为百分制）。
    const shown = (st, k = 1) => {
        if (k === 1) return st;
        return { ...st, stats: (st.stats || []).map((r) => ({ ...r, val: statFromPercent(r.name, r.val, k) })) };
    };
    const idOf = (c) => {
        if (!c) return '';
        if (c.chatId) return String(c.chatId);
        if (typeof c.getCurrentChatId === 'function') { try { const id = c.getCurrentChatId(); if (id) return String(id); } catch (e) { /* */ } }
        return '';
    };
    const metaOf = (c) => {
        const m = c && (c.chatMetadata || c.chat_metadata);
        return m && typeof m === 'object' ? m : null;
    };
    // extra：结构化字段（抽奖带 tier / name / desc，给翻牌演出用）；只认 text 的宿主照旧。
    const notify = (kind, text, extra) => {
        if (staging) { staging.notifications.push([kind, text, extra]); return; }
        try { if (host.notify) host.notify({ kind, text, ...(extra || {}) }); } catch (e) { /* */ }
    };
    // 宿主插件自己发起的后台请求（写词、副模型等）也会触发全局生成事件，不注入、不记生成类型。
    const isBackground = () => { try { return typeof host.isBackground === 'function' && Boolean(host.isBackground()); } catch (e) { return false; } };

    function load() {
        if (pendingSave && chatId === idOf(ctx())) {
            return Promise.resolve({ ok: false, reason: 'origin-save-pending' });
        }
        generationTasks.invalidate();
        databaseEpoch += 1;
        detachDatabase();
        database = databaseOf();
        pendingSave = pendingSaves.get(idOf(ctx())) || null;
        deferredEvents = [];
        databaseState = null;
        blocked = null;
        if (database) {
            chatId = idOf(ctx());
            ledger = createLedger(chatId);
            meta = { world: '', direction: '' };
            cache = null;
            walletValue = 0;
            try { readiness = host.databaseReadiness?.() || null; } catch { readiness = null; }
            const source = readiness || database;
            if ((offs.length || settings().enabled) && typeof source.subscribe === 'function') {
                try { databaseOff = source.subscribe(onDatabaseUpdated); } catch { /* 手动重试仍可用 */ }
            }
            if (!chatId) return Promise.resolve(databaseWaiting('origin-no-chat'));
            if (pendingSave) return Promise.resolve(databaseFailure({ reason: 'origin-save-pending' }));
            return loadDatabase();
        }
        recovery = { stage: 'read', status: 'ready', reason: '', busy: false };
        return loadMetadata();
    }
    function loadMetadata() {
        cache = null;
        blocked = null;
        const c = ctx();
        chatId = idOf(c);
        meta = { world: '', direction: '' };
        const md = metaOf(c);
        const raw = md ? md[ORIGIN_META_KEY] : undefined;
        if (raw == null) { ledger = createLedger(chatId, null); remember(); return; }
        const r = deserializeLedger(raw, chatId);
        if (!r.ok) {
            blocked = r.reason;
            ledger = createLedger(chatId, null);
            notify('warn', r.reason === 'origin-save-newer' ? '随身系统：本聊天的存档来自更新的版本，已拒绝读取，不会覆盖原数据' : '随身系统：本聊天的存档格式不合法，已拒绝读取，不会覆盖原数据');
            return;
        }
        ledger = r.ledger;
        meta = { world: r.world, direction: r.direction };
        remember();
    }
    function ensure() {
        if (!ledger || idOf(ctx()) !== chatId || (!pendingSave && databaseOf() !== database)
            || (database && blocked === 'origin-no-chat' && Boolean(idOf(ctx())))) load();
    }
    // 不主动 saveChat：只把账本写进 chatMetadata，落盘交给宿主的防抖保存。
    function persist() {
        if (staging) { staging.dirty = true; return true; }
        if (blocked || !ledger) return false;
        const md = metaOf(ctx());
        if (!md) return false;
        md[ORIGIN_META_KEY] = serializeLedger(ledger, meta);
        try { host.saveMetadata(); } catch (e) { /* */ }
        return true;
    }
    function compute(dropLast) {
        const c = ctx();
        return replay(ledger, buildPath(c && c.chat, isAiMsg, dropLast), calcSettings());
    }
    function current() {
        ensure();
        if (database && typeof host.walletSnapshot === 'function') {
            const read = host.walletSnapshot();
            if (read?.ok && Number.isSafeInteger(read.balance)) {
                walletValue = read.balance;
                if (read.mode) walletMode = read.mode;
            }
        }
        const wallet = database ? walletValue : 0;
        const mode = database ? walletMode : 'legacy';
        const k = scaleOfRuleset(ruleId());
        if (!cache || cache.wallet !== wallet || cache.mode !== mode || cache.k !== k) {
            const rep = compute(false);
            const displayPoints = mode === 'shared' ? wallet : mode === 'pending' ? 0 : rep.state.points + wallet;
            const view = deepFreeze({ ...shown(rep.state, k), points: displayPoints, world: meta.world, direction: meta.direction, turn: rep.turn, skipped: rep.skipped });
            cache = { rep, view, wallet, mode, k };
        }
        return cache;
    }
    const getState = () => current().view;
    // 本核心自己的属性加成 [{ name, val }]（只读，同一状态返回同一数组引用）；未启用、没存档、读档被拒时为空。只读自己的 st.stats，不读 IGS。
    const EMPTY_STATS = Object.freeze([]);
    const rawStats = () => {
        try {
            if (!settings().enabled) return EMPTY_STATS;
            ensure();
            if (blocked) return EMPTY_STATS;
            return current().rep.state.stats || EMPTY_STATS;
        } catch (e) { return EMPTY_STATS; }
    };
    function emit(type, extra) {
        if (staging) { staging.events.push([type, extra]); cache = null; return; }
        cache = null;
        const st = getState();
        for (const fn of [...subs]) { try { fn(st, { type, ...(extra || {}) }); } catch (e) { /* 订阅者出错不影响核心 */ } }
    }
    function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }

    function adoptDatabase(raw) {
        const restored = deserializeLedger(raw, chatId);
        if (!restored.ok || restored.dropped.length) return { ok: false, reason: restored.reason || 'origin-database-invalid' };
        ledger = restored.ledger;
        meta = { world: restored.world, direction: restored.direction };
        cache = null;
        return { ok: true };
    }
    // 随身系统聊天元数据备份键（刻意避开 igs-chat-evidence.js 的旧版 legacy 证据键，避免误判 v2 布局）。
    // ACU 按楼层/滑页存储表格快照，切滑页、删楼或角色卡覆写模板时容易回退/清空 IGS随身·日志；
    // 仅在数据库确认读写后同步一份快照到 chatMetadata，用于清空或回退时自愈恢复，不覆盖显式损坏诊断。
    const ORIGIN_BACKUP_META_KEY = 'igsOriginBackup';
    function readOriginBackup() {
        const md = metaOf(ctx());
        const b = md && md[ORIGIN_BACKUP_META_KEY];
        if (!b || typeof b !== 'object' || b.v !== 1 || !b.raw || typeof b.raw !== 'object') return null;
        if (!chatId || b.chatId !== chatId) return null;
        const checked = deserializeLedger(b.raw, chatId);
        if (!checked.ok || checked.dropped.length) return null;
        return b;
    }
    function writeOriginBackup(verified, raw) {
        if (!chatId || !raw || typeof raw !== 'object') return;
        const md = metaOf(ctx());
        if (!md) return;
        const compactRaw = Array.isArray(raw.checkpoints) && raw.checkpoints.length ? { ...raw, checkpoints: [] } : raw;
        const next = {
            v: 1,
            chatId,
            layout: verified?.layout || (isV2Store() ? 'v2' : 'legacy'),
            revision: verified?.revision || null,
            chain: Array.isArray(verified?.revisions) ? verified.revisions.slice() : [],
            raw: compactRaw,
        };
        const prev = md[ORIGIN_BACKUP_META_KEY];
        if (prev && prev.chatId === next.chatId && prev.revision === next.revision && prev.revision != null) return;
        md[ORIGIN_BACKUP_META_KEY] = next;
        try { host.saveMetadata?.(); } catch { /* 备份落盘失败不影响主流程 */ }
    }
    function mergeMissingFromRaw(targetLedger, otherRaw) {
        if (!otherRaw || typeof otherRaw !== 'object') return;
        const other = deserializeLedger(otherRaw, chatId);
        if (!other.ok || other.dropped.length) return;
        for (const [k, e] of other.ledger.entries) {
            if (!targetLedger.entries.has(k)) targetLedger.entries.set(k, e);
        }
        const knownOpIds = new Set(targetLedger.ops.map((o) => o.id));
        for (const o of other.ledger.ops) {
            if (!knownOpIds.has(o.id)) {
                targetLedger.ops.push(o);
                knownOpIds.add(o.id);
            }
        }
        targetLedger.ops.sort((a, b) => a.id - b.id);
        targetLedger.nextOpId = Math.max(targetLedger.nextOpId, other.ledger.nextOpId, ...targetLedger.ops.map((o) => o.id + 1), 1);
    }
    function databaseRaw() {
        const s = settings();
        const rules = Object.fromEntries(['bindTo', 'punishEvent', 'penaltyPref', 'achieveOn', 'drawCost'].map((key) => [key, s[key]]));
        const raw = serializeLedger(ledger, { ...meta, rules });
        // checkpoints 仅是可按需重放的内存缓存，不写入数据库差分（既防止 20-35KB 多段膨胀，又避免生成期间因缓存增长触发误冲突）。
        if (Array.isArray(raw.checkpoints) && raw.checkpoints.length) raw.checkpoints = [];
        return raw;
    }
    function databaseLease() {
        const owner = ctx();
        const id = idOf(owner);
        const epoch = databaseEpoch;
        const store = database;
        return () => {
            const current = ctx();
            return Boolean(id) && settings().enabled && idOf(current) === id
                && databaseEpoch === epoch && databaseOf() === store;
        };
    }
    function pathLease(allowAppend = false) {
        const chat = (ctx() || {}).chat || [];
        const path = chat.map((message) => {
            const text = String(message?.mes || '');
            return { message, swipe: swipeOf(message), text, split: splitBlock(text) };
        });
        return () => {
            const currentChat = (ctx() || {}).chat || [];
            return (allowAppend ? currentChat.length >= path.length : currentChat.length === path.length)
                && path.every(({ message, swipe, text, split }, i) => {
                    if (currentChat[i] !== message || swipeOf(message) !== swipe) return false;
                    const nowText = String(message?.mes || '');
                    if (nowText === text) return true;
                    // 其他插件（插图、战报、正则）修改非 <origin> 正文不应打断随身系统保存；
                    // 只要该楼的 <origin> 数据块未发生变化，或仅由随身系统自身剥离入 extra.origin / 底稿，即视为路径有效。
                    const nowSplit = splitBlock(nowText);
                    if (nowSplit.block === split.block) return true;
                    if (split.block != null && nowSplit.block == null
                        && (blocksOf(message, false)[swipe] === split.block || (ledger?.base && i <= ledger.base.floor))) {
                        return true;
                    }
                    return false;
                });
        };
    }
    async function readWallet(options) {
        let value;
        try { value = await host.wallet(options); } catch { return { ok: false, reason: 'origin-wallet-unavailable' }; }
        if (value?.ok === false) {
            if (value.reason === 'igs-points-not-integrated' && isV2Store()) {
                walletMode = 'pending';
                walletValue = 0;
                return { ok: false, reason: 'igs-points-not-integrated', pending: true };
            }
            return value;
        }
        const amount = typeof value === 'number' ? value : value?.balance;
        if (!Number.isSafeInteger(amount)) return { ok: false, reason: 'origin-wallet-unavailable' };
        walletMode = value?.mode || 'legacy';
        walletValue = amount;
        return { ok: true, balance: amount, mode: walletMode };
    }
    function detachDatabase() {
        const off = databaseOff;
        databaseOff = null;
        databaseRecovery = null;
        databaseLoadTask = null;
        databaseRetryTask = null;
        readiness = null;
        databaseReadBlocked = false;
        try { off?.(); } catch { /* */ }
    }
    function onDatabaseUpdated(value) {
        if (pendingSave) return;
        if (databaseReadBlocked && value?.status === 'failed') {
            databaseReadBlocked = false;
            databaseFailure(value, 'read');
            return;
        }
        // 切聊天或数据库插件重载时广播 waiting（例如清空为 {}）：若当前处于健康态且无挂起保存，
        // 转入等待态，待数据库插件重新加载完成后自动重读，避免继续持有旧聊天/旧快照状态。
        if (!blocked && value?.status === 'waiting') {
            databaseWaiting(value.reason || 'combat-table-not-ready');
            return;
        }
        if (value && value.status !== 'ready') return;
        if (databaseRecovery || !offs.length || !settings().enabled) return;
        const task = { alive: databaseLease() };
        databaseRecovery = task;
        const run = () => {
            if (databaseRecovery !== task) return;
            databaseRecovery = null;
            if (!task.alive() || !databaseReadBlocked || pendingSave) return;
            return loadDatabase();
        };
        databaseTail.then(run, run).catch(() => {});
    }
    const transientDatabaseRead = (result) => result?.status === 'waiting' || [
        'combat-table-not-ready', 'combat-table-runtime-not-ready', 'not-ready', 'missing-api',
        'igs-chat-not-ready', 'igs-chat-identity-mismatch', 'igs-metadata-not-ready',
        'igs-layout-unconfirmed', 'combat-table-create-unverified', 'igs-layout-write-unverified',
    ].includes(result?.reason);
    function setRecovery(value) {
        recovery = value;
        emit('recovery');
    }
    const ORIGIN_BLOCK_REASONS = Object.freeze({
        'origin-save-newer': '存档来自更新的版本',
        'origin-save-corrupt': '存档格式异常',
        'origin-save-invalid': '存档格式异常',
        'origin-save-pending': '尚有未完成的保存记录',
        'origin-database-write-failed': '数据库写入未确认',
        'origin-database-write-unverified': '数据库写入未能读回确认',
        'origin-database-read-failed': '数据库读取失败',
        'origin-database-loading': '正在读取存档',
        'origin-database-conflict': '数据库版本冲突，请重试读取',
        'origin-database-path-changed': '保存期间对话楼层已变化，请重试',
        'origin-database-invalid': '随身系统表记录格式异常',
        'origin-economy-invalid': '随身系统积分凭据异常',
        'origin-no-chat': '请先打开一个聊天对话',
        'combat-table-not-ready': '数据库尚未就绪',
        'combat-table-runtime-not-ready': '数据库尚未就绪',
        'combat-table-missing': '数据库表尚未建立',
        'combat-table-create-failed': '建立数据库表失败',
        'combat-table-create-unverified': '建表后未能读回确认',
        'combat-ledger-insert-failed': '写入数据库表失败',
        'combat-ledger-write-unverified': '数据库表写入未能读回确认',
        'igs-layout-unconfirmed': '当前聊天数据表尚未就绪',
        'igs-layout-conflict': '聊天数据表布局冲突',
        'igs-layout-marker-missing': '缺少 IGS 存储标记表',
        'igs-chat-not-ready': '聊天上下文尚未就绪',
        'igs-chat-identity-mismatch': '正在切换聊天，请稍候',
        'igs-metadata-not-ready': '聊天元数据尚未就绪',
        'points-floor-save-failed': '楼层锚点保存失败',
        'points-floor-conflict': '楼层锚点冲突',
        'points-intent-pending': '尚有未完成的积分结算，请先重试',
        'points-write-failed': '积分表写入失败',
        'not-ready': '数据库尚未就绪',
        'missing-api': '未检测到酒馆数据库插件',
    });
    const describeOriginBlocked = (code) => {
        const raw = String(code || '').trim();
        if (!raw) return '请稍后重试';
        if (Object.hasOwn(ORIGIN_BLOCK_REASONS, raw)) return ORIGIN_BLOCK_REASONS[raw];
        return /^[a-z0-9_.:-]+$/i.test(raw) ? '请稍后重试' : raw;
    };
    function databaseFailure(result, stage = 'save') {
        blocked = result?.reason || 'origin-database-write-failed';
        databaseReadBlocked = false;
        const text = `随身系统${stage === 'read' ? '读取失败' : '保存未完成'}：${describeOriginBlocked(blocked)}`;
        setRecovery({ stage, status: 'failed', reason: blocked, busy: false });
        notify('warn', text);
        return { ok: false, stage, reason: blocked, text };
    }
    function databaseWaiting(reason = 'combat-table-not-ready') {
        blocked = reason;
        databaseReadBlocked = true;
        setRecovery({ stage: 'read', status: 'waiting', reason, busy: false });
        return { ok: false, stage: 'read', reason, waiting: true };
    }
    function loadDatabase() {
        if (pendingSave) return Promise.resolve({ ok: false, reason: 'origin-save-pending' });
        if (databaseLoadTask) return databaseLoadTask.promise;
        chatId = idOf(ctx());
        cache = null;
        if (!chatId) return Promise.resolve(databaseWaiting('origin-no-chat'));
        blocked = 'origin-database-loading';
        databaseReadBlocked = false;
        remember();
        const epoch = databaseEpoch;
        const alive = databaseLease();
        const store = database;
        const task = { promise: null };
        databaseLoadTask = task;
        const finishStale = () => {
            if (databaseEpoch === epoch && blocked === 'origin-database-loading') {
                setRecovery({ stage: 'read', status: 'failed', reason: 'request-stale', busy: false });
            }
            return { ok: false, reason: 'request-stale' };
        };
        const run = async () => {
            if (!alive()) return finishStale();
            if (readiness) {
                const probe = readiness.read();
                if (probe.status === 'waiting') return databaseWaiting(probe.reason);
                if (probe.status !== 'ready') return databaseFailure(probe, 'read');
            }
            setRecovery({ stage: 'read', status: 'loading', reason: blocked, busy: true });
            let read = await store.load({ shouldStart: alive });
            if (!alive()) return finishStale();
            // 冷启动/重载时若仅残留上次中断的多段孤儿残行（如 1/3 缺 2/3、3/3）且所有完整历史记录校验通过，
            // 自动清理残缺尾行并继续读取，避免随身系统被永久锁死在「读取失败」。
            if (!read.ok && read.incompleteOrphaned && Array.isArray(read.incompleteKeys) && read.incompleteKeys.length
                && !pendingSave && typeof store.pruneIncomplete === 'function') {
                const pruned = await store.pruneIncomplete(read.incompleteKeys, { shouldStart: alive });
                if (!alive()) return finishStale();
                if (pruned?.ok) {
                    read = await store.load({ shouldStart: alive });
                    if (!alive()) return finishStale();
                }
            }
            if (!read.ok) {
                if (transientDatabaseRead(read)) return databaseWaiting(read.reason);
                return databaseFailure(read, 'read');
            }
            const backup = readOriginBackup();
            const backupAheadOfDb = Boolean(
                backup && backup.revision && read.revision !== backup.revision
                && (!read.raw || (Array.isArray(backup.chain) && backup.chain.includes(read.revision)))
            );
            if (!read.raw || backupAheadOfDb) {
                const old = metaOf(ctx())?.[ORIGIN_META_KEY];
                const raw = backupAheadOfDb ? backup.raw : (backup ? backup.raw : (old == null ? databaseRaw() : old));
                const restored = adoptDatabase(raw);
                if (!restored.ok) return databaseFailure(restored, 'read');
                const intent = store.prepare(read, databaseRaw());
                read = await store.commit(intent, { shouldStart: alive });
                if (!alive()) return finishStale();
                if (!read.ok) { ledger = createLedger(chatId); cache = null; return databaseFailure(read, 'read'); }
            }
            const restored = adoptDatabase(read.raw);
            if (!restored.ok) return databaseFailure(restored, 'read');
            databaseState = read;
            writeOriginBackup(read, read.raw);
            const wallet = await readWallet();
            if (!alive()) return finishStale();
            if (!wallet.ok && !wallet.pending) {
                if (transientDatabaseRead(wallet)) return databaseWaiting(wallet.reason);
                return databaseFailure(wallet, 'read');
            }
            blocked = null;
            recovery = { stage: 'read', status: 'ready', reason: '', busy: false };
            remember();
            emit('load');
            drainDatabaseEvents();
            return { ok: true };
        };
        task.promise = databaseTail.then(run, run).catch(() => alive()
            ? databaseFailure({ reason: 'origin-database-load-failed' }, 'read') : finishStale())
            .finally(() => {
                if (databaseLoadTask === task) databaseLoadTask = null;
                if (databaseEpoch === epoch && blocked === 'origin-database-loading' && recovery.busy) {
                    setRecovery({ stage: 'read', status: 'failed', reason: 'origin-database-read-failed', busy: false });
                }
            });
        databaseTail = task.promise;
        return task.promise;
    }
    function publishDatabase(job, verified) {
        if (job.published) return job.result || { ok: true };
        job.published = true;
        const alreadyPublished = Boolean(job.intent?.revision && publishedRevisions.has(job.intent.revision));
        if (job.intent?.revision) publishedRevisions.add(job.intent.revision);
        ledger = job.ledger;
        meta = job.meta;
        known = job.known;
        cache = null;
        databaseState = verified;
        writeOriginBackup(verified, verified?.raw || databaseRaw());
        if (pendingSaves.get(job.chatId) === job) pendingSaves.delete(job.chatId);
        pendingSave = null;
        blocked = null;
        recovery = { stage: 'save', status: 'ready', reason: '', busy: false };
        if (!alreadyPublished) {
            for (const [type, extra] of job.events) emit(type, extra);
            if (!job.events.length) emit('saved');
            for (const args of job.notifications) notify(...args);
        } else {
            emit('saved');
        }
        for (const action of job.afterCommit) action();
        drainDatabaseEvents();
        return job.result || { ok: true };
    }
    async function commitOriginRecord(job) {
        if (job.originVerified) return job.originVerified;
        let verified;
        try { verified = await job.store.commit(job.intent, { shouldStart: job.alive }); }
        catch { verified = { ok: false, reason: 'origin-database-write-failed' }; }
        if (verified?.ok) job.originVerified = verified;
        return verified;
    }
    async function saveDatabase(job) {
        const failOrQuiet = (result, fallback) => (job.bestEffort
            ? { ok: false, reason: result?.reason || fallback }
            : databaseFailure(result || { reason: fallback }));
        if (!job.bestEffort) {
            pendingSaves.set(job.chatId, job);
            if (chatId === job.chatId) pendingSave = job;
        }
        let verified;
        if (job.sharedDebit && typeof host.spendSharedPoints === 'function') {
            const spent = job.debitAttempted && typeof host.recoverSharedPointsOp === 'function'
                ? await host.recoverSharedPointsOp(job.sharedDebit.sourceId, {
                    locked: true, shouldStart: job.alive,
                    apply: () => commitOriginRecord(job),
                })
                : await host.spendSharedPoints({
                    ...job.sharedDebit, locked: true, shouldStart: job.alive,
                    apply: () => commitOriginRecord(job),
                });
            job.debitAttempted = true;
            if (!job.ownerAlive()) return { ok: false, reason: 'request-stale' };
            if (!spent?.ok) {
                if (!job.alive()) return recoverDatabaseBranch(job);
                return failOrQuiet(spent, 'points-write-failed');
            }
            if (Number.isSafeInteger(spent.balance)) walletValue = spent.balance;
            verified = job.originVerified || job.store.read({ fresh: true });
            if (!verified?.ok) return failOrQuiet(verified, 'origin-database-read-failed');
            if (!job.alive()) return recoverDatabaseBranch(job);
            return publishDatabase(job, verified);
        }
        verified = await commitOriginRecord(job);
        if (!job.ownerAlive()) return { ok: false, reason: 'request-stale' };
        if (!verified.ok) return failOrQuiet(verified, 'origin-database-write-failed');
        if (job.sharedCredit && typeof host.creditSharedPoints === 'function') {
            const credited = await host.creditSharedPoints({
                ...job.sharedCredit, locked: true, shouldStart: job.alive,
            });
            if (!job.ownerAlive()) return { ok: false, reason: 'request-stale' };
            if (!credited?.ok) {
                if (!job.alive()) return recoverDatabaseBranch(job);
                return failOrQuiet(credited, 'points-write-failed');
            }
            if (Number.isSafeInteger(credited.balance)) walletValue = credited.balance;
        }
        if (!job.alive()) return job.bestEffort ? { ok: false, reason: 'request-stale' } : recoverDatabaseBranch(job);
        return publishDatabase(job, verified);
    }
    async function recoverDatabaseBranch(job) {
        if (!job.ownerAlive()) return { ok: false, reason: 'request-stale' };
        const requestedPath = pathLease(true);
        const alive = () => job.ownerAlive() && requestedPath();
        let present = database.read({ intent: job.intent, fresh: true });
        if (!present.ok) return databaseFailure(present);
        const parent = job.intent.record?.payload.parent ?? job.intent.revision;
        const rolledBack = present.revision !== job.intent.revision && present.revision !== parent
            && (!present.raw || (Array.isArray(databaseState?.revisions) && databaseState.revisions.includes(present.revision)));
        if (present.revision !== job.intent.revision && present.revision !== parent && !rolledBack) {
            return databaseFailure({ reason: 'origin-database-conflict' });
        }
        let targetIntent = job.intent;
        if (rolledBack && job.intent?.raw) {
            const rebased = database.prepare(present, job.intent.raw);
            if (!rebased.ok) return databaseFailure(rebased);
            targetIntent = rebased;
        }
        if (present.incomplete || present.revision !== targetIntent.revision) {
            present = await database.commit(targetIntent, { shouldStart: alive });
            if (!alive()) return { ok: false, reason: 'request-stale' };
            if (!present.ok) return databaseFailure(present);
        }
        const wallet = job.walletMode === 'pending' ? { ok: true, balance: 0, mode: 'pending' } : await readWallet({ intent: targetIntent });
        if (!job.ownerAlive()) return { ok: false, reason: 'request-stale' };
        if (!requestedPath()) return databaseFailure({ reason: 'origin-database-path-changed' });
        if (!wallet.ok && !wallet.pending) return databaseFailure(wallet);
        const previous = { ledger, meta, cache, known, blocked };
        const effects = { events: [], notifications: [], afterCommit: [], dirty: false };
        let recovered;
        try {
            const restored = adoptDatabase(present.raw);
            if (!restored.ok) return databaseFailure(restored);
            known = present.revision === targetIntent.revision ? job.known : job.beforeKnown;
            blocked = null;
            staging = effects;
            onDeleted();
            recalcAll();
            const intent = database.prepare(present, databaseRaw());
            if (!intent.ok) return intent;
            const writtenPath = pathLease(true);
            recovered = { ...effects, events: [['recover']], notifications: [], intent, ledger, meta, known,
                beforeKnown: previous.known, wallet: wallet.balance, result: { ok: true, recovered: true },
                originVerified: null, sharedDebit: null, sharedCredit: null, debitAttempted: false,
                alive: () => job.ownerAlive() && writtenPath() };
        } finally {
            staging = null;
            ({ ledger, meta, cache, known, blocked } = previous);
        }
        Object.assign(job, recovered);
        return saveDatabase(job);
    }
    function drainDatabaseEvents() {
        if (blocked || pendingSave || !deferredEvents.length) return;
        const waiting = deferredEvents;
        deferredEvents = [];
        for (const event of waiting) queueDatabase(event.fn, event);
    }
    function queueDatabase(fn, event = null) {
        ensure();
        const ownerAlive = event?.ownerAlive || databaseLease();
        const requestedPath = event?.requestedPath || pathLease(Boolean(event));
        const currentRevision = () => !event?.generation || event.revision === JSON.stringify(databaseRaw());
        const bestEffort = Boolean(event?.bestEffort);
        const failQueue = (result) => (bestEffort ? { ok: false, reason: result?.reason || 'origin-database-write-failed' } : databaseFailure(result));
        const run = async () => {
            if (!ownerAlive() || !requestedPath()) return { ok: false, reason: 'request-stale' };
            if (!currentRevision()) return { ok: false, reason: 'origin-generation-conflict' };
            if (blocked || pendingSave || !databaseState) {
                if (event && !event.generation && !bestEffort) deferredEvents.push({ fn, ownerAlive, requestedPath });
                return { ok: false, reason: blocked || 'origin-database-unavailable', ...(event && !event.generation && !bestEffort ? { deferred: true } : {}) };
            }
            let read = database.read({ fresh: true });
            if (!read.ok && ['combat-table-missing', 'igs-layout-unconfirmed', 'origin-database-read-failed'].includes(read.reason)) {
                read = await database.load({ shouldStart: ownerAlive });
                if (!ownerAlive() || !requestedPath()) return { ok: false, reason: 'request-stale' };
            }
            if (!read.ok) return failQueue(read);
            if (read.revision !== databaseState.revision) {
                // ACU 按楼层/滑页保存表格快照：切滑页、删楼或模板重置会导致库内 revision 回退到早期祖先或变空，
                // 甚至在多滑页间出现同父分叉。只要库内记录本身合法，自动对齐基线并合并缺失分支记录，不触发假冲突。
                const rolledBack = !read.raw
                    || (Array.isArray(databaseState.revisions) && databaseState.revisions.includes(read.revision));
                const advanced = Boolean(read.raw && Array.isArray(read.revisions) && databaseState.revision
                    && read.revisions.includes(databaseState.revision));
                if (rolledBack) {
                    databaseState = read;
                } else if (advanced) {
                    const adopted = adoptDatabase(read.raw);
                    if (!adopted.ok) return failQueue(adopted);
                    databaseState = read;
                    if (!currentRevision()) return { ok: false, reason: 'origin-generation-conflict' };
                } else if (!event?.generation && read.raw) {
                    mergeMissingFromRaw(ledger, read.raw);
                    databaseState = read;
                } else {
                    return failQueue({ reason: 'origin-database-conflict' });
                }
            }
            const wallet = await readWallet();
            if (!ownerAlive() || !requestedPath()) return { ok: false, reason: 'request-stale' };
            if (!currentRevision()) return { ok: false, reason: 'origin-generation-conflict' };
            if (!wallet.ok && !wallet.pending) {
                // 外部积分引擎尚有待结算记录时只拒绝本次操作，不把整个随身系统锁进阻断态。
                if (wallet.reason === 'points-intent-pending' || wallet.reason === 'points-settlement-pending') {
                    return { ok: false, reason: wallet.reason };
                }
                return failQueue(wallet);
            }
            const pendingEconomy = wallet.pending === true;
            if (!pendingEconomy && pointsEconomyReady()) {
                const messages = (ctx() || {}).chat || [];
                const missingFloors = pointFloors(messages).filter(f => !f.floorId);
                if (missingFloors.length) {
                    if (typeof host.ensurePointsFloors === 'function') {
                        const saved = await host.ensurePointsFloors(missingFloors.map(f => f.messageId));
                        if (!ownerAlive() || !requestedPath()) return { ok: false, reason: 'request-stale' };
                        if (!saved?.ok) return failQueue(saved || { reason: 'points-floor-save-failed' });
                    } else {
                        for (const floor of missingFloors) {
                            const saved = await host.ensurePointsFloor(floor.messageId);
                            if (!ownerAlive() || !requestedPath()) return { ok: false, reason: 'request-stale' };
                            if (!saved?.ok) return failQueue(saved || { reason: 'points-floor-save-failed' });
                        }
                    }
                }
            }
            const pointsBefore = current().rep.state.points;
            const opsBefore = ledger.ops.length;
            const previous = { ledger, meta, cache, known };
            const copy = deserializeLedger(databaseRaw(), chatId);
            if (!copy.ok) return failQueue(copy);
            ledger = copy.ledger;
            meta = { ...meta };
            cache = null;
            const effects = { events: [], notifications: [], afterCommit: [], dirty: false };
            let job;
            try {
                staging = effects;
                const result = fn();
                if (result?.ok === false) return result;
                const pointsAfter = current().rep.state.points;
                const pointsDelta = pointsAfter - pointsBefore;
                const newOps = ledger.ops.slice(opsBefore);
                const touchedEconomy = pointsDelta !== 0
                    || newOps.some(rec => rec?.op?.type === 'buy' || rec?.op?.type === 'draw');
                if (pendingEconomy && touchedEconomy) {
                    return { ok: false, reason: 'igs-points-not-integrated' };
                }
                if (pointsAfter < pointsBefore && typeof host.spendingGate === 'function') {
                    const allowed = host.spendingGate();
                    if (allowed?.ok === false) return allowed;
                }
                const intent = database.prepare(databaseState, databaseRaw());
                if (!intent.ok) return intent;
                const sharedMode = !pendingEconomy && wallet.mode === 'shared';
                const floorAnchor = newOps[0]?.economy?.anchor
                    || pointFloors((ctx() || {}).chat || []).at(-1);
                const normalizedAnchor = floorAnchor?.floorId
                    ? { floorId: floorAnchor.floorId, swipeId: floorAnchor.swipeId }
                    : undefined;
                const sharedDebit = sharedMode && pointsDelta < 0 ? {
                    sourceId: newOps[0] ? `origin-op:${chatId}:${newOps[0].id}` : `origin-spend:${chatId}:${intent.revision}`,
                    domain: 'origin',
                    cost: -pointsDelta,
                    action: newOps[0]?.op?.type || 'origin-spend',
                    ...(normalizedAnchor ? { anchor: normalizedAnchor } : {}),
                } : null;
                const sharedCredit = sharedMode && pointsDelta > 0 ? {
                    sourceId: newOps[0] ? `origin-op:${chatId}:${newOps[0].id}` : `origin-credit:${chatId}:${intent.revision}`,
                    domain: 'origin',
                    amount: pointsDelta,
                    ...(normalizedAnchor ? { anchor: normalizedAnchor } : {}),
                } : null;
                const writtenPath = pathLease(true);
                job = { ...effects, intent, result, ledger, meta, known, beforeKnown: previous.known,
                    chatId, store: database, walletMode: pendingEconomy ? 'pending' : (wallet.mode || 'legacy'),
                    sharedDebit, sharedCredit, bestEffort,
                    wallet: pendingEconomy ? 0 : wallet.balance, ownerAlive, alive: () => ownerAlive() && writtenPath() };
            } finally {
                staging = null;
                ({ ledger, meta, cache, known } = previous);
            }
            return saveDatabase(job);
        };
        const locked = () => typeof host.withPointsLock === 'function' ? host.withPointsLock(run) : run();
        databaseTail = databaseTail.then(locked, locked).catch(() => (ownerAlive() && !bestEffort)
            ? databaseFailure({ reason: 'origin-database-write-failed' }) : { ok: false, reason: 'request-stale' });
        return databaseTail;
    }
    function retryRead() {
        ensure();
        if (pendingSave) return Promise.resolve({ ok: false, reason: 'origin-save-pending' });
        if (!database) return Promise.resolve({ ok: true, skipped: true });
        return loadDatabase();
    }
    function retrySave() {
        ensure();
        if (!database) return Promise.resolve({ ok: true, skipped: true });
        if (databaseRetryTask) return databaseRetryTask.promise;
        const job = pendingSave;
        if (!job) return retryRead();
        const task = { promise: null };
        databaseRetryTask = task;
        const ownerAlive = databaseLease();
        const run = async () => {
            if (!ownerAlive() || job.chatId !== chatId) return { ok: false, reason: 'request-stale' };
            if (!job.ownerAlive()) {
                Object.assign(job, { ownerAlive, store: database, alive: () => false,
                    events: [['recover']], notifications: [], afterCommit: [] });
            }
            setRecovery({ stage: 'save', status: 'loading', reason: blocked || '', busy: true });
            if (job.published) return job.result || { ok: true };
            if (!job.alive()) return recoverDatabaseBranch(job);
            let present = database.read({ intent: job.intent, fresh: true });
            if (!present.ok && ['combat-table-missing', 'igs-layout-unconfirmed', 'origin-database-read-failed'].includes(present.reason)) {
                present = await database.load({ shouldStart: ownerAlive, intent: job.intent });
                if (!ownerAlive() || job.chatId !== chatId) return { ok: false, reason: 'request-stale' };
            }
            if (!present.ok) return databaseFailure(present);
            const parent = job.intent.record?.payload.parent ?? job.intent.revision;
            if (present.revision !== job.intent.revision && present.revision !== parent && job.intent?.raw) {
                const rolledBack = !present.raw
                    || (Array.isArray(databaseState?.revisions) && databaseState.revisions.includes(present.revision));
                if (rolledBack) {
                    const rebased = database.prepare(present, job.intent.raw);
                    if (!rebased.ok) return databaseFailure(rebased);
                    job.intent = rebased;
                }
            }
            if (present.revision !== job.intent.revision && job.walletMode !== 'pending' && !job.debitAttempted && !job.originVerified) {
                const wallet = await readWallet({ intent: job.intent });
                if (!job.alive()) return { ok: false, reason: 'request-stale' };
                if (!wallet.ok) return databaseFailure({ reason: wallet.reason || 'origin-wallet-unavailable' });
                // 仅扣分操作需要校验余额是否仍足够；非扣分操作或余额仍充足时更新快照继续保存，避免 origin-wallet-changed 永久死锁。
                if (job.sharedDebit && wallet.balance < job.sharedDebit.cost) {
                    return databaseFailure({ reason: 'points-insufficient' });
                }
                job.wallet = wallet.balance;
            }
            return saveDatabase(job);
        };
        const locked = () => typeof host.withPointsLock === 'function' ? host.withPointsLock(run) : run();
        task.promise = databaseTail.then(locked, locked).catch(() => job.ownerAlive()
            ? databaseFailure({ reason: 'origin-database-write-failed' }) : { ok: false, reason: 'request-stale' })
            .finally(() => { if (databaseRetryTask === task) databaseRetryTask = null; });
        databaseTail = task.promise;
        return task.promise;
    }
    const savedAction = (fn) => (...args) => databaseOf() ? queueDatabase(() => fn(...args)) : fn(...args);
    const savedEvent = (fn) => (...args) => databaseOf() ? queueDatabase(() => fn(...args), {}) : fn(...args);
    const commitSaved = (op, task = null) => {
        task?.check();
        if (databaseOf()) return queueDatabase(() => commit(op), task ? {
            ownerAlive: task.alive, requestedPath: task.path, generation: true, revision: task.revision,
        } : null);
        return commit(op);
    };
    async function whenSaved() {
        let pending;
        do { pending = databaseTail; await pending; } while (pending !== databaseTail);
    }

    function blocksOf(m, create) {
        const o = m && m.extra && m.extra.origin;
        if (o && typeof o === 'object' && o.blocks && typeof o.blocks === 'object') return o.blocks;
        if (!create) return {};
        if (!m.extra || typeof m.extra !== 'object') m.extra = {};
        m.extra.origin = { ...(m.extra.origin && typeof m.extra.origin === 'object' ? m.extra.origin : {}), blocks: {} };
        return m.extra.origin.blocks;
    }
    const swipeOf = (m) => (m && typeof m.swipe_id === 'number' ? m.swipe_id : 0);

    // ---------- 通知（只对真正新结算的楼 / 刚做的操作发，切 swipe 与重新加载不发） ----------
    function notifyResult(res) {
        if (!res) return;
        for (const n of res.notes || []) {
            if (n.kind === 'new') notify('task-new', '新任务：' + n.title);
            else if (n.kind === 'done') notify('task-done', '任务完成：' + n.title + (n.reward ? '（奖励：' + n.reward + '）' : ''));
            else if (n.kind === 'points') notify('info', originCreditText(n));
            else if (n.kind === 'fail') notify('task-fail', '任务失败：' + n.title);
            else if (n.kind === 'broadcast') notify('broadcast', n.text);
            else if (n.kind === 'achieve') notify('achieve', '解锁成就：' + n.name + (n.desc ? '（' + n.desc + '）' : ''));
        }
        for (const d of res.draws || []) notify('gacha', '抽中' + (d.tier ? '[' + d.tier + ']' : '') + d.name, { tier: d.tier || '', name: d.name || '', desc: d.desc || '' });
        for (const k of res.skipped || []) notify('warn', k.text || '有一条操作在当前剧情分支里不成立，已跳过');
    }
    function notifyFloor(idx) {
        const rep = current().rep;
        const i = rep.steps.findIndex((s) => s.type === 'floor' && s.id === idx);
        if (i >= 0) notifyResult(rep.results[i]);
    }

    // ---------- 收块：结算一个 AI 楼的当前 swipe ----------
    // 数据块原文存 message.extra.origin.blocks[swipe]，正文剪掉块；同一 swipe 重算复用种子，抽奖结果不变。
    function settleAt(idx, { legacy = false } = {}) {
        const c = ctx();
        const chat = c && c.chat;
        const m = Array.isArray(chat) ? chat[idx] : null;
        if (!m || !isAiMsg(m) || m.is_system) return null;
        // 已并进底稿的楼不再结算（改它、切它的回复都不影响状态）。
        if (ledger.base && idx <= ledger.base.floor) return null;
        const sw = swipeOf(m);
        const text = String(m.mes || '');
        const sp = splitBlock(text);
        const existing = getEntry(ledger, idx, sw);
        let block = null;
        let prose = text;
        if (sp.block != null) {
            block = sp.block;
            prose = sp.text;
            // 数据库模式下延迟到写库确认后再剥离正文里的 <origin> 块，防止保存失败并刷新后数据块永久丢失。
            const applyStrip = () => {
                // 写库期间插图或其他插件可能已更新正文，只从同一消息的最新文本剥离已确认的数据块。
                if (ctx()?.chat?.[idx] !== m || swipeOf(m) !== sw) return;
                const live = splitBlock(m.mes);
                if (live.block !== block) return;
                blocksOf(m, true)[sw] = block;
                m.mes = live.text;
                try { if (Array.isArray(m.swipes) && m.swipes[sw] != null) m.swipes[sw] = m.mes; } catch (e) { /* */ }
                try { if (typeof c.updateMessageBlock === 'function') c.updateMessageBlock(idx, m); } catch (e) { /* */ }
            };
            if (staging) staging.afterCommit.push(applyStrip);
            else applyStrip();
        } else {
            const stored = blocksOf(m, false)[sw];
            block = stored != null ? stored : (existing ? existing.block : null);
        }
        const entry = makeEntry(block, prose, existing ? existing.seed : newSeed());
        if (existing && existing.h === entry.h) return { changed: false, entry: existing };
        if (existing?.economy) return { changed: false, entry: existing };
        if (database) entry.wallet = existing?.wallet ?? walletValue;
        if (!existing && !legacy && staging && pointsEconomyReady()) {
            const anchor = pointFloors(chat).find(f => f.messageId === idx);
            if (!anchor?.floorId) throw new Error('origin-no-anchor');
            entry.economy = economyPlan(`origin:${chatId}:${anchorKey(anchor)}`, { floorId: anchor.floorId, swipeId: anchor.swipeId });
            const before = replay(ledger, buildPath(chat.slice(0, idx), isAiMsg), calcSettings());
            const grants = collectOriginGrants(ledger, chat, entry.economy.id);
            stepOnce(before.state, { type: 'floor', id: idx, turn: before.turn + 1, entry }, calcSettings(), { chat, grants });
        }
        return { changed: true, entry: setEntry(ledger, idx, sw, entry, snapNow()) };
    }

    // ---------- 酒馆事件 ----------
    function onPromptReady(ev) {
        try {
            const s = settings();
            if (!s.enabled || !ev || ev.dryRun || !Array.isArray(ev.chat)) return;
            if (generating && generating.type === 'quiet') return;
            if (isBackground()) return;
            if (typeof host.legacyActive === 'function' && host.legacyActive()) {
                if (!warnedLegacy) { warnedLegacy = true; notify('warn', '检测到原版 Origin 插件正在运行，请先停用原版，以免与内置随身系统冲突'); }
                return;
            }
            ensure();
            if (blocked) {
                // 若上次仅是可恢复的读取/瞬态失败且无挂起保存，新一轮发消息时自动尝试恢复，不永久停滞。
                const fatalBlocked = new Set([
                    'origin-save-newer', 'origin-save-corrupt', 'origin-save-invalid',
                    'origin-economy-invalid', 'origin-database-invalid', 'origin-database-loading', 'origin-no-chat',
                ]);
                if (database && !pendingSave && !fatalBlocked.has(blocked)) loadDatabase();
                return;
            }
            remember();
            const chat = (ctx() || {}).chat || [];
            const last = chat[chat.length - 1];
            // 重新生成 / 滑动时，酒馆会把最后一条 AI 楼从提示词里拿掉，状态也要退到它之前。
            const dropLast = Boolean(generating && (generating.type === 'swipe' || generating.type === 'regenerate') && last && !last.is_user);
            const path = buildPath(chat, isAiMsg, dropLast);
            const target = path.length ? path[path.length - 1].id : -1;
            if (!database && bindPending(ledger, target)) persist();
            if (database) current();
            const cs = calcSettings();
            const rep = replay(ledger, path, cs);
            const displayPoints = walletMode === 'shared' ? walletValue : walletMode === 'pending' ? 0 : rep.state.points + walletValue;
            const st = shown(database ? { ...rep.state, points: displayPoints } : rep.state, cs.ruleScale);
            const text = buildInjection({ st, world: meta.world, direction: meta.direction, ...pendingFor(rep, target) }, { ...s, ruleId: cs.ruleId }, rep.turn);
            injectInto(ev.chat, text);
            if (database) {
                const ids = new Set(ledger.ops.filter((rec) => rec.boundTo == null && rec.after <= target).map((rec) => rec.id));
                if (ids.size) queueDatabase(() => {
                    let changed = false;
                    for (const rec of ledger.ops) {
                        if (ids.has(rec.id) && rec.boundTo == null && rec.after <= target) {
                            rec.boundTo = target;
                            changed = true;
                        }
                    }
                    if (changed) persist();
                    return { ok: true };
                }, { requestedPath: pathLease(true), bestEffort: true });
            }
        } catch (e) { try { console.error('[Origin] 注入失败', e); } catch (_) { /* */ } }
    }
    function onStarted(type, params, dryRun) {
        if (dryRun === true || isBackground()) return;
        generating = { type: String(type || 'normal') };
    }
    const onEnded = () => { generating = null; };
    function onReceived(messageId) {
        if (!settings().enabled) return;
        ensure();
        if (blocked) return;
        remember();
        const chat = (ctx() || {}).chat || [];
        const n = Number(messageId);
        const idx = Number.isInteger(n) && chat[n] ? n : chat.length - 1;
        const r = settleAt(idx);
        if (!r || !r.changed) return;
        emit('settle', { messageId: idx });
        notifyFloor(idx);
        compactOld(idx);
        persist();
    }
    // 正文指纹（与 makeEntry 的 fp 同算法），给底稿当锚点。
    function fpAt(i) {
        const m = ((ctx() || {}).chat || [])[i];
        if (!m) return '';
        const sp = splitBlock(m.mes);
        return hash53(String(sp.block != null ? sp.text : (m.mes || '')).trim());
    }
    // 楼层保留：超出的旧楼并进底稿，消息里存的数据块原文一并清掉（聊天文件变小）。
    function compactOld(through) {
        const c = ctx();
        const messages = (c && c.chat) || [];
        const chat = Number.isInteger(through) ? messages.slice(0, through + 1) : messages;
        const cut = compact(ledger, buildPath(chat, isAiMsg, false), settings(), settings().keepFloors, fpAt);
        if (cut < 0) return;
        const cleanup = () => {
            for (let i = 0; i <= cut; i += 1) {
                const m = chat[i];
                if (m && m.extra && m.extra.origin) delete m.extra.origin;
            }
        };
        if (staging) staging.afterCommit.push(cleanup);
        else cleanup();
        cache = null;
    }
    function onSwiped(messageId) {
        if (!settings().enabled) return;
        ensure();
        if (blocked) return;
        remember();
        const chat = (ctx() || {}).chat || [];
        const idx = Number(messageId);
        const m = chat[idx];
        // 切到已有 swipe 只切路径、不重算；还没有存档、且正文已有内容的才补结算一次
        if (m && isAiMsg(m) && !getEntry(ledger, idx, swipeOf(m)) && !generating && String(m.mes || '').trim()) {
            if (settleAt(idx)) persist();
        }
        emit('swipe', { messageId: idx });
    }
    // 上次见到的楼层对象（浅拷引用）。删楼事件只给新长度，靠它找出删的是哪几楼。
    let known = [];
    const remember = () => { known = ((ctx() || {}).chat || []).slice(); };
    // 删掉的是中间连续一段：返回 { d, k }；删的是末尾或认不出时返回 null。
    function deletedGap(chat) {
        const n = Math.min(chat.length, known.length);
        let d = 0;
        while (d < n && chat[d] === known[d]) d += 1;
        if (d >= chat.length) return null;
        const j = known.indexOf(chat[d], d + 1);
        if (j < 0) return null;
        const k = j - d;
        for (let i = d; i < chat.length && i + k < known.length; i += 1) if (chat[i] !== known[i + k]) return null;
        return { d, k };
    }
    function onDeleted() {
        if (!settings().enabled) return;
        ensure();
        if (blocked) return;
        const chat = (ctx() || {}).chat || [];
        const gap = deletedGap(chat);
        if (gap) {
            // 删的是中间几楼：这几楼连同挂在其后的手动操作一起删，后面的楼带着存档、种子、手动操作整体前移。
            removeFloors(ledger, gap.d, gap.k);
        } else {
            // 认不出删了哪几楼（例如引擎关着时删过）：底稿按锚点找回位置，再按长度截断。
            relocateBase(ledger, fpAt, chat.length);
            truncate(ledger, chat.length);
        }
        truncate(ledger, chat.length);
        // 兜底：指纹对不上的楼丢掉旧存档，按现有正文重结算；认不出删了哪几楼时，没有存档的 AI 楼也补结算一次。
        const from = ledger.base ? ledger.base.floor + 1 : 0;
        for (let i = from; i < chat.length; i += 1) {
            const m = chat[i];
            if (!isAiMsg(m) || m.is_system) continue;
            const e = getEntry(ledger, i, swipeOf(m));
            if (!e) { if (!gap && String(m.mes || '').trim()) settleAt(i); continue; }
            if (!e.fp) continue;
            const sp = splitBlock(m.mes);
            if (hash53(String(sp.block != null ? sp.text : (m.mes || '')).trim()) !== e.fp) { dropFloor(ledger, i); settleAt(i); }
        }
        remember();
        persist();
        emit('delete');
    }
    function onUpdated(messageId) {
        if (!settings().enabled || generating) return;
        ensure();
        if (blocked) return;
        remember();
        const idx = Number(messageId);
        const r = settleAt(idx);
        if (r && r.changed) { persist(); emit('edit', { messageId: idx }); }
    }
    function onChatChanged() {
        generating = null;
        const loaded = load();
        if (!database) emit('load');
        return loaded;
    }

    function detach() {
        generationTasks.invalidate();
        databaseEpoch += 1;
        detachDatabase();
        for (const off of offs) { try { off(); } catch (e) { /* */ } }
        offs = [];
        generating = null;
    }
    function attach() {
        const c = ctx();
        const source = c && c.eventSource;
        const types = (c && (c.eventTypes || c.event_types)) || {};
        if (!source || typeof source.on !== 'function') return false;
        const bind = (name, handler) => {
            if (!name) return;
            source.on(name, handler);
            offs.push(() => (typeof source.removeListener === 'function' ? source.removeListener(name, handler) : source.off && source.off(name, handler)));
        };
        bind(types.CHAT_COMPLETION_PROMPT_READY, onPromptReady);
        bind(types.GENERATION_STARTED, onStarted);
        bind(types.GENERATION_ENDED, onEnded);
        bind(types.GENERATION_STOPPED, onEnded);
        bind(types.MESSAGE_RECEIVED, savedEvent(onReceived));
        bind(types.MESSAGE_SWIPED, savedEvent(onSwiped));
        bind(types.MESSAGE_DELETED, savedEvent(onDeleted));
        bind(types.MESSAGE_UPDATED, savedEvent(onUpdated));
        bind(types.MESSAGE_EDITED, savedEvent(onUpdated));
        bind(types.CHAT_CHANGED, onChatChanged);
        return true;
    }
    // 总开关变化后调用：开就挂监听并读存档，关就全部解绑。
    function sync() {
        const on = Boolean(settings().enabled);
        if (on && !offs.length) { if (attach()) load(); }
        else if (!on && offs.length) detach();
        return { attached: offs.length > 0 };
    }

    // ---------- 手动操作：校验 → 记账 → 存 → 通知 ----------
    // 在当前路径末端的状态上试算；成立才记进账本，记 after = 当时最后一楼的 id，随机种子随操作存。
    function commit(op) {
        ensure();
        if (blocked) return { ok: false, reason: blocked };
        if (database && walletMode === 'pending' && (op.type === 'buy' || op.type === 'draw')) {
            return { ok: false, reason: 'igs-points-not-integrated' };
        }
        const rep = current().rep;
        const chat = (ctx() || {}).chat || [];
        const after = chat.length - 1;
        const seed = newSeed();
        const wallet = database ? (walletMode === 'shared' ? walletValue - rep.state.points : walletValue) : undefined;
        const anchor = pointFloors(chat).at(-1);
        if (staging && pointsEconomyReady() && !anchor?.floorId) return { ok: false, reason: 'origin-no-anchor' };
        const economy = staging && pointsEconomyReady()
            ? economyPlan(`origin:${chatId}:op:${ledger.nextOpId}`, { floorId: anchor.floorId, swipeId: anchor.swipeId }) : null;
        const cx = createCx({ turn: rep.turn, floor: after >= 0 ? after : null, s: calcSettings(), scale: scaleOfRuleset(ruleId()), random: seededRandom(seed), wallet,
            economy: economyContext(economy, economy ? { chat, grants: collectOriginGrants(ledger, chat) } : undefined) });
        const r = applyManual(cloneForWrite(rep.state), op, cx);
        if (!r.ok) return { ok: false, reason: r.reason, text: r.text };
        const rec = recordOp(ledger, op, after, seed, wallet, economy, snapNow());
        persist();
        emit('op', { opId: rec.id, op: op.type });
        const rep2 = current().rep;
        const i = rep2.steps.findIndex((s) => s.type === 'op' && s.rec.id === rec.id);
        if (i >= 0) notifyResult(rep2.results[i]);
        return { ok: true, opId: rec.id };
    }
    // 界面传下标或 id 都行；账本里一律存名字 / id + 期望标题，换 swipe 后对不上就跳过。
    function normalizeOp(op, st) {
        const out = { ...op };
        if (BY_INDEX[op.type] && out.name == null && out.index != null) {
            const it = st[BY_INDEX[op.type]][Number(out.index)];
            if (!it) return { err: { ok: false, reason: 'no-target', text: '没有找到要操作的对象' } };
            out.name = it.name;
        }
        if (TASK_OPS.has(op.type)) {
            let t = out.id != null ? st.tasks.find((x) => String(x.id) === String(out.id)) : null;
            if (!t && out.index != null) t = st.tasks[Number(out.index)];
            if (!t) return { err: { ok: false, reason: 'no-task', text: '没有找到这个任务' } };
            out.id = t.id;
            if (out.expectTitle == null) out.expectTitle = t.title;
        }
        if (op.type === 'draw') delete out.free;
        return { op: out };
    }
    function dispatch(op) {
        if (!op || !EXTERNAL.has(op.type)) return { ok: false, reason: 'unknown-op' };
        if (!settings().enabled) return { ok: false, reason: 'disabled' };
        ensure();
        if (blocked) return { ok: false, reason: blocked };
        if (database && walletMode === 'pending' && (op.type === 'buy' || op.type === 'draw')) {
            return { ok: false, reason: 'igs-points-not-integrated' };
        }
        if (op.type === 'setWorld' || op.type === 'setDirection') {
            const v = String(op.value == null ? '' : op.value).trim();
            if (op.type === 'setWorld') meta = { ...meta, world: v };
            // 原插件这里还会把 taskSource 置为 'direction'；注入只区分 'manual' 与其余，该值无任何效果，故不写全局设置。
            else meta = { ...meta, direction: v };
            persist();
            emit('meta');
            return { ok: true };
        }
        if (op.type === 'reset') {
            ledger = createLedger(chatId, null);
            meta = { world: '', direction: '' };
            persist();
            emit('reset');
            return { ok: true };
        }
        const n = normalizeOp(op, current().rep.state);
        if (n.err) return n.err;
        return commit(n.op);
    }

    // ---------- 生成请求：核心拼提示词，宿主 generate(kind, prompt) 发请求 ----------
    const BUSY = { ok: false, reason: 'busy' };
    const generationTasks = createGenerationTasks({
        capture: () => {
            const ownerAlive = databaseLease();
            const owner = host.generationOwner?.();
            const identity = host.generationIdentity?.();
            return () => ownerAlive() && host.generationOwner?.() === owner && host.generationIdentity?.() === identity;
        },
        onSlow: () => notify('info', '随身系统仍在等待同一次请求，请稍候，无需重复提交'),
    });
    function checkGeneration(task) {
        task.check();
        if (!task.path() || task.revision !== JSON.stringify(databaseRaw())) {
            throw Object.assign(new Error('origin-generation-conflict'), { reason: 'origin-generation-conflict' });
        }
    }
    function refreshGeneration(task) {
        task.check();
        task.path = pathLease(true);
        task.revision = JSON.stringify(databaseRaw());
    }
    function material(recentN) {
        const c = ctx() || {};
        let cd = '';
        try { const ch = (c.characters || [])[c.characterId]; if (ch) cd = String(ch.description || ''); } catch (e) { /* */ }
        const list = (Array.isArray(c.chat) ? c.chat : []).filter((m) => !m.is_system).slice(-recentN);
        return { cd, recent: list.map((m) => (m.is_user ? '我：' : '') + stripHtml(m.mes)).join('\n') };
    }
    async function runGen(kind, prompt, task) {
        try { return { out: String(await task.request((text, options) => host.generate(kind, text, options), prompt) || '') }; }
        catch (error) { task.check(); return { err: String(error?.message || error) }; }
    }
    async function guarded(fn) {
        if (!settings().enabled) return { ok: false, reason: 'disabled' };
        ensure();
        if (blocked) return { ok: false, reason: blocked };
        if (generationTasks.get('origin')) return BUSY;
        return generationTasks.start('origin', async task => {
            refreshGeneration(task);
            try { return await fn(task); }
            catch (error) {
                task.check();
                const reason = error?.reason || 'origin-generation-failed';
                notify('warn', reason === 'origin-generation-conflict' ? '随身系统已变化，未采用旧生成结果，请重新操作' : '生成失败，请手动重试');
                return { ok: false, reason };
            }
        });
    }
    const view = () => { const v = current().view; return { st: v, world: v.world, direction: v.direction, turn: v.turn, s: calcSettings() }; };

    function genTask() {
        return guarded(async task => {
            const v = view();
            const mt = material(4);
            notify('info', '正在生成任务…');
            const r = await runGen('task', taskPrompt({ ...v, ...mt }), task);
            checkGeneration(task);
            const line = r.out ? pickTaskLine(r.out) : '';
            if (!line) { notify('warn', '任务未能生成，请稍后重试或手动添加'); return { ok: false, reason: r.err || 'no-result' }; }
            const res = await commitSaved({ type: 'applyBlock', block: line }, task);
            task.check();
            if (res.ok) notify('info', '任务已派发');
            return res;
        });
    }
    function genShop() {
        return guarded(async task => {
            const v = view();
            notify('info', '正在刷新商城…');
            const r = await runGen('shop', shopPrompt({ ...v, cd: material(1).cd }), task);
            checkGeneration(task);
            const items = parseShopLines(r.out);
            if (!items.length) { notify('warn', '商城刷新失败，请稍后重试'); return { ok: false, reason: r.err || 'no-result' }; }
            const res = await commitSaved({ type: 'setShop', items }, task);
            task.check();
            if (res.ok) notify('info', '商城已刷新');
            return res;
        });
    }
    function genGacha() {
        return guarded(async task => {
            const v = view();
            notify('info', '正在刷新奖池…');
            const r = await runGen('gacha', gachaPrompt({ ...v, cd: material(1).cd }), task);
            checkGeneration(task);
            const items = parseGachaLines(r.out);
            if (!items.length) { notify('warn', '奖池刷新失败，请稍后重试'); return { ok: false, reason: r.err || 'no-result' }; }
            const res = await commitSaved({ type: 'setGacha', items }, task);
            task.check();
            if (res.ok) notify('info', '奖池已刷新');
            return res;
        });
    }
    // 系统对话：先记下宿主这句（界面立刻能看到），再记系统的回复与随之生效的数据块；结果可进剧情。
    function sysChat(text, retryId = null) {
        if (retryId === null && !String(text || '').trim()) return Promise.resolve({ ok: false, reason: 'empty' });
        return guarded(async task => {
            let ask = String(text || '').trim();
            const requestId = retryId ?? `origin-chat:${chatId}:${ledger.nextOpId}:${newSeed()}:${newSeed()}`;
            if (retryId !== null) {
                const chat = current().rep.state.chat;
                const original = chat.find(row => row.who === 'me' && row.requestId === retryId);
                if (!original || chat.some(row => row.who === 'sys' && row.replyTo === retryId))
                    return { ok: false, reason: 'origin-chat-retry-unavailable' };
                ask = original.text;
            } else {
                const asked = await commitSaved({ type: 'chatMe', text: ask, requestId }, task);
                task.check();
                if (!asked.ok) return asked;
            }
            refreshGeneration(task);
            const v = view();
            const mt = material(2);
            const p = sysChatPrompt({ st: v.st, world: v.world, s: v.s, turn: v.turn, recent: mt.recent });
            const r = await runGen('sysChat', flatChat(p.system, p.msgs), task);
            checkGeneration(task);
            if (r.err !== undefined || !r.out.trim()) {
                notify('warn', '系统对话生成失败，提问已保存，请手动重试');
                return { ok: false, reason: 'origin-generation-failed' };
            }
            const sp = splitReplyBlock(r.out);
            if (!sp.text.trim() && (!sp.block || sp.block === '无')) {
                notify('warn', '系统对话未返回有效内容，提问已保存，请手动重试');
                return { ok: false, reason: 'no-result' };
            }
            return commitSaved({ type: 'chatSys', text: sp.text, block: sp.block && sp.block !== '无' ? sp.block : null, toStory: v.s.chatToStory !== false, ask, replyTo: requestId }, task);
        });
    }
    const retrySysChat = requestId => sysChat('', String(requestId || ''));
    function rpChatGen() {
        return guarded(async task => {
            const v = view();
            if (!hostOf(v.s)) return { ok: false, reason: 'no-host' };
            const mt = material(3);
            notify('info', '正在生成私聊…');
            const r = await runGen('rpChat', rpChatPrompt({ st: v.st, world: v.world, s: v.s, cd: mt.cd, recent: mt.recent }), task);
            checkGeneration(task);
            const lines = parseRpChatLines(r.out);
            if (!lines.length) { notify('warn', '私聊未能生成，请稍后重试'); return { ok: false, reason: r.err || 'no-result' }; }
            return commitSaved({ type: 'chatRp', lines }, task);
        });
    }
    // 系统对角色喊话：下回合他会听到（事件挂在这条操作上，随下一个用户楼发出）。
    function rpChatCall(text) {
        const t = String(text || '').trim();
        if (!t) return Promise.resolve({ ok: false, reason: 'empty' });
        if (!settings().enabled) return Promise.resolve({ ok: false, reason: 'disabled' });
        return Promise.resolve(commitSaved({ type: 'chatCall', text: t }));
    }

    // ---------- 全楼重算：按当前规则重解析每一楼（含已有存档的其他 swipe），种子沿用，手动操作保留并重新校验 ----------
    function recalcAll() {
        if (!settings().enabled) return { ok: false, reason: 'disabled' };
        ensure();
        if (blocked) return { ok: false, reason: blocked };
        const chat = (ctx() || {}).chat || [];
        truncate(ledger, chat.length);
        let n = 0;
        for (let i = ledger.base ? ledger.base.floor + 1 : 0; i < chat.length; i += 1) {
            const m = chat[i];
            if (!isAiMsg(m) || m.is_system) continue;
            n += 1;
            const cur = swipeOf(m);
            for (const e of [...ledger.entries.values()]) {
                if (e.messageId !== i || e.swipeId === cur) continue;
                const raw = Array.isArray(m.swipes) ? m.swipes[e.swipeId] : null;
                if (raw == null) continue;
                const sp = splitBlock(raw);
                if (e.economy) continue;
                setEntry(ledger, i, e.swipeId, { ...makeEntry(sp.block != null ? sp.block : e.block, sp.block != null ? sp.text : String(raw), e.seed), ...(e.wallet === undefined ? {} : { wallet: e.wallet }) }, snapNow());
            }
            settleAt(i);
        }
        ledger.memo.clear();
        ledger.checkpoints = [];
        persist();
        emit('recalc', { floors: n });
        return { ok: true, floors: n };
    }

    // ---------- 旧存档导入：原插件的 chatMetadata.origin + 楼层 extra.originBlocks / originBase，不覆盖原数据 ----------
    const legacyOf = () => { const md = metaOf(ctx()); const o = md && md[ORIGIN_LEGACY_KEY]; return o && typeof o === 'object' ? o : null; };
    // 面板每次重绘都会问一次：按聊天与楼数缓存，不每次扫整个聊天。
    let legacyMemo = null;
    function legacyDetected() {
        ensure();
        if (!ledger || ledger.legacyDone) return false;
        if (legacyOf()) return true;
        const chat = (ctx() || {}).chat || [];
        if (legacyMemo && legacyMemo.ledger === ledger && legacyMemo.len === chat.length) return legacyMemo.hit;
        const hit = chat.some((m) => isAiMsg(m) && m.extra && m.extra.originBlocks && Object.keys(m.extra.originBlocks).length);
        legacyMemo = { ledger, len: chat.length, hit };
        return hit;
    }
    function legacyInitial(old, chat) {
        const st = createInitialState();
        const first = chat.find((m) => isAiMsg(m));
        let base = null;
        try { base = first && first.extra && first.extra.originBase ? JSON.parse(first.extra.originBase) : null; } catch (e) { base = null; }
        if (base) for (const k of ['points', 'level', 'exp', 'expMax', 'stats', 'tasks', 'bag', 'nextId']) if (base[k] !== undefined) st[k] = base[k];
        if (old) for (const k of ['shop', 'gachaPool', 'skills', 'perks', 'chat']) if (Array.isArray(old[k])) st[k] = old[k];
        return st;
    }
    function importLegacy() {
        ensure();
        if (blocked) return { ok: false, reason: blocked };
        if (!legacyDetected()) return { ok: false, reason: 'no-legacy' };
        const old = legacyOf();
        const chat = (ctx() || {}).chat || [];
        if (!ledger.entries.size && !ledger.ops.length && !ledger.initialCustom) {
            ledger.initial = deepFreeze(legacyInitial(old, chat));
            ledger.initialCustom = true;
        }
        if (old) meta = { world: meta.world || String(old.world || ''), direction: meta.direction || String(old.direction || '') };
        let floors = 0;
        for (let i = 0; i < chat.length; i += 1) {
            const m = chat[i];
            if (!isAiMsg(m) || m.is_system) continue;
            floors += 1;
            const cur = swipeOf(m);
            const ob = (m.extra && m.extra.originBlocks) || {};
            const ids = new Set([cur, ...Object.keys(ob).map(Number).filter(Number.isInteger)]);
            for (const sw of ids) {
                if (getEntry(ledger, i, sw)) continue;
                if (sw === cur) { settleAt(i, { legacy: true }); if (ob[sw] != null && getEntry(ledger, i, sw) && getEntry(ledger, i, sw).block == null) setEntry(ledger, i, sw, makeEntry(ob[sw], splitBlock(m.mes).text, getEntry(ledger, i, sw).seed), snapNow()); continue; }
                const raw = Array.isArray(m.swipes) ? String(m.swipes[sw] || '') : '';
                const sp = splitBlock(raw);
                setEntry(ledger, i, sw, makeEntry(ob[sw] != null ? ob[sw] : sp.block, sp.block != null ? sp.text : raw, newSeed()), snapNow());
            }
        }
        ledger.legacyDone = true;
        persist();
        emit('legacy', { floors });
        return { ok: true, floors };
    }
    function dismissLegacy() {
        ensure();
        if (!ledger) return { ok: false, reason: 'no-ledger' };
        ledger.legacyDone = true;
        persist();
        return { ok: true };
    }

    // 上一楼数据块情况，给面板顶部那一行用。
    function lastFloorStatus() {
        ensure();
        const chat = (ctx() || {}).chat || [];
        for (let i = chat.length - 1; i >= 0; i -= 1) {
            const m = chat[i];
            if (!isAiMsg(m)) continue;
            const e = getEntry(ledger, i, swipeOf(m));
            const stored = blocksOf(m, false)[swipeOf(m)];
            const blk = stored != null ? stored : (e ? e.block : null);
            const wroteNone = blk === '无';
            const has = Boolean(blk) && !wroteNone;
            return { has, lines: has ? String(blk).split('\n').filter((l) => l.trim()).length : 0, wroteNone };
        }
        return { has: false, lines: 0, wroteNone: false };
    }

    return {
        getState, rawStats, subscribe, dispatch: savedAction(dispatch), genTask, genShop, genGacha, sysChat, retrySysChat, rpChatGen, rpChatCall,
        recalcAll: savedAction(recalcAll), importLegacy: savedAction(importLegacy), legacyDetected,
        dismissLegacy: savedAction(dismissLegacy), lastFloorStatus, whenSaved, retrySave, retryRead,
        recoveryStatus: () => ({ ...recovery,
            canRetryRead: Boolean(blocked && !pendingSave && !recovery.busy),
            canRetrySave: Boolean(pendingSave && !recovery.busy),
        }),
        start: sync, sync, stop: detach, reload: () => {
            const loaded = load(); if (!database) emit('load'); return loaded;
        },
        isBlocked: () => blocked,
    };
}
