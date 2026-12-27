# 第二阶段红态小范围独立复验｜消耗额度链（Group 只读执行）

- 日期：2026-12-19（Asia/Shanghai）
- 基线：`7562eb7ad8bd2603e9f48775c1e3053e56bb06ea` + 真实工作树未提交改动（Astra 测试纠偏后）
- 模式：消耗额度链第二阶段小范围独立红态补证；Group 只读检查实际测试及运行，不修改测试/产品、不做产品初步定位或根因分析、不派子任务、不提交
- 结论：**非 PASS，亦非全仓门禁**。四文件命令退出码 **1**：34 项，**21 pass / 12 fail / 1 cancelled**。212 全部通过（含 219 观测断言实际执行）；831 短链信任 10 项失败、831 未知格式 1 项失败；640 与纠偏前同一断言红（1 超时取消 + 1 断言失败）。未触及共享 dist/生产库，未启停生产服务。

## 1. 环境与基线核对

- 隔离副本（沿用前次）：`D:\tmp\r275-phase2-gates-red-20261219-151408\repo`，系统临时目录，仓库内；副本 `node_modules` 为指向工作树的 Junction，仅依赖，未复制生产数据/凭据/图片。
- 工作树 ↔ 副本逐字节比对（`src`、`tests`、`package.json`、`package-lock.json`、`vite.config.js`，排除 `node_modules`）：**2116 个文件，差异 7，缺失 0**；差异恰为 Astra 七个测试路径，`src` 产品代码 0 差异。证据：`env/worktree-copy-compare.txt`。
- 运行环境：Node `v24.21.0`；每轮独立数据目录（`data\recheck-four-files`、`data\recheck-crlf-adjacent`）、回环空闲端口（7760 / 任选空闲口）；执行前清除 `HTTP_PROXY/HTTPS_PROXY/ALL_PROXY` 及大小写变体、清空 `R275_*`，设 `NO_PROXY=*`、`no_proxy=*`（`logs/four-files.result.json`、`logs/crlf-adjacent.result.json` 记录）。
- 副本静态产物沿用前次构建（`dist/web` 三个文件，时间戳 15:14:44，本轮未重写、未写共享 `dist`）。证据：`env/copy-dist-state.txt`。
- 网络：仅仓库既有 MockAgent / 本机回环合成夹具；未访问真实外站、未使用真实凭据。
- 命令：`node --test --test-concurrency=1 <四文件>`，完整 stdout/stderr 逐字保存于 `logs/four-files.{stdout,stderr}.log`（stderr 0 字节）。

## 2. 纠偏测试改动核对（实际 diff，与 Astra 报告一致）

| 文件 | 本轮核对结论 |
|---|---|
| `212-shared-image-routing.test.mjs` | 219 用例两处查询已改 `listPortObservations({ limit: null })`（:200、:204）；与 `src/server/crawl/port-observation-repository.js:62` 的对象入参契约及 `port-history.js:8` 用法一致。空库、真实授槽、MockAgent 消费、唯一 `[7911,'P','image','original','ok']` 记录均保留。 |
| `831-short-link-endpoint-trust.test.mjs` | `run()` 返回 `{ body, agent }`；404 / 403+challenge / 同源非 Pixiv 三负例各追加 `result.agent.assertNoPendingInterceptors()`（:32、:50、:68），uncertain 与空候选断言保留。未改 UID、路径、绑定、跳转环等既有断言。 |
| `831-unknown-format-stays-unknown.test.mjs` | 未出现在 Astra 改动清单；与副本逐字节一致。仅保留原有 3 个用例（裸简写、未知域 users、已识别短链连接失败）。 |
| `640-fast-start.test.mjs`（未跟踪） | 仅新增 `context.diagnostic(...)` 阶段诊断，无断言改动；30000ms 超时、`source_deferred`、`waiting`、放行后自动写盘、禁止提前落盘、路径与字节断言均保留。 |
| `_pre-045.js`、`25-candidate-preview.test.mjs`、`egress-whitelist.test.js`、`907-restart-force.test.mjs` | 四文件归一换行后与纠偏前副本**逐字相等**（`normalized-equal=True`）；本轮未改任何断言。真实工作树 `git diff --check -- tests` **退出码 0**（`env/git-diff-check-tests.txt`）。 |

七路径工作树换行/尾空白实测：全部 `CRLF=0`、尾空白行 `0`（`env/crlf-whitespace.txt`）。未跟踪 640 尾空白行 `0`、无 CRLF。

## 3. 四文件执行结果

命令退出码 **1**，耗时 112.48s，端口 7760。

| 文件 | 项数 | pass | fail | cancelled | 备注 |
|---|---:|---:|---:|---:|---|
| `212-shared-image-routing.test.mjs` | 13 | 13 | 0 | 0 | 含 `219 P 原图实际发起才落一条 image 观测，不能归到 Ajax` 通过（58.3ms） |
| `831-short-link-endpoint-trust.test.mjs` | 10 | 0 | 10 | 0 | 全部失败，见 §4 |
| `831-unknown-format-stays-unknown.test.mjs` | 3 | 2 | 1 | 0 | 仅「已识别的可信短链连接失败」失败 |
| `640-fast-start.test.mjs` | 8 | 6 | 1 | 1 | 超时取消 1、断言失败 1，其余 6 通过 |
| **合计** | **34** | **21** | **12** | **1** | |

- **212 观测断言实际执行**：`✔ 219 P 原图实际发起才落一条 image 观测，不能归到 Ajax` 通过；该用例先断言 `listPortObservations({ limit: null })` 为空、转移后断言 MockAgent 无遗留拦截器、字节为 `bytes`、并断言观测恰为一条 `[7911, 'P', 'image', 'original', 'ok']`。入参纠偏后用例真实执行到观测断言，无 TypeError，测试自身缺陷已消除。
- **640 最后阶段诊断**：超时用例按阶段推进至 `ℹ 等待原图写盘事件 tier=2` 后 30s 超时，诊断序列完整（启动→读写→事件→分页封面→清除封面→提交 tier=2→等待队列→放行→等待写盘 tier=2），未停在任一早期阶段。
- **831 负例请求消费**：三负例的拦截器消费断言真实执行，且当前为**未消费**（`Invocations=0`），断言如实报红，未形成空通过。

## 4. 失败事实与断言位置（只记客观事实，不做逻辑归因）

### 4.1 `831-short-link-endpoint-trust.test.mjs`（10 项失败）

| 用例 | 失败断言位置 | 实测事实 |
|---|---|---|
| 短链 302→404 | `:32` `result.agent.assertNoPendingInterceptors()` | `2 interceptors are pending`，`pixiv.me/missing`(302) 与 `www.pixiv.net/users/901`(404) 均 `Invocations=0` |
| 短链 302→403+challenge | `:50` | `2 interceptors are pending`，`/challenge`(302) 与 `/users/902`(403) 均 `Invocations=0` |
| 同源非 Pixiv host | `:68` | `2 interceptors are pending`，`pixiv.me/configured-base`(302) 与 `example.invalid/users/907`(200) 均 `Invocations=0` |
| 短链正常 302→本地化主页 | `:91`（outcome 断言） | `actual: 'uncertain'`，`expected: 'ok'` |
| 短链跨域到 Pixiv 终点 | `:115`（outcome 断言） | `actual: 'uncertain'`，`expected: 'ok'` |
| 短链跳转环 | `:130`（outcome 断言） | `actual: 'uncertain'`，`expected: 'unreachable'` |
| 画师短链绑定 UID 123 / 456 | 新用例（`:135` 循环） | `3 interceptors are pending`，全部 `Invocations=0` |
| 作品/夹具路径确认身份 ×2 | 新用例（`:162` 循环） | `2 interceptors are pending`，全部 `Invocations=0` |

客观观察：该文件中直接断言拦截器消费的用例（三负例、两 UID、两路径）均为 **0 次调用**，即产品在本夹具下未向 `pixiv.me` / `www.pixiv.net` 发起任何被拦截的请求；三个正例在 outcome 断言处即失败（`uncertain` vs `ok`/`unreachable`），测试未对其拦截器消费单独断言。纠偏前三个负例为通过（见前次 `phase2-gates-independent-red/logs/recheck831.stdout.log`：13 项中 5 pass，三负例在 pass 内），本轮新增消费断言后转为真实红。

### 4.2 `831-unknown-format-stays-unknown.test.mjs`（1 项失败）

- 「已识别的可信短链连接失败明确不可访问」，`:76` `agent.assertNoPendingInterceptors()`：`1 interceptor is pending`，`https://pixiv.me/offline` `Invocations=0`。该断言为原文件既有断言，纠偏前后均为红。
- 另两项（裸简写、未知域 users 路径）通过。

### 4.3 `640-fast-start.test.mjs`（1 失败 + 1 取消）

- `640 desktop serves writes, events and paged covers while quick_check is pending`（`:133`）：`'test timed out after 30000ms'`，末次诊断 `ℹ 等待原图写盘事件 tier=2`。与纠偏前 `recheck640.stdout.log` 同一用例、同一 30s 超时现象。
- `640 归属已知时也必须等 quick_check 放行才写原图`（`:215`）：`AssertionError [ERR_ASSERTION]`，`assert.ok(panel.running.some(row => row.workId === workId && ['pending','waiting'].includes(row.status)))` 为 falsy。与纠偏前同用例同断言位置红。
- 其余 6 项（封面元数据/purge、构建复用、后台让出、损坏降级、历史重启、启动注册）通过。

## 5. 相邻 CRLF 复跑（仅换行核验）

为确认四文件 CRLF 归一只改换行、未动断言，对直接含测试的三文件补跑一次（`_pre-045.js` 为纯夹具无测试）：

- 命令 `node --test --test-concurrency=1 907-restart-force.test.mjs egress-whitelist.test.js 25-candidate-preview.test.mjs`，退出码 **0**，13 项全过，stderr 0 字节。证据：`logs/crlf-adjacent.{stdout.log,result.json}`。
- 未重复 97 文件或全仓门禁。

## 6. 结论与边界

1. **212 纠偏有效**：`{ limit: null }` 入参修正后，219 P image 观测用例真实执行到观测断言并通过，测试自身缺陷消除；不再判为产品缺陷，亦不单凭此判绿于全量义务。
2. **831 三负例由「空通过」转为真实红**：新增拦截器消费断言如实暴露当前无外网请求被发起。这是测试断言忠实于裁决后暴露的稳定红，属产品候选，交主控按消耗额度链授权后续接 Astra 归因；本单不做归因。
3. **640 红态与纠偏前一致**：阶段诊断仅改善可观测性（末次诊断停在写盘 tier=2），断言本身未变，两例仍为稳定红，需产品整改后复验。
4. **801/25 旧红态**：本单未执行，按前次报告保留，产品整改后多轮复验。
5. 未修改共享产品、测试、构建物与生产库；未启停生产服务；未提交。全量 Node 回归、原件/结构检查、五项门禁、构建实机验收、矩阵切换均不在本单范围。

## 7. 证据索引

- 报告：本文件
- 环境/基线：`phase2-gates-red-recheck/env/{worktree-copy-compare.txt,crlf-whitespace.txt,git-diff-check-tests.txt,copy-dist-state.txt}`
- 原始命令与输出：`phase2-gates-red-recheck/logs/{four-files.result.json,four-files.stdout.log,four-files.stderr.log,crlf-adjacent.result.json,crlf-adjacent.stdout.log,crlf-adjacent.stderr.log}`
- 执行脚本：`phase2-gates-red-recheck/run-recheck.ps1`


