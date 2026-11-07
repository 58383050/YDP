# B03 / M2 整改方案 r6（只修 r5 一审 3 项阻断 + 3 处顺带；r5 功能形态不动）

> 判据 = 项目最高要求（五项原文照抄，见 §0.1）。本文只出方案，不写产品代码。r6 是 `remediation-plan-m02-r5.md`（53671 B / `AFA33DC2…3DE2C6`）的**最小 delta**：只修 r5 独立一审（`remediation-plan-m02-first-review-r5.md`，`FIRST_REVIEW_FAIL`）点名的 **3 项阻断 R5-B01 / R5-B02 / R5-B03**，并顺带收 3 处非阻断（r5 一审 §8 的 N-04 / N-06 / N-02）。**四项必修的功能闭环已由一审自跑 C1 / C1B / C2 / C3 / C4 / C6 逐项通过，本版不重做那套「移动 / 回退 / 残留顺序」的功能形态**：r5 的修订一—四形态、r4 五项阻断修法、R5-01 取法**语义不动**；`[选择]` 一律不改选、本版新增 **0 项**。方案不重述规则原文：判据回 `02_现行规则原件_已修正/` 与 `artifacts/requirements/R275-GRILL-D019.md`（LOCKED，只执行不重问），逐条落点引用 `artifacts/B03/rule-table.md` 的 `loc`/`plan` 列。原件没写的落地方式标 `[选择]`；本版删守卫的依据是盘上可推出的事实，不是落地方式取舍，故不新增 `[选择]`（§1 修订 R5-B01 自证）。
> r6 不改 `src/`、`tests/`、`artifacts/B03/fill.json` 任一判定字段、`candidates/m02-tree.txt` 在档字节、任何在档报告；只给出合并稿（r1 + r2 + r3 + r4 + r5 + r6）应落笔的改法与断言形态，供编码席与后续一审/二审核对。本方案不宣布 PASS；候选落盘后按 r2 §4 第 9 步重走完整一审 + 二审。

---

## 0. 绑定 + 与 r5 的覆盖关系

### 0.1 判据（项目最高要求，五项原文照抄；逐字同 r5 §0.1 L10—16）

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

五项同时成立才 PASS；不以「功能对」换「结构烂」，也不以「结构好」补「功能缺」。

### 0.2 绑定校验结果（本席实算）

测量方式：本会话 Bash 工具经 cmd.exe 路由报「文件名、目录名或卷标语法不正确」，改用 PowerShell `Get-FileHash -Algorithm SHA256` + `(Get-Item $p).Length`（全文件字节，UTF-8 无 BOM、LF 原样）；文本命中核验用 `[System.IO.File]::ReadAllLines($p, [System.Text.Encoding]::UTF8)`。派单点名 7 项 **实算 7/7 全等**；`src/server/library/{renamer,scanner,naming}.js` 三源文件实算后与 `candidates/m02-tree.txt`（60 项）逐项比对 **3/3 全等、零改动**；未触发 STOP / BLOCKED。

| # | 文件 | 字节（期望 = 实算） | SHA-256（期望 = 实算） | 结果 |
|---:|---|---:|---|---|
| 1 | `artifacts/B03/remediation-plan-m02-r5.md`（待修订基线） | 53671 = 53671 | `AFA33DC23D0A2DA26A52BB010E7E78A0D3AF7C91174D5371751A92DAF23DE2C6` | **MATCH** |
| 2 | `artifacts/B03/remediation-plan-m02-first-review-r5.md`（3 项阻断源） | 30027 = 30027 | `BDA6ECACA881FB6D14DEAAC2A1549D296FF842278C64ADDCEA8E231D63E964C3` | **MATCH** |
| 3 | `artifacts/B03/remediation-plan-m02-r4.md`（R5-B03 相反落点源） | 65433 = 65433 | `85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687` | **MATCH** |
| 4 | `artifacts/requirements/R275-GRILL-D019.md` | 8171 = 8171 | `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697` | **MATCH** |
| 5 | `artifacts/B03/candidates/m02-tree.txt`（60 项，零改动） | 6159 = 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | **MATCH** |
| 6 | `artifacts/B03/fill.json`（判定字段不改） | 194675 = 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | **MATCH** |
| 7 | `artifacts/B03/rule-table.md` | 363663 = 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | **MATCH** |

源文件与 `m02-tree.txt` 比对（实算 = 树内登记）：

| 文件 | 字节 | SHA-256（实算 = 树内） | 树内行 | 结果 |
|---|---:|---|---:|---|
| `src/server/library/renamer.js` | 9334 | `609BADD3E3E7CD499D89D5E20725DF12FCF143A5C0478216C8C3DD49FBEC3268` | L24 | **MATCH** |
| `src/server/library/scanner.js` | 3639 | `68493E99221A41EB971B4E2E60F7E4690A0E9BA2CDB0701474AF5ADB42105B13` | L28 | **MATCH** |
| `src/server/library/naming.js` | 4147 | `11086CA936180AAAADB6D09412E16FDB959060C1D363E077C4EF39DFA385784C` | L20 | **MATCH** |

实查 `renamer.js:69` = `if (fsOps.existsSync(newDir)) throw new Error('target_folder_exists');`（进入 `doRename` 时 `newDir` 必不存在），`:70` = `fsOps.mkdirSync(newDir);`（本轮建出）——这是 §1 修订 R5-B01 删除 `existsSync(newDir)` 守卫的事实依据。`m02-tree.txt` 共 60 行、候选零改动、不重出树。落盘前实查 `artifacts/B03/remediation-plan-m02-r6.md`：`TARGET_EXISTS=false`，本席独占创建，不覆盖任何在档文件。

### 0.3 与 r5 的覆盖关系表（逐节「替换/保留」+ r5 物理行号）

| r5 节（行号） | r6 处置 | 说明 |
|---|---|---|
| §0.1 五项判据（L8—16） | **保留（逐字）** | 本文 §0.1 逐字照抄 |
| §0.2 绑定校验结果（L18—40） | **替换** | 本文 §0.2 重算（7 项绑定 + 3 源文件 vs `m02-tree.txt` 60 项，全 MATCH；另实查 `renamer.js:69/70`） |
| §0.3 与 r4 覆盖关系表（L42—62） | **替换** | 本文 §0.3 改为「与 r5 的覆盖关系表」；r5 L52 的作废清单按下文「作废清单」由 2 项扩为 3 项（R5-B03） |
| §1 修订一（L70—168） | **替换（限 R5-B01 / N-04 列明行）** | 本文 §1 修订 R5-B01 给出删 `createdNewDir` 后的**完整 catch 形态**（`existsSync(newDir)` 守卫**删除**，二选一取「删」）；N-04 删 `if (landed.length)`；r5 L80/L84/L123/L146/L152/L154/L159/L160 中 `createdNewDir` 文字连带作废；try 主体、回归断言（L162—166）逐字不动 |
| §1 修订二（L172—221） | **保留（语义不动，连带文字作废）** | r5 L195/L197/L213 中 `createdNewDir` 引用按 R5-B01 作废（变量已不存在，改法逐字见 §1 修订 R5-B01「连带作废登记」）；单一残留判据 `readdirSync(oldDir).length !== 0`、`throw 'source_folder_residual'`、失败链与「移动/回退/残留顺序」逐字不动；回归断言（L215—219）逐字不动 |
| §1 修订三（L225—306） | **保留（逐字不动）** | `scanFolderFiles` 完整函数形态、573/572 判据、`relOf`、`parseImageName` 第二实参、`repo.upsertFile` 不变；回归断言（L300—304）逐字不动 |
| §1 修订四（L310—360） | **替换（限 R5-B02 列明行 L343—350 推演表 / L358 断言）** | 本文 §1 修订 R5-B02：断言三串与边界段实际文本对齐且**限定只对 §2.1 边界段核验**（不取「反向改边界段加字」）；推演表单一权威计数行按 N-11 收窄；**边界段正文（L320—339）逐字不动**；第 2—5 项自证（L352—356）、末尾自证（L360）逐字不动 |
| §2 新增 `[选择]`（L364—372） | **保留（逐字不动，限 R5-B03 收窄两行）** | R5-01 取法、R4-01—R4-04 不改选、A/B/C 等全部不变；仅 L366/L372 两行「R4-04 逐字不动、不改选」整句按 §1 修订 R5-B03 完整形态收窄为「除作废清单第 3 项子句外逐字不动、不改选」（文字收口，非改选） |
| §3 不改清单（L376—397） | **重发（逐字）** | 本文 §3 逐字重发 r5 L380—397 正文（标 r5 行号，声明未改语义）；节号仍 §3；r5 L378 节标题注不重发，改由本文 §3 新注 |
| §4 预期候选变化（L401—406） | **替换（复述 + N-06 + B01 连带）** | 本文 §4：标题与 L404 的「6 产品 + 3 测试」改为「**4 产品 + 3 测试（本批内容变化），另 6 个在册文件范围不变**」；L403 的 `createdNewDir` 提法随 R5-B01 删除；L405/L406 逐字不动 |
| §5 五项表态（L410—429） | **重发（逐字）+ 闭合登记** | 本文 §5 逐字重发 r5 §5 主体（判据五行 L414—419 / 表态表 L421—427 / 收尾段 L429），另附 r6 闭合登记一段；r5 §5 原节标题注（L412）不重发 |

#### 作废清单（R5-B03；与 r5 §0.3 L52 的作废声明并列，逐字列出 3 项，本文 §0.3 为唯一登记处）

合并稿（r1 + r2 + r3 + r4 + r5 + r6）中，r6 §0.3 显式作废以下三项 r4 声明：

1. r4 §2.2 `doRename` 形态 L361「:71—72 与 :86—100 的事务/回退结构不变」（r5 §0.3 L52 已作废，r6 沿用）。
2. r4 §2.2 `doRename` 形态 L389—390「catch 收敛段维持现盘 :86—100 形态」（r5 §0.3 L52 已作废，r6 沿用）。
3. **r4 §3 R4-04 取法列 L431 的子句「`createdNewDir=false` 移到条件删除之后、事务之前」（r5 §0.3 L52 未作废，r6 本项新增作废）**。该子句与 r5 L119「事务提交之后才置 false」给出相反落点，而 r5 §0.3 L57 同时声明 §3 四项 `[选择]`「逐字不动、未重发」，构成同一语句两份相反表示（一审 §2 R5-B03）。

**B01 连带登记**：按本文 §1 修订 R5-B01 删除 `createdNewDir` 变量（r5 L86 / L119 两行一并删除）后，第 3 项子句所指语句已不存在，同句一并失效并登记；合并稿不再出现 `createdNewDir` 的任何落点，故不再存在「事务之前 / 事务之后」两个相反落点。

**收窄声明（覆盖 r5 全文 5 处整句声明）**：r5 L57 / L80 / L84 / L366 / L372 五处对 R4-04 的「逐字不动、不改选」整句声明，统一收窄为「R4-01—R4-03 全句逐字不动、不改选；R4-04 除作废清单第 3 项列明的子句外逐字不动、不改选」。据此**不得一边声明「逐字不动」一边给出相反落点**。R4-04 其余取法（`moveAll` 后先 rmdir 已搬空一层子目录、仅当 `readdirSync(oldDir).length === 0` 才 rmdir oldDir、残留保留原样不强删、不新增清理/迁移、合并侧同款）逐字不动；r5 L51（R4-03/R4-04 合并侧形态不变）与 L211（R4-04 盘上动作约束逐字保持）针对具体约束、不受影响、逐字不动。本节作废清单只在 §0.3 登记一次；§1 修订 R5-B03 给出的是合并稿 §0.3/§2 应落笔的替换文本（施工文本），不另立登记（第 5 项）。

合并稿中 r6 只替换上述列明行；r1/r2/r3/r4/r5 在档字节不改，r6 只登记 delta。

---

## 1. 三项修订（逐项）

> 每项结构：事实与 file:line → 完整形态 → 推演 / 字面核验（含实际跑出的匹配结果）→ 第 2—5 项逐条自证 → 断言 → 末尾自证。总纪律仍是**同一业务规则只有一个权威实现**（第 3 项）：`doRename` 的失败收敛只有一处 catch；`moveAll` 是「逐文件移动 + 失败回退」唯一权威，catch 回退复用它、不另写第二套移动；`filePlan`/`groupNames`/`rel` 形态逐字不动；`scanFolderFiles` 是「入库枚举」唯一权威。3 项修订全部落在 `renamer.js` 既有函数体与方案 §0.3/§1 记录文字，0 新文件、0 新执行器、0 新旁路/兼容层/后置迁移，无 `identity→library` import、无 `fs.watch`。本文 3 项修订编号用「修订 R5-B01—R5-B03」，与既有 `[选择]` 编号互不占用；本版新增 `[选择]` **0 项**。

### 修订 R5-B01（第 4 项：不可达分支 + 死存储 + 恒真守卫 → 删 `createdNewDir` 与 `existsSync(newDir)`，单一兜底保证不掩盖原错误）

**事实与 file:line**

- r5 §1 修订一完整形态（r5 L82—144）：L85 `fsOps.mkdirSync(newDir);`、L86 `let createdNewDir = true;`、L119 `createdNewDir = false;  // 唯一成功出口：事务提交之后才置 false`、L124 `if (createdNewDir && fsOps.existsSync(newDir)) {`。
- 一审 §2 R5-B01 判定：`createdNewDir` 初值 true，try 内唯一置 false 在事务成功之后随即 `return`，故**进 catch 时恒为 true**；该赋值本身无任何读取方（**死存储**）；`createdNewDir` 为 false 的分支**不可达**；守卫重复校验 `renamer.js:69` 已保证的不变量。r5 L146/L159 两处自证与事实相反。
- 实查（本会话 PowerShell，UTF-8）：r5 全文 `createdNewDir` 命中行 = `75,86,119,123,124,146,152,154,159,160,176,195,197,213,370,403`（16 行）；r5 L86 = `let createdNewDir = true;`；r5 L119 = `createdNewDir = false;  // 唯一成功出口：事务提交之后才置 false（完整 catch 生效前提）`；r5 L124 = `if (createdNewDir && fsOps.existsSync(newDir)) {`；r5 L129 = `if (landed.length) moveAll(fsOps, landed.map((m) => ({ from: m.to, to: m.from })));`（N-04）。
- 现盘 `src/server/library/renamer.js:69` = `if (fsOps.existsSync(newDir)) throw new Error('target_folder_exists');`、`:70` = `fsOps.mkdirSync(newDir);`（Read 实查，与 `m02-tree.txt` L24 哈希全等）。故：`doRename` 只在 `newDir` **不存在**时进入；`newDir` 由本轮 L85 的 `mkdirSync` 建出；进入 catch 的任一失败路径（`moveAll` 失败 / 残留判据抛错 / `repo.transaction` 抛错）都发生在 L85 **之后**，且 try 内**没有任何删除 `newDir` 的语句**（`rmdirSync(oldDir)` 删的是 `oldDir`），故进 catch 时 `newDir` 必然存在。
- 主控要求：给出删掉 `createdNewDir` 后的完整 catch 形态；`existsSync(newDir)` 守卫「留 / 删」**二选一，不得并列两个期望值**；删则必须以同样紧凑的方式保证清理段自身不把原错误掩盖（清理段内 readdir/rmdir 也不得向外抛出）。

**二选一裁定：`existsSync(newDir)` 守卫 —— 删除（唯一期望值，不留、不并列）**

- 事实：由上「:69 + L85 mkdirSync + try 内无删 newDir」可推出进 catch 时 `newDir` 恒存在 ⇒ `fsOps.existsSync(newDir)` 恒真 ⇒ 其 false 分支不可达 ⇒ 属「对上层已保证的不变量重复校验」与「不可达分支」（第 4 项）。
- 「留」不成立：留必须给出**盘上真实可发生的输入**使进 catch 时 `newDir` 不存在。唯一候选是「运行中目录被外部删除」（竞态假设）：它既非确定性盘上输入，也无法自证不属「以后可能」回退；程序自身不产生该输入，且第 4 项禁止为其写回退。故**不取「留」**。
- 「删」的紧凑替代：删掉守卫后，用**单一外层兜底** `try { (1)(2)(3) } catch { /* 清理失败不外抛、不掩盖原错误 */ }` 包住整个清理段，末尾 `throw err` 在兜底之外。`readdirSync`/`rmdirSync`/`mkdirSync`/`moveAll` 在兜底内一律不外抛，保证抛出的始终是触发 catch 的**原错误**；r5 的两处内层 `try{rmdirSync}catch{}` 收成这一处兜底（同一职责一处表示，第 3/5 项）。该兜底是删守卫的等紧凑替代，不是新校验、不是新机制、不是「以后可能」回退。

**完整形态**（合并稿 `src/server/library/renamer.js` 的 `doRename` 全文；替换 r5 §1 修订一 L82—144。try 主体、`groupNames`/`rel`/`filePlan`/`moveAll`/`repo.transaction`、回归断言 L162—166 逐字不动；`[选择] R5-01` 内嵌于同形态不变）：

```js
// doRename（R6 完整形态；替换 r5 §1 修订一 L82—144 的 :70—84 规划 / 旧目录删除 + 完整 catch）
// [选择] R4-04（收敛口径，除 §0.3 作废清单第 3 项子句外逐字不动）；[选择] R5-01（残留失败口径，新增）。
fsOps.mkdirSync(newDir);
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
  return { renamed: true, files: moves.length, from: folderRelPath, to: newFolderName };
} catch (err) {
  // ===== 完整 catch 形态（r6 修订 R5-B01；替换 r5 §1 修订一 L121—143）=====
  // 删 r5 的恒真守卫与死存储（见 §1 修订 R5-B01）：newDir 由 L85 mkdirSync 建出，renamer.js:69 保证
  // 入口时它不存在，进 catch 的失败路径都在建出之后 ⇒ 恒存在；该判定恒真、false 分支不可达（第 4 项）。
  // 单一外层兜底：清理段内 readdir/rmdir/mkdir/moveAll 失败一律不外抛，保证末尾把触发 catch 的原错误上交。
  try {
    // (1) 已落到 newDir 的文件按 moves 原路退回 oldDir：复用 moveAll（逐文件移动 + 失败回退的唯一权威）。
    //     moveAll 自身失败时已把 done 项逐条退回，landed 为空 ⇒ 本步空操作；残留 / 事务失败时 landed 为全部。
    const landed = moves.filter((m) => fsOps.existsSync(m.to));
    for (const m of landed) fsOps.mkdirSync(path.dirname(m.from), { recursive: true });   // 重建 oldDir 的一层子目录
    moveAll(fsOps, landed.map((m) => ({ from: m.to, to: m.from })));                      // 空数组本就无操作（N-04 去长度守卫）
    // (2) 清掉 newDir 下本轮建出的空一层子目录：只删空一层，不递归、不碰非空目录。
    for (const e of fsOps.readdirSync(newDir, { withFileTypes: true })) {
      if (e.isDirectory() && fsOps.readdirSync(path.join(newDir, e.name)).length === 0) {
        fsOps.rmdirSync(path.join(newDir, e.name));
      }
    }
    // (3) 仅当 newDir 确实为空才 rmdir；非空则保留（绝不递归删，避免丢文件）。
    //     正常失败路径下 newDir 被完整清除 ⇒ 下次调用 :69 不再触发 target_folder_exists ⇒ 有界重试不再被残留空目录卡住。
    if (fsOps.readdirSync(newDir).length === 0) fsOps.rmdirSync(newDir);
  } catch { /* 清理失败不外抛、不掩盖原错误：newDir 由本轮建出，正常失败路径下清理段不抛；二阶故障收敛仍为 N-01/N-03 已知边界 */ }
  throw err;
}
```

catch 三步逐字要点（顺序与 r5 一致，**功能形态不动**）：(1) `landed` 按 `m.to` 存在性过滤、复用 `moveAll` 原路退回；(2) 只 `rmdirSync` `readdirSync(...).length === 0` 的一层子目录；(3) 只在 `readdirSync(newDir).length === 0` 时删 `newDir`；**无 `rmSync`/`{ recursive:true }` 删除、`newDir` 非空即保留、末尾 `throw err` 上交原错误**。相对 r5 的增量只有：删 `let createdNewDir = true;`、删 `createdNewDir = false;`、删 `if (createdNewDir && fsOps.existsSync(newDir))` 守卫、删两处内层 `try{rmdirSync}catch{}`、加一层 `try{…}catch{}` 兜底、N-04 删 `if (landed.length)`。

**连带作废登记（B01 删除 `createdNewDir` 的直接文字后果，纯记录层、不改任何语义）**

r5 全文 16 行命中 `createdNewDir`。其中 L75（现盘 `:95—98` 形态）、L176（r4 L388 历史事实）、L370（R5-01 理由列 r4 L388—390 历史事实）三行描述的是**现盘 / r4 在档字节**，事实仍真、逐字不动。其余 13 行描述的是合并稿形态，按 B01 作废或改写：

| r5 行 | 处置 | 改法 |
|---|---|---|
| L86 / L119 | **删除** | 两行整体删去（变量声明与唯一赋值），完整形态中不再出现 |
| L80 / L84 | **改写** | L80「`[选择] R4-04` 逐字不动」按 §0.3 收窄声明改写；L84 代码注释改为「`[选择] R4-04`（收敛口径，除 §0.3 作废清单第 3 项子句外逐字不动）」——已写入上方完整形态 |
| L123 / L124 | **删除** | 守卫注释与 `if (createdNewDir && fsOps.existsSync(newDir))` 整体删去，换成单一兜底 `try {` |
| L146 / L152 / L154 / L159 / L160 | **替换** | 由本文修订 R5-B01 的「catch 三步逐字要点 + 推演表 + 第 2—5 项逐条自证」整体替换；不再出现 `createdNewDir` 语义、不再出现与之相反的自证 |
| L195 | **改写** | 「紧随其后的 `repo.transaction(...)`（现盘 `:86—92` 逐字不动）、`createdNewDir = false;`、`return { renamed: true, ... };` 三行」→「…`repo.transaction(...)`（现盘 `:86—92` 逐字不动）、`return { renamed: true, ... };` 两行」；其余逐字不动 |
| L197 | **改写** | 「`repo.transaction`、`createdNewDir=false`、`return renamed:true` 三行全部位于该判据之后」→「`repo.transaction`、`return renamed:true` 两行全部位于该判据之后」；其余（含「取值唯一、无并列期望值」）逐字不动 |
| L213 | **改写** | 「`createdNewDir`/事务/返回的顺序只在修订一完整形态写一次；小改动 = 1 行判据 + 1 行 `rmdirSync` 无条件化 + `createdNewDir=false` 位置」→「事务/返回的顺序只在修订一完整形态写一次；小改动 = 1 行判据 + 1 行 `rmdirSync` 无条件化」；其余逐字不动 |
| L403 | **改写** | 「`renamer.js`（`doRename`/`const moves`/`createdNewDir`）」→「`renamer.js`（`doRename`/`const moves`）」（与 §4 N-06 一并落笔） |

**推演 / 字面核验（含实际跑出的匹配结果）**

静态核验实跑输出（本会话 PowerShell，`[System.IO.File]::ReadAllLines(…, UTF8)`）：

```
r5 全文 createdNewDir 命中行 = 75,86,119,123,124,146,152,154,159,160,176,195,197,213,370,403
r5 L86  = [let createdNewDir = true;]
r5 L119 = [createdNewDir = false;  // 唯一成功出口：事务提交之后才置 false（完整 catch 生效前提）]
r5 L124 = [if (createdNewDir && fsOps.existsSync(newDir)) {]
r5 L129 = [if (landed.length) moveAll(fsOps, landed.map((m) => ({ from: m.to, to: m.from })));]
renamer.js:69 = [if (fsOps.existsSync(newDir)) throw new Error('target_folder_exists');]
renamer.js:70 = [fsOps.mkdirSync(newDir);]
```

落盘自检（本文落盘后对 `artifacts/B03/remediation-plan-m02-r6.md` 实跑，输出逐字如下）：完整形态代码段内 `createdNewDir` 出现 **0** 次、catch 内 `existsSync(newDir)` 出现 **0** 次、`if (landed.length)` 出现 **0** 次、`throw err` 出现 **1** 次且位于兜底 `catch {}` 之后。

| 场景 | 输入 | 推演链 | 结果 |
|---|---|---|---|
| **C1 / C1B（子目录改名失败，`newDir/2` 空壳）** | `oldDir/2/x.jpg`（或两张图）；注入 `fsOps.renameSync` 第 k 条抛错 | r4 L369 先建 `newDir/2`；`moveAll` 抛错前把 `done` 项逐条退回 `oldDir`，`newDir/2` 空壳仍在 → 进 catch（无守卫） | 兜底内 (1) `landed=[]` → `moveAll(fsOps,[])` 空操作；(2) `rmdirSync` 空的 `newDir/2`；(3) `readdirSync(newDir).length===0` → `rmdirSync(newDir)` → `existsSync(newDir)=false`；`throw err` 上交原注入错 → `{ok:false, continueOnOldDir:true, pending:true}`；**下次重试 `:69` 不再抛 `target_folder_exists`**。与一审 C1/C1B 输出逐项一致 |
| **C2（事务失败）** | `repo.transaction` 抛错 | 文件已全落 `newDir`、`oldDir` 已删 | 兜底内 (1) `landed` 为全部 → `mkdirSync` 重建 `oldDir/<sub>`、`moveAll` 原路退回；(2)(3) 清 `newDir`；`throw err` 上交；记录未提交、盘上回 `oldDir`、无状态分裂。与一审 C2 一致 |
| **C3 / C4（残留判据，孤儿 `.rot` / 深层 `2/3/`）** | `oldDir` 顶层含 `x.jpg.rot` 或 `2/3/x.jpg` | `source_folder_residual` 在事务与 `renamed:true` 之前抛出 | 兜底内 (1) 已落 `newDir/2/...` 原路退回；(2)(3) 清 `newDir`；`throw err` 上交；`renamed` 从未 true、`rel_path` 未变、`.rot`/深层内容逐字节保留、无递归删。与一审 C3/C4 一致 |
| **C6（二阶故障：catch 内第二次 `moveAll` 再失败）** | 残留/事务失败 + 回退 `moveAll` 再注入抛错 | (1) 的 `moveAll` 抛错 → **单一兜底吞掉清理段错误** → 末尾 `throw err` 抛出触发 catch 的**原错误**（不再是清理错误替换原错误，即「不把原错误掩盖」） | 一审 C6 已核性质逐项不变：`newDir` 保留 1 文件 / `oldDir` 1 文件、内容多重集 `["X1","X2"]` 不变、`rmSyncCalls:0`、无递归删除、`{ok:false, continueOnOldDir:true, pending:true}`；(2)(3) 因兜底短路未执行，与 r5 形态同（r5 也是清理错误直接外抛跳过 (2)(3)）。收敛未定义仍为一审 §8 N-01/N-03 **已知边界**，本版不新增机制 |
| **`newDir` 在进 catch 时不存在（外部竞态假设）** | 假设运行中被外部删除 | 该输入**非盘上真实可发生的确定性输入**，仅用于证明删守卫不引入掩盖、且不为其写回退/分支 | 兜底内 (1) `landed=[]`（无 `m.to` 存在）→ 空操作；(2) `readdirSync(newDir)` 抛 → 被同一兜底吞掉 → `throw err` 仍抛出原错误；不掩盖、不外抛、无新增判定。程序自身不产生该输入 |
| **N-02 已知边界（失败路径丢空的一层子目录）** | `oldDir` 下有空的一层子目录 | try 内先 rmdir 空子目录 → 残留判据抛错 → catch 只重建有文件落过的目录，空子目录不再出现（一审 §8 N-02 / C5 `emptyDirInOldAfter:false`） | 只登记为**已知边界**：无文件/记录损失（D019-2「子目录本身不产生图库记录」、D019:86「不新增排序/展示/统计口径」）；**不新增重建机制**（第 4 项）。逐字登记见 §2 |

**第 2—5 项逐条自证**（本修订不违反第 2—5 项）：

- 第 2 项：改法全在 `renamer.js` 既有 `doRename` 函数体内；`moveAll`/`groupNames`/`rel`/`filePlan`/`repo.transaction` 形态不动；注入 `fsOps` + `moves` 可脱离 UI/DB 纯测（一审 §3 复刻 C1—C6 即如此，未起 UI、未起 DB）；无 `identity→library` import、无 `fs.watch`；依赖单向不变。
- 第 3 项：失败收敛仍只有**一处 catch**（(1)(2)(3) 同处）；文件移动回退复用 `moveAll` 唯一权威，不另写第二套移动循环；删 `createdNewDir`、删守卫、删两处内层 `try{rmdirSync}catch{}` 是**收成单一兜底**（同一职责一处表示），不是新增执行器/清洗层/旁路/兼容层/后置迁移；「结构不变」声明作废不是覆写而是补齐同一职责的完整形态。
- 第 4 项：`createdNewDir` 恒真 + 死存储 + `existsSync(newDir)` 恒真判定 + `if (landed.length)` 空守卫 + 不可达 false 分支，共 4 类「不存在的判定」全删；不留不可达分支；「运行中目录被外部删除」属竞态假设，本版**未**为其写回退/分支；单一兜底是删守卫后保证 `throw err` 的等紧凑替代（非新校验）；step(2)/(3) 只删已核为空的目录，`rmdirSync` 在正常失败路径下不抛、兜底不触发；`landed`、`空一层子目录`、`newDir 为空` 三判定各对应真实输入（moveAll 失败 / 残留 / 事务失败）。
- 第 5 项：「newDir 是否由本轮建出、失败须收敛」不再由常量 `createdNewDir` 表示，改由 L85 `mkdirSync(newDir)` + `renamer.js:69` 入口保证**一处事实**推出；`moves` 仍只声明一次，规划与回退共用同一份；`createdNewDir` 落点不再有 r4 L431 / r5 L119 两份相反表示（R5-B03）；小改动局部化在 `doRename` 一函数（外加 13 行纯记录层连带文字），不牵动 `mergeArtistFolders`/`scanner.js`/`naming.js`。

**断言**（静态文本核验 + 回归断言，均可执行）：

1. 合并稿 `src/server/library/renamer.js` 的 `doRename` 函数体代码段内：`let createdNewDir`、`createdNewDir = false`、`if (createdNewDir &&`、`if (fsOps.existsSync(newDir))` 四种语句各出现 **0** 次；`if (landed.length)` 出现 **0** 次（N-04）；catch 内单一兜底 `try { … } catch { /* … */ }` 存在，`throw err;` 语句出现 **1** 次且位于兜底之后。
2. 合并稿 `doRename` 中 `rmSync` 出现 0 次、`{ recursive: true }` 仅出现在 `mkdirSync`（重建旧目录）、非删除；catch 内 `readdirSync`/`rmdirSync` 全部位于单一兜底 `try` 内。
3. C1 / C1B / C2 / C3 / C4 / C6 回归断言**逐字沿用 r5 §1 修订一 L162—166**，不改一字（一审已自跑通过，本版功能形态未动）。
4. 本修订不引入 `fs.watch`、不引入 `identity→library` import；0 新文件 / 0 新执行器 / 0 旁路 / 0 兼容层 / 0 后置迁移（与 §5 表态一致）。

**末尾自证**：修订 R5-B01 不违反第 2—5 项（逐条见上）；`existsSync(newDir)` 守卫取「删」为唯一期望值，删 `createdNewDir` 后的完整 catch 形态为 R5-B01 的唯一闭合形态；四项必修功能闭环（C1—C6）语义未动。

---

### 修订 R5-B02（R3-B05 同型：字面断言与 §2.1 边界段不符 + N-11 自指 → 断言对齐且限定只对边界段核验）

**事实与 file:line**

- r5 §1 修订四 L358 回归断言要求「合并稿 §2.1 含『入库枚举唯一权威』『分配空间枚举唯一权威』『routes.js、presence.js 零枚举』三串」；而其自身规定的边界段（r5 L324 / L328）实际写作 `「入库枚举」唯一权威` / `「合并 / 改名的分配空间枚举」唯一权威`——按字面执行 2/3 必失败（一审 §7.2）。
- 自指排查实跑（本会话 PowerShell，r5 全文逐行 `Contains`）：
  ```
  入库枚举唯一权威（旧串）      => 全文命中行 = 239,348,358
  「入库枚举」唯一权威（对齐串） => 全文命中行 = 68,316,324
  分配空间枚举唯一权威（旧串）  => 全文命中行 = 348,358
  ```
  即：旧串在 L239（`scanner.js` 代码注释）、L348（推演表自身）、L358（断言行）也命中；**连对齐串 `「入库枚举」唯一权威` 也在 L68（§1 引言）、L316（修订四主控要求行）命中**。故即便全文 grep 命中，也无法区分「§2.1 边界段命中」与「方案自身文字命中/自指命中」。这正是要求「限定只对 §2.1 边界段做核验、不得全文 grep」的原因。
- N-11：r5 L348 推演表「单一权威计数」行以「只登记 1 处」作全文计数表述，与 L239（代码注释）、L348/L358（方案自身文字）自指冲突（一审 §8 N-11）。

**二选一裁定：取「断言与文本对齐 + 限定只对 §2.1 边界段核验」，不取「反向改边界段加字」（唯一期望值，不并列）**

r5 L320—339 的【枚举边界】正文段**逐字不动**（它是主控必修 4 已通过的功能形态，且 D019 原文 L75—81 一字不改）。只改 L343—350 推演表与 L358 断言两处文本，使核验对象、核验范围、字面串三者一致。

**完整形态**（替换 r5 §1 修订四 L343—350 推演表与 L358 回归断言；边界段正文 L320—339、第 2—5 项自证 L352—356、末尾自证 L360 逐字不动）：

推演表（替换 L343—350，核验对象一律为「合并稿 §2.1 表后追加的『枚举边界』正文段」，即 r5 L321—338 代码块内容 18 行）：

```
| 检查 | 对象 | 结果 |
|---|---|---|
| 边界段存在且三串对齐 | 合并稿 §2.1 表后「枚举边界」正文段（r5 L321—338） | 该段含 `「入库枚举」唯一权威`、`「合并 / 改名的分配空间枚举」唯一权威`、`routes.js、presence.js 零枚举` 三串，实测各命中 1 次（见本节「字面核验实跑输出」） |
| 单一权威计数（限定边界段，N-11 收窄） | 同上，仅该 18 行正文段 | 边界段内 `scanFolderFiles` 以 `「入库枚举」唯一权威` 声明一处、`groupNames` 以 `「合并 / 改名的分配空间枚举」唯一权威` 声明一处；该段不含与 r4 L302 冲突的「目录枚举唯一权威 = renamer」表述。**核验范围只此一段，不按全文出现次数计**：r5 L239（`scanner.js` 代码注释）、L68（§1 引言）、L316（修订四主控要求行）、L348（本推演表）、L358（回归断言行）均为方案自身文字，不在核验范围内 |
| 零枚举可 diff 核 | `routes.js`/`presence.js` | 与 `m02-tree.txt` 在档字节一致，无 `readdirSync`/目录枚举新增（r4 §2.3 零改动清单已登记） |
| D019 原文未改 | `R275-GRILL-D019.md` | 哈希仍 `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697`（§0.2 #4 MATCH），未改一字 |
```

回归断言（替换 L358）：

```
**回归断言**（文本一致性核验，非产品行为断言；**核验对象只限合并稿 §2.1 表后追加的「枚举边界」正文段（r5 L321—338 的 18 行代码块内容），不对全文 grep**）：该段含 `「入库枚举」唯一权威`、`「合并 / 改名的分配空间枚举」唯一权威`、`routes.js、presence.js 零枚举` 三串（实测各命中 ≥1，见本节字面核验实跑输出）；该段不含与 r4 L302 冲突的「目录枚举唯一权威 = renamer」表述，也不含 `入库枚举唯一权威` / `分配空间枚举唯一权威` 两条无括号旧串；`R275-GRILL-D019.md` 哈希与 §0.2 #4 全等（未改裁定文字）。
```

**推演 / 字面核验（含实际跑出的匹配结果）**

核验方法：抽取 r5 §1 修订四【枚举边界】正文段（r5 物理行 L321—338，`ReadAllLines(…, UTF8)` 后 `[320..337] -join "`n"`，共 18 行、1473 字节），对 5 个串做 `[regex]::Matches($boundary, [regex]::Escape($k)).Count`。**实跑输出（本会话 PowerShell）**：

```
BOUNDARY_SEGMENT = r5 L321..L338 (18 lines, 1473 bytes)
NEW1 「入库枚举」唯一权威                    | boundary_match=1
NEW2 「合并 / 改名的分配空间枚举」唯一权威    | boundary_match=1
NEW3 routes.js、presence.js 零枚举           | boundary_match=1
OLD1 入库枚举唯一权威（r5 L358 旧串）        | boundary_match=0
OLD2 分配空间枚举唯一权威（r5 L358 旧串）    | boundary_match=0
SELFREF 全文命中行：
  入库枚举唯一权威      => 239,348,358
  「入库枚举」唯一权威  => 68,316,324
  分配空间枚举唯一权威  => 348,358
```

结论：对齐后的三串在**限定范围（§2.1 边界段）**内 **3/3 命中**；r5 L358 的两条旧串在该段 **0/2 命中**（印证一审「2/3 按字面失败」）。`「入库枚举」唯一权威` 在 L68/L316 的自指命中被「限定只对边界段核验」排除，故断言不再自指、不再要求不存在的串。N-11 的「只登记 1 处」全文计数措辞已删除并改为「限定边界段、不按全文出现次数计」。

**第 2—5 项逐条自证**（本修订不违反第 2—5 项）：

- 第 2 项：纯方案文本（推演表 2 行 + 断言 1 行）修订，不触产品分层；`scanner`/`renamer` 各自职责不变。
- 第 3 项：消解的是「断言与文本不符 + 自指」，不新增第二套核验、第二套枚举或第二套处理；边界段逐字不动、D019 文字不改；无覆写/旁路/兼容层/后置迁移。
- 第 4 项：断言三串改为边界段**实际存在**的文本（实测 3/3），不针对不存在的串；核验范围限定到 §2.1 边界段，避免对 L68/L239/L316/L348/L358 自指；N-11「只登记 1 处」措辞删除；不写不可达分支、不写「以后可能」回退。
- 第 5 项：断言串与边界段文本**对齐**，同一事实（枚举权威声明）只在 §2.1 边界段一处被核验；「只登记 1 处」不再与 L239/L348 自指冲突；「两份相反声明」收成单点；小改动 = L343—350 推演表 + L358 断言，边界段一字不动。

**断言**（可执行文本核验）：

1. 限定范围（合并稿 §2.1 表后【枚举边界】正文段 18 行）内 `「入库枚举」唯一权威` / `「合并 / 改名的分配空间枚举」唯一权威` / `routes.js、presence.js 零枚举` 三串各命中 ≥1（实测 1/1/1）。
2. 合并稿 §2.1 边界段内**不含** `入库枚举唯一权威` / `分配空间枚举唯一权威` 两条无括号旧串（实测 0/0）；r5 L358 旧断言形态不再出现。
3. 断言行逐字含「核验对象只限合并稿 §2.1 表后追加的」与「不对全文 grep」；推演表「单一权威计数」行逐字含「核验范围只此一段，不按全文出现次数计」（N-11）。
4. `R275-GRILL-D019.md` 哈希与 §0.2 #4 全等（未改裁定文字）；边界段正文（r5 L321—338）逐字未改。

**末尾自证**：修订 R5-B02 不违反第 2—5 项（逐条见上）；取「断言对齐 + 限定边界段核验」为唯一期望值，不取「反向改边界段加字」，二者不并列；边界段与 D019 原文一字未动。

---

### 修订 R5-B03（两份相反落点 → §0.3 显式作废 r4 §3 R4-04 子句 + 收窄「逐字不动」声明）

**事实与 file:line**

- r4 §3 R4-04 取法列（r4 L431）明写「`createdNewDir=false` 移到条件删除之后、事务之前」；r5 L119 把它放在**事务提交之后**（`createdNewDir = false;  // 唯一成功出口：事务提交之后才置 false`）。
- r5 §0.3 L52 只作废 r4 L361 与 L389—390 两条 §2.2 声明；L57 同时声明 §3 四项 `[选择]`「保留（逐字不动，未重发）」、L366/L372 声明 R4-04「逐字不动、不改选」。故合并稿对同一条语句存在两个相反落点（一审 §2 R5-B03、§5）。
- 实跑核验（本会话 PowerShell，UTF-8）：
  ```
  r4 L431 含 "`createdNewDir=false` 移到条件删除之后、事务之前"  = True
  r5 L52 作废清单仅列 r4 L361 与 L389—390（未含 R4-04 该子句）
  r5 L119 = [createdNewDir = false;  // 唯一成功出口：事务提交之后才置 false（完整 catch 生效前提）]
  ```
  （r4 §3 L431 子句带反引号包裹 `createdNewDir=false`，核验串按原文逐字取。）

**完整形态**（§0.3「作废清单」为唯一登记处，逐字见本文 §0.3；本节给出 r5 §0.3 L52 / L57 两行替换文本、r5 §2 L366 / L372 两行收窄文本，均属 B03 收口的直接文字后果，非新增修订、非改选）：

r5 §0.3 L52 行替换为（作废清单由 2 项扩为 3 项）：

```
| §2.2 `doRename` 形态（L360—391） | **替换** | 修订一（完整 catch 形态）+ 修订二（残留唯一口径，新增 `[选择]` R5-01）；r4 L361「:71—72 与 :86—100 的事务/回退结构不变」、L389—390「catch 收敛段维持现盘 :86—100 形态」**、r4 §3 R4-04 取法列 L431「`createdNewDir=false` 移到条件删除之后、事务之前」子句**三项声明**作废**（详见 §0.3 作废清单；第 3 项按 R5-B01 删除 `createdNewDir` 后同句一并失效并登记） |
```

r5 §0.3 L57 行替换为（收窄「逐字不动」整句声明）：

```
| §3 四项 `[选择]`（L422—433） | **保留（逐字不动，未重发；R4-04 按收窄声明）** | 硬约束 1、2：R4-01—R4-03 全句逐字不动、不改选；R4-04 除 §0.3 作废清单第 3 项列明的子句外逐字不动、不改选；本文 §2 只新增 R5-01 |
```

r5 §2 L366 行替换为：

```
> r4 §3 的 R4-01—R4-04 四项 `[选择]`：R4-01—R4-03 **逐字不动、不改选**；R4-04 **除 §0.3 作废清单第 3 项列明的「`createdNewDir=false` 移到条件删除之后、事务之前」子句外逐字不动、不改选**（硬约束 1、2，§0.3 标「保留、未重发」）；三个既有 `[选择]` A/B/C、`construction-plan.md` §10 C1—C12、§10.1 D1—D3、R2-01—R2-05、R2-06（失效登记）、R3-01/R3-02（被 R4-01 合并替换）、R3-03 均不变。本节只登记本轮 **1 项** 新增 `[选择]`（即主控预期「仅 R5-01」）；**不作为通过条件**，判据只回 02 原件、D019 原文与 §0.1 五项。
```

r5 §2 L372 行替换为：

```
**与 R4-04 的关系（显式消解，R3-B05 同型防护）**：R4-04 除 §0.3 作废清单第 3 项列明的 `createdNewDir` 落点子句外逐字不动、不改选（该子句按 R5-B01 删除 `createdNewDir` 后一并失效并登记，合并稿不再出现任何 `createdNewDir` 落点）；其「残留保留原样、不强删、不新增清理/迁移」约束的是**盘上动作**（不删除残留文件），**并未规定「残留是否允许提交事务」**——那正是 r4 遗漏的口径，由 R5-01 补齐。两者约束对象不同（盘上动作 vs 提交决策），不构成两份相反取法同时有效的并存声明。新增 `[选择]` 合计 **1 项**。
```

说明：r5 L80 / L84 的「R4-04 逐字不动」由修订 R5-B01 完整形态的代码注释按同一收窄口径改写（已写入 R5-B01 完整形态）；r5 L51 / L211 针对具体约束/合并侧形态的声明不受影响、逐字不动。作废清单只在 §0.3 登记一次；本节给出的替换文本是合并稿 §0.3/§2 应落笔的施工文本，不另立登记（第 5 项）。

**推演 / 字面核验（含实际跑出的匹配结果）**

```
实跑（r5 一审 §2 R5-B03 判定复现）：
  r4 §3 R4-04 取法列 L431 含「`createdNewDir=false` 移到条件删除之后、事务之前」 = True
  r5 §0.3 L52 作废清单 = [r4 L361, r4 L389—390]（未含 R4-04 该子句）
  r5 L119 落点 = 事务提交之后   ⇒ 与 r4 L431「事务之前」相反，两份相反落点成立
落盘自检（本文落盘后实跑，输出逐字如下）：
  r6 §0.3 作废清单逐字含第 3 项 r4 §3 R4-04 L431 子句 = True
  r6 §0.3 收窄声明逐字覆盖 r5 L57/L80/L84/L366/L372 五处 = True
  r6 §1 修订 R5-B01 完整形态代码段内 createdNewDir 落点语句出现次数 = 0（R5-B01 已删；r6 正文对 r5 L119 的引用属事实陈述、非合并稿落点）
```

收口链：r4 L431 子句在 §0.3 显式作废（与 L361/L389—390 并列共 3 项）→ B01 删除 `createdNewDir` 使该子句所指语句不存在、同句一并失效并登记 → r5 L57/L80/L84/L366/L372 五处「逐字不动」收窄为「除该子句外逐字不动」→ 合并稿不再有 `createdNewDir=false` 的任何落点，**不存在「一边声明逐字不动、一边给相反落点」**。

**第 2—5 项逐条自证**（本修订不违反第 2—5 项）：

- 第 2 项：纯方案记录层（§0.3 覆盖表 + §2 两行文字），不触产品分层；`renamer.js`/`scanner.js` 职责不变。
- 第 3 项：作废的是 r4 §3 R4-04 的一条**相反落点子句**，恢复「同一语句单一落点」；不新增实现/执行器/旁路/兼容层/后置迁移；R4-04 其余取法（先 rmdir 空子目录、空才删 oldDir、残留不强删不迁移、合并侧同款）逐字不动；不改选任何 `[选择]`。
- 第 4 项：B01 删除 `createdNewDir` 后该子句所指变量不存在，登记一并失效、**不给不存在的语句留判定或落点**；无不可达分支、无「以后可能」回退；收窄声明是对既有文字的一致性收口，不是新校验。
- 第 5 项：`createdNewDir` 落点由「r4 L431 事务之前 / r5 L119 事务之后 / r4 L361 / r4 L389—390」四份表示收成「删除变量、单一 catch 形态」一处；§0.3 作废清单与 §1 修订 R5-B01 形态指向同一事实，不复制第二份；五处「逐字不动」由一处收窄声明统一覆盖，改口径只动声明。

**断言**（可执行文本核验）：

1. r6 §0.3「作废清单」逐字列出 **3 项**，第 3 项逐字含 r4 §3 R4-04 取法列 L431 的「`createdNewDir=false` 移到条件删除之后、事务之前」子句，且与 r4 L361 / L389—390 并列。
2. r6 §0.3「B01 连带登记」逐字含「同句一并失效并登记」；r6 §1 修订 R5-B01 完整形态（合并稿 `doRename` 代码段）内 `createdNewDir = false` 落点语句出现次数 = **0**（r6 正文对 r5 L119 的引用属事实陈述、非合并稿落点）。
3. r6 §0.3「收窄声明」逐字覆盖 r5 L57 / L80 / L84 / L366 / L372 五处；r6 全文无「R4-04 逐字不动、不改选」未经限定的整句声明与相反落点并存。
4. r4 §3 R4-04 其余取法列文字（`moveAll` 后先 rmdir 已搬空一层子目录、`readdirSync(oldDir).length === 0` 才 rmdir oldDir、残留保留原样、不新增清理/迁移、合并侧同款）逐字未改；`[选择]` R4-01—R4-04 / R5-01 取法不变、本版新增 `[选择]` = **0**。

**末尾自证**：修订 R5-B03 不违反第 2—5 项（逐条见上）；§0.3 作废清单与收窄声明为 R5-B03 的唯一闭合形态，不新增 `[选择]`、不改选。

---

## 2. 顺带三处（r5 一审 §8 列为非阻断，限此三处；不扩机制）

> 本节三处均为记录层/形态层的收口，不新增重建机制、不新增校验、不改功能形态。编号沿用 **r5 一审 §8** 的 N-04 / N-06 / N-02（与 r3 二审 §8 的同号 N-04/N-06 不同物，勿混）。

**N-04（catch 内 `if (landed.length)` 守卫与直接 `moveAll(landed…)` 行为相同 → 删掉）**

- 事实：r5 L129 = `if (landed.length) moveAll(fsOps, landed.map((m) => ({ from: m.to, to: m.from })));`；`moveAll`（`renamer.js:17—30`）对空数组 `moves=[]` 是零迭代空操作，故该守卫无业务效果（一审 §8 N-04）。
- 改法：已在 §1 修订 R5-B01 完整形态中改为 `moveAll(fsOps, landed.map((m) => ({ from: m.to, to: m.from })));`（删 `if (landed.length)`），不另写第二处。
- 核验：r6 完整形态中 `if (landed.length)` 出现 0 次（落盘自检）；C1/C1B（`landed=[]`）行为不变（一审已自跑）。
- 第 2—5 项：删的是无业务效果的重复判定（第 4/5 项），不动分层、不动权威、不留不可达分支、小改动一行。**不违反第 2—5 项**。

**N-06（r5 §4「6 产品 + 3 测试」与前文实际 4 产品 + 3 测试不自洽 → 改口径）**

- 事实：r5 §4 标题（L401）与 L404 写「应仍 6 产品 + 3 测试」，而其下 r4 §5（L460—474）实际枚举为 **4 产品 + 3 测试**（`renamer.js`/`naming.js`/`scanner.js`/`repair.js` + 三本测试），共 7 个文件；一审 §8 N-06 建议下一版改为「4 产品 + 3 测试（本批内容变化），另 6 个在册文件范围不变」。
- 改法：r6 §4 标题改为 `## 4. 预期候选变化（4 产品 + 3 测试）`；L404 的「应仍 6 产品 + 3 测试」逐字替换为「应仍 **4 产品 + 3 测试（本批内容变化），另 6 个在册文件范围不变**」（措辞逐字取自一审 §8 N-06 建议，不自行推数、不改集合）；L403 的 `createdNewDir` 提法按 R5-B01 删除（连带，见 §1 修订 R5-B01 连带作废登记）。
- 核验：r6 §4 内「6 产品 + 3 测试」出现 0 次；r6 §4 内「4 产品 + 3 测试（本批内容变化），另 6 个在册文件范围不变」出现 1 次（落盘自检）；内容变化文件集合与 r4 §5 逐字一致（本版不新增、不删除、不改集合）。
- 第 2—5 项：纯记录层计数口径对齐，不触产品分层、不新增机制、不新增判定、同一事实只在 §4 一处表示。**不违反第 2—5 项**。

**N-02（失败路径丢「空的一层子目录」→ 只登记为已知边界，不新增重建机制）**

- 事实：失败路径会丢失 `oldDir` 下的**空的一层子目录**（try 内先 rmdir 空子目录 → 残留判据抛错 → catch 只重建有文件落过的目录）；一审 §8 N-02 / C5 `emptyDirInOldAfter:false`。
- 登记（**只登记，不新增机制**）：该边界**无文件/记录损失**——D019-2（L36）「子目录本身不产生图库记录，也不是展示单位」、D019:86「子目录的排序、展示、统计口径不由本条新增」；本版**不为该空目录新增重建、迁移或清理机制**（第 4 项禁止为不存在的需求写回退）。已同时写入 §1 修订 R5-B01 推演表「N-02 已知边界」一行。
- 核验：r6 全文不含为该边界新增的 `mkdirSync`/重建/迁移调用；C3/C4/C5 行为与一审自跑一致。
- 第 2—5 项：只登记、不改代码、不加判定、不动分层、单一事实一处登记。**不违反第 2—5 项**。

---

## 3. 不改清单（r5 已通过项逐字保留）

> 本节为 r5 §3（r5 物理行 **L376—397**）正文**逐字重发**：标题按 r6 节号仍为 `## 3.`，仅括注由「r4 已通过项」改为「r5 已通过项」；r5 L380—397 正文（含 `> 硬约束` 行、14 条表行、行号标注）**逐字未改、语义未改**，声明未改语义。r5 L378 节标题注不重发（其「按 r5 节号改为 ## 3」对 r6 不适用），由本注替代。r5 在档字节不动；r6 三项修订不改变其结论。注意：本节表内第 14 条的 N-04/N-06/N-07 指 **r2 §8 / r3 二审** 的非阻断登记，与本文 §2 的 **r5 一审 §8** N-04/N-06/N-02 不同物。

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

## 4. 预期候选变化（4 产品 + 3 测试）

- `artifacts/B03/candidates/m02-tree.txt` **零改动**：仍 **60 项、0 新增 / 0 删除**（r6 为纯方案 delta，三项修订落在 `renamer.js` 的 `doRename`/`const moves` 与方案 §0.3/§1 记录文字，`groupNames`/`takenFor`/`rel` 仍为 `renamer.js` 文件内私有形态，`relOf`/`layers` 仍为 `scanFolderFiles` 函数内局部，均不产生新路径）。三源文件与 `m02-tree.txt` 3/3 全等（§0.2）。本方案不预填哈希（编码席实算后写入，按 AGENTS §5 内容层重绑定）。
- 内容变化文件集合按 r4 §5（L460—474）实际枚举：应仍 **4 产品 + 3 测试（本批内容变化），另 6 个在册文件范围不变**（仍在 r2 §6 的 15 文件范围内；措辞逐字取自 r5 一审 §8 N-06 建议，不自行推数）；本轮 3 项修订 + 3 处顺带**不新增、不删除、不改集合**——修订 R5-B01 / R5-B03 落 `renamer.js` 与方案记录文字，修订 R5-B02 落方案 §2.1 相关文字，`naming.js`/`repair.js`/三本测试的改动范围与 r4 §5 口径一致、本轮不再触碰。
- `artifacts/B03/fill.json` 判定字段**不改**；三校验（`node tools/verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B03`）末行仍 PASS；`npm test` 断言数不因本版记录层修订变化，`fail 0`（基线 132 不作阈值）。本版无候选字节变化，未跑上述三校验与 `npm test`，由编码席落盘后按 AGENTS §7.2 跑。
- 本方案**不宣布 PASS**；候选落盘后按 r2 §4 第 9 步重走完整一审 + 二审；`fill.json` 判定字段任何改动按 AGENTS §5 属内容层，须回一审。

---

## 5. 五项逐条表态

> 本节主体（判据五行 / 表态表 / 收尾段）为 r5 §5（r5 物理行 L414—429）**逐字重发**，节号仍 §5；r5 §5 原节标题注（L412）不重发，由本注替代。末尾另附「r6 闭合登记」一段（本版新增，不在逐字重发范围内）。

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

**r6 闭合登记（本版新增，不在逐字重发范围内）**：r5 独立一审（`remediation-plan-m02-first-review-r5.md` §9）曾就 r5 增量判第 3 项（记录层 R5-B03）、第 4 项（R5-B01 / R5-B02）、第 5 项（R5-B02 / R5-B03）不成立，同时**四项必修的功能闭环已由一审自跑 C1 / C1B / C2 / C3 / C4 / C6 逐项通过**。本版 §1 三项修订逐条闭合：R5-B01 删恒真守卫 `createdNewDir` 与死存储、`existsSync(newDir)` 守卫取「删」为唯一期望值并以单一兜底保证清理段不掩盖原错误（第 4 项恢复）；R5-B02 断言与 §2.1 边界段文本对齐、限定只对边界段核验、N-11「只登记 1 处」收窄（第 4/5 项恢复，实测 3/3 命中）；R5-B03 §0.3 显式作废 r4 §3 R4-04 的相反落点子句并收窄五处「逐字不动」（第 3/5 项恢复）。§2 三处顺带（N-04/N-06/N-02）只收记录层与已知边界、不扩机制。r5 四项功能形态（C1—C6 那套移动/回退/残留顺序）、r4 五项阻断修法、R5-01 取法语义未动；D019 原文未改一字（§0.2 #4 MATCH）；`fill.json`/`rule-table.md`/`m02-tree.txt` 受保护判定零改动。故本表五项成立与 r6 实际状态一致：0 新文件 / 0 新执行器 / 0 旁路 / 0 兼容层 / 0 后置迁移、无 `identity→library` import、无 `fs.watch`、本版新增 `[选择]` **0 项**、不改选任何既有 `[选择]`、不留占位符/未定字段/并列两个期望值。
