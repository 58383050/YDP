# CLOSING-28 独立一审 r6

B02 · seq 1098。基线为 `artifacts/closing-28/review-r3.md`（R3-01、R3-02），整改依据为 `artifacts/closing-28/rem-r5.md`。本轮复核两项既有阻断、本轮 Diff（`src/server/identity/startup-discovery.js` 仲裁段与 `tests/integration/identity/1098-c28-link-arbitration.test.mjs` 新增用例）及直接消费方的联动回归。

候选为 `HEAD=92214ece13802eb25fad7ebfe6f5383300ab1670` 加当前工作树。`src/`、`tests/` 共 18 个相对 HEAD 的改动和新增文件；按路径排序、以 LF 拼接「文件 SHA-256 空格 路径」所得 SHA-256 为 `fb9c4afedce88a672143dde9970f9b8319afef453c5386026cd83baec4158cf9`，验证前后逐字节一致。独立验证使用 Node `v24.21.0`。

## 一、R3-01 · 同账号候选转自动绑定时合入旧证据

**实现。** `startup-discovery.js:87–94`：自动绑定前从活跃 `pending` 中取出同 UID 候选，用 `mergeEvidence`（`binding.js:179–187`，候选/绑定证据合并的唯一去重实现）合并本轮证据与旧候选证据，把 `local_work_candidate` 统一转 `local_work_author` 后经 `autoAssociate → writeBinding` 写入，成功创建绑定后把该候选置 `confirmed`。旧候选的 `cross_link`/`homepage_link` 与旧本地作品证据不再只留在候选行。

**用例。** `1098-c28-link-arbitration.test.mjs:306–335`（`1098 C28-08 a pending same-account candidate keeps its evidence when auto-bound`）：预置 P/610 `pending` ＋ `cross_link`（`https://www.pixiv.net/artworks/61`），本轮核实 `homepage_link`（`https://www.pixiv.net/users/610`）；断言 `bindingEvidence` 恰为这两条，候选 `610=confirmed`。

**独立复现。** 用 `review-r3.md` 原复现脚本（仅预置 P/610 `pending`＋`cross_link`）运行当前候选，实得：

```text
{"name":"pending-same","bindings":[["610",["cross_link","homepage_link"]]],"statuses":[["610","confirmed"]]}
pass 3 / fail 0
```

**红态敏感性。** 用 Node `registerHooks({ load })` 在进程内把 `:76–96` 替换为 r4 逻辑（`existing.every(pending 且同 UID)`、`existing[0]`、无证据合并），同一输入实得 `bindings: [["610",["homepage_link"]]]`，断言失败、退出 1；`rem-r5-red.log` 亦记录 C28-08 失败。新用例确实能捕获该缺陷。

**结论：原阻断关闭。**

## 二、R3-02 · 已否认的另一 UID 不阻挡唯一已核实账号

**实现。** `startup-discovery.js:76–86`：冲突判定只取活跃 `pending`（`active`），要求它们全部指向本轮账号；`denied` 行只按 UID 收集（`deniedUids`），仅当被否认的正是本轮账号时阻断。同 UID 的 `pending` 行从同一 `active` 列表取得（`:87`），不再使用可能命中 denied 行的 `existing[0]`。

**用例。** `1098-c28-link-arbitration.test.mjs:337–363`（`1098 C28-09 a denied other account does not block the only verified account`）：预置并否认 P/611，本轮唯一核实 P/610；断言 P/610 自动绑定、P/611 保持 `denied`。

**独立复现。** 同一脚本三组输入，实得：

```text
{"name":"pending-same","bindings":[["610",["cross_link","homepage_link"]]],"statuses":[["610","confirmed"]]}
{"name":"denied-other","bindings":[["610",["homepage_link"]]],"statuses":[["611","denied"]]}
{"name":"denied-same","bindings":[],"statuses":[["610","denied"]]}
pass 3 / fail 0
```

另补一组边界（仓库用例未直接覆盖）：P/611 保持 `pending`、本轮核实 P/610，实得 `{"bindings":[],"statuses":[["610","pending"],["611","pending"]]}`——未决的异账号仍阻断自动绑定，两个方向都未被放宽。

**红态敏感性。** r4 逻辑下 `denied-other` 实得 `bindings: []`（无 P 绑定），断言失败、退出 1。

**结论：原阻断关闭。**

## 三、直接消费方与联动回归

- `candidate-reads.js:15–18` 的 `listArtistCandidates` 增补 `display_name`、`evidence`；`evidence` 列为 `TEXT NOT NULL DEFAULT '[]'`（`src/server/db/migrations/001_identity.sql:42`），解析不会遇到空值。两个消费方 `startup-discovery.js:131,219`、`binding.js:190` 均按新增字段使用；对外候选投影仍经 `candidateView` 过滤 `catalog_tag`（`identify.js:27,38`、`notification-domain.js:58`），未新增对外暴露面。
- `binding.js:189–201` 的 `queueCandidate` 成为候选唯一写入/合并点，`autoAssociate` 弱证据分支（`:204–213`）委托它；`reconcileSource` 的队列循环（`startup-discovery.js:98–107`）改用它并传播 `changed`。候选/绑定证据的去重仍只有 `mergeEvidence` 一处实现（收集期的内联判重见 W-01）。
- 归属快照：`node tools/export-contract.mjs --seqs 1098` → `modules=486 seq=274/1 missing=0 state=28`；`startup-discovery.js` 的 `exports`/`imports` 与 r4 快照逐项一致，`stateHolders=[]`，仅 `bytes` 由 15,458 变为 16,227。产物与 `rem-r5-contract-snapshot.json` 逐字节一致（SHA-256 `194cd4cb…0302`）。
- 定向命令 `337/337` 通过，覆盖 identity 全套、platform 1098、adapters、row13 跨源、946/832 启动链（见下表）。

## 四、独立门禁

| 门禁 | 实际输出 |
| --- | --- |
| 定向命令（`review-r3.md` 同款，见下） | `tests=337 pass=337 fail=0 cancelled=0 skipped=0`，`duration_ms=152708.5726`，退出 0 |
| `node --test --test-concurrency=1 --test-reporter=tap`（洁净复跑） | `tests=2806 pass=2805 fail=0 cancelled=0 skipped=1`，`duration_ms=770825.6174`，退出 0 |
| `src/`、`tests/` 代码后缀 `Length -gt 20000` | `FILES=1440 CODE_COUNT=0`，最大 `tests/integration/waterfall/view.test.js`（19,926 B） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`（未实现 35 / 已实现 27 / 待依赖 9 / 不涉及 4），退出 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1980`，退出 0 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`G=536 files=102 zip_compared=true`，退出 0 |
| `git diff --check -- src tests` | 退出 0 |
| `node tools/export-contract.mjs --seqs 1098` | `modules=486 seq=274/1 missing=0 state=28`；`startup-discovery.js` 的 `exports`/`imports`/`stateHolders` 与 r4 一致，仅 `bytes` 变化 |

```powershell
node --test --test-concurrency=1 --test-reporter=tap `
  'tests/integration/identity/*.test.mjs' 'tests/integration/platform/1098-*.test.mjs' `
  tests/integration/platform/adapters.test.js tests/integration/platform/row13-cross-source.test.js `
  tests/unit/platform/1098-artist-record-links.test.mjs 'tests/integration/**/640-startup-library-scan*' `
  'tests/integration/**/1098-catalog-start*' 'tests/integration/**/832-r18-presence-sample*' `
  'tests/integration/**/946-startup-autorename*' 'tests/unit/b12/946-*.test.mjs' 'tests/unit/b12/832-*.test.mjs'
```

**全量首跑说明（如实记录）。** 第一次全量（与 `verify-readers` 等命令并行）出现 1 条与本轮模块无关的失败：`tests/integration/download/736-tagged-y-name-rescan.test.js:31`，错误 `Download did not complete`，并伴随测试结束后的 `database is not open` 未处理拒绝（拆除竞态）。该文件不 import 任何 identity/startup-discovery 模块；单文件复跑 `1/1 pass`，随后无并发干扰的洁净全量复跑 `2806/2805/0 fail`。判定为负载导致的拆除竞态，不计入本轮回归。

## 五、最高要求五项

1. **功能完整（本轮范围通过）。** R3-01、R3-02 各有可运行证据：`1098-c28-link-arbitration.test.mjs:306–335,337–363`，加上独立复现输出与 r4 替换后的红态失败。两组输入都直接读取 `repo.listAccounts().bindingEvidence` 与 `repo.listArtistCandidates()` 的 SQLite 结果，不是声明。seq 1098 的归属未变，本轮未新增欠账。
2. **模块化通过。** 改动留在 `src/server/identity` 领域层唯一仲裁函数内：无新导出（模块唯一导出仍是 `discoverPendingIdentities`）、无新 import 边、无 `extends`、无模块级可变状态（快照 `stateHolders=[]`）；文件 16,227 B < 20,000 B；领域行为由无 UI 的集成用例覆盖。
3. **禁止补丁套补丁通过。** `reconcileLinkCandidates` 已不存在（全仓无命中）；作品回链与记录外链共用 `reconcileSource` 一个仲裁点，候选状态规则只此一处；证据合并复用 `mergeEvidence`，绑定写入仍只经 `autoAssociate → writeBinding`。未新增覆写、旁路或兼容层。
4. **禁止给不存在的东西加判定通过。** `active`/`deniedUids` 都只消费 `denyCandidate`、`queueCandidate` 实际产生的行；`pending?.evidence ?? []` 的两条分支都可达（本轮无同 UID 候选时为 `[]`）；无新增公开面、无不可达回退、无「以后可能」校验。`pending` 唯一性由 `binding_candidate_pending_unique`（`001_identity.sql:46–47`）保证，`active.find` 不会漏并同 UID 的第二条待审行。
5. **修改空间通过。** 阻断语义收敛为一个谓词（活跃 `pending` 必须同 UID；`denied` 仅本 UID 阻断），`existing` 只读一次，证据转换仍是一次 `map`，输入只多一个旧候选数组。见下方两条观察，均为非阻断的既有信号。

## 六、观察（非阻断）

- **W-01** `startup-discovery.js:179–181` 的 `addLinkCandidate` 内联「kind+url 去重」与 `mergeEvidence` 是同一谓词的两处写法。行为一致、非本轮改动；后续触及该函数时可收敛为 `mergeEvidence(entry.evidence, [evidence])`。
- **W-02** `startup-discovery.js:99` 的 `known` Map 由无 `ORDER BY` 的候选行构造。同一 UID 同时存在 `denied` 与 `pending` 时，以后出现的行作为判定依据；当前 rowid 顺序使新建的 pending 在后，未观察到证据丢失，属潜在顺序依赖。
- **W-03** `artifacts/B02/fill.json` 的 1098 行已为 `已实现`，但 `ev` 仍只列 CLOSING-16 的账号/端口用例；本轮 C28 用例的可运行证据记在 `rem-r5.md`，按「记账回填并入施工」由主控在收口时与 `rule-table.md` 同步再生。

## 结论

R3-01、R3-02 均已按 `review-r3.md` 关闭，并有独立复现与红态敏感性证据；定向与洁净全量测试、体积、四支校验器、需求包核查均通过，候选指纹在验证前后一致。本轮未改动 `src/`、`tests/` 或既有证据文件；`export-contract` 产物与既有 rem-r5 快照逐字节一致。

CLOSING28_FIRST_R6: PASS
