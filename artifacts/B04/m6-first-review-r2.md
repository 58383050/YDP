# B04 M6 一审 r2 报告（复核整改 r1 的四条阻断）

- 审核对象：`artifacts/B04/m6-fix-r1.md`（`FIX: 4/4 已关闭`）对 `m6-first-review-r1.md` 的 `M6F-B01…B04`
- 审核席：`r275-b04-m6-review-i4`（resume 同一会话，沿用 r1 判据；只判不写账）
- 本轮范围：只复核四条阻断 + 其波及的义务行（派单称 9 行，实列 10 项） + 「未被改动」核对；r1 已判的其余 842 行、R1—R6、SUP 十项、5 seq 登记**不重判**
- 写入范围：本文件；`src/**`、`tests/**`、`fill.json`、`rule-table.md`、`ledger/**`、`m6-sweep.md`、`m6-obligations*.md` 均未改（见 §4）

## 判据（项目最高要求，五项原文照抄）

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（代码扩展名）。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现，不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

---

## 1. 候选哈希（开工 / 收工）

口径同 r1（`src` + `tests` 全文件，字节序排序，`sha256[:16] + 宽度 8 字节数 + 两空格 + 路径`，行间 `\n` 末尾 `\n`，再取整串 sha256；`BYTES`＝清单文本长度）。脚本 `D:/tmp/verify-manifest2.cjs`，独立重算。

| 时点 | 输出 |
|---|---|
| 开工 | `FILES=354 BYTES=23497 MANIFEST=f73bd75a4ebeceb8fd8b7ea411bd051674ecc4fe68d38862d6f12abcce8d3d0e` |
| 收工 | `FILES=354 BYTES=23497 MANIFEST=f73bd75a4ebeceb8fd8b7ea411bd051674ecc4fe68d38862d6f12abcce8d3d0e` |

- 与主控声明一致（`354 / 23497 / f73bd75a…cce8d3d0e`），与 A—D 收工基线（`353 / 23431 / 9536fe63…`）相比 **+1 文件 / +66 B**，增量恰为新建 `tests/e2e/dashboard/task-notes.spec.js`（3064 B 入清单后文本行 +66 B）。
- 两次一致 → 无未申报改动。

---

## 2. 四条逐条

| 编号 | 改动核对 | 断言行 | 自跑结果 | 判 |
|---|---|---|---|---|
| M6F-B01 seq 307 | 见 §2.1 | `tests/unit/web/task-state.test.js:205-208`；`tests/e2e/dashboard/task-page.spec.js:285-292` | unit 1 pass / 0 fail；e2e 1 passed (2.7s) | 关闭 |
| M6F-B02 seq 261 | 见 §2.2 | `tests/e2e/dashboard/task-notes.spec.js:26-36` | 2 passed (3.1s)（含 264） | 关闭 |
| M6F-B03 seq 264 | 见 §2.2 | `tests/e2e/dashboard/task-notes.spec.js:41-48` | 同上 | 关闭 |
| M6F-B04 seq 285 | 见 §2.3 | `tests/e2e/dashboard/task-scroll.spec.js:269-276` | 1 passed (2.6s) | 关闭 |

### 2.1 B01（307）：唯一权威键 + 真承接断言

**改动核对（逐条对第 3/4/5 项）**

- `timelineKey(e)` 定义于 `src/web/dashboard/task-state.js:138-144`：`chainId != null ? \`chain:${chainId}\` : \`event:${id}\``。**全仓唯一实现**：`grep -rn "timelineKey" src` 仅 `task-state.js`（定义）与 `TaskFailureTimeline.vue`（import `:68`、`data :90`、消费 `:18/:19/:25/:34`）。
- 组件 4 处展开判定全部改用 `timelineKey(e)`：`aria-expanded`（`:18`）、`toggle(timelineKey(e))`（`:19`）、箭头（`:25`）、`body v-if`（`:34`）。**无残留 `openEvent === e.id`**：`grep -n "e\.id" TaskFailureTimeline.vue` 仅 `:8`（`v-for :key`）、`:17`/`:34`（`data-testid` 命名），均非展开判定。
- 合并条目 `id` 仍为真实恢复事件 id：`task-state.js:126-133` 的 `...chain.recovery` 未改，单测 `:205` 断 `merged.id === 6`、`:206` 断 `!== 3`。
- 未新增第二套合并判定：`orderTimeline` 未改（`:105-136` 与 r1 读到的逐字相同）；组件 `v-if="e.merged"`（`:29`、`:36`）只用于渲染「合并」标记与步骤容器，不参与展开判定；`toggleEvent`/`eventAfterNewEvent` 语义未变（`:148-154`）。
- 生产链路闭合：UI 侧 `chainId` 由 `src/server/crawl/task-view.js:87` 从 `e.detail?.chainId` 提升投影；该投影已有断言 `tests/integration/crawl/task-routes.test.js:71-100`（`:94` 三次事件同 `chainId`、`:100` 合并为 1 条）。e2e 载荷形状亦有锚点（`tests/e2e/dashboard/_task-payload.js:45-53` 自述与 306 键集断言对齐）→ 新键在真实数据上不会退化为 `event:id`。

**断言行（是否真断「展开失败 → 同链恢复合并 → 仍展开」）**

- 单测 `tests/unit/web/task-state.test.js:190-208`：`:198` 用 `timelineKey(失败事件)` 展开（键＝`chain:c9`）→ `:200-204` 同链恢复到达并合并（id 3→6）→ `:207` `eventAfterNewEvent` 不抢占 → `:208` `assert.equal(timelineKey(merged), open)`。断的是**键的承接**，不是「合并后能展开」；`:206` 反向断言「按 id 作键会丢」把反例钉在用例内。
- e2e `tests/e2e/dashboard/task-page.spec.js:272-293`：`:285` 合并前只有 1 条事件；`:287` `body-3` 可见（确已展开失败条目）→ `:289` 触发详情重取 → `:290` 合并条目 `head-6` 出现 → `:291` `aria-expanded=true`、`:292` `body-6` 可见。**顺序断言（先展开、后合并、仍展开）**，非「点开合并条目」的自证。

**红→绿两段可信度**

- unit 改前 `TypeError: timelineKey is not a function`：这只能证明「权威函数不存在」（结构性反例），**单独不足以**证明用户可见缺陷——判为「弱反例」，成立但不独立。
- e2e 改前 `aria-expanded` 实为 `"false"`：这是**行为反例**（locator 已解析到 `task-timeline-head-6`，值 false，正是旧键症状），成立且是主证据。
- 「改前 e2e 跑旧 `dist/`、现已重建不可复现」是否可接受：**可接受**，判据三条——① 现网绿跑可复现（本轮自跑 1 passed）；② 旧行为可由真实模块独立复现（本轮新增 `D:/tmp/repro-307-key.mjs`，只用 `orderTimeline/timelineKey/toggleEvent` 现成导出：`旧键：open=3, merged.id=6 → expanded=false`、`新键：open=chain:c9, key(merged)=chain:c9 → expanded=true`）；③ 失败输出与旧键机制自洽（合并条目 id＝恢复事件 id＝6）。三者交叉印证，红段不是「测试写错」的产物。

### 2.2 B02（261）/ B03（264）：独立用例 + 真实常量 + 渲染断言

- 两条用例**独立命名、未合并**：`task-notes.spec.js:25`（261）、`:40`（264）。
- 常量取自生产：`task-notes.spec.js:6` `import { TASK_TERMS, TASK_SHORT_NOTE, TECH_TERM_NOTE } from '../../../src/web/dashboard/labels.js'`；**测试内无第二份文案**——`grep -rn "服务器无响应\|访问频繁\|缓存命中" tests` 命中 4 处，全为既有文件（`runtime-page.spec.js:2/73/74` 注释与负向断言、`counters.test.js:175` 禁用词表），**新 spec 0 字面量命中**。这比「命中新用例」更符合第 5 项（单一表示），但见 O-r2-02 的取舍。
- 261 断言行：`:26` 读 `task-detail-notes` 渲染文本 → `:27-29` 六词逐条 `toContain`（失败信息带具体词）→ `:30-32` 四类失败标签齐在 → `:31` `new Set(failureLabels).size === 4`（互异）→ `:33-35` 非封面三类 `not.toBe(coverDownloadFailed)`（不串位）→ `:36` `TECH_TERM_NOTE` 入口在场（不只断容器）。
- 264 断言行：`:42-44` 四条 `TASK_SHORT_NOTE` 逐条在场（`:43` 先断条数 4）→ `:45-47` 六词原样（`:46` 先断条数 6）→ `:48` `TECH_TERM_NOTE`。
- `labels.js` 一字未改：mtime `2026-11-14T00:39:34`（早于整改窗口 20:4x），`git` 无基线（文件未跟踪）故以 mtime + 内容比对双证；本轮读到的 `:186-201` 与 r1 逐字相同。
- 判：两条义务的**断言面**成立（渲染文本 + 真实常量 + 互异/条数）。词表与「场景→标签」的边界见 O-r2-01。

### 2.3 B04（285）：比例阈值、无 sleep、失败带值

`tests/e2e/dashboard/task-scroll.spec.js:255-277`：

- `:256` `setViewportSize({width:1280,height:900})`；`:257-268` 取 `task-list-pane`/`task-detail-pane`/`dashboard-body` 的 `getBoundingClientRect()` 与 `window.innerHeight`。
- `:269` `availH = vh - body.top`（S04 可用高度，视口相对量）；`:270-271` `ratio = min(lh,rh)/availH`；`:272-273` `expect(ratio).toBeGreaterThanOrEqual(0.9)`，失败信息含两栏高/可用高/占比实际值。
- `:274-276` `whitespace = vh - max(lb,rb)` → `expect(whitespace).toBeLessThanOrEqual(0.1 * vh)`，失败信息含留白与视口实际值。
- 阈值全为比例（`0.9`、`0.1*vh`），无写死像素；**285 用例体内无 `waitForTimeout`**（文件内 3 处命中：`:151`/`:170` 属其他用例、`:254` 为本用例注释）；无 `sleep`。

---

## 3. 义务行重判（派单称「9 行」，实列 10 项）

| 项号 | seq | 义务要点 | 判 | 证据（代码位置 / 实跑断言） |
|---|---|---|---|---|
| 307-02 | 307 | 展开中失败事件经同链合并后，展开态随链身份承接、不必再点 | in | `task-state.js:138-144`（`timelineKey`）＋`TaskFailureTimeline.vue:18/19/25/34`；`task-state.test.js:208`；`task-page.spec.js:291-292` |
| 307-15 | 307 | 展开态只跟真实故障链绑定，不跟行索引/显示形态绑定 | in | 同上；`task-state.test.js:206` 断「按 id 会丢」的反例 |
| 261-03 | 261 | 超时短标签＝「服务器无响应」 | in | `labels.js:187`；`task-notes.spec.js:27-29`（渲染文本含该常量） |
| 261-06 | 261 | 429 短标签＝「访问频繁」，且不改机制/HTTP 码/退避与恢复记录 | in | `labels.js:188`、`:185` 注释「改文案不改机制/HTTP 码/错误类型」；`task-notes.spec.js:27-29`；机制侧 `tests/integration/account-health/runner-evidence.test.js:36/50`（429+Retry-After 排期，未改） |
| 261-07 | 261 | 「缓存命中」不改同义替代 | in | `labels.js:189`；`task-notes.spec.js:27-29`；另 `runtime-page.spec.js:74` 负向「运行状态页不得出现」仍绿 |
| 261-09 | 261 | 只有真实封面获取失败才显示「封面下载失败」 | in | `labels.js:190`；`task-notes.spec.js:30-32`（该标签在场）＋`:33-35`（与其余三类互异）；边界见 O-r2-01 |
| 261-10 | 261 | 写盘/原图/收录失败不得混报为封面下载失败 | in | `task-notes.spec.js:33-35`（三类 `not.toBe(coverDownloadFailed)`）；边界见 O-r2-01 |
| 264-03 | 264 | 与 275 文案完全兼容，六词原样 | in | `labels.js:186-193`；`task-notes.spec.js:45-47`（六词逐条 `toContain`，先断条数 6） |
| 264-06 | 264 | 四条防误读提示不得因简化丢失 | in | `labels.js:194-200`；`task-notes.spec.js:42-44`（四条逐条在场，先断条数 4） |
| 285-01 | 285 | 两栏都尽量利用 S04 可用高度、减少底部留白 | in | `TasksPage.vue:284`（`height: calc(var(--dash-body-max) - 40px)`）；`task-scroll.spec.js:272-276`（≥0.9×可用高、留白 ≤0.1×视口高） |

结论：上表 10 行全部 `in`，无 `out/partial`。

两点记账说明：
- **「9 行」实为 10 行**：派单列举 `307-02、307-15、261-03、261-06、261-07、261-09、261-10、264-03、264-06、285-01` 共 10 项（307×2、261×5、264×2、285×1）。本表按 10 行判，未遗漏。
- **852 行新构成**：r1 为 `in 651 / 非义务 185 / out 8 / partial 8`；本轮 10 行由 `out/partial` 转 `in` → `in 661 / 非义务 185 / out 6 / partial 0`。剩余 6 个 `out` 全为 seq 199（`199-01…199-06`），不在本轮重判清单内，维持 r1 判定与 O-01（归属 `@B05/B06` 成立，不计阻断）。其余 842 行未重判、未改。本表 10 行判定**取代** `artifacts/B04/m6-obligation-verdict-r1.md` 中对应 10 行的 r1 判定（该表为本席 r1 产物，本轮不改写，回填时以本表为准）。

---

## 4. 未波及与未被改动核对

1. **`m6-obligations*.md` 未改**：`m6-obligations.md` 144220 B / mtime `19:12:21`；`m6-obligations-nong.md` 12724 B / `19:13:00`；均早于整改窗口（20:39—20:52），体积与 r1 读数一致。
2. **`m6-sweep.md` 仅证据列 + O-06 标注**：用整改前基线 `D:/tmp/m6-sweep-before-r1.md`（47405 B / 20:13）独立 `diff`：
   ```
   lines 172 / 172（行数不变）
   changed rows=15 ["133","244","249","261","264","267","285","307","618","622","623","625","629","1017","1067"]
   non-6th-col diffs=0
   ```
   逐行核：11 行（133/244/249/267/618/622/623/625/629/1017/1067）**仅追加** `｜邻号覆盖`；4 行（261/264/285/307）为证据重指；第 5 列「建议终态」零改动，主表仍 88 行（34 已实现 / 54 待依赖 / 0 未实现），FINAL 行未变。
3. **账本与 `src/` 改动面**：`fill.json`、`rule-table.md` mtime `17:34:32`（未改）；`ledger/*.md` mtime 为 11-04—11-10（未改）。`find src -newermt "2026-11-14 20:35"` → **仅 2 个**：`src/web/dashboard/task-state.js`、`src/web/dashboard/TaskFailureTimeline.vue`。`tests` 同窗口 4 个：`task-notes.spec.js`（新建）、`task-page.spec.js`、`task-scroll.spec.js`、`task-state.test.js`。
4. **无重复面**：`grep -rln "task-detail-notes" tests` 与 `grep -rln "TASK_SHORT_NOTE" tests` 均**只命中** `task-notes.spec.js`；`task-page.spec.js`/`task-sup.spec.js` 未重复断言同一事实（前者断结构/交互，后者断 SUP 计数不变）。新文件按「标签义务」功能边界独立成文件，符合第 2 项。

---

## 5. gate 自跑输出

```
node --test
→ ℹ tests 874 / pass 873 / fail 0 / skipped 1 / duration_ms 13039.1531

node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B04 → 统计：已实现 227 / 未实现 84 / 待依赖 4 / PASS BATCH-TABLE B04
node tools/verify-readers.mjs         → PASS ZERO-READER keys=823

体积（钩子口径，扩展名过滤）→ hook-count=0
体积（AGENTS.md §6 原文，无过滤）→ raw-count=1（src/server/pinyin-table.json 266981 B，数据表，非代码扩展名）

定向 e2e（本轮自跑）：
  task-page.spec.js -g "307 故障链展开状态继承"        → 1 passed (2.7s)
  task-notes.spec.js                                   → 2 passed (3.1s)
  task-scroll.spec.js -g "285 两栏高度占用"             → 1 passed (2.6s)

全量 e2e（本轮自跑，未引整改报告）：
  playwright test --reporter=line                      → 228 passed (1.1m)
```

### 5.1 首跑抖动的独立结论

- 现象：整改方 `m6-fix-r1-gate.txt` 记录 `node --test` 首跑 `874 / 871 / fail 2`，两例在 `tests/integration/crawl/port-observer.test.js:81`（`239 登记链①`）与 `:110`（`239 登记链②`），症状 `ip: null / registered: false`。
- 本轮独立判断：**观察项，不构成阻断**。理由三条——① 两例依赖真实本地 echo/proxy socket（`startEcho`/`startProxy` + `mappedProbe`，见 `:62-69`），`ip: null` 表示探测未穿到假代理，属夹具/时序而非产品判定；② 我本轮全量自跑 `873 pass / 0 fail`，与该文件无耦合（本轮 `src` 改动仅 2 个 web 文件，`git`/mtime 可证）；③ 该文件不属四条阻断的波及面。
- 是否需在账上留记录：**需要**，但只作证据侧注记——建议在 `artifacts/B04/evidence/m6-fix-r1-gate.txt` 末尾追加「首跑抖动：239 登记链①/② 各 1 次，复跑绿」，二审报告引用；**不写 `fill.json`**（不是任何 seq 的终态证据）。

---

## 6. 观察项（不阻断、不占阻断数）

- **O-r2-01**（261-09/10 的语义面）：「不串位」目前只在**词表**层断言（四常量互异 + 四词齐在渲染文本）。`TASK_TERMS` 的唯一生产读者是 `TaskDetail.vue:132`（`Object.values(TASK_TERMS).join(' · ')` 的术语行），**没有「事件种类 → 标签」的就地映射**。若用户原意是「按事件就地打短标签」，那是实现范围问题（B03/M4 既有面，本轮未引入），请裁定；若接受术语行口径，本项可长期挂账。
- **O-r2-02**（文案钉死 vs 单一表示）：261/264 用例取 `labels.js` 常量比对，**改词不会红**。这是第 5 项（同一事实不在多处重复）的取舍。若要求钉死字面量，需加一条 `assert.equal(TASK_TERMS.timeout, '服务器无响应')` 并接受一处重复——建议由主控在终局勾选时统一口径，本批不动。
- **O-r2-03**（首跑抖动）：见 §5.1，建议留证据侧注记，并考虑该文件串行执行（`--test-concurrency=1` 或文件级 retry），不属本批。
- **O-r2-04**（渲染键）：组件 `:key="e.id"`（`TaskFailureTimeline.vue:8`）在合并瞬间会重建 DOM 节点（id 3→6）；展开态在 `data` 中不受影响，但焦点/滚动锚点可能闪断。义务只要求展开态承接，故不阻断；若要更稳，建议 `:key="timelineKey(e)"`。
- **O-r2-05**（体积口径）：与 r1 O-02 同，`AGENTS.md` §6 原文命令仍 `count=1`（`pinyin-table.json`），钩子口径 `count=0`。
- **O-r2-06**（历史章节）：`m6-sweep.md`「风险提示」表仍写「261、264、285、307…点名证据偏弱」，与已补点名用例不一致；整改自述已承认按「其余行不得改动」未动，回填时一并更新。
- **O-r2-07**（旧用例命名）：`task-state.test.js:140-142` 的 `toggleEvent` 用例仍用数字键（`toggleEvent(1,2)`），与新键字符串形态并存。`toggleEvent` 本身与键类型无关，故成立；若后续要统一，可改为 `timelineKey` 产物，非必须。

---

## 7. 阻断

无。

四条阻断均按「功能在场 + 断言相关 + 红绿两段可信」关闭；重判 10 行义务全部 `in`；未波及部分零改动；候选哈希两次一致；gate `node --test` 0 fail、全量 e2e 228 passed、四校验器 PASS、钩子口径体积 count=0。

---

## 8. 结论

- B01（307）：`timelineKey` 唯一权威、组件 4 处统一消费、合并条目 id 未改写；单测断键承接、e2e 断「先展开→后合并→仍展开」；红段有独立复现佐证 → **关闭**。
- B02/B03（261/264）：两条独立命名用例、取 `labels.js` 真实常量、断渲染文本与互异/条数、`labels.js` 未改 → **关闭**。
- B04（285）：比例阈值、视口相对量、无 `waitForTimeout`、失败带实际值 → **关闭**。
- 未波及：`m6-obligations*.md` 未改；`m6-sweep.md` 15 行仅第 6 列（11 行仅追加标注、4 行证据重指），终态与行数不变；`fill.json`/`rule-table.md`/`ledger/**` 未改；`src` 仅 2 文件；新 spec 无重复面。

FIRST_REVIEW: PASS/0
