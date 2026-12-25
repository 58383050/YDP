import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createGalleryCatalog } from '../../../src/server/platform/gallery-catalog.js';
import { downloadPlanOf } from '../../../src/server/download/service.js';
import { createCardResolver } from '../../../src/server/download/card-resolver.js';
import { createPlatformClientFactory } from '../../../src/server/wiring/platform-clients.js';
import { createPriorityResolver } from '../../../src/server/platform/priority.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { archiveArtistName } from '../../../src/server/identity/names.js';
import { writeBinding } from '../../../src/server/identity/binding.js';
import { openDatabase, migrate } from '../../../src/server/db.js';

test('594 worker rejects an unregistered paid extractor before requesting any page', () => {
  const script = `
import runpy
from gallery_dl import extractor
worker = runpy.run_path('src/server/platform/gallery-worker.py')
try:
    worker['image_options'](extractor.find('https://www.patreon.com/example'))
except ValueError:
    print('rejected')`;
  const result = spawnSync(process.env.R275_PYTHON || 'python',['-B','-c',script],{encoding:'utf8',windowsHide:true});
  assert.equal(result.stdout.trim(),'rejected',result.stderr);
});

test('594 real Bilibili gallery queue preserves long IDs and suppresses live video', () => {
  const script = `
import runpy
from unittest.mock import patch
from gallery_dl.extractor.bilibili import BilibiliAPI
worker = runpy.run_path('src/server/platform/gallery-worker.py')
key = 1234567890123456789
article = {'id':key, 'detail':{'modules':[
  {'module_type':'author','module_author':{'name':'Art','mid':31,'pub_ts':123}},
  {'module_type':'top','module_top':{'display':{'album':{'pics':[
    {'url':'https://cdn.test/a.png','live_url':'https://cdn.test/clip.mp4'}]}}}}]}}
with patch.object(BilibiliAPI,'user_articles',return_value=[{'opus_id':key}]), patch.object(BilibiliAPI,'article',return_value=article):
    worker['collect']({'url':'https://space.bilibili.com/31/dynamic'})`;
  const result = spawnSync(process.env.R275_PYTHON || 'python',['-B','-c',script],{encoding:'utf8',windowsHide:true});
  assert.equal(result.status,0,result.stderr);
  const rows = result.stdout.trim().split(/\r?\n/).map(line=>JSON.parse(line));
  assert.equal(rows.length,2);
  assert.equal(rows[0].id,'1234567890123456789');
  assert.equal(rows[0].file_url,'https://cdn.test/a.png');
  assert.equal(rows[1],null);
});

test('594 Misskey keeps the reply author’s uploads without attributing the parent attachments', async () => {
  const script = `
import runpy
from unittest.mock import patch
from gallery_dl.extractor.misskey import MisskeyAPI
worker = runpy.run_path('src/server/platform/gallery-worker.py')
date = '2026-12-01T00:00:00.000Z'
def photo(key):
    return dict(id=key, createdAt=date, url='https://cdn.test/'+key+'.png')
note = dict(id='abc', createdAt=date, user=dict(username='art',host=None),
            files=[photo('own')], reply=dict(files=[photo('parent')]))
with patch.object(MisskeyAPI,'notes_show',return_value=note):
    worker['collect']({'url':'https://misskey.io/notes/abc'})`;
  const result = spawnSync(process.env.R275_PYTHON || 'python',['-B','-c',script],{encoding:'utf8',windowsHide:true});
  assert.equal(result.status,0,result.stderr);
  const rows = result.stdout.trim().split(/\r?\n/).map(line=>JSON.parse(line));
  const catalog = createGalleryCatalog(async function* () { yield* rows.filter(Boolean); },'MISSKEY');
  assert.deepEqual((await catalog('id:abc')).works.map(work=>work.fileUrl),['https://cdn.test/own.png']);
});

test('594 X rejects smaller images, video and other authors without losing original query', async () => {
  const original = 'https://pbs.twimg.com/media/key?format=jpg&name=orig';
  const catalog = createGalleryCatalog(async function* () {
    const row = {tweet_id:'123',author:{name:'artist'},num:1,file_url:original};
    yield row;
    yield {...row,num:2,file_url:original.replace('orig','small')};
    yield {...row,num:3,file_url:'https://cdn.test/movie.mp4',extension:'jpg'};
    yield {...row,num:4,author:{name:'other'}};
  },'TWITTER');
  const result = await catalog('artist');
  assert.deepEqual(result.works.map(work=>work.fileUrl),[original]);
  assert.equal(result.works[0].extension,'jpg');
});

test('594 Bluesky blob carries image extension and verified name through card resolution', async context => {
  const db = openDatabase(':memory:');
  migrate(db);
  context.after(() => db.close());
  const repo = createIdentityRepository(db);
  const artistId = repo.createArtist();
  writeBinding(repo,{artistId,platform:'BLUESKY',accountUid:'art.test',displayName:'Art'});
  repo.setSourceName(artistId,'Y','Y Artist');
  repo.setSourceName(artistId,'YWiki','Wiki:Artist');
  const url = 'https://pds.test/xrpc/com.atproto.sync.getBlob?did=example&cid=xyz';
  let calls = 0;
  const clients = createPlatformClientFactory(db,async function* () {
    calls++;
    yield {post_id:'3abc',author:{handle:'art.test'},num:1,file_url:url,extension:'jpeg',galleryName:['2026-12-01T00:00:00_3abc_1.jpeg']};
  });
  const sources = [{source:'BLUESKY',sourcePid:'art.test~3abc!1'}];
  const resolve = createCardResolver({cardOf:()=>({artistId,sources}),clients,
    artistNameOf:id=>archiveArtistName(repo,id),priority:createPriorityResolver(db)});
  const image = await resolve({workId:1});
  assert.equal(image.url,url);
  assert.equal(downloadPlanOf(image).targetRelPath,'Wiki_Artist/bluesky art.test~3abc p0 Wiki_Artist.jpeg');
  db.prepare(`UPDATE source_adapter SET state='disabled' WHERE source='BLUESKY'`).run();
  assert.deepEqual(await resolve({workId:1}),{deferred:true});
  assert.equal(calls,1);
});
