# B05 M5 b751 二审 r4（全量终局）

## §0 审核对象与候选

上轮全量二审仅 F4 验收证据一项阻断，本轮按例外条款在 fix3 后直接走全量。沿用 2026-11-23 放宽判据，阻断面为功能完整、模块化四子条与 20 KB。当前源树实算 `FILE=671 BYTES=45585 SHA=659db9ad01e56d0952ce01eb4355d43fbeae3492cdbd3a5bedf9ebd6b81b2389`，与派单一致。

`report-b751-fix3.md` 实算 1827 B、SHA-256 前 16 位 `86131365f4cc16bf`，尾行为 fix3 DONE 1／PARTIAL 0。一审全量 r3 派单 `D:/tmp/b751fr3.md` 的 21 件交付物逐件比对，19 件逐字节指纹不变，另外两件是本轮夹具。`wiring/similarity.js` 3778 B、`eac6d35c0257a11a`，runner 与 CSV 指纹见下文。

## §1 F4 第二类误报反证

在内存把两处 `400` 分别还原为 `60`，旧单元夹具回到 5080 B、`594b175a0898416f`，旧集成夹具回到 5103 B、`8a054bbfc3050c9c`。用两份还原字节重建完整 `src,tests` 清单，得到 r3 的 `FILE=671 BYTES=45585 SHA=48fc854e3a4e72720df941a4bfd84d5c2c1a9acd7594d17cd78c9d5477b7fb1e`。因此 r3 到 r4 的源树差异只有 `tests/unit/similarity/1068-scope-cluster-projection.test.js:96`、`tests/integration/similarity/1068-domain-scope-projection.test.js:37` 的时间戳。现行文件分别为 5081 B、`9adc691af5ad241a` 和 5104 B、`e16e83e90bbc2c06`。生产代码与夹具其余字节一致。

依 `src/server/waterfall/order.js:42` 至 `:45` 和 `src/server/similarity/cluster.js:69`、`:91` 至 `:124` 独立推导。自然时序为 `B1@50, A1@100, A3@300, B2@400`。B 簇两成员 `qualifiedNew: 0`，无定位时间，保留时整个块在首成员 B1 的位置展开。A 最终簇以 A3 的时间 300 定位，两个画师的簇在各自位置只展开一次。

| 投影 | 顺序 | 判定 |
|---|---|---|
| 完成前 | `[B1,B2,A1,A3]` | B 簇已生效，A 仍为两条自然排序的卡片。 |
| 正常完成后 | `[B1,B2,A1,A3]` | `runner.js:92` 为 B 保留当前生效簇，`reordered=false`。 |
| 仅在完成后丢 B 簇 | `[B1,A1,A3,B2]` | B2 成为时间 400 的独立项，A 块先于 B2 插入，`reordered=true`。 |

`b751-fix3-red.txt` 实录 `exit=1`，3 条中 1 通过、2 失败。失败点是单元 `:115` 的完成事件和集成 `:96` 的持久布尔值，两处均为 `actual: true, expected: false`。没有他画师生效簇的对照保留通过。`b751-fix3-green.txt` 恢复后同命令 3/3，另有 13/13 定向回归。在内存只替换 `runner.js:92` 的他画师分支为 `[]`，复算 SHA-256 `488f29af26e8791172724e357cb846646a9cd2c254dbedcab0fd6944dc4025ef`，与红态日志吻合。当前 runner 完整 SHA-256 `560136f7a3b5a04c17c3472d5fcfe5ce5c37ef33c461fa565a1fc73b12ca484e` 与开工、恢复两值相同。**F4 关闭。**

## §2 12 条 seq 与 CSV

沿用 r3 逐条对原件与运行证据的结论。重新查阅 `GM_F10.json` 的 GM-184、GM-185 以及 `DOMAIN_LOCKED.json` 的 RUN-02，复读对应代码和断言。`rows-b751-fix1.csv` 实算 2239 B、SHA-256 前 16 位 `fcabd9d49ee755bd`，5 列、12 条数据。终判如下。

| seq / 原件 | 义务落点与用例 | 状态 |
|---|---|---|
| 751 / GM-013 | `src/server/waterfall/filter.js:55` 按平台只读标记；`751-new-platform-no-auto-mark` 验无标记保留及有标记边界生效。 | 已实现 |
| 752 / GM-040 | `src/server/dpy/routes.js:13` 接右键确认请求，`752-scroll-never-marks` 验写面，`752-route-provider-unavailable` 验空供方时 503 且零落账。 | 待依赖 `@B06` |
| 753 / GM-045 | `src/server/dpy/computation.js:18`、`:83` 逐目标执行及选失败重试，`753-multi-artist-retry` 验成功保留，`753-no-boundary-target-isolation` 验后继不被无边界目标阻断。 | 待依赖 `@B06` |
| 754 / GM-046 | `src/server/dpy/routes.js:15` 前置确认，`754-confirm-single-gate` 和 `754-no-undo-surface` 分别验确认拒绝、无撤销端点。 | 已实现 |
| 755 / GM-092 | `src/server/waterfall/repository.js:184` 识别补回，`filter.js:63` 允许跨历史边界，`756-recovery-filter.test.js:95` 验补回后的实际视图。 | 已实现 |
| 756 / GM-093 | `src/server/waterfall/filter.js:47`、`:63` 对合格补回放行，`756-recovery-filter` 验下载和历史边界突破及无硬准入的排除。 | 已实现 |
| 757 / GM-121 | `src/server/dpy/routes.js:18` 只调用计算，`757-no-refresh` 验成功标记时视图不被强制刷新。 | 已实现 |
| 758 / GM-122 | 正式启动链调用 `resume`。`src/server/dpy/computation.js:112` 至 `:121` 仲裁未完成计算，`758-resume-arbitration` 和 `758-resume-no-boundary-isolation` 验新旧目标及后继恢复。 | 待依赖 `@B06` |
| 759 / GM-123 | `src/server/dpy/repository.js:19` 分配决定序并供旧重试继承，`:90` 结算仲裁。`759-retry-newer-wins` 验旧计算不会覆盖新标记。 | 待依赖 `@B06` |
| 760 / GM-184 | 实读 `src/server/dpy/computation.js:64` 至 `:71` 分画师按平台去重，`src/server/db/migrations/018_dpy.sql:10` 强制该组合键。`760-shared-marker.test.js:35` 至 `:38` 比对一与三账号时计算次数、marker 数及边界。 | 待依赖 `@B06` |
| 761 / GM-185 | 实读 `src/server/dpy/computation.js:46` 和 `marker.js:23` 的全账号门槛，以及 `repository.js:97` 的条件写入。`761-all-accounts-complete.test.js:31`、`:38` 分别验证全成功落点与缺 `u2` 时部分结果、零 marker。 | 待依赖 `@B06` |
| 1068 / RUN-02 | `src/server/similarity/runner.js:128` 至 `:149` 整轮结算后发一次完成事件，`similarity-session.js:203` 给唯一提示载荷。F4 真实换序正例 `1068-cross-artist-reorder` 与两类误报反例均成立，`1068-merge-notify`、`1068-partial-not-complete` 验通知语义。普通刷新保位、整轮重排回顶已定位到 `refresh-channel.js:24`、`WaterfallPage.vue:308` 及两 e2e，执行证据沿 G4。 | 待依赖 `@B06`＋`@B08` |

CSV 合计 **5 已实现／6 待 `@B06`／1 待 `@B06`＋`@B08`**，无缺行。DPY 正式装配仍是 `accountBoundaryOf: null`，去向为 `ledger/SCHEDULE.md:267` 的 `DPY-ACCOUNT-PROVIDER-01 @B06`。1068 正式装配 `coverProvider: null` 的封面供货待 B06，`src/web/main.js:51` 至 `:59` 的提示消费待 B08。F1—F3 的原结论沿用。CSV 的 1068 证据索引更新归 G16。

## §3 模块化与出口

- **依赖接口。** 两件夹具的 import、测试入口和调用字节都未变。单元继续用公开 `createSimilarityRunner`、`createWaterfallOrder`，集成继续用 `createSimilarityDomain` 和瀑布流公开视图。名单与逐画师生效簇的生产调用面沿 r3 核定。
- **单一职责。** 移走 RUN-02 的完成重排判定，两件测试的夹具与断言一起失去用途。两处时间戳只服务同一个反例，生产模块输出和全部调用关系不变，沿 r3 共灭核验。
- **组合优先与状态纪律。** 变更仅为用例调用内的数值，未新增继承、共享状态、导出或状态读写路径。
- **出口。** 主控 15:40 的 fix2 实跑为 1456／1455／0／1，fix3 施工日志 `D:/tmp/b751fix3.err:511` 至 `:517` 独立记录 `node --test --test-timeout=60000` 实跑同为 1456 项、1455 通过、0 失败、1 跳过。四校验器记录位于 `:527` 至 `:530`，依次为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1214`。
- **体积。** 本轮按 `.git/hooks/pre-commit` 全部 11 个后缀和 20,000 B 上限重扫 `src,tests`，`CODE_COUNT=0`。二审独立复核哈希、体积及已有运行记录，未执行构建、测试、变异写入或提交。

## §4 挂账终判

| 项 | 终判 | 位置及后续处理 |
|---|---|---|
| G1 | 接受挂账 | `report-b751.md` §2.4，754、759 的旧行号随回填修正，现落点见 §2。 |
| G2 | 接受挂账 | `report-b751.md` §2.5，会话实际持有者是工厂闭包，按 `r9-reconstructed.md:701` 更正措辞。 |
| G3 | 接受挂账 | `tests/e2e/waterfall/dpy.spec.js:24` 至 `:31` 的旁证只到右键打开与取消零 POST，留档补清范围。 |
| G4 | 接受挂账 | RUN-02 ①③ 浏览器运行仍过闸未证。全工程勾选第二段前实跑，保位场景另核普通后台更新入口。 |
| G5 | 接受挂账 | `752-scroll-never-marks.test.js:12` 至 `:15` 属文本守卫，后续真实供货到位再核滚动前后持久事实。 |
| G6 | 接受挂账 | `dpy/computation.js:47`、`:97` 重复算边界，760 的共享目标和唯一 marker 已有证据。 |
| G7 | 接受挂账 | `dpy/repository.js:5` 导入 `targetKey` 无调用，对应公开面按第 4 项清理。 |
| G8 | 接受挂账 | `report-b751.md` §1、§2.4 的 RUN-02 保位编号应为 ③，755 的回填可补 `756-recovery-filter.test.js:95`。 |
| G9 | 接受挂账 | `similarity/runner.js:4` 的旧范围说明应按 `:89` 至 `:94` 同步。 |
| G10 | 接受挂账 | `runner.js:89` 的可选回退按第 4 项复核。唯一生产构造点已给 `visibleArtistIdsOf`。 |
| G11 | 接受挂账 | `689-reorder-scope.test.js:86` 的直构覆盖沿用，生产装配反例已由 1068 集成用例提供。 |
| G12 | 接受挂账 | `report-b751-fix1.md` 第 1 点的事务说明指回 `dpy/repository.js:88`，编排行只加注释。 |
| G13 | 接受挂账 | `DpyConfirmDialog.vue:9` 的无边界结果可区分计算结束与 marker 写入，761 成功门槛保持。 |
| G14 | 接受挂账 | 定向 15/15 依 `D:/tmp/b751fix1b.err:121` 至 `:126` 的五文件口径，681 comparator 与 683 extension 归全量记录。 |
| G15 | 接受挂账 | `753-no-boundary-target-isolation.test.js:24` 返回了未被调用方使用的 `db`。 |
| G16 | 接受挂账 | `rows-b751-fix1.csv` 的 1068 状态正确，回填时补两件现行反例文件与 `runner.js:88`、`:128`、`:149`。 |
| G17 | 接受挂账 | `report-b751-fix2.md` 第 2 点的用例数量改为两单元、一集成。 |
| G18 | 接受挂账 | fix1 有修复前红态，fix2 与 fix3 分别有独立受控变异及恢复记录。保留三轮证据类型的区分。 |
| G19 | 接受挂账 | `report-b751.md` §2.4 的 1068 实现位置随 G16 同步。 |
| G20 | 接受挂账 | `1068-scope-cluster-projection.test.js:39`、`:43` 的无消费参数与返回面按第 4 项挂账。 |

G21 新挂账。`report-b751-fix3.md:2` 把 `pageKey: null` 与簇无定位时间连写。夹具中 B 簇无定位时间的依据是两成员 `qualifiedNew: 0`，由 `src/server/similarity/cluster.js:69` 至 `:74` 判定。报告后续按实际条件表述，反例已按该条件成立。

## §5 结论

F1—F4 全部关闭。12 条 seq 的状态、依赖与运行证据逐条可查。模块化四子条、四校验器、体积及候选一致性通过。G1—G21 挂账，阻断数为零。b751 任务达到本轮全量审核收口条件。

B751_SECOND_REVIEW_R4: PASS/0
