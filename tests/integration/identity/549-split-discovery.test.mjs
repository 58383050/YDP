import test from 'node:test';
import assert from 'node:assert/strict';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

async function split(t, uids) {
  const f = await fixture(t, raw => {
    const url = new URL(raw, 'http://localhost');
    if (url.pathname === '/artist.json') return [200, [{ id:41950, name:'sarena',
      urls:uids.map(uid => 'https://www.pixiv.net/users/' + uid) }]];
    if (url.pathname === '/artist/show/41950') return [302, '', { location:'/wiki/show?title=sarena' }];
    if (url.pathname === '/wiki/show') return [200,
      uids.map(uid => `<a href="https://www.pixiv.net/users/${uid}">P</a>`).join(''), { 'content-type':'text/html' }];
    if (url.pathname.startsWith('/ajax/user/')) {
      const userId = Number(url.pathname.split('/').at(-1));
      return [200, { error:false, body:{ userId, name:'user' + userId } }];
    }
    return [404, {}];
  }, { artistLinks:true, wait:async () => { throw new Error('unexpected retry'); } });
  const { other } = await f.seed({ other:{} });
  const candidate = (name, uid) => f.repo.addCandidate({ artistId:other, platform:'Y',
    accountUid:uid, displayName:name, evidence:[{kind:'catalog_tag', tag:name}] });
  const id = candidate('sarena', '41950');
  candidate('unrelated', '42000');
  const runs = [];
  const routes = createIdentityRoutes({ repo:f.repo, db:f.db, library:f.services,
    discoverArtist(artistId) { runs.push(f.run(artistId)); } });
  const deny = routes.find(route => route.path.endsWith('/deny'));
  const { artistId } = await deny.handler({ params:{ id }, body:{ createIndependentArtist:true } });
  await Promise.all(runs);
  return { f, artistId, runs };
}

test('549 split initializes the standard name even without local files', async t => {
  const { f, artistId } = await split(t, []);
  assert.equal(f.repo.currentName(artistId), 'sarena');
  const [account] = f.repo.listAccounts(artistId);
  assert.deepEqual([account.artist_id, account.account_uid, account.display_name], [artistId, '41950', 'sarena']);
});

test('549 split immediately discovers only the new artist and keeps competing Pixiv UIDs pending', async t => {
  const { f, artistId, runs } = await split(t, [9368614,75736365]);
  assert.equal(runs.length, 1);
  assert.equal(f.requests.filter(url => url.startsWith('/ajax/user/')).length, 2);
  assert.deepEqual(f.repo.listArtistCandidates(artistId).map(c => [c.account_uid,c.status]).sort(),
    [['75736365','pending'],['9368614','pending']]);
  assert.deepEqual(f.repo.listAccounts(artistId).map(a => a.platform), ['Y']);
  assert.ok(!f.requests.some(url => url.includes('unrelated') || url.includes('42000')));
});

test('549 split binds a single verified Pixiv UID through normal discovery', async t => {
  const { f, artistId } = await split(t, [9368614]);
  assert.deepEqual(f.repo.listAccounts(artistId).map(a => a.platform).sort(), ['P','Y']);
});
