SECOND_REVIEW_FULL: FAIL/2

# CLOSING-13 独立二审 r1

审核对象为 B05 / seq 654 派单所列的 Danbooru 受控登录路径、浏览器启动器及直接消费方。候选 HEAD 为 `6acfbb24e42cc4c935c4ab981150941919e55cc6`，Node.js 为 `v24.21.0`。派单原文校验输出 `OK artifacts/closing-13/dispatch-review.md (11 lines)`。

| 核对文件 | 字节数 | SHA-256 |
| --- | ---: | --- |
| `src/server/platform/accounts/browser.js` | 5503 | `6c280e977e4a1901aad8c602b71bd95ccbdd6ce9f2843dda2337918122617c20` |
| `src/server/platform/accounts/login.js` | 17675 | `8a56c51ad206381394f18ac6973bbb05e2548a8ca67dc6db2860c5f7405e26f2` |
| `artifacts/closing-13/exec-report.md` | 2767 | `cc6e618feca2453f8be6447b4c28ebfd463aa2b513f35f1842ae0f6840556747` |

## 阻断项

### F-01 · 登录任务无实现和验收证据（REVIEW.md §1.1）

`artifacts/closing-13/exec-report.md:5`、`:22` 登记未修复且无产品改动及新增用例。独立执行 `git diff --exit-code HEAD -- src tests` 得到空输出、退出码 0，`git ls-files --others --exclude-standard -- src tests` 也无文件输出。

现行运行路径经 `src/server/platform/routes.js:44` 或 `:88` 进入 `src/server/platform/accounts/login.js:93`，继而在 `:122–133` 调用默认启动器，仍由 `src/server/platform/accounts/browser.js:16–30` 启动可见浏览器。登录流程从浏览器句柄读取 Cookie，再按平台核验并绑定（`login.js:145–160`、`:184–212`）。现有测试覆盖这一基线，现场 Turnstile 失败为用户报告，二审未连接生产站点，也未验证第三方真人验证结果。缺少修复候选与对应的可运行证据，功能完整判据不成立。

### F-02 · 派单序号与原件义务错配（REVIEW.md §1.1）

执行 `rg -n '^654,' ledger/BATCH_PLAN.csv` 得到 `655:654,GM-081,GM_F05.json,B05,file:GM_F05.json`。原件 `_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F05.json:1` 的第 15 条 GM-081 原文为「用户手动改变勾选画师范围时，瀑布流重新从顶部显示。」`artifacts/B05/rule-table.md:79` 也把该项落在既有瀑布流回顶实现及浏览器用例。

派单所述 Danbooru 登录问题须独立追踪。已有 `tests/integration/platform/654-port-login-timeout.test.mjs:7` 虽带 654 前缀，断言的是 Pixiv 代理口登录超 5 秒后仍能核验并绑定，不能作为 GM-081 或 Danbooru 本次任务的证据。账目归属由主控校正，GM-081 的既有状态未在本轮复判。

## 结构核查

| 项目最高要求 | 本轮核查 |
| --- | --- |
| 1. 功能完整 | F-01、F-02 阻断。 |
| 2. 模块化 | `browser.js:16` 唯一导出由 `login.js:17,79` 接入。句柄的 Cookie、页面观测、账号资料、关闭分别有 `login.js:145,153,55/185,241` 的消费点，均随受控登录会话职责一同移除。登录流程状态在 `login.js:80–83` 登记并由其闭包持有。本轮无新增依赖、继承或状态，`CODE_COUNT=0`。 |
| 3. 禁止补丁套补丁 | 静态核对确认启动与账号绑定沿用上述调用链，本轮无第二实现。 |
| 4. 禁止给不存在的东西加判定、校验 | 启动器句柄均有生产消费点。本轮无新增公开接口、判定或回退分支。 |
| 5. 必须留下良好的修改空间 | 启动器通过 `login.js:79,127` 的函数注入接入，登录方通过句柄消费会话行为。本轮无新增耦合或事实副本。 |

## 独立运行门禁

| 命令 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1` | 退出码 0，`tests 2669`，`pass 2668`，`fail 0`，`cancelled 0`，`skipped 1`，`todo 0`，`duration_ms 521295.936` |
| `Get-ChildItem -LiteralPath src,tests -Recurse -File` 按提交钩子代码后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`。未筛后缀时 `ALL_COUNT=103`，为 101 个 PNG 和 2 个 JSON。 |
| `node tools/verify-batch-plan.mjs` | 退出码 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出码 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B05` | 退出码 0，`PASS BATCH-TABLE B05` |
| `node tools/verify-readers.mjs` | 退出码 0，`PASS ZERO-READER keys=1881` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出码 0，`PASS_PACKAGE_CHECKS_ONLY`，`files=102`，`zip_compared=true` |

## 结论

现有基线门禁通过。CLOSING-13 的登录修复无交付及对应证据，派单里的 seq 654 与原件义务错配，阻断本轮验收。

CLOSING13_AUDIT_R1: FAIL
