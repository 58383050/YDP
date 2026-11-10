核查完毕。全部机检与代码实证已取得，落 r2 审结报告。

# B03 M5 代码一审 r2 — 复核整改 r1 对 6 项阻断的处置

审席：只读，与作者不同会话（同 r1 席位续审）。判据＝项目最高要求五项原文（AGENTS.md 顶部）。全部结论独立复跑，未引用整改报告自述输出。

---

## §0 送审件哈希复算（25 文件 + MANIFEST）

25 文件逐个 `sha256sum` + `stat -c%s` 实测，与整改报告 §0.2 / 重冻后 `m05-build-report.md` §0 **逐行一致（25/25）**，其中 4 个本轮改动件（RowStatus `f546412a…/3614`、ArtistRow `8ade71d6…/7302`、PanelHeader `6690ea1e…/5759`、panel-shell.spec `214d8e3c…/15179`）与 §0.3 前后对照表吻合。

**MANIFEST 复算**：按报告给出的算法（25 文件 SHA-256 小写全串，按序拼 `"<相对路径> <完整hex>\n"` 再 SHA-256）用 `hashlib` 独立实现：

```
MANIFEST(actual) = 423096829fe0bab5299521a316b86e0bca9430de02c0f61f27ac65a348ab837e
MANIFEST(report) = 423096829fe0bab5299521a316b86e0bca9430de02c0f61f27ac65a348ab837e   ✓
```

冻结原件：`c2e1aee9…96cc / 469175 B`，实测一致 ✓。

## §1 B-1…B-6 逐条闭合判定

**B-1 冻结失效 — 闭合 ✓**
- 收口全表 25/25 逐字节一致，MANIFEST 可复算且相符（§0）。
- 「开工聚合哈希无法重算」说明**可接受**：`row-state.spec.js` 当时未跟踪、无 VCS 快照、全盘无副本（整改报告以 `git ls-files`＝0、`find` 仅 1 份实证），旧字节确实不存在；开工逐文件读数已给（24 件可用），唯一缺项即无法聚合成串。如实登记缺什么、为什么，不编造数值——符合第 4 项「不得编造」；且收口重冻已重建「候选即报告所述对象」这一 §0 的唯一职能，开工聚合哈希不再有回查用途。放行，但见观察 O6（流程教训）。
- 因类登记（「送审对象未随最后一次编辑重冻」而非用例替换）有三条可核外部事实支撑（8 张截图与 8 个 `test()` 一一对应等），r1 已核，维持。

**B-2 落点行号 — 闭合 ✓**
全表 51 行重算并加 `#` 序号列、「同 seq N（本表第 M 行）」取代无编号引用。独立抽查 **25 处**行区（超出要求的 12 行），含上轮全部 6 处点名：
- seq 10：`ArtistPanel.vue:349` `onSubmit(text) {` ✓、`:364` `identifyByUrl(url) {` ✓
- seq 66：`:418` `uidMatchIds(text) {`（`UID_QUERY` :142）✓
- seq 119：`:262` `cssVars() {` ✓；seq 127：`:629` `scheduleLeave() {`、`:621` `onKeydown`（含 seq 126 模态优先注释）✓
- seq 465：`:515` `toggleOther({ entry, el }) {` ✓；seq 500/501：`:289` `popoverRow`、`:223` `entries` ✓
- 另抽查 seq 3（ArtistRow:47 来源区 `<div class="artist-row__sources">`）✓、seq 505（SearchCandidates:82 `confirm`、:53 `OUTCOME_TEXT`）✓、seq 122（FastScroll :59/:85/:101/:124 四处全中）✓、seq 126（SourceManagerModal :122 `onKeydown`、:195 `add`）✓、seq 143（:189 `exceptionIds`、:466 `fetchOpenItems`）✓、seq 121/123（RowStatus:54 `open`）✓、seq 506（PanelHeader:100 `submit`）✓。
全部落在真实承载代码，无空行/定义冒充调用点。

**B-3 token 无出处色值 — 闭合 ✓**
`m05-build-report.md` §3.B 可检索到两行 `[选择]`：`#3A2320`（rowState.exceptionBackgroundDark，tokens.json:36）、`#22314A`（scanningBackgroundDark，:38），均带①理由（账目 426 只给语义约束并明言「颜色不用grill了」，hex 全仓/原件/账目 0 命中）②替代方案（等 grill / 确定性推导——并实测证明推导到不了本值③rgba 现算）③替换落点＝键路径。本会话独立验算推导反证：以 R 通道解 `252a+33(1−a)=58` 得 a=0.1142，G 通道得 55.7≈56（差 21）、B 得 55.5（差 23），与报告 `diff (0,21,23)` 一致——「不冒充推导值」的表态属实。选 (a) 标 `[选择]` 不换值，符合 AGENTS §4.4；`tokens.json` 本轮零改动（`b39c0e35…` 前后一致）✓。

**B-4 token 出处表 — 闭合 ✓**
§3 拆 A/B 两段。§3.A 12 条逐值带出处与行内片段：`#1a73e8`/`#c2e7ff`/`#BA68C8`/`#FF80AB`（原件 66、1358—1363，r1 已实文核命中）、`#000000de`（原件 66 `color:#000000de!important`，r1 grep 实文命中）、`#dadada`/`#e9eef6`/`#212121`/`#363636`（原件 66，r1 `grep -c` 各 1 命中）、`#252525`（账目 426/437，r1 已读原文）。本批 5 处实际变更（primary×2、accent×2、text、surface、border×2、background）逐条标注「本批由 X 改」。`dark.background #212121` 与原件深色页底 `#121212` 的差异如实登记 §7.12 交主题总案——不掩盖。闭合。

**B-5 composition — 闭合 ✓**
自读 `PanelHeader.vue:100-103`：

```js
submit() {
  if (this.composing) return;
  this.$emit('submit', this.term);
},
```

守卫在唯一提交口一处，`composing` 由模板 `@compositionstart/@compositionend`（:43-44）维护，无第二处 IME 分支。新增用例 `panel-shell.spec.js:156`（「506 输入法组合中的回车不提交检索…」）为真断言：`compositionstart` → fill → Enter → `rows.count()` 不收窄（≠只查元素存在）、`empty-state` count 0、**`inputValue()` 仍为全文（组合中不吞字符）** → `compositionend` → Enter → `empty-state` `data-kind='no-match'`（提交真实发生）。整改报告另附反向对照（删守卫→用例失败于 ：169 行计数断言→恢复转绿，chunk 名复原），用例非空转。闭合。

**B-6 ERROR_STATES 单源 — 闭合 ✓**
全 `src/web` grep：

```
ArtistRow.vue:71:  import RowStatus, { ERROR_STATES } from './RowStatus.vue';
ArtistRow.vue:105: ...ERROR_STATES.includes(t.state)
RowStatus.vue:38:  export const ERROR_STATES = Object.freeze(['failed', 'retry_failed']);
RowStatus.vue:55:  const error = ERROR_STATES.includes(task.state);
```

定义唯一（RowStatus），ArtistRow 只 import；`retry_failed` 语义第三处复制 0 命中（RowStatus:33 是 LABELS 标签映射，属状态文案权威实现，非集合副本）。净行数：ArtistRow 222→220（−2）、RowStatus 97→98（+1），合计 −1。依赖方向 ArtistRow（容器）→RowStatus（叶子），与既有单向一致。闭合。

## §2 抽查表

**落点 25 处**：见 §1 B-2（seq 3/10/66/119/121/122/123/126/127/143/465/500/501/505/506，含 r1 全部 6 处点名），全部命中。

**e2e 断言原文 8 条**（r1 已核 7 条强度不变，本轮加第 8 条新增用例）：
1. panel-shell 119：`style.position==='fixed'`、`box.width===500`、`y===48`、开合前后 `#app`/`.v-app-bar` 宽不变、`href===null`（r1 原文，本轮未动该用例）
2. row-state 120：`rgb(252,232,230)`/`rgb(232,240,254)`/透明三态逐行、状态框与名称/来源组矩形不相交（本轮零改动，`11670e2a…` 前后一致）
3. row-state 121：`page.on('request')` 断言 0 写请求、hash 不变（同上零改动）
4. exception-filter 186/194：真实 `action:normal` 端点解决待办后 `toBeInViewport`、勾选不变
5. fast-scroll 122：`thumbWidth===8`、hover `===12`、比例 `toBeCloseTo`
6. source-manager 505：`confirmCalls` `toHaveLength(1)`、失败文案 `/确认(未生效|失败)/`
7. panel-shell 127：焦点保护→离栏收起→延迟内返回取消→Esc 全时序
8. **新增** panel-shell 506（:156）：`expect(await rows.count()).toBe(total)`、`expect(await input.inputValue()).toBe('不存在的画师名')`、`await expect(empty).toHaveAttribute('data-kind','no-match')`

用例数 36→**37**（只增），既有用例标题与断言在 37 passed 输出中原样出现，**无放宽**。

## §3 回归与边界（独立复跑）

```
$ npm run build
  dist/web/assets/index-CXlcWd1n.js  212.00 kB │ gzip: 67.38 kB
  ✓ built in 18.01s                       （chunk 名与整改报告复跑读数一致）

$ npx playwright test tests/e2e/artist-panel
  37 passed (22.4s)

$ node tools/verify-readers.mjs
  PASS ZERO-READER keys=542
```

`git status --porcelain` 边界归因（多会话共享工作区，以 mtime 归属）：
- `artifacts/B03/fill.json`（M，16:43:10）、`artifacts/B03/rule-table.md`（16:43:24）、`ledger/*`（16:16 及更早）、`playwright.config.js`/`package.json`（11-08/11-09 上午）、`tools/scan-*.mjs`（10:21/12:59）——全部早于 M5 开工（identify.js 17:35），**非本轮**；
- `sources/frozen/**` 哈希未变 ✓；`src/server/**`：query.js/routes.js 11-08，`main.js` 19:26:54 属 B02 席位窗口（见 O1）；`tests/{unit,integration}/**` 两件 M5 相关测试哈希与 r1 实测相同（`2681d399…`/`de53b10b…`）零改动 ✓；
- 本轮实际改动只有 4 件（PanelHeader/ArtistRow/RowStatus/panel-shell.spec，mtime 19:48—19:49）＋两份报告，与整改报告 §0.3 声明一致。
- 按派单未跑全量 `npm test`（B02 域在建，不可归因）。

## §3 阻断清单

无。

## §4 观察项（不阻断）

- **O1**（自 r1 O5 延续）：`src/server/main.js` mtime 19:26:54 仍无归因（与 B02 席位 port-pool 19:26:36 编辑窗口重叠）。egress/m7-negatives 全绿，暂无守卫破口证据，但主控收口 M5 前应向 B02 席位核实该时刻改动内容并留痕。
- **O2**：全量 e2e（11 spec）本轮未复跑（整改只跑了 M5 域 37 例）；主控收口前应跑一次 `npm run test:e2e` 取全量末行，与 `npm test` 收口读数一并归档。
- **O3**：e2e 复跑重落 `artifacts/B03/screenshots/<spec>/`，属 `proof.js` afterEach 测试设施行为（整改报告 §4.5 已登记），git status 中截图 M 与此一致。
- **O4**（流程教训，供主控固化）：B-1 的根因是「初冻早于末次编辑」——施工报告现已写明重冻时间点，建议后续批次把「§0 冻结必须在末次编辑之后执行、报告落盘前复算一次」固化为施工收口步骤，避免同类失效再现。

## §5 五项表态

1. **功能完整**——**成立（本整改范围）**：r1 六项阻断全部闭合；51 条落点重算后可逐行回查（抽查 25/25 命中）、M5 e2e 37 例全绿且只增不放宽、build/机检末行与报告一致。勾选表 46/536 未勾属主控 M6 收口职责，本批不冒充收口（整改报告 §3.1 如实声明）。
2. **模块化**——成立：B-6 依赖方向与既有单向一致，无循环；B-5 守卫留在头部组件自身提交口，未上提为跨组件协议；领域侧零改动。
3. **禁止补丁套补丁**——成立：B-6 是消除第二份实现（2 处定义→1 处＋引用），不是双份同步；B-5 一处守卫、未叠第二层判定；无新建补丁文件；B-1/B-2/B-4 为报告层修正。
4. **禁止给不存在的东西加判定**——成立：`if (this.composing) return` 有真实触发点（composition 事件已在模板）；B-6 导出有现读者；B-3 明确拒绝 `_note` 旁挂键（会成为零读者键）；B-1 不编造不可重算的数值。
5. **必须留下良好的修改空间**——成立：ERROR_STATES 收单源且净减 1 行；色值替换落点写明「只改这一个键」；守卫删除即回旧行为；同一事实（错误状态集合/色值/会话态）各只有一处表示。

---

**FINAL: PASS / 0**

r1 六项阻断全部闭合，候选（MANIFEST `42309682…`，25 文件）即为通过对象。移交主控：①O1 向 B02 席位核实 main.js 归因；②O2 收口前跑全量 e2e 与 `npm test` 取末行；③落盘本报告与 r1 报告（`m05-first-review-r1.md` 仍缺席，整改未代写，主控归档时补齐）；④续 M6 收口路标。按协作细则，后续若再有候选字节变更，同一审核席位 `--resume` 续审。