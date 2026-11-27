// r21 反例 B 最小探针：游标 0、同画师 25 个已完成轮、仅送尾轮事件、视图全部应用成功。
// 期望（判据）：25 轮全部交付、游标到 25、stillUnread 为空。改前应红在 1—20 之后停住。
import { createSimilaritySession } from '../../../../src/web/waterfall/similarity-session.js';

const ALL = Array.from({ length: 25 }, (_, i) => ({ roundId: i + 1, artistId: 1, completedSeq: i + 1 }));
const store = new Map([['similarity_cursor_1', '0']]);
const delivered = [];
const reads = [];

const session = createSimilaritySession({
  fetchRound: async (artistId, roundId) => {
    const row = ALL.find((r) => r.roundId === roundId);
    return row ? { ...row, status: 'completed', reordered: false } : { roundId, artistId, status: 'running' };
  },
  fetchSince: async (artistId, after) => {
    reads.push(['since', artistId, after, 20]);
    const rounds = ALL.filter((r) => r.completedSeq > (after ?? -Infinity)).slice(0, 20);
    const nextCompletedSeq = rounds.length ? rounds[rounds.length - 1].completedSeq : after;
    return { rounds, nextCompletedSeq };
  },
  storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
  selectedArtists: () => [1],
  subscribeSelectionChanged: () => () => {},
  notify: (fact) => delivered.push(fact.roundId),
});
session.subscribeApplied(() => true);
session.start();
// 仅送尾轮（25）一条完成事件；此前事件均未达。
await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId: 25 });

const cursor = store.get('similarity_cursor_1');
const stillUnread = ALL.map((r) => r.roundId).filter((id) => !delivered.includes(id));
console.log(`25-rounds ${JSON.stringify({ delivered, reads, cursor, stillUnread })}`);
const ok = delivered.length === 25 && cursor === '25' && stillUnread.length === 0;
console.log(ok ? 'PROBE GREEN' : 'PROBE RED');
process.exitCode = ok ? 0 : 1;
