# B03 整改方案增补 r8 独立一审 r1

**审核席**：WB国际3 hy4 一审审核（非 GPT 独立只读会话；来源执行助手 ID 5；账号/模型 custom:workbuddy-intl3 / hy4）
**审核会话 ID**：`WB3-HY4-FR-r8-r1`（独立只读会话；未恢复作者 WB国际2 HY4 席 / 主控 / 集成会话；未调用 Codex、未创建子代理）
**审核对象**：`artifacts/B03/remediation-plan-r8.md`（第五层最小 delta 文字修正），全文 393 LF 行
**审核日期**：2026-11-05
**产出**：本文件；除本报告外未写任何候选/方案/测试/生产数据；`git` 仅 `--porcelain` 只读查询；仿真仅 `SQLite :memory:` + stdin 喂入 `node --input-type=module`，未落盘脚本或库

---

## 1. 候选绑定（开工第一步实测，审核绑定此哈希）

测量方式：PowerShell `Get-FileHash -Algorithm SHA256` + `[IO.File]::ReadAllBytes(...).Length`；行号按 UTF-8 / LF 一基。**审核绑定此哈希**，仅适用于本表版本；不沿用 r7 一审旧 PASS，不将作者自测当结论。

| 文件（`artifacts/B03/` 下） | 实测字节 | 实测 SHA256 | 派单值 | 比对 |
|---|---:|---|---|---|
| `remediation-plan-r8.md`（待审） | 47640 | `C5FC28B6B978399E0C09F3EAAB6BD647C7624B2A406085CDA11415DA3DE6C475` | 47640 / `C5FC28B6…C475` | **FULL-MATCH** |
| `remediation-plan-r7.md` | 58609 | `7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E` | 58609 / `7A8ECC20…532E` | **FULL-MATCH** |
| `remediation-plan-r7-second-review-r1.md` | 25106 | `B9873C8A6CFF102596E6BF168AA3881752BB355B082D6CF9ED4080AE158480B0` | 25106 / `B9873C8A…80B0` | **FULL-MATCH** |
| `remediation-plan-r6.md` | 32493 | `DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275` | 32493 / `DF932AB0…A275` | **FULL-MATCH** |
| `remediation-plan-r5.md` | 54131 | `77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307` | 54131 / `77697CD0…C307` | **FULL-MATCH** |
| `remediation-plan-r4.md` | 40316 | `39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB` | 40316 / `39F36485…7CEB` | **FULL-MATCH** |
| `candidates/m01-tree.txt` | 4132 | `275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7` | 4132 / `275392AA…5DE7` | **FULL-MATCH** |

开工第一步点名的 7 份全值一致 → **开工第一步通过、无 STOP、不判 BLOCKED**。另 8 份绑定文件实测一致（记录备查）：r4 二审 35226 / `D81F6B31…2B1C`、r5 一审 21313 / `9F92C2B3…0D71`、r6 一审 21549 / `072DA1FD…1817`、r7 一审 29266 / `261BF26D…3A62`、代码二审 31737 / `DD44B961…F6AB`、`fill.json` 194675 / `3163FAE6…19DB`、`rule-table.md` 363663 / `FD68AC04…8253`、`construction-plan.md` 59964 / `F3410B02…28DD`、`remediation-plan-r3.md` 121540 / `12C17ABE…D11C`。

r8 §1.1 所列 4 份 import 源文件亦逐字实算一致：`binding.js` 13504 / `DAE86A08…F7C7`、`names.js` 4577 / `95A8FA10…AF56`、`repository.js` 11251 / `CDC38D96…0E73`、`001_identity.sql` 2801 / `269B8946…FA38`。`node --version` = `v24.21.0`（与 r8 §1.1 一致）。r8 实测：47640 B / 393 LF / CR=0 / 首三字节 `35,32,66`（`# B`）→ **UTF-8 无 BOM、LF-only**。`git status --porcelain` 中 `src/`、`tests/` 下 ` M` 条目数 = **0**（实测 80 行 porcelain，含其他批次未跟踪产物；见 NFR8-03）。

---

## 2. 结论

> ## **PASS**（`FIRST_REVIEW_PASS`）

**本结论为一审层 PASS，不是最终交付 PASS**：按 `AGENTS.md §5`，只有主控提交且 Codex 二审明确 PASS 且证据完整才算完成；本席无权宣布 B03 完成或代码候选 PASS。当前代码候选仍绑定 `code-second-review-r1.md`（31737 B / `DD44B961…F6AB`）的 FAIL；本轮 `src/`/`tests/` 零改动，`m01-tree.txt`（`275392AA…5DE7`）未重算。二审提交与否由主控裁定。

判据按派单「每句新增行为说明可复现 + 02 原件 + 五项同时成立」执行，不因「r8 只是文字修正、上一轮已收口大半」放宽。本轮逐句构造独立探针（非复用作者自测、非沿用旧 PASS），覆盖 §2/§3 全部行为后果/边界句；R7SR-01 / R7SR-02 两项阻断均判为如实收口；必判项 A—E 全部「符合」；无阻断项。

---

## 3. 必判项 A—E 逐条表

| 编号 | r8 落点 | 实测 / 复核 | 判定 | 证据（文件:行 / 命令） |
|---|---|---|---|---|
| **A-1** | §2.2 列 (a)(b)(c) 三条消退路径 | 三条均可复现：(a) MERGE/REPLACE 真值覆写或清空；(b) 新同来源账号覆写键；(c) 证伪排除 | 符合 | `r8:304—309`；探针 a1/a2/a3、b new-y-account、A-falsify（§6） |
| **A-2** | §2.2(c) `falsifyAlias`→`currentSourceNames` 排除证伪（`r5:370`）→下一次任意来源既有重算解压制 | T1：证伪后 `rowIsFalsified=1`、`resolvedY=null`、键仍 `id=1`；A-falsify（p 改名）、S1（apply/REPLACE）、S4（d 改名）三种「任意来源」重算均不取陈旧名 | 符合 | `names.js:70—78`、`repository.js:99—101`、`r5:370`（实读）、`r8:308—309`；T1/S1/S4/A-falsify |
| **A-3** | §2.2「键存续不等于持续参与解析」 | 明确出现两处（`:304`、`:311`）；T1 区分 `keyNow=1`（键未变）与 `resolvedY=null`（解析排除） | 符合 | `r8:304,311`；T1 |
| **A-4** | §2.2(b) 含 NF7SR-01 / P3 边界（覆写来源键但按 `[选择] C` 不重算） | P3-new-account `before/after`、S3「等下一次重算才变」、b new-y-account（atBind `currentName` 不变）逐字复现 | 符合 | `r8:307`、`r8:287`；P3-new-account / S3 |
| **A-5** | 声明 `r7:460`/`r7:469` 被覆盖、`:460` 非穷尽清单 | §0.2/§2.1/§4 标注覆盖；`:311`「`r7:460` 的『持续到…为止』不是穷尽清单——它既遗漏 (c)」；r7:460/469 实测字节与标注相符 | 符合 | `r8:50,297,311,355`；PowerShell 抽 `r7[459]/[468]/[486]` |
| **B-1** | §3.2 区分「请求入参」与「落库现名」 | `:331` 明写「须**区分**」；`:333`「`P_REAL` 只是第二次请求的入参，被该提前返回忽略」 | 符合 | `r8:331,333`；B-account-actual / S5 插桩 |
| **B-2** | §3.2 `binding.js:101—104` 提前返回两项后果（不登记来源键 + 不更新账号显示名）同时如实 | S5 插桩：幂等重绑期间 `setSourceName`=0、`updateAccount`=0；`binding.js:101—104` 分支体两者皆无 | 符合 | `r8:334`、`binding.js:101—104`（实读）；S5 |
| **B-3** | `P_REAL` 被忽略、返回行/账号行 `display_name` 均 `''` | B-account-actual：`returnedDisplayName=""`、`storedDisplayName=""`、`sourceP=""`、`currentName=null` | 符合 | `r8:335—336`；B-account-actual（与主控复现值逐字一致） |
| **B-4** | 「账号现名 `P_REAL`」失实说法清除干净 | 全文 grep：残留「账号现名 `P_REAL`」仅出现在①被覆盖陈述的引用（`:25,:50,:109,:356`）②显式否定（`:338`「不存在…这一事实——`P_REAL` 从未落库」）；无肯定性暗示 | 符合 | Grep `P_REAL\|账号现名\|落库\|现名` 全 33 处逐句核；`r8:338` |
| **B-5** | 「不经幂等重绑自愈」+ 两条 selfheal 保留不变 | `:340`「**不经幂等重绑自愈**；自愈仅经两条真值写入路径成立…与 r7 §3 一致、不变」；selfheal-rename / selfheal-apply 输出与 r7 §1.4 逐字一致 | 符合 | `r8:340`；41 行块 `:249—250`、own-probes `:270—271` |
| **C-1** | 未改 r5/r6/r7 改法、断言、脚本、既有输出、产品行为 | r4/r5/r6/r7/m01-tree 全哈希与派单一致；41 行输出块 `==` r7 §1.4；own-probes 10 行逐字复现；`src/`/`tests/` ` M`=0 | 符合 | §1 哈希表；41 行三方比对（§6）；`git status` |
| **C-2** | 独立复放清单全部可复现 | A-falsify、B-account-actual、P3-new-account、FR6-01 两取向、FR6-02、A-no-clear / A-alt-clear、两条 selfheal 全部独立复放且与 r8 声称逐字一致 | 符合 | §6 独立复放记录 |
| **C-3** | r8 §1 声称的 41 行输出块 == r7 §1.4 | 抽取 r8 §1.3 stdout 中 `----- 41 lines (verbatim) -----` 段（41 行），`-ceq` r7 §1.4 text 块 = **True**；且 == 本人独立复放 = **True** | 符合 | §6 三方比对 |
| **C-4** | 41 行块与 r7 §1.4 `match41=True` 真伪 | 独立按 r8 自身 Split 提取法重建 §1.3 命令，整段 stdout（57 行）`-ceq` r8 声称 text 块 = **True**；regex 提取法亦 `True` | 符合 | §6 完整命令复放 |
| **D-1** | 消退路径「完整集合」是否仍有遗漏 | 穷举当前工程写 `source_names`/`is_falsified` 的全部能力：MERGE(a)、REPLACE(a)、账号入册 MERGE(b)、证伪(c)；`restoreAlias`/`setCurrentName is_falsified=0` 为**再压制**（逆路径，探针 T4 证），非消退；**无画师合并/拆分**（`names.js:80`、G-CAND-78 `:480`「不自动合并或拆分画师」、全 `src` Grep 无 merge/split 函数）、**无 `DELETE FROM artist_name`** → 按派单「若当前工程无此能力则不算遗漏」，(a)(b)(c) 完备 | 符合 | Grep `src` merge/split/DELETE；`names.js:80`、02 `G_CURRENT_EFFECTIVE_CLEAN.json:480`；T4、EDGE 探针 |
| **D-2** | P3「标准名等下一次既有重算才变」与 `[选择] C` 一致 | `[选择] C` = 只登记不重算（`r5:410` 实读）；S3：atBind `currentName=null`，触发一次 rename 重算后 `P_REAL2`；b new-y-account：atBind `Y_OLD` 不变、重算后 `Y_REAL` | 符合 | `r5:410`、`r8:307`；S3 / b new-y-account |
| **D-3** | §0 合并指针表对 r7 覆盖行标注与实际字节相符 | 抽 r7:460 末句、r7:469「代价消退条件」、r7:487「账号现名 `P_REAL` 不进入标准名」逐字比对 r8 §0.2/§4 引用；r4/r5/r6 作废行号继承 r7 §0.2 且 r7 未变 | 符合 | PowerShell 抽 `r7[459]/[468]/[486]`；`r8:50,355—356` |
| **E-1** | 三个 `[选择]` 所选取不变、不进断言 | §0.1/§4/§5 三处声明 A 不回清 / B 登记空名 / C 只登记不重算不变、不新增 `[选择]` 标签；§2.3/§3.3 自证「不新增断言」 | 符合 | `r8:24,44,360,374`；`r8:317,346` |
| **E-2** | 无新增「该标未标」的工程决定（覆盖定性、消退路径清单取舍本身） | 「完整集合」为对既有设计可达行为的事实枚举（由 `r5:370`+三写路径+02 原件推出），非 02 未决的语义取舍；r7 二审 §7 已裁定此类「取证解释/既有范围登记」无新增未标产品语义决定；本轮未见改选/新通过条件 | 符合 | `r7-second-review:262`、`r8:24,61`；D-1 |
| **E-3** | §5「本轮不处理」守住（NF7SR-01…08、撤销项、挂账不回流） | §5 逐项登记 NF7SR-01…08、NFR7-01…06、NFR6-01…03、NFR4-02/03+NF4SR-01/02、挂账、改选、新断言；NF7SR-01 仅作既有边界「取证引用」并明示不构成整改 | 符合 | `r8:365—377` |
| **E-4** | §6 五项表态站得住 | 全为设计层 PASS，且与实测一致；§6 末段明确「不宣布当前代码候选已 PASS」、绑定代码二审 FAIL | 符合 | `r8:381—393`；§9 |

---

## 4. 逐句行为说明核真表（r8 §2 / §3 每句可断言行为描述）

> 复现环境：`$common` 逐字取自 r7 §1.3.1 第一个 js 块 `console.log('===== SCRIPT A =====');` 之前的公共段（本人从磁盘独立提取，4750 字符），与 r7 哈希 `7A8ECC20…532E` 绑定；自建探针从 stdin 喂入 `node --input-type=module`，`SQLite :memory:`，不落盘。

| # | r8 落点 / 句子 | 断言的事实 | 复现 / 推理证据 | 判定 |
|---|---|---|---|---|
| S1 | §2.2 `:302`「陈旧高优先级键压制在册低优先级来源名…成立（FR6-01 两取向 `Y_OLD` vs `P_NEW`）」 | FR6-01 false→`Y_OLD`、true→`P_NEW` | 41 行块 `:245—246`、own-probes `:267—268` 逐字 | 符合 |
| S2 | §2.2 `:304`「压制是否持续，取决于**下一次既有重算时** `currentSourceNames`（排除 `is_falsified=1` 行）是否仍把该键解析为高优先级真值名」 | `currentSourceNames` 排除证伪；标准名只在重算时点刷新 | `r5:370(b)` 实读；模型 `currentSourceNames` 实现 `r7:138—142`；T1（证伪后未重算 `currentNameStill=Y_OLD`）、S1/S4（重算后改取在册名）| 符合 |
| S3 | §2.2 `:304`「`source_names` 存的是 `artist_name.id` 引用，该行被证伪后即被既定读取语义排除，键本身仍在」 | 键=id 引用；证伪作用于名称行而非键 | T1：`keyIdStill=1`、`keyNow=1`、`rowIsFalsified=1`、`resolvedY=null`；模型 `setSourceName`→`ensureName` 返回 id（`r7:133—137`）| 符合（对应主控疑点2：区分清楚，无「键被改写」混写）|
| S4 | §2.2(a) `:306`「`renamePlatformAccount` 经 `setSourceName` MERGE、`applyArtistNames` 经 `setSourceNames` REPLACE 以真值覆写/重建该键，伴随的既有重算取到新值」 | MERGE/REPLACE 真值覆写解压制 | `r5:404—408` 三入口表；a1（REPLACE 真值 y→`Y_FRESH`）、a3（MERGE→`Y_MERGED`）、a2（REPLACE 缺席 y 清空→`P_SNAP`）、selfheal-rename/apply | 符合 |
| S5 | §2.2(b) `:307`「新同来源绑定经 `writeBinding`→`addAccount`→`setSourceName` MERGE 覆写该来源键；按 `[选择] C` 不重算，标准名等下一次既有重算才变」 | 覆写发生但绑定不重算 | P3-new-account（覆写 `P_REAL2`、`currentName` 仍 null）、S3（重算后 `P_REAL2`）、b new-y-account（atBind `Y_OLD`→重算后 `Y_REAL`）、T3（reassign 回册 `created:false`）| 符合 |
| S6 | §2.2(c) `:308`「`falsifyAlias`（`names.js:70—78`；`repository.js:99—101 setAliasFalsified`）把该 `artist_name.id` 标 `is_falsified=1`；`currentSourceNames` 按 `r5:370` 随即对该键返回 `null`」 | 证伪落库 + 读取排除 | 源码实读 `names.js:70—78`、`repository.js:99—101`；T1 `rowIsFalsified=1`、`resolvedY=null` | 符合 |
| S7 | §2.2(c) `:308`「此后**任意来源**触发的下一次既有重算（`renamePlatformAccount`/`applyArtistNames`）即不再取陈旧名，而取在册低优先级来源名」 | 证伪后任意来源重算均解压制 | A-falsify（p 改名→`P_FINAL`）、S1（apply/REPLACE→`P_VIA_APPLY`）、S4（d 改名→`D_NEW`）：三种不同来源重算均不取 `Y_OLD`；EDGE（无其他来源→`currentName=null`，与「重算时点解析态」判据一致，非反例）| 符合 |
| S8 | §2.2 `:309`「y 原始键仍指向 `id=1`（`sourceYIdBefore`/`sourceYIdAfter` 均 1，未 MERGE/REPLACE、账号未再入册）、y 账号仍属画师 B（`yAccountArtist:2`），但 `sourceNames.y` 已为 `null`、`currentName` 为 `P_FINAL`」 | A-falsify 五字段 + 三处「未发生」 | A-falsify 输出逐字段 `sourceYIdBefore:1,sourceYIdAfter:1,yAccountArtist:2,sourceNames.y:null,currentName:P_FINAL`；T1 键未变 | 符合 |
| S9 | §2.2 `:311`「`r7:460` 非穷尽清单；`r7:469` 同步收口；不声称除此之外压制必然持续；不把 selfheal 输出当成持续条件完整的证明」 | 对 R7SR-01 的边界声明 | r7:460 末句、r7:469 实测字节；与 r7 二审 R7SR-01 `:51,54` 要求一致 | 符合 |
| S10 | §3.2 `:331`「同画师、同 `platform+accountUid`、以 `P_REAL` 再次 `writeBinding` 走 `binding.js:101—104` 提前返回（`binding_confirmed`/`idempotent`），`created:false`」 | 幂等提前返回 | `binding.js:95—104` 实读；FR6-02 `{"skipped2":false,"created2":false,…}` | 符合 |
| S11 | §3.2 `:333`「`P_REAL` 只是第二次请求的入参，被该提前返回忽略」 | 入参被忽略 | B-account-actual `input2:"P_REAL"` 但 `returnedDisplayName=""`；S5 插桩 `setSourceName`/`updateAccount` 均 0 次 | 符合 |
| S12 | §3.2 `:334`「该分支既不 `setSourceName`（不登记来源键）也不 `updateAccount`（不更新账号显示名）——同一提前返回的两项后果」 | 两项后果同时成立 | S5 插桩 `touched:{setSourceName:0,updateAccount:0}`；`binding.js:101—104` 分支体无二者；`binding.js` 中 `updateAccount` 仅 `:230,241,256`（状态变更，非显示名）| 符合（R7SR-02 核心收口）|
| S13 | §3.2 `:335`「返回行与账号行 `display_name` 均仍 `''`」 | 两行 `''` | B-account-actual `returnedDisplayName=""`、`storedDisplayName=""` | 符合 |
| S14 | §3.2 `:336`「来源键解析仍为 `''`（falsy），`resolveStandardName`（`names.js:8—11`）跳过该键，标准名 `null`」 | falsy 跳过 | `names.js:8—11` 实读；B-account-actual `sourceP:""`、`currentName:null` | 符合 |
| S15 | §3.2 `:338`「不存在『已落库的账号现名 `P_REAL` 被空来源键压制』这一事实——`P_REAL` 从未落库」 | 否定 R7SR-02 失实陈述 | B-account-actual、S5 插桩；`:340` 紧接明示 `P_REAL` 经 rename/apply 真值写入路径确被写入（场景分明）。作用域=幂等重绑的账号 `display_name`，该作用域内逐字为真（详见 NFR8-01）| 符合 |
| S16 | §3.2 `:340`「不经幂等重绑自愈；自愈仅经两条真值写入路径成立：selfheal-rename / selfheal-apply；不扩登记面、不给幂等分支新增更新」 | 自愈路径 + 不改产品行为 | 41 行块 `:249—250`、own-probes `:270—271` 逐字；与 r7 §3 `:488` 一致、未变；`binding.js` 三方法 Grep 0 命中 | 符合 |
| S17 | §2.3/§3.3 自证 grep 事实（`:315—318`、`:344—347`） | 单一写者/读取/重算；既有能力；覆盖只落三行 | `binding.js` Grep `setCurrentName\|recomputeStandardName\|setSourceName` = **0 命中**（本人实跑）；`r5:370/408/410`、r7:460/469/487 实读 | 符合 |

---

## 5. 主控 5 疑点逐条复核结论

| 疑点 | 复核结论 | 证据 |
|---|---|---|
| **1. `match41=True`（41 行块逐字一致）** | **不成立为缺陷：声称属实**。独立抽取 r7 §1.4 text 块、r8 §1.3 stdout 中 `----- 41 lines (verbatim) -----` 段、独立复放 r7 三段 js 块，三者 `-ceq` 两两 **True**；并按 r8 自身 Split 提取法重建 §1.3 整条命令，完整 stdout（57 行）`-ceq` r8 声称 text 块 **True**。`$common` 从 r7 磁盘提取（4750 字符），与作者上下文无关。小节号措辞见 NFR8-02 | §6 三方比对 + 完整命令复放 |
| **2. A-falsify「键存续 vs 名称行被证伪」是否区分清楚（混写即阻断）** | **不成立为缺陷：r8 写对了**。§2.2(c) 标题「**键所指名称行被证伪**」、`:304`「键本身仍在」、`:309`「y 原始键仍指向 `id=1`（`sourceYIdBefore`/`sourceYIdAfter` 均 1，未 MERGE/REPLACE）…但 `sourceNames.y` 已为 `null`」——明确区分「键（id=1）未变」与「所指名称行被证伪→解析排除」，无「键被改写」混写。T1 实证 `keyNow=1`、`rowIsFalsified=1`、`resolvedY=null` | `r8:304,308—309`；T1 |
| **3. §3 是否残留「`P_REAL` 已落库/账号现名 `P_REAL`」暗示** | **不成立为缺陷：无肯定性残留**。全文 33 处 `P_REAL`/现名逐句核：仅①被覆盖陈述的引用（`:25,:50,:109,:356`，均标注为「被覆盖的失实陈述/锚点」）②显式否定（`:338`「不存在…这一事实」）③入参/探针代码/selfheal 真值写入输出（`:340` 明确归 rename/apply 路径，非重绑）。无「账号现名 `P_REAL`」肯定陈述 | Grep 全量；`r8:331—340` |
| **4. P3 边界（覆写发生但标准名不变、等下一次既有重算）是否写对** | **不成立为缺陷：r8 写对了**。§2.2(b)「绑定本身**不触发重算，标准名要等下一次既有重算才变**」+ P3-new-account（覆写 `P_REAL2`、`currentName` 仍 null）+ `NF7SR-01 / P3 边界：新账号绑定覆写来源键 ≠ 标准名已恢复」；S3 实证「下一次重算后才变 `P_REAL2`」，与 `[选择] C` 一致 | `r8:307,287`；P3-new-account / S3 / b new-y-account |
| **5. 393 行 vs 545 行，压缩是否删减必要证据** | **不成立为缺陷：证据齐全**。§1.2 grep 事实块含 `AGENTS.md:67`、`binding.js:101—104`、`:79`、`:140`、Grep 0 命中、`names.js:8—11`、`names.js:70—78`、`repository.js:99—101`、`r5:370`、`r5:408/410`、`r7:460/469/487`、G-CAND-78；§2.3/§3.3 自证覆盖全部四项须引 grep 事实；41 行输出块完整内嵌 §1.3 stdout；§1.1 全哈希表 11 份。压缩来自§1.3 不重列 r7 三段 js 正文而改为「从 r7 提取 `$common`」，该提取经本人重建复放逐字成立 | `r8:95—111,315—318,344—347`；§6 |

---

## 6. 独立复放记录（全部由本席命令实测，非照抄作者/主控数字）

**复放 A（r7 三段 js 块独立复放）**：从 r7 磁盘 regex 提取 3 个 ```js 块，各在独立 stdin `node` 进程运行，拼入 `===== SCRIPT B/C =====` 标题 → 41 行。结果：`r7 js block count=3`、`actualLines=41`、`claim7 Lines=41`、`replay == r7 §1.4 claim : True`。r7/r8 CR 计数均 0（LF-only）。

**复放 B（41 行块三方比对）**：`r8 41block == r7 §1.4 : True`；`r8 41block == replay : True`（r8 stdout text 块 57 行，41block 起始 idx=4 / 结束 idx=46）。

**复放 C（r8 §1.3 完整命令忠实重建，含其 Split 提取法）**：`blockCount=3`、`actualLines=41`、`claimLines=41`、`match41=True`，整段 stdout 57 行 `-ceq` r8 声称 text 块 **True**。注：`Invoke-Expression` 被沙箱安全策略拒绝（未强绕），改由本席按 r8 §1.3 的 `$segs.Split` / `$claim` / `$common` 逻辑逐行重建，等价且更独立。

**复放 D（own-probes 10 行，`$common`+r8 `$probe`）**：`node exit=0`、10 行输出 `-ceq` r8 `----- own probes -----` 段 **True**；其中 `A-falsify`、`B-account-actual` 与派单主控两探针复现值逐字 **True**：
```
A-falsify {"sourceYIdBefore":1,"sourceYIdAfter":1,"yAccountArtist":2,"oldArtist":1,"sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_FINAL"},"currentName":"P_FINAL"}
B-account-actual {"input2":"P_REAL","returnedDisplayName":"","storedDisplayName":"","sourceP":"","currentName":null}
```
其余：`P3-new-account {"before":{"sourceP":"","currentName":null},"skipped":false,"created":true,"after":{"sourceP":"P_REAL2","currentName":null}}`、FR6-01 两取向、FR6-02、两条 selfheal、A-no-clear / A-alt-clear 全部与 r8 §1.3/§1.4 逐字一致。

**复放 E（自建句子级探针，非 r8 自带）**：
| 探针 | 实测输出 | 用途 |
|---|---|---|
| S1 falsify+apply 重算 | `{"base":{"currentName":"Y_OLD","sourceNames":{…"y":"Y_OLD"…}},"after":{"sourceNames":{"y":null,…"p":"P_VIA_APPLY"},"currentName":"P_VIA_APPLY"}}` | (c)「任意来源」apply 路径 |
| S2 falsify+restore+rename | `{"sourceNames":{…"y":"Y_OLD"…},"currentName":"Y_OLD"}` | 撤销证伪=再压制（逆路径） |
| S3 P3 下一次重算 | `{"atBind":{"sourceP":"P_REAL2","currentName":null},"after":{"sourceP":"P_REAL2","currentName":"P_REAL2"}}` | (b)/`[选择] C` 边界 |
| S4 falsify+d 改名 | `{"sourceNames":{"y":null,"d":"D_NEW",…},"currentName":"D_NEW"}` | (c)「任意来源」第三来源 |
| S5 幂等重绑插桩 | `{"touched":{"setSourceName":0,"updateAccount":0},"returnedDisplayName":"","storedDisplayName":"","sourceP":""}` | §3.2 两项后果 |
| a1/a2/a3（REPLACE 真值 y / REPLACE 缺席 y / MERGE 真值 y）| `Y_FRESH` / `P_SNAP`(y:null) / `Y_MERGED` | (a) 三变体 |
| b new-y-account | atBind `{"y":"Y_REAL","currentName":"Y_OLD"}` → 重算后 `Y_REAL` | (b) 同来源覆写 |
| T1 证伪即时读 | `{"keyIdStill":1,"keyNow":1,"rowIsFalsified":1,"resolvedY":null,"currentNameStill":"Y_OLD"}` | 键存续≠参与解析 |
| T2 空名 MERGE | `{"resolvedY":"","currentName":"P_NEW"}` | falsy 跳过 |
| T3 reassign 回册 | `{"skipped":false,"created":false,"resolvedY":"Y_OLD","currentName":"Y_OLD"}` | 改判路径 |
| T4 restore 反转 | `{"afterFalsifyY":null,"afterRestoreY":"Y_OLD","currentName":"Y_OLD"}` | 证伪可逆（与 G-CAND-78 `:480` 一致） |
| EDGE 无其他来源 | `{"before":{…"currentName":null},"after":{…"currentName":null}}` | (c) 判据边界 |

**02 原件核验**：`GM_F01.json`（28 项平坦数组）0 基索引 `list[4]=GM-005`、`[13]=GM-090`、`[14]=GM-130`、`[19]=GM-213`、`[25]=GM-243`、`[26]=GM-294`、`[27]=GM-295` 与 r8 §0.3 继承的索引勘误一致；`G_CURRENT_EFFECTIVE_CLEAN.json:477`=`"id": "G-CAND-78"`、`:480` 含「不自动合并或拆分画师」「证伪」「撤销误标…纠正」，为 (c) 与「无合并/拆分能力」的原件依据。

---

## 7. 阻断项 FR8-01…

**无**。本轮未发现可第三人复现的正文事实错误、候选/证据错配、未闭合阻断项或新增真实缺陷。逐句核真表 S1—S17 全部「符合」；必判项 A—E 全部「符合」；主控 5 疑点全部「不成立为缺陷」。R7SR-01（证伪消退路径漏列）与 R7SR-02（`P_REAL` 误写为账号现名）均判为如实收口：前者由 §2.2(a)(b)(c)+`:311` 非穷尽声明+「键存续≠参与解析」收口，后者由 §3.2 区分入参/落库现名+两项后果+显式否定收口。

---

## 8. 非阻断项（登记并给出为何非阻断）

- **NFR8-01（措辞作用域）**：`r8:338`「`P_REAL` 从未落库」为强调性绝对措辞。**为何非阻断**：①作用域为 §3.2 主题「幂等重绑不自愈」下该次请求的账号 `display_name`/空来源键解析，该作用域内逐字为真（B-account-actual `storedDisplayName=""`、S5 插桩两方法 0 次）；②`:340` 紧接明示 `P_REAL` 在 selfheal-rename（rename 路径 `setSourceName` MERGE 真值写入）中确被写入 `sourceP`，二者场景分明，未把「重绑」写成自愈、未复活 R7SR-02；③派单 R7SR-02 必要整改要求「账号名和来源键均仍为空」已逐字满足。非事实错误。
- **NFR8-02（小节号指代）**：主控疑点1/派单 C 称「r8 §1.4 与 r7 §1.4 逐字一致」；实际 r8 §1.4 是「一致性确认」表，41 行逐字块位于 r8 §1.3 的 stdout text 块 `----- 41 lines (verbatim) -----` 段（`:221—262`）。**为何非阻断**：r8 §1.4 首行自身正确表述为「r7 §1.4 的 41 行输出…`-ceq` 逐字相等」，未自称「r8 §1.4 == r7 §1.4」；本人已按实际落点（§1.3 stdout 段）独立复放并三方比对为 True，指代松紧不影响结论。
- **NFR8-03（环境自证措辞）**：`r8:30`「`git status --porcelain` 仅 `?? src/` / `?? tests/` 两项」为 §1.1 正确表述的紧缩转述。**为何非阻断**：①`r8:91` 有正确限定「`src/`/`tests/` **相关**仅…两条…无任何 ` M` 条目」；②本人实测 `src/`/`tests/` 下 ` M` 条目数 = **0**，4 份源文件哈希与 m01-tree 登记一致，`src/`/`tests/` 零改动结论独立成立；③当前 80 行 porcelain 含其他批次未跟踪产物与 `ledger/` 等记录层 ` M`，均不在 `src/`/`tests/` 下；④r7 二审 `NF7SR-07` 已裁定此类「实测数字/措辞」不单独阻断，r8 §5 已登记该族非阻断只登记不回流。
- **NFR8-04（证据引用语义）**：`r8:306` 以 `FR6-01 clearOnLeave=true`（`[选择] A` 未选取的「写时清除」替代模型）作「清掉该键后取在册名」佐证。**为何非阻断**：①该输出真实可复现（41 行块 `:246`）；②「清掉该键」属 U2 REPLACE 缺席键清空语义（`r5:369`），本人 a2 探针以**已选取设计**的 REPLACE 缺席键独立复现同一后果（`P_SNAP`、y:null）；③`:311` 明确「不把 `r7:469` 所列 selfheal 输出当成持续条件完整的证明」，已吸收 r7 二审 R7SR-01 的告诫；④未把替代方案写成验收条件或改选（§0.1/§5 守住）。
- **NFR8-05（证伪可逆性未单列）**：r8 §2.2 未单列 `restoreAlias`（`names.js:81`）/`setCurrentName is_falsified=0`（`repository.js:94`）为路径。**为何非阻断**：二者为**再压制**（逆路径），T4 实证撤销证伪后 `currentName` 回到 `Y_OLD`；r8 `:304` 的判据「取决于**下一次既有重算时** 解析态」恰能覆盖此情形（若重算前撤销，则重算时仍解析真值→压制持续），未声称「永久消退」；G-CAND-78 `:480` 要求可纠正，r8 未与之冲突；不属于「使压制消退的可达路径（完整集合）」的枚举对象。

---

## 9. 五项逐条表态（PASS 需五项同时成立）

判据 = 项目最高要求五项原文（`AGENTS.md` 顶部）；本表态限**本单方案文字整改与其一审结论**，不把旧代码 FAIL 转成 PASS。

| # | 最高要求 | 表态 | 一句理由 |
|---|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖 | **PASS** | R7SR-01/02 两处失实文字逐句收口且可复现（§4 表 17 句全「符合」、§6 独立复放）；FR6-01 两取向、FR6-02、Y2、41 行输出、own-probes 逐字不变；不减少 seq 覆盖、不引入新缺口 |
| 2 | 模块化：依赖单向，职责分层，领域可脱离 UI 测试 | **PASS** | 修正全在方案文档层；binding→repository→names 依赖单向；全部探针在 `SQLite :memory:` 脱离 UI 运行，未新增跨层 import/文件 |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线 | **PASS** | 产品仍 `setSourceName`/`setSourceNames` 一写、`currentSourceNames`(`r5:370`) 一读、`recomputeStandardName` 一算（`binding.js` 三方法 Grep 0 命中）；r8 是覆盖 r7 三行文字的第五层单一 delta，r4/r5/r6/r7 原件哈希未变，无旁路/覆写/兼容层/后置迁移 |
| 4 | 禁止给不存在的东西加判定、校验：不放无调用方公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退 | **PASS** | 证伪(`names.js:70—78`)、排除证伪(`r5:370`)、falsy 跳过(`names.js:8—11`)、幂等提前返回(`binding.js:101—104`)均既有真实分支；r8 不新增判定/过滤/回退/公开面/断言（§2.3/§3.3 自证），三个 `[选择]` 不进断言 |
| 5 | 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示 | **PASS** | 两处修正各在 r7 单一落点（`:460`/`:469`、`:487`）由 r8 §2/§3 覆盖，原件不动；「消退路径/键存续判据」只在 §2.2 一处权威说明，不在断言/脚本/测试/产品代码重复表示 |

**五项同时 PASS（方案设计层，一审）**。本席不宣布代码候选或 B03 完成；`code-second-review-r1.md` 的 FAIL 仍绑定；方案两审 PASS 后方可由主控另派编码席施工，施工后产出新候选、重算 `m01-tree.txt` 并重绑定，按 `AGENTS.md §5` 回一审、候选一致后二审；只有二审明确 PASS 且证据完整才算完成。

---

## 附：审核范围、依据与未核验项

- **范围**：r8 全文 393 行 + r7 全文 545 行（含 §1.3 三段 js、§1.4 41 行块）+ r7 二审 / r6 一审等关联报告按编号抽读 + 4 份 import 源文件逐行实读 + r5 §3—§4（`r5:370/404—410`）实读 + 02 原件 GM_F01 索引与 G-CAND-78 `:477/:480` 实读。审核范围与二审对等（全文），判据回 02 原件，非仅方案自洽。
- **依据**：`AGENTS.md` 顶部五项、§4.4（未标 `[选择]` 视为越权）、§4.5（审核对原件、全文对等）、§2 权威顺序（02 原件）、r7 二审 R7SR-01/02 及其 REQUIRED_CHANGES；`first-review.md` / `stage-acceptance.md`（P1—P5、K6 独立签收定义）。
- **未核验项（如实登记，不影响本单阶段判据）**：①未逐字重读 1108 条 02 全文（本轮判据为 §4.4 + 最高要求第 1 项 + 同绑定候选可复现行为，r8 §0.3 已声明不转述 02 原文；所涉 GM 索引与 G-CAND-78 已回原件核验，与 r7 二审 §6.4/§7 同口径）；②未重新验收 196 条规则落地、未运行功能/性能/恢复测试（本单交付物为方案文字，`src/`/`tests/` 零改动，代码候选仍绑定 FAIL，属实现验收阶段门槛）；③未逐字重读 `fill.json`/`rule-table.md`/`construction-plan.md`/`r3` 基线内容（哈希与派单一致、本轮未触碰，按「证据只增不改」不重复展开）；④未连接/修改任何生产实例、未碰生产库/Cookie/Token；未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链、`.codebuddy-accounts` 历史会话。

**结论：`FIRST_REVIEW_PASS`（一审 PASS，候选绑定本文件 §1 哈希；不构成最终交付 PASS）。**
