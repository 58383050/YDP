// 反例 C 探针：一次广播、两个会话共享同一持久游标，两侧都注册了成功的视图回调。
// 服务端只发布一次；每个会话各处理一帧同一轮事件。期望该轮只交付一次。
import { createSimilaritySession } from '../../../../src/web/waterfall/similarity-session.js';
import { similarityCursorKey } from '../../../../src/web/waterfall/similarity-model.js';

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
const reads = [];
const delivered = [];

const fetchSince = async (artistId, cursor, limit) => {
  reads.push(['since', artistId, cursor, limit]);
  const rows = completed.filter((row) => cursor == null || row.completedSeq > cursor).slice(0, limit);
  return { rounds: rows, nextCompletedSeq: rows.at(-1)?.completedSeq ?? cursor ?? 0 };
};
const fetchRound = async (artistId, roundId) => {
  reads.push(['round', artistId, roundId]);
  return completed.find((row) => row.roundId === roundId) ?? null;
};

function makeSession(name, stats) {
  return createSimilaritySession({
    fetchRound,
    fetchSince,
    storage,
    selectedArtists: () => [1],
    subscribeSelectionChanged: () => {},
    notify: (fact) => {
      stats.notice.push(fact.roundId);
      delivered.push([name, fact.roundId]);
    },
  });
}

const a = { notice: [], views: 0 };
const b = { notice: [], views: 0 };
const sessionA = makeSession('A', a);
const sessionB = makeSession('B', b);
sessionA.subscribeApplied(async () => (a.views++, true));
sessionB.subscribeApplied(async () => (b.views++, true));

// 两个会话都已在游标 0 上跑过一次（各自缓存/读取过共享持久游标）。
await sessionA.flush({ artistId: 1 });
await sessionB.flush({ artistId: 1 });

// 服务端完成第 1 轮，只广播一次；两个会话各收到同一帧。
completed.push({ roundId: 10, completedSeq: 1, status: 'completed', reordered: false });
await sessionA.flush({ artistId: 1, roundId: 10 });
await sessionB.flush({ artistId: 1, roundId: 10 });

const out = {
  version: 'r17',
  frames: [1, 1],
  notice: [a.notice, b.notice],
  views: [a.views, b.views],
  cursor: storage.getItem(similarityCursorKey(1)),
  delivered,
};
console.log('one-broadcast', JSON.stringify(out));

const ok =
  out.delivered.length === 1 &&
  b.notice.length === 0 &&
  b.views === 0 &&
  out.cursor === '1';
console.log(ok ? 'PROBE GREEN' : 'PROBE RED');
process.exit(ok ? 0 : 1);
