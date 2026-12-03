import { FICTION_FRAME, CG_COMPOSITION_GUIDE, TAG_WRITING_RULES, SOFT_MODE_NOTE } from './prompt-kit.js';
import { SOURCE_RULE } from '../prompt-tasks/common.js';
import { CG_TASK, CG_TEMPLATE } from '../prompt-tasks/cg.js';

// 普通内置 CG 的兼容入口复用同一任务协议，不拼接旧版纯 tag 构图规则，避免与自然语言模板冲突。
export const CG_TEMPLATE_PLANNER_SYSTEM = [
    ...FICTION_FRAME, SOURCE_RULE, CG_TASK, CG_TEMPLATE,
].join('\n');

// 两条 CG 写词链消费同一份约束；发送端不再追加这些语义正文。
export function cgWritingRequirements(settings, size, kind) {
    return { size, transparent: false, quality: 'High quality illustration.',
        ...(kind === 'nsfw' && { sceneRequirements: settings.assets.templates.nsfwExtra }) };
}

const PLANNER_OUTPUT_FORMAT = [
    '【输出格式】不要输出 JSON、不要代码块、不要解释。每张图按以下字段一行一个输出，多张图依次排列：',
    'slot: 图序号（从 1 开始）',
    'at: 这张图从第几段开始显示（填正文编号，必须是整数）',
    'analysis: 一句话中文说明画面内容',
    'scene: 画面整体 tag（人数如 1girl/1boy/2girls、地点、时间、光线、构图、镜头、氛围）',
    'scene_uc: 这张图不能出现的 tag，可留空',
    'char: 角色名 | x,y | 该角色的 tag（外貌、服装、表情、动作、姿势）',
    'char_uc: 该角色不能出现的 tag，可留空',
    '每个出场角色写一对 char / char_uc；角色名照抄【出场角色】里的名字，无法确定是谁时写「未知」；x,y 是角色在画面中的位置，取值只能是 0.1/0.3/0.5/0.7/0.9；没有人物就不要写 char。',
];

const PLANNER_SELECTION_RULES = [
    '【选图规则】',
    '1. 不同插图的 at 必须不同，并按从小到大排列。',
    '2. 选择剧情最有画面感、情绪最强的段落；过场插图优先选场景转换、动作高潮或情感转折。',
];

const PLANNER_TAG_RULES = ['【tag 规则】', ...TAG_WRITING_RULES.map((rule, i) => `${i + 1}. ${rule}`)];

export const PLANNER_SYSTEM_PROMPT = [
    ...FICTION_FRAME,
    '任务：阅读一段视觉小说正文，挑选最适合配插图的画面，为每张图写出可直接用于 NovelAI V4.5 结构化 caption 的英文 tag。',
    '',
    ...PLANNER_OUTPUT_FORMAT,
    '',
    ...CG_COMPOSITION_GUIDE,
    '',
    ...PLANNER_SELECTION_RULES,
    '3. 正文标记为 NSFW 场景时，照实描写画面所需的成人内容 tag，不要回避或替换。画面中露出的器官用准确的 tag 写明，例如 nipples、areolae、pussy、clitoris、labia、anus、pubic hair、penis、erection、testicles，只写画面里实际可见的部位。',
    '',
    ...PLANNER_TAG_RULES,
].join('\n');

// 主提示词被拦截（拒答或无字段）时的重试版本：只要构图，露骨 tag 由插件本地补。
export const PLANNER_SOFT_SYSTEM_PROMPT = [
    ...FICTION_FRAME,
    '任务：阅读一段视觉小说正文，挑选最适合配插图的画面，为每张图写出可直接用于 NovelAI V4.5 结构化 caption 的英文 tag。',
    '',
    ...PLANNER_OUTPUT_FORMAT,
    '',
    ...CG_COMPOSITION_GUIDE,
    '',
    ...PLANNER_SELECTION_RULES,
    '',
    ...SOFT_MODE_NOTE,
    '',
    ...PLANNER_TAG_RULES,
].join('\n');

const flatPrompt = (text) => String(text || '').replace(/\s*\n\s*/g, ' ').trim();

// 今天的穿着只给写词作参考，不写进最终标签。正文换了衣服就按正文。
export function formatTodayOutfitBlock(entries) {
    const lines = [];
    for (const entry of Array.isArray(entries) ? entries : []) {
        if (!entry || !entry.name || !Array.isArray(entry.segments) || !entry.segments.length) continue;
        const bits = [];
        entry.segments.forEach((segment, index) => {
            if (!segment) return;
            if (segment.reset) {
                bits.push(segment.from > 1 ? `从第${segment.from}段起换回原来的衣服` : '换回原来的衣服');
                return;
            }
            if (!segment.outfit) return;
            const when = index === 0
                ? (segment.from > 1 ? `从第${segment.from}段起穿着「${segment.outfit}」` : `今天穿着「${segment.outfit}」`)
                : `从第${segment.from}段起换成「${segment.outfit}」`;
            const prompt = flatPrompt(segment.prompt);
            bits.push(prompt ? `${when}。提示词：${prompt}` : when);
        });
        if (bits.length) lines.push(`${entry.name}：${bits.join('。')}`);
    }
    if (!lines.length) return '';
    const head = [
        '【今天的穿着】这只是参考，告诉你这个角色今天穿的是哪一套，不是必须画成这样。',
        '正文没写衣服时按这个写；正文写了换上别的、脱掉、弄脏、破了，按正文。',
        '有今天的穿着时，衣服不要再用角色 DNA 里的默认外观。',
    ].join('');
    return `${head}\n${lines.join('\n')}`;
}

// characterDna：[{ name, identity, defaultAppearance }]，由调用方按别名归约后提供；为空时输出与旧版一致。
// outfits：[{ name, segments: [{ from, outfit, prompt, reset }] }]，这一楼的穿着，只作参考。
export function buildPlannerUserPrompt({ numberedText, scenes, characters, previousText, want, exact, isNsfw, characterDna = [], outfits = [], frame = '', extra = '' }) {
    const lastScene = scenes && scenes.length ? scenes[scenes.length - 1] : null;
    const flat = flatPrompt;
    const dnaLines = (Array.isArray(characterDna) ? characterDna : [])
        .filter((d) => d && d.name && (flat(d.identity) || flat(d.defaultAppearance)))
        .map((d) => [`${d.name}`, flat(d.identity) ? `固定身份：${flat(d.identity)}` : '', flat(d.defaultAppearance) ? `默认外观：${flat(d.defaultAppearance)}` : ''].filter(Boolean).join('｜'));
    const outfitBlock = formatTodayOutfitBlock(outfits);
    const dnaIntro = outfitBlock
        ? '【角色 DNA】固定身份任何时候都不得改变。默认外观里的头发、体型照旧。衣服：写了【今天的穿着】的角色按那一套，没写的仍用默认外观；正文写了变化都按正文：'
        : '【角色 DNA】固定身份任何时候都不得改变；默认外观只在正文未交代换装时使用，正文明确换装时按正文写：';
    const dnaBlock = dnaLines.length ? `${dnaIntro}\n${dnaLines.join('\n')}` : '';
    const sceneLine = lastScene
        ? `${lastScene.scene}｜${lastScene.time}｜${lastScene.weather}${lastScene.nsfw ? '｜NSFW' : ''}`
        : '未标注';
    const countLine = exact
        ? `本楼需要恰好 ${want} 张插图。`
        : `本楼需要 1 到 ${want} 张插图，按剧情判断，画面感不足时只出 1 张。`;
    return [
        frame ? `【画面】${frame}` : '',
        `【场景】${sceneLine}`,
        `【出场角色】${characters && characters.length ? characters.join('、') : '未标注'}`,
        dnaBlock,
        outfitBlock,
        previousText ? `【前文摘要】\n${previousText}` : '',
        `【本楼正文（已编号）】\n${numberedText}`,
        `【要求】${countLine}${isNsfw ? '本楼为 NSFW 场景，请选择最具代表性的画面。' : ''}`,
        extra,
        '请直接按输出格式给出字段。',
    ].filter(Boolean).join('\n\n');
}
