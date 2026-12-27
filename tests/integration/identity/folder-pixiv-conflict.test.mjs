import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { A, B } from '../library/_fixture.js';
import { writeBinding } from '../../../src/server/identity/binding.js';

test('folder discovery skips D/Y folder_name candidate whose Pixiv link conflicts with bound P', async t => {
  const app = await fixture(t, raw => {
    const { pathname, searchParams } = new URL(raw, app.origin);
    const name = searchParams.get('name') ?? searchParams.get('search[name]');
    if (pathname === '/artists.json' && name === 'ano') {
      return [200, [{ id: 87858, name: 'ano' }]];
    }
    if (pathname === '/artists/87858') {
      return [200, '<a href="https://www.pixiv.net/users/699442">Pixiv</a>'];
    }
    if (pathname === '/artist.json' && name === 'ano') {
      return [200, [{ id: 17467, name: 'ano', urls: ['https://www.pixiv.net/users/236373'] }]];
    }
    if (pathname === '/posts.json' || pathname === '/post.json') return [200, []];
    return [404, {}];
  }, { artistLinks: true });

  const { ano: artistId } = await app.seed({ ano: { '137762425 p0 ano.jpg': A, '139223802 p0 ano.jpg': B } });
  writeBinding(app.repo, { artistId, platform: 'P', accountUid: '20307366' });
  await app.run();

  const pending = app.repo.listArtistCandidates(artistId).filter(c => c.status === 'pending');
  assert.deepEqual(pending, []);
});

test('folder discovery keeps D/Y folder_name candidate when one of multiple Pixiv links matches bound P', async t => {
  const app = await fixture(t, raw => {
    const { pathname, searchParams } = new URL(raw, app.origin);
    const name = searchParams.get('name') ?? searchParams.get('search[name]');
    if (pathname === '/artists.json' && name === 'deyui') {
      return [200, [{ id: 154168, name: 'deyui' }]];
    }
    if (pathname === '/artists/154168') {
      return [200, '<a href="https://www.pixiv.net/users/14881241">P1</a><a href="https://www.pixiv.net/users/104832152">P2</a>'];
    }
    if (pathname === '/posts.json' || pathname === '/post.json') return [200, []];
    return [404, {}];
  }, { artistLinks: true });

  const { deyui: artistId } = await app.seed({ deyui: { '137762426 p0 deyui.jpg': A, '139223803 p0 deyui.jpg': B } });
  writeBinding(app.repo, { artistId, platform: 'P', accountUid: '14881241' });
  await app.run();

  const pending = app.repo.listArtistCandidates(artistId).filter(c => c.status === 'pending' && c.platform === 'D');
  assert.equal(pending.length, 1);
  assert.equal(pending[0].account_uid, '154168');
});

test('profile discovery retires legacy pure folder_name pending candidate with conflicting Pixiv link', async t => {
  const app = await fixture(t, () => [404, {}], {
    async fetchGet(raw) {
      const path = new URL(raw).pathname;
      if (path === '/artist.json') {
        return {
          status: 200,
          headers: {},
          body: JSON.stringify([
            { id: 17467, name: 'ano', urls: ['https://www.pixiv.net/users/236373'] },
            { id: 17468, name: 'nolink', urls: [] },
          ]),
          finalUrl: raw,
        };
      }
      if (path === '/artists.json') {
        return {
          status: 200,
          headers: {},
          body: JSON.stringify([
            { id: 87858, name: 'ano', urls: [{ url: 'https://www.pixiv.net/users/699442' }] },
          ]),
          finalUrl: raw,
        };
      }
      return { status: 404, headers: {}, body: '[]', finalUrl: raw };
    },
    records: { async findDanbooru() { return { ok: true, works: [] }; } },
    async searchYandeImages() { return []; },
  });

  const { ano: artistId } = await app.seed({ ano: { '1003 p0 a.jpg': A, '1004 p0 b.jpg': B } });
  writeBinding(app.repo, { artistId, platform: 'P', accountUid: '20307366' });

  const conflictY = app.repo.addCandidate({
    artistId,
    platform: 'Y',
    accountUid: '17467',
    displayName: 'ano',
    evidence: [{ kind: 'catalog_tag', tag: 'ano' }, { kind: 'folder_name', name: 'ano' }],
  });
  const noLinkY = app.repo.addCandidate({
    artistId,
    platform: 'Y',
    accountUid: '17468',
    displayName: 'nolink',
    evidence: [{ kind: 'catalog_tag', tag: 'nolink' }, { kind: 'folder_name', name: 'ano' }],
  });
  const workBackedD = app.repo.addCandidate({
    artistId,
    platform: 'D',
    accountUid: '87858',
    displayName: 'ano',
    evidence: [
      { kind: 'catalog_tag', tag: 'ano' },
      { kind: 'folder_name', name: 'ano' },
      { kind: 'local_work_candidate', source: 'P', workId: '1003', url: 'https://danbooru.donmai.us/posts/1' },
    ],
  });

  await app.run(artistId);

  assert.equal(app.repo.getCandidate(conflictY).status, 'denied');
  assert.equal(app.repo.getCandidate(noLinkY).status, 'pending');
  assert.equal(app.repo.getCandidate(workBackedD).status, 'pending');
});
