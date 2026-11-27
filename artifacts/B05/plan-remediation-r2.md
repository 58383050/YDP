# B05 施工方案 · 整改 r2（执行席位，只关 E09/E10 两条）

`MODE: 局部 Edit`。判据＝`AGENTS.md` 顶部五项原文（派单已逐字给出），PASS 须五项同时成立。

**受审对象**：`artifacts/B05/construction-plan.md`
- 改前：`126203 B` / SHA-256 `9542b392…7969a6f` / `wc -l 713`（与一审 r2 L5 一致）。
- 改后：`125979 B` / SHA-256 `6996a8db170110d9d8a92263b45bbc094d1778ae2980892b29fd413593eb83b3` / `wc -l 712`（净 **-1 行**＝删 §2.4 原 L116；净 **-224 B**）。

**只改 `artifacts/B05/construction-plan.md`**。未动 `src/`／`tests/`／`rule-table.md`／CSV／`SCHEDULE.md`／`BATCH_PLAN.md`；用 8 次 `Edit` 局部替换＋1 次整行删除，无 `Write` 整文件重写，改一处落一处盘。

---

## 1. I1 自报改动清单（8 处 edit / 0 净新增行 / 净 -1 行）

> 行号说明：派单/一审 r2 用的是改前行号；因删去原 §2.4 L116 整行，**其后所有行号 -1**。下表「改后行号」为最终值。七处口径 §0／§2.4／§3.1／§3.3／§4／§6.1／§7 全部核过。

| # | E | 处（节·派单行号） | 改后行号 | 改前 → 改后（关键串） |
|---|---|---|---|---|
| 1 | E09 | §0 ·`:16` | 16 | `既有文件增量接线 14 处（§2.4）` → `… 13 处（§2.4）` |
| 2 | E09 | §2.4 ·`:116` | （整行删除） | `\| `src/server/identity/binding.js`（B03）\| 640：`registerArtist()` … `WF/PREF:defaultSelectOnFirstIngest` … \|` → **整行删去**；`routes.js`（不改）行后直接接 `task-routes.js` 行 |
| 3 | E09 | §2.4 ·`:123` | 122 | `、identity/*`（仅 `binding.js` 的 640 一行调用增量，见上表；其余不改）。` → `、identity/*。`，`identity/*` 回到纯「不改」项 |
| 4 | E09 | §3.1 ·`:139` | 138 | `prefs.js` 职责删 `；640 的 `defaultSelectOnFirstIngest`（…供 B03 `binding.js:registerArtist()` 调用写既有 `artist_selection`）`；「被谁调用」删 `、B03 `identity/binding.js`（640 调用方）`，回归 r1 改前口径 |
| 5 | E09 | §4 ·`:201` | 200 | `既有事实只读；640 … 由 B03 `binding.js:registerArtist()` 经 `WF/PREF:defaultSelectOnFirstIngest` 写入（B05 增量一行，不改既有判定、不新建表）` → `既有事实只读；640 … 为 B03 `identity/repository.js#ensureArtistFromFolder` 既有生产链已交付的 `setSelection(artistId, true)`，本批只补集成用例走真链、不新增实现、不改既有判定、不新建表` |
| 6 | E09 | §7 ·`:369`（diff hunk `-366`） | 368 | `\| 640 \| `WF/PREF:defaultSelectOnFirstIngest`，由 `src/server/identity/binding.js` 的 `registerArtist()` 调用（唯一收录入口；生产链 registerArtist → defaultSelectOnFirstIngest → `artist_selection` 写入）\| … \|` → `\| 640 \| `B03 identity/repository.js#ensureArtistFromFolder`（`setSelection(artistId, true)`；唯一生产收录入口，入口链 `library/routes.js → scanner.js:86 → ensureArtistFromFolder`）。`registerArtist()` 在生产代码零调用方（仅测试夹具），**不作落点、不在其内新增默认勾选** \| … \|（验法尾加「经 `ensureArtistFromFolder` 真链」）`（＝派单 diff 逐字） |
| 7 | E10 | §2.4 ·`:113`（diff hunk `-111`） | 113 | `（失败/空→light），再 `createVuetify(theme === 'dark')` 传入已解析布尔` → `（失败/空→`null`，**不在本文件判默认色**），再 `createVuetify(initialDark(pref))`——`initialDark` 取自 `theme-state.js`（`WW/THEME:DEFAULT_LIGHT` 唯一实现）`（＝派单 diff 逐字） |
| 8 | E10 | §6.1 ·`:283` | 282 | `theme-state.js` 职责 `偏好值解析为初始布尔（首次默认 light）` → `偏好值解析为初始布尔（`initialDark`，首次默认 light；**被 `src/web/main.js` bootstrap 调用**）` |

**§3.3（改后 166 标题／170—181 共 12 数据行）＝0 处 edit**：`sed -n '170,181p' artifacts/B05/construction-plan.md | grep -n "binding.js\|prefs.js\|identity"` → **0 命中**（`grep -c "^|"`＝12），派单所述 `identity/binding.js → waterfall/prefs.js` 边从未登记，故「若已登记该边则删该行」无需执行；新口径下 B05 不新增任何 `identity → waterfall` 生产调用，§3.3 与 §3.2-3／§17-2 不再矛盾。

**未申报改动：0**。8 处全部归属 E09（6 处）／E10（2 处），无章节增删、无新增文件、无其它表述改动；§7 521 行（改后 367）、§2.4 `theme.js` 行（112）、§9、§13、§17 等**未改**。`registerArtist` 唯一残留＝#6 改后 368 行的**新口径注记**（「零调用方、不作落点」，派单 diff 原文），非旧链残留；`initialDark` 的 112 行为**改前既有**（`createVuetify(initialDark)`，未动），113／282 为本轮 2 处新增。

---

## 2. 两条逐条闭环（改前 → 改后 → 消红证据）

### B05P-E09 — 640 挂到无生产调用方的 `registerArtist`

- **改前**：640 落 `WF/PREF:defaultSelectOnFirstIngest` → `src/server/identity/binding.js` 的 `registerArtist()`（自称「唯一收录入口」），在 §2.4／§3.1／§4／§7 四处描述同一链；§0 记 14 处；§3.3 无该跨域边。
- **红证据（一审 r2 §5，实代码可回查）**：
  - `grep -rn "registerArtist" src` → 仅 `src/server/identity/binding.js:45` 定义，调用方全在 `tests/integration/**`，**生产零调用**；`src/server/identity/routes.js:5-12` import 无 `registerArtist`，该文件 7 条路由（`:24-65`）无注册端点 → 无入口可达。
  - 真实生产收录链已存在且已默认勾选：`src/server/library/routes.js:8` → `src/server/library/scanner.js:86` `identityRepo.ensureArtistFromFolder(name)` → `src/server/identity/repository.js:241-248` `createArtist` ＋ `setSelection(artistId, true)`（注释「571：新文件夹收录 → 待识别（不抓取）、初始勾选」）。在 `registerArtist` 再加一处＝第二实现点且不可达。
- **改后**：§7 640 落点改为 `B03 identity/repository.js#ensureArtistFromFolder`（`setSelection(artistId, true)`，入口链 `library/routes.js → scanner.js:86 → ensureArtistFromFolder`），本批**只补** `T/I/view.test.js::'640 首次收录默认勾选'`（经真链）、**不新增实现**；连带删 §2.4 binding.js 行（#2）、§3.1 规格函数与 B03 调用方（#4）、§4「B05 增量一行」改回只读并指认同一既有链（#5）、§0 14→13（#1）；`registerArtist` 仅在 §7 作「零调用方、不作落点」注记保留。
- **消红证据**：
  - 落点有生产链：`src/server/identity/repository.js:241-248` 的 `setSelection(artistId, true)` 即 640 行为承载，`src/server/library/scanner.js:86` 为可达入口；不再是零调用方函数。
  - 不再造第二实现：`grep -rn "registerArtist" src` 仍只 1 处定义，方案已不在其内新增调用；`defaultSelectOnFirstIngest` 全表 0 命中。
  - 未登记跨域边消失：§3.3 12 行无 `binding.js`／`prefs.js`／`identity` 边，且 B05 不再产生 `identity → waterfall` 生产调用，§3.2-3／§17-2 不再被推翻。
  - 七处一致：§0(16)=13 处 ↔ §2.4 表 14 数据行（13 增量＋1 不改）↔ §2.4(122) `identity/*` 纯不改 ↔ §3.1(138) 无 640 函数 ↔ §3.3 无边 ↔ §4(200) 只读 ↗ 同一 `ensureArtistFromFolder` 链 ↔ §7(368) 落点。

### B05P-E10 — 521 `DEFAULT_LIGHT` 在 `main.js` 与 `theme-state.js` 两处实现

- **改前**：§6.1（改后 282）把「偏好值解析为初始布尔（首次默认 light）」定为 `theme-state.js` 纯函数职责，§7 521（改后 367）落点 `WW/THEME:DEFAULT_LIGHT` 即它；但 §2.4 L113 写 `await fetch(...)`（**失败/空→light**）＋ `createVuetify(theme === 'dark')` —— 默认亮色判定在 `main.js` 内联实现一遍，`theme-state.js` 的解析函数反无生产调用方（§13「不预置无调用方的公开面」）。`grep -rn createVuetify src/web` → `main.js:3/34`、`theme.js:22`，`main.js` 唯一启动点，两路径不自然合并。
- **改后**：`main.js` 只做取数（失败/空→`null`、**不在本文件判默认色**），`createVuetify(initialDark(pref))` 把默认色判定交给 `theme-state.js` 的 `initialDark`（`WW/THEME:DEFAULT_LIGHT` 唯一实现，单一权威）（#7）；§6.1 该行命名 `initialDark` 并补「**被 `src/web/main.js` bootstrap 调用**」，使解析函数有生产调用方（#8）；§2.4 `theme.js`（112，未改）仍只收已解析布尔。
- **消红证据**：
  - 默认色判定单点：`grep -n "失败/空→light\|theme === 'dark'\|→light" construction-plan.md` → **0 命中**；`main.js` 不再判默认色。
  - 解析函数有生产调用方：§2.4(113) `initialDark(pref)` ↔ §6.1(282)「被 `src/web/main.js` bootstrap 调用」，不再落 §13 自设禁令。
  - 单一事实：`initialDark` 于 112（收布尔，改前既有）／113（调用）／282（唯一实现处），`WW/THEME:DEFAULT_LIGHT` 于 113（唯一实现注记）／367（§7 落点），无第二处「默认色判定」实现。

---

## 3. 自检输出（命令 + 实际输出）

**① `grep -rn "registerArtist" src`**
```text
$ grep -rn "registerArtist" src
src/server/identity/binding.js:45:export function registerArtist(repo) {
```
仅定义，生产零调用方（与一审 r2 §5 红证据一致）。

**② `grep -n "14 处\|defaultSelectOnFirstIngest\|initialDark" artifacts/B05/construction-plan.md`**
```text
112:| `src/web/shell/theme.js` | 明暗主题持久化接线：`createVuetify(initialDark)` 只接收已解析布尔…（改前既有，未动）
113:| `src/web/main.js`（前端入口） | …（失败/空→`null`，**不在本文件判默认色**），再 `createVuetify(initialDark(pref))`… `initialDark` 取自 `theme-state.js`（`WW/THEME:DEFAULT_LIGHT` 唯一实现）…
282:| `theme-state.js` | 纯函数：偏好值解析为初始布尔（`initialDark`，首次默认 light；**被 `src/web/main.js` bootstrap 调用**）…
```
`14 处`＝**0**、`defaultSelectOnFirstIngest`＝**0**、`initialDark`＝**3**（112/113/282）。

**③ 残留串补扫**（同组串各 grep 一遍）
```text
binding.js                    → 0
失败/空→light                 → 0
theme === 'dark'              → 0
→light                        → 0
B05 增量一行 / 增量一行       → 0
defaultSelectOnFirstIngest    → 0
14 处                         → 0
registerArtist               → 1（仅 368 行新口径注记「零调用方、不作落点」）
13 处                         → 1（16 行）
```
`registerArtist` 残留为「改成新口径」（派单 diff 原文），非旧链指向；`binding.js` 全表 0，满足「grep `binding.js` 确认没有残留指向」。

**④ §7 行数 / §9 并集 / 候选指纹**（node 实跑，口径同 r1/r2）
```text
S7_ROWS=153 UNIQ=153 DUP=0
MS=39/25/41/18/28/2 SUM_DECL=153 UNION=153 OVERLAP=0
MANIFEST_LINES=355 BYTES=23570 SHA=de68bdd92492252b7aa3fe3c679823dd84e921af8ac1d2523fc10572a36b60fe
```
- §7 仍 **153 行**（uniq 153、重 0）；§9 六里程碑并集仍 **153**（两两不交、OVERLAP=0）。
- 候选指纹 **`de68bdd9…a36b60fe`**（全值同上，355 行 / 23570 B），与一审 r2 L7「LINES 355 BYTES 23570 SHA de68bdd9…a36b60fe MATCH true」逐字相同 → `src`／`tests` **未动**（`git status -- src tests` 为 B04 收口态既有基线，非本轮改动）。
- 受审对象改后：`125979 B` / `6996a8db…b3` / `712 行`。

---

## 4. 五项逐条表态（本项改法为什么不违反它）

1. **功能完整**：640／521 两落点均有可回查的生产链（640→`src/server/identity/repository.js:241-248` `setSelection(true)` 既有链＋集成用例走真链；521→`theme-state.js#initialDark`＋`main.js` bootstrap），不丢 seq（§7 仍 153/153、§9 并集 153）。本轮只改方案文本，未宣称功能已实现、未动勾选表；收口判据两段式未作单批收口依据。
2. **模块化**：依赖仍单向 `web → /api → routes → 纯函数 → repository → db`；删去 `identity → waterfall` 反向边（§3.3 本无登记、现连措辞也消），`theme-state.js` 解析函数补上唯一生产调用方（`main.js` bootstrap）。未新增文件、未改 22 前端／20 服务端划分、单文件体积预估不变（方案期零代码，候选指纹不变）。
3. **禁止补丁套补丁**：640 不再于 `ensureArtistFromFolder` 已有 `setSelection(true)` 之外造第二处默认勾选；521 不再于 `main.js` 与 `theme-state.js` 两处判默认色——两者都收回单一权威实现，无覆写／旁路／兼容层／后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：删除零调用方函数 `registerArtist` 内的新增调用；`theme-state.js` 解析函数不再「无调用方」（补 `main.js` bootstrap 调用）；未新增端点／表／字段／不可达分支／「以后可能」回退；§13 负向清单未动。
5. **必须留下良好的修改空间**：640 的事实只由 §7 落点（主）＋§4 数据所有权（只读引用）表示，不再跨 §2.4／§3.1／§4／§7 四处描述一个不可达调用；521 的默认色判定只在 `theme-state.js` 一处、`main.js` 只取数；本轮 8 处局部 `Edit`、无章节增删、无计数重排，改一处不牵动全局。

FIX: 2/2
