# B05 施工方案 · 整改 r3（闭环 `B05P-E11`，只改方案文档）

`MODE: 局部 Edit`（执行席位，非审核席）。判据＝`AGENTS.md` 顶部五项原文（派单已逐字给出），PASS 须五项同时成立。

**受审对象**：`artifacts/B05/construction-plan.md`
- 改前：`125979 B` / SHA-256 `6996a8db170110d9d8a92263b45bbc094d1778ae2980892b29fd413593eb83b3` / `wc -l 712`（`split` 713，含末尾空行）——沿用一审 r3 L5 受审值、与整改 r2 改后值逐字一致（两处独立记录）。
- **改后：`126613 B` / SHA-256 `1e3f31c89ff06254ada9d33b8f0f5db8ad48fd93a7fec73f49e4cc2a8ef97c64` / `wc -l 713`（`split` 714，含末尾空行）。净 `+1 行 / +634 B`。**
- 仅 5 次 `Edit` 局部替换（第 6 处条件未成立，见 §1 #6）；未改 `src/`、`tests/`、`fill.json`、`rule-table.md`、`SCHEDULE.md`、`tools/`、CSV；无 `Write` 整篇重写、无删章增章、无新建代码文件、无 `git checkout/reset/stash`、无 `npm install`/build/`dist/`。
- 派单锚点实核（改前，均与派单/一审 r3 一致，无冲突、无需停下改判）：`src/server/identity/binding.js:188` `export function denyCandidate(repo, candidateId, { createIndependentArtist = false } = {}) {`；`:195` `const artistId = repo.createArtist({ status: 'pending_identity' });`；`:22` `repo.setSelection(artistId, selected)`；`src/server/identity/repository.js:228` `setSelection(artistId, selected)`（既有写者）、`:245` `repository.setSelection(artistId, true)`；`src/server/identity/routes.js:34-39` `POST /api/binding-candidates/:id/deny`；`src/server/artist-panel/query.js:56` `selected: repo.isSelected(artist.id)`。
- **行号说明**：派单/一审 r3 用改前行号；因 §2.4 增 1 行，其后所有行号 `+1`。下表「改前→改后行号」并列。

---

## 1. I1 自报清单（逐处：行号＋改前原文片段＋改后原文片段）

| # | 处 | 改前→改后行号 | 改前原文片段 | 改后原文片段 |
|---|---|---|---|---|
| 1 | §0 概览计数 | `:16` → `:16` | `既有文件增量接线 13 处（§2.4）` | `既有文件增量接线 14 处（§2.4）` |
| 2 | §2.4 表增一行 | `—` → `:116`（插在 `src/web/shell/routes.js` 不改行之后、`src/server/crawl/task-routes.js` 之前，＝整改 r2 删行前的原位置） | 无此行（改前 `:115 routes.js` 后直接 `:116 task-routes.js`） | 整行新增：\| `src/server/identity/binding.js`（B03） \| `denyCandidate` 的 `createIndependentArtist` 分支建后调既有写者 `repo.setSelection(artistId, true)` \| `export function denyCandidate(repo, candidateId, { createIndependentArtist = false } = {}) {` \| |
| 3 | §2.4「不改 `identity/*`」按既有格式补回 | `:122` → `:123` | `、`attribution/*`、`identity/*`。`ui_pref` 表（014） | `、`attribution/*`、`identity/*`（仅 `binding.js` 一行调用增量）。`ui_pref` 表（014） |
| 4 | §4 数据所有权表 640 行 | `:200` → `:201` | `既有事实只读；640 的首次收录默认勾选为 B03 `identity/repository.js#ensureArtistFromFolder` 既有生产链已交付的 `setSelection(artistId, true)`，本批只补集成用例走真链、不新增实现、不改既有判定、不新建表` | `既有事实只读；640 的首次收录默认勾选由两条生产建档入口（`ensureArtistFromFolder` 既有链与 `denyCandidate` 独立建档分支）落既有写者 `identity/repository.js#setSelection`，落点／验法见 §2.4／§7；本批不新增实现、不改既有判定、不新建表` |
| 5 | §7 640 落点行（＝一审 r3 §5 diff 逐字） | `:368` → `:369` | `\| 640 \| `B03 identity/repository.js#ensureArtistFromFolder`（`setSelection(artistId, true)`；唯一生产收录入口，入口链 `library/routes.js → scanner.js:86 → ensureArtistFromFolder`）。`registerArtist()` 在生产代码零调用方（仅测试夹具），**不作落点、不在其内新增默认勾选** \| 乙：首次收录新画师默认勾选经既有 `artist_selection` 写入有链；不新建表/不改 B03 判定 \| `T/I/view.test.js::'640 首次收录默认勾选'`（经 `ensureArtistFromFolder` 真链） \|` | `\| 640 \| 两条生产建档入口均落既有写者 `identity/repository.js#setSelection`：①`ensureArtistFromFolder`（`setSelection(artistId, true)`，入口链 `library/routes.js → scanner.js:86`）；②`denyCandidate` 的 `createIndependentArtist` 分支（入口链 `identity/routes.js:34-39 → binding.js:195`，本批补一行 `repo.setSelection(artistId, true)`）。`registerArtist()` 在生产代码零调用方（仅测试夹具），**不作落点、不在其内新增默认勾选** \| 乙：首次收录新画师默认勾选经既有 `artist_selection` 写入有链（两条入口各一断言）；不新建表/不改 B03 判定、不新建写者 \| `T/I/view.test.js::'640 首次收录默认勾选'`（经 `ensureArtistFromFolder` 真链）；`T/I/binding.test.js::'640 否认后独立建档默认勾选'` \|` |
| 6 | §10.4 / §11 若有「不改 identity」绝对表述 → 同步口径 | — | — | **条件未成立，0 处 edit**：实跑扫改后 `:579—606`（§10.4/§11 两节）匹配 `identity`／`不改`／`收录`／`640` → 0 命中（`NO_MATCH (0)`）；两节无与 §2.4 相反的句子，不留矛盾句 |

**未申报改动：0。** 5 处全部归属 `B05P-E11`，全部为唯一子串的局部 `Edit`；改后逐一回读 `:16`／`:116`／`:123`／`:201`／`:369` 与派单 diff 一致；净行数 `+1`（仅来自 #2 的一行表数据），`wc -l 712→713` 与之吻合，无其它行增删；§7 153 行、§9 六里程碑、§3.3 12 行、§13／§17 均未动（§3 机检复现）。

---

## 2. E11 闭环说明

### 2.1 为何采用方向 A（补齐功能），不采用 B（收窄登记）

- 640 义务段原文（GM-016）是「**首次收录新画师**时，默认在画师列表中勾选该画师」，义务对象是「收录」这一事件，不是「文件夹收录」这一条实现。
- `denyCandidate` 的 `createIndependentArtist` 分支（`binding.js:195` `repo.createArtist({ status: 'pending_identity' })`）就是一次真实收录；且**生产可达**：`identity/routes.js:34-39` `POST /api/binding-candidates/:id/deny` → `denyCandidate(repo, id, { createIndependentArtist: body?.createIndependentArtist === true })`。展示侧 `artist-panel/query.js:56` 无状态过滤、直接 `selected: repo.isSelected(artist.id)`，故该路径新建的画师会以 `selected=false` 出现在画师列表——**落在义务段内且不勾选即违约**。
- B 靠把措辞收窄为「文件夹收录入口」把该路径排除出义务段，等于让「首次收录」的定义随方案文本缩水；且须另登记欠账/不适用，留下未闭合口。**A 只是补一次对既有写者的调用**：不新建写者、不新建表、不改 B03 判定——不触第 3 条。

### 2.2 为何不构成第二实现

- 唯一权威写者仍是 `identity/repository.js#setSelection`（`repository.js:228`，`ensureArtistFromFolder` 已在 `:245` 调用它；`setArtistSelection` 在 `binding.js:22` 也调用它）。改后是**两个生产建档入口各调用同一写者一次**，不是两处实现：无新写入路径、无新表/字段、无新判定分支、无覆写/旁路/兼容层。
- 依赖仍单向：新增的是 `identity` 域内对**本域仓库写者**的调用，不产生 `identity → waterfall` 反向边，§3.2-3 与 §3.3 的 12 行跨域调用点不需要任何改动（实核 0 命中）。
- `registerArtist()` 仍为生产零调用方、方案明注「不作落点、不在其内新增默认勾选」，**不复活 E09 旧链**；`defaultSelectOnFirstIngest` 全表仍 0 命中。

### 2.3 口径同步（五处一处不漏，全篇一致）

`§0(16) 14 处` ↔ `§2.4 表 15 数据行（14 增量＋1「不改」，实跑 `grep -c '^|'` = 15）` ↔ `§2.4(123) 「仅 `binding.js` 一行调用增量」` ↔ `§4(201) 两条生产建档入口、只读引用既有写者、不重复描述实现（落点／验法指回 §2.4／§7）` ↔ `§7(369) 两条入口各一断言 + 第二用例 `T/I/binding.test.js::'640 否认后独立建档默认勾选'`。④ 机检确认「唯一生产收录入口」「13 处」「不改 `identity」全 0 命中。

---

## 3. 自查四条实跑输出（原样贴）

**① `node D:/tmp/b05-plan-check.cjs`**
```text
§7 rows(seq-首列)= 153 uniq= 153
子项计数 B05-01=53 B05-02=35 B05-03=18 B05-04=15 B05-05=15 B05-06=11 B05-07=3 B05-08=3 total= 153
MISSING_IN_PLAN 0 
EXTRA_IN_PLAN 0 
DUP 0 
SHORT_ROWS 0 
```

**② `node D:/tmp/b05-plan-milestones.cjs`**
```text
M1 claim=39 expand=39
M2 claim=25 expand=25
M3 claim=41 expand=41
M4 claim=18 expand=18
M5 claim=28 expand=28
M6 claim=2 expand=2
UNION 153 SUM_EXPAND 153
OVERLAP 0 
M_NOT_IN_S7 0 
S7_NOT_IN_M 0 
```

**③ `node D:/tmp/cand.cjs`**
```text
COUNT=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
PICK fa0f0be39b2e22ad    14757  src/server/crawl/engine.js
PICK a1ccf9d4ec6e6d53     6953  src/server/crawl/scheduler.js
PICK 6c3db3f811fc98bf    11497  tests/integration/crawl/failure-stage.test.js
```

**④** 派单原命令（三条模式，逐字）：
```powershell
Select-String -Path artifacts/B05/construction-plan.md -Pattern '唯一生产收录','13 处','不改 `identity'
```
```text
（无输出，0 命中）
```
同一命令补计数（PS 5.1 中文 stdout 会 OEM 936 乱码，故只取 ASCII 计数）：
```text
MATCH_COUNT=0
```

**对照派单「要求」（脚本逐行打印，值逐项相等）**：
- ① `S7_ROWS=153 UNIQ=153 DUP=0` ✓（`§7 rows=153`、`uniq=153`、`DUP 0`；另 `MISSING 0`／`EXTRA 0`／`SHORT_ROWS 0`）。
- ② `UNION 153 OVERLAP 0` ✓（`UNION 153 SUM_EXPAND 153`、`OVERLAP 0`；另 `M_NOT_IN_S7 0`／`S7_NOT_IN_M 0`）。
- ③ `SHA=de68bdd9…a36b60fe COUNT=355 BYTES=23570` ✓（全值 `de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe`，首尾与简写一致；与一审 r3 L7／整改 r2 逐字相同 → `src`/`tests` 未动，方案期零代码）。
- ④「唯一生产收录入口」命中 **0** ✓（三条模式全 0，无残留说明句需逐条解释）。

**补充：干净的行号级口径核（Grep 工具，PS 5.1 中文显示乱码故另取）**
```text
唯一生产收录|13 处|不改 `identity   → count 模式：No matches found（0）
14 处                                 → :16
仅 `binding.js` 一行调用增量         → :123
两条生产建档入口                     → :201、:369
640 否认后独立建档默认勾选           → :369（第二用例已入 §7 验法列）
§2.4 数据行 L107-121 grep -c '^|'   → 15（14 增量 + 1 不改）
§10.4/§11（579-606）扫 identity/不改/收录/640 → NO_MATCH (0)
```

---

## 4. 五项逐条表态（每项：本项改法为什么不违反它）

1. **功能完整：不违反** — E11 闭合后 640 的**两条生产建档入口各有断言**（`T/I/view.test.js::'640 首次收录默认勾选'` 经 `ensureArtistFromFolder` 真链；`T/I/binding.test.js::'640 否认后独立建档默认勾选'` 补第二条入口）；§7 仍 `153/153`、§9 六里程碑并集 153、`MISSING/EXTRA/DUP/SHORT_ROWS` 全 0（① ② 实跑）。本轮只改方案文本，未宣称功能已实现、未动勾选表/账目、未预支 G 行终态；收口判据两段式未被引作单批收口依据。
2. **模块化：不违反** — 依赖仍单向 `web → /api → routes → 服务/纯函数 → repository → db`；新增的是 `identity` 域内对既有写者的一次调用，**不产生 `identity → waterfall` 反向边**，§3.3 12 行跨域登记 0 处改动；领域仍可脱离 UI 测试。方案期零代码（③ 候选指纹不变），§6.1/§14.2 逐文件预估与 20 KB 按功能预拆未动，单文件上限机检面不受影响。
3. **禁止补丁套补丁：不违反** — 同一业务规则仍只有一个权威实现（`identity/repository.js#setSelection`），两条入口只是同一写者的两个调用点；不新建写者/表/迁移/判定，无覆写、旁路、兼容层、后置迁移修缮基线；`registerArtist()` 零调用方旧链未复活（E09 不回潮）。
4. **禁止给不存在的东西加判定、校验：不违反** — 补的调用落在**实代码生产可达**入口（`identity/routes.js:34-39 → binding.js:195`），不是零调用方函数内新增调用；未新增端点/表/字段/公开面/不可达分支/「以后可能」回退；§5.1「没有端点」清单与 §13 负向清单未动，§17-4 的「不预置无调用方的公开面」口径不变。
5. **必须留下良好的修改空间：不违反** — 640 的事实仍只由「§4 数据所有权（只读引用既有写者）＋§7 落点/验法」两处表示，§2.4 增 1 行接线、§0 计数同步一处，改一处不牵动全局；5 处局部 `Edit`、无章节增删、无计数重排（仅 13→14 一处）、无同一事实多头重复描述；插入位置沿用整改 r2 删行前的原位置，后续批次 diff 面最小。

FIX: 1/1
