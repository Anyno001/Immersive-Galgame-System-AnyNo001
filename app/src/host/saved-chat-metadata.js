// 从酒馆服务器读回当前聊天文件里的 chat_metadata：saveMetadata 出错不一定报错，只有读回才能确认存下来了。
// 返回对象；读不到（接口不通、群聊以外的未知形态）返回 null，调用方按“无法确认”处理。
export async function readSavedChatMetadata(context, fetchImpl) {
    try {
        if (!context || typeof fetchImpl !== 'function' || typeof context.getRequestHeaders !== 'function') return null;
        const id = typeof context.getCurrentChatId === 'function' ? context.getCurrentChatId() : context.chatId;
        if (!id) return null;
        let route, body;
        if (context.groupId) { route = '/api/chats/group/get'; body = { id }; }
        else {
            const card = context.characterId != null && Array.isArray(context.characters) ? context.characters[context.characterId] : null;
            if (!card?.avatar) return null;
            route = '/api/chats/get';
            body = { ch_name: card.name, file_name: String(id).replace(/\.jsonl$/, ''), avatar_url: card.avatar };
        }
        const response = await fetchImpl(route, {
            method: 'POST', credentials: 'same-origin', cache: 'no-cache',
            headers: { ...context.getRequestHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        if (!response.ok) return null;
        const data = await response.json();
        const saved = Array.isArray(data) ? data[0]?.chat_metadata : null;
        return saved && typeof saved === 'object' ? saved : null;
    } catch {
        return null;
    }
}
