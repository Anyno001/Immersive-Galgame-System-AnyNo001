// 四方世界式「书记」副模型测绘提示词与骨架生成器：
// 严格复刻四方世界的网格拓扑法则（顺时针多边形区域、自动生墙、写实比例房间与窄走廊、铅笔暗房 hidden、
// 严丝合缝的人物站位 near/pose/look_at），同时针对 Galgame 八大世界观补充时代适配陈设提示。

import { DELTA_OBJECT, FEATURES, FLOORS, LIGHTS, MAP_OBJECT, OPENINGS, PLACE_KINDS } from './scene-map-schema.js';

const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

const SKELETON_NAMES = Object.freeze({
    areas: '区域',
    walls: '墙',
    openings: '门窗',
    features: '物件',
    lights: '光源',
    actors: '人物',
    notes: '注记',
    rumors: '传闻地标',
});

function enumText(vs) {
    const xs = vs.map(String);
    return xs.some(x => x === '' || x.includes('|')) ? xs.map(x => JSON.stringify(x)).join('|') : JSON.stringify(xs.join('|'));
}

function renderNode(s, defs, names, key) {
    if (Array.isArray(s.enum)) return enumText(s.enum);
    const name = key ? names[key] : undefined;
    switch (s.type) {
        case 'string': return 'str';
        case 'integer': return 'int';
        case 'number': return 'num';
        case 'boolean': return 'bool';
        case 'array': {
            const it = isObj(s.items) ? s.items : {};
            if (s.minItems === 2 && s.maxItems === 2 && it.type !== 'object') {
                const one = renderNode(it, defs, names);
                return `[${one},${one}]`;
            }
            return `[${name && it.type === 'object' ? defineNode(name, it, defs, names) : renderNode(it, defs, names)}]`;
        }
        case 'object':
            return name ? defineNode(name, s, defs, names) : renderBody(s, defs, names);
        default:
            return 'str';
    }
}

function renderBody(s, defs, names) {
    const ps = isObj(s.properties) ? s.properties : {};
    return `{${Object.entries(ps).map(([k, v]) => `"${k}":${renderNode(isObj(v) ? v : {}, defs, names, k)}`).join(',')}}`;
}

function defineNode(name, s, defs, names) {
    if (!defs.has(name)) {
        defs.set(name, '');
        defs.set(name, renderBody(s, defs, names));
    }
    return name;
}

export function scribeSkeleton(mode = 'full') {
    const schema = mode === 'delta' ? DELTA_OBJECT : MAP_OBJECT;
    const defs = new Map();
    const top = renderBody(schema, defs, SKELETON_NAMES);
    return [top, ...[...defs].map(([n, b]) => `${n} = ${b}`)].join('\n');
}

const WORLDVIEW_HINTS = Object.freeze({
    modern: '现代都市世界观：地面多用 wood / tile / asphalt / grass；门多用 door / sliding / double_door；常用陈设 counter、sofa、table_round、desk、chair、stool、bookshelf、shelf、fridge、vending、locker、streetlamp、car、parasol、planter、crosswalk、bike_rack、doormat、podium。切忌出现壁上火把、锻炉、骸骨堆、王座等中世纪地牢物。',
    ancient: '古代仙侠/古风世界观：地面多用 flagstone / wood / cobble / earth / water_shallow；门多用 double_door / sliding / archway / gate；常用陈设 zither_table、low_table、cushion、screen、incense、counter、table_square、bench、stool、bed、bookshelf、water_vat、stove、lantern、bamboo、rockery、plank_bridge、well。切忌出现汽车、冷藏柜、全息台、路灯。',
    fantasy: '西幻冒险世界观：地面多用 wood / flagstone / cobble / stone / cave / grass；常用陈设 counter、bar、table_long、table_round、bench、chair、stool、hearth、notice_board、barrel、crate、sacks、keg_rack、brazier、wall_torch、candelabrum、forge、weapon_rack、altar、statue、pillar、well、fountain、cart、market_stall、tent、campfire。',
    scifi: '科幻深空/赛博世界观：地面多用 deck / tile / asphalt；门多用 airlock / sliding；常用陈设 console、holo_table、server_rack、cryo_pod、reactor、counter、desk、chair、locker、pillar、grate。切忌出现干草堆、壁上火把、木推车。',
    apocalypse: '末日废土世界观：地面多用 asphalt / earth / mud / stone；常用陈设 barricade、barrel_fire、generator、wreck、rubble、tent、crate、barrel、sacks、fence、workbench、bed、cage。',
    taisho: '大正浪漫/和洋折衷世界观：地面多用 wood / tatami / cobble / flagstone；门多用 sliding / double_door / door；常用陈设 gramophone、low_table、cushion、sofa、table_round、chair、counter、bookshelf、screen、gas_lamp、sakura、torii_gate、lantern。',
    magic: '魔法学院/奥术高塔世界观：地面多用 stone / carpet / wood / flagstone；常用陈设 magic_circle、alembic、crystal、bookshelf、desk、chair、candelabrum、cauldron、altar、statue、pillar、rug、hearth、notice_board。',
    horror: '怪谈恐怖/旧病栋世界观：地面多用 tile / wood / stone / mud；常用陈设 gurney、wheelchair、iv_stand、curtain、locker、bed、desk、chair、wardrobe、cage、coffin、dead_tree、gravestone、rubble。',
});

const ROLE_TEXT = `你是跑团与视觉小说桌上的「测绘书记」。每轮剧情推进后，你根据本轮正文、地点与在场名单，把人物此刻所处的空间画成一张俯视建筑测绘平面图（像精细的手绘战术方格平面图）。所有数据用严格的 JSON 输出，程序会直接按你的多边形轮廓、门窗和家具坐标渲染水彩排线地图，因此坐标、尺寸、墙体衔接必须严丝合缝。`;

const MAP_RULES = `
# 测绘平面图规则

## 坐标系
- 上北下南，左西右东。x 向东增大，y 向南增大。一格 = 5 尺（约 1.5 米），一人占一格。
- 网格点从 (0,0) 到 (w,h)：区域轮廓 shape、门窗 openings、独立墙 walls 都画在整数网格点上。
- 格子 [x,y] 是以网格点 (x,y) 为左上角的方格（x 取 0..w-1，y 取 0..h-1）：物件 features、人物 actors、光源 lights、注记 notes 都放在格子里。
- 例：轮廓 [[2,1],[10,1],[10,7],[2,7]] 的房间占格子 x=2..9、y=1..6，北墙在 y=1，南墙在 y=7。北墙开一扇门写 at=[5,1]、width=1。

## 构图与写实尺度（拒绝千篇一律的大方框！）
- 严禁把所有室内都画成一个占满全图的单一大矩形！真实建筑应当由主次分明的多边形或大小不一的相邻房间、走廊、玄关、后厨、包间、阳台、庭院或门前街路拼合而成（例如 L 形大堂 + 窄走廊 + 侧室 + 门外石阶/街路）。
- 写实格数：小卧室/储藏间/隔间 3×3 到 4×5；客房/书斋 4×4 到 5×6；咖啡馆/茶肆/酒馆大堂 8×6 到 12×9（附吧台后厨或雅座侧厅）；公会/讲堂/舰桥 10×8 到 15×11；走廊/玄关/坑道画成宽 1 到 2 格的窄长条；街道宽 2 到 4 格；洞窟/林间空地可用 6 到 10 个顶点的折线多边形避免死板直角。
- 图幅 grid：刚好装下要画的空间组合，室内外周留 0 到 1 格即可，一般 12×10 到 24×18，最大不超过 36×30。

## 区域 areas 与单层图层 layers
- 单层地面/室内外场景中，顶层 "layers" 必须填 []，所有区域与墙体的 "layer" 必须一律填空字符串 ""！严禁把同处地面的「室内建筑」与「室外庭院/街道」拆进不同的 layer（室内外只用 cover="indoor"|"outdoor" 区分，拆成不同 layer 会导致门道无法跨层连通）！仅当真正在同一坐标上下叠合「一楼」与「二楼」时才使用 layers。
- 人能走到的每一块空间都是一个 area：主厅、走廊、隔间、庭院、门前街道、河道。轮廓 shape 是网格点组成的简单多边形，顺时针，从西北角起。
- 相邻区域的轮廓必须边对边严密贴齐，不留空隙，不互相重叠。相通的两个区域必须共用至少 1 格长的边。
- 只有「区中区」可以完整落在大区域内部（如广场中的街角店铺、大殿里的高台、园林里的池塘），小区域自动覆盖其占用的格子。
- 室内(indoor)和地下(underground)区域的轮廓会自动生成墙体；两个室外(outdoor)区域之间没有墙。
- open_to 仅用于「同为室内且中间完全无墙敞通」的两个子区（如 L 形通高大厅的两翼）；凡是通过门窗（openings）相连的相邻房间，或者室内建筑与室外庭院/街道之间，open_to 必须留空 []，绝不可互填！
- hidden：人物尚未进入且看不见内部陈设的相邻房间（如紧闭的后室、未推开的病房、街对面的商铺内部）设 hidden=true，渲染器会以素描铅笔虚线画出外轮廓而不剧透内部。
- label：主要空间设 true，窄走廊/小玄关设 false。

## 门窗 openings
- 只能开在两个区域共用的墙边上；通往图外写 ["区域id", "outside"]。
- at 是开口起点的网格点：东西向墙取西端，南北向墙取北端；width 为沿墙格数（普通门 1，双开门/推拉门/店门 2）。
- window 只透光不通行，开在外墙上；室内营业或敞开的门写 state="open"，关着的写 "closed"，上锁写 "locked"，破损写 "broken"。

## 物件 features
- at 是左上角格子 [x,y]，size 是摆放后的 [东西格数, 南北格数]（如贴东墙竖放的长柜台写 [1,5]）。
- 贴墙物件（bookshelf、shelf、counter、hearth、notice_board、wardrobe、fridge、locker）背面紧贴墙线，against 写所靠墙的方向（n/e/s/w），facing 朝向室内一侧；不靠墙写 against="none"。
- 物件不可重叠，不可压住门内外的通行格（doorway）。每扇门到每个人与主要家具之间必须留出可走通的步道。
- 成组摆设要画完整：长桌配长凳或椅子，圆桌/方桌旁配 2 到 4 把椅子或坐垫，商铺成排货架画 2 到 3 组。

## 光源 lights、人物 actors 与铅笔注记 notes
- 白天每扇外窗内侧放一处 window_light；壁炉、篝火、火盆、街灯、台灯按实情放光源，lit 写是否点亮。
- 名单上的【在场人物】必须全部画入 actors，name 与名单一字不差，名单外的人绝不乱画！
- 人物坐标严格贴合剧情站位：「柜台后」站在柜台与后墙之间；「坐在窗边椅上」放在该 chair/bench/sofa/cushion 格上且 pose="sit"、near 填该家具 id；面朝某人或某物时 look_at 填对方名字或构件 id。
- notes：写 1 到 3 条精炼的现场细节或线索短注（每条 8 字以内，如「雨打玻璃窗」「热茶刚沏好」「门锁有撬痕」），放在对应格子旁。`;

const FULL_TASK = `
# 本次任务：绘制完整平面图（full）
人物首次来到此场所（或刚切换场景）。请结合世界观与正文细节，设计结构丰富、分区合理、陈设考究的完整平面图。
- 大地图空间锚定（place.dir / place.span / place.distance）：若给出了【上一站地点】，推断当前地点相对上一站的方位 dir（n/ne/e/se/s/sw/w/nw，未知写 ""）、尺度 span（"adjacent"=百米街坊内，"district"=同城另一街区/城门，"outskirts"=城外近郊，"region"=跨城/远山），并将原文提及的里程或路程词填入 place.distance（如 "半里"、"二十里"、"半个时辰"、"河对岸"、"顺流而下"，未提及写 ""）。
- 传闻地标（rumors）：若本轮正文中角色或告示明确提及了尚未踏足的其它具体地点及其方位/远近（最多 3 处），写入 rumors，其中 quote 必须一字不差摘抄自【本轮剧情正文】原句片段；未提及其它地点则写 []。`;

const DELTA_TASK = `
# 本次任务：同地增量更新（delta）
人物仍在上一轮已测绘的同一场所内。你会收到【已存地图】与【速写图例】，请只输出本轮发生的变化：
- 若人物已离开本图所绘的场所前往全新地点：将 scene_changed 设为 true，其余列表全部留空 []！
- 若仍在同一场所：scene_changed 设为 false；房间与原有家具保持原位不动，只把位置/姿态变化或新入场的人物写入 actors，离场人物写入 actors_remove；新推门看清的暗房 id 写入 reveal；新增或状态改变的门窗/物件/注记按原 id 更新。
- 确保最新【在场名单】里的所有人都在图上（之前未入场的必须补进 actors，已不在名单的写入 actors_remove）。
- 若本轮对话新提及了尚未踏足的远近传闻地点（含方位或路程），可按原文摘录 quote 填入 rumors（最多 3 处），否则写 []。`;

export function buildScribeSystemPrompt(mode = 'full', worldview = 'modern') {
    const wvHint = WORLDVIEW_HINTS[worldview] || WORLDVIEW_HINTS.modern;
    const task = mode === 'delta' ? DELTA_TASK : FULL_TASK;
    return [
        ROLE_TEXT,
        `\n# 当前世界观陈设规范\n- ${wvHint}`,
        MAP_RULES,
        task,
        `\n# 输出格式\n只输出一个合法 JSON 对象，不要 Markdown 代码块围栏，不要任何解释文字。所有名称、标签、注记均使用简体中文。严格按以下骨架输出全部字段：\n\n${scribeSkeleton(mode)}`,
    ].join('\n');
}

export function buildScribeUserPrompt(input = {}) {
    const {
        mode = 'full',
        placeName = '未名场所',
        previousPlaceName = '',
        regionName = '',
        timeText = '',
        weatherText = '',
        heroName = '你',
        roster = [],
        userLine = '',
        earlierText = '',
        storyText = '',
        placeDescription = '',
        storedMap = null,
        storedSketch = '',
        repairHint = '',
    } = input;

    const parts = [];
    parts.push(`【当前地点】${regionName ? `${regionName} · ${placeName}` : placeName}`);
    if (mode === 'full' && previousPlaceName && previousPlaceName !== placeName) {
        parts.push(`【上一站地点】${previousPlaceName}`);
    }
    if (timeText || weatherText) {
        parts.push(`【时段与天气】${[timeText, weatherText].filter(Boolean).join(' · ')}`);
    }
    parts.push(`【主角】${heroName}`);
    const rosterLines = roster.map(r => `- ${r.name}｜${r.side}${r.note ? `｜${r.note}` : ''}`).join('\n');
    parts.push(`【在场名单（名字｜阵营）】\n${rosterLines || `- ${heroName}｜player`}`);
    if (placeDescription) {
        parts.push(`【地点背景说明】\n${placeDescription}`);
    }
    if (mode === 'full' && earlierText) {
        parts.push(`【上一轮衔接摘要（供推演来路方向与入口位置）】\n${earlierText}`);
    }
    if (userLine) {
        parts.push(`【本轮玩家行动】\n${userLine}`);
    }
    if (storyText) {
        parts.push(`【本轮剧情正文】\n${storyText}`);
    }
    if (mode === 'delta' && storedMap) {
        parts.push(`【已存地图 JSON】\n${JSON.stringify(storedMap)}`);
        if (storedSketch) parts.push(`【已存地图速写】\n${storedSketch}`);
    }
    parts.push(`请按「${mode === 'delta' ? '同地增量变化' : '完整空间平面图'}」骨架输出唯一 JSON 对象（可用 floor: ${FLOORS.join('|')}；可用 opening: ${OPENINGS.join('|')}；可用 light: ${LIGHTS.join('|')}；可用 place.kind: ${PLACE_KINDS.join('|')}；可用 feature: ${FEATURES.join('|')}）。`);
    if (repairHint) parts.push(repairHint);
    return parts.join('\n\n');
}

export function buildScribeMessages(input = {}) {
    const mode = input.mode === 'delta' ? 'delta' : 'full';
    return {
        system: buildScribeSystemPrompt(mode, input.worldview || 'modern'),
        user: buildScribeUserPrompt({ ...input, mode }),
    };
}

export function buildReaskHint(errors = []) {
    const list = errors.slice(0, 8);
    if (!list.length) return '【修正要求】上一次输出无法解析为有效平面图 JSON，请严格按骨架重新输出唯一 JSON 对象。';
    return `【修正要求】上一次输出存在以下几何或名单问题，请修正后重新输出完整 JSON：\n${list.map(e => `- ${e}`).join('\n')}`;
}
