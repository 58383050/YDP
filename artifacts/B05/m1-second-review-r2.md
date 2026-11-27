# B05 施工 M1 · 二审增量 r2

本轮结论：R01—R04 均已闭合；新增阻断 **R05（I1：证据文件实改漏申报）**，合计 1 项。没有把旧 FAIL 搬运到本轮，也没有把文字观察项计入阻断。一审本轮报告未被用作证据。

本报告只读生成于 `D:/tmp/b05_m1_second_r2/m1-second-review-r2.md`，未写仓库目标 `artifacts/B05/m1-second-review-r2.md`。正文与取证文件供主控转写；下文建议 diff 未应用。

## 1. 范围与判据

**本轮为增量轮，未重判的方案/功能面清单：**

- 不重审方案全文、§7 的 153 条原文/覆盖、§9 六里程碑全量划分、视觉基线和 M2—M6 设计；只核正式范围变更的身份、差异和 R03 对应登记。
- 不重新给 M1 的 39 条 seq 做首次全量判定，不扩查 r1 未涉及的黑名单、选择、普通分页/冻结、下载事实、资源管理器行为等既有 PASS 面。全量 `node --test` 是必要回归，不等于把这些面重新认定为本轮验收成果。
- 不验收尚未交付的前端、P 侧完整日期采集、B06 下载/封面、M5 相似簇/DPY；不做 G 行终态勾选。

本轮逐项判 R01—R04，及当前候选相对 r1 的实际 delta；另判 I1— I4 并亲跑要求的技术 gate。最高要求取当前 `AGENTS.md` 顶部五项：功能完整；单向分层且十二种代码扩展名单件 ≤20000 B；同一规则单一权威；无多余公开面/冗余校验/不可达分支；留下修改空间并避免同一事实重复表示。终局勾表不作本 M 条件。

## 2. 开工／收工候选复算

独立口径：全 `src`＋`tests` 文件相对路径升序；每行 `sha256[:16] 空格 字节数宽度8 两空格 路径`，LF 连接并补尾 LF。Python 从字节独立计算，另执行题给 `node D:/tmp/b05-fp.cjs` 交叉核对。

```text
OPEN  FILE=375 BYTES=24853
SHA=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162
CLOSE FILE=375 BYTES=24853
SHA=a4e8754e25e5ece025690162b70a813310c43156923795ef3c74376c67df6162
MANIFEST_OPEN_CLOSE_EQUAL=True
OBJECT_OPEN_CLOSE_EQUAL=True COUNT=13
GIT_STATUS_OPEN_CLOSE_EQUAL=True OPEN_BYTES=119783 CLOSE_BYTES=119783
```

`BYTES=24853` 是 manifest 文本长度，不是源码文件总字节数。开收工对象的实际大小、完整 SHA-256 均相同：

| 对象 | B | SHA-256 |
|---|---:|---|
| construction-plan.md | 144652 | ac78309efbd778e660d7cde1176eb7c52b54a3648eb6c69a254cc9783f044227 |
| rule-table.md | 102100 | b43b7d961d16f09359ee074e0946f806f139a249805485ec2045fa384ac70195 |
| m1-report.md | 20778 | 528ac51abf88bd7a53dc9e09e67c6b44df4de723dc1de90c5260794fb2921248 |
| m1-fix-r1.md | 12720 | 4a41b94a4f20c5b73960ac4ecf45bd0c38f6668ed6ebc0c3d3cfb4087edac854 |
| m1-fix-r2.md | 16075 | 0c702ac649bd6eeda1ff50686ff87e2882ac570d1eae248810c65583a3f55f21 |
| m1-fix-r3.md | 14158 | 34e52949fe8577fa82b8ccaef8f32e60170ab2a753d89624d30feca730d58ece |
| plan-change-r1.md | 14358 | a0c2ec68cb7abfe5f3c2e19376db0c0121b79c913dc33517ac8f1e5c2a893331 |
| plan-change-fix-r1.md | 7237 | eaec93750f9faf140a33bee7d683b529bce1bff09b5043d7cc7df9024facc19d |

上表路径前缀均为 `artifacts/B05/`。方案、规则表、交活报告收工另用 `Get-FileHash -Algorithm SHA256` 交叉核对。原 r1 报告、两份变更一审、变更全量二审以及当前 AGENTS 也在 13 件开收工比对内，详见 `objects-open.json`／`objects-close.json`。没有把 git 脏工作区写成 clean。

## 3. R01—R04 红→绿复现

### R01：闭合——已有来源行真实日期可回填

当前权威点：`src/server/platform/works/admission.js:109` 的既有事务中，`:111` 查既有行，`:116-117` 在分派 revisited/versioned/pagesPending 前，将实际取得且非 null 的 `record.postedAt` 更新到同一行。新行 INSERT 仍在本文件 `:46-51`。没有新写者、后置迁移或默认日期。

完整生产链：`adapters/yandere.js:22,71` → `works/backfill.js:117-125` → `admission.js:109-117` → `waterfall/repository.js:28-32`。seq 642 的新增用例为 `tests/integration/waterfall/view.test.js:236`：`642 再访问回填真实上传日期（R01：revisited／versioned／无日期不清空）`。

不是引用旧报告的红值：本席根据实际 Edit/Write 参数逆向恢复 r1 字节，在临时目录核过 377 件文件与 r1 manifest 全部一致，再跑原 r1 探针。同一探针在当前仓库重跑。

```text
# 临时 r1 基线，实际红值
REVISIT RESULT={"platform":"Y","total":1,"revisited":1,"versioned":0,"independent":0,"mergedPage":0,"pagePending":0,"results":[{"result":"revisited","workId":1,"workSourceId":1}]} RETURNED_DATE_MS=1700000100000 STORED_POSTED_AT=null
✖ SR1 new probe Y revisit must persist actual returned upload date

# 当前候选，实际绿值
REVISIT RESULT={"platform":"Y","total":1,"revisited":1,"versioned":0,"independent":0,"mergedPage":0,"pagePending":0,"results":[{"result":"revisited","workId":1,"workSourceId":1}]} RETURNED_DATE_MS=1700000100000 STORED_POSTED_AT=1700000100000
✔ SR1 new probe Y revisit must persist actual returned upload date
```

新用例另断言三种响应：既有 null 行再访问得到 1700000100000；内容变化 versioned=1 后得到 1700000200000；后续缺日期时保留该值。本席完整 `node --test` 中该用例通过。P 侧没有被此修正伪装成已补齐。

### R02：闭合——平台、日期、平台 ID 同源

`src/server/waterfall/sort-key.js:9-12` 消费既有 `priority.pick` 选有可用行的平台；私有 `selectedRowOf:18-19` 选择该平台下可用的来源行；`postedAtOf:24-26` 与 `sourcePidOf:32-34` 同用该选择。没有新增公开接口。`view.js:21-28` 一次构造排序键，`:33` 仍只有一次 `compareWorks` 排序。

原探针通过真实 admission 的 P 回链归同建立 P500/Y11/Y22，再经真实 availability 入口确认 P500/Y11 失效；没有用直插来假造归同或失效规则。实跑：

```text
# 临时 r1 基线，实际红值
AVAILABLE_ROWS=[{"source":"Y","sourcePid":"22","status":"available","originUrl":"https://i.pximg.net/img-original/img/2026/01/01/00/00/00/500_p0.jpg","postedAt":100}]
SELECTED_PLATFORM=Y ACTUAL_DATE=1 ACTUAL_PLATFORM_PID=11
EXPECTED_WORK_ORDER=2,1 ACTUAL_WORK_ORDER=1,2
✖ SR1 selected source date and platform ID must belong to an available row

# 当前候选，实际绿值
AVAILABLE_ROWS=[{"source":"Y","sourcePid":"22","status":"available","originUrl":"https://i.pximg.net/img-original/img/2026/01/01/00/00/00/500_p0.jpg","postedAt":100}]
SELECTED_PLATFORM=Y ACTUAL_DATE=100 ACTUAL_PLATFORM_PID=22
EXPECTED_WORK_ORDER=2,1 ACTUAL_WORK_ORDER=2,1
✔ SR1 selected source date and platform ID must belong to an available row
```

用例：`tests/unit/waterfall/sort-key.test.js:105` 的 `R02 来源行选择：日期/ID 只消费展示来源的可用行`；`tests/integration/waterfall/view.test.js:271` 的 `R02 展示来源取值消费可用来源行（失效行不污染日期/ID）`。本席完整测试输出均为绿。

原探针命令（绿态工作目录为仓库；红态工作目录为 `D:/tmp/b05_m1_second_r2/r1-fixture`）：

```powershell
node --test --test-reporter=spec --test-name-pattern='SR1 new probe|SR1 selected source' D:/tmp/b05_m1_second_r1/probes.test.mjs D:/tmp/b05_m1_second_r1/source-row.test.mjs
```

```text
RED:   tests 2 / pass 0 / fail 2 / skipped 0 / EXIT=1
GREEN: tests 2 / pass 2 / fail 0 / skipped 0 / EXIT=0
```

环境差异已排除：红态副本移到 D:/tmp 后，首次不能解析仓库已安装的 undici；临时依赖解析 hook 改为从同一仓库解析这一个包后，得到上列业务断言失败。该 hook 不改产品、不替换 HTTP 响应或断言；红值取成功装载后的运行，未把模块找不到算成业务红值。当前候选绿态不需要该 hook。

### R03：闭合——两件折回、两件正式登记，均实测限内

| 原 r1 清单外文件 | 当前处理与登记 | 本席实测／消费者 |
|---|---|---|
| `src/server/platform/adapters/posted-at.js` | 已删除；函数体原样折回既有 `adapters/yandere.js:22`。方案 §2.4 `:119` 已登记适配器输出增量，非另添路径 | yandere 4923 B；danbooru 2478 B，`:7` 从 yandere 导入同一符号；转换函数体只有一份 |
| `src/server/waterfall/services.js` | 已删除；域内装配折回方案既有 `waterfall/routes.js`，§3.1 `:140`、§14.2 `:673` 预算 7600 B | routes 4014 B；main `:312` 传域外依赖，工厂 `routes.js:26-43` 真装配；旧 services 工厂无调用残留 |
| `src/server/crawl/startup.js` | 当前方案 `:142` 正式模块行：职责、实测 1317 B、调用方 main；`:159` 给组合根折回量化 | 实测 1317 B，逐字节等于登记；main `:43,270,348-349` → register → `startup.js:11` rounds；文件与 r1 候选字节相同，仅曾重写导致 mtime 新 |
| `tests/integration/waterfall/_waterfall-fixture.js` | 当前方案 `:719` 正式行：真库装配/播种、实测 4631 B、四件调用测试、按装配/播种预拆边界 | 实测 4631 B；view/sort-key/routes/prefs-restart 四件 T/I import；文件相对 r1 没有内容变化 |

保留的两件登记都具备职责、预算、调用方及组合根预拆说明/不适用理由。删掉的两件不应被要求重新登记为交付文件，现权威宿主已在既有方案面内。

折回复算不是取报告数字：本席从当前 `startup.js` 提取真实 register 函数体，替换为 main 既有绑定名，内联到调用点、并入 scope 导入、移除 startup 导入与两行折回说明；产物只写临时目录，再 `node --check`。

```text
ORIG_MAIN=19906
STARTUP=1317
FOLDED_MAIN=20056
OVER_20K=56
SYNTAX_OK
BUDGET_VS_ACTUAL src/server/crawl/startup.js EXPECTED=1317 ACTUAL=1317 MATCH=True
BUDGET_VS_ACTUAL tests/integration/waterfall/_waterfall-fixture.js EXPECTED=4631 ACTUAL=4631 MATCH=True
OLD_20684 construction-plan.md HITS=0
OLD_20684 plan-change-r1.md HITS=0
OLD_20684 plan-change-fix-r1.md HITS=0
FOLD_BODY_FROM_ACTUAL_STARTUP=True
```

当前 main 实测 19906 B，余量 94 B；保留按域拆分后所有代码文件均 ≤20000 B，未压缩或生成绕限。

变更链只用来核身份与授权，不把它的 PASS 当作功能证据：

| 环节 | 本席核到的字节身份及衔接 |
|---|---|
| 提案初版 → 变更一审 r1 | 从实际文本编辑参数恢复到 13437 B／`9a25c5afc311fb4ef0fdfcbdf77ba5e8a4c779dad5458218b9a18b4ffc345dbc`，与一审 r1 `:20` 所记提案一致；方案当时 144606 B／`65dcd45d…a757` |
| 整改 r1 | `plan-change-fix-r1.md:5-19` 只修合计为 21；`:21-56` 申报 main/rounds 注释。独立撤回此方案一行恢复 144606 B，再撤回三条提案登记恢复 143224 B 原指纹 |
| 变更一审 r2 | `:13-16,27` 记载当前方案 ac78309e、当前提案 a0c2ec68、整改 eaec9375、规则表 b43b7d96；四件与本席实算一致；末行确为 FIRST_REVIEW: PASS/0 |
| 变更全量二审 r4 | `plan-second-review-r4.md:13-16` 四对象完整指纹同当前实物，末行 SECOND_REVIEW: PASS/0。该结论不替代本席上列预算/代码/调用链复跑 |

合计修正的真实差异为原方案 143224 → 144652，+1428 B；3 个 unified diff 区块，4 个逻辑编辑，详见 I1。没有把方案重新做一次全量审查。

### R04：闭合——两处不可达/恒假校验已删

本席对重建 r1 源码与当前源码使用同一正则扫描实际分支，不把注释中的 default 字样算成代码分支：

```text
R1 DEFAULT_BRANCH=1 TYPEOF_ACTION=1 PREF_NOT_FOUND_BRANCH=1
CURRENT DEFAULT_BRANCH=0 TYPEOF_ACTION=0 PREF_NOT_FOUND_BRANCH=0
PRODUCTION_VALIDATE_PREF_CALLS
src/server/crawl/task-routes.js:64: return { key: params.key, value: prefs.set(params.key, validatePrefValue(params.key, body?.value)) };
src/server/waterfall/prefs.js:34:export function validatePrefValue(key, value) {
```

`rg -n 'validatePrefValue|typeof action|default:|pref_not_found'` 当前只命中函数定义、import、唯一生产调用以及 `task-routes.js:23` 的边界 404；prefs 不含那两处已删代码。生产调用前 `task-routes.js:56` 已 checkKey，`:59-62` 已分派 task_split_ratio。

`prefs.js:60-65` 保留 Object.entries 后空动作名/真实按键值校验；`:69-70` 仅说明不设 default。`tests/integration/waterfall/prefs-restart.test.js:38` 的 unknown_key→404 断言仍在。完整测试的 `648 重启恢复筛选模式与白名单按键值校验` 通过。没有为已删分支补假调用方。

## 4. I1— I4 判定与真实 delta

| 判定项 | 结论 | 本席证据 |
|---|---|---|
| I1 改动完备性 | **不通过，R05** | 11 改/2 删的源码测试差异均能对应申报，方案及两处注释能恢复到各自原指纹，报告 r3 能由实际 16 项编辑正向生成当前字节；但另有 receipts.md 实改一块没有列入申报文件面，详见下文 |
| I2 红→绿复现 | 通过 | 原 R01/R02 探针在匹配 r1 指纹的副本复现红，在当前候选为绿；R03 原方案四路径未列→两删除/两登记，当前实际体积及折回值自跑；R04 两处旧分支→零残留 |
| I3 消费端反证 | 执行链及证据命令通过；文字残留列观察 | 日期写读链、真 HTTP 路由装配、偏好边界、startup 链均有当前消费者；全 src/tests 无已删模块导入，迁移两次真库成功；016 注释和 B04 loc 文字仍有旧指针，明确列出但不冒称运行引用 |
| I4 增量资格 | 成立 | 原 R01/R02 在既有职责内小改，R04 删除冗余，R03 删除两个宿主并折回已有文件；startup/fixture 字节未改、已正式登记。无新增 HTTP 端点/表/迁移号，无新的准入写路径；路由工厂参数变化全量核完其定义及两个现有调用点，未扩成架构重写 |

### I1 的重建方法与逐项对账

`delta.py` 只读取执行日志的实际 Edit/MultiEdit/Write 参数，不执行日志中的 shell 命令，也不用作者的自评数字作证据。反向恢复内容后，必须逐件通过旧 manifest 长度与 hash 前缀；再比完整 manifest。结果：

```text
RECONSTRUCTED_BASELINE FILE=377 BYTES=24982 SHA=32203ae53482e5313715deaeb4cf62c94bca7005d6e89cfbc8ddc699e960fa7f MATCHED_FILES=377
CHANGED src/server/crawl/rounds.js 3559 -> 3637 HUNKS 1
CHANGED src/server/main.js 19747 -> 19906 HUNKS 4
CHANGED src/server/platform/adapters/danbooru.js 2431 -> 2478 HUNKS 2
DELETED src/server/platform/adapters/posted-at.js 1109 -> 0 HUNKS 1
CHANGED src/server/platform/adapters/yandere.js 3588 -> 4923 HUNKS 2
CHANGED src/server/platform/works/admission.js 13206 -> 13838 HUNKS 1
CHANGED src/server/waterfall/prefs.js 4732 -> 5000 HUNKS 1
CHANGED src/server/waterfall/routes.js 2485 -> 4014 HUNKS 2
DELETED src/server/waterfall/services.js 1292 -> 0 HUNKS 1
CHANGED src/server/waterfall/sort-key.js 4040 -> 4515 HUNKS 2
CHANGED tests/integration/waterfall/routes.test.js 4936 -> 5076 HUNKS 1
CHANGED tests/integration/waterfall/view.test.js 15761 -> 19525 HUNKS 2
CHANGED tests/unit/waterfall/sort-key.test.js 5772 -> 6423 HUNKS 2
DELTA_ADDED 0 CHANGED 11 DELETED 2
REPORT_R1_RECONSTRUCTED 20772 dd572c1feb5c60f20aace52df41feb2e9a180ad467f2356f1077b6a6e1150a44 MATCH=True
DOC_DIFF artifacts/B05/m1-report.md HUNKS 6
DOC_DIFF artifacts/B05/evidence/receipts.md HUNKS 1
```

| 申报块 | 当前实物与独立差异 | 判定 |
|---|---|---|
| 整改 r1 F1/F2/F3 | m1-fix-r1.md 指纹不变；其源码改动已存在于 r1 的 32203ae5 基线，不重复算作本轮 delta | 时间边界明确；本轮未重审它的既有 PASS 功能 |
| 整改 r2 R01 | admission 一块 +632 B；view.test 新生产链断言 | 对应，功能绿 |
| 整改 r2 R02 | sort-key 两块 +475 B；U/sort-key、I/view 各新增有效来源用例 | 对应，功能绿 |
| 整改 r2 R03 日期宿主折回 | Y 两块、D 两块、删除 posted-at；日期转换函数体与旧文件逐字相同 | 对应，单一实现仍成立 |
| 整改 r2 R03 服务装配折回 | routes 两块、main 装配/接线块、routes.test 一块、删除 services | 对应；没有第二工厂兼容旧签名 |
| 整改 r2 R04 | prefs 一块，删两处冗余，仅增解释注释 | 对应，原边界 404 保留 |
| 方案正式变更 | 提案第一次三项编辑 + 合计修正一项；共四逻辑处、三 diff hunk；逆向还原恰为 143224 B 原 SHA | 对应；派单“5处”属计数表述差异，不据此虚构漏块 |
| 变更整改两处代码注释 | main 注释从 19888→19906，+18 B；rounds 从 3559→3637，+78 B。撤回二注释为 703c6750 时点的产品树 | 对应；rounds 除注释外零变化 |
| 整改 r3 报告四组同步 | 方案 M1 行号、文件尺寸/删除行、折回宿主/工厂名、main 尺寸；16 项 Edit 正向应用到 20824 B 的 r2 报告，恰得到当前 20778 B | 对应；20 条尺寸行逐条与实际文件相同 |
| **receipts.md 同步一块** | **2056→2245 B，跨批登记从“批内偏差、非 @Bxx”改成“待依赖 @B02 604/609”，同时改转换宿主和整行不得已实现的登记** | **实改存在，申报面未列，R05** |

用于复核报告同步的实际输出：

```text
PLAN_BEFORE 143224 484d5c4b9a28d89a9afe5a732cbb8318fcd5a79a1de034cc2bdf8a72ebffe606
PLAN_NOW 144652 ac78309efbd778e660d7cde1176eb7c52b54a3648eb6c69a254cc9783f044227
PLAN_EDIT_OPERATIONS [(456, 1), (424, 3)] TOTAL_EDITS=4 HUNKS=3
REPORT_R3_FORWARD_MATCH=True EDITS=16 BEFORE=20824 AFTER=20778
REPORT_SIZE_ROWS 20 MISMATCH=0
DATE_CONVERTER_BODY_IDENTICAL=True
UNCHANGED_VS_R1 src/server/crawl/startup.js True
UNCHANGED_VS_R1 tests/integration/waterfall/_waterfall-fixture.js True
```

时间过滤仅作交叉线索，不代替指纹差分；本席执行 `D:/Tools/Git/usr/bin/find.exe src tests -type f -newermt '2026-11-15 19:00' -printf '%TY-%Tm-%Td %TH:%TM:%TS %s %p\n'`。命中 12 件：11 件实际修改文件，另有内容未变、被重新写过的 startup。fixture mtime 没命中但仍通过全文件 manifest 纳入了比较。两件删除当然不能靠 mtime 找到，已用集合差核到。

当前 AGENTS（20801 B）和 ledger/README（14472 B）与 r1 快照另有制度文本变化；本次用户已直接提供新的增量/全量审核口径，本席据此执行。它们不属于 M1 产品 delta，不谎称与 r1 相同；其余有 r1 受保护快照的 ledger/CSV/规则表字节与快照相同。仓库其他既有脏文件不在本次 M1 候选归因范围，没有仅凭 git status 判断其历史。

### R05 · I1 新阻断：证据文件实际变更未纳入申报

这不是将旧分类文字矛盾再判一次 FAIL：旧 O1 的矛盾已经消除。阻断事实是**多改了一件证据索引文件，却没有在整改/变更申报列出它**，违反本轮 I1 的显式门槛“有未申报改动即阻断”。此变更本身方向正确，不要求撤回，也不要求改产品代码。

证据：`m1-fix-r2.md:14` 写“涉及改动（全部在 src/、tests/）”，`:16-23` 表中只有源码/测试；五份相关整改/变更申报全文对 `receipts.md` 的命中均为 0。实际执行 Edit 参数能重建原证据全文并与改前原 Write 的全文逐字节相同；不只是依赖 mtime 或作者说明。

```text
RECEIPTS_BEFORE 2056 2a3d2cad610e57b72a0581ef52b8ff14992d212c9e8701b91aed98ad6dbb7f59 ORIGINAL_TOOL_BYTES_MATCH=True
RECEIPTS_NOW 2245 7a74201ee65834c91e81b2d137dd402b13fcb57b6bed825b49ed3f5fcadd5089
DECLARED_RECEIPTS_PATH artifacts/B05/m1-fix-r1.md HITS=0
DECLARED_RECEIPTS_PATH artifacts/B05/m1-fix-r2.md HITS=0
DECLARED_RECEIPTS_PATH artifacts/B05/m1-fix-r3.md HITS=0
DECLARED_RECEIPTS_PATH artifacts/B05/plan-change-r1.md HITS=0
DECLARED_RECEIPTS_PATH artifacts/B05/plan-change-fix-r1.md HITS=0
```

证据文件原文→现文（`artifacts/B05/evidence/receipts.md:25-29`）：

```diff
@@ -22,7 +22,9 @@
 
 ## 跨批登记（M1 段无新增三列项）
 
-- seq 642 的 P 侧日期缺口属**批内偏差**（见 `m1-report.md` §5-1），不是跨批 `@Bxx` 待依赖——
-  Y/D 完整生产链已闭环、排序链乙段成立；P 侧补录接线随其生产消费链（604/609 再访问覆盖）落地时
-  走同一 `toPostedAtMs` 权威符号，无需新迁移、无新机制。
+- seq 642 的 P 侧日期缺口属**待依赖 @B02（seq 604/609）**（r1 整改改判，见 `m1-report.md` §5-1；
+  原「批内偏差」定性作废）——Y/D 完整生产链已闭环、排序链乙段成立；P 侧取日期须对每个 illust
+  加一次 `/ajax/illust/:id` 详情请求，属 B02 采集面（604/609）的消费接线，接入时走同一
+  `toPostedAtMs` 权威符号（现宿主 `yandere.js`，R03 折回），无需新迁移、无新机制；
+  账上 642 不得整行记「已实现」。
 - §10.4 预期待依赖各项（689/704—706/REQ-D019-1 等）均属 M2—M5 范围，M1 不涉。
```

最小补正建议：只补齐实改申报，不改判据/产品/账目终态。非代码对象可按以下原文→应改为修订或另附同等清晰的补充申报：

- `m1-fix-r2.md:14` 原文“涉及改动（全部在 src/、tests/）：”→“涉及改动（源码、测试及证据登记同步）：”。
- 在其文件表补一行：`artifacts/B05/evidence/receipts.md`｜跨批登记改为待依赖 @B02（604/609），转换权威宿主改为 yandere.js，明确 642 不得整行记已实现｜依赖登记/证据同步。

单列 R05 仅因 I1 明确规定漏申报阻断。下列代码注释、散文数字、旧 loc 表述均没有据此追加阻断。

## 5. I3 消费端反证与 gate 实跑

### 消费端

| 改动 | 现有消费端与自核 |
|---|---|
| 日期写回/读取 | Y/D adapter 同用 yandere#toPostedAtMs；backfill:125 透传；admission:117 写回既有行；WF repository:30 读 posted_at，view:25 构排序键；原生产链探针绿 |
| 选中来源行 | view:21-28 消费 displaySource/postedAt/sourcePid；内部选行函数没有第二个公开入口；原失效多来源探针绿 |
| 装配折回 | main:312 及 routes.test:15 两个调用点均使用新签名；routes.js:26-43 直接装配 view/reveal，真实 HTTP GET/page/refresh/reveal 用例绿；没有旧签名兼容层 |
| 偏好校验 | task-routes:56/64 为唯一真实调用链；未知键在 checkKey 返回 404，key 合法之后才调用值校验；648 用例含该反证 |
| startup 保留 | main 启动两分支 :348-349 → startup#register → rounds#ensureStartupRound；startup 字节未改，没有新增触发源 |
| 账目/证据引用 | B05 无 fill.json；规则表仍全待填，交活报告及 receipts 的当前有效指针均指现宿主，不把 642 整行记已实现；B04 fill 无两个已删模块路径。旧直接调用的 loc 散文列 O8 |
| 016 迁移 | SQL 执行体只加 posted_at INTEGER 与单列索引；字节与 r1 相同，无 017 代修；本席连续两次 migrate 比全 schema、列、索引成功。注释里的旧模块名列 O4 |

自跑扫描输出：

```text
REMOVED_MODULE_IMPORT_HITS=0
DELETED_FILE src/server/platform/adapters/posted-at.js EXISTS=False
DELETED_FILE src/server/waterfall/services.js EXISTS=False
IMPORT_DIRECTION_FORBIDDEN=[]
```

扫描覆盖 src/tests 的静态导入及字符串动态 import；另 `rg` 扫当前交活报告、receipts、B04 fill。`createWaterfallServices` 无残留生产调用。旧文件名的两条剩余命中是 yandere 的迁移说明注释和 016 的陈旧注释，不是 import/SQL 读写路径，没有隐藏它们。

执行 `node --test --test-reporter=spec --test-name-pattern='SR1 C5' D:/tmp/b05_m1_second_r1/probes.test.mjs`：

```text
MIGRATE_RUN1=16 MIGRATE_RUN2=16 SCHEMA_UNCHANGED=true
COLS=id,work_id,source,source_pid,status,origin_url,posted_at
INDEX=idx_work_source_posted_at(posted_at)
✔ SR1 C5 migrate twice exact columns and index
ℹ tests 1
ℹ pass 1
ℹ fail 0
ℹ skipped 0
```

### 完整 node --test

实际命令，使用默认自动发现，未限定测试文件或名称：

```powershell
$env:TEMP='D:\tmp'; $env:TMP='D:\tmp'
node --import file:///D:/tmp/b05_m1_second_r1/readonly-temp.mjs --test
```

只读环境处理：该 329 B 预加载脚本仅将 config-boundary 用例的一个 `.tmp-b02-cfg-` 仓内临时目录前缀重定向为 `D:/tmp/review-b05-config-`；其余 mkdtempSync 原样调用。它不替换产品函数、SQLite、网络请求或任何断言，也不改变测试发现范围。没有跑 install/build，未写 dist。

实际末段：

```text
ℹ tests 928
ℹ suites 0
ℹ pass 927
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 25592.3187
NODE_EXIT=0
```

唯一跳过原文：

```text
﹣ r5 B1 监听不过：不发起探测、整口不合格（全部候选口被外部占用时环境不可构造，跳过） (3.8995ms) # SKIP
```

当前输出中与本轮直接有关的原文：

```text
✔ 648 重启恢复筛选模式与白名单按键值校验 (285.3907ms)
✔ M1 端点：GET /api/waterfall、GET /page、POST /refresh (3203.9394ms)
✔ 642 posted_at 写入链 (502.2622ms)
✔ 642 再访问回填真实上传日期（R01：revisited／versioned／无日期不清空） (250.7101ms)
✔ R02 展示来源取值消费可用来源行（失效行不污染日期/ID） (248.2419ms)
✔ 642 上传日期非created_at (2.4056ms)
✔ R02 来源行选择：日期/ID 只消费展示来源的可用行 (0.4058ms)
```

完整原始输出在 `node-full.txt`，没有拿交活/整改/一审报告的测试总数顶替。

### 20 KB 逐文件实测

调用 `D:/Tools/Git/usr/bin/stat.exe -c '%s %n'`，逐一测了全部 357 件十二扩展名代码文件；完整 357 行在 `stat-code-files.txt`，没有只计算 count。与本轮折回/修改及 waterfall 文件有关的实际输出：

```text
STAT_CODE_FILES=357 COUNT_GT20K=0
LARGEST=19906 src/server/main.js
3637 src/server/crawl/rounds.js
1317 src/server/crawl/startup.js
19906 src/server/main.js
2478 src/server/platform/adapters/danbooru.js
4923 src/server/platform/adapters/yandere.js
13838 src/server/platform/works/admission.js
2154 src/server/waterfall/filter.js
1564 src/server/waterfall/paging.js
5000 src/server/waterfall/prefs.js
4935 src/server/waterfall/repository.js
1189 src/server/waterfall/reveal.js
4014 src/server/waterfall/routes.js
3890 src/server/waterfall/snapshot.js
4515 src/server/waterfall/sort-key.js
3603 src/server/waterfall/view.js
4631 tests/integration/waterfall/_waterfall-fixture.js
1985 tests/integration/waterfall/binding.test.js
3960 tests/integration/waterfall/prefs-restart.test.js
5076 tests/integration/waterfall/routes.test.js
2457 tests/integration/waterfall/sort-key.test.js
19525 tests/integration/waterfall/view.test.js
2963 tests/unit/waterfall/filter.test.js
2378 tests/unit/waterfall/paging.test.js
6423 tests/unit/waterfall/sort-key.test.js
```

也逐字执行题给不限扩展名的 PowerShell 命令，不能把它的结果伪写成零：

```text
266981  D:\program files\tools\codeg-YDP\src\server\pinyin-table.json
ALL_FILES_COUNT_GT20K=1
```

此 JSON 已在 r1 manifest：`9a6b2b32144f14e6   266981  src/server/pinyin-table.json`；当前完整 SHA 为 `9a6b2b32144f14e662574fd408e03d36dfdfd68bf7e5b583530dbad9fb7157b2`。它非本轮新增/改动，且不在最高要求明确的十二代码扩展名与钩子 case 内；所以不撤销代码体积条件通过，也不把不限后缀命令称为全绿。此命令口径差异列 O7，未计新增产品阻断。

### 四校验器

四条均本席执行，退出码均 0；原始文件分别为 gate-batch-plan.txt、gate-schedule.txt、gate-batch-table.txt、gate-readers.txt。

```text
node tools/verify-batch-plan.mjs
PASS V1–V7

node tools/verify-schedule.mjs
PASS S1 行格式 — 55 项
PASS S2 项内无重复
PASS S3 跨项/跨批重复
PASS S4 覆盖完整 — 漏 0 条；多 0 条
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）

node tools/verify-batch-table.mjs B05
PASS T1 行数 — 表 153 / 计划 153
PASS T2 seq 序列 — 153 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
SKIP T6 无 fill.json
统计：（待填） 153
PASS BATCH-TABLE B05

node tools/verify-readers.mjs
PASS ZERO-READER keys=856
```

这些结构校验不代替功能探针，也不证明所有分支可达。规则表无新增状态回填、B05 fill.json 不存在，不要求终局勾选提前发生。

## 6. 观察项（不计入 1）

| 编号 | 当前观察与处理 |
|---|---|
| O1（r1） | 原 P 缺口“偏差，非待依赖”的互斥文字已消除：m1-report:30 与 receipts:25-29 均明确 @B02（604/609），没有用旧文字把 642 整行入账。其实际修改未申报的问题另列 R05，不把旧矛盾重复计数 |
| O2（r1） | 测试总数现已亲跑默认自动发现，928/927/0/1；不再拿 unit/integration glob 范围的 837/836 与其直接比较，也不声称旧报告数字是本席输出 |
| O3（r1） | 本轮未重判 UI/簇段；647 测试标题不能替代 M5，651 存储不能替代浏览器恢复。此范围限制没有恶化 |
| O4（新增文字残留） | `src/server/db/migrations/016_waterfall_meta.sql:5` 注释仍写已删除的 `platform/adapters/posted-at.js`，应随文档维护改指 yandere#toPostedAtMs。SQL 执行体无该引用且已亲跑两次，按“措辞/散文不阻断”列观察；不要求修改迁移 SQL 行为或加后置迁移 |
| O5（计数/快照） | 派单写“方案5处”，真实申报/差异为四逻辑处、三 hunk；方案:159 ORIG_MAIN=19888 为旧快照，当前19906，但折回移除该注释后 FOLDED_MAIN=20056 不变。m1-fix-r2 的 20684 也是历史误算，正式变更三文已无该值。未把这些历史数字当当前证据 |
| O6（报告散文） | m1-report:92、:192-194 仍称 fixture 未列 §14.2，正式当前方案:719 已登记；本轮登记实物成立，旧叙述应标明时点。m1-report 对 admission 的摘要仍主要写 INSERT，新增 UPDATE 已在代码/整改报告/可运行测试明示，摘要没有新增写者 |
| O7（体积命令口径） | 不限后缀命令实际 count=1；十二代码扩展名实际 count=0。既有 pinyin JSON 未变，未按它要求压缩/生成或修改产品。原始结果两者均保留，不宣称所有文件都小于20KB |
| O8（B04 既有 loc 文字） | `artifacts/B04/fill.json` seq 614/1100 的 loc 仍把 ensureStartupRound 描成在 main 直接调用；真实 main→startup→rounds 链存在，614 loc 也保留 crawlStartup.register 字面。该 fill 与 r1 受保护快照相同，本轮未改账，不据旧散文重判 B04 功能。其两个已删模块路径无命中 |

代码注释中的历史宿主说明与真正 import 已分别核对；没有将注释命中隐瞒成“全文零命中”，也没有拿纯文字残留增加产品 FAIL 数。

## 7. 五项最高要求逐条认定

以下认定只覆盖本轮四条与 delta，不声称重审所有旧 PASS 功能。

| 最高要求 | 本轮认定 | 根据 |
|---|---|---|
| 1 功能完整 | 四条原阻断涉及的交付功能成立；新增 I1 申报完整性不成立 | 真实日期既有行回填、来源同源、范围登记及可达校验均亲验；P 侧仍有 @B02 604/609 归属；全量测试0 fail、四校验器PASS。R05 是本轮额外明定的漏申报门槛，不能因功能探针绿而略过 |
| 2 模块化 | 本轮涉及面成立 | 357代码文件逐件stat均≤20000；按职责折回，startup按域保留并获正式范围登记；无waterfall→web/UI→server反向导入；领域探针脱离UI运行 |
| 3 禁止补丁套补丁 | 本轮涉及面成立 | 日期回填回到既有admission事务；日期转换函数体只迁宿主；同一比较器只排序一次；无第二写者/旁路/兼容旧签名/新迁移代修 |
| 4 无不存在对象的判定/校验 | 本轮涉及面成立 | R04两处冗余删除；未知key仍在既有边界404；selectedRowOf私有且有真实调用链；未补未来分支或无消费者端点 |
| 5 修改空间/单一事实 | 本轮代码涉及面成立，文字观察另列 | 日期/平台ID共享私有选行；路由域内装配只有一处；main仅域外接线；日期转换单一宿主。旧注释/旧快照不冒充执行权威，未据此要求扩改产品 |

本席没有声称 R05 是新的业务规则实现缺漏；它依据本轮 I1 明确规定单独阻断。观察项均不计入 n。

## 8. 本轮未验证清单

1. 未重新做方案153条/十组全量、M1 39条逐行首次验收和 r1 未涉及功能的人工重判；范围清单见 §1。此次增量不具备全量收口效力。
2. P 侧日期完整采集没有补齐；本轮没有连接真实P账号或实站。Y生产形态探针使用本地假站点真HTTP及真实适配/准入/数据库链；未以假站点冒充平台站点级验收。
3. 未运行浏览器E2E、视觉截图、真实Windows Explorer窗口；node默认发现的绿测不等于这些行为已经验收。
4. 全量测试明确有1项环境条件跳过，名称与原因已逐字列出；没有记成全过无跳过。
5. 本席运行node测试使用临时目录重定向预加载，未另跑一次会在仓内创建临时目录的无预加载版本；产品/断言/自动发现范围没有替换。红态副本的依赖解析差异也已披露。
6. 未证明整个M1施工历史所有仓库路径绝无外部改动；已证明本席开收工375文件manifest、13对象及git状态逐字节相同，且通过r1 manifest证明源码delta全集。没有将脏git状态当成clean或全历史证明。
7. 不限后缀的体积命令并非0，已如实列出既有JSON；通过的是项目最高要求明确的十二代码扩展名条件。此限制不能在转写报告时省掉。
8. R05最小补正仅为建议，未应用；仓库报告目标未写。完整报告及证据位于D:/tmp/b05_m1_second_r2/，本席没有修改受审仓库文件。

SECOND_REVIEW: FAIL/1
