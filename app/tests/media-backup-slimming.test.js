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

for (const mode of ['正常', '拒绝编码', '回执丢失', '网络中断']) {
    test(`大备份 gzip 上传（${mode}）保留原始数据和版本校验，不盲目重发`, async t => {
        const server = fakeMediaServer(), host = server.host();
        Object.assign(host, { CompressionStream, ReadableStream, Response });
        const fetch = host.fetch, attempts = [];
        const fileName = 'igs-cg-records.json';
        const text = '场景🌿、换装/光线、远景。'.repeat(18000);
        const records = new Map();
        const journal = createMediaRecordJournal(host, {
            fileName, legacyField: 'slots', list: async () => [...records],
            get: async key => records.get(key), put: async (key, value) => records.set(key, value),
            remove: async key => records.delete(key),
        });
        t.after(() => stopMediaJournals(host));
        host.fetch = async (url, options = {}) => {
            if (url !== '/api/files/upload') return fetch(url, options);
            attempts.push(options.headers['Content-Encoding'] || 'identity');
            if (attempts.at(-1) === 'identity') return fetch(url, options);
            assert.equal(options.headers['Content-Type'], 'application/json');
            assert.equal('fileReceipt' in options, false);
            if (mode === '拒绝编码') return { ok: false, status: 415 };
            if (mode === '网络中断') throw new Error('offline');
            const body = await new Response(options.body.stream().pipeThrough(new DecompressionStream('gzip'))).text();
            assert.ok(options.body.size < body.length);
            const saved = await fetch(url, { ...options, body });
            if (mode === '回执丢失') throw new Error('lost');
            return saved;
        };
        const value = { description: text, dataUrl: 'user/images/igs-media/a.png' };
        await journal.write('one', value, () => { records.set('one', value); });
        if (mode === '网络中断') {
            await assert.rejects(journal.flush(), /offline/);
            assert.deepEqual(attempts, ['gzip']);
            assert.equal((await journal.diagnostics()).dirty, 1);
            return;
        }
        assert.equal((await journal.flush()).ok, true);
        assert.deepEqual(attempts, mode === '拒绝编码' ? ['gzip', 'identity'] : ['gzip']);
        const saved = server.files.get(fileName);
        assert.deepEqual(saved.slots.one, value);
        assert.deepEqual(saved.records.one.value, value);
        assert.equal((await journal.diagnostics()).dirty, 0);
    });
}
