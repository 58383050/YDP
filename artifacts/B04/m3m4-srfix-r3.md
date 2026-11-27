# B04 · M3+M4 整改 r3 —— 关闭施工一审 r1 的 3 条阻断

判据 = 项目最高要求（AGENTS.md，五项原文）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。**单文件上限 20 KB**（`.git/hooks/pre-commit` `LIMIT=20000`），超限只能按功能边界拆分；禁止压缩、代码生成绕过、`--no-verify`、上调阈值。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：`artifacts/B04/m3m4-fix-review-r1.md`（`FINAL: FAIL/3`，E01/E02/E03）。本轮只做这 3 条，未回退、未 `git stash`、未 `git add/commit`、未改审核报告。

基线（改动前）：M3+M4 已完成；`node --test` fail=0；e2e `--workers=1` 149 passed；`>20000 B` count=0；四校验器 PASS。

---

## E01 · 「事件默认倒序」断言空转

### 阻断事实（一审复现）

`tests/e2e/dashboard/port-monitor.spec.js:135-151` 原为：

```js
if (eventCount > 1) { …比较相邻两行时间… } else { 断言空态 }
```

真实服务 8 个候选口 `events` 恒为 0（`port_observation` 无行），所以 `else` 分支永远命中，**倒序比较从未执行**。

### 改前实跑（真实服务，本次复测）

`node artifacts/B04/evidence/m3m4-srfix-r3-probe.mjs`（独立进程 + 独立 `R275_DATA_DIR`，读 `/api/dashboard/ports` 与 sqlite）：

```
E01 真实服务 ports=8 eventsPerPort=[7911:0,7912:0,7913:0,7914:0,7915:0,7916:0,7917:0,7918:0] totalEvents=0
E01 原 if (eventCount > 1) 分支可执行？ 否（比较从未执行）
E01 port_observation 行数=0
```

证据：`artifacts/B04/evidence/m3m4-srfix-r3-probe.txt`（EXIT=0）。结论：真实服务路径不可能承载该义务，`if` 兜底等价于不验。

### 改法

**(1) 义务搬到注入同形载荷的 spec（唯一夹具，未新建第二套）**

`tests/e2e/dashboard/port-card-states.spec.js:68` 新增：

```js
test('221/233 事件默认倒序：相邻两行时间后者不得晚于前者（注入 2 条同形事件，不设空态兜底）', async ({ page }) => {
  const five = card(page, 7917);
  await five.getByTestId('port-card-head-7917').click();
  const rows = five.getByTestId('port-card-detail').getByTestId('port-card-detail-event');
  await expect(rows).toHaveCount(2);          // 硬断言条数：无事件即失败，不得退化为「断言空态」
  …times[i] = HH:MM:SS → 秒…
  expect(times[0], '首行必须严格晚于次行').toBeGreaterThan(times[1]);
  for (let i = 1; i < times.length; i += 1) expect(times[i]).toBeLessThanOrEqual(times[i - 1]);
});
```

- 事件来源：`tests/e2e/dashboard/_port-payload.js:66-73` 的 7917（既有夹具，`port-card-states.spec.js` 早已注入；`events` 两条：`NOW-20000` ok／`NOW-40000` 5xx），形状与 `src/server/crawl/port-observer-query.js` `buildPortView` 输出同形（该文件首行注释即声明此对齐）。**未新建夹具。**
- 无 `if` 兜底、无 `else`、无空态替代；`toHaveCount(2)` 保证「≥2 条事件真的渲染」。
- 严格递减而非仅「不晚于」：两条时间必须不同，否则「后者不晚于前者」对相等值仍空转。

**(2) 真实服务 spec 只保留不依赖观测行的结构义务**

`tests/e2e/dashboard/port-monitor.spec.js:123` 用例改名 `221/233 详情（真实服务）：详情在场＋本次运行口径＋事件容器内部滚动＋类别筛选控件齐备`，删除整段 `if/else`，改为可无条件执行的断言：

- `:126-127` 详情在场、`:129` 「本次运行」口径在场；
- `:131-138` 事件容器 `overflow-y: auto` + `max-height: 240px`（容器内部滚动）；
- `:140-143` 筛选控件在场且选项集 `['', 'ok', '4xx', '5xx', '429', 'network_error']` 逐值相等。

`:144-147` 写明义务段归属：倒序 → `port-card-states.spec.js`（注入载荷）；「筛选只改呈现」→ 同文件 `215/220/241`。**未两边各写一半**：真实服务侧不含任何倒序断言，注入侧不含真实服务结构断言。

### 改后实跑

`node node_modules/@playwright/test/cli.js test tests/e2e/dashboard/port-card-states.spec.js tests/e2e/dashboard/port-monitor.spec.js --workers=1`（PowerShell）：

```
ok  7 … port-card-states.spec.js:68:1 › 221/233 事件默认倒序：…（注入 2 条同形事件，不设空态兜底） (490ms)
ok 16 … port-monitor.spec.js:123:1 › 221/233 详情（真实服务）：详情在场＋本次运行口径＋事件容器内部滚动＋类别筛选控件齐备 (515ms)
18 passed (12.0s)   EXIT=0
```

证据：`artifacts/B04/evidence/m3m4-srfix-r3-e2e-target.txt`。

### 反例自证（故意把两条事件时间改成升序 → 用例必须失败）

把 `_port-payload.js` 7917 两条事件的 `ts` 互换（`NOW-40000` 在前、`NOW-20000` 在后，数组顺序不变），单跑该用例：

```
x  1 … port-card-states.spec.js:68:1 › 221/233 事件默认倒序…
Error: 首行必须严格晚于次行
expect(received).toBeGreaterThan(expected)
Expected: > 22380
Received:   22360
    at tests/e2e/dashboard/port-card-states.spec.js:85:34
1 failed   EXIT=1
```

- `22360` / `22380` = 渲染出的两行 `HH:MM:SS` 换算秒（06:12:40 / 06:13:00），证明比较**用的是真实渲染文本**、且真的执行了。
- 证据：`artifacts/B04/evidence/m3m4-srfix-r3-counterexample.txt`。
- 验证后已还原（`_port-payload.js:69-72` 恢复 `NOW-20000` 在前），还原后复跑 18 passed（见上）；还原前后 sha256 一致（`b9def1a8…430a21`，对临时备份 `_port-payload.bak.js` 比对），不是「看起来改回来了」。

**状态：已关闭。**

---

## E02 · seq 282「退出再启动程序」无跨进程证据

### 阻断事实

282（`G_CURRENT_EFFECTIVE_CLEAN.json:1964-1972`，G-CAND-296 / S04-PG17=A）要求「刷新网页／重新载入界面**或退出再启动程序**，依然恢复用户上次保存的分栏比例」。原证据只有同进程切页/重开（e2e）＋`ui_pref` 跨 reader（integration），被判「已关闭」属越权。

### 改法（方案 A：补真跨进程证据）

新增 `tests/integration/crawl/ui-prefs-restart.test.js`（4771 B，唯一用例 `:65`）：

1. `mkdtemp` 独立 `R275_DATA_DIR`，`listenFree` 取两个空闲端口（`tests/integration/_listen.js`，含 WHATWG bad-port 守卫）。
2. 第一个进程：`spawn(process.execPath, [src/server/main.js], { env: { R275_DATA_DIR, R275_PORT, R275_LIBRARY_ROOT } })`，轮询 `/api/health`（≤30s）→ `GET /api/ui-prefs/task_split_ratio` 得 `null`（对照：未设置）→ `PUT 0.42` → `GET 0.42` → `SIGTERM` 结束（5s 后 `SIGKILL` 兜底）。
3. 断言进程真的结束：`first.child.exitCode != null || first.child.signalCode != null`（POSIX 下 SIGTERM 令 `exitCode=null`、`signalCode='SIGTERM'`，故两者取或）——**排除 `page.reload()` 式冒充**。
4. 第二个进程：同一 `R275_DATA_DIR`、新端口 → `GET` 仍为 `0.42`；并断言 `second.child.pid !== firstPid`。

换端口不换数据目录：Windows 同端口立即重绑可能 `EADDRINUSE`，而本义务的变量是「程序重启后从同一持久化位置恢复」，不是端口号。

### 实跑

```
✔ 282 退出再启动程序：分栏比例跨进程恢复（同一 data dir，两次独立进程） (2506.1904ms)
```

证据：`artifacts/B04/evidence/m3m4-srfix-r3-node.txt:146`（全量 `node --test`，fail=0）。2.5s 的耗时本身即两次真实进程启动＋健康检查，非同进程假证。

### 连带记录层修正（允许项，仅 `fill.json`）

`artifacts/B04/fill.json` seq 282：

- `ev` 原指 `tests/integration/crawl/task-routes.test.js:151`（该行是**事件时间线**断言，指错），改为：
  - 新增 `tests/integration/crawl/ui-prefs-restart.test.js:65`「282 退出再启动程序：分栏比例跨进程恢复（同一 data dir，两次独立进程）」；
  - 保留并改指 `tests/integration/crawl/task-routes.test.js:214`「282 GET/PUT /api/ui-prefs/task_split_ratio：跨 reader 持久化；页码不入 ui_pref（SUP-09/10）」（跨 reader 证据本身有效，只是行号指错）。
- `plan`：「——重启用例断言」→「——重启由独立进程用例断言（ui-prefs-restart.test.js）」，不再让读者以为重启靠 e2e 刷新覆盖。
- 重跑 `node tools/export-batch-table.mjs B04` → `B04：315 条，已判定 315，未判定 0 → artifacts/B04/rule-table.md`；`rule-table.md:109`（seq 282）已含新指针；`node tools/verify-batch-table.mjs B04` 末行 `PASS BATCH-TABLE B04`。

**状态：已关闭（方案 A）。** 未保留任何「已关闭但仅加备注」的写法。

---

## E03 · `_task-payload.js` 死导出

### 阻断事实

`tests/e2e/dashboard/_task-payload.js:150` `export const FIXTURE = { NOW, HOUR };` 零消费者。

### 改法

删除该行（文件现 148 行，末行为 `}`）。`NOW`（`:5`）与 `HOUR`（`:6`）在同文件内仍被 `:13/:14/:27/:45-48/:55/:92/:97` 使用，删除导出未产生新的死代码；未改名复活、未加「以后可能」。

### 机检盲区（如实登记）

`tools/verify-readers.mjs:253-254` 的产出面为 `walkFiles(path.join(ROOT, 'src'), ['.js'])`——**只扫 `src/**/*.js`**。tests 侧的死导出进不了 `ZERO_READER`，本轮该条只能靠人工核对（全仓 `grep -rn "FIXTURE" src tests tools` 现为 0 命中）。按用户指令**本次不改校验器**，盲区留作后续批次议题。

**状态：已关闭。**

---

## 全量复跑（本轮收尾）

| 项 | 命令 | 结果 | 证据 |
|---|---|---|---|
| 单元＋集成 | `node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | `tests 722 / pass 721 / fail 0 / cancelled 0 / skipped 1 / todo 0`，EXIT=0 | `evidence/m3m4-srfix-r3-node.txt` |
| 端到端 | `node node_modules/@playwright/test/cli.js test --workers=1` | `150 passed (2.2m)`，EXIT=0 | `evidence/m3m4-srfix-r3-e2e.txt` |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File \| ? Length -gt 20000` | `count=0` | 本轮终端输出（见下「体积」） |
| 校验器 | `verify-batch-plan` / `verify-schedule` / `verify-batch-table B04` / `verify-readers` | `PASS V1–V7` / `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` / `PASS BATCH-TABLE B04`（已实现 98 / 未实现 214 / 待依赖 3）/ `PASS ZERO-READER keys=798`，四者 EXIT=0 | `evidence/m3m4-srfix-r3-gate.txt` |
| 表格重生成 | `node tools/export-batch-table.mjs B04` | `315 条，已判定 315，未判定 0`，EXIT=0 | 同上 |

体积机检实际输出：

```
SIZE>20000 count=0
```

本轮涉及文件体积：`port-card-states.spec.js` 8100 B、`port-monitor.spec.js` 9979 B、`_task-payload.js` 7494 B、`ui-prefs-restart.test.js` 4771 B，均远低于 20000 B。

### 计数口径说明（避免与上一轮 812 误对）

本轮 `node --test` 报 `tests 722`。静态核对：`tests/unit`＋`tests/integration` 共 113 个 `*.test.js`，`test(` 声明总数 = **722**，与运行数逐一对齐；`fail=0` 说明无文件加载失败被吞。上一轮 `m3m4-srfix-r2-node.txt` 记 812，其文件内 `✔` 行 811 条但**唯一用例名仅 719 个**——该文件是多轮追加产物，含重复段，812 不是单次完整运行的计数。本轮证据为单次运行、一次写入，不追加。

## 环境噪音（非产品缺陷，如实登记）

1. Git Bash 下 Playwright `webServer` 起 `node` 时 PATH 解析异常 → 一律在 PowerShell 中执行 e2e，命令用 `node node_modules/@playwright/test/cli.js test`（`npx playwright` 在 PowerShell 受执行策略限制）。
2. 默认并发（7 worker）跑全量 e2e 会 `FATAL ERROR: Zone Allocation failed - process out of memory`（EXIT=134）并残留 15199 监听进程 → 固定 `--workers=1`，跑前确认 `Get-NetTCPConnection -LocalPort 15199` 为空闲。
3. 只读沙箱下偶发 `EPERM`（写入 `test-results/`）→ 非断言失败，重跑即过。
4. 探针脚本首次运行曾因 `listenFree()` 借出的 http server 未关闭而挂住事件循环（探针自身缺陷，非产品问题），已改为取端口后立即 `close`，并显式 `process.exit(0)`。

## 五项逐条表态

1. **功能完整**：E01 倒序义务现在在注入同形载荷的真实渲染路径上执行（`toHaveCount(2)` ＋ 严格递减，反例证明会红）；E02 由两次独立进程取证（同一 data dir，重启后 `0.42` 仍在）；E03 死导出已删。三条均有 `文件:行` ＋ 实跑输出。**满足。**
2. **模块化**：改动只落在测试与夹具（4 个文件，最大 9979 B），未新增源文件、未新增层；`count=0`。**满足。**
3. **禁止补丁套补丁**：未加旁路/兼容层；E01 是删掉空转分支并把义务放到能执行的唯一夹具上，E02 是新增独立用例而非在既有断言上贴「也算重启」，E03 是删除而非改名保留。同一义务只有一处权威断言（真实服务侧只留结构义务并注明归属）。**满足。**
4. **禁止给不存在的东西加判定**：删除了永不执行的 `if (eventCount > 1)` 分支与零消费者导出；未新增无调用方公开面（新用例是测试，不是产品导出）；`verify-readers` 盲区如实登记而非加空校验。**满足。**
5. **良好修改空间**：E01 两侧职责切分清楚（真实服务＝结构，注入＝时序），E02 独立文件自足可删可改，E02 的账目修正只动 1 行 `ev`/`plan`（`fill.json` 保持 1 空格缩进，diff 不含整文件重写），`rule-table.md` 由工具重生成未手改。**满足。**

M3M4 SR-FIX R3 DONE closed=3/3 tests=722 fail=0 e2e=150 size=0
