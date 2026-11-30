import { normalizeAttributeRecord } from '../../combat/schema.js';
import { isBaseRecord, mergeAttributeRows } from './attribute-base-store.js';

const fail = reason => ({ ok: false, reason });
const conflict = () => fail('stats-attribute-conflict');
const stamp = row => JSON.stringify(row);
const baseOf = (rows, targets) => rows.filter(row => !targets.has(row.id)).map(stamp).sort();

// 属性表只是镜像：读取时跳过不合规的行，不因残段或外部改动整体失败；浮动行丢了由下次扫描补，底数行以 IGS 元数据为准。
export function readAttributeRows(snapshot) {
    if (!snapshot?.ok) return snapshot || fail('stats-attribute-read-failed');
    if (!Array.isArray(snapshot.attribute)) return fail('combat-attribute-table-missing');
    const rows = [], ids = new Set();
    for (const raw of snapshot.attribute) {
        const parsed = normalizeAttributeRecord(raw);
        if (!parsed.ok || ids.has(parsed.value.id)) continue;
        ids.add(parsed.value.id);
        rows.push(parsed.value);
    }
    return { ok: true, rows, layout: snapshot.layout };
}

export function createAttributeStore({ tables, base, journal, isCurrent, onConfirmed }) {
    let tail = Promise.resolve();
    const serial = task => {
        const run = tail.then(task, task);
        tail = run.catch(() => {});
        return run;
    };
    const current = options => isCurrent() && !options?.signal?.aborted && (!options?.shouldStart || options.shouldStart() === true);
    const stale = () => fail('request-stale');
    let reconcileQueued = false;

    const status = () => (isCurrent() ? { ok: true } : stale());

    // 把表里读到的属性行并入 IGS 底数；读不到元数据时退回只看表。
    function merge(snapshot) {
        if (!snapshot?.ok || !Array.isArray(snapshot.attribute)) return snapshot;
        const held = base.read();
        if (!held.ok && held.reason !== 'stats-attribute-base-unavailable') return held;
        return {
            ...snapshot,
            attribute: held.ok ? mergeAttributeRows(snapshot.attribute, held) : snapshot.attribute,
            diagnostics: (snapshot.diagnostics || []).filter(issue => issue.kind !== 'attribute'),
        };
    }

    function inspect() {
        tables.client.invalidate();
        const snapshot = tables.read();
        if (snapshot.layoutPending) return fail('igs-layout-unconfirmed');
        const view = readAttributeRows(merge(snapshot));
        if (view.ok) queueReconcile();
        return view;
    }

    async function mirror(rows, options) {
        if (!rows.length) return { ok: true, written: [], present: [], rejected: [], pending: [] };
        return tables.append('attribute', rows, {
            shouldStart: () => current(options), signal: options?.signal, retainOnFailure: false, recoverSegments: true,
            recoveryRecords: rows.map(record => ({ kind: 'attribute', record })),
        });
    }

    // 迁入必须先于第一次写入元数据：写入会把聊天标为“已迁移”，之后表里的旧底数行不再参与。
    // 旧版本地待确认标记里的底数记录一并带入，带入后清除标记；浮动行由下次扫描补。
    async function migrate() {
        const held = base.read();
        if (!held.ok) return held;
        if (held.migrated) return { ok: true };
        tables.client.invalidate();
        const snapshot = tables.read();
        if (!snapshot.ok || snapshot.layoutPending || !Array.isArray(snapshot.attribute)) return fail('combat-attribute-table-missing');
        const gathered = snapshot.attribute.map(raw => normalizeAttributeRecord(raw)).filter(parsed => parsed.ok && isBaseRecord(parsed.value))
            .map(parsed => parsed.value);
        const legacy = journal?.read();
        const intent = legacy?.ok ? legacy.intent : null;
        if (intent) gathered.push(...intent.records.filter(isBaseRecord));
        if (!gathered.length) return { ok: true, skipped: true };
        const saved = await base.put(gathered);
        if (!saved.ok) return saved;
        if (intent) journal.replace(intent, null);
        return { ok: true };
    }

    // 迁入旧数据，并把元数据里有、表里缺的底数行补回镜像表；补不上时返回 false，下次读取再试。
    async function reconcile() {
        if (!isCurrent() || !base.read().ok) return false;
        if (!(await migrate()).ok) return false;
        tables.client.invalidate();
        const snapshot = tables.read();
        const known = base.read();
        if (!snapshot.ok || snapshot.layoutPending || !Array.isArray(snapshot.attribute) || !known.ok) return false;
        const have = new Set(snapshot.attribute.map(raw => raw?.id));
        const result = await mirror(known.rows.filter(row => !have.has(row.id)));
        return result.ok === true;
    }
    function queueReconcile() {
        if (reconcileQueued || !base.writable()) return;
        reconcileQueued = true;
        serial(reconcile).then(settled => { if (!settled) reconcileQueued = false; }, () => { reconcileQueued = false; });
    }

    function recover(options) {
        return serial(async () => {
            if (!current(options)) return stale();
            await reconcile();
            return inspect();
        });
    }

    function append(input, options = {}) {
        return serial(async () => {
            if (!current(options)) return stale();
            const view = inspect();
            if (!view.ok) return view;
            const existing = new Map(view.rows.map(row => [row.id, row]));
            const records = [], present = [];
            for (const value of Array.isArray(input) ? input : [input]) {
                const parsed = normalizeAttributeRecord(value);
                if (!parsed.ok) return fail('combat-attribute-invalid');
                const row = parsed.value, previous = existing.get(row.id);
                if (previous) {
                    if (stamp(previous) !== stamp(row)) return conflict();
                    present.push(row.id);
                } else { records.push(row); existing.set(row.id, row); }
            }
            if (!records.length) return { ok: true, written: [], present, pending: [], rejected: [] };
            if (options.expectedRows && stamp(baseOf(options.expectedRows, new Set())) !== stamp(baseOf(view.rows, new Set()))) return conflict();
            if (!current(options)) return stale();
            const own = base.writable() ? records.filter(isBaseRecord) : [];
            const floor = records.filter(row => !own.includes(row));
            const written = [];
            if (own.length) {
                const moved = await migrate();
                const saved = moved.ok ? await base.put(own) : moved;
                if (!saved.ok) {
                    tables.client.invalidate();
                    return { ...saved, written: [], pending: [], rejected: [] };
                }
                written.push(...saved.written);
                tables.client.invalidate();
            }
            let result = { ok: true, written: [], present: [], rejected: [], pending: [] };
            if (floor.length) result = await mirror(floor, options);
            if (current(options) && (written.length || result.written?.length)) onConfirmed?.();
            if (own.length) serial(() => mirror(own)).then(done => { if (done.ok !== true) reconcileQueued = false; }, () => { reconcileQueued = false; });
            return { ...result, ok: result.ok === true, written: [...written, ...(result.written || [])], present: [...present, ...(result.present || [])] };
        });
    }

    return { status, merge, read() { const s = status(); return s.ok ? inspect() : s; }, append, recover };
}
