import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createArtistRenameLookup } from '../../../src/server/identity/artist-rename-service.js';
import { createVisitAdmission } from '../../../src/server/platform/works/metadata.js';
import { workLinkOf, sourceWorkOf } from '../../../src/server/platform/source-url.js';
import { homepageUrl, parseHomepageUrl } from '../../../src/server/platform/profile.js';
import { resolveIdentifyInput } from '../../../src/server/identity/input-resolve.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { resolveStandardName } from '../../../src/server/identity/names.js';
import { downloadPlanOf } from '../../../src/server/download/service.js';
import { parseFileIdentity, replaceArtistName, toFolderName } from '../../../src/server/library/naming.js';

const sites = [
  ['TWITTER','art','twitter.com/Art','x.com/Art/status/123/photo/1',{tweet_id:'123',author:{name:'Art'}}],
  ['BLUESKY','art.test','bsky.app/profile/art.test','bsky.app/profile/art.test/post/3ab',{post_id:'3ab',author:{handle:'art.test'}}],
  ['SKEB','art','skeb.jp/@art','skeb.jp/@art/works/8',{post_num:8,creator:{screen_name:'art'}}],
  ['MISSKEY','art','misskey.io/@art','misskey.io/notes/a3',{id:'a3',user:{username:'art'}}],
  ['PAWOO','art','pawoo.net/@art','pawoo.net/@art/83',{id:'83',account:{username:'art'}}],
  ['ARTSTATION','art','art.artstation.com','www.artstation.com/artwork/Ab3',{hash_id:'Ab3',user:{username:'art'}}],
  ['DEVIANTART','art','www.deviantart.com/art','www.deviantart.com/art/art/Sky-73',{index:73,username:'art'}],
  ['TUMBLR','art','www.tumblr.com/art','art.tumblr.com/post/45/sky',{id:45,blog_name:'art'}],
  ['NEWGROUNDS','art','art.newgrounds.com','www.newgrounds.com/art/view/art/sky',{user:'art',slug:'sky'}],
  ['BILIBILI','31','space.bilibili.com/31','t.bilibili.com/987',{id:'987',user_id:31}],
  ['WEIBO','31','weibo.com/u/31','weibo.com/31/AbC',{status:{id:55,mblogid:'AbC',user:{id:31}}}],
  ['LOFTER','art','art.lofter.com','art.lofter.com/post/a_ff',{id:255,blog_name:'art',blogInfo:{blogId:10}}],
];

for (const [source, uid, home, post, data] of sites) {
  test(`135 ${source} profile, work, binding, album, admission and lookup`, async context => {
    const db = openDatabase(':memory:');
    context.after(() => db.close());
    migrate(db);
    const clientFor = createPlatformClientFactory(db, async function* () {
      for (const [index, path] of ['one.jpg','two.png','movie.mp4','thumb.jpg'].entries()) {
        yield {...data,num:index+1,file_url:`https://cdn.test/${path}`,thumbnail_url:'https://cdn.test/thumb.jpg'};
      }
    });
    const profile = `https://${home}`;
    const url = `https://${post}?ref=share`;
    const expected = {platform:source,stableUid:uid};
    assert.deepEqual(parseHomepageUrl(profile,profile),expected);
    assert.deepEqual(parseHomepageUrl(homepageUrl(source,uid,profile),profile),expected);
    assert.equal(parseHomepageUrl(url,profile),null);
    const link = workLinkOf(url);
    assert.equal(link.source,source);
    assert.equal(sourceWorkOf(url).sourcePid,link.workId);
    const result = await resolveIdentifyInput({url},{clientFor});
    assert.equal(result.candidates[0]?.accountUid,uid);
    const repo = createIdentityRepository(db);
    const [route] = createIdentifyRoutes({repo,clientFor});
    const bound = await route.handler({body:{url:profile,createArtist:true}});
    const artistId = bound.candidates[0].account.artist_id;
    assert.equal(clientFor.isActive(source),true);
    assert.equal(repo.currentName(artistId),uid);
    const fetcher = createRecordFetcher({clients:clientFor});
    const rows = await fetcher.fetchAccountRecords(source,uid);
    assert.equal(rows.length,2);
    const admission = createVisitAdmission(db,{now:()=>100});
    assert.equal(new Set(rows.map(row=>admission.admitSourceRecord(row,{now:100}).workId)).size,2);
    const {sourcePid} = rows[1];
    const detail = await clientFor(source).fetchPosts({tags:`id:${sourcePid}`});
    assert.deepEqual(detail.works.map(item=>item.fileUrl),['https://cdn.test/two.png']);
    const artistName = resolveStandardName({ywiki:'A:B',y:'Y', [source.toLowerCase()]:uid},[source,'Y']).name;
    const plan = downloadPlanOf({url:detail.works[0].fileUrl,source,sourcePid,artistName});
    const file = plan.targetRelPath.split('/').pop();
    assert.ok(file.endsWith(` ${toFolderName('A:B').localName}.png`));
    assert.deepEqual(parseFileIdentity(file),{source,sourcePid,pageIndex:null});
    const pack = file.replace(/\.png$/,'.mpkg');
    const [basePid, num] = sourcePid.split('!');
    const renamedPack = `${source.toLowerCase()} ${basePid} p${Number(num) - 1} New.mpkg`;
    assert.equal(replaceArtistName(pack,{oldNames:['A:B'],standardName:'New'}),renamedPack);
    assert.deepEqual(parseFileIdentity(renamedPack),{source,sourcePid,pageIndex:null});
    const lookup = createArtistRenameLookup({clientFor,observations:new Map()});
    const author = await lookup.resolveNames({source,workId:sourcePid});
    assert.deepEqual(author.names,[{source,name:uid}]);
    assert.equal(author.uid,uid);
  });
}

test('135 gallery-dl recognizes every emitted catalog and single-work URL', async context => {
  const db = openDatabase(':memory:');
  context.after(() => db.close());
  migrate(db);
  const urls = [];
  const clients = createPlatformClientFactory(db, async function* ({url}) { urls.push(url); });
  for (const [source, uid, , post] of sites) {
    const client = clients(source);
    await client.fetchPosts({tags:uid});
    await client.fetchPosts({tags:`id:${workLinkOf('https://'+post).workId}`});
  }
  assert.equal(urls.length,24);
  const run = spawnSync(process.env.R275_PYTHON || 'python',['-B','-c',
    `import json,sys,runpy
from gallery_dl import extractor
options = runpy.run_path('src/server/platform/gallery-worker.py')['image_options']
engines = [extractor.find(url) for url in json.load(sys.stdin)]
for engine in engines:
    options(engine)
print(json.dumps([engine.category for engine in engines]))`],
  {input:JSON.stringify(urls),encoding:'utf8',windowsHide:true});
  assert.equal(run.status,0,run.stderr);
  assert.deepEqual(JSON.parse(run.stdout),sites.flatMap(([site])=>Array(2).fill(site==='MISSKEY'?'misskey.io':site.toLowerCase())));
});

test('135 excludes subscriptions, lookalikes and non-artist navigation', () => {
  for (const host of ['fanbox.cc','fantia.jp','patreon.com','gumroad.com','ci-en.net','subscribestar.com',
    'boosty.to','afdian.com','ko-fi.com','x.com.example','other.booru.test']) {
    const url = `https://${host}/art`;
    assert.equal(parseHomepageUrl(url,url),null);
    assert.equal(workLinkOf(url+'/status/1'),null);
  }
  assert.equal(parseHomepageUrl('https://x.com/home','https://x.com'),null);
});
