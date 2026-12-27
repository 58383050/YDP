# 第二阶段 L2 最后 2 项稳定失败收尾报告

日期：2026-12-20
席位：`codex/gpt-6.3-astra`

## 结论

r3 门禁遗留的 2 项稳定失败已完成定向修复。未修改有效测试断言，未执行全仓门禁，未提交或推送，未启动或重启生产服务，未修改 `.data/r275.db`。

用户指定的 5 个测试文件定向复验结果为 46 tests，46 passed，0 failed，0 skipped，0 cancelled。

## 修改清单

### 待归档清单名称

- `src/server/notifications/routes.js`
  - 待归档清单使用单独注入的 `pendingArchiveNameOf` 展示名提供方。
- `src/server/wiring/notification-domain.js`
  - 待归档展示优先读取该画师最近登记的人工名称，保持人工核对名称。没有人工名称时继续使用既有 `artistNameOf`。

这样保留了待归档人工核对所需的 `乙`，同时没有改变 562 名称规则中 P/D/Y/X 的标准名重算行为。候选详情仍使用原有名称提供方。

### 出网白名单

- `src/server/wiring/account-health.js`
  - 保留账号健康域经唯一 `httpGet` 出网点发起请求，并显式使用 direct egress，确保默认 Pixiv 恢复链继续经过隔离 MockAgent。
- `tests/unit/platform/egress-whitelist.test.js`
  - 将新增的真实调用方 `src/server/wiring/account-health.js` 登记到既有出网白名单集合。白名单断言本身未改变。

## 根因

1. 待归档端点复用了通用 `artistNameOf`。前一轮名称规则修复后，绑定 D 账号会按名称序将当前标准名更新为 `n2`，待归档人工核对清单因此丢失了原人工名 `乙`。
2. 账号健康 wiring 新增了对 `platform/http-get.js` 的真实导入和 direct egress 调用，但白名单登记仍停留在旧调用方集合，结构守卫把该合法调用方报告为未登记。

## 自测结果

### 定向测试

命令：

```text
node --test --test-concurrency=1 --test-timeout=120000 tests/integration/notifications/1046-binding-candidate-view.test.js tests/unit/platform/egress-whitelist.test.js tests/unit/b12/946-debt11-production-baseurl.test.mjs tests/integration/identity/562-account-standard-name.test.mjs tests/integration/identity/names.test.js
```

结果：46/46 passed，退出码 0。

### L0

命令：

```text
node tools/validate.mjs l0 --evidence artifacts/B03/circle-y123-20261218/phase2-l2-last2-fix-20261220/l0 --path src/server/wiring/account-health.js --path src/server/wiring/notification-domain.js --path src/server/notifications/routes.js --path tests/unit/platform/egress-whitelist.test.js
```

结果：PASS L0，退出码 0。`git diff --check` 退出码 0。

## 证据

- 定向测试基线：`artifacts/B03/circle-y123-20261218/phase2-l2-last2-fix-20261220/baseline.log`
- 定向测试通过输出：`artifacts/B03/circle-y123-20261218/phase2-l2-last2-fix-20261220/target-r2.log`
- L0 输出：`artifacts/B03/circle-y123-20261218/phase2-l2-last2-fix-20261220/l0.log`
- L0 机器结果：`artifacts/B03/circle-y123-20261218/phase2-l2-last2-fix-20261220/l0/validation.json`

## 边界与披露

- 本轮只运行用户指定的 5 个测试文件和 L0，没有宣称全阶段 L2、L3 或发布通过。
- 工作树包含本轮开始前的并行修改和未跟踪材料。本轮未批量暂存、清理、覆盖或提交这些内容。
- `src/server/wiring/notification-domain.js` 与 `tests/unit/platform/egress-whitelist.test.js` 存在共享工作树中的其他既有差异。本轮只新增待归档名称提供方，以及白名单中 `src/server/wiring/account-health.js` 这一登记项。
