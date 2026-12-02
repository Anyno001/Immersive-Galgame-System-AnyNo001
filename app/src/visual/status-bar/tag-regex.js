// 数值状态栏的酒馆显示正则：把正文里连续的 [igs-stat:…] 标签（半角、全角括号都认）整段换成状态栏。
// 替换结果是酒馆助手会渲染的 html 代码块，里面自带设计稿的 CSS 与脚本；脚本读 IGS.stats 的数据自己画。
// 只作用于显示层，不影响发给模型的提示词；含引号或尖括号的标签不匹配（避免弄坏 data 属性），保持原样显示。
// 只处理最近 5 层（深度 0 到 4），更早的楼保持原文，减轻渲染负担。
import { getTavernHelper } from '../../host/tavern-helper-adapter.js';
import { STATUS_BAR_CSS, STATUS_BAR_SCRIPTS } from './assets.js';

export const STATUS_BAR_REGEX_ID = 'igs-status-bar-tags';
export const STATUS_BAR_FIND = String.raw`/(?:[\[［]igs-stat[:：][^\]］\n"'<>&]+[\]］][ \t]*\n?)+/gi`;

export const STATUS_BAR_REPLACE = '\n```html\n<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:transparent}'
    + `${STATUS_BAR_CSS}</style></head><body><div data-w="1"><div id="igs-sb-root" class="igs-sb" data-p="{{match}}"></div></div>`
    + `<script>${STATUS_BAR_SCRIPTS.join('\n;\n')}</script></body></html>\n\`\`\`\n`;

export function statusBarRegex() {
    return {
        id: STATUS_BAR_REGEX_ID,
        script_name: 'IGS 数值状态栏',
        enabled: true,
        run_on_edit: true,
        scope: 'global',
        find_regex: STATUS_BAR_FIND,
        replace_string: STATUS_BAR_REPLACE,
        source: { user_input: false, ai_output: true, slash_command: false, world_info: false },
        destination: { display: true, prompt: false },
        min_depth: 0,
        max_depth: 4,
    };
}

// 让酒馆里的正则与开关一致：on 时写入（一致则不写），off 时移除；其它全局正则原样保留。
export async function syncStatusBarRegex(on, host = globalThis) {
    const helper = getTavernHelper(host);
    if (!helper || typeof helper.getTavernRegexes !== 'function' || typeof helper.replaceTavernRegexes !== 'function') {
        return { ok: false, reason: 'regex-api-missing' };
    }
    let existing;
    try {
        existing = helper.getTavernRegexes({ scope: 'global' }) || [];
    } catch {
        return { ok: false, reason: 'regex-read-failed' };
    }
    const current = existing.find((item) => item && item.id === STATUS_BAR_REGEX_ID);
    const wanted = statusBarRegex();
    if (on ? current && JSON.stringify(current) === JSON.stringify(wanted) : !current) return { ok: true, changed: false };
    const others = existing.filter((item) => item && item.id !== STATUS_BAR_REGEX_ID);
    try {
        await helper.replaceTavernRegexes(on ? [...others, wanted] : others, { scope: 'global' });
    } catch {
        return { ok: false, reason: 'regex-write-failed' };
    }
    return { ok: true, changed: true };
}
