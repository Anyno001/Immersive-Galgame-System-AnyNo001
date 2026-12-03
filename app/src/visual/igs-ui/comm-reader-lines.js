// 通讯模式的标签格式与注入提示词。

// 标签名与解析正则。内容里不含 ] ；各标签均单行、可与消息行并列出现。
export const COMM_TAGS = Object.freeze({
    gap: Object.freeze({ name: 'igs-comm-gap', format: '[igs-comm-gap:时间跨度]', example: '[igs-comm-gap:三小时后]', re: /\[igs-comm-gap:([^\]\n]+)\]/g }),
    busy: Object.freeze({ name: 'igs-comm-busy', format: '[igs-comm-busy:忙碌原因|预计时长]', example: '[igs-comm-busy:在开会|约一小时]', re: /\[igs-comm-busy:([^\]\n|]+)(?:\|([^\]\n]*))?\]/g }),
    photo: Object.freeze({ name: 'igs-comm-photo', format: '[igs-comm-photo:类型|画面描述]', example: '[igs-comm-photo:风景|傍晚的海边，天边泛红]', re: /\[igs-comm-photo:(?:(自拍|风景|物品|其他)\|)?([^\]\n]+)\]/g }),
    draft: Object.freeze({ name: 'igs-comm-draft', format: '[igs-comm-draft:没发出去的草稿]', example: '[igs-comm-draft:算了，还是别问他今晚跟谁一起]', re: /\[igs-comm-draft:([^\]\n]+)\]/g }),
    recall: Object.freeze({ name: 'igs-comm-recall', format: '[igs-comm-recall:被撤回的原话]', example: '[igs-comm-recall:刚才其实在等你回复]', re: /\[igs-comm-recall:([^\]\n]+)\]/g }),
    opt: Object.freeze({ name: 'igs-comm-opt', format: '[igs-comm-opt:选项文字]', example: '[igs-comm-opt:今晚有空吗]', re: /\[igs-comm-opt:([^\]\n]+)\]/g }),
    scene: Object.freeze({ name: 'igs-comm-scene', format: '[igs-comm-scene:一整段场景描写]', example: '[igs-comm-scene:雨敲在窗上，屏幕的光映在他脸上。]', re: /\[igs-comm-scene:([\s\S]+?)\]/g }),
});

export const COMM_COUNT_MIN = 4;
export const COMM_COUNT_MAX = 12;

const PHOTO_RATE_HINT = Object.freeze({
    low: '偶尔发一张，不要频繁发',
    normal: '适度穿插，不要每轮都发',
    high: '可较频繁地随聊随发',
});

const BASE_LINES = Object.freeze([
    `本轮输出的是对方发来的即时消息：只写对方打出来的字，每行一条；本轮共 ${COMM_COUNT_MIN} 到 ${COMM_COUNT_MAX} 条，有时间跳跃时可以多一些；以条数为准，不要为了凑字把单条拉长。`,
    '通讯模式下不要使用 [igs-char]、[igs-thought]、[igs-scene] 等普通剧情标签。',
    '不写对方的动作、神态与心理描写；心理活动只能通过草稿标签表达。',
]);

function tagLines(scene, photoRate) {
    const lines = [
        `时间跳跃：写 ${COMM_TAGS.gap.format}，如 ${COMM_TAGS.gap.example}。`,
        `忙碌：对方暂时没法回复时写 ${COMM_TAGS.busy.format}，如 ${COMM_TAGS.busy.example}。`,
    ];
    if (photoRate !== 'off') {
        const freq = PHOTO_RATE_HINT[photoRate] || PHOTO_RATE_HINT.normal;
        lines.push(`照片：对方发照片时写 ${COMM_TAGS.photo.format}，类型为自拍、风景、物品、其他之一，如 ${COMM_TAGS.photo.example}；${freq}。`);
    }
    lines.push(
        `草稿：对方打了又删、没发出去的话，写 ${COMM_TAGS.draft.format}，如 ${COMM_TAGS.draft.example}。`,
        `撤回：对方发出后又撤回的话，写 ${COMM_TAGS.recall.format}，如 ${COMM_TAGS.recall.example}。`,
        `回复选项：本轮结尾可给 {{user}} 两到四个可选回复，写 ${COMM_TAGS.opt.format}，如 ${COMM_TAGS.opt.example}。`,
    );
    if (scene) lines.push(`场景播报：需要交代现场时，用 ${COMM_TAGS.scene.format} 整段包住，如 ${COMM_TAGS.scene.example}；不要每轮都写。`);
    return lines;
}

// 默认提示词（不含用户改写）；settings.narration === 'scene' 时放行场景播报描写，photoRate 控制照片频率。
export function commDefaultPromptText(settings = {}) {
    const scene = settings && settings.narration === 'scene';
    const photoRate = settings && typeof settings.photoRate === 'string' ? settings.photoRate : 'normal';
    const head = scene
        ? [BASE_LINES[0], BASE_LINES[1], '除场景播报外，不写对方的动作、神态与心理描写；心理活动只能通过草稿标签表达。']
        : BASE_LINES;
    return ['【通讯模式】本段正文会以一对一即时通讯的形式展示。', ...head, '特殊内容用以下标签（各独占一行）：', ...tagLines(scene, photoRate)].join('\n');
}

// 用户填了 promptRule 就整段替换默认提示词。
export function commPromptText(settings = {}) {
    const rule = settings && typeof settings.promptRule === 'string' ? settings.promptRule.trim() : '';
    return rule || commDefaultPromptText(settings);
}
