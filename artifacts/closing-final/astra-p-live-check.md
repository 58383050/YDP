# 实机 P 按钮排查与修复

2026-12-13 16:26–16:33 北京时间，基线 86448a2b8f2a696385fceaf0a929bba6d99dedf0，Node v24.21.0。B02 seq 1098，联查 B03 启动发现及画师行。生产库 .data/r275.db 用 DatabaseSync(readOnly:true) 读取，保留 WAL 可见性。未写生产库、未重启服务。没有输出登录 UID、凭据、密钥、出口 IP 或本地文件名。

## 现场

**侧栏没有可显示的 P 画师账号。** 登录账号存在，作品查询却收到验证页。修复已在新进程中通过真实 Pixiv 请求及内存库发现验证，生产进程 46500（127.0.0.1:3001，16:21:19 启动）仍运行改前代码。需要重启后端并等待完整发现，再查生产绑定与面板。刷新网页不会重载后端模块。

- 初查 account 活动 Y 511、D 19，binding_candidate 的 Y 待办 109，work_source 的 Y 47856、D 5475。以下 SQL 初查和结束复查均为 0 / 0 / 0。

```sql
select (select count(*) from account where platform='P') bindings,
       (select count(*) from binding_candidate where platform='P') candidates,
       (select count(*) from work_source where source='P') works;
```

- GET /api/artists 返回 404。实际 GET /api/artist-panel 返回 200，918 位画师，展开 artists[].accounts 后 platform=P 共 0 条。路由在 src/server/artist-panel/routes.js:16–19。src/web/artist-panel/SourceButtons.vue:16,147–153 遍历账号并隐藏停用项。接口已无 P 数据，本次没有修改前端或重建 dist/web。
- GET /api/platform/accounts 两条 P 登录状态分别为 valid、unknown。库内 #2、#3 均 active，平台及对应端口的会话 UID 与记录一致。7911、7912 均监听，16:21:28 最近 exit-check 均 ok、verified=1。GET /api/dashboard/ports 显示两口 idle、unique、无冷却，pixivState 为 unknown。该视图没有直接暴露池内资格。
- 用最近出口观测与节点别名在独立 createPortPool 重建两口映射，以各自实际端口凭据调用 createPortQualifier.qualifyPort 和 verifyPixivSession。7911、7912 均得到 qualified=true、probe=ok、failedItems=[]，首页均 HTTP 200 且 self 身份匹配。这是当前重测结果，无法据此倒推原进程每次调度。

## 真实请求对照与发现

读取 Y 1155913 的 origin_url，经 workLinkOf 得到 P 116507246。使用生产目标 https://www.pixiv.net、相同端口和对应 Cookie，逐口 GET /ajax/illust/116507246。

|端口|改前 fetchIllust 与 httpGet 复测|使用首页 Referer 和 User-Agent|改后生产客户端复测|
|---|---|---|---|
|7911|http_403，403，cf-mitigated=challenge，Just a moment...|200，JSON|resolveIdentifyInput 返回 ok，候选 1，fetchUser 返回 ok 且 UID 相符|
|7912|http_403，403，cf-mitigated=challenge，Just a moment...|200，JSON|resolveIdentifyInput 返回 ok，候选 1，fetchUser 返回 ok 且 UID 相符|

原先首页和 AJAX 的请求头不同。src/server/wiring/startup-identity.js:43–57,75–105 将 http_403 归为暂停该来源并重试，后续 P 查询在本轮会被跳过。src/server/identity/startup-discovery.js:279–289,354–389 的优先阶段也会跳过 P 本站，完整阶段才查。现场复现了足以阻断发现的失败，未取得生产进程逐次发包日志，不能确定进程当时已走到哪个样本，也未单独归因某一个请求头。

进一步取实库画师 #1 的 15 条文件记录，由 localWorks 选出两件归属唯一的 P 样本。以生产客户端、独立核验的端口池、真实 P 请求运行 discoverPendingArtists，身份仓储使用 migrate 后的 :memory: 新库，作品归属由只读图库映射到临时画师。隔离无关的 Y 搜索和搜图，均返回空结果。输出 `startup identity discovery started pending=0`、`memory [ 'P' ] []`，即自动绑定 P 一条、无候选。此验证不代表生产已回填，也不代表单条回链即可自动绑定。

## 改动与验证

[选择] 复用已通过首页核验的请求上下文，Referer 从实际 origin 生成，保留调用方请求头与端口会话。另一种做法是失败后额外重试，会增加请求且改变已有暂停语义。本次保持 403 分类、退避和绑定门槛不变。

|seq|实现与证据|
|---|---|
|1098|src/server/platform/pixiv-request-headers.js:2–9 统一构造，accounts/pixiv-session.js:37 和 adapters/pixiv.js:35 调用。tests/integration/platform/1098-pixiv-challenge.test.mjs:14 新增“1098 Pixiv 作品与回链作者查询沿用已核验会话的请求头”。先跑该文件 4 项 3 过 1 败，行 29 实得 http_403、预期 ok。改后下列相关测试 67/67，0 fail、0 skip。|

```powershell
node --test --test-concurrency=1 tests/integration/platform/1098-*.test.mjs tests/integration/platform/adapters.test.js tests/integration/identity/1098-startup-source-discovery.test.mjs tests/integration/platform/refresh.test.js tests/unit/platform/egress-whitelist.test.js
```

改前、改后均通过需求包核查与四校验器。末次输出 PASS_PACKAGE_CHECKS_ONLY、PASS V1–V7、PASS SCHEDULE（55 项 / 1120 条 / 后发 19）、PASS BATCH-TABLE B02、PASS BATCH-TABLE B03、PASS ZERO-READER keys=2155。按钩子代码扩展名统计 CODE_COUNT=0，未过滤扩展名时前后均有 103 个既有非代码文件超限（101 PNG、2 JSON）。未跑全仓测试。node tools/export-contract.mjs --out "$env:TEMP/astra-p-live-contract-86448a2.json" --seqs 1098 产出 modules=525 seq=379/1 missing=0 state=33。pixiv-session.js 原件与工作树均为 CRLF，默认 git diff --check 报新增两行的 CR，按 cr-at-eol 检查通过。

## 第 2–5 项自证

2. 模块化。两个调用方经导出函数取 Pixiv 请求头，移走请求头构造职责则该函数全部输出消失。纯函数无状态、无继承，未引入跨域内部字段读取。变更代码最大 6993 B。
3. 唯一实现。首页与 AJAX 共用同一构造函数，直接替换原构造位置，无第二条请求路径、补写或迁移。
4. 有效调用。两个真实调用点覆盖首页和 AJAX，测试经真实本地 HTTP 接口验证作品与作者。未增加预留判定或响应回退。
5. 修改空间。站点默认请求头集中维护，端口选择、凭据、故障分类、发现仲裁与界面继续由原模块负责。
