import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './_startup-source-discovery-fixture.mjs';

for (const site of ['YWiki', 'Y', 'D', 'P']) {
  test('25 / 539 empty folder exact match ' + site + ' confirms and enrolls without posts', async t => {
    const fx = await fixture(t, url => {
      if (url.startsWith('/artist.json')) return [200, [{ id:45022, name:site.startsWith('Y') ? 'qys3' : 'qys30' }]];
      if (url.startsWith('/artists.json')) return [200, site === 'P' ? [] : [{ id:11, name:'qys3' }]];
      if (url.startsWith('/artist/show/') && site === 'YWiki') return [302, '', { location:'/wiki/show?title=qys3' }];
      if (url.startsWith('/wiki/')) return [200, 'wiki'];
      if (url.startsWith('/ajax/user/77?')) return [200, { error:false, body:{ userId:'77', name:'qys3' } }];
      return [404, 'missing'];
    }, { artistLinks:true });
    const { qys3:id } = await fx.seed({ qys3:{} });
    const platform = site[0];
    const accountUid = { Y:'45022', D:'11', P:'77' }[platform];
    const pending = site === 'Y' ? null : fx.repo.addCandidate({
      artistId:id, platform, accountUid, displayName:'qys3', evidence:[{kind:'folder_name',name:'qys3'}],
    });
    await fx.run();
    assert.deepEqual(fx.repo.listAccounts(id).map(a => [a.platform,a.account_uid,a.binding_origin]), [[platform,accountUid,'auto']]);
    assert.equal(fx.repo.getArtist(id).status,'confirmed');
    if (pending) assert.equal(fx.repo.getCandidate(pending).status,'confirmed');
    assert.equal(fx.db.prepare('SELECT COUNT(*) n FROM artist_fetch_scope WHERE artist_id=?').get(id).n,1);
    assert.ok(!fx.requests.some(url => url.includes('post.')));
    if (platform === 'Y') assert.ok(!fx.requests.some(url => url.startsWith('/artists.json')));
    if (site === 'YWiki') assert.equal(fx.repo.currentSourceNames(id).ywiki,'qys3');
  });
}
