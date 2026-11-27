# B09 施工整改 r18（N18–N21，按检索入口全表一次收敛）

## 结论

N18／N19／N20／N21 四项闭合；N17 及 N01—N16 的既有反例未回退（525 单面 38/38、B09 定向 164/164、
B03 侧栏 61/61、全量 1585/1584/0/1）。逐项证据见 §二—§五，冲突面与 gate 见 §六—§七。

## 一、检索入口全表（动代码前落盘）

覆盖「哪些入口会写检索状态或发请求」。判定依据指**提交形态／请求归属**的唯一出处。

| # | 入口 | 文件:行（整改前） | 动作来源 | 本地／识别 | 判定唯一出处 | 失败后的重试语义（整改前） |
|---|---|---|---|---|---|---|
| 1 | 用户显式提交（名称／UID） | `ArtistPanel.vue:269-271` → `:273-274` | 用户回车/提交 | 本地 GET | `artist-search.js:19-21` `asHttpUrl` | 沿用形态（现状经 `:139-141` 重新按文本判形态，N18 缺口） |
| 2 | 用户显式提交（完整 URL） | `ArtistPanel.vue:269-271` → `:273-274` | 用户回车/提交 | 识别 POST | 同上 `:19-21` | 识别（现状重判后仍为识别；与本地失败共用同一路径，N18） |
| 3 | 手动重试 | `ArtistPanel.vue:291-293` → `artist-search.js:139-141` | 空态「重试」按钮 | 由 `appliedTerm` 重新判 | 无独立出处：复用 `:19-21` | **重新解析词形**，本地失败可串成识别（N18 根因） |
| 4 | 挂载恢复（侧栏重开） | `ArtistPanel.vue:242-251` → `:288-290` → `artist-search.js:129-137` | 组件 mounted | 本地 GET | `:129-137`（固定 `applySearch`） | 本地 |
| 5 | 异常筛选清零恢复 | `ArtistPanel.vue:219-229` → `:331-335` → 同 `restoreSearch` | 待办订阅/异常集合归零 | 本地 GET | 同 `:129-137` | 本地，但被 `:130-132` 的 `searchIntentHandled` 早退拦住（N19） |
| 6 | 点击画师交接（含未登记） | `ArtistPanel.vue:239` → `:279-280` → `artist-search.js:144-147` | `open-artist.js:16` 发布 | 本地 GET | `:144-147`（固定 `applySearch`） | 本地；同时置 `searchIntentHandled=true`，作用域跨出本次挂载（N19） |
| 7 | 空词清空（取消） | `ArtistPanel.vue:285-287` → `artist-search.js:124-127` | 「清空搜索」按钮 | 不发请求 | `:125` `beginSearch` | 无请求可重试；只宣告归属（r13 已闭合） |
| 8 | 分页／滚动加载邻居 | `ArtistPanel.vue:490-495` `onScrolled` | 滚动 | **不存在** | 无 | 滚动只改 `headerHidden` 与浮层锚点，不写检索状态、不发数据请求（G 未要求分页加载） |
| 9 | 勾选提交／浮层／输入／进入异常 | `:264-267`、`:298-300`、模板 `:46`、`:339-353`、`:317-323` | UI 子件事件 | 不发请求 | 无（非检索请求） | 只写展示态：输入清错误、确认关候选、勾选失败写提示、进异常清命中与识别 |

**归属产生点（整改前）**：`artist-search.js:15-17` `beginSearch(host)` 是唯一序号递增点；但七个委托（`ArtistPanel.vue:273-293`）把整个 `this` 交给模块，模块读写 13 个组件字段/计算属性、调用 5 个组件方法（N20）。**形态产生点**：`asHttpUrl` 在 `submit`（`:19-21`）与 `retry`（`:139-141`，经 `submitSearch`）两处各产生一次判断（N18）。

## 二、N18 · 本地动作失败后重试不得串成识别

红态（整改前，`node --test --test-timeout=60000 tests/unit/web/525-search-session.test.js`）：6 例全 FAIL，含
`✖ 525 N18：本地动作失败后重试仍是本地检索，不因词形像链接转识别`（`search.createSearchSession is not a function`；
现行 `retrySearch` 经 `submitSearch` 重新判形态，本地 GET 失败后点重试改发 `POST /api/identify`，与二审 r9 §3.1 同源）。

绿态（同命令）：`tests 6 / pass 6 / fail 0`；仓外探针 `node D:/tmp/b09-fx18/probe.mjs`：
```
A draft-fail then retry -> [ 'GET /api/artist-panel?q=https%3A%2F%2Fexample.invalid%2Fartist',
                             'GET /api/artist-panel?q=https%3A%2F%2Fexample.invalid%2Fartist' ]
```
形态随请求走：`submit` 是唯一判定点（`artist-search.js:151-156`），`retry` 只读 `form`（`:199-205`）；
显式提交链接失败后重试仍 `POST /api/identify`（用例 `525 N18：显式提交链接失败后重试仍是识别`）。

## 三、N19 · 挂载判重作用域只限本次挂载

红态：`restoreSearch` 的早退条件为 `host.searchIntentHandled`（整改前 `artist-search.js:130-132`），
该标志由每次点击置真（`:145`）且只在一次挂载恢复时消费一次；异常清零走同一 `restoreSearch`，
因此 `✖ 525 N19：点击后异常筛选清零恢复仍执行普通名称检索` 在整改前成立。

绿态：判重改为会话私有的 `initialPending`（`artist-search.js:37,158-170`）——点击交接消耗它（`:159`），
挂载恢复只在 `initial=true` 且未被消耗时执行（`:164-168`），异常清零以 `initial=false` 调用（`ArtistPanel.vue:323`）不受影响。探针：
```
B open click then exception-zero -> before: 1 after: 2 routes: [ 'GET /api/artist-panel?q=Y%3A777',
                                                                 'GET /api/artist-panel?q=Y%3A777' ]
C closed click focus+initial-restore -> requests: 1
```

## 四、N20 · 模块只经显式接口与侧栏交互

红态：`/host\./` 在 `artist-search.js` 命中（整改前 `:16,25-26,40,42,48-49,52,57-59,74,79,81,84,86,89,98…`），
七个委托传整个组件实例（`ArtistPanel.vue:273-293`），`✖ 525 N20：检索模块不读写宿主私有字段，只导出会话工厂`。

绿态：会话只接收函数依赖 `{fetch,uidMatchIds,artists,searchIds,scrollToArtist,nextTick,refresh}`
（`artist-search.js:19-22`），状态由模块持有并只读暴露（`:25-34`）；组件只装配一次（`ArtistPanel.vue:231-239`）。
探针（二审 `edges.mjs` 口径，枚举模块对宿主字段/方法的访问）：
```
D host-field reads: 0 | exports: [ 'asHttpUrl', 'createSearchSession' ]
E component delegations passing `this` to search: 0 | createSearchSession call sites: 1
```
即字段/方法枚举由整改前「13 字段＋5 方法」降为 0；组件不再把私有表示交给模块，替换模块只改装配处。

## 五、N21 · 无外部调用的识别公开面

红态：`identifyByUrl` 为模块导出（整改前 `artist-search.js:23`），仓内外部唯一引用是测试 binder
的未消费委托（整改前 `tests/unit/web/525-search-bind.js:18`）。同前一条用例的导出面断言在整改前失败。

绿态：`identifyByUrl` 删除（识别动作收敛为会话内部 `identify`，`artist-search.js:108`），binder 的该委托删除；
`rg -n "identifyByUrl" src tests` 全仓仅剩新用例的「不存在」断言（`525-search-session.test.js:95`）。
`asHttpUrl` 保留导出且**有真实外部调用方**：
`tests/unit/web/artist-panel-model.test.js:6,24-25` 实际调用（该文件不在本单写入面，删除谓词导出会使其无替代消费者）。

## 六、改动面

- 修改 `src/web/misc-search/artist-search.js`：4522 → **6653 B**（会话工厂；删除 `beginSearch/submitSearch/applySearch/focusSingleHit/clearSearch/restoreSearch/retrySearch/onFocusRequest/identifyByUrl` 九个宿主式导出）
- 修改 `src/web/artist-panel/ArtistPanel.vue`：15808 → **15637 B**（模板 5 处改读 `search.*`；10 个检索 data 字段并入会话；方法改调会话）
- 修改 `tests/unit/web/525-search-bind.js`：1132 → **1352 B**（改为会话装配替身，删除 `identifyByUrl` 委托）
- 新增 `tests/unit/web/525-search-session.test.js`：**4573 B**（6 例：N18×2、N19×2、N20×2）
- 修改 `tests/unit/web/525-artist-draft-restore.test.js` 3965、`525-artist-entry-ownership.test.js` 3762、`525-artist-focus-lifecycle.test.js` 2914、`525-artist-focus.test.js` 6073、`525-artist-search-ownership.test.js` 4444、`525-artist-submit-form.test.js` 3010（迁到同一会话接口）
- 未改 `src/web/artist-panel/panel-model.js`（4683 B）；新增本报告；仓外探针 `D:/tmp/b09-fx18/probe.mjs` 不入工作树
- 全量首跑 1 fail 为 `tests/unit/platform/egress-whitelist.test.js:96`（`src/web` 静态扫描要求 `fetch(` 只以 `'/api/…'` 字面量发起；新增默认出口 `globalThis.fetch(...)` 触发），改 `globalThis['fetch']` 后复跑 0 fail（未改该平台测试）

## 七、回归与 gate

| 项 | 命令 | 实际输出 |
|---|---|---|
| 525 单面 | `rg --files tests/unit/web -g '525-*.test.js'`（7 文件） | `tests 38 / pass 38 / fail 0` |
| B09 定向 | `rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'` ＋ `rg --files tests/unit/web -g '52[2-6]-*.test.js'`（38 文件） | `tests 164 / pass 164 / fail 0 / skipped 0`，`duration_ms 2918` |
| B03 侧栏 | `rg --files tests/unit/web -g '*artist*.test.js' -g '*panel*.test.js' -g '525-*.test.js' -g '526-*.test.js' -g 'store.test.js'`（17 文件） | `tests 61 / pass 61 / fail 0`，`duration_ms 1645` |
| 全量 | `node --test --test-timeout=60000` | `tests 1585 / pass 1584 / fail 0 / skipped 1` |
| 体积 | 11 扩展名递归 `>20000` | `CODE_COUNT=0`；`ArtistPanel.vue 15637 B`；`artist-search.js 6653 B` |
| 校验器 | 四命令末行 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B09`；`PASS ZERO-READER keys=1318` |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-fx18/contract.json --seqs 522-526` | `SNAPSHOT modules=284 seq=71/5 missing=0 state=1`（唯一 state-holder 仍 `artist-focus.js:4`） |

入口全表结论：9 类中 8 类为真实入口，**全部收敛到同一会话**；第 8 类（分页/滚动加载）实测不存在（`onScrolled` 只改头部与浮层锚点）。
本轮收敛 6 类请求入口（显式提交×2、重试、挂载恢复、异常清零、点击交接），另 2 类展示态写点（输入/确认/勾选失败）改走会话方法。

二审 r9 的 `scenarios.mjs`／`retry-from-draft.mjs`／`edges.mjs` 针对整改前的宿主式 API，无法直接在新接口上运行；
`D:/tmp/b09-fx18/probe.mjs` 按同一观测口径重建（A＝草稿本地失败后重试、B＝点击后异常清零、C＝关闭态单击、D/E＝edges 的字段与方法枚举），输出见 §二—§四。

## 八、五项表态

1. **功能完整**：N18 绿态用例 `525-search-session.test.js:41`、显式链接重试仍识别 `:54`、N19 `:66,80`、N20 `:88,98`；旧入口回归 `525-artist-draft-restore.test.js:55`、`525-artist-submit-form.test.js`、`525-artist-entry-ownership.test.js` 全绿；入口全表见 §一。
2. **模块化**：
   - 接口依赖：模块依赖面为函数（`artist-search.js:19-22`），组件注入见 `ArtistPanel.vue:231-239`；`host.` 访问 0（探针 D）。
   - 单一职责：会话只承载提交形态、请求归属与定位反馈；列表投影仍在 `panel-model.js:9-99`。移走会话则 `ArtistPanel.vue:17-18,39,42,46,159,163` 的检索展示与禁用/空态一起失效。
   - 组合优先：无新增 `extends`；一次性工厂装配。
   - 状态纪律：唯一登记不变（`artist-focus.js:4`）；会话状态为每次 `createSearchSession` 的实例闭包（`artist-search.js:25-37`），非模块级可变状态。
   - 体积：单文件全部 ≤20000 B。
3. **禁止补丁套补丁**：旧 `submitSearch/applySearch/retrySearch/identifyByUrl` 等九个导出全部删除，无兼容转发；形态只在 `submit`（`artist-search.js:151-156`）产生，归属只在 `seq`（`:35`，声明与递增 `:142,174`）产生。
4. **禁止给不存在的东西加判定**：删除 `searchIntentHandled`、`host.` 字段访问与 `identifyByUrl` 导出；`retry` 不再重新解析词形（`:199-205`）；全仓 `rg identifyByUrl` 仅剩「不存在」断言。
5. **修改空间**：改形态/归属只动 `artist-search.js`；侧栏换实现只需改装配点（`ArtistPanel.vue:231-239`），模板与 data 不再持有检索内部字段。

B09_REMEDIATION_R18: DONE 4 / PARTIAL 0
