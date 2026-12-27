# Group 独立 L2 门禁事实报告

2026-12-26 · Group (`group/group`) · Step 23 · HEAD `f2c827dc212efe8f26f264d7725184027dacac5a` + 当前未提交 Step 23 工作区 · Node `v24.21.0` · `availableParallelism=14` · Chrome `158.0.8127.108`

## 结论

**FAIL（门禁整体未全绿；Step 23 改动面全部通过）。**

- 固定复用 `D:\tmp\r275-l2-runner`，按本轮 `artifacts/refactor/step-23/scope.txt` 12 路径增量同步：`checked=12 / copied=12 / unchanged=0`，未做全量复制，未同步清单外文件；B02/B04/B07 规则表 6 个输入与源一致、只读、门禁前后未变。
- 结构门禁 `16/16` 退出 `0`；`verify-readers` 为 `PASS ZERO-READER keys=2678`；20 KB 扫描检查 `2087` 个文件、违规 `0`；隔离 `npm run build` 退出 `0`（复用现有 Rust 后端）。
- 全核默认并发全量 Node 退出 `1`：`4308 tests / 4301 pass / 6 fail / 1 skipped / 0 cancelled`，耗时 `424406 ms`。
- 6 个全核失败文件中 5 个在逐文件独立串行复跑中全部通过（`5 files / 15 tests / 15 pass`）；`tests/integration/crawl/1098-catalog-start.test.mjs` 在 5 次隔离运行（1 次全核 + 4 次独立串行）中 3 次失败、2 次通过，为可复现的共享状态/异步回填竞态失败。
- Step 23 新契约 `tests/integration/web/step23-virtual-scroll.test.mjs` 在全核中 `11/11` 通过，在独立串行隔离复跑中 `11/11` 通过（`24708 ms`）。
- `1098-catalog-start` 不属于 Step 23 改动面（本轮仅改 11 个 `src/web/*` 文件并新增 1 个 web 测试；runner 的 `src/server` 与源逐字节一致），但其失败在全量与隔离串行中均可复现。按 `docs/change-impact-rules.md` 止损线“稳定失败应保留原始输出并回到主控分流、不得写 PASS”，本轮整体判定为 **FAIL**，并保留 Step 23 改动面全绿的事实供主控分流。

## 固定隔离目录与输入

- 固定工作目录：`D:\tmp\r275-l2-runner`，复用既有目录；`reusedExistingDirectory=true`、`initializedThisRun=false`、`fullCopyPerformedThisRun=false`、`scopeOnlySync=true`、`outsideScopeSynced=false`。
- 本轮复制 12 个清单文件：`src/web/artist-panel/ArtistRow.vue`、`src/web/artist-panel/PanelList.vue`、`src/web/main.js`、`src/web/waterfall/WaterfallCard.vue`、`src/web/waterfall/WaterfallMasonry.vue`、`src/web/waterfall/WaterfallPage.vue`、`src/web/waterfall/layout-model.js`、`src/web/artist-panel/row-window.js`、`src/web/shell/dom-window.js`、`src/web/waterfall/card-plane.js`、`src/web/waterfall/grid-window.js`、`tests/integration/web/step23-virtual-scroll.test.mjs`。见 [sync.json](l2-group-20261226-173621/sync.json) 与 [candidate-hashes.json](l2-group-20261226-173621/candidate-hashes.json)。
- 同步前已核对：源与 runner 的 `src`/`tests`/`tools` 差异恰好为本轮 12 个文件（11 个 `src` 文件 + 1 个测试文件），无清单外差异。
- `node_modules` 为指向源仓库 `node_modules` 的 junction，未复制依赖。
- 隔离数据目录：`artifacts/refactor/step-23/l2-group-20261226-173621/node-data`；隔离端口：`15303`；隔离构建物：`D:\tmp\r275-l2-runner\dist\backend\r275_backend.node`。见 [isolation.json](l2-group-20261226-173621/isolation.json)。
- B02/B04/B07 的规则表与 `fill.json` 共 6 个输入均匹配源文件、保持只读，门禁前后 SHA-256 未变；本轮 `copiedThisRun=false`。

| 输入 | 字节 | SHA-256 | 只读 | 前后未变 |
| --- | ---: | --- | --- | --- |
| `artifacts/B02/rule-table.md` | 157404 | `161E6F362457C7346725F45B852E88022A63D7D92E9D3FC30411326FFADF05D8` | 是 | 是 |
| `artifacts/B02/fill.json` | 120907 | `E44C7500F9F259C262DCF172450B71FB529D34CA377E09A230BFC70B4A35CC1D` | 是 | 是 |
| `artifacts/B04/rule-table.md` | 885516 | `B27EEBC6FEB21D28D3BBE2E8B11DFE7C1036BEB73AC0455845078991D1E55249` | 是 | 是 |
| `artifacts/B04/fill.json` | 339192 | `9428FB96366391D95654EB5B35756082ED0A6F465297414F3FB87267DE1DA053` | 是 | 是 |
| `artifacts/B07/rule-table.md` | 44138 | `91CADB4EB9C4A41EF63D2521F66A9EA9C2575B49F6A20C3016AA0BDA6D4ED08B` | 是 | 是 |
| `artifacts/B07/fill.json` | 23314 | `E1008C1F31DBB8093FB1908E274F87C9856710F4364964058E52617ABD021384` | 是 | 是 |

原始记录见 [preloaded-rules.json](l2-group-20261226-173621/preloaded-rules.json) 与 [state-comparison.json](l2-group-20261226-173621/state-comparison.json)。

## 结构门禁

逐项退出码见 [structure-exits.tsv](l2-group-20261226-173621/structure-exits.tsv)，机器结果见 [structure-results.json](l2-group-20261226-173621/structure-results.json)。

| 检查 | 退出码 | 结果 |
| --- | ---: | --- |
| `git diff --check` / `git diff --cached --check` | `0 / 0` | PASS |
| 批次计划、有效排期、读者索引、决策台账、无详情壳扫描 | `0` | PASS |
| JXL 预检、gallery-dl 版本、需求包检查 | `0` | PASS |
| B02 / B04 / B07 规则表检查 | `0 / 0 / 0` | PASS |
| 20 KB 代码扫描 | `0` | PASS，`checked=2087`、`limit=20000`、`violations=0` |
| `export-contract` | `0` | PASS，`modules=626 seq=421/30 missing=2`（missing seq 124,125） |
| 隔离 `npm run build` | `0` | PASS，耗时 `17070 ms` |

关键原始输出：

- `verify-readers`：`PASS ZERO-READER keys=2678`。见 [verify-readers.log](l2-group-20261226-173621/logs/verify-readers.log)。
- 20 KB 扫描：`{"checked":2087,"limit":20000,"violations":[]}`。见 [code-size.log](l2-group-20261226-173621/logs/code-size.log)。
- 隔离构建：`node tools/build-backend.mjs --if-needed && vite build` 退出 `0`；日志记录 `Reusing current Rust backend`、`vite v5.4.21`。构建产物 `4419584` 字节，SHA-256 `78C7F842BC5C4F257ACD01ABE3AD2B17971071B2EE3CFFBC4DC6E7AC1AE64FBF`。见 [build.log](l2-group-20261226-173621/logs/build.log)。
- 范围机械扫描：12 个 scope 文件均 `<= 20000` 字节（最大 `WaterfallPage.vue` `19711` 字节）；scope 文件及新增 diff 行中未出现 `extends`。

## 全核全量 Node

有效执行命令未设置 `--test-concurrency`：

```text
node --test "tests/**/*.test.js" "tests/**/*.test.mjs"
```

- 工作目录：`D:\tmp\r275-l2-runner`
- 并发：Node 默认（`node-default`），`availableParallelism=14`
- 隔离端口：`15303`；数据目录：`artifacts/refactor/step-23/l2-group-20261226-173621/node-run-r1/node-data`
- 退出码：`1`
- 计数：`4308 tests / 4301 pass / 6 fail / 1 skipped / 0 cancelled`
- 耗时：`424406 ms`
- 原始日志：[node-test-full-r1.log](l2-group-20261226-173621/node-test-full-r1.log)
- 机器结果：[node-test-exit-r1.json](l2-group-20261226-173621/node-test-exit-r1.json)

6 个全核失败文件及失败事实：

1. `tests/integration/b03/perf-step25-red.test.js` — `P25-01 desktop target to rendered waterfall and concurrent startup probes`，断言 `shortcut target to decoded first cover` 为 `false`（启动/封面时序）。
2. `tests/integration/b12/862-no-daily-global-round.test.mjs` — `862 启动只登记一次增量轮，不注册每日全局新一轮定时器`，期望一条 `incremental` 轮，实际为 `[]`（启动轮共享状态/时序）。
3. `tests/integration/crawl/1098-catalog-start.test.mjs` — `594/617/625 source binding and production rescan persist a multi-page Danbooru catalog`，断言 `requests.length === 0` 失败（实际 `1`），位置 `1098-catalog-start.test.mjs:66`。
4. `tests/integration/image/80-static-jxl-chain.test.js` — `80 解码器存在时坏字节归入不可解码：完整图 200，截断图 502`，截断图实际返回 `200`，期望 `502`。
5. `tests/integration/notifications/1054-unclassified-causes.test.mjs` — `1054 同画师未分类失败：相同原因合并，不同原因分卡且目标各取最新`，断言 `cards.length === 2` 失败（实际 `0`）。
6. `tests/unit/perf/panel-and-notifications-read-perf.test.mjs` — `guardrail: panel and notification polling stay fast across unchanged and unrelated-write polls while reflecting mutations immediately`，断言 `5 unchanged failures() polls took 138.6ms (expected < 60ms)`。

唯一跳过项为既有 `504 real X cookie through encrypted storage and native worker`，不计作通过。

Step 23 新契约 `tests/integration/web/step23-virtual-scroll.test.mjs` 的 11 个测试在全核日志中均以 `✔` 通过（其中 `masonry` 海量滚动用例在全核负载下耗时 `55870.116ms`，仍通过）：

- `664/746 masonry · 海量作品双向滚动，卡片和占位节点总量有界`
- `664/746 justified · 海量作品双向滚动，卡片和占位节点总量有界`
- `85/122/506 画师轨道、跨窗口 Shift 连选和勾选回显`
- `650/651 屏外锚点恢复，调整窗口后仍能浏览同一件作品`
- `646/690/707/750 单独查看画师、封面、详情和连续翻页`
- `72/508 变高行展开、滚出、返回和收起均保留正确高度和状态`
- `646/701/746 同作品不同页独立旋转，滚回后恢复，缓冲卡不抢读`
- `122/1007 快速定位轨道仅改变列表位置，回到顶部仍是原顺序`
- `746/750 前一个画师的封面请求挂起时仍可切换、出图和打开详情`
- `532/656 masonry · 分页追加与整批输入的末行尺寸、间距和总高度一致`
- `532/656 justified · 分页追加与整批输入的末行尺寸、间距和总高度一致`

## 串行隔离复跑

仅对上述 6 个全核失败文件逐文件执行 `node --test --test-concurrency=1 <file>`，每个文件使用独立数据目录与独立空闲端口。汇总见 [serial-recheck-failed-6/summary.json](l2-group-20261226-173621/serial-recheck-failed-6/summary.json)。

| 文件 | tests | pass | fail | 耗时 | 端口 | 结果 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `tests/integration/b03/perf-step25-red.test.js` | 8 | 8 | 0 | 6478 ms | `15329` | PASS |
| `tests/integration/b12/862-no-daily-global-round.test.mjs` | 1 | 1 | 0 | 1804 ms | `15291` | PASS |
| `tests/integration/crawl/1098-catalog-start.test.mjs` | 7 | 6 | 1 | 37215 ms | `15334` | FAIL |
| `tests/integration/image/80-static-jxl-chain.test.js` | 3 | 3 | 0 | 6023 ms | `15251` | PASS |
| `tests/integration/notifications/1054-unclassified-causes.test.mjs` | 1 | 1 | 0 | 2259 ms | `15415` | PASS |
| `tests/unit/perf/panel-and-notifications-read-perf.test.mjs` | 2 | 2 | 0 | 1358 ms | `15309` | PASS |
| **合计** | **22** | **21** | **1** | | | **FAIL** |

`1098-catalog-start.test.mjs` 另用全新数据目录和独立空闲端口补跑 3 次，连同全核与首次串行共 5 次隔离运行：

| 运行 | 结果 | tests | pass | fail | 耗时 | 端口 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 全核 `r1` | FAIL | 7 | 6 | 1 | — | `15303` |
| 串行 `failed-6` | FAIL | 7 | 6 | 1 | 37215 ms | `15334` |
| 串行 `1098-r2` | FAIL | 7 | 6 | 1 | 36861 ms | `15326` |
| 串行 `1098-r3` | PASS | 7 | 7 | 0 | 37490 ms | `15297` |
| 串行 `1098-r4` | PASS | 7 | 7 | 0 | 37271 ms | `15351` |

失败事实：`tests/integration/crawl/1098-catalog-start.test.mjs:66` 的 `assert.equal(requests.length, 0)` 实际为 `1`。该断言位于 `POST /api/crawl/rescan` 对 `pending_identity` 画师返回 `400` 之后，用于确认 rescan 未触发抓取；但此前第 63 行 `PUT /api/platform/ports/7907/account` 已绑定账号与凭据，异步回填/启动轮会向 fixture `origin` 发出请求，与断言形成竞态。该测试为已知共享状态敏感用例（`artifacts/refactor/step-11-15/group-l2-recheck-report.md` 已记录同类全核失败）。本轮 Step 23 未修改任何 `src/server` 文件，runner 的 `src/server` 与源逐字节一致；该失败不在 Step 23 影响闭包内。

汇总见 [serial-recheck-1098-r2/summary.json](l2-group-20261226-173621/serial-recheck-1098-r2/summary.json)、[serial-recheck-1098-r3/summary.json](l2-group-20261226-173621/serial-recheck-1098-r3/summary.json)、[serial-recheck-1098-r4/summary.json](l2-group-20261226-173621/serial-recheck-1098-r4/summary.json)。

Step 23 新契约另以独立数据目录与空闲端口 `15265` 串行复跑一次：`11 tests / 11 pass / 0 fail`，耗时 `24708 ms`。见 [serial-recheck-step23-contract/summary.json](l2-group-20261226-173621/serial-recheck-step23-contract/summary.json)。

## 边界核对

- `.data/r275.db`：门禁前后字节数 `8773267456`、mtime/ctime 完全一致；门禁脚本未打开或写入该数据库。
- 生产端口 `3001`：门禁前后均无监听，未启动、停止或重启生产服务。
- 隔离端口 `15303`、验证端口范围 `15199–15498` 门禁后均无监听；无残留 Node runner 进程。见 [poststate-validation-ports.json](l2-group-20261226-173621/poststate-validation-ports.json)。
- 源仓库 12 个候选文件、runner 对应 12 个文件、源 `dist`、6 份规则输入在门禁前后均未变化；`git status` 仅新增本轮证据目录与本报告。见 [state-comparison.json](l2-group-20261226-173621/state-comparison.json)。
- Group 未修改产品代码或测试；仅在本轮证据目录和本报告写入门禁脚本、日志与事实。
- 本轮指示未包含浏览器 E2E、L1 或 L3，未执行；本报告不宣称整体验收、发布候选或生产发布通过。

## 最终判定

**FAIL（门禁整体未全绿；Step 23 改动面全部通过）。**

Step 23 改动面证据全部通过：固定 runner 增量同步与只读规则表、结构门禁 `16/16`、20 KB 扫描 `2087` 文件 `0` 违规、`verify-readers` `PASS ZERO-READER keys=2678`、隔离构建退出 `0`、Step 23 新契约 `11/11`（全核 + 独立串行）。但全核全量 Node 退出码 `1`，且 `tests/integration/crawl/1098-catalog-start.test.mjs` 在 5 次隔离运行中 3 次失败、2 次通过，属可复现的共享状态/异步回填竞态失败。该文件不属于 Step 23 改动面，按止损线保留原始输出并交主控分流（必要时由 Astra 归因或单独处理该既有 flaky 测试），本轮不得写成 PASS；Step 23 自身改动面的绿态证据可供主控在分流后复用。
