import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { A, B } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

function danbooru(url, posts, authors = { one: 101, two: 102 }) {
  const post = /^\/posts\/(\d+)\.json$/.exec(url)?.[1];
  if (post) return [200, { id: Number(post), tag_string_artist: posts[post] }];
  const tag = new URL(url, 'http://localhost').searchParams.get('search[name]');
  return [200, [{ id: authors[tag], name: tag }]];
}

test('1098 startup discovers existing and new folders; verified work binds and wakes historical crawl', async (t) => {
  const f = await fixture(t, (url) => danbooru(url, { 31: 'one', 32: 'one', 33: 'two' }));
  const { existing } = await f.seed({ existing: { 'D_31 existing.jpg': A, 'D_32 existing.jpg': B } });
  const round = f.startup.register();
  assert.equal(f.rounds.closeIfIdle(round.id), true);
  const { fresh, unknown } = await f.seed({
    fresh: { 'D_33 fresh.jpg': A }, unknown: { 'original.jpg': B, 'D_0 unknown.jpg': B },
  });
  await f.run();
  await Promise.all(f.wakeups);
  assert.equal(f.repo.getArtist(existing).status, 'confirmed');
  assert.equal(f.repo.getArtist(fresh).status, 'confirmed');
  assert.equal(f.repo.getArtist(unknown).status, 'pending_identity');
  assert.deepEqual(f.history, [['D', '101'], ['D', '102']]);
  const tasks = f.crawl.listAllTasks();
  assert.deepEqual(tasks.map(({ artist_id, scope }) => [artist_id, scope]), [
    [existing, 'full_history'], [fresh, 'full_history'],
  ]);
  assert.ok(tasks.every(({ status }) => status === 'done'));
  assert.deepEqual(f.fetched, [['D', '101'], ['D', '102']]);
  assert.equal(f.crawl.getRound(round.id).status, 'closed');
  assert.notEqual(tasks[0].round_id, round.id);
  f.startup.enroll(fresh);
  await f.run();
  assert.equal(f.crawl.listAllTasks().length, 2);
  assert.equal(f.requests.some((url) => url.includes('/posts/0.')), false);
});

test('1098 disputed authors stay candidates; manual confirmation enrolls once and existing manual ownership survives', async (t) => {
  const f = await fixture(t, (url) => danbooru(url, { 41: 'one two', 42: 'one', 43: 'two', 44: 'two' }));
  const { ambiguous, conflict, manual } = await f.seed({
    ambiguous: { 'D_41 ambiguous.jpg': A, 'D_44 ambiguous.jpg': B },
    conflict: { 'D_42 conflict.jpg': A, 'D_43 conflict.jpg': B },
    manual: { 'manual.jpg': A },
  });
  const binding = writeBinding(f.repo, { artistId: manual, platform: 'D', accountUid: '101', displayName: 'one' });
  const round = f.startup.register();
  await f.run();
  assert.equal(f.repo.getArtist(ambiguous).status, 'pending_identity');
  assert.equal(f.repo.getArtist(conflict).status, 'pending_identity');
  assert.equal(f.repo.getAccount(binding.account.id).artist_id, manual);
  assert.deepEqual(f.candidates().map((c) => [c.artist_id, c.account_uid]), [
    [ambiguous, '101'], [ambiguous, '102'], [conflict, '101'], [conflict, '102'],
  ]);
  assert.deepEqual(f.events, [{ kind: 'identity' }, { kind: 'identity' }]);
  // 102 在两件作品中都是非首位参与作者，不能作为自动绑定证据；它必须以「人工确认第二账号」的
  // 形式留在候选栏，而不是被静默丢弃。人工确认后只建一次抓取任务。
  const chosen = f.candidates().find((c) => c.artist_id === ambiguous && c.account_uid === '102');
  const route = createIdentityRoutes({ repo: f.repo }).find(({ path }) => path === '/api/binding-candidates/:id/confirm');
  route.handler({ params: { id: String(chosen.id) } });
  await Promise.resolve();
  await Promise.all(f.wakeups);
  assert.equal(f.repo.getArtist(ambiguous).status, 'confirmed');
  assert.equal(f.crawl.listTasksByRound(round.id).filter((task) => task.artist_id === ambiguous).length, 1);
});

test('1098 Cloudflare challenge and server failure keep identity pending until a delayed retry succeeds', async (t) => {
  let f;
  let artist;
  const delays = [];
  const failures = [
    [200, { id: 51, tag_string_artist: 'one' }, { 'cf-mitigated': 'challenge' }],
    [503, {}],
  ];
  f = await fixture(t, (url) => {
    if (url === '/posts/51.json' && failures.length) return failures.shift();
    return danbooru(url, { 51: 'one' });
  }, { wait: async (ms) => {
    assert.equal(f.repo.getArtist(artist).status, 'pending_identity');
    assert.equal(f.repo.getFetchScope(artist), null);
    assert.deepEqual(f.candidates(), []);
    delays.push(ms);
  } });
  ({ artist } = await f.seed({ artist: { 'D_51 artist.jpg': A } }));
  await f.run();
  assert.equal(delays.length, 2);
  assert.ok(delays[0] > 0 && delays[1] > delays[0]);
  assert.equal(f.requests.filter((url) => url === '/posts/51.json').length, 3);
  assert.equal(f.repo.getArtist(artist).status, 'confirmed');
});

test('1098 P pages share one work request; Y uses the matching post only and retains alias ambiguity', async (t) => {
  const f = await fixture(t, (raw) => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/ajax/illust/61') return [200, { error: false, body: { id: 61, userId: 610 } }];
    if (url.pathname === '/post.json') {
      const id = url.searchParams.get('tags').slice(3);
      const tags = { one: 'artist', alias: 'artist', unrelated: 'artist' };
      if (id === '64') return [200, { posts: [{ id: 65, tags: 'one' }], tags }];
      // 真实 /post.json 的作品 id 是 JSON 数字；假站点按查询号回包时同样给数字。
      const post = { id: Number(id), tags: id === '62' ? 'one' : 'one alias' };
      return [200, { posts: [post, { id: 65, tags: 'unrelated' }], tags }];
    }
    if (url.pathname === '/artist.json') return [200, [{ id: 620, name: url.searchParams.get('name') }]];
    assert.fail(raw);
  });
  const { pixiv, yande, aliases, mismatch } = await f.seed({
    pixiv: { '61 p0 pixiv.jpg': A, '61 p1 pixiv.jpg': B },
    yande: { 'yande.re 62 yande.jpg': A },
    aliases: { 'yande.re 63 aliases.jpg': B },
    mismatch: { 'yande.re 64 mismatch.jpg': A },
  });
  await f.run();
  assert.deepEqual(f.repo.listAccounts(pixiv).map(({ platform, accountUid }) => [platform, accountUid]), [['P', '610']]);
  assert.deepEqual(f.repo.listAccounts(yande).map(({ platform, accountUid }) => [platform, accountUid]), [['Y', '620']]);
  assert.equal(f.repo.getArtist(aliases).status, 'pending_identity');
  assert.equal(f.repo.getArtist(mismatch).status, 'pending_identity');
  assert.deepEqual(f.candidates().map(({ artist_id, account_uid }) => [artist_id, account_uid]), [[aliases, '620']]);
  assert.equal(f.requests.filter((url) => url === '/ajax/illust/61').length, 1);
  assert.equal(f.requests.some((url) => url.includes('name=unrelated')), false);
});

test('1098 F-01 D/Y discover with their own ports and no Pixiv qualification', async (t) => {
  const f = await fixture(t, (raw) => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/post.json') return [200, { posts: [{ id: 52, tags: 'two' }], tags: { two: 'artist' } }];
    if (url.pathname === '/artist.json') return [200, [{ id: 202, name: 'two' }]];
    return danbooru(raw, { 51: 'one' });
  }, { noPixiv: true, wait: async () => assert.fail('D/Y entered retry without Pixiv') });
  const { d, y } = await f.seed({ d: { 'D_51 d.jpg': A }, y: { 'yande.re 52 y.jpg': B } });
  await f.run();
  assert.deepEqual(f.egress.toSorted(), [['D', 7907], ['D', 7907], ['Y', 8377], ['Y', 8377]]);
  assert.equal(f.poolCalls.length, 0);
  assert.deepEqual([f.repo.getArtist(d).status, f.repo.getArtist(y).status], ['confirmed', 'confirmed']);
});

test('1098 F-02 D candidates are visible while the P failure awaits retry', async (t) => {
  let artist;
  let attempts = 0;
  const f = await fixture(t, (url) => {
    if (url === '/ajax/illust/61') {
      return ++attempts === 1 ? [503, {}] : [200, { error: false, body: { id: 61, userId: 610 } }];
    }
    return danbooru(url, { 51: 'one two' });
  }, { wait: async () => {
    assert.deepEqual(f.repo.listArtistCandidates(artist).map(({ account_uid }) => account_uid), ['101']);
    assert.deepEqual(f.events, [{ kind: 'identity' }]);
    assert.equal(f.repo.getArtist(artist).status, 'pending_identity');
    assert.equal(f.repo.getFetchScope(artist), null);
  } });
  ({ artist } = await f.seed({ artist: { '61 p0 artist.jpg': A, 'D_51 artist.jpg': B } }));
  await f.run();
  assert.equal(attempts, 2);
  assert.equal(f.requests.filter((url) => url === '/posts/51.json').length, 1);
  assert.deepEqual(f.candidates().map(({ account_uid }) => account_uid), ['101']);
  assert.deepEqual(f.repo.listAccounts(artist).map(({ platform, accountUid }) => [platform, accountUid]),
    [['P', '610']]);
  assert.equal(f.repo.getArtist(artist).status, 'confirmed');
});

test('1098 F-03 discovery respects a persisted manual unbind', async (t) => {
  const f = await fixture(t, () => [200, { error: false, body: { id: 61, userId: 777 } }]);
  const { artist } = await f.seed({ artist: { '61 p0 artist.jpg': A } });
  const routes = createIdentityRoutes({ repo: f.repo });
  const account = routes.find(({ method, path }) => method === 'POST' && path === '/api/accounts')
    .handler({ body: { artistId: artist, platform: 'P', accountUid: '777' } }).account;
  const removed = routes.find(({ method }) => method === 'DELETE')
    .handler({ params: { id: String(account.id) } });
  assert.equal(removed.removed, true);
  await f.run();
  assert.equal(f.repo.getArtist(artist).status, 'pending_identity');
  assert.deepEqual(f.repo.listAccounts(artist), []);
  assert.equal(f.repo.getFetchScope(artist), null);
});

test('1098 F-09 discovery respects a legacy manual unbind for the same live artist', async (t) => {
  const f = await fixture(t, () => [200, { error: false, body: { id: 61, userId: 777 } }]);
  const { artist } = await f.seed({ artist: { '61 p0 artist.jpg': A } });
  const routes = createIdentityRoutes({ repo: f.repo });
  const account = routes.find(({ method, path }) => method === 'POST' && path === '/api/accounts')
    .handler({ body: { artistId: artist, platform: 'P', accountUid: '777' } }).account;
  const removed = routes.find(({ method }) => method === 'DELETE')
    .handler({ params: { id: String(account.id) } });
  assert.equal(removed.removed, true);
  const [unbind] = f.repo.listEvents('binding_removed');
  // Only the persisted detail differs in a store written by the earlier event writer.
  f.db.prepare('UPDATE identity_event SET detail = ? WHERE id = ?').run(`artist:${artist}`, unbind.id);
  assert.deepEqual(f.repo.listEvents('artist_removed'), []);

  await f.run();
  assert.deepEqual(f.requests, ['/ajax/illust/61']);
  assert.equal(f.repo.getArtist(artist).status, 'pending_identity');
  assert.deepEqual(f.repo.listAccounts(artist), []);
  assert.equal(f.repo.getFetchScope(artist), null);
  assert.deepEqual(f.candidates().map(({ platform, account_uid, status }) => [platform, account_uid, status]),
    [['P', '777', 'pending']]);
});

test('1098 F-04 late candidate confirmation refreshes S04 with queued and completed tasks', async (t) => {
  const f = await fixture(t, (url) => danbooru(url, { 51: 'one two' }));
  const { artist } = await f.seed({ artist: { 'D_51 artist.jpg': A } });
  const round = f.startup.register();
  assert.equal(f.rounds.closeIfIdle(round.id), true);
  await f.run();
  const chosen = f.candidates()[0];
  const route = createIdentityRoutes({ repo: f.repo }).find(({ path }) => path === '/api/binding-candidates/:id/confirm');
  route.handler({ params: { id: String(chosen.id) } });
  await Promise.resolve();
  await Promise.all(f.wakeups);
  assert.deepEqual(f.taskReads, [[], ['queued'], ['done']]);
});

test('1098 F-05 HTTP 503 honors a longer Retry-After before retrying the source', async (t) => {
  const delays = [];
  let attempts = 0;
  const f = await fixture(t, () => ++attempts === 1
    ? [503, {}, { 'Retry-After': '300' }]
    : [200, { error: false, body: { id: 61, userId: 777 } }], {
    wait: async (ms) => delays.push(ms),
  });
  const { artist } = await f.seed({ artist: { '61 p0 artist.jpg': A } });
  await f.run();
  assert.deepEqual(delays, [300_000]);
  assert.equal(attempts, 2);
  assert.equal(f.repo.getArtist(artist).status, 'confirmed');
});

test('1098 F-06 retry confirms a single strong identity after publishing a pending candidate', async (t) => {
  let artist;
  let attempts = 0;
  const f = await fixture(t, (url) => {
    const id = Number(url.split('/').at(-1));
    if (id === 62 && ++attempts === 1) return [503, {}];
    return [200, { error: false, body: { id, userId: 777 } }];
  }, { wait: async (ms) => {
    assert.equal(ms, 30_000);
    assert.equal(f.repo.getArtist(artist).status, 'pending_identity');
    assert.deepEqual(f.repo.listArtistCandidates(artist).map(({ platform, account_uid, status }) => [platform, account_uid, status]),
      [['P', '777', 'pending']]);
    assert.equal(f.repo.getFetchScope(artist), null);
  } });
  ({ artist } = await f.seed({ artist: { '61 p0 artist.jpg': A, '62 p0 artist.jpg': B } }));
  await f.run();
  assert.equal(attempts, 2);
  assert.equal(f.requests.filter((url) => url === '/ajax/illust/61').length, 1);
  assert.equal(f.repo.getArtist(artist).status, 'confirmed');
  assert.deepEqual(f.repo.listAccounts(artist).map(({ accountUid, binding_origin }) => [accountUid, binding_origin]),
    [['777', 'auto']]);
  assert.ok(f.repo.getFetchScope(artist));
  assert.deepEqual(f.candidates(), []);
});

for (const legacy of [false, true]) {
  const format = legacy ? 'legacy' : 'current';
  test(`1098 F-07 a new artist can auto-confirm despite a ${format} unbind before the removal boundary`, async (t) => {
    const f = await fixture(t, () => [200, { error: false, body: { id: 62, userId: 888 } }]);
    const { old } = await f.seed({ old: { '61 p0 old.jpg': A } });
    const routes = createIdentityRoutes({ repo: f.repo });
    const account = routes.find(({ method, path }) => method === 'POST' && path === '/api/accounts')
      .handler({ body: { artistId: old, platform: 'P', accountUid: '777' } }).account;
    const removeAccount = routes.find(({ method }) => method === 'DELETE');
    assert.equal(removeAccount.handler({ params: { id: String(account.id) } }).removed, true);
    const oldFolder = path.join(f.libraryRoot, 'old');
    fs.unlinkSync(path.join(oldFolder, '61 p0 old.jpg'));
    fs.rmdirSync(oldFolder);
    await f.seed({});
    assert.equal(f.repo.getArtist(old), null);
    if (legacy) {
      f.db.prepare("UPDATE identity_event SET detail = ? WHERE kind = 'binding_removed'").run(`artist:${old}`);
    }
    const [oldUnbind] = f.repo.listEvents('binding_removed');
    const [boundary] = f.repo.listEvents('artist_removed');
    assert.ok(oldUnbind.id < boundary.id);
    const { fresh } = await f.seed({ fresh: { '62 p0 fresh.jpg': B } });
    assert.equal(fresh, old);
    assert.deepEqual(f.repo.listEvents('binding_removed'), [oldUnbind]);
    await f.run();
    assert.equal(f.repo.getArtist(fresh).status, 'confirmed');
    assert.deepEqual(f.repo.listAccounts(fresh).map(({ accountUid, binding_origin }) => [accountUid, binding_origin]),
      [['888', 'auto']]);
    assert.ok(f.repo.getFetchScope(fresh));

    const [freshAccount] = f.repo.listAccounts(fresh);
    assert.equal(removeAccount.handler({ params: { id: String(freshAccount.id) } }).removed, true);
    await f.run();
    assert.equal(f.repo.getArtist(fresh).status, 'pending_identity');
    assert.deepEqual(f.repo.listAccounts(fresh), []);
    assert.equal(f.repo.getFetchScope(fresh), null);
  });
}

for (const otherPlatform of [false, true]) {
  const scenario = otherPlatform ? 'ambiguity on D leaves P independent' : 'same-platform account conflict persists';
  test(`1098 F-08 ${scenario}`, async (t) => {
    const f = await fixture(t, (url) => {
      if (url.startsWith('/posts/') || url.startsWith('/artists')) {
        return danbooru(url, { 51: 'one two' });
      }
      const id = Number(url.split('/').at(-1));
      const userId = id === 62 && !otherPlatform ? 888 : 777;
      return [200, { error: false, body: { id, userId } }];
    });
    const initial = otherPlatform
      ? { 'D_51 artist.jpg': A }
      : { '61 p0 artist.jpg': A, '62 p0 artist.jpg': B };
    const { artist } = await f.seed({ artist: initial });
    await f.run();
    const before = otherPlatform ? [['D', '101']] : [['P', '777'], ['P', '888']];
    const pending = () => f.candidates().map(({ platform, account_uid }) => [platform, account_uid]);
    assert.deepEqual(pending(), before);

    const removed = otherPlatform ? 'D_51 artist.jpg' : '61 p0 artist.jpg';
    fs.unlinkSync(path.join(f.libraryRoot, 'artist', removed));
    await f.seed({ artist: otherPlatform ? { '61 p0 artist.jpg': B } : {} });
    await f.run();
    assert.equal(f.repo.getArtist(artist).status, otherPlatform ? 'confirmed' : 'pending_identity');
    assert.deepEqual(f.repo.listAccounts(artist).map(({ platform, accountUid }) => [platform, accountUid]),
      otherPlatform ? [['P', '777']] : []);
    assert.equal(Boolean(f.repo.getFetchScope(artist)), otherPlatform);
    assert.deepEqual(pending(), before);
  });
}

test('1098 D multi-tag works converging on one account auto-bind; a single work stays a candidate', async (t) => {
  const f = await fixture(t, (url) => {
    const post = /^\/posts\/(\d+)\.json$/.exec(url)?.[1];
    if (post) return [200, { id: Number(post), tag_string_artist: '2gong_(9ujin_) 2gong' }];
    const tag = new URL(url, 'http://localhost').searchParams.get('search[name]');
    return [200, [{ id: 237869, name: tag }]];
  });
  const seeded = await f.seed({
    '2gong_(9ujin_)': {
      'D_10704654 2gong_(9ujin_).png': A,
      'D_10704709 2gong_(9ujin_).png': B,
    },
    single: { 'D_10705000 single.png': A },
  });
  const pair = seeded['2gong_(9ujin_)'];
  const single = seeded.single;
  await f.run();
  assert.equal(f.repo.getArtist(pair).status, 'confirmed');
  assert.deepEqual(f.repo.listAccounts(pair).map(({ platform, accountUid }) => [platform, accountUid]),
    [['D', '237869']]);
  assert.equal(f.repo.getArtist(single).status, 'pending_identity');
  assert.deepEqual(f.candidates().map(({ artist_id, account_uid }) => [artist_id, account_uid]),
    [[single, '237869']]);
});

test('1098 D multi-tag works sharing first personal author bind the first author only', async (t) => {
  const f = await fixture(t, (url) => {
    const post = /^\/posts\/(\d+)\.json$/.exec(url)?.[1];
    if (post) return [200, { id: Number(post), tag_string_artist: post === '61' ? 'one two' : 'one' }];
    const tag = new URL(url, 'http://localhost').searchParams.get('search[name]');
    return [200, [{ id: tag === 'one' ? 101 : 102, name: tag }]];
  });
  const { artist } = await f.seed({ artist: { 'D_61 artist.png': A, 'D_62 artist.png': B } });
  await f.run();
  assert.equal(f.repo.getArtist(artist).status, 'confirmed');
  assert.deepEqual(f.repo.listAccounts(artist).map(({ platform, accountUid, binding_origin }) => [platform, accountUid, binding_origin]),
    [['D', '101', 'auto']]);
  assert.deepEqual(f.repo.listAccountsByPlatformUid('D', '102'), []);
  assert.deepEqual(f.candidates(), []);
});
