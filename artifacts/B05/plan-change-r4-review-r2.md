PLAN_CHANGE_REVIEW_INCREMENTAL: PASS/0

# B05 方案范围变更 r4b · 增量一审 r2（补登 `waterfall-model.test.js`＋表头计数）

判据 ＝ 项目最高要求（五项原文，`AGENTS.md` 顶部；本轮在 §1—§3 逐项对表，不重述判定）。

审查方式：只读（除本报告外零写入）；临时副本只落 `D:/tmp/`；未执行 `git commit`／`checkout`／`stash`，未改 20 KB 阈值。审查时点：`2026-11-16 03:26—03:30`（本地）。

## 0. 对象与基线（可复算）

```text
$ wc -c artifacts/B05/construction-plan.md && wc -l artifacts/B05/construction-plan.md && sha256sum artifacts/B05/construction-plan.md
146916 artifacts/B05/construction-plan.md
775 artifacts/B05/construction-plan.md
d18458e1cfb18269d0529f55fdf79ac4d93036cac8293a447c7ac8e7a9b8ab16   （mtime 03:17）

$ cp /d/tmp/pc4-base.md /d/tmp/pc5-base.md && patch -p0 pc5-base.md < pc4-r4.diff   # 复原上一轮候选
patching file pc5-base.md
146443 pc5-base.md / b5cb632139e2ec73（＝r4 审时字节与指纹，逐字节复原）

$ diff -u /d/tmp/pc5-base.md artifacts/B05/construction-plan.md > /d/tmp/pc5-r4b.diff ; grep -c "^@@" /d/tmp/pc5-r4b.diff
2    # @@ -678,7 +678,7 @@ ＝ :681 表头；@@ -694,6 +694,7 @@ ＝ :697 新增一行
```

- 改前 **146443 B／774 行**；改后 **146916 B／775 行（+473 B）**：表头行内改写＋新增一行。
- 实改两处，与派单 §0 申报一致；**无未申报改动**（diff 全文只有这两处，`§7`、`§9`、`§10` 等未动）。
- 提案 `plan-change-r4b.md` 2777 B／mtime 03:18；账目未动（mtime 22:06）；代码未动（`waterfall-model.test.js` mtime 02:50、2518 B）。

## 1. 两处逐处核对

### 1.1 `:681` §14.2 表头（PC4-02 的对象）

改前 → 改后：

```text
改前：**§14.2 补齐 · §7 已命名测试与 fixture 逐文件清单**（32 件测试＋夹具，均为代码后缀、受 20 KB 钩子约束；
      逐件预算均 <20000 B，单件超 20000 B 才按用例族/功能边界拆）：

改后：**§14.2 补齐 · 测试与 fixture 逐文件清单**（34 件测试＋夹具，均为代码后缀、受 20 KB 钩子约束；
      逐件预算均 <20000 B，单件超 20000 B 才按用例族/功能边界拆。含三件非 §7 命名件：后发 rotate-download.spec.js、
      变更 r4 paging.spec.js、变更 r4b waterfall-model.test.js）：
```

- 标题去掉「§7 已命名」限定 —— 这是实质修正：清单确实含非 §7 引用件（r1 §3.3 指出的口径矛盾由此消除）。
- 件数 32 → 34，与新增一行同步（实数见 §2）。
- 判定：**成立**。

### 1.2 `:697` 新增 `waterfall-model.test.js` 行（PC4-01 的对象）

当前原文：

```text
| T/U | tests/unit/waterfall/waterfall-model.test.js（变更 r4b：整改 r2 新建；三例＝646 卡片身份、REQ-D019-1 前景自适应含暗底分支、
        645/668 角标与展示位，暗底分支由 rotate-download.spec.js:46 转交本单测承载） | 实测 2518 | 不拆；若再超，按「视图模型」与「前景自适应」两支拆 |
```

逐项对磁盘：

| 声明 | 实测 | 一致 |
|---|---|---|
| 路径 `tests/unit/waterfall/waterfall-model.test.js` | 文件在盘，2518 B（mtime 02:50） | 是 |
| 「实测 2518」 | `ls -l` → 2518 | 是（逐字节） |
| 「三例＝646 卡片身份」 | `:17` `test('646 卡片身份：同作品不同图片页是两张卡'` | 是 |
| 「REQ-D019-1 前景自适应含暗底分支」 | `:23` `test('REQ-D019-1 前景自适应：亮底取深色、暗底取浅色（非固定单色）'` | 是 |
| 「645/668 角标与展示位」 | `:33` `test('645/668 状态角标与来源展示位（前端只读投影，不二次判定）'` | 是 |
| 「暗底分支由 `rotate-download.spec.js:46` 转交」 | `rotate-download.spec.js:46` 用例名含「暗底分支见单测」 | 是 |
| 位置：`topbar-model.test.js` 行后 | T/U 段顺序 cluster→external-links→filter→hotkeys→layout-model→page-input-model→paging→preview-model→single-representation→sort-key→tag-cn→topbar-model→**waterfall-model**（字母序保持） | 是 |

- 判定：**成立**，且**PC4-01 闭合**（r1 的「§14.2 无行、§7 无引用」中，「无行」已消；「§7 无引用」本轮按提案声明不改，见 §3.3 说明）。

## 2. 件数实数（派单第 2 问）

逐段实点（脚本按 §14.2 表块首列分组，排除表头与分隔行）：

| 段 | 行数 |
|---|---:|
| `T/U` | 13 |
| `T/I` | 9 |
| `T/E` | 12 |
| `T/E 后发` | 1 |
| `fixture`（含 `fixture（T/I）`、`fixture 既有`） | 3 |
| `既有增量` | 1 |
| **表内合计** | **39** |

- 表头写 **34**；`13＋9＋12 ＝ 34` —— 与变更 r4 之前的 32（`12＋9＋11`）**同一口径**（只计 T/U＋T/I＋T/E 三段测试行，不含后发、fixture、既有增量）。
- 判定：**PC4-02 闭合**（按 r1 §3.4 本人给出的口径：32→33→34，与三段测试行数相等）。
- **PC4R2-01（非阻断，措辞）**：名词「34 件测试＋**夹具**」把 fixture 写进被计数的名词里，但 3 行 fixture 未计入 34；表内共 39 行。建议改为「34 件测试（另 3 行 fixture、1 行后发、1 行既有增量见下表）」或「件数见下表」。
- **PC4R2-02（非阻断，限定语）**：「含三件非 §7 命名件」按字面不成立——表内未被 §7 引用的件实为 **5** 个：

```text
tag-cn.test.js（T/U，M4 前向登记）
waterfall-model.test.js（T/U，变更 r4b）
paging.spec.js（T/E，变更 r4）
rotate-download.spec.js（T/E 后发）
egress-whitelist.test.js（既有增量，B02）
```

所列三件正是「由后发／变更引入」的那三件（tag-cn.test.js 属 M4 前向、egress-whitelist 属 B02 既有）。建议加四字限定：「含**由后发/变更引入的**三件非 §7 命名件」，即可与 5 的口径并存、不产生新计数。

## 3. 双向差集（派单第 3 问）

### 3.1 方法（同 r1 §3.1）

```text
取方案全文 tests/…js 路径（去通配）→ 与磁盘 tests/**/*.js 求双向差集；
B05 判定范围＝tests/*/waterfall/（不含 fixtures 目录——其中 4 件属 B03/B04）。
```

### 3.2 结果

```text
scope（B05 waterfall 目录在盘文件）19
缺登: []          ← 0
幽灵: 17          ← 全部为未施工里程碑的前向登记（M3 8 件、M4 4 件、M5 5 件），同 r1 §3.2
```

- **缺登 0**：r1 的唯一缺登 `tests/unit/waterfall/waterfall-model.test.js` 已被 `:697` 收进清单；其余 18 件（e2e 6＋unit 7＋integration 6，含 `_waterfall-fixture.js`）均可在方案内找到路径。
- **幽灵 0**（就「已施工范围」而言）：17 条未在盘路径分属 M1／M3／M4／M5，本批只施工到 M2，属方案阶段前向登记，不是虚假声明。
- 判定：**0 缺登、0 幽灵**，PC4-01 的差集侧闭合。

### 3.3 §7 未改是否成立（提案 §4 声明）

- 本轮 diff 只含 `:681` 与 `:697` 两处，`§7` 全文未动：645／646 仍指 `T/I/view.test.js::'645 已删除态'`／`'646 同PID各页独立卡片'`，668 仍指 `T/E/waterfall.spec.js::'668 无额外角标'`。
- 判定：**成立**。该单测是同一 seq 的**第二层证据**（纯函数层），不是第二份实现；§14.2 只解决「预算表覆盖全部交付件」，不改变 §7 的义务与验法，符合第 5 项「同一事实不得在多处重复表示」——§7 记义务/验法、§14.2 记文件预算，两处对象不同。
- 附带效果：后发 REQ-D019-1 的暗底分支此前只存在于代码与 M2 报告，现于 §14.2 有登记锚点（`:697`），后发证据链不再断在文档侧。

## 4. 四校验器实跑（末行原文）与字节（派单第 6 问）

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

- 方案：**146916 B／775 行／`d18458e1…ab16`**（改前 146443／774 行，+473 B）。
- 20 KB 机检（`Get-ChildItem src,tests -Recurse -File`）：

```text
> 20000 总数            2      （src/server/pinyin-table.json 266981、src/server/tag-cn.json 388749，均为 .json）
> 20000 且代码后缀       0      ← CODE_COUNT=0
```

- 本轮 diff 只含 `.md`，不触钩子白名单；口径与上一轮一致（**不变**）。
- `verify-readers` 键数 863 与上一轮相同（本轮无代码改动）。

## 5. 自检与结论

### 5.1 发现

| 编号 | 位置 | 事项 | 阻断 |
|---|---|---|---|
| — | `:697` | `waterfall-model.test.js` 行已入表；路径/实测 2518/三例/暗底转交来源逐项对盘一致；字母序保持 | 否（**PC4-01 闭合**） |
| — | `:681` | 件数 32→34，与 T/U 13＋T/I 9＋T/E 12 相等（同旧 32 口径）；标题去掉「§7 已命名」限定 | 否（**PC4-02 闭合**） |
| — | 差集 | B05 在盘 19 件 0 缺登；17 条幽灵均为未施工里程碑前向登记 | 否（成立） |
| — | `§7`／`§9` | 未改；seq 集合、证据行、20 KB 口径均不变 | 否（成立） |
| PC4R2-01 | `:681` | 「34 件测试＋**夹具**」把 fixture 写进被计数的名词，但 3 行 fixture 未计入（表内共 39 行） | 否（建议写明口径或改「件数见下表」） |
| PC4R2-02 | `:681` | 「含三件非 §7 命名件」按字面不成立：表内非 §7 引用件实为 5（另含 `tag-cn.test.js`、`egress-whitelist.test.js`） | 否（建议加「由后发/变更引入的」限定，四字） |

### 5.2 判定

- 派单六问：① PC4-01 → **闭合**（§1.2 七项对盘全一致）；② PC4-02 → **闭合**（§2 实数：13／9／12／1／3／1，合计 39；34＝13+9+12，与旧口径一致）；③ 双向差集 → **0 缺登、0 幽灵**（§3.2）；④ 无重复表示／无第二份清单 → **成立**（改动落回 §14.2 正本，未新增「补登清单」段，`grep "补登"` 0 命中）；⑤ 判据影响 → **成立**（seq 不变、§7 未动、`CODE_COUNT=0`）；⑥ 四校验器＋字节 → §4。
- 仅对「事实不成立、判据被放宽、双重表示、与原件冲突」阻断；PC4R2-01／02 是同一句括注的措辞精度（不涉义务、证据、件数主体、建批），且 PC4R2-02 的修法只是加限定语 → **PASS/0**。
- 未闭合项：无。

### 5.3 自检

- **只读**：除本报告外零写入；`D:/tmp/` 只写 `pc5-base.md`（上一轮候选复原）、`pc5-r4b.diff`（本轮 diff）。未覆盖 `plan-change-r2-review-r1/r2/r3.md`（18181／14034／15878 B）、`plan-change-r3-review-r1.md`（21161 B）、`plan-change-r4-review-r1.md`（17576 B）；未改方案（审查前后 `d18458e1…`／146916 B）、未改提案（2777 B）、未改账目（mtime 22:06）、未改代码。
- **未执行** `git commit`／`git checkout`／`git stash`；未改 20 KB 阈值；未新增/删除任何文件。
- **未做**：不重判 r1 已闭合的事实（除本轮明确复核的 PC4-01/02）；不做 G 行终态复判；不判 M2 交付本身；不判 `waterfall-model.test.js` 的断言质量（只判登记与计数）。
- **PASS 覆盖范围**：只覆盖 146443 → 146916 的两处（`:681`、`:697`）。后续任何内容层变更须重新增量一审；本 PASS 不构成 B05 批次收口，也不构成 M2／M4 已交付。
