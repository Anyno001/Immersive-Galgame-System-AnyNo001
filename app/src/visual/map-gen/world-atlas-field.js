// 无界连续大陆地貌场、四层空间锚定与「随探索渐进生长」防落水地理引擎（v2）：
// 1. 以 (0,0) 为起点的连续世界坐标系（近域 1 单位 ≈ 1 公里，远域平滑对数压缩），主河道、顺滑汇流支流、海岸、连绵山脊山口与林带由种子确定性生成；
// 2. 四层空间位置与远近锚定：
//    - Layer 1 聚落层级：自动区分「城内街坊微环（酒馆/公会/东门/石桥）」与「城外近郊/远方城邦」，同城子地点紧凑锚定于母城郭内对应方位；
//    - Layer 2 里程与时间差推演：解析中文/数字里程与脚程（半里/二十里/3公里/半个时辰/两日路程）及跨楼层故事时钟差（Δt）；
//    - Layer 3 水系与山势语义：支持「顺流而下/下游」「溯流而上/上游」「过桥/河对岸」「进山/山口」顺应真实地形落位，支持副模型传闻原句防幻觉核验；
//    - Layer 4 固定坐标守恒与弹簧松弛：保留作者预设 (x,y) 相对构图，对推演点做防叠压松弛与 100% 陆地/河岸/桥梁物理吸附；
// 3. 自动聚类城镇街坊城郭（Settlement Clusters）并以地形代价 A* 寻路穿过低矮山口与桥梁，杜绝道路硬翻陡峰或生硬折角。

import { createNoise2D, createRandom, fbm2d, hashString } from './seed-random.js';
import { nearestOnPolyline, smoothPath } from './geometry.js';
import { normalizeWorldview } from '../../scene/worldview.js';

const ATLAS_WORLDVIEW_KEYWORDS = Object.freeze([
    ['scifi', ['空间站', '舰桥', '飞船', '星港', '赛博', '义体', '全息', '休眠舱', '机甲', '反应堆', '殖民地', '实验舱', '停机坪', '穹顶']],
    ['magic', ['魔法', '魔导', '炼金', '星象', '法阵', '魔药', '巫师', '魔塔', '学院温室', '奥术']],
    ['horror', ['病房', '精神病院', '停尸', '古宅', '血迹', '诅咒', '祭祀坑', '封锁走廊', '怪谈', '旧病栋']],
    ['apocalypse', ['废土', '避难所', '辐射', '丧尸', '据点', '防空洞', '感染区', '荒原哨站', '安全屋']],
    ['taisho', ['大正', '和室', '榻榻米', '浪漫馆', '障子', '参道', '人力车', '瓦斯灯', '女给', '樱町']],
    ['ancient', ['客栈', '酒楼', '书斋', '闺阁', '衙门', '道观', '山门', '门派', '亭台', '水榭', '青砖', '皇宫', '坊市', '临安']],
    ['fantasy', ['冒险者', '公会', '骑士', '圣殿', '地下城', '魔王', '精灵', '矮人', '领主', '渡鹿坡', '杉铃', '铁匠铺']],
]);

export function resolveAtlasWorldview(explicitOrInput, maybeTexts = [], options = {}) {
    const isObj = explicitOrInput && typeof explicitOrInput === 'object' && !Array.isArray(explicitOrInput);
    const rawWv = isObj ? explicitOrInput.worldview : explicitOrInput;
    const texts = isObj ? (explicitOrInput.texts || []) : maybeTexts;
    const hasExplicit = typeof rawWv === 'string' && rawWv.trim() !== '';
    const allowDetect = isObj ? (explicitOrInput.allowDetect ?? !hasExplicit) : (options.allowDetect ?? !hasExplicit);
    const normalized = normalizeWorldview(rawWv);
    if (hasExplicit && !allowDetect) return normalized;
    const joined = texts.map(item => String(item ?? '')).join('\n');
    let best = { id: normalized, score: 1 };
    for (const [id, words] of ATLAS_WORLDVIEW_KEYWORDS) {
        const score = words.reduce((sum, word) => sum + (joined.split(word).length - 1) * (word.length >= 3 ? 2 : 1), 0);
        if (score > best.score) best = { id, score };
    }
    return best.id;
}

export const ATLAS_CANVAS_WIDTH = 1920;
export const ATLAS_CANVAS_HEIGHT = 1200;

export const DIR_VECTORS = Object.freeze({
    n: [0, -1],
    ne: [Math.SQRT1_2, -Math.SQRT1_2],
    e: [1, 0],
    se: [Math.SQRT1_2, Math.SQRT1_2],
    s: [0, 1],
    sw: [-Math.SQRT1_2, Math.SQRT1_2],
    w: [-1, 0],
    nw: [-Math.SQRT1_2, -Math.SQRT1_2],
});

export const SPAN_WORLD_UNITS = Object.freeze({
    adjacent: 0.22,   // 约 220 米：隔壁铺子、街角、院外
    district: 0.56,   // 约 560 米：同城另一街区、城门、广场
    outskirts: 1.58,  // 约 1.6 公里：城门外农场、林地、近郊矿洞
    region: 4.25,     // 远郊/跨城：邻镇、关隘、远山、王都
});

const SEA_HINT_RE = /(?:大海|海洋|海湾|海峡|外海|深海|渔港|海港|海滩|沙滩|海岸|海岛|群岛|灯塔)/;
const OPEN_WATER_RE = /(?:大海|海洋|外海|深海|海域|湖心|水底|海底)$/;
const BRIDGE_RE = /(?:石桥|木桥|铁桥|吊桥|廊桥|大桥|古桥|断桥|浮桥|长桥|跨河桥|桥头|[^天立栈]桥)$/;
const SHORE_RE = /(?:渡口|古渡|码头|港口|渔港|港湾|船坞|栈桥|沙滩|海滩|海岸|海边|河畔|江畔|湖畔|湖边|河边|溪畔|河滩|水岸|浅滩|灯塔|河堤)/;

const ATLAS_CATEGORY_RULES = Object.freeze([
    ['castle', ['王宫', '皇宫', '宫殿', '城堡', '王城', '皇城', '主城', '王都', '帝都', '都城', '城主府', '要塞', '堡垒']],
    ['gate', ['东门', '南门', '西门', '北门', '城门', '正门', '关隘', '边关', '哨所', '城墙', '关卡', '卫所']],
    ['guild', ['公会', '协会', '市政', '官署', '衙门', '警局', '派出所', '执政厅', '议事厅', '总部', '指挥部']],
    ['shrine', ['神社', '神祠', '神殿', '圣殿', '大圣堂', '教堂', '修道院', '寺院', '古刹', '禅寺', '佛寺', '庙', '道观', '祠堂', '祭坛', '鸟居']],
    ['academy', ['学院', '学园', '大学', '高中', '中学', '学校', '学堂', '书院', '藏书阁', '图书馆', '博物馆', '美术馆', '天文台', '观星台', '魔法塔', '法师塔', '高塔', '钟楼', '研究所', '实验室']],
    ['tavern', ['酒馆', '酒吧', '客栈', '旅店', '旅馆', '酒店', '温泉', '驿馆', '茶肆', '茶馆', '茶楼', '茶屋', '酒楼', '咖啡', '食堂', '餐馆', '餐厅', '面包', '饼摊', '集市', '市场', '商铺', '商店', '商店街', '商业街', '步行街', '百货', '书店', '剧场', '铁匠铺', '武器店', '药铺', '工房', '工坊']],
    ['station', ['车站', '电车站', '地铁站', '轻轨站', '火车站', '站台', '地铁', '机场', '空港', '飞空艇港', '星港', '停机坪', '空间站', '中继站', '驿站', '车马行', '马厩']],
    ['hospital', ['医院', '诊所', '医馆', '疗养院', '病栋', '药房']],
    ['ruin', ['遗迹', '废墟', '废堡', '矿洞', '矿坑', '矿场', '洞窟', '山洞', '地下城', '迷宫', '秘境', '古墓', '墓园', '墓地', '祭祀坑', '封印地', '信号源', '裂谷', '山寨']],
    ['camp', ['营地', '军营', '前哨', '前哨站', '基地', '驻地', '帐篷区', '据点', '避难所', '反应堆']],
    ['farm', ['农场', '农庄', '牧场', '麦田', '稻田', '果园', '茶园', '林场', '风车', '晒谷场', '田埂', '菜园', '庄稼']],
    ['forest', ['森林', '树林', '密林', '竹林', '林间', '老橡树', '古树', '神木', '公园', '游乐园', '植物园', '花园', '庭园', '后山', '山谷', '峡谷', '沼泽', '山坡', '山道', '山峰', '雪山', '冰川', '草原', '原野']],
    ['residence', ['宅邸', '住宅', '公寓', '宿舍', '别墅', '家', '小院', '民居', '庄园', '村', '镇', '街', '巷', '广场']],
]);

const URBAN_CLUSTER_CATS = new Set([
    'castle', 'gate', 'guild', 'tavern', 'academy', 'residence', 'station', 'hospital', 'shrine',
]);

const IDIOM_NOISE_RE = /(?:万里无云|晴空万里|鹏程万里|千里眼|千里之外的?目光|百里挑一|十万八千里|咫尺天涯|一泻千里|日行千里|不远千里|万里长空)/g;

export function isShorePlace(name = '', description = '') {
    const title = String(name || '').trim();
    const desc = String(description || '').trim();
    if (OPEN_WATER_RE.test(title) || BRIDGE_RE.test(title)) return false;
    return SHORE_RE.test(title) || /^(?:紧挨|毗邻|临河|临江|临海|河岸|江岸)/.test(desc);
}

export function classifyAtlasPlace(name = '', description = '') {
    const title = String(name || '').trim();
    const desc = String(description || '').trim();
    if (OPEN_WATER_RE.test(title)) return 'water_body';
    if (BRIDGE_RE.test(title)) return 'bridge';

    const matchIn = (text) => {
        let best = null;
        for (const [cat, words] of ATLAS_CATEGORY_RULES) {
            for (const w of words) {
                const idx = text.lastIndexOf(w);
                if (idx < 0) continue;
                const end = idx + w.length;
                if (!best || w.length > best.len || (w.length === best.len && end > best.end)) {
                    best = { cat, len: w.length, end };
                }
            }
        }
        return best ? best.cat : '';
    };
    if (/(?:渡口|古渡|码头|港口|渔港|港湾|船坞|栈桥|灯塔)$/.test(title)) return 'shore';
    const titleCat = matchIn(title);
    if (titleCat) return titleCat;
    if (SHORE_RE.test(title)) return 'shore';
    return (SHORE_RE.test(desc) ? 'shore' : '') || matchIn(desc) || 'residence';
}

export function normalizePlaceKey(raw = '') {
    return String(raw || '')
        .trim()
        .replace(/[（(][^）)]*[）)]/g, '')
        .replace(/[\s·・\-—/／]+/g, '')
        .toLowerCase();
}

// ── 中文数字与里程/路程解析器（移植自四方世界 rumor.ts kmOf 思路由并扩展现代/古风双制式） ──
const CN_DIGITS = Object.freeze({ 零: 0, 一: 1, 二: 2, 两: 2, 俩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 });
const CN_APPROX_PAIRS = Object.freeze([
    [/^一两|^一二/, 1.5], [/^两三|^二三/, 2.5], [/^三四/, 3.5], [/^三五/, 4],
    [/^四五/, 4.5], [/^五六/, 5.5], [/^六七/, 6.5], [/^七八/, 7.5], [/^八九/, 8.5],
    [/^十来|^十几|^十余/, 14], [/^二十来|^二十几/, 24], [/^三十来|^三十几/, 34],
    [/^数十|^几十/, 35], [/^上百|^百余|^百来/, 110], [/^数|^几/, 3.5], [/^半/, 0.5],
]);

export function parseChineseQuantity(raw = '') {
    const s = String(raw || '').trim();
    if (!s) return null;
    if (/^\d+(?:\.\d+)?$/.test(s)) return Number.parseFloat(s);
    for (const [re, val] of CN_APPROX_PAIRS) {
        if (re.test(s)) return val;
    }
    let total = 0;
    let section = 0;
    let num = 0;
    let matched = false;
    for (const ch of s) {
        if (ch in CN_DIGITS) {
            num = CN_DIGITS[ch];
            matched = true;
        } else if (ch === '十') {
            section += (num || 1) * 10;
            num = 0;
            matched = true;
        } else if (ch === '百') {
            section += (num || 1) * 100;
            num = 0;
            matched = true;
        } else if (ch === '千') {
            section += (num || 1) * 1000;
            num = 0;
            matched = true;
        } else if (ch === '半') {
            total += 0.5;
            matched = true;
        }
    }
    total += section + num;
    return matched && total > 0 ? total : null;
}

function detectTravelPaceKmPerDay(text = '', worldview = 'fantasy') {
    if (/(?:高铁|动车|城际列车|星梭|飞空艇)/.test(text)) return 480;
    if (/(?:地铁|轻轨|电车|火车|列车)/.test(text)) return 320;
    if (/(?:驱车|开车|乘车|打车|出租车|轿车|越野车|卡车|巴士|公交)/.test(text)) return 216;
    if (worldview === 'modern' || worldview === 'scifi') {
        if (/(?:车程|驶过|开往)/.test(text)) return 216;
    }
    if (/(?:快马|策马|纵马|骑马|骏马|战马|疾驰|铁骑)/.test(text)) return 72;
    if (/(?:乘船|坐船|行船|渡船|扁舟|画舫|顺流|水路|航程)/.test(text)) return 64;
    if (/(?:马车|驿车|牛车|商队|车队|车马)/.test(text)) return 42;
    return 27; // 徒步：约 27 km/日（约 3.4 km/小时，1 时辰 ≈ 6.75 km）
}

// 从剧情描述、地点说明或 Scribe 距离标注中提取真实物理距离（单位：公里 km）
export function parseStoryDistanceKm(rawText = '', worldview = 'fantasy') {
    const clean = String(rawText || '').replace(IDIOM_NOISE_RE, ' ').trim();
    if (!clean) return null;
    const pace = detectTravelPaceKmPerDay(clean, worldview);
    const kmPerHour = pace / 8;

    // 1. 明确长度单位（公里 / 里 / 米 / 丈 / 步 / 地铁电车站数）
    const kmHalfMatch = clean.match(/([一二两三四五六七八九十\d]+)\s*(?:公里|千米)半/);
    if (kmHalfMatch) {
        const q = parseChineseQuantity(kmHalfMatch[1]);
        if (q !== null) return Math.max(0.2, Math.min(200, q + 0.5));
    }
    const kmMatch = clean.match(/([零一二两俩三四五六七八九十百千半几数\d.]+)\s*(?:余|多|来)?\s*(?:公里|千米|km(?![a-z]))/i);
    if (kmMatch) {
        const q = parseChineseQuantity(kmMatch[1]);
        if (q !== null) return Math.max(0.06, Math.min(200, q));
    }

    if (/半里(?:地|路|外|远)?/.test(clean)) return 0.25;
    const liHalfMatch = clean.match(/([一二两三四五六七八九十\d]+)\s*里半/);
    if (liHalfMatch) {
        const q = parseChineseQuantity(liHalfMatch[1]);
        if (q !== null) return Math.max(0.1, Math.min(200, (q + 0.5) * 0.5));
    }
    const liMatch = clean.match(/([零一二两俩三四五六七八九十百千半几数\d.]+)\s*(?:余|多|来)?\s*里(?:地|路|水路|山路|外|远|开外|之遥)?(?![之内面头])/);
    if (liMatch) {
        const q = parseChineseQuantity(liMatch[1]);
        if (q !== null) return Math.max(0.12, Math.min(200, q * 0.5));
    }

    const meterMatch = clean.match(/([零一二两三四五六七八九十百千几数\d.]+)\s*(?:余|多|来)?\s*(?:米|公尺)(?:外|远|开外)?(?![每秒平方])/);
    if (meterMatch) {
        const q = parseChineseQuantity(meterMatch[1]);
        if (q !== null) return Math.max(0.05, Math.min(20, q / 1000));
    }

    const stopMatch = clean.match(/(?:坐|乘|搭|过|隔|相隔|往[东南西北][^，。]{0,4}?)([一二两三四五六七八九十\d]+)\s*(?:个)?站(?:路|地|地铁|电车|轻轨|公交|车)?/);
    if (stopMatch) {
        const q = parseChineseQuantity(stopMatch[1]);
        if (q !== null) return Math.max(0.6, Math.min(40, q * 1.25));
    }

    const zhangMatch = clean.match(/([零一二两三四五六七八九十百几数\d.]+)\s*(?:余|多)?\s*丈(?:外|远|开外)/);
    if (zhangMatch) {
        const q = parseChineseQuantity(zhangMatch[1]);
        if (q !== null) return Math.max(0.05, Math.min(5, (q * 3.33) / 1000));
    }

    const stepMatch = clean.match(/([零一二两三四五六七八九十百几数\d]+)\s*(?:余|多)?\s*步(?:之遥|外|远|开外)/);
    if (stepMatch) {
        const q = parseChineseQuantity(stepMatch[1]);
        if (q !== null) return Math.max(0.05, Math.min(2, (q * 0.75) / 1000));
    }

    // 2. 路程时长换算（半个时辰 / 两刻钟 / 步行十分钟 / 半小时车程 / 两日路程）
    if (/半个?时辰(?:的?(?:路程|脚程|车程|水路|马程))?/.test(clean)) {
        return Math.max(0.5, Math.min(120, kmPerHour * 1.0));
    }
    const shichenMatch = clean.match(/([一二两三四五六七八九十半\d.]+)\s*个?时辰(?:的?(?:路程|脚程|车程|水路|骑行|马程))/);
    if (shichenMatch) {
        const q = parseChineseQuantity(shichenMatch[1]);
        if (q !== null) return Math.max(0.5, Math.min(160, q * kmPerHour * 2));
    }

    const keMatch = clean.match(/([一二两三四五六七八九半几\d]+)\s*刻钟(?:的?(?:路程|脚程|车程|水路|步行))?/);
    if (keMatch && /(?:路程|脚程|步行|走|行了|骑|乘|距|离|就到|可达|便是)/.test(clean)) {
        const q = parseChineseQuantity(keMatch[1]);
        if (q !== null) return Math.max(0.15, Math.min(40, q * 0.25 * kmPerHour));
    }

    if (/(?:半个?(?:小时|钟头))/.test(clean) && /(?:步行|徒步|走|骑|驱车|乘车|车程|脚程|路程|航程|距|离|就到|可达|便是)/.test(clean)) {
        return Math.max(0.35, Math.min(90, 0.5 * kmPerHour));
    }

    const minForward = clean.match(/(?:步行|徒步|走|骑行?|驱车|乘车|车程|脚程|路程)[^。，；\n]{0,8}?([一二两三四五六七八九十半几\d.]+)\s*分钟/);
    const minBackward = !minForward && clean.match(/([一二两三四五六七八九十半几\d.]+)\s*分钟\s*(?:的?(?:路程|脚程|车程|步行|距离))/);
    const minHit = minForward || minBackward;
    if (minHit) {
        const q = parseChineseQuantity(minHit[1]);
        if (q !== null) return Math.max(0.08, Math.min(80, (q / 60) * kmPerHour));
    }

    const hrForward = clean.match(/(?:步行|徒步|走|骑行?|驱车|乘车|车程|脚程|路程|航程)[^。，；\n]{0,8}?([一二两三四五六七八九十半几\d.]+)\s*个?(?:小时|钟头)/);
    const hrBackward = !hrForward && clean.match(/([一二两三四五六七八九十半几\d.]+)\s*个?(?:小时|钟头)\s*(?:的?(?:路程|脚程|车程|航程|步行))/);
    const hrHit = hrForward || hrBackward;
    if (hrHit) {
        const q = parseChineseQuantity(hrHit[1]);
        if (q !== null) return Math.max(0.3, Math.min(180, q * kmPerHour));
    }

    if (/(?:半日|半天)\s*(?:的?(?:路程|脚程|车程|水路|马程|骑行|航程))/.test(clean)) {
        return Math.max(2, Math.min(180, pace * 0.5));
    }
    const dayMatch = clean.match(/([一二两三四五六七八九十半几数\d.]+)\s*(?:日|天)\s*(?:的?(?:路程|脚程|车程|水路|马程|骑行|航程))/);
    if (dayMatch) {
        const q = parseChineseQuantity(dayMatch[1]);
        if (q !== null) return Math.max(4, Math.min(200, q * pace));
    }

    // 3. 语义远近词兜底
    if (/(?:隔壁|对门|街对面|转角|拐角|院外|门外|几步远|咫尺|毗邻)/.test(clean)) return 0.14;
    if (/(?:同一条街|街尾|街头|巷口|巷尾|不远处|近旁)/.test(clean)) return 0.28;
    if (/(?:出城不远|城门外不远|镇外不远|近郊)/.test(clean)) return 1.25;
    if (/(?:远方|遥远|边陲|极北|极南|异国|邻国|千里外|百里外)/.test(clean)) return 48;

    return null;
}

// 解析 [igs-scene] 时间戳跨度（如 08:12 -> 08:24 推算百米街坊，跨日跋涉推算远途）
function parseSceneTimestamp(raw = '') {
    const s = String(raw || '').trim();
    if (!s) return null;
    let day = null;
    const nthDay = s.match(/第\s*([零一二两三四五六七八九十百\d]+)\s*(?:日|天)/);
    if (nthDay) {
        day = parseChineseQuantity(nthDay[1]);
    } else {
        const md = s.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/);
        if (md) day = Number(md[1]) * 31 + Number(md[2]);
    }

    let minutes = null;
    const hm = s.match(/(\d{1,2})\s*[:：]\s*(\d{2})/);
    if (hm) {
        minutes = Number(hm[1]) * 60 + Number(hm[2]);
    } else if (/拂晓|黎明|破晓|寅时|卯时/.test(s)) minutes = 5.5 * 60;
    else if (/清晨|早晨|清早|辰时/.test(s)) minutes = 7.5 * 60;
    else if (/上午|巳时/.test(s)) minutes = 10 * 60;
    else if (/正午|中午|午时/.test(s)) minutes = 12 * 60;
    else if (/午后|下午|未时|申时/.test(s)) minutes = 15 * 60;
    else if (/黄昏|傍晚|日暮|酉时/.test(s)) minutes = 18 * 60;
    else if (/夜晚|入夜|戌时|亥时/.test(s)) minutes = 20.5 * 60;
    else if (/深夜|子夜|午夜|子时|丑时/.test(s)) minutes = 23.5 * 60;

    if (day === null && minutes === null) return null;
    return { day, minutes };
}

export function estimateClockDeltaKm(prevTimeText = '', curTimeText = '', worldview = 'fantasy', contextText = '') {
    const a = parseSceneTimestamp(prevTimeText);
    const b = parseSceneTimestamp(curTimeText);
    if (!a || !b) return null;
    const pace = detectTravelPaceKmPerDay(contextText, worldview);
    const kmPerHour = pace / 8;
    const hasTravelVerb = /(?:前往|赶往|抵达|来到|行至|跋涉|启程|出城|入城|驶入|渡河|翻过|穿过)/.test(contextText);

    if (a.day !== null && b.day !== null && b.day > a.day) {
        const dayDiff = b.day - a.day;
        if (dayDiff >= 2 || hasTravelVerb) {
            return Math.min(120, dayDiff * pace * 0.65);
        }
        return null; // 同城住宿过夜不误判为远行
    }

    if (a.minutes !== null && b.minutes !== null) {
        const diff = b.minutes - a.minutes;
        if (diff <= 0 || diff > 300) return null;
        if (diff <= 12) return 0.18;
        if (diff <= 28) return 0.45;
        if (diff <= 75) return Math.min(3.2, (diff / 60) * kmPerHour);
        if (hasTravelVerb) return Math.min(24, (diff / 60) * kmPerHour);
    }
    return null;
}

// 近域（≤ 2.2 km）保持 1:1 真实尺度；远域（> 2.2 km）对数柔和压缩，令百里山河与城郭瓦顶同框清晰可辨
export function distanceKmToWorldUnits(km) {
    const val = Math.max(0.08, Number(km) || 0.56);
    if (val <= 2.2) return Number(val.toFixed(3));
    return Number((2.2 + Math.log1p((val - 2.2) * 0.85) * 1.85).toFixed(3));
}

export function worldUnitsToDistanceKm(units) {
    const u = Math.max(0.05, Number(units) || 0.25);
    if (u <= 2.2) return Number(u.toFixed(2));
    return Number((2.2 + Math.expm1((u - 2.2) / 1.85) / 0.85).toFixed(2));
}

function bearingLabelFromDelta(dx, dy) {
    if (Math.hypot(dx, dy) < 1e-4) return '';
    const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
    if (deg >= 337.5 || deg < 22.5) return '向东';
    if (deg < 67.5) return '向东南';
    if (deg < 112.5) return '向南';
    if (deg < 157.5) return '向西南';
    if (deg < 202.5) return '向西';
    if (deg < 247.5) return '向西北';
    if (deg < 292.5) return '向北';
    return '向东北';
}

function formatMetricDuration(minutes) {
    const m = Math.max(2, Math.round(minutes));
    if (m < 60) return `约 ${m} 分钟`;
    const hrs = m / 60;
    if (hrs < 10) return `约 ${hrs.toFixed(1).replace(/\.0$/, '')} 小时`;
    return `约 ${Math.round(hrs)} 小时`;
}

function formatAncientDuration(hours) {
    if (hours < 0.14) return '片刻即至';
    if (hours < 0.92) {
        const ke = Math.max(1, Math.min(3, Math.round(hours * 4)));
        return `约 ${ke} 刻钟`;
    }
    const shichen = hours / 2;
    if (shichen < 0.72) return '半个时辰内';
    if (shichen < 1.25) return '约半个时辰';
    if (shichen < 4.2) return `约 ${Math.round(shichen * 2) / 2} 个时辰`;
    const days = Math.max(0.5, Math.round((hours / 8) * 2) / 2);
    return `约 ${days === 0.5 ? '半日' : `${days} 日`}`;
}

// 根据起终点直线世界跨度、路网弧长、山地爬升、跨河桥梁与天气综合测算真实里程与多方式耗时
export function formatAtlasRouteEstimate(routeWorldUnits, worldview = 'fantasy', directWorldUnits = null, routeMeta = {}) {
    const arcU = Math.max(0.06, Number(routeWorldUnits) || 0.2);
    const hasDirect = Number.isFinite(directWorldUnits) && directWorldUnits > 0.04;
    const baseU = hasDirect ? directWorldUnits : arcU / 1.10;
    const detourRatio = hasDirect ? Math.max(1, Math.min(1.28, arcU / baseU)) : 1;
    const km = worldUnitsToDistanceKm(baseU) * detourRatio;
    const metric = worldview === 'modern' || worldview === 'scifi' || worldview === 'apocalypse' || worldview === 'horror';

    const bridgeCount = Math.max(0, Number(routeMeta?.bridgeCount) || 0);
    const climbGrade = routeMeta?.climbGrade || 'flat';
    const weather = String(routeMeta?.weather || '');
    const isSnow = /雪|冰|霜|严冬|暴雪|snow|blizzard/i.test(weather);
    const isRain = !isSnow && /暴雨|大雨|雷雨|泥泞|storm|heavy rain/i.test(weather);
    const bearingLabel = String(routeMeta?.bearingLabel || '').trim();
    const waypoints = Array.isArray(routeMeta?.waypoints) ? routeMeta.waypoints.filter(Boolean) : [];
    const isWaterRoute = Boolean(routeMeta?.isWaterRoute);
    const hasStation = Boolean(routeMeta?.hasStation);

    const terrainFootFactor = climbGrade === 'mountain' ? 1.32 : climbGrade === 'hilly' ? 1.14 : 1.0;
    const terrainFastFactor = climbGrade === 'mountain' ? 1.20 : climbGrade === 'hilly' ? 1.08 : 1.0;
    const weatherFactor = isSnow ? 1.26 : isRain ? 1.14 : 1.0;

    const terrainTags = [];
    if (bridgeCount > 0) terrainTags.push(`${worldview === 'scifi' ? '跨渠' : '跨河'} ${bridgeCount} 处`);
    if (climbGrade === 'mountain') terrainTags.push(worldview === 'scifi' ? '高地断层' : '翻山山道');
    else if (climbGrade === 'hilly') terrainTags.push(worldview === 'scifi' ? '坡地丘陵' : '丘陵坡路');
    if (isSnow) terrainTags.push('风雪缓行');
    else if (isRain) terrainTags.push('雨路湿滑');

    const modes = [];
    let distLabel = '';
    let paceLabel = '';
    let compactTime = '';

    if (metric) {
        distLabel = km < 0.95
            ? `约 ${Math.max(50, Math.round((km * 1000) / 10) * 10)} 米`
            : `约 ${km < 10 ? km.toFixed(1).replace(/\.0$/, '') : Math.round(km)} 公里`;
        const walkMin = Math.max(2, Math.round((km / 4.8) * 60 * terrainFootFactor * weatherFactor));
        const walkStr = formatMetricDuration(walkMin);

        if (worldview === 'scifi') {
            const shuttleMin = Math.max(2, Math.round((km / 34) * 60 * terrainFastFactor * (isSnow ? 1.1 : 1)));
            const shuttleStr = formatMetricDuration(shuttleMin);
            if (km < 0.9) {
                modes.push({ label: '徒步', time: walkStr });
                paceLabel = `徒步${walkStr}`;
                compactTime = walkStr.replace(/^约\s*/, '');
            } else {
                if (walkMin <= 105) modes.push({ label: '徒步', time: walkStr });
                modes.push({ label: '穿梭艇', time: shuttleStr });
                paceLabel = walkMin <= 90 ? `徒步${walkStr} · 穿梭艇${shuttleStr}` : `穿梭艇${shuttleStr}`;
                compactTime = `穿梭艇 ${shuttleStr.replace(/^约\s*/, '')}`;
            }
        } else if (worldview === 'apocalypse' || worldview === 'horror') {
            modes.push({ label: '徒步', time: walkStr });
            if (km >= 2.2) {
                const jeepMin = Math.max(4, Math.round((km / 24) * 60 * terrainFastFactor * weatherFactor));
                const jeepStr = formatMetricDuration(jeepMin);
                modes.push({ label: worldview === 'apocalypse' ? '越野车' : '乘车', time: jeepStr });
                paceLabel = `徒步${walkStr} · ${modes[1].label}${jeepStr}`;
                compactTime = `${modes[1].label} ${jeepStr.replace(/^约\s*/, '')}`;
            } else {
                paceLabel = `徒步${walkStr}`;
                compactTime = walkStr.replace(/^约\s*/, '');
            }
        } else {
            // modern
            const driveSpeed = hasStation && km >= 1.6 ? 34 : 28;
            const driveMin = Math.max(3, Math.round((km / driveSpeed) * 60 * terrainFastFactor * weatherFactor));
            const driveLabel = hasStation && km >= 1.6 ? '乘车/轻轨' : '乘车';
            const driveStr = formatMetricDuration(driveMin);
            if (km < 1.1) {
                modes.push({ label: '步行', time: walkStr });
                paceLabel = `步行${walkStr}`;
                compactTime = `步行 ${walkStr.replace(/^约\s*/, '')}`;
            } else {
                if (walkMin <= 95) modes.push({ label: '步行', time: walkStr });
                modes.push({ label: driveLabel, time: driveStr });
                paceLabel = walkMin <= 90 ? `步行${walkStr} · ${driveLabel}${driveStr}` : `${driveLabel}${driveStr}`;
                compactTime = `${hasStation ? '轻轨' : '乘车'} ${driveStr.replace(/^约\s*/, '')}`;
            }
        }
    } else {
        if (km < 0.20) distLabel = `约 ${Math.max(80, Math.round((km * 3000) / 10) * 10)} 尺`;
        else if (km < 0.38) distLabel = '约半里';
        else if (km < 0.68) distLabel = '约一里';
        else distLabel = `约 ${Math.max(2, Math.round(km * 2))} 里`;

        const walkHours = (km / 3.4) * terrainFootFactor * weatherFactor;
        const mountHours = (km / (km >= 16 ? 7.0 : 9.4)) * terrainFastFactor * weatherFactor;
        const walkStr = formatAncientDuration(walkHours);
        const mountLabel = km >= 16 ? '车马' : '快马';
        const mountStr = formatAncientDuration(mountHours);

        if (km < 0.42) {
            modes.push({ label: '信步', time: '片刻即至' });
            paceLabel = '信步片刻即至';
            compactTime = '片刻即至';
        } else if (km < 2.2) {
            modes.push({ label: '徒步', time: walkStr });
            paceLabel = `徒步${walkStr}`;
            compactTime = walkStr.replace(/^约\s*/, '');
        } else {
            modes.push({ label: '徒步', time: walkStr });
            modes.push({ label: mountLabel, time: mountStr });
            if (isWaterRoute && km >= 1.8) {
                const boatStr = formatAncientDuration((km / 7.8) * (isSnow ? 1.15 : 1));
                modes.push({ label: '舟行', time: boatStr });
            }
            paceLabel = `徒步${walkStr} · ${mountLabel}${mountStr}`;
            compactTime = walkStr.replace(/^约\s*/, '');
        }
    }

    const fullText = `${distLabel} · ${paceLabel}`;
    const compactBadge = compactTime ? `${distLabel} · ${compactTime}` : distLabel;
    const wpPart = waypoints.length ? `，途经${waypoints.slice(0, 2).join('、')}` : '';
    const leadDir = bearingLabel ? `${bearingLabel}` : '';
    const draftHint = `${leadDir}${distLabel}，${modes[modes.length - 1]?.label || ''}${modes[modes.length - 1]?.time || ''}${wpPart}`.replace(/，+$/, '');

    return {
        km,
        shortDist: distLabel,
        compactBadge,
        bearingLabel,
        modes,
        terrainTags,
        waypoints,
        fullText,
        draftHint,
    };
}

// ── 零 Token 离线正文传闻嗅探器（第2轮深化：全八大世界观地标词库 + 逐分句局部方位里程归属 + 强反误报过滤） ──
const OFFLINE_RUMOR_CUE_RE = /(?:听说|传闻|据说|据传|听闻|有人说|坊间|告示[^\n，。]{0,8}写|向[东南西北]|往[东南西北]|朝[东南西北]|出[东南西北]?[城镇门]|过河|过桥|跨过|翻过|顺流而下|溯流而上|沿着|沿河|沿江|河对岸|江对岸|河东|河西|江南|江北|距此|距离|[一二两三四五六七八九十百\d]+\s*(?:里|公里|千米|米|个?时辰|刻钟|分钟|个?小时|站|日|天)|半里|半个?时辰|半小时|半日|半天)/;

const LANDMARK_SUFFIXES = [
    // 奇幻 / 古风 / 武侠 / 宏观聚落与野境
    '废堡', '城堡', '要塞', '王都', '王城', '皇城', '帝都', '都城', '州府', '郡城', '边城', '古城', '边关', '关隘',
    '山门', '剑宗', '古刹', '禅寺', '佛寺', '道观', '神祠', '神社', '神庙', '圣殿', '祭坛', '祠堂',
    '矿洞', '矿坑', '矿场', '洞窟', '遗迹', '废墟', '古墓', '秘境', '迷宫', '峡谷', '山谷', '雪山', '冰川', '沼泽', '密林', '竹林', '林场',
    '渡口', '古渡', '码头', '渔港', '海港', '港口', '海湾', '岛屿', '渔村', '小镇', '村庄',
    '农庄', '牧场', '麦田', '茶园', '果园', '草庐', '茅庐', '山庄', '别院', '书院', '学园', '学院', '驿站', '客栈', '酒馆', '茶楼', '茶肆',
    '高塔', '法师塔', '钟楼', '灯塔', '哨所', '山寨', '营地', '工坊', '铁匠铺', '公会',
    // 现代 / 大正都市地标
    '天文台', '观星台', '展望台', '电车站', '地铁站', '轻轨站', '火车站', '车站', '机场', '医院', '疗养院',
    '图书馆', '博物馆', '美术馆', '商店街', '商业街', '步行街', '公园', '游乐园', '植物园', '水族馆',
    '温泉', '旅馆', '酒店', '咖啡馆', '书店', '教堂', '大桥', '剧场', '大学', '高中', '中学',
    // 科幻 / 废土深空地标
    '星港', '停机坪', '空间站', '殖民地', '穹顶', '反应堆', '前哨站', '前哨', '基地', '研究所', '实验室',
    '信号源', '信号塔', '中继站', '裂谷', '船坞', '机库', '隔离区', '避难所',
].join('|');

// 禁止句内虚词、量词与常见动词混入专名主干，彻底避免把「过河便是青石渡口」截成「河便是青石渡口」
const PROPER_STEM = '(?:(?![的是在有到达抵往向过沿顺了着说听去来从座处片个家哪什这那某])[\\u4e00-\\u9fa5]){1,5}';

const OFFLINE_PREFIX_PLACE_RE = new RegExp(
    `(?:开?外的|处的|旁的|边的|里的|上的|下的|有座|有一座|有个|有一处|有片|便是|正是|乃是|就是|名为|叫作|叫做|唤作|称为|前往|通往|去往|赶往|可达|可抵|就到|即到|坐落在|位于|藏在|藏着|盘踞在)(${PROPER_STEM}(?:${LANDMARK_SUFFIXES}))`,
    'g',
);
const OFFLINE_QUOTED_SUBJECT_RE = new RegExp(
    `[「『【](${PROPER_STEM}(?:${LANDMARK_SUFFIXES}))[」』】]`,
    'g',
);

const GENERIC_PLACE_PREFIX_RE = /^(?:这座|那座|一座|某座|这家|那家|一家|某家|这处|那处|一处|某处|这片|那片|一片|某个|那个|这个|一个|附近|远处|城外|镇外|村外|山里|林间|当地|本地|前方|前面|不远|废弃|破旧|古老|神秘|老旧|荒废|我的|你的|他的|她的|我们|你们|他们|哪座|哪个|什么)/;
const LEADING_DEBRIS_RE = /^(?:的|外|处|去|到|往|向|从|在|过|沿|顺|里外|公里外|千米外|米外|站外|后的|前的)+/;

function extractLocalClause(sent, matchStart, matchEnd) {
    const clauseBreaks = /[，,、；;：:]/g;
    const cuts = [0];
    let b;
    while ((b = clauseBreaks.exec(sent)) !== null) cuts.push(b.index + 1);
    cuts.push(sent.length);

    let idx = 0;
    for (let i = 0; i + 1 < cuts.length; i++) {
        if (matchStart >= cuts[i] && matchStart < cuts[i + 1]) { idx = i; break; }
    }
    const cur = sent.slice(cuts[idx], cuts[idx + 1]).trim();
    // 若当前分句本身已经含方位或距离词，优先只看本分句，避免被前一个地点的方位/里数串台！
    const hasOwnSpatial = /(?:向[东南西北]|往[东南西北]|朝[东南西北]|出[东南西北]?[城镇门]|[东南西北](?:郊|岸|侧|边|方|面|门)|顺流|溯流|对岸|过河|过桥|翻过|[零一二两三四五六七八九十百半几\d.]+\s*(?:里|公里|千米|米|个?时辰|刻钟|分钟|个?小时|站|日|天))/.test(cur);
    if (hasOwnSpatial) return cur;
    // 若本分句只是「便是XX」或「「XX」位于…」，拼上相邻的 1 个分句
    const prev = idx > 0 ? sent.slice(cuts[idx - 1], cuts[idx]).trim() : '';
    const next = idx + 2 < cuts.length ? sent.slice(cuts[idx + 1], cuts[idx + 2]).trim() : '';
    if (next && /(?:位于|藏在|距此|向[东南西北]|往[东南西北]|[一二两三四五六七八九十百\d]+\s*(?:里|公里|站|时辰|分钟))/.test(next)) {
        return `${cur}，${next}`;
    }
    return prev ? `${prev}，${cur}` : cur;
}

export function extractOfflineStoryRumors(storyText = '', currentPlaceName = '', worldview = 'fantasy') {
    const clean = String(storyText || '').trim();
    if (!clean) return [];
    const curHier = extractSettlementHierarchy(currentPlaceName, '');
    const curKey = normalizePlaceKey(currentPlaceName);
    const curLeafKey = normalizePlaceKey(curHier.leafName);
    const sentences = clean.split(/(?<=[。！？!?；\n])/).map(s => s.trim()).filter(Boolean);
    const results = [];
    const seenKeys = new Set();

    for (const sent of sentences) {
        if (sent.length < 6 || sent.length > 180) continue;
        if (!OFFLINE_RUMOR_CUE_RE.test(sent)) continue;
        if (/(?:刚从|来自|出生在|老家在|曾经住)/.test(sent) && !/(?:听说|传闻|据说|前往|去往|通往|可达|就在)/.test(sent)) continue;

        const rawMatches = [];
        OFFLINE_PREFIX_PLACE_RE.lastIndex = 0;
        let m;
        while ((m = OFFLINE_PREFIX_PLACE_RE.exec(sent)) !== null) {
            rawMatches.push({ raw: m[1], start: m.index, end: m.index + m[0].length });
        }
        OFFLINE_QUOTED_SUBJECT_RE.lastIndex = 0;
        while ((m = OFFLINE_QUOTED_SUBJECT_RE.exec(sent)) !== null) {
            if (!rawMatches.some(x => Math.abs(x.start - m.index) <= 2)) {
                rawMatches.push({ raw: m[1], start: m.index, end: m.index + m[0].length });
            }
        }
        rawMatches.sort((a, b) => a.start - b.start);

        for (const hit of rawMatches) {
            let name = hit.raw.replace(LEADING_DEBRIS_RE, '').trim();
            // 剔除误吸进地名前端的方位/量词前缀（如「东北部的红叶山庄」「三里外栖霞茶园」）
            name = name.replace(/^(?:向|往|朝)?(?:东北|东南|西北|西南|[东南西北])(?:方|边|侧|面|部)?(?:的)?/, '').trim();
            if (name.length < 3 || name.length > 10 || GENERIC_PLACE_PREFIX_RE.test(name)) continue;
            const rKey = normalizePlaceKey(name);
            if (!rKey || rKey === curKey || rKey === curLeafKey || seenKeys.has(rKey)) continue;

            const clause = extractLocalClause(sent, hit.start, hit.end);
            const { dir } = inferDirectionAndSpanFromText(name, clause, currentPlaceName, worldview);
            const km = parseStoryDistanceKm(clause, worldview);
            const hasGeoFlow = /(?:顺流|溯流|上游|下游|对岸|过河|过桥|进山|翻过|山腰|垭口)/.test(clause);
            if (!dir && km === null && !hasGeoFlow) continue;

            const distMatch = clause.match(/([零一二两三四五六七八九十百半几\d.]+\s*(?:余|多|来)?\s*(?:公里半|公里|千米|里半|里|米|步|个?时辰|刻钟|分钟|个?小时|个?站(?:路|地铁|电车|轻轨)?|日路程|天路程|日水路|日马车)|半里|半个?时辰|半个?小时|半日路程|河对岸|江对岸|过河|过桥|顺流而下|溯流而上)/);
            const quote = clause.replace(/^[，、\s「『“"‘']+|[，、\s」』”"’']+$/g, '').slice(0, 80);
            if (!verifyRumorQuote(quote, clean, name, currentPlaceName)) continue;

            seenKeys.add(rKey);
            results.push({
                name,
                kind: classifyAtlasPlace(name, clause),
                from: currentPlaceName || '',
                dir: dir || '',
                distance: distMatch ? distMatch[1].trim() : '',
                quote,
                source: 'offline',
            });
            if (results.length >= 3) return results;
        }
    }
    return results;
}

// 校验副模型顺带上报的传闻原句是否真实存在于本轮正文，彻底杜绝幻觉地名（对标四方世界 rumor.ts quoteOk）
export function verifyRumorQuote(quote = '', storyText = '', rumorName = '', currentPlaceName = '') {
    const nm = String(rumorName || '').trim();
    const q = String(quote || '').trim();
    const story = String(storyText || '');
    if (!nm || nm.length > 20 || q.length < 3 || !story) return false;
    if (currentPlaceName && normalizePlaceKey(nm) === normalizePlaceKey(currentPlaceName)) return false;

    const compact = s => String(s).replace(/[\s「」『』“”"‘’'，。！？；：、—…·・\-()（）]+/g, '');
    const cStory = compact(story);
    const cQuote = compact(q);
    const cName = compact(nm);
    if (cQuote.length < 3 || !cStory.includes(cQuote)) return false;
    // 地名核心词需出现在原句或正文中
    const leaf = nm.split(/\s*[·・\-—/／]\s*/).pop()?.trim() || nm;
    const cLeaf = compact(leaf);
    return Boolean(cLeaf && (cStory.includes(cLeaf) || cQuote.includes(cName)));
}

// ── Layer 1：聚落层级与城内微环 / 城门 / 近郊 / 远域城邦语义拆解 ──
const OUTSKIRTS_LEAF_RE = /(?:东郊|西郊|南郊|北郊|近郊|远郊|城外|镇外|村外|门外|农场|农庄|牧场|麦田|稻田|果园|茶园|桑麻|风车|矿洞|矿坑|洞窟|山洞|遗迹|废墟|废堡|森林|密林|竹林|竹海|林海|草庐|茅庐|古刹|禅寺|山门|剑宗|仙门|山谷|山腰|山顶|山坡|山道|雪山|营地|前哨|古墓|墓园|哨所|下游|上游)/;
const GATE_NAME_RE = /(?:东门|南门|西门|北门|城门|正门|瓮城)/;
const MACRO_SETTLEMENT_RE = /(?:王都|皇城|帝都|都城|主城|王城|州府|郡城|边城|要塞|堡垒|边关|关隘|山脉|雪山|大森林|海峡|群岛|迷宫|镇|城|村|寨|堡|港)$/;
const INTRA_SPOT_SUFFIX_RE = /(?:酒馆|酒吧|客栈|旅店|旅馆|驿馆|茶肆|茶馆|茶屋|酒楼|咖啡\S*|食堂|餐馆|餐厅|面包\S*|饼摊|集市|市场|商铺|商店|商店街|商业街|百货|书店|铁匠铺|武器店|药铺|药房|工房|工坊|公会|协会|市政\S*|官署|衙门|警局|神社|神殿|圣殿|教堂|寺院|祠堂|学院|学堂|书院|藏书阁|图书馆|钟楼|高塔|医院|诊所|医馆|宅邸|公寓|宿舍|小院|民居|广场|露台|街头|街角|老街|长街|小巷|石桥|木桥|古桥|渡口|码头|河畔)$/;

function detectGateDirection(text = '') {
    if (/东北门/.test(text)) return 'ne';
    if (/东南门/.test(text)) return 'se';
    if (/西北门/.test(text)) return 'nw';
    if (/西南门/.test(text)) return 'sw';
    if (/东门|东城门/.test(text)) return 'e';
    if (/西门|西城门/.test(text)) return 'w';
    if (/北门|北城门/.test(text)) return 'n';
    if (/南门|南城门|正门/.test(text)) return 's';
    return '';
}

export function extractSettlementHierarchy(placeName = '', description = '') {
    const raw = String(placeName || '').trim();
    const desc = String(description || '').trim();
    const parts = raw.split(/\s*[·・\-—/／]\s*/).map(s => s.trim()).filter(Boolean);

    let hubName = '';
    let leafName = raw;
    if (parts.length >= 2) {
        hubName = parts[0];
        leafName = parts[parts.length - 1];
    } else {
        const gatePrefix = raw.match(/^([\u4e00-\u9fa5]{2,6}?)(东门|南门|西门|北门|城门|正门)$/);
        const subPrefix = !gatePrefix && raw.match(/^([\u4e00-\u9fa5]{2,5}?(?:城|镇|村|都|府|港))(.{2,10})$/);
        if (gatePrefix) {
            hubName = gatePrefix[1];
            leafName = gatePrefix[2];
        } else if (subPrefix && !/^(?:城外|镇外|村外)/.test(raw)) {
            hubName = subPrefix[1];
            leafName = subPrefix[2];
        }
    }

    // 剔除「东郊/城外」尾缀还原母城名（如「阿克塞尔东郊」-> hubName: 阿克塞尔）
    if (hubName) {
        hubName = hubName.replace(/(?:东郊|西郊|南郊|北郊|近郊|城外|镇外|村外)$/, '').trim();
    } else {
        const outPrefix = raw.match(/^([\u4e00-\u9fa5]{2,5}?)(?:东郊|西郊|南郊|北郊|城外|镇外|东门外|西门外|南门外|北门外)/);
        if (outPrefix && !/^(?:小镇|县城|城池|村子)$/.test(outPrefix[1])) {
            hubName = outPrefix[1];
        }
    }

    const hubKey = hubName ? normalizePlaceKey(hubName) : '';
    const gateDir = detectGateDirection(raw);

    let zone = 'intra';
    if (OUTSKIRTS_LEAF_RE.test(raw) || /^(?:城外|镇外|村外|出城|离镇)/.test(desc)) {
        zone = 'outskirts';
    } else if (GATE_NAME_RE.test(leafName) && !/关隘|边关/.test(leafName)) {
        zone = 'gate';
    } else if (!hubName && MACRO_SETTLEMENT_RE.test(raw) && !INTRA_SPOT_SUFFIX_RE.test(raw)) {
        zone = 'macro';
    } else if (!hubName && /(?:王都|邻城|邻镇|边关|关隘|要塞|堡垒|雪山|山脉)/.test(raw)) {
        zone = 'macro';
    }

    return {
        hubName,
        hubKey,
        leafName,
        zone,
        gateDir,
    };
}

export function inferDirectionAndSpanFromText(placeName = '', contextText = '', prevPlaceName = '', worldview = 'fantasy') {
    const name = String(placeName || '').trim();
    const body = `${name} ${String(contextText || '')}`;

    let dir = '';
    const nameDirRules = [
        [/(?:东北)/, 'ne'], [/(?:东南)/, 'se'], [/(?:西北)/, 'nw'], [/(?:西南)/, 'sw'],
        [/(?:东门|东街|东郊|东区|东侧|东边|东岸|东山|东林|桥东|城东)/, 'e'],
        [/(?:西门|西街|西郊|西区|西侧|西边|西岸|西山|西林|桥西|城西)/, 'w'],
        [/(?:北门|北街|北郊|北区|北侧|北边|北岸|北山|北林|后山|桥北|城北|江北|河北)/, 'n'],
        [/(?:南门|南街|南郊|南区|南侧|南边|南岸|南山|南林|前街|桥南|城南|江南|河南)/, 's'],
    ];
    for (const [re, code] of nameDirRules) {
        if (re.test(name)) { dir = code; break; }
    }
    if (!dir) {
        const bodyDirRules = [
            [/向东北|往东北|朝东北|在东北|位于东北|东北方|东北边|东北侧|东北方向|东北(?=[零一二两三四五六七八九十百半几\d])/, 'ne'],
            [/向东南|往东南|朝东南|在东南|位于东南|东南方|东南边|东南侧|东南方向|东南(?=[零一二两三四五六七八九十百半几\d])/, 'se'],
            [/向西北|往西北|朝西北|在西北|位于西北|西北方|西北边|西北侧|西北方向|西北(?=[零一二两三四五六七八九十百半几\d])/, 'nw'],
            [/向西南|往西南|朝西南|在西南|位于西南|西南方|西南边|西南侧|西南方向|西南(?=[零一二两三四五六七八九十百半几\d])/, 'sw'],
            [/向东|往东|朝东|东门|东侧|东边|城东|以东|河东|正东/, 'e'],
            [/向西|往西|朝西|西门|西侧|西边|城西|以西|河西|正西/, 'w'],
            [/向北|往北|朝北|北门|北侧|北边|城北|以北|江北|河北|正北/, 'n'],
            [/向南|往南|朝南|南门|南侧|南边|城南|以南|江南|河南|正南/, 's'],
        ];
        for (const [re, code] of bodyDirRules) {
            if (re.test(body)) { dir = code; break; }
        }
    }

    const hierCur = extractSettlementHierarchy(name, contextText);
    const hierPrev = extractSettlementHierarchy(prevPlaceName, '');
    const km = parseStoryDistanceKm(body, worldview);

    let span = 'district';
    if (km !== null) {
        if (km <= 0.35) span = 'adjacent';
        else if (km <= 0.95) span = 'district';
        else if (km <= 2.8) span = 'outskirts';
        else span = 'region';
    } else if (hierCur.hubKey && hierCur.hubKey === hierPrev.hubKey && hierCur.zone !== 'outskirts') {
        span = 'adjacent';
    } else if (/隔壁|街角|拐角|对面|门外|院外|顺路|不远|几步|旁边/.test(body)) {
        span = 'adjacent';
    } else if (hierCur.zone === 'macro' || /王都|邻城|邻镇|远方|百里|十里|山脉|边境|异域|海峡|群岛|雪山|深渊|迷宫深处/.test(body)) {
        span = 'region';
    } else if (hierCur.zone === 'outskirts') {
        span = 'outskirts';
    }

    return { dir, span, km };
}

// 构造无界确定性大陆地形与水系场：坐标 (wx, wy) 近域单位 ≈ 公里，(0,0) 为起始聚落中心
export function createWorldAtlasField(seedInput, { hasSeaHint = false } = {}) {
    const seed = typeof seedInput === 'number' ? (seedInput >>> 0) : hashString(String(seedInput || 'atlas'));
    const rng = createRandom(seed);
    const noise = createNoise2D(rng.fork('terrain').seed);
    const seedSalt = (seed % 997) + 17;

    // 主河道：自上游 (-24) 向下游 (+24) 蜿蜒流过起始城镇一侧 0.28~0.35 单位，宽度由源头向下游自然渐宽
    const riverHorizontal = rng.chance(0.68);
    const riverBaseAngle = (riverHorizontal ? 0 : Math.PI / 2) + rng.range(-0.26, 0.26);
    const ux = Math.cos(riverBaseAngle), uy = Math.sin(riverBaseAngle);
    const nx = -uy, ny = ux;
    const riverSide = rng.chance(0.55) ? 1 : -1;
    const riverOffset = riverSide * rng.range(0.28, 0.36);
    const phaseA = rng.range(0, Math.PI * 2);
    const phaseB = rng.range(0, Math.PI * 2);

    const rawMainCtrl = [];
    for (let s = -24; s <= 24; s += 0.36) {
        const meander = Math.sin(s * 1.48 + phaseA) * 0.21
            + Math.sin(s * 0.54 + phaseB) * 0.42
            + (fbm2d(s * 0.42 + 11.3, 4.7, seedSalt, 3) - 0.5) * 0.52;
        const safeEnvelope = Math.min(1, 0.42 + Math.abs(s) * 0.45);
        let wx = ux * s + nx * (riverOffset + meander * safeEnvelope);
        let wy = uy * s + ny * (riverOffset + meander * safeEnvelope);
        const rOrigin = Math.hypot(wx, wy);
        if (rOrigin < 0.24) {
            const push = 0.24 / Math.max(0.02, rOrigin);
            wx *= push;
            wy *= push;
        }
        rawMainCtrl.push([wx, wy]);
    }
    const mainRiverPts = smoothPath(rawMainCtrl, 0.075);

    // 支流汇流位置：取中下游段，以顺滑 Y 字切线汇入主河（彻底消除生硬 V 字折管感）
    const joinIdx = Math.floor(mainRiverPts.length * rng.range(0.53, 0.61));
    const joinPt = mainRiverPts[joinIdx] || [1.0, 0.5];
    const jPrev = mainRiverPts[Math.max(0, joinIdx - 3)];
    const jNext = mainRiverPts[Math.min(mainRiverPts.length - 1, joinIdx + 3)];
    const localMainDownAng = Math.atan2(jNext[1] - jPrev[1], jNext[0] - jPrev[0]);

    const mainRiverHalfs = mainRiverPts.map((_, i) => {
        const t = i / Math.max(1, mainRiverPts.length - 1);
        const postConfluence = i >= joinIdx ? Math.min(0.012, (i - joinIdx) * 0.0012) : 0;
        const pulse = Math.sin(t * 26 + phaseA) * 0.006 + (fbm2d(t * 11.4, 2.1, seedSalt + 5, 2) - 0.5) * 0.018;
        return Math.max(0.030, 0.034 + t * 0.034 + postConfluence + pulse);
    });

    // 支流自汇流口溯源向山麓延伸：前 2.2 单位由顺流夹角 ~18° 渐变为山谷走向 ~62°，河口呈喇叭状自然融合
    const tribSide = -riverSide;
    const nearMouthAng = localMainDownAng + Math.PI + tribSide * 0.32;
    const farValleyAng = localMainDownAng + Math.PI + tribSide * rng.range(0.88, 1.20);
    const rawTribCtrl = [[joinPt[0], joinPt[1]]];
    let curX = joinPt[0];
    let curY = joinPt[1];
    const ds = 0.34;
    for (let s = ds; s <= 14.2; s += ds) {
        const blend = Math.min(1, s / 2.4);
        const smoothBlend = blend * blend * (3 - 2 * blend);
        const baseAng = nearMouthAng + (farValleyAng - nearMouthAng) * smoothBlend;
        const swayAmp = Math.min(1, s / 1.8);
        const sway = (Math.sin(s * 1.62 + phaseB) * 0.14
            + (fbm2d(s * 0.56 + 3.2, 8.9, seedSalt + 31, 3) - 0.5) * 0.38) * swayAmp * ds;
        const tx = Math.cos(baseAng), ty = Math.sin(baseAng);
        curX += tx * ds - ty * sway;
        curY += ty * ds + tx * sway;
        if (Math.hypot(curX, curY) < 0.25) {
            curX += -ty * 0.12 * tribSide;
            curY += tx * 0.12 * tribSide;
        }
        rawTribCtrl.push([curX, curY]);
    }
    const tribRiverPts = smoothPath(rawTribCtrl, 0.07);
    const tribRiverHalfs = tribRiverPts.map((_, i) => {
        const t = i / Math.max(1, tribRiverPts.length - 1);
        const mouthFlare = i < 6 ? Math.pow((6 - i) / 6, 1.7) * 0.014 : 0;
        return Math.max(0.014, 0.033 * (1 - t * 0.56) + mouthFlare + Math.sin(t * 17) * 0.003);
    });

    const rivers = [
        { id: 'main', points: mainRiverPts, halfs: mainRiverHalfs, flowSign: 1 },
        { id: 'trib', points: tribRiverPts, halfs: tribRiverHalfs, flowSign: -1 },
    ];

    const seaSide = hasSeaHint ? (riverHorizontal ? (ux >= 0 ? 'east' : 'west') : (uy >= 0 ? 'south' : 'north')) : '';
    const coastDist = 1.68 + rng.range(0, 0.45);

    function seaSignedDist(wx, wy) {
        if (!seaSide) return Infinity;
        const along = (seaSide === 'east' || seaSide === 'west') ? wy : wx;
        const waviness = (fbm2d(along * 0.28 + 5.1, 1.9, seedSalt + 71, 3) - 0.5) * 0.62
            + Math.sin(along * 0.55) * 0.18;
        const threshold = coastDist + waviness;
        if (seaSide === 'east') return threshold - wx;
        if (seaSide === 'west') return wx + threshold;
        if (seaSide === 'south') return threshold - wy;
        return wy + threshold;
    }

    function waterInfoAt(wx, wy) {
        const seaD = seaSignedDist(wx, wy);
        if (seaD <= 0) {
            const push = Math.abs(seaD) + 0.09;
            const bx = seaSide === 'east' ? wx - push : seaSide === 'west' ? wx + push : wx;
            const by = seaSide === 'south' ? wy - push : seaSide === 'north' ? wy + push : wy;
            return {
                inWater: true,
                waterKind: 'sea',
                distToWater: 0,
                nearestBankPoint: [bx, by],
                nearestRiverCenter: [bx, by],
                riverAngle: 0,
                waterNormalAngle: Math.atan2(wy - by, wx - bx),
            };
        }

        let minClearance = seaD;
        let bestRiver = null;
        for (const rv of rivers) {
            const near = nearestOnPolyline(wx, wy, rv.points);
            const segIdx = Math.min(rv.points.length - 2, Math.max(0, near.index));
            const [ax, ay] = rv.points[segIdx];
            const [bxSeg, bySeg] = rv.points[segIdx + 1] || [ax, ay];
            const sdx = bxSeg - ax, sdy = bySeg - ay;
            const slen2 = sdx * sdx + sdy * sdy;
            const projT = slen2 > 1e-8 ? Math.max(0, Math.min(1, ((wx - ax) * sdx + (wy - ay) * sdy) / slen2)) : 0;
            const projX = ax + sdx * projT;
            const projY = ay + sdy * projT;
            const hw = rv.halfs[segIdx] || 0.05;
            const clr = near.distance - hw;
            if (!bestRiver || clr < bestRiver.clr) {
                const ang = Math.atan2(sdy, sdx);
                const dx = wx - projX, dy = wy - projY;
                const dLen = Math.hypot(dx, dy);
                const outX = dLen > 1e-4 ? dx / dLen : -Math.sin(ang);
                const outY = dLen > 1e-4 ? dy / dLen : Math.cos(ang);
                bestRiver = {
                    riverId: rv.id,
                    segIdx,
                    clr,
                    hw,
                    center: [projX, projY],
                    bank: [projX + outX * (hw + 0.072), projY + outY * (hw + 0.072)],
                    ang,
                    toWaterAng: Math.atan2(-outY, -outX),
                };
            }
            if (clr < minClearance) minClearance = clr;
        }

        if (bestRiver && bestRiver.clr <= 0) {
            return {
                inWater: true,
                waterKind: 'river',
                riverId: bestRiver.riverId,
                riverSegIdx: bestRiver.segIdx,
                riverHalfWidth: bestRiver.hw,
                distToWater: 0,
                nearestBankPoint: bestRiver.bank,
                nearestRiverCenter: bestRiver.center,
                riverAngle: bestRiver.ang,
                waterNormalAngle: bestRiver.toWaterAng,
            };
        }

        return {
            inWater: false,
            waterKind: 'none',
            riverId: bestRiver ? bestRiver.riverId : 'main',
            riverSegIdx: bestRiver ? bestRiver.segIdx : 0,
            riverHalfWidth: bestRiver ? bestRiver.hw : 0.05,
            distToWater: Math.max(0, minClearance),
            nearestBankPoint: bestRiver ? bestRiver.bank : [wx, wy],
            nearestRiverCenter: bestRiver ? bestRiver.center : [wx, wy],
            riverAngle: bestRiver ? bestRiver.ang : 0,
            waterNormalAngle: bestRiver ? bestRiver.toWaterAng : 0,
        };
    }

    function elevationAt(wx, wy) {
        const wInfo = waterInfoAt(wx, wy);
        if (wInfo.inWater) return 0;
        const distOrigin = Math.hypot(wx, wy);
        // 留出宽阔平缓的起始城郭盆地与河谷走廊；外围山脉聚合成疏朗有致的群峰山带，杜绝满屏铺山
        const basinMask = Math.min(1, Math.max(0.05, (distOrigin - 0.85) / 2.25));
        const riverValleyMask = Math.min(1, Math.max(0, (wInfo.distToWater - 0.10) / 0.58));
        const ridgeRaw = 1 - Math.abs(fbm2d(wx * 0.27 + 7.4, wy * 0.27 - 3.1, seedSalt + 103, 4) * 2 - 1);
        const ridgeChain = Math.pow(Math.max(0, ridgeRaw), 1.92);
        const rangeCluster = Math.max(0, fbm2d(wx * 0.20 - 4.1, wy * 0.20 + 6.3, seedSalt + 137, 3) - 0.40) * 1.85;
        const passNoise = fbm2d(wx * 0.62 + 13.7, wy * 0.62 - 9.2, seedSalt + 179, 2);
        const passFactor = passNoise < 0.36 ? 0.48 + (passNoise / 0.36) * 0.52 : 1;
        const rolling = fbm2d(wx * 0.52 - 2.3, wy * 0.52 + 8.5, seedSalt + 151, 3) * 0.21;
        return Math.max(0, Math.min(1, (ridgeChain * (0.34 + rangeCluster * 0.72) * passFactor + rolling) * basinMask * (0.14 + 0.86 * riverValleyMask)));
    }

    function forestAt(wx, wy) {
        const wInfo = waterInfoAt(wx, wy);
        if (wInfo.inWater || wInfo.distToWater < 0.03) return 0;
        const distOrigin = Math.hypot(wx, wy);
        const townClear = Math.min(1, Math.max(0.12, distOrigin / 0.58));
        const f = fbm2d(wx * 0.78 + 19.1, wy * 0.78 - 11.4, seedSalt + 211, 3);
        return Math.max(0, Math.min(1, (f - 0.42) * 2.1 * townClear));
    }

    function moistureAt(wx, wy) {
        const wInfo = waterInfoAt(wx, wy);
        if (wInfo.inWater) return 1;
        const bankWet = Math.max(0, 1 - wInfo.distToWater / 0.32);
        const m = fbm2d(wx * 0.64 - 8.3, wy * 0.64 + 14.2, seedSalt + 257, 2);
        return Math.max(0, Math.min(1, bankWet * 0.72 + m * 0.38));
    }

    return {
        seed,
        seedSalt,
        noise,
        riverBaseAngle,
        rivers,
        joinPt,
        seaSide,
        coastDist,
        seaSignedDist,
        waterInfoAt,
        elevationAt,
        forestAt,
        moistureAt,
    };
}

// 100% 防落水物理吸附（支持「跨河锁定对岸半平面」约束，防止河对岸地点被吸回原岸）
export function snapPointToTerrain(field, targetWx, targetWy, category = 'residence', placedPoints = [], minGap = 0.16, { isShore = false, sideConstraint = null } = {}) {
    const tooClose = (x, y) => placedPoints.some(p => Math.hypot(p.wx - x, p.wy - y) < minGap);
    const passesSide = (x, y) => {
        if (!sideConstraint) return true;
        const { rx, ry, nx, ny } = sideConstraint;
        return (x - rx) * nx + (y - ry) * ny >= 0.03;
    };

    if (category === 'water_body') {
        if (field.seaSide) {
            const x = field.seaSide === 'east' ? field.coastDist + 0.55 : field.seaSide === 'west' ? -(field.coastDist + 0.55) : targetWx;
            const y = field.seaSide === 'south' ? field.coastDist + 0.55 : field.seaSide === 'north' ? -(field.coastDist + 0.55) : targetWy;
            return { wx: Number(x.toFixed(3)), wy: Number(y.toFixed(3)), snappedTo: 'water' };
        }
        return { wx: Number(targetWx.toFixed(3)), wy: Number(targetWy.toFixed(3)), snappedTo: 'lake' };
    }

    if (category === 'bridge') {
        const info = field.waterInfoAt(targetWx, targetWy);
        const [rx, ry] = info.nearestRiverCenter;
        if (Math.hypot(rx - targetWx, ry - targetWy) <= 1.8 && !tooClose(rx, ry)) {
            return { wx: Number(rx.toFixed(3)), wy: Number(ry.toFixed(3)), snappedTo: 'bridge', bridgeAngle: info.riverAngle + Math.PI / 2 };
        }
        const pts = field.rivers[0].points;
        let best = null;
        for (let i = 2; i < pts.length - 2; i++) {
            const [px, py] = pts[i];
            if (tooClose(px, py)) continue;
            const d = Math.hypot(px - targetWx, py - targetWy);
            if (!best || d < best.d) {
                const ang = Math.atan2(pts[i + 1][1] - pts[i - 1][1], pts[i + 1][0] - pts[i - 1][0]) + Math.PI / 2;
                best = { wx: px, wy: py, d, ang };
            }
        }
        if (best) return { wx: Number(best.wx.toFixed(3)), wy: Number(best.wy.toFixed(3)), snappedTo: 'bridge', bridgeAngle: best.ang };
    }

    if (category === 'shore' || isShore) {
        const info = field.waterInfoAt(targetWx, targetWy);
        const [bx, by] = info.nearestBankPoint;
        for (let r = 0; r <= 1.35; r += 0.055) {
            const steps = r === 0 ? 1 : 20;
            for (let k = 0; k < steps; k++) {
                const a = (k / steps) * Math.PI * 2;
                const cx = bx + Math.cos(a) * r;
                const cy = by + Math.sin(a) * r;
                if (!passesSide(cx, cy)) continue;
                const wi = field.waterInfoAt(cx, cy);
                if (!wi.inWater && wi.distToWater >= 0.042 && wi.distToWater <= 0.148 && !tooClose(cx, cy)) {
                    return {
                        wx: Number(cx.toFixed(3)),
                        wy: Number(cy.toFixed(3)),
                        snappedTo: 'shore',
                        pierAngle: wi.waterNormalAngle ?? 0,
                    };
                }
            }
        }
    }

    const maxElev = (category === 'ruin' || category === 'shrine' || category === 'forest') ? 0.86 : 0.64;
    const minBank = 0.092;
    for (const enforceSide of [true, false]) {
        if (!enforceSide && !sideConstraint) break;
        for (let r = 0; r <= 2.5; r += 0.062) {
            const steps = r === 0 ? 1 : 22;
            for (let k = 0; k < steps; k++) {
                const a = (k / steps) * Math.PI * 2 + r * 0.7;
                const cx = targetWx + Math.cos(a) * r;
                const cy = targetWy + Math.sin(a) * r;
                if (enforceSide && !passesSide(cx, cy)) continue;
                if (tooClose(cx, cy)) continue;
                const wi = field.waterInfoAt(cx, cy);
                if (wi.inWater || wi.distToWater < minBank) continue;
                if (field.elevationAt(cx, cy) > maxElev) continue;
                return { wx: Number(cx.toFixed(3)), wy: Number(cy.toFixed(3)), snappedTo: 'land' };
            }
        }
    }

    const fallback = field.waterInfoAt(targetWx, targetWy).nearestBankPoint;
    return { wx: Number(fallback[0].toFixed(3)), wy: Number(fallback[1].toFixed(3)), snappedTo: 'land' };
}

// ── Layer 3：水系流向、跨河对岸与进山地形导向求解器 ──
const CROSS_RIVER_RE = /(?:过桥|跨河|渡河|过河|河对岸|江对岸|溪对岸|对岸|彼岸)/;
const DOWNSTREAM_RE = /(?:顺流而下|顺水而下|沿河而下|顺江而下|下游|河口|入海口)/;
const UPSTREAM_RE = /(?:溯流而上|逆流而上|沿河而上|逆水而上|上游|河源|溪源|源头)/;
const INTO_MTN_RE = /(?:进山|入山|上山|山腰|山顶|半山|深山|后山|山洞|矿洞|矿坑|山口|关隘)/;

function stepAlongRiver(riverPts, startIdx, signedArcDist) {
    const dir = signedArcDist >= 0 ? 1 : -1;
    let rem = Math.abs(signedArcDist);
    let i = Math.max(0, Math.min(riverPts.length - 1, startIdx));
    while (rem > 0 && i + dir >= 0 && i + dir < riverPts.length) {
        const [x0, y0] = riverPts[i];
        const [x1, y1] = riverPts[i + dir];
        const seg = Math.hypot(x1 - x0, y1 - y0);
        if (seg >= rem && seg > 1e-6) {
            const t = rem / seg;
            return { x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, idx: i };
        }
        rem -= seg;
        i += dir;
    }
    return { x: riverPts[i][0], y: riverPts[i][1], idx: i };
}

function resolveGeographicTarget(field, anchor, dirCode, distUnits, contextBody, seedTag) {
    const ax = anchor?.wx ?? 0;
    const ay = anchor?.wy ?? 0;
    const wi = field.waterInfoAt(ax, ay);

    // 1. 明确跨河/过桥对岸：越过最近河道中心线落向对岸干爽陆地，并返回对岸半平面约束
    if (CROSS_RIVER_RE.test(contextBody)) {
        const [rx, ry] = wi.nearestRiverCenter;
        let vx = rx - ax;
        let vy = ry - ay;
        const vLen = Math.hypot(vx, vy);
        if (vLen > 1e-4) {
            vx /= vLen;
            vy /= vLen;
        } else if (dirCode && DIR_VECTORS[dirCode]) {
            [vx, vy] = DIR_VECTORS[dirCode];
        } else {
            vx = -Math.sin(wi.riverAngle);
            vy = Math.cos(wi.riverAngle);
        }
        const hw = wi.riverHalfWidth || 0.06;
        const beyond = Math.max(0.18, Math.min(0.65, distUnits * 0.45));
        return {
            wx: rx + vx * (hw + beyond),
            wy: ry + vy * (hw + beyond),
            sideConstraint: { rx, ry, nx: vx, ny: vy },
        };
    }

    // 2. 顺流而下 / 溯流而上：沿主河道弧长精确推进并贴靠同侧河岸
    if (DOWNSTREAM_RE.test(contextBody) || UPSTREAM_RE.test(contextBody)) {
        const sign = DOWNSTREAM_RE.test(contextBody) ? 1 : -1;
        const mainPts = field.rivers[0].points;
        const near = nearestOnPolyline(ax, ay, mainPts);
        const stepped = stepAlongRiver(mainPts, near.index, sign * distUnits);
        const [cx, cy] = mainPts[Math.max(0, Math.min(mainPts.length - 1, near.index))];
        const sideDot = (ax - cx) * (-Math.sin(wi.riverAngle)) + (ay - cy) * Math.cos(wi.riverAngle);
        const bankSign = sideDot >= 0 ? 1 : -1;
        const i0 = Math.max(0, stepped.idx - 1), i1 = Math.min(mainPts.length - 1, stepped.idx + 1);
        const ang = Math.atan2(mainPts[i1][1] - mainPts[i0][1], mainPts[i1][0] - mainPts[i0][0]);
        const bankOffset = (field.rivers[0].halfs[stepped.idx] || 0.05) + 0.13;
        return {
            wx: stepped.x + (-Math.sin(ang)) * bankSign * bankOffset,
            wy: stepped.y + Math.cos(ang) * bankSign * bankOffset,
            sideConstraint: null,
        };
    }

    // 3. 基础方位角（含微小自然摆角，避免多个同向地点排成死板尺规直线）
    let baseAng;
    if (dirCode && DIR_VECTORS[dirCode]) {
        const [dx, dy] = DIR_VECTORS[dirCode];
        const jitter = (((hashString(seedTag) % 21) - 10) * Math.PI) / 180; // ±10°
        baseAng = Math.atan2(dy, dx) + jitter;
    } else {
        const h = hashString(seedTag);
        baseAng = ((h % 360) * Math.PI) / 180;
    }

    // 4. 进山/矿洞/山腰/关隘：在期望方位扇区内自动搜寻高地山麓落点
    if (INTO_MTN_RE.test(contextBody) && distUnits >= 0.7) {
        const spanAng = dirCode ? Math.PI * 0.36 : Math.PI * 2;
        const samples = dirCode ? 9 : 16;
        let best = null;
        for (let k = 0; k < samples; k++) {
            const t = samples === 1 ? 0.5 : k / (samples - 1);
            const a = baseAng - spanAng / 2 + spanAng * t;
            const cx = ax + Math.cos(a) * distUnits;
            const cy = ay + Math.sin(a) * distUnits;
            const wCheck = field.waterInfoAt(cx, cy);
            if (wCheck.inWater) continue;
            const elev = field.elevationAt(cx, cy);
            // 偏好山麓与半山（0.36~0.68），避开极端绝顶
            const score = elev <= 0.72 ? elev : (1.44 - elev);
            if (!best || score > best.score) best = { wx: cx, wy: cy, score };
        }
        if (best) return { wx: best.wx, wy: best.wy, sideConstraint: null };
    }

    return {
        wx: ax + Math.cos(baseAng) * distUnits,
        wy: ay + Math.sin(baseAng) * distUnits,
        sideConstraint: null,
    };
}

// 综合四层空间锚定策略，计算单个非固定地点的理想世界坐标与所属聚落 Hub
export function inferAtlasAnchorPlacement({
    placeName = '',
    description = '',
    category = 'residence',
    prevAnchor = null,
    hubs = new Map(),
    field,
    worldview = 'fantasy',
    savedMeta = null,
    pointMeta = null,
    idx = 0,
}) {
    const pKey = normalizePlaceKey(placeName) || `idx_${idx}`;
    const hier = extractSettlementHierarchy(placeName, description);
    const contextBody = [
        pointMeta?.distance || '',
        savedMeta?.distance || '',
        placeName,
        description,
    ].filter(Boolean).join(' ');

    const inferred = inferDirectionAndSpanFromText(placeName, contextBody, prevAnchor?.name || '');
    const dirCode = savedMeta?.dir || pointMeta?.dir || hier.gateDir || inferred.dir;
    const spanCode = savedMeta?.span || pointMeta?.span || inferred.span;

    const parsedKm = parseStoryDistanceKm(contextBody, worldview);
    const clockKm = parsedKm === null
        ? estimateClockDeltaKm(
            savedMeta?.prevTime || pointMeta?.prevTime || '',
            savedMeta?.curTime || pointMeta?.curTime || '',
            worldview,
            contextBody,
        )
        : null;

    // 判定是否归属已有城镇聚落 Hub（Layer 1）
    let targetHub = (hier.hubKey && hubs.get(hier.hubKey)) || null;
    const explicitFar = (parsedKm !== null && parsedKm > 0.95)
        || (clockKm !== null && clockKm > 1.2)
        || spanCode === 'region'
        || spanCode === 'outskirts'
        || CROSS_RIVER_RE.test(contextBody);

    if (!targetHub && (hier.zone === 'intra' || hier.zone === 'gate') && !explicitFar && prevAnchor?.hubKey) {
        // 未写前缀的城内子场所（如从「冒险者公会」走到「蜜酒酒馆」或「东门」），自动归入当前所在城镇微环
        targetHub = hubs.get(prevAnchor.hubKey) || null;
    }

    // Case A：同城城门 —— 精准锁在母城郭东/南/西/北城垣出口位
    if (targetHub && hier.zone === 'gate') {
        const gDir = hier.gateDir || dirCode || 'e';
        const [gx, gy] = DIR_VECTORS[gDir] || [1, 0];
        const gateR = Math.min(0.46, 0.31 + targetHub.count * 0.022);
        return {
            wx: targetHub.cx + gx * gateR,
            wy: targetHub.cy + gy * gateR * 0.92,
            hubKey: targetHub.hubKey,
            hubName: targetHub.name,
            zone: 'gate',
            dir: gDir,
            span: 'district',
            sideConstraint: null,
        };
    }

    // Case B：同城街坊铺面/广场/临城河畔 —— 紧凑排布于母城郭 0.16~0.34 单位街巷圈内
    if (targetHub && hier.zone === 'intra' && !CROSS_RIVER_RE.test(contextBody)) {
        if (category === 'bridge' || category === 'shore' || isShorePlace(placeName, description)) {
            const wi = field.waterInfoAt(targetHub.cx, targetHub.cy);
            const [bx, by] = category === 'bridge' ? wi.nearestRiverCenter : wi.nearestBankPoint;
            if (Math.hypot(bx - targetHub.cx, by - targetHub.cy) <= 0.72) {
                return {
                    wx: bx,
                    wy: by,
                    hubKey: targetHub.hubKey,
                    hubName: targetHub.name,
                    zone: 'intra',
                    dir: dirCode,
                    span: 'adjacent',
                    sideConstraint: null,
                };
            }
        }

        const isCorePlaza = /(?:广场|中心|公会|市政|衙门|钟楼|主殿)/.test(hier.leafName);
        const slotIdx = targetHub.count;
        const golden = 2.39996323;
        let ang;
        if (dirCode && DIR_VECTORS[dirCode]) {
            const [dx, dy] = DIR_VECTORS[dirCode];
            ang = Math.atan2(dy, dx) + (((hashString(pKey) % 19) - 9) * Math.PI) / 180;
        } else {
            ang = slotIdx * golden + ((hashString(targetHub.hubKey) % 90) * Math.PI) / 180;
        }
        const ringR = isCorePlaza
            ? 0.14
            : parsedKm !== null
                ? Math.max(0.16, Math.min(0.36, parsedKm))
                : Math.min(0.36, 0.19 + Math.floor(slotIdx / 3) * 0.075);
        const basePt = (spanCode === 'adjacent' && prevAnchor && prevAnchor.hubKey === targetHub.hubKey && !dirCode)
            ? { wx: (targetHub.cx + prevAnchor.wx) * 0.5, wy: (targetHub.cy + prevAnchor.wy) * 0.5 }
            : { wx: targetHub.cx, wy: targetHub.cy };

        return {
            wx: basePt.wx + Math.cos(ang) * ringR,
            wy: basePt.wy + Math.sin(ang) * ringR * 0.92,
            hubKey: targetHub.hubKey,
            hubName: targetHub.name,
            zone: 'intra',
            dir: dirCode,
            span: 'adjacent',
            sideConstraint: null,
        };
    }

    // Case C：城外近郊（麦田/森林/矿洞）或远方异地城邦（邻镇/关隘/王都）
    const refAnchor = targetHub
        ? { wx: targetHub.cx, wy: targetHub.cy, name: targetHub.name }
        : (prevAnchor || { wx: 0, wy: 0, name: '' });

    const spanFallbackKm = spanCode === 'adjacent' ? 0.24
        : spanCode === 'district' ? 0.58
            : spanCode === 'outskirts' ? 1.55
                : spanCode === 'region' ? 6.2 : null;
    const zoneDefaultKm = hier.zone === 'outskirts' ? 1.50 : hier.zone === 'macro' ? 5.8 : 0.65;
    const effectiveKm = parsedKm ?? clockKm ?? spanFallbackKm ?? zoneDefaultKm;
    const distUnits = distanceKmToWorldUnits(effectiveKm);

    const geo = resolveGeographicTarget(field, refAnchor, dirCode, distUnits, contextBody, `${pKey}:${idx}`);
    const newHubKey = hier.zone === 'macro' ? pKey : (hier.zone === 'intra' && hier.hubKey ? hier.hubKey : '');
    const newHubName = hier.zone === 'macro' ? placeName : (hier.hubName || '');

    return {
        wx: geo.wx,
        wy: geo.wy,
        hubKey: newHubKey,
        hubName: newHubName,
        zone: hier.zone,
        dir: dirCode,
        span: spanCode,
        distanceKm: effectiveKm,
        sideConstraint: geo.sideConstraint,
    };
}

// 世界坐标 (wx, wy) 与数据库 0..1 坐标的平滑可逆映射
const DB_HALF_SPAN_X = 5.2;
const DB_HALF_SPAN_Y = 3.25;

export function worldToDbNormalized(wx, wy) {
    const mapAxis = (v, halfSpan) => {
        const t = Math.tanh(v / halfSpan);
        return Number((0.5 + t * 0.42).toFixed(4));
    };
    return [mapAxis(wx, DB_HALF_SPAN_X), mapAxis(wy, DB_HALF_SPAN_Y)];
}

export function dbNormalizedToWorld(nx, ny, scaleSpan = 1) {
    const unmapAxis = (u, halfSpan) => {
        const clamped = Math.max(-0.92, Math.min(0.92, (Number(u) - 0.5) / 0.42));
        return Math.atanh(clamped) * halfSpan * scaleSpan;
    };
    return [unmapAxis(nx, DB_HALF_SPAN_X), unmapAxis(ny, DB_HALF_SPAN_Y)];
}

// ── Layer 4：因果前缀守恒松弛（仅微调后加入的非固定点以避让既有地点，保证扩图时老地点世界坐标 100% 恒定不漂移） ──
function relaxInferredLandNodes(field, placed) {
    if (placed.length < 3) return;
    for (let iter = 0; iter < 5; iter++) {
        for (let j = 1; j < placed.length; j++) {
            const b = placed[j];
            if (b.fixedCoord || b.snappedTo !== 'land' || b.hasSideConstraint) continue;
            let sx = 0, sy = 0;
            for (let i = 0; i < j; i++) {
                const a = placed[i];
                const sameHub = a.hubKey && a.hubKey === b.hubKey;
                const minDist = sameHub ? 0.165 : 0.25;
                const dx = b.wx - a.wx, dy = b.wy - a.wy;
                const d = Math.hypot(dx, dy);
                if (d >= minDist || d < 1e-5) continue;
                const push = (minDist - d) * 0.65;
                sx += (dx / d) * push;
                sy += (dy / d) * push;
            }
            if (sx === 0 && sy === 0) continue;
            const nx = b.wx + sx + (b.idealWx - b.wx) * 0.12;
            const ny = b.wy + sy + (b.idealWy - b.wy) * 0.12;
            const wi = field.waterInfoAt(nx, ny);
            if (!wi.inWater && wi.distToWater >= 0.088 && field.elevationAt(nx, ny) <= 0.68) {
                b.wx = Number(nx.toFixed(3));
                b.wy = Number(ny.toFixed(3));
            }
        }
    }
}

// ── 聚落街坊与城垣轮廓聚类器（将同一城镇内的散点聚合成有广场、街巷与城门楼的有机城郭） ──
function buildSettlementClusters(field, visibleNodes, bounds, worldview = 'fantasy') {
    const urbanNodes = visibleNodes.filter(n => URBAN_CLUSTER_CATS.has(n.category));
    if (!urbanNodes.length) return [];

    const m = urbanNodes.length;
    const parent = Array.from({ length: m }, (_, i) => i);
    const find = x => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const unite = (a, b) => { parent[find(a)] = find(b); };

    const crossesWater = (a, b) => {
        for (let s = 1; s <= 5; s++) {
            const t = s / 6;
            if (field.waterInfoAt(a.wx + (b.wx - a.wx) * t, a.wy + (b.wy - a.wy) * t).inWater) return true;
        }
        return false;
    };

    for (let i = 0; i < m; i++) {
        for (let j = i + 1; j < m; j++) {
            const a = urbanNodes[i], b = urbanNodes[j];
            const d = Math.hypot(a.wx - b.wx, a.wy - b.wy);
            const sameHub = Boolean(a.hubKey && a.hubKey === b.hubKey);
            if (((sameHub && d <= 1.08) || d <= 0.78) && !crossesWater(a, b)) {
                const midElev = field.elevationAt((a.wx + b.wx) * 0.5, (a.wy + b.wy) * 0.5);
                if (midElev < 0.54) unite(i, j);
            }
        }
    }

    const groups = new Map();
    for (let i = 0; i < m; i++) {
        const root = find(i);
        if (!groups.has(root)) groups.set(root, []);
        groups.get(root).push(urbanNodes[i]);
    }

    const medievalLike = worldview === 'fantasy' || worldview === 'ancient' || worldview === 'taisho' || worldview === 'magic';
    const toPx = (wx, wy) => [
        ((wx - bounds.minWx) / bounds.spanW) * ATLAS_CANVAS_WIDTH,
        ((wy - bounds.minWy) / bounds.spanH) * ATLAS_CANVAS_HEIGHT,
    ];

    const settlements = [];
    let sIdx = 0;
    for (const members of groups.values()) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        let sumX = 0, sumY = 0;
        for (const n of members) {
            sumX += n.wx; sumY += n.wy;
            if (n.wx < minX) minX = n.wx;
            if (n.wx > maxX) maxX = n.wx;
            if (n.wy < minY) minY = n.wy;
            if (n.wy > maxY) maxY = n.wy;
        }
        const cx = (minX + maxX) * 0.5 * 0.65 + (sumX / members.length) * 0.35;
        const cy = (minY + maxY) * 0.5 * 0.65 + (sumY / members.length) * 0.35;

        const hasFortKeyword = members.some(n => n.category === 'castle' || n.category === 'gate' || /(?:城|镇|都|府|堡|要塞|关)/.test(n.name));
        const isVillageOnly = members.length === 1 && /(?:村|庄|小院|农舍)/.test(members[0].name) && members[0].category === 'residence';
        const isWalled = medievalLike && !isVillageOnly && (members.length >= 2 || hasFortKeyword);

        const padWx = members.length >= 3 ? 0.21 : members.length === 2 ? 0.18 : 0.16;
        const rx = Math.max(0.20, (maxX - minX) * 0.5 + padWx);
        const ry = Math.max(0.17, (maxY - minY) * 0.5 + padWx * 0.9);

        // 生成 28 顶点有机石砌城垣多边形，遇河自动贴合干爽河堤绝不入水
        const wallVerts = 28;
        const wallWorld = [];
        const seedOff = hashString(members[0].pKey || String(sIdx));
        for (let k = 0; k < wallVerts; k++) {
            const a = (k / wallVerts) * Math.PI * 2;
            const wobble = 1 + (fbm2d(Math.cos(a) * 1.6 + 3.1, Math.sin(a) * 1.6 + (seedOff % 37), field.seedSalt + 41, 2) - 0.5) * 0.22;
            let wx = cx + Math.cos(a) * rx * wobble;
            let wy = cy + Math.sin(a) * ry * wobble;

            // 确保每个城内非城门成员都包裹在城垣内侧
            for (const mem of members) {
                if (mem.category === 'bridge' || mem.category === 'shore') continue;
                const mdx = mem.wx - cx, mdy = mem.wy - cy;
                const mAng = Math.atan2(mdy, mdx);
                const angDiff = Math.abs(Math.atan2(Math.sin(a - mAng), Math.cos(a - mAng)));
                if (angDiff < 0.42) {
                    const needR = Math.hypot(mdx, mdy) + (mem.category === 'gate' ? 0.03 : 0.13);
                    const curR = Math.hypot(wx - cx, wy - cy);
                    if (curR < needR) {
                        wx = cx + Math.cos(a) * needR;
                        wy = cy + Math.sin(a) * needR;
                    }
                }
            }

            // 防护城垣落水：若顶点触水，沿朝城心方向退回河堤岸线内侧，兜底吸附至干爽河岸
            const wi = field.waterInfoAt(wx, wy);
            if (wi.inWater || wi.distToWater < 0.032) {
                let fixed = false;
                for (let pull = 0.10; pull <= 0.92; pull += 0.08) {
                    const tx = wx + (cx - wx) * pull;
                    const ty = wy + (cy - wy) * pull;
                    const tw = field.waterInfoAt(tx, ty);
                    if (!tw.inWater && tw.distToWater >= 0.032) {
                        wx = tx; wy = ty;
                        fixed = true;
                        break;
                    }
                }
                if (!fixed) {
                    [wx, wy] = wi.nearestBankPoint;
                }
            }
            wallWorld.push([wx, wy]);
        }

        const [cPx, cPy] = toPx(cx, cy);
        const hubTitle = members.find(n => n.hubName)?.hubName
            || members.find(n => n.category === 'castle' || n.category === 'guild')?.name?.split(/\s*[·・\-—/／]\s*/)[0]
            || members[0].name.split(/\s*[·・\-—/／]\s*/)[0];

        settlements.push({
            id: `settlement_${sIdx++}`,
            name: hubTitle,
            cx,
            cy,
            rx,
            ry,
            px: cPx,
            py: cPy,
            rxPx: (rx / bounds.spanW) * ATLAS_CANVAS_WIDTH,
            ryPx: (ry / bounds.spanH) * ATLAS_CANVAS_HEIGHT,
            isWalled,
            visited: members.some(n => n.visited),
            memberIds: members.map(n => n.id),
            memberKeys: members.map(n => n.pKey),
            members,
            wallWorld,
            wallPx: wallWorld.map(([wx, wy]) => toPx(wx, wy)),
            gates: [],
        });
    }

    return settlements;
}

function attachSettlementGates(settlements, roads, bounds) {
    const toPx = (wx, wy) => [
        ((wx - bounds.minWx) / bounds.spanW) * ATLAS_CANVAS_WIDTH,
        ((wy - bounds.minWy) / bounds.spanH) * ATLAS_CANVAS_HEIGHT,
    ];
    const segIntersect = (p1, p2, p3, p4) => {
        const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0]);
        if (Math.abs(d) < 1e-9) return null;
        const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d;
        const u = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d;
        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
            return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
        }
        return null;
    };

    for (const st of settlements) {
        if (!st.isWalled || st.wallWorld.length < 4) continue;
        const gates = [];
        // 1) 显式城门地点优先挂城楼
        for (const mem of st.members) {
            if (mem.category === 'gate') {
                let best = null;
                for (let i = 0; i < st.wallWorld.length; i++) {
                    const wp = st.wallWorld[i];
                    const d = Math.hypot(wp[0] - mem.wx, wp[1] - mem.wy);
                    if (!best || d < best.d) {
                        const prev = st.wallWorld[(i - 1 + st.wallWorld.length) % st.wallWorld.length];
                        const next = st.wallWorld[(i + 1) % st.wallWorld.length];
                        best = { wx: wp[0], wy: wp[1], d, wallAngle: Math.atan2(next[1] - prev[1], next[0] - prev[0]) };
                    }
                }
                if (best) {
                    const [px, py] = toPx(best.wx, best.wy);
                    gates.push({ wx: best.wx, wy: best.wy, px, py, angle: best.wallAngle, label: mem.name });
                }
            }
        }
        // 2) 出城驿道与城墙多边形交点自动开城门阙口
        for (const road of roads) {
            for (let r = 0; r + 1 < road.points.length; r++) {
                const a = road.points[r], b = road.points[r + 1];
                for (let w = 0; w < st.wallWorld.length; w++) {
                    const c = st.wallWorld[w];
                    const dPt = st.wallWorld[(w + 1) % st.wallWorld.length];
                    const hit = segIntersect(a, b, c, dPt);
                    if (hit && gates.every(g => Math.hypot(g.wx - hit[0], g.wy - hit[1]) > 0.14)) {
                        const [px, py] = toPx(hit[0], hit[1]);
                        gates.push({
                            wx: hit[0],
                            wy: hit[1],
                            px,
                            py,
                            angle: Math.atan2(dPt[1] - c[1], dPt[0] - c[0]),
                            label: '',
                        });
                    }
                }
            }
        }
        st.gates = gates.slice(0, 5);
    }
}

// 解析整张大地图的所有地点世界坐标、聚落城郭、已踏足显影集、行迹连线与当前渐进画幅边界
export function buildGrowingAtlasState({
    seed,
    worldview = 'fantasy',
    points = [],
    savedCoords = {},
    visitedKeys = [],
    walkSequence = [],
    freshKey = '',
    currentKey = '',
    expandAll = false,
} = {}) {
    const hasSeaHint = points.some(p => SEA_HINT_RE.test(`${p.name || ''} ${p.description || ''}`));
    const field = createWorldAtlasField(seed, { hasSeaHint });

    const visitedSet = new Set(Array.from(visitedKeys || []).map(normalizePlaceKey).filter(Boolean));
    const normCurrent = normalizePlaceKey(currentKey);
    const normFresh = normalizePlaceKey(freshKey);
    if (normCurrent) visitedSet.add(normCurrent);

    if (visitedSet.size === 0 && points.length > 0) {
        const firstReal = points.find(p => !p.rumor) || points[0];
        visitedSet.add(normalizePlaceKey(firstReal.name || firstReal.id));
    }

    const fixedDbPts = points.filter(p => Number.isFinite(p.x) && Number.isFinite(p.y) && !p.auto && !p.rumor);
    let dbScale = 0.65;
    if (fixedDbPts.length >= 2) {
        const xs = fixedDbPts.map(p => p.x), ys = fixedDbPts.map(p => p.y);
        const rawSpan = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
        dbScale = fixedDbPts.length <= 3 ? 0.36 : fixedDbPts.length <= 6 ? 0.55 : rawSpan > 0.5 ? 0.78 : 0.62;
    }

    const placed = [];
    const byKey = new Map();
    const hubs = new Map();

    const registerNodeInHub = (node, hubKey, hubName) => {
        if (!hubKey) return;
        const existing = hubs.get(hubKey);
        if (!existing) {
            hubs.set(hubKey, { hubKey, name: hubName || node.name, cx: node.wx, cy: node.wy, count: 1 });
        } else {
            existing.count += 1;
        }
    };

    for (let idx = 0; idx < points.length; idx++) {
        const pt = points[idx];
        const pKey = normalizePlaceKey(pt.name || pt.id) || `idx_${idx}`;
        const category = classifyAtlasPlace(pt.name, pt.description);
        const saved = savedCoords[pKey] || null;
        const hier = extractSettlementHierarchy(pt.name, pt.description);

        let targetWx = 0;
        let targetWy = 0;
        let fixedCoord = false;
        let hubKey = hier.hubKey || '';
        let hubName = hier.hubName || '';
        let zone = hier.zone;
        let sideConstraint = null;

        if (saved && Number.isFinite(saved.wx) && Number.isFinite(saved.wy)) {
            targetWx = saved.wx;
            targetWy = saved.wy;
            fixedCoord = Boolean(pt.manual || saved.manual);
            if (saved.hubKey) hubKey = saved.hubKey;
        } else if (idx === 0 && (!Number.isFinite(pt.x) || pt.auto)) {
            targetWx = 0;
            targetWy = 0;
            fixedCoord = true;
            if (!hubKey && zone !== 'outskirts') {
                hubKey = zone === 'macro' ? pKey : '__origin_hub__';
                hubName = hier.hubName || pt.name.split(/\s*[·・\-—/／]\s*/)[0];
            }
        } else if (Number.isFinite(pt.x) && Number.isFinite(pt.y) && !pt.auto) {
            [targetWx, targetWy] = dbNormalizedToWorld(pt.x, pt.y, dbScale);
            fixedCoord = true;
            if (!hubKey && zone === 'macro') {
                hubKey = pKey;
                hubName = pt.name;
            }
        } else {
            const fromRefKey = normalizePlaceKey(saved?.fromKey || pt.from || '');
            const primaryOrigin = placed.find(n => !n.rumor) || placed[0] || { wx: 0, wy: 0, name: '', hubKey: '' };
            const prevAnchor = (fromRefKey && byKey.get(fromRefKey))
                || (hier.hubKey && byKey.get(hier.hubKey))
                || primaryOrigin;

            const anchored = inferAtlasAnchorPlacement({
                placeName: pt.name,
                description: pt.description,
                category,
                prevAnchor,
                hubs,
                field,
                worldview,
                savedMeta: saved,
                pointMeta: pt,
                idx,
            });
            targetWx = anchored.wx;
            targetWy = anchored.wy;
            hubKey = anchored.hubKey || hubKey;
            hubName = anchored.hubName || hubName;
            zone = anchored.zone;
            sideConstraint = anchored.sideConstraint;
        }

        const minGap = (hubKey && zone === 'intra') ? 0.155 : (points.length <= 4 ? 0.18 : 0.23);
        const shoreFlag = isShorePlace(pt.name, pt.description);
        const snapped = snapPointToTerrain(field, targetWx, targetWy, category, placed, minGap, {
            isShore: shoreFlag,
            sideConstraint,
        });
        const isCurrent = !pt.rumor && (normCurrent ? pKey === normCurrent : idx === 0);
        const isVisited = !pt.rumor && (isCurrent || visitedSet.has(pKey));
        const isFresh = Boolean(!pt.rumor && normFresh && pKey === normFresh);

        // 三级舆图图钉层级：hub（主城/要塞/核心地标大圆章）、spot（城内街坊次级钉）、rumor（未踏足传闻签钉）
        const markerTier = pt.rumor || !isVisited
            ? 'rumor'
            : (zone === 'macro' || category === 'castle' || category === 'guild' || category === 'shrine' || category === 'ruin' || idx === 0)
                ? 'hub'
                : 'spot';

        const node = {
            ...pt,
            pKey,
            category,
            zone,
            hubKey,
            hubName,
            markerTier,
            fixedCoord,
            hasSideConstraint: Boolean(sideConstraint),
            idealWx: snapped.wx,
            idealWy: snapped.wy,
            isShore: shoreFlag || category === 'shore',
            wx: snapped.wx,
            wy: snapped.wy,
            snappedTo: snapped.snappedTo,
            bridgeAngle: snapped.bridgeAngle ?? null,
            pierAngle: snapped.pierAngle ?? null,
            visited: isVisited,
            current: isCurrent,
            fresh: isFresh,
            rumor: Boolean(pt.rumor || !isVisited),
        };
        placed.push(node);
        if (!byKey.has(pKey)) byKey.set(pKey, node);
        if (URBAN_CLUSTER_CATS.has(category) && zone !== 'outskirts') {
            registerNodeInHub(node, hubKey, hubName);
        }
    }

    // 对非固定推演点执行温和弹簧松弛，确保街坊紧凑而不拥挤叠压
    relaxInferredLandNodes(field, placed);

    // 计算「随探索渐进扩大」的世界视窗包络框（保持 16:10 画幅比）
    const visitedNodes = placed.filter(n => n.visited);
    let focusNodes = placed;
    let hasDistantHiddenByCrop = false;

    if (!expandAll && visitedNodes.length > 0 && placed.length > visitedNodes.length) {
        let vx0 = Infinity, vy0 = Infinity, vx1 = -Infinity, vy1 = -Infinity;
        for (const v of visitedNodes) {
            vx0 = Math.min(vx0, v.wx); vy0 = Math.min(vy0, v.wy);
            vx1 = Math.max(vx1, v.wx); vy1 = Math.max(vy1, v.wy);
        }
        const vCx = (vx0 + vx1) / 2, vCy = (vy0 + vy1) / 2;
        // 默认纳入已踏足圈外围的近郊传闻点，过远异国/王都可通过「全境总览」一键展开
        const vRadius = Math.max(1.25, Math.hypot(vx1 - vx0, vy1 - vy0) * 0.72 + 1.45);
        const nearSet = placed.filter(n => n.visited || Math.hypot(n.wx - vCx, n.wy - vCy) <= vRadius);
        if (nearSet.length < placed.length) {
            hasDistantHiddenByCrop = true;
            focusNodes = nearSet;
        }
    }

    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const n of (focusNodes.length ? focusNodes : [{ wx: 0, wy: 0 }])) {
        x0 = Math.min(x0, n.wx); y0 = Math.min(y0, n.wy);
        x1 = Math.max(x1, n.wx); y1 = Math.max(y1, n.wy);
    }
    if (!Number.isFinite(x0)) { x0 = -0.4; x1 = 0.4; y0 = -0.25; y1 = 0.25; }

    const rawW = x1 - x0;
    const rawH = y1 - y0;
    const margin = Math.max(0.46, Math.max(rawW, rawH) * 0.28);
    const aspect = ATLAS_CANVAS_WIDTH / ATLAS_CANVAS_HEIGHT;
    let spanW = Math.max(1.56, rawW + margin * 2);
    let spanH = Math.max(0.975, rawH + margin * 2);
    if (spanW / spanH > aspect) spanH = spanW / aspect;
    else spanW = spanH * aspect;

    const centerWx = (x0 + x1) / 2;
    const centerWy = (y0 + y1) / 2;
    const bounds = {
        minWx: centerWx - spanW / 2,
        maxWx: centerWx + spanW / 2,
        minWy: centerWy - spanH / 2,
        maxWy: centerWy + spanH / 2,
        spanW,
        spanH,
        centerWx,
        centerWy,
        pxPerUnit: ATLAS_CANVAS_WIDTH / spanW,
    };

    const visibleNodes = placed
        .filter(n => n.wx >= bounds.minWx + spanW * 0.03 && n.wx <= bounds.maxWx - spanW * 0.03
            && n.wy >= bounds.minWy + spanH * 0.03 && n.wy <= bounds.maxWy - spanH * 0.03)
        .map(n => ({
            ...n,
            u: (n.wx - bounds.minWx) / bounds.spanW,
            v: (n.wy - bounds.minWy) / bounds.spanH,
            px: ((n.wx - bounds.minWx) / bounds.spanW) * ATLAS_CANVAS_WIDTH,
            py: ((n.wy - bounds.minWy) / bounds.spanH) * ATLAS_CANVAS_HEIGHT,
        }));

    const settlements = buildSettlementClusters(field, visibleNodes, bounds, worldview);
    const roads = buildAtlasRoadNetwork(field, visibleNodes, bounds);
    attachSettlementGates(settlements, roads, bounds);
    const walkedEdges = buildWalkedTrail(visibleNodes, roads, walkSequence);

    return {
        field,
        worldview,
        bounds,
        allNodes: placed,
        nodes: visibleNodes,
        settlements,
        roads,
        walkedEdges,
        visitedCount: placed.filter(n => n.visited).length,
        totalCount: placed.length,
        hasDistantHiddenByCrop,
    };
}

// ── 地形感知山口/河谷 A* 驿道寻路（自动绕开陡峭主峰、顺着低海拔鞍部山口与垂直渡河位铺路） ──
function routeValleyPathAStar(field, a, b) {
    const pad = Math.max(0.65, Math.hypot(b.wx - a.wx, b.wy - a.wy) * 0.32);
    const minX = Math.min(a.wx, b.wx) - pad;
    const maxX = Math.max(a.wx, b.wx) + pad;
    const minY = Math.min(a.wy, b.wy) - pad;
    const maxY = Math.max(a.wy, b.wy) + pad;
    const GW = 40, GH = 28;
    const cellW = (maxX - minX) / (GW - 1);
    const cellH = (maxY - minY) / (GH - 1);

    const toCell = (wx, wy) => [
        Math.max(0, Math.min(GW - 1, Math.round((wx - minX) / cellW))),
        Math.max(0, Math.min(GH - 1, Math.round((wy - minY) / cellH))),
    ];
    const toWorld = (gx, gy) => [minX + gx * cellW, minY + gy * cellH];

    const [sx, sy] = toCell(a.wx, a.wy);
    const [ex, ey] = toCell(b.wx, b.wy);
    if (sx === ex && sy === ey) return [[a.wx, a.wy], [b.wx, b.wy]];

    const N = GW * GH;
    const gScore = new Float32Array(N).fill(Infinity);
    const fScore = new Float32Array(N).fill(Infinity);
    const cameFrom = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const terrainCost = new Float32Array(N);

    for (let gy = 0; gy < GH; gy++) {
        for (let gx = 0; gx < GW; gx++) {
            const [wx, wy] = toWorld(gx, gy);
            const wi = field.waterInfoAt(wx, wy);
            if (wi.inWater && wi.waterKind === 'sea') {
                terrainCost[gy * GW + gx] = 999;
                continue;
            }
            const elev = field.elevationAt(wx, wy);
            let penalty = 1 + elev * 1.35;
            if (elev > 0.43) {
                penalty += Math.pow((elev - 0.43) / 0.16, 2) * 15;
            }
            if (wi.inWater && wi.waterKind === 'river') {
                // 涉河代价较高，迫使驿道尽量垂直渡河一次而非顺着河水蹚行
                penalty += 6.2;
            }
            terrainCost[gy * GW + gx] = penalty;
        }
    }

    const startIdx = sy * GW + sx;
    const endIdx = ey * GW + ex;
    gScore[startIdx] = 0;
    fScore[startIdx] = Math.hypot((ex - sx) * cellW, (ey - sy) * cellH);
    const open = [startIdx];

    const dirs = [
        [1, 0], [-1, 0], [0, 1], [0, -1],
        [1, 1], [1, -1], [-1, 1], [-1, -1],
    ];

    while (open.length > 0) {
        let bestPos = 0;
        for (let i = 1; i < open.length; i++) {
            if (fScore[open[i]] < fScore[open[bestPos]]) bestPos = i;
        }
        const cur = open[bestPos];
        open[bestPos] = open[open.length - 1];
        open.pop();

        if (cur === endIdx) break;
        if (closed[cur]) continue;
        closed[cur] = 1;

        const cx = cur % GW;
        const cy = (cur / GW) | 0;
        for (const [dx, dy] of dirs) {
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
            const nb = ny * GW + nx;
            if (closed[nb] || terrainCost[nb] >= 900) continue;
            const stepWorld = Math.hypot(dx * cellW, dy * cellH);
            const tentative = gScore[cur] + stepWorld * (terrainCost[cur] + terrainCost[nb]) * 0.5;
            if (tentative < gScore[nb]) {
                cameFrom[nb] = cur;
                gScore[nb] = tentative;
                fScore[nb] = tentative + Math.hypot((ex - nx) * cellW, (ey - ny) * cellH);
                open.push(nb);
            }
        }
    }

    if (cameFrom[endIdx] < 0) return null;

    const raw = [];
    let cur = endIdx;
    while (cur >= 0) {
        const gx = cur % GW, gy = (cur / GW) | 0;
        raw.push(toWorld(gx, gy));
        if (cur === startIdx) break;
        cur = cameFrom[cur];
    }
    raw.reverse();
    raw[0] = [a.wx, a.wy];
    raw[raw.length - 1] = [b.wx, b.wy];

    // 抽稀网格折点并注入微量手绘蜿蜒，避免网格锯齿
    const ctrl = [raw[0]];
    const stride = raw.length > 14 ? 2 : 1;
    for (let i = stride; i < raw.length - 1; i += stride) {
        const [wx, wy] = raw[i];
        const jit = (fbm2d(wx * 1.7 + 4.3, wy * 1.7 - 2.9, field.seedSalt + 91, 2) - 0.5) * 0.06;
        ctrl.push([wx + jit, wy - jit]);
    }
    ctrl.push(raw[raw.length - 1]);
    return ctrl;
}

function buildCurvedRoadSegment(field, a, b) {
    const dx = b.wx - a.wx, dy = b.wy - a.wy;
    const d = Math.hypot(dx, dy);
    if (d < 1e-4) return { points: [[a.wx, a.wy], [b.wx, b.wy]], bridges: [] };

    let ctrl = null;
    if (d >= 0.72) {
        ctrl = routeValleyPathAStar(field, a, b);
    }
    if (!ctrl) {
        const steps = Math.max(4, Math.min(20, Math.ceil(d * 8)));
        const nx = -dy / d, ny = dx / d;
        ctrl = [[a.wx, a.wy]];
        for (let i = 1; i < steps; i++) {
            const t = i / steps;
            const env = Math.sin(t * Math.PI);
            const sway = (fbm2d((a.wx + dx * t) * 1.4 + 6.1, (a.wy + dy * t) * 1.4, field.seedSalt + 89, 2) - 0.5) * Math.min(0.18, d * 0.18) * env;
            ctrl.push([a.wx + dx * t + nx * sway, a.wy + dy * t + ny * sway]);
        }
        ctrl.push([b.wx, b.wy]);
    }

    const smooth = smoothPath(ctrl, Math.max(0.024, Math.min(0.09, d / 22)));

    // 检测道路跨河点以自动架设垂直河岸的石拱桥/木桥
    const bridges = [];
    let inRiverRun = null;
    for (let i = 0; i < smooth.length; i++) {
        const wi = field.waterInfoAt(smooth[i][0], smooth[i][1]);
        if (wi.inWater && wi.waterKind === 'river') {
            if (inRiverRun === null) inRiverRun = i;
        } else if (inRiverRun !== null) {
            const mid = smooth[Math.floor((inRiverRun + i - 1) / 2)];
            const wiMid = field.waterInfoAt(mid[0], mid[1]);
            bridges.push({
                wx: wiMid.nearestRiverCenter[0],
                wy: wiMid.nearestRiverCenter[1],
                angle: Math.atan2(smooth[i][1] - smooth[Math.max(0, inRiverRun - 1)][1], smooth[i][0] - smooth[Math.max(0, inRiverRun - 1)][0]),
            });
            inRiverRun = null;
        }
    }

    return { points: smooth, bridges };
}

function buildAtlasRoadNetwork(field, nodes) {
    if (nodes.length < 2) return [];
    const n = nodes.length;
    const inTree = new Array(n).fill(false);
    inTree[0] = true;
    const edges = [];
    const adj = Array.from({ length: n }, () => new Set());

    // 1) 地形加权最小生成树：翻越陡岭或跨河边权更高，优先沿山谷/同岸连通
    const edgeWeight = (a, b) => {
        const d = Math.hypot(a.wx - b.wx, a.wy - b.wy);
        const mx = (a.wx + b.wx) * 0.5, my = (a.wy + b.wy) * 0.5;
        const mElev = field.elevationAt(mx, my);
        const mWater = field.waterInfoAt(mx, my).inWater ? 0.25 : 0;
        return d * (1 + (mElev > 0.45 ? (mElev - 0.45) * 2.2 : 0)) + mWater;
    };

    for (let step = 0; step < n - 1; step++) {
        let best = null;
        for (let i = 0; i < n; i++) {
            if (!inTree[i]) continue;
            for (let j = 0; j < n; j++) {
                if (inTree[j]) continue;
                if (nodes[i].category === 'water_body' || nodes[j].category === 'water_body') continue;
                const d = Math.hypot(nodes[i].wx - nodes[j].wx, nodes[i].wy - nodes[j].wy);
                const w = edgeWeight(nodes[i], nodes[j]);
                if (!best || w < best.w) best = { i, j, d, w };
            }
        }
        if (!best) break;
        inTree[best.j] = true;
        adj[best.i].add(best.j);
        adj[best.j].add(best.i);
        edges.push(best);
    }

    // 2) 同城聚落内部补自然环街，令城镇街巷呈现真实网状格局而非单线树杈
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            if (adj[i].has(j)) continue;
            if (nodes[i].category === 'water_body' || nodes[j].category === 'water_body') continue;
            const d = Math.hypot(nodes[i].wx - nodes[j].wx, nodes[i].wy - nodes[j].wy);
            const sameHub = Boolean(nodes[i].hubKey && nodes[i].hubKey === nodes[j].hubKey);
            if ((d <= 0.58 || (sameHub && d <= 0.72)) && adj[i].size < 3 && adj[j].size < 3) {
                adj[i].add(j);
                adj[j].add(i);
                edges.push({ i, j, d });
            }
        }
    }

    return edges.map(({ i, j, d }) => {
        const seg = buildCurvedRoadSegment(field, nodes[i], nodes[j]);
        const sameHub = Boolean(nodes[i].hubKey && nodes[i].hubKey === nodes[j].hubKey);
        return {
            fromKey: nodes[i].pKey,
            toKey: nodes[j].pKey,
            fromId: nodes[i].id,
            toId: nodes[j].id,
            kind: (d < 0.75 || sameHub) ? 'street' : 'road',
            bothVisited: Boolean(nodes[i].visited && nodes[j].visited),
            points: seg.points,
            bridges: seg.bridges,
        };
    });
}

// 在路网图上做最短路，将玩家真实的跨楼足迹还原为贴合道路与桥梁的朱砂行迹线
export function findAtlasRoutePoints(nodes, roads, startKey, endKey) {
    if (!startKey || !endKey || startKey === endKey) return null;
    const adj = new Map();
    for (const r of roads) {
        if (!adj.has(r.fromKey)) adj.set(r.fromKey, []);
        if (!adj.has(r.toKey)) adj.set(r.toKey, []);
        let len = 0;
        for (let i = 0; i + 1 < r.points.length; i++) {
            len += Math.hypot(r.points[i + 1][0] - r.points[i][0], r.points[i + 1][1] - r.points[i][1]);
        }
        adj.get(r.fromKey).push({ to: r.toKey, pts: r.points, w: len });
        adj.get(r.toKey).push({ to: r.fromKey, pts: [...r.points].reverse(), w: len });
    }

    const dist = new Map([[startKey, 0]]);
    const prev = new Map();
    const visited = new Set();

    while (true) {
        let cur = null, bestD = Infinity;
        for (const [k, d] of dist) {
            if (!visited.has(k) && d < bestD) { bestD = d; cur = k; }
        }
        if (!cur || cur === endKey) break;
        visited.add(cur);
        for (const edge of adj.get(cur) || []) {
            const nd = bestD + edge.w;
            if (nd < (dist.get(edge.to) ?? Infinity)) {
                dist.set(edge.to, nd);
                prev.set(edge.to, { from: cur, pts: edge.pts });
            }
        }
    }

    if (!prev.has(endKey)) {
        const a = nodes.find(n => n.pKey === startKey);
        const b = nodes.find(n => n.pKey === endKey);
        return a && b ? [[a.wx, a.wy], [b.wx, b.wy]] : null;
    }

    const segments = [];
    let cur = endKey;
    while (cur !== startKey && prev.has(cur)) {
        const step = prev.get(cur);
        segments.unshift(step.pts);
        cur = step.from;
    }
    const merged = [];
    for (const seg of segments) {
        for (let i = 0; i < seg.length; i++) {
            if (merged.length && i === 0) continue;
            merged.push(seg[i]);
        }
    }
    return merged;
}

// 综合路线分析器：返回完整路径点、途经地名、跨河桥梁数、沿途高程坡度、罗盘方位与多交通方式耗时估算
export function analyzeAtlasRoute(atlas, startKey, endKey, { worldview = 'fantasy', weather = '' } = {}) {
    if (!atlas || !startKey || !endKey || startKey === endKey) return null;
    const { nodes = [], roads = [], field } = atlas;
    const startNode = nodes.find(n => n.pKey === startKey);
    const endNode = nodes.find(n => n.pKey === endKey);
    if (!startNode || !endNode) return null;

    const adj = new Map();
    for (const r of roads) {
        if (!adj.has(r.fromKey)) adj.set(r.fromKey, []);
        if (!adj.has(r.toKey)) adj.set(r.toKey, []);
        let len = 0;
        for (let i = 0; i + 1 < r.points.length; i++) {
            len += Math.hypot(r.points[i + 1][0] - r.points[i][0], r.points[i + 1][1] - r.points[i][1]);
        }
        const bCnt = Array.isArray(r.bridges) ? r.bridges.length : 0;
        adj.get(r.fromKey).push({ to: r.toKey, pts: r.points, w: len, bridges: bCnt });
        adj.get(r.toKey).push({ to: r.fromKey, pts: [...r.points].reverse(), w: len, bridges: bCnt });
    }

    const dist = new Map([[startKey, 0]]);
    const prev = new Map();
    const visited = new Set();
    while (true) {
        let cur = null, bestD = Infinity;
        for (const [k, d] of dist) {
            if (!visited.has(k) && d < bestD) { bestD = d; cur = k; }
        }
        if (!cur || cur === endKey) break;
        visited.add(cur);
        for (const edge of adj.get(cur) || []) {
            const nd = bestD + edge.w;
            if (nd < (dist.get(edge.to) ?? Infinity)) {
                dist.set(edge.to, nd);
                prev.set(edge.to, { from: cur, pts: edge.pts, bridges: edge.bridges });
            }
        }
    }

    let points = [[startNode.wx, startNode.wy], [endNode.wx, endNode.wy]];
    let bridgeCount = 0;
    const waypointKeys = [];
    if (prev.has(endKey)) {
        const segments = [];
        let cur = endKey;
        while (cur !== startKey && prev.has(cur)) {
            const step = prev.get(cur);
            segments.unshift(step.pts);
            bridgeCount += step.bridges || 0;
            if (step.from !== startKey) waypointKeys.unshift(step.from);
            cur = step.from;
        }
        const merged = [];
        for (const seg of segments) {
            for (let i = 0; i < seg.length; i++) {
                if (merged.length && i === 0) continue;
                merged.push(seg[i]);
            }
        }
        if (merged.length >= 2) points = merged;
    }

    const nodeByKey = new Map(nodes.map(n => [n.pKey, n]));
    const waypoints = [];
    let hasStation = startNode.category === 'station' || endNode.category === 'station';
    for (const wk of waypointKeys) {
        const wn = nodeByKey.get(wk);
        if (!wn) continue;
        if (wn.category === 'bridge' && bridgeCount === 0) bridgeCount += 1;
        if (wn.category === 'station') hasStation = true;
        const shortName = wn.name.includes('·') ? wn.name.split('·').pop().trim() : wn.name;
        if (shortName && !waypoints.includes(shortName)) waypoints.push(shortName);
    }
    if ((startNode.category === 'bridge' || endNode.category === 'bridge') && bridgeCount === 0) {
        bridgeCount = 1;
    }

    let arcUnits = 0;
    let maxElev = 0;
    let elevSum = 0;
    let elevSamples = 0;
    for (let i = 0; i < points.length; i++) {
        if (i + 1 < points.length) {
            arcUnits += Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
        }
        if (field?.elevationAt) {
            const ev = field.elevationAt(points[i][0], points[i][1]);
            if (ev > maxElev) maxElev = ev;
            elevSum += ev;
            elevSamples += 1;
        }
    }
    const avgElev = elevSamples ? elevSum / elevSamples : 0;
    const climbGrade = (maxElev >= 0.48 || avgElev >= 0.36) ? 'mountain'
        : (maxElev >= 0.34 || avgElev >= 0.25) ? 'hilly'
            : 'flat';
    const directUnits = Math.hypot(endNode.wx - startNode.wx, endNode.wy - startNode.wy);
    const bearingLabel = bearingLabelFromDelta(endNode.wx - startNode.wx, endNode.wy - startNode.wy);
    const isWaterRoute = Boolean((startNode.isShore || startNode.category === 'port') && (endNode.isShore || endNode.category === 'port'));

    const estimate = formatAtlasRouteEstimate(arcUnits || directUnits * 1.1, worldview, directUnits, {
        bridgeCount,
        climbGrade,
        weather,
        isWaterRoute,
        hasStation,
        bearingLabel,
        waypoints,
    });

    return {
        points,
        arcUnits,
        directUnits,
        bridgeCount,
        climbGrade,
        bearingLabel,
        waypoints,
        isWaterRoute,
        hasStation,
        estimate,
    };
}

function buildWalkedTrail(nodes, roads, walkSequence = []) {
    const normSeq = (walkSequence || []).map(normalizePlaceKey).filter(Boolean);
    const dedup = [];
    for (const k of normSeq) {
        if (dedup[dedup.length - 1] !== k && nodes.some(n => n.pKey === k)) dedup.push(k);
    }
    const effective = dedup.length >= 2 ? dedup : nodes.filter(n => n.visited).map(n => n.pKey);
    const out = [];
    for (let i = 0; i + 1 < effective.length; i++) {
        const pts = findAtlasRoutePoints(nodes, roads, effective[i], effective[i + 1]);
        if (pts && pts.length >= 2) out.push({ fromKey: effective[i], toKey: effective[i + 1], points: pts });
    }
    return out;
}
