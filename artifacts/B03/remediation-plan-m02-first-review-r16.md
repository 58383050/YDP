# B03 / M2 整改方案 r16 完整一审报告

> 判据 = 项目最高要求（五项原文照抄，见 §4）。本报告只读；唯一写入为本文件。

审核日期：2026-11-06。对象：`artifacts/B03/remediation-plan-m02-r16.md`（下称 r16）及其有效继承链 r2/r4/r5/r6/r7/r8/r14/r15、二审 r14、D019、fill.json、rule-table.md、m02-tree.txt、现盘 `src/server/library/renamer.js` 与 `tests/integration/library/renamer.test.js`。全部读取经 PowerShell `[System.IO.File]::ReadAllBytes` / `ReadAllLines` / `ReadAllText` / `Get-FileHash -Algorithm SHA256`；控制台中文乱码不作判据，判据一律为文件读入 + 行号 + 正则计数。

审核会话：本席独立只读会话（单会话，未调用外部审核会话、未创建子代理、未读取 `.codebuddy-accounts` 历史会话）。未采信作者自报或旧 PASS；所有逐字引文、坐标、计数、拼接与覆盖结论均由本席独立重算。

## §0 绑定实测表

任务枚举 17 项，本席逐项实算，全部 MATCH，未触发 STOP/BLOCKED。

| # | 文件 | 期望字节 | 实算字节 | 期望 SHA256 | 实算 SHA256 | 结果 |
|---:|---|---:|---:|---|---|---|
| 1 | `artifacts/B03/remediation-plan-m02-r16.md` | 27786 | 27786 | `EE702E3FF94408D05DA8A06C2A1455ECA79097536DFE40BEA941B28269FE077B` | `EE702E3FF94408D05DA8A06C2A1455ECA79097536DFE40BEA941B28269FE077B` | MATCH |
| 2 | `artifacts/B03/remediation-plan-m02-r15.md` | 21154 | 21154 | `94238467AE692194812FF3ED4C7ACE5BF4F8658B9F8653AB68F7DC800550C668` | `94238467AE692194812FF3ED4C7ACE5BF4F8658B9F8653AB68F7DC800550C668` | MATCH |
| 3 | `artifacts/B03/remediation-plan-m02-first-review-r15.md` | 34749 | 34749 | `D9507DB0FCAF2DD181C3F7F4D32937A8014154D002C10398EE273DB859DF62E4` | `D9507DB0FCAF2DD181C3F7F4D32937A8014154D002C10398EE273DB859DF62E4` | MATCH |
| 4 | `artifacts/B03/remediation-plan-m02-second-review-r14.md` | 37742 | 37742 | `CE6559943295E22F8C954C4A7185889B744CDBBD260C2BCD8D3E0F314171DC21` | `CE6559943295E22F8C954C4A7185889B744CDBBD260C2BCD8D3E0F314171DC21` | MATCH |
| 5 | `artifacts/B03/remediation-plan-m02-r14.md` | 7265 | 7265 | `7A71A4B240DC7D1DE5829D185D56DF7BA845634C0920B94010C92AEC25EDD7D7` | `7A71A4B240DC7D1DE5829D185D56DF7BA845634C0920B94010C92AEC25EDD7D7` | MATCH |
| 6 | `artifacts/B03/remediation-plan-m02-r8.md` | 18367 | 18367 | `31F6BACE1981AFF576960938C22A33EC29171302964EC328117A90CE8B1AADB6` | `31F6BACE1981AFF576960938C22A33EC29171302964EC328117A90CE8B1AADB6` | MATCH |
| 7 | `artifacts/B03/remediation-plan-m02-r7.md` | 26870 | 26870 | `D5F5F7EF41E6DD49ACB784F56C168FE152FB5978D48981BD082D5DDB804CD01D` | `D5F5F7EF41E6DD49ACB784F56C168FE152FB5978D48981BD082D5DDB804CD01D` | MATCH |
| 8 | `artifacts/B03/remediation-plan-m02-r6.md` | 61191 | 61191 | `0C26B2779ABAA4A7206F5408225269C91C314741B508D6E45737BB57D00755BE` | `0C26B2779ABAA4A7206F5408225269C91C314741B508D6E45737BB57D00755BE` | MATCH |
| 9 | `artifacts/B03/remediation-plan-m02-r5.md` | 53671 | 53671 | `AFA33DC23D0A2DA26A52BB010E7E78A0D3AF7C91174D5371751A92DAF23DE2C6` | `AFA33DC23D0A2DA26A52BB010E7E78A0D3AF7C91174D5371751A92DAF23DE2C6` | MATCH |
| 10 | `artifacts/B03/remediation-plan-m02-r4.md` | 65433 | 65433 | `85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687` | `85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687` | MATCH |
| 11 | `artifacts/B03/remediation-plan-m02-r2.md` | 84066 | 84066 | `4BE84C525DF2695BC7EDF7131F8E69FB99F3B9FC9CFE1F9BE81B134A9F0CE7C5` | `4BE84C525DF2695BC7EDF7131F8E69FB99F3B9FC9CFE1F9BE81B134A9F0CE7C5` | MATCH |
| 12 | `src/server/library/renamer.js` | 9334 | 9334 | `609BADD3E3E7CD499D89D5E20725DF12FCF143A5C0478216C8C3DD49FBEC3268` | `609BADD3E3E7CD499D89D5E20725DF12FCF143A5C0478216C8C3DD49FBEC3268` | MATCH |
| 13 | `tests/integration/library/renamer.test.js` | 11470 | 11470 | `295DBF256BEC5D861F8DEB06002C4EEDDE131080AABF9B776D5544B1024B1531` | `295DBF256BEC5D861F8DEB06002C4EEDDE131080AABF9B776D5544B1024B1531` | MATCH |
| 14 | `artifacts/requirements/R275-GRILL-D019.md` | 8171 | 8171 | `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697` | `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697` | MATCH |
| 15 | `artifacts/B03/fill.json` | 194675 | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | MATCH |
| 16 | `artifacts/B03/rule-table.md` | 363663 | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | MATCH |
| 17 | `artifacts/B03/candidates/m02-tree.txt` | 6159 | 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | MATCH |

候选元数据：r16 实算 27786 B、363 行、CR=0、UTF-8 无 BOM（`ReadAllBytes` 前三字节 35/32/66，非 `EF BB BF`）、末字节 LF。r16 §0.2 自绑 15 项（未含 r2 与自身）；本席另按任务枚举复算 r2（84066 B / `4BE84C…E7C5`）与 r16 自身，均 MATCH。r16:311 引用「r2 §6」但未在 §0.2 绑定 r2，属绑定范围说明，见 N-11。

## §1 结论

**FIRST_REVIEW_PASS**

B-01—B-05 五项阻断均已按上一轮 §3 的「最小闭合」逐条闭合；未发现新增阻断。残留 N-01—N-11 只登记，不构成本轮阻断。按 r16 落笔，片段可直接写入 `renamer.js:178—199`（拼接后 `node --check` 通过），测试可直接追加（符号/签名实核），§4 表单表合计与 20 个数据行一致。

本报告不宣布最终交付 PASS；只有一审 PASS 且候选一致才可由主控提交二审。

## §2 B-01—B-05 逐项闭合裁决

### 2.1 B-01 §4 落笔表漏列新增行与注释行，且另立第二套计数 —— PASS

**事实与证据。**

- r16:304—323 共 20 个数据行；逐行取第 5 列精确计数：`替换` 17 行、`新增` 3 行，17+3=20。r16:327 唯一合计句为「合计：替换 17 行 + 新增 3 行 = 20 处。」实数与表行数一致。
- 两行新增已入表：r16:319 `| \`const allGroups = new Set();\` | 本版 §1.1 改后逐字（§2.1 片段内新增行） | SR14-B02 | 新增 |`；r16:320 `| \`allGroups.add(group);\` | 本版 §1.1 改后逐字（§2.1 片段内新增行） | SR14-B02 | 新增 |`。
- r4:349 已入表：r16:321 `| r4:349 | 本版 §1.1 改后整行（注释坐标改为 \`renamer.js:195—199\`） | SR14-B02 | 替换 |`。
- r4:329 / r4:348 确为恢复原文（内容层）：
  - `r16:58` 整行等于 `'r4:329:' + r4:329`（`-ceq` True，长度 112 = 112）；`r16:91` 去前导空格后与 r4:329 逐字相等（True）；前导空格 8 vs 4。
  - `r16:59` 去前缀后与 r4:348 逐字相等（True）；`r16:92` 去前导空格后相等（True）；前导空格 6 vs 0。
  - 注释文本（含「顶层组即 r2 :178—180 预置的推广（含孤立 .rot，影子在 filePlan 入口折算）」）逐字一致。
  - r16:325 明写「r4:329、r4:348 两行恢复为 r4 原文……因恢复而不进本表；……前导空格随落笔层级对齐，不单独登记。」前导空格差异属已声明口径，见 N-07。
- r4:349 只改坐标：`r16:85` 去前导空格后等于 r4:349 以 `r2 :195—199 → renamer.js:195—199` 替换后的文本（True），其余逐字不变。
- r15:145 的「改动仅三处」已从有效文本删除：r16:69—73 给出整段改后文本，改为「按 §4 表」；该短语仅出现在 r16:64 的「改前引文」中。全文「20 处」1 次、「17 行」1 次（均在 r16:327），无第二套变更总数；「15 行」2 次（r16:300、335）均指 r15 §4 表原有 15 行这一**子集事实**，不是另一份总数。

**判据：** 第 5 项（同一事实不得多处重复表示）与第 1 项（可验证/可机械落笔）。表已覆盖实际改动，计数单一。

**裁决：PASS。**

### 2.2 B-02 §2.2 代码块不是可直接替换 178—192 的连续段 —— PASS

**事实与证据。**

- §2.1 是单一连续 `js` 片段（r16:200—249，代码行 201—248），无省略号、无分段占位。
- 四行逐字命中且各 1 次：`    const allMoves = [];`（r16:215）、`    const relUpdates = [];`（r16:216）、`    try {`（r16:217）、`      moveAll(fsOps, allMoves);`（r16:239）。
- 片段止于 199 行 `}`：r16:248 为 `      }`（长度 7），与现盘 `renamer.js:199` 逐字相等（长度 7）。
- `repo.transaction` 段不进片段：r16:201—248 内 `repo.transaction` 命中 0；r16:258 明写「200 起 `repo.transaction(() => {` 段（至 213 `} catch` 回退）→ 不进片段，逐字保留」。
- 缩进自洽：函数体 4、`try` 体内 6、更深 8/10/12；逐行实测：202—203=4、204—205=6、206—208=8、209=10、210—211=8、212—213=6、214—217=4、218—219=6、220—222=8、223—226=10、227—229=12、230=10、231=8、232—235=6、236—237=8、238—241=6、242—244=8、245=10、246—247=8、248=6。
- 拼接实测：取 `renamer.js:1—177` + r16:201—248 + `renamer.js:200—222`，写入系统临时目录（`$env:TEMP`，248 行 / 11622 B），`node --check` 退出码 0，随后删除临时文件。片段与现盘 200 起的 `repo.transaction` / `catch` 拼接后语法完整。
- `try` 无 `catch` 的原因成立：被替换区间是 178—199；`try {` 的 `catch` 在现盘 208 行，位于 200—213 保留段内。片段是「区间替换」而非独立函数，故片段内不出现 `catch` 是正确的；`node --check` 已证明拼接后 `try` 有配对 `catch`。
- 坐标：r16:110 标题、r16:201 片段首行、r16:240 源清理注释均用 `renamer.js:` 前缀；r16:259 声明「片段内坐标一律用 `renamer.js:` 前缀」。`r2 :178—180` 仅剩 r16:211 恢复的 r4:329 行尾注释一处，见 N-01。
- 死存储：片段内 `taken` 仅作为 `filePlan` 的实参键名出现（r16:225 `taken: takenFor(group)`），无裸变量 `taken`；原 178—180 的 `const taken` 已被 `groupTaken`/`takenFor` 取代。

**判据：** 第 1 项（可施工）与第 4 项（不写死存储）。片段可直接落笔，拼接后语法通过。

**裁决：PASS。**

### 2.3 B-03 测试文件不存在、断言符号不可用 —— PASS

**事实与证据。**

- 落点文件存在：`tests/integration/library/renamer.test.js`，11470 B / 226 行，绑定 SHA256 一致。
- 符号可用性（逐项实核）：
  - `libraryRoot`、`services`：由 `_fixture.js:32—53` 的 `libraryFixture(t)` 返回，既有测试 r15 之前已在用（如 `renamer.test.js:18`）。
  - `fs`、`path`：`renamer.test.js:5—6` 已 `import`。
  - `makeFolder`：`renamer.test.js:7` 已从 `_fixture.js` 导入；定义在 `_fixture.js:76`。
  - `A`、`C`：`renamer.test.js:9—11` 模块级 `Buffer` 常量，测试作用域可见。
  - `foldersBefore`：r16:281 本地 `const`，合并前取值。
- `services.repo.listFolders()` 属实：`src/server/library/repository.js:59—61` 返回 `all('SELECT artist_id, rel_path FROM artist_folder ORDER BY artist_id')`，是数组；`renamer.test.js:26` 已在用 `listFolders()[0].artist_id`。
- `mergeArtistFolders` 签名属实：`renamer.js:167` `function mergeArtistFolders({ artistId, sourceFolders, standardName, oldNames = [] })`；r16:282—287 传入四键，齐全。
- 断言为可观察结果：`fs.existsSync(path.join(libraryRoot, '标准名', 'empty')) === true` 是文件系统可观察结果；`services.repo.listFolders().length === foldersBefore` 是 DB 可观察结果。
- 测试路径推演（按 r16 §2.1 片段 + r4 §2.2 的 `groupNames` / r4 §1 的 `filePlan` 形态）：`旧名` 含 `144510338 p0 旧名.jpg` 与空目录 `empty`；`旧名_副本` 含 png；`groupNames(旧名)=['', 'empty']`，`groupNames(旧名_副本)=['']`；`allGroups=['', 'empty']`；步序一建 `标准名/empty`；`moveAll` 只移两张图（`filePlan` 过滤 `isFile()`，空目录不进 plan）；源清理删 `旧名/empty`、`旧名`、`旧名_副本`；`repo.transaction` 只更新 `旧名` 的 folder 行与已扫描 jpg 的 file 行；`listFolders()` 仍为 1。断言成立。
- 「通过前置」已写明：r16:296「通过前置是 §2.2 片段已落笔。」——已写，但节号指向 §2.2（逐段对应），片段实际在 §2.1，见 N-02；不影响文件/符号/断言的可执行性。

**判据：** 第 1 项（可验证）与「不新建测试文件、不改测试框架」自设条件。落点、符号、签名、断言均成立。

**裁决：PASS。**

### 2.4 B-04 / B-05 r7:49 与 r4:407 的相反约束 —— PASS

**事实与证据。**

- r7:49 改后整行可直接替换：`r16:171` 与「r7:49 去掉 `L107、`、在第三列加 `**除 r6:107 本行外，保留（逐字）**`、在第四列加 `除 r6:107 本行外，`」的机械替换结果逐字相等（`-ceq` True）。该行只改「L107」的保留范围，其余列文本不变。
- r4:407 改后整行可直接替换：`r16:189` 与「r4:407 删除 `（仅当有文件落组）`」的机械替换结果逐字相等（`-ceq` True）。该行只删该括注，其余逐字不变。
- r7:204 / r14:79 未被改坏：r16:174「前两处文本逐字不动」、r16:335「r7:204 / r14:79 的收窄文本逐字不动」；§4 表 r16:316—317 仍为「r15 限定」的同一收窄。r14:79 在档原文为 `- 代码形态、5 处 \`[选择]\`、断言语义、seq 覆盖逐字不动`（33 B），r16 未改该行。
- §4 表已登记 r7:49（r16:322）与 r4:407（r16:323），性质均为「替换」；三处收窄（r7:204 / r14:79 / r7:49）与守卫行定稿同向。
- 表内对 r14:79 的引文「代码形态零改动」不是 r14:79 的原文（原文含「5 处 `[选择]`、断言语义、seq 覆盖」），见 N-03；但替换文本在 r15:70 有明确出处，且 r16 未改 r14:79 本身，故不构成 B-04 未闭合。

**判据：** 第 3 项（同一规则一个权威）与第 5 项（不得并存相反表示）。r7:49 / r4:407 的相反约束已由整行替换收窄。

**裁决：PASS。**

## §3 是否引入新问题（第 5 项）—— PASS

**逐项核查。**

- 新公开面：无。`groupTaken` / `takenFor` / `allGroups` 均为 `mergeArtistFolders` 内局部；`renamer.js` 的导出面（`createRenamer` 返回的四项）未变。
- 新文件：产品代码 0 新增文件；r16 本身是方案 delta，不是产品补丁层。测试只向既有 `tests/integration/library/renamer.test.js` 追加一条 `test(...)`，不新建文件。
- 兼容层 / 旁路 / 后置迁移：无。步序一取代 r4:347 的 per-move `mkdirSync`，不是在其上叠加第二套建目录；`takenFor` 取代 `taken` 预置，不是并行保留两套命名空间。
- 不可达分支：`if (group === '') continue;`（r16:236）可达——`groupNames` 恒返回 `''`，该分支跳过 `targetDir` 自身的 `mkdir`；`takenFor` 的 `if (!s)` 与 `if (fsOps.existsSync(d))` 均可达（非空组在规划期尚未建目录时 `existsSync` 为 false，已存在时为 true）。
- 对已保证不变量的重复校验：未发现新增。`takenFor('')` 的 `existsSync(targetDir)` 在规划期恒真，但 `takenFor` 是对所有组通用的单一函数，非空组的同名分支可真可假；不构成「为已保证不变量新加校验」的独立分支（N-10）。
- 死存储：`taken` 已无裸引用（仅 `taken: takenFor(group)` 键名）；`groupTaken`、`allGroups`、`allMoves`、`relUpdates` 均有读写。
- 两套计数：全文唯一总数在 r16:327（17+3=20）；「15 行」是 r15 表原有行数的子集事实；「三处收窄」是子集描述，不是第二份总数。
- 同一事实多处相反表示：有效文本内未见未限定的相反约束；r6:334 / r6:70 的历史「逐字不动」仍物理存在但已由 r16:329 的收口声明限定（N-08）；r16:333「不改 r6:107 守卫行」与表行 r16:312「r6:107 替换」的措辞张力见 N-04。

**判据：** 第 3、4、5 项。未发现新的阻断级结构问题。

**裁决：PASS。**

## §4 五项表态表

判据原文（照抄）：

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

| 判据 | 独立核查 | 裁决 |
|---|---|---|
| 1. 功能完整 | B-01—B-05 全闭合；§2.1 片段实现 D019:42（仅一侧空组保留）与 D019:36（不建图库记录、不进 `relUpdates`）；§3 断言可观察；fill.json 196/196「未实现」、seq 565—593 29/29「未实现」；三项校验 PASS。测试的 folder 行数断言对 D019:36 只是部分覆盖（N-06），但主断言 `标准名/empty` 有效。 | PASS |
| 2. 模块化 | 修法全在 `renamer.js` 既有 `mergeArtistFolders` 职责内；测试在既有集成测试文件；无新模块、无新公开面、无 `identity→library` 反向依赖；片段用注入 `fsOps`/`path`，领域可脱离 UI。 | PASS |
| 3. 禁止补丁套补丁 | 组枚举 `groupNames`、命名分配 `filePlan`+`takenFor`、建组步序一、移动 `moveAll`、回退 catch 各一处权威；无覆写/旁路/兼容层/后置迁移；§4 单表收口。r16 为方案 delta，不是产品补丁文件。 | PASS |
| 4. 禁止给不存在的东西加判定、校验 | 无新公开面；`taken` 死存储已消除；`group !== ''` / `group === '' continue` 为真实顶层分流；`takenFor` 的 `existsSync` 在规划期非恒定；无「以后可能」回退。 | PASS |
| 5. 必须留下良好的修改空间 | 单一 §4 表 + 唯一合计句；组形态落实只在步序一一处；片段只动 `renamer.js:178—199`，测试只追加一条。r5:51 / r7:204 / r14:79 三行仍为释义（N-05），属文档可读性，不构成产品代码的第二权威或重复表示。 | PASS |

五项同时成立，整体可判 PASS；残留 N-01—N-11 只登记，不阻断。

## §5 覆盖与受保护判定 —— PASS

- `fill.json` 194675 B / `3163FAE6…19DB`：`rows` 键数 196；196 行 `status` 全为「未实现」；seq 565—593 共 29 键齐全，29 行 `status` 全为「未实现」；无判定字段改动。
- `rule-table.md` 363663 B / `FD68AC04…8253`、`m02-tree.txt` 6159 B / `E4A09249…DEFB`、D019 8171 B / `132D157B…3697`：均与任务绑定值相等，零改动。
- 三项只读校验实跑（脚本先经 `Select-String` 确认无 `writeFile` / `appendFile` / `createWriteStream` / `rmSync` / `unlink` / `mkdirSync`）：
  - `node tools/verify-batch-plan.mjs` → 末行 `PASS V1–V7`，退出码 0。
  - `node tools/verify-schedule.mjs` → 末行 `PASS SCHEDULE（55 项 / 1120 条）`，退出码 0。
  - `node tools/verify-batch-table.mjs B03` → `PASS BATCH-TABLE B03`，`统计：未实现 196`，退出码 0。
- N-13—N-16、L382 行内加注、§0.3 新增行仍在 §4 表：r16:304、308、309、310（N-13 四行）、305—306（N-14 两行）、307（N-16）、311（L382）、318（§0.3 覆盖表新增行）。
- D019 原文未改一字；`src/`、`tests/`、`ledger/`、`tools/` 零改动（绑定哈希一致）。

## §6 开工判定 —— PASS（代码落笔）

- §4 表机械重建：20 行中 15 行可直接取到逐字改后行（L57/L169/L334/L362/L383/L384/L424/L382/r6:107/§0.3 新增行/两行 `allGroups`/r4:349/r7:49/r4:407）；r4:346 / r4:347 指向 r15 §2.2 的「改后落实块」（与 §2.1 片段同源，块粒度见 N-05）；r5:51 / r7:204 / r14:79 为「r15 限定」释义，需回 r15 §1.4 / §2.4 取词（N-05）。代码落笔不依赖这三行的逐字文本。
- 片段直接写入 `renamer.js:178—199`：拼接后 `node --check` 退出码 0；片段与 200 起的 `repo.transaction` / `catch` 边界吻合；`try` 的 `catch` 在保留段 208 行。
- 测试直接追加：`libraryRoot` / `services` / `fs` / `path` / `makeFolder` / `A` / `C` / `foldersBefore` 均在作用域；`listFolders()` 与 `mergeArtistFolders` 签名实核属实；断言为可观察结果。
- 结论：编码席可按 §2.1 片段 + §3 测试直接落笔，无需为代码猜测；合并稿三行声明的逐字化是文档完善项（N-05），不是代码开工阻断。

## §7 非阻断项（只登记，不要求本轮整改）

| 编号 | 事实与位置 | 定性 |
|---|---|---|
| N-01 | r16:211（及 r16:91）恢复的 r4:329 行尾注释仍写「顶层组即 r2 :178—180 预置的推广」；r16:259 称「片段内坐标一律用 `renamer.js:` 前缀」，与该注释不一致。r2 物理 178—180 是 `parseImageName`，`renamer.js:178—180` 才是 `taken` 预置。 | 坐标标签残留；注释为 B-01 要求恢复的 r4 原文，不影响拼接坐标。若要彻底统一，可改为 `renamer.js:178—180`，但将不再与 r4:329 逐字相同。 |
| N-02 | r16:296「通过前置是 §2.2 片段已落笔」；片段实际在 §2.1（r16:196），§2.2 是「逐段对应」（r16:251）。r16:44「§2.2 代码形态」同源。 | 节号误指；按 §2.1 读取即可。 |
| N-03 | r16:317 将 r14:79 引作「代码形态零改动」；r14:79 在档原文为 `- 代码形态、5 处 \`[选择]\`、断言语义、seq 覆盖逐字不动`（33 B），无「零改动」字样。替换文本见 r15:70。 | 表内「来源」列引文不精确；r14:79 本身未被改坏。 |
| N-04 | r16:333「不改 r6:107 守卫行」与 r16:312「r6:107 … 替换」措辞相反。其本意应是「不改 r15 §1.2 已定稿的守卫行」，§4 表为唯一权威。 | 措辞张力；建议改为「不改 r15 §1.2 守卫行定稿」，避免与表行对读时误解。 |
| N-05 | r16:315—317（r5:51 / r7:204 / r14:79）仍为「r15 限定」释义，未给整行改后文本；r7:204 的历史括注去留未逐字定；r16:313—314（r4:346 / r4:347）指向「r15 §2.2 改后落实块」，块粒度与单行粒度未拆开。 | 合并稿机械重建的文档缺口；代码片段/测试不受影响，编码席需回 r15 §1.4 / §2.4 / §2.2 取词。 |
| N-06 | r16:291 的 `services.repo.listFolders().length` 断言只覆盖 `artist_folder` 行数；该表没有子目录行，故不能单独证明 D019:36「子目录本身不产生图库记录」（只能证明未新增 folder 行）。主断言 `标准名/empty` 有效。 | 覆盖偏弱；若要直接验证 D019:36，可另查 `listFiles(artistId)` 或 `rel_path` 不含 `empty`。 |
| N-07 | r4:329 / r4:348「恢复原文」在内容层成立（去前导空格逐字相等 True），但前导空格 4→8、0→6；r16:325 已声明「前导空格随落笔层级对齐，不单独登记」。 | 已声明口径；记录在案，不判阻断。 |
| N-08 | r6:334 仍称「r5 L51 / L211 … 逐字不动」、r6:70 仍称「r5 L51（R4-03/R4-04 合并形态不变）」；r16:329 声明旧约束不再并行生效，但这两行物理仍在且未入 §4 表。 | 沿袭上一轮 N-08 的历史注记；不构成独立施工阻断，建议随 r5:51 行注明「仅指 SR14-B02 修订前状态」。 |
| N-09 | 步序一 `if (group === '') continue;` 可达但冗余：`mkdirSync(targetDir, { recursive: true })` 本身幂等。 | 沿袭上一轮 N-06；分支可达，不判第 4 项违规，可保留可读性说明。 |
| N-10 | `takenFor('')` 的 `existsSync(targetDir)` 在规划期恒真（targetDir 已在 176—177 建出）；但 `takenFor` 对所有组通用，非空组同名分支可真可假。 | 非新增不可达分支；记录边界即可。 |
| N-11 | r16 §0.2 自绑 15 项，未含 r2 与自身；r16:311 引用「r2 §6」。任务绑定 17 项含 r2，本席已复算 r2 为 84066 B / `4BE84C…E7C5`，MATCH。 | 绑定范围说明；不影响候选内容判定。 |

## §8 只读声明

- 本轮唯一创建文件为 `artifacts/B03/remediation-plan-m02-first-review-r16.md`；写前经 `[System.IO.File]::Exists` 确认不存在，使用 Write 新建，未覆盖任何既有文件。
- 未修改 `src/`、`tests/`、`ledger/`、`_intake/`、`tools/`、`sources/`、`artifacts/B03/` 下任何既有文件；未创建合并稿、产品代码、测试目录或附属报告。
- 拼接探针只写入系统临时目录（`$env:TEMP`）一个 248 行 / 11622 B 的 `.mjs`，`node --check` 后立即删除；未在仓库内写临时文件。
- 三项项目校验先经 `Select-String` 确认无写入调用后执行；未运行会写真实临时目录的全量 `npm test`，未接 UI、DB、网络、生产实例。
- 未读取 tag `pre-redo-2026-11-03`、旧工程、旧补丁链或 `.codebuddy-accounts` 历史会话；未调用外部审核会话、未创建子代理。
- 未采信作者自报或旧 PASS；所有绑定值、行号、逐字引文、计数、拼接与覆盖结论均由本席独立重算；控制台中文乱码不作为判据。
- 本报告不宣布最终交付 PASS；只有一审 PASS 且候选一致才可由主控提交二审。

## §9 报告字节与 SHA256

完整文件字节数：见交付消息（落盘后 `Get-FileHash -Algorithm SHA256` 实算）。编码 UTF-8 无 BOM，LF，CR=0。

整文件 SHA256 随交付消息给出；不把前缀指纹冒称整文件指纹，也不把含哈希字段的整文件值嵌入自身。

报告指纹（不含本行及其前的 LF）：25788 B / SHA256 = 432AD26578AFDC4B2E14D4373726E14E43306EF8094BD9F078541D26C9C8FA14
