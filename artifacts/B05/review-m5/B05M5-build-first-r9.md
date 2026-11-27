# B05 M5 施工一审增量 r9

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）。

## §1 结论

B05M5_BUILD_REVIEW: FAIL 0——B08 独立复跑已闭合（`settled by: stats-complete`、`expected=3 unexpected=0 skipped=0`、`SCRIPT_EXIT=0`，见 §5-1），十条 FAIL 全部闭合，I1—I4 成立，五项判据在增量面上成立。本单判 PASS（观察项 7，见 §6）。末行按固定格式 `PASS n`（n＝观察项数）。

前置事实（与本单范围一致）：二审 r3 结论作废、不复核其范围；本轮只判增量（新增 7 / 修改 20 / 删除 1），不重判 r8 已判且字节未变项，不判 536 行终态。

## §2 十条闭合逐条

来源映射：二审 r2 有 3 条（I4 属审核范围问题，按用户 2026-11-21 裁定不计，实际代码项 2 条）；二审 r3 有 8 条；代码层合计 10 条。以下每条均给「报告申报 → 字节证据 → 运行反证」。

| # | 标题 | 闭合 | 报告 | 字节证据 | 运行反证 |
|---|---|---|---|---|---|
| R2-01 | 普通刷新丢锚 | 闭合 | `report-r10-b01.md` | `WaterfallPage.vue:306-320` 单处构造 body，`keepPosition` 决定 `anchorWorkId` 键存在 | `tests/unit/web/688-refresh-body.test.js:55-79`；`1068-keep-position.spec.js:27-112`（e2e 删锚即红，§5-2 对照） |
| R2-02 | reordered 进视图载荷 | 闭合 | `report-r10-b01.md` | `similarity-session.js:33-47` 订阅者一律无参 `cb()` | `689-reorder-fact.test.js:26-30` 断言 `viewArgs[0].length === 0`；变异 `cb({reordered:true})` → 红（§6 变异账 M-R2-02） |
| B01 | 完成刷新仍带视口锚 | 闭合 | `report-r10-b01.md` | `WaterfallPage.vue:278`（筛选切换）、`:288`（完成）均 `keepPosition:false` | `688-completion-rescroll.spec.js:92-199`：第 2 页触发完成 → 请求无 `anchorWorkId`、响应 page=1/anchor=null/scrollY=0；独立 e2e 实测 3/3 ok（§5-2） |
| B02 | 失败续跑绕过核证/去重 | 闭合 | `report-r10-b02.md` | `similarity-session.js:50-98`、`:127-152`：`requeueForVerify` 删 fact；`consumedRounds` 唯一判定 | `tests/unit/waterfall/1041-verify-retry.test.js:38-88`；变异 a（伪造 fact）/b（删早退）均红（§6 变异账 M-B02a/b） |
| B03 | 准入候选页身份/抓取读面 | 闭合 | `report-r10-b03.md`＋`-b03b.md` | `waterfall/repository.js:214-217` 只走 `crawlRepo.latestTaskRoundForArtist`＋`gates.pendingSet`；`:52-63` 页身份唯一推导；`:223-233` 逐页身份、P 源无具名页→null；`admission.js:20-30` null→`{ok:false}`；`crawl/artist-round-repository.js:8-11` `artistOfWork` | `683-admitted-pages-identity.test.js`；`683-artist-of-crawl-work.test.js:38-53`；变异 a（字面 null）/b（artistOf→null）均红（§6 变异账 M-B03a/b） |
| B04 | reordered 漏实际 strict | 闭合 | `report-r10-b04b.md` | `waterfall/order.js:8` import、`:20` 缺省回落 `prefs.get(WATERFALL_STRICT)` | `tests/unit/similarity/689-reordered-strict.test.js`；变异缺省改回 `strict=null` → `[1,2,3,4]` vs `[2,4]` 红（§6 变异账 M-B04） |
| B05 | 未登记模块级 drive | 闭合 | `report-r10-b05.md` | `server/main.js:239`、`:322`、`:358` 三处同读 `similarityDomain.drive`；`similarityDrive` 全文件仅 1 次（协议键） | `tests/integration/server/drive-single-holder.test.js:25-44`（源码断言）＋`:97-123`（真进程启动 200/关轮 200/正常退出）；变异加回 `let similarityDrive` → 红（§6 变异账 M-B05） |
| B06 | 测试专用公开面 | 闭合 | `report-r10-b06.md`＋`-b06b.md` | `wiring/similarity.js:28-30`、`:62` 只交 `{read, drive}`；`foundation.js` 已删（本仓 `rg foundation` 仅 DPY 同名概念，非本面） | 689/681/683/684 测试全部改接 `read`/`drive` 真实入口；变异 `read=null`/`drive.onEntry` 置空即红（§6 变异账 M-B06） |
| B07 | 同一事实重复三处 | 闭合 | `report-r10-b07.md` | `similarity/repository.js:199-217` 唯一 running 范围；`runner.js:84-90` 只调 `listRunningRounds`；`web/main.js:52-71` 单一 `selectionSubscribers`、`:102` 清同一持有；`waterfall/view.js:39-44` 只透传 `card.displaySource` | `686-running-scope-single-source.test.js`；`668-display-source-authority.test.js`；变异 a（runner 自筛）/b（view 注入 displaySource）均红（§6 变异账 M-B07a/b） |
| B08 | e2e gate 脚本 | 闭合 | `report-r10-b08.md`（申报改法为旧计数方案，其后另一次重写为当前 7252 B/139 行 JSON 版） | 当前脚本 `run-e2e-1068.ps1`（7252 B，SHA `4dca0a1d…`）：`--reporter=json`＋`PLAYWRIGHT_JSON_OUTPUT_NAME`；`:74-78` 从 spec `test(` 数出期望；`:89-108` 判 `stats.expected+unexpected+skipped ≥ expected` 或 runner 退出；`:113-115` 收尾读 JSON；构建前 `Clear-Port15199`＋`Stop-StaleServers` | 独立复跑：`=== expected tests: 3 ===`、`=== settled by: stats-complete ===`、`=== summary: expected=3 unexpected=0 skipped=0 flaky=0 (spec tests=3) ===`、`SCRIPT_EXIT=0`（§5-1）；对照变异：独立 list 去掉锚点 → 1068 `x 1`，去掉 `scrollTo(0,0)` → 688 两例 `x`，说明断言本身有牙齿 |

## §3 增量四项

**I1 改动完备性：成立。** 独立 manifest `D:\tmp\b05m5-r9-current.tsv`（SHA `2e84fb52…877b11c`，568 文件）与基线 `D:\tmp\b05m5-r3-_txwib9v.tsv`（562 文件）比对：新增 7、删除 1、修改 20，与派单申报逐项一致，无未申报改动。副本 manifest 与产品 manifest 完全一致（`COPY_DIFFS=0`）。

**I2 原 FAIL 逐条闭合：成立。** 十条判定见 §2；每条都有可运行反证（用例或变异红），不接受「已修」自述。

**I3 改动面消费端反证：成立。** 关键接线核对：`similarity-session.js` 由 `web/main.js:55-77` 装配并挂 `Vue.prototype.$similarity`；`wiring/similarity.js` 由 `server/main.js:224-232` 装配、测试只读 `{read,drive}`；`waterfall/order.js` 由 `domain.js:30-37` 装配、`view.js:39` 与 `runner.js:73-79` 消费；`waterfall/repository.js` 由 `domain.js:22-29` 装配；`crawl/artist-round-repository.js` 经 `crawl/repository.js` 合并暴露；`web/main.js` 由 `index.html` 加载。全量 `node --test` 产品面 1098/1097 pass/0 fail/1 skip、仓根（含归档快照 91 条）1189/1188/0/1，均 0 fail（§5-2）。无未闭合的直接调用方。

**I4 增量资格：成立（按用户 2026-11-21 裁定「增量后二审仍增量，全量只在终局一次」）。** 新增 7 文件均为测试；删除的 `foundation.js` 仅测试使用，删仅测试使用的死面不算新增公开面；`wiring/similarity.js` 是收窄（删 `repository/runner/admission/executor` 注入），非新增公开面。新增导出 `artistOfWork`（`crawl/artist-round-repository.js:8-11`）有真实生产消费方 `waterfall/repository.js:147`，`verify-readers` PASS（keys=1094），不属死面。数据结构：`listRunningRounds` 参数扩展、`reordered` 语义未变；无迁移/表结构变化。不触发强制全量。

## §4 五项判据（增量面）

1. **功能完整**：10 条代码项各有红→绿＋独立变异红；全量 gate 除 B08 外全绿，B08 本轮独立复跑已闭合（§5-1）。**成立**。
2. **模块化四子条**：依赖接口——改动文件只消费导出面，`waterfall` 不再直查抓取域表（B03 改走 `crawlRepo` 公开读面＋`gates.pendingSet`）；单一职责——`admittedPagesOf`/`artistOfWork`/`orderKeys`/running 范围/展示来源各归一个问题，移走对应问题其全部输出共灭（审核席逐个核过导出面与调用方）；组合优先——无新增 `extends`；状态纪律——删未登记 `similarityDrive`，快照 `state=0`，无新增持有者；`CODE_COUNT=0`。**成立**。
3. **禁止补丁套补丁**：页身份、running 范围、展示来源、已消费判定、刷新请求体各只剩一个权威实现；旧实现删除而非旁路。**成立**。
4. **禁止给不存在的东西加判定**：`artistOfWork`/`keepPosition`/`listRunningRounds` 均有真实调用方；P 源 null 页有可达路径（683 用例覆盖）；无预留回退。**成立**。
5. **修改空间**：同一事实单点表示；页身份/模式/范围/展示来源/提交判定各自一处可改。**成立**。

## §5 gate 实测

均在仓外副本 `D:\tmp\b05m5-r9-20261121` 内跑（产品仓只读）。

**1. e2e 门禁脚本（当前 7252 B 字节，原样）**
```
=== vite build === … ✓ built in 19.36s  === vite exit: 0 ===
=== expected tests: 3 ===
=== playwright: 688-completion-rescroll + 1068-keep-position ===
=== settled by: stats-complete ===
=== summary: expected=3 unexpected=0 skipped=0 flaky=0 (spec tests=3) ===
SCRIPT_EXIT=0
```
判定路径核对：`:89-108` 每秒轮询 JSON `stats.expected+unexpected+skipped ≥ expected` 或 runner 退出，`:113-115` 收尾再读；本轮 `stats-complete` 先于 deadline 触发，无结构性互斥。

**2. 独立 e2e 对照（list reporter，`--workers=1`）**：3/3 全 `ok`（1068 1 例、688 2 例），日志 `D:\tmp\b05m5-r9-e2e-list.log`。变异红：去掉锚点 → 1068 `x 1`；去掉 `scrollTo(0,0)` → 688 两例 `x`。断言有效。

**3. `node --test` 全量**（产品面 `src tests`）：`tests 1098 / pass 1097 / fail 0 / skipped 1`，EXIT=0（`D:\tmp\b05m5-r9-node-test.log`）；仓根（含归档快照 91 条）：`1189 / 1188 / 0 / 1`（`-root2.log`）。针对性用例 35/35（`-targeted.log`）。

**4. 单文件体积**：`src`/`tests` 钩子管辖扩展名 `>20000 B` 计数＝**0**（本单复测）。

**5. 四校验器**（本单复测末行）：
- `verify-batch-plan.mjs` → `PASS V1–V7`
- `verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
- `verify-batch-table.mjs B05` → `PASS BATCH-TABLE B05`
- `verify-readers.mjs` → `PASS ZERO-READER keys=1094`

**6. 归属快照**：`node tools/export-contract.mjs --out D:\tmp\b05m5-r9-contract-verify.json` → `SNAPSHOT modules=227 seq=29/30 missing=2 state=0`、`missing seq: 124,125`。`@state-holder` 登记与状态持有者一致：B05 已删自己引入的 `similarityDrive`，快照 state=0、无新增持有者（存量 4 处模块级 `let` 见 §6-1，不属增量面）。

## §6 观察项（非阻断，7 条）

1. `server/main.js` 仍有 4 个模块级 `let`（`:55 authorization`、`:66 library`、`:108 recordFetcher`、`:116 portObserver`），无 `@state-holder` 登记；属存量组合根惰性接线，登记在 `ledger/legacy-audit.md:121` 与 `ledger/legacy-remediation-plan.md:208`；快照 state=0 不含这些存量项，说明快照不是模块级可变状态的完整清单，建议另案统一。
2. `domain.js:40` 仍向 `createWaterfallView` 传 `priority`，view 已不消费；`689-reordered-strict.test.js:127-129` 同类多余键（无害）。
3. `order.js:20` 只对「省略 strict」回落偏好；显式 `null`（GET 不带 strict）仍为未筛选而完成判定按偏好；真实客户端 `WaterfallPage.vue:191/:311` 恒带 strict（`report-r10-b04b.md` §10 已登记）。
4. `WaterfallPage.vue` 19886 B，距 20 KB 上限约 114 B。
5. 产品仓根 `node --test` 会把归档 `artifacts/B03/snapshots/m01-closed/tests/**` 一并发现（+91 例），1098（产品面）与 1189（根目录）两口径需分开标注。
6. `report-r10-b08.md` 描述的是旧计数方案（5349 B），与当前 7252 B JSON 版不符；建议随后续整改补报告或在下轮冻结前更正。
7. 副本施工小插曲（不影响结论）：重写副本脚本时丢 BOM 导致 PS 5.1 解析错，补 BOM 后复现；产品脚本未动（仍带 BOM）。

### 变异账（每项独立变异红＋哈希还原，备份在 `D:\tmp\b05m5-r9-mut\*.bak`）

M-B01（`applySimilarityCompletion` 改回 `refreshView()` → EXIT=1）、M-R2-02（`cb({reordered:true})` → EXIT=1）、M-B02a（核证失败改回 `phase='view'`＋伪造 fact → EXIT=1）、M-B02b（删 `consumed.has(roundId)` 早退 → EXIT=1）、M-B03a（候选 `pageKey` 改字面 null → EXIT=1）、M-B03b（`artistOf` 返回 null → EXIT=1）、M-B04（缺省改回 `strict=null` → `[1,2,3,4]` vs `[2,4]`）、M-B05（`main.js` 加回 `let similarityDrive` → EXIT=1）、M-B06（`wiring/similarity.js` 加回 `repository` → keys 三项 vs 两项）、M-B07a（runner 改回 `listRoundsByArtist` 自筛 → EXIT=1）、M-B07b（`view.js` 注入 `displaySource:'Y'` → EXIT=1）、端到端（去锚点/去 scrollTo → 对应 spec 红）。全部 `RESTORED=True`。

## §7 缺口清单

无阻断缺口。

B05M5_BUILD_REVIEW: PASS 7
