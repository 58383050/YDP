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
  test('472/474 ' + source + ' 单站明确分类即建档，重复访问不重复，不猜成员', t => {
    const { db, identityRepo } = libraryFixture(t);
    const admission = createVisitAdmission(db, { onTags: createSocietyServices(identityRepo).onTags });
    const record = {source, sourcePid:'21', resolution:'500x700', pages:[{resolution:'500x700'}],
      tags:['group','person','circle'], tagTypes:{group:'circle', person:'artist', missing:'circle'}};
    for (let i=0;i<2;i++) admission.admitSourceRecord(record,{now:1});
    assert.deepEqual(listForPanel(identityRepo).map(s=>[s.name,s.type]), [['group','society']]);
    const matches = siteWorksOfSociety(identityRepo, listForPanel(identityRepo)[0].id);
    assert.equal(matches([record]),true);
    assert.equal(matches([{source:source === 'Y' ? 'D' : 'Y',sourcePid:'21'}]),false);
    assert.deepEqual(identityRepo.listSocietyRelations(), []);
  });
}

test('472 低优先来源证明社团，保留 Y 标签和同作品独立证据', t => {
  const {db,identityRepo} = libraryFixture(t);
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
