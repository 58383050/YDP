# Group 验证工具入口纠偏交付｜四层验证 L1/L2/L3

日期：2026-12-19
性质：已实施并完成本单允许的 L0、工具测试红绿、真实 L1 样本、工具域定向回归与最小合成仓库 L2/L3 顺序负例；未执行全量 Node、完整 E2E、真实 L2/L3、生产启停或真实桌面实机。
基线：当前工作树（HEAD `d3ab260`，含其它并行任务改动）；只对本单获批路径负责。
额度模式：节省额度链。
授权依据：`artifacts/B03/circle-y123-20261218/approval-four-level-validation-implementation.md`。

## 结论

已修正两处入口缺陷，并补齐本单明确要求的两个边界：

1. **L1 真正隔离**：测试不再以源仓库为 cwd、继承本机 `R275_*`/代理并读取根 `config.json`。L1 在系统临时目录复制隔离副本，清除继承的 R275 配置/数据/凭据变量与代理变量，显式给出独立数据、库、端口、截图、运行根与构建根；根 `config.json`、`.env*`、`.data`、`dist`、生产截图与历史副本不进入副本。
2. **构建顺序修正**：L1 选中测试的本地 import 闭包引用 `dist/web` 时，先在隔离副本构建一次再跑测试；L2/L3 固定为“唯一构建 → 全量 Node → 受影响/完整浏览器复用同一 `dist/web`”，不再先跑无 dist 的 Node 全量、也不重复打包。工具域测试不因工具源码中的路径字符串被误判为需要构建。
3. **原件校验补齐 0.39.2**：`verifyOriginalRecord` 同时核验需求包、冻结 0.37.5 和当前 0.39.2 原件的真实字节与 SHA-256；三份均只读，未改字节。
4. **L3 人工证据降级为登记**：`--manual-evidence` 只记录路径、大小与 SHA-256，不再把退出码 3 改成 0；L3 自动机械门完成仍固定 `INCOMPLETE L3`，不得以人工文件冒充真实桌面实机。

本单未改产品代码、AGENTS、任务台账、验收矩阵、共享 `dist`、生产数据或凭据；未提交、未推送。

## 实际入口与参数

```powershell
node tools/validate.mjs l1 --path <变更文件> [--path ...] [--test <测试>...] [--negative <负例>...] [--evidence <目录>] [--workdir <目录>] [--keep]
node tools/validate.mjs l2 --batch B03[,B05,B06] --snapshot <新快照.json> --e2e <受影响spec>|--e2e none [--evidence <目录>]
node tools/validate.mjs l3 --batch B03[,B05,B06] --snapshot <新快照.json> [--manual-evidence <文件>] [--evidence <目录>]
```

npm 快捷入口不变：`validate:l0`、`validate:l1`、`validate:l2`、`validate:l3`、`test`、`test:e2e`。

L1 自动化行为：

- 源工作树只做 `git diff --check`、暂存区检查与 20 KB 检查；测试在隔离副本运行。
- 隔离环境清除继承的 `R275_*` 与 `HTTP(S)_PROXY/ALL_PROXY/NO_PROXY` 等变量；仅保留 `R275_JXL_DECODER`、`R275_PYTHON`、`R275_MIHOMO_BINARY` 这类工具路径。
- 自动分配 15199–15498 的独立端口；`R275_DATA_DIR` 指向本轮证据目录下 `node-data`，库、截图、运行根、`R275_E2E_WEB_ROOT` 同轮独立。
- 根 `config.json` 不复制；子测试读取 `loadConfig()` 时得到隔离环境值或空配置，不会拿到生产 `credentialKey`。
- 选中测试或其本地 import 闭包出现 `dist/web` 时，先在隔离副本构建一次；`tests/tools` 与 `tools/` 的工具自身路径字符串不触发构建。

L2/L3 固定顺序（`tools/validate.mjs:242`、`:246`、`:264`）：

1. 结构、原件、契约快照与测试发现检查；
2. 隔离副本唯一 `npm run build`；
3. 同一副本 `npm test` 全量；
4. 受影响/完整 Playwright 复用同一 `dist/web`；
5. L3 即使通过机械门且有 `--manual-evidence`，仍返回 3（`manual-required`）。

## 实际命令、退出码与耗时

| 命令/样本 | 退出码 | 耗时 | 结果 |
|---|---:|---:|---|
| 红态：`node --test --test-concurrency=1 tests/tools/validation-plan.test.mjs tests/tools/validation-runner.test.mjs` | 1 | 12,702 ms | 20 项中 14 过、6 败；L1 隔离/构建、L2 顺序、L3 人工门、0.39.2 共 6 项真实红 |
| 绿态：同两条工具测试 | 0 | 14,271 ms | 20/20 通过 |
| `node tools/validate.mjs l0 --path ...`（6 个获批路径） | 0 | 681 ms | 双 diff PASS；20 KB checked=5、超限 0 |
| `node tools/validate.mjs l1 --path tools/... --path tests/tools/...` | 0 | 49,407 ms | 隔离副本、未构建；Node tests=85 pass=85 fail=0 skipped=0；端口 15245 |
| `node tools/validate.mjs l1 --test tests/integration/b12/888-preview-detail-rotates.test.mjs` | 0 | 34,790 ms | 命令顺序 `build → node-test-l1`；tests=1 pass=1；端口 15451 |
| 工具测试内最小合成仓库 L2（`--e2e none`） | 0 | 约 5.2 s（用例内） | `build → node-test-full`；`build-count.txt` 仅 1 行 |
| 工具测试内最小合成仓库 L3（含桩 Playwright） | 3 | 约 4.9 s（用例内） | `build → node-test-full → playwright`；`status=manual-required`；人工文件 SHA 已登记但未转 PASS |

真实 L1 两次运行前后，共享 `dist/web/index.html` 时间戳均为 `2026-12-19T11:32:36.0657349Z`，证明构建只写隔离副本。

## 负例与回归覆盖

- **继承配置/环境不进入 L1**：父进程注入 `R275_DATA_DIR=C:/prod-data`、`R275_CREDENTIAL_KEY=production-secret`、`R275_PORT=3001`、`R275_E2E_WEB_ROOT=C:/prod-dist`、`HTTP(S)_PROXY`；根 `config.json` 写入生产密钥；子测试实测 `config.credentialKey === undefined`、`dataDir` 等于本轮证据 `node-data`、`cwd` 等于隔离副本、代理变量不存在。
- **端口/数据独立**：上述测试同时断言 `R275_PORT !== 3001`、`R275_E2E_WEB_ROOT` 指向隔离副本 `dist/web`，实测 L1 端口分别为 15245、15451。
- **依赖 dist 的顺序真实可执行**：最小合成仓库的 Node 测试直接读取 `dist/web/index.html`；L1 先构建后测试通过，根仓库不产生 `dist`。
- **构建仅一次**：L1 构建计数 1；L2/L3 构建计数 1，命令序列中只有一次 `build`，浏览器步骤没有再次打包。
- **L3 人工门**：合成仓库 L3 机械门与桩浏览器均通过，提供 `manual.md` 后仍退出 3、`status=manual-required`；报告只登记文件 SHA-256，不写实机 PASS。
- **原有工具测试保持**：工具域当前 85/85 全绿；其中包含原 80 项与新增 5 项。历史上被隔离副本排除的两份只读历史夹具已按精确路径补入，未放宽到整目录历史副本。

## 原件核验

`verifyOriginalRecord` 实测同时核验：

- 需求包 `_intake/R275_D018_package.zip`：1,037,045 B，SHA-256 `7015faa2e05bcfa9e81d1739eb7e4615b8b870d8b2277df4334464b04b0558ec`；
- 冻结代码原件 `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js`：469,175 B，SHA-256 `c2e1aee9f250f17069e2dda5e74b00f4c5da7d20fb88faea0ac4e42ea75696cc`；
- 当前 UI 原件 `sources/Yande.re 瀑布流浏览-0.39.2.user.js`：723,781 B，SHA-256 `38f2eba1c310761f4782ef963fffa9f7e1de0dfe0f7ba917dbef24483dd4511e`。

三者任一字节或 SHA 不符，`current-ui-userscript`/`frozen-code` 检查即失败；原件未写。

## 五项最高要求自检

1. **功能完整**：两个入口缺陷均有红态、绿态与真实命令证据；0.39.2 与 L3 人工门均有实际失败/通过样本；未虚构全量 L2/L3 或实机通过。
2. **模块化**：`validation-plan.mjs` 负责规划、发现与构建依赖判断；`validation-runner.mjs` 负责隔离、原件、执行与证据；`validate.mjs` 只做组合。无新增 `extends`，无新增模块级可变状态；三个工具文件均小于 20 KB。
3. **禁止补丁套补丁**：隔离环境由 `buildIsolatedEnv` 单一实现，端口由 `findFreePort` 单一来源，构建依赖由 `testsRequireBuild` 单一判断；L2/L3 不保留旧“先测试后构建”旁路。
4. **禁止给不存在的东西加判定**：未给人工证据增加“真实”判定；L3 反而取消人工文件转 PASS；未对已由 Playwright 保证的统计重复造断言；未加无调用方导出。
5. **留下修改空间**：规划/执行/组合分离；后续调整端口范围、构建触发或证据字段只需改对应层；产品与业务断言未动。

## 已执行与未执行

已执行：

- L0 双 diff 与 20 KB；
- 20 项工具测试红态/绿态；
- 工具域 L1 85/85；
- 真实 `888-preview-detail-rotates` L1 构建+测试；
- 最小合成仓库 L1/L2/L3 顺序、构建一次、L3 人工门负例；
- 真实 0.37.5/0.39.2/需求包字节与 SHA 核验。

未执行：

- 整仓全量 Node；
- 完整 Playwright/完整 E2E；
- 真实 L2/L3、生产启动/停止/重启、生产库读取或改写；
- 真实桌面「启动瀑布流」快捷方式、T+0/5/10/15 实机采样、逐站逐口限流核算、五项人工审查终局；
- 任何生产凭据、Cookie、真实用户数据或共享 `dist` 构建写入。

## 证据路径

- 红态工具测试：`artifacts/B03/circle-y123-20261218/four-level-validation-entry-correction/red-tool-tests.log`、`.exit`
- 绿态工具测试：`green-tool-tests-final.log`、`.exit`
- 最终 L0：`l0-final2/validation.json`、`run.log`
- 工具域 L1：`l1-tools-final2/validation.json`、`logs/node-test-l1.log`
- 真实 888 L1：`l1-real-888-r2/validation.json`、`logs/build.log`、`logs/node-test-l1.log`
- 原件真实字节/SHA 终验：`original-record-final.json`、`original-record-final.exit`
- 首次工具域失败（历史夹具缺失）：`l1-tools-regression/validation.json`
- 修正后工具域复验：`l1-tools-regression-r2/validation.json`

## 主要改动文件

- `tools/validate.mjs`：L1 隔离副本与环境、构建依赖判断、L2/L3 先构建、L3 固定人工门。
- `tools/lib/validation-runner.mjs`：隔离环境清变量与独立端口/截图/构建根、0.39.2 原件核验、精确历史夹具、人工证据报告措辞。
- `tools/lib/validation-plan.mjs`：`testsRequireBuild`、L3 人工证据参数限制、用法说明。
- `tests/tools/validation-plan.test.mjs`：最小合成仓库 L1/L2/L3 真实 CLI 负例。
- `tests/tools/validation-runner.test.mjs`：隔离环境、0.39.2/0.37.5/需求包真实核验。
- `docs/validation.md`：L1 隔离、构建顺序、L3 人工门与原件核验说明。

未改 `package.json`、`playwright.config.js`、`tests/e2e/fixtures/proof.js`；本轮无需追加授权路径。
