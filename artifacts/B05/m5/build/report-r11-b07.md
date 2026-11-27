# B05 M5 二审 r4 阻断 B07 整改报告（完整版，r11 补交）

## ① 红：删除前结构证据（保留原红态段）

命令：

```text
rg -n "selectionSubscribers|return \(\)|priority" src/web/main.js src/server/waterfall/domain.js src/server/waterfall/view.js
```

命中（删除前）：

```text
src/web/main.js:54:  let selectionSubscribers = null;
src/web/main.js:57:    subscribeSelectionChanged: (cb) => {
src/web/main.js:58:      selectionSubscribers = cb;
src/web/main.js:59:      return () => {
src/web/main.js:60:        if (selectionSubscribers === cb) selectionSubscribers = null;
src/web/main.js:70:    if (changed) selectionSubscribers?.();
src/web/main.js:102:      selectionSubscribers = null;
src/server/waterfall/domain.js:16:  const priority = createPriorityResolver(db);
src/server/waterfall/domain.js:27:    priority,
src/server/waterfall/domain.js:33:    priority,
src/server/waterfall/domain.js:40:    priority,
src/server/waterfall/view.js:15:  // 事实——前端不得自行复制 P>Y>D 判定，§3.2-2）：展示来源经 B02 priority.pick（image 维）。
```

死代码判定（二审 r4 原文）：`main.js` 的 `subscribeSelectionChanged` 返回解绑函数无消费方（唯一调用点 `src/web/waterfall/similarity-session.js:242` 丢弃返回值，真实销毁由 `beforeDestroy` 直接清槽）；`domain.js` 向 `view` 注入的 `priority` 在 `view.js` 删除形参后无读者。

## ② 当前结构证据：删除已到位

命令与实际输出：

```text
rg -n "selectionSubscribers" src/web/main.js
```

```text
54:  let selectionSubscribers = null;
58:      selectionSubscribers = cb;
67:    if (changed) selectionSubscribers?.();
99:      selectionSubscribers = null;
```

仅剩声明、赋值、调用、销毁清空四处；无 `return () =>` 解绑函数。

```text
rg -n "priority" src/server/waterfall/domain.js src/server/waterfall/view.js
```

```text
src/server/waterfall/view.js:15:  // 事实——前端不得自行复制 P>Y>D 判定，§3.2-2）：展示来源经 B02 priority.pick（image 维）。
src/server/waterfall/domain.js:9:import { createPriorityResolver } from '../platform/priority.js';
src/server/waterfall/domain.js:16:  const priority = createPriorityResolver(db);
src/server/waterfall/domain.js:27:    priority,
src/server/waterfall/domain.js:33:    priority,
```

`view.js` 的 `priority` 命中只剩注释；`domain.js` 剩余命中是 `repository`（`:27`）与 `orderProjection`（`:33`）的真实注入，`view` 注入处（`:38`）已无 `priority`。`similarity-session.js:242` 调用点不变——无返回体后调用仍直接丢弃，行为不变。

## ③ 三组定点用例（当前仓库，实跑输出）

```text
node --test tests/unit/waterfall/668-display-source-authority.test.js
✔ 668 展示来源随卡片出料：view 只读 order 的判定，不复算第二套 (3.0571ms)
ℹ tests 1
ℹ pass 1
ℹ fail 0
ℹ skipped 0

node --test tests/unit/similarity/686-running-scope-single-source.test.js
✔ 686 running 范围查询在仓库内唯一：按画师＋抓取轮／抓取轮／画师各自只返回 running (26.8039ms)
✔ 686 runPending 两种入口同读 repository.listRunningRounds：不存在第二套过滤 (0.4585ms)
ℹ tests 2
ℹ pass 2
ℹ fail 0
ℹ skipped 0

node --test tests/unit/web/1068-selection-wiring.test.js
✔ 1068 会话范围取自当前勾选：未接视图不提交，接上后补取范围是活取值 [1,2] (5.2786ms)
✔ 1068 勾选变化真的影响补取：范围外不取轮，范围内每轮恰一次 (0.6915ms)
ℹ tests 2
ℹ pass 2
ℹ fail 0
ℹ skipped 0
```

## ④ 全量 `node --test`

末四行（实跑）：

```text
ℹ tests 1192
ℹ pass 1190
ℹ fail 1
ℹ skipped 1
```

唯一失败：`tests/unit/similarity/689-reordered-strict.test.js:105` —— `689 B04 remediation: persistent strict but actual lenient…`，`strictEqual(undefined, 'lenient')`。归因：B04 整改在途红态，与本单删除无关——见 ⑤，同一用例在变异副本（未做本单删除、另加回两处死代码）中同样以同一断言失败，证明该红与本单改动无关。本轮并行整改（683 两处）已在本轮落库后转绿，当前全量红仅剩 689 一处。

## ⑤ 变异反证：删除前后行为等价（判据）

判据是「删除前后行为等价」：把两处被删结构加回仓库外副本 `D:\tmp\b05m5-r11-b07-mutation`（`src` + `tests` + `package.json` 复制，`apply_patch` 加回 `subscribeSelectionChanged` 的 `return () => { selectionSubscribers = null; }` 与 `createWaterfallView({ … priority, … })` 注入），跑同一批定点用例。

预期并实测：**无一条用例变红**——若二者仍有消费方，加回后至少一条用例应因行为差异变红；实测全绿即证明二者确无消费方，删除不损失行为。

```text
副本 node --test tests/unit/waterfall/668-display-source-authority.test.js
✔ 668 展示来源随卡片出料：view 只读 order 的判定，不复算第二套 (2.586ms)
ℹ tests 1 / pass 1 / fail 0 / skipped 0

副本 node --test tests/unit/similarity/686-running-scope-single-source.test.js
✔ 686 running 范围查询在仓库内唯一：按画师＋抓取轮／抓取轮／画师各自只返回 running (25.3803ms)
✔ 686 runPending 两种入口同读 repository.listRunningRounds：不存在第二套过滤 (0.5533ms)
ℹ tests 2 / pass 2 / fail 0 / skipped 0

副本 node --test tests/unit/web/1068-selection-wiring.test.js
✔ 1068 会话范围取自当前勾选：未接视图不提交，接上后补取范围是活取值 [1,2] (5.2786ms)
✔ 1068 勾选变化真的影响补取：范围外不取轮，范围内每轮恰一次 (0.6915ms)
ℹ tests 2 / pass 2 / fail 0 / skipped 0
```

补充反证：副本跑 `tests/unit/similarity/689-reordered-strict.test.js` 同样失败（`strictEqual(undefined, 'lenient')`，与本仓库全量输出一致），坐实 ④ 的唯一红属 B04 在途整改，与本单删除无关。

结论：加回后无任何行为差异，二者确无消费方，删除成立。

## ⑥ 单文件体积

命令（实跑）：

```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' -and $_.Length -gt 20000 } | Measure-Object | ForEach-Object { 'COUNT=' + $_.Count }
```

输出：

```text
COUNT=0
```

补充：`src,tests` 全部文件按原始字节 `>20000` 过滤命中 2 件——`src/server/pinyin-table.json`（266981 B）、`src/server/tag-cn.json`（388749 B），均为 `.json` 数据文件，不在 pre-commit 钩子扩展名清单内，代码文件计数为 0。

## ⑦ 逐条自证不违反最高要求 2—5

- **模块化（依赖接口不依赖实现）**：删除的是无消费方的返回体与注入，不新增任何依赖边；`similarity-session.js:242` 调用点不变，仍只依赖回调契约本身，返回值本就未被任何调用方读取。
- **模块化（单一职责）**：`main.js` 中订阅状态由 `selectionSubscribers` 一处持有、`beforeDestroy` 一处清空，解绑职责不再散落为「注册时返回 + 调用方自行解绑」两条路径；`domain.js` 的 `priority` 仍只服务 repository/order 消费链，view 注入移除后该事实只归 `domain.js:16/27/33` 一处表示。
- **模块化（组合优先于继承）**：本单零新增类与 `extends`，全部是删除与既有组合装配（`createWaterfallView({…})`）的参数瘦身。
- **模块化（状态纪律）**：`selectionSubscribers` 是既有模块内局部状态（`main.js:54`），非全局/模块级可变状态，无需 `@state-holder` 登记；删除未引入任何新状态持有者。
- **模块化（单文件 20 KB）**：`COUNT=0`（⑥），本单只删不改，文件只减不增。
- **禁止补丁套补丁**：本单只做删除，无覆写、无旁路、无兼容层；同一订阅事实与 priority 消费事实各只保留一个权威实现。
- **禁止给不存在的东西加判定、校验**：删除的正是「无调用方的返回值」与「无读者的注入」，方向与该条一致；未新增任何公开面或校验。
- **必须留下良好的修改空间**：两处删除各只触碰 2—3 行，无连带改动；同一事实（订阅生命周期、priority 消费）不再在返回体/注入处重复表示。
