import test from 'node:test';
import assert from 'node:assert/strict';
import { A, B } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

const targets = [1136180, 1073414];
function station(raw) {
  const { pathname, searchParams } = new URL(raw, 'http://localhost');
  if (pathname.startsWith('/ajax/illust/')) {
    return [200, { error: false, body: { id: Number(pathname.split('/').at(-1)), userId: 610, userName: '2sham' } }];
  }
  if (pathname === '/artist.json') {
    return [200, searchParams.get('name') === '2sham' ? [{ id: 37633, name: '2sham' }] : []];
  }
  const tags = searchParams.get('tags');
  const id = tags.startsWith('source:') ? targets[Number(tags.match(/\d+/)[0]) - 61] : Number(tags.slice(3));
  const source = targets.includes(id) ? 'https://www.pixiv.net/artworks/' + (61 + targets.indexOf(id)) : '';
  return [200, { posts: [{ id, source, tags: '2sham other' }], tags: { '2sham': 'artist', other: 'artist' } }];
}

for (const duplicate of [false, true]) {
  test('25 same-name Y backlinks recheck a pending UID with independent content=' + !duplicate, async (t) => {
    const f = await fixture(t, station, { crossSource: true });
    const id = (await f.seed({ '2sham': { '61 p0 2sham.jpg': A, '62 p0 2sham.jpg': duplicate ? A : B } }))['2sham'];
    const old = targets.map((pid, i) => ({
      kind: 'local_work_candidate', source: 'P', workId: String(61 + i), url: f.origin + '/post/show/' + pid,
    }));
    const pending = f.repo.addCandidate({ artistId: id, platform: 'Y', accountUid: '37633',
      displayName: '2sham', evidence: [...old, ...old] });
    await f.run();
    const y = f.repo.listAccounts(id).filter((a) => a.platform === 'Y');
    assert.deepEqual(y.map((a) => [a.account_uid, a.binding_origin]), duplicate ? [] : [['37633', 'auto']]);
    assert.equal(f.repo.getCandidate(pending).status, duplicate ? 'pending' : 'confirmed');
    if (!duplicate) {
      assert.deepEqual(y[0].bindingEvidence.filter((e) => e.kind.startsWith('local_work')).map((e) => e.kind),
        ['local_work_author', 'local_work_author']);
      assert.deepEqual(f.candidates(), []);
    }
  });
}

test('25 two copies before a distinct Y work do not exhaust the sample', async (t) => {
  const f = await fixture(t, station);
  const id = (await f.seed({ '2sham': {
    'yande.re 11 x.jpg': A, 'yande.re 12 x.jpg': A, 'yande.re 13 x.jpg': B,
  } }))['2sham'];
  await f.run();
  assert.deepEqual(f.repo.listAccounts(id).map((a) => a.account_uid), ['37633']);
});
