B05M5_BUILD_REVIEW_SECOND: FAIL 4

## 判定

| 项目 | 判定 |
|---|---|
| I1 改动完备性 | 文件级 **PASS**。577 个路径仅两处变更，均属 F-02。既有用例的可执行输入变更漏报，见反例 A，与 I4 同计。 |
| I2 红→绿 | **PASS**。同一组输入切换经核验的会话字节，r16 为 4 绿 3 红，r17 为 7 绿。三条红均出现早轮漏交付或后轮越过未提交早轮。 |
| I3 消费端 | **FAIL**，反例 C。六个旧符号零命中。完成游标推进与通知各有一个代码提交点，另有一次无游标基线写入。已经过持久水位的轮仍可再次应用并通知。 |
| I4 增量资格 | 变更文件、公开返回键和数据契约的范围核对 **PASS**。一审以「收紧」通过既有用例改动的判断 **FAIL**，反例 A。§7 O-1、O-2、O-4 升为阻断。 |
| 一审 §7 O-1 分页 | **FAIL**，反例 B。单次完成事件后，同一画师第 21—25 轮仍未交付。 |
| 一审 §7 O-2 重复完成事件 | **FAIL**，反例 C。同一服务端广播送两条真实订阅边即可触发重复交付，服务端只发布一次。 |
| 一审 §7 O-3 提交顺序 | **PASS**，不升级。两版均为应用成功、写游标、通知。§2.6 的一般顺序文字与前序 r7-01 的明确验收口径有差额，本轮按该具体验收口径判挂载态。 |
| 一审 §7 O-4 挂载与重连 | **FAIL**，反例 D。已有游标、仅一条断线期间的完成事实，重连、回页均未发起补取；真实选择变化入口可读到该轮。§2.6 明定两个恢复入口，后续事件可能一直没有。 |
| 一审 r17 的 PASS 4 | **FAIL 4**，A—D 四个独立反例。既有断言的目标值符合「早轮失败即停」，改动后的用例已失去区分「错误地尝试并成功交付后轮」的能力。 |

## 反例输出

### 候选校验和红绿对照

仓根执行。下列探针由标准输入调用产品导出，SQLite 和游标均在内存。无项目测试命令、构建或提交。

```powershell
node D:/tmp/b05m5-r17-manifest-vs-baseline.cjs D:/tmp/b05m5-r16-manifest.tsv (Get-Location).Path
Get-FileHash -Algorithm SHA256 -LiteralPath 'D:/tmp/b05m5-r16-manifest.tsv' | Select-Object -ExpandProperty Hash
```

```text
baseline files 577 current files 577
ADDED 0
REMOVED 0
MODIFIED 2
  src/web/waterfall/similarity-session.js  12734 -> 11465
  tests/unit/waterfall/1041-cursor-prefix.test.js  10675 -> 15293
CURRENT_SHA 929059885f7f1e8963d7f1f5c36a868e7da23edced387aa9fc547a8e0e9eb0a3
C96212E6318E0DB5ACDEDB337CE10BC4FBFF1868FEA42FCCEB987C76A80EC137
```

独立逐文件复算结果为 `r17COPY_BYTE_DIFF 0 / R16_PROBE_SOURCE_MATCH true / CODE_COUNT 0`。两版会话返回键均为 `start,stop,handleWaterfallEvent,subscribeApplied`。

```powershell
rg -l 'pendingCompletions|replayPending|consumeCompletion|awaitingRetry|commitConsumption|requeueForVerify' src tests
"LEGACY_RG_EXIT=$LASTEXITCODE"
rg -o 'writeSimilarityCursor|advanceCursor|notify\?\.|consumeRound' src/web/waterfall/similarity-session.js |
  Group-Object | Sort-Object Name | ForEach-Object { "$($_.Name)=$($_.Count)" }
```

```text
LEGACY_RG_EXIT=1
advanceCursor=2
consumeRound=4
notify?.=1
writeSimilarityCursor=3
```

下面两次执行使用同一段内存探针。轮 ID 与全局完成序由生产仓库生成，输出的通知对为 `[artistId,completedSeq]`。

```powershell
$r10Probe | node --input-type=module - r16
$r10Probe | node --input-type=module - r17
```

```text
missed-early {"ok":false,"got":[[[1,2]],[],"2"],"want":[[[1,1],[1,2]],[],"2"]}
early-get-fails {"ok":false,"got":[[[1,6]],"6",[],[],"6"],"want":[[],"0",[],[[1,5],[1,6]],"6"]}
sparse-missed {"ok":false,"got":[[[2,2],[1,3]],"3","2"],"want":[[[2,2],[1,1],[1,3]],"3","2"]}
I2 {"version":"r16","scenarios":7,"pass":4,"fail":3}
missed-early {"ok":true,"got":[[[1,1],[1,2]],[],"2"],"want":[[[1,1],[1,2]],[],"2"]}
early-get-fails {"ok":true,"got":[[],"0",[],[[1,5],[1,6]],"6"],"want":[[],"0",[],[[1,5],[1,6]],"6"]}
sparse-missed {"ok":true,"got":[[[2,2],[1,1],[1,3]],"3","2"],"want":[[[2,2],[1,1],[1,3]],"3","2"]}
I2 {"version":"r17","scenarios":7,"pass":7,"fail":0}
```

### A · 改既有断言时同时移除后轮可成功的输入

以 r20 留存差异恢复既有用例并验 r16 清单。复现输入为同画师两轮、游标 0、正确的两条完成事件，两组回调分别是「失败两次后成功」和「始终失败」。

```text
ORIGINAL_ASSERTION_FIXTURE 10675 bfe454b3159005b4ae4ecc1070a3a58ff84f22a8a59b165cdd2e6dcf1891fd17 MATCH true
r16 return state.applies > 2; // 轮 1 首次与重放各失败一次，轮 2 应用成功
r16 assert.deepEqual(notified.map((detail) => detail.roundId), [2], '后轮照常应用与通知');
r17 return false; // 轮 1 的核证已过、视图应用失败：进重试槽，后轮不得越过它
r17 assert.deepEqual(notified, [], '早轮未提交即停：后轮不得越过它交付（方案 §2.6 ②）');
changed-assertion {"version":"r16","fixture":"third-succeeds","applies":3,"notice":[[1,2]],"cursor":"0"}
changed-assertion {"version":"r16","fixture":"always-fails","applies":3,"notice":[],"cursor":"0"}
changed-assertion {"version":"r17","fixture":"third-succeeds","applies":2,"notice":[],"cursor":"0"}
changed-assertion {"version":"r17","fixture":"always-fails","applies":2,"notice":[],"cursor":"0"}
```

判定 **FAIL**。旧实现执行到第三次仍满足改后的空通知断言。保持原输入时，候选才以两次应用、后轮零通知区别于旧实现。施工报告把执行条件的改变写作注释变更，一审只比对了预期值。最高要求 1。

### B · 整批成功后还有未读轮

输入为游标 0、同画师 25 个已完成轮、此前事件均未达，仅送尾轮事件，所有视图应用均成功。期望本次完成补取到 25。

```text
25-rounds {"version":"r17","delivered":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],"reads":[["since",1,0,20]],"cursor":"20","stillUnread":[21,22,23,24,25]}
```

判定 **FAIL**。尾轮自身也未交付。§2.6 明定整批成功并推进后继续下一批。最高要求 1。

### C · 单次广播、共享游标，已交付轮再次应用并通知

两个浏览会话使用同一持久游标，均注册了成功的视图回调。生产事件流发布一次，形成每个订阅者各一帧。先等第一会话提交游标 1，再让第二会话处理其收到的同一广播。期望同一轮持久消费只交付一次。

```text
one-broadcast {"version":"r17","frames":[1,1],"notice":[[[1,1]],[[1,1]]],"cursor":"1","secondWrites":[],"secondReads":[["since",1,1,20],["round",1,1]]}
```

判定 **FAIL**。第二会话已从水位 1 补取空列表，仍交付该轮。旧符号消失与单次持久消费是两项判断。最高要求 1、3。

### D · 已有游标时，仅重连或回页无法补取

输入为画师仍勾选且已有游标 0，断开原连接后完成一轮，重连后无后续完成事件。调用生产事件装配，派发浏览器 `open`。执行候选页面的原样挂载回调。随后触发一次勾选变化接口作阳性对照。期望重连或挂载至少启动一次补取，已完成的第 1 轮可被应用。

```text
reconnect {"listeners":["panel-changed","review-changed","crawl-changed","waterfall-changed"],"frames":[": connected\n\n",": connected\n\n"],"reads":0,"notice":[],"cursor":"0"}
mount {"reads":0,"notice":[],"cursor":"0"}
selection-control {"reads":2,"notice":[[1,1]],"cursor":"1"}
```

判定 **FAIL**。第 1 轮在服务端可读，两个恢复动作均未发出补取请求。§2.6 的断线恢复义务属于当前完成消费，B08 的展示归属不覆盖该义务。最高要求 1。

### O-3 顺序对照

输入为已挂载、应用成功、单轮完成。前序验收要求在成功应用后取重排事实并发出通知。

```text
commit-order {"version":"r16","order":["apply","write","notify"]}
commit-order {"version":"r17","order":["apply","write","notify"]}
```

判定 **PASS**，本轮不升为阻断。

### 复现命令的标准输入

在仓根执行以下 PowerShell。两次运行只读候选或基线源码，行为判定见输出中 `ok` 与各观察值。



```powershell
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$r10Probe = @'
import { isDeepStrictEqual } from 'node:util';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { EventEmitter } from 'node:events';
import parser from '@babel/parser';
import { migrate } from './src/server/db.js';
import { createSimilarityRepository } from './src/server/similarity/repository.js';
import { createEventStream } from './src/server/artist-panel/stream.js';
import { createStreamHandlers } from './src/web/shell/stream-wiring.js';
import { stream, close } from './src/web/shell/panel-stream.js';

const version = process.argv[2];
const root = version === 'r16' ? 'D:/tmp/b05m5-r16-20261121' : process.cwd();
const { createSimilaritySession } = await import(pathToFileURL(root + '/src/web/waterfall/similarity-session.js'));
const say = (name, data) => console.log(name, JSON.stringify(data));
function setup(cursors = {1:'0', 2:'0'}) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  db.exec('INSERT INTO artist(id) VALUES (1), (2), (9)');
  const repo = createSimilarityRepository(db);
  const saved = new Map(Object.entries(cursors));
  const bad = new Set();
  const sessions = [];
  function client(apply = () => true, selected = [1,2]) {
    const notice = [], writes = [], reads = [], order = [];
    let changed;
    const session = createSimilaritySession({
      storage: {getItem: k => saved.get(k.slice('similarity_cursor_'.length)) ?? null,
        setItem: (k,v) => { saved.set(k.slice('similarity_cursor_'.length),v); writes.push(v); order.push('write'); }},
      selectedArtists: () => selected,
      subscribeSelectionChanged: cb => { changed = cb; },
      fetchSince: async (a,c,limit) => {
        reads.push(['since', a, c, limit]);
        return repo.listCompletedRoundsAfter(a,{afterCompletedSeq:c,limit});
      },
      fetchRound: async (a,r) => {
        reads.push(['round',a,r]);
        if (bad.has(r)) throw Error('unavailable');
        return repo.getRoundById({artistId:a,roundId:r});
      },
      notify: d => { notice.push([d.artistId,d.completedSeq]); order.push('notify'); }
    });
    const view = () => { order.push('apply'); return apply(); };
    const attach = () => session.subscribeApplied(view);
    const send = (artistId,roundId) => session.handleWaterfallEvent({kind:'similarity-complete',artistId,roundId});
    sessions.push(session);
    return { session, send, attach, changed: () => changed(), notice, writes, reads, order };
  }
  function done(artistId) {
    const {roundId} = repo.startRound({artistId,cards:[]});
    repo.completeRound({roundId,build:()=>[],decide:()=>false});
    return roundId;
  }
  return {client,done,bad,saved,repo,stop:()=>{ for (const session of sessions) session.stop(); db.close(); }};
}
async function live(env, apply, selected) {
  const client = env.client(apply, selected);
  client.attach();
  await client.session.start();
  return client;
}
const cases = [
 ['alternating', async e => {
   const c = await live(e);
   for (const a of [1,2,1]) await c.send(a,e.done(a));
   const r = await live(e); await r.changed();
   return [c.notice,r.notice,e.saved.get('1'),e.saved.get('2')];
 }, [[[1,1],[2,2],[1,3]],[],'3','2']],
 ['blocked-then-reload', async e => {
   const c = await live(e,()=>false,[1]);
   await c.send(1,e.done(1)); await c.send(1,e.done(1));
   const stuck = e.saved.get('1');
   const r = await live(e,()=>true,[1]); await r.changed();
   return [c.notice,stuck,r.notice,e.saved.get('1')];
 }, [[], '0', [[1,1],[1,2]], '2']],
 ['new-only', async e => {
   for (let i=0;i<3;i++) e.done(1);
   e.saved.set('1','3');
   const c = await live(e,()=>true,[1]); await c.send(1,e.done(1));
   return [c.notice,e.saved.get('1')];
 }, [[[1,4]],'4']],
 ['since-sparse', async e => {
   for (const a of [1,2,1]) e.done(a);
   const c = await live(e,()=>true,[1]); await c.changed();
   const r = await live(e,()=>true,[1]); await r.changed();
   return [c.notice,r.notice,e.saved.get('1')];
 }, [[[1,1],[1,3]],[],'3']],
 ['missed-early', async e => {
   e.done(1);
   const c = await live(e,()=>true,[1]); await c.send(1,e.done(1));
   const r = await live(e,()=>true,[1]); await r.changed();
   return [c.notice,r.notice,e.saved.get('1')];
 }, [[[1,1],[1,2]],[],'2']],
 ['early-get-fails', async e => {
   for (let i=0;i<4;i++) e.done(9);
   e.bad.add(e.done(1));
   const c = await live(e,()=>true,[1]); await c.send(1,e.done(1));
   const stuck=e.saved.get('1');
   const r = await live(e,()=>true,[1]); await r.changed();
   e.bad.clear(); const ok = await live(e,()=>true,[1]); await ok.changed();
   return [c.notice,stuck,r.notice,ok.notice,e.saved.get('1')];
 }, [[], '0', [], [[1,5],[1,6]], '6']],
 ['sparse-missed', async e => {
   e.done(1); const b=e.done(2); const a=e.done(1);
   const c=await live(e); await c.send(2,b); await c.send(1,a);
   return [c.notice,e.saved.get('1'),e.saved.get('2')];
 }, [[[2,2],[1,1],[1,3]],'3','2']],
];
let pass=0;
for (const [name,run,want] of cases) {
  const e=setup();
  try {const got=await run(e); const ok=isDeepStrictEqual(got,want); pass+=Number(ok); say(name,{ok,got,want});}
  finally {e.stop();}
}
say('I2', {version,scenarios:cases.length,pass,fail:cases.length-pass});
for (const fixture of ['third-succeeds','always-fails']) {
  const e=setup();
  try {
    let n=0;
    const c=await live(e,()=> ++n>2 && fixture==='third-succeeds',[1]);
    await c.send(1,e.done(1)); await c.send(1,e.done(1));
    say('changed-assertion',{version,fixture,applies:n,notice:c.notice,cursor:e.saved.get('1')});
  } finally { e.stop(); }
}
{
  const e=setup();
  try {
    let roundId;
    for (let i=0;i<25;i++) roundId=e.done(1);
    const c=await live(e,()=>true,[1]); await c.send(1,roundId);
    say('25-rounds',{version,delivered:c.notice.map(row=>row[1]),reads:c.reads.filter(row=>row[0]==='since'),cursor:e.saved.get('1'),
      stillUnread:e.repo.listCompletedRoundsAfter(1,{afterCompletedSeq:Number(e.saved.get('1'))}).rounds.map(row=>row.completedSeq)});
  } finally {e.stop();}
}
{
  const e=setup();
  try {
    const c=await live(e,()=>true,[1]), second=await live(e,()=>true,[1]);
    const pub=createEventStream();
    const pending=[[],[]];
    const sub=i=>Object.assign(new EventEmitter(),{
      writeHead(){},write(raw){if(raw.startsWith('event: ')) pending[i].push(raw.split('\ndata: ')[1].trim());},end(){this.emit('close');}
    });
    pub.subscribe(sub(0));pub.subscribe(sub(1));
    const id=e.done(1);
    pub.publish('waterfall-changed',{kind:'similarity-complete',artistId:1,roundId:id});
    for(const [i,client] of [c,second].entries()) {
      const handlers=createStreamHandlers({session:client.session});
      await handlers['waterfall-changed']({data:pending[i][0]});
    }
    say('one-broadcast',{version,frames:pending.map(x=>x.length),notice:[c.notice,second.notice],cursor:e.saved.get('1'),secondWrites:second.writes,secondReads:second.reads});
    pub.close();
  } finally {e.stop();}
}
{
  const e=setup();
  try {
    const c=await live(e,()=>true,[1]);
    await c.send(1,e.done(1));
    say('commit-order',{version,order:c.order});
  } finally {e.stop();}
}
if(version==='r17'){
  const e=setup();
  close();
  try {
    const c=e.client(()=>true,[1]); await c.session.start();
    const capture=[];
    globalThis.EventSource=function () {
      const target=new EventTarget();
      const add=target.addEventListener.bind(target);
      target.addEventListener=(type,fn)=>{capture.push(type);add(type,fn);};
      target.close=()=>{};
      return target;
    };
    const handlers=createStreamHandlers({session:c.session});
    const es=stream(handlers);
    const pub=createEventStream();
    const out=[];
    const writer=()=>Object.assign(new EventEmitter(),{writeHead(){},write(s){out.push(s)},end(){this.emit('close')}});
    const disconnected=writer();
    pub.subscribe(disconnected);
    disconnected.emit('close');
    const r=e.done(1);
    pub.publish('waterfall-changed',{kind:'similarity-complete',artistId:1,roundId:r});
    pub.subscribe(writer()); es.dispatchEvent(new Event('open'));
    await new Promise(resolve=>setImmediate(resolve));
    const observe=()=>({reads:c.reads.length,notice:[...c.notice],cursor:e.saved.get('1')});
    say('reconnect',{listeners:capture,frames:out,...observe()});
    const vue=readFileSync('src/web/waterfall/WaterfallPage.vue','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
    const declaration=parser.parse(vue,{sourceType:'module'}).program.body.find(x=>x.type==='ExportDefaultDeclaration').declaration;
    const hook=declaration.properties.find(x=>x.key?.name==='mounted');
    const {mounted}=Function('onColumnsChanged','return ({'+vue.slice(hook.start,hook.end)+'});')(()=>()=>{});
    mounted.call({$similarity:c.session,applySimilarityCompletion:()=>true});
    await new Promise(resolve=>setImmediate(resolve));
    say('mount',observe());
    await c.changed();
    say('selection-control',observe());
    pub.close();
  } finally { close(); delete globalThis.EventSource; e.stop(); }
}
'@
$r10Probe | node --input-type=module - r16
$r10Probe | node --input-type=module - r17
```

反例 A 的字节复原和验证命令。

```powershell
@'
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const file='tests/unit/waterfall/1041-cursor-prefix.test.js';
const expected=fs.readFileSync('D:/tmp/b05m5-r16-manifest.tsv','utf8').split(/\r?\n/).find(s=>s.startsWith(file+'\t')).split('\t')[1];
const candidate=fs.readFileSync(file,'utf8');
const old=candidate.split("\n\ntest('1041 场景 X")[0]+'\n';
const baseline=old
  .replace('  const failing = new Set();\n','')
  .replace('    fail(roundId) {\n      failing.add(roundId);\n    },\n    recover(roundId) {\n      failing.delete(roundId);\n    },\n','')
  .replace("    fetchRound: async (artistId, roundId) => {\n      if (failing.has(roundId)) throw new Error('round_unavailable');\n      return rows.find((row) => row.artistId === artistId && row.roundId === roundId);\n    },",
      '    fetchRound: async (artistId, roundId) =>\n      rows.find((row) => row.artistId === artistId && row.roundId === roundId),')
  .replace('return false; // 轮 1 的核证已过、视图应用失败：进重试槽，后轮不得越过它',
      'return state.applies > 2; // 轮 1 首次与重放各失败一次，轮 2 应用成功')
  .replace("assert.deepEqual(notified, [], '早轮未提交即停：后轮不得越过它交付（方案 §2.6 ②）');",
      "assert.deepEqual(notified.map((detail) => detail.roundId), [2], '后轮照常应用与通知');");
const hash=createHash('sha256').update(baseline).digest('hex');
console.log('ORIGINAL_ASSERTION_FIXTURE',Buffer.byteLength(baseline),hash,'MATCH',hash===expected);
for(const [key,source] of [['r16',baseline],['r17',candidate]]) {
  const part=source.split("test('1041 单画师缺口")[1].split("test('1041 新完成只应用一次")[0];
  for (const line of part.split('\n')) if (/return (false|state.applies)|后轮照常|早轮未提交/.test(line)) console.log(key,line.trim());
}
'@ | node --input-type=module -
```

