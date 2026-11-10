# B03 M7 记账收尾 · 整改 r4 报告（回应二审 r1 FAIL/4）

日期：2026-11-10 ｜ 执行：主控会话（记录层＋记账判定，未改 `src/`、`tests/`、`.git/hooks/`、`artifacts/B04/`）

判据＝项目最高要求五项（派单原文照抄）；本报告 §五项自证 逐条表态。本轮四条二审问题全部接受、无反驳项（各条所引源码/原文均经本人实读核对与二审一致）。

## 一、四条逐项处置

### E01 — G-CAND-495（seq 474）：撤回 r2b 升级 → 未实现

- 改在哪：CSV `G-CAND-495` 行三列；`fill.json` seq 474 `status/loc/ev`；`rule-table.md` seq 474 行 `[6]/[8]/[9]`（[5] 原文列、[7] 验收计划列一字未动）。
- 改成什么：状态＝`未实现`（精确四值）。实现位置列写明「列表混排与行内类型标识段已交付……整行状态＝未实现，因原文第二段『社团出现条件』义务段未闭合」；证据列写明 `societies.js:37` status 仅由 name 有无定 confirmed/pending_evidence、`:80-87` listForPanel 只按 confirmed 过滤，均不核账号证据与既有实际接入/可用条件（原文见 `G_CURRENT_EFFECTIVE_CLEAN.json` G-CAND-495 第二段），缺段属本批内部义务、不属他批（§6.1(c) 不成立）→ 未实现；「社团类型标识持续可见」子义务单独表述已交付（`ArtistRow.vue:27` + `row-state.spec.js:162-182` 实跑绿 + `reception.test.js:75`）。原「M5 已交付行内标识、缺口闭合」整行升级表述已全部移除。

### E02 — G-CAND-174（seq 166）：撤销待依赖 → 未实现

- 改在哪：CSV `G-CAND-174` 行三列；`fill.json` seq 166 `status/loc/ev`（`depends: ['B04','B08']` 删除）；`rule-table.md` seq 166 行 `[6]/[8]/[9]`。
- 改成什么：状态＝`未实现`。证据列写明「`recordTrusted404`（faults.js:24）唯一调用点在 `probe-runner.js:51`，而 `createProbeRunner` 仅在 `routes.js:12` 构造、`runProbe`/`deliverResult` 无生产调用方；`routes.js:79` 是只读 `faultsForAccount`（faults.js:74），非归并写入」→ §6.1(b) 不成立。原 loc 中「faults.js:24/:69 ← routes.js:79」的不实生产链表述已删除；局部已交付段（纯函数＋单测 3 例）保留在实现位置列。

### E03 — rule-table.md seq 184（G-CAND-192）：错误交付证据清除

- 改在哪：`rule-table.md` seq 184 行 `[6]/[8]`（[9] 状态维持 `未实现`）。
- 改成什么：`[6]/[8]`＝fill.json seq 184 `loc`/`ev` 逐字原文（脚本断言相等）。原「局部已实现 悬停精简提示含真实故障类型、可核实原因、**是否需人工**…」表述已删除——该表述与源码冲突（`SourceButtons.vue:179` `manual` 仍为硬编码常量、不读 `review_item.status`）且与另两账（未实现）冲突。新版写明 manual 硬编码、`review_item.status` 查询链止于 `ReviewWorkbench.locateByIssue`、未接入悬停提示、`acct:` 无 review_item 投影。

### E04 — CSV B03 121 行状态列精确化（93 行，脚本处理）

- 改在哪：`artifacts/acceptance/G_需求到新实现_验收矩阵.csv` B03 121 个 G 行中 93 行（其余 28 行原值已是 `未实现`，未动）；fill.json 与 rule-table 状态列同步。
- 处理方式：脚本处理（非手改）。脚本路径 `D:\tmp\r4_apply.py`（临时脚本，实跑后已按会话卫生清理；核心逻辑如下，可复核）：
  1. 以 `ledger/BATCH_PLAN.json` B03 assignments 196 条为准取 121 个唯一 G id 白名单，其他批次行一律跳过；
  2. RFC4180 行级解析（BOM/CRLF 保持，整行重序列化仅限被改行）；
  3. 状态变换：`已实现/已验收`→`已实现`；`待依赖 @Bxx（…）`→`待依赖`＋后缀以 `；` 追加到证据列末尾；`未实现（…）`→`未实现`＋括号内说明同样追加证据列；`未实现` 不动；
  4. 495/174 两行为特例（三列整体改写，见 E01/E02）；
  5. 守卫断言：改动恰 93 行、plain 未实现恰 28 行、总行数不变、fill 仅两条记录变化、rule-table 仅三行变化。
- 改成什么：93 行中 91 行后缀剥离（65 行 `已实现/已验收`、26 行 `待依赖 @Bxx（…）`、2 行 `未实现（提示卡归 @B08…）`——495/174 在其中按特例改写），后缀说明全部迁到证据列、依赖批号 `@Bxx` 保留行内可查（A8）；fill.json `rows[*].status` 与 rule-table 状态列同步后，三账在 B03 121 行上**原值逐行相等**（A2/A3＝0）。

## 二、A1—A9 自核实跑输出

```
A1 状态取值集合 = ['已实现', '待依赖', '未实现'] | ⊆ 四值: True
A2 CSV vs fill 不等数 = 0 []
A3 CSV vs rule-table 不等数 = 0 []
A4 四态 = 已实现 64 / 待依赖 25 / 未实现 32 / 其他 0 (合计 121)
   fill 全 196 行分布 = {"已实现": 94, "待依赖": 43, "未实现": 59}
A5 174 状态 = 未实现 | ev 含 probe-runner.js:51: True | 含 无生产调用: True
A6 495 状态 = 未实现 | ev 含 societies.js:37: True | 含 接入: True | 含 可用条件: True
A7 rule-table 184 局部已实现 命中: False | status: 未实现 | [6]==fill.loc: True | [8]==fill.ev: True
A8 待依赖行数 = 25 | 行内无 @B 的行 = 0 []
A9 git status --short -- src/ tests/ = 96 行；src/tests 最新 mtime = 2026-11-10 05:59:35.142024400 +0800
```

（A1—A8 由自核脚本逐项断言输出；A9 由 `git status --short -- src/ tests/ | wc -l` 与 `stat -c '%y'` 实跑，与开工前基线完全一致——本轮零代码改动。）

## 三、其他 gate

```
node tools/verify-batch-plan.mjs        → 末行 PASS V1–V7
node tools/verify-batch-table.mjs B03   → PASS T6 fill 键集合 — 196 键全部命中 / PASS T7 fill 行对齐 — 已填行 id 全部对齐 / 统计：待依赖 43 / 已实现 94 / 未实现 59 / PASS BATCH-TABLE B03
node tools/verify-schedule.mjs          → 末行 PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-readers.mjs           → 末行 PASS ZERO-READER keys=542
Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000 → count = 7（与本轮改前一致，未触碰这 7 个文件）
node --test                             → tests 641 / pass 640 / fail 0 / skipped 1（既有跳过），全绿
```

## 四、终态四态计数与三账一致性

- B03 G 行（唯一 id 121）：**已实现 64 / 待依赖 25 / 未实现 32 / 其他 0**。
- fill 全 196 行：已实现 94 / 待依赖 43 / 未实现 59（与 rule-table 状态分布一致，`verify-batch-table` 统计行同值）。
- 三账一致性：CSV↔fill 原值逐行相等（126 条 G 记录含 5 条引用记录）、CSV↔rule-table 逐行相等、全 196 条三账 `MISMATCH=0`。

## 五、四件候选最终字节与 SHA-256

（终态值同时登记于 `fillback-m7-report.md` 文末权威节，两处一致。）

- `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`：`213678357fd968540f3b9a90b8f9c9571499b87cbd42c6cdec10400e418e6c57` · 283558 B
- `artifacts/B03/fill.json`：`3298908179a33360b7f56b53d81e0f5109d2c8fc6f149b7dece9a523396fd985` · 338471 B
- `artifacts/B03/rule-table.md`：`e49260140c97eb4860e52c4ed479f911d614024da70fe97519c4933a45a8bc51` · 507108 B
- `artifacts/B03/fillback-m7-report.md`：见该文件文末「本轮终态候选哈希（权威·单处表示）」节（口径：全文删除末尾空行与末行哈希值行后，`\n` 连接、末尾补一个 `\n`，对所得字节串求 sha256 与字节数）。

## 六、五项自证

1. **功能完整**：本轮只改记账判定与状态列文字，`src/`/`tests/` 零改动（A9 守恒）；判定变化全部有据——495 缺「出现条件」义务段（本批内部，§6.1(c) 不成立）、174 写入链无生产调用方（§6.1(b) 不成立），均按 §6.1 只能判未实现，未降级为待依赖回避；终态四态 64/25/32，B03 仍不能收口（SUP-11/13 未实现如旧），未因收口诉求放宽。
2. **模块化**：零代码改动，依赖方向不变；fill seq 166 删除 `depends` 与改判一致（未实现无他批依赖点），不产生新的跨批耦合表述。
3. **禁止补丁套补丁**：E04 把状态列后缀剥离为精确四值、后缀说明迁证据列，是消除「同一状态事实带后缀/不带后缀两种表示」的重复表示，状态权威值收敛为 fill 的三值单处来源；未新建旁路、兼容层；rule-table 三行 [6]/[8] 逐字取 fill 权威字段，未自造第三份表述。
4. **禁止给不存在的东西加判定、校验**：两条改判的依据是 grep 全量命中（`recordTrusted404` 唯一调用点、runner 无调用方）与源码实读（`societies.js:37/:80-87`），如实记未实现；未给未建域伪造证据，也未把只读查询（`routes.js:79`）冒充写入链。
5. **必须留下良好的修改空间**：后缀说明迁证据列后信息零丢失（依赖批号仍行内可查，A8）；改动严格限于 B03 121 行与三本账对应行，其他批次零触碰；三账原值逐行相等后，后续改判只需动 fill 权威字段再同步两处镜像，改动空间收窄。

## FINAL

FINAL: 4/4 已改，A1—A9 全通过
