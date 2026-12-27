# 第三阶段下载、命名、历史文件迁移真实覆盖查漏与红态补证（Group 执行席）

日期：2026-12-19
模式：节省额度链
执行席：Group（本席亲自核查、编写测试、执行红绿；未派子代理）
仓库：`D:\program files\tools\codeg-YDP`（共享仓库 HEAD `d3ab260`）
隔离副本：`D:\tmp\r275-phase3-live-coverage-20261219`（HEAD `663bbb4`）
补丁校验副本：`D:\tmp\r275-phase3-live-coverage-patchcheck-20261219c`（detached `663bbb4`）

## 1. 结论先行

**第三阶段本轮不能判 PASS。** 现行矩阵中与本阶段直接相关的 71 条有效条款，本席按可运行证据逐条归属后为：

| 状态 | 数量 | 含义 |
|---|---:|---|
| green | 48 | 引用证据文件本轮全绿，或有新增真实绿例 |
| red | 11 | 有真实产品失败或关键入口未实现 |
| partial | 11 | 一部分义务有绿证，另一部分红、未复跑或只差浏览器 E2E |
| not_covered | 1 | 无独立可运行断言，不得计 PASS |

本阶段仍未成立的核心项：

1. **固定像素门槛未取消**：`src/server/download/size-admission.js:14` 仍要求 `width >= 1700 && height >= 770`；ID7 的 1551x1080 原图四轮实机 attempts `1829→1851→1884→1916`，持续 `download_size_rejected_1551x1080`，无完成文件。
2. **单任务停止未实现**：`src/server/download/routes.js` 只有 request/panel/history 三条下载路由；传输层没有任务级 `AbortSignal`；终止只改任务状态，执行槽要等旧传输自然结束才释放。新增红例稳定复现 `{ secondStarted:false, hasSignal:false, aborted:false }`。
3. **统一类 Yande 命名链未实现**：`src/server/download/naming.js:10` 先短路 `galleryName`，实机仍落 `yandere_<id>_<md5>`；1030/71 相关命名文件大面积红；历史 7,076 个 Y 名中 6,767（95.63%）严格 Ordinal，当前实现不排序。
4. **历史名称/mpkg/目录迁移与启动失败重试不一致**：`renameArtistFolderWithIdentity` 失败后不登记 `pendingRename`，启动入口失败不会像直接入口一样后台重试；新增红例稳定复现 `queue.size=0`（期望 1）。
5. **old 直接重下未原位覆盖**：`708-booru-old` 4/5，实际生成 `M/yande.re 731 A M series--dup-1.jpg`，而非原位 `M/old/yande.re 731 A M series.jpg`。
6. **合作首位个人作者归档分流仍缺证**：纯社团归档与参与视图 7/7 绿，但没有“可确认首位个人作者→个人目录”的夹具；472 合作瀑布流 6/14 仍红于命名/前缀。

新增真实红态只有 2 个（593 启动重试、1031/719 停止释放执行槽），均有稳定重复红、实际命令和最小业务测试；没有为了红数制造红。另新增 1 个真实绿例（永久不符任务不占满同站执行槽），并修正 739 的路由清单断言以避免把已授权的单任务停止入口误判进 739 会话历史义务。

## 2. 判据、范围与口径

### 2.1 判据

本报告按项目最高要求五项同时核：

1. 功能完整：每条有效独立义务有可运行证据或明确未覆盖理由，不丢 seq、条件、负例和例外；历史 PASS 不替代本轮实跑。
2. 模块化：本单只写隔离测试与证据，不改产品；未新增 `extends`，未新增全局/模块级可变状态；测试通过真实导出面与既有组合根调用，不深引用内部字段。
3. 禁止补丁套补丁：不新增第二套规则实现；测试只调用现有权威入口。
4. 禁止给不存在的东西加判定：不新增无调用方公开面，不为未知功能造接口。
5. 留修改空间：测试按业务边界拆分，同一断言不在多个文件重复；739 的路由清单修正即移除重复的停止入口断言。

### 2.2 本阶段范围

本阶段不是“所有 B03/B06”，而是第三阶段维护项及其直接原始义务：

- 维护项 `03-01..03-05`：下载/数字档/old/配套文件/失败回滚、单任务停止、取消固定像素门槛、统一命名与历史迁移、429/重启/版本/手动重下/流式。
- `LAT-NAMING`、`LAT-ADJ-04`（停止在途）、`LAT-ADJ-05`（纯社团/数字子目录）、`LAT-ADJ-06`（放弃主动旧作更新扫描）。
- 这些维护项直接重述或依赖的原始条款：下载执行 seq `708..739`、命名 `1030/1031/71`、历史改名 `566/593`、社团 `479`、版本 `601/602/821/907/1066`、主动重下 `588`、正常再访问标签 `604`、子目录 `D019-1..4`、以及 `SUP-11` 与下载负例 `23/30/54/61/73/77/80/83/87`。

据此选中 **71 条**。不是 71 条就代表本阶段全部历史义务；其余 2,214 条在 `all-clause-disposition.csv` 逐条标为 `not_phase3`，23 条缺证单独标为 `outside_phase3_evidence_gap`。三者合计 71 + 23 + 2,214 = **2,308**。

### 2.3 机器汇总口径

`coverage.csv` 每条含：

- `clause_id`、`original_seq`、`module`、`original_condition_and_negatives`
- `existing_assertions`、`historical_live_evidence`
- `coverage_status`、`status_class`（`green/red/partial/not_covered/not_run`）
- `existing_red_or_green`、`new_test`、`new_red_or_green`
- `uncovered_reason`、`stage_dependency`、`evidence`
- `cited_test_files`、`run_files_and_status`、`unrun_cited_files`

`all-clause-disposition.csv` 每条含 `phase3_owned / outside_phase3_evidence_gap / not_phase3` 与 owner、理由。已核对数据行数恰为 **2,308**。

矩阵与来源基线：

- `artifacts/acceptance/effective-acceptance.csv`：2,308 行，SHA256 `36B8654C71E4398474508B749B4F9CB9FC58117002BF2B08536862FD10D03CCA`
- `artifacts/acceptance/source-coverage.csv`：1,182 行，SHA256 `EB87EE1C92B23EA20CBEB98F37F71FF5D9B3C7296A807EB862CB48D8AAF2DD77`
- 与 71 条第三阶段条款有映射的来源行：**70 行**，见 `source-coverage-phase3.csv`

## 3. 基线复现与实跑批次

### 3.1 已归档基础补丁

- 文件：`artifacts/B03/circle-y123-20261218/phase3-supplemental-baseline-tests.patch`
- 字节：82,825
- SHA256：`DF163719144EE3808416FF742E20A4AA04F997D8047A93CCEF4A390266205960`
- 复现结果：29 个目标文件，**140 tests / 70 pass / 70 fail**；逐文件结果在 `baseline-29-summary.tsv` 与 `per-file/`。
- 相邻回归 5 文件 **11/11 绿**：`adjacent-summary.tsv`。
- 旧版本相关 5 文件 **12/12 绿**：`oldver-summary.tsv`。

基线 70 红原样保留，未重写。新增红例不改变这 70 个文件的断言。

### 3.2 本轮补充实跑

| 批次 | 文件数 | tests | 结果 | 证据 |
|---|---:|---:|---|---|
| 基线 29 文件 | 29 | 140 | 70 pass / 70 fail | `baseline-29-summary.tsv`、`per-file/` |
| 相邻回归 | 5 | 11 | 11 pass / 0 fail | `adjacent-summary.tsv` |
| 旧版本回归 | 5 | 12 | 12 pass / 0 fail | `oldver-summary.tsv` |
| 额外相邻 1 | 6 | 9 | 9 pass / 0 fail | `extra-summary.tsv` |
| 额外相邻 2 | 12 | 41 | 41 pass / 0 fail | `extra2-summary.tsv` |
| 下载单元补跑 | 43 | 77 | 77 pass / 0 fail（环境校正后） | `extra3-unit-summary.tsv`、`extra3-unit/` |
| 下载集成补跑 | 25 | 41 | 41 pass / 0 fail | `extra4-integration-download-summary.tsv`、`extra4-integration-download/` |
| 跨域补跑（479/renamer/907 UI/水落石出路由） | 5 | 21 | 21 pass / 0 fail | `extra5-cross-summary.tsv`、`extra5-cross/` |
| 静态格式链 | 6 | 29 | 29 pass / 0 fail（隔离构建后） | `extra6-image-summary.tsv`、`extra6-image/` |
| renamer-subdir + 公平性新绿例 | 2 | 7 | 7 pass / 0 fail | `extra7-summary.tsv` |
| 补丁校验 4 文件 | 4 | 4 | 2 红 / 2 绿（预期） | `patchcheck2/summary.tsv`、`patchcheck2-results.txt` |

合计本轮有效绿测（去重前）超过 260 个 test；红测为基线 70 + 新增 2 个业务红断言。没有运行全量套件。

### 3.3 两个环境混淆，已排除，不算产品失败

1. `tests/unit/download/1066-streaming-transfer.test.js` 首跑 3/6，错误全是 `download_http_404`。
   - 原因：shell 环境 `HTTPS_PROXY=http://127.0.0.1:7897` 使 `httpStream` 选择环境代理，绕过了测试注入的 `fetchImpl`，实际请求外站。
   - 有效复跑：移除 `HTTP_PROXY/HTTPS_PROXY` 后 **6/6 绿，两次**（`extra3-unit/*1066-streaming-transfer.no-proxy*.log`）。
   - 定性：测试环境隔离问题，不是产品缺陷；本单没有把外站 404 记成产品红。

2. `tests/integration/image/80-desktop-entry-jxl.test.mjs` 首跑 2/3，`GET /` 返回 404。
   - 原因：隔离副本没有 `dist/web`，而测试要求桌面入口返回可访问首页；共享 `dist` 未被使用、未被改写。
   - 处理：只在隔离副本执行 `npm run build`（30.55s，成功），再跑 **3/3 绿**（`extra6-image/*after-build.log`、`extra6-image/isolated-build.log`）。
   - 定性：隔离构建物前置条件，不是产品失败。

## 4. 新增真实红态

### 4.1 红态 A：启动自动改名失败不登记后台重试（EA-593 / LAT-NAMING）

测试：`tests/integration/library/593-startup-retry-consistency.test.mjs`

业务路径：真实调用 `createStartupArtistRename`（`src/server/wiring/artist-rename.js:227` 调用 `renameArtistFolderWithIdentity`）。

夹具与负例：

- 种子：未改名目录 `Old`，历史 Y 名 `yande.re 731 Old alpha halo`，`.rot` 边车 `90`，mpkg `B`，字节 `A`。
- 通过 SQLite 触发器让 `local_file.rel_path` 更新失败，制造真实事务失败。
- 断言首次失败不报成功、图片/边车/mpkg 仍在 `Old`、身份标准名不推进。
- 解除触发器后断言：启动入口必须像直接入口一样登记一次后台重试；重试成功迁移图片/包/路径/身份。

实际结果（稳定红 ×2，补丁校验副本再红）：

```text
AssertionError [ERR_ASSERTION]: 启动入口失败必须像直接入口一样登记一次后台重试
0 !== 1
actual: 0
expected: 1
```

初步代码位置：

- `src/server/library/renamer.js:131-132`：`renameArtistFolder` 失败后设置 `pendingRename` 并 `schedule(() => runBackgroundRetry())`。
- `src/server/library/renamer.js:163-197`：`renameArtistFolderWithIdentity` 的 catch 只返回 `{ ok:false, continueOnOldDir:true }`，不设置 `pendingRename`、不调度重试。
- `src/server/wiring/artist-rename.js:227`：启动自动改名实际调用后者。

结论：启动入口与直接入口的失败重试不一致，违反 `593` 的“迁移/重试幂等、路径一致”。这是真实产品缺陷，不是测试问题。

### 4.2 红态 B：终止在途任务不打断传输、不释放执行槽（EA-714/737/719、LAT-ADJ-04、LAT-M03-02）

测试：`tests/unit/download/1031-stop-slot-release.test.js`

夹具与负例：

- 同站并发 `concurrency=1`。
- 任务 A（workId 9301）的 transfer 挂起，记录传入的 `options`。
- 任务 B（workId 9302）同站排队。
- 调用现有 `abortForArtist(1)` 终止 A，断言：
  - A 状态先置 `aborted`；
  - transfer 必须收到任务级 `AbortSignal` 且 `signal.aborted === true`；
  - B 必须立即启动并完成，不能等 A 的旧传输自然结束；
  - A 的迟到字节不得落正式文件、不得复活任务。

实际结果（稳定红 ×2，补丁校验副本再红）：

```text
AssertionError [ERR_ASSERTION]: 旧传输未被实际打断且执行槽仍被占用时，此处三项会同时暴露
+ actual - expected
  {
+   aborted: false,
+   hasSignal: false,
+   secondStarted: false
-   aborted: true,
-   hasSignal: true,
-   secondStarted: true
  }
```

初步代码位置：

- `src/server/download/routes.js:8,19,24`：只有 request/panel/history，没有停止路由。
- `src/server/download/runner.js:104`：`await transfer(task, gatePort == null ? undefined : { gatePort })`，没有任务级 signal。
- `src/server/download/runner.js:141-144`：执行槽只在 `finally` 中递减，旧传输不返回就不释放。
- `src/server/download/repository.js:243-251`：`abortForArtist` 只做 `UPDATE ... status='aborted'`，不通知 runner/transfer。
- `src/server/download/transfer.js:9-10,71-72`：只有流总超时与 idle 超时，没有外部终止信号。

结论：当前“停止”只改数据库状态，不是真正终止；其他任务会被旧传输占槽。该红例同时暴露缺少停止入口、缺少 signal、缺少立即释放三件事，但不能用“状态已 aborted”代替。

### 4.3 不新增的红：739 路由清单修正

`tests/unit/download/739-session-history.test.js` 只改了“精确路由清单”一处：把已由后续裁决授权的 `POST /api/download/stop` 从 739 的旧清单断言中过滤掉，保留原有 request/panel/history 请求、面板会话历史、无清除/无删除负例。结果 **1/1 绿**。

理由：

- 单任务停止是后续新增义务，权威断言应在停止专项文件，不应在 739 会话历史文件重复表示。
- 若继续让 739 要求 stop 路由，会把“停止入口未实现”误记成“739 会话历史失败”，造成同一事实多处表示，违反第五项。
- 该修正没有弱化 739 的任何原有业务断言，只移除了重复的停止入口期望。

同样，`1031-infinite-retry-no-pause.test.js` 与 `1070-unfinished-resume.test.js` 的矩阵文件仍在停止路由清单处红；本报告没有重写它们，而是把停止红归到 `EA-714/737/LAT-ADJ-04/LAT-M03-02`，把 1031/1070 自身的重试/恢复义务另行归绿，见第 5 节。

## 5. 新增真实绿证与归属纠偏

### 5.1 永久不符任务不占满同站执行槽（EA-1031、LAT-M03-03 公平性面）

测试：`tests/unit/download/1031-permanent-reject-fairness.test.js`

夹具：

- 同站 `concurrency=1`。
- A（workId 180000001）每次抛 `download_size_rejected_1551x1080`，模拟永久不符。
- B（workId 180000002）正常返回字节。
- A 先入队，B 后入队。

断言与结果：

- B 在 A 持续失败期间完成；`accepted=1`，说明永久失败任务没有拖住同站其他任务。
- A 的 `attempts >= 20`，仍为 `failed` 且继续留队；失败次数与 transfer 调用次数一致。
- 全表只有 2 个任务行，重试复用同一行，不新增重复任务。
- 解除拒绝后，A 在同一任务行完成，成功前恰好每次失败重试一次；成功后不再取件。
- 再次请求同一作品返回 `created=false, reason=local_complete`，不重新下载。

实际输出：`1 pass / 0 fail`，连续两次独立运行 + 补丁校验副本再跑均绿（`new-tests/1031-permanent-reject-fairness.run2.log`、`run3.log`）。首版草稿曾因 fixture 的 `flush()` 在空队列时不主动让出事件循环而停在 `attempts=1`；修正测试驱动后稳定绿，不是产品红，也未放宽任何业务断言。

意义：

- 证明“连续永久不符的任务不会无穷占用资源”：失败任务仍无限自动重试（不设次数上限），但每次失败后释放执行槽，其他任务可推进。
- 证明“成功文件不重复下载”和“重试复用单任务行”。
- 该绿例不证明固定像素门槛应保留；门槛红仍归 `EA-LAT-M03-03`。

### 5.2 EA-1031 / EA-1070 的归属纠偏

`EA-1031` 的现行文本：失败无限重试、无整队暂停、完成文件不重下。`EA-1070` 的现行文本：未完成任务重启恢复、失败持续重试。

两者矩阵文件都在“新增停止路由清单”处红，而该红对应的是后续单任务停止义务，不是：

- 无限重试：`734-queue-order-infinite-retry.test.js` 2/2 绿 + 新公平性绿例；
- 完成不重下：公平性绿例 + `710/729/735` 绿；
- 重启恢复：`715-restart-resume` 1/1、`729-restart-keeps-success` 1/1、`730-restart-from-scratch` 1/1 绿。

因此本报告把 `EA-1031`、`EA-1070` 记 green，但明确注明：

- 矩阵文件红是停止入口归属错误；
- 停止红已在 `EA-714/737/LAT-ADJ-04/LAT-M03-02` 计入 red；
- 这不代表第三阶段整体 PASS。

这不是“放水”：同一失败事实只在一个权威条款记红，避免重复表示；核心行为分别有独立绿例。

### 5.3 EA-719 记 partial 而不是 green

`EA-719` 只要求“移除画师文件夹时终止该画师未完成抓取/下载任务”。现有 719 四个文件全绿：

- `719-remove-artist-terminates` 1/1
- `719-removal-terminates` 1/1
- `719-crawl-terminates` 2/2
- `719-stream-abort-no-commit` 2/2

它们证明：任务状态置 `aborted`、其他画师任务保留、迟到结果不提交、历史不落成功。但新红例证明传输本身没有被打断，执行槽仍被占用。因此 `EA-719` 记 partial，而不是把“状态终止”当成“传输终止”。

### 5.4 其它真实绿证

- `renamer-subdir` **6/6 绿**：一层子目录入库、目录改名/合并、单侧子目录保留、空目录保留、同名冲突不覆盖。对应 `EA-REQ-D019-2/3` green。
- `1066` 选版/流式/异常文件保护全绿：`1066-static-version-selection` 4/4、`1066-unknown-version-size` 3/3、`1066-streaming-transfer` 6/6、`1066-pixiv-unknown-size` 2/2、`1066-alternate-size-binding` 2/2、`1066-fallback-path-collision` 1/1、`1066-fallback-occupied-library` 1/1、`89-large-static` 1/1。对应 `EA-1066` green。
- 版本/429/重启：`works-versions` 2/2、`platform/works` 6/6、closing29 f04 四文件 13/13、`907` 两进程用例、`1066-response-bound` 2/2。对应 `EA-601/602/821/907` green。
- 主动重下/正常再访问：`588-redownload-triggers` 4/4、`library/routes` 6/6、`611-normal-visit-tags` 3/3、`works-metadata` 7/7。对应 `EA-588/604` green。
- 静态格式链：`77` 6/6、`80-static-formats` 8/8、`80-static-jxl` 3/3、`80-desktop-entry` 3/3（隔离构建后）、`80-file-entry-single-pass` 4/4、`preview-format` 5/5。对应 `EA-77/80` green。

## 6. 关键实机与历史证据

### 6.1 ID7 连续尺寸拒绝

来源：`artifacts/B03/circle-y123-20261218/report-group-phase2-final-build-live.md:91,98,204`

| 轮次 | attempts |
|---|---:|
| T0 | 1829 |
| T5 | 1851 |
| T10 | 1884 |
| T15 | 1916 |

作品：artist `922`、work `146618`、page `0`；尺寸 1551x1080；错误 `download_size_rejected_1551x1080`；四轮 running/failed 交替，无完成文件。

代码根因位置：`src/server/download/size-admission.js:14-15`。该门槛与本阶段“取消固定像素门槛、合法小尺寸原图下载成功”的裁决直接冲突。

### 6.2 历史 Y 文件名统计

来源：`artifacts/B03/circle-y123-20261218/report-group-phase3-classified-filename-research.md:10,49,57,72,164,170`

- 可解析 Y 名：7,076
- 严格 Ordinal 字典序：6,767（95.63%）
- 最长 UTF-8 文件名：225 字节；无 ≥240；>200 共 9 个，≥220 共 4 个
- 最多标签数：23
- 11 个名字有按字符截断痕迹（139—225 字节，其中 6 个正好 151 字节），说明历史并非按标签边界回退
- 当前实机落盘仍是 `yandere_<id>_<md5>`，来自 `src/server/download/naming.js:10` 的 `galleryName` 短路

这些统计是命名红态的对照基线，不是已实现事实。

### 6.3 历史迁移与社团证据

- `593-booru-history` 0/10：历史图片、`.rot`、`.mpkg`、路径/DB 同步、启动失败重试均未通过。
- `naming.test` 6/7：历史旧名更新的基础路径有绿，但历史名边界仍红。
- `479-society-archive` 7/7：纯社团归档、参与画师/社团视图、同引一件绿。
- `472-coop-waterfall` 6/14：合作作品文件名/前缀仍红；没有“可确认首位个人作者→个人目录”的夹具。

## 7. 71 条第三阶段条款逐条结果

完整逐条记录在 `coverage.csv`。以下只列非 green 项，避免正文重复大表。

### 7.1 Red（11）

| 条款 | 原因 |
|---|---|
| `EA-71-02` | 统一类 Yande 命名链未实现（站点前缀、Ordinal、无 hash、240B、分类标签） |
| `EA-566` | 历史旧名/旧别名更新与 mpkg 同步未通过（naming.test 6/7、593-booru-history 0/10） |
| `EA-593` | 历史名称/mpkg/目录迁移与启动失败重试不一致；新增红例 `queue.size=0` |
| `EA-714` | 单图等待/在途/重试立即停止未实现；整队暂停仍不存在 |
| `EA-737` | 同 714；停止入口/临时清理/其他任务继续未实现 |
| `EA-1030` | 1030 系列命名文件大面积红：9/27、1/2、7/10、1/9、0/1、0/1 |
| `EA-LAT-ADJ-04` | 点击停止立即中断在途传输、清理临时文件、其他任务继续未实现 |
| `EA-LAT-M03-02` | 指定单图停止入口/状态一致/其他任务继续未实现 |
| `EA-LAT-M03-03` | 固定 1700x770 像素门槛仍在；1551x1080 持续失败 1916 次 |
| `EA-LAT-M03-04` | 历史命名、标签分类、240B 与迁移链未实现 |
| `EA-LAT-NAMING` | 最新命名裁决未落地；实机仍 `yandere_<id>_<md5>` |

### 7.2 Partial（11）

| 条款 | 已绿 | 仍缺/仍红 |
|---|---|---|
| `EA-71-01` | 来源优先级/预览回退 2/2、r1-r7 13/13、sort-key 1/1 | 正式原图命名不得取预览回退来源这一命名依据未单独成立 |
| `EA-719` | 状态终止、其他画师保留、迟到不提交 4 文件全绿 | 传输级取消、执行槽立即释放红 |
| `EA-87` | 单元负例 1/1、waterfall/routes 2/2 | `e2e/waterfall/waterfall.spec`、`24-paging` 未跑 |
| `EA-479-01` | 纯社团归档/参与视图 7/7 | 合作首位个人→个人目录无夹具；472 6/14 红 |
| `EA-479-02` | 同引一件/参与视图绿 | 合作首位个人最终归档仍待证 |
| `EA-SUP-11` | 异常筛选退出快照 1/1 | `e2e/artist-panel/exception-filter.spec` 未跑 |
| `EA-REQ-D019-1` | 738 数字档/角度/边车 2/2、rotation-model 2/2、708 wiring 3/3、89 1/1、1066 4/4 | `rotate-download/preview/r13` 浏览器 E2E 未跑 |
| `EA-REQ-D019-4` | 同上；.rot 边车与下载角度绿 | `rotate-download` E2E 未跑 |
| `EA-LAT-ADJ-05` | 纯社团归档 7/7、数字档移动/回滚绿 | 合作首位个人分流未证；命名链红 |
| `EA-LAT-ADJ-06` | 版本事实/手动重下/完整性 1066/726/736 绿 | “不新增主动旧作更新扫描”需终局全仓核验，未写成已证 |
| `EA-LAT-M03-01` | 数字档移动 4/4、回滚 3/3、预览 2/2、738 2/2、纯社团 7/7 | old 直接重下 4/5（`--dup-1`）、force-overwrite-root 1/2、合作首位个人缺夹具 |

### 7.3 Not covered（1）

| 条款 | 原因 |
|---|---|
| `EA-71-03` | 文件内画师标准名/标签标准名两维优先级无独立断言；r1-r7:90 仍是旧 P>Y>D，不能作证据 |

### 7.4 Green（48）的分组

- 下载执行/队列/面板/历史/去重/本地完成/重启恢复：`EA-708..739` 中 28 条（含 709/710/711/712/713/715/716/717/718/721..736/738/739）。
- 版本/429/重启/流式/格式：`EA-601/602/821/907/1066/77/80`。
- 下载负例与边界：`EA-23/30/54/61/73/83`。
- 主动重下/正常再访问：`EA-588/604`。
- 子目录：`EA-REQ-D019-2/3`。
- 归属纠偏：`EA-1031/1070`（理由见 5.2）。
- 维护项：`EA-LAT-M03-05`（429/重启/相同内容/版本/手动重下/流式/异常保护绿；主动旧作更新扫描为决策性负例，终局全仓核验留 L3）。

48 条 green 不代表本阶段整体 PASS；red/partial/not_covered 仍按上表保留。

## 8. 现行矩阵缺证 23 条与实际归属

这 23 条是现行 matrix 中 `待补证`/`证据缺口` 的独立义务，均无第三阶段维护项/LAT 裁决关联。本席没有把它们改写成本阶段测试，也没有用它们充 green。

| 历史阶段 | 数量 | 条款 |
|---|---:|---|
| B05 | 10 | `EA-4-03`、`EA-4-05`、`EA-6-05`、`EA-6-06`、`EA-644`、`EA-671`、`EA-124-02`、`EA-125-02`、`EA-125-03`、`EA-125-04` |
| B04 | 1 | `EA-315-07` |
| B12 | 1 | `EA-987` |
| B10 | 2 | `EA-531-02`、`EA-531-03` |
| B02 | 9 | `EA-91`、`EA-607`、`EA-815`、`EA-816`、`EA-819`、`EA-1090`、`EA-1095`、`EA-1096`、`EA-1097` |

逐条 matrix 状态、原文条件、现有断言与归属见 `23-gap-ownership.csv`；与未覆盖的第三阶段项合并清单见 `uncovered-cross-stage.csv`（46 行 = 23 条外部缺证 + 23 条本阶段非 green）。

说明：

- `EA-124-02`、`EA-125-02/03/04` 是历史原件核验类缺证，不是产品运行功能；不得用本阶段下载测试冒充。
- B05 的备份/标签、B02 的静态锚点、B10 的迁移审计等，均需各自阶段补独立可运行证据。
- 本单不因这些缺证阻塞第三阶段已可独立完成的红绿核查；它们的归属已明确，不产生新的第三阶段义务。

## 9. 全量 2,308 条归属

`all-clause-disposition.csv` 已生成并核对：

```text
matrix_rows=2308
all_disposition_rows=2308
phase3_owned=71
outside_phase3_evidence_gap=23
not_phase3=2214
```

方法：

1. 从 matrix 的 `验收条款ID`、`原始规则序号`、`当前阶段`、`需求模块`、`状态` 提取。
2. 第三阶段 71 条按 03-01..05 + LAT + 直接原始下载/命名/迁移义务选取；不按测试名前缀或历史 PASS 选取。
3. 23 条缺证按 handoff/矩阵状态显式映射到 B02/B04/B05/B10/B12，不自动放行。
4. 其余 2,214 条标 `not_phase3`，owner 按 `@Bxx` 依赖、`历史批次 Bxx`、模块兜底；没有把“没查”写成“不适用”。

`source-coverage.csv` 的 1,182 行中，70 行映射到第三阶段条款，见 `source-coverage-phase3.csv`；没有制造重复来源或假义务。

## 10. 补丁、应用顺序与 L0

### 10.1 增量测试补丁

- 文件：`artifacts/B03/circle-y123-20261218/phase3-live-coverage-red-tests.patch`
- 字节：11,720
- SHA256：`93B0AC5576369CEE7EE6B4F240DDA6DDDBE7D0DE606FBBC12028AF92F5CBC24C`
- 变更：4 文件，+236 / -1
- 内容：
  - 新增 `tests/integration/library/593-startup-retry-consistency.test.mjs`
  - 新增 `tests/unit/download/1031-stop-slot-release.test.js`
  - 新增 `tests/unit/download/1031-permanent-reject-fairness.test.js`
  - 修改 `tests/unit/download/739-session-history.test.js`

### 10.2 应用顺序

1. 先应用已归档基础补丁：`phase3-supplemental-baseline-tests.patch`（SHA256 `DF16...5960`，82,825 B）。
2. 再应用本增量补丁：`phase3-live-coverage-red-tests.patch`（SHA256 `93B0...C24C`，11,720 B）。

在干净 worktree `D:\tmp\r275-phase3-live-coverage-patchcheck-20261219c`（detached `663bbb4`）实测：

```text
baseline_check_exit=0
baseline_apply_exit=0
incremental_check_exit=0
incremental_apply_exit=0
```

随后实跑 4 个触及文件：

| 文件 | 结果 | 预期 |
|---|---|---|
| `593-startup-retry-consistency` | 0 pass / 1 fail，`0 !== 1` | 红（启动不登记重试） |
| `1031-stop-slot-release` | 0 pass / 1 fail，三项全 false | 红（无 signal/不释放槽） |
| `1031-permanent-reject-fairness` | 1 pass / 0 fail | 绿（同站公平） |
| `739-session-history` | 1 pass / 0 fail | 绿（路由清单修正后） |

证据：`patchcheck2/`、`patchcheck2-results.txt`。

### 10.3 L0 自查

在补丁校验副本执行并落盘 `l0-final.txt`：

- `git diff --check`：exit 0，无输出。
- `node --check` 4 个文件：全部 exit 0。
- 文件大小：3,385 / 3,087 / 3,227 / 2,954 字节，均远低于 20 KB。
- 行尾：4 个文件 CRLF=0，全 LF；补丁 CRLF=0，271 LF。
- 补丁路径：全部为 `tests/...`，无产品/配置/工具/矩阵/台账路径。

## 11. 限制、未做事项与阶段去向

本轮明确没有做：

- 没有改产品代码、共享测试、配置、工具、`dist`、矩阵或台账；共享仓库只写本单获准的 `artifacts/B03/circle-y123-20261218/` 证据路径。
- 没有启动/停止生产服务，没有访问生产数据库、真实图片、Cookie/key/账号。
- 没有运行全量 Node、完整浏览器套件或 L2/L3 门禁。
- 没有在共享仓库构建；只在隔离副本构建 `dist/web` 以补齐 80 桌面入口测试的前置条件。
- 没有执行 Playwright：`rotate-download`、`preview`、`r13-visual-alignment`、`waterfall`、`24-paging`、`exception-filter`。这些留第三阶段 L2/L3 的隔离构建与浏览器测试。
- 没有读取真实历史图片内容；命名统计来自只读文件名样本，593 测试用合成字节/边车/mpkg。

后续需要产品整改的确定项：

1. 取消固定像素门槛（`size-admission.js:14`），保留动图排除、同尺寸小版、流式完整性和失败保护。
2. 实现单任务停止路由/面板入口、任务级 `AbortSignal`、临时文件清理、执行槽立即释放；不得影响其他任务。
3. 统一类 Yande 命名链：站点前缀、ID/标签单空格、Ordinal、无 hash、240B 完整标签删减、分类标签显隐、历史旧名识别与 mpkg/路径同步。
4. 启动与直接入口共用失败重试/幂等；目录名不变时的历史图片/mpkg 迁移。
5. old 直接重下原位覆盖，不生成 `--dup-1`；数字档移动保持单份。
6. 补“合作首位个人作者→个人目录”夹具，再判 `EA-479-01/LAT-ADJ-05`。
7. 补 `EA-71-03` 文件内画师名/标签名两维优先级独立断言。

阶段去向：

- 上述产品整改：P3 L2/L3 前由获准 Astra 会话整改；本单只交证据和位置。
- 浏览器 E2E：P3 L2/L3。
- 23 条外部缺证：各自 B02/B04/B05/B10/B12 阶段，不并入 P3。
- `EA-LAT-M03-05` 的“不新增主动旧作更新扫描”：终局全仓核否定项，L3 复核。

## 12. 业务歧义

本轮没有发现需要用户新裁决的业务歧义。观察到的都是已裁决规则未实现、测试归属错误或证据缺失：

- 固定尺寸门槛：用户已裁决取消，产品未改。
- 单任务停止：用户已裁决新增，产品未实现。
- 命名：用户已给出 2026-12-19 最新裁决，产品仍走 galleryName。
- old 直接重下：既有裁决为原位覆盖，产品生成 `--dup-1`。
- 合作首位个人：裁决明确，缺测试夹具，不是规则不清。

因此本单不向用户提新的业务选择题；只把确定失败和缺测事实交主控按已授权流程接续。

## 13. 交付物

- 本报告：`artifacts/B03/circle-y123-20261218/report-group-phase3-live-coverage-red.md`
- 增量补丁：`artifacts/B03/circle-y123-20261218/phase3-live-coverage-red-tests.patch`（11,720 B，SHA256 `93B0AC5576369CEE7EE6B4F240DDA6DDDBE7D0DE606FBBC12028AF92F5CBC24C`）
- 证据目录：`artifacts/B03/circle-y123-20261218/phase3-live-coverage-red/`
  - `coverage.csv`（71 条第三阶段逐条）
  - `all-clause-disposition.csv`（2,308 条全量归属）
  - `23-gap-ownership.csv`（23 条缺证归属）
  - `uncovered-cross-stage.csv`（46 行未覆盖/跨阶段去向）
  - `source-coverage-phase3.csv`（70 条来源映射）
  - `coverage-counts.txt`
  - `baseline-29-summary.tsv`、`per-file/`
  - `extra3-unit-summary.tsv`、`extra4-integration-download-summary.tsv`、`extra5-cross-summary.tsv`、`extra6-image-summary.tsv`、`extra7-summary.tsv`
  - `new-tests/`（593/1031 停止/公平性日志）
  - `patchcheck2/`、`patchcheck2-results.txt`
  - `l0-final.txt`、`environment.txt`
  - `build-coverage.ps1`（本报告与 CSV 的生成脚本）

本报告不声称第三阶段通过；它只把本轮可复现的 red/green、覆盖缺口、实际归属和后续整改入口交主控。
