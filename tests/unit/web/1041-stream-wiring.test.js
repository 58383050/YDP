// B05 M5 整改 r7b（一审 r7 §3 N-01a）：SSE 四类事件的处理器装配必须可脱离浏览器实例测试。
// 本文件钉「事件名 → 依赖调用」这一段分发本身；订阅调用与 EventSource 单实例见 panel-stream.test.js。
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';

function deps() {
  const calls = { refresh: 0, review: 0, reviewSources: [], crawl: 0, downloads: [], covers: [], events: [] };
  const handlers = createStreamHandlers({
    session: {
      handleWaterfallEvent: (detail) => {
        calls.events.push(detail);
      },
    },
    refresh: () => {
      calls.refresh += 1;
    },
    bumpReviewRevision: (source) => {
      calls.review += 1;
      calls.reviewSources.push(source);
    },
    bumpCrawlRevision: () => {
      calls.crawl += 1;
    },
    bumpNotificationsRevision() {},
    onDownload: (detail) => {
      calls.downloads.push(detail);
    },
    onCover: (detail) => {
      calls.covers.push(detail);
    },
  });
  return { calls, handlers };
}

test('1041 waterfall-changed 事件体解析后恰好一次交给会话（kind/roundId 对得上）', () => {
  const { calls, handlers } = deps();
  handlers['waterfall-changed']({ data: '{"kind":"similarity-complete","artistId":1,"roundId":9}' });
  assert.equal(calls.events.length, 1, 'handleWaterfallEvent 恰被调用一次');
  assert.equal(calls.events[0].kind, 'similarity-complete');
  assert.equal(calls.events[0].artistId, 1);
  assert.equal(calls.events[0].roundId, 9);
  assert.equal(calls.refresh + calls.review + calls.crawl, 0, '不误触其他依赖');
});

test('1041 panel/review/crawl/download/cover-ready 五类事件各自恰好一次触发对应依赖', () => {
  const { calls, handlers } = deps();
  handlers['panel-changed']();
  assert.equal(calls.refresh, 1, 'panel-changed → refresh 恰一次');
  handlers['review-changed']({ data: '{"kind":"review","source":"background"}' });
  assert.equal(calls.review, 1, 'review-changed → bumpReviewRevision 恰一次');
  assert.deepEqual(calls.reviewSources, ['background'], '生产事件来源原样传到订阅方');
  handlers['crawl-changed']();
  assert.equal(calls.crawl, 1, 'crawl-changed → bumpCrawlRevision 恰一次');
  handlers['download-changed']({ data: '{"kind":"task","taskId":9,"status":"completed"}' });
  assert.deepEqual(calls.downloads, [{ kind: 'task', taskId: 9, status: 'completed' }], 'download-changed 透传事实载荷');
  handlers['cover-ready']({ data: '{"workId":9,"pageKey":"p0"}' });
  assert.deepEqual(calls.covers, [{ kind: 'ready', workId: 9, pageKey: 'p0' }], 'cover-ready 透传事实载荷');
  assert.equal(calls.events.length, 0, '不误触会话');
});

test('1041 返回对象＝八类已知事件名＋重连 open，未知事件名不在其中', () => {
  const { handlers } = deps();
  // B08 M2：增 identity-changed、notifications-changed 两类（通知重取触发器）。
  assert.deepEqual(Object.keys(handlers).sort(), ['cover-ready', 'crawl-changed', 'download-changed', 'identity-changed', 'notifications-changed', 'open', 'panel-changed', 'review-changed', 'waterfall-changed']);
  assert.equal(handlers['unknown-changed'], undefined, '未知事件名不提供处理器');
});

test('684 SSE 重连（open）同时调 flush、下载重连与封面重连', () => {
  const flushed = [];
  const downloads = [];
  const covers = [];
  const handlers = createStreamHandlers({
    session: { handleWaterfallEvent: () => {}, flush: () => flushed.push('flush') },
    refresh: () => {},
    bumpReviewRevision: () => {},
    bumpCrawlRevision: () => {},
    bumpNotificationsRevision() {},
    onDownload: (d) => downloads.push(d),
    onCover: (d) => covers.push(d),
  });
  handlers.open();
  assert.deepEqual(flushed, ['flush'], '重连恰转发一次 flush');
  assert.deepEqual(downloads, [{ kind: 'reconnect' }]);
  assert.deepEqual(covers, [{ kind: 'reconnect' }]);
});
