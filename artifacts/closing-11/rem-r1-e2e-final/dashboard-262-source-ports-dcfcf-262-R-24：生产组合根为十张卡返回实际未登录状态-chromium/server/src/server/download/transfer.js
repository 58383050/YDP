// 正式原图取件（716/R2）：经服务端唯一出网点取原始字节，不做任何格式转换；流式与缓冲统一上报字节进度。
import { httpGet, httpStream } from '../platform/http-get.js';
import { markUnreadable } from './unreadable.js';

// [选择] 1066 大文件流式路径总超时 10 分钟：30 秒统一总超时会让大文件每次重试都失败；
// 不设上限则挂死。替代方案＝按 Content-Length 动态推算，站点不保证该头，故不采用。
const STREAM_TIMEOUT_MS = 10 * 60 * 1000;
const STREAM_IDLE_TIMEOUT_MS = 30000;

export function createHttpTransfer({
  headersOf,
  get = httpGet,
  getStream = httpStream,
  openSink,
  verifyStreamed,
  onProgress,
  timeoutMs = 30000,
  streamTimeoutMs = STREAM_TIMEOUT_MS,
  streamIdleTimeoutMs = STREAM_IDLE_TIMEOUT_MS,
} = {}) {
  return async (task) => {
    const headers = headersOf?.(task);
    let received = 0;
    let declared = null;
    if (task.stream) {
      const sink = openSink(task);
      let complete = false;
      try {
        const res = await getStream(task.url, {
          timeoutMs: streamTimeoutMs,
          idleTimeoutMs: streamIdleTimeoutMs,
          headers,
          onChunk: (chunk, total) => {
            received += chunk.length;
            onProgress?.(task.id, received, total);
            return sink.write(chunk);
          },
        });
        if (!res.ok || res.status < 200 || res.status >= 300) {
          throw new Error(`download_http_${res.status || res.errorKind || 'failed'}`);
        }
        const meta = await sink.close();
        complete = res.contentLength != null;
        if (verifyStreamed) await verifyStreamed(sink.tempPath);
        return {
          staged: {
            commit: () => sink.commit(meta),
            discard: () => sink.discard(),
          },
        };
      } catch (err) {
        // 798：字节已完整落成临时文件但内容不可读——留住临时文件交执行循环决定去向（待确认或丢弃）。
        if (markUnreadable(err, { tempPath: sink.tempPath }, { complete })) throw err;
        await sink.discard();
        throw err;
      }
    }
    const res = await get(task.url, {
      binary: true,
      timeoutMs,
      headers,
      onChunk: (chunk, total) => {
        received += chunk.length;
        declared = total;
        onProgress?.(task.id, received, total);
      },
    });
    if (!res.ok || res.status < 200 || res.status >= 300) {
      throw new Error(`download_http_${res.status || res.errorKind || 'failed'}`);
    }
    // complete＝响应声明了长度且已收齐（798：解码失败只有在字节被证明完整时才可交人工判断）。
    return { bytes: Buffer.from(res.body), complete: declared != null && declared === received };
  };
}
