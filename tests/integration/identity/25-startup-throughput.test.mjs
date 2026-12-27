import test from 'node:test';
import assert from 'node:assert/strict';
import { A, B, C } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { directArtists } from '../../../src/server/identity/startup-samples.js';
import { contentKeyOfBytes } from '../../../src/server/library/content-key.js';

function files(name, base) {
  return Object.fromEntries([A, B, C].map((bytes, i) => [`${base + i} p0 ${name}.jpg`, bytes]));
}

function pending(f, artistId, ids, uid = '710') {
  return f.repo.addCandidate({ artistId, platform: 'Y', accountUid: uid, displayName: 'author',
    evidence: ids.map(id => ({ kind: 'local_work_candidate', source: 'P', workId: String(id),
      url: f.origin + '/post/show/' + (id + 100) })) });
}

function station(raw, conflict) {
  const url = new URL(raw, 'http://localhost');
  if (url.pathname === '/artist.json') {
    const name = url.searchParams.get('name');
    return [200, [{ id: name === 'author' ? 710 : 711, name }]];
  }
  const tags = url.searchParams.get('tags');
  const n = Number(tags.match(/\d+/)[0]);
  const id = tags.startsWith('source:') ? n + 100 : n;
  const name = conflict && id === 163 ? 'other' : 'author';
  return [200, { posts: [{ id, tags: name, source: 'https://www.pixiv.net/artworks/' + (id - 100) }],
    tags: { [name]: 'artist' } }];
}

for (const conflict of [false, true]) {
  test('25 restart checks two historical anchors before a throttled long tail, third conflicts=' + conflict, async t => {
    const indexed = { ready: Promise.resolve(false) };
    const f = await fixture(t, raw => raw.includes('source%3A*81*')
      ? [429, {}, { 'Retry-After': '90' }] : station(raw, conflict), { crossSource: true, indexed });
    const { tail, ready } = await f.seed({ tail: files('tail', 81), ready: files('ready', 61) });
    const first = pending(f, tail, [81, 81], '712');
    const target = pending(f, ready, [61, 62]);
    indexed.direct = await directArtists(f.repo, f.services.repo, new Set([tail, ready]));
    await f.run();
    const authors = f.requests.filter(raw => raw.startsWith('/artist.json')).length;
    const status = f.repo.getCandidate(target).status;
    t.diagnostic(JSON.stringify({ requests: f.requests.length, authors, status, events: f.events.length }));
    assert.equal(status, conflict ? 'pending' : 'confirmed');
    assert.equal(f.repo.getCandidate(first).status, 'pending');
    assert.equal(f.events.length, conflict ? 0 : 1);
    assert.equal(authors, conflict ? 2 : 1);
    assert.equal(f.requests.length, 7 + authors);
    assert.deepEqual(f.repo.listAccounts(ready).filter(row => row.platform === 'Y')
      .map(row => [row.account_uid, row.binding_origin]), conflict ? [] : [['710','auto']]);
    assert.match(f.requests.at(-1), /source%3A\*81\*/);
  });
}

test('25 serial Y verification reads all three works and resolves a repeated author once', async t => {
  const indexed = { ready: Promise.resolve(false) };
  const f = await fixture(t, raw => station(raw, false), { crossSource: true, indexed });
  const { artist } = await f.seed({ artist: files('artist', 61) });
  const target = pending(f, artist, [61]);
  indexed.direct = await directArtists(f.repo, f.services.repo, f.repo.pendingArtistIds());
  await f.run();
  assert.equal(f.repo.getCandidate(target).status, 'confirmed');
  assert.equal(f.requests.filter(raw => raw.startsWith('/post.json')).length, 6);
  assert.equal(f.requests.length, 7);
});

test('25 successful IQDB results are reused across stages, errors are queried again', async t => {
  const uploads = [];
  const iqdb = { id: 'iqdb', async query({ path }) {
    const id = path.match(/(\d+) p0/)[1];
    uploads.push(id);
    return { status: id === '62' ? 'error' : 'ok', candidates: [] };
  } };
  const f = await fixture(t, raw => raw.startsWith('/ajax/')
    ? [200, { error: false, body: { id: Number(raw.split('/').at(-1)), userId: 610 } }]
    : [200, []], { crossSource: true, searchSources: [iqdb], searchYandeImages: undefined });
  const { artist } = await f.seed({ artist: files('artist', 61) });
  const target = pending(f, artist, [61]);
  await f.run();
  assert.equal(f.repo.getCandidate(target).status, 'pending');
  assert.deepEqual(uploads, ['61', '62', '63', '62']);
});

test('25 finish the current IQDB hit before the next Y source can pause the queue', async t => {
  const indexed = { ready: Promise.resolve(false) };
  const uploads = [];
  const f = await fixture(t, raw => {
    if (raw.includes('source%3A*61*')) return [200, []];
    if (raw.includes('source%3A*62*')) return [429, {}, { 'Retry-After': '90' }];
    if (raw.startsWith('/artist.json')) return station(raw, false);
    return [200, { posts: [{ id: 161, tags: 'author', md5: contentKeyOfBytes(A) }], tags: { author: 'artist' } }];
  }, { indexed, crossSource: true, searchYandeImages: async ({ id }) => {
    uploads.push(id);
    return ['161'];
  } });
  const { artist } = await f.seed({ artist: files('artist', 61) });
  const target = pending(f, artist, [61, 62]);
  indexed.direct = await directArtists(f.repo, f.services.repo, f.repo.pendingArtistIds());
  await f.run();
  assert.equal(f.repo.getCandidate(target).status, 'pending');
  assert.deepEqual(uploads, ['61']);
  assert.deepEqual(f.requests.map(raw => new URL(raw, f.origin).searchParams.get('tags')),
    ['source:*61*', 'id:161', null, 'source:*62*']);
});

test('25 after Retry-After a previously empty search can supply the second independent work', async t => {
  const waits = [];
  const uploads = [];
  const iqdb = { id: 'iqdb', async query({ path }) {
    const id = path.match(/(\d+) p0/)[1];
    uploads.push(id);
    return { status: 'ok', candidates: waits.length ? [{ workId: String(Number(id) + 100) }] : [] };
  } };
  const f = await fixture(t, raw => {
    if (raw.startsWith('/ajax/')) return [200, { error: false, body: { id: Number(raw.split('/').at(-1)), userId: 610 } }];
    if (raw.includes('source%3A*62*') && !waits.length) return [429, {}, { 'Retry-After': '90' }];
    if (raw.includes('source%3A')) return [200, []];
    if (raw.startsWith('/artist.json')) return station(raw, false);
    const id = Number(new URL(raw, f.origin).searchParams.get('tags').slice(3));
    return [200, { posts: [{ id, tags: 'author', md5: contentKeyOfBytes(id === 161 ? A : B) }],
      tags: { author: 'artist' } }];
  }, { crossSource: true, searchSources: [iqdb], searchYandeImages: undefined,
    wait: async ms => { waits.push(ms); assert.equal(waits.length, 1); } });
  const { artist } = await f.seed({ artist: { '61 p0 artist.jpg': A, '62 p0 artist.jpg': B } });
  const target = pending(f, artist, [61]);
  await f.run();
  assert.deepEqual(waits, [90000]);
  assert.equal(f.repo.getCandidate(target).status, 'confirmed');
  assert.deepEqual(uploads, ['61', '61', '62']);
});
