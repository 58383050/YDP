# B08 M1 审核 r1 整改报告（F01—F05）

执行席：CLI Claude Code Sonnet 5.5 High（续会话 `0f7a19e8-3549-4f62-a48c-bd77ef062faa`）。依据 `artifacts/B08/review/B08-m1-build-second-r1.md` §6。

## 0 请主控先看

1. **本轮没有运行任何命令。** 本会话 Bash／PowerShell／Glob／Grep 全部报 `uv_spawn`。下列代码与用例**均未实跑**：没有红态记录、没有绿态结果、体积与四校验器未复核。
2. **有两处写入超出列举的授权文件**（F05 要求接通 A04、A15，两域此前没有可用的列表读面）：
   - 新文件 `src/server/identity/candidate-reads.js`（只读：待确认候选 id）。
   - `src/server/dpy/repository.js` 新增 `listUnresolvedTargets()`（只读）。
   - 另有 `src/server/wiring/login-facts.js`（新配线模块，按首轮「独立配线模块」条款）。
   不认可则撤销前两处，并同时删去 `cards.js` 的 A04／A15 分支。
3. **r1 登录探针 `repro-login.mjs` 预期仍输出 `important: []`**：它按旧签名装配（不传 `dataDir`／`platformRepo`），且夹具只激活内存会话、没有 `platform_account` 行。等价且走生产签名的回归在 `tests/integration/notifications/1054-login-restart.test.js`。
4. **r1 备份探针 `repro-backup.mjs`** 会校验 `backup/create.js` 与 B07 基线同 SHA；本轮未改 `create.js`（修在 `format.js`）。

## 1 逐项根因与改法

| 项 | 根因 | 改法 | 回归用例 |
|---|---|---|---|
| F01 | C04 只看行状态，不看错误 | `cards.js:8` 只认网络类错误码且仅取 `failed` 行 | unit `1051`（`C04_DISK_ERROR`）；integration `1051`（真实执行器：连接失败出卡、`ENOSPC` 不出卡） |
| F02 | 合并键只有画师，计数取任务累计 `fail_count` | `cards.js:29` 按当前故障链的失败事件，键 `B04:画师:类型`，次数＝该类型事件数 | unit `1054`、integration `1048`（`N01_DISTINCT_TYPES`） |
| F03 | 无登录与 DPY 事实读面接线 | `wiring/login-facts.js` 按行读事实日志（该日志约定的消费方式）；`main.js` 登录成功补记 `login_bound`；A15 经 `listUnresolvedTargets()` | integration `1054-login-restart`（`N04_LOGIN_RESTART`）、`1053-dpy-and-candidate-providers` |
| F04 | 新受管表只接了写出侧 | `backup/format.js` `selectManagedRows` 对源库中不存在的表按零行；`import/tables.js` 登记自然键，`import/snooze.js` 合并 | integration `1-snooze-restore-and-import`（`B07_TO_B08_RESTORE`、`B08_BACKUP_IMPORT`、合并只前进） |
| F05 | `ZONE_OF` 仅测试读取；A04／A15 无生产实参 | `ZONE_OF` 取消导出；A04、A15 接入 `notification-domain.js` | unit `1052`；integration `1053-dpy-and-candidate-providers` |

同类排查：`buildCards` 的 8 个入参现在全部有生产实参；受管表的消费端核过备份生成、恢复、导入预览与合并、摘要哈希（`diff.js` 只比对列名实体，不涉及本表）。

补充事实：

- A02 为什么需要 `login_bound`：会话态在进程内，重启后重新登录返回 `activated`，不发 `login_restored`；只读失效事实会让卡永远挂着。
- A15 为什么不用 `latestDecisionOf`：重试与原计算决定序相同，该查询无次序保证，会把已重试成功的旧失败当现状。
- 抓取时间改取失败事件的 `ts`：`crawlRepo.updateTask` 不更新 `updated_at`。**同一现象会影响 B04 `task-view.js` 的「24 小时内完成」判定（也影响诊断包的任务状态集），属存量问题，本轮未改，请另行登记。**

## 2 `[选择]`

- C04 只取正式下载任务。尚未建任务的来源等待项（`download_deferred`）不记录等待原因（限流、缺登录、空响应与断网同形），本轮不出卡。**代价：断网状态下新点击的下载只进等待项，看不到 C04。** 要覆盖需下载域持久化等待原因（改 `download/**` 与新迁移，未授权）。
- 导入合并只前进：次数与到期时刻各取较大者。
- 画师移除不清 DPY 记录，聚合时过滤掉已不存在的画师。
- 账号停用后不再提示该平台登录失效。

## 3 账目

- `fill.json`、`rule-table.md`、`m1/rows-b08-m1.csv` 已按新行号回写（手工编辑，未跑导出器）。计数不变：7 已实现／4 待依赖／13 待填。
- 1053、1054 的 `depends` 补登 A01（M3）与 A09 提供面。
- 请主控裁定：1048 现记「已实现」，但与 1047／1051 一样，普通区的界面展示要到 M2。
- 旧报告 `report-b08-m1-build.md` 按「证据只增不改」未改动，其门禁数字与指纹只对整改前候选有效。

## 4 最高要求第 2—5 项

- **第 2 项**：`notifications/*` 仍只依赖本域与 `errors.js`；提供方全经 `wiring` 注入公开读面；零 `extends`；无新增模块级可变状态。单文件体积未实测（新文件均很小；`main.js` 按增减行估算约 19,27x B，须实测 ≤19500）。
- **第 3 项**：网络类判定、合并键、登录现状、DPY 现状各一处实现。
- **第 4 项**：无仅测试读取的公开导出（`ZONE_OF` 已收回）；无无实参的出卡分支。零读者须由 `verify-readers` 复核。
- **第 5 项**：事实日志文件名收为 `platformFactsFile()` 一处（原在 `main.js` 内联）。

## 5 主控须实跑

```
node --test --test-concurrency=1 "tests/unit/notifications/*.test.js" "tests/integration/notifications/*.test.js" "tests/integration/logs/*.test.js"
npm test
node tools/verify-batch-plan.mjs ; node tools/verify-schedule.mjs ; node tools/verify-batch-table.mjs B08 ; node tools/verify-readers.mjs
node tools/export-contract.mjs --seqs "31,34,39,1047-1054" --out artifacts/B08/m1/contract-snapshot.json
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
(Get-Item src/server/main.js).Length
```

B08_M1_REMEDIATION_R1: CODE_WRITTEN 5/5 · NOT_RUN

- 收尾夹具修复：`773-corrupt-recovery-mode` 与 `789-readonly-prepare` 的旧版备份改为固定降到 031（删 033 暂缓表与 032 两列）；`src/` 与迁移未改，本会话未运行，待主控实跑。
- 1048 口径裁定（主控）：与 1047／1051 同口径，普通区前端展示归 `@B08 M2`，`fill.json` 改为「待依赖」；计数为 6 已实现／5 待依赖／13 待填（取代第 3 节旧计数与待裁定项）。
- `rule-table.md` 由主控跑 `export-batch-table.mjs B08` 重生；`m1/rows-b08-m1.csv` 不在本次可写范围，1048 行仍记「已实现」，需主控同步。
