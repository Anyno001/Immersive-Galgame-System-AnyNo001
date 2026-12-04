import { getSillyTavernContext } from './tavern-helper-adapter.js';
import { newPointsId, POINTS_FLOOR_KEY, pointFloors, pointsFloorId, pointsSwipe } from '../scene/points/points-policy.js';

const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);

export function createPointsFloorRecord(host = globalThis) {
    function planFloor(chat, floors, messageId, assigned) {
        const floor = messageId === undefined ? floors.at(-1) : floors.find(f => f.messageId === messageId);
        const message = floor && chat[floor.messageId];
        if (!message) return { ok: false, reason: 'points-floor-missing' };
        const swipeId = pointsSwipe(message);
        const targets = [message, ...(Array.isArray(message.swipe_info) ? message.swipe_info.filter(object) : [])];
        const values = targets.map(t => t.extra?.[POINTS_FLOOR_KEY]).filter(v => v !== undefined && v !== null && v !== '');
        if (values.length && !pointsFloorId(message)) return { ok: false, reason: 'points-floor-conflict' };
        const floorId = pointsFloorId(message) || newPointsId();
        if (floors.some(f => f.messageId !== floor.messageId && f.floorId === floorId) || assigned.has(floorId)) {
            return { ok: false, reason: 'points-floor-conflict' };
        }
        assigned.add(floorId);
        const anchor = { floorId, swipeId };
        const dirty = !targets.every(t => t.extra?.[POINTS_FLOOR_KEY] === floorId);
        return { ok: true, message, swipeId, floorId, targets, anchor, dirty };
    }

    async function ensureMany(messageIds) {
        const ctx = getSillyTavernContext(host);
        const chat = ctx?.chat;
        const floors = pointFloors(chat);
        const ids = Array.isArray(messageIds) ? [...new Set(messageIds)] : [messageIds];
        if (!ids.length) return { ok: true, anchors: [] };
        const plans = [];
        const assigned = new Set();
        for (const messageId of ids) {
            const plan = planFloor(chat, floors, messageId, assigned);
            if (!plan.ok) return plan;
            plans.push(plan);
        }
        const dirtyPlans = plans.filter(p => p.dirty);
        if (!dirtyPlans.length) return { ok: true, anchors: plans.map(p => p.anchor) };
        if (typeof ctx.saveChat !== 'function') return { ok: false, reason: 'points-floor-unsupported' };
        const backups = [];
        for (const plan of dirtyPlans) {
            for (const target of plan.targets) {
                backups.push({ target, floorId: plan.floorId, had: Object.hasOwn(target, 'extra'), extra: target.extra });
                target.extra = { ...(object(target.extra) ? target.extra : {}), [POINTS_FLOOR_KEY]: plan.floorId };
            }
        }
        try {
            if (await ctx.saveChat() === false) throw new Error('save-failed');
        } catch {
            for (const b of backups) {
                if (b.target.extra?.[POINTS_FLOOR_KEY] !== b.floorId) continue;
                if (b.had) b.target.extra = b.extra; else delete b.target.extra;
            }
            return { ok: false, reason: 'points-floor-save-failed' };
        }
        const current = getSillyTavernContext(host);
        const stillValid = current?.chat === chat && plans.every(plan =>
            chat.includes(plan.message) && pointsSwipe(plan.message) === plan.swipeId && pointsFloorId(plan.message) === plan.floorId);
        return stillValid ? { ok: true, anchors: plans.map(p => p.anchor) } : { ok: false, reason: 'request-stale' };
    }

    async function ensure(messageId) {
        const result = await ensureMany([messageId]);
        return result.ok ? { ok: true, anchor: result.anchors[0] } : result;
    }
    return { ensure, ensureMany };
}
