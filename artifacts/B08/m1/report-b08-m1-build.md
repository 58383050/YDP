# B08 M1 施工报告（服务端通知域、34 项分区登记、暂缓持久与诊断包）

## 一、交付范围与完成统计（11 条 seq）

本里程碑由执行席 **CLI Claude Code Sonnet 5.5 High**（会话 `0f7a19e8-3549-4f62-a48c-bd77ef062faa`）完成全部服务端代码与 19 个单元/集成测试文件落盘，主控完成实跑核验与三账登记：

- **已实现（7 条）**：`31`（脱敏诊断包任务状态集与手动门控）、`34`（无音频提示）、`39`（无第二决定清单导出入口）、`1048`（B01–B06 分区与 B04 抓取失败卡）、`1049`（B07–B12 分区与无本地缺失专用界面）、`1050`（12 不入栏码零产出）、`1052`（34 项分区权威登记 4/18/12）。
- **待依赖 `@B08 M2`（4 条，服务端聚合与提供方已交付，前端侧栏宿主/会话模型归 M2）**：`1047`（A06 接入 B06 补回待审提供方）、`1051`（C04 接入 B06 下载等待恢复态提供方）、`1053`（重要区固定序 `A02>A01>A15>A09` 与无空白预留）、`1054`（N01 合并 + A03 单卡汇总 + N04 重启按活体重建）。
- **为 M2 同步铺设的服务端基础**：`033_source_reminder_snooze.sql`、`notifications/snooze.js`、`notifications/repository.js`、`POST /api/notifications/snooze`、`GET /api/notifications/pending-archives`、`artist-panel/stream.js`（`IDENTITY_CHANGED`/`NOTIFICATIONS_CHANGED`）、`identity/routes.js` 事件发布、`wiring/notification-domain.js` 与 `wiring/log-domain.js`。

## 二、门禁与实跑证据（主控实跑 2026-11-27 17:28）

- B08 M1 全部 19 个定向测试文件（`tests/unit/notifications/*.test.js`、`tests/integration/notifications/*.test.js`、`tests/integration/logs/31-diagnostic-package.test.js`、`tests/integration/logs/logs-domain.test.js`）：**53 pass / 0 fail**。
- 单文件体积：`CODE_COUNT=0`；`src/server/main.js = 19,140 B`（≤ 19,500 B，较基线净减 332 B）。
- 四条校验器全 PASS：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`（已实现 7 / 待依赖 4 / 待填 13）、`PASS ZERO-READER keys=1686`（`ZERO_READER 0`）。
- 归属快照：`artifacts/B08/m1/contract-snapshot.json`（`SNAPSHOT modules=401 seq=180/11 missing=0 state=15`）。
- 精确基线对账：`artifacts/B08/m1/baseline-delta.json`。
- 候选指纹：`FILE=1096 BYTES=77523 SHA=6ef8fce5a95e19a02dcc0a3ed95481cb113a3077026b9fe7e8cc4d8218c5aa64`。

## 三、最高要求第 2—5 项核验

- **第 2 项（模块化）**：`notifications/*` 仅依赖本域纯模块与 SQLite 句柄，所有业务事实提供方通过 `wiring/notification-domain.js` 组合根只读函数注入，无逆向依赖与深引用；零新增 `extends`；无未登记模块级可变状态；`CODE_COUNT=0` 且 `main.js = 19,140 B`。
- **第 3 项（单一权威）**：34 项分区与文案只在 `zone-registry.js` 单一表示；合并与重建只在 `cards.js`；暂缓序列只在 `snooze.js`；诊断包在既有 `logs/diagnostics.js` 上注入 `taskStatusOf()` 而非另起实现。
- **第 4 项（无无主公开面）**：`verify-readers.mjs` 实测 `ZERO_READER 0`；缺提供方的码不出卡、不 stub。
- **第 5 项（修改空间）**：新增提供方只需在 `wiring/notification-domain.js` 增加只读注入，不牵动聚合器或路由契约。

B08_M1_BUILD: DONE 11 / PARTIAL 0
