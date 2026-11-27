# B10 M2 二审 r2 整改报告（r2）

整改依据：`artifacts/B10/review/B10-m2-build-second-r2.md` F01–F04（F05–F07 已关闭，未改）。

**范围声明：本轮改了书面授权清单之外的一处文件 `src/server/platform/routes.js`**（`loginStateOf` 内两句：`lapseOf` 增传 `accountUid`，归属判断相应简化）。原因：账号列表按平台取失效事实，只改 `login-facts.js` 无法表达同平台两个账号同时失效。该文件在上一轮为 F02 显式授权。请主控追认，或撤销后另行处理（撤销则 F02 账号列表部分不成立）。

**验证状态：本会话未运行任何测试、构建、校验器或体积机检**；新增用例无红态、绿态记录。

## F01 存量来源名大小写键

`identity/repository.js` 新增模块内 `sourceNameIds`：键统一小写，同源大小写共存取小写键（整改前读面实际生效的就是小写键）。`currentSourceNames` 与 `setSourceName` 同经此处，因此下一次写入后每个来源只剩一个键。

用例：`tests/integration/settings/515-legacy-source-keys.test.mjs`（存量大写键改序、D 改名不越过 Y、大小写共存）。该用例用内存库与进程内 `reorderAll`；真实进程路由由既有 `515-save-takes-effect` 覆盖。

## F02 同平台多账号失效隔离

- `wiring/login-facts.js`：失效按（平台，账号）追踪；登录成功事实解除所指账号与平台级失效；不带账号的 `login_restored`（`login.js` 现行发布形状）只解除平台级，不替其他账号恢复。
- A02：任一未停用账号失效即展示该平台一张卡。
- `main.js`：`login_bound` 带 `accountUid`（该行增加 19 字符，改前 19430 B）。
- `platform/routes.js`：见范围声明。

用例：`504-account-login-state.test.mjs` 新增真实进程用例（三账号失效、停用一个、单账号重登、A02 一致）。`main.js` 的 `onBound` 接线需受控浏览器，没有用例经过它。

仍存在的边界：启动查新经 `markSessionInvalid` 发布的失效事实不带账号（`login.js`、`refresh.js` 本轮不在授权内）。它按平台级处理：该平台只有一个账号时归给它；多个账号时 A02 提示平台，账号行不标「已失效」；任一账号重登会解除这条平台级事实。

## F03 父组件直读子组件内部字段

`SourcePrioritySection.vue` 增公开方法 `leaveWarning()`，`ExtensionOverlay.vue` 只经它取提醒；`warning-change` 仍用于清除旧提示。回归沿用 `515-stale-confirm.spec.js`、`515-priority-save.spec.js`。

## F04 同地址相邻历史条目

- `App.vue` 监听 `popstate`；`history-position.js#positionOnPop`：地址与当前内容相同（不会有 `hashchange`）时，把内容序号对到当前条目。
- 提示期间内容条目可能换到同地址邻条，确认后的步数改为点击时计算。
- `web/main.js` 未改。

用例：`504-history-position.test.mjs`、`515-same-url-history.spec.js`（复现 r2 反例，并核对前进/后退到的条目序号）。

## 账目

`fill.json`：504、515、516 的行号与证据已更新，状态不变。`rule-table.md` 未同步。

## 最高要求第 2—5 项逐条表态

2. **模块化**：覆盖层与来源分区之间只经公开方法与事件；无新增依赖边方向变化；零 `extends`；无新增模块级可变状态；`sourceNameIds` 是仓储内部函数，无新公开面。体积未机检（`identity/repository.js`、`main.js` 请复核）。
3. **禁止补丁套补丁**：来源名键规则收在仓储一处；现行失效判定仍只在 `currentLapses`。
4. **不给不存在的东西加判定**：大小写归一与共存取舍针对 r2 复现的存量形状；平台级失效对应现行 `markSessionInvalid` 写出的事实。
5. **修改空间**：账号归属规则在 `login-facts.js` 与 `platform/routes.js`（平台级事实仅单账号归属）两处各管一段。

## 主控待办

1. 追认或撤销 `platform/routes.js` 改动。
2. 实跑：全量 `node --test`、Chrome `tests/e2e/settings` 与 `platform-accounts.spec.js`、构建、四校验器、体积机检、归属快照与指纹。
3. 同步 `rule-table.md`。
