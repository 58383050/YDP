**完成情况**
- 需求一已落地：Y/D `artist.json` 的 `urls` 与 Wiki 外链由 `src/server/platform/artist-record-links.js:12` 提取，`src/server/identity/artist-links.js:9` 解释为 Pixiv 账号/作品线索；`startup-discovery.js:165` 只在「唯一账号、无回链冲突、无人工解绑、账号未占用、本画师无 P 绑定」时自动绑定，否则留候选。Y/D 端点分别在 `yandere.js:139`、`danbooru.js:116`。
- 需求二已实测：3 个 P 名文件夹经真实启动发现绑定 Y 710/711/712 后，生产重命名作业 `artist-rename.js:117/180` 批量改回 `y_artist_a/b/c`，`renamed=3`、`skipped=[]`，前后目录名与文件均已断言（`1098-batch-rename-y-name.test.mjs:37`）。
- 红→绿：隔离副本还原 HEAD 源码后 9/9 失败（`artifacts/closing-28/red-test.log`）；实现后新增用例 10/10、identity 1098 组 59/59、全量 **2775 tests / 2774 pass / 0 fail / 1 skipped**。
- 期间按第 4 项删除了两处多余判定：不可达的 `typeof readArtistLinks === 'function'` 守卫，以及 `verifyPixivAccount` 中调用方已保证的重复 `isCurrent()` 检查与未读 `cancelled` 字段。

**门禁**
- `CODE_COUNT=0`；`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B02`；`PASS ZERO-READER keys=1974`；需求包 `PASS_PACKAGE_CHECKS_ONLY`。
- 归属快照：`seq=274/1 missing=0 state=28`，无新增状态持有者。
- 报告已写入 `artifacts/closing-28/exec-report.md`，含第 2—5 项逐条自证；未提交 git。

**边界**
- 批量改名验证到「真实临时图库 + 生产重命名作业/重命名器」层，不是整机 UI 启动点击。
- seq 1098 原有 Pixiv 登录路径未改动，平台 1098 用例 29/29 通过。