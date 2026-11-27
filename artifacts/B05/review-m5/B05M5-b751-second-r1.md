# B05 M5 b751 二审 r1（全量）

## §0 审核对象与候选指纹

范围为 seq 751—761、1068。按 2026-11-23 本轮裁定，功能完整与模块化（四子条及 20 KB）计入阻断。最高要求 3—5 及记录层微瑕记入挂账。审读代码、原件、用例及既有运行记录。

- 复算 `node D:/tmp/b05-fp.cjs` 得 `FILE=666 BYTES=45156 SHA=1ad17b5f211b5c5518ab270a5cdba215267d7ed4e7885b439fe59c1676ab0944`。一审报告 10,225 B，SHA-256 `6f79d1961f6856e16c05b51be48aa6e69029563f5283c8439ed44cf99194b2f9`，尾行结果为一审 PASS/0。
- 按 `D:/tmp/b751fr1.md:29` 起的 9 件清单逐件复算，施工报告、盘点与 7 件用例的字节数和 SHA-256 前 16 位全部一致。

## §1 原件义务、用例与实现

原件为 `_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F10.json` 与同目录 `DOMAIN_LOCKED.json`。1068 的分段编号按 RUN-02 原句顺序。

| seq / 原件 | 义务与断言核对 | 实现与判定 |
|---|---|---|
| 751 / GM-013 | 新绑定平台历史作品按手动标记判断已看。`tests/unit/dpy/751-new-platform-no-auto-mark.test.js:7` 验无标记时保留，`:24` 验已有标记时隐藏早期作品。 | `src/server/waterfall/filter.js:55` 按画师和当前平台读 marker，`:58` 缺标记时保留，`:62` 调 `seenStateOf`。规则的读取及无自动写入段成立。 |
| 752 / GM-040 | 图上右键明确设置，勾选画师分别计算，滚动不改标记。`752-scroll-never-marks` 枚举路由及 SQL 写点，`753-mark-targets` 提供按画师、平台分目标的旁证。 | `src/web/waterfall/CardContextMenu.vue:18` → `DpyAction.vue:32` → `src/server/dpy/routes.js:13`。正式入口已接，真实逐账号事实待 `@B06`，当前确认会回 503，完整设置流程尚未交付。 |
| 753 / GM-045 | 多画师独立结算，保留成功，失败可重试。`tests/unit/dpy/753-multi-artist-retry.test.js:9` 验多目标成败混合以及重试仅处理失败目标。 | `src/server/dpy/computation.js:82` 提取失败目标，`:105` 逐目标结算。注入用例覆盖账号按结果返回失败的场景。无可用边界时存在全链中断，见 F2。正式逐账号事实待 `@B06`。 |
| 754 / GM-046 | 更新前确认，无额外撤销机制。`tests/integration/dpy/754-confirm-single-gate.test.js:26` 验未确认拒绝且零写，`tests/unit/dpy/754-no-undo-surface.test.js:7` 枚举 DPY 路由和编排导出。 | `src/server/dpy/routes.js:15` 在进入标记编排前检查确认。确认与无撤销两段成立，成功写入的依赖沿 752 追踪。 |
| 755 / GM-092 | 此前失败、后来抓到的作品在重启或手动刷新后按补扫规则进入候选，旧 DPY 边界不能漏掉它。`tests/integration/waterfall/756-recovery-filter.test.js:29` 预置补扫发布事实后经 HTTP 读回该作品。`tests/unit/crawl/755-rescan-origin.test.js:5` 验补扫归属未定会阻断相似轮完成。 | `src/server/waterfall/repository.js:184` 取补回资格，`src/server/waterfall/filter.js:63` 保留合格补回作品。`src/server/waterfall/routes.js:54` 重建视图时读取后续已发布事实。补扫由 `src/server/crawl/routes.js:28` 单独提交。施工表可补列跨域证据。 |
| 756 / GM-093 | 合格补回可突破下载和历史边界，硬准入仍生效。`756-recovery-filter.test.js:29` 的 HTTP 结果只含 `wRecovery`、`wNew`。 | `src/server/waterfall/filter.js:47`、`:55` 消费补回资格。`src/server/waterfall/repository.js:24` 的卡片来源限定为抓取域发布集合。行为证据成立，跨域返回面另见 §2。 |
| 757 / GM-121 | 人工更新不即时强制过滤在看的卡片。`tests/unit/dpy/757-no-refresh.test.js:8` 验标记期间视图调用为 0。 | `src/web/waterfall/DpyAction.vue:32` 只更新弹层结果，`src/server/dpy/routes.js:18` 只调标记编排。无刷新副作用成立。 |
| 758 / GM-122 | 重启续跑未完成计算。`tests/unit/dpy/758-resume-arbitration.test.js:31` 验新目标续算、旧目标仲裁，`:61` 验成功账号不用重跑，`:98` 搜索启动调用。 | 启动确有 `dpyFoundation.computation.resume()`，但 `src/server/dpy/computation.js:112` 在当前空供货配置下立即返回。注入恢复行为有运行证据，正式恢复待 `@B06`。 |
| 759 / GM-123 | 允许新决定，旧计算不能覆盖新决定。`tests/integration/dpy/mark.test.js:46` 预置未完成的旧决定，`tests/unit/dpy/759-retry-newer-wins.test.js:10` 验 C1 失败后 C2 已写点时，重试 C1 不能回写。 | `src/server/dpy/repository.js:19` 分配新序或继承原序，`:90` 在写入事务内再仲裁。仲裁段有运行证据，正式计算共用 F1 的注入依赖。 |
| 760 / GM-184 | 同一画师同平台多账号共用标记。`tests/unit/dpy/760-shared-marker.test.js:32` 比一账号和三账号的 `pagesOf` 次数，并查三账号只有一条 P 平台 marker，边界作品为 1。 | `src/server/dpy/computation.js:63` 至 `:70` 按画师对平台去重，`src/server/db/migrations/018_dpy.sql:10` 以 `(artist_id, platform)` 为主键。共享结构与注入下行为成立。 |
| 761 / GM-185 | 同平台全部绑定账号成功才完成。`tests/unit/dpy/761-all-accounts-complete.test.js:31` 验三账号全成功完成并写一行，`:38` 验 `u2` 失败则 `partial`、报告该账号且零 marker。 | `src/server/dpy/computation.js:7` 取绑定名单，`:21` 至 `:44` 逐账号取成功事实，`:46` 汇总，`src/server/dpy/marker.js:23` 要求非空且每个 `ok === true`。判定逻辑有运行证据，正式供货待 `@B06`。 |
| 1068 / RUN-02 ① | 仅相关整轮真正结束后统一全流重排且不保位。`688-completion-rescroll.spec.js:34` 验完成两态回顶，`:92` 验从第二页完成后回第一页、请求无旧锚。 | `src/server/similarity/runner.js:118` 至 `:142` 结算后才送完成事实，`src/web/waterfall/WaterfallPage.vue:308` 执行无锚刷新。浏览器断言按 G4 记过闸未证，正式封面供货见 F3。 |
| 1068 / RUN-02 ② | 确实重排与完成合为一条，否则只发完成提示。`tests/unit/waterfall/1068-merge-notify.test.js:22`、`:31` 为注入的真假重排分别验一次 `notify`。 | `src/web/waterfall/similarity-session.js:203` 交付单条通知载荷。正式通知没有接收方，见 F3。上游真重排判定另见 F4。 |
| 1068 / RUN-02 ③ | 普通后台更新仍保观看位置。`1068-keep-position.spec.js:27` 先写入会挤走锚点的内容，再经名单保存触发刷新，验原作品跨页仍可见。 | `src/web/waterfall/WaterfallPage.vue:324` 调普通刷新，`src/web/waterfall/refresh-channel.js:24`、`:32` 默认携带视口锚。用例检验刷新保位，按 G4 记过闸未证。 |
| 1068 / RUN-02 ④ | 部分成功先发布不得宣称检索整轮完成。`tests/unit/similarity/1068-partial-not-complete.test.js:38` 至 `:46` 验未结算仍为 `running`、无完成事件，结算后为 `completed` 且仅一事件。 | `src/server/similarity/runner.js:117` 可先物化，`:121` 至 `:142` 再按结算与待配对门槛发完成事件。注入下的门槛断言成立，正式事件源待 `@B06`。 |

## §2 模块化

- **依赖接口**。760/761 通过 `identityRepo.listSelection/listAccounts` 消费名单，通过 `accountBoundaryOf` 消费逐账号结果。`src/server/identity/repository.js:157`、`:235` 是实际名单读面，`src/server/wiring/dpy.js:8` 负责装配。用例注入这三处函数。1068 的生产链由 `runner.js:142` 发布 `kind/artistId/roundId/reordered`，`src/web/shell/stream-wiring.js:14` 分发，`similarity-session.js:298` 以 `artistId/roundId` 查询完成事实，`:203` 取核证后的 `reordered/completedSeq`。两条测试分别经公开事件发布面和会话入口断言。`completedSeq` 来自 HTTP 读面。752 的源码字符串检查是测试耦合，见 G5。756 既有 `gates.releaseSet` 返回存储形状，由 `waterfall/repository.js:36` 单点投影。该共享接缝已有 `B05M5-build-second-r5.md:13` 处置，本轮交付未改动该接缝。`recoveryOf` 新段的抓取轮事实走 `roundFacts` 及公开查询。
- **单一职责**。按导出面与调用方检查共灭。移除 DPY 标记，`dpy/marker.js` 的边界、已看、决定序、全账号判定失去用途，其调用集中在 DPY 编排、持久层和视图边界谓词。`dpy/computation.js` 的 `mark/resume` 同失，调用只在 DPY 端点与启动链。`dpy/repository.js` 的计算、账号、仲裁及 marker 读写同失，消费者是同一计算编排与视图读面。`dpy/routes.js` 的确认入口随 DPY 操作消失。移除瀑布流候选筛选，`filter.js` 的名单、下载、历史边界筛选及内部共用判定同失，生产调用汇在 `src/server/waterfall/order.js:28` 至 `:30`。移除相似轮推进，`runner` 的启动、恢复、推进同失，消费方是 `drive.js` 与装配中的页对完成回调。移除相似完成事实的浏览器会话消费，`similarity-session` 的启动、停用、事件入口、补取、应用订阅同失，消费方是前端组合根、SSE 分发和瀑布流视图订阅。7 件增补测试各随其单项行为消失。
- **组合优先**。交付的 7 件用例及上述 DPY、过滤、相似轮与会话模块无 `extends`。编排、存储、事件分发用构造参数及回调组合。
- **状态纪律**。7 件测试的计数、事件数组、数据库及会话实例均在测试或辅助函数内。`runner.js:24` 的 `inFlight` 与 `similarity-session.js:32` 起的队列、订阅集合是各自工厂实例状态，读写发生在实例闭包内，组合根只调用导出方法。归属快照的 `stateHolders` 为空，生产源码也未搜到 `@state-holder` 字样，文字表述处置见 G2。
- **20 KB**。按钩子后缀实扫 `src,tests` 得 `CODE_COUNT=0`，新增用例最大 2,353 B。
## §3 红态与恢复

逐点核对 `D:/tmp/b751-mutants.cjs:4` 起的变异与对应用例。`D:/tmp/b05build751b.err:3508` 至 `:3514` 和 `artifacts/B05/m5/build/b751-red-mutants.txt:1` 至 `:7` 均记 7 次 `exit=1`，每次 1 fail。

| 红态 | 命中的断言 | 既有日志 |
|---|---|---|
| 751 | `filter.js:58` 无 marker 改为剔除，命中 `751-new-platform-no-auto-mark.test.js:19` 的保留列表；有 marker 的对照仍可通过。 | 1 pass / 1 fail |
| 760 | `computation.js:47` 按每个账号重算边界，命中 `760-shared-marker.test.js:35` 的单双组调用次数比较。 | 0 pass / 1 fail |
| 761 | `computation.js:46` 从全部成功改成任一成功，命中 `761-all-accounts-complete.test.js:38` 的缺 `u2` 反例。 | 1 pass / 1 fail |
| 1068a | `similarity-session.js:203` 真重排时多调一次通知，命中 `1068-merge-notify.test.js:25` 的条数断言。 | 1 pass / 1 fail |
| 1068b | `runner.js:121` 删除相关轮结算门槛，命中 `1068-partial-not-complete.test.js:40` 的禁止提前完成通知断言。 | 0 pass / 1 fail |

脚本在 `finally` 恢复原字节并事后比较完整 SHA-256。日志的 `filter.js F59B1C81686BCBF5`、`routes.js 7BE39F5453106A3A`、`computation.js F82BC90375F61866`、`similarity-session.js E9D72EA126826A34`、`runner.js 5F6A1A88BF725D98` 均为 `SAME`，五件当前 SHA-256 前缀逐件实算吻合。零 `DRIFT`。`b751-red-new-tests.txt` 记绿态 10 pass / 0 fail。752 变异的范围见 G5。

## §4 一审 G1—G4 处置

| 项 | 终判 | 位置与处置 |
|---|---|---|
| G1 | 接受挂账 | `report-b751.md` §2.4 的 754 改引 `src/server/dpy/routes.js:15`。759 改引 `src/server/dpy/repository.js:19`。两处实际行为有独立断言。 |
| G2 | 接受挂账 | `report-b751.md` §2.5 所称代码内登记为文字误写。`r9-reconstructed.md:701` 登记的是工厂会话实例。按实际所有权更正文字即可。 |
| G3 | 接受挂账 | `tests/e2e/waterfall/dpy.spec.js:24` 至 `:31` 验右键打开确认框，取消时零 POST。补记该旁证本轮未跑及验证范围。用户确认后的真实写入沿 F1 追踪。 |
| G4 | 接受挂账 | RUN-02 ①③ 的浏览器执行记过闸未证。两 spec 的用例可定位，终局第二段前实跑，记录候选及实测结果。`1068-keep-position.spec.js:81` 采用名单保存回执触发普通刷新，终局还应核实普通后台更新的实际触发入口。此处仅处置执行证据，F3/F4 来自正式接线及排序代码核对。 |

## §5 出口复核

- 主控 14:23 实跑记录 `HANDOFF.md:6`、一审 §5／§7 与 `artifacts/B05/m5/build/b751-full-suite.txt` 尾段吻合。共 1450，1449 pass，0 fail，1 skip。
- 四校验器的 PASS 与主控记录一致。施工日志 `D:/tmp/b05build751b.err:3804` 起列明 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1214`。
- 体积复算 `CODE_COUNT=0`。全后缀扫描的两件超长文件为 `pinyin-table.json` 和 `tag-cn.json`，均为数据表。`D:/tmp/b751-contract/contract.json` 实读 127,357 B，对应 `SNAPSHOT modules=265 seq=34/12 missing=0 state=0`。
- 本轮使用上述既有测试和校验日志，复算候选哈希与文件体积。构建、测试、校验器和提交均未运行。

## §6 其余挂账与结论

### 阻断项

1. **F1 · DPY 的生产依赖被计作已完成（752、753、758、759、760、761）**。`src/server/main.js` 的 `createDpyFoundation` 明确配置 `accountBoundaryOf: null`。`src/server/dpy/computation.js:79` 在计算前抛 503，`:112` 在启动恢复时立即返回。`tests/integration/dpy/752-route-provider-unavailable.test.js:13` 的通过记录正好证实同装配下 503、零落账。生产路径尚无法产生逐账号历史判定及后续标记。`ledger/SCHEDULE.md:267` 已指明 `DPY-ACCOUNT-PROVIDER-01 @B06`。`report-b751.md` §2.4 把受影响各行统一写成已实现，遗漏依赖段。按 seq 登记本批已交付证据和仍需 `@B06` 的段，即可消除此项的收口误判。
2. **F2 · 一个无边界目标可中断整个 DPY 请求（753、758）**。`src/server/dpy/marker.js:7` 至 `:11` 允许找不到早于或等于锚点的页时返回空，`751-marker-boundary.test.js:5` 已证实这是有效场景。正式 `pagesOf` 只查指定画师及平台的已发布页（`src/server/waterfall/repository.js:156`）。当目标 A 的账号事实均返回 `ok: true`、但 A 无合格已发布页时，`computation.js:46` 至 `:53` 将 `completed` 和 `boundaryWorkId: null` 一起送给 `repository.js:95` 至 `:99`，违反 `018_dpy.sql:8` 的 `NOT NULL`。事务错误会从 `mark` 的 `:105` 至 `:106` 循环或 `resume` 的 `:120` 外逸，使随后本可成功的目标 B 跑不到。`753-multi-artist-retry.test.js:24` 对每个目标都提供一页，未触及此分支。修正目标级结算隔离，并回归覆盖“前一目标无边界、后一目标可成功”的首次执行与恢复。
3. **F3 · RUN-02 的正式事件及提示未交付（1068）**。`src/server/main.js` 的 `createSimilarityDomain` 配置 `coverProvider: null`，`src/server/wiring/similarity.js:30` 至 `:31` 不构造 runner，`src/server/similarity/drive.js:9`、`:16`、`:21` 早退。即使完成事件到达，`src/web/main.js:51` 至 `:59` 也未注入 `notify`，`similarity-session.js:203` 仅有可选调用。1068 的用例注入 `publish`、`notify` 或直接向前端送完成事实，证实的是接缝行为。按 `r9-reconstructed.md:21`、`:40` 和现有组合根登记 1068 的正式事件源待 `@B06`、呈现待 `@B08`。施工表的整行已实现待更正。
4. **F4 · 实际跨画师重排可能报成仅完成（1068 ②）**。`src/server/similarity/runner.js:84` 至 `:88` 在前后两次比较中只放入轮所属画师。`src/server/waterfall/view.js:18` 起按全部勾选画师构造可见序列。取两个都已勾选的画师 A、B，三个作品 ID 分别为 1、2、3，并按递增时间排序为 A1、B1、A2。A 轮完成后，A1 与合格新页 A2 成簇，规范化页对使簇内次序为 A1、A2（`src/server/similarity/pairing.js:27`、`cluster.js:40`）。簇按 A2 的时间成块放置，`cluster.js:69`、`:95` 给出的全流结果为 B1、A1、A2。单独投影 A 的结果在前后都是 A1、A2，`runner` 因此记 `reordered=false`，与 RUN-02 和 `GM_F06.json` 中 GM-320 要求按实际全流重排报提示不符。`1068-merge-notify.test.js` 预置真假值，`689-reorder-scope.test.js:167` 起验证所属画师内已有换序或无簇，均不抓这个错值。补同一完整排序投影的前后比较及双画师回归，同时保留完成事实在暂时取消勾选后可补取的断言。

F1、F3 针对交付证据和状态，已有归属的供货照原批次承接。F2、F4 在注入契约已满足时仍可沿代码推出，属本轮功能阻断。

### 其余挂账

| 项 | 位置与事实 | 建议 |
|---|---|---|
| G5 | `tests/unit/dpy/752-scroll-never-marks.test.js:12` 至 `:15` 只读两份源码。752 红态只把 SQL 字样放入注释，证明文本守卫生效，未模拟滚动写库。 | 报告将该红态表述为源码守卫。正式依赖到位后，用滚动前后 marker 持久状态作行为断言。 |
| G6 | `src/server/dpy/computation.js:47` 和 `:96` 各算一次同一目标边界。760 的断言只要求账号数量不改变调用次数，与 GM-184 的共享存储边界相符。 | 后续以单个目标的同一边界事实贯穿预备与结算。 |
| G7 | `src/server/dpy/repository.js:5` 的 `targetKey` 仅导入未调用，`src/server/dpy/marker.js:3` 的相应公开面仅见用例使用。 | 核对用例对实际调用链的价值，删除无生产用途的导入和公开面。 |
| G8 | `report-b751.md` §1 和 §2.4 将普通保位列为 ②。依 RUN-02 原句顺序，该项为 ③。`755` 现有表未引用承载跨边界反例的 756 HTTP 集成用例。 | 回填时统一 RUN-02 编号，并为 755 补 `756-recovery-filter.test.js:29`、`:95`。 |

逐条核对 12 个 seq。候选指纹和出口记录相符，模块化四子条及体积检查无本轮新增阻断。功能证据有四项阻断，G1—G8 均挂账。

B751_SECOND_REVIEW: FAIL/4
