# B05 M5 b751 二审 r3（全量终局）

## §0 审核对象与指纹

范围为 seq 751—761、1068 全部交付。按 2026-11-23 放宽裁定，阻断项限于功能完整、模块化四子条及 20 KB。审核使用源码、原件、用例和既有运行记录。

- `node D:/tmp/b05-fp.cjs` 复算 `FILE=671 BYTES=45585 SHA=48fc854e3a4e72720df941a4bfd84d5c2c1a9acd7594d17cd78c9d5477b7fb1e`，与一审、主控所核候选一致。
- 一审 r3 实算 9,295 B，SHA-256 `c0d7661a80b596d502682efb66e7b077b1218ddb4bc337b619b4855c64ad86b7`，尾行为一审 r3 PASS/0。按 `D:/tmp/b751fr3.md` §1 逐件核对 21 件字节与 SHA-256 前 16 位，21/21 相符。
- 本轮审读初始交付及 fix1、fix1b、fix2，按全量范围复核上轮 F1—F4 与模块化。r2 增量资格限制不影响本轮全量复核。

## §1 逐 seq 对照与落点

DPY 11 条逐条对照 `_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F10.json`，1068 对照同目录 `DOMAIN_LOCKED.json`。RUN-02 的 ①—④ 依原句顺序编号。

| seq / 原件 | 义务、断言及实现 | 交付状态 |
|---|---|---|
| 751 / GM-013 | 新绑定平台沿本平台 DPY 标记和人工更新判断已看。`tests/unit/dpy/751-new-platform-no-auto-mark.test.js:7` 验缺本平台标记时不隐藏、不产生新标记，`:24` 验已有标记时早期作品被筛掉。`src/server/waterfall/filter.js:55` 至 `:63` 只读同平台 marker 与日期。 | 已实现 |
| 752 / GM-040 | 图上右键明确设置，逐勾选画师计算，滚动不改标记。`src/web/waterfall/CardContextMenu.vue:18` 经 `WaterfallPage.vue:53`、`DpyAction.vue:32` 到 `src/server/dpy/routes.js:13`。`752-scroll-never-marks` 核唯一路由及写点，`753-mark-targets` 核逐画师目标，`752-route-provider-unavailable` 实测空供方 503、零落账。 | 待依赖 `@B06` |
| 753 / GM-045 | 分画师处理，成功保留，失败可重试。`tests/unit/dpy/753-multi-artist-retry.test.js:9` 验混合成败及只重试失败目标。`753-no-boundary-target-isolation.test.js:27` 验前目标无边界后目标仍写入。`src/server/dpy/computation.js:18`、`:83`、`:105` 分别承载执行、失败重试选取及逐目标分派。 | 待依赖 `@B06` |
| 754 / GM-046 | 更新前确认且无额外撤销机制。`tests/integration/dpy/754-confirm-single-gate.test.js:26` 验未确认零写，`754-no-undo-surface` 核路由与编排公开面。`src/server/dpy/routes.js:15` 是确认门槛。 | 已实现 |
| 755 / GM-092 | 此前抓取失败、后来抓到的作品进入补扫候选，重启或手动刷新后可显示，旧 DPY 边界不能漏掉它。`src/server/waterfall/repository.js:184` 识别补回事实，`src/server/waterfall/filter.js:63` 保留符合条件的页，`src/server/waterfall/routes.js:54` 重建视图。`756-recovery-filter.test.js:29`、`:95` 实测旧失败页补回后穿过边界。`755-rescan-origin` 承载补扫归属，`755-marker-filter` 承载边界对照。 | 已实现 |
| 756 / GM-093 | 合格补回突破下载与历史边界，硬准入仍有效。`src/server/waterfall/filter.js:47`、`:63` 消费补回资格，`repository.js:24` 只把已发布集合交给视图筛选。`tests/integration/waterfall/756-recovery-filter.test.js:95` 只收到 `wRecovery`、`wNew`，排除已成功旧项和 `gate_pending`。 | 已实现 |
| 757 / GM-121 | 人工标记不即时强制过滤在看图片。`src/server/dpy/routes.js:18` 只交付标记请求，`src/web/waterfall/DpyAction.vue:32` 成功后只更新弹层。`tests/unit/dpy/757-no-refresh.test.js:32` 以成功供货桩验视图调用为零。 | 已实现 |
| 758 / GM-122 | 重启恢复未完成计算。启动链调用 `dpyFoundation.computation.resume()`，`src/server/dpy/computation.js:112` 至 `:121` 仲裁并续跑。`758-resume-arbitration.test.js:31`、`:61` 分别验旧决定淘汰、最新目标完成与成功账号不重跑，`758-resume-no-boundary-isolation.test.js:29` 验无边界不阻断后继。正式空供方时恢复早退。 | 待依赖 `@B06` |
| 759 / GM-123 | 允许新标记请求，旧计算不得覆盖新决定。`src/server/dpy/repository.js:19` 分配新决定序或继承重试源序，`:90` 在写入事务内再仲裁。`tests/integration/dpy/mark.test.js:46` 验有未结束旧计算仍可立新决定，`759-retry-newer-wins.test.js:44` 验源决定序和已有新 marker 均保留。 | 待依赖 `@B06` |
| 760 / GM-184 | 同画师同平台多账号共用一套标记。`src/server/dpy/computation.js:64` 至 `:71` 以画师、平台去重，`src/server/db/migrations/018_dpy.sql:10` 为组合主键。`760-shared-marker.test.js:32` 至 `:38` 比较一账号与三账号的边界调用次数，并验 marker 只有一行、平台与边界一致。 | 待依赖 `@B06` |
| 761 / GM-185 | 同平台全绑定账号成功才算完成。`src/server/dpy/computation.js:7`、`:21` 至 `:46` 取名单、逐账号取结果并汇总，`marker.js:23` 要求非空且每个 `ok === true`。`761-all-accounts-complete.test.js:31` 验全成功写一行，`:38` 验缺 `u2` 时为 `partial`、指出未成功账号且不写 marker。 | 待依赖 `@B06` |
| 1068 / RUN-02 | ① `src/server/similarity/runner.js:128` 至 `:149` 过整轮结算门槛后推进，`WaterfallPage.vue:308` 触发无锚刷新，`688-completion-rescroll.spec.js:34`、`:92` 验回顶和第二页回首页。② `runner.js:88` 至 `:95` 比较全流，`similarity-session.js:203` 给出唯一通知载荷，`1068-merge-notify` 验两种通知事实。③ `refresh-channel.js:24`、`:32` 给普通刷新带视口锚，`1068-keep-position.spec.js:27` 验原作品被挤跨页时仍可见。④ `1068-partial-not-complete.test.js:38` 至 `:46` 验相关轮未结算时无完成通知、结算后仅一次。①③ 本轮浏览器执行见 G4，② 的 F4 反证见 §2。 | CSV 待依赖 `@B06`＋`@B08`，F4 一项用例证据仍缺 |

## §2 跨批归属与 F1—F4

- **F1、F3 归属关闭。** 实读 `rows-b751-fix1.csv` 的 5 列、12 条数据。751、754、755、756、757 为已实现。752、753、758、759、760、761 的 `depends` 均为 `@B06`。`ledger/SCHEDULE.md:267` 指定 `DPY-ACCOUNT-PROVIDER-01`，正式 `createDpyFoundation` 仍传 `accountBoundaryOf: null`。1068 为 `@B06+@B08`，`src/server/main.js` 的 `createSimilarityDomain` 仍传 `coverProvider: null`，`src/web/main.js:51` 至 `:59` 明示提示出口待 B08。上述依赖状态和 §1 逐条核对一致，1068 的新证据指针另见 G16。
- **F2 关闭。** `src/server/dpy/repository.js:88` 的单目标事务在 `:97` 仅对完成且非空边界写入，`:104` 仍能结算无边界目标。`computation.js:107`、`:121` 的后续目标继续执行。新增两件真实 SQLite 用例分别验首次请求与后续恢复，均核首目标不写、后目标边界为 10，红绿实录见 §4。

### F4 · 实现复核通过，保留他画师簇的独立反证缺失

`src/server/wiring/similarity.js:25`、`:59`、`:61` 从实际勾选接口注入名单，从瀑布流域注入 `orderKeys`。`src/server/similarity/runner.js:89` 至 `:95` 只取一次名单范围，前投影按画师读最新完成簇，后投影在 `:92` 只把本轮画师换成最终簇。其他画师仍通过 `:31` 至 `:34` 读取各自最新完成簇。`src/server/waterfall/view.js:21` 至 `:24` 使用同一完成轮和簇读面。`commit.js:23` 至 `:30` 在落完成状态前判重排，旧生效簇供前投影可见。逐画师供货与现行生产装配相符。

| 用例 | 核验 |
|---|---|
| `tests/unit/similarity/1068-cross-artist-reorder.test.js:29` | A 两页中夹 B 单页，成簇移动位置，`:73`、`:74` 验事件和持久事实均为 `true`。正例成立。 |
| `tests/unit/similarity/1068-scope-cluster-projection.test.js:70` | B 无簇且排在 A 前，`:83`、`:84` 验无误报，`:87` 验视图顺序 `[2,1,3]`。重复本轮簇的旧实现使该用例转红。 |
| 同单元文件 `:91` 与 `tests/integration/similarity/1068-domain-scope-projection.test.js:31` | 分别走直构和生产式装配。都把 B 的两页设为时间 50 与 60，A 的两页为 100 与 300。断言了 `reordered=false` 及 B 簇持久读回，集成 `:109` 还验最终视图顺序。两个夹具的 B 块与自然顺序相同，因而不能独立识别比较过程丢掉其他画师的簇。 |

**阻断 F4（验收证据）。** `1068-scope-cluster-projection.test.js:94` 至 `:105` 与 `1068-domain-scope-projection.test.js:36` 至 `:51` 的 B 块没有改变自然序。按 `src/server/waterfall/order.js:42` 至 `:45`、`src/server/similarity/cluster.js:95` 至 `:124` 静态推导，若 `afterClustersOf` 仅在他画师分支返回 `[]`，当前两例比较仍是 `[B1,B2,A1,A3]`，返回 `false`。B 的数据库与真实视图查询也没有变，现有断言仍能通过。fix2 变异把本轮簇复制给每位画师，三个失败证明了重复簇误报可被检测，尚未证明单独丢掉他画师簇能被检测。

验收缺口可用已存在 B 簇的用例补齐。让锚定在 B1 的 B 簇包含时间晚于 A3 的 B2，例如把 B2 从 60 改为 400，保留其已完成簇无定位时间、B1 为首成员的夹具。正确全流前后均为 `[B1,B2,A1,A3]`。单独丢掉后投影的 B 簇会得到 `[B1,A1,A3,B2]`，`reordered` 应在该变异下转为 `true` 并使现有 `false` 断言失败。该反证对应 S1 明确要求的第二类误报，产品的逐画师分支已经存在。

## §3 模块化四子条

- **依赖接口。** `src/server/wiring/dpy.js:8` 至 `:10` 构造编排，`src/server/dpy/computation.js:7`、`:30`、`:89` 消费 `identityRepo.listAccounts/listSelection` 与 `accountBoundaryOf`，`:49` 经仓库方法结算。760/761 走同一注入面。`src/server/wiring/similarity.js:24` 至 `:61` 只给 runner 公共仓库端口、勾选读面和 `orderKeys`。1068 的事件由 `runner.js:149` 发布，`src/web/shell/stream-wiring.js:14` 转送，`similarity-session.js:298` 按契约的轮和画师字段启动核证，再从 HTTP 完成事实读 `reordered`、`completedSeq`。fix2 测试经公共工厂、公开仓库端口和视图输出核验。既有 755/756 的 `gates.releaseSet` 返回形状由 `waterfall/repository.js:36` 单点投影，见前轮 `B05M5-build-second-r5.md:13`，恢复资格走抓取域公开读面。本轮消费新增无内部字段读写。
- **单一职责。** 按公共输出及调用方核共灭，结果如下。

| 作用面 | 移除问题时同失的输出及调用方 |
|---|---|
| DPY 端点、编排、仓库与判定 | 移除历史标记，`routes.js` 的确认端点、`computation.js` 的 `mark/resume`、`repository.js` 的计算／账号／marker 持久读写以及 `marker.js` 的边界、已看、决定序、账号门槛同失。实际消费为 HTTP 汇总、启动链、同域编排和视图 marker 注入及筛选。`wiring/dpy.js` 仅向组合根装配这组能力。 |
| 瀑布流候选筛选和输出顺序 | 移除候选筛选，`filter.js` 的名单、下载、历史边界及补回谓词都失去用途，生产调用汇于 `order.js:28` 至 `:30`。移除瀑布流可见序，`order.js` 的 `orderKeys` 同时退出日常视图与相似完成比较，调用方为 `waterfall/domain.js` 装配的 view 和 `wiring/similarity.js` 装配的 runner。 |
| 相似轮推进与相似域装配 | 移除相似轮推进，`runner` 的建轮、恢复、推进及完成事件同失，调用方为 `drive` 和装配注册的页对回调。`afterClustersOf` 为完成判定的本地投影。移除相似域装配，`wiring/similarity.js` 统一给主组合根的 `read/drive` 同失，消费链为 HTTP/瀑布流读和结算驱动。 |
| 浏览器相似完成消费 | 移除完成事实消费，`similarity-session.js` 的启动、停止、补取、事件入口和应用订阅同失，调用方是前端主组合根、SSE 分发、瀑布流视图订阅。 |
| 12 件新增测试文件 | 各文件的输出均是相应断言。分别随边界读取、写面、确认、首次或恢复隔离、多账号规则、整轮完成、通知或重排投影而失效。fixture 及读写仅服务本文件义务。 |

- **组合优先。** 21 件交付中的代码面无新增继承。编排、存储、账户与筛选读面通过函数注入，事件通过 `publish` 转送。
- **状态纪律。** 对照 b751 已有归属快照 `D:/tmp/b751-contract/contract.json` 的空 `stateHolders`，再实读三轮改动。`runner.js:25` 的进行中集合、`similarity-session.js:32` 起的会话队列与订阅者都是工厂实例私有状态。fix2 新函数读取当次画师 ID 和注入查询，测试的 DB、记录数组、轮询计数都在用例或调用内。新增面无全局或模块级可变状态。
- **20 KB。** 按钩子后缀复扫结果为零超限，见 §5。

## §4 红态真实性

| 既有证据 | 实读结果 |
|---|---|
| fix1，753 与 758 两点 | `D:/tmp/b751fix1.err:1319` 至 `:1327` 先跑用例，`b751-fix1-red.txt:17`、`:35` 分别记录首次和恢复路径的 `NOT NULL`，之后 `:1366` 至 `:1369` 才增加条件写。`b751-fix1-green.txt` 三条通过。两红是修复前真实运行。 |
| fix1，1068 正例 | `b751-fix1-red.txt:62`、`:63` 记录 owner-only 投影在真实换序场景下 `false !== true`，绿态达到 `true`。路径与使用勾选全流的改动对应。 |
| fix2，1068 变异恢复 | `D:/tmp/b751-fix2-red.cjs` 只将 `afterClustersOf` 改回每位画师都取本轮簇。`b751-fix2-red.txt:4` 至 `:16` 为 3 fail 且三条均 `true` 对 `false`。脚本 `finally` 恢复原字节并比较完整 SHA-256，日志 `:18` 为 `SAME 560136F7A3B5A04C`，当前 runner 的哈希前缀吻合，绿态 3 pass。变异命中重复簇误报。 |
| 初始施工变异恢复，751 与 1068a | `D:/tmp/b751-mutants.cjs:4` 把无 marker 保留改为丢弃，`:9` 多发一次重排通知。`b751-red-mutants.txt:1`、`:6` 均一红，`:9`、`:12` 恢复 `SAME`。当前 `filter.js` 与 `similarity-session.js` 实算哈希前缀 `F59B1C81686BCBF5`、`E9D72EA126826A34` 一致。 |

fix1 用例先行，fix2 有一处实际变异写入与恢复。以上额外核对两处初始施工的变异恢复，留档类型差异见 G18。本轮没有执行任何变异、构建或测试。

## §5 出口复核

- 主控 15:40 的实跑、一审 §0／§5 与 `artifacts/B05/m5/build/b751-fix2-full.txt` 尾段一致，为 1456 项、1455 通过、0 失败、1 跳过。与 fix1b 相比增 3 条，来自 fix2 两个单元用例和一个集成用例。`D:/tmp/b751fix2.err:3239` 至 `:3241` 记定向 21/21。
- `D:/tmp/b751fix2.err:3260` 至 `:3263` 依次记录 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B05`、`PASS ZERO-READER keys=1214`。
- 以 `.git/hooks/pre-commit` 所列 11 个后缀及 20,000 B 阈值扫 `src,tests`，复算 `CODE_COUNT=0`。候选树及 21 件交付物一致。运行数字来自既有记录，二审重核文件指纹和体积。

## §6 G1—G19 处置与其余发现

| 项 | 终判 | 位置及建议 |
|---|---|---|
| G1 | 接受挂账 | `report-b751.md` §2.4 的 754、759 指针沿用旧值。分别回填 `src/server/dpy/routes.js:15`、`repository.js:19`。CSV 的 754 已更正。 |
| G2 | 接受挂账 | `report-b751.md` §2.5 所称代码内登记与实物不符。`r9-reconstructed.md:701` 登记的是调用内闭包会话，按实际作用域更正。 |
| G3 | 接受挂账 | `tests/e2e/waterfall/dpy.spec.js:24` 至 `:31` 只验证打开确认框与取消零 POST。本轮过闸未证，补记范围。 |
| G4 | 接受挂账 | RUN-02 ①③ 的浏览器用例本轮过闸未证。全工程勾选第二段前实跑，保位用例另核普通后台更新的实际触发链。此项和 §2 的 F4 验收证据不同。 |
| G5 | 接受挂账 | `752-scroll-never-marks.test.js:12` 至 `:15` 读取源码，历史红态修改的是注释。报告标明文本守卫，供货就位后可核实际滚动前后持久状态。 |
| G6 | 接受挂账 | `src/server/dpy/computation.js:47`、`:97` 两次计算同一目标边界。760 断言账号数不改变次数且只落一个 marker，重复计算按第 5 项挂账。 |
| G7 | 接受挂账 | `src/server/dpy/repository.js:5` 的 `targetKey` 导入无调用，对应公开面只有用例使用。按第 4 项处理。 |
| G8 | 接受挂账 | `report-b751.md` §1、§2.4 将普通保位列为 ②，按原句为 ③。755 证据回填可补 `756-recovery-filter.test.js:95`。 |
| G9 | 接受挂账 | `src/server/similarity/runner.js:4` 旧范围说明与 `:83` 至 `:94` 相冲突。同步实际范围。 |
| G10 | 接受挂账 | `runner.js:89` 允许缺少注入时回退单画师，唯一生产构造点 `wiring/similarity.js:61` 已注入。按第 4 项核对省略参数的用例与契约。 |
| G11 | 接受挂账 | `689-reorder-scope.test.js:86` 仍直构并走回退。fix2 已补实际装配路径，原 689 测试的头注释与适用范围仍可校准。新的第二类反证归 F4。 |
| G12 | 接受挂账 | `report-b751-fix1.md` 第 1 点改述为沿用 `repository.js:88` 既有事务。`computation.js:48` 本轮只新增注释。 |
| G13 | 接受挂账 | `repository.js:97` 无边界时完成本次计算而不更新 marker，`DpyConfirmDialog.vue:9` 直出状态。待补区分计算结束和 marker 写入的结果表述。全账号门槛仍在。 |
| G14 | 接受挂账 | `D:/tmp/b751fix1b.err:121` 至 `:126` 的 15/15 是五文件，其中 `684-round-complete-once` 实际 5 条。681 comparator 与 683 extension 的运行证据出自全量日志。按此修订记录。 |
| G15 | 接受挂账 | `753-no-boundary-target-isolation.test.js:24` 的夹具返回未用到的 `db`，可缩减返回面。 |
| G16 | 接受挂账 | `rows-b751-fix1.csv` 的 1068 待依赖状态正确。回填时补 fix2 两文件，并将定位更新到 `runner.js:88` 至 `:95` 及 `:128`、`:149`。本报告已定位当前证据，CSV 引用滞后本身不另计阻断。 |
| G17 | 接受挂账 | `report-b751-fix2.md` 第 2 点将单元文件写成 3 条，该文件是 2 条，第三条是集成用例。按实际 2＋1 更正。 |
| G18 | 接受挂账 | fix1 有两条独立 `NOT NULL` 红态和一条 owner-only 红态，均是修复前执行。fix2 只有一个实际变异恢复点，不能算成两轮均有恢复日志。本轮另抽查初始交付两点，资格结论以现有原始红态和 §2 独立覆盖为准。 |
| G19 | 接受挂账 | `report-b751.md` §2.4 的 1068 仍列 `runner.js:84/121/142`。与 G16 同步当前行号。 |

其余挂账 G20。`tests/unit/similarity/1068-scope-cluster-projection.test.js:39` 的 `setup(cards)` 不消费 `cards`，`:43` 的 `db` 也不由调用方读取。按第 4 项缩减夹具接口。

## §7 结论

12 条 seq 与依赖归属均已核。F1、F2、F3 关闭。F4 生产代码已按画师选择簇，重复展开误报与真实换序均有实跑证据。第二类误报缺少能识别他画师簇被单独丢弃的断言，未满足派单 S1 的验收要求，计一项功能证据阻断。模块化四子条与体积核验无阻断。G1—G20 接受挂账。

B751_SECOND_REVIEW_R3: FAIL/1
