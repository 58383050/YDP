import test from 'node:test';
import assert from 'node:assert/strict';
import { A, B, C } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

const ids = { first: 101, second: 102, third: 103, one: 104, two: 105, three: 106, four: 107 };

async function dFixture(t, posts) {
  let f;
  const seen = [];
  f = await fixture(t, raw => {
    if (f) seen.push({ raw, pending: f.candidates().length });
    const url = new URL(raw, 'http://localhost');
    const post = /^\/posts\/(\d+)\.json$/.exec(url.pathname);
    if (post) return [200, { id: Number(post[1]), tag_string_artist: posts[post[1]] }];
    if (url.pathname === '/artists.json') {
      const name = url.searchParams.get('search[name]');
      return [200, ids[name] ? [{ id: ids[name], name }] : []];
    }
    return [404, {}];
  });
  f.seen = seen;
  return f;
}

async function yFixture(t, posts) {
  let f;
  const seen = [];
  f = await fixture(t, raw => {
    if (f) seen.push({ raw, pending: f.candidates().length });
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/post.json') {
      const id = url.searchParams.get('tags').match(/\d+/)[0];
      const names = posts[id];
      return [200, { posts: [{ id: Number(id), tags: names }],
        tags: Object.fromEntries(names.map(name => [name, 'artist'])) }];
    }
    if (url.pathname === '/artist.json') {
      const name = url.searchParams.get('name');
      return [200, ids[name] ? [{ id: ids[name], name }] : []];
    }
    return [404, {}];
  });
  f.seen = seen;
  return f;
}

test('25 539 2 D works sharing first personal author bind only that first author', async t => {
  const f = await dFixture(t, { 61: 'first second', 62: 'first third' });
  const { local } = await f.seed({ local: { 'D_61 local.jpg': A, 'D_62 local.jpg': B } });
  await f.run();
  const accounts = f.repo.listAccounts(local).filter(row => row.platform === 'D');
  assert.deepEqual(accounts.map(row => [row.account_uid, row.binding_origin]), [['101', 'auto']]);
  assert.deepEqual(accounts[0].bindingEvidence.filter(item => item.kind === 'local_work_author')
    .map(item => item.workId).sort(), ['61', '62']);
  assert.deepEqual(f.repo.listAccountsByPlatformUid('D', '102'), []);
  assert.deepEqual(f.repo.listAccountsByPlatformUid('D', '103'), []);
  assert.ok(f.seen.every(row => row.pending === 0), JSON.stringify(f.seen));
  t.diagnostic(JSON.stringify({ accounts: accounts.map(row => row.account_uid),
    candidates: f.candidates().map(row => [row.account_uid, row.status]) }));
});

test('25 539 2 repeated non-first coauthor on both D works never auto-binds', async t => {
  const f = await dFixture(t, { 61: 'first second', 62: 'first second' });
  const { local } = await f.seed({ local: { 'D_61 local.jpg': A, 'D_62 local.jpg': B } });
  await f.run();
  const accounts = f.repo.listAccounts(local).filter(row => row.platform === 'D');
  assert.deepEqual(accounts.map(row => [row.account_uid, row.binding_origin]), [['101', 'auto']]);
  assert.deepEqual(f.repo.listAccountsByPlatformUid('D', '102'), []);
  assert.ok(f.seen.every(row => row.pending === 0), JSON.stringify(f.seen));
  t.diagnostic(JSON.stringify({ accounts: accounts.map(row => row.account_uid),
    candidates: f.candidates().map(row => [row.account_uid, row.status]) }));
});

test('25 539 2 D different first authors continue to later unassigned work before deciding', async t => {
  const f = await dFixture(t, { 61: 'one two', 62: 'three four', 63: 'one' });
  const { local } = await f.seed({ local: {
    'D_61 local.jpg': A, 'D_62 local.jpg': B, 'D_63 local.jpg': C,
  } });
  await f.run();
  const accounts = f.repo.listAccounts(local).filter(row => row.platform === 'D');
  assert.deepEqual(accounts.map(row => [row.account_uid, row.binding_origin]), [['104', 'auto']]);
  assert.deepEqual(accounts[0].bindingEvidence.filter(item => item.kind === 'local_work_author')
    .map(item => item.workId).sort(), ['61', '63']);
  for (const uid of ['105', '106', '107']) assert.deepEqual(f.repo.listAccountsByPlatformUid('D', uid), []);
  assert.deepEqual(f.requests.filter(raw => raw.startsWith('/posts/')).map(raw => raw.match(/\d+/)[0]),
    ['61', '62', '63']);
  assert.ok(f.seen.every(row => row.pending === 0), JSON.stringify(f.seen));
  t.diagnostic(JSON.stringify({ accounts: accounts.map(row => row.account_uid),
    candidates: f.candidates().map(row => [row.account_uid, row.status]) }));
});

test('25 539 2 D different first authors wait for full verification before pending candidates', async t => {
  const f = await dFixture(t, { 61: 'one two', 62: 'three four' });
  const { local } = await f.seed({ local: { 'D_61 local.jpg': A, 'D_62 local.jpg': B } });
  await f.run();
  assert.ok(f.seen.length > 0);
  assert.ok(f.seen.every(row => row.pending === 0), JSON.stringify(f.seen));
  assert.deepEqual(f.repo.listAccounts(local), []);
  const pending = f.candidates().filter(row => row.platform === 'D');
  assert.ok(pending.some(row => row.account_uid === '104'));
  assert.ok(pending.some(row => row.account_uid === '106'));
  assert.ok(pending.every(row => row.status === 'pending'));
  t.diagnostic(JSON.stringify({ candidates: pending.map(row => row.account_uid) }));
});

test('25 539 2 Y works sharing first personal author bind only that first author', async t => {
  const f = await yFixture(t, { 61: ['first', 'second'], 62: ['first', 'third'] });
  const { local } = await f.seed({ local: {
    'yande.re 61 local.jpg': A, 'yande.re 62 local.jpg': B,
  } });
  await f.run();
  const accounts = f.repo.listAccounts(local).filter(row => row.platform === 'Y');
  assert.deepEqual(accounts.map(row => [row.account_uid, row.binding_origin]), [['101', 'auto']]);
  assert.deepEqual(accounts[0].bindingEvidence.filter(item => item.kind === 'local_work_author')
    .map(item => item.workId).sort(), ['61', '62']);
  assert.deepEqual(f.repo.listAccountsByPlatformUid('Y', '102'), []);
  assert.deepEqual(f.repo.listAccountsByPlatformUid('Y', '103'), []);
  assert.ok(f.seen.every(row => row.pending === 0), JSON.stringify(f.seen));
  t.diagnostic(JSON.stringify({ accounts: accounts.map(row => row.account_uid),
    candidates: f.candidates().map(row => [row.account_uid, row.status]) }));
});

test('25 539 2 Y different first authors continue to later unassigned work before deciding', async t => {
  const f = await yFixture(t, { 61: ['one', 'two'], 62: ['three', 'four'], 63: ['one'] });
  const { local } = await f.seed({ local: {
    'yande.re 61 local.jpg': A, 'yande.re 62 local.jpg': B, 'yande.re 63 local.jpg': C,
  } });
  await f.run();
  const accounts = f.repo.listAccounts(local).filter(row => row.platform === 'Y');
  assert.deepEqual(accounts.map(row => [row.account_uid, row.binding_origin]), [['104', 'auto']]);
  assert.deepEqual(accounts[0].bindingEvidence.filter(item => item.kind === 'local_work_author')
    .map(item => item.workId).sort(), ['61', '63']);
  for (const uid of ['105', '106', '107']) assert.deepEqual(f.repo.listAccountsByPlatformUid('Y', uid), []);
  assert.deepEqual(f.requests
    .filter(raw => raw.startsWith('/post.json'))
    .map(raw => new URL(raw, 'http://localhost').searchParams.get('tags').match(/\d+/)[0]),
    ['61', '62', '63']);
  assert.ok(f.seen.every(row => row.pending === 0), JSON.stringify(f.seen));
  t.diagnostic(JSON.stringify({ accounts: accounts.map(row => row.account_uid),
    candidates: f.candidates().map(row => [row.account_uid, row.status]) }));
});

test('25 539 2 Y different first authors wait for full verification before pending candidates', async t => {
  const f = await yFixture(t, { 61: ['one', 'two'], 62: ['three', 'four'] });
  const { local } = await f.seed({ local: {
    'yande.re 61 local.jpg': A, 'yande.re 62 local.jpg': B,
  } });
  await f.run();
  assert.ok(f.seen.length > 0);
  assert.ok(f.seen.every(row => row.pending === 0), JSON.stringify(f.seen));
  assert.deepEqual(f.repo.listAccounts(local), []);
  const pending = f.candidates().filter(row => row.platform === 'Y');
  assert.ok(pending.some(row => row.account_uid === '104'));
  assert.ok(pending.some(row => row.account_uid === '106'));
  assert.ok(pending.every(row => row.status === 'pending'));
  t.diagnostic(JSON.stringify({ candidates: pending.map(row => row.account_uid) }));
});
