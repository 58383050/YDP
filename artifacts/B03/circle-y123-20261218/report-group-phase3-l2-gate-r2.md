# R275 第三阶段 L2 独立门禁复验 r2（Group）

- 日期：2026-12-20（Asia/Shanghai）
- 席位：Group `group/group`
- 依据：`artifacts/B03/circle-y123-20261218/report-astra-phase3-l2-48-fix.md`、上一轮 `report-group-phase3-l2-gate.md`
- 结论：**NOT PASS**
- 原因：隔离快照全量 Node 回归退出码 `1`，仍有 2 项失败；其余指定的原件、结构、体积和空白检查均通过。上一轮 48 项失败未出现在本轮失败清单中，但本轮全量门禁仍未达到 exit 0。

## 1. 范围与隔离

本轮只读产品、测试、配置、原件和台账，仅新增本报告及本轮证据目录；未修改代码或测试，未提交、未推送，未启动或重启生产服务，未访问或修改 `.data/r275.db`。

- 隔离快照：`D:\tmp\r275-phase3-l2-gate-r2-20261220-153007\repo`
- Node 数据目录：`D:\tmp\r275-phase3-l2-gate-r2-20261220-153007\data\node-full`
- Node 临时目录：`D:\tmp\r275-phase3-l2-gate-r2-20261220-153007\data\tmp-node-full`
- 隔离图库根：`D:\tmp\r275-phase3-l2-gate-r2-20261220-153007\data\library`
- 隔离构建物：`D:\tmp\r275-phase3-l2-gate-r2-20261220-153007\repo\dist\web`
- Node：`v24.21.0`；Python：`3.10.3`
- 环境：清除 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY` 及大小写变体，清除既有 `R275_*`；设置独立 `R275_DATA_DIR`、`R275_LIBRARY_ROOT`、`R275_PORT=0`、`TMP`、`TEMP` 和 `R275_E2E_WEB_ROOT`
- 快照不含 `.git`、`.data`；快照内 `artifacts` 下历史 `*.test.js`/`*.test.mjs` 副本为 0
- 快照基线：3,009 个产品、测试、工具、原件、夹具和配置文件的 SHA256；运行前后变更 0、缺失 0；运行结束后共享工作树相对快照基线变更 0
- 本轮未重建构建物，Node 回归使用快照内工作树现有 `dist/web`；本报告不代替发布构建验收

## 2. 实际命令与结果

| 检查 | 实际命令 | 退出码 | 结果 |
|---|---|---:|---|
| 全量 Node | `node --test --test-concurrency=1 --test-timeout=120000` | **1** | tests 4113 / pass 4110 / fail 2 / skipped 1 / cancelled 0 / todo 0；进程耗时 1,471,642 ms |
| 原件核查 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 0 | `PASS_PACKAGE_CHECKS_ONLY`；files 102，G 536，nonG 572，do_not_reask 123，byte_preserved_entries 38，module_G_coverage 536，functional_tests_executed=false |
| 批计划 | `node tools/verify-batch-plan.mjs` | 0 | `PASS V1–V7` |
| 有效排期 | `node tools/verify-schedule.mjs --effective artifacts/acceptance/effective-acceptance.csv --coverage artifacts/acceptance/source-coverage.csv` | 0 | 14 PASS + 1 预期 SKIP（S6 历史过渡）；fail 0；STATS 有效条款 2313 / 来源覆盖 1187 行 / 原始 1120/1120 / 历史后发 19/19 / 最新裁决 48 行；55 项 / 1120 条 |
| B05 批表 | `node tools/verify-batch-table.mjs B05` | 0 | `PASS BATCH-TABLE B05`；T1–T7 全 PASS；表/计划 153/153；已实现 118 / 不涉及 2 / 待依赖 25 / 未实现 8 |
| 读者索引 | `node tools/verify-readers.mjs` | 0 | ZERO_READER 0 / TEST_ONLY 74 / 通过 2390；`PASS ZERO-READER keys=2464` |
| 20KB 体积扫描 | `Get-ChildItem src,tests -Recurse -File \| Where-Object { $_.Extension -match '^\.(js\|mjs\|cjs\|jsx\|ts\|tsx\|vue\|css\|scss\|sass\|less\|html)$' -and $_.Length -gt 20000 }` | 0（无输出） | 扫描 1969 个代码文件，超限 0 |
| 空白检查 | `git diff --check` | 0 | 0 字节输出，无尾随空白或冲突标记 |

口径边界：

- 原件检查是包结构检查（`functional_tests_executed=false`），不是业务功能测试。
- 有效排期检查是结构与覆盖检查，不是业务语义验收；S6 是候选模式下的历史过渡跳过项，不计通过，也不构成失败。
- 读者索引是静态索引检查；B05 批表统计不代表第三阶段 L2 业务通过。

## 3. 全量 Node 失败项（2 项）

1. `tests/integration/platform/821-worker-rate.test.mjs:9:3` — `821 D separate workers share the start clock before any response`
   - 失败位置：断言 `observed.every(gap => gap >= interval)`（第 45 行）为 false。
   - 全量运行日志：`D loopback gaps in ms [798,826,800]`，`D observed gaps in ms [799,813,814]`。
   - 隔离复跑：使用独立数据目录连续运行该测试文件 3 次，每次退出码 0、3/3 用例通过（D/G/R34，合计 9/9）。
   - 记录口径：全量门禁中的该次失败仍计入本轮失败，不因复跑通过改记为 PASS；现象具有时序敏感性，本轮不代替 Astra 作根因判断。

2. `tests/unit/download/1030-booru-filename.test.mjs:51:1` — `1030 首个标签本身超限也不能切开字符或突破上限`
   - 失败位置：第 54 行严格相等断言。
   - 实际值保留了超限首标签：`yande.re 731 画画…画画.png`；期望值：`yande.re 731.png`。
   - 隔离复跑：使用独立数据目录运行该测试文件 1 次，退出码 1，1 项失败；该失败稳定复现。
   - 记录口径：这是本轮全量门禁剩余的可复现失败项。

## 4. 全量 Node 跳过项（1 项）

- `tests/integration/platform/504-gallery-verification.test.mjs:7` — `504 real X cookie through encrypted storage and native worker`
- 原因：未设置 `R275_X_COOKIE_FILE`；按隔离要求未使用真实 X 凭据。
- 该跳过不计通过，也不证明真实 X 凭据路径已验收。

## 5. 证据路径

- 全量 Node 原始日志：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r2/node-full.log`
- 全量 Node 汇总：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r2/node-full-summary.json`
- 全量 Node 执行元数据：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r2/node-full-result.json`
- 快照元数据：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r2/snapshot.json`
- 结构门禁汇总：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r2/gates-result.json`
- 结构门禁日志：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r2/original-check.log`、`verify-batch-plan.log`、`verify-schedule.log`、`verify-batch-table-B05.log`、`verify-readers.log`、`size-scan.log`、`git-diff-check.log`
- 失败用例复跑：`artifacts/B03/circle-y123-20261218/phase3-l2-gate-r2/failing-case-reruns.json`、`case-821-worker-rate-1.log`、`case-821-worker-rate-2.log`、`case-821-worker-rate-3.log`、`case-1030-booru-filename-1.log`
- 隔离快照原始日志与元数据：`D:\tmp\r275-phase3-l2-gate-r2-20261220-153007\node-full.log`、`node-full-result.json`、`snapshot.json`

## 6. 未解决、缺测与下一步

- **未通过**：全量 Node 仍有 2 项失败，第三阶段 L2 保持 **NOT PASS**。
- **未解决**：`1030-booru-filename` 稳定复现失败；`821-worker-rate` 全量运行时失败、隔离复跑通过，仍需按门禁结果保留为剩余失败项。
- **未执行**：本轮未执行浏览器 E2E、未重建隔离构建物、未做发布候选 L3、未访问生产服务或生产数据库。
- **下一步**：主控应依据本报告安排失败项整改并重新进入独立全量 L2；在 `node --test --test-concurrency=1 --test-timeout=120000` 取得退出码 0 前，不得将本阶段标记为通过。
