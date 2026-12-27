# B03 方法论 v2 · r4 原始记录复算

2026-12-22。仅离线读取历史证据，没有发 HTTP 请求或打开数据库。审计结论和下一步见[主报告](report-astra-methodology-v2.md)。

## 数据来源和连接键

- [Step 2](perf-step2-facts/summarize-facts.mjs) 只取 s2-run-1…5，排除调试和其他画师变体。[r2](perf-step4-r2-gates/performance/summarize-after.mjs)、[r3](perf-step4-r3-gates/performance/summarize-after.mjs)、[r4](perf-step4-r4-gates/performance/summarize-after.mjs) 各 3 轮 S2、3 轮 S3、2 轮 S4。脚本只读每轮 evidence 中的摘要、HTTP、事件循环和进程记录。
- S2 每轮 20 次。按同轮 viewId 与 page=2 唯一匹配并检查状态、字节数。按各请求分别做客户端总时间减服务端 request→finish，再取分位，保留毫秒原单位。每轮的前两次指该画师第 1、2 次出现。over100 是描述性计数，不设新 SLA。
- S4 按 index 将 currentStatus 与 rapidSettled 连接，预热按前 16 个位置复核 workId，页键、授权和缓存代次未入预热摘要，不能当作缓存命中证据。状态接口按同轮 39 条服务端日志，首个 current、其后 current/previous 交替，复核 current 的 workId。采集器收集错误为 request_error 时取 error 子类。两轮间隔各 19 个，空 queuedForMs 不补零。
- loop 只取 process-summary.targetPid 和 threadId=0 的 [10 ms 自定义探针](perf-step2-facts/event-loop-probe.mjs)，按轮描述实际回调延迟。受阻期间不产生独立采样，分母是回调个数，不按阻塞墙时加权。S3 与 S2 时长、负载不同。p95Observed 沿用历史 nearest-rank，仅供复算，小样本不作尾延迟门。
- 输出数字按下列脚本取三位小数。原始请求路径、图像及凭据不复制。

## 可复算命令

从仓库根目录运行以下 PowerShell。四段 JSON 顺序为 Step 2、r2、r3、r4。下方表格摘录同一结果，保留所有失败。

```powershell
$a='artifacts/B03/circle-y123-20261218'
$js=@'
const fs=require('fs'),root=process.argv[2]+'/runs/';
const read=(d,file)=>fs.readFileSync(root+d+'/evidence/'+file,'utf8').replace(/^\uFEFF/,'').trim();
function dist(nums){
 const sorted=nums.filter(Number.isFinite).sort((a,b)=>a-b), n=sorted.length;
 const q=p=>sorted[Math.ceil(p*n)-1];
 return {n,p50:q(.5),p95Observed:q(.95),max:q(1)};
}
const loop={};
if(+process.argv[3]===3)for(let scenario of [2,3,4]){
 loop['s'+scenario]=[];
 for(let n=1;n<=(scenario===4?2:3);n++){
 const d='s'+scenario+'-run-'+n;
 const target=JSON.parse(read(d,'process-summary.json')).targetPid;
 const delays=read(d,'event-loop.jsonl').split(/\r?\n/).map(JSON.parse).filter(x=>x.threadId===0&&x.pid===target&&x.delaysMs).flatMap(x=>x.delaysMs);
 if(!delays.length)throw Error('missing target');
 loop['s'+scenario].push({...dist(delays),over300:delays.filter(x=>x>300).length});
 }
}
const s2=[],s4=[];
for(let n=1;n<=+process.argv[3];n++){
 const d='s2-run-'+n;
 const xs=JSON.parse(read(d,'s2-summary.json')).switches;
 const pageLogs=read(d,'http.jsonl').split(/\r?\n/).map(JSON.parse).filter(l=>l.url.startsWith('/api/waterfall/page?'));
 if(xs.length!==20||pageLogs.length!==xs.length)throw Error('cardinality');
 for(const [i,x] of xs.entries()){
  const logs=pageLogs.filter(l=>new URL(l.url,'http://localhost').searchParams.get('viewId')===x.viewId);
  if(logs.length!==1||logs[0].bytes!==x.page.bytes||logs[0].status!==x.page.status||!logs[0].url.endsWith('&page=2'))throw Error('unmatched');
  const client=x.page.totalMs, server=logs[0].durationMs;
  s2.push({run:n,artist:x.artistId,visit:1+Math.floor(i/2),client,server,residual:client-server,interactive:x.interactiveMs});
 }
}
const summary={};
for(const artist of [24,922]){
 const a=s2.filter(x=>x.artist===artist);
 summary[artist]={client:dist(a.map(x=>x.client)),server:dist(a.map(x=>x.server)),residual:dist(a.map(x=>x.residual)),
 over100:a.filter(x=>x.client>100).length,firstTwo:a.filter(x=>x.visit<=2).map(x=>x.interactive),
 perRun:Array.from({length:+process.argv[3]},(_,i)=>i+1).map(run=>dist(a.filter(x=>x.run===run).map(x=>x.client)).p50)};
}
for(let r=1;r<=2 && +process.argv[3]===3;r++){
 const {rapid,rapidSettled,warm}=JSON.parse(read('s4-run-'+r,'s4-summary.json'));
 const statusLogs=read('s4-run-'+r,'http.jsonl').split(/\r?\n/).map(JSON.parse).filter(x=>x.url.startsWith('/api/preview/detail/status?'));
 const rows=rapid.map((x,i)=>{
  if(new URL(statusLogs[i===0?0:2*i-1].url,'http://localhost').searchParams.get('workId')!==String(x.workId))throw Error('ordinal');
  const v=rapidSettled.find(l=>l.index===x.index).value;
  if(i<warm.length&&warm[i].workId!==x.workId)throw Error('warm order');
  return {i,statusClient:x.currentStatus.totalMs,statusServer:statusLogs[i===0?0:2*i-1]?.durationMs,start:v.startedMonoMs,interval:i?v.startedMonoMs-rapidSettled[i-1].value.startedMonoMs:null,
    phase:x.currentStatus?.payload?.phase,state:x.currentStatus?.payload?.state,queue:x.currentStatus?.payload?.queuedForMs,
    warm:i<warm.length?(warm[i].status??'noStatus'):'unwarmed',status:v.status??v.error??v.outcome,ms:v.totalMs};
 });
 if(statusLogs.length!==39) throw Error('check status log');
 s4.push(rows);
}
const rapid=s4.flat();
const group=key=>Object.fromEntries(Object.entries(Object.groupBy(rapid,x=>x[key])).map(([k,g])=>[k,{n:g.length,ok:g.filter(x=>x.status===200).length,fail:g.filter(x=>x.status!==200).length}]));
console.log(JSON.stringify({loop,s2:summary,s4:!rapid.length?null:{statusClient:dist(rapid.map(x=>x.statusClient)),statusServerByOrdinal:dist(rapid.map(x=>x.statusServer)),warm:group('warm'),state:group('state'),phase:group('phase'),status:group('status'),interval:s4.map(r=>dist(r.map(x=>x.interval))),queue:dist(rapid.map(x=>x.queue)),lastMs:s4.map(r=>r.at(-1).ms),failIndex:s4.map(r=>r.filter(x=>x.status!==200).map(x=>x.i))}},(k,v)=>typeof v==='number'?+v.toFixed(3):v,2));
'@
$js | node - "$a/perf-step2-facts" 5
if ($LASTEXITCODE) { throw 'Step 2 failed' }
foreach ($i in 2,3,4) {
  $js | node - "$a/perf-step4-r$i-gates/performance" 3
  if ($LASTEXITCODE) { throw "r$i failed" }
}
```

### 对复算程序本身的负例

从上方代码块重新提取命令，四版完整汇总与首次运行逐字段一致。另用 r4 原始输入，分别在解析后、连接前对内存中的第一轮对象做一次变异。四次均退出 1 且命中指定断言。没有改写任何历史样本。这验证的是资料匹配逻辑，不能代替产品故障测试。

|变异位置|单一变化|实际拒绝原因|
|---|---|---|
|S2 翻页日志|重复追加第一条|cardinality|
|S2 翻页日志|把第一条 viewId 改成不存在的值，仍为第 2 页|unmatched|
|S4 状态日志|第一条 workId 换成错误值|ordinal|
|S4 预热摘要|首条 workId 换为 −1|warm order|

## 复算输出

S2 按每位画师、每轮 10 次。客户端与服务端列均为 p50，耗时单位 ms。

|版本|画师|n|客户端|服务端|逐项差 p50|服务端最大|客户端 >100 ms 数|各轮客户端 p50|
|---|---|---:|---:|---:|---:|---:|---:|---|
|Step 2|24|50|63.703|1.07|61.867|2.22|21|130.396 / 53.002 / 105.035 / 43.263 / 60.278|
|Step 2|922|50|174.833|1.006|174.212|2.529|30|37.659 / 64.729 / 152.35 / 238.808 / 271.868|
|r2|24|30|8.144|1.134|6.496|2.834|1|3.346 / 9.282 / 7.323|
|r2|922|30|55.674|1.03|54.4|2.024|5|55.674 / 61.18 / 43.673|
|r3|24|30|400.501|0.835|399.742|1.596|27|461.09 / 322.275 / 381.19|
|r3|922|30|437.294|0.724|436.662|1.658|29|532.86 / 308.271 / 349.986|
|r4|24|30|427.509|0.869|426.721|1.903|27|522.668 / 427.397 / 334.843|
|r4|922|30|484.798|0.764|483.874|3.173|30|473.851 / 450.25 / 484.798|

S4 各 40 次，尾部字段按协议只作观测。状态 API 耗时与队列年龄分开记录。

|版本|发起间隔 p50 两轮|当前状态客户端 p50|服务端 p50|队列年龄 n / p95|各轮失败下标（从 0 起）|各轮末张耗时|
|---|---|---:|---:|---|---|---|
|r2|76.654 / 91.661|5.858|1.535|26 / 358|无 / 无|9106.098 / 10388.548|
|r3|1846.189 / 1622.288|516.409|1.038|13 / 722|0,16,17,18 / 0,14,15,16,17,18|21619.668 / 43518.432|
|r4|1216.995 / 1403.403|388.588|0.962|14 / 5|12,14,16,17,18 / 0,12,14,16,18|18008.384 / 16145.282|

r4 状态与预热交叉检查，分组彼此重叠，不能相加。

|字段|取值|成功|失败|总数|
|---|---|---:|---:|---:|
|state|running|1|3|4|
|state|idle|26|0|26|
|state|waiting_current|3|7|10|
|warm|200|27|1|28|
|warm|502|0|4|4|
|warm|unwarmed|3|5|8|
|status|200|30|0|30|
|status|502|0|8|8|
|status|timeout|0|2|2|

主线程各轮。大于 300 ms 次数仅用于标记需要抓栈的时段。

|版本|场景|各轮回调数|各轮观测 p95 ms|各轮 >300 ms 数|
|---|---|---|---|---|
|r2|s2|8184 / 7149 / 7034|50.882 / 85.948 / 52.148|128 / 200 / 138|
|r2|s3|257 / 292 / 188|418.762 / 311.263 / 672.253|14 / 15 / 13|
|r2|s4|10626 / 10054|26.048 / 29.046|57 / 27|
|r3|s2|6455 / 4470 / 4529|502.959 / 626.376 / 609.769|485 / 547 / 513|
|r3|s3|273 / 293 / 251|260.232 / 215.506 / 219.913|10 / 7 / 8|
|r3|s4|5722 / 4490|21.276 / 514.187|194 / 317|
|r4|s2|4838 / 4175 / 3789|625.745 / 617.902 / 642.212|481 / 500 / 512|
|r4|s3|248 / 240 / 271|219.833 / 209.253 / 213.858|7 / 8 / 8|
|r4|s4|3472 / 3699|544.721 / 533.605|415 / 413|

本次只确认观测区间与相关性，无法把某一条长延迟指派给某个函数。现有 [HTTP 观察器](perf-step2-facts/http-observe.mjs) 在 request 事件发出后才起表，在 finish 回调中先计时再同步写日志。该写入成本可能影响随后请求。事件循环探针也有同步落盘，应做开关对照。

<a id="test-cases"></a>

## 执行附表 · 更改与测试写法

本节为下一轮规格，未在本轮编写或运行产品测试。按 [主报告](report-astra-methodology-v2.md) 第四节执行。

|用例与安排|断言与故意破坏方式|
|---|---|
|95/1088，新详情抢位。阻塞端口，打开 A、B，离开后开 C，放一票。再测授票和 park 顺序互换。|C 先用下一可用票；已获授者不被断开。重复打开只发一次。让 cancel 对已授票返回成功，测试必须红。|
|104，A→B→A。旧版本完成前切账号，再放行旧结果；插入清空、关停和迟到帧。|新 UI 与新缓存均不得收到旧图。原任务按契约完成或清理，无重复释放。删代次检查必须红。|
|1098，D/Y 有样图。依次覆盖静态 206、动画、模糊、416、忽略 Range 的 200、无样图。|断言最终内容摘要、HTTP 次数、回退和拒绝原因，动画不得写缓存。把模糊当静态必须红。|
|114/649，后台积压下真实点击第 2 页，同时触发刷新或旧视图失效。|核对目标页与卡片顺序、簇、页键、失效提示和旧页保留。故意返回同样 200 的错误页，测试必须红。|
|681/683，0、1、31、32、33 对，偏移、重叠、截短、超长和极端值。中途缺封面、解码失败、提交失败、提交后通知前退出。|区分 JS 空批与 native 拒绝空输入，33 对按调用层分批或拒绝。对照独立标量参考和冻结向量，检查规范键、失败记录、事务回滚、重启后不重写已完成项。让批实现偷偷循环单对或漏最后一项，验收必须红。|

- **分层**。纯函数属性测试用 [proptest](https://docs.rs/proptest/latest/proptest/) 或同类生成器，记录 seed、最小反例和环境。通道层按[确定性模拟讨论](https://www.reddit.com/r/rust/comments/1jr8ogo) 隔离时钟、随机和 I/O。Rust 同步模型用 [Loom](https://docs.rs/loom/latest/loom/) 枚举小交错，记录线程、步数和未建模部分。JS 队列用事件序列回放。再用真实池、DB、进程、浏览器验证，不能只测替身。
- **FFI 与持久化**。每处 unsafe 写明长度、对齐、别名、有效期、初始化和失败清理。纯 Rust 核按适用性跑 [Miri](https://github.com/rust-lang/miri)，Windows ABI 另用隔离子进程跑 release 二进制，不能声称 Miri 已验证 DLL。覆盖 panic/异常、输出覆盖输入、JS 生命周期与子进程退出。借鉴 [SQLite 故障测试](https://www.sqlite.org/testing.html) 注入 I/O 失败并重开检查。借鉴 [ttrpc 丢帧案例](https://notes.shvbsle.in/ttrpc-data-loss/) 验证最后数据帧先于关闭结算。
- **测测试本身**。在隔离副本逐一植入错误，记录被哪条用例捕获。[cargo-mutants](https://github.com/sourcefrog/cargo-mutants) 只适用于可构建 crate，当前裸 rustc 模块用人工定点变异。幸存变异先判等价或缺规格。断言独立预期，禁止用被测函数生成答案、只匹配源码字符串、只验 200、丢失败或重试刷绿。

### 派单实例与验收口径

|字段|E2-95 真实池新详情让行示例|
|---|---|
|业务触发|扫描、抓取、DPY、相似和下载有积压，用户从 A、B 快速打开 C。|
|主指标|从 C 的计划点击至正确图像解码并提交帧。另列实际发起至完成，迟发不得消失。记录当前页相似检索耗时。|
|保护项|已获授不中断，旧项释放及最终完成，零串号，后台完成数、同站公平、CPU/正确图、进程树峰值。|
|反证|C 首获授仍慢且时间落在正文段，应切换至传输实验，不在调度层加重试。|
|影响闭包|路由、scope/version、队列、通道、池、缓存、UI 代次及退出。L1 同时选正例、负例、真实消费者和所需构建入口。|
|回退|依候选快照和构建清单恢复上一验收版本，重新跑同一失败样本。禁止丢弃失败记录或改动并行工作。|

可直接转换成具名用例的数据示例。A、B、C 是虚拟作品，t0、t1 表示屏障顺序，不依赖墙钟。

```text
caseId = S4-95-grant-before-park
given  = 同一合法 scope，池已满，A 与 B 等票，无缓存
t0     = 释放一口，池将票授予 A，暂停其后续回调
t1     = 打开 C，旧 A 的 cancel 返回 false，旧 B 仍能撤票
t2     = 恢复 A，记录 fetch 开始和结束，再次释放端口
expect = A 只传一次，C 先于 B 获下一空位，B 最终完成
forbid = 重复释放、旧 A 更新 C 画面、越过限速、跨账号缓存命中
after  = 已授票数等于释放数，在途为零，关闭隔离服务并核对残留
```

### 交付审查顺序

1. 在新证据目录写实验单、基线哈希、候选哈希、工具版本、驱动版本、输入清单和精度。每个场景指定终点及失败分母。流程变更与产品变更分开评审。
2. 用最小失败例确认错误确由目标断言触发。无法构建、缺 DLL、端口冲突、权限或夹具为空属于环境问题。保留原日志并修复环境，禁止把错误的红态当成功。
3. 用不依赖被测实现的期望检查第一处差异。规范化随机 viewId 时保留同一文档内的引用关系，禁止抹掉版本、顺序、原因码和权限差异。对比计数使用“输入 = 已完成 + 已复用 + 明确跳过 + 失败 + 仍在途”的互斥分类，退票不重复算输入。
4. 每次只改变一个可归因因素。验证应用输出、CPU、内存、队列、后台推进后复采原热点。将新热点或没有变化的热点写入裁决。出现保护项回退，暂停扩大部署并保留能复现的负例。
5. 维护时将同类用例合入原测试域，跨域实验单独存放。依赖只走导出函数和事件，不新增 extends 或未登记可变状态，代码单文件 ≤20,000 字节，禁止重复权威规则与无调用方接口。每条用例用临时数据、端口和构建物，finally 关闭资源。
