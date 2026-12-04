import test from 'node:test';
import assert from 'node:assert/strict';

import { editCharacterPreciseRef, normalizePreciseRef, preciseRefModelFamily, selectCharacterPreciseRefs, supportsNaiPreciseReference } from '../src/scene/precise-ref.js';
import { normalizeCharacterDna, isCharacterDnaEmpty, renameCharacterDna } from '../src/scene/character-dna.js';
import { mergeGeneratedCharacterDna } from '../src/scene/character-dna-preparation.js';
import { buildNaiV4Request } from '../src/generated-images/request-builders/nai-v4-builder.js';
import { capturePrompt, clearPromptCaptures, listPromptCaptures } from '../src/generated-images/image-prompt-capture.js';
import { createImageBackend } from '../src/generated-images/image-backend.js';
import { secondaryLlmMessages } from '../src/host/secondary-llm-messages.js';
import { renderCharacterDnaEditor } from '../src/visual/igs-ui/settings-fields.js';
import { importCharacterPreciseRefFile } from '../src/visual/igs-ui/settings-actions.js';
import { createAssetGenerationService } from './helpers/media-fixtures.js';

const TINY_PNG_DATA_URL = 'data:image/png;base64,' + 'A'.repeat(260);

test('precise-ref schema: defaults optional, preserves across DNA merge/rename, enforces scope and outfit change', () => {
    assert.equal(preciseRefModelFamily('nai-diffusion-5-full'), 'v5');
    assert.equal(preciseRefModelFamily('nai-diffusion-4-5-full'), 'v4.5');
    assert.equal(preciseRefModelFamily('nai-diffusion-4-full'), '');
    assert.equal(supportsNaiPreciseReference('nai-diffusion-4-5-curated'), true);
    assert.equal(supportsNaiPreciseReference('nai-diffusion-4-full'), false);

    assert.equal(normalizePreciseRef(null), null);
    assert.equal(normalizePreciseRef({ enabled: true, url: '' }), null);

    const dnaWithRef = normalizeCharacterDna(editCharacterPreciseRef({}, {
        url: 'igs-gen:ref1',
        enabled: true,
        type: 'character',
        strength: 2.5,
        fidelity: 0.8,
        preferSameOutfit: true,
        forSprite: true,
        forCg: false,
    }));
    assert.equal(isCharacterDnaEmpty(dnaWithRef), true);
    assert.equal(dnaWithRef.preciseRef.url, 'igs-gen:ref1');
    assert.equal(dnaWithRef.preciseRef.strength, 2.5);
    assert.equal(dnaWithRef.preciseRef.forCg, false);

    const merged = mergeGeneratedCharacterDna({}, dnaWithRef, {
        version: 2,
        views: {
            full_body: { subject: '1girl, silver hair', negative: '' },
            half_body: { subject: '1girl, silver hair', negative: '' },
            portrait: { subject: '1girl, silver hair', negative: '' },
        },
        identityInitialized: true,
    });
    assert.equal(merged.preciseRef.url, 'igs-gen:ref1');
    assert.equal(merged.views.half_body.subject, '1girl, silver hair');

    const renamed = renameCharacterDna({ Alice: dnaWithRef }, 'Alice', 'Alicia');
    assert.equal(renamed.ok, true);
    assert.equal(renamed.map.Alicia.preciseRef.url, 'igs-gen:ref1');

    const assets = {
        characterDna: { Alice: dnaWithRef },
        characterAliases: { Alice: ['小爱'] },
    };
    const spritePick = selectCharacterPreciseRefs(assets, ['小爱'], { kind: 'sprite', isOutfitChange: false });
    assert.equal(spritePick.length, 1);
    assert.equal(spritePick[0].characterKey, 'Alice');
    assert.equal(spritePick[0].preferSameOutfit, true);

    const outfitPick = selectCharacterPreciseRefs(assets, ['Alice'], { kind: 'sprite', isOutfitChange: true });
    assert.equal(outfitPick.length, 1);
    assert.equal(outfitPick[0].preferSameOutfit, false);

    const cgPick = selectCharacterPreciseRefs(assets, ['Alice'], { kind: 'cg' });
    assert.equal(cgPick.length, 0);
});

test('nai-v4-builder & prompt capture: builds director_reference_* for V4.5/V5 and omits base64 in capture', () => {
    const v45 = buildNaiV4Request({
        scene: '1girl, solo',
        preciseRefs: [{ base64: TINY_PNG_DATA_URL, type: 'outfit', strength: 3, fidelity: 0.75, preferSameOutfit: true }],
    }, { model: 'nai-diffusion-4-5-full' });
    assert.equal(v45.parameters.director_reference_images.length, 1);
    assert.equal(v45.parameters.director_reference_images[0].startsWith('data:'), false);
    assert.equal(v45.parameters.director_reference_descriptions[0].caption.base_caption, 'character');
    assert.deepEqual(v45.parameters.director_reference_strength_values, [1]);
    assert.deepEqual(v45.parameters.director_reference_secondary_strength_values, [0.25]);
    assert.deepEqual(v45.parameters.director_reference_information_extracted, [1]);

    const v5 = buildNaiV4Request({
        scene: '1girl, solo',
        preciseRefs: [{ base64: TINY_PNG_DATA_URL, type: 'character', strength: 2.5, fidelity: 0.3, preferSameOutfit: true }],
    }, { model: 'nai-diffusion-5-full' });
    assert.equal(v5.parameters.director_reference_descriptions[0].caption.base_caption, 'character&outfit');
    assert.deepEqual(v5.parameters.director_reference_strength_values, [2.5]);
    assert.deepEqual(v5.parameters.director_reference_secondary_strength_values, [0]);

    const v4 = buildNaiV4Request({
        scene: '1girl, solo',
        preciseRefs: [{ base64: TINY_PNG_DATA_URL, type: 'character', strength: 1, fidelity: 1 }],
    }, { model: 'nai-diffusion-4-full' });
    assert.equal(v4.parameters.director_reference_images, undefined);

    clearPromptCaptures();
    capturePrompt(v5, { endpointKind: '官网', transport: 'direct' });
    const [captured] = listPromptCaptures();
    assert.match(captured.body.parameters.director_reference_images[0], /^\[图片已省略/);
    clearPromptCaptures();
});

test('image-backend: auto-attaches enabled preciseRefs for sprite/cg and skips avatar/unrelated CG cast', async () => {
    const calls = [];
    const fakeNai = {
        generate: async (slot, settings) => {
            calls.push({ slot, settings });
            return { ok: true, dataUrl: TINY_PNG_DATA_URL, seed: 42 };
        },
    };
    const sceneAssets = {
        characterDna: {
            Alice: editCharacterPreciseRef({}, { url: 'igs-gen:alice-ref', enabled: true, type: 'character', strength: 1.5, forSprite: true, forCg: true }),
            Bob: editCharacterPreciseRef({}, { url: 'igs-gen:bob-ref', enabled: true, type: 'character', strength: 1, forSprite: true, forCg: true }),
        },
    };
    const backend = createImageBackend({
        nai: fakeNai,
        getBridge: () => ({
            imageApi: { mode: 'nai' },
            autoIllustration: { nai: { apiKey: 'test-key', model: 'nai-diffusion-5-full' } },
            sceneAssets,
        }),
        getSceneAssets: () => sceneAssets,
        readReferenceImage: async (url) => (url === 'igs-gen:alice-ref' ? TINY_PNG_DATA_URL : TINY_PNG_DATA_URL),
    });

    await backend.generate({ scene: '1girl, solo' }, { model: 'nai-diffusion-5-full' }, {
        imageKind: 'cg',
        promptKind: 'cg',
        characterMeta: { characters: [{ characterKey: 'Alice' }] },
        characterContext: [{ characterKey: 'Alice' }, { characterKey: 'Bob' }],
    });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].slot.preciseRefs.length, 1);
    assert.equal(calls[0].slot.preciseRefs[0].characterKey, 'Alice');

    await backend.generate({ scene: 'chibi avatar' }, { model: 'nai-diffusion-5-full' }, {
        imageKind: 'sprite',
        promptKind: 'avatar',
        preciseRefCharacters: ['Alice'],
    });
    assert.equal(calls.length, 2);
    assert.equal(calls[1].slot.preciseRefs, undefined);
});

test('secondaryLlmMessages & writeCharacterDna: supports vision image input and falls back to text when vision rejected', async () => {
    const msgs = secondaryLlmMessages({ system: 'sys', user: 'hello', images: [TINY_PNG_DATA_URL] });
    assert.equal(msgs.length, 2);
    assert.equal(Array.isArray(msgs[1].content), true);
    assert.equal(msgs[1].content[0].type, 'text');
    assert.equal(msgs[1].content[1].type, 'image_url');
    assert.equal(msgs[1].content[1].image_url.url, TINY_PNG_DATA_URL);

    const textOnly = secondaryLlmMessages({ system: 'sys', user: 'hello' });
    assert.equal(typeof textOnly[1].content, 'string');

    const llmCalls = [];
    const fakeLlm = {
        request: async (req) => {
            llmCalls.push(req);
            if (Array.isArray(req.images) && req.images.length) {
                const err = new Error('model does not support image_url');
                err.reason = 'vision-requires-openai';
                throw err;
            }
            return [
                'slotid: 1',
                'character: Alice',
                'outfit_name: 日常服',
                'outfit_description: white shirt, pleated skirt',
                'dna_full_body: 1girl, long silver hair, red eyes, slender, tall',
                'dna_half_body: 1girl, long silver hair, red eyes, slender',
                'dna_portrait: 1girl, long silver hair, red eyes',
                'personality: calm, gentle',
            ].join('\n');
        },
    };
    const savedRecords = [];
    const initialDna = editCharacterPreciseRef({}, { url: 'igs-gen:alice-ref', enabled: true, strength: 1.2 });
    const service = createAssetGenerationService({
        messageHost: {
            getChatId: () => 'chat-1',
            readCharacterLore: async () => ['Alice has long silver hair and red eyes.'],
            on: () => () => {},
        },
        llm: fakeLlm,
        nai: { describe: () => ({ mode: 'nai', via: 'nai', ready: { ok: true } }) },
        store: { restore: async () => {} },
        readReferenceImage: async () => TINY_PNG_DATA_URL,
        getSettings: () => ({
            imageApi: { mode: 'nai' },
            autoIllustration: { llm: { source: 'openai', endpoint: 'https://example.com/v1', model: 'text-only' } },
            sceneAssets: { characterDna: { Alice: initialDna } },
        }),
    });

    const result = await service.writeCharacterDna({
        name: 'Alice',
        dna: initialDna,
        useRefImage: true,
        refImageUrl: 'igs-gen:alice-ref',
        onSaveDna: async (nextDna) => {
            savedRecords.push(nextDna);
            return { ok: true, dna: nextDna };
        },
    });
    assert.equal(result.ok, true);
    assert.equal(result.usedVision, false);
    assert.equal(result.visionFallback, true);
    assert.equal(llmCalls.length, 2);
    assert.equal(llmCalls[0].images.length, 1);
    assert.equal(llmCalls[1].images, undefined);
    assert.equal(savedRecords.length, 1);
    assert.equal(savedRecords[0].views.half_body.subject, '1girl, long silver hair, red eyes, slender');
    assert.equal(savedRecords[0].preciseRef.url, 'igs-gen:alice-ref');
    assert.equal(savedRecords[0].preciseRef.strength, 1.2);
});

test('precise-ref upload: renders native file label input and imports large/empty-mime mobile image file', async () => {
    const html = renderCharacterDnaEditor('Alice', {}, { naiModel: 'nai-diffusion-5-full' });
    assert.match(html, /<label[^>]*igs-pref-upload-btn[^>]*><input type="file" accept="image\/\*"[^>]*data-precise-ref-file="Alice"/);
    assert.doesNotMatch(html, /class="[^"]*igs-settings-inline-action[^"]*"[^>]*data-action="char-write-dna:/);

    const importedCalls = [];
    const alerts = [];
    let persisted = 0;
    let rerendered = 0;
    class FakeFileReader {
        readAsDataURL() {
            queueMicrotask(() => {
                this.result = 'data:application/octet-stream;base64,' + 'A'.repeat(260);
                this.onload?.({ target: this });
            });
        }
    }
    const settingsState = {
        draft: { bridge: { sceneAssets: { characters: { Alice: { 默认: '' } }, characterDna: {} } } },
        asyncState: { assetScopeKey: '' },
    };
    const fakeFile = { name: 'ref.png', type: '', size: 1024 * 1024 };
    await importCharacterPreciseRefFile('Alice', fakeFile, {
        state: { activeSettings: settingsState },
        options: {
            global: { FileReader: FakeFileReader },
            generatedAssets: {
                importAssetImage: async (dataUrl, kind) => {
                    importedCalls.push({ dataUrl, kind });
                    return { ok: true, imageId: 'pref-1' };
                },
            },
        },
        dialogs: { alert: (msg) => alerts.push(msg) },
        persistSettingsDraft: () => { persisted += 1; return { ok: true }; },
        rerenderSettings: () => { rerendered += 1; return { ok: true }; },
    });
    assert.deepEqual(alerts, []);
    assert.equal(importedCalls.length, 1);
    assert.equal(importedCalls[0].kind, 'sprite');
    assert.ok(importedCalls[0].dataUrl.startsWith('data:image/png;base64,'));
    assert.equal(settingsState.draft.bridge.sceneAssets.characterDna.Alice.preciseRef.url, 'igs-gen:pref-1');
    assert.equal(settingsState.draft.bridge.sceneAssets.characterDna.Alice.preciseRef.enabled, true);
    assert.equal(persisted, 1);
    assert.equal(rerendered, 1);
});
