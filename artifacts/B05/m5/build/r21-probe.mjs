// 反例 A 的行为探针：同画师两轮、游标 0、正确的两条完成事件，
// 只改变视图应用回调的成功时点，观察交付与游标。输出供报告引用，不作判据。
import { pathToFileURL } from 'node:url';

const version = process.argv[2];
const strategy = process.argv[3];
const root = version === 'r16' ? 'D:/tmp/b05m5-r16-20261121' : process.cwd();
const { createSimilaritySession } = await import(
  pathToFileURL(`${root}/src/web/waterfall/similarity-session.js`)
);

function fakeServer() {
  const rows = [];
  let seq = 0;
  return {
    complete(artistId, roundId) {
      seq += 1;
      rows.push({ artistId, roundId, status: 'completed', completedSeq: seq, reordered: false });
    },
    fetchRound: async (artistId, roundId) =>
      rows.find((row) => row.artistId === artistId && row.roundId === roundId),
    fetchSince: async (artistId, afterCompletedSeq = null, limit = 20) => {
      if (afterCompletedSeq == null) return { rounds: [], nextCompletedSeq: null };
      const rounds = rows
        .filter((row) => row.artistId === artistId && row.completedSeq > afterCompletedSeq)
        .sort((left, right) => left.completedSeq - right.completedSeq)
        .slice(0, limit);
      return {
        rounds,
        nextCompletedSeq: rounds.length ? rounds[rounds.length - 1].completedSeq : afterCompletedSeq,
      };
    },
  };
}

const server = fakeServer();
server.complete(7, 1); // seq 1
server.complete(7, 2); // seq 2
const values = new Map([['similarity_cursor_7', '0']]);
const notified = [];
const state = { applies: 0, order: [] };
const succeedAt = strategy === 'third-succeeds' ? 3 : strategy === 'second-succeeds' ? 2 : Infinity;

const session = createSimilaritySession({
  fetchRound: server.fetchRound,
  fetchSince: server.fetchSince,
  storage: {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
      state.order.push(['write', value]);
    },
  },
  selectedArtists: () => [7],
  subscribeSelectionChanged: () => () => {},
  notify: (detail) => {
    notified.push([detail.artistId, detail.completedSeq]);
    state.order.push(['notify', detail.completedSeq]);
  },
});
session.subscribeApplied(() => {
  state.applies += 1;
  state.order.push(['apply', state.applies]);
  return state.applies >= succeedAt;
});
session.start();

await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });
const afterFirst = { applies: state.applies, notified: [...notified], cursor: values.get('similarity_cursor_7') };
await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 2 });
const afterSecond = { applies: state.applies, notified: [...notified], cursor: values.get('similarity_cursor_7') };
session.stop();

console.log(
  JSON.stringify({ version, strategy, afterFirst, afterSecond, order: state.order }),
);
