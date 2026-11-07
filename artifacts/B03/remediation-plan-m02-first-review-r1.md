# B03 / M2 整改方案 r1 独立一审 r1

**审核席**：WB国际2 DS 一审审核（非 GPT 独立只读会话；来源执行助手 ID 5；账号/模型 custom:workbuddy-intl2 / deepseek-v4.1-flash）
**审核会话 ID**：`WB2-DS-FR-m02-r1`（独立只读会话；未恢复作者会话、未调用 Codex、未创建子代理）
**审核对象**：`artifacts/B03/remediation-plan-m02-r1.md`（7 项阻断整改方案，68568 B）
**审核日期**：2026-11-05
**产出**：仅本文件。未写 `src/`、`tests/`、方案原件、既有报告、候选；未进入 plan 模式。

---

## 1. 绑定哈希（开工第一步，实测）

测量方式：PowerShell `Get-FileHash -Algorithm SHA256` + `(Get-Item).Length`。**本报告结论只绑定下表版本**。

| 文件 | 派单字节 | 实测字节 | 实测 SHA256 | 比对 |
|---|---:|---:|---|---|
| `artifacts/B03/remediation-plan-m02-r1.md`（待审） | 68568 | 68568 | `BE57DA66BCA549155AFC8F84723DB38EE5E5278E066891A02F083C3B46EF3BBA` | **MATCH** |
| `artifacts/B03/code-second-review-m02-r1.md`（问题源） | 116476 | 116476 | `BCFE1058234EA681E1EA3E1F683DE59ED190CF6F822B29AB2FA77CA3255D0AF1` | **MATCH** |
| `artifacts/B03/construction-plan.md`（施工方案） | 59964 | 59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | **MATCH** |
| `artifacts/B03/candidates/m02-tree.txt`（候选，本轮零改动） | 6159 | 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | **MATCH** |
| `artifacts/B03/candidates/m01-tree.txt`（M0/M1 基线） | 4132 | 4132 | `AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980` | **MATCH** |

5/5 全等 → 未触发 STOP / BLOCKED。`m02-tree.txt` 实读 60 行，本方案点名的 8 个产品文件、6 个测试文件全部在册（另有 `tests/integration/identity/_fixture.js` 在册但方案未涉及）。`node --version` = `v24.21.0`。

**自跑基线（写报告前，原样抄录）**

```text
node tools/verify-batch-plan.mjs   -> 末行 PASS V1–V7
node tools/verify-schedule.mjs     -> 末行 PASS SCHEDULE（55 项 / 1120 条）
node tools/verify-batch-table.mjs B03 -> 末行 PASS BATCH-TABLE B03（统计：未实现 196）
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
  tests 132 / pass 132 / fail 0 / cancelled 0 / skipped 0 / todo 0 / duration_ms 1920.7166
```

**独立探针（不落盘于仓库，仅 `%TEMP%` 一次性脚本 + 实读源码）**

```text
P1_current_target_source_plan [{"from":"123 p0 New.jpg","to":"123 p0 New-1.jpg"},{"from":"456 p0 New.jpg","to":"456 p0 New-1.jpg"}]
P2_split_New-1   {"base":"New","suffix":"-1"}
P2_split_New-1-1 {"base":"New-1","suffix":"-1"}
P3_dedupe_chain  ["123 p0 New-1.jpg","123 p0 New-1-1.jpg"]
P4_parse_now     {"work":"123","page":0,"artist":"New-1","ext":"jpg","stem":"123 p0 New-1"}
P5_parse_txt     {"work":"456","page":null,"artist":"A","ext":"txt","stem":"456 A"} / isImageFileName=false
```

P1 复刻的是 `renamer.js:34—54` 的 `filePlan` 五行行为（`taken` 按 `renamer.js:178—180` 预置目标目录既有文件名），不是模拟方案之外的实现。

---

## 2. 结论

> ## **FAIL**（`FIRST_REVIEW_FAIL`）
> 阻断项：**B-01 — B-07，共 7 项**

- 7 项阻断的**根因定位**全部属实，`file:line` 与二审 §7 位置逐条吻合；`SR-M2-01`（单一 rollback）、`SR-M2-02`（按画师隔离）、`SR-M2-06`（逐条让出）三项的**主改法方向成立**，可使对应复现输出不再成立。
- 但 `SR-M2-03`（B-01、B-02）、`SR-M2-05`（B-03）、`SR-M2-04`（B-04）、`SR-M2-07`（B-05）、`SR-M2-02`（B-06）存在**改法本身引入的新缺陷或未定值**；且 §4 第 8 步的验证方法（B-07）与方案自身的断言/必需参数冲突，按现文无法执行。
- 因此五项未同时成立（第 1、3、4、5 项不成立，第 2 项成立）。
- **本结论是一审层结论，不是最终交付结论**：PASS 也只是资格线；本轮为 FAIL，不由本席提交二审。

---

## 3. 七项逐项核真

判据回 02 原件（`_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F02.json`、`G_CURRENT_EFFECTIVE_CLEAN.json[496]`），不采方案自述。七项规则原文实读：

- GM-006（seq 565）：同一画师的多文件夹可安全合并；改画师文件夹名及图片中的画师名，保留不同图片及原始编号、页码和格式。
- GM-007（566）：文件名出现旧画师名或已知旧别名时更新为标准画师名；无画师名则追加新名；同步配套旋转记录，其他文件不动。
- GM-008（567）：同一画师文件夹自动命名优先级可覆盖旧的人工文件夹名；须进行安全重命名。
- GM-063（572）：本地已有图像文件名可解析并可靠匹配作品时，将其识别为已拥有/已下载。
- GM-079（574）：画师文件夹整体新增/移除持续同步管理。
- GM-080（575）：已有画师文件夹内部的图片文件增删，在程序启动或手动刷新时扫描；不持续监听单个文件变化。
- GM-252（586）：本地原图核验放后台执行，不阻塞正常瀑布流、高清预览和下载。
- GM-289/291/292/293（589/591/592/593）：自动改原文件夹名 / 失败继续旧目录并后台重试 / 界面显示来源原名、本地名替换非法字符 / 改目录及图片名中的画师名并同步路径。
- G-CAND-518（497，`G_CURRENT_EFFECTIVE_CLEAN.json` 数组 [496]）：批准后执行须有「重复目标/已存在文件保护、源文件存在性及 SHA256 核验、完整备份或等效可恢复快照、迁移前后校验、登记一致性更新、必要的中途失败恢复/回滚」。

| 项 | 方案根因是否属实 | 改法能否使二审复现输出不再成立 | 判定 | 证据 |
|---|---|---|---|---|
| **SR-M2-01** 改名后段失败仍承诺旧目录可用 | 属实。`renamer.js:83` 删旧目录后 `:84` 置 `createdNewDir=false`，`:94—100` catch 只在 `createdNewDir` 为真时清 newDir；`:86—92` 事务失败时不回退文件、不重建旧目录 | **能**。单一 try 把 mkdir→moveAll→rmdir→事务收进一处，catch 先 `mkdir(oldDir)`（DB 失败点）再逆移 `existsSync(m.to)` 的项、再删空 newDir。F01_RMDIR：文件回旧目录、newDir 空被删、DB 仍 A；F01_DB：旧目录重建 + 文件回迁、事务 ROLLBACK 后 DB 仍 A。两条输出中的 `oldNames:[]` / `oldExists:false` / `present:0` 均不再成立 | **主改法成立**（附 N-01、N-02） | `renamer.js:65—101`（实读）、`renamer.js:81—99`（实读）、方案 §1 SR-M2-01 伪码 L71—107 |
| **SR-M2-02** 全域单值 pending 被他人清空 | 属实。`renamer.js:58` 单值、`:120`/`:124` 覆写、`:133—160` 无参 | **能**（隔离语义）。`Map<artistId, job>` + 回调闭包绑定 `artistId`，A 失败后 B 成功不再清 A；F02 的 `queuedRetry.reason==='no_pending_rename'` 与 `firstFolder:'A'` 不再成立 | **主改法成立，但 `pending()` 兼容层使既有断言恒真 → B-06** | `renamer.js:57—59,120,124,133—164,216—221`（实读）；`renamer.test.js:179,195`、`removal.test.js:96`（实读） |
| **SR-M2-03** 命名四类事实不闭合 | 属实。`naming.js:17` 扩展名任意字母数字 vs `:18/22—24` 仅图片后缀；`:55—67` 把 `New-1` 吃成画师名；`:83—97` `olds` 不含本地名；`renamer.js:185` 目标目录自身直接 `continue` | **部分不能**。(1) 可处理图片：收紧 `parseImageName` 后 `.txt` 不登记不改名，成立；(2) 来源/本地名：`knownArtistNames` 纳入 `localName`，成立；(3) 冲突后缀：`splitCollision` 使生成名可再次识别，但**把合法以 `-N` 结尾的画师名误判 → B-02**；(4) 目标目录自身：删 `continue` 后仍用 `filePlan`，而 `taken` 已预置该目录全部文件名，`renamer.js:45` 无条件去重 → **已正确命名的文件被自我去重成 `-1`，二次合并再变 `-1-1` 后退化为 unattributed → B-01** | **不成立（B-01、B-02）** | P1/P2/P3/P4 探针；`naming.js:17—24,55—67,71—79,83—98`、`renamer.js:34—54,178—186`、`scanner.js:30`（实读） |
| **SR-M2-04** 目录同步无消费者、启动不扫描 | 属实。`main.js:26—31` 启动只调 presence；`scanner.js:45—84` 唯一产品消费者是 `routes.js:48` 的 rescan；`scanner.test.js:70—86` 每次主动 `scan()` | **不能按现文验证**。两时机分离与 `syncFolders()` 抽取方向正确，但：周期未取值；F04 的持续断言落在 100 ms 观察窗口（二审 §5.4 脚本 C L660/L664）；`createLibraryServices` 默认起真实 `setInterval` 且无生命周期；与 §11「扫描时机只动 scanner.js／连带 无」冲突 → **B-04** | **不成立（B-04）** | `scanner.js:45—84`、`routes.js:15—23,44—49`、`main.js:26—31`、`_fixture.js:39—52`、`construction-plan.md:692`（实读）；二审 §5.4 L646/L657/L660 |
| **SR-M2-05** 标准名变更不触发本地改名 | 属实。`identity/routes.js:54—57` → `binding.js:271—281` → `names.js:42—54` 只改身份表；`src` 无 `renameArtistFolder`/`mergeArtistFolders` 产品消费者 | **能**（接线语义）。PATCH 用例在事务 COMMIT 后调注入钩子 → 组合根 → `syncArtistFolderName` → rename/merge；F05 的 `folder:'Manual'`、`newFolderExists:false` 不再成立。**但合并分支不校验目标目录归属 → B-03** | **不成立（B-03）** | `identity/routes.js:21,53—57`、`names.js:42—54`、`binding.js:271—281`、`main.js:22`（实读）；`004_library.sql:5—7`（`artist_folder` 仅 `artist_id` 主键，`rel_path` 无唯一约束，见 `005` 列增量） |
| **SR-M2-06** setImmediate 只延后开工 | 属实。`presence.js:19—32` 同步 stat 全量、`:35—45` 只包一次 `setImmediate` | **能**。改为 async 逐条 `await setImmediate` 后，观察回调排在首个让出之后：`verifyPresence()` 同步跑完第 1 条 stat → `await` 排 I1 → 调用方排 I2(observer) → I1 后续跑第 2 条 → 排 I3 → I2 执行（`observerRan=true`，约 50 ms，早于 4 条完成）。F06 的 `observerHadRunAtCheckCompletion:false` 不再成立 | **主改法成立**（附 N-04：`checksBeforeObserver` 测点需重定义） | `presence.js:9—16,19—45`（实读）；二审 §5.4 L687—696 |
| **SR-M2-07** 重复目标无保护、回滚二次失败 | 属实。`repair.js:46` 只查盘上既存目标；`:63—71` 首循环不识别清单内重复；`:72—79` 逐项移动；`:90` 逆移 `ENOENT` 直接跳出 `:91—93` 备份恢复 | **部分不能**。清单内计数 + catch 逐项容错 + 备份恢复遍历全部项，方向正确，可让 F07 的 `planConflicts:[false,false]` 与 `thrown.code:'ENOENT'` 不再成立；但 `recovered`、`claimedTargets` 行为未定义，且「清单已保证」与实际调用路径矛盾 → **B-05** | **不成立（B-05）** | `repair.js:22—49,63—94`（实读）、`routes.js:64—77`（`body.plan` 直取）；二审 §5.5 L766—799 |

**七项根因**：7/7 属实，方案未虚报任何一项的触发条件，也未把二审的复现输出改写。**七项改法**：3 项（01/02/06）主改法成立，4 项（03/04/05/07）不可按现文收口。

---

## 4. 接缝表六行核真（§2）

| # | 方案登记 | 调用方是否真实存在 | 是否引入 `identity → library` | 判定 |
|---|---|---|---|---|
| S1 | `main.js` → `createIdentityRoutes({repo, onStandardNameChanged})` | 是。`main.js:22` 现为 `createIdentityRoutes({ repo })`，将改为注入 | 否（组合根装配） | 表内登记成立；**但「必需参数」与 12 处现存调用点（`main.js:22`、`identity/routes.test.js` 8 处、`schema-negative.test.js:51,62`、`repository.test.js:165`、`library/_fixture.js:46`）不符 → N-03** |
| S2 | `identity/routes.js` PATCH 用例 → `onStandardNameChanged` | 是。`identity/routes.js:53—57` 为唯一 PATCH handler | 否（`identity/routes.js:4—13` 只 import `errors`/`binding`/`conflicts`） | 成立 |
| S3 | 回调体（`main.js`）→ `renamer.syncArtistFolderName` | 是。`syncArtistFolderName` 由回调体调用，`rename/merge` 由其调用 | 否 | 成立（语义缺陷见 B-03） |
| S4 | `syncArtistFolderName` → `renameArtistFolder` / `mergeArtistFolders` | 是（同文件） | 否 | 成立 |
| S5 | `main.js` 启动回调 → `scanner.scan` | 是。`main.js:27—31` 为唯一启动回调 | 否 | 成立 |
| S6 | `createLibraryServices` 注入 `scheduleRecurring` → `scanner.syncFolders` | 是（装配处） | 否 | 表内成立；**生命周期与周期见 B-04** |

- **原三处接缝未变**：`scanner.js:69` `identityRepo.ensureArtistFromFolder`、`removal.js:10` `identityRepo.clearForArtist`、`routes.js:48` `scanner.scan()` 实读均在，方案未改其方向。
- **无反向 import**：`identity/` 全目录 grep 无 `library` 引用；`library/` 侧依赖仍为 `db` + `identity`，与 `construction-plan.md:192,195` 模块表一致。
- **§3.2 纪律 3「新增一处登记一行」**：6 行均登记，`scan()` 内部复用 `syncFolders()` 未计入，处理正确。
- 接缝表本身**无阻断**；缺陷在 S3/S6 的语义（B-03、B-04），不在登记形式。

---

## 5. `[选择]` 核真（§3 七项）

| # | 事项 | 是否真属原件未写 | 是否改选既有 A/B/C 或 §10 十二项 | 判定 |
|---|---|---|---|---|
| R1-01 | SR-M2-05 接线落点与方式 | 是（GM-008/289/293 只规定「自动改名」，未规定接线） | 否（未触及 A/B/C） | 标注成立；**但漏标「目标目录已存在时改走合并」这一分支判定**（见 B-03） |
| R1-02 | 目录持续同步机制与时机 | 是（GM-079 只要求「持续」，GM-080 只禁「持续监听单文件」） | 否 | 标注成立；**但周期取值未登记为具体常量，也未标为 `[选择]`**（见 B-04） |
| R1-03 | 让出机制 | 是（GM-252 只要求「后台、不阻塞」） | 否 | 成立 |
| R1-04 | SR-M2-07 边界（不延后 M4） | 是（497 未规定 M2/M4 切分） | 否 | 标注成立；属**范围裁定**，按 AGENTS §4 应由主控确认，本席只登记（N-05） |
| R1-05 | 冲突后缀文法与来源/本地名表示 | 是（原件未给 `-N` 形式） | 否 | 标注成立；**但取法本身引入误判（B-02）与自我去重（B-01）** |
| R1-06 | 单一 try/rollback 范围 | 是（591/593 只要求「失败继续旧目录」） | 否 | 成立 |
| R1-07 | `Map<artistId, job>` 容器 | 是（591 未规定状态容器） | 否 | 标注成立；**但 `pending()` 恒 null 属兼容层（B-06）** |

**漏标核查**：除上表 7 项外，方案还包含 4 处未标 `[选择]` 的工程决定：
1. `syncArtistFolderName` 在目标目录存在时**改走 merge**（而非按失败重试），且不校验目标目录归属 —— 这是行为分派，不是纯接线，应单列并说明；现文混在 R1-01 内（B-03）。
2. `scheduleRecurring` 的**周期数值**与 `unref` 后仍触发的可观测后果 —— 现文只写「工程实现细节常量」，既非具体值也非 `[选择]`（B-04）。
3. 启动 `scan()` 与 presence 的**先后**：「于 presence 之前/并列调用一次」，两个选项并列未定（N-06）。
4. `syncFolders` 进入 `scanner` 返回面、`parseImageName` 新增 `collision` 返回字段 —— 属 R1-02/R1-05 的组成部分，可接受，不单独计。

**既有 `[选择]`**：方案 §3 头与 §5 第 3 条声明 A/B/C 与 §10 十二项、§10.1 D1—D3 全部不改选。本轮未逐字复核 `fill.json` notes[3] 的 A/B/C 原文（见附「未核验项」），但方案未提出任何替代取法，**未见改选迹象**。

---

## 6. 边界与施工性

| 检查项 | 结果 | 证据 |
|---|---|---|
| §5 不改清单与 §1 一致 | 基本一致 | 方案 §5 第 1—9 条逐条对应 §1 的「不回流」清单；`binding.js`/`names.js`/`repository.js` 零改动与 §2 登记要点一致 |
| §6 与 §1 一致 | **不一致 1 处** | §1 SR-M2-04「判据」写「§11『扫描时机只动 scanner.js』」，而 §6 第 3、6、7 项同时改 `scanner.js`+`routes.js`+`main.js`；`construction-plan.md:692` 明写「扫描时机｜`library/scanner.js`｜连带 无」（B-04） |
| 无超范围改动 | 是（产品 8 / 测试 6，全部既有文件） | §6 清单与 `m02-tree.txt` 60 项比对，0 新增 0 删除 |
| 无新文件 | 是 | 同上；`knownArtistNames`/`splitCollision` 落在既有 `naming.js` |
| 无后置迁移修缮 | 是 | 无迁移、无补偿任务、无第二套执行器 |
| 精确到 file:line | **2 处未定** | `recovered: /* 如实登记 */`（L447）；`claimedTargets` 只写「兜底」，未写触发后行为（L436）（B-05） |
| 回归断言可执行 | **否** | B-01 的断言与实现相反；B-07 的探针不可重跑 |
| 失败注入点具体 | 是 | F01 rmdir EPERM / BEFORE UPDATE ABORT、F02 目标目录预置、F04 受控 tick、F06 25 ms 慢 stat、F07 重复目标 / 事务 UNIQUE / 二次逆移 ENOENT，均点名到 API |
| 依赖顺序 | 是 | §4 第 1—9 步给出「naming → renamer → 接线 → scanner → presence/repair → 测试适配 → 全量回归」且说明依赖理由 |
| 施工顺序中的「重跑探针」 | **否** | §4 第 8 步「重跑 §5.2—§5.5 探针…仅追加断言」不可执行（B-07） |

---

## 7. 阻断项（7 项，均附证据链）

### B-01 `SR-M2-03` 第 4 点：删 `continue` 后目标目录自身被自我去重，已正确命名的文件被改成 `-1`

**方案原文**（L220）：「当 `folder === targetName` 时，仍用 `filePlan`（`taken` 已含该目录既有文件）生成原地改名计划…仅把 `from!==to` 的项入 `allMoves`/`relUpdates`…无变化项只占 `taken` 不入移动」。

**推演链（可逐行核）**：
1. `renamer.js:178—180`：`taken` 预置为 `targetDir` 内全部文件名。
2. `renamer.js:41`：`replaceArtistName('123 p0 New.jpg', {standardName:'New'})` 在 `naming.js:95` 返回 `null`（`parsed.artist === localName`）。
3. `renamer.js:42`：`to = e.name`，即 `'123 p0 New.jpg'`。
4. `renamer.js:45`：`taken.has(to)` 为真（第 1 步已放入）→ `to = dedupeName(to, taken)` → `'123 p0 New-1.jpg'`。
5. 于是 `from !== to`，该「无变化项」被当作移动项。

**自跑证据 P1**：`[{"from":"123 p0 New.jpg","to":"123 p0 New-1.jpg"},{"from":"456 p0 New.jpg","to":"456 p0 New-1.jpg"}]`。方案自己写的「无变化项只占 `taken` 不入移动」在 `filePlan` 的去重顺序下不成立。

**二次合并继续退化**：第二轮 `replaceArtistName('123 p0 New-1.jpg')` 按 R1-05 返回同名（`collision='-1'`）→ 仍被 `taken` 命中 → `dedupeName` 得 `123 p0 New-1-1.jpg`（P3）；按方案的 `splitCollision`，`split('New-1-1') = {base:'New-1'}`（P2）→ `parseImageName(...).artist = 'New-1'` ≠ 目录名 `New` → `scanner.js:30` 判为 unattributed。即：**方案为消除 F03_COLLISION 而写的第 4 点，会在第 2 轮自产同一个 F03_COLLISION**。

**影响的方案自有断言**：SR-M2-03 回归断言「合并后 `scan()` 的 `unattributed` 不含 `New/123 p0 New-1.jpg`」「`unattributed` 始终为空」「`local_file` 路径与目录名始终一致」全部不成立；F03_TARGET_SOURCE 断言「`123 p0 Old.jpg` 已按 `oldNames` 完成应有命名处理」也不完整（同目录的 `456 p0 New.jpg` 被误改名，方案未断言该文件不变）。

**必须整改**：目标目录作为来源时，`taken` 不得包含本目录自身文件名（或 `filePlan` 必须先判 `from === to` 再决定是否去重），并把「合并后重复合并幂等」写成可执行断言（同一目录连续 merge 两次，文件名集合不变）。

---

### B-02 `SR-M2-03` 第 3 点：`splitCollision` 把合法以 `-N` 结尾的画师名误判，导致已归属图片退化为 unattributed

**方案原文**（L210—218）：`const COLLISION = /-(\d+)$/`；`parseImageName` 的 `artist = splitCollision(artistToken).base`。

**推演链**：
1. 目录 `foo-1`、文件 `123 p0 foo-1.jpg`（真实画师名以 `-1` 结尾）。
2. `split('foo-1') = {base:'foo', suffix:'-1'}`（P2 同构）。
3. `parseImageName(...).artist = 'foo'`。
4. `scanner.js:30`：`parsed.artist !== folder.rel_path`（`'foo' !== 'foo-1'`）→ 推入 `unattributed`，**不再登记为已拥有**。
5. 改名路径同断：`replaceArtistName` 的 `olds` 只含 `'foo-1'`（`knownArtistNames` 加入来源名与 `localName`，均为 `foo-1`），`parsed.artist='foo'` 不在 `olds` → 返回 `null` → 文件不改名，目录却已改 → 目录名与图片名长期不一致。

**对照现状**：现行 `parseImageName` 返回 `artist='foo-1'`，与目录名一致 → 正确归属。**方案在第 (3) 点引入的是功能倒退**，与 GM-063（可解析且可靠匹配即识别为已拥有）直接冲突；且 `dedupeName` 本就以 `-N` 产名，两者语法不可区分，必须靠「base 是否等于目录名/标准名」消歧，方案未给。

**必须整改**：给出 `-N` 的消歧判定（例如仅当 `base` 等于目录名或 `standardName` 的本地名时才视作冲突后缀），并补一条「画师名本身以 `-1` 结尾」的回归断言（`scan` 后仍 `owned=1`、`unattributed` 不含它）。

---

### B-03 `SR-M2-05` 改法：目标目录已存在即合并，不校验目录归属；跨画师并入且两行同 `rel_path`

**方案原文**（L312—314）：`if (fsOps.existsSync(path.join(root(), targetName))) return mergeArtistFolders({ artistId, sourceFolders: [folder.rel_path, targetName], ... })`。

**事实**：
- `004_library.sql:5—7`：`artist_folder` 只有 `artist_id INTEGER PRIMARY KEY`，`rel_path` 是 `005` 追加列，**无唯一约束**。因此 `repo.setFolderRelPath(artistId, targetName)`（`renamer.js:201`）可与另一画师的同名 `rel_path` 并存。
- GM-006 原文限「**同一画师**的多文件夹可安全合并」；GM-008 限「同一画师文件夹自动命名优先级可覆盖旧的人工文件夹名」。跨画师并入不在授权范围。
- 方案的触发点是 PATCH 显示名 → 标准名重算（`names.js:42—54`），标准名可来自任一平台名；两位画师同名（或标准名 `X` 撞上另一画师既有目录 `X`）是真实输入，不是构造。
- 后果：A 的文件被并入 B 的目录；A、B 两行 `rel_path` 相同；`scanner.js:66` `findFolderByRelPath(name)` 只返回一行，另一行的文件永远扫不到；`removal.removeArtist` 按 `rel_path` 缺席判断会误删。
- 该分支判定**未标 `[选择]`**，方案 §3 只把「接线方式」列为 R1-01。

**必须整改**：合并前校验目标目录属于本画师（`repo.findFolderByRelPath(targetName)?.artist_id === artistId`，或目标目录未被任何画师登记），否则按 `target_folder_exists` 走失败 + 待重试路径；并把该判定单列为 `[选择]` 或明确回原件。

---

### B-04 `SR-M2-04` 改法：周期未取值、真实定时器无生命周期、与 §11 影响面冲突

**三个具体问题**：

1. **周期未定 → F04 持续断言不可执行**。方案 L271 只写「周期取值为工程实现细节常量，登记为常量、不作为验收阈值」；而 §1 的回归断言要求「运行中无刷新新增第 2 个目录 → **在观察窗口内** `repo.countFolders()===2`」，二审 §5.4 脚本 C 的窗口固定为 `setTimeout(...,100)`（L660）并记录 `observationMs:100`。周期 >100 ms 断言必失败；周期 ≤100 ms 则 `_fixture.js` 的异步用例（如 `presence.test.js:21,48,64`、`routes.test.js:48`、`scanner.test.js:100`）会在 `await` 期间被真实 tick 穿插。二者不可同时成立。

2. **真实定时器无生命周期**。`createLibraryServices`（`routes.js:15—23`）是 `_fixture.js:39—44` 每个用例都调用的装配点，且 `_fixture.js` 不传 `scheduleRecurring` → 每个用例起一个真实 `setInterval`；`t.after`（`_fixture.js:49—52`）只 `db.close()`，不清定时器。`unref` 只影响事件循环是否被挂住，**不阻止回调触发**；一旦在 `db.close()` 之后触发，`syncFolders → pathConfig.status → repo.getConfig` 会对已关闭的库执行 SQL，抛出未捕获异常。方案 §5 第 7 条明确 `_fixture.js` 不动、§6 的 14 个文件也不含它，故该风险在方案内无处消解。这也与 §7 第 2 项表态「领域测试可脱离真实定时器」自相矛盾。

3. **与 §11 影响面冲突**。`construction-plan.md:692`「扫描时机｜`library/scanner.js`｜连带 无」；方案 §1 SR-M2-04 判据也引用了这条，但 §6 实际改 `scanner.js` + `routes.js` + `main.js` 三个文件。这是方案内部对同一边界的两种表述。

**必须整改**：给出周期常量与注入约定（测试一律注入受控 tick，F04 的持续断言改为「注入 tick 后同步可见」，不用 100 ms 真实等待）；为重复任务定义唯一生命周期归属（装配处返回 stop/dispose，或由测试夹具显式注入并清理），并把 §11 影响面行按内容层一并更新/登记。

---

### B-05 `SR-M2-07` 改法：返回形状与兜底行为未定义，「清单已保证」与实际调用路径矛盾

**方案原文**：
- L442 `catch (e) { /* 记录该源恢复失败，继续其余项 */ }` —— 无累积变量，失败项去向未定义。
- L447 `return { applied: 0, reason: err.message, operations: [], recovered: /* 如实登记 */ };` —— `recovered` 形状未定义。
- L436 「另在 `:72—79` 移动循环用局部 `claimedTargets` Set 兜底同一 `dstAbs` 不重复移动（**清单已保证**，这里只防陈旧 plan 传入，不新增公开面）」。

**矛盾点**：`library/routes.js:64—77` 的 handler 直接取 `body?.plan`（L68）交给 `applyRepairPlan`，**清单不是只有 `buildRepairPlan` 一个来源**；`item.targetConflict` 是客户端可传字段。因此执行器不能以「清单已保证」为由只做兜底，`claimedTargets` 恰恰是这条路径上唯一有效保护，却未写触发后的行为（抛错？跳过？返回什么 reason？是否进 catch 回滚？）。

**同时**：方案第 5 项表态称「『目标是否被占用』这一事实由清单一次算出 `targetConflict`，不在执行循环另写一套判定」，与 L436 在执行循环加 `claimedTargets` 直接冲突；二者必居其一。

**回归断言缺口**：方案只断言 `buildRepairPlan` 产物与 `applyRepairPlan({plan: 内置 plan})`，没有一条经过真实路由传入「手写 plan（`targetConflict` 缺省/为 false、两项同目标）」的断言 —— 而这正是二审 §7 指出的「当前真实路由支持输入的安全义务」。

**必须整改**：把重复目标判定落到执行器（唯一权威），明确 `claimedTargets` 命中时的错误码与回滚路径；定义 `recovered` 的字段与语义；补一条经 `POST /api/library/repair/:id/apply` 传入手写 plan 的断言。

---

### B-06 `SR-M2-02` 改法：`pending()` 恒返回 `null`，使既有三条「无悬挂任务」断言恒真

**方案原文**（L157—160、L160）：
```js
pending: (artistId) => { const j = artistId === undefined ? null : pendingByArtist.get(artistId); return j ? { ...j } : null; }
```
并注明「`pending()`（无参）仍返回 `null`，兼容 `renamer.test.js:179/195`、`removal.test.js:96` 既有『无悬挂任务』断言」。

**事实**：
- `renamer.test.js:179`（改名成功后）、`:195`（重试耗尽后）、`removal.test.js:96`（移除画师后）三条断言的对象都是「此刻没有悬挂任务」。
- 改成无参恒 `null` 后，这三条断言**在任何状态下都通过**——包括 Map 里仍有 job 的状态。验证力归零。
- 该设计被方案明确命名为「兼容」，与第 3 项「不用覆写、旁路、**兼容层**」直接冲突；一个在存在悬挂任务时仍返回 `null` 的公开访问器，也违反第 4 项「不放无调用方的公开面」（它现在没有任何真实观测能力，只为让旧断言不变红）。

**必须整改**：去掉无参兼容形态，改为 `pending(artistId)`（或返回 Map 快照），并同步把三处调用点改成带 `artistId`；这是 3 行改动，不扩大影响面。

---

### B-07 §4 第 8 步：验证程序与方案自身冲突，按现文不可执行

**方案原文**（L522）：「重跑 §5.2—§5.5 的 A/B/C/D/N 探针（**不改写产品**，仅把 F01—F07 前缀的『整改后应然』断言追加进化），确认 7 项复现反例全部转为闭环。」

**事实**：探针内嵌的既有断言编码的是**缺陷行为**，整改后必然失败，追加新断言不足以让脚本继续运行（`assert` 抛出即中断后续块）：
- 脚本 C L657 `assert.equal(startupCount, 0)` —— 方案在 `main.js` 加启动 `scan()` 后必为 1，第一块直接抛出，后续 F05/F06/F07 三块（同一 `try` 内）全部不再执行。
- 脚本 C L670 `createIdentityRoutes({ repo: f.identity })` 后调用 PATCH `displayName` —— 方案把 `onStandardNameChanged` 定为**必需**参数，此处为 `undefined`，handler 内 `onStandardNameChanged(...)` 抛 `TypeError`。
- 脚本 C L694 `assert.equal(observerHadRun, false)`、脚本 D L781—783 `planConflicts` 全 `false` / `thrown.code==='ENOENT'` / `A/123 A.jpg` 不存在 —— 均与整改后应然相反。
- 脚本 B（F02）用 `pending()` 取 `firstPending`，改成无参恒 `null` 后该字段恒为 `null`（与 B-06 同源）。

**结论**：§4 第 8 步要么改写探针（含删除/反转旧断言、补注入 `scheduleRecurring` 与 `onStandardNameChanged`），要么改为「在 `tests/` 中复刻探针断言」。现文的「只追加、不改写」不可能确认 7 项闭环。

**必须整改**：明确探针的处置方式（改写为整改后应然 / 迁入测试文件），并逐条列出要反转的旧断言与新增断言；同时保证 `_fixture.js` 与探针的装配参数（`scheduleRecurring`、`onStandardNameChanged`）一致。

---

## 8. 非阻断项（只登记，不要求本轮整改）

| # | 事项 | 事实 | 处置 |
|---|---|---|---|
| N-01 | SR-M2-01 catch 中 `mkdirSync(oldDir)` 自身失败 | 方案 L98 未定义该失败的处理（会以 `mkdir` 的错误覆盖原始 `err`）。属真实但低频路径，二审未复现 | 登记；编码时若发生应保留原始错误 |
| N-02 | SR-M2-01 伪码 `moves` 与 `moveAll` 的双层回退 | `moveAll`（`renamer.js:17—30`）已回退 `done` 项，catch 再按 `existsSync(m.to)` 跳过，方案已说明不重复移动；逻辑成立，但两处「回退」并存需在代码注释里点明层次，否则后续易误删其一 | 登记 |
| N-03 | `onStandardNameChanged` 标「必需」但 12 处调用点未传 | 实测调用点：`main.js:22`、`identity/routes.test.js:42,82,114,132,159,193,219,235`、`schema-negative.test.js:51,62`、`repository.test.js:165`、`library/_fixture.js:46`。只做 `.map/.filter` 的调用点不受影响；`_fixture.js` 因库域测试不触发 PATCH-displayName 也不受影响。**但「必需」在运行时无强制**，与「有真实调用方」的表态不完全一致 | 登记；建议在方案里写清「未传即视为不接线」的语义，或改为显式 `required()` 断言 |
| N-04 | SR-M2-06 断言测点 | 方案要求「`checksBeforeObserver < 4`」，但二审脚本 C 的 `checksBeforeObserver`（L693）是在 `await pending` **之后**取的，恒为 4；要断言「观察时已跑几条」需在 observer 回调里另行记录。测点未定义，非逻辑错误 | 登记；编码时明确变量与采样时刻 |
| N-05 | R1-04 属范围裁定 | 「不延后 M4」涉及 §5.1 端点表与批次边界，按 AGENTS §4 属主控决策；方案以 `[选择]` 登记，本席不代为主控确认 | 登记；交主控确认 |
| N-06 | 启动 `scan()` 与 presence 的先后未定 | 方案 L272「于 presence 之前/并列调用一次」并列两个选项 | 登记；编码前定一个 |
| N-07 | 非图片文件在 `taken` 命中时会被改名（既有缺陷，非本方案引入） | `renamer.js:42—45`：`to === null` 时 `to = e.name`，随后仍参与 `taken` 去重；若目标目录已有同名元数据文件，`_name_history.md` 会被改成 `_name_history-1.md`，与 GM-007「其他文件不动」不符。当前无测试覆盖该组合，二审未列为本轮 7 项 | 登记；不属本轮阻断，但建议随 B-01 的 `filePlan` 收口一并考虑（不新增范围） |
| N-08 | 方案 §0.2 的哈希绑定口径说明 | 方案自称首轮误用 SHA1 后改 SHA-256，6/6 MATCH；本轮实测 5 份点名文件全等，口径无误 | 登记 |
| N-09 | `npm test` 计数预期 | 方案写「期望 `pass ≥ 132`」；本轮基线实测 132/132。新增 7 组断言后应上升，不作为阈值 | 登记 |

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
| 1 | **不成立** | B-01：目标目录自身合并会把正确文件改成 `-1`，第二轮退化为 unattributed，方案自有的「闭环」断言不成立；B-02：合法 `-N` 结尾画师名被判 unattributed，功能倒退；B-04：F04 持续同步的断言在未定周期下不可执行；B-07：闭环验证程序本身不可运行。规则虽逐条给了落点，但「可验证」不成立 |
| 2 | **成立** | 改动集中在既有 8 个产品文件；`identity/routes.js:4—13` 无 library import，`library→identity` 单向保持（`construction-plan.md:192,195`）；S1—S6 六条接缝均有真实调用方；领域测试可用内存 SQLite + 临时目录 + 注入 `fsOps`/`schedule`。**但** B-04 的默认真实定时器使「领域可脱离真实定时器」在执行层打折——记为成立但带保留 |
| 3 | **不成立** | B-06：`pending()` 无参恒 `null` 是方案自认的兼容层，违反「不用兼容层」；B-05：`targetConflict` 在清单与执行循环两处判定，同一事实两处表示，方案第 5 项表态自相矛盾；B-04：重复任务的生命周期没有唯一归属 |
| 4 | **不成立** | B-05：`claimedTargets` 被描述为「清单已保证、只防陈旧 plan」，而真实调用路径（`routes.js:68` 直取 `body.plan`）恰恰没有该保证 —— 要么它是必需校验（则理由失实），要么它是为「以后可能」写的回退（则违反本条）；B-03：合并分支对「目标目录属谁」不做判定，等于把不存在的保证当前提；B-06：无观测能力的公开访问器 |
| 5 | **不成立** | B-01/B-02：命名契约的「冲突后缀」同时承载「生成」与「识别」两种语义且未消歧，一个事实两处相反解释；B-05：「目标是否被占用」在执行器与清单两处判定；B-04：改同步时机牵动 3 个文件且与 §11 影响面行冲突 |

五项未同时成立 → **FAIL**。阻断项不因方案自述的「方案层成立」而豁免；`[选择]` 标注本身合规，不因取法错误而否定其登记形式。

---

## 附：审核范围与未核验项

**已核（实读全文/实读源码）**
- 待审方案全文（579 行，68568 B）；二审 §7（L1166—1276）与 §5.4（L591—731）、§5.5（L733—799）脚本与输出。
- 源码：`library/renamer.js`、`library/naming.js`、`library/scanner.js`、`library/presence.js`、`library/repair.js`、`library/routes.js`、`library/removal.js`、`library/repository.js`、`main.js`、`identity/routes.js`、`identity/names.js`、`identity/binding.js:160—281`、`identity/repository.js:1—70,150—165`、`db.js:24—40`、`db/migrations/004_library.sql`。
- 测试：`tests/integration/library/{_fixture,renamer,scanner,presence}.test.js`、`routes.test.js`（repair 段）、`removal.test.js:93—97`、`identity/routes.test.js`（PATCH 段）。
- 02 原件：`GM_F02.json` 全 29 条实读（GM-006/007/008/063/079/080/252/289/291/292/293 逐字）；`G_CURRENT_EFFECTIVE_CLEAN.json[496]` 全 4 段实读。
- `construction-plan.md` §3.1（L188—195）、§3.2（L201—205）、§3.3（L207—212）、§5.1（L279）、§11（L679—700）。
- 自跑：三校验 + 全量 `node --test`（132/132）+ 5 份哈希 + 独立探针 P1—P5。

**未核验（明确声明，不作为结论依据）**
1. `fill.json` notes[3] 中 A/B/C 三个既有 `[选择]` 的逐字原文未读；「未改选」依据方案自述与「未提出替代取法」推定，未逐字比对。
2. `rule-table.md` 的 loc/plan 列未逐行回读（363663 B）；本报告对「规则落点」的判定只基于 02 原件与 §7 序号引用的一致性，未做 196 条逐条映射复核——本项审核对象是整改方案，不是 B03 全量对照表。
3. `artifacts/B03/snapshots/m01-closed/` 未比对；「M0/M1 零重写」仅按方案声明与 `m01-tree.txt` 未变的哈希推定。
4. 方案 §0.2 所称「10 个源码文件 SHA-256 与 `m02-tree.txt` 10/10 MATCH」未逐份复算（本轮只复算 5 份点名文件 + 实读源码内容与行号）。
5. 未运行整改后的候选（本轮零改动，无可运行对象）；B-01/B-02 的证据来自源码推演 + `naming.js` 实跑探针，不是对整改产物的实测。
6. 二审报告 §5.2 脚本 A、§5.6 脚本 N 未逐行回读（与本轮 7 项无直接对应）。

**结论限定语**：本报告为**一审层 FAIL**，`FIRST_REVIEW_FAIL`。一审 PASS 亦只是资格线；本轮 FAIL，主控不得据此提交二审。阻断项 B-01—B-07 的整改须由主控重新派单，并按 AGENTS §5「内容层」重走完整一审 + 二审。
