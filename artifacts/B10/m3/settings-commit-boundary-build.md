# B10 M3 F02／F03 熔断后提交边界整改施工报告

执行席：Sonnet 5.5。日期：2026-11-28。授权：`settings-commit-boundary-declaration.md` 与本单 MUTATE。未提交，未接生产，未用真实凭据。

**状态：代码与用例已写盘，一条都没运行（`uv_spawn`）。F02／F03 未验证闭合。** 熔断后的这一轮同样没有自测，建议先跑通再送审。

## 1. 范围与依据
`settings-round-cap.md` §4 的增量提交方案；实证为 r3 审核的两个探针（本席未复现）。
黑名单按清单要求未纳入（§2）。F04 的 `priority.js`、`preference-package.js` 本单未改。

## 2. 黑名单同类可达性：**未复现，未改**
读代码的路径：点“应用所选”→ 请求未返回时点抽屉“黑名单”→ 弹窗 `reload` 的 GET 先于导入落库 → 之后增删词，`PUT` 整份旧名单。
- 与 F02／F03 同形，但本席无法运行，**不能声称已复现**。
- 触发需要在应用请求在途的瞬间打开弹窗；一旦读到旧名单，之后任何时候编辑都会覆盖。
- 未改 `BlacklistModal.vue`，未加无调用方的黑名单合并接口。

供审核席复现（不入库；预期在现码上失败）：
```js
import { test, expect } from './_preference-fixture.js';
test('probe 黑名单旧名单覆盖导入', async ({ page, prefs }) => {
  let open; const gate = new Promise((r) => { open = r; });
  await page.route('**/api/settings/preference-package/apply', async (route) => { await gate; await route.fallback(); });
  prefs.setLocal({ waterfall_blacklist: ['old'] });
  await prefs.open();
  await prefs.choose(prefs.pack({ waterfall_blacklist: ['imported'] }));
  await prefs.preview.getByRole('checkbox').check();
  const done = page.waitForResponse('**/api/settings/preference-package/apply');
  await prefs.preview.getByRole('button', { name: '应用所选' }).click();
  await prefs.drawer.getByTestId('settings-blacklist').click();
  await expect(page.getByTestId('blacklist-chip')).toHaveCount(1);
  open(); await done;
  await page.getByTestId('blacklist-input').fill('mine');
  await page.getByTestId('blacklist-add').click();
  await expect.poll(() => prefs.stored('waterfall_blacklist')).toContain('mine');
  expect(JSON.parse(prefs.stored('waterfall_blacklist'))).toContain('imported');
});
```
若复现，按 `settings-round-cap.md` §4 增删增量处理，并同步改 `blacklist.spec.js` 的请求拦截。

## 3. 逐文件改动
| 文件 | 改动 |
|---|---|
| `ui-pref-catalog.js` | `mergeHotkeys`：当前表（无记录或不可用＝默认表）并入改动，走既有整表校验；导出键名常量 |
| `task-routes.js` | 加 `PATCH /api/ui-prefs/waterfall_hotkeys`（`{ changes }`），事务内读、并、写；工厂增 `db` |
| `settings/routes.js` | 来源排序 `PUT` 在事务内用当前值补缺组；非对象请求体原样交校验拒绝 |
| `hotkeys.js` | `saveBindings(changes)` 发 `PATCH`，以返回整表更新生效表 |
| `SettingsDrawer.vue` | 键位只交改过的动作；列数、缓存上限未改不发请求并提示“没有需要保存的改动”；删 r3 的 `stale` 与保存前重读；保存后重读一次 |
| `SourcePrioritySection.vue` | 只交改过的组；删保存前读取；保存后重读一次 |
| `_priority-server.mjs` 及 `514`、`515-priority-transaction`、`516`、`_priority-fixture` | 夹具补传 `db`（生产组合根本来就传） |

“保存后重读一次”的原因：保存与导入的响应可能乱序到达，只信保存响应会让界面停在旧值。

接口契约：`saveBindings` 仍接受整表（视为全部改动）。`PUT /api/ui-prefs/waterfall_hotkeys` 保留（通用单键端点），生产界面已不用它写键位。
`CONFLICT_LABEL` 删去 `unknown_action`、`incomplete`：改动与生效表合并后判定，这两种结果到不了界面。

不改的行为：导入仍按整项覆盖；双方改同一单元时后提交者胜、不提示（`settings-round-cap.md` §8 第 2、3、5 项我按推荐值实施，**请主控确认**）。

## 4. `settings-round-cap.md` §7 断言 → 用例（均未运行）
| 编号 | 真实路由（`84-commit-boundary.test.mjs`） | Chrome（`84-preference-overlap.spec.js`） |
|---|---|---|
| H1 | 有 | `键位保存在途时导入落库…` |
| H2 | 有 | `导入在途时先保存键位…` |
| H3 | 有 | 无 |
| P1 | 有 | `来源排序保存在途时导入落库…` |
| P2、P3 | 有 | 无 |
| B1、B2 | 未做（§2） | 未做 |
| V1 | — | `导入在途时点保存未改过的列数与缓存上限…` |
| 保存在途继续编辑 | — | `键位保存在途时继续编辑另一动作…` |
| 合并后非法、无记录 | 有 | — |

改写的旧断言（原按“读不到就不写”）：`84-preference-refresh.spec.js` 的来源排序、键位、缓存上限三条失败路径。两条迟到读取用例保留。
`hotkeys.test.js`、`84-hotkeys-latest-read.test.mjs` 按新请求与返回值调整。

## 5. 同类与调用方核对（读代码；全仓检索未能执行）
- `saveBindings`：生产调用方只见 `SettingsDrawer`。
- 来源排序 `PUT`：生产调用方只见 `SourcePrioritySection`；`514`／`515`／`516` 与实机用例发整份，行为不变。
- `createTaskRoutes` 直接调用的用例（`prefs-restart`、`86-no-reset-all`）不带 `db`，只调 `PUT`／`GET` 或只枚举；`86` 按 `:key` 路径过滤，新路由不影响。
- 单值写入：列数、缓存上限改为未改不发；显示偏好原本只发改过的；主题、严格值是点击即写。
- F04：偏好包预览与应用路径未动。

## 6. 红绿、命令与实测／uv_spawn
| 调用 | 实际输出 |
|---|---|
| `node --version; git status --short` | `EUNKNOWN: unknown error, uv_spawn` |
| Grep `src`、`tests`（派单前要求的关键词） | 同上 |

**没有任何红态或绿态实测。**

待执行：
```powershell
Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 }
npm.cmd run build
node --test tests/integration/settings tests/unit/web tests/integration/waterfall
npx playwright test tests/e2e/settings tests/e2e/waterfall tests/e2e/artist-panel
node --test --test-concurrency=2
node tools/verify-batch-plan.mjs; node tools/verify-schedule.mjs; node tools/verify-batch-table.mjs B10; node tools/verify-readers.mjs
node tools/export-contract.mjs
```

## 7. 范围缺口与边界
- **须补做的检索**：`waterfall_hotkeys`。若有范围外的 e2e 拦截该地址的 `PUT` 来制造保存失败，现在拦不到 `PATCH`，会红。
- 黑名单见 §2。
- 键位本地预检用的是生效表；刷新失败后它偏旧，可能把一个合法改动误报为重键（服务端结果不受影响）。
- 列数、缓存上限若从未成功读到已存值，且用户没有改动控件，点保存不写入。
- 来源排序草稿缺少新验收来源时仍报集合不符，须取消后重编（原有行为）。
- 主题、严格值重读没有“只认最新”，只影响显示。

## 8. 最高要求 2–5
- **1 功能完整（附记）**：未成立，无可运行证据。
- **2 模块化：待验证。**
  - 依赖接口：合并规则在键值权威内，两条路由只接线；客户端只比较自己的草稿与基线。
  - 单一职责：未新增模块；职责归属不变。
  - 组合优于继承：无 `extends`。
  - 状态纪律：无新增模块级状态。
  - 20 KB：**未量**。`SettingsDrawer.vue` r3 审核实测 18,768 B，本单估计净增约 200 B。
- **3 禁止补丁套补丁：按读代码成立。** r3 的保存前读取与 `stale` 已删除，数据正确性只由服务端合并保证。
- **4 不给不存在的东西加判定：按读代码成立。** `PATCH` 只为键位开；黑名单无复现即不做。两处请求体类型判断是 HTTP 边界输入。
- **5 修改空间：基本成立。** 代价：键位存在整份替换（`PUT`）与增量（`PATCH`）两种写法；“保存后重读”在三类控件上各写一次调用。
