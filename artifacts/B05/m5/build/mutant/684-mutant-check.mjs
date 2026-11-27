import test from "node:test";
import assert from "node:assert/strict";
import { createSimilaritySession } from "./similarity-session.js";
function bench({ total, limit, statusOf = () => "completed" }) {
  const rows = Array.from({ length: total }, (_, i) => ({ roundId: i + 1, artistId: 1, completedSeq: i + 1 }));
  const store = new Map([["similarity_cursor_1", "0"]]);
  const reads = []; const delivered = [];
  const session = createSimilaritySession({
    fetchRound: async (artistId, roundId) => ({ ...rows[roundId - 1], artistId, status: statusOf(roundId), reordered: false }),
    fetchSince: async (artistId, after, batchLimit) => {
      reads.push([artistId, after, batchLimit]);
      const rounds = rows.filter((r) => r.completedSeq > (after ?? -Infinity)).slice(0, limit);
      return { rounds, nextCompletedSeq: rounds.length ? rounds[rounds.length - 1].completedSeq : (after ?? 0) };
    },
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    selectedArtists: () => [1], subscribeSelectionChanged: () => () => {},
    notify: (fact) => delivered.push(fact.roundId),
  });
  session.subscribeApplied(() => true); session.start();
  return { session, reads, delivered, cursor: () => store.get("similarity_cursor_1") };
}
test("684 mutant: 25 rounds", async () => {
  const { session, delivered, cursor } = bench({ total: 25, limit: 20 });
  await session.handleWaterfallEvent({ kind: "similarity-complete", artistId: 1, roundId: 25 });
  console.log("delivered=" + JSON.stringify(delivered) + " cursor=" + cursor());
  assert.deepEqual(delivered, Array.from({ length: 25 }, (_, i) => i + 1));
});
