# CLOSING-28 一审 r3 — C28-01…C28-07 根因复核

- 批次：`B02`；seq：`1098`；对象：`artifacts/closing-28/review.md`（`CLOSING28_AUDIT_R1: FAIL`）、`artifacts/closing-28/rem-r2.md`、工作树未提交代码
- 基线：`git HEAD = 92214ece13802eb25fad7ebfe6f5383300ab1670`
- 候选：`src/` 8 改 + 2 新增、`tests/` 1 改 + 3 新增（`git diff HEAD --stat -- src tests` 与 `git status` 核对；`artifacts/` 下的 PNG 为既有截图产物改动，不属本轮代码候选）
- 范围：C28-01…C28-07 的根因闭合与红→绿回归；本轮 Diff 及直接消费方联动；定向与全量门禁；最高要求五项
- 结论：**FAIL**（C28-01/02/03/04/06/07 闭合；C28-05 根因未闭合，见 §3）

---

## 1. 门禁独立复跑（本人实跑）

| 命令 | 实际输出 |
|---|---|
| `node --test --test-concurrency=1 "tests/integration/identity/1098-c28-link-arbitration.test.mjs" "tests/integration/identity/1098-batch-rename-y-name.test.mjs" "tests/integration/identity/1098-artist-links.test.mjs"` | `tests 19 / pass 19 / fail 0`，`EXIT=0` |
| `node --test --test-concurrency=1 "tests/integration/identity/*.test.mjs"` | `tests 68 / pass 68 / fail 0`，`EXIT=0` |
| `node --test --test-concurrency=1 "tests/integration/platform/1098-*.test.mjs"` | `tests 29 / pass 29 / fail 0`，`EXIT=0` |
| `node --test --test-concurrency=1`（全仓） | `tests 2784 / pass 2783 / fail 0 / cancelled 0 / skipped 1`，`FULL_EXIT=0`，`duration_ms 771433.6282` |
| `Get-ChildItem src,tests -Recurse -File`，8 类代码后缀筛 `Length -gt 20000` | `CODE_COUNT=0`；最大代码文件 `tests/integration/waterfall/view.test.js = 19,926 B`；改动文件 `repository.js = 19,226 B`、`startup-discovery.js = 17,079 B`、`binding.js = 16,541 B`、`artist-rename.js = 9,768 B` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，`EXIT=0` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`EXIT=0` |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4），`EXIT=0` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980`，`EXIT=0` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G 536`，`EXIT=0` |
| `node tools/export-contract.mjs --seqs 1098 --out <tmp>` | `SNAPSHOT modules=486 seq=274/1 missing=0 state=28`；与 `rem-r2-contract-snapshot.json` 逐字节一致 |

红态日志与当前用例行号一致：`rem-r2-red.log` 为 `6 tests / 0 pass / 6 fail`，失败均为业务断言（`ERR_ASSERTION`），不是夹具 `TypeError`；`rem-r2-red-c28-03.log` 为 `10 !== 30`。绿态 8/8 通过。全量与定向均 `0 fail`，跳过的 1 条与既有基线一致。

---

## 2. C28-01…C28-07 逐项复核

### C28-01 · 回链共识在外链仲裁前提交 P 绑定 — CLOSED

- 改法核对：`src/server/identity/startup-discovery.js:355-365` 在 `!hasPixiv` 时先读记录外链；`:371-373` 把 `link` 与 `retry` 一并交给同一次 `reconcile`；`:47-58` 把外链候选并入 P 批次候选；`:63-65` 的自动绑定条件含 `!retry && !link?.retry`。不再存在「先落 P 绑定、随后 `hasPixiv` 为真跳过外链」的路径。
- 回归用例：`tests/integration/identity/1098-c28-link-arbitration.test.mjs:67`。红态实际 `[["P","611","auto"],["Y","710","auto"]]`；绿态仅 `Y/710` 绑定，候选 `610/611`，且 `/artist/show/710`、`/ajax/user/610?full=1` 均发生。
- 独立反证：本人另跑「已绑定 Y、目录只有 P 作品」变体（Y 记录指向 610、P 回链 61/62 均指向 611），输出 `accounts=[["Y","710","manual"]] candidates=[["611","pending"],["610","pending"]]`，请求含 `/artist/show/710`、`/ajax/user/610?full=1`。同一仲裁在两个入口都成立。

### C28-02 · 已有冲突候选保留本轮外链 — CLOSED

- 改法核对：`src/server/identity/binding.js:179-201` 的 `mergeEvidence` 按 `kind+url` 去重，`queueCandidate` 对同键 pending 候选经 `repo.updateCandidate` 合并；`repository.js:338-345` 是唯一候选更新写点；`startup-discovery.js:88-95` 不再对已有 UID 直接跳过。
- 回归用例：`1098-c28-link-arbitration.test.mjs:86`。红态 610 只有 `local_work_candidate`；绿态 610 = `homepage_link users/610` + `local_work_candidate /artworks/61`，611 = `homepage_link users/611`，两者仍 pending。
- 独立反证：本人预置一条上一轮的 pending P/610（仅 `local_work_candidate`），本轮记录链接 610 + Wiki 作品 61→611，输出
  `610 pending [local_work_candidate, homepage_link users/610]`、`611 pending [cross_link artworks/61]`，无自动绑定。跨轮合并路径同样成立。

### C28-03 · 已绑定 Y 的混合图库全部改回 Y 名 — CLOSED

- 改法核对：`src/server/wiring/artist-rename.js:64-75` 在本地无该来源样本时用已绑定 Y/D 的 `display_name` 进入同一存在性闸；`:40-47` 目录名命中只停止继续解析作品（保留 640「首个核实命中即停」），不再中止整个作业；`:119-131` 绑定名继续参与 `standardName`。
- 回归用例：`tests/integration/identity/1098-batch-rename-y-name.test.mjs:139`。红态 `10 !== 30`；绿态 `renamed=30`、`skipped=[]`，30 个目录全部为 `y_artist_1…30`，混合目录的 P/Y/D 文件均保留。
- 选名走唯一权威 `resolveStandardName(snapshot, nameSourceOrder())`，默认序 `NAME_ORDER = ['Y','D','P']`（`source-priority-defaults.js`）；用例中 Y 与 D 同时过闸仍取 Y 名，覆盖 r1 O-01。

### C28-04 · D Wiki 暂时失败不被画师页成功掩盖 — CLOSED

- 改法核对：`src/server/platform/adapters/danbooru.js:128-156` 分别返回 `wikiOutcome` / `pageOutcome`，`outcome` 不再被画师页 200 覆盖；`src/server/wiring/startup-identity.js:108-126` 把 `outcome`、`wikiOutcome`、`pageOutcome` 全部纳入 `shouldRetry`。
- 回归用例：`1098-c28-link-arbitration.test.mjs:105`。红态首轮 `wikiCalls=1` 即绑定 P/610；绿态首轮 `wikiCalls=1` 只绑 D/810、P 不绑，第二轮 `wikiCalls=2`、候选 610/611。
- 独立反证：本人另跑对照组（Wiki 404、`/artists/810` 有真实锚点）输出 `accounts=[["D","810"],["P","610"]]`，请求含 `/wiki_pages/d_artist`、`/artists/810`；回退路径未被破坏。

### C28-05 · HTML 非链接字段进入强证据路径 — **未闭合（FAIL）**

- 改法核对：`src/server/platform/artist-record-links.js:4` 改为 `/(?:^|\s)href\s*=\s*(?:"([^"]*)"|'([^']*)')/gi`，`data-href` / `x-href` 不再命中；用例 `1098-c28-link-arbitration.test.mjs:134` 绿态通过。
- 但 review 指出的根因是「正则在**整段 HTML** 上匹配」。本次只收紧了 `href` 前的字符，没有把匹配限制在真实标签属性内；注释、脚本字符串、其它属性值、转义代码块中的 ` href=` 仍会进入强证据路径。可复现证据见 §3。

### C28-06 · 按名补查不得读取另一条记录的外链 — CLOSED

- 改法核对：`src/server/platform/adapters/yandere.js:147` 的 `own` 校验；`danbooru.js:125,131` 同名校验后不取记录 urls、也不读按名寻址的 Wiki；画师页仍按本记录 ID 读取（`danbooru.js:139-146`）。
- 回归用例：`1098-c28-link-arbitration.test.mjs:148`。红态 Y/710 被绑 P/610；绿态只有 `Y/710`（manual），无候选、无 `/ajax/user/610?full=1`。
- 独立反证：本人对 D 跑同名不同 ID（绑定 D/810、`/artists.json` 仅返回 899 且 899 有 P/610 链接），输出 `accounts=[["D","810","manual"]] candidates=[]`，无 `/ajax/user` 请求。

### C28-07 · 无本地样本的已绑定 Y 记录进入外链发现 — CLOSED

- 改法核对：`startup-discovery.js:328` 的画师过滤改为「有本地作品 **或** 有已绑定/唯一 pending 的 Y/D 记录」；`:352-365` 无 P 时读取记录链接；`:374-381` 无 P 批次时走 `reconcileLinkCandidates`。
- 回归用例：`1098-c28-link-arbitration.test.mjs:163`。红态 `/api/identify` 建档后运行发现 `requests=[]`、仍只有 `Y/710`；绿态绑定 `P/610`、候选清空、`/ajax/user/610?full=1` 发生。

---

## 3. FAIL 证据：C28-05 根因未闭合

### 3.1 类别与位置

- 类别：需求义务失真（`REVIEW.md §1.1`），同时触及「不得给不存在的东西加判定」（最高要求第 4 项）。
- 位置：`src/server/platform/artist-record-links.js:4`（本轮改动的正则）；消费链 `src/server/identity/startup-discovery.js:181-190`（线索解释与核实）、`:209-235`（自动绑定）。

### 3.2 复现（本人实跑，生产适配器 + 生产仲裁，仅 HTTP 站点为夹具）

在 `tests/integration/identity/_startup-source-discovery-fixture.mjs` 的临时 SQLite/图库/环回 HTTP 上，把 Y 记录 `urls` 置空、Wiki 页返回以下任一 HTML（均**没有真实锚点**）：

```html
<!-- old profile: <a href="https://www.pixiv.net/users/610">former</a> -->
<div title="see href='https://www.pixiv.net/users/610'">Text only</div>
<pre>&lt;a href="https://www.pixiv.net/users/610"&gt;link&lt;/a&gt;</pre>
```

实测：

```
accounts = [["Y","710","auto"],["P","610","auto"]]
requests = ["/ajax/user/610?full=1"]
```

即：注释、`title` 属性值、转义代码块中的 `href=` 仍被 `externalLinksOfHtml` 当作外链，经 `pixivClues` 解释为账号线索、`verifyPixivAccount` 核实后自动绑定 P/610。纯函数层同样可复现：`externalLinksOfHtml('<pre>&lt;a href="https://www.pixiv.net/users/610"&gt;link&lt;/a&gt;</pre>')` 返回该 URL。

### 3.3 为什么不是「已闭合」

- review 的根因句是「`HREF` 正则在整段 HTML 上匹配」；本次改动只排除了 `-href` 前缀，没有改变「整段匹配」这一根因。
- 这与 `REVIEW.md §5` 已沉淀的「HTML 词法类问题严禁正则渐进拼补」相冲突：继续用 `\s` 边界拼补，会把同一类误判留到下一轮。
- 现有绿态只证明 `data-href` 一个实例；同一函数对注释/脚本/属性值/转义代码的误判仍在，属同一义务段（非链接内容不得进入强证据路径）。

### 3.4 整改方向（供分诊）

- 把外链提取改为按标签/属性扫描：只接受真实标签上的 `href` 属性，跳过 `<!-- -->`、`<script>`/`<style>` 内容与其它属性值；可用一个小型状态机（与 `REVIEW.md §5` 的 WHATWG 口径一致），不要求引入第三方解析器。
- 补纯函数用例：真实锚点、`data-href`、`x-href`、注释内锚点、`title` 内 `href=`、转义代码块、相对 URL、`mailto`、`user:pass@`、畸形百分号（同时关闭 r1 W-01）。
- 现有 `data-href` 用例必须保持绿态。

---

## 4. 直接消费方联动回归

- `listArtistCandidates` 新增 `display_name` / `evidence`（`candidate-reads.js:15-18`）：消费方 `startup-discovery.js:119/239/375` 与既有测试均已适配；`notification-domain.js:41/58` 走 `listPending` → `getCandidate`，返回形状不变。全量 0 fail。
- `autoAssociate` 的 weak 分支改委托 `queueCandidate`（`binding.js:204-208`）：返回字段 `strength/queued/candidateId` 保留，新增 `changed` 为附加字段；既有调用方（`identify`、`createArtistFromIdentification`）不受影响。
- `fetchArtistLinks` 为 Y/D 适配器新增公开面，唯一生产调用方是 `wiring/startup-identity.js:108-126`；夹具已登记 `fetchArtistLinks`/`fetchUser`，既有用例默认 `artistLinks:false` 时返回空结果，请求面不变。
- 既有不变量回归：`1098-catalog-start.test.mjs:130`「Y 补充检索 503 不阻止本地 P 证据」仍通过；`1098-startup-artist-lifetime`、`1098-startup-source-discovery`、`640`、`832`、`946` 相关用例在全量中均通过。
- `export-contract` 快照 `modules=486 seq=274/1 missing=0 state=28`，与 r2 快照一致；改动文件无 `extends`，未新增 `@state-holder` 或模块级可变状态。

---

## 5. 最高要求五项核对

1. **功能完整**：C28-01/02/03/04/06/07 均有红→绿用例与独立反证；C28-05 的非链接内容误判仍可复现，本项**不成立**。
2. **模块化**：依赖方向未反转（`identity/artist-links.js` 只依赖 `platform/profile.js`、`platform/source-url.js`；适配器只依赖 `platform/artist-record-links.js`）；无 `extends`；无未登记模块级可变状态；`CODE_COUNT=0`。`startup-discovery.js` 17,079 B，仍低于 20 KB，但已接近上限，后续整改应把 HTML 词法提取留在 `platform/artist-record-links.js`，不要继续堆入该文件。
3. **禁止补丁套补丁**：候选写入、证据合并、候选更新、外链事实、Pixiv 线索解释各一处权威；但 C28-05 的 `\s` 边界拼补属于对同一 HTML 词法问题的渐进修补，按 §3.4 应一次性改为标签/属性扫描。
4. **禁止给不存在的东西加判定**：新增导出均有生产调用方（`mergeEvidence`、`queueCandidate`、`updateCandidate`、`pixivClues`、`externalLinksOfHtml`、`recordUrlsOf`、`fetchArtistLinks`）；但注释/属性值中的 `href=` 正是「给不存在的外链加判定」，本项**不成立**。
5. **修改空间**：证据合并、记录枚举、仲裁、改名各自收敛在对应职责文件；同一事实只有一种表示（候选证据只在候选行/账号证据列）。C28-05 的整改应保持这一边界，不新增第二套外链提取。

---

## 6. WARNING / 观察（不阻断本轮除 C28-05 外的结论）

- **W-01**：`externalLinksOfHtml` 仍无纯函数用例（r1 W-01 未关闭）；本轮 C28-05 整改应一并补齐 §3.4 的 10 类输入。
- **W-02**：`reconcileLinkCandidates` 仍未包 `repo.transaction`（r1 W-02）；自动绑定与候选状态更新是两次提交，中途失败可能留下「已绑定 + 仍 pending」候选。未构造真实故障，维持 WARNING。
- **W-03**：C28-02 的跨轮「已有 pending 候选合并证据」分支目前只有本人临时 probe 证据，仓库内无用例；建议补一条预置候选再跑发现的用例。
- **O-01**：P 自动绑定决策同时存在于 `reconcileSource`（`:64-85`）与 `reconcileLinkCandidates`（`:209-235`）。两者输入不同（P 批次 / 仅链接），当前条件语义等价；按 `REVIEW.md §4.2` 不重开 r1 已放行结构，记观察。
- **O-02**：`git status` 另含约 80 个 `artifacts/` PNG 改动（既有截图产物，非本轮代码候选）；提交时应只提交 `src/`、`tests/` 与本报告相关文件，避免把截图二进制混入。

---

## 7. 结论

C28-01、C28-02、C28-03、C28-04、C28-06、C28-07 的根因已由代码门控与红→绿用例闭合，定向与全量门禁全绿，`CODE_COUNT=0`，四支校验器、需求包核查与归属快照均 PASS。C28-05 只关闭了 `data-href` 一个实例；review 指出的「整段 HTML 匹配」根因仍在，注释/属性值/转义代码块中的 `href=` 可复现地进入强证据路径并自动绑定 P/610。按最高要求第 1、4 项，本轮不予通过。

CLOSING28_FIRST_R3: FAIL
