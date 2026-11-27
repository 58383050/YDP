# B06 M1 整改 T2 — 按二审 r10 根因归并表整修

依据：`artifacts/B06/review/B06-m1-build-second-r10.md`（`PASS 8 / FAIL 6`，`ROOTCAUSE_ALIGN: 分歧 2`）。
工作清单：§7 根因归并表五行「缺少的唯一事实或归属」，逐行修；不按 R14 编号打补丁。

派单越界检查：无。授权面＝本单 MUTATE 目录与 r10 点名的实现文件；未做构建、e2e、Playwright、git 写操作。

## §1 首扫版本归属（盘上字节属于哪版）

**根因**（r10 §7 第 1 行）：`scanner.js` 对新文件用文件名身份（站点/PID/页）向
`versions.latestForSourcePage` 取「最新行 id」并登记为版本归属；最新行只回答「现在哪版」，
不回答「盘上这些字节属于哪版」。该未验证归属被下载准入、卡片下载态、预览、定位、重下
五个出口共同信任，产生「旧字节冒充当前版 → local_complete/已下载/旧字节预览/删除后报 deleted」。

**改法**（唯一事实＝内容键全等）：

- `src/server/platform/works/versions.js:83–95` 新增 `versionIdOfContent({source,sourcePid,pageKey,contentKey})`：
  只在文件实测内容键与同站点/PID/页的版本行 `content_key` 全等时返回该行 id；缺键（P 站常态）返回 `null`。
  不按文件名、不按「最新」推断。
- `src/server/library/scanner.js:44–56`：文件内容键只算一次；字节未变时保留既有归属（该归属是对
  这批字节建立的事实），字节变化时仅经 `attributeVersion` 重新对版；删掉 `versionIdOf` 默认空函数与按名推断。
- `src/server/library/repository.js:77`：`version_id = excluded.version_id`——归属随字节走，无法验证时
  允许显式清空，不再用 `COALESCE` 保留旧声明。
- `src/server/library/routes.js:22–30`：扫描装配只注入 `versions.versionIdOfContent`，删除
  `createLibraryServices` 的 `versionIdOf` 参数与默认实现（r10 §8 指出的无调用形态）。
- `src/server/library/naming.js:51–63`：`identityOf(parsed)` 复用已解析结果，扫描同一文件名只解析一次。

**红侧**（r10 反例 `D:/tmp/b06-m1/review-r10/scan-first-after-update.test.mjs`，整改前）：

```
# SCAN_AFTER_UPDATE {"source":"P",...,"scannedVersionId":2,...,"card":"downloaded",
"preview":"Audit/910 p0 Audit.jpg","previewHash":"fb5fc5ff…d139a2","created":false,
"reason":"local_complete","tasks":0,"stateAfterDeletingOnlyOldBytes":"deleted"}
1..2 / # pass 0 / # fail 2
```

**绿侧**（同命令，整改后；原文 `artifacts/B06/m1/fix-t2-green-scan.txt`）：

```
# SCAN_AFTER_UPDATE {"source":"P",...,"scannedVersionId":null,...,"card":"not_downloaded",
"preview":null,"reveal":null,"created":true,"tasks":1,"stateAfterDeletingOnlyOldBytes":"not_downloaded"}
# SCAN_AFTER_UPDATE {"source":"Y",...,"scannedVersionId":1,...}   // 旧字节按摘要归 v1，不冒认 v2
1..2 / # pass 2 / # fail 0
```

**仓内用例**：`tests/integration/download/710-local-complete-library-scan.test.js` 的四个旧断言
（按标题即知依赖「按名取最新」）改写为同一事实的四个面，5/5 通过（`fix-t2-green-scan-tests.txt`）：

1. `710/721 扫描入库无内容键 P 版本：字节无法验证归版，不冒充当前版`（归属 null、卡 not_downloaded、请求建任务）
2. `710/726 扫描入库：有原生摘要的站点按实测字节归版，无键 P 版本不冒充当前版`（Y 归 v1、P 为 null）
3. `710/738 扫描入库可验证当前版被外部删除：归属保留，deleted 且预览定位不回退`
4. `710/726 重扫：字节不变保留已验证归属，字节替换按实测摘要重新对版`

**删除自检**：删的是「按文件名猜最新」这一归属来源，换成内容键事实；未保留按名分支、
未加新旧两套归属、未对既有库做后置迁移修补。删后单版扫描集成由 1/4 转绿，证明该事实本身
（而非删代码）承担了缺口。

## §2 最新版查询单一权威

**根因**（r10 §6/§8）：同一「每来源每页最新行」有三处生效写法——`versions.latestVersionRows`
（id 升序取末值）、`versions.latestForSourcePage`（SQL `ORDER BY id DESC` 首次匹配）、
`admission.latestPageRow`（行集 filter 后 `.at(-1)`）。另有两处无调用形态：`createLibraryServices`
的 `versionIdOf` 参数（全仓调用点无一传入）、`scanner` 的默认空函数。

**改法**：

- 删除 `latestForSourcePage`；`versionIdOfContent` 只回答内容归属，不参与「最新」判定。
- `src/server/platform/works/admission.js:102–109`：`latestPageRow` 委托
  `latestVersionRows(prior.map(versionFacts))`；`provenByFacts` 改读同一投影（`contentKey`），
  单页路径同样先投影（`:148`）——比较口径与读面一致。
- `rg -n "ORDER BY .*DESC" src/server/platform/works/versions.js src/server/library src/server/waterfall/repository.js src/server/download`
  零命中：最新规则只剩 `latestVersionRows` 一处。
- 无调用形态全部删除（`versionIdOf` 参数、默认空函数、文件名二次解析），未留别名或包装。

**红/绿**：本节无独立可运行反例（r10 同样只能静态判：现有数据使两实现指向同一行）。红侧＝r10 §6/§8
的两实现与三处无调用形态；绿侧＝上述删除后的 `rg` 零命中，加上新用例
`tests/unit/download/721-latest-vs-attribution.test.js`「721/726/735 最新版与首扫归版是两个问题」：
`latestForPage → v2`、`versionIdOfContent(key-one) → v1`、未知键/null → null（1/1 通过；原 601 两例留在
`tests/unit/platform/works-versions.test.js`，本单未改该文件）。

**删除自检**：删的是第二套「最新」实现（`latestForSourcePage` 的 SQL DESC）和三处无调用形态；
不是给现有实现加分支或加兼容层。`rg` 零命中 + 新用例 1/1 证明删的是根因（重复实现与无用公开面），
不是只掩盖症状。

## §3 1066 尺寸绑定（替代候选承诺 → 实得字节）

**根因**（r10 §7 第 2 行）：选择阶段按站点声明挑「与原图同尺寸的更小静态版」，但该承诺没有
随任务落到完成条目；完成校验只验 1700×770 最低门槛。声明 2000×900、实得 1800×800 的替代图
仍 `completed` 并写图库。

**改法**：

- `src/server/download/source-selection.js:56–64`：仅 lossy（同尺寸小版）选择返回
  `expectedWidth/expectedHeight`＝原件声明宽高。
- `src/server/db/migrations/026_download_task_expected_size.sql:3–4`：任务行持久化承诺尺寸，
  恢复后的任务同样可核验。
- `src/server/download/service.js:140–143,163–167,235–236`：建任务写入承诺；取件成功即用
  `expectedSizeOf(task)` 调 `verifyOriginal`。
- `src/server/download/size-admission.js:12–22,32,39`：`assertDimensions(meta, expected)` 在最低门槛外
  增加「实得宽高 === 承诺宽高」；不符抛 `download_size_mismatch_*`，按取件失败重试，不落完成条目。

**红侧**（r10 反例 `dl01-actual-variant.test.mjs`，整改前；`fix-t2-red-dl01.txt`）：

```
# DL01_ALT {...,"status":"completed","lossy":1,"actual":[1800,800],"declared":[2000,900],
"history":[{...,"fileRelPath":"Audit/910 Audit.jpg"}],"files":[{...,"rel_path":"Audit/910 Audit.jpg"}]}
1..1 / # pass 0 / # fail 1
```

**绿侧**（`fix-t2-green-dl01.txt`）：

```
# DL01_ALT {...,"status":"failed","lossy":1,"actual":[1800,800],"declared":[2000,900],
"history":[],"files":[]}
1..1 / # pass 1 / # fail 0
```

**仓内用例**：`tests/integration/download/1066-alternate-size-binding.test.js` 两例（不符失败不登记／
相符完成并登记，2/2）；`tests/unit/download/1066-static-version-selection.test.js` 增断言
「选择结果带出承诺宽高」（4/4；与 `1066-alternate-size-binding.test.js` 两例合跑 6/6）。

**删除自检**：修的是承诺从未落到完成条目这一根因；未在 UI 事后标「lossy」、未在准入重复校验
同一不变量、未给非 lossy 选择强加尺寸承诺（见 §6 [选择] T2-2）。

## §4 DPY 输出边界与目录枚举读者

**根因**（r10 §6/§7 第 3 行）：`pagesOf` 先调 `cardsOf`（本卡原图选档），只为取页键与日期；
本地选档不存在时 DPY 页日期随之失效。目录枚举 `listSubdirs` 放在 `scanner.js` 内，却被
`renamer.js:19,153,293` 独立消费，扫描能力移走时枚举仍在——两个问题共用出口，不共灭。

**改法**：

- `src/server/waterfall/repository.js:169–184`：`pagesOf` 直接从已发布行、`sourcesOf` 与
  `pageKeysOf(versionRowsOf)` 出料，不再经过 `cardsOf`；输出仍只有 `{workId,pageKey,postedAt}`。
- `src/server/library/directory.js:3–9` 新建目录枚举措口；`scanner.js:10,66,81` 与
  `renamer.js:7` 同读该导出。移走扫描编排不再带走改名分组所需的枚举。

**红侧**（r10 反例 `dpy-co-death.test.mjs`，整改前；`fix-t2-red-dpy.txt`）：

```
# DPY_READ {"before":[{"workId":1,"pageKey":"p0","postedAt":100},{"workId":1,"pageKey":"p1","postedAt":100}],
"admittedAfter":2,"error":"local selection absent"}
1..1 / # pass 0 / # fail 1
```

**绿侧**（`fix-t2-green-dpy.txt`）：

```
# DPY_READ {"before":[…p0,p1…],"admittedAfter":2,"after":[…p0,p1…]}
1..1 / # pass 1 / # fail 0
```

**仓内用例**：`tests/integration/waterfall/756-pages-date-single-problem.test.js` 两例——撤掉
`libraryRepo.listFiles` 后页日期与准入页并集照常出料；有卡片时页日期仍只取发布事实（2/2）。

**删除自检**：修的是输出边界（读面不再依赖无关选档）与枚举归属；未在 DPY 消费端复制一份
页日期算法，也未给 `cardsOf` 加可选参数绕过。

## §5 账目申报（逐文件、逐段依据；两账同一实际表示）

### 5.1 候选改动逐文件、逐段

| 文件 | 段 | 改动的事实／归属 | 可运行证据 |
|---|---|---|---|
| `src/server/platform/works/versions.js` | `:10–16` / `:20–30` / `:83–95`；删除旧 `latestForSourcePage` | 最新行唯一规则；版本行投影导出；首扫内容归版 | `721-latest-vs-attribution.test.js`；`works-versions.test.js`（601 两例）；`710-local-complete-library-scan.test.js`；r10 scan 探针 |
| `src/server/platform/works/admission.js` | `:101–104` / `:102–109` / `:148` | `latestPageRow` 委托唯一最新规则；比较读同一投影 | `721-latest-vs-attribution.test.js`、crawl/admission 全量用例 |
| `src/server/library/naming.js` | `:51–63` | 站点身份单次解析（`identityOf`），`parseFileIdentity` 同源 | `710-local-complete-library-scan.test.js`、736 系列 |
| `src/server/library/directory.js` | `:3–9`（新增） | 目录枚举独立出口 | `scanner.test.js`、`renamer-subdir.test.js` |
| `src/server/library/scanner.js` | `:10` / `:22` / `:44–56` / `:66,81` | 扫描只做编排；归版只走 `attributeVersion` | 同上 + r10 scan 探针 |
| `src/server/library/renamer.js` | `:7` | 改名分组枚举改读目录模块 | `renamer-*.test.js` |
| `src/server/library/repository.js` | `:77` | 版本归属随字节走，可显式清空 | 扫描/重扫四例 |
| `src/server/library/routes.js` | `:16` / `:22–30` | 删除无调用参数；注入内容归版 | 扫描集成 + r10 scan 探针 |
| `src/server/waterfall/repository.js` | `:169–184` | `pagesOf` 不依赖本地选档 | `756-pages-date-single-problem.test.js`；r10 dpy 探针 |
| `src/server/download/source-selection.js` | `:56–64` | 替代小版承诺宽高 | `1066-static-version-selection.test.js` |
| `src/server/download/size-admission.js` | `:12–22` / `:32` / `:39` | 承诺与实得尺寸对账 | `1066-alternate-size-binding.test.js`；r10 dl01 探针 |
| `src/server/download/repository.js` | `:23–24` / `:31–47` | 任务行持久化承诺尺寸 | 同上 |
| `src/server/download/service.js` | `:140–143` / `:163–167` / `:235–236` | 建任务落承诺；完成校验传承诺 | 同上 |
| `src/server/db/migrations/026_download_task_expected_size.sql` | `:3–4`（新增） | 任务行两列 | 迁移由 `migrate()` 自动装载（全部集成用例） |
| `tests/integration/download/710-local-complete-library-scan.test.js` | 5 例（1 保留、4 改写） | 扫描归版四判格 | 5/5（`fix-t2-green-scan-tests.txt`） |
| `tests/integration/download/1066-alternate-size-binding.test.js` | 2 例（新增） | 尺寸绑定正反例 | 2/2 |
| `tests/unit/download/1066-static-version-selection.test.js` | 1 断言 | 选择结果带承诺 | 4/4 |
| `tests/integration/waterfall/756-pages-date-single-problem.test.js` | 2 例（新增） | 页日期与选档分离 | 2/2 |
| `tests/unit/download/721-latest-vs-attribution.test.js` | 1 例（新增） | 最新 vs 归版两问题分离 | 1/1 |

生产源码 14 件（含 1 迁移、1 新模块）＋用例 5 件；无其它生产文件改动。r10 §3 指出的
「申报不覆盖候选」在本节按文件、按行段逐项列出，`artifacts/B06/m1/contract-t2.json`
快照为 `modules=303 seq=74/36 missing=0 state=4`。

**[范围说明]** `src/server/library/directory.js` 与 `src/server/db/migrations/026_download_task_expected_size.sql` 是 r10 §7 根因所必需、但 r10 未逐字点名的两处新增：前者把「库目录枚举」从扫描编排中拆出（r10 §6 指出 renamer 独立消费该枚举，留在 scanner 即共灭违规），后者把 lossy 替代版承诺尺寸随任务行持久化（完成校验在恢复后仍须同一事实，不存任务行则无法在完成时对账）。两者均为根因修复，不是补丁层。

### 5.2 两账同源（loc／ev／status 同一表示）

- `artifacts/B06/m1/rows-b06-all.csv` 36 行：`loc` 只放 `src/…` 锚点（去掉原先混入的
  `tests/…:行`），`test` 放用例路径；7 行 note 按新事实更新（710／721／726／735／736／738／1066）。
- `artifacts/B06/fill.json` 由该 CSV 同名段生成（id／loc／ev／status／depends），逐行核对：
  `ROWS=36 FIELD_DIFF=0`（loc／ev／status 三类逐行相等）。
- 全部 36 行用例路径实跑：`TEST_FILES=63`、`tests 105 / pass 105 / fail 0`
  （`artifacts/B06/m1/fix-t2-ledger-tests.txt`）。
- 721／726／735 增列 `tests/unit/download/721-latest-vs-attribution.test.js`（最新与归版分离的直接证据）；
  1066 增列不可知尺寸与替代尺寸两文件，均实跑通过。

**删除自检**：修的是「申报面不覆盖候选、两账各用一套表示」这一根因——申报扩到全部 14 个生产文件
（含 2 处根因必需的新增）与 5 个用例，`fill.json` 由 CSV 同名段生成，不是只把两处差异字段补平。

## §6 第 2—5 项自证

**最高要求 1（功能完整）**：本 M 的 36 seq 逐行有 loc 与可运行 ev；8 行 UI 段
（708／717／718／724／732／733／738／739）`depends=@B06-M2`，其余已实现行均有仓内用例；
r10 的六个 FAIL 对应反例（scan-first／dl01／dpy／两账字段）全部转绿或转一致。

**第 2 项（模块化，含四子条）**：

- 依赖接口：新消费面只认导出——`versions.versionIdOfContent`、`directory.listSubdirs`、
  `naming.identityOf`；无深引用对方内部路径，未读写他模块内部字段（库表仍只由各域 repository 写）。
- 单一职责：移走「扫描编排」→ 只剩 `createScanner` 输出失效，枚举改由 `directory.js` 独立存亡；
  移走「本卡原图选档」→ `cardsOf/previewFacts/revealTarget` 一起失效，`pagesOf` 不受牵连（dpy 探针）。
- 组合优先：全仓 `extends` 仍为 0（`library/rename-undo.js:6` 未改）；新依赖均函数注入。
- 状态纪律：未新增模块级可变状态；`@state-holder` 登记四处未变（`state-holder-registry` 3/0）。
- 单文件体积：代码后缀 `CODE_COUNT=0`（数据 JSON 不计，见 PLAYBOOK §13）。

**第 3 项（禁止补丁套补丁）**：每条规则只有一处权威——最新＝`latestVersionRows`；首扫归版＝
`versionIdOfContent`；同内容比较＝`content-key`／`sameContent`；尺寸承诺＝任务行 + `assertDimensions`；
页日期＝`pagesOf` 直接投影。改动是删除第二实现与替换归属来源，不是叠层。

**第 4 项（不给不存在的东西加判定）**：删除 `versionIdOf` 参数、scanner 默认空函数、文件名二次解析
（均无生产调用）；`expected*` 只在 lossy 分支产生、只在有 bytes 的取件路径校验；迁移列只为该分支存在；
未对上层已保证的 `explicitClick`／批量拒绝再加一遍。

**第 5 项（修改空间）**：同事实单点表示——版本行投影、最新规则、归版规则、尺寸承诺、页日期各一处；
新增模块按问题边界（目录枚举）而非按补丁拆；账目由 CSV 生成 fill，避免两份手写。

**[选择] T2-1**：无内容键版本行（P 常态）的扫描文件不登记版本归属，因而卡片显示未下载、
点击会新建任务（路径被占时以 `-1` 命名，不覆盖）。替代方案：①按文件名认最新（r10 判定的缺陷本身，
不采用）；②按实测宽高对版（尺寸不是内容身份，GM-207 明确「不因视觉相似就认同一文件」，不采用）。
依据：GM-024／GM-141 的「完整相同图片／真实完整原始文件」须可验证；下载写入与内容键对版是仅有的两条验证路径。

**[选择] T2-2**：同尺寸承诺只约束 lossy 替代小版，不约束原件自身。原件声明宽高是站点对同一
对象的元数据，实得差异不构成「替代版尺寸不实」；替原件加同尺寸硬校验会拒绝合法原图。

**[选择] T2-3**：`local_file.version_id` 用显式赋值（可清空）而非 `COALESCE` 保留。
替代方案会保留「旧字节 + 新版本 id」的旧声明，正是 r10 要消除的错误事实。

**gate（整改后亲跑）**——`artifacts/B06/m1/fix-t2-gate.txt`：

```
node --test           tests 1681 / pass 1680 / fail 0 / skipped 1
CODE_COUNT            0
verify-batch-plan     PASS V1–V7
verify-schedule       PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
verify-batch-table    PASS BATCH-TABLE B06
verify-readers        PASS ZERO-READER keys=1349
package                PASS_PACKAGE_CHECKS_ONLY（files 102 / G 536）
ledger tests           TEST_FILES=63 / tests 105 / pass 105 / fail 0
```

B06_M1_FIX_T2: DONE 5 / PARTIAL 0
