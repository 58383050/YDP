// r21-D 探针（自写，最小）：已有游标 0 + 断线期间完成一轮 + 重连后无任何新完成事件
// → 重连（浏览器 open）或回页（页面挂载）至少发起一次补取，该轮被交付（通知一次、游标推进）。
import { readFileSync } from 'node:fs';
import { createSimilaritySession } from '../../../../src/web/waterfall/similarity-session.js';
import { createStreamHandlers } from '../../../../src/web/shell/stream-wiring.js';

function bench() {
  const store = new Map([['similarity_cursor_1', '0']]);
  const reads = [];
  const notices = [];
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => ({ roundId, artistId, status: 'completed', completedSeq: 1, reordered: false }),
    fetchSince: async (artistId, after) => {
      reads.push([artistId, after]);
      return { rounds: [{ roundId: 11, artistId, completedSeq: 1 }], nextCompletedSeq: 1 };
    },
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => {},
    notify: (fact) => notices.push(fact),
  });
  session.subscribeApplied(() => true);
  session.start();
  const handlers = createStreamHandlers({ session, refresh() {}, bumpReviewRevision() {}, bumpCrawlRevision() {} });
  return { session, handlers, reads, notices, cursor: () => store.get('similarity_cursor_1') };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
const report = {};

// ① 重连：派发浏览器 open（真实 EventSource 重连即触发此事件）。
const a = bench();
if (typeof a.handlers.open === 'function') a.handlers.open();
await settle();
report.reconnect = { open: typeof a.handlers.open, reads: a.reads.length, notice: a.notices.length, cursor: a.cursor() };

// ② 回页：页面挂载的唯一动作＝调 session.flush()（§2.6 登记的同一补取入口）。
const b = bench();
const pageSource = readFileSync(new URL('../../../../src/web/waterfall/WaterfallPage.vue', import.meta.url), 'utf8');
const mounted = pageSource.slice(pageSource.indexOf('mounted()'), pageSource.indexOf('beforeDestroy()'));
const mountFlushes = /\$similarity\??\.flush\(/.test(mounted);
if (typeof b.session.flush === 'function' && mountFlushes) b.session.flush();
await settle();
report.mount = {
  flush: typeof b.session.flush,
  mountedCallsFlush: mountFlushes,
  reads: b.reads.length,
  notice: b.notices.length,
  cursor: b.cursor(),
};

console.log(JSON.stringify(report));
const delivered = (r) => r.reads > 0 && r.notice === 1 && r.cursor === '1';
console.log(delivered(report.reconnect) && delivered(report.mount) ? 'GREEN' : 'RED');
