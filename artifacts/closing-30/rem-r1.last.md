**整改完成**
- `F-01`～`F-08` 全部关闭：冻结边界/游标沿用、P 多 UID 部分观测不冒充整来源、未发请求不标 `profile_all`、页分母只认 `pageCount`、复查作品计入检查数、P 卡挂载守卫与窄屏测量、职责拆分、删除无产品读点导出、生产任务路由接入真实账号。
- 全量门禁两处失败已修复：`reception`/`sup-06` 由排序助手不可用时回退进程内自然序解决（`src/server/artist-panel/name-order.js:78-79`）；`809` 由夹具等待执行器真正空闲、`until` 让出真实时间解决（`tests/integration/restore/_fixture.js:24-30/105-117`）。
- 新增 6 个整改回归文件（13 条用例）＋1 个门禁回归文件（832）；`_red-check.mjs` 11 个变异点全部 `RED_OK`。

**门禁**
- 全量串行：`2947 tests / 2946 pass / 0 fail / 1 skipped`，`FULL_EXIT=0`。
- `CODE_COUNT=0`，最大 `19926 B`，1523 个代码文件。
- `verify-batch-plan` / `verify-schedule` / `verify-batch-table B04` / `verify-readers` 全 PASS；需求包 `PASS_PACKAGE_CHECKS_ONLY`。

报告已写入 `artifacts/closing-30/rem-r1.md`，含逐项 `文件:行`、用例名、实际命令输出、红绿表和五项判据逐条表态。未执行 `git commit` / `git push`。