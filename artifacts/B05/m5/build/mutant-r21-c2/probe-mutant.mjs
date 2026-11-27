// 变异体探针：只把新加的「已 ≤ 持久游标即跳过」闸门改为恒假，其余与生产实现逐字相同。
// 若反例 C 复现（第二会话再通知、再应用），即证明该闸门是反例 C 的唯一去处。
import { createSimilaritySession } from '../mutant-r21-c2/similarity-session.js';
import { similarityCursorKey } from '../../../../../src/web/waterfall/similarity-model.js';

function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

const storage = makeStorage();
storage.setItem(similarityCursorKey(1), '0');
const completed = [];
const delivered = [];
const stats = { A: { notice: [], views: 0 }, B: { notice: [], views: 0 } };

const fetchSince = async (artistId, cursor, limit) => {
  const rows = completed.filter((row) => cursor == null || row.completedSeq > cursor).slice(0, limit);
  return { rounds: rows, nextCompletedSeq: rows.at(-1)?.completedSeq ?? cursor ?? 0 };
};
const fetchRound = async (artistId, roundId) => completed.find((row) => row.roundId === roundId) ?? null;

function open(name) {
  const session = createSimilaritySession({
    fetchRound,
    fetchSince,
    storage,
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => {},
    notify: (fact) => {
      stats[name].notice.push(fact.roundId);
      delivered.push([name, fact.roundId]);
    },
  });
  session.subscribeApplied(async () => (stats[name].views += 1, true));
  return session;
}

const a = open('A');
const b = open('B');
await a.flush({ artistId: 1 });
await b.flush({ artistId: 1 });
completed.push({ roundId: 10, completedSeq: 1, status: 'completed', reordered: false });
await a.flush({ artistId: 1, roundId: 10 });
await b.flush({ artistId: 1, roundId: 10 });

const out = { notice: [stats.A.notice, stats.B.notice], views: [stats.A.views, stats.B.views], delivered };
console.log('mutant', JSON.stringify(out));
const ok = delivered.length === 1 && stats.B.notice.length === 0;
console.log(ok ? 'MUTANT STILL GREEN (bad)' : 'MUTANT RED — 反例 C 复现');
process.exit(ok ? 1 : 0);
