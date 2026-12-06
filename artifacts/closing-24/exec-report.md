# CLOSING-24 · B02 / seq 1098 执行报告

## 改动与可运行证据

| 范围 | 根因与落点 | 证据 |
| --- | --- | --- |
| D/Y 目录与作品 | `crawl/engine.js` 委托目录取数时保留来源与画师目标，`platform/works/record-fetcher.js` 原先调用 `fetchPosts` 时漏传出口。组合根把 `platform/egress-ports.js` 提供的 D 7907 / Y 8377 出口注入记录抓取。启动身份发现复用该函数。后台封面根据同一来源同时传递作品详情与图片请求的出口。 | `node --test tests/integration/crawl/engine-egress.test.js`。新增 `1098 crawl catalog routes D and Y through their platform exits` 红态 D 任务为 `failed_retryable`，绿态 D/Y 任务均为 `done`。 |
| Pixiv 403 | 旧工程 `tools/pixiv_login_worker.py:52` 起通过指定 HTTP 代理提交 `PHPSESSID`，附加 `Referer` 和 `User-Agent: Mozilla/5.0`，验证 `/ajax/user/extra/config`。新工程首页请求原先只有 Cookie。现由 `platform/accounts/pixiv-session.js` 为同一首页请求补齐已实测的两项头，继续解析登录首页并核对实际登录 UID，使用既有传输和同口浏览器验证路径。 | `node --test tests/integration/platform/1098-pixiv-challenge.test.mjs`。新增请求头断言红态缺 Referer，绿态通过，同口浏览器验证及异 UID 拒绝用例同时通过。 |
| 右侧通知 A04 | `startup-discovery.js` 提交后已通过组合根发出 `identity-changed`，现有 `notification-domain.js` 按真实 pending 行生成 A04。侧栏在相似度重连期间把 A01 补读算进了通知快照的等待时间。同一条 SSE 到达后，刷新可能被仍在等待 A01 的请求挡住。现于 `NotificationSidebar.vue` 的快照结束时解除等待，并补取快照期间积累的变更，A01 按自己的响应完成。 | Chrome 用例 `1098 an identity change shows A04 while the similarity reconnect read is still in flight`。红态候选通知等待 5 秒仍缺失，绿态在 A01 仍挂起时显示候选 #42。该用例与两个既有通知导航用例共 3 passed。 |

## 真实响应与图库

同一份 Pixiv Cookie、同一个 7911 出口，使用当前 `httpGet` 对照。未补头访问首页超时，未补头访问旧校验端点返回 HTTP 403 且标记 Cloudflare challenge。补齐头之后，首页返回 HTTP 200，旧校验端点返回 HTTP 404 和 JSON `error:true`。因此选择沿用可验证登录 UID 的首页。当前工作区以真实导入 API 验证，`POST /api/platform/ports/7911/account` 返回 HTTP 200、`status:success`，紧随的单口读回有已保存身份。

测试目录为 `D:/tmp/r275-closing24-live`。原图库与副本均为 18 个文件、58,304,097 字节，逐文件 SHA-256 集合匹配。服务使用独立 SQLite、临时回环端口并运行 `src/server/main.js`。Chrome 加载本次隔离构建的静态资源，API、SSE、数据库、代理与平台响应来自实际服务。凭据只从指定文件在内存读取，报告和网络探针未记录凭据与登录 UID。

Danbooru 两页目录的生产入口回归实测经 7907，绑定补扫与重扫均取得 21 条，到达末页 PID 121。另用同一记录抓取器跑实际网络，`CONNECT 127.0.0.1:7907 → danbooru.donmai.us:443` 与目录 GET 均为 HTTP 200，测试查询返回 0 条。

Yande.re 的首轮代理复测在部分原图响应 HTTP 200 后正文超时。图片 `1272187` 的原图为 11,924,069 字节，站点等比例 `sample_url` 实际 GET 200，238,478 字节，844×1500。[选择] 在 Moebooru 适配器填充既有 `coverUrl` 字段，优先使用作品自身的站点样图生成封面，避免后台封面等待完整原图；保留原图地址供原图功能使用。备选是继续用原图生成封面，现场已观察到体积带来的超时。适配器集成用例「Y 正向协议」先因缺 `coverUrl` 失败，修正后同时断言样图与原图 URL。

最终复测命令为 `node D:/tmp/r275-closing24-live/live-final.cjs`。日志 `live-final.log` 与独立数据库 `data-final/r275.db` 均位于同一目录。实测摘录如下。

```text
CONNECT 127.0.0.1:7911 → www.pixiv.net:443 HTTP 200
PIXIV_IMPORT {"http":200,"status":"success","reason":null}
PIXIV_SAVED {"http":200,"exists":true,"hasAccountUid":true}
SSE_IDENTITY_CHANGED true
A04 {"http":200,"ids":[1,2],"visible":true}
CONFIRM {"id":1,"http":200}
CONNECT 127.0.0.1:8377 → yande.re:443 HTTP 200
GET /post.json（目录查询） HTTP 200
CONNECT 127.0.0.1:8377 → files.yande.re:443 HTTP 200
FINAL_DATABASE work=20 work_source=20 work_version=20 crawl_work=20 covers=20
FINAL_DATABASE task=1 scope=full_history status=done fail_count=0
BROWSER_ERRORS 0
```

关闭服务后独立回读 SQLite 与封面缓存，20 条 Y 作品全部为 `released`，20 份缓存文件共 733,210 字节且均通过像素解码。候选状态为 1 已确认、1 待确认。Pixiv 7911 端口密文与 IV 均存在。副本内既有本地图记录为 16 条，正式原图下载任务为 0，新增图片来自抓取的长期封面缓存。复测结束后原图库与副本哈希差异为 0。

截图：[A04 通知列表](./a04-sidebar-final.png) · [A04 候选确认](./a04-candidate-final.png)

## 验证门禁

- `node --test --test-concurrency=1` 退出码 0，2711 个用例，2710 通过、0 失败、1 跳过。跳过项是端口未监听反例，实测全部候选端口均已占用，无法构造该反例。完整输出见 `D:/tmp/r275-closing24-live/full-final.log`。
- `npm.cmd run build -- --outDir D:/tmp/r275-closing24-live/web` 构建通过。Chrome 运行本次构建，通知侧栏 3 个用例通过。
- 抓取、适配器、Pixiv 校验及启动发现定向串行回归 31 passed。生产 Danbooru 多页用例 `tests/integration/crawl/1098-catalog-start.test.mjs` 独立复跑 1 passed。
- `node tools/export-contract.mjs --seqs 1098 --out D:/tmp/r275-closing24-live/contract-snapshot.json` → `modules=481 seq=274/1 missing=0 state=28`。
- `node tools/verify-batch-plan.mjs` → `PASS V1–V7`
- `node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`
- `node tools/verify-batch-table.mjs B02` → `PASS BATCH-TABLE B02`
- `node tools/verify-readers.mjs` → `PASS ZERO-READER keys=1989`
- `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` → `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G。
- 体积检查 `CODE_COUNT=0`，`src/server/main.js` 19,921 字节。

## 最高要求第 2—5 项执行自查

| 条款 | D/Y | Pixiv | A04 |
| --- | --- | --- | --- |
| 2 模块化 | 出口映射归平台，组合根注入抓取和封面，网络传输仍归现有 `httpGet`。 | 验证请求头归 Pixiv 会话验证，传输层仍按传入的出口和请求头执行。 | 通知组件负责通知快照的等待时点，身份域发布既有事件，聚合域读取 pending 候选。 |
| 3 禁止补丁套补丁 | 同一端口映射给目录、身份发现、作品详情和封面使用。 | 请求头直接组装在既有会话验证入口，成功必须通过该入口的真实身份判定。 | 调整既有快照等待边界，继续用原 SSE、原 API 和原卡片模型。 |
| 4 禁止给不存在的东西加判定 | 出口函数由生产组合根和启动身份发现直接消费。 | 补头用于正在运行的首页请求，仍按站点真实状态与会话身份判定。 | 后续刷新只回应现有通知 revision，A01 继续使用既有订阅和重连读面。 |
| 5 修改空间 | 平台端口号保留单一事实来源，目录/封面只承接出口对象。 | 请求头和验证 URL 均在同一函数内，Referer 复用已解析的首页 URL。 | 捕获原有 revision 与连接对象，快照与相似度补读分别按既有职责结束。 |

以上改动均使用函数注入或既有事件，未增加继承、模块级可变状态或第二套业务判定。此报告为执行席取证，未提交 Git。
