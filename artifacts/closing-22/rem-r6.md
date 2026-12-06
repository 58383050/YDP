# CLOSING-22 整改 r6

`CLOSING22_REM_R6: PASS`（执行验证） · B02 · seq 1098

## 裁定与改动

按用户裁定，存量库缺少 `artist_removed` 且持久化事实无法区分两段画师历史时，沿用现行事件边界与 F-09 的保守处理。r5 与独立 r6 复核均记录 `IDENTITY_DB_EQUAL=8/8`。本轮在 `tests/integration/identity/1098-startup-source-discovery.test.mjs` 删除原第 293–323 行的用例及其段后空行。该用例要求无移除记录时，复用 ID 的新画师仍自动确认并进入抓取范围。本轮改动限于该测试块和本报告。

| seq 1098 保留用例 | 位置 | 实测 |
| --- | --- | --- |
| F-09，仍在库的画师旧式解绑 | `tests/integration/identity/1098-startup-source-discovery.test.mjs:177` | 通过。保持待确认，P/777 仅作候选，账户列表为空，抓取范围为空。 |
| F-07，存在 `artist_removed`，分别使用当前与旧式解绑明细 | `tests/integration/identity/1098-startup-source-discovery.test.mjs:254` | 两项通过。边界前的解绑不妨碍新画师自动确认、绑定 P/888 和进入抓取范围。新画师随后手动解绑时，再次发现保持待确认。 |

## 验证

| 命令或检查 | 实测 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/identity/1098-startup-source-discovery.test.mjs`，改前 | 退出 1。目标用例实际为 `pending_identity`，预期 `confirmed`。 |
| `node --test --test-concurrency=1 --test-reporter=tap tests/integration/identity/1098-startup-source-discovery.test.mjs`，改后 | 退出 0，15 项通过，0 失败，0 跳过。 |
| `node --test --test-concurrency=1`，完整候选隔离副本，Node v24.21.0 | 退出 0，2,618 项，2,617 通过，0 失败，1 跳过，`duration_ms=580691.7443`。跳过项为 r5 B1 监听失败用例，全部候选端口被外部占用，夹具无法构造。 |
| `Get-ChildItem src,tests -Recurse -File`，按项目代码后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`。最大代码文件 19,926 B，本轮修改文件 16,769 B。 |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7`。 |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| `node tools/verify-batch-table.mjs B02` | 退出 0，`PASS BATCH-TABLE B02`。 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=1987`。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`。核查 102 个文件（536 G、572 nonG），`zip_compared=true`，`old_implementation_payloads=0`。 |

首次使用精简隔离副本时，漏带 `启动R275.bat` 和 `artifacts/B05/m5/comparator-vectors.json`，产生 3 个失败记录，分别为 Windows 启动子用例及父用例、比较器向量用例。已用带齐根目录启动器和测试工件的候选副本重跑原命令。完整副本排除 `artifacts/B03/snapshots/` 历史快照，保留 `artifacts/B06/m1/occupancy-zero-reader.test.mjs` 在默认发现范围内。

与上一轮独立复核候选逐字节比对，`src/`、`tests/` 合计 1,579 个文件，唯一差异是目标测试文件删除原第 293–324 行，其中第 324 行为空行。全测结束后，完整副本这 1,579 个文件与工作区一致，`COPY_DIFF_COUNT=0`。全量日志为 `D:/tmp/r275-closing22-rem-r6-9x65_zh4/full.out`，标准错误 0 字节。Windows 启动子用例在日志第 652 行通过，比较器向量用例在第 2564 行通过。

未提交 Git。

## 最高要求第 2—5 项自证

2. **模块化**。单条用例删除以外，现有导入、测试夹具、模块职责、继承关系与状态持有方式均无差异。保留的 F-07 与 F-09 在同一 SQLite 集成夹具中运行，无需 UI。`CODE_COUNT=0`。
3. **禁止补丁套补丁**。现有事件归属查询继续承担解绑与画师移除边界判定。本轮差异只删除一条旧预期，产品代码与数据迁移差异为零。
4. **禁止给不存在的东西加判定、校验**。删除的断言依赖存量库无法提供的画师生命周期区别。代码差异只有删除，没有新增接口、条件分支、校验和回退。
5. **必须留下良好的修改空间**。现有 F-09 检查保守处理，现有参数化 F-07 检查同一移除边界对两种明细格式的行为。单处删除即落实裁定，无需同步改动产品规则、其他用例或账目。
