# B03 / M2 整改方案 r4（针对 r3 二审 R3-B01—R3-B05 修订 + D019-2/3 子目录模型落点）

> 判据 = 项目最高要求（五项原文照抄，见 §0.1）。本文只出方案，不写产品代码。r4 是 `remediation-plan-m02-r3.md` 的**最小 delta**：只修 r3 独立二审（`remediation-plan-m02-second-review-r3.md`，`SECOND_REVIEW_FAIL`）的五项阻断 **R3-B01 / R3-B02 / R3-B03 / R3-B04 / R3-B05**，并按 D019 批次归属（「一层子目录入库、合并、改名 → M2（B03）收口前」）新增 §2 子目录模型落点；**二审已判定通过的部分（P1—P4 结论、FR-02 技术改法、FR-03 三处主替换串、B-03/B-04/B-06/接缝/其余 `[选择]`）不重设计、不改字**（§4 逐条带行号）。方案不重述规则原文：判据回 `02_现行规则原件_已修正/`（GM_F02.json 的 GM-006/007/008/063/079/080/565/566、G_CURRENT_EFFECTIVE_CLEAN.json[496] 的 G-CAND-518）与 `artifacts/requirements/R275-GRILL-D019.md`（LOCKED，只执行不重问），逐条落点引用 `artifacts/B03/rule-table.md` 的 `loc`/`plan` 列与 `artifacts/B03/construction-plan.md` §7 序号 150—178。原件没写的落地方式标 `[选择]`；`[选择]` 是落地方式登记、**不作为通过条件**。
> r4 不改 `src/`、`tests/`、`artifacts/B03/fill.json` 任一判定字段、`candidates/m02-tree.txt` 在档字节、任何在档报告；只给出合并稿（r1 + r2 + r3 + r4）应落笔的改法与断言形态，供编码席与后续一审/二审核对。

## 0. 绑定 + 与 r3 的覆盖关系

### 0.1 判据（项目最高要求，五项原文照抄；逐字同 r3 §0.1 L10—16）

1. 功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. 模块化：依赖单向，职责分层，领域可脱离 UI 测试。
3. 禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. 禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. 必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

五项同时成立才 PASS；不以「功能对」换「结构烂」，也不以「结构好」补「功能缺」。

### 0.2 绑定校验结果（本席实算，本轮复跑）

测量方式：Node `fs.readFileSync` + `crypto.createHash('sha256')`（全文件字节，UTF-8 无 BOM、LF 原样）。派单点名的 12 项**实算 12/12 全等**，未触发 STOP / BLOCKED。

| # | 文件 | 字节（期望 = 实算） | SHA-256（期望 = 实算） | 结果 |
|---:|---|---:|---|---|
| 1 | `artifacts/B03/remediation-plan-m02-r3.md`（待修订） | 47453 | `13465476792BDBC1DB55EA6CC01D2F81D6E87A73070E0A617AFE9B5AE9C33E3A` | **MATCH** |
| 2 | `artifacts/B03/remediation-plan-m02-first-review-r3.md` | 38267 | `7258050E7B1C0C2D09770373EF1F8296C1118B20E2E1158BC9F9378C013BC16A` | **MATCH** |
| 3 | `artifacts/B03/remediation-plan-m02-second-review-r3.md`（5 项阻断唯一问题源） | 59343 | `01ED4B1B9DCCBCD121EA7C20B6A7341CA32BD1E8609963C711CE6AE6BABC770D` | **MATCH** |
| 4 | `artifacts/B03/remediation-plan-m02-r2.md`（delta 基线） | 84066 | `4BE84C525DF2695BC7EDF7131F8E69FB99F3B9FC9CFE1F9BE81B134A9F0CE7C5` | **MATCH** |
| 5 | `artifacts/B03/remediation-plan-m02-first-review-r2.md` | 39560 | `DBABA1F53045F9B6754A307360F769F9C57BCE4F045A24B3317246DA1C39A8A9` | **MATCH** |
| 6 | `artifacts/B03/remediation-plan-m02-r1.md` | 68568 | `BE57DA66BCA549155AFC8F84723DB38EE5E5278E066891A02F083C3B46EF3BBA` | **MATCH** |
| 7 | `artifacts/B03/code-second-review-m02-r1.md`（事实源） | 116476 | `BCFE1058234EA681E1EA3E1F683DE59ED190CF6F822B29AB2FA77CA3255D0AF1` | **MATCH** |
| 8 | `artifacts/B03/construction-plan.md`（施工方案） | 59964 | `F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD` | **MATCH** |
| 9 | `artifacts/B03/candidates/m02-tree.txt`（候选，本轮零改动） | 6159 | `E4A0924955EF59BBB2A5F049BF3B6322DA2215246438F9A8DA2E801C316CDEFB` | **MATCH** |
| 10 | `artifacts/B03/fill.json`（判定字段不改） | 194675 | `3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB` | **MATCH** |
| 11 | `artifacts/B03/rule-table.md` | 363663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | **MATCH** |
| 12 | `artifacts/requirements/R275-GRILL-D019.md`（子目录裁决定源） | 8171 | `132D157B2DE14B8F3978E8D60738584EA8A3BB03192713471556624B81563697` | **MATCH** |

候选树 60 项逐项实盘比对在二审 §1.2 已全等（60/60），本轮候选文件零改动、不重出树。补充实查：

- `filePlan` 调用点复核（`Grep filePlan(` `src/`）：仅 `renamer.js:74`（`doRename`）与 `renamer.js:187`（`mergeArtistFolders`）两处，r4 改法覆盖两处且无第三调用方。
- 落盘前实查 `artifacts/B03/remediation-plan-m02-r4.md`：不存在（`TARGET_EXISTS=false`），本席独占创建，不覆盖任何在档文件。
- 本轮为纯方案落盘：未重跑探针、未重算绑定以外的事实，全部结论沿用派单点名的上一轮核验（二审报告 §3—§4 的 `N01/X1/X3/X6/N03/P1—P4` 输出原文为复现依据）。

### 0.3 与 r3 的覆盖关系表（哪节被替换、哪节保留；行号为 r3 物理行）

| r3 节（行号） | r4 处置 | 说明 |
|---|---|---|
| §0.1 五项判据（L8—16） | **原样保留** | 逐字照抄，见本文 §0.1 |
| §0.2 绑定校验结果（L18—40） | **替换** | r4 重算 12 项（新增绑定第二审报告与 D019），见本文 §0.2；r3 的 6+2 口径不改其结论 |
| §0.3 与 r2 覆盖关系表（L42—63） | **主体保留 + 五行重标** | L49（B-01「替换」→ 由 R4-01 承接）、L50（B-02「原样保留逐字不动」→ **撤回**，见修订二）、L53（B-05 保留区间 → 按 R3-B04 收窄）、L57（R3-01/02 → 被 R4-01 合并替换）、L60（r2 §6 → 由本文 §5 承接，措辞按修订四收窄） |
| §1 修订一（L71—176） | **替换**（R3-B01 / R3-B03） | `filePlan` 改「先预留、后去重 + 主图边车同次分配」（本文修订一）。P1—P4 推演结论**不改**（二审 §3.1 判「通过」，其中 P4 维持 N-06 的稳定夹具限定）；r3:162 幂等断言与 r3:170—175 断言集中 P1/P2/P3/幂等四条**原样沿用**，另补 N01/X3/X6 |
| §1 修订二（L179—232） | **保留主体 + 保留区间收窄**（R3-B04） | 二审 §3.2 判「FR-02 技术改法收口」：完整形态 L189—210、三场景推演 L216—221、第 2—5 项 L223—227、回归断言 L229—232 **逐字不动**；仅 L229「L410/L411/L413 原样保留」的重述收窄为「r2 L409—411 与 L413 保留、L412 已更新」，见修订四 |
| §1 修订三（L236—279） | **局部修订**（R3-B05） | 替换串 T2（L246）与 T4（L259）**逐字保留**；r3 的 §0.3 两行替换串（L252—253）**作废**，由本文修订五的新 T1—T3 替换；r3:278 的字面断言由八项字面断言（修订五）替换 |
| §2 `[选择]`（L283—293） | **R3-01 / R3-02 替换、R3-03 保留** | R3-01（两遍扫描）与 R3-02（边车跟随）收敛为单一取法 **R4-01**（预留 + 边车影子 + 同次配对分配）；R3-03（`restored`/`failed` 口径）逐字保留 |
| §3 不改清单（L297—317） | **主体保留 + 两条重标** | 第 1 条（B-02「逐字保留」）**撤回**——改为「保留 + R4-02 精确增量」（修订二）；第 8 条中 **R2-06（r2:498）取法显式标记被本轮替换**（修订四）；其余第 2—7、9—13 条保持 |
| §4 预期候选变化（L321—332） | **替换** | 本文 §5（改动集合按实际扩展：新增 `naming.js`、`scanner.js` 内容变化） |
| §5 五项表态（L336—353） | **替换** | 本文 §6 |
| （r3 无此节） | **新增** | 本文 §2 子目录模型（D019-2/3）——依 D019 批次归属表「一层子目录入库、合并、改名 → M2（B03）收口前」 |

合并稿（r1 + r2 + r3 + r4）的第 4 步替换串与 §0.3/§4 记录文字由本文修订五给出；r1/r2/r3 在档字节不改，r4 只登记 delta。

---

## 1. 五项修订（逐项）

> 每项结构：二审复现要点 → 修订后完整代码形态（file:line）→ 推演结果 → 第 2—5 项逐条自证 → 回归断言。总纪律仍是**同一业务规则只有一个权威实现**（第 3 项）：R3-B01 的「主图 + 边车同一次目标分配」全部在 `filePlan` 一处；R3-B02 的 `-N` 文法与二次冲突迭代全部在 `naming.js` 一处；R3-B03 是删两处无业务效果判定；R3-B04/B05 是方案文字口径收口。

### 修订一（R3-B01：no-op 预留不含边车、边车独立去重 → 预留 + 影子 + 同次配对分配）

**二审复现要点**（`second-review-r3.md` §2 R3-B01 行、§4 输出、§3.1）：

- **N01**（`N01_ORPHAN_OVERWRITE`）：来源 A 含标准名主图 `SOURCE-MAIN` + 边车 90；目标 `New` 只有孤立边车 `123 p0 New.jpg.rot=180`。r3:103—106 的 no-op 预留只查主图名、不查边车名 → 主图与边车按原名直接搬入，**覆盖 180**，`contentMultisetPreserved:false`、`targetOrphanSurvives:false`，仍返回 `ok:true`。
- **X3**（`X3_RENAMED_SIDECAR_COLLISION`）：来源 A 含 `123 p0 A.jpg=SOURCE-MAIN` + 边车 90；目标 `New` 只有孤立 `New.jpg.rot=180`（无主图）。主图改名落 `New.jpg`，边车被 r3:124 **独立去重**成 `New.jpg-1.rot` → `New.jpg` 实际配到旧目标 180，来源 90 成孤立记录，`mispairedSidecar:true`。
- **X6**（`X6_TWO_MOVES_SAME_ROT_DEST`）：A 改名项边车独立去重产出 `123 p0 New.jpg-1.rot`，恰是来源 B 真实文件 `123 p0 New.jpg-1`（非图片）的配套边车名；B 的 no-op 边车占位无条件接受该名 → **两条 move 写同一目标**，90 被 270 覆盖，`duplicateMoveDestinations:["New/123 p0 New.jpg-1.rot"]`。
- 二审整改要求：回到既有 `filePlan`，把主文件和它实际存在的边车作为**同一次目标分配**；在确定主文件最终名前同时考虑主文件名与配套边车名的真实占用，取得一组不覆盖且配对的名字再统一占位；目标目录自身真正不动的主图/边车保持零移动；跨目录搬移不得把相对名相同视为可忽略目标边车冲突；撤掉独立产生 `*.jpg-N.rot` 的路径；不得新增第二执行器或事后修边车。

**修订后改法（file:line + 完整形态）**（`[选择] R4-01`；落点 `src/server/library/renamer.js:34—55`，替换 r3 修订一的 `filePlan` 形态；调用方循环不新写判定，见下文「调用方口径」）

```js
// renamer.js:34— 改后形态（r4 完整；唯一名占用权威仍是 filePlan 一处）
function filePlan(fsOps, dir, { standardName, oldNames, taken, isSelf = false }) {
  // 边车影子不变量（在本入口建立、此后保持）：taken 内的每个 `.rot` 名，其对应主名也必在 taken 内。
  //   目标目录预置（r2 :178—180 的裸文件名）中的孤立 `.rot` 在此折算成主名影子，
  //   于是后续分配只需对主名做一次 taken.has（在 dedupeName 内部），即可同时避让「主名被占」
  //   与「配套边车名被占」两类真实占用——一组不覆盖且配对的名字，一次取得，再统一占位。
  for (const n of taken) if (isRotationSidecar(n)) taken.add(n.slice(0, -4));
  const entries = fsOps.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile());
  const present = new Set(entries.map((e) => e.name));
  const known = knownArtistNames(oldNames, standardName);
  const items = [];
  // 第一遍（预留）：算期望名；no-op 项且名（含影子）未被占用 → 主名与实存边车名同次占位。
  //   isSelf 项名必已被自身预置持有，预留是幂等登记，不查占用（P3 不自我去重）。
  for (const e of entries) {
    if (isRotationSidecar(e.name)) continue;
    const to = replaceArtistName(e.name, { oldNames, standardName }) ?? e.name;
    const sidecar = present.has(rotationSidecarOf(e.name));
    const noop = to === e.name && (isSelf || !taken.has(to));
    items.push({ from: e.name, to, sidecar, noop });
    if (noop) {
      taken.add(to);                                     // 主图与边车在同一次分配里占位
      if (sidecar) taken.add(rotationSidecarOf(to));     // 影子不变量保持（to 已同入）
    }
  }
  // 第二遍（分配）：改名项与撞名 no-op 项直接消费 dedupeName——未占用返回原名，
  //   外层不包 `if (taken.has(...))` 布尔门（R3-B03）。边车最终名恒等于
  //   rotationSidecarOf(主图最终名)，不存在独立给边车去重的路径，故不再产生 `*.jpg-N.rot`。
  const plan = [];
  for (const it of items) {
    let finalTo = it.to;
    if (!it.noop) {
      finalTo = dedupeName(finalTo, taken, known);       // 配对避让由影子不变量保证
      taken.add(finalTo);
      if (it.sidecar) taken.add(rotationSidecarOf(finalTo));
    }
    plan.push({ from: it.from, to: finalTo });
    if (it.sidecar) plan.push({ from: rotationSidecarOf(it.from), to: rotationSidecarOf(finalTo) });
  }
  return plan;
}
```

**调用方口径**：`mergeArtistFolders` 的移动规划循环保留 r3:138—147 形态（含 `isSelf && p.from === p.to` 跳过、`filePlan` 传 `isSelf`），仅两处适配：`taken` 实参从共享预置 Set 改为**每组一个分配空间**的 `takenFor(group)`（完整形态在 §2 给出，顶层组 `group===''` 即等价原预置）；`doRename:74` 同用该形态（`isSelf=false`、每组全新空 Set）。`taken` 的跨目录语义、`isSelf` 作为几何事实传参、四类判定（是否 no-op / 是否占位 / 是否冲突去重 / 边车是否移动）**只在 `filePlan` 一处**——均与 r3 相同，不在 `mergeArtistFolders` 另写去重、不建第二套 plan、不新增清洗层/旁路/兼容层/后置迁移、不新增执行器。

**推演结果**（沿用二审 §3.1 已通过的 P1—P4 口径，N01/X3/X6 为 r4 新验）

| 场景 | 输入 | 推演链 | 结果 |
|---|---|---|---|
| **P1**（`doRename`，正/反枚举序） | 旧目录 A 含 `123 p0 A.jpg`（改名）与 `123 p0 New.jpg`（no-op）；每组 `taken=∅` | 第一遍：`New.jpg` no-op 未占 → 预留；第二遍：改名项 `to='123 p0 New.jpg'` → `dedupeName` → **Pass 2: candidate `123 p0 New.jpg`，taken.has(main) true (HELD) → dedupe → `123 p0 New-1.jpg`**；no-op 项原样 | 两 move 互异；正/反序结果集与「内容→名」映射相同（二审 `P1_ENUMERATION_EQUAL true` 口径保持）；文件 SHA256 多重集不变 |
| **P2**（跨来源 no-op 撞目标同名） | 目标预置 `123 p0 New.jpg`；来源 A 同名 no-op | 第一遍 `to===from` 但影子/实名 `taken.has` 为真 → 不预留；第二遍 HELD → dedupe → `New-1.jpg` | 目标保 TARGET-ORIGINAL、来源落 `New-1.jpg`，两图俱在（二审 P2 结论沿用） |
| **P3**（目标自身主图 + `.rot`） | `isSelf=true` | 第一遍预留（幂等，不查占用）；第二遍 `noop` → 主图与边车均 `from===to` → 调用方 `isSelf && from===to` 跳过 | 零移动、无 `-N.rot` 孤儿（二审 `P3 moves:[]、anyDashRot:false` 口径保持） |
| **P4**（稳定目标再规划 `['New','New']`） | 已收敛的 New 两次入列 | 两轮均 isSelf 全预留 → 全跳过 | `ok===true`、`moved===0`、快照相同；**维持二审 N-06 限定**：仅证明稳定目标重规划零移动，不宣称原始 `['A','New']` 请求可重放 |
| **N01**（r4 新验） | 来源 A 标准名主图 + 边车；目标只有孤立 `New.jpg.rot` | 入口影子折算把孤立边车的 `New.jpg` 计入 taken → 第一遍 no-op 查 `taken.has` 为真（HELD）→ 不预留；第二遍 dedupe → `New-1.jpg`，配对边车 `New-1.jpg.rot` 空 | 主图落 `New-1.jpg`、边车落 `New-1.jpg.rot`（严格配对）；孤立 180 **原样保留**；两条 move 目标互异；内容多重集保留；无覆盖 |
| **X3**（r4 新验） | 来源 A 改名项 `A.jpg`→期望 `New.jpg` + 边车 90；目标孤立 `New.jpg.rot=180` | dedupe 候选 `New.jpg` 因影子在 taken → 推进 `New-1.jpg`（影子无 `New-1` 占用）→ 主边同占 | 主图 `New-1.jpg`、边车 `New-1.jpg.rot`=90（配对内容正确）；`New.jpg.rot=180` 不动；**不再出现 `New.jpg-1.rot` 错配** |
| **X6**（r4 新验） | A 改名项 + 边车 90；B 含非图片 `123 p0 New.jpg-1` + 配套 `.rot`=270；目标孤立 `New.jpg.rot=180` | 第一遍：B 的 no-op 对（`New.jpg-1` + `.rot`）均未占 → 预留；影子折算 `New.jpg`∈taken。第二遍：A 改名项 dedupe：`New.jpg`（影子占）→ `New-1.jpg`：主名空、配对 `New-1.jpg.rot` 空 → 落定 | move 目标四个互异：`New-1.jpg(.rot)`（A）、`New.jpg-1(.rot)`（B）、孤立 180 保留；**无两条 move 同目标**；内容多重集保留 |
| **X5**（二审已通过，复核口径） | A、B 各含同名对 `123 p0 New.jpg(.rot)`，目标空 | A 第一遍预留；B 的 no-op 查 `taken.has('123 p0 New.jpg')` 真（A 预留）→ 第二遍 dedupe `New-1.jpg`，配对 `.rot` 由影子一致避让 | 两组各自成对落位，move 目标无重复（二审 X5 结论保持） |
| **X4**（非图片边界，复核口径） | A 含 `123 p0 A.txt`、`123 p0 New.txt` 与两图 | 非图片 `replaceArtistName` 返回 null → `?? e.name` 保原名；无实存边车配对 → 预留或撞名时 dedupe 保名 | txt 保原名原内容、图片安全避让（二审 X4 结论保持；`.txt` 恰撞图片完整名在有效命名稿下不可达，不为它写分支） |

**第 2—5 项逐条**：
- 第 2 项：改法全在 `renamer.js` 既有 `filePlan`（单函数两遍 + 影子折算）；`naming.js` 对外契约只按修订二增量扩展；依赖单向不变；`filePlan` 用注入 `fsOps` + 传入 `taken` 可脱离 UI/DB 纯测。
- 第 3 项：名占用 / 是否 no-op / 冲突去重 / 边车是否移动**只在 `filePlan` 一处**；边车名不再有任何独立产生路径（`*.jpg-N.rot` 的路径被撤）；`doRename` 与 `mergeArtistFolders` 共用同一 `filePlan`；无新执行器、无事后修边车、无覆写/旁路/兼容层/后置迁移。
- 第 4 项：影子折算对应的是**盘上真实存在**的目标孤立 `.rot`（N01/X3/X6 二审实证输入），不是对上层未保证不变量的假想校验；`noop` 预留、`isSelf`、`!taken.has(to)`、`it.sidecar` 四分支各对应真实输入（P1/P2/P3/N01），无不可达分支、无「以后可能」回退；不给调用方放假公开面。
- 第 5 项：「名字是否被占用」只在 `taken`（含影子不变量）一处表示；「边车最终名」不再有第二次判定——由 `rotationSidecarOf(finalTo)` 恒等派生，主边配对事实只表示一次；改动集中在 `filePlan` 一个函数体内，小改动不牵动别处。

**回归断言**（落 `tests/integration/library/renamer.test.js`；r3:170—175 中幂等、P1、P2、P3 四条与 r2 L137—139 原样沿用，另补三条，逐条按二审 §4 输出字段核对）：
- **N01（新增）**：来源 A `123 p0 New.jpg=SOURCE-MAIN` + `.rot=90`，目标 New 仅孤立 `123 p0 New.jpg.rot=180` → `mergeArtistFolders` 返回 `ok===true`；`New/123 p0 New.jpg.rot` 内容仍 `180`（`targetOrphanSurvives===true`）；来源主图落 `New/123 p0 New-1.jpg`、边车落 `New/123 p0 New-1.jpg.rot`（断言 `to === rotationSidecarOf(主图to)` 严格成立）；移动前后全部文件内容**多重集**相等（`contentMultisetPreserved===true`）。
- **X3（新增）**：来源 A `123 p0 A.jpg=SOURCE-MAIN` + `.rot=90`（`oldNames=['A']`、标准名 New），目标仅孤立 `New.jpg.rot=180` → 结果 `New/123 p0 New-1.jpg` 配 `New/123 p0 New-1.jpg.rot`，`.rot` 内容 `===90`（**断言配对内容**，不止「没覆盖」）；目录内不含任何 `*.jpg-1.rot` 形态名；180 原样保留。
- **X6（新增）**：A 改名项 + 边车 90；B `123 p0 New.jpg-1=B-METADATA` + `.rot=270`；目标孤立 `New.jpg.rot=180` → `allMoves` 的目标路径集合**两两互异**（断言 `duplicateMoveDestinations===[]`）；四文件与孤立边车内容全部保留（内容多重集不变）；`ok===true`。
- 既有链：P1 正/反枚举两次跑结果完全相同（`P1_ENUMERATION_EQUAL`）、P2 两图俱在、P3 零移动无孤儿、幂等 `['New','New']` 第二次 `ok===true` 且快照相同（维持 N-06 稳定夹具限定文字）——四断言逐字沿用 r3:170—175，不改写字段。

---

### 修订二（R3-B02：二次冲突不互逆 → naming.js 内迭代去重增量；撤回「B-02 一字不动」）

**二审复现要点**（`second-review-r3.md` §2 R3-B02 行、§4 X1）：保留的 r2:154—161、193—205 与 `naming.js:71—79` 在「已含冲突后缀的两项再撞名」时不互逆——X1：来源 A 含 `123 p0 A-1.jpg=FIRST`、`123 p0 B-1.jpg=SECOND`（`oldNames=['A','B']`，标准名 New），两项期望名同为 `123 p0 New-1.jpg`，第二项被 r3:115 再去重为 `123 p0 New-1-1.jpg`；带 `{'New'}` 解析得 artist=`New-1-1`、collision=`''`，再改名返回 null；真实 scanner 补跑后该项进 `unattributed`，第二次 rename 后仍留旧名（`X1_REAL_SCAN_AND_SECOND_RENAME` 输出）。**本实现自产命名不能再消费**。二审要求：在既有 `naming.js` 生成/识别契约内修正二次冲突分配，使自产唯一名能被同一上下文再次识别、替换，并保留合法画师全名 `foo-1` 的完整命中优先语义；不得扩大 scanner 猜测归属、不得后置清洗；下一版必须登记 B-02 精确增量、撤回「已完全收口故一字不动」。

**修订后改法（file:line + 完整形态）**（`[选择] R4-02`；落点为合并稿 naming 块 = r2:148—205 的 `dedupeName` 位（r2:205 注释行「dedupeName 不改」**作废**，替换为下列全文）；`COLLISION`/`EMPTY_NAMES`/`resolveArtistToken`/`knownArtistNames`/`parseImageName`/`replaceArtistName`（r2:149—203）**逐字不动**）

```js
// naming.js 改后 dedupeName（r4 完整形态；第三实参可选，默认保持 r2 无上下文语义）
// 二次冲突：已知名消歧后若画师段自带冲突后缀 -N，则剥离该后缀、从 N+1 起迭代找空位——
// 产名的画师段仍是同一已知名、后缀仍是单个 -N，可被 resolveArtistToken 在同一上下文
// 再次识别与替换（生成→识别→替换闭环）。画师段无后缀时与 r2 逐字同行为：stem 末尾追加 -N；
// 合法全名 foo-1 由 resolveArtistToken 的完整命中优先保护，base 取整 stem，不削成 foo。
export function dedupeName(name, taken, knownNames = EMPTY_NAMES) {
  if (!taken.has(name)) return name;
  const dot = name.lastIndexOf('.');
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';
  let base = stem;
  let n = 1;
  const m = IMAGE_NAME.exec(name);                       // 非图片/不可解析 → 与 r2 同：stem 末追加
  if (m && m[3] !== undefined) {
    const { artist, collision } = resolveArtistToken(m[3], knownNames);
    if (collision !== '') {
      const head = m[1] + (m[2] === undefined ? '' : ` p${m[2]}`);
      base = `${head} ${artist}`;
      n = Number(collision.slice(1)) + 1;
    }
  }
  while (taken.has(`${base}-${n}${ext}`)) n += 1;
  return `${base}-${n}${ext}`;
}
```

配套增量（B-02 精确登记，仅此两条，不触其余正文）：
1. `knownArtistNames`（r2:165 形态）加 `export`——供 `filePlan` 构造 `known` 传入 `dedupeName`；函数体逐字不动。
2. 调用行：`filePlan` 的分配遍按修订一形态传 `(finalTo, taken, known)`；`scanner.js` 的 `parseImageName(name, new Set([folder.rel_path]))`（r2:208）**不改**；`replaceArtistName` 内部带上下文调用**不改**；`dedupeName` 其余调用方与无上下文默认 `EMPTY_NAMES` 保持。

**推演结果**
- X1 闭环：`A-1`/`B-1` 两项期望同为 `123 p0 New-1.jpg` → 第一项未占直接落名；第二项 `taken.has` 真 → `resolveArtistToken('New-1', {A,B,New})` → `{artist:'New', collision:'-1'}` → base=`123 p0 New`、n=2 → **`123 p0 New-2.jpg`**。真实 scanner 扫 New：两项分别解析 artist=`New`（collision `-1`/`-2`），`unattributed` 为空；再改 New→Next：`replaceArtistName` 保留各自 collision → `Next-1.jpg`、`Next-2.jpg`，全程单一 `-N`、无 `-1-1`，每轮归属成立。
- `foo-1` 全名保留（二审要求的语义）：已知名含 `foo-1`，`dedupeName('123 p0 foo-1.jpg', 占用集={'123 p0 foo-1.jpg'}, {'foo-1'})` → `resolveArtistToken('foo-1', {'foo-1'})` **完整命中优先** → collision=`''` → base=stem → `123 p0 foo-1-1.jpg`；再解析该 token：完整未命中、剥 `-1` 后 base=`foo-1` 命中 → `{artist:'foo-1', collision:'-1'}` → 全名未被误拆，闭环可再消费。
- r2:210 互逆链逐字保持：`dedupeName('123 p0 New.jpg', {'123 p0 New.jpg'})`（无上下文默认）仍 `= '123 p0 New-1.jpg'`——默认参不改变既有断言。
- 撤回声明：r3:50「§1 B-02 原样保留、逐字不动」与 r3:303 第 1 条「逐字保留」**自 r4 起作废**，改为「B-02 保留，仅 `dedupeName` 一节按 R4-02 替换 + `knownArtistNames` 加 export」；二审 §6 对 B-02 的判定「字面保留成立，但这份原段无法处理 X1 的二次冲突结果，不能继续以旧『已收口』替代验证」即据此登记。

**第 2—5 项逐条**：
- 第 2 项：增量只在 `naming.js` 既有 `dedupeName` 函数体内 + 一个 export 关键字；`scanner`/`renamer` 只调用不解释 `-N`；纯函数可脱离 UI 测。
- 第 3 项：`-N` 文法仍只有 `COLLISION`/`resolveArtistToken` 一处权威（生成端消费同一 `resolveArtistToken`），撤销 r2:205「不改」行不是覆写而是**同一职责的取法替换**；不扩大 scanner 猜测、不加后置清洗层、不新增公开参数以外的面。
- 第 4 项：`collision !== ''` 分支对应 X1 真实二次冲突输入；`m === null` 分支对应非图片真实输入（X4 的 `.txt`）；默认 `EMPTY_NAMES` 对应「解析语法」职责（r2 既有分界，非新回退）；不给不存在的东西加校验。
- 第 5 项：二次冲突的「下一个可用名」只由 `dedupeName` 一处生成；`resolveArtistToken` 的解译语义不改，生成端复用而非另写；改后缀迭代只动一个函数。

**回归断言**（落 `tests/unit/library/naming.test.js` + `tests/integration/library/renamer.test.js`）：
- 单元（新增三条）：`dedupeName('123 p0 New-1.jpg', new Set(['123 p0 New-1.jpg']), new Set(['New'])) === '123 p0 New-2.jpg'`；`dedupeName('123 p0 foo-1.jpg', new Set(['123 p0 foo-1.jpg']), new Set(['foo-1'])) === '123 p0 foo-1-1.jpg'`；`parseImageName('123 p0 New-2.jpg', new Set(['New']))` 得 `artist='New'`、`collision='-2'`，且 `replaceArtistName('123 p0 New-2.jpg', {oldNames:['New'], standardName:'Next'}) === '123 p0 Next-2.jpg'`。r2:210 四条互逆断言与 r2:219—220 `foo-1` 断言**逐字保留**。
- 集成（二审点名的闭环断言，新增）：来源 A 含 `123 p0 A-1.jpg=FIRST`、`123 p0 B-1.jpg=SECOND`，`oldNames=['A','B']` 合并进 New → 目标名集合 `{123 p0 New-1.jpg, 123 p0 New-2.jpg}`、内容各归 FIRST/SECOND、**不含 `-1-1` 形态**；`scan()` 后 `unattributed` 为空；再执行 New→Next 目录改名 → 两项均落 `Next/123 p0 Next-1.jpg`、`Next/123 p0 Next-2.jpg`，`scan()` 仍全归属。即「`A-1`、`B-1` 同时改为 New 后再 scan、再改 Next」逐段成断言。

---

### 修订三（R3-B03：删两处无业务效果的判定——外层布尔门与解析布尔门）

**二审复现要点**（`second-review-r3.md` §2 R3-B03、§3.1 专项）：r3:115 的外层 `if (taken.has(finalTo))` 与 `dedupeName` 自身首行重复同一判定（`N03_PREDICATE_TRACE`：撞名时同一原名 `has` 检查两次，直接调用结果相同、少一次重复判定）；r3:98—99 的 `parseImageName(e.name)` 无上下文调用只贡献真值，而 `replaceArtistName`（r2:196—197）本就负责解析与「不可解析返回 null」——两处均无独立业务效果。二审 §5 将一审 N-03 **改判阻断**：「第 2—5 项与功能并列，不能因行为相同或基线已存在而列为 PASS 后顺手处理」。

**修订后改法（file:line）**：无新代码块——两条删减已内建于修订一的 `filePlan` 完整形态：
1. 分配遍直接 `finalTo = dedupeName(finalTo, taken, known)`，**不包** `if (taken.has(finalTo))`；`dedupeName` 未占用即返回原名（`naming.js:72` 既有首行），去重与否由命名函数自决。
2. 期望名一行 `const to = replaceArtistName(e.name, { oldNames, standardName }) ?? e.name;`——`filePlan` 内**不再有**仅作布尔门的 `parseImageName` 调用；「是否可处理 / 是否需要替换」由命名模块独占判定。预留遍保留的 `taken.has(to)` 不是布尔门重复：它回答「这个原名该不该预留」的**分类**问题（P2 证明「相对名相同」不能替代 noop 分类，二审 §3.1 noop/taken 专项），与 dedupe 的「名字推进」判定不是同一事实。
3. 修改的是既有函数体内分支与既有断言集，**不另建帮助层**（`groupNames` 见 §2，服务子目录枚举形态，不是判定包装）。

**推演结果**：X4 实证非图片项 `replaceArtistName` 返回 null → `?? e.name` 保原名，行为与 r3 布尔门版完全一致（二审 X4 输出 `txtParse:null、txtReplace:null` 的语义入口就是这一行）；`N03_PREDICATE_TRACE` 第二行场景（`New.jpg` 被占）在新形态下 `has` 调用由一次门 + dedupe 内部一次降为 dedupe 内部一次，结果名同为 `New-1.jpg`。

**第 2—5 项逐条**：第 2 项——删减在 `filePlan` 体内，职责分层不变；第 3 项——删的是重复表示（第 5 项违例），不新增任何实现；第 4 项——删后无空分支残留，`dedupeName` 首行守卫是既有权威判定非新校验；第 5 项——「是否占用」恢复为 `dedupeName` 消费 `taken` 一处判定，两处冗余表示消除，改动即删两行、不改其它。

**回归断言**：既有断言不删——`tests/integration/library/renamer.test.js` 的 X4 场景（两个 `.txt` 保原名原内容、两图避让）与 `tests/unit/library/naming.test.js` 的 `isImageFileName('456 A.txt')===false` 等 r2:222 清单逐条照跑；文本断言一条：合并稿 `filePlan` 形态中 `parseImageName` 出现次数为 0（`Grep` 于方案文本与后续实现文件双核），`if (taken.has(` 布尔门包装出现次数为 0。

---

### 修订四（R3-B04：R2-06 取法双口径、B-05 保留区间矛盾、§6「整段不动」越界——显式登记替换与收窄）

**二审复现要点**（`second-review-r3.md` §2 R3-B04、§6）：
- r2:498 的 R2-06 取法规定 `to === e.name` **一律**不进入 `taken.has`/`dedupeName`，适用范围未限目标目录自身；r3:103—108 对跨来源同名 no-op 要求去重——对 P2 真实输入，旧取法指向覆盖、新取法指向保留两图。r3:57、285、310、317 却宣称 R2-06「不改选、逐字保留」→ 同一输入两份相反且均声明有效的取法，执行席没有单一决定。
- r3:53 声称保留 r2:398—413 逐字不动，r3:231 又要求替换其中 L412 → 两条相反改动命令。
- r3:261 声称 r2 §6「全部逐字不动」，r3:60 又声明替换整个 §6 → 「某个口径不变」被写成「整段正文不变」。
- 二审 §5 将一审 N-05 改判阻断；§8 第 3 项表态判「尚不满足单一有效权威」。

**修订后改法（记录文字，全部落 §0.3 覆盖表与 §4 不改清单）**：
1. **R2-06（r2:498）取法显式标记「被本轮（R4-01）替换」**：合并稿中 no-op 的唯一有效算法只有修订一的「预留 + 影子 + 同次配对分配」一种；`to === e.name` 不再「一律不查 taken」，而是「名（含边车影子）未被占用才预留；被占用则进第二遍去重」——这正是 P2/N01 修复的核心。r2:498 表行、r2 其「不进入 `taken.has(to)`/`dedupeName`」文字与理由列**保留可追溯，但其取法自 r4 起失效、不作为施工依据**；r3:310/317 的「不改选」声明相应作废（在 §0.3 表与本节双处指向同一登记，事实只此一份）。R2-01—R2-05 不改选。
2. **B-05 保留区间收窄**：r3:53 的「r2 L326—413 中 L398—413 逐字不动」收窄为：保留 = r2 L326—397 主体（含 r2:397 `recovered` 定义，FR-02 技术改法已收口）+ r2 L400—411（推演表与前两条断言）+ r2 L413（F07_BACKUP 与 `targetConflict` 口径）；**更新 = r2 L398—399 的保留声明不覆盖 L412；r2 L412 按 r3 修订二更新为 `failed.relPath===sourceRelPath` 钉死版，并新增 `restored` 内容断言**——该「更新 L412 + 新增 restored 断言」在 r4 §0.3（L53 行处置）与本节明确登记，不再出现「区间保留」与「行更新」并存。
3. **§6 措辞收窄**：r3:261 的「§6 全部逐字不动」在 r4 重述为「**B-07 验证载体口径不变**（静态组合根接线断言 + 受控 tick / 真实路由行为断言，R2-04）」；r2 §6 正文由 r3 §4、r3 §6 行（r3:60）与本文 §5 逐轮替换，属覆盖登记而非矛盾。
4. 原 r1/r2/r3 在档报告字节不改；替换与失效只发生在新方案对覆盖范围的明确登记（二审 §2 R3-B04 要求的正是登记，不是回填）。

**推演结果**：合并稿执行席读到的 no-op 算法只有修订一一种（旧 R2-06 行已标失效）；B-05 断言集只剩一处声明（本文 §0.3 修订二保留行 + 本节收窄），`L412 更新` 与 `restored 新增` 均可核；§6 的「不变」只限验证载体口径，不再与「整段替换」冲突。

**第 2—5 项逐条**：第 2 项——纯方案记录层修订，不触产品分层；第 3 项——消除「两份相反取法同时有效」正是恢复单一权威，不新增机制；第 4 项——不为已失效取法补写兼容说明或第二份定义；第 5 项——覆盖/失效在 §0.3 与本节各登记一次且指向同一行号，改失效范围只动登记行。

**回归断言**（文本一致性核验，非产品行为断言）：合并稿中 (a) 「`to === e.name`」相关施工句唯一出现处为修订一形态（预留+影子），r2:498 行带「被 R4-01 替换（失效）」标注；(b) B-05 保留声明与 L412 更新声明的行号区间不相交（L398—411 与 L413 保留、L412 更新唯一）；(c) 全文无「§6 全部逐字不动」表述，仅存在「B-07 验证载体口径不变」。

---

### 修订五（R3-B05：§0.3 替换串与字面断言不一致——对齐后逐字重给）

**二审复现要点**（`second-review-r3.md` §2 R3-B05、§3.3）：r3:278 要求合并稿 `§0.3` 含完整字面串 `第 4 步按 R2-04 替换括号`，但 r3:252—253 给出的 §0.3 替换行只含「第 4 步单独替换」与「按 R2-04 把…改为…」，独立字符串检查 `literalRequestedForSection03Present=false`——按本文字执行必红。二审 §5 将一审 N-02 改判阻断。

**修订后改法**：保留 r3 的两条已验主替换串（T2、T4），作废 r3:252—253 两行，替换串与被要求字面串对齐。合并稿共四处替换（T1—T4 逐字给出，不靠编码席取舍）：

**T1 —— r2 §0.3 L60 行替换为两行**（r4 新行，替换 r3:252—253 的第一行与第二行前半）：

```
| §4 第 1—3、5—7 步、第 9 步 | **原样保留** | 施工顺序、依赖、候选重出与回审口径不变；第 4 步单独替换 |
```

**T2 —— r2 §0.3 紧随新增一行**（替换 r3:253 的旧行；含被断言要求的整串）：

```
| §4 第 4 步括号（r1 L513） | **替换（仅括号）** | FR-03；第 4 步按 R2-04 替换括号：把「含 VM 实跑未改写 `main.js`」改为「静态组合根接线断言 + 受控 tick / 真实路由行为断言」 |
```

**T3 —— 合并稿 §4 第 4 步整步**（与 r3:246 逐字相同，不改一字）：

```
4. **scanner 两时机（依赖 3 的装配注入）**：`src/server/library/scanner.js` 抽 `syncFolders()`/`scanFiles()`、`scan()` 复用；回归断言落 `tests/integration/library/scanner.test.js`（静态组合根接线断言 + 受控 tick / 真实路由行为断言）。
```

**T4 —— 合并稿 §4 结尾句**（与 r3:259 逐字相同，不改一字）：

```
§4 第 1—3、5—7 步与第 9 步原样保留；第 4 步按 R2-04 替换括号（去掉 VM 实跑，改为静态组合根接线断言 + 受控 tick / 真实路由行为断言）；第 8 步按上文替换。
```

r2:60 原行、r2:555 原末句、§4 反转表 L514—553、装配参数段 L508—512、r2 §1 B-04 L323、§4 L538 处置不变（二审 §3.3 已判三处主替换正确）；B-07 已定的「静态接线 + 受控 tick / 真实路由」验证路线保留并重新执行文本一致性检查。

**八项字面断言**（替换 r3:278—279 的断言；以 T1—T4 应用到临时 r2 工作文本后的合并稿为检查对象，逐字命中，前轮实跑 8/8 True）：

1. 合并稿 §4 第 4 步 含 `（静态组合根接线断言 + 受控 tick / 真实路由行为断言）。`
2. 合并稿 §4 第 4 步 **不含** `VM 实跑`
3. 合并稿 §4 第 4 步 **不含** `--experimental-vm-modules`
4. 合并稿 §4 第 4 步 **不含** `vm.SourceTextModule`
5. 合并稿 §0.3 **含** `第 4 步按 R2-04 替换括号`（由 T2 满足）
6. 合并稿 §0.3 **含** `第 1—3、5—7 步、第 9 步`（由 T1 满足）
7. 合并稿 §4 结尾 **含** `第 1—3、5—7 步与第 9 步原样保留；第 4 步按 R2-04 替换括号`（由 T4 满足）
8. 合并稿 §4 结尾 **不含** `第 1—7 步与第 9 步原样保留`（T4 以「第 1—3、5—7」起头，原句被整句替换）

**第 2—5 项逐条**：第 2 项——只动方案文本四串与断言清单，不动验证载体与产品分层；第 3 项——对齐的是方案自身的断言与替换串，不新建第二套载体、不复活 VM harness；第 4 项——八项逐字检查全部可执行、无并列两个期望值、不留「编码席酌情」缝隙；第 5 项——字面串在 T2/T4 各出现一次、断言引用串只列一次，同一事实不复制第三处。

**回归断言**：八项字面断言即回归本体；r3:279 的既有载体断言（`domain-boundary.test.js:28—33` 无 `fs.watch`、`scanner.test.js` 受控 tick、`npm test` 全量 `node --test`、基线 132 不作阈值）原样执行。

---

## 2. 子目录模型（D019-2 / D019-3）

> 依据：`artifacts/requirements/R275-GRILL-D019.md`（8171 B，绑定 §0.2 #12）§D019-2、§D019-3 与其「铁律第五条验收方式」；批次归属表点名 `library/scanner.js`、`library/renamer.js`。本节只登记**落点与形态**，不重述裁定原文；D019-1/D019-4（UI、下载、`.rot` 写入时机）属 B05/B06，不在本批动。

### 2.1 落点（两处权威 + 不可避免的路径形态适配）

| 变更 | 落点（file:line） | 性质 |
|---|---|---|
| 目录枚举唯一权威 | `src/server/library/scanner.js` `scanFolderFiles`（现盘 `:11—43`，r2 合并稿 `:22` 带上下文解析行）内把文件循环扩为「顶层 + 一层子目录」两种形态，**同一函数内**完成；`scan()` 的根目录枚举（`:55—59`）与文件夹建档**不改**，子目录不建档、不进 `repo.upsertFolder`、不是展示单位（D019-2） | 枚举一处；未在 `routes.js`、`presence.js` 另写一套 |
| 合并分组唯一权威 | `src/server/library/renamer.js` 新增文件内私有函数 `groupNames(fsOps, dir)`（`filePlan` 之后）：返回 `['']`（顶层）+ 每个直接子目录名；**只枚举一层，不递归**。`mergeArtistFolders` 的循环按组调用同一 `filePlan`，每组一个分配空间 `takenFor(group)`；子目录名按 D019-3 **一一对应**（源组名＝目标组名），不猜测、不合并不同名子目录 | 分组一处；`filePlan` 仍是名占用/边车唯一权威（修订一），分组不产生第二套判定——`groupNames` 服务子目录枚举形态，不修补重复判定，不属 R3-B03 禁止的帮助层 |
| 路径形态适配（不可避免，无判定） | 相对路径构造收敛到一个文件内小助手 `rel(folder, group, name)`（`renamer.js`，`group===''` 时退化为既有 `${folder}/${name}`）；目标组目录存在性 `mkdirSync(dst, { recursive: true })`；来源空子目录 rmdir；`doRename`/`mergeArtistFolders` 的 `relUpdates` 复用既有形态 | 只是路径拼接/建目录/清空目录的形态适配；不新增校验、不新增判定、不新增公开面 |

### 2.2 完整形态（`renamer.js` 合并与改名循环，r4）

```js
// renamer.js 新增私有函数（紧随 filePlan；[选择] R4-03）
function groupNames(fsOps, dir) {
  const groups = [''];                                   // '' ＝ 顶层分配空间
  for (const e of fsOps.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) groups.push(e.name);             // 仅一层（D019-2）；更深层不枚举、不移动
  }
  return groups;
}
const rel = (folder, group, name) => (group === '' ? `${folder}/${name}` : `${folder}/${group}/${name}`);

// mergeArtistFolders 移动规划段（替换 r2 :178—192；:166—177 前置与 :193 之后 moveAll/回退口径不变）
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
for (const folder of sourceFolders) {
  const srcDir = path.join(root(), folder);
  const isSelf = folder === targetName;
  for (const group of groupNames(fsOps, srcDir)) {
    const srcGroup = group === '' ? srcDir : path.join(srcDir, group);
    const plan = filePlan(fsOps, srcGroup, { standardName, oldNames, taken: takenFor(group), isSelf });
    for (const p of plan) {
      if (isSelf && p.from === p.to) continue;             // r3:143 行逐字保留
      allMoves.push({ from: path.join(srcGroup, p.from), to: path.join(targetDir, group, p.to) });
      relUpdates.push({ oldRel: rel(folder, group, p.from), newRel: rel(targetName, group, p.to) });
    }
  }
}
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

```js
// doRename（替换 :70—84 的规划与旧目录删除；:71—72 与 :86—100 的事务/回退结构不变；[选择] R4-04）
fsOps.mkdirSync(newDir);
let createdNewDir = true;
try {
  const moves = [];
  for (const group of groupNames(fsOps, oldDir)) {
    const srcGroup = group === '' ? oldDir : path.join(oldDir, group);
    const dstGroup = path.join(newDir, group);
    if (group !== '' && !fsOps.existsSync(dstGroup)) fsOps.mkdirSync(dstGroup);
    // 每组全新空 taken：newDir 刚建、逐组为空；P1 语义（两遍预留后分配）在每组内原样成立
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
  // 旧目录删除**不能再无条件**：被搬空的子目录先 rmdir，随后仅当 oldDir 枚举为空才 rmdir。
  // 更深层残留（多层嵌套，D019 明确不支持）→ 保留 oldDir，不强删、不为其新增清理/迁移机制（第 4 项）。
  for (const e of fsOps.readdirSync(oldDir, { withFileTypes: true })) {
    if (e.isDirectory() && fsOps.readdirSync(path.join(oldDir, e.name)).length === 0) fsOps.rmdirSync(path.join(oldDir, e.name));
  }
  if (fsOps.readdirSync(oldDir).length === 0) fsOps.rmdirSync(oldDir);
  createdNewDir = false;                                   // newDir 已接管画师目录；oldDir 若有残留不影响该判定
  // repo.transaction（setFolderRelPath + 逐条 setFileRelPath）与 catch 收敛段维持现盘 :86—100 形态，
  // relUpdates/moves 携带的 oldRel/newRel 已含子目录段，记录同步无需第二处逻辑。
```

`scanner.js` 侧：`scanFolderFiles` 文件循环外层加「顶层 + 一层子目录」两形态枚举（§2.1 表点名此处为唯一枚举权威），循环体 573/572 两判据与 `repo.upsertFile` **逐字不动**；解析调用保持 r2:208 `parseImageName(name, new Set([folder.rel_path]))`——**子目录名不进已知名集合**（D019-2 归属判据不变：文件名画师段仍须等于画师目录名，子目录不参与解析）；`relPath` 相应为 `${folder.rel_path}/${name}` 或 `${folder.rel_path}/${sub}/${name}`。

### 2.3 零改动清单（逐项理由）

| 文件 | D019-2/3 视角 | 理由 |
|---|---|---|
| `library/presence.js` | **零 D019 增量** | `check()` 逐记录 `path.join(root, f.rel_path)`（现盘 `:23`），`rel_path` 天然携带子目录段；存在性核查不需要知道层级。其 r2 §6 在册改动（SR-M2-06）与本节无关，按 r1/r2 口径执行 |
| `library/repair.js` | **零 D019 增量** | 迁移循环已 `fsOps.mkdirSync(path.dirname(dstAbs), { recursive: true })`（现盘 `:75`），备份/回滚/UNIQUE 全按绝对路径与 `rel_path` 字符串走；子目录目标天然可落。其修订二在册 catch 改动（FR-02）保持 |
| `library/removal.js` | **零改动** | 只做画师级记录清理（`deleteFilesForArtist`/`deleteFolder`），不枚举目录、不触碰文件路径 |
| `library/routes.js`、`main.js`、`identity/*` | **零 D019 增量** | 路由透传 `rel_path`；组合根只管生命周期；身份域与目录几何无关（接缝表 r2:456—472 不新增行） |
| `naming.js`（除修订二增量外） | **零 D019 增量** | 命名函数按文件名工作，不含目录知识；子目录名不解析是 scanner 传参问题（§2.1），不是命名语法问题 |

### 2.4 与修订一的兼容推演（子目录内同样「不覆盖且配对」）

- `A/2` + `B/2` → `New/2`：两组文件进**同一** `takenFor('2')` 分配空间——A 组先预留/分配，B 组同名 no-op 撞 A 已占名 → dedupe；组间（`2` 与 `old`、顶层）互不干涉，因影子不变量与 `dedupeName` 都只作用于传入的那一个 Set。目标 `New/2` 不存在时由 `mkdir` 形态建立（仅当有文件落组），仅一侧存在的子目录原样保留。
- 子目录内同名冲突保两份（D019-3 引用 GM-006）：`A/2/123 p0 A.jpg` 与 `B/2/123 p0 A.jpg`（各自带 `.rot`）合并 → 期望名相同 → 后者 dedupe 至 `New-1` 配对名，两文件两 `.rot` 俱在、内容多重集不变、move 目标互异（与修订一 X5/N01 推演同链路，仅分配空间换为组 Set）。
- 改名保持路径：`doRename` 对每个组循环内 `group` 名不改（子目录名不参与画师名替换），仅文件名内画师段替换 + `oldRel/newRel` 带组段 → `New/2/123 p0 New.jpg` 型记录逐条 `setFileRelPath`。
- 目标组内孤立 `.rot`（如 `New/2/x.jpg.rot` 无主图）：由该组 `takenFor('2')` 预置收集，进 `filePlan` 入口影子折算——N01/X3/X6 的避让在子目录组内同样成立，无特判分支。

### 2.5 断言（落 `tests/integration/library/renamer.test.js` + `tests/integration/library/scanner.test.js`；对应 D019 验收断言 1/4/5/6）

1. `画师/2/x.jpg`、`画师/old/y.jpg` 经 `scan()` 均有记录且 `rel_path` 含子目录段；子目录自身不产生 folder 行（验收 1）。
2. 子目录内不可解析图片 → 不移动、不入瀑布流、进 `unattributed`（人工核对清单）；`.rot` 边车不单独入库（验收 4；D019-2 边车配对条款）。
3. `A/2` 与 `B/2`（含同名冲突文件）合并 → `New/2` 内两侧文件俱在、同名冲突按 `dedupeName` 保两份、内容多重集不变、move 目标互异、`.rot` 严格等于最终主图名加 `.rot`（验收 5 + 修订一字段复用）。
4. 画师改名后 `New/2/...` 的组段不变、仅文件名画师名与 `rel_path` 更新；`old`/`not yet` 等任意名子目录同等处理（白名单不存在，D019「未由本裁决决定」节）。
5. 铁律第五条计量：本批「新增一层子目录支持所改动的函数」仅 `scanFolderFiles`（枚举）与 `renamer.js` 的分组两处（`groupNames` + 两处调用循环），`presence/removal/routes/main` 零改动可 diff 核。

---

## 3. 新增 `[选择]`（4 项：R4-01—R4-04）

> 三个既有 `[选择]` A/B/C、`construction-plan.md` §10 C1—C12、§10.1 D1—D3、R2-01—R2-05、R3-03 **不变选**；R2-06、R3-01、R3-02 的处置见 §0.3 与修订四（R2-06 失效登记、R3-01/02 被 R4-01 合并替换）。以下 4 项为原件/D019 未规定的落地方式登记，**均不作通过条件**；判据只回 02 原件、D019 原文与 §0.1 五项。

| # | `[选择]` 事项 | 取法 | 理由 | 替代方案（及不取原因） |
|---|---|---|---|---|
| **R4-01** | 名占用与边车配对分配（R3-B01/R3-B03） | `filePlan` 单函数两遍：入口把 `taken` 中 `.rot` 折算主名**影子**（不变量：边车名被占 ⇒ 对应主名被占）；第一遍为名（含影子）未占的 no-op 项预留「主名 + 实存边车名」，第二遍对改名项/撞名 no-op 项**直接** `dedupeName` 并把 `rotationSidecarOf(finalTo)` 同次占位；边车无独立去重路径 | 二审要求「主文件与它实际存在的边车作为同一次目标分配」「撤掉 `*.jpg-N.rot` 路径」；影子不变量使配对避让折叠进 dedupe 对主名的一次判定，避免在 `filePlan` 外再包一层配对检查（那正是 R3-B03 判掉的重复判定）；P1/P2/P3/P4 结论逐条复核不变（§1 推演表） | (a) r3 形态（预留不含边车 + 边车独立 dedupe）——即 N01/X3/X6 三处覆盖/错配实证；(b) 在分配处加显式 `while (taken.has(main) || taken.has(main+'.rot'))` 双层判定——配对占用散成两处、且重复 `dedupeName` 职责（第 3/5 项）；(c) 事后修边车或第二执行器——二审明令禁止；(d) 合并前全目录预扫描建「边车冲突表」——新旁路层，第 3 项禁止 |
| **R4-02** | 二次冲突迭代去重（R3-B02） | `dedupeName(name, taken, knownNames = EMPTY_NAMES)`：占用命中后先用 `resolveArtistToken` 解译画师段，带 `-N` 后缀则剥离后缀从 N+1 起迭代到空位；无后缀（含完整命中 `foo-1`）沿用 r2 追加 `-N` 行为；`knownArtistNames` 加 `export` 供 `filePlan` 传参 | X1 实证 `New-1 → New-1-1` 不再被同上下文识别（artist 变 `New-1-1`、二次改名返回 null、scan 进 unattributed）；在既有生成/识别契约（`COLLISION` 一处文法）内闭合，`foo-1` 完整命中优先语义保留；默认参使 r2:210 互逆链逐字保持 | (a) 后缀放编号段（`123-1 p0 New.jpg`）——r2 R2-05 (b) 已排除；(b) scanner 端猜测归属或扫后清洗——二审明令禁止、第 3 项；(c) 限制合并输入「不得含已带后缀名」——给不存在的输入加校验，第 4 项；(d) 保留 `-1-1` 并在 `resolveArtistToken` 里特判多段后缀——把语法歧义扩成第二套解释，违反 `-N` 单文法 |
| **R4-03** | 子目录分组与每组独立分配空间（D019-2/3） | `renamer.js` 私有 `groupNames`（一层目录枚举）+ `groupTaken` Map：`mergeArtistFolders`/`doRename` 按「顶层 + 每个一层子目录」调用**同一个** `filePlan`；组名一一对应、不猜测；子目录名不进 `knownNames`/不改名 | D019 批次归属点名 renamer；铁律第五条要求「合并的同名子目录处理只有一处（renamer.js 的分组合并）」——`groupNames` 是该「一处」的枚举形态，名占用判定仍只在 `filePlan`，**不属于 R3-B03 禁止的帮助层**（它不包装重复判定，它划定分配空间）；命名空间按目录划分是文件系统事实 | (a) 整目录 `renameSync` 搬子目录——组内逐文件改名/冲突/`.rot` 配对与逐记录 `setFileRelPath` 无法进行；(b) 展平子目录进顶层——违反 D019-3「按子目录名一一对应」；(c) 在调用方按路径前缀事后分组修 plan——第二套判定，第 3 项；(d) scanner 与 renamer 各写一份子目录枚举——违反铁律第五条「枚举一处权威」 |
| **R4-04** | 旧目录/源目录收敛口径（D019-3 改名） | `doRename`：`moveAll` 后先 rmdir 已搬空的一层子目录，再**仅当 `readdirSync(oldDir).length === 0` 才 rmdir oldDir**；残留（多层嵌套等 D019 明确不支持形态）保留原样，不强删、不新增清理/迁移；`createdNewDir=false` 移到条件删除之后、事务之前。合并侧同款：先空子目录、后「空才删」源目录（保留 r2 `:195—199` 守卫） | 现盘 `renamer.js:83` 的无条件 `rmdirSync(oldDir)` 在保留子目录形态下必抛 `ENOTEMPTY`，且抛出点在 `moveAll` 成功之后——会把已迁移文件留在 newDir、旧目录未清、整体落入失败分支（状态分裂）；条件化是唯一能让「目录整体改名、子目录名与相对路径不变」成立的最小改法 | (a) 保留无条件 rmdir + catch 吞错——把结构错误藏进容错，第 3/4 项；(b) 为深层嵌套写递归展平/清理——D019 明确不支持多层，禁止给不存在的需求写回退（第 4 项）；(c) 改名前先整树校验「无子目录才走 doRename」——把几何事实升成前置门槛，界面/抓取无关且新增判定 |

**与二审 5 项对应关系**：R3-B01 → R4-01（+§2 组空间）；R3-B02 → R4-02；R3-B03 → R4-01 取法内含（删两门），不另立选择；R3-B04/B05 → 方案记录层收口，无工程决定，不新增 `[选择]`。新增 `[选择]` 合计 **4 项**。

---

## 4. 不改清单（r3 已通过项逐字保留；行号为 r3 物理行，r2/r1 引用保持原标注）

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

## 5. 预期候选变化

- `artifacts/B03/candidates/m02-tree.txt` **重出**：仍 60 项、**0 新增 / 0 删除**（无新文件；`groupNames`/`takenFor`/`rel` 为 `renamer.js` 文件内私有形态，不产生新路径）。本方案不预填哈希（编码席实算后写入，按 AGENTS §5 内容层重绑定）。
- **相对 r3 §4（r3:324—329）的改动集合扩展，但仍在 r2 §6 的 15 文件范围内**：内容变化文件由 4 个增至 **6 产品 + 3 测试**：
  1. `src/server/library/renamer.js`（修订一 filePlan 形态 + §2 分组/`doRename`/`mergeArtistFolders`/源清理）
  2. `src/server/library/naming.js`（修订二 `dedupeName` 迭代形态 + `knownArtistNames` 导出；r2 §6 第 1 条原在册）
  3. `src/server/library/scanner.js`（§2.1 一层子目录入库枚举；r2 §6 第 3 条原在册，B-02/B-04 改动不变）
  4. `src/server/library/repair.js`（承 r3 修订二，catch 两行口径，无 D019 增量）
  5. `tests/integration/library/renamer.test.js`（N01/X3/X6 + D019 断言 3/4 + 修订二集成闭环 + P1/P2/P3/幂等沿用）
  6. `tests/unit/library/naming.test.js`（迭代去重三条 + r2 互逆链/`foo-1` 断言保留）
  7. `tests/integration/library/scanner.test.js`（D019 断言 1/2；B-04 受控 tick 与静态接线断言不动）
  - 其余在册文件（`presence.js`、`routes.js`、`main.js`、`identity/routes.js`、`routes.test.js`、`presence.test.js`、`identity routes 测试`、`removal.test.js` 的 `:96` 一行）改动范围与 r2/r3 口径**一致，本轮不再触碰**。
- `construction-plan.md:692` §11 行仍按 r2 §1 B-04 第 6 点口径更新（内容层）；D019-2/3 的新增影响面以 §2.1 表为登记处。
- `artifacts/B03/fill.json` 判定字段**不改**；三校验（`node tools/verify-batch-plan.mjs`、`verify-schedule.mjs`、`verify-batch-table.mjs B03`）末行仍 PASS；`npm test` 断言数因 N01/X3/X6 三条 + 迭代去重三条 + 闭环一条 + D019 五条上升，`fail 0`（基线 132 不作阈值）。
- 本方案不宣布 PASS；候选落盘后按 r2 §4 第 9 步重走完整一审 + 二审。

---

## 6. 五项逐条表态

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
