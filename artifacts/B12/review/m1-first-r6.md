B12_M1_FIRST_R6: PASS

# B12 M1 整改后一审 r6（增量：5 条阻断的账目对齐）

## 1. 范围与取证方式

- 判据来源：`artifacts/B12/review/m1-second-r3.md` 的 R3-01～R3-05，覆盖 6 个 seq（839、841、884、907、918、920）。
- 账目载体：`artifacts/B12/fill.json`、`artifacts/B12/rule-table.md`；欠账载体 `artifacts/B12/debt.md`。
- 复现探针落在 `D:/tmp/b12-r6/`（`884-probe.mjs`、`907-probe.mjs`）：真实 `createHandler` + 真实迁移库/临时目录，只以探针文件驱动，未改产品源码、未改测试。
- 未跑全量 `node --test`、未跑 build、未跑四校验器（按派单由二审负责）。

## 2. 逐 seq 判定

| seq | 判定点 | 实测末行 | 判定 |
|---:|---|---|---|
| 839 | `loc` 是否承载 P 登录链；`ev` 能否单跑 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/b12/839-legacy-p-auth-entry.test.mjs` → `# tests 1 / # pass 1 / # fail 0 / # skipped 0`，`EXIT=0` | PASS |
| 841 | 主证据是否为真实登录服务；守卫是否标「注入 startLogin，仅作补充」 | `node --test --test-concurrency=1 --test-reporter=tap tests/integration/platform/accounts.test.js` → `# tests 6 / # pass 6 / # fail 0 / # skipped 0`，`EXIT=0` | PASS |
| 884 | `未实现` 是否成立；`owed` 是否指向具名欠账条目 | 探针 `GET2 http=200 bytes=34 decoded=false sourceFetches=1`，`GET3` 同值 | PASS |
| 907 | `未实现` 是否成立；`owed` 是否指向具名欠账条目 | 探针 `SECOND http=200 {"accepted":true,"created":false,"reason":"local_complete"}`、`TASKS_AFTER=1`；`588` 用例 `# tests 3 / # pass 3 / # fail 0` | PASS |
| 918 | `ev` 是否含 Shift 真实断言行，三段是否都有真实证据 | 读 `selection.spec.js:62,80,97` 与 `fast-scroll.spec.js:74` 断言正文 | PASS |
| 920 | `loc`/`ev` 是否与 `gap` 一致，不再把 917 的证据挂本行 | 读两载体与 `tests/unit/b12/920-source-platform-filter.test.mjs:10-19` | PASS |

## 3. 884（R3-01）：损坏封面不重建，`未实现` 成立

复现命令：`node D:/tmp/b12-r6/884-probe.mjs`（真实 `GET /api/cover/9`，真实 `createCoverCache` + `createCoverGenerator` + `createHandler`，临时目录落盘）。实际输出：

```
FIRST http=200 bytes=95 decoded=true sourceFetches=1
CORRUPTED binBytes=34 metaExists=true
GET2 http=200 bytes=34 decoded=false sourceFetches=1
GET3 http=200 bytes=34 decoded=false sourceFetches=1
```

首次请求由生成器产出可解码封面并写缓存（`sourceFetches=1`）；把同一 `9_single.bin` 改成非零长度坏字节、保留有效 `.meta.json` 后，连续两次请求仍 `200` 返回坏字节（`decoded=false`），取源次数不再增加，即**不重建**。与 `fill.json`/`rule-table.md` 的 `gap`（`cover/routes.js:33-43` → `generator.js:180-185` → `cache.js:101-113`，两次均 `http=200 decoded=false sourceFetches=1`）逐项一致。

`owed=B12-DEBT-04` 与 `debt.md:12` 具名条目双向对应，条目写明验收＝「同缓存损坏后请求触发重建并返回可解码封面」。741/743 只覆盖长期留存与清理边界，未冒充修复证据。

## 4. 907（R3-02）：文件存在时人工重下载无新任务，`未实现` 成立

复现命令：`node D:/tmp/b12-r6/907-probe.mjs`（真实迁移库 + 真实 HTTP `/api/download/request` + 真实磁盘）。实际输出：

```
FIRST http=200 {"accepted":true,"created":true,"task":{...}}
TASK status=completed fileCount=1
LIBFILE rel=画师甲/3/8001 p0 画师甲.jpg present=1 versionId=null
SECOND http=200 {"accepted":true,"created":false,"reason":"local_complete"}
TASKS_AFTER=1
```

首个任务完成后文件仍在（`present=1`），再次显式请求同一卡片得到 `created=false / reason=local_complete`，任务总数仍为 1。另一入口 `POST /api/library/redownload` 由 `tests/integration/download/588-redownload-triggers.test.js:125-137` 实测：已有文件返回 `400 file_not_missing`、任务 0（该文件单跑 `# tests 3 / # pass 3 / # fail 0`，`EXIT=0`）。两个可达入口都不受理「文件存在时的人工重下载」，`未实现` 成立。

`owed=B12-DEBT-05` 与 `debt.md:13` 具名条目双向对应，条目写明验收＝「文件存在时显式人工重下载产生新任务，且按 GM-287 不误覆盖」。

## 5. 841（R3-05）：主证据改为真实登录服务

- 主证据 `tests/integration/platform/accounts.test.js:73-78` 走 `startPlatformEnv`：夹具 `tests/integration/platform/_fixture.js:346-352` 使用真实 `createAccountLogin`，只替换 `browserLauncher`（替身仅提供假站点页面与 Cookie 字节，不替换登录判定链）。该用例断言 `POST /api/platform/login {platform:"Y"}` → `400 no_login_for_platform`。
- 单跑 6 项全过（`# tests 6 / # pass 6 / # fail 0`，`EXIT=0`），无桩件空响应。
- 两载体 `ev` 均已把 B12 守卫 `841-no-y-standalone-login.test.mjs` 标为「注入 startLogin 的守卫，不作唯一证据」，与 `:15-27` 自造 `login` 对象的事实一致。

## 6. 839（R3-04）：`loc` 已落到 P 登录链

逐段核对两载体 `loc`：

- `src/server/platform/routes.js:62-67`＝`POST /api/platform/login` → `login.startLogin(platform)`（`:66`）。
- `src/server/platform/accounts/login.js:94`＝`createAccountLogin` 声明；`:109-129`＝`startLogin`（协议表校验、在途去重、`runFlow`）；`:136-173`＝`runFlow` 轮询 Cookie/UID 并校验。
- `src/server/platform/accounts/browser.js:16-43`＝生产缺省 `puppeteerLauncher`（受控窗口、`cookies()`/`pageUrl()`/`close()`）。

原 `loc` 的 Y 作品适配器与会话模块已移除。用例 `839-legacy-p-auth-entry.test.mjs:19-40` 经真实 HTTP 走上述链，单跑 `1/1 fail 0`、`EXIT=0`。

## 7. 918（W-06）：Shift 真实断言行已入账

两载体 `ev` 现为 `selection.spec.js:62（Ctrl／Space）,80（Shift 连续多选）,97；fast-scroll.spec.js:74`。逐段读断言正文：

- `:62` 用例在 `:74` 按 `Control+a`，`:76-77` 断言选中数＝全部可选行且逐条回写（`posts.length===TOTAL`）。
- `:80` 用例在 `:86` 以 `modifiers:['Shift']` 点击第 4 行，`:87` 断言闭区间 `ids.slice(0,4)`；`:88-89` 断言锚点前移；`:93-94` 反方向闭区间。
- `:97` 覆盖 Ctrl 单项切换与 Space 单项只发一次事件。
- `fast-scroll.spec.js:74` 为真实拖动滑块用例（`:80-89` 鼠标按下/移动/抬起、浮窗显隐与列表滚动）。

Ctrl／Space、Shift、快速定位三段均有真实浏览器断言，B12 的 `918-no-auto-stream-switch` 已注明属 915、不作本行证据。

## 8. 920（R3-03）：`loc`/`ev` 已与 `gap` 一致

- `loc` 已改为「缺席（提示位置 UI-01—UI-08 未锁定）」，并列出实际存在的四个控件作缺席依据：`filter-strict／filter-lenient／filter-blacklist／filter-restore`（`ViewFilterControl.vue`）。
- `ev` 明确写「实测对象是 917／PF-089 的来源筛选，不作本行证据」；`tests/unit/b12/920-source-platform-filter.test.mjs:10-19` 实际是 `createWaterfallRoutes` 路由枚举 + 严格/宽松控件字符串，确非本行的右键提示定位。
- `gap` 与 `debt.md` §二一致：原件 `PF-092 status=NO_GRILL` 未决，去向＝用户裁决后另立施工单；`fill.json` 状态 `未实现` 与其余 9 条 NO_GRILL 行同口径（均 `未实现` + `gap` 写未决），与原件 `status` 不矛盾。

## 9. 两载体分布与守恒

| 载体 | 已实现 | 待依赖 | 未实现 | 合计 |
|---|---:|---:|---:|---:|
| `artifacts/B12/fill.json` | 145 | 2 | 15 | 162 |
| `artifacts/B12/rule-table.md` | 145 | 2 | 15 | 162 |

逐字段比对 `id / loc / plan / ev / status`：162 行 **0 差异**、列数异常 0；本轮 6 个 seq（839、841、884、907、918、920）在两载体上逐字段相同。`884→B12-DEBT-04`、`907→B12-DEBT-05` 在 `fill.json` 的 `owed` 与 `debt.md` §一具名条目双向对应。

## 10. 观察项（WARNING，不阻断）

- **W-01（884）**：`loc` 只列 `cache.js:32`、`generator.js:64`、`routes.js:47`，实际的损坏读取链 `routes.js:33-43 → generator.js:180-185 → cache.js:101-113` 只写在 `gap`；建议把该链的入口行并入 `loc`，便于终局勾选时直接定位缺席面。
- **W-02（907）**：`loc` 的 `src/server/download/redownload.js:1` 是文件头注释，实现自 `:4-10`；建议改指 `:4`。
- **W-03（918）**：`loc` 的 `src/web/artist-panel/FastScroll.vue:2` 是注释行，组件实现自 `:6`（`data-testid="fast-track"` 在 `:10`）；建议改指 `:6` 或 `:10`。
- **W-04（841）**：`ev` 文案「Y 400／P 成功」中，P 成功实际在 `accounts.test.js:28-40`（`:34` 登录、`:39` `loginState=valid`），`:73-78` 只覆盖 Y 400；建议把 P 成功锚点补成 `:28-40` 或删去该半句。
- **W-05（920）**：`loc` 的 `ViewFilterControl.vue:11,18` 只覆盖严格／宽松两项，所列 `filter-blacklist`、`filter-restore` 分别在 `:21`、`:25`；建议补齐锚点。
- **W-06（907 旁证）**：`588-redownload-triggers.test.js:125` 用例标题写「非缺失文件仍 404」，实际断言 `res.status===400`（`:134`）；既有用例非本轮改动，建议改标题为 400，避免与账目「400 file_not_missing」口径混读。

## 11. 结论

- R3-01（884）、R3-02（907）、R3-03（920）、R3-04（839）、R3-05（841）全部闭合；918 的 Shift 证据已入账且三段均有真实断言。
- 6 个 seq 的 `loc`/`ev`/`status`/`owed`/`gap` 与实现、用例、欠账清单一致；两载体 162 行守恒、零差异。
- 未发现新的功能缺漏或证据不成立项；6 条观察按 WARNING 记，不占阻断。

closed=6/6 FAIL=0
