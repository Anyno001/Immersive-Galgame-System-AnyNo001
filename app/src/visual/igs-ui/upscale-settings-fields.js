import {
    ALL_UPSCALE_MODELS,
    UPSCALE_MIRROR_OPTIONS,
    UPSCALE_OUTPUT_SCALE_OPTIONS,
    UPSCALE_TILE_OPTIONS,
    getOnnxModelSpec,
    isOnnxUpscaleModel,
} from '../../media/upscale/onnx-model-catalog.js';
import { normalizeUpscaleSettings } from '../../media/upscale/upscale-settings.js';
import { featureRow } from './fx-settings-fields.js';
import { esc } from './reader-value-utils.js';
import { checkbox, field, selectInput } from './settings-fields.js';

export const UPSCALE_PATH_PREFIX = 'readerSettings.performance.upscale';

const MODEL_LABELS = Object.freeze(Object.fromEntries(ALL_UPSCALE_MODELS));

function formatBytes(bytes) {
    const n = Math.max(0, Number(bytes) || 0);
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatUpscaleStats(stats, modelId = 'realesrgan-anime-6b') {
    if (!stats || typeof stats !== 'object') return '引擎就绪（开启开关后按需初始化）。';
    if (stats.activeProgress?.message) return stats.activeProgress.message;
    const useOnnx = isOnnxUpscaleModel(modelId);
    const glCap = stats.capability || {};
    const gpuCap = stats.webgpu || null;
    const parts = [];

    if (useOnnx) {
        if (gpuCap && gpuCap.supported) {
            parts.push(gpuCap.isFallback ? 'WebGPU（软件回退，建议调小分块或选 ArtCNN）' : 'WebGPU 硬件加速可用');
        } else if (gpuCap && gpuCap.supported === false) {
            parts.push('未检测到 WebGPU（将退回 CPU 计算较慢，推荐新版 Chrome/Edge 或选 ArtCNN 极速档）');
        } else {
            parts.push('WebGPU 检测中');
        }
    } else if (glCap.supported === false) {
        parts.push(`当前浏览器不支持 WebGL2 浮点渲染（${glCap.reason || 'unavailable'}）`);
    } else {
        parts.push('WebGL2 可用');
    }

    const memCount = Number(stats.memory?.count) || 0;
    const diskCount = Number(stats.disk?.count) || 0;
    const diskBytes = Number(stats.disk?.bytes) || 0;
    const memBytes = Number(stats.memory?.bytes) || 0;
    if (diskCount > 0 || memCount > 0) {
        parts.push(`画面缓存：磁盘 ${diskCount} 张（${formatBytes(diskBytes)}）/ 内存 ${memCount} 张（${formatBytes(memBytes)}）`);
    } else {
        parts.push('画面缓存：0 张');
    }

    const models = Array.isArray(stats.downloadedModels) ? stats.downloadedModels : [];
    if (models.length) {
        const listText = models.map((m) => `${m.name || m.id} ${formatBytes(m.bytes)}`).join('、');
        parts.push(`本地模型：${listText}`);
    }

    if (stats.lastOutputSize && stats.lastElapsedMs > 0) {
        const backendLabel = stats.lastBackend ? ` · ${stats.lastBackend.toUpperCase()}` : '';
        parts.push(`最近：${stats.lastSourceSize} → ${stats.lastOutputSize}（${stats.lastElapsedMs}ms${backendLabel}）`);
    }
    if (stats.lastError) {
        parts.push(`最近提示：${stats.lastError}`);
    }
    return parts.join(' · ');
}

export function renderUpscaleRow(reader, more, stats = null, statusText = '') {
    const perf = reader && typeof reader === 'object' ? reader.performance : null;
    const s = normalizeUpscaleSettings(perf && perf.upscale);
    const P = UPSCALE_PATH_PREFIX;
    const useOnnx = isOnnxUpscaleModel(s.model);
    const spec = getOnnxModelSpec(s.model);
    const showOutputScale = useOnnx && (!spec || spec.scale > 2 || spec.custom);

    const onnxGrid = useOnnx
        ? '<div class="igs-source-filter-grid">'
            + (showOutputScale ? field(`${P}.outputScale`, '输出分辨率', selectInput(`${P}.outputScale`, s.outputScale, UPSCALE_OUTPUT_SCALE_OPTIONS)) : '')
            + field(`${P}.tileSize`, '显存分块', selectInput(`${P}.tileSize`, s.tileSize, UPSCALE_TILE_OPTIONS))
            + field(`${P}.mirror`, '模型下载源', selectInput(`${P}.mirror`, s.mirror, UPSCALE_MIRROR_OPTIONS))
            + '</div>'
        : '';

    const onnxActions = useOnnx
        ? '<button type="button" class="igs-settings-action" data-action="upscale-import-model">导入本地 .onnx 模型</button>'
            + '<button type="button" class="igs-settings-action" data-action="upscale-models-clear">清理已下载模型</button>'
        : '';

    const detail = '<div class="igs-source-filter-grid">'
        + field(`${P}.model`, '超分模型', selectInput(`${P}.model`, s.model, ALL_UPSCALE_MODELS))
        + '</div>'
        + onnxGrid
        + '<div class="igs-settings-row">'
        + checkbox(`${P}.cg`, s.cg, 'CG 超分（剧情 / 过场 / 图鉴大图）')
        + checkbox(`${P}.background`, s.background, '背景超分（场景背景）')
        + '</div>'
        + '<div class="igs-settings-row">'
        + checkbox(`${P}.autoAfterGenerate`, s.autoAfterGenerate, '生图完成后自动后台超分（翻到对应页秒出高清）')
        + '</div>'
        + '<div class="igs-settings-row">'
        + checkbox(`${P}.pcOnly`, s.pcOnly, '仅大屏启用（跳过手机与省电模式）')
        + '</div>'
        + '<div class="igs-settings-row">'
        + '<button type="button" class="igs-settings-action" data-action="upscale-cache-clear">清理超分缓存</button>'
        + onnxActions
        + '</div>'
        + `<div class="igs-source-filter-note" data-upscale-status>${esc(statusText || formatUpscaleStats(stats, s.model))}</div>`
        + '<div class="igs-source-filter-note">仅在本机生成高清 WebP 显示缓存，不改酒馆原图、不影响一致性重绘与原图下载；AI 模型首次启用自动下载并缓存在本机（也支持导入任意 .onnx 社区模型如 IllustrationJaNai / AnimeJaNai），已高于 1664px 或 150 万像素的高清图自动跳过。</div>';

    return featureRow(
        more,
        'upscale',
        `${P}.enabled`,
        s.enabled,
        '画面超分（AI / 2×）',
        '本地 WebGPU/WebGL2 显示增强，不改原图',
        detail,
    );
}

// 仪表盘与经典演出顶栏里的快捷入口（挂在「画质」下方），和「演出 › 画面」共用同一套配置路径。
export function renderUpscaleDashboardRow(reader) {
    const perf = reader && typeof reader === 'object' ? reader.performance : null;
    const s = normalizeUpscaleSettings(perf && perf.upscale);
    const P = UPSCALE_PATH_PREFIX;
    const targets = [s.cg ? 'CG' : '', s.background ? '背景' : ''].filter(Boolean).join(' / ') || '未勾选目标';
    const shortName = getOnnxModelSpec(s.model)?.shortLabel || MODEL_LABELS[s.model] || s.model;
    const brief = s.enabled
        ? `${shortName} · ${targets}${s.pcOnly ? ' · 仅大屏' : ''}`
        : '关闭（仅本地显示缓存，不改原图）';
    return '<div class="igs-perf-quality">'
        + `<div class="igs-settings-row">${checkbox(`${P}.enabled`, s.enabled, '画面超分（AI / 2×）')}<button type="button" class="igs-link-btn" data-page="perf-stage">模型与细项</button></div>`
        + `<div class="igs-source-filter-note">${esc(brief)}</div>`
        + '</div>';
}
