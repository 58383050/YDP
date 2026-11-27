# B09 施工二审增量 r3

## §0 指纹

续同一二审会话，核 r8 施工内容及 r10 已验候选。基线 `D:/tmp/b09-second-r2-independent`，本轮副本 `D:/tmp/b09-second-r3-independent`。

- `python -B D:/tmp/b09-second-r3-independent/compare.py` 按路径、长度和 SHA-256 比对。B09 差异 **15 件**（生产 9 件、用例 6 件），生产九件哈希前 16 位与一审 r10 §0 全部相符。另有下载域、021/022、DB 及出网守卫用例的并行 B06 变化。
- B09 候选清单 **61 文件／6986 B／SHA-256 `3cae73369d105749ef72c427e3617224da72c48af27c577c82de9f13a07f19eb`**。收录两件共享目录、迁移 020 以及被 r8 改动的画师侧栏。清单在副本 `manifest.tsv`，与当前候选差异 0。
- 范围核对以施工派单 `D:/tmp/b09r8.md` §0 的 MUTATE 为准。九件生产差异中有 `src/web/artist-panel/ArtistPanel.vue` 19926 B／`af51e6965bd5d265…`，被交付报告列出，但在该行允许路径之外，详 §2。

## §1 逐条判定

本席自跑 `node D:/tmp/b09-second-r3-independent/replay.mjs`。逐项在 r3 副本中恢复 r2 原字节，然后还原 r3，测试始终使用 r8 用例。另跑 `node D:/tmp/b09-second-r3-independent/probe.mjs`，以真实 SQLite 重开、回环 HTTP 以及实际 Vue 组件方法驱动消费端。表中测试数为通过／失败。

| 项 | 判定与证据 |
|---|---|
| **F02 · 闭合** | 原件 G545 第 3 段与 G546 第 4 段。服务端 `verify.js:26–37` 判级，`result-model.js:21–45` 只读 `attempt.verdict`，`MiscImageDetail.vue:33` 只对 `image.status === 'conflict'` 显示整图冲突提示。注入原创 A 加转载 B，实跑 `{"server":"verified","verdict":"verified","candidates":[["A",false],["B",false]]}`；两原创作者时 `server:"conflict",candidates:[["A",true],["B",true]]`。 `MiscSearchPage.vue:36,234–243` 实际显示「绑定冲突：候选画师 #7、#9，已展开本组证据供人工判断」。`524-misc-search-conflict-authority.test.js` 红 **1／4** → 绿 **5／0**。 |
| **F04 · 未闭合** | G547 第 1–3 段约束跨会话只留未决／未完成。恢复首帧已修：`MiscSearchPage.vue:157–162` → `misc-search-api.js:36–39` → `routes.js:26–31` → `wiring/misc-search.js:68–82`。HTTP 核实混合批次 `verified:0,pending:1,groups:0`；已返回文件的 closed 批次 `canContinue:true,canRestore:true,picked:2,failed:["c.png"]`。 `526-restore-mode.test.js` 红 **1／2** → 绿 **3／0**。然而从恢复页点「继续反查」，实际 SFC `:214–217` 省略恢复范围并按完整批次回读，探针 `{"previouslyRestoredPending":["b.png"],"usedRestore":false,"verified":["a.png","b.png"]}`，其中 `a.png` 是上次会话的已决行，未查询，仅被重新展示。续跑需保留恢复范围与本会话新增结果边界。 |
| **F06 · 未闭合** | G546 第 2、3 段要求按稳定身份定位或如实反馈。 `view-artist.js:12–15,25,36–41` 保留 `Y:777`，`open-artist.js:6–15` 写点击的画师 ID。原 UID+名称双命中修好，探针 `selected:1,uidHits:[1],nameHits:[2],focused:[1]`。但 `ArtistPanel.vue:342–365` 未消费点击 ID，目标不在当前侧栏快照且同词命中另一人时，实际走名字单命中分支：`{"selected":1,"term":"Y:777","uidHits":[],"nameHits":[2],"focused":[2],"feedback":"","emptyState":"ready"}`。这是静默定位到另一位。 `525-artist-focus.test.js` 红 **1／3** → 绿 **4／0**，缺该消费反例。 |
| **F08 · 闭合** | `repository.js:45–70` 四个助手为词法局部；`rg -n '\b(transaction|batchRow|decisionRows|requireWritable)\b' src/server/misc-search src/server/wiring/misc-search.js tests/unit/misc-search tests/integration/misc-search` 只命中仓库内部与公开面用例；运行探针得到 `F08 four private []`。 `526-repository-surface.test.js` 红 **0／1** → 绿 **1／0**。 |
| **N01 · 消解** | 两件 `src/shared/misc-search-sources.{js,json}` 活文件 mtime 均为 2026-11-22 16:09:57，与 r10 记录一致，和 r2 副本 SHA 逐字节相同。JS 796 B／`665955f352062b67…`，JSON 163 B／`0a50e31bfeeb9a04…`。r2 副本 JSON 的 mtime 因彼时变异还原而较晚，内容一致。 `sources.js:5–9`、`result-model.js:15,59–69` 只消费该目录投影；`node --test tests/unit/misc-search/522-single-source-catalog.test.js` 实跑 **2／0**。 |

## §2 新增缺陷

- **N02 · r8 改动越界。** `D:/tmp/b09r8.md:18` 及其正文 `D:/tmp/body-b09-r8.md:5` 都没有 `src/web/artist-panel/**` 或该 SFC 的单文件授权。正文新增 `src/shared/**` 只解决 N01。独立 `compare.py` 按实际派单 MUTATE 匹配，输出 `actual dispatch outside scope: ['src/web/artist-panel/ArtistPanel.vue']`。该文件 r2 `52484b8c7610c0a3…` → r3 `af51e6965bd5d265…`，内容改动在 `:342–365`。发布前需由派单明确承接这个共享侧栏变更。
- **N03 · 普通侧栏搜索空态回归。** 成功的本地查询返回零条时，`ArtistPanel.vue:365` 将定位反馈写入 `searchError`，`:170–175` 将其解释为读取错误。 `PanelList.vue:42–46` 和 `EmptyState.vue:6–19,47–49` 因而显示「重试」，丢掉「清空搜索」。G-CAND-530（原件 4651–4655）要求区分正常无匹配与真实读取失败。 `node D:/tmp/b09-second-r3-independent/ordinary-search.mjs` 对同一 HTTP 200 空结果驱动两版组件方法，r2 `{"state":"ready","feedback":""}` → r3 `{"state":"error","feedback":"没有命中任何画师"}`。这是独立于 F06 错滚的普通搜索路径回归。

F04 的旧结果在继续后重现和 F06 的错滚，已分别计入原 F04、F06。此处不重复计数。

### 五项最高要求

| 项 | 判定 |
|---|---|
| 1 功能完整 | **FAIL**。本域 522–526 有定向可运行证据，F04、F06 尚未闭合，并引入 N03。 |
| 2 模块化 | **PASS**。下列四子条与 20 KB 按本轮改动面通过。N02 独立判范围。 |
| 3 禁止补丁套补丁 | **FAIL**。恢复限制只在首页读取时临时投影，正常继续立刻绕回旧会话完整历史。F02 冲突判级已统一，未引入第二套路由注册或候选核实。 |
| 4 禁止给不存在的东西加判定 | **PASS**。原仓库四个助手已私有化，恢复新方法有消费者。测试专用旧辅助函数的生产消费变化见 §3。 |
| 5 修改空间 | **FAIL**。定位提示写入读失败字段，正常无匹配也改变空态及操作（N03）。三站、冲突与再查事实的单一表示通过。 |

### 模块化四子条

1. **接口依赖通过。** `routes.js:26–31` 只解析现有 HTTP 参数并调用域，`wiring/misc-search.js:26–29,68–82` 注入哈希读面和装配恢复结果，仓库触及数据库公开事务接口及本域纯判定。Web 仍走同源 API、结果模型与既有侧栏接口。未发现反向或深引用。
2. **单一职责共灭通过。** 移走杂图恢复规则，`restore-plan.js` 的逐图判定与批次聚合一起失效，仓库的恢复集合和发现投影失去输入，逐图推进仍用 `planQuery`。移走持久化，仓库已决/未决行、计数、世代和恢复读写共灭，主要消费者为 wiring 与 SQLite 用例。移走结果页的数据投影，`result-model.js` 的区、行、候选标签与行动一起失效，消费方为页面及相关用例。移走结果页的读接口与用户交互，API、SFC 的恢复刷新、冲突展示同时失去对应消费者。移走侧栏检索定位，`ArtistPanel.vue` 改动段的滚动和反馈一起失效，调用方为同组件 `applySearch` 与 525 用例。F06／N03 属定位条件和反馈语义错误。
3. **组合通过。** `rg -n '\bextends\b' src/server/misc-search src/server/wiring/misc-search.js src/web/misc-search src/web/artist-panel/ArtistPanel.vue` 零命中。变更走对象调用、函数注入和组件绑定。
4. **状态纪律通过。** 归属快照 `modules=274 seq=50/5 missing=0 state=0`。 `disputeNote` 为组件实例局部状态，`RESTORED` 私有集合仅查读，SQLite 仍由仓库持有状态。侧栏读现有 shell 会话态，新增逻辑未引入模块级可变写者。

## §3 观察

- **定向。** `$files=@(rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'); node --test --test-timeout=60000 @files` 实跑 **88/88，0 fail**。把 `rg --files tests/unit/web -g '52[2-6]-*.test.js'` 的文件加入同一列表，共 29 件，实跑 **133/133，0 fail**。F05 的晚到写回、N5 的再查权威现有用例在该绿态内。
- **全量。** 裸 `node --test` 实跑 **1498 tests／1497 pass／0 fail／1 skipped**，退出 0。与 r2 同口径 1475 条比 +23，B09 定向 +13，其余净增 +10，快照对照可见并行 B06 增加用例。r10 的 1377 使用 unit/integration glob，收集范围不同。
- **体积与校验。** `Get-ChildItem src,tests -Recurse -File` 按钩子规定的 11 类代码扩展名过滤 `Length -gt 20000` → **CODE_COUNT=0**。本轮侧栏 19926 B。需求包 `PASS_PACKAGE_CHECKS_ONLY`，校验器末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B09`、`PASS ZERO-READER keys=1267`。批次表仍 `SKIP T6 无 fill.json`，未做 G 终态勾选。
- **生产消费观察。** `rg -n 'batchNeedsRestore' src tests` 仅见 `restore-plan.js:19` 和 `526-restore-plan.test.js` 的直接调用。该导出随 r8 改为测试专用，区别于 F08 已移除的四个无外部调用仓库方法，按测试消费者口径观察登记。
- **终局闸条件未满足。** F04／F06／N02／N03 四个实质阻断仍在。累计变更含新文件、恢复参数和公开调用面，`ledger/README.md:130` 的 I4 要求终局全量。按本单范围仅运行单元／集成、局部真实 HTTP 与组件方法探针，未运行构建或浏览器 e2e。仓库写入限本报告，候选清单复核漂移 0。

计数为 F02、F08 与 N01 消解三项通过，F04、F06 与新增 N02、N03 四项阻断。

B09_BUILD_REVIEW_SECOND: PASS 3 / FAIL 4
