import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
const load = name => import(pathToFileURL(path.resolve(name)));
const sharp = createRequire(path.resolve('package.json'))('sharp');
const { downloadIntegrationFixture, tick } = await load('tests/integration/download/_fixture.js');
const { createAdmission } = await load('src/server/platform/works/admission.js');
const { createCrawlRepository } = await load('src/server/crawl/repository.js');
const { createWaterfallDomain } = await load('src/server/waterfall/domain.js');
const { createAdapterRegistry } = await load('src/server/platform/adapters/registry.js');
const { assertOriginalAdmission, assertOriginalFileAdmission } = await load('src/server/download/size-admission.js');
const { createHttpTransfer } = await load('src/server/download/transfer.js');
const { createOriginalSink } = await load('src/server/download/writer.js');
const hash = bytes => createHash('md5').update(bytes).digest('hex');
const image = (background, width=2000) => sharp({create:{width,height:900,channels:3,background}}).png().toBuffer();

async function waitState(repo, id, state) {
  for (let i=0; i<4000; i++) {
    const task = repo.getTask(id);
    if (task.status === state) return task;
    await new Promise(resolve => setTimeout(resolve, 1));
  }
  throw Error(`task ${id} did not enter ${state}`);
}

test('R12: disproved download alternative cannot overwrite another version', async t => {
  const [oldBytes, newBytes, invalidAlt] = await Promise.all([
    image('#123456'), image('#432187'), image('#567123', 1800),
  ]);
  const url = 'https://files.yande.re/image/original/';
  const v1url = url+'v1.png', v2url = url+'v2.png';
  const altUrl = 'https://files.yande.re/jpeg/v1.jpg';
  const size = {width:2000, height:900};
  let firstVariant = true;
  const transfers = [], scheduled = [];
  let permitAlt;
  const blocked = new Promise(resolve => { permitAlt=resolve; });
  let liveTransfer;
  const f = downloadIntegrationFixture(t, {
    resolveCard: async () => ({
      artistId:1, artistName:'Audit', sourcePid:'910',
      url: firstVariant ? v1url : v2url,
      contentKey: hash(firstVariant ? oldBytes : newBytes),
      candidates: firstVariant ? [
        {...size,type:'original',url:v1url,size:41943040},
        {...size,type:'jpeg',url:altUrl,size:invalidAlt.length},
      ] : [{...size,type:'original',url:v2url,size:newBytes.length}],
    }),
    transfer: async task => {
      transfers.push({url:task.url, stream:task.stream, target:task.target_rel_path});
      return liveTransfer(task);
    },
    verifyOriginal:assertOriginalAdmission, schedule: fn => scheduled.push(fn),
  });
  liveTransfer = createHttpTransfer({
    get: async url => {
      if (url===altUrl) await blocked;
      return {ok:true,status:200,body:url===altUrl ? invalidAlt : newBytes};
    },
    getStream: async (url, {onChunk}) => {
      assert.equal(url, v1url);
      await onChunk(oldBytes.subarray(0, 4096));
      await onChunk(oldBytes.subarray(4096));
      return {ok:true,status:200};
    },
    openSink: task => createOriginalSink({root:f.libraryRoot, relPath:task.target_rel_path}),
    verifyStreamed: assertOriginalFileAdmission,
  });
  const artistId = Number(f.db.prepare("INSERT INTO artist(status) VALUES ('confirmed')").run().lastInsertRowid);
  f.library.repo.upsertFolder({artistId,relPath:'Audit'});
  const imported = await image('#791a58');
  const importPath = path.join(f.libraryRoot,'Audit','yande.re 910-1.png');
  mkdirSync(path.dirname(importPath),{recursive:true});
  writeFileSync(importPath,imported);
  f.library.repo.upsertFile({artistId,relPath:'Audit/yande.re 910-1.png',present:1,owned:1,contentKey:hash(imported),versionId:null});
  const admit = createAdmission(f.db).admitSourceRecord;
  const v1=admit({source:'Y',sourcePid:'910',resolution:'2000x900',contentKey: hash(oldBytes)}, {now:1});
  const shared = admit({source:'D',sourcePid:'911',resolution:'2000x900',contentKey:hash(imported)}, {now:1});
  const crawlRepo = createCrawlRepository(f.db);
  const round = crawlRepo.createRound({batchId:'r13-fallback',kind:'incremental',startedAt:4});
  const released = crawlRepo.recordWork({roundId:round.id,source:'D',workId:shared.workId,artistId,releaseState:'candidate',now:4});
  crawlRepo.setWorkReleaseState(released.id,'released');
  const {repository: readSide} = createWaterfallDomain({db:f.db,identityRepo:f.identityRepo,crawlRepo,libraryRepo:f.library.repo,adapterRegistry:createAdapterRegistry(f.db)});
  function consumer() {
    const card = readSide.cardsOf(artistId).find(card => card.workId === shared.workId);
    const preview = readSide.previewFacts(shared.workId).relPath;
    const reveal = readSide.revealTarget(shared.workId)?.relPath ?? null;
    return {status:card.downloadState,preview,reveal};
  }
  const sharedBefore=consumer();
  assert.equal(sharedBefore.status,'downloaded');
  const request = () => f.controls.request({workId:v1.workId,pageKey:null});
  f.service.start();
  const a=await request();
  assert.equal(a.created,true);
  await waitState(f.repo,a.task.id,'running');
  const v2=admit({source:'Y',sourcePid:'910',resolution:'2000x900',contentKey:hash(newBytes)},{now:2});
  assert.equal(v2.result,'versioned');
  firstVariant=false;
  const b=await request();
  assert.equal(b.created,true);
  const bDone=await waitState(f.repo,b.task.id,'completed');
  const bPath=path.join(f.libraryRoot,bDone.target_rel_path);
  const before=hash(readFileSync(bPath));
  assert.equal(before,hash(newBytes));
  permitAlt();
  await waitState(f.repo,a.task.id,'failed');
  scheduled.shift()();
  const aDone=await waitState(f.repo,a.task.id,'completed');
  const after=hash(readFileSync(bPath));
  const files=readdirSync(path.join(f.libraryRoot,'Audit'));
  const row=f.library.repo.getFile(artistId,bDone.target_rel_path);
  console.log('R12_FALLBACK '+JSON.stringify({aReserved:a.task.original_rel_path,aPath:aDone.target_rel_path,
    bPath:bDone.target_rel_path,before,after,dataVersion:row.versionId,firstVersion:v1.versionIds[0],
    secondVersion:v2.versionIds[0],files,transfers,sharedBefore,sharedAfter:consumer(),importedBefore:hash(imported),importedAfter:hash(readFileSync(importPath)),libraryRow:f.library.repo.getFile(artistId,"Audit/yande.re 910-1.png")}));
  assert.equal(after, hash(newBytes), 'preserve v2 bytes');
  assert.equal(hash(readFileSync(importPath)), hash(imported), 'fallback must not replace a library file absent from the task table');
  assert.equal(files.length,3);
});
