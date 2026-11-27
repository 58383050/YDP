# B05 M5 b751 二审 r2（增量整改复核）

## §0 对象与证据范围

复核 F1—F4。阻断面为功能完整、模块化四子条与 20 KB。最高要求 3—5 和记录层微瑕挂账。使用既有运行记录核对红绿证据。

- 基线为二审 r1（FAIL/4），原候选 `FILE=666 BYTES=45156 SHA=1ad17b5f211b5c5518ab270a5cdba215267d7ed4e7885b439fe59c1676ab0944`。当前 `node D:/tmp/b05-fp.cjs` 实算 `FILE=669 BYTES=45405 SHA=649b5fe8ca559b16ec69555908cedb02b5067dd845d9eb39c80161355f48d934`，与一审 r2 同树。
- 一审 r2 实算 7,682 B，SHA-256 `03688397199e1b7cd43cffa32e0344947cbea9bc302c1c57cca22bd624df9d8e`，尾行为一审 r2 PASS/0。`D:/tmp/b751fr2.md` §1 所列 10 件逐一取字节和 SHA-256 前 16 位，全部一致。

## §1 F1—F4 终判

### F1／F3 · 逐 seq 状态

原件逐条对应 `02_现行规则原件_已修正/GM_F10.json` 与同目录 `DOMAIN_LOCKED.json`。核对对象为 `artifacts/B05/m5/build/rows-b751-fix1.csv`。DPY 供货统一依据 `ledger/SCHEDULE.md:267` 的 `DPY-ACCOUNT-PROVIDER-01 @B06`，正式装配 `src/server/main.js` 的 `createDpyFoundation` 仍传 `accountBoundaryOf: null`。

| seq | 判定 | 原件义务、落点及依据 |
|---|---|---|
| 751 | 已实现 | GM-013。新增平台无 marker 时保留历史作品，已有 marker 时按本平台日期筛选。`src/server/waterfall/filter.js:55` 与 `751-new-platform-no-auto-mark.test.js:7`、`:24` 支持。 |
| 752 | 待依赖 `@B06` | GM-040。右键确认入口走 `src/server/dpy/routes.js:13`，`752-scroll-never-marks` 验只有一个写端点。逐画师计算需要真实账号供货，`752-route-provider-unavailable.test.js:13` 验当前确实为 503 且零落账。 |
| 753 | 待依赖 `@B06` | GM-045。`src/server/dpy/computation.js:18` 逐目标结算，失败集合重试见 `:83`，`753-multi-artist-retry` 验成功保留及失败重试。无边界隔离本轮证据见 F2，逐账号供货仍待 B06。 |
| 754 | 已实现 | GM-046。`src/server/dpy/routes.js:15` 先验确认，`754-confirm-single-gate.test.js:26` 验未确认零写，`754-no-undo-surface` 枚举 DPY 端点与编排导出。两项义务可独立于供货验证。 |
| 755 | 已实现 | GM-092。`src/server/waterfall/filter.js:55`、`:63` 读取历史边界并保留合格补回作品。`755-marker-filter` 证明边界确实生效，`755-rescan-origin` 验补扫归属，`756-recovery-filter.test.js:95` 补证早期补回作品经视图读回。 |
| 756 | 已实现 | GM-093。`src/server/waterfall/filter.js:42`、`:47`、`:63` 使用补回资格分别突破下载、历史边界，仍以已准入发布集合为入口。`756-recovery-filter.test.js:29` 的 HTTP 反例同时检查旧成功作品和 `gate_pending` 不混入。 |
| 757 | 已实现 | GM-121。`757-no-refresh` 注入可成功计算的供货方后断言零视图调用。`src/server/dpy/routes.js:18` 只调用标记编排，`src/web/waterfall/DpyAction.vue:32` 成功后只更新操作结果。CSV 所引 `computation.js:79` 是入口，证据落在该调用链。 |
| 758 | 待依赖 `@B06` | GM-122。启动链调用 `resume()`，`src/server/dpy/computation.js:112` 至 `:121` 仲裁和续跑，`758-resume-arbitration` 验活目标补齐及不重跑已成功账号。新增无边界恢复证据见 F2。正式装配供货为空时会早退。 |
| 759 | 待依赖 `@B06` | GM-123。`src/server/dpy/repository.js:19` 继承重试决定序，`:90` 在写入前仲裁。`759-retry-newer-wins` 验旧重试不能覆盖已有新 marker。正式计算仍需逐账号供货。 |
| 760 | 待依赖 `@B06` | GM-184。`src/server/dpy/computation.js:64` 按画师和平台去重，`018_dpy.sql:10` 强制一套 marker，`760-shared-marker` 验一与三账号的计算次数相等且只落一行。生产写入依赖供货。 |
| 761 | 待依赖 `@B06` | GM-185。`src/server/dpy/computation.js:46` 消费全账号成功判定，`761-all-accounts-complete` 验全部成功与缺一账号两支。真实账号事实待 B06。 |
| 1068 | 待依赖 `@B06`＋`@B08`，F4 未关闭 | RUN-02。`src/server/main.js` 的 `createSimilarityDomain` 仍传 `coverProvider: null`，`src/web/main.js:51` 至 `:59` 明示 B08 提示出口尚未接收。普通刷新保位与整轮回顶的浏览器证据沿用 G4。部分成功无完成事件与单条通知载荷分别有 `1068-partial-not-complete`、`1068-merge-notify` 支持。实际重排真假判定见 F4。 |

CSV 共 12 行，5 行已实现、6 行待 `@B06`、1 行待 `@B06`＋`@B08`。F1 与 F3 的误计及归属遗漏关闭。1068 的待依赖登记成立，B05 自身的重排判定仍须修正。

### F2 · 无边界目标隔离

**关闭 F2。** `src/server/dpy/computation.js:46` 至 `:54` 可将全账号成功和空边界一并交给 `settleTarget`。`src/server/dpy/repository.js:88` 沿用每次结算的事务，`:97` 仅在完成且边界非空时执行 marker 写入，`:104` 仍落该目标终态。修复前会触发 `018_dpy.sql:8` 的 `NOT NULL`，现在无边界目标可以返回，`mark` 的 `:107` 与 `resume` 的 `:121` 能继续下一目标。`computation.js:48` 本轮只有注释，实际修复在仓库写入条件。

`753-no-boundary-target-isolation.test.js:29` 至 `:33` 验两个目标均处理、第一目标无 marker、第二目标边界为 10。`758-resume-no-boundary-isolation.test.js:23` 至 `:31` 先落两个待恢复目标，再校验同样的后继 marker。`b751-fix1-red.txt` 的两条红态都指向 `dpy_marker.boundary_work_id` 约束，并分别经过 `mark`、`resume`。`b751-fix1-green.txt` 两条均绿。`completed` 在该分支表示完成计算，界面结果语义另见 G13。

### F4 · 全流重排与消费端

**F4 未关闭，计 1 条功能阻断。** `src/server/wiring/similarity.js:25`、`:59`、`:61` 把真实勾选读面和瀑布流 `orderKeys` 注入 `runner`。`src/server/similarity/runner.js:87` 至 `:90` 两次使用同一画师范围，这一步补齐了全流比较范围。`:91` 的 `clustersOf: () => finalClusters` 却对范围内每个画师返回本轮簇。`src/server/waterfall/order.js:43` 对画师逐位调用并展开，`src/server/similarity/cluster.js:79`、`:84` 用的是全流页键。它不能按画师筛除重复簇，`:98` 至 `:102` 会保留重复的有时间簇块，`:113` 至 `:115` 或 `:122` 至 `:124` 逐块输出。其他画师原有的已完成簇也被这个回调替换，与 `src/server/waterfall/view.js:21` 至 `:24` 的逐画师读取不同。

**静态反例。** 保持候选用例的 A1、A2 成簇和 A2 合格新页，把 B1 移到 A1 之前。真实的完成前后全流均为 `[B1, A1, A2]`。候选的完成后比较向 `orderKeys` 传入同一个 A 簇两次，得到 `[B1, A1, A2, A1, A2]`，`cluster.js:129` 因长度不同返回 `true`。RUN-02 此时要求仅完成提示。原跨画师用例中 B1 居中，正确顺序和重复卡片的错误顺序都会使 `reordered=true`。`1068-cross-artist-reorder.test.js:73` 至 `:74` 只验事件和持久的布尔值，该测试转绿无法排除上述错误。

整改需保持其他画师的当前生效簇，仅将本轮画师的投影换成最终簇。补足多画师实际前后序列、无换序不得误报、其他画师已有簇仍保留的断言，覆盖 `createSimilarityDomain` 装配与真正 `orderKeys` 的组合路径。既有取消勾选后补取完成事实的语义继续用 689 回归守住。

## §2 I1—I4 与模块化

- **I1 改动完备性，通过。** 从 `D:/tmp/b751fix1.err:1346` 起及 `D:/tmp/b751fix1b.err:102` 起取已落档差异，逐段核对上下文后在内存反向应用。排除三个新增用例后，重建源树索引的字节数和 SHA-256 与 r1 完全一致，正向为本轮指纹。精确差异为四件改动与三件新增，另三件交付物为初次生成的 CSV 与两份尾件。无未申报的源树字节变化。

| 源树差异 | 核实范围 |
|---|---|
| `src/server/dpy/repository.js` | `:95` 至 `:97` 的说明和现有写入条件 |
| `src/server/dpy/computation.js` | `:48` 的一行注释 |
| `src/server/similarity/runner.js` | `:17` 的注入槽及 `:83` 至 `:92` 的比较范围与投影 |
| `src/server/wiring/similarity.js` | `:57` 至 `:61` 的说明与注入 |
| 三件新用例 | `753-no-boundary-target-isolation`、`758-resume-no-boundary-isolation`、`1068-cross-artist-reorder` |

- **I2 红→绿，F2 成立，F4 证据不足。** `b751-fix1-red.txt` 与 `b751-fix1-green.txt` 记 0/3 → 3/3，失败位置与修改相符。F4 绿态布尔值同时容纳重复簇误报，无法证明完整修复。按派单只核对留档，二审没有独立执行 `node --test` 或变异。
- **I3 消费端反证，已有用例通过，F4 的多画师生产消费反证未成立。** `src/server/wiring/dpy.js:9`、`:10` 仍分别构造持久层与计算编排。`752-route-provider-unavailable` 验正式空供方分支，`753` 与 `758` 新用例验实际 SQLite 的非空边界和无边界分支。相似轮的生产消费方是 `src/server/wiring/similarity.js:51`，其装配生产调用方是 `src/server/main.js` 的 `createSimilarityDomain`。`683-runner-null.test.js:17` 验无供货时不推进，`683-extension-settle.test.js:66`、`:88` 验扩展成员与必要对闸，`684-round-complete-once.test.js:50`、`:99` 验有供货生产式装配及唯一完成，名单只含 `[7]`。`689-reorder-scope.test.js:86` 直接构造 runner 且未注入新名单读面，既有补取与无换序断言走单画师回退，仍有通过记录。`689-reordered-strict.test.js:75`、`:89` 覆盖严格模式的真假结果，未反证新的多画师簇供货。上述 `683/684/689` 既有断言保留，F4 场景的实际前后序列不等价，依 §1 判。
- **I4 增量资格，不成立。** 同任务、同判据、候选与一审一致。`ledger/README.md:130` 仍规定新增文件或改公开接口即须全量。本轮新增三件用例，并给导出的 `createSimilarityRunner` 加 `visibleArtistIdsOf` 参数。按派单完成本次增量问题复核，结果不能充当全量，资格问题单列，不另计产品缺陷数。

模块化四子条在新增和改动面验过。DPY 使用仓库 `settleTarget` 与注入的历史读面，相似轮使用 `listSelection`、`orderKeys` 和既有公开读面。F4 是回调对公开排序输入的供货错误。按共灭检查，移除 DPY 标记则仓库的结算、读标记及编排的 `mark/resume` 同失，消费方为 DPY 装配、端点、启动及瀑布流 marker 读面。移除相似轮推进则 `runner` 的开轮、推进、恢复同失，由 `wiring/similarity.js` 装配后供 `drive` 和页对完成回调使用。移除相似域装配则 `createSimilarityDomain` 的 `read/drive` 同失，生产组合根经它统一接给 HTTP、瀑布流与结算驱动。新测试各单独针对首次隔离、恢复隔离或重排判定。改动面无 `extends`，无新增全局或模块级可变状态，名单与排序通过函数注入，测试计数和存储都在调用内。20 KB 复算见 §4。

## §3 G1—G14 处置及其余挂账

| 项 | 终判 | 位置及处置 |
|---|---|---|
| G1 | 接受挂账 | `report-b751.md` §2.4 仍留 754/759 旧指针。CSV 的 754 已改到 `routes.js:15`，759 回填可补 `repository.js:19`。 |
| G2 | 接受挂账 | `report-b751.md` §2.5 所称代码内登记应改为 `r9-reconstructed.md:701` 的闭包实例记录。代码的状态作用域未变。 |
| G3 | 接受挂账 | `tests/e2e/waterfall/dpy.spec.js:24` 至 `:31` 只覆盖右键打开并取消。本轮未跑，补记其旁证范围。 |
| G4 | 接受挂账 | 1068 ①③ 的两件浏览器用例仍是过闸未证。终局前实跑并留下候选和结果。保位用例的名单回执触发另需核对普通后台入口。F4 的代码缺陷独立计阻断。 |
| G5 | 接受挂账 | `752-scroll-never-marks.test.js:12` 至 `:15` 为源码扫描。报告写清变异仅改注释，待真实供货后用滚动前后 marker 状态加强验证。 |
| G6 | 接受挂账 | `src/server/dpy/computation.js:47`、`:97` 重算同一目标边界，建议今后统一取值。当前测试验证的是账号数量不增加计算次数。 |
| G7 | 接受挂账 | `src/server/dpy/repository.js:5` 的 `targetKey` 未调用，`marker.js:3` 对应公开面仅有测试使用。按第 4 项清理。 |
| G8 | 接受挂账 | `report-b751.md` §1、§2.4 把普通保位列 ②，应为原句 ③。755 的 CSV 可补 `756-recovery-filter.test.js:95`。 |
| G9 | 接受挂账 | `src/server/similarity/runner.js:4` 的旧范围注释与 `:83` 至 `:88` 相冲突。随修复后的实际范围同步。 |
| G10 | 接受挂账 | `runner.js:87` 在省略注入时回退单画师。现有唯一生产构造点已注入，按第 4 项处理，下一轮核对构造参数与实际调用者。F4 发生在注入到位时。 |
| G11 | 接受挂账 | `689-reorder-scope.test.js:86` 使用直构并省略新槽，修正一审所称装配路径。新增生产式组合反证属 F4 修复验证，不重复计数。 |
| G12 | 接受挂账 | `report-b751-fix1.md` 第 1 点易被读成新增事务。现有事务是 `repository.js:88`，`computation.js:48` 只有注释。按实际改动更正。 |
| G13 | 接受挂账 | `repository.js:97` 允许无边界的计算结束，UI 在 `DpyConfirmDialog.vue:9` 直接显示 `completed`。记录上可明确区分计算结束与 marker 写入。GM-185 的全账号成功门槛仍在。 |
| G14 | 接受挂账，校正件数口径 | `D:/tmp/b751fix1b.err:121` 至 `:126` 的 15/15 来自尾件所列五文件，`684-round-complete-once` 经参数化实际有 5 条。`683-extension-settle`、`681-comparator-production` 的证据来自全量日志。修正一审 §2 将两者混入定向集合的表述。 |

其余挂账 G15。`tests/unit/dpy/753-no-boundary-target-isolation.test.js:24` 从夹具返回调用方未用到的 `db`，后续可缩减夹具返回面。按第 4 项记账。

## §4 出口复核与结论

- `b751-fix1-full.txt` 与接线后的 `b751-fix1b-full.txt` 均为 1453 tests、1452 pass、0 fail、1 skip。与主控实跑和一审 r2 一致。定向集合既有实录为 15/15。
- `D:/tmp/b751fix1b.err:145` 至 `:148` 依次为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1214`。按 pre-commit 的 11 个后缀、阈值 20,000 B 重扫 `src,tests`，`CODE_COUNT=0`。构建、测试、校验器和提交本轮未执行。
- F1、F2、F3 关闭。F4 未关闭，唯一计数项为 1068 的全流重排布尔值可能误报。G1—G15 挂账。I4 判增量资格不成立，后续需全量审核。

B751_SECOND_REVIEW_R2: FAIL/1
