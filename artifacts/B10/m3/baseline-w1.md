# B10 基线门禁 W1：断言漂移修复

状态：**已改，未验证**。五个用例文件已修改；本席一条测试也没跑过，不能记为转绿。

## 环境

- 本单 `PowerShell`（`node --version`）与 `Grep` 均返回 `EUNKNOWN: unknown error, uv_spawn`；`Read`／`Edit`／`Write` 可用。
- 原红取自 `D:/tmp/b10m3r6-review/full-node-control.log`（隔离副本实测）；全量结果见 `artifacts/B10/review/B10-m3-settings-r6.md:57`。
- 归因来源：`artifacts/B10/m3/baseline-gates-triage-resume.md` G1／G3／G4／G5／G7。
- 写入面：下列 5 个测试＋本报告。产品源码未改，未提交，未接生产。
- 单文件体积未实测（命令不可用）。

## G1 780

- 原红（日志 :2282-2299）：`backup_write_failed`，cause `TypeError: db.prepare(...).get is not a function`（`backup/format.js:88`）。
- 原件：GM-247（`GM_F11.json`）「手动导出管理资料不打断后台任务，但读取数据库一致性快照，导出时新变化待下次备份。」
- 改动：代理只拦以 `SELECT type, name, sql FROM sqlite_master` 开头的语句（与 `backup/create.js:91` 一致）。断言未动。
- 仍能抓到的回归（静态推理，未做变异实测）：生成器去掉读事务 → 备份含 2 行，末条断言红；DDL 查询文本变化使钩子不触发 → `concurrentInserted` 断言红。
- 产品是否违背要求：读码未见。

## G3 56

- 原红（:2308-2332）：命中 `src/web/restore/RestoreCard.vue`、`src/web/shell/similarity-notifications.js`。
- 原件：G-CAND-61（`G_CURRENT_EFFECTIVE_CLEAN.json:381-384`）「不新增画师固定代表作品/用户指定画师封面……」。
- 命中核实（两文件全文已读）：前者仅 `/api/cover/`（:45，作品缓存缩略图）；后者仅 `recoverCompleted`（:98、:140、:162）。
- 改动：与归因报告的建议不同，**没有整文件豁免**。`scan` 增加按文件剔除同形词的参数，只剔上述两个词，两文件其余内容仍受扫描。列断言与其他 `scan` 调用不变。
- 仍能抓到的回归：这两个文件新增 `representative`、`指定封面` 或别的 `cover` 标识符都会命中。局限：用同一个词（`/api/cover/`）实现指定画师封面则漏过。
- **未核**：:131 起的第二组扫描在原红时没有执行到。无法全仓检索，它是否有命中未知。
- 产品是否违背要求：两处命中与代表作品／指定封面无关。

## G4 迁移表清单

- 原红（:2334-2406）：实际多出 `source_reminder_snooze`。
- 原件：G-CAND-01（同 JSON :3-6）要求用户可人工暂缓「暂无来源」提醒，期限 1→2→4 个自然月。该表由 `backup/format.js:52` 一并列为受管表。
- 改动：`EXPECTED_TABLES` 按字典序加一项并注明归属。仍是精确全集比较，多表、缺表都红。
- 未核：建表迁移文件本身未打开。

## G5 scope-gate 两项

- 原红（:2408-2448）：`该路径跨批：B05/B06/B07`；`problems.length` 2≠1。
- 约束来源：`tools/lib/scope.mjs:1-3`、:216-219（跨批应 FAIL），:282（带 `src/` 路径时 SEQ 强制）。
- 改动：不再写死 `src/server/similarity/**`。新增 `singleBatchSample()`，从现行 `pathSeqs` 取字典序第一个单批目录。:27 仍走目录通配并要求 `batches` 精确为该批；:104 仍要求恰好 1 条 problem 且匹配 `缺 SEQ`。
- 与归因建议不同：原建议的固定候选路径无法证明单批，合成 `pathSeqs` 又会丢掉真实反推。
- 代价：样本选择里有一段与门禁一致的「seq→批次」推导（作独立对照用）；样本随仓库变化。若找不到单批目录，`assert.ok` 会明确报红。**该目录是否存在、选中哪个，尚未实跑确认。**
- 仍能抓到的回归：门禁误拒单批通配、批次算错、空 SEQ 放行、多报问题。
- 产品是否违背要求：门禁按设计判跨批，未见错误。

## G7 29

- 原红（:2475-2492）：:28 `'packageRoot' in repository.getConfig()` 为 `true`。
- 原件：G-CAND-34（同 JSON :219-222）「不新增单独的管理数据备份密码/口令加密功能……」。用例首项另守「只暴露有生产消费者的接口」。
- 改动：把「不得暴露」换成对消费链的正向断言：`setConfig({package_root:'packages'})` 后 `createPathConfig(...).status().packageRoot === 'packages'`。消费方 `GET /api/library/status`（`library/routes.js:49-53`），写入面 `routes.js:75-79`。
- 仍能抓到的回归：`getConfig` 丢投影或 `status()` 不再出料即红。局限：不检查前端是否仍读该字段。`EXCLUDED_TABLES`、`pendingMarkerPath`、daily 接口面和第二例（凭据排除、无口令控件）均未动。
- 说明：归因报告拟断言默认值 `''`，列默认值未核实，故改为写后读。
- 产品是否违背要求：读码未见。

## 最高要求 2–5 自证

| 项 | 自评 |
|---|---|
| 2 模块化 | 新增引用只有已导出的 `createPathConfig`；未读写内部字段，无 `extends`，无模块级可变状态（`BENIGN_COVER_TOKENS` 只读）。20 KB 未实测。 |
| 3 禁补丁套补丁 | 原断言就地修改，没有新建补丁文件或覆写。G5 的样本推导与门禁规则有一处重复表达，已如实列出。 |
| 4 不给不存在的东西加判定 | 豁免词只覆盖两处已见命中；`assert.ok(found)` 守的是真实可能出现的「无单批目录」。无新公开面。 |
| 5 修改空间 | G5 不再依赖写死目录；两个 G5 用例共用一个取样函数。仍需手工维护的：表清单、同形词表。 |

功能完整（第 1 项）：本单没有运行证据，**不成立**。

## 未完成与验证命令

1. 定向（要求全绿）：

```
node --test tests/integration/backup/780-manual-snapshot-consistency.test.js tests/integration/identity/schema-negative.test.js tests/integration/server/db.test.js tests/tools/scope-gate.test.mjs tests/unit/backup/29-no-backup-password-encryption.test.js
```

2. 反证（改后还原）：去掉 `create.js:86` 的 `BEGIN` → 780 应红；`status()` 删 `packageRoot` → 29 应红；在 `RestoreCard.vue` 加 `representative` → 56 应红。
3. 全量 `node --test --test-concurrency=2`。按归因推算应剩 G2／G8 四项与 G6 一项；这是推算，不是实测。
4. 单文件体积检查与四校验器。
