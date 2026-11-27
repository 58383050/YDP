SECOND_REVIEW_FULL: FAIL/1

# B10 M2 施工二审全量 r3

## 候选与范围

独立运行 `node D:/tmp/b05-fp.cjs` 得 `FILE=1192 BYTES=84724 SHA=7865fc04aa9e7f60e35842d6d96704840574674ab5473f9a17d894e76fec7ed6`，与派单一致。本轮复审 F01–F04 与直接调用方，F05–F07 沿用 r2 结论。

F01、F03、F04 关闭。F02 的带 UID 路径已通过，启动查新产生的失效事实仍阻断。尾行按本轮四个问题计数。

## F01–F04

### F01 · PASS

`src/server/identity/repository.js:23–32、108–120` 对来源名存量键做统一归一，合并写回沿用同一读取函数。大小写共存时保留原可见的小写键，别名出处仍由原记录承载。名称排序保存与身份改名继续走同一个标准名解析。

`tests/integration/settings/515-legacy-source-keys.test.mjs` 的大写/小写改序、D 改名和共存去重三例独立复跑通过。真实主进程探针另经 `PATCH /api/accounts/:id` 得 200，Y/D 存量绑定的标准名保持 `Y original`。再经 `PUT /api/settings/source-priorities` 得 200，`GET /api/artist-panel` 返回 `[[1,"X-name"],[2,"X-name"],[3,"Y original"]]`，前两行分别来自大写和小写来源键。标签访问写入继续按既有裁定登记 `待依赖 @B04/@B12`。

### F02 · FAIL

`src/server/wiring/login-facts.js:29–62` 已对携带 UID 的事实按平台和账号追踪，并按仍活动的账号聚合 A02。`src/server/main.js:138–140` 的绑定成功事实已携带 UID。`504 two Pixiv accounts keep separate lapses through disable and re-login` 独立复跑通过，覆盖先后失效、停用一个账号、写入其他账号绑定成功事实以及 A02。

同一失效事实的生产调用方仍不能保住已知的账号。启动查新经 `src/server/main.js:174–179` 装配。`src/server/platform/refresh.js:62–73` 已持有实际授权身份 `auth.accountUid`，且以它作为此请求的账号，收到 `requires_login` 后第 101–103 行却只调用 `markSessionInvalid('P')`。 `src/server/platform/accounts/login.js:305–308` 发布无 UID 的失效事实。此事实在 `src/server/wiring/login-facts.js:34–39` 退为平台级，而且同平台任一账号重登都会解除它。`src/server/platform/routes.js:14–19` 在多账号时只能显示未知状态。

独立探针在临时库登记两个 Pixiv 授权账号，用实际的 `createStartupRefresh` 与 `createAccountLogin` 走 `requires_login`，注入授权账号和模拟请求结果。实际账号和通知 HTTP 读面来自隔离主进程。随后向同一日志写入候选定义的 p2 绑定成功事实。输出如下。

```text
PROBED {"authAccount":"p1","target":"managed-not-auth"}
LAPSE {"platform":"P","accountUid":null}
AFTER_KNOWN_P1_FAILURE {"accounts":[["p1","unknown"],["p2","unknown"]],"a02":["A02:P"]}
AFTER_P2_LOGIN_BOUND {"accounts":[["p1","unknown"],["p2","unknown"]],"a02":[]}
```

此处来源可以精确归属。p2 重新登录后，p1 未重新核实，A02 已消失。该反例落在同一个 F02 账号作用域问题内。整改验收应从启动查新真实失效分支传递它已经持有的授权账号，验证 p1 失效后 p2 重登不会清除 p1 的状态和提示。历史无 UID 事实仍可使用平台级规则。

### F03 · PASS

`src/web/shell/settings-extension/SourcePrioritySection.vue:64–73、86–89` 对外提供 `leaveWarning()` 与 `warning-change` 事件。`ExtensionOverlay.vue:26–27、62–70` 只通过该方法取得草稿提醒，内部属性留在来源分区。Chrome 复跑先调序，再点击另一标签触发提示，分别取消和保存后提示均消失。两次点击数据管理均选中目标，输出 `prompt false data true`。

### F04 · PASS

`src/web/App.vue:121–132` 安装并清理 `popstate` 监听。`src/web/shell/settings-extension/history-position.js:10–14` 同地址前进/后退时同步条目序号，异地址交给原 `hashchange` 路由。`App.vue:148–174` 在确认时以当前条目计算步数。A02 仍经事件打开覆盖层，独立 Chrome 探针的历史长度前后均为 3。

Chrome 复跑 r2 顺序。从杂图页到审核页，再经精确设置地址形成两个相邻审核页条目。关闭、后退到审核页 position 1 后修改草稿，再按后退，拦回的实际位置仍为 1。点「留在当前设置」后再重做后退并同意离开，落到杂图页 position 0。连续前进依次落到审核页 position 1、2。两个后续条目均保留。 `504-history-position.test.mjs` 两例也已独立通过。

## 五项最高要求与账目

| seq | 交付段复核 | 对应义务及证据 |
|---:|---|---|
| 52 | 通过 | G-CAND-57。原有受控登录入口、身份隔离、特定账号停用及不新增首选账号的结论沿用。重新运行 `accounts.test.js` 含两账号停用回归。 |
| 504 | 阻断 F02 | G-CAND-525。分组、A02 直达及带 UID 的状态联动通过。启动查新已知 UID 没进入失效事实。 |
| 514 | 交付段通过 | G-CAND-535。三序独立，旧名称键切到新首位，标签访问写入待依赖。 |
| 515 | 交付段通过 | G-CAND-536。原子保存、存量名称、草稿和历史联动均通过本次定向证据，标签访问写入待依赖。 |
| 516 | 交付段通过 | G-CAND-537。可移动规则沿用 F06/F07 结论。来源名存量结果通过，标签访问写入待依赖。 |
| 529 | 通过 | G-CAND-550。沿用 r2 的原抽屉挂载、草稿及位置保护结论。 |
| 530 | 通过 | G-CAND-551。沿用 r2 的 F05 退层、背景隔离和关闭恢复结论。 |
| 533 | 通过 | G-CAND-554。三标签和嵌套层结论沿用，旧草稿提示与前进/后退反例均通过。 |
| 534 | 通过 | G-CAND-555。明确入口仍直达对应标签，取消或保存后旧确认不再覆盖新选择。 |
| 535 | 通过 | G-CAND-556。沿用原设置项之后三入口独立分组结论。 |

1. **功能完整。** 逐账号状态的生产调用链仍有 F02。原有 10 条证据均可定位。`fill.json` 与 `rule-table.md` 的 ID、位置、计划、证据、状态逐字段一致。504 当前登记为「已实现」，本轮反例属于其交付段。514／515／516 的标签访问写入仍挂 `@B04/@B12`。登记总数为已实现 10、待依赖 4、待填 5。
2. **模块化。** F03 已改为组件方法和事件契约。F01 的来源键归一留在仓储内部。F02 的装配通过公开读口，F04 的监听由 App 成对注册和清理。单一职责核对覆盖这些改动的全部输出与消费端。名称键映射只为身份名称来源读写，移走它这一读写链即消失。失效事实与 A02 视图一起依附于登录状态事实投影。提示方法与事件一并服务排序草稿的离开保护。历史编号及同址同步一并服务扩展设置导航。改动采用工厂注入、事件和组合。快照 429 模块、16 个状态持有者，未发现新增模块级可变状态或继承。体积 `CODE_COUNT=0`，`main.js=19449 B`，身份仓储 `17995 B`。
3. **禁止补丁套补丁。** 名称键读写收归同一仓储。草稿提醒保留单一判断，两个浏览器事件共用存于条目自身的序号。F02 尚未把已知 UID 传给现有事实生产口，修复落点在原生产路径。
4. **禁止无调用公开面或重复校验。** 新的 `leaveWarning()` 和 `positionOnPop()` 均有生产调用。存量大小写共存和历史平台级事实都有现存输入。F05–F07 的公开面与资格处理沿用 r2 结论。
5. **修改空间。** 来源键、提醒、条目位置和登录事实投影均集中在相应职责。F02 在现有请求处已拿到授权账号，断点位于它到失效事实之间。

整改报告记录 `src/server/platform/routes.js` 有一处执行授权范围差异。本轮按派单的完整指纹审核该接线内容。

## 验证记录

- 两批定向 Node 用例合计 `51 pass / 0 fail / 0 skipped`。另有两个独立临时库探针，实际输出见 F01 和 F02。

  ```powershell
  node --test --test-concurrency=1 tests/integration/settings/514-source-priorities.test.mjs tests/integration/settings/515-priority-transaction.test.mjs tests/integration/settings/515-save-takes-effect.test.mjs tests/integration/settings/515-legacy-source-keys.test.mjs tests/integration/settings/516-verified-source-joins-orders.test.mjs tests/integration/platform/504-account-login-state.test.mjs tests/unit/web/504-history-position.test.mjs tests/unit/web/504-platform-target.test.mjs tests/unit/web/516-source-priority-moves.test.mjs tests/integration/notifications/1054-login-restart.test.js
  node --test --test-concurrency=1 tests/unit/identity/names.test.js tests/integration/identity/names.test.js tests/integration/platform/accounts.test.js tests/integration/platform/refresh.test.js tests/integration/platform/refresh-verify.test.js tests/unit/migration/517-data-management-section.test.js
  ```

- Chrome 独立探针使用候选已有 `dist/web` 和本地请求夹具。F03–F04 的确认、取消、前进与后退是浏览器实际交互。构建和更广回归结果引用派单的记录。
- 原件包完整性检查 `PASS_PACKAGE_CHECKS_ONLY`。四校验器末行 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B10`、`PASS ZERO-READER keys=1736`。
- 账目核对 `ROWS 10 FIELD_DIFF 0 PATH_OR_RANGE_BAD 0 SNAPSHOT_MISSING 0`。序号覆盖齐全。

B10_M2_BUILD_REVIEW_SECOND_R3: PASS 3 / FAIL 1
