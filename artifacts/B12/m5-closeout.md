# B12 M5 收口登记

日期：2026-12-01　范围：`SEQ=946,960,857`（PF-118、FS012、PF-029）
主题：R-05／R-06 作品级状态机、现行来源面 G 缺席守卫、补源暂缓不影响抓取守卫

**结论：`M5_CLOSEOUT: PASS`** —— 二审 r3 `B12_M5_R4_SECOND_END: closed=2/2 fail=1 warn=0`，F-01／F-02 闭合（连同 r2 闭合的 F-03／F-04／F-05 及 960／857 全部闭环），新增 F-06 按 `REVIEW.md` §4.4／§5 分诊为非阻断观察。

## 一、审核链

| 轮次 | 席位 | 结论 |
| --- | --- | --- |
| 施工 r1 | codeg 编码+审核组 | `artifacts/B12/m5-r1.md`，`seq=3/3 gate=PASS` |
| 一审 r1 | codeg 编码+审核组 | `B12_M5_FIRST_END: closed=7/9 fail=2 warn=3`（F-01 P envelope、F-02 D 缺失臂） |
| 整改 r2 | codeg 编码+审核组 | `artifacts/B12/m5-r2.md`，`seq=3/3 gate=PASS` |
| 一审 r2 | codeg 编码+审核组 | `B12_M5_R2_FIRST_END: closed=2/2 fail=0 warn=3` |
| 二审 r1 | codex/gpt-6.2-sol (xhigh) | `B12_M5_SECOND_END: closed=4/9 fail=5 warn=0`（960/857 通过；946 检出 F-01—F-05） |
| 整改 r3 | codeg 编码+审核组 | `artifacts/B12/m5-r3.md`，`seq=3/3 gate=PASS` |
| 一审 r3 | codeg 编码+审核组 | `B12_M5_R3_FIRST_END: closed=5/5 fail=0 warn=3` |
| 二审 r2 | codex/gpt-6.2-sol (xhigh) | `B12_M5_R3_SECOND_END: closed=3/5 fail=2 warn=0`（F-03/F-04/F-05 关闭，余 F-01/F-02） |
| 整改 r4 | codeg 编码+审核组 | `artifacts/B12/m5-r4.md`，`seq=3/3 gate=PASS` |
| 一审 r4 | codeg 编码+审核组 | `B12_M5_R4_FIRST_END: closed=2/2 fail=0 warn=2` |
| 二审 r3 | codex/gpt-6.2-sol (xhigh) | `B12_M5_R4_SECOND_END: closed=2/2 fail=1 warn=0`（F-01/F-02 关闭；F-06 判观察） |

## 二、交付内容

- **seq 946（PF-118，B12-DEBT-10）**：
  - 新增 `src/server/platform/works/work-status.js`（11432 B）：作品级三态状态机（`createWorkExistenceProbe`、`createWorkProbeWithPort`、`createWorkStatus`），支持 P 真实 envelope（严格 `sameId(id|illustId)`）、Y `200+[]`、D `200+[]` → `/posts/<id>.json` 404+`RecordNotFound`；仅在同时段 15 分钟窗口内存在同账号真实成功事实且多口一致时写入 `unavailable_confirmed`。
  - `src/server/platform/port-pool.js`：新增运行内成功记录 `successLog` / `hasSuccessSince`、按 `accountUid` 过滤 `existencePorts`/`acquire`、以及作品级与画师级共用的 `orderExistencePorts`（原口始终置首并去重）。
  - `src/server/download/card-resolver.js`、`src/server/wiring/download-domain.js`、`src/server/platform/works/admission.js`：初查与多口复核复用同一会话身份与原口，正常抓取 `revisited`/`versioned` 经 `availability.markRecovered` 自动恢复 `available`。
- **seq 960（FS012，B12-DEBT-06）**：`src/server/wiring/platform-clients.js` 显式白名单（`P/Y/D/K`，其余返回 `null`）+ `tests/unit/b12/960-g-source-absent.test.mjs` 对真实排序/可用源/注册表/设置路由/工厂出面守卫。
- **seq 857（PF-029，B12-DEBT-09）**：`tests/integration/b12/857-snooze-keeps-fetch-scope.test.mjs` 真实写入 `source_reminder_snooze` 后断言 `createCrawlStartup.register()` 仍建抓取任务（含移出 `artist_fetch_scope` 反向控制）。

## 三、分诊与观察挂账（非阻断）

- **F-06 判观察**：`artifacts/review-dispatch/B12-m5-r4-second-triage.md`（`EXISTENCE_PORT_COUNT` 导出与 `orderExistencePorts` 默认参数/数组防御，无功能或结构风险，按 `REVIEW.md` §4.4／§5 挂账）。
- 一审 r4 两条观察（W-01 15 分钟窗口为 `[选择]` 失败安全策略；W-02 原口在初查与复核间不可用时中止确认属失败安全），均不阻断。

## 四、技术出口

- 定向 946+960+857：**152 pass / 0 fail**；B12 套件：**288 pass / 0 fail**；全量串行 `node --test --test-concurrency=1`：**2533 tests / 2532 pass / 0 fail / 1 skip**（施工 r4、一审 r4、二审 r3 三方各自独立复跑一致）。
- 需求包 `PASS_PACKAGE_CHECKS_ONLY`；四校验器全 PASS（`PASS V1–V7`、`PASS SCHEDULE`、`PASS BATCH-TABLE B12`、`PASS ZERO-READER keys=1830`）。
- 体积 `CODE_COUNT=0`（`src/server/main.js = 19,596 B`）；归属快照 `modules=447 seq=256/3 missing=0 state=20`；终态候选指纹 `FILE=1350 BYTES=97061 SHA=915a0627d157cd13f57fd618e462daced3e7331abb499354858a9bb941c9d12c`。

## 五、账目更新

- **946**（PF-118）、**960**（FS012）、**857**（PF-029）均转 `已实现`；`fill.json` 与 `rule-table.md` 同步再生，`PASS BATCH-TABLE B12`（**156 已实现 / 3 待依赖 / 3 未实现**）。
- B12 剩余未实现 3 条：`835`、`920`、画师存在性（见 `artifacts/B12/debt.md`）。
