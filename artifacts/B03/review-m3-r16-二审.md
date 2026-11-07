结论：FAIL

DECISION: FAIL
ISSUES: SR-M3-R16-B01—B04（第 4 项；三处返回字段与一组嵌套返回字段漏报）。
REQUIRED_CHANGES: 在既有职责内收窄无读者的返回字段，并据实际字节重建候选及消费表；不补造消费者，不改已登记保留键，不回退 B16—B24。
EVIDENCE: 本轮独立镜像、三向字节、四条实跑、AST 五表、按接收者区分的静态核查与内存读取探针，详见下文。
NOTES: 四条命令全绿不能消除第 4 项阻断。非阻断只登记，本席未整改、未集成、未提交。

## 审核绑定与边界

- 对象：`artifacts/B03/candidates/m03-plan.c3ec2d00.md`；候选层 `m03-plan.*` 实测仅 1 份。
- 自算 SHA256：`c3ec2d00b471aedbb12c708ee25f36690502c9ac8f7c0d19b37fe5a8de546509`；335221 B；UTF-8 无 BOM，LF。
- HEAD：`a74f6b3de3b9fa1ca055675714bb27dc909e659a`；独立镜像：`D:/tmp/b03r16-sr-01`。
- 本席新建镜像，以 `git ls-files -z` 复制 459 个跟踪文件，排除仓库 `dist/`，抽块前镜像无 dist；按候选 §4 写入 35 文件，LF、无 BOM。仅复用现有 node_modules 的目录联接，未安装依赖。
- 只读审核：未改仓库 src/tests、候选、既有报告、规则账、工具与原件；仓库唯一交付写入为本报告。没有创建子代理或其他会话。
- 一审报告可读作问题索引；结论、计数、源码位置与测试均由本席重新取得。
- 使用 `stop-that-shit review` 的只读指导（`C:/Users/24964/.codex/plugins/cache/stop-that-shit/stop-that-shit/0.2.5/skills/stop-that-shit/SKILL.md`），未声称 Hook 强制拦截。
- 开工 `git status --porcelain -- src tests`：空输出，exit 0。

## 阻断与复现

以下源码位置均指候选抽取后的镜像文件；仓库 HEAD 尚无部分 M3 文件。括号中同时给候选代码块行号，便于只读定位。四项均属于本候选相对 HEAD 引入的面，不把 r16“零代码轮”当作整个 M3 公开面豁免。

### SR-M3-R16-B01：`httpGet.body` 没有结果读者，消费表用其他对象的 body 冒充

位置：`src/server/platform/http-get.js:22`、`:37`、`:47`（候选 §4 对应 :1083/:1098/:1108）；候选消费声明 `artifacts/B03/candidates/m03-plan.c3ec2d00.md:5390`。

现象：三个返回分支都公开 body。真实产品接收者为 probe-runner 的 obs，再传 classifyObservation；这两层均不读取 body。全语料 `.body`/`{body}` 命中来自 HTTP 请求体、API 测试辅助 call 的返回、原生 Response.body 或 fakePlatform 的输入回复对象，均不是 httpGet 的返回对象。`probe-verdict.test.js:159` 还明确守卫分类器不得读取 `obs.body`。候选第 5390 行把 `httpGet ... /body` 混入“HTTP 响应体→测试 r.body.* 与 SourceButtons 呈现”，接收者归因错误。

违反：第 4 项“**不放无调用方的公开面**”；同名字段不能代替该返回值的读者。

复现（PowerShell，在镜像中）：

```powershell
Set-Location -LiteralPath 'D:/tmp/b03r16-sr-01'
node _sr/scan.mjs
node --import ./_sr/trace.mjs --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
node _sr/summarize-reads.mjs
```

读取探针仅通过 Node `registerHooks` 在内存中将指定返回属性换为等价可枚举 getter，记录读取；未写源码字节，也未增加产品/测试消费者。全量 277 测试仍通过。原始汇总：

```text
platform/http-get.js:40.body made=22 read=0 serial=0
platform/http-get.js:29.body made=4 read=0 serial=0
277 passed / fail 0 / EXIT=0
```

分支 :15 的 body 同样经静态全调用链确认无读者；该分支未被上述运行探针实际走到，不冒记其运行计数。B19 要求的响应体读取完成/失败边界仍须保留；收窄输出字段不等于删除 `res.text()` 或提前清理超时。

### SR-M3-R16-B02：`deliverResult.faults` 返回副本无读者

位置：`src/server/account-health/probe-runner.js:60`（候选 :683）；候选消费声明 :5390。

现象：局部 faults 在 :56 已经经 repo.putFaultState 持久化，:60 又公开到返回对象；runProbe 原样转交。所有当前接收者只消费 voided、record、skipped。`runner.test.js:193` 的 `a.faults/b.faults` 来自 :191/:192 的 `readerA/readerB.getFaultState()`，不是 deliverResult/runProbe；不能算成返回字段 faults 的消费者。API 的 faults 返回和 Vue 的 health.faults 也来自仓储重新读取。

违反：第 4 项；候选“deliverResult/runProbe 各键有间接消费”的笼统结论漏掉了这一键。

同一复现命令的输出：

```text
account-health/probe-runner.js:60.faults made=35 read=0 serial=0
277 passed / fail 0 / EXIT=0
```

应在 deliverResult 的既有返回职责收窄该键；保留局部 faults、:56 落库、:59 发布，以及故障查询端点和共享故障 ID。不得为保留该键补测试读者。

### SR-M3-R16-B03：新增面板字段 `health.lastVerdict` 仅被出站序列化，没有接收方读取

位置：`src/server/artist-panel/query.js:47`（候选 :1504）。

现象：从 `rec.plan.lastVerdict` 读取、复制到账号 `health.lastVerdict`。现有前端经 web/main.js:28 提取 accounts，SourceButtons.vue:119/:126 仅读 health.faults / health.state；没有读取 health.lastVerdict 的产品代码或测试。对 plan.lastVerdict 的单测与持久化读回证明的是原字段，不是投影副本。HEAD query.js 无 health 投影，此键不是获准保留的 M2 三键之一。

违反：第 4 项；不能用 JSON.stringify 出站写包充当接收方消费。

复现：

```powershell
Set-Location -LiteralPath 'D:/tmp/b03r16-sr-01'
node --import ./_sr/trace.mjs _sr/panel-read.mjs
node _sr/summarize-reads.mjs
rg -n 'lastVerdict|\.health\b' src tests
```

`panel-read.mjs` 使用既有 startM3Env/seedSevenStates 和真实本地 GET /api/artist-panel；不读该字段。输出及 getter 归因：

```text
panel HTTP 200
artist-panel/query.js:45.lastVerdict made=7 read=7 serial=7 nonSerialization=0
```

静态全语料读取点也没有该投影的读者。应只收窄该投影键；原持久计划中的 lastVerdict 及其决策/读回用途必须保留。

### SR-M3-R16-B04：`decideAction.event.at/version` 两个嵌套返回键无读者

位置：`src/server/account-health/human-actions.js:19`、`:34`（候选 :426/:441）。

现象：event 的存在有直接单测消费，但实测只读 `d.event.action`（human-actions.test.js:34/:84）；:77 是对 noop 路径 event 为 undefined 的断言。event.at 与 event.version 全语料零读取。持久人工动作由 routes→repo.commitHumanAction 另行取 action/at，状态版本来自 next.version；repository.js:147 的 event.at 属 addAction 的另一个实参对象，不能冒充 decideAction.event 的读者。

违反：第 4 项；“event 对象有读者”不能推导“每个嵌套键均有读者”。

复现：

```powershell
Set-Location -LiteralPath 'D:/tmp/b03r16-sr-01'
node --import ./_sr/trace-event.mjs --test tests/unit/account-health/human-actions.test.js
node _sr/summarize-reads.mjs
```

原始计数：

```text
account-health/human-actions.js:19.at made=6 read=0 serial=0
account-health/human-actions.js:19.version made=6 read=0 serial=0
account-health/human-actions.js:34.at made=2 read=0 serial=0
account-health/human-actions.js:34.version made=2 read=0 serial=0
23 passed / fail 0 / EXIT=0
```

应在该函数的既有返回职责收窄两键；不删除 next.version、停用计划锚点、applyProbeResult.audit 的真实审计字段，不补造读取方。

## 三向字节与 HEAD 改动面

抽块规则：限定 §4，按 `### <路径>` 后围栏起点到闭栏行首取 UTF-8 原始字节（含最后 LF）；限定 §3 解析 35 行表。每行同时以 Buffer.equals、长度、完整 SHA256 比较。

```text
TABLE_ROWS=35 BLOCKS=35 EXTRA_BLOCKS=0
MATCH=35/35
TOTAL_TABLE=195946 TOTAL_BLOCK=195946 TOTAL_DISK=195946
CR=0 BOM=0
```

| # | 文件 | 字节 表/块/盘 | 完整 SHA256（三者相同） | HEAD→镜像 |
|---:|---|---|---|---|
| 1 | src/server/account-health/faults.js | 4480/4480/4480 | 2c6d4e3a3b9d9dfcc5c83306731d12c80b420da6a665efb8ed3098ed8628bd30 | 新增 |
| 2 | src/server/account-health/human-actions.js | 5746/5746/5746 | 03da2da75486909139dc377e46e843ba40d2418dd3e9b39d82fea1937a12efe1 | 新增 |
| 3 | src/server/account-health/probe-plan.js | 4752/4752/4752 | c14b2f4b50c062af2394cf00ccb1a80814760b05259e8dfba0231896e51aafb6 | 新增 |
| 4 | src/server/account-health/probe-runner.js | 6673/6673/6673 | 94829b1fe419b538def69fb66205001643c1c33cc1c2c24154d2e435e7040b27 | 新增 |
| 5 | src/server/account-health/probe-verdict.js | 2982/2982/2982 | 1faacf50feec40aaaa9816339cae82b3755d8de1aa812b3e88fbcf0e4fcf6527 | 新增 |
| 6 | src/server/account-health/repository.js | 6658/6658/6658 | 15eda3ebc24d977a9df1f6393818526058dd52289d4d474a754dd745174b2ed4 | 新增 |
| 7 | src/server/account-health/routes.js | 4315/4315/4315 | 3bf1db90fb314e110123ca9fd14aaf99762034d832e8a5e9f9e8d482fb6a4423 | 新增 |
| 8 | src/server/platform/http-get.js | 2770/2770/2770 | 31875afae87fd4166054699f7f215cad7052d87adeb4022ee2b5cda9d74364b8 | 新增 |
| 9 | src/server/platform/profile.js | 2796/2796/2796 | 6abf2d35f230ff22a2f4520c6510f45ba775ef97ff3b8f84c43c38ce1fab0bec | 新增 |
| 10 | src/server/platform/sessions.js | 475/475/475 | 11dbd53897531885ac199cc304b1be38d5cd24320efd7b02ac960686421c5dc4 | 新增 |
| 11 | src/server/artist-panel/stream.js | 1803/1803/1803 | 9d8c6cd43a9be19c13f19b0cc9d666df7ce5f7442482880ef16433c569bd7ea5 | 新增 |
| 12 | src/server/http.js | 4153/4153/4153 | 71b676c685d4d6e36aa1b5589a02bf7333b4dda8b13e3bc07565fb2968d44cf8 | 修改 |
| 13 | src/server/db/migrations/006_account_health_columns.sql | 2347/2347/2347 | 0190b2fa521bd7c9aeef617503402df0f01d55b4032428689704a12878dcdcb3 | 新增 |
| 14 | src/server/main.js | 2508/2508/2508 | f7841a7e508970c4786018585ef98f11ebcf78734083817dd45c112ccdab82b4 | 修改 |
| 15 | src/server/artist-panel/query.js | 3692/3692/3692 | 8846a59a5cb369c461dc0a26b990560fd8d8b2d0d98512cdab9315e0d28b6c89 | 修改 |
| 16 | src/server/artist-panel/routes.js | 1504/1504/1504 | 77159984297eab61d2b2f7c6fbe716691c9b6c596292fd0cf4b41cefa83a5fe2 | 新增 |
| 17 | src/server/config.js | 1210/1210/1210 | f146bf1f8e0c2220a9d9a8b2f7bc38ab883506fa7ac5bb70b7d41286da83880c | 相同 |
| 18 | src/web/shell/tokens.json | 755/755/755 | e0ec7276a73b31cf8bfee3e6041a6d73652e06e94e38ef2d89e77a9ef9ea7312 | 修改 |
| 19 | src/web/artist-panel/SourceButtons.vue | 10550/10550/10550 | 204d025f0bf4260a84c0e09b9fe3e255f0d3438d6a77386288ee348b86d1bd71 | 新增 |
| 20 | src/web/App.vue | 873/873/873 | 2b6240a0c684200d21e7e859bbbf4da79cd8046d8a0d8c6a3582bc7d6a14cb4c | 修改 |
| 21 | src/web/main.js | 1305/1305/1305 | 59ed513e9ede360fe8ee84e5e5dfdf0a6c6168c97a8fd01f3b81827a8656ebef | 修改 |
| 22 | playwright.config.js | 997/997/997 | 6f882796550ff722cd0aa583a66314d6f694961c92f76dc621d27d6b2aaac7ad | 修改 |
| 23 | tests/unit/account-health/probe-plan.test.js | 6326/6326/6326 | fa3a3c2b36f1d53c6cf1416f086a43889d85cc20d020f6140d3f6ac5523c6980 | 新增 |
| 24 | tests/unit/account-health/probe-verdict.test.js | 10570/10570/10570 | 190fd27ac85e16412be2cd32bdb9b49f78258ad30b2b5781c958e5e05cd8b6d1 | 新增 |
| 25 | tests/unit/account-health/faults.test.js | 7943/7943/7943 | ef6807028e81995b0c7173b64ea4abfc9da5894d8db494135d0b01d34d8db388 | 新增 |
| 26 | tests/unit/account-health/human-actions.test.js | 9338/9338/9338 | 87170b7b8fbf4e7c4393639cd603ec442561a3475b39d331663f38e4f2271c69 | 新增 |
| 27 | tests/unit/account-health/dependency-direction.test.js | 4742/4742/4742 | 3df0e97b3ee5b19b5fc347c9fa6866f74b5becfa09b49e084b50b1efe033bea5 | 新增 |
| 28 | tests/unit/platform/egress-whitelist.test.js | 4156/4156/4156 | 33b60b8be6342cdd6c976521bed52eeb21ce9951fda03d24eb8ccd347e7a8063 | 新增 |
| 29 | tests/unit/server/config.test.js | 2482/2482/2482 | 36c7ad2884c3a2592a9346423edfffdb009482490038d4fa399f41d363f146a1 | 相同 |
| 30 | tests/integration/account-health/_fixture.js | 6903/6903/6903 | 810de23ce58c1d662a6a22a73338ed4ff00e61c9b24bcb2ed5f830894d21266d | 新增 |
| 31 | tests/integration/account-health/runner.test.js | 20300/20300/20300 | 19171d07c0e6a8651e36c17acad008360972d8d5d2016611c5cc1efc9ba27b9b | 新增 |
| 32 | tests/integration/account-health/actions.test.js | 17287/17287/17287 | 6902c29434b29ae4087dff29394c28c2340afd184ce7f27c55e9276981a6548e | 新增 |
| 33 | tests/integration/account-health/sse.test.js | 3652/3652/3652 | f2e2985438398f8c0e8635601464efa3d3b83e0c68017e247b511815b6d3c46f | 新增 |
| 34 | tests/e2e/account-buttons.spec.js | 22593/22593/22593 | cfa9b8b4cb36716078c49335644ec3108bf23e28ae1be975ef6d0c9f4ce93487 | 新增 |
| 35 | tests/e2e/fixtures/m3-env.js | 6310/6310/6310 | 58fc13e94192a9bd0c52b4f531830f7500fdc6613bdd4d54c7c3a7b5a757b6b4 | 新增 |


35 块均逐块与 `git cat-file blob HEAD:<路径>` 比较并保存独立 diff 到 `_sr/diffs/1.diff`…`35.diff`。HEAD 不存在的文件以空基线比较；结果为新增 26、修改 7、相同 2。修改的七个既有文件为 http.js、server/main.js、artist-panel/query.js、tokens.json、App.vue、web/main.js、playwright.config.js；config.js 与 config.test.js 和 HEAD 相同。其余跟踪文件逐一同工作树复制源进行 Buffer 比较，35 文件集合外改动 0。

**基准限制**：§2.1 标题与首段声明的是“r13b 相对 r13 的 3 文件增量”，其后为历史整改记录；它不是 HEAD→M3 全部 33 个差异文件的一张完整清单。因此不能写“HEAD 差异只有 §2.1 首段的 3 个文件”。可独立成立的是：HEAD 差异全在 §3/§4 的 35 文件候选集合内、镜像没有集合外改动。r13b 候选已删除，未读取/复用任何历史镜像，故“35 文件与 r13b 原候选逐字节一致”不能直接复证，仅能核当前三向全等与当前哈希表（见未核验项）。

r16 的 HEAD 行号修正正确：以 cat-file 原始字节取得 selected/formerNames/platformNames 为 HEAD :19/:20/:21；镜像为 :57/:58/:59。候选 :9/:14 的 19—21 及 :115/:5388/:5400 的 selected :19 均与实数一致。描述旧错的 17—19 未作为现行事实使用。

## 四条命令独立实跑末段原文

均为镜像内 node 直接调用，exit code 为被测子进程状态。初始四条没有使用读取探针；读取探针的补充运行不替代这些结果。日志在镜像 `_sr/`。

### Vite build

```powershell
node node_modules/vite/bin/vite.js build
```

```text
rendering chunks...
computing gzip size...
../../dist/web/index.html                   0.40 kB │ gzip:  0.30 kB
../../dist/web/assets/index-Ii6HrSVy.css  704.06 kB │ gzip: 83.73 kB
../../dist/web/assets/index-D9Y0z2_l.js   103.45 kB │ gzip: 37.56 kB
✓ built in 5.06s
EXIT=0
```

stderr 有现有 Vuetify/Sass 弃用警告；未引入依赖。

### unit + integration

```powershell
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
```

```text
✔ 配置路径是目录时不静默回退默认配置 (3.1824ms)
ℹ tests 277
ℹ suites 0
ℹ pass 277
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4183.7397

EXIT=0
```

### account-buttons

```powershell
node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=list
```

```text
  ok 18 [chromium] › tests\e2e\account-buttons.spec.js:352:1 › 184 详细记录入口为真实可点控件、点击可见该账号故障记录（r4 / SR-M3-B06） (337ms)
  ok 19 [chromium] › tests\e2e\account-buttons.spec.js:371:1 › 144 账号记录无权威主页字段时左键面不产生任何链接、不输出本机伪造主页 URL（r6 / B12 已登记移交） (281ms)
  ok 20 [chromium] › tests\e2e\account-buttons.spec.js:383:1 › 184 详细记录入口携带同一故障 ID、点击诚实提示处理入口随 M4 提供、不冒充已进 F13（r6 / B14 批内移交） (353ms)
  20 passed (10.4s)
EXIT=0
```

### smoke

```powershell
node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=list
```

```text
  ok 1 [chromium] › tests\e2e\smoke.spec.js:3:1 › m0-smoke-empty-shell (367ms)
  1 passed (2.7s)
EXIT=0
```

## 第 4 项：本席自写 AST 五张表

脚本 `D:/tmp/b03r16-sr-01/_sr/scan.mjs`；使用项目已有 @babel/parser，未新增依赖。语料 = src/tests 下 JS、Vue script，加两个根配置，共 76 模块，parseFail=0。导出消费沿实际相对模块说明符匹配，再排除仅 import 语法标识与属性名；Vue 模板、CLI 框架入口、参数传递、JSON 运输、同名不同来源分别人工核实。既有 identity/binding.test.js:17 的 namespace 只在 :226—227 检验两个已删除导出不存在；没有把它算作现存导出的读取。候选 55 面均有真正具名/default 消费；未发现动态 import、export-star 的隐藏消费者。**同名命中只作检索线索，不能直接判消费者**。

### 表一：导出面（55 面）

全语料 127 = 120 具名声明 + 2 specifier + 5 default；候选 55 = 50 + 2 + 3。候选导出面零消费 0；全语料唯一零消费导出是非本批 `tests/integration/identity/_fixture.js:9 tempDb`，沿既有登记归 M2/B02。

| 文件:行 / 导出 | 类别 | 实际 import 后使用点（至少一个） |
|---|---|---|
| src/server/account-health/faults.js:6 / sharedIssueId | named | src/server/account-health/probe-runner.js:12 [48] |
| src/server/account-health/faults.js:12 / HOMEPAGE_FAULT_KIND | named | src/server/account-health/probe-runner.js:13 [24,65] |
| src/server/account-health/faults.js:14 / homepageIssue | named | src/server/account-health/routes.js:8 [38] |
| src/server/account-health/faults.js:24 / recordTrusted404 | named | src/server/account-health/probe-runner.js:9 [51] |
| src/server/account-health/faults.js:43 / resolveIssue | named | src/server/account-health/probe-runner.js:10 [48] |
| src/server/account-health/faults.js:53 / appendVoidedAudit | named | src/server/account-health/probe-runner.js:11 [39] |
| src/server/account-health/faults.js:69 / openIssuesFor | named | src/server/account-health/routes.js:8 [36] |
| src/server/account-health/faults.js:74 / faultsForAccount | named | src/server/account-health/routes.js:8 [79] |
| src/server/account-health/human-actions.js:7 / decideAction | named | tests/unit/account-health/human-actions.test.js:7 [29,42,74,83,112,153,160] |
| src/server/account-health/human-actions.js:39 / commitAction | named | src/server/account-health/routes.js:7 [39] |
| src/server/account-health/human-actions.js:54 / applyProbeResult | named | src/server/account-health/probe-runner.js:7 [31] |
| src/server/account-health/human-actions.js:85 / recoverByProbe | named | src/server/account-health/probe-runner.js:7 [47] |
| src/server/account-health/human-actions.js:94 / autoCheckPaused | named | src/server/account-health/probe-runner.js:7 [68] |
| src/server/account-health/probe-plan.js:5 / DAY_MS | named | tests/integration/account-health/actions.test.js:5 [19] |
| src/server/account-health/probe-plan.js:6 / MONTH_MS | named | tests/unit/account-health/probe-plan.test.js:9 [47] |
| src/server/account-health/probe-plan.js:7 / RECHECK_MS | named | tests/unit/account-health/probe-plan.test.js:10 [95,97] |
| src/server/account-health/probe-plan.js:8 / COOLDOWN_MS | named | tests/unit/account-health/human-actions.test.js:13 [146,147,173] |
| src/server/account-health/probe-plan.js:13 / ARCHIVED_CHECK_INTERVAL_MS | named | src/server/account-health/probe-runner.js:15 [122] |
| src/server/account-health/probe-plan.js:18 / stageIntervalMs | named | tests/unit/account-health/probe-plan.test.js:13 [30,48,49,50,69] |
| src/server/account-health/probe-plan.js:24 / cumulativeCheckDays | named | tests/unit/account-health/probe-plan.test.js:14 [58] |
| src/server/account-health/probe-plan.js:35 / initialPlan | named | src/server/account-health/human-actions.js:4 [16] |
| src/server/account-health/probe-plan.js:49 / stageForElapsed | named | tests/unit/account-health/probe-plan.test.js:16 [101] |
| src/server/account-health/probe-plan.js:61 / planAfterCatchup | named | tests/unit/account-health/probe-plan.test.js:17 [64,102] |
| src/server/account-health/probe-plan.js:74 / parseRetryAfterMs | named | src/server/account-health/probe-runner.js:15 [78] |
| src/server/account-health/probe-plan.js:84 / planAfterVerdict | named | src/server/account-health/human-actions.js:4 [72] |
| src/server/account-health/probe-plan.js:103 / withinCooldown | named | src/server/account-health/human-actions.js:4 [95] |
| src/server/account-health/probe-plan.js:108 / isArchivedCheckDue | named | src/server/account-health/probe-runner.js:15 [105] |
| src/server/account-health/probe-runner.js:17 / createProbeRunner | named | src/server/account-health/routes.js:6 [12] |
| src/server/account-health/probe-verdict.js:10 / classifyObservation | named | src/server/account-health/probe-runner.js:6 [77,111] |
| src/server/account-health/repository.js:19 / createAccountHealthRepository | named | src/server/account-health/routes.js:5 [11] |
| src/server/account-health/routes.js:10 / createAccountHealthServices | named | src/server/main.js:10 [27] |
| src/server/account-health/routes.js:22 / createAccountHealthRoutes | named | src/server/main.js:10 [40] |
| src/server/artist-panel/query.js:10 / listArtistPanel | named | src/server/artist-panel/routes.js:4 [15] |
| src/server/artist-panel/routes.js:9 / createPanelRoutes | named | src/server/main.js:9 [39] |
| src/server/artist-panel/stream.js:9 / PANEL_CHANGED | named | src/server/main.js:8 [26] |
| src/server/artist-panel/stream.js:12 / createEventStream | named | src/server/main.js:8 [24] |
| src/server/config.js:24 / loadConfig | named | src/server/main.js:2 [12] |
| src/server/http.js:88 / createHandler | named | src/server/main.js:4 [43] |
| src/server/platform/http-get.js:5 / httpGet | named | src/server/account-health/probe-runner.js:4 [17] |
| src/server/platform/profile.js:13 / homepageUrl | named | src/server/account-health/probe-runner.js:5 [72,109] |
| src/server/platform/profile.js:22 / parseHomepageUrl | named | src/server/account-health/probe-verdict.js:3 [28] |
| src/server/platform/profile.js:36 / sameAccount | named | src/server/account-health/probe-verdict.js:3 [29] |
| src/server/platform/sessions.js:5 / usableSession | named | src/server/account-health/probe-verdict.js:4 [38] |
| src/web/App.vue:21 / default | default | src/web/main.js:2 [33] |
| src/web/artist-panel/SourceButtons.vue:86 / default | default | src/web/App.vue:19 [23,23] |
| tests/e2e/fixtures/m3-env.js:22 / profileReply | specifier | tests/e2e/account-buttons.spec.js:10 [342] |
| tests/e2e/fixtures/m3-env.js:22 / seedAccount | specifier | tests/e2e/account-buttons.spec.js:10 [258,276,289,305,329,372] |
| tests/e2e/fixtures/m3-env.js:33 / startM3Env | named | tests/e2e/account-buttons.spec.js:10 [22] |
| tests/e2e/fixtures/m3-env.js:78 / seedSevenStates | named | tests/e2e/account-buttons.spec.js:10 [23] |
| tests/integration/account-health/_fixture.js:22 / fakePlatform | named | tests/e2e/fixtures/m3-env.js:20 [36] |
| tests/integration/account-health/_fixture.js:89 / profileReply | named | tests/e2e/fixtures/m3-env.js:20 [22,22] |
| tests/integration/account-health/_fixture.js:99 / m3Fixture | named | tests/integration/account-health/actions.test.js:7 [10,35,50,64,76,91,106,135,160,189,244,274,307] |
| tests/integration/account-health/_fixture.js:141 / seedAccount | named | tests/e2e/fixtures/m3-env.js:20 [22,22,80] |
| tests/integration/account-health/_fixture.js:171 / call | named | tests/e2e/fixtures/m3-env.js:20 [127] |
| playwright.config.js:4 / default | default | Playwright CLI |


没有靠新加测试或空消费者维持导出。m3-env 的 call 重导出与 startServer export 均不在当前导出清单。

### 表二：不可达 return / 重复防御

| 对象 | AST/调用链核查 | 结论 |
|---|---|---|
| 全 76 模块 BlockStatement 内 return/throw 或双分支终结后的语句 | 枚举得到 0 处 | 未发现字面不可达尾句；不将此有限 CFG 扫描冒称一般不可达性证明 |
| SourceButtons.background :147—151 | AST 3 return（:148/:149/:150）；唯一调用 :156，经 :153—154 mainColor 早退排除 normal；viewModel kind 仅三态 | 无原 B24 尾部；全部可达输入有返回 |
| human-actions.decideAction | disable 分支返回；余下 normal 显式 return :34；路由 :33 为唯一动作合法枚举 | 无 unknown_action，无重复 normal 枚举 |
| http-get.sameOrigin :67—69 | 仅 :44 调用；fetch 与 text 成功后直比 URL origin | 无已保证不变量的 try/catch 回退 |
| profile.parseHomepageUrl :22—33 | 外部 pathname 百分号解码可能抛 URIError；catch→null 由真实边界用例固定 | 必须保留；277 全量中该用例通过 |
| http-get :9/:27/:49—51 | timer 跨 fetch+res.text；统一 finally 清理；stallBody/abortBody 集成实际执行 | timeout/read_failed 两类均可达 |
| commitAction save catch、http-get fetch/text catch、HTTP 输入/静态文件 catch | 真实 DB 失败、连接/正文失败、外部请求/文件边界有当前调用路径 | 没有以“防御代码多”认定不可达 |
| checkArchivedAccounts catch :108—120 | 当前注入边界；验收计划 seq560 plan(3)“失败仅留痕”出处与 GM239 原文分开 | 维持原关闭意见；不误称原文规定具体异常实现 |

### 表三：tokens 全 19 叶

| 叶子 | 值 | 真实读取方 |
|---|---|---|
| colors.light.primary | #1976D2 | theme.js:22 → themeOptions(palette).primary :9 |
| colors.light.background | #FFFFFF | theme.js:22/22 → themeOptions(palette).background :12 |
| colors.light.surface | #FFFFFF | theme.js:22/22 → themeOptions(palette).surface :13 |
| colors.light.appBar | #FFFFFF | theme.js:22/22 → themeOptions(palette).appBar :14 |
| colors.light.text | #000000 | V:100 → --sb-light-text → style :255/:266 |
| colors.light.border | rgba(0, 0, 0, 0.2) | V:102 → --sb-border-light |
| colors.dark.primary | #1976D2 | theme.js:23 → themeOptions(palette).primary :9 |
| colors.dark.background | #121212 | theme.js:22/23 → themeOptions(palette).background :12 |
| colors.dark.surface | #1E1E1E | theme.js:22/23 → themeOptions(palette).surface :13 |
| colors.dark.appBar | #1E1E1E | theme.js:22/23 → themeOptions(palette).appBar :14 |
| colors.dark.text | #FFFFFF | V:99 → --sb-dark-text → style :204/:230 |
| colors.dark.border | rgba(255, 255, 255, 0.3) | V:103 → --sb-border-dark |
| accountButtons.stateBorderWidthPx | 2 | V:77 BORDER → :156 border |
| accountButtons.secondaryDotSizePx | 6 | V:78 DOT → :159 width/height |
| accountButtons.fault.main | #A54438 | V:75 FAULT → :143 主色 |
| accountButtons.identityPending.main | #66509B | V:76 IDENTITY → :144/:159 |
| accountButtons.light.background | #FFFFFF | V:148 background |
| accountButtons.dark.faultBackground | #3A2320 | V:149 background |
| accountButtons.dark.identityBackground | #2A2438 | V:150 background |


已机验 spacing、sizes 两节点不存在，accountButtons.dark.background 不存在；没有用 CSS 动态枚举或测试假读取掩盖零读叶子。

### 表四：config 六字段

| 字段（定义） | 读取方 | 结论 |
|---|---|---|
| host (config.js:28) | main.js:44/:45；config.test:10 | 有真实读取 |
| port (config.js:29) | main.js:44/:45；config.test:11/:23/:43/:49/:53 | 有真实读取 |
| dataDir (config.js:30) | config.test:12/:24/:44/:50（局部派生另见 config.js:31/:32） | 有真实读取 |
| dbFile (config.js:31) | main.js:13；config.test:13/:25/:46 | 有真实读取 |
| libraryRoot (config.js:32) | library/routes.js:17；config.test:14/:26/:45 | 有真实读取 |
| staticRoot (config.js:33) | main.js:43 | 有真实读取 |


dataDir 的返回字段由 config.test 实际读取，局部值同时用于派生 dbFile/libraryRoot；明确区分局部派生和返回字段读取。platformBaseUrl 不存在。

### 表五：返回对象逐键

本席直接 AST 口径：**59 个 return 对象 / 215 个非 spread 键 / 10 spread**，另 **1 个 resolve 对象 / 3 键**，再加 **9 个箭头对象体 / 34 键 / 1 spread**，合计 **69 对象 / 252 键 / 11 spread**。包含零键对象；对象引用返回（例如 `return repo`）与嵌套对象另表追踪。候选 60/215/10 是历史扫描登记，不能当当前“return+resolve”同口径总数；一审更宽口径 68/249/11 恰未包含 resolve 的 1 对象/3 键。本席独立重建，不抄两者数值。

下表按 AST 对象位置逐行，逐键列读者或明确零读；`→` 后为真实来源相同的接收路径。缩写：F=faults.js，H=human-actions.js，P=probe-plan.js，R=probe-runner.js，D=repository.js，Q=artist-panel/query.js，V=SourceButtons.vue；测试仍写文件名。完整原始库存及同名线索保留 `_sr/scan.json`；人工归因以下表为准。

| 位置 / 来源函数（AST 类别） | 逐键读者；零读明确标出 |
|---|---|
| `src/server/account-health/faults.js:19` entry (return) | `issue`→D:112 e.issue；`eventType`→D:120 e.eventType；`at`→D:121 e.at；`voided`→D:122 e.voided；`detail`→D:123 e.detail |
| `src/server/account-health/faults.js:25` recordTrusted404 (return) | `state`→R:51 .state；faults.test:27/28；`issue`→faults.test:38 r.issue；`created`→faults.test:37/:80 |
| `src/server/account-health/faults.js:30` recordTrusted404 (return) | `state`→R:51 .state；faults.test:27/28；`issue`→faults.test:38 r.issue；`created`→faults.test:37/:80 |
| `src/server/account-health/faults.js:33` recordTrusted404 (return) | `state`→R:51 .state；faults.test:27/28；`issue`→faults.test:38 r.issue；`created`→faults.test:37/:80 |
| `src/server/account-health/faults.js:48` resolveIssue (return) | `faults`→D:76 next.faults；actions.test:125；`events`→D:111 next.events；spread 1（沿原对象传递，未计成新命名键） |
| `src/server/account-health/faults.js:65` appendVoidedAudit (return) | `events`→D:111 next.events；faults.test:52；spread 1（沿原对象传递，未计成新命名键） |
| `src/server/account-health/human-actions.js:10` decideAction (return) | `noop`→H:41 decided.noop |
| `src/server/account-health/human-actions.js:19` decideAction (return) | `next`→H:43 decided.next；`event`→human-actions.test:34/:84 .event.action（嵌套 at/version 见 B04）；`hideButton`→仅 human-actions.test:30；产品零读，N02 |
| `src/server/account-health/human-actions.js:25` decideAction (return) | `noop`→H:41 decided.noop |
| `src/server/account-health/human-actions.js:34` decideAction (return) | `next`→H:43 decided.next；`event`→human-actions.test:34/:84 .event.action（嵌套 at/version 见 B04）；`hideButton`→仅 human-actions.test:30；产品零读，N02 |
| `src/server/account-health/human-actions.js:41` commitAction (return) | `applied`→routes:58/:64；`reason`→routes:65；`record`→routes:67—69 |
| `src/server/account-health/human-actions.js:45` commitAction (return) | `applied`→routes:58/:64；`reason`→routes:65；`record`→routes:67—69；`error`→routes:66 |
| `src/server/account-health/human-actions.js:47` commitAction (return) | `applied`→routes:58/:64；`record`→routes:67—69 |
| `src/server/account-health/human-actions.js:56` applyProbeResult (return) | `voided`→R:36；`record`→R:44；`audit`→R:39 → F:56/:62—64 |
| `src/server/account-health/human-actions.js:79` applyProbeResult (return) | `voided`→R:36；`record`→R:44 |
| `src/server/account-health/human-actions.js:88` recoverByProbe (return) | `state`→D:42 record.state；`version`→D:43 record.version；spread 1（沿原对象传递，未计成新命名键） |
| `src/server/account-health/probe-plan.js:36` initialPlan (return) | `version`→probe-plan.test:39 p.version；`stage`→P:91 plan.stage；probe-plan.test；`anchorAt`→human-actions.test:43；probe-plan.test:36/:65；`nextDueAt`→routes:69；probe-plan.test:37；`lastVerdict`→Q:47（原计划字段，投影副本另见 B03）；`normalSince`→P:104 withinCooldown；`pending`→human-actions.test:115 d.next.plan.pending |
| `src/server/account-health/probe-plan.js:63` planAfterCatchup (return) | `stage`→P:91 plan.stage；probe-plan.test；`anchorAt`→human-actions.test:43；probe-plan.test:36/:65；`nextDueAt`→routes:69；probe-plan.test:37；`lastVerdict`→Q:47（原计划字段，投影副本另见 B03）；spread 1（沿原对象传递，未计成新命名键） |
| `src/server/account-health/probe-plan.js:86` planAfterVerdict (return) | `lastVerdict`→Q:47（原计划字段，投影副本另见 B03）；`nextDueAt`→routes:69；probe-plan.test:37；spread 1（沿原对象传递，未计成新命名键） |
| `src/server/account-health/probe-plan.js:89` planAfterVerdict (return) | `lastVerdict`→Q:47（原计划字段，投影副本另见 B03）；`nextDueAt`→routes:69；probe-plan.test:37；spread 1（沿原对象传递，未计成新命名键） |
| `src/server/account-health/probe-plan.js:92` planAfterVerdict (return) | `stage`→P:91 plan.stage；probe-plan.test；`anchorAt`→human-actions.test:43；probe-plan.test:36/:65；`nextDueAt`→routes:69；probe-plan.test:37；`lastVerdict`→Q:47（原计划字段，投影副本另见 B03）；spread 1（沿原对象传递，未计成新命名键） |
| `src/server/account-health/probe-runner.js:41` deliverResult (return) | `voided`→runner.test:223；human-actions.test 仅 apply 返回，未冒用；`record`→runner.test:131/:139/:148 |
| `src/server/account-health/probe-runner.js:60` deliverResult (return) | `voided`→runner.test:223；human-actions.test 仅 apply 返回，未冒用；`record`→runner.test:131/:139/:148；`faults`→**零读，B02** |
| `src/server/account-health/probe-runner.js:69` runProbe (return) | `skipped`→runner.test:102/:106；`record`→调用方读 record（正常分支经 deliverResult）；冷却分支保留原 record |
| `src/server/account-health/probe-runner.js:122` checkArchivedAccounts (return) | `decisions`→runner.test:174/:177；`traces`→runner.test:175/:176；`intervalMs`→runner.test:173 |
| `src/server/account-health/probe-runner.js:125` createProbeRunner (return) | `runProbe`→runner.test:16 等；m3-env:84；`deliverResult`→R:81；runner.test:183/:219；`checkArchivedAccounts`→runner.test:165 |
| `src/server/account-health/probe-verdict.js:6` uncertain (arrow) | `verdict`→R:77/:111；probe-verdict.test；`reason`→R:77/:89；probe-verdict.test |
| `src/server/account-health/probe-verdict.js:22` classifyObservation (return) | `verdict`→R:77/:111；probe-verdict.test；`reason`→R:77/:89；probe-verdict.test |
| `src/server/account-health/probe-verdict.js:41` classifyObservation (return) | `verdict`→R:77/:111；probe-verdict.test；`reason`→R:77/:89；probe-verdict.test |
| `src/server/account-health/repository.js:9` emptyPlan (arrow) | `stage`→P:91 plan.stage；probe-plan.test；`anchorAt`→human-actions.test:43；probe-plan.test:36/:65；`nextDueAt`→routes:69；probe-plan.test:37；`lastVerdict`→Q:47（原计划字段，投影副本另见 B03）；`normalSince`→P:104 withinCooldown；`pending`→human-actions.test:115 d.next.plan.pending；`version`→probe-plan.test:39 p.version |
| `src/server/account-health/repository.js:32` getRecord (return) | `accountId`→D:40；H:63；`state`→H:10/:25；`version`→H:14/:55；`plan`→H:30/:72 |
| `src/server/account-health/repository.js:33` getRecord (return) | `accountId`→D:40；H:63；`state`→H:10/:25；`version`→H:14/:55；`plan`→H:30/:72 |
| `src/server/account-health/repository.js:51` <callback@51> (arrow) | `id`→Q:17 f.id；`issue`→Q:17/:27 f.issue；`accountId`→Q:24 f.accountId；`kind`→Q:27 f.kind；`state`→Q:23 f.state |
| `src/server/account-health/repository.js:60` <callback@60> (arrow) | `id`→actions.test:299 对 getFaultState 的完整状态快照比较；`faultId`→Q:19 e.faultId；`eventType`→runner.test:19；`at`→runner.test:230 数据库 at 读回；actions.test:299 完整状态快照；`voided`→runner.test:19；`detail`→Q:20 e.detail |
| `src/server/account-health/repository.js:68` getFaultState (return) | `faults`→Q:17/:22；R:29 后流入 faults 函数；`events`→Q:18；D:111 |
| `src/server/account-health/routes.js:13` createAccountHealthServices (return) | `repo`→routes:23；main:39；`runner`→runner.test:16 等；`clock`→routes:23/:24；`publish`→routes:23/:59 |
| `src/server/account-health/routes.js:63` handler (return) | `applied`→V:180；actions.test:16；`reason`→V:186；actions.test:24；`detail`→V:186；actions.test:319；`state`→actions.test:17/:30；`version`→actions.test:18；`nextDueAt`→actions.test:19/:31 |
| `src/server/account-health/routes.js:79` handler (return) | `faults`→actions.test:98—100 g.body.faults |
| `src/server/artist-panel/query.js:33` <callback@33> (arrow) | `id`→V:125；Q:42；`platform`→HEAD 既有，最终读者未找到，N09；`accountUid`→HEAD 既有，最终读者未找到，N09；`displayName`→V:128；`status`→Q:62 account.status；identity/repository.test:164 |
| `src/server/artist-panel/query.js:43` <callback@41> (return) | `health`→V:119/:126；嵌套 lastVerdict 见 B03；spread 1（沿原对象传递，未计成新命名键） |
| `src/server/artist-panel/query.js:53` <callback@31> (return) | `artistId`→Q:71；identity/routes.test:186；`name`→identity/routes.test:188；`status`→identity/routes.test:189；`selected`→零行级读者；明确裁定保留，HEAD :19；`formerNames`→零行级读者；明确裁定保留，HEAD :20；`platformNames`→零行级读者；明确裁定保留，HEAD :21；`accounts`→web/main.js:28；identity/repository.test:98；`pendingArchive`→identity/repository.test:163 |
| `src/server/artist-panel/query.js:73` listArtistPanel (return) | `artists`→web/main.js:28；identity/names.test:110；`counts`→schema-negative.test:74/:93（shown 见 N09） |
| `src/server/artist-panel/stream.js:14` createEventStream (return) | `subscribe`→artist-panel/routes.js:27；`publish`→main.js:26；`subscriberCount`→sse.test:69 等；`close`→sse.test:33/:58 stream.close() |
| `src/server/config.js:13` readConfigFile (return) | 空对象，无键 |
| `src/server/config.js:27` loadConfig (return) | `host`→见 config 六字段逐键表；`port`→见 config 六字段逐键表；`dataDir`→见 config 六字段逐键表；`dbFile`→见 config 六字段逐键表；`libraryRoot`→见 config 六字段逐键表；`staticRoot`→见 config 六字段逐键表 |
| `src/server/main.js:33` handler (arrow) | `status`→HEAD 既有健康端点载荷；Playwright 健康探测不冒充该键的逐字段读者 |
| `src/server/platform/http-get.js:15` httpGet (return) | `ok`→runner.test:339/:367；`status`→probe-verdict.js:14/:20/:24；`finalUrl`→probe-verdict.js:28；`redirectedOffDomain`→probe-verdict.js:16；`errorKind`→probe-verdict.js:13；`headers`→probe-verdict.js:21/:30/:34/:38；R:78；`body`→**零读，B01** |
| `src/server/platform/http-get.js:29` httpGet (return) | `ok`→runner.test:339/:367；`status`→probe-verdict.js:14/:20/:24；`finalUrl`→probe-verdict.js:28；`redirectedOffDomain`→probe-verdict.js:16；`errorKind`→probe-verdict.js:13；`headers`→probe-verdict.js:21/:30/:34/:38；R:78；`body`→**零读，B01** |
| `src/server/platform/http-get.js:40` httpGet (return) | `ok`→runner.test:339/:367；`status`→probe-verdict.js:14/:20/:24；`finalUrl`→probe-verdict.js:28；`redirectedOffDomain`→probe-verdict.js:16；`errorKind`→probe-verdict.js:13；`headers`→probe-verdict.js:21/:30/:34/:38；R:78；`body`→**零读，B01** |
| `src/server/platform/http-get.js:55` collectHeaders (return) | `accountUid`→probe-verdict.js:34；`pageKind`→probe-verdict.js:30；`isHomepage`→probe-verdict.js:21；`requiresLogin`→probe-verdict.js:38；`retryAfter`→R:78 |
| `src/server/platform/profile.js:29` parseHomepageUrl (return) | `platform`→profile.js:39；`stableUid`→profile.js:40 |
| `src/web/artist-panel/SourceButtons.vue:92` data (return) | `dark`→模板 :2/:30；V:148；`hoverId`→V:113；模板 :15/:16；`menu`→模板 :39；V:173；`detailOpen`→模板 :52/:54；`actionError`→模板 :65 |
| `src/web/artist-panel/SourceButtons.vue:97` cssVars (return) | `--sb-dark-bg`→style :203；`--sb-dark-text`→style :204/:230；`--sb-light-text`→style :255/:266；`--sb-light-surface`→style :254/:265；`--sb-border-light`→style :225/:242/:252/:263/:272；`--sb-border-dark`→style :229 |
| `src/web/artist-panel/SourceButtons.vue:124` toViewModel (return) | `id`→模板 :9/:11/:15；V:173；`state`→V:110；`kind`→模板 :13；V:143/:144；`label`→模板 :19；`secondary`→模板 :21；`tooltip`→模板 :33—36；`issues`→模板 :41/:45；`faults`→模板 :51/:59 |
| `src/web/artist-panel/SourceButtons.vue:154` buttonStyle (return) | 空对象，无键 |
| `src/web/artist-panel/SourceButtons.vue:156` buttonStyle (return) | `border`→模板 :14 :style→浏览器；spec:136；`color`→模板 :14 :style→浏览器；spec:111；`backgroundColor`→模板 :14 :style→浏览器；spec:79/:210 |
| `src/web/artist-panel/SourceButtons.vue:159` dotStyle (return) | `width`→模板 :23 :style；spec 紫点 6px 用例；`height`→模板 :23 :style；spec 紫点 6px 用例；`backgroundColor`→模板 :23 :style；spec:126 |
| `tests/e2e/account-buttons.spec.js:34` <callback@32> (return) | `color`→spec:79/:89/:111 等；`borderTopColor`→spec:90/:102/:138 等；`borderTopWidth`→spec:136 等；`borderTopStyle`→spec:137；`backgroundColor`→spec:79/:80/:210—213 |
| `tests/e2e/account-buttons.spec.js:171` <callback@168> (return) | `bx`→spec:173；`by`→spec:174；`bw`→spec:173；`bh`→spec:174；`px`→spec:173；`py`→spec:174 |
| `tests/e2e/account-buttons.spec.js:356` <callback@356> (arrow) | `tag`→spec:360；`pointerEvents`→spec:361 |
| `tests/e2e/fixtures/m3-env.js:59` startM3Env (return) | `api`→seedAccount fx.api :143；`baseUrl`→account-buttons.spec page.goto；`db`→account-buttons.spec:306/:310 真实 DB 故障注入；`identityRepo`→seedAccount fx.identityRepo :142；`services`→spec:320/:340；`platform`→spec:330/:342；`close`→spec:26 afterAll |
| `tests/integration/account-health/_fixture.js:77` <callback@71> (resolve) | `baseUrl`→_fixture:117；runner.test 本地 socket；`requests`→runner.test:20/:279；`set`→runner.test:14；m3-env:83 |
| `tests/integration/account-health/_fixture.js:90` profileReply (return) | `status`→fakePlatform :61 r.status；`accountUid`→fakePlatform :62；`pageKind`→fakePlatform :63；`isHomepage`→fakePlatform :64；spread 1（沿原对象传递，未计成新命名键） |
| `tests/integration/account-health/_fixture.js:127` m3Fixture (return) | `db`→runner.test:291；actions.test:283；`identityRepo`→seedAccount :142；`services`→runner.test:16 等；`platform`→runner.test:14 等；`published`→runner.test:42；actions.test:72；`setNow`→runner.test:267 等；`api`→seedAccount :143；actions.test:12；`START_MS`→runner.test:171；actions.test:19 |
| `tests/integration/account-health/_fixture.js:153` seedAccount (return) | `accountId`→runner.test:18；m3-env:85；`platform`→seedAccount 返回经 ...acc→R:65/:72；`accountUid`→runner.test:32；R:72/:77；`homepagePath`→runner.test:14；m3-env:83 |
| `tests/integration/account-health/_fixture.js:177` call (return) | `status`→actions.test:15；seedAccount :143/:152；`body`→actions.test:16 等；seedAccount :143/:154 |
| `tests/unit/account-health/faults.test.js:19` empty (arrow) | `faults`→F:27；faults.test:39；`events`→F:30；faults.test:40 |
| `tests/unit/account-health/human-actions.test.js:20` rec (arrow) | `accountId`→H:63 审计；`state`→H:10/:25；`version`→H:14/:55；`plan`→H:30/:72；spread 1（沿原对象传递，未计成新命名键） |
| `tests/unit/account-health/probe-verdict.test.js:31` obs (return) | `ok`→作为观察输入形状；分类器不读取，不冒充 httpGet.ok 的输出读者；`status`→probe-verdict.js:14/:20/:24；`finalUrl`→probe-verdict.js:28；`redirectedOffDomain`→probe-verdict.js:16；`errorKind`→probe-verdict.js:13；`headers`→probe-verdict.js:21/:30/:34/:38；`body`→刻意提供弱提示但不得消费（test:159）；不冒充 httpGet.body 的读者；spread 1（沿原对象传递，未计成新命名键） |


嵌套对象及引用返回补扫：

| 位置/对象 | 逐键消费结果 |
|---|---|
| F:30/:34 state | faults→D:76；events→D:111 |
| H:19/:34 event | action→human-actions.test:34/:84；at/version→**B04，零读** |
| H:61 audit | at/accountId/reason/fromVersion/currentVersion→F:56/:62/:63/:64；人工作废单测 :64—69 逐键断言 |
| D:33 plan（两个 spread） | emptyPlan 与持久 JSON 合并后进入 record.plan；各计划键见 P/H 读者，未新加字段 |
| http-get:21 headers | accountUid/pageKind/isHomepage/requiresLogin/retryAfter 与 collectHeaders 同一观察契约；错误优先分支可短路，无新增回退面 |
| Q:45 health | state→V:126；faults→V:119；lastVerdict→**B03，仅出站 JSON 序列化** |
| Q:73 counts | total→schema-negative.test:74/:93；shown→本轮未找到读者，HEAD 同样已有，登记 N09 |
| V:133 tooltip | type/reason/manual→模板 :34/:35/:36 |
| probe-verdict.test:37 headers spread | 测试注入 headers 被 classifyObservation 实际逐键判定；body 弱提示输入被刻意忽略，不当作 httpGet 输出的消费 |
| `return repo`（D:166，8 方法） | getRecord→R:28/:67、routes:34、Q:42；putRecord→R:55、D:135；getFaultState→R:29、routes:35/:79、Q:13；putFaultState→R:40/:56、D:137；commitHumanAction→routes:53；addAction→D:136；listActions→actions.test:70 等；countOpenFaults→actions.test:153 |

**保留三键核查**：selected/formerNames/platformNames 在 HEAD :19/:20/:21 已有，镜像 :57/:58/:59 形状相同。它们仍没有产品行级读取方，且没有补造测试消费者。`names.formerNames/platformNames` 是 hoverNames 的返回读者，不是面板行的读者；`body.selected` 是写端点输入，也不是 selected 行字段。内存探针在 277 测试中三键各 made=20/read=0；真实 panel 运输各新增 made=7、serial=7，非序列化读取仍 0。按明确裁定保留并登记，未将三键重新列为阻断。

**hideButton**：H:19/:34 产品零读，仅 human-actions.test:30 读取，真实 UI 显隐读 state。按用户明确背景登记为既有 N02，不作为本轮新增阻断。

**重扫结论**：导出面无新增零消费；tokens/config 无遗漏；返回属性的零消费确有漏报（B01/B02/B03/B04）。候选 :5390“其余归因0键均有间接消费”的总断言不成立。

## 不得回退逐项实测

| 项 | 本席实际定位与检查 | 结论 |
|---|---|---|
| B16 | config :27—34 六键，无 platformBaseUrl；repository :24—165 八方法，无 listRecords/countEvents | 未回退 |
| B17/B20 | human-actions 无 unknown_action；动作合法枚举只在 routes:33；decideAction normal 为 :34 显式 return；:95 的 state normal 是冷却资格判定 | 未回退 |
| B18 | account-buttons.spec:132—142 仅断 borderTopWidth=2px、borderTopStyle=solid、两种状态 borderTopColor；无 focus/outline 门槛 | 未回退 |
| B19 | http-get :9 建 timer，:27 await res.text，:49—51 finally 清理；runner.test:320/:361 的真实停滞和半途切断在 277 中通过 | 未回退 |
| B21 | sameOrigin :67—69 仅直比 URL origin，无 try/catch | 未回退 |
| B22 | tokens 无 spacing/sizes；profile.parseHomepageUrl :22—33 有 try/catch→null；seq158 畸形百分号用例通过 | 未回退 |
| B23 | m3-env:22 仅重导出 profileReply/seedAccount；call 仍内部导入并在 :127 使用；_fixture:161 startServer 私有 | 未回退 |
| B24 | background :148/:149/:150 三条 return；AB.dark 仅 faultBackground/identityBackground，dark.background 不存在 | 未回退 |
| r13 六删 | fakePlatform 返回 baseUrl/requests/set，无 clear；m3Fixture :127 返回八键，无 dir/stream/clock/publish/routes；本地能力/清理仍在 | 未回退 |
| r13b 三删 | commitAction:47 无 event；deliverResult 作废 :41 无 audit；seedAccount:153 无 artistId，但本地 artistId :142/:146 仍建立请求 | 未回退 |


## seq 覆盖、原件抽查与越界

§5.3 实测 42 数据行，seq 集合恰为 144—184 加 560，无漏、重、增。42 个规则 ID 与 ledger 定位后回原件一致；AST 识别在册 test() 298 项（277 + 20 + 1），42/42 seq 在真实用例名中有命中。此计数仅证明覆盖索引；功能判断同时读实现和断言，不以名字命中代替实现。

五条原件抽查：必含 510/560/179/183；第五条用 `crypto.randomInt(144,185)` 排除已抽项后取得 **147**。额外核过 161，但不冒充随机项。原件通过 02 JSON 直接查 id，不以 ledger 改写文本替代原件；五条原件对象与 ledger.record 均逐字结构相同。

| seq / ID | 02 原件（直接读取定位） | 候选/实现对照 | 结论 |
|---|---|---|---|
| 510 / G-CAND-531 | G_CURRENT_EFFECTIVE_CLEAN.json:4661，数组[509]，完整 rule 四段 | 候选 :9/:14/:115/:5388/:5400 仅据真实完整勾选集合及合法筛选交集立数据面依据，并明确不是“必须返回 selected”；未把 531 误写成 seq | 未写宽 |
| 560 / GM-239 | GM_F01.json:1，数组[23] | 候选 §5.3 仍写调度 B04；R:100 只给低频检查对象/结果；catch 的来源在 :5358 明确是验收计划点(3)，未把 30天精确数当原件规则 | 未写宽；正式调度未验 |
| 179 / G-CAND-187 | G_CURRENT_EFFECTIVE_CLEAN.json:1169，数组[178] | 候选 :4786 与 spec:132—142 只锁状态边框 2px/solid/对应色，焦点呈现仍 PENDING | 未写宽 |
| 183 / G-CAND-191 | G_CURRENT_EFFECTIVE_CLEAN.json:1193，数组[182] | 候选 :4790/§2.4；spec:200—213 保留两主色/2px/对应色、暗底不同且低亮度，不断具体暗底 Hex 为验收值 | 未写宽；实际暗底可读性未决 |
| 147 / G-CAND-154（随机） | G_CURRENT_EFFECTIVE_CLEAN.json:977，数组[146] | P:6 MONTH_MS=30天、:18—31 间隔/累计示例，initialPlan 取确认时刻；未把示例推导为时区/撤销等异常裁定 | 未写宽 |


| 边界 | 本席核对 | 结论 |
|---|---|---|
| 150、151 部分、154、155、158 平台身份细则、179 焦点、180、183 | 直接读 02 中 G157/158/161/162/165/187/188/191；候选 §2.4-6 :257—259 保持 PENDING；通用假平台路径未冒充 P/Y/D 真路径 | 未写成已决；不把普通本地假平台 socket 证明扩展成真实平台核验 |
| seq144→B02 | :5523 三列登记，:5527 明写不算已实现；代码无伪造 href；E2E :371 通过 | 移交保留 |
| seq184→M4 | :5533 三列登记；:5537—5538 明写不算已实现；点击提示 M4，未冒称进入 F13 | 移交保留 |
| `[选择]` | 候选字面计数 8，均在既有标记/说明位置；没有本席新增选择 | 当前计数满足；与已删除前候选的逐字比较未核验 |
| 首部状态 | :3 仍写“本候选未宣布 PASS” | 满足 |

用户清单“158 焦点”按原件区分核对：158 是平台身份细则，键盘焦点属于 179；两者均保留未决。

## 五项原文逐条结论

1. **功能完整：本批规则逐条落地且可验证，不丢 seq 覆盖。**
   结论：本轮范围内通过。42 seq 覆盖无丢失，277/20/1 实跑全绿；已决部分与本轮抽查原件相符。PENDING 与既定移交按原授权边界保留，不宣称真实平台/F13/B04 已完成。
2. **模块化：依赖单向，职责分层，领域可脱离 UI 测试。**
   结论：通过。纯策略/分类/人工处置/故障归并不依赖 UI；仓储独占持久化；组合根注入 clock/publish/health；query 不反向 import account-health。单元/集成 277 项可直接用 Node 运行。
3. **禁止补丁套补丁：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。**
   结论：通过。时间计算在 probe-plan、分类在 probe-verdict、人工状态在 human-actions、故障标识/归并在 faults；未发现覆写链、第二套处理区、补偿迁移或新兼容层。003/006 未因本轮新增修缮。
4. **禁止给不存在的东西加判定、校验：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。**
   结论：**不通过**。B01—B04 复现了 M3 新增返回面中的零消费字段；同名属性、持久化原字段与 JSON 序列化被错误当作这些输出副本的消费者。虽然 B16—B24 未回退，仍不满足完整第 4 项。
5. **必须留下良好的修改空间：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。**
   结论：模块职责与权威业务规则实现通过；无需要跨层重写才能收窄上述字段的结构障碍。无读者输出的收窄仍是第 4 项必改事项，不以本项通过豁免；既有 hideButton/state 重复表示按 N02 留记，不把它说成已解决。

五项缺一不可，故总判定 FAIL。报告只提出具体既有职责内的整改要求，本席没有执行整改。

## 非阻断（只登记，不整改）

- N01（沿一审）：候选 §6.1 第 4 项绝对表述与已登记保留三键并存，说明精度不足。
- N02（沿一审、用户已点明）：hideButton 仅测试读，UI 读 state；当前候选未新增读取方，维持登记。
- N03（沿一审）：§2.3 引已删除 r6 候选，S1—S14 选择原文不可独立复核；旧行号的历史记录不够自足。
- N05（沿一审）：seq155 映射备注未显式写 PENDING，但 §2.4 登记仍在，未借空备注宣布已决。
- N06（沿一审）：seq180/183 备注“同上”可读性弱，需结合 §2.4 读；测试未把具体暗底 Hex/焦点呈现当已锁验收。
- N07（沿一审）：§2.1 历史“20 叶”与当前“19 叶”并存，历史时间口径需区分。
- N08（本席独立计数勘误）：69/252/11 的口径包含 resolve 与箭头对象体；候选历史 60/215/10、一审 68/249/11 不可直接混写为当前同口径。本项不改变三向字节与测试结果，也不能代替返回字段漏报阻断。
- N09（本轮附带发现，HEAD 既有）：Q 中 accounts.platform/accountUid、counts.shown 未找到最终接收者；它们的定义在 HEAD 已有。本席不以同名的种子账号字段冒充消费，登记给既有侧栏面责任批核查；它们不是上述 M3 新增阻断的依据。非本批 tempDb 导出零消费也维持 M2/B02 既有登记。
- N10（范围说明）：§2.1 是前轮增量，不能直接替代 HEAD 全差异清单；本轮已独立取得全 35 块 diff，并单独说明了基准区别。

## 未核验项与证据能力界限

1. r13b 原候选已删除，未读取历史镜像；无法直接自证“当前 35 文件与 r13b 原候选逐字节一致”。已独立核当前 §3/§4/镜像 35/35，合计 195946 B。
2. “8 个 `[选择]` 零新增”中的当前计数已核；与已删除历史候选全文的零新增比较未能独立复证。未把作者沿用声明当独立字节证据。
3. 未验证真实 P/Y/D 平台主页/会话、B04 正式调度、M4/F13 宿主、未决焦点与暗底视觉验收；这些保持原 PENDING/移交边界。
4. 返回属性运行探针不是完备调用图证明：277 运行未走到 httpGet 的连接失败 :15 返回；其无读者结论另由静态调用链支持。Playwright 自身转换加载没有产生同等 getter 样本，不将补充 E2E 运行计入 getter 覆盖。界面读取关系以源代码/模板与未经探针的 20 E2E 实跑交叉核实。
5. 有限 AST CFG 扫描不证明一般程序所有分支不可达；本报告明确另核 B20/B21/B24 调用链。没有声称已枚举所有数据库数据形态与任意后续代码消费者。

## 收工与交付

- 结构入口：`node tools/verify-batch-plan.mjs` → `PASS V1–V7`，exit 0；`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条）`，exit 0；`node tools/verify-batch-table.mjs B03` → `PASS BATCH-TABLE B03`，exit 0。只读扫描与报告不改其内容。
- 当前候选 SHA256 收工仍为 `c3ec2d00b471aedbb12c708ee25f36690502c9ac8f7c0d19b37fe5a8de546509`；镜像 35 文件收工仍与候选三向全等。
- 收工 `git status --porcelain -- src tests`：空输出，exit 0。
- 报告以 UTF-8 无 BOM、LF 写入指定路径；未 git add/commit，未落库或覆盖任何既有报告。