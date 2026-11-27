M3_PLAN_FIRST_REVIEW: FAIL/1（INCREMENTAL：v13 → v14）

# M3 施工方案 · 一审 r14（增量：v13 → v14）

- 受审对象：`artifacts/B05/m3-plan.md` — 430 行 / 57695 B / SHA256 前 16 位 `df4ff81b299b84ee`，首行 `# B05 M3 施工方案（薄规格）v14`，与派单一致。
- 基线：`artifacts/B05/m3-plan-first-review-r13.md`（`FAIL/2`：B-1 `§4.1` 生命周期行仍只写 `getServer`；B-2 失败重开 `stream()` 不恢复监听；另 O-01…O-03）。
- 本轮为增量审：只判 r13 的 B-1／B-2／三条观察是否改净、是否引入新问题，不重判未改动段落。
- 只读：本轮未修改 `src/`、`tests/`、`ledger/` 与方案本体，未提交。

## §1 逐项判定

### 1.1 B-1（`getInflight` 全口径）—— 已闭合

| 位置 | 实际文字 | 判定 |
|---|---|---|
| §4.1 `lifecycle/routes.js` 行（L91） | 「消费 `services.stream`（`close()`）、`hooks.getServer`（停监听）、`hooks.getInflight`（排空判定）」 | **已补** |
| §3 依赖表行 7（L63） | 「清理链消费 `services.stream.close()`、`hooks.getServer`、`hooks.getInflight`」 | 一致 |
| §4.1 注 A 代码块（L105） | `hooks = { getServer: () => server, getInflight: () => handle.inflight() }   // 两个惰性形参` | 一致 |
| §4.1 注 A 正文（L107） | 「新增形参只有 `hooks.getServer`／`hooks.getInflight` 两个（前者为 `/api/exit` 停监听，后者为排空判定）」 | 一致 |
| §4.1 注 B（L111—L117） | `const handle = createHandler({ routes, staticRoot: config.staticRoot });` → `const server = http.createServer(handle);`；装配段在二者之前，两个闭包只创建不求值 | 一致 |
| §4.2 `src/server/main.js` 行（L127） | 同上两种 hook 齐全；`createHandler(...)` 返回值绑定 `const handle` | 一致 |
| §5.4 步 3（L269） | 读 `handle.inflight()`，`=== 1` 收敛 | 一致 |

全仓 `grep -n "getInflight\|getServer\|inflight"` 无一处仍只写 `getServer`（`§4.1` 行、`§3` 行、注 A、注 B、`§4.2`、`§5.4`、`§8` 七处同口径）。

**`handle` 绑定位置与启动顺序**：`src/server/main.js:332` 现为 `const server = http.createServer(createHandler({ routes, staticRoot: config.staticRoot }));`；注 B 改为先 `const handle = createHandler(...)` 再 `createServer(handle)`，装配段仍在二者之前（现状 L279—L320 早于 L332），`server.listen` 位置不变——**启动顺序未改**，`getServer`／`getInflight` 两个闭包在装配时只创建不求值，`POST /api/exit` 执行时 `handle`／`server` 均已初始化。**B-1 闭合**。

### 1.2 B-2（失败重开恢复推送）—— 契约成立

- `panel-stream.js` 契约（L258—261）：
  `stream(handlers?) -> EventSource`「首次建唯一实例并按 handlers 登记；**已有实例则返回同一实例（不新建）**；`close()` 之后再调用：**按登记表重放监听**后返回新实例」；`close()`「关闭并置空实例；**不清登记表**」。
- 三个监听在 `src/web/main.js:44—52` 现挂在 `new EventSource` 返回对象上；按新契约，监听改由 `web/main.js` 以对象字面量登记（L135：`stream({ 'panel-changed': …, 'review-changed': …, 'crawl-changed': … })`），实例归 `panel-stream` 所有。`close()` 置空实例但保留登记 → 失败分支 `exit-flow` 调 `stream()` 时按登记表重放三个监听 → `panel-changed` 仍触发 `refresh()`。**r13 B-2 的因果链已补全**。
- `web/main.js` **只登记不持实例**（L135「不再 `this.es`」），`beforeDestroy` 改 `panel-stream.close()`；`exit-flow` 仍只调 `close()`／`stream()`（L256、L266），无第二份连接持有、无另挂监听。§3 行 7 的消费方写明 `http/routes.js` 之外只有 `web/main.js`（登记）与 `exit-flow`（关闭/重开）。
- **事件名清单只有一处实现**：`web/main.js` 的对象字面量是唯一枚举；`panel-stream` 只持「事件名→处理器」表不列名（L90），§5.4 L266 与 §6 L347 只是行为描述与断言，不构成第二处实现。**未成为第二处事实表示**。
- **§6 seq 109 两条新断言可运行**（L347）：
  - 「退出失败后 `stream()` 重开按登记表重放监听：触发一次 `panel-changed` 后界面 `refresh()` 生效」——可经 e2e 制造一次超时（长在途请求）后再触发一次面板变更（既有 `POST /api/artists/{id}/selection` 即发布 `panel-changed`），观察 `GET /api/artist-panel` 是否重发；
  - 「连续两次 `stream()` 只构造 1 个 `EventSource`（构造计数=1）」——单测把 `globalThis.EventSource` 换成计数假件即可断言，模块惰性建实例（不在 import 时构造），可脱离 UI 运行。

**B-2 闭合**（但见 §2 的施工锚点问题）。

### 1.3 三条观察

- **O-01（删除 list 模式 `theme-toggle`）**：意图与理由正确——`dark` 改 computed 后，`@click="dark = !dark"` 若保留就要求 setter，等于给不可达分支加判定（`mode` 只可能是 `'row'`／`'search'`／`'exception'`，`src/web/shell/store.js:11`），方案 L133 已写明删除 `theme-toggle` 与 `data().dark`（`:127`），§2 L32 同步要求删局部 `dark`。**但删除范围起点错一行**，见 §2 B-1。
- **O-01 的承接面一致**：§4.2 L133「`test.fixme` 180 触发面改由顶栏第四项承担，验法并入 seq 128」↔ §6 L357「深色态下账号按钮两主色 `#A54438`/`#66509B` 保持（承接 M2 移交的 `test.fixme` 180，触发面＝顶栏第四项）」↔ §7.1 L402「把触发面改到顶栏第四项并恢复该用例…不新增 G 行、不另立 depends」——三处同口径，**已闭合**。
- **O-02（净减同值）**：§3 行 0（L56）与 §4.2 L127 均为「净减约 1.7—1.8 KB」。**已闭合**。
- **O-03（幂等写成契约）**：L259「已有实例则返回同一实例（不新建）」已是明文契约，不再是「惰性建唯一」四字；§6 L347 补了构造计数=1 的断言。**已闭合**。

### 1.4 增量资格

v14 改动集中在 L7（修订史）、L32、L37、L56、L63、L90、L91、L133、L135、L258—261、L266、L347、L357、L402；未动 §5.1／§5.2 通道契约、§5.5／§5.6 与 §6 其余 seq 断言；§4.1 仍 15 个、§4.2 仍 14 个文件，无新增/删除文件。**增量资格成立**。

## §2 阻断

### B-1 删除范围起点错一行：`SourceButtons.vue:38—44` 不含 `<button` 开标签，按字面施工会留下孤立开标签、SFC 模板编译失败

- 方案原文（L133）：「**删除 `:38—44` 的 list 模式 `theme-toggle` 按钮与 `data().dark`（`:127`）**」。
- 现状（`awk` 带行号实读 `src/web/artist-panel/SourceButtons.vue`）：
  ```
  36|
  37|    <button
  38|      v-if="mode === 'list'"
  39|      class="source-buttons__theme"
  40|      data-testid="theme-toggle"
  41|      @click="dark = !dark"
  42|    >
  43|      {{ dark ? '亮色主题' : '暗色主题' }}
  44|    </button>
  ```
  开标签在 **`:37`**，`:38` 是 `v-if` 属性行。按方案删除 `:38—44` 后剩下一行孤立的 `<button`，其后紧跟 `<div v-if="hoverAccount…">`（`:46`）——Vue 2 SFC 模板编译器会把后续标签当作 `button` 的属性解析并报错，组件无法构建。
- 为何判阻断：该范围是本轮**新增的施工指令**，不是描述性引用；照字面执行直接产出不可编译文件（最高要求 1 的「可运行证据」在第一步就断），且这类错误会被 size/构建 gate 拦在施工中途，属方案缺陷而非施工瑕疵。同源先例：r12 B-2 的 `--sb-*` 改名点数错，也是「按方案执行会打断既有代码」而判阻断。
- 修法（一处）：改为「删除 `:37—44` 的 list 模式 `theme-toggle` 按钮（含 `<button>` 与 `</button>`）与 `data().dark`（`:127`）」。

## §3 观察

### O-01 删除按钮后 `.source-buttons__theme` 样式规则成死代码，方案未交代

- 现状：`.source-buttons__theme { … }` 占 `src/web/artist-panel/SourceButtons.vue:291—299`（含 `border: 1px solid var(--sb-border-light)`），全文件仅此一处定义、唯一使用方是 `:39` 的 `class="source-buttons__theme"`。
- 按 B-1 删除按钮后该规则无任何选择目标，成为死样式（最高要求 4「不写不可达分支」的同源问题）。建议在同一行补「同时删除 `:291—299` 规则」，不新增结构、不影响体积。
- 非阻断理由：死 CSS 不影响功能与体积门限（该文件 12431 B），可在施工时顺手删除。

### O-02 `stream(handlers)` 在「已有实例 + 传入 handlers」时的语义未写

- 契约（L259）只写「首次建唯一实例并按 handlers 登记；已有实例则返回同一实例（不新建）」，未说已有实例时**传入的 handlers 是否覆盖登记**。
- 生产路径不受影响：`web/main.js` 的 `created` 只在根实例挂载时跑一次，`exit-flow` 调 `stream()` 不传参。但若有「卸载后重挂」的场景（测试挂载/销毁再挂载），旧闭包会留在登记表里、新闭包被忽略，事件打到已销毁的 VM 上。
- 建议补半句「传入 handlers 时按事件名覆盖登记（幂等）」，一句话消歧，不新增公开面。

### O-03 §3 行 7 的消费方仍写「`web/main.js`（打开并挂监听）」，与「只登记不持实例」措辞不一致

- L63 消费方列：「`web/main.js`（打开并挂监听）」；L135 已改为「只登记处理器、不持实例（不再 `this.es`）」，L90 也写明实例由 `panel-stream` 持有。
- 「打开」在新契约下归 `panel-stream`。建议改为「`web/main.js`（登记三个处理器）」，与 L37 的「登记三个处理器」同词。非阻断（不产生第二种实现，仅是措辞）。

## §4 五项逐条表态

1. **功能完整：不成立。** r13 的两条阻断均已闭合（B-1 七处同口径、B-2 登记表重放可恢复推送，§6 补了两条可运行断言），但本轮新增的删除范围错一行会使 `SourceButtons.vue` 模板不可编译——按方案施工拿不到可运行证据。修正范围后，M3 各 seq 的断言链完整。
2. **模块化：成立。** 登记表落在 `panel-stream.js` 单一职责内，`web/main.js` 只登记、`exit-flow` 只开关，连接持有者仍唯一；未新增文件、未改变 15／14 的归属，单文件体积预估均在 20 KB 内（`SourceButtons` 删除后只会更小）。
3. **禁止补丁套补丁：成立。** 失败重开没有退化为「在 `exit-flow` 再挂一份监听」或「`web/main.js` 重挂旁路」，而是把「连接 + 监听」两类事实收进同一模块；事件名清单只有 `web/main.js` 一处枚举，无第二权威实现。
4. **禁止给不存在的东西加判定：成立。** 删除不可达的 list 模式按钮与 `data().dark`，而不是给 computed 加 setter 去迁就死写点；`inflight()` 仍只有 `/api/exit` 一个消费方。
5. **必须留下良好的修改空间：成立。** B-1 是范围改一个数字；O-01 是删除同文件内已成死代码的 9 行样式；两者都不牵动接口契约。登记表把「重开是否恢复监听」从两处同步降为一处职责，后续新增事件只需在 `web/main.js` 登记。
