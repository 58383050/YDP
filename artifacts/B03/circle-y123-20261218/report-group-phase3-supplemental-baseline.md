# 第三阶段下载基准合并与补证归档（Group，节省额度链）

2026-12-19。本单只做第三阶段测试基准的隔离合并、补证、红绿实跑与归档；**不改产品、不改共享测试/配置/dist/矩阵/运行库，不启动生产服务，不提交推送，不派子代理，不访问外站或真实图库，不复制生产数据、Cookie/key、真实图片**。本报告是“待阶段启用的测试基准”，不是产品验收；红态不等于产品缺陷已定案，也不以本单代替第三阶段整改与最终门禁。

## 1. 结论摘要

- 隔离副本：`D:/tmp/r275-phase3-supplemental-baseline-20261219-r2`，基线提交 `663bbb44d36e44c2f87155173d1626ba19d5bfdb`（共享工作树快照；共享仓库 HEAD 仍为 `d3ab260`，并行未提交改动未触碰）。
- 两套已归档补丁已合并为一份统一测试补丁：`phase3-supplemental-baseline-tests.patch`，26 文件，`+1175/-59`，82,825 B，SHA256 `df163719144ee3808416ff742e20a4aa04f997d8047a93ccef4a390266205960`。
- 原下载补丁 `phase3-download-baseline-tests.patch` 在基线上恰有 4 个冲突文件：`907-deferred-force`、`907-restart-force`、`1066-response-bound-version-race`、`708-preview-overwrite`。本轮**保留当前基线版本，不用旧补丁反向覆盖**；这 4 个文件实跑 1/1、1/1、2/2、2/2 全绿。原命名补丁 13 文件 `git apply --check` 退出 0。
- 统一补丁在基线工作树 `git apply --check` 退出 0，在最终树 `git apply --check --reverse` 退出 0；补丁路径全部位于 `tests/`，无 `src/`、配置、dist 或工具改动；`git diff --check` 退出 0，无 CRLF/行尾空白。
- 定向实跑 29 个目标测试文件：140 例，**70 绿 / 70 红 / 0 跳过**。红态集中在第三阶段已裁定但产品尚未实现的四类：单图停止接口与面板按钮、1700×770 固定尺寸门槛、类 Yande 统一命名/分类/galleryName/历史迁移、old 直接重下原位覆盖。另有 5 个相邻文件 11/11 绿、5 个旧版本相关文件 12/12 绿；这些绿例只作相邻回归，不代替第三阶段义务验收。
- 本轮修正两处 Ordinal 断言：`593-booru-history.test.mjs:125` 由 `alpha Z` 改为 `Z alpha`（严格 UTF-16 Ordinal，`Z` 先于 `alpha`）；`708-force-overwrite-root.test.mjs:117` 新下载目标改为 `tag 画师甲`（`tag` 先于 `画师甲`）。修补丁带来的 3 处 CRLF 已规范为 LF。
- 历史迁移真实入口：`library/renamer.js:48` 在目标目录名等于原目录名时直接返回，`wiring/artist-rename.js:221` 在启动自动改名时对 `folder === chosen.name` 直接返回；两处都会使“目录名不变、历史文件名/mpkg/路径仍需迁移”失效。593 既有用例覆盖直接入口，本轮另加一条经 `createStartupArtistRename` 的启动入口用例（`593-booru-history.test.mjs:144`），当前真实红。
- 旧版本追踪：按用户裁决不做专门旧作品主动更新/回访。`platform/refresh.js` 的差分只取新发现作品（`:98-105`），现有 `1066-response-bound-version-race`、`726-same-path-version-boundary`、`736-versioned-current-file` 等 12 例全绿，证明“旧响应不冒充新版、版本行可并存、手动重下/本地完成”仍可验证；本单不新增不存在的更新器接口或假测试。
- 20KB：26 个改动测试/夹具文件最大 11,512 B；副本 `tests` 目录全部 1,471 文件（其中代码类 1,357 文件）最大 19,926 B（`tests/integration/waterfall/view.test.js`），无 >20,000 B。未运行构建/E2E/生产实机；本单无产品改动，构建不提供额外测试基准信息。

## 2. 基线与隔离

| 项 | 实测 |
|---|---|
| 共享仓库 | `D:/program files/tools/codeg-YDP`，HEAD `d3ab260`，分支 `main...origin/main [ahead 1]`；本单未暂存、提交、清理或改写共享树 |
| 隔离副本 | `D:/tmp/r275-phase3-supplemental-baseline-20261219-r2` |
| 基线提交 | `663bbb44d36e44c2f87155173d1626ba19d5bfdb`（`baseline: shared source and tests`，2026-12-19 20:25:51 +0800） |
| Node | v24.21.0 |
| 运行环境 | 每个文件独立 `node --test --test-concurrency=1`；`HTTP_PROXY/HTTPS_PROXY/ALL_PROXY` 已清空；`R275_DATA_DIR=<副本>/isolated-data`；`R275_PORT=15379` |
| 数据边界 | 测试自身使用 `D:/tmp/r275-m2-*` 等临时目录；未复制 `.data`、生产库、账号凭据、Cookie/key 或真实图片 |
| `src` 树 SHA256 | `25d2bda3dea7308be49134661ffc32fc56b9be66fedc1094635f1f1feae0cde8`（与共享快照同内容；本轮未改 `src`） |
| `tests` 树 SHA256（合并后） | `cad796a7e8b47ec68e65c083e0ec14e491cf5d18cae930bb09a79668c7d85bc0` |
| 基线/源/测试/环境明细 | `phase3-supplemental-baseline/baseline.json`、`environment.txt`、`test-tree-hash.txt`、`test-file-hashes.tsv` |

基线快照包含共享工作树当时已有的并行 phase2/phase3 未提交改动；本单只在其上应用测试补丁，不回写共享树。4 个冲突文件保留的正是该快照中的当前版本，哈希见 `phase3-supplemental-baseline/kept-baseline-hashes.tsv`。

参考材料：`report-group-phase3-download-baseline-archive.md`、`report-astra-phase3-classified-filename-baseline.md`、`report-group-phase3-classified-filename-baseline-verify.md` 及两份原补丁；本轮独立重跑并按最新裁决纠偏，未沿用其绿态/红态计数。

## 3. 补丁合并、冲突与可应用性

### 3.1 原补丁

| 补丁 | 大小/统计 | SHA256 | 基线 `git apply --check` |
|---|---|---|---|
| `phase3-download-baseline-tests.patch` | 54,315 B；17 文件 +792/-57 | `9a89b163d5324dad98c4e8924ffd055a78aa8711b88817b76af48c31a7e81c53` | 退出 1，恰有 4 个冲突文件 |
| `phase3-classified-filename-astra-tests.patch` | 36,732 B；13 文件 +428/-28 | `cf8d490a6750340be3da09616206d59bb1a40ed55491901fdcc9cc9b58769dda` | 退出 0 |

原补丁检查原始输出：`phase3-supplemental-baseline/original-patch-checks.txt`。

### 3.2 四处冲突：保留当前基线，不反向覆盖

`git apply --check` 的实际冲突：

| 文件 | 旧补丁冲突位置 | 当前基线保留内容 | 本轮实跑 |
|---|---|---|---|
| `tests/integration/b12/907-deferred-force.test.mjs` | `:30` | 已有 `upsertFolder` 夹具及人工 force/自动 `local_complete` 双路径断言（`:33`、`:72-73`、`:93`） | 1/1 绿 |
| `tests/integration/b12/907-restart-force.test.mjs` | `:31` | 同上，覆盖 429 排队后重启恢复仍建第二个任务（`:78-79`、`:109`） | 1/1 绿 |
| `tests/integration/download/1066-response-bound-version-race.test.js` | `:30` | 当前版本已改为“先进入取源等待、再并行落旧版”，覆盖旧响应→本地完成、新响应→新版本任务；`versionRows` 两行（`:66-81`） | 2/2 绿 |
| `tests/integration/download/708-preview-overwrite.test.mjs` | `:2` | 当前版本已含 tier `null/5`、本地移动、`.rot/.mpkg`、拒绝客户端 `relPath`（`:11-71`） | 2/2 绿 |

保留理由：这 4 个文件当前版本已包含与旧补丁等价或更新的并行改动；若把旧 hunk 套回去，会覆盖当前夹具/竞态/本地移动断言，属于“补丁套补丁”。统一补丁因此不含这 4 个文件；启用时必须以 `kept-baseline-hashes.tsv` 核对实际文件仍是这些版本，若有变化要重跑对应 4 个文件。

### 3.3 统一补丁

| 检查 | 命令 | 结果 |
|---|---|---|
| 仅测试/夹具 | `git diff --cached --name-only` | 26/26 均在 `tests/` |
| 相对路径 | `git diff --cached -- tests` | 全部 `a/tests/... b/tests/...` |
| 统计 | `git diff --cached --stat` | 26 文件，+1175/-59 |
| 字节 | `stat -c %s` | 82,825 B |
| SHA256 | `sha256sum` | `df163719144ee3808416ff742e20a4aa04f997d8047a93ccef4a390266205960` |
| 基线正向应用 | 基线 worktree `git apply --check` | 退出 0 |
| 最终树反向应用 | `git apply --check --reverse` | 退出 0 |
| 当前共享树只读检查 | 共享仓库 `git apply --check`（2026-12-19T20:47:33+08:00，HEAD `d3ab260`，含并行未提交改动） | 退出 0，未应用 |
| 空白 | `git diff --check -- tests` | 退出 0，无输出 |
| CRLF | 扫描补丁/改动测试文件 | 0 行；原 3 处 CRLF 已清 |
| 20KB | 改动文件 + 全 `tests` 扫描 | 改动最大 11,512 B；全树最大 19,926 B；0 超限 |

证据：`phase3-supplemental-baseline/patch-stat.txt`、`changed-files.txt`、`unified-patch-checks.txt`、`diff-check.txt`、`20kb-scan.txt`。

## 4. 本轮修正、补证与不新增的东西

1. **Ordinal 断言修正**
   - `tests/integration/library/593-booru-history.test.mjs:125`：历史同号异内容冲突改名预期由 `alpha Z` 改为 `Z alpha`。用户裁决为“标签字典序（画师参与排序）”，按严格 Ordinal，`Z`（U+005A）在 `alpha`（U+0061）之前；`Z alpha` 与 `Z` 替换 `Old` 后的标签集合一致。
   - `tests/integration/download/708-force-overwrite-root.test.mjs:117`：非强制新下载目标由 `画师甲 tag` 改为 `tag 画师甲`。`tag`（U+0074）在 `画师甲`（U+753B）之前；旧写法把画师固定首位，与最新裁决冲突。
   - 其余命名相关文件的预期已按“站点名 + 作品 ID + 单空格 + 可见标签 Ordinal 排序、画师参与排序、标签内部空格下划线、隐藏 general、未知分类全保留、240B 整标签删减”复核；`1030-tags-chain-e2e`、`1030-visit-filename`、`1030-booru-filename`、`562-gallery-names`、`25-profile-index` 等的新预期均与 Ordinal 一致。

2. **CRLF 清理**
   - 原补丁带入的 3 处 CR 行：`593-booru-history.test.mjs` 第 130/162 行、`1030-booru-filename.test.mjs` 第 55 行；已规范为 LF，统一补丁 `grep -cU $'\r'` 为 0，`git diff --check` 退出 0。

3. **历史迁移真实入口补证**
   - 直接入口：`src/server/http/routes.js:112` 使用 `renameArtistFolderOnce`；`library/renamer.js:127` 的 `renameArtistFolder` 是既有公开入口。`library/renamer.js:48` 在 `newFolderName === folderRelPath` 时直接返回，导致“目录名不变但历史文件名/mpkg/DB 路径需迁移”不执行。
   - 启动入口：`src/server/wiring/artist-rename.js:221` 在 `folder === chosen.name` 时返回 `unchanged`，因此即使未来修正 `doRename`，真实启动自动改名仍会跳过同名目录。
   - 本轮新增 `tests/integration/library/593-booru-history.test.mjs:144`“启动自动改名在目录名不变时仍迁移历史文件名、mpkg 与路径”，用 `createStartupArtistRename`（真实公开装配入口）驱动，`resolveNames`/`exists` 只作既有注入，不新增产品接口；断言目录仍为 `M`、图片/`.rot`/`.mpkg` 一起改名、DB `rel_path` 同步、重复执行幂等。当前实跑红（旧文件仍在，期望新文件 ENOENT），把启动入口缺口与直接入口缺口分开留证。
   - 未伪造“独立批量迁移 API”：产品当前没有该入口；若未来新增，启用时必须按实际入口补测并复验。

4. **old 直接重下与数字档移动**
   - `708-booru-old.test.mjs:23-70` 同时覆盖 tier `null`（old 直接重下原地覆盖、不移动）与 tier `2/3/4/5`（移到对应数字目录、只留一份、mpkg/rot/DB 一致、重复点击不重复下载）。tier 2/3/4/5 实跑 4/4 绿；tier null 红，实际生成 `M/yande.re 731 A M series--dup-1.jpg` 而非覆盖 `M/old/yande.re 731 A M series.jpg`。这正是用户“old 直接重下不移动”的独立红态，不能用数字档绿例代替。
   - `708-local-placement-move.test.mjs` 4/4 绿、`708-local-placement-rollback.test.mjs` 3/3 绿、`708-preview-overwrite.test.mjs` 2/2 绿、`708-card-file.test.mjs` 4/4 绿；`local-placement.js`/`card-file.js` 现有公开接线可复用，不需在本轮造新入口。

5. **单图停止**
   - `1031-single-task-stop.test.js` 覆盖在途流式、等待中、失败重试三种状态：立即 `aborted`、清 `.part-*`、保留完整原图、其他任务继续；`1031-stop-button-ui.test.mjs` 覆盖面板每个在办任务一个停止按钮、只 POST 该 taskId、不恢复整队暂停/取消、历史项无按钮。当前 5/5 红：`download/routes.js` 只有 request/panel/history（`:8-24`），`runner.js:2` 明示无暂停/取消入口，`DownloadPanel.vue:4` 明示无停止按钮。另 `714`、`1070`、`737`、`1031-infinite-retry-no-pause` 的路由面断言也因缺 `POST /api/download/stop` 而红，属于同一缺口的不同消费者，不重复造第二套停止接口。

6. **尺寸门槛**
   - `720-obtained-size-admission.test.js:18-67` 覆盖 1699×770、160×90 合法静态图原字节完成，以及非图字节拒绝后重试换合法图；`720-reject-release-retry.test.js:29-100` 覆盖截断流清理、执行槽释放、失败重试、换完整小图完成。当前红因均为 `download_size_rejected_...`，与 `size-admission.js:14` 的 `width < 1700 || height < 770` 硬门槛一致。动图排除、`expected` 同尺寸小版校验仍保留绿（2/5 绿），没有把完整性/动图/小版承诺一起取消。

7. **旧版本追踪取消**
   - 只核既有正常抓取、手动重下、版本事实与完整性；未新增“主动回访旧作品/旧作品更新器”接口或测试。`1066-response-bound-version-race.test.js` 2/2 绿（旧响应→`local_complete`，新响应→绑定新版本任务，`versionRows` 两行）；另 `1066-temporary-source-wait` 3/3、`1066-empty-response-not-delisted` 3/3、`726-same-path-version-boundary` 1/1、`736-versioned-current-file` 3/3、`726-version-in-flight-coexist` 2/2 全绿。`platform/refresh.js:98-105` 只对目录差分中的新作品取记录，不重下既有原图；符合“放弃专门旧作品更新追踪、但不把旧响应误记为新内容”的裁决。

## 5. 实跑结果

执行方式：每个文件独立 `node --test --test-concurrency=1 <file>`（整文件，无 `--test-name-pattern` 过滤）；日志在 `phase3-supplemental-baseline/per-file/`，逐文件命令/退出码/计数在 `per-file-summary.tsv`。

### 5.1 目标文件（29 文件）

| # | 文件 | tests | pass | fail | 退出 |
|---|---|---:|---:|---:|---:|
| 1 | `tests/integration/b12/907-deferred-force.test.mjs` | 1 | 1 | 0 | 0 |
| 2 | `tests/integration/b12/907-restart-force.test.mjs` | 1 | 1 | 0 | 0 |
| 3 | `tests/integration/download/1066-response-bound-version-race.test.js` | 2 | 2 | 0 | 0 |
| 4 | `tests/integration/download/708-force-overwrite-root.test.mjs` | 2 | 1 | 1 | 1 |
| 5 | `tests/integration/download/708-local-placement-move.test.mjs` | 4 | 4 | 0 | 0 |
| 6 | `tests/integration/download/708-local-placement-rollback.test.mjs` | 3 | 3 | 0 | 0 |
| 7 | `tests/integration/download/708-preview-overwrite.test.mjs` | 2 | 2 | 0 | 0 |
| 8 | `tests/integration/download/1030-tags-chain-e2e.test.js` | 1 | 0 | 1 | 1 |
| 9 | `tests/integration/download/1030-visit-filename.test.mjs` | 9 | 1 | 8 | 1 |
| 10 | `tests/integration/download/708-booru-old.test.mjs` | 5 | 4 | 1 | 1 |
| 11 | `tests/integration/identity/25-profile-index.test.mjs` | 13 | 12 | 1 | 1 |
| 12 | `tests/integration/identity/472-coop-waterfall.test.mjs` | 14 | 6 | 8 | 1 |
| 13 | `tests/integration/library/593-booru-history.test.mjs` | 10 | 0 | 10 | 1 |
| 14 | `tests/integration/platform/119-all-sites.test.mjs` | 4 | 3 | 1 | 1 |
| 15 | `tests/unit/download/1030-booru-filename.test.mjs` | 27 | 9 | 18 | 1 |
| 16 | `tests/unit/download/1030-site-naming.test.js` | 2 | 1 | 1 | 1 |
| 17 | `tests/unit/download/1030-yandere-tags-naming.test.js` | 10 | 7 | 3 | 1 |
| 18 | `tests/unit/download/1031-infinite-retry-no-pause.test.js` | 1 | 0 | 1 | 1 |
| 19 | `tests/unit/download/1031-single-task-stop.test.js` | 3 | 0 | 3 | 1 |
| 20 | `tests/unit/download/1031-stop-button-ui.test.mjs` | 2 | 0 | 2 | 1 |
| 21 | `tests/unit/download/1070-unfinished-resume.test.js` | 1 | 0 | 1 | 1 |
| 22 | `tests/unit/download/708-card-file.test.mjs` | 4 | 4 | 0 | 0 |
| 23 | `tests/unit/download/714-continuous-retry.test.js` | 1 | 0 | 1 | 1 |
| 24 | `tests/unit/download/720-obtained-size-admission.test.js` | 5 | 2 | 3 | 1 |
| 25 | `tests/unit/download/720-reject-release-retry.test.js` | 1 | 0 | 1 | 1 |
| 26 | `tests/unit/download/737-no-pause-resume-retry.test.js` | 1 | 0 | 1 | 1 |
| 27 | `tests/unit/identity/562-gallery-names.test.mjs` | 3 | 1 | 2 | 1 |
| 28 | `tests/unit/library/1030-y-dedupe-lexical.test.js` | 1 | 0 | 1 | 1 |
| 29 | `tests/unit/library/naming.test.js` | 7 | 6 | 1 | 1 |
| — | **合计** | **140** | **70** | **70** | — |

### 5.2 相邻回归与旧版本回归

| 集合 | 文件 | tests | pass | fail |
|---|---|---:|---:|---:|
| 相邻 | `604-gallery-y-types`、`1030-selected-y-tags-chain`、`1030-y-rename-roundtrip`、`works-versions`、`works` | 11 | 11 | 0 |
| 旧版本 | `1066-temporary-source-wait`、`1066-empty-response-not-delisted`、`726-same-path-version-boundary`、`736-versioned-current-file`、`726-version-in-flight-coexist` | 12 | 12 | 0 |

证据：`adjacent-summary.tsv`、`old-version-summary.tsv`、`per-file/adjacent__*.log`、`per-file/oldver__*.log`。

### 5.3 红态事实（按类别）

完整逐文件红因：`red-reasons.txt`；关键 actual/expected：

| 类别 | 代表位置 | 预期 | 实测/说明 |
|---|---|---|---|
| 单图停止接口/UI | `1031-single-task-stop.test.js:42`、`1031-stop-button-ui.test.mjs:43` | 存在 `POST /api/download/stop`；每个在办任务一个停止按钮 | 路由不存在；面板停止按钮 0 个 |
| 固定尺寸门槛 | `720-obtained-size-admission.test.js:18/33/47`、`720-reject-release-retry.test.js:29` | 1699×770、160×90、1200×800 合法静态图完成 | `download_size_rejected_1699x770` 等；`size-admission.js:14` 硬门槛 |
| 命名：画师固定首位/未排序 | `708-force-overwrite-root.test.mjs:117`、`1030-tags-chain-e2e.test.js:46`、`1030-booru-filename.test.mjs` | `tag 画师甲`、`... banana ... 画师甲` 等 Ordinal 结果 | `画师甲 tag`、`画师甲 banana ...` |
| 命名：D/G/R34/S 前缀与解析 | `472-coop-waterfall.test.mjs:84`、`1030-visit-filename.test.mjs` | `danbooru 621 amber_studio meion`、`gelbooru ...` 等 | `D_621 meion`、`gelbooru_731_hash.jpg` 等 |
| 命名：分类/galleryName | `1030-visit-filename.test.mjs:31` 等 | 隐藏 general、未知分类全保留、旧 gallery 名迁移到正式名 | `M/yande.re 731 M z alpha halo series group untyped.png`；galleryName 直通 |
| 命名：240B/首标签 | `1030-booru-filename.test.mjs` 240B/首标签用例 | 240B 边界按完整标签删减；首标签超限也只保留 `yande.re 731.png` | 超长首标签未按预期截断 |
| 历史迁移 | `593-booru-history.test.mjs:54-186` | 目录名不变时图片/`.rot`/`.mpkg`/DB 路径迁移，新旧名可重扫且不重复 | 旧文件仍在，期望新名 ENOENT；启动入口返回 `unchanged` |
| old 直接重下 | `708-booru-old.test.mjs:59` | 覆盖 `M/old/yande.re 731 A M series.jpg` | 生成 `M/yande.re 731 A M series--dup-1.jpg` |
| 命名：空格/前缀 | `25-profile-index.test.mjs:16`、`562-gallery-names.test.mjs:14` | `New__Artist`、`Y_artist` | `New_ Artist`、`Y artist` |
| 停止相关路由面 | `714:12`、`1070:14`、`737:30`、`1031-infinite-retry-no-pause` | 仅新增单任务停止，不恢复整队暂停/取消 | 路由表缺 `POST /api/download/stop` |

已保留的绿态（不代替验收）：907 两个 force 场景；1066 旧/新响应竞态；708 local placement 移动/回滚、preview tier null/5、card-file 身份；数字档 2/3/4/5 移动；604 真实 gallery-dl Y 模板；selected-y-tags-chain；Y 改名 roundtrip；works/versions；动图排除与同尺寸小版 `expected` 校验；`720-obtained` 后两例绿色完整性/小版用例。

## 6. 逐义务/seq 覆盖与负例

| 原始/后发义务 | 证据 | 当前状态 | 条件/负例 |
|---|---|---|---|
| seq 714/737/1070；单图停止（等待/在途/重试） | `1031-single-task-stop.test.js`、`1031-stop-button-ui.test.mjs`、`714`、`1070`、`737` | 红（接口/UI 未实现） | 在途立即终止；等待不启动；失败不再重试；其他任务继续；原图保留；临时文件清理；历史项无按钮；不恢复整队暂停/取消 |
| seq 720/G-CAND-83；取消固定尺寸门槛 | `720-obtained-size-admission.test.js`、`720-reject-release-retry.test.js` | 红（硬门槛仍在） | 1699×770、160×90 合法静态图完成；非图/截断仍拒绝并重试；动图排除；同尺寸小版 `expected` 保留；32MiB 选图逻辑不在本测试内改写 |
| 708/907/1066；old 直接重下、2/3/4/5 移动、强制重下 | `708-booru-old.test.mjs`、`708-local-placement-move.test.mjs`、`708-local-placement-rollback.test.mjs`、`708-preview-overwrite.test.mjs`、`907-*` | 数字档/移动/回滚绿；old 直接重下红 | tier null 原位覆盖不移动；2/3/4/5 移至数字目录只留一份；mpkg/rot/DB 一致；失败回滚；907 人工 force 保留 |
| seq 1030/566/593；类 Yande 统一命名 | `1030-visit-filename.test.mjs`、`1030-booru-filename.test.mjs`、`1030-tags-chain-e2e.test.js`、`1030-site-naming.test.js`、`1030-yandere-tags-naming.test.js`、`562-gallery-names.test.mjs`、`naming.test.js`、`25-profile-index.test.mjs` | 大规模红（旧命名未改） | Y/D/G/R34/S 前缀；Ordinal 含画师；隐藏 general；未知分类全保留；galleryName 不绕过；240B 整标签；旧名可解析；标签内空格下划线 |
| seq 593/565/566；历史图片/mpkg/路径迁移 | `593-booru-history.test.mjs`（10 例） | 红 | 目录名不变也迁移；yande/danbooru/gelbooru/rule34/sakugabooru 历史 gallery；同号异内容；`.rot`/`.mpkg`；DB 路径；重扫不重复/不误归属；失败整批回滚；启动真实入口；幂等 |
| seq 601/602/1066；旧版本事实与手动重下 | `1066-response-bound-version-race`、`726-*`、`736-*`、`works*` | 绿（相邻/旧版本回归） | 旧响应→本地完成；新响应→新版本任务；版本行可并存；不把旧响应误记新内容；无主动旧作品回访要求 |
| seq 604/1030；真实适配器标签事实 | `1030-visit-filename.test.mjs`、`604-gallery-y-types` | 部分绿/部分红 | 完整抓取并保存 general；显示时隐藏；D/G/R34/S 真实适配器 |
| 708/907；覆盖路径只认服务端 | `708-force-overwrite-root.test.mjs:17`、`907-*` | 强制覆盖绿；新下载命名红 | 忽略请求体 `relPath`；不建第二份；新下载根目录/无数字子目录；新名 Ordinal |

## 7. 五项最高要求独立核查

1. **功能完整**：本轮每个目标文件均有实际命令/退出码/用例计数和日志；红态按 seq/条件/负例逐类登记，未用绿例代替红态，也未把历史 PASS 当本轮通过。未覆盖的真实外站、浏览器、构建、生产实机明确列入缺测。
2. **模块化**：本单只改测试/夹具。测试使用的是公开导出：`download/routes.js`（createDownloadRoutes）、`download/transfer.js`（createHttpTransfer）、`download/size-admission.js`（assertOriginalAdmission/assertOriginalFileAdmission）、`download/naming.js`、`library/naming.js`、`library/renamer.js`、`wiring/artist-rename.js`、`download/local-placement.js`、`waterfall/card-file.js` 及真实适配器；未新增 `extends`、全局可变状态、`@state-holder` 或产品公开面。测试内模块级数组/常量只读。26 个改动文件均 <20 KB。
3. **禁止补丁套补丁**：两套补丁合并为一份统一补丁；4 处已存在并行改动的文件没有被旧补丁反向覆盖；没有产品覆写/旁路/兼容层/迁移修缮。统一补丁是唯一测试基准实现，没有同时保留两份冲突版本。
4. **禁止给不存在的东西加判定/校验**：没有新增批量迁移 API、旧作品更新器、停止接口的伪实现或不可达分支；启动迁移测试只调用现有 `createStartupArtistRename`；旧版本测试只使用现有 1066/726/736 入口。红态是行为未实现，不是“测试要求新接口”的伪缺陷。
5. **必须留下良好的修改空间**：改动只在测试/夹具，产品零改动；后续阶段可按功能域单独修正 stop、size、naming、migration，不会牵动无关模块。4 个冲突文件保留当前基线，避免把并行成果再包一层差异。启用时先 `git apply --check` 再按文件复跑，失败可局部回退测试补丁。

**五项同时成立的前提**：本单是测试基准归档，`功能完整` 指测试义务与红绿证据完整，不等于产品功能已完整；产品整改与验收仍须第三阶段授权后进行。

## 8. 依赖、缺测、边界

### 8.1 产品依赖/真实缺口（供后续获准整改定位，不在本单修改）

| 位置 | 事实 |
|---|---|
| `src/server/download/routes.js:8-24` | 只有 request/panel/history，无 `POST /api/download/stop` |
| `src/server/download/runner.js:2` | 执行循环注释即“无暂停/取消入口”；无任务级 AbortSignal |
| `src/web/waterfall/DownloadPanel.vue:4` | 注释即“无暂停/取消/立即重试按钮”；在办项无停止按钮 |
| `src/server/download/transfer.js:136` | 只有内部 `handle.cancel?.()`，不是任务级停止契约 |
| `src/server/download/size-admission.js:14` | `width < 1700 || height < 770` 固定硬门槛 |
| `src/server/download/naming.js:10` | `galleryName` 直接返回旧名，绕过正式命名 |
| `src/server/download/naming.js:14-17` | Y 画师固定首位且不排序；D 仍 `D_` 前缀；一手站仍 `SOURCE_` 前缀 |
| `src/server/library/naming.js:32-47` | `buildYandereFileName` 按传入顺序拼接，不排序/不按分类过滤 |
| `src/server/library/renamer.js:48` | 目录名等于目标名时直接返回，不迁移文件 |
| `src/server/wiring/artist-rename.js:221` | 启动自动改名在 `folder === chosen.name` 时返回 `unchanged` |
| `src/server/download/local-placement.js`、`waterfall/card-file.js` | 既有数字档移动/身份判定接线可复用；本单相关用例绿 |
| `src/server/platform/refresh.js:98-105` | 只差分新作品，无旧作品主动回访；符合“放弃专门旧作品更新追踪” |

### 8.2 缺测/未执行

- 未运行构建、E2E、真实浏览器、真实外站、生产实机、生产库只读取证；本单是测试基准，不能替代第三阶段门禁。
- 未运行全仓 `node --test`、全量门禁或 L0-L3 命令分层；本单按派单只跑第三阶段目标/相邻/旧版本定向文件，避免与第二阶段最终门禁和 L0-L3 调研并发争用。
- 副本没有生成/写入 `dist`，也没有共享 dist 并发写入；Vue SFC 用例使用现有测试加载器，不依赖生产构建。构建、首屏和实机留给第三阶段验收单。
- 产品没有“独立批量历史迁移”入口；593 使用直接 `renameArtistFolder` 与启动 `createStartupArtistRename` 两个真实入口。未来若新增独立入口，启用时必须补测。
- 593 启动用例需要产品把元数据/分类标签接入迁移链；当前测试只观察文件与 DB 结果，不规定内部接口；实现时若需新增组合根依赖，应在产品侧完成，不要把测试改成绕开真实入口。
- 4 个冲突文件依赖当前基线内容；阶段分支若与 `kept-baseline-hashes.tsv` 不一致，必须重跑/重核，不可只依赖本报告。
- 外部真实站点的限流/429/大图流式/旧版本竞态只有本地夹具证据，未做外站联调；这是第三阶段后续验收范围。
- `old` 直接重下红态的实际根因（card 解析、路径选择或目标命名）未在本单做产品归因；本单只固定用户可观察行为与位置，交后续获准整改定位。

## 9. 阶段启用检查（到第三阶段才执行）

1. 在目标分支先跑 `git apply --check phase3-supplemental-baseline-tests.patch`；若冲突，只按实际基线调整测试，不得覆盖产品/并行成果。
2. 核对 4 个保留文件哈希与 `kept-baseline-hashes.tsv`；不一致则重跑 `907-*`、`1066-response-bound-version-race`、`708-preview-overwrite`。
3. 逐文件执行：

```powershell
node --test --test-concurrency=1 <target-test-file>
```

4. 先核对本报告红态清单；产品未整改前，stop/size/naming/migration/old-direct 应保持红，不得为“全绿”改断言。整改后红态减少才算进展；新增红态按实际失败分诊。
5. 同时复跑相邻 5 文件与旧版本 5 文件，确认 11/11、12/12 未被阶段分支破坏。
6. `git diff --check`、20KB 扫描、补丁仅 `tests/`、`git apply --check --reverse` 通过后，才进入第三阶段定向绿态/全量门禁；构建、浏览器、实机和生产库取证按第三阶段验收单另行执行。

## 10. 与原补丁的差异

| 项 | 原状态 | 本单处理 |
|---|---|---|
| 两套补丁 | 下载 17 文件 + 命名 13 文件，分开归档 | 合并为 26 文件统一补丁；4 个冲突文件保留当前基线，不重复计入 |
| `593-booru-history:125` | `alpha Z`（与 Ordinal 裁决冲突） | 改为 `Z alpha` |
| `708-force-overwrite-root:117` | `画师甲 tag`（画师固定首位） | 改为 `tag 画师甲` |
| 3 处 CRLF | 原补丁带入 | 全部规范为 LF；`git diff --check` 0 |
| 历史迁移入口 | 只有直接 `renameArtistFolder` 用例 | 新增启动 `createStartupArtistRename` 真实入口用例，仍用现有公开注入 |
| old 直接重下 | 旧下载报告对 old 行为理解不足 | `708-booru-old` 明确 tier null 原位覆盖 vs 2/3/4/5 移动，红绿分开 |
| 旧版本追踪 | 无主动更新器 | 明确不新增；用 1066/726/736 + works 回归证据证明旧响应/版本行边界 |
| 4 个冲突文件 | 旧补丁整包会把旧 hunk 套回当前基线 | 保留当前基线；4 文件全绿，哈希另存 |

26 个改动文件全部为 `A`（新增）或 `M`（修改），无删除文件；旧测试只替换与新裁决冲突的名称/前缀/排序预期，未删除负例或用例。`changed-files.txt` 可核。

## 11. 证据清单

目录：`artifacts/B03/circle-y123-20261218/phase3-supplemental-baseline/`

- `baseline.json`：基线、源/测试树哈希、原/统一补丁哈希、计数。
- `environment.txt`：Node、平台、数据目录、端口、代理清理、执行方式。
- `test-tree-hash.txt`、`test-file-hashes.tsv`：树/逐文件 SHA256 与字节数。
- `original-patch-checks.txt`、`unified-patch-checks.txt`、`reverse-check.txt`、`shared-apply-check.txt`、`diff-check.txt`、`patch-stat.txt`、`changed-files.txt`。
- `per-file-summary.tsv`、`adjacent-summary.tsv`、`old-version-summary.tsv`。
- `per-file/*.log`：逐文件原始输出（29 目标 + 5 相邻 + 5 旧版本）。
- `red-reasons.txt`：逐文件红因/actual/expected。
- `20kb-scan.txt`、`kept-baseline-hashes.tsv`。
- `target-files.txt`、`adjacent-files.txt`、`old-version-files.txt`。

**本单结束状态：第三阶段补充测试基准已合并、补证并实跑归档；未应用共享树，未改产品，未提交/推送，待第三阶段启用时按 §9 复核。**
