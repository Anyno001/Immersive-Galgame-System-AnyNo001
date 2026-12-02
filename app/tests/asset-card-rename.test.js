import test from 'node:test';
import assert from 'node:assert/strict';
import { adoptCardLibrary, orphanCardKeys, resolveAssetScope } from '../src/scene/asset-scope.js';

const ctx = (name, avatar = 'a.png') => ({ characterId: 0, characters: [{ name, avatar }, { name: '别的卡', avatar: 'b.png' }], name2: name });

test('角色卡改名后，旧名字下有内容的素材被识别为可迁移，现有卡和空条目不算', () => {
    const root = { cards: {
        'card:旧名': { characters: { 小雪: { prompt: 'x' } } },
        'card:别的卡': { characters: { 阿福: { prompt: 'y' } } },
        'card:空卡': {},
        'card:SillyTavern System': { characters: { 路人: { prompt: 'z' } } },
    } };
    assert.equal(resolveAssetScope(ctx('新名')).key, 'card:新名');
    assert.deepEqual(orphanCardKeys(root, ctx('新名')), ['card:旧名']);
});

test('迁移把旧名字下的素材并进新名字，同名条目以新名字下的为准，旧记录删除', () => {
    const root = { cards: {
        'card:旧名': { characters: { 小雪: { prompt: '旧' }, 小明: { prompt: '旧明' } }, generated: { characters: { 小雪: 'old.png' } }, worldview: 'ancient' },
        'card:新名': { characters: { 小雪: { prompt: '新' } } },
    } };
    assert.equal(adoptCardLibrary(root, 'card:旧名', 'card:新名'), true);
    const lib = root.cards['card:新名'];
    assert.equal(lib.characters.小雪.prompt, '新');
    assert.equal(lib.characters.小明.prompt, '旧明');
    assert.equal(lib.generated.characters.小雪, 'old.png');
    assert.equal(lib.worldview, 'ancient');
    assert.equal(root.cards['card:旧名'], undefined);
    assert.equal(adoptCardLibrary(root, 'card:不存在', 'card:新名'), false);
});
