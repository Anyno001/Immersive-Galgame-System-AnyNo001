import fs from 'node:fs';
import path from 'node:path';

// 从官方 Artoriuz/ArtCNN GLSL（MIT）提取真实卷积权重，转为 IEEE-754 FP16 紧凑打包到 src/media/upscale/artcnn-weights.js。
// 用法：node scripts/extract-artcnn-weights.mjs /tmp/ArtCNN_C4F16.glsl /tmp/ArtCNN_C4F32.glsl /tmp/ArtCNN_C4F32_DS.glsl

const appRoot = path.resolve(import.meta.dirname, '..');
const outFile = path.join(appRoot, 'src', 'media', 'upscale', 'artcnn-weights.js');

const MODELS = [
    { id: 'c4f16', groups: 4, file: process.argv[2] || '/tmp/ArtCNN_C4F16.glsl' },
    { id: 'c4f32', groups: 8, file: process.argv[3] || '/tmp/ArtCNN_C4F32.glsl' },
    { id: 'c4f32-ds', groups: 8, file: process.argv[4] || '/tmp/ArtCNN_C4F32_DS.glsl' },
];

const f32View = new Float32Array(1);
const u32View = new Uint32Array(f32View.buffer);

function float32ToFloat16(val) {
    f32View[0] = val;
    const x = u32View[0];
    const sign = (x >>> 16) & 0x8000;
    let exp = ((x >>> 23) & 0xff) - 127;
    let mant = x & 0x7fffff;
    if (exp === 128) return sign | 0x7c00 | (mant ? 0x200 : 0);
    if (exp > 15) return sign | 0x7bff; // clamp finite max 65504
    if (exp >= -14) {
        const roundBit = (mant >> 12) & 1;
        let h = sign | ((exp + 15) << 10) | (mant >> 13);
        if (roundBit && ((mant & 0xfff) || (h & 1))) h += 1;
        return h;
    }
    if (exp < -24) return sign;
    mant |= 0x800000;
    const shift = -14 - exp;
    const roundBit = (mant >> (shift + 12)) & 1;
    let h = sign | (mant >> (shift + 13));
    if (roundBit && ((mant & ((1 << (shift + 12)) - 1)) || (h & 1))) h += 1;
    return h;
}

function parsePass(block, expectedInGroups, expectedOutGroups, isScalarIn) {
    const biases = Array.from({ length: expectedOutGroups }, () => null);
    for (const match of block.matchAll(/V4\s+result(\d+)\s*=\s*V4\(([^)]+)\);/g)) {
        const og = Number(match[1]);
        const vals = match[2].split(',').map((s) => Number(s.trim()));
        if (vals.length !== 4 || vals.some((v) => !Number.isFinite(v))) {
            throw new Error(`Invalid bias in result${og}`);
        }
        biases[og] = vals;
    }
    if (biases.some((b) => !b)) {
        throw new Error(`Missing bias: got ${biases.filter(Boolean).length}/${expectedOutGroups}`);
    }

    const elemPerTap = isScalarIn ? 4 : 16;
    const weights = Array.from({ length: expectedOutGroups }, () =>
        Array.from({ length: expectedInGroups }, () => Array.from({ length: 9 }, () => null)));

    const re = isScalarIn
        ? /result(\d+)\s*\+=\s*V4\(([^)]+)\)\s*\*\s*inp_(\d+)_(\d+)_(\d+);/g
        : /result(\d+)\s*\+=\s*M4\(([^)]+)\)\s*\*\s*inp_(\d+)_(\d+)_(\d+);/g;

    let hitCount = 0;
    for (const match of block.matchAll(re)) {
        const og = Number(match[1]);
        const vals = match[2].split(',').map((s) => Number(s.trim()));
        const ig = Number(match[3]);
        const dx = Number(match[4]);
        const dy = Number(match[5]);
        if (vals.length !== elemPerTap || vals.some((v) => !Number.isFinite(v))) {
            throw new Error(`Invalid weight vector at og=${og} ig=${ig} dx=${dx} dy=${dy}`);
        }
        const tap = dy * 3 + dx;
        if (weights[og][ig][tap] !== null) {
            throw new Error(`Duplicate tap at og=${og} ig=${ig} tap=${tap}`);
        }
        weights[og][ig][tap] = vals;
        hitCount += 1;
    }

    const expectedHits = expectedOutGroups * expectedInGroups * 9;
    if (hitCount !== expectedHits) {
        throw new Error(`Expected ${expectedHits} taps, parsed ${hitCount}`);
    }

    // 打包顺序：按 og (0..outGroups-1) 分组，每组 [bias(4), ig(0..inGroups-1) -> tap(0..8) -> elem(4 或 16)]
    // 这样每组正好对应 WebGL2 UBO 单次上传的一块连续 Float32Array！
    const flat = [];
    for (let og = 0; og < expectedOutGroups; og += 1) {
        flat.push(...biases[og]);
        for (let ig = 0; ig < expectedInGroups; ig += 1) {
            for (let tap = 0; tap < 9; tap += 1) {
                flat.push(...weights[og][ig][tap]);
            }
        }
    }
    return flat;
}

function extractModel({ id, groups, file }) {
    const src = fs.readFileSync(file, 'utf8');
    const blocks = src.split(/(?=^\/\/!DESC )/m).slice(1);
    if (blocks.length !== 8) {
        throw new Error(`${id}: expected 8 passes, got ${blocks.length}`);
    }
    const layers = [
        parsePass(blocks[0], 1, groups, true),       // conv0: 1 -> F (linear)
        parsePass(blocks[1], groups, groups, false), // conv1: F -> F (ReLU)
        parsePass(blocks[2], groups, groups, false), // conv2: F -> F (ReLU)
        parsePass(blocks[3], groups, groups, false), // conv3: F -> F (ReLU)
        parsePass(blocks[4], groups, groups, false), // conv4: F -> F (ReLU)
        parsePass(blocks[5], groups, groups, false), // conv5: F -> F (linear)
        parsePass(blocks[6], groups, 1, false),      // conv6: (conv0 + conv5) -> 4 (linear)
    ];
    const totalFloats = layers.reduce((sum, arr) => sum + arr.length, 0);
    const u16 = new Uint16Array(totalFloats);
    let offset = 0;
    for (const arr of layers) {
        for (let i = 0; i < arr.length; i += 1) {
            u16[offset++] = float32ToFloat16(arr[i]);
        }
    }
    const bytes = Buffer.from(u16.buffer, u16.byteOffset, u16.byteLength);
    console.log(`${id}: groups=${groups}, floats=${totalFloats}, fp16=${(bytes.length / 1024).toFixed(1)} KiB, b64=${(bytes.toString('base64').length / 1024).toFixed(1)} KiB`);
    return { id, groups, totalFloats, b64: bytes.toString('base64') };
}

const extracted = MODELS.map(extractModel);

const code = [
    '/*!',
    ' * ArtCNN C4F16 / C4F32 / C4F32_DS weights (FP16 packed)',
    ' * Source: https://github.com/Artoriuz/ArtCNN',
    ' * Copyright (c) 2024 Joao Chrisostomo, Kacper Michajlow',
    ' * Licensed under the MIT License (see src/vendor/ArtCNN.LICENSE.txt)',
    ' */',
    '// 由 app/scripts/extract-artcnn-weights.mjs 从官方 ArtCNN GLSL 提取生成；关闭超分时不解码、不占浮点内存。',
    '',
    'export const ARTCNN_MODELS = Object.freeze({',
    ...extracted.map((m) => `    ${JSON.stringify(m.id)}: Object.freeze({ id: ${JSON.stringify(m.id)}, groups: ${m.groups}, totalFloats: ${m.totalFloats}, fp16Base64: ${JSON.stringify(m.b64)} }),`),
    '});',
    '',
    'function decodeBase64Bytes(base64) {',
    '    if (typeof atob === \'function\') {',
    '        const bin = atob(base64);',
    '        const out = new Uint8Array(bin.length);',
    '        for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);',
    '        return out;',
    '    }',
    '    if (typeof Buffer === \'function\') return new Uint8Array(Buffer.from(base64, \'base64\'));',
    '    throw new Error(\'upscale-base64-unavailable\');',
    '}',
    '',
    'export function float16ToFloat32(h) {',
    '    const s = (h & 0x8000) ? -1 : 1;',
    '    const e = (h >>> 10) & 0x1f;',
    '    const m = h & 0x03ff;',
    '    if (e === 0) return m === 0 ? (s < 0 ? -0 : 0) : s * Math.pow(2, -14) * (m / 1024);',
    '    if (e === 31) return m ? NaN : s * Infinity;',
    '    return s * Math.pow(2, e - 15) * (1 + m / 1024);',
    '}',
    '',
    'const decodedCache = new Map();',
    '',
    'export function decodeArtCnnModel(modelId) {',
    '    const spec = ARTCNN_MODELS[modelId] || ARTCNN_MODELS.c4f32;',
    '    if (decodedCache.has(spec.id)) return decodedCache.get(spec.id);',
    '    const bytes = decodeBase64Bytes(spec.fp16Base64);',
    '    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);',
    '    const g = spec.groups;',
    '    const floats = new Float32Array(spec.totalFloats);',
    '    for (let i = 0; i < spec.totalFloats; i += 1) {',
    '        floats[i] = float16ToFloat32(view.getUint16(i * 2, true));',
    '    }',
    '    let cursor = 0;',
    '    const sliceGroups = (outGroups, stride) => {',
    '        const out = [];',
    '        for (let og = 0; og < outGroups; og += 1) {',
    '            out.push(floats.subarray(cursor, cursor + stride));',
    '            cursor += stride;',
    '        }',
    '        return out;',
    '    };',
    '    const conv0Stride = 4 + 9 * 4;',
    '    const hiddenStride = 4 + g * 9 * 16;',
    '    const conv0 = sliceGroups(g, conv0Stride);',
    '    const hidden = [];',
    '    for (let layer = 0; layer < 5; layer += 1) hidden.push(sliceGroups(g, hiddenStride));',
    '    const conv6 = sliceGroups(1, hiddenStride)[0];',
    '    const decoded = Object.freeze({ id: spec.id, groups: g, conv0, hidden, conv6 });',
    '    decodedCache.set(spec.id, decoded);',
    '    return decoded;',
    '}',
    '',
    'export function clearDecodedArtCnnModels() {',
    '    decodedCache.clear();',
    '}',
    '',
].join('\n');

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, code, 'utf8');
console.log(`Wrote ${outFile} (${(Buffer.byteLength(code) / 1024).toFixed(1)} KiB)`);
