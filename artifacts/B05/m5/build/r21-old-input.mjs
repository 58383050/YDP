import { pathToFileURL } from 'node:url';
const version = process.argv[2] ?? 'r16';
const root = version === 'r16' ? 'D:/tmp/b05m5-r16-20261121' : process.cwd();
const { createSimilaritySession } = await import(pathToFileURL(`${root}/src/web/waterfall/similarity-session.js`));
const rows = [];
let seq = 0;
const complete = (a, r) => { seq += 1; rows.push({ artistId: a, roundId: r, status: 'completed', completedSeq: seq, reordered: false }); };
const fetchRound = async (a, r) => rows.find((row) => row.artistId === a && row.roundId === r);
const fetchSince = async (a, after = null, limit = 20) => {
  if (after == null) return { rounds: [], nextCompletedSeq: null };
  const rounds = rows.filter((row) => row.artistId === a && row.completedSeq > after).sort((l, r) => l.completedSeq - r.completedSeq).slice(0, limit);
  return { rounds, nextCompletedSeq: rounds.length ? rounds[rounds.length - 1].completedSeq : after };
};
complete(7, 1);
const values = new Map([['similarity_cursor_7', '0']]);
const notified = [];
let applies = 0;
const s = createSimilaritySession({
  fetchRound, fetchSince,
  storage: { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) },
  selectedArtists: () => [7],
  subscribeSelectionChanged: () => () => {},
  notify: (d) => notified.push(d.roundId),
});
s.subscribeApplied(() => { applies += 1; return false; });
s.start();
await s.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 1 });
complete(7, 2);
await s.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 7, roundId: 2 });
console.log('SAME_INPUT', JSON.stringify({ version, applies, notified, cursor: values.get('similarity_cursor_7') }));
s.stop();