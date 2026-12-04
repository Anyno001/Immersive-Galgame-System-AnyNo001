// 中途切换 SillyTavern 人设名（ctx.name1 变更）回归测试：
// 1) 已有主角卡组档案与 hero-base 时切换人设名，原主角身份、属性、历史道具标签（不反复挂待整理）、战前备档均保持连续，不分裂出第二个主角；
// 2) 纯数值模式尚未生成卡组档案时切换人设名，原 hero-base 与剧情加点仍归属当前主角，不会重复初始化第二条 hero-base；
// 3) 非主角的牌组盟友绝不会被误认成主角。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombatTables } from '../src/data/shujuku/combat-tables.js';
import { createIgsChatStore } from '../src/data/shujuku/igs-chat-store.js';
import { readIgsChatEvidence } from '../src/storage/igs-chat-evidence.js';
import { createMemoryStorage } from '../src/storage/preset-store.js';
import { createCombatServices } from '../src/core/combat-services.js';
import { createCombatGenerationMaterials } from '../src/host/combat-generation-materials.js';
import { deckProfileEntities, generateEntities, generationWrites } from '../src/combat/generation.js';
import { abilitiesForName, nameKey, normalizeSnapshot, replayCharacterState, scanGrowthTags, vitalsForName } from '../src/combat/ledger.js';
import { ledgerEntryId, profileIdFor } from '../src/combat/schema.js';
import { partyStatus } from '../src/combat/session.js';
import { modelReply } from './helpers/combat-generation-fixture.js';
import { createLedgerMockHost, userInventorySheet } from './helpers/combat-mock-host-ledger.js';

async function seedDeckProfile(tables, { name, role }) {
    const generated = await generateEntities(deckProfileEntities({ name, role }), {
        request: async (p) => modelReply(p),
        llm: { source: 'tavern' },
    });
    assert.equal(generated.ok, true, JSON.stringify(generated.rejected));
    const writes = generationWrites(generated, { createdAt: 1 });
    assert.equal((await tables.append('profile', writes.profiles)).ok, true);
    return profileIdFor('deck-character', name);
}

test('战斗模式中途切换人设名（十三号 -> User）：保持原主角身份、不重复建档、旧道具标签不挂待整理', async (t) => {
    const db = createLedgerMockHost({ supportCallbacks: true });
    db.sheets.sheet_userbag = userInventorySheet();
    const tables = createCombatTables({ api: db.api });
    assert.equal((await tables.ensure()).ok, true);
    t.after(() => tables.client.dispose());

    const heroId = await seedDeckProfile(tables, { name: '十三号', role: 'protagonist' });
    const oldNameKey = nameKey('十三号');
    assert.equal((await tables.append('attribute', {
        id: `hero-base|${oldNameKey}|hi-init`,
        type: 'hero-base',
        character: oldNameKey,
        anchor: null,
        createdAt: 1,
        change: '初始化',
        payload: { scores: { str: 13, dex: 15, con: 12, int: 14, wis: 11, cha: 10 } },
    })).ok, true);

    const chat = [
        { is_user: false, name: '旁白', mes: '初到皇家港。', swipe_id: 0 },
        { is_user: true, name: '十三号', mes: '检查随身行囊。', swipe_id: 0 },
        { is_user: false, name: '旁白', mes: '[igs-combat:item|我|皇家港商会雇佣契约与银币袋|1|护卫身份与银币]', swipe_id: 0 },
    ];

    // 先在原人设名下扫描，确认第 2 楼的 item 标签锚点并写入已生成的 item 记录（归属 pc-十三号）
    const snapBefore = normalizeSnapshot(tables.read());
    assert.equal(snapBefore.ok, true);
    const scannedBefore = scanGrowthTags(snapBefore, chat, { userName: '十三号', now: 10 });
    assert.equal(scannedBefore.pendingGeneration.length, 1);
    const itemAnchor = scannedBefore.pendingGeneration[0].anchor;
    assert.equal((await tables.append('ledger', {
        id: ledgerEntryId('item', heroId, itemAnchor),
        type: 'item',
        character: heroId,
        anchor: itemAnchor,
        createdAt: 10,
        payload: {
            itemId: 'it-contract',
            name: '皇家港商会雇佣契约与银币袋',
            count: 1,
            effects: [{ op: 'heal', amount: 4, target: 'ally' }],
        },
    })).ok, true);

    // 中途切换人设名：十三号 -> User，并追加新楼层成长标签
    chat.push(
        { is_user: true, name: 'User', mes: '拔剑迎敌。', swipe_id: 0 },
        { is_user: false, name: '旁白', mes: '[igs-combat:exp|我|25|实战]\n[igs-combat:stat|我|str|1|挥剑突破]', swipe_id: 0 },
    );

    const snapAfter = normalizeSnapshot(tables.read());
    assert.equal(snapAfter.ok, true);
    const state = replayCharacterState(snapAfter, chat, { userName: 'User' });
    assert.equal(state.ok, true);
    assert.equal(state.attributes.heroId, heroId, '切换人设名后仍应识别原主角档案 ID');

    const hero = state.characters.get(heroId);
    assert.equal(hero.attributes.protagonist, true, '原主角不得降级为 NPC');
    assert.equal(hero.attributes.initialized, true);
    assert.equal(hero.attributes.permanentScores.str, 13);
    assert.equal(hero.attributes.permanentScores.dex, 15);

    // 按新用户名、泛称「我」、旧名查询属性与生命均指向同一主角
    for (const alias of ['User', '我', '十三号']) {
        const attr = abilitiesForName(state, alias, 'User');
        assert.equal(attr?.protagonist, true, `${alias} 应解析为主角`);
        assert.equal(attr?.key, heroId);
        assert.equal(attr?.initialized, true);
    }
    const vitals = vitalsForName(state, 'User', 'User');
    assert.ok(vitals && vitals.maxHp > 0);
    const party = partyStatus(state, 'User');
    assert.equal(party.length, 1);
    assert.equal(party[0].id, heroId);
    assert.equal(party[0].hero, true);

    // 扫描标签：第 2 楼已写入 pc-十三号 的 item 不得再次进入 pendingGeneration；第 4 楼新 exp/stat 应归属原 heroId
    const scannedAfter = scanGrowthTags(snapAfter, chat, { userName: 'User', now: 20, effectiveState: state });
    assert.equal(scannedAfter.pendingGeneration.length, 0, '旧人设名下已落账的 item 标签不得重新挂待整理');
    assert.equal(scannedAfter.entries.length, 1);
    assert.equal(scannedAfter.entries[0].type, 'exp');
    assert.equal(scannedAfter.entries[0].character, heroId);
    assert.equal(scannedAfter.attributes.length, 1);
    assert.equal(scannedAfter.attributes[0].type, 'story');
    assert.equal(scannedAfter.attributes[0].character, heroId);

    // prepareProtagonist 应直接判定属性与卡组已就绪，绝不请求 LLM 生成第二个主角
    const requests = [];
    let currentUser = 'User';
    const host = {
        AutoCardUpdaterAPI: db.api,
        Mvu: { getMvuData: () => ({ stat_data: {} }) },
        SillyTavern: { getContext: () => ({ chat, chatMetadata: {}, saveMetadata: async () => {} }) },
    };
    const services = createCombatServices({
        global: host,
        storage: createMemoryStorage(),
        getChatId: () => 'rename-chat-1',
        getUserName: () => currentUser,
        getWallet: () => 0,
        getReaderSettings: () => ({ combatExpansion: { enabled: true } }),
        getAutoIllustration: () => ({ llm: { source: 'custom', endpoint: 'https://example.invalid/v1', apiKey: 'fixture', model: 'fixture' } }),
        readGenerationMaterials: createCombatGenerationMaterials(host),
        readLore: async () => [],
        readStoryContext: async () => ({ story: '' }),
        retryDelays: [],
        request: async (p) => { requests.push(p); return modelReply(p); },
    });
    t.after(() => services.dispose());

    const prepared = await services.prepareProtagonist();
    assert.equal(prepared.ok, true, JSON.stringify(prepared));
    assert.equal(prepared.status, 'ready');
    assert.equal(requests.length, 0, '已有原主角档案时不得再请求 LLM 生成第二个主角');
    const finalState = await services.getLedger().effectiveState();
    assert.equal([...finalState.characters.values()].filter((c) => c.kind === 'deck-character').length, 1);
});

test('纯数值模式未建卡组档案时切换人设名（十三号 -> User）：继承原 hero-base 与剧情加点且不重复初始化', async (t) => {
    const db = createLedgerMockHost({ supportCallbacks: true });
    db.sheets.sheet_userbag = userInventorySheet();
    const storage = createMemoryStorage();
    const context = {
        name1: '十三号',
        name2: '旁白',
        chatId: 'rename-stats-only-1',
        chatMetadata: {},
        chat: [
            { is_user: true, name: '十三号', mes: '开局探索。' },
            { is_user: false, name: '旁白', mes: '[igs-combat:stat|我|str|2|苦修]', swipe_id: 0 },
        ],
        getCurrentChatId: () => context.chatId,
        saveMetadata: async () => {},
    };
    const chatStore = createIgsChatStore({
        api: () => db.api,
        chatId: () => context.chatId,
        chat: () => context.chat,
        userName: () => context.name1,
        evidence: (id) => readIgsChatEvidence({ context, chatId: id, storage }),
        storage,
    });
    t.after(() => chatStore.dispose());

    assert.equal((await chatStore.get().attributes.ensure()).ok, true);
    const access = chatStore.get().attributeAccess;
    const init1 = await access.initHero('十三号', { str: 13, dex: 15, con: 12, int: 14, wis: 11, cha: 10 });
    assert.equal(init1.ok, true);

    // 切换人设名：十三号 -> User
    context.name1 = 'User';
    context.chat.push({ is_user: true, name: 'User', mes: '继续前进。' });

    const heroRead = access.readHero('User');
    assert.equal(heroRead.ok, true, JSON.stringify(heroRead));
    assert.equal(heroRead.view.protagonist, true);
    assert.equal(heroRead.view.initialized, true, '切换人设名后仍应识别原 hero-base 为已初始化');
    assert.equal(heroRead.view.permanentScores.str, 13);
    assert.equal(heroRead.view.permanentScores.dex, 15);

    // 再次调用 initHero 不得追加第二条 hero-base
    const init2 = await access.initHero('User', { str: 18, dex: 17, con: 15, int: 17, wis: 14, cha: 15 });
    assert.equal(init2.ok, true);
    assert.equal(init2.skipped, true);
    assert.equal(access.readHero('User').rows.filter((r) => r.type === 'hero-base').length, 1);
});

test('安全边界：非主角的牌组盟友绝不会被误认成主角', async (t) => {
    const db = createLedgerMockHost({ supportCallbacks: true });
    db.sheets.sheet_userbag = userInventorySheet();
    const tables = createCombatTables({ api: db.api });
    assert.equal((await tables.ensure()).ok, true);
    t.after(() => tables.client.dispose());

    const allyId = await seedDeckProfile(tables, { name: '阿尔托莉雅', role: 'ally' });
    const chat = [
        { is_user: true, name: 'User', mes: '同行出发。' },
        { is_user: false, name: '旁白', mes: '骑士点头同行。', swipe_id: 0 },
    ];
    const snap = normalizeSnapshot(tables.read());
    assert.equal(snap.ok, true);
    const state = replayCharacterState(snap, chat, { userName: 'User' });
    assert.equal(state.ok, true);
    assert.equal(state.attributes.heroId, null, '没有匹配主角档案时，盟友卡组角色不得被误认成主角');
    assert.equal(state.characters.get(allyId).attributes.protagonist, false);
});
