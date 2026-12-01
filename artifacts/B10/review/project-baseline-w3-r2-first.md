FIRST_REVIEW_INCREMENTAL: PASS

# B10 W3 r2 增量一审

## 候选与范围

`node D:/tmp/b05-fp.cjs` 实测 `FILE=1223 BYTES=87131`，`SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`，与派单一致。范围为 Y1–Y4，全量门禁归二审。

Node `v24.21.0`。在 `D:/tmp/b10-w3-r2-first-4a1237cc/candidate` 复制候选源码、用例、依赖与包配置，复测指纹一致。运行器使用隔离临时目录和用户配置目录，按白名单传入宿主环境，并预加载回环出站守卫。数据库由各用例新建。比较基准为 r1 隔离候选，实测 `FILE=1223 BYTES=87131`、`SHA=16abe2079f1c23ce369faf05b1a81835b4759846bb0f34508831cc4705b33f23`，与 r1 报告一致。

## Y1 · F01 持久化计数与真实 SSE

**PASS，F01 闭合。** 问题类别为跨层事件契约断裂，同根因涵盖普通保存与偏好包应用。seq 515 对应 `ledger/BATCH_PLAN.csv:516` 与权威原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json:4720`。原件要求显式提交、三序统一生效、未改组保留及失败保护。

`src/server/identity/names.js:25–35` 保留胜出来源比较，并经仓储接口比较写入前后的现用名。`src/server/identity/repository.js:72–77,126–136` 提供现用名读取和同名写入短路。`src/server/settings/routes.js:15–17,29–31,44–47` 和 `src/server/settings/preference-package.js:104–118` 经 `src/server/platform/priority.js:116–126` 共用调序回调。`src/server/http/routes.js:84–89` 仅在改名计数大于零时调用注入的 `publishPanel`，`src/server/main.js:79–83,348,384` 装配原有广播器与事件名。

独立探针 `sse-probe.test.mjs` 启动真实 `main.js`，在临时 SQLite 中经真实适配器验收把 K 从待验收转为启用，验收服务只绑定回环。四案各开独立应用进程与 SSE 连接，确认收到 `: connected` 后才保存。请求返回后调用现有的通知暂缓入口，等待同一 SSE 连接的 `notifications-changed` 标记。改名发布同步写入同一连接，因此按帧顺序计数标记前的全部 `panel-changed`。四案均核对回读名称序、未改的图片与标签序及 SQLite 现用名行。

| 实测入口 | HTTP | 胜出来源 | SQLite 现用名 | `panel-changed` |
| --- | --- | --- | --- | --- |
| `PUT /api/settings/source-priorities`，同名 | 200 | Y → K | `id/name/kind/source` 全部相同 | 0 |
| `PUT /api/settings/source-priorities`，改名 | 200 | Y → K | `Y display` → `K display` | 1，`{"kind":"name-priority"}` |
| `POST /api/settings/preference-package/apply`，同名 | 200 | Y → K | `id/name/kind/source` 全部相同 | 0 |
| `POST /api/settings/preference-package/apply`，改名 | 200 | Y → K | `Y display` → `K display` | 1，`{"kind":"name-priority"}` |

`python -B D:/tmp/b10-w3-r2-first-4a1237cc/run-review.py y1` 在副本执行 `node --test --test-concurrency=1 --test-reporter=tap ../sse-probe.test.mjs tests/integration/settings/515-name-priority-notice.test.mjs`。实测 **6 pass / 0 fail**，exit 0。仓内两例包含只改图片序、写入失败回滚、两人同时改名只发一帧和原序重复保存。初稿探针把 SQLite 中新来源键预期写成了小写，按仓储契约改为 `K` 后复跑。初稿日志保留，结论使用复跑结果。[绿态日志](D:/tmp/b10-w3-r2-first-4a1237cc/y1-sse.tap:3)

`python -B D:/tmp/b10-w3-r2-first-4a1237cc/run-review.py red` 仅在副本替换 r1 的 `identity/names.js`，对相同的六例得到 **3 pass / 3 fail**，exit 1。两个独立同名反例各误发 1 帧，仓内新增反例同样在首项零帧断言失败。两案真实改名依旧各发 1 帧。对照结束恢复副本原文件，指纹复核一致。[红态对照日志](D:/tmp/b10-w3-r2-first-4a1237cc/y1-red.tap:3)

r1 W01 是人工延迟外键下的事务提交时序观察。本轮修改计数语义，沿用 r1 的非阻断登记。

## Y2 · F02 下载用例等待

**PASS，F02 闭合。** 问题类别为测试同步失稳，同类根因是用固定事件循环轮数等待线程池工作完成。三处改用同一个 `reach(repo, taskId, status)`。该 helper 实读任务行，以目标状态结束，10 秒仍未达标则报告实际状态、重试次数和最后错误。[共享等待](<D:/program files/tools/codeg-YDP/tests/_download-task-wait.mjs:6>)

| 文件及等待位置 | 实际等待目标 | 与 r1 逐字节相同的断言数 |
| --- | --- | --- |
| `tests/unit/download/720-file-read-error-retry.test.js:57,69` | 同任务 `failed` → `completed` | 10 |
| `tests/unit/download/720-reject-release-retry.test.js:75,90` | 同任务 `failed` → `completed` | 10 |
| `tests/integration/download/728-keyless-version-queue.test.js:83–84` | 新旧两条任务各到 `completed` | 8 |

与 r1 的字节比较及逐文件 diff 核对了全部 28 条断言及其消息，重试调度、释放传输和业务断言都保留。读取任务终态后，`src/server/download/runner.js:94–122` 的同一同步段已经执行写入登记或排重试，并归还执行槽。共享 helper 与 r1 字节一致。

`python -B D:/tmp/b10-w3-r2-first-4a1237cc/run-review.py y2` 在副本连续三轮执行 `node --test --test-concurrency=1 --test-reporter=tap` 加上表三个文件。三轮各 **3 pass / 0 fail / 0 skip**，均 exit 0。[第 1 轮](D:/tmp/b10-w3-r2-first-4a1237cc/y2-download-1.tap) · [第 2 轮](D:/tmp/b10-w3-r2-first-4a1237cc/y2-download-2.tap) · [第 3 轮](D:/tmp/b10-w3-r2-first-4a1237cc/y2-download-3.tap)

## Y3 · 本轮 Diff 与直接消费方

**PASS。** 对 r1 候选逐文件比较，本轮 11 个指定文件有 5 个字节变化，即 `identity/names.js`、`515-name-priority-notice.test.mjs` 和三份下载用例。 `http/routes.js`、`main.js`、另外三个 `515-*.test.mjs` 及共享等待 helper 的字节与 r1 完全相同。计数的唯一生产读者为 `src/server/http/routes.js:87`，存量来源键用例把 `applyNameOrder` 作为回调传入。真实进程按原接线装配，`src/web/shell/stream-wiring.js:15–21` 仍消费同一事件契约并触发通知修订与面板重读。

- 原样依赖守卫 `tests/unit/account-health/dependency-direction.test.js` 与 r1 的 SHA-256 同为 `2259b9688495d092dce09786d6915893cee2dcb69a36aee96611bdc79334c728`。实测 **8 pass / 0 fail**，exit 0。守卫核对广播器无 import、服务端唯一直接导入者为 `main.js`，服务端 import 图无环。[依赖守卫日志](D:/tmp/b10-w3-r2-first-4a1237cc/y3-dependency-direction.tap:51)
- 定向回归实测 **57 pass / 0 fail / 0 skip**，exit 0。覆盖四份 515 用例、偏好包 HTTP、共享真实进程夹具的 504 登录状态、账号健康 SSE 和前端事件接线。覆盖 `createRoutes` 的直接夹具消费方（526 路由、746 封面、756 恢复过滤及两个 1105 退出用例），也覆盖共享等待的两个既有消费方（720 尺寸门禁和 721 无键换版）。可复现命令为 `python -B D:/tmp/b10-w3-r2-first-4a1237cc/run-review.py y3`，运行器内列明传给 `node --test --test-concurrency=1 --test-reporter=tap` 的文件。[定向回归日志](D:/tmp/b10-w3-r2-first-4a1237cc/y3-consumers.tap:345)

## Y4 · 五项判据

| 判据 | 本轮结论与依据 |
| --- | --- |
| 1 · 功能完整 | **PASS**。seq 515 两条真实入口对同名与改名分别实测 0 帧和 1 帧，隔离红态证实新增用例能拦 F01。F02 的三轮状态等待与业务断言均通过。证据见 Y1–Y3。 |
| 2 · 模块化 | **PASS**。命名逻辑只调用仓储公开的 `currentName`、`setCurrentName` 及既有查询接口，HTTP 装配依赖注入的发布签名，直接调用方见 Y3。按共灭核对，`identity/names.js` 的现用名解析、来源名重算、改名和别名查询及处置都归画师名称生命周期，移去该职责时这些输出一起失效。`createRoutes` 的输出归 HTTP 路由装配，`main.js` 的两个 `publishPanel` 接点共用同一事件装配，下载 helper 的输出归任务状态同步。Diff 无 `extends`。对照 r1 归属快照的状态登记，`main.js:62` 字节相同，本轮计数和测试状态为调用局部变量。指定 11 文件逐一量尺，`SCOPE_CODE_COUNT=0`，最大 `main.js` 为 19,500 B。 |
| 3 · 禁止补丁套补丁 | **PASS**。计数在 `identity/names.js:25–35` 原路径修正，两入口共用原调序与发布链。仓储仍负责实际名称写入，三个下载用例各删除本地固定等待并复用既有 helper。 |
| 4 · 禁止给不存在的东西加判定、校验 | **PASS**。写前与写后的现用名比较直接覆盖已复现的同名跨来源情形，计数有路由真实读者，`reach` 有五个测试文件调用。本轮无新增公开面或兜底分支。 |
| 5 · 必须留下良好的修改空间 | **PASS**。名称变化事实取自仓储的现用名，当前规则只在仓储写入处判定同名。通知名与载荷沿用一条共享装配链。下载等待的判定、期限和超时报错集中在一处。 |

结论为 Y1–Y4 四项通过，F01 和 F02 均闭合。审核期间仅在仓内写本报告，探针及 TAP 日志保存在 `D:/tmp/b10-w3-r2-first-4a1237cc`。定稿前，工作区和隔离候选的指纹均复核为 `FILE=1223 BYTES=87131 SHA=9a196e4840c19fb9402c370fcd0d9c4828ce0bb88608ba3e78ac0c06fe03967b`。验证使用临时库、回环服务和本地模拟数据。

W3_FIRST_REVIEW_R2: PASS 4 / FAIL 0
