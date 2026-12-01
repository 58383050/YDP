SECOND_REVIEW_FULL: FAIL/3

# B11 M2 二审全量终局闸

## 范围与候选

按派单全量核 `1039,1074,1080,1093,1106,1107`，并核 B11 账目、运行门禁和产品源码边界。独立审读规则、实现和用例，独立复跑，未读取 M2 两份一审报告。

工作树候选 `node D:/tmp/b05-fp.cjs` 输出 `FILE=1240 BYTES=88365 SHA=e75123e411ae98a34ad5eb2d97fae9385b1938489bd8ea997be76244d24b99f6`。`HEAD=797ed3bc5ea5181bf97aa646772b1262f803bd04` 是 B10 M2，源码边界另以 B10 第一段收口候选核对。运行副本位于 `D:/tmp/b11-m2-second-independent-e75123e4/candidate`，日志位于同根 `logs/`，使用 Node `v24.21.0`、Python `3.10.3`。副本纳入当前工程测试及 B06 占位守卫，排除 `artifacts/B03/snapshots` 中归档的旧源码和旧用例。构建、测试临时状态和归属快照均落隔离根。

## S1 六条原文义务

原文来自 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`。以下记录号从 1 起计。六份新增守卫已在隔离副本实跑，`logs/targeted.log` 报 `tests 6 / pass 6 / fail 0 / skipped 0`。同时核对每条原文明确保留的业务路径。

| seq | 规则原件 | 义务核对 |
| --- | --- | --- |
| 1039 | `GENERAL_LOCKED.json:43–44`，G12，第 11 记录 | 部分成立。Q312 取消、Q297 不适用。`tests/unit/b11/1039-no-work-title.test.mjs:10–33` 读生产卡片、预览工具条、服务端路径和工作元数据模块，标题排除通过。Q209 仍适用的标签更新与 1080 共用同一缺口，见 F-01。 |
| 1074 | `DOMAIN_LOCKED.json:1`，RUN-08，第 9 记录 | 成立。三项排除由 `tests/unit/b11/1074-no-legacy-premises.test.mjs:9–19,31–32` 检查前后端源码和路由。全量 TAP 中 `tests/integration/download/738-deleted-redownload.test.js:21–69` 的外部删除、主动重下、恢复已下载且保留历史用例为 `ok`。 |
| 1080 | `DOMAIN_LOCKED.json:1`，RUN-14，第 15 记录 | 部分成立。`tests/unit/b11/1080-no-title-sync.test.mjs:11–31` 迁移真实 SQLite 内存库，检查 schema、适配器和卡片，标题排除通过。适配器收到更新标签后生产路径未写入，见 F-01。 |
| 1093 | `S_CURRENT.json:1`，S05，第 4 记录 | 成立。独立版本对照的 UI、路由和对照控件退出产品面，见 `tests/unit/b11/1093-no-version-compare.test.mjs:8–20`。保留预览工具条和审核证据的作品链接、裁决入口（`src/web/waterfall/PreviewToolbar.vue`、`src/web/review/EvidencePanel.vue:15–27`、`src/web/review/ReviewItem.vue:196–205`）。真实配对在 `src/server/main.js:257–271` 装配封面供方并由 `src/server/similarity/executor.js:14–32` 持久化。全量 TAP `ok 870` 逐对落账，`ok 1678` 验生产比较器接线。 |
| 1106 | `S_CURRENT.json:1`，S12-A，第 17 记录 | 成立。手动重启路由、按钮和文案缺席，真实顶栏的 `exit` 与页面 `refresh` 仍在。全量 TAP `ok 531` 对应 `tests/integration/lifecycle/1105-exit.test.mjs:25–60`，验证真实进程和事件流终止及主动退出不重新拉起。下次启动仍由 `src/server/main.js:397–409` 调 `crawlStartup.register()`、执行任务及重扫恢复，`src/server/crawl/startup.js:12–20` 恢复两队，`src/server/crawl/engine.js:201–248` 处理失败重试。TAP `ok 169` 验失败重试，`ok 1137` 验持久进度续接。 |
| 1107 | `S_CURRENT.json:1`，S13，第 18 记录 | 部分成立。禁止项守卫读真实源码及路径，覆盖手工补源、身份自动确认、独立来源进度。启动恢复仍消费同一重扫队列，F13 审核证据与裁决路径由 TAP `ok 677–681` 覆盖。B10 后产品源码字节相同，未发现本轮清队列或删证据的动作。手动历史重扫入口与关联账号自动取数范围分别见 F-02、F-03。 |

**F-01 · 正向保留义务缺失 · seq 1039、1080，真实回访没有写入更新标签。** `src/server/platform/adapters/yandere.js:60–67` 解析标签，`src/server/platform/works/backfill.js:113–126` 转为抓取记录时丢弃 `tags`，`src/server/wiring/crawl-engine.js:19–27` 到 `src/server/crawl/engine.js:44–56` 只接准入，未接元数据写入。`rg -n 'applyTagsFromVisit|applyVisit' src` 的四处命中都在 `src/server/platform/works/metadata.js:26,46,59,63`。从隔离副本运行 `node ../obligation-probe.mjs`，回环 HTTP 提供合成 Y 站作品响应，由生产适配器、取数转换、抓取装配和迁移库完成两次抓取，第二次检查已存标签。实际输出 `REAL_REVISIT {"taskIds":[1,2],"taskStatus":["done","done"],"upstreamTags":["after"],"initialTagsRow":null,"persistedAfterRevisit":["before"]}`，退出 1。两条账目 `artifacts/B11/fill.json:77–96` 只指向标题守卫，未登记标签正向供方缺口。现有供方引用见 `artifacts/B05/fill.json:37`，指向 B02 的 604／609／610／611。按 `REVIEW.md` §1.1 归为一项缺失，两条 seq 均不得以标题排除证明全条成立。

**F-02 · 需求保留义务缺失 · seq 1107，手动历史全量重扫无用户入口。** S13 明确保留手动历史全量重扫。`src/server/crawl/routes.js:25–44` 从 POST 入队，TAP `ok 211` 独立验证服务半区可入队，测试名称也明确指出执行前确认属 UI 半区。`src/web/artist-panel/ArtistRow.vue:16–70` 只提供选择、独看、其他来源与来源管理，`src/web/artist-panel/SourceButtons.vue:25,50–56` 的右键菜单是账号状态和审核入口。复查 `rg -n -F '/api/crawl/rescan' src/web src/server`，四个命中全部在 `src/server`，唯一活代码命中是 `crawl/routes.js:28`。`rg -n '重扫|rescan|/api/crawl/' src/web/artist-panel src/web/dashboard -g '*.js' -g '*.vue'` 的七处命中全在 `RowStatus.vue:26–33`，对应说明与状态投影。B04 `fill.json:2083–2089` 已记 625 的右键发起和确认 UI 欠账，B11 `fill.json:112–117` 当前将整行写作「已实现」。按 `REVIEW.md` §1.1 拦截该状态，归属核回 B04 625，保留现有唯一入队接口。

**F-03 · 需求保留义务缺失 · seq 1107，自动抓取未使用已关联的 Y/D 账号范围。** `src/server/main.js:337–339` 注入关联账号，启动恢复后 `src/server/crawl/engine.js:33–40,117–145` 将各账号 UID 传给生产取数器。`src/server/platform/works/backfill.js:102–126` 的 Y/D 分支调用 `fetchPosts({})`，响应映射未按账号筛选。真实适配器在 `src/server/platform/adapters/yandere.js:50–55`、`danbooru.js:25–30` 仅在收到筛选参数时拼入查询。隔离副本 `node ../obligation-probe.mjs` 将两个不同已关联账号标识交给同一生产取数器，回环站实际收到 `Y_ACCOUNT_REQUESTS ["/post.json?limit=20","/post.json?limit=20"]`。这条链能启动和重试，缺少按对应画师核查作品的运行保证。`tests/unit/b11/1107-no-manual-supplement.test.mjs:25–29` 只断言历史重扫和两队恢复符号。按 `REVIEW.md` §1.1 拦截，验收归属核回现有抓取供方，避免新增手工补源入口或第二套队列。

## S2 守卫真实性

| seq | 直接观测的产品面 |
| --- | --- |
| 1039 | 实际卡片、工具条、路由声明、页面控件和元数据模块源码（用例第 10–33 行）。 |
| 1074 | 实际前后端源码与路由声明。重下路径的两个源码锚点只定位实现，已下载状态另由 738 的真实 SQLite、磁盘与下载链取证。 |
| 1080 | 实际 `migrate(db)` 后的 SQLite `sqlite_master`、`PRAGMA table_info(work_meta)`，及生产适配器和卡片。用例本身未驱动回访写入。 |
| 1093 | 实际前后端源码、路由声明、备份比对的精确路径、现行工具条和审核端点。 |
| 1106 | 实际前后端源码、路由声明和顶栏动作定义。真实响应及停止行为由 1105 既有进程集成用例覆盖。 |
| 1107 | 实际前后端源码、路由声明、画师行和 F13 侧栏。第 25–29 行只证实后端重扫端点和恢复符号，无法证实用户能触发重扫或账号范围有效。 |

六份新增用例取证使用当前生产源码，1080 另起真实迁移库。M2 六份用例未调用 `jsonRouteBodies`，本轮真实响应取自相应的独立进程测试与回环探针。路径提取由 `tests/helper/b11-surface-scan.mjs:38–54` 唯一解析，`pathHits:56–65` 与 `routePaths:105–115` 共用。前者过滤命中，后者列出处与路径。`writeRouteNearPath:80–85` 是 M1 的 HTTP 写方法邻近性判定，本轮核路由时只走路径提取。

用 `node ../obligation-probe.mjs` 直接调用真实 `createSettingsRoutes({})` 读取登记数组，再与 `pathHits`、`routePaths` 各自输出的路径多重集比较，三个结果逐项相等。输出 `SETTINGS_MATCH ["/api/settings/preference-package","/api/settings/preference-package/apply","/api/settings/preference-package/preview","/api/settings/source-priorities","/api/settings/source-priorities"]`。覆盖 `src/server/settings/routes.js:21,30,36` 三条常量登记及 `:41,46` 两条插值路径，同一路径的 GET／PUT 均计入。探针后续标签更新断言的实测结果见 F-01。

## S3 账目

独立读取候选副本 `fill.json` 与 `rule-table.md`，逐行比较 seq、规则 ID、`loc`、`ev`、状态。`node D:/tmp/b11-m2-second-independent-e75123e4/boundary.cjs <工作区>` 输出 `fill.rows=16`、`table.rows=16`、`parity=[]`，两载体均为 **15 已实现／1 待依赖／0 待填**。唯一待依赖 `seq 8` 的结构化引用为 `@B12`（画师来源主页直达，seq 830）。`fill.json:77–118` 与 `rule-table.md:22–27` 的六对锚点，`same=true`、`exists=true` 各 6 条。隔离副本按六个文件路径运行定向 TAP 为 6/6。`verify-batch-table B11` 同报 16 行、15／1 和 PASS。`1039、1080、1107` 的现行锚点覆盖了排除项，原文保留段的缺口见 S1。

## S4 隔离运行门禁

从隔离副本工作目录依次执行，以下各项退出码均为 0。日志以隔离根为基准。

| 门禁 | 实际输出 | 日志 |
| --- | --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap` | `tests 2152`、`pass 2151`、`fail 0`、`skipped 1`。跳过项为既有 r5 B1 候选端口占用的环境条件。 | `logs/full-node.log` |
| `node node_modules/vite/bin/vite.js build` | `743 modules transformed`、`built in 15.31s`。Vite 提示产物有 chunk 超过 500 kB。 | `logs/vite.log` |
| 隔离根 `run.cjs` 的 Hook 后缀体积检查 | 从 `.git/hooks/pre-commit` 取后缀、排除项和 `LIMIT=20000`。扫描 `src`、`tests` 计 1,203 个代码文件，`CODE_COUNT=0`，最大 `tests/integration/misc-search/526-batch-persist.test.js` 为 19,912 B。 | `logs/size.log` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`、`files=102`、`G=536`、`nonG=572`、`zip_compared=true`。 | `logs/package.log` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`。 | `logs/batch-plan.log` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 | `logs/schedule.log` |
| `node tools/verify-batch-table.mjs B11` | `PASS T1` 至 `PASS T7`，统计 `已实现 15 / 待依赖 1`，末行 `PASS BATCH-TABLE B11`。 | `logs/batch-table.log` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1743`。 | `logs/readers.log` |
| `node tools/export-contract.mjs --seqs 1039,1074,1080,1093,1106,1107 --out ../logs/contract.json` | `SNAPSHOT modules=434 seq=227/6 missing=0 state=19 out=../logs/contract.json`。 | `logs/contract.log`、`logs/contract.json` |

隔离副本门禁前后均为 `FILE=1240 BYTES=88365 SHA=e75123e411ae98a34ad5eb2d97fae9385b1938489bd8ea997be76244d24b99f6`。门禁通过后另跑 S1/S2 独立探针，结果见上述对应章节。

## S5 结构与批次面

从 `D:/tmp/b10-m3-second-9a196e48/candidate` 复算 `FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`，与 `artifacts/B10/stage1-closeout.md:6` 收口登记一致。再以完整 SHA-256 逐路径比对，`src` 474→474，增／删／改 `0/0/0`，工作区与隔离副本同样 `0/0/0`。相对 B11 M1 留存候选，`tests` 760→766，增／删／改 `6/0/1`，新增文件为六份 seq 用例，改动文件为 `tests/helper/b11-surface-scan.mjs`。相对 B10 第一段收口，`tests` 共有 17 个新增文件、0 删除、0 修改。

本轮新增依赖方向为用例 → 测试扫描助手、Node 标准库及生产迁移入口，没有反向依赖。路由解析的 Map 与输出数组局限于一次 `routePathsIn` 调用，六份测试以各自仓根构造只读扫描器。无新增继承、模块级可变状态或生产公开面。扫描助手只有 `createSurfaceScan` 一个导出，各现有消费方用它取得现行源码、路由、数据或响应面供断言，改动的解析函数私有且有两个调用方。移走表面取证职责时这些助手输出一并失去用途。常量展开及路径提取的业务事实单点集中，存量调用方继续通过现有接口使用。B10 `stage1-closeout.md:32–35` 已登记的状态持有者缺口随原账处理。体积门禁见 S4。

## 结论

六条义务中 `1074、1093、1106` 成立。`1039、1080` 共用 F-01，`1107` 有 F-02、F-03，共三个可复现的阻断项。B11 M2 的守卫测得排除面成立，账目格式、串行门禁、结构和 `src/` 与 B10 收口一致性通过。S1 保留义务的三处缺口均在 B10 时已有的产品路径。当前 B11 将对应三条记为「已实现」，因此终局闸判 `FAIL/3`。末行 PASS 计完整成立的 seq，FAIL 计阻断事项。

B11_M2_SECOND: PASS 3 / FAIL 3
