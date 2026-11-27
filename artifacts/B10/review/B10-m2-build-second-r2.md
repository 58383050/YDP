SECOND_REVIEW_FULL: FAIL/4

# B10 M2 施工二审全量 r2

## 候选与范围

独立运行 `node D:/tmp/b05-fp.cjs` 得 `FILE=1190 BYTES=84563 SHA=3599f5a77e9ec9081e7d0dcbe8a343aba84a91282622f9d8b176c248cabff6a9`，与派单一致。复审 F01–F07、实际调用方和十条 seq 的账目。标签正常抓取写入按本轮裁定核对交付段与依赖归属。

F05、F06、F07 关闭。F01、F02、F03、F04 仍阻断。尾行按锁定的七个问题计数。

## F01–F07

### F01 · 名称取序在新写数据上生效，存量绑定仍阻断

独立复跑 `515-save-takes-effect.test.mjs` 通过。真实 PUT 与画师侧栏 GET 证实新写入的来源名可随名称序切换，失败事务保留前值。图片选源函数从落盘顺序读到新首位；生产瀑布流与预览分别在 `src/server/waterfall/order.js:25–33`、`src/server/preview/hd.js:63` 消费该解析器。标签域的访问写入取舍用例通过。账目 514、515、516 的正常抓取调用均为 `待依赖 @B04/@B12`，按本轮裁定接收这一划分。

来源名的现行写者在 `src/server/identity/repository.js:97–100` 改成小写键。该文件 103–110 行读取时仍原样传递存量键，`src/server/identity/names.js:6–13、25–32` 却只用小写名称序取值。原候选的正常绑定路径以大写平台值调用写者，可由 `src/server/identity/binding.js:84–86、140–141` 与仓储整改前后的 diff 核对。

- 真实主进程探针在同一临时库放入旧形状 `[y,X]` 与新形状 `[y,x]`，两个画师保存前均显示 `Y-name`。真实 PUT 返回 `200 X,Y,D,P`，随后画师侧栏返回 `[[1,"Y-name"],[2,"X-name"]]`。两人拥有相同来源名，只因落库键形状不同而得到不同结果。
- 普通 Y/D 存量绑定也受影响。定向实跑通过 `PATCH /api/accounts/:id` 更新原 D 平台名，画师标准名从 `Y original` 错误变为 `D renamed`（HTTP 200），尽管名称序仍是 `Y>D>P`。现有整改用例的新写夹具覆盖不到已有数据。

整改验证应覆盖存量来源名和混合大小写的正常绑定、实际 PUT 后的标准名及普通账号改名，保持 YWiki、基础相对序和事务回滚。

### F02 · 单账号三态通过，同平台多账号仍丢失已知失效事实

`src/server/platform/routes.js:14–29` 与 `src/web/platform/AccountPanel.vue:13–18` 已替换静态徽标。单账号的有效、失效、未知用例和重启时的 A02 定向用例均通过。失败核验也可以产生带账号 UID 的事实。

消费端仍按平台保留最后一条事实。`src/server/wiring/login-facts.js:27–38` 通过 `last.set(fact.platform, fact)` 覆盖同平台其他账号的已知失效，41–46 行投影 A02 又只按平台存在性过滤。`src/server/main.js:138–140` 将绑定成功也落为平台事实。 A02 与账号列表虽共读一个日志，归属仍没有保留到每个账号。

真实主进程探针以两个 Pixiv 账号、临时库和候选事实日志复现。记录 p1 失效后，列表为 `p1=lapsed, p2=unknown`。再记录 p2 的独立失效，变成 `p1=unknown, p2=lapsed`。实际调用 `POST /api/platform/accounts/P/p2/disable` 返回 200 后只剩 `p1=unknown`，A02:P 仍存在。写入现行绑定成功事实会再清掉 A02:P，p1 的已知失效仍未恢复。账号隔离与「明确恢复后任务续行」不能由同平台任一账号的新事实替代。验证应包含两账号失效、单账号重新授权或停用，以及平台聚合提示和可见账号状态的一致性。

### F03 · 原反例已通过，新增内部字段读取仍阻断

独立 Chrome 探针分别在未保存提醒显示时执行取消、保存。两次提醒均消失，下一次明确选择「数据管理」生效，输出两组 `PROMPT false DATA true`。候选的新用例是 `tests/e2e/settings/515-stale-confirm.spec.js`。

整改将原来公开的 `pendingChange()` 换成了父组件直接读取子实例内部计算属性。`src/web/shell/settings-extension/ExtensionOverlay.vue:26–27、62–69` 经 `$refs.priority[0].warning` 读取提示文字和是否可继续的判定。`SourcePrioritySection.vue:64–73` 将 `warning` 声明为自身计算属性，事件只发名字。离开、切标签及顶层导航均走这一消费点。违反最高要求 2 的组件接口边界。验收须通过公开函数或携带所需值的事件消费同一草稿判定，并保留取消、保存和被保护导航的反例。

### F04 · A02 主路径通过，显式设置地址仍能使草稿守卫回到错误历史条目

实际点击 A02 后，账号标签选中并显示「登录已失效」，历史在打开前后均为 `#/review, position=1, length=3`，关闭后一次后退到 `#/misc-search, position=0`。通知事件直开扩展层的修法生效。

`src/web/App.vue:141–166` 仍将同页直接进入的 `#/settings/account` 条目改写为当前内容地址，并将 `contentPosition` 更新到新条目。`src/web/main.js:105、127–129` 仅监听 `hashchange`，同 URL 条目之间的后退无法更新路由位置。精确设置地址仍由 `src/web/shell/routes.js` 注册。

Chrome 反例从 `#/misc-search` 进入 `#/review`，地址栏方式进入 `#/settings/account`，关闭扩展层后后退一次，实际站在 `#/review, position=1`。再打开来源优先级、编辑草稿、后退，本应拦回 position=1。实跑却得到 `DIRTY_RESTORED_ENTRY { hash: '#/review', pos: 2, len: 4 }`。即使用户要留在当前设置，守卫也将浏览器移到了原来的前进条目。现有用例只排布了 hash 互异的历史。验收须检查同 URL 相邻条目的真实位置和后续前进/后退，而不能只比显示地址。

### F05 · PASS

`src/web/shell/settings-extension/ExtensionOverlay.vue:73–81` 接住外层焦点的 Esc，经 `DataSection.vue:21–28` 关闭内层，内层焦点路径由同一关闭函数处理。390×480 Chrome 实跑第一次 Esc 后 B07 面关闭，扩展层仍打开，焦点回到「打开备份、恢复与图库管理」。第二次 Esc 关闭扩展层，原设置抽屉仍可见。用例 `tests/e2e/settings/530-nested-escape.spec.js` 另覆盖从内层焦点退出。

### F06 · PASS

`src/server/platform/adapters/registry.js:132–140` 在验收成功事务中登记三序。`src/server/platform/priority.js:43–58` 对已有排序行保留位置。独立复跑 `516 a pending source joins all three orders when verification passes and can then be reordered` 通过，覆盖真实本地模拟站验收、所属三组队尾与合法重排。现行通过的是工程接缝，真实 K 站状态未作变更。

### F07 · PASS

`src/server/platform/priority.js:37–41、76–83、98–110` 以 `movableSources()` 作为同一资格来源，删除冗余的 `Set` 长度判定。`src/server/settings/routes.js:8–13` 把结果出给 `SourcePrioritySection.vue:95–105`，前端模型根据输入做草稿位移。独立复跑 514、515、516 的 GET、非法 PUT 零写、回滚及移动资格用例通过。F03 的新增组件读取边界单列在原问题内。

## 五项最高要求与账目

| seq | 复审结论 | 原文与直接联动 |
|---:|---|---|
| 52 | 维持通过 | G-CAND-57。平台分组内维持受控登录及账号级停用。定向 `accounts.test.js` 验证三身份字段、Y 无登录入口和双账号停用作用域。无首选账号或凭据编辑。多账号状态的缺口归 504。 |
| 504 | 阻断 | G-CAND-525。分组与 A02 直达通过，真实逐账号状态和导航联动见 F02、F04。 |
| 514 | 阻断 | G-CAND-535。三组纵排、GET 真实排序与验收接入通过，名称序对存量数据见 F01。标签访问写入按裁定登记依赖。 |
| 515 | 阻断 | G-CAND-536。三维提交、校验、事务回滚和草稿提示的原复现通过，存量名称、草稿边界、历史回退见 F01、F03、F04。标签访问写入按裁定登记依赖。 |
| 516 | 阻断 | G-CAND-537。前后端共用服务端可移动资格及操作不写库通过，调整后名称产出见 F01。标签访问写入按裁定登记依赖。 |
| 529 | 维持通过 | G-CAND-550。抽屉在扩展层期间保留挂载，Chrome 退层后抽屉可见，原草稿与滚动恢复路径沿用。 |
| 530 | 通过 | G-CAND-551。正常逐层 Esc 与入口焦点恢复通过，F05 关闭。 |
| 533 | 阻断 | G-CAND-554。顶部三标签与 B07 退层通过，草稿切换及顶层导航见 F03、F04。 |
| 534 | 阻断 | G-CAND-555。明确入口选中对应标签通过，草稿保护依赖 F03 所述组件读取。 |
| 535 | 维持通过 | G-CAND-556。抽屉末尾三入口及顺序与 r1 一致，原有设置入口回归通过。 |

1. **功能完整。** F01、F02、F04 的直接生产消费端反例仍成立。独立对账为 `ROWS 10 FIELD_DIFF 0 PATH_OR_RANGE_BAD 0 SNAPSHOT_MISSING 0`。当前登记将名称消费写为已生效，须同时接受存量数据反例的复核。B10 共 19 行，已实现 10、待依赖 4、待填 5。84、86、502、1079、1105 归 M3。
2. **模块化。** F03 仍有子组件内部字段读取。服务端改动沿仓储公开方法、事件期望载荷和组合根注入，未发现新增深路径读写。单一职责核对了改动处与调用方。移走来源排序后，`priority.js` 的读序、存序、资格和选源一并失去用途；移走适配器验收后，`runVerification` 的启用与登记输出一并失去用途；移走身份命名后，`names.js` 的名称选择、标准名重算与维护同域别名的调用一并失去用途；移走登录事实投影后，`login-facts.js` 的现状与 A02 读口一并失去用途；移走覆盖层草稿保护后，`history-position.js` 的条目序号失去用途。组件实例持有导航、退层、草稿和焦点。快照 429 模块、16 个状态持有者，未发现新增 `extends` 或模块级状态写者。20 KB 机检 `CODE_COUNT=0`，`main.js` 19,430 B，身份仓储 17,649 B，登录实现 14,680 B。
3. **禁止补丁套补丁。** F07 原有的资格双权威已去掉，GET 与 PUT 均读同一资格。F01 写入与读取对来源键的规则仍不一致。F04 的直接设置地址先写 hash，再由扩展层重写地址，仍能复现守卫返回错误条目。
4. **禁止无调用公开面或重复校验。** F07 的重复集合校验已去掉，`registerNewSource` 现有验收调用，`movableSources` 有读取和提交调用。原单维 `reorder` 仍只有用例调用，属于 r1 已指出的存量接口。它未新增生产路径，本轮不另计阻断。
5. **修改空间。** 资格、事务边界和 B07 关闭函数已有单点。F01 来源名的键规则仍分散在写者和解析器。F02 以平台作为唯一事实键，与账号作用域冲突。两者需在各自事实源处修复。

## 验证记录

- 独立复跑两批定向 Node 用例共 46 通过、0 失败。第一批 13 条含 504、514–516、历史条目及 1054；第二批 33 条含身份命名、账号、验收、517、527、528、531。

  ```powershell
  node --test --test-concurrency=1 tests/integration/settings/514-source-priorities.test.mjs tests/integration/settings/515-priority-transaction.test.mjs tests/integration/settings/515-save-takes-effect.test.mjs tests/integration/settings/516-verified-source-joins-orders.test.mjs tests/integration/platform/504-account-login-state.test.mjs tests/unit/web/504-history-position.test.mjs tests/unit/web/504-platform-target.test.mjs tests/unit/web/516-source-priority-moves.test.mjs tests/integration/notifications/1054-login-restart.test.js
  node --test --test-concurrency=1 tests/unit/identity/names.test.js tests/integration/identity/names.test.js tests/integration/platform/accounts.test.js tests/unit/platform/adapters-registry.test.js tests/integration/platform/registry-verify.test.js tests/unit/migration/517-data-management-section.test.js tests/unit/web/527-settings-drawer.test.mjs tests/unit/web/528-no-batch-download-settings.test.mjs tests/unit/web/531-no-legacy-compat-settings.test.mjs
  ```

- F01、F02 的反例探针以 `tests/integration/settings/_app-process.mjs#startApp` 启动独立临时数据目录的真实进程，走候选实际 HTTP 路由。F03–F05 用已有 `dist/web` 和本地拦截夹具在 Chrome 复核鼠标、Esc、浏览器历史及 DOM。未复跑本轮施工构建或全仓测试。
- 离线需求包完整性为 `PASS_PACKAGE_CHECKS_ONLY`。四校验器末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B10`、`PASS ZERO-READER keys=1737`。
- 派单记录构建 exit 0、定向与跨层 610/611。唯一已列红项 `schema-negative.test.js:112` seq 56 在 `artifacts/B10/m2/full-failures-head.txt:91–102` 同样失败，未另计候选阻断。

B10_M2_BUILD_REVIEW_SECOND_R2: PASS 3 / FAIL 4
