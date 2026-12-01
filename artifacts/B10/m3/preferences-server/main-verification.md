# B10 M3 偏好包后端主控实测

- HTTP 红态：`node --test tests/integration/settings/84-preference-package-http.test.mjs`，0 pass / 7 fail，运行中的组合根同样返回 404。
- 实现后，HTTP 用例与偏好包集成用例合跑，13 pass / 0 fail。包含真实应用组合根、原子回滚、逐项冲突、未知字段与敏感数据隔离。
- `tests/integration/settings` 下全部 `*.test.mjs` 传给 `node --test`，30 pass / 0 fail。
- `npm.cmd run build` exit 0，739 modules。
- Chrome：`node node_modules/@playwright/test/cli.js test --config artifacts/B10/m2/e2e.config.mjs --output=D:/tmp/r275-b10-m3-red-chrome --timeout=12000 84-preference-package 502-data-management-sections`，1 pass / 2 fail。打开数据管理四项可达且零写入；“导入与恢复”分区断言缺失、设置抽屉偏好导出控件缺失。
- 本记录覆盖偏好包后端的阶段实测；整体 M3 门禁与两审待完整候选。
