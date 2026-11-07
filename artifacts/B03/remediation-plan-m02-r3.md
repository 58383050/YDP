# B03 / M2 整改方案 r3（针对 r2 一审 3 项阻断做最小修订）

> 本文只出方案，不写产品代码。r3 是 `remediation-plan-m02-r2.md` 的**最小 delta**：只修 r2 一审 `FIRST_REVIEW_FAIL` 的 3 项阻断 **FR-01（B-01 未收口）/ FR-02（B-05 残留）/ FR-03（B-07 残留）**；**B-02 / B-03 / B-04 / B-06 已收口的 r2 文本逐字不动**（§3 逐条标注行号）。方案不重述规则原文：判据回 `02_现行规则原件_已修正/`（GM_F02.json 的 GM-006/007/008/063/079/080/565/566、G_CURRENT_EFFECTIVE_CLEAN.json[496] 的 G-CAND-518），逐条落点引用 `artifacts/B03/rule-table.md` 的 `loc`/`plan` 列与 `artifacts/B03/construction-plan.md` §7 序号 150—178。原件未写的落地方式标 `[选择]`，`[选择]` 是落地方式登记、**不作为通过条件**；通过条件只有 02 原件与 §0.1 五项。
> r3 不改 `src/`、`tests/`、`artifacts/B03/fill.json` 任一判定字段、`candidates/m02-tree.txt` 在档字节；只给出合并稿（r1 + r2 + r3）应落笔的改法与断言形态，供编码席与后续一审/二审核对。

## 0. 绑定 + 与 r2 覆盖关系

### 0.1 判据（项目最高要求，五项原文照抄；逐字同 r2 §0.1 L7—15）

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

五项同时成立才 PASS；不以「功能对」换「结构烂」，也不以「结构好」补「功能缺」。

### 0.2 绑定校验结果（开工第一步，本席实算）

测量方式：PowerShell `Get-FileHash -Algorithm SHA256` + `(Get-Item).Length`（口径同 `construction-report-m01-r1.md`「路径｜字节｜SHA256 全值」）。派单点名的 6 份文件实算 **6/6 全等**，源文件与 `m02-tree.txt` 基线 **2/2 全等** → 未触发 STOP / BLOCKED。

| 文件 | 字节（期望 / 实算） | SHA-256（期望 = 实算） | 结果 |
|---|---:|---|---|
| `artifacts/B03/remediation-plan-m02-r2.md`（待修订） | 84066 / 84066 | `4BE84C525DF2695BC7EDF7131F8E69FB99F3B9FC9CFE1F9BE81B134A9F0CE7C5` | **MATCH** |
| `artifacts/B03/remediation-plan-m02-first-review-r2.md`（3 项阻断唯一问题源） | 39560 / 39560 | `DBABA1F53045F9B6754A307360F769F9C57BCE4F045A24B3317246DA1C39A8A9` | **MATCH** |
| `artifacts/B03/remediation-plan-m02-r1.md`（上一版 / delta 基线） | 68568 / 68568 | `BE57DA66BCA549155AFC8F84723DB38EE5E5278E066891A02F083C3B46EF3BBA` | **MATCH** |
| `artifacts/B03/code-second-review-m02-r1.md`（事实源） | 116476 / 116476 | `BCFE1058234EA681E1EA3E1F683DE59ED190CF6F822B29AB2FA77CA3255D0AF1` | **MATCH** |
| `artifacts/B03/construction-plan.md`（施工方案） | 59964 / 59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | **MATCH** |
| `artifacts/B03/candidates/m02-tree.txt`（候选，本轮零改动） | 6159 / 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | **MATCH** |

补充实测（源文件 → `m02-tree.txt` 基线核对）：

| 源文件 | 实算字节 / SHA256 | `m02-tree.txt` 登记 | 结果 |
|---|---|---|---|
| `src/server/library/renamer.js` | 9334 / `609BADD3E3E7CD499D89D5E20725DF12FCF143A5C0478216C8C3DD49FBEC3268` | L24 `9334 609badd3…3268` | **MATCH** |
| `src/server/library/repair.js` | 4860 / `9F379E2CBC3EA4E34BADF36D0109667BC8E120802A7366E0672F202F9217CF53` | L25 `4860 9f379e2c…cf53` | **MATCH** |

`filePlan` 调用点实查（`Grep filePlan\( src/`）：仅 `renamer.js:74`（`doRename`）与 `renamer.js:187`（`mergeArtistFolders`）两处，r3 改法覆盖两处且无第三调用方。

**产出路径异常登记（如实报告，供主控核实）**：派单「前情」声明 `artifacts/B03/remediation-plan-m02-r3.md` 当前不存在、前两位执行者均未落盘；本席开工前实查该路径**已存在** 56153 B / `82F2674B841E8A75283CC51CAED1E83FD6A98A10CF606F7F5D397412F3B07838`（UTF-8 无 BOM、LF、388 行，git 状态 `??` 未跟踪、无历史）。该字节与派单声明不一致；本席按派单「**从零开始，不要假设有草稿可续**」不读取其内容作草稿、不续写、不并入，以本文全文一次性覆盖落盘；其性质与是否需保留由主控核实，本轮不据此改判据、不改绑定结论。本项非 §0.2 绑定表列项（绑定表 6/6 已全等），不触发 STOP / BLOCKED。

### 0.3 与 r2 的覆盖关系表（哪节被替换、哪节保留）

| r2 节（行号） | r3 处置 | 说明 |
|---|---|---|
| §0.1 五项判据（L7—15） | **原样保留** | 逐字照抄，见 §0.1 |
| §0.2 绑定校验结果（L17—30） | **替换** | r3 重算 6 份点名文件 + 2 份源文件/树基线（§0.2）；r2 的 4 份口径不改其结论 |
| §0.3 与 r1 覆盖关系表（L32—64） | **主体原样保留 + L60 一行替换** | FR-03：L60「§4 第 1—7 步、第 9 步 原样保留」收窄，见 §1 修订三 |
| §1 B-01（L73—139） | **替换** | FR-01；`filePlan`/`mergeArtistFolders` 完整形态与回归断言见 §1 修订一 |
| §1 B-02（L141—223） | **原样保留，逐字不动** | 已收口（r2 一审 §3 L104 判「收口」） |
| §1 B-03（L224—260） | **原样保留，逐字不动** | 已收口（§3 L105） |
| §1 B-04（L262—324） | **原样保留，逐字不动** | 已收口（§3 L106） |
| §1 B-05（L326—413） | **局部修订** | FR-02：仅 catch 段移动分支两行（L378/L379）+ 回归断言；L332—377、L380—397、L398—413 逐字不动 |
| §1 B-06（L415—440） | **原样保留，逐字不动** | 已收口（§3 L108） |
| §1 B-07（L442—452） | **原样保留，逐字不动** | FR-03 改的是 §0.3/§4 记录文字与合并稿第 4 步，B-07 正文不动 |
| §2 接缝表 S1—S6（L456—472） | **原样保留，逐字不动** | 登记形式与方向不变 |
| §3 `[选择]`（L476—500） | **原样保留 + 新增 3 项** | A/B/C、R2-01—R2-06 不改选；新增 R3-01—R3-03 见 §2 |
| §4 探针与测试处置（L504—555） | **局部修订** | FR-03：仅结尾 L555 一句；反转表与装配参数段逐字不动 |
| §5 不改清单（L559—571） | **原样保留，逐字不动** | 九条 + r2 追加声明保持 |
| §6 预期候选变化（L575—598） | **替换** | 按 r3 更新，见 §4 |
| §7 五项表态（L602—619） | **替换** | 按 r3 重表态，见 §5 |

合并稿（r1 + r2 + r3）的第 4 步替换串由 §1 修订三给出；r1/r2 在档字节不改，r3 只登记 delta。

---

## 1. 三项修订（逐项）

> 每项结构：阻断要点 → 修订后改法 `file:line` + 完整形态 → 三场景推演结果 → 第 2—5 项逐条 → 回归断言。三项共用一条总纪律：**同一业务规则只有一个权威实现**（第 3 项）。FR-01 的「名占用 / 是否 no-op / 冲突去重 / 边车跟随」只在 `filePlan` 一处；FR-02 的 `restored`/`failed` 口径只在 `applyRepairPlan` catch 一处；FR-03 的验证载体只在第 4 步括号一处。

### 修订一（FR-01 / B-01 未收口，`to === e.name` 先于 `taken` 后 no-op 不再占名）

**阻断要点**（`first-review-r2.md` §7 FR-01 L168—210，自跑 P1/P2/P3/P4 L40—64）：
- **P2（确定性，跳来源覆盖）**：目标目录 `New` 已有 `123 p0 New.jpg`（TARGET-ORIGINAL），来源目录 A 同名 `123 p0 New.jpg`（SOURCE-COPY，`replaceArtistName` 返回 null → r2 `to===e.name` no-op 不查 `taken`）；`isSelf===false` → 无条件入 `allMoves` → `renameSync` 覆盖，目标原文件丢失；现状同输入 dedupe 成 `New-1.jpg` 两文件俱在。违反 GM-006/565「保留不同图片、不覆盖」，也推翻 r2 自己 L139「文件 SHA256 集合不变」断言。
- **P1（依赖枚举序，doRename 内同名覆盖）**：`doRename` 的 `taken` 空集（`renamer.js:73`），旧目录同时含 `123 p0 A.jpg`（改名）与 `123 p0 New.jpg`（no-op）；改名项先占 `to`、no-op 项仍入列 → 两 move 同目标，后者覆盖前者；反序则不丢。同一输入正确性取决于 `readdirSync` 顺序。
- **P3（目标目录自身 `.rot` 被自我去重）**：主图 no-op 时，边车块 `dedupeName(rotationSidecarOf(to), taken)` 命中自身预置名 → `123 p0 New.jpg-1.rot`，主图不动、边车成孤儿，违反 GM-566(3)。
- **P4（幂等断言空转）**：r2 L136 断言第二次 merge 因非目标来源目录已 `rmdirSync` 而 `ok:false` 报 ENOENT，断言自然通过但未验证任何幂等。

**修订后改法（file:line + 完整形态）**（`[选择] R3-01` 两遍扫描、`[选择] R3-02` 边车跟随）

落点：`src/server/library/renamer.js:34—55`（`filePlan`，替换 r2 §1 B-01 伪码 L80—101）、`:184—192`（`mergeArtistFolders` 循环，替换 r2 L105—117）、`:74`（`doRename` 调用点，**不改**）。`taken` 预置 `:178—180`、`moveAll`、空源 `rmdir`、`repo.transaction`、catch **均不改**（r2 L118 声明保持）。

完整形态一 —— `filePlan`（单函数内两遍扫描；第一遍算好期望名 `to` 存入 `items`，第二遍不重算 `to`）：

```js
// renamer.js:34—55 改后形态（完整）
function filePlan(fsOps, dir, { standardName, oldNames, taken, isSelf = false }) {
  const entries = fsOps.readdirSync(dir, { withFileTypes: true });
  const present = new Set(entries.map((e) => e.name));
  const plan = [];
  const items = [];
  const noop = new Set();
  // 第一遍：算期望名，并「登记所有 no-op 名（含边车）」为占用；改名项/撞名 no-op 留到第二遍。
  //   parseImageName(e.name) 为无上下文调用（B-02 消歧规则：空已知名集合不拆任何 -N），只作布尔门；
  //   真正替换由 replaceArtistName 内部带上下文完成（r2 §1 B-02 L84 语义原样保留）。
  for (const e of entries) {
    if (isRotationSidecar(e.name)) continue;
    const parsed = parseImageName(e.name);
    const to = (parsed ? replaceArtistName(e.name, { oldNames, standardName }) : null) ?? e.name;
    const sidecar = present.has(rotationSidecarOf(e.name));
    items.push({ from: e.name, to, sidecar });
    if (to !== e.name) continue;                        // 改名项：第二遍处理
    if (isSelf || !taken.has(to)) {                    // 自身持有者 / 非自身且名未被占 → 真实 no-op
      taken.add(to);                                   // 占位（Set 幂等，不是第二套判定）
      if (sidecar) taken.add(rotationSidecarOf(to));   // 边车名一并占位
      noop.add(e.name);
    }
    // 非自身且名已被占（P2 跳来源撞目标同名）：不标 noop，第二遍按撞名 dedupe
  }
  // 第二遍：改名项与撞名 no-op 按 taken 冲突去重；边车随主图最终名与是否移动。
  //   主图 no-op（from===to，含 isSelf）时边车也 from===to，不对自身名 dedupe（P3）。
  for (const it of items) {
    let finalTo = it.to;
    if (!noop.has(it.from)) {
      if (taken.has(finalTo)) finalTo = dedupeName(finalTo, taken);
      taken.add(finalTo);
    }
    plan.push({ from: it.from, to: finalTo });
    if (it.sidecar) {
      const sidecarFrom = rotationSidecarOf(it.from);
      if (noop.has(it.from)) {
        plan.push({ from: sidecarFrom, to: sidecarFrom });           // 跟随主图：不动、不去重
      } else {
        const sidecarTo = dedupeName(rotationSidecarOf(finalTo), taken);
        taken.add(sidecarTo);
        plan.push({ from: sidecarFrom, to: sidecarTo });
      }
    }
  }
  return plan;
}
```

完整形态二 —— `mergeArtistFolders` 循环（仅多传 `isSelf` 一个实参，其余与 r2 L107—117 逐字相同）：

```js
// renamer.js:184—192 改后形态（完整）
for (const folder of sourceFolders) {
  const srcDir = path.join(root(), folder);
  const isSelf = folder === targetName;
  const plan = filePlan(fsOps, srcDir, { standardName, oldNames, taken, isSelf });
  for (const p of plan) {
    if (isSelf && p.from === p.to) continue;             // 仅跳过目标目录内的原地无变化项
    allMoves.push({ from: path.join(srcDir, p.from), to: path.join(targetDir, p.to) });
    relUpdates.push({ oldRel: `${folder}/${p.from}`, newRel: `${targetName}/${p.to}` });
  }
}
```

`doRename:74` 仍 `filePlan(fsOps, oldDir, { standardName, oldNames, taken })`（`isSelf` 默认 `false`；`doRename` 的 `taken` 空集、无目标目录几何，全部 no-op 走「非自身且名未被占」，改名项在第二遍避让，P1 因此与枚举序无关）。

**名占用判定只有一处权威**：是否 no-op、是否占位、是否冲突去重、边车是否移动四类判定全在 `filePlan`；`mergeArtistFolders` 不另写去重、不在调用方事后按 `from===to` 过滤名字、不建第二套 plan。`isSelf` 只是 `folder===targetName` 这一既有几何事实的传参，不是名占用判定。

**三场景推演结果**

| 场景 | 输入 | 推演链 | 结果 |
|---|---|---|---|
| **P1**（`doRename`，两种 readdir 序） | 旧目录 A 含 `123 p0 A.jpg`（旧名 `A`∈oldNames）与 `123 p0 New.jpg`（标准名，no-op）；`taken=∅`、`isSelf=false` | 第一遍先遍历全部项登记 no-op：`123 p0 New.jpg` → `!taken.has` → `taken.add('123 p0 New.jpg')`、`noop.add`；`123 p0 A.jpg` 为改名项不入第一遍登记。第二遍：`123 p0 A.jpg` → `taken.has('123 p0 New.jpg')` 为真 → `dedupeName` → `123 p0 New-1.jpg`；`123 p0 New.jpg` 命中 `noop` → `from===to` | 两 move 目标互异：`A/123 p0 A.jpg → newDir/123 p0 New-1.jpg`、`A/123 p0 New.jpg → newDir/123 p0 New.jpg`；两文件俱在、内容不变、文件 SHA256 集合 == 输入集合。**第一遍先于第二遍登记 no-op，正序/反序枚举结果完全相同**，不依赖 readdir 顺序 |
| **P2**（merge 跨来源） | 目标 `New` 预置 `123 p0 New.jpg`（TARGET-ORIGINAL，`taken` 按 `:178—180` 预置）；来源 A 含同名 `123 p0 New.jpg`（SOURCE-COPY，no-op）；`sourceFolders=['A','New']` | `filePlan(A, isSelf=false)`：第一遍 `to===from` 但 `taken.has('123 p0 New.jpg')` 为真 → 不标 noop；第二遍 `dedupeName` → `123 p0 New-1.jpg`；`isSelf=false` → 真实搬移入列。`filePlan(New, isSelf=true)`：第一遍 `isSelf` → `noop.add`、占位（幂等）；第二遍 `from===to` → 被 `isSelf && from===to` 跳过 | `New/123 p0 New.jpg` 保持 TARGET-ORIGINAL、`New/123 p0 New-1.jpg` 为 SOURCE-COPY；两文件俱在、`ok===true`、文件 SHA256 集合不变；无覆盖、无目标原文件丢失 |
| **P3**（目标目录自身 `.rot`） | 目标 `New` 含 `123 p0 New.jpg` + `123 p0 New.jpg.rot`，`taken` 预置两者 | `filePlan(New, isSelf=true)`：第一遍主图 no-op → `noop.add`、占位主图名与边车名；第二遍主图 `noop` → `from===to`；边车命中 `noop.has` → `{from:'123 p0 New.jpg.rot', to:'123 p0 New.jpg.rot'}`（不对自身名 `dedupeName`） | 主图与边车均 `from===to`、均被 `isSelf && from===to` 跳过 → 零移动；`readdir(New)` 不含 `123 p0 New.jpg-1.rot` 等 `-N.rot` 孤儿；边车名与主图名严格配对，符合 GM-566(3) |

**幂等断言补 `ok===true`（替换 r2 L136）**：第一次 `mergeArtistFolders({sourceFolders:['A','New'], ...})` 断言 `ok===true`，记 `S1 = readdirSync(New).sort()` 且 `S1` 不含 `-1-1`；第二次改用**仍存在的来源集合** `sourceFolders:['New','New']`（目标目录自身两项均 `isSelf`、全为 no-op、`isSelf && from===to` 全跳过），断言 `ok===true`、`moved===0`、`readdirSync(New).sort()` 与 `S1` 完全相同。断言 `second.ok===true` 后，P4 的「来源目录已删 → ENOENT → `ok:false` 空转」不再能通过：若第二次仍用已删除的 `['A','New']`，`ok===false` 直接使断言失败，测试必须按仍存在集合构造。`['New','New']` 满足既有 `sourceFolders.length>=2` 前置（`renamer.js:169`），且 `taken` 在该次调用起始按 `:178—180` 重新预置，零移动可核。

**第 2—5 项逐条**：
- 第 2 项：改法全在 `renamer.js` 既有 `filePlan` 内（单函数两遍扫描 + 局部 `noop` 集），`mergeArtistFolders` 仅多传 `isSelf` 一个实参并保留其 `isSelf && from===to` 移动跳过；`naming.js` 的 `dedupeName`/`parseImageName`/`replaceArtistName` 一字未动，依赖单向不变；`filePlan` 可用注入 `fsOps` + 传入 `taken` 脱离 UI/DB 纯测。
- 第 3 项：名占用 / 是否 no-op / 冲突去重 / 边车跟随四类判定只在 `filePlan` 一处权威；不在 `mergeArtistFolders` 另写去重、不建第二套 plan、不新增清洗层/旁路/兼容层/后置迁移；`doRename` 与 `mergeArtistFolders` 共用同一 `filePlan`，无覆写。
- 第 4 项：`isSelf`、`to===e.name`、`taken.has(to)`、`noop.has(it.from)` 四分支分别对应 P1/P2/P3 复现的真实输入（doRename 空 `taken`、merge 目标目录预置 `taken`、跨来源 no-op 撞名、目标目录 `.rot`）；`taken` 预置是既有真实输入而非新校验，不对上层已保证的不变量重复校验；`isSelf && p.from===p.to` 对应 `srcDir===targetDir` 的真实几何，不是不可达分支、不是「以后可能」回退。
- 第 5 项：「名字是否被占用 / 是否 no-op」只在 `taken` + `noop` 一处表示（r2 把该事实散在「预置 `taken`」与「`taken.add` 时机」两处的缺陷被消除）；「边车是否移动」只由 `noop.has(it.from)` 一处决定，不再重复主图 `from===to` 判断（P3 正是两处结论不一致）；改判定顺序只动 `filePlan` 一个函数，改 `isSelf` 来源只动 `mergeArtistFolders` 一行。

**回归断言**（落 `tests/integration/library/renamer.test.js`，替换 r2 §1 B-01 回归断言 L135—139 中的 L136 一条并追加三条；L137—139 原样保留）：
- 幂等：按上文「两次调用均 `ok===true`、第二次 `['New','New']`、`moved===0`、`S1` 相同、无 `-1-1`」逐字段断言（替换 L136）。
- P1（新增，不依赖 readdir 顺序）：`doRename` 同目录含 `123 p0 A.jpg` + `123 p0 New.jpg`，注入 `fsOps.readdirSync` 分别返回正序与反序各跑一次 → 两次结果 `newDir` 文件名集合与「内容→名」映射完全相同；两文件俱在、SHA256 集合 == 输入集合、无覆盖；`newDir` 内为 `123 p0 New.jpg`（标准名源内容）与 `123 p0 New-1.jpg`（旧名源内容）。
- P2（新增）：非目标来源 A 含已标准名 `123 p0 New.jpg`、目标 `New` 同名 → `mergeArtistFolders` 返回 `ok===true`；`New/123 p0 New.jpg` 内容 == TARGET-ORIGINAL、`New/123 p0 New-1.jpg` 内容 == SOURCE-COPY；两源内容逐字节保留、读目录无同名覆盖、文件 SHA256 集合 == 输入集合。
- P3（新增）：目标目录自身含 `.rot` → 主图与边车均 `from===to`（`moved` 不含这两项）；`readdirSync(New)` 不含任何 `-N.rot` 孤儿名，边车名严格等于 `rotationSidecarOf(主图名)`；`ok===true`。
- L137（`taken` 自去重 / `456 p0 New.jpg` 保持原名）、L138（`isTargetSource===true` 且 `ok===true`）、L139（合并后 `scan()` 的 `unattributed` 为空、`local_file.rel_path` 与目录名一致、文件 SHA256 集合不变）**原样保留**；L139 的「SHA256 集合不变」在 P2 修正后由「两文件俱在」真实成立。

---

### 修订二（FR-02 / B-05 残留，`recovered.restored` 定义与代码相反且无断言覆盖）

**阻断要点**（`first-review-r2.md` §7 FR-02 L214—224、§3 L107、§9 L279）：`recovered.restored` 定义（r2 L397）为「恢复后 `srcAbs` 确实存在的源相对路径」，代码 L378 却 `restored.push(m.item.targetRelPath)`（已被撤销的旧目标路径，回滚后不存在）；`failed` 在移动分支用 `targetRelPath`（L379）、备份分支用 `srcRelPath`（L384），同一字段两套口径；无任何断言读取 `restored`，错误会原样出厂。

**修订后改法（file:line + 完整形态）**（`[选择] R3-03`）

落点：`src/server/library/repair.js` `applyRepairPlan` 的 catch 段（对应 r2 §1 B-05 伪码 L373—387）。**只改移动分支两行**：L378 `restored.push(m.item.targetRelPath)` → `restored.push(m.item.sourceRelPath)`；L379 `failed.push({ relPath: m.item.targetRelPath, ... })` → `failed.push({ relPath: m.item.sourceRelPath, ... })`。备份分支 L383—384 的 `restored.push(b.srcRelPath)` / `failed.push({ relPath: b.srcRelPath, ... })` **逐字不动**（`b.srcRelPath === item.sourceRelPath`，见 r2 L355），改后两分支同为 `sourceRelPath` 一种口径。r2 L397 的 `recovered` 定义文字（「`restored` = 源相对路径」「`failed` = 恢复动作抛错的 `{ relPath, code }`」）**逐字不动**：代码修正后定义与代码一致，`failed.relPath` 由 R3-03 与下列断言钉死为 `sourceRelPath`。

完整形态（catch 段全文，两行改口径已标）：

```js
// repair.js applyRepairPlan catch 段（r3 完整形态；替换 r2 L373—387）
  } catch (err) {
    const restored = [];
    const failed = [];
    for (const m of [...moves].reverse()) {               // 逐项容错，不因 ENOENT 跳出
      if (!fsOps.existsSync(m.dstAbs)) continue;
      try { fsOps.renameSync(m.dstAbs, m.srcAbs); restored.push(m.item.sourceRelPath); }        // ← FR-02 改口径
      catch (e) { failed.push({ relPath: m.item.sourceRelPath, code: e.code ?? 'UNKNOWN' }); } // ← FR-02 统一口径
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
```

`b.srcRelPath` 来自 r2 L355 `backups.push({ backupAbs, srcAbs, srcRelPath: item.sourceRelPath })`，故移动分支与备份分支的 `restored` / `failed.relPath` 均为同一 `sourceRelPath`；成功路径与 `not_approved` 路径仍不含 `recovered`（r2 L397 保持），不放假字段。

**三场景推演结果**

| 场景 | 输入 | 推演链 | 结果 |
|---|---|---|---|
| ① 第一循环成功、第二循环失败（移动分支 `restored`） | 2 项手写 plan（各 `sourceExists`、`expectedDigest` 正确、目标互异）；注入 `fsOps.renameSync` 在入参 `to === root/item2.targetRelPath` 时抛错 | 第一循环：两项 `copyFileSync` 备份成功、`backups=2`。第二循环：item1 `renameSync` 成功 → `moves.push(item1)`、摘要校验过；item2 `renameSync` 抛错 → catch。`[...moves].reverse()=[item1]`：`existsSync(item1.dstAbs)` 为真 → `renameSync(dstAbs, srcAbs)` 逆移（其 `to` 为 item1 源路径，不触发注入）→ `restored.push(item1.sourceRelPath)`。备份循环：item1 源已逆移回、item2 源未被移动均 `existsSync` 为真 → 两项跳过 | `reason` 为注入错误、`applied:0`；`recovered.restored` 按出现顺序恰为 `[item1.sourceRelPath]`；`existsSync(root/item1.sourceRelPath)===true`、`existsSync(root/item1.targetRelPath)===false`；`recovered.failed` 为空、`recovered.backups===2` |
| ② 二次逆移 `ENOENT`（`failed` 口径） | 同 ① 但注入逆移 `renameSync` 抛 `ENOENT` | 移动分支 `catch(e)` → `failed.push({ relPath: m.item.sourceRelPath, code:'ENOENT' })`；catch 不中断，其余已备份源由备份循环恢复 | `recovered.failed` 含 `{ relPath: <该源相对路径 sourceRelPath>, code:'ENOENT' }`，与 ① 的 `restored` 同为 `sourceRelPath` 口径；不含任何 `targetRelPath` |
| ③ 预扫命中 / 成功路径（`duplicate_target`） | 手写 plan 两项同目标（r2 L410 场景）；或单项正确 `expectedDigest`（r2 L411 场景） | 预扫在 `try` 首段抛 `duplicate_target`，`moves=[]`、`backups=[]` → 空回滚；或成功返回 `{applied:1, reason:'applied'}`，不进 catch | `duplicate_target` 的 `recovered` 为 `{restored:[], failed:[], backups:0}` 全空；成功/`not_approved` 不含 `recovered`。三场景共同钉死：`restored` 与 `failed.relPath` 只有 `sourceRelPath` 一种口径，无第二套 |

**第 2—5 项逐条**：
- 第 2 项：改法全在 `repair.js` `applyRepairPlan` catch 内两行；`routes.js:64—77` handler、`buildRepairPlan`、`repo.transaction`、第一/第二循环逐字不动；库域执行器可用临时图库 + 注入 `fsOps` 脱离 UI 测。
- 第 3 项：`restored` / `failed` 的路径口径只在 catch 两分支各一行落地，不新增字段、不新增恢复执行器、不覆写 `buildRepairPlan`、不重定义 `recovered` 形状（R2-03 原样）、不新增第二套返回契约；无旁路/兼容层/后置迁移。
- 第 4 项：`restored.push(sourceRelPath)` 对应逆移 / 备份恢复后 `srcAbs` 真实存在（r2 L397 定义所写的真实状态）；`failed.relPath=sourceRelPath` 对应「恢复动作抛错的那个源」真实对象；成功/`not_approved` 不含 `recovered` 保持，无放假字段、无不可达分支、无「以后可能」回退。
- 第 5 项：`restored` 与 `failed.relPath` 同为 `sourceRelPath` 一个口径，定义（L397）、代码、断言三者一致；r2「同一字段两处定义（文字 vs 代码）」的矛盾消除；改口径只动两行 + 一条断言，不牵动别处。

**回归断言**（落 `tests/integration/library/routes.test.js` 既有 repair 用例；r2 §1 B-05 回归断言 L409—413 中 L410/L411/L413 原样保留）：
- 新增 `restored` 内容断言（场景 ①）：2 项 plan、注入第 2 项 `renameSync` 抛错 → 断言 `applied:0`、`reason` 为注入错误、`recovered.restored` `deepEqual [item1.sourceRelPath]`、`recovered.backups===2`、`recovered.failed` 为空；`fs.existsSync(root/item1.sourceRelPath)===true`、`fs.existsSync(root/item1.targetRelPath)===false`；两源内容逐字节保留。
- 更新 `failed` 口径断言（替换 r2 L412 的口径部分）：注入「事务 UNIQUE 失败 + 二次逆移 `ENOENT`」→ catch 不中断，`recovered.failed` 如实登记 `{ relPath, code:'ENOENT' }`，并**显式断言 `relPath === <该源相对路径 sourceRelPath>`、`relPath !== <该目标相对路径 targetRelPath>`**，其余已备份源全部恢复、记录不出现指向缺失源文件的 `present=1`。
- L410（手写 plan 两项同目标经真实路由 → `duplicate_target`、`recovered` 全 0/空逐字段、两源俱在、备份目录无半写入）、L411（单项 + 正确 `expectedDigest` → `applied:1`、`operations` 含目标、`rel_path` 同步）、L413（F07_BACKUP 四条原样 + `buildRepairPlan` 产物断言改为「`targetConflict` 仅由 `targetIsSafe` 得出」）**逐字保留**。

---

### 修订三（FR-03 / B-07 残留，同一方案两处相反指令）

**阻断要点**（`first-review-r2.md` §7 FR-03 L228—240、§4 L126、§3 L109）：r1 §4 第 4 步（r1 L513）仍写「含 VM 实跑未改写 `main.js` 的启动/持续断言」，与 R2-04（r2 L496）、§6（r2 L590）、§5 第 8 条（r2 L568「不新建 VM harness 文件」）、r2 L307「不经 VM 实跑」相反；同时 r2 §0.3 L60 与 §4 L555 两处仍声明「第 1—7 步原样保留」。同一验证载体在同一方案里有两处相反指令，施工席按第 4 步落笔会重建需要 `--experimental-vm-modules` 的 harness，按 R2-04 落笔则与第 4 步冲突。

**修订后改法（file:line + 完整形态）**（无新增 `[选择]`：这是把 R2-04 既有单一口径写进合并稿，不是新工程决定）

三处替换串（逐字给出，不靠编码席自行取舍）：

1. **合并稿 §4 第 4 步**（替换 r1 L513 整步）：
```
4. **scanner 两时机（依赖 3 的装配注入）**：`src/server/library/scanner.js` 抽 `syncFolders()`/`scanFiles()`、`scan()` 复用；回归断言落 `tests/integration/library/scanner.test.js`（静态组合根接线断言 + 受控 tick / 真实路由行为断言）。
```
   即把括号 `（含 VM 实跑未改写 main.js 的启动/持续断言）` 显式替换为 `（静态组合根接线断言 + 受控 tick / 真实路由行为断言）`；步名、依赖、文件落点逐字保留。验证载体与 r2 §1 B-04 第 4 点 L323「静态组合根接线断言（替换 r1 的『VM 实跑未改写 main.js』）」、§4 反转表 L538「新增 静态组合根接线断言」、R2-04（L496）完全一致。

2. **r2 §0.3 L60 行**（替换该一行，并紧随新增一行）：
```
| §4 第 1—3、5—7 步、第 9 步 | **原样保留** | 施工顺序、依赖、候选重出与回审口径不变；第 4 步单独替换 |
| §4 第 4 步括号（r1 L513） | **替换（仅括号）** | FR-03；按 R2-04 把「含 VM 实跑未改写 `main.js`」改为「静态组合根接线断言 + 受控 tick / 真实路由行为断言」 |
```
   L61「§4 第 8 步『重跑探针、仅追加断言』｜替换｜B-07」逐字不动。

3. **r2 §4 结尾 L555 末句**（替换该一句）：
```
§4 第 1—3、5—7 步与第 9 步原样保留；第 4 步按 R2-04 替换括号（去掉 VM 实跑，改为静态组合根接线断言 + 受控 tick / 真实路由行为断言）；第 8 步按上文替换。
```
   L555 前半「§4 第 8 步替换后的整步表述」、§4 反转表 L514—553、装配参数一致性段 L508—512 逐字不动。r2 §1 B-07（L442—452）、§6（L575—598）、§5 第 8 条（L568）、§3 R2-04（L496）**全部逐字不动**：本修订只消除「两处相反指令」，不改动已收口的 B-07 处置定论。

**三场景推演结果**

| 场景 | 施工席动作 | 结果 |
|---|---|---|
| ① 按合并稿 §4 第 4 步落笔 | 读到「静态组合根接线断言 + 受控 tick / 真实路由行为断言」→ 在既有 `tests/integration/library/scanner.test.js` 写 `main.js`/`routes.js` 源码文本断言 + 受控 `scheduleRecurring` tick / 真实路由行为断言 | 不建需要 `--experimental-vm-modules` 的 VM harness、不改二审报告在档字节、不新建文件；与 §5 第 8 条（L568）一致 |
| ② 按 R2-04 / §6 / §5 第 8 条落笔 | 同一「静态组合根接线断言」载体 | 与第 4 步完全一致，无两处相反指令；`vm.SourceTextModule` 需 flag 的实测（r2 L28）不再构成验证入口障碍 |
| ③ 核 §0.3 覆盖表与 §4 结尾 | 第 4 步标「替换（仅括号）」、第 1—3、5—7 步才标「原样保留」 | 合并稿不复活 r1 L513 的 VM 实跑；覆盖表、施工顺序、反转表三处对第 4 步口径一致；不靠编码席自行取舍 |

**第 2—5 项逐条**：
- 第 2 项：只改方案文本（合并稿第 4 步、r2 §0.3 L60、r2 §4 L555），不动任何产品/测试分层；验证载体仍落既有 `scanner.test.js`，产品与测试分层不变。
- 第 3 项：撤销的是「同一验证载体两处相反指令」，不新建 VM harness、不新建探针文件、不以「追加断言」旁路掩盖旧断言；静态组合根接线断言 + 受控 tick / 真实路由行为断言是 R2-04 既有单一口径，不是新增第二套实现，无覆写/旁路/兼容层/后置迁移。
- 第 4 项：「第 1—3、5—7 步原样保留，第 4 步按 R2-04 替换括号」逐字覆盖全部 9 步（第 8 步按 §4 上文替换、第 9 步原样保留），无遗漏、无并列两个期望值、无「以后可能」回退；替换串逐字写出，不留给编码席取舍。
- 第 5 项：验证载体在 §4 第 4 步 / R2-04 / §6 / §5 第 8 条 / §0.3 / §4 结尾 六处的表述收敛为同一句；改验证载体只动第 4 步括号一处，反转表与既有断言不复制第二套。

**回归断言**（文本一致性核验 + 既有 B-07 断言保持，非产品行为断言）：
- 合并稿文本断言：`§4 第 4 步` 不含 `VM 实跑` / `--experimental-vm-modules` / `vm.SourceTextModule`，含 `静态组合根接线断言 + 受控 tick / 真实路由行为断言`；`§0.3` 与 `§4 结尾` 不含 `第 1—7 步原样保留`，含 `第 1—3、5—7 步` 与 `第 4 步按 R2-04 替换括号`。
- r2 §1 B-04 第 4 点 L323 的「静态组合根接线断言（替换 r1 的『VM 实跑未改写 main.js』）」、§4 反转表 L538 的「新增 静态组合根接线断言」、`domain-boundary.test.js:28—33` 的「无 fs.watch」静态断言、`scanner.test.js` 受控 tick 断言（r2 L319—324）**原样执行**，作为该验证载体的唯一行为闭环；`npm test` 全量 `node --test` 期望 `pass > 132`、`fail 0`（132 为基线，不作阈值，r2 L452 口径保持）。

---

## 2. 新增 `[选择]`（3 项）

> 三个既有 `[选择]`（A 账号离开画师不回清 / B 空 display_name 登记空名 / C writeBinding 只登记不重算）、`construction-plan.md` §10 十二项（L650—667，C1—C12）、§10.1 D1—D3（L669—677）、r2 §3 的 R2-01—R2-06（L491—499）**全部不变、不改选**。以下 3 项是 r3 新引入、原件未写的落地方式登记；**均为落地方式，不作为通过条件**，判据只回 02 原件与 §0.1 五项。FR-03 是既有 R2-04 口径的文字收窄，不产生新工程决定，故不新增 `[选择]`。

| # | `[选择]` 事项 | 取法 | 理由 | 替代方案（及不取原因） |
|---|---|---|---|---|
| **R3-01** | 名占用两遍扫描（FR-01） | `renamer.js:34—55` `filePlan` 单函数两遍：第一遍算期望名并登记所有 no-op 名（含边车）为 `taken` 占用、标 `noop`；第二遍处理改名项与撞名 no-op 的 `dedupeName`。`isSelf`（`folder===targetName`）区分「本目录自身持有者」（免查 `taken`、占位幂等）与「非自身」（`taken.has` 为真即撞名、按改名项去重）；单权威在 `filePlan`，`mergeArtistFolders` 只传 `isSelf`、不另写判定；`doRename:74` 不传 `isSelf`（默认 `false`） | 派单 FR-01 明示「名占用判定必须覆盖 no-op 项（两遍扫描）+ 只能有一处权威」；第一遍先于第二遍登记 no-op，使 P1 不依赖 `readdirSync` 顺序、P2 跨来源撞名被 `dedupeName` 保留两图、P3 自身 `.rot` 不被自我去重；原件未规定判定顺序 | (a) r2 单遍「`to===e.name` 先于 `taken`」——即 FR-01 三处数据丢失/错位缺陷；(b) 在 `mergeArtistFolders` 事后按 `from===to` 过滤名字——同一「是否改名」事实散在两处、第二套判定，违反第 3/5 项；(c) 目标目录自身改用另一套 plan 函数——第二套实现，第 3 项禁止；(d) 目标目录不纳入 `taken` 预置——目标目录内真实改名项会覆盖既有文件，违反 565「不覆盖」 |
| **R3-02** | 边车跟随（FR-01） | `filePlan` 第二遍：主图命中 `noop`（`from===to`，含 `isSelf`）时边车也 `from===to`、不对自身名 `dedupeName`；主图为改名项时边车按 `dedupeName(rotationSidecarOf(finalTo), taken)` 取最终名。边车是否移动只由 `noop.has(it.from)` 一处决定 | 派单 FR-01 明示「边车随主图最终名与是否移动（主图 `from===to` 且 `isSelf` 时边车也必须 `from===to`，不得对自身名 dedupe）」；GM-566(3) 要求旋转记录随主文件同步，主图不动时边车不应成孤儿（P3） | (a) 边车恒 `dedupeName`——即 P3 的 `-1.rot` 孤儿；(b) 在 `mergeArtistFolders` 另判边车是否移动——与主图 `from===to` 两处结论可不一致（P3 实证），违反第 5 项；(c) 主图 no-op 时边车跟随 `dedupeName` 后的名——主图未改名而边车改名，仍错位 |
| **R3-03** | `restored` / `failed` 口径（FR-02） | `repair.js` `applyRepairPlan` catch：`restored` 两分支均推 `sourceRelPath`（移动分支由 `targetRelPath` 改）；`failed.relPath` 两分支均 `sourceRelPath`（移动分支由 `targetRelPath` 改，备份分支 `b.srcRelPath` 原样）；`recovered` 形状与「仅失败返回」语义（R2-03 / r2 L397）逐字不动；新增断言钉死口径 | 派单 FR-02 明示「移动分支改 `restored.push(m.item.sourceRelPath)`；`failed` 统一口径并在断言里钉死」；逆移/备份恢复后文件在 `srcAbs`（`root/sourceRelPath`），定义 L397「源相对路径」才成立；G-CAND-518 只要求「如实登记」，未规定字段名 | (a) 保留 `targetRelPath` 并改定义 / 改字段名——同一字段两套说法，违反「二者只能有一个说法」与第 5 项；(b) 只改 `restored` 不改 `failed`——`failed` 仍两套口径，FR-02 未闭合；(c) 靠调用方自行换算——无调用方、新增公开面，第 4 项禁止 |

**与派单 3 项对应关系**：FR-01 → R3-01 + R3-02；FR-02 → R3-03；FR-03 → 无新增（既有 R2-04）。新增 `[选择]` 合计 **3 项**。

---

## 3. 不改清单（r2 已收口项逐字保留）

> 硬约束 1：r3 只覆盖 3 项；下列 r2 文本**逐字保留、不改一字**（引用均标注 r2 行号）。r2 §0.3、§2、§5 中对这些项的「原样保留」判定同样保持。

| # | r2 项 | r2 行号 | 处置 |
|---|---|---|---|
| 1 | §1 **B-02**（`-N` 消歧：`COLLISION` / `resolveArtistToken` / `knownArtistNames` / `parseImageName` / `replaceArtistName` 全文、四类样例表引用、互逆链、回归断言） | L141—223 | **逐字保留**（r2 一审 §3 L104 判「收口」） |
| 2 | §1 **B-03**（跨画师同名目录：`syncArtistFolderName` 归属校验、`renameArtistFolder` 失败路径、`MAX_RENAME_RETRIES` 有界重试、三类输入推演、回归断言） | L224—260 | **逐字保留**（§3 L105 判「收口」） |
| 3 | §1 **B-04**（周期/生命周期：`syncFolders` 抽取、`scheduleRecurring` 无默认、`main.js` 唯一定时器、受控 tick、§11 行更新口径、静态组合根接线断言、回归断言） | L262—324 | **逐字保留**（§3 L106 判「收口」） |
| 4 | §1 **B-06**（`pending(artistId)`：删无参兼容形态、3 处调用点改带参、探针/迁移断言同步、回归断言） | L415—440 | **逐字保留**（§3 L108 判「收口」） |
| 5 | §2 接缝表 S1—S6 与三条纪律（单向 import / 无新增跳域 / 禁止 `fs.watch`） | L456—472 | **逐字保留** |
| 6 | §3 三个既有 `[选择]` A / B / C 与载体 `identity/binding.js`、`identity/names.js` | L478、L500、L563 | **不改选、逐字节不变** |
| 7 | §3 `construction-plan.md` §10 十二项（C1—C12）、§10.1 D1—D3 | construction-plan L650—667、L669—677（经 r2 L478 引用） | **不改选** |
| 8 | §3 映射表与 R2-01—R2-06 六项 `[选择]`（取法、理由、替代方案） | L480—499 | **不改选、逐字保留**（R2-03 形状定义不因 R3-03 改字，见修订二） |
| 9 | §4 处置定论、装配参数一致性段、逐条反转表 | L504—553（L555 末句按 FR-03 替换除外） | **逐字保留** |
| 10 | §5 不改清单九条 + r2 追加「保持原样」声明 | L559—571 | **逐字保留** |
| 11 | `code-second-review-m02-r1.md` 与其 §5.2—§5.5 脚本 / `F0*_REPRO` 输出 | r2 §5 第 2 条 L562 | **一字不改、不推翻**（B-07 撤销「重跑探针」不触碰） |
| 12 | 硬约束：禁新文件 / 新执行器 / 新旁路 / 兼容层 / 后置迁移；禁 `identity→library` import；禁 `fs.watch`；不新增绑定入口（仍两处）；界面操作不触发网络请求（裁定三） | r2 §2 L469—472、§5 第 6 条 L566、第 8 条 L568 | **保持** |
| 13 | 禁读 `.codebuddy-accounts` 历史会话、tag `pre-redo-2026-11-03`、旧工程 / 旧补丁链 | r2 L571 | **保持**（本席未读取上述任一来源） |

r3 未改动上述任何一行的文字；§1 修订一/二/三只在各自点名的 B-01 / B-05 / §0.3·§4 记录文字范围内落笔。**r3 自身文本无占位符 / 未定字段 / 并列两个期望值**；r2 §8 的非阻断登记项（N-01 计数、N-02 §0.3 与 §5 第 7 条、N-03 F05 `pending` 期望值、N-09 双解析等）按「r3 只覆盖 3 项」原样随合并稿登记、不在本轮新增或翻新，也不作为本轮判据。

---

## 4. 预期候选变化

- `artifacts/B03/candidates/m02-tree.txt` **重出**：仍 60 项、**0 新增 / 0 删除**（无新文件）；仅下列文件的「字节 / SHA256」两列变化，路径与项数不变。本方案不预填任何哈希（哈希由编码席实算后写入，按 AGENTS §5 内容层重算重绑定）。r3 方案文件本身是派单指定产出（`artifacts` 层），不属于候选树 60 项。
- **相对 r2 §6 的改动集合不变**：仍 8 个产品文件 + 7 个测试文件 = 15 个既有文件（r2 §6 L578—595 的清单与「`removal.test.js` 仅 `:96` 一行」口径原样保持，`construction-plan.md:692` §11 行仍按 r2 §1 B-04 第 6 点 L309—313 口径更新、r3 不改该口径、不预填哈希）。r3 只改变其中 4 个文件的「内容」：
  1. `src/server/library/renamer.js`（FR-01：`filePlan` 两遍扫描 + `isSelf` 传参；替换 r2 B-01 伪码）
  2. `src/server/library/repair.js`（FR-02：catch 移动分支两行口径；替换 r2 B-05 伪码对应两行）
  3. `tests/integration/library/renamer.test.js`（FR-01：幂等 `ok===true` 改写 + P1/P2/P3 三条新增断言）
  4. `tests/integration/library/routes.test.js`（FR-02：`restored` 内容断言 + `failed` 口径断言）
  FR-03 **不新增任何产品/测试文件改动**：仅合并稿 §4 第 4 步括号与 r2 §0.3/§4 记录文字变化，验证载体仍是既有 `scanner.test.js` 的静态组合根接线断言 + 受控 tick / 真实路由行为断言（r2 §1 B-04 L323、§4 L538 已在册）。
- `artifacts/B03/fill.json` 任一判定字段**不改**（本轮为整改方案层，不动判定）；`node tools/verify-batch-plan.mjs`、`node tools/verify-schedule.mjs`、`node tools/verify-batch-table.mjs B03` 三校验末行仍 PASS；`npm test` 断言数因 FR-01 三条 + FR-02 两条 + 幂等改写上升，`fail 0`。
- `code-second-review-m02-r1.md` 与其 §5 复现输出**在档字节不动**；`F0*_REPRO` 由「反例成立」转为「整改后应然断言成立」的处置按 r2 §4 反转表（逐字保留）执行。
- 本方案不宣布 PASS，按 r1 §4 第 9 步（r2 §4 L555 保持）重走完整一审 + 二审；`fill.json` 判定字段任何改动按 AGENTS §5 属内容层，须回一审。

---

## 5. 五项逐条表态

判据 = 项目最高要求（五项原文照抄）：
1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

| # | 表态 | 依据 |
|---:|---|---|
| 1 | **成立（方案层）** | 3 项阻断逐条给「阻断要点 → 改法 `file:line` + 完整形态 → 三场景推演 → 第 2—5 项 → 回归断言」。FR-01：两遍扫描 + 边车跟随补齐 P1（不依赖 readdir 顺序）/P2（跨来源两图俱在）/P3（无 `-N.rot` 孤儿）/P4（幂等 `ok===true` 不再空转），恢复 r2 L139「文件 SHA256 集合不变」的真实成立；FR-02：`restored` 内容断言（源路径存在、目标路径不存在）+ `failed` 口径断言使返回契约可验证；FR-03：合并稿第 4 步与 §0.3/§4 结尾收敛为单一验证载体，施工席不会重建被 B-07 判死的 VM harness。不新增 seq、不改 196 条判定、不丢覆盖；「可验证」在方案层成立，实际以编码席实跑 + 两审为准 |
| 2 | **成立** | 改动落在既有 4 个文件（`renamer.js`、`repair.js` 各一函数/两行；两个 `tests/` 文件各追加断言），无新增文件；`library→identity` 单向不变、无 `identity→library` import、无 `fs.watch`；命名事实只在 `naming.js`、名占用/边车只在 `filePlan`、重复目标保护只在 `applyRepairPlan`、目录层同步只在 `syncFolders()`、待重试只在 `Map<artistId>`；`filePlan` 可用注入 `fsOps` + 传入 `taken` 脱离 UI 测，`applyRepairPlan` 可用临时图库 + 注入 `fsOps` 测 |
| 3 | **成立** | FR-01 的「名占用 / 是否 no-op / 冲突去重 / 边车跟随」只在 `filePlan` 一处权威，`mergeArtistFolders` 不另写一套；FR-02 只改 catch 两行口径、不重定义 `recovered`、不新增恢复执行器；FR-03 只删与 R2-04 相反的指令、不新建 VM harness / 探针文件 / 旁路 / 兼容层；无覆写仓储/路由、无后置迁移、无新执行器；r2 已删的 `pending()` 兼容层、无条件 `splitCollision`、默认 `setInterval`、`claimedTargets` 兜底、「仅追加断言」均不复活 |
| 4 | **成立** | 新增/修订分支均对应真实输入：P1（doRename 空 `taken` 的同目录旧名+标准名）、P2（跨来源 no-op 撞目标同名）、P3（目标目录自身 `.rot`）、`routes.js:68` 手写 plan、catch 逆移/备份恢复的真实 `srcAbs`；`isSelf`、`noop.has`、`taken.has` 均为可达分支；`recovered` 不在成功/`not_approved` 放假字段；`onStandardNameChanged` 不设默认、不加 `required()`；`['New','New']` 是测试用例的合法入参（满足既有 `length>=2` 前置），非产品代码新增分支；无「以后可能」回退、无性能数值门槛；三个既有 `[选择]` 与 §10/D1—D3 不改选 |
| 5 | **成立** | 「名字是否被占用 / 是否 no-op」只在 `taken` + `noop` 一处表示（r2「预置 `taken` / `taken.add` 时机」两处表示被合并）；「边车是否移动」只由 `noop.has(it.from)` 一处决定，不再重复主图 `from===to` 判断；`restored` / `failed.relPath` 统一 `sourceRelPath` 一个口径，定义、代码、断言一致；验证载体六处表述收敛为一句；改判定顺序只动 `filePlan`、改口径只动 catch 两行、改验证载体只动第 4 步括号；15 个文件均为既有、0 新增 / 0 删除 |

五项在**方案层**同时成立（不以「功能对」换「结构烂」、不以「结构好」补「功能缺」）。本席**不自评最终 PASS**：每项改法已按派单要求自证不违反第 2—5 项（见 §1 各项「第 2—5 项逐条」与本表），整改产物须按 r2 §4 第 9 步重走完整一审 + 二审，只有二审明确 PASS 且证据完整才算收口。禁读 `.codebuddy-accounts` 历史会话、tag `pre-redo-2026-11-03`、旧工程 / 旧补丁链（本席未读取）。
