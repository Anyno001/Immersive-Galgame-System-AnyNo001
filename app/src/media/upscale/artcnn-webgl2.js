import { ARTCNN_MODELS, clearDecodedArtCnnModels, decodeArtCnnModel } from './artcnn-weights.js';

export const UPSCALE_MODELS = Object.freeze([
    Object.freeze(['c4f32', 'ArtCNN 标准高保真 (C4F32)']),
    Object.freeze(['c4f32-ds', 'ArtCNN 清晰锐化 (C4F32-DS)']),
    Object.freeze(['c4f16', 'ArtCNN 极速轻量 (C4F16)']),
]);

export const DEFAULT_UPSCALE_MODEL = 'c4f32';

export function normalizeUpscaleModel(value) {
    const id = String(value || '').trim();
    return Object.prototype.hasOwnProperty.call(ARTCNN_MODELS, id) ? id : DEFAULT_UPSCALE_MODEL;
}

const VERT_SRC = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() {
    gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);
}
`;

// BT.709 full-range RGB -> YCbCrA
const RGB_TO_YCBCR_SRC = `#version 300 es
precision highp float;
uniform sampler2D u_src;
out vec4 fragColor;
void main() {
    vec4 rgba = texelFetch(u_src, ivec2(gl_FragCoord.xy), 0);
    float y = dot(rgba.rgb, vec3(0.2126, 0.7152, 0.0722));
    float cb = (rgba.b - y) / 1.8556;
    float cr = (rgba.r - y) / 1.5748;
    fragColor = vec4(y, cb, cr, rgba.a);
}
`;

const CONV0_SRC = `#version 300 es
precision highp float;
uniform sampler2D u_ycbcr;
uniform ivec2 u_size;
layout(std140) uniform Conv0Weights {
    vec4 u_bias;
    vec4 u_w[9];
};
out vec4 fragColor;
void main() {
    ivec2 px = ivec2(gl_FragCoord.xy);
    ivec2 lim = u_size - 1;
    vec4 acc = u_bias;
    int t = 0;
    for (int dy = -1; dy <= 1; dy++) {
        for (int dx = -1; dx <= 1; dx++) {
            float y = texelFetch(u_ycbcr, clamp(px + ivec2(dx, dy), ivec2(0), lim), 0).r;
            acc += u_w[t] * y;
            t++;
        }
    }
    fragColor = acc;
}
`;

function buildConvHiddenSource(groups) {
    const samplers = Array.from({ length: groups }, (_, i) => `uniform sampler2D u_in${i};`).join('\n');
    const blocks = Array.from({ length: groups }, (_, i) => `
    {
        int base = ${i * 9};
        for (int dy = -1; dy <= 1; dy++) {
            for (int dx = -1; dx <= 1; dx++) {
                vec4 v = texelFetch(u_in${i}, clamp(px + ivec2(dx, dy), ivec2(0), lim), 0);
                acc += u_w[base] * v;
                base++;
            }
        }
    }`).join('\n');
    return `#version 300 es
precision highp float;
${samplers}
uniform ivec2 u_size;
uniform int u_relu;
layout(std140) uniform ConvHiddenWeights {
    vec4 u_bias;
    mat4 u_w[${groups * 9}];
};
out vec4 fragColor;
void main() {
    ivec2 px = ivec2(gl_FragCoord.xy);
    ivec2 lim = u_size - 1;
    vec4 acc = u_bias;
${blocks}
    fragColor = u_relu != 0 ? max(acc, vec4(0.0)) : acc;
}
`;
}

const ADD_SRC = `#version 300 es
precision highp float;
uniform sampler2D u_a;
uniform sampler2D u_b;
out vec4 fragColor;
void main() {
    ivec2 px = ivec2(gl_FragCoord.xy);
    fragColor = texelFetch(u_a, px, 0) + texelFetch(u_b, px, 0);
}
`;

// Depth-To-Space 2x luma + Catmull-Rom 2x bicubic chroma + BT.709 YCbCr -> RGB.
// 输出到默认帧缓冲时垂直翻转一次 y，使 canvas.toBlob() 与源图朝向完全一致。
const FINAL_SRC = `#version 300 es
precision highp float;
uniform sampler2D u_conv6;
uniform sampler2D u_ycbcr;
uniform ivec2 u_srcSize;
out vec4 fragColor;

vec4 catmullWeights(float t) {
    float t2 = t * t;
    float t3 = t2 * t;
    return vec4(
        -0.5 * t3 + t2 - 0.5 * t,
         1.5 * t3 - 2.5 * t2 + 1.0,
        -1.5 * t3 + 2.0 * t2 + 0.5 * t,
         0.5 * t3 - 0.5 * t2
    );
}

vec3 sampleChromaAlpha(vec2 srcPos, ivec2 lim) {
    vec2 p = srcPos - 0.5;
    ivec2 base = ivec2(floor(p));
    vec2 f = p - vec2(base);
    vec4 wx = catmullWeights(f.x);
    vec4 wy = catmullWeights(f.y);
    vec3 sum = vec3(0.0);
    for (int j = -1; j <= 2; j++) {
        float wj = wy[j + 1];
        int sy = clamp(base.y + j, 0, lim.y);
        vec3 row = vec3(0.0);
        for (int i = -1; i <= 2; i++) {
            int sx = clamp(base.x + i, 0, lim.x);
            row += texelFetch(u_ycbcr, ivec2(sx, sy), 0).gba * wx[i + 1];
        }
        sum += row * wj;
    }
    return sum;
}

void main() {
    int ox = int(gl_FragCoord.x);
    int oy = (u_srcSize.y * 2 - 1) - int(gl_FragCoord.y);
    ivec2 lim = u_srcSize - 1;
    vec4 sub = texelFetch(u_conv6, clamp(ivec2(ox >> 1, oy >> 1), ivec2(0), lim), 0);
    float yRaw = (oy & 1) == 0 ? ((ox & 1) == 0 ? sub.x : sub.y) : ((ox & 1) == 0 ? sub.z : sub.w);
    float y = clamp(yRaw, 0.0, 1.0);
    vec2 srcPos = (vec2(float(ox), float(oy)) + 0.5) * 0.5;
    vec3 cba = sampleChromaAlpha(srcPos, lim);
    float cb = clamp(cba.x, -0.5, 0.5);
    float cr = clamp(cba.y, -0.5, 0.5);
    float r = clamp(y + 1.5748 * cr, 0.0, 1.0);
    float g = clamp(y - 0.1873242729 * cb - 0.4681242729 * cr, 0.0, 1.0);
    float b = clamp(y + 1.8556 * cb, 0.0, 1.0);
    fragColor = vec4(r, g, b, clamp(cba.z, 0.0, 1.0));
}
`;

function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('upscale-shader-create-failed');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(shader) || 'compile-error';
        gl.deleteShader(shader);
        throw new Error(`upscale-shader-compile-failed:${log.slice(0, 160)}`);
    }
    return shader;
}

function linkProgram(gl, vert, fragSource) {
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSource);
    const program = gl.createProgram();
    if (!program) {
        gl.deleteShader(frag);
        throw new Error('upscale-program-create-failed');
    }
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    gl.deleteShader(frag);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(program) || 'link-error';
        gl.deleteProgram(program);
        throw new Error(`upscale-program-link-failed:${log.slice(0, 160)}`);
    }
    return program;
}

function createEmptyTexture(gl, internalFormat, format, type, width, height) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, width, height, 0, format, type, null);
    return tex;
}

export function probeWebGl2Upscaler(globalObject = globalThis) {
    const doc = globalObject?.document;
    if (!doc || typeof doc.createElement !== 'function') {
        return { supported: false, backend: 'none', reason: 'no-document', maxTextureSize: 0 };
    }
    const canvas = doc.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    const gl = canvas.getContext?.('webgl2', {
        alpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false,
    });
    if (!gl) {
        return { supported: false, backend: 'none', reason: 'no-webgl2', maxTextureSize: 0 };
    }
    const hasFloat = Boolean(gl.getExtension('EXT_color_buffer_float'));
    const hasHalf = hasFloat || Boolean(gl.getExtension('EXT_color_buffer_half_float'));
    const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 0;
    const maxUbo = Number(gl.getParameter(gl.MAX_UNIFORM_BLOCK_SIZE)) || 0;
    try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* ignore */ }
    canvas.width = 1;
    canvas.height = 1;
    if (!hasHalf) {
        return { supported: false, backend: 'none', reason: 'no-float-render-target', maxTextureSize };
    }
    if (maxUbo && maxUbo < 4624) {
        return { supported: false, backend: 'none', reason: 'ubo-too-small', maxTextureSize };
    }
    return { supported: true, backend: 'webgl2', reason: 'ok', maxTextureSize };
}

export function createArtCnnWebGl2Engine(globalObject = globalThis, options = {}) {
    const idleReleaseMs = Number.isFinite(Number(options.idleReleaseMs)) ? Math.max(0, Number(options.idleReleaseMs)) : 10000;
    const setTimer = globalObject.setTimeout || setTimeout;
    const clearTimer = globalObject.clearTimeout || clearTimeout;

    let canvas = null;
    let gl = null;
    let programs = null;
    let vao = null;
    let fbo = null;
    let uboConv0 = null;
    let uboHidden4 = null;
    let uboHidden8 = null;
    let srcTexture = null;
    let floatInternalFormat = 0;
    let floatUploadType = 0;
    let maxTextureSize = 0;
    let pool = null;
    let idleTimer = null;
    let contextLost = false;
    let destroyed = false;

    function cancelIdleRelease() {
        if (idleTimer != null) {
            clearTimer(idleTimer);
            idleTimer = null;
        }
    }

    function releasePool() {
        cancelIdleRelease();
        if (!pool || !gl) { pool = null; return; }
        const list = [pool.ycbcr, pool.conv6, ...pool.init, ...pool.bankA, ...pool.bankB];
        for (const tex of list) {
            if (tex) gl.deleteTexture(tex);
        }
        pool = null;
    }

    function scheduleIdleRelease() {
        cancelIdleRelease();
        if (!idleReleaseMs || destroyed) return;
        idleTimer = setTimer(() => {
            idleTimer = null;
            releasePool();
        }, idleReleaseMs);
        idleTimer?.unref?.();
    }

    function teardownContext() {
        releasePool();
        if (gl) {
            if (srcTexture) gl.deleteTexture(srcTexture);
            if (uboConv0) gl.deleteBuffer(uboConv0);
            if (uboHidden4) gl.deleteBuffer(uboHidden4);
            if (uboHidden8) gl.deleteBuffer(uboHidden8);
            if (fbo) gl.deleteFramebuffer(fbo);
            if (vao) gl.deleteVertexArray(vao);
            if (programs) {
                for (const entry of Object.values(programs)) {
                    if (entry?.program) gl.deleteProgram(entry.program);
                }
            }
            try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* ignore */ }
        }
        if (canvas) {
            canvas.width = 1;
            canvas.height = 1;
        }
        canvas = null;
        gl = null;
        programs = null;
        vao = null;
        fbo = null;
        uboConv0 = null;
        uboHidden4 = null;
        uboHidden8 = null;
        srcTexture = null;
        contextLost = false;
    }

    function ensureContext() {
        if (destroyed) throw new Error('upscale-engine-destroyed');
        if (gl && !contextLost && !gl.isContextLost()) return gl;
        if (gl) teardownContext();
        const doc = globalObject?.document;
        if (!doc || typeof doc.createElement !== 'function') throw new Error('upscale-no-document');
        canvas = doc.createElement('canvas');
        canvas.width = 2;
        canvas.height = 2;
        canvas.addEventListener?.('webglcontextlost', (event) => {
            event?.preventDefault?.();
            contextLost = true;
        });
        gl = canvas.getContext('webgl2', {
            alpha: true,
            antialias: false,
            depth: false,
            stencil: false,
            preserveDrawingBuffer: false,
            powerPreference: 'high-performance',
        });
        if (!gl) throw new Error('upscale-no-webgl2');
        const hasFloat = Boolean(gl.getExtension('EXT_color_buffer_float'));
        const hasHalf = hasFloat || Boolean(gl.getExtension('EXT_color_buffer_half_float'));
        if (!hasHalf) {
            teardownContext();
            throw new Error('upscale-no-float-render-target');
        }
        maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096;
        // 优先 RGBA16F（省一半显存、带宽快一倍）；若驱动不支持则退回 RGBA32F。
        fbo = gl.createFramebuffer();
        const probeTex = createEmptyTexture(gl, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, 4, 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, probeTex, 0);
        const halfOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
        gl.deleteTexture(probeTex);
        if (halfOk) {
            floatInternalFormat = gl.RGBA16F;
            floatUploadType = gl.HALF_FLOAT;
        } else if (hasFloat) {
            floatInternalFormat = gl.RGBA32F;
            floatUploadType = gl.FLOAT;
        } else {
            teardownContext();
            throw new Error('upscale-fbo-incomplete');
        }

        const vert = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
        try {
            const pRgb = linkProgram(gl, vert, RGB_TO_YCBCR_SRC);
            const pConv0 = linkProgram(gl, vert, CONV0_SRC);
            const pHid4 = linkProgram(gl, vert, buildConvHiddenSource(4));
            const pHid8 = linkProgram(gl, vert, buildConvHiddenSource(8));
            const pAdd = linkProgram(gl, vert, ADD_SRC);
            const pFinal = linkProgram(gl, vert, FINAL_SRC);

            gl.uniformBlockBinding(pConv0, gl.getUniformBlockIndex(pConv0, 'Conv0Weights'), 0);
            gl.uniformBlockBinding(pHid4, gl.getUniformBlockIndex(pHid4, 'ConvHiddenWeights'), 0);
            gl.uniformBlockBinding(pHid8, gl.getUniformBlockIndex(pHid8, 'ConvHiddenWeights'), 0);

            const bindFixedSamplers = (prog, count) => {
                gl.useProgram(prog);
                for (let i = 0; i < count; i += 1) {
                    gl.uniform1i(gl.getUniformLocation(prog, `u_in${i}`), i);
                }
            };
            gl.useProgram(pRgb);
            gl.uniform1i(gl.getUniformLocation(pRgb, 'u_src'), 0);
            gl.useProgram(pConv0);
            gl.uniform1i(gl.getUniformLocation(pConv0, 'u_ycbcr'), 0);
            bindFixedSamplers(pHid4, 4);
            bindFixedSamplers(pHid8, 8);
            gl.useProgram(pAdd);
            gl.uniform1i(gl.getUniformLocation(pAdd, 'u_a'), 0);
            gl.uniform1i(gl.getUniformLocation(pAdd, 'u_b'), 1);
            gl.useProgram(pFinal);
            gl.uniform1i(gl.getUniformLocation(pFinal, 'u_conv6'), 0);
            gl.uniform1i(gl.getUniformLocation(pFinal, 'u_ycbcr'), 1);

            programs = {
                rgb: { program: pRgb },
                conv0: { program: pConv0, uSize: gl.getUniformLocation(pConv0, 'u_size') },
                hid4: { program: pHid4, uSize: gl.getUniformLocation(pHid4, 'u_size'), uRelu: gl.getUniformLocation(pHid4, 'u_relu') },
                hid8: { program: pHid8, uSize: gl.getUniformLocation(pHid8, 'u_size'), uRelu: gl.getUniformLocation(pHid8, 'u_relu') },
                add: { program: pAdd },
                final: { program: pFinal, uSrcSize: gl.getUniformLocation(pFinal, 'u_srcSize') },
            };
        } finally {
            gl.deleteShader(vert);
        }

        vao = gl.createVertexArray();
        const allocUbo = (floats) => {
            const buf = gl.createBuffer();
            gl.bindBuffer(gl.UNIFORM_BUFFER, buf);
            gl.bufferData(gl.UNIFORM_BUFFER, floats * 4, gl.DYNAMIC_DRAW);
            return buf;
        };
        uboConv0 = allocUbo(40);
        uboHidden4 = allocUbo(580);
        uboHidden8 = allocUbo(1156);

        srcTexture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, srcTexture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        return gl;
    }

    function ensurePool(width, height, groups) {
        if (pool && pool.width === width && pool.height === height && pool.groups === groups) {
            return pool;
        }
        releasePool();
        const alloc = () => createEmptyTexture(gl, floatInternalFormat, gl.RGBA, floatUploadType, width, height);
        const makeBank = () => Array.from({ length: groups }, alloc);
        pool = {
            width,
            height,
            groups,
            ycbcr: alloc(),
            conv6: alloc(),
            init: makeBank(),
            bankA: makeBank(),
            bankB: makeBank(),
        };
        return pool;
    }

    function drawTo(targetTex, width, height) {
        if (targetTex) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, targetTex, 0);
        } else {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        }
        gl.viewport(0, 0, width, height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    async function upscaleImageToBlob(image, { model = DEFAULT_UPSCALE_MODEL, quality = 0.92, signal } = {}) {
        if (signal?.aborted) throw new Error('upscale-aborted');
        const width = image?.naturalWidth || image?.width || 0;
        const height = image?.naturalHeight || image?.height || 0;
        if (!(width > 0) || !(height > 0)) throw new Error('upscale-invalid-dimensions');

        cancelIdleRelease();
        const ctx = ensureContext();
        const outW = width * 2;
        const outH = height * 2;
        if (outW > maxTextureSize || outH > maxTextureSize) {
            throw new Error('upscale-exceeds-max-texture');
        }

        const weights = decodeArtCnnModel(normalizeUpscaleModel(model));
        const g = weights.groups;
        const p = ensurePool(width, height, g);
        if (canvas.width !== outW || canvas.height !== outH) {
            canvas.width = outW;
            canvas.height = outH;
        }

        const startedAt = Date.now();
        ctx.bindVertexArray(vao);
        ctx.pixelStorei(ctx.UNPACK_FLIP_Y_WEBGL, false);
        ctx.activeTexture(ctx.TEXTURE0);
        ctx.bindTexture(ctx.TEXTURE_2D, srcTexture);
        ctx.texImage2D(ctx.TEXTURE_2D, 0, ctx.RGBA, ctx.RGBA, ctx.UNSIGNED_BYTE, image);

        // Pass 0: RGB -> YCbCrA
        ctx.useProgram(programs.rgb.program);
        drawTo(p.ycbcr, width, height);

        // Pass 1: Conv0 (1 -> F, linear) -> pool.init
        ctx.useProgram(programs.conv0.program);
        ctx.uniform2i(programs.conv0.uSize, width, height);
        ctx.activeTexture(ctx.TEXTURE0);
        ctx.bindTexture(ctx.TEXTURE_2D, p.ycbcr);
        ctx.bindBufferBase(ctx.UNIFORM_BUFFER, 0, uboConv0);
        for (let og = 0; og < g; og += 1) {
            ctx.bufferSubData(ctx.UNIFORM_BUFFER, 0, weights.conv0[og]);
            drawTo(p.init[og], width, height);
        }

        // Passes 2..6: Conv1..4 (ReLU) + Conv5 (linear)
        const hid = g === 4 ? programs.hid4 : programs.hid8;
        const ubo = g === 4 ? uboHidden4 : uboHidden8;
        ctx.useProgram(hid.program);
        ctx.uniform2i(hid.uSize, width, height);
        ctx.bindBufferBase(ctx.UNIFORM_BUFFER, 0, ubo);

        let srcBank = p.init;
        let dstBank = p.bankA;
        for (let layer = 0; layer < 5; layer += 1) {
            ctx.uniform1i(hid.uRelu, layer < 4 ? 1 : 0);
            for (let ig = 0; ig < g; ig += 1) {
                ctx.activeTexture(ctx.TEXTURE0 + ig);
                ctx.bindTexture(ctx.TEXTURE_2D, srcBank[ig]);
            }
            const layerWeights = weights.hidden[layer];
            for (let og = 0; og < g; og += 1) {
                ctx.bufferSubData(ctx.UNIFORM_BUFFER, 0, layerWeights[og]);
                drawTo(dstBank[og], width, height);
            }
            srcBank = dstBank;
            dstBank = dstBank === p.bankA ? p.bankB : p.bankA;
        }
        // 现在 srcBank 保存 conv5，dstBank 空闲可存放长残差 (conv0 + conv5)
        ctx.useProgram(programs.add.program);
        for (let i = 0; i < g; i += 1) {
            ctx.activeTexture(ctx.TEXTURE0);
            ctx.bindTexture(ctx.TEXTURE_2D, p.init[i]);
            ctx.activeTexture(ctx.TEXTURE1);
            ctx.bindTexture(ctx.TEXTURE_2D, srcBank[i]);
            drawTo(dstBank[i], width, height);
        }

        // Pass 7: Conv6 (F -> 4, linear) -> pool.conv6
        ctx.useProgram(hid.program);
        ctx.uniform2i(hid.uSize, width, height);
        ctx.uniform1i(hid.uRelu, 0);
        ctx.bindBufferBase(ctx.UNIFORM_BUFFER, 0, ubo);
        for (let ig = 0; ig < g; ig += 1) {
            ctx.activeTexture(ctx.TEXTURE0 + ig);
            ctx.bindTexture(ctx.TEXTURE_2D, dstBank[ig]);
        }
        ctx.bufferSubData(ctx.UNIFORM_BUFFER, 0, weights.conv6);
        drawTo(p.conv6, width, height);

        // Pass 8: Depth-To-Space + Bicubic Chroma + YCbCr -> RGB -> default canvas
        ctx.useProgram(programs.final.program);
        ctx.uniform2i(programs.final.uSrcSize, width, height);
        ctx.activeTexture(ctx.TEXTURE0);
        ctx.bindTexture(ctx.TEXTURE_2D, p.conv6);
        ctx.activeTexture(ctx.TEXTURE1);
        ctx.bindTexture(ctx.TEXTURE_2D, p.ycbcr);
        drawTo(null, outW, outH);

        // 解绑输入纹理，避免驱动警告
        for (let i = 0; i < g; i += 1) {
            ctx.activeTexture(ctx.TEXTURE0 + i);
            ctx.bindTexture(ctx.TEXTURE_2D, null);
        }
        ctx.bindFramebuffer(ctx.FRAMEBUFFER, null);
        ctx.bindVertexArray(null);

        if (ctx.isContextLost()) {
            teardownContext();
            throw new Error('upscale-context-lost');
        }
        if (signal?.aborted) {
            scheduleIdleRelease();
            throw new Error('upscale-aborted');
        }

        const encode = (mime, q) => new Promise((resolve) => {
            if (typeof canvas.toBlob !== 'function') { resolve(null); return; }
            try { canvas.toBlob((blob) => resolve(blob || null), mime, q); }
            catch { resolve(null); }
        });
        let blob = await encode('image/webp', quality);
        if (!blob || blob.type !== 'image/webp') {
            blob = await encode('image/png');
        }
        scheduleIdleRelease();
        if (signal?.aborted) throw new Error('upscale-aborted');
        if (!blob) throw new Error('upscale-encode-failed');
        return {
            blob,
            width: outW,
            height: outH,
            sourceWidth: width,
            sourceHeight: height,
            model: weights.id,
            elapsedMs: Date.now() - startedAt,
        };
    }

    return {
        upscaleImageToBlob,
        releasePool,
        destroy() {
            destroyed = true;
            teardownContext();
            clearDecodedArtCnnModels();
        },
    };
}
