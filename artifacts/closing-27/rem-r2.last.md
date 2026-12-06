整改完成，`F-04`、`F-05` 均已闭合，红→绿证据与门禁齐全，未提交 git。

**改动**
- `src/server/crawl/repository.js:23` 阻断谓词改为：`running/yielding/failed_retryable` 一律阻断；`queued` 若已有持久化进度或任务事件（中断恢复、失败回队）也阻断。只有启动登记为已 `done` 画师新建、从未开始的 `queued` 不阻断（保留 F-02 修复）。
- `src/server/crawl/repository.js:88` `artistScanComplete` 成为唯一资格谓词；删除第二份完整 SQL（`listSettledArtistIds`），改为无判定的 `listRoundArtistIds`（`:102`）。
- 新增 `src/server/crawl/publishing.js`：`publishArtist` 是资格→发布唯一入口，`afterTask` 与 `promoteSettledArtists` 共用；`settle` 统一入流/关轮。`engine.js` 只组装并调用，体积 19,911 B → 17,688 B。

**证据**
- 红态：`tests/integration/crawl/1098-per-artist-publish.test.mjs:134` 实现前失败，实际发布 `[401,402]`，期望 `[]`；根因探针 `old=1 / new=false`。
- 绿态：该文件 5/5 通过；review 附录原样重放为 `interrupted: atFetch [[],[]], visible []`，`done-only: visible [1]`。
- 全量：`2765 tests / 2764 pass / 0 fail / 1 skipped`（日志 `artifacts/closing-27/rem-r2-full-test.log`）。
- `CODE_COUNT=0`；四支校验器全 PASS；需求包 `PASS_PACKAGE_CHECKS_ONLY`。

报告与第 2—5 项逐条自证写入 `artifacts/closing-27/rem-r2.md`。