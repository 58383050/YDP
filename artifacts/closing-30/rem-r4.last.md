F-01 已修复并自测完成，报告写入 `artifacts/closing-30/rem-r4.md`。

**修复内容**
- 身份判定收敛为单一纯函数 `src/server/platform/adapters/booru-work-id.js:4`：只认响应原始值为正整数，不做 `Number()` 转换，布尔/数组/数字字符串/小数/缺 id 一律拒绝。
- Y 目录逐条校验并只算一次身份，`fullCatalog` 下损坏条目整轮 `read_failed`；映射与游标直接消费该结果（`src/server/platform/adapters/yandere.js:107-117,132`）。
- 同类问题一并处理：D 目录同一校验与分页游标（`src/server/platform/adapters/danbooru.js:66-80,87`）；Y `verifyId` 改用同一规则（`yandere.js:168`）。

**证据**
- 新增用例：`135-y-resume-boundary.test.mjs:238`（Y 五种损坏 id，含 `cursor=null`、`work_source=0`）、`135-d-catalog-damaged.test.mjs:34`、`135-y-post-identity.test.mjs:9`。
- 红态：修复前 Y 用例 `true !== false`；回退钩子复跑 `7 tests / 3 pass / 4 fail`；绿态 `7/7`。
- review-r4 的独立回环反例重跑：`true` 与 `[9021]` 两组均为 `adapterOK=false / workCount=0 / failed_retryable / unfinished / checked=null / cursor=null / invalidPidStored=false`。
- 修复前 D 实测 `{"ok":true,"count":21,"last":"true"}`，本轮已关闭。

**门禁**
- 全量串行：`2958 tests / 2957 pass / 0 fail / 1 skipped`（`duration_ms 1008698`）。
- 体积：`CODE_COUNT=0 / CODE_FILES=1527 / MAX=19926`。
- 四校验器全 PASS（`V1–V7`、`SCHEDULE 55/1120/19`、`BATCH-TABLE B04`、`ZERO-READER keys=2079`）。
- 需求包校验 `PASS_PACKAGE_CHECKS_ONLY`；`git diff --check` 退出 0。

未执行 git 提交；B04 账目未改动（新增用例作为证据增量）。