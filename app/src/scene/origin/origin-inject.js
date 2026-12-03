// Origin 系统核心 · 注入文本。
// 来源：vicliaaa/origin-sillytavern v1.5 的 buildInjection / onPromptReady（作者已授权移植）。提示词原文逐字照搬，作者调过服从率。
// 与原插件的唯一差别：到期判定与成就检查已在回放里做完，这里只读；pendingUse / pendingEvent 由账本按「本轮输入」算出后传入。
import { allowNewTask, tRemain } from './origin-apply.js';
import { econStrategyOf, personaOf, statUnitHint } from './origin-state.js';

// view：{ st(回放状态), world, direction, pendingUse[], pendingEvent[] }；turn：提示词生成时已有的 AI 楼数。
export function buildInjection(view, s, turn) {
    const st = view && view.st;
    if (!st) return '';
    if (st.paused) return '';
    const world = view.world || '';
    const direction = view.direction || '';
    const pendingUse = view.pendingUse || [];
    const pendingEvent = view.pendingEvent || [];
    const active = st.tasks.filter((t) => t.status === 'active');
    let out = '【Origin 状态】' + (s.sysName && s.sysName !== 'Origin' ? '（系统名：' + s.sysName + '）' : '') + '\n';
    const _host = (s.bindTo && s.bindTo !== '宿主') ? s.bindTo : '';
    const _econ = econStrategyOf(s);
    const _autoEcon = !!_econ;
    if (_host) out += '★本系统绑定的是角色【' + _host + '】，不是宿主(user)。任务/积分/属性/成就都属于 ' + _host + '；请让 ' + _host + ' 像突然获得金手指系统的主角那样思考、并主动完成系统任务。宿主(user)是旁观者或其他在场角色，系统不向 user 派任务、也不对 user 说话（除非 user 正在扮演 ' + _host + '）。\n';
    out += '世界：' + (world || '未设定') + '\n';
    out += '积分：' + st.points + ' ｜ 等级 Lv.' + st.level + '\n';
    if (st.stats.length) out += '属性：' + st.stats.map((x) => x.name + x.val).join(' ') + '\n';
    if (st.perks && st.perks.length) out += (_host || '宿主') + '已开启的权限/特权（永久有效）：' + st.perks.map((k) => k.name + (k.desc ? '（' + k.desc + '）' : '')).join('；') + '\n';
    if (st.skills && st.skills.length) out += (_host || '宿主') + '已掌握的技能（永久持有，写剧情时要体现它们在起作用）：' + st.skills.map((k) => k.name + (k.desc ? '（' + k.desc + '）' : '')).join('；') + '\n';
    const fmtT = (t) => { const rem = tRemain(t, turn); return '  [' + t.type + '#' + t.id + '] ' + t.title + '（进度' + (t.progress || 0) + '%' + (rem !== null ? ('，剩' + Math.max(0, rem) + '回合') : '') + '）｜要求:' + (t.cond || '—') + (t.reward ? '｜奖:' + t.reward : '') + (t.penalty ? '｜罚:' + t.penalty : '') + '\n'; };
    const _primary = _host || '宿主';
    const _mine = active.filter((t) => (t.owner || '宿主') === _primary);
    const _theirs = active.filter((t) => (t.owner || '宿主') !== _primary);
    out += (_host ? ('【' + _host + '】') : '宿主(user)') + '的进行中任务：\n';
    if (_mine.length) { for (const t of _mine) out += fmtT(t); } else out += '  （暂无）\n';
    if (_theirs.length) { out += '系统给角色布置的任务（请让对应角色在剧情里自己朝这些目标行动、推进，不需要宿主指挥）：\n'; for (const t of _theirs) out += '  【给' + t.owner + '】' + fmtT(t).replace(/^\s+/, ''); }
    if (s.mods.bag && st.bag && st.bag.length) out += (_host || '宿主') + '背包：' + st.bag.map((b) => b.name + '×' + (b.count || 1)).join('，') + '\n';
    if (_autoEcon && s.mods.shop && st.shop && st.shop.length) out += '商城（可花积分买，当前积分' + st.points + '）：' + st.shop.slice(0, 8).map((x) => x.name + '(' + x.price + ')').join(' ／ ') + '\n';
    if (pendingUse.length) out += '【本回合宿主动作】' + pendingUse.map((u) => '使用了道具「' + u.name + '」' + (u.desc ? '（' + u.desc + '）' : '')).join('；') + '——请让剧情与角色对此作出合理反应。\n';
    if (pendingEvent.length) out += '【本回合系统事件】' + pendingEvent.join('；') + '——请把它自然写进正文（系统播报口吻，或让剧情直接呈现）。\n';
    if (s.mods.shop && s.shopRefresh > 0 && (turn - (st.lastShopTurn || -99)) >= s.shopRefresh) out += '【商城可更新】本回合请在数据块用『新商品|名称|价格|说明|效果』提供 2-3 个贴合当前世界观与宿主玩法方向的新商品（可替换旧的）。\n';
    if (s.mods.gacha && s.gachaRefresh > 0 && (turn - (st.lastGachaTurn || -99)) >= s.gachaRefresh) out += '【奖池可更新】本回合请在数据块用『新奖品|名称|稀有度|权重|说明|效果』给出 3-5 个贴合当前世界观与宿主玩法方向的奖品，整套替换奖池。\n';

    out += '\n【本回合规则】\n';
    out += '0. 【逐条核对】写完正文后，先核对上方每个进行中任务，并在数据块为每个进行中任务写一行『进度|任务id|百分比|依据』（无进展则百分比照旧、依据写『本回合无进展』），不可漏项；本回合出现的积分变动、获得物品、系统新任务也必须落到对应行。每回合末尾必须输出 <origin> 数据块。\n';
    out += _host
        ? '1. 依据本回合正文实际发生的事更新任务进度或判定完成/失败；据实判定，没发生的进展不要写。请让 ' + _host + ' 主动推进并完成自己的任务，条件达成即刻输出『完成|任务id』并将进度给到 100（同回合发布亦可同回合完成），禁止为拉长节奏故意压低进度或拖延。\n'
        : '1. 依据本回合正文实际发生的事更新任务进度或判定完成/失败；据实判定，没发生的进展不要写，禁止替宿主(user)自动完成任务。条件达成即刻输出『完成|任务id』并将进度给到 100（同回合发布亦可同回合完成），禁止为拉长节奏故意压低进度或拖延。\n';
    const allow = allowNewTask(st, s, turn);
    if (s.taskSource === 'manual') {
        out += '2. 本回合不要自动发任务（宿主设为只手写）。\n';
    } else if (allow) {
        if (active.length === 0) {
            out += '2. 当前没有任何任务：请在本回合、或最迟下一回合，发起 1 个能把宿主带入这个世界目标的开场任务（优先主线），不要一直不发。';
        } else {
            out += '2. 允许发新任务：若当前剧情合适，可发起 1 个贴合此刻情节的新任务（主线/支线/日常）；若不适合也可以不发。';
        }
        if (direction) out += '宿主希望的任务方向：' + direction + '（尽量贴合，同时贴合当前剧情）。';
        out += '\n';
    } else {
        out += '2. 本回合不要发新任务（未到频率或尚有主线/支线未完成）。\n';
    }
    if (s.fourthWall > 0) out += '3. 第四面墙：有约 ' + s.fourthWall + '% 的概率，系统可短暂打破第四面墙做一句元叙事吐槽，其余时候照常演，不要每次都破。\n';
    else out += '3. 不要打破第四面墙。\n';
    out += '4. 系统说话风格：' + personaOf(s) + '\n';
    if (_autoEcon) out += '· ' + (_host || '宿主') + '动用系统的策略：' + _econ + '积分不够就不买。要做时在数据块报告：买|商品名 ／ 抽奖 ／ 用道具|名称。\n';
    out += '5. 若' + (_host || '宿主(user)') + '在正文里直接对系统说话或提问（如『系统，…』），系统要用上面的说话风格回应；可以解释任务、给提示、调侃、回应请求或商量；但不得替其做决定，任何积分/属性/任务的实际变动仍必须走下面的数据块。\n';
    out += '6. 奖励是对宿主有利的（加积分/加属性/加好感/给道具/给技能/开权限等，技能写 技能：名称、权限写 权限：名称）；失败惩罚才是不利的，禁止把不利内容写进奖励栏。\n';
    out += statUnitHint(s) + '\n';
    out += '7. 失败惩罚可以是扣积分、掉属性、失去道具、触发不利事件或限时未达成的后果，按剧情自由选，不必总是扣好感，也允许无惩罚。\n';
    if (s.rewardPref) out += '8. 奖励偏好：' + s.rewardPref + '。\n';
    if (s.penaltyPref) out += '9. 惩罚偏好：' + s.penaltyPref + '。\n';

    if (s.limitMax > 0) out += '给任务设时限时，请在 ' + s.limitMin + '-' + s.limitMax + ' 回合之间按轻重浮动取值，不要每次同数；不紧急的任务可留空。\n';
    out += '\n【输出】在回复最末尾另起一行输出数据块（不属于正文、不计字数、不影响文风；标签必须原样写 <origin> 与 </origin>，块内不加小标题或项目符号，每行首栏须为下列关键字）：\n';
    out += '<origin>\n';
    out += '进度|任务id|新百分比0-100|一句依据（仅更新上方已有任务）\n';
    out += '完成|任务id\n';
    out += '失败|任务id\n';
    out += '新任务|类型:主线或支线或日常|标题:…|描述:…|条件:…|奖励:积分100 魅力+2|惩罚:…（可空）' + (s.limitMax > 0 ? ('|时限:' + s.limitMin + '-' + s.limitMax + '的整数') : '') + '|对象:宿主或角色名（默认宿主）\n';
    out += '（正文发布新任务时必须用『新任务|...』创建，不能用『进度|』代替；各字段按「标签:值」写，缺项整段不写，描述与条件中不得含 |。）\n';
    out += '积分|+N或-N|理由　（凡发放或扣除积分须同步写此行，面板以数据块为准，正文余额须与面板一致）\n';
    out += '属性|名称|+N或-N\n';
    out += '技能|名称|一句说明　（永久持有，别写成获得|）\n';
    out += '权限|名称|一句说明　（开启权限/特权/称号时用，永久持有）\n';
    out += '播报|一句系统口吻的话（按上方说话风格）\n';
    if (_host && s.mods.chat !== false && s.rpChat !== 'manual') out += '私聊|系统 或 ' + _host + '|一句话　（' + _host + ' 与系统私聊，不进正文；2-4 行交替，没说不写）\n';
    if (s.mods.bag) { out += '获得|名称|数量　（获得物品时）\n'; out += '用道具|名称　（消耗背包物品时自动扣除）\n'; }
    if (_autoEcon) { out += '买|商品名　（花积分从商城购买，自动进背包）\n'; if (s.mods.gacha) out += '抽奖　（花积分抽一次，结果自动进背包）\n'; }
    if (s.mods.ach) out += '成就|名称|一句描述（罕见高光才发，别滥发）\n';
    out += '新商品|名称|价格(整数)|说明|数值效果(可空)　（仅收到『商城可更新』时用；参考价：日常 20-60，稀有 100-200，特权 200-400）\n';
    if (s.mods.gacha) out += '新奖品|名称|稀有度(N/R/SR/SSR/UR)|权重(整数)|说明|数值效果(可空)　（仅收到『奖池可更新』时用，一次 3-5 个；积分奖品不超过抽奖价 ' + s.drawCost + ' 的两倍）\n';
    out += '</origin>\n';
    out += '约束：任务id 只能填上方列出的数字，禁止自编；无对应项不写该行；仅当没有任何进行中任务且本回合无任何变动时，才输出 <origin>无</origin>。\n';

    return out;
}

// 原插件 onPromptReady：永远放在提示词的最后一条（垫尾之后），模型对末尾指令的服从率最高。
export function injectInto(chat, text) {
    if (!Array.isArray(chat) || !text) return false;
    chat.push({ role: 'system', content: text });
    return true;
}
