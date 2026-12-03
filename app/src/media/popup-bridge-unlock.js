// 弹窗外放隐藏模式：默认关。开启后阅读器没开时，数值反馈、数值提示、检定、生图结果不再丢弃，
// 改为发出 igs:popup 事件，由外部状态栏自己渲染。在设置搜索框输入暗号切换，状态只存本机 localStorage。
// 源码只留暗号的哈希，不留明文。
const STORAGE_KEY = 'igs.popupBridge';
const SHOWN_KEY = 'igs.popupBridgeShown';
export const POPUP_BRIDGE_TOGGLE_EVENT = 'igs:popup-bridge-toggled';
const CODE_HASH = 'abedc24c';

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
