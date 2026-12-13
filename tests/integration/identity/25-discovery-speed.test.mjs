import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { A, B, C } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { contentKeyOfBytes } from '../../../src/server/library/content-key.js';
import { directArtists } from '../../../src/server/identity/startup-samples.js';

async function seed(f, indexed) {
  const { artist } = await f.seed({ artist: {
    '61 p0 artist.jpg': A, '62 p0 artist.jpg': B, '63 p0 artist.jpg': C,
  } });
  const pending = f.repo.addCandidate({ artistId: artist, platform: 'Y', accountUid: '710',
    displayName: 'author', evidence: [{ kind: 'local_work_candidate', source: 'P', workId: '61',
      url: f.origin + '/post/show/71' }] });
  if (indexed) indexed.direct = await directArtists(f.repo, f.services.repo, f.repo.pendingArtistIds());
  return pending;
}

function station(raw, conflict = false) {
  const url = new URL(raw, 'http://localhost');
  if (url.pathname === '/artist.json') {
    const name = url.searchParams.get('name');
    return [200, [{ id: name === 'author' ? 710 : 711, name }]];
  }
  if (url.pathname.startsWith('/ajax/')) {
    return [200, { error: false, body: { id: Number(url.pathname.split('/').at(-1)), userId: 610, userName: 'p' } }];
  }
  const tags = url.searchParams.get('tags');
  if (tags.startsWith('source:')) return [200, []];
  const id = Number(tags.slice(3));
  const name = conflict && id === 73 ? 'other' : 'author';
  return [200, { posts: [{ id, tags: name, md5: contentKeyOfBytes([A, B, C][id - 71]) }],
    tags: { [name]: 'artist' } }];
}

for (const conflict of [false, true]) {
  test('25 IQDB overlaps independent Y verification, all three anchors arbitrate, conflict=' + conflict, async t => {
    const indexed = { ready: Promise.resolve(false) };
    let active = 0;
    let overlap = false;
    const f = await fixture(t, raw => station(raw, conflict), {
      indexed, crossSource: true, searchYandeImages: async ({ id }) => {
        assert.equal(++active, 1);
        const reads = f.clientFor('Y').fetchPostTags.mock;
        const before = reads.callCount();
        await setImmediate();
        overlap ||= reads.callCount() > before;
        active--;
        return [String(Number(id) + 10)];
      },
    });
    const pending = await seed(f, indexed);
    await f.run();
    const authors = f.requests.filter(r => r.startsWith('/artist.json'));
    t.diagnostic(JSON.stringify({ requests: f.requests.length, authors, overlap }));
    assert.equal(f.repo.getCandidate(pending).status, conflict ? 'pending' : 'confirmed');
    assert.equal(f.requests.length - authors.length, 6);
    assert.equal(authors.length, conflict ? 2 : 1);
    assert.equal(overlap, true);
  });
}

test('25 unresolved direct and full stages share successful IQDB searches but not errors', async t => {
  const uploads = [];
  const iqdb = { id: 'iqdb', async query({ path }) {
    const pid = Number(path.match(/(\d+) p0/)[1]);
    uploads.push(pid);
    if (pid === 62) return { status: 'error', candidates: [] };
    return { status: 'ok', candidates: pid === 61 ? [{ workId: '71' }] : [] };
  } };
  const f = await fixture(t, raw => station(raw), {
    crossSource: true, searchSources: [iqdb], searchYandeImages: undefined,
  });
  const pending = await seed(f);
  await f.run();
  t.diagnostic(JSON.stringify({ uploads }));
  assert.equal(f.repo.getCandidate(pending).status, 'pending');
  assert.deepEqual(uploads.sort(), [61, 62, 62, 63]);
});

test('25 empty IQDB searches overlap the next Y query and stop at Retry-After', async t => {
  const indexed = { ready: Promise.resolve(false) };
  let reads = 0;
  let overlap = false;
  const uploads = [];
  const f = await fixture(t, raw => {
    return ++reads === 2 ? [429, {}, { 'retry-after': '90' }] : station(raw);
  }, { indexed, crossSource: true, searchYandeImages: async ({ id }) => {
    uploads.push(id);
    await setImmediate();
    overlap = f.clientFor('Y').fetchPosts.mock.callCount() === 2;
    return [];
  } });
  const pending = await seed(f, indexed);
  await f.run();
  assert.equal(f.repo.getCandidate(pending).status, 'pending');
  assert.deepEqual(uploads, ['61']);
  assert.equal(reads, 2);
  assert.equal(overlap, true);
});
