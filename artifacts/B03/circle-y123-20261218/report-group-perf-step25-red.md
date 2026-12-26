# B03 极限性能优化 Step 2.5 红态测试独立验证报告

- 席位：Group (`group/group`)
- 日期：2026-12-21
- 结论：**红态确认。8 条用例 P25-01 至 P25-08 全部 FAIL，pass 0 / fail 8。**
- 测试文件：`tests/integration/b03/perf-step25-red.test.js`
- 测试文件 SHA-256：`7A99DEC66AACC608D4E1004168F11FEB15854AC2F55C7428B867FED6232E6F82`
- 聚合事实：`artifacts/B03/circle-y123-20261218/perf-step2-facts/summary/aggregate.json`
- 聚合事实 SHA-256：`933B9121B6059E9EA705AAF5B12AD0E25E22F783E221D2847A6B200D43A04B1E`
- 有效证据目录：`artifacts/B03/circle-y123-20261218/perf-step25-red-group-20261221-113131/`

## 隔离运行

- Node.js：`v24.21.0`
- 运行目录：`D:/tmp/r275-group-perf-step25-red-20261221-113131/repo`
- 隔离数据目录：`D:/tmp/r275-group-perf-step25-red-20261221-113131/data`
- 隔离构建目录：`D:/tmp/r275-group-perf-step25-red-20261221-113131/build`
- 隔离端口：`8900`
- 运行方式：仅复制测试文件、聚合事实与 `package.json` 到隔离目录；复制前后测试和聚合事实 SHA-256 分别一致。测试代码只读取隔离副本中的聚合事实，不导入产品代码，也不访问仓库 `.data/r275.db`。
- 执行命令：`node --test tests/integration/b03/perf-step25-red.test.js`
- 进程退出码：`1`
- 原始输出：`perf-step25-red-group-20261221-113131/red-test-run.txt`
- 运行上下文：`perf-step25-red-group-20261221-113131/run-context.json`

## 用例结果

| 用例 | 结果 | 耗时 | 报错摘要 |
| --- | --- | ---: | --- |
| P25-01 | FAIL | 1.3138 ms | `AssertionError`: `shortcut to first health must be <= 3000 ms` |
| P25-02 | FAIL | 0.2029 ms | `AssertionError`: `background switch interaction p95 must be <= 5000 ms` |
| P25-03 | FAIL | 0.182 ms | `AssertionError`: `high-cache interactive p95 must be <= 5000 ms` |
| P25-04 | FAIL | 0.2097 ms | `AssertionError`: `cold event-loop delay budget exceeded` |
| P25-05 | FAIL | 0.4725 ms | `AssertionError`: `all current detail requests must be marked current`；实际 `29`，期望 `100` |
| P25-06 | FAIL | 0.2214 ms | `AssertionError`: `run 1 Node CPU budget exceeded` |
| P25-07 | FAIL | 0.1716 ms | `AssertionError`: `32-image health p95 must be <= 200 ms` |
| P25-08 | FAIL | 0.2107 ms | `AssertionError`: `cover schedule null/status failures must fail acceptance`；实际 `true`，期望 `false` |

每条用例在首个失败断言处结束；上表为 Node 测试运行器给出的原始失败摘要。

## 计数与耗时

- 测试总数：`8`
- pass：`0`
- fail：`8`
- cancelled：`0`
- skipped：`0`
- todo：`0`
- suites：`0`
- 测试运行器总耗时：`219.9615 ms`

## 源码边界核查

- 运行前总体 `git status --short --branch` 未出现 `src/` 条目。
- 运行后 `git status --short -- src` 无源码变更条目。
- 运行后 `git diff -- src` 与 `git diff --cached -- src` 均无输出。
- 核查证据：`perf-step25-red-group-20261221-113131/post-run-verification.json`、`git-status-src-after.txt`、`git-diff-src-after.txt`、`git-diff-cached-src-after.txt`。

## 说明

- 本次只确认 Step 2.5 红态事实，不进行产品归因、不修改业务代码或测试、不宣称优化完成。
- 更早的 `perf-step25-red-group-20261221-113123/` 是启动前 PowerShell 重定向路径失败留下的诊断目录，Node 测试未启动，不作为本报告结论依据。
