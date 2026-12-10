import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { bootstrapIGS, createIgsReaderHost, createMemoryStorage } from '../src/index.js';

function createMinimalHostGlobal(chat = []) {
    return {
        localStorage: createMemoryStorage(),
        btoa: (s) => Buffer.from(String(s), 'utf8').toString('base64'),
        SillyTavern: {
            getContext: () => ({
                chat,
                chatMetadata: {},
                name1: 'User',
                name2: 'Alice',
                extensionPrompts: {},
                getCurrentChatId: () => 'host-hook-chat',
            }),
        },
    };
}

test('bootstrapIGS invokes optional onReady hook and isolates callback errors', () => {
    const received = [];
    const globalObject = createMinimalHostGlobal();
    const api = bootstrapIGS({
        global: globalObject,
        startupDelayMs: 0,
        autoAttachMagicWand: false,
        onReady(instance) {
            received.push(instance);
            throw new Error('host callback error should not break bootstrap');
        },
    });
    try {
        assert.equal(received.length, 1);
        assert.equal(received[0], api);
        assert.equal(globalObject.IGS, api);
        assert.equal(api.getState().startupStatus, 'ready');
    } finally {
        api.destroy();
    }
});

test('createIgsReaderHost triggers onReaderClose only on real close, not turn switch or destroy', () => {
    const closedEvents = [];
    const globalObject = createMinimalHostGlobal();
    const host = createIgsReaderHost({
        global: globalObject,
        onReaderClose(info) {
            closedEvents.push(info);
            throw new Error('callback failure must not break closeReader');
        },
    });

    const openPayload = {
        mode: 'pc',
        messageId: 7,
        message: '你好，世界。',
        textScene: { text: '你好，世界。', rawText: '你好，世界。' },
        scene: { text: '你好，世界。', visualMode: 'background-character' },
        readerSettings: {},
        legacyIgs: { ok: true, bridge: {}, readerSettings: {}, readerSettingsByMode: {} },
    };

    try {
        const opened1 = host.openReader(openPayload);
        assert.equal(opened1.ok, true);

        // 切轮重开（keepFullscreen: true）不应触发外部宿主关闭回调
        assert.equal(host.closeReader({ keepFullscreen: true }).ok, true);
        assert.equal(closedEvents.length, 0);

        // 正常关闭阅读器应触发一次外部宿主回调
        assert.equal(host.openReader(openPayload).ok, true);
        assert.equal(host.closeReader().ok, true);
        assert.equal(closedEvents.length, 1);
        assert.equal(closedEvents[0].mode, 'pc');
        assert.equal(closedEvents[0].messageId, 7);

        // 实例 destroy 时静默清理，不应重复误报关闭回调
        assert.equal(host.openReader(openPayload).ok, true);
        assert.equal(host.destroy().ok, true);
        assert.equal(closedEvents.length, 1);
    } finally {
        host.destroy();
    }
});

test('build.js auto-bootstrap snippet forwards optional IGS_BOOTSTRAP_OPTIONS', () => {
    const buildPath = path.resolve(import.meta.dirname, '..', 'scripts', 'build.js');
    const source = fs.readFileSync(buildPath, 'utf8');
    assert.match(source, /IGS_BOOTSTRAP_OPTIONS/);
    assert.match(source, /\.\.\.__igsExternalOptions,\s*global:\s*__igsGlobalObject/);
});
