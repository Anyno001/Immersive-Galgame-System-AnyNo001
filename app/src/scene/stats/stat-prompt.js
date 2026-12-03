// 数值系统提示词注入段（§9）：每段一个可编辑模板，用户覆盖优先，可单独关闭。
// 模板变量写错或缺失时原样保留变量名并记诊断，不中断（§9 末条）。
import { grudgeTier, heroDimsOf, isRomance } from './stat-state.js';
import { hasTrait, traitCatalogOf } from './stat-traits.js';
import { compileCaptureRegex } from './stat-date.js';
import { landmineMandate } from './stat-trait-landmines.js';
import { FAVOR_GATES, gateKey, stageOf } from './stat-favor.js';
import { healthStatus, walletBalance, STAMINA_LOW, STRESS_HIGH } from './stat-bars.js';
import { FAVOR_PROMPT_GROUPS, FAVOR_STRENGTHS, STRESS_STRENGTHS, HURT_TIERS, INTIMATE_LEVELS, MONEY_TIERS, STAMINA_EVENTS } from './stat-vocab.js';
import { CHECK_ROLLS_TEMPLATE, checkRollsVars, fillCheckRolls } from '../check-rolls.js';
import { COC_CHECK_ROLLS_TEMPLATE, cocRollsVars } from './stat-coc-checks.js';
import { fameLines, fameTagLines } from './stat-fame.js';
import { hasStatus, STATUS_TAG_LINE, statusPromptLines } from './stat-status.js';
import { BREAK_TAG_LINE, OBSESSED_NOTE, STRESS_EXTREME, STRESS_SOURCE_TAG_LINE, strainSentence, stressLimitActive } from './stat-strain.js';
import { applyCombatRuleModifiers, COMBAT_GROWTH_LINES, COMBAT_RULE_HEAD, COMBAT_STORY_LINES, COMBAT_SYNTAX_LINES } from '../combat-prompt.js';

const RETIRED_HERO_INIT_PROMPT_V1 = [
    '你为一段角色扮演初始化主角的基础数值与剧情货币。只输出一个 JSON 对象，不要代码块、解释或其他文字。',
    '按本次「需要补齐的项目」输出对应字段；已有项目不要改写，不需要输出战斗职业、卡组或物品。',
    '- attributes（六维对象）：包含 力量、敏捷、体质、智力、感知、魅力 六项，值为 3–18 的整数（普通人约 10，弱项 6–9，擅长 12–16，顶尖 17–18），按主角人设、世界观与剧情给出。',
    '- currency（剧情货币对象）：{ "name": "货币名(1-6字，不可为积分)", "initial": 主角开局持有整数, "prices": { "少量": 整数, "普通": 整数, "昂贵": 整数, "巨额": 整数 }, "rate": 1积分可兑换多少货币(0.01-100) }；四档价格须逐档递增，开局金额不超过「巨额」的 10 倍。',
].join('\n');

const RETIRED_HERO_INIT_PROMPT_V2 = [
    '你为一段角色扮演初始化主角的基础数值、简介与剧情货币。只输出一个 JSON 对象，不要代码块、解释或其他文字。',
    '按本次「需要补齐的项目」输出对应字段；已有项目不要改写，不需要输出战斗职业、卡组或物品。',
    '- attributes（六维对象）：包含 力量、敏捷、体质、智力、感知、魅力 六项，值为 3–18 的整数（普通人约 10，弱项 6–9，擅长 12–16，顶尖 17–18），按主角人设、世界观与剧情给出。',
    '- currency（剧情货币对象）：{ "name": "货币名(1-6字，不可为积分)", "initial": 主角开局持有整数, "prices": { "少量": 整数, "普通": 整数, "昂贵": 整数, "巨额": 整数 }, "rate": 1积分可兑换多少货币(0.01-100) }；四档价格须逐档递增，开局金额不超过「巨额」的 10 倍。',
    '- bio（主角简介字符串）：结合主角人设、世界观与开场剧情，用 1–3 句简洁中文概括主角的身份、性格、外貌特征或当前处境（不超过 120 字，不写具体数值）。',
].join('\n');

export const DEFAULT_HERO_INIT_PROMPT = [
    '你为一段角色扮演在同一份回复中一次性初始化主角的全部开局数值（六维、擅长技能、初始特质、简介与剧情货币）。只输出一个 JSON 对象，不要代码块、解释或其他文字。',
    '按本次「需要补齐的项目」输出对应字段；已有项目不要改写，不需要输出战斗职业、卡组或物品。',
    '- attributes（六维对象）：包含 力量、敏捷、体质、智力、感知、魅力 六项，值为 3–18 的整数（普通人约 10，弱项 6–9，擅长 12–16，顶尖 17–18），按主角人设、世界观与剧情给出。',
    '- skills（主角擅长技能对象，需要补齐时输出）：从本次提供的「可用技能」里挑选与人设相关的技能评定档位，键为技能名、值为档位词（未学、入门、熟练、精通、大师，不写数字）。名额有限：大师至多 1 项，精通至多 2 项，熟练至多 6 项，入门至多 8 项；未学项可省略。',
    '- traits（主角初始特质数组，需要补齐时输出）：从本次提供的「可选特质」里挑 0–3 项与主角人设明显相符的特质名，没有写 []。',
    '- currency（剧情货币对象）：{ "name": "货币名(1-6字，不可为积分)", "initial": 主角开局持有整数, "prices": { "少量": 整数, "普通": 整数, "昂贵": 整数, "巨额": 整数 }, "rate": 1积分可兑换多少货币(0.01-100) }；四档价格须逐档递增，开局金额不超过「巨额」的 10 倍。',
    '- bio（主角简介字符串）：结合主角人设、世界观与开场剧情，用 1–3 句简洁中文概括主角的身份、性格、外貌特征或当前处境（不超过 120 字，不写具体数值）。',
].join('\n');

export const STAT_PROMPT_SEGMENTS = Object.freeze(['protagonist', 'fame', 'perception', 'present', 'status', 'check', 'dice', 'tags', 'combat', 'party', 'mandates']);
// 后台请求的提示词（主角初始化、NPC 角色卡生成、批量补全等）：可编辑，不参与注入开关。
export const STAT_BACKGROUND_PROMPTS = Object.freeze(['heroInit', 'sheetGen', 'backfill', 'heroSkills', 'startRelations']);
// v6 统一主角初始化协议（heroInit），更新 NPC 角色卡（sheetGen）与新技能补全（backfill），退役单独自动货币请求（currency）。
export const STAT_PROMPTS_VERSION = 6;
// 独立提示词一次性覆盖迁移修订：每版只覆盖目标键的旧默认、旧自定义与可恢复 stale 副本一次，不重置无关提示词。
export const STAT_PROMPT_MIGRATION_VERSION = 2;
export const STAT_PROMPT_OVERWRITE_MIGRATIONS = Object.freeze({
    1: Object.freeze(['heroInit', 'sheetGen', 'backfill', 'currency']),
    2: Object.freeze(['heroInit', 'sheetGen']),
});
export const STAT_STALE_PROMPT_KEYS = Object.freeze(['roll', 'rollManual', 'protagonist']);
// 已退役的旧默认原文：设置里存着与它们一字不差的文本时视同未改，跟随新默认。
export const RETIRED_STAT_PROMPTS = Object.freeze({
    heroInit: Object.freeze([RETIRED_HERO_INIT_PROMPT_V1, RETIRED_HERO_INIT_PROMPT_V2]),
    sheetGen: Object.freeze([
        '你是跑团数值设计。按角色资料给每个角色分配数值，只输出档位词，不输出任何数字。\n属性档：很弱、偏弱、普通、出众、顶尖（非人可用「超凡」），属性写 力量、敏捷、体质、智力、感知、魅力 与 理智。技能：从可用技能里按人设选「擅长」3 项、「比较擅长」5 项，其余技能不写。资历：普通人、老手、精英、大师、传奇。\n属性只列与「普通」不同的项。招牌技能最多 3 个，可以是清单外的新技能，并写所属属性（力量、敏捷、体质、智力、感知、魅力之一）。\n只输出 JSON：{"角色名":{"资历":"","属性":{"属性名":"档"},"擅长":["技能名"],"比较擅长":["技能名"],"招牌技能":[{"名":"","属性":""}]}}',
        '你是跑团数值设计，按世界观、角色资料与最新剧情上下文为 NPC 角色评定初始数值，只给档位词，不输出数字，不替主角建档。\n依据：以人设和世界书写明的身份、经历、能力为准；资料没写到的方面按同身份普通人处理，不要拔高。最新上下文里角色实际展现的能力同样算数，与资料冲突时以剧情为准。\n属性：多数人大部分属性是「普通」；受过专门训练或有明显天赋的写「出众」，同领域佼佼者才写「顶尖」，「超凡」只给非人或明确超越人类极限的存在；体弱、年幼、年迈或有明显短板的写「偏弱」「很弱」。理智看心理承受力与精神状态。\n资历：按其在本行当里的阅历与地位定，普通人、老手、精英、大师、传奇。\n技能：「擅长」选最能代表其身份与经历的 3 项，「比较擅长」选另外 5 项有依据的技能。招牌技能只给有标志性绝活的角色，没有就留空。',
    ]),
});

const BASE_PROMPTS = {
    protagonist: '【主角状态】剧情货币{{剧情货币}}。{{状态描述}}',
    perception: '【主角感知】{{感知档位}}：主角能注意到什么由此决定，无需检定。',
    present: '【{{角色}}】关系阶段：{{阶段}}（本轮不得改变）。{{阶段文案}}{{组合描述}}{{突破提示}}{{亲密约束}}',
    presentRule: '以上角色本轮的态度、措辞与肢体接触必须符合各自的关系阶段；不得因一次对话、一份礼物或主角的请求就进入更亲近的阶段。主角做出超出当前阶段的亲近举动时，角色按本阶段的态度推开或避开。',
    breakthrough: '好感已达本阶段上限，可在合适时机（建议放在本轮结尾）给主角一次更进一步的机会，如邀约、独处或共度危机；机会只给一次，主角未能把握则维持原阶段。',
    breakthroughPlatonic: '好感已达本阶段上限，可在合适时机（建议放在本轮结尾）给主角一次更进一步的机会，如托付、深谈或并肩应敌；机会只给一次，主角未能把握则维持原阶段。',
    intimacyForced: '与主角的亲密行为是剧情所迫，并非出于好感；态度、言语与神情仍按当前关系阶段和芥蒂程度表现，不因亲密行为而变得温顺或亲近。',
    intimacy: '尚不满足亲密条件：亲吻、抚摸、性行为等一律拒绝或回避，即使主角坚持、哀求或以剧情相逼也不例外。',
    check: '【本轮检定】{{技能}}{{难度}}：{{明细}}，结果为【{{结果}}】。正文按此结果描写，不得改判。',
    diceManual: '【检定规则】主角要做有不确定性、失败有后果的事时，写到行动发起处就停，不写结果，在正文末尾写 [igs-stat:roll|技能|难度]，对抗在场角色时追加 |对抗:角色名，使用新技能时追加 |所属属性。难度分为简单、普通、困难、极难，极难应少用。毫无悬念的事不检定。',
    sheetGen: '你是跑团数值设计，按世界观、角色资料与最新剧情上下文为 NPC 角色评定初始数值（同一份回复一次性给出资历、基础属性与理智、擅长技能、招牌技能及特质），只给档位词，不输出数字，不替主角建档。\n依据：以人设和世界书写明的身份、经历、能力为准；资料没写到的方面按同身份普通人处理，不要拔高。最新上下文里角色实际展现的能力同样算数，与资料冲突时以剧情为准。\n属性：多数人大部分属性是「普通」；受过专门训练或有明显天赋的写「出众」，同领域佼佼者才写「顶尖」，「超凡」只给非人或明确超越人类极限的存在；体弱、年幼、年迈或有明显短板的写「偏弱」「很弱」。理智看心理承受力与精神状态。\n资历：按其在本行当里的阅历与地位定，普通人、老手、精英、大师、传奇。\n技能：「擅长」选最能代表其身份与经历的 3 项，「比较擅长」选另外 5 项有依据的技能。招牌技能只给有标志性绝活的角色，没有就留空。\n特质：当请求列出「可选特质」时，一并挑选 0–3 项与人设明显相符的特质名，没有写 []。',
    backfill: '你是跑团数值设计。剧情里出现了新技能，请按当前聊天的角色资料为名单内角色补全该技能档位，只输出档位词，不输出任何数字。\n技能档：主角用未学、入门、熟练、精通、大师；其他角色用相对主角同项技能的未学、生疏、略逊、相当、擅长、精通、大师。无论主角还是其他角色，没有相关经历一律写「未学」。\n只输出 JSON：{"角色名":{"技能名":"档"}}',
    heroSkills: '你是跑团数值设计。按主角的人设与经历，为可分配技能逐项评定档位，只输出档位词，不输出任何数字。\n档位：未学、入门、熟练、精通、大师。名额有限：大师至多 1 项，精通至多 2 项，熟练至多 6 项，入门至多 8 项，其余一律写「未学」。\n只给与人设有明确关联的技能评档，没有相关经历的写「未学」。\n只输出 JSON：{"技能名":"档"}',
    startRelations: '你是恋爱模拟游戏的数值设计。按主角资料、剧情设定和角色资料判断每个角色在故事开始时与主角的关系，只输出关系档，不输出任何数字。\n主角资料和剧情设定里写到的与某角色的关系同样算数，例如写明某角色喜欢、依恋或讨厌主角。\n关系档：仇视、疏远、陌生、熟人、朋友、亲密、恋人。上述资料都没有写到与主角的关系时写「陌生」；同学、同事、邻居写「熟人」；青梅竹马、家人写「亲密」；只有资料或剧情明确写了恋爱关系才写「恋人」。\n关系中另有猜忌或旧怨时，在关系档后加「+修饰」，最多两个：猜忌（怀疑主角，如怀疑出轨）、戒备（提防主角）、心结（对主角有不满或隔阂）、积怨（长期怨恨）、背叛过（曾被主角背叛）。没有就不加。\n只输出 JSON：{"角色名":"关系档"}，例如 {"林夏":"恋人+猜忌"}',
    tags: [
        '【数值标签】正文末尾按需输出以下标签；除金钱数目、跳跃天数及战斗数值外，只写档位，不写数字。',
        '总则：',
        '- 关系标签只记角色对主角本人态度的变化；一时的情绪、因他人而起的情绪、主角自己的心意都不写。只对具名角色写，伪装时按真实身份写，被附身时按掌控身体的意识写。',
        '- 亲密行为本身不算好感事件，看主角在过程中的态度；压力上升指紧张、担心、被迫，下降指放松；伤势只记真实受伤。',
        '- 强度可省略：小＝日常小事，中＝用心或突出的事，大＝强烈打动或伤害，重大＝约会、告白、共患难、托付、立誓或背叛决裂（正向重大需同时写 event 标签）。',
        '关系：',
        '[igs-stat:start|角色名|仇视/疏远/陌生/熟人/朋友/亲密/恋人]（角色首次出场且上文没有其关系阶段时写一次；有猜疑或旧怨加「+猜忌/戒备/心结/积怨/背叛过」，常伴主角加「+随身」，残魂、器灵等没有实体的加「+无实体」）',
        '[igs-stat:startfix|角色名|信任/芥蒂|轻/中/重]（开场后才揭示的旧有隔阂，每个角色每项只写一次）',
        '[igs-stat:favor|角色名|{{好感档位}}|{{强度}}]（尴尬不是害羞；吃醋只在角色真的因在意而对主角不满时写，玩笑不算，已含芥蒂，不另写 grudge）',
        '[igs-stat:trust|角色名|上升/下降|{{强度}}]（上升如守约、挺身而出；下降如说谎、爽约、出卖）',
        '[igs-stat:grudge|角色名|上升/下降|{{强度}}]（对主角的不满与心结，可与好感同时很高；上升如被敷衍、冷落、羞辱，下降如道歉、弥补、和解）',
        '[igs-stat:know|角色名|上升/下降]（深谈、得知主角的秘密或真实一面时上升，发现此前对主角的看法有误时下降）',
        '[igs-stat:event|角色名|约会/告白/共患难/交心/托付/立誓]（约会、告白只在角色发起或接受时写；交心指深谈、托付秘密、并肩扛事；托付指托付性命、衣钵、遗物或身后事；立誓指拜师、结拜、结契等正式誓约）',
        '[igs-stat:event|角色名|夸奖/批评/拒绝/背叛/求助/信仰质疑/耳语/重逢/提起/守约/失约/顶撞/命令/冷落/炫耀]（只作记录、不影响关系，发生时写一次；顶撞、命令、冷落、炫耀只记主角对TA做的）',
        '[igs-stat:gift|角色名|礼物类别]',
        '[igs-stat:address|角色名|新称呼]（角色真的改口叫主角时写一次，人前的叫法加第四段「人前」）',
        '生活（档位前可加角色名，不写角色名则指主角）：',
        '[igs-stat:stamina|{{体力档位}}]',
        '[igs-stat:money|收入/花费|{{金钱档位}}]（正文写了具体数目就写数字，没有数目才用档位）',
        '[igs-stat:stress|上升/下降|{{压力强度}}]（上升：小＝琐事烦心，中＝受批评、争吵，大＝重大失败、亲友出事，极大＝遭到侵犯、目睹亲友死亡等创伤；下降：小＝小憩，中＝娱乐、倾诉，大＝心事彻底解决）',
        '[igs-stat:hurt|{{伤势档位}}]',
        '[igs-stat:hero|离体/复归]（主角死亡、昏迷或灵魂离体时写离体，回到身体时写复归）',
        '[igs-stat:sleep]（入睡）；[igs-stat:skip|7天]（时间跳跃）',
        '成长：',
        '[igs-stat:grow|角色名|技能名]（苦练、拜师等长期成长时写，同一技能每天最多一次）',
        '[igs-stat:insight|角色名|技能名]（想通、开窍或生死关头的突破时写；日常练习用 grow）',
    ].join('\n'),
    mandates: '【本轮必须写出】{{事项}}',
    fame: '【声望】以下是各方对相关人物的看法，正文中旁人的反应须与之相符：\n{{声望}}',
    status: '【角色状态】正文须与以下状态相符：\n{{状态}}',
};

// dice 段默认就是正文检定模板（骰序、优劣势、在场加值、更正）；combat、party 只在战斗扩展开启时出现。
export const DEFAULT_STAT_PROMPTS = Object.freeze({
    ...BASE_PROMPTS,
    heroInit: DEFAULT_HERO_INIT_PROMPT,
    tags: [BASE_PROMPTS.tags, '成长与生命：', ...COMBAT_GROWTH_LINES].join('\n'),
    dice: CHECK_ROLLS_TEMPLATE,
    combat: [COMBAT_RULE_HEAD, ...COMBAT_STORY_LINES, '', '语法要求：', ...COMBAT_SYNTAX_LINES].join('\n'),
    party: '【主角团状态】以下是主角与最近一场并肩作战的同伴当前的状态，战斗留下的伤势会带到下一场。正文对伤势与体力的描写须与之相符，不写具体数值：\n{{同伴}}',
});

// 在场角色段里的两句附加约束：写进 present 模板的 {{突破提示}}、{{亲密约束}}，可编辑但不单独开关。
export const STAT_INLINE_PROMPTS = Object.freeze(['presentRule', 'breakthrough', 'breakthroughPlatonic', 'intimacy', 'intimacyForced']);

// 非恋爱对象（含亲人）的阶段文案：只覆盖初步好感、明确喜欢、强烈在意、深爱四档，负向与无感沿用 DEFAULT_STAGE_TEXT。
export const DEFAULT_STAGE_TEXT_PLATONIC = Object.freeze({
    初步好感: '对主角有好印象，愿意闲聊、帮些小忙；交往仍有分寸。',
    明确喜欢: '在意主角，会主动关心、分享近况，愿意为主角花时间。',
    强烈在意: '把主角放在心上，遇事会想到主角，会依赖也会护着主角。',
    深爱: '视主角为最重要的人之一，愿意托付心事与信任；仍保有自己的性格与底线，不会无条件顺从。',
});

export const DEFAULT_STAGE_TEXT = Object.freeze({
    仇恨: '视主角为敌，会主动伤害或报复；任何示好都被当成别有用心，绝不接受。',
    强烈反感: '明确排斥主角，冷言冷语，能避开就避开；拒绝一切肢体接触，不会帮主角的忙。',
    厌烦排斥: '对主角不耐烦，敷衍应付，不会主动搭话；主角靠近时会拉开距离。',
    淡淡不喜: '对主角疏远，礼貌但冷淡；只谈必要的事，不聊私事，不接受邀约。',
    无感: '把主角当普通人，没有特别的好恶；不会主动关心主角，也不会为主角破例。',
    初步好感: '与主角有恋爱往来，感情尚浅、仍在试探；可以约会、牵手，更亲密的接触要看气氛。',
    明确喜欢: '喜欢主角，乐意约会、牵手、拥抱；亲吻要有合适的时机。',
    强烈在意: '深深在意主角，会吃醋、会依赖，拥抱和亲吻自然；更进一步的亲密要有铺垫。',
    深爱: '深爱主角，愿意托付真心，亲密行为自然；仍保有自己的性格与底线，不会无条件顺从。',
});

const VAR = /\{\{\s*([^{}\s]+)\s*\}\}/g;

export function fillTemplate(template, vars, diagnostics = []) {
    return String(template ?? '').replace(VAR, (whole, name) => {
        if (Object.hasOwn(vars, name)) return String(vars[name] ?? '');
        diagnostics.push({ code: 'stat-prompt-var-missing', name });
        return whole;
    });
}

// 生命显示「当前/最大」，取战斗 vitals；读不到显示「未知」。
export function vitalsText(vitals) {
    if (!vitals || !(Number(vitals.maxHp) > 0)) return '未知';
    return `${vitals.down ? 0 : Math.round(Number(vitals.hp) || 0)}/${Math.round(Number(vitals.maxHp))}`;
}

export const STAMINA_OVERDRAWN = '主角体力透支，头晕乏力，难以继续行动';

// dateMode：本聊天已捕捉状态栏日期，体力归零不强制入睡，改为提示透支（替换「很疲惫」一句）。
export function describeProtagonist(bars, { shortfall = false, vitals = null, dateMode = false } = {}) {
    const notes = [];
    const health = healthStatus(vitals);
    if (health === '倒下') notes.push('主角已倒下，无法行动');
    else if (health !== '正常') notes.push(`主角处于${health}状态`);
    if (dateMode && bars.stamina <= 0) notes.push(STAMINA_OVERDRAWN);
    else if (bars.stamina < STAMINA_LOW) notes.push('主角很疲惫，动作迟缓');
    // 压力转换后或撑到极限时，改写对应状态句（只有 rev ≥ 2 的楼会写出这些字段）。
    const strain = strainSentence('主角', bars);
    if (strain) notes.push(strain);
    else if (bars.stress > STRESS_HIGH) notes.push('主角压力很大，容易烦躁');
    const out = notes.length ? `当前${notes.join('；')}，正文需写出这一点。` : '';
    return out + (shortfall ? '当前主角钱不够，买不起刚才想买的东西，正文需写出这一点。' : '');
}

// 维度组合描述：小表，不穷举（§5.1）。
export function describeCombination(dims) {
    const favor = Number(dims.好感) || 0;
    const trust = Number(dims.信任) || 0;
    const know = Number(dims.了解) || 0;
    const notes = [];
    if (favor > 25 && trust <= 0) notes.push('喜欢但仍有防备');
    if (favor < 0 && trust > 25) notes.push('不喜欢主角但信得过');
    const grudge = grudgeTier(dims.芥蒂);
    if (grudge) notes.push(`对主角心存芥蒂（${grudge}）`);
    if (know < 0) notes.push('对主角有误解');
    else if (know > 50) notes.push('很了解主角，但未必知道主角的近况和已掌握的情报');
    return notes.length ? `（${notes.join('，')}）` : '';
}

function breakthroughHint(character, text) {
    const favor = Number(character.dims.好感) || 0;
    const gate = FAVOR_GATES.find((g) => g === favor && !character.unlocked.includes(gateKey(g)));
    return gate === undefined ? '' : text;
}

// 亲密门槛（§5.4）：欲望 >25，或好感 >50 且信任 >25，满足其一即放行；都不满足时要求拒绝或回避。
// 恋爱对象沿用原逻辑；非恋爱对象只认欲望（亲人 >50，其余 >25）。不传 role 时按恋爱对象。
export function intimacyAllowed(dims, { romance = true, kin = false } = {}) {
    const desire = Number(dims.欲望) || 0;
    if (!romance) return desire > (kin ? 50 : 25);
    if (desire > 25) return true;
    return (Number(dims.好感) || 0) > 50 && (Number(dims.信任) || 0) > 25;
}

// forced：该角色已开「亲密门槛豁免」，门槛未达时不再要求拒绝，改用 intimacyForced。
// drunk：该角色挂着「醉酒」状态时不拦，改写醉后亲密的态度约束（酒醒后由正文按好感、芥蒂标签结算）。
export const INTIMACY_DRUNK = '醉酒中可能发生亲密行为，但并非出于好感；酒醒后按当前关系阶段与芥蒂程度反应，可能后悔、尴尬或生气。';
// 相爱相杀：好感为负却已过亲密门槛（欲望够高）时，补一句覆盖负向阶段文案里的「拒绝接触」。
export const INTIMACY_LOVE_HATE = '虽然敌视主角，却抵挡不住对主角的欲望，可能在对峙或争执中发生亲密接触；事后敌意不减。';
// 好感为负且未过门槛时，阶段文案已写明排斥，不再重复拒绝句。
function intimacyNote(character, { nsfw, intimacyGate, forced, role, drunk }, text, forcedText) {
    if (!nsfw || !intimacyGate) return '';
    const hostile = (Number(character.dims.好感) || 0) < 0;
    if (intimacyAllowed(character.dims, role)) return hostile ? INTIMACY_LOVE_HATE : '';
    if (forced) return forcedText;
    if (drunk) return INTIMACY_DRUNK;
    return hostile ? '' : text;
}

export const INTIMATE_TAG_LINE = `[igs-stat:intimate|角色名|${INTIMATE_LEVELS.join('/')}]（发生亲密行为时写：轻＝亲吻、爱抚，中、重按激烈程度区分；对象是无名者或多人时，角色名写群体）`;
export const DESIRE_TAG_LINE = '[igs-stat:desire|角色名|上升/下降]（欲望是对主角的身体吸引；只在正文明确写出角色对主角本人动了心思时上升，被冒犯、兴致被打断、遭冷落时下降；不因穿着、外貌或意外接触而写，尴尬、回避不写）';
// 低频标签按需出现：有恋爱对象时才给「恋爱结束」，有近期可退的信任下降、芥蒂上升时才给「误会解除」。
export const ROMANCE_END_TAG_LINE = '[igs-stat:romance|角色名|结束]（恋爱关系真正结束、角色已放下这段感情时写一次，如分手后释怀、和平离婚、约定做回朋友；吵架、冷战、暂时分开、赌气说分手、仍在挽回或仍有留恋时不写）';
// 吸血、歌唱、发情只对持有相关特质的人有结算，有人持有时才给。
export const TRAIT_WORD_TAG_LINE = '[igs-stat:event|角色名|吸血/歌唱/发情]（正文有吸血、歌唱、发情的描写时写一次）';
const TRAIT_WORD_HOLDERS = Object.freeze(['吸血鬼', '血仆', '人鱼之歌', '兽人']);
export const CLEAR_TAG_LINE = '[igs-stat:clear|角色名]（误会澄清、真相大白时写；误会仍在、只是道歉或暂时和好时不写）';

function conditionalTagLines(state, opts) {
    const entries = Object.entries(state.characters || {});
    const lines = [];
    if (entries.some(([name, c]) => isRomance(c, name, opts.romanceSeen))) lines.push(ROMANCE_END_TAG_LINE);
    if (entries.some(([, c]) => Array.isArray(c && c.recentHurts) && c.recentHurts.length)) lines.push(CLEAR_TAG_LINE);
    const cat = traitCatalogOf(opts.traits, opts.nsfw);
    if (['主角', ...entries.map(([n]) => n)].some((n) => TRAIT_WORD_HOLDERS.some((id) => hasTrait(state, cat, n, id)))) lines.push(TRAIT_WORD_TAG_LINE);
    return lines;
}

// 有人撑到极限时才给转换标签与压力来源写法。
function strainTagLines(state) {
    const all = [state.protagonist && state.protagonist.bars, ...Object.values(state.characters || {}).map((c) => c && c.bars)];
    if (all.some((bars) => stressLimitActive(bars))) return [BREAK_TAG_LINE];
    return all.some((bars) => bars && !bars.strain && (Number(bars.stress) || 0) >= STRESS_EXTREME) ? [STRESS_SOURCE_TAG_LINE] : [];
}

// NPC 的体力与压力（第五点六节定稿措辞）：数值正常时不写；压力转换后或撑到极限时改写状态句；痴迷的角色另写念念不忘。
export const NPC_TIRED = '很疲惫，动作变慢，容易走神';
export const NPC_EXHAUSTED = '体力耗尽，撑不住了，需要立刻休息';
export const NPC_STRESSED = '有心事，可能睡不好、容易烦躁';
export const NPC_STRESS_EXTREME = '精神极度紧张，一点小事就可能失态';
// 称呼：在场角色目前怎么叫主角；旁人在场且记了人前叫法时用人前的。没有记录返回空串。
export function addressNote(character, crowd) {
    const a = character && character.address && typeof character.address === 'object' ? character.address : null;
    const word = a ? ((crowd && a.public) || a.private || '') : '';
    return word ? `目前叫主角「${word}」${crowd ? '，人前视场合与性格决定是否加敬称' : ''}。` : '';
}
function staminaNote(character, name) {
    const own = character.bars && typeof character.bars === 'object' ? character.bars : null;
    const notes = [];
    const stamina = Number(own && own.stamina);
    if (Number.isFinite(stamina) && stamina <= 0) notes.push(`当前${name}${NPC_EXHAUSTED}。`);
    else if (Number.isFinite(stamina) && stamina < STAMINA_LOW) notes.push(`当前${name}${NPC_TIRED}。`);
    const strain = strainSentence(name, own);
    const stress = Number(own && own.stress) || 0;
    if (strain) notes.push(`当前${strain}。`);
    else if (stress >= STRESS_EXTREME) notes.push(`当前${name}${NPC_STRESS_EXTREME}。`);
    else if (stress > STRESS_HIGH) notes.push(`当前${name}${NPC_STRESSED}。`);
    if (character.obsessed) notes.push(`${name}${OBSESSED_NOTE}。`);
    return notes.join('');
}

// 「我对TA」备注（设置开启时由调用方传入 heroNotes）：该角色有备注才附一句，空则不附。
function heroNoteText(name, notes, prefix = true) {
    const text = notes && typeof notes[name] === 'string' ? notes[name].trim().replace(/[。.]+$/, '') : '';
    return text ? `${prefix ? '主角对其：' : ''}${text}。` : '';
}

export const HERO_TAG_LINE = '[igs-stat:my|角色名|好感/信任/了解/芥蒂/欲望|上升/下降|{{强度}}]（记主角自己对该角色的感情变化，只在正文写出主角的想法或选择时写）';
export const HERO_PRESENT_RULE = '主角的心理与主动举动须符合上面写的主角态度；用户输入中主角的言行与此不符时，以用户输入为准。';

// 主角视角的组合描述，写法同 describeCombination。
function describeHeroCombination(dims) {
    const favor = Number(dims.好感) || 0;
    const trust = Number(dims.信任) || 0;
    const know = Number(dims.了解) || 0;
    const notes = [];
    if (favor > 25 && trust <= 0) notes.push('喜欢但仍有防备');
    if (favor < 0 && trust > 25) notes.push('不喜欢但信得过');
    else if (trust > 50) notes.push('信得过');
    if (grudgeTier(dims.芥蒂)) notes.push('心里有疙瘩');
    if (know < 0) notes.push('对其有误解');
    else if (know > 50) notes.push('很了解对方');
    return notes.length ? `（${notes.join('，')}）` : '';
}

// 主角对其的态度句：五项全为 0 时不附；角色单恋较深而主角好感不高时补一句不接受表白。
function heroFeelingText(name, c, opts) {
    const dims = heroDimsOf(c, { nsfw: opts.nsfw });
    if (!['好感', '信任', '了解', '芥蒂', '欲望'].some((k) => Number(dims[k]))) return '';
    const favor = Number(dims.好感) || 0;
    return `主角对其：${stageOf(favor).name}${describeHeroCombination(dims)}。${(Number(c.dims.好感) || 0) > 50 && favor <= 25 ? '主角目前不会接受其表白。' : ''}`;
}

// 开战规则段：数值系统没自定义 combat 段时，战斗页自定义的规则提示词（combatRule.rulePrompt）代替默认模板；两者都自定义以数值系统的为准。
// 频率行、冷却去行与同层单对决提示由 combatRule.settings 决定，没有传入时原样输出。
function combatSegmentText(prompts, opts, diagnostics) {
    const rule = opts.combatRule;
    const statsCustom = Boolean(opts.prompts && typeof opts.prompts.combat === 'string' && opts.prompts.combat.trim());
    const customRule = rule && !statsCustom && typeof rule.rulePrompt === 'string' && rule.rulePrompt.trim() ? rule.rulePrompt : '';
    const text = customRule || fillTemplate(prompts.combat, {}, diagnostics);
    return rule && rule.settings ? applyCombatRuleModifiers(text, rule.settings) : text;
}

// opts：{ prompts, disabled, stageText, present, check, mandates, shortfall, nsfw, intimacyGate, vitals,
//         walletExtra（战斗侧积分净流水）, currency（物品表货币快照）, perceptionLine, sheetLines: [{ name, rank, strong, bonus }], manualRoll,
//         dice: D&D 正文检定输入（check-rolls 的 checkRollsVars 入参），cocDice: CoC 正文检定输入（cocRollsVars 入参）,
//         combatOn, partyLines, dateRegex（日期正则原文，空或非法则不算日期模式）, heroNotes（「我对TA」备注，未开启注入时不传） }
// 隐藏模式（只留好感度相关功能）：标签段只保留关系类与体力、压力、金钱标签，其余标签行与失去内容的小标题一并去掉。
const FAVOR_ONLY_KINDS = new Set(['start', 'startfix', 'favor', 'trust', 'grudge', 'know', 'event', 'gift', 'address', 'my', 'desire', 'stamina', 'money', 'stress']);
// 隐藏模式下整段不发的数值段：感知、声望、状态、检定、骰子、战斗、主角团。
const FAVOR_ONLY_OFF_SEGMENTS = Object.freeze(['perception', 'fame', 'status', 'check', 'dice', 'combat', 'party']);
export function favorOnlyTagText(text) {
    const kept = String(text).split('\n').filter((line) => {
        const kinds = [...line.matchAll(/\[igs-stat:([a-z]+)/g)].map((m) => m[1]);
        return !kinds.length || kinds.some((kind) => FAVOR_ONLY_KINDS.has(kind));
    });
    const isHeader = (line) => /[：:]$/.test(line) && !/^\s*[\[\-【]/.test(line);
    return kept.filter((line, k) => !isHeader(line) || (k + 1 < kept.length && !isHeader(kept[k + 1]))).join('\n');
}
const favorOnlyTags = (opts, text) => (opts.favorOnly ? favorOnlyTagText(text) : text);

export function buildStatsPrompt(state, opts = {}) {
    const diagnostics = [];
    const prompts = { ...DEFAULT_STAT_PROMPTS, ...(opts.prompts || {}) };
    const stageText = { ...DEFAULT_STAGE_TEXT, ...(opts.stageText || {}) };
    const platonicText = { ...DEFAULT_STAGE_TEXT_PLATONIC, ...(opts.stageTextPlatonic || {}) };
    const disabled = new Set(opts.disabled || []);
    if (opts.favorOnly) FAVOR_ONLY_OFF_SEGMENTS.forEach((id) => disabled.add(id));
    const bars = state.protagonist.bars;
    const parts = [];
    const push = (id, text) => { if (!disabled.has(id) && text) parts.push({ id, text }); };
    push('protagonist', fillTemplate(prompts.protagonist, {
        积分: walletBalance(bars, opts.walletExtra),
        金钱: opts.currency?.ready ? opts.currency.balance : '未知',
        剧情货币: opts.currency?.ready ? `${opts.currency.balance}${opts.currency.name}` : opts.currency?.name ? `未知（${opts.currency.name}）` : '未定',
        状态描述: describeProtagonist(bars, { shortfall: opts.shortfall, vitals: opts.vitals, dateMode: Boolean(compileCaptureRegex(opts.dateRegex).regex && state.clock && state.clock.lastDate) }),
    }, diagnostics));
    // 声望：本聊天开了声望条才注入（fameBars 由调用方从聊天级目录传入）。
    const fame = fameLines(state, opts.fameBars, { present: opts.present || [] });
    if (fame.length) push('fame', fillTemplate(prompts.fame, { 声望: fame.join('\n') }, diagnostics));
    if (opts.perceptionLine) push('perception', fillTemplate(prompts.perception, { 感知档位: opts.perceptionLine }, diagnostics));
    const present = (opts.present || []).filter((name) => state.characters[name]);
    const heroLineOf = (name, c) => {
        const feeling = opts.heroFeelings ? heroFeelingText(name, c, opts) : '';
        return feeling + heroNoteText(name, opts.heroNotes, !feeling);
    };
    if (present.length) {
        push('present', present.map((name) => {
            const c = state.characters[name];
            const rawStage = stageOf(c.dims.好感).name;
            // 非恋爱对象（含亲人）：四档正向阶段改用去恋爱化的文案；亲密门槛按身份区分。
            const romance = isRomance(c, name, opts.romanceSeen);
            const role = { romance, kin: hasTrait(state, traitCatalogOf(opts.traits), name, 'kin') };
            const text = !romance && Object.hasOwn(DEFAULT_STAGE_TEXT_PLATONIC, rawStage) ? platonicText[rawStage] : stageText[rawStage];
            const stage = !romance && rawStage === '深爱' ? (role.kin ? '至亲' : '至交') : rawStage;
            return fillTemplate(prompts.present, {
                角色: name, 阶段: stage, 阶段文案: text || '', 组合描述: describeCombination(c.dims),
                突破提示: breakthroughHint(c, romance ? prompts.breakthrough : prompts.breakthroughPlatonic), 亲密约束: intimacyNote(c, { ...opts, role, forced: (opts.forcedNames || []).includes(name), drunk: hasStatus(state, opts.statusCat, name, '醉酒') }, prompts.intimacy, prompts.intimacyForced),
            }, diagnostics) + staminaNote(c, name) + heroLineOf(name, c) + addressNote(c, present.length > 1);
        }).concat(prompts.presentRule ? [fillTemplate(prompts.presentRule, {}, diagnostics)] : []).concat(opts.heroFeelings ? [HERO_PRESENT_RULE] : []).join('\n'));
    }
    // 状态（B 批）：只给在场角色；来源与单条开关由 statusPromptLines 把关，旧特质注入五项并入此段。opts.statusCat 为 { statuses }，特质读 opts.traits。
    const statusLines = statusPromptLines(state, { ...(opts.statusCat || {}), traits: opts.traits, nsfw: opts.nsfw }, present);
    if (statusLines.length) push('status', fillTemplate(prompts.status, { 状态: statusLines.join('\n') }, diagnostics));
    if (opts.check) {
        const ck = opts.check;
        const threshold = ck.threshold ?? ck.target;
        push('check', fillTemplate(prompts.check, {
            技能: ck.skill, 难度: ck.difficulty && ck.difficulty !== '普通' ? `（${ck.difficulty}）` : '',
            明细: ck.detail || `1d100=${ck.roll}，需≤${threshold}`, 点数: ck.roll, 目标: threshold, 结果: ck.outcome || ck.tier,
        }, diagnostics));
    }
    const dice = [];
    if (!opts.check && opts.manualRoll) dice.push(fillTemplate(prompts.diceManual, {}, diagnostics));
    // 用户没覆盖 dice 段时，CoC 用百分骰模板，其余用 d20 模板。
    const cocVars = opts.cocDice ? cocRollsVars(opts.cocDice) : null;
    const d20Vars = !cocVars && opts.dice ? checkRollsVars(opts.dice) : null;
    if (cocVars) dice.push(fillCheckRolls(opts.prompts && opts.prompts.dice ? prompts.dice : COC_CHECK_ROLLS_TEMPLATE, cocVars));
    else if (d20Vars) dice.push(fillCheckRolls(prompts.dice, d20Vars));
    if (dice.length) push('dice', dice.join('\n'));
    const heroTags = (text) => {
        if (!opts.heroFeelings) return text;
        const line = opts.nsfw ? HERO_TAG_LINE : HERO_TAG_LINE.replace('/欲望', '');
        const rule = text
            .replace('一时的情绪、因他人而起的情绪、主角自己的心意都不写。', '一时的情绪、因他人而起的情绪都不写；主角自己的心意用 my 标签记。')
            .replace('尚未针对主角的误会，以及主角自己的心意，都不写。', '尚未针对主角的误会都不写；主角自己的心意用 my 标签记。');
        return rule.includes('\n生活（') ? rule.replace('\n生活（', `\n${line}\n生活（`) : `${rule}\n${line}`;
    };
    // 战斗扩展没开时，默认标签段里的战斗标签（rel、stat、heal）不发；用户改写过标签段则按其原文。
    const tagsTemplate = !opts.combatOn && prompts.tags === DEFAULT_STAT_PROMPTS.tags ? BASE_PROMPTS.tags : prompts.tags;
    push('tags', favorOnlyTags(opts, fillTemplate(heroTags(tagsTemplate), {
        好感档位: FAVOR_PROMPT_GROUPS.map((g) => `${g.label}：${g.words.join('/')}`).join('；'), 压力强度: STRESS_STRENGTHS.join('/'), 强度: FAVOR_STRENGTHS.join('/'), 好感强度: FAVOR_STRENGTHS.join('/'), 体力档位: STAMINA_EVENTS.join('/'), 金钱档位: MONEY_TIERS.join('/'), 伤势档位: HURT_TIERS.join('/'),
    }, diagnostics) + [...conditionalTagLines(state, opts), ...fameTagLines(opts.fameBars), ...strainTagLines(state), STATUS_TAG_LINE(opts.worlds)].map((line) => `\n${line}`).join('') + (opts.nsfw ? `\n${DESIRE_TAG_LINE}` : '') + (opts.nsfw && opts.intimateCost && opts.intimateCost !== 'off' ? `\n${INTIMATE_TAG_LINE}` : '')));
    if (opts.combatOn) push('combat', combatSegmentText(prompts, opts, diagnostics));
    const party = (opts.partyLines || []).filter(Boolean);
    if (opts.combatOn && party.length) push('party', fillTemplate(prompts.party, { 同伴: party.join('\n') }, diagnostics));
    const mandates = (opts.mandates || []).filter(Boolean);
    if (mandates.length) push('mandates', fillTemplate(prompts.mandates, { 事项: mandates.join('；') }, diagnostics));
    return { content: parts.map((p) => p.text).join('\n'), segments: parts, diagnostics };
}

// 强制事项（§9）：由上一楼结算标记推出。
// fame：本聊天仍开着声望时才带上一楼声望归零、满格的强制事项。
export function mandatesFromFlags(flags = {}, vitals = null, { fame = false } = {}) {
    const out = [];
    if (fame && Array.isArray(flags.fame)) out.push(...flags.fame.filter((t) => typeof t === 'string' && t));
    if (flags.battle) out.push(`刚才的战斗结果为【${flags.battle.outcome}】，按此写出战斗结局，不得改判`);
    if (flags.work) out.push(`刚才的打工结果为【${flags.work.tier}】${flags.work.income ? `，收入档位${flags.work.income}` : '，没有收入'}`);
    if (flags.forcedRest) out.push('主角体力耗尽，写出主角昏睡或休息');
    // 关键事件大失败：只在紧接着的下一楼出现一次（flags 来自上一楼）。
    if (flags.keyFumble && flags.keyFumble.event) out.push(`刚才的${flags.keyFumble.event}出了岔子，接下来的正文需体现`);
    if (Array.isArray(flags.stageUp) && flags.stageUp.length) out.push(`${flags.stageUp.join('、')}与主角的关系近了一档，合适时可以改口`);
    if (flags.coldWar) {
        for (const n of flags.coldWar.start || []) out.push(`${n}与主角开始冷战，可以改回生分的叫法`);
        for (const n of flags.coldWar.end || []) out.push(`${n}与主角和好了，可以叫回原来的称呼`);
    }
    if (Array.isArray(flags.expenseShort) && flags.expenseShort.length) out.push(`这一期的${flags.expenseShort.join('、')}没有付上`);
    if (flags.landmine) { const line = landmineMandate(flags.landmine); if (line) out.push(line); }
    if (healthStatus(vitals) === '倒下') out.push('主角已倒下，写出被救、被俘或醒来的情节');
    return out;
}
