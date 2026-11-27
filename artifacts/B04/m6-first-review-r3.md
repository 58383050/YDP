# B04 M6 施工一审 r3（整改 r2b 后复核，续 `r275-b04-m6-review-i4` 同一审核会话）

> 判据来源：`D:/tmp/b04-m6-checklist.md`（与二审 r2 逐字共用）。本文按 F01—F05、E01—E14 逐条表态，未增删必审项。
> 被审对象：二审 r1 `artifacts/B04/m6-second-review-r1.md`（`FAIL/6`，SR-B01…B06）；整改 r2b `artifacts/B04/m6-fix-r2b.md`（`FIX: 6/6 已关闭`）。
> 审核席只判不写账：本轮未改 `src/**`、`tests/**`、`fill.json`、`rule-table.md`、`ledger/**`、`m6-sweep.md`、`m6-obligations*.md`；只在 `D:/tmp/` 建了三个临时探针。

候选（开工 / 收工两次独立复算，脚本 `D:/tmp/verify-manifest2.cjs`，口径＝`src`＋`tests` 全文件升序、`sha256[:16] + ' ' + size.padStart(8) + '  ' + 相对路径`、`\n` 连接加尾 `\n` 取 sha256）：

```
开工：FILES=354 BYTES=23497 MANIFEST=7e3bf87338f4315db9cf96866c57e27d65c2e2b2d40f972694f66230ea4c3f39
收工：FILES=354 BYTES=23497 MANIFEST=7e3bf87338f4315db9cf96866c57e27d65c2e2b2d40f972694f66230ea4c3f39
```

与派单给定 `FILES=354 / 7e3bf87338f4315d…0ea4c3f39` 一致，未触发候选阻断。

---

## 1. 先判决：F01—F05

| 编号 | 判 | 机检痕迹（一句） |
|---|---|---|
| F01 功能完整 | **不成立** | E02—E06、E08—E11 逐项有 `file:line` ＋实跑输出；唯 E07（seq 243-05）字面三要素缺「任务范围」「统计口径」，见 §2 E07 的实算输出 |
| F02 模块化 | 成立 | 代码扩展名 `>20000 B` `count=0`（改动 10 件最大 `labels.js` 18052 B）；`node --test "tests/unit/crawl/*.test.js" "tests/integration/crawl/*.test.js"` → `tests 160 / pass 160 / fail 0`，无浏览器参与 |
| F03 禁止补丁套补丁 | 成立 | 六条规则各有唯一实现 location（§2 E14-a）；候选文件数 354→354，**新增文件 0**，改动 20 件全在整改单 §H 允许清单内；未见覆写/旁路/兼容层 |
| F04 禁止给不存在的东西加判定 | 成立 | `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=823`；本批新增导出（`timelineKey`/`failureLabel`/`RESULTS_META`/`historyPage*`）均有 src 读者，未进 TEST_ONLY 名单。观察项：`FAILURE_TYPE_LABELS` 的 `cover`/`original`/`save` 三值生产侧暂无写入方（§4 O-r3-02） |
| F05 必须留下良好的修改空间 | 成立 | 同一事实出现次数清单见 §2 E14-d（口径文案 1 处、封面标签字面 1 处、范围/口径/来源标签 1 对象、`timelineKey` 1 定义）；一处口径改动只动 `results.js:14`，一处文案改动只动 `labels.js` 一个对象 |

> F01 判「不成立」的唯一原因是 E07；E02—E06、E08—E11 均有可运行证据，非「缺证据」。

---

## 2. 逐项：E01—E14

### E01 候选一致性 — PASS

- 复算见文首，两次一致，与派单一致。
- `git status --porcelain` 全量 708 行（其中 `artifacts/B03/screenshots/**` 为 `proof.js` auto 落图副产物）。以整改窗口（> 2026-11-14 22:10）过滤后的实际改动面：

| 类别 | 文件 | 是否在整改单 §H 允许清单 |
|---|---|---|
| src/web/dashboard | `task-state.js`、`TaskFailureTimeline.vue`、`TaskHistory.vue`、`ResultsPage.vue`、`BatchKpiCards.vue`、`labels.js` | 6/6 在 |
| src/server/crawl | `scheduler.js`、`engine.js`、`results.js`、`task-view.js` | 4/4 在 |
| tests | `task-state.test.js`、`task-notes.spec.js`、`task-sup.spec.js`、`sup-07-paging-no-side-effect.test.js`、`task-routes.test.js`、`_task-payload.js`、`results-artist-groups.spec.js`、`results-kpi.spec.js`、`results-routes.test.js`、`_results-payload.js` | 10/10 为六条对应测试 |
| 文档 | `m6-sweep.md`、`m6-fix-r2b.md`、`evidence/m6-r2b-*`、`m6-fix-r2b-progress.md` | 在（§E 要求改 E 表、§G 要求留证据） |

- 差集：**空**（无越界源码/测试文件，无新增文件）。`task-page.spec.js` 未被改（mtime 2026-11-14 17:52），仅被复跑。
- 只读面核对：`fill.json` 367673 B / `rule-table.md` 912349 B（均 17:34:32）、`m6-obligations.md` 19:12:21、`m6-obligations-nong.md` 19:13:00、`ledger/DECISION_LEDGER.md` 11-04、`ledger/SCHEDULE.md` 11-10、`ledger/BATCH_PLAN.md` 11-10 —— 全部早于整改窗口，未被本轮改动。
- 观察项：`HANDOFF.md` mtime 22:11:40，正文含「整改 r2b 已派（22:18…PID 66936）」等主控派单快照，属主控侧记录、非施工方产物（时间戳与正文时间不符，记 O-r3-05）。

### E02 SR-B01 / seq 307 同一时刻最多展开一条 — PASS

- 二审原反例（同 chainId 两条未恢复失败）实跑，**我已复算**：

```
node --input-type=module -e "…orderTimeline([{id:3,…chainId:'c9'},{id:4,…chainId:'c9'}])…"
→ {"clicked":3,"expanded":[3]}
→ {"clickedNext":4,"openAfter":"event:4","expanded":[4]}
```

- 旧键语义对照（`D:/tmp/r3-b01-red.mjs`，同一输入分别用旧键 `chainId!=null→chain:<id>` 与现行 `timelineKey`）：

```
{"oldKeyClick3":[4,3],"newKeyClick3":[3],"newKeyClick4":[4]}
```

- 唯一权威：`src/web/dashboard/task-state.js:142` `timelineKey` 唯一定义；组件 4 处（`TaskFailureTimeline.vue:18/:19/:25/:34`）全用 `timelineKey(e)`，无残留 `openEvent === e.id`；合并条目 `id` 仍为真实恢复事件 id（单测 `:206` `assert.equal(merged.id, 6, …)`）。
- 迁移判定只在 `task-state.js:158-168` `eventAfterNewEvent`，组件 `:114` 只传 `ordered`，未在组件内再判 `merged`。
- 自跑：`node --test tests/unit/web/task-state.test.js` → `tests 21 / pass 21 / fail 0`；`playwright … task-page.spec.js -g "307 故障链展开状态继承"` → `1 passed (2.7s)`。

### E03 SR-B02 / seq 261 词表互异不串位 — PASS

- 映射唯一：`src/web/dashboard/labels.js:207-215`（`FAILURE_TYPE_LABELS` ＋ `failureLabel`）；`'封面下载失败'` 全仓字面仅 1 处（`labels.js:190`）。
- 全表实跑（真实类型码，非手工造串）：

```
crawl→抓取收录失败 / cover→封面下载失败 / original→原图下载失败 / save→写盘/保存失败
rateLimited→未知 / unknown→未知 / ''→未知
unique=4 total=4（FAILURE_TYPE_LABELS）
coverSameAsMap=true（＝TASK_TERMS.coverDownloadFailed，无第二份文案）
```

- 类型来源不是猜字符串：唯一写者 `src/server/crawl/scheduler.js:94` `failRetryable(task, reason, type)`，`:105` 落 `detail: { reason, type, chainId }`；调用方 `engine.js:112/:180` 显式传 `'crawl'`；投影 `task-view.js:90` `type: e.detail?.type ?? null`。抓取失败路径内无按 reason 字符串判定类型的分支：`grep -rn "reason" src/server/crawl/engine.js src/server/crawl/scheduler.js` 仅 5 行命中（`engine.js:111` 注释、`scheduler.js:86` 的 `reason:'recovered'`、`:94/:99/:105`），`engine.js` 无 `reason.match`/`RegExp(reason)`。全仓 `grep -rn "reason.*match\|RegExp(reason)" src` 共 5 处，均在 `library/routes.js:79`、`platform/accounts/login.js:44/68/71/195`，与抓取失败类型无关。
- 自跑：`playwright … task-notes.spec.js` → `3 passed (3.6s)`（含 `:58` 四类失败各一条：`texts[0]===封面下载失败`、其余 `not.toBe`、`new Set(texts).size===4`）。
- 观察项：生产侧目前只有 `'crawl'` 一个类型写入方（§4 O-r3-02）。

### E04 SR-B03 历史分页是否存在 — PASS（存在）

- 实现：`src/web/dashboard/task-state.js:203-212`（`HISTORY_PAGE_SIZE=20`、`historyPageCount`、`historyPageRounds`、`historyPageAfterTaskSwitch`）；消费 `TaskHistory.vue:10`（`v-for="r in pageRounds"`）、`:68-78`（页码条，`v-if="pageCount > 1"`）、`:124-140`（`pageCount`/`pageRounds`/切任务回第 1 页）、`:156`（`goPage` 切页收起）。
- 服务端未新增分页参数（`task-view.js` 仍返回全部 `history.rounds`），与 SUP-07「零副作用」相容。
- 独立复算（`D:/tmp/r3-b03-probe.mjs`，真库 45 轮）：

```
{"historyRounds":45,"historyKeys":["confirmedEmpty","rounds"],"pageSize":20,"pageCount":3,"page1":20,"page3":5,"page3First":5}
```

- SUP-07/12/15 已真翻页：`task-sup.spec.js:58/:90/:144` 均点 `task-history-page-3/2/1` 并断 5/20 条；集成 `sup-07-paging-no-side-effect.test.js:30` `seedMany` 45 轮、`:49` `flipPages`，并断「三页拼回＝原始轮次」。
- 自跑：`playwright … task-sup.spec.js` → `7 passed (7.2s)`；`node --test tests/integration/crawl/sup-07-paging-no-side-effect.test.js` → `tests 4 / pass 4 / fail 0`。
- 因此 SUP-07/12/15 与 seq 244/249 的「已实现」不再需要撤回。

### E05 SR-B04 / SUP-08 返回原页不跳顶 — PASS

- 实现：`ResultsPage.vue:154-155`（会话内存 `pageScrollTop`/`pendingPageScroll`，不落 ui_pref）、`:236-245`（数据重渲染后落滚动）、`:351-362`（`goPage` 只在未访问页置顶，返回已访问页取离开时值）。
- e2e 断言原文（`results-artist-groups.spec.js:148/:156/:157`）：

```
expect(leftAt, 'SUP-08：离开前滚动位置须非 0（否则断言无意义）').toBeGreaterThan(0);
expect(backAt, 'SUP-08：返回不强制定位到顶部').not.toBe(0);
expect(backAt, 'SUP-08：＝离开该页时的值').toBe(leftAt);
```

- 独立探针（`D:/tmp/r3-b04-probe.cjs`，从 Vue 源码提取真实 `goPage` 执行）：

```
{"enterUnvisitedPage2":260,"backToVisitedPage1":{"page":1,"scrollTop":180,"pending":260},"recorded":{"1":260,"2":180}}
```

（旧实现每次 `el.scrollTop = 0` 同步归零；现行只在 `pendingPageScroll` 决定，未访问页=0、已访问页=离开值。）
- 跨重启未引入记忆：`results-restart.spec.js:8` 断 `/api/ui-prefs/results-page` 404 ＋ 重载回第 1 页。
- 自跑：`playwright … -g "SUP-08|SUP-09"` → `2 passed (3.1s)`。

### E06 SR-B05：E 表 88 行分类 — PASS

- 分布复算（脚本逐行解析「88 行逐行判定表」）：`{"已实现":34,"待依赖 @B05/B06":50,"未实现":4}`，合计 88，与 `m6-sweep.md:109` 分布行、`:172` `FINAL: 88/88 已判（已实现 34 / 待依赖 50 / 未实现 4）` 一致。
- 三个必判结论：`199 → 未实现`（`grep -rn "validDetail" src tests` 仅 1 条注释命中、无实现）；`622 → 未实现`（`grep -rn "GM-145\|622\|适度失败\|阻塞式弹窗" src tests` → **0 命中**）；`1033 → 未实现`（三段分判，`createEngine/createGates/routeDiscovery` 仅 3 处定义、无生产调用方）。
- 625 亦为 `未实现`（`grep -rn "rescan\|contextmenu" src/web` 仅 `SourceButtons.vue:25` 属 seq 144，无 rescan 发起方）。
- 「其余 84 行分类不动」独立 diff（基线 `D:/tmp/m6-sweep-before-r1.md`）：88→88 行，终态变化仅 199/622/625/1033 四行（待依赖→未实现）；另 13 行仅第 6 列（判定依据）变化且终态不变，属上一轮 r1 的证据重指/「邻号覆盖」标注。
- 观察项：`623`/`638` 的「缺口」列仍写「去向 @M3」（M3 已完工），同一行判定依据又写「实为 @B05/B06」，列间自相矛盾；`320`/`630` 的缺口列仍写已完工的 `@M5`/`@M2`（§4 O-r3-03）。终态不受影响。

### E07 SR-B06 / seq 243 汇总三要素 — **FAIL**

- 实现位置：`src/server/crawl/results.js:14`（`RESULTS_CALIBER`）、`:100-104`（真实 `scope`）、`:146-147`（`caliber`/`sources`）；`labels.js:365-380`（`RESULTS_META`）；`BatchKpiCards.vue:67-78`（`metaText`）。
- 服务端三要素为真实值且有断言：`node --test --test-name-pattern="243-05" tests/integration/crawl/results-routes.test.js` → `tests 1 / pass 1 / fail 0`（断 `scope.batchId==='batch-243'`、`roundId===round.id`、`taskScopes===2`、`sources deepEqual ['Y','P']`、caliber 含「新增/去重/不含原图下载量/请求次数/缓存使用数」）。
- **UI 汇总文本不满足清单的字面要求**。实算渲染文本（与组件同法取 `RESULTS_META`）：

```
node --input-type=module -e "import { RESULTS_META } from './src/web/dashboard/labels.js'; …"
→ 范围：当前批次第 9 轮 · 覆盖 2 项画师/来源任务 · 口径：按批次可信去重的新增 PID／新增图片；不含原图下载量、HTTP 请求次数、缓存使用数 · 来源：Y、P
→ 含任务范围=false 含统计口径=false 含来源=true
```

- `labels.js:365-380` 实际标签为 `scopeLabel: '范围'`、`caliberLabel: '口径'`、`sourcesLabel: '来源'`；`grep -rn "任务范围\|统计口径" src/web` 只命中注释（`labels.js:362`），无可见文案。
- e2e 也只断简称：`results-kpi.spec.js:242` 用例名写「汇总注明任务范围/统计口径/来源」，断言却是 `expect(live.text).toContain('范围')` / `toContain('口径')` —— 用例名覆盖了断言未覆盖的内容。
- 按清单 E07「汇总须字面含「任务范围 / 统计口径 / 来源」；缺一即 FAIL」→ **FAIL**。修法是一处文案改动：`RESULTS_META.scopeLabel → '任务范围'`、`caliberLabel → '统计口径'`，并同步 `results-kpi.spec.js:249-250` 两处 `toContain`。

### E08 B04-R1…R6 六条用例 — PASS

| 项 | 用例全名 | file:line | 断言原文（逐字） | 自跑输出 |
|---|---|---|---|---|
| R1 | `B04-R1 S04-A 独立抓取仪表盘入口可达、集中呈现可核信息（与 seq 1092 同一断言）` | `tests/e2e/dashboard/dashboard-shell.spec.js:189` | `expect(labels.map((s) => s.trim())).toEqual(['端口监控', '抓取任务', '抓取成果', '运行状态']);`、`await expect(dash).not.toContainText('全部数据为示例');`、`await expect(dash).not.toContainText('独立预览');`（另断 `dashboard-toggle` 可见并点击后 `dashboard-page` 可见） | `2 passed (3.0s)`（R1+R5） |
| R2 | `B04-R2/B04-R3/B04-R6 启动查新新发现作品与补扫作品先过 GM-324/325 门控再入流；未过门槛样本不提前入流` | `tests/integration/crawl/b04-r2-seq90-gate.test.js:17` | `assert.ok(releasedDuringScan.every((n) => n === 0), 'B04-R2：扫描/检索期间仅存候选，不提前成卡');`、`assert.equal(crawl.gates.releaseSet(startupRound.id).length, 1, 'B04-R2：仅过门控的新发现作品入流');`、`assert.equal(crawl.gates.pendingSet(startupRound.id).length, 1, 'B04-R2：未过门槛样本不提前入流');` | `tests 2 / pass 2 / fail 0` |
| R3 | 同上（同用例内补扫前置） | 同上 `:33-41/:57` | `const backfillRound = crawl.rounds.openRescanRound();`＋`ensureTask({ …, scope: 'full_history' })`；`assert.equal(crawl.gates.releaseSet(backfillRound.id).length, 0, 'B04-R3：补扫未过门槛样本不提前入流');`、`assert.equal(crawl.gates.pendingSet(backfillRound.id).length, 1, …)`、`:57` 全程 0 | 同上 |
| R4 | `B04-R4 抓取轮次后台任务经池以 background tier 共存；被压留置不丢失` | `tests/integration/crawl/pool-coexistence.test.js:17` | `assert.equal(settled, false, 'B04-R4：被压后台任务留队列（wait 未兑现）');`、`assert.equal(rejected, false, 'B04-R4：留置任务未被改判失败或丢弃');`、`assert.equal(granted.port, port, 'B04-R4：被压后台任务在空档继续，未丢失');` | 同上 |
| R5 | `B04-R5 浏览器刷新不产生新轮（与 seq 614/1100 同一判定、单一实现）` | `dashboard-shell.spec.js:208` | `assert.deepEqual(after, before, 'B04-R5：刷新前后任务列表不变（无新增查新任务/新轮）');`、`assert.deepEqual(rec.writes, [], 'B04-R5：刷新调用链零写请求（不触达轮次创建）');` | `2 passed (3.0s)` |
| R6 | 与 R2/R3 同一用例（只登记，不另建用例，`:58` 注释） | 同 R2 `:17/:58` | 以同一运行证据覆盖（`:58` 明写「R6：与 seq 90 同组用例互认…不另建用例」） | 同 R2 |

- 红前证据仍在：`artifacts/B04/evidence/m6-b04-r-red.txt`；本轮 `grep -rn "test(.*B04-R" tests | wc -l` → `4`（R1、R5、R2/R3/R6 合并用例、R4 各一条，符合「R6 只登记不另建用例」）。
- 自跑命令与输出：

```
node --test --test-name-pattern="B04-R" tests/integration/crawl/b04-r2-seq90-gate.test.js tests/integration/crawl/pool-coexistence.test.js
→ ✔ B04-R2/B04-R3/B04-R6 …  ✔ B04-R4 …  ℹ tests 2 / pass 2 / fail 0
playwright … dashboard-shell.spec.js -g "B04-R"
→ 2 passed (3.0s)
```

### E09 5 seq 登记（253/256/257/265/266）— PASS

- 253：`grep -cE "已达标|PASS|RESOLVED|已关闭|已完成|已实现" artifacts/B04/evidence/open-deferred.md` → **0**；`OPEN_DEFERRED` 命中 5 处（`:1/:4/:41/:45/:51`）；`§四 复检条件` 在 `:37`，三项条件 `:41/:42/:43` 齐全；不符项表列 `G-CAND-264/267/283/284/285`（`:32-36`）。
- 256：`evidence/m6-closeout.md` §5 门控顺序（①功能内容→②分页排布→③整体验收），原文引 `G-CAND-269`。
- 257：§6 交付物负向清单，明写「不生成新的整页 HTML／不产出真实比例截图／不产出可操作 UI 模拟」，并声明 `artifacts/B03/screenshots/**` 是 `proof.js` 自动落图副产物、不作证据。
- 265：§7 阶段确认（53 项＝24+5+17+4+3），明写「定案＝需求覆盖确认，不是实现验收」。
- 266：§8 分页方向（方向 C、四内容组为框架、最终依 G283/G284），禁设第五页。

### E10 SUP 十项 — PASS

| SUP | file:line | 断言（择一逐字） |
|---|---|---|
| 03 | `task-sup.spec.js:30` | `await expect(head).toBeDisabled();`、`await expect(page.getByTestId('task-history')).toHaveCount(0);`、`expect(rec.writes).toEqual([]);` |
| 04 | `results-paging.spec.js:19`、`results-routes.test.js:157/174/177` | `assert.equal(p3.groups.length, 5, 'SUP-04：末页按真实剩余数');` |
| 05 | `tests/unit/crawl/scheduler.test.js:6/30/49`、`engine.test.js:165/228` | `assert.equal(second.tier, 2, '降档持久化');`、`assert.equal(second.progress_json, null, '不改任务内容（进度/成果不动）');`、`assert.equal(third.tier, 3);` |
| 07 | `task-sup.spec.js:58`、`sup-07-paging-no-side-effect.test.js:78` | `assert.equal(snapshotSideEffects(f.db), before, 'SUP-07：抓取/下载/探活计数不增、任务状态/成果/轮次全表逐项不变');`（另有 `expect(rec.writes).toEqual([]);` 与真翻页 1↔3） |
| 08 | `results-artist-groups.spec.js:138` | `expect(backAt, 'SUP-08：返回不强制定位到顶部').not.toBe(0);` |
| 09 | `results-restart.spec.js:8` | `expect(pref.status()).toBe(404);`＋重载 `data-page='1'` |
| 10 | `results-paging.spec.js:36`、`results-routes.test.js:179/180/182` | `assert.equal(over.page, 3, 'SUP-10：越界页号钳到末页');` |
| 12 | `task-sup.spec.js:90`、`sup-07-…:98` | `assert.deepEqual(d.task.progress, { account: 0, record: 3 }, 'SUP-12：后台任务进度不变');` |
| 14 | `task-sup.spec.js:124`、`sup-07-…:121` | `expect(new Set(bodiesOf(id)).size).toBe(1);` |
| 15 | `task-sup.spec.js:144`、`sup-07-…:143` | `assert.deepEqual(taskSnapshot(), beforeTasks, 'SUP-15：任务 ID 列表、进度、状态、开始时间、最近更新时间逐项相等');` |

- 07/12/15 三者用例体不同（07 往返 10 次断请求计数/载荷逐字节；12 反复开合断身份三元组/KPI；15 断后台任务快照逐项相等），非改名冒充。
- 自跑：`task-sup.spec.js` 7 passed；`results-paging/results-restart/results-artist-groups -g "SUP-"` 在上一轮与全量 232 中均绿；本轮 `-g "SUP-08|SUP-09"` 2 passed。

### E11 E 表 88 行全覆盖 — PASS

- 义务表精确解析（只取「## 表」段）：G 段 `790 行 / 57 seq`、非 G 段 `62 行 / 31 seq`、合计 `852 行 / 88 seq`。
- 与 E 表比对：`E rows=88 / uniq=88`，`MISSING(E 无)=（空）`、`EXTRA(E 多)=（空）`。
- 终态：`空终态=0`；非三值 `0`（正则只允许 `已实现`/`未实现`/`待依赖 @Bxx`）。
- 34 行「已实现」的 `file:line` 指针逐条解析：全部文件存在、行号不越界；仅 `296` 指向注释行（`task-state.js:93`）、`261`/`264` 指针落在 `});`（见 O-r3-01），用例名均可 grep 到。

### E12 单文件 ≤20 KB — PASS

```
Get-ChildItem src,tests -Recurse -File | ? { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }
→ code-count=0
（未过滤扩展名的原始口径 raw-count=1：src/server/pinyin-table.json 266981 B，非代码扩展名、钩子不拦）
```

改动 10 件体积：engine 10310 / results 7966 / scheduler 6070 / task-view 11831 / BatchKpiCards 7419 / ResultsPage 17667 / TaskFailureTimeline 7396 / TaskHistory 11260 / labels 18052 / task-state 11615（B）。

### E13 gate 四段 — PASS（四段均我自跑，未引用主控 gate）

```
[1] node --test
    ℹ tests 880 / pass 879 / fail 0 / cancelled 0 / skipped 1 / todo 0   EXIT=0
[2] node tools/verify-batch-plan.mjs        → PASS V1–V7                          EXIT=0
    node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19） EXIT=0
    node tools/verify-batch-table.mjs B04   → 统计：已实现 227 / 未实现 84 / 待依赖 4
                                              PASS BATCH-TABLE B04                EXIT=0
    node tools/verify-readers.mjs           → PASS ZERO-READER keys=823           EXIT=0
[3] npm.cmd run build                       → ✓ built in 14.04s                   BUILD_EXIT=0
[4] playwright test（全量）                 → 232 passed (1.1m)                   E2E_EXIT=0
```

- 首跑抖动（主控披露的两处）我自己没复现：全量首跑即 `232 passed`；`results-session.spec.js:55`（380）与 `dashboard-shell.spec.js:43`（274）均未改动（mtime 2026-11-13 23:44 / 2026-11-14 17:52，早于整改窗口）且全量绿。判观察项，不阻断（§4 O-r3-04）。

### E14 结构三项自证 — PASS

**a 单权威与旁路核查**

| 规则 | 唯一实现 location | 旁路/覆写/兼容层 |
|---|---|---|
| 307 展开身份 | `task-state.js:142` `timelineKey` ＋ `:158-168` `eventAfterNewEvent` | 组件只消费（4 处），无第二套迁移判定 |
| 261 类型→标签 | `labels.js:213` `failureLabel`；类型唯一写者 `scheduler.js:94-105` | `TaskFailureTimeline.vue:136` 只调映射；无按 reason 猜类型 |
| 244/249 分页 | `task-state.js:203-212` | `TaskHistory.vue` 只消费；服务端无分页参数 |
| SUP-08 滚动 | `ResultsPage.vue:351-362`（`pageScrollTop`/`pendingPageScroll`） | 未落 ui_pref；`restorePending` 属跨内页记忆（不同触发） |
| 243-05 三要素 | `results.js:14/:100-104/:146-147`＋`labels.js:365` | `BatchKpiCards.vue:67` 只拼装，无第二份口径文案 |

- 新增文件 0（354→354）；改动 20 件均落既有职责文件；未发现覆写/旁路/兼容层。观察项：报告未声明净增行数，且这批文件在 git 中均为未跟踪，无法做行级基线比对（§4 O-r3-06）。

**b 零消费者导出 AST 扫描 ＋ 重复校验/不可达分支**

- `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=823`；本批新导出未出现在 `TEST_ONLY` 名单（有 src 读者）。
- 重复校验：`task-view.js:90` 只投影 `type`，不再判类型；`BatchKpiCards.metaText` 只做缺位判空（`scope==null`/`caliber==null`/`sources.length===0`），未重复服务端口径。
- 不可达分支：`results.js:100-104` `rounds[0].id` 依赖 `latestBatchId`（`repository.js:228` 从 `crawl_round` 取），批次必有轮次，非不可达但亦无越界风险。观察项：`FAILURE_TYPE_LABELS` 的 `cover`/`original`/`save` 三值无生产写入方（§4 O-r3-02）。

**c 领域测试脱 UI 跑通**

```
node --test "tests/unit/crawl/*.test.js" "tests/integration/crawl/*.test.js"
→ ℹ tests 160 / pass 160 / fail 0 / skipped 0
```

（两个集成用例 import `src/web/dashboard/task-state.js`，该文件为纯函数模块、不引 Vue，不构成 UI 依赖。）

**d 同一事实出现次数清单**

| 事实 | 出现次数 | 位置 |
|---|---:|---|
| 「封面下载失败」字面 | 1 | `labels.js:190` |
| 统计口径文案 | 1 | `results.js:14` |
| 范围/口径/来源 标签 | 1 个对象 | `labels.js:365-380` |
| `timelineKey` 定义 | 1 | `task-state.js:142` |
| `failureLabel` 定义 | 1 | `labels.js:213` |
| 历史每页轮数 20 | 1 | `task-state.js:203` |
| 成果每页画师数 20 | 1 | `results.js:10`（不同规则：D012=B，非重复） |

---

## 3. 红→绿逐条复跑（六条，每条 before／after）

> 说明：仓库对这批文件无已提交基线（`git status` 显示均为未跟踪），**改前代码无法原地回退**；凡能独立重建旧语义的（B01/B03/B04/B06）我给了自己的重建输出，不能重建的（B02/B05）给「改前工件」＋断言敏感性核对，并标明来源。

### SR-B01（seq 307）

- before：`node --test tests/unit/web/task-state.test.js`（旧实现）——施工方输出 `ℹ pass 17 / fail 3`，三例 `actual: 'chain:c9' / expected: 'event:3'`（`evidence/m6-r2b-B01-before.txt:22-34`）。
- **我的重建**（`node D:/tmp/r3-b01-red.mjs`）：`{"oldKeyClick3":[4,3],"newKeyClick3":[3],"newKeyClick4":[4]}` —— 旧键同链双开、新键单开。
- after（我的输出）：

```
node --test tests/unit/web/task-state.test.js
→ ℹ tests 21 / pass 21 / fail 0
playwright … task-page.spec.js -g "307 故障链展开状态继承"
→ 1 passed (2.7s)
```

判：红段可信（旧语义可独立复现），绿段成立。

### SR-B02（seq 261）

- before：施工方输出 `Expected: "function" / Received: "undefined"`（`m6-r2b-B02-before.txt`）；二审 r1 独立记录「`TaskDetail.vue:71-76` 无条件渲染词表、无类型映射」（`m6-second-review-r1.md:60`）。两处独立互证。
- after（我的输出）：

```
playwright … task-notes.spec.js
→ 3 passed (3.6s)
node --input-type=module …（全表）
→ unique=4 total=4；coverSameAsMap=true
```

判：红段属「映射不存在」的真缺口（不是测试写错），绿段成立。

### SR-B03（seq 244/249 + SUP-07/12/15）

- before：施工方输出 `Expected: 20 / Received: 45`、`task-history-pager Expected: 1 / Received: 0`（`m6-r2b-B03-before.txt`）；二审 r1 内存库反例 `{"historyRounds":45,…}`（`m6-second-review-r1.md:96`）。
- **我的重建**（`node D:/tmp/r3-b03-probe.mjs`）：`{"historyRounds":45,"pageSize":20,"pageCount":3,"page1":20,"page3":5,"page3First":5}` —— 服务端仍全量、客户端切片 20/5，证明「45 全渲染」已不存在。
- after（我的输出）：

```
playwright … task-sup.spec.js            → 7 passed (7.2s)
node --test … sup-07-paging-no-side-effect.test.js → tests 4 / pass 4 / fail 0
```

判：红段可信，绿段成立。

### SR-B04（SUP-08）

- before：施工方输出 `Expected: not 0`（`m6-r2b-B04-before.txt`）；二审 r1 源码提取反例 `{"returnedPage":1,"returnedScrollTop":0}`（`m6-second-review-r1.md:138`）。
- **我的重建**（`node D:/tmp/r3-b04-probe.cjs`）：`{"enterUnvisitedPage2":260,"backToVisitedPage1":{"page":1,"scrollTop":180,"pending":260},"recorded":{"1":260,"2":180}}` —— `goPage` 不再同步写 `scrollTop=0`。
- after（我的输出）：

```
playwright … -g "SUP-08|SUP-09" → 2 passed (3.1s)
```

判：红段可信，绿段成立。

### SR-B05（E 表分类）

- before（改前工件 `D:/tmp/m6-sweep-before-r1.md`，即二审所见状态）：

```
grep FINAL → FINAL: 88/88 已判（已实现 34 / 待依赖 54 / 未实现 0）
199/622/625/1033 建议终态＝待依赖 @B05/B06
```

- after（我的复算）：`{"已实现":34,"待依赖 @B05/B06":50,"未实现":4}`；`199/622/625/1033` 均 `未实现`；`FINAL: 88/88 已判（已实现 34 / 待依赖 50 / 未实现 4）`；其余 84 行终态未变（独立 diff 见 E06）。
- 判：红段为文档级工件（可逐行核对），绿段成立。

### SR-B06（seq 243-05）

- before：二审 r1 反例输出 `{"kpis":[…],"verifiedAt":null}`（无 scope/caliber/sources，`m6-second-review-r1.md:190`）；施工方集成红 `AssertionError: 243-05：overview 须给出真实任务范围 scope`（`m6-r2b-B06-before.txt`）。
- after（我的输出）：

```
node --input-type=module -e "…createResults({…listRoundsByBatch:()=>[{id:9}]…})…"
→ {"kpis":[…],"verifiedAt":null,"scope":{"batchId":"batch-real","roundId":9,"taskScopes":0},"caliber":"按批次可信去重的新增 PID／新增图片；不含原图下载量、HTTP 请求次数、缓存使用数","sources":[]}
node --test --test-name-pattern="243-05" tests/integration/crawl/results-routes.test.js → pass 1 / fail 0
playwright … results-kpi.spec.js -g "243-05" → 1 passed (2.6s)
```

- 判：服务端三要素真关闭；UI 字面标签问题另计 E07 FAIL。

---

## 4. 观察项（不阻断、不占阻断数）

- **O-r3-01**：E 表 `261`/`264` 的指针 `task-notes.spec.js:25`/`:40` 实际落在 `});`（用例在 `:28`/`:43`），差 3 行；`296` 指向 `task-state.js:93` 注释。用例名完整可 grep，终态不受影响。
- **O-r3-02**：`FAILURE_TYPE_LABELS` 的 `cover`/`original`/`save` 三值生产侧无写入方（`engine.js:112/:180` 均传 `'crawl'`，`processRecord` 的 `pairs.cover` 失败未按阶段分派）。261-09/10 的 UI 映射完整、e2e 用夹具四类驱动，但「封面失败→封面标签」端到端只在夹具成立；完整分派属 B05/B06。建议在 E 表或观察项显式登记，避免下一轮被当作已端到端闭环。
- **O-r3-03**：E 表 `623`/`638` 缺口列「去向 @M3」（已完工）与判定依据「实为 @B05/B06」自相矛盾；`320`/`630` 缺口列仍写已完工的 `@M5`/`@M2`。终态为待依赖，不受影响，但列间表述需下一轮统一。
- **O-r3-04**：全量 e2e 首跑抖动：我这一轮首跑即 232 passed，未复现；`results-session.spec.js`（mtime 11-13 23:44）与 `dashboard-shell.spec.js`（11-14 17:52）均未被本轮改动，`slice(2)` 仍在 `results-session.spec.js:62`，`tests/e2e/dashboard/*.js` 中无 `103` 位置锚点 —— **不存在「为过测试改断言」**。派单所述「锚点 103→102、移动 slice(2)」与产物不符，疑为对施工方口头解释的转述；若确有此类改动，因 mtime 早于整改窗口，可排除在本轮之外。
- **O-r3-05**：`HANDOFF.md` mtime 22:11:40，正文含 22:18 派单记录（主控侧快照），时间戳与正文时间不符；非施工方产物，不计越界，建议主控侧自校。
- **O-r3-06**：整改单未声明净增行数，且 20 件改动文件在 git 中均未跟踪，无法做行级基线比对；只能确认「无新增文件 ＋ 改动面在允许清单内」。
- **O-r3-07**：E 表 `199` 判定依据写「`rg validDetail src tests` → 0 命中」，实测有 1 条注释命中（`tests/unit/crawl/counters.test.js:4`，mtime 11-12，早于本轮）；结论（未实现）不受影响，但命令输出表述需修正。
- **O-r3-08**：`results.js` 的 `scope` 新增依赖 `repository.listRoundsByBatch`，生产组合根（`dashboard-services.js:18` → `results-routes.js`）传的是完整 `repository`，已接；二审原反例命令未注入该函数会抛错，复跑时需补桩（我已在命令中补 `listRoundsByBatch:()=>[{id:9}]`）。

---

## 5. 结论

- 六条 SR-B01…B06：**B01/B02/B03/B04/B05 真关闭**；**B06 服务端关闭、UI 字面三要素未闭合**（E07）。
- 候选一致、改动面在允许清单内、gate 四段自跑全绿、体积 count=0、领域测试脱 UI 160/160。
- 阻断 1 条：E07（seq 243-05 汇总字面缺「任务范围」「统计口径」）。

FINAL: FAIL/1
