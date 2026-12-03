// 新手配置引导的步骤数据。
// page 是设置器的页面 id（见 settings-pages.js），交给设置控制器切换视图，不写任何设置值。
// open 是要自动展开的折叠 key（data-advanced）；target 为候选选择器，取第一个可见的命中元素高亮，
// 全部不命中时卡片提示 missing 或「这一项当前不可见」。
// requires：目标所在区域被隐藏时，先高亮 switch 对应的开关并提示 hint（素材模式没开就是这种情况）。
// nav：打开窄屏侧边栏抽屉，navGroup 连同组下分类一起高亮；charPanel：展开第一个角色的设定面板并切到该页；
// menu：先展开第一个角色的「⋯」菜单再找目标；gate：条件满足前「下一步」只提示不前进；branch：给「到此结束」出口。
const SCENE_ASSET_REQUIRES = Object.freeze({
    content: '.igs-scene-settings-content',
    switch: 'bridge.sceneAssets.enabled',
    hint: '请先打开「启用场景素材模式」',
});

const navGroup = (n) => Object.freeze([`.igs-settings-nav > .igs-settings-nav-group:nth-of-type(${n})`]);
const navItem = (cat) => Object.freeze([`.igs-settings-nav [data-cat="${cat}"]`]);
const CHAR_MENU = '.igs-char-card .igs-row-menu';
const menuItem = (action) => Object.freeze([`${CHAR_MENU} [data-action^="${action}:"]`]);
const NO_CHAR = '还没有角色，先回到上一步建一个角色吧。';

const step = (fields) => Object.freeze(fields);
const menuStep = (fields) => step({ page: 'chars', requires: SCENE_ASSET_REQUIRES, menu: true, missing: NO_CHAR, ...fields });

export const ONBOARDING_STEPS = Object.freeze([
    step({
        id: 'welcome', page: 'dash', target: [],
        title: '欢迎',
        body: '欢迎使用 IGS！本插件会将聊天呈现为 Galgame 界面，文字与剧情质量仍由酒馆 AI 及预设决定。每一步均可跳过，随时按 Esc 暂停；引导过程中可以直接动手调整设置。',
    }),
    step({
        id: 'search', page: 'dash', target: ['.igs-settings-search'],
        title: '搜索',
        body: '有任何想找的功能或问题，比如「黑边」「卡顿」，都可以在这里直接搜索。',
    }),
    step({
        id: 'nav', page: 'dash', target: ['.igs-settings-nav'], nav: true,
        title: '设置',
        body: '这里能看到各个功能的目录。',
    }),
    step({
        id: 'navReading', page: 'dash', target: navGroup(1), nav: true, navGroup: 1,
        title: '阅读体验',
        body: '这里的设置决定你的阅读感受，可以按喜好慢慢调整细节。',
    }),
    step({
        id: 'navAssets', page: 'dash', target: navGroup(2), nav: true, navGroup: 2,
        title: '素材',
        body: '角色立绘、衣柜、背景与 CG 都在这里管理。',
    }),
    step({
        id: 'navFormat', page: 'dash', target: navGroup(3), nav: true, navGroup: 3,
        title: 'API与提示词',
        body: '这里配置生图 API，也可以单独修改生图模型、提示词，以及对正文格式的要求。',
    }),
    step({
        id: 'navPlay', page: 'dash', target: navGroup(4), nav: true, navGroup: 4,
        title: '玩法与数据',
        body: '这里是进阶玩法。',
    }),
    step({
        id: 'api', page: 'source', target: [...navItem('ai'), '.igs-page-tabs'], nav: true,
        title: 'API配置',
        body: '开始配置 IGS 吧！第一步是配置生图 API 和备用模型。',
    }),
    step({
        id: 'imageSource', page: 'source', target: ['[data-image-pane="source"] .igs-settings-field', '[data-image-pane="source"]'], optional: true,
        title: '生图API',
        body: '内置模式目前只支持 NAI。已安装数据库生图、智绘姬或柏宝绘插件的，选对应项即可。NAI API 地址留空时使用官方地址，也可填写代理；填好 API Key、选好模型后，可点「测试生成」确认出图。没有 NovelAI 账号可以先跳过，之后手动上传立绘。',
    }),
    step({
        id: 'llm', page: 'llm', target: ['[data-image-pane="llm"] .igs-source-filter', '[data-image-pane="llm"]'], gate: 'llm',
        title: '备用模型',
        body: '备用模型负责编写生图提示词、计算数值等，用普通语言模型即可（如 Gemini 或 DeepSeek）。很多功能都依赖它，这一步需配置好才能继续：来源选「独立 API」，填好地址、API Key 和模型即可。',
    }),
    step({
        id: 'sceneMode', page: 'chars', target: ['[data-switch="bridge.sceneAssets.enabled"]', '.igs-page-tabs'],
        title: '素材模式',
        body: '接下来配置画面素材：打开「启用场景素材模式」后才会显示人物与背景，否则仅显示文字。先打开它吧。',
    }),
    step({
        id: 'background', page: 'scenes', requires: SCENE_ASSET_REQUIRES, target: ['[data-add-menu="scenes"]', '.igs-page-tabs'],
        title: '背景',
        body: '点「+」后选「下载默认素材」，即可下载内置背景素材，日后也可以换成自己的图片。',
    }),
    step({
        id: 'addChar', page: 'chars', requires: SCENE_ASSET_REQUIRES, target: ['[data-add-menu="characters"]', '.igs-page-tabs'],
        title: '角色',
        body: '点「+」后选「新增角色」，名字要和聊天正文里的称呼完全一致。先建一个自己吧！',
    }),
    step({
        id: 'sprite', page: 'chars', requires: SCENE_ASSET_REQUIRES, target: ['.igs-scene-settings-subpane .igs-settings-section', '.igs-page-tabs'],
        title: '角色立绘',
        body: '可以填网址或从本地上传图片，也可以点「生成立绘」，在弹窗里用中文描述外貌。留空时会结合角色卡、世界书和正文生成，需要先配置好生图 API。',
    }),
    step({
        id: 'dna', page: 'chars', requires: SCENE_ASSET_REQUIRES, target: ['.igs-char-head', '.igs-scene-settings-subpane .igs-settings-section', '.igs-page-tabs'],
        title: '外貌资料',
        body: '「外貌设定（DNA）」用来保持同一角色每次出图的长相一致。写完中文描述或随正文生图时会自动保存，通常无需手填；如果已有现成的外貌词，可在生图前填入「⋯ › 角色设定 › 外貌」，日后也能随时修改。',
    }),
    menuStep({
        id: 'charMenu', target: [CHAR_MENU],
        title: '角色菜单',
        body: '每个角色名字右侧都有一个「⋯」，该角色的所有设置都在里面。接下来从上往下认识一遍，感兴趣的可以直接点开查看。',
    }),
    step({
        id: 'charSetup', page: 'chars', requires: SCENE_ASSET_REQUIRES, charPanel: 'look', missing: NO_CHAR,
        target: ['.igs-char-card .igs-char-dna-panel', ...menuItem('scene-toggle-dna')],
        title: '角色设定',
        body: '菜单里的「角色设定」会展开角色详细资料面板，分为三页：\n· 外貌：角色的外貌设定（DNA），决定出图长相。未填时菜单会显示「（外貌未填）」，不影响阅读。\n· 资料：可填别名（下一步细说）、状态栏头像（上传图片或点「生成 Q 版」自动绘制）与名字颜色（默认从立绘取色）。\n· 声音：开启语气音或台词朗读后出现，用于为角色选择声线、调整音高和语速。',
    }),
    step({
        id: 'charAlias', page: 'chars', requires: SCENE_ASSET_REQUIRES, charPanel: 'profile', missing: NO_CHAR,
        target: ['.igs-char-card .igs-char-dna-panel .igs-char-info-row:has(.igs-mood-word-list)', '.igs-char-card .igs-char-dna-panel'],
        title: '别名',
        body: '别名在「角色设定 › 资料」页的第一行。正文里同一个人常常有好几种叫法，比如「林小雨」「小雨」「林同学」，把这些叫法都加进别名，插件就知道说的是同一个人，会用同一套立绘。点「+」就能添加，点名字旁边的「×」可以删掉。',
    }),
    menuStep({
        id: 'charUser', target: menuItem('scene-set-user-char'),
        title: '设为User立绘',
        body: '建议先建一个自己的角色，在这里点「设为 User 立绘」。设好后名字旁会出现「User」标签，正文里你说话或旁白写到「你」时就会显示这张立绘。一张卡只能设一个，再点一次即可取消；其他角色可以随剧情逐步补充。',
    }),
    menuStep({
        id: 'charCreature', target: menuItem('char-creature'),
        title: '设为非人角色',
        body: '角色是动物、怪物、机器人、史莱姆这类非人形象时打开。打开后，「角色设定 › 外貌」里会多出几项可以调：\n· 形态：半人形或完全非人形\n· 体型：小型 / 中型 / 大型 / 巨型\n· 落地：站在地上，还是飘在空中\n· 画布：竖图 / 方图 / 横图\n出图和显示都会按这些设置来。普通人类角色不用管这一项。',
    }),
    menuStep({
        id: 'charFolder', target: [`${CHAR_MENU} .igs-folder-pick-item`], optional: true,
        missing: '还没有建素材文件夹，所以菜单里暂时没有这一项。',
        title: '移到文件夹',
        body: '建过素材文件夹以后才会出现这一项。角色多了的话，可以按卡或者按故事分进不同文件夹，找起来更方便。只是整理用的，不影响显示。',
    }),
    menuStep({
        id: 'charRename', target: menuItem('scene-rename-char'),
        title: '重命名',
        body: '修改角色的名字。点击后会弹出输入框，取消则不做改动。修改后需与正文里的称呼一致，否则无法匹配；若只是正文里多了别称，添加别名即可，不必改名。',
    }),
    menuStep({
        id: 'charRemove', target: menuItem('scene-remove-char'),
        title: '删除角色',
        body: '删除这个角色，立绘和别名会一起删掉。点了会先弹出确认框，不会一下子就删掉，放心。',
    }),
    step({
        id: 'basicsDone', page: 'dash', target: [],
        title: '恭喜',
        body: '基础配置已完成，接下来调整阅读体验。',
    }),
    step({
        id: 'quick', page: 'dash', target: ['.igs-perf-presets'], quiz: true,
        title: '快速配置演出',
        body: '回答几个小问题，快速匹配适合你的演出组合。',
    }),
    step({
        id: 'dashQuick', page: 'dash', target: ['.igs-perf-presets'],
        title: '快速设置',
        body: '仪表盘这一块可以快速调整演出档位、打开方式和画质。',
    }),
    step({
        id: 'preset', page: 'dash', target: ['.igs-perf-preset-row'],
        title: '演出档位',
        body: '不确定可以先选「推荐」。全开对正文模型的遵循能力有一定要求。',
    }),
    step({
        id: 'mode', page: 'dash', target: ['.igs-dash .igs-key-block:has([data-segment-path="bridge.openMode"])', '.igs-dash [data-segment-path="bridge.openMode"]'],
        title: '打开方式',
        body: '可选电脑、窄屏模式、网页全屏、全屏、楼层内嵌，新手建议用「楼层内嵌」。',
    }),
    step({
        id: 'quality', page: 'dash', target: ['.igs-perf-quality'],
        title: '画质',
        body: '如果设备容易发热，就把画质切到「省电模式」。',
    }),
    step({
        id: 'toolbar', page: 'ui-bar', open: ['toolbar-buttons'], target: ['[data-reader-pane="interface"] .igs-btn-mgr-list'],
        title: '工具栏',
        body: '阅读时上方的按钮栏就是工具栏，目录、存档、CG 库都在里面，可在这里隐藏或调整顺序。',
    }),
    step({
        id: 'readingDone', page: 'dash', target: [], branch: true,
        title: '恭喜',
        body: '基础阅读配置已完成，还想继续了解其他功能吗？',
    }),
    step({
        id: 'style', page: 'style', target: ['[data-path="readerSettings.dialogSkin"]'], optional: true,
        title: '对话框',
        body: '这里可以切换对话框风格。如果拿不定主意：现代题材可选「渐变黑幕」，古代题材可选「水墨武侠」，奇幻题材可选「魔法星夜」。',
    }),
    step({
        id: 'text', page: 'text', target: navItem('text'), nav: true, optional: true,
        title: '文字',
        body: '这里可以调整字号、字体和排版样式。',
    }),
    step({
        id: 'sound', page: 'sound', target: navItem('sound'), nav: true, optional: true,
        title: '声音',
        body: '这里可以调整背景音乐、环境音和角色语音。',
    }),
    step({
        id: 'perf', page: 'perf-text', target: navItem('perf'), nav: true, optional: true,
        title: '演出',
        body: '这里可以按喜好开关各项演出，点「›」展开详细选项，日后可以随时微调。',
    }),
    step({
        id: 'stats', page: 'stats-set', target: navItem('stats'), nav: true, optional: true,
        title: '数值系统',
        body: '开启后，角色会有自己的好感度和信任度，影响他们怎么看你！数值系统要搭配数据库插件的表格一起用，接下来教你怎么准备表格。',
    }),
    step({
        id: 'statsApplyChat', page: 'stats-set', open: ['stats-more'], target: ['[data-action="stats-template-apply-chat"]'], optional: true,
        title: '用于本聊天',
        body: '最省事的办法：点「用于本聊天」，当前聊天的表格就会切换为 IGS 适配版，已有数据都会保留，操作前会先弹出确认。',
    }),
    step({
        id: 'statsImport', page: 'stats-set', open: ['stats-more'], target: ['[data-action="stats-template-import"]'], optional: true,
        title: '导入模板预设',
        body: '想让以后的新聊天也能用，就点「导入模板预设」，把适配版模板存进数据库的模板预设里，以后新开聊天时直接选它就好。',
    }),
    step({
        id: 'statsDownload', page: 'stats-set', open: ['stats-more'], target: ['[data-action="stats-template-download"]'], optional: true,
        title: '下载模板到本地',
        body: '如果上面两个按钮提示「未检测到数据库」，或者你习惯自己手动导入，就点这里把模板文件存到本地，再到数据库插件里导入。',
    }),
    step({
        id: 'combat', page: 'combat', target: navItem('combat'), nav: true, optional: true,
        title: '战斗与敌方',
        body: '想多点趣味的话，可以在这里开启卡牌战斗！不管是日常挑战还是遭遇敌人，都用卡牌一决胜负吧！',
    }),
    step({
        id: 'origin', page: 'origin', target: navItem('origin'), nav: true, optional: true,
        title: '随身系统',
        body: '这里可以开启新的玩法：完成系统发布的任务，就能获得各种奖励！',
    }),
    step({
        id: 'data', page: 'data', target: ['[data-action="copy-page-diagnostic"]', ...navItem('data')], optional: true,
        title: '数据',
        body: '遇到图片不显示、演出异常等问题时，请停在出问题的那一页，复制「本页诊断」并截图「日志」，一并发给作者排查。',
    }),
]);
