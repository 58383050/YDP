# B03 账目回填 r11 定点整改报告(二审 r6 唯一阻断闭合)

日期:2026-11-09。范围:二审 r6(`fillback-second-review-r6.md` FAIL / 1 阻断)的 2 处 loc 修正,其余零改动。

## §0 二审阻断原文与主控复核 → 本人核实

**阻断 1**:fill.json seq 10 `loc` 与归类表同 seq `carrier` 所写 `identity/routes.js:24`,但 `:24` 是 `method: 'POST'`,属 `/api/artists/:id/selection`;确认候选端点路径在 `:30`,handler 在 `:31`。应改 `identity/routes.js:31` + `binding.js:169`(`confirmCandidate` 定义处,行号自行核实)。

核实(本轮自证,非引上轮):

```
$ sed -n '18,36p' src/server/identity/routes.js   (节选,绝对行号)
23:    {
24:      method: 'POST',                              ← :24 确为 selection 端点 method 行(阻断成立)
25:      path: '/api/artists/:id/selection',
26:      handler: ({ params, body }) => setArtistSelection(...),
28:    {
29:      method: 'POST',
30:      path: '/api/binding-candidates/:id/confirm',
31:      handler: ({ params }) => confirmCandidate(repo, requireId(params)),   ← 语义承载行

$ grep -n "confirmCandidate" src/server/identity/binding.js
169:export function confirmCandidate(repo, candidateId) {    ← 定义处 :169(与二审预判一致)
```

**阻断 2**:fill.json seq 161 `loc` 与归类表同 seq `carrier` 所写 `human-actions.js:12`,但 `:12` 是 `...record` 展开;重复停用拦截在 `:10`。应改 `:10`(或 `:7 decideAction` 作符号入口并注明 `:10` 拦截分支,二选一)。

核实:

```
$ sed -n '1,16p' src/server/account-health/human-actions.js   (节选)
 7: export function decideAction(record, action, { nowMs, hasOpenFault = false } = {}) {
 8:   if (action === 'disable') {
 9:     // 161 M03=C:已持久停用的同一账号不得再次提交,…
10:     if (record.state === 'disabled') return { noop: 'already_disabled' };   ← 拦截分支
11:     const next = {
12:       ...record,                                     ← :12 确为展开行(阻断成立)
```

**选择说明(seq 161 二选一)**:主 loc 取 `:10`(拦截分支本体)——该行是可回查的具体分支断言点,`:7` 是函数入口、不特指重复停用拦截(函数内还承载其它分支)。loc 内保留 `decideAction :7` 附注,双行号齐全,与派单第二种写法等效且更精确。

## §1 两处改前 → 改后

### fill.json

| 位置 | 改前 | 改后 |
|---|---|---|
| seq 10 loc | `src/server/identity/routes.js:24 POST /api/binding-candidates/:id/confirm ← binding.js:169 confirmCandidate` | `src/server/identity/routes.js:31 POST /api/binding-candidates/:id/confirm ← binding.js:169 confirmCandidate` |
| seq 10 loc(同串内入口枚举,同一语义) | `人工入口仅 :24/:45 两条` | `人工入口仅 :31/:45 两条` |
| seq 161 loc | `src/server/account-health/human-actions.js:12 already_disabled noop(decideAction :7,…) ← account-health/routes.js:39 commitAction` | `…human-actions.js:10 already_disabled noop(decideAction :7,…) ← account-health/routes.js:39 commitAction` |

fill.json 其余字段(status / depends / plan / ev / notes)零改动;实现方式为 3 个唯一串文本替换(每个替换前计数校验命中数=1,脚本 `D:\tmp\r11_apply.mjs`)。

### fillback-196-classification.csv(仅 seq 10 / 161 两行,行前缀限定)

| 行 | 列 | 改前 | 改后 |
|---|---|---|---|
| seq 10 | carrier | `…identity/routes.js:24 POST /api/binding-candidates/:id/confirm…人工入口仅 :24/:45 两条…` | `…:31 POST…人工入口仅 :31/:45 两条…` |
| seq 10 | carrier_expect | `method \| export function confirmCandidate \| …` | `confirmCandidate( \| export function confirmCandidate \| …` |
| seq 161 | carrier | `…human-actions.js:12 already_disabled noop…` | `…human-actions.js:10 already_disabled noop…` |
| seq 161 | carrier_expect | `record \| commitAction(` | `already_disabled \| commitAction(` |

**carrier_expect 核的是语义承载符号,非通用词**:
- seq 10:`method` 是通用词,弃;改 `confirmCandidate(`——`:31` handler 行的实际语义承载调用,自检 1:1 配对断言(行内子串)通过。
- seq 161:`record` 是通用词,弃。首改 `export function decideAction`,被归类表自检当场拦下(`FAIL seq 161 expect miss: human-actions.js:10 lacks [export function decideAction]`)——该符号在 `:7` 而主 loc 是 `:10`,1:1 配对不成立。改为 `already_disabled`:`:10` 行独有字面量(`return { noop: 'already_disabled' }` 的分支标记),正是语义承载所在。此失败→修正过程本身即自检脚本按设计工作的证据,如实登记。

## §2 同类扫描

命令:

```bash
grep -n "routes.js:24\|human-actions.js:12" artifacts/B03/fill.json artifacts/B03/fillback-196-classification.csv
```

命中 9 处,逐处判定(同一语义才改):

| # | 文件:行 | 所属 seq | 引用语义 | 判定 |
|---|---|---|---|---|
| 1 | fill.json:17 | 10 | confirm 端点 handler 定位 + 人工入口枚举 | **改**(:31 / :31/:45) |
| 2 | fill.json:48 | 45 | `identity/routes.js:24-56` 七端点枚举**区间** | 保留——区间起点指路由数组首个端点(`:24` method 行),覆盖整个路由表,非 confirm handler 定位;该区间语义下 `:24` 无误 |
| 3 | fill.json:71 | 63 | 同上区间枚举(ev 内) | 保留(同 #2) |
| 4 | fill.json:167 | 144 | `account-health/routes.js:24` 处置端点 | 保留——不同文件不同域,与阻断无关 |
| 5 | fill.json:293 | 161 | 拦截分支定位 | **改**(:10) |
| 6 | CSV seq 10 行 | 10 | 同 #1 | **改** |
| 7 | CSV seq 45 行 | 45 | 同 #2 | 保留 |
| 8 | CSV seq 144 行 | 144 | 同 #4 | 保留 |
| 9 | CSV seq 161 行 | 161 | 同 #5 | **改** |

结论:错误行号引用仅存在于 seq 10 / seq 161 两行的 confirm-端点/拦截分支语义中,已全部修正;其余 4 处保留均属不同语义(区间枚举 ×2、他文件端点 ×2),保留理由如上。

## §3 派生一致性与校验

- `rule-table.md` 由 `node tools/export-batch-table.mjs B03` 从新 fill.json 重生成,未手改;抽查 G-CAND-14(rule-table.md:13)与 G-CAND-168(rule-table.md:51)行,loc 已为 `:31` / `:10`,与 fill.json 同值。
- 三元组两口径一致:fill.json status 计数 `{已实现 41, 待依赖 21, 未实现 134}`;`verify-batch-table B03` 统计行 `待依赖 21 / 已实现 41 / 未实现 134`。本轮未改任何状态、depends、判定。
- 四支校验末行:
  ```
  PASS V1–V7                                    (verify-batch-plan.mjs)
  PASS SCHEDULE(55 项 / 1120 条 / 后发 19)      (verify-schedule.mjs)
  PASS BATCH-TABLE B03                          (verify-batch-table.mjs)
  PASS ZERO-READER keys=514                     (verify-readers.mjs)
  ```
- 归类表机读自检:`PASS CLASSIFICATION 196`(196/196,见 §1 的一次 expect 失败→修正记录)。

### SHA256

| 文件 | 改前 | 改后 |
|---|---|---|
| artifacts/B03/fill.json | `7209c09a040a2a5da38aad3786e9bb36d5bf5ffcebfc61f938a18057b6a3e558` | `8ba5d6019b1f0c97126ebc1810a2032a1bf6b4c991711703d3e3d246521d378f` |
| artifacts/B03/fillback-196-classification.csv | `f0d43250712bf98770d54d1a03f37c15d494fb50f542a94ccfa0e1d160cc9c6f` | `39a0b75794c278b208995f02e1ea8699c28c6ac35b9a84c1b1da7c78d72bd866` |
| artifacts/B03/rule-table.md(重生成) | `9e36fc2915e8cf9a95da16a8db63d0fd435d8a8dc6ec33fe387373c03b5787c8` | `96bc788c1e4a986a2cfa3e38d1ebfe9aaef35a6793a400b54f6eab3a759d338c` |
| artifacts/acceptance/G_需求到新实现_验收矩阵.csv | `4b072ea2c16cd917f12af0fa73bafc42c141ee25660c3fd14e1ca9d7f08f1f1e` | 同改前(本轮未动) |

改动纪律:fill.json 相对 git HEAD 的 diff 含 r7—r10 累计未提交改动,非本轮造成;本轮字节变化仅为 §1 所列 3 个唯一串(fill)+ 2 行 4 处字段(CSV)+ 重生成派生表。本轮未动 `src/`、`tests/`、`ledger/`、`artifacts/acceptance/`;二审的 ev 判据支观察项(37/41 缺字面分支标记)按派单未动。临时脚本在 `D:\tmp\r11_apply.mjs`(仓外,一次性)。

## §4 五项表态

1. **功能完整**:不涉新功能;2 处 loc 修正使账目定位指向真实语义承载行(`:31`/`:10`),196 行 seq 覆盖不变,四支校验与归类表自检全 PASS,三元组 41/21/134 与 r10 收口值一致。**不违反。**
2. **模块化**:零代码改动;修正的是账目对既有分层(路由层 handler / 领域层拦截分支)的指向精度,依赖方向不变。**不违反。**
3. **禁止补丁套补丁**:未新建文件、未加旁路;同一错误引用在 fill/CSV/rule-table 三处同值修正,同一事实仍单一表示(rule-table 由导出器派生,非第三份手写账)。**不违反。**
4. **禁止给不存在的东西加判定**:expect 改为真实行内子串断言(`confirmCandidate(`/`already_disabled`),自检脚本当场拦截了一次不成立的断言(§1)并修正——未保留任何对不上行的校验项。未新增无调用方字段。**不违反。**
5. **必须留下良好的修改空间**:总改动 = 3 串 + 2 行 + 1 次派生重生成;保留的 4 处区间枚举引用语义自洽,未为"对齐"而盲目全局替换。**不违反。**
