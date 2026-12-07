// 浏览器本地存储（localStorage）占用，按 IGS 的几类数据分组：存满时告诉用户空间被谁占了。
// 浏览器按 UTF-16 计，一个字符 2 字节；酒馆和各插件共用同一份额度（通常 5~10 MB）。
const OTHERS = '酒馆和其他插件';
const GROUPS = [
    ['素材预设', (key) => key === 'igs:scene-presets:v1'],
    ['IGS 设置', (key) => key === 'igs_bridge_config' || key.startsWith('igs-reader-settings-')],
    ['生图日志', (key) => key === 'igs_image_job_log'],
    ['IGS 其他', (key) => /^igs[-_:]/i.test(key)],
];

export function measureLocalStorage(storage) {
    const sizes = new Map(), keys = [];
    let total = 0;
    try {
        for (let i = 0; i < storage.length; i += 1) {
            const key = storage.key(i);
            if (key == null) continue;
            const size = (key.length + String(storage.getItem(key) || '').length) * 2;
            const group = GROUPS.find(([, test]) => test(key));
            const label = group ? group[0] : OTHERS;
            sizes.set(label, (sizes.get(label) || 0) + size);
            keys.push([key, size]);
            total += size;
        }
    } catch (error) { /* 读不了的部分不计 */ }
    return { total, groups: [...sizes].sort((a, b) => b[1] - a[1]), keys: keys.sort((a, b) => b[1] - a[1]) };
}

export function formatStorageSize(bytes) {
    return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// 「本机存储已用 4.8 MB：素材预设 3.1 MB、IGS 设置 1.2 MB、…」；读不到时返回空串。
// topKeys>0 时再附最大的几个键名，便于定位具体是哪项数据。
export function describeLocalStorageUsage(storage, { topKeys = 0 } = {}) {
    if (!storage || typeof storage.key !== 'function') return '';
    const { total, groups, keys } = measureLocalStorage(storage);
    if (!total) return '';
    const top = topKeys > 0 ? keys.slice(0, topKeys).map(([key, size]) => `${key} ${formatStorageSize(size)}`).join('、') : '';
    return `本机存储已用 ${formatStorageSize(total)}：${groups.map(([label, size]) => `${label} ${formatStorageSize(size)}`).join('、')}${top ? `（最大：${top}）` : ''}`;
}

export function describeMediaUsage(stats) {
    if (!stats?.cache) return '图片缓存状态暂不可用';
    const cache = stats.cache, lifecycle = stats.lifecycle || {};
    const mb = value => `${(Math.max(0, Number(value) || 0) / 1024 / 1024).toFixed(1)} MB`;
    const pending = (stats.records || []).reduce((sum, row) => sum + (row.dirty || 0), 0);
    const paused = (stats.records || []).some(row => row.retryPaused);
    const disk = cache.persistent ? `本地持久缓存 ${cache.diskCount} 张 / ${mb(cache.diskBytes)}（上限 ${mb(cache.diskBudget)}）`
        : cache.backend === 'memory-adapter' || cache.backend === 'custom' ? `临时缓存 ${cache.diskCount} 张 / ${mb(cache.diskBytes)}（关闭页面后清除）`
        : `本地持久缓存未启用${cache.backend === 'unavailable' ? '（当前浏览器不支持）' : '（仅使用内存缓存）'}`;
    const registry = cache.auxiliary || {}, auxiliary = registry.owners || [];
    const metadata = auxiliary.map(row => `${row.purpose} ${row.count || 0}${row.maxEntries ? `/${row.maxEntries}` : `（${row.activeScopes || 0}/${row.maxScopes} 组）`} / ${mb(row.estimatedBytes)}（上限 ${mb(row.maxBytes)}）${row.error ? '，加载失败' : ''}`).join('、');
    const rejected = registry.rejected ? `；超出容量上限 ${registry.rejected} 次` : '';
    const upscale = stats.upscale && ((stats.upscale.disk?.count || 0) > 0 || (stats.upscale.memory?.count || 0) > 0)
        ? `；画面超分缓存 磁盘 ${stats.upscale.disk?.count || 0} 张 / ${mb(stats.upscale.disk?.bytes)}（内存 ${stats.upscale.memory?.count || 0} 张 / ${mb(stats.upscale.memory?.bytes)}）`
        : '';
    return `内存图片缓存 ${cache.memoryCount} 张 / ${mb(cache.memoryBytes)}（上限 ${mb(cache.memoryBudget)}）；${disk}${upscale}；正在加载 ${cache.pending} 张；辅助缓存约 ${mb(registry.estimatedBytes)}（总上限 ${mb(registry.memoryBudget)}，${auxiliary.length} 项）${metadata ? `：${metadata}` : ''}${rejected}；待备份 ${pending} 条${paused ? '（正在自动恢复）' : ''}；待清理旧文件 ${lifecycle.pendingDeletes || 0} 个（仍在使用 ${lifecycle.protectedDeletes || 0}，清理失败 ${lifecycle.failedDeletes || 0}）`;
}
