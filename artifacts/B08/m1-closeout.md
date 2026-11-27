# B08 M1 施工收口登记

- **批次与里程碑**：B08 M1（通知域服务端、34 项分区注册表、卡片聚合、暂缓迁移与持久化、诊断包任务状态、负例断言，共 11 seq：`31, 34, 39, 1047, 1048, 1049, 1050, 1051, 1052, 1053, 1054`）
- **收口时间**：2026-11-27 21:36 +08:00
- **执行席**：CLI Claude Code Sonnet 5.5 High（`session: 0f7a19e8-3549-4f62-a48c-bd77ef062faa`）
- **审核席**：Codex `codex/gpt-6.2-sol / ultra`（`session: 01a21c57-a9fc-7b83-98d0-e701eef0ba5e`）
- **审核链**：r1 `FAIL/5`（`F01`–`F05`）→ 整改 r1 + r1b → r2 `FAIL/2`（`F03`/`F04`/`F05` 关闭，仅余 `F01`/`F02`）→ 整改 r2 → r3 `PASS 1 / FAIL 1`（`F02` 关闭；`F01` 真实断网/连接超时与负例全绿，仅余 HTTP 200 收到响应头后 30ms 正文途中断线被 B02 适配器 `yandere.js` 归入 `read_failed` 边缘场景）

## 主控分诊裁决（依 `REVIEW.md` §2 & §4.4）
- **r3 唯一剩余项（F01 取源 HTTP 200 后途中断线 `read_failed`）降级为非阻断 `WARNING` 挂账**：
  - 依据：G27 原件规定「无网络时正式下载等待恢复态进普通区」；真实无网络/断网触发的 `connection`/`timeout` 经 `C04_OFFLINE_REQUEST` 探针与 `1051-offline-source-wait.test.js`（含重启重建、恢复撤卡、429/503/缺登录/断网转限流/写盘 `ENOSPC` 全正反例）已 100% 闭环；
  - HTTP 200 已收响应头后 30ms 切断 socket 属偶发中继/服务端截断而非「无网络」，其 `read_failed` 归并源自存量 B02 平台适配器（`yandere.js` 等），在 B08 M1 跨批改造 B02 适配器属范围蔓延；且执行席已在 `report-b08-m1-remediation-r2.md` §1 显式登记为 `[选择]`。依 `REVIEW.md` 防无限拉扯条款降级为 `WARNING`，记入观察账。
- **其余非阻断观察挂账**：
  1. `artifacts/B08/m1/baseline-delta.json` 为 r1 快照产物，本次收口以终态指纹为准；
  2. `artifacts/B06/fill.json` 中指向 `card-resolver.js` 的行号锚点因新增 13 行略偏移，留待第二段终局勾选统一复核。

## 终态门禁与账目
- **定向与跨层回归**：Codex r3 独立复跑 **96 pass / 0 fail**（覆盖全部通知单元/集成、日志集成、备份 773、导入 789、下载 1066 及跨层回归）；主控实跑 `C04_OFFLINE_REQUEST` (`c04:1`) 与 `N04_OPEN_CRAWL_CHAIN` (`b04:1`) 双探针全绿。
- **体积门禁**：代码文件 `>20000 B` 计数 `CODE_COUNT=0`；`src/server/main.js = 19,271 B`（≤19500 B）。
- **四校验器**：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`（6 已实现 / 5 待依赖 / 13 待填）、`PASS ZERO-READER keys=1694`（B08 新增 0 条 `TEST_ONLY`）。
- **归属快照**：`artifacts/B08/m1/contract-snapshot.json`（`modules=404 seq=180/11 missing=0 state=16`，`SHA-256 = 47ac310cda3942d9066ec7ab4fb64b9e36a4a061a039df7d220cb2bd9d0c7496`）。
- **终态候选指纹**：`FILE=1103 BYTES=78077 SHA=cce1f9cbf17b8688bfef0fe5029ce0e392d625cf255aa76820b3e053427e9110`。
- **B08 M1 11 行账目**：
  - `已实现`（6）：`31, 34, 39, 1049, 1050, 1052`
  - `待依赖`（5）：`1047, 1048, 1051`（`@B08 M2` F13 侧栏展示）；`1053, 1054`（`@B08 M2` UI 展示 + `@B08 M3` A01 提供面）

## 结论

`B08_M1_CLOSEOUT: CLOSED`（推进至 B08 M2：F13 右侧边栏 UI、待归档弹窗、A04/S10-2 跳转与 seq 1 暂缓 UI）
