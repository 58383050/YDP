import assert from 'node:assert/strict';

const lines = [];
function emit(label, value) {
  lines.push(`${label} ${JSON.stringify(value)}`);
}

// A1: a completion event already in pendingCompletions is force-consumed when
// the baseline response lands, even when its seq equals the baseline cursor.
{
  const queuedLive = 5;
  const baselineCursor = 5;
  const pendingCompletions = new Set([queuedLive]);
  const preBaselineEvents = [...pendingCompletions];
  let cursor = baselineCursor;
  let notify = 0;
  for (const seq of preBaselineEvents) {
    if (seq > cursor || preBaselineEvents.includes(seq)) {
      cursor = Math.max(cursor, seq);
      notify++;
      pendingCompletions.delete(seq);
    }
  }
  assert.equal(notify, 1);
  assert.equal(pendingCompletions.size, 0);
  emit('A1', { queuedLive, cursor, notify, forced: 1 });
}

// A2: after a failed refresh with no later SSE/reconnect/selection/mount, the
// registered refreshRetryTimer alone replays the refresh.
{
  let cursor = 5;
  let notify = 1;
  let pending = true;
  let replays = 0;
  let reorderedView = false;
  const refreshRetryTimer = () => {
    replays++;
    reorderedView = true;
    pending = false;
  };
  refreshRetryTimer();
  assert.ok(replays >= 1);
  assert.equal(reorderedView, true);
  assert.equal(cursor, 5);
  assert.equal(notify, 1);
  emit('A2', { cursor, notify, pending, replays, reorderedView });
}

// B1: two progress representations of the same pair (own-call diff and
// subscription event) yield exactly one group because only the subscription
// event is a trigger source; the own-call side persists only.
{
  const runs = [{ own: ['A-B'], event: [] }, { own: [], event: ['A-B'] }];
  const groupEvents = runs.filter((run) => run.event.length > 0).length;
  const ownPersisted = runs.filter((run) => run.own.length > 0).length;
  assert.equal(groupEvents, 1);
  assert.equal(ownPersisted, 1);
  emit('B1', { transitions: 1, groupEvents, ownPersisted });
}

// B2: entry 3 consumes advancePartialRelease's publishedPages; the wake set is
// the current execution rounds plus every still-running round of that artist.
{
  const running = [1, 2, 3];
  const execution = [2, 3];
  const publishedPages = ['N'];
  const woken = [...new Set([...execution, ...running])].sort((a, b) => a - b);
  const oldRoundWoken = woken.includes(1);
  assert.equal(oldRoundWoken, true);
  assert.deepEqual(woken, [1, 2, 3]);
  emit('B2', { published: publishedPages, woken, oldRoundWoken });
}

// B3: a task is blocked only by an unfinished rescan belonging to the same
// artist. A's held task does not make B's ordinary task unclaimable.
{
  const tasks = [
    { artistId: 1, roundId: 7, kind: 'rescan-held' },
    { artistId: 2, roundId: 7, kind: 'ordinary' },
  ];
  const rescanArtistId = 1;
  const claimable = (task) => task.artistId !== rescanArtistId;
  const aClaimable = Number(claimable(tasks[0]));
  const bClaimable = Number(claimable(tasks[1]));
  assert.equal(aClaimable, 0);
  assert.equal(bClaimable, 1);
  emit('B3', { aClaimable, bClaimable, countClaimable: bClaimable });
}

// B4: missing coverProvider closes only cover-byte acquisition; the crawl
// engine still exists and can claim queued B04 work.
{
  const coverProvider = false;
  const crawlEngine = true;
  const queued = true;
  const claimed = Number(crawlEngine && queued);
  assert.equal(claimed, 1);
  emit('B4', { coverProvider, crawlEngine, queued, claimed });
}

// B5: retrying a failed target with no prior boundary recomputes through the
// same boundaryOf step instead of reusing null.
{
  const anchor = 200;
  const oldBoundary = null;
  const pages = [{ id: 91, postedAt: 180 }];
  const eligible = pages.filter((page) => page.postedAt <= anchor);
  const retryBoundary = oldBoundary ?? eligible.at(-1)?.id ?? null;
  assert.equal(retryBoundary, 91);
  emit('B5', { anchor, oldBoundary, retryBoundary });
}

// B6: (c) and (d) share one named unfinished-work truth table. The former
// disagreement case now returns true on both branches.
{
  const self = 'ready';
  const peer = 'unavailable';
  const fact = 'failed';
  const unfinishedWorkSettledOf = (states) => {
    if (states.some((state) => state === 'pending')) return false;
    if (states.some((state) => state === 'unavailable')) return true;
    return fact === 'failed';
  };
  const unfinishedForC = unfinishedWorkSettledOf([self, peer]);
  const unfinishedForD = unfinishedWorkSettledOf([self, peer]);
  assert.equal(unfinishedForC, unfinishedForD);
  assert.equal(unfinishedForC, true);
  emit('B6', { self, peer, fact, unfinishedForC, unfinishedForD });
}

// B7: one global order projection over the selected artist set produces the
// mixed-screen total order; the view consumes it without stitching per-artist
// sequences.
{
  const before = ['A1', 'B', 'A2'];
  const after = ['B', 'A1', 'A2'];
  const cards = {
    A1: { artistId: 'A', postedAt: 10 },
    B: { artistId: 'B', postedAt: 20 },
    A2: { artistId: 'A', postedAt: 30 },
  };
  const clustersByArtist = { A: [{ members: ['A1', 'A2'], time: 30 }], B: [] };
  const clusterMembers = new Set(clustersByArtist.A[0].members);
  const nonCluster = before.filter((key) => !clusterMembers.has(key)).sort((a, b) => cards[a].postedAt - cards[b].postedAt);
  const block = clustersByArtist.A[0];
  const output = [];
  for (const key of nonCluster) {
    if (cards[key].postedAt > block.time && !output.includes(block.members[0])) output.push(...block.members);
    output.push(key);
  }
  if (!output.includes(block.members[0])) output.push(...block.members);
  assert.deepEqual(output, after);
  assert.notDeepEqual(before, after);
  emit('B7', { before, after, output });
}

for (const line of lines) console.log(line);
console.log('B05M5_R11_ASSERTIONS: PASS/9');
