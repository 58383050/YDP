import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createPortObserver } from '../../../src/server/crawl/port-observer.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';

test('219 retains the last reliable five-minute counts across a same-database restart', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-port-window-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'r275.db');
  let now = 1_700_000_000_000;
  const clock = () => now;
  const observerOf = (db) => createPortObserver({
    repository: createCrawlRepository(db),
    pool: createPortPool(),
    candidates: [7911, 7912, 7913],
    clock,
  });

  const beforeDb = openDatabase(file);
  let lastObservedAt;
  try {
    migrate(beforeDb);
    const oldRepository = createCrawlRepository(beforeDb);
    oldRepository.appendPortObservation({ port: 7913, ts: now - 700_000, kind: 'request', outcome: 'ok', status: 200 });
    oldRepository.appendPortObservation({ port: 7913, ts: now - 1, kind: 'request', outcome: '5xx', status: 503 });
    const observer = observerOf(beforeDb);
    const recorder = observer.taskRecorder({ kind: 'ajax' });
    recorder.done(recorder.attempt(7911), { status: 200 });
    now += 305_000;
    recorder.done(recorder.attempt(7911), { status: 200 });
    now += 1;
    recorder.done(recorder.attempt(7911), { status: 503 });
    recorder.done(recorder.attempt(7912), { status: 200 });
    observer.record({ port: 7911, kind: 'exit-check', outcome: 'ok', nodeRef: 'previous-node' });
    const [covered, uncovered] = observer.portsView().pixiv;
    assert.deepEqual([covered.window.covered, covered.window.ok, covered.window.serverError, covered.run.ok], [true, 1, 1, 2]);
    assert.equal(uncovered.window.covered, false);
    lastObservedAt = covered.lastUpdateAt;
  } finally {
    beforeDb.close();
  }

  // Use the same millisecond across the restart. The old run still cannot become current evidence.
  const reopened = openDatabase(file);
  try {
    const observer = observerOf(reopened);
    const [covered, uncovered, legacy] = observer.portsView().pixiv;
    assert.equal(covered.stale, true);
    assert.equal(covered.lastUpdateAt, lastObservedAt);
    assert.equal(covered.window.covered, false);
    assert.deepEqual([covered.run.ok, covered.run['5xx'], covered.events.length], [0, 0, 0]);
    assert.deepEqual([covered.states.nodeState, covered.states.pixivState], ['unknown', 'unknown']);
    assert.deepEqual([covered.nodeRef, covered.nodeStale], ['previous-node', true]);
    assert.equal(covered.lastReliableWindow?.asOf, lastObservedAt, 'the historic sample keeps its own time');
    assert.deepEqual([covered.lastReliableWindow.ok, covered.lastReliableWindow.serverError], [1, 1]);
    assert.equal(uncovered.lastReliableWindow, null, 'a prior request alone does not establish coverage');
    assert.equal(legacy.lastReliableWindow, null, 'timestamps from a legacy database do not establish collection continuity');
    assert.equal(legacy.lastUpdateAt, 1_699_999_999_999, 'legacy observations still supply the last update time');

    const recorder = observer.taskRecorder({ kind: 'ajax' });
    recorder.done(recorder.attempt(7911), { status: 200 });
    const partial = observer.portsView().pixiv[0];
    assert.equal(partial.window.covered, false);
    assert.equal(partial.lastReliableWindow.asOf, lastObservedAt);
    assert.deepEqual([partial.states.nodeState, partial.states.pixivState, partial.run.ok], ['reachable', 'ok', 1]);
    now += 305_000;
    recorder.done(recorder.attempt(7911), { status: 200 });
    const current = observer.portsView().pixiv[0];
    assert.deepEqual([current.window.covered, current.window.ok, current.window.serverError, current.run.ok], [true, 1, 0, 2]);
  } finally {
    reopened.close();
  }
});

test('219 keeps a covered zero window after a newer run with insufficient coverage', (t) => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  migrate(db);
  const repository = createCrawlRepository(db);
  const scan = t.mock.method(repository, 'portObservationCollections');
  let now = 1_700_000_000_000;
  const start = () => createPortObserver({ repository, pool: createPortPool(), candidates: [7911], clock: () => now });
  const first = start();
  first.record({ port: 7911, kind: 'exit-check', outcome: 'ok' });
  now += 305_000;
  first.record({ port: 7911, kind: 'exit-check', outcome: 'ok' });
  const zeroAt = now;
  assert.deepEqual([first.portsView().pixiv[0].window.covered, first.portsView().pixiv[0].window.ok], [true, 0]);

  now += 1000;
  const shortRun = start();
  const recorder = shortRun.taskRecorder({ kind: 'ajax' });
  recorder.done(recorder.attempt(7911), { status: 200 });
  const lastRecordedAt = now;

  now += 1000;
  const restarted = start();
  const [view] = restarted.portsView().pixiv;
  assert.equal(view.window.covered, false);
  assert.equal(view.lastUpdateAt, lastRecordedAt);
  assert.deepEqual(view.lastReliableWindow, {
    asOf: zeroAt, ok: 0, clientError: 0, serverError: 0, rateLimited: 0, networkError: 0,
  });
  assert.equal(restarted.runtimeView().requests.ok, 0);
  assert.deepEqual(restarted.portsView().pixiv[0].lastReliableWindow, view.lastReliableWindow);
  assert.equal(scan.mock.callCount(), 3, 'one history scan per observer, independent of read frequency');
});

test('220 excludes unmarked legacy requests and exits after the clock moves backwards', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-port-clock-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'r275.db');
  const oldDb = openDatabase(file);
  let now = 1_700_000_000_000;
  const oldTime = now + 60_000;
  try {
    migrate(oldDb);
    const old = createCrawlRepository(oldDb);
    old.appendPortObservation({ port: 7911, ts: oldTime, kind: 'request', outcome: 'ok', status: 200 });
    old.appendPortObservation({
      port: 7911, ts: oldTime, kind: 'exit-check', outcome: 'ok', verified: 1, exitIp: '8.8.8.8', nodeRef: 'old-node',
    });
  } finally {
    oldDb.close();
  }

  const db = openDatabase(file);
  try {
    const repository = createCrawlRepository(db);
    const observer = createPortObserver({ repository, pool: createPortPool(), candidates: [7911], clock: () => now });
    now += 70_000;
    const [port] = observer.portsView().pixiv;
    assert.deepEqual([port.run.ok, port.events.length, port.states.pixivState, observer.runtimeView().requests.ok], [0, 0, 'unknown', 0]);
    assert.equal(port.exit, null);
    assert.deepEqual([port.nodeRef, port.nodeStale, port.lastUpdateAt], ['old-node', true, oldTime]);
    assert.deepEqual([...observer.nodeRefs()], []);
    assert.equal(port.lastReliableWindow, null);
    assert.equal(repository.latestVerifiedExitPerPort()[0].exit_ip, '8.8.8.8');
  } finally {
    db.close();
  }
});

test('219 checkpoints the exact sampled window atomically before an ordinary exit', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-port-checkpoint-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'r275.db');
  const original = openDatabase(file);
  let now = 1_700_000_000_000;
  const start = (db) => createPortObserver({
    repository: createCrawlRepository(db), pool: createPortPool(), candidates: [7911, 7912], clock: () => now,
  });
  const readCheckpoints = (db) => db.prepare(`SELECT detail_json FROM port_observation
    WHERE json_type(detail_json, '$.windowCheckpoint') = 'object'`).all();
  let sampledAt;
  try {
    migrate(original);
    const observer = start(original);
    const recorder = observer.taskRecorder({ kind: 'ajax' });
    recorder.done(recorder.attempt(7911), { status: 200 });
    recorder.done(recorder.attempt(7912), { status: 200 });
    now += 120_000;
    recorder.done(recorder.attempt(7911), { status: 503 });
    recorder.done(recorder.attempt(7912), { status: 503 });
    const pending = recorder.attempt(7911);
    now += 190_000;
    const sampled = observer.portsView();
    assert.deepEqual(sampled.pixiv.map(({ window }) => [window.covered, window.ok, window.serverError]), [[true, 0, 1], [true, 0, 1]]);
    sampledAt = sampled.asOf;
    assert.deepEqual(readCheckpoints(original), [], 'the read does not persist to SQLite');
    assert.ok(start(original).portsView().pixiv.every((port) => port.lastReliableWindow == null),
      'without the ordinary-exit write the original evidence does not prove a five-minute window');

    original.exec(`CREATE TRIGGER reject_second_window BEFORE UPDATE ON port_observation
      WHEN NEW.port = 7912 AND json_type(NEW.detail_json, '$.windowCheckpoint') = 'object'
      BEGIN SELECT RAISE(ABORT, 'test_checkpoint_failed'); END`);
    assert.throws(() => observer.checkpointLastReliableWindows(), /test_checkpoint_failed/);
    assert.deepEqual(readCheckpoints(original), [], 'a failure on the second port rolls back the first write');
    original.exec('DROP TRIGGER reject_second_window');
    observer.checkpointLastReliableWindows();
    now += 1000;
    recorder.done(pending, { status: 200 });
    observer.checkpointLastReliableWindows();
    assert.equal(readCheckpoints(original).length, 2, 'retries update the same evidence');
  } finally {
    original.close();
  }

  const reopened = openDatabase(file);
  try {
    const { pixiv } = start(reopened).portsView();
    for (const port of pixiv) {
      assert.equal(port.window.covered, false);
      assert.equal(port.run.ok, 0);
      assert.equal(port.lastReliableWindow.asOf, sampledAt);
      assert.deepEqual([port.lastReliableWindow.ok, port.lastReliableWindow.serverError], [0, 1]);
    }
  } finally {
    reopened.close();
  }
});
