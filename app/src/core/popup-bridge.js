// 弹窗外放：把原本只在阅读器里播的提示转成 igs:popup 事件。
// 只在隐藏模式开着、且阅读器没开时转发（阅读器开着时它自己播，避免重复）；开关关着一律不做事。
// 事件形状 { kind, ...payload, at }；kind：stats-fx（好感/成长/阶段）、stats-notice（数值系统提示列表）、
// check（检定结果）、notice（成长、战斗一行提示）、image（生图完成或失败）。
import { isPopupBridgeOn } from '../media/popup-bridge-unlock.js';

export const POPUP_EVENT = 'igs:popup';

export function createPopupBridge({ events, global, readerOpen = () => false, allowed = () => true }) {
    const handlers = new Set();
    const emit = (kind, payload) => {
        try {
            if (!isPopupBridgeOn(global) || readerOpen() || !allowed()) return false;
            const detail = JSON.parse(JSON.stringify({ kind, ...(payload && typeof payload === 'object' ? payload : { value: payload }), at: Date.now() }));
            for (const handler of [...handlers]) { try { handler(detail); } catch (error) { /* 订阅方出错不影响其它 */ } }
            try { events.emit(POPUP_EVENT, detail); } catch (error) { /* */ }
            try { if (global && typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') global.dispatchEvent(new global.CustomEvent(POPUP_EVENT, { detail })); } catch (error) { /* */ }
            return true;
        } catch (error) { return false; }
    };
    return {
        emit,
        subscribe(handler) {
            if (typeof handler !== 'function') return () => {};
            handlers.add(handler);
            return () => handlers.delete(handler);
        },
    };
}
