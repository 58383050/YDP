# B03 / M2 整改方案 r15（修二审 SR14-B01 / SR14-B02 两项阻断）
> 判据 = 项目最高要求（五项原文照抄，见 §0）。本版修二审 SR14-B01 / SR14-B02 两项阻断，属内容层变更；合并稿按 §4 落笔后重走完整一审 + 二审。

## 0. 判据与绑定

### 0.1 五项原文（照抄）

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

### 0.2 绑定表

下表字节数与 SHA256 全值为绑定声明值；「实算结果」为本机 PowerShell 对实际文件重算后的比对结论（字节 / SHA256）。路径前缀：除 D019 在 `artifacts/requirements/`、`m02-tree.txt` 在 `artifacts/B03/candidates/` 外，其余均在 `artifacts/B03/`。

| 文件 | 路径 | 字节 | SHA256 全值 | 实算结果 |
|---|---|---|---|---|
| r14 | `artifacts/B03/remediation-plan-m02-r14.md` | 7265 | `7A71A4B240DC7D1DE5829D185D56DF7BA845634C0920B94010C92AEC25EDD7D7` | MATCH |
| 二审报告 | `artifacts/B03/remediation-plan-m02-second-review-r14.md` | 37742 | `CE6559943295E22F8C954C4A7185889B744CDBBD260C2BCD8D3E0F314171DC21` | MATCH |
| r6 | `artifacts/B03/remediation-plan-m02-r6.md` | 61191 | `0C26B2779ABAA4A7206F5408225269C91C314741B508D6E45737BB57D00755BE` | MATCH |
| r5 | `artifacts/B03/remediation-plan-m02-r5.md` | 53671 | `AFA33DC23D0A2DA26A52BB010E7E78A0D3AF7C91174D5371751A92DAF23DE2C6` | MATCH |
| r4 | `artifacts/B03/remediation-plan-m02-r4.md` | 65433 | `85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687` | MATCH |
| r7 | `artifacts/B03/remediation-plan-m02-r7.md` | 26870 | `D5F5F7EF41E6DD49ACB784F56C168FE152FB5978D48981BD082D5DDB804CD01D` | MATCH |
| D019 | `artifacts/requirements/R275-GRILL-D019.md` | 8171 | `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697` | MATCH |
| fill.json | `artifacts/B03/fill.json` | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | MATCH |
| rule-table.md | `artifacts/B03/rule-table.md` | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | MATCH |
| m02-tree.txt | `artifacts/B03/candidates/m02-tree.txt` | 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | MATCH |

以上 10 项均由本席本机 PowerShell 独立实算（`ReadAllBytes().Length` 取字节、`Get-FileHash -Algorithm SHA256` 取哈希），与声明值逐项相等（MATCH）；开始撰写前与落盘后各复算一次，未变。控制台中文可能乱码，故判据一律以文件读入 + 行号输出核对，不凭乱码下结论。

### 0.3 口径说明

本版是「功能修正」，不是文字游戏：修的是二审 `SECOND_REVIEW_FAIL` 判定的两项有效施工内容缺陷（SR14-B01 恒真守卫、SR14-B02 仅一侧存在的空子目录丢失），改的是施工文本与断言，属内容层变更，按 `AGENTS.md` §5 须回一审、一审 PASS 且候选一致才可二审。本版不新开议题、不改任何既有在档文件字节；r15 是本版唯一新增方案 delta 文件，不覆盖任何在档文件。判据回 `02_现行规则原件_已修正/` 与 D019 原件，凡原件没写的方标 `[选择]`；本版不新增 `[选择]`。

## 1. SR14-B01 修正（r6:107 恒真存在性守卫）

### 1.1 改前逐字（r6:101 / r6:104 / r6:107 三行上下文）

```js
fsOps.mkdirSync(newDir);
  for (const group of groupNames(fsOps, oldDir)) {
    if (group !== '' && !fsOps.existsSync(dstGroup)) fsOps.mkdirSync(dstGroup);     // r4 L369 原形态
```

三行依次为 r6:101 / r6:104 / r6:107，逐字取自 r6（r6:107 行尾 `// r4 L369 原形态` 及其前 5 个空格为 r6 在档字节）。省略的上下文 r6:102 `const moves = [];`、r6:103 `try {`、r6:105 `const srcGroup...`、r6:106 `const dstGroup = path.join(newDir, group);` 逐字不动、不在本节重列。

事实（二审 §3 SR14-B01 已证）：`newDir` 刚由 r6:101 新建；`groupNames` 来自一次直接枚举、组名唯一且每个非空组在该循环只处理一次；真正的 `moveAll`（r6:118）在整个规划循环之后。故检查 `dstGroup` 时它尚未创建，`existsSync(dstGroup)` 恒 false、其否定 `!fsOps.existsSync(dstGroup)` 恒 true —— 属对已保证不变量的重复校验与不可达分支（第 4 项）。

### 1.2 改后逐字（含新的守卫行）

```js
fsOps.mkdirSync(newDir);
  for (const group of groupNames(fsOps, oldDir)) {
    if (group !== '') fsOps.mkdirSync(dstGroup);
```

守卫行取二审 §3「最小闭合要求」给定的定稿形式 `if (group !== '') fsOps.mkdirSync(dstGroup);`：保留 `group !== ''` 这个真实的顶层分流（`''` 组即 `newDir` 本身，已存在、不重复建）；删除恒真的 `!fsOps.existsSync(dstGroup)` 合取项与行尾历史注释。try 主体、catch 回退、`repo.transaction`、回归断言与失败路径形态逐字不动（r7 §2「代码形态不动」除本行外继续有效）。

### 1.3 为何不产生新分支（一句）

`group !== ''` 是既有真实顶层分流，删去的仅是恒真的 `!fsOps.existsSync(dstGroup)` 合取项，分支由「二条件合取」降为「单条件」、数量不增反减，故不产生新分支、不新增判定、不新增公开面。

### 1.4 连带收窄（r7:204 / r14 的「零改动」改为「除本行外」）

- r7:204「**N-17 明确不改**：r6 L107 … 本轮不碰；**不得因它改动 `doRename` 形态**」收窄为「除 r6:107 本行外的 `doRename` 形态逐字不动」。
- r14:79「代码形态、5 处 `[选择]`、断言语义、seq 覆盖零改动」中「代码形态零改动」收窄为「除 r6:107 本行外，代码形态零改动」。

两处收窄后与 §1.2 定稿形式同向，不再并存两句互相相反的约束；收窄本身按「替换所在行文本」计入 §4 落笔表（r7:204 / r14:79 两行，性质＝替换）。不新造产品校验器、不另写第二套镜像测试、不加竞态回退。

## 2. SR14-B02 修正（r4:346 / r4:347 丢空子目录）

### 2.1 改前逐字（r4:346 / r4:347 与相关步序）

```js
// moveAll 前：为将落文件的组目录建目录（存在则跳过；无文件的组不建空目录——D019-3「仅一侧存在的子目录原样保留」由文件所在组自然达成）
for (const m of allMoves) { const d = path.dirname(m.to); if (!fsOps.existsSync(d)) fsOps.mkdirSync(d, { recursive: true }); }
moveAll(fsOps, allMoves);
// 源清理（替换 r2 :195—199，原「空才删」守卫保留，先空子目录再空源目录）
for (const folder of sourceFolders) {
  if (folder === targetName) continue;
  const srcDir = path.join(root(), folder);
  for (const e of fsOps.readdirSync(srcDir, { withFileTypes: true })) {
    if (e.isDirectory() && fsOps.readdirSync(path.join(srcDir, e.name)).length === 0) fsOps.rmdirSync(path.join(srcDir, e.name));
  }
  if (fsOps.readdirSync(srcDir).length === 0) fsOps.rmdirSync(srcDir);
}
```

逐字取自 r4 L346—L357。缺陷（二审 §3 SR14-B02 已证）：正常成功路径下，`A/empty/`（空的一层子目录）、`B` 无同名组、目标 `New` 刚建立时，空组无 `filePlan` 项、`allMoves` 无任何 `New/empty` 文件目标，只按 `moves` 建组（r4:347）就不会创建 `New/empty`；随后源清理（r4:354）删掉 `A/empty`。这与 D019:42「仅一侧存在的子目录原样保留到目标画师目录」相反，且 r4:346 的「无文件的组不建空目录」是自加例外、原文无此限制。

### 2.2 改后逐字（完整可落笔的代码块，含组形态落实、步序、源清理前置）

```js
// mergeArtistFolders 移动规划与合并段（替换 r2 :178—192；:166—177 前置与 :193 之后回退口径不变）
const groupTaken = new Map();                              // 每组一个分配空间：顶层与各子目录命名互不相干
function takenFor(group) {
  let s = groupTaken.get(group);
  if (!s) {
    s = new Set();
    const d = path.join(targetDir, group);                 // group==='' 时 join 跳过空段＝targetDir
    if (fsOps.existsSync(d)) {
      for (const e of fsOps.readdirSync(d, { withFileTypes: true })) if (e.isFile()) s.add(e.name);
    }
    groupTaken.set(group, s);
  }
  return s;
}
const allGroups = new Set();                              // 【SR14-B02】登记已枚举到的一层组形态
for (const folder of sourceFolders) {
  const srcDir = path.join(root(), folder);
  const isSelf = folder === targetName;
  for (const group of groupNames(fsOps, srcDir)) {
    allGroups.add(group);                               // 含空组、含仅一侧存在的组（D019:42）
    const srcGroup = group === '' ? srcDir : path.join(srcDir, group);
    const plan = filePlan(fsOps, srcGroup, { standardName, oldNames, taken: takenFor(group), isSelf });
    for (const p of plan) {
      if (isSelf && p.from === p.to) continue;             // r3:143 行逐字保留
      allMoves.push({ from: path.join(srcGroup, p.from), to: path.join(targetDir, group, p.to) });
      relUpdates.push({ oldRel: rel(folder, group, p.from), newRel: rel(targetName, group, p.to) });
    }
  }
}
// 【SR14-B02 步序一】先落实组形态：把所有已枚举到的一层组建到目标目录（含空组、含仅一侧存在的组）；
// 仅建目录，不为空目录建图库记录、不进 rel_path 枚举（D019:36）；目标组已落实是后续删源空组的前置。
for (const group of allGroups) {
  if (group === '') continue;                           // 顶层＝targetDir，已存在（真实顶层分流）
  fsOps.mkdirSync(path.join(targetDir, group), { recursive: true });
}
moveAll(fsOps, allMoves);                             // 【步序二】组形态已先落实，删除 r4:347 的逐条建目录
// 【步序三】源清理（替换 r2 :195—199，原「空才删」守卫保留）：只在目标组已落实之后删除源空组
for (const folder of sourceFolders) {
  if (folder === targetName) continue;
  const srcDir = path.join(root(), folder);
  for (const e of fsOps.readdirSync(srcDir, { withFileTypes: true })) {
    if (e.isDirectory() && fsOps.readdirSync(path.join(srcDir, e.name)).length === 0) fsOps.rmdirSync(path.join(srcDir, e.name));
  }
  if (fsOps.readdirSync(srcDir).length === 0) fsOps.rmdirSync(srcDir);
}
```

`groupTaken` / `takenFor` / `groupNames` / `filePlan` / `rel` / `moveAll` 调用 / `repo.transaction` 与回退 / 源清理循环（原 r4 L350—357）逐字不动。改动仅三处：① 规划循环内 `const allGroups = new Set();` 与 `allGroups.add(group);`（登记已枚举到的组，含空组、含仅一侧存在的组）；② 步序一落实块取代 r4:346 的例外与 r4:347 的逐条建目录；③ 步序三注释写入「目标组已落实」这一源清理前置。`takenFor` 的 `existsSync(d)` 在规划期仍面对目标目录原始状态（组目录在步序一才建，步序一在规划之后），故不是恒真、不是新不可达分支。

步序固定为：**先落实组形态（步序一）→ 再 moveAll（步序二）→ 后源清理（步序三）**；只有目标组已落实，才在步序三删源空组，前置写入步序叙述。A/empty 为例：规划登记 `empty` → 步序一 `mkdirSync(New/empty)` → 步序二 `moveAll([])` 无操作但 `New/empty` 已存在 → 步序三删 `A/empty`（目标已落实）→ 合并结束 `New/empty` 存在。

### 2.3 与 D019:42 / D019:36 的对应

- **D019:42**「仅一侧存在的子目录原样保留到目标画师目录。顶层文件仍并入目标画师目录顶层」：`allGroups` 收集所有源文件夹枚举到的一层组（含仅一侧存在的 `empty`），步序一为其在 `targetDir` 建同名目录，故 `New/empty` 存在；同名组（`A/2` 与 `B/2` → `New/2`）仍由同一 `filePlan` / `takenFor` 一一对应合并，不猜测、不合并不同名子目录；顶层（`group === ''`）文件仍并入 `targetDir` 顶层。删除 r4:346「无文件的组不建空目录」例外 —— D019:42 无「仅保留非空子目录」限制，该例外自加限制、与原文相反。
- **D019:36**「子目录本身不产生图库记录，也不是展示单位；只有其内文件入库」：步序一仅 `mkdirSync` 目录，不写 `repo`、不建 folder 记录、不进 `relUpdates` / `rel_path` 枚举；空组无 `filePlan` 项、无 `allMoves`，故不产生任何图库记录、不是展示单位。
- **D019:58**「一层子目录入库 / 合并 / 改名归 M2 收口前」：修法落在 r4 §2.2 既有 `renamer.js` 分组合并职责内，不改批次归属、不改 D019 原文一字。

### 2.4 连带删除 r4:347 per-move `mkdirSync` 的理由

步序一已把 `allGroups` 全部组目录统一建到 `targetDir`，故步序二 `moveAll` 时每条 `m.to` 的 `dirname` 必已存在；r4:347 的 `if (!fsOps.existsSync(d))` 因而恒假、其 `mkdirSync(d, { recursive: true })` 永不执行，属「对上层已保证的不变量重复校验」与「不可达分支」（第 4 项）。本版把建目录集中到步序一的一处权威，彻底删除 r4:347 整行，**不以「保留原样 / 逐字不动」把旧分支留下**；r5:51「保留（逐字不动）」相应收窄为「除本版 SR14-B02 修订外逐字不动」（见 §4 表 r5:51 行）。不新建文件 / 迁移器 / 恢复器 / 调用方补偿。

## 3. 测试断言（在既有 `tests/unit/library/renamer.test.js` 内增/改一条）

落笔时在既有 `tests/unit/library/renamer.test.js` 内增/改一条（不新建测试文件），可观察结果写死：源 `A/empty`（空）+ `B`（无同名组）→ 合并后 `New/empty` 存在。

```js
// SR14-B02 回归（在既有 tests/unit/library/renamer.test.js 内增/改一条；不新建测试文件）
// 固定输入：源 A 含空一层子目录 A/empty/，源 B 无 empty 同名组，目标 New 刚建立
// 可观察结果写死：合并后 New/empty 存在
assert.strictEqual(fsOps.existsSync(path.join(root(), 'New', 'empty')), true,
  '仅一侧存在的空子目录原样保留：合并后 New/empty 存在');
```

并明确两点：① 空目录不产生图库记录（无 `repo.upsertFolder`、无文件记录新增）；② 空目录不进 `rel_path` 枚举（`relUpdates` 中无含 `empty` 段的 `oldRel` / `newRel`）。二者按 D019:36 直接落地，不另写第二套判定、不改 D019 原文。r15 本版不改 `tests/` 任何在盘字节，本节为合并稿落笔时的施工要求。

## 4. 合并稿落笔集合（唯一权威，扩写 r14 §1）

本表是「合并稿相对其底本改哪几行」的唯一权威声明：合并稿 = r6 全文（含 r5:51 继承的 r4 §2.2 合并形态）与相关在档声明行。本表在 r14 §1 原表基础上加入本版新增落笔行，原表逐行保留；r14 §1 的旧合计句作废，以本表合计句为准。性质只有「替换」与「新增」两类，收窄限定按其所在行以改后文本替换、计入「替换」。

| 行 | 来源 | 归属 | 性质 |
|---|---|---|---|
| L57 | r7:84（改后行） | N-13 | 替换 |
| L169 | r7 §1.2 N-14 的改后行 | N-14 | 替换 |
| L334 | r7 §1.2 N-14 的改后行 | N-14 | 替换 |
| L362 | r7 §1.4 N-16 的改后行（整串引用拆为两段，断言行不自指命中） | N-16 | 替换 |
| L383 | r8 §1.1 改后行 | N-13 | 替换 |
| L384 | r7:92（改后行） | N-13 | 替换 |
| L424 | r8 §1.2 改后行 | N-13 | 替换 |
| L382 | r6:382 原文 + 行内加注 `（该句系上一轮建议原文，其「6」为错误值；本稿按 r2 §6 / r4 §5 复算采用 8）` | 本系列 | 替换 |
| r6:107 | 本版 §1.2 改后守卫行 `if (group !== '') fsOps.mkdirSync(dstGroup);` | SR14-B01 | 替换 |
| r4:346 | 本版 §2.2 改后落实块（删「无文件的组不建空目录」例外） | SR14-B02 | 替换 |
| r4:347 | 本版 §2.2 改后落实块（删 per-move `mkdirSync`，步序一统一落实） | SR14-B02 | 替换 |
| r5:51 | 本版限定：「保留（逐字不动）」→「除本版 SR14-B02 修订外逐字不动」 | SR14-B02 连带 | 替换 |
| r7:204 | 本版限定：N-17「明确不改 / 不得因它改动 `doRename` 形态」→「除 r6:107 本行外」 | SR14-B01 连带 | 替换 |
| r14:79 | 本版限定：「代码形态零改动」→「除 r6:107 本行外」 | SR14-B01 连带 | 替换 |
| §0.3 覆盖表新增行 | r7:45（N-15，插在表头分隔行之后） | N-15 | 新增 |

合计：替换 14 行 + 新增 1 行 = 15 处。这一句是全文唯一允许出现的合计句，不得在别处重算或分拆成第二套计数。

本表之外，合并稿与 r6 全文、r5:51 继承的 r4 §2.2 合并形态及在档声明行逐字相同。r14 §1 的「本表之外与 r6 逐字相同」继续有效；r6:107、r4:346、r4:347、r5:51、r7:204、r14:79 六行的有效范围由本表收口，不再由 r5:51 / r7:204 / r14:79 的旧「逐字不动 / 零改动」约束并行生效。

## 5. 不改清单

- 其余全部不动：r6 全文其余行、r4 §2.2 其余行（`groupNames` / `groupTaken` / `takenFor` / `rel` / `filePlan` / 源清理循环 / `moveAll` 调用 / `repo.transaction` 与回退）、r5 / r7 / r14 其余行逐字有效。
- N-13—N-16 归属与改后行、N-15 §0.3 覆盖表新增行、L382 行内加注文本：均不变（§4 表原表逐行保留）。
- 5 处 `[选择]`、断言语义（除 §3 新增一条外）、seq 覆盖零改动。
- 产品源码 0 新增文件 / 0 新执行器 / 0 旁路 / 0 兼容层 / 0 后置迁移；不为不存在的对象加判定；不改 D019 原文一字；不为空目录建图库记录。
- `fill.json` / `rule-table.md` / `candidates/m02-tree.txt` / `R275-GRILL-D019.md` 零改动；判定字段任何改动按 `AGENTS.md` §5 属内容层须回一审，本版无此类改动。
- 不改 r4 / r5 / r6 / r7 / r14 任何字节；不改 `src/` `tests/` `fill.json` `rule-table.md` `m02-tree.txt` D019；r15 为本版唯一新增方案 delta 文件，不覆盖任何在档文件。
- 非阻断项只登记不整改：二审 §4 的 N-25—N-28、既有登记（r9 的 N-01—N-07、r10 的 N-08 / N-09）。

## 6. 五项表态与声明

逐条表态：

1. 第 1 项成立：SR14-B02 把「仅一侧存在的空子目录」按 D019:42 落实到目标目录，正常成功路径不再丢 `New/empty`；SR14-B01 删恒真守卫不改功能；§3 断言给出可观察证据；D019:36「空目录不建记录 / 不进 rel_path」同步落地。seq 覆盖（29 条 / 196 行）与受保护判定未漂移，不丢 seq 覆盖。
2. 第 2 项成立：两处修法都落在 `renamer.js` 既有 `doRename` / `mergeArtistFolders` 职责内，无新模块、无新公开面；依赖方向（组合根 → library）、职责分层与「领域可脱离 UI 测试」的既有形态不变。
3. 第 3 项成立：建组、枚举、命名分配、移动、回退仍各一处权威（`groupNames` / `takenFor` / `filePlan` / `moveAll`），不覆写、不加兼容层、不用后置迁移修缮基线；收窄限定以单行替换取代相反旧约束，不并存两套权威实现。
4. 第 4 项成立：**删了两个重复校验、没有新增判定** —— 删 r6:107 的 `!fsOps.existsSync(dstGroup)`（恒真守卫）与 r4:347 的 `if (!fsOps.existsSync(d))`（组已落实后恒假的不可达分支）；保留 `group !== ''` / `group === '' continue` 真实顶层分流，落实块用幂等 `mkdirSync(..., { recursive: true })` 建目录；不放无调用方的公开面、不对上层已保证的不变量重复校验、不写不可达分支、不为「以后可能」写回退。
5. 第 5 项成立：§4 单一落笔表 + 唯一合计句；组形态落实只在步序一一处、删除两处旧例外 / 旧分支，同一事实（组集合、建组、源清理前置）不重复表示；一个小改动只触及 `renamer.js` 一处职责与 §4 单表。

为何不违反第 2—5 项：本版只改 `doRename` 的守卫行与 `mergeArtistFolders` 的建组步序，不触碰模块边界与调用关系（第 2 项）；同一业务规则仍只有一个权威实现，收窄只是替换旧约束的所在行、不新增并行权威、不后置修缮（第 3 项）；删掉两个恒真 / 恒假的存在性判定、不引入无调用方的校验与不可达分支（第 4 项）；把「改哪几行」收敛为 §4 一张表加一句合计、落实步序一处表示，避免同一事实多处重复（第 5 项）。

本方案不自评 PASS；合并稿按 §4 落笔后重走完整一审 + 二审。
