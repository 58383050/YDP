# B03 / M2 整改方案 r15 完整一审报告

> 判据 = 项目最高要求（五项原文照抄，见 §5）。本报告只读；唯一写入为本文件。

## §0 绑定实测表

审核日期：2026-11-06。对象：`artifacts/B03/remediation-plan-m02-r15.md`（下称 r15）及其有效继承链 r2/r3/r4/r5/r6/r7/r14、二审报告、D019、fill.json、rule-table.md、m02-tree.txt。全部读取经 PowerShell `[System.IO.File]::ReadAllBytes` / `ReadAllText` / `Get-FileHash`；控制台中文乱码不作判据，判据一律为文件读入 + 行号 + 正则计数。

任务文字称「自行复算 11 项」，实际枚举 12 项（8 个方案版本 + 4 个产物）；本席按枚举逐项复算 12 项，另复算候选 r15，共 13 项，全部 MATCH，未触发 STOP。

| # | 文件 | 期望字节 | 实算字节 | 期望 SHA256 | 实算 SHA256 | 结果 |
|---:|---|---:|---:|---|---|---|
| 1 | `artifacts/B03/remediation-plan-m02-r15.md` | 21154 | 21154 | `94238467AE692194812FF3ED4C7ACE5BF4F8658B9F8653AB68F7DC800550C668` | `94238467AE692194812FF3ED4C7ACE5BF4F8658B9F8653AB68F7DC800550C668` | MATCH |
| 2 | `artifacts/B03/remediation-plan-m02-second-review-r14.md` | 37742 | 37742 | `CE6559943295E22F8C954C4A7185889B744CDBBD260C2BCD8D3E0F314171DC21` | `CE6559943295E22F8C954C4A7185889B744CDBBD260C2BCD8D3E0F314171DC21` | MATCH |
| 3 | `artifacts/B03/remediation-plan-m02-r14.md` | 7265 | 7265 | `7A71A4B240DC7D1DE5829D185D56DF7BA845634C0920B94010C92AEC25EDD7D7` | `7A71A4B240DC7D1DE5829D185D56DF7BA845634C0920B94010C92AEC25EDD7D7` | MATCH |
| 4 | `artifacts/B03/remediation-plan-m02-r7.md` | 26870 | 26870 | `D5F5F7EF41E6DD49ACB784F56C168FE152FB5978D48981BD082D5DDB804CD01D` | `D5F5F7EF41E6DD49ACB784F56C168FE152FB5978D48981BD082D5DDB804CD01D` | MATCH |
| 5 | `artifacts/B03/remediation-plan-m02-r6.md` | 61191 | 61191 | `0C26B2779ABAA4A7206F5408225269C91C314741B508D6E45737BB57D00755BE` | `0C26B2779ABAA4A7206F5408225269C91C314741B508D6E45737BB57D00755BE` | MATCH |
| 6 | `artifacts/B03/remediation-plan-m02-r5.md` | 53671 | 53671 | `AFA33DC23D0A2DA26A52BB010E7E78A0D3AF7C91174D5371751A92DAF23DE2C6` | `AFA33DC23D0A2DA26A52BB010E7E78A0D3AF7C91174D5371751A92DAF23DE2C6` | MATCH |
| 7 | `artifacts/B03/remediation-plan-m02-r4.md` | 65433 | 65433 | `85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687` | `85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687` | MATCH |
| 8 | `artifacts/B03/remediation-plan-m02-r2.md` | 84066 | 84066 | `4BE84C525DF2695BC7EDF7131F8E69FB99F3B9FC9CFE1F9BE81B134A9F0CE7C5` | `4BE84C525DF2695BC7EDF7131F8E69FB99F3B9FC9CFE1F9BE81B134A9F0CE7C5` | MATCH |
| 9 | `artifacts/B03/remediation-plan-m02-r3.md` | 47453 | 47453 | `13465476792BDBC1DB55EA6CC01D2F81D6E87A73070E0A617AFE9B5AE9C33E3A` | `13465476792BDBC1DB55EA6CC01D2F81D6E87A73070E0A617AFE9B5AE9C33E3A` | MATCH |
| 10 | `artifacts/requirements/R275-GRILL-D019.md` | 8171 | 8171 | `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697` | `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697` | MATCH |
| 11 | `artifacts/B03/fill.json` | 194675 | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | MATCH |
| 12 | `artifacts/B03/rule-table.md` | 363663 | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | MATCH |
| 13 | `artifacts/B03/candidates/m02-tree.txt` | 6159 | 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | MATCH |

候选元数据：r15 实算 21154 B、221 行、CR=0、UTF-8 无 BOM（`ReadAllBytes` 前三字节非 `EF BB BF`）。r15 声明的 10 项绑定（r15:22—31）与上表 2—13 中对应项一致；r15 未绑定 r2/r3，但本报告按任务要求回读 r2/r3 原文。

## §1 结论

FIRST_REVIEW_FAIL

SR14-B01 的守卫行本身已按二审定稿改为单条件、`dstGroup` 仍由未改的 r6:106 定义；SR14-B02 的代码逻辑经内存反例成立（`New/empty` 存在、不建图库记录、不进 `rel_path`、顶层与非空组均不丢）。但候选不能开工：§4 落笔表漏列 `allGroups` 两行新增与三处注释改动且另立「改动仅三处」计数；§2.2 代码块不是可直接替换 178—192 的连续段（漏 `allMoves`/`relUpdates`/`try`）；测试文件 `tests/unit/library/renamer.test.js` 不存在且断言引用不可用的 `fsOps`/`root()`；r7:49 与 r4:407 仍保留与本版相反的约束。

## §2 逐点裁决

### 2.1 第 1 点：SR14-B01 是否真闭合 —— FAIL（守卫行 PASS，收窄不完整）

**1a 改后行是否确为单条件 —— PASS。**

r15:58 逐字：

```js
    if (group !== '') fsOps.mkdirSync(dstGroup);
```

实测该行长度 48、前导 4 个空格；与期望串 `    if (group !== '') fsOps.mkdirSync(dstGroup);` 区分大小写相等。r15:61 声明「守卫行取二审 §3『最小闭合要求』给定的定稿形式」，与二审 r14 报告 §3 SR14-B01 最小闭合第 1 条 `if (group !== '') fsOps.mkdirSync(dstGroup);` 同形。恒真合取项 `!fsOps.existsSync(dstGroup)` 与行尾历史注释均已删除。

**1b 改前引文是否与 r6 在档逐字一致 —— PASS。**

r15:44—46 三行与 r6:101 / r6:104 / r6:107 逐字相等（PowerShell `-ceq` 三对全 True）：

- r6:101 = `fsOps.mkdirSync(newDir);`
- r6:104 = `  for (const group of groupNames(fsOps, oldDir)) {`
- r6:107 = `    if (group !== '' && !fsOps.existsSync(dstGroup)) fsOps.mkdirSync(dstGroup);     // r4 L369 原形态`

r15:49 对省略上下文的声明也属实：r6:102 `const moves = [];`、r6:103 `try {`、r6:105 `const srcGroup = group === '' ? oldDir : path.join(oldDir, group);`、r6:106 `const dstGroup = path.join(newDir, group);` 均在档且未被 §4 表列为改动行。

**1c 删除后 `dstGroup` 仍已定义、不可达分支消失 —— PASS。**

`dstGroup` 的定义行是 r6:106（4 空格缩进），r15 §4 表没有 r6:106 行，故仍有效；r15:58 的 4 空格缩进与 r6:106 同层。删除的仅是恒真的 `!fsOps.existsSync(dstGroup)` 合取项；保留的 `group !== ''` 是真实的顶层分流（`group === ''` 时 `path.join(newDir, '')` 即 `newDir`，已由 r6:101 建出），两个分支均可发生。二审 §3 所述「`existsSync(dstGroup)` 恒 false、其否定恒 true」的不可达分支不再存在。

**1d r7:204 / r14:79 是否已收窄为「除本行外」—— 部分 PASS，但整体 FAIL。**

r15:69—70 确实把 r7:204 与 r14:79 收窄为「除 r6:107 本行外」，r15:191—192 也把两行列进 §4 表。但 r7:49 仍保留第三句相反约束，未被收窄、未被列入 §4 表。r7:49 逐字：

```
| L55、L107、r6 全文其余行 | — | **保留（逐字）** | 代码形态、`[选择]`、断言语义、下一节文件枚举语义、N-17 相关 `doRename` 形态全部不动 |
```

该行明列 `L107` 为「保留（逐字）」，与本版替换 r6:107 直接相反。r15:72 自称「两处收窄后……不再并存两句互相相反的约束」，与在档事实不符：至少并存 r7:49 这一句。故第 1 点整体判 FAIL，阻断见 B-04。

**判据对照：** 代码层第 4 项（删重复校验、删不可达分支）成立；但第 3/5 项（同一规则一个权威、不得并存相反表示）因 r7:49 未收窄而不成立。

### 2.2 第 2 点：SR14-B02 是否真闭合 —— 功能 PASS / 施工文本 FAIL

**2a 空子目录反例 —— PASS（内存实测）。**

本席从 r15:98—142 逐字抽取代码块（`ReadAllLines` 后 `slice(97,142)`），以内存 `fsOps`（Map 目录树、大小写不敏感、`mkdirSync` 支持 `recursive`、`moveAll` 在目标目录缺失时抛 `MISSING_TARGET_DIR`）执行，未写任何仓库文件。五组结果：

| 场景 | 输入 | 实测结果 |
|---|---|---|
| S1 仅一侧空组 | `A/empty`（空）+ `A/1 p0 A.jpg`；`B/2 p0 A.jpg`；`New` 已建 | `New/empty=true`；`moves=2`；`relUpdates` 仅 `A/1 p0 A.jpg→New/1 p0 New.jpg`、`B/2 p0 A.jpg→New/2 p0 New.jpg`，无 `empty` 段；`A`、`B`、`A/empty` 均删除 |
| S2 仅一侧非空组 | `A/sub/3 p0 A.jpg`；`B/2 p0 A.jpg`；`New` 已建 | `New/sub=true`；`New/sub/3 p0 New.jpg=true`；`relUpdates` 含 `A/sub/3 p0 A.jpg→New/sub/3 p0 New.jpg` |
| S3 纯顶层 | `A/1 p0 A.jpg`；`B/2 p0 A.jpg` | `New/1 p0 New.jpg`、`New/2 p0 New.jpg` 均存在；无 `MISSING_TARGET_DIR` |
| S4 同名组且目标组已有文件 | `New/sub/x.jpg` + `A/sub/3 p0 A.jpg` | `New/sub/3 p0 New.jpg` 存在，`x.jpg` 保留；`takenFor` 正常预置 |
| S5 目标自身也在 `sourceFolders` | `New/9 p0 New.jpg` + `A/empty` + `A`、`B` 文件 | `New/empty=true`；顶层文件不丢；无异常 |

S1 的 `allGroups=["","empty"]`，步序一建 `New/empty`，步序二 `moveAll([])` 对空组无操作，步序三删 `A/empty`，结束后 `New/empty` 存在。代码块内没有任何 `repo` 调用，`relUpdates` 也不含 `empty` 段，符合 D019:36「子目录本身不产生图库记录，也不是展示单位；只有其内文件入库」。D019:42「仅一侧存在的子目录原样保留到目标画师目录。顶层文件仍并入目标画师目录顶层」在 S1/S2/S3 均成立。

**2b 删除 r4:347 per-move `mkdirSync` 是否引入新缺口 —— 未发现缺口（就本块控制流而言）。**

每个 move 的目标目录是 `path.join(targetDir, group, p.to)` 的 `dirname`：`group === ''` 时为 `targetDir`（r6 前置已建）；`group !== ''` 时该组必在 `allGroups` 中（`allGroups.add(group)` 与 move 生成在同一循环、先 add 后 push），步序一已 `mkdirSync(..., { recursive: true })`。S1—S5 的 `moveAll` 均未触发 `MISSING_TARGET_DIR`，包括 S3 的顶层与 S4 的同名组。`allGroups` 是 `groupNames` 的派生并集，不是第二套枚举；`takenFor` 是既有 `taken` 预置的按组推广，不是第二套命名判定。

**2c 施工文本层面 —— FAIL。**

功能代码成立不等于方案闭合：r4:407 仍写「目标 `New/2` 不存在时由 `mkdir` 形态建立（**仅当有文件落组**）」，与本版「所有已枚举到的一层组都建」相反，且未进 §4 表（B-05）；§4 表也未覆盖本块新增的 `allGroups` 两行与三处注释改动（B-01）。故第 2 点判「功能 PASS / 施工文本 FAIL」。

**判据对照：** 第 1 项功能义务在代码层成立；第 3/5 项因相反文本与落笔表缺项不成立。

### 2.3 第 3 点：改前引文是否属实 —— FAIL

**3a r4 L346—L357 引文 —— PASS。**

r15:79—90 十二行与 r4:346—357 逐行区分大小写相等（12/12 True），包括 r4:346 的「无文件的组不建空目录」原注释与 r4:349 的「替换 r2 :195—199」原注释。r15:93 的缺陷描述（`A/empty/` 空、`B` 无同名组、目标 `New` 刚建立、空组无 `filePlan` 项、`allMoves` 无 `New/empty` 目标、源清理删 `A/empty`）与二审 §3 SR14-B02 的举证一致。

**3b「替换 r2 :178—192」—— 坐标标签错误，内容同段。**

r2 物理 L178—192 不是 `mergeArtistFolders` 规划段，而是 `parseImageName` 的返回段：

```
178:  if (!m) return null;
179:  const [, work, page, artistToken, ext] = m;
180:  const resolved = artistToken === undefined
181:    ? { artist: null, collision: '' }
182:    : resolveArtistToken(artistToken, knownNames);
183:  return {
...
191: }
```

r2 自己在 r2:104 写的是「`renamer.js:184—192` 改后形态」，在 r2:118 写的是「`:176—180` 前置」「`:195—199`」「`:200—206`」「`:208—213`」——这些是现盘 `renamer.js` 行号，不是 r2 物理行号。r4:82 / r4:319 / r4:329 / r4:349 把同一组坐标写成「r2 :178—180」「r2 :178—192」「r2 :195—199」，r15 §2.2 / §2.1 原样继承。现盘 `renamer.js:178—192` 恰是 `const taken` 预置（178—180）+ `allMoves`/`relUpdates`/`try`（181—183）+ 规划循环（184—192），与待替换段一致。故：**内容所指是同一段有效文本，无内容错位；但「r2 :」前缀是错误标签**，按字面回 r2 会落到 `parseImageName`。这属可施工性缺陷，见 B-02 / N-01。

**3c「源清理替换 r2 :195—199」—— 同一标签错误。**

现盘 `renamer.js:195—199` 正是源清理循环；r2 物理 195—199 是 `replaceArtistName` 的三行 `if` 返回，不是清理循环。r4:349 与 r15:82 的注释同样把「r2 :」当成了 `renamer.js` 的坐标。内容同段，标签错误。

**3d「r3:143 行逐字保留」—— 不成立（整行不逐字）。**

r3:143 逐字：

```
    if (isSelf && p.from === p.to) continue;             // 仅跳过目标目录内的原地无变化项
```

r15:121 逐字：

```
      if (isSelf && p.from === p.to) continue;             // r3:143 行逐字保留
```

两行长度分别为 75 / 74，前导空格 4 / 6，行尾注释不同。r15:121 与 r4:340 逐字相等（True），说明它是 r4 既有行，不是 r3:143 的逐字复制。「r3:143 行逐字保留」只对代码语句成立，对整行不成立；该措辞与 r4:340 的旧注释同源，属沿袭性事实错误。非阻断，登记 N-02。

**判据对照：** 第 1 项（可施工、坐标可回原件）与第 5 项（同一事实不得错误表示）不成立。

### 2.4 第 4 点：是否引入新问题 —— FAIL

**4a 新增不可达分支 / 重复校验 / 新公开面 / 新文件 / 兼容层 / 后置迁移 —— 未发现。**

- 步序一的 `if (group === '') continue;`（r15:130）是可达分支：`allGroups` 必含 `groupNames` 返回的 `''`；它跳过 `targetDir` 自身的 `mkdir`，`mkdirSync(..., { recursive: true })` 本来也会幂等。该分支冗余但可达，不构成第 4 项的「不可达分支」；是否保留可读性见 N-06。
- `takenFor` 的 `if (fsOps.existsSync(d))`（r15:105）在规划期面对目标目录原始状态（步序一尚未执行），两种取值都可发生，不是恒真/恒假。
- `groupTaken` / `takenFor` / `allGroups` 均为 `mergeArtistFolders` 内局部，未新增导出、未新增文件、未新增调用方补偿、未新增迁移/恢复器。
- 未发现覆写、旁路、兼容层、后置迁移。

**4b 与既有权威的职责关系 —— 基本成立，但有一处重复表示。**

`groupNames` 仍是「一层组枚举」唯一权威；`allGroups` 只是其返回值的并集（同一循环内 add），不是第二次 `readdir`；`filePlan` 仍是命名/占用唯一权威；`takenFor` 是既有 `taken` 预置的按组推广，不是第二套判定。问题不在职责重复，而在**同一事实的计数重复**：r15:145 写「改动仅三处：① 规划循环内 `const allGroups = new Set();` 与 `allGroups.add(group);`……② 步序一落实块……③ 步序三注释……」，r15:195 又写「替换 14 行 + 新增 1 行 = 15 处」。两套计数并存，且 §4 表并未列出 ① 的两行（B-01）。

**4c 同一事实的相反表示 —— 至少四处。**

- r7:49「`L107`……**保留（逐字）**」 vs r15:58 替换 r6:107（B-04）。
- r4:407「目标 `New/2` 不存在时由 `mkdir` 形态建立（**仅当有文件落组**）」 vs r15:129—132「所有已枚举到的一层组都建」（B-05）。
- r15:145「改动仅三处」 vs r15:195「15 处」（B-01）。
- r6:334「r5 L51 / L211 针对具体约束/合并侧形态的声明不受影响、逐字不动」 vs r15 §4 替换 r5:51（N-08；r6:70 的「r5 L51（R4-03/R4-04 合并形态不变）」同源）。

r14 §1 的旧九处表与 r15 §4 的十五处表：r15:175 明写「本表在 r14 §1 原表基础上加入本版新增落笔行，原表逐行保留；r14 §1 的旧合计句作废，以本表合计句为准」。旧表八行作为子集保留、旧合计句被声明作废，故不构成两套并行的「合计」；但旧表物理上仍在 r14，属留档并存，登记 N-04，不单独判阻断。

**判据对照：** 第 3 项（一个权威实现）与第 5 项（同一事实不得多处相反表示）不成立；第 4 项在代码层成立。

### 2.5 第 5 点：落笔集合与计数 —— FAIL

**5a 表是否为 14 替换 + 1 新增 = 15 处 —— 算术 PASS，集合 FAIL。**

r15:179—193 共 15 个数据行：L57、L169、L334、L362、L383、L384、L424、L382、r6:107、r4:346、r4:347、r5:51、r7:204、r14:79 共 14 个「替换」，加「§0.3 覆盖表新增行」1 个「新增」，算术 14+1=15 成立。但集合不完整：§2.2 明确新增的两行代码（r15:112 `const allGroups = new Set();`、r15:117 `allGroups.add(group);`）没有对应行；块内还改了 r4:329（删行尾注释）、r4:348（`moveAll` 行尾加注释）、r4:349（注释改写），也没有对应行。按「合并稿相对其底本改哪几行」的定义，这 5 处（2 新增 + 3 替换）必须入表。

**5b 逐行来源能否取到 —— 部分可取，三行只有释义没有逐字替换文本。**

- L57 ← r7:84、L169 ← r7:129、L334 ← r7:133、L362 ← r7:187、L383 ← r8:60、L384 ← r7:92、L424 ← r8:76、L382 ← r6:382 + r14:50 加注：均可取到改后行（r8 未在任务绑定内，但在档且可读）。
- r6:107 ← r15:58：可取到。
- r4:346 / r4:347 ← r15 §2.2「改后落实块」：可取到块，但块同时改动其他行，且两行指向同一块，粒度不清。
- r5:51 / r7:204 / r14:79 ← r15 §2.4 / §1.4 的「本版限定」：只有释义（如「除本版 SR14-B02 修订外逐字不动」「除 r6:107 本行外」），没有给出可直接替换的整行文本；r7:204 原文还含 N-17 历史叙述，删改范围未定。
- §0.3 新增行 ← r7:45：可取到。

**5c 合计句是否只在一处 —— 字面 PASS，实质 FAIL。**

r15:195 是唯一含「替换 14 行 + 新增 1 行 = 15 处」的合计句；全文「15 处」1 次、「14 行」1 次。但 r15:145 的「改动仅三处」是第二套变更计数，且与 §4 表的粒度不一致；第 5 项要求「同一事实不得在多处重复表示」，故实质不成立。

**判据对照：** 第 5 项 FAIL；第 1 项因表不能机械落笔而连带 FAIL。

### 2.6 第 6 点：测试断言是否可验 —— FAIL

**6a 指定文件不存在。**

r15:161 写「在既有 `tests/unit/library/renamer.test.js` 内增/改一条（不新建测试文件）」。实查 `tests/unit/library/` 只有 `domain-boundary.test.js`、`naming.test.js`；`tests/unit/library/renamer.test.js` **不存在**。既有改名/合并测试是 `tests/integration/library/renamer.test.js`（225 行，`node:test` + `node:assert/strict` + `libraryFixture`）。因此「不新建测试文件」与「在该路径增/改」不可同时成立。

**6b 断言符号不可用。**

r15:167—168 逐字：

```js
assert.strictEqual(fsOps.existsSync(path.join(root(), 'New', 'empty')), true,
  '仅一侧存在的空子目录原样保留：合并后 New/empty 存在');
```

既有 `tests/integration/library/renamer.test.js` 的可用符号是 `libraryRoot`、`fs`、`path`、`services`；`fsOps` 与 `root()` 在该测试作用域内不存在（`fsOps` 是产品内部注入的抽象，`root` 是 `renamer.js` 内部函数）。该断言照抄会 `ReferenceError`。可观察结果本身是对的，应写成 `fs.existsSync(path.join(libraryRoot, 'New', 'empty'))`，并在夹具内用 `fs.mkdirSync(path.join(libraryRoot, 'A', 'empty'), { recursive: true })` 造空目录。

**6c 断言的是可观察结果而非实现细节 —— 单条断言 PASS，但覆盖不足。**

`New/empty` 存在是文件系统可观察结果，不是实现细节。r15:171 另提「空目录不产生图库记录」「不进 `rel_path` 枚举」两点，但只是散文要求，没有对应断言；若要作为验收断言，应查 `services.repo` 的 folder/file 记录数与 `relUpdates`/`rel_path` 的可观察结果，而不是只写一句「并明确两点」。

**判据对照：** 第 1 项「可验证」FAIL；测试框架本身不变（node:test / assert/strict）这一点成立。

### 2.7 第 7 点：功能完整与覆盖 —— PASS

- `fill.json` 194675 B / `3163FAE6…19DB`，与绑定值相等；`rows` 为对象，键数 196；全部 196 行 `status` 均为「未实现」。
- seq 565—593 共 29 键，首 565、末 593；29 行 `status` 全「未实现」；id 依次为 GM-006、GM-007、GM-008、GM-014、GM-025、GM-061、GM-062、GM-063、GM-064、GM-079、GM-080、GM-142、GM-143、GM-171、GM-172、GM-173、GM-175、GM-226、GM-227、GM-228、GM-251、GM-252、GM-272、GM-288、GM-289、GM-290、GM-291、GM-292、GM-293。
- `rule-table.md` 363663 B / `FD68AC04…8253`、`m02-tree.txt` 6159 B / `E4A09249…DEFB`、D019 8171 B / `132D157B…3697` 均与绑定值相等，未漂移。
- r15 §4 表保留 r14 §1 的八行（N-13 四行、N-14 两行、N-16 一行、L382 加注一行）与 N-15 新增行；r15:202 明写「N-13—N-16 归属与改后行、N-15 §0.3 覆盖表新增行、L382 行内加注文本：均不变」。D019 一层子目录口径在 §2.2/§2.3 落地，未改 D019 原文一字。

故第 7 点判 PASS：覆盖与受保护判定零改动，已闭合项未被丢弃。但「覆盖没丢」不等于「方案可开工」，见 §3。

### 2.8 第 8 点：能否开工 —— FAIL

按 r15 落笔，编码席不能只靠候选文本直接写出代码，至少缺以下具体内容：

1. **§4 表缺 `allGroups` 两行**：r15:112 `const allGroups = new Set();` 与 r15:117 `allGroups.add(group);` 是新增代码行；若编码席只按 §4 表的 15 行落笔，块中的 `for (const group of allGroups)`（r15:129）会引用未声明的 `allGroups`，直接 `ReferenceError`。
2. **§2.2 块缺 `allMoves` / `relUpdates` / `try`**：块声称「替换 r2 :178—192」，但 `renamer.js:181` `const allMoves = [];`、`:182` `const relUpdates = [];`、`:183` `try {` 不在块内；块却在 r15:122—123 使用 `allMoves.push` / `relUpdates.push`，在 r15:133 调用 `moveAll`。直接以块替换 178—192 会同时丢掉 `try`/`catch` 与两个声明；若插在 `try {` 之后，又留下未使用的 `const taken`（178—180）死存储。候选没有说明哪一种。
3. **三行「本版限定」没有逐字替换文本**：r5:51、r7:204、r14:79 只给了释义，编码席需自行决定删哪半句、保留哪段历史叙述。
4. **测试落点与符号不可用**：见 2.6，按 r15:161/167 照抄会找不到文件或 `ReferenceError`。
5. **相反约束未收窄**：r7:49 与 r4:407 仍在档，编码席无法判断以哪句为准。

故第 8 点判 FAIL。最小补一行无法解决，至少需补齐上述 1—5 的具体行（见 §3 各项的最小闭合）。

## §3 阻断项

### B-01 §4 落笔表漏列新增行与注释行，且另立「改动仅三处」计数

**事实：**

- r15:112 `const allGroups = new Set();                              // 【SR14-B02】登记已枚举到的一层组形态`
- r15:117 `    allGroups.add(group);                               // 含空组、含仅一侧存在的组（D019:42）`
- r15:145「改动仅三处：① 规划循环内 `const allGroups = new Set();` 与 `allGroups.add(group);`……② 步序一落实块……③ 步序三注释……」
- r15:179—193 的 15 行表中没有上述两行；唯一的「新增」是 r15:193 的 N-15 行。
- 同一块还改了 r4:329（删行尾注释）、r4:348（`moveAll` 行尾加注释）、r4:349（注释改写），表中均无对应行。

**判据：** 第 5 项「同一事实不得在多处重复表示」「一个小改动不能牵涉太多更改」；第 1 项「可验证」。落笔表自称「唯一权威」，却不覆盖实际改动，且与 §2.2 的「三处」并存两套计数。

**最小闭合：** 只在 §4 表补列这 5 处——`const allGroups = new Set();`（新增）、`allGroups.add(group);`（新增）、r4:329（替换或恢复原注释）、r4:348（替换或恢复原行）、r4:349（替换或恢复原注释）——并把 r15:145 的「改动仅三处」改为「按 §4 表」，不另立计数；合计句按补列后的实数改写。不改 r6:107 守卫行、不改 §2.2 的组形态逻辑、不改 §3 断言。

### B-02 §2.2 代码块不是可直接替换 178—192 的连续段

**事实：**

- r15:98 标题：「mergeArtistFolders 移动规划与合并段（替换 r2 :178—192；:166—177 前置与 :193 之后回退口径不变）」。
- 现盘 `renamer.js:178—192` 实为：178—180 `const taken = new Set(...)`；181 `const allMoves = [];`；182 `const relUpdates = [];`；183 `try {`；184—192 规划循环；193 `moveAll(fsOps, allMoves);`；195—199 源清理。
- r15:99—142 的块含 `groupTaken`/`takenFor`、`allGroups`、规划循环、步序一、`moveAll`、源清理，但**不含** `allMoves` / `relUpdates` / `try`；同时块内 r15:133 又写了 `moveAll(fsOps, allMoves);`，与「:193 之后回退口径不变」矛盾（193 本身被加了行尾注释）。
- 若按字面替换 178—192：`allMoves`、`relUpdates` 未声明，`try`/`catch` 丢失；若插在 `try {` 之后：178—180 的 `taken` 成为死存储（第 4 项）。

**判据：** 第 1 项「可施工」；第 4 项「不写死存储/不可达分支」。此外「r2 :178—192」是 `renamer.js` 行号的错误前缀（r2 物理 178—192 是 `parseImageName`），见 2.3。

**最小闭合：** 在 §2.2 明确分段落笔——178—180 替换为 `groupTaken`/`takenFor`；181—183 保留；184—192 替换为新的规划循环；193 的 `moveAll` 行保留原文本（或列入 §4）；195—199 保留；346—357 按步序一/三替换——或直接给出含 181—183 的完整函数片段。不改 r6:107、不改 §3 断言、不改 D019 原文。

### B-03 测试文件不存在，断言符号不可用

**事实：**

- r15:161 指定「既有 `tests/unit/library/renamer.test.js`」；实查该文件不存在。`tests/unit/library/` 仅有 `domain-boundary.test.js`、`naming.test.js`；改名/合并的既有测试是 `tests/integration/library/renamer.test.js`。
- r15:167 的断言使用 `fsOps.existsSync(path.join(root(), 'New', 'empty'))`；既有集成测试作用域内没有 `fsOps` 与 `root()`，只有 `libraryRoot`、`fs`、`path`、`services`。

**判据：** 第 1 项「可验证」；「不新建测试文件、不改测试框架」是 r15 自设条件，当前无法同时满足。

**最小闭合：** 把落点改为 `tests/integration/library/renamer.test.js`，断言改为 `assert.strictEqual(fs.existsSync(path.join(libraryRoot, 'New', 'empty')), true, '仅一侧存在的空子目录原样保留：合并后 New/empty 存在');`，并在既有夹具内用 `fs.mkdirSync(path.join(libraryRoot, 'A', 'empty'), { recursive: true })` 造空目录。不改测试框架、不新建文件、不改产品代码。

### B-04 r7:49 仍保留 L107「保留（逐字）」，与 §1.2 相反

**事实：** r7:49 逐字为「`| L55、L107、r6 全文其余行 | — | **保留（逐字）** | 代码形态、`[选择]`、断言语义、下一节文件枚举语义、N-17 相关 `doRename` 形态全部不动 |`」。r15 §1.4 只收窄 r7:204 与 r14:79，未收窄 r7:49；§4 表也没有 r7:49 行。r15:72 却称「不再并存两句互相相反的约束」。

**判据：** 第 3 项「同一业务规则只有一个权威实现」；第 5 项「同一事实不得在多处重复表示」。r7:49 与 r15:58 对 r6:107 给出相反处置。

**最小闭合：** 在 §1.4 与 §4 表补一行 r7:49 的收窄（「除 r6:107 本行外」），并把 r15:72 的「两处」改为「三处」。不改 r7:204 / r14:79 的收窄文本，不改 r6:107 守卫行。

### B-05 r4:407 仍写「仅当有文件落组」，与新规则相反

**事实：** r4:407 逐字含「目标 `New/2` 不存在时由 `mkdir` 形态建立（**仅当有文件落组**），仅一侧存在的子目录原样保留。」r15 §2.2 的步序一对所有 `allGroups` 建目录，包括空组；§2.4 也明确删除「无文件的组不建空目录」例外。但 §4 表只列 r4:346 / r4:347，没有 r4:407。

**判据：** 第 3/5 项；D019:42「仅一侧存在的子目录原样保留到目标画师目录」不区分空/非空。r4:407 的「仅当有文件落组」是同一规则的相反表示。

**最小闭合：** 在 §4 表补 r4:407 的替换（删「仅当有文件落组」或改为「所有已枚举到的一层组均落实」）。不改 §2.2 代码、不改 r4:346 / r4:347 的替换文本。

## §4 非阻断项（只登记，不要求本轮整改）

| 编号 | 事实与位置 | 定性 |
|---|---|---|
| N-01 | r15:98 / r15:82 的「r2 :178—192」「r2 :195—199」实为 `renamer.js` 行号；r2 物理 178—192 是 `parseImageName`，195—199 是 `replaceArtistName`。内容同段，无内容错位。 | 坐标标签错误；建议改为 `renamer.js:178—192` / `renamer.js:195—199`。已并入 B-02 的可施工性。 |
| N-02 | r15:121「r3:143 行逐字保留」：与 r3:143 整行不等（注释不同、前导 4 vs 6 空格），仅代码语句相同；r15:121 与 r4:340 相等。 | 措辞不准确；不影响代码语义。 |
| N-03 | r15:145 称「`groupTaken` / `takenFor`……逐字不动」，但 r15:108 删掉了 r4:329 的行尾注释「// 顶层组即 r2 :178—180 预置的推广（含孤立 .rot，影子在 filePlan 入口折算）」。 | 与「逐字不动」不符；注释信息丢失，非功能缺陷。 |
| N-04 | r14 §1 的旧九处表物理上仍在 r14，r15:175 声明其合计句作废、原表逐行保留。 | 留档并存；已声明作废，不构成两套并行合计，但建议在 r15 §4 明写「旧表仅作历史子集」。 |
| N-05 | r15:171 的「空目录不产生图库记录」「不进 rel_path 枚举」只有散文，没有对应断言。 | 覆盖不足；若要作为验收断言，应查 `services.repo` 的 folder/file 记录与 `relUpdates`/`rel_path` 的可观察结果。 |
| N-06 | r15:130 `if (group === '') continue;` 可达但冗余：`mkdirSync(targetDir, { recursive: true })` 本身幂等。 | 不判第 4 项违规（分支可达、注释已说明顶层分流）；可保留或删除，二者择一。 |
| N-07 | 任务文字称「自行复算 11 项」，实际枚举 12 项；本席按 12 项复算，全 MATCH。 | 任务计数笔误，不影响候选判定。 |
| N-08 | r6:334 仍称「r5 L51 / L211 针对具体约束/合并侧形态的声明不受影响、逐字不动」；r15 §4 已替换 r5:51 的「保留（逐字不动）」。r6:70 的「r5 L51（R4-03/R4-04 合并形态不变）」同源。 | 历史注记与新版替换不一致；不构成独立施工阻断，但建议随 r5:51 行一并注明「该句仅指 R5-B03 修订前状态」。 |

## §5 五项表态核查

判据原文（照抄）：

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

| 判据 | 独立核查 | 裁决 |
|---|---|---|
| 1. 功能完整 | SR14-B02 的代码逻辑经 S1—S5 内存反例成立；D019:36/42 在代码层落地；196 行 / 29 条 seq 未漂移。但测试落点不存在、断言符号不可用，§4 表不能机械落笔。 | FAIL（功能代码成立，可验证/可施工不成立） |
| 2. 模块化 | 两处修法都在 `renamer.js` 既有 `doRename` / `mergeArtistFolders` 职责内；无新模块、无新公开面、无 identity→library 反向依赖。 | PASS |
| 3. 禁止补丁套补丁 | 建组、枚举、命名分配、移动、回退仍各一处权威；无覆写/旁路/兼容层/后置迁移。但 r7:49 与 r4:407 留下相反约束，且 §4 表与 §2.2「三处」两套计数。 | FAIL（结构层成立，相反表示未收口） |
| 4. 禁止给不存在的东西加判定、校验 | 删除了 r6:107 的恒真 `!existsSync(dstGroup)` 与 r4:347 的恒假 `if (!existsSync(d))`；`group !== ''` / `group === '' continue` 均为可达顶层分流；`takenFor` 的 `existsSync` 在规划期非恒定。无新公开面、无新文件、无「以后可能」回退。 | PASS（代码层） |
| 5. 必须留下良好的修改空间 | 单一落笔表的意图成立，但表漏 5 处、§2.2「改动仅三处」与 §4「15 处」并存；r4:407 / r7:49 仍重复表示同一事实。 | FAIL |

五项未同时成立，不能整体 PASS。SR14-B01 的守卫行与 SR14-B02 的代码逻辑可以保留；本次 FAIL 来自落笔集合、坐标、测试落点与残留相反约束，不是对两项修法本身的否定。

## §6 只读声明

- 本轮唯一创建文件为 `artifacts/B03/remediation-plan-m02-first-review-r15.md`；写前确认不存在，使用 Write 新建，未覆盖任何既有文件。
- 未修改 `src/`、`tests/`、`ledger/`、`_intake/`、`tools/`、`sources/`、`artifacts/B03/` 下任何既有文件；未创建合并稿、临时脚本、测试目录或附属报告。
- 内存探针只从 r15 原文 `slice(97,142)` 抽取代码块，用 Map 目录树与桩 `groupNames` / `filePlan` / `moveAll` / `rel` 执行；没有磁盘写入调用，未运行会写临时目录的 `npm test`，未接 UI、DB、网络、生产。
- 未读取 tag `pre-redo-2026-11-03`、旧工程、旧补丁链或 `.codebuddy-accounts` 历史会话；未调用 Codex、未创建子代理。
- 未采信作者自报或旧 PASS；所有绑定值、行号、逐字引文、计数、反例均由本席独立重算；控制台中文乱码不作为判据。
- 本报告不宣布最终交付 PASS；只有一审 PASS 才可由主控提交二审。

## §7 报告字节与 SHA256

报告前缀（不含本行及其前的 LF）的字节数与 SHA256 由落盘后实算；整文件 SHA256 在落盘后由 `Get-FileHash -Algorithm SHA256` 实算，随交付消息给出，不把前缀指纹冒称整文件指纹。
报告前缀（不含本行及其前的 LF）：34616 B / SHA256 = CDA50D16BF79AF39C74DD27D68636160432D1CE009117C71A9AF83AC8546D246
