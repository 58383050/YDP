FIRST_REVIEW_FULL: FAIL/2

# B06 M1 施工全量审核（一审 r15）

- 席别／轮次：一审 r15（独立会话，Codeg 助手列表顺序席）。
- 被审候选：当前仓库 `src/**`、`tests/**`、`artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv`。
- 差异基线：`D:/tmp/b06-second-r9/candidate-end.json`（822 件）。本席实测：`BASE_COUNT=822 SAME=795 DIFFS=27 MISSING=0`，另新增 `src/tests` 件 4 个（`src/server/db/migrations/025_version_attribution.sql`、`tests/integration/download/721-keyless-version-local-complete.test.js`、`728-keyless-version-queue.test.js`、`736-keyless-version-current-file.test.js`）。
- 改动申报：`artifacts/B06/m1/report-b06-m1-fix-p.md`。
- 判据：`D:/tmp/b06-m1-checklist.md`——§2 `Q3-1`—`Q3-6` 六条 ＋ §3 八条 `R14-1`—`R14-8`，共 **14 项**。
- 取证根：探针 `D:/tmp/b06-m1/probes/`；本席复跑输出 `D:/tmp/b06-m1/review-r15-{red,green}-*.tap.txt`、`D:/tmp/b06-m1/evidence-r15-rows-rerun.txt`。

## 0 派单越界检查

逐项核对四项：①是否给出施工步骤——未给出，派单只指向判据清单与证据命令；②是否预下合规结论——未预下，结论由本席独立取证；③是否把引用当作要求——清单所列 A/R/N/K 为既往 FAIL 项标识，本席按对应测试文件实跑，未照抄既往判定；④范围块——`BATCH=B06`／`SEQ=708-739,1030,1031,1066,1070`／`MUTATE=artifacts/B06/review/**` 正确，唯一报告路径 `artifacts/B06/review/B06-m1-build-first-r15.md`。

**派单越界检查：无**

## 1 判定总表（14 项）

| # | 项 | 判定 | 一句话证据 |
|---|---|---|---|
| 1 | Q3-1 seq721（GM-141） | PASS | 探针红 `second.created=false/reason=local_complete/taskCount=1` → 绿 `created=true/taskCount=2/secondBytes=v2` |
| 2 | Q3-2 seq726（GM-207 前后段） | PASS | 后段红 `downloaded` → 绿 `not_downloaded/preview=null`；前段两态均 `downloaded`（共享） |
| 3 | Q3-3 seq728（GM-279） | PASS | 红 `created=false/reason=task_exists/id=1` → 绿 `created=true/id=2`，两任务完成各留字节 |
| 4 | Q3-4 seq735（GM-287） | PASS | 红 `taskCount=1/onDisk=1` → 绿 `taskCount=2/onDisk=2` |
| 5 | Q3-5 seq736（GM-299） | PASS | 红 `downloaded`＋预览/定位供 v1 字节 → 绿 `not_downloaded/preview=null/reveal=null` |
| 6 | Q3-6 公开面 recovery/stop | PASS | 红两键 `present=true/prodReaders=0` → 绿两键 `ABSENT` |
| 7 | R14-1 功能完整（36 行逐行） | **FAIL** | 32 行成立；721/726/735/736「已实现」在扫描入库路径上被 R14-4 推翻（同一业务事实两套判定） |
| 8 | R14-2 I1 改动完备性 | PASS | 申报分解 10 源＋1 迁移＋3 新用例＋15 既有用例/夹具＋2 账目＝31＝27 DIFF＋4 新件 |
| 9 | R14-3 I2 红→绿复现 | PASS | A1—A5／R4-1/2/3／N1/2/3／K1—K5 与 r8 两阻断本席自跑全绿 |
| 10 | R14-4 I4 联动反证 | **FAIL** | 修改面按 `version_id` 认档；未改动的扫描入库不写 `version_id` → 同卡扫描件被判 `not_downloaded` 并重复下载（基线为 `downloaded`／`local_complete`） |
| 11 | R14-5 I3 消费端反证 | PASS | 53/53 消费面断言绿；跨层算点/落库/事件/读面单点核对 |
| 12 | R14-6 模块化四子条 | PASS | 接口依赖、单一职责共灭、`extends` 0 新增、状态持有者 4 处与快照一致 |
| 13 | R14-7 根因归并 | PASS | 本轮 1 条根因：本地文件版本归属无唯一写入方（含扫描入库）；R14-1/R14-4 同源 |
| 14 | R14-8 禁止补丁套补丁/无主判定 | PASS | 无重复权威实现、无零调用公开面/不可达分支；Q3-6 已删两零读者键 |

结论：**PASS 12 / FAIL 2**。阻断根因 1 条（R14-4），其账目表现落在 R14-1 的 721/726/735/736 四行。

## 2 Q3 补疑探针（本席复跑）
探针命令：红＝`node --test --test-reporter=tap <探针>`（默认根 `D:/tmp/b06-second-r9/isolated`）；绿＝前置 `$env:B06_PROBE_ROOT="D:/program files/tools/codeg-YDP"` 后同命令。本席六个探针均在两侧实跑。

### Q3-1 · seq 721（GM-141）

- 红（isolated）exit=1：`Q3_1={"versions":[{id:1,content_key:null},{id:2,content_key:null}],"first":1,"second":{"created":false,"reason":"local_complete"},"taskCount":1,"onDisk":["910 p0 画师甲.jpg"],"secondBytes":null}`——旧原图在盘把同路径无键新版判成 `local_complete`。
- 绿（worktree）exit=0：`Q3_1={"second":{"created":true,"id":2},"taskCount":2,"files":["画师甲/910 p0 画师甲.jpg|present=1","画师甲/910 p0 画师甲-1.jpg|present=1"],"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"secondBytes":"q3-1-p-original-v2"}`。
- 判定：**PASS**。第二次请求建独立任务、第二份字节为 v2，未以同路径旧文件判本地完成。

### Q3-2 · seq 726（GM-207 两个独立义务）

- 后段（P 双无键换版，旧文件在盘）——红 exit=1：`Q3_2A={"versions":[1,2],"card":{"downloadState":"downloaded","present":1,"owned":1,"relPath":"画师甲/910 p0 画师甲.jpg"},"preview":"画师甲/910 p0 画师甲.jpg","reveal":"画师甲/910 p0 画师甲.jpg"}`——旧内容被当当前版。绿 exit=0：`Q3_2A={"card":{"downloadState":"not_downloaded","present":null,"owned":null},"preview":null,"reveal":null}`——旧档不再供当前版。
- 前段（Y 与 P 等键跨站共享）——红绿两态一致：`Q3_2B={"card":{"downloadState":"downloaded","present":1,"relPath":null},"preview":"画师甲/302 画师甲.jpg","reveal":"画师甲/302 画师甲.jpg"}`——借字节不借本卡路径，共享成立。
- 判定：**PASS**。前段（共享）与后段（分别管理）分列两结论，未合并为单条「共享」。

### Q3-3 · seq 728（GM-279）

- 红 exit=1：`Q3_3={"second":{"created":false,"reason":"task_exists","id":1},"firstVersionId":1,"secondVersionId":2}`——队列按作品+页把新版并进旧任务。
- 绿 exit=0：`Q3_3={"second":{"created":true,"id":2}}`；`Q3_3_AFTER={"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"],"bytesByPath":{"…-1.jpg":"q3-3-p-original-v2","….jpg":"q3-3-p-original-v1"}}`——两任务各留一份字节。
- 判定：**PASS**。

### Q3-4 · seq 735（GM-287）

- 红 exit=1：`Q3_4_ADMIT={"result":"versioned","versionIds":[2]}`；`Q3_4={"second":{"created":false,"reason":"local_complete"},"taskCount":1,"onDisk":["910 p0 画师甲.jpg"]}`。
- 绿 exit=0：`Q3_4={"second":{"created":true,"id":2},"taskCount":2,"onDisk":["910 p0 画师甲-1.jpg","910 p0 画师甲.jpg"]}`——可数交付：实际任务数 2、在盘文件数 2。
- 判定：**PASS**。

### Q3-5 · seq 736（GM-299）

- 红 exit=1：`Q3_5={"card":{"downloadState":"downloaded","present":1},"preview":"画师甲/910 p0 画师甲.jpg","previewBytes":"q3-5-p-original-1800x800","reveal":"画师甲/910 p0 画师甲.jpg","revealBytes":"q3-5-p-original-1800x800","v1":"…1800x800","v2":"…2000x900"}`——三消费者都供旧版 v1 字节。
- 绿 exit=0：`Q3_5={"card":{"downloadState":"not_downloaded","present":null},"preview":null,"previewBytes":null,"reveal":null,"revealBytes":null}`。
- 判定：**PASS**。卡片下载态、`previewFacts.relPath`、`revealTarget.relPath` 同源为空，未回退旧版；已同时写路径与字节。

### Q3-6 · 公开面（`waterfall.domain.recovery` / `download.domain.stop`）

- 红 exit=1：`Q3_6={"verdict":[{"object":"waterfallDomain","key":"recovery","present":true,"prodReaders":0,"testReaders":2,"verdict":"TEST_ONLY/ZERO_READER"},{"object":"downloadDomain","key":"stop","present":true,"prodReaders":0,"testReaders":1,"verdict":"TEST_ONLY/ZERO_READER"}]}`。
- 绿 exit=0：`Q3_6={"verdict":[{"object":"waterfallDomain","key":"recovery","present":false,"prodReaders":0,"testReaders":1,"verdict":"ABSENT"},{"object":"downloadDomain","key":"stop","present":false,"prodReaders":0,"testReaders":0,"verdict":"ABSENT"}]}`——两键已不在返回对象上。
- 判定：**PASS**。逐键按对象级取证（非按同名属性跨对象汇总）。
## 3 R14-1—R14-8 逐条

### R14-1 功能完整（36 行逐行）——**FAIL（4 行）**

账目自洽：`node D:/tmp/b06-m1/verify-rows-r15.cjs` → `CSV_ROWS=36 FILL_ROWS=36`、`SEQ_SET_EQUAL=true`、`FIELD_DIFF_TOTAL=0 LOC_FAIL_TOTAL=0`、`EV_BAD_COUNT=0`。113 个 `loc` 锚逐行回读均落在实存文件的实际行（脚本对每个锚打印 `LOC seq 文件:行 :: 代码`）。状态分布：已实现 28 / 待依赖 8（708,717,718,724,732,733,738,739 均 `@B06-M2`）。每行 `ev` 命令本席实跑（下表 `tests/pass/fail`，exit 均为 0）。

| seq | status | ev tests/pass/fail | 备注 |
|---|---|---|---|
| 708 | 待依赖 | 5/5/0 | @B06-M2（前端点击） |
| 709/710/711 | 已实现 | 1/1/0 | |
| 712 | 已实现 | 2/2/0 | |
| 713/714/715 | 已实现 | 1/1/0 | |
| 716 | 已实现 | 3/3/0 | |
| 717/718 | 待依赖 | 1/1/0 | @B06-M2（面板 UI） |
| 719 | 已实现 | 4/4/0 | |
| 720 | 已实现 | 3/3/0 | |
| 721 | 已实现 | 3/3/0 | **状态被 R14-4 推翻（扫描入库路径）** |
| 722/723 | 已实现 | 2/2/0;3/3/0 | |
| 724 | 待依赖 | 1/1/0 | @B06-M2 |
| 725 | 已实现 | 1/1/0 | |
| 726 | 已实现 | 10/10/0 | **状态被 R14-4 推翻（前段共享，扫描入库路径）** |
| 727 | 已实现 | 1/1/0 | |
| 728 | 已实现 | 5/5/0 | |
| 729/730/731 | 已实现 | 1/1/0 | |
| 732/733 | 待依赖 | 1/1/0 | @B06-M2 |
| 734 | 已实现 | 2/2/0 | |
| 735 | 已实现 | 2/2/0 | **状态被 R14-4 推翻（扫描入库路径）** |
| 736 | 已实现 | 15/15/0 | **状态被 R14-4 推翻（扫描入库路径）** |
| 737 | 已实现 | 1/1/0 | |
| 738 | 待依赖 | 10/10/0 | @B06-M2（用户点击段未交付，服务端段成立） |
| 739 | 待依赖 | 1/1/0 | @B06-M2 |
| 1030 | 已实现 | 4/4/0 | |
| 1031 | 已实现 | 1/1/0 | |
| 1066 | 已实现 | 10/10/0 | |
| 1070 | 已实现 | 1/1/0 | |

- 每行 `loc` 与 `ev` 三者自洽，`待依赖` 行的 `depends` 均为 `@B06-M2` 且写明依赖点。
- **FAIL 点（4 行）**：721/726/735/736 标「已实现」，其 `ev` 只覆盖下载写入方（下载完成登记 `version_id`）、不覆盖扫描入库写入方。对同一业务事实（盘上已有本卡真实完整原图），下载写入的卡判 `downloaded`，扫描入库的卡判 `not_downloaded` 并重复下载（见 R14-4 实测）。故这 4 行「状态是否成立」为**不成立**，R14-1 判 FAIL；根因单列于 R14-7。

### R14-2 I1 改动完备性——**PASS**

`node D:/tmp/b06-m1/compare-baseline.cjs "D:/program files/tools/codeg-YDP"` → `BASE_COUNT=822 SAME=795 DIFFS=27 MISSING=0`；新 `src/tests` 件 4。实际字节差异集＝27 DIFF＋4 新件＝31 件。申报（`report-b06-m1-fix-p.md` §4／§1）分解：下载与瀑布源文件 10 ＋ 迁移 1（`025_version_attribution.sql`）＋ 新用例 3 ＋ 既有用例/夹具 15 ＋ 账目 2（`fill.json`、`rows-b06-all.csv`）＝31，逐类与实测差异一致，无未申报文件/行段。

- 27 DIFF 含：`download/{admission,domain,repository,service,version-identity}.js`、`library/repository.js`、`platform/works/versions.js`、`waterfall/{domain,page-identity,repository}.js`（10 源）＋ 15 个 `tests/integration|unit/...` 用例/夹具 ＋ 2 账目。
- 观察（不阻断）：申报称「既有夹具与用例只补版本归属播种、不改断言」，实测 `1066-pixiv-unknown-size.test.js:112-116` 新增 `deepEqual(Object.keys(domain))` 六键断言、且不再调用 `domain.stop()`，`756-recovery-fact-boundary.test.js:20-21` 改写为 `env.domain.recovery === undefined`；二者是 Q3-6 删面面的合理连带修改，但申报措辞不准确（见 §5）。

### R14-3 I2 原 FAIL 项红→绿复现——**PASS**

本席自跑（`node --test --test-reporter=tap <文件>`），全绿：

| 项 | 复跑对象 | tests/pass/fail |
|---|---|---|
| A1 读故障逃出生命周期 | `tests/unit/download/720-file-read-error-retry.test.js` | 1/1/0 |
| A2 缺会话跨站取图 | `tests/unit/download/1066-absent-session-stop-at-source.test.js` | 3/3/0 |
| A3 同内容跨站共享 | `tests/integration/download/726-cross-site-shared-status.test.js` | 3/3/0 |
| A4 738 空函数 | `tests/integration/download/738-deleted-redownload.test.js`＋`588-redownload-triggers.test.js` | 5/5/0 |
| A5 零调用公开面 | `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1334` |
| R4-1 同路径旧内容短路 | `tests/integration/download/726-same-path-version-boundary.test.js` | 1/1/0 |
| R4-2/K2 来源回链徽标共灭 | `tests/unit/waterfall/726-badge-source-split.test.js`（3/3/0）＋`tests/unit/waterfall/external-links.test.js`（7/7/0）＋`tests/integration/waterfall/external-links.test.js`（5/5/0） | 全绿 |
| R4-3 四偏好常量 | `rg` 全在 `platform/ui-pref-catalog.js:15/25/35`，无未消费导出 | 零读者通过 |
| N1/N3 版本回执·落盘不覆旧 | `tests/integration/download/726-version-in-flight-coexist.test.js`（2/2/0）＋`tests/unit/download/730-restart-from-scratch.test.js`（1/1/0） | 3/3/0 |
| N2 图库重复入队 | `tests/integration/download/726-shared-status-consumers.test.js` | 5/5/0 |
| K1 内容身份单点 | `728-queue-content-identity`（1/1）＋`710-local-complete-skip`（1/1）＋`735-skip-without-copy`（2/2） | 全绿 |
| K3 展示行单点 | `tests/unit/waterfall/726-display-row-single-point.test.js` | 4/4/0 |
| K4 卡片本地文件身份单点 | `tests/integration/download/696-own-original-reveal.test.js`＋`D:/tmp/b06-second-r8/duplicate-reveal.mjs` | 2/2/0 |
| K5 两处 observable 登记 | `tests/unit/waterfall/state-holder-registry.test.js` | 3/3/0 |
| r8-1 696 定位关联 | `D:/tmp/b06-second-r8/duplicate-reveal.mjs` | `DUPLICATE_REVEAL={relPath:previewPath:target:"X/910 X-1.png",exists:true,ok:true}` 1/1/0 |
| r8-2 仓储共灭（交换矩阵） | `D:/tmp/b06-second-r8/boundaries.mjs` | 四组自分/它分矩阵成立、四轮 `RESTORED=true`，脚本 exit=0 |

### R14-4 I4 联动反证——**FAIL（阻断）**

判据：本轮改动生效后，**未改动路径**在同一业务事实上的判定必须与改动处一致；两套判定即 FAIL。重点含下载态、本地文件定位（预览/定位/重下三处同源）。

**改动处**（本轮 27 DIFF 内）新增按 `version_id` 认档：
- `src/server/waterfall/repository.js:57-91` `selectCardFile`：`currentIds`（:59）来自 `latestVersionRows`；`byIdentity`（:71-73）＝`(file.versionId != null && currentIds.has(file.versionId)) || (file.contentKey != null && currentKeys.has(file.contentKey))`；无键当前版的文件内容摘要仅在 `file.versionId` 命中当前版时才汇入 `currentKeys`（:65-68）。
- `src/server/download/service.js:84-105` `localCompleteOf`：`unit.versionId != null` 时只认 `file.versionId === unit.versionId` 的在盘文件（:99-103）。

**未改动路径**：`src/server/library/scanner.js:47-53`（本文件不在 27 DIFF 内）调 `repo.upsertFile({ artistId, relPath, present, owned, contentKey })`——**不传 `versionId`**；`library/repository.js:70` 默认 `versionId=null`，故扫描入库行 `version_id` 恒为 NULL。扫描是真实产品路径：`library/routes.js:49` 的 POST handler 调 `scanner.scan()`。

**同业务事实两套判定（本席探针，基线 vs 当前）**：

| 探针 | 基线 `D:/tmp/b06-second-r9/isolated` | 当前工作树 |
|---|---|---|
| `r15-scan-attribution.test.mjs`（扫描入库 P 单版本，盘上真实字节，`version_id` 缺） | exit=0：`card.downloadState="downloaded",present=1,preview=relPath,reveal=relPath` | exit=1：`downloadState="not_downloaded",present=null,preview=null,reveal=null` |
| `r15-scan-attribution-download.test.mjs`（扫描入库 P 单版本点下载） | exit=0：`request={created:false,reason:"local_complete"},task:null,onDisk:["910 p0 画师甲.jpg"]` | exit=1：`request={created:true},task.target="…-1.jpg",onDisk:["…-1.jpg","….jpg"]`（`file.versionId:null`） |
| `r15-scan-share.test.mjs`（扫描入库 P 无键 + Y 等键，GM-207 前段） | `downloadState="downloaded"` | `downloadState="not_downloaded"` |
| `r15-scan-deleted.test.mjs`（扫描入库 P 无键文件已删除，GM-317） | exit=0：`card={downloadState:"deleted",present:0,owned:1,relPath}` | exit=1：`card={downloadState:"not_downloaded",present:null,owned:null,relPath}` |

- 读数即「两套判定」：同一事实（盘上有本卡真实完整原图、扫描已登记 `present=1 owned=1 contentKey`），下载写入方判 `downloaded`／`local_complete`，扫描写入方判 `not_downloaded`／新建任务并落第二份文件（`onDisk.length=2`）。
- 不是历史缺口：基线 `selectCardFile`（`isolated/src/server/waterfall/repository.js:65-92`）在无键版本上用「本卡文件摘要」作身份（`identity = currentKeys.size>0 ? currentKeys : new Set(ownFiles…contentKey)`），扫描件因此被判 `downloaded`；基线 `localCompleteOf`（`isolated/src/server/download/service.js:81-95`）对 `contentKey==null` 直接查目标路径文件。本轮改为无键版本只认 `versionId`，而扫描写入方不写 `versionId` → 基线可识别、当前不可识别，属本轮改动引入的回归。
- 实测受影响规则：GM-141（本地已有真实完整原始文件应跳过）、GM-287（不复制）、GM-299（三消费者同源/读面选档）、GM-207 前段（可靠验证内容一致共享已下载状态）、GM-317（外部删除→present=0→deleted）。已实现行 721/726/735/736 受影响；738 为待依赖行（@B06-M2），其服务端 deleted 判段亦受影响（同根因，故 R14-1 仍按待依赖记、不新增错标行）。
- 覆盖缺口：新用例 721/728/736 与既有 `710-local-complete-library-scan.test.js` 均由下载夹具（写入方带 `version_id`）或带内容键请求播种，未覆盖「扫描入库 + 无内容键 P 版本」这一真实路径，故 36 行 `ev` 与 A/R/N/K 全绿仍漏检此处（正是 R14-4 要抓的「改动项与未改动项的联动」）。

### R14-5 I3 消费端反证——**PASS**

- 消费面：`D:/tmp/b06-m1/evidence-r15-i3.tap.txt` → `# tests 53 / # pass 53 / # fail 0 / # skipped 0`（覆盖 M3M4-FR9/FR10、259、614/616/620/628/619、588 等跨 crawl/download/waterfall 层）。
- 改动文件直接 import 方断言未破：`waterfall/repository.js→domain.js`（`684`、`683`、`689`、736/726 组）、`download/service.js`、`library/content-key.js→writer/service/scanner`（`scanner.test.js` 6/6）等，配合上表 A/R/N/K 全绿。
- 跨层对账（算点/落库/事件/读面）：md5 只出 `library/content-key.js`；`onWritten`（`download/service.js:152-159`）与扫描（`library/scanner.js:47-53`）均带真实摘要，`repository.js:76` 的 `COALESCE` 仅在调用方缺键时保留旧值；事件走既有 SSE；`cardsOf→selectCardFile` 与 `previewFacts/revealTarget` 同一函数。
- 注意：跨层对账在「落库」处仍在，但两写入方「版本归属」不对称（R14-4），属同一根因的联动表现，不在本项重复计 FAIL。

### R14-6 模块化四子条逐模块——**PASS**

- 依赖接口不依赖实现：`waterfall/repository.js:14` 只 import `platform/works/versions.js` 的导出函数，`download/service.js:180` 经注入取 `versionIdOf`，不深引用版本仓储/瀑布内部字段；`page-identity.js:12` 只调 `versions.js` 导出。`node D:/tmp/b06-second-r9/scan-domains.cjs` → `FILES=180 DOMAINS=18 EDGES=36 CYCLES=0 PATHS=[]`、`FILE_CYCLES=0`。
- 单一职责（逐模块回答「移走该问题，哪些输出一起失效」）：移走「本卡当前文件选择」→ `cardsOf/pagesOf/previewFacts/revealTarget` 一起失效而准入页存活（`683-admitted-pages-co-death.test.js` 4/4 绿）；「当前版本行」判定只归 `versions.js`（`latestVersionRows`/`latestForPage`），队列去重归 `version-identity.js:16-17`，各输出同源单一问题。
- 组合优先：本次新增 `extends` 0；`rg '\bextends\b' src` 仅命中存量 `src/server/library/rename-undo.js:6`（`UndoFailure extends Error`，不在 27 DIFF）。
- 状态纪律：`@state-holder` 4 处（`src/server/main.js:52`、`src/web/misc-search/artist-focus.js:4`、`src/web/waterfall/rotation-model.js:15`、`src/web/waterfall/tag-cn.js:8`），与 `tools/export-contract.mjs` 快照 `state=4` 一致；本次未新增模块级可变状态（`latestVersionRows` 的 Map 为函数局部）。
- 单文件体积（12 后缀）：`CODE_FILES=795 CODE_COUNT=0 MAX=19992 waterfall.spec.js`（`src/server/pinyin-table.json`、`tag-cn.json` 为数据文件，不在钩子后缀面）。

### R14-7 根因归并（每轮固定项）——**PASS（归并成立）**

本轮全部 FAIL（R14-1 的 4 行＋R14-4）归并为**一条根因**：

| 根因 | 受影响 seq 与实测 `文件:行` | 本次整改修的是根因还是症状（删除自检） |
|---|---|---|
| **本地文件版本归属（`local_file.version_id`）无唯一写入方**：下载写入方登记版本，扫描入库写入方不登记；读面/完成面已按版本认档 | 721 `download/service.js:99-103`、`library/scanner.js:47-53`；726 `waterfall/repository.js:65-73`、`scanner.js:47-53`；735 `download/service.js:99-103`；736 `waterfall/repository.js:57-91`、`scanner.js:47-53`；738 `waterfall/repository.js:57-91`（`download-state.js:4` `null`→`not_downloaded`）、`scanner.js:47-53` | **修的是症状**：本轮把 `version_id` 纳入任务行、本地文件行与读面，闭合了「下载路径无键换版误判」（Q3-1—Q3-5 全绿即证）；但只更新下载写入方，未让扫描入库写入方产出同一 `version_id`，故「一个事实一个权威」未闭合，扫描路径反向被判错。删除自检：拿掉新增的 `versionId` 认档 → 扫描路径回到基线 `downloaded`/`local_complete`（本席基线探针绿），但 r9 的无键换版误判随之复现（Q3 探针在 isolated 全红）。即新增机件对 r9 症状必要、对根因不充分。 |

（只交事实层，不含改法。二审须与本级归并对账；本级不写 `ROOTCAUSE_ALIGN` 行。）

### R14-8 禁止补丁套补丁／禁止无主判定——**PASS（字面判据）**

- 同一业务事实两份权威实现：未见——「当前版本行」单点在 `platform/works/versions.js`（`latestVersionRows`），「两任务同版本」单点在 `download/version-identity.js:16-17`，「本卡本地文件选择」单点在 `waterfall/repository.js:57`，完成跳过单点 `download/service.js:84`。版本归属写入方分裂属 R14-7 的「一个事实、写入方不全」，非两套实现。
- 零调用公开面／不可达分支／为「以后可能」的回退：Q3-6 实测已删 `waterfall.domain.recovery`、`download.domain.stop` 两零生产读者键（绿态 `ABSENT`）；`verify-readers` `PASS ZERO-READER keys=1334`；未见新增不可达分支。
## 4 观察与限定（非阻断）

- O-1 申报措辞：`report-b06-m1-fix-p.md` §4 称「既有夹具与用例只补版本归属播种、不改断言」；实测 `1066-pixiv-unknown-size.test.js:112-116` 新增六键断言、删除 `domain.stop()` 调用，`756-recovery-fact-boundary.test.js:20-21` 重写为 `domain.recovery === undefined`。二者是 Q3-6 删零读者面的必然连带，本身合理；仅申报措辞与实际不符，建议随整改修正表述（不改判据）。
- O-2 存量陈旧注释：`src/server/waterfall/filter.js:6` 仍引用 `web/waterfall/waterfall-model.js#statusBadge`，该文件不存在；`statusBadge` 实际在 `src/web/waterfall/download-badge.js:8`。`filter.js` 不在 27 DIFF，属存量、非本轮回归，记录备修。
- O-3 契约快照默认面：`node tools/export-contract.mjs`（无 `--seqs`）报 `missing seq: 124,125`，二者属 B05（`ledger/BATCH_PLAN.csv` 行 125/126 `B05,matrix:M01`），非 B06 范围；按 B06 范围 `--seqs 708-739,1030,1031,1066,1070` 实跑 `modules=302 seq=74/36 missing=0 state=4`。存量、非本轮回归。
- O-4 探针限定：`r15-scan-share.test.mjs` 的第二断言（`preview` 恰为 Y 路径）在基线也不成立（基线返回 P 自身路径，同为在盘等字节文件）；本报告对该探针只采信 `downloadState`（基线 `downloaded`→当前 `not_downloaded`）作为 GM-207 前段回归证据，不以精确路径断言为据，避免夸大。
- O-5 覆盖面：A/R/N/K 与 36 行 `ev` 全绿不覆盖「扫描入库 + 无内容键 P 版本」这一路径；这正是 R14-4 联动反证要补的盲区，不能以既有绿灯抵扣。

## 5 证据索引（可复跑）

- Q3 探针：`node --test --test-reporter=tap D:/tmp/b06-m1/probes/q3-{1..6}-*.test.mjs`（红默认根；绿加 `B06_PROBE_ROOT=D:/program files/tools/codeg-YDP`），输出 `D:/tmp/b06-m1/review-r15-{red,green}-*.tap.txt`。
- 联动探针（本轮新发现）：`r15-scan-attribution.test.mjs`、`r15-scan-attribution-download.test.mjs`、`r15-scan-share.test.mjs`、`r15-scan-deleted.test.mjs`；基线对照副本 `*-BASELINE.test.mjs`（ROOT 指 `D:/tmp/b06-second-r9/isolated`），输出 `D:/tmp/b06-m1/probes/r15-scan-*.tap.txt`。
- 36 行账目：`node D:/tmp/b06-m1/verify-rows-r15.cjs` → `D:/tmp/b06-m1/evidence-r15-rows-rerun.txt`。
- 差异基线：`node D:/tmp/b06-m1/compare-baseline.cjs "D:/program files/tools/codeg-YDP"`。
- 机检：`node tools/verify-batch-plan.mjs`（`PASS V1–V7`）、`verify-schedule.mjs`（`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`）、`verify-batch-table.mjs B06`（`PASS BATCH-TABLE B06`）、`verify-readers.mjs`（`PASS ZERO-READER keys=1334`）；体积 `CODE_FILES=795 CODE_COUNT=0 MAX=19992`；契约 `modules=302 seq=74/36 missing=0 state=4`；域环 `CYCLES=0 FILE_CYCLES=0`。
- 静态源点：`src/server/waterfall/repository.js:57-91`、`src/server/download/service.js:84-105`、`:152-159`、`src/server/library/scanner.js:47-53`、`src/server/library/repository.js:70-84`、`src/server/library/routes.js:49`、`src/server/db/migrations/025_version_attribution.sql`。
- 未跑全量 `node --test`／构建／e2e／Playwright（按派单边界）；未做 git 写操作；未修改共用清单。

**一审结论：FAIL。** 阻断 1 条根因（R14-7 表），表现于 R14-4（联动反证）与 R14-1 的 721/726/735/736 四行：本轮「按版本认档」未覆盖扫描入库写入方，同一业务事实被下载路径与扫描路径两套判定，且相对基线（isolated）为回归；738（待依赖）服务端 deleted 判段同源受影响。其余 12 项 PASS。

B06_M1_BUILD_REVIEW_FIRST_R15: PASS 12 / FAIL 2
