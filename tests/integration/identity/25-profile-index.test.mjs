import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { createProfileCache } from '../../../src/server/identity/profile-cache.js';
import { firstPartySources } from '../../../src/server/platform/firstparty.js';
import { DatabaseSync } from 'node:sqlite';
import { A } from '../library/_fixture.js';
import { writeBinding, unbindAccount } from '../../../src/server/identity/binding.js';
import { toFolderName, replaceArtistName, buildYandereFileName } from '../../../src/server/library/naming.js';

test('592 clean device names and preserve multiword author on repeat rename', () => {
  assert.equal(toFolderName('LPT².txt').localName, '_LPT².txt');
  assert.equal(toFolderName('CONIN$').localName, '_CONIN$');
  const file = 'yande.re 7 Old Artist cat.png';
  const renamed = replaceArtistName(file, { oldNames: ['Old Artist'], standardName: 'New/ Artist' });
  assert.equal(renamed, 'yande.re 7 New__Artist cat.png');
  assert.equal(replaceArtistName(renamed, { standardName: 'New/ Artist' }), null);
  assert.ok(Buffer.byteLength(buildYandereFileName({ work: '7', tags: ['猫', '絵'.repeat(100)], ext: 'png' })) <= 240);
});

test('25 denied Y cannot bridge to D and failed pagination waits for another run', async context => {
  let limited = 0;
  const app = await fixture(context, () => [200, []], {
    records: { async findDanbooru() { return { ok: true, works: [] }; } },
    async fetchGet(raw) {
      const yande = new URL(raw).pathname === '/artist.json';
      if (!yande && limited++ === 0) return { status: 429 };
      const urls = ['https://x.com/bridge'];
      if (yande) urls.push('https://www.pixiv.net/users/111');
      return { status: 200, body: JSON.stringify([{ id: 42, name: 'other', urls }]) };
    },
  });
  const id = app.repo.createArtist();
  writeBinding(app.repo, { artistId: id, platform: 'P', accountUid: '111' });
  app.repo.setCandidateStatus(app.repo.addCandidate({ artistId: id, platform: 'Y', accountUid: '42' }), 'denied');
  await app.run();
  assert.equal(limited, 1);
  await app.run();
  assert.equal(limited, 2);
  assert.deepEqual(app.repo.listAccounts(id).map(row => row.platform), ['P']);
});

for (const urls of [[], ['https://www.pixiv.net/users/111']]) test('562 rediscovery re-elects an already bound Y profile over a stale P current name, links=' + urls.length, async context => {
  const app = await fixture(context, () => [200, []], {
    records: { async findDanbooru() { return { ok: true, works: [] }; } },
    async fetchGet(raw) {
      const rows = new URL(raw).pathname === '/artist.json'
        ? [{ id: 10, name: 'verified_y', urls }] : [];
      return { status: 200, body: JSON.stringify(rows) };
    },
  });
  const { artist } = await app.seed({ artist: {} });
  writeBinding(app.repo, { artistId: artist, platform: 'P', accountUid: '111', displayName: 'artist' });
  writeBinding(app.repo, { artistId: artist, platform: 'Y', accountUid: '10', displayName: 'verified_y' });
  app.repo.setCurrentName(artist, 'artist', 'p');
  await app.run(artist);
  assert.equal(app.repo.currentName(artist), 'verified_y');
});

test('25 managed ano elects confirmed Y and restores P', async context => {
  const { repo, seed } = await fixture(context, () => [404, {}]);
  const { ano } = await seed({ ano: {} });
  writeBinding(repo, { artistId: ano, platform: 'P', accountUid: '20307366', displayName: 'ano' });
  const { account } = writeBinding(repo, { artistId: ano, platform: 'Y', accountUid: '17467', displayName: 'ano_(madoka23)' });
  assert.equal(repo.currentName(ano), 'ano_(madoka23)');
  assert.equal(repo.managedFolderName(ano), 'ano');
  unbindAccount(repo, account.id);
  assert.equal(repo.currentName(ano), 'ano');
});

test('25 exact empty folder uses local canonical name without a second HTTP lookup', async context => {
  const app = await fixture(context, () => [404, {}], {
    artistLinks: true,
    records: { async findDanbooru() { return { ok: true, works: [] }; } },
    async fetchGet() { return { status: 200, body: JSON.stringify([{ id: 10, name: 'artist', other_names: ['alias'] }]) }; },
  });
  const { artist } = await app.seed({ artist: {} });
  await app.run();
  assert.deepEqual(app.requests, []);
  assert.deepEqual(app.repo.listAccounts(artist).map(row => row.platform), ['Y']);
});

test('25 completed background pages revisit artists missed during cold startup', async context => {
  const app = await fixture(context, () => [200, []], {
    records: { async findDanbooru() { return { ok: true, works: [] }; } },
    async fetchGet(raw) {
      const url = new URL(raw);
      const page = Number(url.searchParams.get('page'));
      if (page === 3) await new Promise(resolve => setTimeout(resolve, 80));
      const rows = url.pathname === '/artists.json' ? [] : page <= 2
        ? Array.from({ length: 25 }, (_, index) => ({ id: page * 100 + index, name: 'a' + index }))
        : [{ id: 777, name: 'late', urls: ['https://www.pixiv.net/users/777'] }];
      return { status: 200, body: JSON.stringify(rows) };
    },
  });
  const artistId = app.repo.createArtist();
  writeBinding(app.repo, { artistId, platform: 'P', accountUid: '777' });
  await app.run();
  assert.equal(app.repo.currentSourceNames(artistId).y, 'late');
});

test('25 incomplete refresh retains last complete generation and resumes at the failed page', async context => {
  const db = new DatabaseSync(':memory:');
  context.after(() => db.close());
  const load = createProfileCache(db);
  const reply = rows => ({ status: 200, body: JSON.stringify(rows) });
  const index = await load(() => reply([{ id: 1, name: 'original' }]), 2);
  db.exec("UPDATE artist_profile_sync SET refreshed=0 WHERE site='Y'");
  await load(() => assert.fail('stale data must be served locally'), 2);
  await load((site, path) => path.endsWith('page=1') ? reply(Array.from({ length: 25 }, (_, index) =>
    ({ id: index + 10, name: 'alias_' + index, alias_id: 99 }))) : { status: 429 }, Infinity, () => {});
  assert.equal(index.byName('original').length, 2);
  assert.deepEqual(index.byName('alias_0'), []);
  const paths = [];
  const restored = await createProfileCache(db)((site, path) => {
    paths.push(path);
    return reply([{ id: 99, name: 'canonical', urls: ['https://x.com/test'] }]);
  }, Infinity);
  assert.deepEqual(paths, ['/artist.json?limit=25&page=2']);
  assert.equal(restored.byName('alias_0')[0].name, 'canonical');
  assert.equal(restored.byName('original').length, 1);
});

test('25 bound Y profile supplies the unique D link without requiring a Pixiv account', async context => {
  const app = await fixture(context, () => [200, []], {
    records: { async findDanbooru() { return { ok: true, works: [] }; } },
    async fetchGet(raw) {
      const site = new URL(raw).pathname === '/artist.json' ? 'Y' : 'D';
      return { status: 200, body: JSON.stringify([{ id: site === 'Y' ? 10 : 20, name: site, urls: ['https://x.com/Test'] }]) };
    },
  });
  const id = app.repo.createArtist();
  writeBinding(app.repo, { artistId: id, platform: 'Y', accountUid: '10', displayName: 'Y' });
  await app.run(id);
  assert.deepEqual(app.repo.listAccounts(id).map(row => row.account_uid), ['10', '20', 'test']);
});

test('25 historical #457 is filtered on both reads without rewriting storage', async context => {
  const { repo, seed, db } = await fixture(context, () => [404, {}]);
  const { artist } = await seed({ artist: {} });
  const id = repo.addCandidate({ artistId: artist, platform: 'Y', accountUid: '21982' });
  const raw = JSON.stringify([{ kind: 'folder_name', name: 'ひとり' }]);
  db.prepare('UPDATE binding_candidate SET evidence=? WHERE id=?').run(raw, id);
  assert.deepEqual(repo.getCandidate(id).evidence, []);
  assert.deepEqual(repo.listArtistCandidates(artist)[0].evidence, []);
  assert.equal(db.prepare('SELECT evidence FROM binding_candidate WHERE id=?').get(id).evidence, raw);
});

for (const shared of [false, true]) test('25 paged Y alias links D through X, shared=' + shared, async context => {
  const pages = [];
  const fields = [];
  const app = await fixture(context, () => [200, []], {
    records: { async findDanbooru() { return { ok: true, works: [] }; } },
    async fetchGet(raw) {
      const url = new URL(raw);
      const page = url.searchParams.get('page');
      if (url.pathname === '/artists.json') fields.push(url.searchParams.get('only'));
      pages.push(url.pathname + page);
      const urls = ['https://twitter.com/Artist/media', 'https://www.pixiv.net/member.php?id=91870725',
        'https://bsky.app/profile/artist.test', 'https://skeb.jp/@artist', 'https://misskey.io/@artist',
        'https://pawoo.net/@artist', 'https://artist.artstation.com', 'https://artist.deviantart.com',
        'https://artist.tumblr.com', 'https://artist.newgrounds.com', 'https://space.bilibili.com/11',
        'https://weibo.com/u/12', 'https://artist.lofter.com', 'https://example.org/artist?q=1'];
      const rows = url.pathname === '/artists.json' ? (shared ? [1, 2] : [1]).map(id => ({ id, name: 'alias_d' + id, urls: [{ url: 'https://x.com/artist' }] }))
        : page === '1' ? Array.from({ length: 25 }, (_, index) => ({ id: index + 1, name: 'other' + index }))
        : [{ id: 54062, name: '4meart0112', other_names: ['4ME'], urls }];
      return { status: 200, body: JSON.stringify(rows), finalUrl: raw };
    },
  });
  const { '4ME': artistId } = await app.seed({ '4ME': { '71 p0 a.jpg': A } });
  writeBinding(app.repo, { artistId, platform: 'P', accountUid: '91870725' });
  await app.run();
  assert.ok(pages.includes('/artist.json2'));
  assert.deepEqual(fields, ['id,name,other_names,urls,url_string']);
  assert.deepEqual(app.repo.listAccounts(artistId).map(row => row.platform).sort(),
    [...firstPartySources, ...(shared ? ['P', 'Y'] : ['D', 'P', 'Y'])].sort());
  assert.equal(app.db.prepare("SELECT count(*) AS total FROM artist_profile_key WHERE kind='url' AND site='Y'").get().total, 14);
  assert.equal(app.db.prepare("SELECT count(DISTINCT lookup) AS total FROM artist_profile_key WHERE kind='url' AND site='Y'").get().total, 13);
});

test('25 #50 conflicting names cannot hide a verified former D profile or force Y', async context => {
  const app = await fixture(context, () => [200, []], {
    records: { async findDanbooru() { return { ok: true, works: [] }; } },
    async fetchGet(raw) {
      const profile = (id, name, owner) => ({ id, name, urls: ['https://www.pixiv.net/users/' + owner] });
      const rows = new URL(raw).pathname === '/artist.json' ? [profile(17467, 'ano', 236373)]
        : [profile(87858, 'ano', 699442), profile(307486, 'ano_(madoka23)', 20307366)];
      return { status: 200, body: JSON.stringify(rows) };
    },
  });
  const { ano } = await app.seed({ ano: { '81 p0 ano.jpg': A } });
  const { repo } = app;
  repo.addName({ artistId: ano, name: 'ano_(madoka23)', kind: 'former' });
  writeBinding(repo, { artistId: ano, platform: 'P', accountUid: '20307366', displayName: 'ano' });
  for (const [platform, accountUid] of [['Y', '17467'], ['D', '87858']]) {
    repo.addCandidate({ artistId: ano, platform, accountUid, displayName: 'ano', evidence: [{ kind: 'folder_name', name: 'ano' }] });
  }
  await app.run();
  assert.deepEqual(repo.listAccounts(ano).map(row => row.account_uid), ['20307366', '307486']);
  assert.equal(repo.currentName(ano), 'ano_(madoka23)');
  assert.equal(repo.currentSourceNames(ano).y, null);
});
