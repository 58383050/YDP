# B05 施工 M2 · 整改 r9（闭合二审全量 r6 的 7 项阻断）

判据 = 项目最高要求（五项原文，`AGENTS.md` 顶部）：① 功能完整（每条规则落地且有可运行证据，不丢 seq）；② 模块化（单向依赖、领域可脱 UI 测试、单文件 ≤20 KB）；③ 禁止补丁套补丁（同一规则唯一权威实现，无覆写/旁路/兼容层）；④ 禁止给不存在的东西加判定（不放无调用方公开面、不重复校验上层已保证的不变量、不写不可达分支）；⑤ 必须留下良好的修改空间（改动不外溢、同一事实不在多处重复表示）。

本轮对象：`artifacts/B05/m2-second-review-r6.md` §7 的 7 项阻断。基线候选 `FILE=398 BYTES=26348 SHA=05e58b2e…3aca`（r8 末态），gate 当时已全绿——本轮修的是 7 处真实功能/结构缺陷，不是补测试通过率。

改动面（8 个源文件 + 8 个测试文件，其中 2 个新建；`find src tests -newermt` 逐条核对）：

```
src/server/waterfall/{routes,snapshot,view}.js
src/web/waterfall/{BlacklistModal,WaterfallCard,WaterfallMasonry,WaterfallPage}.vue
src/web/waterfall/layout-model.js
tests/unit/waterfall/layout-model.test.js
tests/integration/waterfall/{routes,view}.test.js          （随契约改调用，断言未放宽）
tests/integration/waterfall/snapshot-scope.test.js         （新建）
tests/e2e/waterfall/{blacklist,paging,waterfall}.spec.js
tests/e2e/waterfall/restart-strict.spec.js                 （新建）
```

---

## §1 七项逐条

### M2S6-01 · 跨度模型未保持实际卡片固有长宽比（最高要求 1）

- **位置**：`src/web/waterfall/layout-model.js:23/:33`；`WaterfallMasonry.vue:44/:68/:71/:103`；页面内边距 `WaterfallPage.vue:253`（未改）。
- **修法**：比例基准从「窗口宽」换成**网格实测宽**——`measure()` 从 `this.$refs.grid.getBoundingClientRect().width` 取实宽（页面左右 padding、滚动条都已扣除），`colWidth` 用它按 `1fr` 同式求真实列宽；`rowSpanOf` 收敛为 `cardSpan(resolution, colWidth, gapPx, placeholderSpanPx)`＝`ceil(h×列宽/w) + gapPx`，把「跨度含一条卡间距」写进同一个函数（卡高＝跨度−间距＝比例高）。`placeColumns` 仍累加同一跨度，故列内 `top/bottom` 就是 DOM 实际位置，`visibleFlags` 一字未改。
- **改动行**：`layout-model.js:21-24`（`columnWidth` 参数改名 `gridWidth` 并注明实测基准）、`:26-45`（`cardSpan`）；`WaterfallMasonry.vue:44`（`gridWidth` 数据）、`:66-73`（`colWidth` / `spans`）、`:103-113`（`measure` 同时量宽度与网格顶）。
- **为何不是补丁套补丁（第 3 项）**：比例事实仍只有 `cardSpan` 一个实现；没有第二套比例算法、没有可见窗口第二份、没有「硬减 16px 补偿外壳」。`marginBottom`（间距）与 `gridRowEnd`（跨度）仍是原有两个构件，只是把「跨度必须含间距」写成显式算式。
- **是否新增公开面（第 4 项）**：`rowSpanOf` 改名 `cardSpan`（签名增加 `gapPx`），消费者＝`WaterfallMasonry.spans`，无零读者导出；`verify-readers` keys 仍 863。
- **用例**：`tests/unit/waterfall/layout-model.test.js`「656 固有比例跨度：实测卡宽为基准，卡高/卡宽对 h/w 的误差 ≤1px」（数值断言：`cardSpan − gap` 与 `W×h/w` 差 ∈[0,1)，并断言 `width(1264,3,8)=416`）；`tests/e2e/waterfall/waterfall.spec.js:215`（B05-R5 内新增逐卡实测：12 张卡的 `cover.height − width×h/w` 绝对值 <1px，跨度为原断言保留）。
- **实跑**：`GEOMETRY` 误差 0/0/0（修前 −4/0/+99）。

### M2S6-02 · 已销毁首屏实例的响应仍回写共享视图（最高要求 1）

- **位置**：`WaterfallPage.vue:92-113`（`init` 的首屏提交）、`:137-152`（唯一提交点）、`:184`/`:233`（跳页/刷新调用处）。
- **修法**：把判活放进**唯一提交点** `applyView`——`this._isDestroyed` 时直接返回 `false`，不写 `items`、不调 `setWaterfallView`、不写锚点；三个调用方按返回值决定是否继续（`init` 不再进 ready/不再 `scrollIntoView`、`seekTo` 不再写提示与滚屏、`refreshView` 不再清提示）。`init` 在 prefs 的 `await` 边界另判一次活，因为 `setWaterfallStrict` 是共享态写入（这一处发生在提交点之前）。
- **改动行**：`:97-102`（并行读 prefs + 判活 + 恢复筛选）、`:111`、`:137-152`（`applyView` 返回值语义）、`:184`、`:233`。
- **为何不是补丁套补丁**：没有第二份 `wf`、没有在错提交后回滚清洗、没有新增旁路端点/加载通道；判活是提交点的前置条件，替掉了「先写再纠正」。
- **是否新增公开面**：仅组件内部方法返回值，无导出、无新事件。
- **用例**：`tests/e2e/waterfall/paging.spec.js:274`「118/119 已销毁首屏实例的迟到响应不回写共享视图，加载更多仍可用」——真实序列：首屏 GET 在途 → 顶栏 S04 离开（组件销毁）→ 期间新增一件已发布作品（新文档 46 张 vs 旧文档 45 张）→ 浏览器返回挂载新实例提交新视图 → 放行旧响应；断言 `viewId/version/page/items` 仍是新文档、随后「加载更多」200 且取回 46 张。
- **实跑**：`REMOUNT_OLD_ARRIVED` 仍 `{viewId:"wf-2-…",items:40}`；`REMOUNT_LOAD` `status 200, page 2, items 46`（修前 version 退回 1、`HTTP 409`）。

### M2S6-03 · 黑名单在途反向操作被旧保存覆盖（最高要求 1）

- **位置**：`BlacklistModal.vue:70-71`（链尾实例属性）、`:107-118`（唯一提交入口 `enqueue`/`persist`）、`:136-140`（导入走同一链）。
- **修法**：名单写入串行化——`this.writes = this.writes.then(...)`，每次编辑把自己那一刻的名单快照排队（`persist` 传 `this.list.slice()`），前一次落库之后才发下一次。交错的「添加在途 → 删除完成」最终一定以删除后的名单落库。
- **为何不是补丁套补丁**：名单仍只有 `this.list` 一份，没有第二份「待生效名单」、没有通用队列层、没有事后 `reload` 覆盖用户选择（导入后的 `reload` 是原流程的规范化回读，现排在写入链之后）。
- **是否新增公开面**：无（组件内部方法；不新增端点/事件）。
- **用例**：`tests/e2e/waterfall/blacklist.spec.js:80`「4 黑名单交错编辑终态三者一致（旧保存在途不覆盖后发的删除）」——真实 PUT 延迟 + 真实 chip 关闭删除；终态断言 `stored="[]"`、`uiChips=0`、页面 12 张（不是 0 张）、无错误提示、写入恰好 2 次且顺序为 `[["touhou"], []]`。
- **实跑**：`BLACKLIST_LATE_ADD={"writes":[["touhou"],[]],"uiChips":0,"stored":"[]","items":12,"message":0}`（修前 `stored:"[\"touhou\"]", items:0`）。

### M2S6-04 · 筛选值已持久化但启动不恢复（最高要求 1）

- **位置**：`WaterfallPage.vue:95-104`。
- **修法**：`init` 并行读取 `waterfall_anchor` 与 `waterfall_strict`，经既有 `setWaterfallStrict` 写入会话快照，随后 `viewQuery(this.wf.strict)` 用它取首屏——值原样使用（不猜模式→谓词映射，§18-1），不新建偏好端点、不新增 UI 状态，也不以「默认某模式」代替原值。
- **为何不是补丁套补丁**：恢复路径就是既有 `setWaterfallStrict`（唯一写入口）与既有首屏取数链；没有第二套偏好读面或第二份筛选状态。
- **是否新增公开面**：无（复用既有 `GET /api/ui-prefs/waterfall_strict`）。
- **用例**：`tests/e2e/waterfall/restart-strict.spec.js`「648/653 真实重启后恢复上次筛选模式并用于首屏取数」——真实控件选严格并确认已存 → 复制本轮临时库 → 启动 `src/server/main.js` 新进程（新端口/新 `R275_DATA_DIR`）→ 全新 Chrome；断言首屏 GET 的 `strict=strict`、`wf.strict='strict'`、仅「严格」选中、首屏 40 张、持久值未被改写。
- **实跑**：`NEW_PROCESS_NEW_BROWSER={"stored":"strict","queryStrict":"strict","browserPreferenceRequests":["GET"],"strict":"strict","active":1,"items":40}`（修前 `queryStrict:null, strict:"", active:0`）。

### M2S6-05 · 另一浏览文档首次加载使当前文档分页永久过期（最高要求 1）

- **位置**：`src/server/waterfall/snapshot.js:11-18/:40-62/:67-78`；`view.js:43-52`；`routes.js:47-57/:75-86`。
- **修法**：冻结快照按**浏览文档**存——`documents: Map<viewId, snapshot>`（插入顺序＝最近建立/刷新，上限 8 份，过期文档 seek/refresh 一律 `stale_view`，与既有语义一致）。`GET /api/waterfall` 缺省＝新建文档（version 从 1 起），带 `viewId`＝重建该文档（不存在→409 而非静默换新）；`POST /refresh` 必须指出所属文档（`viewId` 缺失或不存在→409），替换只发生在该文档内，版本在该文档内单调；`seek` 只与该文档当前版本比对。
- **为何不是补丁套补丁**：没有第二套分页、没有持久快照/迁移/兼容端点、没有「遇 409 偷 GET 最新快照拼接」；`freeze` 仍是唯一替换点（失败不切换），`seek` 仍是唯一取页点，作用域从「进程内唯一 current」收紧为「每文档一份当前」。
- **是否新增公开面**：`GET /api/waterfall` 与 `POST /refresh` 接受 `viewId`（方案 §5.1 已把 `viewId` 列为入参），新增「文档不存在→409 `stale_view`」分支——这是真实可达状态（过期/被上限逐出），不是预置回退。
- **用例**：`tests/integration/waterfall/snapshot-scope.test.js`（新建，2 例）——「118/119 两浏览文档各自冻结…」（两文档成员可区分：45 张 vs 46 张，各自的第 2 页 5 张 vs 6 张；A 刷新后 B 仍 200）与「122 同一文档刷新后旧版本 seek 仍 409；不存在的文档不静默新建」；e2e `paging.spec.js:332`「118/119 两页签各自冻结分页：第二页签首次加载不使第一页签分页过期」（同 context 两页签，第一页签「加载更多」200 → 45 张）。
- **实跑**：`TAB_ONE_LOAD={status:200, server:{viewId:"wf-1-…",page:2,items:5}, …items:45}`（修前 409 `stale_view`）。

### M2S6-06 · 为 M4 预置的 `open` 事件在 M2 没有终端消费者（最高要求 4）

- **位置**：`WaterfallCard.vue:1-9`（封面元素）、`:64-70`（`.post-image-v` 样式）；`WaterfallMasonry.vue:16-22`（卡片接线上）。
- **修法**：删去 `@click` + `$emit('open', card)`、`role="button"`、`tabindex="0"`、`cursor: pointer`；Masonry 删去 `@open` 转发。封面只剩占位色块（宽度/圆角/背景），与 M2 当前能力一致。
- **为何不是补丁套补丁**：不是把事件挂空处理器/日志处理器保留外观，而是按边界直接删除，避免留下「看起来能点、其实无动作」的公开面；M4 接真实预览时同批重建。
- **是否新增公开面**：只减不增（`open` 从 Card 与 Masonry 两层的对外事件集合中移除）。
- **用例**：`tests/e2e/waterfall/waterfall.spec.js:263-282`（B05-R5 内）——真实组件 `$listeners` 断言 Card/Masonry 都无 `open`、Card 仍保留 `['ctx','reveal']`、封面 `role`/`tabindex` 为 null、计算光标 `auto`；既有 `preview.spec.js:33`「点击无预览」未改断言仍绿。
- **实跑**：`OPEN_EVENT_CONSUMERS={"cardListeners":["reveal","ctx"],"masonryListeners":["ctx","reveal"],"coverRole":null,"coverTabindex":null,"coverCursor":"auto"}`（修前 `cardListeners:["open","reveal","ctx"]`、`coverRole:"button"`）。

### M2S6-07 · 黑名单读取为上游不可能产出的坏 JSON 建立回空分支（最高要求 4）

- **位置**：`BlacklistModal.vue:82-93`。
- **修法**：删除 `try { … } catch { this.list = [] }`，只留 `this.list = body.value ? JSON.parse(body.value) : []`——缺失值（从未配置）＝空名单，已有值必为合法 JSON 数组（生产写入全部经服务端 `validatePrefValue` 唯一规范化后落库）；HTTP 读取失败反馈（`读取失败（HTTP n）`）保留。
- **为何不是补丁套补丁**：不是新增写入口或「兼容历史库」迁移给它找读者，而是删除不可达分支；`parseBlacklistPref` 仍是服务端读面唯一实现，前端不复制规范化。
- **是否新增公开面**：无（净删除）。
- **用例**：结构断言（探针 7）＋既有 `blacklist.spec.js:19` 真实流程（首屏 `名单为空`、增删、导入规范化仍绿）。
- **实跑**：`PREF_WRITER={…,"malformedJsonFromAcceptedWrites":0,"uiBadJsonFallbackPresent":false,"missingValueBranchPresent":true}`（修前 `uiBadJsonFallbackPresent:true`）。

---

## §2 修复前后对照（二审 7 条反证的原命令，修复后重跑）

探针脚本：`artifacts/B05/evidence/probes/m2s6-probes.mjs`（仓根 `node artifacts/B05/evidence/probes/m2s6-probes.mjs`），逐条按二审 §7 的亲跑序列改写自具名脚本（断言写成「修复后应有的终态」，反例复现即失败）。原始输出：`artifacts/B05/evidence/m2-fix-r9-probes.txt`，末行 `M2S6_PROBES: PASS 7/7`。

| # | 二审实测（修前，原文摘录） | 修复后实跑 |
|---|---|---|
| 01 | `cardHeight`: 308 / 624 / 8419；`errorPx`: −4 / 0 / **99**；`span` 316/632/8427 | `cardHeight` 312 / 624 / **8320**；`errorPx` 0/0/0；`span` 320/632/8328；`GEOMETRY_MAX_ABS_ERROR=0` |
| 02 | `REMOUNT_OLD_ARRIVED={"version":1,…}`（新实例为 2）；`REMOUNT_LOAD={"status":409,…}` | `REMOUNT_OLD_ARRIVED={"viewId":"wf-2-…","version":1,items:40}`（＝新实例的文档）；`REMOUNT_LOAD={"status":200,page:2,items:46}` |
| 03 | `stored:"[\"touhou\"]"`、`items:0`、`uiChips:0` | `writes:[["touhou"],[]]`、`stored:"[]"`、`items:12`、`uiChips:0`、`message:0` |
| 04 | `queryStrict:null`、`strict:""`、`active:0`、`browserPreferenceRequests:[]` | `queryStrict:"strict"`、`strict:"strict"`、`active:1`、`browserPreferenceRequests:["GET"]`、`items:40` |
| 05 | `TAB_ONE_LOAD={"status":409,"server":{"error":"stale_view"}}` | `TAB_ONE_LOAD={"status":200,"server":{"viewId":"wf-1-…","page":2,"items":5},…,"items":45}` |
| 06 | `cardListeners:["open","reveal","ctx"]`、`coverRole:"button"` | `cardListeners:["reveal","ctx"]`、`masonryListeners:["ctx","reveal"]`、`coverRole:null`、`coverCursor:"auto"` |
| 07 | `uiBadJsonFallbackPresent:true` | `uiBadJsonFallbackPresent:false`、`missingValueBranchPresent:true` |

口径说明（不掩盖差异）：

1. 02 的「新实例版本」由 2 变为 1：文档作用域修复后每个浏览文档从 version 1 起（05 的实现直接改变了版本号基数）。因此该条不再用「版本数字回退」当判据，改用**视图身份 `viewId` 与成员数**：旧响应若写入，`viewId` 会退回旧文档、后续分页只会取回旧的 5 张（45 而非 46）。新 e2e 同口径。
2. 03 的写入顺序在修复后是 `["touhou"] → []`（第二条排在第一条落库之后才发出），因此「删除已完成」的时刻在时序上晚于旧实现；这正是串行化的效果，不是放宽断言——终态三项一致（含 12 张可见）与原判据逐字相同。
3. 04/05 的探针沿用二审命令形态（真实进程/临时库/全新浏览器/两个页签），仅在断言处补了「修复后应有值」。

---

## §3 gate 原文（`artifacts/B05/evidence/m2-fix-r9-gate.txt`）

```
== 1) node --test ==
ℹ tests 938
ℹ pass 937
ℹ fail 0
ℹ skipped 1

== 2) playwright tests/e2e/waterfall ==
  ok 42 [chromium] › tests\e2e\waterfall\paging.spec.js:332:1 › 118/119 两页签各自冻结分页：第二页签首次加载不使第一页签分页过期 (1.8s)

  42 passed (26.0s)

== 3) four validators ==
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
PASS ZERO-READER keys=863

== 4) size ==
ALL_COUNT=2
CODE_COUNT=0
266981 …\src\server\pinyin-table.json
388749 …\src\server\tag-cn.json

== 5) fingerprint ==
FILE=400 BYTES=26496
SHA=842ede6e50eb8000ee01ec9686779bb2cba3b906b218d84b52843f9cc31b527e
```

- e2e 从 38 → **42**：新增 04（1）、02/05（2）、03（1）。size 一项两件均为 `.json` 数据文件，不在钩子扩展名内（`CODE_COUNT=0`）。
- `dist/web` 已按本轮源码重建（`index-CM6QTi6m.js`）：e2e 跑的是新产物，不是旧包。

---

## §4 指纹

```
FILE=400 BYTES=26496
SHA=842ede6e50eb8000ee01ec9686779bb2cba3b906b218d84b52843f9cc31b527e
```

r8 基线 `FILE=398 BYTES=26348 SHA=05e58b2e…3aca`。变化来源可逐项对上：文件数 +2＝两个新测试文件（`snapshot-scope.test.js`、`restart-strict.spec.js`）；字节增长来自 8 个源文件与 6 个既有测试文件的增量（`m2-fix-r8` 的单文件字节账已不适用，本轮以 §1 的改动行清单为准）。

---

## §5 五项自证

1. **功能完整**：7 项阻断各有「修法 + 可运行证据」：01 单元数值断言 + B05-R5 逐卡实测；02 paging:274；03 blacklist:80；04 restart-strict.spec.js；05 snapshot-scope.test.js + paging:332；06 waterfall.spec:263；07 探针结构断言 + 既有黑名单流程。seq 归属不变（118/119/121/122/4/656/664 仍在原行），六条 gate 全绿，`node --test` 938/937/0/1。
2. **模块化**：改动全部落在既有职责文件（布局纯函数 / 网格组件 / 页面壳 / 模态 / snapshot 存储 / view 编排 / routes 装配），依赖方向未变，`layout-model.js`、`snapshot.js` 仍可脱离 UI 直接单测（新增/改写的单元与集成用例即证）。单文件体积：最大 `view.test.js` 19568 B（<20000，仅 +43 B），paging 18323、waterfall.spec 16259、BlacklistModal 7856；`CODE_COUNT=0`；未压缩、未绕过钩子、未上调阈值。
3. **禁止补丁套补丁**：七项均落在唯一实现点上——比例只有 `cardSpan`（01）；提交只有 `applyView`（02）；名单只有 `this.list` + 一条写入链（03）；启动恢复复用 `setWaterfallStrict` + 首屏链（04）；快照只有 `freeze`/`seek`，作用域改为按文档（05）；`open` 直接删除而非挂空处理器（06）；坏值分支直接删除而非加兜底（07）。没有新增覆写层、兼容层或事后修缮基线。
4. **禁止给不存在的东西加判定**：净删除两处不可达/无消费者面（`open` 事件与可交互外观、坏 JSON 回空）；新增的唯一判定是 `viewId` 不存在→409，它对应真实可达状态（文档过期/被上限逐出），且有 e2e/集成用例走过；客户端没有新增「遇 409 重取」之类的猜测路径。`applyView` 的判活是提交点前置条件，不是对上层已保证不变量的重复校验（Vue 不保证异步回调时实例仍存活）。
5. **必须留下良好的修改空间**：每项改动收敛在单一职责内（比例=一个纯函数；寿命=一个提交点；写入顺序=一条链；文档作用域=一个 Map）；同一事实只有一处表示——「跨度含间距」只写在 `cardSpan` 注释与算式里，`placeColumns`/`marginBottom` 不再各自解释；「刷新属于某文档」只在 `routes` 入参与 `freeze` 校验各出现一次（协议与实现），前端只传 `viewId`。

---

## §6 未闭合项与原因

- **二审观察项不在本轮范围**（不计阻断，均未自行改判）：O-01 模式→谓词映射未决（§18-1，本轮只恢复「值」）；O-02 `onStrictChange` 回顶与用户滚动优先级；O-03/O-04/O-05 证据口径（跨度比较、`rotate-download` 弱锚点断言、`tag-display` 自建快照副作用）；O-06 记录层行号/措辞漂移（主控处理）；O-07 深色主题 fixme 随 M3；O-08 M1 未接线谓词；O-09 遗留临时目录（本席未越权清理）。
- **两件新测试文件属方案 §14.2 清单外**：按 §8 给出拟登记行，方案变更由主控补（本轮未改方案）。
- **`view.test.js:159-169` 与 `routes.test.js:97-100` 的调用随契约更新**（`buildView({viewId})` / refresh 带 `viewId`）：断言本身未放宽（仍断言「同文档刷新 viewId 不变、version+1、旧版本 seek=409」），只是把「刷新」明确标注为「同一文档的刷新」。
- 未发现需上报的功能缺口；无隐瞒项。

---

## §7 是否触碰方案 / 账目 / 既有审核报告

**无**。`ledger/`、`artifacts/B05/m2-report.md`、`m2-seq-table.md`、B04/B05 方案文档、`fill.json`、`rule-table.md`、`artifacts/B05/m2-second-review-r6.md` 及其余审核报告、`sources/frozen/`、`playwright.config.js`、20 KB 阈值均未改（`mtime` 均早于本轮）。未执行 `git commit`／`checkout`／`stash`。本轮新增文件仅本报告、`artifacts/B05/evidence/` 下 4 份证据与 `evidence/probes/m2s6-probes.mjs`。

---

## §8 拟登记测试文件行（方案 §14.2 清单外，请主控补方案变更）

| 文件 | 用例族 | 实测字节 | 不拆理由 |
|---|---|---:|---|
| `tests/integration/waterfall/snapshot-scope.test.js` | 118/119/122 多浏览文档快照隔离（2 例） | 5937 | 两例同属一个契约（冻结视图的文档作用域＋同文档刷新失效）；合计 <20 KB，拆开会把同一契约的「成立」与「反证」分到两文件。 |
| `tests/e2e/waterfall/restart-strict.spec.js` | 648/653 真实重启恢复筛选模式（1 例） | 4923 | 单例自带「旧进程收尾 → 复制库 → 新进程 → 新浏览器」完整生命周期，无法与共享夹具的用例共文件；<20 KB。 |

`EXEC_M2_FIX9: PASS 7/7`
