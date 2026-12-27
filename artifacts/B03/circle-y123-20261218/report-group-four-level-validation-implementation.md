# Group 验证工具整改交付｜四层验证入口

日期：2026-12-19
性质：已实施并完成本单允许的 L0、新工具定向测试、结构命令抽样与隔离 E2E 冒烟；未执行完整 L2/L3、完整 Node/浏览器全量或真实实机。
基线：当前工作树（HEAD `d3ab260`，含其它并行任务改动）；只对本单获批路径负责。
额度模式：节省额度链。

## 结论

已交付统一入口 `node tools/validate.mjs <l0|l1|l2|l3|e2e>`，把“选什么检查、怎么执行、如何隔离、留什么证据、怎样退出”分开实现；没有改产品代码、AGENTS、任务台账、验收矩阵、共享 `dist` 或生产数据，没有提交、推送，也没有执行任何旧审核工具或其中的凭据。

本单实测：

- L0：通过，0.552 秒，双 diff 与 7 个变更代码文件 20 KB 扫描通过。
- L1：通过，32.839 秒，8 个工具测试文件共 80 项全部通过。
- 两条新工具测试：15/15 通过（含 Windows 下 `npm test` 双 glob 真实发现、退出传播、隔离、端口改写与参数负例）。
- L2 结构命令清单抽样：11 项全部退出 0，总 7.432 秒；有效矩阵结构 E0–E8 通过（2308 条 / 1182 来源，仍非语义审核）。
- 隔离 E2E 冒烟：通过，41.855 秒；临时副本构建、启动服务、运行 `smoke.spec.js`，1 expected / 0 unexpected / 0 skipped / 0 flaky。

完整 L2、完整 Node 全量、完整 494 项浏览器、L3 真实桌面与 T+0/5/10/15 实机、生产只读采样均**未在本单执行**，不得把本报告当作业务验收 PASS。

## 新入口用法与范围

```powershell
node tools/validate.mjs l0 --path <本轮变更文件> [--path <文件>...] [--evidence <目录>]
node tools/validate.mjs l1 --path <变更文件> [--test <精确测试>...] [--negative <负例测试>...]
node tools/validate.mjs l2 --batch B03[,B05,B06] --snapshot <本轮新快照.json> --e2e <受影响spec>|--e2e none
node tools/validate.mjs l3 --batch B03[,B05,B06] --snapshot <本轮新快照.json> [--manual-evidence <实机证据.md>]
node tools/validate.mjs e2e [spec-file...] [-- <playwright-args...>]
```

npm 快捷入口：`validate:l0`、`validate:l1`、`validate:l2`、`validate:l3`；`npm run test:e2e` 走隔离 E2E wrapper。参数错误退出 2；真实失败退出 1；L3 机械门通过但未提供人工证据退出 3；正常通过退出 0。`--evidence` 不传时写入系统临时目录；`--keep` 保留隔离工作区。

### L0

- 只接受显式 `--path`，不把并行任务的改动混入本轮。
- 固定执行 `git diff --check`、`git diff --cached --check` 与本轮代码文件 20 KB 扫描。
- 按变更域选择 `verify-batch-plan`、`verify-schedule --effective`、`verify-batch-table`、`verify-readers`、`scan-no-detail-shell`、JXL/gallery/需求包检查。
- 累计超过 5 秒只打印 WARN 并保留实际检查，不自动删减；真实失败阻断。

### L1

- 从变更文件映射直接 import 测试、同域测试；支持 `--test` 直接消费方与 `--negative` 负例；没有映射到测试的 `src/`、`tools/` 变更直接失败。
- 固定 `node --test --test-concurrency=1 <显式文件...>`；保存退出码、耗时、tests/pass/fail/skipped 与测试文件清单。
- 目标 60 秒；超过目标打印 WARN 并保留完整执行，不自动截断或用超时当通过。

### L2

- 在临时目录复制隔离工作区，`node_modules` 以 junction/symlink 复用，不复制 `.git`、`.data`、`dist`、`artifacts` 历史副本、根 `config.json`、`.env*`、本地 `tmp`/`.tmp-*`/`test-results` 与日志残留。
- 子进程统一设置隔离 `R275_DATA_DIR`/`R275_LIBRARY_ROOT`，清除继承的 `R275_CREDENTIAL_KEY`、`R275_GALLERY_CONFIG`、`R275_X_COOKIE_FILE`、`R275_CLASH_RUNTIME_FILE`；需要密钥时只在隔离数据目录生成测试密钥。
- 隔离 data 内的 `credential.key` 是测试服务在隔离目录自行生成的本轮测试密钥，不是生产凭据；根 `config.json`、`.env*` 和 `.data` 未复制。
- 顺序：源工作树 diff/全代码 20 KB → 原件字节与 SHA-256 → 结构命令（`verify-schedule --effective` 已合并有效矩阵结构，不重复跑 `verify-effective-acceptance`）→ 显式新路径 `export-contract` 快照（只作索引）→ 校验 `npm test` 命令覆盖双 glob 并记录全量 Node 发现清单 → 隔离副本内 `npm test` → 隔离副本内 `npm run build` → 指定受影响 spec 或显式 `--e2e none`。
- `npm test` 真实命令为 `node --test --test-concurrency=1 "tests/**/*.test.js" "tests/**/*.test.mjs"`；当前工作树发现 1154 个测试文件。
- 任何结构失败、Node 0 测试/有失败、构建失败、缺 spec、选不到空闲端口、浏览器非 0 unexpected/flaky 都阻断。

### L3

- 运行 L2 机械部分，并固定运行完整 Playwright 套件；不接受 `--e2e` 子集或 `none`（参数校验直接退出 2）。
- 不启动、停止或重启生产，不读取或改写生产库，不把隔离副本冒充真实桌面启动链。
- 机械门通过但无 `--manual-evidence` 时退出 3；人工证据只记录路径、大小与 SHA-256，不判断其内容真实性。真实 L3 仍由 Group 按 AGENTS §7 执行。

### E2E 自动隔离

- 每轮选择 `127.0.0.1` 上空闲端口（15199–15498，避开本机 1024–15000 动态源端口段），在隔离副本内同步改写 `tests/e2e` 与 `playwright.config.js` 中的 `15199`；`reuseExistingServer: false`，不复用现有服务，不改源 spec。
- 数据、库、截图、构建根分别落在本轮证据/隔离目录；`proof.js` 不再回退共享 `artifacts/B03/screenshots`，未设置 `R275_E2E_SCREENSHOTS` 直接失败。
- 临时工作区运行后清理；本轮冒烟确认工作区已删除，证据和截图只留在指定证据目录。
- 复查共享 `dist/web/index.html` 时间仍为本单运行前（2026-12-19 19:32:36），本轮构建只写临时副本；生产 `.data` 未被任何验证命令作为输入或输出。

## 实际指令、退出码与结果

以下为本单实际执行命令与证据位置（时间受并行任务负载影响）。

| 命令/样本 | 退出码 | 耗时 | 结果 |
|---|---:|---:|---|
| `node tools/validate.mjs l0`（本单 9 个获批路径，证据 `l0-final9`） | 0 | 552 ms | 双 diff PASS；code-size checked=7，超限 0 |
| `node tools/validate.mjs l1`（工具源+两条新测试+配置，证据 `l1-final7`） | 0 | 32,839 ms | 8 个测试文件，tests=80 pass=80 fail=0 skipped=0 |
| `node --test --test-concurrency=1 tests/tools/validation-plan.test.mjs tests/tools/validation-runner.test.mjs` | 0 | 2,566 ms | tests=15 pass=15 fail=0 skipped=0（证据 `tool-tests-final2.log`） |
| `node tools/validate.mjs --help` | 0 | 179 ms | 输出五层入口用法 |
| `node tools/validate.mjs l2 --batch B03 --snapshot tmp-x.json`（缺 `--e2e`） | 2 | <1 s | 参数拒绝，不写快照 |
| `node tools/validate.mjs l3 --batch B03 --snapshot tmp-x.json --e2e tests/e2e/smoke.spec.js` | 2 | <1 s | L3 固定完整浏览器，拒绝子集 |
| `node tools/validate.mjs l0`（缺 `--path`） | 2 | <1 s | 参数拒绝 |
| `node tools/validate.mjs e2e tests/e2e/nope.spec.js` | 1 | 11.7 s | 缺 spec 在执行 build 前失败，证据 `e2e-bad-spec` |
| `node tools/validate.mjs l3 --batch B03 --snapshot tmp-x.json --manual-evidence artifacts/does-not-exist.md` | 1 | <1 s | 人工证据不存在，执行前失败 |
| `node tools/check-dispatch.mjs --strict --approval-record artifacts/B03/circle-y123-20261218/approval-four-level-validation-implementation.md artifacts/B03/circle-y123-20261218/dispatch-group-four-level-validation-implementation.md` | 0 | <1 s | 五项头 11 行、`BATCH=B03,B05,B06`/`SEQ=473,661,80`/11 条 MUTATE、改法词 0 |
| 结构清单抽样（见下） | 0 | 7,432 ms | 11 项全部 PASS |
| `node tools/export-contract.mjs --out <新证据路径>` | 0 | 774 ms | `modules=591 ... missing=2 state=43`，仅索引 |
| Playwright `--list` | 0 | 7,582 ms | 494 tests in 122 files |
| `node tools/validate.mjs e2e tests/e2e/smoke.spec.js`（证据 `e2e-smoke-final6`） | 0 | 29,368 ms | build 19,087 ms；playwright 5,777 ms；expected=1/unexpected=0/skipped=0/flaky=0；端口 15461 |
| `npm run test:e2e -- tests/e2e/smoke.spec.js --evidence artifacts/B03/circle-y123-20261218/four-level-validation-implementation/e2e-npm-entry-final` | 0 | 33,022 ms | npm 参数转发正常；build 21,728 ms；playwright 6,785 ms；expected=1/unexpected=0/skipped=0/flaky=0；端口 15361 |

结构清单抽样（均在当前源工作树执行，日志在 `structure-sample/`）：

| 检查 | 退出码 | 耗时 | 结果 |
|---|---:|---:|---|
| `verify-batch-plan` | 0 | 359 ms | PASS V1–V7 |
| `verify-schedule --effective ... --coverage ...` | 0 | 566 ms | E0–E8 通过；有效条款 2308 / 来源覆盖 1182 / 原始 1120/1120 |
| `verify-batch-table B03/B05/B06` | 0 | 228/235/227 ms | 三批均 PASS |
| `verify-readers` | 0 | 3,139 ms | PASS ZERO-READER keys=2442（仅索引） |
| `verify-decision-ledger` | 0 | 156 ms | PASS（15 项） |
| `scan-no-detail-shell` | 0 | 167 ms | hits=0 |
| `npm run preflight:jxl` | 0 | 993 ms | JXL_DECODER_READY command=ffmpeg |
| `npm run gallery:check` | 0 | 1,006 ms | gallery-dl 1.32.22 |
| 需求包 `核查R275.py` | 0 | 356 ms | PASS_PACKAGE_CHECKS_ONLY；functional_tests_executed=false |

`export-contract` 的 `missing seq: 124,125` 是索引事实，不是本单通过或业务缺失结论。

## 独立测试覆盖

`tests/tools/validation-plan.test.mjs` 与 `tests/tools/validation-runner.test.mjs` 共 15 项，覆盖：

- 五层 CLI 参数、缺参/未知参数/未知层拒绝、L2 必须显式 `--e2e` 或 `none`、L3 拒绝子集；
- 路径越界（绝对路径、`..`）拒绝；L0 按变更域选检查且保留双 diff/20 KB；
- L2 结构只跑 `verify-schedule --effective`，不重复跑 `verify-effective-acceptance`；
- 全量 Node 发现 `.test.js`、`.test.mjs`、嵌套与 `tests/tools`，排除 `artifacts/`；
- 在临时 npm 包中真实执行双 glob 脚本：`.js`、`.mjs`、嵌套用例均被发现，非测试文件未执行（Windows 下验证）；
- L1 import/同域映射、显式负例、无映射失败；
- 子进程退出码原样传播、日志落盘、环境变量 `null` 清除、`NODE_TEST_CONTEXT` 不泄漏给子测试；
- 20 KB 扩展名边界；隔离副本复制/排除（含 `config.json`、`.env*`、`tmp`、`tmp-*`、`test-results`、日志、历史副本）；嵌套工作区不自递归；
- 原件字节/SHA-256 核验；E2E 独立 data/library/screenshots/webRoot；端口安全范围与改写只动 `tests/e2e`/配置；Playwright JSON 统计读取。

## 阶段锚点边界

- **B03 seq473（合作归属）**：本单只交付门禁入口，未执行该业务义务的验收测试或语义审定；由后续阶段 L2/L3 按有效矩阵取证据。
- **B05 seq661（启动可用）**：隔离 E2E 冒烟实际启动了临时服务端并验证首页 `app-shell` 可见，可作为“启动链路可运行”的入口样本；不等于完整启动业务验收。
- **B06 seq80（格式链）**：对应格式链测试在完整 Node 发现范围内（1154 个测试文件之一），本单未执行全量 Node，不能宣称该义务通过。

## 兼容性与影响

- `npm test`：保留原 `tests/unit`、`tests/integration` 的 `.test.js`，新增所有 `tests/**/*.test.js`、`.test.mjs`（含 `tests/tools`），并固定 `--test-concurrency=1`。此前未被旧命令运行的 `.mjs`/工具测试可能暴露既有失败，这是修正漏测的预期信号，不是本单新失败。
- `npm run test:e2e`：从直接 Playwright 改为隔离 wrapper；源 spec 与 `.local-verify.config.js` 未改；端口只在隔离副本改写；截图、数据和构建不再写共享目录。
- `playwright.config.js`：直接运行 `playwright test` 仍默认 15199；支持 `R275_E2E_PORT`；未设置时数据和截图落系统临时目录；`reuseExistingServer: false`。
- `tests/e2e/fixtures/proof.js`：移除共享截图目录回退；在 Playwright 配置或 wrapper 设置 `R275_E2E_SCREENSHOTS` 后正常工作。
- 旧审核工具、`tools/dispatch-agent.cjs` 等未纳入口、未执行、未修改，仍待另行清账。

## 五项最高要求自检

1. **功能完整**：本单每个明确实现项均有入口、实现位置与可运行证据；业务义务（seq 473/661/80）仍以阶段/终局证据为准。E2E 冒烟只覆盖隔离构建、服务启动与首页 shell 可见，不替代 B03 seq473 合作归属、B05 seq661 完整启动业务、B06 seq80 格式链语义验收。
2. **模块化**：`validation-plan.mjs` 负责纯规划/选择/发现/汇总，`validation-runner.mjs` 负责执行/隔离/证据，`validate.mjs` 只做组合根；依赖单向（CLI → runner → plan），无 `extends`，无新增模块级可变状态；所有新文件小于 20 KB。
3. **禁止补丁套补丁**：统一端口范围由 `E2E_PORT` 派生，统一测试 glob 由 `NODE_TEST_GLOBS` 单处提供并校验 `npm test` 实际脚本；不旁路、不覆写业务规则，不重复跑有效矩阵两份结构校验。
4. **禁止给不存在的东西加判定**：移除了未使用的导出/选项与空回退；L3 人工门不伪造生产/快捷方式/四轮采样；`npm run test:e2e` 不自动启动或重启生产。
5. **留下修改空间**：规划与执行分离，隔离、端口、证据各自成函数；产品与业务断言未改，后续可只替换执行层或增加阶段映射而不牵动规则实现。

文件体积（字节）：`tools/validate.mjs` 15,968；`validation-plan.mjs` 15,479；`validation-runner.mjs` 18,240；两条新测试 8,091 / 9,753；`docs/validation.md` 6,549；`playwright.config.js` 3,415；`proof.js` 3,091；`package.json` 1,344。

## 未执行与风险边界

- 未运行完整 L2（全量 Node 1154 个测试文件、全代码 20 KB/原件/结构、隔离构建与受影响浏览器）；历史全量 Node 约 23–26 分钟，需由 Group 在阶段门执行。
- 未运行完整 494 项 Playwright；只做了 1 项隔离冒烟与 `--list`。
- 未运行 L3 真实桌面「启动瀑布流」快捷方式、T+0/5/10/15 生产只读采样、逐站逐口限流核算、全量有效义务 2308 条人工审定；L3 入口不会自动重启生产，也不以退出 0 冒充完整 L3。
- 端口选择与 Playwright 启动之间存在极短竞态窗口；若端口被其它进程抢占，webServer 会失败并阻断，不会复用现有服务或产生假绿。
- 完整 E2E/Node 若依赖被清除的生产凭据环境变量，应按隔离要求创建测试夹具或如实记录跳过/失败；不得把生产 Cookie/配置拷入测试。
- 测试结构命令在源工作树抽样，非隔离 L2 内的全量执行；`verify-schedule --effective` 的 PASS 只是结构校验，不是 2308 条语义验收。
- 未修改 AGENTS/台账；主控需按本报告登记真实命令与后续 L2/L3 状态。

## 主要证据路径

- L0：`artifacts/B03/circle-y123-20261218/four-level-validation-implementation/l0-final9/`
- L1：`artifacts/B03/circle-y123-20261218/four-level-validation-implementation/l1-final7/`
- 两条新工具测试：`artifacts/B03/circle-y123-20261218/four-level-validation-implementation/tool-tests-final2.log`
- 结构命令抽样：`artifacts/B03/circle-y123-20261218/four-level-validation-implementation/structure-sample/`
- E2E 隔离冒烟：`artifacts/B03/circle-y123-20261218/four-level-validation-implementation/e2e-smoke-final6/`
- npm `test:e2e` 正常入口样本：`artifacts/B03/circle-y123-20261218/four-level-validation-implementation/e2e-npm-entry-final/`
- 错误 spec 提前失败负例：`artifacts/B03/circle-y123-20261218/four-level-validation-implementation/e2e-bad-spec/`
- 派单严格校验：`artifacts/B03/circle-y123-20261218/four-level-validation-implementation/dispatch-check.log`
- 首次端口 15199 冲突拒绝历史：`artifacts/B03/circle-y123-20261218/four-level-validation-implementation/e2e-smoke/`（环境冲突，非产品失败）

## 改动文件

- `package.json`：`test` 双 glob 全量脚本与 `test:e2e`/`validate:l*` 入口。
- `playwright.config.js`：数据/截图/构建根隔离与 `R275_E2E_PORT`。
- `tests/e2e/fixtures/proof.js`：禁止共享截图目录回退。
- `tools/validate.mjs`、`tools/lib/validation-plan.mjs`、`tools/lib/validation-runner.mjs`。
- `tests/tools/validation-plan.test.mjs`、`tests/tools/validation-runner.test.mjs`。
- `docs/validation.md`。
- 本报告与 `artifacts/B03/circle-y123-20261218/four-level-validation-implementation/` 证据。

未改产品代码、AGENTS、任务台账、有效验收矩阵、共享 `dist`、生产数据；未提交、未推送。
