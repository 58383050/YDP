# CLOSING-28 整改 r1 — F-01 回链未决误绑 / F-02 冲突候选丢证据

- 批次：`B02`；seq：`1098`
- 依据：`artifacts/closing-28/first-review-r1.md` §2.2（F-01）、§2.3（F-02）
- 基线：`git HEAD = 92214ece13802eb25fad7ebfe6f5383300ab1670`（工作树改动未提交）
- 交付物：源码 2 文件 + 用例 1 文件；本报告
- 结论：F-01、F-02 均已按「用例（红）→ 实现（绿）→ 全量门禁」闭环

---

## 1. F-01：回链读取 retry 时不得自动绑定 P

### 1.1 根因

`discoverPendingIdentities` 的链接仲裁只被 `linkRetry`（画师记录/Wiki 读取）门控，未看本轮作品回链的 `result.retry`：

- 原 `startup-discovery.js:309`：`if (!linkRetry)` 即进入 `reconcileLinkCandidates`；
- `result.retry`（含 `pixivBacklinks` 的 retry）只决定是否 `deferred`，不阻止本轮确认；
- 一旦本轮绑定 P，下一轮 `collectBatches` 因 `bound.has('P')` 跳过回链比对，冲突账号不再被读取。

### 1.2 改法

把「回链未决」纳入同一条不变量：本轮只允许落候选，不允许自动绑定。

- `src/server/identity/startup-discovery.js:167`：`reconcileLinkCandidates(..., { autoBind = true } = {})`；
- `src/server/identity/startup-discovery.js:172`：自动绑定分支增加 `autoBind` 前置条件；
- `src/server/identity/startup-discovery.js:314`：调用点传入 `autoBind: !result.retry`。

未决轮仍会落候选（`:188-190`），下一轮回链恢复后再仲裁；若恢复后冲突，则停在候选（见 1.3 断言）。

### 1.3 回归用例（红→绿）

`tests/integration/identity/1098-artist-links.test.mjs:202`
`1098 a retrying work backlink defers the artist-link auto bind to the next round`

- 场景：Y 作品 71 的 `source` 指向 P 作品 61；`/ajax/illust/61` 首次 503；恢复后 userId=611；Y 记录 `urls` 指向 users/610。
- 红态断言（改前实跑失败）：`wait` 轮内 `accounts = [['P','610','auto'],['Y','710','auto']]`，期望仅 `Y`；说明回链未决时已误绑。
- 绿态断言：
  - `:221-224` 首轮 `/ajax/illust/61` 只调用 1 次、P 未绑定、候选保留 `610`；
  - `:228-231` 第二轮回链恢复为 611，与记录 610 冲突，最终仍只有 `Y` 绑定，候选为 `610/611`。

---

## 2. F-02：冲突候选必须保留已提取的外链证据

### 2.1 根因

`reconcileLinkCandidates` 的兜底分支以空证据调用 `autoAssociate`，借「空证据＝weak」强制只入候选，导致已提取的 `homepage_link` / `cross_link` 被丢弃：

- 原 `startup-discovery.js:187`：`evidence: []`；
- 候选核实 UI（`src/web/artist-panel/SearchCandidates.vue:39`）因此显示「未获得可核实的匹配依据」；
- 与作品回链候选路径（`reconcileSource` 保留证据）对同一事实出现两种表示。

### 2.2 改法

把「只入候选」做成显式入口，不再借空证据绕过强度契约：

- `src/server/identity/binding.js:178`：新增 `queueCandidate`，候选队列表的唯一写入口；
- `src/server/identity/binding.js:187`：`autoAssociate` 的 weak 分支改为委托 `queueCandidate`（同一实现，无第二套）；
- `src/server/identity/startup-discovery.js:188-190`：冲突/被抑制兜底改为 `queueCandidate` 并携带 `only.evidence`。

### 2.3 回归用例（红→绿）

`tests/integration/identity/1098-artist-links.test.mjs:234`
`1098 conflicting artist-record and wiki links keep their extracted evidence on candidates`

- 场景：记录 `urls` → users/610；Wiki 作品 61 → userId 611。
- 红态断言（改前实跑失败）：两个候选 `evidence` 均为 `[]`。
- 绿态断言（`:245-250`）：
  - `610` 候选保留 `homepage_link` + `https://www.pixiv.net/users/610`；
  - `611` 候选保留 `cross_link` + `https://www.pixiv.net/artworks/61`；
  - 两者仍为 pending，未自动绑定。

---

## 3. 红→绿记录

| 阶段 | 命令 | 实际输出 | 日志 |
|---|---|---|---|
| 红 | `node --test tests/integration/identity/1098-artist-links.test.mjs` | `tests 11 / pass 9 / fail 2`，失败点即上述两条断言 | `artifacts/closing-28/rem-r1-red.log` |
| 绿 | 同上 | `tests 11 / pass 11 / fail 0` | `artifacts/closing-28/rem-r1-green.log` |
| 邻域 | `node --test "tests/integration/identity/1098-*.test.mjs"` | `tests 61 / pass 61 / fail 0` | 控制台 |
| 邻域 | `node --test "tests/integration/platform/1098-*.test.mjs"` | `tests 29 / pass 29 / fail 0` | 控制台 |

---

## 4. 门禁（本人实跑）

| 命令 | 实际输出 |
|---|---|
| `node --test --test-concurrency=1` | `tests 2777 / pass 2776 / fail 0 / cancelled 0 / skipped 1`，`EXIT=0`，`duration_ms 711175.58`（`artifacts/closing-28/rem-r1-full-test-r2.log`） |
| 单文件体积（`src`、`tests`，8 类代码后缀 >20000 B） | `CODE_COUNT=0`；`binding.js = 15,564 B`、`startup-discovery.js = 14,204 B`、`1098-artist-links.test.mjs = 12,448 B` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1974` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`（G 536，`functional_tests_executed: false`） |
| `node tools/export-contract.mjs --seqs 1098 --out artifacts/closing-28/rem-r1-contract-snapshot.json` | `SNAPSHOT modules=486 seq=274/1 missing=0 state=28` |

说明：首次全量运行在 `tests/integration/crawl/port-observer.test.js:250/252`（seq 239 登记链①/②）出现 2 条失败；该文件单独复跑 `8/8 pass`，且与本次改动的 identity 链路无 import/调用关系，判定为负载下的既有偶发（本地代理转发瞬时失败）。随即全量复跑得到上表 `0 fail`。红/绿日志与两次全量日志均保留在 `artifacts/closing-28/`。

---

## 5. 最高要求第 2—5 项逐条表态

### 第 2 项 · 模块化

- **依赖接口不依赖实现**：新增消费仅为 `identity/startup-discovery.js` 调用 `identity/binding.js` 导出的 `queueCandidate(repo, input)`；未读取 binding 内部字段、未新增反向 import。
- **单一职责**：`queueCandidate` 只做「候选入队」；`reconcileLinkCandidates` 仍只做「链接仲裁」。移走「候选入队」问题，`autoAssociate` 的 weak 分支与链接兜底一起失效，符合共灭。
- **组合优先于继承**：本次改动未新增 `extends`（改动文件内 0 命中）。
- **状态纪律**：未新增模块级可变状态；`@state-holder` 清单不变（快照 `state=28`）。`autoBind` 为调用参数，非共享状态。
- **20 KB**：三个改动文件分别为 15,564 / 14,204 / 12,448 B；全仓 `CODE_COUNT=0`。

### 第 3 项 · 禁止补丁套补丁

- 「候选入队」只有一个权威实现 `binding.js:178`；`autoAssociate` weak 分支（`:187`）与链接兜底（`startup-discovery.js:188`）都调用它，未保留第二份 `repo.addCandidate` 直写。
- 未使用覆写、旁路或兼容层；`autoBind` 是同一仲裁函数的显式参数，不是对旧行为的补丁分支。

### 第 4 项 · 禁止给不存在的东西加判定、校验

- `queueCandidate` 有两个真实调用方（binding 内部、startup-discovery），不是无调用方公开面。
- 未新增不可达分支：`autoBind` 默认 `true` 保持既有调用语义，唯一传参点按 `result.retry` 取值。
- 未为「以后可能」写回退；未对上层已保证的不变量重复校验。

### 第 5 项 · 必须留下良好的修改空间

- 改动收敛在 2 个源码文件 + 1 个测试文件；F-01 只改一个参数与一个条件，F-02 只改兜底写入入口。
- 同一事实「冲突候选的证据」现在只有一种表示：候选表携带真实 `homepage_link` / `cross_link`，不再出现「候选表空证据、链接收集有证据」的双重表示。

---

## 6. 本轮未纳入

一审 WARNING 未在本轮扩大处理，保持原判定：

- W-01（`externalLinksOfHtml` 过滤行为缺 4 条纯函数用例）；
- W-02（`reconcileLinkCandidates` 未包 `repo.transaction`）；
- O-01（Y>D>P 选择序未单独构造 Y+D 并存用例）；
- O-02（改名只在启动触发、与发现未串行）。

以上均为一审标注的非阻断项，本轮仅按派单处理 F-01、F-02 及其回归用例。

---

REM_R1: F-01 CLOSED / F-02 CLOSED / GATE PASS
