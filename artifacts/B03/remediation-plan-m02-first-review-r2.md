# B03 / M2 整改方案 r2 独立一审 r2

**审核席**：WB国际2 DS 0.11 一审审核（非 GPT 独立只读会话；来源执行助手 ID 5；账号/模型 custom:workbuddy-intl2 / deepseek-v4.1-flash-sg）
**审核会话 ID**：`WB2-DS-FR-m02-r2`（独立只读会话；未恢复作者会话、未调用 Codex、未创建子代理、未进入 plan 模式）
**审核对象**：`artifacts/B03/remediation-plan-m02-r2.md`（对 r1 一审 7 项阻断的最小修订，84066 B / 620 行）
**审核日期**：2026-11-05
**产出**：仅本文件。未写 `src/`、`tests/`、方案原件、既有报告、候选；未覆盖 `remediation-plan-m02-first-review-r1.md`。

---

## 1. 绑定哈希（开工第一步，实测）

测量方式：PowerShell `Get-FileHash -Algorithm SHA256` + `(Get-Item).Length`。**本报告结论只绑定下表版本**。

| 文件 | 派单字节 | 实测字节 | 实测 SHA256 | 比对 |
|---|---:|---:|---|---|
| `artifacts/B03/remediation-plan-m02-r2.md`（待审） | 84066 | 84066 | `4BE84C525DF2695BC7EDF7131F8E69FB99F3B9FC9CFE1F9BE81B134A9F0CE7C5` | **MATCH** |
| `artifacts/B03/remediation-plan-m02-r1.md`（上一版 / delta 基线） | 68568 | 68568 | `BE57DA66BCA549155AFC8F84723DB38EE5E5278E066891A02F083C3B46EF3BBA` | **MATCH** |
| `artifacts/B03/remediation-plan-m02-first-review-r1.md`（上轮一审） | 38354 | 38354 | `4D593E37C01D0837F30D7FEF32DFF3281654982A3F9C2F8FD87432DA9B8B7C14` | **MATCH** |
| `artifacts/B03/code-second-review-m02-r1.md`（事实源） | 116476 | 116476 | `BCFE1058234EA681E1EA3E1F683DE59ED190CF6F822B29AB2FA77CA3255D0AF1` | **MATCH** |
| `artifacts/B03/construction-plan.md`（施工方案） | 59964 | 59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | **MATCH** |
| `artifacts/B03/candidates/m02-tree.txt`（候选，本轮零改动） | 6159 | 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | **MATCH** |

6/6 全等 → 未触发 STOP / BLOCKED。

**候选一致性（P5）**：`m02-tree.txt` 60 行，其中 56 条 `src/**`、`tests/**` 记录逐条实算 SHA256 与在册值比对，**0 处不符、0 处缺失**；方案点名的 8 个产品文件与 7 个测试文件全部在册（`src/server/library/{naming,renamer,scanner,presence,repair,routes}.js`、`src/server/main.js`、`src/server/identity/routes.js`、`tests/unit/library/naming.test.js`、`tests/integration/library/{renamer,scanner,presence,routes,removal}.test.js`、`tests/integration/identity/routes.test.js`）。`node --version` = `v24.21.0`。

**自跑基线（写报告前，原样抄录）**

```text
node tools/verify-batch-plan.mjs      -> PASS V1–V7
node tools/verify-schedule.mjs        -> PASS SCHEDULE（55 项 / 1120 条）
node tools/verify-batch-table.mjs B03 -> 统计：未实现 196 / PASS BATCH-TABLE B03
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
  tests 132 / pass 132 / fail 0 / cancelled 0 / skipped 0 / todo 0 / duration_ms 1782.2003
```

**独立探针（`%TEMP%` 一次性脚本，未落盘仓库；不复用产品代码，按 r2 伪码逐字复刻后实跑）**

```text
P1 doRename（r2 no-op 分支，实机 readdir 顺序）
  READDIR_ORDER ["123 p0 A.jpg","123 p0 New.jpg"]
  R2_PLAN  [{"from":"123 p0 A.jpg","to":"123 p0 New.jpg"},{"from":"123 p0 New.jpg","to":"123 p0 New.jpg"}]
  R2_DEST  ["123 p0 New.jpg"]  A_content= CORRECT-CONTENT      ← OLD-CONTENT 被覆盖丢失
  R2_LEFTOVER_OLD []
  现状对照 CUR_PLAN [{"from":"123 p0 A.jpg","to":"123 p0 New.jpg"},{"from":"123 p0 New.jpg","to":"123 p0 New-1.jpg"}]
            CUR_DEST ["123 p0 New-1.jpg","123 p0 New.jpg"]      ← 现状不丢图
  反序输入 R2_PLAN_REVERSED_INPUT [{"from":"123 p0 New.jpg","to":"123 p0 New.jpg"},{"from":"123 p0 A.jpg","to":"123 p0 New-1.jpg"}]
            R2_DEST_REVERSED ["123 p0 New-1.jpg","123 p0 New.jpg"]  ← 同一输入换枚举序即不丢图：正确性依赖 readdir 顺序

P2 merge 非目标来源目录 no-op 与目标目录同名
  MERGE_PLAN [{"from":"123 p0 New.jpg","to":"123 p0 New.jpg"}]
  MERGE_DEST ["123 p0 New.jpg"]  content= SOURCE-COPY          ← TARGET-ORIGINAL 被覆盖丢失

P3 目标目录自身 .rot 边车
  PLAN_New [{"from":"123 p0 New.jpg","to":"123 p0 New.jpg"},
            {"from":"123 p0 New.jpg.rot","to":"123 p0 New.jpg-1.rot"}]
  MOVES    [["123 p0 New.jpg.rot","123 p0 New.jpg-1.rot"],["456 p0 Old.jpg","456 p0 New.jpg"],["456 p0 Old.jpg.rot","456 p0 New.jpg.rot"]]
  DEST     ["123 p0 New.jpg","123 p0 New.jpg-1.rot","456 p0 New.jpg","456 p0 New.jpg.rot"]  ← 主图未改名、边车被改成 -1.rot

P4 r2 B-01 幂等断言（现状产品 mergeArtistFolders，sourceFolders 含已删除来源）
  FIRST {"ok":true,"moved":1,...} ["123 p0 New-1.jpg","123 p0 New.jpg"]
  SECOND_SAME_INPUT {"ok":false,"moved":0,"error":"ENOENT: ... scandir '...\\library\\A'"} ["123 p0 New-1.jpg","123 p0 New.jpg"]
  EQUAL true  A_EXISTS false    ← 断言通过，但第二次是报错空转，未验证幂等

P5 r2 B-02 消歧与互逆（逐字复刻 naming 伪码）
  INV1 dedupeName('123 p0 New.jpg', {'123 p0 New.jpg'}) = 123 p0 New-1.jpg
  INV2 parseImageName('123 p0 New-1.jpg', {'New'}) = artist New / collision -1
  INV3 replaceArtistName('123 p0 New-1.jpg', {oldNames:['New'],standardName:'Next'}) = 123 p0 Next-1.jpg
  INV4 parseImageName('123 p0 Next-1.jpg', {'Next'}) = artist Next / collision -1
  NOCTX parseImageName('123 p0 New-1.jpg') = artist New-1 / collision ''
  FOO   parseImageName('123 p0 foo-1.jpg', {'foo-1'}) = artist foo-1 / collision ''
  AMBIG resolve('foo-1', {'foo','foo-1'}) = foo-1（完整命中优先）
  F03COLL replace('123 p0 New-1.jpg', oldNames ['New','A','B'], std 'Next') = 123 p0 Next-1.jpg
  ILLEGAL replace('123 p0 A_B.jpg', oldNames ['A:B'], std 'Next') = 123 p0 Next.jpg
  TXT replace('456 A.txt', oldNames ['A'], std 'New') = null
```

P1/P2/P3 复刻的是 r2 §1 B-01 的 `filePlan` 分支（L80—101）与 `mergeArtistFolders` 的 `isSelf && from===to` 跳过（L112）；`taken` 按 `renamer.js:178—180` 预置目标目录文件名，不是模拟方案之外的实现。P4 直接调用现状 `mergeArtistFolders`，用于检验 r2 幂等断言的可执行性。

---

## 2. 结论

> ## **FIRST_REVIEW_FAIL**（方案一审不通过）
> 阻断项：**FR-01、FR-02、FR-03**（分别对应 B-01 未收口、B-05 残留、B-07 残留）

- 7 项阻断中 **B-02、B-03、B-04、B-06 已实质收口**：消歧三段规则、归属校验与有界重试、无默认定时器 + 受控 tick、`pending(artistId)` 三处调用点，均经实读源码与独立探针核真，改法成立。
- **B-01 未收口且引入新的数据丢失路径**：r2 的「`to === e.name` 先于 `taken`」把「目标目录自身」这一类修好了，但同一改动让 no-op 项不再做名占用检查，在 (a) 非目标来源目录 `from === to` 与目标目录同名、(b) `doRename` 内改名项先于 no-op 项被枚举 两种真实输入下，两项被移动到同一目标名，后者覆盖前者（P1、P2 实测丢内容）；同时目标目录自身的 `.rot` 边车被自我去重成 `-1.rot`（P3）。r2 自己的「文件 SHA256 集合不变」断言与 GM-006/565「不覆盖、不丢图」、GM-566(3)「旋转记录随主文件同步」直接冲突。
- **B-05 基本收口但失败返回契约自相矛盾**：`recovered.restored` 的定义是「源相对路径」，代码却 `push(m.item.targetRelPath)`（L378），回滚后该目标路径并不存在；`failed` 在移动分支与备份分支用了两套路径口径；无任何断言覆盖 `restored`。
- **B-07 反转表完整、可执行**，但 §4 第 4 步仍写「含 VM 实跑未改写 `main.js`」，与 R2-04、§6、§5 第 8 条（不新建 VM harness）矛盾；同一验证载体在同一方案里有两处相反表述，施工席按第 4 步落笔即会重建被 B-07 判死的探针。
- 五项判据未同时成立（第 1、5 项不成立，第 4 项带保留），故 FAIL。
- **本结论是一审层结论，不是最终交付结论**：PASS 也只是资格线；本轮 FAIL，主控不得据此提交二审。

---

## 3. B-01—B-07 逐项收口表

判据回 02 原件（`GM_F02.json` 的 GM-006/007/008/063/079/080/252/289/291/292/293、`G_CURRENT_EFFECTIVE_CLEAN.json[496]` 的 G-CAND-518），不采方案自述。原件原文与 r1 报告 §3 所列逐字一致，本轮不重复抄录。

| 阻断 | r2 修订后改法 | 推演 / 实测 | 判定 |
|---|---|---|---|
| **B-01** 目标目录自我去重 | `renamer.js:34—54` 先算 `to`；`to===e.name` → 只 `taken.add` 占位、入 plan、**不查 taken 不去重**；`mergeArtistFolders` 仅跳过 `isSelf && from===to`（r2 L79—117） | ①「目标目录自身 + 已正确命名」：`isSelf && from===to` 跳过，零移动，**成立**；②「目标目录自身 + 需改名」：`taken` 已预置目标目录全部文件名，`to` 命中即 `dedupeName`，**成立**；③「非目标来源目录 `from===to`」：no-op 分支不查 taken，目标目录已有同名文件时直接覆盖（P2：`TARGET-ORIGINAL` 丢失），**不成立**；④`doRename` 的 `taken` 从空集开始（r1 L82），改名项先于 no-op 被枚举时两项同名（P1：`OLD-CONTENT` 丢失；反序则不丢），**不成立且依赖 readdir 顺序**；⑤目标目录自身 `.rot`：主图 no-op、边车 `dedupeName` 命中自身 → 改成 `-1.rot`（P3），**不成立**。同目录两个不同文件解析出同一 no-op 名**不可能**（`to===e.name` 逐项等于自身文件名，同目录文件名互异），但跨来源目录与 no-op↔改名项的同名**可能**，`Set.add` 的幂等只掩盖冲突、不消除冲突 | **未收口（FR-01）** |
| **B-02** `-N` 误拆 | `naming.js` 一处 `COLLISION = /-(\d+)$/` + `resolveArtistToken(token, knownNames)` 三段：①完整命中→整 token 是画师名；②否则 `base` 命中→`{artist:base, collision:'-N'}`；③否则整 token（r2 L147—206）；`scanner.js:22` 传 `new Set([folder.rel_path])` | 四类样例逐条复算（P5）：`New-1`+`{'New'}`→`New/-1`；`foo-1`+`{'foo-1'}`→完整命中 `foo-1`；`foo-1`+`{'foo','foo-1'}`→**完整命中优先得 `foo-1`**（与方案自述一致）；`foo-1-1`+`{'foo-1'}`→`foo-1/-1`；`Baz-1`+`{'New'}`→`Baz-1`；`New-1`+`{'foo-1'}`→`New-1`。互逆链四条全通（INV1—INV4）。无上下文调用只在 `filePlan` 作布尔门（`parsed ? ... : null`），`replaceArtistName` 内部带上下文重解析，不产生归属分歧；代价是每项解析两次（N-09） | **收口** |
| **B-03** 跨画师合并 | `syncArtistFolderName` 的 `existsSync(targetDir)` 分支取 `repo.findFolderByRelPath(targetName)`；`owner && owner.artist_id !== artistId` 不合并、落回 `renameArtistFolder` → `doRename:69` `target_folder_exists` → `Map<artistId>` 有界重试（r2 L230—245） | `findFolderByRelPath` 为既有只读方法（`repository.js:56`，`one()`），`004:5—7`+`005:10` 确证 `rel_path` 无唯一约束，两行同路径危害真实。三态：本人→merge（GM-006 授权）、他人→失败+重试、未登记→merge（不会产生第二行同路径）。**无死循环**：`retryPendingRename` 在 `attempts >= MAX_RENAME_RETRIES(3)` 时删除 job，B 目录长期存在时重试有界耗尽、不收敛；不新建重试器。判定已单列 `[选择] R2-01` | **收口**（重试窗口见 N-07） |
| **B-04** 定时器 | 撤销默认 `setInterval`；`scheduleRecurring` 为无默认注入，不注入即零注册；`main.js` 唯一持有 `setInterval`/`unref`/`stopFolderSync`/`server.on('close')`；周期 `FOLDER_SYNC_INTERVAL_MS = 1000` 登记 `[选择] R2-02`；`scan()` 按数据依赖先于 `verifyPresence()`；受控 tick 断言；§11 行给替换口径 | `_fixture.js:39` 不传 `scheduleRecurring` → 不注册定时器，`:49—52` 只 `db.close()` 后无回调可触发，B-04② 根因消失且夹具逐字节不动（实读确认）。F04 由「启动 `scan()` 直接行为断言 + 静态组合根接线断言 + 受控 tick 同步可见」三件覆盖，`setTimeout(...,100)` 与 `observationMs` 退出；周期不是验收阈值。`vm.SourceTextModule` 需 flag 已实测（无 flag `undefined`、带 flag `function`），R2-04 的理由属实 | **收口**（启动腿仅静态断言，见 N-05） |
| **B-05** 重复目标 / `recovered` | `applyRepairPlan` 首段 `claimedTargets` 预扫为唯一权威，命中抛 `duplicate_target`；`buildRepairPlan` 回到现状；catch 逐项容错 + 全量备份恢复；`recovered = { restored, failed, backups }` 仅失败返回；手写 plan 经真实路由断言 | 预扫在任何 `copyFileSync`/`renameSync` 之前，命中时 `moves=[]`、`backups=[]`，空回滚 + `finally` 清空备份目录；`routes.js:68` 直取 `body.plan` 的真实路径被覆盖；F07_BACKUP 四条保持；与 r1 第 5 项表态的矛盾消除。**残留**：`restored` 定义「源相对路径」，代码 `push(m.item.targetRelPath)`；`failed` 两套口径；无断言覆盖 `restored` | **部分收口（FR-02）** |
| **B-06** `pending()` 兼容层 | 删除无参兼容形态，`pending(artistId)`；3 处调用点改带参 | 实读 `renamer.test.js:179,195`、`removal.test.js:96`，三处 `artistId`/`a` 均在作用域内，改法各 1 行；Map 键与查询键同为 `artistId`；无兼容分支残留（`Map.get(undefined)` 只是返回 `undefined`，不是显式兼容面） | **收口** |
| **B-07** 探针处置 | 撤销「重跑探针、仅追加」；二审报告在档字节不动；7 项闭环改为迁入既有 6 个测试文件的「整改后应然」断言；§4 给逐条反转表；装配参数一致性（`onStandardNameChanged` 注入、`scheduleRecurring` 不注入、`pending` 带参、无 `fs.watch`） | 反转表逐条对齐二审在档行号（L500/501/503/510/511/521/526/540/541/550/558/567、L657/660/662/670/678/679/682/694、L781—785），方向与 r1 主改法一致，可执行；二审报告不改。**残留**：§4 第 4 步（r1 L513）仍写「含 VM 实跑」，与 R2-04/§6/§5 第 8 条相反 | **部分收口（FR-03）** |

**七项小结**：根因定位 7/7 属实（与 r1、二审 §7 一致）；改法 4 项（B-02/03/04/06）收口，3 项（B-01/05/07）未收口。B-01 不是「改法不完整」，而是**改法本身新增了覆盖写与边车错位**，比 r1 的状态更危险（r1 只把文件改成 `-1`，不丢内容）。

---

## 4. 新引入问题检查

| 检查项 | 结果 | 依据 |
|---|---|---|
| 是否改了已通过的 `SR-M2-01` | 文本未改（§0.3 声明原样保留）；但其 `doRename` 使用同一个 `filePlan`，B-01 改动使其在「改名项先于 no-op 枚举」时两项同名（P1） | `r1 L73—107`、`r2 L60`、P1 |
| 是否改了已通过的 `SR-M2-06` | 未改（r2 未触碰 `presence.js` 与相关断言） | §0.3 L51；实读 `presence.js` 未被 r2 点名修改 |
| 接缝 S1/S2/S4 | 登记形式与方向未变；S1 按 N-03 澄清「必需」语义（不加默认、不加 `required()`），与实读的 13 处调用点一致（`main.js:22`、`identity/routes.test.js` 8 处、`schema-negative.test.js:51,62`、`repository.test.js:165`、`library/_fixture.js:46`；r1 报告写 12 处，少计 1 处，不影响其结论） | §2 L462—465；Grep 实测 |
| 接缝 S3/S5/S6 | 登记形式保留、内部语义按 B-03/B-04 修订并显式标注，未新增调用方/跳域；S5 的启动定序给出数据依赖理由（`verifyPresence` 读 `listAllFiles`，须先 `scan`） | §2 L464—467 |
| 是否引入 `identity → library` import | 否。`identity/` 无 library 引用；B-03 用 library 域内的 `repo.findFolderByRelPath` | §2 L470；实读 `identity/routes.js:1—13` |
| 是否引入 `fs.watch` | 否。B-04 用组合根 `setInterval`；`domain-boundary.test.js:28—33` 静态断言不变 | §2 L472 |
| 是否引入兼容层/旁路/新执行器/后置迁移 | 未新增执行器、未加迁移、未覆写仓储；`if (scheduleRecurring)` 是装配边界（测试装配本不该拥有进程级定时器），不是兼容分支 | §1 B-04 第 2/5 点；§5 第 8 条 |
| §0.3 覆盖表与实际改动 | **1 处不一致（阻断级）**：L60 声明「§4 第 1—7 步原样保留」，但第 4 步含「VM 实跑」，R2-04/§6/§5 第 8 条已改为静态断言（FR-03）。**2 处记录层不一致（非阻断）**：L60 声明「§5 九条原样保留」，但 §5 第 7 条新增 `removal.test.js:96` 的改动（N-02）；§6 标题写「测试文件（6）」，正文列 7 项（N-01） | §0.3 L60、r1 L513、r2 L307/L496/L555/L567/L587—594 |
| §2 对 S3/S5/S6 的语义修订 | 合理且标清：S3 归属校验在 `syncArtistFolderName` 一处、失败复用 `doRename` 既有分支；S5 定序有数据依赖依据；S6 无默认 + 唯一生命周期。均未改变「谁→谁」 | §2 L464—467 |
| 新增的数据丢失/错位路径 | ①跨来源 no-op 覆盖目标同名文件（P2）；②`doRename` 内同名覆盖且结果依赖枚举序（P1）；③目标目录自身 `.rot` 被自我去重（P3）；④B-01 幂等断言空转（P4） | §7 FR-01 |

---

## 5. `[选择]` 核真

| # | 事项 | 是否真属原件未写 | 是否改选既有 A/B/C 或 §10 十二项 / D1—D3 | 判定 |
|---|---|---|---|---|
| R2-01 | 跨画师同名目录：归属校验 + 失败路径 + 有界重试 | 是（GM-006/008 只限「同一画师」，未写冲突处置） | 否 | 标注成立；替代方案 (a)—(d) 与「不取原因」自洽 |
| R2-02 | 周期取值 / 生命周期归属 / 测试计时 | 是（GM-079/080 只要求「持续」与「不持续监听单文件」） | 否 | 标注成立；1000 ms 明示「非验收阈值」 |
| R2-03 | `duplicate_target` 码、catch 回滚、`recovered` 形状 | 是（G-CAND-518 只要求「重复目标保护 / 必要失败恢复 / 如实登记」） | 否 | 标注成立；**取法与实现不一致见 FR-02** |
| R2-04 | 探针处置与验证载体 | 是（原件不规定验证载体） | 否 | 标注成立；**与 §4 第 4 步冲突见 FR-03** |
| R2-05 | `-N` 消歧与三处互逆 | 是（原件未给 `-N` 形式） | 否（`dedupeName` 产出形态不变，notes[3](10)「保留编号/页码/格式」未被改选） | 成立；四样例与边界推演自洽（P5） |
| R2-06 | no-op 先于 taken 的判定顺序 | 是（原件未规定判定顺序） | 否 | 标注成立；**取法本身不完整见 FR-01** |

- **漏标核查**：逐节扫描 r2 的工程决定，未发现未标 `[选择]` 的新决定。B-01 的 `isSelf && from===to`、B-02 的 `EMPTY_NAMES` 默认、B-03 的 `!owner` 分支、B-04 的 `server 'close'` 清理、B-05 的 `e.code ?? 'UNKNOWN'`、B-07 的静态断言落点，均可归入 R2-01—R2-06 之一。
- **既有 `[选择]`**：r2 声明 A/B/C 与 `construction-plan.md` §10 十二项、§10.1 D1—D3 全部不改选，未提出替代取法；R1-03/R1-04/R1-06 逐字不变，R1-01/R1-02/R1-05/R1-07 仅局部修订取法并单列 R2 项。**未见改选迹象**。
- **未核验**：`fill.json` notes[3] 的 12 项原文未逐字回读（终端编码乱码，只读到条目编号与主题），「未改选」依据为 r2 未提出任何替代取法 + `dedupeName`/`toFolderName` 语义未变；此项沿用 r1 报告的同一未核验声明，不作为本轮结论依据。

---

## 6. 可施工性与边界

| 检查项 | 结果 | 证据 |
|---|---|---|
| 无占位符 / 待定 | **1 处待定（非阻断）** | §4 表 L542「`pending(id)`，断言 `===null`（或按 SR-M2-01 如实为待重试）」并列两个期望值（N-03）。B-05 的 `recovered: /* 如实登记 */` 已消除 |
| 每项 file:line 精确 | 基本精确 | `renamer.js:34—54/184—192`、`naming.js`、`scanner.js:22`、`repair.js:54—101`、`renamer.js:216—221` 均可核；`syncArtistFolderName` 为新增函数，只给「`:216—221` 返回面新增」而非函数落点（N-06 同源） |
| 回归断言可执行 | **1 条空转、1 条口径不一致** | B-01 幂等断言在第二次 merge 因来源目录已删而 `ok:false` 空转（P4，FR-01）；§4 表 L657 的 `startupCount===1` 在「不执行 main.js」前提下无法取值（N-04） |
| 失败注入点具体 | 是 | F01 rmdir EPERM / BEFORE UPDATE ABORT；F02 目标目录预置；F04 受控 tick；F06 25 ms 慢 stat；F07 重复目标 / 事务 UNIQUE / 二次逆移 ENOENT，均点名到 API 或注入面 |
| 依赖顺序 | 是 | §4 第 1—7 步 + 第 9 步保留，第 8 步替换为全量回归 + 迁移断言；依赖理由仍成立 |
| §5 不改清单与 §6 一致 | 一致（§5 第 7 条已把 `removal.test.js:96` 列为唯一例外，§6 第 7 项同口径） | r2 L567、L594 |
| 无超范围改动 | 是（15 个既有文件，0 新增 0 删除） | §6 L578—595；`m02-tree.txt` 60 项实算全等 |
| 无新文件 / 无新执行器 / 无后置迁移 | 是 | §5 第 8 条；§6 |
| 边界（单向依赖 / 无 fs.watch / 裁定三） | 是 | §2 L469—472；`domain-boundary.test.js:19—33` |
| §11 影响面行更新 | 口径已给，待编码席落表；r2 不改在档字节 | §1 B-04 第 6 点 L309—313；`construction-plan.md:692` 实读为「扫描时机｜`library/scanner.js`｜无」 |

---

## 7. 阻断项（3 项，均附自跑证据 / file:line 推演链）

### FR-01（B-01 未收口）`to === e.name` 先于 `taken` 后，no-op 项不再占用名字，导致覆盖写、边车错位、幂等断言空转

**方案原文**（r2 L87—90）：
```js
if (to === e.name) {                 // 原名不变：先判定，不查 taken、不去重
  taken.add(to);
  plan.push({ from: e.name, to });
}
```
方案对幂等的解释是「`taken.add(to)` 对 no-op 项可能重复加入同一名，`Set` 幂等，不是第二套判定」（L102）。**幂等成立，但占位发生在处理到该项时才生效**；先处理到的改名项、以及合并前已预置在 `taken` 里的目标目录同名文件，都不受这次 `add` 保护。

**反例 1（跨来源目录覆盖，确定性）**
1. `mergeArtistFolders` 的 `taken` 在 L178—180 预置目标目录全部文件名。
2. 目标目录 `New` 已有 `123 p0 New.jpg`（内容 `TARGET-ORIGINAL`）。
3. 来源目录 `A` 也有 `123 p0 New.jpg`（内容 `SOURCE-COPY`），该文件 `replaceArtistName` 返回 `null`（已是标准名）→ `to === e.name` → 走 no-op 分支，不查 `taken`。
4. `isSelf === false` → L113 无条件入 `allMoves`，目标名与目标目录既有文件相同。
5. `renameSync` 覆盖，目标原文件内容丢失。

**自跑 P2**：`MERGE_PLAN [{"from":"123 p0 New.jpg","to":"123 p0 New.jpg"}]`，`MERGE_DEST ["123 p0 New.jpg"] content= SOURCE-COPY`——`TARGET-ORIGINAL` 已不存在。现状代码同输入会 `dedupeName` 成 `New-1.jpg`，两文件俱在（P1 `CUR_PLAN`）。这违反 GM-006（保留不同图片、原始编号/页码/格式）与 GM-565 的「不覆盖」，也直接推翻 r2 自己的断言「文件 SHA256 集合不变」（L139）。

**反例 2（`doRename` 内同名覆盖，依赖枚举序）**
1. r1 `SR-M2-01` 的 `doRename` 用 `const taken = new Set()`（r1 L82），空集开始。
2. 旧目录 `A` 同时含 `123 p0 A.jpg`（旧名，需改名）与 `123 p0 New.jpg`（已是标准名，no-op）。
3. 实机 `readdirSync` 返回 `["123 p0 A.jpg","123 p0 New.jpg"]`：改名项先把 `to='123 p0 New.jpg'` 占走（`taken` 为空，不去重），no-op 项随后 `taken.add` 同名、仍入 plan。
4. 两条 move 指向 `newDir/123 p0 New.jpg`，第二条覆盖第一条。

**自跑 P1**：`R2_PLAN` 两条同目标；`R2_DEST ["123 p0 New.jpg"]`、内容 `CORRECT-CONTENT`——`OLD-CONTENT` 丢失；`R2_LEFTOVER_OLD []`。反序输入（先 no-op 后改名）则得到 `["123 p0 New-1.jpg","123 p0 New.jpg"]`，不丢图。**同一输入的正确性取决于文件系统枚举顺序**，这在 P1 中是实机默认顺序（A 在 New 之前），不是构造出来的极端序。

**反例 3（目标目录自身 `.rot` 被自我去重）**
1. 目标目录 `New` 含 `123 p0 New.jpg` 与 `123 p0 New.jpg.rot`；`taken` 预置两者。
2. 主图 `to === e.name` → no-op，`taken.add`。
3. 边车块 L95—99：`dedupeName(rotationSidecarOf(to), taken)`，`rotationSidecarOf(to)` 就是 `123 p0 New.jpg.rot`，已在 `taken` → 返回 `123 p0 New.jpg-1.rot`。
4. `mergeArtistFolders` 只跳过 `isSelf && from===to` 的主图；边车 `from≠to` → 入 `allMoves`，原地改名。

**自跑 P3**：`PLAN_New` 产出 `{"from":"123 p0 New.jpg.rot","to":"123 p0 New.jpg-1.rot"}`；`DEST ["123 p0 New.jpg","123 p0 New.jpg-1.rot",...]`——主图名未变、边车被改。违反 GM-566(3)「旋转记录随图片改名同步」：主图不动时边车不应动，现在变成孤儿边车；若 `-1.rot` 已存在则继续 `-2`。

**反例 4（幂等断言空转）**
r2 L136 的断言是「同一 `sourceFolders`（含目标目录自身）连续 `mergeArtistFolders` 两次，第二次后 `readdirSync(targetDir)` 与第一次完全相同」。第一次合并后非目标来源目录被 `rmdirSync`（`renamer.js:195—199`）；第二次同参数调用在 `readdirSync(srcDir)` 抛 ENOENT，被 `mergeArtistFolders` 的 catch 吞掉并返回 `{ok:false, moved:0}`（P4：`SECOND_SAME_INPUT {"ok":false,...}`），目录内容自然与第一次相同——**断言通过，但第二次是报错空转，没有验证任何幂等**。该断言必须同时断言 `ok===true`，或改用第二次仍存在的来源集合。

**必须整改**：
- 名占用判定要覆盖 no-op 项：对 `to === e.name` 的项，仅当该名字属于「本目录自身、且本项就是该名字的持有者」时免去重；否则与改名项同规则查 `taken`。等价做法是先两遍扫描：第一遍登记所有 no-op 名（含边车），第二遍再处理改名项与冲突去重——但只能有一处权威，不得在 `mergeArtistFolders` 另写一套。
- 边车跟随主图的最终名与最终是否移动：主图 `from===to` 且 `isSelf` 时边车也必须 `from===to`，不得对自身名做 `dedupeName`。
- 幂等断言补 `ok===true`，并补一条「非目标来源目录含已标准名文件 + 目标目录同名」的覆盖反例（P2 场景）与一条「目标目录自身含 `.rot`」的边车断言（P3 场景）；`doRename` 侧补一条「同目录同时含旧名与标准名」的断言（P1 场景，且不依赖 readdir 顺序）。

---

### FR-02（B-05 残留）`recovered.restored` 的定义与代码相反，且无断言覆盖

> 严重度：低（修法一行），但属本轮新引入的返回契约，必须在 r3 闭合，不能以「字段没人用」豁免。

**方案原文**：
- 代码 L378：`try { fsOps.renameSync(m.dstAbs, m.srcAbs); restored.push(m.item.targetRelPath); }`
- 定义 L397：「`restored` = 经逆移或从备份恢复后 **`srcAbs` 确实存在的源相对路径**（按出现顺序）」。

**事实**：逆移完成后文件在 `m.srcAbs`（`root/sourceRelPath`），`targetRelPath` 是回滚前的目标路径，此时通常不存在。因此 `restored` 返回的是「已被撤销的旧目标路径」，与「恢复后确实存在的源路径」相反；调用方按定义去核对 `root/restored[i]` 会得到不存在。`failed` 在移动分支用 `targetRelPath`（L379）、在备份分支用 `srcRelPath`（L384），同一字段两套口径。r2 的回归断言只覆盖 `duplicate_target` 的全空值与 `failed` 的 ENOENT（L410、L412），**没有任何断言读取 `restored`**，该错误会原样出厂。

**必须整改**：移动分支改为 `restored.push(m.item.sourceRelPath)`；`failed` 统一为同一口径（建议同为 `sourceRelPath`，并在断言里钉死）；补一条「第一循环成功后第二循环失败」的 `restored` 内容断言（源路径存在、目标路径不存在），使字段语义可验证。若坚持 `restored` 表示目标路径，则必须改定义与字段名，二者只能有一个说法。

---

### FR-03（B-07 残留）§4 第 4 步仍要求 VM 实跑，与 R2-04 / §6 / §5 第 8 条相反

**方案原文**：
- r2 L60：「§4 第 1—7 步、第 9 步 **原样保留**」。
- r2 L555：「§4 第 1—7 步与第 9 步原样保留。」
- r1 L513（第 4 步原文）：「回归断言落 `tests/integration/library/scanner.test.js`（**含 VM 实跑未改写 `main.js` 的启动/持续断言**）。」
- r2 L307：「组合根 `main.js` 的真实接线由**静态结构断言**覆盖……**不经 VM 实跑**（理由见 §4）。」
- r2 L496（R2-04）：「r1 的『VM 实跑未改写 `main.js`』替换为 `scanner.test.js` 内对 `main.js`/`routes.js` 的**静态组合根接线断言**」。
- r2 L568（§5 第 8 条）：「不新建 VM harness 文件」。

**事实**：B-07 的原始阻断正是「探针内嵌缺陷断言、按现文不可执行」；r2 的处置是把验证载体整体换成静态断言 + 真实路由/受控 tick，§4 反转表也按此重写。但施工顺序第 4 步仍逐字保留「含 VM 实跑」，且 §0.3 与 §4 结尾两处都声明第 1—7 步原样保留。施工席按第 4 步落笔会重建一个需要 `--experimental-vm-modules` 的 harness，与 §5 第 8 条「不新建 VM harness 文件」直接冲突；按 R2-04 落笔则与第 4 步冲突。同一验证载体在同一方案里有两处相反指令。

**必须整改**：在 delta 中显式替换第 4 步的括号内容（改为「静态组合根接线断言 + 受控 tick / 真实路由行为断言」），并把 §0.3 与 §4 结尾的「第 1—7 步原样保留」收窄为「第 1—3、5—7 步原样保留，第 4 步按 R2-04 替换括号」。不要靠编码席自行取舍。

---

## 8. 非阻断项（只登记，不要求本轮整改；N-01/N-02 属记录层，建议随 r3 一并修）

| # | 事项 | 事实 | 处置 |
|---|---|---|---|
| N-01 | §6 测试文件计数 | 标题写「修改的测试文件（6，与 r1 §6 同一组，无增减）」，正文列 7 项（含 `removal.test.js`），合计又写「8 产品 + 7 测试」= 15。三个数字中「6」是陈旧值 | 登记；改为 7 |
| N-02 | §0.3 与 §5 第 7 条不一致 | §0.3 声明「§5 不改清单 9 条原样保留」，但 §5 第 7 条新增「`removal.test.js`（仅 `:96` 的 `pending(a)` 一处按 B-06 改）」，r1 原文是「`removal.test.js` 不动」 | 登记；§0.3 注明第 7 条为局部修订 |
| N-03 | F05 的 `pending` 期望值并列 | §4 表 L542：「`pending(id)`，断言 `===null`（或按 SR-M2-01 如实为待重试）」。F05 的改名无冲突，成功路径应确定 `null` | 登记；编码前定死 `null` |
| N-04 | §4 表 L657 的 `startupCount===1` 口径 | 该行把 F04 启动腿写成 `===1`，但 R2-04 已不执行 `main.js`，取不到 `startupCount`；§1 B-04 的实际断言是「直接调用 `scan()` 后 `countFolders()===1`」+ 静态接线 | 登记；对齐为行为断言 + 静态断言 |
| N-05 | F04 启动腿只有静态证据 | 不执行 `main.js` 时，「listen 回调里确实调用 `scan()`」只由源码文本断言证明；F04_REPRO 的 `startupRegistered:0→1` 未在运行态复验 | 登记；编码批至少补一次真实进程冒烟（临时库 + 临时配置），或在报告中明确该腿的静态证据边界 |
| N-06 | F05 断言跨两个测试文件 | §4 表把 L670（装配）落 `identity/routes.test.js`、L678—682（目录/登记/`pending`）落 `renamer.test.js`；同一流程拆两处会重复搭台 | 登记；建议整块落 `identity/routes.test.js`（真实 PATCH 入口），`renamer.test.js` 只保留域内断言 |
| N-07 | 跨画师冲突的重试窗口 | `renameArtistFolder` 的默认 `schedule = (fn)=>setTimeout(fn,0)`，3 次重试在毫秒级耗尽；B 目录仍在时 A 永远不收敛，B 目录被移除后也不会再试。属既有 `MAX_RENAME_RETRIES` 语义，不是 r2 引入，但 B-03 让这条路径变成常规输入 | 登记；不阻断（GM-291 只要求有界重试），但编码批应在报告中说明「冲突解除后需再次 PATCH 触发」的用户可见语义 |
| N-08 | `!existsSync(m.dstAbs)` 跳过分支 | 执行器只在 `renameSync` 成功后才 `moves.push`，正常情况下 `dstAbs` 必然存在；该 `continue` 是对自身已保证状态的再判定，触及第 4 项「不写不可达分支」 | 登记；要么删除，要么在注释中说明它防的是「回滚期间外部删除」并给出依据 |
| N-09 | `filePlan` 每项解析两次 | L84 无上下文 `parseImageName` 只作布尔门，`replaceArtistName` 内部再带上下文解析一次；两处结论一致（P5），但重复调用 | 登记；可把 `parsed` 传入 `replaceArtistName`，或直接以 `isImageFileName` 作门 |
| N-10 | `scanner.js:22` 每文件新建 Set | `new Set([folder.rel_path])` 在逐文件循环内分配；`folder` 在循环内不变 | 登记；提到 `scanFolderFiles` 开头一次 |
| N-11 | r2 是 delta，不是自包含方案 | 编码候选必须是 r1+r2 合并；r1 L160 的「`pending()`（无参）仍返回 `null`，兼容……」必须随合并删除，避免在合并稿里复活 B-06 | 登记；主控在派编码单时明确「合并稿以 r2 §0.3 为准」 |
| N-12 | 静态接线断言可被注释满足 | `setInterval`/`unref`/`clearInterval` 只断言「出现」，注释里写一遍即可通过；`scan()` 与 `verifyPresence()` 的先后用了位置比较，较可靠 | 登记；建议断言前剥离注释，并对 `server.on('close'` 的清理体做位置比较 |
| N-13 | `fill.json` notes[3] 未逐字回读 | 终端编码乱码，只读到 12 项的编号与主题；r2 未提出替代取法 | 沿用 r1 的未核验声明，不作为结论依据 |

---

## 9. 五项逐条表态

判据 = 项目最高要求（五项原文照抄）：
1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

| # | 表态 | 依据 |
|---:|---|---|
| 1 | **不成立** | FR-01：B-01 的改法在跨来源 no-op（P2）、`doRename` 枚举序（P1）、目标目录自身边车（P3）三种真实输入下丢内容或错位——P2 直接推翻 r2 自己的「文件 SHA256 集合不变」断言（L139），P1/P3 则完全没有对应断言；FR-02：`restored` 语义与代码相反且无断言；FR-03：验证载体两处相反指令。「可验证」与「不丢覆盖」均未闭合 |
| 2 | **成立** | 改动落在既有 15 个文件（8 产品 + 7 测试）；`library → identity` 单向不变、`identity/` 无 library import；命名事实在 `naming.js`、失败范围在 `doRename`、目录层同步在 `syncFolders()`、重复目标保护在 `applyRepairPlan`、待重试在 `Map<artistId>`；领域可用内存 SQLite + 临时目录 + 注入 `fsOps`/`schedule`/受控 `scheduleRecurring` 脱离 UI。`scanner.test.js` 读 `main.js` 源码属组合根接线断言，不改变产品分层 |
| 3 | **成立** | B-06 删除兼容层；B-02 撤销无条件拆 `-N`；B-04 撤销默认定时器；B-05 撤销清单与执行循环两处判定；B-07 撤销「仅追加」；无新建补丁文件、无覆写仓储/路由、无后置迁移、无新执行器。B-01 的问题不是第二套实现，而是同一实现的分支不完整（计入第 5 项） |
| 4 | **成立（带保留）** | 新增/修订分支均对应真实输入（P1/P2/P3、`routes.js:68` 手写 plan、`_fixture.js` 无定时器）；`recovered` 不在成功路径放假字段；`onStandardNameChanged` 不设默认、不加 `required()`。保留：B-05 的 `!existsSync(m.dstAbs)` 对执行器自身保证的状态再判定（N-08） |
| 5 | **不成立** | FR-01：一个 `filePlan` 改动在三种调用上下文（`doRename` 空 `taken`、merge 自身 `taken` 预置、merge 跨来源 `taken` 递增）下需要三种不同行为，方案只写了一种；「名字是否被占用」在「预置 `taken`」「`taken.add` 的时机」两处表示；边车是否移动重复了主图的 `from===to` 判断（P3 正是两处结论不一致）。FR-02：同一字段 `restored` 两处定义（文字与代码）。FR-03：同一验证载体两处表述 |

五项未同时成立 → **FIRST_REVIEW_FAIL**。`[选择]` 的登记形式本身合规（6 项齐全、替代方案自洽），不因取法缺陷否定其登记；阻断来自取法实现，不来自标注。

---

## 附：审核范围与未核验项

**已核（实读全文 / 实读源码 / 实跑）**
- 待审 r2 全文 620 行（84066 B）；r1 全文相关节（§1 SR-M2-01 L60—125、SR-M2-02 L128—175、SR-M2-03 L178—238、SR-M2-04 L241—280、§3 L490—505、§4 L508—525、§5 L529—539、§6 L543—564）；上轮一审报告全文；二审 §5.3（L470—589）、§5.4（L591—731）、§5.5（L733—799）、§7（L1166—1276）。
- 源码：`library/{naming,renamer,scanner,presence,repair,routes,repository,removal}.js`、`src/server/main.js`、`identity/routes.js`、`db/migrations/004_library.sql`、`005_library_columns.sql`。
- 测试：`tests/integration/library/{_fixture,renamer,removal}.test.js`、`tests/unit/library/{naming,domain-boundary}.test.js`；Grep 实测 `pending()` 3 处调用点与 `PATCH` 仅出现在 `identity/routes.test.js`。
- `construction-plan.md` §10（L650—677）、§11（L679—700）、`:692` 实读。
- 自跑：3 个校验器末行、全量 `node --test`（132/132）、6 份哈希、`m02-tree.txt` 56 条 src/tests 哈希逐条比对（0 不符）、`vm.SourceTextModule` 有/无 flag 实测、5 组独立探针（P1—P5）。

**未核验（明确声明，不作为结论依据）**
1. `fill.json` notes[3] 的 12 项原文未逐字回读（终端编码乱码）；「未改选」依据 r2 未提出替代取法与 `dedupeName`/`toFolderName` 语义未变。
2. `rule-table.md` 的 loc/plan 列未逐行回读；本报告对规则落点的判定基于 02 原件与二审 §7 序号引用，未做 196 条逐条映射——审核对象是整改方案，不是 B03 全量对照表。
3. `artifacts/B03/snapshots/m01-closed/` 未比对；「M0/M1 零重写」按 §5 声明与 `m01-tree.txt` 未变推定。
4. 未运行整改后的候选（本轮零改动，无可运行对象）；FR-01 的证据来自 r2 伪码的逐字复刻 + 真实文件系统，不是对整改产物的实测。复刻脚本放在 `%TEMP%`，未落盘仓库。
5. 二审 §5.2 脚本 A、§5.6 脚本 N 未逐行回读（与本轮 7 项无直接对应）。
6. 未核对 `construction-plan.md` 其他章节是否还有与「扫描时机」冲突的表述（只核 §11 L692 与 §10）。

**结论限定语**：本报告为**一审层 FAIL**，`FIRST_REVIEW_FAIL`。一审 PASS 亦只是资格线；本轮 FAIL，主控不得据此提交二审。FR-01/FR-02/FR-03 的整改须由主控重新派单，并按 AGENTS §5「内容层」重走完整一审 + 二审；二审报告 `code-second-review-m02-r1.md` 与其 §5 复现输出不得改动。
