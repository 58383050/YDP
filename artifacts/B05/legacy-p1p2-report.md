# B05 存量整改 P1＋P2 施工报告（1.2-9／1.2-13／4-1／4-6）

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批负责的每条规则都落地，且落地有可运行证据，不丢 seq 覆盖。
2. **模块化**：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）；单文件 ≤20000 B。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

施工依据：`ledger/legacy-remediation-plan.md` v4（SHA-256 `a02672e6fcf6380ae1b9eafc30f3635dd607a097ac856e07269c76c623d28201`）。`ledger/legacy-audit.md`、方案与 ledger 登记文本一字未改；未 commit。

## 1. 本批结论

| 编号 | 档 | 结论 | 落点 |
|---|---|---|---|
| `1.2-9` | C | **CLOSED** | `tests/e2e/dashboard/results-kpi.spec.js`、`tests/e2e/dashboard/_results-payload.js` |
| `1.2-13` | C | **CLOSED** | `tests/e2e/waterfall/waterfall.spec.js`、`tests/e2e/dashboard/dashboard-shell.spec.js`、`tests/e2e/review-workbench-failure.spec.js` |
| `4-1` | C | **CLOSED** | `src/server/platform/http-get.js` |
| `4-6` | C | **CLOSED** | `src/server/library/path-config.js` |

## 2. 逐条施工记录

### 2.1 `1.2-9` KPI 换序与高亮窗口改走路由桩

**修前实际行为**

- 换序用例在页面内直接写组件 prop：`vm.kpis = [...]`（原 `results-kpi.spec.js:44–51`），绕过了真实服务端下发序列。
- 150ms 用例同样两次直写 `vm.kpis`（原 `:119/:122`），并用 Node 侧固定 `setTimeout(80)` 制造间隔；MutationObserver 只观察 `class`（原 `:112`），捕不到 `batch-kpi-value` 的文本变化。
- `_results-payload.js` 的处理器整体 spread `state`，没有按请求队列下发 overview 的能力。

**改法**

- `_results-payload.js` 增 `state.overviewQueue = []`；处理器每次 GET 取 `state.overviewQueue.shift() ?? state.overview`，队列元素是**完整 overview 对象**（KPI 数组只在 `overview.kpis` 一层）；载荷改为显式传 `dataset`／`sourceOptions`／`overview`，不再 spread 队列字段。返回对象增 `setOverviewQueue(list)`（与既有 `setOverview` 同处）。
- 换序用例改为 `openResults(page, { overview: { kpis: [换序数组], verifiedAt: null, scope: null, caliber: null, sources: [] } })`，断言仍取卡片 `data-key` 顺序。
- 150ms 用例：`routes.setOverviewQueue([overviewAt(12346), overviewAt(12347)])`；页面侧只派发 `visibilitychange`。MutationObserver 同时观察 `class`、`childList`、`characterData`、`subtree`，`on`＝首闪、`assign2`＝文本首次变为 `12,347 页`、`off`＝首闪后熄灭；断言含 δ 下界 `>= 80`、上界 `< 150`、`off-on < 200`。`vm.$el` 保留，只用于取 DOM 节点。
- 两次派发串行：等首个响应 → 页面内按 `requestAnimationFrame` 确认文本已是 `12,346 页` → 等 90ms → 派发第二次。`requestSeq` 不会吞掉第二次响应。

**落点**

- `tests/e2e/dashboard/_results-payload.js:102`（队列）、`:119`（出队）、`:140–142`（`setOverviewQueue`）
- `tests/e2e/dashboard/results-kpi.spec.js:43–55`（换序经路由桩）、`:106–123`（observer）、`:135`（队列）、`:143–150`（串行派发）、`:160–163`（δ 与窗口断言）、`:108`（`vm.$el` 只取 DOM）

**修后可运行证据**

- 用例：`431/435 三卡顺序唯一权威＝服务端下发序列：客户端按到达顺序渲染、不重排`
- 用例：`441/450 真实值变化触发 150ms 高亮；窗口内连续更新只换值、不重启窗口`
- 稳定性复跑：`npx.cmd playwright test tests/e2e/dashboard/results-kpi.spec.js --grep "441/450" --repeat-each=5 --workers=4 --reporter=list` → `5 passed (31.2s)`。
- 4 个 spec 合并 gate → `47 passed (37.3s)`（见 §3）。

### 2.2 `1.2-13` 主题改走顶栏真实入口

**修前实际行为**

6 处测试直接写 `$vuetify.theme.dark = true/false`，绕开用户真实入口，也没有先读当前主题态。

**改法**

每个 spec 内新增局部 `ensureTheme(page, wantDark)`：先读 `data-testid="topbar-theme"` 的 `aria-pressed`，不一致才点击，再 `expect.poll` 到目标值。不假定初态（持久偏好可能是暗色），零产品改动；`theme.spec.js` 未动。

**落点**

- `tests/e2e/waterfall/waterfall.spec.js:9–13`（helper）、`:256/:259`（两次调用）
- `tests/e2e/dashboard/dashboard-shell.spec.js:13–17`（helper）、`:186/:210`（两次调用）
- `tests/e2e/review-workbench-failure.spec.js:12–16`（helper）、`:76/:81`（两次调用）

**修后可运行证据**

- 用例：`B05-R5 视觉基线：多列原始比例＋8px 间距＋4px 圆角＋gainsboro 卡底＋遮罩按主题分支取原件值（计算样式）`
- 用例：`251 S04 视觉走 tokens…cssVars 与 tokens.json 一致，不另起配色体系`
- 用例：`493/514 明暗成对（UI）：dark 主题下卡片底/文字成对适配，白底白字不复现`
- 复跑命令：`rg -n "\$vuetify\.theme\.dark"` 在三个 spec 中 0 命中（`theme.spec.js` 不在本次 6 处范围，未改）。

### 2.3 `4-1` `proxyAgents` 补 LRU

**修前实际行为**

`proxyAgents` 是进程级 `Map`，命中只读、从不删除；不同 egress 标识只增不减，进程生命周期内无上界。

**改法**

- `K_CAP = LIMITS.PORT_CANDIDATES.length + 4`（`+4` 为方案 §3.10 的 `[选择]`，照抄，不自创常数）。
- 命中：`delete` 后 `set` 续期（Map 插入序即最近使用序）。
- 新键插入后若 `size > K_CAP`：取最早键、`delete`、`evicted.close?.()`（`close` 而非 `destroy`，等在途请求完成）。
- 当前无 proxy 生产线路，端口 Agent 不会被淘汰；`proxyAgents` 仍是方案 §2.1 S-01 登记的唯一持有者，无新增模块级状态。

**落点**

- `src/server/platform/http-get.js:20`（`LIMITS` 导入）、`:22–23`（`K_CAP`）、`:24–45`（LRU）、`:42`（`close?.()`）

**修后可运行证据**

命令：内联 Node 脚本启动 13 个本地 TCP 代理桩（13 个不同 egress 标识），每个桩统计 TCP 连接数；填满后再各访问最早键与最新键一次。

```text
{"afterFill":"1,1,1,1,1,1,1,1,1,1,1,1,1","firstAfter":2,"lastAfter":1}
```

解读：13 个键各建 1 条连接；最早键被淘汰后再次访问建立第 2 条连接（`firstAfter=2`），最新键仍复用原连接（`lastAfter=1`）。若没有 LRU，最早键会保持 1。

### 2.4 `4-6` `gateHistory` 补上限

**修前实际行为**

`gateHistory` 每次 `pause`／`resume` 都 `push`，没有上限；同一规则的两处 push 各自实现。

**改法**

新增模块常量 `MAX_HISTORY = 200` 与工厂内唯一 `record(action, reason)`：`push` 后超限 `shift()`。`gate.pause`／`gate.resume` 只调用 `record`，不再各写一次 push。`pauses` 只按方案 §2.1 S-06 补登记，行为未改。

**落点**

- `src/server/library/path-config.js:7–8`（`MAX_HISTORY`）、`:32–35`（`record`＋`shift`）、`:37–38`（`pause`／`resume` 调用）

**修后可运行证据**

命令：内联 Node 脚本构造 `createPathConfig`，执行 250 次 `pause` ＋ 250 次 `resume`（共 500 条历史）。

```text
{"pushed":500,"length":200,"first":{"action":"resume","reason":"r50"},"last":{"action":"resume","reason":"r249"}}
```

解读：500 条只保留最后 200 条，`first` 已从首条 `pause r0` 前移到 `resume r50`，证明 `shift()` 生效；`last` 是 `resume r249`。

## 3. gate 原样输出

### 3.1 `node --test`

```text
ℹ tests 1024
ℹ suites 0
ℹ pass 1023
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 18498.8739
```

### 3.2 四个 e2e spec

命令：

```text
npx.cmd playwright test tests/e2e/dashboard/results-kpi.spec.js tests/e2e/waterfall/waterfall.spec.js tests/e2e/dashboard/dashboard-shell.spec.js tests/e2e/review-workbench-failure.spec.js
```

末行：

```text
  47 passed (37.3s)
```

### 3.3 三条校验器

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS ZERO-READER keys=959
```

### 3.4 单文件体积

按钩子扩展名统计（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）：

```text
CODE_GT20000=0
```

裸命令 `Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }` 实得 `ALL_GT20000=2`，两件均为既有未跟踪数据表（`src/server/pinyin-table.json` 266981 B、`src/server/tag-cn.json` 388749 B）；PLAYBOOK §工具硬约束已登记「数据 JSON 不计入 `CODE_COUNT`」，不在本批写入范围。

## 4. 错位与偏差

- **落点错位：无。** 方案 §3.2.1／§3.2.5／§3.10／§2.1 的行号与施工前实读一致（`results-kpi.spec.js:40–56/:96–139/:103`、`waterfall.spec.js:251/:256`、`dashboard-shell.spec.js:179/:203`、`review-workbench-failure.spec.js:69/:74`、`http-get.js:18/:19/:21`、`path-config.js:27/:28/:30/:31`）。
- **偏差 1（`1.2-9` 90ms 等待的位置）**：方案 §3.2.1 字面写 Node 侧 `await page.waitForTimeout(90)`。4 worker 首跑实测 δ=158.8ms（超 `<150` 上界，见下），Node 往返抖动把 δ 推过窗口。改为在同一个 `page.evaluate` 内按帧确认 `12,346 页` 已渲染、页面内等 90ms、再派发 `visibilitychange`；串行顺序、δ 下界/上界断言与页面侧只派发事件的口径不变。改后 `--repeat-each=5 --workers=4` 为 `5 passed`，4 个 spec 合并跑 `47 passed`。
- **偏差 2（`waterfall.spec.js` 字节余量）**：该文件施工前 19939 B，加入 `ensureTheme` 后一度 20109 B；删去本批刚加的 helper 注释后为 **19995 B**（≤20000 B）。未压缩既有代码、未改钩子阈值；后续若需在此文件加行，应先按功能边界拆分。
- **偏差 3（e2e teardown）**：本机 Playwright `webServer` 子进程在 teardown 时不退出，测试全部报 `ok` 后 runner 仍挂起。处理方式：确认 47 条 `ok` 后仅停止测试用 webServer 进程，让 runner 打印末行；未改 `playwright.config.js`、未改产品/测试代码。
- **基线红：无。** 改动前 `results-kpi.spec.js` 单文件跑得 `11 passed`；首次 4-worker 的 `δ=158.8` 是本次新断言暴露的时序问题，不是既有基线红，已按偏差 1 修正后复跑通过。

## 5. 五项表态

1. **功能完整**：4 条全部落码，均有 `文件:行`＋命令/用例证据（§2、§3），无 seq 覆盖丢失。
2. **模块化**：只改既有职责文件；`LIMITS` 是平台常量、`record` 是 gate 内部函数，无新增模块/导出；无 `extends`；`proxyAgents`／`gateHistory` 仍是 S-01／S-07 登记持有者；`CODE_GT20000=0`。
3. **禁止补丁套补丁**：删除旧的直写 prop／直写 `$vuetify` 路径，未保留旁路或兼容层；LRU 与历史上限各只有一处权威实现。
4. **禁止给不存在的东西加判定**：`setOverviewQueue`、`ensureTheme`、`record`、`K_CAP` 均有实际调用方；无新增未使用公开面、无可达性外的回退分支。
5. **必须留下良好的修改空间**：主题入口收敛为每 spec 一个 helper，历史写入收敛为 `record` 一处，LRU 收敛在 `agentFor` 一处；同类事实不再分散在 6 处测试或 2 处 push。
