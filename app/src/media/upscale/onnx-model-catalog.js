// ONNX 精绘超分模型目录、镜像地址拼接与 ONNX 图结构检测/修补（纯 JS，零外部依赖）。

export const ORT_VERSION = '1.31.1';

export const ORT_CDN_BASES = Object.freeze([
    `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`,
    `https://fastly.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`,
    `https://unpkg.com/onnxruntime-web@${ORT_VERSION}/dist/`,
]);

export const UPSCALE_MIRROR_OPTIONS = Object.freeze([
    Object.freeze(['auto', '自动（优先镜像，失败切官方）']),
    Object.freeze(['hf-mirror', '仅国内镜像（hf-mirror.com）']),
    Object.freeze(['huggingface', '仅官方源（huggingface.co）']),
]);

export const UPSCALE_TILE_OPTIONS = Object.freeze([
    Object.freeze(['auto', '自动（按显卡与模型自适应）']),
    Object.freeze(['192', '192 px（低显存 / 核显最稳）']),
    Object.freeze(['256', '256 px（主流独显 / Mac 均衡）']),
    Object.freeze(['384', '384 px（高显存独显提速）']),
]);

export const UPSCALE_OUTPUT_SCALE_OPTIONS = Object.freeze([
    Object.freeze(['2x', '2× 超采样（细腻省显存，推荐）']),
    Object.freeze(['native', '模型原生倍率（6B 为 4×）']),
]);

export const ONNX_MODELS = Object.freeze({
    'realcugan-pro-2x': Object.freeze({
        id: 'realcugan-pro-2x',
        engine: 'onnx',
        label: 'Real-CUGAN Pro 2× · 清晰锐利（AI 精绘 · 4.9MB）',
        shortLabel: 'Real-CUGAN Pro 2×',
        scale: 2,
        sizeBytes: 5167729,
        repo: 'Hoshino-Yumetsuki/Real-CUGAN-ONNX',
        file: 'weights_pro/pro-no-denoise-up2x.onnx',
        license: 'MIT',
        alpha: 1.0,
        defaultTile: 256,
        pad: 16,
    }),
    'realcugan-pro-2x-safe': Object.freeze({
        id: 'realcugan-pro-2x-safe',
        engine: 'onnx',
        label: 'Real-CUGAN Pro 2× 保守 · 忠实厚涂（AI 精绘 · 4.9MB）',
        shortLabel: 'Real-CUGAN 保守 2×',
        scale: 2,
        sizeBytes: 5167729,
        repo: 'Hoshino-Yumetsuki/Real-CUGAN-ONNX',
        file: 'weights_pro/pro-conservative-up2x.onnx',
        license: 'MIT',
        alpha: 1.0,
        defaultTile: 256,
        pad: 16,
    }),
    'realesrgan-anime-6b': Object.freeze({
        id: 'realesrgan-anime-6b',
        engine: 'onnx',
        label: 'RealESRGAN anime 6B · 极清精绘（AI 4× GAN · 8.6MB）',
        shortLabel: 'RealESRGAN anime 6B',
        scale: 4,
        sizeBytes: 9023048,
        repo: 'openpixels-app/browser-models',
        file: 'realesrgan_x4plus_anime_6b_w16.onnx',
        license: 'BSD-3-Clause',
        defaultTile: 192,
        pad: 16,
    }),
    'custom-onnx': Object.freeze({
        id: 'custom-onnx',
        engine: 'onnx',
        label: '自定义本地 ONNX 模型（需手动导入）',
        shortLabel: '自定义 ONNX',
        scale: 0,
        sizeBytes: 0,
        custom: true,
        defaultTile: 192,
        pad: 16,
    }),
});

export const ALL_UPSCALE_MODELS = Object.freeze([
    Object.freeze(['realesrgan-anime-6b', ONNX_MODELS['realesrgan-anime-6b'].label]),
    Object.freeze(['realcugan-pro-2x', ONNX_MODELS['realcugan-pro-2x'].label]),
    Object.freeze(['realcugan-pro-2x-safe', ONNX_MODELS['realcugan-pro-2x-safe'].label]),
    Object.freeze(['c4f32-ds', 'ArtCNN 清晰锐化（WebGL2 极速 · 零下载）']),
    Object.freeze(['c4f32', 'ArtCNN 标准高保真（WebGL2 极速 · 零下载）']),
    Object.freeze(['c4f16', 'ArtCNN 轻量极速（WebGL2 极速 · 零下载）']),
    Object.freeze(['custom-onnx', ONNX_MODELS['custom-onnx'].label]),
]);

export function isOnnxUpscaleModel(modelId) {
    return Object.prototype.hasOwnProperty.call(ONNX_MODELS, String(modelId || ''));
}

export function getOnnxModelSpec(modelId) {
    return ONNX_MODELS[String(modelId || '')] || null;
}

export function normalizeUpscaleModelId(value) {
    const id = String(value || '').trim();
    if (isOnnxUpscaleModel(id)) return id;
    if (['c4f32', 'c4f32-ds', 'c4f16'].includes(id)) return id;
    return 'realesrgan-anime-6b';
}

export function buildModelDownloadUrls(modelId, mirror = 'auto') {
    const spec = getOnnxModelSpec(modelId);
    if (!spec || spec.custom || !spec.repo || !spec.file) return [];
    const suffix = `/${spec.repo}/resolve/main/${spec.file}`;
    const mirrorUrl = `https://hf-mirror.com${suffix}`;
    const officialUrl = `https://huggingface.co${suffix}`;
    if (mirror === 'huggingface') return [officialUrl];
    if (mirror === 'hf-mirror') return [mirrorUrl];
    // auto：对国内网络默认先试 hf-mirror，连不上自动回退 huggingface 官方源。
    return [mirrorUrl, officialUrl];
}

// ---- 极简 Protobuf 解析器：检查 ONNX 输入/输出信息并原地修补同名 dim_param 冲突 ----
// 说明：部分 PyTorch 导出的超分模型（含 openpixels realesrgan_x4plus_anime_6b_w16.onnx）把输入和输出
// 的动态高宽都命名为 "height"/"width"，会导致 onnxruntime-web 内存复用规划器误判同尺寸并报错。
// 将输出里与输入重名的 dim_param 原地替换为等长 ASCII 名即可无拷贝彻底修复。
const ONNX_DTYPES = Object.freeze({ 1: 'float32', 2: 'uint8', 3: 'int8', 6: 'int32', 7: 'int64', 10: 'float16', 16: 'bfloat16' });

function readVarint(buf, pos) {
    let res = 0;
    let shift = 0;
    while (pos < buf.length) {
        const b = buf[pos++];
        res += (b & 0x7f) * (2 ** shift);
        if ((b & 0x80) === 0) break;
        shift += 7;
        if (shift > 49) break;
    }
    return [res, pos];
}

function iterProtoFields(buf, start, end, cb) {
    let pos = start;
    while (pos < end) {
        const [tag, p1] = readVarint(buf, pos);
        if (p1 <= pos || tag === 0) break;
        const field = tag >>> 3;
        const wire = tag & 7;
        pos = p1;
        if (wire === 0) {
            const [v, p2] = readVarint(buf, pos);
            cb(field, wire, pos, p2, v);
            pos = p2;
        } else if (wire === 1) {
            cb(field, wire, pos, pos + 8);
            pos += 8;
        } else if (wire === 2) {
            const [len, p2] = readVarint(buf, pos);
            if (len < 0 || p2 + len > end) break;
            cb(field, wire, p2, p2 + len);
            pos = p2 + len;
        } else if (wire === 5) {
            cb(field, wire, pos, pos + 4);
            pos += 4;
        } else {
            break;
        }
    }
}

function parseValueInfo(buf, start, end, dec) {
    let name = '';
    let elemType = '';
    const dims = [];
    const dimParamSpans = [];
    iterProtoFields(buf, start, end, (f, w, s, e) => {
        if (f === 1 && w === 2) name = dec.decode(buf.subarray(s, e));
        if (f === 2 && w === 2) {
            iterProtoFields(buf, s, e, (f2, w2, s2, e2) => {
                if (f2 !== 1 || w2 !== 2) return;
                iterProtoFields(buf, s2, e2, (f3, w3, s3, e3, v3) => {
                    if (f3 === 1 && w3 === 0) elemType = ONNX_DTYPES[v3] || String(v3);
                    if (f3 === 2 && w3 === 2) {
                        iterProtoFields(buf, s3, e3, (f4, w4, s4, e4) => {
                            if (f4 !== 1 || w4 !== 2) return;
                            let dimVal = null;
                            iterProtoFields(buf, s4, e4, (f5, w5, s5, e5, v5) => {
                                if (f5 === 1 && w5 === 0) dimVal = v5;
                                if (f5 === 2 && w5 === 2) {
                                    dimVal = dec.decode(buf.subarray(s5, e5));
                                    dimParamSpans.push({ start: s5, end: e5, name: dimVal });
                                }
                            });
                            dims.push(dimVal);
                        });
                    }
                });
            });
        }
    });
    return { name, elemType, dims, dimParamSpans };
}

export function inspectAndSanitizeOnnxBytes(rawBytes) {
    const buf = rawBytes instanceof Uint8Array
        ? new Uint8Array(rawBytes)
        : new Uint8Array(rawBytes.buffer || rawBytes);
    const dec = new TextDecoder();
    const enc = new TextEncoder();
    const initializers = new Set();
    const rawInputs = [];
    const outputs = [];
    let patched = 0;

    iterProtoFields(buf, 0, buf.length, (f, w, gs, ge) => {
        if (f !== 7 || w !== 2) return; // GraphProto
        iterProtoFields(buf, gs, ge, (gf, gw, s, e) => {
            if (gf === 5 && gw === 2) {
                iterProtoFields(buf, s, e, (tf, tw, ts, te) => {
                    if (tf === 8 && tw === 2) initializers.add(dec.decode(buf.subarray(ts, te)));
                });
            } else if (gf === 11 && gw === 2) {
                rawInputs.push(parseValueInfo(buf, s, e, dec));
            } else if (gf === 12 && gw === 2) {
                outputs.push(parseValueInfo(buf, s, e, dec));
            }
        });
    });

    const inputs = rawInputs.filter((v) => v.name && !initializers.has(v.name));
    const inputParamNames = new Set();
    for (const inp of inputs) {
        for (const span of inp.dimParamSpans) inputParamNames.add(span.name);
    }

    let seq = 0;
    for (const out of outputs) {
        for (const span of out.dimParamSpans) {
            if (inputParamNames.has(span.name) && span.name !== 'batch' && span.name.length >= 2) {
                const len = span.end - span.start;
                const replacement = (`o${++seq}${'_'.repeat(len)}`).slice(0, len);
                buf.set(enc.encode(replacement), span.start);
                patched += 1;
            }
        }
    }

    const imageInput = inputs.find((v) => v.dims.length === 4) || inputs[0] || null;
    const alphaInput = inputs.find((v) => v !== imageInput && v.dims.length === 0 && v.elemType === 'float32') || null;
    const imageOutput = outputs.find((v) => v.dims.length === 4) || outputs[0] || null;
    return {
        bytes: buf,
        patched,
        inputs: inputs.map(({ name, elemType, dims }) => ({ name, elemType, dims })),
        outputs: outputs.map(({ name, elemType, dims }) => ({ name, elemType, dims })),
        imageInputName: imageInput?.name || 'input',
        imageInputType: imageInput?.elemType || 'float32',
        imageInputDims: imageInput?.dims || [],
        alphaInputName: alphaInput?.name || '',
        imageOutputName: imageOutput?.name || 'output',
        imageOutputType: imageOutput?.elemType || 'float32',
    };
}
