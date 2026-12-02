// 数值状态栏的酒馆显示正则：把正文里的 [igs-stat:…] 标签（半角、全角括号都认）在显示层换成一个空的小节点，
// 标签原文不进页面、不影响发给模型的提示词；状态栏脚本再把这些小节点收走并画成状态栏。
// 含引号或尖括号的标签不匹配（避免弄坏 data 属性），保持原样显示。
// 正则不限楼层深度（与插图标记正则一致）；渲染负担由状态栏脚本控制，只扫描、绘制最近 5 层。
import { getTavernHelper } from '../../host/tavern-helper-adapter.js';

export const STATUS_BAR_REGEX_ID = 'igs-status-bar-tags';
export const STATUS_BAR_TAG_CLASS = 'igs-sb-tag';
export const STATUS_BAR_FIND = String.raw`/[\[［]igs-stat[:：]([^\]］\n"'<>&]+)[\]］]/gi`;
export const STATUS_BAR_REPLACE = `<i class="${STATUS_BAR_TAG_CLASS}" data-p="$1"></i>`;

// 带关系对象的标签类别：第二段是角色名
const NAMED_KINDS = new Set(['start', 'startfix', 'favor', 'trust', 'grudge', 'know', 'event', 'gift', 'address', 'desire', 'intimacy']);

// 读出一个小节点的 data-p：{ kind, who }，who 只在带角色名的类别里有
export function parseTagPayload(payload) {
    const parts = String(payload || '').split(/[|｜]/).map((part) => part.trim());
    const kind = (parts[0] || '').toLowerCase();
    return { kind, who: NAMED_KINDS.has(kind) && parts[1] ? parts[1] : '' };
}

export function statusBarRegex() {
    return {
        id: STATUS_BAR_REGEX_ID,
        script_name: 'IGS 数值状态栏：收起数值标签',
        enabled: true,
        run_on_edit: true,
        scope: 'global',
        find_regex: STATUS_BAR_FIND,
        replace_string: STATUS_BAR_REPLACE,
        source: { user_input: false, ai_output: true, slash_command: false, world_info: false },
        destination: { display: true, prompt: false },
        min_depth: null,
        max_depth: null,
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
