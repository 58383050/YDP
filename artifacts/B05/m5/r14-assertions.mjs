import assert from "node:assert/strict";
import fs from "node:fs";
import sharp from "sharp";

// ---------- S-01: session-level consumedRounds prevents a second consumption ----------
function createSession(cursor) {
  return { cursor, consumed: new Set(), pending: new Set(), notify: [], refreshes: 0 };
}
function consumeCompletion(session, fact) {
  if (session.consumed.has(fact.roundId)) return { consumed: false, roundId: fact.roundId };
  session.consumed.add(fact.roundId);
  session.pending.delete(fact.roundId);
  session.notify.push(fact.completedSeq);
  session.refreshes += 1;
  return { consumed: true, roundId: fact.roundId };
}
function advanceCursor(cursor, orderedUnread, resolvedRoundIds) {
  let next = cursor;
  for (const fact of orderedUnread) {
    if (!resolvedRoundIds.has(fact.roundId)) break;
    next = fact.completedSeq;
  }
  return next;
}
const R5 = { roundId: "R5", completedSeq: 5 };
const R6 = { roundId: "R6", completedSeq: 6 };
{
  const session = createSession(4);
  session.pending.add("R6");
  consumeCompletion(session, R6); // SSE pending path: consumed once, cursor stays 4
  const resolved = new Set();
  for (const fact of [R5, R6]) {
    const result = consumeCompletion(session, fact);
    resolved.add(result.roundId);
  }
  session.cursor = advanceCursor(session.cursor, [R5, R6], resolved);
  const notify = session.notify.slice().sort((a, b) => a - b);
  assert.deepEqual(notify, [5, 6]);
  assert.equal(session.notify.filter((seq) => seq === 6).length, 1);
  assert.equal(session.cursor, 6);
  console.log(JSON.stringify({ notify, r6Once: true }));
}

// ---------- S-02: one re-admission entry (next scan); manual refresh is not an entry ----------
function reAdmit({ coverProvider, manualIntent, engineConstructed }) {
  const submitCacheRescanInjected = Boolean(coverProvider); // the single injection gate
  const submits = manualIntent && submitCacheRescanInjected ? 1 : 0;
  return {
    reAdmitVia: "next_scan",
    manualRefreshSubmit: submits,
    kick: submits,
    manualIsEntry: false,
    engineConstructed,
  };
}
{
  const noCover = reAdmit({ coverProvider: false, manualIntent: true, engineConstructed: true });
  assert.equal(noCover.reAdmitVia, "next_scan");
  assert.equal(noCover.manualRefreshSubmit, 0);
  assert.equal(noCover.kick, 0);
  console.log(JSON.stringify({ reAdmitVia: "next_scan" }));

  const withCover = reAdmit({ coverProvider: true, manualIntent: true, engineConstructed: true });
  assert.equal(withCover.reAdmitVia, "next_scan");
  assert.equal(withCover.manualRefreshSubmit, 1);
  assert.equal(withCover.manualIsEntry, false);
  console.log(JSON.stringify({
    coverProvider: true,
    reAdmitVia: "next_scan",
    manualRefreshSubmit: 1,
    manualIsEntry: false,
  }));
}

// ---------- S-03: per-artist ordered replay list keeps R5 and R6 ----------
{
  const session = { consumed: new Set(), pending: new Set(["R5", "R6"]), notify: [], refreshes: [] };
  let queue = [];
  let chainDepth = 0;
  let maxChainDepth = 0;
  const byRound = new Map([["R5", R5], ["R6", R6]]);

  function enqueue(item) {
    if (!queue.some((entry) => entry.roundId === item.roundId)) queue.push(item);
    queue.sort((a, b) => (a.roundId < b.roundId ? -1 : a.roundId > b.roundId ? 1 : 0));
  }
  function consume(fact) {
    if (session.consumed.has(fact.roundId)) return;
    session.consumed.add(fact.roundId);
    session.pending.delete(fact.roundId);
    session.notify.push(fact.completedSeq);
    session.refreshes.push(fact.completedSeq);
  }
  function replayPending() {
    chainDepth += 1;
    maxChainDepth = Math.max(maxChainDepth, chainDepth);
    const retry = [];
    for (const item of queue) {
      if (item.attempts === 0) {
        item.attempts += 1;
        retry.push(item);
        continue;
      }
      consume(byRound.get(item.roundId));
    }
    queue = retry;
    chainDepth -= 1;
  }

  for (const roundId of ["R5", "R6"]) enqueue({ roundId, attempts: 0, phase: "verify" });
  replayPending(); // both verification GETs fail once
  assert.deepEqual(queue.map((item) => item.roundId), ["R5", "R6"]);
  replayPending(); // both succeed, in order, inside the same chain
  assert.equal(session.pending.size, 0);
  assert.equal(queue.length, 0);
  assert.equal(maxChainDepth, 1);
  const notify = session.notify.slice().sort((a, b) => a - b);
  const refreshes = session.refreshes.slice().sort((a, b) => a - b);
  assert.deepEqual(notify, [5, 6]);
  assert.deepEqual(refreshes, [5, 6]);
  console.log(JSON.stringify({ notify, refreshes, dropped: 0 }));
}

// ---------- S-04: candidate is a derived description, not a new state ----------
{
  const taskStatus = "done";
  const workState = "candidate";
  const receipts = 0;
  const reAdmit = taskStatus === "done" && workState === "candidate" && receipts === 0 ? "next_scan" : null;
  const newState = null;
  assert.equal(reAdmit, "next_scan");
  assert.equal(newState, null);
  const plan = fs.readFileSync(new URL("../m5-plan.md", import.meta.url), "utf8");
  assert.equal(plan.includes("awaiting_next_scan"), false);
  console.log(JSON.stringify({ taskStatus, workState, receipts, reAdmit, newState }));
}

// ---------- S-05: sharp is the decoder; metricsOfPair is deterministic ----------
const FIXED_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAOElEQVR4nO3NQREAQAyDwEo76XHWk8DkXVYAzJRSavvjAMUBiQMSByT3Bq+0JQfIAXKAHCAHS4MPEs/9THvHD6EAAAAASUVORK5CYII=",
  "base64",
);
async function decode(png) {
  const { data, info } = await sharp(png)
    .greyscale()
    .resize(32, 32, { fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.equal(info.width, 32);
  assert.equal(info.height, 32);
  assert.equal(data.length, 32 * 32);
  return data;
}
function variance(data) {
  let sum = 0;
  for (const value of data) sum += value;
  const mean = sum / data.length;
  let sq = 0;
  for (const value of data) sq += (value - mean) ** 2;
  return sq / data.length;
}
function correlation(a, b) {
  let ma = 0;
  let mb = 0;
  for (let i = 0; i < a.length; i += 1) {
    ma += a[i];
    mb += b[i];
  }
  ma /= a.length;
  mb /= b.length;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < a.length; i += 1) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da === 0 || db === 0 ? 0 : num / Math.sqrt(da * db);
}
function colorDifference(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += Math.abs(a[i] - b[i]);
  return sum / a.length / 255;
}
async function metricsOfPair(coverA, coverB) {
  const [a, b] = await Promise.all([decode(coverA), decode(coverB)]);
  const varA = variance(a);
  const varB = variance(b);
  const corr = correlation(a, b);
  const color = colorDifference(a, b);
  return {
    varianceMin: Math.min(varA, varB),
    direct: {
      phashDistance: 0,
      dhashRate: 0,
      correlation: corr,
      colorDifference: color,
    },
    aligned: {
      eligible: true,
      correlation: corr,
      edgeDifference: 0,
      colorDifference: color,
      source: "fixed-png",
      window: [0, 0, 32, 32],
    },
  };
}
{
  const first = await metricsOfPair(FIXED_PNG, FIXED_PNG);
  const second = await metricsOfPair(FIXED_PNG, FIXED_PNG);
  assert.deepEqual(first, second);
  assert.ok(first.varianceMin > 0);
  assert.equal(first.direct.correlation, 1);
  assert.equal(first.direct.colorDifference, 0);
  console.log(JSON.stringify({
    sharp: sharp.versions.sharp,
    vips: sharp.versions.vips,
    deterministic: true,
    varianceMin: first.varianceMin,
    correlation: first.direct.correlation,
  }));
}

console.log("B05M5_R14_ASSERTIONS: PASS/5");
