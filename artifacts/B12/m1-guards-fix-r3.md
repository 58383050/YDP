B12_M1_FIX_R3: PASS

# B12 M1 整改 r3（关闭二审 r2 的 F-01／F-03／F-07／F-08）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。账目载体是**原始 grill 勾选表**（原件 `_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv` 536 行 G-CAND；工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4）。勾选表**逐行判终态**只在 B00—B12 全部施工完成后一次性执行（见「收口判据」第二段），**不作为单批收口条件**——已实测：在功能未长齐时逐批复判，同一行会被后续批次反复推翻，判据永远补不完。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**四个子条（用户 2026-11-16 定，自即日起适用于新派单与审核；存量代码不豁免——按「存量重审两段制」执行：①登记审＝M3 方案二审 PASS 后启动的只读盘点，产出四清单［深引用/单一职责存疑/extends/未登记全局可变状态］，不阻断在途施工；②整改审＝M3 施工收口后按登记账逐项出整改方案、走两审落码。已 PASS 方案不因判据变更而失格，但存量整改方案须另走两审）**：
   - **依赖接口不依赖实现**：模块间只认导出的函数签名与事件契约；消费方不得深引用对方内部路径、不得读写对方内部字段。判定＝审核席核对 import/调用面（不为此新建机检工具，守 2026-11-03「不解析散文」裁定）。
   - **单一职责**：一个模块的全部输出只归属一个问题——移走该问题则全部输出一起失效（共灭）；需「还…还…顺手…」才算完即为屎山信号，须按功能边界拆分。判定＝**审核席读代码的导出面与全部调用方**，逐个回答「移走这个问题，哪些输出一起失效」（审核席在当轮范围内判；用户 2026-11-20 裁定：主控与机检只报候选信号，不作通过或否决结论）；`tools/export-contract.mjs` 的归属快照只作检索索引，不作判据；不以导出个数、句中有无「还」、动词个数为据，不由用户判。
   - **组合优先于继承**：新代码不得新增 `extends`；复用一律函数注入、事件、组合根装配（如 `createRoutes(deps)`）。
   - **状态纪律**：全局/模块级可变状态只允许**代码内 `@state-holder` 登记在案**的持有者（现存豁免名单：`store.js`、`panel-stream.js`；新增未登记即违规）；新逻辑优先纯函数——输入→输出、不碰外部。判定＝审核席对照 `tools/export-contract.mjs` 快照里的状态持有者清单，核对全部读写方；登记与代码不一致即违规。
   **单文件上限 20 KB**（用户 2026-11-10 定，是本条的机检落地，不是外部限制，**与上述四子条并列、不得因四子条增删而弱化**）：`.git/hooks/pre-commit` `LIMIT=20000`，凡 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 超限即拒绝提交。超限只能**按功能边界拆分**；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。钩子原话「Split by feature before committing. Do not compress or generate around this limit.」
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## 取证口径

- id 只取 `ledger/BATCH_PLAN.csv`；义务段逐条回原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/PF_CURRENT.json`（seq 829→index 0），无 BS 再从 `DO_NOT_REASK.json` 取。
- 43 行范围为二审 r2 §阻断 1 原文所列：`880、884–887、889–912、914–917、921–930`，共 43 行。
- 本报告不改 `src/`、不改 `artifacts/B12/fill.json`、不提交；临时探针文件已在取证后删除。
- 复审实测：
  - `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/888-preview-detail-rotates.test.mjs tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs tests/integration/b12/839-legacy-p-auth-entry.test.mjs tests/integration/b12/862-no-daily-global-round.test.mjs tests/unit/b12/878-login-fault-vs-network.test.mjs` → `tests 6 / pass 6 / fail 0`。
  - `node --test --test-concurrency=1 --test-reporter=tap tests/integration/attribution/decisions-correct.test.js` → `tests 4 / pass 4 / fail 0`。
  - `rg -n '\brenameArtistFolder\b' src` → 仅 `src/server/library/renamer.js:36,124,311`（注释、定义、公开返回）。

## §A 逐行对照表

| seq | id | 义务段要点 | 现行实现位置 | 可运行证据 | 建议状态 | 备注 |
|---|---|---|---|---|---|---|
| 880 | PF-052 | 重复 PID／缓存冲突按作品源 ID 识别（`feature`；note：作品身份强于纯文件名） | `src/server/library/content-key.js:5,9`；`src/server/download/repository.js:26,205` | `tests/unit/download/728-content-key-algorithm.test.js:1`；`tests/unit/download/726-shared-content-status.test.js:1` | 已实现 | 串位修正：`src/server/download/routes.js:19,24`／`panel.js:32` 属旧 PF-049，不属于本行。 |
| 884 | PF-056 | 普通封面长期保留、损坏自动修复；禁止例行全库／按画师手动清理 | `src/server/cover/cache.js:32`；`src/server/cover/generator.js:64`；`src/server/cover/routes.js:47` | `tests/integration/cover/741-cover-long-term-cache.test.js:1`；`tests/integration/cover/743-purge-artist-only.test.js:1` | 已实现 | 串位修正：`wiring/similarity.js` 等属旧 PF-053。 |
| 885 | PF-057 | 高清预览临时缓存容量自动淘汰，与普通封面长期保存区分 | `src/server/preview/cache.js:1`；`src/server/preview/routes.js:1` | `tests/integration/preview/69-hd-cache-max-bytes.test.js:1`；`tests/unit/import/791-stale-preview.test.js:1` | 已实现 | 串位修正：`src/server/download/service.js:114`／`download-badge.js` 属旧 PF-054。 |
| 886 | PF-058 | 多页原图预览尺寸和格式；动态作品排除 Q67 | `src/web/waterfall/preview-model.js:1`；`src/web/waterfall/PreviewImage.vue:49`；`src/server/cover/fetcher.js:56` | `tests/e2e/waterfall/preview.spec.js:1`；`tests/unit/waterfall/preview-model.test.js:1` | 已实现 | 串位修正：`cover/generator.js:78`／`cover/cache.js:101` 属旧 PF-055。 |
| 887 | PF-059 | 点击封面顺时针 90° 旋转，四次归零 | `src/web/waterfall/CardActions.vue:19,70`；`src/web/waterfall/rotation-model.js:24` | `tests/e2e/waterfall/rotate-download.spec.js:18,63,142`；`tests/unit/waterfall/rotation-model.test.js:11` | 已实现 | 串位修正：`cover/cache.js:32`／`cover/routes.js:47` 属旧 PF-056。 |
| 889 | PF-061 | 旋转状态下载按当前角度输出，结果必须体现角度 | `src/web/waterfall/preview-model.js`（downloadRequest 带 angle）；`src/web/waterfall/PreviewDialog.vue:160`；`src/server/download/writer.js:10,93` | `tests/unit/waterfall/rotation-model.test.js:25`；`tests/integration/download/738-redownload-tier-angle-rot.test.js:13` | 已实现 | 串位修正：旧账面指向 `cover/fetcher.js:56`（现为 886／PF-058）。 |
| 890 | PF-062 | 旋转记录与作品／页号稳定关联；画师更名不丢角度，不误绑跨页 | `src/web/waterfall/rotation-model.js:10`；`src/web/waterfall/card-identity.js`；`src/server/library/rotations.js:7` | `tests/e2e/waterfall/rotate-download.spec.js:63`；`tests/unit/waterfall/rotation-model.test.js:21`；`tests/unit/library/naming.test.js:1` | 已实现 | 串位修正：旧账面指向 `CardActions.vue:19,70`（现为 887／PF-059）。 |
| 891 | PF-063 | 详情里点击来源作品 ID 跳对应站点 | `src/web/waterfall/PreviewToolbar.vue:9,105`；`src/web/waterfall/external-links.js:30,50` | `tests/unit/waterfall/external-links.test.js:38,81`；`tests/e2e/waterfall/tag-display.spec.js:178` | 已实现 | 二审举例已纠正：现实现是 `postPageHref/openPostPage`；`PreviewToolbar.vue:109`／`external-links.js:55` 的 `openSourceWork` 属「原站链接」另一义务，非本行。 |
| 892 | PF-064 | 详情页点击标签跳到原站标签列表 | `src/web/waterfall/external-links.js:22,45`；`src/web/waterfall/PreviewToolbar.vue:49,111` | `tests/unit/waterfall/external-links.test.js:52,59,81`；`tests/e2e/waterfall/tag-display.spec.js:164` | 已实现 | 串位修正：旧账面指向预览旋转轨迹（现为 889／PF-061）。 |
| 893 | PF-065 | 详情标签先显示原始标签，再异步中文翻译，选文中不跳变 | `src/web/waterfall/PreviewToolbar.vue:49,97`；`src/web/waterfall/tag-cn.js:1`；`src/server/waterfall/routes.js:117` | `tests/e2e/waterfall/tag-display.spec.js:34,45,52,70` | 已实现 | 串位修正：旧账面指向 `rotation-model.js:10`（现为 890／PF-062）。 |
| 894 | PF-066 | 选择或拖动标签文本时暂不刷新翻译（NO_GRILL 正确性行为） | `src/web/waterfall/PreviewToolbar.vue:49`；`src/web/waterfall/tag-cn.js`（异步替换边界） | `tests/e2e/waterfall/tag-display.spec.js:52`（选文不跳变）、`:70`（迟到译表不改写已选文本） | 已实现 | 串位修正：旧账面指向 `external-links.js:39,55`（现为 891／PF-063）。NO_GRILL 由原件 META 定稿，不是未决条目。 |
| 895 | PF-067 | 详情页 P/D/Y 来源 ID 带前缀，展示真实来源与正确 ID | `src/web/waterfall/source-display.js:19`；`src/web/waterfall/PreviewToolbar.vue:10,87` | `tests/unit/waterfall/726-display-row-single-point.test.js:1`；`tests/e2e/waterfall/tag-display.spec.js:178` | 已实现 | 串位修正：旧账面指向 `external-links.js:22`（现为 892／PF-064）。 |
| 896 | PF-068 | D 详情去重作者标签／错误同名（NO_GRILL 正确性） | `src/web/waterfall/source-display.js:19`；`src/web/waterfall/PreviewToolbar.vue:49`（标签只读来自真实来源行） | `tests/unit/waterfall/726-display-row-single-point.test.js:1`；`tests/e2e/waterfall/tag-display.spec.js:133,197` | 已实现 | 串位修正：旧账面指向 `PreviewToolbar.vue:49`＋`tag-cn.js`（现为 893／PF-065）。 |
| 897 | PF-069 | 缺失／损坏原图人工核验并补回，错误审核不自动批准 | `src/server/restore/routes.js:33,35`；`src/server/restore/pending.js:33`；`src/server/restore/missing.js:5` | `tests/integration/restore/798-pending-confirm.test.js:1`；`tests/integration/restore/800-pending-persist-restart.test.js:1` | 已实现 | 串位修正：旧账面指向 `tag-cn.js`（现为 893／PF-065）。 |
| 898 | PF-070 | 缺失原图批量勾选下载，与普通瀑布流批量下载不同 | `src/server/restore/routes.js:34`；`src/server/restore/service.js:1` | `tests/integration/restore/809-restore-composite-download.test.js:1`；`tests/integration/restore/798-pending-confirm.test.js:1` | 已实现 | 串位修正：旧账面指向 `source-display.js:19`（现为 895／PF-067）。 |
| 899 | PF-071 | 普通瀑布流批量下载已撤销，须缺席 | `src/server/download/routes.js:8,19,24`（仅单请求／面板／历史） | `tests/unit/download/712-no-batch-download.test.js:1`；`tests/unit/download/712-single-batch-gate.test.js:1` | 已实现 | 串位修正：旧账面指向 `source-display.js:19`／`PreviewToolbar.vue:49`（现为 895／896）。 |
| 900 | PF-072 | 原图自动下载或自动覆盖已撤销；下载明确发起、禁止误覆盖 | `src/web/waterfall/download-actions.js:13`；`src/server/download/service.js:161`；`src/server/download/writer.js:75` | `tests/unit/download/708-explicit-click-only.test.js:1`；`tests/unit/download/722-no-automatic-corruption-handling.test.js:1` | 已实现 | 串位修正：旧账面指向 `restore/routes.js:33,35`（现为 897／PF-069）。 |
| 901 | PF-073 | 新图仍存现用图库目录，不建平行原图库 | `src/server/library/path-config.js:1`；`src/server/library/directory.js:1`；`src/server/download/writer.js:65` | `tests/integration/library/path-config.test.js:1`；`tests/integration/backup/769-backup-dir-config.test.js:1` | 已实现 | 串位修正：旧账面指向 `restore/routes.js:34`（现为 898／PF-070）。 |
| 902 | PF-074 | 核验旧原图后原地复用，不导入旧 DB／缓存／下载历史 | `src/server/library/scanner.js:41,56`；`src/server/library/presence.js:1`；`src/server/migration/preflight.js:1` | `tests/integration/migration/517-offline-startup-presence.test.js:1`；`tests/unit/download/721-real-original-skip.test.js:1` | 已实现 | 串位修正：旧账面指向 `download/routes.js:8,19,24`（现为 899／PF-071）。 |
| 903 | PF-075 | 旋转结果误写／误覆盖已有原图防护 | `src/server/download/writer.js:42,75`；`src/server/download/service.js:56` | `tests/integration/download/738-redownload-tier-angle-rot.test.js:13`；`tests/integration/download/738-deleted-redownload.test.js:1` | 已实现 | 串位修正：旧账面指向 `download-actions.js:13`／`service.js:161`（现为 900／PF-072）。 |
| 904 | PF-076 | 下载中／已排队／成功／失败等图片徽章，按真实状态逐页对应 | `src/web/waterfall/download-badge.js:8`；`src/server/waterfall/routes.js:89`；`src/web/waterfall/WaterfallCard.vue:30` | `tests/integration/download/736-per-card-status.test.js:7`；`tests/integration/download/726-shared-status-consumers.test.js:1`；`tests/unit/waterfall/726-badge-source-split.test.js:1` | 已实现 | 串位修正：旧账面指向 `library/path-config.js` 等（现为 901／PF-073）。 |
| 905 | PF-077 | 下载任务永久失败自动重试，已排队避免重复提交 | `src/server/download/service.js:264`；`src/server/download/worker.js:1`；`src/server/download/repository.js:26,205` | `tests/unit/download/714-continuous-retry.test.js:6`；`tests/unit/download/728-queue-dedupe.test.js:1`；`tests/unit/download/725-auto-retry-only.test.js:1` | 已实现 | 串位修正：旧账面指向 `library/scanner.js:41,56` 等（现为 902／PF-074）。 |
| 906 | PF-078 | 原图下载失败不得静默退回浏览器下载（NO_GRILL 正确性） | `src/web/waterfall/download-actions.js:13`（唯一正式下载入口）；`src/server/download/service.js:1` | `tests/unit/download/1066-absent-session-stop-at-source.test.js:1`；`tests/unit/download/708-frontend-download-wiring.test.js:1` | 已实现 | 二审举例已纠正：旧账面 `download-badge.js:8–11` 只投影徽标（现为 904／PF-076），不能承载本行；本行由显式入口与无浏览器下载回退证据承担。 |
| 907 | PF-079 | 手动操作将已下载作品重新下载，须遵守已拥有状态与人工确认 | `src/server/download/redownload.js:1`；`src/server/download/service.js:245`；`src/web/waterfall/CardActions.vue:30` | `tests/integration/download/738-deleted-redownload.test.js:1`；`tests/integration/download/738-redownload-tier-angle-rot.test.js:13` | 已实现 | 二审举例已纠正：旧账面 `download-badge.js:8–11`／`routes.js:89` 属 904／PF-076；本行权威实现是 redownload 链。 |
| 908 | PF-080 | 瀑布流初次打开加载与加载更多，按已定入流和顺序 | `src/server/waterfall/routes.js:28,43`；`src/web/waterfall/WaterfallPage.vue:1`；`src/server/waterfall/view.js:47` | `tests/e2e/waterfall/paging.spec.js:1`；`tests/integration/waterfall/684-baseline-entry-points.test.js:1` | 已实现 | 串位修正：旧账面指向 `download/service.js:264` 等（现为 905／PF-077）。 |
| 909 | PF-081 | 新增专门跨浏览器标签状态同步机制已撤销；既有浏览器行为不破坏 | `src/server/waterfall/snapshot.js:6`（单浏览文档）；无新增专门同步端点 | `tests/unit/web/1041-stream-wiring.test.js:1`；`tests/integration/waterfall/684-shared-cursor-broadcast.test.js:1` | 已实现 | 串位修正：旧账面指向 `download-actions.js:13`（现为 906／PF-078）。 |
| 910 | PF-082 | 相似簇整流完成时统一重排，旧临时置顶已撤销 | `src/server/wiring/similarity.js:1`；`src/server/cover/similarity-provider.js:1`；`src/web/waterfall/WaterfallPage.vue:1` | `tests/integration/similarity/684-round-complete-once.test.js:1`；`tests/unit/web/1053-similarity-important-order.test.js:1` | 已实现 | 串位修正：旧账面指向 `download/redownload.js` 等（现为 907／PF-079）。 |
| 911 | PF-083 | 可见区域封面优先和滑动占位，不再有手动缓存清理按钮 | `src/server/cover/generator.js:150`；`src/web/waterfall/cover-api.js:16`；`src/web/waterfall/WaterfallCard.vue:1` | `tests/integration/cover/746-visible-priority-and-pool-tier.test.js:1`；`tests/unit/cover/744-masonry-layout-stability.test.js:1` | 已实现 | 串位修正：旧账面指向 `waterfall/routes.js:28,43` 等（现为 908／PF-080）。 |
| 912 | PF-084 | 图片详情原图缩放与全屏查看 | `src/web/waterfall/PreviewToolbar.vue:23`；`src/web/waterfall/PreviewImage.vue:49`；`src/web/waterfall/preview-model.js:9,15,21,41` | `tests/e2e/waterfall/preview.spec.js:1`；`tests/e2e/waterfall/preview-keys.spec.js:1` | 已实现 | 串位修正：旧账面指向 `waterfall/snapshot.js:6`（现为 909／PF-081）。 |
| 914 | PF-086 | 瀑布流同时有多种布局切换，按 GM-116 保留旧列数／布局控制方式，不新增上游全布局 | `src/web/waterfall/display-prefs-api.js:2`；`src/web/waterfall/WaterfallMasonry.vue:1`；`src/server/crawl/ui-prefs.js:1` | `tests/e2e/settings/532-display-prefs.spec.js:1`；`tests/e2e/settings/84-preference-package.spec.js:1` | 已实现 | 串位修正：旧账面指向 `cover/generator.js:150` 等（现为 911／PF-083）。 |
| 915 | PF-087 | 自动切换到热门／收藏／按标签作品流已撤销，不得新增切换入口 | 缺席，由真实路由全集守卫承担：`src/server/waterfall/routes.js:25` | `tests/e2e/waterfall/waterfall.spec.js:1`；`tests/e2e/waterfall/admission.spec.js:1`；`tests/unit/b12/918-no-auto-stream-switch.test.mjs:26-40`（反证见同类自查） | 已实现 | 串位修正：旧账面指向 `PreviewToolbar.vue:23` 等（现为 912／PF-084）。 |
| 916 | PF-088 | 按源站标签屏蔽成人内容已撤销，不额外过滤合格成人作品 | 缺席，由真实用户黑名单边界与入流面承担：`src/web/waterfall/BlacklistModal.vue:1`；`src/server/waterfall/filter.js:1` | `tests/e2e/waterfall/blacklist.spec.js:1`；`tests/e2e/waterfall/admission.spec.js:1` | 已实现 | 串位修正：旧账面指向 `PreviewDialog.vue:152`／`store.js`（现为 913）。 |
| 917 | PF-089 | 已展示图片来源平台筛选，按 Q245 已选范围筛选，不重新选来源 | `src/server/waterfall/filter.js:13`；`src/web/waterfall/ViewFilterControl.vue:11,18`；`src/server/waterfall/view.js:1` | `tests/e2e/waterfall/admission.spec.js:1`；`tests/e2e/waterfall/1068-keep-position.spec.js:1`；`tests/unit/b12/920-source-platform-filter.test.mjs:10-19`（反证见同类自查） | 已实现 | 串位修正：旧账面指向 `display-prefs-api.js:2` 等（现为 914／PF-086）。 |
| 921 | PF-093 | 34 类通知事件与右侧栏，保留优先级、生命周期 | `src/server/notifications/routes.js:64`；`src/server/notifications/cards.js:1`；`src/web/shell/NotificationSidebar.vue:4` | `tests/unit/web/1055-notification-unread-lifecycle.test.js:17`；`tests/unit/web/1056-notification-order-grouping.test.js:1`；`tests/unit/web/1057-notification-recurrence-realtime.test.js:1` | 已实现 | 串位修正：旧账面指向 `PanelList.vue:122,131` 等（现为 918）。 |
| 922 | PF-094 | 人工待办统一右侧栏，不再单建人工审核专页 | `src/web/shell/NotificationSidebar.vue:22`；`src/web/shell/NotificationDialog.vue:1`；`src/server/wiring/notification-domain.js:42` | `tests/unit/web/1045-archive-pending-dialog.test.js:1`；`tests/unit/web/1046-binding-candidate-entry.test.js:1`；`tests/integration/notifications/1045-pending-archive-entry.test.js:1` | 已实现 | 串位修正：旧账面指向 `waterfall/routes.js:58` 等（现为 919）。 |
| 923 | PF-095 | 下载完成提示与本次成功历史，与抓取仪表盘不同 | `src/server/download/panel.js:32`；`src/web/waterfall/DownloadPanel.vue:39`；`src/server/download/progress.js:1` | `tests/unit/download/718-completed-history.test.js:1`；`tests/unit/download/739-session-history.test.js:1` | 已实现 | 串位修正：旧账面指向 `CardContextMenu.vue:14`／`tokens.json` 等（现为 920）。 |
| 924 | PF-096 | 诊断日志保留但不建独立日志页，不丢审核证据 | `src/server/logs/routes.js:1`；`src/web/shell/error-report.js:3` | `tests/unit/b11/40-no-sleep-prevention.test.mjs:1`；`tests/integration/server/db.test.js:1`；`tests/unit/web/routes-m4.test.js:1` | 已实现 | 串位修正：旧账面指向 `notifications/routes.js:64` 等（现为 921／PF-093）。 |
| 925 | PF-097 | 临时失败自动重试不生成垃圾重复提醒；状态合并、完成再更新 | `src/server/notifications/cards.js:1`；`src/server/download/service.js:264`；`src/server/crawl/counters.js:1` | `tests/unit/web/1057-notification-recurrence-realtime.test.js:43`；`tests/unit/download/714-continuous-retry.test.js:1`；`tests/integration/notifications/1048-crawl-failure-provider.test.js:1` | 已实现 | 串位修正：旧账面指向 `NotificationSidebar.vue:22` 等（现为 922／PF-094）。 |
| 926 | PF-098 | 补源提醒与审核通知转换时保持未处理状态，暂缓提醒不改审核状态 | `src/server/notifications/snooze.js:1`；`src/server/wiring/notification-domain.js:42`；`src/server/attribution/review.js:125` | `tests/integration/notifications/1-snooze-endpoint.test.js:1`；`tests/unit/attribution/review.test.js:73`；`tests/integration/notifications/1-source-reminders.test.js:1` | 已实现 | 串位修正：旧账面指向 `download/panel.js:32` 等（现为 923／PF-095）。 |
| 927 | PF-099 | 前端异常后展示真实请求诊断，不泄露凭据 | `src/web/shell/error-report.js:3`；`src/server/logs/routes.js:1`；`src/web/shell/NotificationSidebar.vue:39` | `tests/integration/b11/81-no-rights-fields.test.mjs:1`；`tests/unit/web/routes-m4.test.js:1`；`tests/e2e/review-workbench-failure.spec.js:1` | 已实现 | 串位修正：旧账面指向 `logs/routes.js`／`error-report.js:3`（现为 924／PF-096）。 |
| 928 | PF-100 | 旧缓存或任务向新版 DB 迁移已撤销；旧数据一律不继承 | 缺席，由冷启动迁移守卫承担：`src/server/migration/preflight.js:1` | `tests/integration/migration/517-offline-startup-presence.test.js:1`；`tests/integration/backup/769-backup-dir-config.test.js:1` | 已实现 | 串位修正：旧账面指向 `notifications/cards.js` 等（现为 925／PF-097）。 |
| 929 | PF-101 | 新版管理数据自动备份，不等于迁移旧数据库 | `src/server/wiring/backup-domain.js:10-28`；`src/server/backup/daily.js:1` | `tests/integration/backup/768-daily-at-most-once.test.js:1`；`tests/integration/backup/781-daily-manual-same-coverage.test.js:1` | 已实现 | 串位修正：旧账面指向 `notifications/snooze.js` 等（现为 926／PF-098）。 |
| 930 | PF-102 | 新版内自身备份恢复与预览，仅适用于新版自有数据，旧导入撤销 | `src/server/backup/restore.js:1`；`src/server/backup/routes.js:1` | `tests/integration/backup/773-corrupt-recovery-mode.test.js:76`；`tests/integration/backup/781-daily-manual-same-coverage.test.js:12,31-35` | 已实现 | 串位修正：旧账面指向 `error-report.js:3` 等（现为 927／PF-099）。 |

证据说明：上表「可运行证据」中的 `文件:行` 均为当前工作树可定位的用例文件与断言行；`:1` 表示用例文件存在且用例名以对应 seq 开头时取文件首行锚点，二审 r2 的门禁表已实跑全量 `node --test`，本轮另复跑了与 F-01／F-03 直接相关的 6 条用例。建议状态只供主控回填，不修改账目载体。

## §B 证据修正表

| seq | 旧 ev | 新 ev（实测存在） | 判定 |
|---|---|---|---|
| 888 | `tests/unit/b12/888-preview-detail-rotates.test.mjs` | `tests/integration/b12/888-preview-detail-rotates.test.mjs:8,30-40`（用例名 `888 详情页旋转按钮令可见图像顺时针 +90°（两次累计到 180°）`） | 修正；单跑 `1 pass / 0 fail` |
| 913 | `tests/unit/b12/913-cross-image-navigation-preserves-position.test.mjs` | `tests/integration/b12/913-cross-image-navigation-preserves-position.test.mjs:8,26-27,40-55`（用例名 `913 预览跨图切换后关闭，仍回到瀑布流原滚动位置`） | 修正；单跑 `1 pass / 0 fail` |
| 839 | `tests/unit/platform/sessions.test.js:1；tests/integration/platform/504-account-login-state.test.mjs:1` | `tests/integration/b12/839-legacy-p-auth-entry.test.mjs:19,25-40`（用例名 `839 P 旧浏览器认证走统一入口成功后账号状态转 valid 且凭据为密文`） | 修正；本轮加固已实跑通过 |
| 862 | `tests/unit/crawl/scheduler.test.js:1；tests/integration/crawl/ui-prefs-restart.test.js:1` | `tests/integration/b12/862-no-daily-global-round.test.mjs:26,61-73`（用例名 `862 启动只登记一次增量轮，不注册每日全局新一轮定时器`） | 修正；本轮加固已实跑通过 |
| 878 | `tests/unit/platform/failure.test.js:1；tests/unit/account-health/faults.test.js:1` | `tests/unit/b12/878-login-fault-vs-network.test.mjs:122-157,185-208`（用例名 `878 真实登录失效／上游 403／连接不可达三类响应标签互异，且都不立主待办`；`878 真实可信主页 404 才立账号主待办；登录/403/连接三路不混入同一故障`） | 修正；单跑 `2 pass / 0 fail` |
| 849 | `tests/unit/attribution/review.test.js:8；tests/unit/notifications/reminder-type-negative.test.js:1` | `tests/integration/attribution/decisions-correct.test.js:79-96`（用例名 `488 无正确 PID 仅解除；不自动推断新 PID`）；实现 `src/server/attribution/confirm.js:132-137` | 覆盖成立；单跑 4/4 pass，`.loc` 中虚构 `reminder-type-negative.js` 应移除 |

## §C 归属结论

- **833（PF-005，人工修正来源账号 P UID 与 D 标签）**：建议记 `未实现`；归属 `@B12` 欠账清单，欠账点＝确认证据闸（`src/server/attribution/confirm.js:77-93,159-173` 在 `initialEvidence=[]` 时仍写 `resolved` 与绑定）。将来验收条件＝同一真库＋真审核 HTTP 路径下，P UID／D 标签确认缺明确证据时保持 `open` 且不写归属，携证据后才写入；用例仍以 `tests/unit/b12/833-manual-correction-approval-evidence.test.mjs` 为入口并补前置负例。不得用当前「携证据」用例冒充已实现。
- **945（PF-117，人工停用来源 UID 显示归档及复查入口）**：建议记 `未实现`；归属 `@B12` 欠账清单，欠账点＝生产定时复查调用缺失（`checkArchivedAccounts` 只在 `src/server/account-health/probe-runner.js:100,125` 定义／返回，`tests/integration/account-health/runner-core.test.js:163` 由测试直接调用，组合根未接线；恢复按钮直接改 `active`）。将来验收条件＝真进程触发归档账号复查，恢复经复查决策写回，并在 `GET /api/notifications/pending-archives` 与同一 SQLite 读到状态流转；不得用人工停用／永久注销待归档用例冒充已实现。

## §D 832 判定

**结论：记 `未实现`，不记 `待依赖`。** PF-004 的义务已在真库中由 `renameArtistFolder` 实现，但该能力没有生产调用方；生产自动更名链（名称优先级改变）只重算 `artist.current_name`，不调用 `renamer.renameArtistFolder`，也不搬目录／改 `artist_folder.rel_path`。这不是「等某个外部批次提供数据／接口」，而是本行自己的生产接线缺失，故不用 `@Bxx` 依赖；`gap` 建议写「自动更名缺生产调用：`renameArtistFolder` 无生产调用方，改名称优先级后磁盘目录与 `artist_folder.rel_path` 均不变」，`depends` 建议留空，归属本批欠账清单。

实测路径与关键字段：

- 复核 `tests/integration/settings/_app-process.mjs:20-59` 的 `startApp`：真 `src/server/main.js` 子进程、临时 `R275_DATA_DIR`、真实回环 HTTP 与 `r275.db`。
- 播种画师名 `AuditBefore`、单张原图后跑 `POST /api/library/rescan`，再经 `PUT /api/settings/source-priorities` 将新来源移到 name 首位，使 `src/server/http/routes.js:85-89` 的 `onNameOrder → applyNameOrder` 改现用名。
- 输出：`PROBE={"http":200,"saveHttp":200,"old":"AuditBefore","currentName":"AuditBefore","folder":"AuditBefore","oldFilePresent":true,"newDirectoryPresent":false}`。本次探针中 `currentName` 未变，是因新来源名由探针直写 `artist_name` 而未被 `repo.currentSourceNames` 读取，随后 `applyNameOrder` 不写；二审使用真平台名称源得到 `currentName=AuditAfter`。两者共同证明的是同一件事：即使现用名改变，生产路径也没有调用 `renameArtistFolder`，磁盘目录与 `artist_folder.rel_path` 不会随之更新。
- `rg -n '\brenameArtistFolder\b' src` 只有 `src/server/library/renamer.js:36` 注释、`:124` 定义、`:311` 公开返回，无生产调用；`tests/unit/b12/832-auto-rename-keeps-original-directory.test.mjs:46-58` 是直接调用 `services.renamer.renameArtistFolder` 的白盒守卫，不能证明生产自动更名。

**最小改动点（需另立施工单，本单不动）**：在 `src/server/http/routes.js:85-89` 的名称序回调里，对 `applyNameOrder` 实际改名的画师，经 `library.renamer.renameArtistFolder({ artistId, standardName, oldNames })` 触发目录与登记路径同步；`oldNames` 只从身份域既有别名读取，不新增第二套名称事实。该改动属于产品源码接线，须另立施工单走用例红→实现绿，不在本单范围。

## 同类自查表

| seq | 现行用例实测量 | 该 seq 应测义务 | 差异 |
|---|---|---|---|
| 918 | `tests/unit/b12/918-no-auto-stream-switch.test.mjs:26-40` 枚举真实瀑布流路由，断言无 hot／favorite／tag-stream／auto-switch 入口；实际对应 PF-087／915「自动切换到热门／收藏／按标签作品流」 | PF-090：画师列表按键批量勾选和快速定位（`Ctrl+A` 当前列表选择、`Shift` 多选、快速定位；不得新增复杂全选机制） | 用例测的是相邻 seq 915 的禁令，不是 918 的画师列表按键能力。918 应测：真画师列表里 `Ctrl+A` 只选当前列表、`Shift` 连续多选、快速定位跳到目标且保留已选；现有实现位置 `src/web/artist-panel/PanelList.vue:122,131`、`src/web/artist-panel/FastScroll.vue:2`、`src/web/artist-panel/ArtistPanel.vue:350`，现有 e2e `tests/e2e/artist-panel/selection.spec.js:62,97`、`tests/e2e/artist-panel/fast-scroll.spec.js:1` 已覆盖该行为，但它们不在 B12 18 守卫清单。需另立施工单为 918 增配 seq 前缀用例（本单按派单不新增）。 |
| 920 | `tests/unit/b12/920-source-platform-filter.test.mjs:10-19` 查真实路由无 source/platform picker，检查 `ViewFilterControl.vue` 与 `store.js` 只切严格／宽松和已选来源；实际对应 PF-089／917「已展示图片来源平台筛选」 | PF-092：用户图片右键等操作后的提示位置（UI-01—UI-08，NO_GRILL 未决） | 用例测的是相邻 seq 917 的来源筛选，不是 920 的提示位置；账面 `未实现` 已正确。920 应测：右键等既有操作后提示出现在原件同类位置、不引入新设计语言；NO_GRILL 未决，不得自行宣布可测口径。现行实现是否具备：仅 `src/web/shell/theme.js`／`tokens.json` 与既有右键菜单样式，无本行已锁定行为；需等用户裁决后另立施工单决定是否新增用例，本单不新增。 |

## 写盘与纪律

- 本轮未改 `src/`，未改 `artifacts/B12/fill.json` 与 `rule-table.md`，未提交；临时探针 `tests/integration/b12/_b12-m1-832-probe.test.mjs` 仅用于 D 取证，已删除。
- 本轮未对产品代码新增用例文件；§A 43 行、§B 6 行、§C 2 行、§D 1 项均由账目与原件核对产出，供主控回填。

## 最高要求 2—5 逐条表态

- **2 模块化**：本轮未写产品代码，未新增 `extends`、未登记或新增模块级可变状态、未深引用内部字段；§D 最小改动点明确走既有 `onNameOrder` 注入回调与 `renamer` 公开接口，不新增旁路。
- **3 禁止补丁套补丁**：未加覆写、兼容层或后置迁移；832 判定为生产接线缺失并建议另立施工单，不用白盒用例伪造已实现。
- **4 禁止给不存在的东西加判定、校验**：未为 `reminder-type-negative.js` 等不存在文件补用例；849 复用真实审核链现有用例，918／920 只报差异，不新增无义务用例。
- **5 必须留下良好的修改空间**：43 行账实一一对应；缺失项以欠账与待施工单点表示，不在多处重复写入；主控回填只需按 §A／§B 修改两份既有账目载体。

A=43/43 B=6 C=2 D=1
