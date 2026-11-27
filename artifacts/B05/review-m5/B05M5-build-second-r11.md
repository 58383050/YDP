B05M5_BUILD_REVIEW_SECOND: FAIL 4

## 判定

| 项目 | 判定 |
|---|---|
| I1 改动完备性 | **PASS**。相对 r18，产品源码仅修改 `src/web/main.js`，另新增一份已申报冷启动用例。申报之外的 `src/`、`tests/` 字节差异为 0。 |
| I2 冷启动红→绿 | **PASS**。原四种输入用同一个探针，r18 为 1 绿 3 红，当前为 4 绿。真仓库读面按请求分别记一次列表读取和一次单轮核证。 |
| I3 范围与写方 | **PASS**。选中集合仍由同一个生产投影产出、同一个装配实例持有。三个变量的赋值和清理集合与 r18 一致。O-1 为新增的无效判定，见独立阻断。 |
| I4 一审 r19 的五个 PASS | **FAIL**。I1、I2、I3 成立。D 的指定冷启动可以交付，找到了游标基线并发漏交付及已就绪对照的请求差异。I4 的审核结论也漏掉 C 并发及 O-1。 |
| A | **PASS**。保持后轮可核取的同一输入，新增断言在 r16 红、当前绿。 |
| B | **PASS**。只送尾轮事件，25 个未读轮全部交付。 |
| C | **FAIL**。第一会话先提交的原时序已绿，两会话同时应用仍交付两次。见 C。 |
| D | 原冷启动输入 **PASS**。无游标且基线响应与完成事件交错时 **FAIL**，见 D-01。选择先于瀑布流挂载的对照保留一次交付，但请求不同，见 O-5。 |
| 一审 O-1 | **FAIL**，升为阻断。删除首项后全部外部输出相同，首次空基线少一次无效果的内部调用。 |
| 一审 O-2 | **PASS**，不升。首次空基线和同样的空面板重达均零读取、零通知、零游标写；后来真实选择可补取。 |
| 一审 O-3 | **PASS**，不升。用例内联投影和生产投影在本轮输入一致。独立探针直接调用生产投影及生产装配原文。 |
| 一审 O-4 | **PASS**，不升。存档探针确有两份手写表达式。本席的红绿证据取已校验的两版生产原文。 |
| 一审 O-5 | **FAIL**，升为阻断。审核页首屏完成面板读取后再切瀑布流，当前多一次补取；这是可达的已就绪对照。 |

## 反例输出

仓根以 PowerShell 执行下附标准输入探针。探针调用产品导出、生产装配原文、原样页面挂载及真实事件广播器。数据库和游标均在内存，浏览器 `open` 由 EventTarget 派发。未运行项目测试套件、构建或提交。

### I1 与 I3

```powershell
$r11Manifest | node --input-type=module -
$r11State | node --input-type=module -
rg -l 'selectionKnown|selectionSubscribers' src
rg -c 'mode === .legacy.' artifacts/B05/m5/build/probe-r23-d.mjs
```

```text
BASE 580 b8fb6f02bb69ac073bee7bb515c9e9604fc8241e033e86211236c67e1bcda605 CURRENT 581 8148e063b1b0a04bd171f7438fbf1a272103e1cdbd3eeaecd717819a56623445
ADDED ["tests/integration/waterfall/684-cold-start-baseline.test.js"] MODIFIED ["src/web/main.js"] REMOVED []
src/web/main.js ["a7bcba31b258ee85d9eca55cf1200204e65d9c1f99f7f4025480001443c5cca9",6333] ["e67a133e0ab56051e7fb74516b977ab632f14553a79ab72fab2c93889d4a6ff0",6673]
tests/integration/waterfall/684-cold-start-baseline.test.js null ["0c6e11771d205018cfab462ef6cf42dbad3ba0351559800e5740214dcf3463d9",6930]
SAME src/web/waterfall/similarity-session.js true
SAME src/web/waterfall/WaterfallPage.vue true
SAME src/web/shell/stream-wiring.js true
R18_RED_MAIN_MATCH true
CODE_COUNT 0
{"sha":"a7bcba31b258ee85d9eca55cf1200204e65d9c1f99f7f4025480001443c5cca9","writes":{"selection":["declare","assign"],"selectionKnown":["declare","assign"],"selectionSubscribers":["declare","assign","clear"]},"exports":0}
{"sha":"e67a133e0ab56051e7fb74516b977ab632f14553a79ab72fab2c93889d4a6ff0","writes":{"selection":["declare","assign"],"selectionKnown":["declare","assign"],"selectionSubscribers":["declare","assign","clear"]},"exports":0}
O3 {"input":[[9,true],[2,1],[3,true],[4,false]],"product":[3,9],"fixture":[3,9]}
src\web\main.js
1
```

### A、B 与 D 原始红绿

```powershell
$r11Behavior | node --input-type=module -
```

A 输入同画师两轮、游标 0、两个完成事件、视图恒失败，断言后轮没有发出单轮读取。B 输入同画师 25 轮，只送尾轮事件，视图均成功。

```text
A {"version":"r16","fetchRound":[1,2],"applies":3,"notice":[],"cursor":"0","assertion":"FAIL"}
A {"version":"r11","fetchRound":[1],"applies":2,"notice":[],"cursor":"0","assertion":"PASS"}
B {"version":"r17","delivered":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],"since":[[1,0,20]],"cursor":"20","unread":[21,22,23,24,25]}
B {"version":"r11","delivered":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25],"since":[[1,0,20],[1,20,20]],"cursor":"25","unread":[]}
```

D 四种输入为持久游标 0 的冷启动、无游标的冷启动、挂载前选择已知、同份面板重复到达。旧字节与候选均运行同一输入和期望。首个面板基线到达前两个恢复入口均零读取。

```text
D {"version":"r18","mode":"cold","route":"home","before":{"since":[],"round":[],"notice":[],"cursor":"0","writes":0,"unread":[1]},"after":{"since":[],"round":[],"notice":[],"cursor":"0","writes":0,"unread":[1]},"signals":0}
I2 {"version":"r18","pass":1,"fail":3}
D {"version":"r11","mode":"cold","route":"home","before":{"since":[],"round":[],"notice":[],"cursor":"0","writes":0,"unread":[1]},"after":{"since":[[1,0,20]],"round":[1],"notice":[1],"cursor":"1","writes":1,"unread":[]},"signals":1}
D {"version":"r11","mode":"no-cursor","route":"home","before":{"since":[],"round":[],"notice":[],"cursor":null,"writes":0,"unread":[]},"after":{"since":[[1,null,1],[1,1,20]],"round":[],"notice":[],"cursor":"1","writes":1,"unread":[]},"signals":1}
I2 {"version":"r11","pass":4,"fail":0}
```

### C · 一次广播在重叠应用时交付两次

沿用同一命令。两会话共享游标 0，收到同一次生产广播。先按一审的串行输入执行。并发输入中让两个视图回调在收到帧后都挂起，待记录各自进入回调再放行，两者都应用成功。

```text
C {"mode":"old-serial","publish":1,"frames":[1,1],"views":[1,1],"notice":[[1],[1]],"cursor":"1","writes":1}
C {"mode":"serial","publish":1,"frames":[1,1],"views":[1,0],"notice":[[1],[]],"cursor":"1","writes":1}
C-before-completion {"mode":"overlap","views":[1,1],"cursor":"0","writes":0}
C {"mode":"overlap","publish":1,"frames":[1,1],"views":[1,1],"notice":[[1],[1]],"cursor":"1","writes":1}
```

**FAIL**。期望第 1 轮应用、交付各一次。并发输入实得两次应用与两次交付，持久写入仍只有一次。最高要求 1，§2.6 一次性消费。

### D-01 · 无游标冷启动时，基线取数先完成，响应后到，第一轮永久漏取

沿用同一命令。初始无游标，首个面板已经选中画师，数据库为基线请求取到值 0。对照组先交付该请求响应。反例组暂缓响应，随后在同一画师完成第 1、2 轮，只送到第 2 轮的 SSE，等会话处理后才放行基线响应并再次补取。

```text
D-pending-baseline {"mode":"baseline-first","sampled":0,"cursor":null,"since":[[1,null,1],[1,null,20]]}
D-baseline-race {"mode":"baseline-first","first":1,"second":2,"since":[[1,null,1],[1,null,20],[1,0,20],[1,2,20]],"round":[1,2],"notice":[1,2],"cursor":"2","writes":3,"unread":[],"server":[1,2]}
D-pending-baseline {"mode":"event-first","sampled":0,"cursor":null,"since":[[1,null,1],[1,null,20]]}
D-baseline-race {"mode":"event-first","first":1,"second":2,"since":[[1,null,1],[1,null,20],[1,null,20],[1,2,20]],"round":[2],"notice":[2],"cursor":"2","writes":1,"unread":[],"server":[1,2]}
```

**FAIL**。期望基线 0 之后的两轮按序交付。先收到第 2 轮事件时，第 1 轮仍在服务器完成列表，随后从水位 2 补取已为空。最高要求 1，§2.6 ①、②。

### O-1 · 同一组输入下附加判定没有业务作用

沿用同一命令，只在内存评估中去掉候选条件首项。比较读列表、核证、通知、写入、持久游标与剩余未读行。首次空面板的内部订阅调用次数单独记录。

```text
O1 {"mode":"cold","externalEqual":true,"signals":[1,1],"emptySignals":[null,null]}
O1 {"mode":"no-cursor","externalEqual":true,"signals":[1,1],"emptySignals":[null,null]}
O1 {"mode":"known-real","externalEqual":true,"signals":[1,1],"emptySignals":[null,null]}
O1 {"mode":"empty","externalEqual":true,"signals":[2,1],"emptySignals":[1,0]}
```

**FAIL**。首个基线非空时集合已从空变为非空，首项没有独立行为。首个基线为空时仅多调用一次空集合订阅，零读取、零写入、零交付。建立同份空选择后再真正选择，两个版本都交付第 1 轮。最高要求 4。

### O-5 · 选择先于瀑布流挂载的可达时序发生额外读取

沿用同一命令。起始路由 `#/review`，真实路由解析为 `review`，对应页面没有瀑布流订阅。先派发首连，再交付首个面板结果 `[1]`。切到 `#/` 后执行原样瀑布流挂载。游标 0、第 1 轮已完成，无新 SSE 事件。

```text
D {"version":"r18","mode":"known-real","route":"review","baseline":{"since":[],"round":[],"notice":[],"cursor":"0","writes":0,"unread":[1]},"navigation":"home","after":{"since":[[1,0,20]],"round":[1],"notice":[1],"cursor":"1","writes":1,"unread":[]},"signals":0}
D {"version":"r11","mode":"known-real","route":"review","baseline":{"since":[[1,0,20]],"round":[1],"notice":[],"cursor":"0","writes":0,"unread":[1]},"navigation":"home","after":{"since":[[1,0,20],[1,1,20]],"round":[1],"notice":[1],"cursor":"1","writes":1,"unread":[]},"signals":1}
```

**FAIL**。期望已就绪对照的行为保持一致。最终通知和游标相同。候选在瀑布流挂载之前已发出两次读取，挂载后再读一次空列表，合计从 2 次变为 3 次。上一条 O-1 删除实验不改变这条请求差异。最高要求 1，本轮 D 的对照条件。

### 可复现命令

以下整段在仓根执行。各探针输出实际值。Node 退出 0 表示探针完成，业务判定看上面的输出。



```powershell
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$r11Manifest = @'
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { createHash } from 'node:crypto';
const sha = data => createHash('sha256').update(data).digest('hex');
const basePath = 'D:/tmp/b05m5-r18-manifest.tsv';
const raw = readFileSync(basePath);
const base = new Map(raw.toString().replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(s=>{
  const [path,hash,bytes]=s.split('\t');
  return [path.replaceAll('\\','/'),[hash.toLowerCase(),Number(bytes)]];
}));
const root = process.cwd();
const entries = ['src','tests'].flatMap(sub=>readdirSync(join(root,sub),{recursive:true,withFileTypes:true})
  .filter(f=>f.isFile()).map(f=>{
    const abs=join(f.parentPath,f.name);
    const data=readFileSync(abs);
    return [relative(root,abs).replaceAll('\\','/'),[sha(data),data.length]];
  })).sort(([a],[b])=>a<b?-1:a>b?1:0);
const now = new Map(entries);
const add = [...now.keys()].filter(k=>!base.has(k));
const drop = [...base.keys()].filter(k=>!now.has(k));
const edit = [...now.keys()].filter(k=>base.has(k)&&now.get(k).join()!==base.get(k).join());
console.log('BASE',base.size,sha(raw),'CURRENT',now.size,sha(entries.map(([k,[h,n]])=>[k,h,n].join('\t')+'\n').join('')));
console.log('ADDED',JSON.stringify(add),'MODIFIED',JSON.stringify(edit),'REMOVED',JSON.stringify(drop));
for(const k of [...edit,...add])console.log(k,JSON.stringify(base.get(k)??null),JSON.stringify(now.get(k)??null));
for(const k of ['src/web/waterfall/similarity-session.js','src/web/waterfall/WaterfallPage.vue','src/web/shell/stream-wiring.js'])console.log('SAME',k,now.get(k).join()===base.get(k).join());
console.log('R18_RED_MAIN_MATCH',sha(readFileSync('D:/tmp/b05m5-r17-20261121/src/web/main.js'))===base.get('src/web/main.js')[0]);
const extensions=new Set('.js .mjs .cjs .jsx .ts .tsx .vue .css .scss .sass .less .html'.split(' '));
console.log('CODE_COUNT',entries.filter(([k,[h,n]])=>extensions.has(extname(k))&&n>20000).length);
'@

$r11State = @'
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import parser from '@babel/parser';
import { selectedArtistIdsOf } from './src/web/waterfall/similarity-model.js';
const names=['selectionKnown','selection','selectionSubscribers'];
function app(file){
  const text=readFileSync(file,'utf8');
  const root=parser.parse(text,{sourceType:'module'}).program;
  const writes={};
  const hit=(n,kind)=>{if(names.includes(n?.name))(writes[n.name]??=[]).push(kind);};
  const walk=(n)=>{
    if(!n||typeof n.type!=='string')return;
    if(n.type==='VariableDeclarator')hit(n.id,'declare');
    if(n.type==='AssignmentExpression')hit(n.left,n.right.type==='NullLiteral'?'clear':'assign');
    for(const v of Object.values(n))if(Array.isArray(v))v.forEach(walk);else walk(v);
  };
  const boot=root.body.find(n=>n.id?.name==='bootstrap');
  walk(boot);
  console.log(JSON.stringify({sha:createHash('sha256').update(text).digest('hex'),writes,exports:root.body.filter(n=>n.type.startsWith('Export')).length}));
}
app('D:/tmp/b05m5-r17-20261121/src/web/main.js');
app('src/web/main.js');
const fixture=readFileSync('tests/integration/waterfall/684-cold-start-baseline.test.js','utf8');
const line=fixture.match(/const next = ([^;]+);/)[1];
const fixtureProjection=Function('panel','return '+line);
const panel={artists:[{artistId:9,selected:true},{artistId:2,selected:1},{artistId:3,selected:true},{artistId:4,selected:false}]};
console.log('O3',JSON.stringify({input:panel.artists.map(r=>[r.artistId,r.selected]),product:selectedArtistIdsOf(panel),fixture:fixtureProjection(panel)}));
'@

$r11Behavior = @'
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
'@

$r11Manifest | node --input-type=module -
$r11State | node --input-type=module -
$r11Behavior | node --input-type=module -
```

