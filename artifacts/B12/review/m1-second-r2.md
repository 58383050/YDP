B12_M1_SECOND_R2: FAIL

# B12 M1 独立二审 r2

范围为 seq 829—990。候选基于工作树，HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`。隔离副本与工作树的 1,429 个输入文件逐件核对 SHA-256，差异 0，清单 SHA-256 为 `8464ba2956a51bef577460cdaf77f2036f9f2131a8bdc91f8993855cb1f6315a`。构建与串行全量测试在隔离副本运行，依赖接到当前仓库，测试使用本地夹具。全量从当前测试树自动发现，历史归档副本未带入。现役的 `artifacts/B06/m1/occupancy-zero-reader.test.mjs` 单独以相同串行参数验证，`1 pass / 0 fail`。Node v24.21.0。本报告独立判定。

## 上轮 6 条逐条闭合

| 编号 | 本轮实证 | 判定 |
|---|---|---|
| F-01 账实串位 | 162 行的 `id` 均与 `ledger/BATCH_PLAN.csv` 一致，162 行原文均直对包内对应 JSON 记录。去掉换行差异后，`plan` 141 行完整、20 行为原文的 150 字符前缀、1 行为裁决 R-01。B 段的 43 行仍保留串位盘点中相同 seq 的整组 `loc/ev` 文件路径。918、920 的守卫承载其他规则。 | **未闭合** |
| F-02 seq 833 | `fill.json:36–42` 与 `rule-table.md:16` 已改判未实现。隔离的真库和回环 HTTP 对 P UID、D 标签分别实测 `initialEvidence=[] status=200 itemStatus=resolved applied=true`。缺口已如实记账。 | 闭合 |
| F-03 九条弱断言 | 九份加固实跑均绿，八条正向守卫分别经内存反证转红，862 按禁止类裁定以真实进程和真库取证。919 的页面行为另用真实 409 补验。账目仍漏连 839、862、878，888、913 指向搬移前的文件。 | **未闭合** |
| F-04 seq 945 | `fill.json:833–839` 与 `rule-table.md:128` 已改判未实现。人工停用、待归档和独立复查各自可跑，按下文路径复查仍无生产调用。缺口已如实记账。 | 闭合 |
| F-05 NO_GRILL | 逐条用原件 `status` 合并三段盘点的有效 ID 核对 835、857、865、870、894、896、906、920、946、948。两载体均未实现，JSON 各行 `gap` 均写明未决及待用户裁决。 | 闭合 |
| F-06 seq 971 | `rulings.md:3–18` R-01 确认手动普通封面按 GM 侧，账目已实现并登记裁决。独立复跑 743、741 和 `preview-cache.test.js`，实测按画师清理、普通封面跨重启、高清缓存 LRU/TTL。全量中的 746 验得普通封面的可见优先排程、后台退避与生产接线。 | 闭合 |

**833 实测路径。** 用 `node --input-type=module` 调用 `tests/integration/attribution/_fixture.js:25–69` 的迁移库和 HTTP 夹具，先受理两个空证据事项，再在真实审核入口提交人工确认并回读绑定／主归属。生产装配在 `src/server/http/routes.js:156`，`attribution/routes.js:41–48` → `attribution/review.js:132–162` → `attribution/confirm.js:77–93,159–173` 同样处理此类输入。现有守卫的前置负例发 `other_note`，D 分支在空证据时确认成功仍使测试通过（`tests/unit/b12/833-manual-correction-approval-evidence.test.mjs:25–31,60–78`）。

**945 实测路径。** 串行定向复跑 `tests/integration/account-health/actions.test.js`、`runner-core.test.js`、`tests/integration/notifications/1045-pending-archive-entry.test.js` 与本节 971 三件，共 `44 tests / 44 pass / 0 fail / 0 skipped`。另以 `node --input-type=module` 和 `tests/integration/settings/_app-process.mjs:19` 启动真实进程，走 `POST /api/accounts/:id/action` → `account-health/routes.js:30–61`，再读同一 SQLite 与 `GET /api/notifications/pending-archives`，得到 `{"disableHttp":200,"healthState":"disabled","identityStatus":"active","archiveCount":0,"applied":true}`。已登记的归档用例走 `1045-pending-archive-entry.test.js:18,23,32` 的 `pending_archive` 身份状态和通知入口。来源模态框的恢复按钮直接改为 `active`（`SourceManagerModal.vue:37–43,189`）。`rg -n 'checkArchivedAccounts' src tests` 实际只命中 `probe-runner.js:100,125` 及 `runner-core.test.js:163`，复查实现只由测试直接调用。

## 门禁

| 项 | 命令 | 实际末行或摘要 |
|---|---|---|
| 1 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` | exit 0，`2174 tests / 2173 pass / 0 fail / 1 skipped / 0 cancelled`，末行 `# duration_ms 360585.8715`。跳过项为 r5 B1 的端口占用环境条件。 |
| 2 构建 | `npm.cmd run build` | exit 0，`743 modules transformed`，末行 `✓ built in 18.20s` |
| 3 文件尺寸 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Length -gt 20000 }` | 裸命令 `ALL_COUNT=2`，均为数据 JSON（`pinyin-table.json` 266981 B、`tag-cn.json` 388749 B）。按 `.git/hooks/pre-commit:18` 与 `PLAYBOOK.md:395` 的 12 个代码后缀复核 `SCANNED=1224 CODE_COUNT=0 MAX=19912 B 526-batch-persist.test.js`。 |
| 4 批次计划 | `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| 5 排期 | `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| 6 批表 | `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12` |
| 7 读者 | `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1743` |
| 8 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`{"status":"PASS_PACKAGE_CHECKS_ONLY","files":102,"G":536,"nonG":572,"do_not_reask":123,"byte_preserved_entries":38,"module_G_coverage":536,"business_code_files":1,"utility_scripts":1,"old_implementation_payloads":0,"source_archive_compared":false,"zip_compared":true,"functional_tests_executed":false}` |
| 9 归属快照 | `node tools/export-contract.mjs --seqs 832,833,835,837,841,846,851,854,861,875,881,882,883,888,913,918,919,920 --out ../contract-snapshot.json` | exit 0，`SNAPSHOT modules=434 seq=248/18 missing=0 state=19 out=../contract-snapshot.json`。逐个读取 `seqTests` 确认 `matched=18`。 |

首轮隔离副本少带三个测试输入，产生 4 个 `ENOENT` 或 `ERR_MODULE_NOT_FOUND`。从工作树补齐并验同哈希后完整重跑。输入为 `artifacts/B05/m5/legacy-similarity-constants.json`、`artifacts/B05/m5/comparator-vectors.json`、`artifacts/B10/fill.json`。两轮日志分别为 `D:/tmp/r275-b12-r2-audit-m9rm9_8p/full.log` 和 `full-retry.log`。

## 账目两载体与归属

两份账均为 **148 已实现／2 待依赖／12 未实现**，合计 162。逐行比对 seq、id、状态、实现位置、验收计划和证据字段，两份载体内容一致。

- 空状态 0。830、842 的 `depends` 均为 `["@B02"]`。10 条 NO_GRILL 的去向为待用户裁决。833、945 只有缺口描述，当前账目缺少各自承接里程碑或欠账去向。
- 三段盘点为 A 51、B 51、C 60。按表内「归类」列统计，A 的 832、833、835、837、854、875 六条标「缺用例」，B/C 为零。派单所称 18 条按 `m1-guards.md:26–43` 的施工清单核查，其中 16 条账目 `ev` 有同 seq 的现存 `.test.mjs`，888、913 的 `ev` 路径失效。三条另增守卫 839、862、878 有快照归属，账目尚未指到它们。
- 原文前缀行是 830、843、849、850、851、855、856、876、891、892、893、903、926、944、945、962、977、984、988、989。完整原文在表的「原文」列，诸如 876 的手动取消范围限制与 903 的原图保护仍须按完整义务核验。

## 守卫强度

路径以表中的 `U = tests/unit/b12`、`I = tests/integration/b12` 展开。下表覆盖施工清单 18 条，连同额外加固的 839、862、878，编入全量的 21 份文件共 23 项运行通过。

| seq | 真实出面 | 判定 |
|---|---|---|
| 832 | `U/832-auto-rename-keeps-original-directory.test.mjs:46–58` 用真文件和真库，直接调改名器，原图字节在新目录读回。 | **FAIL**。没有生产入口调用该方法，亦未触发数据库重建的原图保护路径。 |
| 833 | `U/833-manual-correction-approval-evidence.test.mjs:25–31,60–78` 真审核 HTTP 与 SQLite。 | **义务未交付**。两类空证据仍写入，已在账目改判。 |
| 835 | `U/835-deny-work-pid-as-p-homepage.test.mjs:46–59` 真识别 HTTP 拒绝夹具作品 URL，真实库无关联，UID 有候选。 | 现状可跑。原件 NO_GRILL，保持未决。 |
| 837 | `I/837-account-panel-field-surface.test.mjs:39–51` 真账号 HTTP 200，响应有昵称和 UID，库中凭据值及敏感字段未透出。 | PASS。响应体为有效证据，模板正则为补充。 |
| 841 | `I/841-no-y-standalone-login.test.mjs` 真平台路由，Y 请求拒绝、P 正对照通过。 | PASS |
| 846 | `I/846-no-single-artist-manual-supplement.test.mjs:9–28` 真审核路由及回环 404。既有 `tests/unit/b11/1107-no-manual-supplement.test.mjs:20–31,51–76` 补查前端入口及真库重扫正对照。 | PASS |
| 851 | `I/851-no-coop-auto-attribution.test.mjs:13–44` 真审核 HTTP 拒绝特殊合作类型，普通争议进入审核，真实库无跨画师写入。 | PASS |
| 854 | `U/854-free-note-keeps-pending.test.mjs:15–24` 真决策 HTTP 读回备注，仍 open、计入待核、库无归属。 | PASS |
| 861 | `I/861-no-global-new-round-entry.test.mjs:13–40` 迁移真库，真路由枚举和回环 404，保留 `POST /api/crawl/rescan`；重扫可用性由上述 1107 正对照证实。 | PASS |
| 875 | `I/875-visible-first-fill.test.mjs:67–79` 真瀑布流 HTTP 和真库，首屏 40 张按预期 ID 出料，同一版本第二页 1 张。 | PASS |
| 881 | `U/881-same-artist-similarity-clusters.test.mjs:25–68` 比较器产出 match 并存入真库，真实聚簇只含 101/102。 | PASS |
| 882 | `U/882-multi-page-status-isolation.test.mjs:38–89` 真任务仓和真实卡片投影，p0 完成并显示徽标，p1 保持在途且不继承徽标。 | PASS |
| 883 | `U/883-cover-reuses-local-original.test.mjs:9–20` 真 fetcher、sharp，生成 WebP，远端调用 0。独立用真库真文件及 `wiring/cover-domain.js:19–25` 对照两个已播种的作品，版本匹配返回本地路径和 WebP，缺证一侧 `relPath=null` 并调用远端夹具一次。 | PASS |
| 888 | `I/888-preview-detail-rotates.test.mjs:24–46` 真 Chrome 点击详情入口，图像 0°→90°→180°。 | 运行 PASS，账目证据路径 **FAIL**。 |
| 913 | `I/913-cross-image-navigation-preserves-position.test.mjs:23–52` 真 Chrome 滚到 600，跨图索引变化，退出后仍在 600。 | 运行 PASS，账目证据路径 **FAIL**。 |
| 918 | `U/918-no-auto-stream-switch.test.mjs:26–40` 枚举真实瀑布流路由，该行为对应 PF-087/915。 | **FAIL**。PF-090/918 要的是画师列表按键勾选与快速定位。 |
| 919 | `U/919-error-keeps-current-content.test.mjs:43–64` 迁移真库，失配后逐卡保留三张旧卡。补验真 Chrome 使用错误版本请求真实端点，得到 `{"http":409,"error":"stale_view","before":40,"after":40,"sameCards":true,"banner":true}`。 | PASS，失败响应和页面都已实测。 |
| 920 | `U/920-source-platform-filter.test.mjs:11–20` 真实瀑布流路由表加源码正则，关联 PF-089/917 的来源筛选。 | PF-092/920 提示位置未决；该守卫无提示位置证据。 |

九条加固的反证复核如下。以 `node --import <内存加载钩子> --test --test-concurrency=1 --test-reporter=tap <单文件>` 逐件运行。浏览器反证仅改写隔离浏览器收到的 JS 响应，浏览和断言从原用例发起。

| seq | 实跑或反证结果 |
|---|---|
| 839 | 真 P 登录 HTTP 流程和加密落库通过。令实际保存调用无效，`I/839-legacy-p-auth-entry.test.mjs:40` 凭据缺失，exit 1。 |
| 862 | 真进程启动，真实计时器注册记录无每日全局轮，迁移库仅一条 `incremental`。`I/862-no-daily-global-round.test.mjs:61–73` 通过。禁止类按裁定免变异。 |
| 875 | 首屏返回空数组时 `:69` 实际 0、预期 40，exit 1。 |
| 878 | 本地 socket 给出实际 HTTP 状态、响应头和响应体，闭端口触发真连接失败。探活服务写真库，独立应用进程经 `GET /api/accounts/1/faults` 读同库。将登录标签折叠到 403，`U/878-login-fault-vs-network.test.mjs:158` 变红，exit 1。 |
| 881 | 比较器只给 `no_match` 时 `:27` 期望 `match` 失败，exit 1。 |
| 882 | 丢弃真实下载徽标后 `:88` 得到 null，exit 1。 |
| 888 | 固定详情变换为 0°，第一次角度变化的等待超时，exit 1。 |
| 913 | 禁用实际下一张动作，等待索引变化超时。关闭预览时额外滚到顶部，滚动断言实际 0、预期 600。两次均 exit 1。 |
| 919 | 失配时删除旧快照，`:57` 拿到空集合，exit 1。 |

## 阻断与观察

1. **F-01 账实串位。** `inv-B.md:9–59` 的 PF 号比同 seq 现行编号少 3。对比 `fill.json` 与该段盘点，43 行的 `loc/ev` 文件集合仍与错误 ID 的盘点一一相同，范围为 880、884–887、889–912、914–917、921–930。可复核 `rule-table.md:74,90,92,99,101,103,104`。891 循账面路径到预览旋转，实际外链由 `PreviewToolbar.vue:109` 调 `external-links.js:55` 打开。907 要求人工重新下载，账面路径 `download-badge.js:8–11` 只投影已删除和已下载徽标。918 的真实测试对象是 915 的流切换。920 行状态已纠正，其筛选证据仍对应 917。回填修正覆盖了 ID 与原文，剩余 `loc/ev` 仍需按 ID 对齐。
2. **F-03 记账证据失效。** `fill.json:430–435,608–613` 指向两个不存在的 `tests/unit/b12` 文件，按当前 `ev` 跑单文件无法找到。两文件已迁至 `tests/integration/b12`，与本轮浏览器加固直接相关。`fill.json:80–85,246–251,360–365` 仍指向旧证据，未连上本轮已经实测的 839、862、878 守卫。另有同类缺口 849，`fill.json:154–159` 的 `reminder-type-negative.js` 和对应测试文件均不存在。实际 Y PID 解除落在 `attribution/confirm.js:132`，现有可运行对照为 `tests/integration/attribution/decisions-correct.test.js:82–92`。
3. **F-07 未实现项无当前去向。** `fill.json:36–42,833–839` 的 833、945 只有缺口描述，两行没有 `depends`，账目也未标到当前承接里程碑或具名欠账清单。两次改判的依据已独立取证，缺的是本轮收口要求的归属。
4. **F-08 seq 832 自动更名缺生产调用。** `rule-table.md:15` 判已实现。新守卫直接执行 `services.renamer.renameArtistFolder`，真文件确实重新归目录。运行 `rg -n '\brenameArtistFolder\b' src` 只得到 `src/server/library/renamer.js:36,124,311`，分别为注释、定义、公开返回。另以 `node --input-type=module` 配合真实进程夹具 `tests/integration/settings/_app-process.mjs:19`，真实 `POST /api/library/rescan` 扫描单张原图，随后 `PUT /api/settings/source-priorities` 改变正常运行时的名称优先级。经 `settings/routes.js:30` → `identity/names.js:25–35`，回读 SQLite 与磁盘得到 `{"http":200,"old":"AuditBefore","currentName":"AuditAfter","folder":"AuditBefore","oldFilePresent":true,"newDirectoryPresent":false}`。候选据直接调用用例标为已实现，生产自动改名未走到该写路径。

**WARNING。** 盘点标签数 6 与派单称 18 的口径差异已按施工清单列实。842 的工具锚写成 `tests/tools/scan-konachan-net.mjs`，实际为 `tools/scan-konachan-net.mjs`，此行仍由有效的适配器和现有用例证明本地准入，K 验收仍待 @B02。919 的 `:65` 函数存在断言没有运行 HTTP，独立浏览器补验的实际回包见上。Vite 输出 chunk 大小提示。

结构复核以快照作索引。B12 新守卫按职责取真域、接口、数据库与浏览器，未新增 `extends` 或未登记模块级可变状态。832 是生产导出无调用方的实证缺口，见 F-08。

B12_M1_SECOND_R2 closed=4/6 FAIL=4
