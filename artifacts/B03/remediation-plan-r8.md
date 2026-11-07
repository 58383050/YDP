# B03 整改方案增补 r8（针对 r7 二审 R7SR-01 / R7SR-02 的最小 delta 文字修正）

> 本方案针对 `artifacts/B03/remediation-plan-r7-second-review-r1.md`（r7 二审，25,106 B / SHA256 `B9873C8A6CFF102596E6BF168AA3881752BB355B082D6CF9ED4080AE158480B0`，结论 **FAIL**）的**两项阻断 R7SR-01 / R7SR-02**——r7 新增的两处行为说明文字经二审 §3 公共命令证伪。绑定方案原件 `artifacts/B03/remediation-plan-r7.md`（58,609 B / `7A8ECC20…532E`）、`remediation-plan-r6.md`（32,493 B / `DF932AB0…A275`）、`remediation-plan-r5.md`（54,131 B / `77697CD0…C307`）、`remediation-plan-r4.md`（40,316 B / `39F36485…7CEB`）与代码候选 `artifacts/B03/candidates/m01-tree.txt`（4,132 B / `275392AA…5DE7`，**本轮未改、`src/`/`tests/` 零改动**）。**r4 / r5 / r6 / r7 原件全部保留不动、未改动一个字节**（§1.1 本席实跑全哈希与派单一致、无 STOP）。本单**只出方案、不写任何产品代码**（AGENTS.md §7.3）；唯一落盘文件即本 `artifacts/B03/remediation-plan-r8.md`（UTF-8 无 BOM）。本轮为**第五层最小 delta 文字修正**：只修正 r7 两处仍失实的行为说明文字，不改任何已通过的改法、断言、脚本、所选取、实测输出与产品行为；三个 `[选择]` 的所选取（A 不回清 / B 登记空名 / C 只登记不重算）**全部不变**，纯文字修正、不走改选。方案两审 PASS 后由主控另派编码席施工。
>
> 二审确认（逐字见 r7 二审 §2 / §3）：r7 §1.3 三段脚本全部可执行、stdout 与 §1.4 的 41 行输出逐字一致；FR6-01 两取向差异、`Y2` 场景、幂等重绑不登记、两条 selfheal 均成立；所选取、产品改法、断言与既有输出未变；一审 NFR7-01…06 六项非阻断全部维持。**唯一问题**是 r7 新增的行为说明文字仍有两处可证伪陈述（R7SR-01 压制持续条件遗漏既有证伪排除路径；R7SR-02 把幂等重绑的请求入参 `P_REAL` 写成账号落库现名）。本轮只补齐/更正这两处文字并同步覆盖指针与结论。

---

## 0. 绑定 + 更新版合并指针表 + 判据出处

### 0.0 判据（五项原文照抄，来自 AGENTS.md 顶部；优先于任何流程条款，PASS 需五项同时成立）

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

### 0.1 本单性质与只读边界

- **第五层最小 delta**：当前有效方案 = r4 保留项 + r5 §3—§7 修订 + r6 §2—§4 补标 + **r7 §2 / §3 文字修正（剔除被 r8 覆盖的三行）** + **r8 §2 / §3 文字修正**。五层 delta 叠加；编码席按 §0.2 更新版合并指针表一处进入，不必读五份拼全貌。
- **默认走文字修正，不走改选**：`[选择] A` 所选取「不回清」、`[选择] B` 所选取「登记空名」、`[选择] C` 所选取「只登记不重算」**全部不变**；未触发任何改选举证路径，明确不改选。**不新增 `[选择]` 标签**（AGENTS.md §4.4：未标的 `[选择]` 视为越权；原件没写的才叫选择）——本轮只把既有设计的可复现行为如实写清，不引入新的语义选择。
- **只改三处失实文字**：`r7:460`（`[选择] A` 理由栏 3 末句「持续到…为止」）、`r7:469`（`[选择] A` 代价消退条件条）、`r7:487`（`[选择] B` 幂等重绑条「账号现名 P_REAL」）及随同表述。不改 r5 §3—§7 改法、断言代码、5 份脚本与实测输出；不动 r4 保留项、`001_identity.sql` 设计、任何 `src/`/`tests/` 文件。
- **不新增**：产品行为、新断言、新测试、新公开面、新文件（除 r8 本身）。
- **不重新塞进**：二审撤销的 NFR4-02 / NFR4-03、NF4SR-01 / NF4SR-02、r6 一审非阻断 NFR6-01…03、r7 一审 NFR7-01…06、r7 二审非阻断 NF7SR-01…08、已知挂账（§5 单列「本轮不处理」）。
- 判据最终回 `02_现行规则原件_已修正/`；**本方案不重述、不转述 02 规则原文**。证伪排除的既有依据按编号 `G-CAND-78`（seq 72，`02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:477` / 规则正文 `:480`）与 `r5:370` 引用，不改写、不扩展。审核回 02 逐字核对。
- **只读清单**（一律不改）：`remediation-plan-r4.md`、`remediation-plan-r4-second-review-r1.md`、`remediation-plan-r5.md`、`remediation-plan-r5-first-review-r1.md`、`remediation-plan-r6.md`、`remediation-plan-r6-first-review-r1.md`、`remediation-plan-r7.md`、`remediation-plan-r7-first-review-r1.md`、`remediation-plan-r7-second-review-r1.md`、`code-second-review-r1.md`、`fill.json`、`rule-table.md`、`construction-plan.md`、`remediation-plan-r3.md`、`candidates/m01-tree.txt`、任何 `src/`/`tests/` 文件。
- 本轮未读 `.codebuddy-accounts`、历史会话日志、全量历史报告；未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链；未连接生产实例、未碰生产库 / Cookie / Token；内存仿真仅 `SQLite :memory:` 与 stdin 喂入 `node --input-type=module`，**未落盘任何脚本或库文件**；未执行任何 git 写操作（§1.1 实跑 `git status --porcelain` 仅 `?? src/` / `?? tests/` 两项，无 `src/`/`tests/` 下 ` M` 条目）。

### 0.2 更新版合并指针表（第五层，给编码席的单一入口，不是新的业务规则）

**当前有效方案 = r4 保留项（以 r5 §8.1 清单为准） + r5 §3—§7 修订 + r6 §2—§4 补标 + r7 §2 / §3 文字修正（剔除被 r8 覆盖的 `r7:460` / `r7:469` / `r7:487`） + r8 §2 / §3 文字修正**。r7 §0.2 合并指针表**原件不动**，本表为其更新版当前有效入口。

| 层 | 文件 | 当前有效节 | 内容 | 编码席须读 |
|---|---|---|---|---|
| r4 保留项 | `remediation-plan-r4.md` | §0、§1、§2、§3.1—§3.6、§4.1—§4.4、§5.1—§5.3、§6.1、§7、§8（剔除下表作废段落） | R2C-01—04 保留改法；三处已标 `[选择]`；E01a/E01b/E02 回归；五项表态 | r4 原件 |
| r4 保留项清单 | `remediation-plan-r5.md` | **§8.1** | 「必须保留」逐项登记表，回 r4 原件；不重述 SQL | r5 §8.1 |
| r5 修订 | `remediation-plan-r5.md` | **§3—§7**（另 §0/§1/§2/§8/§9 为绑定、实测与自证） | R4SR-01—05 逐项修订：U1/U2 补标、三入口登记来源事实、静态断言、tests 期望、541 通过条件 | r5 §3—§7 |
| r5 保留 / 不处理 | `remediation-plan-r5.md` | §8.2 / §8.3 | 二审撤销项与挂账守住，不回流 | 不回流 |
| r6 补标 | `remediation-plan-r6.md` | **§2 / §3 / §4 / §5**；另 §0.0/§0.1/§0.3、§1、§6 保持有效（§0.2 由 r7 §0.2 更新版替代，r6 原件不动） | 补 `[选择]` 标签 + 判据出处索引勘误；`r6:161` / `r6:183` 两处行为后果失实陈述由 r7 §2 / §3 覆盖 | r6 §2—§4 |
| r7 文字修正 | `remediation-plan-r7.md` | **§2 / §3**（及 §0/§1/§4/§5/§6）**剔除** `r7:460` / `r7:469` / `r7:487`（及随同表述，见 §4）由 r8 覆盖 | 按 FR6-01 / FR6-02 改写 r6 两处失实文字；所选取、改法、断言、脚本、输出、产品行为不变 | r7 §2 / §3（叠加 r8 §2 / §3） |
| **r8 文字修正（本文件）** | **`remediation-plan-r8.md`** | **§2 `[选择] A` 压制持续条件、§3 `[选择] B` P_REAL 表述** | 按 r7 二审 R7SR-01 / R7SR-02：补齐证伪排除消退路径、区分请求入参与落库现名；所选取、改法、断言、脚本、输出、产品行为一律不变 | **本文件 §2 / §3** |

**作废与覆盖（明确清单，更新自 r7 §0.2）**：

| 类别 | 段落 | 处置 |
|---|---|---|
| **r7 段落被 r8 覆盖（本轮）** | **`r7:460`** `[选择] A` 理由栏 3 末句「该压制持续到该来源下一次 `setSourceName` MERGE、`setSourceNames` REPLACE 快照、或账号再次入册为止」；**`r7:469`**「代价消退条件」整条；**`r7:487`** `[选择] B`「账号现名 `P_REAL` 不进入标准名」分句及随同表述 | **r8 §2 / §3 按 R7SR-01 / R7SR-02 如实改写**；r7 原件只读保留、不改一字；其余 r7 内容不变 |
| r4 段落已被 r5 作废 | `r4:206—207`、`r4:236`、`r4:242`、`r4:309`、`r4:215`、`r4:164` | 由 r5 §5/§6/§7 对应改法替代；r4 原件只读保留、不改一字（**继承 r7 §0.2，不变**） |
| r5 段落被 r6 覆盖 | 仅限 r5 §4.2：`r5:415`、`r5:408`、`r5:410` | r6 §2/§3/§4 补 `[选择]` 标签；不改 r5 改法文字、断言代码、5 份脚本与实测输出（**继承 r7 §0.2，不变**） |
| r6 段落被 r7 覆盖 | `r6:161`、`r6:183`（及 `r6:156` 伴随收窄） | r7 §2/§3 按 FR6-01/02 改写；r6 原件只读保留（**继承 r7 §0.2，不变**） |
| 判据出处表引用文字 | `r5:21`、`r5:330` | 由 r6 §0.3 重列正确索引；r5 原件不动（**继承 r7 §0.2，不变**） |

**r4 / r5 / r6 各层覆盖关系继承 r7 §0.2「作废与覆盖」清单不变**；r7 §0.2 与 r6 §0.2 合并指针表原件均不动。编码席按 **r8 §0.2 单一入口**施工：r4 保留项 + r5 §3—§7 + r6 §2—§4 + r7 §2/§3（其中 `r7:460` / `r7:469` / `r7:487` 以 r8 §2 / §3 为准）+ r8 §2/§3。

### 0.3 判据出处（继承 r7 §0.3，不改动、不转述）

- 继承 r7 §0.3 的判据出处与索引勘误（GM-005/243/294/295、`G-CAND-78` seq 72）。
- **本轮两处修正的判据是 AGENTS.md §4.4（授权材料须如实、有真实行为比较）与最高要求第 1 项（本单「文字整改完整且可验证」）**，以及同一绑定候选 + 同一内存模型的可复现行为，**不是 02 单条规则的新解释**；故本轮未重读 1108 条 02 全文、未转述任何 02 规则原文。R7SR-01 的证伪排除属 `G-CAND-78`（seq 72）+ `r5:370` 既有设计路径（本席已核 `G_CURRENT_EFFECTIVE_CLEAN.json:477` / `:480` 与 `r5:370`，见 §1.2），不另发明自愈规则、不借邻近规则自行锁定「离场清除」。

---

## 1. 本席自跑实测（哈希 + 复放输出；数字全部来自本席命令，不照抄二审 / 主控数字）

> **本轮核心教训**：新增 / 修正的每句行为说明必须先自跑复现再落笔。下列全部 stdout 均为本席在工作目录（项目根）实际执行的命令所得；`A-falsify` / `B-account-actual` 与二审 §3 公共命令、主控转述的复现值一致，属同一绑定候选 `275392AA…5DE7` 下的可复现性，**不是照抄其数字**（本席另起 §1.3 命令自跑）。

### 1.1 开工第一步：哈希 / 字节（本席 PowerShell `Get-FileHash -Algorithm SHA256` + `(Get-Item).Length` 实跑）

| 文件 | 字节 | SHA256（本席实跑全值） | 派单值 | 比对 |
|---|---:|---|---|---|
| `artifacts/B03/remediation-plan-r7.md` | 58609 | `7A8ECC203992D3EC64C9E4E45254268EB559A3F3FC68671054C06E40CBFA532E` | 58609 / `7A8ECC20…532E` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r7-second-review-r1.md` | 25106 | `B9873C8A6CFF102596E6BF168AA3881752BB355B082D6CF9ED4080AE158480B0` | 25106 / `B9873C8A…80B0` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r7-first-review-r1.md` | 29266 | `261BF26D8499C60953C41CBBA6823691FD0E46ED7432CDE5B2566A4556923A62` | 29266 / `261BF26D…3A62` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r6.md` | 32493 | `DF932AB0CD66EB156DADB0D21A9769482CF725BBE823F1BE2E1F6FD91A85A275` | 32493 / `DF932AB0…A275` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r6-first-review-r1.md` | 21549 | `072DA1FD628BDEB8D8E10F94270DE59145B7A608B643A8D787100501B2351817` | 21549 / `072DA1FD…1817` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r5.md` | 54131 | `77697CD0D6DBFA3FFD3F4E8D84236A8E707BD9179A7F2558F4497E94958BC307` | 54131 / `77697CD0…C307` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r5-first-review-r1.md` | 21313 | `9F92C2B38BBC3972E4AF1B244C522AD3A32EC021837955BFA8A7F7762A950D71` | 21313 / `9F92C2B3…0D71` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r4.md` | 40316 | `39F36485450E1A97DB2BF89CA8E2E9E0E6FF8010B8C3A904B12FE16D51BF7CEB` | 40316 / `39F36485…7CEB` | **FULL-MATCH** |
| `artifacts/B03/remediation-plan-r4-second-review-r1.md` | 35226 | `D81F6B31C27A1020D3AB8E557BAF04F2EFA2C218721FF7355BF67E8ED5302B1C` | 35226 / `D81F6B31…2B1C` | **FULL-MATCH** |
| `artifacts/B03/code-second-review-r1.md` | 31737 | `DD44B961560402530E16D6E037F1C9D9980ED4E287DEF86B940909A7E2B5F6AB` | 31737 / `DD44B961…F6AB` | **FULL-MATCH** |
| `artifacts/B03/candidates/m01-tree.txt` | 4132 | `275392AAC20305B8A6C1901A7011D16C6266DFB8CEACFB6359690A6B940A5DE7` | 4132 / `275392AA…5DE7` | **FULL-MATCH** |

- 开工第一步点名的 8 份文件 + 另 3 份绑定文件，**字节与 SHA256 全部与派单一致 → 开工第一步通过、无 STOP**。
- 运行时（本席实跑）：`node --version` = `v24.21.0`；`node:sqlite DatabaseSync(':memory:')` 可用（§1.3 三段脚本 exit 均 0）。`candidates/m01-tree.txt` 共 **41 项**，本席逐项核过复放所用 4 份源文件哈希与登记一致：
  `src/server/identity/binding.js` 13504 / `DAE86A0885D29199CAA7720235FD8CFAEFD29472A699F1CFD159915AA594F7C7`、
  `src/server/identity/names.js` 4577 / `95A8FA1091BBF3489B402654BE98B4A55032554CCB38186CABABA9A9F56CAF56`、
  `src/server/identity/repository.js` 11251 / `CDC38D96EA71665AF9A401C996765498E65ACFF73AA6B67842402E5713C90E73`、
  `src/server/db/migrations/001_identity.sql` 2801 / `269B8946C2F432D508A2EF7E3A19E298A7CB84CC6035EE42412C3E232B61FA38`。
- `src/`/`tests/` 零改动（本席实跑）：`git status --porcelain` 中 `src/` / `tests/` 相关仅 `?? src/`、`?? tests/` 两条（整体未跟踪基线），**无任何 ` M` 条目**。

### 1.2 grep 级结构事实（本席 Grep 工具 / Read 实跑，当前代码与方案原件）

```
AGENTS.md:67          → 4. 原件没写的才叫选择：必须标 [选择] 并写明理由与替代方案；未标的 [选择] 视为越权。
binding.js:101—104    → if (manual.artist_id === artistId) { addEvent('binding_confirmed',…,'idempotent'); return { skipped:false, account: manual, created:false }; }
                        同画师同 (platform, uid) 幂等提前返回；在 :140 addAccount / :108/:128 reassignAccount 之前，既不 setSourceName 也不 updateAccount
binding.js:79         → displayName === null || undefined ? '' : String(displayName)   ← 空 display_name 真实可达
binding.js:140        → addAccount({ artistId, platform, accountUid, displayName, … })  ← 唯一产品登记写点（r5 计划写时行为在此 overlay）
binding.js            → Grep `setCurrentName|recomputeStandardName|setSourceName` = 0 命中（本席实跑）
names.js:8—11         → if (ywiki)/if (y)/if (d)/if (p) 取真值键；空串 '' falsy 被跳过，该来源不参与标准名
names.js:70—78        → export function falsifyAlias(repo, nameId){ … setAliasFalsified(nameId,true); addEvent('alias_falsified',…); }  ← 72 规则域既有能力
repository.js:99—101  → setAliasFalsified(id, falsified){ UPDATE artist_name SET is_falsified=? WHERE id=? }  ← 证伪落库既有实现
r5:370                → (b) currentSourceNames(artistId) 解析时排除 is_falsified=1 行、不排除 former 行；返回 {ywiki,y,d,p}，缺失/证伪为 null
r5:408 / r5:410       → writeBinding 经 setSourceName MERGE 登记；「只维护来源事实、不独立产生标准名」（[选择] C）
r7:460                → 「…该压制持续到该来源下一次 setSourceName MERGE、setSourceNames REPLACE 快照、或账号再次入册为止。」   ← R7SR-01 锚点
r7:469                → 「代价消退条件：压制只在该来源下一次真值写入前存在；…」                                    ← R7SR-01 同步收口
r7:487                → 「…账号现名 P_REAL 不进入标准名。」                                                        ← R7SR-02 锚点
G-CAND-78 (seq 72)    → 02 原件 G_CURRENT_EFFECTIVE_CLEAN.json:477 / 规则正文 :480：已证伪别名不参与名称搜索及自动身份辅助判断（本席已核，仅按编号引用、不转述）
```

### 1.3 本席自跑内存库复放脚本与实际输出（`SQLite :memory:`，stdin 喂入，不改任何被审文件）

运行方式：PowerShell 设 `$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)`；以 `@'…'@ | node --input-type=module` 从 **stdin 喂入**，**未落盘任何脚本或库文件**。复放模型 `$common` 逐字取自 r7 §1.3.1 第一个 js 代码块中 `console.log('===== SCRIPT A =====');` 之前的公共段（`freshRaw()` / `freshReg(clearOnLeave)` / `recomputeStandardName` / `apply` / `rename` 等），与 r7 哈希 `7A8ECC20…532E` 绑定；该公共段 `import` 当前候选（4 份源文件哈希见 §1.1）、用 `DatabaseSync(':memory:')` 建库。`$probe` 为本席新增探针：`A-falsify`、`B-account-actual`、`P3-new-account`，并原样复跑 FR6-01 两取向 / FR6-02 / 两条 selfheal / `A-no-clear` / `A-alt-clear`（Y2）。三段 r7 §1.3 脚本先各在独立 stdin 进程运行并拼接 B/C 标题，与 §1.4 的 41 行 text 块逐字比较。

**本席实际执行的完整命令**：

```powershell
Set-Location -LiteralPath "D:/program files/tools/codeg-YDP"
$OutputEncoding = [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$raw = [IO.File]::ReadAllText("artifacts/B03/remediation-plan-r7.md")
$fence = ([string][char]96) * 3
$nl = [char]10
$jsOpen = $fence + 'js' + $nl
$close = $nl + $fence
$segs = $raw.Split([string[]]@($jsOpen), [StringSplitOptions]::None)
$blocks = @()
for ($i=1; $i -lt $segs.Count; $i++) { $blocks += $segs[$i].Split([string[]]@($close), [StringSplitOptions]::None)[0] }
$txtOpen = $fence + 'text' + $nl
$claim = $raw.Split([string[]]@($txtOpen), [StringSplitOptions]::None)[1].Split([string[]]@($close), [StringSplitOptions]::None)[0]
"blockCount=$($blocks.Count)"
$actual = @()
for ($i=0; $i -lt $blocks.Count; $i++) {
  if ($i -eq 1) { $actual += '===== SCRIPT B =====' }
  if ($i -eq 2) { $actual += '===== SCRIPT C =====' }
  $actual += @($blocks[$i] | node --input-type=module)
  if ($LASTEXITCODE -ne 0) { throw "node replay failed at block $i" }
}
$joined = $actual -join $nl
"actualLines=$($actual.Count)"
"claimLines=$(($claim -split [char]10).Count)"
"match41=$($joined -ceq $claim)"
"----- 41 lines (verbatim) -----"
$joined
"----- own probes -----"
$common = $blocks[0].Substring(0, $blocks[0].IndexOf("console.log('===== SCRIPT A =====');"))
$probe = @'
import { falsifyAlias } from './src/server/identity/names.js';
{ const {db,repo}=freshReg(false); const a=repo.createArtist(),b=repo.createArtist();
  const y=writeBinding(repo,{artistId:a,platform:'y',accountUid:'y-1',displayName:'Y_OLD'}).account.id;
  const p=writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:'P_OLD'}).account.id;
  writeBinding(repo,{artistId:b,platform:'y',accountUid:'y-1',displayName:'Y_OLD'});
  rename(repo,p,'P_NEW');
  const read=()=>JSON.parse(db.prepare('SELECT source_names FROM artist WHERE id=?').get(a).source_names);
  const beforeKey=read().y;
  falsifyAlias(repo,beforeKey);
  rename(repo,p,'P_FINAL');
  console.log('A-falsify',JSON.stringify({sourceYIdBefore:beforeKey,sourceYIdAfter:read().y,yAccountArtist:repo.getAccount(y).artist_id,oldArtist:a,sourceNames:repo.currentSourceNames(a),currentName:repo.currentName(a)}));
  db.close(); }
{ const {db,repo}=freshReg(false); const a=repo.createArtist();
  const first=writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:''});
  const again=writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:'P_REAL'});
  console.log('B-account-actual',JSON.stringify({input2:'P_REAL',returnedDisplayName:again.account.display_name,storedDisplayName:repo.getAccount(first.account.id).display_name,sourceP:repo.currentSourceNames(a).p,currentName:repo.currentName(a)}));
  db.close(); }
{ const {db,repo}=freshReg(false); const a=repo.createArtist();
  writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-1',displayName:''});
  const before={sourceP:repo.currentSourceNames(a).p,currentName:repo.currentName(a)};
  const r=writeBinding(repo,{artistId:a,platform:'p',accountUid:'p-2',displayName:'P_REAL2'});
  const after={sourceP:repo.currentSourceNames(a).p,currentName:repo.currentName(a)};
  console.log('P3-new-account',JSON.stringify({before,skipped:r.skipped,created:r.created,after}));
  db.close(); }
function fr601(clearOnLeave) {
  const { db, repo } = freshReg(clearOnLeave);
  const a = repo.createArtist(); const b = repo.createArtist();
  writeBinding(repo, { artistId:a, platform:'y', accountUid:'y-1', displayName:'Y_OLD' });
  const pId = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_OLD' }).account.id;
  writeBinding(repo, { artistId:b, platform:'y', accountUid:'y-1', displayName:'Y_OLD' });
  rename(repo, pId, 'P_NEW');
  console.log('FR6-01 clearOnLeave='+clearOnLeave, JSON.stringify({ currentName: repo.currentName(a), sourceNames: repo.currentSourceNames(a) }));
  db.close();
}
fr601(false); fr601(true);
{ const { db, repo } = freshReg(false); const a = repo.createArtist();
  const pId = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'' }).account.id;
  const r2 = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_REAL' });
  console.log('FR6-02', JSON.stringify({ skipped2:r2.skipped, created2:r2.created, sourceP:repo.currentSourceNames(a).p, currentName:repo.currentName(a) }));
  db.close(); }
{ const { db, repo } = freshReg(false); const a = repo.createArtist();
  const pId = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'' }).account.id;
  writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_REAL' });
  rename(repo, pId, 'P_REAL');
  console.log('FR6-02 selfheal-rename', JSON.stringify({ sourceP:repo.currentSourceNames(a).p, currentName:repo.currentName(a) }));
  db.close(); }
{ const { db, repo } = freshReg(false); const a = repo.createArtist();
  writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'' });
  writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_REAL' });
  apply(repo, a, { p:'P_APPLY' });
  console.log('FR6-02 selfheal-apply', JSON.stringify({ sourceP:repo.currentSourceNames(a).p, currentName:repo.currentName(a) }));
  db.close(); }
for (const leaveClear of [false, true]) {
  const { db, repo } = freshReg(false); const a = repo.createArtist();
  const yId = writeBinding(repo, { artistId:a, platform:'y', accountUid:'y-1', displayName:'Y_OLD' }).account.id;
  const pId = writeBinding(repo, { artistId:a, platform:'p', accountUid:'p-1', displayName:'P_OLD' }).account.id;
  archiveAccount(repo, pId, { confirmed: true });
  if (leaveClear) { const rr = x => JSON.parse(db.prepare('SELECT source_names FROM artist WHERE id=?').get(x).source_names); const pp=(x,s)=>db.prepare('UPDATE artist SET source_names=? WHERE id=?').run(JSON.stringify(s),x); pp(a,{...rr(a),p:null}); }
  rename(repo, yId, 'Y2');
  console.log(leaveClear ? 'A-alt-clear' : 'A-no-clear', JSON.stringify({leaveClear, sourceNames:repo.currentSourceNames(a), currentName:repo.currentName(a)}));
  db.close(); }
'@
($common + $probe) | node --input-type=module
```

**本席命令的实际 stdout**：

```text
blockCount=3
actualLines=41
claimLines=41
match41=True
----- 41 lines (verbatim) -----
===== SCRIPT A =====
R4 E01a WIKI_NEW
R4 E01b Y_NAME
R4 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
R4 B01-bind-only {"expected":"Y_BOUND","actual":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}
R4 541 {"currentName":"Y名","searches":[[1],[1],[1]]}
R5 E01a WIKI_NEW
R5 E01b Y_NAME
R5 E02 {"formerNames":["Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
R5 B01-bind-only {"expected":"Y_BOUND","actual":"Y_BOUND","sourceNames":{"ywiki":null,"y":"Y_BOUND","d":null,"p":"P_NEW"}}
R5 541 {"currentName":"Y名","searches":[[1],[1],[1]]}
===== SCRIPT D =====
U2-replace-before {"ywiki":"WIKI_OLD","y":null,"d":null,"p":"P_OLD"} WIKI_OLD
U2-replace-after {"ywiki":null,"y":null,"d":null,"p":"P_NEW"} P_NEW
U2-former-row {"pResolvesTo":"Y_OLD","rowKind":"former","rowSource":"y","isFalsified":0}
U1-source-immutable {"source":"p","kind":"current"}
===== SCRIPT E =====
E02-bind-with-recompute {"formerNames":["P_OLD","Y_OLD"],"platformNames":["P_NEW","Y_NEW"]}
===== r6 1.4 =====
empty-register {"settledNameIsEmpty":true,"rowKind":"alias","currentSourceP":"","isFalsy":true,"currentName":null}
A-no-clear {"leaveClear":false,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":"P_OLD"},"currentName":"Y2"}
A-alt-clear {"leaveClear":true,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":null},"currentName":"Y2"}
===== FR6-01 =====
FR6-01 clearOnLeave=false {"currentName":"Y_OLD","sourceNames":{"ywiki":null,"y":"Y_OLD","d":null,"p":"P_NEW"}}
FR6-01 clearOnLeave=true {"currentName":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}
===== FR6-02 =====
FR6-02 {"skipped2":false,"created2":false,"sourceP":"","currentName":null}
FR6-02 selfheal-rename {"sourceP":"P_REAL","currentName":"P_REAL"}
FR6-02 selfheal-apply {"sourceP":"P_APPLY","currentName":"P_APPLY"}
===== SCRIPT B =====
R4SR-03 account ["src/server/identity/account-guard.js"]
R4SR-03 artist ["src/server/identity/account-guard.js"]
R4SR-03 name ["src/server/identity/account-guard.js"]
R4SR-03 candidate ["src/server/identity/account-guard.js"]
R4SR-03 old-file-scope ENOTDIR
R4SR-03 old-zero-selfproof ["src/server/identity/account-guard.js"]
R4SR-04 fixed ["tests/integration/identity/schema-negative.test.js"]
===== SCRIPT C =====
export-const-uiState []
dead-fields []
uiState-only ["src/web/shell/store.js"]
----- own probes -----
A-falsify {"sourceYIdBefore":1,"sourceYIdAfter":1,"yAccountArtist":2,"oldArtist":1,"sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_FINAL"},"currentName":"P_FINAL"}
B-account-actual {"input2":"P_REAL","returnedDisplayName":"","storedDisplayName":"","sourceP":"","currentName":null}
P3-new-account {"before":{"sourceP":"","currentName":null},"skipped":false,"created":true,"after":{"sourceP":"P_REAL2","currentName":null}}
FR6-01 clearOnLeave=false {"currentName":"Y_OLD","sourceNames":{"ywiki":null,"y":"Y_OLD","d":null,"p":"P_NEW"}}
FR6-01 clearOnLeave=true {"currentName":"P_NEW","sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_NEW"}}
FR6-02 {"skipped2":false,"created2":false,"sourceP":"","currentName":null}
FR6-02 selfheal-rename {"sourceP":"P_REAL","currentName":"P_REAL"}
FR6-02 selfheal-apply {"sourceP":"P_APPLY","currentName":"P_APPLY"}
A-no-clear {"leaveClear":false,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":"P_OLD"},"currentName":"Y2"}
A-alt-clear {"leaveClear":true,"sourceNames":{"ywiki":null,"y":"Y2","d":null,"p":null},"currentName":"Y2"}
```

### 1.4 一致性确认（全部取本席 §1.3 stdout）

| 项 | 本席实测 | 结论 |
|---|---|---|
| r7 §1.4 的 41 行输出 | `blockCount=3`、`actualLines=41`、`claimLines=41`、`match41=True`；三段 js 块 stdout 拼接 B/C 标题后与 §1.4 text 块 `-ceq` 逐字相等 | **全部不变** |
| FR6-01 两取向 | `false→{"currentName":"Y_OLD","sourceNames":{…"y":"Y_OLD"…"p":"P_NEW"}}`、`true→{"currentName":"P_NEW","sourceNames":{…"y":null…"p":"P_NEW"}}` | **不变** |
| FR6-02 | `{"skipped2":false,"created2":false,"sourceP":"","currentName":null}` | **不变** |
| `A-no-clear` / `A-alt-clear`（**Y2 场景**） | 两行均 `currentName:"Y2"`，仅 `p` 键存储态 `P_OLD` / `null` 不同 | **不变** |
| 两条 selfheal | `selfheal-rename {"sourceP":"P_REAL","currentName":"P_REAL"}`、`selfheal-apply {"sourceP":"P_APPLY","currentName":"P_APPLY"}` | **不变** |
| `A-falsify`（本轮新证，R7SR-01） | y 键 `id=1` 存续、y 账号仍属 B，但 `sourceNames.y=null`、`currentName="P_FINAL"` | 证伪排除路径成立 |
| `B-account-actual`（本轮新证，R7SR-02） | `returnedDisplayName=""`、`storedDisplayName=""`、`sourceP=""`、`currentName=null` | 请求入参 ≠ 落库现名 |
| `P3-new-account`（本轮新证，NF7SR-01/P3 边界） | `after:{"sourceP":"P_REAL2","currentName":null}` | 新账号覆写来源键但按 `[选择] C` 不重算 |

不变的原因是可核事实：r8 只改文档文字，不改任何代码 / 脚本 / 断言 / 产品行为；复放进程与代码候选 `275392AA…5DE7` 同字节（§1.1）。`A-falsify` / `B-account-actual` / `P3-new-account` 是本轮新增的**可达场景复放**，用于证伪 / 佐证，不构成对任何既有脚本输出的改动。

---

## 2. `[选择] A` 压制持续条件修正（对应 R7SR-01）

### 2.1 覆盖锚点

- **覆盖锚点**：`r7:460`（`[选择] A` 理由栏 3 末句「该压制持续到该来源下一次 `setSourceName` MERGE、`setSourceNames` REPLACE 快照、或账号再次入册为止」）与 `r7:469`（「代价消退条件」条）。r7 二审 R7SR-01 判定：二者把陈旧高优先级键的持续影响概括为「等待来源写入或账号回归」，**遗漏既有证伪排除路径**，且把「键的存储态存续」误当作「持续参与解析」的充分条件。r7 原件不动，r8 §2 为覆盖层；`[选择] A` 所选取「不回清」不变。
- **所选取 / 理由 1、2、4 / 替代方案 / FR6-01 两取向结论 / 低优先级 Y2 场景结论 / 未改选声明 / 裁定阶段**：全部继承 r7 §2，不改一字（本席 §1.3 复放 `FR6-01` 两取向与 `A-no-clear` / `A-alt-clear` 输出逐字不变）。

### 2.2 修正后的行为后果 / 理由（r8 权威文字，替换 `r7:460` / `r7:469`）

「陈旧高优先级键压制在册低优先级来源名」这一结论成立（FR6-01 两取向实测 `Y_OLD` vs `P_NEW`，§1.3 / §1.4，本轮不改）。但其**持续条件**须如实改写为：

> 压制是否持续，取决于**下一次既有重算时** `currentSourceNames`（`r5:370`：排除 `is_falsified=1` 行）是否仍把该键解析为高优先级真值名。**键在 `source_names` 中存续不等于持续参与解析**：`source_names` 存的是 `artist_name.id` 引用，该行被证伪后即被既定读取语义排除，键本身仍在。使压制消退的可达路径（完整集合）为：
>
> - **(a) 该来源下一次 `setSourceName` MERGE / `setSourceNames` REPLACE 快照**（r7 已列）：`renamePlatformAccount`（改名路径）经 `setSourceName` MERGE、`applyArtistNames`（apply 路径）经 `setSourceNames` REPLACE 以真值覆写 / 重建该键，伴随的既有重算取到新值。§1.3 `FR6-02 selfheal-rename {"sourceP":"P_REAL","currentName":"P_REAL"}` / `selfheal-apply {"sourceP":"P_APPLY","currentName":"P_APPLY"}` 佐真值写入覆写空键；`FR6-01 clearOnLeave=true {"currentName":"P_NEW",…}` 佐清掉该键后取在册名。
> - **(b) 账号再次入册**（r7 已列）：新的同来源绑定经 `writeBinding` → `addAccount` → `setSourceName` MERGE 覆写该来源键。但按 `[选择] C`（只登记不重算，`r5:410`「`writeBinding` 只维护来源事实、不独立产生标准名」），绑定本身**不触发重算，标准名要等下一次既有重算才变**——本席 `P3-new-account {"before":{"sourceP":"","currentName":null},"skipped":false,"created":true,"after":{"sourceP":"P_REAL2","currentName":null}}`（§1.3）实测：来源键已覆写为 `P_REAL2`，`currentName` 仍 `null`（NF7SR-01 / P3 边界：新账号绑定覆写来源键 ≠ 标准名已恢复）。
> - **(c) 键所指名称行被证伪**：`falsifyAlias`（`names.js:70—78`，72 规则域既有能力；`repository.js:99—101 setAliasFalsified` 落库）把该 `artist_name.id` 标 `is_falsified=1`；`currentSourceNames` 按 `r5:370` 既定读取语义（排除证伪）随即对该键返回 `null`。此后**任意来源**触发的下一次既有重算（`renamePlatformAccount` / `applyArtistNames`）即不再取陈旧名，而取在册低优先级来源名。本席 `A-falsify` 场景（§1.3）：先原样完成 FR6-01(false)（y 账号改判入 B、`p` 改名 `P_NEW`），再对 A 的陈旧 y 名调用真实 `falsifyAlias`，最后按既定改法将 A 的 `p` 账号改名为 `P_FINAL`；实测
>   `A-falsify {"sourceYIdBefore":1,"sourceYIdAfter":1,"yAccountArtist":2,"oldArtist":1,"sourceNames":{"ywiki":null,"y":null,"d":null,"p":"P_FINAL"},"currentName":"P_FINAL"}` —— y 原始键仍指向 `id=1`（`sourceYIdBefore` / `sourceYIdAfter` 均 1，**未 MERGE / REPLACE、账号未再入册**）、y 账号仍属画师 B（`yAccountArtist:2`），但 `sourceNames.y` 已为 `null`、`currentName` 为 `P_FINAL`：对 y 无 MERGE/REPLACE、无重新入册，压制已解除。
>
> **明确：键存续不等于持续参与解析。`r7:460` 的「持续到…为止」不是穷尽清单**——它既遗漏 (c)，也把「键的存储态存续」误当作「持续参与解析」的充分条件；**`r7:469` 的「代价消退条件」同步收口**为上述 (a)(b)(c) 三条可达路径 + 「重算时点 `currentSourceNames` 是否仍把该键解析为高优先级真值名」这一判据，不声称除此之外压制必然持续，也不把 `r7:469` 所列 selfheal 输出当成 `r7:460` 持续条件完整的证明（后者只证特定真值写入场景）。

### 2.3 自证（逐条不违反第 2—5 项）

- **第 2 项 模块化**：本修正全在方案文档层；产品职责仍落 `repository.js`（唯一写者）/ `names.js`（领域），依赖单向，领域可脱离 UI 在 `SQLite :memory:` 复放（§1.3 即脱离 UI），未新增跨层 import / 文件。
- **第 3 项**（grep 事实）：来源登记唯一写者 `setSourceName`（MERGE）/ `setSourceNames`（REPLACE），读取唯一 `currentSourceNames`（`r5:370`），重算唯一 `recomputeStandardName`；`binding.js` Grep `setCurrentName|recomputeStandardName|setSourceName` = **0 命中**（§1.2 本席实跑）。证伪是 `falsifyAlias`（`names.js:70—78`）+ `setAliasFalsified`（`repository.js:99—101`）**既有实现**，r8 不新增旁路 / 覆写 / 兼容层 / 后置迁移；覆盖只落 `r7:460` / `r7:469` 两处原文（§1.2 行号实核）。
- **第 4 项**（grep 事实）：(c) 的证伪排除是 `r5:370` 既有读取语义、`names.js:70—78` 既有能力、`names.js:8—11` 既有 falsy 跳过；`binding.js:101—104` 幂等提前返回是既有真实分支。r8 **不新增产品判定 / 校验 / 回退 / 公开面 / 断言**，不写不可达分支——`A-falsify` / `P3-new-account`（§1.3）各步均在 r5 / r6 / r7 已定改法内（改判入 B 登记、键存续、真实证伪、`rename` / `apply` 触发既有重算、新账号 `addAccount` 登记但按 `[选择] C` 不重算），无一步是外加行为。
- **第 5 项**（grep 事实）：「各来源当前名 / 排除证伪」只在 `r5:370` 一处语义 + r8 §2 一处说明；`r7:460` / `r7:469` 被覆盖后不再在别处重复表示，不在断言 / 脚本 / 测试 / 产品代码多处重复；将来 02 若补裁定，只改这一处标签文字与一个写动作，不牵动重算与断言。

---

## 3. `[选择] B` P_REAL 表述修正（对应 R7SR-02）

### 3.1 覆盖锚点

- **覆盖锚点**：`r7:487`（`[选择] B`「幂等重绑不自愈」条中「账号现名 `P_REAL` 不进入标准名」）。r7 二审 R7SR-02 判定：`P_REAL` **只是第二次请求的入参**；`binding.js:101—104` 提前返回既不 `setSourceName` 也不 `updateAccount`，账号落库 `display_name` 仍是 `''`；「账号现名 P_REAL」失实，且 §1.4 的 `FR6-02` 行未打印账号 `display_name`，不能支持该额外事实。r7 原件不动，r8 §3 为覆盖层；`[选择] B` 所选取「登记空名」不变。
- **其余各条**（`r7:486` 空名登记、`r7:488` 两条 selfheal、`r7:489` 不得写进断言、`r7:490` 五份脚本输出不变条、事实 / 所选取 / 理由 / 替代 / 未改选声明 / 裁定阶段）：全部继承 r7 §3，不改一字。

### 3.2 修正后的行为后果（r8 权威文字，替换 `r7:487`）

> **幂等重绑不自愈（如实更正 r6:183；并更正 r7:487 的「账号现名」表述）**：`FR6-02 {"skipped2":false,"created2":false,"sourceP":"","currentName":null}` —— 同画师、同 `platform + accountUid`、以真值名 `P_REAL` 再次 `writeBinding` 走 `binding.js:101—104` 提前返回（`binding_confirmed` / `idempotent`），`created:false`。须**区分「请求入参」与「落库现名」**：
>
> - `P_REAL` **只是第二次请求的入参**，被该提前返回**忽略**；
> - 该分支**既不 `setSourceName`（不登记来源键）也不 `updateAccount`（不更新账号显示名）**——这是同一提前返回的两项后果，须**同时如实**；
> - 返回行与账号行 `display_name` 均仍 `''`：本席 `B-account-actual {"input2":"P_REAL","returnedDisplayName":"","storedDisplayName":"","sourceP":"","currentName":null}`（§1.3，对原 FR6-02 只增加返回行与数据库账号行 `display_name` 的只读打印）实测；
> - 来源键解析仍为 `''`（falsy），`resolveStandardName`（`names.js:8—11`）跳过该键，标准名 `null`。
>
> 因此空名行**不是**「无害历史行、后续重绑自然让位」，而是**压制该来源参与标准名**的存续态；**不存在「已落库的账号现名 `P_REAL` 被空来源键压制」这一事实**——`P_REAL` 从未落库。
>
> **不经幂等重绑自愈**；自愈仅经两条真值写入路径成立：`FR6-02 selfheal-rename {"sourceP":"P_REAL","currentName":"P_REAL"}`（`renamePlatformAccount` 改名路径经 `setSourceName` MERGE 以真值覆写该键）、`FR6-02 selfheal-apply {"sourceP":"P_APPLY","currentName":"P_APPLY"}`（`applyArtistNames` apply 路径经 `setSourceNames` REPLACE 重建该键）——与 r7 §3 一致、不变。**不扩登记面、不给幂等分支新增更新**（不为该分支新增 `updateAccount` 或 `setSourceName`；那是外加产品行为，也违反第 4 项）。

### 3.3 自证（逐条不违反第 2—5 项）

- **第 2 项 模块化**：修正全在方案文档层；产品落点仍是 `binding.js`（绑定域）→ `repo.setSourceName`（仓储），依赖单向不变，领域可脱离 UI 内存复放。
- **第 3 项**（grep 事实）：登记路径唯一写者仍 `setSourceName`（r5 §4.1 / §4.2），apply 路径唯一写者仍 `setSourceNames`；`binding.js:101—104` 提前返回不经登记；`binding.js` Grep `setCurrentName|recomputeStandardName|setSourceName` = **0 命中**（§1.2 本席实跑）；无第二套登记逻辑、不覆写、不加兼容层、不做后置迁移。覆盖只落 `r7:487` 一处原文（§1.2 行号实核）。
- **第 4 项**（grep 事实）：空 `display_name` 是 `binding.js:79` 真实可达输入，非为不存在的东西加判定；`binding.js:101—104` 幂等提前返回、`names.js:8—11` falsy 跳过均为既有真实分支；r8 **不新增任何判定 / 过滤 / 回退 / 公开面 / 断言**，也**不给幂等分支新增 `updateAccount`**——本轮只把文字改到与可复现行为一致，不为「以后可能」写回退。
- **第 5 项**（grep 事实）：空名 / 幂等语义只在 `r5:408` 一处表行 + r8 §3 一次说明；`r7:487` 被覆盖后不重复表示，不在断言 / 脚本 / 测试 / 产品代码多处重复；将来 02 若补裁定，只改这一处标签与一次写动作。

---

## 4. 覆盖声明（r7 哪些行被 r8 覆盖）

| 覆盖单元 | 锚点（r7 原文位置） | 被覆盖的失实陈述 | r8 替换文字 | 随同收窄 / 不变 |
|---|---|---|---|---|
| 1 | **`r7:460`**（`[选择] A` 理由栏 3 末句）、**`r7:469`**（代价消退条件条） | 「该压制持续到该来源下一次 `setSourceName` MERGE、`setSourceNames` REPLACE 快照、或账号再次入册为止」；「压制只在该来源下一次真值写入前存在」 | **r8 §2.2**：(a) MERGE/REPLACE、(b) 账号再次入册（含 P3 边界）、(c) 证伪排除 + 任意来源既有重算；「键存续不等于持续参与解析」；`r7:460` 非穷尽清单、`r7:469` 同步收口 | 同一 `[选择] A` 标签内，`r7:465—467` 的 FR6-01 两取向结论与 `r7:468` 低优先级 Y2 场景结论**不变**（本席 §1.3 复放逐字一致） |
| 2 | **`r7:487`**（`[选择] B` 幂等重绑不自愈条） | 「账号现名 `P_REAL` 不进入标准名」 | **r8 §3.2**：区分请求入参与落库现名、两项后果同时如实、`P_REAL` 被忽略、返回行 / 账号行 `display_name` 均 `''`、来源键解析 `''`、标准名 `null` | `r7:486` 空名登记、`r7:488` 两条 selfheal、`r7:489` 不得写进断言、`r7:490` 五份脚本输出不变条**全部保持有效、不改一字** |

- **其余 r7 内容不变**：`r7 §0`（绑定 / 合并指针 / 判据出处）、`§1`（哈希 / grep / 复放脚本 / §1.4 的 41 行输出）、`§2` 除 `:460` / `:469` 外各条、`§3` 除 `:487` 外各条、`§4`（覆盖声明）、`§5`（本轮不处理）、`§6`（五项表态）**全部逐字有效、不改一字**；r7 文件字节不动（§1.1 实测 58609 B / `7A8ECC20…532E`）。
- **r4 / r5 / r6 各层覆盖关系继承 r7 §0.2「作废与覆盖」清单不变**；r6 §0.2 / r7 §0.2 合并指针表原件不动，r8 §0.2 为**第五层更新版当前有效入口**。
- **所选取与行为不变**：A 不回清 / B 登记空名 / C 只登记不重算全部不变；**不改选**、不改产品行为、不改断言 / 脚本 / 5 份实测输出 / r7 §1.4 的 41 行（§1.3 `match41=True`）、不动 `src/` / `tests/`。
- 编码席按 **r8 §0.2 单一入口**施工：r4 保留项 + r5 §3—§7 + r6 §2—§4 + r7 §2/§3（剔除被 r8 覆盖的 `r7:460` / `r7:469` / `r7:487`）+ r8 §2/§3。**方案两审 PASS 后方可由主控另派编码席施工**；本席不执行编码、不宣布 B03 完成权。

---

## 5. 本轮不处理（单列，避免修改半径扩散）

| 项 | 来源 | 不处理原因 |
|---|---|---|
| **NF7SR-01 … NF7SR-08**（r7 二审 §4 八项非阻断） | r7 二审 §4 | 二审明确「以上均不要求整改，不作为本轮 PASS 附加条件」；只登记。其中 **NF7SR-01（P3 边界）** 本席已在 §2.2(b) 以**本席自跑 `P3-new-account` 输出**作为既有边界如实引用，属对既有设计路径的取证，不构成对该非阻断项的整改或产品改动；其余 NF7SR-02…08 一律不回流 |
| 一审 **NFR7-01 … NFR7-06** | r7 一审 / r7 二审 §5「全部维持非阻断」 | 只登记不改 |
| **NFR6-01 / NFR6-02 / NFR6-03**（r6 一审非阻断） | r6 一审 §8 | 非阻断，不回流 |
| **NFR4-02 / NFR4-03**（r4 二审撤销的一审疑点）、**NF4SR-01 / NF4SR-02** | r4 二审 §5 / §4、r5 §8.2 / §8.3 | 不重新塞进改法、不回流 |
| r4 §7 已知挂账 / seq 552 / `identity_event` / `/api/health` / seq 539 / 用例名挂账 | r4 §7 / r5 §8.3 | 已知挂账或记录层 / 未决事项，本轮不宣布锁定或已实现 |
| 改选（A 写时清除 / B 扩 `writeBinding` 登记面到 idempotent 分支 / C 改重算时点） | 派单硬边界 | 三个 `[选择]` 所选取不变，纯文字修正、不走改选；未做改选举证 |
| 新断言 / 新测试 / 新公开面 / 新产品行为 / 新文件（除 r8 本身） | 派单硬边界 | 一律不新增 |

以上任何一项若被塞进改法，都会把修改半径扩散到记录层 / 未决挂账 / 改选举证，违反最高要求第 5 项与本单「第五层最小 delta 文字修正」边界。

---

## 6. 五项逐条表态（方案设计层）

| # | 最高要求 | 表态 | 一句理由 |
|---|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖 | **PASS（本单交付范围）** | 本单交付范围（R7SR-01 / R7SR-02 两处失实文字整改完整且可验证）已收口：证伪排除消退路径与「请求入参 / 落库现名」区分均由本席 §1.3 自跑复现支撑（`A-falsify` / `B-account-actual` / `P3-new-account`），FR6-01 两取向、FR6-02、`A-no-clear` / `A-alt-clear`（Y2）、r7 §1.4 的 41 行输出经 §1.3 `match41=True` 全部不变，不减少 seq 覆盖、不引入新缺口 |
| 2 | 模块化：依赖单向，职责分层，领域可脱离 UI 测试 | **PASS** | 修正全在方案文档层；binding → repository → names 依赖单向、领域可脱离 UI 在 `SQLite :memory:` 复放（§1.3），未新增跨层 import / 文件 |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线 | **PASS** | 产品仍 `setSourceName` / `setSourceNames` 一写、`currentSourceNames`（`r5:370`）一读、`recomputeStandardName` 一算（`binding.js` Grep 三方法 0 命中，§1.2）；r8 是覆盖 r7 三行文字的第五层单一 delta，不新建旁路 / 覆写 / 兼容层 / 后置迁移，r4/r5/r6/r7 原件不动 |
| 4 | 禁止给不存在的东西加判定、校验：不放无调用方公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退 | **PASS** | 证伪（`names.js:70—78`）、排除证伪（`r5:370`）、falsy 跳过（`names.js:8—11`）、幂等提前返回（`binding.js:101—104`）均为既有真实分支，空 `display_name`（`binding.js:79`）真实可达；r8 不新增判定 / 过滤 / 回退 / 公开面 / 断言，不写不可达分支 |
| 5 | 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示 | **PASS** | 两处修正各在 r7 单一落点（`:460` / `:469`、`:487`）由 r8 §2 / §3 覆盖，r4/r5/r6/r7 原件不动；同一事实不在断言 / 脚本 / 测试 / 产品代码重复表示；将来 02 若补裁定，只改对应一处标签文字 |

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。本方案五项同时 PASS（设计层）。

**本表态为方案设计层，不宣布当前代码候选已 PASS**：当前代码候选仍绑定 `code-second-review-r1.md`（31,737 B / `DD44B961…F6AB`）的 FAIL；本轮 `src/` / `tests/` 零改动、`candidates/m01-tree.txt`（`275392AA…5DE7`）未重算；r4 / r5 / r6 / r7 原件未改动一个字节（§1.1）。本轮只修正 r7 二审 `B9873C8A…80B0` 的阻断 R7SR-01 / R7SR-02 两处文字并同步覆盖指针与结论；方案两审 PASS 后方可由主控另派编码席施工，施工后产出新候选、重算 `m01-tree.txt` 并重绑定，按 AGENTS.md §5 回一审、候选一致后二审；只有二审明确 PASS 且证据完整才算完成。本席不宣布 B03 完成权，二审提交与否由主控裁定。
