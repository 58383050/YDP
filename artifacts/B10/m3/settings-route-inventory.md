# B10 M3 R4-03 组合根端点清单回归

执行席：Sonnet 5.5。日期：2026-11-28。依据：`review/B10-m3-settings-r4.md` R4-03、`settings-fix-r5.md` §6。未提交。

**状态：清单已改，未运行（`uv_spawn`）。R4-03 未验证闭合。**

## 实际接口（读源码）
`createTaskServices`（`src/server/crawl/task-routes.js:91-100`）原样返回 `createTaskRoutes` 的结果，`db` 一并传入。顺序如下：

| # | 端点 | 位置 | 说明 |
|---|---|---|---|
| 1 | `GET /api/dashboard/tasks` | `:34-38` | 原有 |
| 2 | `GET /api/dashboard/tasks/:id` | `:39-49` | 原有 |
| 3 | `GET /api/ui-prefs/:key` | `:50-57` | 原有 |
| 4 | `PUT /api/ui-prefs/:key` | `:58-76` | 原有 |
| 5 | `PATCH /api/ui-prefs/waterfall_hotkeys` | `:78-85` | 增量写 |
| 6 | `PATCH /api/ui-prefs/waterfall_blacklist` | `:78-85` | 增量写 |

第 5、6 项由 `MERGES`（`:17`）按插入顺序生成；键值见 `ui-pref-catalog.js:15,17`。两条是字面路径，其他偏好键没有 `PATCH`。

## 改动
只改 `tests/integration/crawl/task-routes.test.js` 的 `组合根装配面 createTaskServices` 一条：
- 原四项文字与顺序不动，末尾追加两条 `PATCH`。
- 仍用 `assert.deepEqual` 比对整张清单；多一条、少一条、换序都会失败。
- 用例名“四端点”改为“六端点”。

审核记录写的是多出一条（r4 时只有键位）；`settings-fix-r5.md` 增加黑名单后为两条。

同文件 `§5.3 S04 只读纪律` 只筛 `/api/dashboard` 路径，两条 `PATCH` 不在其中，无须改。

## 验证命令与实测
| 调用 | 实际输出 |
|---|---|
| 改前：`node --test --test-name-pattern "组合根装配面 createTaskServices" tests/integration/crawl/task-routes.test.js` | `EUNKNOWN: unknown error, uv_spawn` |
| 改后：`node --test tests/integration/crawl/task-routes.test.js` | `EUNKNOWN: unknown error, uv_spawn` |

红态依据是 r4 审核的实测（当时多一条时 exit 1），本席没有复现，改后也没有见到绿。

待执行：
```powershell
node --test tests/integration/crawl/task-routes.test.js
node --test --test-concurrency=2
```
全量结果应只剩基线红。本用例只核清单，不调用 `PATCH` 处理器；处理器行为由 `tests/integration/settings/84-commit-boundary.test.mjs` 覆盖，该文件在 r5 之后同样未运行。

## 最高要求 2–5 自证
- **1 功能完整（附记）**：本单只补回归清单，没有运行证据。
- **2 模块化**：只经公开工厂 `createTaskServices` 读返回的 `method`、`path`。未改生产代码，未新增继承或状态。本单增加三行；测试文件字节数未量。
- **3 禁止补丁套补丁**：直接更新原断言，没有另加旁路用例或放宽匹配。
- **4 不给不存在的东西加判定**：追加的两项对应源码中实有的端点。
- **5 修改空间**：端点清单仍只在这一处精确登记；以后增删端点只改这一张表。
