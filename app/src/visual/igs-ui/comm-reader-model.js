import { COMM_TAGS } from './comm-reader-lines.js';

// 通讯模式：把楼层的 log 行和原文里的标签整理成条目。
// 条目类型：card 消息 / photo 照片 / choices 回复选项（含留痕）/ busy 忙碌 / time 时间跨度 / narr 旁白 / cast 场景播报 / draft 草稿 / recall 撤回。
// 标签与正则来自 comm-reader-lines.js 的 COMM_TAGS（gap / busy / photo / draft / recall / scene）；回复选项用 [igs-comm-opt:文字]，不兼容旧写法。
// 剧情 1 小时约等 1 秒，卡在 1.5 到 8 秒之间。
export const COMM_WAIT_MIN_MS = 1500;
export const COMM_WAIT_MAX_MS = 8000;
const UNIT_HOURS = Object.freeze({ 秒: 1 / 3600, 分: 1 / 60, 小时: 1, 钟头: 1, 时: 1, 天: 24, 日: 24, 周: 168, 星期: 168, 礼拜: 168, 月: 720, 年: 8760 });

// 原文里的标签，带位置：[{ kind, a, b, pos }]，a / b 是按顺序的捕获组（photo：a 类型、b 描述；busy：a 原因、b 时长；其余 a 是文字）。
export function commTagsOf(source) {
    const text = String(source || '');
    const out = [];
    for (const kind of ['gap', 'busy', 'photo', 'draft', 'recall', 'scene']) {
        const def = COMM_TAGS[kind];
        for (const m of text.matchAll(new RegExp(def.re.source, 'g'))) {
            const [x, y] = kind === 'photo' ? [m[1] ? String(m[1]).trim() : '', String(m[2] || '').trim()] : [String(m[1] || '').trim(), String(m[2] || '').trim()];
            out.push({ kind, a: x, b: y, pos: m.index });
        }
    }
    return out.sort((p, q) => p.pos - q.pos);
}

// 「5小时后」「三天后」→ 剧情小时数；认不出返回 0。
export function commHoursOf(text) {
    const src = String(text || '');
    const digits = { 零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 半: 0.5 };
    const m = /(\d+(?:\.\d+)?|[零一二两三四五六七八九十半]+)\s*(个)?\s*(秒|分钟?|小时|钟头|时|天|日|周|星期|礼拜|月|年)/.exec(src);
    if (!m) return /半\s*(小时|个钟头)/.test(src) ? 0.5 : 0;
    let n = Number(m[1]);
    if (!Number.isFinite(n)) {
        const s = m[1];
        n = s === '十' ? 10 : s.length === 2 && s[0] === '十' ? 10 + digits[s[1]] : s.length === 2 && s[1] === '十' ? digits[s[0]] * 10 : digits[s[0]] ?? 0;
    }
    const unit = m[3] === '分钟' ? '分' : m[3];
    return n * (UNIT_HOURS[unit] || 0);
}

export function commWaitMsOf(text) {
    const hours = commHoursOf(text);
    if (!(hours > 0)) return COMM_WAIT_MIN_MS;
    return Math.round(Math.max(COMM_WAIT_MIN_MS, Math.min(COMM_WAIT_MAX_MS, hours * 1000)));
}

function norm(text) {
    return String(text || '').replace(/\s+/g, '').replace(/^[“”"'「」『』*]+|[“”"'「」『』*]+$/g, '');
}

// 楼层原文里的回复选项文字：只认 [igs-comm-opt:文字]。
export function commChoicesOf(source) {
    const out = [];
    for (const m of String(source || '').matchAll(new RegExp(COMM_TAGS.opt.re.source, 'g'))) {
        const text = String(m[1] || '').trim();
        if (text) out.push(text);
    }
    return out.slice(0, 6);
}

// 选项留痕：比对下一条用户楼层。对得上的高亮那一项，对不上的（用户自己打字）显示成单个「已选中」。
// next 为 undefined 表示这是最新一楼，选项还可以点；null 或空串表示用户还没回应。
function pickedOf(opts, next) {
    if (next == null || !String(next).trim()) return { picked: null, custom: '' };
    const target = norm(next);
    const at = opts.findIndex((o) => norm(o) === target);
    if (at >= 0) return { picked: at, custom: '' };
    return { picked: null, custom: String(next).trim() };
}

function tagItem(tag, ctx) {
    switch (tag.kind) {
        case 'gap': return { t: 'time', text: tag.a, waitMs: commWaitMsOf(tag.a) };
        case 'busy': return { t: 'busy', text: tag.b ? `${tag.a} · ${tag.b}` : tag.a };
        case 'recall': return { t: 'recall' };
        case 'draft': return ctx.thought === 'hide' ? null : { t: 'draft', text: tag.a };
        case 'photo': return { t: 'photo', cap: tag.b, kind: tag.a };
        case 'scene': return ctx.narration === 'scene' ? { t: 'cast', text: tag.a } : null;
        default: return null;
    }
}

function rowItem(row, ctx) {
    const text = String(row.text || '').trim();
    if (row.solo || !text) return null;
    if (row.kind === 'thought') {
        if (ctx.thought === 'hide') return null;
        return ctx.thought === 'raw' ? { t: 'narr', text, raw: true } : { t: 'draft', text };
    }
    if (row.kind === 'narr') {
        if (ctx.narration === 'scene') return { t: 'cast', text };
        return { t: 'narr', text, raw: ctx.narration === 'raw' };
    }
    return { t: 'card', text };
}

// rows：log 行；ctx：{ source（楼层原文）, next（下一条用户楼层原文，最新一楼不传）, narration, thought }。
// 返回按行号分组的条目：byRow[i] 是该行出现时一起出现的条目（行前的标签、该行本身）；回复选项放最后一行之后。
export function commPlanOf(rows, ctx = {}) {
    const list = Array.isArray(rows) ? rows : [];
    const byRow = list.map(() => []);
    if (!list.length) return byRow;
    const tags = commTagsOf(ctx.source);
    const opts = commChoicesOf(ctx.source);
    const text = String(ctx.source || '');
    // 行在原文里的位置：用行首几个字顺序往后找。
    let cursor = 0;
    const at = list.map((row) => {
        const head = String(row.text || '').trim().slice(0, 8);
        if (!head || row.solo) return cursor;
        const found = text.indexOf(head, cursor);
        if (found < 0) return cursor;
        cursor = found + head.length;
        return found;
    });
    const used = new Set();
    const selfNames = new Set((Array.isArray(ctx.userNames) ? ctx.userNames : []).map((x) => norm(x)).filter(Boolean));
    // 说话人换了（我方 / 对方 / 另一个对方）就隔开一点，我方的话用 me 卡。
    let lastWho = '';
    // 对方不止一个人时，每个人的第一张卡上方带名字，免得连成一块分不出谁在说。
    const others = new Set(list.filter((r) => r.kind === 'dialogue' && !(r.user || selfNames.has(norm(r.speaker)) || selfNames.has(norm(r.key)))).map((r) => String(r.key || r.speaker || '')).filter(Boolean));
    const multi = others.size > 1;
    list.forEach((row, i) => {
        tags.forEach((tag, k) => {
            if (used.has(k) || tag.pos >= at[i]) return;
            used.add(k);
            const item = tagItem(tag, ctx);
            if (item) byRow[i].push({ ...item, row: i });
        });
        // 选项行与残留的标签文字不当消息显示。
        const raw = String(row.text || '');
        if (/\[igs-comm-/i.test(raw)) return;
        const item = rowItem(row, ctx);
        if (!item) return;
        if (item.t === 'card') {
            const me = Boolean(row.user || selfNames.has(norm(row.speaker)) || selfNames.has(norm(row.key)));
            const who = me ? '[我方]' : String(row.key || row.speaker || '[对方]');
            if (lastWho && who !== lastWho) byRow[i].push({ t: 'mgap', row: i });
            if (multi && !me && who !== lastWho && row.speaker) byRow[i].push({ t: 'who', text: String(row.speaker), row: i });
            lastWho = who;
            byRow[i].push({ ...item, me, who, speaker: multi && !me && row.speaker ? String(row.speaker) : '', row: i });
        } else byRow[i].push({ ...item, row: i });
    });
    const last = list.length - 1;
    tags.forEach((tag, k) => {
        if (used.has(k)) return;
        const item = tagItem(tag, ctx);
        if (item) byRow[last].push({ ...item, row: last });
    });
    if (opts.length) {
        const pick = pickedOf(opts, ctx.next);
        const mine = pick.custom || (pick.picked != null ? opts[pick.picked] : '');
        // 用户已回应：先出我方的话，选项折叠成一行，点开才看当时有哪些。
        if (mine) byRow[last].push({ t: 'mgap', row: last }, { t: 'mine', text: mine, row: last });
        byRow[last].push({ t: 'choices', opts, ...pick, live: ctx.next === undefined, folded: !!mine, row: last });
    }
    return byRow;
}

// 给 log 行打上「本行前有时间跨度」，批次切分用。
export function markCommGapRows(rows, source) {
    const list = Array.isArray(rows) ? rows : [];
    commPlanOf(list, { source }).forEach((items, i) => { if (list[i]) list[i].gap = items.some((x) => x.t === 'time'); });
}

// 这一行是否和上一行同一个人连着说（中间没有时间跨度）。
export function commSameSpeaker(rows, i) {
    const r = rows[i];
    const p = rows[i - 1];
    return Boolean(r && p && r.key && r.key === p.key && !r.gap && !r.solo && !p.solo && r.kind !== 'narr' && p.kind !== 'narr');
}

// 照片频率：给提示词与出图决策用的档位 → 每轮大约几条消息配一张。
export const COMM_PHOTO_EVERY = Object.freeze({ off: 0, low: 12, normal: 7, high: 4 });

// 新楼开头承接上一楼（含用户发言）末尾的默认条数。
export const COMM_TAIL_LIMIT = 3;

// 从上一 AI 楼条目（byRow）与紧随其后的用户发言里截出最后 limit 条，用于无缝承接在下一楼开头：
// 省略回复选项与重复的 mine 卡、跳过无图照片；按说话人切换补齐 mgap / who，与本楼首张卡片说话人不同时末尾补 mgap。
export function commTailItems(prevByRow, userTexts = [], { limit = COMM_TAIL_LIMIT, nextByRow = null, photoOf = null } = {}) {
    const max = Math.max(0, Math.round(Number(limit) || 0));
    if (!max) return [];
    const pool = [];
    for (const row of Array.isArray(prevByRow) ? prevByRow : []) {
        for (const item of Array.isArray(row) ? row : []) {
            if (!item || item.t === 'choices' || item.t === 'mine' || item.t === 'mgap' || item.t === 'who') continue;
            if (item.t === 'photo') {
                const url = item.url || (typeof photoOf === 'function' ? photoOf(item) : '');
                if (!url) continue;
                pool.push({ ...item, url });
                continue;
            }
            pool.push(item);
        }
    }
    for (const raw of Array.isArray(userTexts) ? userTexts : []) {
        const text = String(raw || '').trim();
        if (text) pool.push({ t: 'card', me: true, who: '[我方]', speaker: '', text });
    }
    const picked = pool.slice(-max);
    if (!picked.length) return [];
    const out = [];
    let lastWho = '';
    for (const item of picked) {
        if (item.t === 'card') {
            const who = item.who || (item.me ? '[我方]' : '[对方]');
            if (lastWho && who !== lastWho) out.push({ t: 'mgap' });
            if (!item.me && item.speaker && who !== lastWho) out.push({ t: 'who', text: item.speaker });
            lastWho = who;
        }
        out.push(item);
    }
    if (out[out.length - 1].t === 'card' && Array.isArray(nextByRow)) {
        const flat = nextByRow.find((r) => Array.isArray(r) && r.length) || [];
        const first = flat[0] && flat[0].t === 'who' ? flat[1] : flat[0];
        if (first && first.t === 'card') {
            const nextWho = first.who || (first.me ? '[我方]' : '[对方]');
            if (lastWho && nextWho !== lastWho) out.push({ t: 'mgap' });
        }
    }
    return out;
}
