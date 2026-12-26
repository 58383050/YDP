import test from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { archiveArtistName } from '../../../src/server/identity/names.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';
import { firstPartySources } from '../../../src/server/platform/firstparty.js';
import { downloadPlanOf } from '../../../src/server/download/service.js';
import { createPlatformClientFactory, activeAccountsOf } from '../../../src/server/wiring/platform-clients.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { spawnSync } from 'node:child_process';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { parseFileIdentity, replaceArtistName } from '../../../src/server/library/naming.js';

test('119 full binding menu, distinct badges and folder election independent of binding order', context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const repo = createIdentityRepository(db);
  const artistId = repo.createArtist();
  const panel = () => listArtistPanel(repo, { otherSourceKeys: () => ['S','K','SKY','SKETCH'] });
  const sites = panel().bindingSources;
  assert.deepEqual(sites.slice(0, 15), ['P','Y','D',...firstPartySources]);
  const secondary = new Set(['Y', 'D', 'S']);
  let expectedPlatform = null;
  for (const platform of sites.toReversed()) {
    writeBinding(repo, { artistId, platform, accountUid: '31', displayName: `${platform} artist` });
    if (!expectedPlatform || (secondary.has(platform) && (!secondary.has(expectedPlatform) || ['Y', 'D', 'S'].indexOf(platform) < ['Y', 'D', 'S'].indexOf(expectedPlatform)))
      || (!secondary.has(expectedPlatform) && !secondary.has(platform))) {
      expectedPlatform = platform;
    }
    assert.equal(archiveArtistName(repo, artistId), `${expectedPlatform} artist`);
    const row = panel().artists[0];
    const expectedBadge = row.accounts.find(a => a.platform === expectedPlatform).badge;
    assert.equal(row.folderSource, expectedBadge);
  }
  assert.equal(panel().artists[0].accounts.length, sites.length);
  const badges = panel().artists[0].accounts.map(account => account.badge);
  assert.equal(new Set(badges).size, 19);
  assert.ok(badges.every(badge => /^[A-Z]{1,2}$/.test(badge)));
  repo.setSourceName(artistId, 'ywiki', 'Wiki');
  assert.equal(archiveArtistName(repo, artistId), 'Wiki');
  const priority = createPriorityResolver(db);
  assert.deepEqual(priority.orderFor('image'), ['Y','P','D',...firstPartySources]);
  assert.deepEqual(priority.orderFor('tag'), ['Y','D','P',...firstPartySources]);
});

test('1030 unified site names use legal folder segment and keep legacy parse compat', () => {
  const plan = (source, galleryName) => downloadPlanOf({ source, galleryName, sourcePid: '42',
    artistName: 'A:B', url: 'https://cdn.test/file.jpg' });
  assert.equal(plan('TUMBLR', ['tumblr_', '_42_01.jpg']).targetRelPath, 'A_B/tumblr 42 p0 A_B.jpg');
  assert.equal(plan('Y', ['yandere_42_hash.jpg']).targetRelPath, 'A_B/yande.re 42 A_B.jpg');
  assert.equal(plan('P').targetRelPath, 'A_B/42 p0 A_B.jpg');
  for (const [name, source] of [['42_p2.jpg','P'], ['yandere_42_hash.jpg','Y'], ['danbooru_42_hash.png','D']]) {
    assert.equal(parseFileIdentity(name).source, source);
    assert.equal(replaceArtistName(name, { standardName: 'new' }), null);
  }
});

test('835 active Moebooru origins bind by tag and work, then fetch with the verified tag', async context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const repo = createIdentityRepository(db);
  const artistId = repo.createArtist();
  const clientFor = createPlatformClientFactory(db, async function* ({url}) {
    assert.equal(new URL(url).searchParams.get('tags'), 'art');
    yield { id: 43, tags: 'art', file_url: 'https://cdn.test/43.png' };
  });
  const [route] = createIdentifyRoutes({ repo, clientFor, fetchGet: async () => ({ok:false}) });
  for (const [source, origin, path] of [['S','https://www.sakugabooru.com','/post/show/43'],
    ['X','https://sakugabooru.com','/post?tags=art']]) {
    db.prepare(`INSERT OR REPLACE INTO source_adapter(source,state,target_domain) VALUES (?,'active',?)`).run(source,origin);
    const client = clientFor(source);
    client.fetchPostTags = async () => ({ok:true, tags:{ art: 'artist' }});
    client.fetchArtist = async name => ({ok:true, artist:{ id: 31, name }});
    const result = await route.handler({body:{ artistId, url: origin + path }});
    assert.equal(result.candidates[0]?.account?.platform, source);
    const account = repo.listAccounts(artistId).at(-1);
    const fetcher = createRecordFetcher({clients:clientFor});
    const records = await fetcher.fetchAccountRecords(source,account.accountUid,null,account);
    assert.equal(records[0].sourcePid,'43');
  }
  writeBinding(repo,{artistId,platform:'TWITTER',accountUid:'art',displayName:'art'});
  const accounts = activeAccountsOf(repo,clientFor.isActive)(artistId);
  assert.deepEqual(accounts.map(account => account.platform), ['TWITTER','S','X']);
  const panel = listArtistPanel(repo, { otherSourceKeys: () => ['S','X','TWITTER'], originOf: clientFor.originOf });
  assert.equal(panel.artists[0].accounts[0].homepageUrl, 'https://www.sakugabooru.com/artist/show/31');
  assert.deepEqual(panel.artists[0].otherSources.map(group => group.platform), ['TWITTER','S','X']);
});

test('1030 installed gallery-dl formats Tumblr artist field and leaves other fields intact', () => {
  const result = spawnSync('python', ['-B','-c', `
from gallery_dl import extractor
import runpy,json
name = runpy.run_path('src/server/platform/gallery-worker.py')['gallery_name']
print(json.dumps([name(extractor.find('https://' + url), dict(id=42, num=1, blog_name='old', title='old', extension='jpg', md5='abc')) for url in ('art.tumblr.com/', 'yande.re/post?tags=art','www.pixiv.net/users/1/artworks')]))`], {encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), [['tumblr_', '_42_01.jpg'],['yandere_42_abc.jpg'],['42_p1.jpg']]);
});
