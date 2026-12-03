// 活动预设写完整静物正文；旧独立调用保留内容词与本地模板兼容。
// 两条路径都使用 id/tags/uc；定稿路径按输入编号严格对账。
import { NEUTRAL_FRAME, TAG_WRITING_RULES, STILL_LIFE_SOFT_NOTE, NSFW_NEGATIVE_GUARD, dropMatteTagsWhenTransparent, resolveMatteGround, matteGroundTags } from './prompt-kit.js';
import { parseAssetPlan } from './asset-prompt.js';
import { BUILTIN_PROMPTS } from '../prompt-registry.js';
import { secondaryLlmText } from '../../host/secondary-llm-result.js';

const ITEM_TASK = [
    '任务：为「需要生成的物品」清单里的每一项写英文 tag，用于生成单个物品的静物图标。',
    '【输出格式】不要输出 JSON、不要代码块、不要解释。每项按以下字段一行一个输出：',
    'id: 清单里给出的编号（如 ch1），必须原样照抄',
    'tags: 英文正向 tag',
    'uc: 这一项额外不能出现的英文 tag，可留空',
    '【tags 写法】先写物品类型（如 key, sword, potion bottle, letter），再写材质、颜色、形状与显著细节；不要写人、手、背景、文字、构图词。',
    '【通用规则】',
    ...TAG_WRITING_RULES.map((rule, i) => `${i + 1}. ${rule}`),
    `${TAG_WRITING_RULES.length + 1}. 清单里的每一项都必须输出，不要增减项目。`,
];

export const ITEM_PLANNER_SYSTEM_PROMPT = [...NEUTRAL_FRAME, ...ITEM_TASK].join('\n');
export const ITEM_PLANNER_SOFT_SYSTEM_PROMPT = [...NEUTRAL_FRAME, ...ITEM_TASK, '', ...STILL_LIFE_SOFT_NOTE].join('\n');
const ITEM_BASE_TAGS = BUILTIN_PROMPTS.item.positive;
const ITEM_NEGATIVE_TAGS = BUILTIN_PROMPTS.item.negative;

export function buildItemPlannerUserPrompt(needs = [], readableText = '') {
    const listed = needs.map((need, i) => `ch${i + 1}｜物品：${need.name}${need.description ? `｜描述：${need.description}` : ''}`);
    return [`【需要生成的物品】\n${listed.join('\n')}`, readableText ? `【正文中提到物品的段落】\n${readableText}` : '', '请直接按输出格式给出字段。']
        .filter(Boolean).join('\n\n');
}

export function parseItemPlan(text, needs = [], { strict = false } = {}) {
    if (strict) return parseFinalItemPlan(text, needs);
    const plan = parseAssetPlan(text, needs);
    return plan.ok ? plan : { ...plan, error: '备用模型输出中没有可用的物品描述' };
}

function parseFinalItemPlan(text, needs) {
    const fail = issue => ({ ok: false, reason: 'item-prompt-fields-invalid',
        error: '物品写词编号或字段无效，未继续绘图',
        diagnostic: { stage: 'prompt-parse', field: 'items', issue } });
    const expected = new Map(needs.map((need, index) => [`ch${index + 1}`, need]));
    const rows = new Map();
    let current;
    for (const line of secondaryLlmText(text).split(/\r?\n/)) {
        if (!line.trim()) continue;
        const match = line.match(/^(id|tags|uc):[ \t]*(.*)$/i);
        if (!match) return fail('invalid-field');
        const key = match[1].toLowerCase(), value = match[2].trim();
        if (key === 'id') {
            if (!expected.has(value)) return fail('unknown-id');
            if (rows.has(value)) return fail('duplicate-id');
            current = { need: expected.get(value) };
            rows.set(value, current);
        } else {
            if (!current) return fail('missing-id');
            if (Object.hasOwn(current, key)) return fail('duplicate-field');
            current[key] = value;
        }
    }
    if (!needs.length || rows.size !== expected.size || [...rows.values()].some(row =>
        !row.tags || !Object.hasOwn(row, 'uc'))) return fail('missing-field');
    return { ok: true, items: [...expected.keys()].map(id => rows.get(id)) };
}

// 副 LLM 失败时只有纯英文物品名可直接当 tag；中文名交给 NAI 效果不可控，记为失败待重试。
export function buildFallbackItemPlan(need) {
    const name = String((need && need.name) || '').trim();
    return /^[ -~]+$/.test(name) ? { need, tags: name.toLowerCase(), uc: '' } : { need, error: '备用模型未返回物品标签' };
}

const joinTags = (...parts) => parts.map((p) => String(p || '').trim().replace(/^,+|,+$/g, '').trim()).filter(Boolean).join(', ');

export function buildItemSlot(tags, { transparent = false, matteColor = 'auto', uc = '', positiveContext = '', final = false } = {}) {
    if (final) return { captionMode: 'final', transparent, caption: {
        v4_prompt: { caption: { base_caption: tags, char_captions: [] } },
        v4_negative_prompt: { caption: { base_caption: uc, char_captions: [] } },
    } };
    return {
        scene: dropMatteTagsWhenTransparent(joinTags(ITEM_BASE_TAGS, tags, matteGroundTags(resolveMatteGround({ transparent, matteColor }))), positiveContext),
        sceneUc: joinTags(ITEM_NEGATIVE_TAGS, NSFW_NEGATIVE_GUARD, uc),
        chars: [],
        transparent,
    };
}
