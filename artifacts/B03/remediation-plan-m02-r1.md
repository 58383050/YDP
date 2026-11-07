# B03 / M2 整改方案 r1（二审 FAIL，7 项阻断）

> 本文只出整改方案，不写产品代码。方案不重述规则原文：判据一律回 `02_现行规则原件_已修正/`（GM_F02.json、G_CURRENT_EFFECTIVE_CLEAN.json 等），逐条落点引用 `artifacts/B03/rule-table.md` 的 `loc`/`plan` 列与 `artifacts/B03/construction-plan.md` §7 序号 150—178。凡原件未写的落地方式均标 `[选择]`（见 §3），`[选择]` 是落地方式登记，**不作为通过条件**；通过条件只有 02 原件与下列五项。

## 0. 绑定表 + 覆盖范围

### 0.1 判据（项目最高要求，五项原文照抄）

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

五项同时成立才 PASS；不以「功能对」换「结构烂」，也不以「结构好」补「功能缺」。

### 0.2 绑定校验结果（开工第一步）

哈希口径：本工程在档值为 **SHA-256 全值**（`construction-report-m01-r1.md` "41 项逐行：路径｜字节｜SHA256 全值"、"开工先用 PowerShell Get-FileHash 实算"）。本席对 6 份点名文件实算 `Get-FileHash -Algorithm SHA256`：

| 文件 | 字节（期望/实算） | SHA-256（期望 = 实算） | 结果 |
|---|---|---|---|
| `artifacts/B03/code-second-review-m02-r1.md` | 116476 / 116476 | `BCFE1058234EA681E1EA3E1F683DE59ED190CF6F822B29AB2FA77CA3255D0AF1` | MATCH |
| `artifacts/B03/construction-plan.md` | 59964 / 59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | MATCH |
| `artifacts/B03/candidates/m02-tree.txt` | 6159 / 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | MATCH |
| `artifacts/B03/candidates/m01-tree.txt` | 4132 / 4132 | `AF1F00FE67971BF61F5124F7CEA14D4195D250863429C7870447A49936CBF980` | MATCH |
| `artifacts/B03/construction-report-m02-r1.md` | 50982 / 50982 | `0585229E6AE405F2057F3E0BA204808AF98C3AD2F64751B9E238AED1BE2E61ED` | MATCH |
| `artifacts/B03/code-first-review-m02-r1.md` | 41625 / 41625 | `4E46617C1BFA9DDB82C65F111159A85141536E383830BC7747171966C3894BF0` | MATCH |

**闸门结论：PASS（6/6 MATCH），未触发 STOP / BLOCKED。** 说明：首轮曾误用 `SHA1` 实算得 40 位值而全部不等，经在档报告确认为 SHA-256 口径后改用 SHA-256，6/6 全等；此为口径问题，不是文件不一致。另对本文引用 `file:line` 的 10 个源码文件逐一实算 SHA-256，与 `m02-tree.txt` 在档值 10/10 MATCH（含 `identity/binding.js`、`identity/names.js` 两个 `[选择]` 载体逐字节一致），故行号可用。M0/M1 快照目录 `artifacts/B03/snapshots/m01-closed/` 作为「不得重写」对照物，只读。

必读范围已核：二审报告 §7 全文（L1166—1276）与 §5.2—§5.5 复现脚本全文；施工方案 §2.5 / §3.1 / §3.2 / §3.3 / §4 / §5.1 / §7 序号 150—178 / §10 / §10.1 / §11 / §12 / §13.1；`m02-tree.txt`（60 项）、`m01-tree.txt`（41 项）；施工报告 §4 / §7 / §8；一审报告 §1 绑定表。

### 0.3 覆盖范围（仅治 7 项）

仅针对二审报告 §7 的 **SR-M2-01、02、03、04、05、06、07**，逐条给根因 → 改法 → 第 2—5 项表态 → 回归断言 → 失败注入验证点。不改动 02 原件判据、不改动二审 7 项事实描述、不推翻 §5 复现输出（复现输出是旧候选既定事实，本方案只在其注入点上**新增**「整改后应然」断言）。

明确**不回流**：§12 负向清单、挂账（seq 552、seq 539、`identity_event`、`/api/health`、用例名宽于实现）、一审八项非阻断核实、二审 §8 非阻断项、三个既有 `[选择]`（A 账号离开画师不回清来源键 / B 空 `display_name` 登记空名 / C `writeBinding` 只登记不重算）、M0/M1 已两审收口逻辑、§5.1 端点表、其余 39/41 基线实体。不新增产品文件、不新增端点、不新增表/列/迁移、不引入文件系统监听、不引入网络逻辑、不引入 worker/外部依赖。

### 0.4 7 项 → 规则落点索引（判据回原件，不重述原文）

| 项 | 位置（二审 §7） | 关联 seq / 规则ID | 原件文件 | 落点（construction-plan §7 / rule-table.md loc·plan） |
|---|---|---|---|---|
| SR-M2-01 | renamer.js:81—99、122—126 | 567 / GM-008；591 / GM-291；593 / GM-293 | GM_F02.json | 序号 152/176/178 → `renamer.js`；rule-table 行 152/176/178 |
| SR-M2-02 | renamer.js:58、120、124、133—160 | 591 / GM-291 | GM_F02.json | 序号 176 → `renamer.js`；rule-table 行 176 |
| SR-M2-03 | naming.js:17—18/55—66/71—97；scanner.js:22—40；renamer.js:34—54/184—186 | 565/566/572/589/592/593（GM-006/007/063/289/292/293） | GM_F02.json | 序号 150/151/157/174/177/178 → `naming.js`、`renamer.js`、`scanner.js` |
| SR-M2-04 | scanner.js:45—86；library/routes.js:15—22/44—48；main.js:26—30 | 574 / GM-079；575 / GM-080 | GM_F02.json | 序号 159/160 → `scanner.js`；§2.5「扫描时机只动 scanner.js」 |
| SR-M2-05 | library/routes.js:15—22/25—79；identity/routes.js:54—56；identity/names.js:42—53 | 567/589/593（GM-008/289/293） | GM_F02.json | 序号 152/174/178 → `renamer.js`；§3.3 跨域调用点 |
| SR-M2-06 | presence.js:19—31/35—43 | 586 / GM-252 | GM_F02.json | 序号 171 → `presence.js`；§2.5「后台任务」 |
| SR-M2-07 | repair.js:22—49/63—93；library/routes.js:63—76 | 497 / G-CAND-518 | G_CURRENT_EFFECTIVE_CLEAN.json（数组 [496]） | 序号 150 同族安全移动语义；§5.1 `POST /library/repair/:id/apply` |

---

## 1. 逐项整改方案

> 本节 `file:line` 行号均指绑定候选 `m02-tree.txt` 对应文件的当前内容（已实算 MATCH）。"改后关键形态"为伪码/结构描述，不作为判据文字，不重述规则原文。

### SR-M2-01 改名后段失败仍返回「继续旧目录」，旧路径实际已失效

**根因（file:line）**
- `src/server/library/renamer.js:65—101` `doRename` 把「移动 + 删旧目录 + 登记同步」分成三段，只有一个 `createdNewDir` 布尔量做 catch 收敛：
  - `:81` `moveAll` 成功后 `:83` `fsOps.rmdirSync(oldDir)` 失败（F01_RMDIR 注入 EPERM）→ 文件已全在 `newDir`，`oldDir` 变空；`:84` `createdNewDir=false` 未执行，catch 只尝试删 `newDir`（非空，静默失败）。结果：旧目录空、DB 仍指 A、presence 把新目录中的图误标缺失。
  - `:83` 删旧目录成功后 `:86—92` `repo.transaction` 失败（F01_DB 注入 BEFORE UPDATE ABORT）→ `createdNewDir` 已为 false，catch 不回退文件也不重建旧目录。结果：旧目录不存在、DB 仍指 A。
- 两条分支都由 `:122—126` 统一返回 `continueOnOldDir:true`，但承诺的「旧路径可用、记录与文件一致」在物理上不成立。

**判据**：seq 567/591/593（GM-008/291/293），回 GM_F02.json；落点 `renamer.js`（§7 序号 152/176/178、rule-table 行 152/176/178 的 loc·plan）。不重述原文。

**改法（file:line，含改后关键形态）**
在 `src/server/library/renamer.js:65—101` 把整个改名用例收进**单一 try / 单一 rollback**（`[选择] R1-06`）：`mkdir(newDir)`、`filePlan`、`moveAll`、`rmdir(oldDir)`、`repo.transaction` 全部在同一 `try` 内，DB 事务放最后；`catch` 是唯一失败出口，把现场恢复到「旧目录存在且含原图、DB 仍指旧 rel_path、newDir 已清」再 `throw`。

```js
// renamer.js:65—101 改后形态（伪码，关键形态）
function doRename({ artistId, folderRelPath, newFolderName, standardName, oldNames }) {
  const oldDir = path.join(root(), folderRelPath);
  const newDir = path.join(root(), newFolderName);
  if (newDir === oldDir) return { renamed: false, files: [], from: folderRelPath, to: newFolderName };
  if (fsOps.existsSync(newDir)) throw new Error('target_folder_exists'); // 前置，无任何现场改变
  const moves = [];
  let oldDirRemoved = false;
  try {
    fsOps.mkdirSync(newDir);
    const taken = new Set();
    const plan = filePlan(fsOps, oldDir, { standardName, oldNames, taken });
    for (const p of plan) moves.push({
      from: path.join(oldDir, p.from), to: path.join(newDir, p.to),
      oldRel: `${folderRelPath}/${p.from}`, newRel: `${newFolderName}/${p.to}`,
    });
    moveAll(fsOps, moves);          // :17—30 既有的「失败即回退已移动项」保持不变
    fsOps.rmdirSync(oldDir);         // 旧目录此时为空
    oldDirRemoved = true;
    repo.transaction(() => {        // 593(3) 登记同步：唯一事务，最后执行
      repo.setFolderRelPath(artistId, newFolderName);
      for (const m of moves) { const f = repo.getFile(artistId, m.oldRel); if (f) repo.setFileRelPath(f.id, m.newRel); }
    });
    return { renamed: true, files: moves.length, from: folderRelPath, to: newFolderName };
  } catch (err) {
    // 唯一失败处理范围：恢复「旧路径真可用 + 记录与文件一致」
    if (oldDirRemoved && !fsOps.existsSync(oldDir)) fsOps.mkdirSync(oldDir);   // DB 失败点
    for (const m of [...moves].reverse()) {
      if (fsOps.existsSync(m.to)) fsOps.renameSync(m.to, m.from);             // rmdir 失败点 / 已在旧目录则跳过
    }
    if (fsOps.existsSync(newDir) && fsOps.readdirSync(newDir).length === 0) fsOps.rmdirSync(newDir);
    // DB：事务在 COMMIT 前抛出 → db.js#withTransaction 走 ROLLBACK，旧 rel_path 不变；此处不另写补偿事务
    throw err;
  }
}
```

- `renameArtistFolder`（`:104—130`）与 `retryPendingRename`（`:133—164`）的 catch 出口不变，仍返回 `continueOnOldDir:true` 并登记待重试；因 `doRename` 失败已把现场恢复原状，重试再次执行时 `newDir` 不存在、旧目录完整，收敛可成功（不再因 `target_folder_exists` 耗尽 3 次）。
- `moveAll`（`:17—30`）不改：它的「部分移动回退」与本 catch 的「整段回退」是不同层次，前者已把文件退回旧目录，后者再按 `existsSync(m.to)` 跳过，不重复移动。
- 不调用 presence、不在后置扫描里用缺失标记掩盖：失败返回时 `present` 不会被误写（记录仍指向真实存在的旧路径）。

**为何不违反第 2—5 项（逐条）**
- 第 2 项：改动全部落在 `renamer.js` 既有职责（改名/合并/失败分支）内，不跨域、不新增模块；领域仍可脱离 UI 用真实内存库与临时目录测试。
- 第 3 项：失败处理权威只有这一个 `try/catch`；不新建补偿任务、不覆写仓储方法、不写后置迁移修缮；`moveAll` 的既有回退被保留而非旁路。
- 第 4 项：`oldDirRemoved` 与 `existsSync(m.to)` 是对「两个已复现失败点」的真实现场判定，不是对上层不变量重复校验、不是不可达分支、不是「以后可能」回退。
- 第 5 项：把三段收敛合并为一个失败出口，改一处即同时覆盖 rmdir / DB 两类失败；「文件在哪、DB 指哪」这一事实只在 `moves` 与单一事务里表示一次，不再靠 `createdNewDir` 布尔量在多处猜状态。

**回归断言**（沿用 §5.3 脚本 B 的注入点，新增「整改后应然」断言，落在 `tests/integration/library/renamer.test.js`）
- F01_RMDIR：注入 `rmdirSync(oldDir)` EPERM 后，断言 `result.ok===false && continueOnOldDir===true`；`fs.readdirSync(oldDir)` 等于原图名集合；`fs.existsSync(newDir)===false`；`repo.getFolder(id).rel_path==='A'`；`repo.listFiles(id)[0].present===1`（再跑 `verifyPresence()` 不得变 0）；`renamer.pending(artistId)` 非空；移除障碍后 `sched.flush()` 重试成功、`rel_path==='New'`、`pending(artistId)===null`。
- F01_DB：注入 `CREATE TRIGGER ... BEFORE UPDATE ON artist_folder ... RAISE(ABORT,'injected_db_update')` 后，断言 `fs.existsSync(oldDir)===true` 且旧图名集合完整、`newDir` 不存在、`repo.getFolder(id).rel_path==='A'`、两表 `local_file.rel_path` 仍为 `A/...`。
- 不改动 §5.3 脚本 B 的复现输出文字，仅在其后追加上述断言组。

**失败注入验证点**：`fsOps.rmdirSync(oldDir)` 抛 `code:'EPERM'`；SQLite `BEFORE UPDATE ON artist_folder` 触发器 ABORT。两者都发生在「图片已移动之后」，正是二审复现的两个真实时点。

---

### SR-M2-02 全域单一 `pendingRename` 被其他画师的成功操作清空

**根因（file:line）**
`src/server/library/renamer.js:58` `let pendingRename = null` 为全域单值；`:120` 成功即 `pendingRename = null`；`:124` 失败即覆盖；`:134—160` `retryPendingRename()` 无参、只读这一个变量。F02 复现：A 失败排队 → B 成功把 `pendingRename` 清空 → 移除 A 障碍后原回调返回 `no_pending_rename`，A 仍为旧名且不再重试。

**判据**：seq 591（GM-291），回 GM_F02.json；落点 `renamer.js`（§7 序号 176、rule-table 行 176 loc·plan）。

**改法（file:line，含改后关键形态）**（`[选择] R1-07`，落在 `src/server/library/renamer.js:57—59`、`:104—130`、`:133—164`、`:216—221`）
把单值换成按画师隔离的 `Map`，回调绑定具体 `artistId`，成功/耗尽只清本画师；不新增通用任务系统、不新增文件。

```js
// renamer.js:57—59
const pendingByArtist = new Map();   // artistId -> { artistId, standardName, oldNames, attempts }

// :104—130 renameArtistFolder 内
pendingByArtist.delete(artistId);                                   // 成功只清本画师
pendingByArtist.set(artistId, { artistId, standardName, oldNames, attempts: 0 });
schedule(() => retryPendingRename(artistId));                      // 回调绑定本画师

// :133—164 retryPendingRename(artistId)
const job = pendingByArtist.get(artistId);
if (!job) return { retried: false, reason: 'no_pending_rename' };
job.attempts += 1;
const folder = repo.getFolder(artistId);
if (!folder) { pendingByArtist.delete(artistId); return { retried: false, reason: 'folder_gone' }; }
// doRename 成功后 pendingByArtist.delete(artistId)；耗尽/再失败同样只动本 artistId
schedule(() => retryPendingRename(artistId));

// :216—221 返回面
pending: (artistId) => { const j = artistId === undefined ? null : pendingByArtist.get(artistId);
                         return j ? { ...j } : null; },
```
- `pending()`（无参）仍返回 `null`，兼容 `renamer.test.js:179/195`、`removal.test.js:96` 既有「无悬挂任务」断言；新增按画师查询 `pending(artistId)` 供本项回归断言使用。
- `retryPendingRename` 改为 `(artistId)`；无测试直接以无参调用它（已核 `tests/` 全量），调度回调一律闭包绑定。
- `MAX_RENAME_RETRIES`、闸门 `pause/resume`、`doRename` 均不动。

**为何不违反第 2—5 项（逐条）**
- 第 2 项：仍是 `renamer.js` 单文件内的状态组织，依赖方向不变，领域测试不变。
- 第 3 项：待重试生命周期只有这一处权威实现；不引入任务系统/事件总线（§12 负向），不覆写仓储。
- 第 4 项：`Map.get(artistId)` 的 `!job` 分支对应 F02 真实输入（其它画师成功后本画师已无工作），不是不可达分支；无参 `pending()` 是既有测试面，非新公开面。
- 第 5 项：「哪个画师待重试」这一事实只由 `artistId` 键表示一次，不再靠全域单值被无关操作改写；一处改动即可隔离，A/B 两画师互不影响。

**回归断言**（沿用 §5.3 脚本 B 的 F02_PENDING_REPRO 结构，新增断言，落在 `tests/integration/library/renamer.test.js`）
- A 改名失败（`NewA` 目标预置障碍）→ `pending(A)` 非空；B 改名成功 → `pending(B)===null` 且 `pending(A)` 仍非空；移除 `NewA` 障碍后执行 A 的原调度回调 → `retry.retried===true`（不再是 `no_pending_rename`），`repo.getFolder(A).rel_path==='NewA'`，A 的文件名与登记路径同步。
- 追加「两画师各自失败、各自成功、各自耗尽」的有界收敛断言，确认 `MAX_RENAME_RETRIES` 按画师分别计数。

**失败注入验证点**：预置 `NewA` 目录使 `existsSync(newDir)` 为真（同名目标已存在的真实失败）；`manualScheduler` 队列按画师分别 flush。

---

### SR-M2-03 图片识别、冲突命名、非法字符映射与再次改名不闭合

**根因（file:line）**
`src/server/library/naming.js` 与 `src/server/library/renamer.js` 之间「可处理图片 / 来源名与本地名 / 冲突后缀 / 已知旧名」四类事实没有单一权威：
- `:17` `IMAGE_NAME` 的 `\.([A-Za-z0-9]+)$` 接受任意字母数字扩展名，而 `:18/22—24` `isImageFileName` 只认图片扩展名 → `parseImageName('456 A.txt')` 返回非 null；`scanner.js:22—40` 据此把 `.txt` 登记 `owned=1`，`renamer.js:34—54` `filePlan` 据此把 `456 A.txt` 改名 `456 New.txt`（F03_NONIMAGE）。
- `:17/55—66` 的 `(.+)` 把 `123 p0 New-1.jpg` 的画师段吃成 `New-1`；`dedupeName`（`:71—79`）正是产出 `-N` 后缀者，但 `parseImageName` 不认识它 → 扫描列入 unattributed、再改名不替换（F03_COLLISION）。
- `:83—97` `replaceArtistName` 的 `olds` 只加入**来源**形式（`A:B`、`standardName`），不加入 `toFolderName(...).localName`（`A_B`）→ 已知旧名 `A:B` 改 `Next` 时 `123 p0 A_B.jpg` 不替换（F03_ILLEGAL_MAP）。
- `renamer.js:184—186` `mergeArtistFolders` 对 `folder === targetName` 直接 `continue` → 目标目录自身作为来源时其中 `123 p0 Old.jpg` 未被处理却返回 `ok`（F03_TARGET_SOURCE）。

**判据**：seq 565/566/572/589/592/593（GM-006/007/063/289/292/293），回 GM_F02.json；落点 `naming.js` / `renamer.js` / `scanner.js`（§7 序号 150/151/157/174/177/178；rule-table 对应行 loc·plan）。替换表算法本身不作为通过条件。

**改法（统一契约，`[选择] R1-05`）**
在 **naming.js 单一权威**内统一四类事实，scanner / renamer 只消费，不再各自另写判定；`renamer.js` 内补目标目录自身的原地改名。

1. **可处理图片**（`naming.js:17—24`、`:55—67`）：`parseImageName` 首先要求 `isImageFileName(name)` 为真且非 `.rot`（否则 `null`）；`IMAGE_NAME` 的扩展名改为与 `IMAGE_EXT` 同一集合（或解析前先过 `isImageFileName`）。这样 `scanner.js:22—40` 的 `parsed===null` 分支与 `renamer.js:34—54` 的 `to=null→保留原名` 分支对 `.txt` 得到同一结论：不登记、不改名、仍不列入 unattributed（非图片元数据文件不列入）。
   - `scanner.js:22—40` **不改其逻辑**，仅因 `parseImageName` 契约收紧而自动正确；与「本地目录名/图片名规则只动 naming.js」（§11）一致。
2. **来源名与本地名**（`naming.js:83—97`）：新增**唯一**展开函数，`replaceArtistName` 用它构造已知名集合；同时修正 `artist===localName` 时保留冲突后缀：
   ```js
   // naming.js 新增（唯一出处）
   function knownArtistNames(oldNames, standardName) {
     const set = new Set();
     for (const n of [...oldNames, standardName]) {
       set.add(String(n));
       set.add(toFolderName(n).localName);   // A:B → A_B 一并纳入
     }
     return set;
   }
   ```
   `replaceArtistName` 用 `knownArtistNames` 取代 `olds`；`localNew = toFolderName(standardName).localName` 不变。
3. **冲突后缀**（`naming.js:17、55—67、71—79、83—97`）：新增**唯一**文法 helper（原件未给具体形式，见 §3 `[选择] R1-05`），`dedupeName` 用它产出、`parseImageName` 用它拆、`replaceArtistName` 用它保留：
   ```js
   // naming.js：冲突后缀唯一文法（形态示例，编码席按同一出处实现）
   const COLLISION = /-(\d+)$/;
   function splitCollision(token) {                 // -> { base, suffix }
     const m = COLLISION.exec(token);
     return m ? { base: token.slice(0, -m[0].length), suffix: m[0] } : { base: token, suffix: '' };
   }
   ```
   - `parseImageName`：`artist` = 逻辑画师名（`splitCollision(artistToken).base`），另返回 `collision`（`-N` 或 `''`）；`stem`/`work`/`page`/`ext` 不变。`123 p0 New-1.jpg` → `artist='New'`、`collision='-1'`。
   - `dedupeName`：只在 `stem` 末尾追加 `-N`（保持 `123 p0 New-1.jpg` 形态），与 `splitCollision` 互逆，保证「生成结果可再次正确识别」。
   - `replaceArtistName`：输出 `${head} ${localNew}${collision}.${ext}`，即 `123 p0 New-1.jpg` → `123 p0 Next-1.jpg`；`artist===localNew` 时仅当 `collision===''` 才返回 `null`（名字已正确）。
   - `taken`/去重仍只在 `filePlan` 一处记一次（第 5 项）。
4. **目标目录自身参与合并**（`renamer.js:184—207`）：删去 `:185` 的 `continue`；当 `folder === targetName` 时，仍用 `filePlan`（`taken` 已含该目录既有文件）生成**原地**改名计划，`from`/`to` 都落在 `targetDir`，仅把 `from!==to` 的项入 `allMoves`/`relUpdates`（`oldRel/newRel` 均为 `${targetName}/...`），无变化项只占 `taken` 不入移动。`isTargetSource` 仍如实返回值。

**改后关键形态汇总**：`naming.js` 一个文件持有「图片识别、来源↔本地名、冲突后缀、已知旧名」四个契约；`scanner.js` 与 `renamer.js` 只调用 `parseImageName` / `replaceArtistName` / `dedupeName` / `toFolderName` / `splitCollision`，无重复表示。

**为何不违反第 2—5 项（逐条）**
- 第 2 项：命名规则纯函数集中在 `naming.js`（§11「本地目录名/图片名规则只动 naming.js」），`scanner.js`/`renamer.js` 单向消费；不跨域、领域仍脱离 UI 可测。
- 第 3 项：四类事实各只有一个权威实现；不新建清洗层、不在扫描后另加旁路、不覆写既有函数；`toFolderName`（seq 592，二审已判本域通过）语义不变，只被新增 helper 复用。
- 第 4 项：四个判定都对应 F03_* 四个**当前代码自产**的真实样例；不做「以后可能」的通用后缀框架；目标目录分支处理的是复现中 `isTargetSource=true` 的真实输入，不是不可达分支。
- 第 5 项：冲突后缀文法、来源/本地映射、可处理图片三件事不再在 scanner 与 renamer 两处各写一份；改替换表或后缀形态只动 `naming.js` 一处。

**回归断言**（沿用 §5.3 脚本 B 四个 F03_* 样例，新增「整改后应然」断言；命名纯函数断言落 `tests/unit/library/naming.test.js`，闭环断言落 `tests/integration/library/renamer.test.js`、必要时 `tests/integration/library/scanner.test.js`）
- F03_COLLISION：`parseImageName('123 p0 New-1.jpg').artist==='New'`、`collision==='-1'`；合并后 `scan()` 的 `unattributed` 不含 `New/123 p0 New-1.jpg`；再改 `Next` 后目录名集合含 `123 p0 Next.jpg` 与 `123 p0 Next-1.jpg`，不含 `New-1` 残留。
- F03_NONIMAGE：`456 A.txt` 不出现在 `repo.listFiles(id)` 的 `rel_path`，改名后目录内仍为 `456 A.txt`（未被改成 `456 New.txt`），`registered` 不含它。
- F03_ILLEGAL_MAP：`oldNames:['A:B']`、目录 `A_B`、改 `Next` 后目录内为 `123 p0 Next.jpg`（`A_B` 被替换且 592 映射未被误当成画师名）；`toFolderName('A:B').sourceName==='A:B'`、`localName==='A_B'` 仍成立。
- F03_TARGET_SOURCE：`isTargetSource===true` 时 `ok===true` 且 `123 p0 Old.jpg` 已按 `oldNames` 完成应有命名处理，不报「处理了却跳过」。
- 追加「生成名二次可消费」闭环：`rename→scan→rename` 连续两次，`unattributed` 始终为空、`local_file` 路径与目录名始终一致、文件 SHA256 集合不变。

**失败注入验证点**：无需错误注入，四个样例本身即当前代码自产/自接受的输入；断言「生成结果可再次正确识别与替换」的闭环（二次 scan + 二次 rename）。

---

### SR-M2-04 目录持续同步没有消费者，启动也未扫描新增文件

**根因（file:line）**
- `src/server/main.js:26—31` 启动只调 `library.presence.verifyPresence()`，未调 `scanner.scan()`；F04 实跑 `startupRegistered:0`。
- `src/server/library/scanner.js:45—86` 的 `scan()` 把「目录层增删同步」与「目录内文件扫描」写在同一个函数里，唯一产品消费者是 `library/routes.js:45—49` 的手动 rescan；`src` 全量无任何持续触发器 → 运行中新增第二个目录 `afterAddingWithoutRefresh:1`。
- `tests/integration/library/scanner.test.js:70—108` 每次变化后都主动 `scan()`，冒充「持续/启动」验证。

**判据**：seq 574（GM-079）、575（GM-080），回 GM_F02.json；落点 `scanner.js`（§7 序号 159/160、§11「扫描时机只动 scanner.js」）。两义务是**不同触发时机**：目录层整体增删须持续同步；已有目录内部文件增删只在启动/手动刷新扫描，不持续监听单文件。

**改法（两时机分离，`[选择] R1-02`）**
1. `src/server/library/scanner.js:45—86` 把 `scan()` 的目录层部分抽成**唯一** `syncFolders()`，文件扫描抽成内部 `scanFiles()`；`scan()` = `syncFolders()` + `scanFiles()`：
   ```js
   // scanner.js 改后形态（伪码）
   function syncFolders() {                 // 目录层唯一权威实现，不读单文件内容
     const status = pathConfig.status();
     if (!status.pathAvailable) return { reason: 'path_unavailable', frozen: true, added: [], removedFolders: [] };
     // 仅 readdirSync(root) 取直接子目录名；新增→ensureArtistFromFolder/upsertFolder；缺席→removal.removeArtist
     return { reason: 'ok', frozen: false, added, removedFolders };
   }
   function scanFiles() {                  // 逐文件夹 scanFolderFiles（现有 :11—43 逻辑不动）
     ... return { unattributed, updated };
   }
   function scan() {
     const f = syncFolders();
     if (f.frozen) return { ...f, unattributed: [], updated: [] };
     return { ...f, ...scanFiles() };
   }
   return { scan, syncFolders };
   ```
   `scan()` 对外返回值/字段不变（既有 `scanner.test.js`、`routes.js` rescan 不受影响）；`syncFolders()` **不**调用 `scanFolderFiles`，因此不含内部文件变化。
2. `src/server/library/routes.js:15—23` `createLibraryServices` 新增注入协作 `scheduleRecurring`（与既有 `fsOps`/`schedule` 同型，默认 `setInterval` + `unref`；周期取值为工程实现细节常量，登记为常量、不作为验收阈值），装配完成后注册 `scheduleRecurring(() => scanner.syncFolders())`。返回面不变（仍 `{ repo, pathConfig, scanner, renamer, presence, removal }`）。
3. `src/server/main.js:26—31` 在启动回调中于 presence 之前/并列调用一次 `library.scanner.scan()`（启动全量：目录层 + 内部文件）；持续重复协调由第 2 点的 `scheduleRecurring` 承担，二者是不同时机。
4. `src/server/library/routes.js:44—49` rescan 仍调 `scanner.scan()`（手动刷新时机，不变）。

**为何不违反第 2—5 项（逐条）**
- 第 2 项：目录同步与文件扫描仍只在 `scanner.js`；触发时机由组合根/装配注入，库域不反向 import；`scheduleRecurring` 可注入，领域测试可脱离真实定时器。
- 第 3 项：目录层同步只有 `syncFolders()` 一个实现，被 `scan()` 与持续 tick 共同消费；不新建第二套扫描、不覆写路由、不后置迁移。
- 第 4 项：`syncFolders` 只读根目录的直接子目录名（不 stat 单文件、不注册 `fs.watch`），不是「持续监听单文件」；`path_unavailable` 冻结是既有 577 真实分支，不是新增校验；启动 `scan()` 有组合根真实调用方。
- 第 5 项：时机分离后，「目录层增删」与「内部文件增删」各只有一个触发点；改同步周期只动一个注入常量，改文件识别只动 `naming.js`（与 SR-M2-03 共用）；`scan()` 复用 `syncFolders()` 而非复制目录逻辑。

**回归断言**（沿用 §5.4 脚本 C 的 F04_STARTUP_CONTINUOUS_REPRO 结构，运行**未改写 main.js** 的 VM 宿主；断言落 `tests/integration/library/scanner.test.js`，并新增一条组合根接线断言）
- 启动前盘上已有 1 个画师目录 → 启动后 `repo.countFolders()===1`（启动全量扫描），不再为 0；且该目录内图片被登记（启动同时扫内部文件）。
- 运行中无刷新新增第 2 个目录 → 在观察窗口内 `repo.countFolders()===2`（持续目录层同步生效）；新增目录的内部图片**不**在该轮同步里被登记，须到下一次 `scan()`（启动/刷新）才登记，证明两时机不同。
- 持续期间 `fs.watch`/`fs.watchFile`/监听类 API 出现次数为 0（静态断言，复用 `domain-boundary.test.js` 同型扫描，不新建文件）。
- 手动 `POST /api/library/rescan` 仍同时更新目录层与内部文件层；`scanner.test.js` 既有「每次主动 scan」用例保持，不把主动调用冒充启动接线（新增的 VM 实跑断言才是接线证据）。

**失败注入验证点**：`pathConfig.status().pathAvailable===false` 时 `syncFolders()` 返回 `frozen:true` 且不触发批量删除（577，既有行为保持）；`scheduleRecurring` 注入受控 tick（测试用手动触发，不用真实等待），证明「无用户动作也被发现」。

---

### SR-M2-05 真实标准名变更后不会触发自动本地改名，renamer 仅测试可达

**根因（file:line）**
- `src/server/identity/routes.js:54—56` PATCH `/api/accounts/:id` → `applyAccountChange(repo, id, body)`（`identity/binding.js:271—281`）→ `renamePlatformAccount`（`identity/names.js:42—53`）确实把标准名改为 `New`，但 `src` 全量无 `renameArtistFolder` / `mergeArtistFolders` 的产品消费者（F05：标准名 New、目录仍 Manual、`pending:null`）。
- `src/server/library/routes.js:25—79` 五个库域路由都不消费 `services.renamer`；`renamer.test.js:118—136` 直接显式调用 renamer，绕过触发链。
- 二审 §7 另要求：`mergeArtistFolders` 也须有本批真实消费者，不能只测试可达。

**判据**：seq 567/589/593（GM-008/289/293），回 GM_F02.json；落点 `renamer.js`（§7 序号 152/174/178）、跨域调用点 `construction-plan.md` §3.3。§2.5/§3.1 既定 **`library` 依赖 `identity` 单向**（§3.1 模块表 `library` 允许依赖 `db`、`identity`；`identity` 允许依赖仅 `db`/`platform`）。

**改法（组合根注入回调，`[选择] R1-01`；不得引入 identity → library 反向依赖）**

接线方式：**依赖倒置 + 组合根注入**，identity 不 import library，静态依赖图仍只有 `library → identity` 单向。

1. `src/server/library/renamer.js:216—221` 新增**一个**用例编排函数 `syncArtistFolderName`（renamer 既有「改名/合并/失败分支」职责内，不是新任务系统）；它是 `renameArtistFolder` 与 `mergeArtistFolders` 的**唯一产品消费者**，使两者都获得本批真实调用方：
   ```js
   // renamer.js 返回面新增（伪码）
   function syncArtistFolderName({ artistId, standardName, oldNames = [] }) {
     const folder = repo.getFolder(artistId);
     if (!folder) return { ok: false, reason: 'no_folder' };   // 身份画师无本地目录：真实可达，非不可达分支
     const { localName: targetName } = toFolderName(standardName);
     if (folder.rel_path === targetName) return { ok: true, renamed: false, reason: 'already_current' };
     if (fsOps.existsSync(path.join(root(), targetName))) {
       return mergeArtistFolders({ artistId, sourceFolders: [folder.rel_path, targetName], standardName, oldNames });
     }
     return renameArtistFolder({ artistId, standardName, oldNames });
   }
   ```
   `renameArtistFolder` / `mergeArtistFolders` 的签名与语义**不变**（既有 `renamer.test.js` 直接调用它们不受影响）。
2. `src/server/identity/routes.js:21` `createIdentityRoutes({ repo, onStandardNameChanged })` 新增**必需**回调参数（组合根提供，有真实调用方，非无调用方公开面、非「以后可能」回退）；`:54—56` PATCH handler 在 `applyAccountChange` 返回后编排（事务已 COMMIT，避免 FS 操作落在身份事务内）：
   ```js
   handler: ({ params, body }) => {
     const result = applyAccountChange(repo, requireId(params), body);
     if (result.standardName !== undefined) {           // 仅改名路径返回 standardName，真实字段判定
       onStandardNameChanged({
         artistId: result.account.artist_id,
         standardName: result.standardName,
         oldNames: repo.listNames(result.account.artist_id).map((n) => n.name), // 同域只读，含 556 历史别名
       });
     }
     return result;
   }
   ```
   `identity/binding.js`、`identity/names.js`、`identity/repository.js` **逐字节不动**（三个 `[选择]` 载体与既有方法字节不重写）；`oldNames` 取自身份域既有只读 `listNames`，不跨域读库域表。
3. `src/server/main.js:13—24` 组合根定义并注入回调体：
   ```js
   const onStandardNameChanged = ({ artistId, standardName, oldNames }) =>
     library.renamer.syncArtistFolderName({ artistId, standardName, oldNames });
   ...createIdentityRoutes({ repo, onStandardNameChanged }),
   ```
   仅 `main.js` 同时 import 两域，identity 侧只见一个抽象回调名 `onStandardNameChanged`，不出现任何 `library` 符号。
4. 测试装配点适配：`tests/integration/identity/routes.test.js` 中调用 PATCH /api/accounts/:id 的 `createIdentityRoutes({repo})` 注入 spy/stub 回调；仅构造路由表做 `.map/.filter` 的调用点（schema-negative / repository 测试）无 handler 调用、不受影响；`tests/integration/library/_fixture.js` 不触发 PATCH-displayName，无需改动。

**为什么这不算 identity → library 反向依赖（回答架构问题）**
- 静态 import 图：`identity/routes.js` 只 import `../errors.js` 与 `./binding.js`/`./conflicts.js`，**没有**任何 `library` import；`library` 侧仍按 §3.1 依赖 `db` 与 `identity`（`scanner.js→identity/repository.js#ensureArtistFromFolder`、`removal.js→clearForArtist`）。方向未反转。
- 运行时：identity PATCH 用例调用的是一个**注入的函数引用**（抽象钩子），该引用的具体实现由组合根 `main.js` 在装配时绑定到 `library.renamer`。这是标准依赖倒置，不是域间直接调用对方用例函数，故不违反 §3.2 纪律 3「禁反向 import」。
- 新增线路均有真实调用方：`onStandardNameChanged` 被 PATCH 用例调用、被 main.js 提供；`syncArtistFolderName` 被回调体调用；`renameArtistFolder`/`mergeArtistFolders` 被 `syncArtistFolderName` 调用。不存在「无调用方的公开面」（第 4 项）。
- 未新增平行绑定/改名端点、未覆写仓储方法、未增加第二条绑定入口（§5.5 裁定一保持）；§5.1 端点表不变。

**为何不违反第 2—5 项（逐条）**
- 第 2 项：依赖单向保持（`library→identity`）；接线是组合根薄装配，领域仍可脱离 UI 测试；`renamer.js` 内编排、`identity/routes.js` 内用例编排，分层清晰。
- 第 3 项：自动改名只有 `syncArtistFolderName → rename/merge` 一条权威链；不覆写 `applyAccountChange`/`renamePlatformAccount`、不建平行端点、不用后置迁移；`binding.js`/`names.js`/`repository.js` 零改动。
- 第 4 项：`no_folder` 对应「有身份画师、无本地目录」的真实状态；`already_current` 对应已是新名；`result.standardName !== undefined` 是改名路径的真实返回字段；都不是为「以后可能」写的回退或不可达分支。回调是必需参数、有调用方，不是无调用方公开面。
- 第 5 项：「标准名变更要驱动本地改名」这一事实只在 `syncArtistFolderName` 表示一次；`oldNames` 只用身份域既有 `listNames`，不在两域各存一份；改接线只动 `main.js` 一行 + `identity/routes.js` 一个 handler。

**回归断言**（沿用 §5.4 脚本 C 的 F05_AUTORENAME_REPRO 结构，**运行未改写 main.js** 的 VM 宿主；断言落 `tests/integration/library/renamer.test.js` 与 `tests/integration/identity/routes.test.js`，不新建文件）
- 真实 `POST /api/accounts` 建账号 → 真实 `PATCH /api/accounts/:id` 把 displayName 改为 `New` 后，断言 `identity.currentName(id)==='New'`，且**不靠手工 rescan**：`repo.getFolder(id).rel_path==='New'`、`fs.existsSync(root/New)===true`、目录内图片名为 `123 p0 New.jpg`、`repo.listFiles(id)` 的 `rel_path` 均以 `New/` 开头、`renamer.pending(id)===null`（或按 SR-M2-01 失败语义如实为待重试）。
- 以 VM 运行未改写 `main.js`（注入临时图库/内存库/无 socket listen）断言组合根确已注入同一回调：PATCH 走到目录/文件/登记同步结果，防止「只在测试里显式接线、生产入口仍无消费者」。
- 追加合并消费者断言：预置目标名目录已存在时 PATCH 走 `mergeArtistFolders`，`isTargetSource`/`moved` 如实，目录与登记同步。
- 不改动 §5.4 脚本 C 的复现输出文字；上述为整改后的新增应然断言。

**失败注入验证点**：PATCH 前目标 `New` 目录已存在（触发 merge 分支）；SR-M2-01 的 rmdir/DB 注入在此链路下同样可复跑，确认失败时旧路径可用、且身份事务已提交不被 FS 失败卷回。

---

### SR-M2-06 setImmediate 只延后开工，整个存在性核验仍阻塞事件循环

**根因（file:line）**
`src/server/library/presence.js:35—45` `verifyPresence` 把整个 `check()`（`:19—31`）塞进一个 `setImmediate`；`check()` 内 `:22—30` 对 `repo.listAllFiles()` 做 **同步** `statSync` + SQL 循环，期间不让出事件循环。F06：4 次 25ms 慢 stat 连续占主线程约 101ms，同时排入的普通 `setImmediate` 回调到全部检查后才运行。`presence.test.js:63—67` 只验「开工前微任务先完成」，证不了「核验期间不阻塞」。

**判据**：seq 586（GM-252），回 GM_F02.json；落点 `presence.js`（§7 序号 171、§2.5「后台任务」）。二审明令：不新增武断性能数值门槛、不强制某一线程/任务实现方式、不得引入工作线程或外部依赖、仍只回写 `present`。

**改法（逐条让出，`[选择] R1-03`）**（`src/server/library/presence.js:19—45`）
把 `check()` 改为 async，在**每条记录之间**让出一次事件循环；`verifyPresence()` 直接返回该 Promise。保序与一致性说明见下。

```js
// presence.js 改后形态（伪码）
const yieldToLoop = () => new Promise((r) => setImmediate(r));  // 无 worker、无外部依赖

async function check() {
  const root = pathConfig.root();
  const files = repo.listAllFiles();        // 单次快照：同一文件只处理一次
  const updates = [];
  for (const f of files) {                 // 按快照顺序，保序
    const present = isFile(fsOps, path.join(root, f.rel_path));  // 保留每文件 statSync，注入仍可生效
    const next = present ? 1 : 0;
    if (next !== f.present) {             // 仅比对快照值，不重复读、不丢更新
      repo.setFilePresent(f.id, present); // 仍只回写 present（569）
      updates.push({ relPath: f.rel_path, present });
    }
    await yieldToLoop();                 // 核验进行中让出，正常事件循环服务可推进
  }
  return { checked: files.length, updates };
}
function verifyPresence() { return check(); }   // 异步启动，首个 await 前不占循环
```

- **保序**：`files` 是启动时一次 `listAllFiles()` 快照，按该快照顺序逐条处理，`await` 只在两条之间发生，不改变顺序。
- **一致性**：同一文件只出现在快照一次 → 不会重复写；是否回写只看快照里的 `f.present` 与本次 stat 结果，不让出期间别处改写造成「更新丢失」的判定漂移；`updates` 累积全部差异后随 Promise 返回，「更新不丢」。
- 仍只调 `repo.setFilePresent`，不碰作品记录/下载历史（569）；不引入 `worker_threads`、不引入第三方依赖、不设任何 ms 阈值。
- `isFile`（`:9—16`）与 `pathConfig` 用法不变；手动刷新 rescan 仍 `await presence.verifyPresence()`（`library/routes.js:48`），启动仍 `.catch(...)`（`main.js:30`），签名兼容。

**为何不违反第 2—5 项（逐条）**
- 第 2 项：`presence.js` 单文件内改运行方式，依赖不变、领域可脱离 UI 测（注入 `fsOps` 慢 stat 仍是纯内存夹具）。
- 第 3 项：`present` 回写仍只此一处；不新建后台任务框架、不覆写仓储、不用后置迁移。
- 第 4 项：`setImmediate` 让出是既有机制（原文件已用），不是新增判定/校验；无性能数值断言、无不可达分支。
- 第 5 项：「查哪些文件」由单次快照表示一次；改让出粒度只动 `check()` 一个循环，不动路由与仓储。

**回归断言**（沿用 §5.4 脚本 C 的 F06_BLOCKING_REPRO 结构，新增「整改后应然」断言，落 `tests/integration/library/presence.test.js`）
- 注入每次 25ms 慢 stat、核查 4 条记录；与 `verifyPresence()` **同时**排入一个普通 `setImmediate` 观察回调；断言在 4 次 stat 全部完成之前观察回调**已运行**（`observerHadRunAtCheckCompletion===true`），证明核验期间事件循环能推进。
- 断言 `checksBeforeObserver < 4`（至少一次让出生效）；断言 `updates.length` 与缺失条数一致、每条 `local_file.present` 正确、作品记录/下载历史相关列未变、同一文件不被写两次（用 `setFilePresent` 调用计数或快照差集）。
- **不**断言任何 `observerDelayMs` 具体数值（不新增武断性能门槛）。

**失败注入验证点**：`fsOps.statSync` 每次忙等 25ms（复现慢文件系统，非生产基准）；记录数 4；观察回调为普通 `setImmediate`。

---

### SR-M2-07 纠错清单重复目标未被保护，覆盖后回滚再次失败，登记仍指缺失源文件

**根因（file:line）**
- `src/server/library/repair.js:22—49` `buildRepairPlan` 的 `targetConflict` 只调 `targetIsSafe`（`:14—18`）检查**盘上既存**目标；清单内两项拟定同一 `B/same.jpg` 时二者都 `false`（F07：`planConflicts:[false,false]`），移动前无法识别重复目标。
- `:72—79` 执行循环 `renameSync(srcAbs, dstAbs)` 不复查目标，逐项移动静默覆盖先到目标；`:81—87` 事务内两条记录改同一 `rel_path` 触发 UNIQUE 失败。
- `:89—94` catch 里 `for (const m of moves.reverse()) fsOps.renameSync(m.dstAbs, m.srcAbs)` 第二次逆移抛 `ENOENT`，直接跳出，**`:91—93` 备份恢复循环不再执行**；`A/123 A.jpg` 缺失而记录仍 `present=1` 指向它。
- `src/server/library/routes.js:63—76` 的 `POST /api/library/repair/:id/apply` 是真实对外可调用端点（§5.1 第 279 行在册），本项审的是「M2 已建且对外可调用的底层安全执行器」，不是 M4 完整人工审核工作流。

**判据**：seq 497 / G-CAND-518，回 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`（数组 [496]）：批准后执行须有重复目标/既存文件保护、源 SHA256、完整备份或等效快照、必要失败恢复。497 全流程逐条验收仍属 M4，本项只落 M2 已建执行器的安全义务。

**改法（边界：不延后 M4，`[选择] R1-04`；清单/执行器内最小实现）**
1. `src/server/library/repair.js:22—49` `buildRepairPlan` 在生成 `items` 时追加**清单内重复目标**识别（移动前即可识别）：
   ```js
   // 改后形态（伪码）：先收集所有 targetRelPath，重复者 targetConflict=true；既存目标仍由 targetIsSafe 判
   const counts = new Map();
   for (const c of corrections) counts.set(c.targetRelPath, (counts.get(c.targetRelPath) ?? 0) + 1);
   // 每个 item：targetConflict = (counts.get(target) > 1) || !targetIsSafe(fsOps, root, target)
   ```
   既有 `targetIsSafe`（既存文件保护）不动，二者合并为同一 `targetConflict` 字段（不新增第二套字段）。
2. `src/server/library/repair.js:63—71` 第一循环已有 `if (item.targetConflict || !targetIsSafe(...)) throw new Error('target_unsafe')`（`:65`），无需改判据——重复目标在清单阶段已置 `true`，故**在任何 `copyFileSync`/`renameSync` 之前**即拒绝；另在 `:72—79` 移动循环用局部 `claimedTargets` Set 兜底同一 `dstAbs` 不重复移动（清单已保证，这里只防陈旧 plan 传入，不新增公开面）。
3. `src/server/library/repair.js:89—94` 失败恢复改为「不让一次逆移失败跳过恢复、并如实返回」：
   ```js
   } catch (err) {
     for (const m of [...moves].reverse()) {           // 逐项容错，不因 ENOENT 跳出
       try { if (fsOps.existsSync(m.dstAbs)) fsOps.renameSync(m.dstAbs, m.srcAbs); }
       catch (e) { /* 记录该源恢复失败，继续其余项 */ }
     }
     for (const b of backups) {                        // 其余已备份源一律恢复
       if (!fsOps.existsSync(b.srcAbs)) fsOps.copyFileSync(b.backupAbs, b.srcAbs);
     }
     return { applied: 0, reason: err.message, operations: [], recovered: /* 如实登记 */ };
   }
   ```
   - 逆移与备份恢复都遍历**全部**项，任一失败不中断循环；`finally`（`:95—100`）空目录清理不变。
   - 返回体如实登记失败与恢复情况，不抛异常穿透、不伪报 applied。
4. `src/server/library/routes.js:63—76` **不改**：端点保留、仍把 `body.plan`/`approved` 交给 `applyRepairPlan`。重复目标保护落在清单/执行器内，不动路由。

**边界回答（架构问题）**：**不延后到 M4**。理由：(a) 该端点已在 §5.1 端点表第 279 行在册、已由 `library/routes.js` 真实对外提供，延后等于删除/架空一个已交付端点，与 §5.1 直接冲突；(b) 缺陷在 M2 已建的 `repair.js` 清单/执行器内，按「修法落回既有职责」应就地修，延后或另建执行器都属后置修缮/补丁套补丁（第 3 项）；(c) 二审 §7 明确「这是当前真实路由支持输入的安全义务，不是为未来接口加多余校验」。需改文件仅 `repair.js`（+ 回归断言落 `tests/integration/library/routes.test.js` 既有 repair 用例），**不与 §5.1 端点表冲突，端点一字不改**。M4 的 497 逐条验收工作流、清单持久化、审核事项仍不回流（§5 不改清单）。

**为何不违反第 2—5 项（逐条）**
- 第 2 项：改动全在 `repair.js` 库域执行器内，路由/仓储不变，领域可脱离 UI 用临时图库测。
- 第 3 项：重复目标与既存目标保护、备份、恢复都只有这一处权威实现；不新建修补执行器、不依赖后置迁移、不覆写路由。
- 第 4 项：重复目标是 F07 两个真实已登记源 + 同一明确目标的真实输入；`claimedTargets` 只针对已批准清单的真实执行路径，不是为未来接口加校验；逆移容错分支对应复现中 `ENOENT` 真实失败点，不是不可达分支。
- 第 5 项：「目标是否被占用」这一事实由清单一次算出 `targetConflict`，不在执行循环另写一套判定；失败恢复两条循环各司其职，改恢复策略只动 catch 一处。

**回归断言**（沿用 §5.5 脚本 D 的 F07_DUPLICATE_TARGET_REPRO 结构，新增「整改后应然」断言，落 `tests/integration/library/routes.test.js` 既有 repair 用例，不新建文件）
- `buildRepairPlan` 两项同 `B/same.jpg` → `plan.items.map(i=>i.targetConflict)` 含 `true`（至少重复项被标），不再 `[false,false]`；既存目标样本仍 `true`。
- `applyRepairPlan({..., approved:true})` 不抛异常穿透、`result.applied===0`、`result.reason==='target_unsafe'`；`A/123 A.jpg` 与 `A/124 A.jpg` 均仍存在且内容分别为 `first-image`/`second-image`；`B/same.jpg` 不存在；两条 `local_file` 记录 `present=1` 且 `rel_path` 仍指向 A 下原路径；备份目录无半写入的孤立目标。
- 追加「移动中途注入失败」断言：在 `renameSync`/事务处注入一次失败后，断言所有已备份源被恢复、其余已备份源恢复不被一次 `ENOENT` 跳过、返回体如实登记 `applied:0` 与恢复情况、记录指向的源文件均存在。
- 保留既有 `F07_BACKUP_REPRO`（§5.4 脚本 C）对 `0.bak` 快照的观察，不凭「旧备份须永久保存」的未授权假设另立断言。

**失败注入验证点**：两项同目标（清单阶段）；事务 UNIQUE / 第二次逆移 `ENOENT`（执行阶段，验证恢复不跳出）；既存 `B/same.jpg`（既存目标保护）。

---

## 2. 接缝变更登记表（新增/变更的跳域调用，含方向）

> 对应 `construction-plan.md` §3.2 纪律 3 / §3.3「新增一处登记一行」。以下 6 行均为本次新增接线，**编码席须逐行登记后方可落笔**；`library → identity` 既定单向不变，未出现 `identity → library` 的 import。既有 `library/scanner.js → identity/repository.js#ensureArtistFromFolder`、`library/removal.js → clearForArtist`、`library/routes.js rescan → scanner.scan()` 三处不变更，不重复登记。

| # | 调用方 | 被调方 | 方向 | 性质 / 用途 | 关联项 |
|---|---|---|---|---|---|
| S1 | `src/server/main.js`（组合根） | `createIdentityRoutes({ repo, onStandardNameChanged })` | 组合根 → identity（装配注入） | 注入标准名变更后的回调；identity 不 import library | SR-M2-05 |
| S2 | `src/server/identity/routes.js`（PATCH `/api/accounts/:id` 用例，`applyAccountChange` 返回后） | `onStandardNameChanged` 抽象钩子（携带 `artistId`/`standardName`/`oldNames`；`oldNames` 取同域 `repo.listNames`） | identity 用例 → 抽象钩子 | 从真实变更入口编排；事务 COMMIT 之后触发，不把 FS 操作放进身份事务 | SR-M2-05 |
| S3 | `onStandardNameChanged` 回调体（定义于 `src/server/main.js`） | `src/server/library/renamer.js#syncArtistFolderName` | 组合根 → library | 唯一 renamer 产品消费者；`renameArtistFolder`/`mergeArtistFolders` 由此获得真实调用方 | SR-M2-05 |
| S4 | `src/server/library/renamer.js#syncArtistFolderName` | `renameArtistFolder` / `mergeArtistFolders` | 库域内部分派（同文件，非跳域） | 按实际目录状态二选一，不新增任务系统 | SR-M2-05 |
| S5 | `src/server/main.js`（启动回调） | `src/server/library/scanner.js#scan` | 组合根 → library | 启动全量：目录层 + 内部文件（与持续同步不同时机） | SR-M2-04 |
| S6 | `createLibraryServices`（`src/server/library/routes.js`，注入 `scheduleRecurring`） | `src/server/library/scanner.js#syncFolders`（重复 tick） | 组合根/库域装配 → library | 目录层持续协调；无 `fs.watch`、不读单文件 | SR-M2-04 |

登记要点：
- 6 行均有真实调用方，无「无调用方公开面」（第 4 项）；S1/S3 是组合根装配、S2 是用例编排、S4 是同域分派、S5/S6 是组合根触发时机。
- `identity/binding.js`、`identity/names.js`、`identity/repository.js` 不作为任何接缝的被改方：三个 `[选择]` 载体与既有方法字节不变（硬约束 2）。
- `scan()` 内部复用 `syncFolders()` 属同模块结构（目录层同步唯一实现），不是新跳域调用，未计入上表。

---

## 3. `[选择]` 清单（仅新增项，逐条理由与替代方案）

> 三个既有 `[选择]`（A/B/C）与 `construction-plan.md` §10 的 12 项、§10.1 的 D1—D3 **全部不变、不改选**。以下 7 项是本次整改中「原件未写」的落地方式登记；**均为落地方式，不作为通过条件**，判据只回 02 原件与 §0.1 五项。不新增未标 `[选择]` 的工程决定。

| # | `[选择]` 事项 | 取法 | 理由 | 替代方案（及不取原因） |
|---|---|---|---|---|
| R1-01 | SR-M2-05 接线落点与方式 | 组合根注入 `onStandardNameChanged` 回调；落点 `identity/routes.js` PATCH 用例（`applyAccountChange` 返回后）；`library/renamer.js` 增 `syncArtistFolderName` 作为 rename/merge 唯一产品消费者 | identity 不 import library，静态仍 `library→identity` 单向；从真实变更入口接通；merge 也获真实消费者；不覆写仓储、不建平行端点 | (a) `identity/repository.js` 级通用 `onNameChanged` 事件钩子——放大公开面、会触发非改名用例，且改动 M0/M1 既有方法；(b) 在 PATCH 路由内直接 import/调用 library——形成 identity→library 反向依赖，违反 §3.1/§3.2；(c) library 侧定时轮询 `currentName` 变化——新增旁路触发机制，违反第 3 项；(d) 在组合根里覆写已建路由 handler——补丁式旁路 |
| R1-02 | SR-M2-04 目录持续同步机制与时机 | 注入 `scheduleRecurring` 驱动 `scanner.syncFolders()` 重复协调；启动/手动刷新走 `scanner.scan()`（含内部文件）；两时机分离，周期取值登记为常量实现细节 | 无 `fs.watch`（不违反 §12 / seq 575）；`syncFolders` 只枚举根目录直接子目录名、不 stat 单文件，故不是「持续监听单文件」；目录层同步唯一实现；可注入受控 tick 便于测试 | (a) `fs.watch(root)` 监听目录——违反「不注册文件系统监听」；(b) 每个 `/api` 请求前做目录同步——F04 被动观察窗口（无任何请求）下目录新增不被发现，不满足「持续」；(c) 把内部文件也纳入重复扫描——违反「内部单文件不持续监听」与两时机分离；(d) 继续靠测试主动 `scan()` 冒充——二审明令禁止 |
| R1-03 | SR-M2-06 让出机制 | 单次 `listAllFiles()` 快照、按序逐条处理、每条之间 `await` 一个 `setImmediate` 让出；保留每文件 `statSync`，`verifyPresence()` 返回 Promise | 无 worker/外部依赖（二审硬约束）；保序（快照顺序不变）、一致性（同一文件只处理一次、更新不丢、仍只回写 present）；可注入慢 stat 复现 | (a) 全量 `fs.promises.stat` 异步——会绕开复现注入的 `statSync`，且改动大于必要；(b) 固定分批 chunk——引入武断批大小；(c) `worker_threads`/第三方调度库——明令禁止；(d) 维持现状只 `setImmediate(check)`——即被阻断的缺陷 |
| R1-04 | SR-M2-07 边界 | **不延后 M4**：保留 §5.1 在册端点与 `repair.js` 执行器，就地做清单内重复目标 + 既存目标保护 + 失败恢复最小实现 | 端点已交付且真实可调用、缺陷在 M2 已建执行器内，修法落回既有职责；延后或另建执行器属后置修缮/补丁；不与 §5.1 冲突（端点一字不改） | (a) 把 `POST /library/repair/:id/apply` 延后到 M4——与 §5.1 第 279 行端点表直接冲突，需改 `library/routes.js`/§5.1/候选端点枚举，且是把已暴露缺陷推给后置；(b) 新建独立「安全执行器」文件——违反「整改不得靠新建文件装修补」与单一权威实现；(c) 靠后置迁移修缮基线——第 3 项禁止 |
| R1-05 | SR-M2-03 命名契约的冲突后缀与来源/本地名表示 | 在 `naming.js` 用**单一** `splitCollision` 文法（尾部 `-N`）统一 `dedupeName` 产出、`parseImageName` 拆分、`replaceArtistName` 保留；`knownArtistNames` 统一把来源名展开为「来源 + 本地」两形式；`parseImageName` 先过 `isImageFileName` | 原件未给冲突后缀具体形式与来源/本地名对应在替换中的用法；单一出处保证「生成结果可再次正确识别与替换」，四类事实不再在 scanner/renamer 两处重复表示（第 5 项）；`toFolderName`（592 已通过）语义不变 | (a) 把冲突后缀放到编号段（如 `123-1 p0 New.jpg`）——改变 565/593「保留原始编号/页码/格式」的可读形态；(b) 解析时枚举所有 olds 的 `-N` 变体——把同一事实散在扫描与改名两处；(c) 在 scanner 后加清洗层——第 3 项禁止的新旁路；(d) 不改 `parseImageName` 只在 renamer 特判 `.txt`——可处理图片契约仍不统一 |
| R1-06 | SR-M2-01 失败处理范围 | `doRename` 单一 `try`（mkdir→move→rmdir→DB 事务）配单一 rollback；DB 事务最后执行；失败恢复「旧目录存在含原图、DB 指旧 rel_path、newDir 已清」 | 两个复现失败点（rmdir EPERM / DB ABORT）都在同一范围被覆盖；失败返回时承诺的旧路径真可用；不靠后置扫描标缺失掩盖 | (a) 两段式提交/临时目录 + 后置切换——引入新中间状态与旁路；(b) 失败后置扫描用缺失标记兜底——二审明令禁止；(c) 新建补偿任务/后台修缮——补丁套补丁；(d) 仅给两个失败点各加 if 补丁——同一规则多个权威实现 |
| R1-07 | SR-M2-02 待重试隔离容器 | `Map<artistId, job>`；`schedule` 回调闭包绑定 `artistId`；`pending(artistId)` 查询；成功/耗尽只 `delete(artistId)` | 按画师隔离是整改要求指定；Map 是最小容器，不新增通用任务系统；`pending()` 无参仍返回 null 兼容既有用例 | (a) 单一数组 + 遍历过滤——生命周期判定散在多处；(b) 通用任务队列/事件总线——§12 负向清单禁止；(c) 每画师独立对象字面量集合——需要额外的键管理，等价但更散 |

---

## 4. 施工顺序与依赖

1. **纯函数层先行**：`src/server/library/naming.js`（SR-M2-03 四类契约）→ 先在 `tests/unit/library/naming.test.js` 跑四个 F03_* 样例闭环。命名是 renamer/scanner 的公共依赖，必须先收敛。
2. **renamer 失败语义与隔离**：`src/server/library/renamer.js`（SR-M2-01 单一失败范围 → SR-M2-02 `Map` 隔离 → SR-M2-03 目标目录原地改名 → SR-M2-05 `syncArtistFolderName` 编排）。顺序原因：SR-M2-05 的编排调用 `renameArtistFolder`/`mergeArtistFolders`，须先让二者失败安全、按画师隔离、命名闭合。回归断言落 `tests/integration/library/renamer.test.js`。
3. **接线层（依赖 1、2）**：`src/server/identity/routes.js`（注入回调 + PATCH 编排）→ `src/server/main.js`（回调体 + 启动 `scan()`）→ `src/server/library/routes.js`（`scheduleRecurring` 注入 + 持续 tick，与 SR-M2-04 合并改一次）。此步严格按 §2 接缝表 S1—S6 逐行登记后落笔；`binding.js`/`names.js`/`repository.js` 零改动。
4. **scanner 两时机（依赖 3 的装配注入）**：`src/server/library/scanner.js` 抽 `syncFolders()`/`scanFiles()`、`scan()` 复用；回归断言落 `tests/integration/library/scanner.test.js`（含 VM 实跑未改写 `main.js` 的启动/持续断言）。
5. **presence 异步化（独立）**：`src/server/library/presence.js`；断言落 `tests/integration/library/presence.test.js`。与其它项无耦合，可并行。
6. **repair 保护（独立）**：`src/server/library/repair.js`（清单重复目标 + 执行器兜底 + catch 完整恢复）；断言落 `tests/integration/library/routes.test.js` 既有 repair 用例。
7. **测试装配点适配（依赖 3）**：`tests/integration/identity/routes.test.js` 调用 PATCH-displayName 的装配点注入 spy/stub 回调；仅构造路由表的调用点不动。
8. **全量回归**：
   - `node tools/verify-batch-plan.mjs`（末行 `PASS V1–V7`）
   - `node tools/verify-schedule.mjs`（末行 `PASS SCHEDULE（55 项 / 1120 条）`）
   - `node tools/verify-batch-table.mjs B03`（末行 `PASS BATCH-TABLE B03`）
   - `npm test`（全量 `node --test`，期望 `pass ≥ 132`、`fail 0`；新增断言使计数上升）
   - 重跑 §5.2—§5.5 的 A/B/C/D/N 探针（**不改写产品**，仅把 F01—F07 前缀的「整改后应然」断言追加进化），确认 7 项复现反例全部转为闭环。
9. **候选重出与回审**：按 AGENTS.md §5，本整改属**内容层**（`artifacts/B03/candidates/m02-tree.txt`、多份 `src/`、`tests/` 逻辑变动），须按新完整候选重走一审（不同会话只读）→ 二审（`gpt-6.1-sol / ultra` 只读）；本方案不宣布 PASS。

依赖约束：第 3 步不得早于第 2 步（否则编排会调用尚未整改的失败分支）；第 4 步启动接线须与第 3 步 `main.js` 同批改，避免 `scanner.syncFolders` 无调用方；任何一步若需改 §2 未登记的跳域调用，先回报主控登记，不得先落笔。

---

## 5. 不改清单

1. **02 原件判据**：`02_现行规则原件_已修正/` 全部（GM_F02.json、G_CURRENT_EFFECTIVE_CLEAN.json 等）不改一字；本方案不重述规则原文。
2. **二审 7 项事实描述与 §5 复现输出**：`code-second-review-m02-r1.md`、其 §7 与 §5.2—§5.5 脚本/输出一字不改、不推翻；复现输出作为旧候选既定事实保留。
3. **三个既有 `[选择]`**：A / B / C 与其载体 `src/server/identity/binding.js`、`src/server/identity/names.js` 逐字节不变；不新增未标 `[选择]` 的工程决定。
4. **M0/M1 已两审收口**：`identity/repository.js`、`identity/account-guard.js`、`identity/conflicts.js`、`db.js`、`http.js`、`errors.js`、`config.js`、4 份 001—004 迁移、`src/web/**`、`package.json` 等既有方法与逻辑零重写；`main.js`/`identity/routes.js` 仅按 §2 登记新增接线行，不改既有 health/监听/分派逻辑；`snapshots/m01-closed/` 只读对照。
5. **§12 负向清单与挂账不回流**：瀑布流/卡片/预览/下载队列/封面缓存/相似度/S04/F13/设置页/来源适配器/排除项；通用事件总线/插件/规则引擎/ORM/DI 容器；seq 552、seq 539、`identity_event` 未登 §4、`/api/health` 未登 §5.1、用例名宽于实现——均不新增、不宣布锁定/已实现、不改用例名。
6. **端点表与网络边界**：§5.1 端点表一字不改、不新增端点（`POST /library/repair/:id/apply` 保留且不延后）；`library` 域不引入任何网络逻辑（裁定三）；不引入文件系统监听（§12 / seq 575）；不引入 worker/外部依赖；不新增绑定入口（裁定一，仍两处）。
7. **其余 M2 文件**：`path-config.js`、`removal.js`、`library/repository.js`、`005_library_columns.sql`、`tests/integration/library/path-config.test.js`、`removal.test.js`、`tests/unit/library/domain-boundary.test.js`、`tests/integration/identity/*`（除 `routes.test.js` 装配点）、`tests/e2e/**` 不动；`0.bak` 备份复用观察不作为新增阻断依据。
8. **不新建文件**：所有改法与新增断言落回既有文件（产品 8 + 测试 6，见 §6）；不新建补丁文件、不新建测试文件套补丁、不新建执行器。
9. **审核结论**：不自行宣布 PASS / 不自评终审，交一审 + 二审裁定。

---

## 6. 预期候选变化（不填哈希）

- `artifacts/B03/candidates/m02-tree.txt` **重出**：仍 60 项，**0 新增 / 0 删除**（无新文件）；仅下列文件的「字节 / SHA256」两列变化，路径与项数不变。本方案不预填任何哈希（哈希由编码席实算后写入，按 AGENTS.md §5 内容层重算重绑定）。
- **修改的产品文件（8）**：
  1. `src/server/library/naming.js`（SR-M2-03）
  2. `src/server/library/renamer.js`（SR-M2-01/02/03/05）
  3. `src/server/library/scanner.js`（SR-M2-03 契约消费 / SR-M2-04）
  4. `src/server/library/presence.js`（SR-M2-06）
  5. `src/server/library/repair.js`（SR-M2-07）
  6. `src/server/library/routes.js`（SR-M2-04 `scheduleRecurring` 装配）
  7. `src/server/main.js`（SR-M2-04 启动 `scan()` / SR-M2-05 回调注入）
  8. `src/server/identity/routes.js`（SR-M2-05 回调注入 + PATCH 编排）
- **修改的测试文件（6）**：
  1. `tests/unit/library/naming.test.js`（F03_* 四样例闭环）
  2. `tests/integration/library/renamer.test.js`（F01/F02/F03/F05 回归断言）
  3. `tests/integration/library/scanner.test.js`（F04 启动/持续两时机 + VM 实跑）
  4. `tests/integration/library/presence.test.js`（F06 事件循环推进）
  5. `tests/integration/library/routes.test.js`（F07 重复目标/恢复 + 既有 repair 用例扩展）
  6. `tests/integration/identity/routes.test.js`（PATCH 装配点 spy + SR-M2-05 入口断言）
- **合计涉及 14 个既有文件**；`m01-tree.txt` 与其 41 项基线不重出、不变。
- `construction-plan.md` §3.3 跨域调用点的对应行由编码席按 §2 接缝表在施工报告中登记（本整改方案本身不改 `construction-plan.md` 在档字节；如需改该表属内容层，按 AGENTS.md §5 回一审）。
- 预期 `npm test` 断言数上升（新增 7 组回归断言），三校验末行仍 PASS；7 项 F0*_REPRO 由「反例成立」转为「整改后应然断言成立」，旧复现输出文字保留在二审报告中不动。

---

## 7. 五项逐条表态

| # | 最高要求 | 表态 | 依据 |
|---:|---|---|---|
| 1 | 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖 | **成立（方案层）** | 7 项阻断逐条给根因/改法/回归断言/失败注入，覆盖 seq 567/591/593/565/566/572/589/592/574/575/586/497 关联的 §7 序号 150—178；不新增 seq、不丢覆盖；每项都有对应 F0*_REPRO 注入点与「整改后应然」断言。本方案只出方案，实际成立以编码席实跑与两审为准 |
| 2 | 模块化：依赖单向，职责分层，领域可脱离 UI 测试 | **成立** | 改动集中在既有 8 个服务文件；`library→identity` 单向不变，SR-M2-05 用组合根注入回调而非反向 import（§2 S1—S3）；命名/改名/扫描/存在性/纠错各自职责内；全部可用真实内存 SQLite + 临时目录 + 注入 `fsOps`/`schedule`/`scheduleRecurring` 脱离 UI 测试 |
| 3 | 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线 | **成立** | 失败处理一个 `try/catch`（SR-M2-01）、待重试一个 `Map`（SR-M2-02）、命名四类契约一个 `naming.js`（SR-M2-03）、目录层同步一个 `syncFolders()`（SR-M2-04）、自动改名一条 `syncArtistFolderName` 链（SR-M2-05）、`present` 回写一处（SR-M2-06）、重复目标/恢复一个执行器（SR-M2-07）；无新建补丁文件、无覆写仓储/路由、无后置迁移、无兼容层；`binding.js`/`names.js`/`repository.js` 零改动 |
| 4 | 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退 | **成立** | 新增 6 条接缝均有真实调用方（§2）；`onStandardNameChanged` 为必需注入、非无调用方面；所有分支对应 F01—F07 复现的真实输入（rmdir/DB 注入、两画师、四命名样例、启动/持续、慢 stat、重复目标/ENOENT）；`no_folder`/`already_current` 是身份画师真实状态；不设性能数值门槛、不建 fs 监听、不写「以后可能」回退；三个既有 `[选择]` 不改选、§12 负向与挂账不回流 |
| 5 | 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示 | **成立** | 命名事实只在 `naming.js` 表示一次（scanner/renamer 消费）、目标占用只在 `buildRepairPlan` 算一次、待重试只按 `artistId` 存一份、目录层同步只有 `syncFolders()`；§11 影响面保持「本地目录/图片名规则只动 naming.js、改名/合并/失败分支只动 renamer.js、扫描时机只动 scanner.js」；改接线只动 `main.js` 一行 + `identity/routes.js` 一个 handler；14 个文件均为既有文件、无新增文件、0 项基线重写 |

五项在**方案层**同时成立；本席不自评最终 PASS，整改产物须按 §4 第 9 步重走完整一审 + 二审，只有二审明确 PASS 且证据完整才算收口。
