# B03 / M2 整改方案 r2（针对 r1 一审 7 项阻断的最小修订）

> 本文只出方案，不写产品代码。r2 是 `remediation-plan-m02-r1.md` 的**最小 delta**：只修 r1 一审 `FIRST_REVIEW_FAIL` 的 B-01—B-07 七项，不得重写已一审通过的部分。方案不重述规则原文：判据一律回 `02_现行规则原件_已修正/`（GM_F02.json、G_CURRENT_EFFECTIVE_CLEAN.json 等），逐条落点引用 `artifacts/B03/rule-table.md` 的 `loc`/`plan` 列与 `artifacts/B03/construction-plan.md` §7 序号 150—178。凡原件未写的落地方式均标 `[选择]`（见 §3），`[选择]` 是落地方式登记，**不作为通过条件**；通过条件只有 02 原件与下列五项。

## 0. 绑定表 + 与 r1 的覆盖关系

### 0.1 判据（项目最高要求，五项原文照抄）

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

五项同时成立才 PASS；不以「功能对」换「结构烂」，也不以「结构好」补「功能缺」。

### 0.2 绑定校验结果（开工第一步，实测）

测量方式：PowerShell `[System.Security.Cryptography::SHA256]::ComputeHash` + `[System.IO.File]::ReadAllBytes().Length`（口径：`construction-report-m01-r1.md`「路径｜字节｜SHA256 全值」）。本席对派单点名的 4 份文件实算，**4/4 全等 → 未触发 STOP / BLOCKED**。

| 文件 | 字节（期望 / 实算） | SHA-256（期望 = 实算） | 结果 |
|---|---:|---|---|
| `artifacts/B03/remediation-plan-m02-r1.md`（待修订） | 68568 / 68568 | `BE57DA66BCA549155AFC8F84723DB38EE5E5278E066891A02F083C3B46EF3BBA` | **MATCH** |
| `artifacts/B03/remediation-plan-m02-first-review-r1.md`（7 项阻断唯一问题源） | 38354 / 38354 | `4D593E37C01D0837F30D7FEF32DFF3281654982A3F9C2F8FD87432DA9B8B7C14` | **MATCH** |
| `artifacts/B03/code-second-review-m02-r1.md`（事实源） | 116476 / 116476 | `BCFE1058234EA681E1EA3E1F683DE59ED190CF6F822B29AB2FA77CA3255D0AF1` | **MATCH** |
| `artifacts/B03/construction-plan.md`（施工方案） | 59964 / 59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | **MATCH** |

补充实测（本席实跑，供 §4 处置依据）：`node --version` = `v24.21.0`；无 `--experimental-vm-modules` 时 `vm.SourceTextModule === undefined`，带该标志时为 `function`。这是 §4 探针处置的事实依据，不是新增判据。

**已实读核对的源码/迁移/测试**（本方案所有 `file:line` 均据此）：`src/server/library/{naming,renamer,scanner,presence,repair,routes,repository,removal}.js`、`src/server/main.js`、`src/server/identity/routes.js`、`src/server/db/migrations/{004_library,005_library_columns}.sql`、`tests/integration/library/{_fixture,renamer,removal,presence,scanner,routes}.test.js`、`tests/unit/library/{naming,domain-boundary}.test.js`、`tests/integration/identity/routes.test.js`。

### 0.3 与 r1 的覆盖关系表（哪节被替换、哪节保留）

| r1 节 | r2 处置 | 说明 |
|---|---|---|
| §0.1 五项判据 | **原样保留** | 逐字照抄，见 §0.1 |
| §0.2 绑定校验结果 | **替换** | r2 重算 4 份点名文件（§0.2）；r1 的 6 份口径不改其结论 |
| §1 `SR-M2-01`（单一 rollback） | **原样保留，逐字不重写** | 一审主改法成立（N-01/N-02 仅登记）；r2 不改其一字，文件落点仍 `renamer.js:65—101` |
| §1 `SR-M2-02` 主体（Map 隔离、闭包绑定 artistId） | **原样保留** | 仅删 `pending()` 无参兼容句（B-06） |
| §1 `SR-M2-02` `pending()` 无参兼容 + 返回面 | **替换** | B-06；`pending(artistId)` + 同步 3 处调用点 |
| §1 `SR-M2-03` 第 1 点（可处理图片 / `.txt`） | **原样保留** | 一审判「成立」；`isImageFileName` 门槛、`IMAGE_NAME` 与 `IMAGE_EXT` 同源不改 |
| §1 `SR-M2-03` 第 2 点（`knownArtistNames` 来源/本地名展开） | **原样保留** | 一审判「成立」；唯一展开函数与其返回值不改 |
| §1 `SR-M2-03` 第 3 点（无条件 `splitCollision` 拆 `-N`） | **替换** | B-02；改为上下文消歧，见 §1 B-02 |
| §1 `SR-M2-03` 第 4 点（目标目录删 `continue` 后仍用 `filePlan`） | **替换** | B-01；「原名不变则不移动」判定前移到 `taken` 校验之前 |
| §1 `SR-M2-03` 回归断言中含 `unattributed`/`New-1` 的 4 条 | **替换** | 按 §1 B-01/B-02 应然断言改写 |
| §1 `SR-M2-04` 第 1 点（`syncFolders`/`scanFiles`/`scan` 抽取） | **原样保留** | 一审判「两时机分离方向正确」；伪码主体不改 |
| §1 `SR-M2-04` 第 2 点（`scheduleRecurring` 默认 `setInterval`+`unref`）、第 3 点（启动 scan 先后未定）、§11 影响面行 | **替换** | B-04；周期取值、生命周期、§11 更新口径、N-06 定序 |
| §1 `SR-M2-04` 第 4 点（rescan 仍调 `scan()`） | **原样保留** | 不变 |
| §1 `SR-M2-05` 接线 S1/S2/S3（组合根注入回调、PATCH 编排、`syncArtistFolderName` 骨架） | **原样保留** | 一审判「接线语义成立」；`no_folder`/`already_current`/`result.standardName` 判定不改 |
| §1 `SR-M2-05` `syncArtistFolderName` 中「目标目录已存在即 merge」分支 | **替换** | B-03；合并前归属校验 + 失败/重试语义 |
| §1 `SR-M2-06`（逐条让出） | **原样保留，逐字不重写** | 一审主改法成立；`presence.js:19—45` 改法与断言不改 |
| §1 `SR-M2-07` 第 1 点（`buildRepairPlan` 清单内重复标记） | **替换（撤销该标记）** | B-05；重复目标判定落到执行器为唯一权威 |
| §1 `SR-M2-07` 第 2 点（`claimedTargets` 在移动循环兜底）、第 3 点（`recovered` 取「如实登记」占位、形状未定） | **替换** | B-05；预扫唯一权威 + 完整 `recovered` 形状 + 逐项容错 |
| §1 `SR-M2-07` 第 4 点（`routes.js` 不改） | **原样保留** | 端点与 handler 不动 |
| §2 接缝表 S1 / S2 / S4 | **原样保留** | 一审判「成立」；S1「必需」语义按 N-03 澄清（§2 增量注），不改登记 |
| §2 接缝表 S3 / S5 / S6 | **主体保留 + 显式标注内部语义修订** | S3 内部按 B-03、S5/S6 内部按 B-04；登记形式（谁→谁、方向）不变，见 §2 |
| §3 `[选择]` R1-03 / R1-04 / R1-06 | **原样保留** | 不修订、不改选 |
| §3 `[选择]` R1-01 / R1-02 / R1-05 / R1-07 取法 | **局部修订取法（非新增项）** | 见 §3 附注与 §1 对应项；主体（接线落点、两时机分离、naming.js 单一权威、Map 容器）不变 |
| §3 `[选择]` 新增项 | **新增 6 项 R2-01—R2-06** | 与派单 6 个设计问题一一对应（§3 映射表）；A/B/C 与 §10 十二项、D1—D3 不改选 |
| §4 第 1—7 步、第 9 步 | **原样保留** | 施工顺序、依赖、候选重出与回审口径不变 |
| §4 第 8 步「重跑探针、仅追加断言」 | **替换** | B-07；见 §4 专项 |
| §5 不改清单 9 条 | **原样保留** | 逐字不改，见 §5 |
| §6 预期候选变化 | **替换** | 按 r2 更新，见 §6 |
| §7 五项表态 | **替换** | 按 r2 重表态，见 §7 |

---

## 1. 七项修订（逐项）

> 每项结构：一审阻断原文要点 → 修订后改法 `file:line` + 关键形态 → 推演 → 第 2—5 项逐条 → 回归断言。
> 七项共用一条总纪律：**同一业务规则只有一个权威实现**（第 3 项）。B-01/B-02 共用 `-N` 消歧规则（在 `naming.js` 一处）；B-05 的「重复目标」只由执行器判定；B-04 的「目录层持续同步」只由 `syncFolders()` 实现、`main.js` 只持有一个定时器。

### B-01（SR-M2-03 第 4 点）：删 `continue` 后目标目录自身被自我去重

**一审阻断原文要点**（`first-review-r1.md` §7 B-01）：删 `renamer.js:185` 的 `continue` 后，`mergeArtistFolders` 的 `taken` 已按 `renamer.js:178—180` 预置目标目录全部文件名；`filePlan` 在 `renamer.js:45` 无条件 `if (taken.has(to)) to = dedupeName(to, taken)`，使已正确命名的 `123 p0 New.jpg` 被自我去重成 `123 p0 New-1.jpg`（探针 P1），二次合并再成 `123 p0 New-1-1.jpg`；`parseImageName` 剥 `-N` 后目录 `New-1` 从已登记退化为 unattributed。且与 `dedupeName` 对 `-1` 再加 `-1` 不互逆。

**修订后改法（file:line + 关键形态）**（`[选择] R2-06` 自去重；`-N` 消歧规则见 `[选择] R2-05`，与 B-02 共用）

1. `src/server/library/renamer.js:34—54` `filePlan`：**「原名不变则不移动」的判定发生在 `taken` 校验之前**。对每个条目先算 `to`，若 `to === e.name`，则该项是 no-op：只把 `to` 加入 `taken` 占位（防止其它文件占用该名），**绝不进入 `taken.has(to)` 去重**，并把 `{ from: e.name, to: e.name }` 入 plan 交调用方决定。仅当 `to !== e.name` 时才走既有 `taken.has(to) → dedupeName` 与 `taken.add(to)`。
   ```js
   // renamer.js:38—47 改后形态（关键分支完整）
   for (const e of entries) {
     if (isRotationSidecar(e.name)) continue;
     const parsed = parseImageName(e.name);                 // 无上下文调用：只取「是否可处理图片」
     let to = parsed ? replaceArtistName(e.name, { oldNames, standardName }) : null;
     if (to === null) to = e.name;                          // 非图片 / 画师名非已知旧名 / 已是标准名
     if (to === e.name) {                                   // 原名不变：先判定，不查 taken、不去重
       taken.add(to);
       plan.push({ from: e.name, to });
     } else {
       if (taken.has(to)) to = dedupeName(to, taken);        // 仅改名项才参与冲突去重
       taken.add(to);
       plan.push({ from: e.name, to });
     }
     if (present.has(rotationSidecarOf(e.name))) {
       const sidecarTo = dedupeName(rotationSidecarOf(to), taken);
       taken.add(sidecarTo);
       plan.push({ from: rotationSidecarOf(e.name), to: sidecarTo });
     }
   }
   ```
   注：`parseImageName(e.name)` 此处为**无上下文调用**（B-02 消歧规则：空已知名集合不拆任何 `-N`），只作布尔用；真正的画师名替换由 `replaceArtistName` 内部带上下文完成（B-02）。`taken.add(to)` 对 no-op 项可能重复加入同一名，`Set` 幂等，不是第二套判定。

2. `src/server/library/renamer.js:184—192` `mergeArtistFolders`：删 `:185` 的 `continue` 后，**仅跳过「目标目录自身 + 文件名不变」的项**（`from === to && folder === targetName` 意味着 `srcDir === targetDir`，`renameSync(x, x)` 无意义）；目标目录自身 `from !== to` 的**原地改名**照常入 `allMoves`/`relUpdates`（两者路径均为 `targetName/...`）；非目标来源目录的所有项（含 `from === to`，是跨目录的真实搬移）一律入列。
   ```js
   // renamer.js:184—192 改后形态
   for (const folder of sourceFolders) {
     const srcDir = path.join(root(), folder);
     const isSelf = folder === targetName;
     const plan = filePlan(fsOps, srcDir, { standardName, oldNames, taken });
     for (const p of plan) {
       if (isSelf && p.from === p.to) continue;             // 仅跳过目标目录内的原地无变化项
       allMoves.push({ from: path.join(srcDir, p.from), to: path.join(targetDir, p.to) });
       relUpdates.push({ oldRel: `${folder}/${p.from}`, newRel: `${targetName}/${p.to}` });
     }
   }
   ```
   `isTargetSource`、`createdTarget`、`taken` 预置（`:176—180`）、`moveAll`、空源目录 `rmdir`（`:195—199`）、`repo.transaction`（`:200—206`）、catch（`:208—213`）**均不改**。

**推演（四类样例，B-01/B-02 共用消歧规则；本表在 B-01 给出一次，B-02 引用不重复）**

消歧规则（B-02 定稿，`naming.js` 唯一权威）：`resolveArtistToken(token, knownNames)` —— ① 若 `knownNames.has(token)` 为真，整个 token 是画师名，`collision=''`；② 否则若 token 尾部匹配 `/-(\d+)$/` 且去掉后的 `base` 命中 `knownNames`，则 `{ artist: base, collision: '-N' }`；③ 否则整个 token 是画师名，`collision=''`。`scanner` 传入 `new Set([folder.rel_path])`，`replaceArtistName` 传入 `knownArtistNames(oldNames, standardName)`。

| 样例 | 输入（目录 / 文件 / 操作） | 旧候选（缺陷） | r2 推演结果 |
|---|---|---|---|
| ① `New-1` 作为冲突后缀 | 目录 `New`；`123 p0 New.jpg` 与 `456 p0 New.jpg` 合并后又来一项，产生 `123 p0 New-1.jpg`；`scan()` | `parsed.artist='New-1'` → unattributed；二次合并成 `New-1-1` | `resolveArtistToken('New-1', {'New'})` → `{artist:'New', collision:'-1'}`；`scanner.js:30` `'New'==='New'` → 已归属；`mergeArtistFolders` 再跑一次 `123 p0 New.jpg`/`456 p0 New.jpg` 为 no-op（先判 `to===e.name`，不查 `taken`）→ 文件名集合不变，无 `-1`、无 `-1-1` |
| ② `foo-1` 作为真画师名 | 目录 `foo-1`；`123 p0 foo-1.jpg`；`scan()` | `splitCollision('foo-1')` → `base='foo'` → `'foo' !== 'foo-1'` → unattributed（B-02 功能倒退） | `resolveArtistToken('foo-1', {'foo-1'})` 完整命中 → `{artist:'foo-1', collision:''}` → `'foo-1'==='foo-1'` → `owned=1`，unattributed 不含它 |
| ③ 连续两次改名 | 目录 `New` 含 `123 p0 New-1.jpg`；`New → Next → Another` | 第二次成 `123 p0 New-1-1.jpg`，退化为 unattributed | 第一次 `resolveArtistToken('New-1', {'New','Next'})` → `{artist:'New', collision:'-1'}` → `123 p0 Next-1.jpg`；第二次 `resolveArtistToken('Next-1', {'New','Next','Another'})` → `{artist:'Next', collision:'-1'}` → `123 p0 Another-1.jpg`。全程单一 `-1`，无 `-1-1`，每轮 `scan()` 均归属 |
| ④ 目录名与文件名不一致 | (a) 目录 `New`、文件 `123 p0 Other.jpg`；(b) 目录 `New`、文件 `123 p0 Baz-1.jpg`；(c) 目录 `foo-1`、文件 `123 p0 New-1.jpg` | (b)(c) 曾被无条件拆 `-N` 后误判 | (a) `resolveArtistToken('Other', {'New'})` → `'Other'`，`!== 'New'` → unattributed（GM-063 不可靠匹配不登记）；(b) `base='Baz'` 不在 `{'New'}` → 整 token `Baz-1` → unattributed，不静默归属；(c) `base='New'` 不在 `{'foo-1'}` → 整 token `New-1` → unattributed。三种不一致都如实进人工核对清单，不被消歧规则吞掉 |

目标目录自身参与合并（B-01 主链，探针 P1）：`taken = {'123 p0 New.jpg','456 p0 New.jpg'}`（`:178—180` 预置）；`filePlan(New, standardName:'New')` 两文件 `replaceArtistName` 均返回 `null`（`artist===localName`）→ `to === e.name` → no-op 只占位，`mergeArtistFolders` 见 `isSelf && from===to` 跳过 → **零移动、零改名、无 `-1`**。同目录另有 `123 p0 Old.jpg`（`oldNames` 含 `Old`）→ `to='123 p0 New.jpg' !== e.name` → `taken.has` 为真 → `dedupeName` 得 `123 p0 New-1.jpg` → 作为真实改名项入列。**两分支互斥且都正确**。附带消除 N-07：非图片元数据文件 `to===e.name` 同样先判 no-op，不再被 `taken.has` 改成 `_name_history-1.md`（不改范围、不新增断言之外的机制）。

**第 2—5 项逐条**：第 2 项——改法全在 `renamer.js` 既有 `filePlan`/`mergeArtistFolders` 内，命名事实仍只在 `naming.js`，依赖单向不变；第 3 项——「原名不变」判定与「冲突去重」仍是 `filePlan` 一处权威，不新增清洗层/旁路/第二套 plan；第 4 项——`to===e.name` 对应目标目录自身已正确命名这一**复现真实输入**（P1），`isSelf && from===to` 对应 `srcDir===targetDir` 的真实几何，不是不可达分支、不是为以后可能写回退；第 5 项——`dedupeName`/`parseImageName`/`replaceArtistName` 三处经 B-02 的单一 `-N` 文法互逆，「是否改名」这一事实只在 `to!==e.name` 表示一次，改后缀形态只动 `naming.js`。

**回归断言**（替换 r1 §1 SR-M2-03 的 F03_COLLISION/F03_TARGET_SOURCE 两条）：落 `tests/integration/library/renamer.test.js` + `tests/unit/library/naming.test.js`。
- 幂等：同一 `sourceFolders`（含目标目录自身）连续 `mergeArtistFolders` 两次，第二次后 `fs.readdirSync(targetDir).sort()` 与第一次**完全相同**，且不含任何 `-1-1` 形态名。
- `taken` 自去重：目标目录预置 `123 p0 New.jpg`、`456 p0 New.jpg`、`123 p0 Old.jpg` 后合并，`ok===true`，`456 p0 New.jpg` **保持原名**（r1 未断言此项），`123 p0 Old.jpg` 按 `oldNames` 完成命名。
- `isTargetSource===true` 时 `ok===true`，`123 p0 Old.jpg` 已按 `oldNames` 处理，不报「处理了却跳过」。
- 合并后 `scan()` 的 `unattributed` 为空；`local_file.rel_path` 与目录名一致；文件 SHA256 集合不变。

### B-02（SR-M2-03 第 3 点）：`/-（\d+)$/` 把合法 `-N` 画师名误拆

**一审阻断原文要点**（§7 B-02）：r1 的 `splitCollision` 无条件把 `foo-1` 拆成 `base='foo'`，使 `scanner.js:30` 的 `parsed.artist === folder.rel_path` 判为 unattributed，已归属图片退化为未归属（功能倒退，违反 GM-063）；`dedupeName` 本就以 `-N` 产名，语法不可区分，必须靠「base 是否等于目录名/标准名」消歧，方案未给。

**修订后改法（file:line + 关键形态）**（`[选择] R2-05`）：全在 `src/server/library/naming.js`，撤销 r1 第 3 点的「无条件 `splitCollision` + `parseImageName` 恒拆 `-N`」，改为**上下文消歧**。

```js
// naming.js：冲突后缀唯一文法（唯一权威；dedupeName 产出、resolveArtistToken 解译）
const COLLISION = /-(\d+)$/;
const EMPTY_NAMES = new Set();

// 确定规则：完整命中已知名优先；否则仅当去掉尾部 -N 后的 base 命中已知名，才把 -N 解释为冲突后缀。
// 已知名一律是「本地形式」（文件名中的画师段是 592 映射后的本地名）。
function resolveArtistToken(token, knownNames) {
  if (knownNames.has(token)) return { artist: token, collision: '' };
  const m = COLLISION.exec(token);
  if (m) {
    const base = token.slice(0, -m[0].length);
    if (knownNames.has(base)) return { artist: base, collision: m[0] };
  }
  return { artist: token, collision: '' };
}

// r1 第 2 点原样保留：来源名 + 本地名一次展开（不改其返回形态）
function knownArtistNames(oldNames, standardName) {
  const set = new Set();
  for (const n of [...oldNames, standardName]) {
    set.add(String(n));
    set.add(toFolderName(n).localName);
  }
  return set;
}

// r1 第 1 点原样保留：先过 isImageFileName / 非 .rot；IMAGE_NAME 扩展名与 IMAGE_EXT 同源。
export function parseImageName(fileName, knownNames = EMPTY_NAMES) {
  if (isRotationSidecar(fileName) || !isImageFileName(fileName)) return null;
  const m = IMAGE_NAME.exec(fileName);
  if (!m) return null;
  const [, work, page, artistToken, ext] = m;
  const resolved = artistToken === undefined
    ? { artist: null, collision: '' }
    : resolveArtistToken(artistToken, knownNames);
  return {
    work,
    page: page === undefined ? null : Number(page),
    artist: resolved.artist,
    collision: resolved.collision,
    ext,
    stem: fileName.slice(0, -(ext.length + 1)),
  };
}

export function replaceArtistName(fileName, { oldNames = [], standardName }) {
  const known = knownArtistNames(oldNames, standardName);
  const { localName } = toFolderName(standardName);
  const parsed = parseImageName(fileName, known);          // 带上下文：消歧后得逻辑画师名 + collision
  if (!parsed) return null;                                // 非图片 / 不可解析 → 不动
  if (parsed.artist === null) return `${parsed.stem} ${localName}.${parsed.ext}`;
  if (!known.has(parsed.artist)) return null;              // 画师名非已知旧名 → 不动
  if (parsed.artist === localName) return null;            // 已是标准名（含带 -N 者）→ 不动，collision 一并保留
  const head = `${parsed.work}${parsed.page !== null ? ` p${parsed.page}` : ''}`;
  return `${head} ${localName}${parsed.collision}.${parsed.ext}`;
}

// dedupeName 不改：仍只在 stem 末尾追加 -N，与 COLLISION 互逆。
```

`src/server/library/scanner.js:22` 一处改动：`const parsed = parseImageName(name, new Set([folder.rel_path]));`；`:29—30` 的 `parsed.artist === folder.rel_path` 判据**不改**。r1 第 1 点「scanner.js:22—40 不改其逻辑」在此仅因 `parseImageName` 新增第二实参而调整调用行，比较逻辑与 `unattributed` 分支一字不动。

三处互逆（补一条纯函数断言）：`dedupeName('123 p0 New.jpg', new Set(['123 p0 New.jpg'])) === '123 p0 New-1.jpg'`；`parseImageName('123 p0 New-1.jpg', new Set(['New']))` 得 `artist='New'`、`collision='-1'`；`replaceArtistName('123 p0 New-1.jpg', { oldNames:['New'], standardName:'Next' }) === '123 p0 Next-1.jpg'`；`parseImageName('123 p0 Next-1.jpg', new Set(['Next']))` 得 `artist='Next'`、`collision='-1'`。生成 → 识别 → 替换 → 再识别形成闭环，无第二套 `-N` 解释。

**推演**：四类样例结果见 §1 B-01 的表（消歧规则为两项共用，不重复表示）。补充两条边界推演：
- 画师名本身以 `-1` 结尾且发生真实冲突：目录 `foo-1`，`dedupeName` 产出 `123 p0 foo-1-1.jpg`；`resolveArtistToken('foo-1-1', {'foo-1'})`：完整未命中，`COLLISION` 命中尾部 `-1`，`base='foo-1'` 命中 → `{artist:'foo-1', collision:'-1'}` → 归属正确，画师全名 `foo-1` 未被削成 `foo`。
- 别名歧义：已知名同时含 `foo` 与 `foo-1`，文件 `123 p0 foo-1.jpg` → 规则①完整命中 `foo-1` 优先 → 整 token 是画师名，不拆；`replaceArtistName` 可整体替换，不丢 `-1` 语义。

**第 2—5 项逐条**：第 2 项——`-N` 文法、消歧、已知名展开全在 `naming.js`，`scanner`/`renamer` 只调用，领域可脱离 UI 用纯函数测；第 3 项——`COLLISION` 一处文法，`dedupeName` 生成、`resolveArtistToken` 解译、`replaceArtistName` 保留，不建清洗层、不在 scanner 后另加旁路；第 4 项——三条分支（完整命中 / base 命中 / 都不命中）分别对应样例 ②、①、④ 的真实输入，`artist===localName → null` 对应「已是标准名」真实状态，均为可达分支；`EMPTY_NAMES` 默认使无上下文调用不拆任何 `-N`，不是为以后可能写回退，而是「解析语法」与「按目录消歧」两种职责的明确分界；第 5 项——「`-N` 是冲突后缀还是画师名」这一事实只在 `resolveArtistToken` 判定一次，已知名集合只在 `knownArtistNames` 展开一次，改后缀形态只动 `naming.js`。

**回归断言**（替换 r1 §1 SR-M2-03 中含 `parseImageName('123 p0 New-1.jpg').artist==='New'` 的免上下文断言）：落 `tests/unit/library/naming.test.js`。
- 纯函数互逆链（见上）四条断言齐备；`parseImageName('123 p0 New-1.jpg')`（无上下文）返回 `artist='New-1'`、`collision=''`（不误拆）；`parseImageName('123 p0 foo-1.jpg', new Set(['foo-1']))` 返回 `artist='foo-1'`、`collision=''`。
- `foo-1` 真画师名：目录 `foo-1` + `123 p0 foo-1.jpg` 经 `scan()` 后 `repo.listFiles(id)` 含该图且 `owned=1`，`unattributed` 不含它（B-02 功能倒退的直接反断言）。
- B-01 表样例 ①③④ 的 `scan()` 归属结果各一条断言；`toFolderName('A:B').sourceName==='A:B'`、`localName==='A_B'` 仍成立（r1 F03_ILLEGAL_MAP 保留）。
- 既有 `naming.test.js:31—91` 全部保留不动：`replaceArtistName('99999 p0 别的画师.jpg', ...)` 仍 `null`（`known` 不含它）、`144510338 p0 标准名.jpg` 仍 `null`、`144510338 p0.jpg` 仍追加、`_name_history.md` 仍 `null`、`乱码.jpg` 仍 `null`、`isImageFileName('456 A.txt')===false` 仍成立。

### B-03（SR-M2-05）：目标目录已存在即合并，不校验归属

**一审阻断原文要点**（§7 B-03）：`004_library.sql:5—7` 的 `artist_folder` 仅 `artist_id` 主键，`rel_path` 由 `005_library_columns.sql:10` 追加且**无唯一约束**；A 的标准名 `X` 撞上 B 的既有目录 `X` 时，r1 的 `syncArtistFolderName` 直接 `mergeArtistFolders` 把 A 文件并入 B，`setFolderRelPath(A, X)` 与 B 行同 `rel_path`，`scanner.js:66 findFolderByRelPath` 只返一行（`repository.js:56` 用 `one()`），`removal.removeArtist` 按 `rel_path` 缺席误删；违反 GM-006/GM-008「同一画师」限定，且该分支未标 `[选择]`。

**修订后改法（file:line + 关键形态）**：`src/server/library/renamer.js` `syncArtistFolderName`（r1 §1 SR-M2-05 第 1 点，位置 `:216—221` 返回面新增函数）内，在 `existsSync(targetDir)` 分支加**合并前归属校验**；不新建失败机制，冲突时落回既有 `renameArtistFolder` 的 `target_folder_exists` 失败 + 待重试路径（`[选择] R2-01`）。

```js
// renamer.js syncArtistFolderName 改后形态（仅 existsSync 分支替换，其余 r1 原样）
if (fsOps.existsSync(path.join(root(), targetName))) {
  const owner = repo.findFolderByRelPath(targetName);       // library/repository.js:56 既有方法，非新公开面
  if (owner && owner.artist_id !== artistId) {
    // 跨画师同名目录：不合并。交回 renameArtistFolder → doRename:69 existsSync → target_folder_exists
    return renameArtistFolder({ artistId, standardName, oldNames });
  }
  return mergeArtistFolders({ artistId, sourceFolders: [folder.rel_path, targetName], standardName, oldNames });
}
return renameArtistFolder({ artistId, standardName, oldNames });
```

- `!owner`（盘上有目录、无任何画师登记）或 `owner.artist_id === artistId` → 合并安全：前者 `setFolderRelPath` 不会产生两行同 `rel_path`（B-03 的实质危害点），后者本就是 GM-006 授权的「同一画师多文件夹」。
- `owner && owner.artist_id !== artistId` → 走 `renameArtistFolder`：`doRename`（r1 SR-M2-01 已改造）在 `:69` 前置 `existsSync(newDir)` 抛 `target_folder_exists`，单一 catch 恢复现场后 `renameArtistFolder` 返回 `{ ok:false, continueOnOldDir:true, pending:true, error:'target_folder_exists' }`，并按 B-06 的 `Map<artistId, job>` 登记 `pendingByArtist`、排 `schedule(() => retryPendingRename(artistId))`。**身份域 PATCH 事务已 COMMIT，FS 失败不卷回**（r1 §1 SR-M2-05 第 2 点保持）。
- **重试语义**：`retryPendingRename(artistId)` 每次重新执行 `doRename`，重新校验 `existsSync(newDir)`；若他画师目录被移除/改名，下一次 `existsSync` 为假 → 正常 `renameArtistFolder` 成功；否则 `MAX_RENAME_RETRIES=3` 有界耗尽后 A 保持旧目录、**不产生跨画师合并、不产生两行同 `rel_path`**。不新建重试器、不改 `MAX_RENAME_RETRIES`。

**推演（3 类输入）**
| 输入 | `owner` | 行为 | 结果 |
|---|---|---|---|
| 目标名 `X` 目录存在、已登记给 A 本人（`artist_id===artistId`） | A | `mergeArtistFolders` | 同一画师多文件夹合并，GM-006 授权；`setFolderRelPath` 只更新 A 一行 |
| 目标名 `X` 目录存在、登记给 B（`artist_id!==artistId`） | B | 落回 `renameArtistFolder` → `target_folder_exists` | A 文件不动、A 行仍指旧 `rel_path`、B 行不受影响、`pendingByArtist.get(A)` 非空、3 次重试有界收敛；**无两行同 `rel_path`** |
| 目标名 `X` 目录存在但未登记 | `null` | `mergeArtistFolders` | 合并后 A 行指 `X`，库内无第二行 `rel_path='X'`；`findFolderByRelPath` 返唯一一行 |

**第 2—5 项逐条**：第 2 项——判定与失败路径全在 `renamer.js` 库域内，`repo.findFolderByRelPath` 是既有只读方法，不跨域、不引入 `identity → library` import；第 3 项——「合并前是否同画师」只在 `syncArtistFolderName` 一处判定，失败复用 `doRename` 既有 `target_folder_exists` 分支与 `Map` 重试，不新建失败/重试机制、不覆写仓储、不加唯一约束迁移（禁止后置迁移修缮基线）；第 4 项——`owner` 的三种取值对应上表三类真实输入（同名撞车是 PATCH 标准名来自任一平台名的真实输入，非构造），`!owner`/`owner.artist_id!==artistId` 均为可达分支；不对 `repo` 已保证的 `artist_id` 主键重复校验；第 5 项——「目录属谁」这一事实只在 `findFolderByRelPath` 取一次，冲突与不冲突共用同一 `syncArtistFolderName` 出口，改合并准入只动这一个分支。

**回归断言**（追加，落 `tests/integration/library/renamer.test.js`；PATCH 入口链落 `tests/integration/identity/routes.test.js`）：
- 两画师 A、B，B 已登记目录 `X`；A 的标准名经真实 PATCH 变为 `X` → `syncArtistFolderName` 返回 `ok:false, error:'target_folder_exists'`；A 目录与文件名不变、`repo.getFolder(A).rel_path !== 'X'`；`repo.listFolders()` 中 `rel_path==='X'` 的行**恰为 1 条且属 B**；`renamer.pending(A)` 非空。
- 清除 B 的 `X` 目录后 `sched.flush()` → A 重试成功、`rel_path==='X'`；再次核对 `rel_path==='X'` 仍恰 1 行。
- `!owner` 分支：预置未登记 `X` 目录 → PATCH 走 `mergeArtistFolders`，`isTargetSource`/`moved` 如实，目录与登记同步，库内 `X` 唯一。
- r1 §1 SR-M2-05 的 F05 入口断言（真实 POST/PATCH → 目录/文件/登记同步、`pending(id)===null`）原样保留。

### B-04（SR-M2-04）：周期未取值、真实定时器无生命周期、与 §11 影响面冲突

**一审阻断原文要点**（§7 B-04）：①周期无取值 → F04「观察窗口内」断言不可执行（脚本 C 固定 `setTimeout(...,100)`，周期 >100 ms 必失败，≤100 ms 则真实 tick 穿插异步用例）；②`createLibraryServices` 默认起真实 `setInterval`+`unref`，`_fixture.js:39—44` 每用例一个、`t.after`（`:49—52`）只 `db.close()` 不清定时器，`unref` 不阻回调，库关后触发 `syncFolders → pathConfig.status → repo.getConfig` 抛未捕获异常；③方案 §6 改 `scanner.js`+`routes.js`+`main.js` 三文件，与 `construction-plan.md:692`「扫描时机｜`library/scanner.js`｜连带 无」冲突。另 N-06：启动 `scan()` 与 presence 先后「之前/并列」未定。

**修订后改法（file:line + 关键形态）**（`[选择] R2-02`）

1. `src/server/library/scanner.js:45—86`（r1 第 1 点）**原样保留**：`syncFolders()`（目录层唯一权威、只读根目录直接子目录名）、`scanFiles()`、`scan() = syncFolders() + scanFiles()`、返回 `{ scan, syncFolders }`、`scan()` 对外字段不变、rescan 仍调 `scan()`。
2. `src/server/library/routes.js:15—23` `createLibraryServices`：**撤销 r1 的「默认 `setInterval`+`unref`」**，`scheduleRecurring` 为**无默认的注入协作**；不注入即不注册任何重复任务。返回面**不变**（仍 `{ repo, pathConfig, scanner, renamer, presence, removal }`，r1 的返回面约束保持）。
   ```js
   // routes.js createLibraryServices 装配末尾（关键形态）
   if (scheduleRecurring) scheduleRecurring(() => scanner.syncFolders());   // S6 唯一注册点
   return { repo, pathConfig, scanner, renamer, presence, removal };
   ```
   `createRenamer` 的 `schedule`（一次性重试用 `(fn)=>setTimeout(fn,0)`）与此处 `scheduleRecurring` 是**不同事实**：前者只在改名失败时排一次、由 `manualScheduler` 在测试内受控，后者是周期性目录协调；二者不合并、不互相替代。
3. `src/server/main.js`（组合根）：定义**唯一真实定时器**并**唯一持有其生命周期**（`[选择] R2-02`）；启动回调按数据依赖定序（消除 N-06）。
   ```js
   // main.js 关键形态（既有 health/createServer/listen 逻辑不改，仅按此为增量）
   const FOLDER_SYNC_INTERVAL_MS = 1000;            // [选择] R2-02：原件未给数值，非验收阈值
   let stopFolderSync = null;
   const scheduleRecurring = (tick) => {
     const handle = setInterval(tick, FOLDER_SYNC_INTERVAL_MS);
     handle.unref();                                 // 不挂住事件循环
     stopFolderSync = () => clearInterval(handle);  // 唯一 stop 句柄
     return stopFolderSync;
   };
   const library = createLibraryServices({ db, identityRepo: repo, config, scheduleRecurring });
   // ...createIdentityRoutes({ repo, onStandardNameChanged }) / createLibraryRoutes({ services: library }) 同 r1
   const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));
   server.on('close', () => { if (stopFolderSync) stopFolderSync(); });   // 唯一清理点
   server.listen(config.port, config.host, () => {
     console.log(`R275 访问地址: http://${config.host}:${config.port}/`);
     library.scanner.scan();                        // 启动全量（目录层 + 内部文件）
     library.presence.verifyPresence().catch((err) => console.error('presence check failed', err));
   });
   ```
   **N-06 定序依据（非新工程决定）**：`presence.verifyPresence()` 读 `repo.listAllFiles()`，须先由 `scan()` 登记文件才有可核查对象，故 `scan()` 必须在 presence **之前**；这是既有数据依赖的必然顺序，消除「之前/并列」两选项并列未定。
4. **受控 tick（不用真实等待）**：周期不参与任何测试计时。需要验证持续同步的断言在 `tests/integration/library/scanner.test.js` 内**自建夹具直调 `createLibraryServices`**（同二审 §5.4 `fixture()` 形态，不经 `libraryFixture`、不改 `_fixture.js`）：
   ```js
   const ticks = [];
   const scheduleRecurring = (cb) => { ticks.push(cb); return () => {}; };
   const services = createLibraryServices({ db, identityRepo, config: { libraryRoot: root }, scheduleRecurring });
   // 运行中无刷新新增第 2 个目录后：
   ticks.shift()();                                 // 手动触发一次受控 tick，零真实等待
   assert.equal(services.repo.countFolders(), 2);  // 同步可见
   ```
   组合根 `main.js` 的真实接线由**静态结构断言**覆盖（见下「回归断言」第 4 条），不经 VM 实跑（理由见 §4）。
5. **不碰 `_fixture.js` 的解法（不是权宜）**：`_fixture.js:39` 的 `createLibraryServices({db, identityRepo, config, schedule})` 不注入 `scheduleRecurring` → 按第 2 点**不注册任何定时器** → `t.after` 的 `db.close()` 之后不存在任何回调可触发，B-04② 的未捕获异常在根因上消失；`_fixture.js` 逐字节不动，且无需「显式注入并清理」的替代清理逻辑。真实定时器只存在于 `main.js`（生产组合根），测试夹具域内不存在。
6. **§11 影响面行更新口径**（B-04③）：`construction-plan.md:692` 现文为
   `| 扫描时机 | \`library/scanner.js\` | 无 |`
   r2 给出的**替换行**（编码席施工时落表，本方案不改在档字节）：
   `| 扫描时机（目录层持续协调触发、启动/刷新全量扫描） | \`library/scanner.js\`（\`syncFolders\`/\`scanFiles\`/\`scan\` 权威实现） | 组合根 \`main.js\`（启动 \`scan\`、\`scheduleRecurring\` 装配与定时器生命周期）、\`library/routes.js\`（\`scheduleRecurring\` 注入点） |`
   口径：该行是 `construction-plan.md` 在档文字变更，按 r1 §6 既有立场属**内容层**，随本轮整改候选一并按 AGENTS §5 回一审；`artifacts/B03/candidates/m02-tree.txt` 仍 60 项、0 新增/0 删除；r2 不预填任何哈希。§1 SR-M2-04 的「判据」引用同步改为按此更新口径回指（不再写「连带 无」），消除方案内部两种表述。

**推演（受控 tick 时序）**：启动 `scan()` → 盘上 1 目录登记 1、内部图片登记；运行中新增第 2 目录、不发任何请求 → `ticks` 里恰有 1 个 `syncFolders` 回调（装配时注册）→ `ticks.shift()()` 同步执行 → `countFolders()===2`，且新增目录的内部图片在该轮**未**登记（须到下一次 `scan()`），证明两时机不同；全程 `setTimeout(...,100)`/`observationMs` 不参与。生产路径：`main.js` 的 `setInterval` 每 1000 ms 触发同一 `syncFolders`，`unref` 不挂进程，`server 'close'` 时 `clearInterval`；库域测试路径：`scheduleRecurring` 未注入 → 零定时器 → 零回调。

**第 2—5 项逐条**：第 2 项——`syncFolders` 唯一实现仍在 `scanner.js`，触发时机由组合根/装配注入，库域不反向 import、可注入受控 tick 脱离真实定时器测试；第 3 项——目录层同步只有 `syncFolders()` 一处，被 `scan()` 与 `scheduleRecurring` 共同消费，不新建第二套扫描、不覆写路由、不靠后置迁移；第 4 项——`if (scheduleRecurring)` 的「不注入即不注册」不是兼容层：它是组合根职责的显式边界（测试装配本就不该拥有进程级定时器），`path_unavailable` 冻结是既有 577 真实分支；周期 1000 ms 不是性能门槛、不设数值验收断言；第 5 项——「目录层增删」与「内部文件增删」各一个触发点，改周期只动 `main.js` 一个常量，改文件识别只动 `naming.js`；§11 行一次更新到位，不再两处表述冲突。

**回归断言**（替换 r1 §1 SR-M2-04 的「观察窗口内」断言，落 `tests/integration/library/scanner.test.js`）：
- 启动全量：启动前盘上 1 目录 → `scan()` 后 `countFolders()===1` 且该目录图片被登记（直接调用 `scan()` 的行为断言）。
- 持续同步：受控 `scheduleRecurring` 注入后，运行中无请求新增第 2 目录 → `ticks.shift()()` 后 `countFolders()===2`；新增目录内部图片不在该轮登记，下一次 `scan()` 才登记（两时机不同）。
- `pathConfig.status().pathAvailable===false` → `syncFolders()` 返回 `frozen:true` 且不触发批量删除（577 既有行为，保留）。
- 静态组合根接线断言（替换 r1 的「VM 实跑未改写 main.js」）：读 `main.js` 源码，断言 listen 回调内 `scanner.scan()` 出现且位于 `verifyPresence()` 之前、`createLibraryServices` 实参含 `scheduleRecurring`、`setInterval`/`clearInterval`/`unref` 各出现、`server.on('close'` 出现；读 `routes.js` 断言 `scheduleRecurring(() => scanner.syncFolders())` 出现。理由与替代见 §4。
- `domain-boundary.test.js:28—33` 既有的「无 fs.watch」静态断言**原样保留、不改**；手动 `POST /api/library/rescan` 仍同时更新目录层与内部文件层；`scanner.test.js` 既有「每次主动 scan」用例保持。

### B-05（SR-M2-07）：伪码占位符、`claimedTargets` 行为未定义、「清单已保证」不成立

**一审阻断原文要点**（§7 B-05）：r1 L442 的「记录该源恢复失败，继续其余项」是注释占位、无累积变量，L447 的 `recovered` 取「如实登记」占位、形状未定义；`routes.js:64—77` handler 直取 `body?.plan`（`:68`），清单不只有 `buildRepairPlan` 一个来源，`item.targetConflict` 是客户端可传字段，故「清单已保证」不成立；`claimedTargets` 命中后错误码/是否进 catch 回滚未写；与 r1 §7 第 5 项表态「目标是否被占用由清单一次算出、不在执行循环另写一套判定」自相矛盾。

**修订后改法（file:line + 关键形态）**：`src/server/library/repair.js` 内**执行器是重复目标保护的唯一权威**；撤销 r1 第 1 点（`buildRepairPlan` 的清单内重复标记，`buildRepairPlan` 逐字回到现有形态：`targetConflict = !targetIsSafe(...)` 不动），撤销 r1 第 2 点移动循环里的 `claimedTargets` 兜底，改为 `applyRepairPlan` 的**预扫**（`[选择] R2-03`）；`routes.js` 第 4 点「不改」保持。

```js
// repair.js:54—101 applyRepairPlan 改后形态（关键分支完整，无占位符、无未定字段）
export function applyRepairPlan({ repo, root, plan, approved, fsOps = fs }) {
  if (approved !== true) return { applied: 0, reason: 'not_approved', operations: [] };
  const backupDir = path.join(path.dirname(root), `${path.basename(root)}_repair_backup`);
  const madeBackupDir = !fsOps.existsSync(backupDir);
  if (madeBackupDir) fsOps.mkdirSync(backupDir);
  const backups = [];   // { backupAbs, srcAbs, srcRelPath }
  const moves = [];     // { item, srcAbs, dstAbs }
  try {
    // 唯一权威：清单内重复目标在任何 FS 变更前判定；不信任客户端 targetConflict（routes.js:68 可传手写 plan）
    const claimedTargets = new Set();
    for (const item of plan.items) {
      if (claimedTargets.has(item.targetRelPath)) throw new Error('duplicate_target');
      claimedTargets.add(item.targetRelPath);
    }
    for (const item of plan.items) {                       // 既有第一循环：source/target/digest/备份
      if (!item.sourceExists) throw new Error('source_missing');
      if (item.targetConflict || !targetIsSafe(fsOps, root, item.targetRelPath)) throw new Error('target_unsafe');
      const srcAbs = path.join(root, item.sourceRelPath);
      if (sha256(fsOps, srcAbs) !== item.expectedDigest) throw new Error('source_digest_mismatch');
      const backupAbs = path.join(backupDir, `${backups.length}.bak`);
      fsOps.copyFileSync(srcAbs, backupAbs);
      backups.push({ backupAbs, srcAbs, srcRelPath: item.sourceRelPath });
    }
    for (const item of plan.items) {                       // 既有第二循环：移动 + 事后摘要校验
      const srcAbs = path.join(root, item.sourceRelPath);
      const dstAbs = path.join(root, item.targetRelPath);
      fsOps.mkdirSync(path.dirname(dstAbs), { recursive: true });
      fsOps.renameSync(srcAbs, dstAbs);
      moves.push({ item, srcAbs, dstAbs });
      if (sha256(fsOps, dstAbs) !== item.expectedDigest) throw new Error('post_move_digest_mismatch');
    }
    repo.transaction(() => {
      for (const m of moves) {
        for (const f of repo.listAllFiles()) {
          if (f.rel_path === m.item.sourceRelPath) repo.setFileRelPath(f.id, m.item.targetRelPath);
        }
      }
    });
    return { applied: moves.length, reason: 'applied', operations: moves.map((m) => m.item.targetRelPath) };
  } catch (err) {
    const restored = [];
    const failed = [];
    for (const m of [...moves].reverse()) {               // 逐项容错，不因 ENOENT 跳出
      if (!fsOps.existsSync(m.dstAbs)) continue;
      try { fsOps.renameSync(m.dstAbs, m.srcAbs); restored.push(m.item.targetRelPath); }
      catch (e) { failed.push({ relPath: m.item.targetRelPath, code: e.code ?? 'UNKNOWN' }); }
    }
    for (const b of backups) {                            // 其余已备份源一律恢复
      if (fsOps.existsSync(b.srcAbs)) continue;
      try { fsOps.copyFileSync(b.backupAbs, b.srcAbs); restored.push(b.srcRelPath); }
      catch (e) { failed.push({ relPath: b.srcRelPath, code: e.code ?? 'UNKNOWN' }); }
    }
    return { applied: 0, reason: err.message, operations: [],
             recovered: { restored, failed, backups: backups.length } };
  } finally {
    if (madeBackupDir && fsOps.existsSync(backupDir) && fsOps.readdirSync(backupDir).length === 0) {
      fsOps.rmdirSync(backupDir);
    }
  }
}
```

- **`claimedTargets` 命中行为**：错误码 `duplicate_target`（`[选择] R2-03`，与 `target_unsafe`＝盘上既存/越界 区分）；预扫在 `try` 内首段，**在任何 `copyFileSync`/`renameSync` 之前**抛 → **进 catch 回滚**；因此时 `moves=[]`、`backups=[]`，回滚为空操作，`finally` 清掉空备份目录；返回 `{ applied:0, reason:'duplicate_target', operations:[], recovered:{ restored:[], failed:[], backups:0 } }`。不抛异常穿透、不伪报 applied。
- **`recovered` 形状与语义**（`[选择] R2-03`）：仅在失败（catch）返回体出现；`{ restored: string[], failed: {relPath:string, code:string}[], backups: number }`。`restored` = 经逆移或从备份恢复后 `srcAbs` 确实存在的源相对路径（按出现顺序）；`failed` = 恢复动作抛错的 `{ relPath, code }`（`code` 取 `e.code`，非 Node 错误记 `'UNKNOWN'`，覆盖 F07 的 `ENOENT` 注入）；`backups` = 本次已建立的备份槽数，用于核对恢复是否覆盖全部备份。成功路径与 `not_approved` 路径**不含** `recovered`（无回滚发生，不放假字段）。
- **第 5 项表态矛盾消解**：「目标是否被盘上文件占用」由执行器第一循环的 `targetIsSafe(...)` 唯一权威重算（客户端 `item.targetConflict` 仅作保守信号，不作为依据——上层未保证该不变量，故重算不是重复校验）；「清单内重复目标」由 `claimedTargets` 预扫唯一权威判定。`buildRepairPlan` **不**计算重复、执行循环**不**再兜底，同一事实两处表示被消除。`routes.js:64—77` 一字不改。

**推演（手写 plan 经真实路由）**
| 输入 | 旧候选 | r2 结果 |
|---|---|---|
| 手写 plan 两项同 `B/same.jpg`（`targetConflict` 缺省/false、`expectedDigest` 任意）经 `POST /api/library/repair/:id/apply` | `planConflicts:[false,false]` → 覆盖 → UNIQUE → 逆移 ENOENT → `A/123 A.jpg` 缺失、记录仍 `present=1` | 预扫第二项命中 `claimedTargets` → `duplicate_target`，零文件操作；两源俱在、`B/same.jpg` 不存在、记录不变、无半写入孤立备份、`recovered` 如实为全 0/空 |
| F07_BACKUP：两项分目标、各自 `0.bak` 快照 | `first.applied=1`、`second.applied=1`、`0.bak` 由 first 变 second | 既有行为保持（`first.applied===1`、`second.applied===1`、`before==='first-snapshot'`、`after==='second-snapshot'`），r1 断言保留 |
| 单项手写 plan + 正确 `expectedDigest` 经真实路由 | — | `applied:1, reason:'applied'`，登记 `rel_path` 同步（证明保护未误伤正常路径） |

**第 2—5 项逐条**：第 2 项——改动全在 `repair.js` 库域执行器内，路由/仓储不变，领域可脱离 UI 用临时图库测；第 3 项——重复目标与既存目标保护、备份、恢复都只此一处权威，不新建修补执行器、不依赖后置迁移、不覆写路由；第 4 项——`claimedTargets` 预扫对应 `routes.js:68` 真实可传手写 plan 的输入（二审 §7 明令「当前真实路由支持输入的安全义务」），不是为未来接口加校验；`e.code ?? 'UNKNOWN'` 是对可注入 `fsOps` 边界错误形状的具体登记，不是不可达分支；`not_approved`/成功路径不放假 `recovered` 字段；第 5 项——「目标是否被占用」与「清单内是否重复」各一处判定且语义区分清楚，`recovered` 形状一处定义，改错误码只动一个字符串。

**回归断言**（替换 r1 §1 SR-M2-07 的 `targetConflict` 断言，落 `tests/integration/library/routes.test.js` 既有 repair 用例）：
- 手写 plan（两项同目标、`targetConflict` 缺省）经真实 `POST /api/library/repair/:id/apply`（`approved:true`）→ 返回 `applied:0, reason:'duplicate_target'`，`recovered` 形状与全 0/空值逐字段断言；`A/123 A.jpg`、`A/124 A.jpg` 均存在且内容分别为 `first-image`/`second-image`；`B/same.jpg` 不存在；`repo.listAllFiles()` 两条 `rel_path` 仍为 `A/...` 且 `present===1`；备份目录不含 `0.bak`/`1.bak` 半写入孤立备份。
- 手写 plan 单项 + 正确 `expectedDigest` 经真实路由 → `applied:1`、`operations` 含目标、`rel_path` 同步。
- 注入「事务 UNIQUE 失败 + 二次逆移 `ENOENT`」→ catch 不中断：`recovered.failed` 如实登记该 `{relPath, code:'ENOENT'}`，其余已备份源全部恢复，`records` 不出现指向缺失源文件的 `present=1`。
- F07_BACKUP 既有 4 条断言原样保留；`buildRepairPlan` 产物断言改为「`targetConflict` 仅由 `targetIsSafe` 得出」（不再断言重复项为 `true`）。

### B-06（SR-M2-02）：`pending()` 无参恒 `null` 使三条断言恒真

**一审阻断原文要点**（§7 B-06）：r1 `renamer.js` 返回面 `pending: (artistId) => { const j = artistId === undefined ? null : pendingByArtist.get(artistId); ... }`，并注「`pending()`（无参）仍返回 `null`，兼容 `renamer.test.js:179/195`、`removal.test.js:96`」。改成无参恒 `null` 后三条「无悬挂任务」断言在任何状态都通过（含 Map 内仍有 job），验证力归零；属第 3 项明令禁止的「兼容层」，且为第 4 项「无观测能力的公开面」。

**修订后改法（file:line + 关键形态）**：删去 `pending()` 的无参兼容形态与 r1 L160 的兼容说明；`Map` 隔离、`schedule` 闭包绑定 `artistId`、`retryPendingRename(artistId)`、`MAX_RENAME_RETRIES` 全部**原样保留**。

```js
// renamer.js:216—221 返回面（仅 pending 一行替换）
pending: (artistId) => {
  const j = pendingByArtist.get(artistId);
  return j ? { ...j } : null;
},
```

**同步 3 处调用点**（均已有 `artistId` 在作用域内，各 1 行）：
- `tests/integration/library/renamer.test.js:179` → `assert.equal(services.renamer.pending(artistId), null);`
- `tests/integration/library/renamer.test.js:195` → `assert.equal(services.renamer.pending(artistId), null, '收敛终止，无悬挂任务');`
- `tests/integration/library/removal.test.js:96` → `assert.equal(services.renamer.pending(a), null);`

探针/迁移断言中的 `pending()` 同步改为带参：`§5.3 脚本 B` L503 `renamer.pending()` → `renamer.pending(id)`、L521 `f.s.renamer.pending()` → `f.s.renamer.pending(a)`、`§5.4 脚本 C` L682 `f.s.renamer.pending()` → `f.s.renamer.pending(id)`（这些是迁入 `tests/` 后重写的断言，二审报告在档原文不动，见 §4）。r1 §1 SR-M2-01/SR-M2-02 的 `pending(artistId)`/`pending(A)`/`pending(B)` 断言本就带参，不动。

**推演**：A 改名失败后 `pendingByArtist.get(A)` 非空 → `pending(A)` 返回该 job（**可观测**）；B 改名成功 `delete(B)` → `pending(B)===null` 且 `pending(A)` 仍非空；移除 A 障碍执行原回调 → `delete(A)` → `pending(A)===null`。`renamer.test.js:179/195`、`removal.test.js:96` 三条断言现在只在「该画师确实无悬挂任务」时为真；Map 内仍有 A 的 job 时 `pending(A)` 非空，断言不再恒真。

**第 2—5 项逐条**：第 2 项——仍是 `renamer.js` 单文件内状态组织，依赖方向不变；第 3 项——删除的正是「兼容层」，待重试生命周期仍只 `Map` 一处权威；第 4 项——`pending(artistId)` 有真实调用方（3 处既有断言 + 本项回归断言），非无观测能力公开面，`!j` 分支对应 F02 真实输入；第 5 项——`pending` 的查询键与 `Map` 的键同为 `artistId`，一事一处表示；3 行改动不牵动别处。

**回归断言**：3 处既有断言改为带参后仍须通过；追加「A 失败、B 成功、A 障碍未解除」时 `pending(A)` 非空、`pending(B)===null`（B-06 验证力恢复的直接断言），落 `tests/integration/library/renamer.test.js` F02 用例。

### B-07（§4 第 8 步）：「重跑探针、仅追加断言」不可执行

**一审阻断原文要点**（§7 B-07）：§4 第 8 步「重跑 §5.2—§5.5 的 A/B/C/D/N 探针（不改写产品，仅追加 F01—F07 前缀的整改后应然断言）」不可执行——探针内嵌断言编码的是**缺陷行为**：脚本 C L657 `assert.equal(startupCount,0)`（整改后必为 1，第一块即抛，F05/F06/F07 同 `try` 内全不执行）、L670 `createIdentityRoutes({repo:f.identity})` 不传 `onStandardNameChanged` 会 TypeError、L694 `assert.equal(observerHadRun,false)`、脚本 D L781—783 `planConflicts` 全 false / `thrown.code==='ENOENT'` / `A/123 A.jpg` 不存在；脚本 B 的 `pending()` 无参同源 B-06。

**修订后改法（处置方式）**（`[选择] R2-04`）：见 §4 专项。总口径——**二审报告 `code-second-review-m02-r1.md` 与其 §5.2—§5.5 脚本/输出一字不改、不推翻**（§5 不改清单第 2 条）；「重跑探针、仅追加断言」整步**撤销**；7 项闭环由**迁入既有 `tests/` 文件、改写为「整改后应然」的断言**证明。B-07 本身不新增产品代码，只改 r1 §4 第 8 步与各回归断言的落点表述。

**推演 / 逐条断言处置**：见 §4 的完整反转表（旧断言 → 新断言 → 搬迁目标文件）。

**第 2—5 项逐条**：第 2 项——断言落在既有 6 个测试文件，产品/测试分层不变；第 3 项——不新建探针文件、不新建执行器、不以「追加断言」旁路掩盖旧断言，反转即改写为应然；第 4 项——不再保留「无参 `pending()`」等只为让旧断言不红的面；第 5 项——断言与实现同一事实只表示一次（反转表逐条对应），不把探针复制成第二套。

**回归断言**：即 §4 反转表所列全部「新断言」；`npm test` 全量 `node --test` 期望 `pass > 132`、`fail 0`（N-09：132 为基线，不作阈值）。

---

## 2. 接缝变更（增量）

> r1 §2 接缝表 S1—S6 **主体原样保留**（调用方 / 被调方 / 方向 / 一审「成立」判定不变）。以下仅为 7 项修订带来的**增量语义**，逐条显式标注，不重画整表。

| # | r1 登记（保留） | 增量 / 标注 | 关联 |
|---|---|---|---|
| S1 | `main.js` → `createIdentityRoutes({repo, onStandardNameChanged})` | **主体保留**。按 N-03 澄清「必需」语义：组合根 `main.js` 必须提供；仅构造路由表、不调用 PATCH handler 的装配点（`schema-negative.test.js:51,62`、`repository.test.js:165`、`library/_fixture.js:46`）handler 体未求值，不受影响；不设默认 no-op（避免兼容层）、不加 `required()` 运行时断言（避免对上层已保证的不变量重复校验）。会触发 PATCH 的装配点（`identity/routes.test.js`、`scanner.test.js` 组合根断言）必须注入同型钩子 | N-03 / B-07 |
| S2 | `identity/routes.js` PATCH → `onStandardNameChanged` | **原样保留**，`result.standardName !== undefined` 判定不改 | — |
| S3 | 回调体（`main.js`）→ `renamer.syncArtistFolderName` | **登记形式保留，内部语义按 B-03 修订并标注**：`syncArtistFolderName` 的 `existsSync` 分支新增 `repo.findFolderByRelPath` 归属校验；跨画师时落回 `renameArtistFolder` 的既有失败路径。不新增调用方、不新增跳域 | B-03 |
| S4 | `syncArtistFolderName` → `renameArtistFolder`/`mergeArtistFolders` | **原样保留** | — |
| S5 | `main.js` 启动回调 → `scanner.scan` | **登记形式保留，回调内容按 B-04 扩充并标注**：`scan()` 按数据依赖置于 `verifyPresence()` 之前（消除 N-06）；同文件新增 `scheduleRecurring` 装配、`stopFolderSync` 清理（属 S6 生命周期）。`S5 属 SR-M2-04（B-04 阻断项）范围`，按硬约束 1 为可修订项 | B-04 / N-06 |
| S6 | `createLibraryServices`（注入 `scheduleRecurring`）→ `scanner.syncFolders`（重复 tick） | **登记形式保留，语义按 B-04 修订并标注**：`scheduleRecurring` 无默认真实定时器、不注入即不注册；周期 1000 ms（`[选择] R2-02`）；唯一真实定时器与 `stop` 归 `main.js`。返回面不变（r1 约束保持） | B-04 |

- **原三处既定接缝未变**：`scanner.js:69` `identityRepo.ensureArtistFromFolder`、`removal.js:10` `identityRepo.clearForArtist`、`routes.js:48` `scanner.scan()` 实读均在，方向不动。
- **无反向 import**：`identity/` 全目录仍无 `library` 引用；硬约束「禁止引入 `identity → library` 反向 import」保持。
- **§3.2 纪律 3「新增一处登记一行」**：本轮**无新增跳域调用**；S3/S5/S6 为既有登记行的语义增量，不新增行、不新增文件、不新增执行器。
- **禁止 `fs.watch`**：B-04 用 `setInterval`（组合根），`domain-boundary.test.js:28—33` 既有静态断言不变；硬约束保持。

---

## 3. 新增 `[选择]`（仅新增项）

> 三个既有 `[选择]`（A 账号离开画师不回清 / B 空 display_name 登记空名 / C writeBinding 只登记不重算）与 `construction-plan.md` §10 的 12 项、§10.1 的 D1—D3 **全部不变、不改选**。以下 6 项是 r2 新引入、原件未写的落地方式登记，与派单「r2 必须回答的 6 个设计问题」一一对应；**均为落地方式，不作为通过条件**，判据只回 02 原件与 §0.1 五项。不新增未标 `[选择]` 的工程决定。

**设计问题 → `[选择]` 映射**（派单 6 问逐项有主）

| 设计问题 | 对应 `[选择]` | 答案所在 |
|---|---|---|
| Q1 `-N` 冲突后缀与合法 `-N` 画师名的消歧规则、三处互逆 | **R2-05** | §1 B-01/B-02（四类样例表 + 互逆链） |
| Q2 目标目录自身参与合并时的自去重（`to===e.name` 先于 `taken`） | **R2-06** | §1 B-01 改法 1/2 + 推演 |
| Q3 跨画师同名目录（归属校验 / 失败路径 / 重试语义） | **R2-01** | §1 B-03 |
| Q4 重复任务的周期与生命周期（取值 / 受控 tick / stop / §11 口径） | **R2-02** | §1 B-04 |
| Q5 `claimedTargets` 行为定义（错误码 / catch 回滚 / `recovered` 形状） | **R2-03** | §1 B-05 |
| Q6 探针处置（反转旧断言 + 搬迁目标） | **R2-04** | §4 |

| # | `[选择]` 事项 | 取法 | 理由 | 替代方案（及不取原因） |
|---|---|---|---|---|
| R2-01 | 跨画师同名目录：合并前归属校验 + 冲突失败路径与重试语义（B-03） | `syncArtistFolderName` 在 `existsSync(targetDir)` 分支取 `repo.findFolderByRelPath(targetName)`；`owner && owner.artist_id !== artistId` 时不合并，落回 `renameArtistFolder` → `target_folder_exists` → `Map<artistId>` 有界重试；`!owner` 或 `owner.artist_id===artistId` 才 merge | 原件依据：GM-006/008 限「同一画师」，`004_library.sql:5—7`+`005:10` 的 `rel_path` 无唯一约束使两行同名危害真实存在；判定用既有 `findFolderByRelPath`，失败复用既有 `doRename` 分支，不新建机制、不加唯一约束迁移 | (a) 无条件 merge——即 B-03 缺陷；(b) 目标目录存在一律不 merge——`mergeArtistFolders` 失去本批真实消费者（违反二审 §7 SR-M2-05）；(c) 给 `rel_path` 加 UNIQUE 约束迁移——后置迁移修缮基线，第 3 项禁止；(d) 改 `setFolderRelPath` 覆写他画师行——覆写仓储、扩大危害 |
| R2-02 | 重复任务周期取值、生命周期归属、测试计时方式（B-04） | `FOLDER_SYNC_INTERVAL_MS = 1000`；`unref()`；`main.js` 唯一持有 `setInterval` 与 `stopFolderSync`，`server 'close'` 时 `clearInterval`；`scheduleRecurring` 无默认、测试注入受控 tick，不用真实等待；周期非验收阈值 | 原件 GM-079/080 只要求「持续」与「不持续监听单文件」，未给数值；目录层只读根目录直接子目录名（无单文件 I/O），1s 为低开销协调节奏；`unref` 不挂进程；生命周期唯一归属消除 `db.close()` 后回调；测试受控 tick 使 F04 断言不依赖墙钟 | (a) `fs.watch`——硬约束禁止；(b) 每请求前同步——F04 无请求窗口下不成立（r1 R1-02 已排除）；(c) 100 ms——真实 tick 易穿插异步用例、无谓重复枚举；(d) 5 s——新增目录可见延迟偏大（仍不违反原件，仅取其一）；(e) `createLibraryServices` 内默认真实定时器——即 B-04② 缺陷；(f) 把周期写成验收阈值——与「受控 tick」矛盾且原件无数值依据 |
| R2-03 | `applyRepairPlan` 失败返回契约：`claimedTargets` 错误码、是否进 catch 回滚、`recovered` 形状（B-05） | 命中码 `duplicate_target`；预扫在 `try` 首段抛 → 进 catch（空回滚）；`recovered = { restored: string[], failed: {relPath, code}[], backups: number }`，仅失败返回体出现；成功/`not_approved` 不含该字段 | 原件 G-CAND-518 要求「重复目标保护、必要失败恢复、如实返回」，未规定错误串与返回形状；与 `target_unsafe` 区分便于如实登记；空回滚不伪报 applied；`recovered` 覆盖「恢复不全」这一 F07 真实后果 | (a) 复用 `target_unsafe` 码——混淆「盘上既存」与「清单内重复」两个不同事实；(b) 命中直接 return 不进 catch——失败出口两处，且与 `source_missing`/`target_unsafe` 既有 throw 路径不一致；(c) `recovered` 用布尔或单值——无法表达「部分恢复失败」，与 F07 的 ENOENT 后果不匹配；(d) 成功路径也放假 `recovered`——无回滚却报恢复，违反「如实登记」 |
| R2-04 | 探针处置与验证载体（B-07） | §5.2—§5.5 探针**不重跑**；7 项断言改写为「整改后应然」并**迁入既有 6 个测试文件**；r1 的「VM 实跑未改写 `main.js`」替换为 `scanner.test.js` 内对 `main.js`/`routes.js` 的**静态组合根接线断言** + 经真实路由/受控 tick 的行为断言；不新建文件、不改二审报告在档字节 | 探针内嵌断言编码缺陷行为，「仅追加」不可能闭环（B-07）；实测 `v24.21.0` 下 `vm.SourceTextModule` 需 `--experimental-vm-modules`，而 §6 验证入口 `node --test` 不带该标志，VM 实跑无法作为常规回归；静态断言复用 `domain-boundary.test.js` 既有同型风格，且真实路由/受控 tick 的行为断言比 synthetic listen 更接近生产 | (a) 保留 VM 实跑并由测试 `child_process` 带标志拉起——新增机器与字符串化 harness，属「补丁套补丁」且扩大验证面；(b) 改写二审报告内探针脚本——违反 §5 不改清单第 2 条（在档字节不可改）；(c) 新建 `tests/` 探针文件——违反 §5 第 8 条「不新建文件」；(d) 只追加断言不反转——即 B-07 阻断本身 |
| R2-05 | `-N` 冲突后缀与合法 `-N` 画师名的消歧规则、三处互逆（B-01/B-02，Q1） | `naming.js` 一处 `COLLISION = /-(\d+)$/` + `resolveArtistToken(token, knownNames)`：① `knownNames.has(token)` 完整命中优先 → 整 token 是画师名；② 否则尾部 `-N` 且 `base` 命中已知本地名 → `{artist:base, collision:'-N'}`；③ 否则整 token 是画师名。`scanner` 传 `new Set([folder.rel_path])`、`replaceArtistName` 传 `knownArtistNames(...)`；`parseImageName` 无上下文默认不拆任何 `-N`；`dedupeName` 生成、`resolveArtistToken` 解译、`replaceArtistName` 保留，三处互逆 | 原件未给 `-N` 形式；`dedupeName` 本就产 `-N`，语法不可区分，只能靠「base 是否等于已知画师名」消歧（一审 B-02 指定方向）；完整命中优先解决「已知名同时含 `foo` 与 `foo-1`」歧义；四类样例（`New-1` 后缀 / `foo-1` 真名 / 连续两次改名 / 目录名与文件名不一致）与 `foo-1-1` 边界均可确定推演（§1 B-01 表）；GM-063 的已归属图片不退化 | (a) r1 无条件 `splitCollision` 拆 `-N`——即 B-02 功能倒退；(b) 后缀放编号段（`123-1 p0 New.jpg`）——改变 565/593「保留原始编号/页码/格式」的可读形态，R1-05 已排除；(c) 在 scanner 与 replaceArtistName 各枚举 olds 的 `-N` 变体——同一事实散在两处，违反第 5 项；(d) 扫描后加清洗层重新归属——第 3 项禁止的新旁路；(e) 靠「文件是否在目标目录」而非已知名消歧——无法区分 `New-1` 冲突后缀与 `foo-1` 真名 |
| R2-06 | 目标目录自身参与合并时的自去重判定顺序（B-01，Q2） | `filePlan` 先算 `to`；`to === e.name`（原名不变）→ 只 `taken.add(to)` 占位、入 plan 为 `{from,to}`，**不进入 `taken.has(to)`/`dedupeName`**；仅 `to !== e.name` 才走既有去重。`mergeArtistFolders` 仅对 `isSelf && from===to` 跳过移动，目标目录自身 `from!==to` 的原地改名照常入列 | 派单明示「原名不变则不移动」的判定必须在 `taken` 校验之前（不能用 `taken.has` 判定已正确的文件）；`taken` 按 `renamer.js:178—180` 预置目标目录全部文件名，先查 `taken` 必把 `123 p0 New.jpg` 自我去重成 `-1`（探针 P1），二次合并成 `-1-1` 后退化为 unattributed；先判 no-op 同时消除 N-07（元数据文件不被改名） | (a) r1「仍用 `filePlan`、无变化项只占 `taken`」但去重顺序不变——即 B-01 自我去重缺陷；(b) 目标目录自身不纳入 `taken` 预置——目标目录内真实改名项会覆盖既有文件，违反 565「不覆盖」；(c) 由调用方事后按 `from===to` 过滤移动，但 `filePlan` 内仍先去重——同一「是否改名」事实在 `filePlan` 与 `mergeArtistFolders` 两处表示，违反第 5 项；(d) 删 `continue` 后对目标目录改用另一套 plan 函数——第二套实现，违反第 3 项 |

**附注（既有 `[选择]` 取法被修订，非新增项，登记以便核对）**：R1-01（接线落点）主体不变，B-03 的新分支单列 R2-01；R1-02（两时机分离 + `scheduleRecurring` 注入）主体不变，周期/生命周期单列 R2-02；R1-05（命名契约）的「冲突后缀文法」取法由「无条件 `splitCollision` 拆 `-N`」**替换为 R2-05 的上下文消歧**、「目标目录 no-op 先于 `taken`」**由 R2-06 承接**，`toFolderName` 语义与 `naming.js` 单一权威不变（R1-05 不因此新增或改选 A/B/C）；R1-07（Map 容器）删除「`pending()` 无参仍返回 null 兼容既有用例」一句（B-06），Map 与闭包绑定不变。R1-03 / R1-04 / R1-06 逐字不变（R1-04 的「不延后 M4」范围裁定保持，执行器内保护实现按 B-05 修订并单列 R2-03）。

---

## 4. 探针与测试处置（B-07 专项）

**处置定论**：撤销 r1 §4 第 8 步「重跑 §5.2—§5.5 的 A/B/C/D/N 探针、仅追加断言」。二审报告 `code-second-review-m02-r1.md` 的 §5.2—§5.5 脚本与 `F0*_REPRO` 输出**作为旧候选既定事实原样保留**（§5 不改清单第 2 条）。7 项闭环改由**迁入既有 6 个测试文件、改写为「整改后应然」的断言**证明；迁移目标不新建任何文件（§5 第 8 条）。

**装配参数一致性**（B-07 必须整改项之二）：
- `onStandardNameChanged`：迁移后的 F05 断言经真实 `PATCH /api/accounts/:id` 时，`createIdentityRoutes` 一律注入同型钩子（spy 绑定真实 `syncArtistFolderName`）；`scanner.test.js` 的组合根静态断言核对 `main.js` 的实参。脚本 C L670 的 `createIdentityRoutes({repo:f.identity})` 形态在迁入断言中**不再出现**。`_fixture.js:46` 不触发 PATCH-displayName，保持 `createIdentityRoutes({repo})` 原样。
- `scheduleRecurring`：`_fixture.js:39` 不注入（按 R2-02 即不注册任何定时器，与探针/测试「零真实定时器」一致）；需要持续同步断言的 `scanner.test.js` 自建夹具注入受控 `scheduleRecurring`（见 §1 B-04 第 4 点），**不改 `_fixture.js`**。
- `pending()`：3 处调用点按 B-06 改带参；迁入断言中的 `pending()` 同步改带参。
- `fs.watch`：全程不引入；静态断言沿用 `domain-boundary.test.js:28—33`，不改。

**逐条反转表**（旧断言原文 → 新断言 → 搬迁目标；「保留」= 值不改、仅改注；「反转」= 取整改后应然；「新增」= 本轮补的闭环断言）

| 探针 / 位置 | 旧断言（编码缺陷） | 处置 | 新断言 | 搬迁目标 |
|---|---|---|---|---|
| §5.3 脚本 B L500 `F01_RMDIR` | `assert.equal(r.continueOnOldDir,true)` | 保留 | 同值 | `tests/integration/library/renamer.test.js` |
| §5.3 B L500 | `assert.deepEqual(oldNames,[])` | 反转 | `deepEqual(oldNames,['123 p0 A.jpg'])`（旧目录含原图） | 同上 |
| §5.3 B L501 | `assert.deepEqual(newNames,['123 p0 New.jpg'])` | 反转 | `assert.equal(fs.existsSync(newDir),false)` | 同上 |
| §5.3 B L501 | `assert.equal(listFiles(id)[0].present,0)` | 反转 | `===1`（再跑 `verifyPresence()` 不得变 0） | 同上 |
| §5.3 B L503 | `pending:renamer.pending()` | 改参 | `pending(id)` | 同上 |
| §5.3 B L510 `F01_DB` | `assert.equal(existsSync(A),false)` | 反转 | `===true` 且旧图名集合完整 | 同上 |
| §5.3 B L511 | `assert.equal(getFolder(id).rel_path,'A')` | 保留 | 同值 | 同上 |
| §5.3 B L521 `F02` | `const before=f.s.renamer.pending()` | 改参 | `pending(a)` | 同上 |
| §5.3 B L526 | `assert.equal(retry.reason,'no_pending_rename')` | 反转 | `retry.retried===true`（或 `ok===true`） | 同上 |
| §5.3 B L526 | `assert.equal(getFolder(a).rel_path,'A')` | 反转 | `==='NewA'` | 同上 |
| §5.3 B L540 `F03_COLLISION` | `assert.ok(scan.unattributed.includes('New/123 p0 New-1.jpg'))` | 反转 | `unattributed` 为空 | `tests/unit/library/naming.test.js` + `renamer.test.js` |
| §5.3 B L541 | `assert.ok(renamed.includes('123 p0 New-1.jpg'))` | 反转 | 含 `123 p0 Next.jpg` 与 `123 p0 Next-1.jpg`，不含 `New-1` 残留 | 同上 |
| §5.3 B L550 `F03_NONIMAGE` | `assert.ok(registered.includes('A/456 A.txt'))` | 反转 | `registered` 不含 `.txt` | `naming.test.js` |
| §5.3 B L550 | `assert.ok(files.includes('456 New.txt'))` | 反转 | 含 `456 A.txt`、不含 `456 New.txt` | 同上 |
| §5.3 B L558 `F03_ILLEGAL_MAP` | `assert.ok(files.includes('123 p0 A_B.jpg'))` | 反转 | 含 `123 p0 Next.jpg`、不含 `A_B` | 同上 |
| §5.3 B L567 `F03_TARGET_SOURCE` | `assert.ok(files.includes('123 p0 Old.jpg'))` | 反转 | `123 p0 Old.jpg` 已按 `oldNames` 完成命名；`456 p0 New.jpg` 不被误改名 | `renamer.test.js` |
| §5.4 脚本 C L657 `F04` | `assert.equal(startupCount,0)` | 反转 | `===1`（启动全量扫描） | `tests/integration/library/scanner.test.js` |
| §5.4 C L660 | `await new Promise(r=>setTimeout(r,100))` | 删除 | 改为 `ticks.shift()()` 受控 tick，零真实等待 | 同上 |
| §5.4 C L662 | `assert.equal(runningCount,1)` | 反转 | `===2`（受控 tick 后同步可见） | 同上 |
| §5.4 C — | 无 | 新增 | 新增目录内部图片不在该轮 tick 登记，下一次 `scan()` 才登记 | 同上 |
| §5.4 C — | 无 | 新增 | 静态组合根接线断言（`main.js` 的 `scan()`/`scheduleRecurring`/`unref`/`clearInterval`/`server.on('close')`；`routes.js` 的 `scheduleRecurring(() => scanner.syncFolders())`） | 同上 |
| §5.4 C L670 `F05` | `createIdentityRoutes({repo:f.identity})` | 改装配 | 注入 `onStandardNameChanged`（绑定真实 `syncArtistFolderName`） | `tests/integration/identity/routes.test.js` |
| §5.4 C L678 | `assert.equal(getFolder(id).rel_path,'Manual')` | 反转 | `==='New'` | `renamer.test.js` |
| §5.4 C L679 | `assert.equal(existsSync(root/New),false)` | 反转 | `===true`，目录内图片 `123 p0 New.jpg`、`listFiles(id)` 均以 `New/` 开头 | 同上 |
| §5.4 C L682 | `pending:f.s.renamer.pending()` | 改参 | `pending(id)`，断言 `===null`（或按 SR-M2-01 如实为待重试） | 同上 |
| §5.4 C L694 `F06` | `assert.equal(checksBeforeObserver,4)` | 反转 | `<4`（N-04：测点在 observer 回调内另记「观察时已跑几条」） | `tests/integration/library/presence.test.js` |
| §5.4 C L694 | `assert.equal(observerHadRun,false)` | 反转 | `===true`（核验期间事件循环推进） | 同上 |
| §5.4 C L708—709 `F07_BACKUP` | `first.applied===1`、`second.applied===1`、`before==='first-snapshot'`、`after==='second-snapshot'` | 保留 | 同值（既有行为，非缺陷） | `tests/integration/library/routes.test.js` |
| §5.5 脚本 D L781 | `assert.equal(plan.items.every(i=>i.targetConflict===false),true)` | 保留改注 | 同值，但改注为「`targetConflict` 非保护依据；保护由执行器 `claimedTargets` 预扫承担」（B-05） | 同上 |
| §5.5 D L782 | `assert.equal(thrown.code,'ENOENT')` | 反转 | `thrown===null`（不抛穿透）且 `result.reason==='duplicate_target'` | 同上 |
| §5.5 D L783 | `assert.equal(existsSync('A/123 A.jpg'),false)` | 反转 | `===true`，内容为 `first-image` | 同上 |
| §5.5 D L784 | `readFileSync('A/124 A.jpg')==='second-image'` | 保留 | 同值 | 同上 |
| §5.5 D L785 | `readFileSync(0.bak)==='first-image'` | 反转 | 备份目录不含 `0.bak`/`1.bak` 半写入孤立备份（重复在任何变更前拒绝） | 同上 |
| §5.5 D — | 无 | 新增 | 手写 plan（两项同目标、`targetConflict` 缺省）经真实 `POST /api/library/repair/:id/apply` 的拒绝断言 + `recovered` 逐字段形状断言 | 同上 |
| §5.5 D — | 无 | 新增 | 单项手写 plan + 正确 `expectedDigest` 经真实路由成功断言 | 同上 |
| §5.2 脚本 A（P01—P07）、§5.6 脚本 N | 基线 PASS 断言 | 不重跑 | 不编码缺陷行为，整改后仍应成立；其结论由既有 `tests/` 用例覆盖，**不作为交付验证程序** | 不迁移（非本轮 7 项对应） |

**§4 第 8 步替换后的整步表述**：「全量回归：`node tools/verify-batch-plan.mjs`（末行 `PASS V1–V7`）；`node tools/verify-schedule.mjs`（末行 `PASS SCHEDULE（55 项 / 1120 条）`）；`node tools/verify-batch-table.mjs B03`（末行 `PASS BATCH-TABLE B03`）；`npm test`（全量 `node --test`，期望 `pass > 132`、`fail 0`）。7 项闭环由上表迁入 `tests/` 的「整改后应然」断言证明，不重跑二审报告内探针、不追加旧断言、不改二审报告在档字节。」§4 第 1—7 步与第 9 步原样保留。

---

## 5. 不改清单（r1 §5 九条原样保留）

1. **02 原件判据**：`02_现行规则原件_已修正/` 全部（GM_F02.json、G_CURRENT_EFFECTIVE_CLEAN.json 等）不改一字；本方案不重述规则原文。
2. **二审 7 项事实描述与 §5 复现输出**：`code-second-review-m02-r1.md`、其 §7 与 §5.2—§5.5 脚本/输出一字不改、不推翻；复现输出作为旧候选既定事实保留（B-07 撤销「重跑探针」不触碰本条）。
3. **三个既有 `[选择]`**：A / B / C 与其载体 `src/server/identity/binding.js`、`src/server/identity/names.js` 逐字节不变；不新增未标 `[选择]` 的工程决定（r2 新增 6 项 R2-01—R2-06 均见 §3，与派单 6 个设计问题一一对应）。
4. **M0/M1 已两审收口**：`identity/repository.js`、`identity/account-guard.js`、`identity/conflicts.js`、`db.js`、`http.js`、`errors.js`、`config.js`、4 份 001—004 迁移、`src/web/**`、`package.json` 等既有方法与逻辑零重写；`main.js`/`identity/routes.js` 仅按 §2 登记新增接线行，不改既有 health/监听/分派逻辑；`snapshots/m01-closed/` 只读对照。
5. **§12 负向清单与挂账不回流**：瀑布流/卡片/预览/下载队列/封面缓存/相似度/S04/F13/设置页/来源适配器/排除项；通用事件总线/插件/规则引擎/ORM/DI 容器；seq 552、seq 539、`identity_event` 未登 §4、`/api/health` 未登 §5.1、用例名宽于实现——均不新增、不宣布锁定/已实现、不改用例名。
6. **端点表与网络边界**：§5.1 端点表一字不改、不新增端点（`POST /library/repair/:id/apply` 保留且不延后）；`library` 域不引入任何网络逻辑（裁定三）；不引入文件系统监听（§12 / seq 575）；不引入 worker/外部依赖；不新增绑定入口（裁定一，仍两处）。
7. **其余 M2 文件**：`path-config.js`、`removal.js`、`library/repository.js`、`005_library_columns.sql`、`tests/integration/library/path-config.test.js`、`removal.test.js`（仅 `:96` 的 `pending(a)` 一处按 B-06 改）、`tests/unit/library/domain-boundary.test.js`（静态断言原样保留）、`tests/integration/identity/*`（除 `routes.test.js` 装配点）、`tests/e2e/**` 不动；`0.bak` 备份复用观察不作为新增阻断依据。
8. **不新建文件**：所有改法与新增断言落回既有文件（产品 8 + 测试 6，见 §6）；不新建补丁文件、不新建测试文件套补丁、不新建执行器、不新建 VM harness 文件。
9. **审核结论**：不自行宣布 PASS / 不自评终审，交一审 + 二审裁定。

**r2 追加的「保持原样」声明（硬约束 1）**：`SR-M2-01`、`SR-M2-06` 与接缝 S1—S4/S6 主体**原样保留、逐字不重写**；与修订冲突处已在 §0.3、§2 显式标注（S3 内部按 B-03、S5/S6 内部按 B-04）。三个既有 `[选择]` A/B/C 不变、§10 十二项与 D1—D3 不变。禁读 `.codebuddy-accounts` 历史会话、tag `pre-redo-2026-11-03`、旧工程。

---

## 6. 预期候选变化

- `artifacts/B03/candidates/m02-tree.txt` **重出**：仍 60 项，**0 新增 / 0 删除**（无新文件）；仅下列文件的「字节 / SHA256」两列变化，路径与项数不变。本方案不预填任何哈希（哈希由编码席实算后写入，按 AGENTS §5 内容层重算重绑定）。
- **修改的产品文件（8，与 r1 §6 同一组，无增减）**：
  1. `src/server/library/naming.js`（B-01/B-02 消歧 + no-op 先于 taken 的契约）
  2. `src/server/library/renamer.js`（B-01 filePlan/merge、B-03 归属校验、B-06 pending）
  3. `src/server/library/scanner.js`（B-02 `parseImageName(name, known)` 调用行；B-04 `syncFolders` 抽取，r1 第 1 点）
  4. `src/server/library/presence.js`（SR-M2-06，r1 原样落地）
  5. `src/server/library/repair.js`（B-05 执行器）
  6. `src/server/library/routes.js`（B-04 `scheduleRecurring` 无默认注入）
  7. `src/server/main.js`（B-04 启动 scan 定序 / 周期 / 生命周期；SR-M2-05 回调注入）
  8. `src/server/identity/routes.js`（SR-M2-05 回调注入 + PATCH 编排，r1 原样）
- **修改的测试文件（6，与 r1 §6 同一组，无增减）**：
  1. `tests/unit/library/naming.test.js`（B-01/B-02 四样例 + 互逆链）
  2. `tests/integration/library/renamer.test.js`（B-01/B-03/B-06 + F01/F02/F03/F05 反转断言 + 3 处 `pending(artistId)`）
  3. `tests/integration/library/scanner.test.js`（B-04 受控 tick + 静态组合根接线断言；替换 r1 的「VM 实跑」）
  4. `tests/integration/library/presence.test.js`（F06 反转断言，r1 原样）
  5. `tests/integration/library/routes.test.js`（B-05 手写 plan 经真实路由 + `recovered` 形状）
  6. `tests/integration/identity/routes.test.js`（PATCH 装配点注入 `onStandardNameChanged` spy）
  7. `tests/integration/library/removal.test.js`（**仅 `:96` 一处** `pending()`→`pending(a)`，B-06 点名的 3 处调用点之一）：r1 §5 第 7 条列该文件「不动」仅指其领域逻辑，此 1 行同步改动逐字显式登记于此，不算扩大范围。
- **合计涉及 15 个既有文件**（8 产品 + 7 测试；r1 在册 14 个 + `removal.test.js` 的 B-06 一行），无新增文件；`m01-tree.txt` 与其 41 项基线不重出、不变。
- `construction-plan.md:692` §11 影响面行按 §1 B-04 第 6 点口径更新（内容层，随本轮候选回一审；r2 本身不改在档字节、不预填哈希）。
- `artifacts/B03/fill.json` 任一判定字段**不改**（本轮为整改方案层，不动判定）；三校验末行仍 PASS；`npm test` 断言数上升（7 组 + 反转表新增断言），`fail 0`。
- 7 项 `F0*_REPRO` 由「反例成立」转为「整改后应然断言成立」；旧复现输出文字保留在二审报告中不动。本方案不宣布 PASS，按 §4 第 9 步重走完整一审 + 二审。

---

## 7. 五项逐条表态

判据 = 项目最高要求（五项原文照抄）：
1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

| # | 表态 | 依据 |
|---:|---|---|
| 1 | **成立（方案层）** | 7 项阻断逐条给「改法 file:line + 关键形态 + 推演 + 第 2—5 项 + 回归断言」，覆盖 seq 567/591/593/565/566/572/589/592/574/575/586/497 关联的 §7 序号 150—178；不新增 seq、不丢覆盖。B-01 幂等/自去重、B-02 四样例（含 `foo-1` 不退化、连续两次改名无 `-1-1`）、B-03 两行同 `rel_path` 反断言、B-04 受控 tick「注入即同步可见」、B-05 手写 plan 经真实路由、B-06 三条断言恢复验证力、B-07 反转表逐条可执行——「可验证」在方案层成立；实际成立以编码席实跑与两审为准 |
| 2 | **成立** | 改动集中在既有 15 个文件（8 产品 + 7 测试，其中 `removal.test.js` 仅 `:96` 一行）；`library→identity` 单向不变、无 `identity→library` import（§2）；命名事实只在 `naming.js`、失败范围只在 `doRename`、目录层同步只在 `syncFolders()`、重复目标保护只在 `applyRepairPlan`、待重试只在 `Map<artistId>`、`present` 只在 `presence.js`；全部可用真实内存 SQLite + 临时目录 + 注入 `fsOps`/`schedule`/受控 `scheduleRecurring` 脱离 UI 测试；无真实定时器进入测试夹具域（R2-02） |
| 3 | **成立** | 撤销 r1 的 `pending()` 兼容层（B-06）、撤销「无条件 splitCollision」（B-02）、撤销「默认 setInterval+unref」（B-04）、撤销「buildRepairPlan 与执行循环两处判定」与 `claimedTargets` 兜底（B-05）、撤销「VM 实跑 + 仅追加断言」（B-07）；每条业务规则一个权威实现；B-03 复用既有 `findFolderByRelPath` 与 `doRename` 失败路径，不加唯一约束迁移、不新建失败机制；无新建补丁文件、无覆写仓储/路由、无后置迁移、无旁路；`binding.js`/`names.js`/`repository.js` 零改动 |
| 4 | **成立** | 所有新增/修订分支对应真实输入：B-01 `to===e.name`（P1 目标目录已正确命名）、B-02 三条消歧分支（四样例）、B-03 `owner` 三态（同名撞车真实输入）、B-04 `if(scheduleRecurring)`（组合根 vs 测试装配的真实边界）、B-05 `claimedTargets` 预扫（`routes.js:68` 真实手写 plan 路径）、B-06 `pending(artistId)`（3 处既有调用方）、B-07 反转表（缺陷断言真实存在）。`onStandardNameChanged` 按 N-03 澄清必需语义、不设默认；`recovered` 不在成功路径放假字段；无 `fs.watch`、无性能数值门槛、无「以后可能」回退；三个既有 `[选择]` 不改选 |
| 5 | **成立** | 「`-N` 是否冲突后缀」只在 `resolveArtistToken` 判一次（B-02）、「是否改名」只在 `to!==e.name` 判一次（B-01）、「目录属谁」只在 `findFolderByRelPath` 取一次（B-03）、「周期/生命周期」只在 `main.js` 一处（B-04）、「重复目标」只在 `claimedTargets` 预扫（B-05）、「目标被盘上占用」只在 `targetIsSafe` 重算（B-05）；§11 影响面行一次更新到位、不再两处表述冲突（B-04）；改后缀形态只动 `naming.js`、改周期只动 `main.js` 一个常量、改错误码只动一个字符串；15 个文件均为既有文件、无新增文件、0 项基线重写 |

五项在**方案层**同时成立（`不以功能对换结构烂、不以结构好补功能缺`）；本席不自评最终 PASS，整改产物须按 §4 第 9 步重走完整一审 + 二审，只有二审明确 PASS 且证据完整才算收口。每项改法已按派单要求自证不违反第 2—5 项（见 §1 各项「第 2—5 项逐条」与 §7 表），报告末尾逐条表态如上。
