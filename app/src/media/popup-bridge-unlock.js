// 弹窗外放隐藏模式：默认关。开启后阅读器没开时，数值反馈、数值提示、检定、生图结果不再丢弃，
// 改为发出 igs:popup 事件，由外部状态栏自己渲染。在设置搜索框输入暗号切换，状态只存本机 localStorage。
// 源码只留暗号的哈希，不留明文。
const STORAGE_KEY = 'igs.popupBridge';
const SHOWN_KEY = 'igs.popupBridgeShown';
export const STATUS_BAR_STYLE_KEY = 'igs.statusBar.style';
export const POPUP_BRIDGE_TOGGLE_EVENT = 'igs:popup-bridge-toggled';
const CODE_HASH = 'abedc24c';

export const STATUS_BAR_STYLE_IDS = Object.freeze(['floral', 'poster-ginza', 'poster-vogue', 'poster-jp', 'poster-literary', 'poster']);
export const STATUS_BAR_STYLE_OPTIONS = Object.freeze([
    ['floral', '素笺'],
    ['poster-ginza', '时尚刊'],
    ['poster-vogue', '潮流志'],
    ['poster-jp', '展馆海报'],
    ['poster-literary', '日系文艺'],
    ['poster', '中式剧照'],
]);
export const STATUS_BAR_STYLE_NOTES = Object.freeze({
    floral: '素笺装帧：超简约原版，小圆头像、微弧花枝与五枚图标排。',
    'poster-ginza': '时尚刊：暖灰卡纸、手绘大 G 压图角与斜杠导语，主色随当前 CG 实时取色切换；折叠为细长小海报。',
    'poster-vogue': '潮流志：紧字距特粗无衬线刊头与极简双锚点排版，折叠为细长小海报，强调色随 CG 实时取色切换。',
    'poster-jp': '展馆海报：雪白展馆纸面、展期斜杠数字、淡花影与右缘竖排英文，墨色随 CG 实时取色微调。',
    'poster-literary': '日系文艺：无边框满出血柔暗雾、纯汉字虚化柔影目录与右侧竖排明朝题字，点睛色随 CG 实时取色切换。',
    poster: '中式剧照：满版暗调剧照、竖排宋体题字与小印，印色随 CG 实时取色切换；折叠为电影票根小海报。',
});

export function normalizeStatusBarStyle(raw) {
    const id = String(raw || '').trim();
    return STATUS_BAR_STYLE_IDS.includes(id) ? id : 'floral';
}

export function getStatusBarStyle(globalObject) {
    try { return normalizeStatusBarStyle(storageOf(globalObject)?.getItem(STATUS_BAR_STYLE_KEY)); } catch { return 'floral'; }
}

export function setStatusBarStyle(next, globalObject) {
    const style = normalizeStatusBarStyle(next);
    try {
        const storage = storageOf(globalObject);
        if (style === 'floral') storage?.removeItem(STATUS_BAR_STYLE_KEY);
        else storage?.setItem(STATUS_BAR_STYLE_KEY, style);
    } catch { /* 存不了就只在本次生效 */ }
    try { (globalObject || globalThis).dispatchEvent?.(new (globalObject || globalThis).CustomEvent(POPUP_BRIDGE_TOGGLE_EVENT, { detail: { on: isPopupBridgeOn(globalObject), style } })); } catch { /* 没有事件接口就不通知 */ }
    return style;
}

function storageOf(globalObject) {
    try { return (globalObject || globalThis).localStorage || null; } catch { return null; }
}

function hashCode(text) {
    let h = 0x811c9dc5;
    for (const ch of String(text)) {
        h ^= ch.codePointAt(0);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
}

export function isPopupBridgeOn(globalObject) {
    try { return storageOf(globalObject)?.getItem(STORAGE_KEY) === '1'; } catch { return false; }
}

export function isPopupBridgeShown(globalObject) {
    try { return storageOf(globalObject)?.getItem(SHOWN_KEY) === '1'; } catch { return false; }
}

export function setPopupBridge(next, globalObject) {
    try {
        const storage = storageOf(globalObject);
        if (next) { storage?.setItem(STORAGE_KEY, '1'); storage?.setItem(SHOWN_KEY, '1'); }
        else storage?.removeItem(STORAGE_KEY);
    } catch { /* 存不了就只在本次生效 */ }
    try { (globalObject || globalThis).dispatchEvent?.(new (globalObject || globalThis).CustomEvent(POPUP_BRIDGE_TOGGLE_EVENT, { detail: { on: next } })); } catch { /* 没有事件接口就不通知 */ }
    return next;
}

// 输入恰好是暗号：开着则关闭（入口仍留着可再开），关着且入口可见则收起入口，否则开启；不是暗号返回 null。
export function tryTogglePopupBridge(query, globalObject) {
    if (hashCode(String(query || '').replace(/\s+/g, '')) !== CODE_HASH) return null;
    if (isPopupBridgeOn(globalObject)) return setPopupBridge(false, globalObject);
    if (isPopupBridgeShown(globalObject)) {
        try { storageOf(globalObject)?.removeItem(SHOWN_KEY); } catch { /* 忽略 */ }
        return false;
    }
    return setPopupBridge(true, globalObject);
}
