# B02 施工 · 代码一审（M1—M7 全批 75 条）

**FAIL（2 项阻断）**

判据＝项目最高要求五项（原文见派单，本正文按其逐项判定）。

---

## §0 审核范围与基线

- **对象**：B02 施工 M1—M7。方案 r6 三卷哈希实算 `cat artifacts/B02/candidates/b02-plan.r6.{1,2,3}.md | sha256sum` → `b5069e95`，与派单一致。变更面 `git status --porcelain -- src tests migrations` = 75 项（M 17 + ?? 58），与自报一致。
- **并发噪声归属**：工作区另含 M4 已 PASS 面（port-pool/limits 及其测试，本轮不重开）与 B03 账目/迁移面（007/008 迁移、attribution/identity/review、`artifacts/acceptance/`）。本轮失败与命中均逐条归属（见各节），未因 `artifacts/` 变动判 B02。
- **机检原始末行（本轮实跑）**：
  - `npm test` → 首跑 **tests 515 / pass 514 / fail 1**；复跑两次 515/515/0（见 §7 阻断 2）
  - `node tools/verify-batch-plan.mjs` → PASS V1–V7
  - `node tools/verify-schedule.mjs` → PASS S6 后发需求对应 — 19 条；PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
  - `node tools/verify-batch-table.mjs B02` → 统计：未实现 70 / 不涉及 5；PASS BATCH-TABLE B02
  - `node tools/verify-readers.mjs` → 判定：ZERO_READER 0 / TEST_ONLY 85 / 通过 446；PASS ZERO-READER keys=531
  - `node tools/scan-no-detail-shell.mjs` → PASS no-detail-shell hits=0；`node tools/scan-konachan-net.mjs` → PASS hits=0
  - `npx playwright test` → **43 passed**（其中 B02 平台 spec 5：platform-accounts 3 ＋ platform-connection 2；其余 38 例为 B03 review-workbench 既有）
- **75 条构成核清**：BATCH_PLAN.csv B02 行实取 75（G 22 + GM 34 + GENERAL 2 + DOMAIN 9 + S 8）。里程碑分段 11+19+6+8+5+14+7＝70，**另 5 条＝不涉及（seq 596/597/600/817/1095）**，方案卷二 §6 计数核对一致，无缺号、无重复。

## §1 75 条覆盖矩阵

判定口径：按 `BATCH_PLAN.md` §6.1 判定分支 D——甲（否定/保留型，缺席可证）不要求生产链；乙（正向行为）要求 `入口 → … → 承载符号` 生产调用链，只有规格函数＋单测不算落地。**✓=落地（链完整）｜△=部分（部分乙义务缺链）｜✗=乙义务整体缺生产链｜移交/不涉及见注**。

| seq | 落点（主） | 生产链 | 用例 | 判定 |
|---|---|---|---|---|
| 9 | adapters/konachan.js 域名白名单常量 | 甲：常量＋`scan-konachan-net` hits=0（K fetchPosts 触发源属后批） | adapters.test.js＋scan | ✓甲 |
| 13 | 负向：refresh 任务类型枚举 | 甲：refresh.js 无逐画师启停字段 | m7-negatives.test.js | ✓甲 |
| 49 | 负向：路由无「测连通」入口 | 甲：routes.js 5 端点枚举 | m7-negatives＋routes 枚举 | ✓甲 |
| 60 | adapters/registry.js 关闭持久化 | **乙缺链：registry.js 全仓无生产 import** | adapters-registry.test.js | **✗** |
| 65 | works/metadata.js 无历史表 | 甲半 ✓（无历史表可证）；更新链经 604 乙缺 | works-metadata.test.js | △ |
| 76 | priority.js 新源队尾/调序 | **乙缺链：priority.js 无生产 import** | priority.test.js | **✗** |
| 88 | registry.js 六段验收流水线 | **乙缺链（同 60）** | registry-verify.test.js | **✗** |
| 90/1081 | refresh.js 启动查新 | ✓ main.js listen → qualifyPixivPorts → startRound | refresh.test.js 8 用例 | ✓ |
| 91/1082 | cache-governor.js | ✓ main.js listen → sweep+compress | cache-governor.test.js＋refresh.test.js | ✓ |
| 92/93/94/818/1083/1084 | port-pool.js | ✓ refresh/backfill → pool.run（M4 已两审 PASS） | port-pool 单元 25＋集成 6 | ✓ |
| 95—104 | 移交 B05-03（fill.json loc 三列登记） | 零实现＋负向 scan hits=0 | scan-no-detail-shell | 移交合规（§5） |
| 594 | works/backfill.js＋admission.js | ✓ main.js onBound → fetchAccountRecords → runBackfill → admitSourceRecord | refresh.test.js:103（见阻断 2）＋works.test.js | ✓ |
| 595 | priority/failure/availability 换源输入 | **乙缺链：availability.js/metadata/priority 均无生产消费方** | priority/failure/works-availability.test.js | **✗** |
| 596/597/600 | —（不涉及，转指 606） | — | — | 不涉及 |
| 598 | failure.js 预览回退许可 | **乙缺链：classifyOutcome/isConfirmedDeletion 仅 availability（本身无调用方）消费**；接缝 B05 已登记 | failure.test.js＋row13 断言 5/6 | **✗** |
| 599 | 负向：无 R18 过滤分支 | 甲 | m7-negatives | ✓甲 |
| 601 | works/versions.js＋009 迁移 | ✓ admission（←backfill←main）唯一写者 | works-versions.test.js＋works.test.js | ✓ |
| 602 | admission.js 旧 PID 新版本 | ✓ 同 594 链 | works.test.js＋row13 | ✓ |
| 603 | availability.js 全失效不置作品失效 | 甲：保留型，全仓无作品级置失效路径可证；判定函数无消费方 | works-availability.test.js | △甲 |
| 604 | metadata.js applyVisit | **乙缺链：createMetadata 全仓无生产 import；refresh/backfill 的 revisit 流不写 metadata** | works-metadata.test.js | **✗** |
| 605 | 负向：无定期回访任务类型 | 甲 | refresh.test.js 90(6) | ✓甲 |
| 606 | 负向：无 AI 判别/排除/筛选 | 甲：剥注释扫描（m7-negatives.test.js:25—28） | m7-negatives | ✓甲 |
| 607 | availability.js 重扫缺项不置失效 | 甲：缺席可证（唯一置位入口有确认门） | works-availability.test.js | ✓甲 |
| 608 | availability.js 唯一置失效入口 | 甲半 ✓（唯一入口、无第二写者全仓可证）；「确认删除→置失效」正向触发无调用方 | works-availability.test.js | △ |
| 609 | metadata.js 标签再访问覆盖 | **乙缺链（同 604）** | works-metadata.test.js | **✗** |
| 610 | priority.js 标签维序 Y>D>P | **乙缺链：唯一潜在消费方 metadata.applyTagsFromVisit 自身无调用方** | priority.test.js | **✗** |
| 611 | metadata.js 只落最高优先源标签 | **乙缺链（同 610）** | works-metadata.test.js | **✗** |
| 612 | 负向：无标签展示位 | 甲＋跨批引用 1040→B05 | m7-negatives | ✓甲 |
| 613 | failure.js＋metadata.js 替换 | **乙缺链（同 604/610）** | works-metadata.test.js | **✗** |
| 811 | cache-governor.js 保护集 | ✓ sweep 生产链；读取路径接缝 B05/B06 已登记 | cache-governor.test.js | ✓ |
| 812 | accounts/login.js 失效事实 publish | ✓ login → main publish 注入位（空回调，接缝 B08 登记） | sessions.test.js＋accounts.test.js | ✓ |
| 813 | sessions.js 恢复事件 | ✓ invalidate→re-login→activateSession→setRecoveryConsumer（main.js:161） | sessions.test.js | ✓ |
| 814 | 负向：无跨页同步 | 甲 | m7-negatives | ✓甲 |
| 815/816 | connection-state.js＋ConnectionBanner.vue＋api.js | ✓ routes → ping；web e2e | connection-state.test.js＋platform-connection.spec.js | ✓ |
| 817 | —（不涉及，choice=取消） | — | — | 不涉及 |
| 819/821 | limits.js 冻结参数表 | ✓ port-pool 唯一 import | limits.test.js 5 用例 | ✓ |
| 820 | 负向：加载零查新请求 | 甲：/api 出口白名单枚举 | m7-negatives＋e2e | ✓甲 |
| 822/823/824 | config.js 回环绑定＋负向枚举 | 甲 | m7-negatives＋config-boundary.test.js | ✓甲 |
| 1036 | priority.js 两维不混用 | 甲半 ✓（禁混用约束有断言）；两序解析消费无 → 乙半缺 | priority.test.js | △ |
| 1044 | accounts/login.js P/D 流程 | ✓ routes POST /api/platform/login | accounts.test.js 行 1—4 | ✓ |
| 1072 | priority/failure 回退不改正式面 | 甲：三不变断言 | row13 断言 5/6 | ✓甲 |
| 1090 | registry.js 现状集合默认启用＋K 门控 | 甲半 ✓（009 迁移种子默认态已落）；**state 无人消费、K 门控无执行点 → 乙半缺** | adapters-registry.test.js | △ |
| 1091 | priority.js 三序表独立 | 甲半 ✓（009 种子＋不可破坏子序列校验）；**解析无消费方 → 乙半缺** | priority.test.js | △ |
| 1094 | network-health.js 四件单一子系统 | 部分链 ✓：isLineFault 入 port-pool.run（port-pool.js:30,232）；**verifyLine/pickHealthyLine 无生产调用方** | network-health.test.js 5 用例 | △ |
| 1095 | —（不涉及，解释纪律） | — | — | 不涉及 |
| 1096/1097 | accounts/repository.js | ✓ GET /accounts、POST disable 端点 | accounts-repository.test.js＋routes 集成 | ✓ |
| 1098/1099 | accounts/login.js | ✓ routes login 端点＋e2e | accounts.test.js 行 1/3＋e2e 3 例 | ✓ |

**小结**：链完整 39 ｜ 部分缺链 7（65、603、608、1036、1090、1091、1094）｜ **乙义务整体缺生产链 10（60、76、88、595、598、604、609、610、611、613）** ｜ 移交 14 ｜ 不涉及 5。缺号/重复：无。

**关键证据（可复跑）**：`grep -rn "createPriorityResolver\|createAvailability\|createMetadata\|createAdapterRegistry" src/server --include=*.js` → 除定义文件外 0 命中；`grep -rn "registry.js\|priority.js\|metadata.js\|availability.js" src/server --include=*.js | grep import` → 0 命中。方案卷一 §1.1 模块表所列调用方（priority←adapters/metadata/refresh；registry←login/refresh/backfill；network-health←adapters/refresh；metadata←refresh）**与代码实况不符**。

## §2 两个守卫改动逐字判定

1. **`tests/unit/account-health/dependency-direction.test.js`**：改前断言 `graph.get(f)` deepEqual `[]`（platform 零 import）；改后为 FORBIDDEN 前缀清单（identity/account-health/attribution/library/artist-panel 五域）逐一 `startsWith` 否定断言，platform 内部与 `db.js` 放行。**不是空断言**：禁的是具体五域反向依赖，任一 platform 文件新增此类 import 即 FAIL；本轮实跑通过且 platform import 面实测仅域内＋`../../db.js`＋node 内建＋undici。放宽有语义理由（B02 起 platform 是完整域，B03 时代「零 import」断言已过时），属方案 §9.2 登记面。**判：合规**。
2. **`tests/integration/server/db.test.js` EXPECTED_TABLES**：实增 **9 行**（派单写 8，如实更正）：`platform_account/platform_credential/society_account/source_adapter/source_priority/work/work_meta/work_source/work_version`。其中 8 张与 `009_platform.sql` 的 CREATE TABLE 一一对应；`society_account` 出自 `007_society_columns.sql`（B03 侧并行迁移，非 B02 产物）。无多余表、无遗漏表（测试实跑 PASS）。**判：合规；归属 8 行 B02＋1 行 B03**。

## §3 单一权威实现抽查

- **port-pool（换口纪律）**：92(4)(5) 唯一实现＝`port-pool.js` `run()`（:254—288）；429 → `markRateLimited`（GM-196，秒数来自 Retry-After）；换口判据复用 `network-health.isLineFault`（:232，同一分类器），`switchPort` 无第二实现；`grep switchPort` 全仓仅定义＋run＋测试。**无双写**。
- **limits（参数溯源）**：`LIMITS` 冻结表逐键注释溯源 R09-PORT-01 / R09-IMAGE-SHARED-03；`7911` 全仓仅 limits.js 一处（grep 证）；`FAIRNESS_WAIT_MS` 留 port-pool 并注明 `[选择]3` 不进 limits——同一事实无两处表示。`loadConfig` 键集恰 7 项有测试断言。**无双写**。
- **refresh（轮次）**：同轮去重唯一在 refresh.js（`round` 状态＋`deduped`）；port-pool 无轮次概念，failure 无轮次概念。**无双写**。
- **failure（故障分类）**：`outcomeFromResponse` 唯一分类器，被 pixiv/danbooru/yandere/registry/network-health 五处 import 复用；4 适配器内无自写 429/超时分类（grep 证）。**无双写**。

## §4 零读者与公开面

- **ZERO_READER 0**（keys=531，实跑 PASS）。三轮整改共删 7 键，与自报一致。
- **TEST_ONLY 85 项逐路径归属**：
  - **B02 新增（31 项）**：`createAccountLogin.verifyStored`；`createDanbooruClient.fetchArtist`；`createPixivClient.fetchIllust`；`createAdapterRegistry` 8 项（getState/listStates/enable/disable/validateInstanceInput/runVerification 等）；`createMoebooruClient.fetchArtist/fetchTag`；`verifyLine.lineFault`、`pickHealthyLine.line`×2；`createPriorityResolver` 5 项；`createAvailability` 7 项；`createMetadata` 2 项；`createVersions.listByWork/getVersion`。**其中 27 项正是 §1 的 ✗/△ 集合的直接表征**——规格函数仅测试读取；fetchArtist/fetchTag/fetchIllust 属协议面待后批消费（B04/B12）。
  - **M4 已 PASS（4 项）**：`createPortPool.setExitMapping/markRateLimited/acquire/switchPort`——`run()` 生产链成立，M4 两审 PASS 不重开。
  - **B03 既有（50 项）**：identity/attribution/account-health/library/artist-panel 各仓（含 societies.js membershipOf——该文件为 B03 会话产物，非 B02 触碰）。
- **新增公开面**：`/api/platform/*` 5 端点全部有生产调用方（web api.js/e2e）；routes.js 头注「只有本批已有调用方，不为 B10/B08 预留」与实现一致。`export` 符号无「以后可能」回退分支；未发现不可达 catch、恒真守卫。
- **出网白名单**：egress-whitelist.test.js 登记 login/pixiv/yandere/danbooru/registry/network-health，与实际 httpGet 调用方吻合；http-get.js 为唯一出网点（grep 全仓无第二 fetch 路径；undici 仅 http-get import）。

## §5 承接与移交 14 条逐条判定

seq 95/96/97/98/99/100/101/102/103/104（G-CAND-101…110）＋1085/1086/1087/1088（R09-DETAIL-BG-01 及 G-CAND-108/109/110 重复登记）：

- fill.json 14 行 loc 均落「整簇移交 B05-03（seq 690—707，SR-B03 终局裁定）」＋**跨批引用三列齐全**（源 seq｜目标 seq 690—707｜最终验收证据所在批 B05-03）＋负向断言指认（scan-no-detail-shell PASS）；1085—1088 逐字双重登记指向主行；plan/ev 未动（证据只增不改）。
- 状态全部为「未实现」——按 §6.1 判定分支乙，本批对详情簇无可运行交付（b 条件不成立），**不得写待依赖**，处置正确。
- 依据成立：B02 无产品触发源（打开/离开/直通全是 B05 浏览行为），机制与触发面不可分；port-pool 的 image category 白名单显式排除 detail（`image_category_not_in_pool`，port-pool.js:191），无空壳。
- **判定：14 条均为合法移交，不是把没做的记成已做**（fill 状态恰为未实现，BATCH-TABLE T1—T7 PASS）。

## §6 port-pool 挂死根因性质判定

**判：测试序列缺陷，实现语义未改**。核据：

1. 93(5)：判据要求「>100 慢批 2 重叠**且**起始间隔 1.8s」两条件并存；实现 `eligible()`（port-pool.js:109—113）对慢批同时施加 overlap 与 interval 两约束，语义正确。原测试第二路未先推进时钟即期望授予，是把判据读成了「2 重叠豁免间隔」——测试构造错误。
2. 94(2)/(3)/(5)：`arbitrate()` 只在槽释放/资格恢复时运行（:136,159），原测试「先释放后入队」无法表达仲裁序——测试时序构造错误，非实现缺陷。
3. cancel 路径：`acquire.cancel` 仅对在队任务生效、已授予经 `release()` 收口（:203—213），实现自洽；测试补 `await assert.rejects` 与拒绝处理器属测试卫生修复。
4. 本轮实跑：port-pool 单元 25＋集成 6 全绿，无 unhandledRejection。M4 已两审 PASS，本轮不重开其判定面。

**不存在「实现被改成迁就测试」的情形**。

## §7 阻断清单

| # | 文件:行 | 问题 | 必须怎么改 | 可复跑命令 |
|---|---|---|---|---|
| 1 | 方案卷一 §1.1 模块表「调用方」列；construction-report.md §10.1；方案卷三 §9.3 | **10 条 seq 的乙义务整体缺生产调用链（60/76/88/595/598/604/609/610/611/613），另 7 条部分缺链（65/603/608/1036/1090/1091/1094）**。`priority.js/registry.js/metadata.js/availability.js` 全仓无生产 import；refresh/backfill 的 revisit 流不写 metadata。报告「56 条逐条落地」与方案模块表所列调用方与代码实况不符；按 §6.1 判定分支乙，这些行收口记账**不得判已实现**（待依赖三条件的 b 不成立，只能「未实现」＋跨批引用三列登记，消费批＝B04 抓取再访问/B05 展示回退/B10 设置界面/B12 匹配） | 主控/执行：①按判定分支 D 逐行重判（甲支缺席证明照录，乙支改「未实现」＋三列登记，写明承接批与依赖点原文）；②修正报告 §10.1 与方案 §9.3 的「56 已实现」计数与表述；③方案卷一 §1.1 调用方列更正为实际/承接批。**代码不要求补接线**——补接线须等消费批，现在接反而违第 4 项（如 P 目录响应无 tags，backfill 现在调 applyVisit 只能写空） | `grep -rn "createPriorityResolver\|createAvailability\|createMetadata\|createAdapterRegistry" src/server --include=*.js`（除定义文件 0 命中）；`node tools/verify-batch-table.mjs B02` |
| 2 | tests/integration/platform/refresh.test.js:148—150 | **全量 gate 不可稳定复现**：首跑 `npm test` 515 中 1 fail（`594 绑定完成回调` 用例，`backfillSummary.total` 读 null）——:148 固定 `setTimeout 30ms` 等 onBound 异步链，全量负载下不够；单文件复跑两连 8/8 pass，第二跑全量 515/515。自报「515/515」非确定性成立。归属 B02 `tests/`，按派单口径阻断 | 把固定 sleep 换成条件等待（轮询 `backfillSummary !== null` 至上限，如 2s，超时显式 fail），删「碰运气」时序；改后全量连跑 ≥3 次 515/515 | `npm test`（连跑 3 次）；`node --test tests/integration/platform/refresh.test.js` |

整改只涉测试文件与方案/报告文字及账目判定口径，不触产品代码语义；整改后按内容层变更规则回一审。

## §8 观察项

1. `main.js` `publishLoginFact` 为空函数、`setRecoveryConsumer((event) => event)` 为恒等——均为方案 §1.3/§3.2 登记的注入位（消费面 B08/B06），有注释指认，不算第 4 项违规；收口时确认接缝登记仍在。
2. `fetchAccountRecords` 的 Y/K 分支当前无可达生产触发源（Y 无登录入口、K 无账号），属协议面预置供后批——与 §4 TEST_ONLY 归属一致，随消费批验收。
3. EXPECTED_TABLES 实增 9 行而非 8（1 行 society_account 属 B03 迁移），派单数字与实况有出入，已如实记。
4. 方案卷三 §7 接缝表对 **metadata 写路径（604/609/613 的「正常抓取再访问」触发）与 availability 消费（595/608 正向触发）未登记接缝行**，是阻断 1 之所以能成立的登记缺口，整改时应一并补三列。
5. `candidates/` 下 r3/r4/r5 旧卷按历轮派单允许暂留，不属本轮清理对象。
6. 集成平台用例实测 49/49（与 §11 声明一致）；抽跑 4 行（行 1—4 accounts+row13、行 5—9 adapters+network-health、行 10 port-pool、m7-negatives+limits）全绿。

## §9 结论边界

- 本轮**只判 B02 代码层**，PASS/FAIL 不代表 B02 账目收口：勾选表工作副本勾满才是收口（`fill.json` 当前 70 行「未实现」待二审 PASS 后记账，届时必须按阻断 1 的判定分支 D 口径执行，不得沿用「56 已实现」）。
- M4（port-pool/limits）两审 PASS 面未重开，本轮仅确认其根因声明性质（§6）与单一实现（§3）。
- B03 账目、`artifacts/acceptance/`、B03 迁移（007/008）变动不属本轮对象。
- 代码层质量本身（模块化、单一实现、零读者、修改空间、无测试后门）本轮核查未发现阻断；**FAIL 仅由阻断 1（功能完整声明不成立）与阻断 2（gate 不稳定）构成**，两项整改均不要求改产品语义。