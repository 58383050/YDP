# Astra 第五阶段整改报告

- 批次：B03
- 阶段：第五阶段，05-01～05-03
- 执行席：codex/gpt-6.3-astra
- 日期：2026-12-20
- 状态：整改完成，交付前自测通过，未发布，未提交，未推送

## 本轮范围

依据 `pending-user-requirements-20261219.md` 的 05-01～05-03 和统一裁决 11～14，核对并整改备份、恢复、只读迁移、跨日可靠性、通知聚合和画师行历史状态。可靠性基线补丁的未覆盖行为已由当前直接消费者和完整受影响目录实测补齐。

## 产品整改

1. 手动备份路由对持久 SQLite 使用独立只读连接建立快照，并通过异步步进让出事件循环。阅读和健康请求可以在大库备份期间继续响应。内存数据库保留原同步调用契约。
2. 备份快照结束时回收独立读连接，避免并发写入被同一连接的回滚吞掉。备份内容仍使用开始时快照的数据摘要。
3. 同画师、未分类且原因相同的失败使用 `artist + type + reason` 聚合。不同原因分卡，当前目标取最新失败任务。行内入口与通知卡复用同一键。
4. 画师主行读取同一失败事实的累计次数。当前错误显示最新状态和累计次数，旧失败行继续折叠在历史详情。

## 验证结果

### 直接受影响集

命令使用独立临时测试数据和测试端口。

```text
node --test --test-concurrency=1
  tests/integration/backup/*.test.js
  tests/integration/backup/*.test.mjs
  tests/integration/restore/*.test.js
  tests/integration/notifications/*.test.js
  tests/integration/notifications/*.test.mjs
  tests/integration/import/789-readonly-prepare.test.js
  tests/integration/platform/1098-unified-ports.test.mjs
  tests/integration/b03/1006-error-entry-real-chain.test.mjs

结果：142 tests，142 pass，0 fail，0 skipped
证据：.tmp-astra-phase5-targeted-final.log
```

### 相关 unit

```text
node --test --test-concurrency=1
  tests/unit/backup/*.test.js
  tests/unit/notifications/*.test.js
  tests/unit/restore/*.test.js
  tests/unit/crawl/*.test.js
  tests/unit/web/*notification*.test.*
  tests/unit/web/*restore*.test.*

结果：206 tests，206 pass，0 fail，0 skipped
证据：.tmp-astra-phase5-unit-final-r2.log
```

### B03 UI unit

```text
node --test --test-concurrency=1 tests/unit/b03/*
结果：147 tests，147 pass，0 fail，0 skipped
证据：.tmp-astra-phase5-unit-b03-final.log
```

### 第五阶段 E2E

```text
npx.cmd playwright test --config=tests/e2e/phase5-error-history.config.js
结果：3 passed，0 failed
证据：.tmp-astra-phase5-e2e-final-r3.log
```

覆盖主行当前错误与累计次数、旧失败历史详情、通知合并和最新任务跳转。

### 构建和 L0

```text
npm.cmd run build
结果：PASS，Vite 792 modules
证据：.tmp-astra-phase5-build-final.log

node tools/validate.mjs l0
  --path src/server/backup/create.js
  --path src/server/backup/routes.js
  --path src/server/backup/steps.js
  --path src/server/crawl/artist-panel-read.js
  --path src/server/crawl/failure-target.js
  --path src/server/notifications/cards.js
  --path src/web/artist-panel/RowStatus.vue
  --path tests/e2e/artist-panel/phase5-error-history.spec.js
  --evidence artifacts/B03/circle-y123-20261218/phase5-l0-astra

结果：git-diff-check PASS，git-diff-cached-check PASS，20KB PASS，verify-readers PASS，L0 PASS
证据：artifacts/B03/circle-y123-20261218/phase5-l0-astra/validation.json
```

## 初始红态与处理

- 初始受影响集为 142 项中 139 通过、3 失败。两项是手动大库备份没有让出事件循环，一项是同画师不同未分类原因错误合并。
- 修复后，真实 HTTP 备份测试首次还发现同连接事务回滚并发写入的问题。改用独立只读快照连接后通过，且未改变摘要一致性。
- 第五阶段 E2E 首次使用旧 `dist/web`，1/3 失败。重新构建后 3/3 通过。该失败属于构建物未更新，产品源码整改已由重建后的真实浏览器测试验证。
- `npm.cmd run validate:l0` 首次因命令缺少 `--path` 按工具契约拒绝，随后按本轮修改闭包补齐路径并通过。
- 构建输出包含依赖 Sass 弃用警告和 chunk 大小提示，未形成失败。

## 未执行和保护事项

- 按用户指令未运行全仓 L2。
- 未启动或重启生产服务。
- 未修改 `.data/r275.db`。
- 未提交、未推送、未批量暂存或清理并行工作。
- 第五阶段已完成本轮产品整改和交付前自测，阶段最终验收、发布和 Git 清账仍由主控后续流程处理。
