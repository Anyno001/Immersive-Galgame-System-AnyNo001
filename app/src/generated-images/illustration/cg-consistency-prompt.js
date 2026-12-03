import { readCharacterDnaView } from '../../scene/character-dna.js';
import { currentCgContext } from './cg-character-bindings.js';
import { checkPromptTask, checkPromptOutput, checkPromptRecipe, promptTaskForSlot } from '../../schemas/prompt-recipe.js';
import { checkCharacterMeta } from '../../schemas/character-meta.js';
import { referenceCanvasCenter } from '../../media/cg-reference-canvas.js';
import { inheritImageTaskLease } from '../image-task-runtime.js';

// 诊断只带字段路径和数值索引，不包含衣装正文、身份资料或写词回复。
const FIELD_LABELS = {
    'record.promptRecipe': '原图提示词记录',
    'appearance.characters': '目标角色列表',
    'appearance.outfit': '目标角色服装',
    'record.characterMeta': '角色绑定信息',
    'reference.token': '参考图标识',
    'dna.views': '角色外貌设定',
    promptTask: '重绘任务参数',
    promptRecipe: '提示词模板',
    'captions.length': '返回槽位数量',
    'captions.slotId': '返回槽位编号',
    'promptRecipe.bindings.length': '绑定角色数量',
    'binding.token': '角色标识',
    'binding.kind': '角色类型',
    'binding.characterKey': '角色名称',
    'binding.framing': '角色景别',
    characterMeta: '角色元数据',
    dnaCandidates: '外貌候选字段',
    'characterMeta.binding': '角色与服装绑定',
    'outfit.name': '服装名称',
    'outfit.description': '服装描述',
    'promptTask.slotId': '任务槽位编号',
};
const fail = (reason = 'DNA_TEMPLATE_BINDING', field = 'promptRecipe', where = {}) => {
    const label = FIELD_LABELS[field] || '输出字段';
    const slotText = where.slotId !== undefined ? `第 ${where.slotId} 组` : '';
    const charText = where.captionIndex !== undefined ? `第 ${where.captionIndex + 1} 位角色` : '';
    const loc = [slotText, charText].filter(Boolean).join('的');
    return {
        ok: false, reason, diagnostics: { phase: 'binding', field, ...where },
        error: `一致性重绘校验未通过：${loc ? `${loc}的` : ''}${label}与本次任务不匹配，原图保持不变`,
    };
};
const checkedFailure = (result, field, where = {}) => ({ ...result,
    ...fail(result.reason || 'DNA_TEMPLATE_BINDING', field, where) });
const whereOf = (slotId, captionIndex) => ({ slotId,
    ...(Number.isInteger(captionIndex) && { captionIndex }) });

// 原 CG 提示词随图保留；写词只按裁剪结构筛选局部元素及参考关系。
export function consistencyPromptTask(record, characters, assets, plans, appearances) {
    const recipe = record.promptRecipe;
    if (!checkPromptRecipe(recipe, recipe?.caption).ok || !recipe
        || recipe.bindings.length !== characters.length
        || recipe.bindings.some((b) => b.kind !== 'named')) return fail('cg-binding-incomplete', 'record.promptRecipe');
    const correcting = appearances !== undefined;
    if (correcting && (!Array.isArray(appearances) || appearances.length !== characters.length
        || characters.some(c => appearances.filter(a => a.characterKey === c.characterKey).length !== 1)))
        return fail('DNA_TEMPLATE_BINDING', 'appearance.characters');
    const context = currentCgContext(record, assets).map(c => {
        if (!correcting) return c;
        const selected = appearances.find(a => a.characterKey === c.characterKey);
        if (!selected?.outfit?.name || !selected.outfit.description?.trim()) return null;
        return { ...c, outfit: structuredClone(selected.outfit), outfits: [structuredClone(selected.outfit)] };
    });
    if (context.some(c => !c)) return fail('OUTFIT_TEMPLATE_INVALID', 'appearance.outfit');
    const named = characters.map((c) => recipe.bindings.find((b) =>
        b.characterKey === c.characterKey && b.captionIndex === c.captionIndex));
    if (named.some((b) => !b)) return fail('DNA_TEMPLATE_BINDING', 'record.characterMeta');
    const refs = named.map((b, i) => ({ characterKey: b.characterKey, token: `ref${i.toString(36)}`,
        kind: 'reference', framing: correcting ? 'full_body' : 'portrait' }));
    if (refs.some((r) => named.some((b) => b.token === r.token))) return fail('DNA_TEMPLATE_BINDING', 'reference.token');
    for (const b of [...named, ...refs]) {
        const view = readCharacterDnaView(context.find((c) => c.characterKey === b.characterKey)?.dna, b.framing);
        if (!view.ok) return checkedFailure(view, 'dna.views');
    }
    const sourceRows = named.map((b) => ({ ...b,
        centers: record.caption.v4_prompt.caption.char_captions[b.captionIndex].centers }));
    const rounds = plans.map((plan, i) => ({ slotId: i + 2, characterKey: characters[i].characterKey,
        layout: { sourceSize: { width: plan.width, height: plan.height },
            crop: plan.crop, work: plan.work, reference: plan.reference,
            ...(plan.referenceContent && { referenceContent: plan.referenceContent }) },
        size: plan.size, rows: named.flatMap((b) => {
            const centers = sourceRows.find((r) => r.token === b.token).centers
                .map(p => referenceCanvasCenter(plan, p)).filter(Boolean);
            return centers.length ? [{ ...b, centers }] : [];
        }).concat({ ...refs[i], centers: [{
            x: ((plan.referenceContent || plan.reference).x + (plan.referenceContent || plan.reference).width / 2) / plan.size.width,
            y: ((plan.referenceContent || plan.reference).y + (plan.referenceContent || plan.reference).height / 2) / plan.size.height,
        }] }) }));

    const expected = rounds;
    const promptTask = { version: 1, mode: 'dna_template', purpose: 'consistency',
        ...((correcting || recipe.outfitMode) && { outfitMode: correcting ? 'template' : recipe.outfitMode }),
        characters: [...named, ...refs].map(({ kind, characterKey, token, framing }) =>
            ({ kind, characterKey, token, framing })),
        slots: expected.map((s) => ({ slotId: s.slotId, tokens: s.rows.map((r) => r.token),
            ...(correcting && { identityMode: 'appearance_correction' }) })) };
    const checked = checkPromptTask(promptTask, context);
    if (!checked.ok) return checkedFailure(checked, 'promptTask');
    return { ok: true, promptTask: checked.value, characterContext: context, expected,
        targetCharacters: characters.map(c => ({ ...structuredClone(c),
            ...(correcting && { outfit: structuredClone(context.find(a => a.characterKey === c.characterKey).outfit) }) })),
        description: correcting ? consistencyTargetDescription(record, recipe) : [
            `本轮模式：常规局部一致性重绘${recipe.outfitMode === 'template' ? '（outfitMode: template）' : ''}。`,
            '请按本轮 outputs.rows 与裁剪布局，从下方原 CG 提示词中筛选并复用裁剪区内的场景与动态描述，保持原姿势、表情、衣装快照与环境，仅校正目标角色的不一致身份特征（不输出 identity_mode 或 meta_correction_*）。',
            '原 CG 提示词：\n'
                + JSON.stringify(record.promptEdited ? record.prompt?.caption || record.prompt || record.caption : recipe.caption),
        ].join('\n') };
}

function consistencyTargetDescription(record, recipe) {
    return [
        '本轮模式：显式外观与服装校正（identityMode: appearance_correction，outfitMode: template）。',
        '请按本轮 outputs.rows 与裁剪布局，从下方原 CG 提示词中复用原姿势、表情、视线、位置与环境；目标角色的外貌与衣装以本次选定参考立绘与 characterContext.outfit 为准（替换冲突旧装描述），并为每个 named 与 reference 输出 meta_correction_identity。',
        '原 CG 提示词：\n'
            + JSON.stringify(record.promptEdited ? record.prompt?.caption || record.prompt || record.caption : recipe.caption),
    ].join('\n');
}

// 返回顺序不代表轮次；按 slotId/token 对账，衣装只取已校验的冻结快照。
export function checkConsistencyCaptions(written, bundle, characters) {
    if (!written?.ok) return written || fail('consistency-write-failed');
    const entries = written.captions;
    if (!Array.isArray(entries) || entries.length !== bundle.expected.length)
        return fail('DNA_TEMPLATE_BINDING', 'captions.length', {
            expectedCount: bundle.expected.length, actualCount: Array.isArray(entries) ? entries.length : 0 });
    const ids = entries.map((e) => e?.slotId);
    if (new Set(ids).size !== ids.length || bundle.expected.some((e) => !ids.includes(e.slotId)))
        return fail('DNA_TEMPLATE_BINDING', 'captions.slotId');
    const results = [];
    for (const expected of bundle.expected) {
        const entry = entries.find((e) => e.slotId === expected.slotId);
        const bindings = entry.promptRecipe?.bindings;
        if (!Array.isArray(bindings) || bindings.length !== expected.rows.length)
            return fail('DNA_TEMPLATE_BINDING', 'promptRecipe.bindings.length', whereOf(expected.slotId));
        for (const binding of bindings) {
            const where = whereOf(expected.slotId, binding?.captionIndex);
            const row = expected.rows.find((r) => r.token === binding?.token);
            if (!row) return fail('DNA_TEMPLATE_BINDING', 'binding.token', where);
            for (const field of ['kind', 'characterKey', 'framing']) {
                if (row[field] !== binding[field]) return fail('DNA_TEMPLATE_BINDING', `binding.${field}`, where);
            }
        }
        const meta = checkCharacterMeta(entry.characterMeta, entry.caption,
            bundle.characterContext.map((c) => c.characterKey));
        if (!meta.ok) return checkedFailure(meta, 'characterMeta', whereOf(expected.slotId));
        const output = checkPromptOutput({ ...entry, characterMeta: meta.value },
            bundle.promptTask, bundle.characterContext);
        if (!output.ok) return checkedFailure(output, entry.dnaCandidates !== undefined ? 'dnaCandidates' : 'promptRecipe', whereOf(expected.slotId));
        const recipe = output.value.promptRecipe;

        const caption = structuredClone(entry.caption);
        const metadata = [];
        for (const binding of recipe.bindings) {
            const row = expected.rows.find((r) => r.token === binding.token);
            const where = whereOf(expected.slotId, binding.captionIndex);
            const original = (bundle.targetCharacters || characters).find((c) => c.characterKey === binding.characterKey);
            if (binding.kind === 'named') {
                const returned = meta.value.characters.find((c) => c.captionIndex === binding.captionIndex);
                if (!original || !returned) return fail('DNA_TEMPLATE_BINDING', 'characterMeta.binding', where);
                const outfit = recipe.outfitMode === 'template'
                    ? output.value.outfitSnapshot.characters.find(c => c.characterKey === binding.characterKey
                        && c.captionIndex === binding.captionIndex && c.token === binding.token)
                    : returned.outfit;
                if (!outfit) return fail('DNA_TEMPLATE_BINDING', 'characterMeta.binding', where);
                for (const field of ['name', 'description']) {
                    if (outfit[field] !== original.outfit[field])
                        return fail('DNA_TEMPLATE_BINDING', `outfit.${field}`, where);
                }
                metadata.push({ ...structuredClone(original), captionIndex: binding.captionIndex,
                    identityAnchor: '', signatureDetails: '', centers: structuredClone(row.centers),
                    positionExplicit: true });
            }
            caption.v4_prompt.caption.char_captions[binding.captionIndex].centers = structuredClone(row.centers);
        }
        metadata.forEach((c) => { delete c.region; });
        const selected = promptTaskForSlot(bundle.promptTask, entry.slotId);
        if (!selected.ok) return checkedFailure(selected, 'promptTask.slotId', whereOf(expected.slotId));
        const input = { slotId: entry.slotId, caption,
            promptRecipe: { ...recipe, caption }, promptTask: selected.value,
            characterContext: bundle.characterContext, characterMeta: { version: 1, characters: metadata } };
        results.push(inheritImageTaskLease(entry, input));
    }
    return { ok: true, rounds: results };
}
