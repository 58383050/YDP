# CLOSING-32 · 账号主页探活生产接线（执行席报告）

范围：B03 剩余 Grill 项中「账号主页探活生产接线」一组，共 **22 个 seq**
（145、146、148—153、155—160、163—171；其中 145 为派单后补充的「待依赖」行）。
判据＝项目最高要求五项；本报告末尾逐条表态第 2—5 项。

**结论：22/22 闭合，未闭合 0。** 本组新增用例 26 条全绿；账号健康域既有用例 122 条回归全绿。
全仓串行套件的数字与两处**不在本组改动面内**的失败见 §6.3（如实列出，不假称全绿）。

---

## 1. 共同根因与修法

gap-scan 原文：`createProbeRunner` 只在 `account-health/routes.js` 构造，`runProbe`/`deliverResult`
全 src 无生产调用方；`probe-verdict.js` 的 `classifyObservation`、`human-actions.js` 的
`autoCheckPaused`/`applyProbeResult` 因此生产调用链为 0。

修法＝接一条**真实生产调度链**，不新写第二套判定：

```
main.js:446  health ──▶ startup-jobs.js:41  health.startProbeScheduler()
                                   │
                    routes.js:20  createProbeScheduler({ repo, runner, accountsOf: identityAccounts, clock })
                                   │
             scheduler.js:13 runDue() ──▶ runner.runProbe(account, { nowMs, catchup })
                                   │                 │
                    probe-verdict.classifyObservation（既有，唯一分类点）
                                   │                 └─▶ human-actions.applyProbeResult（既有，版本/计划唯一实现点）
                                   └─▶ 结果写回 repo / faults / publish（既有）
```

调度判定本身（到点、补检、档位）全部落在既有 `probe-plan.js`；本组只新增「哪些账号到点、多久巡一次」
与两处既有函数的消费参数（`ctx.catchup`、`checkArchivedAccounts` 冷却门）。

## 2. 改动清单（真实文件:行）

| 文件 | 改动 |
|---|---|
| `src/server/account-health/scheduler.js`（新建，52 行） | `createProbeScheduler`（:6）；`runDue` 到点/停用过滤/补检判定（:13、:19、:21）；`start` 立即补检＋`setInterval`＋`unref`（:39-44）；`stop`（:46）；`@state-holder account-health-probe-scheduler`（:8） |
| `src/server/account-health/probe-runner.js` | 补检按总时长重排（:46-56）；`runProbe` 把 `ctx.catchup` 传入 `deliverResult`（:108）；`checkArchivedAccounts` 发请求前的冷却门（:130-135） |
| `src/server/account-health/probe-plan.js` | `initialPlan` 增加持久事实 `disabledAt`（:45，注释 :35） |
| `src/server/account-health/repository.js` | `emptyPlan` 增加 `disabledAt: 0`（:19；清单外改动，理由见 §5.2） |
| `src/server/account-health/routes.js` | 装配调度器（:20）；导出 `runDueProbes`/`startProbeScheduler`（:72-73）；`POST /api/account-health/probe-due`（:92-97） |
| `src/server/wiring/startup-jobs.js` | 接收 `health`（:27）；启动链调用 `health.startProbeScheduler()`（:41） |
| `src/server/main.js` | `startStartupJobs({ ..., health })`（:446） |

生产调用方：`startup-jobs.js:41`（定时器周期调用）与 `routes.js:96`（HTTP 触发面）都调用
`runDue` 这一处实现，没有第二个调度实现。

## 3. seq 对照表

红态统一说明：写实现前同组命令 `node --test <本组 22 文件>` 得到 `tests 24 / pass 1 / fail 23`，
主要红态是 `ERR_MODULE_NOT_FOUND: .../account-health/scheduler.js` 与
`TypeError: health.runDueProbes is not a function`（完整摘要见
`artifacts/closing-32/red-account-health.log`，原文 `artifacts/closing-32/_red-raw.txt`）。

| seq | 规则ID | 实现位置（文件:行） | 用例文件（test 起始行） | 红态输出摘要 | 绿态 |
|---|---|---|---|---|---|
| 145 | G-CAND-152 | `scheduler.js:39`（真实定时入口）＋`startup-jobs.js:41`（生产启动）＋`probe-plan.js:36-45`（1/2/4 月节点）；按钮隐藏数据面 `routes.js:116`（record.state）＋`src/web/artist-panel/SourceButtons.vue:152-154` | `tests/integration/b03/145-disable-hide-and-restore.test.mjs:24` | `ERR_MODULE_NOT_FOUND scheduler.js` | PASS |
| 146 | G-CAND-153 | `scheduler.js:13-25`（到点只探一次）、`probe-plan.js:74-89`（档位推进）、`routes.js:92-97`（触发面） | `146-probe-cadence.test.mjs:38`（节奏）、`:76`（start 立即补检）、`:97`（POST probe-due） | `ERR_MODULE_NOT_FOUND scheduler.js` | PASS×3 |
| 148 | G-CAND-155 | `probe-runner.js:84`（url 由已保存 platform/accountUid 构造）、`scheduler.js:22-25`（只传已保存身份三字段） | `148-same-saved-homepage.test.mjs:20` | `TypeError: health.runDueProbes is not a function` | PASS |
| 149 | G-CAND-156 | `probe-verdict.js:13`（403/429→uncertain）、`probe-plan.js:74-77`（不推进阶段、7 天）、`probe-runner.js:65`（不确定不建故障） | `149-uncertain-keeps-stage.test.mjs:19` | 同上 | PASS |
| 150 | G-CAND-157 | `scheduler.js:21`（补检判定）、`probe-runner.js:46-56`（按总时长重排）、`probe-plan.js:61-70` | `150-offline-single-catchup.test.mjs:20` | 同上 | PASS |
| 151 | G-CAND-158 | `probe-plan.js:76`（`max(Retry-After, 7d)`）、`probe-runner.js:84`（`parseRetryAfterMs`） | `151-retry-after-weekly.test.mjs:23`（3600s）、`:39`（30d） | 同上 | PASS×2 |
| 152 | G-CAND-159 | `probe-verdict.js:19-22`（可信主页 404/410）、`probe-runner.js:61-63`（recordTrusted404） | `152-trusted-homepage-404.test.mjs:20` | 同上 | PASS |
| 153 | G-CAND-160 | `probe-plan.js:49-57`（`stageForElapsed`）、`:61-70`（`planAfterCatchup`）、`probe-runner.js:46-56` | `153-catchup-stage-by-total.test.mjs:20` | 同上 | PASS |
| 155 | G-CAND-162 | `probe-verdict.js:15`（跨域→uncertain）、`platform/profile.js:55-77`（同源解析） | `155-same-domain-redirect.test.mjs:23`（同域）、`:40`（跨域） | 同上 | PASS×2 |
| 156 | G-CAND-163 | `probe-verdict.js:33-41`（最终 URL 账号标识＋主页结构） | `156-final-url-identity.test.mjs:20` | 同上 | PASS |
| 157 | G-CAND-164 | `probe-verdict.js:56-58`（`usableSession`） | `157-requires-login-no-session.test.mjs:19` | 同上 | PASS |
| 158 | G-CAND-165 | `platform/profile.js:10-16`（P→`/users/<uid>`，Y/D 用自身通用形态）、`probe-verdict.js:45`、`scheduler.js:22-25` | `tests/unit/b03/158-platform-homepage-url.test.mjs:32` | `TypeError: health.runDueProbes is not a function` | PASS |
| 159 | G-CAND-166 | `human-actions.js:54-69`（版本不一致作废）、`probe-runner.js:37-43`（只留审计）、`scheduler.js:13`（生产发起在途请求） | `159-inflight-natural-end.test.mjs:59` | 同上 | PASS |
| 160 | G-CAND-167 | `faults.js:53-66`（审计 detail：账号关联＋原因＋版本）、`probe-runner.js:37-43` | `160-voided-audit-record.test.mjs:41` | 同上 | PASS |
| 163 | G-CAND-170 | `routes.js:130-133`（人工正常只解决本次主页故障）、`repository.js:98-111`（resolved→open 复发）、`probe-runner.js:61-63` | `163-reopen-after-resolve.test.mjs:24` | 同上 | PASS |
| 164 | G-CAND-172 | `human-actions.js:7-19`（新停用推进版本、重置计划）、`:54-69`（旧恢复结果作废）、`probe-runner.js:37-43` | `164-new-disable-wins.test.mjs:41` | 同上 | PASS |
| 165 | G-CAND-173 | `probe-runner.js:58-60`（`recoverByProbe`＋只 `resolveIssue` 本次主页故障）、`human-actions.js:85-89` | `165-success-restores-button.test.mjs:20` | 同上 | PASS |
| 166 | G-CAND-174 | `faults.js:24-38`（同一共享 ID 归并＋逐次事件）、`repository.js:74-128`（落账）、`probe-runner.js:61-63` | `166-merge-single-todo.test.mjs:20` | 同上 | PASS |
| 167 | G-CAND-175 | `human-actions.js:94-96`（`autoCheckPaused`）、`probe-plan.js:93-95`（`withinCooldown`）、`probe-runner.js:80` | `167-cooldown-gate.test.mjs:21` | 同上 | PASS |
| 168 | G-CAND-176 | `probe-runner.js:37-43`（作废即返回，只落审计）、`human-actions.js:55-69` | `168-late-result-voided.test.mjs:41` | 同上 | PASS |
| 169 | G-CAND-177 | `probe-plan.js:91-95`（系统时间差）、`probe-runner.js:80` | `169-cooldown-system-time.test.mjs:22` | 见 §5.4（改动前即绿） | PASS |
| 171 | G-CAND-179 | `probe-runner.js:130-135`（归档复查同一道门）、`scheduler.js:19`（只探停用账号，不扩散） | `171-cooldown-all-checks.test.mjs:21` | `TypeError: health.runDueProbes is not a function` | PASS |

## 4. 待依赖复核（seq 145 → G-CAND-152）

- 原状态：`待依赖`，缺口原文「人工停用隐藏按钮及人工恢复可跑。自动探活重入及 1/2/4 月节奏没有
  覆盖到真实定时入口」。
- 依赖 B04 已收口依据：`AGENTS.md` §7.2 与 `artifacts/B04/m6-stage1-closeout.md`——B04 账目 315 行
  ＝259 已实现／50 待依赖／6 未实现，全量二审 r5 `PASS/0` 收口。145 缺的正是「B04 已收口的
  定时/启动面」对「停用账号主页探活」的消费，属接线缺失而非新判定。
- 本组给出的可运行证据：`145-disable-hide-and-restore.test.mjs:24`
  ① 人工停用后 `health.state === 'disabled'`（按钮隐藏的数据面）＋ `SourceButtons.vue:152-154`
  的 `visibleAccounts` 过滤（结构断言）；
  ② `createProbeScheduler().start()`（生产同一入口）在 `initialPlan` 的 30 天节点触发一次探活，
  再按 60 天、120 天推进（`stage 1→2`，`nextDueAt` 逐档）；
  ③ 人工恢复只发一次 `panel-changed`（`detail.change === 'normal'`），无额外提示，旧停用轮询停止。

## 5. 与派单设计的偏差与说明（逐条给理由）

**5.1 未新增 `stopProbeScheduler` 导出。** 派单建议 `routes.js` 返回 `stopProbeScheduler`。本项目既有
启动作业（`download.start()`、`backupDomain.daily.start()`、`startCacheMaintenance`）都没有配对
stop，`main.js` 也没有关闭流程；单独给调度器暴露 stop 会成为**无生产调用方**的公开面（第 4 项）。
改为 `start()` 返回 `{ stop, first }`：生产只调 `start()` 并忽略返回值，测试在 `t.after` 调用
`stop` 清理定时器，`first` 用于断言「启动即补检」。
**5.2 `repository.js` 的 `emptyPlan` 增加 `disabledAt: 0`。** 派单允许「只加 `disabledAt: 0`」。
理由：计划形状本来就由 `emptyPlan` 声明（`getRecord` 用它兜底合并），`disabledAt` 若不进这里，
旧库中已停用行的计划就没有该键；补检时 `catchupDoneMs - undefined` 得 `NaN`，`stageForElapsed(NaN)`
会静默落回第 0 档（等价于「从 30 天重启」）。加 `0` 后这类行的语义是「早已停用」，按总时长落到
4 个月档，不再回落短间隔。副作用：这类旧行的 `stage` 计数器会是一个大数（`stageForElapsed` 按
已过间隔数计数），但 `stageIntervalMs` 只取前 3 档，行为正确。
**5.3 seq 150 用「停用 100 天」而非派单建议的 40 天。** 40 天只错过 1 个节点，无法区分「只补检
一次」与「每个过期节点补一次」；100 天跨过 30 天与 90 天两个节点，一次 `runDue` 只发 1 个请求才
具区分力（用例同时断言 `stage=2`、`anchorAt=补检时点`、`nextDueAt=补检时点+120 天`）。
**5.4 seq 169 红态为绿，如实说明。** 24 小时保护门（`autoCheckPaused`→`withinCooldown`）与持久
`normalSince` 在改动前已实现，缺的只是生产调用方；169 的红态因此不体现在它自己的用例上，而由
同组 167/171/145 的 `runDueProbes` 缺失证伪。169 用例仍作为该 seq 的绿态证据（持久时刻读回、
24 小时边界 `-1ms` 仍暂停／`+0` 恢复、系统时间跳跃立即生效）。
**5.5 159/160/164/168 的「在途」构造。** 用注入 `fetchGet` 卡住响应（真实 socket 无法可靠制造
「人工处置先到、响应后到」），但调用链仍是生产链
`runDueProbes → runner.runProbe → classifyObservation → deliverResult`，没有直接调
`deliverResult` 或纯函数。`_fixture.js` 未被修改。
**5.6 145 的按钮隐藏未做 vm 级渲染断言。** `SourceButtons.vue` 含 `export function sourceLabels`，
现有 SFC 装载器（`tests/unit/web/_notification-sfc.js` 的 `loadSfc` 用 `Function` 装载脚本）无法装载
该文件（实测 `Unexpected token 'export'`），且装载器与 SFC 均不在本组可改范围。改用双证：服务端
`health.state === 'disabled'`（面板读取面 `query.js` 的 `health.state` 来源）＋ SFC 中
`v-for="item in visibleAccounts"` 与 `filter((v) => v.state !== 'disabled')` 的结构断言。
**5.7 每个 seq 只断言本 seq 义务。** 167 与 169 同用保护门但断言面不同（167＝门存在且调度器不发
专门核验；169＝时间差来源与边界精度）；159/160/164/168 同属「作废」族但分别断言「自然结束不影响
账号」「审计可核查且不冒充 404」「新停用优先、计划不删」「只留审计、无其它副作用」。

## 6. 门禁运行记录（真实命令与输出）

### 6.1 本组用例（绿态）

```
$files = (tests/integration/b03 下 145/146/148-153/155-160/163-171 共 21 个) + tests/unit/b03/158-platform-homepage-url.test.mjs
node --test $files
ℹ tests 26
ℹ pass 26
ℹ fail 0
```

### 6.2 账号健康域回归

```
node --test (tests/unit/account-health/*.test.js) (tests/integration/account-health/*.test.js)
ℹ tests 122
ℹ pass 122
ℹ fail 0
```

### 6.3 全仓串行套件

GATE_PLACEHOLDER（由主控统一跑一次权威门禁后回填：多席并发跑全量会争端口/CPU，本席不自行宣称全仓数字）。

本席为定位回归而启动的一次局部全量运行（已按主控指令中止，未作为证据）观察到两处失败，
**均在本组改动面之外**，如实挂账交主控裁定：

- `tests/integration/b12/831-*`（短链跨域/跳转环）——导入面是 `platform/short-link` 与 identify 链；
- `tests/integration/b12/835-declared-uid-conflict.test.mjs`——单文件隔离运行仍失败，
  断言 `'ok' !== 'uncertain'`（第 56 行），导入面是 `identity/_fixture` + `_identify-harness`，
  不含本组任何文件。

本组自己的回归面（§6.1、§6.2）全绿。

### 6.4 单文件体积（>20000 B）

```
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and 扩展名匹配 ... }
src\web\review\ReviewItem.vue  21997
```

`ReviewItem.vue` 不在本组可改清单内，本组未创建/未修改该文件；本组新增与改动的 7 个文件均
< 20000 B（`scheduler.js` 2.6 KB、`probe-runner.js` 8.9 KB、`routes.js` 8.5 KB、`probe-plan.js` 4.4 KB、
`repository.js` 6.7 KB、`startup-jobs.js` 2.9 KB、`main.js` 19.8 KB 未变长超限）。该超限项按派单
「其余一律只读」不得由本组处理，交主控裁定归属。

## 7. 最高要求第 2—5 项表态

**第 2 项（模块化）——不违反。**
① 依赖单向：新增 `scheduler.js` 只 import `probe-plan.js`（同域），依赖面是注入的
`repo`/`runner`/`accountsOf`/`clock` 四个函数签名，不读对方内部字段，也不 import UI/DB。
`routes.js` 是唯一装配点，`main.js` 只注入 `health`。域仍可脱离 UI 测试（本组 21 个 integration
用例不经任何前端代码）。
② 单一职责：`scheduler.js` 的全部输出（traces、定时器生命周期）只归属「停用账号到点探活」这一个
问题——移走该问题，`runDue`/`start`/`stop` 与 `routes.js` 的 `probe-due` 全部一起失效；它不含
分类、时间算法、状态写回（分别留在 `probe-verdict`/`probe-plan`/`probe-runner`）。
③ 组合优先于继承：新增代码无 `extends`，全部函数注入＋组合根装配。
④ 状态纪律：唯一新增可变状态是 `scheduler.js:8` 的定时器句柄，已用
`// @state-holder account-health-probe-scheduler` 登记，唯一读写方在本工厂闭包；其余为纯函数或
既有已登记持有者。
⑤ 单文件上限：本组 7 个文件均 < 20000 B（§6.4）。

**第 3 项（禁止补丁套补丁）——不违反。** 没有新增第二套判定：到点/档位/7 天/冷却仍只由
`probe-plan.js` 与 `human-actions.js` 计算；本组只是给既有 `runProbe`/`deliverResult` 补一个
消费参数（`ctx.catchup`），并新增唯一一处调度实现。没有覆写、旁路、兼容层，也没有后置迁移修缮
基线（`disabledAt` 是计划形状的正式字段，不是迁移补丁）。

**第 4 项（禁止给不存在的东西加判定）——不违反。** `runDue` 只处理
`state === 'disabled' && nextDueAt > 0 && nextDueAt <= at`（不存在「其他状态也探」的分支）；
`planAfterCatchup` 覆盖只在 `verdict === 'still_not_recovered' && ctx.catchup` 时发生；
`checkArchivedAccounts` 的冷却门是 171 要求的同一道门（不是重复校验：`runProbe` 与归档复查是两条
不同入口）。没有为「以后可能」写回退，也没有不可达分支。`start()` 返回的 `first`/`stop` 有真实
调用方（测试的 `t.after` 与断言），不是无调用方公开面。

**第 5 项（留下良好修改空间）——不违反。** 改探活节奏/档位/补检只动 `probe-plan.js`；改「谁到点」
只动 `scheduler.js`；改请求与写回只动 `probe-runner.js`；三者互不牵连。同一事实只有一处表示：
「停用以来总时长」＝`plan.disabledAt`（一处持久事实），「到点」＝`plan.nextDueAt`，
「冷却」＝`plan.normalSince`＋`withinCooldown`；本组没有把计划字段复制到第二处。

## 8. 未闭合项

无。
