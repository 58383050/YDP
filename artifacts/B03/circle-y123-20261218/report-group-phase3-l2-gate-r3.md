# R275 第三阶段 L2 独立门禁复验 r3（Group）

- 日期：2026-12-20（Asia/Shanghai）
- 席位：Group `group/group`
- 依据：`report-astra-phase3-last1-fix.md`、`report-group-phase3-l2-gate-r2.md`
- 结论：**NOT PASS**
- 原因：隔离快照全量 Node 回归退出码 `1`，仍有 `4` 项失败（分布于 `3` 个测试文件）；其余指定原件、结构、体积和空白检查均退出 `0`。

## 1. 范围与隔离

本轮只读产品、测试、配置、原件和台账，仅新增本报告及本轮证据目录；未修改代码或测试，未提交、未推送，未启动或重启生产服务，未访问或修改 `.data/r275.db`。

- 基线 HEAD：`88c5702e9ebdb11ae2f2e8bee975ef64387fabe3`；初始工作树有 `613` 个状态条目，暂存 diff 为空。
- 隔离快照：`D:\tmp\r275-phase3-l2-gate-r3-20261220-160535\repo`
- Node 数据目录：`D:\tmp\r275-phase3-l2-gate-r3-20261220-160535\data\node-full`
- Node 临时目录：`D:\tmp\r275-phase3-l2-gate-r3-20261220-160535\data\tmp-node-full`
- 隔离图库根：`D:\tmp\r275-phase3-l2-gate-r3-20261220-160535\data\library`
- 隔离构建物：`D:\tmp\r275-phase3-l2-gate-r3-20261220-160535\repo\dist\web`（本轮未重建）
- Node：`v24.21.0`；Python：`3.10.3`
- 环境：清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`、`NO_PROXY` 及大小写变体，清除既有 `R275_*`；设置独立 `R275_DATA_DIR`、`R275_LIBRARY_ROOT`、`R275_PORT=0`、`TMP`、`TEMP` 和 `R275_E2E_WEB_ROOT`。
- 快照不含 `.git`、`.data`；`artifacts` 下历史 `*.test.js`/`*.test.mjs`/`*.test.cjs` 副本为 `0`。
- 快照基线：排除 `node_modules` 后 `3,989` 个文件 SHA256；运行前后变更 `0`、缺失 `0`。
- 共享工作树在快照后检测到 `1` 个非产品/测试路径变更：`docs/workflow.md`；该文件不进入本轮快照，不改变 Node 运行基线。

## 2. 实际命令与结果

| 检查 | 实际命令 | 退出码 | 结果 |
|---|---|---:|---|
| 全量 Node | `node --test --test-concurrency=1 --test-timeout=120000` | **1** | tests `4118` / pass `4113` / fail `4` / skipped `1` / cancelled `0` / todo `0`；进程耗时 `1,478,833 ms` |
| 原件核查 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 0 | `PASS_PACKAGE_CHECKS_ONLY`；files `102`、G `536`、nonG `572`、do_not_reask `123`、byte_preserved_entries `38`、module_G_coverage `536`、old_implementation_payloads `0`、functional_tests_executed=`false` |
| 批计划 | `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7`；记录 `1120`、批次 `13`、判断性归属 `64` |
| 有效排期 | `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | 0 | `14 PASS + 1 预期 SKIP（S6 历史过渡）`；fail `0`；STATS 有效条款 `2313` / 来源覆盖 `1187` 行 / 原始 `1120/1120` / 历史后发 `19/19` / 最新裁决 `48` 行；55 项 / 1120 条 |
| B05 批表 | `node tools/verify-batch-table.mjs B05` | 0 | `PASS BATCH-TABLE B05`；T1–T7 全 PASS；表/计划 `153/153`；已实现 `118` / 不涉及 `2` / 待依赖 `25` / 未实现 `8` |
| 读者索引 | `node tools/verify-readers.mjs` | 0 | `ZERO_READER 0` / `TEST_ONLY 74` / 通过 `2390`；`PASS ZERO-READER keys=2464` |
| 20KB 体积扫描 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -match '^\.(js\|mjs\|cjs\|jsx\|ts\|tsx\|vue\|css\|scss\|sass\|less\|html)$' -and $_.Length -gt 20000 }` | 0（无输出） | 快照内同范围代码文件 `1,971`，超限 `0` |
| 空白检查 | `git diff --check` | 0 | 0 字节输出，无尾随空白或冲突标记 |

口径边界：

- 原件检查是包结构检查（`functional_tests_executed=false`），不是业务功能测试。
- 有效排期检查是结构与覆盖检查，不是业务语义验收；S6 是候选模式下的历史过渡跳过项，不计通过，也不构成失败。
- 读者索引是静态索引检查；B05 批表统计不代表第三阶段 L2 业务通过。
- 本轮未重建隔离构建物，Node 回归使用快照内现有 `dist/web`；本报告不代替发布构建验收。

## 3. 全量 Node 失败项（4 项）

以下失败均出现在本轮隔离快照全量运行中。随后在同一快照、独立数据目录逐文件复跑，三个文件均稳定退出 `1`。

1. `tests/integration/download/1030-visit-filename.test.mjs:31:5` — `71/1030 Y 选中响应 → 任务，缺分类不能借用旧卡片分类 gallery=false`
   - 断言位置：第 `43` 行。
   - 实际值：`M/yande.re 731 M group halo series untyped z.png`；期望值：`M/yande.re 731 M alpha group halo series untyped z.png`。
   - 文件复跑：`9 tests / 7 pass / 2 fail / 0 skipped`，退出码 `1`。

2. `tests/integration/download/1030-visit-filename.test.mjs:31:5` — `71/1030 Y 选中响应 → 任务，缺分类不能借用旧卡片分类 gallery=true`
   - 断言位置：第 `43` 行。
   - 实际值：`M/yande.re 731 M group halo series untyped z.png`；期望值：`M/yande.re 731 M alpha group halo series untyped z.png`。
   - 与上一项同文件复跑结果：`9 tests / 7 pass / 2 fail / 0 skipped`，退出码 `1`。

3. `tests/integration/identity/541-gallery-bound-name.test.mjs:8:1` — `541 verified Y survives changes to other sources and leaves the election on archive`
   - 断言位置：第 `20` 行。
   - 实际值：`dan`；期望值：`pixiv`。
   - 文件复跑：`1 test / 0 pass / 1 fail / 0 skipped`，退出码 `1`。

4. `tests/integration/platform/119-all-sites.test.mjs:17:1` — `119 full binding menu, distinct badges and folder election independent of binding order`
   - 断言位置：第 `28` 行。
   - 实际值：`null`；期望值：`SKY artist`。
   - 文件复跑：`4 tests / 3 pass / 1 fail / 0 skipped`，退出码 `1`。

上一轮 r2 的 `1030-booru-filename` 与 `821-worker-rate` 未出现在本轮失败清单中；但本轮全量门禁仍有上述 4 项失败，不能标记第三阶段 L2 通过。

## 4. 全量 Node 跳过项（1 项）

- `tests/integration/platform/504-gallery-verification.test.mjs:7` — `504 real X cookie through encrypted storage and native worker`
- 原因：未设置 `R275_X_COOKIE_FILE`；按隔离要求未使用真实 X 凭据。
- 该跳过不计通过，也不证明真实 X 凭据路径已验收。

## 5. 证据路径

- 全量 Node 原始日志：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r3/node-full.log`
- 全量 Node 汇总：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r3/node-full-summary.json`
- 全量 Node 执行元数据：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r3/node-full-result.json`
- 失败与跳过清单：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r3/node-full-failures.json`
- 失败文件复跑记录：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r3/failing-case-reruns.json`
- 快照元数据与完整性：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r3/snapshot.json`、`snapshot-integrity.json`
- 结构门禁汇总与日志：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r3/gates-result.json`、`original-check.log`、`verify-batch-plan.log`、`verify-schedule.log`、`verify-batch-table-B05.log`、`verify-readers.log`、`size-scan.log`、`git-diff-check.log`
- 隔离快照原始日志与元数据：`D:\tmp\r275-phase3-l2-gate-r3-20261220-160535\node-full.log`、`node-full-result.json`、`snapshot.json`

## 6. 未解决、缺测与下一步

- **未通过**：第三阶段 L2 r3 全量 Node 仍有 `4` 项失败，状态保持 **NOT PASS**。
- **未解决**：上述 `1030-visit-filename`（2 项）、`541-gallery-bound-name`（1 项）、`119-all-sites`（1 项）均稳定复现。
- **未执行**：本轮未执行浏览器 E2E、未重建隔离构建物、未做发布候选 L3、未访问生产服务或生产数据库。
- **下一步**：主控依据本报告失败清单安排整改；整改完成后重新进入独立全量 L2，取得 `node --test --test-concurrency=1 --test-timeout=120000` 退出码 `0` 前，不得将本阶段标记为通过。
