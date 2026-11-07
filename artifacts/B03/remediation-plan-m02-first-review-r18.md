# B03 / M02 整改施工方案 r18 —— 非 GPT 独立一审报告（FR18）

**结论：FIRST_REVIEW_FAIL**

- 来源执行助手：ID 5（账号 `custom:workbuddy-intl2`，模型 `deepseek-v4.1-flash-sg`）
- 审核助手：WB国际2 DS 0.11 一审审核（同账号同模型，独立只读会话，未复用作者/主控会话）
- 审核会话 ID：`01a1ae9e-ac4a-71c2-89b7-435a3fea01b2`
- 审核对象：`artifacts/B03/remediation-plan-m02-r18.md`（39125 B / `FD91CBAD8AED2E3D43FA32E963ED6772CC97E634DE3CDDF8456BB65C011B4B38`）
- 审核方式：机械抽取 §1/§2 代码块 → 写入 `D:\tmp\r18-extracted\` → 与现盘行级 diff → 临时镜像 `D:\tmp\r18-mirror\` 内 `node --check` + `node --test`（真跑）→ 独立探针复算两个功能缺陷
- 审核边界：只读仓库；唯一写入为本报告。临时工作全部在 `D:\tmp\`，验后删除。未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链、历史会话；未接 UI/DB/网络/生产实例。
- 未核验项：浏览器端 UI 行为、网络请求、全仓测试（按派单只跑 `renamer.test.js`）、Linux/macOS 平台行为（本机 Windows 10 + Node v24.21.0）。本报告不宣布最终交付 PASS；仅一审结论，待二审独立判断。

---

## 0. 绑定复核（自行实算，任一不符即 BLOCKED）

实算命令：`Get-Item.Length` + `Get-FileHash -Algorithm SHA256`，工作目录 `d:/program files/tools/codeg-YDP`。14 项全部 MATCH：

| 文件 | 字节 | SHA256 | 实算 |
|---|---:|---|---|
| `artifacts/B03/remediation-plan-m02-r18.md` | 39125 | `FD91CBAD8AED2E3D43FA32E963ED6772CC97E634DE3CDDF8456BB65C011B4B38` | MATCH |
| `artifacts/B03/remediation-plan-m02-second-review-r17.md` | 46062 | `F69635E7C2A086A92A096C92BD9A002BA521E887444F131C8A330BED0B1F6696` | MATCH |
| `artifacts/B03/remediation-plan-m02-first-review-r17.md` | 30463 | `9627FA7B681FB53E2CC5C0CA4B113446FFBD7D791115D21056A2F324F5792142` | MATCH |
| `artifacts/B03/remediation-plan-m02-r17.md` | 30072 | `1721ACED59D9EB3379DA0818D6E0FB8511EC569F57E3FF5678AD755C5B5B4880` | MATCH |
| `artifacts/B03/remediation-plan-m02-r16.md` | 27786 | `EE702E3FF94408D05DA8A06C2A1455ECA79097536DFE40BEA941B28269FE077B` | MATCH |
| `artifacts/B03/remediation-plan-m02-r15.md` | 21154 | `94238467AE692194812FF3ED4C7ACE5BF4F8658B9F8653AB68F7DC800550C668` | MATCH |
| `artifacts/B03/remediation-plan-m02-r4.md` | 65433 | `85A4633D0425B1534F0498D0F277B2FC05B4184AB6B5410C2CAC108EDCBFE687` | MATCH |
| `src/server/library/renamer.js` | 9334 | `609BADD3E3E7CD499D89D5E20725DF12FCF143A5C0478216C8C3DD49FBEC3268` | MATCH |
| `tests/integration/library/renamer.test.js` | 11470 | `295DBF256BEC5D861F8DEB06002C4EEDDE131080AABF9B776D5544B1024B1531` | MATCH |
| `tests/integration/library/_fixture.js` | 3543 | `7A43B29823E46A6B4278B1DCF140807B181B22C6ECDA2A072DE78DAA20E326F3` | MATCH |
| `artifacts/requirements/R275-GRILL-D019.md` | 8171 | `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697` | MATCH |
| `artifacts/B03/fill.json` | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | MATCH |
| `artifacts/B03/rule-table.md` | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | MATCH |
| `artifacts/B03/candidates/m02-tree.txt` | 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | MATCH |

r18 自身结构实算：39125 B / 660 行 / BOM=False / CR=0；§6.3 内嵌正文 SHA256 `AE47DECB…EBC7` 经实算 MATCH（自首字节至 `### 6.3` 标题前，38796 B）。

---

## 1. 重建保真（A 文件）—— PASS

机械抽取：r18 第 55 行为 ` ```js `、第 304 行为 ` ``` `，取第 56—303 行（248 行）写入 `D:\tmp\r18-extracted\renamer.js`。

- 抽取结果：11374 B / 248 行 / SHA256 `2EC416FBD6DBF225EDF738AA9B5EC5514FF94D18EDCD810AE50C82E6AA813F64`，与 r18 §6.2 第 1 项自报完全一致。
- 与现盘 `renamer.js`（222 行）行级 diff：**仅 1 个 hunk**，`@@ -176,24 +176,50 @@`；差异区段为现盘 **178—199**（22 行）→ 改后 **178—225**（48 行），净 +26 行；改后总行数 **248**。
- 前缀 1—177 行逐字相同 = True；后缀 现盘 200—222 == 改后 226—248 逐字相同 = True。
- 零上下文 diff 的改动块：`-178,3 +178,14`（`const taken` 三行 → `groupTaken`/`takenFor`）、`+195`（`allGroups` 声明）、`-185`（删 `if (folder === targetName) continue;`）、`-187,4 +198,10`（规划循环）、`+210,6`（步序一建组）、`-194 +217`（源清理注释）、`+221,3`（源空子目录删除）。
- 结论：差异**只落在** `mergeArtistFolders` 的移动规划/合并段，其余行（含注释、空行、分号、引号、缩进）逐字相同。**PASS**。

---

## 2. 重建保真（B 文件）—— PASS（附计数口径提示）

机械抽取：r18 第 313 行为 ` ```js `、第 561 行为 ` ``` `，取第 314—560 行（247 行）写入 `D:\tmp\r18-extracted\renamer.test.js`。

- 抽取结果：12653 B / 247 行 / SHA256 `854FED991441894E88BA5F646892D2C41C3396E6A4661DCE6E0B5FECD4682BD7`。
- 与现盘 `renamer.test.js` 行级 diff：**仅 1 个 hunk**，`@@ -225,0 +226,22 @@`，即在文件末尾插入 **22 行**（1 行空行 + 21 行 `test(...)` 块），删除 **0 行**；现盘全部 225 个内容行逐字保留。
- 结论：新增块以外零差异。**PASS**。
- 计数口径提示（非阻断 N-01）：r18 §2 写「现盘 226 行」，实测现盘为 **225 个内容行**（按 `\n` split 含末尾空串为 226 段）。不影响内容保真。

---

## 3. 语法与真实执行 —— FAIL

镜像构成：复制仓库 `src/`、`tests/`、`package.json`（`"type": "module"`）到 `D:\tmp\r18-mirror\`，再用 §1/§2 抽取文件覆盖同名文件。实际命令：

```text
node --check D:\tmp\r18-mirror\src\server\library\renamer.js
node --check D:\tmp\r18-mirror\tests\integration\library\renamer.test.js
cd D:\tmp\r18-mirror
node --test tests/integration/library/renamer.test.js
```

- `node --check`：两个文件均 **exit 0**，stdout/stderr 为空（未定义标识符不是语法错误，故 `--check` 不能替代运行）。
- `node --test` 汇总（原始日志 `D:\tmp\node-test-r18.log`）：

```text
ℹ tests 9
ℹ suites 0
ℹ pass 7
ℹ fail 2
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 635.121
```

- 失败 1：`565 同一画师多文件夹可安全合并…`，`renamer.test.js:43` `assert.equal(r.ok, true)` → `false !== true`。
- 失败 2：`565 仅一侧存在的空子目录在合并后原样保留（D019:42）`，`renamer.test.js:241` `assert.strictEqual(fs.existsSync(...'empty'), true)` → `false !== true`。
- 新增用例判定：**FAIL**，属「实现未落地」，不是断言写错。直接原因：§1 第 254 行调用 `groupNames(...)`，该函数在 §1 全文及整个 `src/` 中**没有定义、没有 import**；合并函数在进入任何文件操作前即抛 `ReferenceError`，被自身 `catch` 吞成 `{ok:false}`。断言本身（`New/empty` 存在、folder 记录数不变、rel_path 不含 empty）在正确实现下成立。
- 回归判定：原有 8 个用例中 **7 通过、1 失败**（565 合并）。失败原因同上，属回归阻断。
- 另记：`565 合并失败或中断…` 在候选中「通过」是**假阳性**——它只断言 `r.ok === false` 与哈希不变，当前 `r.ok` 因 `ReferenceError` 而为 false，并未验证注入的 `renameSync` 失败路径（见 N-07）。
- 诊断补充（非正式运行，明确标注）：在镜像副本中补上最小 `groupNames`/`rel` 后重跑，结果为 **tests 9 / pass 8 / fail 1**，唯一失败仍是 D019:42 用例（第 241 行）。这说明除缺失符号外，§1 还有第二层实现缺陷（见 §5 与 B-02）。

---

## 4. 两个功能缺陷是否真消 —— 均未闭合

### 4.1 N17_GUARD

静态探针（从 §1 抽取文件直接取行，JSON 输出）：

```json
{
  "probe": "N17_GUARD",
  "file": "D:/tmp/r18-extracted/renamer.js",
  "guardStartLine": 213,
  "guardLines": [
    { "line": 213, "text": "      for (const group of allGroups) {" },
    { "line": 214, "text": "        if (group === '') continue;                           // 顶层＝targetDir，已存在（真实顶层分流）" },
    { "line": 215, "text": "        fsOps.mkdirSync(path.join(targetDir, group), { recursive: true });" },
    { "line": 216, "text": "      }" }
  ],
  "guardForm": "negated-continue (if (group === '') continue; then mkdirSync)",
  "alwaysFalseExistsOnDstGroup": false,
  "existsSyncInGuardBlock": false,
  "groupNamesDefined": false,
  "relDefined": false,
  "reachable": false,
  "unreachableReason": "ReferenceError: groupNames is not defined (first use at line 199)"
}
```

判定：守卫的**形态**正确（`if (group === '') continue;` 后单次 `mkdirSync`，等价于 `if (group !== '')`），且**没有**恒假 `existsSync(dstGroup)` 残留。但该循环在当前候选中**不可达**（`groupNames` 先抛错），因此「N17_GUARD 已消除」不能成立——静态形态对，运行时是死代码。

### 4.2 D019_EMPTY_SUBDIR

候选原样探针（`A/empty` 仅一侧存在，`A`/`B` 各一图，`New` 不存在）：

```json
{
  "result": { "ok": false, "moved": 0, "error": "groupNames is not defined" },
  "newEmptyExists": false,
  "newExists": false,
  "srcAExists": true,
  "srcBExists": true,
  "tree": [
    { "rel": "A", "type": "dir" },
    { "rel": "A/144510338 p0 A.jpg", "type": "file" },
    { "rel": "A/empty", "type": "dir" },
    { "rel": "B", "type": "dir" },
    { "rel": "B/160000000 p1 B.jpg", "type": "file" }
  ],
  "repoFolderRecords": 0,
  "repoFileRecords": 0
}
```

补齐 helpers 后的诊断探针（同一输入）：

```json
{
  "probe": "D019_EMPTY_SUBDIR_WITH_HELPERS",
  "result": { "ok": false, "moved": 0, "error": "EPERM: operation not permitted, rename '...\\A\\empty' -> '...\\New\\empty'" },
  "newEmptyExists": true,
  "tree": [
    { "rel": "A", "type": "dir" },
    { "rel": "A/144510338 p0 A.jpg", "type": "file" },
    { "rel": "A/empty", "type": "dir" },
    { "rel": "B", "type": "dir" },
    { "rel": "B/160000000 p1 B.jpg", "type": "file" },
    { "rel": "New", "type": "dir" },
    { "rel": "New/empty", "type": "dir" }
  ],
  "repoFolderRecords": 0
}
```

非空子目录探针（`A/2/150385156 p0 A.jpg`、`B/2/160000000 p0 B.jpg`）：

```json
{
  "probe": "NONEMPTY_SUBDIR",
  "result": { "ok": false, "moved": 0, "error": "EPERM: operation not permitted, rename '...\\A\\2' -> '...\\New\\2'" },
  "repoFileRecords": []
}
```

判定：**未闭合**。根因不是缺 helpers 一处：顶层 `filePlan(fsOps, srcDir, ...)` 把**子目录条目当文件条目**规划（`plan.push({from:'empty', to:'empty'})`），而步序一已先建 `New/empty`，随后 `moveAll` 对已存在的目标目录执行 `renameSync`，Windows 下 EPERM；非空子目录还会整体搬迁、绕过逐文件 dedupe 与 `rel_path` 更新。`New/empty` 在失败后残留，是 `catch` 只在 `targetDir` 为空时删除的副作用，不是 D019:42 的成功保留。

---

## 5. 规则对应 —— 引文 PASS，推导 FAIL

### 5.1 D019 原文逐字（含标点）

| 规则 | r18 §3 引文 | D019 原件 | 逐字 |
|---|---|---|---|
| D019:36 | 「子目录本身不产生图库记录，也不是展示单位；只有其内文件入库。」 | `R275-GRILL-D019.md:36` 同文 | **True**（`-ceq`） |
| D019:42 | 「两画师目录合并：**按子目录名一一对应合并**（`A/2` 与 `B/2` → `New/2`；`A/old` 与 `B/old` → `New/old`）；仅一侧存在的子目录原样保留到目标画师目录。顶层文件仍并入目标画师目录顶层。」 | `R275-GRILL-D019.md:42` 同文 | **True**（`-ceq`） |

### 5.2 §1 能否推出这两条

- **D019:42：不能。** 三步（组形态枚举 → 建组 → 源清理）在代码上存在，但：① `groupNames` 未定义，三步一步也执行不到；② 即便补齐，顶层 `filePlan` 把子目录当文件搬，`moveAll` 对已建目标组目录 rename 失败；③ 仅一侧空子目录只在失败残留里出现，不是成功路径的「原样保留」。见 §4.2 的 EPERM 证据。
- **D019:36：只推出前半句。** 步序一只有 `fsOps.mkdirSync`，不写 `repo`、不进 `relUpdates`，故「子目录本身不产生图库记录」在成功路径成立；但后半句「只有其内文件入库」不在 §1 的实现面内：`scanner.js:14—18` 仍只 `filter((e) => e.isFile())` 扫顶层，探针显示 `A/2/150385156 p0 A.jpg` 扫描后**没有**文件记录（`scanUpdated` 仅 `A/144510338 p0 A.jpg`）。r18 §4 明确只改两个文件，scanner 不在内。§5 第 1 项「D019:36、D019:42 … 落地」属过宽声明（B-03）。

### 5.3 「失败路径一句」

r18 §3 称「既有 `catch` 仅在 `targetDir` 为空时删除」。核对 §1 第 235—238 行：`if (createdTarget && fsOps.existsSync(targetDir) && fsOps.readdirSync(targetDir).length === 0) { try { fsOps.rmdirSync(targetDir); } catch {…} }`——**与代码实际行为一致**：只删空的目标根，不删已建组目录。该句本身准确；但在当前候选里该路径不可达（先抛 `ReferenceError`），且失败后残留空组目录（探针已见 `New/empty`）。

---

## 6. 自述一致性（SR17-B01 直接验收）—— FAIL（窄口径）

全文机械检索 `本版` / `本方案` / `当前候选` / `唯一` / `r14`—`r17` / `r2`—`r3`，逐处对象如下：

| 行 | 原文片段 | 对象 | 判定 |
|---:|---|---|---|
| 15 | `### 0.2 本版形态声明` | r18 | 是 |
| 17 | `r18 取代 r1—r17 全部 delta（历史引文，非本版对象）` | 旧版，已标 | 合规 |
| 18 | `本版不描述「改了几处」…` | r18 | 是 |
| 19 | `…不由本版声称` | r18 | 是 |
| 20 | `本版对象为 r18…凡出现「本版」「本方案」「当前候选」均指此二者` | r18 | 是 |
| 26—32 | 绑定表列 r17/r16/r15/r14/r4 文件 | 只读核对对象 | L41 统一标「历史引文」，合规 |
| 41 | `表中文件均为本版写入前的只读核对对象（历史引文，非本版对象）；本版对象仍为 r18` | r18 | 是 |
| 45 | `全文凡写「本版」「本方案」「当前候选」的，一律指 r18…` | 规则句 | 合规 |
| 46 | `写完自行逐行搜 本版、当前、唯一…` | 检索式 | 非版本指代 |
| 51 | `…采用 r17:215—262（48 行；历史引文，非本版对象）…` | 旧版，已标 | 合规 |
| 52 | `拼接实算（本版执行…）：现盘1-177 + r17:215-262 + 现盘200-末` | r18 / 旧版 | 旧版引用由紧邻 L51 标记覆盖；「本版」指 r18 |
| 58 | `…唯一权威实现是 identity/names.js…` | 产品事实 | 非版本指代 |
| 98 / 221 / 368 | `…构造唯一名…` / `…冲突唯一名…` | 产品事实 | 非版本指代 |
| **243** | `// 顶层组即 r2 :178—180 预置的推广…` | **r2（旧版）** | **未标「历史引文」——违规** |
| **259** | `// r3:143 行逐字保留` | **r3（旧版）** | **未标「历史引文」——违规** |
| 309 | `…（r17 §3 的 D019:42 空子目录保留用例；历史引文，非本版对象）…` | 旧版，已标 | 合规 |
| 310 / 311 | `本版不新定义任何符号` / `本版不写成已验证通过` | r18 | 是 |
| 574 / 582 / 583 / 590 / 607 | `本版…` | r18 | 是 |
| **598** | `§1 拼接实算：现盘1-177 + r17:215-262 + 现盘200-末` | **r17（旧版）** | **未标「历史引文」——违规** |
| 608 / 620 / 623—625 / 629 / 638 / 639 | `搜 本版、当前、唯一` / `不指 r16/r15` | 检索式/判定语 | 非版本指代 |

- **「本版 / 当前候选 / 唯一写入文件」指向 r18 以外：0 处。** SR17-B01 的原始病灶（标题/§0.3/§5/§7 把当前对象写成 r16）已消失。
- **旧版引用未标「历史引文」：3 处**——L243（r2）、L259（r3）、L598（r17）。其中 L243/L259 位于 §1 代码块内，会随整文件覆盖**写进产品代码**；现盘 `renamer.js` 无任何 `rN` 引用，属本次新增。见 B-04。
- **变更计数句：0 处。** 搜 `处`/`替换 `/`新增 `/`落笔`/`改了`，命中均为五项原文、代码注释、测试名或检索式说明；L18 明写「本版不描述「改了几处」」；无「改了 N 处 / 替换 N 行」类表述。
- §6.2 第 3 项自称「逐行命中」，但 W1/W2/W3 三个检索词不覆盖 r2/r3/r17 引用，故 L243/L259/L598 不在其表内；自检**不完整**（N-03）。

---

## 7. 五项与结构

### 7.1 逐项判定

| 项 | §1 / §2 事实 | 判定 |
|---|---|---|
| 1 功能完整 | 合并函数不可运行（`groupNames`/`rel` 未定义）；D019:42 用例失败；D019:36 后半句无实现 | **FAIL** |
| 2 模块化 | 代码仍留 `renamer.js` 单模块、依赖经参数注入；但新增的组枚举权威 `groupNames` 未定义、归属（renamer.js / naming.js / scanner.js）未定，依赖方向无法判定 | **FAIL（证据不足）** |
| 3 禁止补丁套补丁 | §5 称「`groupNames` 是合并分配空间权威」，但该函数不存在；若补进 `renamer.js`，将与 D019 铁律「目录枚举只有一处权威实现（scanner.js）」形成第二处枚举；若从 scanner 引内部函数，又越模块边界。方案未给出唯一权威落点 | **FAIL** |
| 4 不给不存在的东西加判定/校验 | 调用不存在的 `groupNames`/`rel`；`filePlan(..., { ..., isSelf })` 传入 `filePlan` 根本不消费的选项；守卫循环在当前候选不可达；§5 第 4 项「未新增不可达分支」与事实不符 | **FAIL** |
| 5 留下良好修改空间 | 产品注释写入 `renamer.js:178—199`、`renamer.js:195—199`、`r2 :178—180`、`r3:143`，覆盖后立即失效；同一「替换 178—199」事实在 L51 与代码注释 L233/L272 重复表示；缺两个 helper 使一个小改动必须自行发明实现 | **FAIL** |

### 7.2 覆盖与零改动核对

- `fill.json`：196 个 seq 行；seq **565—593 共 29 条**，逐条状态**全部「未实现」**，无缺失（565 GM-006 … 593 GM-293）。哈希与派单绑定一致，零改动。
- `rule-table.md`（363663 B）、`candidates/m02-tree.txt`（6159 B）、`R275-GRILL-D019.md`（8171 B）：SHA256 与派单绑定逐项一致，零改动。
- `renamer.test.js` 原有 **225 个内容行**全部保留（diff 删除 0 行），仅末尾追加 22 行；§2「226 行」为计数口径差异（N-01）。
- §1 改动区段只在 `mergeArtistFolders` 178—199；其余 177 行前缀与 23 行后缀逐字相同（§1 已核）。

---

## 8. 开工判定 —— FAIL

一个编码席只读 r18、不看任何历史版，**不能**不靠猜测完成施工。覆盖两个文件后，他仍必须知道以下外部事实：

1. `groupNames(fsOps, dir)` 的**定义与语义**：返回 `['', ...一层子目录名]`？是否排序？是否含隐藏目录/文件/符号链接？r18 只使用、不定义。
2. `rel(a, b, c)` 的**定义与语义**：空段是否跳过、分隔符、是否做路径规范化。r18 只使用、不定义。
3. 这两个函数**放在哪个文件**：`renamer.js`（第二处枚举，触 D019 铁律）、`naming.js`（纯函数域）、还是从 `scanner.js` 导出（跨模块）。r18 未定，直接影响第 2/3 项。
4. 顶层 `filePlan` 是否必须**跳过目录条目**：不跳过则任何含子目录的合并必失败（EPERM），r18 未写。
5. D019:36 的「只有其内文件入库」是否在本批范围：`scanner.js` 不改则不入库，r18 未说明。
6. `isSelf`（目标目录本身在 `sourceFolders` 中）时应如何避免把已合规文件改名：r18 无说明、无用例。
7. 产品代码里 `r2 :178—180`、`r3:143`、`renamer.js:178—199` 这些评审坐标是保留还是删除：保留则产品代码引用不存在的评审文档，删除则与「逐字保留」冲突。
8. 非空子目录的期望行为与验收：新增用例只覆盖空子目录。

以上 8 项均需猜测；其中 1、2、4 是阻断施工的硬缺口。**FAIL**。

---

## 9. 阻断项（B-xx / FR18-Bxx）

> 一审新发现，非 Codex 遗留项；均待二审独立判断，不声称已闭合。

### B-01（FR18-B01）§1 调用未定义的 `groupNames` / `rel`，合并函数整体不可运行

- **事实**：§1（r18:254）`for (const group of groupNames(fsOps, srcDir))`；（r18:261—262）`rel(folder, group, p.from)` / `rel(targetName, group, p.to)`。§1 全文无 `function groupNames` / `function rel`，import 列表只有 `toFolderName, parseImageName, replaceArtistName, dedupeName, isRotationSidecar, rotationSidecarOf`；全 `src/` 检索无定义。
- **证据**：`node --test` 565 合并失败（`r.ok` false）；探针 `{"ok":false,"moved":0,"error":"groupNames is not defined"}`；`node --check` exit 0 仅证明语法。
- **判据**：五项第 1 项（功能完整）、第 4 项（不得依赖不存在的东西）；开工判定。
- **最小闭合**：在 §1 全文中给出 `groupNames` 与 `rel` 的权威定义（含返回值、排序、过滤语义与归属文件），或删除其使用并改写为等价内联逻辑；在镜像重跑 9 个用例，565 与新用例必须 PASS。

### B-02（FR18-B02）顶层 `filePlan` 把子目录当文件搬，含子目录的合并必失败（D019:42 不成立）

- **事实**：§1（r18:257）`filePlan(fsOps, srcGroup, ...)` 在 `group === ''` 时 `srcGroup = srcDir`；`filePlan`（r18:89—110）对 `readdirSync` 的每个 entry 都 `plan.push`，未过滤 `isFile()`；步序一（r18:267—270）先建 `New/<group>`，随后 `moveAll` 对源子目录执行 `renameSync` 到已存在目标目录。
- **证据**：补齐 helpers 后 `node --test` 8 pass / 1 fail（D019:42，第 241 行）；探针 EPERM `A/empty -> New/empty`；非空子目录探针 EPERM `A/2 -> New/2`，`moved:0`，`repoFileRecords: []`。
- **判据**：五项第 1、3 项；D019:42「仅一侧存在的子目录原样保留」「按子目录名一一对应合并」。
- **最小闭合**：顶层规划只处理文件条目（`e.isFile()`），子目录仅经 `groupNames` 的组路径处理；新增「非空子目录」用例（现有新用例只覆盖空目录）；重跑全绿。

### B-03（FR18-B03）D019:36 覆盖声明过宽：`scanner.js` 未实现「只有其内文件入库」

- **事实**：r18 §3 把 D019:36 对应到 §1 步序一；§5 第 1 项称「D019:36、D019:42 … 落地」。但 D019:36 后半句「只有其内文件入库」要求一层子目录内图片入库，`scanner.js:14—18` 只 `filter((e) => e.isFile())` 扫顶层；§4 明确只改两个文件，scanner 不在内。
- **证据**：探针 `SCANNER_SUBDIR_INGEST`：`A/2/150385156 p0 A.jpg` 扫描后 `scanUpdated` 仅 `A/144510338 p0 A.jpg`，`files` 无子目录项；D019 批次归属表写明「一层子目录入库、合并、改名 → M2（B03）→ 落 `library/scanner.js`、`library/renamer.js`」。
- **判据**：五项第 1 项；D019:32—37、批次归属表。
- **最小闭合**：二选一并写死——(a) 把 `scanner.js` 的一层子目录入库与测试纳入本方案；(b) 把 §3/§5 的 D019:36 声明收窄为「仅『子目录不产生图库记录』一半」，并把入库明确移交到具体批次/条目与验收断言。不得保留「D019:36 已落地」的表述。

### B-04（FR18-B04）旧版引用未标「历史引文」，且写进产品代码

- **事实**：§1 代码注释含 `r2 :178—180`（r18:243）、`r3:143`（r18:259）；§6.2 第 1 项含 `r17:215-262`（r18:598）；三处均无「（历史引文，非本版对象）」紧邻标记。L243/L259 会随整文件覆盖进入 `renamer.js`；现盘 `renamer.js` 无任何 `rN` 引用。
- **证据**：`Select-String` 于 `D:\tmp\r18-extracted\renamer.js` 命中第 188 行（r2）、第 204 行（r3）；r18:598 无标记。
- **判据**：r18 §0.4 自述硬要求；五项第 5 项（同一事实一处表示、良好修改空间）；SR17-B01 的直接验收。
- **最小闭合**：从 §1 删除 `r2 :178—180`、`r3:143` 两处评审坐标（产品代码不得引用评审文档）；r18:598 的 r17 引用加「（历史引文，非本版对象）」或改写为「§1 拼接」。同类问题一次列全：L243、L259、L598；L52 由紧邻 L51 的标记覆盖，不重复计。

### B-05（FR18-B05）`isSelf` 分支把已合规文件无故改名

- **事实**：`takenFor('')` 先用目标目录自身文件预置 Set（r18:239—245）；`filePlan` 对已合规文件名 `to === e.name` 仍命中 `taken.has(to)` → `dedupeName`；`if (isSelf && p.from === p.to) continue;`（r18:259）在改名之后，拦不住。
- **证据**：探针 `IS_SELF`（`sourceFolders: ['A','New']`，`New/2 p0 New.jpg` 已合规）：`{"ok":true,"moved":2,"filesInNew":["1 p0 New.jpg","2 p0 New-1.jpg"]}`——`2 p0 New.jpg` 被改为 `2 p0 New-1.jpg`。
- **判据**：五项第 1、3 项；D019-3（合并不得无故改名、不得制造重复名）。
- **最小闭合**：`isSelf` 时不得把当前文件自身计入 `taken`（或先判 `p.from === p.to` 再 dedupe）；补一条「目标目录本身在 `sourceFolders` 中且文件已合规」的用例。

---

## 10. 非阻断项（N-xx）

- **N-01** §2 写「现盘 226 行」，实测 225 个内容行（`\n` split 含末尾空串为 226 段）。不影响内容保真。
- **N-02** §5 第 2 项领域函数列表重复：`moveAll` / `filePlan` / `groupNames` / `filePlan`。
- **N-03** §6.2 第 3 项自称「逐行命中」，但检索词只有 `本版`/`当前`/`唯一`，未覆盖 r2/r3/r16/r17 引用，故 L243/L259/L598 不在表内；自检不完整。
- **N-04** §6.2 第 4 项 P1—P4 只列 13 处命中，实际含 `处`/`替换 `/`新增 `/`落笔` 的行还漏了 L51、L87、L99、L513、L528、L567、L574、L580、L581、L582 共 10 处；「逐行判定」名不副实（结论「无变更计数句」仍成立）。
- **N-05** §1 产品注释 `renamer.js:178—199`（r18:233）、`renamer.js:195—199`（r18:272）在覆盖后立即失效；这类施工坐标应留在方案，不应进产品代码。
- **N-06** `filePlan(..., { standardName, oldNames, taken: takenFor(group), isSelf })` 传入 `isSelf`，但 `filePlan` 的形参只有 `{ standardName, oldNames, taken }`，该选项不被消费（无调用方的公开面/死参数）。
- **N-07** `565 合并失败或中断…` 在候选中因 `ReferenceError` 而「通过」（只断言 `r.ok === false` 与哈希不变），属假阳性；建议断言错误来自注入的 `renameSync` 失败，而非任意失败。
- **N-08** §5 第 4 项称「未新增不可达分支」，但守卫循环在当前候选不可达（`groupNames` 先抛错）；该表述只在 B-01 修复后才成立。
- **N-09** D019-3 的改名路径（`doRename`）也未下探子目录：`filePlan(oldDir)` 把子目录整体 rename，子目录内文件名中的画师名不会按 seq 593 改为标准名，子目录内记录的 `rel_path` 也不会更新；r18 未声明该范围（与 B-03 同源，建议一并界定）。
- **N-10** §6.2 第 5 项「逐行首字符非空 / 132 行」等结构统计未在本次复核范围内逐项重算；不影响结论。

---

## 11. 五项表态（对 r18 §1/§2）

| 项 | 表态 | 依据 |
|---|---|---|
| 1 功能完整 | **不满足** | B-01（不可运行）、B-02（D019:42 不成立）、B-03（D019:36 后半句无实现）；565 回归失败 |
| 2 模块化 | **不满足（证据不足）** | 新增组枚举权威 `groupNames` 未定义、归属未定；无法判定依赖单向与分层 |
| 3 禁止补丁套补丁 | **不满足** | §5 声称的 `groupNames` 权威不存在；若补进 renamer.js 将形成第二处目录枚举，与 D019 铁律冲突；方案未给唯一落点 |
| 4 不给不存在的东西加判定/校验 | **不满足** | 调用不存在的 `groupNames`/`rel`；`isSelf` 死参数；守卫不可达；§5 第 4 项与事实不符 |
| 5 留下良好修改空间 | **不满足** | 产品代码写入评审坐标（r2/r3/renamer.js:178—199）；同一替换区间事实在 L51 与 L233/L272 重复；缺 helper 迫使施工方发明实现 |

---

## 12. 只读声明与报告指纹

- 本轮唯一写入仓库的文件：`artifacts/B03/remediation-plan-m02-first-review-r18.md`（Write 新建，写前 `Test-Path` = False）。未覆盖、未修改任何既有文件。
- 未修改 `src/`、`tests/`、`ledger/`、`tools/`、`_intake/`、`sources/`、`artifacts/B03/` 下任何既有文件；所有抽取、镜像、探针、日志均在 `D:\tmp\`，验后删除。
- 未读取 tag `pre-redo-2026-11-03`、旧工程、旧补丁链、历史会话；未调用外部审核会话、未创建子代理、未调用 Codex；未接 UI、DB、网络、生产实例。
- 本报告不宣布最终交付 PASS；只有一审 PASS 且候选一致才可由主控提交二审。本报告的发现均为**一审核验、待二审确认**，不沿用任何旧 PASS，不把作者自测当结论。
- 报告自身指纹（落盘后实算；SHA256 覆盖自首字节至本行行首止，不含本行，故不自指）：

- 整文件字节 = 29340；整文件 SHA256（自首字节至本行行首止）= 8490686C50B972D2365FD1BA7D123AFA42E5A6994582CDC7B064DBA4E1434944
