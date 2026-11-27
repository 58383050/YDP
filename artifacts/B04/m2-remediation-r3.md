# B04 · M2 整改 r3（关闭一审 r5 候选阻断：E4 号序 / E5 计数单位 / E6 单一表示 / E2 keepalive）

派单判据＝项目最高要求五项原文（`AGENTS.md` 顶部照抄，PASS 须五项同时成立）。

## 0. 开篇声明：r2 的 E4／E5／E6 结论被本轮取代

`m2-remediation-r2.md` 的三条结论**改法本身不成立**，由主控改判、本轮按新口径落地（r2 文件不删，以此声明为准）：

- **E4（号序）被取代**：r2 采纳「编号只需唯一，不必与里程碑先后一致」→ 013=M3、014=M5、015=M4。**错因**：`src/server/db.js:43—64` 的 `PRAGMA user_version` 只推进到已应用最大号（`:49`），`migrate()` 对 `version <= current` 一律 `continue`（`:55—56`）——若 M4 先落 015、M5 后补 014，`14 <= 15` 被**静默跳过**，`crawl_participation` 永不建表（与二审 r1 E4 故障同型）。现行权威＝`construction-plan.md` §4 显式分配表：**013=M3 port_observation、014=M4 ui_pref、015=M5 crawl_participation，号序与落地序严格一致且严格递增**（主控已改净方案文本，本轮不碰方案）。本轮实查方案全文无与新分配冲突的残留（`:69/:138/:146—148/:160/:162/:165/:240` 均为新口径）。
- **E5（计数单位）被取代**：r2 实现为页级（`${pid}:${p.page}` 去重），违反 seq 199 原文「一次PID请求重试成功只应计为**一个不同PID作品详情**，**不以**网络尝试次数、**PID所含图片页数**、封面、图片下载成功数或候选游标代替」。本轮回归 **PID 作品详情口径**。
- **E6（单一表示）被取代**：r2 让 `roundSnapshot` 与 `batchMetrics.kpis` 各自写一遍 `unknown.length > 0 ? null : …`，同一「完整/部分作品数」事实两套取值，违反第 5 项。本轮把可信性判断收敛到 `metricsFor` 一处。

## FINAL: 3/3 已改（E4 只声明取代，无代码改动）

- E4（号序取代声明＋方案无残留实查）✅
- E5（validDetailCount 改 PID 作品详情口径）✅
- E6（完整/部分作品数单一表示）✅
- E2（真实 send 加 keepalive: true）✅

---

## 1. 逐条：事实｜改法落点｜验证

### E5 · validDetailCount 改 PID 作品详情口径（seq 199）

**事实**：r2 实现为页级计数（`counted.add(\`${pid}:${p.page}\`)`）——一个 PID 3 页全取得计 3，直接违反 seq 199 原文「不以 PID 所含图片页数代替」。

**改法落点**（只改这一个函数，`src/server/crawl/counters.js:35—45`；聚合点 `:100` 注释同步）：
- 一个 PID 计入当且仅当：①本轮实际联网取得（`cls.isRoundNew`＝至少一页 `state==='new'`；全 `previous`＝复用旧缓存不计）②全部必需页元数据完整（`cls.completeness === 'complete'`；`partial`/`unknown` 一律不计，含 D001「部分必需图片页元数据缺失不计入」）。
- 计数单位＝不同 PID 个数：同 PID 多页、重试/两次尝试都只计 1。
- 完整性与本轮新增**复用 `classifyPidPages`**（`settlement.js:24`，既有唯一判定器）——不复制完整性规则（第 3/5 项）；签名不变（`{ pids, pageFactsByPid }`）。

**验证**（`tests/unit/crawl/counters.test.js`，按 PID 口径重写断言）：
- `:91`「199（E5·r3）PID 作品详情口径：3 页全部本轮新取得且齐全 → 1（不以页数计）；2 新 1 旧仍齐全 → 仍 1」——页级旧实现给 3／2；
- `:108`「199（E5·r3）D001：必需图片页元数据缺失不计入——全 previous（缓存复用）→ 0；一页 pending（partial）→ 0；全集不可核 → 0」；
- 既有 `:76`（复用旧缓存不计）、`:86`（同 PID 重试成功计 1）语义不变仍绿；
- integration `:132—136`「259 用例」：PID A 5 页全本轮新取得且齐全 → `validDetails=1`（页级旧口径给 5）、PID B 全集不可核不计。
- 实跑：两文件 26/26 pass（0 fail）。

### E6 · 完整/部分作品数单一表示（seq 320／435）

**事实**：r2 后 `counters.js` 里同一事实两套表示——`roundSnapshot` 在 `unknown.length>0` 时置 null，`batchMetrics.workCounts` 仍回子集整数、只有 `kpis` 置 null。

**改法落点**（`src/server/crawl/counters.js`）：
- `:107—113` `metricsFor` 返回值直接产出**已按可信性处理的最终值**：`unknown.length > 0` → `workCounts = { completeWorks: null, partialWorks: null }`、`newPageTotal = null`；否则确定值（含真实 0）。`unknown.length` 判断全文件**仅此一处**。
- `:149—160` `roundSnapshot`：`workCounts`/`newPages` 直读 `metricsFor` 返回值，不再写 `unknown.length > 0 ? null : …`。
- `:177—191` `batchMetrics`：`workCounts` 直读；`kpis` 由 `workCounts`/`newPageTotal` 纯派生（`newPages: newPageTotal`、`completeWorks: workCounts.completeWorks`、`partialWorks: workCounts.partialWorks`）——无第二处 `unknown.length` 判空。

**验证**（`tests/integration/crawl/counters-settlement.test.js`）：
- `:290—315`「435（E6）反例」新增断言（`:309—313`）：`batch.workCounts` deepEqual `{ completeWorks: null, partialWorks: null }`——与 `roundSnapshot.workCounts` 同源同值（r2 时代 batchMetrics.workCounts 回子集整数）；
- 全可核实样本不变仍给确定值：`320`（`:248` 起）`workCounts { completeWorks: 1, partialWorks: 0 }`（`:267`）、`207/259-3`（`:177`）与 `435`（`:286`）kpis 确定值、`248` 两用例（`:207/:242`）；
- 未知样本：`259`（`:136`）`stat.snapshot.newPages === null`、`workCounts` null 断言（`:143—147`）维持。

### E2 · 卸载时机真正发得出去（1104）

**事实**：`src/web/main.js` 真实 `send` 的 fetch 无 `keepalive`；`pagehide`（r2 E2 加的强制 flush 路径）触发时页面处于卸载过程，无 keepalive 的 fetch 可能被浏览器中止——「有发出路径但发不出去」。

**改法落点**（`src/web/main.js:21`）：给这一个真实 send 的 fetch 加 `keepalive: true`。**未新建发送器、未改 `error-report.js` 契约**（注入式，测试假 send 不受影响）。

**验证**：证据＝`文件:行`（判据第一项认可的证据形态）：`src/web/main.js:21` 字面 `keepalive: true`，可 grep；r2 既有链路用例「1104（E2）装配后真实入口：install→onerror→pagehide flush→POST→落库」（`logs-domain.test.js:110`）不删弱、维持绿（keepalive 是 fetch 选项，integration 走真实 HTTP POST 不受影响）。`m2-report.md` §2 1104 行证据已补这一条；**1104 整体判定不变**——crawl/task/port/platform 四类生产写者缺位是事实，仍判「未实现（欠账）」＋归属 `@B05/B06`。

### E4 · 号序取代声明（无代码改动）

**事实**：主控已改净 `construction-plan.md` §4（013=M3、014=M4、015=M5，号序＝落地序且严格递增）；派单明确「你不需要再改方案」。

**改法落点**：本报告 §0 声明取代 r2 E4 结论；`m2-report.md` §4⑤/§5-3 原引「显式分配表」表述与现行方案一致，无需改文。

**验证**：`grep -n "013|014|015" artifacts/B04/construction-plan.md` 实查——`:69`（013=M3、014=M4、015=M5）、`:138`（§4 引言）、`:146—148`（分配表三行）、`:160/:162/:165/:240`（014_ui_pref／013_port_observation／015_crawl_participation 各归其位）均为新口径，**无 `014_crawl_participation`／`015_ui_pref` 残留**；`m2-report.md` §5-3 同口径。

## 2. 反向要求遵守情况

- 未放宽判定：17 行判定计数维持 5／12／0／0；1104 仍欠账。
- 未新建脱敏器/窗口常量/计数函数/迁移/模块：改动仅 `counters.js`（两函数＋返回值）、`src/web/main.js`（一个 fetch 属性）、两测试文件。
- 未改 `fill.json`／`rule-table.md`／`ledger/`。
- 未改 `construction-plan.md`（实查无残留，只报告）。

## 3. gate（2026-11-11 r3 整改后实跑，机器原文见证据）

| gate | 结果 |
|---|---|
| `node --test`（全量） | **740 / 739 / 0 / 1**（skipped＝既有 port-pool 环境退化分支，非本 M 引入）→ `evidence/m2-node.txt` |
| `npx playwright test tests/e2e/dashboard/logs-modal.spec.js`（dist 重建后） | **3 passed (3.7s)** → `evidence/m2-e2e.txt` |
| size > 20000 B | **count = 0**（最大 19105，`counters-settlement.test.js`） |
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） |
| `node tools/verify-batch-table.mjs B04` | PASS BATCH-TABLE B04 |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=674 |
| `git status --porcelain -uall -- src/ tests/` | **27 行**（不增不减） |

迁移证据 `evidence/m2-migrate.txt`（r1 双实跑）不受本轮影响（012 未动）。

## 4. 五项逐条自证

1. **功能完整**：三条改法全部落回 seq 原文（199「不以 PID 所含图片页数代替」、320/435「未知不以 0 代」、1104 卸载发送可达），每条有 `文件:行`＋用例名＋实跑输出；gate 全绿；判定按事实重填且**未放宽**（仍 5 已实现／12 欠账）。
2. **模块化**：无新文件、无新层、无新依赖；改动只在既有职责内（counters 口径函数本体、组合根的 fetch 选项）；依赖单向不变；单文件最大 19105 B ≤ 20000 B。
3. **禁止补丁套补丁**：E5 复用 `classifyPidPages` 唯一判定器，未造第二个完整性判定；E6 删除的是「同一事实两套取值」本身（收敛到 metricsFor），不是再加一层覆写；E2 是既有唯一 send 的属性补全，非旁路发送器。
4. **禁止给不存在的东西加判定**：E6 反而**删掉**了 roundSnapshot/batchMetrics 两处重复判空（不可达的重复表示）；E5 判定全部基于页事实（`state`/`totalKnown`）既有字段，无虚构输入；keepalive 是 fetch 规范语义且 `pagehide` 强制 flush 是 r2 已实证的真实路径。
5. **必须留下良好的修改空间**：同一「完整/部分作品数」事实现只剩**一个**取值处（metricsFor），后续改口径只动一处；E5 语义集中在单函数 11 行；改动面 27 件不变（不牵涉无关文件）。

## 5. 未做 / 存疑

1. **E5 口径已按主控改判落定**（seq 199 原文 PID 作品详情口径）——r2 §6-2 的「页级口径」存疑随本报告作废，不再挂账。
2. **r2 §6-3（roundSnapshot 同步置 null 超点名范围）**随之消解：单一表示后 roundSnapshot 与 batchMetrics 是同一来源的同一表示，不存在「超范围」问题。
3. **keepalive 无独立测试断言**：fetch 选项不经过 integration 假 send 面；证据形态为源码字面（`文件:行`），如审核要求运行时断言属新增范围，如实报告。
4. `fill.json`／`rule-table.md`／`ledger/` 未动（PASS 后由主控回填）。
