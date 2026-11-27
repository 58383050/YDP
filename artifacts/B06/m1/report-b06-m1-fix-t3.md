# B06 M1 整改 T3 — R14-2 I1 全量改动申报（零代码变动）

## 0 方向判定

审 r17 §4 的唯一 FAIL 是**申报面**：代码、用例、两账本体在 r17 已独立取证 PASS（13 项），
阻断只在「申报清单 21 ≠ 实际字节差异集 45」。按 PLAYBOOK §3.9 三步判定：

1. **既有权威在哪**：差异基线只有一处——`D:/tmp/b06-second-r9/candidate-end.json`（822 文件快照，
   `candidate-start.json` 与其字节相同）＋基线树 `D:/tmp/b06-second-r9/isolated`；候选面边界＝
   `src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`。
   `node D:/tmp/b06-m1/compare-baseline.cjs "D:\program files\tools\codeg-YDP"` 实算
   `BASE_COUNT=822 / DIFFS=36 / MISSING=0`，候选面新增 9 件，合计 **45 文件**（36 改＋9 增）。
2. **删除自检（问题是否仍在）**：把「按单轮增量手抄申报」这一层拿掉后，代码、用例、账目本体
   没有新缺口——r17 其余 13 项（Q3-1…Q3-6、R14-1、R14-3…R14-8）均对当前候选独立取证 PASS；
   缺口只存在于「申报未覆盖候选」这一表示层。故本次修根因＝把申报改成 r9 基线以来的
   **单一全量累计表**，不是给旧申报补几行差异。
3. **选 A（零代码变动）**：不触碰任何 `src/**`、`tests/**`、`artifacts/B06/fill.json`、
   `artifacts/B06/m1/rows-b06-all.csv`；候选指纹完工前后必须字节恒等
   （`FILE=829 BYTES=57784 SHA=7e7f620e…8a1e0eb`）。

本报告自本节起即为 **r9 基线以来唯一全量累计申报权威**，取代 `report-b06-m1-fix-t2.md` §5 等
分散的单轮增量申报；不新增第二份申报表。

## 1 红态复现（对 T2 申报实跑 I1 一致性校验）

校验命令（可复跑；脚本与候选面边界同 §0）：

```bash
node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t2.md
```

原始输出（`artifacts/B06/m1/fix-t3-red-i1.txt`）：

```
actual=45
declared=21
undeclared=24
UNDECLARED src/server/db/migrations/025_version_attribution.sql
UNDECLARED src/server/download/admission.js
UNDECLARED src/server/download/domain.js
UNDECLARED src/server/download/version-identity.js
UNDECLARED src/server/waterfall/domain.js
UNDECLARED src/server/waterfall/page-identity.js
UNDECLARED tests/integration/download/1066-pixiv-unknown-size.test.js
UNDECLARED tests/integration/download/721-keyless-version-local-complete.test.js
UNDECLARED tests/integration/download/726-cross-site-shared-status.test.js
UNDECLARED tests/integration/download/726-keyless-share-status.test.js
UNDECLARED tests/integration/download/728-keyless-version-queue.test.js
UNDECLARED tests/integration/download/736-danbooru-prefix-match.test.js
UNDECLARED tests/integration/download/736-deleted-preview-premise.test.js
UNDECLARED tests/integration/download/736-download-state.test.js
UNDECLARED tests/integration/download/736-keyless-current-file.test.js
UNDECLARED tests/integration/download/736-keyless-version-current-file.test.js
UNDECLARED tests/integration/download/736-per-card-status.test.js
UNDECLARED tests/integration/download/736-selection-parity.test.js
UNDECLARED tests/integration/download/738-deleted-redownload.test.js
UNDECLARED tests/integration/download/_fixture.js
UNDECLARED tests/integration/waterfall/_waterfall-fixture.js
UNDECLARED tests/integration/waterfall/routes.test.js
UNDECLARED tests/integration/waterfall/view.test.js
UNDECLARED tests/unit/waterfall/756-recovery-fact-boundary.test.js
extra_declared=0
size_mismatch=0
uncovered_hunks=45
UNCOVERED artifacts/B06/fill.json L1-L293
UNCOVERED artifacts/B06/m1/rows-b06-all.csv L1-L38
UNCOVERED src/server/db/migrations/026_download_task_expected_size.sql L1-L5
UNCOVERED src/server/download/repository.js L19-L27
UNCOVERED src/server/download/repository.js L29-L37
UNCOVERED src/server/download/repository.js L39-L47
UNCOVERED src/server/download/repository.js L67-L73
UNCOVERED src/server/download/service.js L23-L29
UNCOVERED src/server/download/service.js L40-L46
UNCOVERED src/server/download/service.js L53-L59
UNCOVERED src/server/download/service.js L77-L107
UNCOVERED src/server/download/service.js L139-L145
UNCOVERED src/server/download/service.js L155-L171
UNCOVERED src/server/download/service.js L184-L195
UNCOVERED src/server/download/service.js L200-L206
UNCOVERED src/server/download/service.js L232-L239
UNCOVERED src/server/download/size-admission.js L9-L24
UNCOVERED src/server/download/size-admission.js L29-L42
UNCOVERED src/server/download/size-admission.js L48-L54
UNCOVERED src/server/download/source-selection.js L50-L64
UNCOVERED src/server/library/directory.js L1-L10
UNCOVERED src/server/library/naming.js L46-L70
UNCOVERED src/server/library/renamer.js L4-L10
UNCOVERED src/server/library/repository.js L67-L93
UNCOVERED src/server/library/repository.js L96-L111
UNCOVERED src/server/library/routes.js L10-L16
UNCOVERED src/server/library/routes.js L19-L33
UNCOVERED src/server/library/scanner.js L5-L13
UNCOVERED src/server/library/scanner.js L17-L25
UNCOVERED src/server/library/scanner.js L38-L58
UNCOVERED src/server/platform/works/admission.js L18-L24
UNCOVERED src/server/platform/works/admission.js L98-L111
UNCOVERED src/server/platform/works/admission.js L146-L152
UNCOVERED src/server/platform/works/versions.js L5-L32
UNCOVERED src/server/platform/works/versions.js L57-L108
UNCOVERED src/server/waterfall/repository.js L6-L17
UNCOVERED src/server/waterfall/repository.js L23-L43
UNCOVERED src/server/waterfall/repository.js L46-L70
UNCOVERED src/server/waterfall/repository.js L164-L184
UNCOVERED tests/integration/download/1066-alternate-size-binding.test.js L1-L63
UNCOVERED tests/integration/download/710-local-complete-library-scan.test.js L4-L14
UNCOVERED tests/integration/download/710-local-complete-library-scan.test.js L48-L249
UNCOVERED tests/integration/waterfall/756-pages-date-single-problem.test.js L1-L42
UNCOVERED tests/unit/download/1066-static-version-selection.test.js L35-L45
UNCOVERED tests/unit/download/721-latest-vs-attribution.test.js L1-L50
no_iso=2
NO_ISO artifacts/B06/fill.json
NO_ISO artifacts/B06/m1/rows-b06-all.csv
RESULT: FAIL
```

红态成立：`actual=45`、`declared=21`、`undeclared=24`，24 个未申报文件与 r17 §4 的
`i1-undeclared-mtimes.txt` 完全同集（r17 另按 mtime 分组为「11 件 fix-p 点名＋13 件全链未点名」，
本处按申报口径统一列 24 件）。

口径说明（脚本行为，供复核复跑）：

- `declared` 只从**表格行首列（反引号路径）**与**账目两条声明项**计数，证据列里出现的用例路径
  不计入申报集，避免把「证据提到过」当成「申报了改动」。
- 行段覆盖按 `git diff --no-index -U3` 的每一 hunk 的新侧范围核验；`isolated` 树不含
  `artifacts/`，两账（`fill.json`、`rows-b06-all.csv`）无基线字节可比，脚本按**整档**
  （`L1-L293`／`L1-L38`）要求覆盖，并在输出显式打印 `no_iso=2`，不隐去。


## 2 r9 基线以来全量累计改动申报（45 文件）

生成方式：前四列由 `node D:/tmp/b06-m1/i1-check.cjs <本报告> --emit` 对
`D:/tmp/b06-second-r9/isolated` 与当前仓库逐文件 unified diff（`-U3`）实算产出，
不经手抄；新增文件无基线字节，行段＝整档 `L1-L<总行数>`。合计 **45 件＝36 modified ＋ 9 added**
（`src/` 20 件、`tests/` 23 件、账目 2 件）。

### 2.1 src/ 修改 17 件 ＋ 新增 3 件 ＝ 20 件

| 文件 | 变更 | 基线→当前字节 | 实测差异行段 | 改动的事实／归属 | 可运行证据 |
|---|---|---|---|---|---|
| `src/server/download/admission.js` | modified | 2111→2153 | L48-L54 | 建任务时把请求版本行 id 带入任务载荷（`versionId: input.versionId ?? null`），版本事实随任务行走 | `721-keyless-version-local-complete.test.js`、`728-keyless-version-queue.test.js`（r17 §3：seq 721 files=4 tests=9 pass=9；seq 728 files=3 tests=5 pass=5） |
| `src/server/download/domain.js` | modified | 2721→3121 | L11-L17, L36-L42, L59-L73 | 下载域装配 `createVersions`；`versionIdOf` 委托 `latestForPage` 回答「当前版本行」；生产返回面删去仅测试使用的 `stop` | `1066-pixiv-unknown-size.test.js` 返回面键集断言；`721-keyless-version-local-complete.test.js` |
| `src/server/download/repository.js` | modified | 4127→4371 | L19-L27, L29-L37, L39-L47, L67-L73 | 任务行持久化 `version_id` 与 `expected_width/height`，读回投影同步带出三列 | `1066-alternate-size-binding.test.js`（6/6）、`728-keyless-version-queue.test.js` |
| `src/server/download/service.js` | modified | 9151→10208 | L23-L29, L40-L46, L53-L59, L77-L107, L139-L145, L155-L171, L184-L195, L200-L206, L232-L239 | 本地完成三分支收口：有内容键只认字节全等；无内容键只认同版本行归属的在盘文件；两侧都无版本事实的低层请求才按目标路径。建任务带入版本行与承诺尺寸，完成校验按任务行承诺对账 | `710-local-complete-library-scan.test.js` 5/5、`721-keyless-version-local-complete.test.js`、`1066-alternate-size-binding.test.js` 6/6 |
| `src/server/download/size-admission.js` | modified | 2122→2520 | L9-L24, L29-L42, L48-L54 | `assertDimensions` 接受选择阶段的同尺寸承诺，实得尺寸不符即失败；`assertOriginalAdmission`／`assertOriginalFileAdmission` 透传承诺 | `1066-alternate-size-binding.test.js`（正反例 2/2）、`fix-t2-green-dl01-tests.txt` |
| `src/server/download/source-selection.js` | modified | 2827→3079 | L50-L64 | 替代小版把「与原件同宽高」的承诺随选择结果带出（`expectedWidth/expectedHeight`），供任务行落库 | `1066-static-version-selection.test.js` 4/4 |
| `src/server/download/version-identity.js` | modified | 1027→1257 | L1-L7, L13-L21 | 两版都有版本行 id 时按 `versionId` 判同版；只有两侧都无版本事实才退回作品+页的位置身份 | `728-keyless-version-queue.test.js`、`726-same-path-version-boundary.test.js`（r17 §3 绿） |
| `src/server/library/naming.js` | modified | 4435→5192 | L46-L70 | 新增 `identityOf`／`parseFileIdentity`：来源站点、来源 PID、页号的唯一解析出口，扫描与读面共用，不各判一套 | `710-local-complete-library-scan.test.js`、736 系列（r17 §3 files=10 tests=20 pass=20） |
| `src/server/library/directory.js` | added | 0→437 | L1-L10 | 新模块：图库目录枚举的唯一归处（根下一层／画师目录下一层），只读目录、不写库不读内容 | `scanner.test.js`、`renamer-subdir.test.js`（既有用例，r17 §2 全量绿） |
| `src/server/library/renamer.js` | modified | 17393→17395 | L4-L10 | 改名分组改为从 `directory.js` 消费目录枚举，不再从扫描编排取 | `renamer-subdir.test.js`、`renamer-core.test.js` |
| `src/server/library/repository.js` | modified | 4484→4706 | L67-L93, L96-L111 | `local_file.version_id` 写入与读取；归属用显式赋值（可清空），不用 COALESCE 保留旧声明 | `710-local-complete-library-scan.test.js` 5/5；`736-selection-parity.test.js` |
| `src/server/library/routes.js` | modified | 5344→5521 | L10-L16, L19-L33 | 图库路由装配里注入 `attributeVersion: versions.versionIdOfContent`，使扫描归版走唯一入口 | `scanner.test.js`、library 路由集成用例 |
| `src/server/library/scanner.js` | modified | 4464→5019 | L5-L13, L17-L25, L38-L58 | 目录枚举改由 `directory.js` 提供；扫描只做编排；归版只经注入的 `attributeVersion`；字节未变的文件保留既有归属，字节变了才按实测内容键重判 | `710-local-complete-library-scan.test.js` 5/5（`fix-t2-green-scan-tests.txt`） |
| `src/server/platform/works/admission.js` | modified | 13838→13965 | L18-L24, L98-L111, L146-L152 | 「对应页最新行」改经 `latestVersionRows`＋`versionFacts` 投影判定，删除本文件的按序号直取实现，比较读同一投影 | `721-latest-vs-attribution.test.js`、`works.test.js`（r17 §2 全量绿） |
| `src/server/platform/works/versions.js` | modified | 2047→4883 | L5-L32, L57-L108 | 新增并导出 `latestVersionRows`（每来源每页最新行）、`versionFacts`（行投影）、`versionRows`、`latestForPage`、`versionIdOfContent`（首扫归版只认内容键全等） | `721-latest-vs-attribution.test.js` 1/1、`710-local-complete-library-scan.test.js` 5/5 |
| `src/server/waterfall/domain.js` | modified | 3936→3922 | L68-L73 | 瀑布域返回面删除 `recovery`：补回是独立事实，由消费方按同一工厂另建只读面 | `756-pages-date-single-problem.test.js`、`756-recovery-fact-boundary.test.js` |
| `src/server/waterfall/page-identity.js` | modified | 1238→1062 | L8-L15 | 页事实行集只经 `versions.versionRows` 投影（含 row id），本文件不再重映射列名 | `756-pages-date-single-problem.test.js`、`756-recovery-fact-boundary.test.js` |
| `src/server/waterfall/repository.js` | modified | 11070→11191 | L6-L17, L23-L43, L46-L70, L164-L184 | 站点身份统一走 `parseFileIdentity`；当前版＝`latestVersionRows` 单一出处；无键当前版以「版本行归属＋本卡文件实际摘要」作共享证据，历史版本文件不参与；`pagesOf` 页日期不再依赖本地选档 | `736-keyless-version-current-file.test.js`、`756-pages-date-single-problem.test.js`、`736-selection-parity.test.js` |
| `src/server/db/migrations/025_version_attribution.sql` | added | 0→325 | L1-L5 | 迁移：`download_task` 与 `local_file` 各加 `version_id`，承载无内容键原图的跨层版本归属 | `migrate()` 自动装载，全部集成用例（r17 §2 全量绿） |
| `src/server/db/migrations/026_download_task_expected_size.sql` | added | 0→332 | L1-L5 | 迁移：`download_task` 加 `expected_width/expected_height`，替代小版同尺寸承诺随任务行持久化、恢复后仍可对账 | `migrate()` 自动装载；`1066-alternate-size-binding.test.js` 2/2 |

### 2.2 tests/ 修改 17 件 ＋ 新增 6 件 ＝ 23 件

| 文件 | 变更 | 基线→当前字节 | 实测差异行段 | 改动的事实／归属 | 可运行证据 |
|---|---|---|---|---|---|
| `tests/integration/download/710-local-complete-library-scan.test.js` | modified | 2281→11661 | L4-L14, L48-L249 | 扩成 5 例扫描归版判格：无键版本字节不可验证→不归版、不冒充当前版；有键→按内容键归版；重扫字节不变保留已验证归属，字节替换重新对版 | `fix-t2-green-scan-tests.txt`：tests 5 / pass 5 / fail 0 |
| `tests/integration/download/1066-pixiv-unknown-size.test.js` | modified | 5059→5271 | L104-L119 | 删除 `domain.stop()` 调用，改为断言生产域返回面键集（只留生产读者消费的能力） | 该文件 r17 §3 实跑绿 |
| `tests/integration/download/726-cross-site-shared-status.test.js` | modified | 3854→3900 | L58-L64 | 播种本地文件时带上目标版本行 id，使共享状态断言建立在版本归属上 | 与下一件合跑 tests 8 / fail 0（r17 §5 `i2-a1-a4-r4`） |
| `tests/integration/download/726-keyless-share-status.test.js` | modified | 2023→2168 | L20-L28 | 无键共享用例先取版本行 id 再播种，区分「本卡路径」与「跨站借字节」 | 与上一件合跑 tests 8 / fail 0（r17 §5 `i2-a1-a4-r4`） |
| `tests/integration/download/736-danbooru-prefix-match.test.js` | modified | 2909→3050 | L17-L30, L49-L55 | 三处播种（D 站、P 站 p0、D 作品）补版本行归属，前缀匹配判格不再靠文件名猜版本 | 736 系列 r17 §3 files=10 tests=20 pass=20 |
| `tests/integration/download/736-deleted-preview-premise.test.js` | modified | 3490→3535 | L23-L31, L36-L42 | 版本行插入取 `lastInsertRowid` 作归属，删除后的预览前提按版本行判 | 736 系列 r17 §3 20/20 |
| `tests/integration/download/736-download-state.test.js` | modified | 1698→1768 | L19-L31 | 本地文件播种带当前版本 id，下载态只认当前版本归属的文件 | 736 系列 r17 §3 20/20 |
| `tests/integration/download/736-keyless-current-file.test.js` | modified | 5205→5347 | L26-L34 | 旧档与在盘档同属一个版本行时仍只认在盘文件；判据从「有几份文件」改为「归属哪一版」 | 736 系列 r17 §3 20/20 |
| `tests/integration/download/736-per-card-status.test.js` | modified | 1448→1499 | L21-L27 | 按卡播种带版本 id，逐卡状态不受邻卡文件影响 | 736 系列 r17 §3 20/20 |
| `tests/integration/download/736-selection-parity.test.js` | modified | 2739→2875 | L22-L50 | 两版本行 id 分别归属旧档与当前档，选档在有键／无键两态下同源 | 736 系列 r17 §3 20/20 |
| `tests/integration/download/738-deleted-redownload.test.js` | modified | 4903→4973 | L90-L102 | 删除后重下用例的播种补版本行归属，重下不复用旧归属 | 738 系列 r17 §3 实跑绿 |
| `tests/integration/download/_fixture.js` | modified | 2887→3150 | L8-L14, L34-L40, L58-L65 | 下载夹具提供 `versionIdOf`（委托 `latestForPage`），供各用例按当前版本行播种 | 全部 download 集成用例（r17 §2 全量绿） |
| `tests/integration/waterfall/_waterfall-fixture.js` | modified | 5559→6813 | L14-L22, L37-L51, L96-L116, L124-L130 | 补回面改为按同一工厂／同一依赖独立装配（域返回面已不携带）；`seed.localFile` 支持 `contentKey/versionId`；新增 `versionIdOf` 播种助手 | `756-pages-date-single-problem.test.js`、`736-keyless-version-current-file.test.js`、waterfall 全量 |
| `tests/integration/waterfall/routes.test.js` | modified | 5050→5114 | L42-L54 | 本地文件播种带版本 id，路由读面与域读面同源 | waterfall 路由集成 r17 §3 实跑绿 |
| `tests/integration/waterfall/view.test.js` | modified | 19726→19855 | L73-L85, L208-L220 | 两处视图用例播种补版本 id（P 页与 Y 单图），视图判定不吃旧归属 | waterfall view 集成 r17 §3 实跑绿 |
| `tests/unit/download/1066-static-version-selection.test.js` | modified | 4542→4747 | L35-L45 | 断言选择结果带出承诺宽高（2000x1000），静态选择与任务行承诺同一事实 | 该文件 4/4（r17 §3 seq 1066 files=5 tests=17 pass=17） |
| `tests/unit/waterfall/756-recovery-fact-boundary.test.js` | modified | 1610→1712 | L17-L23 | 按独立工厂装配 recovery，验证域返回面不带该能力、补回面仍可读 | 该文件 r17 §3 实跑绿 |
| `tests/integration/download/1066-alternate-size-binding.test.js` | added | 0→2618 | L1-L63 | 新增：替代小版承诺尺寸与实得字节相符→完成、不符→取件失败重试，不落本地文件与完成历史 | `fix-t2-green-dl01-tests.txt`：tests 6 / pass 6 / fail 0 |
| `tests/integration/download/721-keyless-version-local-complete.test.js` | added | 0→4526 | L1-L113 | 新增：无内容键换版后旧版文件不得充当当前版完成证据；请求必须新建任务、落独立文件（r9 仓外探针转仓内） | 该文件 r17 §3 实跑绿 |
| `tests/integration/download/728-keyless-version-queue.test.js` | added | 0→3941 | L1-L114 | 新增：在跑旧版任务时新版请求不得并进旧任务，两版各建任务、各写一份字节 | 该文件 r17 §3 实跑绿（seq 728 tests 5/5） |
| `tests/integration/download/736-keyless-version-current-file.test.js` | added | 0→2319 | L1-L36 | 新增：无键两版并存时卡片／预览／定位只认当前版本行归属的文件 | 该文件 r17 §3 20/20 批次内 |
| `tests/integration/waterfall/756-pages-date-single-problem.test.js` | added | 0→1884 | L1-L42 | 新增：页键与发布日期的读面不依赖本地文件选档（撤掉 `listFiles` 仍出料） | `fix-t2-green-scan-tests.txt` 同批 2/2 |
| `tests/unit/download/721-latest-vs-attribution.test.js` | added | 0→2179 | L1-L50 | 新增：「最新版」与「首扫归版」是两个问题——最新只答当前行，归版只答字节属于哪行，互不冒充 | 该文件 1/1（r17 §3 seq 721） |

### 2.3 账目 2 件

| 文件 | 变更 | 基线→当前字节 | 实测差异行段 | 改动的事实／归属 | 可运行证据 |
|---|---|---|---|---|---|
| `artifacts/B06/m1/rows-b06-all.csv` | modified | 11525→13002 | L1-L38 | 36 个 seq 的账目行：`loc` 只放 `src/…` 锚点、`test` 单列用例路径，7 行 note 按新事实更新（710／721／726／735／736／738／1066） | 36 行逐行用例实跑：`fix-t2-ledger-tests.txt`（TEST_FILES=63 / tests 105 / pass 105 / fail 0） |
| `artifacts/B06/fill.json` | modified | 22528→24233 | L1-L293 | 由上述 CSV 同名段生成（id／loc／ev／status／depends），与 CSV 逐行相等（ROWS=36 / FIELD_DIFF=0） | 同上一行；生成与核对见 `report-b06-m1-fix-t2.md` §5.2 |

**账目行段的边界说明（不隐去）**：基线快照 `D:/tmp/b06-second-r9/isolated` 只冻结
`src/`、`tests/`、`tools/`，不含 `artifacts/`，两账没有可做逐行 diff 的基线字节。
故本表对这两件按**整档**申报（`L1-L293`、`L1-L38`），由整档包含全部差异行；
其字节级变化另有独立见证：基线 `22528`／`11525` → 当前 `24233`／`13002`，
SHA-256 见 §3。脚本对这两件打印 `no_iso=2`，不把「无基线可比」伪装成「已逐行比对」。

## 3 绿态验证

### 3.1 I1 一致性校验（与 §1 同一条命令）

```bash
node D:/tmp/b06-m1/i1-check.cjs artifacts/B06/m1/report-b06-m1-fix-t3.md
```

原始输出（`artifacts/B06/m1/fix-t3-green-i1.txt`）：

```
actual=45
declared=45
undeclared=0
extra_declared=0
size_mismatch=0
uncovered_hunks=0
no_iso=2
NO_ISO artifacts/B06/fill.json
NO_ISO artifacts/B06/m1/rows-b06-all.csv
RESULT: PASS
```

逐项对应派单 §3 要求：

- `actual=45 / declared=45 / undeclared=0 / extra_declared=0`：申报集与字节差异集**双向相等**
  （零漏报、零多报），且每行的 `modified|added` 与字节数与实算一致（`size_mismatch=0`）。
- `uncovered_hunks=0`：36 个 modified 文件中，`git diff -U3` 产生的**每一个 hunk**
  都被该文件申报行段覆盖；9 个 added 文件按 `L1-L<总行数>` 覆盖整档。
- `no_iso=2`：仅两账因基线树不含 `artifacts/` 而按整档申报，已在 §2.3 显式说明，
  不参与「逐行 diff 一致」的宣称；其文件级差异另见 3.3。

### 3.2 基线差异集复算（脚本，非本报告自述）

`artifacts/B06/m1/fix-t3-baseline.txt`（`compare-baseline.cjs` 过滤候选面后）：

```
BASE_COUNT=822
SAME=786
DIFFS=36
MISSING=0
EXTRA src/server/db/migrations/025_version_attribution.sql
EXTRA src/server/db/migrations/026_download_task_expected_size.sql
EXTRA src/server/library/directory.js
EXTRA tests/integration/download/1066-alternate-size-binding.test.js
EXTRA tests/integration/download/721-keyless-version-local-complete.test.js
EXTRA tests/integration/download/728-keyless-version-queue.test.js
EXTRA tests/integration/download/736-keyless-version-current-file.test.js
EXTRA tests/integration/waterfall/756-pages-date-single-problem.test.js
EXTRA tests/unit/download/721-latest-vs-attribution.test.js
```

`DIFFS=36`（含两账）＋候选面 `EXTRA=9` ＝ **45**，与 §2 三组分项
（20＋23＋2）及 §1 红态 `actual=45` 三方一致。

### 3.3 零代码变动见证

候选指纹（`node D:/tmp/b05-fp.cjs`，覆盖 `src`＋`tests` 全部 829 文件）：

```
FILE=829 BYTES=57784
SHA=7e7f620e877999f0e7ae9299ad085f308eb61acd5221c888d0df30cad8a1e0eb
```

与派单给定值逐字符相同；`src/`、`tests/` 在本次整改前后无任何写入。

两账（本单只读）字节与 SHA-256：

| 文件 | 字节 | SHA-256 | 最后写入 |
|---|---|---|---|
| `artifacts/B06/fill.json` | 24233 | `0F7315D187859D888824D4B96D240E2E1F15F10748DF0948DDB0C1D11F31B673` | 2026-11-25T09:25:03 |
| `artifacts/B06/m1/rows-b06-all.csv` | 13002 | `236994CE440185F029AACA73670A6D431CA2CBC0A4800C6FDB4B8538952AB568` | 2026-11-25T09:25:03 |

两账 mtime 均停在 T2 完工时刻（09:25:03），本单写入只落在 `artifacts/B06/m1/report-b06-m1-fix-t3.md`
与三份证据文件（`fix-t3-red-i1.txt`、`fix-t3-green-i1.txt`、`fix-t3-baseline.txt`）。

## 4 自证与删除自检

### 4.1 最高要求第 2—5 项逐条表态

- **第 2 项（模块化，含四子条）**：本单零代码变动，未新增模块、未新增 `extends`、
  未新增全局／模块级可变状态（`@state-holder` 登记面不变）；申报表只描述既有模块的
  真实 `import`／调用边与归属事实，不引入新的依赖方向。单文件体积不受影响
  （`src`＋`tests` 829 文件指纹不变）。申报表按「生产改动／用例改动／账目」分组，
  与 §2.1—§2.3 的功能边界一致，不为凑数合并条目。
- **第 3 项（禁止补丁套补丁）**：本次修的是「申报口径」这一表示层根因——删除按单轮增量
  手抄的做法，改为 r9 基线以来唯一全量累计表；没有新增第二份申报表、没有在旧申报上追加
  补丁行，也没有改动任何业务规则的第二实现。每文件只出现一次，行段只有一份来源（脚本实算）。
- **第 4 项（禁止给不存在的东西加判定）**：校验脚本不解析中文散文，只读结构化事实
  （路径、类型、字节、行段）；不为「可能还有的改动」设白名单或豁免目录，候选面边界与
  r17 §1 完全一致（`src/**`、`tests/**`＋两账）。`no_iso=2` 是既存事实的显式披露，
  不是跳过校验的分支：两账仍被要求整档覆盖。
- **第 5 项（修改空间）**：单一表示——「r9 以来改了什么」只在本报告 §2 回答一次，
  §1／§3 只引用同一脚本的同一口径；后续小改动只需在同一张表内改一行并重跑同一条命令，
  不牵涉其他文档或代码。

### 4.2 删除自检（一行结论）

**删除自检**：把本次新增的「全量申报表＋I1 校验脚本」整层拿掉，r17 指出的申报缺口仍在
（21≠45），问题确由该层解决；而代码、用例、两账本体无变化，故修的是根因表示层，不是症状。

### 4.3 单一权威声明

本报告（`artifacts/B06/m1/report-b06-m1-fix-t3.md`）§2 是 **r9 基线
（`D:/tmp/b06-second-r9/candidate-end.json`）以来唯一全量累计改动申报**，
取代 `report-b06-m1-fix-t2.md` §5.1／§5.2 及其之前各轮的单轮增量申报；
不再保留第二份并行申报表。后续如需变更，只在本表上改并重跑 §1 命令。

## 5 末行

B06_M1_FIX_T3: DONE 1 / PARTIAL 0
