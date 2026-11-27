import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../../../../src/server/db.js';
import { createSimilarityRepository } from '../../../../src/server/similarity/repository.js';
import { createSimilaritySession } from '../../../../src/web/waterfall/similarity-session.js';

const db = new DatabaseSync(':memory:');
migrate(db);
db.exec('INSERT INTO artist (id) VALUES (1)');
const repo = createSimilarityRepository(db);
const map = new Map();
let writes = 0;
const notified = [];
const reads = [];
let releaseBaseline = null;
let hold = true;
let trigger = null;

const session = createSimilaritySession({
  storage: { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { writes += 1; map.set(k, v); } },
  selectedArtists: () => [1],
  subscribeSelectionChanged: (cb) => { trigger = cb; },
  fetchSince: async (artistId, cursor, limit) => {
    reads.push([artistId, cursor, limit]);
    if (cursor == null && limit === 1) {
      // production: the server samples nextCompletedSeq when it *processes* the request,
      // which here is at release time (after the round completed).
      if (hold) await new Promise((resolve) => { releaseBaseline = resolve; });
      return repo.listCompletedRoundsAfter(artistId, { afterCompletedSeq: null, limit });
    }
    return repo.listCompletedRoundsAfter(artistId, { afterCompletedSeq: cursor, limit });
  },
  fetchRound: async (artistId, roundId) => repo.getRoundById({ artistId, roundId }),
  notify: (f) => notified.push([f.roundId, f.completedSeq]),
});
session.subscribeApplied(() => true);

session.start();
await session.flush();          // mount: no cursor -> return
const installing = trigger();  // selection change -> baseline GET in flight (server not processed)

const { roundId } = repo.startRound({ artistId: 1, cards: [] });
repo.completeRound({ roundId, build: () => [], decide: () => false });
await session.handleWaterfallEvent({ kind: 'similarity-complete', artistId: 1, roundId });
await session.flush();
console.log('event-while-baseline-pending', JSON.stringify({ reads, notified, cursor: map.get('similarity_cursor_1') ?? null, writes }));

hold = false; releaseBaseline();  // server now processes: samples max = 1
await installing;
await session.flush();
console.log('after-baseline-sample-1', JSON.stringify({ reads, notified, cursor: map.get('similarity_cursor_1') ?? null, writes, unread: repo.listCompletedRoundsAfter(1, { afterCompletedSeq: map.get('similarity_cursor_1') == null ? null : Number(map.get('similarity_cursor_1')) }).rounds.map((r) => r.completedSeq) }));
session.stop();
db.close();
