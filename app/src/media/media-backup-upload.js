import { mediaRequest, utf8Base64 } from './tavern-media-http.js';

export const LARGE_BACKUP_BYTES = 1024 * 1024;
const plainHosts = new WeakSet();

// 压缩的是酒馆上传接口的 JSON 请求体。服务端解压后仍收到原有的文件名和 Base64 文本。
// 每次消费 3 的整数倍字节，仅最后一块可能带填充，避免同时驻留整份二进制字符串和 Base64 文本。
async function gzipBody(host, name, bytes) {
    const encoder = new TextEncoder();
    const chunkSize = 3 * 8192;
    let offset = 0;
    const source = new host.ReadableStream({
        start(controller) {
            controller.enqueue(encoder.encode(`{"name":${JSON.stringify(name)},"data":"`));
        },
        pull(controller) {
            if (offset < bytes.length) {
                const chunk = bytes.subarray(offset, offset + chunkSize);
                offset += chunk.length;
                controller.enqueue(encoder.encode(host.btoa(String.fromCharCode(...chunk))));
            } else {
                controller.enqueue(encoder.encode('"}'));
                controller.close();
            }
        },
    });
    return new host.Response(source.pipeThrough(new host.CompressionStream('gzip'))).blob();
}

export async function uploadMediaBackup(host, headers, name, text, stopped) {
    const url = '/api/files/upload';
    if (text.length * 3 >= LARGE_BACKUP_BYTES && !plainHosts.has(host)
        && host.CompressionStream && host.ReadableStream && host.Response && host.btoa) {
        const bytes = new TextEncoder().encode(text);
        // 压缩初始化或流处理失败时还没有发请求，可以安全使用普通上传。
        const body = bytes.length >= LARGE_BACKUP_BYTES ? await gzipBody(host, name, bytes).catch(() => null) : null;
        if (body && body.size < 4 * Math.ceil(bytes.length / 3)) {
            if (stopped()) throw new Error('media-stopped');
            const response = await mediaRequest(host, url, {
                method: 'POST', headers: { ...headers, 'Content-Encoding': 'gzip' },
                body, fileReceipt: { name, bytes },
            });
            // 只有明确拒绝编码才回退。响应丢失由原来的回读确认处理，不能直接重发。
            if (response.status !== 415) return response;
            plainHosts.add(host);
        }
    }
    if (stopped()) throw new Error('media-stopped');
    const body = JSON.stringify({ name, data: utf8Base64(text, host) });
    return mediaRequest(host, url, { method: 'POST', headers, body });
}
