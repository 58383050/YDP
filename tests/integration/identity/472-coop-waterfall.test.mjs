import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { setTimeout as delay } from 'node:timers/promises';
import { libraryFixture, makeFolder, A, B, call, startServer } from '../library/_fixture.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createIdentifyRoutes } from '../../../src/server/identity/identify.js';
import { createCreditImport } from '../../../src/server/identity/credit-import.js';
import { createAdmission } from '../../../src/server/platform/works/admission.js';
import { createSocietyServices } from '../../../src/server/identity/societies.js';
import { createMetadata, indexStoredCircles } from '../../../src/server/platform/works/metadata.js';
import { createCrawlRepository } from '../../../src/server/crawl/repository.js';
import { createWaterfallDomain } from '../../../src/server/waterfall/domain.js';
import { createDownloadDomain } from '../../../src/server/download/domain.js';
import { createAdapterRegistry } from '../../../src/server/platform/adapters/registry.js';

const circle = 'amber_studio';
const tags = [circle, 'meion'];
const image = `yande.re 621 ${circle} meion.jpg`;
const pkg = image.replace('.jpg', '.mpkg');
const files = root => fs.readdirSync(root, { recursive:true, withFileTypes:true })
  .filter(e => e.isFile()).map(e => path.relative(root, path.join(e.parentPath, e.name)).replaceAll('\\','/'));

async function setup(t, { existing = false, downloaded = false, typed = true, groupType = 'circle',
  releasedByPerson = false, source = 'Y' } = {}) {
  const { db, libraryRoot:root, dir, services:library, identityRepo:repo, review, attributionRepo } = libraryFixture(t);
  const packages = makeFolder(dir, 'packages', {});
  library.pathConfig.setPackageRoot(packages);
  makeFolder(root, circle, {});
  if (existing) makeFolder(root, 'meion', {});
  if (downloaded) {
    makeFolder(root, circle + '/old', { [image]:A });
    makeFolder(packages, circle + '/old', { [pkg]:B });
  }
  await library.verifyAtStartup();
  function bind(name, uid) {
    const artistId = library.repo.findFolderByRelPath(name).artist_id;
    repo.addAccount({artistId, platform:source, accountUid:uid, displayName:name,
      evidence:[{kind:'catalog_tag',tag:name}]});
    return artistId;
  }
  const group = bind(circle, '12');
  const artist = existing && bind('meion','34');
  const { workId } = createAdmission(db).admitSourceRecord({source,sourcePid:'621',resolution:'800x600'}, {now:1});
  createMetadata(db).applyVisit({workId,source,tags,tagTypes:{[circle]:groupType,meion:typed?'artist':'general'}});
  const crawlRepo = createCrawlRepository(db);
  const round = crawlRepo.createRound({batchId:'coop',kind:'incremental',startedAt:2});
  const row = crawlRepo.recordWork({roundId:round.id,artistId:releasedByPerson ? artist : group,
    workId,source,releaseState:'candidate',now:3});
  crawlRepo.setWorkReleaseState(row.id,'released');
  if (downloaded) library.repo.upsertFile({artistId:group,relPath:circle+'/old/'+image,owned:1,
    versionId:db.prepare('SELECT id FROM work_version WHERE work_id=?').get(workId).id});
  const domain = createWaterfallDomain({db,crawlRepo,identityRepo:repo,libraryRepo:library.repo,
    adapterRegistry:createAdapterRegistry(db),attributionRepo});
  const client = {origin:'https://yande.re', async fetchArtist() { return {ok:true,artist:{id:34,name:'meion'}}; },
    async fetchPosts() { return {ok:true,works:[{fileUrl:'https://files.yande.re/image/621.jpg',tags,
      tagTypes:{[circle]:groupType,meion:typed?'artist':'general'}}]}; }};
  const discovered = [];
  const credits = createCreditImport({ db, library, repo, assignOwner:review.assignSplitOwner, clientFor:()=>client,
    discoverArtist: id => discovered.push(id), publish() {} });
  const download = createDownloadDomain({db,library,identityRepo:repo,attributionRepo,creditOwner:credits.creditOwner,
    transfer:async () => ({bytes:await sharp({create:{width:1800,height:900,channels:3,
      background:'#724315'}}).jpeg().toBuffer()}),
    waterfallOf:()=>domain.repository, clients:()=>client,clock:Date.now,pending:{intake:()=>false}});
  t.after(()=>download.stop());
  const deps = {db,library,repo,assignOwner:review.assignSplitOwner,clientFor:()=>client};
  const base = await startServer(t,[...createIdentityRoutes(deps),...createIdentifyRoutes(deps)]);
  const post = (url,body) => call(base,url,{method:'POST',body});
  const cards = artistId => domain.view.itemsOf(domain.view.buildView({artistId}).viewId);
  return {db,view:domain.view,root,packages,group,artist,repo,library,workId,attributionRepo,post,cards,reads:domain.repository,
    start:download.start, discovered,
    request:options=>download.requestCard({workId,pageKey:null,...options})};
}

for (const tier of [null,2,3,4,5]) {
  test(`479 473 708 D artist-only credits use the same personal folder from society view, tier=${tier}`, async context => {
    const fixture = await setup(context,{existing:true,source:'D',groupType:'artist'});
    const { society } = createSocietyServices(fixture.repo).createSociety({name:circle,evidence:[{kind:'site_circle',key:'Y:80'}]});
    const {task} = await fixture.request({tier});
    assert.equal(task.artist_id,fixture.artist);
    assert.equal(path.dirname(task.target_rel_path),tier ? `meion/${tier}` : 'meion');
    assert.equal(path.basename(task.target_rel_path), `danbooru 621 ${circle} meion.jpg`);
    const view = fixture.view.buildView({societyId:society.id});
    assert.deepEqual(fixture.view.itemsOf(view.viewId).map(card=>[card.workId,card.artistId]),[[fixture.workId,fixture.artist]]);
  });
}

test('479 708 ordered personal author supersedes legacy archive folder even for a card with sources', async context => {
  const fixture = await setup(context,{existing:true});
  const { society } = createSocietyServices(fixture.repo).createSociety({name:circle,evidence:[{kind:'site_circle'}]});
  fixture.attributionRepo.upsertAttribution(800,{yid:'621',mainArtistId:fixture.group,archiveSocietyId:society.id});
  const {task} = await fixture.request({sources:[{source:'Y',sourcePid:'621'}]});
  assert.equal(path.dirname(task.target_rel_path),'meion');
});

for (const [existing,typed,target] of [[false,true,'meion'],[true,true,'meion'],[true,false,circle]]) {
  test('472 下载目录 ' + target + ' existing=' + existing + ' artistTag=' + typed, async t => {
    const f = await setup(t,{existing,typed});
    const {task} = await f.request();
    const named = typed ? image : `yande.re 621 ${circle}.jpg`;
    assert.equal(task.target_rel_path, target + '/' + named);
    const owner = target === circle ? f.group : f.repo.listAccountsByPlatformUid('Y', '34')[0].artist_id;
    assert.equal(task.artist_id, owner);
    assert.deepEqual(f.discovered, existing ? [] : [owner]);
    f.start();
    for (let i=0; i<300 && !f.library.repo.getFile(task.artist_id,task.target_rel_path); i++) await delay(10);
    assert.deepEqual(files(f.root),[task.target_rel_path]);
    assert.equal(f.reads.previewFacts(f.workId).relPath,task.target_rel_path);
    assert.equal((await f.request()).reason,'local_complete');
    assert.equal(f.cards(f.group)[0].association,target!==circle);
    if (existing) assert.equal(f.cards(f.artist).length,Number(typed));
  });
}

test('472 first artist controls a collaboration released by the second artist', async t => {
  const fixture = await setup(t, { existing:true });
  createMetadata(fixture.db).applyVisit({ workId:fixture.workId, source:'Y', tags:['meion', 'other'],
    tagTypes:{ meion:'artist', other:'artist' } });
  fixture.repo.addAccount({ artistId:fixture.group, platform:'Y', accountUid:'55', displayName:'other',
    evidence:[{ kind:'catalog_tag', tag:'other' }] });
  const { task } = await fixture.request();
  assert.equal(task.artist_id, fixture.artist);
  assert.equal(path.dirname(task.target_rel_path), 'meion');
  assert.equal(fixture.cards(fixture.group)[0].association, true);
});

test('473 由个人首发且社团标作 artist 时，社团仍有参与卡', async t => {
  const f = await setup(t,{existing:true,releasedByPerson:true,groupType:'artist'});
  createSocietyServices(f.repo).createSociety({name:circle,evidence:[{kind:'site_circle'}]});
  assert.deepEqual(f.cards(f.group).map(c=>[c.workId,c.artistId,c.association]),[[f.workId,f.artist,true]]);
});

for (const split of [true,false]) {
  test('473 ' + (split?'独立建画师':'新建画师') + ' 后共显同一作品，原图和包各一份', async t => {
    const f = await setup(t,{downloaded:true});
    if (split) f.attributionRepo.upsertAttribution(800,{yid:'621',mainArtistId:f.group});
    const id = split && f.repo.addCandidate({artistId:f.group,platform:'Y',accountUid:'34',displayName:'meion',
      evidence:[{kind:'catalog_tag',tag:'meion'}]});
    const result = split ? await f.post('/api/binding-candidates/'+id+'/deny',{createIndependentArtist:true})
      : await f.post('/api/identify',{createArtist:true,yTag:'meion'});
    assert.equal(result.status,200,JSON.stringify(result.body));
    const owner = f.repo.listAccountsByPlatformUid('Y','34')[0].artist_id;
    f.repo.setSelection(f.group, true);
    f.repo.setSelection(owner, true);
    const dest = 'meion/old/'+image;
    assert.deepEqual(files(f.root),[dest]);
    assert.deepEqual(files(f.packages),['meion/old/'+pkg]);
    assert.deepEqual(fs.readFileSync(path.join(f.root,dest)),A);
    assert.deepEqual(fs.readFileSync(path.join(f.packages,'meion/old',pkg)),B);
    if (split) assert.ok(f.attributionRepo.listParticipants(800).some(p=>p.artist_id===f.group));
    for (const scope of [owner,f.group,null]) {
      const cards = f.cards(scope);
      assert.equal(cards.length,1);
      const [card] = cards;
      assert.equal(card.workId,f.workId);
      assert.equal(card.artistId,owner);
      assert.equal(card.association,scope===f.group);
      assert.equal(card.relPath,dest);
      assert.equal(card.owned,1);
    }
    assert.equal(f.reads.previewFacts(f.workId).relPath,dest);
    assert.equal(f.reads.revealTarget(f.workId).relPath,dest);
    assert.equal((await f.request()).reason,'local_complete');
  });
}

test('479 启动读取存量 Y circle，重复启动仅一个社团，独立视图含无 PID 合作作品', async t => {
  const f = await setup(t,{existing:true,releasedByPerson:true});
  const { onTags } = createSocietyServices(f.repo);
  indexStoredCircles(f.db,onTags);
  indexStoredCircles(f.db,onTags);
  const rows = f.repo.listSocieties({status:'confirmed'});
  assert.deepEqual(rows.map(s=>s.name),[circle]);
  const {viewId} = f.view.buildView({societyId:rows[0].id});
  assert.deepEqual(f.view.itemsOf(viewId).map(c=>[c.workId,c.artistId]),[[f.workId,f.artist]]);
  assert.equal(f.view.itemsOf(f.view.buildView({societyId:999}).viewId).length,0);
});
