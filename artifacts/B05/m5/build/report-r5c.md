# B05 M5 整改 r5c2 报告（只改测试 + 本报告）

判据 = 项目最高要求五项（原文见 `AGENTS.md`「最高要求」）。本单只同步用例，未改生产代码。

## 1. 生产改动两处（r5c 已完成，本单只核对与取证）

### 1.1 `src/web/main.js:75-76` — 会话前移到 `$mount` 之前

| 项 | 位置 | 现状 |
|---|---|---|
| 前 | r5c 之前：`similaritySession.start()` / `Vue.prototype.$similarity = …` 在 `$mount` 之后 | `WaterfallPage` 的 `mounted()` 在 `$mount` 内同步执行，读到 `this.$similarity === undefined`，`subscribeApplied` 从未调用，`offApplied` 停在 `undefined` |
| 后 | `src/web/main.js:75` `similaritySession.start();`<br>`src/web/main.js:76` `Vue.prototype.$similarity = similaritySession;`<br>组件实例化/`$mount` 在 `src/web/main.js:136` | 先挂会话再 `$mount`，`WaterfallPage.vue:171` 的 `this.$similarity?.subscribeApplied(...)` 能返回退订函数 |

对照事实：`offApplied` `undefined` → `function`。可运行证据 `tests/e2e/waterfall/similarity-subscription.spec.js:42-45`（读真实 `main.js` 装配下的 `vm.offApplied` 并断言 `'function'`）。

### 1.2 `src/web/waterfall/similarity-session.js:35` — 零订阅者不算已应用

```
34:  async function applyToViewers(detail) {
35:    if (appliedSubscribers.size === 0) return false;
```

对照事实：零订阅时 `applyToViewers` 返回值 `true` → `false`。落点链路：`applyToViewers` 返回 `false` → `consumeCompletion`（`similarity-session.js:120-131`）走「视图刷新失败」分支：入 `pendingRefresh` 重试队列、`return { consumed: false }`，**不写游标、不 `commitConsumption`**；事实留在待重放队列等视图接上（R2-B06/N-04）。

## 2. 用例改动清单

文件：`tests/integration/similarity/689-http-sse-contract.test.js`

| 位置 | 改动 |
|---|---|
| `:148-155` | 原用例在 `:137` 只传 `notify`、从未注册订阅者，按新契约必然 `notified === []`。改为经会话对外入口 `session.subscribeApplied(...)`（`similarity-session.js:236`）注册真实订阅者，记录 `applied` 并返回 `true`；新增断言 `applied.map(d => d.roundId)` 深等于 `[complete.data.roundId]`（恰调用一次且收到 `roundId`），再保留原 `notified` 断言。未直接改内部集合。 |
| `:159-201` | 新增用例「689 零订阅者不写游标、不提交完成事实；挂上订阅者后恰应用一次」：用记录写入的 storage 桩跑两条会话——无订阅者时断言 `storage.writes === []` 与 `notified === []`；挂订阅者后断言订阅者恰被调用一次、`notify` 收到同一 `roundId`、游标键 `similarity_cursor_1` 恰写一次。断言对象是真实副作用（写盘调用与回调实参），不是 `assert.ok(true)`，也不是文本 grep。 |

红→绿证据：

- 改前（r5c 生产改动已落地、用例未同步）：

```
✖ 689 真实路由返回相似读面，DPY 无关 SSE 只发 waterfall-changed 详情
  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  + actual - expected
  + []
  - [ 1 ]
      at tests/integration/similarity/689-http-sse-contract.test.js:149:10
```

- 改后：

```
✔ 689 真实路由返回相似读面，DPY 无关 SSE 只发 waterfall-changed 详情 (266.8027ms)
✔ 689 零订阅者不写游标、不提交完成事实；挂上订阅者后恰应用一次 (0.7891ms)
ℹ tests 2
ℹ pass 2
ℹ fail 0
```

## 3. `return false` 的红态反证（证明守卫承重）

把 `similarity-session.js` 复制到临时目录并只删除 `:35` 守卫（产品文件不动），用同一零订阅场景驱动副本：

```
$ node -e "...去掉 'if (appliedSubscribers.size === 0) return false;'..."
patched copy written
$ node red-probe.mjs
RED probe writes=[["similarity_cursor_1","5"]] notified=[77]
RED confirmed: without the guard the zero-subscriber case writes cursor and commits completion
```

即：无守卫时零订阅者会写游标并提交完成事实；守卫存在时（用例 `:186-187`）两者均为空。断言随守卫翻转，非恒真。

## 4. 全量 gate

```
$ node --test
ℹ tests 1168
ℹ suites 0
ℹ pass 1167
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 26990.7789
```

单文件体积：`tests/integration/similarity/689-http-sse-contract.test.js` 9129 B（< 20000 B）；本单未新增其他文件。

## 5. 五项自证

1. 功能完整：两处生产改动各有 `文件:行` 与可运行证据（`similarity-subscription.spec.js:42-45`、本报告 §2/§3），689 用例红→绿可复现。
2. 模块化：未改生产代码，未新增 `extends`，未引入全局可变状态；新断言只经会话导出面 `subscribeApplied` 驱动。
3. 禁止补丁套补丁：守卫只有一处权威实现（`similarity-session.js:35`），用例直接验该实现，无旁路/兼容层。
4. 禁止给不存在的东西加判定：未新增公开面，未加不可达分支；反证用例对应真实存在的 `return false` 分支。
5. 修改空间：改动集中在单条用例文件内的两段，未触碰其他用例与生产文件。
