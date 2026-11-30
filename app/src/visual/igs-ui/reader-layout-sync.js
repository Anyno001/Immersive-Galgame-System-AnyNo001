// 纵向／线上聊天阅读层共用：推进文字、点按、滚动时不做强制同步布局，样式变量值没变就不写。

export function setStyleVar(node, name, value) {
    if (value) { if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value); }
    else if (node.style.getPropertyValue(name)) node.style.removeProperty(name);
}

// 行按纵向顺序排列：二分找最后一个顶边不超过视口中线的行，只量 log2(n) 行。
export function rowAtMiddle(scroll, rows) {
    const box = scroll.getBoundingClientRect();
    const mid = box.top + box.height / 2;
    let lo = 0, hi = rows.length - 1, hit = 0;
    while (lo <= hi) {
        const m = (lo + hi) >> 1;
        if (rows[m].getBoundingClientRect().top <= mid) { hit = m; lo = m + 1; }
        else hi = m - 1;
    }
    return rows[hit];
}

// 底部输入框高度写进 --igs-log-foot：有 ResizeObserver 时只在输入框尺寸变化时量，不随每次刷新读 offsetHeight。
const footWatch = new WeakMap();
export function watchDialogFoot(overlay, owner, targets) {
    const dialog = overlay.querySelector('#igs-dialog');
    const win = overlay.ownerDocument?.defaultView;
    const hasRO = typeof win?.ResizeObserver === 'function';
    const prev = footWatch.get(owner);
    if (hasRO && prev && prev.dialog === dialog) return;
    const measure = () => {
        const foot = dialog && dialog.isConnected && dialog.offsetHeight > 0 ? `${dialog.offsetHeight}px` : '';
        if (foot) for (const node of targets) setStyleVar(node, '--igs-log-foot', foot);
    };
    measure();
    if (prev) prev.observer.disconnect();
    if (!hasRO || !dialog) { footWatch.delete(owner); return; }
    const observer = new win.ResizeObserver(measure);
    observer.observe(dialog);
    footWatch.set(owner, { dialog, observer });
}

export function unwatchDialogFoot(owner) {
    const watch = owner && footWatch.get(owner);
    if (watch) { watch.observer.disconnect(); footWatch.delete(owner); }
}
