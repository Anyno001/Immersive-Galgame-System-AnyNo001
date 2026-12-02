// 数值状态栏的图形件：花、水平好感花枝、五枚一排的小图标、铜钱、开关花苞。
// 全部是内联 SVG 字符串，实色、不描边；颜色由样式表里的变量决定，这里只给 class。
const f2 = (n) => +n.toFixed(2);
let uid = 0;

// 新增处的一枚四芒小光，配一粒更小的光点
export function halo(cx, cy, r) {
    const x = cx + r * 1.15;
    const y = cy - r * 1.15;
    const a = Math.max(2.2, r * 0.62);
    const b = a * 0.2;
    const d = `M${f2(x)} ${f2(y - a)}Q${f2(x + b)} ${f2(y - b)} ${f2(x + a)} ${f2(y)}Q${f2(x + b)} ${f2(y + b)} ${f2(x)} ${f2(y + a)}Q${f2(x - b)} ${f2(y + b)} ${f2(x - a)} ${f2(y)}Q${f2(x - b)} ${f2(y - b)} ${f2(x)} ${f2(y - a)}Z`;
    return `<g class="sb-glow"><path class="sb-glint" d="${d}"/><circle class="sb-glint" cx="${f2(x + a * 0.95)}" cy="${f2(y + a * 0.95)}" r="${f2(a * 0.2)}"/></g>`;
}

// 五瓣花：level 1 全开、0.5 半开（三瓣）、0 花苞
export function flower(x, y, level, cls, r) {
    if (level === 0) {
        return `<path class="sb-bud" d="M${x} ${f2(y - r * 0.95)} C${f2(x + r * 0.62)} ${f2(y - r * 0.2)} ${f2(x + r * 0.45)} ${f2(y + r * 0.55)} ${x} ${f2(y + r * 0.55)} C${f2(x - r * 0.45)} ${f2(y + r * 0.55)} ${f2(x - r * 0.62)} ${f2(y - r * 0.2)} ${x} ${f2(y - r * 0.95)}Z"/>`;
    }
    const full = level === 1;
    const n = full ? 5 : 3;
    const step = full ? 72 : 50;
    const base = full ? 0 : -50;
    const rr = full ? r : r * 0.9;
    let s = `<g class="sb-flower sb-bloom ${cls}">`;
    for (let i = 0; i < n; i += 1) {
        s += `<ellipse cx="${x}" cy="${f2(y - rr * 0.52)}" rx="${f2(rr * 0.5)}" ry="${f2(rr * 0.6)}" transform="rotate(${base + i * step} ${x} ${y})"/>`;
    }
    if (full) s += `<circle class="sb-core" cx="${x}" cy="${y}" r="${f2(rr * 0.3)}"/>`;
    return `${s}</g>`;
}

// 每 20 一档：满 20 全开，满 10 半开
export function levelOf(part) {
    return part >= 20 ? 1 : part >= 10 ? 0.5 : 0;
}

// 水平花枝：五个花位等距，花开在枝上；fresh 是本楼新开的花位（1 起算）。负值整朵反色（样式里的 is-neg）。
export function flatSprig(w, value, fresh, neg) {
    const h = 20;
    const y = 10;
    const x0 = 9;
    const x1 = w - 9;
    const gap = (x1 - x0) / 4;
    const a = Math.abs(value);
    let s = `<svg class="sb-fsprig ${neg ? 'is-neg' : ''}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">`
        + `<path class="sb-stem" d="M2 ${y} Q${f2(w / 2)} ${y + 1.2} ${w - 2} ${y}"/>`
        + `<ellipse class="sb-leaf" cx="3.6" cy="${y - 2.4}" rx="1.3" ry="2.8" transform="rotate(-58 3.6 ${y - 2.4})"/>`
        + `<ellipse class="sb-leaf" cx="${f2(w - 3.6)}" cy="${y - 2.4}" rx="1.3" ry="2.8" transform="rotate(58 ${f2(w - 3.6)} ${y - 2.4})"/>`;
    let glow = '';
    let body = '';
    for (let i = 0; i < 5; i += 1) {
        const x = f2(x0 + i * gap);
        const level = levelOf(Math.max(0, Math.min(20, a - i * 20)));
        const isNew = level === 1 && fresh.includes(i + 1);
        const r = isNew ? 7 : level ? 6 : 5.4;
        if (isNew) glow += halo(x, y, r);
        body += flower(x, level ? y : y + 0.6, level, isNew ? 'is-new' : '', r);
    }
    return `${s}${glow}${body}</svg>`;
}

// 收起态头像右下角的一朵小花
export function pin(value, isNew) {
    const a = Math.abs(value);
    const level = levelOf(a >= 20 ? 20 : a);
    return `<svg class="sb-pin ${value < 0 ? 'is-neg' : ''}" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">`
        + `${isNew ? halo(10, 10, 6) : ''}${flower(10, 10, level, isNew ? 'is-new' : '', 8)}</svg>`;
}

// 小图标的形状，统一 12×12 视框。信任＝钥匙，了解＝露珠，芥蒂＝弯刺，体力＝闪电，压力＝石头
const SHAPE = {
    信任: 'M5.4 .3 A3.3 3.3 0 1 1 5.39 .3Z M5.4 2.45 A1.15 1.15 0 1 0 5.41 2.45Z'
        + 'M4.35 6.7 H6.45 V10.8 Q6.45 11.7 5.6 11.7 H5.2 Q4.35 11.7 4.35 10.8Z M6.45 8.1 H9 Q9.5 8.1 9.5 8.6 V9.2 Q9.5 9.7 9 9.7 H6.45Z M6.45 10.2 H8.3 Q8.8 10.2 8.8 10.7 V10.9 Q8.8 11.4 8.3 11.4 H6.45Z',
    了解: 'M6 .8 C8 3.9 9.8 5.9 9.8 7.9 C9.8 10 8.1 11.4 6 11.4 C3.9 11.4 2.2 10 2.2 7.9 C2.2 5.9 4 3.9 6 .8Z',
    芥蒂: 'M2 11.2 C3 7.6 5.2 3.8 9.6 .9 C7.8 4.6 7.6 8.2 9 11.2Z',
    体力: 'M7.3 .5 L2.3 6.7 Q1.9 7.4 2.7 7.4 H5.3 L4.3 11 Q4.2 11.8 4.8 11.3 L9.7 5.2 Q10.1 4.6 9.3 4.6 H6.7 L7.9 1.1 Q8 .2 7.3 .5Z',
    压力: 'M1.6 8.2 C1.4 5.6 3.6 3.6 6.4 3.4 C9.2 3.2 10.8 5.2 10.5 7.6 C10.2 9.8 8.2 10.9 5.8 10.9 C3.4 10.9 1.8 10.1 1.6 8.2Z',
};

export const ICON_KINDS = Object.freeze(Object.keys(SHAPE));

// 一排五枚：每 20 一枚，满 10 半枚（从左裁一半）；本楼新增的那一枚带小光
export function iconRow(kind, value, fresh, bad) {
    let s = `<svg class="sb-row ${bad ? 'is-neg' : ''}" width="82" height="15.1" viewBox="0 0 70.4 13" aria-hidden="true">`;
    let glow = '';
    for (let i = 0; i < 5; i += 1) {
        const x = i * 14.6;
        const part = Math.max(0, Math.min(20, value - i * 20));
        const isNew = part >= 10 && fresh.includes(i + 1);
        const id = `sbr${++uid}`;
        s += `<path class="sb-i-off" d="${SHAPE[kind]}" transform="translate(${x} .5)"/>`;
        if (part >= 10) {
            const clip = part >= 20 ? '' : ` clip-path="url(#${id})"`;
            if (part < 20) s += `<clipPath id="${id}"><rect x="0" y="0" width="6" height="12"/></clipPath>`;
            s += `<g transform="translate(${x} .5)"><path class="sb-i-on ${isNew ? 'is-new' : ''}" d="${SHAPE[kind]}"${clip}/></g>`;
        }
        if (isNew) glow += halo(f2(x + 7.4), 4.4, 2.6);
    }
    return `${s}${glow}</svg>`;
}

// 铜钱：外圆内方，镂空
export const coin = () => '<svg class="sb-coin" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">'
    + '<path class="sb-i-on" fill-rule="evenodd" d="M6 .8 A5.2 5.2 0 1 1 5.99 .8Z M4.4 4.4 H7.6 V7.6 H4.4Z"/></svg>';

// 开关：收起时合拢的花苞，展开时绽开
export function toggle(open) {
    let s = `<button type="button" class="sb-toggle" data-sb-toggle aria-expanded="${open}" aria-label="${open ? '收起' : '展开'}">`
        + '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path class="sb-tg-stem" d="M10 19 C10 15 9 13 10 10"/>'
        + '<ellipse class="sb-tg-leaf" cx="12.6" cy="15.4" rx="1.5" ry="3" transform="rotate(52 12.6 15.4)"/>';
    for (let i = 0; i < 5; i += 1) {
        s += `<ellipse class="sb-tg-p" style="--o:${i * 72}deg;--c:${(i - 2) * 11}deg" cx="10" cy="5.6" rx="2.3" ry="3.4"/>`;
    }
    return `${s}<circle class="sb-tg-core" cx="10" cy="8.8" r="1.4"/></svg></button>`;
}
