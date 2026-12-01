B12_M1_SECOND_R3: FAIL

# B12 M1 二审 r3

候选 HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，审核对象为含未提交改动的当前工作树。构建、测试与浏览器用例在系统临时副本运行，排除历史快照。1,270 个候选输入逐文件比对 SHA-256，始末漂移 0。清单 SHA-256 `1479306aedc1560e0291f61a940578f9f783713f4cc4a43648f23ecef19a3ab8`。两载体、欠账与裁决以工作树现值直接核对。

## 上轮四条阻断与八处观察

| 上轮条目 | 本轮证据 | 闭合 |
|---|---|---|
| F-01 账实串位 | 43 行 ID 与包内原件逐条一致。41 行有可运行证据，含本轮补验。884／907 各有一段义务缺失。点名 891 与 918 的实际入口在浏览器复跑通过。920 账状态正确，`loc/ev` 仍挂 917 的守卫。见 R3-01～03。 | 未闭合 |
| F-03 记账证据 | 888／913 已指 `tests/integration/b12`，单跑各 1/1。839／862／878 已连新守卫，分别 1/1、1/1、2/2。849 已移除虚构文件，`confirm.js:132–137` 与 `decisions-correct.test.js:79–96` 实际解除 Y PID。六处指定取值均已更正，同轮复核发现 839 正确用例仍配错误 `loc`，见 R3-04。 | 未闭合 |
| F-07 欠账去向 | 833／945 为未实现，分别指 DEBT-01／03；两条都有未来真库／真进程验收条件。 | 闭合 |
| F-08 自动更名 | 832 在两载体均为未实现，`owed=B12-DEBT-02`。 `gap` 与欠账给出另立施工单及 `http/routes.js:85–89` 的 `onNameOrder` 最小接线点。 `rg -n '\brenameArtistFolder\b' src` 只命中注释、函数定义与导出。 | 闭合 |

按取值报告的 8 处 `ev` 更新逐条核对。W-07 另列两处 `loc` 顺序。

| 观察 | seq | 两载体取值 |
|---|---:|---|
| W-01 | 880 | 已入账。728、726、882 锚一致。内容键判重与源 PID／页键由不同用例分别证实。 |
| W-02 | 886 | 已入账。补到 80 静态格式链的 APNG／JXL 排除断言。 |
| W-03 | 906 | 已入账。708＋1066 两锚一致。原件未决，浏览器静默回退仍缺直接用例。 |
| W-04 | 909 | 已入账。1041 事件面精确返回集合与 684 共享广播一致。当前证据聚焦事件面。 |
| W-05 | 894 | 已入账。 `tag-display.spec.js:52`，两载体均去掉报告括注。 |
| W-05 | 915 | 已入账。waterfall、admission、918 的三个锚均一致。 |
| W-05 | 917 | 已入账。admission、1068、920 的三个锚均一致。Q245 的实际禁项补验见补充取证。 |
| W-06 | 918 | 已入账。 `fast-scroll.spec.js:74` 为真实拖动用例。 `selection.spec.js:80` 的 Shift 覆盖在本轮补跑。 |
| W-07 | 924 | `loc` 按日志路由→模态→壳路由顺序落到两载体。 |
| W-07 | 927 | `loc` 按前端异常→日志 HTTP→脱敏导出顺序落到两载体。 |

## 九项门禁

| 项 | 实际命令 | 实际末行 |
|---:|---|---|
| 1 | `node --test --test-concurrency=1 --test-reporter=tap` | `# duration_ms 385871.5309`。2174 tests，2173 pass，0 fail，1 skip，0 cancelled。跳过为端口环境无法构造的 r5 B1 条件用例。 |
| 2 | `npm.cmd run build` | `✓ built in 31.73s`，exit 0。 `package.json:11` 的 build 脚本为 `vite build`。Windows 采用 .cmd 入口。 |
| 3 | `Get-ChildItem src,tests -Recurse -File`，按 `.git/hooks/pre-commit:18` 的 12 后缀及忽略规则过滤，再取 `Length -gt 20000` | `SCANNED=1224 CODE_COUNT=0 MAX=19912 B 526-batch-persist.test.js` |
| 4 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| 5 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| 6 | `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，exit 0 |
| 7 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1743`，exit 0 |
| 8 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `{"status":"PASS_PACKAGE_CHECKS_ONLY","files":102,"G":536,"nonG":572,"do_not_reask":123,"byte_preserved_entries":38,"module_G_coverage":536,"business_code_files":1,"utility_scripts":1,"old_implementation_payloads":0,"source_archive_compared":false,"zip_compared":true,"functional_tests_executed":false}`，exit 0 |
| 9 | `node tools/export-contract.mjs --seqs 832,833,835,837,839,841,846,851,854,861,862,875,878,881,882,883,888,913,918,919,920 --out D:/tmp/r275-b12-r3-audit-9be74bb9/contract.json` | `SNAPSHOT modules=434 seq=248/21 missing=0 state=19 out=../../../tmp/r275-b12-r3-audit-9be74bb9/contract.json`，exit 0。21 个指定 seq 均命中本批文件。 |

临时日志保存在 `D:/tmp/r275-b12-r3-audit-9be74bb9`。门禁 1 的日志为 `full.log`，门禁 2 为 `build.log`，21 个单跑结果为 `guards.log`。

## 两载体与欠账对照

| 载体 | 已实现 | 待依赖 | 未实现 | 不符 | 不涉及 | 合计 | 空状态 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `artifacts/B12/fill.json` | 147 | 2 | 13 | 0 | 0 | 162 | 0 |
| `artifacts/B12/rule-table.md` | 147 | 2 | 13 | 0 | 0 | 162 | 0 |

829—990 的 seq、ID、`loc`、`plan`、`ev` 和状态逐字段相同，差异 0。逐条回读包内 PF_CURRENT 121 条、FS_CURRENT_EFFECTIVE 41 条以及账本记录，原件匹配 162/162。上述分布是候选当前账面统计。

| 归属 | seq | 核对结果 |
|---|---|---|
| `@B02` | 830、842 | 两条均填 `depends: ["@B02"]`，分别承接画师主页字段与 K 来源准入。 |
| `B12-DEBT-01` | 833 | `owed` 与 `debt.md:9` 双向对应。将来验收由真审核 HTTP 加真库证明缺证保持 open、带明确证据后写归属。 |
| `B12-DEBT-02` | 832 | `owed` 与 `debt.md:10` 双向对应。另立施工单，名称序回调接改名器。验收落生产更名后的实际目录与库路径。 |
| `B12-DEBT-03` | 945 | `owed` 与 `debt.md:11` 双向对应。将来验收由真进程触发归档复查并回读状态流转。 |
| 待用户裁决 | 835、857、865、870、894、896、906、920、946、948 | 10 条为原件 NO_GRILL，`gap` 均可定位待决与后续去向，`debt.md:15–17` 一致。 |

R-01 单列。971 的 `plan` 记入用户 2026-11-29 裁定，FS023 手动普通封面清理半句失效，按 GM_F09 侧保留。743、741 与全量的可见封面维护断言通过，971 维持已实现。

## 43 行复判

| seq | ID | loc / ev | 判定 |
|---:|---|---|---|
| 880 | PF-052 | **loc** `src/server/library/content-key.js:5,9；src/server/download/repository.js:26,205`<br>**ev** `tests/unit/download/728-content-key-algorithm.test.js:16,20,26-31；tests/unit/download/726-shared-content-status.test.js:14-17,41-49；tests/unit/b12/882-multi-page-status-isolation.test.mjs:16,56-58,77` | 已对齐。W-01 保留：现有用例分段承载，缺同键冲突的单条端到端断言。 |
| 884 | PF-056 | **loc** `src/server/cover/cache.js:32；src/server/cover/generator.js:64；src/server/cover/routes.js:47`<br>**ev** `tests/integration/cover/741-cover-long-term-cache.test.js:1；tests/integration/cover/743-purge-artist-only.test.js:1` | FAIL R3-01。长期留存已对齐，实际接口持续返回坏封面且不重取。 |
| 885 | PF-057 | **loc** `src/server/preview/cache.js:1；src/server/preview/routes.js:1`<br>**ev** `tests/integration/preview/69-hd-cache-max-bytes.test.js:1；tests/unit/import/791-stale-preview.test.js:1` | 已对齐。独立高清缓存按容量淘汰 LRU 并保护已打开对象。 |
| 886 | PF-058 | **loc** `src/web/waterfall/preview-model.js:1；src/web/waterfall/PreviewImage.vue:49；src/server/cover/fetcher.js:56`<br>**ev** `tests/e2e/waterfall/preview.spec.js:225；tests/unit/waterfall/preview-model.test.js:70；tests/e2e/waterfall/preview.spec.js:107；tests/integration/image/80-static-formats-chain.test.js:130-141,152-168,175-206` | 已对齐。80 用例断言动态 APNG/JXL 不进入静态链。 |
| 887 | PF-059 | **loc** `src/web/waterfall/CardActions.vue:19,70；src/web/waterfall/rotation-model.js:24`<br>**ev** `tests/e2e/waterfall/rotate-download.spec.js:18,63,142；tests/unit/waterfall/rotation-model.test.js:11` | 已对齐。真实卡片点击 +90°，角度归一计算按 360° 取模。 |
| 889 | PF-061 | **loc** `src/web/waterfall/preview-model.js（downloadRequest 带 angle）；src/web/waterfall/PreviewDialog.vue:160；src/server/download/writer.js:10,93`<br>**ev** `tests/unit/waterfall/rotation-model.test.js:25；tests/integration/download/738-redownload-tier-angle-rot.test.js:13` | 已对齐。请求附实时角度，按 B06 确立的显示层口径写 .rot 边车，原图字节恒等（artifacts/B06/plan.md:337）。 |
| 890 | PF-062 | **loc** `src/web/waterfall/rotation-model.js:10；src/web/waterfall/card-identity.js；src/server/library/rotations.js:7`<br>**ev** `tests/e2e/waterfall/rotate-download.spec.js:63；tests/unit/waterfall/rotation-model.test.js:21；tests/unit/library/naming.test.js:1` | 已对齐。键使用工作 ID 与页键，两页角度独立，命名不进入键。 |
| 891 | PF-063 | **loc** `src/web/waterfall/PreviewToolbar.vue:9,105；src/web/waterfall/external-links.js:30,50`<br>**ev** `tests/unit/waterfall/external-links.test.js:38,81；tests/e2e/waterfall/tag-display.spec.js:178` | 已对齐。真实详情点击来源 ID 走站点作品链接。 |
| 892 | PF-064 | **loc** `src/web/waterfall/external-links.js:22,45；src/web/waterfall/PreviewToolbar.vue:49,111`<br>**ev** `tests/unit/waterfall/external-links.test.js:52,59,81；tests/e2e/waterfall/tag-display.spec.js:164` | 已对齐。点击标签打开来源站标签列表。 |
| 893 | PF-065 | **loc** `src/web/waterfall/PreviewToolbar.vue:49,97；src/web/waterfall/tag-cn.js:1；src/server/waterfall/routes.js:117`<br>**ev** `tests/e2e/waterfall/tag-display.spec.js:34,45,52,70` | 已对齐。原标签先显示，迟到词表和选文边界有浏览器断言。 |
| 894 | PF-066 | **loc** `src/web/waterfall/PreviewToolbar.vue:49；src/web/waterfall/tag-cn.js（异步替换边界）`<br>**ev** `tests/e2e/waterfall/tag-display.spec.js:52` | 已对齐。原件 NO_GRILL，未决，现状证据保留。 |
| 895 | PF-067 | **loc** `src/web/waterfall/source-display.js:19；src/web/waterfall/PreviewToolbar.vue:10,87`<br>**ev** `tests/unit/waterfall/726-display-row-single-point.test.js:1；tests/e2e/waterfall/tag-display.spec.js:178` | 已对齐。显示取真实来源行，浏览器能按行打开 Y ID。 |
| 896 | PF-068 | **loc** `src/web/waterfall/source-display.js:19；src/web/waterfall/PreviewToolbar.vue:49（标签只读来自真实来源行）`<br>**ev** `tests/unit/waterfall/726-display-row-single-point.test.js:1；tests/e2e/waterfall/tag-display.spec.js:133,197` | NO_GRILL，待裁决。现有证据只说明来源行和相关边界，未证明 D 作者标签去重；按现状记录。 |
| 897 | PF-069 | **loc** `src/server/restore/routes.js:33,35；src/server/restore/pending.js:33；src/server/restore/missing.js:5`<br>**ev** `tests/integration/restore/798-pending-confirm.test.js:1；tests/integration/restore/800-pending-persist-restart.test.js:1` | 已对齐。错图进入待核，人工结论后才补回。 |
| 898 | PF-070 | **loc** `src/server/restore/routes.js:34；src/server/restore/service.js:1`<br>**ev** `tests/integration/restore/809-restore-composite-download.test.js:1；tests/integration/restore/798-pending-confirm.test.js:1` | 已对齐。走缺失原图专用勾选补回链。 |
| 899 | PF-071 | **loc** `src/server/download/routes.js:8,19,24（仅单请求／面板／历史）`<br>**ev** `tests/unit/download/712-no-batch-download.test.js:1；tests/unit/download/712-single-batch-gate.test.js:1` | 已对齐。普通流取消批量下载，与缺失原图专用链区分。 |
| 900 | PF-072 | **loc** `src/web/waterfall/download-actions.js:13；src/server/download/service.js:161；src/server/download/writer.js:75`<br>**ev** `tests/unit/download/708-explicit-click-only.test.js:1；tests/unit/download/722-no-automatic-corruption-handling.test.js:1` | 已对齐。用户动作才发下载请求，写入器防重写。 |
| 901 | PF-073 | **loc** `src/server/library/path-config.js:1；src/server/library/directory.js:1；src/server/download/writer.js:65`<br>**ev** `tests/integration/library/path-config.test.js:1；tests/integration/backup/769-backup-dir-config.test.js:1` | 已对齐。现用图库根下落原图，备份配置独立。 |
| 902 | PF-074 | **loc** `src/server/library/scanner.js:41,56；src/server/library/presence.js:1；src/server/migration/preflight.js:1`<br>**ev** `tests/integration/migration/517-offline-startup-presence.test.js:1；tests/unit/download/721-real-original-skip.test.js:1` | 已对齐。离线启动读原图、确认所有权后跳过重复下载。 |
| 903 | PF-075 | **loc** `src/server/download/writer.js:42,75；src/server/download/service.js:56`<br>**ev** `tests/integration/download/738-redownload-tier-angle-rot.test.js:13；tests/integration/download/738-deleted-redownload.test.js:1` | 已对齐。旋转后的新写入与既有原图保护由下载链共同承担。 |
| 904 | PF-076 | **loc** `src/web/waterfall/download-badge.js:8；src/server/waterfall/routes.js:89；src/web/waterfall/WaterfallCard.vue:30`<br>**ev** `tests/integration/download/736-per-card-status.test.js:7；tests/integration/download/726-shared-status-consumers.test.js:1；tests/unit/waterfall/726-badge-source-split.test.js:1` | 已对齐。徽标读取任务与本地文件的实际状态。 |
| 905 | PF-077 | **loc** `src/server/download/service.js:264；src/server/download/worker.js:1；src/server/download/repository.js:26,205`<br>**ev** `tests/unit/download/714-continuous-retry.test.js:6；tests/unit/download/728-queue-dedupe.test.js:1；tests/unit/download/725-auto-retry-only.test.js:1` | 已对齐。队列不重复注册，失败仍由自动机制处理。 |
| 906 | PF-078 | **loc** `src/web/waterfall/download-actions.js:13（唯一正式下载入口）；src/server/download/service.js:1`<br>**ev** `tests/unit/download/708-frontend-download-wiring.test.js:10-14,35-48；tests/unit/download/1066-absent-session-stop-at-source.test.js:1,68` | NO_GRILL，待裁决。W-03 的浏览器静默回退缺直接守卫。 |
| 907 | PF-079 | **loc** `src/server/download/redownload.js:1；src/server/download/service.js:245；src/web/waterfall/CardActions.vue:30`<br>**ev** `tests/integration/download/738-deleted-redownload.test.js:1；tests/integration/download/738-redownload-tier-angle-rot.test.js:13` | FAIL R3-02。恢复缺失可跑，已有文件时两条可达路径均拒绝重下。 |
| 908 | PF-080 | **loc** `src/server/waterfall/routes.js:28,43；src/web/waterfall/WaterfallPage.vue:1；src/server/waterfall/view.js:47`<br>**ev** `tests/e2e/waterfall/paging.spec.js:1；tests/integration/waterfall/684-baseline-entry-points.test.js:1` | 已对齐。打开和加载下一页走同一真实瀑布流版本。 |
| 909 | PF-081 | **loc** `src/server/waterfall/snapshot.js:6（单浏览文档）；无新增专门同步端点`<br>**ev** `tests/unit/web/1041-stream-wiring.test.js:60-63；tests/integration/waterfall/684-shared-cursor-broadcast.test.js:1` | 已对齐。现有事件面仍可用，独立标签页同步能力按 W-04 复核。 |
| 910 | PF-082 | **loc** `src/server/wiring/similarity.js:1；src/server/cover/similarity-provider.js:1；src/web/waterfall/WaterfallPage.vue:1`<br>**ev** `tests/integration/similarity/684-round-complete-once.test.js:1；tests/unit/web/1053-similarity-important-order.test.js:1` | 已对齐。一轮完成一次刷新整流，相似任务通知保留。 |
| 911 | PF-083 | **loc** `src/server/cover/generator.js:150；src/web/waterfall/cover-api.js:16；src/web/waterfall/WaterfallCard.vue:1`<br>**ev** `tests/integration/cover/746-visible-priority-and-pool-tier.test.js:1；tests/unit/cover/744-masonry-layout-stability.test.js:1` | 已对齐。视口和占位实测；缓存维护按 R-01 的现行口径核对。 |
| 912 | PF-084 | **loc** `src/web/waterfall/PreviewToolbar.vue:23；src/web/waterfall/PreviewImage.vue:49；src/web/waterfall/preview-model.js:9,15,21,41`<br>**ev** `tests/e2e/waterfall/preview.spec.js:1；tests/e2e/waterfall/preview-keys.spec.js:1` | 已对齐。详情原图、缩放与全屏由浏览器用例观察。 |
| 914 | PF-086 | **loc** `src/web/waterfall/display-prefs-api.js:2；src/web/waterfall/WaterfallMasonry.vue:1；src/server/crawl/ui-prefs.js:1`<br>**ev** `tests/e2e/settings/532-display-prefs.spec.js:1；tests/e2e/settings/84-preference-package.spec.js:1` | 已对齐。布局复用实际列数和偏好渲染。 |
| 915 | PF-087 | **loc** `缺席，由真实路由全集守卫承担：src/server/waterfall/routes.js:25`<br>**ev** `tests/e2e/waterfall/waterfall.spec.js:1；tests/e2e/waterfall/admission.spec.js:1；tests/unit/b12/918-no-auto-stream-switch.test.mjs:26-40` | 已对齐。918 文件观察实际流式路由，承担本行。 |
| 916 | PF-088 | **loc** `src/server/waterfall/filter.js:3,13-17；src/server/waterfall/view.js:1`<br>**ev** `tests/unit/waterfall/filter.test.js:21-25；tests/unit/b12/882-multi-page-status-isolation.test.mjs:16,56-58,77` | 已对齐。生产过滤纯函数实际执行，空名单保留，成人标签语义不触发额外过滤。 |
| 917 | PF-089 | **loc** `src/server/waterfall/filter.js:13；src/web/waterfall/ViewFilterControl.vue:11,18；src/server/waterfall/view.js:1`<br>**ev** `tests/e2e/waterfall/admission.spec.js:1；tests/e2e/waterfall/1068-keep-position.spec.js:1；tests/unit/b12/920-source-platform-filter.test.mjs:10-19` | 已对齐到来源筛选域。按 Q245-C 禁止独立平台筛选，独立 Chrome 观察实际控件；920 枚举为辅助。 |
| 921 | PF-093 | **loc** `src/server/notifications/routes.js:64；src/server/notifications/cards.js:1；src/web/shell/NotificationSidebar.vue:4`<br>**ev** `tests/unit/web/1055-notification-unread-lifecycle.test.js:17；tests/unit/web/1056-notification-order-grouping.test.js:1；tests/unit/web/1057-notification-recurrence-realtime.test.js:1` | 已对齐。通知未读、排序、分组与更新的规则归通知域。 |
| 922 | PF-094 | **loc** `src/web/shell/NotificationSidebar.vue:22；src/web/shell/NotificationDialog.vue:1；src/server/wiring/notification-domain.js:42`<br>**ev** `tests/unit/web/1045-archive-pending-dialog.test.js:1；tests/unit/web/1046-binding-candidate-entry.test.js:1；tests/integration/notifications/1045-pending-archive-entry.test.js:1` | 已对齐。真实归档待办出面，右栏触达绑定审核。 |
| 923 | PF-095 | **loc** `src/server/download/panel.js:32；src/web/waterfall/DownloadPanel.vue:39；src/server/download/progress.js:1`<br>**ev** `tests/unit/download/718-completed-history.test.js:1；tests/unit/download/739-session-history.test.js:1` | 已对齐。本次成功历史和完成回执取下载链。 |
| 924 | PF-096 | **loc** `src/server/logs/routes.js:3-6,11,21,53；src/web/dashboard/LogsModal.vue:10,88；src/web/shell/routes.js:9-32,37-46`<br>**ev** `tests/integration/logs/logs-domain.test.js:197-209,211-225；tests/integration/logs/31-diagnostic-package.test.js:73-88；tests/e2e/dashboard/logs-modal.spec.js:71-88` | 已对齐到正确职责。日志查询／留存与实际无独立页均通过，账面原 e2e 严格定位缺口单列。 |
| 925 | PF-097 | **loc** `src/server/notifications/cards.js:1；src/server/download/service.js:264；src/server/crawl/counters.js:1`<br>**ev** `tests/unit/web/1057-notification-recurrence-realtime.test.js:43；tests/unit/download/714-continuous-retry.test.js:1；tests/integration/notifications/1048-crawl-failure-provider.test.js:1` | 已对齐。状态递进、重试与聚合的各段均有实际用例。 |
| 926 | PF-098 | **loc** `src/server/notifications/snooze.js:1；src/server/wiring/notification-domain.js:42；src/server/attribution/review.js:125`<br>**ev** `tests/integration/notifications/1-snooze-endpoint.test.js:1；tests/unit/attribution/review.test.js:73；tests/integration/notifications/1-source-reminders.test.js:1` | 已对齐。暂缓可见提醒时，待核状态不消失。 |
| 927 | PF-099 | **loc** `src/web/shell/error-report.js:11-16,34-44；src/server/logs/routes.js:4-5,21；src/server/logs/diagnostics.js:22-37`<br>**ev** `tests/integration/logs/logs-domain.test.js:110-145,147-179；tests/integration/logs/31-diagnostic-package.test.js:47-70` | 已对齐。异常走真实日志 HTTP 与落库，查询及导出均验证脱敏。 |
| 928 | PF-100 | **loc** `src/server/db-bootstrap.js:49-56,65-84；src/server/wiring/migration-domain.js:13-31；tests/integration/misc-search/526-batch-persist.test.js:118-130`<br>**ev** `tests/integration/misc-search/526-batch-persist.test.js:114-132；tests/integration/backup/774-pre-migration-snapshot.test.js:11-59` | 已对齐。旧状态文件原样保留，启动仅处理新版自有库和指定图库目录。 |
| 929 | PF-101 | **loc** `src/server/wiring/backup-domain.js:10-28；src/server/backup/daily.js:1`<br>**ev** `tests/integration/backup/768-daily-at-most-once.test.js:1；tests/integration/backup/781-daily-manual-same-coverage.test.js:1` | 已对齐。调度产生新版备份，日备和手动备份可独立恢复。 |
| 930 | PF-102 | **loc** `src/server/backup/restore.js:1；src/server/backup/routes.js:1`<br>**ev** `tests/integration/backup/773-corrupt-recovery-mode.test.js:76；tests/integration/backup/781-daily-manual-same-coverage.test.js:12,31-35` | 已对齐。新版备份从预约到重启发布可跑；只读预览由 46 真备份检查补证。 |

## 21 份 B12 守卫

`I = tests/integration/b12`，`U = tests/unit/b12`。对每个文件分别运行 `node --test --test-concurrency=1 --test-reporter=tap <文件>`。21 个进程均 exit 0，23 项全过，0 跳过。快照与磁盘两边均为 21 个唯一 seq，属于派单所列 163 份守卫中的 B12 范围。运行绿与能否证明对应义务分别核对。

| seq | 文件简名（加 `.test.mjs`） | 单跑 | 断言及审核判定 |
|---:|---|---:|---|
| 832 | U/832-auto-rename-keeps-original-directory | 1/1 | 真库真文件直调改名器。生产接线欠账 02。 |
| 833 | U/833-manual-correction-approval-evidence | 2/2 | 审核 HTTP 与真库已运行。空证据确认闸欠账 01。 |
| 835 | U/835-deny-work-pid-as-p-homepage | 1/1 | 真识别 HTTP 拒绝作品页、真库无错误关联。原件未决。 |
| 837 | I/837-account-panel-field-surface | 1/1 | 真账号 HTTP 返回昵称和 UID，凭据不透出。 |
| 839 | I/839-legacy-p-auth-entry | 1/1 | 真认证流程、UID 验证、密文落库成立，账目实现位置有误。 |
| 841 | I/841-no-y-standalone-login | 1/1 | 真实路由枚举成立，Y 平台拒绝由测试内自造登录服务产生。见 R3-05。 |
| 846 | I/846-no-single-artist-manual-supplement | 1/1 | 真实审核路由枚举和回环 404。 |
| 851 | I/851-no-coop-auto-attribution | 1/1 | 真审核 HTTP 拒绝合作放行类别，普通冲突可受理、真库无跨画师写入。 |
| 854 | U/854-free-note-keeps-pending | 1/1 | 真审核 HTTP 写备注后仍待核，真库无归属。 |
| 861 | I/861-no-global-new-round-entry | 1/1 | 已迁移真库；实际路由和回环 404，正常历史重扫保留。 |
| 862 | I/862-no-daily-global-round | 1/1 | 真进程注册计时器和迁移库组合取证，只观察到启动增量轮。 |
| 875 | I/875-visible-first-fill | 1/1 | 真库真 HTTP 首屏 40、第二页 1，逐条对入流身份。 |
| 878 | U/878-login-fault-vs-network | 2/2 | 本地 HTTP 和闭端口通路，真库故障分型及真实进程读回。 |
| 881 | U/881-same-artist-similarity-clusters | 1/1 | 比较结果与真实簇仓逐成员核对。 |
| 882 | U/882-multi-page-status-isolation | 1/1 | 同源 PID 两页身份，任务仓及卡片徽标隔离。 |
| 883 | U/883-cover-reuses-local-original | 1/1 | 真封面取图器和 sharp，使用本地原件，远端调用次数为 0。 |
| 888 | I/888-preview-detail-rotates | 1/1 | 实际 Chrome 详情按钮使可见图像 0°→90°→180°。 |
| 913 | I/913-cross-image-navigation-preserves-position | 1/1 | 实际 Chrome 跨作品步进后退出，保留页面滚动位置。 |
| 918 | U/918-no-auto-stream-switch | 1/1 | 真实瀑布流路由，归 915。918 自身由画师列表浏览器用例覆盖。 |
| 919 | U/919-error-keeps-current-content | 1/1 | 迁移真库观察过期版本与旧快照。另跑 `paging.spec.js:78`，实际 Chrome 错误提示与旧卡保留，1 passed。 |
| 920 | U/920-source-platform-filter | 1/1 | 路由枚举关联 917/Q245。与 920 的提示位置无关。 |

按当前代码、调用方和快照核对，B12 的测试新增面按数据库、路由、浏览器及纯函数分别取证。快照共 434 个模块、19 个状态登记。本轮守卫没有额外继承层或未登记的模块级可变状态。832 的生产接线继续按欠账记录。未改动产品、测试、规则账或 G 勾选表。

## 阻断明细

1. **R3-01（F-01，884，产品义务缺失）**。两载体 `rule-table.md:67` 判 PF-056 已实现。普通封面实际 GET 经 `src/server/cover/routes.js:33–43` → `generator.js:180–185` → `cache.js:101–113`。用当前缓存、生成器与 HTTP handler 在回环先生成有效封面，再把同一缓存 .bin 改成非零长度坏字节，保留有效元数据。第一次 `http=200 decoded=true sourceFetches=1`，损坏后两次均 `http=200 decoded=false sourceFetches=1`，始终未重建。741/743 对应长期留存和清理边界，修正后的证据仍缺实际自动修复。此项依据 PF-056 的损坏修复段。971 按 R-01 成立。
2. **R3-02（F-01，907，产品义务缺失）**。`rule-table.md:90` 的 738 实验先外删再重下，只覆盖缺失原图。`CardActions.vue:30–32` → `WaterfallPage.vue:379–381` → POST `/api/download/request` → `src/server/download/service.js:177–179,228,245`。在真任务仓、真实磁盘及回环 HTTP 先完成第一个任务，文件仍在时第二次显式请求得到 `{"http":200,"accepted":true,"created":false,"reason":"local_complete"}`，任务总数仍 1。另一入口 `/api/library/redownload` 在 `src/server/library/routes.js:90–98` 仅受理缺失，`588-redownload-triggers.test.js:125–139` 实测已有文件返回 400 `file_not_missing`、任务 0。PF-079 的人工重下载段未被现有两个入口满足，GM-287 的自动跳过规则仍有效。
3. **R3-03（F-01，920，账目证据串位）**。`rule-table.md:103` 将 `ViewFilterControl.vue:11,18`、`waterfall/filter.js:13` 和 `920-source-platform-filter.test.mjs` 放在 PF-092 的 `loc/ev`。测试实际从 `createWaterfallRoutes` 枚举平台选择路由，并检查严格／宽松控件，完全没有执行图片右键与提示定位。单跑 1/1 只能复现来源控件相关断言。与 `debt.md:17` 和同条 `gap` 明写的归属直接冲突。920 保持未决，阻断针对错误的证据归属。
4. **R3-04（F-03，839，账目实现位置串位）**。`rule-table.md:22` 的 `ev` 已更新且单跑通过，`loc` 仍列 `src/server/platform/adapters/yandere.js:1` 与会话模块。守卫在 `839-legacy-p-auth-entry.test.mjs:19–40` 实际走 POST `/api/platform/login`，生产入口 `src/server/platform/routes.js:62–67` → `platform/accounts/login.js:94,109–129,136–173` → 浏览器启动器 `platform/accounts/browser.js:16–43`。P 认证流程与 Y 作品适配器无关。属同一修订行内的字段对齐缺陷。
5. **R3-05（841，守卫对被断言行为使用桩）**。`rule-table.md:24` 只列 `841-no-y-standalone-login.test.mjs`。该文件 `:13–24,34–46` 自行注入 `startLogin` 中的 Y 400 与 P 成功；真实路由枚举可以证明无专用路径，但同一统一入口的按平台拒绝不由实际登录服务作出。独立复跑 `tests/integration/platform/accounts.test.js:73–78`，真实 `createAccountLogin` 及迁移库的用例通过，已存在可取代的证据。此阻断针对当前唯一入账守卫的行为断言。

### 补充取证

- 891、892、893、918 用隔离副本的 Chrome 与用例自产临时库执行 `tag-display.spec.js:70,164,178`、`selection.spec.js:62,80,97` 与 `fast-scroll.spec.js:74`，实际 `7 passed (12.6s)`。918 的 Shift 证据在 `selection.spec.js:80`，当前两载体列的 :97 是 Ctrl／Space，已有 :62 与 :74 承担其余两段。
- 917 按原件 GM-245 选择 C 复核。实际浏览器控件为 `filter-strict,filter-lenient,filter-blacklist,filter-restore`，故源站平台选择控件缺席。严格／宽松是既有混流模式。920 文件的名字不决定它承担的义务。
- 924 用本轮独立启动的真应用和 Chromium 打开 `#/logs`、`#/diagnostics`、`#/tech-logs`，均显示瀑布流；从顶栏设置打开日志模态后 URL 保持原值。真实出面成立。账面 `logs-modal.spec.js:81–82` 的宽泛 `header` 定位缺口已登记于 `gap`，该断言本轮按独立浏览结果取证。
- 916／924／927／928 及 971 的覆盖路径、907 两项现有负例、930 只读预览等进行了 37 项定向复跑，0 fail。930 现有账面 773/781 只钉住恢复链，独立用 `tests/integration/backup/46-readonly-check.test.js:40` 验证真备份检查，`src/server/backup/routes.js` 的 `POST /api/backup/check` 为只读预览入口。
- 921 通知类型补查 `tests/unit/notifications/1052-zone-partition.test.js:11`，实断言 34 类。与 849 错误 PID 解除、841 真实登录测试同次定向复跑，12 项全过。
- 842 的 `tests/tools/scan-konachan-net.mjs` 路径误写仍在，实际文件在 `tools/scan-konachan-net.mjs`。该行另有现实的本地适配器准入证据，K 站验收仍归 @B02。Vite 有 Sass 弃用和包体提示。

B12_M1_SECOND_R3 closed=2/4 FAIL=5
