SECOND_REVIEW_FULL: FAIL/5

# B11 M1 二审（全量）

范围为 B11 M1 的 10 个 seq。原件、产品调用链、隔离运行和账目逐项独立复核。

## 候选

隔离根 `D:/tmp/r275-b11-m1-second-6c8f2f`，候选 `repo/`。读取工作树现行内容，从 `git ls-files -z --cached --others --exclude-standard` 取路径，排除本报告，另物理复制 `node_modules/`。未纳入运行数据、凭据或既有构建。清单 6119 文件，缺失 0。`manifest.json` SHA-256 `892f44370718106ef4ef5a81bc1b2159e41094a822c6666798ab3fbf79068e25`。Node `v24.21.0`，Python `3.10.3`。

| 候选文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `tests/unit/b11/7-exclusion-surfaces.test.mjs` | 12901 | `76f583697b7485802cd5589fcf2584d67c42a3f6c4a06605743b5fa6ca61360b` |
| `tests/integration/b11/16-schema-and-upgrade.test.mjs` | 9385 | `80c4cd273157ca6b9ba95b786c3a163f375e05d536d3eeda068603cabaf85c6f` |
| `artifacts/B11/fill.json` | 3917 | `a4596027ae5d76b12d3651d969f7d7ba8b86c9ffb57898dd9dd2295a036bbc76` |
| `artifacts/B11/rule-table.md` | 11094 | `450dfbeba9a444fe18ce3b99800f0f36be59415b1173a8f464b4414b3897f69c` |

## S1 十条义务

原件为 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`。以下按产品调用路径判当前行为，守护用例的回归检出力见 S2。`U` 表示 `tests/unit/b11/7-exclusion-surfaces.test.mjs`，`I` 表示 `tests/integration/b11/16-schema-and-upgrade.test.mjs`。

| seq / 原件 | 义务与实际产品依据 | 当前产品 |
| --- | --- | --- |
| 7 / G-CAND-07，70–77 | 不向源站写收藏、点赞、投票，保留本地下载、管理、原图保护和外链。`src/server/http/routes.js:120` 装配路由，`src/server/platform/adapters/` 的各产品适配器走 `src/server/platform/http-get.js:47` 读取；核对真实适配器返回面和原站获取走向。`src/web/waterfall/download-actions.js:13` 走本地下载，`src/server/download/writer.js:65` 限制目标路径，`src/web/waterfall/external-links.js:30` 解析源站外链。`U:80`。 | 成立 |
| 8 / G-CAND-08，81–89 | 热门、作品池入口及后台来源缺席。`src/web/shell/routes.js:9`、`src/web/shell/topbar-model.js`、`src/server/http/routes.js:120`、`src/server/crawl/source-order.js` 的现有页面、路由、Y/P/D 派发面支持该判断。画师瀑布流、卡片和作品外链仍由 `src/server/waterfall/routes.js:28`、`src/web/waterfall/WaterfallCard.vue`、`src/web/waterfall/external-links.js:30` 承载。画师已核实来源主页直达未接线，见 F-01。 | 排除段成立，保留段未齐 |
| 16 / G-CAND-21，141–144 | 不加图库作品总量、按来源/画师总量的独立入口。`src/server/library/routes.js:46` 装配的是路径、扫描、重下、修复；`src/server/backup/routes.js:58` 的备份检查计数以用户选定的备份文件为对象。原 S04 进度、计数、错误诊断仍分别经 `src/server/crawl/task-routes.js:36`、`src/server/crawl/results-routes.js:21`、`src/server/logs/routes.js:7` 出料。`U:139`、`I:77`，额外反证见 M1。 | 成立 |
| 28 / G-CAND-33，213–216 | 完成任务不触发 Windows 休眠，保留 S12 和 Q316-A。下载完成与失败分别留在 `src/server/download/runner.js:99` 前的成功提交路径和 `:99–118` 的失败重试，抓取启动/恢复与显式退出分属 `src/server/crawl/startup.js:10`、`src/server/lifecycle/routes.js:31`。既有 `tests/unit/download/734-queue-order-infinite-retry.test.js:53` 覆盖不限次数重试。`U:186`。 | 成立 |
| 33 / G-CAND-38，243–246 | 无应用主动版本检查/提醒，发布记录由用户自行查看。应用启动与健康读取为 `package.json:10`、`src/server/main.js:52`、`src/web/main.js:48`、`src/server/http/routes.js:123`，并有 `src/web/dashboard/RuntimePage.vue:111` 读取运行状态。核对启动调用和路由装配。`U:196`。 | 成立 |
| 40 / G-CAND-45，285–288 | 不为下载申请 Windows 防闲置睡眠，继续按系统策略运行，保留 Q280、Q316 及完成后不自动休眠。`src/server/download/domain.js:92` 到 `src/server/download/runner.js:99–118` 的生命周期是取件、落盘、失败重试、调度。`src/server/main.js:403` 接 `src/server/crawl/startup.js:18–20`；`tests/unit/download/737-no-pause-resume-retry.test.js:13` 验证未完成任务重启恢复、失败重试及已完成不重下。`U:210`。 | 成立 |
| 44 / G-CAND-49，309–312 | 手机局域网只读入口缺席。`src/server/config.js` 的 `loadConfig` 固定回环，正常态 `src/server/main.js:391`、恢复态 `src/server/recovery/server.js:10` 都使用该值。保留本机图库操作与备份、迁移，路由见 `src/server/library/routes.js:46`、`src/server/backup/routes.js:13`、`src/server/migration/routes.js:4`。`U:220`。 | 成立 |
| 78 / G-CAND-84，513–516 | 无托盘、托盘恢复和开机自启。`package.json:10–15` 启动面为 Node/Vite/浏览器，`src/web/shell/exit-flow.js:40` 显式请求退出；`src/server/lifecycle/routes.js:31` 停调度并排空和保存，后端由 `src/server/main.js:391` 独立监听。关闭标签可触发前端错误日志发送，`src/web/shell/error-report.js:31` 的路径与停机独立。`src/server/crawl/startup.js:18–20` 继续恢复。`U:236`。 | 成立 |
| 81 / G-CAND-87，531–534（G-CAND-59：369–372） | 权利管理字段、视图、索引与新增原图 JSON/文本元数据缺席，保留来源、归属、身份。`src/server/db.js` 读取整套迁移，真库枚举见 `I:111–129`，产品仍从 `src/server/waterfall/routes.js:28` 出卡。`src/server/download/writer.js:37–55` 的 `.rot` 承载 GM-007 的配套旋转记录，原图无 JSON/TXT 元数据由 `tests/unit/download/54-no-sidecar-metadata.test.js:8` 独立取证。迁移守护可漏报见 M2。 | 成立 |
| 82 / G-CAND-88，537–540 | 无自动检测、官方发布提醒或自动升级，用户自行查看渠道。发布与启动核对同 seq 33。`src/server/main.js:52` 执行 `bootstrapDatabase`，`src/server/db-bootstrap.js:89–94` 在迁移前取得快照并在异常时回滚，`I:179–201` 用真实 SQLite 文件检查快照、结构和数据。 | 成立 |

## S2 变异实验

独立命令 `python -B D:/tmp/r275-b11-m1-second-6c8f2f/run-mutations.py`。每次只注入一项，运行 `node --test --test-concurrency=1 --test-reporter=tap` 并传 U、I 的两个完整路径。HTTP 探针在隔离根以实际 `main.js`、回环端口和临时 SQLite 运行，变异探针使用回环网络限制。每项执行后还原改动并留日志。第一次启动因 Windows 在 `NODE_OPTIONS` 的引号内吞掉反斜杠而在预加载时报错，以正斜杠路径复跑成功。下表只录实际开始执行的复跑结果。

| 实验 | 注入点与观测 | Node TAP 末行 |
| --- | --- | --- |
| M1 / seq 16，对照与漏检 | `src/server/http/routes.js:126` 前加 `GET /api/library/stats`，真实 HTTP 200，返回按全部、图源、画师聚合的作品数。保持完全相同的 handler，只把路由字面改为 `/api/library/overview`。未变异候选该路由 404；变异后 200，`{n:2,bySource:[{source:"P",n:1},{source:"Y",n:1}],byArtist:[{artist:55,n:2}]}`。日志 `m1-*-http.log`。 | `/stats` `# fail 2`（两条 seq 16）；`/overview` `# fail 0`，11/11 通过。 |
| M2 / seq 81，对照与漏检 | 新增 `src/server/db/migrations/034_review_canary.sql`。对照创建 `work_license` 视图并投影 `license_type`；随后只添加 `work.credit_required` 布尔约束列，表示作品署名要求。正常 `migrate()` 后插入一行并查询，输出 `# CREDIT {"id":9,"credit_required":1}`。日志 `m2-*.log`。 | 许可视图 `# fail 2`（seq 16、81）；署名列 `# fail 0`，11/11 通过。 |
| M3 / seq 16，图库状态 | `src/server/library/path-config.js:93` 的 `status()` 增加 `works: 123`，触发 U 对真实返回值的断言。 | `# fail 1`（seq 16） |
| M4 / seq 82，失败回滚 | `src/server/db-bootstrap.js:94` 的回滚调用替换为 `void snap;`，保留原函数定义。I 在实际临时库发现迁移表残留。 | `# fail 1`（seq 82） |
| M5 / seq 16，抓取计数 | `src/server/crawl/counters.js:16` 用 `ids.length` 代替 `new Set(ids).size`。U 的重复作品夹具得到 3，预期 2。 | `# fail 1`（seq 16） |
| 恢复原候选 | 回填原字节并移除隔离目录中临时迁移，复跑 U、I。 | `# fail 0`，11/11 通过。 |

## S3 账目

`python -B D:/tmp/r275-b11-m1-second-6c8f2f/check-ledger.py` 输出 `FILL 10 {'已实现': 10}`、`TABLE 16 {'已实现': 10, '（待填）': 6}`、`CELL_DIFF []`。逐行比对 `id/loc/plan/ev/status`，每个 `loc` 中的每条路径有唯一对应 `B11-seqN` 用例。六个待填 seq 为 `1039,1074,1080,1093,1106,1107`，均在本轮范围之外。表校验器和定向测试实测见 S4。

语义问题分两类。seq 8 的状态没有承接未交付的主页直达段，见 F-01。seq 7、16、28 的 `plan` 或 `ev` 写错锁定义务，见 F-04。否定义务允许以实际产品入口缺席和可运行守护取证，`loc` 只写测试路径本身不足以否定账目。

## S4 串行门禁

按表中顺序在隔离候选运行。`TEMP`、`TMP` 指向隔离根 `runtime/`。原始日志为根目录 `01-*.log` 到 `10-*.log`。构建的既有大 chunk 提示为 WARNING，构建出口成功。

| 门禁 | 退出码及实际输出 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap` | 0，`# tests 2237`、`# pass 2236`、`# fail 0`、`# skipped 1`，297491.3311 ms |
| `node node_modules/vite/bin/vite.js build` | 0，`✓ built in 16.11s` |
| `Get-ChildItem src,tests -Recurse -File` 后按 hook 后缀、豁免和 `Length -gt 20000` 过滤 | `CODE_COUNT=0 SCANNED=1188 MAX=19912`，最大为 `tests/integration/misc-search/526-batch-persist.test.js` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 0，`PASS_PACKAGE_CHECKS_ONLY`，`files=102`、`G=536`、`nonG=572`、`zip_compared=true` |
| `node tools/verify-batch-plan.mjs` | 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B11` | 0，`统计：已实现 10 / （待填） 6`，`PASS BATCH-TABLE B11` |
| `node tools/verify-readers.mjs` | 0，`PASS ZERO-READER keys=1743` |
| `node tools/export-contract.mjs --seqs 7,8,16,28,33,40,44,78,81,82 --out ../contract-snapshot.json` | 0，`SNAPSHOT modules=434 seq=213/10 missing=8 state=19 out=../contract-snapshot.json`，`missing seq: 8,28,33,40,44,78,81,82`。S4 要求 `missing=0`，见 F-05。 |
| 两份 B11 守护文件，沿用同一 Node 串行参数并传入 U、I | 0，`# tests 11`、`# pass 11`、`# fail 0` |

## S5 结构和变更范围

基线采用已收口 B10 M3 候选 `D:/tmp/b10-m3-second-9a196e48/candidate`。独立按 `b05-fp.cjs` 的清单格式计算 `FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`，与 `artifacts/B10/m3-closeout.md:6` 一致。按路径和全长 SHA-256 比较，`src` 474→474，增/删/改 `0/0/0`，`tests` 749→751，增/删/改 `2/0/0`。新增文件是 U、I。工作树 `HEAD=797ed3bc5ea5181bf97aa646772b1262f803bd04` 仍为 B10 M2。工作树对 HEAD 的遗留改动以已收口 B10 M3 快照为基线辨别。

- **依赖方向**。U/I 消费 Node 测试设施和现有导出。`checkedStat/retainedCount` 的现有运行读者在 `src/server/crawl/counters.js:61–64`，`createPathConfig` 在 `src/server/library/routes.js:20`，`bootstrapDatabase` 在 `src/server/main.js:52`，`listBackups` 在 `src/server/backup/routes.js:19`，外链函数在 `src/web/waterfall/PreviewToolbar.vue:67`。无反向产品依赖或内部字段读写。
- **单一职责**。U 守可见入口与运行能力的排除边界，I 负责迁移所得真库和失败回滚。I 的 seq 16 执行了 seq 81 的权利字段规则，归入 F-03。两文件重复枚举统计路由关键字和 KPI 口径，相关影响归入 F-02。
- **组合与状态**。两份新增文件无 `extends`，无运行期可变单例和 `@state-holder` 新增。U 的模块级源码路径清单只初始化一次并读取，I 的 SQLite 句柄和临时目录均在用例作用域。
- **修改空间**。本轮未新增产品公开面、旁路或兼容层。测试中的规则重复及命名耦合见 F-02、F-03。20 KB 实测见 S4。

同基线下 `tools/` 23、`ledger/` 24、`sources/` 2 个文件逐字节一致。B11 账目及施工和审核记录变化在 `artifacts/B11/`。归属快照列出 19 个既有状态持有者，两份 B11 测试无登记项。实验结束后比对原清单，`WORKSPACE_LISTED_FILE_DRIFT []`、`ISOLATED_LISTED_FILE_DRIFT []`、`ISOLATED_CANARY_EXISTS False`。

## 阻断项

### F-01 · seq 8 保留义务未齐，账目标为已实现

类别为义务缺失和账目失真（REVIEW §1.1）。原件第 87 行含画师来源主页直达。`src/server/artist-panel/query.js:6–7` 明确现读面无主页字段，`src/web/artist-panel/SourceButtons.vue:15–25` 的实际账号按钮无 `href` 或左键跳转，`U:135–136` 只核瀑布流卡片和作品外链文件存在。`artifacts/B11/fill.json:11–16` 和 `artifacts/B11/rule-table.md:13` 直接判全行已实现。

在隔离根运行 `node --test --test-reporter=tap D:/tmp/r275-b11-m1-second-6c8f2f/probe-homepage.mjs`，通过真实 `main.js` 读取临时 SQLite 的已确认画师和账号，得到 `PANEL 200 keys=id,platform,accountUid,displayName,status,health hasHomepage=false`。既有移交见 `artifacts/B05/fill.json:437` 和 `ledger/BATCH_PLAN.csv:831`（@B12 seq 830）。按该归属记录未交付段，保留已完成的排除段证据和实际状态。

### F-02 · seq 16 图库规模统计守护依赖路由命名

类别为义务证据失真和重复规则（REVIEW §1.1）。`U:37–45、:139–150`、`I:52–64、:100–108` 用重复的名字匹配和 KPI 断言支撑账目。M1 在 `src/server/http/routes.js:126` 的真实装配中加入以 SQLite 聚合的独立规模统计入口。报告 S2 的命令复现完全相同的处理器用 `/stats` 时 `# fail 2`，用 `/overview` 时 HTTP 200 返回总量、图源及画师数量且 `# fail 0`。图库汇总能力受原件第 144 行约束。整改应核实际登记的用户和 API 出料面，将同一断言归到一处。

### F-03 · seq 81 署名字段漏检，seq 16 错担 seq 81 判据

类别为义务证据缺失和测试职责混入（REVIEW §1.1、§1.3）。原件第 534 行含独立署名要求字段。`I:113–119` 的权利正则漏掉该义务。M2 通过真实迁移加入 `work.credit_required` 并写入，返回 `# CREDIT {"id":9,"credit_required":1}`，同一 S2 命令仍输出 `# fail 0`。对照 `work_license` 使 seq 81 与 seq 16 同时变红，后者的无规模统计义务与许可视图无关，具体重复断言为 `I:90–98`、`:114–120`。整改以 seq 81 唯一承载权利面断言，覆盖原件列举的各权利义务。

### F-04 · seq 7、16、28 账目用词改写了原件效力

类别为账目语义失真（REVIEW §1.1）。`artifacts/B11/fill.json:7–8、:21–22、:28–29` 分别写「只保留本地缩略图下载」「统计只报作品、画师与图源作品数量」「不随开机或系统登录自动启动」，同步见 `artifacts/B11/rule-table.md:12、:14–15`。原件第 74–76、144、216 行分别保留本地单张下载及邻近功能，排除新建独立图库数量汇总，排除所有任务完成后的自动休眠并保留失败持续重试。命令 `rg -n '缩略图下载|统计只报|不随开机|无自动启动|B11-seq28' artifacts/B11/fill.json tests/unit/b11/7-exclusion-surfaces.test.mjs` 可见错述及 `U:186` 的真实用例名。回填按原件义务与实际调用链更新 `plan/ev`，同步再生规则表。

### F-05 · 归属快照漏 8 seq

类别为可运行覆盖账目缺失（REVIEW §1.1，派单 S4）。`tools/export-contract.mjs:79–84` 从文件名前缀取 seq，`:97` 计算缺失。U 仅由前缀归 seq 7，I 仅由前缀归 seq 16。S4 复现命令退出 0，同时输出 `missing=8`。缺失 `8,28,33,40,44,78,81,82`。按项目的 seq 命名约定交付可被工具定位的用例并同步账目。

## WARNING

- 全量唯一跳过为 `r5 B1 监听不过：不发起探测、整口不合格`，TAP 说明所有候选口被外部占用时无法构造环境。Vite 构建另有既有 chunk 体积提示。
- `U:90–97` 的适配器方法枚举只覆盖 Y/D/P。Konachan 候选适配器已由本轮直接读其 `createKonachanClient` 的现行只读路径核对。`U:135–136、:207` 的文件/目录存在断言只支撑路径存在，实际保留行为以 S1 的产品调用链为准。

## 结论

终局闸未通过。S1 十条中九条当前产品义务成立，seq 8 的排除段成立、画师主页直达保留段尚有既有移交。阻断项共 5 类，详见 F-01 至 F-05。全量测试、构建、体积、需求包与四校验器已完成。两项变异漏检、账目语义偏差和快照的 8 个归属缺口均有独立复现。

末行 `PASS` 计 S1 当前完整成立的 seq，`FAIL` 计本轮独立阻断项。

B11_M1_SECOND: PASS 9 / FAIL 5
