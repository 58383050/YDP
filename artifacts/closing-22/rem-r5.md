# CLOSING-22 整改 r5

`CLOSING22_REM_R5: BLOCKED` · B02 · seq 1098

## 红态复现

在 `tests/integration/identity/1098-startup-source-discovery.test.mjs:293` 新增 F-07 无移除边界用例。通过实际绑定、解绑路由和图库扫描复用画师 ID。夹具将解绑明细写成旧格式并移除新版本扫描产生的 `artist_removed`，保留原解绑时间和事件 ID。新画师的作品 62 返回 P/888，期望 `confirmed`、自动绑定、进入抓取范围且没有待确认候选。现有 F-09 用例仍位于同一文件第 177 行。

| 命令或检查 | 实测结果 |
| --- | --- |
| `node --test --test-concurrency=1 tests/integration/identity/1098-startup-source-discovery.test.mjs` | 退出 1，16 项，15 通过，1 失败，0 跳过。F-09 和两个有移除边界的 F-07 用例通过。新增 F-07 在第 318 行实际为 `pending_identity`，预期 `confirmed`。 |
| `Get-ChildItem src,tests -Recurse -File`，按项目代码后缀统计超 20,000 字节的文件 | `CODE_COUNT=0`。最大代码文件 19,926 B，修改后的测试文件 18,581 B。 |
| `node tools/verify-batch-plan.mjs`、`node tools/verify-schedule.mjs`、`node tools/verify-batch-table.mjs B02`、`node tools/verify-readers.mjs` | `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1987`。 |

## 阻断证据

`src/server/db/migrations/001_identity.sql:2` 定义的 `artist` 没有创建时间。`src/server/identity/repository.js:58` 创建画师时只插入状态。实际事件时间保存在 `src/server/db/migrations/001_identity.sql:52` 定义的 `identity_event.at`，现有解绑归属查询在 `src/server/identity/identity-events.js:28`。

在内存库运行当前全部迁移，用 `pragma_table_info` 查得以下列。

```text
schema=36
artist=["id","source_names","status"]
artist_folder=["artist_id","rel_path"]
identity_event=["id","kind","subject","detail","at"]
op_event=[]
```

另用同一集成夹具实测两段历史。第一段保留已解绑的原画师，第二段删除后扫描同名目录以复用 ID，再通过仓储接口设置相同的平台名。两库使用相同的旧式解绑明细与事件时间，第二段模拟存量库缺失移除事件。逐行对比 `artist`、`artist_name`、`artist_folder`、`artist_selection`、`artist_fetch_scope`、`account`、`binding_candidate`、`identity_event`，实测 `IDENTITY_DB_EQUAL=8/8`，断言 1 通过、0 失败。同一解绑事实和同一画师行可以对应两种历史。新增创建时间只能记录未来建档的时间，现存行仍需要可追溯的创建时间来源或用户裁定缺失时间时的行为。

本轮保留红态用例供续改。产品查询未改，尚无绿态候选，因此未进入全量串测。未提交 Git。

## 最高要求第 2—5 项自证

2. **模块化**。回归用例沿用现有集成夹具、图库扫描与身份路由。SQLite 写入只用于复原旧事件格式及缺失移除边界。未新增产品接口、继承、跨模块内部引用或全局可变状态。`CODE_COUNT=0`。
3. **禁止补丁套补丁**。保留 `identity-events.js` 中现有的唯一解绑归属查询。测试内构造存量数据，无产品迁移或旁路写入。
4. **禁止给不存在的东西加判定、校验**。新增断言覆盖实测可达的 ID 复用场景。待补足可信的画师创建事实后，才能增加基于该事实的查询条件。
5. **必须留下良好的修改空间**。新增用例复用同一夹具。产品层暂无第二份画师生命周期表示。后续修正的查询落点仍是 `hasBindingRemoval`。
