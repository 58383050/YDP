# B03 / M2 整改方案 r3 独立一审

**审核席**：WB国际2 DS 0.11 一审审核（非 GPT 独立只读会话；来源执行助手 ID 5；账号/模型 custom:workbuddy-intl2 / deepseek-v4.1-flash-sg）
**审核会话 ID**：`WB2-DS-FR-m02-r3`（独立只读会话；未恢复作者会话、未调用 Codex、未创建子代理、未进入 plan 模式）
**审核对象**：`artifacts/B03/remediation-plan-m02-r3.md`（47453 B / 354 行；r2 一审 3 项阻断的最小修订）
**审核日期**：2026-11-05
**产出**：仅本文件。未写 `src/`、`tests/`、方案原件、既有报告、候选；未覆盖 `remediation-plan-m02-first-review-r2.md`。

---

## 1. 绑定哈希（开工第一步，实测）

测量方式：PowerShell `Get-FileHash -Algorithm SHA256` + `(Get-Item).Length`。**本报告结论只绑定下表版本**。

| 文件 | 派单字节 | 实测字节 | 实测 SHA256 | 比对 |
|---|---:|---:|---|---|
| `artifacts/B03/remediation-plan-m02-r3.md`（待审） | 47453 | 47453 | `13465476792BDBC1DB55EA6CC01D2F81D6E87A73070E0A617AFE9B5AE9C33E3A` | **MATCH** |
| `artifacts/B03/remediation-plan-m02-r2.md`（被修订版） | 84066 | 84066 | `4BE84C525DF2695BC7EDF7131F8E69FB99F3B9FC9CFE1F9BE81B134A9F0CE7C5` | **MATCH** |
| `artifacts/B03/remediation-plan-m02-first-review-r2.md`（3 项阻断源） | 39560 | 39560 | `DBABA1F53045F9B6754A307360F769F9C57BCE4F045A24B3317246DA1C39A8A9` | **MATCH** |
| `artifacts/B03/remediation-plan-m02-r1.md`（delta 基线） | 68568 | 68568 | `BE57DA66BCA549155AFC8F84723DB38EE5E5278E066891A02F083C3B46EF3BBA` | **MATCH** |
| `artifacts/B03/code-second-review-m02-r1.md`（事实源） | 116476 | 116476 | `BCFE1058234EA681E1EA3E1F683DE59ED190CF6F822B29AB2FA77CA3255D0AF1` | **MATCH** |
| `artifacts/B03/construction-plan.md`（施工方案） | 59964 | 59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | **MATCH** |
| `artifacts/B03/candidates/m02-tree.txt`（候选，本轮零改动） | 6159 | 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | **MATCH** |
| `artifacts/B03/fill.json`（受保护判定） | 194675 | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | **MATCH** |
| `artifacts/B03/rule-table.md`（受保护判定） | 363663 | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | **MATCH** |

源文件实盘（与 `m02-tree.txt` 基线比对）：

| 源文件 | 实测字节 / SHA256 | `m02-tree.txt` 登记 | 结果 |
|---|---|---|---|
| `src/server/library/renamer.js` | 9334 / `609BADD3E3E7CD499D89D5E20725DF12FCF143A5C0478216C8C3DD49FBEC3268` | L24 `9334 609badd3…3268` | **MATCH** |
| `src/server/library/repair.js` | 4860 / `9F379E2CBC3EA4E34BADF36D0109667BC8E120802A7366E0672F202F9217CF53` | L25 `4860 9f379e2c…cf53` | **MATCH** |
| `src/server/library/naming.js` | 4147 / `11086CA936180AAAADB6D09412E16FDB959060C1D363E077C4EF39DFA385784C` | L20 `4147 11086ca9…784c` | **MATCH** |

**候选树 60 项逐项实盘比对**：`m02-tree.txt` 60 行，逐行 `Get-FileHash` + 字节比对，**60/60 全等、0 缺失、0 不符**。方案点名的 8 个产品文件与 7 个测试文件全部在册，本轮候选零改动。

**自跑基线（写报告前，原样抄录）**

```text
node tools/verify-batch-plan.mjs      -> PASS V1–V7
node tools/verify-schedule.mjs        -> PASS SCHEDULE（55 项 / 1120 条）
node tools/verify-batch-table.mjs B03 -> 统计：未实现 196 / PASS BATCH-TABLE B03
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
  tests 132 / suites 0 / pass 132 / fail 0 / cancelled 0 / skipped 0 / todo 0 / duration_ms 2003.6397
```

9/9 哈希全等、60/60 候选全等 → 未触发 STOP / BLOCKED。`node --version` = `v24.21.0`。

---

## 2. 结论

> ## **FIRST_REVIEW_PASS**（一审放行）
> 阻断项：**无**。r2 一审的 **FR-01 / FR-02 / FR-03 三项均已收口**；未发现新的阻断级缺陷。

- **FR-01 已收口**：r3 的两遍扫描把「no-op 名占用」前移到第一遍，P1（`doRename` 同目录旧名＋标准名）在正序/反序两种枚举下结果完全相同、两文件俱在；P2（跨来源同名）目标原文件幸存、两文件俱在、`ok===true`；P3（目标目录自身 `.rot`）零移动、无任何 `-N.rot` 孤儿；P4 改用 `sourceFolders:['New','New']` 后确实走到「零移动 + `ok===true` + 目录集合不变」，不再靠 ENOENT 空转。我另构造的两个反例（同目录两文件改名到同一目标名；目标目录自身含需改名的旧名文件）均保留两份、未被 `isSelf && from===to` 误跳过。
- **FR-02 已收口**：`moves.push({ item, srcAbs, dstAbs })` 实盘存在于 `repair.js:77`（r2 伪码 L362），`m.item.sourceRelPath` 可用；r2 L355 已给 `backups` 加 `srcRelPath: item.sourceRelPath`。场景 ① 实跑 `recovered.restored` 恰为 `[item1.sourceRelPath]`、`failed` 为空、`backups===2`、源存在/目标不存在；场景 ② `failed.relPath` 为 `sourceRelPath` 且不等于 `targetRelPath`；成功与 `not_approved` 均不带 `recovered`。
- **FR-03 已收口**：三处替换串与 r1 L513 / r2 L60 / r2 L555 原文逐字对应；替换后合并稿不再有「第 1—7 步原样保留」，第 4 步括号改为「静态组合根接线断言 + 受控 tick / 真实路由行为断言」；残余的「VM 实跑」字样只出现在否定/历史引用（L28/L307/L323/L496/L590/L615），不构成执行指令。B-07 的处置定论未被改动。
- 新增非阻断登记 7 项（§4：N-01—N-07；继承项 N-08/N-11/N-12/N-13 见 §7），均为记录层或边界说明，不改变上述三项收口与五项判据的成立。
- **本结论是一审层结论，不是最终交付结论**：PASS 只是放行资格；主控可据此提交二审（`gpt-6.1-sol / ultra` 只读），最终交付以二审明确 PASS 且证据完整为准。本席无权宣布最终交付 PASS。

---

## 3. FR-01 / FR-02 / FR-03 逐项收口表

### 3.1 FR-01（B-01 未收口）——**收口**

**r3 改法落点核对（实盘）**：`filePlan` 定义 `renamer.js:34—55`、调用点仅 `:74`（`doRename`）与 `:187`（`mergeArtistFolders`），Grep `filePlan\(` 无第三处；`taken` 预置 `:178—180`；`sourceFolders.length < 2` 前置 `:169`；空源 `rmdir` `:195—199`。r3 声明的落点与实盘一致。

**独立探针（`D:\tmp\m02-r3-probe.mjs`，一次性脚本，未落盘仓库；`filePlan` / merge 循环按 r3 §1 修订一完整形态逐字复刻，naming 按 r2 §1 B-02 合并稿复刻）**

```text
P1_PLAN_FWD [{"from":"123 p0 A.jpg","to":"123 p0 New-1.jpg"},{"from":"123 p0 New.jpg","to":"123 p0 New.jpg"}]
P1_DEST_FWD {"names":["123 p0 New-1.jpg","123 p0 New.jpg"],"contents":{"123 p0 New-1.jpg":"OLD-CONTENT","123 p0 New.jpg":"CORRECT-CONTENT"},"leftoverOld":[]}
P1_PLAN_REV [{"from":"123 p0 New.jpg","to":"123 p0 New.jpg"},{"from":"123 p0 A.jpg","to":"123 p0 New-1.jpg"}]
P1_DEST_REV {"names":["123 p0 New-1.jpg","123 p0 New.jpg"],"contents":{"123 p0 New-1.jpg":"OLD-CONTENT","123 p0 New.jpg":"CORRECT-CONTENT"},"leftoverOld":[]}
P2_RESULT {"ok":true,"moved":1,"names":["123 p0 New-1.jpg","123 p0 New.jpg"],"contents":{"123 p0 New-1.jpg":"SOURCE-COPY","123 p0 New.jpg":"TARGET-ORIGINAL"},"aExists":false}
P3_MOVES []
P3_RESULT {"ok":true,"moved":0,"names":["123 p0 New.jpg","123 p0 New.jpg.rot"],"anyDashRot":false}
P4_FIRST {"ok":true,"moved":1,"s1":["123 p0 New-1.jpg","123 p0 New.jpg"]}
P4_SECOND_NEW_NEW {"ok":true,"moved":0,"error":null,"s2":["123 p0 New-1.jpg","123 p0 New.jpg"],"equal":true}
P4_SECOND_SAME_INPUT {"first":{"ok":true,"moved":1},"second":{"ok":false,"moved":0,"error":"ENOENT: no such file or directory, scandir 'D:\\tmp\\m02r3-p4b-oi51Cf\\A'"}}
E1_PLAN [{"from":"123 p0 A.jpg","to":"123 p0 New.jpg"},{"from":"123 p0 B.jpg","to":"123 p0 New-1.jpg"}]
E1_DEST {"names":["123 p0 New-1.jpg","123 p0 New.jpg"],"contents":{"123 p0 New-1.jpg":"CONTENT-B","123 p0 New.jpg":"CONTENT-A"},"distinctTargets":true}
E2_PLAN_SELF_RENAME [{"from":"123 p0 Old.jpg","to":"123 p0 New.jpg"}]
E2_RESULT {"ok":true,"moved":1,"error":null,"names":["123 p0 New.jpg"],"contents":{"123 p0 New.jpg":"SELF-OLD"}}
E2B_PLAN_SELF_RENAME_CONFLICT [{"from":"123 p0 New.jpg","to":"123 p0 New.jpg"},{"from":"123 p0 Old.jpg","to":"123 p0 New-1.jpg"}]
E2B_RESULT {"ok":true,"moved":1,"error":null,"names":["123 p0 New-1.jpg","123 p0 New.jpg"],"contents":{"123 p0 New-1.jpg":"SELF-OLD","123 p0 New.jpg":"SELF-NEW"}}
P2B_RESULT {"ok":true,"moved":1,"names":["123 p0 New-1.jpg","123 p0 New.jpg"],"contents":{"123 p0 New-1.jpg":"SOURCE-COPY","123 p0 New.jpg":"TARGET-ORIGINAL"}}
P3B_RESULT {"ok":true,"moved":2,"names":["123 p0 New.jpg","123 p0 New.jpg.rot","456 p0 New.jpg","456 p0 New.jpg.rot"],"anyDashRot":false,"contents":{"123 p0 New.jpg":"MAIN","123 p0 New.jpg.rot":"ROT","456 p0 New.jpg":"OTHER","456 p0 New.jpg.rot":"OTHER-ROT"}}
E3_MOVES [{"from":"D:\\tmp\\m02r3-e3-GkjtYD\\A\\123 p0 New.jpg","to":"D:\\tmp\\m02r3-e3-GkjtYD\\New\\123 p0 New.jpg"},{"from":"D:\\tmp\\m02r3-e3-GkjtYD\\A\\123 p0 New.jpg.rot","to":"D:\\tmp\\m02r3-e3-GkjtYD\\New\\123 p0 New.jpg.rot"}]
E3_RESULT {"ok":true,"moved":2,"names":["123 p0 New.jpg","123 p0 New.jpg.rot"],"contents":{"123 p0 New.jpg":"SOURCE-MAIN","123 p0 New.jpg.rot":"SOURCE-ROT"},"orphanSurvived":false}
```

**逐场景判定**

| 场景 | 判定 | 依据（上表原样） |
|---|---|---|
| **P1** `doRename`，`taken=∅`、无目标目录、同目录含旧名 `123 p0 A.jpg` 与标准名 `123 p0 New.jpg` | **通过** | 正序/反序两跑的目标集合均为 `{123 p0 New.jpg, 123 p0 New-1.jpg}`；`OLD-CONTENT` 在 `New-1`、`CORRECT-CONTENT` 在 `New`，内容各自保留；`leftoverOld=[]`；「内容→名」映射两跑一致，**不依赖 `readdirSync` 顺序**。第一遍登记 no-op 名、第二遍才处理改名项，P1 的覆盖写路径消失。 |
| **P2** merge 跨来源，目标 `New` 预置 `123 p0 New.jpg`（TARGET-ORIGINAL）且 `taken` 预置，来源 A 同名（SOURCE-COPY） | **通过** | `ok:true`、`moved:1`；`New/123 p0 New.jpg` 内容仍为 `TARGET-ORIGINAL`，`New/123 p0 New-1.jpg` 为 `SOURCE-COPY`；两文件俱在、无覆盖。倒置来源序 `['New','A']` 结果相同（`P2B_RESULT`）。 |
| **P3** 目标目录自身含主图 `123 p0 New.jpg` + `.rot` | **通过** | `P3_MOVES []`、`moved:0`；目录名仍为 `123 p0 New.jpg` 与 `123 p0 New.jpg.rot`，`anyDashRot:false`，无 `-N.rot` 孤儿；边车名严格等于 `rotationSidecarOf(主图名)`。 |
| **P4** 幂等断言改用 `sourceFolders:['New','New']` | **通过** | 该入参满足 `mergeArtistFolders` 唯一前置 `sourceFolders.length>=2`（`renamer.js:169`；实盘无「非目标来源目录不得为零」的额外前置）；第二次 `ok:true`、`moved:0`、`S2===S1`、无 `-1-1`。同输入 `['A','New']` 第二次确为 `ok:false`/ENOENT（`P4_SECOND_SAME_INPUT`），证明新构造不是空转。更简单的等价构造：`['New','X']`（X 为空目录）虽也能零移动，但会 `rmdir` X 且不重复覆盖目标自身 no-op 路径，故 `['New','New']` 已是最小且更贴合「重跑目标目录」的等价构造。 |
| **额外反例 (a)** 同一目录两个文件都改名到同一目标名（`123 p0 A.jpg`/`123 p0 B.jpg` → `123 p0 New.jpg`） | **通过** | `E1_PLAN` 产出 `New.jpg` 与 `New-1.jpg` 两个互异目标，`distinctTargets:true`；`CONTENT-A`/`CONTENT-B` 均保留。哪一个拿到基础名取决于枚举序，但两份内容不丢，符合「保留不同图片」；原件未要求冲突后缀的分配顺序确定。 |
| **额外反例 (b)** 目标目录自身存在需改名的旧名文件（`isSelf===true` 且 `to!==from`） | **通过** | `E2`：`Old.jpg → New.jpg` 被真实执行（`moved:1`，`ok:true`），未被 `isSelf && p.from===p.to` 误跳过；`E2B`：目标已有 `New.jpg` 时 `Old.jpg → New-1.jpg`，两份内容分别保留（`SELF-NEW`/`SELF-OLD`），未误去重、未覆盖。 |
| **额外反例 (c)** 目标目录存在孤立 `.rot`（无主图），来源含同名主图＋边车 | **边界（非阻断）** | `E3_RESULT`：`orphanSurvived:false`，目标的孤立 `.rot` 被来源边车覆盖（`SOURCE-ROT`）。该输入要求目标目录先存在一个无主图的 `.rot`（异常态，规则未定义）；覆盖后主图与边车重新配对，符合 GM-007「同步配套旋转记录」的方向，但属规则未覆盖的边界，登记为 N-01，建议编码批在注释/用例中显式声明。 |

**重点质疑点逐条回答**

1. **`if (isSelf || !taken.has(to))` 在 `isSelf` 分支无条件 `taken.add` 是否会把「本目录需要让位给改名项的名字」错误占位**：不会。`isSelf` 分支只在 `to === e.name` 时进入，即该文件本身就是该名字的持有者（同目录文件名互异），占位是正确语义；同目录的改名项在第二遍看到 `taken.has` 后按 `dedupeName` 让位（`E2B`：`Old.jpg` 让位成 `New-1.jpg`），改名项不会覆盖持有者，持有者也不会被误改名。
2. **`noop` 集与 `taken` 是否构成「同一事实两处表示」（第 5 项）**：不构成。`taken` 是「名字是否被占用」（跨来源目录共享、含目标目录预置），`noop` 是「本项是否保持原名」的逐项判定；P2 正是「`to===from` 但不是 no-op」的真实输入，二者不可互相推导。可优化点：`noop` 可折进 `items` 的布尔字段，减少一个局部结构（N-04，非阻断）。
3. **`if (taken.has(finalTo))` 对 `dedupeName` 内部已判定的重复是否属多余判定（第 4 项）**：是多余判定。`dedupeName` 首行即 `if (!taken.has(name)) return name;`（`naming.js:71—72`），故 `if (taken.has(finalTo)) finalTo = dedupeName(finalTo, taken)` 等价于 `finalTo = dedupeName(finalTo, taken)`。该写法继承自基线 `renamer.js:45`，无行为差异；同段边车分支已直接调用 `dedupeName` 而未加 `if`，两处风格不一致。登记为 N-03（非阻断），建议编码时统一为直接调用。
4. **P4 是否真的走到「零移动 + `ok===true`」**：是（`P4_SECOND_NEW_NEW`）；且 `['New','New']` 在目标目录无待改名项时不会重复规划（本夹具 S1 的两项均为 no-op）；若目标目录存在待改名项，重复入参会把同一改名规划两次并令第二次 `renameSync` ENOENT，这是该测试构造的适用边界，登记为 N-06（非阻断）。

**FR-01 结论：收口。** P1/P2/P3/P4 四个原阻断场景全部由实跑证据闭合；两个强制反例与一个附加边界均已核。

---

### 3.2 FR-02（B-05 残留）——**收口**

**实盘事实核对**

- `moves.push({ item, srcAbs, dstAbs })` **确实存在**：`src/server/library/repair.js:77`；r2 §1 B-05 伪码 L362 同形。`m.item.sourceRelPath` 可用（第一循环已用 `item.sourceRelPath` 取 `srcAbs`，见 `repair.js:73`）。
- `backups` 项 **r2 确实加了 `srcRelPath`**：r2 L355 `backups.push({ backupAbs, srcAbs, srcRelPath: item.sourceRelPath });`。实盘 `repair.js:70` 当前是 `backups.push({ backupAbs, srcAbs });`，该项属 r2 已规划的改动，r3 未再改其形状。
- r2 L378 / L379 原文与 r3 描述一致：L378 `restored.push(m.item.targetRelPath)`、L379 `failed.push({ relPath: m.item.targetRelPath, ... })`；r3 只把这两处改为 `sourceRelPath`，备份分支 L383/L384 的 `b.srcRelPath` 原样。
- r2 L397 的 `recovered` 定义文字未被 r3 改写；r3 的代码修正后与定义（「`srcAbs` 确实存在的源相对路径」）一致。

**独立探针（`D:\tmp\m02-r3-repair-probe.mjs`，一次性脚本，未落盘仓库；按 r3 catch 段 + r2 执行器主体逐字复刻）**

```text
S1_RESULT {"applied":0,"reason":"INJECTED_FORWARD_FAIL","operations":[],"recovered":{"restored":["A/1.jpg"],"failed":[],"backups":2}}
S1_EXISTS {"src1":true,"tgt1":false,"src2":true,"tgt2":false,"src1Content":"IMG-ONE","src2Content":"IMG-TWO"}
S1_RESTORED_EQ true
S2_RESULT {"applied":0,"reason":"INJECTED_FORWARD_FAIL","operations":[],"recovered":{"restored":["A/1.jpg"],"failed":[{"relPath":"A/1.jpg","code":"ENOENT"}],"backups":2}}
S2_FAILED_RELPATH_IS_SOURCE true
S2_EXISTS {"src1":true,"tgt1":true}
S2B_RESULT {"applied":0,"reason":"UNIQUE constraint failed","operations":[],"recovered":{"restored":["A/2.jpg","A/1.jpg"],"failed":[{"relPath":"A/1.jpg","code":"ENOENT"}],"backups":2}}
S2B_CHECK {"failedIsSource":true,"failedCode":"ENOENT","src2Restored":true,"tgt2Gone":true}
S3A_RESULT {"applied":0,"reason":"duplicate_target","operations":[],"recovered":{"restored":[],"failed":[],"backups":0}}
S3B_OK {"result":{"applied":1,"reason":"applied","operations":["B/1.jpg"]},"hasRecovered":false,"rel":"B/1.jpg"}
S3B_NOT_APPROVED {"result":{"applied":0,"reason":"not_approved","operations":[]},"hasRecovered":false}
```

**逐场景判定**

| 场景 | 判定 | 依据（上表原样） |
|---|---|---|
| **①** 第一循环成功、第二循环失败（移动分支 `restored`） | **通过** | `restored` 恰为 `["A/1.jpg"]`（`S1_RESTORED_EQ true`），`failed:[]`，`backups:2`，`applied:0`；`src1:true`、`tgt1:false`，两源内容 `IMG-ONE`/`IMG-TWO` 逐字节保留。注入点 `to === root/B/2.jpg` 只在 item2 正向移动命中，逆移 item1 的 `to` 为 `root/A/1.jpg`，不会误触，断言不空转。 |
| **②** 二次逆移 `ENOENT`（`failed` 口径） | **通过** | `failed` 为 `[{"relPath":"A/1.jpg","code":"ENOENT"}]`；`S2_FAILED_RELPATH_IS_SOURCE true`（等于 `sourceRelPath`、不等于 `targetRelPath`）。catch 不中断，item2 源仍在。 |
| **②b** 事务 UNIQUE 失败 + 二次逆移 `ENOENT`（r3 断言写法） | **通过** | `reason:"UNIQUE constraint failed"`；`failed` 仍为 `A/1.jpg`/`ENOENT`；item2 已逆移回（`src2Restored:true`、`tgt2Gone:true`）；item1 由备份循环恢复（`restored` 含 `A/1.jpg`）。注入点可达，口径为 `sourceRelPath`。 |
| **③** 预扫命中 / 成功路径（`duplicate_target`） | **通过** | `duplicate_target` 的 `recovered` 为 `{restored:[], failed:[], backups:0}`；成功路径 `{applied:1, reason:'applied', operations:['B/1.jpg']}` 且 `hasRecovered:false`；`not_approved` 为 `{applied:0, reason:'not_approved', operations:[]}` 且 `hasRecovered:false`。未为对齐而新加 `recovered` 字段。 |

**FR-02 结论：收口。** `restored`/`failed` 两分支同为 `sourceRelPath` 一种口径，定义、代码、断言一致；场景 ① 的断言可真实产生 `[item1.sourceRelPath]`，注入点不落空；成功/`not_approved` 无 `recovered`。

---

### 3.3 FR-03（B-07 残留）——**收口**

**三处替换串逐字比对**

| # | r3 替换串（r3 行号） | 原文 | 判定 |
|---|---|---|---|
| 1 | r3 L244—247：第 4 步整步，仅括号改为「静态组合根接线断言 + 受控 tick / 真实路由行为断言」 | r1 L513：`…回归断言落 tests/integration/library/scanner.test.js（含 VM 实跑未改写 main.js 的启动/持续断言）。` | **逐字对应**：步名、依赖「依赖 3 的装配注入」、`syncFolders()`/`scanFiles()`/`scan()` 复用、文件落点均保留，只有括号内容被替换。 |
| 2 | r3 L250—254：把 r2 L60 一行替换为两行（`§4 第 1—3、5—7 步、第 9 步` 原样保留；`§4 第 4 步括号（r1 L513）` 替换（仅括号）） | r2 L60：`| §4 第 1—7 步、第 9 步 | **原样保留** | 施工顺序、依赖、候选重出与回审口径不变 |` | **对应**：收窄为第 1—3、5—7 步，第 4 步单列替换；L61 第 8 步行未被改动。 |
| 3 | r3 L257—260：§4 结尾末句改为「§4 第 1—3、5—7 步与第 9 步原样保留；第 4 步按 R2-04 替换括号…；第 8 步按上文替换。」 | r2 L555 末句：`§4 第 1—7 步与第 9 步原样保留。` | **对应**：只替换末句，L555 前半「§4 第 8 步替换后的整步表述」与反转表 L514—553、装配参数段 L508—512 未动。 |

**全文并存检查（Grep 实测）**

- r2 中「第 1—7 步」只出现在 L60、L555 两处；两处均被 r3 替换 → 合并稿不再有「第 1—7 步原样保留」。
- r2 中「VM 实跑」出现在 L28（`vm.SourceTextModule` 事实）、L307（「不经 VM 实跑」）、L323（「替换 r1 的『VM 实跑未改写 main.js』」）、L496（R2-04 替代方案）、L590（「替换 r1 的『VM 实跑』」）、L615（「撤销『VM 实跑 + 仅追加断言』」）；替换 L555 后，这些均为否定/历史引用，**没有一处是要求执行 VM 的指令**。第 4 步括号内已无「VM 实跑」「`--experimental-vm-modules`」「`vm.SourceTextModule`」。
- §4 第 8 步（r2 L61）逐字未动；§4 结尾前半、反转表、装配参数段逐字未动。
- **B-07 定论未被改动**：r2 §1 B-07（L442—452）、§6（L575—598）、§5 第 8 条（L568）、§3 R2-04（L496）均未被 r3 改写；r3 只是把第 4 步的验证载体与 R2-04 收敛，不是「以改记录文字补救实现」——实现载体仍是既有 `scanner.test.js` 的静态组合根接线断言 + 受控 tick / 真实路由行为断言，未新建 VM harness。

**FR-03 结论：收口。** 三处替换串与原文逐字对应，合并稿不再出现「VM 实跑」与「第 1—7 步原样保留」并存的相反指令。r3 L278 的文本断言「§0.3 … 含 `第 4 步按 R2-04 替换括号`」与其 §0.3 替换文字不完全对字（§0.3 写的是「第 4 步单独替换」＋「按 R2-04 把…改为…」），属记录层不精确，登记 N-02，不影响收口。

---

## 4. 新增问题清单（均为非阻断，附证据）

| # | 问题 | 事实 / 证据 | 严重度 | 处置建议 |
|---|---|---|---|---|
| **N-01** | 目标目录存在孤立 `.rot`（无主图）时，来源同名主图的边车会覆盖该孤立 `.rot` | `E3_RESULT`：`orphanSurvived:false`，`New/123 p0 New.jpg.rot` 内容由 `TARGET-ORPHAN-ROT` 变为 `SOURCE-ROT`；`E3_MOVES` 第二条即该覆盖。基线 `filePlan` 会 `dedupeName` 成 `-1.rot`、不覆盖；r3 的 no-op 边车分支跳过 `dedupeName` 后出现该路径。 | 低（规则未定义孤立边车；覆盖后主图与边车重新配对，符合 GM-007 方向） | 编码批在 `filePlan` 边车 no-op 分支加注释说明「孤立边车按失效处理」，或在用例中登记该边界；不必为此新增分支（避免第 4 项「为不存在的情况加判定」）。 |
| **N-02** | r3 L278 文本断言与 §0.3 替换文字不完全对字 | 断言要求 §0.3 含 `第 4 步按 R2-04 替换括号`；§0.3 实际写「第 4 步单独替换」＋「按 R2-04 把…改为…」，不含该整串。 | 低（记录层；实质「不含第 1—7 步原样保留、含第 1—3、5—7 步」成立） | 编码/回审时把断言改为匹配 §0.3 实际用词，或把 §0.3 改写为含该整串。 |
| **N-03** | `if (taken.has(finalTo)) finalTo = dedupeName(finalTo, taken)` 为多余判定 | `naming.js:71—72` `dedupeName` 首行已判 `!taken.has(name)` 并原样返回；同段边车分支 L124 已直接调用 `dedupeName` 而未加 `if`。 | 低（第 4 项风格瑕疵；继承自基线 `renamer.js:45`，无行为差异） | 编码时统一为 `finalTo = dedupeName(finalTo, taken)`，与边车分支一致。 |
| **N-04** | `noop` Set 可折进 `items` 的布尔字段 | `filePlan` 第一遍 `items.push({from,to,sidecar})` 后又维护 `noop` Set；第二遍以 `noop.has(it.from)` 查询。 | 极低（第 5 项可读性；不是同一业务事实的第二套判定） | 可选：`items.push({from,to,sidecar,noop:false})`，第二遍读 `it.noop`；不改行为。 |
| **N-05** | r3 §0.3 对 B-05 的「L398—413 逐字不动」与 §1 修订二「更新 L412 口径断言」冲突 | §0.3 L53 写 `L332—377、L380—397、L398—413 逐字不动`；§1 修订二写「更新 `failed` 口径断言（替换 r2 L412 的口径部分）」。L412 在 L398—413 内。 | 低（记录层；FR-02 实质改动在 §1 已写明，编码席按 §1 执行） | 把 §0.3 的区间改为「L398—409、L410、L411、L413 逐字不动；L412 更新」，消除自相矛盾。 |
| **N-06** | `sourceFolders:['New','New']` 在目标目录存在待改名项时会把同一改名规划两次 | 我的 E2 初版用 `['New','New']` 且目标目录含 `Old.jpg`：两次 `filePlan(New, isSelf=true)` 都规划 `Old→New`，第二次 `renameSync` ENOENT，`ok:false`（但首次改名已发生）。改用 `['X','New']`（X 为空目录）后 `ok:true`、`moved:1`（`E2_RESULT`）。 | 低（仅测试构造边界；P4 夹具的 S1 两项均为 no-op，不触发） | P4 断言只在「目标目录无待改名项」时使用 `['New','New']`；若复用到其他状态，改用「空目录 + 目标目录」的等价构造。 |
| **N-07** | FR-02 场景 ② 中同一 `sourceRelPath` 可同时出现在 `restored` 与 `failed` | `S2B_RESULT`：`restored:["A/2.jpg","A/1.jpg"]`、`failed:[{"relPath":"A/1.jpg","code":"ENOENT"}]`——逆移失败后备份循环又把 `A/1.jpg` 恢复成功，两个数组各自如实记录不同动作。 | 极低（语义可解释；r3 的场景 ② 断言只读 `failed`，不与 `restored` 冲突） | 在断言注释中写明「`failed` 记录逆移动作失败，`restored` 记录随后的备份恢复成功」，避免调用方误读为「该源既失败又恢复」的矛盾。 |

上述 7 项均不改变 FR-01/02/03 的收口结论，也不推翻五项判据；其中 N-01、N-03、N-05 建议在编码批落笔时顺手处理，N-02/N-04/N-06/N-07 为记录/注释层。

---

## 5. `[选择]` 核查

| # | 事项 | 是否真属原件未写 | 是否把工程选择写成验收标准 | 是否与 A/B/C、§10 十二项、D1—D3 冲突 | 判定 |
|---|---|---|---|---|---|
| **R3-01** | 名占用两遍扫描（第一遍登记 no-op、第二遍处理改名项与撞名 no-op） | 是。02 原件（GM-006/007/008、G-CAND-518）只要求「保留不同图片、不覆盖、旋转记录同步、安全纠错」，未规定 `filePlan` 的判定顺序。 | 否。取法写在 §2 的「取法」列；§1 的回归断言是行为断言（两文件俱在、SHA256 集合不变、无 `-1-1`），没有断言「必须两遍扫描」。 | 否。A/B/C 在身份域（binding.js/names.js），§10 C1—C12 与 D1—D3 是运行形态/前端/存储/端口/检索等，与命名判定无交集。 | **成立** |
| **R3-02** | 边车跟随（主图 no-op 时边车也 `from===to`、不对自身名 `dedupeName`） | 是。GM-007 只要求「同步配套旋转记录」，未规定 no-op 时边车的去重实现。 | 否。断言是「主图与边车均 `from===to`、目录无 `-N.rot` 孤儿、边车名 == `rotationSidecarOf(主图名)`」，是行为结果，不是实现步骤。 | 否。同上。 | **成立** |
| **R3-03** | `restored`/`failed` 统一 `sourceRelPath`、新增断言钉死口径 | 是。G-CAND-518 只要求「重复目标/已存在文件保护、必要失败恢复、如实返回」，未规定字段名与路径口径。 | 否。断言是「`restored` 内容为源相对路径、`failed.relPath` 为源相对路径且不等于目标相对路径」，是返回契约的可验证化，不是把选择写成验收阈值。 | 否。R2-03 的 `recovered` 形状（`{restored, failed, backups}`）未被改；A/B/C 与 §10/D1—D3 不涉及。 | **成立** |

- **未标 `[选择]` 的新工程决定核查**：r3 的 `isSelf` 形参、`noop` 局部集、`['New','New']` 测试构造均可归入 R3-01（名占用判定）或其测试构造，不是产品规则的新决定；FR-03 是 R2-04 既有口径的文字收窄，r3 明示「不新增 `[选择]`」，核查成立。
- **既有 `[选择]`**：A/B/C 与 `construction-plan.md` §10 十二项（C1—C12）、§10.1 D1—D3、R2-01—R2-06 均未被 r3 改选；r3 只引用、不重述取法。未发现改选迹象。
- **未核验**：`fill.json` notes[3] 的 12 项原文未逐字回读（本轮审核对象是整改方案，且 `fill.json` 哈希与派单一致、r3 未改判定）；「A/B/C 未改选」依据 r3/r2 的声明、`construction-plan.md` §10 实读与 `binding.js`/`names.js` 未在候选变化清单内。此项不作为本轮结论的独立依据。

---

## 6. 最小 delta 边界核对

r2 在档字节未变（哈希 MATCH），r3 是独立 delta 文件。逐段核对 r3 是否只是引用、没有语义重述：

| r2 段 | r2 行号 | r3 处置 | 核对结果 |
|---|---|---|---|
| §1 **B-02**（`-N` 消歧全文、四样例表、互逆链、回归断言） | L141—223 | §0.3/§3 只写「原样保留，逐字不动」＋主题指针 | **未改写、未重述**。r3 未复制 `resolveArtistToken` 三段规则、未复制四样例表；§1 修订一仅在注释里引用「r2 §1 B-02 L84 语义原样保留」，是指针。 |
| §1 **B-03**（跨画师同名目录、归属校验、失败路径、有界重试、三类输入） | L224—260 | 同上 | **未改写、未重述**。r3 未复制 `findFolderByRelPath` 分支或重试语义。 |
| §1 **B-04**（`syncFolders` 抽取、`scheduleRecurring` 无默认、`main.js` 唯一 timer、受控 tick、§11 行、静态接线断言） | L262—324 | 同上；FR-03 只引用 L323 的静态接线断言 | **未改写、未重述**。r3 未复制 B-04 的装配代码；§1 修订三对 L323 是引用。 |
| §1 **B-06**（`pending(artistId)`、删无参兼容、3 处调用点） | L415—440 | 同上 | **未改写、未重述**。r3 只在 §3 主题指针里列「删无参兼容形态、3 处调用点改带参」，未给代码或新规则。 |
| §2 接缝表 S1—S6 与三条纪律 | L456—472 | §3 只写「逐字保留」 | **未改写、未重述**。 |
| §3 A/B/C 与 R2-01—R2-06 | L476—499 | §3 只写「不改选、逐字保留」 | **未改写、未重述**；r3 新增 R3-01—R3-03 是独立 3 项，不改 R2 取法。 |
| §5 不改清单九条 + r2 追加声明 | L559—571 | §3 只写「逐字保留」 | **未改写、未重述**。 |

- **B-05 是唯一局部修订段**（FR-02），r3 §0.3 已声明「局部修订」，与 §1 修订二一致；B-01 是 FR-01 的替换段，r3 §0.3 已声明「替换」。这两段不属于「不改清单」。
- **边界结论**：r3 未把 B-02/B-03/B-04/B-06、§2、§3、§5 的规则内容重述成第二套表述；§3 的 13 行是索引，不是规则正文。第 5 项（同一事实不得在多处重复表示）未被违反。
- **注意**：§0.3 对 B-05 的「L398—413 逐字不动」与 §1 更新 L412 的冲突见 N-05；这是 r3 自身的记录层不精确，不是对 r2 已收口段的改写。

---

## 7. 非阻断登记（含继承项）

| # | 事项 | 来源 | 处置 |
|---|---|---|---|
| N-01 | 目标目录孤立 `.rot` 被来源边车覆盖 | 本轮新增（E3） | 见 §4；编码批注释/用例登记，非阻断 |
| N-02 | §0.3 文本断言与替换文字不完全对字 | 本轮新增 | 见 §4；记录层，回审时对齐 |
| N-03 | `if (taken.has(finalTo))` 多余判定 | 本轮新增（继承基线 `renamer.js:45`） | 见 §4；编码时统一为直接 `dedupeName` |
| N-04 | `noop` Set 可折进 `items` | 本轮新增 | 见 §4；可读性优化，非阻断 |
| N-05 | §0.3 B-05 区间「L398—413 逐字不动」与更新 L412 冲突 | 本轮新增 | 见 §4；记录层，回审时改区间 |
| N-06 | `['New','New']` 在目标目录有待改名项时会重复规划 | 本轮新增（E2 初版实测） | 见 §4；P4 夹具不触发，复用时改构造 |
| N-07 | 场景 ② 同一 `sourceRelPath` 可同时在 `restored` 与 `failed` | 本轮新增（S2B） | 见 §4；注释说明两动作，非阻断 |
| N-08 | `if (!fsOps.existsSync(m.dstAbs)) continue;` 对执行器自身已保证状态的再判定 | r2 一审 N-08（继承） | r3 未改；仍为非阻断，建议编码时注释说明防「回滚期间外部删除」 |
| N-11 | r2 是 delta，编码候选必须是 r1+r2 合并稿；r1 L160 的 `pending()` 无参兼容句必须随合并删除 | r2 一审 N-11（继承） | 主控派编码单时明确「合并稿以 r2 §0.3 为准」，r3 未复活该句 |
| N-12 | 静态接线断言可被注释满足（`setInterval`/`unref`/`clearInterval` 只断言出现） | r2 一审 N-12（继承） | r3 未改该断言；建议编码时剥离注释后断言、对 `server.on('close'` 清理体做位置比较 |
| N-13 | `fill.json` notes[3] 原文未逐字回读 | r2 一审 N-13（继承） | 本报告同样未逐字回读，不作为结论依据 |

**r3 §0.2 的产出路径异常（56153 B / `82F2674B…`）**：按派单背景属前一位执行席位的同名草稿、被本席按派单全文覆盖，属执行流程记录；本报告不据此改判据、不改绑定结论。

---

## 8. 五项逐条表态

判据 = 项目最高要求（五项原文照抄）：
1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

| # | 表态 | 依据 |
|---:|---|---|
| 1 | **成立** | FR-01 的 P1/P2/P3/P4 四场景与两个强制反例经实跑闭合；FR-02 的 `restored`/`failed` 三场景经实跑闭合；FR-03 的三处替换串与全文并存检查闭合。方案层「可验证」成立，实际以编码席实跑 + 两审为准；未新增 seq、未丢 196 条覆盖。 |
| 2 | **成立** | 改动只落既有 4 个文件（`renamer.js`、`repair.js` 各一函数/两行；两个测试文件各追加断言）；`library → identity` 单向不变，`identity/` 无 library import（实读仅注释提及）；无 `fs.watch`；`filePlan` 可用注入 `fsOps` + 传入 `taken` 脱离 UI 纯测，`applyRepairPlan` 可用临时图库 + 注入 `fsOps` 测。 |
| 3 | **成立** | 名占用/是否 no-op/冲突去重/边车跟随只在 `filePlan` 一处权威；`mergeArtistFolders` 只传 `isSelf`、不另写去重；`repair.js` 只改 catch 两行口径，不重定义 `recovered`、不新增恢复执行器；FR-03 只收敛验证载体、不新建 VM harness/探针/旁路/兼容层；无覆写、无后置迁移。 |
| 4 | **成立** | 新增/修订分支均对应真实输入（P1 空 `taken`、P2 跨来源撞名、P3 目标目录 `.rot`、`routes.js:68` 手写 plan）；`isSelf`、`noop.has`、`taken.has` 均可达；成功/`not_approved` 不放假 `recovered`。非阻断说明：N-03 的 `if (taken.has(finalTo))` 是对 `dedupeName` 已保证行为的重复判定（继承基线、无行为差异），建议编码时删除；N-08 的 `!existsSync` 再判定仍为继承项。两项均不构成不可达分支或新增公开面，不改变本项成立。 |
| 5 | **成立** | 「名字是否被占用」只在 `taken`、「是否 no-op」只在 `noop`（或 `items` 布尔）一处表示，二者是不同事实；「边车是否移动」只由 `noop.has(it.from)` 决定，不再重复主图 `from===to`；`restored`/`failed.relPath` 统一 `sourceRelPath`；验证载体六处收敛为同一句；改判定只动 `filePlan`、改口径只动 catch 两行、改载体只动第 4 步括号；15 个文件均为既有、0 新增/0 删除。 |

五项在方案层同时成立；N-01—N-07 为非阻断记录/边界项，不推翻上述结论。**本席不自评最终交付 PASS**：一审 PASS 只是放行资格，整改产物须按 r2 §4 第 9 步重走完整一审 + 二审，只有二审明确 PASS 且证据完整才算收口。

---

## 9. 本轮审核范围声明

**已核（实读 / 实跑）**

- 待审 r3 全文 354 行（47453 B）；r2 全文 620 行（84066 B）；r2 一审报告全文；r1 §4（L508—525）、§5（L529—539）、§3（L496—504）；`construction-plan.md` §10（L650—667）、§10.1（L669—677）、§11（L679—700）。
- 源码：`src/server/library/{renamer,naming,repair}.js` 全文；Grep `filePlan\(` 全 `src/`；Grep `library|fs.watch|watch\(` 全 `src/server/identity/`。
- 02 原件：`GM_F02.json` 的 GM-006/007/008/063/079/080/252/289/291/292/293；`G_CURRENT_EFFECTIVE_CLEAN.json[496]` 的 G-CAND-518（实读原文）。
- 自跑：9 份哈希 + 字节；`m02-tree.txt` 60/60 逐项实盘比对；3 个校验器末行；全量 `node --test`（132/132，fail 0）；两组独立探针（`D:\tmp\m02-r3-probe.mjs`、`D:\tmp\m02-r3-repair-probe.mjs`），P1—P4、E1/E2/E2B/E3、S1/S2/S2B/S3A/S3B 全部原样抄录。

**未核验（明确声明，不作为结论依据）**

1. `fill.json` notes[3] 的 12 项原文未逐字回读（终端编码与体量限制）；「A/B/C 未改选」依据 r3/r2 声明、`construction-plan.md` §10 实读与候选变化清单。
2. `rule-table.md` 的 196 条 loc/plan 未逐行回读；本轮审核对象是整改方案，不是 B03 全量对照表。
3. `artifacts/B03/snapshots/m01-closed/` 未比对；「M0/M1 零重写」按 r3 §3 声明与候选树未变推定。
4. 未运行整改后的候选（本轮候选零改动，无可运行对象）；FR-01/FR-02 的证据来自 r3 伪码的逐字复刻 + 真实文件系统，不是对整改产物的实测。
5. 二审报告 §5.2 脚本 A、§5.6 脚本 N 未逐行回读（与本轮 3 项无直接对应）。
6. 未核对 `construction-plan.md` 其他章节是否还有与「扫描时机」「验证载体」冲突的表述（只核 §10/§10.1/§11）。

**结论限定语**：本报告为**一审层 PASS**（`FIRST_REVIEW_PASS`）。一审 PASS 只是放行资格，不是最终交付结论；主控可据此提交二审（`gpt-6.1-sol / ultra` 只读），最终交付以二审明确 PASS 且证据完整为准。FR-01/FR-02/FR-03 的整改已由本轮证据闭合；非阻断项 N-01—N-07 建议随编码批或下一轮记录处理，不构成本轮阻断。
