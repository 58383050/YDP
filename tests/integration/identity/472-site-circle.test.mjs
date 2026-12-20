import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { libraryFixture } from '../library/_fixture.js';
import { createVisitAdmission, createMetadata } from '../../../src/server/platform/works/metadata.js';
import { createRecordFetcher } from '../../../src/server/platform/works/record-fetcher.js';
import { createDanbooruClient } from '../../../src/server/platform/adapters/danbooru.js';
import { createPixivClient } from '../../../src/server/platform/adapters/pixiv.js';
import { createSocietyServices, listForPanel, siteWorksOfSociety } from '../../../src/server/identity/societies.js';

for (const source of ['Y', 'D', 'P']) {
  test('472/474 ' + source + ' 站点明确分类先登记社团，侧栏仅唯一同名本地档显示且重复访问幂等', t => {
    const { db, identityRepo } = libraryFixture(t);
    identityRepo.ensureArtistFromFolder('group');
    const admission = createVisitAdmission(db, { onTags: createSocietyServices(identityRepo).onTags });
    const record = {source, sourcePid:'21', resolution:'500x700', pages:[{resolution:'500x700'}],
      tags:['group','remote','person','circle'], tagTypes:{remote:'circle',group:'circle', person:'artist', missing:'circle'}};
    for (let i=0;i<2;i++) admission.admitSourceRecord(record,{now:1});
    assert.deepEqual(identityRepo.listSocieties().map(s=>s.name), ['group','remote']);
    assert.deepEqual(identityRepo.listEvents('site_circle').map(e=>[e.subject,e.detail]),
      [['group',source+':21'],['remote',source+':21']]);
    assert.deepEqual(listForPanel(identityRepo).map(s=>[s.name,s.type]), [['group','society']]);
    const matches = siteWorksOfSociety(identityRepo, listForPanel(identityRepo)[0].id);
    assert.equal(matches([record]),true);
    assert.equal(matches([{source:source === 'Y' ? 'D' : 'Y',sourcePid:'21'}]),false);
    assert.deepEqual(identityRepo.listSocietyRelations(), []);
  });
}

test('472 低优先来源证明社团，保留 Y 标签和同作品独立证据', t => {
  const {db,identityRepo} = libraryFixture(t);
  identityRepo.ensureArtistFromFolder('group');
  const admission = createVisitAdmission(db, { onTags: createSocietyServices(identityRepo).onTags });
  const base = {sourcePid:'31',resolution:'500x700',contentKey:'same'};
  const y = admission.admitSourceRecord({...base,source:'Y',tags:['person']},{now:1});
  const d = admission.admitSourceRecord({...base,source:'D',tags:['group'],tagTypes:{group:'circle'}},{now:2});
  assert.equal(y.workId,d.workId);
  assert.deepEqual(createMetadata(db).tagFactsOf(y.workId).tags,['person']);
  const [society] = listForPanel(identityRepo);
  assert.equal(society.name,'group');
  const matches = siteWorksOfSociety(identityRepo,society.id);
  assert.equal(matches([{source:'D',sourcePid:'31'}]),true);
  assert.equal(matches([{source:'Y',sourcePid:'31'}]),false);
});

test('472 D/P 适配器与取数链传递明确分类，普通文字 circle 不构成分类', async t => {
  const server = http.createServer((req,res)=>{
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify(req.url.startsWith('/posts') ?
      [{id:11,tag_string:'group circle',tag_string_circle:'group'}] :
      {error:false,body:{id:11,tags:{tags:[{tag:'group',type:'circle'},{tag:'circle'}]}}}));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const origin = 'http://127.0.0.1:'+server.address().port;
  const clients = {D:createDanbooruClient({origin}),P:{...createPixivClient({origin}),
    fetchIllustPages:async()=>({ok:true,pages:[]})}};
  const fetcher = createRecordFetcher({clients:s=>clients[s],
    pool:{run:async(_,fn)=>({ok:true,result:await fn(undefined)})}});
  const [p] = await fetcher.fetchIllustRecords('P','1',['11'],'2');
  const [d] = await fetcher.fetchAccountRecords('D','group');
  for (const row of [d,p]) assert.deepEqual(row.tagTypes,{group:'circle'});
});

test('472/474 远端社团先登记，无同名本地档不显示，出现同名档后显示，移除后隐藏', t => {
  const { identityRepo: repo } = libraryFixture(t);
  const { onTags } = createSocietyServices(repo);
  const record = { source: 'Y', sourcePid: '42', tags: ['group'], tagTypes: { group: 'circle' } };
  repo.ensureArtistFromFolder('group_extra');
  onTags(record);
  assert.deepEqual(repo.listSocieties().map(s=>s.name), ['group']);
  assert.deepEqual(repo.listEvents('site_circle').map(e=>[e.subject,e.detail]), [['group','Y:42']]);
  assert.deepEqual(listForPanel(repo), []);
  const old = repo.createSociety({ name: 'old', sourceUrl: null, status: 'confirmed' });
  repo.addEvent('site_circle', old.name, 'Y:42');
  assert.deepEqual(listForPanel(repo), []);
  const id = repo.createArtist();
  repo.setCurrentName(id, 'group', 'manual');
  onTags(record);
  assert.equal(repo.listEvents('site_circle').length, 2);
  assert.deepEqual(listForPanel(repo).map(s => s.artistId), [id]);
  repo.clearForArtist(id);
  assert.deepEqual(listForPanel(repo), []);
  assert.equal(repo.listSocieties().length, 2);
});

test('472 目录与当前名称不同仍按本地目录认定，重名歧义不代选', t => {
  const { db, identityRepo: repo } = libraryFixture(t);
  const id = repo.ensureArtistFromFolder('逆流茶会');
  db.prepare('INSERT INTO artist_folder (artist_id, rel_path) VALUES (?, ?)').run(id, 'niliu_chahui');
  const { onTags } = createSocietyServices(repo);
  onTags({ source: 'Y', sourcePid: '55', tags: ['niliu_chahui'], tagTypes: { niliu_chahui: 'circle' } });
  assert.deepEqual(listForPanel(repo).map(s => s.artistId), [id]);
  repo.ensureArtistFromFolder('niliu_chahui');
  assert.deepEqual(listForPanel(repo), []);
});
