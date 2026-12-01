SECOND_REVIEW_FULL: FAIL/1

# B11 M1 二审 r2 · 全量终局闸

本报告依据现行规则原件、候选代码、独立复跑与隔离对照。

## 候选与隔离环境

- 工作树与取证副本候选指纹均为 `node D:/tmp/b05-fp.cjs` → `FILE=1234 BYTES=87924 SHA=0264159659f60f1a0b354cfbf33966c9be40011199c5786cf2862ca6f638477e`。范围为 `src/` 与 `tests/`。Git HEAD 为 `797ed3bc5ea5181bf97aa646772b1262f803bd04`。
- 独立取证根为 `D:/tmp/b11-m1-second-r2-independent`。复制当前源码、用例、工具、依赖、现行需求包及账目到 `candidate/`。历史 B03 源码快照与 B11 前轮审核报告均未纳入取证副本。Node v24.21.0、Python 3.10.3，Node 门禁使用独立临时目录、用户目录及 TCP 回环限制。原始输出在隔离根的 `logs/` 与 `gate-results.jsonl`。
- 比对基准为 B10 收口登记 `artifacts/B10/stage1-closeout.md:6`。对留存的 B10 收口候选重新运行同一指纹命令，输出 `FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`，与登记一致。逐路径比对完整 SHA-256，`SRC_COUNTS 474 474 / SRC_DIFF 0`。差异是 11 个新增测试文件（十个用例文件和 `tests/helper/b11-surface-scan.mjs`）。B10 M2 的 Git HEAD 早于该基准。

## S4 运行门禁

以下在同一个候选副本中串行执行，各项退出码均为 0。运行器为 `D:/tmp/b11-m1-second-r2-independent/run-gates.py`。

| 门禁 | 命令 | 实测 |
|---|---|---|
| Node 全量串行 | `node --test --test-concurrency=1 --test-reporter=tap` | `# tests 2146 / # pass 2145 / # fail 0 / # cancelled 0 / # skipped 1` |
| Vite | `node node_modules/vite/bin/vite.js build` | `743 modules transformed`，`built in 15.47s`。有 Sass 弃用和 chunk 体积提示。 |
| 文件体积 | `python -B D:/tmp/b11-m1-second-r2-independent/check-size.py`（`src/`、`tests/`，取 pre-commit 钩子后缀、排除项和限额） | `CODE_COUNT=0 SCANNED=1197 LIMIT=20000`，最大 19912 B，`tests/integration/misc-search/526-batch-persist.test.js` |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，`G=536 / nonG=572 / zip_compared=true` |
| 批次计划 | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| 排程 | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 批次表 | `node tools/verify-batch-table.mjs B11` | `PASS BATCH-TABLE B11`，16 行，9 已实现／1 待依赖／6 待填 |
| 读者校验 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1743` |
| 归属快照 | `node tools/export-contract.mjs --seqs 7,8,16,28,33,40,44,78,81,82 --out D:/tmp/b11-m1-second-r2-independent/contract.json` | `SNAPSHOT modules=434 seq=221/10 missing=0 state=19`；与送审快照 `artifacts/B11/m1-contract-snapshot-r2.json` SHA-256 一致（`56ebd1431e749b2f96956f1ac49742a5683726f0f0d598e5a35e630970c1f132`） |

Node 的 1 条跳过是既有端口占用场景 r5 B1 的环境条件跳过。隔离副本排除 B03 历史源码快照及其旧用例，保留当前工程的测试和 B06 占位守卫。B10 留存 TAP 从第 92 条开始执行 B06 占位守卫，本轮从第 1 条开始，91 条差值在现行用例开始前。现行口径 `2226 - 91 + 11 = 2146`。收工复取工作树和候选副本的 `src/`、`tests/` 指纹，与开工一致。

## S1 原件义务逐条核对

下表原件行号均相对于 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`。十份定向用例合计 11/11 通过。表内判定限于 B11 M1，终局 G 勾选表按项目收口判据保留。

| seq / 原件 | 义务与独立核对 | 判定 |
|---|---|---|
| 7 / G-CAND-07 :70–77 | 排除来源站账户收藏、点赞和投票写入。保留本地单张下载、画师与作品管理、原图路径保护、锁定外链。公开只读收藏浏览和其他抓取继续适用各自 GM 裁定。锚点 `tests/unit/b11/7-no-source-write.test.mjs:10` 核路线、站点客户端和统一出网函数。保留链见 `src/server/library/routes.js:90` 的本地重下，`tests/integration/download/588-redownload-triggers.test.js:85` 的真实任务记录与 `tests/integration/waterfall/external-links.test.js:21` 的作品回链。 | 成立 |
| 8 / G-CAND-08 :81–89 | 排除全站热门、日期热门、Pool 列表/详情/池内入口及替代入口，也不作为自动抓取来源。保留普通作品入库、画师瀑布流、作品卡片、详情及作品与画师外链。`tests/unit/b11/8-no-popular-pool.test.mjs:9` 核路由、主来源、适配器和顶栏。作品外链由 `src/web/waterfall/external-links.js:22,30,39` 提供。画师侧栏 `src/web/artist-panel/OtherSourcesPopover.vue:24–27` 依赖 `account.homepageUrl`，现行 `src/server/artist-panel/query.js:34–40` 的账号投影未提供此值。 `ledger/BATCH_PLAN.csv:831` 将 PF-002 / seq 830 归给 B12，原件 PF-002 为 LOCKED。 | 排除段成立，`待依赖 @B12` 成立 |
| 16 / G-CAND-21 :141–144 | 排除入库作品总量、按图源与按画师的专门汇总，保留任务进度、状态、必要计数与错误诊断。`tests/integration/b11/16-no-library-scale.test.mjs:102,112` 已跑通。守卫将图库状态替换为空对象，并让 S04 错误响应通过数值扫描。 | FAIL，见 F-01 |
| 28 / G-CAND-33 :213–216 | 排除任务结束自动休眠，保留 S12 与 Q316-A。 `tests/unit/b11/28-no-auto-hibernate.test.mjs:9` 核电源调用面与显式退出；保留链由 `tests/integration/lifecycle/1105-exit-recovery.test.mjs` 和 `tests/unit/download/1031-infinite-retry-no-pause.test.js:11` 核对。 | 成立 |
| 33 / G-CAND-38 :243–246 | 排除正式版主动检查与提醒，保留用户手查发布记录以及启动、运行健康。 `tests/unit/b11/33-no-version-check.test.mjs:9` 核路由、依赖和版本检查符号，`src/server/http/routes.js:123` 注册 `/api/health`。手查发布记录由用户自行完成。 | 成立 |
| 40 / G-CAND-45 :285–288 | 下载期间不向 Windows 请求阻止空闲睡眠，系统电源策略归用户，Q280 恢复与 Q316 重试继续有效，同时保留 seq 28 的限制。 `tests/unit/b11/40-no-sleep-prevention.test.mjs:9` 核下载调用边界，`src/server/crawl/startup.js` 及 `tests/integration/lifecycle/1105-exit-recovery.test.mjs` 核重启恢复，`tests/unit/download/714-continuous-retry.test.js:6` 核失败重试。 | 成立 |
| 44 / G-CAND-49 :309–312 | 排除手机经 LAN 浏览器只读查看电脑图库。 `tests/unit/b11/44-localhost-only.test.mjs:11` 调用实际 `loadConfig`，即使给出 `R275_HOST=0.0.0.0` 仍绑定 `127.0.0.1`。 `src/server/main.js:391` 使用该 host。本机图库管理、迁移与备份另走已注册路由。 | 成立 |
| 78 / G-CAND-84 :513–516 | 排除托盘驻留、托盘恢复和 Windows 开机自启，保留浏览器与自有后端、显式退出、恢复和后台常驻。 `tests/unit/b11/78-no-tray-autostart.test.mjs:9` 核托盘/自启依赖及调用；`src/web/shell/exit-flow.js` 发显式 POST，`tests/integration/lifecycle/1105-exit.test.mjs`、`1105-exit-recovery.test.mjs` 核安全退出与状态续接。 | 成立 |
| 81 / G-CAND-87 :531–534（旁核 G-CAND-59 :369–372） | 排除许可、再分发、商用、署名和来源证明的独立权利字段/视图/索引及原图旁侧元数据，保留平台、画师归属与作品身份。 `tests/integration/b11/81-no-rights-fields.test.mjs:36` 迁移实库并核 schema、源文件和现有外链。授权含义以原件为准。详见 S2。 | 成立 |
| 82 / G-CAND-88 :537–540 | 排除检查、自动检测、发布提醒、自动升级。用户可自行查看发布和主动升级。 `tests/integration/b11/82-migration-rollback.test.mjs:15` 验证真实临时 SQLite 的升级前 `migration` 快照与人为触发失败后的结构和数据整体回滚。 `tests/integration/import/764-safety-snapshot.test.js`、`765-transaction.test.js` 补证旧管理数据导入面。 | 成立 |

## S2 禁止类守卫

**seq 16 判据。** `tests/integration/b11/16-no-library-scale.test.mjs:19–72,85–110,133–137` 使用一张按 `(routePath, field)` 查找的白名单。数组位置只为指定字段匹配数字下标。按路径整条豁免为 0，未发现 `CRAWL_METRICS` 路径级放行。自检要求 `libraryTotal`、`byArtist`、`totalWorks` 命中并要求保留键与健康字段不命中，两方向均进入真实断言。运行断言把每个未登记数值键列为失败，`SCALE_FIELD` 另为其中命名命中者加标记。真实出面的覆盖见 F-01。

**F-01 · seq 16 · 禁止类义务的证据失真（`REVIEW.md` §1.1、§2）。** `tests/helper/b11-surface-scan.mjs:5–12,110–125` 给已挂载的 `library`、`portObserver` 等供方注入递归 `UNUSED` 函数替身。生产路由 `src/server/library/routes.js:51–52` 返回 `{ status: pathConfig.status() }`，但替身令 `status` 序列化时消失。`tests/integration/b11/16-no-library-scale.test.mjs:125–137` 断言空对象键集合，且只对 `/api/library*` 拦 500。S04 端口和运行页响应在夹具里变成无数值的错误体，仍通过通用数值扫描。后续独立检查 `createPathConfig().status()`（同文件 :141–159）只补到状态模型，HTTP 响应与运行页的上述缺口仍在。

在同一隔离副本执行定向命令与对照探针：

```text
node --test --test-concurrency=1 --test-reporter=tap tests/integration/b11/16-no-library-scale.test.mjs
python -B D:/tmp/b11-m1-second-r2-independent/run-runtime.py
```

单文件定向命令退出 0，`# tests 2 / # pass 2 / # fail 0`（`logs/seq16-only.log`）。探针先调用原辅助函数，再用空临时数据目录、回环与真实 `src/server/main.js` 启动同一候选。实测结果如下：

| 路由 | 原守卫夹具 | 隔离应用 |
|---|---|---|
| `GET /api/library/status` | HTTP 200，`{}` | HTTP 200，`{status:{root, backupDir, …, pathAvailable}}` |
| `GET /api/dashboard/ports` | HTTP 500，序列化得到 `undefined` | HTTP 200，有 `asOf`、`pixiv` 端口项与请求计数 |
| `GET /api/dashboard/runtime` | HTTP 500，同上 | HTTP 200，有 `requests`、`scheduling`、`cache` 的必要计数 |
| `GET /api/review/items` | HTTP 500，同上 | HTTP 200，`{"items":[],"counts":{"total":0,"open":0}}` |

`SCANNER_ROUTES=89 SCANNER_SEEN=35 SCANNER_500=13`。详细响应见 `logs/runtime.log`。同一应用显式 `POST /api/exit` 实测 200 `{"ok":true}`，进程退出 0。现场未观察到被禁止的图库统计功能，阻断的是 seq 16 的守卫覆盖。关闭条件是用例观测图库状态及 S04 相关真实业务体，并在相关正常出面缺失或退为错误响应时失败；字段白名单应继续逐项约束。按当前裁定无需注入违规能力做变异反证。

**seq 81 权利与旁侧元数据。** `tests/integration/b11/81-no-rights-fields.test.mjs:12–24,36–67` 在真实迁移的 SQLite schema 枚举表、视图、索引定义与列，核对许可、再分发、商用、署名要求、来源证明。再分发与商用各有匹配词并共用一条正则。保留项独立检查 `work.id`、`work_source.source/origin_url`、`work_version.page_key`、`work_meta.tags_json`、`work_attribution.main_artist_id`。测试另核路由、Web 源码、下载旁侧 JSON/TXT 落盘和三类正常外链。真实文件写入的补证为 `tests/unit/download/54-no-sidecar-metadata.test.js:24–25`，其用生产下载写入函数写入临时目录后，要求目录恰含原图。按 `REVIEW.md` §2，五类字段及 G-CAND-59 现行出面均有可运行证据。

## S3 账目与证据锚点

`artifacts/B11/fill.json:4` 至文件末尾的十条记录与 `artifacts/B11/rule-table.md:12` 起的十个表格数据行逐项比对。状态分布为 9 已实现、1 待依赖。seq 8 的 `depends` 为 `["@B12"]`，理由指向 seq 830。B11 全表另有 6 条其他里程碑待填。

从十条 `ev` 原值直接取出文件参数（与各条 `loc` 相同），在隔离根执行 `node --test --test-concurrency=1 --test-reporter=tap <十个 ev 文件>`，退出 0，`# tests 11 / # pass 11 / # fail 0 / # skipped 0`。逐条文件见 S1，原始 TAP 见 `logs/targeted.log`。逐字段比对脚本 `python -B D:/tmp/b11-m1-second-r2-independent/compare-ledger.py` 输出 `MATCHED=10 TABLE=16 STATUS={已实现: 9, 待依赖: 1} DEPENDS_8=[@B12]`（省略 Python repr 引号）。S4 的批次表校验通过。seq 16 的锚点可执行，但现行出面的证明缺口归 F-01 计一次。

## S5 结构与 B10 基线

| 判据 | 核对 |
|---|---|
| 依赖方向与接口 | 十份新增用例的共享依赖统一进入 `tests/helper/b11-surface-scan.mjs:15` 的 `createSurfaceScan`；辅助文件只导入 Node 内建模块，运行取证通过函数注入路由、HTTP handler 和监听器。集成用例调用被测模块的导出，产品没有反向依赖测试。seq 16 的注入内容覆盖缺口按 S2 单独判。 |
| 单一职责 | 新增十个文件按各一条 seq 划分。其中 seq 16 的两个用例分别确认判据与观测面，均服务于图库规模排除。扫描辅助的导出面及十个调用方均用于枚举与检查现行出面。扫描方式有重复，见 W-01。 |
| 组合与继承 | 新增文件全文检查无 `extends`。用例以函数、SQLite 夹具及 handler 装配。 |
| 状态持有 | 产品 `src/` 哈希逐文件相同。测试里的白名单和正则表仅初始化后读取。扫描中的请求结果、SQLite、HTTP 服务均为一次运行的局部值。新增文件未引入共享可变持有者。 |
| 文件体积 | 见 S4 按钩子后缀执行的机检。 |

既有源码及其状态登记随 B10 收口基线保留。本轮没有新增产品公开面、业务实现、覆写或兼容路径。

**W-01**（可维护性观察）`tests/helper/b11-surface-scan.mjs:20,38,87,99` 中，路由和 Web 文件在测试侧各有两种枚举方式。现行消费者是 B11 的禁止类用例。此处记录重复扫描，未观察到当前候选由这两套枚举引起的产品状态或运行错误。

## 裁决

按 seq 计 9 项通过（含 seq 8 的排除段与 `@B12` 归属），1 项失败（seq 16，F-01）。S4 门禁全绿，S3 的结构账一致，S5 确认 `src/` 与 B10 收口逐文件一致。F-01 未闭合，本轮终局闸判 FAIL。

B11_M1_SECOND_R2: PASS 9 / FAIL 1
