# B09 施工二审增量 r6

## §0 指纹

同一二审会话续轮。取二审 r5 留存副本 `D:/tmp/b09-second-r5-independent` 为基线，r6 取证副本为 `D:/tmp/b09-second-r6-independent`。

- `python -B D:/tmp/b09-second-r6-independent/compare.py` 全树字节比较只见 **6 件变化**，3 件生产、3 件用例，大小和 SHA-256 前 16 位全部与一审 r13 冻结值相同。当前候选 `manifest.tsv` **66 文件／7600 B／SHA-256 `ad4ea6799e71f3141ea89f73a42873910426c09a938dd852a40c8f45c0021579`**。
- `D:/tmp/b09fx11.md:18,20` 的白名单与单文件补充授权覆盖全部差异。 `outside dispatch: []`，`other artist-panel files: []`，`live drift 0`。无服务端、共享目录或其它侧栏文件变化。

## §1 逐条判定

独立取证用 `node D:/tmp/b09-second-r6-independent/lifecycle.mjs`。使用 Vue 2.7.16 的真实响应式队列、真实 `openArtistTarget`、真实订阅模块和侧栏 `created/mounted/beforeDestroy` 及检索方法。由同一 `panelOpen` 的响应式 watcher 模拟 `App.vue:24–25,93–94` 的 `v-if` 装卸，子实例实际 `$mount/$destroy`，DOM 滚动与本地接口结果受控。

### N06 · 原交付与订阅反例闭合

- 基线 `node D:/tmp/b09-second-r5-independent/lifecycle.mjs` 自跑得 `two clicks before Vue flush ... events:[]`，随后普通同词重开领到 `id:2`。当前同 flush 两次点击，侧栏记录 `seen:[{term:"Y:111",id:1},{term:"Y:777",id:2}],focusId:2`，挂载总数为 1，没有重挂载。随后普通重开 `Y:888` 得 `focusId:null,focused:[3]`，普通重开 `Y:777` 得 `focusId:null,seen:[{term:"Y:777",id:null}]`，只按本地 UID 命中定位，没有领取旧点击。
- **无订阅即丢弃。** `artist-focus.js:14–17` 的空 Set 当次无接收者且无缓冲。正常生产关闭态的注册画师点击先经 `open-artist.js:12` 打开宿主，再发布请求；本席从真正无子实例且无订阅起步，实跑新实例唯一查询 `seen:[{term:"Y:111",id:1}],focused:[1]`，符合 G546 第 1、2 段。若显式关闭使同一 tick 无挂载，探针后续普通重开只走 `id:null`，旧请求未复活。原件要求有效点击定位，当前正常关闭态没有无声丢弃。
- **nextTick 与 v-if。** `ArtistPanel.vue:241` 的订阅在子实例 created 同步建立，`artist-focus.js:15` 交付在打开排队之后。挂载前点击实测照常送达，`ArtistPanel.vue:250–252,384–387` 的挂载恢复随即跳过重复查询。没有把「调用时未挂载」直接等同为「送达时无订阅」。
- **已开面板。** `open-artist.js:12,19` 当前只设 true、发布定位请求，r5 的 false/true 重挂载路径已删除。上述同 flush 例证明两条注册画师定位请求均送达同一实例。新方案保留同实例后出现的异步响应覆盖行为、未登记入口问题分别见 §2。
- **退订与重挂载。** `ArtistPanel.vue:261` 在 beforeDestroy 调用 `artist-focus.js:11` 返回的删除函数。含普通重开、取消及三次额外装卸，共 7 次创建后再点击，实测 `oldSubscribersCalled:0,last:{term:"Y:888",id:3}`。打开新一轮没有从旧订阅或待领槽取得目标。

### N07 · 闭合

`open-artist.js:9` 一次规范化 `const term = target.term ?? ''`，第 11、19 行使用同一值。`artist-focus.js:14–17` 只转交原请求。`rg -n 'next\.term|\bterm\b.*\?\?' src/web/misc-search/artist-focus.js src/web/misc-search/open-artist.js` 只命中上游第 9 行。三份 525 用例同跑 **18/18，0 fail**。

## §2 新增缺陷

- **N08 · 新旧点击的查询响应可互相覆盖。** G546 第 1、2 段要求动作针对明确点击的画师并按稳定身份定位。移除重挂载后，`open-artist.js:12,19`、`artist-focus.js:15–16` 将两个点击送入同一 `ArtistPanel.vue:241` 实例。 `:310–341` 的响应、错误与忙状态无本次检索归属，旧请求完成时仍写当前检索。 `node D:/tmp/b09-second-r6-independent/responses.mjs` 连发 #1、#2，两条真实组件查询先后发出；控制 #2 先成功，得到 `term:"Y:777",focusId:2,hits:[2],error:""`；再令 #1 失败，当前仍为 #2，却变成 `hits:[],error:"检索失败，请重试"`。这是已登记点击交付成功后的新消费者回归，两个请求无须重挂载即可触发。
- **N09 · 已开侧栏切到未登记画师，重试仍针对上一次点击。** G546 第 3 段要求进入当前所点画师的单画师核实流程。 `open-artist.js:13–15` 只改检索框及长期查看状态就返回，既不发布当前检索，也不让已开面板的上一检索失效。 `ArtistPanel.vue:389–391` 重试仍取旧 `appliedTerm,focusId`。 `node D:/tmp/b09-second-r6-independent/unregistered.mjs` 独立用一次失败查询复现：注册 #1 的 `Y:111` 请求失败 → 点击未登记 `Y:999`，实得 `uiTerm:"Y:999",term:"Y:111",focusId:1,error:"检索失败，请重试"`，没有发当前词的查询 → 用户按现有「重试」，再次请求 `/api/artist-panel?q=Y%3A111`。r5 原入口经重挂载会用当前词重建检索，本轮删除重挂载时遗漏已开状态的未登记交接。该复现不依赖 N08 的乱序。
 
### 五项最高要求

| 项 | 判定 |
|---|---|
| 1 功能完整 | **FAIL**。N06 的交付和 N07 原缺省已闭合，N08、N09 影响同一 seq 525 的真实搜索／定位结果。 |
| 2 模块化 | **PASS（本增量四子条）**。状态持有与生命周期核对通过，`CODE_COUNT=0`。N08、N09 判消费行为。 |
| 3 禁止补丁套补丁 | **PASS**。交付只经唯一事件边，旧待领槽、旧 remount 路径均已删除，无兼容层或第二套账号注册。 |
| 4 禁止给不存在的东西加判定 | **PASS**。去除二次缺省；两导出有生产调用；挂载恢复跳过重复检索有初次挂载的实跑触发。 |
| 5 必须留下良好的修改空间 | **FAIL**。多个查询可并发写同一当前检索模型，切换到未登记入口时处理的检索词和重试对象脱节（N08、N09）。 |

### 模块化四子条

1. **接口依赖通过。** `open-artist.js:4,19` 经导出发布，侧栏 `:100,241,261` 经导出订阅和退订。发布模块只依赖 Vue，无向侧栏或调用源的反向 import。
2. **共灭通过。** 移走「B09 点击到侧栏的定位交付」，`artist-focus.js` 的订阅表、两个导出及投递队列操作都失效，生产调用方只有上述入口与侧栏。移走「在既有侧栏执行检索/定位」，侧栏本轮订阅衔接、挂载恢复和应用目标一起失效，底层搜索和列表的组合仍由现有组件承担。
3. **组合通过。** 未增 `extends`。发布、生命周期订阅和既有侧栏按函数及 Vue 生命周期组合。
4. **状态纪律通过。** `tools/export-contract.mjs` 快照唯一 `@state-holder` 在 `artist-focus.js:4`。 `const listeners = new Set()` 是模块级可变订阅表，实际写路径是侧栏 created 调 add 与 beforeDestroy 调 delete，唯一读取是投递遍历。测试显式订阅与释放。调度闭包只持有本次请求，无模块级待领目标，重复挂载未触发残留回调。

## §3 观察

- **B03 侧栏回归。** `rg --files tests/unit/web -g '*.test.js'` 展开 `store`、`panel-stream`、`panel-selection`、`artist-panel-model`、`675-artist-scope`、525 定位／生命周期／杂图查看 3 件及 526 关闭／继续／恢复／恢复后继续 4 件，合计 12 文件。 `node --test --test-timeout=60000 @files` 实跑 **41 passed／0 failed**，退出 0。
- **B09 定向。** `rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'` 加 `rg --files tests/unit/web -g '52[2-6]-*.test.js'`，33 文件，实跑 **144 passed／0 failed**，退出 0。
- **全量。** 裸 `node --test` 首跑 1538／1536／1／1，退出 1。唯一失败为 B03 `tests/integration/platform/sessions.test.js:22` 受控登录夹具 `waitFor timeout`，该路径无候选字节改动，隔离复跑 7/7。裸全量再次跑 **1538 tests／1537 pass／0 fail／1 skipped**，退出 0。相比 r5 全量 +1，与新增生命周期用例一致。两次原始输出均留在 D:/tmp。
- **体积、校验、归属。** 11 类代码扩展名按 `Length -gt 20000` 检查，**CODE_COUNT=0**，获授权的侧栏文件 19959 B。需求包自核 `PASS_PACKAGE_CHECKS_ONLY`。四校验器结尾 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B09`、`PASS ZERO-READER keys=1284`。归属快照 `modules=278 seq=70/5 missing=0 state=1`。
- **残余观察。** B09 批次表仍 `SKIP T6 无 fill.json`。探针以真实 Vue 2 实例运行关键钩子和方法，宿主条件装配与滚动使用可控替身。按派单未做构建或浏览器 e2e。候选指纹末次校验无漂移。
- **不具备全量终局闸条件。** N06、N07 原项通过，N08、N09 新增两项阻断。此次新增用例并改变模块导出，I4 仍要求后续终局全量。

B09_BUILD_REVIEW_SECOND: PASS 2 / FAIL 2
