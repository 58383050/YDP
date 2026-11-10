# B02 代码二审（第二审核人，gpt-6.1-sol / read-only 新会话）

> 主控落盘：codex 新会话 pid 41584，2026-11-09 17:03 输出正文，原文未改（仅去首部标题）。候选：fill `37979ea26be2f526…`/139117、rule-table `54f2ddde2b74eb83…`/177074。

结论：FAIL，9 项阻断。16 条缺链规则维持“未实现”基本正确，但“其余 40 条已实现”不能成立；另复现了换口、账号停用和版本识别缺陷。

本轮未写文件、未连接生产实例。采用 stop-that-shit review 与 prove-it 的只读取证方式。以下结果来自本轮源码读取、搜索、机检和内存探针，不以一审结论代替证据。

实算 SHA-256：

| 文件 | 字节数 | SHA-256 |
|---|---:|---|
| fill.json | 139117 | `37979ea26be2f526e64e26dabf2a1a6bbc871a517ea4ce1bbb4c4515b418cff8` |
| rule-table.md | 177074 | `54f2ddde2b74eb83ebcdffa25de18675d0ce5bf60956975f98bea5ee70a2dbc9` |
| code-fix-report-r2.md | 8364 | `d40e9611348863904467331a894db2fd968f39216f1d8a9f115534f20995a4f7` |
| plan-errata-r1.md | 10067 | `08b0a9fae0281b448cb335e630a6b14cdc607be5650c4d16e351e8c06ef3cbc2` |
| code-fix-report-r3.md | 6909 | `174727dd16166f81cb594c18b5b1efb91129b4031f30ee46e50c5f73885bd58f` |

均与送审值一致。

三卷按字节顺序拼接：

```text
b5069e952714cb6573411a0450f6acabb37f46c231cb975efc746f389182c815
```

注意：`construction-plan.md` 是索引，其自身哈希为：

```text
bf16f2e067a28313f18800cd558c741e1e6484de622294446565dabf8f20b837
```

这与“三卷拼接哈希 b5069e95”不冲突。

复跑方法：

```python
python -B -c "from pathlib import Path; import hashlib; b=b''.join(Path('artifacts/B02/candidates/b02-plan.r6.'+str(i)+'.md').read_bytes() for i in (1,2,3)); print(hashlib.sha256(b).hexdigest())"
```

git 当前分支为 `main`，工作树不干净，含 B02、B03 等既存改动：

```text
git status --porcelain -- src tests migrations
条目数：75
```

本轮前后五个送审文件哈希一致，源码／测试状态条目数仍为 75；不把工作树既存改动归因于本轮。

覆盖独立核对：

```text
BATCH_PLAN.csv 的 B02 seq：75
fill.rows：75
missing：[]
extra：[]
状态：未实现 70／不涉及 5
```

`ledger/BATCH_PLAN.csv:71` 明确：

```csv
70,G-CAND-76,G_CURRENT_EFFECTIVE_CLEAN.json,B07,matrix:M07
```

fill 未误收 seq 70。

另将 B02 全部 75 行的 `record` 与需求包 `02_现行规则原件_已修正/` 六份对应 JSON 按 `index-1` 逐对象比较，差异为 0。后文原文判断以这些原件为准。

# §1 16 条缺链判定逐条

执行搜索：

```powershell
rg -n "import .*?(priority|registry|availability|metadata|network-health|failure)\.js" src
rg -n "createPriorityResolver|createAdapterRegistry|createMetadata|createAvailability|previewFallbackPermitted|verifyLine|pickHealthyLine" src
```

四个重点组件的结论成立：`priority.js`、`adapters/registry.js`、`works/availability.js`、`works/metadata.js` 均无生产 import。存在定义、注入形参和注释，不等于有入口调用链。

下表中路径均相对 `src/server/`。目标批次来自实际核对的 `BATCH_PLAN.csv`；“登记成立”仅表示引用归属不冲突，不表示功能已验收。

| seq | 本轮实读源码及性质 | D 分支与判定 | 三列登记核对 |
|---:|---|---|---|
| 76 | `platform/priority.js:31`：`function registerNewSource(source, { now } = {})`；`:49` 为子序列校验，`:63` 为 reorder；均位于无生产实例的工厂内 | 新源入列、调序为乙；无生产链，维持未实现正确，(b) 不成立 | 76→514/515/516、84→B10，无批次冲突 |
| 88 | `platform/adapters/registry.js:31`：`export function createAdapterRegistry(...)`；`:61` 输入验证；工厂无生产调用方 | 实例登记及验收为乙；未实现正确 | 88→84、534→B10，无批次冲突 |
| 595 | `platform/priority.js:85`：`function pick(dimension, isValid)`；`works/availability.js:41` 为确认删除函数；无入口消费链 | 换源为乙；未实现正确 | 595→71→B06，无批次冲突 |
| 598 | `platform/failure.js:58`：`export function previewFallbackPermitted(failedRow, candidateRow)`；生产中仅定义 | 预览回退许可为乙；分类器有调用不能替代该函数调用；未实现正确 | 新增登记598→71→B06成立；既有B05预览登记须同时保留 |
| 604 | `platform/works/metadata.js:20`：`function applyVisit({ workId, source, tags, now: at })`；无生产实例 | 再访问更新为乙；未实现正确 | 604→6、4→B05；触发依赖B04，目标批次无冲突 |
| 609 | `platform/works/metadata.js:40`：`function applyTagsFromVisit(...)`；无生产调用链 | 标签更新为乙；未实现正确 | 609→6→B05，成立 |
| 610 | `platform/priority.js:15` orderFor、`:85` pick，均无生产消费 | 标签选源为乙；未实现正确 | 610→4、6→B05，成立 |
| 611 | `platform/works/metadata.js:49`：`const top = priority.pick('tag', isValid);`；调用发生于无生产实例的工厂内部 | 单源标签写入为乙；内部相互调用不能补足入口；未实现正确 | 611→4、6→B05，成立 |
| 613 | `metadata.js:20` 更新函数、`failure.js:50` 确认门均存在，生产全链不存在 | 保留／不补抓部分可走甲；再访问替换为乙，按段最严仍未实现 | 613→6→B05，触发B04；不冲突 |
| 65 | 当前 loc 仍写“无代码／将来”，实际 metadata 工厂已存在但未接线 | 不建历史版本为甲；“正常再访问时更新当前标签”为乙；整条未实现正确 | 65→6、4→B05，不冲突；loc 尚未反映实际定义位置 |
| 603 | 当前 loc 为将来状态机；`availability.js:54`：`function isWorkFullyUnavailable(workId)`，仅定义于无实例工厂 | 保留卡片、已下载状态及本地预览供给不能由布尔函数证明；未实现正确 | 603→71→B06不冲突，但该目标不能覆盖全部卡片／预览义务，须保留B05去向 |
| 608 | `availability.js:47`：`UPDATE work_source SET status = 'unavailable_confirmed' WHERE id = ?`；其入口无生产调用 | 保留为甲、确认后标记为乙；未实现正确 | 608→71→B06，成立 |
| 1036 | priority 工厂无生产消费者；设置入口也不存在 | 两类对象实际按序选源为乙；未实现正确 | 1036→514/515/516、84、534→B10，归属无冲突；设置证据不能替代运行选源证据 |
| 1090 | `009_platform.sql:68—71` 有P/Y/D active、K pending种子；registry无生产入口，`main.js:71` 只读取 target_domain | 默认集合部分有数据，完整运行门控不足；未实现正确 | 1090→514/515/516、84、534→B10，不冲突 |
| 1091 | 三序表种子存在；priority的三维解析和设置入口无生产调用 | 三序列独立可配为乙；未实现正确 | 1091→514/515/516→B10；610/611仍属B02，最终标签证据B05，修正后正确 |
| 1094 | `platform/port-pool.js:30` 实际 import isLineFault，`:232/:280` 实际调用；`network-health.js:21/:29` verifyLine／pickHealthyLine无外部生产消费 | 分类件有生产链；不能推成健康监测、线路验证／切换、安全回退四件整合；整条未实现正确 | 1094→71→B06与下载恢复范围相容；须注明尚未覆盖四件整合 |

其中，598 的 `outcomeFromResponse` 有生产消费，但不能拿它给 `previewFallbackPermitted` 作调用证据；1094 同理，不能拿 `isLineFault` 的调用证明 `pickHealthyLine` 已运行。

另外，七条 r2 行的 loc 多数仍是方案期“无代码／将来”文字。当前没有误改成已实现，但尚不能充当最终实际实现位置。

## seq 60 与 1090 的切分

人群区分写对了：

- 60：未来新增且真实验收的来源，包含单独关闭例外。
- 1090：已实现且通过站点验收的现状集合，包含P/Y/D，以及验收后的K等。

但是，不能把 seq 60 整条称为甲类。原件 `G_CURRENT_EFFECTIVE_CLEAN.json index=60` 明文：

> “默认启用，并可由用户单独关闭这个未来新增图源”

其“不删数据、不自动绑定、不绕过限流、不冒充可用”属于甲；默认启用、允许关闭及关闭后阻止后续抓取属于条件式正向行为。

本轮查到的实现也是正向规格：

```js
// src/server/platform/adapters/registry.js:41
function disable(source) {

// :45
db.prepare("UPDATE source_adapter SET state = 'disabled' WHERE source = ?").run(source);
```

registry没有生产入口，生产抓取也没有消费其关闭状态。因此：

- 当前没有未来新增来源，不能宣称该条件已在产品中验收；
- 缺席证明可以验其否定面；
- 不能据此把整条计入“已实现”。

seq 60 当前 fill.status 仍为未实现，是诚实状态；问题出在施工报告余数统计将其留在“已实现”集合。

# §2 14 条移交与 5 条不涉及

## 14 条详情簇移交

逐行核对结果：

| 源 seq | 移交的义务对象 | 目标 |
|---:|---|---|
| 95 | 当前详情直通及离开后LIFO | 690—707／B05-03 |
| 96 | 独立详情传输通道与普通3槽隔离 | 同上 |
| 97 | 离开队列受控并行 | 同上 |
| 98 | 等待项严格LIFO，无年龄晋升 | 同上 |
| 99 | 实际打开、离开未完的具体页入队 | 同上 |
| 100 | 进程内队列及退出生命周期 | 同上 |
| 101 | 高清详情临时缓存24小时 | 同上 |
| 102 | 成功写入校验起固定24小时、不续期 | 同上 |
| 103 | 未完成字节处置与完整性 | 同上 |
| 104 | 有效缓存命中免重复验证边界 | 同上 |
| 1085 | seq97的重复登记 | 同上 |
| 1086 | seq102的重复登记 | 同上 |
| 1087 | seq103的重复登记 | 同上 |
| 1088 | seq104的重复登记 | 同上 |

证据：

```text
ledger/SCHEDULE.md:127
B05-03 大图预览、高清缓存与导航〔seq 690-707〕

artifacts/B02/candidates/b02-plan.r6.3.md:9
机制本体与全部触发／消费面一并由 B05-03 承载；
seq 归属仍登记在 B02 账。
```

`BATCH_PLAN.csv` 中14条仍属B02，690—707属B05，未被偷换归属。B05的GM-035/036、GM-038、GM-195、GM-203/204/205等确有打开预览、高清获取、缓存和共享任务范围。

本轮实际执行：

```text
node tools/scan-no-detail-shell.mjs
PASS no-detail-shell hits=0
```

结论：作为整簇实现移交登记成立，避免在B02造无调用方详情壳的方向正确；14行继续“未实现”正确。移交登记不是功能完成证据，仍须由B05交付、由B02回填最终证据。

观察项：`SCHEDULE.md:136—141` 的B05接收块目前仅列101、598、612、1064、1065、1072，未逐条列全本次详情簇。现有SCHEDULE机检不验证这类散文移交完整性，不能拿其PASS证明14条接收齐全。

## 5 条不涉及

| seq | 原件依据 | 判定 |
|---:|---|---|
| 596 | GM_F03 index3：“本题为旧规则；以Q216最新规则为准。” | 转指类，成立 |
| 597 | GM_F03 index4，同一转指正文 | 成立；choice差异不改变转指性质 |
| 600 | GM_F03 index7，同一转指正文 | 成立 |
| 817 | GM_F14 index7：“取消第180题跨标签页同步管理状态的功能讨论” | 取消类，成立；否定面仍须由814等证据承载 |
| 1095 | S_CURRENT index6：“不得将一次D选择解释为三个子功能都保留、取消或整合……” | 不属于撤销／转指／排除类，本轮限定下不成立 |

1095 是仍有效的解释和约束纪律。其不存在产品接口，不等于原件已经撤销该义务。

`fill.json` 对1095引用旧口径“规则不明确指导开发则不管”，不能代替本轮要求的撤销／转指依据；应按甲类纪律逐项核验与1096—1099的映射，不能仅以“无界面／数据／接口行为”判不涉及。

# §3 已实现抽查：生产消费与最后一跳

本轮抽查超过10条。以下区分“调用链存在”与“整条规则成立”。

搜索命令：

```powershell
rg -n "createAccountLogin|createStartupRefresh|createBackfill|createPlatformRoutes|qualifyPixivPorts" src/server/main.js
rg -n "pool\.run|\.acquire\(|switchPort\(|setExitMapping\(" src -g '*.js'
rg -n "fetchAccountRecords|fetchIllustRecords|admitSourceRecord|insertVersion" src/server/platform
rg -n "publishLoginFact|setRecoveryConsumer|refresh_cache_displayed|verifyStored" src
rg -n "AccountPanel|ConnectionBanner|requestDisable|requestLogin|fetchConnection" src/web
```

| 抽查 seq | 本轮源码证据 | 最后一跳结论 |
|---|---|---|
| 1096 | `App.vue:9` 挂载AccountPanel；`AccountPanel.vue:71` fetchAccounts；`api.js:23` GET；`routes.js:14` `handler: () => repo.listAccounts()`；`repository.js:12`只投影platform、accountUid、platformUsername | 列表三字段生产链成立 |
| 1097 | `AccountPanel.vue:122`：`requestDisable(target.platform, { confirm: true })`；`routes.js:31`按platform取最新active账号 | 有生产链，但对象错误，见阻断B04 |
| 1098 | `AccountPanel.vue:35`→`api.js:37`→`routes.js:51` `login.startLogin(platform)`→`login.js:172` browserLauncher→`:219` saveCredential→`:220` activateSession | 登录发起、保存、激活链存在；不等于真实站点登录协议与重启复用已全部验收 |
| 1099 | 同上；入口在平台账号页，App实际挂载 | 入口整合有生产链；完整可靠流程仍依赖1098验证 |
| 594 | `main.js:118—124`登录onBound→fetchAccountRecords→runBackfill；`backfill.js:16`调用admission | 存在写库链，但绑定触发对象及抓取目标存在问题；不能仅凭写库判完成 |
| 601 | `backfill.js:16`→`admission.js:102—113`→versions | 存在生产消费；分辨率变更被误判revisited，见B07 |
| 602 | 同一admission链；`:112`可插入版本并返回versioned | 版本返回值不能证明DPY候选／瀑布流消费已经存在；且受B07影响 |
| 90／1081 | `main.js:189`→startRound；`refresh.js:58`→pool.run→fetchProfileAll | 生产链存在，但账号集合错误、失败恢复未闭环，见B05/B06 |
| 91／1082 | `main.js:198`调用sweep；`:199`调用compress；`cache-governor.js:92`执行VACUUM | 治理调用链存在；本轮未获得磁盘原子性／中断恢复的成功运行证据，不能整条背书 |
| 92／1083 | `main.js:63`建pool；`refresh.js:58`、`backfill.js:56/:73`实际调用pool.run | Ajax链存在；资格核验及换口实现不成立，见B02/B03 |
| 93／1084 | `port-pool.js:100`检查imageSlots，`:130`释放计数 | 本轮搜索src中生产pool.run调用均为Ajax；不能用Ajax消费证明图片共享3槽已在生产图片链生效 |
| 94／818 | `port-pool.js:153—156`定义download／preview／background排名 | src生产调用均为background Ajax，无preview／download图片任务入口，调度规则尚无对应最后一跳 |
| 812／1044 | `login.js:335`：`publish({ type: 'login_invalidated', platform })`；注入的是`main.js:177`空函数 | “产生事实”的调用会被丢弃；没有持续可读事实载体，更无明显提示全链 |
| 813 | `sessions.js:30`调用recoveryConsumer；`main.js:173`：`setRecoveryConsumer((event) => event)` | 回调只返回事件，未驱动未完成任务恢复 |
| 815 | `App.vue:13`挂ConnectionBanner；组件`:29` fetchConnection→`api.js:51`→connection端点 | 连接状态轮询与横幅链存在 |
| 816 | `AccountPanel.vue:124—125`捕获失败并写可见message；未发现离线指令队列 | 平台账号操作失败反馈有生产消费；不能外推全部未来操作面 |

## 四组件与两个指定锚点

四组件“无生产 import”的核心指控成立。

`failure.js` 的6个import真实存在，分别在D/P/Y适配器、registry、network-health、availability；但后两类内部导入存在不可达部分，必须按承载符号判断。

`network-health.js` 的真实生产链为：

```js
// src/server/platform/port-pool.js:30
import { isLineFault } from './network-health.js';

// :232
if (!isLineFault(outcome)) return { allowed: false, reason: 'not_a_switchable_failure' };

// :280
if (!isLineFault(outcome)) {
```

`ownership.js:129` 实际源码：

```js
const pids = attributionRepo.listParticipantWorks(artistId).map((p) => p.pid);
```

它属于 `societyWorksForArtist`，不是B02来源优先级消费。搜索：

```powershell
rg -n "societyWorksForArtist" src
```

仅找到 `ownership.js:128` 定义。不能拿`:129`给B02 priority补链，也不能将该锚点当作现成调用方。

# §4 守卫改动、测试与挂死根因

## 两处守卫

`dependency-direction` 改动有语义理由：platform现在确实需要内部模块和db事务依赖。

当前守卫 `tests/unit/account-health/dependency-direction.test.js:97—103` 明列禁止依赖：

```js
'src/server/identity/',
'src/server/account-health/',
'src/server/attribution/',
'src/server/library/',
'src/server/artist-panel/',
```

`:104`起逐条断言，无上层域依赖才能通过。由“零import”改成“不得反向依赖上层”，符合当前职责；不判为为了过测试无条件放宽。

`db.test.js` 也仍是严格集合比较：

```js
// tests/integration/server/db.test.js:86
assert.deepEqual(names, EXPECTED_TABLES);
```

009迁移确有8张表：

```text
work、work_source、work_version、work_meta、
source_priority、source_adapter、
platform_account、platform_credential
```

diff还包含 `society_account`，其来源是 `007_society_columns.sql:21`，属于既存B03改动，不是B02第9张表。内存数据库真实迁移所得31张业务表与当前EXPECTED_TABLES一致。该改动有实际schema依据。

本轮运行依赖守卫和端口池单元测试：

```text
node --test tests/unit/account-health/dependency-direction.test.js tests/unit/platform/port-pool.test.js

tests 33
pass 33
fail 0
cancelled 0
skipped 0
```

这些通过没有测出下文pool.run的换口缺陷。

## 全量测试

直接 `npm test` 首先被本机PowerShell执行策略拦截npm.ps1；改用相同npm入口的 `npm.cmd test` 实际运行。

本轮结果：

```text
tests 515
pass 204
fail 311
cancelled 0
skipped 0
todo 0
exit 1
```

提取到的错误码集合为 `EPERM`，代表性错误：

```text
Error: EPERM: operation not permitted, mkdtemp 'D:\tmp\r275-m3-XXXXXX'
tests/integration/account-health/_fixture.js:100
```

其他平台临时数据库用例同样在mkdtemp阶段失败。本轮只读沙箱不允许建立这些临时目录，不能复现515/515/0；这些环境失败不直接判为311个产品缺陷，也不能沿用历史报告宣布本轮测试通过。

## 固定30ms等待

整改真实存在：

```js
// tests/integration/platform/refresh.test.js:151
while (backfillSummary === null) {

// :152—153
if (Date.now() - start > 2000) {
  assert.fail('onBound 异步链 2s 内未收口：backfillSummary 未落定...');

// :155
await new Promise((r) => setTimeout(r, 10));
```

随后`:159—160`实际断言补捞结果。该等待以结果为条件、超时明确失败，没有通过放大固定sleep掩盖原30ms竞态。

它证明的是夹具注入回调完成，不能证明组合根的真实账号、端口和恢复接线正确。

## Clash占用与测试退化

本轮只读执行：

```powershell
netstat -ano -p tcp | Select-String ':791[1-8] '
```

结果7911—7918均在监听，PID均为14996。本轮未取得进程名称，不能独立确认它就是Clash。

测试代码则明确：

```js
// tests/integration/platform/port-pool.test.js:129
if (env.owned.length < 2) return degradedOnly(env, 2, 'a 选口转发链');
```

b—f各场景也有同类提前转入退化断言。`degradedOnly:108`明确输出：

```text
全链分支未执行，仅执行退化断言。
```

因此，“6个测试通过”可能只代表没有合格自持端口时等待／取消正确，不能等同“6个真实转发场景通过”。施工报告“全链断言在自持监听上全部执行”的表述不成立。

更关键的是，本轮已独立复现产品换口缺陷，故不能将端口相关问题全部归于测试环境。

## 四项机检及需求包校验

```text
node tools/verify-batch-table.mjs B02
PASS BATCH-TABLE B02
统计：未实现70／不涉及5

node tools/verify-schedule.mjs
PASS SCHEDULE（55项／1120条／后发19）

node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-readers.mjs
ZERO_READER 0／TEST_ONLY 85／通过446
PASS ZERO-READER keys=531
```

需求包：

```text
python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip

PASS_PACKAGE_CHECKS_ONLY
files=102，G=536，nonG=572，zip_compared=true
functional_tests_executed=false
```

`TEST_ONLY` 的机器登记属实，但不等于正向产品义务合理完成。registry、priority、metadata、availability的正向公开面大量只有测试消费，正是本轮需要阻断的对象。

校验器自身也说明读点“按属性名全局计数，不归因对象”；ZERO_READER=0不能证明工厂可达或入口链完整。

# §5 记录层修正

两处实际修正成立。

1. `fill.json:484` 的1091明确写：

```text
610/611（B02 同批，未实现；
其最终验收证据所在批为 B05 的 seq 4/6）
```

`BATCH_PLAN.csv:611/:612`分别将610/611列为B02。归属批与证据批已分清。`code-fix-report-r2.md:63`同样修正。

2. `fill.json:225` 的603明确写：

```text
seq 595（GM-060）换源判定与 GM-208（本条）对象分工
```

核对原件：

```text
GM_F03.json index2 = GM-060
GM_F03.json index10 = GM-208
```

`BATCH_PLAN.csv:596/:604`一致，`code-fix-report-r2.md:59`也已修正。

3. `plan-errata-r1.md` 第10项“无此错配”的申辩成立。

执行：

```powershell
rg -n "GM-208|595 GM" artifacts/B02/plan-errata-r1.md
```

无命中。该文件`:47`第10项实际写的是：

```text
源 seq 595/598/608｜目标 seq 71（B06）
```

没有“595=GM-208”的相邻编号断言，不应要求在不存在的错配处制造修改。

观察项：

- construction-report §10仍是9／47／14／5，r2另载16／40／14／5；两者不能同时作为当前“已实现”实数。
- fill多行仍留“src/未建”“无代码／将来”。它们保留了方案期历史，但尚未完成实际状态回填。
- 上述记录问题不能通过机械把40行改成已实现解决，须先处理§6的反例。

# §6 阻断清单

以下按独立根因计9项，重叠seq不重复增加数量。

## B01：已实现余数遗漏正向义务，无调用方公开面仍在

- seq：60、1072、94、818；关联已诚实降级的16条。
- 现状：报告通过减法得到40条已实现；60、1072留在余数中，94/818仅有排名规格，无生产前台图片任务消费。
- 为何不成立：60含默认启用和单源关闭；1072含真实选源次序。两者不能整条走甲。16条降级虽正确，不能使无人消费的正向公开面自动符合最高要求4。
- 证据：§1及§3搜索；`registry.js:41` disable、`priority.js:85` pick无生产入口；生产pool.run仅有background Ajax。
- 最小改法：按义务段重判余下集合；消费面未交付时保持未实现并登记承接，撤回40条完成声明。需要实现时在既有职责接真实入口，不新增演示调用或测试专用入口。

## B02：六项端口资格被常量代替，实际出口隔离没有生产输入

- seq：92、1083，关联93/94/819。
- 现状：

```js
// src/server/main.js:100—106
platformPool.setQualification(port, {
  listener,
  cookieAccountUid: accountUid,
  resourceAccess: true,
  exitHealth: true,
  isolation: true,
  cooldownClear: true,
});
```

```js
// src/server/platform/port-pool.js:50
exitKey: `exit:${port}`
```

- 为何不成立：原件要求实际Cookie、资源授权、出口健康及独立IP／账号隔离核验。TCP监听加UID不能证明这些事实。`rg -n "setExitMapping\(" src`仅命中定义，没有生产登记实际出口的调用。
- 最小改法：回到现有资格登记职责，使用实际验证结果及实际出口映射；证据不足不得置true。周期重验可以移交B04，但首次准入不能依赖未来观察倒填。

## B03：pool.run计算备用口后没有使用，连续重试同一口

- seq：92、1083。
- 现状：

```js
// src/server/platform/port-pool.js:260
const handle = acquire(task);

// :283—285
const sw = switchPort({ port: grant.port, outcome, tried, accountUid: task.accountUid });
if (!sw.allowed || sw.next == null) {
  return ...;
}
```

之后直接进入下一轮，`acquire(task)`没有使用`sw.next`或排除tried。

本轮纯内存复跑：

```javascript
import { createPortPool } from './src/server/platform/port-pool.js';
const p = createPortPool();
for (const port of [7911,7912,7913,7914,7915,7916]) {
  p.setQualification(port, {
    listener:true, cookieAccountUid:'u', resourceAccess:true,
    exitHealth:true, isolation:true, cooldownClear:true
  });
}
const seen = [];
const result = await p.run(
  {kind:'ajax',category:'catalog',tier:'background',accountUid:'u',batchCount:0},
  async (_, port) => {
    seen.push(port);
    return {outcome:'connection'};
  }
);
console.log({seen, result});
```

用 `node --input-type=module` 执行，实得：

```text
seen = [7911,7911,7911,7911,7911]
tried = [7911,7911,7911,7911,7911]
```

- 为何不成立：要求最多4个“不同备用端口”，当前是原端口重复5次。
- 最小改法：在现有pool内使实际授予尊重备用选择及已尝试出口约束；用pool.run本体验证实际传入fn的端口序列，不能只测switchPort返回值。

## B04：选择特定账号停用，实际停用同平台最新账号

- seq：1097。
- 现状：UI发送`target.platform`，服务端按platform降序取最新active行：

```js
// src/server/platform/routes.js:31
WHERE platform = ? AND status = 'active' ORDER BY id DESC LIMIT 1
```

- 为何不成立：原件要求“选择特定登录平台账号”，数据模型实际允许同平台多个UID，UI也逐行展示它们。

本轮真实内存数据库探针：

```javascript
const db = new DatabaseSync(':memory:');
migrate(db);
const repo = createAccountRepository(db);
for (const uid of ['first','second']) {
  repo.upsertAccount({
    platform:'P', accountUid:uid, platformUsername:uid, now:1
  });
}
const route = createPlatformRoutes({
  db, repo, login:{cancelFlow(){},sessionDisabled(){}}
}).find(r => r.path.endsWith('/disable'));
route.handler({body:{confirm:true},params:{id:'P'}});
console.log(db.prepare(
  'SELECT account_uid,status FROM platform_account ORDER BY id'
).all());
```

实得：

```text
first  active
second disabled
```

点击first也发送完全相同的P请求，无法选择first。

- 最小改法：沿现有请求链传递平台＋稳定UID，或内部稳定账号标识；服务端按该账号定位。无需增加展示字段。会话失效／流程取消也应保持相同账号作用域。

## B05：启动核验枚举登录账号，未枚举所管理画师账号

- seq：90、1081；关联594。
- 现状：

```js
// src/server/platform/refresh.js:40—41
SELECT account_uid, platform_username FROM platform_account
WHERE platform = 'P' AND status = 'active' ORDER BY id

// :58
clients('P').fetchProfileAll(uid, { cookies, egress })
```

`platform_account`由登录完成时`login.js:212`写入。画师绑定则写入另一张`account`表，见`identity/repository.js:139`。

- 为何不成立：原文要求对“本次启动所管理的各Pixiv画师账号”核验；当前将认证身份与被抓取画师身份合并。登录用户不是其管理的全部画师。
- 补捞触发旁证：`main.js:118`挂的是登录onBound；实际画师绑定`identity/binding.js:140—151`没有该抓取接线。非P分支`backfill.js:82`还直接`client.fetchPosts({})`，没有消费目标账号。
- 最小改法：在既有组合根／抓取职责中区分目标画师账号与授权账号／出口上下文；从管理记录枚举目标，凭据仅用于授权；绑定补捞接真实画师绑定事实。

## B06：启动核验失败后仅返回pending，缓存展示事实被空函数吞掉

- seq：90、1081；关联812、813、1044。
- 现状：

```js
// src/server/platform/refresh.js:103—106
} else if (outcome.retryable && item.attempt < 2) {
  state.queue.push(...);
} else {
  state.pending.push(...);
}

// :120
round = null;
```

```js
// src/server/main.js:177
function publishLoginFact(/* detail */) {}

// :173
setRecoveryConsumer((event) => event);
```

- 为何不成立：pending没有交给实际重试／恢复消费者；组合根不读取done的summary。发出`refresh_cache_displayed`也没有显示缓存数据的消费方。

本轮内存探针令pool始终返回`no_eligible_port`，实得：

```text
calls = 2
summary.pending = [{accountUid:"reader",reason:"no_eligible_port"}]
remainingKeys = []
facts = [refresh_cache_displayed, refresh_round_completed]
```

证明两次尝试后活动状态结束，不能证明持续退避恢复。“事实函数被调用”也不能证明事实被保留。

- 最小改法：在既有责任层保留可消费的未完成事实并对接真实恢复／展示链；承接批尚未提供功能时按三条件判状态，不以空回调作为交付证据，不新增无消费者恢复壳。

## B07：同PID同页数分辨率变更被吞为revisited

- seq：601、602。
- 现状：

```js
// src/server/platform/works/admission.js:105—106
prior.length === record.pages.length &&
record.pages.every((p, i) =>
  p.contentKey == null || prior[i]?.content_key === p.contentKey)
```

生产P记录`backfill.js:43—45`只给页分辨率，不给contentKey；没有key时上式不比较分辨率。

本轮真实内存数据库探针：

```javascript
const admission = createAdmission(db);
const first = admission.admitSourceRecord({
  source:'P',sourcePid:'1',
  originUrl:'https://www.pixiv.net/artworks/1',
  pages:[{resolution:'100x100'}]
},{now:1});
const second = admission.admitSourceRecord({
  source:'P',sourcePid:'1',
  originUrl:'https://www.pixiv.net/artworks/1',
  pages:[{resolution:'200x200'}]
},{now:2});
```

实得：

```text
first.result = independent
second.result = revisited
work_version仅保留100x100
```

- 为何不成立：GM-086明确涵盖不同分辨率版本。当前生产数据形态能触发误判。
- 最小改法：在既有版本比较职责中使用真实已取得的版本事实，至少识别分辨率变化；未知contentKey不能自动证明未变化。不另建版本识别旁路。

## B08：1095“不涉及”缺本轮要求的效力依据

- seq：1095。
- 现状：依据“解释纪律、无产品接口”判不涉及。
- 为何不成立：原件未撤销、未转指、未排除该义务，不满足本轮限定及`BATCH_PLAN.md:225—227`。
- 最小改法：按甲类解释纪律核验1096—1099没有相互推导或覆盖，并据实判状态；不能用“没接口”代替效力证据。

## B09：原始grill工作副本未勾满，指定运行验收未完成

- seq：本批全部相关G行。
- 现状：工作副本匹配到22条B02 G行，全部仍为：

```text
新工程实现位置：待新E1设计
实际证据：未执行
状态：未设计/未实现/未验收
```

例如CSV第61行G-CAND-65、第93行G-CAND-98；22行均同类。fill也是70未实现＋5不涉及。

- 为何不成立：最高要求明定勾选表勾满才可验收PASS；预期以后回填不能满足当前判据。本轮全量测试也未获得515/515/0。
- 最小改法：先处理实质缺陷、按段重判并补最终证据，再回填实际交付行；14条移交按真实目标批证据收口。测试在允许临时文件的隔离测试环境重跑。不得机械照抄“40已实现”。

# §7 五项表态

| 最高要求 | 本轮判定 | 依据 |
|---|---|---|
| 功能完整 | 不满足 | 16条缺链、余数误计、实际业务反例、grill22行未回填；全量成功运行证据未复现 |
| 模块化 | 已核结构部分满足，不能据此整批PASS | 单向依赖守卫有语义依据，33项相关测试通过；但认证身份／抓取目标混用须回职责修正 |
| 禁止补丁套补丁 | 本轮未发现以新增补丁文件整改；尚不能五项联合PASS | 上述缺陷应落回pool、账号定位、refresh、admission既有职责 |
| 禁止给不存在的东西加判定 | 不满足 | 多个乙类公开面仅由测试消费；ZERO_READER=0不能豁免 |
| 良好修改空间 | 不满足 | 请求丢失账号身份、端口号冒充出口事实、认证身份冒充抓取目标，使同一事实无法沿链准确传递 |

非阻断观察项单列：两处守卫变更有语义依据；30ms改条件等待正确；1091／603引用修正成立；errata第10项确无所指错配；详情簇整簇移交方向成立。它们不抵消上述9项阻断。

FINAL: FAIL / 9