PLAN_CHANGE_REVIEW_INCREMENTAL: FAIL/1

# B05 方案范围变更 r4 · 增量一审 r1（`paging.spec.js` 登记进 §14.2）

判据 ＝ 项目最高要求（五项原文，`AGENTS.md` 顶部；本轮在 §1—§4 逐项对表，不重述判定）。

审查方式：只读（除本报告外零写入）；临时副本只落 `D:/tmp/`；未执行 `git commit`／`checkout`／`stash`，未改 20 KB 阈值。审查时点：`2026-11-16 03:13—03:17`（本地）。

## 0. 对象与基线（可复算）

```text
$ wc -c artifacts/B05/construction-plan.md && wc -l artifacts/B05/construction-plan.md && sha256sum artifacts/B05/construction-plan.md
146443 artifacts/B05/construction-plan.md
774 artifacts/B05/construction-plan.md
b5cb632139e2ec736a18ea79408f015c7170f4330fa710c2ec1d504e6da7dd76   （mtime 03:02）

$ cp /d/tmp/pc3-base.md /d/tmp/pc4-base.md && patch -p0 pc4-base.md < pc3-r3.diff   # 复原上一轮候选
patching file pc4-base.md
146060 pc4-base.md / 4a974db347f96b16（＝r4 审时字节与指纹，逐字节复原）

$ diff -u /d/tmp/pc4-base.md artifacts/B05/construction-plan.md > /d/tmp/pc4-r4.diff ; grep -c "^@@" /d/tmp/pc4-r4.diff
1    # @@ -713,7 +713,8 @@ ＝ :716 改一行 ＋ :717 新增一行
```

- 改前 **146060 B／773 行**；改后 **146443 B／774 行（+383 B）**：`:716` 行内追加括注（+~40 B）＋ `:717` 新增整行。
- 实改两处，与派单 §0 申报一致（§14.2 `waterfall.spec.js` 行、新增 `paging.spec.js` 行）；**无未申报改动**。
- 提案 `plan-change-r4.md` 2949 B／mtime 03:05；账目 `rule-table.md`／`fill.json` 未动（mtime 22:06）。
- 代码侧：`paging.spec.js` 6790 B、`waterfall.spec.js` 14284 B，两者 mtime 02:57（早于方案 03:02，顺序合理）。

## 1. 两处逐处核对

### 1.1 `:716` `waterfall.spec.js` 行

当前原文：

```text
| T/E | tests/e2e/waterfall/waterfall.spec.js | 11000 | 不拆；超按用例族拆（变更 r4：已拆出 paging.spec.js，见下行） |
```

- 拆法列追加括注，未改层级、未改预算数字、未删原拆法。
- 「见下行」指向 `:717`（紧邻下一行），指向正确。
- 判定：**成立**（登记语义正确）。预算数字的时效问题见 PC4-03（非阻断）。

### 1.2 `:717` 新增 `paging.spec.js` 行

当前原文：

```text
| T/E | tests/e2e/waterfall/paging.spec.js（变更 r4：由 waterfall.spec.js 按用例族「分页追加／跳页失败／长图窗口／多页定位」拆出，
        118/119＋121＋664＋24 四例；用例名与断言逐字未改） | 实测 6790 | 不拆；若再超，按「分页追加」与「窗口/定位」两组拆 |
```

- 层级 `T/E`、路径完整、预算标「实测 6790」（实测值见 §4）、预拆边界给了二级拆法。
- 判定：**成立**（与实产一致，见 §2／§4）。

## 2. 四例对账（名／断言／归属）

### 2.1 四例恰为 118/119、121、664、24

```text
$ grep -n "test(" tests/e2e/waterfall/paging.spec.js
7:  test('118/119 首屏 40 张＋加载更多取回 45 张（最终页数由服务端快照出料）'
46: test('121 跳页失败保留旧页并给出原因（与刷新失败同一提示位）'
69: test('664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0'
97: test('24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0）'
```

文件内 `test(` 共 4 例（另 1 处 `test(` 命中是 `:13` 的正则 `/\/api\/waterfall\?/`，非用例）。与新增行「四例」一致。

### 2.2 改名核对：四例名与拆分前记录逐字一致

拆分前字节未留存（`tests/` 未进 git，`git ls-files tests/e2e/waterfall/` 为空），故以整改 r2 的书面记录为拆分前锚点，做集合比对：

```text
$ python: 取 paging.spec.js 的 test('…') 名 vs m2-fix-r2.md 中 waterfall.spec.js::'…' 记录
cur: 4  old unique: 6
IN-OLD 118/119 首屏 40 张＋加载更多取回 45 张（最终页数由服务端快照出料）
IN-OLD 121 跳页失败保留旧页并给出原因（与刷新失败同一提示位）
IN-OLD 664 长图跨屏仍渲染：滚动进图内时卡片元素存在且尺寸>0
IN-OLD 24 多页卡片定位：p1 卡定位到 p1 自己的文件（不取同作品 p0）
（old 中无「四例相关但未出现」的残留名）
```

- `m2-fix-r2.md:190—193` 以 `waterfall.spec.js::'…'` 形式逐字登记了这四条（拆分前）；与当前 `paging.spec.js` 四条**逐字相同**。
- `m2-first-review-r4.md:179—180`（拆分前实跑）与 `m2-first-review-r5.md:185—188`（拆分后实跑）同名，行号 7/46/69/97 与当前一致。
- 判定：**无改名**。

### 2.3 断言核对：特征断言全在，未见删减

| 例 | 拆分前记录（`m2-fix-r2.md`） | 当前实现（`paging.spec.js`） | 一致 |
|---|---|---|---|
| 118/119 | 「用首屏响应抓取，不再二次 fetch 使 version 失效」（:93） | `:11—16` 抓首屏响应后 `first.json()` | 是 |
| 121 | 「含恢复后提示消失」（:105） | `:60—63` unroute 后提示 0、items 45 | 是 |
| 664 | 长图 800x16000、容器跨视口上沿 | `:74` 写入 `800x16000`；`:82—84` 高度>2500、`box.y<0` | 是 |
| 24 | 双页 fixture、p1→p1 文件（不取 p0） | `:108` p0/p1 两页；`:120—129` 两次完整 spawn 参数比较 | 是 |

- 另：118/119 在整改 r3 补了 `dblclick`＋`pageRequests===1`＋`unique===45`（`m2-fix-r3.md:11` 的 M2S2-01 整改），该补充随拆分一并搬入（`:25—39`）。
- 限制（不阻断）：**无法逐字节**证明「断言逐字未改」——拆分前文件无快照、未进版本库；可证的是「四例名逐字一致＋拆分前记录的特征断言均在＋两次实跑同名」。建议把新增行的「用例名与断言逐字未改」改为「用例名逐字未改；断言与拆分前记录一致」（PC4-04）。

### 2.4 漏搬／重搬

```text
$ grep -rln "118/119 首屏" tests/  → tests/e2e/waterfall/paging.spec.js（仅此一处）
$ grep -rln "121 跳页失败"  tests/  → paging.spec.js
$ grep -rln "664 长图跨屏"  tests/  → paging.spec.js
$ grep -rln "24 多页卡片定位" tests/ → paging.spec.js
$ grep -n "118/119\|121 跳页\|664 长图\|24 多页" tests/e2e/waterfall/waterfall.spec.js  → 0 命中
```

- **漏搬 0**：四例全在 `paging.spec.js`；`waterfall.spec.js` 零残留。
- **重搬 0**：四例名在全仓各只出现一次。
- seq 24 在 `waterfall.spec.js:195` 另有一例 `'24 卡片定位动作直达既有 reveal 端点（随 696 证据，spawn 注入桩）'`——与本组 `'24 多页卡片定位…'` 是**同一 seq 的两个不同断言面**（动作位→端点接线 vs 多页文件选择），不是重复承载。§7:24 的验法引用亦分列两处，未被本轮改动。

## 3. 登记完整性双向差集（派单第 4 问）

### 3.1 方法

```text
取方案全文中形如 tests/…js 的路径（去通配）→ 与磁盘 tests/**/*.js 求双向差集；
B05 判定范围限定 tests/*/waterfall/ 与 tests/e2e/fixtures/（其余目录属 B02/B03/B04，不在 §14.2 登记范围）。
方案路径 38 条；磁盘 tests 下 206 个 .js。
```

### 3.2 方案有、磁盘无（17 条）——均为未施工里程碑的前向登记

| 文件 | 归属里程碑 | 状态 |
|---|---|---|
| `tests/e2e/waterfall/topbar.spec.js`、`theme.spec.js`、`page-input.spec.js`、`panel-list.spec.js`、`source-buttons.spec.js` | M3（85／106—118／128／130／456—464／521） | 未施工 |
| `tests/unit/waterfall/hotkeys.test.js`、`page-input-model.test.js`、`topbar-model.test.js` | M3 | 未施工 |
| `tests/unit/waterfall/preview-model.test.js`、`tests/integration/waterfall/preview-cache.test.js`、`hd-fetch.test.js`、`tests/unit/waterfall/tag-cn.test.js` | M4（690—707） | 未施工 |
| `tests/e2e/waterfall/cluster.spec.js`、`contextmenu.spec.js`、`tests/integration/waterfall/dpy-markers.test.js`、`similarity-round.test.js`、`tests/unit/waterfall/cluster.test.js` | M5（675—689／751—761） | 未施工 |

- 判定：**0 幽灵**。17 条全部属未施工的 M1／M3／M4／M5（本批只施工到 M2），是方案阶段的前向登记，不是虚假声明。

### 3.3 磁盘有、方案无——B05 范围内 **1 条缺登**

```text
$ python 差集（B05 范围）
tests/e2e/fixtures/m3-env.js            ← 非 B05（B03/B04 夹具，同目录）
tests/e2e/fixtures/m5-env.js            ← 非 B05
tests/e2e/fixtures/platform-env.js      ← 非 B05
tests/e2e/fixtures/workbench-seed.js    ← 非 B05
tests/unit/waterfall/waterfall-model.test.js   ← **B05 M2，缺登**
```

**PC4-01（阻断）：`tests/unit/waterfall/waterfall-model.test.js` 未登记。**

- 文件自述：`// B05 M2 单元：视图模型纯函数（卡片身份、底色亮度与前景自适应、状态角标、展示位）。`（`:1`）
- 三例：`646 卡片身份：同作品不同图片页是两张卡`（`:17`）、`REQ-D019-1 前景自适应：亮底取深色、暗底取浅色（非固定单色）`（`:23`）、`645/668 状态角标与来源展示位（前端只读投影，不二次判定）`（`:33`）。
- 性质：**整改 r2 新建**的 B05 M2 交付文件（`m2-fix-r2.md:176`「只新增 1 个单测文件 `waterfall-model.test.js`」；`:197—199` 逐条登记三例），M2 一审／二审均以它为证据（`m2-first-review-r4.md:230—231`、`m2-first-review-r5.md:262`、`m2-second-review-r2.md:84`）。
- 现盘实测：**2518 B**（02:50）。
- 方案内检索：`grep -n "waterfall-model.test" artifacts/B05/construction-plan.md` → **0 命中**；§14.2 无行，§7 亦无任何 seq 引用它。
- 为什么算缺登而不是「§14.2 只列 §7 已命名测试」可解释的排除：① §14.2 已有先例登记「非 §7 命名」的同类新文件——`:718` `T/E 后发 rotate-download.spec.js`；② 该单测承载 `rotate-download.spec.js:46` 明确转交的**暗底分支**（用例名原文「暗底分支见单测」），后发 REQ-D019-1 的证据链有一半只存在于此文件；③ 它是代码后缀文件，受 20 KB 钩子约束，§14.2「逐件预算均 <20000 B」的清单若不收它，预算表就不覆盖本批全部测试文件。
- 判定：**缺登 1 条**，违反派单 §1 第 4 问的「0 缺登」，与变更 r4 自身理由（事后新增文件不登记即违反「不得事后补救」）同类。

### 3.4 §14.2 表头计数已与行数不符

- `:681` 表头原文：「（**32 件**测试＋夹具，均为代码后缀、受 20 KB 钩子约束；逐件预算均 <20000 B…）」
- 当前行数：`T/U` 12 ＋ `T/I` 9 ＋ `T/E` 12 ＝ **33 个测试行**（`:685—717`），另有 `T/E 后发` 1（`:718`）、fixture 3（`:719—721`）、既有增量 1（`:722`），共 38 行。
- 32 ＝ 变更 r4 之前的测试行数（12＋9＋11）；新增 `paging.spec.js` 后未同步 → **表头少 1**（若再补 PC4-01 行则为 34）。
- 判定：**PC4-02（非阻断）**——散文计数错误，不改义务；但本轮变更正是加行，建议一并改。

## 4. 体积实测（派单第 2、5 问）

```text
PS> Get-ChildItem tests/e2e/waterfall -File | Select Name,Length
blacklist.spec.js          4652
paging.spec.js             6790
preview.spec.js            3241
rotate-download.spec.js    5914
tag-display.spec.js        4515
waterfall.spec.js         14284

PS> (Get-ChildItem src,tests -Recurse -File | ? Length -gt 20000).Count
2
PS> 明细：src/server/pinyin-table.json 266981；src/server/tag-cn.json 388749
```

- `paging.spec.js` **6790 B**：与新增行「实测 6790」逐字节一致。
- `waterfall.spec.js` **14284 B < 20000**：已回到钩子限内。
- 超 20000 的 2 个文件均为 `.json` 数据文件，不在 `.git/hooks/pre-commit` 的 `case` 代码后缀白名单（`*.js|*.mjs|…|*.html`，其余 `*) continue`）→ **CODE_COUNT=0**，与派单第 5 问「回到 CODE_COUNT=0」一致（ALL_COUNT=2 为数据文件，方案 §14.2 已按「非代码」口径登记）。
- 预算时效（PC4-03，非阻断）：`:716` 仍写 11000，实测 14284（+30%）；余量由 9000 降至 5716 B。建议改「实测 14284」，与 `:717`／`:719`／`:720` 的「实测」写法一致。

## 5. 四校验器实跑（末行原文）与字节（派单第 6 问）

```text
$ node tools/verify-batch-plan.mjs
PASS V1–V7                                                        EXIT=0

$ node tools/verify-schedule.mjs
PASS S5 批次表与项数
PASS S6 后发需求对应 — 19 条
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）                          EXIT=0

$ node tools/verify-batch-table.mjs B05
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：（待填） 114 / 未实现 30 / 已实现 8 / 待依赖 1
PASS BATCH-TABLE B05                                              EXIT=0

$ node tools/verify-readers.mjs
PASS ZERO-READER keys=863                                         EXIT=0
```

- 字节：**146443 B／774 行／`b5cb6321…dd76`**（改前 146060，+383 B）。
- 20 KB 钩子：本轮 diff 只含 `.md`，不适用；`CODE_COUNT=0`（§4）。
- 键数 863 与上一轮一致（本轮无代码改动）。

## 6. 自检与结论

### 6.1 发现

| 编号 | 位置 | 事项 | 阻断 |
|---|---|---|---|
| — | `:716` | 拆法列注「已拆出 `paging.spec.js`，见下行」，指向正确，未删原拆法 | 否（成立） |
| — | `:717` | 新行层级/路径/预算/二级拆法齐备，实测 6790 与实产一致 | 否（成立） |
| — | 四例 | 名与拆分前记录（`m2-fix-r2.md:190—193`）逐字一致；特征断言全在；漏搬 0、重搬 0 | 否（成立） |
| — | 体积 | `paging` 6790、`waterfall` 14284，`CODE_COUNT=0`（超限 2 件均为 `.json`） | 否（成立） |
| — | 校验器 | 四支全 PASS，末行见 §5 | 否（成立） |
| **PC4-01** | `tests/unit/waterfall/waterfall-model.test.js` | B05 M2 新建单测（646／REQ-D019-1／645+668 三例，2518 B）在 §14.2 **无登记行**、在 §7 **无引用**；且 `rotate-download.spec.js:46` 把 REQ-D019-1 暗底分支转交该单测 → 后发证据链一半无登记 | **是** |
| PC4-02 | `:681` 表头 | 「32 件测试＋夹具」与当前 33 个测试行（+1 后发、3 fixture、1 既有）不符；加 PC4-01 行后应为 34 | 否（散文计数；建议同批改） |
| PC4-03 | `:716` | 预算仍 11000，实测 14284（+30%），余量 5716 B | 否（预算非硬限；建议改「实测 14284」） |
| PC4-04 | `:717` | 「用例名与断言逐字未改」中「断言逐字」不可逐字节证（拆分前无快照）；可证的是名逐字＋特征断言在 | 否（建议改为「用例名逐字未改；断言与拆分前记录一致」） |

### 6.2 判定

- 派单第 1、2、3、5、6 问均成立（四例名与数、无重复承载且 <20000、共用既有两 fixture 无新造层、seq 集合与 `CODE_COUNT=0`、四校验器全绿）。
- **第 4 问不成立**：§14.2 仍有 1 条未登记的 `tests/` 交付文件（PC4-01）。这正是变更 r4 要堵的同类口子，且该文件还承载后发 REQ-D019-1 暗底分支的唯一证据。
- 按「事实不成立」一类阻断 → **FAIL/1**。

### 6.3 最小修法（一处事实一处表示）

1. `:717` 之后（或 `:718` 前后）增一行：

```text
| T/U 后发 | `tests/unit/waterfall/waterfall-model.test.js`（B05 M2 新建：646 卡片身份／REQ-D019-1 亮暗底前景自适应／645+668 角标与来源展示位；`rotate-download.spec.js::'REQ-D019-1 断言7…'` 的暗底分支由此单测承载） | 实测 2518 | 不拆 |
```

2. `:681` 表头「32 件测试＋夹具」→ 34 件（33＋1；若不计 `T/E 后发` 则为 33），或改为「逐文件见下表」免手数。
3. （可选，PC4-03）`:716` 预算 11000 → 实测 14284。
4. （可选，PC4-04）`:717` 括注「用例名与断言逐字未改」→「用例名逐字未改；断言与拆分前记录一致」。

以上 1＋2 为阻断项修法；3／4 为同批可一并处理的表述精度问题。

### 6.4 自检

- **只读**：除本报告外零写入；`D:/tmp/` 只写 `pc4-base.md`（上一轮候选复原）、`pc4-r4.diff`（本轮 diff）。未覆盖 `plan-change-r2-review-r1/r2/r3.md`（18181／14034／15878 B）与 `plan-change-r3-review-r1.md`（21161 B）；未改方案（审查前后 `b5cb6321…`／146443 B）、未改提案（2949 B）、未改账目（mtime 22:06）。
- **未执行** `git commit`／`git checkout`／`git stash`；未改 20 KB 阈值；未新增/删除任何代码或测试文件。
- **派单六问逐条**：① 新增行与实产一致 → **是**（6790；四例 118/119、121、664、24 逐条比对，无改名/漏搬/重搬；断言见 §2.3 限制）② `waterfall.spec.js` 已不含四例、14284 < 20000 → **是**（§2.4／§4）③ 同一职责按用例族切分、共用 `proof.js`＋`waterfall-env.js`、无新 fixture／工具／层 → **是**（`paging.spec.js:4—5`；`tests/e2e/fixtures/` 无本轮新增文件）④ §14.2 未登记 tests 文件 → **否，1 条缺登**（PC4-01）⑤ seq 集合不变（M2 25 行未动）、`CODE_COUNT=0` → **是**（diff 仅 §14.2 两行）⑥ 四校验器末行＋字节 → §5。
- **未做**：不重判 M2 交付本身（属 M2 二审）；不做 G 行终态复判；不判 `waterfall-model.test.js` 的断言质量（只判登记完整性）。
- **PASS/FAIL 覆盖范围**：只覆盖 146060 → 146443 的两行。后续任何内容层变更须重新增量一审；本报告不构成 B05 批次收口。
