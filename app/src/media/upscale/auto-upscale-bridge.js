import { normalizeUpscaleSettings } from './upscale-settings.js';

const PENDING_TTL_MS = 30 * 1000;
const MAX_PENDING = 16;

// 生图完成后以低优先级自动预超分新生成的 CG 与场景背景；
// 不改原图、不阻塞前台阅读器，玩家翻到对应页时可直接命中缓存秒出高清。
export function attachAutoUpscaleBridge({
    events,
    upscaler,
    mediaCache = null,
    getIllustrationUrl,
    resolveAssetUrl,
    getUpscaleSettings,
    getUpscaleContext = () => ({}),
    illustrationUpdatedEvent,
    assetUpdatedEvent,
    now = () => Date.now(),
} = {}) {
    if (!events || typeof events.on !== 'function' || !upscaler || typeof upscaler.request !== 'function') {
        return () => {};
    }

    let disposed = false;
    const pendingCgs = new Map();
    const pendingBgs = new Map();

    function trackPending(map, key) {
        const ts = now();
        for (const [k, exp] of map) {
            if (exp <= ts) map.delete(k);
        }
        if (map.size >= MAX_PENDING) {
            const oldest = map.keys().next().value;
            if (oldest !== undefined) map.delete(oldest);
        }
        map.set(key, ts + PENDING_TTL_MS);
    }

    function takePending(map, key) {
        const exp = map.get(key);
        if (exp === undefined) return false;
        map.delete(key);
        return exp > now();
    }

    function activeSettings(kind) {
        if (disposed) return null;
        const raw = typeof getUpscaleSettings === 'function' ? getUpscaleSettings() : null;
        const norm = normalizeUpscaleSettings(raw);
        if (!norm.enabled || !norm.autoAfterGenerate) return null;
        if (kind === 'cg' && !norm.cg) return null;
        if (kind === 'background' && !norm.background) return null;
        return norm;
    }

    function trigger(kind, source, assetUrl, settings) {
        if (disposed || !assetUrl) return;
        const context = typeof getUpscaleContext === 'function' ? (getUpscaleContext() || {}) : {};
        upscaler.request({
            kind,
            source,
            assetUrl,
            settings,
            context,
            priority: 'low',
        });
    }

    const offIllustration = illustrationUpdatedEvent
        ? events.on(illustrationUpdatedEvent, (payload) => {
            if (disposed || !payload || payload.chatId == null || payload.messageId == null || payload.slot == null) return;
            const slotKey = `${payload.chatId}|${payload.messageId}|${payload.swipeId ?? 0}|${payload.slot}`;
            const isFresh = payload.generated === true;
            if (!isFresh && !takePending(pendingCgs, slotKey)) return;
            const settings = activeSettings('cg');
            if (!settings) return;
            const url = typeof getIllustrationUrl === 'function' ? getIllustrationUrl(payload) : '';
            if (url) {
                pendingCgs.delete(slotKey);
                trigger('cg', `cg:${slotKey}`, url, settings);
            } else if (isFresh) {
                // 内存缓存尚未就绪时记住该槽位，等随后的 hydrate 通知到达再补超分。
                trackPending(pendingCgs, slotKey);
            }
        })
        : () => {};

    const offAsset = assetUpdatedEvent
        ? events.on(assetUpdatedEvent, (detail) => {
            if (disposed || !detail || !detail.imageId) return;
            const imageId = String(detail.imageId);
            const isFreshBg = detail.reason === 'generated' && detail.assetType === 'background';
            const isReadyBg = detail.reason === 'image-loaded' && takePending(pendingBgs, imageId);
            if (!isFreshBg && !isReadyBg) return;
            const settings = activeSettings('background');
            if (!settings) return;
            const ref = `igs-gen:${imageId}`;
            const immediate = typeof resolveAssetUrl === 'function' ? resolveAssetUrl(ref, { priority: 'low' }) : '';
            if (immediate) {
                pendingBgs.delete(imageId);
                trigger('background', ref, immediate, settings);
                return;
            }
            if (!isFreshBg) return;
            // 开启「压缩预览图」时 cache.remember 会异步编码，等待同键在途任务完成即可直接拿到一致的缓存地址。
            if (mediaCache && typeof mediaCache.load === 'function') {
                void Promise.resolve(mediaCache.load(`asset:${imageId}`, () => '', { persist: false, blob: true }))
                    .then((resolved) => {
                        if (disposed) return;
                        const currentSettings = activeSettings('background');
                        if (!currentSettings) return;
                        const finalUrl = resolved || (typeof mediaCache.peek === 'function' ? mediaCache.peek(`asset:${imageId}`) : '');
                        if (finalUrl) {
                            pendingBgs.delete(imageId);
                            trigger('background', ref, finalUrl, currentSettings);
                        } else {
                            trackPending(pendingBgs, imageId);
                        }
                    })
                    .catch(() => {
                        if (!disposed) trackPending(pendingBgs, imageId);
                    });
            } else {
                trackPending(pendingBgs, imageId);
            }
        })
        : () => {};

    return () => {
        disposed = true;
        pendingCgs.clear();
        pendingBgs.clear();
        offIllustration?.();
        offAsset?.();
    };
}
