import { COMM_TAGS } from './comm-reader-lines.js';
import { parseChoiceItems } from '../../choices/choice-parser.js';

// 通讯模式：把楼层的 log 行和原文里的标签整理成条目。
// 条目类型：card 消息 / photo 照片 / choices 回复选项（含留痕）/ busy 忙碌 / time 时间跨度 / narr 旁白 / cast 场景播报 / draft 草稿 / recall 撤回。
// 标签与正则来自 comm-reader-lines.js 的 COMM_TAGS（gap / busy / photo / draft / recall / scene）；回复选项沿用选项解析器的写法。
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

// 楼层原文里的回复选项文字（沿用选项解析器的写法）。
export function commChoicesOf(source) {
    const plain = String(source || '').replace(/\[igs-comm-[^\]]*\]/gi, '');
    return parseChoiceItems(plain).map((x) => x.text).slice(0, 6);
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

const CHOICE_LINE_RE = /^\s*(?:[（(]\d{1,2}[）)]|\d{1,2}[.、)]|[-*•]\s|(?:选项|选择)\s*\d{0,2}\s*[:：])/;

// rows：log 行；ctx：{ source（楼层原文）, next（下一条用户楼层原文，最新一楼不传）, narration, thought }。
// 返回按行号分组的条目：byRow[i] 是该行出现时一起出现的条目（行前的标签、该行本身）；回复选项放最后一行之后。
export function commPlanOf(rows, ctx = {}) {
    const list = Array.isArray(rows) ? rows : [];
    const byRow = list.map(() => []);
    if (!list.length) return byRow;
    const tags = commTagsOf(ctx.source);
    const opts = commChoicesOf(ctx.source);
    const optKeys = new Set(opts.map(norm));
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
    list.forEach((row, i) => {
        tags.forEach((tag, k) => {
            if (used.has(k) || tag.pos >= at[i]) return;
            used.add(k);
            const item = tagItem(tag, ctx);
            if (item) byRow[i].push({ ...item, row: i });
        });
        // 选项行与残留的标签文字不当消息显示。
        const raw = String(row.text || '');
        if (optKeys.has(norm(raw)) || CHOICE_LINE_RE.test(raw) && opts.length || /\[igs-comm-/i.test(raw)) return;
        const item = rowItem(row, ctx);
        if (item) byRow[i].push({ ...item, row: i });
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

// 照片频率：给提示词与出图决策用的档位 → 每轮大约几条消息配一张。
export const COMM_PHOTO_EVERY = Object.freeze({ off: 0, low: 12, normal: 7, high: 4 });
