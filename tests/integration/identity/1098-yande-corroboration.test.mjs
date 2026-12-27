import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { A, B } from '../library/_fixture.js';
import { denyCandidate, writeBinding } from '../../../src/server/identity/binding.js';
import { directArtists } from '../../../src/server/identity/startup-samples.js';
import { contentKeyOfBytes } from '../../../src/server/library/content-key.js';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const homepage = 'http://www.pixiv.net/member.php?id=1214734';
const tag = 'dreamcatcher';

for (const mode of ['empty listing', 'no initial hit']) {
  test('1098 pending Y expands beyond first three P works: ' + mode, async t => {
    const indexed = { direct: [], ready: Promise.resolve(false) };
    const ids = [101755185, 102546196, 102875531, 104792964, 106876937];
    const f = await fixture(t, raw => {
      if (raw.startsWith('/artist.json')) return [200, raw.includes('missing') ? [] : [{ id: 35738, name: 'tomid' }]];
      const query = new URL(raw, f.origin).searchParams.get('tags');
      const n = Number(query.match(/\d+/)[0]);
      const i = query.startsWith('source:') ? ids.indexOf(n) : n - 100;
      if (i < 3 && (mode === 'no initial hit' || i === 2)) return [200, []];
      const name = i === 1 ? 'missing' : 'tomid';
      return [200, { posts: [{ id: 100 + i, tags: name, source: 'https://www.pixiv.net/artworks/' + ids[i] }],
        tags: { [name]: 'artist' } }];
    }, { crossSource: true, indexed });
    const { tomid } = await f.seed({ tomid: { '101755185 p0 tomid.png': A } });
    for (const pid of ids.slice(1)) {
      const relPath = 'tomid/' + pid + ' p0 tomid.png';
      const bytes = Buffer.concat([A, Buffer.from(String(pid))]);
      writeFileSync(join(f.libraryRoot, relPath), bytes);
      f.services.repo.upsertFile({ artistId: tomid, relPath, contentKey: contentKeyOfBytes(bytes) });
    }
    const id = f.repo.addCandidate({ artistId: tomid, platform: 'Y', accountUid: '35738', displayName: 'tomid',
      evidence: [{ kind: 'catalog_tag', tag: 'tomid' }] });
    indexed.direct = await directArtists(f.repo, f.services.repo, [tomid]);
    await f.run();
    assert.equal(f.repo.getCandidate(id).status, 'confirmed');
    const works = f.repo.listAccounts(tomid)[0].bindingEvidence.filter(e => e.kind === 'local_work_author');
    assert.deepEqual(works.map(e => e.workId), (mode === 'empty listing' ? [ids[0], ids[3]] : ids.slice(3)).map(String));
  });
}

for (const mode of ['matching', 'bound', 'wrong owner', 'missing work', 'other record', 'conflict', 'no homepage', 'denied P']) {
  test('1098 Y single backlink and verified Pixiv author: ' + mode, async t => {
    const f = await fixture(t, raw => {
      if (raw.startsWith('/artists.json')) return [200, []];
      if (raw.startsWith('/ajax/user/')) {
        return [200, { error: false, body: { userId: 1214734, name: 'DC' } }];
      }
      if (raw.startsWith('/ajax/illust/')) {
        const id = Number(raw.split('/').at(-1));
        if (mode === 'missing work' && id === 138157391) return [404, {}];
        const different = mode === 'wrong owner' || (mode === 'conflict' && id === 138486440);
        return [200, { error: false, body: { id, userId: different ? 90 : 1214734 } }];
      }
      if (raw.startsWith('/artist.json')) {
        return [200, [{ id: 11581, name: tag, urls: ['no homepage', 'other record'].includes(mode) ? [] : [homepage] },
          { id: 11582, name: 'other', urls: [homepage] }]];
      }
      if (raw.startsWith('/artist/show/')) return [404, {}];
      const query = new URL(raw, f.origin).searchParams.get('tags');
      if (query.includes('138486440')) return [200, []];
      return [200, { posts: [{ id: 1249344, tags: tag, source: 'https://www.pixiv.net/artworks/138157391' }],
        tags: { [tag]: 'artist' } }];
    }, { crossSource: true, artistLinks: true });
    const { DC } = await f.seed({ DC: { '138157391 p0 DC.png': A, '138486440 p1 DC.jpg': B } });
    if (mode === 'bound') writeBinding(f.repo, { artistId: DC, platform: 'P', accountUid: '1214734' });
    if (mode === 'denied P') denyCandidate(f.repo, f.repo.addCandidate({
      artistId: DC, platform: 'P', accountUid: '1214734', displayName: 'DC', evidence: [],
    }));
    if (mode === 'other record') writeBinding(f.repo, {
      artistId: DC, platform: 'Y', accountUid: '11582', displayName: 'other',
    });
    const id = f.repo.addCandidate({ artistId: DC, platform: 'Y', accountUid: '11581', displayName: tag,
      evidence: [{ kind: 'local_work_candidate', source: 'P', workId: '138157391', url: f.origin + '/post/show/1249344' }] });
    await f.run();
    const positive = ['matching', 'bound'].includes(mode);
    assert.equal(f.repo.getCandidate(id).status, positive ? 'confirmed' : 'pending');
    const y = f.repo.listAccounts(DC).find(a => a.account_uid === '11581');
    assert.equal(Boolean(y), positive);
    if (positive) {
      assert.ok(y.bindingEvidence.some(e => e.kind === 'cross_link' && e.url === homepage));
      assert.deepEqual(y.bindingEvidence.filter(e => e.kind === 'local_work_author').map(e => e.workId), ['138157391']);
    }
  });
}
