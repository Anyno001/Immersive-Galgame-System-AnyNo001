import test from 'node:test';
import assert from 'node:assert/strict';

import { bootstrapIGS } from '../src/core/bootstrap.js';
import { createReaderImageService } from '../src/generated-images/reader-image-service.js';
import { createLocalImageCache, localImageCacheFor } from '../src/media/tavern-image-cache.js';
import { createMemoryIllustrationStore } from '../src/media/illustration-store.js';
import { withTavernIllustrationFiles } from '../src/media/tavern-illustrations.js';
import { createMemoryGeneratedAssetStore } from '../src/media/generated-asset-store.js';
import { withTavernGeneratedAssetFiles } from '../src/media/tavern-generated-assets.js';
import { fakeMediaServer, pixel } from './helpers/fake-media-server.js';

function createFakeDocument() {
    const body = {
        children: [],
        appendChild(el) { this.children.push(el); return el; },
        removeChild(el) { const i = this.children.indexOf(el); if (i >= 0) this.children.splice(i, 1); },
    };
    return {
        body,
        createElement(tagName) {
            return {
                tagName: String(tagName).toLowerCase(),
                href: '',
                download: '',
                click() {},
                remove() { body.removeChild(this); },
            };
        },
    };
}

function createObjectUrlTracker() {
    let seq = 0;
    const blobs = new Map();
    const revoked = [];
    const URL = {
        createObjectURL(blob) {
            const url = `blob:https://igs.test/obj-${++seq}`;
            blobs.set(url, blob);
            return url;
        },
        revokeObjectURL(url) {
            revoked.push(url);
        },
    };
    return { URL, blobs, revoked };
}

function attachDownloadCapture(doc) {
    const clicks = [];
    const origCreate = doc.createElement.bind(doc);
    doc.createElement = (tagName) => {
        const el = origCreate(tagName);
        if (String(tagName).toLowerCase() === 'a') {
            el.click = () => {
                clicks.push({ href: el.href, download: el.download });
            };
        }
        return el;
    };
    return clicks;
}

test('reader-image-service: save uses original blob and real extension instead of compressed webp preview', async () => {
    const doc = createFakeDocument();
    const clicks = attachDownloadCapture(doc);
    const tracker = createObjectUrlTracker();
    const globalObject = {
        document: doc,
        URL: tracker.URL,
        Blob,
        atob,
        setTimeout,
        clearTimeout,
    };
    const originalBytes = Buffer.from('RAW-PNG-ORIGINAL-DATA');
    const previewBlob = new Blob([Buffer.from('COMPRESSED-WEBP-PREVIEW')], { type: 'image/webp' });
    const previewUrl = tracker.URL.createObjectURL(previewBlob);

    const service = createReaderImageService({
        global: globalObject,
        mediaCache: createLocalImageCache(globalObject),
        readOriginalImage: async () => ({
            ok: true,
            blob: new Blob([originalBytes], { type: 'image/png' }),
        }),
    });

    const result = await service.save({
        messageId: 7,
        imageIndex: 0,
        url: previewUrl,
    });

    assert.equal(result.ok, true);
    assert.equal(result.original, true);
    assert.equal(result.filename, 'igs-7-1.png');
    assert.equal(clicks.length, 1);
    assert.equal(clicks[0].download, 'igs-7-1.png');
    assert.notEqual(clicks[0].href, previewUrl);

    const downloadedBlob = tracker.blobs.get(clicks[0].href);
    assert.ok(downloadedBlob, 'should create object URL from original blob');
    assert.equal(downloadedBlob.type, 'image/png');
    assert.deepEqual(Buffer.from(await downloadedBlob.arrayBuffer()), originalBytes);
});

test('reader-image-service: save preserves external direct URL when not managed by IGS cache', async () => {
    const doc = createFakeDocument();
    const clicks = attachDownloadCapture(doc);
    const globalObject = {
        document: doc,
        URL: createObjectUrlTracker().URL,
        Blob,
        atob,
        setTimeout,
        clearTimeout,
    };
    const service = createReaderImageService({
        global: globalObject,
        mediaCache: createLocalImageCache(globalObject),
        readOriginalImage: async () => null,
    });

    const result = await service.save({
        messageId: 3,
        imageIndex: 1,
        url: 'https://example.com/art/cg02.jpg',
    });

    assert.equal(result.ok, true);
    assert.equal(result.original, undefined);
    assert.equal(result.filename, 'igs-3-2.jpg');
    assert.equal(clicks.length, 1);
    assert.equal(clicks[0].href, 'https://example.com/art/cg02.jpg');
    assert.equal(clicks[0].download, 'igs-3-2.jpg');
});

test('reader end-to-end: saving floor CG downloads original PNG even when preview cache serves compressed WebP', async () => {
    const server = fakeMediaServer();
    const doc = createFakeDocument();
    const clicks = attachDownloadCapture(doc);
    const tracker = createObjectUrlTracker();
    const baseHost = server.host();
    const messageText = '「测试对话」[igs-img:1]';
    const globalObject = {
        ...baseHost,
        document: null,
        URL: tracker.URL,
        Blob,
        SillyTavern: {
            getContext: () => ({
                getRequestHeaders: () => ({ 'Content-Type': 'application/json' }),
                getCurrentChatId: () => 'chat-webp-test',
                chatId: 'chat-webp-test',
                chat: [
                    {
                        is_user: false,
                        swipe_id: 0,
                        mes: messageText,
                    },
                ],
            }),
        },
    };

    const rawPng = pixel('ORIGINAL-LOSSLESS-PNG-FLOOR-CG');
    const webpPreviewBlob = new Blob([Buffer.from('WEBP-COMPRESSED-BYTES')], { type: 'image/webp' });
    const illustrationStore = withTavernIllustrationFiles(createMemoryIllustrationStore(), globalObject);
    await illustrationStore.putSlot('chat-webp-test|0|0', {
        slot: 1,
        status: 'done',
        dataUrl: rawPng,
        updatedAt: '2026-12-05T10:00:00.000Z',
    });

    const api = bootstrapIGS({
        global: globalObject,
        storage: baseHost.localStorage,
        startupDelayMs: 0,
        autoAttachMagicWand: false,
        illustrationStore,
        legacyIgsSettings: { readerSettings: { titleScreen: false } },
        config: {
            imageCache: { compressDisplay: true },
        },
    });

    try {
        const cache = localImageCacheFor(globalObject);
        const rec = await illustrationStore.getSlotRecord('chat-webp-test|0|0|1');
        assert.ok(rec && rec.dataUrl.startsWith('user/images/igs-media/'), 'original CG should be offloaded to tavern file');

        // 模拟开启压缩预览图：显示缓存里给阅读器的是压缩后的 WebP Blob URL。
        await cache.put(rec.dataUrl, webpPreviewBlob, undefined, { prepared: true });
        await cache.put('cg:chat-webp-test|0|0|1', webpPreviewBlob, undefined, { prepared: true });
        const previewBlobUrl = cache.peek('cg:chat-webp-test|0|0|1');
        assert.ok(previewBlobUrl.startsWith('blob:'));
        assert.equal(tracker.blobs.get(previewBlobUrl).type, 'image/webp');

        const opened = await api.openViewerFromMessage(0, 'pc', {
            message: { id: 0, text: messageText, raw: { mes: messageText, swipe_id: 0 } },
        });
        assert.equal(opened.ok, true);
        assert.equal(opened.reader.snapshot.content.illustrationUrl, previewBlobUrl);

        // 点击阅读器工具栏「保存图片」
        globalObject.document = doc;
        const res = await opened.reader.controller.invokeAction('save');
        assert.equal(res.ok, true);
        assert.equal(res.original, true);
        assert.equal(res.filename, 'igs-0-1.png');
        assert.equal(clicks.length, 1);
        assert.notEqual(clicks[0].href, previewBlobUrl);

        const savedBlob = tracker.blobs.get(clicks[0].href);
        assert.equal(savedBlob.type, 'image/png');
        assert.equal(Buffer.from(await savedBlob.arrayBuffer()).toString('utf8'), 'ORIGINAL-LOSSLESS-PNG-FLOOR-CG');
    } finally {
        await api.destroy();
    }
});

test('reader end-to-end: saving inline-stored floor CG and generated event CG downloads original PNG instead of WebP preview', async () => {
    const doc = createFakeDocument();
    const clicks = attachDownloadCapture(doc);
    const tracker = createObjectUrlTracker();
    const floorMessageText = '「内联原图测试」[igs-img:1]';
    const eventCgMessageText = '「事件CG测试」[igs-cg:月下告白]';
    const globalObject = {
        document: null,
        URL: tracker.URL,
        Blob,
        atob,
        btoa,
        setTimeout,
        clearTimeout,
        AbortController,
        SillyTavern: {
            getContext: () => ({
                getCurrentChatId: () => 'chat-inline',
                chatId: 'chat-inline',
                chat: [
                    { is_user: false, swipe_id: 0, mes: floorMessageText },
                    { is_user: false, swipe_id: 0, mes: eventCgMessageText },
                ],
            }),
        },
    };

    const rawFloorPng = pixel('INLINE-ORIGINAL-PNG-CG');
    const rawEventCgPng = pixel('ORIGINAL-PNG-EVENT-CG');
    const webpPreviewBlob = new Blob([Buffer.from('WEBP-PREVIEW')], { type: 'image/webp' });

    const illustrationStore = createMemoryIllustrationStore();
    await illustrationStore.putSlot('chat-inline|0|0', {
        slot: 1,
        status: 'done',
        dataUrl: rawFloorPng,
        updatedAt: '2026-12-05T10:05:00.000Z',
    });

    const generatedAssetStore = withTavernGeneratedAssetFiles(createMemoryGeneratedAssetStore(), globalObject);
    await generatedAssetStore.putImage({
        id: 'evt-cg-1',
        type: 'background',
        dataUrl: rawEventCgPng,
        createdAt: '2026-12-05T10:06:00.000Z',
    });

    const api = bootstrapIGS({
        global: globalObject,
        startupDelayMs: 0,
        autoAttachMagicWand: false,
        illustrationStore,
        generatedAssetStore,
        legacyIgsSettings: { readerSettings: { titleScreen: false } },
        config: {
            imageCache: { compressDisplay: true },
            sceneAssets: {
                enabled: true,
                eventCgs: {
                    '月下告白': { url: 'igs-gen:evt-cg-1', keywords: [] },
                },
            },
        },
    });

    try {
        const cache = localImageCacheFor(globalObject);
        await cache.put('cg:chat-inline|0|0|1', webpPreviewBlob, undefined, { prepared: true });
        await cache.put('asset:evt-cg-1', webpPreviewBlob, undefined, { prepared: true });
        const cgPreviewUrl = cache.peek('cg:chat-inline|0|0|1');
        const assetPreviewUrl = cache.peek('asset:evt-cg-1');

        // 1) 内联楼层 CG：阅读器展示 WebP 预览图，点击保存拿到原始 PNG
        const openedCg = await api.openViewerFromMessage(0, 'pc', {
            message: { id: 0, text: floorMessageText, raw: { mes: floorMessageText, swipe_id: 0 } },
        });
        assert.equal(openedCg.ok, true);
        assert.equal(openedCg.reader.snapshot.content.illustrationUrl, cgPreviewUrl);
        globalObject.document = doc;
        const resCg = await openedCg.reader.controller.invokeAction('save');
        assert.equal(resCg.ok, true);
        assert.equal(resCg.original, true);
        assert.equal(resCg.filename, 'igs-0-1.png');
        const savedCg = tracker.blobs.get(clicks[0].href);
        assert.equal(savedCg.type, 'image/png');
        assert.equal(Buffer.from(await savedCg.arrayBuffer()).toString('utf8'), 'INLINE-ORIGINAL-PNG-CG');

        // 2) 事件 CG（igs-gen:evt-cg-1）：阅读器展示 WebP 预览图，点击保存拿到原始 PNG
        globalObject.document = null;
        const openedEvent = await api.openViewerFromMessage(1, 'pc', {
            message: { id: 1, text: eventCgMessageText, raw: { mes: eventCgMessageText, swipe_id: 0 } },
        });
        assert.equal(openedEvent.ok, true);
        assert.equal(openedEvent.reader.snapshot.content.backgroundImage, assetPreviewUrl);
        assert.equal(openedEvent.reader.snapshot.content.backgroundSourceUrl, 'igs-gen:evt-cg-1');
        globalObject.document = doc;
        const resEvent = await openedEvent.reader.controller.invokeAction('save');
        assert.equal(resEvent.ok, true);
        assert.equal(resEvent.original, true);
        assert.equal(resEvent.filename, 'igs-1-1.png');
        const savedEvent = tracker.blobs.get(clicks[1].href);
        assert.equal(savedEvent.type, 'image/png');
        assert.equal(Buffer.from(await savedEvent.arrayBuffer()).toString('utf8'), 'ORIGINAL-PNG-EVENT-CG');
    } finally {
        await api.destroy();
    }
});
