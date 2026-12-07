# CLOSING-29 一审 r2（B02：19 行 + 1086 账目同步）

- 审核对象：`artifacts/closing-29/first-review-r1.md`（四项阻断 F-01—F-04）、`artifacts/closing-29/rem-r1.md`、最终工作树 Diff、`tests/` 直接消费方。
- 审核日期：2026-12-07
- 审核范围：r1 四项阻断的根因与回归、rem-r1 红→绿证据、最终 Diff 的联动回归、定向与全量门禁、账目同步。
- 结论：**PASS**。

## 1. 审核方法

1. 逐项回读 `G-CAND-09`（seq 9）、`G-CAND-65`（seq 60）、`G-CAND-82`（seq 76）、`G-CAND-94`（seq 88）原文，核对 rem 的改法是否只收紧原规则、是否新增第二套事实。
2. 逐行读 `src/server/platform/adapters/registry.js`、`konachan.js`、`wiring/platform-clients.js`、`platform/source-routes.js`，核对 import/调用面与真实入口。
3. 独立复跑 r1 定向用例、`88/60` HTTP 用例、9/60/76/516 直接消费方用例；独立复跑全量 `node --test --test-concurrency=1`。
4. 复核单文件体积、四支校验器、需求包核查、`scan-konachan-net`、派单头机检与账目分布。

## 2. 四项阻断复核

### F-01（P0，seq 9 + seq 88）：K 固定目标域

- 实现：`src/server/platform/adapters/konachan.js:13-15` 新增纯函数 `fixedOriginFor(source)`，K 唯一映射 `KONACHAN_ORIGIN`；`src/server/platform/adapters/registry.js:102-105` 在六阶段探测前拒绝 `origin !== fixedOrigin`（400 `fixed_source_origin`）；`src/server/wiring/platform-clients.js:14` 的 `originOf` 对 K 强制返回同一常量，不再读取可改写的 `source_adapter.target_domain`；`src/server/db/migrations/009_platform.sql:66` 的 K 种子仍为 `https://konachan.com`。
- 反例证据：`tests/integration/platform/88-instance-registration.test.mjs:133`（registry 面 K + 本地 origin 被拒，K 仍 `pending_verification`）；`tests/integration/platform/88-source-routes-http.test.mjs:64`（HTTP 面 400 `fixed_source_origin`）；`tests/unit/platform/9-konachan-com-only.test.mjs:14,26`（DB 写入 `.net` 也不参与客户端构造；`src/` 负向扫描 0 命中）。
- 独立复跑：`node --test --test-concurrency=1 tests/integration/platform/88-instance-registration.test.mjs tests/integration/platform/88-source-routes-http.test.mjs tests/unit/platform/9-konachan-com-only.test.mjs` → `10 tests / 10 pass / 0 fail`，exit 0。
- 判定：**CLOSED**。K 的目标域现在只有一个权威事实，注册入口无法写入第二个目标域。

### F-02（P0，seq 88）：认证阶段 429 不得当作已拒绝

- 实现：`src/server/platform/adapters/registry.js:136` 通过分支只接受 `http_401` / `http_403`；429 落入失败分支，`failedStage='auth'`、`outcome='http_429'`、`failed.auth.outcome='expected_rejection_got_http_429'`，不写 `source_adapter`。
- 反例证据：`tests/integration/platform/88-instance-registration.test.mjs:113` 断言 `passed=false`、`failedStage='auth'`、outcome 为 `expected_rejection_got_http_429`、DB 无 X 行。
- 独立复跑：`tests/integration/platform/88-instance-registration.test.mjs` 单文件 → `6 tests / 6 pass / 0 fail`（含该用例）；红态日志 `artifacts/closing-29/rem-r1-red-88.log` 记录整改前 `true !== false`。
- 判定：**CLOSED**。429 只作为可重试/限流结果登记（`classifyOutcome('http_429')` 归 temporary），不再冒充“无效凭据已被拒”。

### F-03（P0，seq 88）：空作品列表不得跳过原图阶段

- 实现：`src/server/platform/adapters/registry.js:143` 对 `list.length === 0` 直接返回 `failedStage='original_image'`、`outcome='no_verifiable_post'`；`registry.js:146` 把“有作品但缺 `file_url`”单列为 `missing_file_url`，两者都不进入 active。
- 反例证据：`tests/integration/platform/88-instance-registration.test.mjs:123` 断言空列表 `passed=false`、失败阶段 `original_image`、最后一条 outcome `no_verifiable_post`、DB 无 X 行。
- 独立复跑：同上单文件 → `6 tests / 6 pass / 0 fail`（含该用例）；红态日志同一文件记录整改前 `true !== false`。
- 判定：**CLOSED**。空列表不再被标记 `original_image: ok`，也不置 active。

### F-04（P0，seq 88 + seq 60）：`POST /api/sources/...` HTTP 级回归

- 实现/入口：`src/server/platform/source-routes.js:37-44` 的 `POST /api/sources/instances` 只转调 `registry.runVerification`；生产装配在 `src/server/http/routes.js:225`，与测试使用同一 `createSourceRoutes` 工厂。
- HTTP 用例：`tests/integration/platform/88-source-routes-http.test.mjs:64`（K + 本地 origin → HTTP 400 `fixed_source_origin`，K 仍 pending）与 `:74`（X 验收通过 → HTTP 200，`adapter.state='active'`，`GET /api/sources` 同步可见）；`tests/integration/platform/60-source-toggle-http.test.mjs:34`（X 关闭/启用往返，P/Y/D 400 `base_source_not_closable`，未知源 404）。
- 独立复跑：`88-source-routes-http.test.mjs` + `60-source-toggle-http.test.mjs` → `3 tests / 3 pass / 0 fail`，exit 0；红态日志 `rem-r1-red-88http.log` 记录整改前 `200 !== 400`。
- 判定：**CLOSED**。r1 O-02 的入口覆盖缺口已补，F-01 的 HTTP 面有回归保护。

## 3. 红→绿证据

- 用例文件 mtime `19:34:44—19:34:57`，红态日志 `rem-r1-red-88.log` / `rem-r1-red-88http.log` mtime `19:35:07—19:35:08`，实现文件 mtime `19:35:19—19:35:34`；顺序为“用例（红）→ 实现（绿）”，可复现。
- 红态：`88-instance-registration.test.mjs` 3 fail（429、空列表、K），`88-source-routes-http.test.mjs` 1 fail（K 200!==400）。
- 绿态：本单独立复跑 8 文件定向集 → `19 tests / 19 pass / 0 fail`，exit 0；与 `rem-r1-green-targeted.log` 的 19/19 一致。

## 4. 门禁复核（最终树，独立复跑）

| 项目 | 命令 | 实际输出 |
| --- | --- | --- |
| 全量测试 | `node --test --test-concurrency=1` | `tests 2854 / pass 2853 / fail 0 / cancelled 0 / skipped 1 / todo 0`，`duration_ms 778085.6085`，exit 0 |
| 单文件体积 | `src/`、`tests/` 按 pre-commit 12 后缀过滤，`Length -gt 20000` | `SCANNED=1473 CODE_COUNT=0` |
| 分批计划 | `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| 排期 | `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| B02 批次表 | `node tools/verify-batch-table.mjs B02` | 末行 `PASS BATCH-TABLE B02`（46 已实现 / 18 未实现 / 4 不涉及 / 7 待依赖） |
| B01 批次表 | `node tools/verify-batch-table.mjs B01` | 末行 `PASS BATCH-TABLE B01`（1 / 8 / 1） |
| 零读者 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=2012` |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`（files=102、G=536、nonG=572、old_implementation_payloads=0） |
| K 负向扫描 | `node tools/scan-konachan-net.mjs` | `PASS konachan-net hits=0（K 目标域仅 konachan.com）` |
| 派单头 | `node tools/check-dispatch.mjs artifacts/closing-29/dispatch-first-review-r2.md` | `OK ... (11 lines)` |

说明：全量计数与 `rem-r1-full.log` 的 2854/2853/0/1 一致；该日志 mtime `19:51:45` 早于 516 用例最后一次保存 `19:52:19`，本单全量复跑覆盖最终树，计数不变。

## 5. 直接消费方联动回归

- `platform-clients.js`：`originOf`（`:14`）统一走 `fixedOriginFor`；`clientFor`（`:19-42`）按“来源 + origin + state”缓存，未验收/未登记自定义源返回 null；`isActive`（`:16`）与 `activeAccountsOf`（`:47-48`）在生产组合根 `src/server/main.js:353` 有真实调用方。
- `source-routes.js` 的四个入口只转调 registry 导出面，不深引用内部字段；生产装配 `http/routes.js:225` 已挂载。
- `tests/integration/settings/516-verified-source-joins-orders.test.mjs` 改用未登记源 `Z` 验证“验收后进入三序队尾并可重排”，不再用 K + 本地 origin 绕过 seq 9；矩阵锚点 `:26` 未移动，`G-CAND-537` 仍为已实现。
- 9/60/76/88 的直接消费方用例（`9-konachan-com-only`、`60-source-toggle`、`76-new-source-tail`、`88-instance-registration`、两份 HTTP 用例、`registry-verify`、`adapters-registry`）全部通过，未发现 rem 改动导致的联动回归。

## 6. 账目与覆盖

- 工作副本矩阵 555 行（536 G-CAND + 19 后发），状态 447 已实现 / 102 未实现 / 6 不涉及；本单涉及的 20 行（536、9、49、60、76、88、90、92、93、94、95、96、97、98、99、100、101、1086、1087、1088）全部 `已实现`。
- B02 `fill.json` / `rule-table.md` 两载体由 `verify-batch-table B02` 校验一致；B01 同样一致。
- 未发现本单把未交付项误记为已实现，也未发现越界修改 19 行以外的状态。

## 7. 非阻断观察项

- **O-01（记账计数）**：`artifacts/B02/fill.json` 中 seq 88 的 `ev` 仍写“3 pass 0 fail”，而该用例文件现有 6 条用例（rem 追加 429、空列表、K 三条）。状态与 `path:line` 锚点仍有效，但命令计数已过期；建议主控在 M 收口回填时更新计数（不影响本单四项阻断）。
- **O-02（429 冷却）**：验收流水线没有持久冷却表；429 以 `outcome=http_429` 记入 `failed` 并由既有 `classifyOutcome` 归为 temporary，重试由调用方/用户发起。r1 要求的“不得作为认证已拒绝”已满足；若后续需要跨请求冷却，应由消费方按既有恢复链处理，不应在验收模块另建状态。
- **O-03（r1 存量候选）**：r1 O-03（`registry.js` 同时承载来源状态与实例验收）仍是主控按存量重审账分诊的候选，不属本单四项阻断。
- **O-04（r1 观察项）**：r1 O-05（`full_pipeline` 未走真实适配器下载链）与 O-06（seq 94 等待队列可视性）继续挂账，本单未改动，不作为 r2 FAIL。

## 8. 最高要求五项逐条表态

1. **功能完整**：F-01—F-04 均有红态与绿态证据，19 行矩阵状态全部 `已实现`，全量 2854/2853/0 fail；成立。
2. **模块化**：`fixedOriginFor` 为纯函数且仅一处映射；registry 只新增对该导出与 `baseOrder` 的调用；无新增 `extends`；无新增未登记模块级可变状态；`CODE_COUNT=0`；本单四项子条成立（r1 O-03 作为存量候选另账）。
3. **禁止补丁套补丁**：K 的 origin 事实收在一处；429 与空列表在原阶段条件上收紧；516 用例改源而非新增第二套规则路径；无覆写、旁路或后置迁移；成立。
4. **禁止给不存在的东西加判定**：新增校验均有真实入口与反例（K 注册、429、空列表、HTTP 面）；`fixedOriginFor`、`activeAccountsOf`、`isActive` 均有生产调用方；未新增无调用方公开面；成立。
5. **必须留下良好的修改空间**：K 目标域、固定域映射、客户端 origin/state 缓存各只有一处表示；改动面集中在 registry/konachan/platform-clients 与对应用例；成立。

CLOSING29_FIRST_R2: PASS
