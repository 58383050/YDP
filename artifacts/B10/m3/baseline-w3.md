# B10 基线门禁 W3：名称优先级 SSE 依赖方向（seq 515）

状态：**已改，未验证**。本席一条命令也没跑成，不能记为转绿。

## 1. 依据

- 原件：`G_CURRENT_EFFECTIVE_CLEAN.json:4719-4729`（G-CAND-536＝seq 515，`ledger/BATCH_PLAN.csv:516`）。三套排序点「保存更改」后作为同一批统一提交；失败保持原有效配置；未变更的组保持已保存值。
- 归因：`artifacts/B10/m3/baseline-gates-triage-resume.md` G6／W3。W1 报告 `baseline-w1.md` 只含 G1／3／4／5／7，所引归因即上述文件。
- 声明：`baseline-sse-declaration.md`。其 MUTATE 只列两个产品文件；测试与本报告依派单的 MUTATE。
- 红态（沿用隔离日志，本席未复跑）：`tests/unit/account-health/dependency-direction.test.js:88-92`，`stream.js` 的导入者为 `http/routes.js`＋`main.js`，期望仅 `main.js`（`D:/tmp/b10m3r6-review/full-node-control.log:2450-2473`，行号引自归因报告）。

## 2. 环境

`PowerShell`、`Bash`、`Glob`、`Grep` 全部返回 `EUNKNOWN: unknown error, uv_spawn`（开工、中途、改后多次重试）。`Read`／`Edit`／`Write` 可用。

## 3. 直接调用方（只列已读到的；无法全仓检索）

| 对象 | 调用方 | 对本次改动 |
|---|---|---|
| `createRoutes` | `src/server/main.js` | 补传 `publishPanel` |
| `createRoutes` | `tests/integration/misc-search/526-create-routes-wiring.test.js:22` | 未传 `publishPanel`；只核路由清单，不保存排序，按读码不触发 |
| `createSettingsRoutes` | `http/routes.js`、`tests/integration/settings/_priority-server.mjs`（e2e `_priority-fixture.js` 经它） | 不经 `onNameOrder` 接线，无影响 |
| `onNameOrder` | `platform/priority.js:119`（`prepareReorder().commit`） | 上游为设置 PUT（`settings/routes.js:15`）与偏好包应用（`preference-package.js:84`），两者未改 |
| `createPriorityResolver` | `identity/repository.js:21`、515 事务／存量键用例等 | 签名未改 |

**欠账**：可能还有未读到的 `createRoutes` 夹具。若某夹具会触发改名且未传 `publishPanel`，该请求会抛错。同样未能检索是否有按源码文本匹配 `main.js` 中 health 装配行的用例。

## 4. 行为覆盖（先于产品改动写入）

- 新增 `tests/integration/settings/515-name-priority-notice.test.mjs`：真实 `main.js` 进程＋真实 SSE。断言：只动图片序不发；名称写入失败时 500、名称与名称序不变、不发；两位画师换名只发 1 条；原样再存不增；换回原序后恰为 2 条。
- `_app-process.mjs`：返回值加 `baseUrl`，供订阅 SSE。
- 该用例是行为保持用例，推算改动前后都应为绿；本单的红绿对照是 §1 的依赖方向守卫。两者均未实跑。

## 5. 产品改动

- `src/server/main.js`：新增 `publishPanel`（事件名与流都留在组合根）；account-health 的 `publish` 复用它；`services` 传入 `publishPanel`。
- `src/server/http/routes.js`：删除 `PANEL_CHANGED` 导入；`onNameOrder` 改调注入的 `publishPanel({ kind: 'name-priority' })`。
- 未改：`applyNameOrder(...) > 0` 判定、事务边界（`platform/priority.js`）、事件名与载荷、B10 端点、`/api/exit` 退出链。守卫用例原样保留。

## 6. 实测与未验证

实测：无。

| 项 | 状态 |
|---|---|
| 依赖方向守卫转绿 | 推算：删导入后 `stream.js` 导入者只剩 `main.js`；未跑 |
| 515 新旧用例 | 未跑。新用例读码时改过两处（失败注入表应为 `artist_name`；长连接收尾异常），仍可能有运行期问题 |
| `main.js` ≤20000 B | **未实测**。推算本次净增约 51 B；最近一次记录值 19,449 B（`m2-closeout.md:18`）。若 M3 期间该文件未变则约 19,500 B，此前提未核实 |
| 全量 `node --test`、四校验器、归属快照 | 未跑 |

读码观察（WARNING，存量行为，本单未改）：通知在事务内、COMMIT 之前发出；只有提交本身失败时才会多发一次「重取」提示。

## 7. 最高要求 2–5 自证

| 项 | 自评 |
|---|---|
| 2 模块化 | `routes.js` 只依赖注入的函数，不再认识事件名与广播器路径；与 `publishIdentity`／`publishNotifications` 同型。无 `extends`、无新增可变状态、无内部字段读写。20 KB 见 §6，未实测。 |
| 3 禁补丁套补丁 | 就地改接线，未放宽守卫，无旁路或兼容层；改名规则仍只在 `identity/names.js`。 |
| 4 不给不存在的东西加判定 | `publishPanel` 不设缺省空函数；两个生产消费方（health、名称序）；`baseUrl` 有测试读者。 |
| 5 修改空间 | `panel-changed` 的发布函数收为组合根一处，事件名改动不涉及 `routes.js`。 |

功能完整（第 1 项）：没有运行证据，**不成立**。

## 8. 待验证命令

```powershell
node --test tests/unit/account-health/dependency-direction.test.js tests/integration/settings/515-name-priority-notice.test.mjs tests/integration/settings/515-save-takes-effect.test.mjs tests/integration/settings/515-priority-transaction.test.mjs tests/integration/settings/515-legacy-source-keys.test.mjs tests/integration/settings/84-preference-package-http.test.mjs tests/integration/misc-search/526-create-routes-wiring.test.js
(Get-Item src/server/main.js).Length          # 须 <= 20000
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
node --test --test-concurrency=2
```

另须检索：`createRoutes(` 全部调用方；匹配 `stream.publish(PANEL_CHANGED` 的源码文本断言。
反证（改后还原）：`routes.js` 删去发布调用 → 新用例应红；去掉 `> 0` 判定 → 「只动图片序不发」应红。

未提交，未接生产，未用真实凭据。
