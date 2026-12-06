# CLOSING-22 整改 r4

B02 · seq 1098 · F-09，联动验证 F-07。

## 实现与证据

| 发现 | 实现位置 | 可运行证据 |
| --- | --- | --- |
| F-09 | `src/server/identity/identity-events.js:28` 的 `hasBindingRemoval` 对两种解绑格式使用同一事件序号下界。无移除边界时，旧式人工解绑仍阻止启动发现自动确认。 | `tests/integration/identity/1098-startup-source-discovery.test.mjs:177` 经账号路由绑定、解绑，随后在临时库把本次事件的 detail 设为旧格式。启动发现回环站点返回同一账号后，画师保持 `pending_identity`，账号和抓取范围为空，P/777 作为待确认候选出现。 |
| F-07 | 同一查询只匹配最近一条 `artist_removed` 之后的解绑事件。 | 同一测试文件第 256 行的两个用例均保留实际移除事件，覆盖边界前的新式及旧式解绑。复用 ID 的新画师成功绑定并进入抓取范围。随后对新画师人工解绑，画师再次待确认且退出抓取范围。 |

前轮 F-07 的无边界夹具删除了实际移除记录，并断言自动绑定成功。本轮将该分支改成保留移除边界、写入旧式解绑明细，直接验证本次指定的 F-07 行为。存量库如在移除记录机制启用前已复用 ID，两个存续期在事件中只有同一个画师 ID。此时按本轮无边界口径保留解绑，发现结果进入人工确认。

## 红→绿与门禁

- 红态 `node --test --test-concurrency=1 --test-name-pattern 'F-09' tests/integration/identity/1098-startup-source-discovery.test.mjs` 退出 1，0 通过、1 失败。第 193 行实际为 `confirmed`，预期为 `pending_identity`。
- 绿态 `node --test --test-concurrency=1 tests/integration/identity/1098-startup-source-discovery.test.mjs` 退出 0，15 通过、0 失败、0 跳过。
- SQLite 内存库的定向断言输出 `legacy unbind: no boundary=true, before boundary=false, after boundary=true, before latest boundary=false`。
- 全量 `node --test --test-concurrency=1` 在 `D:/tmp/r275-closing22-rem-r4-ebd330d0/candidate` 执行，退出 0。共 2,709 项，2,708 通过、0 失败、1 跳过，`duration_ms=600941.8464`。跳过的是 r5 B1 监听失败夹具，全部候选端口被外部占用。日志为副本上一级的 `full.out`，`STDERR_BYTES=0`。
- 全量运行中及结束后逐文件比对均为 `WORKTREE_FILES=1579 SNAPSHOT_FILES=1579 SNAPSHOT_DIFF_COUNT=0`，候选指纹为 `1da5ad97cffc2096aefffe0ba3a5572f475c0a6a0d1f9d6a03f083dbd0442395`。
- `Get-ChildItem src,tests -Recurse -File` 按项目代码后缀筛选 `Length -gt 20000`，`CODE_COUNT=0`。事件模块 1,594 B，测试文件 16,769 B。
- 四条校验器末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1987`。
- 需求包核查输出 `PASS_PACKAGE_CHECKS_ONLY`，102 文件，`zip_compared=true`。归属快照输出 `SNAPSHOT modules=481 seq=274/1 missing=0 state=28`。

## 最高要求第 2—5 项自证

| 项 | 查询改动 | 回归用例 |
| --- | --- | --- |
| 2 模块化 | 事件模块负责事件归属，启动发现经原有仓储接口消费。保持函数组合和实例级数据库注入，未新增依赖、继承或模块级可变状态。 | 测试经现有路由和发现入口运行，旧数据由临时 SQLite 夹具提供。两处文件均低于 20,000 B。 |
| 3 禁止补丁套补丁 | 同一条查询判定两种已有事件格式，复用最近一次移除的事件序号。 | 测试只构造既有存储格式并走生产发现路径，直接观测绑定、候选和抓取范围。 |
| 4 禁止给不存在的东西加判定、校验 | 查询处理的是无移除记录时实际返回的空聚合值，结果由现有自动绑定入口消费。 | 反例覆盖已存在的旧格式解绑行，边界用例使用图库清理真实写入的移除事件。 |
| 5 必须留下良好的修改空间 | 事件种类与当前写入格式继续共用原定义，两种格式只写一处序号下界。 | 保留原生产夹具和断言入口。F-07 的参数化用例共用移除、重收录和后续解绑流程。 |
