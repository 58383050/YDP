# CLOSING-28 一审 r2 — F-01 / F-02 整改复核

- 批次：`B02`；seq：`1098`
- 审核对象：`artifacts/closing-28/first-review-r1.md`、`artifacts/closing-28/rem-r1.md`、工作树未提交代码
- 基线：`git HEAD = 92214ece13802eb25fad7ebfe6f5383300ab1670`；本轮整改（相对 r1 候选）为 `src/server/identity/binding.js`、`src/server/identity/startup-discovery.js`、`tests/integration/identity/1098-artist-links.test.mjs`；工作树另含原执行轮的 `candidate-reads.js` 改动（r1 已核），无提交
- 范围：按派单只复核 F-01、F-02、本轮 Diff 与直接消费方联动回归；r1 已记录的非阻断项不重开
- 结论：**PASS**

---

## 1. 门禁独立复跑（本人实跑，非引用执行席日志）

| 命令 | 实际输出 |
|---|---|
| `node --test --test-concurrency=1 tests/integration/identity/1098-artist-links.test.mjs tests/integration/identity/1098-batch-rename-y-name.test.mjs` | `tests 12 / pass 12 / fail 0`，`EXIT=0` |
| `node --test "tests/integration/identity/1098-*.test.mjs"` | `tests 61 / pass 61 / fail 0` |
| `node --test "tests/integration/platform/1098-*.test.mjs"` | `tests 29 / pass 29 / fail 0` |
| `node --test --test-concurrency=1`（全仓） | `tests 2777 / pass 2776 / fail 0 / cancelled 0 / skipped 1`，`EXIT=0`，`duration_ms 655431.9553` |
| 单文件体积（`src`、`tests`，8 类代码后缀 >20000 B） | `CODE_COUNT=0`；`binding.js = 15,564 B`、`startup-discovery.js = 14,204 B`、`candidate-reads.js = 1,069 B`、`1098-artist-links.test.mjs = 12,448 B` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1974` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`（`G 536`，`functional_tests_executed: false`） |
| `node tools/export-contract.mjs --seqs 1098 --out <tmp>` | `SNAPSHOT modules=486 seq=274/1 missing=0 state=28` |

全量测试 0 fail；`2777` 与整改报告 `2777` 一致，跳过 1 条与既有基线一致。

---

## 2. F-01 复核：回链 retry 时不得仅凭外链自动绑定 P

### 2.1 改法核对

- `src/server/identity/startup-discovery.js:314`：链接仲裁调用传入 `{ autoBind: !result.retry }`，本轮作品回链 `retry` 为真时禁止确认分支。
- `src/server/identity/startup-discovery.js:167/172`：`autoBind` 是确认分支的前置条件；为假时落入 `:186-191` 的候选队列循环，只调用 `queueCandidate`，不写绑定、不改候选状态。
- `src/server/identity/startup-discovery.js:320`：`if (result.retry || linkRetry) deferred.push(artist)`，未决轮保留到下一轮重试。
- 这与既有不变量 `:249-250`「A pending Y/D read can still hide a conflicting Pixiv owner: P must not confirm this round.」同向，且未另写一套仲裁。

### 2.2 用例与红绿态

- 用例：`tests/integration/identity/1098-artist-links.test.mjs:202`
  `1098 a retrying work backlink defers the artist-link auto bind to the next round`
- 红态（整改前日志 `artifacts/closing-28/rem-r1-red.log`）：`tests 11 / pass 9 / fail 2`；首轮 `wait` 实际为
  `[['P','610','auto'],['Y','710','auto']]`，即回链未决时已按外链绑定 610。
- 绿态（本人实跑）：同文件 `12/12 pass`；首轮断言 `:221-224` 为 `/ajax/illust/61` 只调用 1 次、仅 `Y/710` 绑定、候选保留 `610`；第二轮断言 `:228-231` 为回链恢复为 611 后与记录 610 冲突，最终仍只有 `Y/710` 绑定，候选为 `610/611`。
- 行为核对：未决轮只入候选，下一轮回链恢复后由 `conflict`（`startup-discovery.js:171`）阻止确认；不存在「先绑 P、下一轮因 `bound.has('P')` 跳过回链」的路径。

### 2.3 结论

**F-01 CLOSED**。r1 的触发方向（作品回链读取 retry → 仅凭外链绑定 P）已由代码门控 + 红绿用例闭环，且本轮未改动该路径的既有重试分类。

---

## 3. F-02 复核：冲突候选保留已提取的外链证据

### 3.1 改法核对

- `src/server/identity/binding.js:178`：新增 `queueCandidate`，候选队列的唯一写入口；调用方已判定「只入候选」时不按证据强度改走 `writeBinding`。
- `src/server/identity/binding.js:187`：`autoAssociate` 的 weak 分支委托 `queueCandidate`，返回形状不变，无第二套候选写入。
- `src/server/identity/startup-discovery.js:188-190`：冲突/被抑制兜底改为 `queueCandidate` 并携带 `only.evidence`，不再传 `evidence: []`。
- `src/server/identity/candidate-reads.js:15-19`：`listArtistCandidates` 返回 `display_name` / `evidence`；`artistRecords`（`startup-discovery.js:96`）需要候选显示名，候选核实面也需要证据。
- UI 数据链：`src/server/wiring/notification-domain.js:58` → `candidate-reads.js:2-5`（`candidateView` 只过滤 `catalog_tag`，保留 `homepage_link` / `cross_link`）→ `src/web/shell/BindingCandidateDialog.vue:10-12` 按 `kind：url` 展示，仅证据为空时才显示「未获得可核实的匹配依据」。搜索面板 `src/web/artist-panel/SearchCandidates.vue:39-41` 为同一展示口径。

### 3.2 用例与红绿态

- 用例：`tests/integration/identity/1098-artist-links.test.mjs:234`
  `1098 conflicting artist-record and wiki links keep their extracted evidence on candidates`
- 红态（整改前日志）：实际 `[['610', []], ['611', []]]`，即冲突候选证据被清空。
- 绿态（本人实跑）：断言 `:245-250` 精确匹配
  `610 → homepage_link + https://www.pixiv.net/users/610`、
  `611 → cross_link + https://www.pixiv.net/artworks/61`；两者仍为 `pending`，未自动绑定。

### 3.3 结论

**F-02 CLOSED**。证据在候选落库时保留，UI 读取路径不再过滤这两类外链证据；同一「冲突事实」不再出现「候选空证据、链接收集有证据」的双重表示。

---

## 4. 直接消费方联动回归

- `listArtistCandidates` 的调用面：`src/server/identity/startup-discovery.js:96/199/312`、`tests/integration/identity/1098-startup-artist-lifetime.test.mjs:78/109`；`rg` 未发现其他消费方。新增 `display_name` / `evidence` 为附加字段，`reconcileSource` 只用 `status` / `account_uid` / `id`，行为不变。
- `autoAssociate` 的 weak 分支返回字段仍为 `strength / queued / candidateId`，既有调用方无需改动。
- 联动结果：identity `61/61`、platform `29/29`、全量 `2777 tests / 0 fail`。

---

## 5. 最高要求第 2—5 项核对（审核席实读）

- **第 2 项（模块化）**：
  - 依赖接口：`identity/startup-discovery.js` 只消费 `identity/binding.js` 导出的 `queueCandidate`，未读取 binding 内部字段；未新增反向 import。
  - 单一职责：`queueCandidate` 只做候选入队；`autoAssociate` 只做强度判定与写入分流。移走「候选入队」问题，weak 分支与链接兜底一起失效，符合共灭。
  - 组合优先：本轮改动文件 `rg extends` 0 命中。
  - 状态纪律：未新增模块级可变状态；快照 `state=28` 与既有清单一致；`autoBind` 为调用参数，不是共享状态。
  - 20 KB：`CODE_COUNT=0`，最大改动文件 `binding.js = 15,564 B`。
- **第 3 项（禁止补丁套补丁）**：候选写入只有一个权威入口 `binding.js:178`；`autoAssociate` weak 分支与链接兜底都委托它，未保留第二份 `repo.addCandidate` 直写；未发现覆写、旁路或兼容层。
- **第 4 项（禁止给不存在的东西加判定）**：`queueCandidate` 有两个真实调用方（binding 内部、startup-discovery），不是无调用方公开面；`autoBind` 默认 `true` 保持既有语义，唯一传参点按 `result.retry` 取值；未发现不可达分支或「以后可能」回退。
- **第 5 项（修改空间）**：本轮整改收敛在 2 个源码文件 + 1 个测试文件；F-01 只加一个参数与一个条件，F-02 只改兜底写入入口；冲突候选的证据只有一种表示。

---

## 6. WARNING / 观察（不阻断本轮）

- **W-01 / W-02 / O-01 / O-02**：r1 已记录，本轮派单未要求扩大处理，维持原判定（外链过滤缺 4 条纯函数用例、链接仲裁非事务、Y>D>P 未单独构造并存用例、改名只在启动触发且与发现未串行）。
- **O-03（本轮新观察，非 F-01 触发方向）**：当画师有两条独立作品回链同时指向 611（Y 作品 71→P 61、72→P 62），且 `artist.json` 记录指向 610 时，`reconcile` 先以回链共识绑定 P/611；随后 `hasPixiv`（`startup-discovery.js:302-303`）为真，链接阶段整体跳过，610 从未进入链接线索与候选比对。临时 probe（`%TEMP%`，未写入仓库）输出：
  `FINAL accounts=[["Y","710"],["P","611"]] candidates=[] wikiCalls=0`。
  该路径不属于 F-01 的字面触发（作品回链读取未 retry），也不是本轮 Diff 引入的回归；它与 r1 已接受的「已绑定 P 不被外链替换」用例同向。但执行报告 §2.1(7)「冲突 → 不自动绑定」在这一路径上表述过宽，建议主控另案分诊是否需要在回链共识确认前先读一次记录链接。

---

## 7. 结论

F-01、F-02 均已由可运行用例与代码门控闭环；定向与全量门禁全绿，单文件体积 `CODE_COUNT=0`，四支校验器、需求包核查与归属快照均 PASS；最高要求第 2—5 项未发现本轮新增违规。O-03 为既有设计边界上的观察项，不构成本轮整改失败。

CLOSING28_FIRST_R2: PASS
