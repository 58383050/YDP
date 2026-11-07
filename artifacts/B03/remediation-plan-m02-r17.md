# B03 / M2 整改方案 r16（修一审 B-01—B-05 五项阻断）

> 判据 = 项目最高要求（五项原文照抄，见 §0）。本版只修一审 r15 §3 的 B-01—B-05，属内容层变更；按 §4 表落笔后重走完整一审 + 二审。

## 0. 判据、绑定与本版对象

### 0.1 五项原文（照抄）

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

### 0.2 绑定表（字节 + SHA256 全值，实算比对）

路径前缀：D019 在 `artifacts/requirements/`、`m02-tree.txt` 在 `artifacts/B03/candidates/`、`src/server/library/renamer.js` 与 `tests/integration/library/renamer.test.js` 用全路径，其余均在 `artifacts/B03/`。

| 文件 | 字节 | SHA256 全值 | 实算 |
|---|---|---|---|
| r15 `remediation-plan-m02-r15.md` | 21154 | `94238467AE692194812FF3ED4C7ACE5BF4F8658B9F8653AB68F7DC800550C668` | MATCH |
| 一审 r15 `remediation-plan-m02-first-review-r15.md` | 34749 | `D9507DB0FCAF2DD181C3F7F4D32937A8014154D002C10398EE273DB859DF62E4` | MATCH |
| 二审 r14 `remediation-plan-m02-second-review-r14.md` | 37742 | `CE6559943295E22F8C954C4A7185889B744CDBBD260C2BCD8D3E0F314171DC21` | MATCH |
| r14 `remediation-plan-m02-r14.md` | 7265 | `7A71A4B240DC7D1DE5829D185D56DF7BA845634C0920B94010C92AEC25EDD7D7` | MATCH |
| r8 `remediation-plan-m02-r8.md` | 18367 | `31F6BACE1981AFF576960938C22A33EC29171302964EC328117A90CE8B1AADB6` | MATCH |
| r7 `remediation-plan-m02-r7.md` | 26870 | `D5F5F7EF41E6DD49ACB784F56C168FE152FB5978D48981BD082D5DDB804CD01D` | MATCH |
| r6 `remediation-plan-m02-r6.md` | 61191 | `0C26B2779ABAA4A7206F5408225269C91C314741B508D6E45737BB57D00755BE` | MATCH |
| r5 `remediation-plan-m02-r5.md` | 53671 | `AFA33DC23D0A2DA26A52BB010E7E78A0D3AF7C91174D5371751A92DAF23DE2C6` | MATCH |
| r4 `remediation-plan-m02-r4.md` | 65433 | `85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687` | MATCH |
| `src/server/library/renamer.js` | 9334 | `609BADD3E3E7CD499D89D5E20725DF12FCF143A5C0478216C8C3DD49FBEC3268` | MATCH |
| `tests/integration/library/renamer.test.js` | 11470 | `295DBF256BEC5D861F8DEB06002C4EEDDE131080AABF9B776D5544B1024B1531` | MATCH |
| D019 `R275-GRILL-D019.md` | 8171 | `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697` | MATCH |
| `artifacts/B03/fill.json` | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | MATCH |
| `artifacts/B03/rule-table.md` | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | MATCH |
| `artifacts/B03/candidates/m02-tree.txt` | 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | MATCH |

以上 15 项由本机 PowerShell `ReadAllBytes().Length` / `Get-FileHash -Algorithm SHA256` 独立实算，与声明值逐项相等（MATCH）；撰写前与落盘后各复算一次，未变。任一不符即停并报 BLOCKED，本次全部 MATCH，未触发。控制台中文可能乱码，判据一律以文件读入 + 行号核对。

### 0.3 本版对象声明

- 对象是 `artifacts/B03/remediation-plan-m02-r15.md`（21154 B / `94238467…C668`）与 `artifacts/B03/remediation-plan-m02-first-review-r15.md`（34749 B / `D9507DB0…62E4`）§3 的 B-01—B-05。
- 本版只改施工文本：§4 落笔表、§2.2 代码形态、§3 测试落点与断言符号、两处相反约束的整行改后文本。不重开已闭合项；守卫行 `if (group !== '') fsOps.mkdirSync(dstGroup);` 与组形态逻辑原样搬运；不改 D019 原文；不新增回滚代码。
- 判据回 `02_现行规则原件_已修正/` 与 D019 原件；原件没写的方标 `[选择]`，本版不新增 `[选择]`。
- 本版唯一写入为 `artifacts/B03/remediation-plan-m02-r16.md`（UTF-8 无 BOM、LF），不覆盖、不修改任何既有文件；`src/`、`tests/`、`ledger/`、`tools/`、`fill.json`、`rule-table.md`、`m02-tree.txt`、D019 零改动。
- 本版不自评 PASS。

## 1. 一审 B-01—B-05（事实 / 改前逐字 / 改后逐字）

### 1.1 B-01 §4 落笔表漏列新增行与注释行，且另立第二套计数

**事实。** r15 §2.2 相对 r4 改了 r4:329（删行尾注释）、r4:348（`moveAll` 行尾加注释）、r4:349（注释改写），并新增 `const allGroups = new Set();` / `allGroups.add(group);` 两行；r15 §4 表都未列，r15:145 另立第二套计数。本版按一审 B-01：r4:329、r4:348 恢复为 r4 原文（因恢复而不进表），r4:349 仍替换且注释坐标改为 `renamer.js:195—199`，按 §4 表补列两行新增与 r4:349 替换，并删掉 r15:145 的旧计数整句（逐字见下方改前引文）。

**改前逐字（改前引文，r4 在档原文与 r15:145 整句）。**

```
r4:329:    groupTaken.set(group, s);                              // 顶层组即 r2 :178—180 预置的推广（含孤立 .rot，影子在 filePlan 入口折算）
r4:348:moveAll(fsOps, allMoves);
r4:349:// 源清理（替换 r2 :195—199，原「空才删」守卫保留，先空子目录再空源目录）
```

```
改动仅三处：① 规划循环内 `const allGroups = new Set();` 与 `allGroups.add(group);`（登记已枚举到的组，含空组、含仅一侧存在的组）；② 步序一落实块取代 r4:346 的例外与 r4:347 的逐条建目录；③ 步序三注释写入「目标组已落实」这一源清理前置。
```

**改后逐字。**

删掉上句后，r15:145 整段改后文本：

```
`groupTaken` / `takenFor` / `groupNames` / `filePlan` / `rel` / `moveAll` 调用 / `repo.transaction` 与回退 / 源清理循环（原 r4 L350—357）逐字不动。按 §4 表。`takenFor` 的 `existsSync(d)` 在规划期仍面对目标目录原始状态（组目录在步序一才建，步序一在规划之后），故不是恒真、不是新不可达分支。
```

按 §4 表补列的两行新增（逐字取 §2.1 片段形态）：

```
      const allGroups = new Set();                              // 【SR14-B02】登记已枚举到的一层组形态
          allGroups.add(group);                               // 含空组、含仅一侧存在的组（D019:42）
```

r4:349 改后整行（注释坐标改为 `renamer.js:195—199`，其余逐字）：

```
      // 源清理（替换 renamer.js:195—199，原「空才删」守卫保留，先空子目录再空源目录）
```

r4:329 / r4:348 恢复后的两行（逐字取 §2.1 片段形态；r4:329 行尾注释恢复保留「带行尾注释」形态，该行 r4 原文逐字见上方改前引文；r4:348 不带行尾注释）：

```
        groupTaken.set(group, s);                              // 顶层组即 r2 :178—180 预置的推广（含孤立 .rot，影子在 filePlan 入口折算）
      moveAll(fsOps, allMoves);
```

r4:329、r4:348 因恢复而不进 §4 表，说明写在 §4 表旁。

### 1.2 B-02 §2.2 代码块不是可直接替换 178—192 的连续段

**事实。** r15:98 标题所用坐标前缀有误（逐字见下方改前引文），块 r15:99—142 不含 `allMoves` / `relUpdates` / `try`，却在块内使用三者并调用 `moveAll`；按字面替换会丢声明与 `try`/`catch`。本版按一审 B-02 给出「替换 `renamer.js:178—199`」的一个连续完整片段，含 181—183 与 `repo.transaction` 之前的全部行。

**改前逐字（改前引文，r15:98 标题行）。**

```
// mergeArtistFolders 移动规划与合并段（替换 r2 :178—192；:166—177 前置与 :193 之后回退口径不变）
```

**改后逐字。** 标题整行：

```
// mergeArtistFolders 移动规划与合并段（替换 renamer.js:178—199；:178 之前前置与 :200 之后提交/回退口径不变）
```

片段内 B-02 点名的四行逐字：

```
    const allMoves = [];
    const relUpdates = [];
    try {
      moveAll(fsOps, allMoves);
```

连续完整片段（含上四行在内的全部行）逐字见 §2.1，片段在 199 行 `}` 止，`repo.transaction(() => {` 起的段落不进片段，坐标按 B-02 用 `renamer.js:` 前缀，缩进按现盘（函数体 4 空格）。

#### r4:319 改前/改后逐字

**改前（r4:319 原文，逐字）。**

```
// mergeArtistFolders 移动规划段（替换 r2 :178—192；:166—177 前置与 :193 之后 moveAll/回退口径不变）
```

**改后（= r16:201 / §2.1 首行，逐字）。**

```
// mergeArtistFolders 移动规划与合并段（替换 renamer.js:178—199；:178 之前前置与 :200 之后提交/回退口径不变）
```

### 1.3 B-03 测试文件不存在、断言符号不可用

**事实。** r15:161 指定的既有测试文件不存在；r15:167 断言用 `fsOps` / `root()`，在既有集成测试作用域内不可用。本版按一审 B-03 改落点与符号。

**改前逐字（改前引文，r15:161 / r15:167—168）。**

```
落笔时在既有 tests/unit/library/renamer.test.js 内增/改一条（不新建测试文件），可观察结果写死：源 A/empty（空）+ B（无同名组）→ 合并后 New/empty 存在。
```

```
assert.strictEqual(fsOps.existsSync(path.join(root(), 'New', 'empty')), true,
  '仅一侧存在的空子目录原样保留：合并后 New/empty 存在');
```

**改后逐字。** 落点整行、造空目录整行、断言整段（完整测试代码逐字见 §3）：

```
tests/integration/library/renamer.test.js
```

```
fs.mkdirSync(path.join(libraryRoot, '旧名', 'empty'), { recursive: true });
```

```
assert.strictEqual(fs.existsSync(path.join(libraryRoot, '标准名', 'empty')), true,
  '仅一侧存在的空子目录原样保留：合并后 标准名/empty 存在');
assert.strictEqual(services.repo.listFolders().length, foldersBefore,
  '空子目录不产生图库记录：folder 行数不变');
```

断言除框架 `assert`、字面量与由 `services.repo.listFolders().length` 派生的 `foldersBefore` 外，只引用 `libraryRoot` / `services` / `fs` / `path` / `makeFolder`；不使用改前引文中的不可用符号。不新建测试文件、不改测试框架、不改产品代码。

### 1.4 B-04 r7:49 仍保留 L107「保留（逐字）」，与守卫行替换相反

**事实。** r7:49 明列 `L107` 为「保留（逐字）」，与 r6:107 守卫行替换直接相反；r15 §1.4 只收窄 r7:204 与 r14:79，未收窄 r7:49。本版按一审 B-04 补第三处收窄；r7:204 / r14:79 的收窄文本不改。

**改前逐字（r7:49 在档原文）。**

```
| L55、L107、r6 全文其余行 | — | **保留（逐字）** | 代码形态、`[选择]`、断言语义、下一节文件枚举语义、N-17 相关 `doRename` 形态全部不动 |
```

**改后逐字（可直接替换的整行改后文本，把 L107 从「保留（逐字）」排除，改为「除 r6:107 本行外」）。**

```
| L55、r6 全文其余行 | — | **除 r6:107 本行外，保留（逐字）** | 除 r6:107 本行外，代码形态、`[选择]`、断言语义、下一节文件枚举语义、N-17 相关 `doRename` 形态全部不动 |
```

三处收窄（r7:204 / r14:79 / r7:49）后与守卫行定稿形式同向，不再并存相反约束；三处按 §4 表登记，前两处文本逐字不动。

### 1.5 B-05 r4:407 仍写「仅当有文件落组」，与新规则相反

**事实。** r4:407 写「目标 `New/2` 不存在时由 `mkdir` 形态建立（**仅当有文件落组**）」，与本版「所有已枚举到的一层组都建」相反；§4 表原只列 r4:346 / r4:347，未列 r4:407。

**改前逐字（r4:407 在档原文整行）。**

```
- `A/2` + `B/2` → `New/2`：两组文件进**同一** `takenFor('2')` 分配空间——A 组先预留/分配，B 组同名 no-op 撞 A 已占名 → dedupe；组间（`2` 与 `old`、顶层）互不干涉，因影子不变量与 `dedupeName` 都只作用于传入的那一个 Set。目标 `New/2` 不存在时由 `mkdir` 形态建立（仅当有文件落组），仅一侧存在的子目录原样保留。
```

**改后逐字（可直接替换的整行改后文本，删掉「仅当有文件落组」）。**

```
- `A/2` + `B/2` → `New/2`：两组文件进**同一** `takenFor('2')` 分配空间——A 组先预留/分配，B 组同名 no-op 撞 A 已占名 → dedupe；组间（`2` 与 `old`、顶层）互不干涉，因影子不变量与 `dedupeName` 都只作用于传入的那一个 Set。目标 `New/2` 不存在时由 `mkdir` 形态建立，仅一侧存在的子目录原样保留。
```

不改 §2.1 片段代码、不改 r4:346 / r4:347 的替换文本；本行按 §4 表登记。

## 2. `renamer.js:178—199` 完整片段与逐段对应

### 2.1 替换 `renamer.js:178—199`

本片段为产物级缩进（`mergeArtistFolders` 函数体 4 空格、`try` 体内 6 空格），可直接落笔；前导空格不属于 §4 表登记范围

```js
    // mergeArtistFolders 移动规划与合并段（替换 renamer.js:178—199；:178 之前前置与 :200 之后提交/回退口径不变）
    const groupTaken = new Map();                              // 每组一个分配空间：顶层与各子目录命名互不相干
    function takenFor(group) {
      let s = groupTaken.get(group);
      if (!s) {
        s = new Set();
        const d = path.join(targetDir, group);                 // group==='' 时 join 跳过空段＝targetDir
        if (fsOps.existsSync(d)) {
          for (const e of fsOps.readdirSync(d, { withFileTypes: true })) if (e.isFile()) s.add(e.name);
        }
        groupTaken.set(group, s);                              // 顶层组即 r2 :178—180 预置的推广（含孤立 .rot，影子在 filePlan 入口折算）
      }
      return s;
    }
    const allMoves = [];
    const relUpdates = [];
    try {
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
      moveAll(fsOps, allMoves);
      // 源清理（替换 renamer.js:195—199，原「空才删」守卫保留，先空子目录再空源目录）
      for (const folder of sourceFolders) {
        if (folder === targetName) continue;
        const srcDir = path.join(root(), folder);
        for (const e of fsOps.readdirSync(srcDir, { withFileTypes: true })) {
          if (e.isDirectory() && fsOps.readdirSync(path.join(srcDir, e.name)).length === 0) fsOps.rmdirSync(path.join(srcDir, e.name));
        }
        if (fsOps.readdirSync(srcDir).length === 0) fsOps.rmdirSync(srcDir);
      }
```

### 2.2 逐段对应（相对现盘 `src/server/library/renamer.js` 178—199，绑定 9334 B / `609BADD3…3268`）

- 178—180 `const taken = new Set(...)` 三行 → 由 `groupTaken` / `takenFor` 段取代（片段首段逐字给全）。`groupTaken` / `takenFor` / `groupNames` / `filePlan` / `rel` / `moveAll` 与组形态逻辑原样搬运，不重开已闭合项。
- 181 `const allMoves = [];`、182 `const relUpdates = [];`、183 `try {` → 逐字保留（片段沿用 r4 §2.2 的产物级缩进，落笔时整体对齐，内容不变）。
- 184—192 规划循环 → 由含 `allGroups` 登记的新规划循环取代（片段内逐字给全：`const allGroups = new Set();` 与 `allGroups.add(group);` 为新增行）。
- 193 `moveAll(fsOps, allMoves);` → 逐字保留（不带行尾注释，恢复 r4:348 原文），位置在建组循环之后。
- 194 注释与 195—199 源清理 → 由「步序一建组循环 + `moveAll` + 带内层空子目录删除的源清理」取代；源清理前注释为 r4:349 改后整行（坐标 `renamer.js:195—199`）。
- 200 起 `repo.transaction(() => {` 段（至 213 `} catch` 回退）→ 不进片段，逐字保留；片段止于源清理 for 循环的 `      }`（对应 199 行）。
- 步序固定：先落实组形态（步序一）→ 再 `moveAll`（步序二）→ 后源清理（步序三）；只有目标组已落实，才在步序三删源空组，此前置写入步序叙述。片段内坐标一律用 `renamer.js:` 前缀。
- SR16-B02 单一映射：r4:346（1 行）→ §2.1 片段中两行注释（r17 L247—248，逐字 `// 【SR14-B02 步序一】先落实组形态：…` 与 `// 仅建目录，不为空目录建图库记录、不进 rel_path 枚举（D019:36）；…`）；r4:347（1 行）→ §2.1 片段中四行落实循环（r17 L249—252，逐字 `for (const group of allGroups) {` 到它的 `}`）；两行各自只对应上述自己的输出，不重复插入整块。

### 2.3 与 D019:36 / D019:42 对应

- **D019:42**「仅一侧存在的子目录原样保留到目标画师目录。顶层文件仍并入目标画师目录顶层」：`allGroups` 收集所有源文件夹枚举到的一层组（含仅一侧存在的 `empty`），步序一为其在 `targetDir` 建同名目录，故目标 `empty` 存在；同名组仍由同一 `filePlan` / `takenFor` 一一对应合并，不猜测、不合并不同名子目录；顶层（`group === ''`）文件仍并入 `targetDir` 顶层。r4:407 的「仅当有文件落组」自加限制、与原文相反，按 B-05 删除。
- **D019:36**「子目录本身不产生图库记录，也不是展示单位；只有其内文件入库」：步序一仅 `mkdirSync` 目录，不写 `repo`、不建 folder 记录、不进 `relUpdates` / `rel_path` 枚举；空组无 `filePlan` 项、无 `allMoves`，故不产生任何图库记录、不是展示单位。§3 以 `services.repo.listFolders().length` 不变断言此点。
- 不改 D019 原文一字；不新增回滚代码。

## 3. 测试（落点 `tests/integration/library/renamer.test.js`）

落点为既有 `tests/integration/library/renamer.test.js`（绑定 11470 B / `295DBF25…1531`），不新建测试文件、不改测试框架（`node:test` + `node:assert/strict` + `libraryFixture`）、不改产品代码。断言符号只用 `libraryRoot` / `services` / `fs` / `path` / `makeFolder`；`foldersBefore` 为合并前 `services.repo.listFolders().length` 的取值，不使用改前引文中的不可用符号。

步骤：造 `旧名/empty` 空目录（`fs.mkdirSync(..., { recursive: true })`）→ `scan()` → 合并 `旧名` + `旧名_副本` 到 `标准名` → 断言 `fs.existsSync(path.join(libraryRoot,'标准名','empty')) === true`，并断言 `services.repo.listFolders().length` 不变。

```js
test('D019-3 仅一侧存在的空子目录原样保留到目标画师目录', (t) => {
  const { libraryRoot, services } = libraryFixture(t);
  makeFolder(libraryRoot, '旧名', { '144510338 p0 旧名.jpg': A });
  fs.mkdirSync(path.join(libraryRoot, '旧名', 'empty'), { recursive: true });
  services.scanner.scan();
  const artistId = services.repo.listFolders()[0].artist_id;
  makeFolder(libraryRoot, '旧名_副本', { '160000000 p1 旧名_副本.png': C });
  const foldersBefore = services.repo.listFolders().length;
  const r = services.renamer.mergeArtistFolders({
    artistId,
    sourceFolders: ['旧名', '旧名_副本'],
    standardName: '标准名',
    oldNames: ['旧名', '旧名_副本'],
  });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(fs.existsSync(path.join(libraryRoot, '标准名', 'empty')), true,
    '仅一侧存在的空子目录原样保留：合并后 标准名/empty 存在');
  assert.strictEqual(services.repo.listFolders().length, foldersBefore,
    '空子目录不产生图库记录：folder 行数不变');
});
```

通过前置是 §2.2 片段已落笔。

## 4. 合并稿落笔集合（唯一权威）

本表是「合并稿相对其底本改哪几行」的唯一权威声明：合并稿 = r6 全文（含 r5:51 继承的 r4 §2.2 合并形态）与相关在档声明行。本表沿用 r15 §4 表的行与列，原 15 行逐行保留（其来源列节号仍指 r15 节）；本版按 §1 各节补列、逐字已给全。性质只有「替换」与「新增」两类，收窄限定按其所在行以改后文本替换、计入「替换」。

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
| r6:107 | r15 §1.2 改后守卫行 `if (group !== '') fsOps.mkdirSync(dstGroup);` | SR14-B01 | 替换 |
| r4:346 | r15 §2.2 改后落实块（删「无文件的组不建空目录」例外）；输出区间仅 §2.1 片段两行注释（r17 L247—248，逐字见 §2.2 单一映射） | SR14-B02 | 替换 |
| r4:347 | r15 §2.2 改后落实块（删 per-move `mkdirSync`，步序一统一落实）；输出区间仅 §2.1 片段四行落实循环（r17 L249—252，逐字见 §2.2 单一映射） | SR14-B02 | 替换 |
| r5:51 | r15 限定：「保留（逐字不动）」→「除本版 SR14-B02 修订外逐字不动」 | SR14-B02 连带 | 替换 |
| r7:204 | r15 限定：N-17「明确不改 / 不得因它改动 `doRename` 形态」→「除 r6:107 本行外」 | SR14-B01 连带 | 替换 |
| r14:79 | r15 限定：「代码形态零改动」→「除 r6:107 本行外」 | SR14-B01 连带 | 替换 |
| §0.3 覆盖表新增行 | r7:45（N-15，插在表头分隔行之后） | N-15 | 新增 |
| `const allGroups = new Set();` | 本版 §1.1 改后逐字（§2.1 片段内新增行） | SR14-B02 | 新增 |
| `allGroups.add(group);` | 本版 §1.1 改后逐字（§2.1 片段内新增行） | SR14-B02 | 新增 |
| r4:349 | 本版 §1.1 改后整行（注释坐标改为 `renamer.js:195—199`） | SR14-B02 | 替换 |
| r7:49 | 本版 §1.4 改后整行（除 r6:107 本行外） | SR14-B01 连带 | 替换 |
| r4:407 | 本版 §1.5 改后整行（删「仅当有文件落组」） | SR14-B02 连带 | 替换 |
| r4:319 | 本版 §1.2 r4:319 改后逐字（= §2.1 首行 / r16:201，标题整行替换） | SR16-B01 | 替换 |

r4:329、r4:348 两行恢复为 r4 原文（r4:329 带行尾注释、r4:348 为 `moveAll(fsOps, allMoves);` 不带行尾注释），因恢复而不进本表；改前逐字见 §1.1。§4 表只登记文本内容（含注释）的增删改；前导空格随落笔层级对齐，不单独登记。

合计：替换 18 行 + 新增 3 行 = 21 处。

本表之外，合并稿与 r6 全文、r5:51 继承的 r4 §2.2 合并形态及在档声明行逐字相同。r14 §1 的「本表之外与 r6 逐字相同」继续有效；r6:107、r4:346、r4:347、r5:51、r7:204、r14:79、r7:49、r4:407、r4:349 的有效范围由本表收口，不再由旧「逐字不动 / 零改动 / 保留（逐字）」约束并行生效。

**SR16-B02 三条声明行完整改后整行（逐字，供机械落笔）。**

r5:51 改后整行（可直接替换；只收窄第二列、其余逐字不变）：

```
| §2.2 `mergeArtistFolders` 完整形态（L308—358） | **除 SR14-B02 修订（块首注释 r4:319、行尾注释 r4:329、落实块 r4:346—347、源清理注释 r4:349）外保留（逐字不动）** | R4-03/R4-04 合并侧 `groupNames`/`groupTaken`/`takenFor`/`rel`/源清理形态不变 |
```

r7:204 改后整行（历史守卫引文保留并标注其为改前形态；只排除 r6:107 本行）：

```
- **N-17 除 r6:107 本行外明确不改**：r6 L107 `if (group !== '' && !fsOps.existsSync(dstGroup)) fsOps.mkdirSync(dstGroup);` 属 r4 在档文本、一审 §7 N-17 列为后续清理项；SR14-B01 仅将本行改为单条件守卫 `if (group !== '') fsOps.mkdirSync(dstGroup);`，其余不碰；**不得因它改动 `doRename` 形态**。
```

r14:79 改后整行：

```
- 代码形态（除 r6:107 守卫行按 SR14-B01 定稿替换外）、5 处 `[选择]`、断言语义、seq 覆盖零改动。
```

## 5. 不改清单

- 不重开已闭合项：守卫行 `if (group !== '') fsOps.mkdirSync(dstGroup);` 与组形态逻辑（`groupNames` / `groupTaken` / `takenFor` / `filePlan` / `rel`）原样搬运；不改 r6:107 守卫行、不改 §2.1 的组形态逻辑。
- 不改 D019 原文一字；不新增回滚代码。
- r7:204 / r14:79 的收窄文本逐字不动；§4 表原 15 行逐行保留；r4:346 / r4:347 的替换文本不改。
- 其余全部不动：r6 全文其余行、r4 §2.2 其余行、r5 / r7 / r14 其余行逐字有效；5 处 `[选择]`、seq 覆盖（29 条 / 196 行）零改动。
- 产品源码 0 新增文件 / 0 新执行器 / 0 旁路 / 0 兼容层 / 0 后置迁移；不为不存在的对象加判定；不为空目录建图库记录。
- `fill.json` / `rule-table.md` / `candidates/m02-tree.txt` / D019 / `src/` / `tests/` 零改动；判定字段任何改动按 `AGENTS.md` §5 属内容层须回一审，本版无此类改动。
- 不改 r4 / r5 / r6 / r7 / r8 / r14 / r15 任何字节；r16 为本版唯一新增方案 delta 文件，不覆盖任何在档文件。
- 非阻断项只登记不整改：一审 §4 的 N-01—N-08、二审 §4 的既有登记。

## 6. 五项逐条表态

逐条表态：

1. 第 1 项成立：§2.1 给出可直接替换 `renamer.js:178—199` 的连续完整片段（含 `allMoves` / `relUpdates` / `try` / `moveAll`），§3 给出可用符号与可观察断言，`旧名/empty` 保留与 `services.repo.listFolders().length` 不变均可验证；D019:36 / D019:42 落地，seq 覆盖未漂移。
2. 第 2 项成立：修法落在 `renamer.js` 既有 `mergeArtistFolders` 职责内，无新模块、无新公开面、无 `identity→library` 反向依赖；测试落在既有集成测试文件，领域仍可脱离 UI 测试。
3. 第 3 项成立：建组、枚举、命名分配、移动、回退仍各一处权威；不覆写、不加兼容层、不用后置迁移修缮基线。B-04 / B-05 以整行替换取代 r7:49 / r4:407 的相反约束，不并存两套权威实现。
4. 第 4 项成立：不新增判定、不新增公开面、不写不可达分支、不为「以后可能」写回退；`group !== ''` / `group === '' continue` 是既有真实顶层分流，`takenFor` 的 `existsSync` 在规划期非恒定；不新增回滚代码。
5. 第 5 项成立：§4 单一落笔表 + 表末唯一一句合计；组形态落实只在步序一一处，`allGroups` 登记与 `r4:329` / `r4:348` 恢复不另立计数；一个小改动只触及 `renamer.js` 一处职责与 §4 单表。

为何不违反第 2—5 项：本版只改施工文本（片段、落笔表、测试落点、两处整行收窄），不触碰模块边界与调用关系（第 2 项）；同一业务规则仍只有一个权威实现，收窄只是替换旧约束的所在行、不新增并行权威、不后置修缮（第 3 项）；不引入无调用方的校验、不新增不可达分支、不为不存在的产品对象加判定（第 4 项）；把「改哪几行」收敛为 §4 一张表加一句合计，删除旧的第二套计数、恢复两行不另登记，避免同一事实多处重复（第 5 项）。

本方案不自评 PASS；合并稿按 §4 表落笔后重走完整一审 + 二审。

## 7. 只读声明

- 本轮唯一创建文件为 `artifacts/B03/remediation-plan-m02-r16.md`；写前确认不存在，使用 Write 新建，未覆盖、未修改任何既有文件。
- 未修改 `src/`、`tests/`、`ledger/`、`_intake/`、`tools/`、`sources/`、`artifacts/B03/` 下任何既有文件；未创建合并稿、临时脚本、测试目录或附属报告。
- 绑定 15 项由本机 PowerShell 独立实算（字节 / SHA256 全值），撰写前与落盘后各一次，全部 MATCH；控制台中文乱码不作为判据。
- 未读取 tag `pre-redo-2026-11-03`、旧工程、旧补丁链或 `.codebuddy-accounts` 历史会话；未调用外部审核会话、未创建子代理；未接 UI、DB、网络、生产实例。
- 未采信作者自报或旧 PASS；所有逐字引文、坐标、计数均回原件与本机实算。
- 本报告不宣布最终交付 PASS；只有一审 PASS 且候选一致才可由主控提交二审。
