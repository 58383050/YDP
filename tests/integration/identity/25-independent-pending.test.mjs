import test from 'node:test';
import assert from 'node:assert/strict';
import { A, B, C } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { writeBinding } from '../../../src/server/identity/binding.js';

const uid = '21446974';
for (const duplicate of [false, true]) {
  test('25 / 1098 #60 first P scan replaces unavailable PID, duplicate content=' + duplicate, async t => {
    const f = await fixture(t, raw => {
      const id = Number(raw.split('/').at(-1));
      if (id === 110927410 || id === 114173969) return [404, {}];
      return [200, { error: false, body: { id, userId: 29432311, userName: 'あさぴ' } }];
    });
    const { asashin } = await f.seed({ asashin: {
      '100140480 p0 asashin.jpg': A,
      '110927410 p0 asashin.jpg': B,
      '110927410 p1 asashin.jpg': C,
      '114173969 p0 asashin.jpg': Buffer.concat([A, C]),
      '114418055 p0 asashin.jpg': duplicate ? A : Buffer.concat([A, B]),
      '123587519 p0 asashin.jpg': duplicate ? A : Buffer.concat([B, C]),
    } });
    await f.run();
    const account = f.repo.listAccounts(asashin).find(a => a.platform === 'P');
    if (duplicate) {
      assert.equal(account, undefined);
      assert.equal(f.candidates().find(c => c.platform === 'P').status, 'pending');
    } else {
      assert.equal(account?.account_uid, '29432311');
      assert.deepEqual(account.bindingEvidence.map(e => e.workId), ['100140480', '114418055']);
      assert.deepEqual(f.candidates(), []);
    }
    const ids = f.requests.filter(raw => raw.startsWith('/ajax/illust/')).map(raw => raw.split('/').at(-1));
    assert.deepEqual(ids, ['100140480', '110927410', '114173969', '114418055', ...(duplicate ? ['123587519'] : [])]);
  });
}

function station(raw) {
  const { pathname, searchParams } = new URL(raw, 'http://localhost');
  if (pathname.startsWith('/ajax/illust/')) {
    return [200, { error: false, body: { id: Number(pathname.split('/').at(-1)), userId: Number(uid), userName: '檸檬鷄' } }];
  }
  if (pathname === '/post.json') {
    const id = Number(searchParams.get('tags').slice(3));
    return id === 61 ? [404, {}] : [200, { posts: [{ id, tags: 'artist' }], tags: { artist: 'artist' } }];
  }
  if (pathname.startsWith('/posts/')) {
    const id = Number(pathname.match(/\d+/)[0]);
    return id === 61 ? [404, {}] : [200, { id, tag_string_artist: 'artist' }];
  }
  return [200, [{ id: Number(uid), name: 'artist' }]];
}

function check(f, artist, platform, ids) {
  const account = f.repo.listAccounts(artist).find(a => a.platform === platform);
  assert.equal(account?.account_uid, uid);
  assert.equal(account.binding_origin, 'auto');
  assert.deepEqual(account.bindingEvidence.filter(e => e.kind === 'local_work_author').map(e => e.workId).sort(), ids);
}

for (const platform of ['P', 'Y', 'D']) {
  test('25 / 1098 ' + platform + ' two current works survive an unrelated unavailable sample', async t => {
    const f = await fixture(t, raw => raw === '/ajax/illust/61' ? [404, {}] : station(raw));
    const files = Object.fromEntries([A, B, C].map((bytes, i) => [
      { P: (61 + i) + ' p0 artist.jpg', Y: 'yande.re ' + (61 + i) + ' artist.jpg', D: 'D_' + (61 + i) + ' artist.jpg' }[platform],
      bytes,
    ]));
    const { artist } = await f.seed({ artist: files });
    const id = f.repo.addCandidate({ artistId: artist, platform, accountUid: uid, displayName: 'artist', evidence: [] });
    await f.run();
    check(f, artist, platform, ['62', '63']);
    assert.equal(f.repo.getCandidate(id).status, 'confirmed');
  });
}

for (const duplicate of [false, true]) {
  test('25 / 551 #32 pending P during Y retry, duplicate content=' + duplicate, async t => {
    let retry = true;
    const f = await fixture(t, raw => {
      if (raw.startsWith('/post.json') && retry) return [503, {}];
      return station(raw);
    }, { wait: async () => {
      retry = false;
      assert.equal(f.repo.getCandidate(id).status, duplicate ? 'pending' : 'confirmed');
      if (!duplicate) check(f, artist, 'P', ids);
    } });
    const ids = ['133363124', '144556293'];
    const { artist } = await f.seed({ artist: {
      '133363124 p0 artist.jpg': A, '144556293 p0 artist.jpg': duplicate ? A : B, 'yande.re 1261058 artist.jpg': C,
    } });
    writeBinding(f.repo, { artistId: artist, platform: 'Y', accountUid: '53898', displayName: 'akipopopopoon' });
    const id = f.repo.addCandidate({ artistId: artist, platform: 'P', accountUid: uid, displayName: '檸檬鷄',
      evidence: ids.map(workId => ({ kind: 'local_work_candidate', source: 'P', workId, url: f.origin + '/artworks/' + workId })) });
    await f.run();
    assert.equal(retry, false);
    assert.equal(f.repo.getCandidate(id).status, 'confirmed');
    assert.equal(f.repo.listAccounts(artist).filter(a => a.platform === 'P').length, 1);
  });
}

test('25 / 1098 #38 first discovery combines direct works, repeated targets and a profile during a backlink retry', async t => {
  let waited = false;
  const f = await fixture(t, raw => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/post.json') {
      const id = Number(url.searchParams.get('tags').slice(3));
      if (id === 73 && !waited) return [503, {}];
      return [200, { posts: [{ id, tags: 'allenes', source: 'https://www.pixiv.net/artworks/102848908' }],
        tags: { allenes: 'artist' } }];
    }
    if (url.pathname === '/artist.json') {
      return [200, [{ id: 23295, name: 'allenes', urls: [{ url: 'https://www.pixiv.net/users/8217405' }] }]];
    }
    if (url.pathname === '/artist/show/23295') return [200, '<html></html>', { 'content-type': 'text/html' }];
    if (url.pathname.startsWith('/ajax/user/')) return [200, { error: false, body: { userId: 8217405, name: 'アレンス' } }];
    return [200, { error: false, body: { id: Number(url.pathname.split('/').at(-1)), userId: 8217405 } }];
  }, { artistLinks: true, wait: async () => {
    waited = true;
    const account = f.repo.listAccounts(artist).find(a => a.platform === 'P');
    assert.equal(account?.account_uid, '8217405');
    assert.ok(account.bindingEvidence.some(e => e.kind === 'homepage_link'));
    assert.deepEqual(account.bindingEvidence.filter(e => e.kind === 'local_work_author').map(e => e.workId).sort(),
      ['102848908', '110498461', '71', '72']);
  } });
  const { artist } = await f.seed({ artist: {
    '102848908 p1 artist.jpg': A, '110498461 p0 artist.png': B,
    'yande.re 71 allenes.jpg': C, 'yande.re 72 allenes.jpg': Buffer.concat([A, B]),
    'yande.re 73 allenes.jpg': Buffer.concat([B, A]),
  } });
  writeBinding(f.repo, { artistId: artist, platform: 'Y', accountUid: '23295', displayName: 'allenes' });
  await f.run();
  assert.equal(waited, true);
  assert.deepEqual(f.candidates(), []);
});
