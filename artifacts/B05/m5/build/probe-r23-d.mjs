// r23-D 冷启动探针：只驱动生产模块（similarity-session + stream-wiring），范围输入按
// src/web/main.js 的装配序列注入——start() → stream(handlers) → mounted 的 flush → 首连 open
// → 首个面板基线到达。游标 0 已在持久存储，服务端只有断线期间完成的第 1 轮。
// mode=legacy 复刻修复前 main.js 的首屏判定（selectionKnown && …）——红态；
// mode=wired 走修复后 main.js 的判定（首个基线也算「范围首次可判定」）——绿态。
import { createSimilaritySession } from '../../../../src/web/waterfall/similarity-session.js';
import { createStreamHandlers } from '../../../../src/web/shell/stream-wiring.js';

const mode = process.argv[2] ?? 'legacy';
const saved = new Map([['similarity_cursor_1', '0']]);
const reads = [];
const notice = [];
let selection = [];
let selectionKnown = false;
let subscriber = null;

const session = createSimilaritySession({
  fetchRound: async (artistId, roundId) => ({ artistId, roundId, status: 'completed', completedSeq: 1, reordered: false }),
  fetchSince: async (artistId, after) => {
    reads.push([artistId, after]);
    if (after == null) return { rounds: [], nextCompletedSeq: 1 };
    return after < 1 ? { rounds: [{ roundId: 11, artistId, completedSeq: 1 }], nextCompletedSeq: 1 } : { rounds: [], nextCompletedSeq: 1 };
  },
  storage: { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) },
  selectedArtists: () => selection,
  subscribeSelectionChanged: (cb) => { subscriber = cb; },
  notify: (fact) => notice.push(fact.completedSeq),
});

session.subscribeApplied(() => true);
session.start();
const handlers = createStreamHandlers({ session, refresh: () => {}, bumpReviewRevision: () => {}, bumpCrawlRevision: () => {} });
await session.flush();      // WaterfallPage.mounted()
await handlers.open();      // 首连 open，早于面板基线

const next = [1];           // 首个面板基线：画师 1 已勾选
const changed = mode === 'legacy'
  ? selectionKnown && (next.length !== selection.length || next.some((id, i) => id !== selection[i]))
  : !selectionKnown || next.length !== selection.length || next.some((id, i) => id !== selection[i]);
selection = next;
selectionKnown = true;
if (changed) await subscriber?.();

const cursor = saved.get('similarity_cursor_1');
const out = { mode, changed, reads, notice, cursor, stillUnread: cursor !== '1' ? [1] : [] };
console.log(JSON.stringify(out));
console.log(out.notice.length === 1 && out.cursor === '1' && out.stillUnread.length === 0 ? 'GREEN' : 'RED');
session.stop();
