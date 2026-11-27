import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { EventEmitter } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import parser from '@babel/parser';
import { migrate } from './src/server/db.js';
import { createSimilarityRepository } from './src/server/similarity/repository.js';
import { createEventStream, WATERFALL_CHANGED } from './src/server/artist-panel/stream.js';
import { createStreamHandlers } from './src/web/shell/stream-wiring.js';
import { stream, close } from './src/web/shell/panel-stream.js';
import { selectedArtistIdsOf } from './src/web/waterfall/similarity-model.js';
import { parseHash } from './src/web/shell/routes.js';

const cwd=process.cwd();
const old16='D:/tmp/b05m5-r16-20261121';
const old17='D:/tmp/b05m5-r17-20261121';
const loadSession=async(root)=>(await import(pathToFileURL(root+'/src/web/waterfall/similarity-session.js'))).createSimilaritySession;
const current=await loadSession(cwd), r16=await loadSession(old16), r17=await loadSession(old17);
const show=(tag,body)=>console.log(tag,JSON.stringify(body));
const nextTurn=()=>new Promise(resolve=>setImmediate(resolve));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

function makeEnv(value='0'){
  const db=new DatabaseSync(':memory:');
  migrate(db);
  db.exec('INSERT INTO artist (id) VALUES (1)');
  const repo=createSimilarityRepository(db);
  const map=new Map();
  if(value!=null) map.set('similarity_cursor_1',value);
  const cursor=()=>map.get('similarity_cursor_1')??null;
  const sessions=[];
  let writes=0;
  const row=()=>{
    const {roundId}=repo.startRound({artistId:1,cards:[]});
    repo.completeRound({roundId,build:()=>[],decide:()=>false});
    return roundId;
  };
  const event=(id)=>({kind:'similarity-complete',artistId:1,roundId:id});
  function make(create,{scope=()=>[1],subscribe=()=>{},gateSince=(_a,_c,_l,page)=>page}={}){
    const since=[], rounds=[], notices=[];
    let views=0;
    const session=create({
      storage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>{writes+=1;map.set(k,v);}},
      selectedArtists:scope,subscribeSelectionChanged:subscribe,
      fetchSince:async(artistId,c,limit)=>{
        since.push([artistId,c,limit]);
        const page=repo.listCompletedRoundsAfter(artistId,{afterCompletedSeq:c,limit});
        return gateSince(artistId,c,limit,page);
      },
      fetchRound:async(artistId,roundId)=>{
        rounds.push(roundId);
        return repo.getRoundById({artistId,roundId});
      },
      notify:d=>notices.push(d.completedSeq)
    });
    const view=(apply)=>{views+=1;return apply();};
    sessions.push(session);
    return {session,since,rounds,notices,views:()=>views,view,attach:(apply)=>session.subscribeApplied(()=>view(apply))};
  }
  const unread=()=>repo.listCompletedRoundsAfter(1,{afterCompletedSeq:cursor()==null?null:Number(cursor())}).rounds.map(r=>r.completedSeq);
  const all=()=>repo.listCompletedRoundsAfter(1,{afterCompletedSeq:0}).rounds.map(r=>r.completedSeq);
  return {row,event,cursor,make,unread,all,writes:()=>writes,stop:()=>{sessions.forEach(c=>c.stop());db.close();}};
}

for(const [version,create] of [['r16',r16],['r11',current]]){
  const e=makeEnv(), c=e.make(create);
  try{
    c.attach(()=>false);
    await c.session.start();
    await c.session.handleWaterfallEvent(e.event(e.row()));
    await c.session.handleWaterfallEvent(e.event(e.row()));
    const hit=c.rounds.includes(2);
    show('A',{version,fetchRound:c.rounds,applies:c.views(),notice:c.notices,cursor:e.cursor(),assertion:!hit?'PASS':'FAIL'});
  }finally{e.stop();}
}
for(const [version,create] of [['r17',r17],['r11',current]]){
  const e=makeEnv(),c=e.make(create);
  try{
    c.attach(()=>true);
    await c.session.start();
    let last;
    for(let i=0;i<25;i++) last=e.row();
    await c.session.handleWaterfallEvent(e.event(last));
    show('B',{version,delivered:c.notices,since:c.since,cursor:e.cursor(),unread:e.unread()});
  }finally{e.stop();}
}
for(const [mode,create] of [['old-serial',r17],['serial',current],['overlap',current]]){
  const e=makeEnv(), clients=[e.make(create),e.make(create)];
  const pub=createEventStream();
  const frame=[[],[]];
  let release;
  const barrier=new Promise(resolve=>{release=resolve;});
  const sink=i=>Object.assign(new EventEmitter(),{writeHead(){},end(){this.emit('close');},
    write(x){if(x.startsWith('event: '))frame[i].push(x.split('\ndata: ')[1].trim());}});
  try{
    for(const [i,c] of clients.entries()){
      c.attach(()=>mode==='overlap'?barrier:true);
      await c.session.start();
      pub.subscribe(sink(i));
    }
    pub.publish(WATERFALL_CHANGED,e.event(e.row()));
    const enter=i=>createStreamHandlers({session:clients[i].session})[WATERFALL_CHANGED]({data:frame[i][0]});
    if(mode==='overlap'){
      const running=[enter(0),enter(1)];
      await nextTurn();
      show('C-before-completion',{mode,views:clients.map(c=>c.views()),cursor:e.cursor(),writes:e.writes()});
      release(true);
      await Promise.all(running);
    }else{
      await enter(0);await enter(1);
    }
    show('C',{mode,publish:1,frames:frame.map(f=>f.length),views:clients.map(c=>c.views()),notice:clients.map(c=>c.notices),
      cursor:e.cursor(),writes:e.writes()});
  }finally{pub.close();e.stop();}
}

const vue=readFileSync('src/web/waterfall/WaterfallPage.vue','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const syntax=code=>parser.parse(code,{sourceType:'module'}).program;
const decl=syntax(vue).body.find(n=>n.type==='ExportDefaultDeclaration').declaration;
const mounted=decl.properties.find(n=>n.key?.name==='mounted');
const pageMount=Function('onColumnsChanged','return ({'+vue.slice(mounted.start,mounted.end)+'}).mounted;')(()=>()=>{});

function rootScope(version){
  const root=version==='r18'?old17:cwd;
  const source=readFileSync(root+'/src/web/main.js','utf8');
  const boot=syntax(source).body.find(n=>n.id?.name==='bootstrap');
  const body=boot.body.body;
  const begin=body.find(n=>n.declarations?.some(d=>d.id.name==='selection')).start;
  const end=body.find(n=>n.id?.name==='syncSelection').end;
  let chunk=source.slice(begin,end);
  if(version==='no-first-term') {
    const term='!selectionKnown || ';
    if(chunk.split(term).length!==2) throw Error('wrong source');
    chunk=chunk.replace(term,'');
  }
  const create=Function('createSimilaritySession','selectedArtistIdsOf',chunk+'\nreturn {syncSelection,similaritySession};');
  return made=>create((opts)=>made(opts),selectedArtistIdsOf);
}

async function cold(version,mode){
  const e=makeEnv(mode==='no-cursor'?null:'0');
  let c, signals=0;
  const scope=rootScope(version)(opts=>{
    c=e.make(current,{scope:opts.selectedArtists,subscribe:fn=>opts.subscribeSelectionChanged(()=>{signals+=1;return fn();})});
    return c.session;
  });
  const panel={artists:[{artistId:1,selected:true}]}, empty={artists:[]};
  const observed=()=>({since:c.since.map(x=>[...x]),round:[...c.rounds],notice:[...c.notices],cursor:e.cursor(),writes:e.writes(),unread:e.unread()});
  const snapshots={};
  const flushBarrier=()=>nextTurn();
  const open=()=>{
    const es=stream(createStreamHandlers({session:c.session}));
    es.dispatchEvent(new Event('open'));
    return flushBarrier();
  };
  const mount=()=>{
    pageMount.call({$similarity:c.session,applySimilarityCompletion:()=>c.view(()=>true)});
    return flushBarrier();
  };
  const sendPanel=async (data)=>{scope.syncSelection(data);await flushBarrier();};
  globalThis.EventSource=function(){
    const es=new EventTarget();
    es.close=()=>{};
    return es;
  };
  try{
    const seeded=e.row();
    const initialRoute=parseHash(mode==='known-real'?'#/review':'#/');
    if(seeded!==1) throw Error('unexpected round identity');
    await c.session.start();
    if(mode==='known-exact'||mode==='same') c.attach(()=>true);
    if(mode==='known-real') await open();
    if(mode==='known-exact'||mode==='known-real'||mode==='same') {
      await sendPanel(panel);
      snapshots.baseline=observed();
    }
    if(mode==='known-real') {
      snapshots.navigation=parseHash('#/').page;
      await mount();
    }else if(mode==='same'){
      await sendPanel(panel);
    } else {
      await mount();
      await open();
      snapshots.before=observed();
      if(mode==='empty'){
        await sendPanel(empty);
        snapshots.empty=observed();
        snapshots.emptySignals=signals;
        await sendPanel(empty);
        snapshots.repeated=observed();
      }
      if(mode==='cold'||mode==='no-cursor'||mode==='empty') await sendPanel(panel);
    }
    return {route:initialRoute.page,...snapshots,after:observed(),signals};
  }finally{close();delete globalThis.EventSource;e.stop();}
}
for(const version of ['r18','r11']){
  const verdict=[];
  for(const mode of ['cold','no-cursor','known-exact','same','known-real','empty']){
    const out=await cold(version,mode);
    const a=out.after;
    if(mode==='cold') verdict.push(eq(a.notice,[1])&&a.cursor==='1'&&eq(a.since,[[1,0,20]]));
    if(mode==='no-cursor') verdict.push(a.since[0]?.[1]===null&&eq(a.notice,[])&&eq(a.round,[])&&a.cursor==='1');
    if(mode==='known-exact') verdict.push(eq(a.notice,[1])&&a.cursor==='1'&&a.since[0]?.[1]===0);
    if(mode==='same') verdict.push(eq(a.notice,[1])&&eq(a.since,out.baseline.since));
    show('D',{version,mode,...out});
  }
  show('I2',{version,pass:verdict.filter(Boolean).length,fail:verdict.filter(x=>!x).length});
}
for(const mode of ['cold','no-cursor','known-real','empty']){
  const a=await cold('r11',mode), b=await cold('no-first-term',mode);
  show('O1',{mode,externalEqual:eq(a.after,b.after),signals:[a.signals,b.signals],
    emptySignals:[a.emptySignals??null,b.emptySignals??null]});
}

for(const mode of ['baseline-first','event-first']){
  const e=makeEnv(null);
  let c, resolveBase, sampled;
  const scope=rootScope('r11')(opts=>{
    c=e.make(current,{scope:opts.selectedArtists,subscribe:opts.subscribeSelectionChanged,
      gateSince(_a,c,limit,page){
        if(c!==null||limit!==1)return page;
        sampled=page.nextCompletedSeq;
        return new Promise(resolve=>{resolveBase=()=>resolve(page);});
      }});
    return c.session;
  });
  try{
    await c.session.start();
    pageMount.call({$similarity:c.session,applySimilarityCompletion:()=>c.view(()=>true)});
    await createStreamHandlers({session:c.session}).open();
    scope.syncSelection({artists:[{artistId:1,selected:true}]});
    await nextTurn();
    show('D-pending-baseline',{mode,sampled,cursor:e.cursor(),since:c.since});
    if(mode==='baseline-first'){resolveBase();await nextTurn();}
    const first=e.row(), second=e.row();
    await c.session.handleWaterfallEvent(e.event(second));
    if(mode==='event-first')resolveBase();
    await nextTurn();
    await c.session.flush();
    show('D-baseline-race',{mode,first,second,since:c.since,round:c.rounds,notice:c.notices,cursor:e.cursor(),writes:e.writes(),unread:e.unread(),server:e.all()});
  }finally{e.stop();}
}
