# B04 M6 施工一审 r4（整改 r3 ＋ r3b 后复核，续同一审核会话）

> 判据 = 项目最高要求五项（功能完整／模块化／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间），审核 PASS 需五项同时成立。
> 判据来源：`D:/tmp/b04-m6-checklist.md`（与二审逐字共用），逐条判 F01—F05、E01—E14，未抽验。
> 被审对象：整改 r3（`artifacts/B04/m6-fix-r3.md`，`FIX: 3/3`）＋整改 r3b（`artifacts/B04/m6-fix-r3b.md`，`FIX: 1/1`），关闭二审 r2 的 `FAIL/3`（E03／E06／E14-b）与 274 确定性一条。
> 本报告只读产物；未改 `src/`、`tests/`、`fill.json`、`rule-table.md`、`ledger/**`、`AGENTS.md`、`HANDOFF.md`、`PLAYBOOK.md`。

---

## 0. 候选与范围（先复算再判内容）

开工与收工各算一次，逐字节一致：

```
FILES=355 BYTES=23570 MANIFEST=b75056ba6484781e2135eace05367f00b9bfb39a3bb328787a1168430c2ad928
```

与派单给定 `FILES=355 MANIFEST=b75056ba6484781e…30c2ad928` 一致；相对上一轮 `FILES=354` 恰增 1 个文件。

本轮窗口（2026-11-15 00:30 之后）`src`/`tests` 变更仅 6 个文件，与两张整改单声明的改法逐一对上：

```
2026-11-15 01:16  src/server/crawl/engine.js
2026-11-15 01:20  tests/integration/crawl/failure-stage.test.js   （新增）
2026-11-15 01:37  src/server/crawl/scheduler.js
2026-11-15 01:37  tests/e2e/dashboard/task-notes.spec.js
2026-11-15 01:38  src/web/dashboard/labels.js
2026-11-15 02:04  tests/e2e/dashboard/dashboard-shell.spec.js
```

- r3 声明：A `engine.js` 增 `stage()`／`labels.js` 删 `original`／`scheduler.js` 注释；B `labels.js` 去 export；C `m6-sweep.md` 50 行补依赖点；新增 `failure-stage.test.js`。→ 与上表一致。
- r3b 声明：只改 `dashboard-shell.spec.js` 的 274 用例前置等待，未动 `src/**`。→ 上表 02:04 唯一命中，`src` 无对应变更。
- 受保护账目未动：`fill.json`／`rule-table.md` mtime 17:34，`ledger/SCHEDULE.md` 22:44，`AGENTS.md` 22:44，均早于本轮窗口。`HANDOFF.md` 01:52 的变动内容为「主控发现 274／已派 r3b」（`HANDOFF.md:19—21`），属主控操作记录，不计入整改面。
- 新增文件数 1（`failure-stage.test.js`），与 `FILES 354→355` 相符。

---

## 1. 先判决：F01—F05

| 编号 | 表态 | 机检痕迹（一句话） |
|---|---|---|
| F01 功能完整 | **成立** | E02—E11 每项均有 `file:line` ＋我自跑输出：307 五条断言 21/21、261 三类真实阶段 repro 三色、SUP-07/12/15 真翻页 21 passed、243-05 集成 1/1＋e2e 1/1、B04-R node 2/2＋浏览器 2/2 |
| F02 模块化 | **成立** | 代码扩展名 `>20000 B` `GT20000=0`（338 文件，最大 `main.js` 19946 B）；领域测试脱 UI `node --test "tests/unit/crawl/*.test.js" "tests/integration/crawl/*.test.js"` → `tests 162 / pass 162 / fail 0` |
| F03 禁止补丁套补丁 | **成立** | 三条规则各一处权威：失败类型 `engine.js:27` 的 `stage()` ＋ `scheduler.js:94/106` 唯一写者；分页 `task-state.js:204—212`；汇总 `results.js:100—104/146—147`。r3 删的是 `executeRescanEntry` 的 catch-all 旁路（现 `engine.js:200—202` 按真实状态结算），非新增覆写层；新增文件 1 个（测试） |
| F04 禁止给不存在的东西加判定 | **成立** | `FAILURE_TYPE_LABELS` 已去 export（`labels.js:210` `const`）；模块级扫描 `SYMBOLS=427 NO_CONSUMER=0`；`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=823`；`original` 标签与分支已删，仅留负向断言证明「未实现」 |
| F05 必须留下良好的修改空间 | **成立** | 同一事实出现次数：`封面下载失败` 1（`labels.js:190`）、`抓取收录失败` 1、`写盘/保存失败` 1、`timelineKey` 定义 1（`task-state.js:142`）、`HISTORY_PAGE_SIZE` 定义 1（`:204`）、成果每页 20 定义 1（`results.js:10`）、统计口径文字 1（`results.js:14`）、范围/口径/来源标签 1 对象（`labels.js:367`）。改一个标签只动 `labels.js` 一行 |

---

## 2. 逐项：E01—E14

### E01 候选一致性 — PASS（含一条范围观察项）

- 复算两次一致（见 §0）。
- `git --no-optional-locks -c core.quotepath=false status --porcelain=v1 --untracked-files=all` → `STATUS_ROWS=1126`（HEAD 仍是 M1 提交，累计工作区状态，不能直接当作本轮增量）。
- 本轮增量改用 mtime 定性：窗口内 `src`/`tests` 仅 6 个文件（§0），全部在两张整改单的允许范围内；`src` 零越界；无「顺手改」的第三个产品文件。
- 观察项 O-r4-06：`git status` 无法证明净增行数，整改单也未声明；按 F03 只核「新增文件数 1 ＋ 改动文件 6」与改法一致。

### E02 SR-B01 / seq 307：同一时刻最多展开一条 — PASS

- 权威实现：`task-state.js:142`（`timelineKey`：仅 `merged===true && chainId!=null` 用链键）、`:158`（`eventAfterNewEvent` 承接迁移）、`TaskFailureTimeline.vue:114`（只调用，不复制判定）。
- 五条义务断言原文（`tests/unit/web/task-state.test.js`）：
  - 307-02 `:209` `assert.equal(timelineKey(merged), open, '307-02/307-15：展开态随同一故障链身份承接，不随 id／行索引漂移');`
  - 307-07 `:244` `assert.equal(eventAfterNewEvent(null, after), null, '307-07：此前未展开，恢复合并不得自动展开');`
  - 307-08 `:258` `assert.equal(open, 'event:3', '307-08：无关链 B 合并不得改写链 A 的展开键');`
  - 307-09 `:226` `assert.notEqual(keyA, keyB, '307-09：改前两条均 chain:c9 → 点一条会同时展开两条');`
  - 307-10 `:288` `assert.equal(open, null, '307-10：再点当前合并条目收起，允许全部关闭');`
- 我自跑（同 `chainId=c9` 两条 failure，依次点开）：

```
node D:/tmp/r3-b01-red.mjs
{"oldKeyClick3":[4,3],"newKeyClick3":[3],"newKeyClick4":[4]}

node --test tests/unit/web/task-state.test.js
tests 21 / pass 21 / fail 0
```

展开集合：旧键点一条 → 2 条；现行 → 1 条，点另一条 → 1 条。

### E03 SR-B02 / seq 261：错误词表互异不串位 — PASS（二审阻断 1 已关闭）

- 类型由**代码位置/阶段**产生，不由 reason 字符串：`engine.js:27—35` `stage(failureStage, fn)` 在调用点打 `err.failureStage`；唯一落库点 `engine.js:145—147`；唯一写者 `scheduler.js:94/106`；投影 `task-view.js:90`；唯一映射 `labels.js:215—217`。
- 三类真实阶段写入方（可达 `file:line`）：

| 标签 | type | 生产写入方 |
|---|---|---|
| 抓取收录失败 | `crawl` | `engine.js:131` `stage('crawl', () => fetchRecordsFor(...))` |
| 封面下载失败 | `cover` | `engine.js:90` `stage('cover', () => pairs.cover(ref))` |
| 写盘/保存失败 | `save` | `engine.js:96`（逐对回执）、`:59`（候选登记）、`:72`（页事实）、`:123`（参与记录）、`:135/:138`（进度写） |
| ~~原图下载失败~~ | `original` | **无** —— 已删除；`labels.js:210—214` 无该键，`failureLabel('original')` → 未知（`labels.js:216`） |

- 我自跑红→绿（同一注入脚本，三阶段抛同一条消息 `injected_failure`，类型仍各落各位 → 证明不是按 reason 猜）：

```
node artifacts/B04/evidence/m6-r3-E03-repro.mjs        # 现行
{"injectedStage":"crawl","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}
{"injectedStage":"cover","persistedType":"cover","timelineLabel":"封面下载失败","failureEvents":1}
{"injectedStage":"save","persistedType":"save","timelineLabel":"写盘/保存失败","failureEvents":1}
```

- 改前（受控重建旧语义：`stage()` 调用全部拆掉、`executeTask` catch 一律 `failRetryable(..., 'crawl')`，跑同一脚本）：

```
{"injectedStage":"crawl","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}
{"injectedStage":"cover","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}
{"injectedStage":"save","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}
```

- 新用例在旧语义下确为红（不是空转断言）：

```
（旧语义副本）node --test tests/integration/crawl/failure-stage.test.js
✖ 261-09/261-10 真实失败阶段分类…
  AssertionError: 261-09/10：真实失败阶段各落自身类型（不全落 crawl）
    actual: [ 'crawl', 'crawl', 'crawl' ]
  expected: [ 'crawl', 'cover', 'save' ]
tests 2 / pass 1 / fail 1
```

- 现行：

```
node --test tests/integration/crawl/failure-stage.test.js
✔ 261-09/261-10 真实失败阶段分类：取数/封面/落库三类注入各落 crawl/cover/save，时间线三标签互不相同
✔ 261-09/261-10 分类只由代码位置/阶段决定：crawl 域源码无按 reason 字符串猜类型
tests 2 / pass 2 / fail 0
```

- 映射全表（真实 code，非造串）：

```
crawl -> 抓取收录失败
cover -> 封面下载失败
save -> 写盘/保存失败
original -> 未知
rateLimited -> 未知
(空) -> 未知
UNIQUE_NON_UNKNOWN=3 TOTAL_NON_UNKNOWN=3
```

- 禁猜类型的机检：`grep -rn "reason.*match\|RegExp(reason)" src/server/crawl` → 空（exit 1）；全仓同类命中 5 处均在 `library/routes.js:79`、`platform/accounts/login.js:44/68/71/195`，与抓取失败类型无关。
- 删 `original` 未削弱既有断言：`task-notes.spec.js:28`（261 六词）、`:43`（264 四提示）逐字保留；`:67—68` **新增**两条负向断言 `failureLabel('original')===TASK_UNKNOWN` / `!==封面下载失败`；`task-page.spec.js:88` 的 208/216「不含原图文件下载结果」仍在。

### E04 SR-B03：历史分页是否存在 — PASS（存在）

- 实现：`task-state.js:204`（`HISTORY_PAGE_SIZE=20`）、`:205`（页数）、`:208`（切片）、`:211`（切任务回第 1 页）；消费 `TaskHistory.vue:10`（`v-for="r in pageRounds"`）、`:68`（`task-history-pager`，`v-if="pageCount > 1"`）、`:156`（`goPage(p)`）。
- 我自跑真库 45 轮：

```
node D:/tmp/r3-b03-probe.mjs
{"historyRounds":45,"historyKeys":["confirmedEmpty","rounds"],"pageSize":20,"pageCount":3,"page1":20,"page3":5,"page3First":5}
```

- SUP-07/12/15 是**真翻页**（不是只切任务），断言可引用：
  - SUP-07 `task-sup.spec.js:58`：`:69` 点 `task-history-page-3` → `toHaveCount(5)`；`:71` 点 `page-1` → `toHaveCount(20)`；`:83` `expect(rec.writes).toEqual([])`。
  - SUP-12 `:90`：`:98` 点 3→2→1 页，`:100` `toHaveCount(5)`、`:103` `toHaveCount(20)`。
  - SUP-15 `:144`：`:153` 点第 3 页 `toHaveCount(5)`、`:155` 回第 1 页 `toHaveCount(20)`。
- 我自跑：`task-sup.spec.js`＋`results-paging`＋`results-restart`＋`results-artist-groups` → `21 passed (9.8s)`；集成 `sup-07-paging-no-side-effect.test.js` 在内 `21 passed`。
- 改前无分页：`git show HEAD:src/web/dashboard/task-state.js | grep -c HISTORY_PAGE_SIZE` → `0`（HEAD 无分页实现，也无 `task-sup.spec.js`）。

### E05 SR-B04 / SUP-08：返回原画师分页不跳顶 — PASS

- 实现：`ResultsPage.vue:154`（`pageScrollTop` 会话内记录）、`:351—357`（离开页存位置、已访问页取回原值、未访问页 0）、`:236—245`（`$nextTick` 数据重渲染后应用）。
- e2e 断言（`results-artist-groups.spec.js:148/156/157`）：`expect(leftAt, 'SUP-08：离开前滚动位置须非 0…').toBeGreaterThan(0)`；`expect(backAt, 'SUP-08：返回不强制定位到顶部').not.toBe(0)`；`expect(backAt, 'SUP-08：＝离开该页时的值').toBe(leftAt)`。
- 我自跑（提取真实 `goPage` 执行）：

```
node D:/tmp/r3-b04-probe.cjs
{"enterUnvisitedPage2":260,"backToVisitedPage1":{"page":1,"scrollTop":180,"pending":260},"recorded":{"1":260,"2":180}}
```

- 改前（受控重建：`goPage` 去掉保存/恢复）：

```
{"enterUnvisitedPage2":260,"backToVisitedPage1":{"page":1,"scrollTop":180,"pending":null},"recorded":{}}
```

即旧实现无页间记忆（`pending=null`、记录表空），重渲染后回落 0。
- 无跨重启记忆：`results-restart.spec.js:8` 仍断 `data-page='1'` 与 `pref.status()===404`，我自跑 21 passed 含此条。

### E06 SR-B05：E 表 88 行分类 — PASS（二审阻断 2 已关闭）

- 我逐行解析（`artifacts/B04/m6-sweep.md`）：

```
rows=88 dist={"已实现":34,"待依赖 @B05/B06":50,"未实现":4}
dependent=50 withDepPoint=50 missing=[]
四行: 199:未实现 622:未实现 625:未实现 1033:未实现
```

- 与改前快照 `D:/tmp/m6-sweep-before-r1.md` 逐行比：

```
BEFORE_ROWS=88 AFTER_ROWS=88 CHANGED=4
  199: 待依赖 @B05/B06 -> 未实现
  622: 待依赖 @B05/B06 -> 未实现
  625: 待依赖 @B05/B06 -> 未实现
  1033: 待依赖 @B05/B06 -> 未实现
COLS_1_5_DIFF=8   （仅上述 4 行的「缺口」列与「终态」列）
APPEND_ONLY=50 REWRITTEN=0   （50 个待依赖行只追加「；依赖点＝…」，原判据文本一字未改）
```

- 四行改判有实际依据（抽查文本）：199「无本轮联网取得有效详情事实载体」；622「GM-145 两项义务无点名用例，TSP 失败状态 UI 未交付」；625「GM-219 右键入口与确认 UI 未交付」；1033「准入编排／配对本体／复用三段分判，本体未交付」。四行均写「不写笼统 @B05/B06 充抵」。
- 依赖点内容示例（非只写批次）：135「组合根接线后 counters.js 产出真实指标」；635「@B06 seq 747/748/749 ＋ createGates 生产调用方」；1067「@B05 seq 674 ＋ engine.afterTask 发布触发」。
- 我自跑施工方的 B05 检查脚本：

```
node D:/tmp/m6-r2b-b05-check.mjs D:/tmp/m6-sweep-before-r1.md
逐行表终态分布: 已实现34 / 待依赖54 / 未实现0
SR-B05-CHECK: FAIL   EXIT=1

node D:/tmp/m6-r2b-b05-check.mjs artifacts/B04/m6-sweep.md
逐行表终态分布: 已实现34 / 待依赖50 / 未实现4
其余 84 行分类不动：改动 0 行（应为 0）
SR-B05-CHECK: PASS   EXIT=0
```

- 观察项 O-r4-03：261 行引 `task-notes.spec.js:25`，实际用例在 `:28`（行号漂移，判据文本不变）。

### E07 SR-B06 / seq 243：汇总三要素 — PASS（按清单「语义在场」口径）

- 服务端取自真实数据：`results.js:87` 读参与记录、`:100—104` 由真实批次/轮次/参与数派生 `scope`、`:146—147` 输出 `caliber`／`sources`、`:81` 空批次 `scope:null, caliber:null, sources:[]`。
- UI 呈现：`BatchKpiCards.vue:67—78` 拼 `范围：… · 口径：… · 来源：…`；未知态取 `RESULTS_META`（`labels.js:367—380`）。
- 我自跑：

```
node --test --test-name-pattern="243-05" tests/integration/crawl/results-routes.test.js
✔ 243-05 汇总注明任务范围/统计口径/来源（真实两来源）：scope/sources/caliber 均为真实值
tests 1 / pass 1 / fail 0

（playwright）results-kpi.spec.js -g "243"
[1/1] 243-05 汇总注明任务范围/统计口径/来源：真实两来源显示三项、空数据显示未知而非 0 冒充
1 passed (2.7s)
```

- 断言原文：`results-routes.test.js:219—224`（`scope.batchId`、`scope.roundId`、`scope.taskScopes===2`、`sources deepEqual ['Y','P']`）；`results-kpi.spec.js:250—252`（`toContain('范围'/'口径'/'来源')`）＋空数据未知断言。
- 三要素各自有真实值、空数据显示未知而非 0；标签用词为「范围/口径/来源」，按清单 E07 记观察项、不阻断（主控裁定 `m6-review-r3-e07-ruling.md` 同口径）。

### E08 B04-R1…R6 六条用例 — PASS

| 项 | 用例全名（file:line） | 断言原文（逐字） |
|---|---|---|
| R1 | `dashboard-shell.spec.js:205` `B04-R1 S04-A 独立抓取仪表盘入口可达、集中呈现可核信息（与 seq 1092 同一断言）` | `await expect(page.getByTestId('dashboard-toggle')).toBeVisible();`；`expect(labels.map((s) => s.trim())).toEqual(['端口监控', '抓取任务', '抓取成果', '运行状态']);` |
| R2 | `b04-r2-seq90-gate.test.js:17` `B04-R2/B04-R3/B04-R6 …` | `assert.ok(releasedDuringScan.every((n) => n === 0), 'B04-R2：扫描/检索期间仅存候选，不提前成卡');` |
| R3 | 同用例 `:40` | `assert.equal(crawl.gates.releaseSet(backfillRound.id).length, 0, 'B04-R3：补扫未过门槛样本不提前入流');` |
| R4 | `pool-coexistence.test.js:17` `B04-R4 …` | `assert.equal(settled, false, 'B04-R4：被压后台任务留队列（wait 未兑现）');`；`assert.equal(granted.port, port, 'B04-R4：被压后台任务在空档继续，未丢失');` |
| R5 | `dashboard-shell.spec.js:224` `B04-R5 浏览器刷新不产生新轮（与 seq 614/1100 同一判定、单一实现）` | `assert.deepEqual(after, before, 'B04-R5：刷新前后任务列表不变…');`；`assert.deepEqual(rec.writes, [], 'B04-R5：刷新调用链零写请求…');` |
| R6 | 与 R2/R3 同一完整命名用例 `:58` 登记互认 | 同一门控断言，不另计测试数 |

我自跑：

```
node --test --test-name-pattern="B04-R" tests/integration/crawl/b04-r2-seq90-gate.test.js tests/integration/crawl/pool-coexistence.test.js
✔ B04-R2/B04-R3/B04-R6 … (25.6ms)
✔ B04-R4 … (4.3ms)
tests 2 / pass 2 / fail 0

（playwright）dashboard-shell.spec.js -g "B04-R"
[1/2] …:205 B04-R1 …   [2/2] …:224 B04-R5 …
2 passed (3.2s)
```

### E09 5 seq 登记（253/256/257/265/266）— PASS

- 253 保持开放：`evidence/open-deferred.md` `OPEN_DEFERRED` 命中 5 处；`已达标|PASS|RESOLVED` 命中 **0**；三项复检条件在 `:41—43`；`:45` 明写「复检前该区域保持 OPEN_DEFERRED」。
- 另四条落点：`evidence/m6-closeout.md:102`（256 三阶段门控）、`:119`（257 交付物负向清单）、`:139`（265 覆盖确认 24+5+17+4+3＝53）、`:165`（266 分页方向 C）。
- 我自跑：

```
OPEN_DEFERRED=5  FORBIDDEN=0
REGISTER 256 LINE=102 / 257 LINE=119 / 265 LINE=139 / 266 LINE=165
```

### E10 SUP 十项 — PASS

| SUP | 证据位置 | 断言原文 |
|---|---|---|
| 03 | `task-sup.spec.js:30` | `await expect(head).toContainText('暂无记录');`；`await expect(head).toBeDisabled();` |
| 04 | `results-paging.spec.js:19` | `expect(routes.requests).toEqual([{ page: 3, q: '', sources: '' }]);`；`toHaveCount(5)`、首末「画师041/画师045」 |
| 05 | `scheduler.test.js:6/30/49` | `assert.equal(second.tier, 2, '降档持久化');`；`assert.equal(resumed.id, low.id, '高档结束后立即接续让位任务');` |
| 07 | `task-sup.spec.js:58`；`sup-07-paging-no-side-effect.test.js` | 真点 3↔1 页断 5/20；`expect(rec.writes).toEqual([]);`；后台全表快照相等 |
| 08 | `results-artist-groups.spec.js:138` | `expect(backAt, 'SUP-08：＝离开该页时的值').toBe(leftAt);` |
| 09 | `results-restart.spec.js:8` | `expect(pref.status()).toBe(404);`；重载后 `data-page='1'` |
| 10 | `results-paging.spec.js:36` | 越界页被钳到 `data-page='1'`，只 1 个页号 |
| 12 | `task-sup.spec.js:90` | 3→2→1 页；`new Set(bodiesOf(id)).size===1` |
| 14 | `task-sup.spec.js:124` | `expect(new Set(bodiesOf(id)).size).toBe(1);`；切回后旧轮次仍 2 条、倒序 |
| 15 | `task-sup.spec.js:144` | 翻页/切画师后 `before1`/`before3` 快照逐项相等 |

我自跑：

```
（playwright）task-sup + results-paging + results-restart + results-artist-groups
21 passed (9.8s)

node --test tests/integration/crawl/task-routes.test.js tests/integration/crawl/results-routes.test.js tests/integration/crawl/sup-07-paging-no-side-effect.test.js
tests 21 / pass 21 / fail 0
```

### E11 E 表 88 行全覆盖 — PASS

我独立解析两份义务表与 sweep：

```
G_ITEMS=790 NONG_ITEMS=62 UNION_ITEMS=852 UNION_SEQ=88
SWEEP_UNIQ_SEQ=88
MISSING=0 EXTRA=0
（主表 88 行终态均非空；另 5 行数字首列属文末差异说明表，不计入主表）
```

### E12 单文件 ≤20 KB — PASS

```
CODE_FILES=338 GT20000=0 MAX=src\server\main.js 19946B
```

（原始 `>20000 B` 命中 1 个 `src/server/pinyin-table.json` 266981 B，非 12 种代码扩展名，不计入。）

### E13 gate 四段 — PASS（四段均我自跑）

```
node --test
  NODE_EXIT=0
  tests 882 / pass 881 / fail 0 / cancelled 0 / skipped 1 / todo 0

node tools/verify-batch-plan.mjs        → PASS V1–V7                          EXIT=0
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）  EXIT=0
node tools/verify-batch-table.mjs B04   → PASS BATCH-TABLE B04                EXIT=0
node tools/verify-readers.mjs           → PASS ZERO-READER keys=823           EXIT=0

npm run build
  ✓ built in 14.24s   BUILD_EXIT=0

playwright test（全量）
  232 passed (1.2m)   E2E_EXIT=0
```

### E14 结构三项自证 — PASS

**a. 单权威实现与旁路**

| 规则 | 唯一实现 | 消费方 |
|---|---|---|
| 307 展开键／承接 | `task-state.js:142`、`:158` | `TaskFailureTimeline.vue:114` |
| 261 失败类型→标签 | `labels.js:215`（表 `:210`） | `TaskFailureTimeline.vue:136` |
| 261 类型落库 | `scheduler.js:94/106` | `engine.js:146` 唯一调用点 |
| 历史分页 | `task-state.js:204—212` | `TaskHistory.vue:10/68/156` |
| SUP-08 页间滚动 | `ResultsPage.vue:351—362` ＋ `:236—245` | 组件内部 |
| 汇总三字段 | `results.js:100—104/146—147` | `BatchKpiCards.vue:67—78` |

r3 删掉的是 `executeRescanEntry` 里「任意异常一律标 crawl」的旁路（现 `engine.js:194—203` 只按真实任务状态结算），未新增第二套实现。

**b. 零消费者导出**

```
node D:/tmp/r4-exp2.cjs
SRC_FILES=151 SYMBOLS=427 NO_CONSUMER=0
  TARGET src/web/dashboard/labels.js | failureLabel | consumers=TaskFailureTimeline.vue ; task-notes.spec.js ; failure-stage.test.js

grep -rn "FAILURE_TYPE_LABELS" src tests
src/web/dashboard/labels.js:210:const FAILURE_TYPE_LABELS = Object.freeze({      ← 无 export
src/web/dashboard/labels.js:216:  return FAILURE_TYPE_LABELS[type] ?? TASK_UNKNOWN;
```

`verify-readers keys` 恒为 823 的口径已核：`tools/verify-readers.mjs:76—116` 只收「导出函数体内 return 的对象字面量键」，`Object.freeze({...})` 的 `init` 是 `CallExpression`，从来不计入——因此该数值不能作为「去 export 生效」的判据；判据取 `grep` ＋ 模块级扫描（外部消费者 0）。
另：本批新增导出 `timelineKey`／`historyPage*`／`RESULTS_META` 均有 src 生产读者（`TaskFailureTimeline.vue`／`TaskHistory.vue`／`BatchKpiCards.vue`）。

**c. 领域脱 UI**

```
node --test "tests/unit/crawl/*.test.js" "tests/integration/crawl/*.test.js"
tests 162 / pass 162 / fail 0
```

真实 SQLite `:memory:`，无 web 层参与。

**d. 同一事实出现次数**

| 事实 | 生产出现次数 | 位置 |
|---|---:|---|
| `timelineKey` 定义 | 1 | `task-state.js:142` |
| 展开键迁移定义 | 1 | `task-state.js:158` |
| 失败类型→标签映射 | 1 | `labels.js:210—217` |
| 「封面下载失败」字面 | 1 | `labels.js:190` |
| 「抓取收录失败」字面 | 1 | `labels.js:211` |
| 「写盘/保存失败」字面 | 1 | `labels.js:213` |
| 历史每页 20 轮 | 1 | `task-state.js:204` |
| 成果每页 20 画师 | 1 | `results.js:10`（另一规则） |
| 完整统计口径文字 | 1 | `results.js:14` |
| 范围/口径/来源标签对象 | 1 | `labels.js:367` |
| 真实范围/来源派生 | 1 | `results.js:100—104` |

---

## 3. 红→绿逐条复跑（六条，每条我自跑）

### B01（307 单开）

```
改前（旧键语义副本）node --test tests/unit/web/task-state.test.js
✖ 307 故障链展开状态继承…
✖ 307-07 未展开(null)时同链恢复合并：不自动展开
✖ 307-10 合并条目再点一次收起…
tests 21 / pass 18 / fail 3   EXIT=1

改后（现行）node --test tests/unit/web/task-state.test.js
tests 21 / pass 21 / fail 0   EXIT=0

node D:/tmp/r3-b01-red.mjs
{"oldKeyClick3":[4,3],"newKeyClick3":[3],"newKeyClick4":[4]}
```

### B02（261 真实类型）

```
改前（拆掉 stage()、catch 一律 'crawl'）node artifacts/B04/evidence/m6-r3-E03-repro.mjs
{"injectedStage":"crawl","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}
{"injectedStage":"cover","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}
{"injectedStage":"save","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}

改后（现行）同一脚本
{"injectedStage":"crawl","persistedType":"crawl","timelineLabel":"抓取收录失败","failureEvents":1}
{"injectedStage":"cover","persistedType":"cover","timelineLabel":"封面下载失败","failureEvents":1}
{"injectedStage":"save","persistedType":"save","timelineLabel":"写盘/保存失败","failureEvents":1}

node --test tests/integration/crawl/failure-stage.test.js
tests 2 / pass 2 / fail 0
```

### B03（历史分页）

```
改前（HEAD 无分页）git show HEAD:src/web/dashboard/task-state.js | grep -c HISTORY_PAGE_SIZE
0

改后（现行）node D:/tmp/r3-b03-probe.mjs
{"historyRounds":45,"historyKeys":["confirmedEmpty","rounds"],"pageSize":20,"pageCount":3,"page1":20,"page3":5,"page3First":5}

（playwright）task-sup.spec.js
7 passed（含 SUP-07/12/15 真点第 3 页断 5 轮、回第 1 页断 20 轮）
```

### B04（SUP-08 返回不跳顶）

```
改前（goPage 去掉保存/恢复）
{"enterUnvisitedPage2":260,"backToVisitedPage1":{"page":1,"scrollTop":180,"pending":null},"recorded":{}}

改后（现行 goPage）
{"enterUnvisitedPage2":260,"backToVisitedPage1":{"page":1,"scrollTop":180,"pending":260},"recorded":{"1":260,"2":180}}

（playwright）results-artist-groups.spec.js -g "SUP-08"
1 passed
```

### B05（E 表四行改判）

```
node D:/tmp/m6-r2b-b05-check.mjs D:/tmp/m6-sweep-before-r1.md
逐行表终态分布: 已实现34 / 待依赖54 / 未实现0
SR-B05-CHECK: FAIL   EXIT=1

node D:/tmp/m6-r2b-b05-check.mjs artifacts/B04/m6-sweep.md
逐行表终态分布: 已实现34 / 待依赖50 / 未实现4
199/622/625/1033：未实现
其余 84 行分类不动：改动 0 行（应为 0）
SR-B05-CHECK: PASS   EXIT=0
```

### B06（243 汇总三要素）

```
改前（受控删掉 overview 的 scope/caliber/sources）
node --test --test-name-pattern="243-05" tests/integration/crawl/results-routes.test.js
✖ 243-05 …
  AssertionError: 243-05：overview 须给出真实任务范围 scope
tests 1 / pass 0 / fail 1   EXIT=1

改后（现行）
✔ 243-05 汇总注明任务范围/统计口径/来源（真实两来源）：scope/sources/caliber 均为真实值
tests 1 / pass 1 / fail 0   EXIT=0
```

---

## 4. 观察项（不阻断、不占阻断数）

- **O-r4-01（建议 B05 接线时处理）**：`engine.js:91` 的 `pairs.similarity(ref)` 未包 `stage()`。r3 删掉 catch-all 后，该调用抛错会穿透 `executeTask`（`:145` 无 `failureStage` 即重抛），实测 `enqueueRescan` 直接 reject、任务停留 `queued`、失败事件 0 条：

```
{"rejected":"similarity_boom","taskStatus":"queued","failureEvents":0}
```

  本批生产无 `createEngine` 调用方（@B05/B06），不构成功能缺漏；B05 接相似检索本体时须补阶段标注或显式处理，否则该类失败既无标签也不落失败事件。

- **O-r4-02**：261-10 的「原图下载」子项在 `m6-fix-r3.md` §2 与 `HANDOFF.md:19` 记为未实现，但 E 表 261 行仍整体「已实现」且未标注该子项。建议第二段逐行勾选时明确该子项的判定口径（本批无该执行路径，`original` 标签已删、负向断言在场）。
- **O-r4-03**：E 表 261 行引 `task-notes.spec.js:25`，实际用例在 `:28`（行号漂移，判据文本一致）。
- **O-r4-04**：274 的 `expect.poll(...).toBeGreaterThan(320)` 依赖端口数据在默认 expect 超时内到位。我隔离 5/5 通过（2.6—3.1s）、全量 1 次通过；慢机仍属潜在超时点，不阻断。
- **O-r4-05**：同文件 `277` 用例（`dashboard-shell.spec.js:89—90`）仍保留「两次 evaluate 连续赋 300/299」的旧同步方式，本轮未改。若后续复现同类偶发，按 274 同法处理。
- **O-r4-06**：`git status` 累计 1126 行、HEAD 仍是 M1，无法从 status 直接给出本轮净增行；本轮增量以 mtime＋候选 `354→355` 定性（新增 1、改动 6，均在允许面内）。
- **O-r4-07**：`verify-readers` 的 `keys=823` 对「对象字面量常量导出」不敏感（工具只统计导出函数 return 的对象键），本轮已改用模块级扫描作判据，后续不要把该数值当导出面指标。
- **O-r4-08**：r3b 报告记录的本机失败态是 `Test timeout of 30000ms`（页签被 `sv-hidden` 隐藏），主控记录的是 `:55 restored=0`（滚动被钳位）。两种失败态均归因「测试未与异步取数／rAF 采样同步」，我隔离 5/5 未复现任一态；结论按「测试侧同步缺陷已修」成立，不把某一根因写成唯一事实。

---

## 5. 结论

- 二审 r2 三条阻断：**E03 关闭**（真实阶段分类，三类各落自身类型，旧语义红/新语义绿均有我的实跑）、**E06 关闭**（50 行全部有依赖点、分布 34/50/4、其余 84 行分类未动）、**E14-b 关闭**（`FAILURE_TYPE_LABELS` 去 export，模块级扫描 `NO_CONSUMER=0`）。
- 274 确定性：隔离 5/5 通过，断言四条（`:71/:75/:77/:83`）与改前 `:55/:59/:61/:67` 逐条同义——改前代码帧见 `m6-r3-gate-e2e-run1-flaky.txt:66—78`，行号整体 +16 与新增 16 行吻合；未改软、未缩小 300/299 位置。
- 五项最高要求逐条成立（§1）；E01—E14 全部 PASS；gate 四段、体积、e2e 均由我自跑复核。
- 8 条观察项不阻断，其中 O-r4-01 建议随 B05 接线处理，O-r4-02 建议第二段勾选时定口径。

FINAL: PASS/0 | FAIL/0
