六项整改已全部核验完成。最终确认如下。

**整改内容**
- **F-01（seq 135）**：`yandere.js:68,78,83` 改用原件口径 `page` 分页（第 1 页起）；`:92-95` 整账号目录任一页协议不兼容即 `read_failed`，不再把部分页写成遍历结束。用例 `135-y-resume-boundary.test.mjs:79`（21 条两页取全）、`:117`（后页坏正文经真引擎得 `failed_retryable`）。
- **F-02（seq 137/139/140/142）**：`record-fetcher.js:91-94` 用请求链真实 `tried` 记录 `listReached`；`fetch-facts.js:32` 证据只认 `catalogSeen || listReached===true`。新用例 `137-pixiv-partial-observation.test.mjs:109` 用真端口池：`fetchProfileAll` 调用 0 次、`evidence=null`、聚合 `pending`。
- **F-03（seq 203）**：`record-fetcher.js:37-40` 总页数只取 `pageCount`，缺失即 `null`，`onlineValidDetail=0`。用例 `203-page-info-fetcher.test.mjs:66` 断言 `pagesTotal=null / pageInfo=null`。
- **F-04（seq 136）**：新增迁移 `037_crawl_work_checked.sql`（`release_state` 增加 `checked`）；`gates.js:17-20` 增 `recordChecked`；`engine.js:86-95` 已成功配对的复查先登记 `checked` 再早退，检查数与发布候选解耦。用例 `136-y-recheck-count.test.mjs:12/58`、`199-valid-detail.test.mjs:40`、`gates-flow.test.js:31`。
- **F-09（PF-116/GM-137）**：`name-order.js:96-101` 替代序解析后清缓存，宿主恢复后重新走权威排序。用例 `832-name-order-host-fallback.test.mjs:22`：降级后恢复，同实例返回 `[1,0,2]` 且与新实例一致。
- **F-10（seq 211）**：三个载体锚点已同步为 `pixiv-kpi-labels.js:3` + `PixivKpiCards.vue:30/100`；脚本比对 seq 135/136/137/139/140/142/203/211 的 `loc/plan/ev/status` 与 CSV **8/8 全等**。

**门禁（最终代码实测）**
- 全量串行：`tests 2952 / pass 2951 / fail 0 / skipped 1`，`duration_ms 958729.5252`（日志写入 11:38，晚于 `src/tests` 最后改动 11:17:36）。
- 红→绿：回退修复后 23 条中 7 条失败；恢复后 23/23，绿态日志已在最终代码上重跑。
- `CODE_COUNT=0 MAX=19926 CODE_FILES=1523`；`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`（290/24/1）、`PASS ZERO-READER keys=2079`、`PASS_PACKAGE_CHECKS_ONLY`。

报告 `artifacts/closing-30/rem-r2.md` 已补齐六个测试文件的完整命令（原先只写“六个测试文件”，不可复现），并在末尾逐条表态五项判据。**未提交 git**（HEAD 仍为 `b3664b9`）。注意：`artifacts/B05/m5/build/contract-snapshot.json` 是 `export-contract.mjs` 的默认输出，本轮按当前代码重生成，未手改。