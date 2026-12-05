import { buildNarrativeSegments, buildSegmentImageMap, parseImageSlots } from './image-slots.js';
import { extractSceneDirectives, stripIllustrationMarkers } from './scene-directives.js';
import { parseSceneText } from './text-parser.js';
import { DEFAULT_HTML_CARD_TAGS, extractHtmlCards } from './html-cards.js';
import { extractChatBlocks } from './chat-blocks.js';
import { IGS_DIRECTIVE_CLOSE_SOURCE, IGS_DIRECTIVE_LINE_RE, hasAnyIgsFormatTag, hasIgsDirectiveTags, normalizeIgsDirectiveLayout, normalizeClosedIgsDialogueLines, stripCombatBlockTags, stripOutfitFields } from './directive-tags.js';
import { createOutfitResolver } from './character-outfits.js';
import { normalizeImageMarkerLayout } from './image-marker-layout.js';
import { matchTextFxMarkupAt } from './text-fx-markup.js';

export const DEFAULT_SOURCE_FILTER = Object.freeze({
    enabled: true,
    stripHtmlComments: true,
    allowUntaggedFallback: false,
    textIncludeTags: 'content',
    textExcludeTags: 'thinking\nSubtext_think\nStatus_block\ntext_to_image\nparallel_world\naftertalk\nimage\nmeta:检定结果',
    imageIncludeTags: 'image\ntext_to_image',
    imageExcludeTags: '',
    htmlCardTags: DEFAULT_HTML_CARD_TAGS,
});

// 旧默认正文排除列表（不含选项检定的 meta:检定结果）按原值迁移到新默认，用户自定义列表不动。
const LEGACY_TEXT_EXCLUDE_TAGS = Object.freeze([
    'thinking\nSubtext_think\nStatus_block\ntext_to_image\nparallel_world\naftertalk\nimage',
]);

// 字段不得跨行：AI 漏写 "]" 时旧规则会一路吞到后文下一个 "]"，把旁白并进台词。
// 表情栏可省略：AI 偶发 [igs-char:角色|台词] 两栏写法，按「没写表情」的台词处理。
// 内置追加规则：删除完整 HTML 注释，以及宿主脱壳后的成对 segmentplan 标记。
// 只消费同一行缩进和末尾一个换行，保留前后段落边界。
export const DEFAULT_VIRTUAL_REGEX_RULES_VERSION = 2;
const LEGACY_HTML_COMMENT_RULE_PATTERN = '\\s*<!--[\\s\\S]*?-->\\s*\\n?';
export const DEFAULT_VIRTUAL_REGEX_RULES = Object.freeze([
    Object.freeze({
        pattern: '[ \\t]*(?:<!--[\\s\\S]*?-->|\\bsegmentplan[ \\t]*[:：][\\s\\S]*?\\bsegmentplan_end\\b)[ \\t]*(?:\\r?\\n)?',
        flags: 'g',
        replacement: '',
    }),
]);

export const DEFAULT_VIRTUAL_REGEX = Object.freeze({
    enabled: true,
    pattern: '\\[igs-char:([^|\\]\\n]+)\\|(?:[^|\\]\\n]*\\|)?([^\\]\\n]+)\\]?',
    flags: 'gm',
    replacement: '[$1]：$2',
    rules: DEFAULT_VIRTUAL_REGEX_RULES,
    rulesVersion: DEFAULT_VIRTUAL_REGEX_RULES_VERSION,
});

// 已保存设置中的旧默认规则按原值迁移，用户自定义规则不动。
const LEGACY_VIRTUAL_REGEX_PATTERNS = Object.freeze([
    '\\[igs-char:([^|\\]]+)\\|[^|\\]]+\\|([^\\]]+)\\]',
]);

// 句末符号集：中文句号、叹号、问号、半角叹问与省略号；不含半角句点，避免小数与缩写误切。
const SENTENCE_PAGING_TERMINATORS = '。！？!?…';
// 句末后紧跟这些闭符号时不断页：引号、括号与 〖〗 译文边界保持在本页。
const SENTENCE_PAGING_CLOSERS = '」』”’）)]】〖〗';

const THOUGHT_RE_GLOBAL = /\[igs-thought:([^|\]\n]+)\|(?:[^|\]\n]*\|)?([^\]\n]+)\]?/gm;

// 数据层正文里是否含 IGS 场景标签（给 AI 看的格式标记）。宿主前端会用正则把这些
// 标签从渲染层 .mes_text 隐藏，所以「数据层有标签、DOM 无标签」是渲染清洗造成的
// 结构性差异，绝不能当成关键词插件改词而用 DOM 覆盖数据层。

const HOST_UI_HTML_MARKERS = Object.freeze([
    'api connections',
    'rightnavholder',
    'drawer-opener',
    'sys-settings-button',
    'menu_button',
    'flex-container',
    'extensionsmenubutton',
    'send_textarea',
    'right-nav',
]);

const MESSAGE_TEXT_KEYS = Object.freeze([
    'rawHtml',
    'html',
    'mes_html',
    'message_html',
    'text',
    'message',
    'content',
    'mes',
]);

export function getMessagePrimaryText(message) {
    if (typeof message === 'string') return message;
    if (!message || typeof message !== 'object') return '';

    for (const key of MESSAGE_TEXT_KEYS) {
        const value = message[key];
        if (typeof value === 'string' && value.trim()) {
            return value;
        }
    }

    if (typeof message.raw === 'string' && message.raw.trim()) {
        return message.raw;
    }

    if (message.raw && typeof message.raw === 'object' && message.raw !== message) {
        return getMessagePrimaryText(message.raw);
    }

    return '';
}

export function getVisibleMessageTextFromElement(mesElement) {
    if (!mesElement || typeof mesElement.querySelector !== 'function') return '';
    const mesText = mesElement.querySelector('.mes_text') || mesElement;
    if (!mesText || typeof mesText.cloneNode !== 'function') return '';
    const cloneNode = mesText.cloneNode(true);
    if (typeof cloneNode.querySelectorAll === 'function') {
        cloneNode.querySelectorAll('script,style,iframe,button,[role="button"],[data-igs-internal-reader],.igs-img-ph,.igs-image-placeholder,[data-igs-image-placeholder="1"],.mes_buttons,.extraMesButtons').forEach((node) => {
            if (node && typeof node.remove === 'function') node.remove();
        });
    }
    const text = typeof cloneNode.innerText === 'string' && cloneNode.innerText
        ? cloneNode.innerText
        : cloneNode.textContent;
    return normalizeWhitespace(text);
}

export function looksLikeHostUiHtml(text) {
    const source = String(text || '').trim();
    if (!source) return false;
    const lower = source.toLowerCase();
    const htmlLike = /<[^>]+>/.test(source);

    if (HOST_UI_HTML_MARKERS.some((marker) => lower.includes(marker))) {
        return true;
    }

    if (!htmlLike) return false;
    if (/<(?:button|input|textarea|select|nav|header|footer|aside)\b/i.test(source)) {
        return true;
    }
    if (!/<content\b/i.test(source) && /<(?:div|span|section|article|svg|path)\b/i.test(source) && /(class=|data-i18n=|aria-|role=)/i.test(source)) {
        return true;
    }
    return false;
}

export function cleanNarrativeSource(text) {
    let cleaned = String(text || '');
    cleaned = cleaned.replace(/<\/content>\s*<content[^>]*>/gi, '\n\n');
    cleaned = cleaned.replace(/<image[^>]*>[\s\S]*?<\/image>/gi, ' \x00IMG\x00 ');
    cleaned = cleaned.replace(/<imgthink[^>]*>[\s\S]*?<\/imgthink>/gi, '');
    cleaned = cleaned.replace(/image###[\s\S]*?###/gi, '');
    cleaned = cleaned.replace(/<!--([\s\S]*?)-->/g, ' $1 ');
    cleaned = cleaned.replace(/<style[\s\S]*?<\/style>/gi, '');
    cleaned = cleaned.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
    cleaned = cleaned.replace(/<iframe[^>]*>[\s\S]*?<\/iframe>/gi, '');
    // 原始指令和已格式化的 [【系统】]：名字栏都不是状态批注；全角括号写的【igs-...：...】指令同样保留。
    cleaned = cleaned.replace(/(?<!\[igs-(?:char|thought|msg):)【(?!\s*igs\s*-?\s*[a-z]+\s*[:：])[^】\n]{0,100}】/gi,
        (match, offset, source) => source[offset - 1] === '['
            && /^\]\s*[:：]/.test(source.slice(offset + match.length))
            ? match : '');
    cleaned = cleaned.replace(/<[^>]+>/g, '');
    cleaned = cleaned.replace(/\r/g, '');
    return cleaned;
}

export function normalizeSourceFilter(value) {
    const source = isPlainObject(value) ? value : {};
    const merged = { ...DEFAULT_SOURCE_FILTER, ...source };
    const textExcludeTags = normalizeTagText(merged.textExcludeTags);
    const legacyExclude = LEGACY_TEXT_EXCLUDE_TAGS.includes(textExcludeTags.replace(/\r\n?/g, '\n').trim());
    return {
        enabled: Boolean(merged.enabled),
        stripHtmlComments: Boolean(merged.stripHtmlComments),
        allowUntaggedFallback: merged.allowUntaggedFallback !== false,
        textIncludeTags: normalizeTagText(merged.textIncludeTags),
        textExcludeTags: legacyExclude ? DEFAULT_SOURCE_FILTER.textExcludeTags : textExcludeTags,
        imageIncludeTags: normalizeTagText(merged.imageIncludeTags),
        imageExcludeTags: normalizeTagText(merged.imageExcludeTags),
        htmlCardTags: normalizeTagText(merged.htmlCardTags),
    };
}

function normalizeVirtualRegexRule(value) {
    const source = isPlainObject(value) ? value : {};
    return {
        pattern: String(source.pattern == null ? '' : source.pattern),
        flags: String(source.flags == null ? '' : source.flags).replace(/\s+/g, ''),
        replacement: String(source.replacement == null ? '' : source.replacement),
    };
}

export function normalizeVirtualRegex(value) {
    const source = isPlainObject(value) ? value : {};
    const merged = { ...DEFAULT_VIRTUAL_REGEX, ...source };
    const pattern = String(merged.pattern == null ? DEFAULT_VIRTUAL_REGEX.pattern : merged.pattern);
    let rules = Array.isArray(merged.rules)
        ? merged.rules.map(normalizeVirtualRegexRule)
        : [];
    // 仅迁移逐字相同的旧内置规则；自定义列表和已删除的规则不注入、不覆盖。
    const sourceVersion = Number(source.rulesVersion);
    const rulesVersion = Number.isInteger(sourceVersion) && sourceVersion >= DEFAULT_VIRTUAL_REGEX_RULES_VERSION
        ? sourceVersion
        : DEFAULT_VIRTUAL_REGEX_RULES_VERSION;
    if (!Number.isInteger(sourceVersion) || sourceVersion < DEFAULT_VIRTUAL_REGEX_RULES_VERSION) {
        rules = rules.map(rule => rule.pattern === LEGACY_HTML_COMMENT_RULE_PATTERN
            && rule.flags === 'g' && rule.replacement === ''
            ? normalizeVirtualRegexRule(DEFAULT_VIRTUAL_REGEX_RULES[0]) : rule);
    }
    return {
        enabled: merged.enabled !== false,
        pattern: LEGACY_VIRTUAL_REGEX_PATTERNS.includes(pattern) ? DEFAULT_VIRTUAL_REGEX.pattern : pattern,
        flags: String(merged.flags == null ? DEFAULT_VIRTUAL_REGEX.flags : merged.flags).replace(/\s+/g, ''),
        replacement: String(merged.replacement == null ? DEFAULT_VIRTUAL_REGEX.replacement : merged.replacement),
        rules,
        rulesVersion,
    };
}

export function buildBridgeImageSource(raw, filter) {
    const cfg = normalizeSourceFilter(filter);
    let source = String(raw || '');
    if (!cfg.enabled) return source;
    if (cfg.stripHtmlComments) source = stripHtmlComments(source);
    source = removeTagBlocks(source, cfg.imageExcludeTags);
    const includeTags = parseTagList(cfg.imageIncludeTags);
    if (includeTags.length) {
        const includeLower = includeTags.map((tag) => tag.toLowerCase());
        let searchable = source;
        if (!includeLower.includes('text_to_image')) searchable = removeTagBlocks(searchable, 'text_to_image');
        source = extractTagBlocks(searchable, includeTags, true).join('\n\n');
    }
    source = removeTagBlocks(source, cfg.imageExcludeTags);
    return source.trim();
}

export function applyImmersiveGalgameSystemBodyFormat(raw, rule, outfitResolver = null) {
    const source = String(raw || '');
    const cfg = normalizeVirtualRegex(rule);
    const result = {
        raw: source,
        formattedRaw: source,
        formatSourceKind: cfg.enabled ? 'body-format' : 'raw',
        virtualRegexChanged: false,
        virtualRegexError: '',
    };

    if (!cfg.enabled || (!cfg.pattern && !cfg.rules.length)) {
        result.formatSourceKind = 'raw';
        return result;
    }

    try {
        const bounded = breakAfterIgsDirectiveClose(stripOutfitFields(normalizeClosedIgsDialogueLines(source), outfitResolver));
        const rules = [{
            pattern: cfg.pattern,
            flags: cfg.flags,
            replacement: cfg.replacement,
        }, ...cfg.rules].filter((rule) => rule.pattern);
        result.formattedRaw = rules.reduce((text, rule) => {
            const regex = new RegExp(rule.pattern, rule.flags);
            return text.replace(regex, rule.replacement);
        }, bounded);
        result.formattedRaw = result.formattedRaw.replace(THOUGHT_RE_GLOBAL, '*$2*');
        result.virtualRegexChanged = result.formattedRaw !== source;
        if (!result.virtualRegexChanged) result.formatSourceKind = 'raw';
    } catch (error) {
        result.formattedRaw = source;
        result.formatSourceKind = 'body-format-error';
        result.virtualRegexError = error instanceof Error ? error.message : String(error);
    }

    return result;
}

// [igs-scene/char/thought:…] 与旁白写在同一段时，正文替换只消费到 "]" 之前，
// "]" 之后残留的旁白会被替换结果粘在同一行，随后被当成台词一起渲染进对话框。
// 这里严格以 "]" 为分界，在指令闭合符后补一个换行，让旁白独立成段。
// 只对 igs 指令标签生效，不改动其他方括号文本；已有换行时不重复插入。
const IGS_DIRECTIVE_CLOSE_RE = new RegExp(IGS_DIRECTIVE_CLOSE_SOURCE, 'gi');

function breakAfterIgsDirectiveClose(text) {
    return String(text || '').replace(
        IGS_DIRECTIVE_CLOSE_RE,
        (match, trailing) => {
            const normalized = String(trailing || '').replace(/^[ \t]+/, '');
            if (!normalized) return match;
            return `${match.slice(0, match.length - trailing.length)}\n${normalized}`;
        },
    );
}

export function buildFormattedReaderSource(formattedText, imageSource) {
    const parts = [
        '<now_plot>',
        '<content data-igs-formatted="1">',
        String(formattedText || '').trim(),
        '</content>',
        '</now_plot>',
    ];
    const images = String(imageSource || '').trim();
    if (images) parts.push(images);
    return parts.join('\n');
}

export function applySentencePaging(text, options = {}) {
    const source = String(text || '');
    if (!source.trim()) return source;
    const narrationOnly = Boolean(options.narrationOnly);
    const splitNarration = options.splitNarration !== false;
    return source
        .split('\n')
        .map((line) => splitSentenceLine(line, narrationOnly, Boolean(options.dialogueAndThought), splitNarration))
        .join('\n');
}

function splitSentenceLine(line, narrationOnly, dialogueAndThought = false, splitNarration = true) {
    const trimmed = line.trim();
    if (!trimmed) return line;
    // 跳过非旁白行：场景素材模式下，对话([名字]：…)和心理活动(*…*)整行保留，
    // 只在旁白行按句号断页，否则会把对话/心理拆碎、丢失气泡样式和角色名归属。
    if (narrationOnly && !isNarrationLine(trimmed)) {
        if (!dialogueAndThought) return line;
        const thought = line.match(/^(\s*\*+)([\s\S]*?)(\*+\s*)$/);
        if (thought) {
            const prefix = (thought[2].match(/^(\s*\[[^\]\n]+\]\s*[:：]\s*)/) || [])[1] || '';
            const body = prefix ? thought[2].slice(prefix.length) : thought[2];
            return splitSentenceBody(body).split('\n').map((part) => `${thought[1]}${prefix}${part.trimEnd()}${thought[3]}`).join('\n');
        }
        const dialogue = line.match(/^(\s*(?:\[[^\]\n]+\]|[^:：\n{}]{1,24})\s*[:：]\s*)([\s\S]+)$/);
        return dialogue ? splitSentenceBody(dialogue[2]).split('\n').map((part) => `${dialogue[1]}${part}`).join('\n') : line;
    }
    if (!splitNarration) return line;
    return splitSentenceBody(line);
}

function splitSentenceBody(line) {
    // \x00IMG\x00 是图片占位，不能被句号切断；保护标签/心理/插图块内部的句号。
    if (/\x00IMG\x00/.test(line) || /image###/i.test(line) || /^\s*\[[^\]]+\]\s*$/.test(line.trim())) return line;
    // 逐字扫描：〖〗 译文块内部的句末符号不切（译文被切到下一页会丢失注音配对）；
    // 连续句末符号（……、？！）视作一个整体，在最后一个符号后断页。
    let out = '';
    let depth = 0;
    let thought = false;
    let splitAfterTranslation = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        const textFx = ch === '{' ? matchTextFxMarkupAt(line, i) : null;
        if (textFx) {
            out += textFx[0];
            i += textFx[0].length - 1;
        } else out += ch;
        if (ch === '〖') { depth += 1; continue; }
        if (ch === '〗') {
            depth = Math.max(0, depth - 1);
            if (depth === 0 && splitAfterTranslation) {
                splitAfterTranslation = false;
                while (i + 1 < line.length && SENTENCE_PAGING_CLOSERS.includes(line[i + 1])) out += line[++i];
                const closingTags = line.slice(i + 1).match(/^(?:<\/[a-zA-Z][\w:-]*\s*>)+/);
                if (closingTags) { out += closingTags[0]; i += closingTags[0].length; }
                const rest = line.slice(i + 1);
                if (rest.trim()) {
                    const spaces = (rest.match(/^\s*/) || [''])[0];
                    out += spaces + '\n';
                    i += spaces.length;
                }
            }
            continue;
        }
        if (depth > 0) continue;
        // *…*/**…** 心理话标记内部的句末不切：标记被切成两页会丢失心理样式与配对。
        // 连续 *（如 ** 强调）是同一个标记单元，只翻转一次。
        if (ch === '*') { thought = !thought; while (line[i + 1] === '*') { out += '*'; i++; } continue; }
        if (thought || !(textFx ? textFxEndsSentence(textFx[2]) : SENTENCE_PAGING_TERMINATORS.includes(ch))) continue;
        // 末尾的？！与闭引号归前句；译文 〖〗 必须与原句同页。
        while (i + 1 < line.length && SENTENCE_PAGING_TERMINATORS.includes(line[i + 1])) out += line[++i];
        if (line[i + 1] === '〖') { splitAfterTranslation = true; continue; }
        while (i + 1 < line.length && SENTENCE_PAGING_CLOSERS.includes(line[i + 1]) && line[i + 1] !== '〖') out += line[++i];
        // 紧跟句末的闭合标签（如 </content>、</i>）归入前句，避免把纯闭合标签切成孤立下一页。
        const closingTags = line.slice(i + 1).match(/^(?:<\/[a-zA-Z][\w:-]*\s*>)+/);
        if (closingTags) { out += closingTags[0]; i += closingTags[0].length; }
        const rest = line.slice(i + 1);
        if (!rest.trim()) continue;
        const spaces = (rest.match(/^\s*/) || [''])[0];
        if (rest[spaces.length] === '〖') { splitAfterTranslation = true; continue; }
        out += spaces;
        i += spaces.length;
        out += '\n';
    }
    return out;
}

function textFxEndsSentence(inner) {
    for (let i = inner.length - 1; i >= 0; i--) {
        const ch = inner[i];
        if (/\s/.test(ch) || (ch !== '〖' && SENTENCE_PAGING_CLOSERS.includes(ch))) continue;
        return SENTENCE_PAGING_TERMINATORS.includes(ch);
    }
    return false;
}

function isNarrationLine(trimmed) {
    if (/^\*[\s\S]*\*$/.test(trimmed)) return false;
    if (/^\[[^\]]+\]\s*[:：]/.test(trimmed)) return false;
    if (/^[^:：\n{}]{1,24}\s*[:：]\s*\S/.test(trimmed) && !trimmed.startsWith('@')) return false;
    return true;
}

export function buildFormattedTextPipeline(raw, sourceFilter, formatRule, options = {}) {
    const cfg = normalizeSourceFilter(sourceFilter);
    const visibleText = typeof options.visibleText === 'string' ? options.visibleText : '';
    const filtered = buildFilteredTextSource(raw, cfg, visibleText);
    // Formatting controls around an excluded block can precede [igs-scene:] and prevent the directive from being recognized.
    // 战斗块的包裹标签不进正文（块内 [igs-combat:…] 照常由后续流程跳过）。
    const textSource = normalizeClosedIgsDialogueLines(stripReaderFormattingControls(stripCombatBlockTags(filtered.textSource)));
    const imageSource = buildBridgeImageSource(raw, cfg);
    const outfitResolver = typeof options.outfitResolver === 'function' ? options.outfitResolver : null;
    const directiveResult = options.sceneAssetsEnabled
        ? extractSceneDirectives(textSource, { outfitResolver })
        : { directives: [], strippedText: textSource };
    const formatted = applyImmersiveGalgameSystemBodyFormat(textSource, formatRule, outfitResolver);
    const formattedText = String(formatted.formattedRaw || '').trim();

    return {
        raw: String(raw || ''),
        tagText: textSource,
        textSource,
        formattedText,
        formattedRaw: buildFormattedReaderSource(formattedText, imageSource),
        imageSource,
        sourceKind: filtered.sourceKind,
        expectedTags: filtered.expectedTags || '',
        formatSourceKind: formatted.formatSourceKind,
        virtualRegexChanged: formatted.virtualRegexChanged,
        virtualRegexError: formatted.virtualRegexError,
        sceneDirectives: directiveResult.directives,
    };
}

// 阅读器会当正文显示的文字（不含 DOM 改词覆盖）：取正文保留标签里的内容；保留标签在但是空的，正文就是空；
// 整楼没有保留标签时和阅读器一样退回到去掉排除标签后的全文。思考、状态栏这类排除块都不算正文。
export function readerBodyText(raw, sourceFilter) {
    const cfg = normalizeSourceFilter(sourceFilter);
    const source = normalizeIgsDirectiveLayout(raw);
    const filtered = buildFilteredTextSource(source, cfg, '');
    if (filtered.sourceKind === 'tagged-empty') return '';
    const body = filtered.textSource || (cfg.enabled ? removeTagBlocks(source, cfg.textExcludeTags) : source);
    return normalizeWhitespace(stripReaderFormattingControls(cleanNarrativeSource(body)).replace(/\x00IMG\x00/g, ' '));
}

// 提取单楼在来源过滤（去注释、去思考/状态栏等排除块、优先保留正文标签块）并规整 IGS 指令后的可见文本。
export function visibleDirectiveSource(raw, sourceFilter) {
    const cfg = normalizeSourceFilter(sourceFilter);
    const source = normalizeIgsDirectiveLayout(raw);
    if (!source.trim()) return '';
    const filtered = buildFilteredTextSource(source, cfg, '');
    if (filtered.sourceKind === 'tagged-empty') return '';
    if (filtered.textSource) return filtered.textSource;
    let fallback = source;
    if (cfg.enabled) {
        if (cfg.stripHtmlComments) fallback = stripHtmlComments(fallback);
        fallback = removeTagBlocks(fallback, cfg.textExcludeTags);
    }
    return fallback;
}

// 检查单楼原文在来源过滤（去注释、去思考/状态栏等排除块、优先保留正文标签块）后的可见部分是否含任意 IGS 格式标签。
export function hasVisibleIgsTagInText(raw, sourceFilter) {
    return hasAnyIgsFormatTag(visibleDirectiveSource(raw, sourceFilter));
}

// 检查当前最新楼层（最后一条非系统消息）是否含任意可见的 IGS 格式标签。
export function hasVisibleIgsTagOnLatestFloor(chat, sourceFilter) {
    if (!Array.isArray(chat) || !chat.length) return false;
    let latest = null;
    for (let i = chat.length - 1; i >= 0; i -= 1) {
        const message = chat[i];
        if (message && !message.is_system) {
            latest = message;
            break;
        }
    }
    if (!latest) return false;
    const raw = getMessagePrimaryText(latest)
        || (Array.isArray(latest.swipes) && Number.isInteger(latest.swipe_id) ? String(latest.swipes[latest.swipe_id] || '') : '');
    return hasVisibleIgsTagInText(raw, sourceFilter);
}

export function buildIgsTextPayload(message, options = {}) {
    const originalRaw = getMessagePrimaryText(message);
    const sourceFilter = normalizeSourceFilter(options.sourceFilter);
    const markerLayoutSource = normalizeImageMarkerLayout(originalRaw);
    const htmlCardResult = extractHtmlCards(markerLayoutSource, parseTagList(sourceFilter.htmlCardTags));
    const chatResult = extractChatBlocks(htmlCardResult.text);
    // 指令写走样、或和旁白挤在同一行时先理顺：分页、正文格式化和指令归属都从这份文本出发，三者才对得上。
    const raw = normalizeIgsDirectiveLayout(chatResult.text);
    const htmlCards = htmlCardResult.cards;
    const chats = chatResult.chats;
    const virtualRegex = normalizeVirtualRegex(options.virtualRegex);
    const visibleText = normalizeIgsDirectiveLayout(resolveVisibleText(message, options.visibleText));
    const hasExcludedBlocks = sourceFilter.enabled && hasTagBlocks(raw, sourceFilter.textExcludeTags);
    // Once DOM has flattened a removed block into plain text, its boundaries cannot be recovered.
    const safeVisibleText = hasExcludedBlocks ? '' : (sourceFilter.enabled
        ? normalizeWhitespace(removeTagBlocks(visibleText, sourceFilter.textExcludeTags)) : visibleText);
    const safeRaw = sourceFilter.enabled ? removeTagBlocks(raw, sourceFilter.textExcludeTags) : raw;
    const sceneAssetsEnabled = Boolean(options.sceneAssets && options.sceneAssets.enabled);
    // 场景素材模式下始终识别四栏：没登记任何服装时，AI 写出的服装栏也按未登记服装剥掉，不把整句打成旁白。
    const outfitResolver = sceneAssetsEnabled ? createOutfitResolver(options.sceneAssets) : null;
    const sentencePagingEnabled = Boolean(options.sentencePaging);
    const dialogueSentencePagingEnabled = Boolean(options.dialogueSentencePaging);
    const strictPayload = buildFormattedTextPipeline(raw, sourceFilter, virtualRegex, { visibleText: safeVisibleText, sceneAssetsEnabled, outfitResolver });
    const cleanedRaw = normalizeWhitespace(stripReaderFormattingControls(cleanNarrativeSource(safeRaw)));
    // 有正文但被合法规则删空，不是提取失败；禁止回退把删掉的原文重新补回。
    let filteredToEmpty = strictPayload.sourceKind === 'tagged-empty'
        || Boolean(strictPayload.tagText.trim() && !strictPayload.formattedText && !strictPayload.virtualRegexError);
    const warnings = [];
    const errors = [];

    let formattedText = strictPayload.formattedText;
    let sourceKind = strictPayload.sourceKind;
    let formatSourceKind = strictPayload.formatSourceKind;
    let bodyFormat = strictPayload;
    let sceneDirectives = strictPayload.sceneDirectives || [];
    let sceneDirectiveSource = strictPayload.tagText || safeRaw;
    let usedFallback = false;
    let usedDomOverride = false;

    if (looksLikeHostUiHtml(raw)) {
        warnings.push({ code: 'host-ui-html-raw', message: 'Raw message looks like host UI HTML.' });
    }

    if (!filteredToEmpty && (!formattedText || looksLikeHostUiHtml(formattedText))) {
        // 宿主渲染的可见文字已清掉 [igs-*] 标签与聊天占位；原文带指令或聊天块时先用原文，
        // 否则回看（DOM 已渲染）时聊天页丢失、场景指令取空。
        const rawCarriesDirectives = !looksLikeHostUiHtml(safeRaw) && (chats.length > 0 || hasIgsDirectiveTags(safeRaw));
        const fallbackSource = firstNonEmpty(
            !looksLikeHostUiHtml(strictPayload.formattedText) ? strictPayload.formattedText : '',
            rawCarriesDirectives ? safeRaw : '',
            safeVisibleText,
            !looksLikeHostUiHtml(safeRaw) ? safeRaw : '',
            cleanedRaw,
            sourceFilter.enabled ? '' : String(raw || '').trim(),
        );
        // 注释边界仍在时先跑用户正则，再做 HTML 清洗；不依赖场景素材开关。
        if (sceneAssetsEnabled && !sceneDirectives.length) {
            sceneDirectiveSource = fallbackSource;
            sceneDirectives = extractSceneDirectives(fallbackSource, { outfitResolver }).directives;
        }
        bodyFormat = applyImmersiveGalgameSystemBodyFormat(fallbackSource, virtualRegex, outfitResolver);
        formattedText = cleanNarrativeSource(bodyFormat.formattedRaw);
        sourceKind = formattedText.trim() ? 'forced-fallback' : (sourceKind || 'empty-forced');
        formatSourceKind = bodyFormat.formatSourceKind;
        usedFallback = true;
        filteredToEmpty = Boolean(fallbackSource.trim() && !formattedText.trim() && !bodyFormat.virtualRegexError);
    }

    if (looksLikeHostUiHtml(formattedText)) {
        errors.push({ code: 'host-ui-html-leaked', message: 'Extracted text still looks like host UI HTML.' });
        formattedText = firstNonEmpty(
            safeVisibleText,
            cleanedRaw && !looksLikeHostUiHtml(cleanedRaw) ? cleanedRaw : '',
            '',
        );
    }

    formattedText = normalizeWhitespace(formattedText);

    // DOM 差异优先：第三方关键词过滤插件（如 Veridis）会改渲染层 .mes_text，
    // 且在生成结束后写回 chat[n].mes，但回写可能延迟或在历史消息上未触发。
    // 当 DOM 可见文本与数据层纯文本只是局部（词级）不同时，信任 DOM。
    // 指令标签单独处理：宿主前端会把 [igs-scene/char/thought:] 从 .mes_text 清洗掉，
    // 所以"DOM 无标签、数据层有标签"是宿主正常行为，不是插件改词。
    // 文本覆盖和指令来源解耦：
    //   - DOM 文本覆盖照常进行（让 Veridis 替换词进阅读器）
    //   - 场景指令始终从数据层原文提取（DOM 里没有标签，不能从 DOM 重提）
    // Raw excluded blocks prohibit DOM override: the visible text may have lost their tag boundaries.
    // 长度比对用 domCompareBase：domClobbersDirectiveTags 时去掉指令行，
    // 避免标签内容撑大数据层长度后被 localizedTextDiffers 误判为"不同内容"。
    const domVisibleText = normalizeWhitespace(safeVisibleText);
    const domClobbersDirectiveTags = hasIgsDirectiveTags(raw) && !hasIgsDirectiveTags(domVisibleText);
    const domCompareBase = domClobbersDirectiveTags
        ? normalizeWhitespace(buildDomCompareBase(formattedText))
        : cleanedRaw;
    // 宿主把卡片渲染成了纯文本，DOM 覆盖会让卡片以散文字出现在正文里。
    if (!htmlCards.length
        && !chats.length
        && !filteredToEmpty
        && domVisibleText
        && !looksLikeHostUiHtml(domVisibleText)
        && localizedTextDiffers(domCompareBase, domVisibleText)) {
        // DOM 文本可能仍含 [igs-char/thought:] 原始标签（宿主没清洗）。必须先跑正文格式化，
        // 把标签转成气泡/心理话形态（[名]：… 与 *…*），否则阅读器把整段当旁白、丢失角色名。
        const domFormatted = applyImmersiveGalgameSystemBodyFormat(domVisibleText, virtualRegex, outfitResolver);
        formattedText = normalizeWhitespace(domFormatted.formattedRaw);
        bodyFormat = domFormatted;
        filteredToEmpty = !formattedText && !domFormatted.virtualRegexError;
        sourceKind = 'dom-visible-override';
        formatSourceKind = 'dom-visible-override';
        usedDomOverride = true;
        // domClobbersDirectiveTags：宿主把指令标签从 DOM 清洗掉了，DOM 里没有标签，
        // 不能从 DOM 重提指令——保留数据层已提取的 sceneDirectives。
        if (!domClobbersDirectiveTags) {
            if (sceneAssetsEnabled) {
                const extractedDirectives = extractSceneDirectives(domVisibleText, { outfitResolver });
                sceneDirectives = extractedDirectives.directives;
                sceneDirectiveSource = domVisibleText;
            }
        }
    }

    if (sceneAssetsEnabled && !sceneDirectives.length && !filteredToEmpty) {
        sceneDirectiveSource = firstNonEmpty(
            formattedText,
            safeVisibleText,
            cleanedRaw,
            sourceFilter.enabled ? '' : String(raw || '').trim(),
        );
        sceneDirectives = extractSceneDirectives(sceneDirectiveSource, { outfitResolver }).directives;
    }
    const readerScene = parseSceneText(formattedText, { keepSpeakerPrefix: sceneAssetsEnabled });
    const readerText = filteredToEmpty ? '' : stripIllustrationMarkers(normalizeReaderSegmentText(firstNonEmpty(
        readerScene.text,
        formattedText,
    ), readerScene.speaker));
    const pagedReaderText = sentencePagingEnabled || dialogueSentencePagingEnabled
        ? applySentencePaging(readerText, {
            narrationOnly: sceneAssetsEnabled || dialogueSentencePagingEnabled,
            splitNarration: sentencePagingEnabled, dialogueAndThought: dialogueSentencePagingEnabled,
        })
        : readerText;
    if (sceneAssetsEnabled && sceneDirectives.length) {
        sceneDirectives = remapSceneDirectiveSegments(sceneDirectives, sceneDirectiveSource, virtualRegex, {
            sentencePaging: sentencePagingEnabled,
            dialogueSentencePaging: dialogueSentencePagingEnabled,
            narrationOnly: true,
        });
    }
    const textSegments = pagedReaderText ? buildNarrativeSegments(pagedReaderText) : [];
    const imageSlots = parseImageSlots(raw, strictPayload.imageSource, sourceFilter);
    const segmentImageSlots = pagedReaderText
        ? buildSegmentImageMap(raw, textSegments, imageSlots, { sceneAssetsMode: sceneAssetsEnabled })
        : [];

    if (usedFallback) {
        warnings.push({ code: 'forced-fallback', message: 'Fell back to visible text or cleaned raw source.' });
    }
    if (usedDomOverride) {
        warnings.push({ code: 'dom-visible-override', message: 'Used rendered DOM text over stale message data.' });
    }
    if (!formattedText) {
        errors.push({ code: 'empty-igs-text', message: 'No readable Immersive Galgame System text could be extracted.' });
    }

    return {
        raw: originalRaw,
        markerLayoutSource,
        htmlCards,
        chats,
        hasExcludedTextBlocks: Boolean(hasExcludedBlocks),
        cleanedRaw,
        visibleText: safeVisibleText,
        tagText: strictPayload.tagText,
        textSource: formattedText,
        formattedText,
        formattedRaw: buildFormattedReaderSource(formattedText, strictPayload.imageSource),
        imageSource: strictPayload.imageSource,
        imageSlots,
        textSegments,
        segmentImageSlots,
        sceneDirectives,
        sourceKind,
        expectedTags: strictPayload.expectedTags,
        formatSourceKind,
        virtualRegexChanged: bodyFormat.virtualRegexChanged,
        virtualRegexError: bodyFormat.virtualRegexError,
        usedFallback,
        usedDomOverride,
        warnings,
        errors,
    };
}

function resolveVisibleText(message, fallbackVisibleText) {
    const explicit = normalizeWhitespace(fallbackVisibleText);
    if (explicit) return explicit;
    if (!message || typeof message !== 'object') return '';

    const fromMessage = normalizeWhitespace(message.visibleText);
    if (fromMessage) return fromMessage;

    const element = message.element || message.mesElement || message.domElement || message.node || null;
    return getVisibleMessageTextFromElement(element);
}

function buildFilteredTextSource(raw, filter, fallbackText) {
    const cfg = normalizeSourceFilter(filter);
    const source = String(raw || '');
    const includeTags = parseTagList(cfg.textIncludeTags);
    const hasIncludedTags = cfg.enabled && includeTags.length && hasTagBlocks(source, includeTags);

    if (cfg.enabled && includeTags.length && !hasIncludedTags) {
        return {
            textSource: '',
            sourceKind: 'tag-not-found',
            expectedTags: includeTags.join(', '),
        };
    }

    const taggedText = buildTagFilteredTextSource(source, cfg);
    let textSource = taggedText;
    let sourceKind = textSource ? (cfg.enabled ? 'tagged-content' : 'raw') : '';

    if (!textSource && hasIncludedTags) {
        return {
            textSource: '',
            sourceKind: 'tagged-empty',
            expectedTags: includeTags.join(', '),
        };
    }

    if (!textSource && (!cfg.enabled || !includeTags.length) && /<now_plot\b/i.test(source)) {
        const nowPlotMatch = source.match(/<now_plot\b[^>]*>([\s\S]*?)<\/now_plot>/i);
        if (nowPlotMatch && nowPlotMatch[1]) {
            textSource = removeTagBlocks(
                cfg.stripHtmlComments ? stripHtmlComments(nowPlotMatch[1]) : nowPlotMatch[1],
                cfg.textExcludeTags,
            ).trim();
            sourceKind = textSource ? 'tagged-now-plot' : '';
        }
    }

    if (!textSource && cfg.allowUntaggedFallback && (!cfg.enabled || !includeTags.length)) {
        textSource = String(fallbackText || '').trim() || cleanNarrativeSource(source).trim();
        sourceKind = textSource ? 'untagged-clean-text' : '';
    }

    return {
        textSource: String(textSource || '').trim(),
        sourceKind: sourceKind || 'empty',
        expectedTags: includeTags.join(', '),
    };
}

function buildTagFilteredTextSource(raw, filter) {
    const cfg = normalizeSourceFilter(filter);
    let source = String(raw || '');
    if (!cfg.enabled) return source;
    if (cfg.stripHtmlComments) source = stripHtmlComments(source);
    // Remove excluded ancestors before extracting included descendants.
    source = removeTagBlocks(source, cfg.textExcludeTags);
    const includeTags = parseTagList(cfg.textIncludeTags);
    if (includeTags.length) {
        source = extractTagBlocks(source, includeTags).join('\n\n');
        if (!source) return '';
    }
    return source.trim();
}

export function parseTagList(text) {
    return String(text || '')
        .split(/[\n,，]+/)
        .map((tag) => tag.trim().replace(/^<+/, '').replace(/^\/+/, '').replace(/>+$/, '').replace(/\/+$/, '').trim())
        .filter(Boolean);
}

function normalizeTagText(value) {
    if (Array.isArray(value)) {
        return value.map((item) => String(item || '').trim()).filter(Boolean).join('\n');
    }
    if (value == null) return '';
    return String(value);
}

function stripHtmlComments(raw) {
    return String(raw || '').replace(/<!--[\s\S]*?-->/g, '');
}

function extractTagBlocks(raw, tags, keepWrapper = false) {
    const source = String(raw || '');
    const parts = [];
    for (const tag of parseTagList(tags)) {
        const regex = new RegExp(`<${escapeRegExp(tag)}(?=[\\s/>])[^>]*>([\\s\\S]*?)<\\/${escapeRegExp(tag)}>`, 'gi');
        let match = null;
        while ((match = regex.exec(source)) !== null) {
            parts.push(keepWrapper ? (match[0] || '') : (match[1] || ''));
        }
    }
    return parts;
}

function removeTagBlocks(raw, tags) {
    let output = String(raw || '');
    for (const tag of parseTagList(tags)) {
        const regex = new RegExp(`<${escapeRegExp(tag)}(?=[\\s/>])[^>]*>[\\s\\S]*?<\\/${escapeRegExp(tag)}>`, 'gi');
        output = output.replace(regex, '');
    }
    return output;
}

function hasTagBlocks(raw, tags) {
    const source = String(raw || '');
    return parseTagList(tags).some((tag) => {
        const regex = new RegExp(`<${escapeRegExp(tag)}(?=[\\s/>])[^>]*>[\\s\\S]*?<\\/${escapeRegExp(tag)}>`, 'i');
        return regex.test(source);
    });
}

function stripReaderFormattingControls(text) {
    // Preserve U+200D: emoji sequences use the zero-width joiner to display as one glyph.
    return String(text || '').replace(/[\u200B-\u200C\u2060-\u2064]/g, '');
}

function normalizeWhitespace(text) {
    return String(text || '')
        .replace(/\u00a0/g, ' ')
        .replace(/\r\n?/g, '\n')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function firstNonEmpty(...values) {
    for (const value of values) {
        const text = normalizeWhitespace(value);
        if (text) return text;
    }
    return '';
}

function compactForCompare(text) {
    return String(text || '')
        .replace(/\x00IMG\x00/g, '')
        .replace(/\s+/g, '')
        .trim();
}

// 判断 DOM 可见文本相对数据层纯文本是否只是"词级"差异（关键词过滤插件改词）。
// 返回 true 才允许用 DOM 覆盖。两者长度量级接近且高度相似才认定为同一段被改词的正文，
// 避免把"不同消息 / 被截断的 DOM / 宿主 UI 噪声"误判成改后正文。
function localizedTextDiffers(dataText, domText) {
    const dataCompact = compactForCompare(dataText);
    const domCompact = compactForCompare(domText);
    if (!domCompact || domCompact === dataCompact) return false;
    if (!dataCompact) return false;

    const longer = Math.max(dataCompact.length, domCompact.length);
    const shorter = Math.min(dataCompact.length, domCompact.length);
    // 长度差超过 40% 视为结构性差异（截断/不同消息），不覆盖。
    if (shorter / longer < 0.6) return false;

    const distance = boundedLevenshtein(dataCompact, domCompact, Math.ceil(longer * 0.5));
    if (distance < 0) return false;
    // 改动字符占比超过 50% 视为内容不同，不覆盖。
    return distance / longer <= 0.5;
}

function boundedLevenshtein(a, b, maxDistance) {
    const lenA = a.length;
    const lenB = b.length;
    if (Math.abs(lenA - lenB) > maxDistance) return -1;
    let prev = new Array(lenB + 1);
    let curr = new Array(lenB + 1);
    for (let j = 0; j <= lenB; j++) prev[j] = j;
    for (let i = 1; i <= lenA; i++) {
        curr[0] = i;
        let rowMin = curr[0];
        const charA = a.charCodeAt(i - 1);
        for (let j = 1; j <= lenB; j++) {
            const cost = charA === b.charCodeAt(j - 1) ? 0 : 1;
            curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
            if (curr[j] < rowMin) rowMin = curr[j];
        }
        if (rowMin > maxDistance) return -1;
        const swap = prev;
        prev = curr;
        curr = swap;
    }
    return prev[lenB];
}

function normalizeReaderSegmentText(text, speaker = '') {
    let normalized = normalizeWhitespace(String(text || '').replace(/\x00IMG\x00/g, ' '));
    const speakerName = normalizeWhitespace(speaker);
    if (!speakerName || !normalized) return normalized;
    const escaped = escapeRegExp(speakerName);
    normalized = normalized.replace(new RegExp(`^${escaped}\\s*[:：]\\s*`), '');
    return normalizeWhitespace(normalized);
}

function remapSceneDirectiveSegments(directives, source, virtualRegex, options = {}) {
    const sourceLines = String(source || '').split('\n');
    const markers = new Map();
    const markerLines = new Map();
    directives.forEach((directive, index) => {
        const lineIndex = Number(directive && directive.lineIndex);
        if (!Number.isFinite(lineIndex) || lineIndex < 0 || lineIndex >= sourceLines.length) return;
        const marker = `\uE000IGS${index}\uE001`;
        markers.set(marker, index);
        if (!markerLines.has(lineIndex)) markerLines.set(lineIndex, []);
        markerLines.get(lineIndex).push(marker);
    });
    if (!markers.size) return directives.map((directive) => ({ ...directive }));

    const markedSource = sourceLines.flatMap((line, index) => [
        ...(markerLines.get(index) || []),
        line,
    ]).join('\n');
    const formatted = applyImmersiveGalgameSystemBodyFormat(markedSource, virtualRegex, options.outfitResolver || null);
    const readerScene = parseSceneText(formatted.formattedRaw || markedSource, { keepSpeakerPrefix: true });
    const readerText = normalizeReaderSegmentText(firstNonEmpty(
        readerScene.text,
        formatted.formattedRaw,
        markedSource,
    ), readerScene.speaker);
    const pagedText = options.sentencePaging || options.dialogueSentencePaging
        ? applySentencePaging(readerText, { narrationOnly: options.narrationOnly === true,
            splitNarration: options.sentencePaging === true, dialogueAndThought: options.dialogueSentencePaging === true })
        : readerText;
    const segments = buildNarrativeSegments(pagedText);
    const mapped = [];
    let visibleIndex = 0;
    for (const segment of segments) {
        const markerIndex = markers.get(String(segment || '').trim());
        if (markerIndex != null) {
            mapped[markerIndex] = visibleIndex;
        } else {
            visibleIndex += 1;
        }
    }
    return directives.map((directive, index) => ({
        ...directive,
        segmentIndex: mapped[index] == null ? directive.segmentIndex : mapped[index],
    }));
}

function escapeRegExp(value) {
    return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isPlainObject(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function stripIgsDirectiveLines(text) {
    return String(text || '').split('\n')
        .filter(line => !IGS_DIRECTIVE_LINE_RE.test(line.trim()))
        .join('\n');
}

// domClobbersDirectiveTags 时的对比基准：从已格式化文本去掉 [igs-scene:] 行，
// 并把 *心理话* 和 [名字]：对白 还原为纯内容，使其与 DOM（宿主隐藏标签后的纯文本）
// 结构对齐——只剩词级差异，让 localizedTextDiffers 正确判断 Veridis 是否改过词。
function buildDomCompareBase(formattedText) {
    return String(formattedText || '').split('\n')
        .filter(line => !IGS_DIRECTIVE_LINE_RE.test(line.trim()))
        .map(line => {
            const s = line.trim();
            const thoughtMatch = s.match(/^\*([\s\S]*)\*$/);
            if (thoughtMatch) return thoughtMatch[1];
            const dialogueMatch = s.match(/^\[[^\]]+\]\s*[:：]\s*([\s\S]*)$/);
            if (dialogueMatch) return dialogueMatch[1];
            return line;
        })
        .join('\n');
}
