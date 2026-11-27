FIRST_REVIEW_FULL: FAIL/5

# B06 M1 施工 一审（全量 r13）

- 日期：2026-11-24
- 批次／里程碑：B06 / M1（下载执行链）
- 判据：派单 §2 全部 8 条 × §1 全部候选文件；本报告逐条给结论与实测证据。全量 8 条 → **PASS 3 / FAIL 5**。
- 结论：**FAIL**。功能完整（726／736 两行「已实现」不成立）、I1、I4、模块化（单一表示／无主公开面）、第 3—5 项均不成立；证据见 §2.1、§2.5、§2.6、§2.7、§2.8。

## 0 本轮口径与方法

### 0.1 被审字节（本报告的全部结论对应这一组字节）

| 对象 | 值 |
|---|---|
| 快照时刻 | 2026-11-24 21:30—21:58（审核期内候选曾被第三方改写，见 §0.3） |
| 代码树 SHA256（710 文件，`src/`＋`tests/`，不含 `tests/e2e`、`tests/integration/similarity`） | `3fea80f7f10704eee1b0a81515d65b0b6c298b58e7356acb74b7e0101bafa7b4` |
| `src/server/waterfall/repository.js` | `f40e6071a769549b`（11320 B） |
| `src/server/waterfall/admitted-pages.js` | `4c7e78f2e25326d0`（2857 B） |
| `src/server/waterfall/page-identity.js` | `5a274157e2049602`（1238 B） |
| `src/server/waterfall/domain.js` | `0765e959f2b60fbe`（3988 B） |
| `src/server/wiring/similarity.js` | `d3b2abd6ef846100`（3781 B） |
| `src/server/main.js` | `3d935c7e61800153`（19883 B） |
| `artifacts/B06/m1/rows-b06-all.csv` | `ab8e30ada9624855`（10926 B） |
| `artifacts/B06/fill.json` | `fa4ce57b5347be25`（21965 B） |

`repository.js` 的 `f40e6071a769549b` 与 `report-b06-m1-fix-n.md` §3「恢复后哈希 f40e6071a769549b 与备份一致」一致，即本轮实际审的是 N 整改后的字节。

### 0.2 方法

1. **36 行逐行**：`D:/tmp/r13/rows.mjs` 把 `fill.json` 与 `m1/rows-b06-all.csv` 逐字段对账，再把每行 `loc` 的 108 个 `文件:行` 锚点回读当前字节、逐个核原文；每行 `test` 列的 51 个用例文件逐个单跑（不抽样、不合并）。结果：`ROWS 36 / CSV_ROWS 36 / ONLY_CSV [] / ONLY_FILL [] / FIELD_MISMATCHES 0 / LOC_ANCHORS 108 / LOC_ANCHORS_BAD 0 / EV_FILES 51 / EV_MISSING [] / SEQ_WITHOUT_TEST []`，51 文件共 89 用例 `pass 89 / fail 0`。
2. **I2 红→绿**：不沿用 r12 结论，自己重跑 A1—A5、R4-1/2/3、N1/2/3、K1—K5 与 r8 两项阻断（696 定位、准入页共灭）；r8 的镜像探针在**重新从当前字节复制的隔离目录**上重跑（`D:/tmp/r13/iso4/`，`node_modules` 用 junction 只读引用）。首次用 `iso3/` 复跑时，该副本的 `repository.js` 残留上一次注入的 `throw Error('R7 boundary select')`（实测 `iso3/.../repository.js:65`），属探针污染，已作废并在 `iso4/` 重建后重跑。
3. **消费端/联动**：以 `D:/tmp/r13/mod-importers.tsv`（86 个面内模块的导出与生产 import 方）为索引，逐个改动文件找全部直接消费方，再按消费方所在目录跑用例（下载/瀑布 138 文件 338 用例、Web/相似/预览 97 文件 324 用例、DPY/服务端/图库 18 文件 71 用例，均 0 fail）。
4. **反例优先**：对每条「已实现」不只看用例是否绿，还构造**真实生产形态**（真实下载服务＋真实落盘＋真实 presence）的反例；功能结论以反例为准，不以用例绿为准。
5. **gate**：四支校验器、体积机检、全量 `node --test` 由本席实跑（§3）。

### 0.3 候选漂移（先说，因为它影响 I1）

本轮审核开始后，候选字节仍被**本席以外的会话并发推进**：

| 时刻 | 被写文件 |
|---|---|
| 21:09:02／21:09:03 | `src/server/wiring/similarity.js`、`src/server/main.js` |
| 21:13:42—21:13:43 | `tests/integration/similarity/684-round-complete-once.test.js`、`tests/unit/similarity/681-comparator-production.test.js`、`tests/unit/similarity/684-artist-settle.test.js` |
| 21:14:10 | `src/server/waterfall/domain.js` |
| 21:18:22—21:18:23 | `tests/integration/similarity/689-http-sse-contract.test.js`、`tests/integration/similarity/1068-domain-scope-projection.test.js` |
| 21:19:00 | `tests/unit/waterfall/683-admitted-pages-co-death.test.js`（由 2 用例改为 3 用例） |
| 21:20:44 | `artifacts/B06/fill.json`、`artifacts/B06/m1/rows-b06-all.csv` |
| 21:21:27 | `artifacts/B06/m1/report-b06-m1-fix-n.md` |

本席首轮全量 `node --test`（21:11 结束）报 7 fail（6×`admittedPagesOf is not a function`、1×115），正是这批改写的中间态；改写完成（21:19 后）连跑 6 次全量均 1662/1661/0/1。**结论只对应 §0.1 字节**；审核窗口内的测试与账目改写属未申报改动，见 §2.2。

## 1 候选面与声明改动（I1 前置）

### 1.1 面内文件计数（实测）

| 目录 | 文件数 | 目录 | 文件数 |
|---|---|---|---|
| `src/server/download` | 19 | `src/web/waterfall` | 31 |
| `src/server/waterfall` | 16 | `tests/unit/download` | 47 |
| `src/server/preview` | 3 | `tests/integration/download` | 31 |
| `src/server/wiring` | 5 | `tests/unit/waterfall` | 44 |
| `src/server/library` | 12 | 合计 | **208**（＋账目/报告） |

命名陷阱已核：`1066-absent-session-stop-at-source`、`728-queue-content-identity`、`710-local-complete-library-scan`、`735-local-complete-no-copy` 实际不在 r12 所写的目录，本报告一律按当前实际路径引用。

### 1.2 申报改动集（施工方自报）

`report-b06-m1-fix-m.md`／`report-b06-m1-fix-n.md` §0 申报：

- 696 定位身份 → `waterfall/repository.js:88`、`:164`
- 准入页共灭 → `page-identity.js`、`admitted-pages.js`、`repository.js:186`
- 装配 → `waterfall/domain.js:31/32/48/52/60`、`wiring/similarity.js:42`、`tests/integration/waterfall/_waterfall-fixture.js:101`；**明确写「`main.js` 未改」**
- 账目 → `fill.json`、`m1/rows-b06-all.csv`
- 「只把**三处**测试桩的同一事实并入 `repository` 并删除两处死注入键」

### 1.3 实际可判差异（I1 事实层）

`git status --porcelain -- src tests` 显示整棵 B05／B06 面均为 `??`（未入库），HEAD 上不存在这些文件，**不存在可用的 tracked 基线**，因此「申报清单 == 字节差异集」无法从 git 计算。可判部分是审核窗口内的写入（§0.3）：

- 被写的 similarity 测试有 **5 个**（681／684×2／689／1068），申报只写「三处测试桩」；689／1068 比前三者晚 4—5 分钟被写，属第二轮未申报写入。
- `fill.json`／`rows-b06-all.csv`／`report-b06-m1-fix-n.md` 均在审核进行中被重写（21:20—21:21），即审核依据在审核中变了。
- `main.js` mtime 21:09:03 早于本轮审核开始，与「未改」不矛盾。

I1 判定见 §2.2。

## 2 逐项判定

### 2.0 八条判据结论总表

| # | 判据 | 结论 | 关键证据 |
|---|---|---|---|
| 1 | 功能完整（36 行逐行） | **FAIL** | 736 在无内容键形态下确定不成立；726 视「存量摘要是否算可靠验证」而定（两行均见 §2.1，任一不成立即 FAIL） |
| 2 | I1 改动完备性 | **FAIL** | 申报 3 个测试桩、实际写 5 个；审核中被改写（§2.2） |
| 3 | I2 原 FAIL 项红→绿 | **PASS** | 17 项＋r8 两阻断全部自跑为绿（§2.3） |
| 4 | I3 消费端反证 | **PASS** | 每个改动文件的全部直接生产消费方断言未破（§2.4） |
| 5 | I4 联动反证 | **FAIL** | 有键／无键两条路径对同一事实判定相反（§2.5） |
| 6 | 模块化四子条 | **FAIL** | 接口／组合／状态 PASS；单一表示 FAIL（3 实例）＋单一职责 1 处（§2.6） |
| 7 | 根因归并 | **PASS**（本项为审核动作） | 5 个 FAIL 归为 4 代码根因＋1 流程根因，逐条删除自检（§2.7） |
| 8 | 禁止补丁套补丁／无主判定 | **FAIL** | 同一事实两份权威、零生产读者公开面（§2.8） |

合计：**PASS 3 / FAIL 5**。

### 2.1 功能完整（36 行逐行）

表列：`seq｜账目状态（待依赖并注依赖批次）｜loc 锚点数｜首个锚点回读到的原文片段｜用例文件数 / 用例总数 p✔ f✘`。全部 108 个锚点在当前字节逐行命中（`LOC_ANCHORS_BAD 0`）；51 个用例文件逐文件单跑，合计 89 用例 `pass 89 / fail 0`。

| seq | 状态 | 锚 | loc 片段（首锚原文） | 用例 |
|---|---|---|---|---|
| 708 | 待依赖・M2 | 3 | `if (input.explicitClick !== true) return { created: false,` | 2 / 5✔ 0✘ |
| 709 | 已实现 | 2 | `workId: input.workId,` | 1 / 1✔ 0✘ |
| 710 | 已实现 | 2 | `return candidates.some(` | 1 / 1✔ 0✘ |
| 711 | 已实现 | 2 | `const pageIndex = pageIndexOf(card.pageKey) ?? 0;` | 1 / 1✔ 0✘ |
| 712 | 已实现 | 2 | `if (Array.isArray(card.items)) return { created: false, re` | 2 / 2✔ 0✘ |
| 713 | 已实现 | 2 | `while (active < concurrency) {` | 1 / 1✔ 0✘ |
| 714 | 已实现 | 2 | `if (repo.recordFailure(task.id, clock())) {` | 1 / 1✔ 0✘ |
| 715 | 已实现 | 2 | `repo.resumeUnfinished(clock(), runEpoch);` | 1 / 1✔ 0✘ |
| 716 | 已实现 | 2 | `export function writeOriginal({ root, relPath, bytes }) {` | 1 / 1✔ 0✘ |
| 717 | 待依赖・M2 | 3 | `return { expandable: true, running, history, badge };` | 1 / 1✔ 0✘ |
| 718 | 待依赖・M2 | 2 | `.filter((task) => task.status === 'completed' && task.run_` | 1 / 1✔ 0✘ |
| 719 | 已实现 | 4 | `if (download) cleanups.push((artistId) => download.abortFo` | 3 / 4✔ 0✘ |
| 720 | 已实现 | 3 | `if (!Number.isInteger(width) \|\| !Number.isInteger(height` | 1 / 3✔ 0✘ |
| 721 | 已实现 | 2 | `return stat.isFile() && stat.size > 0;` | 1 / 2✔ 0✘ |
| 722 | 已实现 | 2 | `function fileComplete(root, relPath) {` | 1 / 2✔ 0✘ |
| 723 | 已实现 | 2 | `findActive(unit) {` | 2 / 3✔ 0✘ |
| 724 | 待依赖・M2 | 3 | `const running = tasks.filter((task) => isActiveStatus(task` | 1 / 1✔ 0✘ |
| 725 | 已实现 | 2 | `if (repo.recordFailure(task.id, clock())) {` | 1 / 1✔ 0✘ |
| 726 | 已实现 | 7 | `if (!file.present) continue;` | 4 / 8✔ 0✘ |
| 727 | 已实现 | 4 | `export function createDownloadRoutes({ service }) {` | 1 / 1✔ 0✘ |
| 728 | 已实现 | 2 | `contentKey: task.content_key,` | 1 / 2✔ 0✘ |
| 729 | 已实现 | 3 | `repo.resumeUnfinished(clock(), runEpoch);` | 1 / 1✔ 0✘ |
| 730 | 已实现 | 2 | `export function writeOriginal({ root, relPath, bytes }) {` | 1 / 1✔ 0✘ |
| 731 | 已实现 | 2 | `if (repo.recordFailure(task.id, clock())) {` | 1 / 1✔ 0✘ |
| 732 | 待依赖・M2 | 3 | `return { created: true, task };` | 1 / 1✔ 0✘ |
| 733 | 待依赖・M2 | 4 | `.filter((task) => task.status === 'completed' && task.run_` | 1 / 1✔ 0✘ |
| 734 | 已实现 | 3 | `nextPending() {` | 1 / 2✔ 0✘ |
| 735 | 已实现 | 3 | `return candidates.some(` | 1 / 2✔ 0✘ |
| 736 | 已实现 | 4 | `function selectCardFile(files, sources, pageIndex, pageVer` | 6 / 11✔ 0✘ |
| 737 | 已实现 | 4 | `export function createDownloadRoutes({ service }) {` | 1 / 1✔ 0✘ |
| 738 | 待依赖・M2 | 4 | `const present = isFile(fsOps, path.join(root, f.rel_path))` | 3 / 8✔ 0✘ |
| 739 | 待依赖・M2 | 4 | `resumeUnfinished(now, runEpoch) {` | 1 / 1✔ 0✘ |
| 1030 | 已实现 | 5 | `const pid = String(sourcePid);` | 2 / 4✔ 0✘ |
| 1031 | 已实现 | 3 | `if (repo.recordFailure(task.id, clock())) {` | 1 / 1✔ 0✘ |
| 1066 | 已实现 | 6 | `const smaller = sameSizeSmaller(original, options);` | 2 / 10✔ 0✘ |
| 1070 | 已实现 | 3 | `runEpoch,` | 1 / 1✔ 0✘ |

**逐行结论：34 行状态成立，2 行不成立**（其中 726 的判定取决于二审对「已删行存量摘要是否算可靠验证」的裁定；726 若降为观察则 35/1，判据 1 仍因 736 FAIL）。

- **8 个 `待依赖` 行的依赖归属成立**：708/717/718/724/732/733/738/739 全部指 `@B06-M2`，依赖点「用户点击段未交付」有实测：`src/web/waterfall/WaterfallPage.vue:362` 为 `download() {},`；`src/web` 无 `/api/download` 调用；`src/web/waterfall/` 无下载面板组件（31 个文件已逐一核名）。这 8 行的「服务端段已成立」除 738 一句外均与代码相符。
- **726「已实现」不成立**：行文义务是「本地实际字节摘要全等才共享下载状态；读面跨站只借状态不借路径」。锚点 `waterfall/repository.js:89`（`statusFile`）只活在**有内容键分支**；无内容键分支在 `:71—78` 提前 return，`sharedCurrent` 根本不计算。反例 `D:/tmp/r13/probe-share-p2.mjs`（真实瀑布夹具＋两站同字节本地行，P 版本身份无 md5 而 P 本地行摘要＝Y 本地行摘要＝KEY）：`SHARE_P {"y":"downloaded","p":"deleted","pRel":"画师甲/910 p0 画师甲.jpg","pPresent":0,"pPreview":null}`。P 卡在字节可证全等、Y 副本仍在盘时仍报「已删除」。→ GM-207 未落地到 P 形态。**裁定点**：若二审认为「已删行的存量摘要不算『可靠验证』」，本条降为观察（不影响判据 1——736 的 FAIL 独立成立）；若认为存量摘要即是可靠验证（与 `service.js:88` 信任存量键同口径），本条即 FAIL。
- **736「已实现」不成立**：行文义务是「服务端每卡由同一选择点给出 downloadState（downloaded/deleted/not_downloaded）；两版并存取当前版、当前版被删仍识别该行」。`D:/tmp/r13/probe-branch-pair.mjs` 对**同一组两行本地文件**（一行 `present=0`、一行 `present=1`）给出相反结论：`PAIR_KEYED {"state":"downloaded","relPath":"A/910 A-1.png","present":1,"preview":"A/910 A-1.png"}` / `PAIR_KEYLESS {"state":"deleted","relPath":"A/910 p0 A.png","present":0,"preview":null,"liveOnDisk":true}`。差别只在版本行有无 `content_key`。→ 「同一选择点」不成立（见 §2.7 根因 1）。附：736 的 6 个用例没有钉住「旧行 id 更小」这一真实次序——删掉 `:88` 的在盘优先后 6 例仍 5 绿（§2.7 删除自检），故用例全绿不能证明该行义务成立。
- **738 行状态成立、说明不成立**：`待依赖 @B06-M2` 与 UI 缺口相符；但说明写「K4 后服务端段成立：同一选择点（repository.js:88／:121）给出当前版行」，`:88` 只在有键分支可达，无键形态走 `:72` 的 `ownFiles[0]`。同一反例 `D:/tmp/r13/probe-real-keyless.mjs`（真实下载服务＋真实落盘＋真实 presence：下载 `.jpg` → 外部删除 → presence 回写 `present=0` → 作者换 `.png` 重发 → 再下载成功）得 `REAL_KEYLESS {"state":"deleted","relPath":"画师甲/910 p0 画师甲.jpg","present":0,"preview":null,"liveOnDisk":true}`：重下成功后卡片仍「已删除」，与 GM-317「重新下载且正式保存成功，立即更新为已下载」相反。故「服务端段成立」这句不成立；行状态本身不改判。
- 其余 26 个「已实现」行：锚点原文与行文义务一致，用例实跑全绿；未发现反例。

> 说明：696 不在本批 36 行内（属 B05 的 GM-114 行），但它是 I2/I4 的必核项；其无键形态同样失效，见 §2.3、§2.5。

### 2.2 I1 改动完备性

**判定：FAIL。**

1. **申报清单与实际写入不符**：`report-b06-m1-fix-n.md:50` 只写「把**三处**测试桩的同一事实并入 `repository`」，实际在审核窗口内被写的 similarity 测试是 **5 个**（`681-comparator-production`、`684-artist-settle`、`684-round-complete-once`、`689-http-sse-contract`、`1068-domain-scope-projection`）。689／1068 比前三者晚 5 分钟，且**未在任何 fix 报告中申报**——`rg "http-sse|domain-scope" artifacts/B06/m1` 只命中工具生成的 `contract-*.json` 测试清单，无报告正文提及。
2. **审核对象在审核中被改写**：`waterfall/domain.js` 21:14:10、`683-admitted-pages-co-death.test.js` 21:19:00（2 用例→3 用例）、`fill.json`／`rows-b06-all.csv` 21:20:44、`report-b06-m1-fix-n.md` 21:21:27。本席 21:11 的首轮全量 7 fail 即这批改写的中间态；当时候选并不自洽，无法用「申报集」界定被审字节。
3. **基线不可计算**：`git status --porcelain -- src tests` 显示整棵 B05/B06 面为 `??`，HEAD 无这些文件，故「申报 == 实际字节差异集」既不能证实也不能证伪；在此前提下，施工方声称的「无未申报改动」不成立（第 1 点已给出至少 2 个未申报文件）。
4. **未申报的账目改写**：`fill.json`／CSV 在审核中被重写，而账目是本轮功能完整的唯一度量；度量对象在度量过程中变化，I1 不可认定为完备。

### 2.3 I2 原 FAIL 项红→绿复现

**判定：PASS（派单点名的 17 项必核全部由本席自跑为绿）。** 不沿用 r12；下表为本轮实跑结果（`ℹ tests N / pass P / fail F`）。

| 项 | 用例／命令 | 本轮实测 |
|---|---|---|
| A1 读故障逃出生命周期 | `tests/unit/download/720-file-read-error-retry.test.js` | 1 / 1 / 0 |
| A2 缺会话跨站取图 | `tests/unit/download/1066-absent-session-stop-at-source.test.js`（实际路径） | 3 / 3 / 0 |
| A3 同内容跨站共享状态 | `tests/integration/download/726-cross-site-shared-status.test.js` | 3 / 3 / 0 |
| A4 738 空函数／真触发 | `738-deleted-redownload`；`588-redownload-triggers` | 2/2/0；3/3/0 |
| A5 零调用公开面 | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1334` |
| R4-1 同路径旧内容短路 | `tests/integration/download/726-same-path-version-boundary.test.js` | 1 / 1 / 0 |
| R4-2a 来源回链与徽标共灭 | `tests/unit/waterfall/726-badge-source-split.test.js` | 3 / 3 / 0 |
| R4-2b external-links | `tests/integration/waterfall/external-links.test.js`；`tests/unit/waterfall/external-links.test.js` | 5/5/0；7/7/0 |
| R4-3 四偏好常量零读者 | `rg -n "WATERFALL_(THEME/COLUMNS/ANCHOR/HOTKEYS)" src tests` | 12 处全在 `src/server/platform/ui-pref-catalog.js:8—60`，其它目录 0 |
| N1 版本回执 | `tests/integration/download/726-version-in-flight-coexist.test.js` | 2 / 2 / 0 |
| N2 图库重复入队 | `tests/integration/download/726-shared-status-consumers.test.js` | 5 / 5 / 0 |
| N3 落盘覆盖旧版 | `726-version-in-flight-coexist`；`tests/unit/download/730-restart-from-scratch.test.js` | 2/2/0；1/1/0 |
| K1 内容身份单点 | `726-version-in-flight`；`728-queue-content-identity`；`710-local-complete-skip`；`735-skip-without-copy` | 2/2/0；1/1/0；1/1/0；2/2/0 |
| K2 前端输出归属 | `726-badge-source-split`（3/3/0）；`rg -n "waterfall-model" src tests tools` | 仅 `waterfall/filter.js:6` 陈旧注释（r12 已登记观察 O-3） |
| K3 展示行单点 | `tests/unit/waterfall/726-display-row-single-point.test.js` | 4 / 4 / 0 |
| K4 卡片本地文件身份单点 | `node --test D:/tmp/b06-second-r8/duplicate-reveal.mjs` | `pass 1 / fail 0`；`DUPLICATE_REVEAL {"relPath":"X/910 X-1.png","present":1,"state":"downloaded","previewPath":"X/910 X-1.png","target":"X/910 X-1.png","exists":true,"spawn":["explorer","/select,",true],"ok":true}` |
| K5 两处 `Vue.observable` 登记 | `tests/unit/waterfall/state-holder-registry.test.js` | 3 / 3 / 0 |

**二审 r8 两项阻断（自跑）：**

| 阻断 | 命令 | 本轮实测 |
|---|---|---|
| 696 定位关联（有键同内容两行） | `node --test D:/tmp/b06-second-r8/duplicate-reveal.mjs` | `pass 1 / fail 0`，目标＝在盘行、spawn 目标 `exists=true` |
| 仓储共灭 | `node D:/tmp/b06-second-r8/boundaries.mjs`（目标 `D:/tmp/b06-second-r8/isolated/`，不碰工作区） | `select`：identity 1✔/5✘、recovery 2✔/1✘、**candidate 5✔/0✘**；`recovery`：identity 6✔、recovery 0✔/3✘；`angle`：angle 0✔/2✘、navigation 6✔；`navigation`：angle 2✔、navigation 5✔/1✘；四轮均 `RESTORED=true` |

补充核：`select` 断掉时 recovery 组唯一失败者是经 `cardsOf` 渲染卡片的集成用例 `756 严格模式…`（`756-recovery-filter.test.js:29`）；同组「补回与来源日期独立出料」「补回只依赖公开轮次投影」均通过，故补回计算本身不随本地选档失效，共灭方向正确。

**边界说明**：以上 17 项均为派单点名的具体项，全部复绿。但 696 的**无内容键**同形场景未复绿（见 §2.5）；这不推翻 I2 的「原项复现」结论，而构成功能完整/I4 的新 FAIL。

### 2.4 I3 消费端反证

**判定：PASS。** 每个改动文件的全部直接生产消费方各至少一条断言实跑未破；下表的「用例」均由本席自跑，数字为 `tests/pass/fail`。

| 改动文件 | 直接消费方（生产） | 反证用例 | 实测 |
|---|---|---|---|
| `waterfall/repository.js` | `waterfall/domain.js` → `main.js` → `http/routes.js:63`（预览）、`waterfall/view.js:68`（定位） | `tests/integration/preview/hd-fetch.test.js`；`tests/integration/waterfall/routes.test.js`（`696 资源管理器定位` 真 HTTP） | 15/15/0；2/2/0 |
| `waterfall/repository.js`（`pagesOf`） | `dpy/computation.js:14` | `tests/integration/waterfall/dpy-filter.test.js` | 2/2/0 |
| `waterfall/repository.js`（`cardsOf`） | `wiring/download-domain.js` → `download/card-resolver.js` | `tests/integration/download/708-card-payload.test.js` | 4/4/0 |
| `library/download-state.js` | `waterfall/repository.js:121` | `tests/integration/download/736-download-state.test.js` | 2/2/0 |
| `page-identity.js` | `waterfall/domain.js:31` → `admitted-pages.js`＋`repository.js` | `tests/integration/waterfall/683-admitted-pages-identity.test.js`（5/5/0）；`tests/integration/download/736-versioned-current-file.test.js` | 5/5/0；11/11/0 |
| `admitted-pages.js` | `waterfall/domain.js:32` → `wiring/similarity.js:42` → `similarity/admission.js:21/28` | `tests/integration/similarity/683-entry-drive.test.js` | 1/1/0 |
| `waterfall/domain.js` | `main.js:226` | `tests/integration/server/lifecycle.test.js`（组合根启动/停止） | 3/3/0 |
| `wiring/similarity.js` | `main.js`（相似域装配） | `tests/integration/similarity/689-http-sse-contract.test.js`；`tests/integration/waterfall/684-single-waterfall-assembly.test.js` | 2/2/0；1/1/0 |
| `main.js`（申报「未改」，实际为本轮装配面） | HTTP 全部端点 | `tests/integration/server/http.test.js`；全量 1662 用例 | 0 fail |
| `_waterfall-fixture.js`／5 个 similarity 测试／`683-admitted-pages-co-death.test.js` | 仅测试 | 全量 `node --test` | 1661 pass / 0 fail |

补充：`tests/unit/waterfall/683-admitted-pages-co-death.test.js` 当前 3/3/0，断言「准入页自成一模块、不随本地选档失效、`versionRowsOf` 失效时卡片四输出一起失效」。

### 2.5 I4 联动反证

**判定：FAIL。** 同一业务事实在**有内容键**与**无内容键**两条路径上得到相反判定；这不是样本差异，而是同一函数内的两套判定。

| 业务事实 | 有键路径（本轮整改处） | 无键路径（未改动处） | 实测 |
|---|---|---|---|
| 本卡当前本地文件 | `repository.js:88` 在盘行优先 | `repository.js:72` `ownFiles[0]`（按 `listFiles ORDER BY id` 取第一行） | `PAIR_KEYED` → `downloaded/present=1/A-1.png`；`PAIR_KEYLESS` → `deleted/present=0/p0.png`（同一组两行输入） |
| 下载态 | `statusFile = usable ?? ownCurrent[0] ?? sharedCurrent[0]`（`:89`） | `statusFile = verifiable ? row : null`，`sharedCurrent` 不存在 | 同一反例：keyed `downloaded`，keyless `deleted` |
| 等键跨站共享（GM-207） | `sharedCurrent` 只取 `currentKeys` 命中的非本卡文件（`:83—85`） | 整段跳过 | `SHARE_P`：P 本地行摘要＝Y 本地行摘要＝KEY、Y 文件在盘，P 卡仍 `deleted` |
| 本地文件定位（预览／定位／重下三处同源） | 预览、定位都取 `selection.localPath`；重下按 `card.relPath` 命中 | 同一 `selectCardFile` 调用，但 `localPath=null`、`relPath=已删行` | `REAL_KEYLESS`：`relPath=…p0 画师甲.jpg`（已删）、`preview=null`、磁盘上 `…p0 画师甲.png` 在盘 |
| 内容身份（什么算「同一内容」） | 读面只认 `work_version.content_key`（`currentVersionRowsOf` → `currentKeys`） | 落库面认 `local_file.content_key`（`download/service.js:88/93`、`library/repository.js:75`） | 同一 P 卡：`local_file.content_key=KEY` 可证与 Y 字节全等，读面仍因版本行无键而不认 |
| 展示行选择（GM-217） | `displayRowIndex` 单点 | 同 | `tests/unit/waterfall/726-display-row-single-point.test.js` 4/4/0（**一致**） |

**跨层对账（算点→落库→读面）：**

- 算点：`download/writer.js:25/76` 从落盘字节算 md5；`library/scanner.js` 对存量文件补算 `local_file.content_key`（迁移 022）。
- 落库：`download/service.js:147`→`library/repository.js:75` 写入 `local_file.content_key`；`download/repository.js:63` 把任务键写回。
- 读面：`waterfall/repository.js:66—68` 只从 `work_version.content_key` 取当前键集，**从不读 `local_file.content_key` 作为身份**。P 源版本行为 NULL（`platform/adapters/pixiv.js:68—72` 只给 originUrl/宽高；`platform/works/admission.js:145—148` 对 P 只按分辨率判 unchanged），于是「本地文件已有可靠摘要」这一层事实在读面被丢弃。这不是「无键＝旧库形态」的偶发，而是 P 的**常态**。

**可达性**（不是构造态）：`probe-real-keyless.mjs` 全程走真实 `download.service`＋真实落盘＋真实 `presence.verifyPresence()`（只有作品/版本行按 P 的真实形态预置：`source=P`、单页 `p0`、`content_key=NULL`、分辨率 `1200x800`）：下载 `910_p0.jpg` → 资源管理器删除 → presence 回写 `present=0` → 作者换 `910_p0.png` 重发（分辨率不变，`admission.js:145—148` 判 unchanged，不新增版本行）→ 再点下载成功。得到两条 `local_file`（旧 `.jpg` present=0、新 `.png` present=1），版本行 `content_key` 仍为 NULL。于是卡片永远停在 `deleted`。

**结论**：I4 要求的「未改动路径与改动处对同一事实判定一致」不成立；两套判定分别位于 `repository.js:72`（无键）与 `:88`（有键）。

### 2.6 模块化四子条逐模块

**判定：FAIL。** 依赖接口／组合优先／状态纪律三条 PASS；单一职责 1 处不成立（`content-key` 的内容摘要被 `writer.js` 另实现）；第 5 项同一事实多处表示 3 实例。

**判定规则**：逐模块读导出面与全部生产调用方，回答「移走该问题，哪些输出一起失效」。表列＝`模块｜该模块唯一回答的问题｜生产消费方｜移走问题→本模块全部导出＋下列消费方对应输出是否一起失效`。消费方取自 `D:/tmp/r13/mod-importers.tsv`（86 个面内模块，按真实 `import` 边生成）。`—`＝无生产消费方。

#### 2.6.1 依赖接口不依赖实现 —— PASS

- 面内 `import` 边全部指向模块导出，无「读对方内部字段／深引用内部路径」的边（`mod-importers.tsv` 逐条核对；`verify-readers` 亦以导出名为键扫描）。
- 反向边 0：`waterfall/*` 不 import `download/*`；`download/*` 只经 `waterfall/domain` 注入的 `repository` 读面取卡片事实（`wiring/download-domain.js` 的 `waterfallOf` 是取值函数，不是内部路径）。
- `wiring/similarity.js:42` 只取 `waterfallFoundation.repository.admittedPagesOf`，未深引 `admitted-pages.js` 内部；方向正确。

#### 2.6.2 单一职责 —— 有一处不成立

- 面内 84 个模块的导出面只归属一个问题；`content-key.js` 不成立：它声明「内容摘要唯一计算点」，但 `download/writer.js:36` 另写 `crypto.createHash('md5')` 做流式摘要。删除自检：删掉 `content-key.js`，`writer.js` 的流式落盘仍产出 md5（`writeOriginal` 的缓冲路径才失效）→ 该问题未被本模块独占。
- `waterfall/repository.js` 的**单一问题**成立（全部输出＝本卡本地文件及其派生；移走选档，`cardsOf/pagesOf/previewFacts/revealTarget` 四输出共灭，`boundaries.mjs` 实测 `select identity 1✔/5✘`、`select candidate 5✔`）；但问题内部有两条判定路径（§2.7），属「同一规则两处实现」而非「两个问题」。

#### 2.6.3 组合优先于继承 —— PASS（一处待二审核定）

- 本轮新增 `extends` **0**。全仓仅 2 处：`src/server/library/rename-undo.js:6` `class UndoFailure extends Error`、`tests/unit/web/exit-flow.test.js:51`（测试桩）。
- `UndoFailure extends Error` 是**存量整改新增文件**里的内建错误子类，不继承任何领域行为，也未用于复用；本席不按领域继承违规计 FAIL，但它字面上命中「新代码不得新增 extends」，是否豁免请二审裁定（观察 O-2）。
- 组合根用函数注入／事件／`createX(deps)` 装配：`createWaterfallDomain(...)`、`createSimilarityDomain({...})`、`createDownloadWiring({...})`，均无继承。

#### 2.6.4 状态纪律 —— PASS

- 代码内 `@state-holder` 登记 4 处：`src/server/main.js:52`、`src/web/misc-search/artist-focus.js:4`、`src/web/waterfall/rotation-model.js:15`、`src/web/waterfall/tag-cn.js:8`；`export-contract` 快照 `state=4`，**登记数＝快照数**。
- 读写方与登记文字一致：`rotation-model`（写 `rotate90/resetAngle`，读同名＋`rotationOf`）、`tag-cn`（写 `ensureTags`，读 `translate`）、`artist-focus`（写 `created/beforeDestroy`，读 `requestArtistFocus`）、`main.js`（组合根槽单次赋值＋有界缓存）——逐一对照调用方，无未登记写方。
- AGENTS 豁免名单中的 `store.js`／`panel-stream.js` 不计入登记集；除这 6 个外，面内无其它模块级可变状态（`iso4` 共灭探针与 `state-holder-registry` 用例 3/3/0）。

#### 2.6.5 逐模块表（86 个）

| 模块 | 回答的唯一问题 | 生产消费方 | 移走→共灭？ |
|---|---|---|---|
| `server/download/admission.js` | 下载准入纯函数（708/709/711/712/716）：输入请求与本地事实，输出建 | download/service | 是 |
| `server/download/card-resolver.js` | 卡片身份 → 原始 URL（708/717/738）：只经瀑布流读面与平台适配器既有 | download/domain | 是 |
| `server/download/domain.js` | 下载域生产装配（组合根默认依赖）：真实出网通道（platform/http-get  | wiring/download-domain | 是 |
| `server/download/headers.js` | 1066/P：正式下载原图的取件头。P 原图与预览面共用同一组装规则（platfor | wiring/download-domain | 是 |
| `server/download/naming.js` | 1030：正式下载文件名逐站核实，不套统一模板。 | download/admission、download/service、download/source-selection | 是 |
| `server/download/panel.js` | 任务面板读模型（717/718）：运行面板＝未完成项＋状态角标；历史只取本次运行完成 | download/read-model | 是 |
| `server/download/read-model.js` | 下载域读模型（717/718/724/732/733/739）：运行面板与本次运行历 | download/domain | 是 |
| `server/download/redownload.js` | 588：库域缺失文件 → 下载域卡片请求的唯一转接口。 | download/domain | 是 |
| `server/download/repository.js` | 下载域表唯一写者：download_task（021）。完成任务行即持久下载历史，不 | download/domain | 是 |
| `server/download/routes.js` | /api/download*（708/712/717/718）：请求、运行面板、管理 | http/routes | 是 |
| `server/download/runner.js` | 下载执行循环（713/714/715）：独立图片任务并行；失败持续自动重试；无暂停/ | download/service | 是 |
| `server/download/service.js` | 下载域服务（708—739）：准入（含实得尺寸）→ 有效任务去重 → 建任务 → 执 | download/domain | 是 |
| `server/download/size-admission.js` | 720：正式原图实得尺寸准入（GM-089）的唯一判定点。 | download/domain | 是 |
| `server/download/source-of.js` | 1066/1030：下载 URL → 站点标识（p/y/d）的唯一识别点。 | download/admission、download/headers、download/service | 是 |
| `server/download/source-selection.js` | 1066（DL-01）：32MiB 只触发同尺寸小版本优先，不是下载上限。 | download/service | 是 |
| `server/download/task-status.js` | 任务在办三态（717/718/733）：下载域内唯一出处。 | download/panel、download/repository、download/service | 是 |
| `server/download/transfer.js` | 正式原图取件（716）：经服务端唯一出网点取原始字节，不做任何格式转换。 | download/domain | 是 |
| `server/download/version-identity.js` | 版本身份的唯一判定口（GM-207／GM-024／GM-287）：同一目标路径只归属 | download/repository、download/service | 是 |
| `server/download/writer.js` | 正式原图落盘（716）：只写来源原始字节，不转换格式；越界目标拒绝。 | download/domain、download/service | 是 |
| `server/library/content-key.js` | 内容摘要 md5 计算（声明唯一点） | download/service、download/writer、library/scanner | **否**（writer.js:36 另算 md5） |
| `server/library/download-state.js` | 736/GM-299：单张卡片的下载态唯一判定点——三态互斥，未下载有确定值，不以  | waterfall/repository | 是 |
| `server/library/naming.js` | 本地命名纯函数（方案 §2.5 / §11「改本地目录名/图片名规则只动 namin | attribution/ownership、download/naming、download/service、library/renamer、library/scanner、waterfall/repository | 是 |
| `server/library/path-config.js` | 图库根、备份目录派生、路径切换闸门（方案 §2.5；seq 578/579/580） | library/routes | 是 |
| `server/library/presence.js` | 本地正式原图存在性核查（方案 §2.5；seq 569/585/586）。 | library/routes | 是 |
| `server/library/removal.js` | 画师移除编排（方案 §2.5 / §3.2 纪律 2「移除只经 library/re | library/routes | 是 |
| `server/library/rename-undo.js` | 回退/撤销体（存量整改 2-2）：改名 / 合并共用的失败回退唯一实现。 | library/renamer | 是 |
| `server/library/renamer.js` | 改名、合并、失败分支（方案 §2.5；seq 565/567/589/590/591 | library/routes | 是 |
| `server/library/repair.js` | 本地归档纠错（方案 §2.5：repair.js「本地归档纠错（批准后执行）」；§8 | library/routes、main | 是 |
| `server/library/repository.js` | 图库域表唯一写者（方案 §3.2 纪律 1/2：每张表只被其归属模块的 reposi | library/routes | 是 |
| `server/library/routes.js` | /api/library* 路由与库域装配（方案 §2.5 / §5.1）。 | http/routes、main | 是 |
| `server/library/scanner.js` | 文件夹级同步、启动/手动扫描、路径不可用冻结（方案 §2.5；seq 571/572 | library/renamer、library/routes | 是 |
| `server/preview/cache.js` | 预览缓存唯一实现 | http/routes | 是 |
| `server/preview/hd.js` | 高清预览取图唯一实现 | http/routes | 是 |
| `server/preview/routes.js` | 预览端点 | http/routes | 是 |
| `server/waterfall/admitted-pages.js` | 「这位画师当前一轮抓取与已发布集合里有哪些页」：输出只有准入页并集 | waterfall/domain | 是（编码重复→第5项） |
| `server/waterfall/display-source.js` | 按 009 image 维优先序与行有效性选出展示来源及其来源行事实；排序只消费本模 | download/card-resolver、preview/hd、waterfall/admitted-pages、waterfall/order、waterfall/posted-at、waterfall/recovery、waterfall/repository | 是 |
| `server/waterfall/domain.js` | 瀑布流域装配唯一处 | main | 是（但双出口→第5项） |
| `server/waterfall/filter.js` | B05 M1 筛选谓词（方案 §8.3；seq 4/641/645 的唯一权威实现点 | waterfall/order | 是 |
| `server/waterfall/order.js` | 可见全序唯一实现（可见性+排序同一次求值） | waterfall/domain | 是 |
| `server/waterfall/page-identity.js` | 「一个作品有哪些图片页」：输出全部随本模块存亡，不读 local_file、不读抓取 | waterfall/domain | 是 |
| `server/waterfall/paging.js` | B05 M1 逻辑分页（方案 §8.5；seq 112/113/114 服务端唯一权 | waterfall/snapshot | 是 |
| `server/waterfall/posted-at.js` | 按展示来源选出 work_source 行并取其 posted_at；有效性判定只在 | waterfall/domain | 是 |
| `server/waterfall/recovery.js` | 「本次 full-rescan/mixed 轮发布的作品，是否属于合格补回」；只消费 | waterfall/domain | 是 |
| `server/waterfall/released-facts.js` | 把抓取域存储行投影成瀑布流可消费的 camelCase 事实（解包只在此处做一次）； | waterfall/domain | 是 |
| `server/waterfall/repository.js` | 「一张卡当前的本地文件是哪一份」及其派生的展示路径、下载态、预览事实与定位目标 | waterfall/domain | 是（分层内两判定→§2.7） |
| `server/waterfall/reveal.js` | B05 M1 资源管理器定位（方案 §3.1/§5.1；seq 696 服务端动作本 | http/routes | 是 |
| `server/waterfall/routes.js` | B05 waterfall 域端点（方案 §3.1：端点表 §5.1 ＋ 域内装配拆 | http/routes | 是 |
| `server/waterfall/snapshot.js` | B05 M1 视图冻结（方案 §8.5 / [选择] P9；seq 114/115/ | waterfall/view | 是 |
| `server/waterfall/sort-key.js` | 排序（来源秩、页号秩、比较器）。 | waterfall/order | 是 |
| `server/waterfall/view.js` | B05 M1 读模型编排（方案 §5.2/§8.2/§8.3；seq 649/667 | waterfall/domain | 是 |
| `server/wiring/crawl-engine.js` | 唯一 engine（B04 欠账）：恢复＝register() 后 runTasks | main | 是 |
| `server/wiring/download-domain.js` | B06 下载域组合装配：组合根只经本模块接线，不把站点取件头写进传输层。 | main | 是 |
| `server/wiring/dpy.js` | DPY 域组合装配 | main | 是 |
| `server/wiring/misc-search.js` | B09 第二段域装配：杂图搜图 = 目录只读枚举 + 逐图三站编排 + 结果页视图  | main | 是 |
| `server/wiring/similarity.js` | 相似域组合装配 | main | 是 |
| `web/waterfall/BlacklistModal.vue` | Vue 组件（与同目录 model 一起审） | WaterfallPage.vue | 是 |
| `web/waterfall/card-identity.js` | 一张卡在渲染与逐卡状态里的唯一键；渲染 key（Masonry）与角度读写（prev | preview-model、rotation-model、WaterfallMasonry.vue | 是（# 编码另见 §2.8） |
| `web/waterfall/CardActions.vue` | Vue 组件（与同目录 model 一起审） | WaterfallCard.vue | 是 |
| `web/waterfall/CardContextMenu.vue` | Vue 组件（与同目录 model 一起审） | WaterfallPage.vue | 是 |
| `web/waterfall/completion-refresh.js` | 整轮完成刷新的重取策略 | WaterfallPage.vue | 是 |
| `web/waterfall/download-badge.js` | 「卡片上显示什么下载状态」 | WaterfallCard.vue | 是 |
| `web/waterfall/dpy-api.js` | 人工 DPY 提交客户端（确认标志显式） | DpyAction.vue | 是 |
| `web/waterfall/dpy-model.js` | DPY 锚点提取唯一实现 | CardContextMenu.vue | 是 |
| `web/waterfall/DpyAction.vue` | Vue 组件（与同目录 model 一起审） | WaterfallPage.vue | 是 |
| `web/waterfall/DpyConfirmDialog.vue` | Vue 组件（与同目录 model 一起审） | DpyAction.vue | 是 |
| `web/waterfall/external-links.js` | 外链构造（seq 2／5／6 与 B05-R3 的唯一构造点） | CardActions.vue、CardContextMenu.vue、PreviewToolbar.vue、WaterfallCard.vue | 是 |
| `web/waterfall/foreground-color.js` | 给定底色与两候选前景色，按相对亮度选前景（封面旋转按钮唯一消费方）； | CardActions.vue | 是 |
| `web/waterfall/layout-model.js` | 布局纯函数（WW/LAYOUT:columnCount/cardWidth…） | WaterfallMasonry.vue | 是 |
| `web/waterfall/page-navigation.js` | 跳页意图与「加载更多」的唯一执行链。 | WaterfallPage.vue | 是 |
| `web/waterfall/preview-model.js` | 「预览打开后按什么顺序导航、按键做什么、缩放取什么样式」；纯函数 | PreviewDialog.vue、PreviewImage.vue、WaterfallPage.vue | 是 |
| `web/waterfall/PreviewDialog.vue` | Vue 组件（与同目录 model 一起审） | WaterfallPage.vue | 是 |
| `web/waterfall/PreviewImage.vue` | Vue 组件（与同目录 model 一起审） | PreviewDialog.vue | 是 |
| `web/waterfall/PreviewToolbar.vue` | Vue 组件（与同目录 model 一起审） | PreviewDialog.vue | 是 |
| `web/waterfall/refresh-channel.js` | 刷新通道唯一实现（请求体/版本/结果） | WaterfallPage.vue | 是 |
| `web/waterfall/request-query.js` | 把会话视图快照与目标页翻成 /api/waterfall 与 /api/waterf | page-navigation、WaterfallPage.vue | 是 |
| `web/waterfall/rotation-model.js` | 「一张卡当前显示角度是多少」；只改显示、不写盘 | CardActions.vue、PreviewDialog.vue、WaterfallMasonry.vue | 是（module state 已登记） |
| `web/waterfall/similarity-api.js` | 两个轮次 GET 的唯一 HTTP 出口 | similarity-session | 是 |
| `web/waterfall/similarity-model.js` | 游标读写与画师范围判定的唯一实现 | main、similarity-session | 是 |
| `web/waterfall/similarity-session.js` | 完成事实一次性消费与视图刷新分离的唯一编排 | main | 是 |
| `web/waterfall/source-display.js` | 「卡片上显示哪条来源、哪个平台作品 ID」 | external-links、PreviewToolbar.vue、WaterfallCard.vue | 是 |
| `web/waterfall/tag-cn.js` | 标签中文映射唯一实现（state.map 已登记） | main、PreviewToolbar.vue | 是（module state 已登记） |
| `web/waterfall/view-anchor.js` | 位置锚点求取（只回答当前位置由哪个作品代表） | WaterfallPage.vue | 是 |
| `web/waterfall/ViewFilterControl.vue` | Vue 组件（与同目录 model 一起审） | WaterfallPage.vue | 是 |
| `web/waterfall/WaterfallCard.vue` | Vue 组件（与同目录 model 一起审） | WaterfallMasonry.vue | 是 |
| `web/waterfall/WaterfallMasonry.vue` | Vue 组件（与同目录 model 一起审） | WaterfallPage.vue | 是 |
| `web/waterfall/WaterfallPage.vue` | Vue 组件（与同目录 model 一起审） | App.vue | 是 |

#### 2.6.6 第 5 项（同一事实不得多处表示）—— 三个实例，FAIL

| 实例 | 两处表示 | 后果 |
|---|---|---|
| a 页身份编码 | `similarity/cluster.js:7—9 clusterKey`（`${workId}\|${pageKey??''}`，`pairing.js:4` 明写「页身份编码唯一权威＝clusterKey」） vs `waterfall/admitted-pages.js:23` 同一格式手拼 | 若 `clusterKey` 改形（如加 source 维），准入页去重键与簇键分叉；`admitted-pages.js:3` 还自称「不另写第二套算法」，与代码相反。当前两串同值，属**结构违规、暂无行为差**。 |
| b 内容摘要 | `library/content-key.js:5 contentKeyOfBytes`（md5） vs `download/writer.js:36` `createHash('md5')` 流式 | 改一处算法即让流式落盘与整包落盘的 `content_key` 不同；`download/service.js:88/93` 用键比对，会把已完成的下载判成未完成或重复。当前同为 md5，属**潜伏分叉**。删改自检：把 `content-key.js` 的 `md5` 改 `sha256`，K1 点名的 716/728/710/735 五用例仍 5/5 绿——**用例不钉算法**，分叉不会被现有测试拦住。 |
| c 准入页并集出入口 | `waterfall/domain.js:48`（合成读面 `repository.admittedPagesOf`，生产唯一通路） vs `:70`（domain 顶层同名键） | 同一函数两个出口；生产只经 `repository`，顶层仅测试夹具消费 → 同时命中第 4 项「无调用方公开面」。 |

其余「多编码」仅作观察、不计 FAIL：`preview/cache.js:28` 用 `#` 作缓存键、`web/waterfall/card-identity.js:6` 用 `#` 作 DOM key（不同命名空间，非身份权威）。

### 2.7 根因归并

（本项是审核动作：完成归并即 PASS；下表同时给出每条根因的受影响 seq 与删除自检。）

本轮 5 个 FAIL 归为 **4 条代码根因 ＋ 1 条流程根因**；同一根因下的 seq 与判据全部列出。

| 根因 | 缺的唯一权威 | 受影响 seq／判据 | 实测位置 | 本轮整改触及？ | 删除自检 | 判定 |
|---|---|---|---|---|---|---|
| **R1 本卡当前本地文件的单一选择** | 「这张卡现在的本地文件是哪一份」应当只有一个选择点；现在同一函数内有两条判定，无键路径不看 `present`、不算跨站共享 | 726（已实现）、736（已实现）、696（B05 GM-114，I2/I4 必核）、738（说明） | `waterfall/repository.js:71—78`（无键） vs `:80—90`（有键）；`:45—51 currentVersionRowsOf` | 是，但只加了 `:88` 的「在盘行优先」 | **实跑**（`iso4` 隔离副本）：① 删 `:88` 的 `find(present===1)` → `696 同键两行` 复红，`736 同页两版并存` 仍绿（该夹具的首行恰是在盘行，用例未钉住次序）；② 把 `:72` 的 `ownFiles[0]` 改为「先取 `present===1`、再退首行」→ `PAIR_KEYLESS` 变 `downloaded/present=1/A-1.png`，`REAL_KEYLESS` 变 `downloaded/relPath=…p0 画师甲.png/present=1/preview=.png/target=.png`，有键结果不变（`PAIR_KEYED` 同值，696＋736 五用例 5/5）。**`:72` 是根因点，一行可修** | **症状**：N 修的是 r8 报的有键探针，同一事实的另一条路径仍在 |
| **R2 页身份编码的唯一权威** | `clusterKey` 已被声明为唯一编码（`similarity/pairing.js:4`），但 `admitted-pages.js:23` 自行拼同一格式串 | 683（准入页）、646（页身份）；模块化第 5 项 | `admitted-pages.js:23` vs `similarity/cluster.js:7—9` | 是（N 把准入页拆成独立模块时新写） | 把 `admitted-pages.js:23` 改为 `clusterKey(page)`，683 用例 5/5＋共灭 5/5 不动；当前无行为差，删改都不红 → 说明它是**纯结构重复** | **根因**（结构违规，非行为 bug） |
| **R3 准入页并集的公开出口** | 一个读面只应有一个出口；现在 domain 返回对象里出现两次同一函数 | 683（测试走的是非生产出口）；第 4/5 项 | `waterfall/domain.js:48`（生产） vs `:70`（顶层，仅 `_waterfall-fixture.js:101`） | 是（N 在 `:48` 新增合成读面，未删 `:70`） | 删 `domain.js:70` 一行，683 三个用例改走 `env.repository.admittedPagesOf` 后全绿；生产路径零改动 | **根因**（重复出口＋无生产读者的公开面） |
| **R4 内容摘要的唯一算法** | 「同一份字节的内容身份」应只有一个哈希实现；现在整包走 `content-key.js:5`（md5），流式走 `writer.js:36`（另写 md5） | 716/730（落盘）、726/728/710/735（键比对）；第 5 项实例 b | `library/content-key.js:5` vs `download/writer.js:36` | **否**（本轮未触及） | 把 `content-key.js` 的 `md5` 改为 `sha256`，K1 点名的 716/728/710/735 五个用例仍 **5/5 绿**——用例没钉住算法；同时 `writer.js` 仍写 md5 → 流式落盘的键与读面重算键分叉，`service.js:93 sameContent` 会把已下载判成未下载 | **根因**（存量遗留，潜伏分叉＋覆盖缺口） |
| **R5 审核期候选不可界定** | 被审字节在审核中被改写，且申报集少于实际写入集 | I1；所有功能的「证据对应哪一版」 | §0.3／§1.3 的 7 个时刻、5 个 similarity 测试文件 | —（不是代码整改） | 无法用删除自检，只能重审冻结字节 | **流程根因**：本报告结论只对 §0.1 字节有效 |

**一并回答「本次整改修的是根因还是症状」：**

- 696／736／726：**症状**。r8 的探针是「同键（有 content_key）两行」，N 在 `:88` 加了在盘优先，探针转绿；同一函数的无键路径（`:72`）没动，而 P 源的**常态**就是无键（`pixiv.js:68—72`＋`admission.js:145—148`），所以 GM-207/GM-114/GM-317 在 P 上仍不成立。
- 683／646：**根因级拆分正确**（准入页与本地选档确实共灭分离，`boundaries.mjs` 的 `select candidate 5✔` 与 `recovery identity 6✔` 证实），但拆分时新造了 R2/R3 两处结构重复。
- 内容摘要（`content-key` vs `writer`）：本轮**未触及**，属存量遗留；删改自检显示现有用例根本不区分 md5/sha256（5/5 仍绿），故它不是「本轮整改引入」，而是「本轮没修到的第 5 项」。

### 2.8 禁止补丁套补丁／禁止无主判定

**判定：FAIL。**

| 检查 | 实测 | 结论 |
|---|---|---|
| 同一业务事实是否仍有两份权威实现 | ① 本卡本地文件：`repository.js:72` 与 `:88` 两条判定（R1）；② 内容摘要：`content-key.js:5` 与 `writer.js:36`（§2.6.6-b，根因 R4）；③ 页身份编码：`clusterKey` 与 `admitted-pages.js:23`（根因 R2） | **是**，三处 |
| 是否用整改文件「装修」而非落回既有职责 | R1 的修法是在同一函数里**再加一条**在盘优先规则（`:88`），未把两条路径收敛到一个选择；属「补丁套补丁」形态（旧判定保留、新判定并列） | **是** |
| 是否有覆写／旁路／兼容层 | `domain.js:26` 把 `similarityRead` 归一成「函数或对象」两种形状（组合根传取值函数、e2e/集成传对象）。同一依赖两种形状是兼容分支，读面本身无第二实现；本席按**观察 O-3** 记，不计 FAIL | 候选信号 |
| 零调用公开面 | `waterfall/domain.js:70 admittedPagesOf`：生产读者 0（`main.js:240—243` 只转发 `repository`；`wiring/similarity.js:42` 取 `repository.admittedPagesOf`）；唯一读者是 `tests/integration/waterfall/_waterfall-fixture.js:101`。`verify-readers` 因「测试也算读者」未报（keys=1334） | **是**（第 4 项） |
| 不可达分支 | 逐条核 `selectCardFile`：`verifiable=false` 分支由「同源当前版行缺键、历史行有键」可达（`currentVersionRowsOf` 按 `source\|sourcePid` 取最后一行）；其余 `??` 兜底均由真实空态可达，未发现死分支 | 未发现 |
| 为「以后可能」写的回退 | `?:`／`??` 均有当前调用方可达路径；`previewFacts` 的 `pageVersions.length===0` 由「请求页不在已发布页集」可达（`routes.test.js` 400/404 分支） | 未发现 |
| 同一事实多处展示 | 见 §2.6.6 三实例＋`domain` 双出口 | **是** |

> 结论：R1 的整改方式本身构成「同一规则第二处实现」，且它正是本轮功能 FAIL 的直接原因；R2/R3 是 N 拆分时新引入的结构重复；R4 使「补丁是否修到根因」无法用申报集证明。

## 3 gate 实测

### 3.1 全量测试

命令：`node --test`（工作目录＝仓库根，当前字节）。

| 次 | 时刻 | 结果 | 说明 |
|---|---|---|---|
| 1 | 21:11 | tests 1661 / pass 1653 / **fail 7** / skip 1 | 候选改写中间态：6×`admittedPagesOf is not a function`＋1×115 |
| 2 | 21:19 | tests 1662 / pass 1660 / **fail 1** / skip 1 | 失败者＝`151 真实 429 + Retry-After 秒数按 30 天排期`（`actual=604800000 / expected=2592000000`） |
| 3 | 21:20 | tests 1662 / pass 1660 / **fail 1** / skip 1 | 失败者＝`719 已终止的流式取件不提交正式文件`（残留 `9101 画师甲.png.part-…`） |
| 4—9 | 21:30—21:45 | tests 1662 / **pass 1661** / **fail 0** / skip 1（连续 6 次） | 当前字节稳定后连跑六次全绿 |

末行原文（第 9 次）：`ℹ tests 1662`／`ℹ pass 1661`／`ℹ fail 0`／`ℹ skipped 1`。

### 3.2 四支校验器（本席实跑，末行原文）

| 命令 | 末行 |
|---|---|
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1334` |
| `node tools/verify-batch-table.mjs B06` | `PASS BATCH-TABLE B06` |

### 3.3 归属快照

`node tools/export-contract.mjs --out D:/tmp/r13/contract-r13.json --seqs "708,712,720,723,724,725,727,737,738,739,1030,1031,1066,1070"` →
`SNAPSHOT modules=302 seq=74/14 missing=0 state=4`。

### 3.4 单文件体积

12 类后缀（`js/mjs/cjs/jsx/ts/tsx/vue/css/scss/sass/less/html`），`src`＋`tests` 递归：
`CODE_FILES=787 COUNT=0 MAX=19992`。

### 3.5 gate 结论

当前字节 gate **绿**（6 连绿）。但审核窗口内两次全量各 1 fail（§3.1 第 2、3 次），且第 1 次为候选中间态——「本轮 gate 从头到尾全绿」不成立；只能主张「冻结字节下 green」。见观察 O-1、O-4。

## 4 观察项（不阻断）

| 编号 | 观察 | 证据 | 为何不阻断 |
|---|---|---|---|
| O-1 | 全量并发下两处不稳定：`151 真实 429…`（`tests/integration/account-health/runner-evidence.test.js:36`）一次落到 7 天兜底；`719 流式取件终止`（`tests/integration/download/719-stream-abort-no-commit.test.js:14`）一次残留 `.part-` 文件后未清 | §3.1 第 2、3 次；`719` 单文件连跑 5 次 2/2 全绿 | 当前冻结字节 6 连绿；两例均属跨用例并发/时序，未复现于稳定态。建议 B06 收口前把这两例改成就地可重入（不属 M1 交付面）。 |
| O-2 | `src/server/library/rename-undo.js:6` `class UndoFailure extends Error` 是新文件里的 `extends`，字面命中「新代码不得新增 extends」；但它只继承内建 Error、不继承领域行为 | `rg '\bextends\b' src tests` 仅此 1 处生产代码 | 组合优先的本意是禁止领域复用靠继承；是否按字面判违规请二审裁定。 |
| O-3 | `src/server/waterfall/domain.js:26` 把 `similarityRead` 归一成「函数或对象」两种形状（组合根传取值函数、e2e/集成传对象） | `domain.js:24—26` 注释与代码 | 属依赖形状归一，不是读面第二实现；但「同一依赖两形状」是兼容分支，建议后续只留取值函数一种。 |
| O-4 | 审核期候选被第三方改写（§0.3），`fill.json`／CSV／`report-b06-m1-fix-n.md` 在审核中被重写 | §0.3 七行时刻表；首轮 7 fail | 已在 §0.1 用字节指纹锁定结论；不影响本报告结论，但影响任何「从头到尾全绿」的叙事。 |
| O-5 | 账目 `plan` 字段引用「一审**增量** r5 PASS 10／FAIL 0」作为依据（如 seq 708） | `artifacts/B06/fill.json` rows.708.plan | 2026-11-24 裁定「一审二审每轮全量、不设增量轮」；增量 PASS 不再是有效证据。行状态本身由本报告 §2.1 全量重核，故不阻断，但账目措辞需在收口回填时改。 |
| O-6 | 上一轮 `B06-m1-build-first-r12.md:149` 写 `revealTarget=relPath`；当前实现是 `revealTarget=localPath`（N 整改后） | `repository.js:164`；`git` 无基线 | 历史报告记录的是当时字节，不是当前实现缺陷；提示后续引用 r12 的结论需按 N 重新核。 |
| O-7 | `verify-readers` 把测试夹具算作读者，无法识别「仅测试消费」的公开面（`domain.admittedPagesOf` 未被报） | §3.2 `keys=1334`；§2.8 零调用面 | 工具定位是零读者守卫，不是生产读者守卫；本项由审核席人工判（§2.8）。 |
| O-8 | `similarity/pairing.js` 的 `pageIdOf/samePage` 与 `clusterKey` 并存（字段比较＋编码），`admitted-pages.js` 再拼一次；同一身份三种用法 | `pairing.js:8—14/17`；`cluster.js:7—9`；`admitted-pages.js:23` | `pairing.js` 字段比较是配对语义所需（不是编码），不计为第二权威；只有 `admitted-pages.js:23` 的编码重复计 FAIL（§2.6.6 a）。 |

B06_M1_REVIEW_FULL_R13: PASS 3 / FAIL 5
