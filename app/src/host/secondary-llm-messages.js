// 双字段调用保持历史形状；显式消息不压平、不修改调用方快照。
const roles = new Set(['system', 'user', 'assistant']);

function invalid() {
    const error = new Error('副 LLM 有序消息无效或与旧请求字段冲突');
    error.reason = 'invalid-llm-messages';
    throw error;
}

const IMAGE_DATA_URL_RE = /^data:image\/[a-z0-9+.-]+;base64,[A-Za-z0-9+/=\s]+$/i;

function attachImages(messages, images) {
    if (!Array.isArray(images) || !images.length) return messages;
    const valid = images.map((url) => String(url || '').trim()).filter((url) => IMAGE_DATA_URL_RE.test(url));
    if (!valid.length) return messages;
    const next = messages.map((msg) => ({ ...msg }));
    let idx = -1;
    for (let i = next.length - 1; i >= 0; i -= 1) {
        if (next[i].role === 'user') { idx = i; break; }
    }
    if (idx < 0) {
        next.push({ role: 'user', content: valid.map((url) => ({ type: 'image_url', image_url: { url } })) });
        return next;
    }
    const baseText = typeof next[idx].content === 'string' ? next[idx].content : '';
    next[idx] = {
        role: 'user',
        content: [
            ...(baseText ? [{ type: 'text', text: baseText }] : []),
            ...valid.map((url) => ({ type: 'image_url', image_url: { url } })),
        ],
    };
    return next;
}

export function secondaryLlmMessages(request, settings = {}) {
    if (!request || typeof request !== 'object' || Array.isArray(request)) invalid();
    const head = String(settings.jailbreakHead || '').trim();
    const tail = String(settings.jailbreakTail || '').trim();
    const images = Array.isArray(request.images) ? request.images : [];
    if (!Object.hasOwn(request, 'messages')) {
        const { system, user } = request;
        return attachImages([
            { role: 'system', content: head ? `${head}\n\n${system}` : system },
            { role: 'user', content: tail ? `${user}\n\n${tail}` : user },
        ], images);
    }
    if (Object.hasOwn(request, 'system') || Object.hasOwn(request, 'user')
        || !Array.isArray(request.messages) || !request.messages.length) invalid();
    const messages = request.messages.map((message) => {
        if (!message || typeof message !== 'object' || Array.isArray(message)
            || !roles.has(message.role) || typeof message.content !== 'string'
            || Object.keys(message).some((key) => !['role', 'content'].includes(key))) invalid();
        return { role: message.role, content: message.content };
    });
    // 用户显式配置的附加词独立成消息，原预设各块正文和相对顺序不变。
    if (head) messages.unshift({ role: 'system', content: head });
    if (tail) messages.push({ role: 'user', content: tail });
    return attachImages(messages, images);
}
