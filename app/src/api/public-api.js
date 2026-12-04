import { createPresetGroup, createPresetRegistry } from '../presets/preset-registry.js';
import { createIgsCompatApi } from './igs-compat.js';
import { DLC_API_VERSION, createStageFxApi, createUiSkinsApi, drainDlcQueue } from './dlc-api.js';
import { createChatsApi } from './chat-api.js';
import { createCharactersApi } from './character-api.js';
import { createFeedsApi, createLiveApi } from './feed-api.js';
import { createWaitGamesApi } from '../visual/igs-ui/wait-stage-games-api.js';
import { installWaitStageGames, uninstallWaitStageGames } from '../plugins/wait-stage-games-entry.js';

const API_GROUPS = [
    'imageProviders',
    'imageRequestBuilders',
    'actions',
    'components',
    'choiceComponents',
    'themePresets',
    'uiSkins',
    'sceneRegexPresets',
    'textFilterPresets',
    'textFormatPresets',
    'backgroundPacks',
    'characterPacks',
    'promptPresets',
];

const PRESET_GROUP_TO_TYPE = Object.freeze({
    sceneRegexPresets: 'scene-regex-preset',
    textFilterPresets: 'text-filter-preset',
    textFormatPresets: 'text-format-preset',
    promptPresets: 'prompt-preset',
});

export function createPublicApi(app) {
    const presetRegistry = resolvePresetRegistry(app);
    const groupedApi = Object.fromEntries(API_GROUPS.map((name) => [
        name,
        createApiGroup(name, presetRegistry),
    ]));
    // DLC：皮肤与演出标签接到真正的登记表；version 供作者判断能用哪些字段。
    groupedApi.uiSkins = createUiSkinsApi();
    groupedApi.stageFx = createStageFxApi();
    groupedApi.waitGames = createWaitGamesApi();
    // 只读接口：正文里的社区帖子与直播弹幕，纯函数，没有调用方时不影响任何行为。
    groupedApi.feeds = createFeedsApi();
    groupedApi.live = createLiveApi();
    groupedApi.chats = createChatsApi();
    // 只读接口：角色外貌 DNA，读取器由 core 经 app.characterDnaReaders 注入。
    groupedApi.characters = createCharactersApi(app.characterDnaReaders);
    // 只读接口：数值系统的声望快照，读取器由 core 经 app.statsReaders 注入；出错、未开声望一律返回 []。
    const statsApi = {
        fame() {
            try {
                const rows = app.statsReaders && typeof app.statsReaders.fame === 'function' ? app.statsReaders.fame() : [];
                return Array.isArray(rows) ? JSON.parse(JSON.stringify(rows)) : [];
            } catch (error) { return []; }
        },
        // 调查员快照（仅 coc7）：{ ruleset, name, sheet, attrs, luck, san, skills }；出错、未启用、非 coc7 返回 null。
        investigator() {
            try {
                const snap = app.statsReaders && typeof app.statsReaders.investigator === 'function' ? app.statsReaders.investigator() : null;
                return snap && typeof snap === 'object' ? JSON.parse(JSON.stringify(snap)) : null;
            } catch (error) { return null; }
        },
        // NPC 调查员档只读快照：{ attrs, luck, san, occupation, source, totals, ... }；没有档、出错返回 null。
        npcCoc(name) {
            try {
                const snap = app.statsReaders && typeof app.statsReaders.npcCoc === 'function' ? app.statsReaders.npcCoc(String(name || '')) : null;
                return snap && typeof snap === 'object' ? JSON.parse(JSON.stringify(snap)) : null;
            } catch (error) { return null; }
        },
        // 从模组文本提取 NPC 调查员档（需辅助模型）：成功 { ok, created, skipped }，失败 { ok:false, reason, created, skipped }；reason 含 ruleset（非 coc7）、no-model、empty、stats-inactive、busy（另一项档任务进行中）、stats-runtime-missing、unavailable，另有生成失败原因码。
        async importNpcCocText(text) {
            try {
                const read = app.statsReaders && app.statsReaders.importNpcCocText;
                const res = typeof read === 'function' ? await read(String(text ?? '')) : null;
                return res && typeof res === 'object' ? JSON.parse(JSON.stringify({ created: [], skipped: [], ...res })) : { ok: false, reason: 'unavailable', created: [], skipped: [] };
            } catch (error) { return { ok: false, reason: 'unavailable', created: [], skipped: [] }; }
        },
        // 角色对主角的好感快照：[{ name, aliases, avatar(可显示地址，没有为空串), avatarKind(avatar 自定义头像 / sprite 立绘，需自行裁脸), value(好感), dims:{好感,信任,了解,芥蒂,欲望}, stage, romance }]；出错、未启用数值系统返回 []。
        favor() {
            try {
                const rows = app.statsReaders && typeof app.statsReaders.favor === 'function' ? app.statsReaders.favor() : [];
                if (!Array.isArray(rows)) return [];
                const infoOf = app.statsReaders && app.statsReaders.avatarInfo;
                return JSON.parse(JSON.stringify(rows)).map((row) => {
                    let info = { url: '', kind: '' };
                    try { info = typeof infoOf === 'function' ? infoOf([row.name, ...(row.aliases || [])]) || info : info; } catch (error) { info = { url: '', kind: '' }; }
                    return { ...row, avatar: String(info.url || ''), avatarKind: String(info.kind || '') };
                });
            } catch (error) { return []; }
        },
        // 弹窗外放（需先在设置搜索框输入暗号开启隐藏模式，阅读器开着时不转发）：handler 收到 { kind, at, ... }，返回取消订阅函数。
        onPopup(handler) {
            try {
                const read = app.statsReaders && app.statsReaders.onPopup;
                return typeof read === 'function' ? read(handler) : () => {};
            } catch (error) { return () => {}; }
        },
        // 主角状态条目 [{ label, percent(0-100), display }]（体力、压力、金钱、有战斗时含生命）；未启用返回 []。
        hero() {
            try {
                const rows = app.statsReaders && typeof app.statsReaders.hero === 'function' ? app.statsReaders.hero() : [];
                return Array.isArray(rows) ? JSON.parse(JSON.stringify(rows)) : [];
            } catch (error) { return []; }
        },
        // 当前聊天的已收录 CG / 照片 / 场景图只读快照（异步，供隐藏模式海报状态栏轮换使用）：[{ key, src, kind, caption, favorite, updatedAt, messageId }]。
        async cgs(options = {}) {
            try {
                const read = app.statsReaders && app.statsReaders.cgs;
                const rows = typeof read === 'function' ? await read(options) : [];
                return Array.isArray(rows) ? JSON.parse(JSON.stringify(rows)) : [];
            } catch (error) { return []; }
        },
        // CG / 场景图库更新版本号（同步只读整数，新 CG 落盘时递增，供状态栏即时刷新）。
        cgsVersion() {
            try {
                const read = app.statsReaders && app.statsReaders.cgsVersion;
                return typeof read === 'function' ? Number(read()) || 0 : 0;
            } catch (error) { return 0; }
        },
        // 杂志海报头图元信息（同步只读）：{ title, worldview, worldEn }。
        posterMeta() {
            try {
                const read = app.statsReaders && app.statsReaders.posterMeta;
                const info = typeof read === 'function' ? read() : null;
                return info && typeof info === 'object' ? JSON.parse(JSON.stringify(info)) : null;
            } catch (error) { return null; }
        },
    };
    groupedApi.stats = statsApi;
    // 对外播手机通知卡：只播演出，不写正文与聊天数据；阅读器没开不播；同步返回，异常吞掉。
    groupedApi.notify = {
        show(message) {
            try {
                const result = app.notifyPlayer && typeof app.notifyPlayer.show === 'function' ? app.notifyPlayer.show({ sender: message && message.sender, text: message && message.text }) : null;
                return result && Number(result.played) > 0 ? { played: Number(result.played) } : { played: 0, ...(result && result.reason ? { reason: String(result.reason) } : {}) };
            } catch (error) { return { played: 0 }; }
        },
    };
    groupedApi.version = DLC_API_VERSION;
    const igsCompatApi = createIgsCompatApi(app);

    return {
        name: 'Immersive Galgame System',
        version: app.version,
        api: groupedApi,
        stats: statsApi,
        media: app.media,

        refresh: app.refresh,
        renderScene(textScene) {
            return app.refresh({ textScene });
        },
        typeAndSend: app.typeAndSend,
        getState: app.getState,
        ensureMagicWandEntry() {
            if (!app.magicWandEntry || typeof app.magicWandEntry.ensure !== 'function') {
                return { ok: false, reason: 'magic-wand-entry-not-mounted' };
            }
            return app.magicWandEntry.ensure();
        },
        getMagicWandEntryState() {
            return app.magicWandEntry && typeof app.magicWandEntry.getState === 'function'
                ? app.magicWandEntry.getState()
                : { attached: false, reason: 'magic-wand-entry-not-mounted' };
        },
        destroy: app.destroy,
        shutdown: app.shutdown,
        ...igsCompatApi,
    };
}

export function attachPublicApi(globalObject, api) {
    if (!globalObject) return api;
    globalObject.IGS = api;
    globalObject.ImmersiveGalgameSystem = api;
    drainDlcQueue(globalObject, api);
    installWaitStageGames(globalObject);
    return api;
}

export function detachPublicApi(globalObject, api) {
    if (!globalObject) return;
    if (globalObject.IGS === api) delete globalObject.IGS;
    if (globalObject.ImmersiveGalgameSystem === api) delete globalObject.ImmersiveGalgameSystem;
    // 销毁后 DLC 队列回到普通数组：之后再推的回调等下一次启动时统一执行，不会打到已销毁的接口上。
    if (globalObject.IGS_DLC && Object.prototype.hasOwnProperty.call(globalObject.IGS_DLC, 'push')) globalObject.IGS_DLC = [];
    uninstallWaitStageGames(globalObject);
}

function createApiGroup(groupName, presetRegistry) {
    const presetType = PRESET_GROUP_TO_TYPE[groupName];
    if (presetType) {
        return createPresetGroup(presetRegistry, presetType);
    }
    return createRegistryGroup(groupName);
}

function createRegistryGroup(groupName) {
    const items = new Map();

    return {
        register(item) {
            if (!item || !item.id) {
                return { ok: false, reason: 'missing-id', groupName };
            }
            items.set(item.id, item);
            return { ok: true, item };
        },
        unregister(id) {
            return { ok: items.delete(id), id };
        },
        get(id) {
            return items.get(id) || null;
        },
        list() {
            return Array.from(items.values());
        },
    };
}

function resolvePresetRegistry(app) {
    if (app && app.presetRegistry) return app.presetRegistry;
    if (app && typeof app.getPresetRegistry === 'function') {
        const registry = app.getPresetRegistry();
        if (registry) return registry;
    }
    return createPresetRegistry();
}
