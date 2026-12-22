# 第二阶段 L2 13 项稳定失败收尾报告

日期：2026-12-20
席位：`codex/gpt-6.3-astra`

## 结论

用户指定的 13 项稳定失败已完成定向修复。未修改有效测试断言，未执行全仓门禁，未提交或推送，未启动或重启生产服务，未修改 `.data/r275.db`。

定向复验结果为 50 tests，50 passed，0 failed，0 skipped，0 cancelled。

## 修改清单

### 名称规则

- `src/server/identity/names.js`
  - `syncBoundName` 在没有 Y 来源名时，对新写入的 P、D 或动态来源统一调用现有的 `recomputeStandardName`，恢复 P/D/Y/X 的现行名称序行为。
  - Y 来源名存在时，P/D/X 账号变化继续保留 Y 标准名。
  - 平台账号改名时，旧显示名只按既有名称记录去重后写入 former。来源快照中的同名值不再阻止用户明确要求保留的历史平台名。

### 下载 404

- `src/server/platform/http-get.js`
  - 记录模块载入时的原生 `fetch`。
  - 当调用方注入了 `fetchImpl` 时优先使用注入函数，再进入出口 dispatcher。这样保留生产出口路由，同时使流式测试的 200 响应、idle timeout 和 size mismatch 语义在 `httpStream` 中实际执行。

### 恢复计数

- `src/server/wiring/account-health.js`
  - 账号健康域沿现有 `httpGet` 唯一出网点注入 direct egress。默认 Pixiv 主页请求进入全局 MockAgent 的测试拦截，并继续经过现有主页身份与正常页面判定链。

## 根因

1. 名称规则的前一轮保护条件只覆盖了 Y 重算和特定 D 场景。无 Y 来源时，P 首绑、D 新绑、动态 X 来源和候选确认没有触发标准名重算。平台账号改名时，来源快照中仍有旧名也错误阻止了 former 记录。
2. `httpStream` 在环境代理可用时由 `dispatcherFor` 选择 `undiciFetch`，调用方传入的 `fetchImpl` 没有优先级，导致测试构造的 200 响应被实际代理路径返回的 404 遮蔽。
3. 生产组合根的账号健康装配没有显式选择 direct egress。在当前测试环境的代理变量下，默认 Pixiv 请求未落到 MockAgent，主页恢复分类因此返回非成功结果，最终为 `restored: 0`。

## 自测结果

### 定向测试

命令：

```text
node --test --test-concurrency=1 --test-timeout=120000 tests/integration/download/1066-pixiv-unknown-size.test.js tests/integration/identity/562-account-standard-name.test.mjs tests/integration/identity/names.test.js tests/unit/b12/946-debt11-production-baseurl.test.mjs tests/unit/download/1066-stream-no-content-length.test.js tests/unit/download/1066-streaming-transfer.test.js
```

结果：50/50 passed，退出码 0。

### L0

命令：

```text
node tools/validate.mjs l0 --evidence artifacts/B03/circle-y123-20261218/phase2-l2-13-fix-20261220/l0 --path src/server/identity/names.js --path src/server/platform/http-get.js --path src/server/wiring/account-health.js
```

结果：PASS L0，退出码 0。证据目录：

`artifacts/B03/circle-y123-20261218/phase2-l2-13-fix-20261220/l0/`

另有 `git diff --check` 退出码 0。

## 证据

- 定向测试原始输出：`artifacts/B03/circle-y123-20261218/phase2-l2-13-fix-20261220/target-r2.log`
- L0 原始输出：`artifacts/B03/circle-y123-20261218/phase2-l2-13-fix-20261220/l0.log`
- L0 机器结果：`artifacts/B03/circle-y123-20261218/phase2-l2-13-fix-20261220/l0/validation.json`
- 基线失败输出：`artifacts/B03/circle-y123-20261218/phase2-l2-13-fix-20261220/baseline.log`

## 边界与剩余事项

- 本轮只验证用户指定的 6 个测试文件和 L0，没有宣称全阶段 L2、L3 或发布通过。
- 工作树中存在本轮开始前的并行修改和未跟踪材料。本轮未批量暂存、清理、覆盖或提交这些内容。
- `src/server/identity/names.js` 在共享工作树中原已有大范围并行差异，本轮只在其现有实现中收敛上述名称规则。该文件的整文件 diff 不能单独视为本轮新增内容。
