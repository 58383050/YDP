# B05 施工方案 · 一审 r3（增量，续 `r275-b05-plan-review-i1`）

`MODE: READONLY-REVIEW`。判据＝`AGENTS.md` 顶部五项原文；未改仓库任何文件，临时产物只落 `D:/tmp/`。

**受审对象**：`artifacts/B05/construction-plan.md` — SHA-256 `6996a8db170110d9d8a92263b45bbc094d1778ae2980892b29fd413593eb83b3`、`125979 B`、`wc -l` 712（`split` 长 713，含末尾空行）✓ 与派单一致。
**整改报告**：`plan-remediation-r2.md` — `ccdfd8d8a0b70111513c39aca1dba27bfb04ec84019e30eeab79d440a1250c77`、`13417 B`、111 行、末行 `FIX: 2/2`。
**候选复算**：`LINES 355 BYTES 23570 SHA de68bdd9…a36b60fe` — 与 r1/r2 逐字相同，方案期仍零代码。
**r2 基线重建（可信 diff 前提）**：把 r1 备份 `D:/tmp/b05-plan-r1-before.md`（`934cd90e…`）套用 r2 的已审 diff，重建文件 SHA = `9542b392709013eac671199c16b71c90471a6e37ef7cf8edb7e7420727969a6f` / `126203 B`，**与 r2 受审值逐字节相同** → 本轮 `diff` 即 r2→r3 的真实改动集。

---

## 0. 结论速览

| 项 | 判定 | 机检痕迹 |
|---|---|---|
| 受审对象/候选 | **PASS** | 三份哈希、字节、行数一致；候选＝B04 收口态 |
| **E09**（640 挂零调用方函数） | **闭合（原红消除）** | 落点改为 `B03 identity/repository.js#ensureArtistFromFolder`，生产链 `library/routes.js → scanner.js:86 → repository.js:241-248 setSelection(true)`；`defaultSelectOnFirstIngest`／`binding.js` 全表 0 命中 |
| **E10**（521 双实现） | **闭合** | `main.js` 行改「失败/空→`null`、不在本文件判默认色」＋`createVuetify(initialDark(pref))`；`theme-state.js` 补 `initialDark` 与「被 `main.js` bootstrap 调用」 |
| **E03**（640 无生产调用方） | **闭合（主链）／残留新口** | 主链已成立；但 640 的「**唯一**生产收录入口」与实代码不符，第二条生产建档入口 `denyCandidate` 不写勾选 → **E11** |
| I1 改动完备性 | **PASS** | 申报 8 次 edit ↔ 实核 8 处（7 替换＋1 整行删除），无未申报改动；旧红文本 5 组全 `No matches` |
| I2 红→绿复现 | **FAIL** | E09/E10 绿；E03 的第二条生产建档入口未覆盖（E11） |
| I3 下游引用 | **FAIL** | 640 的「唯一」断言不自洽（E11）；521／693／128／41／1065／§9 计数均自洽 |
| I4 增量资格 | **PASS** | 无新增文件（22 前端／20 服务端／3 迁移／1 数据文件不变）、无表/迁移、§7 153 行与 §13 未动；整改报告本身不计受审文件 |
| 五项 | **FAIL** | 1 不成立；2/3/4/5 成立 |

---

## 1. 三条逐条闭合（绿证据＝本席自跑）

### E09 — 原红已消除

方案改后（`construction-plan.md:368`）：

> `| 640 | `B03 identity/repository.js#ensureArtistFromFolder`（`setSelection(artistId, true)`；唯一生产收录入口，入口链 `library/routes.js → scanner.js:86 → ensureArtistFromFolder`）。`registerArtist()` 在生产代码零调用方（仅测试夹具），**不作落点、不在其内新增默认勾选** | 乙：… | `T/I/view.test.js::'640 首次收录默认勾选'`（经 `ensureArtistFromFolder` 真链） |`

实代码复现（自跑）：

```text
src/server/library/routes.js:8        import { createScanner } from './scanner.js'
src/server/library/scanner.js:86      const artistId = identityRepo.ensureArtistFromFolder(name);
src/server/identity/repository.js:241-248
  ensureArtistFromFolder(folderName) { … createArtist({status:'pending_identity'}) … setSelection(artistId, true) … }
grep -rn "defaultSelectOnFirstIngest" src tests   → 0 命中
grep -rn "registerArtist" src                     → 仅 binding.js:45（定义）
```
→ r2 的红条件「无生产调用方」在主链上消失；方案不再在死函数内新增调用，也不再产生 `identity → waterfall` 反向边（§3.3 12 行未动、`grep binding.js` 全表 0）。**E09 闭合。**

### E10 — 闭合

方案改后（`:113` / `:282`）：

> `main.js`：`await fetch('/api/ui-prefs/waterfall_theme')`（失败/空→`null`，**不在本文件判默认色**），再 `createVuetify(initialDark(pref))`——`initialDark` 取自 `theme-state.js`（`WW/THEME:DEFAULT_LIGHT` 唯一实现）
> `theme-state.js`：纯函数：偏好值解析为初始布尔（`initialDark`，首次默认 light；**被 `src/web/main.js` bootstrap 调用**）…

实代码复现：`src/web/main.js:34` `vuetify: createVuetify(),`（方案 grep 字面仍唯一命中）；`src/web/shell/theme.js:23` `return new Vuetify({`；`grep -rn createVuetify src/web` → `main.js:3/34`、`theme.js:22`（单启动点）。

```text
grep -n "失败/空→light|theme === 'dark'|B05 增量一行|defaultSelectOnFirstIngest|binding.js" 方案 → EXIT=1（No matches）
```
→ 默认亮色判定只在 `theme-state.js` 一处，`main.js` 只取数；解析函数有生产调用方。**E10 闭合。**
（说明：`theme-state.js` 是本批**计划新建**文件，当前 `src/web/shell/` 无此文件、`initialDark` 在 `src` 0 命中——只能核方案内部自洽，不能核实现，见「没验证到的」。）

### E03 — 主链闭合，但残留新口（→ E11）

E03 的原始红条件是「640 无生产调用方」。主链现已成立（见 E09）。但方案把该链写成「**唯一**生产收录入口」，与实代码不符：

```text
生产建档入口（createArtist 全部调用点）：
  binding.js:47   registerArtist()                        → 生产零调用方
  binding.js:195  denyCandidate(..., {createIndependentArtist})  ← 生产可达
  repository.js:243 ensureArtistFromFolder()              → setSelection(true) ✓
可达性：src/server/identity/routes.js:34-39
  POST /api/binding-candidates/:id/deny → denyCandidate(repo, id, { createIndependentArtist: body?.createIndependentArtist === true })
该路径：createArtist({status:'pending_identity'}) + writeBinding(...)，全程无 setSelection
      （binding.js:22 的 setSelection 只在 setArtistSelection()；afterBind 只 addFetchScope）
展示侧：src/server/artist-panel/query.js:56-58 无状态过滤，直接 selected: repo.isSelected(artist.id)
```
→ 该入口新建的画师会以 **`selected=false`** 出现在画师列表里，与 640 原文「首次收录新画师时，默认在画师列表中勾选该画师」不符；方案既未接线，也未把该入口登记为欠账/不适用。详见 E11。

---

## 2. I1 差异核（申报 8 次 edit vs 实核）

```bash
diff -u D:/tmp/recon-r2-out.md artifacts/B05/construction-plan.md
# 5 hunks；删除 8 行、新增 7 行（7 处替换 + 1 处整行删除）= 8 处 edit，净 -1 行
```

| # | E | 位置（改后） | 实核 | 改后原文片段 |
|---|---|---|---|---|
| 1 | E09 | `:16` | ✓ | `既有文件增量接线 13 处（§2.4）` |
| 2 | E09 | §2.4（原 `:116`） | ✓ 整行删除 | 表行由 15 变 14（13 增量＋1「不改」），`routes.js` 行后直接 `task-routes.js` |
| 3 | E09 | `:122` | ✓ | `…、`attribution/*`、`identity/*`。`ui_pref` 表（014）…` |
| 4 | E09 | `:138` | ✓ | `prefs.js` 职责回归「…黑名单复制/导入/导出纯函数」，调用方只剩 `routes.js`、前端 `/api/ui-prefs/:key` |
| 5 | E09 | `:200` | ✓ | `既有事实只读；640 … 为 B03 `identity/repository.js#ensureArtistFromFolder` 既有生产链已交付的 `setSelection(artistId, true)`，本批只补集成用例走真链…` |
| 6 | E09 | `:368` | ✓ | 见 §1（落点＋「零调用方、不作落点」注记＋验法尾「经 `ensureArtistFromFolder` 真链」） |
| 7 | E10 | `:113` | ✓ | 见 §1 |
| 8 | E10 | `:282` | ✓ | 见 §1 |

**计数复算（与 r2 对比）**：

```text
§2.4 数据行 14（13 增量 + 1「不改」）↔ §0「13 处」      ✓
§6.1 数据行 22                                          ✓（未变）
§9 六里程碑 39/25/41/18/28/2、并集 153、UNIQ 153         ✓（未变）
§11 条目 12                                             ✓（未变）
§7 数据行 153 / UNIQ 153                                ✓（未变）
§3.3 数据行 12                                          ✓（未变）
```
**未申报改动：0。** 8 处全部落在 E09（6）／E10（2），无章节增删、无新增文件。→ **I1 PASS。**

---

## 3. I3 下游引用逐条核

| 对象 | 检查点 | 结果 |
|---|---|---|
| **640** | §7(368) ↔ §4(200) ↔ §2.4（无增量行、「不改 `identity/*`」）↔ §3.1(138) ↔ §0(16) | 文本五处自洽（同一既有链、B05 不新增实现）；但「唯一生产收录入口」与 `denyCandidate` 路径冲突 → **E11** |
| **521** | §7(367) ↔ §2.4(113) ↔ §6.1(282) ↔ §2.4(112) | ✓ `DEFAULT_LIGHT` = `theme-state.js#initialDark`，`main.js` 只取数、`theme.js` 只收布尔 |
| 693 | 是否只剩一处验法 | ✓ 本轮未触及（diff 无该 hunk） |
| 128 | 启动顺序落 `main.js` | ✓ 未回退 |
| 41 | 端点三处同名 | ✓ 未触及 |
| 1065 / B05-R5 | 8px 唯一令牌 | ✓ 未触及 |
| §9 ↔ §6.1 | 22 文件各属一 M、六段并集 153 | ✓ 未变 |

---

## 4. 五项逐条认定

1. **功能完整：不成立** — E09/E10 已闭合，但 640 的第二条生产建档入口（`denyCandidate` + `POST /api/binding-candidates/:id/deny`）新建画师不写 `artist_selection`，方案以「唯一生产收录入口」排除该路径且未登记欠账（E11），640 的「已实现」证据只覆盖文件夹收录一条链。
2. **模块化：成立** — 反向边消失（B05 不再 import identity）；`theme-state.js` 解析函数有唯一生产调用方；依赖仍单向，22／20 文件划分与 20 KB 预估未变。
3. **禁止补丁套补丁：成立** — 640 不再于既有 `setSelection(true)` 之外造第二处实现；521 收回单一权威；无覆写／旁路／兼容层／后置迁移。
4. **禁止给不存在的东西加判定、校验：成立** — 零调用方函数内的新增调用已删；`theme-state.js` 不再是无调用方面；未新增端点/表/字段/不可达分支，§13 未动。
5. **必须留下良好的修改空间：成立** — 640 的事实只在 §4（数据所有权）＋§7（落点）两处表示；521 只在 `theme-state.js` 一处判定；本轮 8 处局部替换、无计数重排。

---

## 5. 问题清单

### B05P-E11 — 640「唯一生产收录入口」不成立；`denyCandidate` 建档路径不写默认勾选

- **位置**：`artifacts/B05/construction-plan.md:368`（§7 640 落点）、`:200`（§4）
- **判据**：I2／I3；最高要求 1（640 义务段未全覆盖）
- **红证据**：
  - `src/server/identity/binding.js:195` `const artistId = repo.createArtist({ status: 'pending_identity' });`（`denyCandidate`，`:189-204`），随后只 `writeBinding`，**无 `setSelection`**；`binding.js:22` 的 `setSelection` 只在 `setArtistSelection()` 内，`afterBind`（`:27-31`）只 `addFetchScope`。
  - 该路径生产可达：`src/server/identity/routes.js:34-39` `POST /api/binding-candidates/:id/deny` → `denyCandidate(repo, id, { createIndependentArtist: body?.createIndependentArtist === true })`。
  - 展示侧不隐藏：`src/server/artist-panel/query.js:56-58` 无状态过滤，直接 `selected: repo.isSelected(artist.id)` → 该新画师以未勾选出现在画师列表。
  - 与 640 原文（GM-016「首次收录新画师时，默认在画师列表中勾选该画师」）不符；方案却写「**唯一**生产收录入口 = `ensureArtistFromFolder`」。
  - 对照 B03 记账：`artifacts/B03/rule-table.md:167`（seq 571）「(2) 新收录默认勾选（展示侧默认值见 B05 GM-016）」——B03 只认领文件夹收录一条链，未覆盖 `denyCandidate`。
- **改法方向（二选一，均只需极小改动）**：
  - **A（推荐，补齐功能）**：§2.4 增一行接线 `src/server/identity/binding.js`（B03）：`denyCandidate` 的 `createIndependentArtist` 分支在建档后调用既有写者 `repo.setSelection(artistId, true)`；§7 640 落点改为「两条生产建档入口均默认勾选」，验法补该入口用例。**不新建写者**（仍走 `identity/repository.js#setSelection`），不构成第二实现。
  - **B（收窄并登记）**：删「唯一」，改为「文件夹收录入口」，并在 §7 640 或 §10.4 显式登记 `denyCandidate` 建档入口与 640 的关系（`@B03` 欠账或「不适用＋理由」）。

```diff
@@ -365,7 +365,7 @@
 | 521 | `WW/THEME:DEFAULT_LIGHT` | 乙：首次无有效偏好默认亮色有链；已选深色不被覆盖（随 128） | `T/E/theme.spec.js::'521 首次默认亮色'` |
-| 640 | `B03 identity/repository.js#ensureArtistFromFolder`（`setSelection(artistId, true)`；唯一生产收录入口，入口链 `library/routes.js → scanner.js:86 → ensureArtistFromFolder`）。`registerArtist()` 在生产代码零调用方（仅测试夹具），**不作落点、不在其内新增默认勾选** | 乙：首次收录新画师默认勾选经既有 `artist_selection` 写入有链；不新建表/不改 B03 判定 | `T/I/view.test.js::'640 首次收录默认勾选'`（经 `ensureArtistFromFolder` 真链） |
+| 640 | 两条生产建档入口均落既有写者 `identity/repository.js#setSelection`：①`ensureArtistFromFolder`（`setSelection(artistId, true)`，入口链 `library/routes.js → scanner.js:86`）；②`denyCandidate` 的 `createIndependentArtist` 分支（入口链 `identity/routes.js:34-39 → binding.js:195`，本批补一行 `repo.setSelection(artistId, true)`）。`registerArtist()` 在生产代码零调用方（仅测试夹具），**不作落点、不在其内新增默认勾选** | 乙：首次收录新画师默认勾选经既有 `artist_selection` 写入有链（两条入口各一断言）；不新建表/不改 B03 判定、不新建写者 | `T/I/view.test.js::'640 首次收录默认勾选'`（经 `ensureArtistFromFolder` 真链）；`T/I/binding.test.js::'640 否认后独立建档默认勾选'` |
```

配套（选 A 时）：§2.4 增一行（`src/server/identity/binding.js`（B03）｜`denyCandidate` 的 `createIndependentArtist` 分支建后调 `repo.setSelection(artistId, true)`｜`export function denyCandidate(repo, candidateId, { createIndependentArtist = false } = {}) {`），§0「13 处」→「14 处」，§2.4「不改 `identity/*`」按既有格式补回「仅 `binding.js` 一行调用增量」。

---

## 6. 没验证到的

- 未跑 `node --test`/build/Playwright（方案期零代码、本席只读）；E11 的「该入口不勾选」按调用图与 `query.js` 展示逻辑判定，非实跑输出。
- `src/web/shell/theme-state.js` 尚不存在（B05 计划新建），E10 只能核方案自洽与「`main.js` 是唯一启动点」，不能核实现。
- 未逐条重读 153 条原文（r1 已 17/17 逐字命中；本轮补读 549/545/571/546/640/1065）。
- 未验证 `T/I/view.test.js::'640 …'` 用例设计（尚不存在）；未验证 B03 `rule-table.md:167` 的跨批登记在第二段如何落笔。
- 未审 `plan-remediation-r2.md` 的结论本身（非受审对象），仅作 I1 对照物。

---

## 7. 沿用 r2 结论

E01／E02／E04／E05／E06／E07／E08 绿；C1 覆盖性（153/153、八子项 53/35/18/15/15/11/3/3、§9 并集 153）、C3 规则抽查（17/17 逐字）、C5 待依赖、C7 20 KB（22 文件全 <20000）、C8 负向清单、C9 越权自检 —— **沿用 r2 结论，本轮未触及、未重跑**（本轮 diff 仅 5 hunk，均不落在上述判据面；§7 仍 153 行、§9 仍 39/25/41/18/28/2）。

FINAL: FAIL/1