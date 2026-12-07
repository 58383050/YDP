CLOSING-28 整改 r2 已完成，报告落在 `artifacts/closing-28/rem-r2.md`，未提交 git。

**整改结果**
- C28-01：记录外链与作品回链现在先取证、再进入同一次 `reconcile`，P 自动绑定要求唯一候选且无阻塞 retry（`src/server/identity/startup-discovery.js:359`、`:371`）。
- C28-02：`queueCandidate` 对同键待审候选合并证据并写回（`src/server/identity/binding.js:189`、`repository.js:338`）。
- C28-03：已绑定 Y/D 的显示名进入改名样本；目录名命中只停止继续解析作品，不再中止整个作业（`src/server/wiring/artist-rename.js:40`、`:64`）。
- C28-04：D 适配器分别返回 `wikiOutcome`/`pageOutcome`，任一可重试失败都按 retry 处理（`src/server/platform/adapters/danbooru.js:128`、`src/server/wiring/startup-identity.js:114`）。
- C28-05：`href` 必须是独立属性，`data-href` 不再命中（`src/server/platform/artist-record-links.js:4`）。
- C28-06：Y/D 按名补查校验记录 ID 归属（`yandere.js:147`、`danbooru.js:125`）。
- C28-07：有已绑定/唯一待审 Y/D 记录、但 0 本地文件的画师也进入发现（`startup-discovery.js:328`）。
- 另按 review 指出的问题，删除了 `listArtistCandidates` 无消费的 `artist_id` 投影，并清除了全部临时调试输出。

**红→绿**
- 红：6 项业务断言失败（`rem-r2-red.log`）；C28-03 在 HEAD 版改名实现上 `10 !== 30`（`rem-r2-red-c28-03.log`）。
- 绿：8/8 通过（`rem-r2-green.log`）；邻域 92/92。

**门禁**
- 全量 `node --test --test-concurrency=1`：2784 tests / 2783 pass / **0 fail** / 1 skipped，退出 0。
- `CODE_COUNT=0`（最大改动文件 `repository.js = 19,226 B`）。
- 四支校验器全 PASS（B02：35 未实现 / 27 已实现 / 9 待依赖 / 4 不涉及）。
- 需求包核查 `PASS_PACKAGE_CHECKS_ONLY`（G 536）；归属快照 `modules=486 seq=274/1 missing=0 state=28`。

首轮全量出现过一次与本改动无关的 `773-corrupt-recovery-mode` 端口瞬时失败，该文件单独复跑 10/10 通过，随后全量复跑为 0 fail；报告 §9 已如实记录。