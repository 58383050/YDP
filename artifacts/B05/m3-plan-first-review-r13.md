M3_PLAN_FIRST_REVIEW: FAIL/2（INCREMENTAL：v12 → v13）

# M3 施工方案 · 一审 r13（增量：v12 → v13）

- 受审对象：`artifacts/B05/m3-plan.md` — 424 行 / 54718 B / SHA256 前 16 位 `4c92c21fd4aca9e9`，首行 `# B05 M3 施工方案（薄规格）v13`，与派单一致。
- 基线：`artifacts/B05/m3-plan-first-review-r12.md`（`FAIL/2`：B-1 `inflight()` 无注入路径、B-2 `--sb-*-light` 改名会打死五处边框，另 O-01…O-08）。
- 本轮为增量审：只判 v12→v13 的改动及其涟漪（B-1／B-2 闭合、八条观察、两项附加检查），不重判未改动段落。
- 只读：本轮未修改 `src/`、`tests/`、`ledger/` 与方案本体，未提交。

## §1 逐项判定

### 1.1 B-1（`inflight` 注入路径）—— 七处中六处已统一，**一处仍只写 `getServer`**

逐处核对（`grep -n "getInflight\|getServer\|inflight" artifacts/B05/m3-plan.md`）：

| 位置 | 实际文字 | 判定 |
|---|---|---|
| §3 依赖表行 7（L63） | 「清理链消费 `services.stream.close()`、`hooks.getServer`、`hooks.getInflight`」 | 已统一 |
| §4.1 注 A 代码块（L105） | `hooks = { getServer: () => server, getInflight: () => handle.inflight() }   // 两个惰性形参` | 已统一 |
| §4.1 注 A 正文（L107） | 「**新增形参只有 `hooks.getServer`／`hooks.getInflight` 两个**（前者为 `/api/exit` 停监听，后者为排空判定）」 | 已统一 |
| §4.1 注 B（L111—L117） | `const handle = createHandler({ routes, staticRoot: config.staticRoot });` / `const server = http.createServer(handle);` / 装配段 `createRoutes(services, { getServer: () => server, getInflight: () => handle.inflight() })` | 已统一，且与 `src/server/main.js:332` 现状（`createServer(createHandler({...}))` 内联实参）对得上 |
| §4.1 `http/routes.js` 行（L93） | 「再加 `...createLifecycleRoutes(services, hooks)`；导出 `createRoutes(services, hooks)`，`hooks` 原样透传」 | 已统一 |
| §4.2 `main.js` 行（L127） | `const routes = createRoutes(services, { getServer: () => server, getInflight: () => handle.inflight() });` ＋「把 `createHandler(...)` 的返回值绑定为 `const handle`」 | 已统一 |
| §5.4 步 3（L265） | 读 `handle.inflight()`，`=== 1` 收敛，`deadline = Date.now() + 3000` | 已统一 |
| **§4.1 `lifecycle/routes.js` 行（L91）** | 「`http/routes.js`；消费 `services.stream`（`close()`）与 **`hooks.getServer`**」 | **未统一：漏 `hooks.getInflight`** |

`src/server/main.js` 实测 19923 B、装配段 `sed -n '279,320p' | wc -c` = 2371 B，与方案一致。净减口径见 §3 O-02。

**结论：B-1 未闭合**（一处仍只写 `getServer`，见 §2 B-1）。

### 1.2 B-2（`SourceButtons` 只改值不改名）—— 主体已改对，支撑事实有一处漏计

- `cssVars:135—137` 三行**保留原变量名**、只改取值方向（L133）：与 `src/web/artist-panel/SourceButtons.vue:135—137` 现状（`--sb-light-text`／`--sb-light-surface`／`--sb-border-light` 取自 `C.light.*`）逐行对得上。
- `var(--sb-border-light)` 实为 **5 处**（`:278`、`:295`、`:306`、`:318`、`:327`，`grep -c` = 5），方案 L133 已按五处写明，并同时点名 `:308—309`／`:318—321` 的 tooltip／账号菜单引用不动 —— 与 r12 的实测一致，**改名风险已消除**。
- `--sb-dark-bg`／`--sb-dark-text`（`:133—134`）保留并给了理由（L133「暗色专用块与页面底色有意不同」）—— O-08 已落地。
- `dark` 改 computed：方案 L133 称「`:4` 模板类名、`:191` `background(item)` **两个读点**因此无需改」。实读该文件，`dark` 的触点有**四个**：`:4`（读）、`:191`（读）、`:43`（读，按钮文案）、`:41`（**写**：`@click="dark = !dark"`）。`mode === 'list'` 因 `panelMode ∈ {'search','exception'}`（`src/web/shell/store.js:11`）不可达，故不改写为运行阻断，列 §3 O-01。

**结论：B-2 主体闭合**（改名风险已消除）；漏计触点列观察，不阻断。

### 1.3 八条观察落地情况

| 观察 | 落点 | 判定 |
|---|---|---|
| O-01 空串统一为 `empty` | L121「空串 → `empty`（可编辑、不可提交）；全零 → `invalid`」；L190 `parseDraft -> {kind:'empty'／'valid'／'overflow'／'invalid'}`；L192 注释；L351 seq 117「临时空串允许」 | 已闭合（三处无矛盾） |
| O-02 §8 体积口径 | L422「合计 ≤550 B，按 ≤650 B 留缓冲，≈19250—19350 B」 vs L137「18700 + ≤550 B → ≈19250 B，按 ≤650 B 留缓冲」 | 已闭合 |
| O-03 失败分支重开 `stream()` | L262「失败分支（`{ok:false}`／网络中断）调一次 `stream()` 重新订阅」 | **文字已加，但设计不成立**，见 §2 B-2 |
| O-04 关流理由 | L262「避免重连在排空窗口内产生新的在途请求」 | 已闭合 |
| O-05 绝对截止时间 | L265 `deadline = Date.now() + 3000`，注明 60×50 ms 实测漂到 3.8 s | 已闭合 |
| O-06 静态资源排除 | L265「只覆盖 `/api` handler…`createReadStream().pipe()`，handler 返回即 −1…可能被截断（自带 bundle，无数据损失）」 | 已闭合 |
| O-07 `web/main.js` 局部常量 | L135 `const es = stream()`（`created` 内局部常量）＋ `beforeDestroy` 改 `panel-stream.close()` | 已闭合（但见 §2 B-2 的连带后果） |
| O-08 `--sb-dark-*` 保留理由 | L133 | 已闭合 |

### 1.4 两项附加检查

- **`getInflight` 唯一消费方＝`/api/exit`**：L134「唯一消费方＝`/api/exit` 的排空判定」、L265「只读口，唯一消费方＝本路由」——两处一致，全仓无第二处拟消费。**成立**。
- **`stream()` 重订阅不得成为第二个连接持有者**：L90「`stream()` 惰性建唯一 `EventSource`、`close()` 关闭并置空」、L37「不得再 `new EventSource` 第二处」——「唯一实例」由模块级单例表达，形态成立；但 O-03 新增了 `exit-flow` 这个**第二调用点**，方案未写「已有实例则返回同一实例」的显式约束，也未给对应断言（§3 O-03）。

### 1.5 增量资格

v13 相对 v12 的改动全部落在 B-1／B-2／O-01—O-08 及其涟漪（L37、L63、L90、L91、L93、L105、L107、L111—L117、L127、L133—L135、L262、L265、L422、L424，加 L7 修订史），未牵动 §5.1／§5.2 的通道契约与 §6 其余 seq 断言；§4.2 仍为 14 行、§4.1 仍为 15 行，无新增文件、无删文件。**增量资格成立**。

## §2 阻断

### B-1（v13 未闭合 r12 的 B-1）`§4.1` 文件归属表 `lifecycle/routes.js` 行仍只写 `hooks.getServer`

- 位置：`artifacts/B05/m3-plan.md:91`
  原文：「| `src/server/lifecycle/routes.js` | … | `http/routes.js`；消费 `services.stream`（`close()`）与 `hooks.getServer` |」
- 对照：同方案 L63「清理链消费 `services.stream.close()`、`hooks.getServer`、`hooks.getInflight`」；L107「新增形参只有 `hooks.getServer`／`hooks.getInflight` 两个（前者为 `/api/exit` 停监听，后者为排空判定）」。
- 事实：`§5.4` 步 3（L265）的排空判据读 `handle.inflight()`，其唯一取值来源是 `hooks.getInflight`。`§4.1` 是**文件归属与消费方表**，施工按表接线时该行给出的是「只有 `getServer` 一个 hook」——正是 r12 B-1 的原始形态（无注入路径 ⇒ `inflight()` 无读者，触最高要求 4）。
- 为何判阻断而非观察：本轮派单把「§4.1 lifecycle 行」列为 B-1 闭合的判定点之一，要求「不得有地方仍只写 `getServer`」；该行是 §4.1 表内唯一描述退出路由外部依赖的单元格，与 L63／L107 构成同一事实的两处相反表述（最高要求 5）。执行方若只读 §4.1 接线，`handle.inflight()` 即不可达，排空判据退回 r11 的不收敛或假成功。
- 修法（一处，不新增结构）：把该单元格改为「消费 `services.stream`（`close()`）、`hooks.getServer`（停监听）、`hooks.getInflight`（排空判定）」，与 L63 用词一致。

### B-2（v13 新增 O-03 的设计不成立）失败分支 `stream()` 重订阅只恢复连接、不恢复监听，面板推送在退出失败后永久失效

- 方案原文：L262「失败分支（`{ok:false}`／网络中断）调一次 `stream()` 重新订阅，**使面板变更恢复实时刷新**（v13 O-03）」；L135「`this.es = new EventSource(...)` 改 `const es = stream()`（`created` 内局部常量，**仅用于挂三个监听**，不再存 `this.es`）」；L90「`stream()` 惰性建唯一 `EventSource`、`close()` 关闭并置空」。
- 现状事实：`src/web/main.js:43—52` 的三个监听是挂在**该次 `new EventSource` 返回对象**上的闭包——
  `:43` `this.es = new EventSource('/api/artist-panel/stream')`；`:44` `addEventListener('panel-changed', () => this.refresh())`；`:45` `addEventListener('review-changed', () => bumpReviewRevision())`；`:52` `addEventListener('crawl-changed', () => bumpCrawlRevision())`。
- 因果：`panel-stream.close()` 关闭并**置空**实例（L90），旧对象连同三个监听一起作废；`exit-flow` 在失败分支再调 `stream()` 得到的是**新的 `EventSource`**，而 `web/main.js` 的 `created()` 一生只跑一次，不会为它重挂监听。结果：TCP/HTTP 连接恢复、`readyState` 回 1，但 `panel-changed`／`review-changed`／`crawl-changed` 三个事件无人接收 —— `refresh()`、`bumpReviewRevision()`、`bumpCrawlRevision()` 不再触发，面板与 S04 三内页的推送刷新在「退出失败一次之后」永久停摆，且界面无任何提示。
- 为何判阻断：这是 O-03 引入的新路径（v12 无此分支），其唯一目的就是「恢复实时刷新」，按现方案施工达不到该目的，属功能缺漏（最高要求 1），且缺陷只在「退出失败后」出现，常规 e2e 不会覆盖，收口时极易漏判。
- 修法（必须落在 `panel-stream.js` 的既有职责内，不得在 `exit-flow` 里再挂一份监听）：让 `panel-stream.js` 同时持有**事件名→处理器**的注册表，例如 `stream(handlers)` 首次登记、重建实例时重放登记，`close()` 只关实例不清登记；`web/main.js` 在 `created` 里一次性登记三个处理器、不再持有实例；`exit-flow` 仍只调 `stream()`／`close()`。替代方案（不推荐）：`panel-stream` 暴露 `reopen()` 由 `web/main.js` 注册，但那会把「重开」变成第二个公开面且需要 `web/main.js` 与 `exit-flow` 互相知道，属跨层耦合。
- 连带：`§6` seq 109 断言（L343）目前只验「超时回 `{ok:false}` 且进程存活、界面可继续操作」，**未验「退出失败后推送恢复」**；修 B-2 时须补一条（例如：失败后触发一次 `panel-changed`，界面 `refresh()` 生效），否则该修复无运行证据。

## §3 观察

### O-01 `dark` 的触点计数仍不完整：方案称「两个读点」，实为三读一写；且 M2 移交的深色触发面在 M3 无归属

- 位置：方案 L133「`dark` 改为 computed 读 `$vuetify.theme.dark`（`:4` 模板类名、`:191` `background(item)` 两个读点因此无需改）」。
- 实读 `src/web/artist-panel/SourceButtons.vue`：`:4` `:class="{ 'source-buttons--dark': dark }"`（读）；`:43` `{{ dark ? '亮色主题' : '暗色主题' }}`（读）；`:191` `if (!this.dark) return AB.light.background;`（读）；`:41` `@click="dark = !dark"`（**写**）。`data()` 的 `:127` `dark: false` 改 computed 时须一并删除，否则 Vue 2 会报「data 与 computed 同名」。
- 运行影响：`mode === 'list'` 分支不可达 —— `SourceButtons` 的 `mode` 由 `ArtistRow.vue:48` 传 `"row"`、由 `ArtistPanel.vue:16`／`PanelList.vue:44` 传 `ui.panelMode`，而 `store.js:11` 的 `panelMode` 只有 `'search'`／`'exception'`；故 `:41`／`:43` 永不求值，getter-only computed 不会被赋值，**不构成运行阻断**。
- 但仍需一处交代：`tests/e2e/account-buttons-visual.spec.js:162—167` 的 `test.fixme('180 深色主题保持 #A54438 与 #66509B 两主色不变')` 明确写着「深色态触发面 `theme-toggle` 随 list 模式退役…**主题体系随 B05 M3（seq 128/521 theme-state）重建后在现存活面恢复验收**」；`account-buttons-interaction.spec.js:63` 同样注明「深色触发面待 M3 主题体系 seq 128/521 重建」。方案全文（`grep -n "fixme\|180\|theme-toggle\|list 模式"`）零命中，即 M2 登记给 M3 的这一项在 M3 既未承接、也未写 `depends`。
- 建议：在 §4.2 `SourceButtons.vue` 行加一句「删除 `:38—44` 的 list 模式 `theme-toggle` 按钮与 `data().dark`（`mode==='list'` 已无调用方）」；在 §6 seq 128 或 §7.1 二选一登记 test 180 的归属（把触发面改到顶栏第四项后恢复，或显式 `depends`）。

### O-02 `main.js` 净减在 §3 与 §4.2 两处取不同值

- L56（§3 行 0）：「扣 `createRoutes` 的 import 与调用（约 400—550 B）后**净减约 1.8—1.9 KB**」。
- L127（§4.2）：「**净减约 1.7—1.8 KB**」（v13 因新增 `const handle` 绑定而下调）。
- 两处都在同一量级且都为负（19923 B − 1.7 KB ≈ 18120 B < 20000 B），不影响可施工性；但同一事实两处取不同值违反最高要求 5，建议 L56 同步为 1.7—1.8 KB。

### O-03 `stream()` 的幂等性只有「惰性建唯一」四字，且 O-03 新增第二调用点后无对应断言

- L90 的「惰性建唯一 `EventSource`」在语义上已排除第二个实例，但方案未写「已有实例则返回同一实例」；O-03 之后 `stream()` 有 `web/main.js`（`created`）与 `exit-flow`（失败分支）两个调用点，唯一性由实现细节而非契约保证。
- §6 seq 109 只断言「`readyState→2`、无重连请求」，未断言「两次 `stream()` 只产生一个 `EventSource`／一条连接」。
- 建议与 B-2 一并整改：把幂等写成契约一句，并在 seq 109 断言补一条（可用「连续两次 `stream()` 后 `EventSource` 构造计数为 1」的 spy 断言）。

## §4 五项逐条表态

1. **功能完整：不成立。** B-2 使「退出失败后恢复实时刷新」无实现路径（`stream()` 重建的实例无监听，`src/web/main.js:44—52` 的三个处理器随旧实例作废），且 §6 seq 109 无对应断言；B-1 使 `§4.1` 的依赖表述与 `§5.4` 判据不一致，按表施工会退回 `inflight()` 无读者的形态。其余 seq 的断言在 v13 中未被改动，r12 已判定的部分维持原结论。
2. **模块化：成立。** v13 未新增文件、未改变 §4.1 的 15 个／§4.2 的 14 个归属；`panel-stream.js` 仍是 EventSource 的唯一持有者，B-2 的修法也落在该文件职责内（登记表），不引入第二个连接持有者，不跨层反向 import。
3. **禁止补丁套补丁：成立（附条件）。** B-2 的整改必须改 `panel-stream.js` 的职责边界，不得在 `exit-flow` 里另挂一份监听、也不得在 `web/main.js` 里加「重开后再挂一遍」的旁路——那会把「谁持有连接」变成两处事实。B-1 是一处措辞同步，不新增结构。
4. **禁止给不存在的东西加判定：需在整改时守住。** 若为 `dark` 加 setter 以保住不可达的 `:41` 写点，即为「给不存在的东西加判定」；正确做法是删除不可达的 list 模式按钮（O-01）。`inflight()` 的唯一消费方已如实登记为 `/api/exit`，无第二个公开面。
5. **必须留下良好的修改空间：不成立（可一处修好）。** B-1 是一行；B-2 需把「连接」与「监听」两类事实收进 `panel-stream.js` 一处，否则每次重开都要在两处同步——这正是最高要求 5 要避免的形态。修好后本 M 的改动面不扩大。
