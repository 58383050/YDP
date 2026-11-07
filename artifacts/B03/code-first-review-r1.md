# B03 整改施工后代码候选 · 独立只读一审报告 r1

- 审核席：`WB国际3 DS 一审审核`（非 GPT 独立一审；与作者 `WB国际3 HY4 编码席` 不同会话、不复用其上下文，一切以磁盘实算字节为准）
- 来源执行助手 ID：5（按派单 Codeg profile 绑定）
- 审核会话 ID：`01a1aae4-3a8c-7969-9e6c-468a7c085f33`（本独立只读审核会话 transcript 标识）
- 账号/模型（按派单 Codeg profile 绑定）：`custom:workbuddy-intl3 / deepseek-v4.1-flash`；实际平台调度值未能从进程内独立验证，登记为声明值（见附录「未核验项 U-4」）
- 审核对象：`artifacts/B03/candidates/m01-tree.txt` 41 文件候选（整改施工后代码）＋ 方案链 r4—r8 ＋ 施工报告 `construction-report-m01-r1.md` ＋ 代码二审 FAIL 报告 `code-second-review-r1.md`
- 审核日期：2026-11-05
- 判据：项目最高要求五项（AGENTS.md 顶部原文照抄，优先于任何流程条款）＋ `02_现行规则原件_已修正/` 原件 ＋ 派单硬约束 ＋ `first-review.md` / `stage-acceptance.md` 阶段边界
- 只读声明：未写 `src/`、`tests/`、`ledger/`、方案原件、审核报告原件（本报告除外）；未连接生产实例，未碰生产库/Cookie/Token；未调用 Codex、未创建子代理；未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链、`.codebuddy-accounts` 历史会话。

> 说明：同路径下原已存在一份 `code-first-review-r1.md`（23872 B / `67510B34…FCE3037E70`），绑定旧候选 `275392AA…A5DE7` 与 r3/R01—R19 并声明 `FIRST_REVIEW_PASS`。该报告属**上一轮过期产物**，本报告**不复用其结论**，按派单重新绑定本轮候选 `AF1F00FE…CBF980`。同路径覆盖属记录层，见附录「哈希勘误」。

---

## 1. 候选绑定（哈希绑定闸门，41 项逐项实算比对）

### 1.1 清单文件实算

| 项 | 派单绑定值 | 本会话实算 | 判定 |
|---|---|---|---|
| `artifacts/B03/candidates/m01-tree.txt` 字节 | 4132 | 4132 | OK |
| `artifacts/B03/candidates/m01-tree.txt` SHA256 | `AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980` | `AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980` | OK |
| 行数 | 41 | 41 | OK |

命令：`Get-FileHash -Algorithm SHA256` ＋ `(Get-Item).Length`。实算输出首行：

```
MANIFEST | AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980 | 4132 | artifacts/B03/candidates/m01-tree.txt
```

### 1.2 41 项逐项实算比对表

对清单每行取「路径 ｜ 字节 ｜ SHA256」，对实盘文件重算 `(Get-Item).Length` 与 `Get-FileHash -Algorithm SHA256`。因清单 SHA 与实盘 SHA 全值一致，下表单列一份 SHA256 全值（清单值＝实盘值）。

| # | 文件 | 清单/实盘字节 | SHA256（清单＝实盘，全值一致） | 判定 |
|---:|---|---:|---|:---:|
| 1 | `package-lock.json` | 51869/51869 | `DE959F742DFE8E64AC0E20C9447CE426FF077F5AB48FF643CA96F4ABBD2BC186` | OK |
| 2 | `package.json` | 860/860 | `A50B8A67A181628902F545510CEFF10DF8EDEEA9669E60279A0B0A84D001B7E7` | OK |
| 3 | `playwright.config.js` | 533/533 | `C0F3E9C70C1A0499980BB7DEE7FDB036EFB50AC9221DC98D0F275D81DA6818B6` | OK |
| 4 | `src/server/artist-panel/query.js` | 1542/1542 | `2E01CF92A3B5398199E1F249C65D578850B9EAED801CD2D8DB6D419FBC74C68B` | OK |
| 5 | `src/server/config.js` | 1210/1210 | `F146BF1F8E0C2220A9D9A8B2F7BC38AB883506FA7AC5BB70B7D41286DA83880C` | OK |
| 6 | `src/server/db.js` | 1973/1973 | `4B103D28EB1E3BEF2A688E61AF7BBABB1A385F856CF9120D54314FF3072192CB` | OK |
| 7 | `src/server/db/migrations/001_identity.sql` | 3093/3093 | `32DA7085E0F9E682436AF3CD45629623F31FE9771D3965E57AA690EFB1DFAF76` | OK |
| 8 | `src/server/db/migrations/002_attribution.sql` | 543/543 | `A8E88FD562899EBF3F9918AF358B34503D5C1011E975776DA456CE17061963F7` | OK |
| 9 | `src/server/db/migrations/003_account_health.sql` | 397/397 | `AC3D06FEBF0E49DA1450FA22C7B483FB42DC29919AE5E80F6C47484D7E49E598` | OK |
| 10 | `src/server/db/migrations/004_library.sql` | 446/446 | `5AFE19BC7B080BBCB4E83695A19293996C789CA624F32C858EE199B936816832` | OK |
| 11 | `src/server/errors.js` | 334/334 | `5887E938FAFC04DCD387ADFFD1A89897F47094CDDA078990B2D6710A9282F247` | OK |
| 12 | `src/server/http.js` | 3931/3931 | `DCC870EE65BEB90DB6F287B0C3B3700122754F02788E8948B06661DEFD6DBEFF` | OK |
| 13 | `src/server/identity/account-guard.js` | 812/812 | `7460FBA035E302A9B5A4C68BB348FA60CDD8B84DD3A267AE28F3D851AC69F7A0` | OK |
| 14 | `src/server/identity/binding.js` | 13396/13396 | `907862970D9250EAF6C4C924E785A49995A54F6143735F0E20621AC63AA51E6E` | OK |
| 15 | `src/server/identity/conflicts.js` | 925/925 | `D8B71DB0126927FDAE086B4B6249409BB7A5E3428CE69EFFA799408571DF1C1E` | OK |
| 16 | `src/server/identity/names.js` | 4268/4268 | `06ED59667D8369E51A1702C2765E83CFEACC4BEAA7EBC65D39A183BD403989EE` | OK |
| 17 | `src/server/identity/repository.js` | 12470/12470 | `B230EBBE27377347A3B87E45E779698CB688AE0376BBB163B78858E21B822A6C` | OK |
| 18 | `src/server/identity/routes.js` | 2070/2070 | `5450CEDBBFF60320FA78831E80409338E22333583F63BC10676F6F4BFA23A65E` | OK |
| 19 | `src/server/main.js` | 791/791 | `B5D1A2DA7E05E2AC0FADF5B687540372C1A20A995419F6B04BAF9FEAF6235ECB` | OK |
| 20 | `src/web/App.vue` | 526/526 | `A567C4AF5699E6A529057B5802CA1F1EE96B1B09DF37EE6E4560D66B2898FD89` | OK |
| 21 | `src/web/index.html` | 304/304 | `561377EA9EE5297A1A428311282D7B7C1C9A381D5CFAFD29BE47D7C8DFA1335E` | OK |
| 22 | `src/web/main.js` | 259/259 | `FC951CD55AB60C1B0E782FE5FCE52F2D4CA6809BC5E21EDD97BAB38E4CEC3928` | OK |
| 23 | `src/web/shell/AppBar.vue` | 297/297 | `93ED7E191EB160F367327A0E728FDF762EF9EACD85C68B0AF3ED8A927FD18F74` | OK |
| 24 | `src/web/shell/store.js` | 245/245 | `B000C0042900FCE82C7BF1E8C8613B27AD8C189F622D5CA8B1960CF5D03F1366` | OK |
| 25 | `src/web/shell/theme.js` | 588/588 | `A4B2BED37BB4E8AA90B25BDE09C3467A34F5F610268D7949FAC6D8A223EED416` | OK |
| 26 | `src/web/shell/tokens.json` | 368/368 | `8455E8B7D542657848FE7AF05AEBDAAE460A50520E15A80C719A319910D9D409` | OK |
| 27 | `tests/e2e/smoke.spec.js` | 520/520 | `DCEBD4C6B69A5FB011E8E392389F36E71AC208E284E734E2164B319635B97819` | OK |
| 28 | `tests/integration/identity/_fixture.js` | 3916/3916 | `70E6F24487EFA7BBD0CE1D701FCE874FFF669A721FC3A82530816AF1D83205F6` | OK |
| 29 | `tests/integration/identity/binding.test.js` | 11239/11239 | `4CD853ACD86ED7BFA788E6251C09B70781F80CAB198B6EF1A8B54B023AF6F7A2` | OK |
| 30 | `tests/integration/identity/conflicts.test.js` | 6777/6777 | `1D2FB7BED6BE64606EA93FA3AAD78A9E9AA82A823825E03B390C2A7F389D7620` | OK |
| 31 | `tests/integration/identity/names.test.js` | 9192/9192 | `A03EC463C0C9C668A0483F89130CD33AAA0EFA937CE2E18E5440F9F13FD9EC96` | OK |
| 32 | `tests/integration/identity/repository.test.js` | 11967/11967 | `8EB60C1608A2BDF558C333C7A0474F7A91CED78844FD365DDE5AE806AE2DA88C` | OK |
| 33 | `tests/integration/identity/routes.test.js` | 10682/10682 | `EA2D3C20271375859DA39158489328152C9899727E1356BF3BC57E9320D86AEE` | OK |
| 34 | `tests/integration/identity/schema-negative.test.js` | 6885/6885 | `86A099E643712B44A73F776C72B42F3EFF478E29AC57C2D04E7B358556A931D7` | OK |
| 35 | `tests/integration/identity/transaction.test.js` | 5208/5208 | `B870F24E1F4A73B7CC4A7243CCDC8CA31A7F9352C0300A6C2A8D11FC9E6014DA` | OK |
| 36 | `tests/integration/server/db.test.js` | 2722/2722 | `9E3F5BD7F827EFAEDB3BE9A04D77EF69AD4CBADF0ABCF3A0767DA2C130ADD171` | OK |
| 37 | `tests/integration/server/http.test.js` | 4124/4124 | `BD94BA2FE821CBD6132F2CA7D24651C50AAF1D63CB4B185957E80B70580B85D8` | OK |
| 38 | `tests/unit/identity/import-graph.test.js` | 2961/2961 | `C58207F23A58704902173917B0D0388CFB98CE654BCF13F0A923F78B1CDE5FEC` | OK |
| 39 | `tests/unit/identity/names.test.js` | 1078/1078 | `08FC3BCBB74FEA88361D683B5E87E3C56A8AC0586F32D0A506D60E8BA59419A1` | OK |
| 40 | `tests/unit/server/config.test.js` | 2482/2482 | `36C7AD2884C3A2592A9346423EDFFFDB009482490038D4FA399F41D363F146A1` | OK |
| 41 | `vite.config.js` | 219/219 | `23A0BE3CAE25DB50424AFE0020B85C4FEC92542A3F0740BFFF56670A6F628BB0` | OK |

实算汇总输出：

```
TOTAL=41 OK=41 BAD=0
=== detail rows (only non-OK) ===   （空）
```

**闸门结论**：清单哈希、字节、41/41 逐项实盘哈希全部一致，无 `MISSING` / `BADFMT` / `MISMATCH` → 未触发 `STOP` / `BLOCKED`。本轮审核仅对 SHA256 `AF1F00FE…CBF980` 的 41 文件清单及其内容有效。

### 1.3 其余派单点名文件实算（全部 OK，BINDING_BAD=0）

| 文件 | 字节 exp/act | SHA256（实算＝派单） | 判定 |
|---|---:|---|:---:|
| `artifacts/B03/construction-report-m01-r1.md` | 46129/46129 | `D0D13AAE8EDD3ADC62DBB9416027345A1D9B07446C35A7D18B3D7A9BBCC6A503` | OK |
| `artifacts/B03/remediation-plan-r8.md` | 47640/47640 | `C5FC28B6B978399E0C09F3EAAB6BD647C7624B2A406085CDA11415DA3DE6C475` | OK |
| `artifacts/B03/remediation-plan-r7.md` | 58609/58609 | `7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E` | OK |
| `artifacts/B03/remediation-plan-r6.md` | 32493/32493 | `DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275` | OK |
| `artifacts/B03/remediation-plan-r5.md` | 54131/54131 | `77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307` | OK |
| `artifacts/B03/remediation-plan-r4.md` | 40316/40316 | `39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB` | OK |
| `artifacts/B03/code-second-review-r1.md` | 31737/31737 | `DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB` | OK |
| `artifacts/B03/fill.json` | 194675/194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | OK |
| `artifacts/B03/rule-table.md` | 363663/363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | OK |
| `artifacts/B03/construction-plan.md` | 59964/59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | OK |
| `artifacts/B03/remediation-plan-r3.md` | 121540/121540 | `12C17ABE87BE002BB4D6D7753F2038DCB3FEC48559C1E9E2B0008B7B745DD11C` | OK |

---

## 2. 结论

**FIRST_REVIEW_PASS**

五项最高要求逐条成立（§8），R2C-01—04 逐项一审核验到位（§3），18 项施工对照抽核一致、无施工范围外改动（§4），结构断言与三校验全绿（附录），54 项独立内存库行为探针全通过（§5），挂账与边界未回流（§7），受保护文件哈希未变（附录）。**本轮无阻断项（0 项）**。

**结论限定语**：一审 PASS 只是资格线，不宣布 B03 完成；候选一致后由主控提交二审。按 `first-review.md` §18—25 与 AGENTS.md §5，只有 `FIRST_REVIEW_PASS` 且一审绑定的候选与送二审的候选一致，才允许调用 `gpt-6.1-sol / ultra` 二审；只有二审明确 PASS 且证据完整才算完成。一审无权宣布最终交付 PASS。

**Codex 遗留问题的标注口径**：R2C-01—04 系 `code-second-review-r1.md` 的二审遗留问题。按 `first-review.md` §16，本报告**不擅自将其标为「独立确认闭合」**，统一标记为**「一审核验／待二审确认」**；最终闭合由二审独立判定。本轮未新增 `FR-` 阻断项；非阻断登记见 §7。

---

## 3. 代码二审 R2C-01—04 收口逐项表

判据来源：`code-second-review-r1.md`（31737 B / `DD44B961…F6AB`）四项阻断原文；方案入口 r8 §0.2 合并指针（r4 保留项经 r5 §8.1 ＋ r5 §3—§7 ＋ r6 §2—§4 ＋ r7 §2/§3 去 r7:460/469/487 ＋ r8 §2/§3）。

| 编号 | 二审 FAIL 原文要点 | 方案改法（r4—r8） | 一审独立复验证据（本会话自跑／实读） | 判定 |
|---|---|---|---|---|
| R2C-01 | 当前来源事实读错，标准名重算可回退到旧 YWiki 或低优先级名 | 新增 `artist.source_names` JSON 列；`currentSourceNames()` 唯一权威读（排除证伪、不排除 former）；`recomputeStandardName` 私有重算；`resolveStandardName` 优先级 `ywiki>y>d>p` 且 falsy 跳过 | 实读 `repository.js:86—109`、`names.js:6—19`；探针 P2/P3/P4/P5（7 例优先级）＋ P11 E01a（`WIKI_NEW` 不回退）＋ P12 E01b（`Y_NAME` 不降级）；单测 `R2C-01 E01a/E01b` 与 `562`/`541` 用例在 91/91 内通过 | **一审核验／待二审确认** |
| R2C-02 | 平台别名写入覆写 `former` kind，悬停丢失真实曾用标准名 | `ensureName` 命中既有行原样返回 id、绝不 UPDATE；`setCurrentName` demote 旧 current→former 后 promote；`hoverNames` 取 `kind='former'` 且未证伪 | 实读 `repository.js:80—84`、`:111—117`、`names.js:88—100`；探针 P1（命中不 UPDATE，`former/manual/1` 保持）＋ P4（former 不被覆写、不被排除）＋ P13 E02（三次改名后 `formerNames=['Y_OLD']`、`platformNames=['P_NEW','Y_NEW']`）；单测 `R2C-02 E02` 通过 | **一审核验／待二审确认** |
| R2C-03 | 存在性判定/错误码重复；`restoreAccount` 未复用 `requireAccount` | `account-guard.js` 四个 `require*`（`requireAccount/Artist/Name/Candidate`），四码各一处；`binding.js` 6 处重复判定、`names.js` 两处改指 `require*` | 实读 `account-guard.js` 全文（4 个 `notFound('<x>_not_found')` 仅此文件）；探针 P14（四个错误码字面量在 `src/server/identity/*.js` 中命中集合恰 `['account-guard.js']`）；`schema-negative.test.js` 独立跑 8/8 含 `R2C-03 四个存在性错误码权威实现各一处`；import-graph 4/4 无环 | **一审核验／待二审确认** |
| R2C-04 | `uiState` 导出但无外部消费者；存在死 UI 字段 | 撤 `export const uiState`、删 `filterMode`/`searchDraft`/`scroll`/`overlay`，保留 `panelOpen` ＋ `export togglePanel()` | 实读 `store.js` 全文（10 行，仅 `panelOpen`）；探针 P14（无 `export const uiState`、4 死字段 0 命中、`togglePanel` 导出）；`schema-negative.test.js` `R2C-04 src/web 公开面与死字段收窄` 通过 | **一审核验／待二审确认** |

补充：R2C-01/02 的四个回归用例 E01a/E01b/E02/B01 与 `R4SR-02 B01` 实读 `names.test.js:135—183`，均走真实内存库领域函数、不验存储拓扑；本报告不以作者自测（`construction-report-m01-r1.md` §4）为独立证据，以上均为本会话独立重跑。

---

## 4. 18 项施工对照抽核表

「方案出处」实读方案原件行号（r4/r5/r6/r7/r8，均只读未改），「实际改动」实读改后代码/测试行号；抽核含静态断言、独立单测、内存库探针三路。

| # | 施工项（施工报告 §2） | 方案出处 | 实际改动 | 一审抽核 | 判定 |
|---:|---|---|---|---|:---:|
| 1 | `001_identity.sql` 一次成型：`source_names` JSON 列、`kind` CHECK 收窄删 `platform`、部分唯一索引 `WHERE kind='current'` | r4 §3.2（r4:106—120）、r5 §8.1（r5:603） | `001_identity.sql:4/:13/:19` | 实读 001 全文：`source_names TEXT NOT NULL DEFAULT '{}'`、`CHECK (kind IN ('current','former','alias'))`、`CREATE UNIQUE INDEX … WHERE kind='current'`；目录仅 001—004 四迁移，无 005/006、无 `ALTER TABLE` | 一致 |
| 2 | `upsertPlatformName`→`ensureName`：命中不 UPDATE，未命中 INSERT `alias` | r4 §3.3（r4:126—127）、r5 §3.2 U1（r5:359—364） | `repository.js:79—84` | 探针 P1：`former/manual/1` 三属性保持、无重复行 | 一致 |
| 3 | `setSourceNames`(REPLACE) / `setSourceName`(MERGE) / `currentSourceNames`(唯一权威读) | r4 §3.3（r4:128—133）、r5 §3.3 U2（r5:366—377） | `repository.js:86—109` | 探针 P2（缺席键清空）、P3（MERGE 保 ywiki/y）、P4（排除证伪、不排除 former） | 一致 |
| 4 | `setCurrentName`：经 `ensureName`、demote→promote、去掉 `UPDATE … source=?` | r4 §3.3（r4:134）、r5 §3.2 U1 | `repository.js:111—117` | 实读：无 `source=?` 改写；探针 P13 验证 demote 产生 former 且不被后续抹掉 | 一致 |
| 5 | `names.js` 私有 `recomputeStandardName`，apply/rename 共用 | r5 §4.1（r5:399）、§4.2（r5:410—413） | `names.js:15—19` | 实读：非 export、模块私有；`binding.js` 全文 0 命中 `recomputeStandardName`（探针 P10C） | 一致 |
| 6 | `applyArtistNames` snapshot→REPLACE→单一权威重算 | r4 §3.4（r4:141—147）、r5 §4.1 | `names.js:22—31` | 实读 + 探针 P5/P11/P12；单测 `541`/`562` 通过 | 一致 |
| 7 | `renamePlatformAccount` 删两套重建，改 `setSourceName`＋单一重算，保留历史别名守卫 | r4 §3.4（r4:149—160）、r5 §4.1 | `names.js:42—55` | 实读：`:47—49` 旧名转 former 守卫原样；探针 P11/P12/P13 | 一致 |
| 8 | `writeBinding` 三入口登记来源事实、只登记不重算（[选择] C） | r5 §4.2（r5:404—408）、§4.5（r5:449—454）、r6 §4（r6:195—210） | `binding.js:107/:128/:141` | 实读三处 `setSourceName`；探针 P10C（`setSourceName(` 计数恰 3、无 `setCurrentName`/`recomputeStandardName`）、P6-1/2/3（三入口均不重算） | 一致 |
| 9 | 三 `[选择]` A/B/C 落地；幂等提前返回语义未变 | r6 §2/§3/§4、r7 §2/§3、r8 §2/§3、r8 §1.2 | `binding.js:99—101`、`:141`、`:211—223`/`:236—248` | 探针 P8A（unbind/archive 不回清）、P9B（空名登记为 `''`）、P7（幂等重绑 `created=false`、source_names 与账号行逐字不变、仅 1 条 idempotent 事件）；实读 `normalizeBindingInput`（`:78` 空名不过滤） | 一致 |
| 10 | R2C-03 `account-guard.js` 增三个 `require*`，四码各一次 | r4 §4.1（r4:180—187）、§4.2、r5 §5.1 | `account-guard.js:1/:4/:10/:16/:22` | 探针 P14；`schema-negative.test.js` R2C-03 断言 | 一致 |
| 11 | R2C-03 `binding.js` 6 处重复判定改指 `require*`，`restoreAccount` 复用 | r4 §4.2（r4:193—202、:254—255） | `binding.js:4—5/:20/:57/:88/:171/:190/:253` | 实读：全文无 `notFound` import、无 `getAccount(...) || notFound` 重复；P14 四码仅在 guard | 一致 |
| 12 | R2C-03 `names.js` 两处改指 `requireName` | r4 §4.2（r4:197）、§3.4（r4:160） | `names.js:3/:70/:80` | 实读 `falsifyAlias`/`restoreAlias` 均 `requireName(repo,nameId)`，`row.name` 被消费 | 一致 |
| 13 | R2C-04 `store.js` 撤导出、删 4 死字段、保留 `panelOpen`+`togglePanel` | r4 §5.1（r4:221—229）、r5 §6.1 | `store.js:3—5/:8—10` | 实读全文 10 行；探针 P14；`schema-negative.test.js` R2C-04 | 一致 |
| 14 | E01a/E01b/E02 连续操作回归用例 | r4 §6.1（r4:252—301）、r5 §8.1 | `names.test.js:135—146/:148—157/:159—174` | 实读三条用例；独立全量 91/91 含三条 ✔；探针 P11/P12/P13 独立复现 | 一致 |
| 15 | B01-bind-only 回归用例 | r5 §4.3（r5:417—430） | `names.test.js:176—183` | 实读；全量 ✔ `R4SR-02 B01 绑定后直接改名仍取已知 Y 名` | 一致 |
| 16 | 541 用例删 `kind` 分类/行形态计数，只留 `currentName`+三名检索 | r5 §7.1/§7.2（r5:552—578）、r4 §6.1 | `names.test.js:13/:15—20` | 实读用例：恰 `currentName` 断言 + `['Y名','D名','P名']` 三检索；无 `kind` 计数 | 一致 |
| 17 | R4SR-03 静态断言：四码各 1 处、全在 `account-guard.js` | r5 §5.2（r5:466—485）、r4 §4.3 | `schema-negative.test.js:136—147` | 实读断言用 `scan(re,['src/server/identity'])` 目录契约 | 一致 |
| 18 | R4SR-04 静态断言：`src/web` 三条 + `tests` 区分检查文本与真实使用 | r5 §6.2（r5:516—530）、r4 §5.2 | `schema-negative.test.js:148—158` | 实读断言；独立单跑 8/8 | 一致 |
| — | 重出 `m01-tree.txt` 41 项 | 派单产出 2、AGENTS.md §5 内容层重算重绑定 | `artifacts/B03/candidates/m01-tree.txt` | §1 41/41 实算一致，哈希 `AF1F00FE…CBF980` / 4132 B | 一致 |

**施工范围外改动核查**：施工报告 §2 末行点名的 `artist-panel/query.js`、`conflicts.js`、`routes.js`、`errors.js`、`db.js`、`002/003/004_*.sql`、`_fixture.js`、`repository.test.js`、`routes.test.js`、`binding.test.js`、`conflicts.test.js`、`transaction.test.js`、`import-graph.test.js`、`names.test.js`（unit）、根配置 4 文件，均已在 §1 41 项表中逐项哈希核过；与 `m01-tree.pre-remediation.txt` 对比为累计 M0/M1 基线→当前差异（ADDED 4 / REMOVED 4 / CHANGED 22 / UNCHANGED 15），本轮 r8 候选仅 8 文件字节变化（施工报告 §6:369），未发现超出 18 项清单的新增产品代码。`tools/`、`ledger/`、`AGENTS.md` 未写入。

### 4.1 对 02 原件抽查（逐字核对，不扩写不缩减）

读取方式：Node JSON 解析 `_intake/extracted/R275_D018/02_现行规则原件_已修正/` 下 `GM_F01.json`（28 条）与 `G_CURRENT_EFFECTIVE_CLEAN.json`（536 条），按 ID 取 `rule` 字段逐字打印（ASCII-safe `\u` 转义输出，SHA16 为 UTF-8 规则文本前 16 位）。

| 规则 ID | 原文（逐字） | LEN / SHA16 | 代码行为对应 | 判定 |
|---|---|---|---|:---:|
| `GM-005` | 同一画师命名按来源优先级选择；历史初选Y>P>D，后来明确改为Y>D>P；别名仍保留。 | 43 / `69AC4126A8355384` | `names.js:6—12` `ywiki>y>d>p`，别名经 `ensureName`/`addName` 全保留；单测 `541 标准名按 Y>D>P`、探针 P5-2 | 一致，未扩写未缩减 |
| `GM-243` | 画师标准名称优先采用YWiki记录的最新画师名，保留历史别名、身份匹配及旧名检索能力。 | 43 / `A81C9E209EDE3300` | `resolveStandardName` ywiki 第一优先；`searchArtists` 全 kind 检索（排除证伪）；探针 P5-1、P11 E01a（`WIKI_OLD` 仍可检索） | 一致 |
| `GM-294` | 新旧名字都能找到同一画师，结果显示当前名字，不重复建档 | 27 / `8FA917E5A78DD4D3` | 单测 `563`：`renameArtist` 后旧名命中同一 `artistId` 且 `name='新名'`、`listArtists().length===1` | 一致 |
| `GM-295` | 旧软件已有：悬停画师名显示所有曾用名及其他平台名；重构必须还原 | 31 / `55CB7DB7AC85BBAC` | `names.js:88—100` `hoverNames`：former（未证伪）＋ 账号 `display_name`，空值不入；单测 `564`、探针 P13 | 一致 |
| `G-CAND-78`（seq 72） | 增加对某位画师单条明确被人工确认错误的历史别名作"已证伪"处理：此别名不再参与该画师名称搜索及自动身份辅助判断，但原始来源、错误别名记录及人工证伪操作留存可追溯；保留正确别名及历史名、稳定平台UID、人工绑定及画师标准名的原定规则。撤销误标也应能在安全人工核对后纠正，不得因证伪自动删除原始历史、不自动合并或拆分画师、不恢复被撤销的跨画师错误关联，也不引入G73被否决的自由备注。新增的是对旧FS003-DETAIL-01的证伪状态及搜索/身份判断排除扩展；未在当前静态证据发现旧项目已有此完整入口，不能声称已实现或已验收。 | 262 / `5396C9CB2A98AD4F` | `001_identity.sql` `is_falsified` 列；`repository.js:119—121` `setAliasFalsified`、`:123—133` `searchArtists` 与侧栏共用 `is_falsified=0`；`names.js:68—85` `falsifyAlias`/`restoreAlias` 留 `identity_event`、不删行；单测 `72` 与 `550 已证伪别名不命中侧栏筛选` | 一致：排除检索/身份判断、留痕、可撤销、不自动删史；代码未声明「已实现旧项目入口」 |

**02 抽查结论**：五条关键规则的逐字原文与代码可观察行为一致，未发现把规则写宽一档或写窄一档；`G-CAND-78` 末句「不能声称已实现或已验收」未被代码/测试以「已实现旧项目入口」形式违反（B03 判定仍为「未实现 196」，`verify-batch-table B03` T5 通过）。

### 4.2 三个 `[选择]` 与幂等语义专项

| 选择 | 裁定原文（r6 §2/§3/§4，r8 §0.2 明确不改选） | 代码落点 | 独立证据 | 判定 |
|---|---|---|---|:---:|
| A 不回清 | unbind/archive/reassign 不写旧画师 `source_names` | `binding.js:211—223`（unbind）、`:236—248`（archive）、`:104—108`/`:126—130`（改判只写目标 artist） | 探针 P8A：unbind 与 archive 后旧画师 `source_names` 逐字不变（`"p":"P_SRC"` / `"p":"P_SRC2"` 保留） | 落地且不改选 |
| B 登记空名 | `displayName` 原值不过滤，`''` 原样登记 | `binding.js:78`（`null/undefined→''`，`String()` 不做真值过滤）、`:141` | 探针 P9B：登记行 `name === ''`、`artist_name` 恰 1 行空名 | 落地且不改选 |
| C 只登记不重算 | `writeBinding` 仅 `setSourceName`，不调 `setCurrentName`/`recomputeStandardName` | `binding.js:107/:128/:141` | 探针 P10C（两符号 0 命中、`setSourceName(` 恰 3）＋ P6-1/2/3（三入口 `currentName` 均保持原标准名） | 落地且不改选 |
| 幂等提前返回 | 同画师同平台+uid 手工重绑：既不 `setSourceName` 也不 `updateAccount` | `binding.js:99—101` | 探针 P7：`created=false`、`source_names` 与账号行 JSON 逐字一致、仅新增 1 条 `binding_confirmed/idempotent` 事件 | 语义未变 |

**未新增未标 `[选择]` 的工程决定**：r8 §0.2 声明「三选择全部不变；未触发任何改选举证路径，明确不改选。不新增 `[选择]` 标签」；本轮实读 8 个改动文件与 2 个测试文件，未发现新的未标注工程取舍（例如未新增回清分支、未新增真值过滤、未新增绑定内重算、未新增兼容/回退层）。

---

## 5. 行为探针记录（独立自跑，SQLite `:memory:` ＋ stdin 喂入 Node，不落盘脚本）

**机制**：PowerShell 单引号 here-string → `node --input-type=module`；`new DatabaseSync(':memory:')` ＋ `migrate(db)`；动态 `import(pathToFileURL(resolve(...)).href)` 载入真实领域模块；全程不写任何 `.js` 脚本文件。探针对象为候选内真实 `src/` 代码，非复制实现。

**透明记录**：首次运行因**审核者自身探针脚本**第 9 组一条无效断言（误对 `.js` 源文件执行 `JSON.parse`）在第 8 行后中止，报 `SyntaxError: Unexpected token '/'`。该失败属探针脚本缺陷、**非候选缺陷**；删除该断言后完整重跑，54/54 PASS。以下为**修正后完整重跑**输出，无 `FAIL` 行。

```
PASS P1 ensureName hit returns existing id
PASS P1 hit does NOT UPDATE kind/source/is_falsified | former/manual/1
PASS P1 hit does not create duplicate row | got=1 want=1
PASS P2a initial snapshot | got={"ywiki":null,"y":"Y1","d":null,"p":"P1"} want={"ywiki":null,"y":"Y1","d":null,"p":"P1"}
PASS P2 REPLACE clears absent p | got={"ywiki":null,"y":"Y2","d":null,"p":null} want={"ywiki":null,"y":"Y2","d":null,"p":null}
PASS P3 MERGE keeps ywiki/y, adds p | got={"ywiki":"W","y":"Y","d":null,"p":"P"} want={"ywiki":"W","y":"Y","d":null,"p":"P"}
PASS P4 former kind NOT excluded | got="FNAME" want="FNAME"
PASS P4 setSourceNames did not overwrite former kind | got="former" want="former"
PASS P4 FNAME remains a single row | got=1 want=1
PASS P4 falsified excluded (p=null) | got=null want=null
PASS P5-1 ywiki wins | got={"name":"W","source":"ywiki"} want={"name":"W","source":"ywiki"}
PASS P5-2 y>d>p | got={"name":"Y","source":"y"} want={"name":"Y","source":"y"}
PASS P5-3 d>p | got={"name":"D","source":"d"} want={"name":"D","source":"d"}
PASS P5-4 p only | got={"name":"P","source":"p"} want={"name":"P","source":"p"}
PASS P5-5 falsy y skipped | got={"name":"P","source":"p"} want={"name":"P","source":"p"}
PASS P5-6 all null | got={"name":null,"source":null} want={"name":null,"source":null}
PASS P5-7 ywiki null skipped | got={"name":"Y","source":"y"} want={"name":"Y","source":"y"}
PASS P10C binding.js has NO setCurrentName
PASS P10C binding.js has NO recomputeStandardName
PASS P10C setSourceName occurrences = 3 | got=3 want=3
PASS P6 setup currentName=STD_A | got="STD_A" want="STD_A"
PASS P6-1 NOT recomputed: currentName stays STD_A | got="STD_A" want="STD_A"
PASS P6-1b p source registered | got="P_NEW" want="P_NEW"
PASS P6-1c created=true
PASS P6-2 NOT recomputed: currentName(B) stays STD_B | got="STD_B" want="STD_B"
PASS P6-2b p source registered on reassigned artist | got="P_BIND" want="P_BIND"
PASS P6-2c created=false
PASS P6-3 NOT recomputed: currentName(B) stays STD_B2 | got="STD_B2" want="STD_B2"
PASS P6-3b p source registered on override artist | got="P_AUTO" want="P_AUTO"
PASS P6-3c created=false
PASS P7 created=false on idempotent rebind
PASS P7 no register: source_names byte-identical | got="{\"ywiki\":null,\"y\":null,\"d\":null,\"p\":\"P1\"}" want="{\"ywiki\":null,\"y\":null,\"d\":null,\"p\":\"P1\"}"
PASS P7 no update: account row byte-identical | got="{\"id\":1,\"artist_id\":1,\"platform\":\"p\",\"account_uid\":\"u4\",\"display_name\":\"P1\",\"status\":\"active\",\"binding_origin\":\"manual\",\"first_full_done\":0,\"bindingEvidence\":[]}" want="..."（同值）
PASS P7 exactly one idempotent event added | got=1 want=1
PASS P8A unbind: old artist source_names unchanged | got="{\"ywiki\":null,\"y\":null,\"d\":null,\"p\":\"P_SRC\"}" want=（同值）
PASS P8A archive: old artist source_names unchanged | got="{\"ywiki\":null,\"y\":null,\"d\":null,\"p\":\"P_SRC2\"}" want=（同值）
PASS P9B registered row name = EMPTY STRING | got="" want=""
PASS P9B artist_name row with name=="" exists | got=1 want=1
PASS P11 setup std=WIKI_NEW | got="WIKI_NEW" want="WIKI_NEW"
PASS P11 E01a std stays WIKI_NEW after P rename | got="WIKI_NEW" want="WIKI_NEW"
PASS P11 E01a WIKI_OLD still searchable | got=1 want=1
PASS P12 setup std=Y_NAME | got="Y_NAME" want="Y_NAME"
PASS P12 E01b std stays Y_NAME after P rename | got="Y_NAME" want="Y_NAME"
PASS P13 E02 formerNames after Y rename | got=["Y_OLD"] want=["Y_OLD"]
PASS P13 E02 std=Y_NEW | got="Y_NEW" want="Y_NEW"
PASS P13 E02 former still [Y_OLD] | got=["Y_OLD"] want=["Y_OLD"]
PASS P13 E02 platformNames [P_NEW, Y_NEW] | got=["P_NEW","Y_NEW"] want=["P_NEW","Y_NEW"]
PASS P14 R2C-03 account_not_found only in account-guard.js | got=["account-guard.js"] want=["account-guard.js"]
PASS P14 R2C-03 artist_not_found only in account-guard.js | got=["account-guard.js"] want=["account-guard.js"]
PASS P14 R2C-03 name_not_found only in account-guard.js | got=["account-guard.js"] want=["account-guard.js"]
PASS P14 R2C-03 candidate_not_found only in account-guard.js | got=["account-guard.js"] want=["account-guard.js"]
PASS P14 R2C-04 uiState NOT exported
PASS P14 R2C-04 no dead fields (filterMode/searchDraft/scroll/overlay)
PASS P14 R2C-04 togglePanel exported
PROBE_SUMMARY PASS=54 FAIL=0
```

| 组 | 覆盖改法 | 检查数 | 结果 |
|---|---|---:|:---:|
| P1 | `ensureName` 命中不 UPDATE | 3 | 3 PASS |
| P2 | `setSourceNames` REPLACE 缺席键清空 | 2 | 2 PASS |
| P3 | `setSourceName` 单键 MERGE | 1 | 1 PASS |
| P4 | `currentSourceNames` 排除证伪/不排除 former/不覆写 former | 4 | 4 PASS |
| P5 | `resolveStandardName` 优先级＋falsy 跳过 | 7 | 7 PASS |
| P6/P10 | [选择] C 三入口登记且不重算＋静态 0 命中 | 12 | 12 PASS |
| P7 | 幂等提前返回不登记不更新 | 4 | 4 PASS |
| P8 | [选择] A 不回清（unbind/archive） | 2 | 2 PASS |
| P9 | [选择] B 登记空名 | 2 | 2 PASS |
| P11 | R2C-01 E01a 复现 | 3 | 3 PASS |
| P12 | R2C-01 E01b 复现 | 2 | 2 PASS |
| P13 | R2C-02 E02 复现 | 4 | 4 PASS |
| P14 | R2C-03/04 静态权威 | 7 | 7 PASS |
| **合计** | | **54** | **54 PASS / 0 FAIL** |

> 注：上表 P7「account row」与 P8 两行输出在 stdout 中为完整同值字符串，报告内以「=（同值）」缩写，原始 stdout 无缩写、两值逐字相等。

---

## 6. 阻断项（每项附复现）

**本轮阻断项：0 项。**

派单要求「每条阻断必须附自跑复现脚本与输出，不凭文字推理判 FAIL」。本会话对 §1 闸门、§3 四项 R2C、§4 18 项、§5 探针、附录结构断言与三校验全部**先跑命令再动笔**，未出现任何 `FAIL` / `BAD` / 非 0 退出：

- 哈希闸门：`TOTAL=41 OK=41 BAD=0`、`BINDING_BAD=0`、`EXTRA_REPORT_BAD=0`、`PROTECTED_BAD=0`。
- 结构断言：schema-negative 8/8、import-graph 4/4、全量 91/91，退出码均 0。
- 三校验：`PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条）` / `PASS BATCH-TABLE B03`，退出码均 0。
- 行为探针：`PROBE_SUMMARY PASS=54 FAIL=0`。

因无阻断项，无复现脚本需附。唯一一次非 PASS 输出为 §5 已披露的**审核者探针脚本自身缺陷**（误 `JSON.parse` 一个 `.js` 文件），与候选代码无关，已修正后完整重跑通过，按 `stage-acceptance.md` §40 不作为候选缺陷计入。

---

## 7. 非阻断项（只登记不整改）

按 `first-review.md` §16 以 `FR-` 编号；均不影响本轮五项判定，不借一审扩大整改半径。

| 编号 | 登记内容 | 依据/定位 | 性质 | 处置 |
|---|---|---|---|---|
| FR-01 | 施工报告 §1.1:42 把 `m01-tree.txt` 绑定为旧值 `275392AA…A5DE7`，与派单/实盘 `AF1F00FE…CBF980` 不一致 | 施工报告 §2:81、§6:369 已明确「按派单产出 2 重出」并给出新哈希；§1.2 的 4 份 import 源哈希为施工时旧值，与当前 41 项表中新值不同亦属同一重出 | 记录/文面不一致，非候选错配（41/41 实盘一致、清单哈希与派单一致） | 登记，不整改；不改判定 |
| FR-02 | 同路径旧 `code-first-review-r1.md`（23872 B / `67510B34…7E70`）绑定旧候选 `275392AA…A5DE7`、r3/R01—R19 并声明 `FIRST_REVIEW_PASS` | 本报告 §0 说明；施工报告 §6:361 亦在档登记该哈希 | 上一轮过期审核报告，与本轮候选不同 | 不复用其结论；本报告按派单覆盖同路径，见附录「哈希勘误」 |
| FR-03 | seq 552 归属差异挂账（二审 §6.4） | r4 §7 明列「本轮不动判定字段」；`fill.json` 未动 | 已知挂账，非产品行为缺陷 | 未回流；未宣布锁定/已实现 |
| FR-04 | seq 539 触发面未加 | r4 §7「触发面验收属后续界面/调度批」 | 后续批次范围 | 未回流；未在候选中出现新触发面代码 |
| FR-05 | `identity_event` 未登 §4 | r4 §7「登记/文面问题，非产品行为缺陷」；`001_identity.sql` 中 `identity_event` 为基线建表 | 文档/登记缺口 | 未回流 |
| FR-06 | `/api/health` 未登 §5.1 | r4 §7 同上；`src/server/main.js:17` `/api/health` 为既有基线，41 项表中 `main.js` 哈希与清单一致 | 文档缺口，既有基线未改 | 未回流 |
| FR-07 | 用例名宽于实现 | r4 §7「不借本轮改 tests 命名扩大半径」 | 命名问题 | 未改名，未回流 |
| FR-08 | `002_attribution.sql` 中 `work_attribution` 表（seq 552 邻域） | 41 项表第 8 行 `A8E88FD5…63F7` 哈希与清单一致；施工报告 §2:83 列为零改动 | 既有基线「只建表」，非本轮新增产品行为 | 登记，不整改 |
| FR-09 | 二审非阻断项 | AGENTS.md §7.3「二审非阻断只登记不整改」 | 流程约定 | 本轮未新发现二审非阻断项；未整改任何只登记项 |
| FR-10 | 三 `[选择]` 的替代方案 | r6 §2/§3/§4 已写明理由与替代；r8 §0.2 明确不改选 | 已裁决取舍，非缺陷 | 登记，不整改、不改选 |

---

## 8. 五项最高要求逐条表态（五项同时成立才 PASS）

| # | 最高要求（原文） | 表态 | 独立证据 |
|---:|---|:---:|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖 | **PASS** | 本轮 18 项施工逐条落地（§4）；02 关键 5 条逐字核对一致（§4.1）；R2C-01/02 四个连续操作回归＋B01 在 91/91 内通过；`verify-batch-table B03` T1—T7 全 PASS（表 196 / 计划 196、seq 序列一致、原文逐字、fill 键 196 全命中、统计「未实现 196」与 B03 判定一致，`fill.json` 未动）；`verify-schedule` S4「漏 0 条；多 0 条」；seq 集合未减少（12 个测试文件、91 顶层用例、32 个期望 seq 全部在测试名中命中）。本表态不宣布 B03 全批完成 |
| 2 | 模块化：依赖单向，职责分层，领域可脱离 UI 测试 | **PASS** | `import-graph.test.js` 独立 4/4（身份域图无环、`names.js` 不 import `binding.js`、`binding → conflicts` 单向）；`schema-negative.test.js` 独立 8/8；改动限于 sql/repository/names/account-guard/binding/store 既有分层＋2 测试文件；54 项探针全部直接对内存库领域函数运行、不经 UI、不启服务 |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线 | **PASS** | 「各来源当前名」写 `setSourceName`/`setSourceNames`、读 `currentSourceNames()`、算 `recomputeStandardName`（私有）各一处；`binding.js` 无第二套重算（P10C）；`ensureName` 命中 0 处 UPDATE（P1）；4 个错误码字面量各 1 处且仅在 `account-guard.js`（P14）；schema 仅 `001_identity.sql` 一次成型，无 005/006、无 `ALTER TABLE`、无兼容层/后置迁移；`store.js` 无覆盖层 |
| 4 | 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退 | **PASS** | `uiState` 撤导出、4 死字段删除（P14）；守卫返回行均被真实消费（`account.artist_id`/`row.name`/`candidate.evidence`）；幂等提前返回未新增 `updateAccount`/`setSourceName`（P7）；`currentSourceNames` 空值沿用 `resolveStandardName` 既有语义、未新增回退；三 `[选择]` 未进断言、未新增标签；未提前建 M5 状态 |
| 5 | 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示 | **PASS** | 三事实各归一处（来源名 / 平台显示名 / 曾用标准名）；541 用例不再与 `artist_name.kind` 取值/行形态耦合（§4 #16）；新增来源只改键集合、新增实体只加一个并列守卫；本轮仅 8 文件字节变化，41 项树其余 33 项与旧版逐字一致（施工报告 §6:369），`m01-tree.pre-remediation.txt` 累计差异亦无异常新增文件 |

**五项同时成立 → 一审 PASS**。不以「功能对」换「结构烂」，也不以「结构好」补「功能缺」。

---

## 附录 A. 审核范围、依据与身份绑定

**实际检查范围（与二审对等，全文）**：派单 8 部分全部执行——(1) §4 18 项逐项施工对照（方案出处实读、实际改动实读、范围外改动核查）；(2) §4.1 02 原件 5 条逐字抽查；(3) §3 R2C-01—04 逐项收口；(4) §4.2 三 `[选择]`＋幂等语义＋未新增未标工程决定；(5) 附录 B/C 结构断言与三校验自跑；(6) §5 内存库行为探针自跑；(7) §7 挂账与边界未回流；(8) 附录 D 受保护文件哈希。

**依据**：
- 项目最高要求五项（AGENTS.md 顶部原文照抄）。
- 方案链：r8 §0.2 合并指针为施工唯一入口（r4 保留项经 r5 §8.1 ＋ r5 §3—§7 ＋ r6 §2—§4 ＋ r7 §2/§3 去 r7:460/469/487 ＋ r8 §2/§3）；r4 §7 为「本轮不处理」挂账权威清单。
- 阻断源头：`code-second-review-r1.md` R2C-01—04。
- 02 原件：`_intake/extracted/R275_D018/02_现行规则原件_已修正/`。
- 角色/阶段：`C:/Users/24964/.agents/skills/wb-dev-orchestrator/references/first-review.md`、`stage-acceptance.md`（本会话实际读取）。
- 硬约束：绑定入口两处（fill.json notes[13] 裁定一）、界面不驱动抓取（裁定三）、SUP-01…SUP-15 随 B03-01 验收——本轮为代码一审，界面触发面与 SUP 断言属施工/验收批，按 r4 §7 与 AGENTS.md §7.3 不回流、不越权宣布。

**身份绑定汇总**：来源执行助手 ID 5；审核助手 `WB国际3 DS 一审审核`；审核会话 ID `01a1aae4-3a8c-7969-9e6c-468a7c085f33`（独立会话，非作者/主控/集成会话）；账号模型 `custom:workbuddy-intl3 / deepseek-v4.1-flash`（声明值）；候选清单 `artifacts/B03/candidates/m01-tree.txt` 4132 B / `AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980` + 41 文件逐项哈希（§1）；审核日期 2026-11-05。

## 附录 B. 结构断言自跑 stdout（本会话）

```
=== SCHEMA-NEGATIVE ===   node --test tests/integration/identity/schema-negative.test.js
✔ 11 画师与作品实体均无独立私人备注可写字段，无旁路写入与入口
✔ 12 无分组表与重点关注标记，且列表、单选、多选、筛选四项能力存在
✔ 56 无画师固定代表作品/指定封面，列表与身份管理仍在
✔ 67 画师实体无人工纯文本备注字段，名称、别名、身份账号与来源证据仍在
✔ 候选三列 NOT NULL：三键分别插 NULL 均抛错
✔ artist.status 值域拒收 pending_archive
✔ R2C-03 四个存在性错误码权威实现各一处
✔ R2C-04 src/web 公开面与死字段收窄
ℹ tests 8 ℹ pass 8 ℹ fail 0   EXIT_SCHEMA=0

=== IMPORT-GRAPH ===   node --test tests/unit/identity/import-graph.test.js
✔ R13b 身份域关键模块均已落盘
✔ R13b 身份域 import 图无环
✔ R13b names.js 不 import binding.js
✔ R13b binding → conflicts 单向（conflicts 不反向依赖 binding）
ℹ tests 4 ℹ pass 4 ℹ fail 0   EXIT_GRAPH=0

=== FULL SUITE ===   node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
（91 条 ✔ 逐条输出略，含 R2C-01 E01a/E01b、R2C-02 E02、R4SR-02 B01、541、562、563、564、72、R06 事务回滚 6 例、555 入口两处、R12 等）
ℹ tests 91 ℹ pass 91 ℹ fail 0   EXIT_FULL=0
NODE=v24.21.0
```

## 附录 C. 三校验自跑 stdout（本会话）

```
node tools/verify-batch-plan.mjs      → 记录 1120｜批次 13｜判断性归属 64 … PASS V1–V7   EXIT_VBP=0
node tools/verify-schedule.mjs        → PASS S1…S5；PASS SCHEDULE（55 项 / 1120 条）   EXIT_VS=0
node tools/verify-batch-table.mjs B03 → PASS T1…T7；统计：未实现 196；PASS BATCH-TABLE B03   EXIT_VBT=0
```

## 附录 D. 受保护文件哈希（写报告前后两次实算一致）

11 份派单点名文件（§1.3）+ 14 份受保护审核报告（下表，含已在 §1.3 出现的 `code-second-review-r1.md`），写前写后两次实算全部与派单/在档值一致，`PROTECTED_BAD=0`、`EXTRA_REPORT_BAD=0`。14 份实算（字节 / SHA256 全值前 16 位）：

```
code-quality-second-review-r1.md        30057  A8D1A4A9247840FB
code-second-review-r1.md                31737  DD44B961560402530E   （派单绑定值）
plan-first-review-r1.md                 24024  6EBF580728771F1C
plan-second-review-r1.md                16538  AE9B156CA65F1896
remediation-plan-first-review-r1.md     25268  5C2DA4E3371FC38C
remediation-plan-r4-first-review-r1.md  18299  5CEE8D6F35CF7882
remediation-plan-r4-second-review-r1.md 35226  D81F6B31C27A1020
remediation-plan-r5-first-review-r1.md  21313  9F92C2B38BBC3972
remediation-plan-r6-first-review-r1.md  21549  072DA1FD628BDEB8
remediation-plan-r7-first-review-r1.md  29266  261BF26D8499C609
remediation-plan-r7-second-review-r1.md 25106  B9873C8A6CFF102
remediation-plan-r8-first-review-r1.md  32283  76FDA9696DF4802E
remediation-plan-r8-second-review-r1.md 36072  2075D6FCE4C0156F
remediation-plan-second-review-r1.md    35395  5934654785ACEE50
```
（`code-first-review-r1.md` 为本轮输出文件，不在受保护集合内，其旧→新哈希见附录 E。）

## 附录 E. 哈希勘误（记录层，不改结论）

按 AGENTS.md §5「记录层改动须在该轮报告末尾追加『哈希勘误』段：改动文件、新旧哈希、改动性质；不改结论」。

| 改动文件 | 旧字节 / 旧 SHA256 | 新字节 / 新 SHA256 | 改动性质 |
|---|---|---|---|
| `artifacts/B03/code-first-review-r1.md` | 23872 / `67510B34F408ABC0D17D214FBD3F156B0A85A03FA4CF882B4ADC42FCE3037E70` | 新字节数 / 新 SHA256 见本轮审核回复末尾「一行摘要」（写后实算；为避免自指哈希，不在文件内嵌入最终值）。编码已验：`HAS_BOM=False`、`CRLF_COUNT=0`、LF-only，UTF-8 无 BOM | 本轮按派单「唯一产出」重出同路径一审报告，覆盖上一轮绑定旧候选 `275392AA…A5DE7` 的过期报告；属记录层，不改本轮 `FIRST_REVIEW_PASS` 结论，不触发重审 |

**主控补记（2026-11-05）**：被覆盖的旧报告已由主控从审核会话日志逐字节恢复为 `artifacts/B03/code-first-review-r1-pre-remediation.md`（23872 B，落盘后实算 SHA256 = `67510B34F408ABC0D17D214FBD3F156B0A85A03FA4CF882B4ADC42FCE3037E70`，与上行旧值一致）。原报告为旧候选 `275392AA…A5DE7`（整改前基线）的一审，已被 `code-second-review-r1.md` 的 FAIL 否决；恢复仅为保全证据链，不改变任何审核结论。本补记属记录层，不改结论、不触发重审。

写后受保护文件复核：`POST_WRITE_PROTECTED_BAD=0`（12 份，含 `m01-tree.txt`）、`POST_WRITE_EXTRA_BAD=0`（14 份受保护审核报告，排除本输出文件）。其余受保护文件（附录 D、§1.3）在本报告写入前后哈希均未变；`m01-tree.txt` 仍为 `AF1F00FE…CBF980` / 4132 B，41/41 未变。

## 附录 F. `stage-acceptance.md` K1—K6 签收对照

| 项 | 判定 | 定位 |
|---|:---:|---|
| K1 需求实现完整 | 满足 | §4、§4.1、§8-1；B03 196 条覆盖由 `verify-batch-table B03` T1—T7 机械校验 |
| K2 候选与设计一致 | 满足 | §1 41/41 ＋ §1.3 11 文件绑定 ＋ §4 18 项方案出处→实际改动 |
| K3 必需测试真实通过 | 满足 | 附录 B（8/8、4/4、91/91，退出码 0）＋ §5 探针 54/54 |
| K4 相关质量约束满足 | 满足 | import-graph 无环、schema-negative 负向断言、R06 事务回滚 6 例、三校验全 PASS |
| K5 可回退且阻断闭合 | 满足（本阶段） | R2C-01—04 一审核验（待二审确认，§3）；挂账不回流（§7）；无本批真实阻断 |
| K6 独立审核签收 | 满足 | 本报告：独立只读会话、绑定候选与证据、明确 `FIRST_REVIEW_PASS`；作者自测/旧 PASS/方案 PASS 均未当作本轮结论 |

方案阶段 P1—P5 已由 r8 两审通过，本轮为代码一审，不重判方案阶段。

## 附录 G. 未核验项与边界

- U-1：未连接生产实例，未使用生产库/Cookie/Token/账号凭据（按禁令，未核验也不得核验）。
- U-2：未调用 Codex 二审、未创建子代理、未读 tag `pre-redo-2026-11-03` / 旧工程 / 旧补丁链 / `.codebuddy-accounts` 历史会话；二审尚未进行。
- U-3：未对 `dist/`、`.data/` 等运行时/构建产物做字节级核验（不在派单 41 项候选与只读范围）。
- U-4：账号/模型实际平台调度值无法从进程内独立验证，按派单 Codeg profile 声明值绑定（本报告抬头）。
- U-5：02 原件仅逐字抽查派单点名 5 条；其余 1103 条与 B03 196 条原文逐字性由 `verify-batch-table B03` T4/T6/T7 机械校验，未由本会话逐条重读。
- U-6：`tests/e2e/smoke.spec.js` 在 41 项候选中（哈希已核），但派单自跑清单未含 Playwright e2e；浏览器/UI 实际渲染与悬停/右键交互未在本会话运行，属后续验收批，未宣布通过。
- U-7：seq 覆盖以测试名 `seq` 前缀统计（32 个期望 seq 全部命中，seq 552 按挂账不在测试名中），未逐条把 196 条规则映射到测试断言；该映射属 B03-01 验收批 SUP-01…SUP-15 范围。
- U-8：本报告落盘后的最终字节数/SHA256 由写后实算给出（见末尾一行）；写后受保护文件复核见附录 D/E。

---

**结论限定语**：一审 PASS 只是资格线，不宣布 B03 完成；候选一致后由主控提交二审。本审核无权宣布最终交付 PASS。

**FIRST_REVIEW_PASS**
