FIRST_REVIEW_R2: FAIL/1

# B10 M3 收口一审 r2（增量：仅判上轮 FAIL 闭合）

- 候选指纹：`FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`，与派单一致。
- 审核范围：仅 Z1 F-01、Z2 F-02、Z3 联动；上轮已放行内容不重开。
- 结论：**FAIL/1**。F-01 仍有同类摘录错误；F-02 与联动项通过，另记 2 条报告一致性观察。

## Z1 F-01 根因闭合

### 已闭合部分

502 的原错误已纠正：

```text
src/web/shell/settings-extension/DataSection.vue:3: <button ... @click="setDataManagementOpen(true)">打开备份、恢复与图库管理</button>
src/web/shell/settings-extension/DataSection.vue:4: <DataManagementPage v-if="open" ... />
src/web/shell/settings-extension/DataSection.vue:5: </div>
```

`artifacts/B10/m3-closeout-build.md:170` 已把 502 改为 `:3`（按钮）与 `:4`（挂载）；A 节、F 节与 `fill.json:25` 三处均为 `:3`，原 F-01 的点名处已闭合。

### F-01 未闭合项 · 86 的 `:60` 摘录取错行

F 节 `artifacts/B10/m3-closeout-build.md:169` 仍写：

> `src/server/crawl/task-routes.js:52`、`:60`；... 摘录 `path: '/api/ui-prefs/:key',`；`method: 'PUT',`；...

实际源码：

```text
$ $x=Get-Content src/server/crawl/task-routes.js; 52..60 | % { '{0}: {1}' -f $_,$x[$_-1] }
52:       path: '/api/ui-prefs/:key',
53:       handler: ({ params }) => {
...
59:       method: 'PUT',
60:       path: '/api/ui-prefs/:key',
```

`:60` 的原文是 `path: '/api/ui-prefs/:key',`，不是 `method: 'PUT',`（后者在 `:59`）。报告虽然把 A 节的 `:60` 标为正确，但 F 节要求“该行原文片段”，实际摘录没有取自该行。这属于 F-01 的同类锚点/摘录错误：新锚点虽指向正确路径行，但复核证据本身不能证明该行内容，且说明“逐条复核每一个文件:行”没有真正落到 86 的 `:60`。

**Z1 结论：FAIL/1。** 修法：把 F 节 86 行的第二个片段改为 `path: '/api/ui-prefs/:key',`，或把锚点改为 `:59` 并说明它对应 `method: 'PUT'`；不能同时保留 `:60` 与上一行片段。

## Z2 F-02 闭合并账

### 分布与校验器

当前 `artifacts/B10/fill.json` 为 19 行：

```text
$ node -e "const f=require('./artifacts/B10/fill.json'); const s={}; for(const v of Object.values(f.rows)) s[v.status]=(s[v.status]||0)+1; console.log(Object.keys(f.rows).length,s)"
19 { '已实现': 15, '待依赖': 4 }
```

五条新填行分别为 `84`、`86`、`502`、`1079`、`1105`，状态均为 `已实现`；`loc` 和 `ev` 指向的文件、行、用例均存在。`502` 的 `loc` 已同步为 `DataSection.vue:3`。

规则表与 fill 的五条字段逐项相同：

```text
84 id true loc true ev true status true
86 id true loc true ev true status true
502 id true loc true ev true status true
1079 id true loc true ev true status true
1105 id true loc true ev true status true
```

`node tools/verify-batch-table.mjs B10` 实际输出：

```text
PASS T1 行数 — 表 19 / 计划 19
PASS T2 seq 序列 — 19 条顺序一致
PASS T3 id/原件/条目
PASS T4 原文逐字
PASS T5 状态与证据
PASS T6 fill 键集合 — 19 键全部命中
PASS T7 fill 行对齐 — 已填行 id 全部对齐
统计：已实现 15 / 待依赖 4
PASS BATCH-TABLE B10
```

末行与分布均符合本轮要求。fill 的 `loc` 是 A/F 节锚点的精简子集（84 取 4 个、86 取 3 个、502 取 3 个、1079 取 3 个、1105 取 4 个），但每个 fill 锚点都能在对应 F 节找到，未发现相反指向；不按“必须抄满 F 节全部锚点”另判失败。

### 报告一致性观察（不阻断）

- **W-01**：`artifacts/B10/m3-closeout-build.md:160` 的 D 节仍写 `fill.json`、`rule-table.md`、`ledger/` “保持原样”，与当前 15／4 的账目和已再生的规则表不一致。D 节标注为“原施工轮”，但读者会把它当成现行状态；应补一句“本表为原施工轮，F-02 后由主控回填／再导出”。
- **W-02**：`artifacts/B10/m3-closeout-build.md:179` 写“G 节只记本轮整改”，当前报告只有 F、F1、E 节，没有 G 节；应改成 `F1` 或 `E`。

**Z2 结论：PASS。** 数据面和校验器均已闭合；W-01/W-02 是报告表述观察，不影响 15／4 账目。

## Z3 联动

- `node D:/tmp/b05-fp.cjs` 仍为派单指纹 `FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`。
- `src/`、`tests/` 未出现新改动：当前 73 条状态项仍是上轮已有的 B10 M1—M3 未提交改动；最新 mtime 为 `2026-11-28 20:05:16`，早于本轮报告与账目变更。`fill.json`、`rule-table.md` 的 mtime 为 `2026-11-29 00:29:33`，与主控 F-02 处置一致。
- `artifacts/B05/m5/build/contract-snapshot.json` 仍是上轮已发现的越界写产物（mtime `2026-11-29 00:13:44`），本轮没有再次写入；其历史问题不因本轮报告修改而消失，也不重复计为本轮新增失败。
- 上轮 Y1—Y5 结论中，只有 502 锚点被本轮修正；84、86、1079、1105 的行为与测试结论未受报告/账目改动影响。Z1 的 86 摘录问题不影响 86 的 3 条定向用例计数。

**Z3 结论：PASS。** 未发现本轮新增源码或测试改动。

## 结论

- **F-01 未闭合**：`artifacts/B10/m3-closeout-build.md:169` 的 86 行 `:60` 摘录为 `method: 'PUT'`（实际 `:59`），该行实际是 `path: '/api/ui-prefs/:key'`。502 已修正，但“五行逐条复核”未完整成立。
- **F-02 已闭合**：fill 为 19 行 15／4／0，rule-table 与 fill 五条字段一致，`verify-batch-table` 末行 PASS 且统计 15／4。
- **Z3 通过**：候选指纹不变，`src/`、`tests/` 无本轮新改动；B05 快照的既有越界写仅作历史观察。
- **W-01/W-02**：D 节“保持原样”已过时；F1 引用了不存在的 G 节。两者不阻断账目，但应在报告收口前改净。

B10_M3_CLOSEOUT_FIRST_R2: PASS 2 / FAIL 1
