import test from 'node:test';
import assert from 'node:assert/strict';

import { createImageBackend } from '../src/generated-images/image-backend.js';
import { imageTaskConfig } from '../src/generated-images/builtin-image-task-runtime.js';
import { applyProfileValues, collectProfileValues, isImmediateSavePath } from '../src/visual/igs-ui/settings-model-profiles.js';
import { createIgsReaderHost } from '../src/visual/igs-ui/reader-host.js';

const PNG_DATA_URL = `data:image/png;base64,${Buffer.from('PNG').toString('base64')}`;

test('NAI backend: uses separate models for story CG and NSFW CG with fallback to cgModel / global model', async () => {
    const sentModels = [];
    const bridge = {
        imageApi: {
            mode: 'nai',
            cgModel: 'nai-diffusion-4-5-full',
            nsfwCgModel: 'nai-diffusion-5-full',
        },
        autoIllustration: {
            nai: {
                apiKey: 'test-key',
                model: 'nai-diffusion-4-5-curated',
            },
        },
    };
    const backend = createImageBackend({
        nai: {
            async generate(_slot, settings) {
                sentModels.push(settings.model);
                return { ok: true, dataUrl: PNG_DATA_URL };
            },
        },
        getBridge: () => bridge,
    });

    // 1. 两者都设置：各自走自己的模型
    const rStory = await backend.generate({ scene: 'sunlit classroom' }, { ...bridge.autoIllustration.nai }, { imageKind: 'cg', promptKind: 'cg' });
    const rNsfw = await backend.generate({ scene: 'dim bedroom' }, { ...bridge.autoIllustration.nai }, { imageKind: 'cg', promptKind: 'nsfwCg' });
    assert.equal(rStory.ok, true);
    assert.equal(rNsfw.ok, true);
    assert.deepEqual(sentModels, ['nai-diffusion-4-5-full', 'nai-diffusion-5-full']);

    // 2. nsfwCgModel 留空：NSFW CG 兼容回落到 cgModel
    bridge.imageApi.nsfwCgModel = '';
    sentModels.length = 0;
    await backend.generate({ scene: 'bedroom' }, { ...bridge.autoIllustration.nai }, { imageKind: 'cg', promptKind: 'nsfwCg' });
    assert.deepEqual(sentModels, ['nai-diffusion-4-5-full']);

    // 3. cgModel 留空、只填 nsfwCgModel：剧情 CG 用全局模型，NSFW CG 用 nsfwCgModel
    bridge.imageApi.cgModel = '';
    bridge.imageApi.nsfwCgModel = 'nai-diffusion-5-full';
    sentModels.length = 0;
    await backend.generate({ scene: 'park' }, { ...bridge.autoIllustration.nai }, { imageKind: 'cg', promptKind: 'cg' });
    await backend.generate({ scene: 'bedroom' }, { ...bridge.autoIllustration.nai }, { imageKind: 'cg', promptKind: 'nsfwCg' });
    assert.deepEqual(sentModels, ['nai-diffusion-4-5-curated', 'nai-diffusion-5-full']);
});

test('dbgen backend: forwards separate params.model for story CG and NSFW CG', async () => {
    const receivedModels = [];
    const bridge = {
        imageApi: {
            mode: 'dbgen',
            cgModel: 'nai-diffusion-4-5-full',
            nsfwCgModel: 'nai-diffusion-5-full',
        },
        autoIllustration: {
            nai: { model: 'nai-diffusion-4-5-curated' },
        },
    };
    const fakeGlobal = {
        NaiDbGen: {
            async generate(req) {
                receivedModels.push(req.params?.model || '');
                return { ok: true, value: [{ blob: new Blob([Buffer.from('PNG')], { type: 'image/png' }), mimeType: 'image/png' }] };
            },
        },
        FileReader: class {
            readAsDataURL(blob) {
                blob.arrayBuffer().then((buf) => {
                    this.result = `data:${blob.type};base64,${Buffer.from(buf).toString('base64')}`;
                    this.onload?.();
                });
            }
        },
    };
    const backend = createImageBackend({
        global: fakeGlobal,
        getBridge: () => bridge,
    });
    const caption = {
        v4_prompt: { caption: { base_caption: '1girl, scenic', char_captions: [] } },
        v4_negative_prompt: { caption: { base_caption: '', char_captions: [] } },
    };

    const rStory = await backend.generateCaption({ caption, imageKind: 'cg', promptKind: 'cg' });
    const rNsfw = await backend.generateCaption({ caption, imageKind: 'cg', promptKind: 'nsfwCg' });
    assert.equal(rStory.ok, true);
    assert.equal(rNsfw.ok, true);
    assert.deepEqual(receivedModels, ['nai-diffusion-4-5-full', 'nai-diffusion-5-full']);

    // nsfwCgModel 留空时回落 cgModel
    bridge.imageApi.nsfwCgModel = '';
    receivedModels.length = 0;
    const rFallback = await backend.generateCaption({ caption, imageKind: 'cg', promptKind: 'nsfwCg' });
    assert.equal(rFallback.ok, true);
    assert.deepEqual(receivedModels, ['nai-diffusion-4-5-full']);
});

test('config & model profiles: nsfwCgModel persists, snapshots, and saves immediately', () => {
    assert.equal(isImmediateSavePath('bridge.imageApi.nsfwCgModel'), true);

    const cfg = imageTaskConfig({
        imageApi: {
            mode: 'nai',
            cgModel: 'nai-diffusion-4-5-full',
            nsfwCgModel: 'nai-diffusion-5-full',
        },
    });
    assert.equal(cfg.imageApi.cgModel, 'nai-diffusion-4-5-full');
    assert.equal(cfg.imageApi.nsfwCgModel, 'nai-diffusion-5-full');

    const draft = {
        bridge: {
            imageApi: {
                mode: 'nai',
                cgModel: 'nai-diffusion-4-5-full',
                nsfwCgModel: 'nai-diffusion-5-full',
            },
            autoIllustration: { nai: { model: 'nai-diffusion-4-5-curated' } },
        },
    };
    const collected = collectProfileValues('image', draft);
    assert.equal(collected['bridge.imageApi.cgModel'], 'nai-diffusion-4-5-full');
    assert.equal(collected['bridge.imageApi.nsfwCgModel'], 'nai-diffusion-5-full');

    const target = { bridge: { imageApi: {}, autoIllustration: { nai: {} } } };
    applyProfileValues('image', collected, target);
    assert.equal(target.bridge.imageApi.cgModel, 'nai-diffusion-4-5-full');
    assert.equal(target.bridge.imageApi.nsfwCgModel, 'nai-diffusion-5-full');
});

test('settings UI: prompt kinds panel renders separate model pickers for story CG and NSFW CG', () => {
    const renderForMode = (mode) => {
        const host = createIgsReaderHost({
            global: { document: null },
            getUnifiedSettings: () => ({
                bridge: {
                    imageApi: {
                        mode,
                        cgModel: 'nai-diffusion-4-5-full',
                        nsfwCgModel: 'nai-diffusion-5-full',
                    },
                    autoIllustration: {
                        interludeEnabled: true,
                        nsfwEnabled: true,
                        nai: { model: 'nai-diffusion-4-5-curated' },
                    },
                },
                readerSettings: {},
            }),
        });
        try {
            const opened = host.openSettings({ tab: 'image', page: 'kinds', mode: 'pc' });
            return String(opened.snapshot && opened.snapshot.html || '');
        } finally {
            host.destroy();
        }
    };

    for (const mode of ['nai', 'dbgen']) {
        const html = renderForMode(mode);
        assert.ok(html.includes('data-path="bridge.imageApi.cgModel"'), `${mode} should render story CG model picker`);
        assert.ok(html.includes('data-path="bridge.imageApi.nsfwCgModel"'), `${mode} should render NSFW CG model picker`);
        assert.ok(html.includes('剧情 CG 模型'), `${mode} should label story CG model`);
        assert.ok(html.includes('NSFW CG 模型'), `${mode} should label NSFW CG model`);
    }

    const extHtml = renderForMode('extension');
    assert.equal(extHtml.includes('data-path="bridge.imageApi.nsfwCgModel"'), false);
});
