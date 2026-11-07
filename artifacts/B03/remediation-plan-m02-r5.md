# B03 / M2 整改方案 r5（只修主控核出的 4 项，其余逐字不动）

> 判据 = 项目最高要求（五项原文照抄，见 §0.1）。本文只出方案，不写产品代码。r5 是 `remediation-plan-m02-r4.md`（65433 B）的**最小 delta**：只修主控逐段核出、集中在 r4 §2「D019 子目录模型」的 **4 个必预修点**（必修 1 `doRename` 完整 catch 形态 / 必修 2 `oldDir` 残留唯一口径 / 必修 3 `scanFolderFiles` 完整函数形态 / 必修 4 枚举边界显式消解；依次落本文 §1 修订一—四，新增 `[选择]` 仅 R5-01）；**r4 的 §1 五项修订（R3-B01—R3-B05）、§3 四项 `[选择]`（R4-01—R4-04）、§4 不改清单、§6 五项表态均已成立、不得重做、逐字不动**（§0.3 逐节标「替换/保留」+ r4 物理行号；重发的 §4/§6 见本文 §3/§5，标行号并声明未改语义）。方案不重述规则原文：判据回 `02_现行规则原件_已修正/` 与 `artifacts/requirements/R275-GRILL-D019.md`（LOCKED，只执行不重问），逐条落点引用 `artifacts/B03/rule-table.md` 的 `loc`/`plan` 列。原件没写的落地方式标 `[选择]`；`[选择]` 是落地方式登记、**不作为通过条件**；本轮预期仅新增 1 项 `[选择]`（R5-01）。
> r5 不改 `src/`、`tests/`、`artifacts/B03/fill.json` 任一判定字段、`candidates/m02-tree.txt` 在档字节、任何在档报告；只给出合并稿（r1 + r2 + r3 + r4 + r5）应落笔的改法与断言形态，供编码席与后续一审/二审核对。

## 0. 绑定 + 与 r4 的覆盖关系

### 0.1 判据（项目最高要求，五项原文照抄；逐字同 r4 §0.1 L10—16）

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

五项同时成立才 PASS；不以「功能对」换「结构烂」，也不以「结构好」补「功能缺」。

### 0.2 绑定校验结果（本席实算）

测量方式：本会话 Bash 工具经 cmd.exe 路由，改用 PowerShell `Get-FileHash -Algorithm SHA256` + `(Get-Item $p).Length`（全文件字节，UTF-8 无 BOM、LF 原样）。派单点名 7 项 **实算 7/7 全等**；`src/server/library/{renamer,scanner,naming}.js` 三源文件实算后与 `candidates/m02-tree.txt`（60 项）逐项比对 **3/3 全等、零改动**；未触发 STOP / BLOCKED。

| # | 文件 | 字节（期望 = 实算） | SHA-256（期望 = 实算） | 结果 |
|---:|---|---:|---|---|
| 1 | `artifacts/B03/remediation-plan-m02-r4.md`（待修订基线） | 65433 | `85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687` | **MATCH** |
| 2 | `artifacts/B03/remediation-plan-m02-r3.md` | 47453 | `13465476792BDBC1DB55EA6CC01D2F81D6E87A73070E0A617AFE9B5AE9C33E3A` | **MATCH** |
| 3 | `artifacts/B03/remediation-plan-m02-second-review-r3.md` | 59343 | `01ED4B1B9DCCBCD121EA7C20B6A7341CA32BD1E8609963C711CE6AE6BABC770D` | **MATCH** |
| 4 | `artifacts/requirements/R275-GRILL-D019.md` | 8171 | `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697` | **MATCH** |
| 5 | `artifacts/B03/candidates/m02-tree.txt`（60 项，零改动） | 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | **MATCH** |
| 6 | `artifacts/B03/fill.json`（判定字段不改） | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | **MATCH** |
| 7 | `artifacts/B03/rule-table.md` | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | **MATCH** |

源文件与 `m02-tree.txt` 比对（实算 = 树内登记）：

| 文件 | 字节 | SHA-256（实算 = 树内） | 树内行 | 结果 |
|---|---:|---|---:|---|
| `src/server/library/renamer.js` | 9334 | `609BADD3E3E7CD499D89D5E20725DF12FCF143A5C0478216C8C3DD49FBEC3268` | L24 | **MATCH** |
| `src/server/library/scanner.js` | 3639 | `68493E99221A41EB971B4E2E60F7E4690A0E9BA2CDB0701474AF5ADB42105B13` | L28 | **MATCH** |
| `src/server/library/naming.js` | 4147 | `11086CA936180AAAADB6D09412E16FDB959060C1D363E077C4EF39DFA385784C` | L20 | **MATCH** |

`m02-tree.txt` 共 60 行（package 2 + `src/` 26 + `tests/` 31 + `vite.config.js` 1），与派单「60 项、零改动」一致；三源文件字节/哈希与树内登记全等，确认本轮为纯方案落盘、候选零改动、不重出树。补充实查：落盘前 `artifacts/B03/remediation-plan-m02-r5.md` 不存在（`TARGET_EXISTS=false`），本席独占创建，不覆盖任何在档文件。

### 0.3 与 r4 的覆盖关系表（逐节「替换/保留」+ r4 物理行号）

| r4 节（行号） | r5 处置 | 说明 |
|---|---|---|
| §0.1 五项判据（L8—16） | **保留（逐字）** | 本文 §0.1 逐字照抄 |
| §0.2 绑定校验结果（L18—41） | **替换** | 本文 §0.2 重算（7 项绑定 + 3 源文件 vs `m02-tree.txt` 60 项） |
| §0.3 与 r3 覆盖关系表（L43—59） | **替换** | 本文 §0.3 改为「与 r4 的覆盖关系表」 |
| §1 五项修订（L63—291，修订一—五） | **保留（逐字不动，未重发）** | 硬约束 1：R3-B01—R3-B05 五项修订、R4-01/R4-02 取法、P1—P4 与 N01/X3/X6/X1 结论均已成立、不重做；r4 L63—291 全部在档字节不改 |
| §2.1 落点表（L298—304；表 L300—304） | **保留（表逐字不动）+ 追加一段** | 修订四：表后追加「枚举边界」正文一段（本文 §1 修订四），表本身逐字不动 |
| §2.2 `mergeArtistFolders` 完整形态（L308—358） | **保留（逐字不动）** | R4-03/R4-04 合并侧 `groupNames`/`groupTaken`/`takenFor`/`rel`/源清理形态不变 |
| §2.2 `doRename` 形态（L360—391） | **替换** | 修订一（完整 catch 形态）+ 修订二（残留唯一口径，新增 `[选择]` R5-01）；r4 L361「:71—72 与 :86—100 的事务/回退结构不变」与 L389—390「catch 收敛段维持现盘 :86—100 形态」声明**作废** |
| §2.2 `scanner.js` 侧文字（L393） | **替换** | 修订三：`scanFolderFiles` 改后完整函数形态（本文 §1 修订三） |
| §2.3 零改动清单（L395—403） | **保留（逐字不动）** | `presence/repair/removal/routes/main/identity/*` 零 D019 增量口径不变 |
| §2.4 兼容推演（L405—410） | **保留（逐字不动）** | 「子目录内同样不覆盖且配对」四条推演不变；scanner 代码形态由修订三单独给出，本推演不重述、不改写 |
| §2.5 断言（L412—418） | **保留（逐字不动）** | D019 验收断言 1/4/5/6 口径不变；R5 新增回归断言列于本文 §1 各项，不回填 r4 §2.5 |
| §3 四项 `[选择]`（L422—433） | **保留（逐字不动，未重发）** | 硬约束 1、2：R4-01—R4-04 不改选；本文 §2 只新增 R5-01 |
| §4 不改清单（L437—456） | **重发（逐字）** | 本文 §3 逐字重发，标 r4 行号并声明未改语义；仅节号 §4→§3 |
| §5 预期候选变化（L460—474） | **替换（复述）** | 本文 §4 复述：应仍 6 产品 + 3 测试、0 新增/0 删除文件、仍 60 项 |
| §6 五项逐条表态（L478—495） | **重发（逐字）** | 本文 §5 逐字重发，标 r4 行号并声明未改语义；仅节号 §6→§5 |

合并稿（r1 + r2 + r3 + r4 + r5）中，r5 只替换 r4 §2.2 的 `doRename` 块与 `scanner.js` 侧文字、在 §2.1 表后追加边界段；其余一字不动。r1/r2/r3/r4 在档字节不改，r5 只登记 delta。

---

## 1. 四项修订（逐项）

> 每项结构：事实与 file:line → 完整形态 → 推演 → 第 2—5 项逐条自证 → 回归断言 → 末尾自证。总纪律仍是**同一业务规则只有一个权威实现**（第 3 项）：`doRename` 的失败收敛只有一处 catch；`moveAll` 是「逐文件移动 + 失败回退」唯一权威，catch 回退复用它、不另写第二套移动；`filePlan`/`groupNames`/`rel` 形态逐字不动；`scanFolderFiles` 是「入库枚举」唯一权威。4 项修订全部落在 `renamer.js`/`scanner.js` 既有函数体内，0 新文件、0 新执行器、0 新旁路/兼容层/后置迁移。本文 4 项修订编号用「修订一—四」，与新增 `[选择]` 编号 R5-01 互不占用。

### 修订一（主控必修 1：`doRename` 的 catch 在子目录形态下失效 → 给出完整 catch 形态）

**事实与 file:line**

- r4 §2.2 `doRename` 形态（r4 L360—391）：只在 try 内给 `groupNames` 循环与 `mkdirSync(dstGroup)`（r4 L369），标题即声明「:71—72 与 :86—100 的事务/回退结构不变」（r4 L361），L389—390 又复述「`repo.transaction` … 与 catch 收敛段维持现盘 :86—100 形态」。**r4 全程未落笔 catch 形态**。
- 现盘 `src/server/library/renamer.js:94—100` 的 catch，其中 `:95—98`：`if (createdNewDir && fsOps.existsSync(newDir)) { try { fsOps.rmdirSync(newDir); } catch { /* 非空则保留，由重试/人工处理 */ } }`。`rmdirSync(newDir)` 是**非递归**单层删除。
- 子目录形态：r4 L369 在 `moveAll` 之前于 `newDir` 下建出 `newDir/2/` 等一层子目录。`moveAll`（`renamer.js:17—30`）失败时，内部 `catch` 把 `done` 项逐条 `renameSync(m.to, m.from)` 退回 `oldDir`（`:24—29`），但**这些空目录壳不会被 moveAll 回退**。
- 缺陷链（功能缺陷，最高优先）：`moveAll` 失败 → catch 的 `rmdirSync(newDir)` 因 `newDir` 非空（含 `newDir/2/`）抛 `ENOTEMPTY`/`EPERM` → 被内层 `catch {}` 吞 → `newDir` 残留 → 下次调用 `renamer.js:69` `if (fsOps.existsSync(newDir)) throw new Error('target_folder_exists')` → `renameArtistFolder`（`:122—127`）/ `retryPendingRename`（`:133—164`）有界重试 `MAX_RENAME_RETRIES = 3`（`:13`、`:155`）**3 次全部空耗，改名永久卡死**。
- 主控要求：给出 `doRename` **完整 catch 形态**（不可再写「结构不变」）；先把 `newDir` 下已建的空一层子目录 rmdir，再在 `newDir` 确实为空时 rmdir；**不得递归删非空目录**（会丢文件，第 3/4 项）；重试入口必须能在下一次调用时不再被残留空目录卡住。

**完整形态**（合并稿 `src/server/library/renamer.js` 的 `doRename` 全文；替换 r4 §2.2 L360—391。`groupNames`/`rel`/`filePlan`/`moveAll`/`repo.transaction` 形态逐字不动；`[选择] R4-04` 逐字不动、`[选择] R5-01`（残留口径）内嵌于同形态）：

```js
// doRename（R5 完整形态；替换 r4 §2.2 L360—391 的 :70—84 规划 / 旧目录删除 + 完整 catch）
// [选择] R4-04（收敛口径，逐字不动）；[选择] R5-01（残留失败口径，新增）。
fsOps.mkdirSync(newDir);
let createdNewDir = true;
const moves = [];                                       // catch 回退需访问，声明于 try 外
try {
  for (const group of groupNames(fsOps, oldDir)) {
    const srcGroup = group === '' ? oldDir : path.join(oldDir, group);
    const dstGroup = path.join(newDir, group);
    if (group !== '' && !fsOps.existsSync(dstGroup)) fsOps.mkdirSync(dstGroup);     // r4 L369 原形态
    const plan = filePlan(fsOps, srcGroup, { standardName, oldNames, taken: new Set(), isSelf: false });
    for (const p of plan) {
      moves.push({
        from: path.join(srcGroup, p.from),
        to: path.join(dstGroup, p.to),
        oldRel: rel(folderRelPath, group, p.from),
        newRel: rel(newFolderName, group, p.to),
      });
    }
  }
  moveAll(fsOps, moves);
  // 旧目录收敛：先删本轮搬空的一层子目录（r4 L384—386 形态逐字不动，不递归、不碰非空目录）
  for (const e of fsOps.readdirSync(oldDir, { withFileTypes: true })) {
    if (e.isDirectory() && fsOps.readdirSync(path.join(oldDir, e.name)).length === 0) fsOps.rmdirSync(path.join(oldDir, e.name));
  }
  // 【修订二 / [选择] R5-01 唯一口径】删完空一层子目录后 oldDir 仍非空 ⇒ 有残留 ⇒ 不提交事务、不返回 renamed:true
  if (fsOps.readdirSync(oldDir).length !== 0) throw new Error('source_folder_residual');
  fsOps.rmdirSync(oldDir);
  // repo.transaction（setFolderRelPath + 逐条 setFileRelPath）与 return 维持现盘 :86—93 形态（r4 声明不改）
  repo.transaction(() => {
    repo.setFolderRelPath(artistId, newFolderName);
    for (const m of moves) {
      const f = repo.getFile(artistId, m.oldRel);
      if (f) repo.setFileRelPath(f.id, m.newRel);
    }
  });
  createdNewDir = false;                                 // 唯一成功出口：事务提交之后才置 false（完整 catch 生效前提）
  return { renamed: true, files: moves.length, from: folderRelPath, to: newFolderName };
} catch (err) {
  // ===== 完整 catch 形态（修订一；r4「:86—100 结构不变」作废）=====
  // 守卫：newDir 由本轮创建、尚未接管（createdNewDir=true）时才收敛；全程不递归删非空目录（会丢文件，第 3/4 项）。
  if (createdNewDir && fsOps.existsSync(newDir)) {
    // (1) 已落到 newDir 的文件按 moves 原路退回 oldDir：复用 moveAll（逐文件移动 + 失败回退的唯一权威）。
    //     moveAll 自身失败时已把 done 项逐条退回，landed 为空 ⇒ 本步空操作；残留 / 事务失败时 landed 为全部。
    const landed = moves.filter((m) => fsOps.existsSync(m.to));
    for (const m of landed) fsOps.mkdirSync(path.dirname(m.from), { recursive: true });   // 重建 oldDir 的一层子目录
    if (landed.length) moveAll(fsOps, landed.map((m) => ({ from: m.to, to: m.from })));
    // (2) 清掉 newDir 下本轮建出的空一层子目录：只删空一层，不递归、不碰非空目录。
    for (const e of fsOps.readdirSync(newDir, { withFileTypes: true })) {
      if (e.isDirectory() && fsOps.readdirSync(path.join(newDir, e.name)).length === 0) {
        try { fsOps.rmdirSync(path.join(newDir, e.name)); } catch { /* 保留，不递归 */ }
      }
    }
    // (3) 仅当 newDir 确实为空才 rmdir；非空则保留（绝不递归删，避免丢文件）。
    //     正常失败路径下 newDir 被完整清除 ⇒ 下次调用 :69 existsSync(newDir)=false ⇒ 有界重试不再被残留空目录卡住。
    if (fsOps.readdirSync(newDir).length === 0) {
      try { fsOps.rmdirSync(newDir); } catch { /* 保留，交由人工 / 后续 */ }
    }
  }
  throw err;
}
```

catch 三步逐字要点：(2) 只 `rmdirSync` `readdirSync(...).length === 0` 的一层子目录；(3) 只在 `readdirSync(newDir).length === 0` 时删 `newDir`；**无 `rmSync`/`{ recursive:true }` 删除、`newDir` 非空即保留**。`createdNewDir` 的语义是「newDir 由本轮创建、尚未接管，失败须收敛」——把它保持在唯一成功出口（事务提交之后）才置 false，是完整 catch 对 try 内任一失败路径一致生效的前提，不改变任何产品业务规则，不是新增第 5 项修订。

**推演结果**

| 场景 | 输入 | 推演链 | 结果 |
|---|---|---|---|
| **子目录改名失败（`moveAll` 失败，`newDir/2` 已建空壳）** | `oldDir` 含 `2/x.jpg`；注入 `fsOps` 使某条 `renameSync` 抛错 | r4 L369 先建 `newDir/2`；`moveAll` 抛错前把 `done` 项逐条退回 `oldDir`，`newDir/2` 空壳仍在 → 进 catch（`createdNewDir=true`） | catch (1) `landed=[]`（无 `m.to` 存在）→ 空操作；(2) `rmdirSync` 空的 `newDir/2`；(3) `readdirSync(newDir).length===0` → `rmdirSync(newDir)` → `existsSync(newDir)=false`；`throw` 上交 → `{ok:false, continueOnOldDir:true, pending:true}`；**下次重试 `:69` 不再抛 `target_folder_exists`，有界重试不再空耗**（主控必修 1 闭合） |
| 深层嵌套非空目录（不得递归删） | `oldDir/2/3/x.jpg`（D019「多层嵌套明确不支持」） | `groupNames` 只给组 `2`；`filePlan` 对 `oldDir/2` 只取 `isFile()`，`3/` 不进 plan → 残留判定（修订二）触发 | catch 全程只删「空一层子目录」与「空的 newDir」，**绝不递归删 `newDir/2` 下非空内容**；无文件丢失 |
| 事务失败（`createdNewDir` 仍为 true） | `repo.transaction` 抛错 | `createdNewDir=false` 在事务之后，故此时仍为 true | catch (1) 把 `landed` 原路退回（重建 `oldDir` 一层子目录）、(2)(3) 清 `newDir`；记录未提交、盘上回 `oldDir`，无状态分裂（r4 该情形下 `createdNewDir=false` 使 catch 不收敛，本形态随「完整 catch」一并闭合） |

**第 2—5 项逐条自证**（本修订不违反第 2—5 项）：
- 第 2 项：改法全在 `renamer.js` 既有 `doRename` 函数体内；`moveAll` 以注入 `fsOps` + `moves` 可脱离 UI/DB 纯测；无 `identity→library` import、无 `fs.watch`；依赖单向不变。
- 第 3 项：失败收敛只有**一处 catch**（3 步同处）；文件移动回退复用 `moveAll` 唯一权威，不另写第二套移动循环；不新建执行器、清洗层、旁路、兼容层、后置迁移；「结构不变」声明作废不是覆写而是补齐同一职责的完整形态。
- 第 4 项：`landed`、`空一层子目录`、`newDir 为空` 三判定各对应真实输入（`moveAll` 失败 / 残留 / 事务失败），无不可达分支；不递归删非空目录、不为「以后可能」的多层嵌套写清理回退；catch 守卫 `createdNewDir` 是既有事实，不是对上层不变量的重复校验；无无调用方公开面。
- 第 5 项：`moves` 只声明一次，规划与回退共用同一份 `moves`；「newDir 是否该清」只由 `createdNewDir` 一处表示；小改动局部化在 `doRename` 一函数（外加 `const moves=[]` 一行与 `createdNewDir=false` 一行位置），不牵动 `mergeArtistFolders`/`scanner.js`/`naming.js`。

**回归断言**（落 `tests/integration/library/renamer.test.js`）：
1. `doRename` 子目录场景（`oldDir/2/x.jpg`），注入 `fsOps.renameSync` 在第 k 条抛错 → `renameArtistFolder` 返回 `{ok:false, continueOnOldDir:true, pending:true}`；断言 `fsOps.existsSync(newDir) === false`、`fsOps.existsSync(path.join(newDir,'2')) === false`（空壳已清）；断言 `fsOps` 内**未发生**递归删除调用（`rmSync`/带 `recursive` 的删除 0 次）。
2. 紧接重试 `retryPendingRename()` → 断言不再因 `target_folder_exists` 失败（该轮进入正常规划链）；`MAX_RENAME_RETRIES` 3 次不因残留空目录空耗。
3. 深层嵌套非空目录场景：断言 `newDir` 下非空目录内容逐字节保留（无文件丢失）、`ok===false`、内容多重集不变。
4. 既有链逐字沿用：r4 §1 修订一 P1/P2/P3/P4 幂等断言、N01/X3/X6 字段断言不改一字。

**末尾自证**：修订一不违反第 2—5 项（逐条见上「第 2—5 项逐条自证」）；完整 catch 形态为主控必修 1 的唯一闭合形态。

---

### 修订二（主控必修 2：旧目录有残留时不得「假成功」→ 唯一口径 + 孤儿 `.rot` 归属登记）

**事实与 file:line**

- r4 §2.2 L382—388 把 `oldDir` 删除改为条件式（「空才删」），但 L388 `createdNewDir = false;` 后 L389—390 仍声明「`repo.transaction` … 结构不变」并继续提交事务。
- 残留来源一（**孤儿 `.rot`**）：r4 §1 修订一的 `filePlan`（r4 L80—118）第一遍 `if (isRotationSidecar(e.name)) continue;`（L93）跳过所有 `.rot`，第二遍仅在 `it.sidecar`（主图 + 实存边车配对，L115）才把边车推入 plan。**无主图的 `x.jpg.rot` 不在 plan**，不被移动。
- 残留来源二（更深层嵌套）：`groupNames` 只枚举一层（r4 L310—316）；`filePlan` 对 `srcGroup` 只取 `isFile()`（r4 L86），非空子目录不进 plan。
- 缺陷：`oldDir` 非空 → 条件式不删 → 事务却已把 `folder.rel_path`（`repo.setFolderRelPath`）与逐条文件 `rel_path`（`repo.setFileRelPath`）切到 `newDir` → **记录已改名、旧目录还留文件**，且 `return { renamed: true }`（现盘 `renamer.js:93`；r4 L361/L389—390 声明 `:86—100` 结构不变故沿用）。r4 自言「D019 明确不支持多层嵌套」（r4 L383）**不能成为掩盖此状态分裂的理由**。
- 主控要求：明确唯一口径并写成可执行形态：`oldDir` 仍有任何残留（含孤儿 `.rot`、空/非空子目录）时，**不得提交事务、不得返回 `renamed:true`**；按既有「失败→`continueOnOldDir`」链处理（主控括注「可选：抛错进 `renameArtistFolder` 的 catch」在 r5 收敛为**单一取法**：抛错 → 修订一完整 catch 统一回退 → `renameArtistFolder` catch，不并列第二期望值）；孤儿 `.rot` 的归属只在方案中**登记口径**，不得新增迁移/清理机制（第 4 项）；推演表须给「有孤儿 `.rot` 时调用结果」一行。

**完整形态**（唯一口径的可执行段，逐字摘自修订一完整形态——同一事实只表示一次，不另写第二份 `doRename`；`[选择] R5-01`）：

```js
  // 旧目录收敛：先删本轮搬空的一层子目录（r4 L384—386 形态逐字不动）
  for (const e of fsOps.readdirSync(oldDir, { withFileTypes: true })) {
    if (e.isDirectory() && fsOps.readdirSync(path.join(oldDir, e.name)).length === 0) fsOps.rmdirSync(path.join(oldDir, e.name));
  }
  // 【唯一口径】删完空一层子目录后 oldDir 仍非空 ⇒ 有残留（孤儿 .rot / 更深层非空子目录 / 任何未被 plan 覆盖的内容）
  //   ⇒ 不提交事务、不返回 renamed:true；抛错走既有失败链（修订一完整 catch 统一回退 → renameArtistFolder → continueOnOldDir）。
  if (fsOps.readdirSync(oldDir).length !== 0) throw new Error('source_folder_residual');
  fsOps.rmdirSync(oldDir);
```

紧随其后的 `repo.transaction(...)`（现盘 `:86—92` 逐字不动）、`createdNewDir = false;`、`return { renamed: true, ... };` 三行位于该判据之后（完整顺序见修订一形态），残留时**不可达**。

单一判据 = `readdirSync(oldDir).length !== 0`（在删完空一层子目录之后）。它覆盖全部残留类型：顶层孤儿 `.rot`、未被 rmdir 的空子目录、非空子目录（含更深层嵌套）。**取值唯一、无并列期望值**：残留 → `throw new Error('source_folder_residual')` → `doRename` catch（修订一）→ `throw err` → `renameArtistFolder` catch（`renamer.js:122—127`）→ `{ok:false, continueOnOldDir:true, pending:true}` + `schedule(retryPendingRename)`；`repo.transaction`、`createdNewDir=false`、`return renamed:true` 三行全部位于该判据之后，残留时不可达。

**孤儿 `.rot` 归属口径登记**（只登记，不新增机制）：孤儿 `.rot`（无对应主图、无实存边车配对）属 `oldDir` 既有盘上内容，**不移动、不入库、不改名、不清理、不迁移、不为其写展平/递归/后置迁移**；`filePlan` 跳过它属既有形态（r4 §1 修订一 L93），本轮不改 `filePlan`。它的存在使 `oldDir` 非空，从而触发上述失败口径；由用户/人工按既有方式处理，方案不为其增加任何产品逻辑（第 4 项）。

**推演结果**

| 场景 | 输入 | 推演链 | 结果 |
|---|---|---|---|
| **有孤儿 `.rot` 时调用结果** | `oldDir` 顶层含 `x.jpg.rot`（无 `x.jpg` 主图）；另含 `2/a.jpg` 正常主图 | `filePlan` 跳过 `x.jpg.rot` → 只搬 `2/a.jpg`；删空 `oldDir/2` 后 `readdirSync(oldDir)` 仍含 `x.jpg.rot` → 单一判据命中 → `throw 'source_folder_residual'`（事务前）→ catch 把已落 `newDir/2/a.jpg` 原路退回、清 `newDir` → `throw` 上交 | `renameArtistFolder` 返回 `{ok:false, continueOnOldDir:true, pending:true}`；**`renamed` 从未为 true、`repo.getFolder(...).rel_path` 仍为旧名、文件记录 `rel_path` 未变**；`x.jpg.rot` 原样留在 `oldDir`（未清理/未迁移）；所有已搬文件回到 `oldDir`；`newDir` 被删除 ⇒ **无「记录已改名、旧目录还留文件」状态分裂**；内容多重集不变；有界重试 3 次后 `exhausted:true, continueOnOldDir:true`（残留需人工处理，不新增清理机制） |
| 更深层嵌套非空子目录 | `oldDir/2/3/x.jpg` | `groupNames` 只给 `2`；`filePlan` 对 `oldDir/2` 只取 isFile，`3/` 不进 plan；删空子目录时 `oldDir/2` 非空不被删 | 单一判据命中 → 同上失败链；`2/3/` 非空内容逐字节保留（不递归删） |
| 正常改名（无残留） | `oldDir/2/a.jpg` 且其配套 `.rot` 成对 | plan 成对搬移；删空 `oldDir/2` 后 `readdirSync(oldDir).length===0` | 判据不命中 → `rmdirSync(oldDir)` → 事务 → `return {renamed:true,...}`；与 r4 §2.5 验收 6 一致 |

**第 2—5 项逐条自证**（本修订不违反第 2—5 项）：
- 第 2 项：口径落 `doRename` 一函数；`repo.transaction` 形态不动，领域仍可脱离 UI 测；无跨域 import、无 `fs.watch`。
- 第 3 项：残留判定只一处（`readdirSync(oldDir).length !== 0`）；失败链复用既有 `renameArtistFolder` catch，不新增失败处理层；孤儿 `.rot` 不新增迁移/清理/第二执行器；R4-04 的「不强删、不新增清理/迁移」盘上动作约束逐字保持。
- 第 4 项：单一判据对应**盘上真实可能**的残留（孤儿 `.rot`、深层嵌套，主控实证输入），非对上层已保证不变量的重复校验；残留→失败是既有链，不是「以后可能」回退；孤儿 `.rot` 只登记归属、不写清理机制；事务/提交/返回三行在残留时不可达，不留空分支。
- 第 5 项：「oldDir 是否可提交」只由一个 `readdirSync` 判据表示，不在别处重复；`createdNewDir`/事务/返回的顺序只在修订一完整形态写一次；小改动 = 1 行判据 + 1 行 `rmdirSync` 无条件化 + `createdNewDir=false` 位置，不牵动他处。

**回归断言**（落 `tests/integration/library/renamer.test.js`）：
1. 孤儿 `.rot` 场景：`oldDir/x.jpg.rot` 无主图 → `renameArtistFolder` 断言 `ok===false`、`continueOnOldDir===true`、`pending===true`；断言结果对象**不含** `renamed:true`；断言 `repo.getFolder(artistId).rel_path === 旧名`、`repo.getFile(...,'旧名/2/a.jpg').rel_path` 未变；断言 `fsOps.existsSync('oldDir/x.jpg.rot') === true` 且内容逐字节不变；断言 `fsOps.existsSync(newDir) === false`；断言孤儿 `.rot` 未被任何迁移/清理调用触碰。
2. 内容一致性：断言移动前后全部文件内容多重集相等（`contentMultisetPreserved===true`）、`duplicateMoveDestinations===[]`。
3. 深层嵌套场景：断言 `2/3/x.jpg` 逐字节保留、`ok===false`。
4. 正常改名回归：无残留时 `renamed===true`、事务提交、验收 6 逐字沿用（r4 §2.5 断言 4）。

**末尾自证**：修订二不违反第 2—5 项（逐条见上「第 2—5 项逐条自证」）；单一残留口径为主控必修 2 的唯一闭合形态，孤儿 `.rot` 仅登记归属、零新增机制。

---

### 修订三（主控必修 3：`scanner.js` 只给文字、没给代码形态 → 给 `scanFolderFiles` 完整函数形态）

**事实与 file:line**

- r4 §2.1 表（r4 L302）只写「把文件循环扩为『顶层 + 一层子目录』两种形态，**同一函数内**完成」；r4 §2.2 L393 的 `scanner.js` 侧也只有一句文字「文件循环外层加两形态枚举，循环体 573/572 两判据与 `repo.upsertFile` 逐字不动」；r4 §2.4 无 `scanner` 代码形态。**其他每项都给了完整形态，唯这处核心入库落点在 r4 无代码形态**（即主控必修 3 所指缺口，由本修订三给出完整函数形态闭合）。
- 现盘 `src/server/library/scanner.js:11—43` `scanFolderFiles(root, folder, result)`：`:14—18` 取 `isFile()` 文件名并 `.sort()`；`:20` `if (isRotationSidecar(name)) continue;`；`:21` `relPath = \`${folder.rel_path}/${name}\``；`:22` `parseImageName(name)`；`:25—28` 573 判据；`:30—33` 572 判据；`:34—41` `repo.getFile` + `repo.upsertFile` + `result.updated.push`。`scan()` 的根目录枚举与文件夹建档在 `:55—59`、`:65—75`（r4 §2.1 **不改**）。
- 主控要求：给出 `scanFolderFiles` 改后**完整函数形态**（含子目录枚举、`rel_path` 两形态、`.rot` 跳过、573/572 两判据与 `repo.upsertFile` 逐字不动）；明确：子目录内更深一层不枚举；子目录名不进 `new Set([folder.rel_path])`；空子目录不产生任何记录。解析调用保持 r2:208 `parseImageName(name, new Set([folder.rel_path]))`（合并稿形态）。

**完整形态**（合并稿 `src/server/library/scanner.js` 的 `scanFolderFiles` 全文；替换 r4 §2.1 L302 文字与 §2.2 L393 文字；`scan()` 与 `repo.upsertFolder` 建档**不改**）：

```js
function scanFolderFiles(root, folder, result) {
  const dir = path.join(root, folder.rel_path);
  const artistId = folder.artist_id;
  // 入库枚举唯一权威：顶层 + 一层子目录，同一函数内完成；不递归更深一层（D019-2「只有一层子目录」）。
  const entries = fsOps.readdirSync(dir, { withFileTypes: true });
  const layers = [{ sub: '', names: entries.filter((e) => e.isFile()).map((e) => e.name).sort() }];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    // 子目录内更深一层不枚举：只取本层的 isFile 项；空子目录 ⇒ names=[] ⇒ 不产生任何记录。
    layers.push({
      sub: e.name,
      names: fsOps.readdirSync(path.join(dir, e.name), { withFileTypes: true })
        .filter((x) => x.isFile()).map((x) => x.name).sort(),
    });
  }
  for (const layer of layers) {
    // rel_path 两形态：顶层 = <folder.rel_path>/<name>；一层子目录 = <folder.rel_path>/<sub>/<name>。
    const relOf = (name) => (layer.sub === '' ? `${folder.rel_path}/${name}` : `${folder.rel_path}/${layer.sub}/${name}`);
    for (const name of layer.names) {
      if (isRotationSidecar(name)) continue;                        // .rot 边车跳过，不单独入库（D019-2 / seq 566(3)）
      const relPath = relOf(name);
      const parsed = parseImageName(name, new Set([folder.rel_path]));  // r2:208 逐字形态；子目录名不进已知名集合
      // 573：无法可靠归属的图片 → 不记录、不移动、不改名、不入瀑布流，只进人工核对清单。
      // 非图片元数据文件（如 _name_history.md）不列入。
      if (parsed === null) {
        if (isImageFileName(name)) result.unattributed.push(relPath);
        continue;
      }
      // 572：可靠匹配 = 文件名中的画师名与目录名（＝画师名＝真值）一致。
      if (parsed.artist === null || parsed.artist !== folder.rel_path) {
        result.unattributed.push(relPath);
        continue;
      }
      const existing = repo.getFile(artistId, relPath);
      repo.upsertFile({
        artistId,
        relPath,
        present: existing ? existing.present : 1,
        owned: 1,
      });
      result.updated.push(relPath);
    }
  }
}
```

逐字不动项核对：573 判据块（`:25—28`）、572 判据块（`:30—33`）、`repo.upsertFile({...})`（`:35—40`）、`result.updated.push(relPath)`、`.rot` 跳过（`:20`）**逐字照抄**；仅 `relPath` 改由 `relOf(name)` 产出两形态、`parseImageName` 第二实参 `new Set([folder.rel_path])` 按 r2:208 形态。明确三点：(a) 子目录内只取 `isFile()`，**更深一层子目录不枚举**（D019-2「只有一层」）；(b) `new Set([folder.rel_path])` 只含画师目录名，**子目录名不进集合**，归属判据（文件名画师段 == 画师目录名）不变；(c) 空子目录 `names=[]` → 循环体零执行 → **不产生任何记录**，子目录自身不建档、不进 `repo.upsertFolder`（r4 §2.1 口径）。

**推演结果**

| 场景 | 输入 | 推演链 | 结果 |
|---|---|---|---|
| 顶层 + 一层子目录 | `画师/2/x.jpg`（画师名 == 目录名）、`画师/old/y.jpg` | `entries` 分出顶层文件与 `2`/`old` 两子目录；`layers` 三形态；`relOf` 产出 `画师/2/x.jpg`、`画师/old/y.jpg` | `repo.upsertFile` 两条记录、`rel_path` 含子目录段；`result.updated` 两条；子目录不产生 folder 行（D019 验收 1） |
| 空子目录 | `画师/empty/` 无任何文件 | `layers` 含 `{sub:'empty', names:[]}` | 零 `upsertFile`、零 `updated`、零 `unattributed`，不产生任何记录 |
| 更深一层不枚举 | `画师/2/3/z.jpg` | `2` 是子目录，其 `readdirSync` 只取 `isFile()`，`3/` 是目录被过滤 | `z.jpg` 不入库、无记录（D019 不支持多层） |
| 子目录内 `.rot` 边车 | `画师/2/x.jpg` + `画师/2/x.jpg.rot` | `.rot` 命中 `isRotationSidecar` → `continue` | 仅 `x.jpg` 入库，`.rot` 不单独入库（D019-2 / seq 566(3)，验收 4） |
| 子目录内不可解析图片 | `画师/2/bad.txt`（图片名不可解析归属） | `parseImageName(name, new Set([folder.rel_path]))` 判据不变，子目录名不进集合 | `parsed.artist !== folder.rel_path` 或 `null` → `result.unattributed.push('画师/2/bad.txt')`，不移动、不入瀑布流（seq 573，验收 4） |

**第 2—5 项逐条自证**（本修订不违反第 2—5 项）：
- 第 2 项：形态全在 `scanner.js` 既有 `scanFolderFiles` 一函数；`scan()`/建档不动；`fsOps` 注入可脱离 UI/DB 纯测；命名/归属判定仍在 `naming.js`（`parseImageName`），分层不变。
- 第 3 项：入库枚举只有 `scanFolderFiles` 一处权威（修订四边界）；573/572/`repo.upsertFile` 逐字不动、无第二套判定；不新建帮助层/执行器/后置迁移；`relOf` 是 `rel_path` 拼接的唯一构造点，不在多处拼字符串（D019 铁律第五条）。
- 第 4 项：`isFile()`/`isDirectory()`/`isRotationSidecar`/两判据各对应真实盘上输入；「更深一层不枚举」「空子目录不产生记录」是形态自然结果，非新增校验；子目录名不进已知名集合是既有判据不变，未给不存在的归属关系加判定；无不可达分支、无「以后可能」回退。
- 第 5 项：`rel_path` 两形态只由 `relOf` 一处产出；`parseImageName` 已知名集合一处构造；枚举只在 `scanFolderFiles` 一处；小改动 = 一个函数体重排，`scan()` 与其余文件不动。

**回归断言**（落 `tests/integration/library/scanner.test.js`）：
1. `画师/2/x.jpg`、`画师/old/y.jpg` 经 `scan()` 均有记录且 `rel_path` 含子目录段；`result.added` 不含子目录名（验收 1）。
2. `画师/empty/` 空子目录 → `result.updated`/`unattributed` 对该目录零增量；`画师/2/3/z.jpg` 更深一层 → 无 `z.jpg` 记录（不枚举更深一层）。
3. `画师/2/x.jpg.rot` 不单独入库；`画师/2/bad.jpg` 不可解析 → `result.unattributed` 含含子目录段的 `rel_path`（验收 4）。
4. 静态文本核验：合并稿 `scanFolderFiles` 中 `parseImageName` 调用实参逐字为 `new Set([folder.rel_path])`、出现次数 1；`repo.upsertFolder` 调用点仍只在 `scan()`（子目录不建档）。

**末尾自证**：修订三不违反第 2—5 项（逐条见上「第 2—5 项逐条自证」）；`scanFolderFiles` 完整函数形态为主控必修 3 的唯一闭合形态。

---

### 修订四（主控必修 4：「枚举一处」与 `groupNames` 文字张力 → §2.1 边界段显式消解）

**事实与 file:line**

- r4 §2.1 表第一行（r4 L302）写「目录枚举唯一权威 = `scanner.js` 的 `scanFolderFiles`」；r4 §2.2 又在 `renamer.js` 新增 `groupNames` 枚举目录（r4 L310—316、L336、L366）。
- D019 原文铁律第五条（`R275-GRILL-D019.md` L75—81）是**两条**：「目录枚举只有一处权威实现（`scanner.js` 的文件夹文件枚举）」+「合并的同名子目录处理只有一处（`renamer.js` 的分组合并）」；批次归属表（L58）点名 `library/scanner.js`、`library/renamer.js`。r4 未显式消解「scanner 枚举 / renamer 也枚举」的并存声明；二审对这种并存声明敏感（R3-B05 同型：两份相反取法同时有效）。
- 主控要求：在 §2.1 用一段明确边界：`scanFolderFiles` 是「入库枚举」唯一权威（产生文件记录与 `rel_path`）；`groupNames` 是「合并/改名的分配空间枚举」唯一权威（只产生组名，不产生记录、不做归属判定），两者输入输出不同、不构成同一事实的第二表示；且二者均只有一处，`routes.js`/`presence.js` 零枚举；**不得靠改 D019 文字来解决**。

**完整形态**（追加于 r4 §2.1 表 L304 之后、作为该节正文；r4 §2.1 表 L300—304 **逐字不动**；D019 原文 L75—81 一字不改）：

```
【枚举边界（修订四；追加于 r4 §2.1 表后）】
D019 铁律第五条的「枚举一处」与「合并处理一处」是两条不同职责的权威，
不构成同一事实的第二表示：
- scanner.js 的 scanFolderFiles 是「入库枚举」唯一权威：
  输入＝画师目录（顶层 + 一层子目录，修订三形态），输出＝文件记录与 rel_path
  （repo.upsertFile 逐条、result.updated / result.unattributed）；
  只在扫描时运行，判归属（573/572）、产生持久化记录。
- renamer.js 的 groupNames 是「合并 / 改名的分配空间枚举」唯一权威：
  输入＝待改名 / 合并的画师目录，输出＝组名列表（[''] + 一层子目录名）；
  只产生组名，不产生文件记录、不做归属判定、不改 rel_path；
  组名只用于把 filePlan 的分配空间按目录划开（每组一个 takenFor / new Set()）。
两者输入不同（整库扫描目录 vs 单次改名 / 合并的源目录）、输出不同
  （文件记录 / rel_path vs 组名），不是「目录枚举」被写了两遍，
  而是两条职责各自的一处权威。二者均只有一处实现：
  scanFolderFiles 只在 scanner.js、groupNames 只在 renamer.js；
  routes.js、presence.js 零枚举（D019 铁律第五条验收方式）。
D019 原文（铁律第五条 L75—81、批次归属表 L58）不改一字，
  本段只在方案内显式消解并存声明，不靠改裁定文字解决。
```

该段只追加、不替换 r4 §2.1 表任何行；与修订三的 `scanFolderFiles` 形态、r4 §2.2 的 `groupNames` 形态互不重述（形态在各自落点、边界在此段登记一次）。

**推演结果**（文本一致性核验，与 R3-B05 同型）

| 检查 | 对象 | 结果 |
|---|---|---|
| 边界段存在 | 合并稿 §2.1 表后 | 含上述「入库枚举 / 分配空间枚举」两词与「零枚举」声明，逐字命中 |
| 单一权威计数 | 合并稿全文 | `scanFolderFiles` 作为「入库枚举唯一权威」只登记 1 处；`groupNames` 作为「分配空间枚举唯一权威」只登记 1 处；无第三处自称「枚举权威」 |
| 零枚举可 diff 核 | `routes.js`/`presence.js` | 与 `m02-tree.txt` 在档字节一致，无 `readdirSync`/目录枚举新增（r4 §2.3 零改动清单已登记） |
| D019 原文未改 | `R275-GRILL-D019.md` | 哈希仍 `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697`（§0.2 #4 MATCH），未改一字 |

**第 2—5 项逐条自证**（本修订不违反第 2—5 项）：
- 第 2 项：纯方案记录层一段文字，不触产品分层；`scanner`/`renamer` 各自职责不变。
- 第 3 项：消解的是「并存声明」，不是新增第二套枚举或第二套处理；`scanFolderFiles`/`groupNames` 仍各一处，无覆写/旁路/兼容层/后置迁移；不改 D019 文字。
- 第 4 项：不为已明确的职责补写兼容说明或第二份定义；不新增产品判定、不可达分支或「以后可能」回退；仅登记边界。
- 第 5 项：边界只在 §2.1 追加一段、引用不复制形态；「枚举权威」的登记在 §2.1 表与边界段指向同一处事实，改边界只动一段；与 R3-B05 同型的「两份相反声明」收成单点。

**回归断言**（文本一致性核验，非产品行为断言）：合并稿 §2.1 含「入库枚举唯一权威」「分配空间枚举唯一权威」「routes.js、presence.js 零枚举」三串；全文无「目录枚举唯一权威 = renamer」之类与 r4 L302 冲突的表述并存；`R275-GRILL-D019.md` 哈希与 §0.2 #4 全等（未改裁定文字）。

**末尾自证**：修订四不违反第 2—5 项（逐条见上「第 2—5 项逐条自证」）；边界段为主控必修 4 的唯一闭合形态，D019 原文未改一字。

---

## 2. 新增 `[选择]`（1 项：R5-01）

> r4 §3 的 R4-01—R4-04 四项 `[选择]` **逐字不动、不改选**（硬约束 1、2，§0.3 标「保留、未重发」）；三个既有 `[选择]` A/B/C、`construction-plan.md` §10 C1—C12、§10.1 D1—D3、R2-01—R2-05、R2-06（失效登记）、R3-01/R3-02（被 R4-01 合并替换）、R3-03 均不变。本节只登记本轮 **1 项** 新增 `[选择]`（即主控预期「仅 R5-01」）；**不作为通过条件**，判据只回 02 原件、D019 原文与 §0.1 五项。

| # | `[选择]` 事项 | 取法 | 理由 | 替代方案（及不取原因） |
|---|---|---|---|---|
| **R5-01** | 旧目录残留（孤儿 `.rot` / 空或非空子目录 / 更深层嵌套）时的失败口径（主控必修 2） | `doRename` 在删完已搬空的一层子目录后，以单一判据 `readdirSync(oldDir).length !== 0` 认定残留；残留即 `throw new Error('source_folder_residual')`，由修订一完整 catch 统一回退（已落 `newDir` 的文件按 `moves` 原路退回 `oldDir`、清空的 `newDir`），再 `throw` 进 `renameArtistFolder` catch → `{ok:false, continueOnOldDir:true, pending:true}`；**不提交事务、不返回 `renamed:true`、不删/不迁/不清残留**。孤儿 `.rot` 归属登记为「留在 `oldDir`、不移动、不入库、不清理」，不新增任何迁移/清理机制 | r4 §2.2 把 `oldDir` 删除改为条件式后仍 `createdNewDir=false` 并提交事务（r4 L388—390），残留时「记录已改名、旧目录还留文件」且 `renamed:true`（状态分裂）；D019「明确不支持多层嵌套」只说明不为其写回退，不能成为掩盖状态分裂的理由；`continueOnOldDir` 是既有失败链（`renamer.js:122—127`），不新增旁路；`moveAll` 是回退唯一权威 | (a) 残留时仍提交事务 + `renamed:true`——即主控点名的状态分裂，不可用；(b) 为孤儿 `.rot`/深层嵌套写迁移、清理或展平机制——D019 明确不支持多层、第 4 项禁「给不存在的东西加回退」、主控明令「不得新增迁移/清理机制」；(c) 无条件/递归删 `oldDir` 残留——会丢文件（主控必修 1 第 3/4 项）；(d) 改名前整树前置校验「无残留才走 `doRename`」——把几何事实升成前置门槛，新增判定且与「枚举一处」并存（修订四敏感） |

**与 R4-04 的关系（显式消解，R3-B05 同型防护）**：R4-04 逐字不动、不改选；其「残留保留原样、不强删、不新增清理/迁移」约束的是**盘上动作**（不删除残留文件），**并未规定「残留是否允许提交事务」**——那正是 r4 遗漏的口径，由 R5-01 补齐。两者约束对象不同（盘上动作 vs 提交决策），不构成两份相反取法同时有效的并存声明。新增 `[选择]` 合计 **1 项**。

---

## 3. 不改清单（r4 已通过项逐字保留）

> 本节为 r4 §4（r4 物理行 **L437—456**）正文**逐字重发**：原节标题行 `## 4. ...` 按 r5 节号改为本节标题 `## 3. ...`（仅节号）；r4 L439—456 正文（含 `> 硬约束` 行、14 条表行、行号标注）**逐字未改、语义未改**，声明未改语义。r4 在档字节不动。

> 硬约束：r4 只覆盖二审点名五项 + D019-2/3 落点；下列文字**逐字保留、不改一字**。

| # | 项 | 行号 | 处置 |
|---:|---|---|---|
| 1 | §1 修订二主体：`recovered` 定义、catch 完整形态、三场景推演、第 2—5 项、断言（二审 §3.2「FR-02 技术改法收口」） | r3 L179—232 | **逐字保留**；仅保留区间表述按修订四收窄（L398—411/L413 保留、L412 更新唯一化） |
| 2 | 修订三的两条主替换串 T3/T4 与「B-07 处置定论」引用 | r3 L244—248（含 L246）、r3 L257—260（含 L259） | **逐字保留**（r3 L250—255 旧 §0.3 行由 T1/T2 替换，见修订五） |
| 3 | §1 修订一中的 P1—P4 结论、幂等断言、r2 L137—139 断言沿用 | r3 L154—175 | **结论与断言逐字沿用**（P4 维持 N-06 限定）；其代码形态被修订一替换（r3 L79—152 作废） |
| 4 | r3 §2 R3-03 行（`restored`/`failed` 口径选择） | r3 L291 | **逐字保留** |
| 5 | 三个既有 `[选择]` A / B / C 与载体 `identity/binding.js`、`identity/names.js`；C1—C12、D1—D3 | r3 §3 第 6—7 条（L308—309）所指 | **不改选、逐字不动** |
| 6 | R2-01—R2-05、R2-03 形状定义 | r2 L493—497（经 r3 L310 引用） | **不改选**（仅 R2-06 按修订四登记失效替换） |
| 7 | 接缝表 S1—S6 与三条纪律（单向 import / 无新增跳域 / 禁 `fs.watch`）；§2.1 不新增接缝行 | r3 L307 所指 r2 L456—472 | **逐字保留**；D019 分组不引入跨域调用 |
| 8 | B-03、B-04、B-06 全文 | r3 L304—306 所指 r2 L224—260、L262—324、L415—440 | **逐字保留**（r4 未触及其判定与断言） |
| 9 | B-02 除修订二增量外的全部正文（`COLLISION`/`resolveArtistToken`/`parseImageName`/`replaceArtistName`/四类样例/互逆链/断言） | r2 L141—204、L208—223 | **逐字保留**；仅 r2:205 一行按 R4-02 替换 + `knownArtistNames` 加 `export`（增量已在修订二显式登记，「一字不动」结论撤回） |
| 10 | `code-second-review-m02-r1.md` 与其 §5.2—§5.5 脚本/`F0*_REPRO` 输出、各一审二审报告在档字节 | r3 L313 所指 | **一字不改、不推翻**；探针不重跑（r2 §4 反转表口径） |
| 11 | 硬约束：禁新文件/新执行器/旁路/兼容层/后置迁移；禁 `identity→library` import；禁 `fs.watch`；绑定入口仍两处（notes[13] 裁定一）；界面操作不触发网络请求（裁定三） | r3 L314—315 所指 | **保持**（r4 全部改动落在既有 5 个文件：`renamer.js`、`naming.js`、`scanner.js`、`repair.js`（承 r3）、测试三本，0 新增文件） |
| 12 | 禁读 `.codebuddy-accounts` 历史会话、tag `pre-redo-2026-11-03`、旧工程/旧补丁链 | r3 L315 | **保持**（本席未读取上述任一来源） |
| 13 | `fill.json` 判定字段、`rule-table.md`、`m02-tree.txt`、D019 原件 | 绑定 §0.2 #9—#12 | **本轮零改动**；判定字段任何改动都是内容层须回一审（AGENTS §5） |
| 14 | SUP-01…SUP-15 登记与随批断言、r2 §8 非阻断登记（N-04/N-06/N-07 属性） | `artifacts/rule-ledger/`、r3 L317 | **保持**；N-04（noop 存储）/N-06（P4 限定）/N-07（failed 语义）按二审维持非阻断，不据此扩机制 |

---

## 4. 预期候选变化（应仍 6 产品 + 3 测试）

- `artifacts/B03/candidates/m02-tree.txt` **重出**：仍 **60 项、0 新增 / 0 删除**（四项修订全部落在既有 `renamer.js`（`doRename`/`const moves`/`createdNewDir`）与 `scanner.js`（`scanFolderFiles`）函数体内；`groupNames`/`takenFor`/`rel` 仍为 `renamer.js` 文件内私有形态，`relOf`/`layers` 仍为 `scanFolderFiles` 函数内局部，均不产生新路径）。本方案不预填哈希（编码席实算后写入，按 AGENTS §5 内容层重绑定）。
- 内容变化文件集合**逐字沿用 r4 §5（L460—474）的登记：应仍 6 产品 + 3 测试**（仍在 r2 §6 的 15 文件范围内）；本轮 4 项修订**不新增、不删除、不改集合**——修订一/二落 `renamer.js`、修订三落 `scanner.js`、修订四落方案 §2.1 记录文字，`naming.js`/`repair.js`/三本测试的改动范围与 r4 §5 口径一致、本轮不再触碰。
- `artifacts/B03/fill.json` 判定字段**不改**；三校验（`node tools/verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B03`）末行仍 PASS；`npm test` 断言数因四项修订新增回归断言上升，`fail 0`（基线 132 不作阈值）。
- 本方案**不宣布 PASS**；候选落盘后按 r2 §4 第 9 步重走完整一审 + 二审；`fill.json` 判定字段任何改动按 AGENTS §5 属内容层，须回一审。

---

## 5. 五项逐条表态

> 本节为 r4 §6（r4 物理行 **L478—495**）正文**逐字重发**：原节标题行 `## 6. ...` 按 r5 节号改为本节标题 `## 5. ...`（仅节号）；r4 L480—495 正文（判据五行、表态表、收尾段）**逐字未改、语义未改**，声明未改语义。r4 在档字节不动；r5 的 4 项修订不改变其结论（逐项自证见 §1 各项「第 2—5 项逐条自证」）。

判据 = 项目最高要求（五项原文照抄）：
1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

| # | 表态 | 依据 |
|---:|---|---|
| 1 | **成立（方案层）** | 五项阻断逐条给「二审复现要点 → 完整形态（file:line）→ 推演 → 第 2—5 项 → 回归断言」：R3-B01 由预留 + 影子 + 同次配对分配封死 N01/X3/X6 的覆盖/错配/双 move 路径（含断言「内容多重集保留、move 目标互异、边车严格主图名+.rot」）；R3-B02 由迭代去重闭合自产名再消费（X1 闭环断言 + `foo-1` 完整命中保留）；R3-B03 删两门；R3-B04/B05 使方案文本只剩一份有效取法与可执行的八项字面断言；§2 使 D019-2/3 在收口前落地（枚举一处 + 分组一处 + 零改动清单逐项理由）。不新增 seq、不改 196 条判定、不丢覆盖；「可验证」以编码席实跑 + 两审为准 |
| 2 | **成立** | 改动落在既有文件（产品 4：`renamer.js`/`naming.js`/`scanner.js`/`repair.js`(承 r3)；测试 3 本增量），0 新增文件；`library→identity` 单向不变、无 `identity→library` import、无 `fs.watch`；命名文法只在 `naming.js`、名占用/边车只在 `filePlan`、子目录枚举只在 `scanFolderFiles`、分组合并只在 `renamer.js`；`filePlan` 以注入 `fsOps`+传入 `taken` 可脱离 UI/DB 测，D019 断言全部在既有 integration 夹具内跑 |
| 3 | **成立** | 同一业务规则单一权威：名占用四类判定只在 `filePlan`；`-N` 文法与二次冲突只在 `dedupeName`/`resolveArtistToken`（一处文法消费）；边车名恒由主图名派生、无第二路径；R2-06 旧取法**显式登记失效**，合并稿只剩 R4-01 一种算法（修订四），不再存在「两份相反取法同时有效」；无新执行器/清洗层/兼容层/后置迁移；`groupNames`/`takenFor` 划定分配空间而非第二套判定（R4-03 理由列）；`dedupeName` 迭代是对 r2:205 同一职责的取法替换，不是补丁套补丁 |
| 4 | **成立** | 每一分支对应真实输入：影子折算对应盘上孤立 `.rot`（N01/X3/X6 二审实证）、`noop`/`isSelf`/`!taken.has` 对应 P1—P4 与 X2/X5、`collision!==''` 对应 X1、`m===null` 对应 `.txt`/元数据（X4）、条件 rmdir 对应多层嵌套的 D019 不支持形态（保留而非写清理回退）；外层布尔门与解析布尔门被删；不给 `['New','New']` 之类测试输入加产品校验（N-06 边界维持）；无无调用方公开面（`knownArtistNames` 的 export 有 `filePlan` 实调用方）、不可达分支与「以后可能」回退为 0 |
| 5 | **成立** | 「名字被占用」只在 `taken`（含影子不变量）一处表示；「边车最终名」由主图名恒等派生，不再两处判定；「二次冲突的下一个可用名」只在 `dedupeName` 生成一处；R2-06/R3-01/R3-02 三份相反或分裂的取法合并为 R4-01 一份；L412 更新与 B-05 保留区间由矛盾双声明收成单点登记；验证载体字面串与断言对齐为四处替换串 + 八项检查一处清单；小改动局部化：判定改 `filePlan` 一函数、后缀改 `dedupeName` 一函数、子目录改枚举/分组两处（铁律第五条计量） |

五项在**方案层**同时成立（不以「功能对」换「结构烂」、不以「结构好」补「功能缺」）。本席不自评最终 PASS：每项改法已按派单要求自证不违反第 2—5 项（见 §1 各项「第 2—5 项逐条」与本表）；整改产物须按 r2 §4 第 9 步重走完整一审 + 二审，只有二审明确 PASS 且证据完整才算收口。`fill.json` 判定字段任何改动按 AGENTS §5 属内容层，须回一审。禁读 `.codebuddy-accounts` 历史会话、tag `pre-redo-2026-11-03`、旧工程/旧补丁链（本席未读取）。
