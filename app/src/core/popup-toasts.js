// 弹窗外放的普通弹窗显示：把 igs:popup 事件换成酒馆 toastr 提示（点一下即可关闭，几秒后自动消失）。
// 是否发出由弹窗外放开关与「显示提示弹窗」共同决定，这里只负责换成文字。
import { statsNoticeLines } from '../scene/stats/stat-fx.js';

// 一个事件对应的提示行：[{ type: 'info' | 'success' | 'warning' | 'error', text }]
export function popupToastLines(event) {
    const out = [];
    if (!event || typeof event !== 'object') return out;
    if (event.kind === 'stats-fx' && event.fx) {
        for (const t of event.fx.toasts || []) out.push({ type: 'info', text: `${t.target} 好感 ${t.delta > 0 ? '+' : '−'}${Math.abs(t.delta)}` });
        for (const text of statsNoticeLines(event.fx)) out.push({ type: 'info', text });
    } else if (event.kind === 'check' && event.detail) {
        const d = event.detail;
        if (d.kind === 'contest') out.push({ type: 'info', text: `对抗：${d.verdict}` });
        else out.push({ type: d.success ? 'success' : 'warning', text: `${d.actor ? `${d.actor} · ` : ''}${d.attribute || '检定'}：${d.tier || d.outcome || ''}（${d.roll}/${d.target}）` });
    } else if (event.kind === 'notice' && event.text) {
        out.push({ type: event.level === 'warn' ? 'warning' : 'info', text: String(event.text) });
    } else if (event.kind === 'image' && event.ok === false) {
        out.push({ type: 'error', text: `生图失败${event.error ? `：${event.error}` : ''}` });
    }
    return out;
}

// 订阅弹窗外放并弹 toastr；返回取消订阅函数。
export function attachPopupToasts({ subscribe, global }) {
    return subscribe((event) => {
        const toastr = global && global.toastr;
        if (!toastr) return;
        for (const { type, text } of popupToastLines(event)) {
            if (typeof toastr[type] === 'function') toastr[type](text, 'IGS');
        }
    });
}
