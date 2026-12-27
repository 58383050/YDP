# B03 · 用户裁定第一阶段只读调研报告（2026-12-19）

- **角色**：`group/group`（单次高强度只读调研，第一阶段）。
- **用途**：只陈述事实、实测结果与代码位置，供用户逐项裁决；不含根因推断和整改方案，后续由 `astra` 独立归因。
- **边界**：未执行 `dispatch-draft-user-adjudications-20261219.md` 第二阶段；未修改源码、测试、需求原件、生产库或真实图库；未复制生产数据和凭据；未构建共享 `dist`；未重启生产；未提交推送；未派发其他席位；未轮询。
- **仓库基线**：`main...origin/main`，HEAD `7562eb7`；工作树有大量并行未提交改动（`src/`、`tests/`、`AGENTS.md`、`启动R275.bat` 等），本报告未触碰这些文件。
- **隔离副本**：`D:\tmp\r275-isolated-20261219\repo`。`src/`、`tests/`、`tools/` 与当前工作树逐文件 SHA-256 比对：`DIFF_COUNT=0 MISSING=0`（2026-12-19 复写报告前再次核对）。隔离数据目录 `D:\tmp\r275-isolated-20261219\data`、`targeted-data`、`fulldata`；测试端口使用 `18199`、`18299` 等，未接触生产实例。
- **隔离材料**：补齐了 `ledger/`、`启动R275.bat`、`artifacts/B05/m5`、`artifacts/B10/fill.json`、`artifacts/B06/m1/occupancy-zero-reader.test.mjs`；`node_modules` 使用仓库 junction，不复制生产数据。
- **复跑环境**：仓库环境默认带 `HTTP_PROXY=http://127.0.0.1:7897`；复跑前在 PowerShell 会话清空 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 及对应小写变量，避免代理变量干扰本地假站测试。
- **证据根目录**：`D:\tmp\r275-isolated-20261219\`（`full-run.log`、`targeted\*.log`）。本报告位于仓库内 `artifacts/B03/circle-y123-20261218/report-group-user-adjudications-20261219.md`，是本次唯一写入仓库的文件。

---

## 1. 当前隔离全量结果与完整失败名单

### 1.1 全量命令与汇总

- 命令（隔离副本目录执行）：`node --test --test-concurrency=1`
- 日志：`D:\tmp\r275-isolated-20261219\full-run.log`
- 退出码：`1`
- 汇总（日志第 5048–5055 行）：

```
tests 3839
pass 3810
fail 27
cancelled 0
skipped 2
todo 0
duration_ms 1420813.7913
```

- 2 个跳过项：`504 real X cookie through encrypted storage and native worker`（`full-run.log:2648`）、`r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过）`（`full-run.log:4414`）。
- 27 条失败中，`tests\tools\scope-gate.test.mjs` 是隔离副本未复制 `ledger/` 导致的环境缺件失败；补齐 `ledger/` 后单跑 `24/24` 通过（`targeted\scope-gate-with-ledger.log`，退出码 0）。因此：**全量日志 27 条；补齐隔离材料后剩余 26 条**。
- 另有 2 条“遗漏项”在 27 条内但不在原报告分类中：`tests/unit/b11/44-localhost-only.test.mjs:11`、`tests/unit/platform/egress-whitelist.test.js:79`。
- `artifacts/B06/m1/occupancy-zero-reader.test.mjs` 在本轮隔离全量中已通过（`full-run.log:1`：`✔ B06-01 / occupancy / 目标路径占用由唯一独立模块实现，且双生产链共同消费`），隔离环境有 `rg.exe`（`C:\Users\24964\AppData\Local\OpenAI\Codex\bin\329a9fcf9b43c92b\rg.exe`）；单跑 1/1 通过（`targeted\artifacts_B06_m1_occupancy-zero-reader.test.mjs.log`）。

### 1.2 27 条失败完整名单（按日志出现顺序）

| 序 | 测试文件与位置 | 用例名 | 第一处失败事实 | 编号/分组 |
|---|---|---|---|---|
| 1 | `tests/integration/b03/1006-error-entry-real-chain.test.mjs:159:1` | `1006/F-01 同画师同类型更新的失败任务：左右同一目标，旧行不再可点` | 第 186 行 `5 !== 2`（`oldRow.id` 实际 5，期望 `rescanRow.id` 2） | 31 |
| 2 | `tests/integration/b12/907-deferred-force.test.mjs:25:1` | `907 首次 429 排队保留人工 force，恢复后仍建新任务且原图不变` | `Error: invalid_source_path`（`status:409`） | 01 |
| 3 | `tests/integration/b12/907-restart-force.test.mjs:25:1` | `907 首次 429 排队保留人工 force，恢复后仍建新任务且原图不变` | `Error: invalid_source_path`（`status:409`） | 02 |
| 4 | `tests/integration/backup/773-corrupt-recovery-mode.test.js:193:1` | `773 F06 兼容旧版恢复在替换主库前完成迁移，保留原备份字节` | `Error: restore_invalid`，`problems:[{code:'migration_incompatible',detail:'duplicate column name: scan_stamp'}]` | 26 |
| 5 | `tests/integration/download/1066-response-bound-version-race.test.js:81:1` | `1066 选源响应晚于新版准入时，响应携带的新尺寸仍绑定新版任务` | `Error: invalid_source_path`（`status:409`） | 03 |
| 6 | `tests/integration/download/1066-response-bound-version-race.test.js:85:1` | `1066 响应仍指向旧原图时，旧版在盘按本地完成跳过` | `Error: invalid_source_path`（`status:409`） | 04 |
| 7 | `tests/integration/download/708-preview-overwrite.test.mjs:8:1` | `708/907 详情选档强制下载只覆盖服务端当前页原图，忽略客户端路径` | 第 28 行 `task.target_rel_path` 实际 `画师甲/5/907_p0.jpg`，期望 `画师甲/2/907_p0.jpg` | 05 |
| 8 | `tests/integration/identity/25-real-startup.test.mjs:55:3` | `25 main rechecks 159 persisted artists including #7 over Y proxy: stalled` | 约 31,175ms 后输出未匹配 `/startup identity discovery started pending=159/` | 15 |
| 9 | `tests/integration/identity/25-startup-throughput.test.mjs:33:3` | `25 restart checks two historical anchors before a throttled long tail, third conflicts=true` | 第 44 行 `'pending' !== 'confirmed'`；诊断 `{"requests":9,"authors":2,"status":"pending"}` | 16 |
| 10 | `tests/integration/identity/472-site-circle.test.mjs:12:3` | `472/474 Y 仅本地画师有明确分类才建档，重复访问不重复，不猜成员` | 第 19 行 `['group','remote']` vs `['group']` | 06 |
| 11 | `tests/integration/identity/472-site-circle.test.mjs:12:3` | 同上（D） | 第 19 行 `['group','remote']` vs `['group']` | 07 |
| 12 | `tests/integration/identity/472-site-circle.test.mjs:12:3` | 同上（P） | 第 19 行 `['group','remote']` vs `['group']` | 08 |
| 13 | `tests/integration/identity/472-site-circle.test.mjs:63:1` | `472/474 远端标签不建档，历史孤立社团不显示，导入后重访可确认，移除后隐藏` | 第 69 行 `listSocieties()` 返回 `[{id:1,name:'group',sourceUrl:null,status:'confirmed'}]`，期望 `[]` | 09 |
| 14 | `tests/integration/identity/549-general-circle-identity.test.mjs:32:3` | `538 548 497 no transfer on manual` | `split-candidate.js:75` 调用测试传入的 `assignOwner: assert.fail`，抛 `{group:null,pid:null,yid:'912'} != 2` | 10 |
| 15 | `tests/integration/identity/549-general-circle-identity.test.mjs:32:3` | `538 548 497 no transfer on circle anchor` | 同上 | 11 |
| 16 | `tests/integration/identity/549-general-circle-identity.test.mjs:32:3` | `538 548 497 no transfer on typed circle anchor` | 同上；该模式 `read(913)` 返回 `credits:{tags:['home'],types:{home:'circle'}}` | 12 |
| 17 | `tests/integration/import/789-readonly-prepare.test.js:12:1` | `preparation previews a real backup without modifying either database` | 第 52 行 `planImport` 抛 `import_incompatible`（`errors.js:3` 为 400；`plan.js:61`） | 27 |
| 18 | `tests/integration/library/640-fast-start.test.mjs:127:1` | `640 desktop serves writes, events and paged covers while quick_check is pending` | 第 169 行 `created` 实际 `false`，响应 `{"accepted":true,"created":false,"reason":"source_deferred"}`；耗时 6889ms | 29 |
| 19 | `tests/integration/platform/1098-unified-ports.test.mjs:88:1` | `1098 v41 upgrade preserves sealed credentials and existing custom ports byte for byte` | 第 102 行 `migrate(db)` 抛 `duplicate column name: scan_stamp` | 28 |
| 20 | `tests/integration/platform/212-shared-image-routing.test.mjs:73:1` | `742 ordinary credits skip account enumeration and a cover miss takes one ownership snapshot` | `TypeError: repo.classifiedSources is not a function` | 14 |
| 21 | `tests/integration/platform/239-site-isolation.test.mjs:30:1` | `821 共享 7897 的 R34 与 G 分别计槽和冷却` | 第 46 行 `started` 实际 `[['G',7897]]`，期望 `[['G',7897],['G',7897]]` | 30 |
| 22 | `tests/integration/platform/594-gallery-native.test.mjs:117:1` | `25 only a single matching artist tag supplies a first-party bridge` | 第 128 行 `byName('other')` 返回 G/R34 两行，期望 `[]` | 13 |
| 23 | `tests/tools/scope-gate.test.mjs:1:1` | 文件级失败 | 隔离副本缺 `ledger\BATCH_PLAN.csv`：`ENOENT`（`targeted\scope-gate.log`）；补齐 `ledger/` 后单跑 24/24 通过 | 环境缺件（遗漏 C） |
| 24 | `tests/unit/b11/44-localhost-only.test.mjs:11:1` | `B11-seq44 仅回环监听且无手机只读入口` | 第 18 行 `监听沿用 config.host` 断言 `false !== true` | 遗漏 A |
| 25 | `tests/unit/b12/835-compact-prefix-inputs.test.mjs:49:1` | `835 空库或显式新建时，多候选待人工确认，未知结果不建画师` | 第 96 行第二个候选确认 `POST /api/binding-candidates/:id/confirm` 返回 409，期望 200 | 17 |
| 26 | `tests/unit/b12/835-compact-prefix-inputs.test.mjs:108:1` | `640/835 来源管理首次绑定默认勾选，取消勾选后绑定及重新绑定保留选择` | 第 134 行 `POST /api/accounts`（第二次绑定 Y 账号 502）返回 409，期望 200 | 18 |
| 27 | `tests/unit/platform/egress-whitelist.test.js:79:1` | `裁定三 前端展示层无绝对外部 URL 与其他网络 API；fetch/EventSource 只允许同源 /api 相对路径（静态扫描）` | 第 113 行 `3 !== 2`；`src/web/waterfall/cover-api.js` 有 3 处 `fetch`（`:23`、`:33`、`:62`），仅允许 2 处 `/api/` 字面量 | 遗漏 B |

### 1.3 代理控制变量复测（编号 19–25、32）

清空代理变量后，在隔离副本单跑结果如下（均在 `D:\tmp\r275-isolated-20261219\targeted\`）：

| 编号 | 测试文件 | 结果 | 日志 | 实际模拟与判定要点 |
|---|---|---|---|---|
| 19 | `tests/integration/download/1066-pixiv-unknown-size.test.js` | 2/2 通过 | `tests_integration_download_1066-pixiv-unknown-size.test.js.log` | 真实 `createPixivClient` + 本地 HTTP 假站；全局 `fetch` 把 `https://i.pximg.net/...` 重写到 `127.0.0.1:<port>`；`/ajax/illust/9301/pages` 返回无文件大小、4000×3000 页面；图片服务返回 1700×770 PNG；验证 `stream=1`、请求携带 cookie、Referer 为 `${origin}/`、最终字节与源 PNG 相同。未访问生产 Pixiv。 |
| 20–22 | `tests/unit/download/1066-streaming-transfer.test.js` | 6/6 通过 | `tests_unit_download_1066-streaming-transfer.test.js.log` | 假 `fetchImpl` 返回流；验证逐块交付、idle timeout、字节不符、流式落盘尺寸/内容键、扩展名改写、失败后无半份文件及重试恢复。 |
| 23–24 | `tests/unit/download/1066-stream-no-content-length.test.js` | 2/2 通过 | `tests_unit_download_1066-stream-no-content-length.test.js.log` | 假 `fetchImpl` 返回无 `Content-Length` 的 `ReadableStream`；验证实际接收 3 字节且 `contentLength=null`；声明 5 实际 3 时拒绝 `download_size_mismatch`。 |
| 25 | `tests/unit/b12/946-debt11-production-baseurl.test.mjs` | 19/19 通过 | `tests_unit_b12_946-debt11-production-baseurl.test.mjs.log` | 含默认生产配置经 `main.js`、preload 拦截 `www.pixiv.net/users/<uid>` 的探活恢复测试；另有注入 `platformBaseUrl` 测试。 |
| 32 | `artifacts/B06/m1/occupancy-zero-reader.test.mjs` | 1/1 通过（全量中也通过） | `artifacts_B06_m1_occupancy-zero-reader.test.mjs.log` | 测试名 `B06-01 / occupancy / 目标路径占用由唯一独立模块实现，且双生产链共同消费`；隔离环境存在 `rg.exe`。 |

补充：`1066-response-bound-version-race.test.js`（03–04）、`907-deferred-force`（01）、`907-restart-force`（02）在清代理后仍为 `invalid_source_path`，不是代理变量问题。

### 1.4 历史日志与报告差异（客观披露）

1. `D:\tmp\r275-gate-full-test-group.log`：304,364 字节、2,210 行；末尾停在 `startup identity request failed source=Y outcome=undefined`，**没有最终测试汇总**；全文只有 18 个 `✖` 行。该文件不能作为“34 项完整失败”的日志依据。
2. `report-group-gate-circle.md` 声称：总计 3955、通过 3919、失败 34、跳过 2、耗时 1,413,481.95ms；但该报告 §2.1 标题称“17 个失败”，表内可辨识约 14 个条目；§2.2 称“7 个 proxy”；§2.3 列“10 个基线/并行失败”。14+7+10=31，与其自称的 34 不一致；同报告 §1.1 又写退出码 0，与 34 失败矛盾。
3. `D:\tmp\gate-fail-summary.txt` 是另一轮历史 27 项失败（路径 `D:\tmp\r275-gate-full-20261218-a`），含 `640` 缺 `启动R275.bat` 的 4 个失败、缺 `artifacts/B05/m5`、`artifacts/B10/fill.json` 导致的 681/532 等；补齐隔离材料后这些环境性失败不再出现。
4. `artifacts/B05/live-7562eb7-20261217-234019/report-group-general-circle-gate.md` 是另一轮 27 项分类（4 本轮身份 + 13 基线 + 10 缺件/并发），与本轮 27 条不是同一批结果；其记录：539 两处旧断言在基线即失败（实际待审集合 `[]`，期望 `['one','two']`）；640 补齐启动器后 14/14；821 单跑 1/1、全量并发时失败；742、25-throughput、835×2 在基线副本通过、替换身份源码后失败；全量 3854 测试 / 3825 通过 / 27 失败 / 2 跳过。
5. 本轮全量总数 3839，与历史报告 3955、3854 均不同；本轮以 `D:\tmp\r275-isolated-20261219\full-run.log` 为准。
6. 原报告“本轮 549 整改引起 17 个失败”的分类未覆盖 34 条，也未列出 `44-localhost-only`、`egress-whitelist`；本报告按实际全量日志逐条还原，不凑数。

---

## 2. 编号 01–32 与实际用例映射

> 编号来自 2026-12-19 主控口头汇报（非 ledger seq）。原报告只零散列出部分编号；下表按 `dispatch-draft-user-adjudications-20261219.md` 的编号体系与实际失败用例还原，重复用例按实际失败条目拆分。

| 编号 | 实际失败用例 | 本轮结果 | 最新裁定归类 |
|---|---|---|---|
| 01 | `tests/integration/b12/907-deferred-force.test.mjs:25` | 失败：`invalid_source_path` | 已确认问题（手动重下遇 429、重启继续、原图保护） |
| 02 | `tests/integration/b12/907-restart-force.test.mjs:25` | 失败：`invalid_source_path` | 已确认问题（同上） |
| 03 | `tests/integration/download/1066-response-bound-version-race.test.js:81` | 失败：`invalid_source_path` | 已确认问题（版本选取、旧版跳过） |
| 04 | `tests/integration/download/1066-response-bound-version-race.test.js:85` | 失败：`invalid_source_path` | 已确认问题（同上） |
| 05 | `tests/integration/download/708-preview-overwrite.test.mjs:8` | 失败：目标进入 `5` 目录（期望旧测试的 `2` 目录） | 新裁定：点 5 进 5 目录符合预期，旧测试要求覆盖 2 目录失效 |
| 06 | `tests/integration/identity/472-site-circle.test.mjs:12`（Y） | 失败：`['group','remote']` vs `['group']` | 真实问题；需核远端建档/侧栏显示旧裁定 |
| 07 | 同上（D） | 失败：同上 | 真实问题；同上 |
| 08 | 同上（P） | 失败：同上 | 真实问题；同上 |
| 09 | `tests/integration/identity/472-site-circle.test.mjs:63` | 失败：远端标签已建 confirmed `group` | 真实问题；同上 |
| 10 | `tests/integration/identity/549-general-circle-identity.test.mjs:32`（manual） | 失败：调用 `assignOwner` | 真实问题；手动绑定不得误迁 |
| 11 | 同上（circle anchor） | 失败：调用 `assignOwner` | 待调查（建表模式、混档、同 UID 冲突） |
| 12 | 同上（typed circle anchor） | 失败：调用 `assignOwner` | 真实问题；显式社团证据不得误迁 |
| 13 | `tests/integration/platform/594-gallery-native.test.mjs:117` | 失败：`byName('other')` 返回两行 | 明确 Bug：无建表证据链且不足两作品归属证据不得自动绑定 |
| 14 | `tests/integration/platform/212-shared-image-routing.test.mjs:73` | 失败：替身缺 `classifiedSources` | 待调查（是否影响真实署名与封面链） |
| 15 | `tests/integration/identity/25-real-startup.test.mjs:55`（stalled） | 失败：未打印 discovery started | 待调查（流程未启动/被阻塞/已发请求无证据） |
| 16 | `tests/integration/identity/25-startup-throughput.test.mjs:33`（conflict=true） | 失败：`pending` vs `confirmed` | 新裁定：身份冲突需用户判定，不能机械确认或迁图 |
| 17 | `tests/unit/b12/835-compact-prefix-inputs.test.mjs:49` | 失败：第二个候选确认 409 | 新裁定：同站第二个类 Danbooru 账号不得绑定；旧测试重复绑定预期失效 |
| 18 | `tests/unit/b12/835-compact-prefix-inputs.test.mjs:108` | 失败：第二次绑定 Y 账号 502 返回 409 | 新裁定：同上；并要求指定中文提示；旧测试重复绑定预期失效 |
| 19 | `tests/integration/download/1066-pixiv-unknown-size.test.js` | 清代理后 2/2 通过 | 待调查（控制变量复测） |
| 20–22 | `tests/unit/download/1066-streaming-transfer.test.js` | 清代理后 6/6 通过 | 待调查（控制变量复测） |
| 23–24 | `tests/unit/download/1066-stream-no-content-length.test.js` | 清代理后 2/2 通过 | 待调查（控制变量复测） |
| 25 | `tests/unit/b12/946-debt11-production-baseurl.test.mjs` | 清代理后 19/19 通过 | 待调查（控制变量复测） |
| 26 | `tests/integration/backup/773-corrupt-recovery-mode.test.js:193` | 失败：`restore_invalid`（`duplicate column name: scan_stamp`） | 用户判 Bug：旧版备份恢复；需区分实现/测试构造因素 |
| 27 | `tests/integration/import/789-readonly-prepare.test.js:12` | 失败：`import_incompatible`（同迁移问题） | 用户判 Bug：备份预览；同上 |
| 28 | `tests/integration/platform/1098-unified-ports.test.mjs:88` | 失败：`migrate` 抛 `duplicate column name: scan_stamp` | 用户判 Bug：数据库升级保留账号及端口；同上 |
| 29 | `tests/integration/library/640-fast-start.test.mjs:127` | 失败：首个下载 `source_deferred`（`created:false`） | 待调查（快启动具体失败步骤） |
| 30 | `tests/integration/platform/239-site-isolation.test.mjs:30` | 失败：`started` 仅 1 条 G | Bug：G 与 R34 共口须独立计槽/调度/冷却 |
| 31 | `tests/integration/b03/1006-error-entry-real-chain.test.mjs:159` | 失败：`oldRow.id` 5 vs 2 | Bug：同画师同类型错误更新原有通知 |
| 32 | `artifacts/B06/m1/occupancy-zero-reader.test.mjs` | 本轮通过（1/1） | 待调查；历史失败为本机无 `rg` 环境差异 |
| 遗漏 A | `tests/unit/b11/44-localhost-only.test.mjs:11` | 失败：正则要求 `config.host,` | 本轮新发现，待裁决 |
| 遗漏 B | `tests/unit/platform/egress-whitelist.test.js:79` | 失败：`cover-api.js` 3 处 fetch vs 2 | 本轮新发现，待裁决 |
| 遗漏 C | `tests/tools/scope-gate.test.mjs:1` | 隔离缺 `ledger/` 失败；补齐后 24/24 通过 | 环境缺件，已复核 |

---

## 3. 逐项事实（01–32 与遗漏项）

> 每项按“大白话用户场景 / 测试实际做的事 / 目标 / 实际结果 / 客观证据 / 代码位置 / 对照用户裁定”陈述。只列事实，不写根因与整改方案。

### 01 · `907-deferred-force`（`tests/integration/b12/907-deferred-force.test.mjs:25`）

- **大白话用户场景**：用户手里已有一张下载好的图，手动点“强制重新下载”，刚好遇到站点 429 限流，任务进入排队；限流解除后，系统应继续完成这次人工重下，建一个新任务，同时原来的图片文件字节不能被破坏。
- **测试实际做的事**：先用 P 站作品 910 正常下载完成一版（`fetchIllustPages` 返回 1800×800）；自动路径 `requestCard` 期望返回 `local_complete`；随后把 `fetchIllustPages` 改为返回 `{ok:false, outcome:'http_429'}`，POST `/api/library/redownload`，body `{relPath, force:true}`；断言响应 `deferred:true`；恢复站点后，测试自己在 8 秒内等待 `getDeferred(req)` 被消费；最后断言 `listTasks().length === 2` 且原图文件字节等于下载前。
- **目标**：人工 force 意图在 429 排队后保留；恢复后建第二个任务；原图字节保留。
- **实际结果**：在恢复后的重试路径抛出 `invalid_source_path`（`status:409`），测试以未捕获错误失败；未执行到任务数与原图字节断言。
- **客观证据**：`full-run.log:5076-5088`；栈 `local-placement.js:29`（`existingImages`）→ `local-placement.js:55` → `card-resolver.js:146` → `card-resolver.js:147` → `service.js:145` → `service.js:261`。
- **代码位置**：`src/server/download/local-placement.js:16-40`（`existingImages` 校验 `library.repo.getFolder(file.artist_id)?.rel_path !== parts[0]` 时抛 `invalid_source_path`）、`:49-133`；`src/server/download/card-resolver.js:134-190`（`:145-147` tier 或非 force 调 `place()`）；`src/server/download/service.js:141-162`、`:246-269`；`src/server/download/deferred-request.js:4`（`RETRY_DELAY_MS=3000`）、`:55-58`（`hold` 返回 `{accepted:true,created:false,reason:'source_deferred'}`）。
- **对照用户裁定**：01–02 已确认问题：手动重下遇 429、重启后继续及原图保护需有效。

### 02 · `907-restart-force`（`tests/integration/b12/907-restart-force.test.mjs:25`）

- **大白话用户场景**：同上，但这次是在 429 排队后软件重启；重启后系统应继续识别并完成这次人工重下，同时保护原图。
- **测试实际做的事**：先下载完成一版；把站点设为 429，写入持久等待行（`download_deferred` 带 `force`）；重建下载域（模拟重启恢复），再恢复站点，等待等待行被消费；断言任务数为 2、原图字节保留。
- **目标**：重启后仍保留人工 force 的 429 等待请求并最终完成；原图字节不变。
- **实际结果**：同样在重试路径抛 `invalid_source_path`（`status:409`），未走到任务数和字节断言。
- **客观证据**：`full-run.log:5090-5102`；栈同 01。
- **代码位置**：同 01；`src/server/download/deferred-request.js`；`src/server/download/domain.js:74`（装配图库/版本/任务仓储/通知）。
- **对照用户裁定**：01–02 已确认问题。

### 03 · `1066-response-bound-version-race`（新版尺寸，`tests/integration/download/1066-response-bound-version-race.test.js:81`）

- **大白话用户场景**：同一作品刚更新出新版本，用户点下载时站点响应慢；响应回来时系统已经知道有新版。系统应把响应里的新尺寸/新地址绑定到新版任务，不能把旧版、新版混成同一张图。
- **测试实际做的事**：先正常下载旧版（1800×800）完成；第二次 `requestCard` 发起后，假 `fetchIllustPages` 阻塞；在阻塞期间调用 `admit({source:'P',sourcePid:'910',pages:[{resolution:'2000x900'}]})`，断言返回 `versioned`；放行响应，让它返回新地址 `https://i.pximg.net/img-original/new/910_p0.jpg` 与 2000×900；断言 `raced.created === true`、`raced.task.version_id === secondVersion.versionIds[0]`、`raced.task.url === urls[1]`、`versionRows(workId).length === 2`。
- **目标**：响应晚于新版准入时，新尺寸绑定新版任务，两个版本各自独立。
- **实际结果**：第二次 `requestCard` 在 `existingImages` 抛 `invalid_source_path`（409），未进入版本竞态断言。
- **客观证据**：`full-run.log:5120-5131`；栈同 01。
- **代码位置**：`src/server/download/card-resolver.js:134-190`；`src/server/download/local-placement.js:16-40`；`src/server/platform/works/versions.js`（版本行）。
- **对照用户裁定**：03–04 已确认问题：版本选取与旧版跳过应正常，不得把不同版本混为同一图片。

### 04 · `1066-response-bound-version-race`（旧版本地完成，`tests/integration/download/1066-response-bound-version-race.test.js:85`）

- **大白话用户场景**：用户点下载时响应慢；响应回来时发现站点仍指向旧版原图，而旧版已经在硬盘上。系统应直接按“本地已完成”跳过，不重复下载，也不把旧图当成新版。
- **测试实际做的事**：同 03 的竞态流程，但 `oldResponse=true`：阻塞期间仍准入新版；放行后响应返回旧地址 1800×800；期望 `raced.reason === 'local_complete'`。
- **目标**：响应仍指向旧原图时，旧版在盘按本地完成跳过。
- **实际结果**：同样在第二次 `requestCard` 的 `existingImages` 抛 `invalid_source_path`（409），未到 `local_complete` 断言。
- **客观证据**：`full-run.log:5133-5144`；栈同 01。
- **代码位置**：同 03；`src/server/download/service.js:144`、`:194`、`:253`（本地完成无需 URL 或新任务，仍释放等待请求）。
- **对照用户裁定**：03–04 已确认问题。

### 05 · `708-preview-overwrite`（`tests/integration/download/708-preview-overwrite.test.mjs:8`）

- **大白话用户场景**：详情页选择“5”档下载一张已有原图，用户希望点 5 后图片进入实际画师的 `5` 目录；客户端传来的旧路径（例如 `画师甲/2/907_p1.jpg`）不应决定落盘位置，也不应动到别的页文件。
- **测试实际做的事**：预置 `画师甲/2/907_p0.jpg`（内容 `old`）与 `画师甲/2/907_p1.jpg`（内容 `untouched`）；`cardOf` 返回当前页 `relPath='画师甲/2/907_p0.jpg'`；请求 `{workId:907,pageKey:'p0',tier:5,force:true,relPath:'画师甲/2/907_p1.jpg'}`；断言 `task.target_rel_path === '画师甲/2/907_p0.jpg'`、`task.tier === 5`、第二次请求 `reason === 'task_exists'`；启动服务后断言文件被覆盖为 `[1,2,3]`、p1 未动、`listFiles(1).length === 1`。
- **目标（旧测试）**：忽略客户端路径，强制下载覆盖服务端当前页原图（在 2 目录）。
- **实际结果**：第 28 行 `task.target_rel_path` 为 `画师甲/5/907_p0.jpg`，期望 `画师甲/2/907_p0.jpg`；后续 `task_exists`、文件覆盖、p1 未动、文件数断言未执行。
- **客观证据**：`full-run.log:5146-5164`；`tests/integration/download/708-preview-overwrite.test.mjs:28`。
- **代码位置**：`src/server/download/card-resolver.js:134-190`（`:181` 覆盖只认服务端当前页路径；`:145-147` tier 优先本地移动）；`src/server/download/local-placement.js:16-40,49-133`；`src/server/download/service.js:141-162`。
- **对照用户裁定**：05 新裁定明确“当前点 5 进入 5 目录符合用户预期，旧测试要求覆盖 2 目录失效”；实测落点正是 `画师甲/5/907_p0.jpg`。后续“已有图点 2/3/4/5 移动到对应数字目录、只留一张、配套文件与记录一致、失败回滚”属于第二阶段目标，本用例未走到这些断言。

### 06 · `472-site-circle` Y（`tests/integration/identity/472-site-circle.test.mjs:12`，Y）

- **大白话用户场景**：站点访问一条作品记录，标签里有两个明确标为 circle 的社团名：`group`（本地已有同名画师档）和 `remote`（只有远端标签，本地没有同名档）。用户希望系统只为本地有明确分类依据的 `group` 建档，不为 `remote` 建，访问两次也不重复、不猜成员。
- **测试实际做的事**：建本地档 `group`；用 `createVisitAdmission` 的 `admitSourceRecord` 对同一记录连续调用两次；记录 `tags:['group','remote','person','circle']`、`tagTypes:{remote:'circle',group:'circle',person:'artist',missing:'circle'}`；断言 `listSocieties().map(name)` 为 `['group']`、`listForPanel` 为 `[['group','society']]`、`siteWorksOfSociety` 对同源同作品为 true、跨源为 false、关系表为空。
- **目标**：只给本地已有明确分类的 `group` 建档；远端标签 `remote` 不建档；不重复；不猜成员。
- **实际结果**：第 19 行 `listSocieties()` 为 `['group','remote']`，多出 `remote`。
- **客观证据**：`full-run.log:5206-5227`。
- **代码位置**：`src/server/identity/societies.js:15-27`（`recordSiteCircles` 对所有 `tagTypes[name]==='circle'` 记录/建档，不先要求唯一本地档）、`:112-127`（`appearsInPanel` / `listForPanel` 只显示 confirmed 且 `localArtistsNamed` 唯一匹配的社团）。
- **对照用户裁定**：06–09 判为真实问题；需明确“远端社团建档”与“侧栏显示”是否分别有不同历史裁定。实测：建档层已为 `remote` 建出记录；侧栏显示由 `listForPanel` 另做过滤（本用例因第 19 行已失败，后续侧栏断言未执行）。

### 07 · `472-site-circle` D（`tests/integration/identity/472-site-circle.test.mjs:12`，D）

- **大白话用户场景**：同 06，来源为 Danbooru（D）。
- **测试实际做的事**：同 06，`source:'D'`。
- **目标**：同 06。
- **实际结果**：第 19 行 `['group','remote']` vs `['group']`。
- **客观证据**：`full-run.log:5229-5252`。
- **代码位置**：同 06。
- **对照用户裁定**：06–09 真实问题。

### 08 · `472-site-circle` P（`tests/integration/identity/472-site-circle.test.mjs:12`，P）

- **大白话用户场景**：同 06，来源为 Pixiv（P）。
- **测试实际做的事**：同 06，`source:'P'`。
- **目标**：同 06。
- **实际结果**：第 19 行 `['group','remote']` vs `['group']`。
- **客观证据**：`full-run.log:5254-5277`。
- **代码位置**：同 06。
- **对照用户裁定**：06–09 真实问题。

### 09 · `472-site-circle` 远端标签不建档（`tests/integration/identity/472-site-circle.test.mjs:63`）

- **大白话用户场景**：某条 Y 站作品只有远端标签 `group`（明确 circle 分类），本地只有 `group_extra` 这个不同名画师档；用户希望远端标签不建档、历史孤立社团不显示；等本地确实有名为 `group` 的画师档后重访才确认显示；移除后隐藏。
- **测试实际做的事**：`createSocietyServices(repo).onTags(record)`，record 为 `{source:'Y',sourcePid:'42',tags:['group'],tagTypes:{group:'circle'}}`；断言 `listSocieties()` 为空、`listEvents('site_circle')` 为空；创建 `old`（confirmed, sourceUrl null）并加 `site_circle` 事件，断言 `listForPanel` 为空；创建名为 `group` 的本地档，重访，断言 `listForPanel().map(artistId)` 为 `[id]`；`clearForArtist(id)` 后断言 `listForPanel` 为空且 `listSocieties().length === 2`。
- **目标**：远端标签不建档；孤立社团不显示；本地有同名档后重访才确认；移除后隐藏。
- **实际结果**：第 69 行 `listSocieties()` 返回 `[{id:1,name:'group',sourceUrl:null,status:'confirmed'}]`，期望 `[]`；后续断言未执行。
- **客观证据**：`full-run.log:5279-5308`。
- **代码位置**：`src/server/identity/societies.js:15-27`（`recordSiteCircles`）、`:112-127`（`listForPanel`）；`identity/repository.js` 社团与事件读写。
- **对照用户裁定**：06–09 真实问题；需区分“建档”与“侧栏显示”的历史裁定。实测：`onTags` 已把只有远端标签的 `group` 建成 confirmed 社团，尽管 `listForPanel` 此时不会显示（因为本地没有同名档）。

### 10 · `549-general-circle-identity` manual（`tests/integration/identity/549-general-circle-identity.test.mjs:32`，`manual`）

- **大白话用户场景**：本地一个画师文件夹里混有 `guest` 的作品；`guest` 在 Y 站已有一个**手动绑定**的账号。用户扫描本地拆分时，系统不应把这张作品自动迁到别的画师名下，也不应新建画师、改账号绑定；文件字节必须保持不变。
- **测试实际做的事**：`libraryFixture`；文件夹 `home` 含 `yande.re 912 guest.jpg`；`verifyAtStartup` 后给 owner 加 Y 账号 81（home，证据 `catalog_tag home`）和账号 82（guest，`origin:'manual'`，证据 `catalog_tag guest`）；`createCreditImport({assignOwner: assert.fail, discoverArtist: assert.fail, publish: assert.fail})`；`read({id:'912'})` 返回 `credits:{tags:['guest'],types:{guest:'artist'}}`、`candidates:[{platform:'Y',displayName:'guest',accountUid:'82',evidence:[]}]`；断言 `splitLocal(owner, read) === false`、所有文件字节不变、`listAccounts(owner)` 不变、`listArtists().length === 1`。
- **目标**：手动绑定的账号场景下，`splitLocal` 不做任何迁移/新建/改绑定。
- **实际结果**：`splitLocal` 走到 `split-candidate.js:75` 调用 `assignOwner`（测试传入 `assert.fail`），抛出 `{group:null,pid:null,yid:'912'} != 2`，即尝试把作品 912 归给 artistId 2；后续字节/账号/画师数断言未执行。
- **客观证据**：`full-run.log:5310-5333`；栈 `split-candidate.js:75:5` → `:118:7` → `repository.js:63:14` → `split-candidate.js:104:50` → `split-folder.js:67:12` → `split-candidate.js:104:10` → `credit-import.js:46:20` → `:167:7` → `:108:18`。
- **代码位置**：`src/server/identity/split-candidate.js:69-78`（`transfer` 调 `assignOwner({pid,yid,group}, artistId)`）、`:89-131`（`importCredit` 事务路径）；`src/server/identity/credit-import.js:11-173`（`retainedAccount`、`commit`、`creditOwner`、`splitLocal`、`splitBatch`）；`src/server/library/split-folder.js:10,67`。
- **对照用户裁定**：10、12 判为真实问题；用户强调手动绑定、显式社团证据不得误迁。实测该模式触发了 `assignOwner`。

### 11 · `549-general-circle-identity` circle anchor（`tests/integration/identity/549-general-circle-identity.test.mjs:32`，`circle anchor`）

- **大白话用户场景**：本地文件夹 `home` 本身被明确登记为社团（`site_circle` 证据），文件夹里混有 `guest` 的 912 作品；用户希望系统不要凭社团锚点把 guest 作品误迁给个人。
- **测试实际做的事**：同 10 夹具，但 `mode='circle anchor'`：调用 `createSociety(repo,{name:'home',evidence:[{kind:'site_circle'}]})`，账号 82 为 `origin:'auto'`；`read('912')` 返回 guest 的 artist 证据与候选 82。
- **目标**：有明确社团锚点（`home` 是社团）时，不把 guest 作品迁给 artistId 2。
- **实际结果**：同样调用 `assignOwner({group:null,pid:null,yid:'912'}, 2)`，抛 `{group:null,pid:null,yid:'912'} != 2`。
- **客观证据**：`full-run.log:5335-5358`；栈同 10。
- **代码位置**：同 10；`src/server/identity/societies.js`（`createSociety`）。
- **对照用户裁定**：11 列为待调查（建表模式是否仍可能存在文件夹原档身份无证据、社团和个人混档、同 UID 冲突；具体哪个输入让用例触发归属操作，是否真实可达）。实测：该用例中 `home` 有明确 `site_circle` 证据，`splitLocal` 仍调用了 `assignOwner`，输入 `{group:null,pid:null,yid:'912'}`，artistId 2。

### 12 · `549-general-circle-identity` typed circle anchor（`tests/integration/identity/549-general-circle-identity.test.mjs:32`，`typed circle anchor`）

- **大白话用户场景**：文件夹 `home` 里有 `913` 作品，站点明确把它的 `home` 标签分类为 `circle`（带类型的社团证据）；用户希望系统不要把社团作品当个人作品迁走。
- **测试实际做的事**：同 10 夹具并加 `yande.re 913 second.jpg`；`read({id})` 对 `id==='913'` 返回 `{credits:{tags:['home'],types:{home:'circle'}},candidates:[]}`；`read('912')` 仍返回 guest 候选 82；断言 `splitLocal(owner, read) === false`、文件字节/账号/画师数不变。
- **目标**：带类型 `circle` 的社团证据下，不做误迁。
- **实际结果**：同样在 `split-candidate.js:75` 调用 `assignOwner({group:null,pid:null,yid:'912'}, 2)`，抛 `{group:null,pid:null,yid:'912'} != 2`；`read(913)` 的社团分类事实未被测试观察到后续处理。
- **客观证据**：`full-run.log:5360-5383`；栈同 10。
- **代码位置**：同 10；`src/server/identity/credit-import.js`；`src/server/platform/adapters/danbooru.js:117`（`postTagFacts` 保留标签次序和类别）；`src/server/identity/work-artist.js:23,29`（统一 D 单帖分类事实及按实际站点读取署名）。
- **对照用户裁定**：12 判为真实问题；显式社团证据不得误迁。实测该模式触发了 `assignOwner`。

### 13 · `594-gallery-native` 多署名精确匹配（`tests/integration/platform/594-gallery-native.test.mjs:117`）

- **大白话用户场景**：G/R34 一条作品的作者标签是 `other second`（两位作者），本地画师叫 `other`。用户希望系统不要把“`other` 只是 `other second` 的一部分”当成 `other` 的建表证据，不要自动把 `other` 绑到 G/R34 账号；而作品 `source` 指向 `https://x.com/author/status/7` 时，X 账号 `author` 仍应作为一手证据关联到 G/R34。
- **测试实际做的事**：内存库迁移；插 `artist_name`：1=art、2=other；G/R34 各保存账号 42；假 gallery 客户端对 `tags=art` 返回 `tags_artist:'art'`，其余返回 `tags_artist:'other second'`，`source:'https://x.com/author/status/7'`；`createProfileCache(db)(request, Infinity)` 建索引；断言 `byAccount('TWITTER:author')` 的站点排序为 `['G','R34']`（通过）、`byName('other')` 为 `[]`、`links({site:'R34',uid:'art'})` 含该 raw 链接。
- **目标**：多署名时精确匹配目标作者标签；不把合绘回链认作单人资料。
- **实际结果**：第 128 行 `byName('other')` 返回 `[{site:'G',uid:'other',name:'other'},{site:'R34',uid:'other',name:'other'}]`，期望 `[]`；`byAccount('TWITTER:author')` 已通过。
- **客观证据**：`full-run.log:5475-5503`。
- **代码位置**：`src/server/platform/adapters/gallery-booru.js:30-42`（`fetchArtist` 按 `tagTypes[name]==='artist'` 找首个作品，`artistTag===name` 才给 origin URL；`fetchPostTags` 按 `sourcePid` 精确找）；`src/server/platform/adapters/yandere.js:25-32`（`galleryTagTypes` 拆分 `tags_artist`，`'other second'` 变为 `other`/`second`）；`src/server/identity/profile-cache.js:104-137,202-233`。
- **对照用户裁定**：13 明确 Bug：账号未在建表证据链中，且不满足至少两张作品的归属证据时，不得自动绑定；多作者合作作品要区分真实个人归属。实测：`other` 仍被 G/R34 两个站点索引为 artist。

### 14 · `212-shared-image-routing` 742（`tests/integration/platform/212-shared-image-routing.test.mjs:73`）

- **大白话用户场景**：普通作品署名和封面取图应尽量少扫账号表；封面没命中时只取一次归属快照，不枚举全部账号。
- **测试实际做的事**：构造只读替身 `repo = { listSocieties: () => [], listAccounts: () => [{platform:'Y',catalogTag:'one'}], listAllAccounts() { scans++; return []; } }`；`createCoverGenerator` 的 `factsOf` 里调用 `createCoopProjection(repo)({source:'Y',tags:['one','blue'],types:{one:'artist'}}, 1, null)`；`await generator.getCover({workId:1})`；断言 `[reads,scans] === [1,0]`。
- **目标**：普通 credits 不枚举全部账号；封面 miss 只读一次归属快照。
- **实际结果**：`TypeError: repo.classifiedSources is not a function`；栈 `coop-credits.js:4:27` → `:62:14` → 测试 `factsOf:80:33` → `cover/generator.js:192:19` → `:282:12` → 测试 `:85:19`。
- **客观证据**：`full-run.log:5434-5446`；真实消费方 probe（隔离副本 `:memory:` DB + `migrate` + `createIdentityRepository` + `createCoopProjection`，日志 `targeted\probe-742.log`）：`{"hasClassifiedSources":"function","classified":["Y","D","S","G","R34"],"out":null}`，退出码 0。
- **代码位置**：`src/server/identity/coop-credits.js:2-53`（`creditIndex` 先取 `repo.listSocieties({status:'confirmed'})`，再调 `repo.classifiedSources()`）、`:57-75`（`createCoopProjection`）；`src/server/identity/repository.js:49`（真实 `createIdentityRepository` 暴露 `classifiedSources: priority.classifiedSources`）；`src/server/cover/generator.js:192,282`。
- **对照用户裁定**：14 待调查：测试替身缺接口是否影响实际署名与封面链，走真实消费方验证。实测：真实 repo 有 `classifiedSources` 函数（返回 Y/D/S/G/R34），测试替身只提供 `listSocieties/listAccounts/listAllAccounts`，故失败发生在替身测试；真实消费方 probe 可正常调用。

### 15 · `25-real-startup` stalled（`tests/integration/identity/25-real-startup.test.mjs:55`）

- **大白话用户场景**：软件启动时，本地已有 159 位画师等待用 Y 站核对身份（其中 #7 `2sham` 有作品）；用户希望启动扫描后即使某个本地文件读取卡住，身份核对流程也要启动，而不是整个停住。
- **测试实际做的事**：临时目录建库与图库；`rescan` 建 6 个文件夹；`stalled` 场景 `a0` 放 `999999 a0.jpg`；建 `2sham` 与 158 个 `otherN` 画师；共 159 个 pending 候选；给 `a1` 写 Y 绑定 60001；`stalled` 场景再往 `a0` 放 `999999 a0.jpg`（B 内容），并确认库内仍为 A 内容；启动 `src/server/main.js` 子进程（preload 注入假代理、`readFile` 对特定文件抛 `EBUSY`/阻塞）；最多等 30 秒，输出需匹配 `/startup identity discovery started pending=159/`。
- **目标**：启动扫描开始后，身份发现流程应打印 `startup identity discovery started pending=159` 并继续处理。
- **实际结果**：约 31,175ms 后未匹配；子进程输出只有：
  `R275 访问地址: http://127.0.0.1:9657/`
  `library startup scan started`
  `artist profile refresh failed D 1 no_eligible_port`
  `unrelated original blocked`
  诊断：`{"scenario":"stalled","forwarded":2,"works":0,"pending":159}`。同文件 normal/busy/locked/limited/cross 五个场景通过。
- **客观证据**：`full-run.log:5166-5184`。
- **代码位置**：`src/server/wiring/startup-jobs.js:46-71`（`libraryReady` 先打印 `library startup scan started`，启动 profile refresh，调用 `library.verifyAtStartup(queued.size ? onIndexed : undefined)`；`onIndexed` 才 `directArtists` + `discover`）；`src/server/identity/startup-discovery.js:254-255`（打印 `startup identity discovery started pending=...`）；`src/server/crawl/artist-panel-read.js:18-98`。
- **对照用户裁定**：15 待调查：区分启动流程根本未执行、被阻塞、已发请求但无身份证据；用户裁定没证据无需自动确认，流程未启动就是问题。实测 stalled 场景只有 `library startup scan started`，没有 `startup identity discovery started` 行；`forwarded=2`、`works=0`、`pending=159`。

### 16 · `25-startup-throughput` conflict=true（`tests/integration/identity/25-startup-throughput.test.mjs:33`）

- **大白话用户场景**：本地作品出现不同作者（可能是图片放错或社团混合目录未拆分）；用户最新裁定要求身份冲突交用户判定，不能靠机械的两张证据强行确认或迁图，并要清楚显示待判场景。
- **测试实际做的事**：seed `tail`（81 文件）与 `ready`（61/62 文件）两画师；`pending` 候选：`tail` 证据 [81,81]，`target` 证据 [61,62]；`conflict` 参数决定站点响应是否返回冲突作者；`indexed.direct` 设为两画师；`f.run()`；断言 `target` 候选 `status === 'confirmed'`（第 44 行）、`first` 候选 `pending`、`events.length===1`、`authors` 请求数 `conflict ? 2 : 1`、请求总数 `7+authors`、最后请求匹配 `/source%3A\*81\*/`。
- **目标（旧测试）**：`conflict=true` 时 target 仍 `confirmed`。
- **实际结果**：`conflict=true` 时 `target` 状态为 `pending`，期望 `confirmed`；诊断 `{"requests":9,"authors":2,"status":"pending"}`。`conflict=false` 场景通过（`{"requests":8,"authors":1,"status":"confirmed"}`）。
- **客观证据**：`full-run.log:5186-5204`。
- **代码位置**：`src/server/identity/startup-arbitration.js:111`（`independentAllowed = candidates.size === 1 || !repo.classifiedSources().has(source)`）、`:121`（`independent`）；`src/server/identity/startup-discovery.js`。
- **对照用户裁定**：16 覆盖此前“直接确认 A”的裁定：本地作品出现不同作者时，身份冲突需要用户判定，不能靠机械两张证据强行确认或迁图。实测：冲突时系统停在 `pending`（未自动确认），与用户新裁定方向一致，与旧测试期望 `confirmed` 不一致。

### 17 · `835-compact-prefix-inputs` 多候选确认（`tests/unit/b12/835-compact-prefix-inputs.test.mjs:49`）

- **大白话用户场景**：空库或显式新建时，输入 Y 站账号 `yid777` 命中两个候选画师（first 501 / second 502）；用户希望两个候选都进入人工确认、不自动建账号；确认第一个后，第二个候选的确认应仍可成功（旧测试预期）；未知结果（`did999`）不建画师。
- **测试实际做的事**：`identifyApp`，yTags 777 的 first/second 都是 artist，yArtists 501/502；`search.submit('did999')` 断言不建画师；`submit('yid777')` 建 `pending_identity` 画师、`getFetchScope` 为 null、无账号、两候选均 `pending`；已有画师时 `populatedSearch.submit('yid777')` 的候选不给 `candidateId`，`associate(null)` 后恢复两候选且不新增画师/账号；记录 `selectionBeforeConfirm`；POST 第一个候选 confirm 断言 200、画师 confirmed、`listSelection()` 为 `[artist.id, ...selectionBeforeConfirm]`；取消勾选；POST 第二个候选 confirm 断言 200（第 96 行）、`listSelection()` 恢复 `selectionBeforeConfirm`；再 `submit('pid555')` 自动建 9001 账号且不绑到 artist/existingId，选择追加账号画师。
- **目标（旧测试）**：两个候选可分别确认 200；未知结果不建画师；Pixiv 自动账号独立。
- **实际结果**：第 96 行第二个候选 confirm 返回 409，期望 200；第一个 confirm 已 200，画师已 confirmed；后续 Pixiv 9001 断言未执行。
- **客观证据**：`full-run.log:5528-5544`。
- **代码位置**：`src/server/identity/binding.js:103-123`（`occupiedCatalog` 对已分类平台、同画师已有不同 UID 抛 `conflict('artist_folder_conflict')`）、`:349-354`（`restoreAccount` 同样检查）；`src/web/api.js:15-16`（直接 `throw new Error(payload.error)`）。
- **对照用户裁定**：17–18 新裁定：同一画师文件夹不得绑定第二个同站不同个人的类 Danbooru 建表结果，并提示「一个画师文件夹仅支持绑定一条类danbooru建表结果」。旧测试中重复绑定该同站账号的预期失效。实测：第二次绑定 Y 账号 502 返回 409，行为方向与新裁定一致；但源码搜索未发现该指定中文提示（`api.js` 只抛 `payload.error`，错误码 `artist_folder_conflict`）。

### 18 · `835-compact-prefix-inputs` 勾选保留（`tests/unit/b12/835-compact-prefix-inputs.test.mjs:108`）

- **大白话用户场景**：来源管理首次绑定默认勾选画师；用户取消勾选后再绑定/重新绑定，应保留“不勾选”的选择。
- **测试实际做的事**：`identifyApp` 同上；`submit('yid777')` 得 pending 画师与两候选，`listSelection()` 为空；`bind('501')` POST `/api/accounts` 断言 200、画师 confirmed、`listSelection()` 为 `[artist.id]`；`setSelection(artist.id,false)`；`bind('502')` 断言 200、`listSelection()` 仍 `[]`；删除两账号（DELETE 200）后画师回 `pending_identity`；重搜 `yid777` 仍只有原画师；`bind('501')` 断言 confirmed 且 `listSelection()` 保持 `[]`。
- **目标（旧测试）**：第二次绑定 502 成功；取消勾选状态在绑定/重绑后保持。
- **实际结果**：第 134 行 `bind('502')` 的 `POST /api/accounts` 返回 409，期望 200；后续删除账号、重搜、重绑与勾选断言未执行。
- **客观证据**：`full-run.log:5546-5563`。
- **代码位置**：同 17（`binding.js:103-123,349-354`；`api.js:15-16`）；`src/web/api.js`；来源管理/勾选选择接口。
- **对照用户裁定**：17–18 新裁定使旧测试“第二次绑定同站账号 502 成功”的预期失效；但本用例中“取消勾选后保留”的断言因前置 409 未执行，当前工作树对取消勾选保留的实际表现本轮没有独立通过证据，需单列验证缺口。

### 19 · `1066-pixiv-unknown-size`（`tests/integration/download/1066-pixiv-unknown-size.test.js`）

- **大白话用户场景**：Pixiv 作品页面拿不到文件大小（未知尺寸）时，下载不能按“小文件”走 30 秒全缓冲；应使用流式取件，并带正确的 Pixiv Referer 和 cookie。
- **测试实际做的事**：真实 `createPixivClient` + 本地 HTTP 假站；全局 `fetch` 把 `https://i.pximg.net/...` 重写到 `127.0.0.1:<port>`；`/ajax/illust/9301/pages` 返回无文件大小、4000×3000 页面；图片服务返回 1700×770 PNG；验证 `stream=1`、请求携带 cookie、Referer 为 `${origin}/`、最终字节与源 PNG 相同。
- **目标**：未知尺寸不得按小文件走 30 秒全缓冲；P 生产链无尺寸响应 → `stream=1`，取件带 Pixiv Referer。
- **实际结果**：清代理后 2/2 通过（`targeted\tests_integration_download_1066-pixiv-unknown-size.test.js.log`，退出码 0）。
- **客观证据**：同日志；未访问生产 Pixiv，目标域名被重写到本地假站。
- **代码位置**：`src/server/platform/adapters/pixiv.js`；`src/server/download/transfer.js`；`src/server/download/http-get.js`；测试 `tests/integration/download/1066-pixiv-unknown-size.test.js`。
- **对照用户裁定**：19–25 待调查，需控制变量复测。本轮确认：代理变量是历史失败的控制变量；清空后通过，且测试使用本地假站/假 fetch。

### 20–22 · `1066-streaming-transfer`（`tests/unit/download/1066-streaming-transfer.test.js`）

- **大白话用户场景**：大图流式下载要逐块交付、超时能中断、字节数不符要拒绝、落盘尺寸/内容键正确、扩展名按真实版本改写；失败后不能留半份文件，重试应能恢复。
- **测试实际做的事**：假 `fetchImpl` 返回 `ReadableStream`，覆盖逐块交付、idle timeout、字节不符、流式落盘尺寸/内容键、扩展名改写、失败后无半份文件及重试恢复。
- **目标**：流式下载各环节按预期；失败不留残件；重试恢复。
- **实际结果**：清代理后 6/6 通过（`targeted\tests_unit_download_1066-streaming-transfer.test.js.log`，退出码 0）。
- **客观证据**：同日志；全部使用假 `fetchImpl`。
- **代码位置**：`src/server/download/transfer.js`；`src/server/download/http-get.js`；测试 `tests/unit/download/1066-streaming-transfer.test.js`。
- **对照用户裁定**：19–25 待调查；本轮控制变量复测通过。

### 23–24 · `1066-stream-no-content-length`（`tests/unit/download/1066-stream-no-content-length.test.js`）

- **大白话用户场景**：服务器分块返回、没有 `Content-Length` 时，下载应按实际字节接收；如果声明 5 字节实际只有 3 字节，应报尺寸不符。
- **测试实际做的事**：假 `fetchImpl` 返回无 `Content-Length` 的 `ReadableStream`；验证实际接收 3 字节且 `contentLength=null`；声明 5 实际 3 时拒绝 `download_size_mismatch`。
- **目标**：无长度分块响应按实际字节接收；声明与实际不符拒绝。
- **实际结果**：清代理后 2/2 通过（`targeted\tests_unit_download_1066-stream-no-content-length.test.js.log`，退出码 0）。
- **客观证据**：同日志。
- **代码位置**：`src/server/download/transfer.js`；`src/server/download/http-get.js`；测试 `tests/unit/download/1066-stream-no-content-length.test.js`。
- **对照用户裁定**：19–25 待调查；本轮控制变量复测通过。

### 25 · `946-debt11-production-baseurl`（`tests/unit/b12/946-debt11-production-baseurl.test.mjs`）

- **大白话用户场景**：默认生产配置下，Pixiv 账号探活失败后要能恢复；测试不能因为系统代理变量而打到错误地址。
- **测试实际做的事**：含默认生产配置经 `main.js`、preload 拦截 `www.pixiv.net/users/<uid>` 的探活恢复测试；另有注入 `platformBaseUrl` 的测试。
- **目标**：生产组合根默认配置和注入配置都能正确探活并恢复。
- **实际结果**：清代理后 19/19 通过（`targeted\tests_unit_b12_946-debt11-production-baseurl.test.mjs.log`，退出码 0）。
- **客观证据**：同日志；`www.pixiv.net` 请求被 preload 拦截，未访问生产。
- **代码位置**：`src/server/main.js` 组合根；`src/server/wiring/startup-identity.js`；`src/server/platform/` 探活链；测试 `tests/unit/b12/946-debt11-production-baseurl.test.mjs`。
- **对照用户裁定**：19–25 待调查；本轮控制变量复测通过。

### 26 · `773-corrupt-recovery-mode` F06（`tests/integration/backup/773-corrupt-recovery-mode.test.js:193`）

- **大白话用户场景**：主库损坏时，用户从旧版备份恢复；恢复前应先在备份副本上迁移到当前结构，再替换主库，同时保留原始备份字节不变。
- **测试实际做的事**：建备份环境、seed 数据、`createBackup`；关闭库后打开备份文件，删除 045 之后新增的索引/表/列（`dropCrawlReadIndexes`、`DROP TABLE site_port`、`gallery_account_health`、`port_account`、`source_reminder_snooze`，`DROP COLUMN` `backup_dir_source`、`package_root`、`force`、`note_version`），设 `PRAGMA user_version=31`、`_backup_meta.schema_version=31`；记录原备份 SHA-256；写 `pending-restore.json`；调用 `applyPendingRestore`；期望恢复到当前 `user_version`、`site_port` 为空、`_backup_meta` 不存在、`source_adapter` 有数据、备份 SHA-256 不变。
- **目标**：旧版备份恢复在替换主库前完成迁移，原备份字节保留。
- **实际结果**：`applyPendingRestore` 在 `restore.js:152` 抛 `restore_invalid`，`problems:[{code:'migration_incompatible',detail:'duplicate column name: scan_stamp'}]`；后续断言未执行。
- **客观证据**：`full-run.log:5104-5118`；测试夹具的降级 SQL 未删除 `local_file.scan_stamp`（`tests/integration/backup/773-corrupt-recovery-mode.test.js:202-220`）；迁移文件 `src/server/db/migrations/050_local_file_stamp.sql` 内容为 `ALTER TABLE local_file ADD COLUMN scan_stamp TEXT;`（51 字节）。
- **代码位置**：`src/server/backup/restore.js:130-172`（`:152` 抛 `restore_invalid`）；`src/server/backup/check.js:138-147`（`withUpgradedBackupCopy` 迁移异常写入 `migration_incompatible`）；`src/server/db.js:92-110`（`migrate`）；`src/server/db/migrations/050_local_file_stamp.sql`。
- **对照用户裁定**：26–28 用户均判 Bug：旧版备份恢复、备份预览、数据库升级保留账号及端口配置；要求查实际入口和真实老版本结构，确认是实现或测试构造因素。客观事实：本测试手工降级到 `user_version=31` 的夹具保留了 `scan_stamp` 列；同时 `report-astra-fast-start-r3.md`、`report-astra-cross-day-startup.md` 记录过相同夹具报错，并记录“真实 v31 恢复到 51 的独立脚本通过”。真实老版本结构未在本轮只读范围内重新取生产样本（禁止复制生产数据）。

### 27 · `789-readonly-prepare`（`tests/integration/import/789-readonly-prepare.test.js:12`）

- **大白话用户场景**：用户选择备份文件做导入预览，预览必须只读：不改当前库、不改备份文件字节；旧版备份也应能预览（预览内部升级副本）。
- **测试实际做的事**：内存 `current`/`old` 两库 `migrate`；old 插 artist 7；`createBackup` 得文件；第一段 `planImport` 断言预览 `counts.artist` 为 `{added:1,merged:0}`、备份字节不变、current 为空且不在事务；第二段打开该备份文件，删除 045 后新增索引/表/列，设 `user_version=31`，再 `planImport` 断言仍为 `{added:1,merged:0}` 且备份字节不变。
- **目标**：当前版备份和旧版备份都能只读预览，不改两边数据库与备份字节。
- **实际结果**：第一段通过；第二段第 52 行 `planImport` 抛 `import_incompatible`（`errors.js:3` `badRequest` 400；`plan.js:61`），底层为 `migration_incompatible`（`duplicate column name: scan_stamp`）；备份字节与 current 不变断言未执行。
- **客观证据**：`full-run.log:5385-5396`；测试降级 SQL `tests/integration/import/789-readonly-prepare.test.js:33-48` 未删除 `scan_stamp`。
- **代码位置**：`src/server/import/plan.js:56-61`；`src/server/backup/check.js:138-147`；`src/server/db.js:92-110`；`src/server/db/migrations/050_local_file_stamp.sql`。
- **对照用户裁定**：26–28 用户判 Bug；需区分实现/测试构造因素。客观事实：旧版夹具保留 `scan_stamp` 列；`planImport` 捕获迁移异常并映射为 `import_incompatible`（400）。

### 28 · `1098-unified-ports` v41 升级（`tests/integration/platform/1098-unified-ports.test.mjs:88`）

- **大白话用户场景**：老版本（v41）数据库升级到当前版本，已封存的 G/R34 凭据和自定义端口配置要逐字节保留。
- **测试实际做的事**：`setup` 内存库；删除部分索引、`site_port` 两列，`PRAGMA user_version=41`，插入 `site_port ('G',18000,1)`；保存 G/R34 凭据；记录 `platform_credential` 快照；调用 `migrate(db)`；期望凭据不变、`site_port` 行为 `{source:'G',port:18000,enabled:1,gallery_account_id:null,gallery_note:''}`、`createGalleryAccounts` 能取回凭据。
- **目标**：v41 升级保留封存凭据和已有自定义端口。
- **实际结果**：第 102 行 `migrate(db)` 抛 `duplicate column name: scan_stamp`（`db.js:105`）；后续断言未执行。
- **客观证据**：`full-run.log:5416-5432`；测试降级 SQL `tests/integration/platform/1098-unified-ports.test.mjs:91-98` 未删除 `local_file.scan_stamp`。
- **代码位置**：`src/server/db.js:92-110`；`src/server/db/migrations/050_local_file_stamp.sql`；`src/server/platform/accounts/gallery-accounts.js`；`tests/integration/platform/1098-unified-ports.test.mjs`。
- **对照用户裁定**：26–28 用户判 Bug；客观事实：v41 夹具保留 `scan_stamp` 列，`migrate` 执行 050 迁移时报重复列。

### 29 · `640-fast-start`（`tests/integration/library/640-fast-start.test.mjs:127`）

- **大白话用户场景**：桌面启动后，数据库完整性检查（`quick_check`）还在后台跑时，用户已经能打开页面、读写设置、收到事件、看瀑布流/封面/翻页，并能点 2/3/4/5 档位下载；下载应按档位落到对应目录（2→2、3→3、4→4、5→5、无档位→Reader），内容正确。
- **测试实际做的事**：`launch(context,false)` 启动子进程；preload hook 阻塞 `PRAGMA quick_check`（`640-desktop-hooks.mjs:5-16` 只拦截 `wiring/platform-clients.js` 的 `/gallery-process.js`、`download/transfer.js` 与 `cover/fetcher.js` 的 `/http-get.js`，并替换 `fs.renameSync` 发 `saved` 事件）；先检查 health ok、platform/connection connected、ui-prefs 写读 0.37、notifications 数组、download panel 数组、SSE `: connected` 与 `identity-changed`、瀑布流 40 项、封面 thumb 200 非空、翻页 page 2、purge-artist 204、重建封面 320 宽、localOnly=1 200；然后循环 tier `[2,3,4,5,null]` 调 `/api/download/request`（`force: tier===null`），每次期望 `result.created === true`，等保存文件事件，检查父目录 basename 为 tier 或 `Reader`、字节等于 original；最后 `finish()` 后 health ok、翻页 page 3。
- **目标**：检查期间读、写、事件、页面、封面、下载全部可用；首个下载 `created:true`。
- **实际结果**：第 169 行首个下载（tier=2）响应 `{"accepted":true,"created":false,"reason":"source_deferred"}`，`false !== true`；此前 health/设置/事件/瀑布流/封面/翻页/purge/重建步骤均已通过；测试耗时 6889ms 失败，后续档位、`finish`、page3 未执行。
- **客观证据**：`full-run.log:5398-5414`。
- **代码位置**：`src/server/download/deferred-request.js:4`（`RETRY_DELAY_MS=3000`）、`:55-58`（`hold` 返回 `{accepted:true,created:false,reason:'source_deferred'}`）；`tests/integration/library/640-desktop-hooks.mjs:5-16`。
- **对照用户裁定**：29 待调查：快启动真实测试失败的具体步骤。实测失败点在下载请求返回 `source_deferred`，不在读/写/事件/封面。另：`artifacts/B05/live-7562eb7-20261217-234019/report-astra-fast-start-r3.md` 记录隔离 `640-fast-start` 7/7 通过；本轮隔离全量该用例失败，两者结果不同，原样保留。

### 30 · `239-site-isolation` 821（`tests/integration/platform/239-site-isolation.test.mjs:30`）

- **大白话用户场景**：G 和 R34 共用同一个代理端口 7897；两个站点应各自有并发槽位和 429 冷却，不能因为一个站点被限流就让另一个站点也停住。
- **测试实际做的事**：启用 mock 定时器；`setup` 得 ports；先让 R34 占满 3 个槽（hold promise），再启 G 一次（应立刻启动，槽位独立），1000ms 后 `started` 为 `[['G',7897]]`；hold resolve 返回 `{status:429,retryAfter:'7'}`；等 active 和 first 完成；再启 R34（应等待冷却）和 G（应立刻再启动一次）；tick 100ms 后断言 `started` 为 `[['G',7897],['G',7897]]`；tick 7000ms 后等两者完成，断言最后为 `['R34',7897]`。
- **目标**：共享 7897 时 R34 与 G 分别计槽、调度和冷却。
- **实际结果**：第 46 行 `started` 为 `[['G',7897]]`，期望 `[['G',7897],['G',7897]]`；即 R34 的 429 冷却后，第二次 G 没有在 100ms 内启动。
- **客观证据**：`full-run.log:5448-5473`。
- **代码位置**：`src/server/platform/site-ports.js:23-33,63-110,203-239`（`routeState` 按 `sitePortKey(source, port)` 分键，429 冷却登记）；`src/server/platform/request-interval.js:4-13`（G 300ms、R34 1000ms）。
- **对照用户裁定**：30 判 Bug：G 与 R34 即使共享代理口须分别独立计槽、调度与冷却。实测第二次 G 未在 100ms 内启动。

### 31 · `1006-error-entry-real-chain` F-01（`tests/integration/b03/1006-error-entry-real-chain.test.mjs:159`）

- **大白话用户场景**：同一位画师先后两次抓取失败（先重扫失败，后增量失败，同一失败类型）。仪表盘右侧 B04 失败卡应合并计数并指向最新失败任务；左侧画师面板的旧失败行不应再是可点击的当前报错入口，点旧行应提示“该报错已更新或暂不可处理”，不打开与右侧不同的任务。
- **测试实际做的事**：`setupCrawl`；插 artist 1 confirmed；`queue.submit(1)`；`engine.fetchRecords` 恒抛 `source_unreachable`（首次失败后自动重试一次，共 2 次）；`enqueueRescan` 后左侧唯一失败行 `rescanRow.state='failed'`、`errorEntry=true`；然后 `ensureStartupRound` + `scheduler.ensureTask({scope:'incremental'})`，`executeTask` 后任务 `failed_retryable`；再读左侧 `tasks[0]`，断言 `oldRow.id === rescanRow.id`（第 186 行）、`oldRow.errorEntry === false`；B04 卡 `count===3`、`target` 指向 incremental、`entryActionOf(card).hash === '#/dashboard/task/<incremental.id>'`；调用 `RowStatus.vue` 的 `open(oldRow)` 断言 `notice === '该报错已更新或暂不可处理'` 且 `location.hash` 仍为 `#/home`。
- **目标**：同画师同类型更新失败后，左侧旧行仍是原重扫任务且 `errorEntry=false`；左右指向同一最新失败任务。
- **实际结果**：第 186 行 `oldRow.id` 为 5，`rescanRow.id` 为 2（`5 !== 2`）；后续 `errorEntry=false`、B04 count 3、target、RowStatus 断言未执行。
- **客观证据**：`full-run.log:5059-5074`。
- **代码位置**：`src/server/crawl/artist-panel-read.js:18-98`（`createArtistCrawlRead` 的 tasks 排序与 `errorEntry` 逻辑）；`src/web/artist-panel/RowStatus.vue`（行内入口）；B04 卡投影。
- **对照用户裁定**：31 判 Bug：同一画师同类型错误更新原有通知，避免错误重复。实测排序后首行是新任务（id 5），不是原重扫任务（id 2）。

### 32 · `occupancy-zero-reader`（`artifacts/B06/m1/occupancy-zero-reader.test.mjs`）

- **大白话用户场景**：文件占用/删除等场景下，目标路径占用判断应由唯一独立模块实现，并被两条生产链共同使用；历史门禁失败被记录为“本机无 `rg`”。
- **测试实际做的事**：测试名 `B06-01 / occupancy / 目标路径占用由唯一独立模块实现，且双生产链共同消费`；在隔离副本补齐 `artifacts/B06/m1/occupancy-zero-reader.test.mjs` 后单跑。
- **目标**：模块唯一、双生产链共同消费。
- **实际结果**：隔离全量通过（`full-run.log:1`，147.8ms）；单跑 1/1 通过（`targeted\artifacts_B06_m1_occupancy-zero-reader.test.mjs.log`，265.6ms）；隔离环境存在 `rg.exe`。
- **客观证据**：同日志。
- **代码位置**：`artifacts/B06/m1/occupancy-zero-reader.test.mjs`；被扫描的生产链模块（历史报告指向占用判断模块与两条下载链）。
- **对照用户裁定**：32 待调查；本轮确认历史失败为本机搜索工具/路径环境差异，补齐隔离环境后实跑通过。

### 遗漏 A · `44-localhost-only`（`tests/unit/b11/44-localhost-only.test.mjs:11`）

- **大白话用户场景**：软件只允许本机访问（`127.0.0.1`），不提供手机/局域网只读入口；测试用静态扫描核对监听语句。
- **测试实际做的事**：`createSurfaceScan(ROOT)` 读 `src/server/config.js` 断言 `host:'127.0.0.1'`、无 `R275_HOST` 覆盖；读 `src/server/main.js`，第 18 行断言 `/server\.listen\(config\.port,\s*config\.host,/` 为 true（`config.host` 后要求逗号），并断言只有一处 `server.listen(`；再扫描路由和 `0.0.0.0` 字面量。
- **目标**：监听沿用 `config.host`，只有一处监听，无局域网/手机路由。
- **实际结果**：第 18 行断言 `false !== true`（`监听沿用 config.host`）；`src/server/main.js:435` 为 `server.listen(config.port, config.host);`（`config.host` 后是右括号，没有逗号）。单跑仍失败（`targeted\44-localhost.log`）。
- **客观证据**：`full-run.log:5509-5526`；`targeted\44-localhost.log`。
- **代码位置**：`tests/unit/b11/44-localhost-only.test.mjs:18`；`src/server/main.js:435`；`src/server/config.js`。
- **对照用户裁定**：本轮全量新发现，不在原 01–32 清单；待用户裁决。

### 遗漏 B · `egress-whitelist`（`tests/unit/platform/egress-whitelist.test.js:79`）

- **大白话用户场景**：前端展示层只允许通过同源 `/api/...` 相对路径访问本地服务；不允许绝对外部 URL、XHR、WebSocket 或其他网络 API，保证前端只读本地 `/api`。
- **测试实际做的事**：扫描 `src/web` 下 `.js`/`.vue`；禁止 `XMLHttpRequest|WebSocket|http-get|https?://`；对每个文件比较 `fetch(` 总数与 `fetch('/api/...` 字面量数；唯一动态例外 `DYNAMIC_SAME_ORIGIN` 只包含 `src/web/waterfall/PreviewImage.vue`（要求唯一一次 fetch 且实参含 `const target = hdUrlOf(card);`）；同样检查 `EventSource` 只订阅 `/api/` 字面量。
- **目标**：`src/web` 的 fetch/EventSource 只使用同源 `/api/` 字面量（除已登记的预览动态例外）。
- **实际结果**：第 113 行 `3 !== 2`，消息 `src/web/waterfall/cover-api.js 的 fetch 只允许以 '/api/…' 相对路径字面量发起（§5.3 只读本地 /api）`；`src/web/waterfall/cover-api.js` 有 3 处 `fetch`（`:23`、`:33`、`:62`），其中 `:23` 为 `fetch(card.localOriginal ? hdUrlOf(card) : '/api/cover/...')`；`:33` 为 `fetch('/api/cover/schedule', ...)`，`:62` 为 `fetch('/api/cover/purge-artist', ...)`。`DYNAMIC_SAME_ORIGIN` 当前只登记 `PreviewImage.vue`。
- **客观证据**：`full-run.log:5565-5585`；`tests/unit/platform/egress-whitelist.test.js:90-116`；`src/web/waterfall/cover-api.js:23,33,62`。
- **代码位置**：`tests/unit/platform/egress-whitelist.test.js:79-118`；`src/web/waterfall/cover-api.js:23,33,62`；`src/web/waterfall/PreviewImage.vue`（已登记动态例外）。
- **对照用户裁定**：本轮全量新发现，不在原 01–32 清单；待用户裁决（是测试白名单未登记新的同源动态地址，还是前端不应有该动态 fetch，需要用户判断）。

### 遗漏 C · `scope-gate`（`tests/tools/scope-gate.test.mjs:1`）

- **大白话用户场景**：工具测试要校验派单范围路径判断；隔离副本必须带 `ledger/BATCH_PLAN.csv` 等真实台账文件。
- **测试实际做的事**：模块顶层 `loadPlan` 读取 `ledger/BATCH_PLAN.csv`（`tools/lib/scope.mjs:15`）。
- **目标**：24 项 scope-gate 规则全部通过。
- **实际结果**：全量时隔离副本缺 `ledger/BATCH_PLAN.csv`，报 `ENOENT`（`targeted\scope-gate.log`）；补齐仓库 `ledger/` 后单跑 `tests 24 / pass 24 / fail 0`（`targeted\scope-gate-with-ledger.log`，退出码 0）。
- **客观证据**：同日志；`full-run.log:5505-5507`。
- **代码位置**：`tests/tools/scope-gate.test.mjs:8`；`tools/lib/scope.mjs:15`。
- **对照用户裁定**：环境缺件，已补齐复核；不计入剩余 26 条。

---

## 4. 对照用户最新裁定逐项核验

| 用户裁定 | 裁定要点 | 本轮实测事实 | 供裁决的客观状态 |
|---|---|---|---|
| 01–02 | 确认问题：手动重下遇 429、重启后继续及原图片保护需有效 | `907-deferred-force`、`907-restart-force` 均在恢复后的重试路径抛 `invalid_source_path`（409），栈落在 `local-placement.js:29`；任务数=2、原图字节不变断言未执行 | 两用例均失败；恢复路径未完成；原图保护本轮未被断言验证 |
| 03–04 | 确认问题：同一作品更新后的版本选取与旧版已存在跳过下载均正常；不得把不同版本混为同一图片 | `1066-response-bound-version-race` 两用例均在第二次 `requestCard` 的 `existingImages` 抛 `invalid_source_path`；版本绑定/`local_complete` 断言未执行 | 两用例均失败；竞态断言本轮未走到 |
| 05 | 当前点 5 进入 5 目录符合用户预期，旧测试要求覆盖 2 目录失效；已有图（含 old 和任何数字目录）点 2/3/4/5 移到对应数字目录、不重下、只留一张、配套文件与记录一致、失败回滚；直接下载根目录 | `708-preview-overwrite` 第 28 行实际目标 `画师甲/5/907_p0.jpg`（进入 5 目录），期望旧测试的 `画师甲/2/907_p0.jpg`；后续 `task_exists`、文件覆盖、p1 未动、文件数断言未执行。`report-astra-circle-split.md` 声称已实现 `local-placement.js` 跨目录查找、移动、边车/包、回滚，但门禁报告列其“无直接用例” | 旧测试断言与新裁定冲突（实测进入 5 目录）；新裁定要求的移动/去重/配套/回滚仍缺独立通过证据 |
| 06–09 | 判为真实问题；分别核远端社团建档/显示的旧测试冲突和手动绑定、显式社团证据禁止误迁的场景 | `472-site-circle` Y/D/P 均多建 `remote`（`['group','remote']`）；`:63` 远端标签 `group` 已建 confirmed 社团。`societies.js:15-27` 对所有 `tagTypes[name]==='circle'` 建档；`listForPanel` 另按 confirmed+唯一同名本地档过滤 | 4 条失败；建档与侧栏显示确实是两层行为；旧测试期望“远端标签不建档”，当前实现“先建档、侧栏过滤” |
| 10、12 | 判为真实问题；手动绑定、显式社团证据禁止误迁 | `549` 的 `manual`、`circle anchor`、`typed circle anchor` 三模式在 `split-candidate.js:75` 调用 `assignOwner({group:null,pid:null,yid:'912'}, 2)`，测试以 `assert.fail` 捕获；其余 6 模式通过 | 3 条失败；三种输入均触发了归属调用 |
| 11 | 待调查：建表模式是否仍可能存在文件夹原档身份无证据、社团和个人混档、同 UID 冲突；具体哪个输入触发归属、是否真实可达 | `549` 的 `circle anchor` 模式中 `home` 有 `site_circle` 证据、账号 82 为 auto，仍调用 `assignOwner`；其余 `conflicting UID`、`unverified folder`、`no typed credit`、`home UID conflict`、`guest UID conflict across files`、`unbound UID conflict` 六模式通过 | 一条失败输入已定位：`circle anchor`（`assignOwner` 输入 `{group:null,pid:null,yid:'912'}`，目标 artistId 2）；真实可达性未在生产数据上验证 |
| 13 | 明确 Bug：账号未在建表证据链中，且不满足至少两张作品的归属证据时，不得自动绑定；多作者合作作品要区分真实个人归属 | `594-gallery-native`：`tags_artist:'other second'` 时 `byName('other')` 返回 G/R34 两行；`byAccount('TWITTER:author')` 通过 | 1 条失败；多署名被索引为 artist 的实测事实成立 |
| 14 | 待调查：742 仅读测试替身缺接口是否影响实际署名与封面链，走真实消费方验证 | 替身 `repo` 缺 `classifiedSources` 导致 `TypeError`；真实 `createIdentityRepository` probe 返回 `hasClassifiedSources:function`、`classified:[Y,D,S,G,R34]`，`createCoopProjection` 可调用 | 失败仅在替身测试；真实 repo 具备接口；真实封面/署名链本轮未做浏览器或生产实测 |
| 15 | 待调查：25 启动重新核查 159 画师 stalled，区分未执行/被阻塞/已发请求但无身份证据；流程未启动就是问题 | `stalled` 场景输出仅有 `library startup scan started` 等四行，未出现 `startup identity discovery started pending=159`；诊断 `forwarded:2, works:0, pending:159`；其余 normal/busy/locked/limited/cross 通过 | 1 条失败；启动扫描已开始，但身份发现启动行未打印；`forwarded=2` 说明有 2 次转发，`works=0` |
| 16 | 覆盖此前“直接确认 A”：身份冲突需用户判定，不能机械两张证据强行确认或迁图，清楚显示待判场景 | `25-startup-throughput`：`conflict=true` 时 target 为 `pending`（未自动确认），诊断 `requests:9, authors:2, status:pending`；`conflict=false` 通过（`confirmed`） | 旧测试期望 `confirmed` 与实际 `pending` 冲突；实际行为方向与用户新裁定一致，但旧测试仍失败；待判场景的 UI 展示本轮未验证 |
| 17–18 | 新裁定：同一画师文件夹不得绑定第二个同站不同个人的类 Danbooru 建表结果，并提示「一个画师文件夹仅支持绑定一条类danbooru建表结果」；保留首次/其他站点/一手站多账号/勾选选择；旧测试中重复绑定该同站账号的预期失效 | `835` 两用例均在第 2 次绑定/确认 Y 账号时返回 409（错误码 `artist_folder_conflict`）；`src/web/api.js:15-16` 直接抛 `payload.error`；源码未搜到指定中文提示；`835:108` 的取消勾选保留断言因前置 409 未执行 | 409 行为与新裁定方向一致；指定中文提示未在源码中找到；取消勾选/重绑保留本轮无通过证据 |
| 26–28 | 用户均判 Bug：旧版备份恢复、备份预览、数据库升级保留账号及端口配置；查实际入口和真实老版本结构，确认实现或测试构造因素 | 三用例均因迁移 `050_local_file_stamp.sql` 的 `duplicate column name: scan_stamp` 失败：773 `restore_invalid`、789 `import_incompatible`（400）、1098 `migrate` 直接抛错；三处旧版夹具都未删除 `local_file.scan_stamp`；`report-astra-fast-start-r3.md`、`report-astra-cross-day-startup.md` 记录真实 v31 恢复脚本通过 | 3 条失败；夹具保留 `scan_stamp` 是客观事实；真实老版本结构与真实恢复本轮未重新取生产样本验证 |
| 30 | Bug：G 与 R34 即使共享代理口须分别独立计槽、调度与冷却 | `239-site-isolation` 第 46 行 `started` 仅 `[['G',7897]]`，第二次 G 未在 100ms 内启动；期望两条 G | 1 条失败；共口独立调度未达测试预期 |
| 31 | Bug：同一画师同类型错误更新原有通知，避免错误重复 | `1006` 第 186 行 `oldRow.id` 为 5、`rescanRow.id` 为 2；后续 `errorEntry=false`、B04 count 3、target、RowStatus 提示断言未执行 | 1 条失败；排序后首行不是原重扫任务 |
| 11、14、15、19–25、29、32 及遗漏 | 先等事实复核，不预判实现 | 19–25 清代理后全部通过（19:2/2、20–22:6/6、23–24:2/2、25:19/19）；32 隔离全量/单跑通过；29 首个下载 `source_deferred`；遗漏 A（44 正则逗号）、遗漏 B（egress cover-api 3 处 fetch）、遗漏 C（scope-gate 缺 `ledger/`，补齐后 24/24 通过） | 19–25、32 本轮通过；29、遗漏 A、遗漏 B 待裁决；遗漏 C 为环境缺件 |

---

## 5. 台账各项与现有工作树、报告、已有执行席成果的关联

> 既有 `astra` 未验收/未通过验收的源码、报告、红绿测试、快照按“可信度较高的原始材料”保留并核对；以下只描述已交付内容、仍缺验证与实测事实，不假定“已改=已交付=已装载”。

### 5.1 已有执行席成果（报告声称已交付，当前工作树可见对应改动）

依据 `report-astra-circle-split.md` 与 `report-group-gate-circle.md`，以及当前工作树 `git status` 中的未提交改动（`src/server/identity/*`、`src/server/download/*`、`src/server/platform/*`、`src/server/waterfall/*`、`src/server/wiring/*` 等）：

- **社团与个人排序**：`src/server/identity/coop-credits.js`（`creditIndex` 统一消费分类站集合、已确认社团名和有序标签；第一位个人优先，无个人时取第一位社团；瀑布流主作者与参与者共用）。
- **原档保留**：`src/server/identity/credit-import.js`（`retainedAccount`）；拆分时原档保留跨站绑定，其他个人画师按可确认本地图独立建档/复用。
- **本页匹配**：`src/server/waterfall/card-file.js`（`fileBelongsToCard`），瀑布流与迁图共用版本行或同站作品号及页码。
- **本地移动与配套**：`src/server/download/local-placement.js`（`existingImages` 跨目录查找根/数字档/old；`place` 移动、去重、旋转文件、同名包、图库记录、事务回滚）；`src/server/download/card-resolver.js:134-190`（tier 优先本地移动，即使详情传 `force` 也不重新取原图；直接下载用根目录，详情直接下载以移到根目录的服务端路径覆盖）；`src/server/download/domain.js:74`（注入图库、版本、任务仓储与通知）；`src/server/download/service.js:144,194,253`（传递当前点击有效性，本地完成无需 URL 或新任务，仍释放等待请求）。
- **类 Danbooru 同站账号限制**：`src/server/identity/binding.js:103,108,126,162,349`（同一分类站的不同有效 UID 在新增及恢复时均受约束；自动冲突进候选，人工冲突拒绝；不同平台、Pixiv 等一手站不受同站限制）。
- **候选迁图/拆分**：`src/server/identity/split-candidate.js:14,69,80,89,106,121`（按 UID、现有目录复用或独立建档，只重新归属该账号；原档其他平台绑定不复制；复用 `library/split-folder.js:10` 移图、旋转文件与 `.mpkg`；纯社团作品可建目录档，不虚构个人 UID）。
- **发现/补查与作品署名**：`src/server/identity/discovery-requests.js:45,54`；`src/server/identity/input-resolve.js:236,269,298,310`；`src/server/identity/work-artist.js:23,29`；`src/server/wiring/startup-identity.js:112`；`src/server/platform/adapters/danbooru.js:117`；`src/server/platform/adapters/gallery-booru.js:30,38`。
- **其他 B05 报告记录但未在本轮重新实测的成果**：
  - `report-astra-fast-start.md`、`report-astra-fast-start-r3.md`、`report-astra-cross-day-startup.md`：快启动/跨日备份改动；r3 记录隔离 `640-fast-start` 7/7 通过；跨日 781 红绿通过；真实 v31 恢复独立脚本通过；生产 64 MiB/120000 行合成验证通过；真实生产冷启与性能未判 PASS。
  - `report-astra-general-circle-identity.md`：三组定向 204 项、202 通过、2 失败（539 两处旧断言在基线即失败）；未接触生产。
  - `report-group-real-db-measure.md`：真实库约 2.600GB；冷启动 5.76s 监听、5.85s Opening；attach 在约 870s 后，首次卡片/封面 875s；真实下载 tier 3 完成；性能短板未完全达成几秒可用。
  - `report-download-stop-and-resolution-chain.md`、`report-circle-and-download-grill.md`、`report-circle-attribution-and-badge.md`、`report-resolution-admission-options.md`：调研/历史事实，不证明已施工。

### 5.2 仍缺验证（报告自身与门禁报告列出的覆盖缺口）

1. `local-placement.js`、`createLocalPlacement`、`fileBelongsToCard` **无直接用例**。
2. 2/3/4/5 档位跨目录迁移、只留一张、`.mpkg`/`.rot`/图库一致、失败回滚、`force` 行为**无直接测试**；`708` 只覆盖到第 28 行即失败，后续覆盖/文件数断言未执行。
3. `binding.restoreAccount` 同分类站不同 UID 冲突**无专门用例**。
4. `discovery-requests.js` 新逻辑**无直接用例**。
5. `gallery-booru.js` 多署名精确匹配、实际 id 精确查找、有序标签**无专门测试**（`594` 仅覆盖部分并失败）。
6. `waterfall/card-file.js` 跨站同号、Pixiv 页码边界**无直接单测**。
7. `835:108` 的“取消勾选后绑定及重新绑定保留选择”断言因前置 409 未执行，**无通过证据**。
8. `25-startup-throughput` 冲突时的“待判场景清楚显示”**未做 UI/浏览器验证**。
9. 真实库拆分、真实图库/包、首次收录与抓取完成情况**未核实**；`report-astra-circle-split.md`“未交付与保留边界”明确本轮只交付代码与报告。
10. `640-fast-start` 存在结果差异：`report-astra-fast-start-r3.md` 记录隔离 7/7 通过，本轮隔离全量第 127 行失败（首个下载 `source_deferred`）；两者均为原始记录，未做归因。
11. 真实 v31 恢复、真实 v41 升级、真实旧版备份预览**未在本轮重新取生产样本复测**（只读边界，禁止复制生产数据）。

### 5.3 可能不符合最新裁定或与测试预期冲突的实测事实

| 事项 | 实测事实 | 关联裁定/测试 |
|---|---|---|
| 708 落点 | 实际 `画师甲/5/907_p0.jpg`，旧测试期望 `画师甲/2/907_p0.jpg` | 05 新裁定：点 5 进 5 目录符合预期，旧测试失效 |
| 25-throughput 冲突 | `conflict=true` 时 target 为 `pending`，旧测试期望 `confirmed` | 16 新裁定：冲突需用户判定，不能机械确认/迁图 |
| 835 重复绑定 | 第 2 个 Y 账号 502 返回 409 `artist_folder_conflict`，旧测试期望 200；源码未搜到指定中文提示 | 17–18 新裁定：同文件夹不得绑定第二个同站不同个人账号，并提示指定中文 |
| 472 建档 | `recordSiteCircles` 对 `tagTypes[name]==='circle'` 全部记录/建档（含远端 `remote`、远端 `group`）；`listForPanel` 另按 confirmed+唯一同名本地档显示 | 06–09 真实问题；旧测试期望远端标签不建档 |
| 549 归属调用 | `manual`、`circle anchor`、`typed circle anchor` 三模式调用 `assignOwner`，输入 `{group:null,pid:null,yid:'912'}`、artistId 2 | 10、12 真实问题；11 待调查 |
| 594 多署名 | `byName('other')` 返回 G/R34 两行 | 13 明确 Bug |
| 26–28 旧版夹具 | 773/789/1098 三处夹具保留 `local_file.scan_stamp`，迁移 050 报 `duplicate column name: scan_stamp` | 26–28 用户判 Bug；需区分实现或测试构造因素 |
| 239 共口 | 第二次 G 未在 100ms 内启动 | 30 Bug |
| 1006 失败行 | 排序后 `oldRow.id` 为 5，不是原重扫任务 2 | 31 Bug |
| 640 首个下载 | tier=2 请求返回 `created:false, reason:'source_deferred'` | 29 待调查 |
| 44 监听 | 测试正则要求 `server.listen(config.port, config.host,`（带逗号），源码为 `server.listen(config.port, config.host);` | 遗漏 A，待裁决 |
| egress 静态扫描 | `cover-api.js` 3 处 fetch，动态例外只登记 `PreviewImage.vue` | 遗漏 B，待裁决 |
| 212 替身 | 测试替身缺 `classifiedSources`；真实 repo 有该函数并返回 Y/D/S/G/R34 | 14 待调查 |
| 25-real-startup stalled | 仅打印 `library startup scan started`，无 `startup identity discovery started pending=159`；`forwarded:2, works:0` | 15 待调查 |
| 19–25 代理 | 清空 `HTTP_PROXY/HTTPS_PROXY/ALL_PROXY` 后全部通过；测试用本地假站/假 fetch | 19–25 待调查，控制变量已复测 |
| 32 occupancy | 隔离全量与单跑通过；环境有 `rg.exe` | 32 待调查，环境差异已复核 |

### 5.4 不假定“已改=已交付=已装载”

- 当前仓库 HEAD 仍为 `7562eb7`；工作树中 `src/`、`tests/` 有大量未提交改动；`pending-user-requirements-20261219.md` 明确“已确认最新推送仍为 7562eb7；后续实际装载的进程版本需在获准实机核查时确认：不能用未提交或构建成功判断服务已经装载”。
- `report-group-circle-y123-binding.md` 记录真实库中 `niliu_chahui` 与 Y1–Y4 的历史现状及缺陷；当前代码已变化，本轮未对真实库做任何写操作，也未重新读取生产库确认现状。
- `report-astra-fast-start-r3.md`、`report-astra-cross-day-startup.md` 的隔离通过记录与本轮隔离全量结果并非同一批数据；本轮未构建共享 `dist`，未重启生产，未确认任何新进程已装载。
- 下载停止按钮：`src/server/download/routes.js:1-27` 目前只有 `/api/download/request`、`/panel`、`/history`，未见 stop 接口（对应 `report-download-stop-and-resolution-chain.md` 的调研）。
- 尺寸门槛：`src/server/download/size-admission.js:13-16` 仍硬编码 `width < 1700 || height < 770`（对应用户“取消正式下载固定宽高门槛”的待整改项）。
- 社团标签颜色：`src/web/waterfall/PreviewToolbar.vue:258-278` 仅见 `tag_type_artist/copyright/character`，无 `tag_type_circle`；`report-circle-and-download-grill.md` 记录当前 circle 落到通用 `--pt-tag-bg`/`--pt-tag-text`（`#c2e7ff`/`#1a73e8`），原件为 `#26C6DA` + 白字（B05 报告记录，未在本轮重新计算真实 CSS）。
- 下载角标层级：`src/web/waterfall/WaterfallCard.vue:285-296` 仍 `.dl-badge z-index: 50`；`report-circle-attribution-and-badge.md` 记录与 `.artist-panel position:fixed; z-index:5` 的比较及需浏览器实测，本轮未做浏览器实测。

### 5.5 保留的原始材料清单

- 本目录（`artifacts/B03/circle-y123-20261218/`）：`dispatch-draft-user-adjudications-20261219.md`、`dispatch-group-user-adjudications-20261219.md`、`dispatch-astra-circle-split.md`、`dispatch-group-gate-circle.md`、`pending-user-requirements-20261219.md`、`report-astra-circle-split.md`、`report-group-gate-circle.md`、`report-group-circle-y123-binding.md`、`magpie-group-user-adjudications-review-20261219.log`（本轮派单/唤醒记录）。
- `artifacts/B05/live-7562eb7-20261217-234019/`：`report-astra-general-circle-identity.md`、`report-astra-general-circle-continuation.md`、`report-astra-fast-start.md`、`report-astra-fast-start-r3.md`、`report-astra-cross-day-startup.md`、`report-group-cross-day-acceptance.md`、`report-group-general-circle-gate.md`、`report-download-stop-and-resolution-chain.md`、`report-circle-and-download-grill.md`、`report-circle-attribution-and-badge.md`、`report-resolution-admission-options.md`、`report-review.md`、`report-group-real-db-measure.md`、`cross-day-live-review/report-review.md`。
- 隔离证据（仓库外）：`D:\tmp\r275-isolated-20261219\full-run.log`、`D:\tmp\r275-isolated-20261219\targeted\*.log`（含 44、egress、scope-gate、probe-742、640/773/789/1098/1006/212/239/594/835/25/472/549/907/1066 等单项日志）。
- 历史日志（只读保留，不覆盖）：`D:\tmp\r275-gate-full-test-group.log`（2,210 行，无汇总）、`D:\tmp\gate-fail-summary.txt`（另一轮 27 项）、`D:\tmp\r275-gate-full-20261218-a`（历史路径）。

---

## 6. 待用户逐项裁决事项（只列问题，不含方案）

1. **05（708）**：旧测试要求点 5 覆盖 2 目录，实测进入 5 目录；用户已裁定“点 5 进 5 目录符合预期、旧测试失效”。请确认是否按新裁定登记旧测试失效，以及“已有图点 2/3/4/5 移动/去重/配套/回滚”的验收由哪一批执行。
2. **06–09（472）**：用户判为真实问题；需裁决“远端标签是否允许先建档再由侧栏过滤”，还是“远端标签完全不建档”。两条历史规则是否存在分别针对“建档”和“侧栏显示”的不同裁定，请明确。
3. **10–12（549）**：`manual`、`circle anchor`、`typed circle anchor` 三模式已实测调用 `assignOwner`；请裁决三者是否都按“真实问题”处理，以及 11 的“真实可达风险”是否需要真实库只读取证（需另行授权）。
4. **13（594）**：`byName('other')` 在 `tags_artist:'other second'` 时返回 G/R34 两行；请确认按明确 Bug 进入整改。
5. **14（212）**：失败只在只读测试替身缺 `classifiedSources`；真实 repo probe 通过。请裁决是补测试替身，还是仍需检查真实封面/署名链。
6. **15（25-real-startup stalled）**：实测未打印 `startup identity discovery started`，`forwarded:2, works:0, pending:159`；请裁决 stalled 场景下“流程未启动”的验收口径。
7. **16（25-throughput）**：冲突时实际停在 `pending`（与新裁定一致），旧测试期望 `confirmed`；请确认旧测试失效，并明确“待判场景”的验收方式。
8. **17–18（835）**：第 2 个同站 Y 账号返回 409 符合新裁定方向；但指定中文提示「一个画师文件夹仅支持绑定一条类danbooru建表结果」未在源码中找到；`835:108` 取消勾选保留断言未执行。请裁决提示文案与勾选保留的验收归属。
9. **26–28（773/789/1098）**：三处旧版夹具保留 `local_file.scan_stamp`，迁移 050 报重复列；`astra` 报告称真实 v31 恢复脚本通过。请裁决是“夹具构造问题”还是“实现仍需兼容真实老版本”，并明确真实老版本取证的授权边界。
10. **29（640-fast-start）**：首个 tier=2 下载返回 `source_deferred`，此前读/写/事件/页面/封面步骤通过；`astra` r3 报告记录隔离 7/7 通过。请裁决该差异的验收口径。
11. **30（239）**：第二次 G 未在 100ms 内启动；请确认按 Bug 进入整改。
12. **31（1006）**：排序后 `oldRow.id` 为 5（新任务），不是原重扫任务 2；请确认按 Bug 进入整改。
13. **19–25、32**：清代理/补齐隔离材料后通过；请确认是否按“环境控制变量通过”销账，还是仍需补真实运行证据。
14. **遗漏 A（44）**：`main.js:435` 为 `server.listen(config.port, config.host);`，测试正则要求 `config.host,`；请裁决是测试正则问题还是监听调用需调整。
15. **遗漏 B（egress）**：`cover-api.js:23` 的动态同源地址未登记在 `DYNAMIC_SAME_ORIGIN`；请裁决是白名单登记问题还是前端不应有该动态 fetch。
16. **遗漏 C（scope-gate）**：补齐 `ledger/` 后 24/24 通过；请确认按隔离材料缺件处理。
17. **台账口径**：原报告 34 失败与可辨识 31 条不一致，历史日志无汇总；本轮隔离全量 3839/3810/27/2（补齐材料后剩余 26 条）。请确认以本报告名单作为后续裁决/派单基准。
18. **第二阶段授权**：本轮只完成第一阶段；第二阶段（astra 整改）及后续门禁/发布尚未授权，等待用户逐项裁决后再发令。

---

## 7. 复现命令与边界声明

### 7.1 复现命令（隔离副本）

```powershell
# 进入隔离副本（已与工作树 src/tests/tools 做 SHA-256 比对 DIFF_COUNT=0）
Set-Location 'D:\tmp\r275-isolated-20261219\repo'

# 清空代理变量（避免仓库默认 HTTP_PROXY=127.0.0.1:7897 干扰本地假站）
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
Remove-Item Env:http_proxy,Env:https_proxy,Env:all_proxy -ErrorAction SilentlyContinue

# 全量串行（本轮结果：tests 3839 / pass 3810 / fail 27 / skipped 2 / exit 1）
node --test --test-concurrency=1 *> 'D:\tmp\r275-isolated-20261219\full-run.log'

# 单项/控制变量示例（日志见 targeted\）
node --test tests/integration/download/1066-pixiv-unknown-size.test.js
node --test tests/unit/download/1066-streaming-transfer.test.js
node --test tests/unit/download/1066-stream-no-content-length.test.js
node --test tests/unit/b12/946-debt11-production-baseurl.test.mjs
node --test tests/tools/scope-gate.test.mjs
node --test tests/unit/b11/44-localhost-only.test.mjs
```

### 7.2 边界声明

- 本报告仅新增 `artifacts/B03/circle-y123-20261218/report-group-user-adjudications-20261219.md`；临时测试证据仅写入仓库外 `D:\tmp\r275-isolated-20261219\`。
- 未修改任何产品源码、测试、需求原件、验收矩阵、生产库、真实图库、`dist`、配置或凭据；未重启生产；未提交、推送或派发其他席位；未轮询。
- 报告只陈述客观事实、测试实际行为、代码位置与证据，不含根因推断或整改方案；后续归因与整改由 `astra` 独立执行，等待用户逐项裁决与授权。
