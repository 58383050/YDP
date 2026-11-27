import assert from 'node:assert/strict';

function createSession() {
  return { cursor: null, pending: new Map(), notify: 0, refresh: 0 };
}

function applyBaseline(session, completedSeq) {
  // Baseline only establishes the no-replay high-water; it never consumes pending events.
  session.cursor = session.cursor === null
    ? completedSeq
    : Math.max(session.cursor, completedSeq);
}

function enqueueCompletion(session, roundId) {
  if (!session.pending.has(roundId)) session.pending.set(roundId, { roundId });
}

function flush(session, facts, fetchSince) {
  // Pending events are session tasks: consume once, never filtered by cursor.
  for (const [roundId] of [...session.pending]) {
    const fact = facts.get(roundId);
    if (!fact || fact.status !== 'completed') continue;
    session.notify += 1;
    session.refresh += 1;
    session.cursor = session.cursor === null
      ? fact.completedSeq
      : Math.max(session.cursor, fact.completedSeq);
    session.pending.delete(roundId);
  }
  // Catch-up only covers unread rounds; consumed pending events are already excluded.
  for (const fact of fetchSince(session.cursor)) {
    if (session.cursor !== null && fact.completedSeq <= session.cursor) continue;
    session.notify += 1;
    session.refresh += 1;
    session.cursor = session.cursor === null
      ? fact.completedSeq
      : Math.max(session.cursor, fact.completedSeq);
  }
}

function snapshot(session) {
  return {
    cursor: session.cursor,
    pendingLeft: session.pending.size,
    notify: session.notify,
    refresh: session.refresh,
  };
}

const facts = new Map([
  ['R5', { roundId: 'R5', status: 'completed', completedSeq: 5 }],
]);
const noMissedRounds = () => [];

// 正序：基线先写 5，完成事件后到。
const baselineFirst = createSession();
applyBaseline(baselineFirst, 5);
enqueueCompletion(baselineFirst, 'R5');
flush(baselineFirst, facts, noMissedRounds);
assert.deepEqual(snapshot(baselineFirst), {
  cursor: 5,
  pendingLeft: 0,
  notify: 1,
  refresh: 1,
});
flush(baselineFirst, facts, noMissedRounds);
assert.equal(baselineFirst.notify, 1);

// 逆序：完成事件先到，基线后写 5。
const eventFirst = createSession();
enqueueCompletion(eventFirst, 'R5');
applyBaseline(eventFirst, 5);
flush(eventFirst, facts, noMissedRounds);
assert.deepEqual(snapshot(eventFirst), {
  cursor: 5,
  pendingLeft: 0,
  notify: 1,
  refresh: 1,
});
flush(eventFirst, facts, noMissedRounds);
assert.equal(eventFirst.notify, 1);

console.log(JSON.stringify({ order: 'baseline-first', ...snapshot(baselineFirst) }));
console.log(JSON.stringify({ order: 'event-first', ...snapshot(eventFirst) }));
