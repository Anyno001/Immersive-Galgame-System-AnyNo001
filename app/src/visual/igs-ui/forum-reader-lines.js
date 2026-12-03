// 论坛体的插件自带点缀回帖词库，与登记提示词的文案。

export const FORUM_LINES = Object.freeze({
    // 抢楼类只在帖子开头那一楼用，后面的楼不再出现。
    // 网友的味道：全角标点连用（！！！？？……）、语气词、老梗方言、反讽、轻微冒犯；不用空格断句，不一句叠几个梗，
    // 不夸楼主、不安慰、不讲道理，不编带旁人反应的小段子。
    opening: Object.freeze(['前排', '沙发', '板凳', '蹲', '新帖？先占座', '这标题我进来了', '啊啊啊新帖', '标题党吧？', '先码再看', '又是编的吧', '冲冲冲', '前排吃瓜']),
    base: Object.freeze([
        'PO主继续', 'mark', '后续呢？', '坐等更新', '围观', '顶', '还有吗？', '然后呢然后呢', '看完这楼睡觉',
        '上班摸鱼看到这', '又更了！', '就更这么点？？', '真的假的', '这帖要火', '别太监啊！', '楼主编的吧？', '楼主你是不是很闲',
        '啊啊啊啊啊啊', '上班偷看的，不敢笑', '饭不吃了先看', '楼主写小说呢吧', '待会回来再看', '芜湖', '好家伙', '嗷嗷嗷嗷',
    ]),
    ellipsis: Object.freeze(['断在这里？？', 'PO主你出来！', '就这？下文呢', '别断啊啊啊啊', '卡在这里我睡不着了', '又断？？', 'PO主是不是故意的', '剩下的呢？', '急急急急急', '楼主你有病吧断这里', '等了一晚上就这……', '刷新八百遍了']),
    mood: Object.freeze(['这谁顶得住', '修罗场预定', '我先嗑为敬', '啊啊啊啊好甜', '我开始紧张了……', '气氛不对劲', '这都能忍？？', '嗑到了', '我人麻了', '我在床上打滚', '捂着嘴看完的', '楼主你别太离谱', '啊啊啊啊我不行了', '完犊子咯', '这什么抽象展开']),
    scene: Object.freeze(['时间跳得好快', '换场景了？', '中间发生了什么？？', '又跳？', '这是第二天了？', '我漏看了一楼？', '这是去哪了', '跳这么快，楼主赶时间啊']),
    long: Object.freeze(['好长，先码', '这楼好肥', '太长不看', '有没有课代表', '看到后面忘了前面……', '手机看这楼眼睛疼', '楼主你是不是闲得慌', '字好多啊啊啊']),
    image: Object.freeze(['有图有真相', '原图呢', 'PO主手别抖', '这角度……你在哪拍的', '糊了，重拍', '能放大吗？', '存了', 'P的吧？', '啥也看不清', '啊啊啊有图']),
    imageWitness: Object.freeze(['偷拍的吧', 'PO主危', '被发现你就完了', '你离得这么近？？', '拍这么清楚不怕被认出来', '楼主你不怕被打吗']),
    imageSelf: Object.freeze(['本人？', '晒图实锤', '楼主露脸了？', '自拍？', '这是能发的吗', '就这长相？（小声）']),
});

// 匿名版颜文字：只挑中性的（围观、发呆、点头、疑惑），不带强烈喜怒。
// 内置回帖以颜文字为主：约六成整条只发颜文字，约两成半句末缀一个，其余只发句子。
export const FORUM_KAOMOJI = Object.freeze([
    '( ﾟ∀。)', '(´ﾟДﾟ`)', '( ´_ゝ`)', '(｀・ω・)', '( ・_・)', '( ˙-˙ )', '(・∀・)', '( ´ー`)',
    '(　ﾟдﾟ)', '(ﾟーﾟ)', '( ´・ω・)', '(・ω・)', '( ˘•ω•˘ )', '(ーー;)', '( ´∀｀)', '(・_・;)',
]);
export const FORUM_KAOMOJI_TAIL_RATE = 25;
export const FORUM_KAOMOJI_ONLY_RATE = 60;

// 带 >>No. 指回附图那一楼的回帖。
export const FORUM_IMAGE_REF_LINES = Object.freeze(['原图呢', '求原图']);

// 板块名：按世界观取一个像样的，用户可在设置里改。
export const FORUM_BOARDS = Object.freeze({
    modern: '综合版1',
    ancient: '茶馆闲谈',
    fantasy: '酒馆告示板',
    scifi: '星网频道',
    horror: '怪谈版',
});
export const FORUM_BOARD_DEFAULT = '综合版1';

import { describePo, threadAt, titleAt } from './forum-reader-threads.js';

const TAG_FORMAT = '[igs-forum:帖子标题|楼主=角色名、{{user}}或「路人:身份」|角色名=代号|{{user}}=代号]';
const TAG_FORMAT_LOCKED = '[igs-forum:帖子标题|角色名=代号|{{user}}=代号]';
const TAG_FORMAT_SHORT = '[igs-forum:标题|楼主=…|名=代号]';
const TAG_FORMAT_SHORT_LOCKED = '[igs-forum:标题|名=代号]';
const CODE_NOTE = '代号是楼主在帖子里对别人的称呼（如 A、学姐、红衣服那个）';
const SWITCH_NOTE = '换人发帖时写 楼主=新的人；同一楼主只改标题时只写新标题';
const AUTO_NOTE = '可以按剧情换成另一个当事人发帖，两人交替讲述';

function pairText(settings) {
    const [a, b] = settings.posterPair || [];
    return a && b ? `${a}、${b}` : '两位当事人';
}

function fixedText(settings) {
    const raw = String(settings.posterFixed || '').trim();
    if (/^(user|\{\{\s*user\s*\}\})$/i.test(raw)) return '{{user}}';
    const witness = raw.match(/^路人\s*[:：]?\s*(.*)$/);
    if (witness) return `围观路人${witness[1].trim() ? `（${witness[1].trim()}）` : ''}`;
    return raw;
}

function posterLine(settings) {
    const poster = settings.poster;
    if (poster === 'fixed') return `楼主是${fixedText(settings)}，不要改`;
    if (poster === 'pair') return `楼主只在 ${pairText(settings)} 之间交替，${SWITCH_NOTE}`;
    return `楼主是发这个帖子的人，从剧中角色本人、{{user}}、围观路人里挑最有戏的一个；${AUTO_NOTE}；${SWITCH_NOTE}`;
}

// 已登记的事实一句话：当前帖（最近生效的帖子）；还有别的帖子就补一句。什么都没有时返回空串。
export function forumFactsText(data) {
    const current = threadAt(data, Infinity);
    if (!current) return '';
    const parts = [];
    const title = titleAt(current, Infinity);
    const po = describePo(current.po);
    parts.push(`当前帖：${po ? `楼主 ${po}` : '楼主未定'}${title ? `《${title}》` : ''}`);
    const alias = Object.entries(current.alias || {}).map(([key, name]) => `${key}=${name}`);
    if (alias.length) parts.push(`代号 ${alias.join('、')}`);
    const others = data.threads.filter((t) => t.id !== current.id).map((t) => `${describePo(t.po) || '楼主未定'}${titleAt(t, Infinity) ? `《${titleAt(t, Infinity)}》` : ''}`);
    if (others.length) parts.push(`另有帖子：${others.join('、')}`);
    return parts.join('；');
}

// 登记齐了（当前帖有标题和楼主）就可以折成一行索引。
export function forumRegistered(data) {
    const t = threadAt(data, Infinity);
    return Boolean(t && t.po && t.titles.length);
}

const REPLY_NOTE = `回帖规则（每轮正文末尾另起几行写 2–5 条）：
1. 格式：每行一条 [igs-reply:发言人|>回第几条|#原话片段|内容]（内容 ≤40 字）。发言人写「楼主」或路人代称（同一代称视为同一网友）；>回第几条（按出现顺序编号）与 #原话片段（引正文 2–12 字原话）不需要时直接省略该栏，不要留空写 ||。
2. 互动手法（严禁一片祥和、轮流捧场、夸楼主文笔/勇敢、替人总结或温柔安慰），每轮混用以下几种：
   - 抬杠挑刺：抓正文漏洞、前后矛盾或细节杠楼主，质疑真实性（编的吧、纯属剧本）；
   - 路人互掐：楼中楼意见分歧吵架、站队互怼、阴阳怪气、劝分不劝合；
   - 起哄整活：出馊主意、看热闹不嫌事大、钓鱼反串、跑题歪楼、显微镜抠细节、嫌更得少催更；
   - 楼主下场：楼主亲自回帖吐槽、嘴硬、破防、护短、回怼杠精、自嘲或补尴尬实情，不当礼貌客服；
   - 串帖认亲：偶尔由路人提一句隔壁帖（最多一条，不强求）。
3. 口吻贴合当前世界观：现代可用连用全角标点与随手语气词/尖叫；古风、奇幻或严肃题材用对应语境的起哄吐槽，不硬塞违和网络烂梗。表情写成（坏笑）（小声）不用方括号，不编旁人反应段子。
例：
[igs-reply:路人甲|等会，前面不是说你不熟吗怎么门禁密码都知道？编的吧]
[igs-reply:楼主|>1|那是上次帮拎东西顺手记的！少乱扣帽子]
[igs-reply:路人乙|>2|急了急了，楼上别拆穿，我赌明天楼主就去楼下蹲人]
[igs-reply:路人丙|#门外脚步声停了|停门口干嘛呢，楼主快把门反锁]`;
const replyLine = (settings) => (settings.replies === 'off' ? '' : REPLY_NOTE);

// 安科（安价）：开启后给 AI 的写法与常驻规则。mode 为 key（关键节点）或 every（每轮），off 返回空串。
export function forumAnkePromptText(mode, rule = '') {
    if (mode !== 'key' && mode !== 'every') return '';
    if (rule) return rule;
    const when = mode === 'every' ? '每一轮' : '仅在剧情走到关键节点、值得让网友替楼主拿主意的那一轮（由你判断，不必每轮都写）';
    return `【安科】${when}，在楼主回复 {{user}} 之后、正文最末另起一行写一个安科标签，四种形式按剧情轮换：
- [igs-anke:多数决|问题|选项1|选项2|…] 大方向分歧，3–4 个选项；
- [igs-anke:安价|问题|候选1|…] 一句台词、小动作或细节，写成网友回帖口吻，4–6 条；
- [igs-anke:征集|问题|点子1|…] 起名、送礼、写信等开放征集，网友随手提、长短不一，4–6 条；
- [igs-anke:判定|问题|判定对象|属性|成功线] 有成败风险的行动；判定对象写执行者（楼主、角色名或 {{user}}），属性从力量/敏捷/体质/智力/感知/魅力选一，成功线 30–80（CoC 1D100≤成功线为成功，越难越低），不写骰点结果。
提问要求：必须严格贴合楼主本人的性格、说话习惯与当下处境（如傲娇嘴硬甩锅、社恐慌张纠结、毒舌阴阳怪气、冷淡言简意赅、直球放狠话立规矩），不要不管谁发帖都写成千篇一律的「大家快来帮我选」模板腔，也不要写成「接下来该怎么办」这类旁白。
选项铁律：选项方向须真正分叉，至少留一个出格或作死但本世界可执行的选项（不标明是哪条，不写「其他」）；所有选项、候选与点子只写「当下即将采取的行动、开口的话或具体方案」，严禁预设未来走向、剧透结果或替剧情下定论（写「推门进去当面质问」，绝不写「推门进去质问，发现他其实有苦衷」；写「装睡糊弄过去」，绝不写「装睡成功蒙混过关」）。
互动与结算：有安科楼的那一轮，回帖里让两三个网友互相拉票（多数决票写成「投2」「2+1」）、嫌某个选项太作死、起哄怂恿选最离谱的那个，甚至为此吵起来。{{user}} 消息含【安价】【多数决】【征集】【判定】【检定】时，本轮第一段先由楼主用自己的口吻回应结果（认命、崩溃、得意或吐槽，一两句），再照结果推进，不许绕开或改写；判定失败须有实际代价，大成功与大失败要更夸张。`;
}

const PREV_SHOWN = 8;

// 上一轮的回帖列给 AI，本轮可以用 >上N 回其中一条；同一代称就是同一个网友，可以回来接着说。
export function forumPrevPromptText(settings, prev) {
    if (settings.replies === 'off' || !Array.isArray(prev) || !prev.length) return '';
    const list = prev.slice(0, PREV_SHOWN).map((r, i) => `${i + 1}.${r.who.startsWith('#') ? '路人' : r.who}：${r.text}`).join(' ');
    return `上一轮回帖：${list}。本轮回帖可接上轮继续聊：写 [igs-reply:发言人|>上第几条|内容] 回上轮对应楼（如 [igs-reply:路人丙|>上2|你吃瓜就吃瓜别带节奏]）；同一代称再次出场时，可顺着上轮没吵完的架、立过的 flag 或打脸细节继续追问、补刀或互怼；不必每条都接，1–2 条即可。`;
}

// 登记齐了：只留事实与改写入口，不再重复整段格式。
export function forumShortPromptText(settings, data) {
    const head = `【论坛体】正文以匿名论坛帖展示。已登记：${forumFactsText(data)}。仅需改动时在正文末尾写一行 ${settings.poster === 'fixed' ? TAG_FORMAT_SHORT_LOCKED : TAG_FORMAT_SHORT}，不写则沿用。${settings.poster === 'auto' ? `${AUTO_NOTE}；${SWITCH_NOTE}。` : `${posterLine(settings)}。`}`;
    const replies = replyLine(settings);
    return replies ? `${head}\n${replies}` : head;
}

// 设置里自填的提示词（非空）整段替换内置写法，登记前后都用它；留空用内置。
export function forumPromptFor(settings, data, registered) {
    if (settings.promptRule) return settings.promptRule;
    return registered ? forumShortPromptText(settings, data) : forumPromptText(settings, data);
}

export function forumDefaultPromptText(settings) {
    return forumPromptText({ ...settings, promptRule: '' }, null);
}

export function forumPromptText(settings, data) {
    const locked = settings.poster === 'fixed';
    const facts = forumFactsText(data);
    return [
        '【论坛体】本段正文会以匿名论坛帖的形式展示。仅在以下信息尚未确定或剧情需要改变时，在正文末尾写一行（不写则沿用已有）：',
        locked ? TAG_FORMAT_LOCKED : TAG_FORMAT,
        `${posterLine(settings)}；标题用楼主口吻；${CODE_NOTE}。${facts ? `已登记：${facts}。` : ''}`,
        replyLine(settings),
    ].filter(Boolean).join('\n');
}
