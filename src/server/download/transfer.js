// 正式原图取件（716/R2）：经服务端唯一出网点取原始字节，不做任何格式转换；流式与缓冲统一上报字节进度。
import { httpGet, httpStream } from '../platform/http-get.js';
import { downloadSourceOf } from './source-of.js';
import { markUnreadable } from './unreadable.js';
import { isLineFault } from '../platform/network-health.js';

// [选择] 1066 大文件流式路径总超时 10 分钟：30 秒统一总超时会让大文件每次重试都失败；
// 不设上限则挂死。替代方案＝按 Content-Length 动态推算，站点不保证该头，故不采用。
const STREAM_TIMEOUT_MS = 10 * 60 * 1000;
const STREAM_IDLE_TIMEOUT_MS = 30000;

// 取件错误 → 既有 outcome 分类的唯一权威：传输换口与实例验收共用，不各写一套。
export function outcomeOfDownloadError(err) {
  const text = String(err?.code ?? err?.message ?? '');
  if (text === 'download_timeout') return 'timeout';
  if (text === 'download_idle_timeout') return 'timeout';
  if (text === 'download_connection') return 'connection';
  if (text === 'download_read_failed') return 'read_failed';
  if (text === 'download_size_mismatch') return 'size_mismatch';
  const match = /^download_http_(\d{3}|timeout|connection|read_failed)$/.exec(text);
  if (!match) return 'error';
  return /^\d+$/.test(match[1]) ? `http_${match[1]}` : match[1];
}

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
  pool = null,
  accountUidOf = () => null,
  runSite,
} = {}) {
  // 429 只登记冷却不换口，403/404 等非线路故障不换口。流式临时文件在换口前丢弃。

  function checkResponse(res) {
    if (res.ok && res.status >= 200 && res.status < 300) return;
    const error = new Error(`download_http_${res.errorKind || res.status || 'failed'}`);
    if (res.headers?.retryAfter) error.retryAfter = res.headers.retryAfter;
    if (res.retryAfterMs) error.retryAfterMs = res.retryAfterMs;
    throw error;
  }

  function onSite(source, request) {
    return runSite(source, async route => {
      try {
        return await request(route);
      } catch (error) {
        if (outcomeOfDownloadError(error) !== 'http_429') throw error;
        return { ok: false, status: 429, headers: { retryAfter: error.retryAfter } };
      }
    }, 'original');
  }

  async function transferOnce(task, send, signal = null) {
    const headers = headersOf?.(task);
    let received = 0;
    let declared = null;
    if (task.stream) {
      let sink;
      let complete = false;
      try {
        const res = await send(egress => {
          sink = openSink(task);
          return getStream(task.url, {
            timeoutMs: streamTimeoutMs,
            idleTimeoutMs: streamIdleTimeoutMs,
            headers,
            egress,
            signal,
            onChunk: (chunk, total) => {
              received += chunk.length;
              onProgress?.(task.id, received, total);
              return sink.write(chunk);
            },
          });
        });
        checkResponse(res);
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
        if (!sink) throw err;
        if (signal?.aborted) {
          await sink.discard();
          throw err;
        }
        if (markUnreadable(err, { tempPath: sink.tempPath }, { complete })) throw err;
        await sink.discard();
        throw err;
      }
    }
    const res = await send(egress => get(task.url, {
      binary: true,
      readErrorBody: false,
      timeoutMs,
      headers,
      egress,
      onChunk: (chunk, total) => {
        received += chunk.length;
        declared = total;
        onProgress?.(task.id, received, total);
      },
    }));
    checkResponse(res);
    // complete＝响应声明了长度且已收齐（798：解码失败只有在字节被证明完整时才可交人工判断）。
    return { bytes: Buffer.from(res.body), complete: declared != null && declared === received };
  }

  return async (task, { gatePort = null, signal = null } = {}) => {
    if (pool == null) return transferOnce(task, request => request(null), signal);
    let accountUid = accountUidOf(task);
    if (accountUid === undefined) {
      const source = task.source ?? downloadSourceOf(task.url);
      return source && runSite
        ? transferOnce(task, request => onSite(source.toUpperCase(), request), signal)
        : transferOnce(task, request => request(null), signal);
    }
    const tried = [];
    let onlyPort = null;
    for (;;) {
      const options = onlyPort != null ? { onlyPort } : {};
      if (tried.length === 0 && gatePort != null) options.gatePort = gatePort;
      const handle = pool.acquire({
        kind: 'image', category: 'original', tier: 'download', accountUid, batch: true, batchCount: 0,
      }, options);
      handle.wait.catch(() => {});
      if (handle.hasEligible === false) {
        handle.cancel?.();
        // F-04 r9：带原口闸门的等待者此刻只是「所有口暂时冷却」，不是无口可用；原口必须随错误
        // 交回执行器，下一次尝试才按池登记的剩余冷却排期，不得退化成无原口约束的普通授槽。
        throw Object.assign(new Error('download_no_eligible_port'), {
          code: 'download_no_eligible_port',
          ...(options.gatePort != null ? { retryPort: options.gatePort } : {}),
        });
      }
      let grant;
      try {
        grant = await handle.wait;
      } catch {
        throw Object.assign(new Error('download_no_eligible_port'), { code: 'download_no_eligible_port' });
      }
      tried.push(grant.port);
      accountUid ??= grant.accountUid;
      let failure = null;
      try {
        const result = await transferOnce(task, request => request({
          kind: 'port', port: grant.port, source: 'P', recorder: grant.recorder,
          signal,
        }));
        grant.release({ ok: true });
        return result;
      } catch (err) {
        failure = err;
      }
      const outcome = outcomeOfDownloadError(failure);
      const verdict = grant.release({ ok: false, outcome, retryAfter: failure?.retryAfter });
      if (verdict.outcome === 'http_429') {
        // GM-196：执行器按池登记的剩余冷却期限排下一次尝试，不得以固定 3 秒换口重发。
        if (verdict.retryAfterMs) failure.retryAfterMs = verdict.retryAfterMs;
        failure.retryPort = grant.port;
        throw failure;
      }
      if (!isLineFault(verdict.outcome)) throw failure;
      const sw = pool.switchPort({ port: grant.port, outcome, tried, accountUid });
      if (!sw.allowed || sw.next == null) throw failure;
      onlyPort = sw.next;
    }
  };
}
