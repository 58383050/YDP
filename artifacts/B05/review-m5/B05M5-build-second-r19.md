# B05 M5 施工二审增量 r19

## §1 结论

本轮增量 **FAIL，2 项阻断**。r38 的解码落账缺陷已独立复现红→绿，r18 的页对键与无生产读者公开面已闭合。剩余阻断为交付现值仍有矛盾复本（S19-1）及比较器仍重复判定封面不可得（S19-2）。I1–I4 通过，659 文件候选指纹始末一致。定向、体积和四条校验器通过。工作区仅写本报告，探针变异只在进程内完成。

## B1 r18 三项回归

- **R18-01 CLOSED。** `rg -n 'ifnull\((work_id|page_key|peer_work_id|peer_page_key)|clusterKey\(.*\}\|' src`，exit 0，命中 `pairing.js:17`、`pair-store.js:30`、`017_similarity.sql:43`。第一处是唯一页对文本键，引用 `cluster.js:7–8` 的单页编码。后两处是按列定址的 UPSERT 与唯一索引，只有 NULL 归一化。另查 `rg -n 'canonicalPairKey|pairKeyOf|normalizePair' src`，exit 0，写入和完成复用查询各调用 `normalizePair`，SQL 无页对字符串拼装。
- **R18-02 CLOSED。** `rg -n 'listPairFailures' src` 无输出，exit 1。该公开方法已撤除。 `rg -n 'listPairFacts\(' src`，exit 0，输出 `pair-store.js:43` 定义、`runner.js:37` 调用，经 `repository.js:35` 注入。现行失败行可读回，gates 后续消费归属见 `receipts.md:34–49`。自跑 `node --test --test-timeout=60000 tests/unit/similarity/683-pair-key-single-source.test.js tests/unit/similarity/683-list-pair-failures.test.js` → 7 tests／7 pass／0 fail，exit 0。
- **R18-03 FAIL（S19-1，最高要求 5，`AGENTS.md:14`）。** r44 原独立赋值已移除，r41 的机读行改成指针。r41 §5 第 153–154 行仍直接陈述「店侧函数……已落地」「生产消费路径仍挂 @B04」，与现行账目所记撤除相冲突。r44b §2 第 22、26–35 行仍标作「现行」并声称其旧值与账目相符。r44 §1 已明确标为 r45 前快照，因此其中的相同字样只算历史证据。

```powershell
rg -n '统一口径（唯一表述）|^B05_M5_FIX_G:|已落地.*唯一生产消费方|仍挂 .@B04|^\x60depends=@B04|^## §2 .*现行|与 .*逐项相符' artifacts/B05/m5/build/report-r41.md artifacts/B05/m5/build/report-r44.md artifacts/B05/m5/build/report-r44b.md artifacts/B05/m5/build/report-r44c.md artifacts/B05/evidence/receipts.md
```

实跑 exit 0，命中 r41 第 8、153、154 行，r44 第 29、30、35 行，r44b 第 22、32、34 行，receipts 第 34 行。对照 `receipts.md:38` 的「店侧不再公开」及上述 `src` 零命中。期望当前交付值只在 receipts 出现，其余状态叙述须能辨明历史时点。实际另有仍在陈述现值的正文，未闭合。

## B2 原件及落账路径

**X1 CLOSED。** 全量 `rg -n -F 'undecodable' src tests` 无输出，exit 1。`rg -n 'recordPairFailure\(|INSERT INTO similarity_pair' src/server` exit 0，命中 executor 唯一调用、pair-store 方法定义和该店唯一 INSERT。

| `executor.js` | 触发条件与落账 | 原件核对 |
|---|---|---|
| 11–13 | 已完成页对命中则直接返回原事实，0 新写入 | 不重复记一次完成。 |
| 14–19 | 任一供货状态为 pending 则抛 `cover_pending`，0 写入 | GM-324 的检索期间保留候选，尚未完成。 |
| 21–26 | 无 pending 且至少一端为 unavailable，写一条 `failed`／`cover_unavailable` 后抛错 | GM-315 允许封面失败在合法发布后占位与后台重试，发布时机仍服从 GM-324/325。此落账只保存供货方给定事实。 |
| 28–33 | 两端进入比较，成功写一个 completed 并通知。解码或比较抛错时控制流到不了写入 | GM-324/325 规定完成与部分发布门槛，未规定将比较阶段异常固化为页对终态。 |

从 `_intake/extracted/R275_D018/02_现行规则原件_已修正/` 下两份 JSON 按 id 解析（`(Get-Content -Raw -Encoding utf8 $路径 | ConvertFrom-Json) | Where-Object id -In $ids`）。独立读取返回四条记录，exit 0。关键原文为：

- `GM_F04.json:1` GM-315「封面失败允许合法入流后以可点击占位显示并后台自动重试、成功后原位补齐；实际入流时机必须遵守GM-324/325。」
- 同文件 GM-324「必须扫描完毕且满足相应必要相似度检索要求，再于同一发布时点一起进入瀑布流」，GM-325「未成功项继续自动重试、成功后入流……部分发布不算整轮检索完成」。
- `G_CURRENT_EFFECTIVE_CLEAN.json:597–600` G-CAND-98「4个备用口耗尽或者全部处于合规冷却时，保留未完成任务并交由既有可恢复退避/重试机制」。该款约束网络请求及退避。

`rg -n 'listLatestPairReceipts|setWorkReleaseState|similarityOk|recordPairFailure' src/server/crawl/gates.js src/server/similarity` exit 0。gates 第 34–45 行消费已有回执并写作品发布状态。相似域唯一页对失败写入仍在 executor → pair-store，未发现 gates 新增同类落账。

## B3 真实解码失败

**X2 PASS（executor 边界）。** `comparator.js:162–169`、`executor.js:21–30`。无效图像错误对象与比较器抛出的对象严格同一，错误码未被改写，轮事实 0 行。不可得封面在比较前抛 `cover_unavailable`，真库 1 行。与 GM-315 的封面失败、GM-324/325 的未完成相似检索两个边界一致。`current-ready-null` 为 B9 的契约对照，旧版本对照用于 B5。

```powershell
@'
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { migrate } from './src/server/db.js';
import { createSimilarityStores } from './src/server/similarity/repository.js';
import * as comparator from './src/server/similarity/comparator.js';
import * as executor from './src/server/similarity/executor.js';
const prior = 'D:/tmp/b05sec18/r18-audit-1795353487957/gate/src/server/similarity/';
async function old(name, hash) {
  const path = prior + name + '.js';
  const actual = createHash('sha256').update(readFileSync(path)).digest('hex').toUpperCase();
  if (actual !== hash) throw Error(actual);
  console.log('BASELINE_MATCH='+name+':'+actual);
  return import(pathToFileURL(path));
}
const oldC = await old('comparator','FB152E6C6078E47E39188CD4CD6425AF8F1744F1FCCC120C4A663DC1F0617164');
const oldE = await old('executor','0B93CE509DE25CF0F0EF8EE99C5B356E44E951B6AAB18F9829F2223356F47591');
const pair = {workId:1,pageKey:null,peerWorkId:2,peerPageKey:null};
for (const [mode,state,cover,c,e] of [
  ['current-decode','ready',Buffer.alloc(8),comparator,executor],
  ['current-unavailable','unavailable',null,comparator,executor],
  ['current-ready-null','ready',null,comparator,executor],
  ['historical-decode','ready',Buffer.alloc(8),oldC,oldE],
]) {
  const db = new DatabaseSync(':memory:');
  migrate(db);
  const stores = createSimilarityStores(db);
  const {roundId} = stores.rounds.startRound({artistId:7,cards:[]});
  let original, received, calls = 0;
  const service = e.createPairExecutor({repository:stores.ports.executor,
    metricsOfPair:async(...args)=>{calls++; try{return await c.metricsOfPair(...args)}catch(err){original=err;throw err;}},
    comparePair:c.comparePair, factsOf:async()=>[{coverState:state,cover},{coverState:state,cover}]});
  try { await service.ensure(pair,{artistId:7,roundId,origin:'admission'}); } catch(err) { received = err; }
  const rows = stores.ports.runner.listPairFacts(roundId);
  console.log(JSON.stringify({mode,name:received?.name,code:received?.code??'undefined',message:received?.message,rows:rows.length,reason:rows[0]?.reason??null,calls,original:!!received&&received===original}));
  db.close();
  if(!received) process.exitCode=1;
}
'@ | node --input-type=module -
"EXIT=$LASTEXITCODE"
```

旧模块从 r18 隔离副本只读加载，探针先核对完整 SHA-256 与 r38／r46 开工表一致。实际输出（省略两行校验通过的 SHA）：

```text
{"mode":"current-decode","name":"Error","code":"undefined","message":"Input buffer contains unsupported image format","rows":0,"reason":null,"calls":1,"original":true}
{"mode":"current-unavailable","name":"Error","code":"cover_unavailable","message":"cover_unavailable","rows":1,"reason":"cover_unavailable","calls":0,"original":false}
{"mode":"current-ready-null","name":"Error","code":"cover_unavailable","message":"cover_unavailable","rows":0,"reason":null,"calls":1,"original":true}
{"mode":"historical-decode","name":"Error","code":"undecodable","message":"undecodable","rows":1,"reason":"undecodable","calls":1,"original":true}
EXIT=0
```

## B4 I1 差异完备性

**PASS。** 在 `src`、`tests` 的 659 文件上重算候选清单。用 r46 §2 的四份开工长度、全 SHA 对应行重建基线清单，重建结果与派单独立提供的基线总 SHA 完全一致。另按 r38 冻结表的路径独立执行 Get-Item 和 SHA-256 前 16 字符比对。15 件中 13 件相同，两件实现恰为 comparator、executor 的申报差异，exit 0。本轮取到的基线为重建清单，两份旧测试全文未取得，结论按派单的 16 个十六进制字符的行指纹口径。开工表的其余 16 件用完整 SHA-256 与实际长度逐件复算。

```powershell
@'
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const expected='1ce77b0a7efd2c30b5227a631cd284c605bd5279e03e75649eb9b14c5d7defa2';
const opening=fs.readFileSync('artifacts/B05/m5/build/report-r46.md','utf8').split('## §3')[0];
const entries=[...opening.matchAll(/^\s*(\d+) ([A-F0-9]{64}) (src\/\S+|tests\/\S+)\s*$/gm)].map(m=>[m[3],{size:Number(m[1]),hash:m[2].toLowerCase()}]);
const expectedOld=new Map(entries);
const changeSet=new Set(['src/server/similarity/comparator.js','src/server/similarity/executor.js','tests/unit/similarity/683-pair-failure.test.js','tests/unit/similarity/683-list-pair-failures.test.js']);
function walk(dir) {
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name).replaceAll('\\','/')]);
}
const live=new Map(['src','tests'].flatMap(walk).sort().map(f=>{const b=fs.readFileSync(f); return [f,{size:b.length,hash:sha(b)}];}));
const line=(p,v)=>v.hash.slice(0,16)+' '+String(v.size).padStart(8,' ')+'  '+p;
const old=new Map([...live].map(([p,v])=>[p,changeSet.has(p)?expectedOld.get(p):v]));
for(const [name,vals] of [['candidate',live],['baseline',old]]){
 const b=Buffer.from([...vals].map(([p,v])=>line(p,v)).join('\n')+'\n');
 console.log(name+' FILE='+vals.size+' BYTES='+b.length+' SHA='+sha(b));
 if(name==='baseline' && sha(b)!==expected)process.exitCode=1;
}
for(const [p,v] of expectedOld){const now=live.get(p); const same=(v.size===now.size&&v.hash===now.hash);console.log((same?'SAME ':'DIFF ')+p+' '+v.size+' -> '+now.size+' '+now.hash.toUpperCase()); if(changeSet.has(p)===same)process.exitCode=1;}
console.log('OLD_FULL_ROWS='+expectedOld.size+' SAME='+[...expectedOld].filter(([p,v])=>live.get(p)?.hash===v.hash).length);
if(expectedOld.size!==20 || live.size!==659)process.exitCode=1;
'@ | node
"EXIT=$LASTEXITCODE"
```

实际输出摘录：

```text
candidate FILE=659 BYTES=44632 SHA=19296cb9e913fca972e1d3e2b5ac2bd1b5f6ba3ef4eece01c7ec132e0fe1adbe
baseline FILE=659 BYTES=44632 SHA=1ce77b0a7efd2c30b5227a631cd284c605bd5279e03e75649eb9b14c5d7defa2
DIFF src/server/similarity/comparator.js 7268 -> 7140 3C758E7EBE340D7E1EB1A1CCDD386E8841D62605D3495A1F7922EABCD31397AA
DIFF src/server/similarity/executor.js 2033 -> 1881 4257E9F16F8389713EC51A9476712463623285A7FAB1496BC9DB96C51562375E
DIFF tests/unit/similarity/683-list-pair-failures.test.js 3187 -> 3205 28A69C691C17F1CDEEAEB8CB30F4E1151B37755CF4A3CF54F368AFFC3528173B
DIFF tests/unit/similarity/683-pair-failure.test.js 4929 -> 4711 32F66E8AC8D0A11813C9977623E535F76A8EC51EF2F708CE89B71506C250771C
OLD_FULL_ROWS=20 SAME=16
EXIT=0
```

核 r46 §4 和 r39 I1 的四项：比较器删包装错误，执行器删按错误码落账，两份测试分别换为真实解码出错和 `cover_unavailable` 夹具。遗漏 0，夹带 0，未申报 0，新增／删除路径 0。

## B5 I2 红→绿

**PASS。** 原红态在本次独立复现。下列只在 Node 内存加载两个已核过 SHA 的历史模块，测试、数据库迁移和店侧均用现候选。无变异文件写入。

```powershell
@'
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
const prior='D:/tmp/b05sec18/r18-audit-1795353487957/gate/src/server/similarity/';
const names=['comparator.js','executor.js'];
registerHooks({load(url,ctx,next){
 const name=names.find(n=>url.endsWith('/src/server/similarity/'+n));
 if(!name)return next(url,ctx);
 return {...next(url,ctx),source:readFileSync(prior+name)};
}});
await import('./tests/unit/similarity/683-pair-failure.test.js');
'@ | node --input-type=module -
"EXIT=$LASTEXITCODE"
```

实跑输出摘录：`✖ 683 解码失败属在途错误：不落页对事实、原错误原样重抛`，`AssertionError [ERR_ASSERTION]: 在途错误不落账`，实际 `[{pairOrigin:'admission',pairState:'failed',reason:'undecodable', …}]`，期望 `[]`，4 tests／3 pass／1 fail，exit 1。B3 用相同真实输入查到基线 1 行、候选 0 行。绿态：

```powershell
$files=@(rg --files tests/unit/similarity | Where-Object {$_ -match '[/\\]683-[^/\\]+\.test\.js$'})
node --test --test-timeout=60000 @files
"EXIT=$LASTEXITCODE"
```

6 文件，17 tests／17 pass／0 fail／0 skipped，exit 0。

## B6 I3 消费端反证

**PASS。** 生产直接 import 图为 `wiring/similarity.js:7,11,32–37` → executor 工厂和比较器函数。executor 第 28–29 行消费比较器注入。调用 `executor.ensure` 的 runner（第 73 行）与 admission（第 12 行）都实跑了真解码失败与后续成功。一审 r39 I3 没列出 admission 第 12 行及下列直接导入用例，已补核。repository 第 22–26 行、pair-store 第 66–67 行是写入供面。失败读回在 runner 第 37 行，未发现调用方依赖被删的 reason 或错误码。

```powershell
$tests=@(rg -l 'similari.*(executor|comparator)\.js|683-pair-failure\.test\.js|683-list-pair-failures\.test\.js' tests -g '*.test.js')
$tests+='tests/unit/similarity/681-comparator-production.test.js','tests/unit/similarity/683-admission-outcome.test.js','tests/unit/similarity/683-runner-null.test.js','tests/unit/similarity/683-list-pair-failures.test.js'
$tests=@($tests | Sort-Object -Unique)
node --test --test-timeout=60000 @tests
"EXIT=$LASTEXITCODE"
```

实际 26 文件，57 tests／57 pass／0 fail／0 skipped，exit 0。直接测试调用逐组断言如下（均在上述实际输出中）：

| 测试文件（省略 `.test.js`） | 实跑断言 |
|---|---|
| `comparator`、`681-comparator-immutable`、`681-comparator-surface`、web 的 `681-comparator-vectors`／`681-comparator-constants` | 同 PNG 等值、常量深冻结、旧导出缺席、固定判值向量、常量逐键相等。 |
| `676-store-commutual`／`676-repository-surface`、`683-extension-settle`、`683-pair-failure` | 删簇页对仍可用、窄端口可完成一轮、扩员未落账不结算、解码错误零行。 |
| `684-group-identity`／`684-live-cluster-projection`／`684-live-group-event`／`684-run-pending-idempotent` | 簇保号、物化与读面同源、事件簇数准确、重复执行零水位变更。 |
| `686-crawl-settle-drive`、`687-resume-drive`、`688-order-change`、`689-reordered-strict` | 抓取关轮续跑、未勾选恢复、重排取事实、严格模式筛选。 |
| 集成 `683-entry-drive`、`689-reorder-scope`、`689-stale-round-snapshot`、`round` | GET 启动、取消勾选仍记录本轮重排、陈旧入口不改快照、跨轮复用。 |

两份被改测试文件没有项目模块 import 它们。查 `rg -n '683-(pair-failure|list-pair-failures)\.test\.js' src tests`，无输出，exit 1。Node 发现两文件后实跑：失败零写入、失败可读回、按轮和页隔离、反向规范化、成功清旧 reason。

### 生产调用独立探针

`node D:/tmp/b05sec18/r18-audit-1795353487957/wired.mjs` 从仓根加载当前组合根、真实路由处理器、比较器和内存迁移库，实际 `status=completed completedSeq=1 clusters=1 pair.state=completed pair.origin=new`，exit 0。下列探针验证 runner 和 admission 在坏封面后仍可重试成功：

```powershell
@'
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';
import { migrate } from './src/server/db.js';
import { createSimilarityStores } from './src/server/similarity/repository.js';
import { createPairExecutor } from './src/server/similarity/executor.js';
import { createSimilarityRunner } from './src/server/similarity/runner.js';
import { createSimilarityAdmission } from './src/server/similarity/admission.js';
import { metricsOfPair, comparePair } from './src/server/similarity/comparator.js';
const cards=[{workId:1,pageKey:null,qualifiedNew:1},{workId:2,pageKey:null,qualifiedNew:0}];
const valid=await sharp({create:{width:32,height:32,channels:3,background:'#ff9933'}}).png().toBuffer();
for (const caller of ['runner','admission']) {
 const db=new DatabaseSync(':memory:'); migrate(db);
 const s=createSimilarityStores(db); const events=[];
 let cover=Buffer.alloc(8);
 const executor=createPairExecutor({repository:s.ports.executor,metricsOfPair,comparePair,factsOf:()=>cards.map(card=>({...card,cover,coverState:'ready'}))});
 const admission=createSimilarityAdmission({executor,admittedPagesOf:()=>cards,artistOf:()=>7,coverOf:()=>{}});
 const runner=createSimilarityRunner({repository:s.ports.runner,executor,publish:e=>events.push(e),cardsOf:()=>cards,orderOf:()=>cards.map(card=>({card})),relatedRoundOf:()=>null,roundSettledOf:()=>true,warmAdmitted:()=>{}});
 if(caller==='runner')runner.startForSelection([7]);
 for (const phase of ['invalid','valid']) {
  if(phase==='valid')cover=valid;
  const outcome=caller==='runner'?await runner.runPending({artistId:7}):await admission.similarity({workId:1});
  console.log(JSON.stringify({caller,phase,ok:outcome?.ok??null,round:s.ports.read.getLatestRound(7)?.status??null,rows:db.prepare('SELECT count(*) AS n FROM similarity_pair').get().n,complete:events.filter(e=>e.kind==='similarity-complete').length}));
 }
 db.close();
}
'@ | node --input-type=module -
"EXIT=$LASTEXITCODE"
```

```text
{"caller":"runner","phase":"invalid","ok":null,"round":"running","rows":0,"complete":0}
{"caller":"runner","phase":"valid","ok":null,"round":"completed","rows":1,"complete":1}
{"caller":"admission","phase":"invalid","ok":false,"round":null,"rows":0,"complete":0}
{"caller":"admission","phase":"valid","ok":true,"round":null,"rows":1,"complete":0}
EXIT=0
```

## B7 I4 增量资格

**PASS。** B4 证明候选无新增或删除路径。以下实跑比较两个旧模块与候选的导出名及执行器工厂的返回接口：

```powershell
@'
import { pathToFileURL } from 'node:url';
const old='D:/tmp/b05sec18/r18-audit-1795353487957/gate/src/server/similarity/';
for (const name of ['comparator.js','executor.js']){
 const a=await import(pathToFileURL(old+name)); const b=await import('./src/server/similarity/'+name);
 const keys=m=>Object.keys(m).sort();
 const ka=keys(a), kb=keys(b);
 console.log(name+' BEFORE='+ka.join(',')+' AFTER='+kb.join(',')+' SAME='+(String(ka)===String(kb)));
 if(String(ka)!==String(kb))process.exitCode=1;
 if(name==='executor.js'){
  const ports=m=>Object.keys(m.createPairExecutor({})).sort();
  console.log('executor factory: BEFORE='+ports(a).join(',')+' AFTER='+ports(b).join(','));
  if(String(ports(a))!==String(ports(b)))process.exitCode=1;
 }
}
'@ | node --input-type=module -
"EXIT=$LASTEXITCODE"
```

```text
comparator.js BEFORE=CONSTANTS,comparePair,decideAligned,decideDirect,metricsOfPair AFTER=CONSTANTS,comparePair,decideAligned,decideDirect,metricsOfPair SAME=true
executor.js BEFORE=createPairExecutor AFTER=createPairExecutor SAME=true
executor factory: BEFORE=ensure,subscribePairCompleted AFTER=ensure,subscribePairCompleted
EXIT=0
```

`comparator.js:162,183,194,208`、`executor.js:5,10–37` 的签名及正常返回结构维持原样。`017_similarity.sql`、装配面及店侧均不在四文件差异内。旧异常分类没有跨域公开读者（B6），删除的是比较阶段包装及内部按该码落账的分支。判据沿用派单，增量资格成立。

## B8 五项及 gate

1. **功能完整 PASS（本轮 seq 681、683）。** `m5-plan.md:19,21` 所列比较器与执行段有 B3、B5、B6 的真实字节和数据库证据。封面供货仍由 @B06 承接，GM-324/325 的 gates 归属见 `receipts.md:34,43–49`。B2 逐条核过四项原件。候选 `m5-plan.md:160,167,573` 仍带旧的类型化解码终态表述，其中 :573 描述未交付段。正文对照以原件及本轮 r46 的实际执行结果为准。该差异列入 S19-1 的记录冲突背景。
2. **模块化 PASS。** 依赖方向由 `wiring/similarity.js:7,11,32–37` 的函数注入和两模块导出签名承载。移除页对相似判定，比较器的阈值、度量、两路判值及总决策一并失去用途。移除页对执行，执行器的命中复用、判值落账和完成订阅一起失效。两个测试分别验证真实执行与同轮失败事实读回。四件范围 `rg -n '\bextends\b|@state-holder' <B4 四路径>` 无输出，exit 1。比较器文件级参数由 `comparator.js:17–54` 深冻结，`executor.js:6–8,35–36` 的监听集合只属工厂实例，写者为订阅／注销，读者为完成广播。体积机检见下。
3. **禁止补丁套补丁 PASS。** `executor.js:28–30` 直接调用度量和判值，B3 的原错误身份验证通过。落账仍经 `pair-store.js:18–39,66–67` 单一通道。
4. **禁止给不存在的东西加判定 FAIL。** r38 的解码终态分支已消除。改动所在的 `metricsOfPair` 仍重复从 null 判定封面不可得，见 B9 S19-2。
5. **修改空间。** 四文件代码增量的解码异常传播与失败持久化各一处（B2、B3）。交付记录的同一现值仍有复本，按 B1 S19-1 计 FAIL。

`rg -n 'LIMIT=20000|\.mjs|\.html' .git/hooks/pre-commit` 命中第 5、18 行，exit 0。实跑：

```powershell
$hit=@(Get-ChildItem src,tests -Recurse -File | Where-Object Length -gt 20000)
"CODE_COUNT=$(@($hit|Where-Object Extension -Match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$').Count)"
$hit | Select-Object Name,Length
```

`CODE_COUNT=0`，另有 `pinyin-table.json 266981`、`tag-cn.json 388749`，均为数据后缀，exit 0。定向以 B5／B6 各自实跑为准。

```text
node tools/verify-batch-plan.mjs      PASS V1–V7                             EXIT=0
node tools/verify-schedule.mjs        PASS SCHEDULE（55 项 / 1120 条 / 后发 19） EXIT=0
node tools/verify-batch-table.mjs B05 PASS BATCH-TABLE B05                   EXIT=0
node tools/verify-readers.mjs         PASS ZERO-READER keys=1214             EXIT=0
```

收尾再取 `node D:/tmp/b05-fp.cjs`，仍为 659／44632／`19296cb9e913fca972e1d3e2b5ac2bd1b5f6ba3ef4eece01c7ec132e0fe1adbe`，exit 0。门禁按本轮权限使用定向 Node 用例；主控全量计数未计入本席实跑。

## B9 观察项

- **一审 O-1 升级为 S19-2 · FAIL（最高要求 4）。** `comparator.js:163–167` 从 null 另判 `cover_unavailable`。`m5-plan.md:159–162` 的注入契约是同一行供给封面字节与状态，且「仅两侧 coverState='ready' 时调用」「只由提供方按链终点给出，不由调用位点、失败次数或异常文本推断」。`AGENTS.md:13` 禁重复检查上游已保证的不变量。`rg -n 'metricsOfPair\(|recordPairFailure\(|cover_unavailable' src/server/similarity` exit 0，只有 executor 第 28 行进入比较器，封面不可得已在第 21–26 行处理，比较器第 163–167 行仍可另造同名分类。B3 探针对实际 `unavailable+null` 输出 `code=cover_unavailable rows=1 calls=0`。刻意违反契约输入 `ready+null` 才进入比较器守卫，输出 `code=cover_unavailable rows=0 calls=1`。期望该结果只从供货方的不可得状态产生。`ready` 字节可解码失败，B3 的坏字节反例已区分这一情况。
- **一审 O-2 PASS，非阻断挂账。** `683-pair-failure.test.js:30,65–73` 的 8 字节全零 Buffer 用来触发真实解码异常。夹具断言只检查有错与零写入，未检查异常身份。B3 补了真实错误身份比较，实际 `name=Error code=undefined message="Input buffer contains unsupported image format" rows=0 original=true`，exit 0。当前确定复现，断言强度记为观察。
- **一审 O-3 PASS，非阻断挂账。** B8 按 `.git/hooks/pre-commit:18` 的 11 个后缀实跑，代码超限 0。两件超限数据为 `.json`，实测字节见 B8。

SECOND_REVIEW_INCREMENTAL: FAIL/2
