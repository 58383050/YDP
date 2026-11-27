# B09 施工二审增量 r2

## §0 对象与指纹

当前二审会话续轮，范围 seq 522–526。基线为本席二审 r1 的 `D:/tmp/b09-second-r1-independent/{src,tests}`，取证副本为 `D:/tmp/b09-second-r2-independent/{src,tests}`。两套新工程副本按路径、字节、SHA-256 对比。

- 候选清单 `D:/tmp/b09-second-r2-independent/manifest.tsv`，覆盖准许范围、两件 B09 共享目录和迁移 020。**56 文件／清单 6389 B／SHA-256 `2ca0571f2f37ad5a7a7b5f1e3fb231e46e2055cb7b60e85d9ecf6d0a516dfdb3`**。
- `python -B D:/tmp/b09-second-r2-independent/compare.py` 发现白名单内 47 件变化，外部另有两件可明确归属 B09 的共享来源文件。 `src/server/main.js` 与 `src/server/http/routes.js` 也有差异，逐段 diff 仅增加 B06 下载装配，B09 原接线不变。迁移 `020_misc_search.sql` 与 r1 完全同字节，SHA-256 `b286d6feb085403f1fb1f30964fdf26ffc72b5bc9d31e49659273eec14ae43a6`。
- 一审 r9 的 r7b 冻结表四件均独立核对一致：`advance-plan.js` 1554 B／`f260f386…`，`repository.js` 10427 B／`c0070dde…`，`wiring/misc-search.js` 4762 B／`09d4d951…`，`526-query-authority.test.js` 6026 B／`b939fdc6…`。

## §1 F01—F10 逐条判定

按原件 `G_CURRENT_EFFECTIVE_CLEAN.json` 中 G545／G546／G547 的对应原文判定。下列命令从仓库根运行，除注明副本命令。F04 按 r1 的「可发现、恢复与继续」复核，也纳入用户本轮指定的关闭交错。F05 单独核晚到结果。

| 项 | 判定与运行证据 |
|---|---|
| **F01 · 逐图缩略图** | **闭合。** `MiscImageRow.vue` 与 `MiscImageDetail.vue:6` 均挂同一 `MiscThumb.vue:5–14,29–32`，以批次和当前图的 ID 调 `thumbUrlOf`；加载失败显示明确占位。后端 `routes.js:30–45` → `wiring/misc-search.js:81–86` → `repository.js:153–154` 限定批次和图 ID，再由 `image-bytes.js:31–42` 读原图。 `node --test tests/integration/misc-search/526-batch-persist.test.js` 中两条 524 HTTP 断言通过，覆盖逐图字节与类型、跨批次、缺文件及 415。 `node --test tests/unit/web/524-misc-search-page-wiring.test.js` 校验真实 img 与行/详情接线。 |
| **F02 · 候选与冲突证据** | **未闭合。** `MiscImageDetail.vue:19–30` 以及 `MiscUndecidedZone.vue` 实际消费候选列表，`MiscCandidateList.vue:4–29` 渲染每条来源、链接、作者。未核实条目走 `result-model.js:53–55,108–110` → `MiscSearchPage.vue:236` → 既有侧栏，完整确认仍依赖 @B03 seq 505。阻断在冲突事实：`result-model.js:24–41` 以所有候选作者 ID 重算冲突，与服务端 `verify.js:26–37` 的核实级候选规则不一致。独立探针吐出 `{"server":"verified","verdict":"verified","web":true,"candidates":[["A",true],["B",true]]}`，详情还明示「未指认任何一位」（`:33–34`）。身份绑定冲突的 `target.candidates=[7,9]` 传到页面却无人读取，点击只展开作品候选（`MiscSearchPage.vue:228–233`）。 |
| **F03 · 来源限定分组键** | **闭合。** `group-results.js:7–18` 以来源加稳定 ID 建组，`view.js:49` 透传，`result-model.js:117` 映射为 `rowKey`，`MiscGroupPanel.vue:10,22,39` 与 `MiscSearchPage.vue:162–165` 共用该键。 `node --test tests/unit/web/524-misc-search-page-wiring.test.js` 的同 ID 两来源反例通过，两个键与展开值互不影响。 |
| **F04 · 未决恢复与继续** | **未闭合。** `MiscSearchPage.vue:148–159` 有浏览器重新挂载的发现入口，`page-restore.js:4–6` 选待恢复批次；`526-batch-continue.test.js` 的真实 SQLite 重开和 HTTP 继续用例绿。显式关闭交错确实只留未决（F05）。但实际跨会话回读混合 open 批次时仍返回已核实行（`wiring/misc-search.js:55–75`），探针 `{"batch":1,"canRestore":true,"verified":1,"pending":1,"groups":1}`。文件曾缺失且已原样返回、属于继续可处理的 closed 批次，被 `restore-plan.js:10–13` 排除。探针 `{"status":"closed","canContinue":true,"canRestore":false,"listedCanRestore":false,"picked":1,"target":2}`；若只有目标批次则打开为空。G547 第 1、3 段按真实未决及中断任务恢复；保存且当前可继续的图不能从用户入口消失。 |
| **F05 · 关闭后拒绝旧查询写回** | **闭合。** `advance.js:26–27,55–75` 捕获批次世代；`repository.js:95–99,135–145,165–189,201–212` 写入前校验开放及世代，并原子关闭/清理。 `node --test tests/integration/misc-search/526-batch-persist.test.js` 的两条晚到用例绿。独立 SQLite 双连接探针：`closedVerified:0, closedPending:2, processed:1, late:{ok:false,message:"batch_closed",status:400}, finalGroups:["good"]`。重开继续后旧结果仍被拒，新结果保留。 |
| **F06 · 真实定位与来源限定** | **未闭合。** `view-artist.js:12–15,25,36–41` 保留 `Y:777`，`open-artist.js:6–27` 令面板挂载恢复检索，简单路径会进既有单命中定位。现有 `ArtistPanel.vue:318–343` 合并名字查询与 UID 命中，未以点击携带的稳定 ID 定位，也未在零/多命中或目标不可见时反馈。独立探针用真实 SQLite 画师读面和原组件检索方法，得到 `{"target":1,"term":"Y:777","uidHits":[1],"nameHits":[2],"merged":[2,1],"focus":[],"feedback":""}`。现有 525 Web 会话态断言全绿，未覆盖该消费端。 |
| **F07 · wiring / 推进共灭** | **闭合。** `wiring/misc-search.js:24–43,61–63` 仅装配推进输入与调用，真实文件读、查询、判决分流和写回在 `advance.js:23–81`。 `rg -n 'createAdvance|advanceBatch\(' src/server/misc-search src/server/wiring/misc-search.js` 的生产构造/调用唯一，`526-query-authority.test.js` 实证读面和推进经同一 `advance-plan.js:18`；模块共灭详 §2。 |
| **F08 · 导出、死分支及重复根校验** | **未闭合。** `enumerate.js:12,16` 已改成私有，`routes.js:15` 只解包，非空验证只在 `enumerate.js:42`；三态不再输出 `enabled`，页面无同名死分支。 `526-batch-persist.test.js` 根路径断言和 `524-misc-search-page-wiring.test.js` 死分支断言通过。可是 `repository.js:39,67,122,142` 返回的 `transaction`、`batchRow`、`decisionRows`、`requireWritable` 均仅被本模块内部使用，原 r1 指出的问题至少保留事务公开面，并扩大到其他内部助手。 `rg -n '\b(transaction|batchRow|decisionRows|requireWritable)\b' src/server/misc-search src/server/wiring/misc-search.js tests/unit/misc-search tests/integration/misc-search` 可复核真实调用方。 |
| **F09 · 三站目录同源** | **闭合（技术判定）。** `src/shared/misc-search-sources.json:1–5` 唯一持有顺序和标签，`misc-search-sources.js:6–14` 冻结投影，`sources.js:5–9` 与 `result-model.js:15,63–68` 分别消费。 `node --test tests/unit/misc-search/522-single-source-catalog.test.js` 两条通过。该文件放置路径越界另见 N01。 |
| **F10 · 视觉继承** | **闭合（样式与模板实证）。** 冻结原件 L63 的 `#enter-masonry:hover{opacity:.8}` 对应页面与子组件的按钮悬停，整行及静态文本不再作透明度变更。L66 的 `gap:8px`、`padding:0 8px`、`padding:2px 4px`、`border-radius:4px`、28 px 控件及卡片底色 `#dcdcdc` 对应 `MiscSearchPage.vue:243–295`、`MiscImageRow.vue:29–40`、`MiscThumb.vue:42–65`、`MiscCandidateList.vue:43–61` 等；其余按 L64/L66 和基线主题取值。 `node --test tests/unit/web/524-misc-search-page-wiring.test.js tests/unit/web/524-misc-search-ui-baseline.test.js tests/unit/misc-search/522-single-source-catalog.test.js` 实跑 **9/9**。 |

独立反例：`node D:/tmp/b09-second-r2-independent/probe.mjs`，在副本使用自造图片、SQLite 和假来源。F02/F04/F06 输出复现缺陷，F05 输出证明交错通过。

## §2 新增缺陷与五项判据

### 新增阻断

- **N01 · B09 改动越出本单路径范围。** 对照 r1 副本与候选，`src/shared/misc-search-sources.js` 和 `src/shared/misc-search-sources.json` 都是新增，原 r2a 施工报告也明确列为本批交付。调用边 `sources.js:5` 与 `result-model.js:15` 证明它们属于 B09。这两件均不在本轮列明的准许路径内，因此按 §3.2 判阻断。F09 技术同源判定独立成立。
- F02 新增的二次冲突判级、F04 新恢复面的保留语义、F06 新接线消费端反例均已直接计入 F02／F04／F06。F08 剩余内部公开面计入原条目。

### 五项最高要求

| 项 | 裁定 | 证据 |
|---|---|---|
| 1 功能完整 | FAIL | 五个 seq 有运行证据，功能层仍有 F02（冲突）、F04（恢复）、F06（定位）缺陷。 @B03 seq 505 是现有流程的明确依赖。 |
| 2 模块化 | PASS | 下述四子条通过，`CODE_COUNT=0`。N01 判派单范围越界。 |
| 3 禁止补丁套补丁 | FAIL | F02 把服务端已有的冲突判定重新推导成另一结论。N5 原先的两份「要不要再查」已消除，生产只有 `advance-plan.js:18`，由推进与 `canContinue` 共用。无第二套画师注册。 |
| 4 禁止给不存在的东西加判定 | FAIL | F08 内部方法仍占公开面，`verify-readers` 全绿也不改变本项人工核对。 |
| 5 修改空间 | FAIL | 三站目录与再查决策合并成功，冲突结论仍有 F02 所示的两份表示。 |

### 模块化四子条

1. **接口依赖通过。** `main.js` → B09 wiring → repo／advance／view／图像读面；`http/routes.js` → B09 路由 → 域公开方法。Web 页面 → API／模型／子组件，侧栏交接依赖 shell 接口。共享来源由两侧单向读取。引用边与注入消费核对应实际源码，无 B09 反向或循环调用。
2. **单一职责共灭通过。** 移走 B09 域装配，wiring 交给现有 HTTP 的建批、发现、继续、读取、取图、关闭六个装配面一起消失。推进策略仍在 `advance.js`，移走「一次推进」才同时失去排序后的扫描、逐图结果分流、处理计数；它只由 wiring 装配。移走「B09 持久化与恢复读写」，仓库的批次元数据、快照、写回世代、读面投影及关闭清理共灭，由 wiring 和 DB 用例消费。移走结果页，SFC 的批次状态、分区、选图和侧栏委托共同失效，由 App 消费；拆出的 group／pending／undecided／detail／candidate／thumb／row 各自移走对应的展示时随其全部输出一起失效。 `batch-close`、`page-restore` 丢掉关闭去向、恢复目标便没有剩余输出，由页面和对应 Web 用例消费。 `view-artist` 移走三态展示，动作与提示一起失效；`open-artist` 移走侧栏交接，模式、检索、查看对象及重挂载一起失效。
3. **组合通过。** `rg -n '\bextends\b' src/server/misc-search src/server/wiring/misc-search.js src/web/misc-search src/shared/misc-search-sources.js` 无命中。新增复用走函数注入和 Vue props／事件。
4. **状态纪律通过。** `node tools/export-contract.mjs --out D:/tmp/b09-second-r2-independent/contract.json --seqs 522-526` → `modules=273 seq=46/5 missing=0 state=0`。批次世代与持久状态由 SQLite 仓库控制，源目录冻结，前端可变值为组件实例数据或经既有豁免 shell setter 写入。未发现新增模块级写者。

## §3 观察与 gate

### Gate 与观察

- **定向服务端。** 原样 `node --test --test-timeout=60000 tests/unit/misc-search tests/integration/misc-search` 在 Node v24.21.0 将目录当模块，两个入口报 `MODULE_NOT_FOUND`。以同范围文件实跑：`$files = @(rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'); node --test --test-timeout=60000 @files`，18 文件，**84/84，0 fail**。再加入 `rg --files tests/unit/web -g '52[2-6]-*.test.js'`，25 文件，**120/120，0 fail**。
- **完整 `node --test`。** 首跑 1475／1472／2／1，退出 1；留存副本独立跑 `tests/integration/server/db.test.js` 与 `tests/unit/platform/egress-whitelist.test.js` 复现两红。实因 B06 新增 `download_task`、`download_history` 未对齐表清单，且 `download/transfer.js` 当时未列出网白名单。同期 B06 修改了这两个测试，迁移归并至 021，当前同两文件实跑 6/6。工作树完整复跑 **1475／1474／0／1**，退出 0。相比 r1 1340 条总数 +135，其中 B09 定向 61→120（+59），全量其余差额 +76。两次工作树测试期间 B09 56 项 manifest 与样本一致，退出时字节差为 0。
- **定向反证。** `node D:/tmp/b09-second-r2-independent/mutations.mjs`，全部只变异副本。移除图行缩略图 F01、把组 key 降成裸 ID F03、去掉世代比较 F05、替换共享源首位 F09，均 **0 pass／1 fail → 1 pass／0 fail**。改回自造透明度 F10 得 **0 pass／2 fail → 2 pass／0 fail**。恢复原字节后指纹一致。
- **体积与校验。** `Get-ChildItem src,tests -Recurse -File` 按 11 类代码后缀过滤长度大于 20000，**CODE_COUNT=0**。B09 最大 `526-batch-persist.test.js` 19912 B。需求包 `PASS_PACKAGE_CHECKS_ONLY`。四校验器末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B09`、`PASS ZERO-READER keys=1271`。批次表仍缺 `fill.json`，五行待回填，G 终态随全工程统一复核。
- **审核资格与取证口径。** 实际累计新增文件、HTTP 接口、读面字段，触发 `ledger/README.md:130` 的 I4。本报告完成本单方向的增量复核，结论还需走全量终局闸。缩略图与视觉的证据包括真实 HTTP、模板接线与 CSS；按本单范围未运行构建或浏览器 e2e。

计数为六项原 F 闭合，四项原 F 未闭合，加一项范围阻断。

B09_BUILD_REVIEW_SECOND: PASS 6 / FAIL 5
