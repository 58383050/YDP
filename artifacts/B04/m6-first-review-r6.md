# B04 M6 施工一审 r6（整改 r5 后复核，续同一审核会话）

> 判据来源：`D:/tmp/b04-m6-checklist.md`（版本 `2026-11-15-r5`，含 §5 本轮两处修订：E03 增「确定的写点必须归自身阶段」、F04 射程界定）。
> 被审对象：二审 r4 `FAIL/1`（R4-B01）→ 整改 r5（`artifacts/B04/m6-fix-r5.md`，`FIX: 1/1`）。
> 判决：`FINAL: PASS/0 | FAIL/0`（正文阻断条目 0 条）。

## §0 候选与改动边界

### 0.1 候选复算（开工／收工各一次，两次相等，与派单一致）

```text
FILES=355 BYTES=23570 MANIFEST=90417482a3cc758576ef97b935c32a19d41508c07836616fb4ef9f0b74730098
```

口径照派单：`src`＋`tests` 全文件升序，每行 `sha256[:16] + ' ' + size.padStart(8) + '  ' + 相对路径`，`\n` 连接后加尾 `\n` 取 sha256。

### 0.2 改动边界

```text
git status --porcelain --untracked-files=all
ROWS=1153  OUTPUT_SHA256=35927d0206629d32…

本轮窗口（2026-11-15 04:20 之后）src/tests 变动文件：
  04:57:48  tests/integration/crawl/failure-stage.test.js   7392 B
  04:58:44  src/server/crawl/engine.js                     13957 B
```

- 与整改单声明「功能改动 1 处 + 测试追增 1 文件」逐条对上；`src` 无越界文件；**候选文件数 355→355，新增文件 0**。
- 受保护账目 mtime 全部早于窗口：`artifacts/B04/fill.json` 11-14 17:34:32、`rule-table.md` 11-14 17:34:32、`m6-obligations.md` 11-14 19:12:21、`m6-sweep.md` 11-15 01:26:33、`ledger/SCHEDULE.md` 11-10 22:44:15。
- 归一化（去 CRLF）比对「把 r5 的包裹逆放」与现候选，engine.js 全文只有一处差异：

```text
@@ -52,5 +52,7 @@
-    const result = admission.admitSourceRecord(record, { now: clock() });
+    const result = await stage('save', () =>
+      admission.admitSourceRecord(record, { now: clock() })
+    );
LINES before=225 after=227
```

即整改单所称「唯一功能改动＝1 处包裹、+2 行」为真，未搬迁调用、未改 `executeRescanEntry` 隔离结构。

## §1 先判决：F01—F05

| 编号 | 判定 | 机检痕迹 |
|---|---|---|
| F01 功能完整 | **成立** | 261-10 的准入事务保存失败现落 `type='save'`／「写盘/保存失败」（我自跑：`ADMISSION_SAVE {"type":"save","label":"写盘/保存失败"}`）；六个确定 save 写点逐个注入全部落 `save`；负向无阶段错误仍 `null`／「未知」。见 E03、§3 |
| F02 模块化 | **成立** | 代码扩展名 `>20000 B` count=0（338 文件，最大 `src/server/main.js` 19946 B）；crawl 域测试脱 UI 跑通 `165/165`、`engine+scheduler 15/15`。见 E12、E14-c |
| F03 禁止补丁套补丁 | **成立** | 阶段标注 `engine.js:29`、失败落账 `scheduler.js:94/:106`、标签映射 `labels.js:210/:215` 各一处；本轮净增＝1 处包裹（+2 行），无新增文件、无旁路/覆写/兼容层。见 E14-a |
| F04 禁止给不存在的东西加判定 | **成立** | 模块级 AST：`SYMBOLS=557 ZERO_CONSUMER=0`；`FAILURE_TYPE_LABELS` 无 `export`（`labels.js:210`）；未恢复 `original` 死标签（`failureLabel('original')===未知`）。见 E14-b |
| F05 必须留下良好的修改空间 | **成立** | 同一事实权威定义各 1 处（类型→标签、故障链键、两种每页 20、统计口径全文）；一处小改动只碰 1 个产品文件 + 1 个测试文件。见 E14-d |

## §2 逐项：E01—E14

### E01 候选一致性 —— PASS

见 §0.1／§0.2。开工与收工两次复算字节与哈希相等且等于派单值；`git status` 全量 1153 行，本轮窗口内 `src`/`tests` 只有整改单声明的 2 个文件，差集为空。

### E02 SR-B01／seq 307：同一时刻最多展开一条 —— PASS

五条用例均在，断言原文可引用：

| 子项 | 位置 | 断言原文 |
|---|---|---|
| 307-02 | `tests/unit/web/task-state.test.js:208`（断言 `:209`） | `assert.equal(timelineKey(merged), open, '307-02/307-15：展开态随同一故障链身份承接，不随 id／行索引漂移');` |
| 307-07 | `:235`（断言 `:244`） | `assert.equal(eventAfterNewEvent(null, after), null, '307-07：此前未展开，恢复合并不得自动展开');` |
| 307-08 | `:247`（断言 `:258`） | `assert.equal(open, 'event:3', '307-08：无关链 B 合并不得改写链 A 的展开键');` |
| 307-09 | `:214`（断言 `:226`） | `assert.notEqual(keyA, keyB, '307-09：改前两条均 chain:c9 → 点一条会同时展开两条');` |
| 307-10 | `:276`（断言 `:288`） | `assert.equal(open, null, '307-10：再点当前合并条目收起，允许全部关闭');` |

我自跑：

```text
node D:/tmp/r3-b01-red.mjs
{"oldKeyClick3":[4,3],"newKeyClick3":[3],"newKeyClick4":[4]}
EXIT=0

node --test tests/unit/web/task-state.test.js
ℹ tests 21  ℹ pass 21  ℹ fail 0
```

旧键语义下同链两条同时展开（`[4,3]`），现键只展开所点一条（`[3]`）。组件侧 `TaskFailureTimeline.vue:114` 消费 `eventAfterNewEvent`，`timelineKey` 是唯一键权威（`task-state.js:142`）。

### E03 SR-B02／seq 261：词表互异 ＋ 确定写点归自身阶段 —— PASS

#### ① 词表（真实映射，非手工造串）

```text
node --input-type=module -e "…failureLabel 全表…"
crawl -> 抓取收录失败
cover -> 封面下载失败
save -> 写盘/保存失败
original -> 未知
(空) -> 未知
null -> 未知
originalIsUnknown=true
```

四个非未知 code 落四个互异标签（`new Set(labels).size===3` 另在 `failure-stage.test.js:98` 断言）。`original` 无标签、回落未知，符合「本批无原图下载路径，不设死标签」。

#### ② 确定写点逐点注入（R4-B01 判据）

清单＝`processRecord`（`engine.js:51—118`）与 `executeTask` 分类 `try`（`:127—150`）内的全部落库写点；每个写点单独注入后读回持久化 `detail.type`：

```text
node D:/tmp/r6-writepoints.mjs
admission       : result=fulfilled events=2 types=["save"] labels=["写盘/保存失败"]
submitCandidate : result=fulfilled events=2 types=["save"] labels=["写盘/保存失败"]
recordPageFact(P): result=fulfilled events=2 types=["save"] labels=["写盘/保存失败"]
appendTaskEvent : result=fulfilled events=2 types=["save"] labels=["写盘/保存失败"]
recordParticip. : result=fulfilled events=2 types=["save"] labels=["写盘/保存失败"]
updateTask(prog): result=fulfilled events=2 types=["save"] labels=["写盘/保存失败"]
unexpected      : result=fulfilled events=2 types=[null] labels=["未知"]
setRoundStatus  : result=fulfilled events=0 types=[] labels=[]
scheduler.complete: result=fulfilled events=0 types=[] labels=[]
afterTask/gates : result=fulfilled events=0 types=[] labels=[]
```

| 写点 | 位置 | 阶段 | 我的注入 | persistedType |
|---|---|---|---|---|
| 准入事务 `admitSourceRecord`（写 work／work_source／work_version） | `engine.js:54—56`（事务 `admission.js:110`，INSERT `:121`/`:162`） | save | 真 SQLite `TEMP TRIGGER deny_work … RAISE(FAIL)` | `save`／「写盘/保存失败」 |
| 候选登记 `gates.submitCandidate` | `engine.js:65—70` | save | 覆写抛错 | `save` |
| 页事实 `repository.recordPageFact` | `engine.js:78—84` | save | 覆写抛错（P 记录带 pages） | `save` |
| 逐对回执 `repository.appendTaskEvent(kind='pair')` | `engine.js:106—117` | save | 覆写抛错 | `save` |
| 参与登记 `repository.recordParticipation` | `engine.js:133—138` | save | 覆写抛错 | `save` |
| 进度游标 `repository.updateTask(progressJson)` | `engine.js:145`/`:148` | save | 覆写抛错 | `save` |
| 让位决策 `scheduler.atBoundary` 内部条件写 | `engine.js:146`（写点 `scheduler.js:73`） | 无（决策调用） | 覆写抛错 | `null`／「未知」 |

前六项为确定落库写点，全部落 `save`；第七项见观察项 O-r6-01。

#### ③ 三类阶段各落自身

```text
node artifacts/B04/evidence/m6-r3-E03-repro.mjs   （我自跑，见 §3）
crawl → crawl / 抓取收录失败
cover → cover / 封面下载失败
save  → save  / 写盘/保存失败
```

```text
node --test tests/integration/crawl/failure-stage.test.js
✔ 261-09/261-10 真实失败阶段分类：取数/封面/落库三类注入各落 crawl/cover/save，时间线三标签互不相同
✔ 261-09/261-10 分类只由代码位置/阶段决定：crawl 域源码无按 reason 字符串猜类型
✔ 261-10 / R4-B01 准入事务真实保存失败：TEMP TRIGGER 拒绝 work 插入仍落 save / 写盘保存失败，不丢类型
✔ 261-10 / R4-B01 负向：无阶段意外错误仍诚实落 null / 未知，不硬塞 save
ℹ tests 4  ℹ pass 4  ℹ fail 0
```

类型唯一链路：`stage()` 标 `failureStage`（`engine.js:29—37`）→ 分类 `catch` 交唯一写者 `scheduler.failRetryable`（`engine.js:157`）→ `detail.type`（`scheduler.js:106`）→ 投影 `task-view.js:90` → 唯一映射 `failureLabel`（`labels.js:215`）。`grep -rn "reason.*match\|RegExp(reason)" src/server/crawl` → 无命中（EXIT=1），分类不由原因字符串决定。

### E04 SR-B03：历史分页存在 —— PASS

唯一实现 `task-state.js:204—212`（`HISTORY_PAGE_SIZE=20`、`historyPageCount`、`historyPageRounds`、`historyPageAfterTaskSwitch`），调用方 `TaskHistory.vue:10/:68/:77/:124/:128/:138/:156`。我自跑纯函数探针：

```text
node D:/tmp/r3-b03-probe.mjs
{"historyRounds":45,"pageSize":20,"pageCount":3,"page1":20,"page3":5,"page3First":5}
```

SUP-07／12／15 用例是真翻页（`task-sup.spec.js:58/:90/:144`，用例名含「历史翻页/直达/返回往返10次」「页码切换…重复5次」「切页/切画师前后…」），不是只切任务：

```text
node node_modules/playwright/cli.js test tests/e2e/dashboard/task-sup.spec.js … --reporter=line
21 passed (13.1s)   EXIT=0
```

集成侧 `sup-07-paging-no-side-effect.test.js` 同批通过（见 E10 的 21/21）。

### E05 SR-B04／SUP-08：返回原页不跳顶 —— PASS

我以原组件 `goPage` 实跑：

```text
node D:/tmp/r3-b04-probe.cjs
{"enterUnvisitedPage2":260,"backToVisitedPage1":{"page":1,"scrollTop":180,"pending":260},"recorded":{"1":260,"2":180}}
```

未访问页进入时为 0（`pending=260` 为待应用位），返回已访问页恢复 180（该页离开时值）。e2e 断言 `results-artist-groups.spec.js:148/:156/:157`：`expect(leftAt,…).toBeGreaterThan(0)`、`expect(backAt,'SUP-08：返回不强制定位到顶部').not.toBe(0)`、`expect(backAt,'SUP-08：＝离开该页时的值').toBe(leftAt)`。

重启回第 1 页仍成立：`results-restart.spec.js:8` 用例名即「翻到第 3 页后重启回第 1 页，页码不落 ui_pref」，本轮该 spec 3 例全过（含在 21 passed 内）。

### E06 SR-B05：E 表 88 行分类 —— PASS

```text
rows=88  dist={"已实现":34,"待依赖 @B05/B06":50,"未实现":4}
dependent=50  withBatch=50  withDepPoint=50
四行: 199:未实现 622:未实现 625:未实现 1033:未实现
```

- 50 条依赖全部写了 `@Bxx` 且各有一句「依赖点＝」，满足 E06 口径（只写批次而无依赖点才记观察项）。
- 四行改判有实际依据：199 `validDetail` 全仓零命中；622 GM-145 适度失败状态无点名证据；625 web 无全量重扫发起入口；1033 编排单测不代替本体与装配。
- 旧快照对照（我自跑）：

```text
node D:/tmp/m6-r2b-b05-check.mjs D:/tmp/m6-sweep-before-r1.md
其余 84 行分类不动：改动 0 行（应为 0）
SR-B05-CHECK: FAIL   EXIT=1

node D:/tmp/m6-r2b-b05-check.mjs artifacts/B04/m6-sweep.md
其余 84 行分类不动：改动 0 行（应为 0）
SR-B05-CHECK: PASS   EXIT=0
```

即「其余 84 行分类未动」成立；文本层面 r3 对 50 条依赖点补过文，不等于分类改动（二审 r4 已按此口径记）。

### E07 SR-B06／seq 243：汇总三要素 —— PASS

`results.js:86—104` 派生真实 `scope`（batchId／roundId／taskScopes）、`caliber`（`:14` 全文）、`sources`；`:145—147` 输出；空批次返回未知而非 0。断言与实跑：

```text
node --test --test-name-pattern="243-05" tests/integration/crawl/results-routes.test.js
✔ 243-05 汇总注明任务范围/统计口径/来源（真实两来源）：scope/sources/caliber 均为真实值
ℹ tests 1  ℹ pass 1  ℹ fail 0

node node_modules/playwright/cli.js test tests/e2e/dashboard/results-kpi.spec.js -g "243" --reporter=line
1 passed (3.6s)   EXIT=0
```

`results-routes.test.js:219—232` 断真实批次／轮次／`taskScopes===2`／`sources deepEqual ['Y','P']`；e2e `results-kpi.spec.js:242` 用例名即「真实两来源显示三项、空数据显示未知而非 0 冒充」。字面「范围／口径／来源」与「任务范围／统计口径／来源」的用词差异按清单 §5 记观察项（不阻断）。

### E08 B04-R1…R6 —— PASS

| 项 | 用例全名与位置 | 断言原文 |
|---|---|---|
| R1 | `tests/e2e/dashboard/dashboard-shell.spec.js:205` `B04-R1 S04-A 独立抓取仪表盘入口可达、集中呈现可核信息（与 seq 1092 同一断言）` | `await expect(page.getByTestId('dashboard-toggle')).toBeVisible();` |
| R2 | `tests/integration/crawl/b04-r2-seq90-gate.test.js:17` `B04-R2/B04-R3/B04-R6 启动查新新发现作品与补扫作品先过 GM-324/325 门控再入流；未过门槛样本不提前入流` | `assert.ok(releasedDuringScan.every((n) => n === 0), 'B04-R2：扫描/检索期间仅存候选，不提前成卡');` |
| R3 | 同上，`:40/:41` | `assert.equal(crawl.gates.releaseSet(backfillRound.id).length, 0, 'B04-R3：补扫未过门槛样本不提前入流');` |
| R4 | `tests/integration/crawl/pool-coexistence.test.js:17` `B04-R4 抓取轮次后台任务经池以 background tier 共存；被压留置不丢失` | `assert.equal(granted.port, port, 'B04-R4：被压后台任务在空档继续，未丢失');` |
| R5 | `dashboard-shell.spec.js:224` `B04-R5 浏览器刷新不产生新轮（与 seq 614/1100 同一判定、单一实现）` | `assert.deepEqual(after, before, 'B04-R5：刷新前后任务列表不变（无新增查新任务/新轮）');`／`:238` `assert.deepEqual(rec.writes, [], 'B04-R5：刷新调用链零写请求（不触达轮次创建）');` |
| R6 | 与 R2／R3 同一完整命名用例，`:58` 互认 | 同 R2/R3 门控证据，不另造测试、不双计 |

```text
node --test --test-name-pattern="B04-R" tests/integration/crawl/b04-r2-seq90-gate.test.js tests/integration/crawl/pool-coexistence.test.js
ℹ tests 2  ℹ pass 2  ℹ fail 0

node node_modules/playwright/cli.js test tests/e2e/dashboard/dashboard-shell.spec.js -g "B04-R" --reporter=line
2 passed (4.1s)   EXIT=0
```

### E09 5 seq 登记（253/256/257/265/266） —— PASS

```text
OPEN_DEFERRED=5（open-deferred.md:1/:4/:41/:45/:51）
全文「已达标／PASS／RESOLVED」命中=0
m6-closeout.md  §5 门控顺序（seq 256）:102
                §6 交付物负向清单（seq 257）:119
                §7 阶段确认登记（seq 265）:139
                §8 分页方向登记（seq 266）:165
```

253 保持 `OPEN_DEFERRED`，文件自述「不把该区域判为任何完成态或终结态」；其余四条各有独立章节与断言。

### E10 SUP 十项 —— PASS

```text
node node_modules/playwright/cli.js test tests/e2e/dashboard/task-sup.spec.js tests/e2e/dashboard/results-paging.spec.js tests/e2e/dashboard/results-restart.spec.js tests/e2e/dashboard/results-artist-groups.spec.js --reporter=line
21 passed (13.1s)   EXIT=0

node --test tests/integration/crawl/task-routes.test.js tests/integration/crawl/results-routes.test.js tests/integration/crawl/sup-07-paging-no-side-effect.test.js
ℹ tests 21  ℹ pass 21  ℹ fail 0
```

用例落点：SUP-03 `task-sup.spec.js:30`、SUP-04 `results-paging.spec.js:19`、SUP-05 `scheduler.test.js:6/:30/:49`、SUP-07 `task-sup.spec.js:58`、SUP-08 `results-artist-groups.spec.js:138`、SUP-09 `results-restart.spec.js:8`、SUP-10 `results-paging.spec.js:36`、SUP-12 `:90`、SUP-14 `:124`、SUP-15 `:144`。十项各有「翻页/切换前后四组不变」类断言，未以「已登记」充证据。

### E11 E 表 88 行全覆盖 —— PASS

```text
G_ITEMS=790  NONG_ITEMS=62  UNION_ITEMS=852  UNION_SEQ=88
SWEEP 数据行=88（另 5 条为同一行的物理折行，非数据行）  UNIQ_SEQ=88
MISSING=0  EXTRA=0  BAD_STATUS=0
```

终态只有 `已实现`／`待依赖 @B05/B06`／`未实现` 三值，无空值（折行 5 条按 `<6` 单元格剔除后）。

### E12 单文件 ≤20 KB —— PASS

```text
CODE_FILES=338  GT20000=0  MAX=src/server/main.js 19946B
```

`src/server/pinyin-table.json`（266981 B）不在 12 种代码扩展名内，不计代码超限；`.git/hooks/pre-commit` `LIMIT=20000` 口径与之一致。

### E13 gate 四段 —— PASS

| 段 | 我的输出 | EXIT |
|---|---|---|
| `node --test` | 第 2 次 `885 tests / 884 pass / 0 fail / 1 skipped`；第 3 次同值 | 0 |
| 四校验器 | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B04`／`PASS ZERO-READER keys=823` | 0 |
| `npm run build` | `✓ 580 modules transformed` / `✓ built in 20.88s` | 0 |
| 全量 e2e | `232 passed (1.5m)` | 0 |

第 1 次全量 `node --test` 出现 1 fail（`tests/integration/platform/sessions.test.js:112`，`actual 'verifying' / expected 'awaiting'`）。该文件 mtime 11-09 09:46（本轮未改、与 crawl 改动无调用关系），隔离连跑 5 次全过（`7/7/0`×5），第 2、3 次全量 0 fail —— 按 C8 定性为全量并发偶发，记观察项 O-r6-02，不判产品缺陷。

### E14 结构三项自证 —— PASS

**a 单一权威**：阶段标注 `engine.js:29—37`；失败交付点 `engine.js:157`；`type` 写入 `scheduler.js:94/:106`；类型→标签 `labels.js:210/:215`；entry 结清 `engine.js:218—222`（只结队列态、不重复落账）；故障链键 `task-state.js:142`；历史分页 `task-state.js:204—212`；汇总派生 `results.js:86—104`。本轮未新增旁路。

**b 模块级 AST 零消费者导出**：

```text
node D:/tmp/r6-ast-exports.cjs
SRC_MODULES=151  FILES_WITH_EXPORTS=169  SYMBOLS=557  ZERO_CONSUMER=0
```

（首版扫描对 `import * as ownership` 命名空间消费不识别，误报 4 条；补命名空间解析后为 0，四条调用点 `attribution/confirm.js:32/:43`、`review.js:75/:201`。）`FAILURE_TYPE_LABELS` 无 `export`（`labels.js:210`），外部只经 `failureLabel` 读取。无不可达分支恢复（`original` 仍不设）。

**c 领域脱 UI**：

```text
node --test "tests/unit/crawl/*.test.js" "tests/integration/crawl/*.test.js"
ℹ tests 165  ℹ pass 165  ℹ fail 0
node --test tests/unit/crawl/engine.test.js tests/unit/crawl/scheduler.test.js
ℹ tests 15  ℹ pass 15  ℹ fail 0
```

**d 同一事实出现次数**：

| 事实 | 代码定义次数 | 位置 |
|---|---:|---|
| 类型→标签映射 | 1 | `labels.js:210—216` |
| 「抓取收录失败」 | 1 | `labels.js:211` |
| 「封面下载失败」 | 1 | `labels.js:190` |
| 「写盘/保存失败」 | 1 | `labels.js:213` |
| `stage()` 阶段标注机制 | 1 | `engine.js:29—37` |
| `failRetryable` 失败落账 | 1 | `scheduler.js:94` |
| `timelineKey` | 1 | `task-state.js:142` |
| 历史每页 20 轮 | 1 | `task-state.js:204` |
| 成果每页 20 画师 | 1 | `results.js:10` |
| 完整统计口径文字 | 1 | `results.js:14` |

`engine.js:98/:100` 的「抓取收录失败／封面下载失败」是注释引述，不是第二份实现。

## §3 红→绿逐条复跑：R4-B01

**改前（我受控逆放 r5 的唯一包裹）**

```text
cd d:/tmp/r6-before   # src+tests 全量副本，engine.js 仅把 admission 调用还原为裸调用
                      # 该副本由 python 文本写入，行尾转为 CRLF（224 行）；归一化 diff 已确认
                      # 与现候选的唯一语义差异就是 §0.2 那一处包裹，不影响执行结果
node D:/tmp/r6-before-repro.mjs
ADMISSION_SAVE {"result":"fulfilled","events":[{"reason":"work_write_rejected","type":null,"label":"未知"},{"reason":"work_write_rejected","type":null,"label":"未知"}],"running":0,…}
UNEXPECTED_NULL {"result":"fulfilled","events":[{"reason":"unexpected_at_boundary","type":null,"label":"未知"},…],"running":0,…}
EXIT=0
```

```text
node --test tests/integration/crawl/failure-stage.test.js
✔ 261-09/261-10 真实失败阶段分类…
✔ 261-09/261-10 分类只由代码位置/阶段决定…
✖ 261-10 / R4-B01 准入事务真实保存失败…（22.96ms）
✔ 261-10 / R4-B01 负向…
ℹ tests 4  ℹ pass 3  ℹ fail 1
AssertionError [ERR_ASSERTION]: 261-10：准入事务内本地数据写盘/保存失败按真实类型 save 落库，不得落成 type:null
```

**改后（现候选）**

```text
cd "d:/program files/tools/codeg-YDP"
node D:/tmp/r6-r4b01-repro.mjs
ADMISSION_SAVE {"result":"fulfilled","events":[{"reason":"work_write_rejected","type":"save","label":"写盘/保存失败"},{"reason":"work_write_rejected","type":"save","label":"写盘/保存失败"}],"running":0,"tasks":[{"artist_id":1,"status":"failed_retryable","fail_count":1},…]}
UNEXPECTED_NULL {"result":"fulfilled","events":[{"reason":"unexpected_at_boundary","type":null,"label":"未知"},…],"running":0,…}
EXIT=0
```

```text
node --test tests/integration/crawl/failure-stage.test.js
✔ ×4
ℹ tests 4  ℹ pass 4  ℹ fail 0
EXIT=0
```

红→绿：正向 `null → 'save'`、标签「未知 → 写盘/保存失败」、用例 `fail 1 → pass 4`；负向两态均 `null`／「未知」不变（证明未无差别包裹）；`running=0` 两态不变（entry 隔离未回退）。

**不回退三项复核**：① entry 级隔离 `rescan-queue.test.js` 632 两例 `2/2`（含「相似度取数真 fetch 失败…双到／2 条 crawl 失败事件／无 running」）；② `crawl`/`cover`/`save` 分类 `failure-stage.test.js:83` 全绿、三标签互异；③ 删 `original` 决定未回退：`failureLabel('original')===TASK_UNKNOWN` 在 `failure-stage.test.js:100`、`task-notes.spec.js:67/:68` 仍断言。

## §4 观察项（不阻断）

- **O-r6-01 让位写点落「未知」**：`engine.js:146` 调用的 `scheduler.atBoundary` 内部有两次条件写（`scheduler.js:17` `updateTask(tier)`、`:73` `updateTask(status:'yielding')`）。我用真 SQLite 触发器只拦 yielding 状态写，得到 `YIELD_WRITE_FAIL {"result":"fulfilled","events":[{"reason":"yield_write_rejected","type":null,"label":"未知"}]}`。判定：该调用是**调度决策**（读为主＋条件写），归因不唯一（读失败与写失败同路），按 E03(2)「只有该写点无法预判归属的意外错误才允许 null」保留 `null` 成立，故不阻断；若口径读作「任何会写库的调用都必须 save」，此处需在 scheduler 内单独包写点（engine 层无法只包写不包读）。已留证供主控／二审裁量。
- **O-r6-02 全量偶发（非本轮改动引入）**：`tests/integration/platform/sessions.test.js:112` 首次全量 `actual 'verifying' / expected 'awaiting'`；文件 mtime 11-09，与 crawl 域无调用关系；隔离 5/5 通过、后两次全量 0 fail。定性：全量并发下的用例间时序干扰，非产品缺陷；根因（共享 fake P 状态与并发请求次序）未定位。
- **O-r6-03 E 表 261 行记账口径**：`m6-sweep.md:50` 现状列写「未实现（depends=@M4）」、建议终态列写「已实现」，判定依据仍指 `task-notes.spec.js:25`（六词标签用例），未引本轮新增的 `failure-stage.test.js:116/:132`；261-10「原图下载」子项按 `m6-fix-r3.md` 记未实现。属记账表述，建议第二段勾选时统一（二审 r4 观察 3 已提）。
- **O-r6-04 注释复述阶段映射**：`engine.js:20—28` 顶部注释枚举 `crawl/cover/save` 三阶段可达写入方，与 `stage()` 调用点同事实。属文档性说明，不构成第二实现；若后续增删阶段需同步改注释。
- **O-r6-05 提交内用例覆盖分布**：已提交用例覆盖 `admission`（`:116`）与 `pair` 回执（`:83`）两个 save 写点；`submitCandidate`／`recordPageFact`／`recordParticipation`／`updateTask(progress)` 四点由我的探针覆盖（见 E03②），仓内无各自专属用例。规则义务有可运行证据，不阻断；若要求每写点一条用例，需另派。
- **O-r6-06 体积口径**：`GT20000=0` 仅对 12 种代码扩展名成立；`pinyin-table.json` 266981 B 为静态查找表。与 pre-commit 钩子口径一致。

## §5 结论

二审 r4 唯一阻断 R4-B01 已关闭，且可复算：改前 `type:null`／「未知」→ 改后 `type:'save'`／「写盘/保存失败」，负向仍诚实落未知，entry 隔离与三类分类、删 `original` 三项均未回退。E01—E14 逐条通过，F01—F05 五项同时成立；观察项 6 条不阻断。

FINAL: PASS/0 | FAIL/0
