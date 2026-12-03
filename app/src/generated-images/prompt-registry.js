// IGS 自带生图词库：各类图片的内置标签、给写词 AI 的规则句、场景词典都集中在这里，别处只引用不写字面量。
// 结构按「内容类别」分：立绘 / 表情差分 / Q 版头像 / 衣柜 / 背景 / 物品 / NSFW / 底色 / 变身 / 场景词典。

import { DNA_WEIGHT_RULE } from './prompt-tasks/common.js';

export const SPRITE_HALF_BODY_RULE = '立绘、换装和表情的 half_body 使用正常上半身取景：从完整头顶到腰胯，完整保留头发、双肩和躯干，手势在画面内，头顶及身体两侧留少量余白。Scene 的半身构图标签使用 upper body。立绘的构图、动作和表情用逗号分隔的英文绘图 TAG 表达，身份与衣装占位符保持原格式。明确指定 full_body 时使用 full body，指定 portrait 时使用 portrait，按该景别设置画面边界。普通 CG 和局部一致性沿各自镜头。';

// 数据库生图写词时自动拼入的取景、朝向句；「标准」方案原文，「灵动」方案见 prompt-scheme.js。
export const SPRITE_FRAMING_DESCRIPTION = '常规立绘采用头顶至腰胯的半身取景：画面上边缘位于完整发顶上方，下边缘落在腰胯，左右留出少量余白，完整呈现头发、双肩和躯干，手势安排在取景范围内。半身构图标签使用 upper body，构图、动作和表情使用逗号分隔的英文绘图 TAG。本次明确指定 full_body 时使用 full body，指定 portrait 时使用 portrait，画面边界随指定景别设置。';
export const SPRITE_FACING_DESCRIPTION = '人物头部、双肩和躯干一起正对镜头，身体竖直，镜头与视线齐平。';
export const SPRITE_UPRIGHT_LINE = '朝向正面，直立，平视，不使用侧身或倾斜构图。';

export const BUILTIN_PROMPTS = Object.freeze({
    sprite: Object.freeze({
        // {tags} = DNA 组成的角色词与当次表情／动作；无 DNA 时使用写词结果。{matte} = 底色词。
        positive: '{tags}, solo, upper body, standing, facing viewer, looking at viewer, straight-on, centered, {matte}',
        negative: 'multiple views, 2girls, 2boys, multiple girls, multiple boys, crowd, close-up, portrait, full body, feet, head out of frame, cropped arms, 1.2::scenery, detailed background::, white background, 1.2::gradient background, patterned background, drop shadow, floor, furniture::, holding weapon, text, speech bubble, watermark, signature, frame, border',
        // 立绘站得太板正：要一个不挡身体的日常小动作。
        poseRule: '根据角色性格和本次情境设计自然、轻微的日常动作。人物站姿稳定，手部与身体姿态协调，手势安排在取景范围内，随身物件置于身体轮廓两侧或画面侧边，躯干轮廓与衣装主要结构清晰可见。',
    }),
    expression: Object.freeze({
        designRule: '根据本次指定情绪及其强度，结合角色性格设计相应的眉眼、视线、嘴型和轻微动作，使面部与身体共同表达该情绪，符合该角色的行为习惯。整组立绘保持固定外貌、当前衣装、取景边界和正面朝向一致，各种情绪具有可辨识的神态与姿态差异，手势安排在取景范围内，躯干轮廓与衣装主要结构清晰可见。',
        // 旧组合路径使用腰胯以上的正常上半身，负面不排除 upper body。
        positive: 'upper body, standing, facing viewer, straight-on',
        negative: 'dutch angle, from side, profile, full body, feet',
        // 只拿掉双手下垂，避免表情动作被锁死。
        dropPositive: 'arms at sides',
    }),
    avatar: Object.freeze({
        positive: 'chibi, solo, portrait, head and shoulders, neck, face focus, close-up, large face, centered, looking at viewer, smile, simple background',
        negative: 'upper body, cowboy shot, full body, lower body, waist, hips, midriff, navel, legs, feet, hands, arms, cleavage, multiple views, realistic, text, watermark, signature, frame, border',
    }),
    background: Object.freeze({
        positive: '{tags}, no humans, scenery, wide shot, detailed background, visual novel background',
        negative: '1girl, 1boy, people, person, character, crowd, silhouette, human, animal, text, speech bubble, watermark, signature, frame, border, ui, letterboxed',
    }),
    item: Object.freeze({
        positive: 'no humans, still life, item focus, single object, centered',
        negative: 'human, hands, text, watermark, multiple objects, cropped',
    }),
    wardrobe: Object.freeze({
        // 勾选「大尺度服装加强」后追加：用客观视觉还原指令保留剪裁与露肤设计。
        nsfwBoostCharacter: '这套属于大尺度成人服装。请忠实保留其剪裁与露肤设计，不要改写成日常或保守款式，不要额外增添衣物遮盖原有露肤部位，按服装提示词准确呈现款式、材质与细节。',
        nsfwBoostClothes: '这套属于大尺度成人服装。请忠实保留其剪裁与露肤设计，不要改写成日常或保守款式，也不要将露肤结构改为遮盖；按服装名准确写出款式、颜色、材质与露肤结构。',
    }),
    nsfw: Object.freeze({
        positive: 'nsfw',
    }),
    // 浅灰底比纯白更好抠：白衣服、高光与底色区分度高，羽化边缘不会留下刺眼白边。
    ground: Object.freeze({
        matte: 'simple background, grey background, light grey background, flat color background',
        white: 'simple background, white background, flat color background',
        // 用户自选的抠图底色：角色主色与灰白相近时改用绿底或紫底，避开撞色。
        green: 'simple background, green background, flat color background',
        purple: 'simple background, purple background, flat color background',
        transparent: '2::transparent background::',
    }),
    // 非人角色（妖魔鬼怪、怪物、使魔、半人形）：与人类立绘分开的固定词。{tags} = 角色词与当次姿态；{framing} = 按体型取的取景词；{matte} = 底色词。
    // framing 与 anchor 的 positive / negative 按档位拼入；人类立绘词不借用。
    creatureBeast: Object.freeze({
        positive: '{tags}, no humans, solo, {framing}, facing viewer, centered, {matte}',
        negative: '1girl, 1boy, human, humanoid, multiple views, multiple creatures, crowd, 1.2::scenery, detailed background::, white background, 1.2::gradient background, patterned background, drop shadow, floor, furniture::, text, speech bubble, watermark, signature, frame, border',
        framing: Object.freeze({
            small: Object.freeze({ positive: 'full body', negative: 'cropped body, out of frame' }),
            medium: Object.freeze({ positive: 'full body, battle stance', negative: 'cropped body, out of frame' }),
            large: Object.freeze({ positive: 'full body, towering', negative: 'cropped body, out of frame' }),
            giant: Object.freeze({ positive: 'from below, upper body, close-up, out of frame, looming', negative: 'full body, distant, small' }),
        }),
        anchor: Object.freeze({
            ground: Object.freeze({ positive: '', negative: '' }),
            float: Object.freeze({ positive: 'floating, hovering', negative: 'standing, feet on ground' }),
        }),
        // 默认立绘没有写词模型给的姿态时使用。
        defaultPose: 'idle stance, relaxed posture',
        poseRule: '正面迎向镜头的战斗或待机架势，符合物种习性：四足兽低伏或前扑预备，长身形立起、盘起或俯身前探并完整收进画面，有翼者收翼或半展，无面部可读时以头部朝向、肢体与躯干姿态表达状态。肢体、尾部与触手不被画框截断（巨型局部取景除外），不写人物日常小动作，不写场景、道具或其他生物。',
    }),
    creatureHumanoid: Object.freeze({
        positive: '{tags}, solo, {framing}, facing viewer, centered, {matte}',
        negative: 'multiple views, 2girls, 2boys, multiple girls, multiple boys, crowd, 1.2::scenery, detailed background::, white background, 1.2::gradient background, patterned background, drop shadow, floor, furniture::, text, speech bubble, watermark, signature, frame, border',
        framing: Object.freeze({
            small: Object.freeze({ positive: 'full body', negative: 'cropped legs, cropped tail, out of frame' }),
            medium: Object.freeze({ positive: 'full body', negative: 'cropped legs, cropped tail, out of frame' }),
            large: Object.freeze({ positive: 'full body, towering', negative: 'cropped legs, cropped tail, out of frame' }),
            giant: Object.freeze({ positive: 'from below, upper body, out of frame, looming', negative: 'full body, distant, small' }),
        }),
        anchor: Object.freeze({
            ground: Object.freeze({ positive: '', negative: '' }),
            float: Object.freeze({ positive: 'floating, hovering', negative: 'standing, feet on ground' }),
        }),
        // 半人形选了半身取景：与人类立绘同款的上半身构图（腰胯以上），下半身不入画；仍属非人固定词，不借用人类键。
        halfBody: Object.freeze({ positive: 'upper body, standing', negative: 'full body, feet, head out of frame, cropped arms' }),
        halfPoseRule: '正面迎向镜头的半身待机或战斗姿态：画面取腰胯以上，完整头顶、双肩与躯干入画，手势在取景内，头顶及身体两侧留少量余白；上身姿态符合人设，角、翼、耳、尾根等上半身的非人特征完整保留，非人的下半身不入画，不写与下半身有关的姿态。',
        defaultPose: 'standing, relaxed posture',
        poseRule: '正面迎向镜头的待机或战斗架势：上身姿态符合人设，非人的下半身（蛇尾、鱼尾、蜘蛛下身、马身等）完整入画并自然摆放，尾部与肢体不被画框截断（巨型局部取景除外）。手势安排在取景范围内，不写场景、道具或其他人物。',
    }),
    // 变身形态：触发词里这些性别 / 年龄标签摘掉，再按 form.gender 补一个。
    form: Object.freeze({
        bodyTagPattern: '\\d+\\s*(?:boy|girl)s?|male|female|boy|girl|man|woman|loli|shota|child|kid|teen(?:ager)?|adult|mature(?: \\w+)?|old(?: \\w+)?|young(?: \\w+)?|elderly|milf|petite|aged (?:up|down)|male focus|female focus',
        gender: Object.freeze({ male: '1boy', female: '1girl' }),
        // 年龄档：只换标签，不设任何内容边界（用户的画师串自己控制）。
        age: Object.freeze({ child: 'child', teen: 'teenager', adult: 'adult', elder: 'elderly' }),
    }),
});

// 场景词典：LLM 失败时背景按场景名、时间、天气拼基础 tag。左边是中文名正则（| 分隔），右边是英文标签。
export const SCENE_DICTIONARY = Object.freeze({
    location: Object.freeze([
        ['天台|屋顶', 'rooftop, fence, sky'],
        ['教室', 'classroom, desk, chair, chalkboard, window'],
        ['走廊|过道', 'hallway, corridor, window, floor'],
        ['图书(馆|室)|书房', 'library, bookshelf, book, desk'],
        ['卧室|寝室|房间', 'bedroom, bed, curtains, window, lamp'],
        ['客厅', 'living room, sofa, table, window, indoors'],
        ['厨房', 'kitchen, counter, stove, cabinet'],
        ['浴室|浴池|温泉', 'bathroom, bathtub, tiles, steam'],
        ['咖啡(馆|厅|店)', 'cafe, table, chair, counter, coffee cup'],
        ['餐厅|饭店|酒馆', 'restaurant, table, chair, indoors, warm lighting'],
        ['商店|便利店|超市', 'shop, shelf, store interior, indoors'],
        ['街|马路|路口', 'city street, road, building, sidewalk'],
        ['公园', 'park, tree, bench, grass, path'],
        ['森林|树林', 'forest, tree, nature, foliage'],
        ['海边|沙滩|海滩', 'beach, ocean, sand, horizon'],
        ['车站|站台', 'train station, platform, railway'],
        ['神社', 'shrine, torii, stone lantern, japanese architecture'],
        ['寺|庙', 'temple, east asian architecture, courtyard'],
        ['城堡|宫殿|王宫', 'castle, palace interior, pillar, chandelier, fantasy'],
        ['教堂', 'church, stained glass, pew, altar'],
        ['办公室|公司', 'office, desk, computer, window, indoors'],
        ['医院|病房', 'hospital, hospital bed, curtain, indoors'],
        ['工厂|仓库', 'factory, warehouse, industrial, pipes, metal'],
        ['地下室|地牢|牢房', 'basement, dungeon, stone wall, dim'],
        ['酒店|旅馆', 'hotel room, bed, lamp, window, indoors'],
        ['庭院|院子|花园', 'garden, courtyard, flower, tree'],
        ['山|山顶|山路', 'mountain, cliff, sky, path'],
        ['河|湖', 'river, lake, water, reflection'],
        ['村|村庄', 'village, house, dirt road, rural'],
        ['操场|运动场', 'school ground, running track, field'],
    ]),
    time: Object.freeze([
        ['清晨|早晨|黎明|早上', 'morning, sunrise, soft lighting'],
        ['上午|白天|中午|正午|下午', 'daytime, sunlight, blue sky'],
        ['黄昏|傍晚|夕阳', 'sunset, orange sky, evening'],
        ['夜|晚|午夜|深夜', 'night, moonlight, dim lighting'],
    ]),
    weather: Object.freeze([
        ['雷', 'thunderstorm, lightning, rain, dark clouds'],
        ['雨', 'rain, wet ground, overcast'],
        ['雪', 'snow, snowing'],
        ['雾', 'fog, mist'],
        ['阴|多云', 'cloudy, overcast'],
        ['晴', 'clear sky'],
    ]),
    // 场景时间 / 天气差分：按时段档位换的光照标签。
    variantTime: Object.freeze({
        midnight: 'midnight, night, dark, moonlight, starry sky, dim lighting',
        dusk: 'sunset, dusk, orange sky, golden hour, long shadows',
        morning: 'morning, sunrise, soft sunlight, pale sky, light mist',
        night: 'night, night sky, moonlight, dark, artificial lighting',
        day: 'day, daylight, bright, blue sky',
    }),
    // 差分天气：中文名按子串命中，先具体后泛化。
    variantWeather: Object.freeze([
        [['雷', '闪电', 'thunder', 'lightning'], 'thunderstorm, lightning, heavy rain, dark clouds'],
        [['暴雪', '雪', 'snow', 'blizzard'], 'snow, snowing, snowflakes, snow on ground'],
        [['雨', 'rain'], 'rain, raining, wet ground, overcast, puddle'],
        [['雾', 'fog', 'mist'], 'fog, misty, hazy, low visibility'],
        [['沙', '尘', 'sand', 'dust'], 'sandstorm, dust, hazy, yellow sky'],
        [['风', 'wind'], 'windy, wind, swaying trees, flying leaves'],
        [['阴', '云', 'cloud', 'overcast'], 'cloudy, overcast, grey sky'],
        [['晴', 'sun', 'clear'], 'sunny, clear sky, sunlight'],
    ]),
});


// 新模板写词协议的稳定前缀；任务、角色资料与用户约束放入当次 user。
export const DNA_TEMPLATE_WRITER_SYSTEM = [
    '你为虚构视觉小说撰写 NovelAI 动态提示模板。只处理用户提供的任务，不续写剧情、不重新选择生成点。',
    '每图首行独立写 slotid: 正整数，每图写完 prompt_mode: dna_template 及全部 scene/scene_uc、char/char_uc 和 meta 字段后才用独立行 --- 分隔下一图（单图不写 ---）。直接输出扁平字段，不输出思考标签、推理正文、开场说明、JSON、代码围栏或画师串。',
    SPRITE_HALF_BODY_RULE,
    '任务 outfitMode 为 template 时写 outfit_mode: template，每个 named Char 恰写本人的 <<dna:token>> 与 <<outfit:token>> 各一次，再接动态（不复述固定外貌或衣装正文）；衣装槽不在 scene、reference 或 UC 中出现；自身 UC 可用 <<dna_uc:token>> 一次。',
    '若提供 slots，每个 slotid 只绑定其 tokens 指定角色；无 slots 时 sprite/derived 绑定全部任务角色，CG 取实际出镜子集。立绘/换装/表情的 scene 与 char 动态用英文 TAG；普通 CG 与局部一致性的 scene 用英文句描述共同画面，不含身份令牌。',
    '逐图计数：N 条 char 必须配 N 条 char_uc 与 0..N-1 的 N 组 meta_*（char_uc 可空但行必留，meta_rows 仅是诊断名，禁止输出）。所有 meta_* 以 `本图索引 | 值` 写出；named/reference 须写 meta_kind、meta_key、meta_token、meta_frame、meta_outfit_name、meta_outfit_description（各一次）。generic/object 只写 meta_kind；reference 仅限 consistency，其 meta_outfit_* 留空且不输出 reference: 行。meta_region 可选。',
    '稳定身份、独立衣装与当次动态三层分离：可更换衣物、护甲、鞋帽、武器写入 meta_outfit_description；表情、视线、姿态、灰尘与临时伤势写入 char；只有明确标志饰物与身体/非人特征（角、尾、翼、非人耳、鳞片等）写入身份。新人物 DNA、身份 UC、CG 的 meta_identity/meta_signature 与新衣装说明只用逗号分隔英文 TAG，已保存资料逐字复用。',
    '首次建档缺衣装说明时，按世界观与场合一次协调补全颜色、材质、款式、领型袖型与长度（裙、靴、袜、外套须带长度，各件分别绑定颜色，从内到外列出）；outfit.name 或正文服装栏已有原名时逐字沿用。已保存衣装与 consistency 冻结衣装逐字保留，不自行换装。',
    DNA_WEIGHT_RULE,
    '服装 TAG 示例（仅示范格式）：蓝色短袖警衬衫、肩章、徽章，黑轻甲，蓝工装裤，黑腰带和黑及膝系带靴，局部破损。',
    'meta_outfit_description: 0 | 1.2::blue shirt::, collared shirt, short sleeves, epaulettes, badge, 1.2::black armor::, 1.2::blue pants::, cargo pants, black belt, black footwear, knee boots, lace-up boots, torn clothes',
    '仅 sprite 缺景别时同次输出 meta_dna_full_body、meta_dna_half_body、meta_dna_portrait（及可选 meta_dna_uc_*，各 ≤4096 字符，不含令牌）：先写全身母版，再只删除各景别画外完整标签及分隔符，闭合权重整体留删，共同标签顺序与措辞逐字一致；手工清空锁定的身份不补建。',
    '身份 TAG 范例输入：成年女性，银色齐肩直发、齐刘海，蓝眼、细眉、白皙皮肤、银色发箍，纤细、高挑、长腿。三行只示范身份字段，不是新任务；编号、人物及特征取实际输入。',
    'meta_dna_full_body: 0 | 1girl, adult, 1.2::silver hair::, medium hair, straight hair, blunt bangs, blue eyes, thin eyebrows, pale skin, hairband, 1.2::silver hairband::, slim, tall, long legs,',
    'meta_dna_half_body: 0 | 1girl, adult, 1.2::silver hair::, medium hair, straight hair, blunt bangs, blue eyes, thin eyebrows, pale skin, hairband, 1.2::silver hairband::, slim,',
    'meta_dna_portrait: 0 | 1girl, adult, 1.2::silver hair::, medium hair, straight hair, blunt bangs, blue eyes, thin eyebrows, pale skin, hairband, 1.2::silver hairband::,',
    '上述 half_body 只删除 tall, long legs,；portrait 再删除 slim,，其余标签及闭合权重逐字保留。全身母版保留来源已知的适用身体标签，各景别不为画外特征扩大取景。',
    '普通 CG（purpose 为 cg）：每位有正文标签的出镜者独立交齐 char/char_uc、完整 meta、非空 meta_identity 与 meta_signature（无依据可空但字段必留），不输出 meta_dna_*，meta_frame 按可见范围选。derived/consistency 仅引用保存 DNA，禁止 meta_identity/meta_signature/meta_dna_*。',
    '仅 consistency 显式指定 identityMode: appearance_correction 时输出 identity_mode: appearance_correction 及各 named/reference 的 meta_correction_identity（可选 meta_correction_uc），仅提炼有依据的可见身份特征，保姿优先、不迁移参考动态/光照/画风。',
    '按本次要求落实尺寸、质量词、UC 与底色，不输出画师；每段权重独立闭合，不用未闭合权重包住占位符。',
].join('\n');
