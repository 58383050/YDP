# split20k-plan — 7 个超 20 KB 文件按功能拆分方案（施工记录版）

判据 = 项目最高要求五项（AGENTS.md 顶部原文，本方案逐条遵守；每项改法的自证见 `split20k-report.md`）。

拆分依据：用户 2026-11-10 裁定（单文件 20 KB 上限＝最高要求 2 的机检；唯一解＝按功能拆分）＋主控派单（拆分边界建议）。本文按实际施工结果登记：原文件 → 新文件 → 一句职责 → 迁出行区间（原文件行号）→ 拆分后字节。所有新文件与 7 个原文件均 ≤ 20000 B。

## 1. `src/server/attribution/review.js`（28471 B → 16514 B）

| 新文件 | 一句职责 | 迁出行区间 | 字节 |
|---|---|---:|---:|
| `src/server/attribution/confirm.js` | 确认类结论（verdict=confirm）各 kind 的写入体：确认即绑定、账号级继承、relink 快照、495 闸门、497 封印 | L29（OPERATOR）、L32-41（sha256Of/latestRepairPlan）、L48-60（numericSubjectPid/assertNotGated）、L156-338（applyConfirm 各 case 写入体） | 11243 |
| `src/server/attribution/transfer.js` | 审核台账导入导出（493 plan(3)/492 plan(5)/498 plan(2)）：exportRecords 返回形状即导入文件契约的两端 | L467-525（exportRecords/importRecords） | 3312 |

留在 review.js：受理（receiveItem）、结论分派（applyDecision + kind→写入逻辑 switch）、撤销（undoDecision）、repairApproval 读面/回执、listView/editNote。

**为何不是为拆而拆**：confirm.js 是「结论写入面」这一既有职责（原文件头 L2 即列明「结论应用」与受理/撤销并列），transfer.js 是「文件契约两端」（原注释明写「本返回对象即导入文件契约」）；两者都可独立对照服务端契约测试。

**与派单的两处偏差（书面说明）**：
1. **未抽 reversal.js**：review.js 迁出 confirm 写入体与导入导出后为 16514 B，已达标；再抽撤销簇即「为拆而拆」（约束 4），不抽。
2. **kind 分派 switch 留在 review.js，confirm.js 导出各 kind 写入体函数（confirmWorkOwner/confirmArtistLabel/confirmSourceLink/confirmAccountBinding/confirmSocietyRuling/confirmFileRepair）**：派单建议整块迁 applyConfirm，但 `tests/unit/attribution/dependency-direction.test.js:71-75` 机检「`'work_owner_pending'` 字面量只允许出现在 review.js（kind 枚举单一表示）」，该测试不在本单可改清单且派单禁止改断言——applyConfirm 的 case 标签必然携带 kind 字面量，故分派点留在 KINDS 权威同文件，写入体迁出。此结构不产生第二份 kind 表示，且「分派与枚举同文件」语义更紧。

依赖方向：review.js → confirm.js / transfer.js（单向注入 KINDS/changed/nowIso/repo）；confirm/transfer 不 import review.js，无环。

## 2. `tests/integration/attribution/decisions.test.js`（28223 B → 删除，21 例逐字迁入 4 文件）

| 新文件 | 一句职责 | 迁出用例（原行号） | 字节 |
|---|---|---|---:|
| `_decide-helpers.js` | receive/decide 共用调用（真实 API #2/#4），四个用例文件共用一份 | L8-16 | 678 |
| `decisions-confirm.test.js` | 确认/绑定/身份继承/单页范围/备注（结论应用簇） | L18,35,99,120,153,191,256,369（473/481/484/485/487/489/473·496/496·495） | 9426 |
| `decisions-correct.test.js` | 纠错建链/取消错属/争议/解除 | L50,76,134,171（482/483/486/488） | 7004 |
| `decisions-gate.test.js` | 闸门、冲突暂停、人工解除、人工裁决关闭、暂不处理 | L303,322,343,398,418（495·482/488·495/495/494/495） | 7625 |
| `decisions-undo.test.js` | 撤销真实恢复/账号解绑/作用范围完整/结论统一事务回滚 | L209,243,268,283（492×2/482·492/492·493） | 5967 |

**偏差说明**：① 485（空白备注）不在派单四组清单内，归入 confirm 文件——它走端点 #4 的 other_note 分支，属结论应用语义；② 原文件 L6 的 `writeBinding` 导入在原文件中已无使用方，拆分按「迁移即使用」处理，不复制无使用导入到新文件；③ 用例文本与断言逐字保留（含注释），相对顺序在各文件内保持原序。

## 3. `src/web/artist-panel/ArtistPanel.vue`（26590 B → 18700 B）

| 新文件 | 一句职责 | 迁出行区间 | 字节 |
|---|---|---:|---:|
| `panel-model.js` | 行数据派生与筛选/分组纯函数（无 Vue/DOM/网络依赖，可在 node --test 下执行） | L129-142（asHttpUrl/UID_QUERY）、L180-235 纯体（searchIds/exceptionIds/filteredArtists/sortedArtists/entries）、L255-263（popoverEntry）、L421-434（uidMatchIds）、L610-622 纯核（nextExceptionTarget） | 5122 |
| `PanelList.vue` | 列表结果区渲染与滚动几何：滚动容器测量（seq 122）、方向显隐上报（506）、按画师 ID 定位（513）、会话态滚动恢复（§6.4），通知/回执/候选区/空态/快滑轨随滚动容器 | 模板 L36-92；script 中 measure/onScroll/scrollTo/scrollToArtist/updateFirstVisibleName（L557-604）；style L662-708 | 7361 |

**为何不是为拆而拆**：panel-model 即派单指名的「行数据派生与筛选/分组」纯逻辑（落实「领域可脱离 UI 测试」）；PanelList 是派单指名的「模板中独立性强的区块」抽子组件——滚动容器与其附属浮层元素是一个连续模板块，滚动几何是原文件既有分节注释明写的独立职责（「---- 滚动 / 显隐 / 几何（seq 122/506/513）----」）。副产品：原名两处重复的名称比较器合并为 sortRows 一处（第 5 项改进，语义不变）。

补极小单测 `tests/unit/web/artist-panel-model.test.js`（2523 B）：只证明纯函数可在无 DOM 环境加载执行，不加业务断言（业务由 tests/e2e/artist-panel/ 承载）。

**偏差说明**：cssVars（tokens 映射）留在组件——panel-model 保持零 JSON 导入，node --test 无法解析裸 JSON 导入，tokens 是 UI 值不是领域逻辑。

## 4. `tests/unit/platform/port-pool.test.js`（25027 B → 删除，实有 27 例逐字迁入 4 文件）

| 新文件 | 一句职责 | 迁出用例（原行号） | 字节 |
|---|---|---|---:|
| `port-pool-helpers.js` | fakeClock/FULL/qualifyAll/image/ajax/granted 共用夹具，一份表示 | L8-38 | 1246 |
| `port-pool-eligibility.test.js` | 候选上限/可用退化/四类流量/六项资格/禁跨账号/出口隔离/821(3) 冷却 | L42,49,74,82,100,117,134,144,240 | 7121 |
| `port-pool-switch.test.js` | 换口链/不凑数/D2 run 真实换口/429 不换口/调度面枚举/耗尽留置 | L163,183,209,227,267,280 | 5919 |
| `port-pool-slots.test.js` | 槽语义/24 上界/详情例外/旧 2 槽废止/图片与 Ajax 慢批间隔 | L305,325,335,357,384,410 | 6499 |
| `port-pool-dispatch.test.js` | 仲裁：预览优先/下载防饿死/前台高于后台/只仲裁新释放槽/阈值内置/release 收口 | L446,461,494,517,539,558 | 6540 |

**偏差说明**：派单写「29 例」，原文件实有 27 例（test() 计数），按实有数拆；821(3) 按派单归 eligibility、92(5) 归 switch，其余按 seq 归簇。用例文本与断言逐字保留。

## 5. `tests/e2e/review-workbench.spec.js`（24699 B → 删除，17 例逐字迁入 3 spec）

| 新文件 | 一句职责 | 迁出用例（原行号） | 字节 |
|---|---|---|---:|
| `fixtures/workbench-seed.js` | 工作台三 spec 共用的 beforeAll 种子构造（真实端点建种子，一份表示） | L9-45（beforeAll/afterAll 种子块） | 2005 |
| `review-workbench-list.spec.js` | 列表/计数/筛选/备注/结论即存/撤销/主题复用/深链定位/review-changed 重取 | L47,87,109,118,125,136,230 | 8927 |
| `review-workbench-decide.spec.js` | AI 闸门、来源链接与 UID、空确认拒绝、真实参数提交、批准预览 | L151,174,202,213,242 | 8482 |
| `review-workbench-failure.spec.js` | 网络失败/坏响应结果未知/明暗成对/导出导入 round-trip/坏响应导入 | L279,298,320,335,349 | 8035 |

**为何不是为拆而拆**：按交互面分簇即派单给定边界；种子块若在三个 spec 各抄一份即违反约束 6，故抽为新 fixture（新增文件，`proof.js`/`m3-env.js` 既有夹具零改动——约束 8）。每个 spec 有独立 `startM3Env()`（临时库 mkdtemp＋listenFree 空闲端口，天然多实例），文件内用例相对原序保持，跨文件无共享可变态。

## 6. `src/web/review/ReviewItem.vue`（21050 B → 18545 B，最小改动）

| 新文件 | 一句职责 | 迁出行区间 | 字节 |
|---|---|---:|---:|
| `item-model.js` | 单卡片派生与判定纯函数：kind 展示分组、参数组映射、撤销/执行可见性、结论 payload 组装 | L128-144（KIND_BADGE/KIND_PARAMS）、L171-195（statusLabel/canUndo/canRepair）、L208-235（buildPayload） | 3701 |

**为何不是为拆而拆**：即派单「纯派生/校验抽 item-model.js，组件只保留渲染与事件接线」；只超 1050 B，抽净派生/判定后达标，**不拆子组件**（再拆即超出职责边界的纯搬运）。

## 7. `tests/integration/platform/refresh.test.js`（20060 B → 12836 B，最小改动）

| 新文件 | 一句职责 | 迁出行区间 | 字节 |
|---|---|---:|---:|
| `_refresh-helpers.js` | stubPool/loginAndWait/setup/profileAllRequests 共用夹具，主文件与 D4/D5 文件共用 | L23-59（stubPool/loginAndWait）、L61-119（setup/profileAllRequests） | 5098 |
| `refresh-verify.test.js` | D4 启动核验枚举画师账号、D5 无可用端口事实落可读载体 | L335-397（D4/D5 两用例） | 4095 |

**偏差说明**：profileAllRequests 除 D4 外主文件四个用例也在用，属共用夹具一并入 helpers（若留在主文件再导出即循环依赖）。

## 汇总

- 7 个原文件全部 ≤ 20000 B（其中 3 个测试文件按拆分实质删除，用例逐字迁入新文件）。
- 新增 18 个文件（含 1 个极小单测）全部 ≤ 20000 B，最大 11243 B（confirm.js）。
- 无新依赖；`package.json` 未动；`.git/hooks/pre-commit`、`artifacts/acceptance/*`、`artifacts/B03/` 既有账目未动。
