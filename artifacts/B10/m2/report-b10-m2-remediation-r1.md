# B10 M2 二审 r1 整改报告（r1）

整改依据：`artifacts/B10/review/B10-m2-build-second-r1.md` F01–F07。分两段施工：第一段改 F03–F07，F01、F02 因授权不足上报；第二段按主控追认授权与裁定改 F01、F02。

**结论：F01–F07 代码均已改。F01 的标签部分按主控裁定（选 b）登记为待依赖，不在本批交付。**

**验证状态**
- 第一段（F03–F07）：主控实跑 `npm run build` 739 modules exit 0、Node 定向 531/531、`CODE_COUNT=0`、`MAIN_BYTES=19430`、`STORE_BYTES=17905`、四校验器 PASS（主控转述）。主控回报未提及 Chrome 用例。
- 第二段（F01、F02）：**本会话未运行任何测试、构建、校验器或体积机检**；新增用例无红态记录、无绿态记录。

## F01 名称与标签消费优先级

名称序：
- `identity/repository.js`：来源名键统一小写（绑定入口提交大写平台值）；`currentSourceNames` 带出全部键；新增 `nameSourceOrder()`。别名行的 `source` 出处保持原值。
- `identity/names.js`：`resolveStandardName(names, order)` 按名称序取名，`ywiki` 仍最先；`applyArtistNames`、改名重算都用同一序；新增 `applyNameOrder`，只重算胜出来源发生变化的画师。
- `platform/priority.js`：`reorderAll` 在同一事务内调用组合根注入的 `onNameOrder(previous, next)`。
- `http/routes.js`：装配该回调；有画师换名时发既有 `panel-changed`，让打开着的画师侧栏重取。
- `settings/routes.js` 本段未改。

图片序：消费链原已读 `source_priority`（`waterfall/display-source.js`、`preview/hd.js`），本段未改。

标签序（裁定 b）：`applyTagsFromVisit` 已按 `priority.pick('tag', …)` 取舍；正常抓取访问对它的调用未接入，`fill.json` 登记 `depends: ["@B04", "@B12"]`。保存排序不改已存标签（规则 611 只存一套）。

用例：`tests/integration/settings/515-save-takes-effect.test.mjs`（起真实 `main.js` 进程，辅助文件 `_app-process.mjs`）。覆盖失败提交不改结果、保存后名称变化、无新首位来源名的画师不变、改平台名后仍按新序、标签写入取舍。**图片部分只断言生产选源函数 `displaySourceOf` 对已落盘序的结果，没有经瀑布流 HTTP 视图。**

## F02 逐账号真实登录状态

- `platform/routes.js`：账号列表在身份三字段之外出料 `loginState`（`valid`／`lapsed`／`unknown`）。判定次序：现行失效事实指向该账号 → 已失效；本进程持有该账号会话 → 有效；其余 → 暂无可信状态。
- `wiring/login-facts.js`：「平台当前失效」收为 `currentLapses` 一处，A02 与账号列表（`createLapseOf`）共用。
- `http/routes.js`：注入 `lapseOf`；无数据目录的装配用默认「无失效事实」。
- `accounts/login.js`：在线核验发布的失效事实带 `accountUid`；新增 `holdsSession`（停用作用域同用）；`onBound` 排到关闭登录窗口之前，避免读到 `success` 时登录成功事实尚未落盘、账号仍显示已失效。
- `AccountPanel.vue`：显示「登录有效／登录已失效／暂无可信状态」。

归属边界：`markSessionInvalid`（启动查新调用，`refresh.js` 不在授权内）发布的事实不带账号。该平台只有一个账号时归到它；有多个账号时都不标已失效（此时 A02 仍按平台提示）。

用例：`tests/integration/platform/504-account-login-state.test.mjs`（三态与 A02 一致、核验事实带账号、真实进程装配接线）；更新 `accounts.test.js`、`52-account-fields.spec.js`、`504-notification-account-tab.spec.js`（后者账号接口为拦截夹具，真实状态由 Node 用例覆盖）。

## F03 取消草稿后清除旧确认

`SourcePrioritySection.vue` 以 `warning` 计算属性（两个常量对象）取代 `pendingChange()`，状态切换时发 `warning-change`；`ExtensionOverlay.vue` 收到即清 `pending`。用例：`515-stale-confirm.spec.js`。

## F04 A02 不叠加历史

- `NotificationSidebar.vue` 对扩展设置地址发 `open-extension`，`App.vue` 直接打开标签，不写 hash。
- 草稿守卫改为按条目序号退回与前进（`settings-extension/history-position.js`），不覆盖既有记录。
- 手工输入 `#/settings/account` 仍把该条目改回内容地址。
- 限制：若别处以 `null` state 调 `replaceState` 会抹掉序号（本会话无法全仓检索）。
- 用例：`504-history-position.test.mjs`、`504-notification-history.spec.js`、`515-guarded-history.spec.js`。

## F05 B07 首次 Esc 只关内层

`ExtensionOverlay.vue` 在 `keydown.esc` 上拦截，经 `DataSection.closeIfOpen()` 先关内层并归还焦点。未沿用原生 `cancel`：按 Chrome 行为推断，无新用户操作的连续 `cancel` 可能直接关闭对话框（未实测）。用例：`530-nested-escape.spec.js`。

## F06 验收通过自动入队尾

`registerNewSource` 改为幂等，`registry.js#runVerification` 在置 `active` 的同一事务内调用。用例：`516-verified-source-joins-orders.test.mjs`。

## F07 可移动资格单一定义

`priority.js#movableSources()` 同供 `reorderAll` 校验与 GET 的 `movable`；前端删固定集合；删冗余 `Set` 去重校验。

## 账目

`artifacts/B10/fill.json`：504 为「已实现」；514、515、516 为「待依赖」（`@B04`、`@B12`，仅标签访问写入链）；52、530、533、534 位置或证据已更新。532 既有 `depends` 写法不带 `@`，本次按派单原文带 `@`，须以校验器实跑为准。`rule-table.md` 不在授权内，未同步。

## 最高要求第 2—5 项逐条表态

2. **模块化**：新增依赖边 `identity → platform/priority`（仓储读名称序、`names.js` 取基础序）、`http/routes → identity/names、wiring/login-facts`、`adapters/registry → priority`、`App → history-position`、`NotificationSidebar → routes#parseHash`。`platform` 未反向依赖 `wiring`。零 `extends`，无新增模块级可变状态。单文件体积本段未机检（`identity/repository.js` 与 `login.js` 请重点复核）。
3. **禁止补丁套补丁**：基础来源序、失效判定、可移动资格各一处实现；旧守卫与旧静态徽标已替换。
4. **不给不存在的东西加判定**：`lapseOf`、`onNameOrder` 的默认值分别对应无事实日志的装配与不处理名称的解析器实例，均可达。存量单维 `reorder` 仍只有测试调用，未处理。
5. **修改空间**：账号状态规则只在 `platform/routes.js`；名称取序只在 `names.js`。`sessions.js` 中「唯一调用方 `login.sessionDisabled`」的注释现经 `holdsSession` 间接调用，该文件不在授权内未改。

## 主控待办

1. 实跑：全量 `node --test`（含起进程的两条用例）、Chrome `tests/e2e/settings` 与 `platform-accounts.spec.js`、构建、四校验器、体积机检、归属快照与指纹。
2. 同步 `rule-table.md`。
