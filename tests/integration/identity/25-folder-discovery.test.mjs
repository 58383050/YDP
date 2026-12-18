import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { contentKeyOfBytes } from '../../../src/server/library/content-key.js';
import { directArtists } from '../../../src/server/identity/startup-samples.js';
import { A, B, C } from '../library/_fixture.js';
import { writeBinding, denyCandidate, unbindAccount } from '../../../src/server/identity/binding.js';
import { resolveStandardName } from '../../../src/server/identity/names.js';
import { downloadFileName } from '../../../src/server/download/naming.js';
import { toFolderName, replaceArtistName } from '../../../src/server/library/naming.js';

test('25 cached profile aliases and verified P URLs avoid both source searches', async t => {
  const pages = [];
  const searches = [];
  const app = await fixture(t, () => [404, {}], {
    async fetchGet(raw) {
      pages.push(new URL(raw).pathname);
      const rows = [1, 2].map(uid => ({ id: uid + 10, name: 'canonical_' + uid,
        other_names: ['alias_' + uid], urls: [{ url: 'https://www.pixiv.net/users/' + uid }] }));
      return { status: 200, headers: {}, body: JSON.stringify(rows), finalUrl: raw };
    },
    records: { async findDanbooru(pid) { searches.push(pid); return { ok: true, works: [] }; } },
    async searchYandeImages(work) { searches.push(work.id); return []; },
  });
  const ids = await app.seed({ alias_1: { '71 p0 a.jpg': A }, alias_2: { '72 p0 b.jpg': B } });
  for (const uid of [1, 2]) writeBinding(app.repo, { artistId: ids['alias_' + uid], platform: 'P', accountUid: String(uid) });
  await app.run();
  assert.deepEqual(searches, []);
  assert.deepEqual(pages.sort(), ['/artist.json', '/artists.json']);
  for (const artistId of Object.values(ids)) {
    const accounts = app.repo.listAccounts(artistId).filter(row => row.platform !== 'P');
    assert.deepEqual(accounts.map(row => row.platform).sort(), ['D', 'Y']);
    assert.ok(accounts.every(row => row.bindingEvidence.every(item => item.kind !== 'folder_name')));
  }
});

test('25 cached profile survives the next discovery and cannot bind a different P owner', async t => {
  let pages = 0;
  const app = await fixture(t, () => [200, []], {
    async fetchGet(raw) {
      pages++;
      const rows = [1, 2].map(uid => ({ id: uid, name: 'tag_' + uid, other_names: ['alias_' + uid],
        urls: ['https://www.pixiv.net/users/' + uid] }));
      return { status: 200, headers: {}, body: JSON.stringify(rows), finalUrl: raw };
    },
    records: { async findDanbooru() { return { ok: true, works: [] }; } },
  });
  for (const [uid, bytes] of [[1, A], [2, B], [3, C]]) {
    const name = uid === 3 ? 'tag_2' : 'alias_' + uid;
    const id = (await app.seed({ [name]: { [`${uid} p0 a.jpg`]: bytes } }))[name];
    writeBinding(app.repo, { artistId: id, platform: 'P', accountUid: String(uid) });
    await app.run(id);
    assert.equal(app.repo.listAccounts(id).length, uid === 3 ? 1 : 3);
  }
  assert.equal(pages, 2);
});

test('25 #457 folder evidence follows the actual directory, never an account name', async t => {
  const app = await fixture(t, () => [404, {}]);
  const artistId = (await app.seed({ '4kebidayo': {} }))['4kebidayo'];
  const id = app.repo.addCandidate({ artistId, platform: 'Y', accountUid: '21982', displayName: 'ひとり',
    evidence: [{ kind: 'catalog_tag', tag: 'ひとり' }, { kind: 'folder_name', name: 'ひとり' }] });
  assert.deepEqual(app.repo.getCandidate(id).evidence, [{ kind: 'catalog_tag', tag: 'ひとり' }]);
});

test('25 #50 confirmed Y takes precedence over P, unbinding restores P', async t => {
  const { repo } = await fixture(t, () => [404, {}]);
  const artistId = repo.createArtist();
  repo.setCurrentName(artistId, 'ano', 'p');
  writeBinding(repo, { artistId, platform: 'P', accountUid: '20307366', displayName: 'ano' });
  const { account } = writeBinding(repo, { artistId, platform: 'Y', accountUid: '17467', displayName: 'ano_(madoka23)' });
  assert.equal(repo.currentName(artistId), 'ano_(madoka23)');
  assert.equal(resolveStandardName({ p: 'ano', y: 'Y' }, ['P', 'Y']).name, 'Y');
  unbindAccount(repo, account.id);
  assert.equal(repo.currentName(artistId), 'ano');
  assert.equal(repo.currentSourceNames(artistId).y, null);
});

test('25 local names sanitize reserved components and pin author before Y tags', () => {
  assert.equal(toFolderName('CON.txt').localName, '_CON.txt');
  assert.equal(toFolderName('猫\u0000. ').localName, '猫___');
  assert.equal(downloadFileName({ source: 'y', artistName: 'A/B', sourcePid: '71', tags: ['sky', 'A/B'], ext: 'jpg' }),
    'yande.re 71 A_B sky.jpg');
  assert.equal(replaceArtistName('yande.re 71 sky.jpg', { standardName: 'A/B' }), 'yande.re 71 A_B sky.jpg');
});

for (const mode of ['match', 'different owner', 'falsified', 'denied', 'ambiguous', 'occupied', 'revoked']) {
  test('25 renamed P folder checks former Y/D records against the bound owner: ' + mode, async t => {
    const former = '4meart0112';
    const owner = '91870725';
    const url = 'https://www.pixiv.net/users/' + (mode === 'different owner' ? '99' : owner);
    const app = await fixture(t, raw => {
      const { pathname, searchParams } = new URL(raw, app.origin);
      const name = searchParams.get('name') ?? searchParams.get('search[name]');
      const offset = name === 'other_tag' ? 1 : 0;
      if (pathname === '/artist.json' || pathname === '/artists.json') {
        if (name !== former && !offset) return [200, []];
        if (pathname === '/artist.json') return [200, [{ id: 54062 + offset, name, urls: [url] }]];
        return [200, [{ id: 419622 + offset, name }]];
      }
      if (pathname.startsWith('/artists/')) {
        if (mode === 'revoked') repo.setAliasFalsified(old, true);
        return [200, `<a href="${url}">Pixiv</a>`];
      }
      return [404, {}];
    }, { artistLinks: true });
    const { repo, seed, run, requests } = app;
    const { '4ME': artistId } = await seed({ '4ME': { '137762425 p0 4ME.jpg': A, '139223802 p0 4ME.jpg': B } });
    writeBinding(repo, { artistId, platform: 'P', accountUid: owner });
    const old = repo.addName({ artistId, name: former, kind: 'former' });
    if (mode === 'falsified') repo.setAliasFalsified(old, true);
    if (mode === 'occupied') {
      const other = repo.createArtist();
      writeBinding(repo, { artistId: other, platform: 'Y', accountUid: '54062' });
      writeBinding(repo, { artistId: other, platform: 'D', accountUid: '419622' });
    }
    if (mode === 'ambiguous') repo.addName({ artistId, name: 'other_tag', kind: 'former' });
    if (mode === 'denied') denyCandidate(repo, repo.addCandidate({
      artistId, platform: 'Y', accountUid: '54062', displayName: former, evidence: [],
    }));
    await run();
    const added = repo.listAccounts(artistId).filter(account => account.platform !== 'P');
    assert.deepEqual(added.map(account => account.account_uid).sort(),
      mode === 'match' ? ['419622', '54062'] : mode === 'denied' ? ['419622'] : []);
    for (const account of added) {
      assert.equal(account.display_name, former);
      assert.ok(account.bindingEvidence.some(item => item.kind === 'cross_link' && item.url === url));
    }
    assert.equal(requests.some(raw => raw.includes(former)), mode !== 'falsified');
    assert.deepEqual(app.candidates(), []);
  });
}

test('25 D PID lookup starts independently of Y image search for a P-only folder', async t => {
  const seen = [];
  const records = { async findDanbooru(pid) {
    seen.push('D' + pid);
    return { ok: true, outcome: 'ok', works: [] };
  } };
  const app = await fixture(t, () => [200, []], { records, searchYandeImages: async work => {
    seen.push('Y' + work.id);
    return [];
  } });
  const { artist } = await app.seed({ artist: { '61 p0 artist.jpg': A, '62 p0 artist.jpg': B } });
  writeBinding(app.repo, { artistId: artist, platform: 'P', accountUid: '610' });
  await app.run();
  assert.ok(seen.includes('Y62') && seen.indexOf('D61') >= 0 && seen.indexOf('D61') < seen.indexOf('Y62'), seen.join());
});

test('25 a settled P artist starts D while an unrelated P-only Y review is still searching', async t => {
  const seen = [];
  const records = { async findDanbooru(pid) {
    seen.push('D' + pid);
    return { ok: true, outcome: 'ok', works: [] };
  } };
  const app = await fixture(t, () => [200, []], { records, searchYandeImages: async work => {
    seen.push('Y' + work.id);
    return [];
  } });
  const { waiting, ready } = await app.seed({ waiting: { '81 p0 waiting.jpg': A, '82 p0 waiting.jpg': B },
    ready: { '61 p0 ready.jpg': C } });
  writeBinding(app.repo, { artistId: waiting, platform: 'P', accountUid: '810' });
  writeBinding(app.repo, { artistId: ready, platform: 'P', accountUid: '610' });
  app.repo.addCandidate({ artistId: waiting, platform: 'Y', accountUid: '710', displayName: 'waiting', evidence: [] });
  await app.run();
  assert.ok(seen.includes('Y82') && seen.indexOf('D61') >= 0 && seen.indexOf('D61') < seen.indexOf('Y82'), seen.join());
});

test('25 tomid continues past an unresolved author to two independent Y signatures', async t => {
  const indexed = { ready: Promise.resolve(false) };
  const f = await fixture(t, raw => {
    const url = new URL(raw, f.origin);
    if (url.pathname === '/artist.json') return [200, [{ id: 44556, name: 'tomid' }]];
    const n = Number(url.searchParams.get('tags').match(/\d+/)[0]) % 100;
    if (n === 63) return [200, []];
    return [200, { posts: [{ id: n + 100, tags: 'tomid', source: 'https://www.pixiv.net/artworks/' + n }],
      tags: { tomid: n === 61 ? 'general' : 'artist' } }];
  }, { crossSource: true, indexed });
  const { tomid } = await f.seed({ tomid: {
    '61 p0 tomid.jpg': A, '62 p0 tomid.jpg': B, '63 p0 tomid.jpg': C, '64 p0 tomid.jpg': Buffer.concat([A, B]),
  } });
  writeBinding(f.repo, { artistId: tomid, platform: 'P', accountUid: '35738228' });
  const id = f.repo.addCandidate({ artistId: tomid, platform: 'Y', accountUid: '44556', displayName: 'tomid',
    evidence: [{ kind: 'local_work_candidate', source: 'P', workId: '62', url: f.origin + '/post/show/162' }] });
  indexed.direct = await directArtists(f.repo, f.services.repo, [tomid]);
  // A third initial sample has no hit, so the fourth PID is required.
  await f.run();
  assert.equal(f.repo.getCandidate(id).status, 'confirmed');
  assert.ok(f.requests.some(r => r.includes('*64*')));
});

for (const mode of ['same owner', 'different owner', 'no link', 'denied']) {
  test('25 circle folder exact records require independent Pixiv ownership: ' + mode, async t => {
    const name = 'niliu_chahui';
    const uid = mode === 'different owner' ? 99 : 50258193;
    const urls = mode === 'no link' ? [] : ['https://www.pixiv.net/users/' + uid];
    const f = await fixture(t, raw => {
      const url = new URL(raw, f.origin);
      if (url.pathname === '/artist.json' && url.searchParams.get('name') === 'sarena') {
        return [200, [{ id: 41950, name: 'sarena' }]];
      }
      if (url.pathname === '/artist.json') return [200, [{ id: 27459, name, urls }]];
      if (url.pathname === '/artists.json') return [200, [{ id: 142920, name, urls: [] }]];
      if (url.searchParams.get('tags') === 'id:1131428') {
        return [200, { posts: [{ id: 1131428, tags: name + ' sarena' }], tags: { [name]: 'circle', sarena: 'artist' } }];
      }
      if (url.pathname === '/post.json') return [200, { posts: [{ id: 1191742, tags: name }], tags: { [name]: 'circle' } }];
      if (url.pathname.startsWith('/ajax/illust/')) return [200, { error: false, body: { id: 81281324, userId: 50258193 } }];
      if (url.pathname.startsWith('/ajax/user/')) return [200, { error: false, body: { userId: uid } }];
      return [404, {}];
    }, { artistLinks: true });
    const artistId = (await f.seed({ [name]: { '81281324 p0 niliu_chahui.jpg': A,
      'yande.re 1131428 x.jpg': C, 'yande.re 1191742 x.jpg': B } }))[name];
    denyCandidate(f.repo, f.repo.addCandidate({
      artistId, platform: 'Y', accountUid: '41950', displayName: 'sarena', evidence: [],
    }));
    if (mode === 'denied') denyCandidate(f.repo, f.repo.addCandidate({
      artistId, platform: 'Y', accountUid: '27459', displayName: name, evidence: [],
    }));
    await f.run();
    const accounts = () => f.repo.listAccounts(artistId).map(a => a.platform).sort();
    assert.deepEqual(accounts(), mode === 'same owner' ? ['P', 'Y'] : ['P']);
    assert.ok(f.candidates().some(c => c.platform === 'D' && c.account_uid === '142920'));
    assert.equal(f.candidates().some(c => c.platform === 'Y'), ['different owner', 'no link'].includes(mode));
    await f.run();
    assert.deepEqual(accounts(), mode === 'same owner' ? ['P', 'Y'] : ['P']);
  });
}




test('25 exact D folder catalogue needs two distinct local hashes and verified signatures', async t => {
  const name = 'meion';
  const posts = [A, B].map((bytes, i) => ({ id: 90 + i, md5: contentKeyOfBytes(bytes), tag_string_artist: name }));
  const f = await fixture(t, raw => {
    const { pathname } = new URL(raw, f.origin);
    if (pathname === '/artists.json') return [200, [{ id: 154307, name }]];
    if (pathname === '/posts.json') return [200, posts];
    if (pathname.startsWith('/posts/')) return [200, posts.find(p => pathname === '/posts/' + p.id + '.json')];
    return [404, {}];
  }, { artistLinks: true, crossSource: true });
  const { meion } = await f.seed({ meion: { '61 p0 meion.jpg': A, '62 p0 meion.jpg': B } });
  writeBinding(f.repo, { artistId: meion, platform: 'P', accountUid: '5271609' });
  await f.run();
  const d = f.repo.listAccounts(meion).find(a => a.platform === 'D');
  assert.equal(d?.account_uid, '154307');
  assert.equal(d.bindingEvidence.filter(e => e.kind === 'local_work_author').length, 2);
});

test('25 mixed unbound folder runs before unrelated bound history', async t => {
  const f = await fixture(t, raw => {
    if (raw.startsWith('/ajax/illust/')) return [200, { error: false, body: { id: 61, userId: 610 } }];
    return [404, {}];
  });
  const { first } = await f.seed({ first: { 'yande.re 91 first.jpg': A } });
  writeBinding(f.repo, { artistId: first, platform: 'Y', accountUid: '719' });
  await f.seed({ mixed: { '61 p0 mixed.jpg': B, 'yande.re 92 mixed.jpg': C } });
  await f.run();
  assert.ok(!f.requests[0].includes('id%3A91'));
});

test('25 a weak name cannot bootstrap Pixiv on restart without a local author', async t => {
  const f = await fixture(t, raw => {
    if (raw.startsWith('/artist.json')) return [200, [{ id: 27459, name: 'circle', urls: ['https://www.pixiv.net/users/50258193'] }]];
    if (raw.startsWith('/ajax/user/')) return [200, { error: false, body: { userId: 50258193 } }];
    return [404, {}];
  }, { artistLinks: true });
  const { circle } = await f.seed({ circle: { 'yande.re 91 circle.jpg': A } });
  await f.run();
  await f.run();
  assert.deepEqual(f.repo.listAccounts(circle), []);
  assert.deepEqual(f.candidates().map(c => c.account_uid), ['27459']);
});
