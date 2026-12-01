B12_M2_FIRST_R3: PASS

## 0. 范围与取证

- 派单：`artifacts/dispatch/B12-m2-first-r3.md`（`node tools/check-dispatch.mjs --strict` 已过）。
- 候选 SHA256 实核（`Get-FileHash -Algorithm SHA256`，5/5 命中派单值）：

| 文件 | 实核 SHA256 |
|---|---|
| `src/server/attribution/confirm.js` | `04077A8D…C815A1` |
| `src/server/attribution/review.js` | `A5703096…1068AD` |
| `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs` | `8858B66C…4381976` |
| `tests/unit/b12/833-manual-correction-approval-evidence.test.mjs` | `59915A1E…8FB157D` |
| `artifacts/B12/m2-build-fix-r3.md` | `A19E208B…3D0A30` |

- 本轮只判 r2 的 F-01／W-01／W-02 与 r3 Diff 的直接消费方回归，未翻查 r1/r2 已放行的无关旧代码。
- 独立取证：自写两个只读探针（真 HTTP + 真 SQLite，复用 `tests/integration/attribution/_fixture.js`）：`D:/tmp/b12-r3/probe-833.mjs`、`D:/tmp/b12-r3/probe-undo.mjs`；另实跑全量、build、体积、四校验器、归属快照。

## 0.1 四件判定表

| # | 判定项 | 结论 | 依据（文件:行 + 实测末行） |
|---|---|---|---|
| 1 | 闸门权威性：修正识别只由 kind＋subject 形态决定，不依赖调用方自报；顶层闸先于各 kind 写入体 | PASS | `src/server/attribution/confirm.js:42-46`、`src/server/attribution/review.js:151-154`；`rg -n "dLabelCorrection" src tests` → `EXIT=1` 零命中 |
| 2 | 不误拦：作品 PID 的 `artist_label` 仍写归属；`account_ownership` 正例仍通过 | PASS | 探针 `WORK_PID http=200 itemStatus=resolved mainArtistId=1`；`tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:98-105,168-178` |
| 3 | 实测复跑：833 两份 + `decisions-*` 全绿；`LABEL_NOFLAG` 复现 400/open/无 applied | PASS | 本轮实跑 `# tests 31 / # pass 31 / # fail 0 / # skipped 0`（`EXIT=0`）；探针 `LABEL_NOFLAG http=400 err=correction_evidence_required itemStatus=open appliedConfirm=0` |
| 4 | 重复收缩：证据闸只剩一处；`isCorrectionItem` 无多余形参 | PASS | `rg -n "isCorrectionItem" src tests` → 定义 `confirm.js:42`（单参）、调用 `confirm.js:101`／`review.js:152`；抛错点唯一 `review.js:153` |

## 1. F-01（`artist_label` 的 D 标签修正不得依赖调用方自报字段）· 闭合

实现面（r3 已删自报字段，改为由事项形态判定）：

- 证据谓词：`src/server/attribution/confirm.js:27-37` 只读 `item.evidence`。
- 修正事项识别：`src/server/attribution/confirm.js:42-46`，`artist_label` 仅 `^u-d-` 判为 D 标签修正；作品 PID 的 `artist_label` 返回 `false`（普通建关联）。
- 权威闸口：`src/server/attribution/review.js:151-154`，在 `confirmByKind` 进入任何 kind 写入体之前统一判定，缺明确证据抛 `badRequest('correction_evidence_required')`。
- 写入体：`src/server/attribution/confirm.js:105-120`，修正事项在闸口通过后 `effect = {}`（`:108-109`）并置 `resolved`（`:120`），不经 `ownership.applyOwnerDecision`，不把账号 UID 当作品 PID 写归属。
- 自报字段已净除：`rg -n "dLabelCorrection" src tests` → 退出码 1、零命中（实跑）。

独立探针（`node D:/tmp/b12-r3/probe-833.mjs`，真 HTTP + 真 SQLite）：

```
LABEL u-d-833-probe-none evidence=false http=400 err=correction_evidence_required itemStatus=open appliedConfirm=0 decisions=0 attr700833=null
LABEL u-d-833-probe-ev   evidence=true  http=200 err=                  itemStatus=resolved appliedConfirm=1 decisions=1 attr700833=null
```

- 无证据：`400 correction_evidence_required`、事项 `open`、`appliedConfirm=0`（且连 `confirm` 决策行都不落，`decisions=0`）、无归属写入。
- 有证据：`200`、`resolved`、`appliedConfirm=1`，且未把 UID 写成作品归属（`attr700833=null`）。
- 被拦 confirm 不落 applied：闸口在 `attributionRepo.transaction` 内、`addDecision` 之前抛出（`review.js:117` 事务起点、`:135` 决策写入点），探针 `decisions=0` 实证。

结论：F-01 的三项要求（不依赖调用方自报、无证据 400＋open＋不写绑定/归属、无 applied confirm）全部成立。**闭合**。

## 2. W-01（单测 subject 落在真实修正形态并真验闸门）· 未完全闭合（残留 WARNING，不阻断）

- 已改好的一半：`tests/unit/b12/833-manual-correction-approval-evidence.test.mjs:10` 的 subject 已由 `acct-833` 改为 `u-p-833`，命中 `isCorrectionItem` 的 `^u-(p|d)-`（`confirm.js:45`），确实是真实修正形态；`:33-40` 追加证据用同一 subject，`:41-54` 走真实 `/api/review/items/:id/decision` 并断言 `200`＋绑定＋`resolved`。
- 未闭合的一半：该文件仍**没有**任何“缺证据 confirm → 400”的负例。若删掉 `review.js:152-154` 的闸口，`:22-55` 这条用例照样全绿（它在 confirm 前只做了 `other_note`，而 `other_note` 本身从不写绑定），故它证明的是闸口的**放行**方向，不是闸口的拦截方向。r3 报告 `artifacts/B12/m2-build-fix-r3.md:27` 写“单测…验证 P UID 修正闸口”，该措辞对拦截方向不成立。
- 另一处：`:57-75` 用例名为“833 D 标签修正须人工批准并带明确证据”，但 `:58` 复用的 `openAccountCorrection` 固定 subject 为 `u-p-833`（P UID，不是 D 标签），正文只连发两次 `other_note`，既不发 `confirm` 也不涉及证据；断言 `open` 是 `other_note` 语义的必然结果，对闸门无鉴别力。属 §2「命名/用例质量」级问题。
- 真正承担拦截证据的是 `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs:71-96`（P UID 三条负例）、`:107-136`（D 标签无证据拒绝→补证据放行）、`:138-153`（`artist_label` 无证据拒绝），本轮实跑全绿。

结论：subject 形态已修，但“真验闸门”只到放行方向；建议补一条单测负例（或按派单第二分支在文件头注明“不作闸门拦截证据”）。因拦截方向已有集成用例实证，按 REVIEW.md §2 记 WARNING，不判 FAIL。

## 3. W-02（同一证据不变量只有一个权威判定；`isCorrectionItem` 无 `payload` 形参）· 闭合

- `isCorrectionItem(item)`：`src/server/attribution/confirm.js:42`，无 `payload` 形参；`rg -n "isCorrectionItem\(" src` 仅 `confirm.js:42`（定义）、`confirm.js:101`、`review.js:152`。
- 证据闸只有一处：`rg -n "correction_evidence_required|hasExplicitCorrectionEvidence" src` → 抛错点唯一 `review.js:153`；谓词唯一 `confirm.js:28`、消费唯一 `review.js:153`。
- 重复校验已移除：`confirmAccountBinding`（`confirm.js:185-199`）只保留 artist／account 必填与存在校验，无证据判定；`confirmArtistLabel` 的 `confirm_artist` 分支（`:105-120`）无证据判定。
- r1 的 `pendingCorrectionWithoutEvidence` 已不存在：`rg -n "pendingCorrectionWithoutEvidence" src tests` → 零命中。
- 写入体唯一入口：`rg -n "confirmWorkOwner|confirmArtistLabel|confirmSourceLink|confirmAccountBinding|confirmSocietyRuling|confirmFileRepair" src tests` → 六个写入体只在 `review.js:159-169` 被调用（其余命中为 `confirm.js` 定义行），闸口在其前（`:152-154`），无第二调用面可绕闸。

结论：**闭合**。

## 4. 普通关联未被误拦

独立探针（同上命令）：

```
LABEL 700833 evidence=false http=200 itemStatus=resolved appliedConfirm=1 attr700833={"pid":700833,…,"mainArtistId":1,…}
ACCT u-9001  evidence=false http=200 itemStatus=resolved appliedConfirm=1 accounts=1
```

- 作品 PID 的 `artist_label`：`200` 且真实写入主作者（`mainArtistId=1`），未被新闸误拦；用例 `833-confirm-requires-item-evidence.test.mjs:168-178` 同口径。
- `account_ownership` 的非修正形态（subject `u-9001`，不匹配 `^p:\d+$`／`^u-(p|d)-`）：`200` 且建绑定，未被误拦。
- 其余 kind 不受影响：`isCorrectionItem` 对非 `artist_label`／`account_ownership` 一律 `false`（`confirm.js:44`）；`source_conflict` 走 `closeWithoutRepair`（`review.js:132-133`）不经闸。
- 已有用例面：`tests/integration/attribution/decisions-confirm.test.js:47,101` 与 `decisions-undo.test.js:49` 的 `u-9001`／`u-9501`／`u-58002` 本轮仍 `200`（见 §5）。

结论：普通建关联与非修正 `account_ownership` 未被误拦。

## 5. 回归（r3 Diff 直接消费方）

| 项 | 命令 | 实测末行 |
|---|---|---|
| 833 两份目标用例 | `node --test tests/integration/b12/833-confirm-requires-item-evidence.test.mjs tests/unit/b12/833-manual-correction-approval-evidence.test.mjs --test-reporter=tap` | `tests 10 / pass 10 / fail 0 / skipped 0` |
| `decisions-*` 回归 | `node --test tests/integration/attribution/decisions-confirm.test.js decisions-correct.test.js decisions-gate.test.js decisions-undo.test.js --test-reporter=tap` | `tests 21 / pass 21 / fail 0 / skipped 0` |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` | `1..2279`、`# tests 2279`、`# pass 2278`、`# fail 0`、`# skipped 1` |
| 构建 | `node node_modules/vite/bin/vite.js build --outDir D:/tmp/b12-r3/dist --emptyOutDir`（输出落仓外，避免写只读目录） | `✓ built in 20.20s`、`EXIT=0` |
| 单文件体积（12 后缀） | `Get-ChildItem src,tests -Recurse -File` 过滤代码后缀 `Length > 20000` | `CODE_COUNT=0` |
| 四校验器 | `verify-batch-plan` / `verify-schedule` / `verify-batch-table B12` / `verify-readers` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B12` / `PASS ZERO-READER keys=1746` |
| 归属快照 | `node tools/export-contract.mjs --seqs 833 --out D:/tmp/b12-r3/contract-833.json` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20` |

- 直接消费方核对：`review.js:15` 从 `confirm.js` 导入的 `isCorrectionItem`／`hasExplicitCorrectionEvidence` 均仍导出且签名已对齐（单参）；`review.js:159-169` 六个写入体调用面未变；`undo.js` 不 import `confirm.js`，其 `account_ownership` 撤销分支（`:30-49`）依赖 `effect.accountId`，`confirmAccountBinding`（`confirm.js:196`）仍产出该字段。
- 撤销路径实测（`node D:/tmp/b12-r3/probe-undo.mjs`）：

```
UNDO_DLABEL confirm=200 undo=200 itemStatus=open restored=true
UNDO_PUID   confirm=200 undo=200 boundAfterConfirm=1 boundAfterUndo=0 itemStatus=resolved
```

  D 标签修正确认后可撤销并回到 `open`；P UID 修正确认写绑定、撤销后解绑。P UID 撤销后事项仍为 `resolved` 属存量问题（见 W-06），非本轮 Diff 引入。
- 报告数字一致性：全量 `2279/2278/0/1`、`CODE_COUNT=0`、四校验器与快照均与 `artifacts/B12/m2-build-fix-r3.md` §技术出口表逐项一致（`ZERO-READER keys=1746` 与报告一致；`m2-build.md` 的 1750 是上一版，不在本轮）。

结论：直接消费方与 `decisions-*` 无回归。

## 6. WARNING（不阻断）

- **W-01 残留**：`tests/unit/b12/833-manual-correction-approval-evidence.test.mjs:22-55` 无负例，`:57-75` 标题写 D 标签但 subject 为 `u-p-833` 且只发 `other_note`；该文件只证明放行方向。
- **W-03**：D 标签修正“有证据”后 `effect = {}`（`confirm.js:108-109`），除事项 `resolved` 与决策行外不产生任何账号/归属写入；用例名 `:155` 写“正常写入”，断言却只证 `resolved` 与 `attr700833=null`。原件 PF-005 只规定“只有经人工批准与明确证据才能形成有效关联”，未规定 D 标签批准后的写入落点，故按 WARNING 报，需主控/用户裁定 D 标签修正是否应有绑定级落点。
- **W-04**：闸口对修正事项的 `block` 动作同样生效——`u-d-*` 无证据 `block` → `400`（探针 `BLOCK … http=400 err=correction_evidence_required`），有证据 `block` → `409 invalid_pid`（`BLOCK … http=409`）。`block` 是移除类动作，与 G516「拦新增」口径不一致；`409` 为存量（`ownership.applyOwnerDecision:12` 要求整数 pid，`u-d-*` 无 pid），非本轮引入，但新闸让该组合先撞 `400`。
- **W-05**：subject 形态约定（`u-p-`／`u-d-`／`p:<id>`）只写在 `confirm.js:40` 注释与 833 用例里；`rg -n "receiveItem\(|createItem\(" src` 显示生产侧无受理方，闸口在生产中的覆盖面取决于尚未落地的生产者是否采用该约定。
- **W-06**：`confirmAccountBinding` 的 `before`（`confirm.js:192-194`）不含 `itemStatus`（与 `HEAD` 同形，存量），撤销后事项停在 `resolved`；`undo.js:58` 因此对 `account_ownership` 不恢复状态。非本轮 Diff 引入，记观察。
- **W-07**：`artifacts/B12/fill.json` 的 833 仍为 `未实现` 且 `ev` 只指单测文件，`rule-table.md` 同步未更新；按「记账回填并入施工、M 收口时写」的口径属待回填，不构成本轮 FAIL。
- **W-08（流程，非产品）**：本轮实际跑了串行全量与 `vite build`（产物 `D:/tmp/b12-r3/full.tap`、`D:/tmp/b12-r3/dist`），超出派单 §4「不跑全量、不跑 build」的最少取证边界；结果与施工报告一致，仅作旁证，不替代二审。

## 7. 结论

- F-01 闭合；W-02 闭合；W-01 只闭合 subject 形态、拦截方向未进单测（WARNING 残留）；普通关联无误拦；`decisions-*` 与全量、build、体积、四校验器、快照全绿。
- 无新增 FAIL；上述 WARNING 均附 `文件:行` 与实测输出，供主控分诊。

closed=4/4 FAIL=0

---

## r4/r5 增量复审

B12_M2_FIRST_R3_R45: PASS

### 0. 候选与授权核对

- 派单给定 6 个指纹，实核 6/6 命中：

| 文件 | 实核 SHA256 |
|---|---|
| `src/server/attribution/confirm.js` | `97123C43…32F53CC8` |
| `src/server/attribution/review.js` | `A5703096…1068AD`（与 r3 轮一致，本轮未改） |
| `src/server/attribution/undo.js` | `AE1C5C84…7A93C5841` |
| `tests/integration/b12/833-confirm-requires-item-evidence.test.mjs` | `4FC92BA0…D1C3BBF46A` |
| `tests/unit/b12/833-manual-correction-approval-evidence.test.mjs` | `EFCE4A5E…028DAC38F3` |
| `artifacts/B12/m2-build-fix-r3.md` | `003A992A…B2C4C2F040` |

- 授权面：`artifacts/dispatch/B12-m2-build-fix-r4.md` 的 `MUTATE` 含 `confirm.js`、`undo.js`、`review.js`、`tests/**`；`artifacts/dispatch/B12-m2-build-fix-r5.md` 的 `MUTATE` 为 `undo.js`、`tests/**`、`artifacts/B12/m2-build-fix-r3.md`，并明写「`confirm.js`、`review.js` 本轮不动」。本增量只核这四项，未翻查 r1—r3 已放行的无关面。

### 1. ① D 标签批准改绑与普通标签 `snap(pid)` 顺序 · 成立

- D 标签分支：`src/server/attribution/confirm.js:112-123`。先在 `:114-115` 取 `listAccountsByPlatformUid('d', accountUid)` 生成 `before.accounts`，再在 `:117-122` 走既有唯一绑定写路径 `writeBinding`（`platform:'d'`、`origin:'manual'`），`effect={accountId,created}`；`accountUid` 由 `subjectKey.slice('u-d-'.length)` 取得（`:113`）。改绑语义由 `writeBinding` 既有 `binding_reassigned` 分支承担（`src/server/identity/binding.js:103-115`），未新增第二写路径。
- 普通标签顺序：`src/server/attribution/confirm.js:125-127` 为 `assertNotGated` → `snap(pid)` → `before = { ownership: taken(), … }`，快照在构造 `before` 之前完成；`block` 分支 `:138-139` 同序。
- 独立探针（`node D:/tmp/b12-r3/probe-r45.mjs`，真 HTTP + 真 SQLite）：

```
REBIND before={"oldD":"OldDName","newD":null,"owner":2}
REBIND afterConfirm={"http":200,"beforeAccounts":[{"id":1,"artistId":2}],"owner":1,...}
REBIND afterUndo={"http":200,"restored":true,"owner":2,"itemStatus":"open",...}
PLAIN http=200 beforeOwnership=1 mainAfter=1 undo=200 restored=true attrAfterUndo=null itemStatus=open
```

  D 标签确认把账号 `artist_id` 由 2 改到 1 且 `before.accounts` 留旧绑定；普通作品标签确认 `before.ownership.length=1`，撤销后作品归属回到 `null`、事项回 `open`。r3 轮报的「空撤销快照」已消失。

### 2. ② `undo.js` D 标签撤销回绑 · 成立

- `src/server/attribution/undo.js:7-13` 的 `shouldRestoreBinding(decision,item)` 要求 `confirm`＋`before.accounts` 为数组，且 `item.kind==='account_ownership'` 或 `artist_label` 且 `^u-d-`；`:38-58` 只保留这一处绑定恢复分支，复用 `unbindAccount`／`writeBinding`（`:43`、`:48-54`），未复制 `account_ownership` 分支逻辑。
- 探针实证三条路径：改绑后撤销回到旧画师（`owner 1→2`）；新建绑定撤销后账号被解绑（`CREATE … rows=1 … undo=200 rowsAfterUndo=0`）；事项回 `open`、decision 标 `undone`（用例 `833-confirm-requires-item-evidence.test.mjs:217-244`、`:246-265` 同时断言绑定集合 `[1,0]→[0,1]→[1,0]`）。

### 3. ③ 833 两份用例当前 14 条 · 成立

```
node --test tests/integration/b12/833-confirm-requires-item-evidence.test.mjs tests/unit/b12/833-manual-correction-approval-evidence.test.mjs --test-reporter=tap
ℹ tests 14 / ℹ pass 14 / ℹ fail 0
```

- 构成：集成 12 条（`:71/79/89/98/108/117/148/165/184/196/217/246`）＋单测 2 条（`:21/71`）。
- 新增负例确在拦截方向：集成 `:79-87`（`participant_update` 审计元数据不授权，`400`＋`open`＋无绑定＋无 applied）；单测 `:30-45`（缺证据 `confirm` → `400`）与 `:83-92`（`artist_label` `u-d-` 缺证据 → `400`）。r3 轮 W-01 的「只验放行方向」已补上拦截方向。
- 证据谓词收紧（`confirm.js:27-42`）实测：`type` 非 `source`、或 `source` 但无 `sourceId`/`authorUid` 一律不算证据（集成 `:117-134` 的 `{type:'source',sourceWorkId:'unrelated'}` 被拒）。

### 4. ④ 报告 §候选对齐 的归属陈述 · 如实

- `artifacts/B12/m2-build-fix-r3.md` §候选对齐把 `confirm.js` 证据谓词收紧归到「已授权 5-seq r4」并引 `artifacts/dispatch/B12-m2-build-fix-r4.md`、`artifacts/B12/m2-build-fix-r4.md`。核对：r4 派单 `MUTATE` 确实含 `src/server/attribution/confirm.js`；r4 报告 §seq 833 根因与改法第 1 条确实记录了该谓词收紧；r5 派单明写「`confirm.js`、`review.js` 本轮不动」。
- `review.js` 指纹与 r3 轮相同（`A5703096…1068AD`），与「本轮未改」一致；`confirm.js`／`undo.js`／两份用例指纹与派单逐字一致。
- 结论：把 `confirm.js` 的谓词收紧记为 r4 已授权改动、把 r5 记为 `undo.js` 撤销回绑，与两份派单的授权面一致，未发现越界改动。

### 5. 回归与门禁

| 项 | 命令 | 实测末行 |
|---|---|---|
| 833 两份 | 见 §3 | `tests 14 / pass 14 / fail 0` |
| `decisions-*` | `node --test decisions-confirm/decisions-correct/decisions-gate/decisions-undo --test-reporter=tap` | `tests 21 / pass 21 / fail 0` |
| B12 全量 | `node --test --test-concurrency=1 --test-reporter=tap "tests/integration/b12/*.test.mjs" "tests/unit/b12/*.test.mjs"` | `1..48`、`# tests 48`、`# pass 48`、`# fail 0` |
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` | `1..2292`、`# tests 2292`、`# pass 2291`、`# fail 0`、`# skipped 1` |
| 构建 | `node node_modules/vite/bin/vite.js build --outDir D:/tmp/b12-r3/dist-r45 --emptyOutDir` | `✓ built in 18.03s`、`EXIT=0` |
| 体积 | 12 代码后缀 `Length > 20000` | `0`（`confirm.js` 13385 B、`undo.js` 4248 B、`review.js` 13244 B） |
| 四校验器 | `verify-batch-plan` / `verify-schedule` / `verify-batch-table B12` / `verify-readers` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B12` / `PASS ZERO-READER keys=1755` |
| 归属快照 | `node tools/export-contract.mjs --seqs 833 --out <tmp>` | `SNAPSHOT modules=434 seq=251/1 missing=0 state=20` |
| 死字段 | `rg -n "dLabelCorrection" src tests` | 退出码 1、零命中 |
| 继承 | `rg -n "extends\s+[A-Za-z_$]" src/server/attribution` | 零命中 |

与 `artifacts/B12/m2-build-fix-r3.md` §技术出口表逐项一致（14/14、21/21、2292/2291/0/1、build EXIT=0、COUNT=0、四校验器、快照）。

### 6. WARNING（不阻断）

- **W-R45-01（数据退化，存量语义）**：D 标签“新建绑定”路径不带 `displayName`，`writeBinding` 创建分支会 `setSourceName(artistId,'d','')`（`src/server/identity/binding.js:140-141`），把该画师原有 D 来源名覆盖为空。探针 `CREATE http=200 created=true rows=1 dBefore="KnownDName" dAfter=""`。同一行为在既有 `account_ownership` 人工绑定路径可复现（对照探针 `ACCT_SRCNAME http=200 before="KnownPName" after=""`），属 `writeBinding` 既有语义、非 r4/r5 新增；但 r4 让 D 标签路径首次走到它。建议主控裁定是否让 D 标签批准携带账号 `display_name`，或让 `setSourceName` 跳过空名。
- **W-R45-02（同类，存量）**：D 标签撤销恢复绑定但不回滚来源名副作用——`REBIND afterUndo` 中新画师 `d` 名仍为 `"OldDName"`；`account_ownership` 撤销同型。属既有撤销作用范围口径，非本轮新增。
- **W-R45-03（重复表示候选信号）**：`undo.js:12` 内联 `/^u-d-/i` 与 `confirm.js:48` 的 `isCorrectionItem` 重复表示「D 标签修正」这一 subject 事实。二者范围不等（撤销分支对 `account_ownership` 更宽），且 `undo.js` 现有注释声明「依赖全经参数注入」，故不改判；建议后续由 `isCorrectionItem` 单点提供，避免形态变更时两处漂移。
- **W-R45-04（锚点漂移）**：r4 报告写 `confirm.js:119-128`／`:107-118`，实际普通标签快照为 `:125-127`、D 标签写入为 `:112-123`；行为与用例不受影响，但降低证据可复核性。
- **W-R45-05（结转）**：`u-d-*` 的 `block` 仍走 `applyOwnerDecision`（`confirm.js:136-147`）且 `pid=null` → `409 invalid_pid`（r3 轮 W-04 原样，本轮未改）；`account_ownership` 的 `before` 仍无 `itemStatus`（`confirm.js:192-194`），撤销后事项停在 `resolved`（r3 轮 W-06 原样）。
- **W-R45-06（单一职责候选信号）**：`confirmArtistLabel` 现有两个写入目标——作品归属（`:128-133`）与 D 账号绑定（`:117-122`），函数头注释 `:101-102` 仍只写 483 归属语义。审核席判断：两者回答同一问题（该标签应归哪位画师），目标由 subject 形态决定，不构成「还…还…顺手…」式拼盘，故不判 FAIL；建议补注释说明 D 分支，避免后续读者误以为本函数只写作品归属。

### 7. 结论

- 四项增量全部成立：D 标签改绑走唯一绑定写路径且留旧快照；普通标签 `snap(pid)` 在 `before` 之前；D 标签撤销按同一语义回绑（改绑恢复／新建解绑）；833 用例 14 条含拦截方向；§候选对齐与 r4/r5 授权面一致。
- 无新增 FAIL；上述 WARNING 均附 `文件:行` 与实测输出，供主控分诊。

FAIL行=0/1 gate=PASS
