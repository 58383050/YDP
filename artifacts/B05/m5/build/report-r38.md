# report-r38 · B05 M5 整改（N-04 残留：页身份编码收口到 `clusterKey` 一处）

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：功能完整／模块化（含四子条＋20 KB）／
禁止补丁套补丁／禁止给不存在的东西加判定、校验／必须留下良好的修改空间。五项并列，PASS 需同时成立。

依据：`report-r37.md` §C3 自报残留（`pairing.js:14` `pairKeyOf`、`:18` `pageKeyOf` 各自拼页身份编码，
与 `cluster.js:8` `clusterKey` 是同一事实的第二、第三处表示）；r15 §4-N-04 判阻断（最高要求 5）。

改动面（2 文件，均非 misc-search）：`src/server/similarity/pairing.js`、
`tests/unit/similarity/pairing.test.js`。未触碰 `src/server/misc-search/**`、`src/web/misc-search/**`、
`tests/*/misc-search/**`。

## C1 DONE — 页身份编码唯一权威＝`clusterKey`

改前三处编码：

```text
src/server/similarity\cluster.js:8:  return `${workId}|${pageKey ?? ''}`;
src/server/similarity\pairing.js:14:  return `${left.workId}|${left.pageKey ?? ''}|${right.workId}|${right.pageKey ?? ''}`;
src/server/similarity\pairing.js:18:  return `${page.workId}|${page.pageKey ?? ''}`;
```

改法（`pairing.js` 改后 95 行）：`:6` 新增 `import { clusterKey } from './cluster.js';`（域内单向，
`cluster.js` 无 import，不成环）；`:16-18` `pairKeyOf(left, right)` →
`` `${clusterKey(left)}|${clusterKey(right)}` ``（页对键仍是两页事实的组合，分隔符只出现在页对键这一层，
不是第三套页身份编码）；`pageKeyOf(page)` 整删，`planPairs` 的 `memberPageKeys`（`:85`）与复用判定
（`:92`）改调 `clusterKey(pageIdOf(...))`，语义不变（同 `(workId,pageKey)` ⇒ 同键）。`samePage` 保留：
它只判「是否同一页」这一布尔事实，不产出编码，不属重复表示。

改后命令与输出（派单 §改法 4）：

```text
PS> rg -n '\$\{.*workId.*\}\|' src/server/similarity
src/server/similarity\cluster.js:8:  return `${workId}|${pageKey ?? ''}`;
```

唯一命中 `cluster.js:8`。

## C2 DONE — 用例断言页对键由 `clusterKey` 组合

`tests/unit/similarity/pairing.test.js:43`
`685 页对键由 clusterKey 组合：同页对去重、异页不合并`：`clusterKey({1,'p0'}) !== clusterKey({1,'p1'})`
（同 workId 不同页不塌缩成同键）；`necessaryPairs({requiredPages:[left,{...left}], peerPages:[right]})`
长度 1 且为 `{1,'p0'} × {2,null}`（重复输入经页对键去重后只留一对，键仍按页区分）。

说明（如实）：旧实现语义等价，本用例改前也绿，属**键格式的静默契约断言**（派单 §验证 允许的可选项）；
收口证据是 C1 的 `rg` 唯一命中，不是本用例。

## 验证

```text
PS> node --test
ℹ tests 1340 / pass 1339 / fail 0 / cancelled 0 / skipped 1 / todo 0
重点目录 tests/unit/similarity/*.test.js + tests/integration/similarity/*.test.js
ℹ tests 83 / pass 83 / fail 0 / skipped 0
✔ 685 页对键由 clusterKey 组合：同页对去重、异页不合并
PASS V1–V7 / PASS SCHEDULE（55 项 / 1120 条 / 后发 19） / PASS BATCH-TABLE B05 / PASS ZERO-READER keys=1193
COUNT=0；pairing.js = 3771 B；pairing.test.js = 2176 B
SNAPSHOT modules=248 seq=34/30 missing=2 state=0（missing 124,125＝本批「不涉及」，非新增缺口）
导出面未变：necessaryPairs,normalizePair,planPairs（无新增公开面）
```

## 五项逐条表态

1. 功能完整：页对键、成员键、复用判定三条路径行为不变，`node --test` 1339 pass／0 fail 为可运行证据。
2. 模块化：仅新增一条域内单向 import（pairing→cluster），无 `extends`、无模块级可变状态，
   `pairing.js` 3771 B ≪ 20 KB；单一职责未变（仍只回答「哪些页对要比较」）。
3. 禁止补丁套补丁：删掉 `pageKeyOf` 与 `pairKeyOf` 内联编码，回到唯一权威，无覆写／兼容层。
4. 禁止给不存在的东西加判定：无新增公开面、无新增校验分支、无回退；`samePage` 不产出编码故不合并。
5. 修改空间：同一事实（页身份编码）3 处降为 1 处，后续改键格式只动 `cluster.js:8`。
