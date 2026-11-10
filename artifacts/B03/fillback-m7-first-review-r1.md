# B03 记账收尾（M7）一审报告（只读）— r1

判据 = 项目最高要求（五项原文照抄）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满且证据可回查。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：**账目是否准确**（不是「功能是否已实现」）。判 `未实现` 是本单合法结论；不因「B03 想收口」而逼 `未实现→已实现`，也不许无生产调用链的行冒充 `已实现`。本单只读：未改 `src/`、`tests/`、`ledger/`、勾选表 CSV、`fill.json`、`fillback-m7-report.md`。BATCH_PLAN.md §6.1 判定分支 D 与本单 §2 各条同时适用。

---

## §0 候选自核（先核哈希，不一致即 FAIL/1）

| 候选 | 字节 | SHA-256 | 自核 |
|---|---:|---|---|
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | 282602 | `8ad7319f…9071` | 一致 |
| `artifacts/B03/fill.json` | 337983 | `05f7314d…93d5` | 一致 |
| `artifacts/B03/fillback-m7-report.md` | 24129 | `96cd7e6d…18cc` | 一致 |

实跑 `sha256sum` + `wc -c` 三件全等派单值 → **PASS**。

## §1 作者四项声明核对（独立复核，不采信自述）

| 声明 | 复核手段 | 结论 |
|---|---|---|
| ① 32 行占位→实态同步（25 未实现 / 7 待依赖） | CSV 全 121 B03 G 行状态分布 | 见 §2 A1；占位词已清零 |
| ② 复核 31 行 `未实现`，2 行升级（seq 184→G-CAND-192、474→G-CAND-495） | `fill.json` `m7` 标记仅 2 处（L482/L670），id 对应 192/495，`status=已实现` | 升级动作属实；**升级是否成立见 C12/C13** |
| ③ SUP-06 已实现 / SUP-11 未实现 / SUP-13 未实现 | CSV L543/548/550 状态列 | 状态属实；**SUP-06 证据锚点见 D14** |
| ④ B03 G 行 121 = 66 已实现 / 26 待依赖 / 29 未实现，B03 不能收口 | 以 `fill['rows']`（dict，按 seq 键）取 121 个唯一 G id → CSV 状态列 | **精确复现 66/26/29**，0 missing、0 占位、0 OTHER；不能收口结论一致 |

## §2 逐项核对（A1–A5 / B6–B11 / C12–C13 / D14–D17 / E18–E21）

### §A 记录层

- **A1 状态取值只用三种合法形态 — PASS**。对 121 个 B03 G 行状态列做归一化：仅 `已实现/已验收`(66)、`待依赖 @Bxx（…）`(26)、`未实现`(29)，`OTHER`=0，残留 `未设定/未验收/未设计`=0。派单同步的 32 行无自造措辞。
- **A2 两列非空且带可回查锚点 — PASS（附观察 N02）**。32 行 `新工程实现位置` 32/32 含 `文件:行`（如 `probe-plan.js:8`、`ArtistRow.vue:47-48`、`SourceButtons.vue:64`）；`实际证据` 13/32 直接含 `文件:行`，另 19 行仅引报告路径+段（如 `见 artifacts/B03/fillback-fix-report-r7.md`、`fill.json 对应 seq status=待依赖（r7 改判）`）。因该单元格三列合看时 `新工程实现位置` 恒有 `文件:行`，判 PASS；19 行 EV 偏薄列 N02。
- **A3 7 行 `@Bxx` 与 `fill.json` `depends` 精确一致 — PASS**。以 `fill['rows'].values()` 取 `depends`、正则抽 CSV `@B\d\d`：G-CAND-151 `['B02','B12']`、152 `['B04']`、174 `['B04','B08']`、180 `['B08']`、181 `['B08']`、499 `['B08']`、520 `['B08']` **7/7 全等**；扩到全部 26 条 B03 待依赖行 **0 mismatch**。（首轮脚本误把 dict 的键当记录遍历，`depends` 全空，已修正为 `.values()`。）
- **A4 G-CAND-177 三列一致 + 改写锚点真实 — PASS**。状态 `未实现`（CSV 与 fill.json 一致）；`新工程实现位置` 含 `probe-plan.js:8`(COOLDOWN_MS)、`probe-plan.js:103`(withinCooldown)、`human-actions.js:94`(autoCheckPaused)、`probe-runner.js:68`(runProbe)；`实际证据` 记「(乙) 无生产调用链判未实现；三列登记 源 169｜目标 614/616｜B04；规格层用例 human-actions.test.js:144 保留」。`routes.js:12` 构造 runner、`:22` 只解构 `{repo,clock,publish}` 丢弃 runner（见 B7），锚点均可回查。
- **A5 结构未变 — PASS**。556 行（表头+555 数据），BOM `efbbbf`=真、CRLF=556=LF，表头与 `_intake` 原件逐字相同，新增 id=19、删除 id=0。

### §B 内容层（`未实现` 须「无可运行交付或无生产调用链」）

- **B6 定义型符号 — PASS**。`grep -rn` 于 `src/`：`falsifyAlias`、`restoreAlias`、`listAttributionsByMainArtist`、`societyWorksForArtist`、`effectiveOwnership`、`planAfterCatchup` 各 1 命中（仅定义）；`pLinkState` 6 命中全在写/状态链、`src/web` 0 命中。判 `未实现` 成立。
- **B7 探针簇 — PASS**。`runProbe` 仅 `probe-runner.js:22/:65/:125` + `human-actions.js:52` 注释，生产调用方 0；`routes.js:12` `createProbeRunner` 构造后 `:23` 丢弃 runner；`main.js` 装配只传 `health.repo`，测试装配非生产。155/156/158/159/162/163/164/166/167/172/173/175/176/177/179 均无生产链，`未实现`/`待依赖` 成立。
- **B8 G-CAND-160（seq 153）— PASS**。02 原件 R07=B：240 天停用→下一档 120 天→再下一档 360 天。`planAfterCatchup` 算出 stage=3/360 仅在册、生产调用方 0；生产的 `applyProbeResult`→`planAfterVerdict` 按完成核验次数推进。作者记 `未实现（未接线，非不符）` 可辩护。
- **B9 G-CAND-165（seq 158）— PASS**。`platform/profile.js:13/:22` 为通用模板，`:1-12` 自述真实平台 URL 规则 PENDING；原件 H04=B 要求逐平台真实 URL 结构 → `未实现` 成立。
- **B10 G-CAND-194/202（seq 186/194）— PASS**。`ArtistPanel.vue:307` `if (before.length === 0 || next.length === before.length) return;` 同长早退仍在；反例 `[1,2,3]→[1,3]` 未解 → 维持 `未实现`。
- **B11 G-CAND-199/203（seq 191/195）— PASS**。`grep -rniE "新增.{0,4}位|新增画师" src/web/ src/server/` → 0 命中。§6.1(b) 不成立（无已交付载体可挂依赖）→ 只能 `未实现`，不得 `待依赖`，判定正确。

### §C 两处升级（最高风险）

- **C12 G-CAND-192（seq 184）— FAIL → B03M7-E01**。三要素核对：`type: TYPE_LABEL[primary]`（`primary` 来自 `faults[].kind`，标签为常量映射）、`reason: faults.find(f => f.kind === primary).detail`（`m3-env.js:104/:132-139` 经仓储持久边界写入真实故障事件 detail，`noReason` 故意不写 detail）、**`manual: '已进入人工处理'`（`SourceButtons.vue:179`，硬编码字面量）**。原件 V11=B 要求「解释……以及**是否已进入需要人工处理的状态**」＝状态相关值；常量恒为「已进入」，不能表达否定态，且 G181「不得凭临时错误误标成人工待办」下会误标。`account-buttons-visual.spec.js:222-236` 仅断言子串 `人工处理`，不断言状态依赖，测试抓不住该缺陷；`account-buttons-interaction.spec.js:171-185/:201-221` 是真实导航断言（hash + `review-workbench` 可见），非截图——这部分成立。但派单明定「三要素须来自真实故障记录而非常量；三要素是硬编码判 FAIL」，第三要素违约，本轮 `未实现→已实现/已验收` 的升级不完整 → **FAIL**。
- **C13 G-CAND-495（seq 474）— PASS**。`ArtistRow.vue:27` `<span v-if="isSociety" class="artist-row__society">社团</span>` 为行内常驻（非 hover/tooltip）；社团行无勾选、无 `SourceButtons`、无成员账号（`reception.test.js:75` 断言 `society.accounts === undefined`；`row-state.spec.js:162-187` 断言社团不标、个人行不标）。「持续显示」成立。仅锚点 `:223-236` 实为 `:223-235` 漂 1 行（N05），实质不受影响。

### §D 三条 SUP

- **D14 SUP-06 — FAIL → B03M7-E02**。唯一性非通知合并：`review.js:76-88` 合并分支返回既有 `item.id`（`created:false/merged:true`），无 SSE 消费者参与路径；参与者变更走 `appendEvidence(...{type:'participant_update'})`（`:84/:110`）不入 key；`listItems` 恒 1、`panel.counts.total=2` 不膨胀、`account_fault` 0 行；`sup-06-coop-review-unique.test.js` 两例（含 SQLite RAISE → 500、零半条、重试成功）实跑绿。`subject_key` 为 pid / `acct:<id>:homepage_404`，不含参与者列表 → 唯一性不破。**但**：`新工程实现位置`（CSV L543）与报告 §C（L115）均写 `UNIQUE(kind,subject_key)（008 迁移）结构防线`；实测 `UNIQUE (kind, subject_key)` 在 **`002_attribution.sql:14`**，`008_attribution_columns.sql` 无任何 UNIQUE（仅追加 `p_link_state` 等非键列）。`已实现/已验收` 行的结构防线证据锚点指向不含该约束的文件，回查即断 → **FAIL**（详见 E02）。
- **D15 SUP-11 — PASS**。`src/server/crawl/` 不存在；`src/` 全域无 crawl/download 目录；`grep -rniE "localStorage|sessionStorage|偏好|preference" src/web/` → 0 命中；无 `ui_pref/settings/preference/user_pref` 表。五类中三类域真未建 → 是「未实现」非「缺测试」，不改性质。`sup-11-exception-exit-snapshot.test.js:1-9` 只验已建成两类、其余跨批登记，不代验。
- **D16 SUP-13 — PASS**。同三类域缺失；「重启后搜索框为空、无草稿、不自动应用」无可执行 UI 断言，仅 `sup-13-restart-snapshot.test.js:45-112` 验结构前提（无 draft/session/keyword 表）+ 3 份快照不变，非重启行为由 e2e seq 185/189 承接。`未实现` 成立。
- **D17 §C「B03 不能收口」声明 — PASS**。CSV SUP-06=`已实现/已验收`、SUP-11=`未实现`、SUP-13=`未实现`；121 G 行仍 29 `未实现` + 26 `待依赖`。声明与 CSV 实态一致，无矛盾。

### §E 回归 / 守恒

- **E18 四校验末行 — PASS**。`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B03`；`PASS ZERO-READER keys=542`（本轮实跑）。
- **E19 `node --test` 全绿 — PASS**。裸 `node --test`（自动发现）= `tests 641 / pass 640 / fail 0 / skipped 1`，与作者声明一致；`package.json` 的 `npm test`（`tests/unit/** + tests/integration/**` 窄 glob）= `tests 550 / pass 549 / fail 0 / skipped 1`。两路 `fail 0`。（`decisions.test.js:347` 的 `bad port` 栈为测试内刻意注入错误路径的日志，被捕获，`fail 0` 佐证。）e2e 不在 `node --test` 内 → N03。
- **E20 未改产品文件 — PASS**。`git status --short -- src/ tests/` = 96 行（与派单基线一致）；三候选 mtime 11:24–11:29，M7 期间 `src/` 最新 `src/web/main.js` 05:59、`artifacts/B03/` 除三候选外最新 `prove-it-second-review-r2.md` 06:49，均早于 10:56。
- **E21 `fill.json` 仅 seq 184/474 变 — PASS**。`grep -o m7 fill.json` = 2（L482/L670，对应 G-CAND-192/495）；另有 13 条 `F17-*` 带 `2026-11-10` 属 M6 期既有内容，非本轮。`git diff --numstat` 874/716 为 r7–r10 对旧 HEAD 的既有欠账，非 M7 引入。

---

## §3 FAIL 清单

### B03M7-E01（C12 / 最高要求第 1 项 + 派单 C12）

- **位置**：`src/web/artist-panel/SourceButtons.vue:179` `manual: '已进入人工处理',`；派生证据 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` G-CAND-192 行 `状态=已实现/已验收`；`artifacts/B03/fill.json` L479–483（seq 184，`status=已实现`，ev 写「悬停三要素（类型/原因/**人工处理态**）SourceButtons.vue:46-49」）。
- **事实**：悬停三要素中 `type`（由真实 `faults[].kind` 选标签）、`reason`（`faults.find(...).detail`，来自 `m3-env.js:104` 经仓储持久的真实故障事件 detail）为数据派生；第三要素 `manual` 是**硬编码字面量**，恒为「已进入人工处理」，不读取任何状态、不能表达「是否已进入」的否定态，且原文 G181 禁止「凭临时错误误标成人工待办」。e2e `account-buttons-visual.spec.js:224` 只断言 `toContainText('人工处理')` 子串，未断言状态依赖；`fill.json` ev 把「人工处理态」锚到渲染模板 `:46-49`，而常量实际在 `:179`，证据未暴露派生处。原件 `_intake/.../G_CURRENT_EFFECTIVE_CLEAN.json:1202` V11=B 逐字要求「……以及**是否已进入需要人工处理的状态**」。三要素未全部来自真实故障记录/状态，本轮把该行从 `未实现` 升为 `已实现/已验收` 不成立。
- **违反**：最高要求第 1 项（功能完整：V11=B 要求的状态相关第三要素未落地却标 `已实现/已验收`，账目把未完整实现记为已验收）；派单 §2 C12「三个要素必须来自真实故障记录而非常量」「若……三要素是硬编码，判 FAIL」。
- **修法**：二选一，均须回一审（内容层）：(a) 令 `manual` 取自真实状态（如 `health.state` / 故障记录上的 `manual_handling` 标志 / 对应 `review_item` 是否存在），使提示能同时表达「已进入」与「未进入」；并在 e2e 增补否定态样本，断言两种态的不同文案（不得只断子串），`fill.json` ev 改锚 `:173-180` 派生处；(b) 复核后确无法满足 V11=B，则撤回本轮升级，G-CAND-192 回到 `未实现`，同步 CSV 状态与 `验收计划` 列（见 N04）。不得保留 `已实现/已验收` + 常量第三要素。

### B03M7-E02（D14 / 最高要求第 1 项 + 派单 A2·D14）

- **位置**：`artifacts/acceptance/G_需求到新实现_验收矩阵.csv` L543 SUP-06 `新工程实现位置` 单元格「……（UNIQUE(kind,subject_key) **008 迁移结构防线**；……）」；`artifacts/B03/fillback-m7-report.md` §C L115「SQLite `UNIQUE(kind,subject_key)`（**008 迁移**）结构防线」。
- **事实**：`UNIQUE (kind, subject_key)` 实际在 **`src/server/db/migrations/002_attribution.sql:14`**；`008_attribution_columns.sql` 仅追加 `yid/main_artist_id/p_link_state/status/…` 等非键列，`grep -n UNIQUE` 0 命中，其头注释亦自述「只追加新编号文件、不改 002」。008 确为报告 L47/L99/L103 所引 `p_link_state` 等列的正确归属，但 UNIQUE 约束不在其中。`已实现/已验收` 行的结构防线证据锚点指向不含该约束的文件，按「实际证据可回查」回查即断；派单 D14 明列「`UNIQUE(kind,subject_key)` 是否真在 `008` 迁移里」为核验点，答案是否。
- **违反**：最高要求第 1 项（功能完整：实际证据须可回查，现为错误锚点）；派单 §2 A2（锚点真实、可回查）/ D14（008 迁移核验）。注：SUP-06 的**判定结论本身成立**（唯一性由 `review.js:76-88` 合并链 + 集成测试 + 002 的 UNIQUE 共同支撑，RAISE 注入可证），本 FAIL 仅针对账目中的错误锚点，修法为改字，不改判、不牵动功能。
- **修法**：CSV L543 `新工程实现位置` 与报告 §C L115 的「008 迁移结构防线」改为「`002_attribution.sql:14` 结构防线」；008 在报告 L47/L99/L103 作为 `p_link_state` 等列归属的引用保持不变。此为记录层改字；重算两候选字节/哈希、按 §5 重审触发线确认是否需回一审。

---

## §4 观察项（不影响 FINAL）

- **N01**：`artifacts/B03/rule-table.md` 与 CSV/fill.json 不同步——G-CAND-192(L74)、G-CAND-495(L96)、G-CAND-196(L207) 仍 `未实现`（CSV/fill.json 为 `已实现`）。该文件 mtime 03:58:08，非 M7（11:24–11:29）所动、不在三候选内，属 §7.2 既有三账一致欠账，收口案另修；本单不据此判 FAIL。
- **N02**：A2 中 19/32 行 `实际证据` 仅引报告路径+段，无直接 `文件:行`；因 `新工程实现位置` 恒带 `文件:行` 判 PASS，建议补锚以便回查。
- **N03**：e2e（`playwright test`）不在 `node --test` 内；C12/C13 的「实跑绿」由本单读 spec 源码核对断言成立，但未在本轮执行、无 M7 e2e 实跑日志入 `artifacts/B03/`。E19 的 641/0 仅覆盖 `node --test`。不推翻 C12/C13 判定（spec 含真实导航断言）。
- **N04**：CSV `验收计划` 列 G-CAND-192/495 仍为「500px覆盖、跨源身份证据…；测试待实现」而 `状态=已实现/已验收`，升级后计划列未刷新；该列不在 A2 三列口径内，建议随 E01 修法一并刷新。
- **N05**：C13 锚点 `ArtistPanel.vue:223-236` 实为 `:223-235`（漂 1 行）；`ArtistRow.vue:27` 行内 `社团` span 正确，实质不受影响。
- **N06**：裸 `node --test`(641) 与 `npm test` 窄 glob(550) 发现范围不同，两路 `fail 0`；无需动作，仅记账口径说明。

## §5 结论

记录层 A1/A2/A3/A4/A5、内容层 B6–B11、C13、D15/D16/D17、守恒 E18–E21 均 PASS；作者四项声明经独立复核基本属实，121 G 行 66/26/29 精确复现，「B03 不能收口」结论正确。两项不成立：C12 升级的第三要素为硬编码常量（E01）、SUP-06 的 UNIQUE 约束被错记到 008 迁移（E02）。二者均为账目准确性缺陷，各带明确违反条款与可落字修法。

FINAL: FAIL/2
