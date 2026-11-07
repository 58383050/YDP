# tidy 实施证据对照（D11 证据载体；B2 起建，后续批次追加）

> **性质与边界**：本文件是 tidy 批次的实施证据对照载体（方案 `tidy-remediation-plan.md` v1.6
> §1.3 第 6 条 / §3.3 验收锚点；偏差 **D11**，SR-TIDY-P14-B01）。只做「引用键 → 实施证据落位」
> 的对照，**不复制规则事实、不充当新权威**；权威判据仍在 `02_现行规则原件_已修正/` 与
> `ledger/rules.jsonl` / `artifacts/B03/fill.json`。
> 验收矩阵 CSV（`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`）
> **只读、字节不动**（冻结 SHA256 `85bbd370b8ea4c34040a4c5ab309e0a2e9d203970b4fd5c0ee7e7cceb54ec744`），
> 其规则 ID/行号仅作对照引用列于下表。
> GM 族与 D019 等矩阵外条目按方案口径以 `ledger/rules.jsonl` + `fill.json` 为键。

## B2（S1 拆分 + 控制台守卫接线，2026-11-07）

拆分把 3 个超标文件按规则族切为 10 份（test 块逐字搬运，67 块守恒）；下表「证据落位」均指
**拆分后**位置。实施状态栏的「已实施」指规则本身在 M3 已实现并通过验收，B2 只更新证据落位。

| 引用键 | 实施证据（拆分后落位） | 实施状态 |
|---|---|---|
| G-CAND-151（矩阵第 145 行；seq 144） | `tests/e2e/account-buttons-interaction.spec.js`：`144` 标题 2 块（:58 真实记录输入、:172 无权威主页不伪造 URL） | 已实施；B2 拆分后落位 |
| G-CAND-152（矩阵第 146 行；seq 145） | 同上：`144/145 右键「停用」…真实持久化`（:76）与 `145 恢复后按钮变化`（:129）2 块 | 同上 |
| G-CAND-159（矩阵第 153 行；seq 152） | `tests/unit/account-health/probe-verdict.test.js`：`152` 标题 4 块（:87 主页 404/410 判有效仍未恢复、:93 作品 404 不冒充主页 404、:99 证据不可核实的分支、:107 仍未恢复不解绑/不删/不判画师不存在）；另 runner-core `152/166` 块（:10，integration） | 已实施；证据为 B2 前既有落位（G1 整改一归位） |
| G-CAND-169（矩阵第 163 行；seq 162） | `tests/e2e/account-buttons-interaction.spec.js`：`162` 标题 2 块（:91 保存失败如实反馈、:107 真实 DB 写失败反馈真实原因） | 已实施；B2 拆分后落位（G1 整改一归位） |
| G-CAND-183（矩阵第 176 行；seq 175） | `tests/e2e/account-buttons-visual.spec.js`：`175 主色 #A54438`（:84） | 已实施；B2 拆分后落位（G1 整改一归位） |
| G-CAND-184（矩阵第 177 行；seq 176） | 同上：`176 主色 #66509B`（:95）；另 interaction `145 恢复后按钮变化`（:131） | 已实施；B2 拆分后落位（G1 整改一归位） |
| G-CAND-187（矩阵第 180 行；seq 179） | 同上：`179 状态边框固定 2px`（:126） | 同上 |
| G-CAND-190（矩阵第 183 行；seq 182） | 同上：`182 紫点直径 6px`（:173） | 同上 |
| G-CAND-192（矩阵第 185 行；seq 184） | 同上：`184 悬停提示`（:210）；另 interaction `184` 2 块（:153、:184） | 同上 |
| GM-006 = seq 565（ledger 键） | `renamer-core.test.js` 2 块 + `renamer-rollback-unique.test.js` 5 块（真实 UNIQUE/事务注入/删源失败/双故障/UndoFailure） | 同上 |
| GM-008 = seq 567（ledger 键） | `renamer-core.test.js` 1 块（:567 安全重命名） | 同上 |
| GM-289 = seq 589（ledger 键） | `renamer-core.test.js` 1 块 | 同上 |
| GM-290 = seq 590（ledger 键） | `renamer-core.test.js` 1 块 | 同上 |
| GM-291 = seq 591（ledger 键） | `renamer-core.test.js` 2 块 + `renamer-rollback-undo.test.js` 2 块 + `renamer-rollback-terminal.test.js` 2 块 | 同上 |
| GM-293 = seq 593（ledger 键） | `renamer-core.test.js` 1 块 + `renamer-rollback-terminal.test.js` 1 块 | 同上 |
| GM-061 = seq 570、GM-175 = seq 581（ledger 键） | `renamer-removal.test.js` 2 块 | 同上 |
| D019:36 / 42 / 43（ledger 键） | `renamer-subdir.test.js` 6 块 | 同上 |
| 探活执行规则族 seq 152/166、148/165、149/151/173、159/160/164/168、164、167/169/171、150、155、158、173、560、172、144（ledger 键） | `tests/integration/account-health/runner-core.test.js` 13 块 | 同上 |
| 证据族（r3/r4/r7：作废审计 seq 168、429 seq 151×3、重启读回 seq 149、timeout/读错误收口 seq 149/151、149） | `tests/integration/account-health/runner-evidence.test.js` 7 块 | 同上 |
| 裁定三（界面操作不触发平台网络请求，`fill.json` notes[13]） | `account-buttons-interaction.spec.js`（`裁定三` 块 :41）+ 三份 spec 全部经 `tests/e2e/fixtures/proof.js` 守卫（单一实现、三处调用） | 同上 |

行号为 B2 时点定位参考；后续漂移以 test 标题为准（Q3 口径）。

**块守恒**：10 份合计 67 块（8+6+5+2+4+2+13+7+11+9），`grep -c '^test('` 逐份实测，
与拆分前 3 文件 27+20+20 = 67 一致；test 标题逐字未改。

## B4（S3-b KIND 常量收拢，2026-11-07）

| 引用键 | 实施证据 | 实施状态 |
|---|---|---|
| 方案 §3.3 验收锚点所列：seq 144/145/152/162/175/176/179/182/184 → G-CAND-151/152/159/169/183/184/187/190/192；UI 选择项 seq 1019/1020/1023/1026 → F17-UI04-ACCOUNT-COLOR-V01/V02/V05/V09 | `src/web/artist-panel/SourceButtons.vue`：`const KIND = { homepageFault: 'homepage_404', identityPending: 'identity_pending' };`（:79，2 键）＋ 9 处替换落位 :82/:83/:121/:122/:123(×2)/:127/:144/:150（逐处前后对照 `tidy-b4-report.md` §一）；回归：`b4-node.log` 276/276、`b4-buttons.log` 20 passed、`b4-smoke.log` 1 passed、`b4-build.log` exit 0、verify×4 全 PASS | 已实施；B4 收拢后落位 |

## 后续批次（待施工后追加）

- B4 行已于本批追加（G1 二审整改二）。B3（删 5 零读者键）与 B5（AGENTS.md 收口）的改动不与具体引用键一一对应（无「引用键→证据落位」事实），不机械造空行；其证据在各批报告（`tidy-b3-report.md`/`tidy-b5-report.md`）。

## 更正记录（G1 二审整改一，SR-TIDY-G1-B01；2026-11-07）

| 引用键 | 原值 | 更正为 | 依据（seq 原文出处） |
|---|---|---|---|
| G-CAND-159 | seq 162 | seq 152 | `ledger/rules.jsonl` seq 152 = G-CAND-159「经可信核对的账号主页404/410可算本轮有效『仍未恢复』」（R06=A）；矩阵第 153 行同原文 |
| G-CAND-169 | seq 175 | seq 162 | `ledger/rules.jsonl` seq 162 = G-CAND-169「人工正常或停用先成功持久保存，再更新账号按钮与计划视觉」（M04=B）；矩阵第 163 行同原文 |
| G-CAND-183 | seq 176 | seq 175 | `ledger/rules.jsonl` seq 175 = G-CAND-183「已可靠确认账号主页存在性故障按钮主色深陶土红」（V01=A）；矩阵第 176 行同原文 |
| G-CAND-184 | seq 177 | seq 176 | `ledger/rules.jsonl` seq 176 = G-CAND-184「账号关联归属待确认按钮主色柔和深紫」（V02=B）；矩阵第 177 行同原文 |

- 语义归位：两个「162 保存失败反馈」用例（interaction :91/:107）由原 G-CAND-159 行移归 G-CAND-169 行；G-CAND-159 行证据改指 seq 152 原文对应落位（probe-verdict.test.js unit 4 块 + runner-core `152/166` 块）。
- 全表同类检查：B2 表 20 行逐行双向核对（ID→seq 经 `ledger/rules.jsonl`；seq→ID 反向唯一性；G-CAND 行另对照验收矩阵 CSV 行原文 9 处）。结果：**核 20 行，改 4 行（上表），其余 16 行键值无误**（GM 8 键 = 565/567/589/590/591/593/570/581；D019:36/42/43 = seq 36/42/43 → G-CAND-41/47/48；runner 两族所列 20 个唯一 seq 均存在且唯一对应；裁定三 fill.json notes[13] 在）。
- 验收矩阵 CSV、代码、断言零改动（本更正只落本文件）。
