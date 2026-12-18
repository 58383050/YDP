import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';

for (const [platform, accountUid, url] of [
  ['Y', '37633', 'https://yande.re/artist/show/37633'],
  ['D', '237869', 'https://danbooru.donmai.us/artists/237869'],
]) {
  test(`25 ${platform} 自动绑定按画师 ID 跳转，作品回链和候选不充当主页或绑定`, (t) => {
    const { identityRepo: repo, seed } = createWaterfallEnv(t);
    const artistId = seed.artist();
    repo.addCandidate({ artistId, platform: 'P', accountUid: '123' });
    const id = repo.addAccount({
      artistId, platform, accountUid, origin: 'auto',
      evidence: [{ kind: 'catalog_tag', tag: 'sample' }, { kind: 'local_work_author', workId: '321' }],
    });
    const { accounts } = listArtistPanel(repo).artists.find((row) => row.artistId === artistId);
    assert.deepEqual(accounts.map((a) => a.id), [id]);
    assert.equal(accounts[0].homepageUrl, url);
  });
}
