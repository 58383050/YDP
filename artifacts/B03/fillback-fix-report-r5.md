# B03 账目回填 · r5 整改报告（闭合一审 FAIL / 1 阻断 `B-1-r4-1`）

> 对象：`artifacts/B03/fill.json`、`artifacts/acceptance/G_需求到新实现_验收矩阵.csv`；本轮只读 `src/`、`tests/`、`ledger/`、`tools/`，未修改其中任何文件。
> 方法：不带关键词先验——先对全仓 `src/**/*.{js,mjs,vue}`（50 文件）与 `tests/`（62 文件）建立逐符号生产/测试调用方索引，再对 196 行统一套用同一组实测口径；关键词仅作为「运行期义务」的**统一计数信号**在全部行上同法统计，不用于预筛行。

## 判据 = 项目最高要求（五项原文照抄，缺一不可）

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满（`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`，536 行 G-CAND；项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4，与 G 行同为收口判据）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

输出六项：§1 改前/改后哈希；§2 seq 559 三字段改前/改后摘要；§3 全量 196 行扫描表；§4 本轮改判清单；§5 JSON/CSV 格式实测；§6 五项判据逐条表态。

## 0. 起点哈希核对（实算，与一审 §0 抬头逐字相符）

| 文件 | 改前 sha256 | 字节 | 来源 |
|---|---|---:|---|
| `artifacts/B03/fill.json` | `f6e3a3293ab9d39bc730efcbafeff99ad18613a952468269881bedfc8f3fde61` | 215942 | 一审 §0 给定 + 本轮实算一致 |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `840541dd1c81973c0ef8aebfdf1e6e4bae112f59d0f3ade6bb653ee96e9802ab` | 225366 | 同上 |
| `artifacts/B03/fillback-first-review-r4.md` | `d7ef8e2a6ce863ab083692e6b82cedfc5dca83555230b246abe07d845b43d8fc` | 21276 | 全文已读 |
| `artifacts/B03/fillback-fix-report-r4.md` | `6ca8d46abf0d5c7424a2000abe68124e281d9c38ac41a33d22070446a99ccebf` | 56156 | 只读，未修改 |

起点即被审状态。r4 报告 §5.3 的 26 行并集表不含 559、§5.4 第 366 行「0 行追加漏网」是在「0 调用方」单一子类口径下得出的；本轮按派单要求对「证据充分性／原件全部义务」这一整类重扫 196 行，并撤回该未经全类验证的结论。

## 1. 改前 / 改后哈希（输出项 1）

| 文件 | 改前 sha256 | 改后 sha256 | 改前字节 | 改后字节 | 是否变化 |
|---|---|---|---:|---:|:---:|
| `artifacts/B03/fill.json` | `f6e3a3293ab9d39bc730efcbafeff99ad18613a952468269881bedfc8f3fde61` | `7c77e39ceadf1e005e295157e4e7b8f3b50216382b375b6e9ac29712c1f35913` | 215942 | 217787 | **是** |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `840541dd1c81973c0ef8aebfdf1e6e4bae112f59d0f3ade6bb653ee96e9802ab` | `840541dd1c81973c0ef8aebfdf1e6e4bae112f59d0f3ade6bb653ee96e9802ab` | 225366 | 225366 | **否（字节级相同）** |

CSV 零变更依据（实算，输出项 1 的「再核一下」要求）：seq 559 的 `id=GM-238`；CSV 共 556 行（含表头）、10 列，`规则ID` 以 `GM-` 开头的行 **0**，含 `559`/`GM-238` 的行 **0**；已勾 43 行 = 41 `G-CAND-` + 2 `REQ-D019-2/3`，与一审必核 4 的 41/41 一致。GM 行不在 536 行 G-CAND 勾选表内，故无勾选需回退，CSV 保持 `840541dd…802ab` 逐字节不变。

## 2. seq 559 改前 / 改后三字段摘要（输出项 2）

### 2.1 `status`

| | 值 |
|---|---|
| 改前 | `已实现` |
| 改后 | `未实现` |

### 2.2 `plan`（改前 → 改后；改后只写「怎么验」，无完成判定词）

**改前**：

```
验三点：(1) 恢复检测成功后自动取消归档；(2) 取消归档后账号回到原画师绑定，不新建画师身份；(3) 恢复后纳入正常抓取集合。
```

**改后**：

```
验三点：(1) 已归档账号经可靠恢复检测后是否自动取消归档、回到原画师绑定且不新建身份——恢复事件注入后比对账号状态、artist_id 与身份记录条数；(2) 取消归档后是否重新纳入正常抓取集合——抓取集合成员与 getFetchScope 断言；(3) 该取消归档是否由低频周期复查自动触发、而非仅人工 PATCH 入口——调度登记与 restoreAccount 调用链断言（检测驱动），检查失败仅留痕不影响主流程——故障注入断言。
```

改后 `plan` 不含 `判未实现`/`判为未实现`/`判已实现`/`已验收`/`未闭环`/`移交 B` 任一判定词（脚本逐词断言通过）。

### 2.3 `ev`（旧文逐字作前缀 + 追加一句）

**改前（全文）**：

```
GM_F01.json:1 list[22]（index=23）choice=B；与 seq 560（定期低频检查）、seq 561（恢复后全量补扫）成组；检查调度证据在 B04tests/integration/identity/repository.test.js:169 '559 恢复后自动取消归档、回到原画师、纳入抓取且不新建身份'；全量绿 artifacts/B03/fillback-r1-test.log
```

**改后 = 上述旧文逐字前缀 + 下列追加句**：

```
回填整改 r5(2026-11-08)：局部已实现 恢复后取消归档／回到原画师／纳入抓取／不新建身份的状态迁移助手（src/server/identity/binding.js:251-260；tests/integration/identity/repository.test.js:169-184 为手工调用）；恢复检测与自动触发未闭环（restoreAccount 生产调用方恒为 1，经 binding.js:268 的 ACCOUNT_CHANGES 表→identity/routes.js:56 的 PATCH 人工入口，全 src/ 无定期调度、checkArchivedAccounts/runProbe 生产调用方 0），移交 B04（GM-239/560 同组）
```

追加句只做三件事：登记可回查的局部证据与真实实现锚点 `binding.js:251-260`（补一审 §2.4 建议）、说明缺什么（恢复检测与自动触发无运行期承载）、指明移交 B04（GM-239/560 同组）。判定只由 `status` 承载；`ev` 的「局部已实现 … 未闭环／移交 Bxx」句式与已通过必核 2 的 560/579/561 同形，不与 `status=未实现` 相矛盾，不构成第二判定表达式。

### 2.4 `notes`

追加 `notes[22]` 一条（总数 22→23），登记权威现状 74/122 与逐级取代链：`notes[0]→notes[19](r2 79/117)→notes[20](r3 77/119)→notes[21](r4 75/121)→notes[22](r5 74/122)`。

## 3. 全量 196 行扫描表（输出项 3）

### 3.1 方法（不带关键词先验，统一口径套用全部 196 行）

- **索引**：`_r5_index.py` 去块/行注释与字符串字面量后，按 5 类定义正则（`function` / 箭头 / 函数表达式 / 对象方法简写 / 对象箭头）建全仓符号表：**50 个 src 文件、62 个 test 文件、419 处定义、361 个唯一名**；每个符号分别计 `prod_calls`（src/ 内 `NAME(` / `.NAME(` 调用点）、`prod_refs`（值引用）、`test_calls`（tests/ 内调用点），定义行不计入调用点。
- **锚定**：每行从 `ev`+`loc` 取字面 `src/*.js|mjs|vue` 路径，并把 `ev` 引用的测试文件按显式登记的 23 条`测试文件→src 模块` 别名表展开；取这些模块在索引里的全部函数做实测汇总。
- **原件**：从 `_intake/.../02_现行规则原件_已修正/*.json` 建 904-id 索引；196 行**全部**解析到 `rule` 原文（`G_CURRENT_EFFECTIVE_CLEAN.json` 的 `rule` 为 `list[str]` 时按顶层分项归一，13 条 `F17-UI*` 经 `decision_ref` 回退到 G-CAND 原文）；`NOT-FOUND=0`、`choice 无 rule 字段=0`。
- **每列定义**（均为实算数字，非结论）：`生产调用方数`=该行锚定模块内全部函数的 `prod_calls` 之和；`0调用方函数`=其中 `prod_calls=0` 的函数名单；`测试调用数`=该行锚定模块函数的 `test_calls` 之和；`移交批次`=`ev`+`plan` 中 `B00—B12` 批次标记（正则对贴合写法如「B04tests/」同样命中）；`原件分项`=原件 `rule` 顶层分项数（list 长度 / str 为 1）；`plan断言`=`plan` 按 `[；。]` 切分的非空片段数。
- **判定口径**：`判定`=扫描时（r5 改判前）`status`；`原件义务是否全做`=逐行回原件比对后的结论；`处置`=维持 / 改判。扫描对象为 75 已实现 / 121 未实现；改判后 fill.json 为 74 已实现 / 122 未实现。

### 3.2 196 行机读表

| seq | 判定 | 生产调用方数 | 原件义务是否全做 | 处置 | id | 0生产调用方函数（实测名单） | 测试调用数 | 移交批次 | 原件分项 | plan断言 |
|---|---|---:|---|---|---|---|---:|---|---:|---:|
| 3 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-03 | — | 0 | — | 4 | 3 |
| 10 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-14 | — | 0 | — | 1 | 3 |
| 11 | 已实现 | 272 | 是 | 维持 | G-CAND-15 | countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 318 | B03 | 1 | 3 |
| 12 | 已实现 | 272 | 是 | 维持 | G-CAND-16 | countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 318 | B03 | 1 | 2 |
| 26 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-31 | — | 0 | — | 1 | 3 |
| 45 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-50 | — | 0 | B05 | 1 | 2 |
| 56 | 已实现 | 14 | 是 | 维持 | G-CAND-61 | — | 16 | B03,B05 | 1 | 4 |
| 58 | 已实现 | 6 | 是 | 维持 | G-CAND-63 | — | 19 | B03,B08 | 1 | 9 |
| 63 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-69 | — | 0 | B05,B06 | 1 | 2 |
| 66 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-72 | — | 0 | B12 | 1 | 3 |
| 67 | 已实现 | 272 | 是 | 维持 | G-CAND-73 | countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 318 | B03 | 1 | 3 |
| 72 | 已实现 | 7 | 是 | 维持 | G-CAND-78 | applyArtistNames,falsifyAlias,renameArtist,restoreAlias | 57 | B03,B12 | 1 | 4 |
| 74 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-80 | — | 0 | — | 1 | 4 |
| 119 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-126 | — | 0 | B05,B10 | 1 | 5 |
| 120 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-127 | — | 0 | B04,B05,B08 | 1 | 5 |
| 121 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-128 | — | 0 | B05,B08,B10,B12 | 1 | 5 |
| 122 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-129 | — | 0 | B04,B05,B12 | 1 | 8 |
| 123 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-130 | — | 0 | B04,B05,B06,B12 | 1 | 5 |
| 126 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-133 | — | 0 | B04 | 1 | 6 |
| 127 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-134 | — | 0 | — | 1 | 7 |
| 129 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-136 | — | 0 | B02,B04,B07,B08,B10 | 1 | 8 |
| 143 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-150 | — | 0 | — | 1 | 4 |
| 144 | 未实现 | 23 | 否（本行判未实现） | 维持 | G-CAND-151 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 86 | B02,B03,B06,B12 | 1 | 6 |
| 145 | 已实现 | 8 | 是 | 维持 | G-CAND-152 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 25 | B03,B12 | 1 | 5 |
| 146 | 已实现 | 12 | 是 | 维持 | G-CAND-153 | cumulativeCheckDays,planAfterCatchup | 43 | B03,B08,B12 | 4 | 4 |
| 147 | 已实现 | 12 | 是 | 维持 | G-CAND-154 | cumulativeCheckDays,planAfterCatchup | 43 | B03 | 1 | 3 |
| 148 | 已实现 | 189 | 是 | 维持 | G-CAND-155 | cumulativeCheckDays,planAfterCatchup,checkArchivedAccounts,runProbe,countOpenFaults,listActions | 276 | B03 | 1 | 4 |
| 149 | 已实现 | 189 | 是 | 维持 | G-CAND-156 | cumulativeCheckDays,planAfterCatchup,checkArchivedAccounts,runProbe,countOpenFaults,listActions | 276 | B03 | 1 | 4 |
| 150 | 已实现 | 178 | 是 | 维持 | G-CAND-157 | cumulativeCheckDays,planAfterCatchup,checkArchivedAccounts,runProbe,countOpenFaults,listActions | 252 | B03 | 1 | 4 |
| 151 | 已实现 | 23 | 是 | 维持 | G-CAND-158 | cumulativeCheckDays,planAfterCatchup,checkArchivedAccounts,runProbe | 94 | B03 | 1 | 4 |
| 152 | 已实现 | 189 | 是 | 维持 | G-CAND-159 | cumulativeCheckDays,planAfterCatchup,checkArchivedAccounts,runProbe,countOpenFaults,listActions | 276 | B03 | 1 | 4 |
| 153 | 已实现 | 12 | 是 | 维持 | G-CAND-160 | cumulativeCheckDays,planAfterCatchup | 43 | B03 | 1 | 3 |
| 154 | 已实现 | 5 | 是 | 维持 | G-CAND-161 | — | 25 | B03 | 1 | 3 |
| 155 | 已实现 | 189 | 是 | 维持 | G-CAND-162 | cumulativeCheckDays,planAfterCatchup,checkArchivedAccounts,runProbe,countOpenFaults,listActions | 276 | B03 | 1 | 4 |
| 156 | 已实现 | 11 | 是 | 维持 | G-CAND-163 | — | 24 | B03 | 1 | 4 |
| 157 | 已实现 | 11 | 是 | 维持 | G-CAND-164 | — | 24 | B03 | 1 | 4 |
| 158 | 未实现 | 183 | 否（本行判未实现） | 维持 | G-CAND-165 | cumulativeCheckDays,planAfterCatchup,checkArchivedAccounts,runProbe,countOpenFaults,listActions | 255 | B02,B03 | 1 | 4 |
| 159 | 已实现 | 178 | 是 | 维持 | G-CAND-166 | cumulativeCheckDays,planAfterCatchup,checkArchivedAccounts,runProbe,countOpenFaults,listActions | 252 | B03 | 1 | 4 |
| 160 | 已实现 | 16 | 是 | 维持 | G-CAND-167 | checkArchivedAccounts,runProbe | 76 | B03 | 1 | 4 |
| 161 | 已实现 | 5 | 是 | 维持 | G-CAND-168 | — | 25 | B03 | 1 | 3 |
| 162 | 已实现 | 8 | 是 | 维持 | G-CAND-169 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 25 | B03,B06 | 1 | 4 |
| 163 | 已实现 | 16 | 是 | 维持 | G-CAND-170 | checkArchivedAccounts,runProbe | 76 | B03 | 1 | 5 |
| 164 | 已实现 | 183 | 是 | 维持 | G-CAND-172 | cumulativeCheckDays,planAfterCatchup,checkArchivedAccounts,runProbe,countOpenFaults,listActions | 277 | B03 | 1 | 3 |
| 165 | 已实现 | 26 | 是 | 维持 | G-CAND-173 | checkArchivedAccounts,runProbe | 112 | B03 | 1 | 3 |
| 166 | 未实现 | 18 | 否（本行判未实现） | 维持 | G-CAND-174 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 61 | B03,B08 | 1 | 4 |
| 167 | 已实现 | 183 | 是 | 维持 | G-CAND-175 | cumulativeCheckDays,planAfterCatchup,checkArchivedAccounts,runProbe,countOpenFaults,listActions | 277 | B03 | 1 | 5 |
| 168 | 已实现 | 23 | 是 | 维持 | G-CAND-176 | cumulativeCheckDays,planAfterCatchup,checkArchivedAccounts,runProbe | 94 | B03 | 1 | 4 |
| 169 | 已实现 | 17 | 是 | 维持 | G-CAND-177 | cumulativeCheckDays,planAfterCatchup | 68 | B03 | 1 | 3 |
| 170 | 已实现 | 16 | 是 | 维持 | G-CAND-178 | checkArchivedAccounts,runProbe | 76 | B03 | 1 | 3 |
| 171 | 已实现 | 5 | 是 | 维持 | G-CAND-179 | — | 25 | B03 | 1 | 4 |
| 172 | 未实现 | 31 | 否（本行判未实现） | 维持 | G-CAND-180 | checkArchivedAccounts,runProbe | 137 | B03,B08 | 1 | 5 |
| 173 | 未实现 | 189 | 否（本行判未实现） | 维持 | G-CAND-181 | cumulativeCheckDays,planAfterCatchup,checkArchivedAccounts,runProbe,countOpenFaults,listActions | 276 | B03,B08 | 1 | 3 |
| 174 | 已实现 | 6 | 是 | 维持 | G-CAND-182 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 0 | B03 | 1 | 4 |
| 175 | 已实现 | 6 | 是 | 维持 | G-CAND-183 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 0 | B03 | 1 | 2 |
| 176 | 已实现 | 6 | 是 | 维持 | G-CAND-184 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 0 | B03 | 1 | 2 |
| 177 | 已实现 | 6 | 是 | 维持 | G-CAND-185 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 0 | B03 | 1 | 3 |
| 178 | 已实现 | 6 | 是 | 维持 | G-CAND-186 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 0 | B03 | 1 | 3 |
| 179 | 已实现 | 6 | 是 | 维持 | G-CAND-187 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 0 | B03 | 1 | 3 |
| 180 | 已实现 | 6 | 是 | 维持 | G-CAND-188 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 0 | B03 | 1 | 3 |
| 181 | 已实现 | 6 | 是 | 维持 | G-CAND-189 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 0 | B03 | 1 | 3 |
| 182 | 已实现 | 6 | 是 | 维持 | G-CAND-190 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 0 | B03 | 1 | 3 |
| 183 | 已实现 | 6 | 是 | 维持 | G-CAND-191 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 0 | B03 | 1 | 3 |
| 184 | 未实现 | 11 | 否（本行判未实现） | 维持 | G-CAND-192 | act,buttonStyle,cssVars,data,dotStyle,hoverAccount,openMenu,openReview,viewModels,visibleAccounts | 25 | B03,B06 | 1 | 4 |
| 185 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-193 | — | 0 | — | 1 | 4 |
| 186 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-194 | — | 0 | — | 1 | 6 |
| 187 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-195 | — | 0 | — | 1 | 4 |
| 188 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-196 | — | 0 | B04,B08 | 1 | 5 |
| 189 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-197 | — | 0 | — | 1 | 5 |
| 190 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-198 | — | 0 | — | 1 | 4 |
| 191 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-199 | — | 0 | — | 1 | 4 |
| 192 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-200 | — | 0 | — | 1 | 5 |
| 193 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-201 | — | 0 | — | 1 | 3 |
| 194 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-202 | — | 0 | — | 1 | 5 |
| 195 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-203 | — | 0 | B04,B08 | 1 | 5 |
| 196 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-204 | — | 0 | — | 1 | 5 |
| 465 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-486 | — | 0 | B02,B04,B05 | 4 | 5 |
| 466 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-487 | — | 0 | B04 | 3 | 4 |
| 467 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-488 | — | 0 | B04,B05 | 3 | 6 |
| 468 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-489 | — | 0 | B04,B05 | 3 | 5 |
| 469 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-490 | — | 0 | B05 | 3 | 6 |
| 470 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-491 | — | 0 | B04 | 3 | 4 |
| 471 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-492 | — | 0 | B04 | 4 | 4 |
| 472 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-493 | — | 0 | B02,B04 | 3 | 4 |
| 473 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-494 | — | 0 | B01,B03,B04 | 3 | 6 |
| 474 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-495 | — | 0 | B04 | 3 | 4 |
| 475 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-496 | — | 0 | B01,B03,B04 | 3 | 7 |
| 476 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-497 | — | 0 | — | 3 | 5 |
| 477 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-498 | — | 0 | B04 | 4 | 4 |
| 478 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-499 | — | 0 | B04,B08 | 2 | 3 |
| 479 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-500 | — | 0 | B04 | 3 | 5 |
| 480 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-501 | — | 0 | — | 3 | 6 |
| 481 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-502 | — | 0 | — | 3 | 3 |
| 482 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-503 | — | 0 | — | 3 | 4 |
| 483 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-504 | — | 0 | — | 3 | 4 |
| 484 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-505 | — | 0 | — | 3 | 6 |
| 485 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-506 | — | 0 | — | 3 | 4 |
| 486 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-507 | — | 0 | — | 3 | 5 |
| 487 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-508 | — | 0 | — | 3 | 3 |
| 488 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-509 | — | 0 | — | 3 | 4 |
| 489 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-510 | — | 0 | — | 3 | 3 |
| 490 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-511 | — | 0 | — | 3 | 4 |
| 491 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-512 | — | 0 | — | 4 | 5 |
| 492 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-513 | — | 0 | — | 4 | 6 |
| 493 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-514 | — | 0 | B04 | 4 | 4 |
| 494 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-515 | — | 0 | — | 3 | 3 |
| 495 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-516 | — | 0 | — | 4 | 5 |
| 496 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-517 | — | 0 | — | 4 | 5 |
| 497 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-518 | — | 0 | — | 4 | 5 |
| 498 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-519 | — | 0 | — | 4 | 6 |
| 499 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-520 | — | 0 | B04,B05,B08 | 4 | 4 |
| 500 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-521 | — | 0 | B02,B04 | 4 | 6 |
| 501 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-522 | — | 0 | B02,B04,B05 | 4 | 6 |
| 505 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-526 | — | 0 | B04 | 5 | 4 |
| 506 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-527 | — | 0 | B04,B05 | 5 | 5 |
| 507 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-528 | — | 0 | B04,B05 | 5 | 5 |
| 508 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-529 | — | 0 | B04,B05 | 5 | 5 |
| 509 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-530 | — | 0 | B04,B05 | 5 | 4 |
| 510 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-531 | — | 0 | B04 | 4 | 5 |
| 511 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-532 | — | 0 | B04,B05 | 5 | 5 |
| 512 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-533 | — | 0 | B05 | 5 | 5 |
| 513 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-534 | — | 0 | B04,B05 | 5 | 6 |
| 537 | 已实现 | 29 | 是 | 维持 | GM-001 | autoAssociate,confirmArtist,registerArtist | 162 | B03 | 1 | 3 |
| 538 | 已实现 | 29 | 是 | 维持 | GM-002 | autoAssociate,confirmArtist,registerArtist | 162 | B03 | 1 | 3 |
| 539 | 已实现 | 29 | 是 | 维持 | GM-003 | autoAssociate,confirmArtist,registerArtist | 162 | B03 | 1 | 3 |
| 540 | 已实现 | 29 | 是 | 维持 | GM-004 | autoAssociate,confirmArtist,registerArtist | 162 | B02,B03 | 1 | 2 |
| 541 | 已实现 | 7 | 是 | 维持 | GM-005 | applyArtistNames,falsifyAlias,renameArtist,restoreAlias | 57 | B03 | 1 | 3 |
| 542 | 未实现 | 29 | 否（本行判未实现） | 维持 | GM-009 | autoAssociate,confirmArtist,registerArtist | 162 | B03,B05 | 1 | 3 |
| 543 | 已实现 | 29 | 是 | 维持 | GM-010 | autoAssociate,confirmArtist,registerArtist | 162 | B03,B04,B05 | 1 | 3 |
| 544 | 未实现 | 301 | 否（本行判未实现） | 维持 | GM-011 | autoAssociate,confirmArtist,registerArtist,countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 480 | B03,B04 | 1 | 3 |
| 545 | 未实现 | 301 | 否（本行判未实现） | 维持 | GM-027 | autoAssociate,confirmArtist,registerArtist,countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 480 | B03,B04 | 1 | 3 |
| 546 | 已实现 | 301 | 是 | 维持 | GM-065 | autoAssociate,confirmArtist,registerArtist,countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 480 | B02,B03 | 1 | 3 |
| 547 | 已实现 | 301 | 是 | 维持 | GM-073 | autoAssociate,confirmArtist,registerArtist,countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 480 | B03 | 1 | 3 |
| 548 | 已实现 | 29 | 是 | 维持 | GM-074 | autoAssociate,confirmArtist,registerArtist | 162 | B03,B08 | 1 | 3 |
| 549 | 已实现 | 29 | 是 | 维持 | GM-075 | autoAssociate,confirmArtist,registerArtist | 162 | B03 | 1 | 3 |
| 550 | 已实现 | 7 | 是 | 维持 | GM-090 | applyArtistNames,falsifyAlias,renameArtist,restoreAlias | 57 | B03 | 1 | 7 |
| 551 | 未实现 | 301 | 否（本行判未实现） | 维持 | GM-130 | autoAssociate,confirmArtist,registerArtist,countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 480 | B03,B04,B05 | 1 | 7 |
| 552 | 未实现 | 21 | 否（本行判未实现） | 维持 | GM-131 | effectiveOwnership,resolveArchiveTarget,resolveMainSource,societyWorksForArtist,sourceProjection | 26 | B02 | 1 | 3 |
| 553 | 未实现 | 301 | 否（本行判未实现） | 维持 | GM-132 | autoAssociate,confirmArtist,registerArtist,countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 480 | B03,B04,B05 | 1 | 3 |
| 554 | 未实现 | 301 | 否（本行判未实现） | 维持 | GM-168 | autoAssociate,confirmArtist,registerArtist,countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 480 | B02,B03 | 1 | 3 |
| 555 | 未实现 | 14 | 否（本行判未实现） | 维持 | GM-170 | — | 16 | B02,B03 | 1 | 6 |
| 556 | 已实现 | 301 | 是 | 维持 | GM-213 | autoAssociate,confirmArtist,registerArtist,countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 480 | B03 | 1 | 2 |
| 557 | 已实现 | 301 | 是 | 维持 | GM-236 | autoAssociate,confirmArtist,registerArtist,countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 480 | B03 | 1 | 3 |
| 558 | 未实现 | 301 | 否（本行判未实现） | 维持 | GM-237 | autoAssociate,confirmArtist,registerArtist,countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 480 | B08 | 1 | 5 |
| 559 | 已实现 | 301 | 否：自动触发缺运行期承载 | **改判→未实现** | GM-238 | autoAssociate,confirmArtist,registerArtist,countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 480 | B03,B04 | 1 | 3 |
| 560 | 未实现 | 178 | 否（本行判未实现） | 维持 | GM-239 | cumulativeCheckDays,planAfterCatchup,checkArchivedAccounts,runProbe,countOpenFaults,listActions | 252 | B03,B04 | 1 | 3 |
| 561 | 未实现 | 301 | 否（本行判未实现） | 维持 | GM-240 | autoAssociate,confirmArtist,registerArtist,countAccounts,getFetchScope,listAllAccounts,listEvents,listSelection | 480 | B03,B04,B05,B06 | 1 | 3 |
| 562 | 已实现 | 7 | 是 | 维持 | GM-243 | applyArtistNames,falsifyAlias,renameArtist,restoreAlias | 57 | B03 | 1 | 3 |
| 563 | 已实现 | 7 | 是 | 维持 | GM-294 | applyArtistNames,falsifyAlias,renameArtist,restoreAlias | 57 | B03 | 1 | 3 |
| 564 | 未实现 | 7 | 否（本行判未实现） | 维持 | GM-295 | applyArtistNames,falsifyAlias,renameArtist,restoreAlias | 57 | — | 1 | 3 |
| 565 | 已实现 | 52 | 是 | 维持 | GM-006 | mergeArtistFolders,pending,renameArtistFolder | 47 | B01,B03 | 1 | 12 |
| 566 | 已实现 | 24 | 是 | 维持 | GM-007 | — | 30 | B03 | 1 | 4 |
| 567 | 已实现 | 52 | 是 | 维持 | GM-008 | mergeArtistFolders,pending,renameArtistFolder | 47 | B03 | 1 | 7 |
| 568 | 已实现 | 3 | 是 | 维持 | GM-014 | — | 4 | B03,B05 | 1 | 7 |
| 569 | 已实现 | 189 | 是 | 维持 | GM-025 | listFiles | 147 | B03 | 1 | 3 |
| 570 | 已实现 | 2 | 是 | 维持 | GM-061 | cleanupCount | 10 | B03 | 1 | 3 |
| 571 | 已实现 | 11 | 是 | 维持 | GM-062 | — | 65 | B03,B05 | 1 | 3 |
| 572 | 已实现 | 11 | 是 | 维持 | GM-063 | — | 65 | B03 | 1 | 3 |
| 573 | 已实现 | 11 | 是 | 维持 | GM-064 | — | 65 | B03,B08 | 1 | 3 |
| 574 | 已实现 | 11 | 是 | 维持 | GM-079 | — | 65 | B03 | 1 | 2 |
| 575 | 已实现 | 11 | 是 | 维持 | GM-080 | — | 65 | B03 | 1 | 3 |
| 576 | 未实现 | 2 | 否（本行判未实现） | 维持 | GM-142 | cleanupCount | 10 | B03,B06 | 1 | 3 |
| 577 | 已实现 | 11 | 是 | 维持 | GM-143 | — | 65 | B03 | 1 | 3 |
| 578 | 已实现 | 38 | 是 | 维持 | GM-171 | history | 39 | B01,B03 | 1 | 11 |
| 579 | 未实现 | 38 | 否（本行判未实现） | 维持 | GM-172 | history | 39 | B03,B07 | 1 | 3 |
| 580 | 未实现 | 38 | 否（本行判未实现） | 维持 | GM-173 | history | 39 | B03,B06 | 1 | 3 |
| 581 | 已实现 | 2 | 是 | 维持 | GM-175 | cleanupCount | 10 | B03,B04 | 1 | 3 |
| 582 | 未实现 | 2 | 否（本行判未实现） | 维持 | GM-226 | cleanupCount | 10 | B03,B05,B06 | 1 | 4 |
| 583 | 未实现 | 2 | 否（本行判未实现） | 维持 | GM-227 | cleanupCount | 10 | B03,B05 | 1 | 3 |
| 584 | 已实现 | 2 | 是 | 维持 | GM-228 | cleanupCount | 10 | B03 | 1 | 2 |
| 585 | 已实现 | 189 | 是 | 维持 | GM-251 | listFiles | 147 | B03,B06 | 1 | 3 |
| 586 | 已实现 | 189 | 是 | 维持 | GM-252 | listFiles | 147 | B03,B06 | 1 | 3 |
| 587 | 未实现 | 15 | 否（本行判未实现） | 维持 | GM-272 | cleanupCount | 21 | B03,B06 | 1 | 4 |
| 588 | 未实现 | 3 | 否（本行判未实现） | 维持 | GM-288 | — | 4 | B03,B06 | 1 | 3 |
| 589 | 未实现 | 52 | 否（本行判未实现） | 维持 | GM-289 | mergeArtistFolders,pending,renameArtistFolder | 47 | B03,B06 | 1 | 3 |
| 590 | 未实现 | 52 | 否（本行判未实现） | 维持 | GM-290 | mergeArtistFolders,pending,renameArtistFolder | 47 | B03,B06 | 1 | 3 |
| 591 | 未实现 | 52 | 否（本行判未实现） | 维持 | GM-291 | mergeArtistFolders,pending,renameArtistFolder | 47 | B03,B06 | 1 | 3 |
| 592 | 未实现 | 24 | 否（本行判未实现） | 维持 | GM-292 | — | 30 | B03 | 1 | 3 |
| 593 | 已实现 | 52 | 是 | 维持 | GM-293 | mergeArtistFolders,pending,renameArtistFolder | 47 | B02,B03 | 1 | 4 |
| 1004 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-126 | — | 0 | — | 1 | 2 |
| 1005 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-127 | — | 0 | — | 1 | 2 |
| 1006 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-128 | — | 0 | — | 1 | 2 |
| 1007 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-129 | — | 0 | — | 1 | 2 |
| 1008 | 未实现 | 0 | 否（本行判未实现） | 维持 | G-CAND-130 | — | 0 | — | 1 | 2 |
| 1009 | 未实现 | 0 | 否（本行判未实现） | 维持 | F17-UI04-SOURCE-UI01 | — | 0 | — | 1 | 2 |
| 1010 | 未实现 | 0 | 否（本行判未实现） | 维持 | F17-UI04-CLOSE-01 | — | 0 | — | 1 | 2 |
| 1013 | 未实现 | 0 | 否（本行判未实现） | 维持 | F17-UI01-MAINNAV-CANCEL | — | 0 | — | 1 | 2 |
| 1019 | 未实现 | 0 | 否（本行判未实现） | 维持 | F17-UI04-ACCOUNT-COLOR-V01 | — | 0 | — | 1 | 2 |
| 1020 | 未实现 | 0 | 否（本行判未实现） | 维持 | F17-UI04-ACCOUNT-COLOR-V02 | — | 0 | — | 1 | 2 |
| 1021 | 未实现 | 0 | 否（本行判未实现） | 维持 | F17-UI04-ACCOUNT-COLOR-V03 | — | 0 | — | 1 | 2 |
| 1022 | 未实现 | 0 | 否（本行判未实现） | 维持 | F17-UI04-ACCOUNT-COLOR-V04 | — | 0 | — | 1 | 2 |
| 1023 | 未实现 | 0 | 否（本行判未实现） | 维持 | F17-UI04-ACCOUNT-COLOR-V05 | — | 0 | — | 1 | 2 |
| 1024 | 未实现 | 0 | 否（本行判未实现） | 维持 | F17-UI04-ACCOUNT-COLOR-V06 | — | 0 | — | 1 | 2 |
| 1025 | 未实现 | 0 | 否（本行判未实现） | 维持 | F17-UI04-ACCOUNT-COLOR-V07 | — | 0 | — | 1 | 2 |
| 1026 | 未实现 | 0 | 否（本行判未实现） | 维持 | F17-UI04-ACCOUNT-COLOR-V09 | — | 0 | — | 1 | 2 |
| 1027 | 未实现 | 0 | 否（本行判未实现） | 维持 | F17-UI04-ACCOUNT-COLOR-V10 | — | 0 | — | 1 | 2 |
| 1028 | 未实现 | 0 | 否（本行判未实现） | 维持 | F17-UI04-ACCOUNT-COLOR-V11 | — | 0 | — | 1 | 2 |

**逐行汇总（实算）**：

| 项 | 数字 |
|---|---:|
| 扫描行数 | 196 |
| 改判前 `已实现` / `未实现` | 75 / 121 |
| 改判后 `已实现` / `未实现` | 74 / 122 |
| 已实现行中「有 ≥1 个锚定 src 模块」 | 75 / 75（100%） |
| 已实现行中「锚定模块含 0 生产调用方函数」 | 见下表 §3.3-A |
| 已实现行中「带非 B03 移交注记」 | 20 |
| 全 196 行解析到原件 `rule` | 196 / 196 |
| 本轮改判行数 | **1**（seq 559） |

### 3.3 三类已暴露子类专项核对（逐行实测数字，不写「已核，无问题」）

#### 子类 A — 运行期无承载（只有手工 / 测试驱动）

全仓模块级导出函数且 `src/` 内 0 生产调用方者 **24 个**（与一审 §2.1 独立扫描结果逐字一致，一审为 50 文件/355 定义/58 裸 0 调用方符号→收窄至 24，本轮为 50 文件/419 定义→24，口径同源）。逐个实测：

| 符号 | prod_calls | prod_refs | test_calls | 定义处 |
|---|---:|---:|---:|---|
| `applyArtistNames` | 0 | 0 | 15 | src/server/identity/names.js:22 |
| `autoAssociate` | 0 | 0 | 22 | src/server/identity/binding.js:156 |
| `checkArchivedAccounts` | 0 | 1 | 1 | src/server/account-health/probe-runner.js:100 |
| `confirmArtist` | 0 | 0 | 2 | src/server/identity/binding.js:55 |
| `cumulativeCheckDays` | 0 | 0 | 1 | src/server/account-health/probe-plan.js:24 |
| `effectiveOwnership` | 0 | 0 | 4 | src/server/attribution/ownership.js:72 |
| `falsifyAlias` | 0 | 0 | 4 | src/server/identity/names.js:68 |
| `handle` | 0 | 0 | 0 | src/server/http.js:89 |
| `httpGet` | 0 | 2 | 5 | src/server/platform/http-get.js:5 |
| `membershipOf` | 0 | 0 | 5 | src/server/identity/societies.js:91 |
| `mergeArtistFolders` | 0 | 1 | 12 | src/server/library/renamer.js:275 |
| `planAfterCatchup` | 0 | 0 | 2 | src/server/account-health/probe-plan.js:61 |
| `publishPanel` | 0 | 1 | 0 | src/server/main.js:31 |
| `publishReview` | 0 | 2 | 0 | src/server/main.js:32 |
| `registerArtist` | 0 | 0 | 61 | src/server/identity/binding.js:45 |
| `renameArtist` | 0 | 0 | 7 | src/server/identity/names.js:34 |
| `renameArtistFolder` | 0 | 1 | 16 | src/server/library/renamer.js:205 |
| `resolveArchiveTarget` | 0 | 0 | 4 | src/server/attribution/ownership.js:104 |
| `resolveMainSource` | 0 | 0 | 4 | src/server/attribution/ownership.js:159 |
| `restoreAlias` | 0 | 0 | 2 | src/server/identity/names.js:78 |
| `runProbe` | 0 | 1 | 24 | src/server/account-health/probe-runner.js:65 |
| `societyWorksForArtist` | 0 | 0 | 3 | src/server/attribution/ownership.js:118 |
| `sourceProjection` | 0 | 0 | 2 | src/server/attribution/ownership.js:132 |
| `togglePanel` | 0 | 2 | 0 | src/web/shell/store.js:15 |

统一「运行期义务形状」实测：对全部 75 条已实现行，统计①原件正文的自主运行期标记（`自动/定期/周期/低频/持续监听/后台/运行时/调度/轮询/7天复检/启动`）、②锚定模块的调度原语数（全 src/ 仅 `presence.js:1`、`renamer.js:3`、`http-get.js:1` 共 3 文件 5 处，无 `setInterval`/cron/探活调度）、③是否带非 B03 移交。三条件同时成立者 10 行：

| seq | id | 运行期标记数 | 锚定模块调度原语 | 生产调用方数 | 测试调用数 | 移交批次 | 原件对本批的范围 | 处置 |
|---|---|---:|---:|---:|---:|---|---|---|
| 58 | G-CAND-63 | 2 | 0 | 6 | 19 | B03,B08 | 「自动」为否定式禁令（不自动合并/拆分/改身份）；原件核心为只读冲突提醒，F13 侧栏展示归 B08 | 维持 |
| 72 | G-CAND-78 | 3 | 0 | 7 | 57 | B03,B12 | 「自动」为否定式禁令；证伪为人工确认动作，纯算法名检索/身份判断排除由 node --test 驱动 | 维持 |
| 145 | G-CAND-152 | 4 | 0 | 8 | 25 | B03,B12 | 父规则；轮询/复检义务分解到 G-CAND-153…171 子规则（本批落算法与 e2e 恢复重现），调度侧按 560 归 B04 | 维持 |
| 146 | G-CAND-153 | 4 | 0 | 12 | 43 | B03,B08,B12 | 原件自述「本轮仅更新 Grill 需求文件，不修改或启动任何原始源码」；只裁间隔序列与计划表算法 | 维持 |
| 162 | G-CAND-169 | 1 | 0 | 8 | 25 | B03,B06 | 「启动」指保存成功时机；核心为「持久化后才改按钮」，e2e 交互用例断言 | 维持 |
| 540 | GM-004 | 1 | 0 | 29 | 162 | B02,B03 | 「自动」为强弱证据分流的算法；纯算法由 binding.test.js 命名用例驱动 | 维持 |
| 543 | GM-010 | 2 | 0 | 29 | 162 | B03,B04,B05 | 核心「绑定成功即入抓取集合」有真实生产链 `writeBinding(6)→afterBind(7)→addFetchScope(1)`；B04 仅为抓取调度侧证据 | 维持 |
| 548 | GM-074 | 1 | 0 | 29 | 162 | B03,B08 | 「自动」为否定式禁令（不能未经确认自动合并）；核心为弱证据入候选队列不写绑定 | 维持 |
| 559 | GM-238 | 1 | 0 | 301 | 480 | B03,B04 | **原件为肯定式自主义务「自动取消归档」，无「只记录规格」限定；本行核心义务即自动触发，却无运行期承载且调度证据移交 B04** | **改判→未实现** |
| 568 | GM-014 | 1 | 0 | 3 | 4 | B03,B05 | 「后台」指抓取集合不受勾选影响；核心为两集合独立，快照差集断言 | 维持 |

实测结论（数字）：10 行中 9 行的「自动/定期/启动」等词或为**否定式禁令**、或原件**明示本批只记录规格/不实施调度器**、或核心义务另有真实生产链（`writeBinding=6`、`afterBind=7`、`addFetchScope=1`、`verifyPresence=2`、`clearForArtist=3`）；**仅 559** 的原件为肯定式自主义务且本行核心义务（自动触发）无生产承载。`restoreAccount` 实测 `prod_calls=1 / prod_refs=0 / test_calls=3`，唯一生产入口为 `binding.js:268` 的 `ACCOUNT_CHANGES` 表 → `identity/routes.js:56` 的 **PATCH 人工动作**；全 src/ 调度原语 5 处、账号探活调度 0 处；`checkArchivedAccounts=0/1/1`、`runProbe=0/1/24`；`account-health/routes.js:12` 创建 runner 后 `:23` 丢弃。

#### 子类 B — 移交他批但仍判已实现

全 196 行按统一正则扫 `ev`/`plan` 的跨批/移交/未运行注记；命中且 `status=已实现` 者 **10 行**。逐行给出注记类别、本行核心义务的断言/生产链落点与实测生产调用方数：

| seq | id | 注记类别 | 原文注记片段 | 本行核心义务落点（实测） | 生产调用方数 | 处置 |
|---|---|---|---|---|---:|---|
| 56 | G-CAND-61 | 跨批引用登记（他条证据） | 源 seq 56｜目标 seq 14（G-CAND-18）｜最终验收证据所在批 B05 | 本行「不新增固定代表作品/封面、保留列表与身份管理」在 identity/routes.js 自验，prod=14 | 14 | 维持 |
| 58 | G-CAND-63 | UI 展示侧归他批 | 冲突提醒的 F13 侧栏展示归 B08 验收／本批不代验 | 核心冲突提醒在 conflicts.js，prod=6、0调用方函数=0、test_calls=19 | 6 | 维持 |
| 72 | G-CAND-78 | 跨批引用登记（他条证据） | 源 seq 72｜目标 seq 951（FS003）｜最终验收证据所在批 B12 | 核心证伪算法在 names.js，test_calls=57 | 7 | 维持 |
| 151 | G-CAND-158 | 原件明示待决项 | 正文自述更长等待的计算与大量账号节流仍待 Grill，本批不填 | 「本批不填」即忠实于原件待决范围，未把未定义项判完成 | 23 | 维持 |
| 180 | G-CAND-188 | 原件明示待决项 | 深色主题具体背景色与对比度验收为原件明示待决项，本批不填 | 本行只裁两主色不提亮/不改写 Hex，暗底待决项不填 | 6 | 维持 |
| 543 | GM-010 | 抓取调度侧证据在他批 | 抓取调度侧证据在 B04、勾选展示侧在 B05 | 核心生产链 writeBinding(6)→afterBind(7)→addFetchScope(1)，repository.test.js:20 断言两集合独立 | 29 | 维持 |
| 548 | GM-074 | UI 展示侧归他批 | 人工确认待办的展示落点在 B08（F13 通知边栏），本批不自建通知入口 | 核心弱证据入候选队列不写绑定在 binding.js，test_calls=162 | 29 | 维持 |
| 559 | GM-238 | **运行期调度载波移交他批** | 检查调度证据在 B04 | **本行核心义务即「自动取消归档」；restoreAccount 生产调用方 1（人工 PATCH），调度 0，同组 560 已判未实现** | 301 | **改判→未实现** |
| 573 | GM-064 | UI 展示侧归他批 | 人工核对清单的展示落点在 B08（F13），本批不自建入口 | 核心「不确定图片不移动/不改名/不入流」在 scanner.js，prod=11、test_calls=65 | 11 | 维持 |
| 585 | GM-251 | 本地文件侧验收在他批 | 本地文件侧验收在 B06 | 核心存在性核查时机在 presence.js，verifyPresence prod_calls=2（main.js:75、library/routes.js:49），presence.test.js:34-54 | 189 | 维持 |

对照（实算）：扫描时（r5 改判前）`未实现` 行中带显式「移交 Bxx」注记者 4 行 —— `158→B02`、`560→B04`、`576→B06`、`579→B07`；本轮改判后 559 亦带「移交 B04」，共 5 行。10 行中 **9 行**的注记是「他条证据引用登记 / 原件明示待决项 / UI 展示侧分工」，本行核心义务均有断言或真实生产链；**仅 559** 的注记是「检查调度证据在 B04」这一**运行期载波移交**，且把未闭环义务仍判 `已实现`。

#### 子类 C — 只实现局部片段

全 196 行 `ev` 逐串实测：「局部已实现」命中 26 行、「未闭环」3 行、「移交」13 行、「随 B」14 行，**全部落在 `未实现` 行**（含本轮新改判的 559），与一审必核 2「0 行与 status 相矛盾或重复承载判定」一致；「归 B」7 行中 2 行在 `已实现` 行（58「F13 侧栏展示归 B08 验收」、543「仍随册归 B03」），属批次归属/展示分工登记而非义务移交。在扫描时的 75 条 `已实现` 行中以「原件全部义务」口径逐行比对，只实现局部片段者 **1 行**：

| seq | id | 已成立的局部片段（锚点） | 缺失的全部义务 | 生产承载实测 | 处置 |
|---|---|---|---|---|---|
| 559 | GM-238 | 状态迁移助手 `binding.js:251-260`（取消归档/回原画师/纳入抓取/不新建身份）；`repository.test.js:169-184` 手工调用 | 「可靠恢复正常后**自动**取消归档」——恢复检测与自动触发（`plan(1)` 原文把「恢复检测成功」写作验收前提） | `restoreAccount`=1（仅 PATCH）、`checkArchivedAccounts`=0、`runProbe`=0、src/ 定期调度=0 | **改判→未实现，移交 B04（GM-239/560）** |

其余 74 条 `已实现` 行逐行回原件比对：`rule` 顶层分项 1—5 项、原件正文分项数 1—25 段，与 `plan` 断言数 2—12 项、`ev` 测试锚点逐条对应；纯算法/工厂内算法行（72/146/147/150/151/153/159/160/165/168/169/537/538/539/540/541/543/548/549/550/562/563/565/567/593 共 25 行，与一审 §2.1 清单一致）由 `node --test` 命名用例直接驱动，属最高要求第 2 项「领域可脱离 UI 测试」，非运行期调度义务，0 生产调用方不构成本子类缺口。

## 4. 本轮改判清单（输出项 4）

**改判 1 条：seq 559（id `GM-238`），`已实现` → `未实现`。**

| 项 | 内容 |
|---|---|
| 改判条数 | 1（seq 559） |
| 原件依据（逐字） | `GM_F01.json list[22]`：「已归档账户可靠恢复正常后**自动**取消归档、重新参与原画师正常抓取，不重复建身份。」 |
| 同组互证 | seq 560（GM-239「后端运行时**定期低频检查**…确认后取消归档」）已判 `未实现`／移交 B04；seq 561（GM-240「恢复后全量补扫」）已判 `未实现`／随 B04；本行 `ev` 原已自述「与 seq 560、561 成组；检查调度证据在 B04」 |
| 理由（实测） | `restoreAccount` 生产调用方 1（`binding.js:268` ACCOUNT_CHANGES 表）→ `applyAccountChange`(1) → `identity/routes.js:56` **PATCH 人工动作**；全 `src/` 50 文件无 `setInterval`/cron/探活调度；`checkArchivedAccounts`=0、`runProbe`=0；`account-health/routes.js:12` 建 runner、`:23` 丢弃。测试 `repository.test.js:169-184` 仅 `archiveAccount` 后手工 `restoreAccount`，无 probe/scheduler/「可靠恢复正常」判定。结果面（取消归档/回原画师/纳入抓取/不新建身份）成立，但「自动」触发整条未闭环。 |
| 落点 | `status`→`未实现`；`plan` 重写为纯「怎么验」3 点；`ev` 旧文逐字前缀 + 追加「局部已实现…恢复检测与自动触发未闭环…移交 B04」；`notes[22]` 登记 74/122；`loc` 不动（仍为 `repository.js:135` 注释行，真实实现锚点已补入 `ev`） |
| CSV | 0 变更（GM 行，不在 536 行 G-CAND 勾选表） |
| 撤回结论 | r4 报告 §5.4 第 366 行「0 行追加漏网」是在「0 调用方」单子类口径下得出；本轮全类重扫后该结论不成立，seq 559 为漏网行，已改判 |

## 5. JSON / CSV 格式实测（输出项 5）

| 对象 | 行数 | 列数 | 编码 | 换行 | 引号 | 其它 |
|---|---:|---:|---|---|---|---|
| `fill.json` | 196 行（`rows` 196 键） | 每行 5 字段 `id/loc/plan/ev/status`，顶层 3 键 | UTF-8 **无 BOM** | **纯 LF**（CR=0），尾换行=True | — | `json.dumps(d,ensure_ascii=False,indent=2)+"\n"` 与磁盘字节级相同；非 2 倍数缩进行=0；`id` 196 个未变；`notes` 22→23；`status` 74/122 |
| CSV | 556 行（含表头）+ 1 尾空行 | 10 列，非 10 列行=0（⇒ 字段内无 ASCII 逗号） | UTF-8 **BOM** | **CRLF=556**，裸 LF=0 | 双引号=0 | 状态列 `未设计/未实现/未验收` 512 / `已实现/已验收` 43；哈希 `840541dd…802ab` 与改前逐字节相同 |

## 6. 五项判据逐条表态（输出项 6：本次改法为何不违反第 2—5 项）

| 项 | 表态 | 依据（实测） |
|---|---|---|
| 1 功能完整 | **满足** | 全量 196 行重扫（§3 每行 ≥6 个实测数字），seq 559 由「局部证据维持整条已实现」改判 `未实现` 并登记移交 B04；不丢 seq 覆盖（196 行 / 196 个 `id` 未变）；本轮不改勾选表——559 为 GM 行，CSV 0 个 GM 行、41/41 G-CAND 勾选与 fill 一对一、多勾 0 / 少勾 0，收口判据未被削弱。 |
| 2 模块化 | **不违反** | 本轮未写任何产品代码，未改 `src/`/`tests/`；25 条纯算法行由 `node --test` 命名用例直接驱动（领域可脱离 UI 测试），依赖方向未变。 |
| 3 禁止补丁套补丁 | **不违反** | 改法只落在既有 `status`/`plan`/`ev` 字段与 `notes` 追加 1 条；`ev` 旧文逐字作前缀追加，无新建补丁文件、无覆写链、无第二套实现、无后置迁移；与同批 560/579/561 同形，不新增权威实现。 |
| 4 禁止给不存在的东西加判定、校验 | **不违反（本轮正是修此项残留）** | 559 原「据无调用方的运行期入口认定功能完成」即本项所指：把 `restoreAccount`（仅人工 PATCH、src/ 无调度）判为整条已实现。改判后 `status=未实现` 与运行期事实一致；`plan` 逐词断言无完成判定词；`ev` 不承载第二判定表达式；未对任何上层已保证的不变量加校验、未放无调用方公开面、未写不可达分支或「以后可能」回退。 |
| 5 必须留下良好的修改空间 | **不违反** | 完成判定只由 `status` 一处承载；整轮只动 1 行的 3 个字段 + `notes` 1 条，未牵动其余 195 行；同一事实（74/122 计数、r5 改判）只在 `notes[22]` 一处登记，逐级取代链 `notes[0]→…→notes[22]` 单一表示，未在 plan/ev/CSV 重复承载。 |

## 7. 校验器结果（本轮实跑，只读）

```
python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip
  → {"status": "PASS_PACKAGE_CHECKS_ONLY", "files": 102, "G": 536, "zip_compared": true, ...}
node tools/verify-batch-plan.mjs        → PASS V1–V7
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03   → PASS T7 fill 行对齐 — 已填行 id 全部对齐；PASS BATCH-TABLE B03
node tools/verify-readers.mjs           → PASS ZERO-READER keys=443
```

（`verify-batch-table.mjs` 的「统计：未实现 196」统计的是批次表 CSV 自身第 10 列状态，非 `fill.json`；其 T7 已确认 `fill.json` 196 个 `id` 与账本对齐，与本次 74/122 不冲突。）

## 8. 实测中间产物（证据只增不改）

| 文件 | 内容 |
|---|---|
| `artifacts/B03/_r5_index.py` / `.json` / `.out` | 全仓逐符号索引（419 定义 / 361 名 / 24 模块级 0 调用方） |
| `artifacts/B03/_r5_scan.py` / `.json` / `.out` / `_r5_review.out` | 196 行主扫描与 75 条已实现行原文核对块 |
| `artifacts/B03/_r5_duty.py` / `.out` | 运行期义务与调度原语统一计数 |
| `artifacts/B03/_r5_shift.py` / `.out` | 跨批/移交注记统一扫描 |
| `artifacts/B03/_r5_apply.py` | 559 改判落地与不变量断言 |
| `artifacts/B03/_r5_report.py` | 本报告生成器 |

`artifacts/B03/fillback-first-review-r4.md`、`fillback-fix-report-r4.md` 全程只读、未修改。
