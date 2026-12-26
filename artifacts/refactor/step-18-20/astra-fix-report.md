# Step 18–20 · Astra 定向整改

2026-12-26 · 74485f3 加当前工作区 · Windows · Node v24.21.0

**定向 20/20，L0 通过。** [Group 原 L2](group-l2-report.md) 仍记 FAIL，待 Group 全核复跑。固定 runner 增量同步请使用[合并清单](fix-20261226/scope.txt)，包含原 18 路径和本轮 6 个测试路径，须同步新增的 tests/helpers/completed-pairs.mjs。

## 失败归因与验证

原串行复跑在五个文件中有七例失败。完成且无附加原因的未命中已由矩阵保存，稀疏表行数无法代表已完成页对数。三组用例共用测试辅助函数，通过相似度仓库导出的 runner.listCompletedPairFacts 读取指定画师的完整历史，验证仅有预期两件作品构成的一对单页、状态 completed、结果 no_match。HTTP 轮次投影只提供轮次和簇，无法单独证明未命中已持久化。

| 用例 | 本轮验证 | 结果 |
| --- | --- | --- |
| 1033 / 1098 | 直接准入、后台恢复、重扫重叠中原轮关闭及重扫结束后读回作品 1 和 2。保留单动图排除负例 | 4/4 |
| 637 | 完成对恰为两件已放行作品，待定动图未混入。保留候选恢复与多来源失败负例 | 5/5 |
| M0 数据库 | 065 新增三张表使固定清单失效。对照迁移版本和重启前后实际结构，读回账号，检查完整性、外键、唯一和单行约束 | 1/1 |
| 683 | 真实 GET /api/waterfall 驱动轮次完成且 completedSeq 为 1，再以独立只读连接核对两件输入作品 | 1/1 |
| 685 | prepare 调用次数随读写实现变化。改验失败可恢复，反向失败及冲突写入后正反读取一致，历史只保留一个命中且无残留失败原因 | 2/2 |
| Step 18–20 | 原测试未改动，覆盖持久化、回滚、准入、备份导入、升级、续跑及阈值 | 7/7 |

未发现需要修改产品的缺陷。此次不对 SQL 语句复用次数作性能保证。

## 证据与边界

[串行日志](fix-20261226/test.log)记录 20 通过、0 失败、0 跳过，耗时 22.135 秒。清除继承的 R275 配置后，TEMP、TMP 指向本轮 fix-20261226，数据目录为其下 data，预设端口 17183，服务夹具独立分配临时目录和空闲端口。未操作生产服务、生产库或共享构建物。

```powershell
node --test --test-concurrency=1 tests/integration/crawl/1033-connected-pairs.test.mjs tests/integration/crawl/637-candidate-gate-recovery.test.mjs tests/integration/server/db.test.js tests/integration/similarity/683-entry-drive.test.js tests/unit/similarity/685-paged-history.test.mjs tests/integration/similarity/step18-20.test.mjs
node tools/validate.mjs l0 --path tests/integration/crawl/1033-connected-pairs.test.mjs --path tests/integration/crawl/637-candidate-gate-recovery.test.mjs --path tests/integration/server/db.test.js --path tests/integration/similarity/683-entry-drive.test.js --path tests/unit/similarity/685-paged-history.test.mjs --path tests/helpers/completed-pairs.mjs --evidence artifacts/refactor/step-18-20/fix-20261226/l0
```

[L0](fix-20261226/l0/validation.json) 工作树及暂存区差异检查通过，6 个代码文件最大 19,202 B，限额 20,000 B。L1 暂停，未运行 L2/L3。保留全核并发计时 WARNING，未验收、未发布、未提交。
