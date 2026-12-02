// 数值状态栏的画面：由好感快照、主角条目和本楼变化量生成 HTML 字符串（纯函数，不碰 DOM）。
import { coin, flatSprig, iconRow, pin, toggle } from './art.js';

const SECONDARY = ['信任', '了解', '芥蒂'];
const MAX_AUTO_ROWS = 4;

const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const minus = (n) => (n < 0 ? `−${Math.abs(n)}` : String(n));
const clamp = (n) => Math.max(-100, Math.min(100, Math.round(Number(n) || 0)));

// 地址进 style 属性前先转义，只放行常见的图片地址
function safeUrl(url) {
    const text = String(url || '').trim();
    if (!text || /^\s*javascript:/i.test(text)) return '';
    return text.replace(/["'()\\s<>]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`);
}

function avatar(name, url, size) {
    const base = `--ava:${size}px;width:${size}px;height:${size}px;`;
    const safe = safeUrl(url);
    if (safe) return `<span class="sb-ava" role="img" aria-label="${esc(name)}" style="${base}background-image:url('${safe}')"></span>`;
    return `<span class="sb-ava is-ph" role="img" aria-label="${esc(name)}" style="${base}"><span class="sb-glyph" aria-hidden="true">${esc(String(name).slice(0, 1))}</span></span>`;
}

function num(v, cls = '') {
    return `<span class="sb-num ${v < 0 ? 'is-neg' : ''} ${cls}">${minus(v)}</span>`;
}

// 本楼变化：极简数字。bad=true 表示这一项涨了是坏事（芥蒂）
function deltaMark(d, bad = false) {
    if (!d) return '';
    const good = bad ? d < 0 : d > 0;
    return `<span class="sb-delta ${good ? 'is-up' : 'is-down'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>`;
}

// 本楼新跨过的格（1 起算）；没跨格但数值上涨时标出最前沿那一格
export function newUnits(value, delta, unit = 20) {
    if (!delta) return [];
    const now = Math.abs(value);
    const was = Math.abs(value - delta);
    const from = Math.floor(was / unit);
    const to = Math.floor(now / unit);
    const out = [];
    for (let i = from + 1; i <= to; i += 1) out.push(i);
    if (!out.length && to > 0 && now > was) out.push(to);
    return out;
}

// 选出要显示的角色：本楼标签点到的角色优先；一个都没有时退回前几位
export function pickRows(rows, names) {
    const list = Array.isArray(rows) ? rows.filter((row) => row && row.name && row.dims) : [];
    const wanted = new Set([...(names || [])].map(String));
    const hit = list.filter((row) => wanted.has(row.name) || (row.aliases || []).some((alias) => wanted.has(alias)));
    return hit.length ? hit : list.slice(0, MAX_AUTO_ROWS);
}

function chip(row, delta) {
    const v = clamp(row.dims['好感']);
    const d = delta['好感'] || 0;
    return `<span class="sb-chip" role="img" aria-label="${esc(row.name)} 好感 ${minus(v)}">`
        + `<span class="sb-med">${avatar(row.name, row.avatar, 42)}${pin(v, Boolean(d))}</span>`
        + `<span class="sb-chip-num">${num(v)}</span></span>`;
}

function cell(label, numHtml, bodyHtml) {
    return `<span class="sb-cell"><span class="sb-cell-top"><span class="sb-label">${esc(label)}</span>${numHtml}</span>${bodyHtml}</span>`;
}

function block(row, delta, wide) {
    const v = clamp(row.dims['好感']);
    const neg = v < 0;
    const cells = SECONDARY.map((k) => {
        const val = Math.max(0, Math.min(100, Math.round(Number(row.dims[k]) || 0)));
        const d = delta[k] || 0;
        const bad = k === '芥蒂';
        return cell(k, `<span class="sb-cell-num">${num(val)}${deltaMark(d, bad)}</span>`, iconRow(k, val, newUnits(val, d), bad));
    }).join('');
    return `<div class="sb-char ${neg ? 'is-neg' : ''}">${avatar(row.name, row.avatar, 40)}`
        + `<div class="sb-head"><span class="sb-name">${esc(row.name)}</span><span class="sb-stage">${esc(row.stage || '')}</span></div>`
        + flatSprig(wide ? 168 : 140, v, newUnits(v, delta['好感'] || 0), neg)
        + `<span class="sb-val">${num(v)}${deltaMark(delta['好感'] || 0)}</span>`
        + `<div class="sb-cells">${cells}</div></div>`;
}

function heroBlock(hero) {
    const by = new Map((hero || []).map((item) => [item.label, item]));
    const stamina = by.get('体力');
    const stress = by.get('压力');
    const money = by.get('金钱');
    const cells = [];
    const pct = (item) => Math.max(0, Math.min(100, Math.round(Number(item.percent) || 0)));
    if (stamina) cells.push(cell('体力', `<span class="sb-cell-num">${num(pct(stamina))}</span>`, iconRow('体力', pct(stamina), [], false)));
    if (stress) cells.push(cell('压力', `<span class="sb-cell-num">${num(pct(stress), pct(stress) >= 75 ? 'is-warn' : '')}</span>`, iconRow('压力', pct(stress), [], false)));
    if (money) cells.push(cell('金钱', '', `<span class="sb-money">${coin()}<span class="sb-num">${esc(money.display)}</span></span>`));
    return cells.length ? `<div class="sb-cells sb-hero">${cells.join('')}</div>` : '';
}

// 整个状态栏的内层 HTML。model：{ rows, names, hero, deltas:{角色名:{维度:变化量}}, expanded, wide }
export function renderStatusBar(model) {
    const rows = pickRows(model.rows, model.names);
    if (!rows.length) return '';
    const deltas = model.deltas || {};
    if (!model.expanded) {
        return `<div class="sb-strip">${rows.map((row) => chip(row, deltas[row.name] || {})).join('')}${toggle(false)}</div>`;
    }
    return `<div class="sb-list">${rows.map((row) => block(row, deltas[row.name] || {}, model.wide)).join('')}</div>`
        + `${heroBlock(model.hero)}<div class="sb-foot">${toggle(true)}</div>`;
}
