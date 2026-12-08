import test from 'node:test';
import assert from 'node:assert/strict';
import { outfitAdoptionEvidence } from '../src/scene/outfit-identity.js';
import { applyIllustrationSlotUpdate } from '../src/media/illustration-store.js';
import { createMediaRecordJournal, stopMediaJournals } from '../src/media/media-record-journal.js';
import { utf8Base64 } from '../src/media/tavern-media-http.js';
import { fakeMediaServer } from './helpers/fake-media-server.js';

test('outfitAdoptionEvidence 仅保留 characterKey，不重复持久化整份 dna 与 outfits 衣柜清单', () => {
    const input = {
        slotId: 1,
        promptRecipe: {
            outfitMode: 'template',
            bindings: [
                { kind: 'named', token: 'c1', characterKey: '阿尔托莉雅' },
                { kind: 'generic', token: 'c2' },
            ],
        },
        promptTask: {
            version: 1,
            purpose: 'cg',
            outfitMode: 'template',
            characters: [
                { token: 'c1', characterKey: '阿尔托莉雅', kind: 'named' },
                { token: 'c2', kind: 'generic' },
            ],
            slots: [{ slotId: 1, tokens: ['c1', 'c2'] }],
        },
        characterContext: [
            {
                characterKey: '阿尔托莉雅',
                dna: { version: 2, views: { full_body: { subject: 'very long dna...', negative: '' } } },
                outfit: { name: '深蓝浴衣', description: 'dark blue yukata, ...' },
                outfits: Array.from({ length: 12 }, (_, i) => ({ name: `衣装${i}`, description: 'x'.repeat(200) })),
            },
            {
                characterKey: '未出场角色',
                dna: { version: 2 },
                outfits: [{ name: '常服', description: 'y'.repeat(200) }],
            },
        ],
    };
    const evidence = outfitAdoptionEvidence(input, {});
    assert.deepEqual(evidence.outfitContext, [{ characterKey: '阿尔托莉雅' }]);
    assert.equal(Object.hasOwn(evidence.outfitContext[0], 'dna'), false);
    assert.equal(Object.hasOwn(evidence.outfitContext[0], 'outfits'), false);
});

test('applyIllustrationSlotUpdate 支持 clearCharacterContext 清理完成态 CG 的请求期 characterContext', () => {
    const old = {
        key: 'chat|10|0|1',
        floorKey: 'chat|10|0',
        slot: 1,
        revision: 1,
        revisionToken: 'tok-1',
        status: 'pending',
        characterContext: [{ characterKey: '阿尔托莉雅', outfits: [{ name: 'a', description: 'b'.repeat(500) }] }],
    };
    const res = applyIllustrationSlotUpdate(old, 1, {
        status: 'done',
        dataUrl: 'user/images/igs-media/abc.png',
        outfitSnapshot: { version: 1, characters: [{ characterKey: '阿尔托莉雅', captionIndex: 0, token: 'c1', name: '常服', description: 'dress', source: 'saved' }] },
    }, { expectedToken: 'tok-1', clearCharacterContext: true });
    assert.equal(res.ok, true);
    assert.equal('characterContext' in res.record, false);
    assert.equal(res.record.dataUrl, 'user/images/igs-media/abc.png');
    assert.equal(res.record.outfitSnapshot.characters[0].name, '常服');
});

test('media-record-journal 上传备份时不泄露本机 WAL 内部字段（id/kind/dirty/prepared/localOnly）', async () => {
    const server = fakeMediaServer();
    const host = server.host();
    const rows = new Map();
    const fileName = 'igs-cg-records.json';
    const journal = createMediaRecordJournal(host, {
        fileName,
        legacyField: 'slots',
        list: async () => [...rows],
        get: async (key) => rows.get(key),
        put: async (key, value) => rows.set(key, value),
        remove: async (key) => rows.delete(key),
    });
    try {
        await journal.write('chat|2|0|1', { description: 'scene', dataUrl: 'user/images/igs-media/p1.png' }, () => {
            rows.set('chat|2|0|1', { description: 'scene', dataUrl: 'user/images/igs-media/p1.png' });
        });
        const flushed = await journal.flush();
        assert.equal(flushed.ok, true);
        const uploaded = server.files.get(fileName);
        const wire = uploaded.records['chat|2|0|1'];
        assert.equal(wire.deleted, false);
        assert.equal(wire.value.dataUrl, 'user/images/igs-media/p1.png');
        assert.equal(uploaded.slots['chat|2|0|1'].dataUrl, 'user/images/igs-media/p1.png');
        for (const leakedKey of ['id', 'kind', 'dirty', 'prepared', 'localOnly']) {
            assert.equal(Object.hasOwn(wire, leakedKey), false, `远端备份不应包含本机 WAL 字段 ${leakedKey}`);
        }
        assert.equal((await journal.diagnostics()).dirty, 0);
    } finally {
        await stopMediaJournals(host);
    }
});

test('utf8Base64 分块编码大体积 UTF-8 文本与标准解码完全一致', () => {
    const sample = '沉浸式Galgame系统·媒体索引瘦身🚀'.repeat(4000);
    const b64 = utf8Base64(sample);
    const decoded = Buffer.from(b64, 'base64').toString('utf8');
    assert.equal(decoded, sample);
});
