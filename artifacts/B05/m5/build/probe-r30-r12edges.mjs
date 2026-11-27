import { DatabaseSync } from 'node:sqlite';
import { migrate } from './src/server/db.js';
import { createSimilarityRepository } from './src/server/similarity/repository.js';
import { createSimilaritySession } from './src/web/waterfall/similarity-session.js';
function env(initial, fetchList, lookup, apply=()=>true) {
 const db=new DatabaseSync(':memory:');migrate(db);db.exec('INSERT INTO artist(id) VALUES(1)');
 const repo=createSimilarityRepository(db);const reads=[],got=[],notices=[];let cursor=initial,change;
 const page=(a,c,l)=>repo.listCompletedRoundsAfter(a,{afterCompletedSeq:c,limit:l});
 const s=createSimilaritySession({
  selectedArtists:()=>[1],subscribeSelectionChanged:fn=>change=fn,
  storage:{getItem:()=>cursor,setItem:(_k,v)=>{cursor=v;}},
  fetchSince:async(a,c,l)=>{reads.push([a,c,l]);return fetchList?fetchList(a,c,l,()=>page(a,c,l)):page(a,c,l);},
  fetchRound:async(artistId,roundId)=>{got.push(roundId);const fact=repo.getRoundById({artistId,roundId});return lookup?lookup(roundId,fact):fact;},
  notify:x=>notices.push(x.completedSeq)
 });
 s.subscribeApplied(apply);s.start();
 return {s,row(){const {roundId}=repo.startRound({artistId:1,cards:[]});repo.completeRound({roundId,build:()=>[],decide:()=>false});return roundId;},
  event:roundId=>s.handleWaterfallEvent({kind:'similarity-complete',artistId:1,roundId}),
  change:()=>change(),
  state:()=>({reads,got,notices,cursor,unread:page(1,Number(cursor),50).rounds.map(x=>x.completedSeq)}),
  close:()=>{s.stop();db.close();}};
}
const turn=()=>new Promise(r=>setImmediate(r));
for(const mode of ['sample0','sampleN']){
 let release;const gate=new Promise(r=>release=r);
 const e=env(null,async(_a,c,l,query)=>{
  if(c!==null||l!==1)return query();
  const early=mode==='sample0'?query():null;
  await gate;
  return early??query();
 });
 const first=e.change();
 if(mode==='sample0')e.row();
 await e.event(e.row());
 await first;
 release();await turn();await turn();
 console.log('D-no-next',JSON.stringify({mode,...e.state()}));
 await e.s.flush();
 console.log('D-next-control',JSON.stringify({mode,...e.state()}));
 e.close();
}
{
 let gateRelease,snapshotRead;
 const gate=new Promise(r=>gateRelease=r), ready=new Promise(r=>snapshotRead=r);
 let first=true;
 const e=env('4',async(_a,_c,_l,query)=>{
  const snapshot=query();
  if(first){first=false;snapshotRead(snapshot.rounds.length);await gate;}
  return snapshot;
 });
 for(let i=0;i<4;i++)e.row();
 const active=e.s.flush();const snapshotSize=await ready;
 const dropped=e.row(), hinted=e.row();
 const event=e.event(hinted);gateRelease();await Promise.all([active,event]);
 await e.s.flush();
 console.log('S02',JSON.stringify({snapshotSize,dropped,hinted,...e.state()}));
 e.close();
}
for(const mode of ['verify','view']){
 let failed=true;const timers=[];
 const real=globalThis.setTimeout, realClear=globalThis.clearTimeout;
 globalThis.setTimeout=(fn,ms)=>{const t={fn,ms,unref(){}};timers.push(t);return t;};
 globalThis.clearTimeout=()=>{};
 const e=env('1',null,(_id,fact)=>mode==='verify'&&failed?null:fact,()=>mode!=='view'||!failed);
 try {
  await e.event(e.row());
  console.log('S03-first',JSON.stringify({mode,timers:timers.map(t=>t.ms),...e.state()}));
  failed=false;
  for(const t of [...timers])t.fn();
  await turn();
  console.log('S03-idle',JSON.stringify({mode,timers:timers.map(t=>t.ms),...e.state()}));
  await e.s.flush();
  console.log('S03-next-control',JSON.stringify({mode,timers:timers.map(t=>t.ms),...e.state()}));
 } finally {e.close();globalThis.setTimeout=real;globalThis.clearTimeout=realClear;}
}
