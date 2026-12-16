import { createFactJournal } from '../../../src/server/platform/fact-journal.js';
import { platformFactsFile } from '../../../src/server/wiring/login-facts.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStreamHandlers } from '../../../src/web/shell/stream-wiring.js';
import { notificationEnv } from './_fixture.js';

test('1048 refresh consumes only new facts and requests pending archives alone', async context => {
  const env = notificationEnv(context);
  const { repo, get } = await env.boot();
  const journal = createFactJournal({ file: platformFactsFile(env.dir) });
  const parse = JSON.parse;
  let reads = 0;
  context.mock.method(JSON, 'parse', (text, ...args) => {
    if (typeof text === 'string' && text.includes('history-marker')) reads++;
    return parse(text, ...args);
  });
  const accounts = context.mock.method(repo, 'listAllAccounts');
  journal.append({ type: 'history-marker' });
  await get('/api/notifications');
  journal.append({ type: 'login_restored', platform: 'D' });
  await get('/api/notifications');
  assert.equal(reads, 1);
  assert.deepEqual(accounts.mock.calls.map(call => call.arguments), [['pending_archive'], ['pending_archive']]);
});

test('1048 port observations only invalidate dashboard data', () => {
  const calls = [];
  const handlers = createStreamHandlers({ bumpCrawlRevision: () => calls.push('crawl'),
    bumpNotificationsRevision: () => calls.push('notice') });
  for (const kind of ['port-observation', 'exit-observation', 'task-changed']) {
    handlers['crawl-changed']({ data: JSON.stringify({ kind }) });
  }
  assert.deepEqual(calls, ['crawl', 'crawl', 'notice', 'crawl']);
});

test('1048 unrelated task payloads stay out of the live failure projection', async context => {
  const { db, crawlRepo, get } = await notificationEnv(context).boot();
  db.exec("INSERT INTO artist (id, status) VALUES (9, 'confirmed')");
  const round = crawlRepo.createRound({ batchId: 'batch', kind: 'incremental', startedAt: 1 });
  const { id } = crawlRepo.createTask({ roundId: round.id, artistId: 9, tier: 1, scope: 'incremental', now: 2 });
  db.prepare("INSERT INTO crawl_task_event(task_id,ts,kind,detail_json) VALUES (?,3,'progress','bad')").run(id);
  for (const kind of ['failure', 'recovery', 'failure']) {
    crawlRepo.appendTaskEvent({ taskId: id, ts: 4, kind, detail: { type: 'fetch' } });
  }
  const cards = (await get('/api/notifications')).cards.filter(card => card.code === 'B04');
  assert.deepEqual(cards.map(card => [card.count, card.target.taskId]), [[1, id]]);
});
