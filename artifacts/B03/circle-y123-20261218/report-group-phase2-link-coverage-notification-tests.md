# 第二阶段链接导入完整链测试（收尾）

- 批次：B03　执行席：group/group（单一执行席；未派 astra、未递归派单）
- 日期：2026-12-19
- 报告：`artifacts/B03/circle-y123-20261218/report-group-phase2-link-coverage-notification-tests.md`
- 依据：`dispatch-group-phase2-link-coverage-notification-tests-r2.md`、`report-group-phase2-new-rulings-tests-red.md` §2.1/3/4、`report-group-phase2-new-rulings-inventory.md` §4.1/7、`pending-user-requirements-20261219.md`
- 状态：本单测试补齐完成；产品整改待用户明确授权

## 0. 判据与边界

- 判据＝`AGENTS.md`「最高要求」五项（功能完整、模块化、禁止补丁套补丁、禁止给不存在的东西加判定、留下良好修改空间）。
- 本单仅改测试与报告：产品代码只读，未改 `src/`、`dist/`、运行库、配置；未提交/推送；未启动生产服务；未接触生产数据/凭据/真实图片。
- 所有用例使用 `os.tmpdir()` 临时库与临时图库目录；站点响应为合成数据，经 `createPlatformClientFactory` 的 `extract`/`request` 注入，不触外网；命令前清空 `HTTP_PROXY/HTTPS_PROXY/ALL_PROXY`。

## 1. 已完成：1053 通知测试纠偏（5 绿 1 红）

- 文件：`tests/integration/notifications/1053-dpy-and-candidate-providers.test.js`（已修改，`M`）
- 命令：`$env:HTTP_PROXY=''; $env:HTTPS_PROXY=''; $env:ALL_PROXY=''; node --test --test-concurrency=1 tests/integration/notifications/1053-dpy-and-candidate-providers.test.js`
- 实际输出：`ℹ tests 6 / ℹ pass 5 / ℹ fail 1`，exit 1（与 r2 日志第 33261 行及后续一致）。
- 绿（保留原有效行为）：DPY 失败 A15 跨重启保留/重试后消失；更新决定取代旧失败；明确双候选全部出 A04 且逐一确认后消失；强证据自动绑定不出 A04；A15 使用当前画师名并保留平台。
- 红（预期真实缺陷）：`B08-1046 弱证据候选在完整建表核查完成前不出 A04 卡`
  - `AssertionError: 建表核查完成前不得提前出待确认通知`；`actual: [{ code: 'A04', ... }]`，`expected: []`
  - 位置：`tests/integration/notifications/1053-dpy-and-candidate-providers.test.js:55`
  - 产品位置：`src/server/wiring/notification-domain.js:44`、`src/server/notifications/cards.js:79`、`src/server/identity/candidate-reads.js:35`（弱候选入队即投影 A04，无「完整建表核查完成」门槛）

## 2. 新增：跨站链接导入完整链组合测试

- 文件：`tests/integration/identity/835-link-import-chain.test.mjs`（新增未跟踪，17,753 B < 20 KB，无行尾空白）
- 复用：`libraryFixture`/`makeFolder`（临时库+图库）、`createPlatformClientFactory`（真实适配器 + 合成响应注入）、`createIdentifyRoutes`、`createCrawlStartup`、`createTestEngine`/`yRecord`（617 夹具）。
- 未重复：`835-link-coverage`（纯解析 16 绿）、`835-import-folder`（Y 目录三红）、`617-first-full`（首次全量四例）、`135-firstparty`（12 站适配器全链）、`835-artist-tag-url`（Y/D 标签页）、`119-all-sites`（active S/X）。
- 命令：`$env:HTTP_PROXY=''; $env:HTTPS_PROXY=''; $env:ALL_PROXY=''; node --test --test-concurrency=1 tests/integration/identity/835-link-import-chain.test.mjs`
- 实际输出：`ℹ tests 9 / ℹ pass 5 / ℹ fail 4`，exit 1。

### 2.1 绿态（5）

1. `835 G/R34/S 作品与标签页经真实适配器核实后绑定并登记首次全量`
   - G 作品页 `s=view&id=654`、G 标签页 `s=list&tags=g_artist`、R34 标签页、S（active）作品页 `/post/show/999`、S 标签页 `/post?tags=s_artist`。
   - 结果：候选 `platform/accountUid` 与站点核实一致且 `strength=strong`；账号落库；`onFetchScopeAdded` 触发 `crawlStartup.enroll`；新账号任务 `scope=full_history`。
2. `835 P 主页/作品/pximg 直图经真实领域核实后绑定并登记首次全量`
   - `/users/9001`（fetchUser 核对）、`/artworks/555`、`i.pximg.net/.../555_p0.jpg`（直图→PID→fetchIllust）。
   - 结果：均绑定 `P/9001` 并立即登记 `full_history`。
3. `835 Y/D 作品链接经真实适配器核实后绑定并登记首次全量`
   - Y `/post/show/777`（`post.json` + `artist.json`）→ `Y/501`；D `/posts/888`（`posts/888.json` + `artists.json`）→ `D/601`；均登记 `full_history`。
4. `835 一手站点主页与作品链接经真实适配器核实后绑定并登记首次全量`
   - 12 站（TWITTER/BLUESKY/SKEB/MISSKEY/PAWOO/ARTSTATION/DEVIANTART/TUMBLR/NEWGROUNDS/BILIBILI/WEIBO/LOFTER）主页与作品链接逐站核实、绑定、登记 `full_history`（绿）。
5. `835 Yande MD5 直图与 D/G/R34/S 直图、未知链接不臆造作品或画师`（负例）
   - Yande `/image/<md5>/...`、`/jpeg`/`/sample` 形态、D CDN、G/R34/S 直图、未知 host、伪造子域 → 全部 `{ outcome: 'uncertain', candidates: [] }`；未发起站点查询；无账号/画师/抓取集合写入。

### 2.2 红态（4，均对应已知产品缺口，未改产品）

1. `835 一手站点主页导入成功后立即创建同名画师文件夹`
   - `AssertionError: 链接导入成功后必须立即创建画师文件夹（当前产品未创建）`，`actual: null`。
   - 根因同 `835-import-folder` §2.5：`src/server/identity/identify.js:16-18` → `createArtistFromIdentification`/`registerArtist`（`binding.js:65-78,253`）不调用 `withSplitFolder`/`assign`。
2. `835 G 作品导入遇到同名文件夹时复用原画师`
   - `AssertionError: 同名文件夹已存在时须复用原画师`，`2 !== 1`（另建第二个画师）。
   - 根因同上：URL 导入不查同名文件夹归属。
3. `835 链接导入的新账号首次全量完成后记录 first_full_done=1`
   - 导入后 `full_history` 任务创建且引擎执行 `done` 均为绿；红在 `account.first_full_done`：`0 !== 1`。
   - 根因同 `617-first-full` §2.6：`src/server/crawl/engine.js:227`/`scheduler.js:127` 完成后无 `setAccountFirstFullDone(id, true)` 生产调用（`repository.js:242-244` 仅有定义）。
4. `835 Yande 图片直链 MD5 须经站点核实后才可绑定画师`
   - `AssertionError: Yande MD5 直链须经站点查证...`，`actual: 'uncertain'`；未发出任何站点请求。
   - 产品位置：`src/server/platform/source-url.js:213-224`（MD5 仅识别形态，注释明示「工程内没有图片直链反查入口」）；`src/server/identity/input-resolve.js` 无 MD5 分支；`src/server/platform/adapters/yandere.js:172-195` 仅有 `id:`/`artist.json` 查询，无 `md5:` 查询。

## 3. 逐站覆盖矩阵（本轮新增证据）

| 站点/组 | 主页/标签页 | 作品页 | 直图 | 结果 |
|---|---|---|---|---|
| P | `/users/<uid>`（fetchUser 核实） | `/artworks/<pid>` | pximg 直图→PID | 绿（绑定+首次全量） |
| Y | 标签页已由 835-artist-tag-url 覆盖；`/artist/show/<id>` 不支持（缺口） | `/post/show/<id>` | MD5 直图：仅识别形态，反查缺失（红） | 作品绿 / MD5 红 |
| D | 标签页已由 835-artist-tag-url 覆盖；`/artists/<id>` 不支持（缺口） | `/posts/<id>` | CDN 直图未识别（诚实负例） | 作品绿 |
| G | 标签页 `s=list&tags=` | `s=view&id=` | 直图未识别（诚实负例） | 绿 |
| R34 | 标签页 `s=list&tags=` | 已由 835-link-coverage 解析；本轮补标签页链 | 直图未识别（诚实负例） | 绿 |
| S | active 后标签页 `/post?tags=` | active 后 `/post/show/<id>` | 直图未识别（诚实负例） | 绿（active 注册后） |
| 12 一手站 | 12/12 主页 | 12/12 作品 | 无可靠直图反查 | 绿（绑定+首次全量） |

## 4. 缺口与未覆盖（需用户裁决/后续整改）

1. **Yande MD5 反查未实现**（红）：`source-url.js:213-224` 仅作线索，`workLinkOf` 返回 null；需经站点 `md5` 查询核实后才可绑定，禁止按文件名数字臆造作品号。
2. **D/G/R34/S 直图无反查入口**（诚实负例）：`workLinkOf`/`parseHomepageUrl` 不识别这些直图；工程内无 MD5 反查实现（`rg "md5:" src/` 空）。本轮只锁定「不臆造 ID」；是否要求 D 等站 MD5 反查待用户裁决。
3. **URL-only 导入不建/不复用目录**（红）：同 835-import-folder §3.4，本文件在一手站与 G 链上复核。
4. **首次全量完成位无写回**（红）：同 617 §3.5，本文件在「导入→enroll→engine→回写」组合链上复核。
5. **Y/D 专用画师页**（`/artist/show/<id>`、`/artists/<id>`）未识别：`parseHomepageUrl` 仅认 P/一手站/通用 `/profile`；现覆盖依赖标签页与作品页。是否纳入主页裁定待确认。
6. **S 默认无 active 种子**：默认库不注册 S；本文件按 119 的 active 注册路径验证，未改变默认负例。
7. **未运行**：全仓 `node --test` 回归、构建、校验器、e2e、发布；属后续门禁阶段。

## 5. 相关回归复核（未引入新失败）

- 命令：`node --test --test-concurrency=1 tests/integration/platform/835-link-coverage.test.mjs tests/integration/library/835-import-folder.test.mjs tests/integration/crawl/617-first-full.test.mjs tests/integration/identity/835-notification-timing.test.mjs tests/integration/notifications/1053-dpy-and-candidate-providers.test.js`
- 输出：`ℹ tests 32 / ℹ pass 25 / ℹ fail 7`，exit 1。
- 7 红均为已知缺口：617（2，完成位/第二账号）、835-import-folder（3，建/复用/冲突）、835-notification-timing（1，弱候选过早 A04）、1053（1，同上）；`835-link-coverage` 16/16 全绿。与本轮改动前一致，无新增失败。

## 6. 本轮文件

- 修改：`tests/integration/notifications/1053-dpy-and-candidate-providers.test.js`
- 新增：`tests/integration/identity/835-link-import-chain.test.mjs`
- 报告：`artifacts/B03/circle-y123-20261218/report-group-phase2-link-coverage-notification-tests.md`
