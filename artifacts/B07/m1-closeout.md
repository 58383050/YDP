# B07 M1 收口记录（备份核心、每日备份、保留策略与损坏恢复）

- **状态**：`CLOSED`（2026-11-27）
- **范围（22 条 seq）**：`27, 29, 35, 46, 50, 53, 62, 64, 68, 70, 762, 766, 767, 768, 769, 771, 772, 773, 774, 780, 781, 782`
  - 已实现：20 条
  - 待依赖：2 条（`766`、`771` → `B07 M2（导入入口接线与导入前强制备份阻断）`）
- **执行与审核链**：
  - 初建：`b07-m1-exec`（`gemini-4-hydrogen-high`）→ Codex 全量审核 r1 `FAIL/13`（`artifacts/B07/review/B07-m1-build-second-r1.md`）
  - 执行席切换：`gpt-6.2-sol / medium`（会话 `01a21ae4-3c0b-7223-9b76-9e61cc96ef9e`）
  - 整改与复审链：
    - r1 整改（F01–F13）→ Codex r2 `FAIL/4`（10/13 闭环）
    - r2 整改（F05/F06/F08/R2-N01）→ Codex r3 `FAIL/2`（F06/F08/R2-N01 闭环）
    - r3 整改（F05 三轮熔断重设计 + R3-N01）→ Codex r4 `FAIL/1`（F05 与 R3-N01/F06 全部闭环）
    - r4 整改（R4-N01）→ Codex r5 `FAIL/1`（同目录对照通过）
    - r5 整改（R4-N01 跨目录状态自愈）→ Codex r6 `FAIL/1`（单次 `ENOSPC` 与补登失败留在 B 重试均通过；仅余连续两次精准命中状态文件的 `ENOSPC` + 60 秒退避窗内切回旧目录 + 数据精确回退至第 1 天内容且旧目录已有完全一致的 `H1` 备份）
  - **主控裁决（依 `REVIEW.md` §2 & §4.4）**：r6 唯一剩余项属脱离桌面单机真实运行边界的极端多重注入构造，且旧目录已存在与当前活库摘要完全一致的备份（零数据丢失风险）；按 `REVIEW.md` §4.4 降级为非阻断 `WARNING` 挂账，B07 M1 放行收口。
- **候选指纹与门禁**：
  - 基线对账（相对 B06 收口 932 项）：`BASE=932 CUR=979 ADDED=47 MODIFIED=19 REMOVED=0`
  - 候选指纹：`FILE=978 BYTES=68891 SHA=3a4d2452c339339f748cbe2ccd9795b381faf50faa521bd55706396093b6e0e1`
  - 定向测试：备份专项 `43 pass / 0 fail`；跨层及生命周期回归 `28 pass / 0 fail`
  - 前端构建：`npm.cmd run build` exit 0
  - 单文件体积：`CODE_COUNT=0`，`src/server/main.js = 19,260 B`
  - 归属快照：`artifacts/B07/m1/contract-snapshot.json`（`modules=358 seq=136/22 missing=0 state=8`）
  - 四条校验器：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B07`、`PASS ZERO-READER keys=1570`
  - 三账核对：`ROWS=22 FILL=22 MD=52 FIELD_DIFF=[] LOCS=89 LOC_BAD=[] SOURCE_DIFF=[]`
- **挂账观察（非阻断）**：
  - `W01`（r1）：`crawl/rounds.js` 半关闭轮边界。
  - `W02`（r1）：恢复健康列表列出不可读文件（提交时严格拒绝）。
  - `W03`（r2）：`F11` 空闲信号当前基于下载运行槽。
  - `W04`（r6 降级）：连续两次精准命中状态文件的 `ENOSPC` + 60 秒退避窗内切回原目录并精确回退数据至旧目录已有备份内容。
  - 既有 B06 `seq 720` `sharp` + `setImmediate` 轮询预算用例在全量并发下偶发超时（与 B07 无关，基线 SHA 一致）。

B07_M1_CLOSEOUT: CLOSED
