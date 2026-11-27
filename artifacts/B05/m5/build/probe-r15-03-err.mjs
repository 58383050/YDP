import { createWaterfallEnv } from "../../../../tests/integration/waterfall/_waterfall-fixture.js";
import { createSimilarityRepository } from "../../../../src/server/similarity/repository.js";
import { createPairExecutor } from "../../../../src/server/similarity/executor.js";
import { createSimilarityRunner } from "../../../../src/server/similarity/runner.js";
import { createWaterfallDomain } from "../../../../src/server/waterfall/domain.js";
const t = { after(){} };
const env = createWaterfallEnv(t);
const ownerId = env.seed.artist({});
const round = env.seed.round();
const workIds=[];
for (let i=1;i<=4;i+=1){const w=env.seed.work({source:'Y',sourcePid:String(i),postedAt:i*100});env.seed.release({roundId:round.id,artistId:ownerId,source:'Y',workId:w});workIds.push(w);}
const repository = createSimilarityRepository(env.db,{clock:env.clock});
const wf = createWaterfallDomain({db:env.db,identityRepo:env.identityRepo,crawlRepo:env.crawlRepo,libraryRepo:env.libraryRepo,adapterRegistry:env.adapterRegistry,similarityRead:()=>null,clock:env.clock});
const ordinal=new Map(workIds.map((w,i)=>[w,i+1]));
const executor = createPairExecutor({repository,metricsOfPair:async(a,b)=>[a[0],b[0]].sort((x,y)=>x-y),comparePair:([a,b])=>(ordinal.get(a)===1&&ordinal.get(b)===4?'match':'no_match'),factsOf:async(pair)=>[{workId:pair.workId,pageKey:pair.pageKey,cover:Buffer.from([pair.workId]),coverState:'ready'},{workId:pair.peerWorkId,pageKey:pair.peerPageKey,cover:Buffer.from([pair.peerWorkId]),coverState:'ready'}]});
const published=[];
const runner=createSimilarityRunner({repository,executor,publish:(d)=>published.push(d),cardsOf:wf.repository.cardsOf,orderOf:wf.orderProjection.orderKeys,relatedRoundOf:()=>round.id,roundSettledOf:()=>true,warmAdmitted:()=>{}});
executor.subscribePairCompleted((e)=>runner.runPending({artistId:e.artistId}).catch((err)=>console.log('REENTRY_ERR', err && err.message)));
runner.startForSelection([ownerId]);
try { await runner.runPending({artistId:ownerId}); } catch (err) { console.log('RUN_ERR', err); }
await new Promise(r=>setTimeout(r,300));
const r = repository.getLatestRound(ownerId);
console.log('status',r?.status,'seq',r?.completedSeq,'reordered',r?.reordered);
console.log('published',published.map(p=>p.kind));
