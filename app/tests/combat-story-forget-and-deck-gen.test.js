// 剧情删卡（[igs-combat:forget]）、剧情习得牌自由放弃、卡牌模板多样化与职业隔离、
// 以及重新生成卡组遵循 generationHint 与 userPersona 的回归测试。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombatTables } from '../src/data/shujuku/combat-tables.js';
import { createMemoryStorage } from '../src/storage/preset-store.js';
import { createCombatServices } from '../src/core/combat-services.js';
import { createCombatGenerationMaterials } from '../src/host/combat-generation-materials.js';
import { extractGrowthDirectives } from '../src/scene/combat-directives.js';
import { COMBAT_GRAMMAR_INDEX, COMBAT_STORY_LINES } from '../src/scene/combat-prompt.js';
import { CARD_TEMPLATES, templatesFor } from '../src/combat/card-templates.js';
import { templateCandidates } from '../src/combat/acquire-candidates.js';
import { deckProfileEntities, generateEntities, generationWrites, growthEntity, planStarterTemplateDeck } from '../src/combat/generation.js';
import { normalizeSnapshot, replayCharacterState, scanGrowthTags } from '../src/combat/ledger.js';
import { ledgerEntryId, profileIdFor, validateStarterDeck } from '../src/combat/schema.js';
import { deckDetailView } from '../src/visual/igs-ui/combat-deck-panel-model.js';
import { modelReply } from './helpers/combat-generation-fixture.js';
import { createLedgerMockHost, userInventorySheet } from './helpers/combat-mock-host-ledger.js';

async function setupHeroFixture({ userName = '十三号', personaDescription = '身背日轮长剑的极速连斩剑士，擅长越战越勇、叠加攻击力与多段连击。' } = {}) {
    const db = createLedgerMockHost({ supportCallbacks: true });
    db.sheets.sheet_userbag = userInventorySheet();
    const tables = createCombatTables({ api: db.api });
    assert.equal((await tables.ensure()).ok, true);

    const generated = await generateEntities(deckProfileEntities({ name: userName, role: 'protagonist' }), {
        request: async (p) => modelReply(p),
        llm: { source: 'tavern' },
    });
    assert.equal(generated.ok, true, JSON.stringify(generated.rejected));
    assert.equal((await tables.append('profile', generationWrites(generated, { createdAt: 1 }).profiles)).ok, true);
    const heroId = profileIdFor('deck-character', userName);
    assert.equal((await tables.append('attribute', {
        id: `hero-base|${heroId}`,
        type: 'hero-base',
        character: heroId,
        anchor: null,
        createdAt: 1,
        change: '初始化',
        payload: { scores: { str: 16, dex: 14, con: 13, int: 11, wis: 11, cha: 10 } },
    })).ok, true);

    const chat = [
        { is_user: true, name: userName, mes: '整理行装准备出发。', swipe_id: 0 },
        { is_user: false, name: '旁白', mes: '海风吹过皇家港码头。', swipe_id: 0 },
    ];
    const seenContexts = [];
    const requests = [];
    const host = {
        AutoCardUpdaterAPI: db.api,
        Mvu: { getMvuData: () => ({ stat_data: {} }) },
        SillyTavern: {
            getContext: () => ({
                chat,
                chatMetadata: {},
                powerUserSettings: { persona_description: personaDescription },
                saveMetadata: async () => {},
            }),
        },
    };
    const services = createCombatServices({
        global: host,
        storage: createMemoryStorage(),
        getChatId: () => 'forget-deck-gen-chat',
        getUserName: () => userName,
        getWallet: () => 5000,
        getReaderSettings: () => ({ combatExpansion: { enabled: true } }),
        getAutoIllustration: () => ({ llm: { source: 'custom', endpoint: 'https://example.invalid/v1', apiKey: 'fixture', model: 'fixture' } }),
        readGenerationMaterials: createCombatGenerationMaterials(host),
        readLore: async () => [],
        readStoryContext: async (opts) => {
            seenContexts.push(opts);
            return { story: '皇家港演武场。', ...(opts?.persona ? { userPersona: personaDescription } : {}) };
        },
        retryDelays: [],
        request: async (p) => {
            const parsed = JSON.parse(p.user);
            requests.push(parsed);
            const namingEntity = parsed.entities.find((e) => e.kind === 'starter-deck-naming');
            if (namingEntity) {
                return JSON.stringify({
                    entities: [{
                        key: namingEntity.key,
                        value: {
                            names: namingEntity.input.templates.map((item, idx) => `日轮·流派招式${idx + 1}`),
                        },
                    }],
                });
            }
            return modelReply(p);
        },
    });
    return { db, tables, chat, heroId, host, services, seenContexts, requests };
}

test('剧情删卡 [igs-combat:forget|角色|牌名|原因]：语法、扫描、重放、回滚与卡组下限保护', async (t) => {
    assert.ok(COMBAT_GRAMMAR_INDEX.includes('forget'));
    assert.ok(COMBAT_STORY_LINES.some((line) => line.startsWith('- [igs-combat:forget|')));

    const parsed = extractGrowthDirectives('[igs-combat:forget|我|雷刃1|散去旧式剑路]');
    assert.equal(parsed.diagnostics.length, 0);
    assert.equal(parsed.directives.length, 1);
    assert.equal(parsed.directives[0].kind, 'forget');
    assert.equal(parsed.directives[0].card, '雷刃1');
    assert.equal(parsed.directives[0].reason, '散去旧式剑路');

    const fx = await setupHeroFixture();
    t.after(() => { fx.services.dispose(); fx.tables.client.dispose(); });

    const before = await fx.services.getLedger().effectiveState();
    const heroBefore = before.characters.get(fx.heroId);
    const targetCardId = heroBefore.deck[0];
    const targetName = heroBefore.catalog.get(targetCardId).name;
    const countBefore = heroBefore.deck.length;
    const cardCountBefore = heroBefore.owned.get(targetCardId);

    fx.chat.push({ is_user: false, name: '旁白', mes: `主角决意舍弃旧招。\n[igs-combat:forget|我|${targetName}|舍旧从新]`, swipe_id: 0 });
    const scanRes = await fx.services.getLedger().scan();
    assert.equal(scanRes.ok, true);
    assert.equal(scanRes.entries.length, 1);
    assert.equal(scanRes.entries[0].type, 'forget');

    const after = await fx.services.getLedger().effectiveState();
    const heroAfter = after.characters.get(fx.heroId);
    assert.equal(heroAfter.deck.length, countBefore - 1, '剧情 forget 应从卡组移除一张匹配副本');
    assert.equal(heroAfter.owned.get(targetCardId) || 0, cardCountBefore - 1);

    // 删除该剧情楼层后，删卡记录自动失效回滚
    fx.chat.pop();
    const rolledBack = await fx.services.getLedger().effectiveState();
    assert.equal(rolledBack.characters.get(fx.heroId).deck.length, countBefore, '回退楼层后剧情删卡应自动恢复');
});

test('剧情习得牌可免费在面板放弃且不再重复入队；非剧情习得牌不得通过免费放弃绕过战后删卡', async (t) => {
    const fx = await setupHeroFixture();
    t.after(() => { fx.services.dispose(); fx.tables.client.dispose(); });

    fx.chat.push({ is_user: false, name: '旁白', mes: '[igs-combat:learn|我|杂耍飞刀|随手学来的小把戏|普通]', swipe_id: 0 });
    const snap = normalizeSnapshot(fx.tables.read());
    const scanned = scanGrowthTags(snap, fx.chat, { userName: '十三号', now: 10 });
    assert.equal(scanned.pendingGeneration.length, 1);
    const anchor = scanned.pendingGeneration[0].anchor;
    const learnedCard = {
        id: 'lc-juggle-1',
        name: '杂耍飞刀',
        type: 'attack',
        cost: 1,
        rarity: 'common',
        effects: [{ op: 'damage', amount: 6, hits: 1, target: 'enemy' }],
    };
    assert.equal((await fx.tables.append('ledger', {
        id: ledgerEntryId('learn', fx.heroId, anchor),
        type: 'learn',
        character: fx.heroId,
        anchor,
        createdAt: 10,
        payload: { card: learnedCard, added: true },
    })).ok, true);

    const stateAfterLearn = await fx.services.getLedger().effectiveState();
    const heroWithLearned = stateAfterLearn.characters.get(fx.heroId);
    const detail = deckDetailView(heroWithLearned, null);
    const learnedView = detail.owned.find((c) => c.cardId === 'lc-juggle-1');
    assert.ok(learnedView, '剧情习得牌应出现在卡组列表');
    assert.equal(learnedView.source, '剧情习得');
    assert.ok(learnedView.learnedCopyId, '剧情习得牌应提供可免费放弃的 learnedCopyId');

    // 非剧情习得的起始牌不应允许通过 forgetLearnedCard 免费删除
    const starterCopyId = heroWithLearned.deckEntries.find((e) => e.cardId !== 'lc-juggle-1').copyId;
    const denied = await fx.services.forgetLearnedCard({ copyId: starterCopyId });
    assert.equal(denied.ok, false);
    assert.equal(denied.reason, 'combat-forget-not-learned');

    // 免费放弃剧情习得牌：成功移除、不扣积分、再次扫描不会把旧 learn 标签重新挂回待整理
    const pointsBefore = heroWithLearned.points;
    const dropped = await fx.services.forgetLearnedCard({ copyId: learnedView.learnedCopyId });
    assert.equal(dropped.ok, true, JSON.stringify(dropped));

    const stateAfterDrop = await fx.services.getLedger().effectiveState();
    const heroAfterDrop = stateAfterDrop.characters.get(fx.heroId);
    assert.equal(heroAfterDrop.owned.get('lc-juggle-1') || 0, 0, '放弃后该剧情习得牌应从卡组消失');
    assert.equal(heroAfterDrop.points, pointsBefore, '放弃剧情习得牌不扣积分');

    const rescan = await fx.services.getLedger().scan();
    assert.equal(rescan.pendingGeneration.length, 0, '放弃后旧楼层的 learn 标签不得重新挂起待整理');
});

test('卡牌模板多样性与职业隔离：flurry 归通用族、learn 候选限定本职业、归一化打分不再被长说明模板霸榜', () => {
    const warriorAllowed = Object.keys(templatesFor('warrior'));
    assert.equal(warriorAllowed.includes('flurry'), true, '战士应允许使用三段物理打击 flurry');
    assert.equal(warriorAllowed.includes('scatter'), true);
    assert.equal(warriorAllowed.includes('overdrive'), true);
    assert.equal(warriorAllowed.includes('inflame'), true);

    const mockWarrior = {
        id: 'pc-w1',
        kind: 'deck-character',
        name: '十三号',
        classProfile: { archetype: 'warrior' },
        owned: new Map(),
        catalog: new Map(),
    };
    const built = growthEntity({
        kind: 'learn',
        skill: '连续啄刺',
        description: '连续三次高速突刺攻击目标造成多段伤害',
        rarity: 'uncommon',
        anchor: { messageId: 2, swipeId: 0, tagHash: 't1', occurrence: 0 },
    }, mockWarrior);
    const candidates = built.entity.input.templates;
    assert.ok(candidates.length >= 3);
    assert.equal(candidates[0], 'flurry', `连续啄刺首选模板应为 flurry，实际为 ${candidates.join(',')}`);
    for (const key of candidates) {
        assert.equal(warriorAllowed.includes(key), true, `战士学习技能不得混入跨职业模板：${key}`);
    }

    const scatterCands = templateCandidates(warriorAllowed, (k) => CARD_TEMPLATES[k].label, '飞刃乱舞 随机多段斩击敌人', 's-scatter');
    assert.equal(scatterCands[0], 'scatter');
    const overdriveCands = templateCandidates(warriorAllowed, (k) => CARD_TEMPLATES[k].label, '限界突破 使自身攻击力翻倍', 's-overdrive');
    assert.equal(overdriveCands[0], 'overdrive');
});

test('重新生成基础卡组遵循 generationHint 与 userPersona，不再死锁静态固定池', async (t) => {
    const fx = await setupHeroFixture();
    t.after(() => { fx.services.dispose(); fx.tables.client.dispose(); });

    const hint = '施加攻击力+多段攻击，类似尖塔的回旋镖和连续啄击';
    const bp = planStarterTemplateDeck('warrior', 'hint-check-1', fx.heroId, { generationHint: hint });
    assert.ok(bp);
    const multiHitCount = bp.cards.filter((c) => c.effects.some((e) => e.op === 'damage' && (e.hits >= 2 || e.target === 'random-enemy'))).length;
    const strengthCount = bp.cards.filter((c) => c.effects.some((e) => (['status', 'apply-status'].includes(e.op) && ['strength', 'flex', 'vigor'].includes(e.status))
        || (e.op === 'double' && e.stat === 'strength')
        || (e.op === 'each-turn' && (e.then || []).some((t) => t.status === 'strength')))).length;
    assert.ok(multiHitCount >= 2, `按多段方向生成应至少包含 2 种多段攻击牌，实际为 ${multiHitCount}`);
    assert.ok(strengthCount >= 2, `按叠攻方向生成应至少包含 2 种攻击力增益牌，实际为 ${strengthCount}`);

    // 真实调用 regenerateDeck：验证 userPersona 与 generationHint 均送达 LLM，且新卡组符合构筑方向与 v7 校验
    const res = await fx.services.regenerateDeck({ generationHint: hint });
    assert.equal(res.ok, true, JSON.stringify(res));
    assert.equal(fx.seenContexts.some((c) => c.persona === true), true, '重新生成卡组必须携带 userPersona');
    assert.ok(fx.requests.some((r) => r.context?.userPersona?.includes('极速连斩剑士')), 'LLM 请求 context 必须包含 userPersona');
    assert.ok(fx.requests.some((r) => r.context?.generationHint === hint), 'LLM 请求 context 必须包含 generationHint');

    const after = await fx.services.getLedger().effectiveState();
    const heroAfter = after.characters.get(fx.heroId);
    assert.equal(heroAfter.deck.length, 20);
    assert.equal(validateStarterDeck({ ...heroAfter.profile, personalPool: [...heroAfter.catalog.values()].filter((c) => heroAfter.deck.includes(c.id)), starterDeck: heroAfter.deck }, heroAfter.classProfile).ok, true);
    const deckCards = [...new Set(heroAfter.deck)].map((id) => heroAfter.catalog.get(id));
    assert.ok(deckCards.some((c) => c.effects.some((e) => e.op === 'damage' && e.hits >= 2)), '重生成后的卡组应包含多段攻击牌');
    assert.ok(deckCards.some((c) => c.effects.some((e) => ['strength', 'flex', 'vigor'].includes(e.status) || (e.op === 'double' && e.stat === 'strength'))), '重生成后的卡组应包含叠攻牌');
});
