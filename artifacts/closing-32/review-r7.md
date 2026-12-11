# CLOSING-32 独立审核 r7

## 候选与范围

`BATCH=B03`，`SEQ=25`。以同席位 `review-r6.md` 为增量基线，复核 `rem-r6.md` 的 F-12、改动的直接消费方、B03 账目及全仓门禁。Git HEAD 为 `3ce67c27084b45fe19090d47ad3da1e271e9fa73`。`src/`、`tests/` 和三份账目共 1787 个已跟踪或未忽略路径，逐文件 SHA-256 清单指纹为 `80af5723ea05c5efcbc75a6467556aa6ab4cd4381f3d3c5f6a5328b1353dee52`。`rem-r6.md` 的 SHA-256 为 `aef3e2a0221fa74714091fc778b45551dae2e4a511d675a3d1467a7941668a49`。

## F-12 复核

义务对照为需求包 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json` 中的 G-CAND-155、162–165（983、1025–1043 行）。恢复需可靠确认所获响应为原账号的正常主页。

### 上轮反例已修复，保存主页判断仍存在误恢复（REVIEW §1.1、§1.5）

使用 `tests/integration/account-health/_fixture.js` 的回环 HTTP 和临时库，为 D 账号 `db-3` 记录已核实的 `/users/123`。调用真实 `POST /api/accounts/<id>/action` 停用，推进时钟后调用 `runDueProbes()`。下表每例独立建库，停用返回 200，探活真实请求 `/users/123`，响应为 HTTP 200。

| 页面 | 独立实测 |
| --- | --- |
| r6 的带账号标识维护标题、注释旧标题、他人账号标识前缀三例 | 各为 `uncertain`，保持 `disabled`，`nextDueAt=1703196800000` |
| 正常对照，`<title>db-3 - Danbooru</title>` 与可见 `<h1>db-3</h1>` | `success`，转为 `active`，`nextDueAt=0` |
| 同一标题，正文仅有 `<h1 hidden>db-3</h1><h1>Scheduled maintenance</h1>` | `success`，转为 `active`，`nextDueAt=0` |
| 同一标题，正文为 `<template><template></template><h1>db-3</h1></template><h1>Scheduled maintenance</h1>` | `success`，转为 `active`，`nextDueAt=0` |
| 同一标题与可见账号标题仍在模板中，主内容为 `The profile could not be loaded. The service is temporarily unavailable.` | `success`，转为 `active`，`nextDueAt=0` |
| 正常页面中在真实 `<h1>db-3</h1>` 前保留 `<h1 hidden>previous</h1>` | `uncertain`，保持 `disabled`，`nextDueAt=1703196800000` |

`src/server/account-health/page-identity.js:262–269` 实际取第一个被扫描到的 `h1`，不核其 `hidden` 属性，也没有可见性判定，与候选承诺的「首个可见一级标题」有差异。`:105–107,209–212` 用 `rawTextEnd` 遇到第一个同名结束标签即停止跳过，不能识别嵌套模板的外层边界。第三个误恢复用例表明，即使两个标题真的可见，它们也可能来自错误页保留的同一布局。只核这两个前缀无法确认主页面加载正常。`probe-verdict.js:94–105` 据此放行，`probe-runner.js:57–71` 解除停用、停止本次复检计划。三个误恢复均属于 r6 已登记的证据模型缺口，沿用 `REVIEW.md` §4.1 熔断。上述请求均未访问外部平台。

### 本轮共享扫描器使 P 站已支持的主页证据读面回归（REVIEW §1.2）

`src/server/account-health/page-identity.js:33–49` 对 `>` 与 `/>` 返回相同形状。`:209–212` 对 `<svg .../>` 仍按需要寻找 `</svg>` 的块处理，`:89–99` 找不到结束标签即跳到文末。`preloadData()`（`:217–221`）经本轮替换的扫描器消费该结果，后方真实 `meta` 不再进入二次核验。

以已有 946⑤ 用例承载的正文 `meta` 形态和 UID `18026`，在 `<body>` 内把 `<svg viewBox="0 0 1 1"/>` 放在真实 `preload-data` 前。独立对照 Git HEAD 的现行工程 P 站核验函数和候选 `confirmHomepageIdentity`，二次查询只注入本地回执。无 SVG 与有显式 `</svg>` 两个对照均 `urlConfirmed=true`，访问一次 `/ajax/user/18026`。自闭合 SVG 时，HEAD 仍 `urlConfirmed=true` 且访问一次该查询，候选返回 `{urlConfirmed:false,reason:'not_normal_homepage'}` 且查询次数为 0。这是本轮把 P 站读取接入新扫描器后的联动回归。

## 账目与结构

按 `rows-update-r6.json` 核对 seq 148、156、158。实现位置、验收计划、证据和状态在 `fill.json`、`rule-table.md` 与验收矩阵均一致，两组逐字段比较各 3/3。矩阵共 555 行，原件 536 行的前六列全部一致。

`contract-snapshot-rem-r6.json` 有 520 个模块、31 个状态持有者。本轮 `page-identity.js` 的两个导出仍仅在 `probe-verdict.js:8,87,98` 使用，分别为 P 站和保存主页提供同一类输出，即账号主页身份判断所需的页面证据。移除该职责时两条调用都失去响应页证据。无新增导出、继承或模块级可变状态，既有 `review-revision` 登记仍在。词法共用已经建立，产生了上述直接消费方回归。

## 门禁

| 验证 | 独立实测 |
| --- | --- |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B03` | 退出 0，`PASS BATCH-TABLE B03`，196 条，151 已实现／30 未实现／15 待依赖 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=2141` |
| `src/`、`tests/` 按 Git 钩子的代码后缀筛选大于 20000 B | `CODE_COUNT=0`，最大代码文件 `tests/integration/waterfall/view.test.js` 为 19926 B |
| 定向串行 | B03 单元与集成、账号健康单元与集成、946⑤ 词法和生产 `baseUrl`、835 主页证据、831 旧式主页校验，共 80 个文件，`tests 383 / pass 383 / fail 0 / skipped 0`，退出 0，38414.7019 ms。 |

全仓 `node --test --test-concurrency=1` 使用 Node v24.21.0、`rg` 15.2.0，在测试进程内清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`。JXL 恢复模式用例再次停在 `tests/integration/image/80-desktop-entry-jxl.test.mjs:114–120` 的 Windows 清理钩子。另用自行创建的短期子进程复测 `taskkill /T /F`，实得退出 1、`ERROR: Access denied`。确认本轮 JXL worker 的 `npm start --silent` 子进程链、回环监听及 `/api/health` 返回 `db_corrupt` 后，仅对该临时测试子服务执行 `Stop-Process`。原命令随后输出 `✔ 80 npm start 在解码器缺失时仍能进入数据库恢复模式 (55442.4464ms)`，并继续执行。

全仓原命令完成并退出 0，实得 `tests 3242 / pass 3241 / fail 0 / cancelled 0 / skipped 1`，810630.1155 ms。全量未加跳过参数。

## 判定

F-12 仍阻断。r6 的三个具体现象已通过复测，F-12 的正常主页确认义务仍有实测误恢复，且本轮替换的扫描器使既有 P 站证据读面出现联动回归。功能完整未通过。其他四项在本轮导出面、调用方、依赖、状态归属和静态门禁的核对中没有新增阻断。该候选未满足五项同时成立。本轮写入限于审核报告。

CLOSING32_AUDIT_R7: FAIL
