# B05 M5 施工二审增量 r20

## §1 结论

**FAIL，共 2 项阻断。** S19-2 已闭合。S19-1 的矛盾陈述仍在 r41 §5，尾注只覆盖 §2.4 与 §3.3（S20-1）。另有三份报告在追加尾注时移除了文件首的 UTF-8 BOM，严格追加失败（S20-2）。代码候选与基线的清单总 SHA 均用实测字节和经哈希验证的重建值复算。定向 17／17 和调用方 20／20、四校验器及体积门禁通过。增量资格成立。本席只写本报告，探针在内存运行。

## B1 两条阻断与回归

**S19-1 未闭合（S20-1 · FAIL，最高要求 5，`AGENTS.md:14`）。** 现值单点应为 `receipts.md`「M5 缺口」。r41 第 8 行已经只给引用。第 153–154 行还在 **§5 五项自证** 陈述「店侧函数……已落地」「生产消费路径仍挂 @B04」。第 169 行明确只把 **§2.4 与 §3.3 中**的句子标为历史，漏掉这两行实际所在的 §5。r40 Y1 将该尾注视为覆盖第 153–154 行，章节范围实测不符。

```powershell
rg -n '^## §5|^### (2\.4|3\.3)|^B05_M5_FIX_G:|店侧函数.*已落地|仍挂|r47 追加|不再公开' artifacts/B05/m5/build/report-r41.md artifacts/B05/evidence/receipts.md
"EXIT=$LASTEXITCODE"
```

实跑 exit 0。关键 stdout 为 r41 第 55 行 `### 2.4 改法（一处承载）`，第 111 行 `### 3.3 处置…`，第 141 行 `## §5 五项自证（逐条）`，第 153、154 行仍有上述陈述，第 169 行尾注范围仅为「§2.4 与 §3.3 中」。`receipts.md:38` 实际为「店侧不再公开 `listPairFailures`」。期望旧值都有明确历史时点，实际 §5 留有一组与账目相反的现值。

`rg -n '^## §2|r47 追加|现行相关句|逐项相符|仍挂' artifacts/B05/m5/build/report-r44.md artifacts/B05/m5/build/report-r44b.md artifacts/B05/m5/build/report-r45.md`，exit 0。r44b 第 22、32、34 行在 §2，已由第 101 行明确标为 r45 改前引用（r40 Y1 所写第 47–52 行并非尾注）。r44 第 54 行覆盖全部对照表，r45 第 152 行覆盖撤除及唯一读面措辞。三份尾注均指向账目。

**S19-2 CLOSED。** 通读 `comparator.js:1–206`，第 162–164 行从形参直接进入两次指纹解码。`rg -n 'cover_unavailable|\bcover[AB]\b.*null' src/server/similarity`，exit 0，三行全部来自 `executor.js:23–25`；比较器零命中。实际输入、错误及写库对照见 B3。

| r18 回归抽查 | 自跑结果 |
|---|---|
| 页对键 | `rg -n 'ifnull\((work_id|page_key|peer_work_id|peer_page_key)|clusterKey\(.*\}\|' src`，exit 0。文本拼接仅 `pairing.js:17`。迁移 017 第 43 行与 `pair-store.js:30` 为按列唯一索引／冲突目标，无 SQL 拼键。 |
| 失败读面 | `rg -n 'listPairFailures' src` 无输出，exit 1。 `rg -n 'listPairFacts\(' src`，exit 0，返回定义 `pair-store.js:43` 与调用 `runner.js:37`。 |
| 状态赋值 | 同上第一条文档查询，`receipts.md:38` 对照 `report-r41.md:153–154,169`，r18-03 的闭合条件仍未成立。与 S20-1 同一缺陷。 |

## B2 字节级追加

**FAIL（S20-2 · 三份报告移除了开头的 UTF-8 BOM）。** 本轮 B2 要求按字节严格追加，`AGENTS.md:72` 要求保存既有证据。按 `r47-baseline.txt:22–25` 的开工长度截取候选的原始前缀并复算 SHA-256。多出的字节只代表总长度差，不能证明其余字节原样保留。

```powershell
@'
const fs=require('node:fs'), c=require('node:crypto');
const fingerprint=b=>c.createHash('sha256').update(b).digest('hex').toUpperCase();
const dir='artifacts/B05/m5/build/';
const rows=fs.readFileSync(dir+'r47-baseline.txt','utf8').trim().split(/\r?\n/).map(line=>line.trim().split(/\s+/));
for(const [size,hash,file] of rows.filter(r=>/\/report-r(41|44|44b|45)\.md$/.test(r[2]))){
 const b=fs.readFileSync(file), start=b.subarray(0,Number(size)), tail=b.subarray(Number(size));
 const actual=fingerprint(start);
 console.log(file, 'prefix='+start.length+':'+actual,'identical='+ (actual===hash), 'tail='+tail.length,'full='+b.length+':'+fingerprint(b));
 if(actual!==hash||!tail.length)process.exitCode=1;
}
for (const [file,size,hash] of [
 ['src/server/similarity/executor.js',1881,'4257E9F16F8389713EC51A9476712463623285A7FAB1496BC9DB96C51562375E'],
 ['artifacts/B05/evidence/receipts.md',3806,'7400447A574E65C5'],
]){
 const b=fs.readFileSync(file), actual=fingerprint(b);
 const same=b.length===size&&actual.startsWith(hash);
 console.log(file,b.length,actual,'match='+same);
 if(!same)process.exitCode=1;
}
'@ | node
"EXIT=$LASTEXITCODE"
```

| 报告 | 开工长度 → 候选长度 | 实际候选前缀 SHA-256 | 与开工哈希相等 |
|---|---:|---|---|
| r41 | 12497 → 12776 | `FA3F683B49134C2F655CA8E321BC3FC478EBDAB61F523A926E6D7CA0BA7F7058` | true |
| r44 | 5038 → 5332 | `15A7E6510D685806DA9B0D5992B0EB99B320136E9F7F9525F4DB60A380193FEE` | false |
| r44b | 7383 → 7648 | `3088A65B4B292ED3123B684460189DF9A804A6C33F8266135E6C1134413F9DC4` | false |
| r45 | 10238 → 10489 | `2732D2E8985BBC93C8AFE8E74048A30B2A506B6B4F228BA705F8E45A154C90BF` | false |

实际 exit 1。四份候选完整 SHA 均命中派单冻结值。B4 中反向补回三份报告的 BOM 后才逐件匹配开工档。三份候选开头均为 `23 20 42`（`# B`），开工字节为 `EF BB BF`。其中 r44b 还另有 r18 保留的 7383 字节原件相互印证。三份去 BOM 同属一项追加协议缺陷。

逐件 `Get-Content -Encoding utf8 <报告> -Tail 4`，exit 0，四件尾部都为历史时点说明及账目引用。r44 尾注括号在引用处复述 `depends=@B04`，归属值仍由账目登记。r41 尾注覆盖缺陷见 S20-1。文件正文内容与换行可从现字节复原，严格字节前缀承诺未达到。

## B3 比较判定与契约

**Y2 CLOSED。** 比较器 `comparator.js:97–110,162–164` 直接走原指纹路径。合法的封面不可得只由 `executor.js:21–26` 判定、写入并抛出。以 r19 已知哈希校验恢复出来的比较器字节，在内存加载旧模块。旧、新两者共用现行 executor 和真实 SQLite 迁移库，覆盖契约违例、合法不可得、有字节但解码失败三种情况。

```powershell
@'
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import { createPairExecutor } from './src/server/similarity/executor.js';
import { createSimilarityStores } from './src/server/similarity/repository.js';
import { migrate } from './src/server/db.js';
function baselineOf(source){
 const needle='export async function metricsOfPair(coverA, coverB) {';
 const i=source.indexOf(needle);
 if(i<0||source.indexOf(needle,i+1)!==-1)throw Error('comparator sentinel');
 const end=source.indexOf('\n',i)+1;
 const newline=source[end-2]==='\r'?'\r\n':'\n';
 const guard=[
  '  if (coverA == null || coverB == null) {',
  "    const err = new Error('cover_unavailable');",
  "    err.code = 'cover_unavailable';",
  '    throw err;',
  '  }',
 ].join(newline)+newline;
 return source.slice(0,end)+guard+source.slice(end);
}
const file='./src/server/similarity/comparator.js';
const old=baselineOf(readFileSync(file,'utf8'));
const sha=createHash('sha256').update(old).digest('hex').toUpperCase();
assert.equal(sha,'3C758E7EBE340D7E1EB1A1CCDD386E8841D62605D3495A1F7922EABCD31397AA');
console.log('BASELINE='+Buffer.byteLength(old)+':'+sha);
const hook=registerHooks({load(url,ctx,next){
 const result=next(url,ctx);
 return url.endsWith('/comparator.js?r20-baseline')?{...result,source:old}:result;
}});
const previous=await import(file+'?r20-baseline');
hook.deregister();
const current=await import(file);
const pair={workId:1,pageKey:null,peerWorkId:2,peerPageKey:null};
for(const [mode,comparator,coverState,cover,expectedCode,expectedRows,expectedCalls] of [
 ['old-ready-null',previous,'ready',null,'cover_unavailable',0,1],
 ['new-ready-null',current,'ready',null,undefined,0,1],
 ['new-unavailable',current,'unavailable',null,'cover_unavailable',1,0],
 ['new-invalid-bytes',current,'ready',Buffer.alloc(8),undefined,0,1],
]){
 const db=new DatabaseSync(':memory:'); migrate(db);
 const stores=createSimilarityStores(db); const {roundId}=stores.rounds.startRound({artistId:7,cards:[]});
 let calls=0, fromMetrics, error, compared=0;
 const executor=createPairExecutor({repository:stores.ports.executor,
  metricsOfPair:async (...args)=>{calls++;try{return await comparator.metricsOfPair(...args)}catch(e){fromMetrics=e;throw e}},
  comparePair:metrics=>{compared++;return comparator.comparePair(metrics)},
  factsOf:async()=>[{coverState,cover},{coverState,cover}],
 });
 try{await executor.ensure(pair,{artistId:7,roundId})}catch(e){error=e}
 const rows=stores.ports.runner.listPairFacts(roundId);
 console.log(JSON.stringify({mode,name:error?.name,code:error?.code??'undefined',message:error?.message,
  rows:rows.length,reason:rows[0]?.reason??null,calls,compared,raw:error===fromMetrics}));
 assert.ok(error); assert.equal(error.code,expectedCode);assert.equal(rows.length,expectedRows);assert.equal(calls,expectedCalls);
 assert.equal(compared,0);
 if(calls)assert.equal(error,fromMetrics);
 else assert.equal(rows[0].reason,expectedCode);
 db.close();
}
'@ | node --input-type=module -
"EXIT=$LASTEXITCODE"
```

```text
BASELINE=7140:3C758E7EBE340D7E1EB1A1CCDD386E8841D62605D3495A1F7922EABCD31397AA
{"mode":"old-ready-null","name":"Error","code":"cover_unavailable","message":"cover_unavailable","rows":0,"reason":null,"calls":1,"compared":0,"raw":true}
{"mode":"new-ready-null","name":"Error","code":"undefined","message":"Invalid input","rows":0,"reason":null,"calls":1,"compared":0,"raw":true}
{"mode":"new-unavailable","name":"Error","code":"cover_unavailable","message":"cover_unavailable","rows":1,"reason":"cover_unavailable","calls":0,"compared":0,"raw":false}
{"mode":"new-invalid-bytes","name":"Error","code":"undefined","message":"Input buffer contains unsupported image format","rows":0,"reason":null,"calls":1,"compared":0,"raw":true}
EXIT=0
```

`raw=true` 表示 executor 收到的错误与比较器抛出的对象同一。合法的 `unavailable` 在比较前写入一行，`calls=0`。候选的 null 违例只传出底层 `Invalid input`，无分类、无落账，完全消除旧输出。B5 的 7140 字节重建校验也证明源文件差异只有删除守卫，没有新增判定、比较、缓存或槽。

## B4 基线哈希勘误

**勘误成立。** 以原始字节找到 r47 尾注起点，去除新增分隔符。r41 可直接复算，其余三份补回被移除的 BOM 再复算。四份结果逐字符匹配开工落档 `r47-baseline.txt:22–25` 及修正后的 r47 §1 第 17–20 行。

```powershell
@'
const fs=require('fs'),c=require('crypto'),d='artifacts/B05/m5/build/';
const sha=b=>c.createHash('sha256').update(b).digest('hex').toUpperCase();
const baseline=fs.readFileSync(d+'r47-baseline.txt','utf8').trim().split(/\r?\n/);
for(const row of baseline.filter(r=>/\/report-r(41|44|44b|45)\.md$/.test(r))){
 const [size,expected,p]=row.trim().split(/\s+/), b=fs.readFileSync(p);
 const m=b.lastIndexOf(Buffer.from('> r47 追加'));
 const pre=b.subarray(0,m-2);
 const raw=Buffer.concat([Buffer.from([0xef,0xbb,0xbf]),pre]);
 const recovered=Buffer.byteLength(pre)===Number(size)?pre:raw;
 const matched=recovered.length===Number(size)&&sha(recovered)===expected;
 console.log(p,'marker='+m,'candidateBOM='+b.subarray(0,3).toString('hex'),'recoveredBOM='+recovered.subarray(0,3).toString('hex'),recovered.length,sha(recovered),'archivedMatch='+matched);
 if(!matched)process.exitCode=1;
}
'@ | node
"EXIT=$LASTEXITCODE"
```

```text
artifacts/B05/m5/build/report-r41.md marker=12499 candidateBOM=232042 recoveredBOM=232042 12497 FA3F683B49134C2F655CA8E321BC3FC478EBDAB61F523A926E6D7CA0BA7F7058 archivedMatch=true
artifacts/B05/m5/build/report-r44.md marker=5037 candidateBOM=232042 recoveredBOM=efbbbf 5038 1F4F0F382BE60833C5C44C850CBFA8CB9EE3A5A95F807E4AA6D5AFFBBB08F01F archivedMatch=true
artifacts/B05/m5/build/report-r44b.md marker=7382 candidateBOM=232042 recoveredBOM=efbbbf 7383 DBA71B8AD56A0B5CD2495BFDF17AF1576462D943B9AE705C280F5B8AD5C116E0 archivedMatch=true
artifacts/B05/m5/build/report-r45.md marker=10237 candidateBOM=232042 recoveredBOM=efbbbf 10238 FCD3A8797D32D25F89AFEA05B7A32194C8FCA9F6F7E48F6F78F8963436CCCF7B archivedMatch=true
EXIT=0
```

`rg -n '939D1DB6|8FDC74CF|4B234325|FA3F683B|DBA71B8A' artifacts/B05/m5/build/report-r44c.md artifacts/B05/m5/build/report-r47.md artifacts/B05/m5/build/r47-baseline.txt`，exit 0。前三个旧前缀确实来自 `report-r44c.md:13–15` 的较早快照。r45 的开工短值还与一审 r38 第 60 行 10238 B／`FCD3A8797D32D25F` 相符。历史上初填 r45 的记忆值未保留在当前 r47 §1。其正确开工值可独立复算。

r40 Y3 第 83–86 行把四个候选哈希前缀同时填到开工栏，表中「与落档一致」不成立。本席用上述复算替换该证据。开工勘误本身不新增失败。反向复算确实揭示严格追加不成立，已计 S20-2。

## B5 I1 差异完备性

**路径对账通过，字节范围 FAIL（同 S20-2）。** 在 659 文件面独立重建基线清单：仅以 B3 校验过的原比较器替换候选对应行，重算两侧总 SHA，都与派单匹配。另对开工／收尾 26 行落档逐行用实际文件验证。

```powershell
@'
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex').toUpperCase();
function baselineOf(source){
 const needle='export async function metricsOfPair(coverA, coverB) {';
 const i=source.indexOf(needle);
 if(i<0||source.indexOf(needle,i+1)!==-1)throw Error('comparator sentinel');
 const end=source.indexOf('\n',i)+1;
 const newline=source[end-2]==='\r'?'\r\n':'\n';
 const guard=[
  '  if (coverA == null || coverB == null) {',
  "    const err = new Error('cover_unavailable');",
  "    err.code = 'cover_unavailable';",
  '    throw err;',
  '  }',
 ].join(newline)+newline;
 return source.slice(0,end)+guard+source.slice(end);
}
const read=p=>fs.readFileSync(p);
const after=new Map(), before=new Map(), comparator='src/server/similarity/comparator.js';
function walk(dir) {
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name).replaceAll('\\','/')]);
}
const files=['src','tests'].flatMap(walk).sort();
for(const p of files){const b=read(p); after.set(p,b); before.set(p,p===comparator?Buffer.from(baselineOf(b.toString())):b);}
const expectedDigests=['19296cb9e913fca972e1d3e2b5ac2bd1b5f6ba3ef4eece01c7ec132e0fe1adbe','59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4'];
for(const [i,side] of [before,after].entries()){
 const rows=[...side].map(([p,b])=>sha(b).toLowerCase().slice(0,16)+' '+String(b.length).padStart(8,' ')+'  '+p);
 const manifest=Buffer.from(rows.join('\n')+'\n');
 const digest=sha(manifest).toLowerCase();
 console.log((i?'CANDIDATE':'BASELINE')+' FILE='+side.size+' BYTES='+manifest.length+' SHA='+digest);
 if(digest!==expectedDigests[i]) process.exitCode=1;
}
const srcDelta=files.filter(f=>!after.get(f).equals(before.get(f)));
for(const p of srcDelta)console.log('SRC_TEST_DELTA',p,before.get(p).length+'->'+after.get(p).length,sha(after.get(p)));
const folder='artifacts/B05/m5/build/';
const load=name=>new Map(read(folder+name).toString().trim().split(/\r?\n/).map(line=>{const [n,h,f]=line.trim().split(/\s+/);return [f,[Number(n),h]]}));
const archivedBefore=load('r47-baseline.txt'), archivedAfter=load('r47-after.txt');
let count=0, same=0, matched=0;
for(const [file,[n,h]] of archivedBefore){
 const b=read(file); const h2=sha(b);
 const saved=archivedAfter.get(file);
 if(saved?.[0]===b.length&&saved?.[1]===h2) matched++;else process.exitCode=1;
 if(b.length!==n||h!==h2){count++;console.log('SCOPE_DELTA',file,n+'->'+b.length,h2);}
 else same++;
}
console.log('SCOPED_BASE='+archivedBefore.size+' SCOPED_AFTER='+archivedAfter.size+' AFTER_MATCH='+matched+' CHANGE='+count+' SAME='+same);
if(srcDelta.length!==1||count!==5||same!==21||matched!==26)process.exitCode=1;
'@ | node
"EXIT=$LASTEXITCODE"
```

```text
BASELINE FILE=659 BYTES=44632 SHA=19296cb9e913fca972e1d3e2b5ac2bd1b5f6ba3ef4eece01c7ec132e0fe1adbe
CANDIDATE FILE=659 BYTES=44632 SHA=59fcd1ac5c186124f500a05beecc1d7f40139a63a9acac3f4afba9303be6e3d4
SRC_TEST_DELTA src/server/similarity/comparator.js 7140->6995 118B3EA0C60B70BCFDC0CCA6548C8A3F679EB5635BDBD3E7BB7D2C36707AD967
SCOPE_DELTA src/server/similarity/comparator.js 7140->6995 118B3EA0C60B70BCFDC0CCA6548C8A3F679EB5635BDBD3E7BB7D2C36707AD967
SCOPE_DELTA artifacts/B05/m5/build/report-r41.md 12497->12776 0F9C47A75FC2FB1FD2B2D5C1FF387BE003B1410D0F51B9CFC27DD750A8C764E7
SCOPE_DELTA artifacts/B05/m5/build/report-r44.md 5038->5332 EEF21E360FFEFB1BD6C1F34F0D0F789937465AFC97A0E5F1E57F03107AAA61D2
SCOPE_DELTA artifacts/B05/m5/build/report-r44b.md 7383->7648 6EF0DB2CEAACC447DE345C266A4B0210132C378B6EEFFA42BDC23146EAB80471
SCOPE_DELTA artifacts/B05/m5/build/report-r45.md 10238->10489 6B2A03DBEF9DAC3157CC0C9C2EE7AB7FBEBCECAE9AF061908593079DD4508F71
SCOPED_BASE=26 SCOPED_AFTER=26 AFTER_MATCH=26 CHANGE=5 SAME=21
EXIT=0
```

五件路径与 r47 §7、r40 I1 一致。源／测试 659 件唯一改动是 comparator，其他 658 件依总指纹口径匹配。26 件中其余 21 件以完整 SHA 匹配。executor 与 receipts 独立取数见 B2：1881 B／`4257E9F1…2375E`、3806 B／`7400447A574E65C5…12A0`，分别匹配 r19 的完整哈希记录和 r38 时已核的收据短指纹。无漏报文件、无夹带文件。r44、r44b、r45 开头去 BOM 是五件以内未申报的字节变化，故不采信 r40 的「无未申报改动」。没有上一轮完整全长清单供逐件二进制对比，659 件结论按项目的 16 个十六进制字符行摘要及整表 SHA-256。

## B6 I2 红→绿

**PASS。** `node --test --test-timeout=60000 "tests/unit/similarity/683-*.test.js"`，自跑 17 tests／17 pass／0 fail／0 skipped，exit 0。涵盖真库失败落账、解码错误原样透传、pending 不落账、重试成功与唯一页对读回。

B3 的同输入红→绿为：基线 `Error, cover_unavailable, rows=0, calls=1`；候选 `Error, code=undefined, Invalid input, rows=0, calls=1`，探针 exit 0。`rg -n 'cover_unavailable' src/server/similarity/comparator.js` 无输出，exit 1。旧错误分类在重建基线可复现，在候选同路不可复现。

## B7 I3 消费端反证

**代码调用链 PASS，记录引用 FAIL（S20-1）。**

`rg -n 'metricsOfPair|createPairExecutor|repository:|recordPairFailure|err.*code' src/server/wiring/similarity.js src/server/similarity/executor.js src/server/similarity/runner.js src/server/similarity/repository.js`，exit 0。`wiring/similarity.js:11,32–37` 仍注入同名函数。executor 第 28 行是唯一生产调用比较器方法的实际点。runner 第 75 行只特判 `cover_pending`，repository 第 24 行向 executor 提供失败写入函数，均不消费已删的比较器错误码。B3 验证不可得仍按旧接口落账。以下复跑 runner 在 null 违例后可继续完成：

```powershell
@'
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';
import { migrate } from './src/server/db.js';
import { createSimilarityStores } from './src/server/similarity/repository.js';
import { createPairExecutor } from './src/server/similarity/executor.js';
import { createSimilarityRunner } from './src/server/similarity/runner.js';
import { metricsOfPair, comparePair } from './src/server/similarity/comparator.js';
const cards=[{workId:1,pageKey:null,qualifiedNew:1},{workId:2,pageKey:null,qualifiedNew:0}];
const db=new DatabaseSync(':memory:');migrate(db);
const stores=createSimilarityStores(db);const events=[];
let cover=null;
const executor=createPairExecutor({repository:stores.ports.executor,metricsOfPair,comparePair,factsOf:()=>cards.map(card=>({...card,cover,coverState:'ready'}))});
const runner=createSimilarityRunner({repository:stores.ports.runner,executor,publish:e=>events.push(e),cardsOf:()=>cards,orderOf:()=>cards.map(card=>({card})),relatedRoundOf:()=>null,roundSettledOf:()=>true,warmAdmitted:()=>{}});
runner.startForSelection([7]);
for(const phase of ['null','png']){
 if(phase==='png')cover=await sharp({create:{width:32,height:32,channels:3,background:'#ff9933'}}).png().toBuffer();
 await runner.runPending({artistId:7});
 const round=stores.ports.read.getLatestRound(7);
 console.log(JSON.stringify({phase,round:round?.status,rows:stores.ports.runner.listPairFacts(round.roundId).length,complete:events.filter(e=>e.kind==='similarity-complete').length}));
}
db.close();
'@ | node --input-type=module -
"EXIT=$LASTEXITCODE"
```

```text
{"phase":"null","round":"running","rows":0,"complete":0}
{"phase":"png","round":"completed","rows":1,"complete":1}
EXIT=0
```

```powershell
node --test --test-timeout=60000 tests/unit/similarity/681-comparator-production.test.js tests/unit/similarity/681-comparator-surface.test.js tests/unit/similarity/681-comparator-immutable.test.js tests/unit/similarity/comparator.test.js tests/unit/web/681-comparator-vectors.test.js tests/unit/web/681-comparator-constants.test.js tests/unit/similarity/683-pair-failure.test.js tests/unit/similarity/683-extension-settle.test.js tests/unit/similarity/676-repository-surface.test.js tests/integration/similarity/683-entry-drive.test.js
"EXIT=$LASTEXITCODE"
```

20 tests／20 pass／0 fail，exit 0。常量／向量文件分别逐键和逐例比较，surface 验无旧导出，immutable 验深冻结，比较器单元测同 PNG 度量一致与门边界。其余断言覆盖实际注入、失败落账、扩展对未完成时禁止结算、窄端口和路由完成一轮。一审 r40 I3 未列其中的直接 import 方及下列文档消费者。

`rg -n -F -e 'report-r41.md' -e 'report-r44.md' -e 'report-r44b.md' -e 'report-r45.md' src tests tools` 无输出，exit 1。记录引用用同模式在 `artifacts/B05/m5/build`、`artifacts/B05/evidence` 搜索，exit 0。直接读取／引用及反向核实如下：

| 改动文档 | 消费／引用证据 |
|---|---|
| `report-r41.md` | r42／r43 逐项记录当时实现和对照行。r44 两表与 r44b §2 各有历史时点尾注，r44c 第 128–137 行绑定了旧轮哈希。r45 第 93–101 行明确引用账目作为 r45 当时的现值。r47 与 r40 的闭合判断则确实误读 r41 §5（B1）。 |
| `report-r44.md` | r44b 第 15–21 行保留当时的结论替换和追加对照，r44c 第 21–34、136 行引用旧引文和哈希。r45 第 93–101 行的旧命令以其施工时点为准。r47／r40 对当前候选的字节承诺经 B2 反证。 |
| `report-r44b.md` | r44 第 51–52 行只链接原始扫描位置，r44c 第 83–99、137 行引用单一结论与旧冻结值。r47／r40 所读 §2 在现候选由尾注第 101 行覆盖，3 字节误差见 B2。 |
| `report-r45.md` | r47 §2 的版本语义、§7 的候选文件哈希由 B1／B5 核过。r38 的 10238 字节短值与 B4 的复原相符。严格追加仍见 B2。 |

`r47-baseline.txt` 与 `r47-after.txt` 是逐文件取数落档，均由 B4／B5 对比。`r47-final.md` 同编号过程稿保留「填写中」及取数来源。候选施工结论以派单指定的 `report-r47.md` 为准。

## B8 I4 增量资格

**PASS。** B5 清单两侧路径 659 对 659，整表匹配，新增路径 0、删除路径 0。26 件范围表也为同一组路径。施工报告及其留档为本轮取证产物。唯一变更代码是比较器，恢复旧守卫后整件哈希与开工值一致，表明没有其他接口、数据结构或规则表修改。按 `ledger/README.md:130` 增量资格成立，B2 的追加约束缺陷仍独立生效。

复用 B3 的已核对旧模块和候选模块，在循环前改跑以下导出比较，命令仍为 `node --input-type=module -`：

```js
const shape=m=>Object.fromEntries(Object.entries(m).map(([n,v])=>[n,typeof v==='function'?v.length:typeof v]));
const a=shape(previous),b=shape(current);
assert.deepEqual(a,b); console.log('BEFORE='+JSON.stringify(a)); console.log('AFTER='+JSON.stringify(b));
```

```text
BASELINE=7140:3C758E7EBE340D7E1EB1A1CCDD386E8841D62605D3495A1F7922EABCD31397AA
BEFORE={"CONSTANTS":"object","comparePair":1,"decideAligned":1,"decideDirect":1,"metricsOfPair":2}
AFTER={"CONSTANTS":"object","comparePair":1,"decideAligned":1,"decideDirect":1,"metricsOfPair":2}
EXIT=0
```

B7 证明被删错误分类只会在上游违约时从旧比较器产生。正常调用签名、事件、库字段和已供货路径的行为保持。

## B9 五项与门禁

1. **功能完整 PASS（改动执行段 seq 681、683）。** `m5-plan.md:19,21` 的比较器与执行段分别由 B7 组合根及算法测试、B3 真实 SQLite 探针和 B6 定向验证。有效不可得落账、在途解码错误零写入、下一次有效比较可完成均有实跑。既有依赖归属按 `receipts.md:34–49`，本轮未改批次归属。
2. **模块化 PASS。** 组合根向 executor 注入公开函数（`wiring/similarity.js:11,32–37`）。移走页对相似判定，比较器的固定参数、指纹度量、direct／aligned 判值和汇总结果一起失效。B5 证实变更只删五行。`rg -n '\bextends\b|@state-holder' src/server/similarity/comparator.js` 无输出，exit 1。比较器顶层参数深冻结（第 11–17、54 行），其他变量属函数局部。读取 `D:/tmp/b05fix47/contract.json` 的 `stateHolders`，计数 0，exit 0。实际代码无新增模块可变状态，快照只作辅助定位。
3. **禁止补丁套补丁 PASS（代码面）。** B3 证实比较器直接解码和透传，封面不可得只由 executor 落账。无第二写点、回退或缓存。
4. **禁止给不存在的东西加判定 PASS。** S19-2 重复分类已撤除，`cover_unavailable` 只从供货终态生成。失败读面无已撤除接口的复发（B1）。
5. **修改空间 FAIL（同 S20-1）。** 封面不可得与页对键已各自实现一次。r41 §5 与 receipts 仍有两个可独立修改的冲突陈述。

`.git/hooks/pre-commit:5,18` 的限制为 20000 B，后缀 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`。以下自跑 exit 0：

```powershell
$overs=@(Get-ChildItem src,tests -Recurse -File | Where-Object Length -gt 20000)
"CODE_COUNT=$(@($overs|Where-Object Extension -Match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$').Count)"
$overs | Select-Object Name,Length
```

```text
CODE_COUNT=0
pinyin-table.json 266981
tag-cn.json       388749
```

两份 `.json` 数据资产不在钩子清单。独立四校验器：

```text
node tools/verify-batch-plan.mjs        PASS V1–V7                             EXIT=0
node tools/verify-schedule.mjs          PASS SCHEDULE（55 项 / 1120 条 / 后发 19） EXIT=0
node tools/verify-batch-table.mjs B05   PASS BATCH-TABLE B05                   EXIT=0
node tools/verify-readers.mjs           PASS ZERO-READER keys=1214             EXIT=0
```

本席按派单运行定向 Node 测试与内存探针。主控全量计数未作为本席实跑。

## B10 观察项

| r40 观察 | 判定与独立证据 |
|---|---|
| O-1 · r46 §9 时序 | **非阻断挂账。** `rg -n 'null-cover|null 守卫|^## §9' artifacts/B05/m5/build/report-r46.md`，exit 0，命中第 119、218、221 行。r46 将守卫留待单独判定，候选确实在 r47 后移除（B3），两个陈述对应不同轮次。 |
| O-2 · r47 §1 勘误 | **勘误本身非阻断挂账。** B4 命令 exit 0、四份恢复字节与开工档相等。r40 Y3 的开工栏实际用了候选值，已以独立证据替换。勘误不能证明严格追加，相关失败只计 S20-2。 |
| O-3 · r41 的零命中 | **影响 PASS，归 S20-1。** `rg -n 'DONE 3 / PARTIAL 1|未交付项仅 listPairFailures' artifacts/B05/m5/build/report-r41.md` 无输出，exit 1。改查 `rg -n '店侧函数.*已落地|仍挂|^> r47 追加' artifacts/B05/m5/build/report-r41.md`，exit 0，命中第 153、154、169 行。第一条查询没有覆盖仍活跃的措辞，不能支持 Y1。r44b 的引文单独按其第 101 行历史声明判。 |
| O-4 · 历史声明追加模式 | **本轮实例影响 PASS，归 S20-1／S20-2。** B1 的章节核对 exit 0 但 r41 范围漏指。B2 直接哈希 exit 1，仅 1／4 严格追加。原观察所述模式本身不形成第三项缺陷。 |

SECOND_REVIEW_INCREMENTAL: FAIL/2
