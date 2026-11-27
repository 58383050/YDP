# B06 M1C2 施工报告（736—739）
- 口径：逐 seq 用例先行；全文 `artifacts/B06/m1/red-c2.txt`、`green-c2.txt`、`full-c2.txt`。`red-c2.txt` 中 737/738 各有一条测试自纠失败（断言子串、夹具导入），修正后同轮首跑绿；产品红仅 739。
## 红→绿
- 736 首跑即绿：`node --test tests/integration/download/736-per-card-status.test.js` → tests 1 / pass 1 / fail 0 / EXIT=0。同作品 p0 owned=1、p1=null，两张卡角标分别为已下载/无下载标记。
- 737 首跑即绿：`node --test tests/unit/download/737-no-pause-resume-retry.test.js` → pass 1 / fail 0 / EXIT=0。路由无 pause/cancel；失败自动重试一次后完成；重启恢复 failed 任务；已完成任务 attempts 不增。
- 738 首跑即绿：`node --test tests/integration/download/738-deleted-redownload.test.js` → tests 2 / pass 2 / fail 0 / EXIT=0。外部删除后 present=0、owned=1、角标「图片已删除」；主动重下完成 present=1、角标「已下载」、历史 2 条；前后卡片序不变。
- 739 红→绿：实现前 `node --test tests/unit/download/739-session-history.test.js` → fail 1，`panel.history=[]` 期望 `[2]`；改 `src/server/download/repository.js:98` 让启动恢复把 pending/running/failed 的 `run_epoch` 置为本次运行，`src/server/download/runner.js:53` 传入 runEpoch；实现后 pass 1 / fail 0 / EXIT=0。
## 待裁定
- 738 的 `POST /api/library/redownload`（`src/server/library/routes.js:54`）只收 relPath；本地文件名↔作品身份匹配现存于 `src/server/waterfall/repository.js:56 matchLocalFile` 与 `:83 cardOf`，未导出。按 §4.6 未在 download 域复制；卡片路径自带 workId/pageKey，已走 `src/server/download/service.js:108` 同一请求闭环。是否把该反向查询提升为导出面，请主控裁定。
## gate
| 项 | 实际输出 |
|---|---|
| 定向 | `tests 46 / pass 46 / fail 0 / EXIT=0` |
| 全量 | `node --test --test-timeout=60000` → `tests 1525 / pass 1524 / fail 0 / skipped 1 / EXIT=0` |
| 体积 | 代码后缀 >20000 B：`CODE_OVER_20000=0`（仅 2 个既有 JSON 数据表超限） |
| 校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS ZERO-READER keys=1270` |
| 快照 | `node tools/export-contract.mjs --out artifacts/B06/m1/contract-c2.json` → `modules=275 seq=66/30 missing=2 state=0`（124/125 既有不涉及） |
## 五项自证
- 2 模块化：无新增 `extends`、无模块级可变状态；重启批次事实只改 `download_task.run_epoch`，面板仍只读 `src/server/download/panel.js:21`，未复制第二套历史判定；新增文件均 <20 KB。
- 3 禁止补丁套补丁：739 修在启动恢复唯一入口 `src/server/download/repository.js:98` 与 `runner.js:53`，未加覆写/兼容分支；736—738 复用既有唯一实现（`waterfall/repository.js:108`、`library/presence.js:19`、`download/service.js:108`）。
- 4 禁止不存在判定：未新增无调用方公开面或预留回退；739 只更新真实未完成行，completed 不碰；738 未新增删除、额外校验或自动补回入口。
- 5 修改空间：一个事实一处表示；批次归属只落 `run_epoch` 一列，卡片状态仍只由 owned/present 出料，后续改动仅涉及被测模块与对应 seq 用例。
B06_M1C2: DONE 4 IMPL 4 DEP 0 UNIMPL 0
