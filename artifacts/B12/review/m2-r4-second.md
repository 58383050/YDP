M2_R4_SECOND: FAIL

## 五项判定表

| seq | 原件 | 判定 | 可运行证据 |
|---|---|---|---|
| 832 | PF-004 | 未闭合 | 第二个目标目录预先被占用的原反例已通过。第二个旧目录事先缺失时仍发生同样的半批搬移，见 F-01。 |
| 833 | PF-005 | 已闭合 | `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:79,217,246`。无关审计证据获 400、事项留 open、绑定及 applied 记录均无写入。D 标签确认后撤销恢复两名画师的绑定集合。两条路径分别回退均变红。 |
| 884 | PF-056 | 未闭合 | IDAT 损坏重建、正常态健康缓存命中都通过。导入等待时已落盘的健康缓存从 200 变 404，见 F-02。 |
| 907 | PF-079 | 未闭合 | 同一下载域实例内首次 429 后保留 `force`，原图字节保留，卡片和详情均能发出重下意图。换成应用启动时的新下载域后，持久等待记录被消费但重下任务未建立，见 F-03。 |
| 945 | PF-117 | 未闭合 | 批量 POST 可恢复真实人工停用，永久注销待确认保持原身份状态。真实人工停用数据进来源管理后仍显示「正常」且没有复查按钮，见 F-04。 |

### 阻断复现

以下探针位于 `D:/tmp/b12-m2-r4-second/variant`。在该目录运行 `node --test --test-concurrency=1 --test-reporter=tap <探针>`。联合运行退出 1，TAP 为 `# tests 4 / # pass 0 / # fail 4 / # skipped 0`，末行 `# duration_ms 8659.5607`。候选测试与附加探针分别存放，探针不参加全量门禁。

| 编号与类别 | 生产路径 | 探针与实测 |
|---|---|---|
| F-01 · 真实运行故障／批量改名原子性 | `src/server/http/routes.js:90–101` 先预检目标再顺序搬盘，`src/server/library/renamer.js:35–53` 不会执行后续文件操作，`:69–88,114–141` 的回退范围只覆盖当前一个画师。后一个画师失败后设置事务回滚，前一个已完成的目录移动留在磁盘。 | `tests/unit/b12/832-missing-source.test.mjs`。保留两画师及真实 SQLite，第二个旧目录在保存前已经缺失，目标空闲。输出 `ENOENT ... scandir ... other-old`，库中首个画师 `name=旧名 stored=旧名`，磁盘 `dirs=["occupied-target","新标准名"] oldPathExists=false`，`not ok 4`。这是原阻断同一路径上的半批搬移。 |
| F-02 · 跨层回归／健康封面 | `src/server/cover/routes.js:33–43 → src/server/cover/generator.js:196–210`。r4 在读取健康缓存之前判断导入等待并直接返回不可用。导入等待只须阻止新生成，原有 GET 在等待期间仍能读缓存。 | `tests/integration/b12/884-import-hit.test.mjs`。真实 HTTP、磁盘缓存和 Sharp。先正常生成，切换导入等待后再 GET，当前 `importPending=true http=404 fullyDecodes=false sourceFetches=1`，`not ok 1`。只换回整改前生成器后同一探针得 `http=200 fullyDecodes=true sourceFetches=1`，`# pass 1 / # fail 0`。 |
| F-03 · 需求缺失／持久重下意图 | `src/server/download/deferred-request.js:9,28,48–56` 把 `force` 单独存于工厂实例内的集合。 `src/server/download/repository.js:250–294` 持久化记录没有该字段。 `src/server/main.js:394 → src/server/download/domain.js:127–130` 启动后恢复队列，随后走普通 `local_complete`，并由 `src/server/download/service.js:236` 删除等待记录。 | `tests/integration/b12/907-restart-force.test.mjs`。真实 429 请求、SQLite、原图和两个生产下载域实例。让旧实例停止准入后，用同一库构造并启动新实例。限流解除后输出 `waiting=false tasks=1 originalIntact=true`，期望 2，`not ok 2`。该探针重建下载域并调用生产 `start()`，未启动第二个 OS 进程。 |
| F-04 · 跨层契约／人工停用入口 | `src/server/account-health/routes.js:29–65` 的人工停用写健康状态。 `src/server/artist-panel/query.js:34–50 → src/web/App.vue:43–49 → src/web/artist-panel/SourceManagerModal.vue:26,38–50` 同时传递身份状态和健康状态，模态却仅根据身份状态显示「归档／复查」。 `src/server/http/routes.js:187–196` 的复查资格则依赖健康 `disabled`。 | `tests/integration/b12/945-real-panel.test.mjs`。真实停用 POST 和 GET `/api/artist-panel`，将实际响应交给生产 SFC 渲染。人工停用 94501 得 `identity=active health=disabled displayed=正常 review=0`；永久注销已归档对照 94502 得 `identity=archived health=active displayed=已归档 review=1`，其端点会返回 `checked=0`。`not ok 3`。单账号 HTTP 可用与归档身份夹具下按钮不直写 PATCH 的绿态均保留。 |

## 门禁（报告值与实测值）

在 `D:/tmp/b12-m2-r4-second/candidate` 中执行，依赖为本机已装版本。副本包含当前未提交源码与用例，排除了运行数据、构建产物和历史测试快照。复制后对 `src/tests/tools/ledger` 的 1,317 个输入逐个和工作区比对，清单 SHA-256 为 `89c4152b6fb8d347b9fc515f266a9ce9595039588efbc4c4b7e774364313fc49`。五项当前定向用例加 783 共 `# tests 28 / # pass 28 / # fail 0 / # skipped 0`，末行 `# duration_ms 9223.1278`。

| 命令 | 整改报告值 | 独立实测 |
|---|---|---|
| `node --test --test-concurrency=1 --test-reporter=tap` | tests 2292 / pass 2291 / fail 0 / skipped 1 | exit 0，`# tests 2201 / # pass 2200 / # fail 0 / # skipped 1`，末行 `# duration_ms 357651.5042`。跳过项为候选端口全部被占用时无法构造监听失败场景。见 `D:/tmp/b12-m2-r4-second/full.tap`。 |
| `npm.cmd run build` | exit 0 | exit 0，`✓ built in 19.27s` |
| `Get-ChildItem src,tests -Recurse -File`，按 12 个代码后缀筛选 | `SCANNED=1233 CODE_COUNT=0` | `SCANNED=1233 CODE_COUNT=0 MAX=19912`，扩至 `tools` 为 1256 件，仍为 0 |
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | PASS BATCH-TABLE B12 | exit 0，`PASS BATCH-TABLE B12` |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=1755 | exit 0，`PASS ZERO-READER keys=1755` |
| `node tools/export-contract.mjs --seqs 832,833,884,907,945 --out D:/tmp/b12-m2-r4-second-contract.json` | modules=434 seq=251/5 missing=0 state=20 | exit 0，`SNAPSHOT modules=434 seq=251/5 missing=0 state=20` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 未列 | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，`files=102 G=536 nonG=572` |

## 重犯注入证据

以相同的 r4 用例先测整改前源码，再在 r4 副本上逐次仅回退一个行为。整改前源码来自上一轮二审固定的 `D:/tmp/b12-closeout-253c05fa/final-candidate/src`。每次注入后恢复该文件的原字节。命令为 `node --test --test-concurrency=1 --test-reporter=tap <用例>`。逐次日志及精确变更可由 `D:/tmp/b12-m2-r4-second/mutate.py` 和同目录的 `before-*.tap`、`mut-*.tap` 查验。

| seq | r4 用例路径 | 整改前实测 | 单点注入和实测 |
|---|---|---|---|
| 832 | `tests/unit/b12/832-name-order-atomic.test.mjs` | exit 1，`not ok 1`，`# fail 1`。盘上出现首位画师的新目录。 | 只跳过 `http/routes.js:94` 批次预检。exit 1，`not ok 1`，`# fail 1`，末行 `# duration_ms 662.5213`。 |
| 833 | `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs` | exit 1，`not ok 2,11,12`，`# fail 3`。无关证据得到 200，D 标签撤销后旧侧绑定少一条。 | 证据闸允许该审计 `marker` 后，`not ok 2`，实际 200、期望 400，`# fail 1`，末行 `1411.0875 ms`。另仅换回撤销模块的旧绑定恢复范围，`not ok 11,12`，期望绑定数 2、实际 1，`# fail 2`，末行 `1353.0474 ms`。两次 exit 1。 |
| 884 | `tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs` | exit 1，`not ok 2`，`# fail 1`。返回字节无法完整解码。 | 只移除 `generator.js:64` 的 `{ full: true }`，实际完整解码为 false。exit 1，`not ok 2`，`# fail 1`，末行 `600.2591 ms`。 |
| 907 | `tests/integration/b12/907-deferred-force.test.mjs`、`tests/unit/b12/907-ui-redownload-entry.test.mjs` | 429 用例 exit 1，`not ok 1`，任务 1、期望 2。 | 消费等待行时只传原 `row`，exit 1，`not ok 1`，任务 1、期望 2，`# fail 1`，末行 `3723.2518 ms`。单独将卡片「重下」点击改发普通意图，exit 1，`not ok 2`，四条 UI 用例中该条失败，末行 `257.0094 ms`。 |
| 945 | `tests/integration/b12/945-archived-account-review.test.mjs`、`tests/unit/b12/945-ui-review-entry.test.mjs` | exit 1，`not ok 1,2`，`# fail 2`。真实人工停用仍为 disabled，归档 UI 无复查按钮。 | 仅将批量筛选改回身份 archived，人工停用实际 disabled、期望 active，`# fail 1`，末行 `826.548 ms`。仅将归档按钮的请求改回 PATCH active，UI 测得 PATCH 而非 POST，`# fail 1`，末行 `211.7829 ms`。两次 exit 1。 |

## 结构与越界

- **继承及状态**。r4 实际改动无新增 `extends` 或模块级可变状态。归属快照命中 `src/server/http/routes.js:116 @state-holder archived-review`，读写在同一装配闭包 `:117,141–149`。`src/server/download/deferred-request.js:6–56` 的 `forced` 随工厂实例生灭，读写在闭包内。该事实符合模块级状态边界，但同一份持久等待意图被拆成 SQLite 行和仅内存的 `force`，重启丢失已计 F-03。
- **职责与接口**。833 的证据闸仍由审核决策调用，归属恢复复用撤销已有的绑定写面。884 按实际调用共用 `readUsableCache`，`getCover` 的移动引入 F-02。832 由身份域产生名称变更清单，磁盘变更留在改名器，HTTP 装配逐项调用导致 F-01。945 的生产结果不再输出 `recordWrites`，复查经健康域 `deliverResult` 和身份域 `applyAccountChange`。前端与后端对复查资格使用了不同状态，已计 F-04。未发现新增深引用私有字段、后置迁移或另起写入端点绕过原归属决策。
- **783 相邻用例**。`tests/integration/import/783-cover-drain.test.js:17` 相对原桩仅在保存条目时增加 `entry.bytes ?? image`。生产写缓存的 `src/server/cover/generator.js:114–120` 恒传 `produced.bytes`。保留 r4 生产代码，仅换回整改前原桩独立复跑，`# pass 1 / # fail 0`，末行 `# duration_ms 422.6388`。生产代码没有为旧桩补字节的分支。
- **11 月 28 日的未提交差异**。下列文件随未提交工作区进入全量门禁。逐文件 SHA-256 与整改前固定副本一致。时间为本机 UTC+08:00。设置路由和来源优先级是 832 的真实直接调用方，按候选原样参加测试；五项单点回退和 F-01～F-04 复现无需改动这些旧差异，故不把它们归为 r4 新改动。

| 文件 | mtime（2026-11-28 UTC+08:00） |
|---|---|
| `src/server/settings/routes.js` | 16:09:31.051 |
| `src/server/settings/preference-package.js` | 15:49:12.643 |
| `src/server/platform/priority.js` | 15:49:05.784 |
| `src/shared/hotkey-bindings.js` | 15:37:44.295 |
| `src/web/shell/SettingsDrawer.vue` | 16:09:52.376 |
| `src/web/shell/PreferencePackagePanel.vue` | 15:29:52.994 |
| `src/web/shell/hotkeys.js` | 16:24:11.637 |
| `src/web/shell/preference-refresh.js` | 12:23:24.769 |
| `src/web/shell/store.js` | 12:23:52.150 |
| `src/web/shell/theme-state.js` | 15:36:13.300 |
| `src/web/shell/settings-extension/SourcePrioritySection.vue` | 16:10:00.748 |

收尾比对 `src/tests/tools/ledger` 共 1,317 个输入，新增、删除及字节漂移均为 0。`fill.json`、`rule-table.md` 与起审副本字节一致。`debt.md` 和 `rulings.md` 的工作区版本在审查期间发生外部变化，mtime 分别为 00:47:16.436、00:43:44.527。四个账目文件均无本席写入，实测使用固定副本。

## WARNING 清单

- W-01 · 783 整改报告称原桩只给元数据。原桩实际直接保存传入条目，r4 与原桩组合实测仍通过。报告所述中间失败无法据当前两份候选归因给原桩。
- W-02 · `src/server/cover/generator.js:94,210` 使用同一个可用性判定，普通健康缓存命中仍会读取及完整解码两次。「命中在途共享时才回读」的注释与 `:207–210` 的无条件成功回读不符。可见封面回归单列 F-02。
- W-03 · 构建 exit 0，Vite 报压缩产物 chunk 大于 500 kB。这条提示与源码单文件门禁分别计量。
- W-04 · `src/server/http/routes.js:90–92` 的当前名再过滤由 `src/server/identity/names.js:25–38` 已保证，结果恒为同一批画师。这个重复判断未改变本轮已实测行为。
- W-05 · 独立 Node 全量比整改报告少 91 条。实测覆盖固定副本内全部自动发现的当前测试，候选报告没有附原始 TAP 或测试发现清单，差额的具体来源未核定。以本轮实测计数为准。

M2_R4_SECOND_END: closed=1/5 fail=4 warn=5
