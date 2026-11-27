# B05 M5 整改 r5d2 — `main.js` 功能边界拆分

## 1. 结论

`src/server/main.js` 已从 **20620 B** 降到 **19289 B**，低于 19500 B 余量线。拆出的 `src/server/wiring/crawl-engine.js` 为 **2264 B**。搬迁不改变运行时行为：全量 `node --test` 仍为 1171/1170/0/1，端到端探针 `mode=after` 的两个 GET 均为 200。

本次只搬一个完整功能单元：抓取执行驱动（engine 实例 + 重扫单飞循环 + 进页提交包装）。`crawlQueue`、`crawlRepo`、`crawlRounds`、`crawlScheduler`、`crawlStartup` 均留在组合根。

## 2. 搬迁清单

### 2.1 原 `main.js` 行 → 新文件行

| 原 `src/server/main.js` | 内容 | 新 `src/server/wiring/crawl-engine.js` |
|---|---|---|
| 290—291 | engine 装配注释 | 5—6 |
| 292 | `const crawlEngine = createEngine({` | 18：`const engine = createEngine({` |
| 293—300 | engine 构造依赖（repository/rounds/scheduler/gates/admission/fetchRecords/authorization/accountsOf） | 19—26 |
| 301—306 | `pairs.cover`、`pairs.similarity` 的 `@B06` 未就位回执及闭合 | 27—32 |
| 308—310 | 重扫单飞语义注释 | 34—36 |
| 311—332 | `rescanRuns`（`running`/`pending`/`pump`） | 37—58 |
| 334—341 | `rescanQueue.submit` → `crawlQueue.submit` + `pump` | 60—67 |
| 新增 | 单元出口 | 69：`return { engine, rescanQueue, pump: rescanRuns.pump };` |
| 原 import 36—38 | `createEngine`/`createGates`/`createAdmission` | 1—3 |

### 2.2 `main.js` 接线

| 现 `src/server/main.js` | 内容 |
|---|---|
| 38 | 新增 `import { createCrawlEngineWiring } from './wiring/crawl-engine.js';` |
| 288—300 | 组合根只调用 `createCrawlEngineWiring({...})`，注入既有 `recordFetcher`、`authorization`、`repo` 读取面 |
| 313 | `crawlQueue: crawlWiring.rescanQueue` 交给 `services` |
| 354—355、358—359 | 启动链改为 `crawlWiring.engine.runTasks()` 与 `crawlWiring.pump()` |

原局部名 `crawlEngine`、`rescanRuns`、`rescanQueue` 在 `main.js` 内已无残留引用；三个迁移 import 已删。

### 2.3 对派单签名的两处必要补全（均不改变行为）

1. `createCrawlEngineWiring` 增加 `crawlQueue` 入参。原 `rescanQueue.submit` 必须调用 `crawlQueue.submit(artistId)`；该队列按派单要求留在 `main.js`，因此只能作为注入依赖传入，不能在单元内重建第二份队列。
2. 返回值除 `engine`、`rescanQueue` 外增加 `pump`。原启动链两处调用 `rescanRuns.pump()`，而启动恢复必须能在没有新 `submit` 时主动唤醒执行循环；若丢掉该出口会改变启动行为。`rescanQueue` 的形状保持原样（仅 `submit`），`pump` 由组合根显式调用。

## 3. 判据实测

### 3.1 文件体积

命令：

```powershell
$a=(Get-Item 'src/server/main.js').Length
$b=(Get-Item 'src/server/wiring/crawl-engine.js').Length
"main.js=$a"; "crawl-engine.js=$b"
```

实际输出：

```text
main.js=19289
crawl-engine.js=2264
SIZE=PASS
```

取值为各自上限：`main.js` 19289 ≤ 19500；`crawl-engine.js` 2264 ≤ 8000。

### 3.2 `src,tests` 超 20000 B

钩子覆盖的代码扩展名（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html`）实测：

```text
CODE_COUNT=0
```

按 `AGENTS.md` §6 的**全文件**字面命令实测：

```text
COUNT=2
D:\program files\tools\codeg-YDP\src\server\pinyin-table.json 266981
D:\program files\tools\codeg-YDP\src\server\tag-cn.json       388749
```

这两个文件均为 **2026-11-19 已登记数据资产**（commit `ef53221`），本轮未改动、未压缩、未改阈值，也不受 `.git/hooks/pre-commit` 的代码扩展名清单约束。若验收把“所有扩展名”都计入，则此项仍有 2 个既有数据文件超限；若按代码文件钩子口径，则 `CODE_COUNT=0`。本轮允许写面不含这两个文件，未越权处理。

### 3.3 全量测试

命令：

```powershell
node --test
```

末段实际输出：

```text
tests 1171
suites 0
pass 1170
fail 0
cancelled 0
skipped 1
todo 0
duration_ms 24111.9241
```

搬家前后同数：1171 tests / 1170 pass / 0 fail / 1 skip。

### 3.4 端到端探针

命令：

```powershell
node artifacts/B05/m5/build/probe-r5d1.mjs
```

实际输出（关键段）：

```text
mode=after  spawn: node src/server/main.js  port=1685
[server] R275 访问地址: http://127.0.0.1:1685/

GET /api/waterfall/similarity/round?artistId=1 -> 200 OK
body: {"roundId":1,"artistId":1,"status":"completed","completedAt":1795199290438,"completedSeq":1,"reordered":false,"clusters":[]}

GET /api/waterfall/similarity/rounds?artistId=1&afterCompletedSeq=0 -> 200 OK
body: {"rounds":[{"roundId":1,"artistId":1,"status":"completed","completedAt":1795199290438,"completedSeq":1,"reordered":false,"clusters":[]}],"nextCompletedSeq":1}

PROBE RESULT (after): PASS
```

### 3.5 零读者检查

命令：

```powershell
node tools/verify-readers.mjs
```

实际输出（末行与 engine 相关行）：

```text
TEST_ONLY  createEngine.executeTask  (src/server/crawl/engine.js:227)  src=0 tests=39
PASS ZERO-READER keys=1100
```

判定：

- `createEngine.runTasks` 已不再出现在 `TEST_ONLY` 列表：`main.js:354/358` 经 `crawlWiring.engine.runTasks()` 进入生产启动链。
- `createEngine.executeTask` 仍被静态扫描标为 `TEST_ONLY`。原因是 `engine.js:217` 以裸局部函数 `await executeTask(task)` 调用，工具只看到导出对象上的方法名、看不到该内部调用；它不是“engine 未接进生产”的证据。如实登记，不伪造成已消除。
- 本次删掉 `main.js` 的三个迁移 import 后，`PASS ZERO-READER` 仍成立，未出现新的零读者键。

### 3.6 补充结构校验

```text
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B05
WHITESPACE=PASS
```

`verify-batch-table B05` 附带统计：未实现 41 / 已实现 66 / 待依赖 15 / 待填 30 / 不涉及 1。

## 4. 五项自证

### 4.1 功能完整

本轮是结构整改，不新增、不删除 seq。原有 30 个 M5 seq 的用例与实现均未改；可运行证据保持为全量 `node --test` 1170 pass / 0 fail，以及探针两个 GET 200。没有丢 seq 覆盖，没有改业务分支。

### 4.2 模块化

**移走“抓取执行驱动”后，哪些输出一起失效：**

- `createCrawlEngineWiring` 返回的唯一 engine 实例失效，启动链的 `runTasks()` 无对象可调；
- 重扫单飞循环失效，`pump()` 不再存在，启动恢复与进页提交后的唤醒都停止；
- `rescanQueue.submit()` 失效，`POST /api/crawl/rescan` 经 `services.crawlQueue` 的提交与后续执行触发一起消失。

这三项共灭，且仅这三项共灭；`crawlQueue` 自身的入队、`crawlRepo` 持久化、`crawlRounds` 轮次、`crawlScheduler` 调度与 `crawlStartup` 登记仍独立可用，故留在组合根。该单元只归属“抓取执行驱动”一个问题，符合单一职责。

依赖方向为 `main.js → wiring/crawl-engine.js → crawl/engine.js + crawl/gates.js + platform/works/admission.js`，单向；消费方只使用导出函数与注入接口。新代码无 `extends`。`running`/`pending` 是函数实例内闭包状态，不是模块级共享状态，未新增全局状态持有者。

### 4.3 禁止补丁套补丁

原三段实现已从 `main.js` 删除，不是旁路覆写、兼容层或第二份实现；同一“抓取执行驱动”只有 `wiring/crawl-engine.js` 一个权威实现。组合根只保留装配与调用。

### 4.4 禁止给不存在的东西加判定、校验

新文件只导出 `createCrawlEngineWiring`；返回的 `engine`、`rescanQueue`、`pump` 都有真实生产调用方（启动链、`services.crawlQueue`）。未新增无读者公开面、不可达分支或“以后可能”回退。`verify-readers` 末行 `PASS ZERO-READER`。

### 4.5 必须留下良好的修改空间

拆分边界是功能边界，不是按字节硬裁：engine 装配、单飞唤醒、提交包装整体移动，注释随代码移动，`main.js` 不再保留空壳或重复事实。后续改抓取执行驱动只需改 `wiring/crawl-engine.js`；改依赖注入仍只在 `main.js:288—300` 一处。`main.js` 19289 B、新文件 2264 B，均在 20 KB 内，为后续小改动留出余量。
