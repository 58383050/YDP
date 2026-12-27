# 启动档案同步、待确认重扫与一手平台认证

2026-12-15，基线 `b045a741584d69a41c499f80fc6d1f2f2d4627a7`，Node 24.21.0、Python 3.10、gallery-dl 1.32.22。执行席自测。定向验证通过，全仓仍有三项既有失败，未作独立审核、终局勾选、提交或部署。

## 实机边界

- 只读打开 `.data/r275.db`，按平台统计 `binding_candidate` 的 pending 行，D 65、Y 19、P 17，共 101。查询 `artist_profile_sync` 返回 `no such table`。本轮未改生产库，未用生产库启动批量绑定。历史报告中的 2787 端口本次未连接成功。
- 用只读生产库的 `createPlatformClientFactory` 取站点配置，`profileRequester` 走项目 HTTP 出口，`createProfileCache` 写入独立 SQLite 内存库，限制一页。D 站 HTTP 200、200 行、游标 `b716221`，Y 站 HTTP 200、25 行、游标 `2`。两站 generation 都为 0，半成品不可检索。实机只验证首批请求，未宣称全站完成或生产积压已下降。
- 本机设置 `R275_X_COOKIE_FILE` 指向 Downloads 下的 `x.com_cookies.txt` 后运行 `node --test tests/integration/platform/504-gallery-verification.test.mjs`。真实文件经 `galleryCredential`、内存库加密保存、解密和实际 Python 子进程，`pool.verify` 返回 `valid`。未保存 Cookie、书签或账号响应内容。其他站点以真实提取器和替代 HTTP 响应验证，未使用其他真实账号。

## 可运行证据

| seq | 实现与范围 | 用例或输出 |
| --- | --- | --- |
| 504、594、1098 | `src/server/platform/gallery-worker.py:53`、`:82`、`:93`、`:115`、`:161`。校验与采集共用配置、原生会话、代理和凭证隔离。删除自写私有接口表和独立 requests 会话 | `tests/integration/platform/504-gallery-verification.test.mjs:7`、`:49`，`594-gallery-credentials.test.mjs`，`tests/unit/platform/1098-gallery-credential.test.js` |
| 25 | `src/server/main.js:430`、`src/server/wiring/startup-jobs.js:50`、`src/server/wiring/startup-identity.js:37`。HTTP 已监听、迁移就绪后发起后台同步，与图库核查并行 | `tests/integration/identity/25-startup-profile-sync.test.mjs` 的 `25 startup builds before library scan`。`25-real-startup.test.mjs:146` 实际 main 在图库锁定时只发一条 Y 档案请求，作品请求 0，159 人保留待确认 |
| 25 | `src/server/identity/profile-cache.js:11`、`:59`、`:109`。每页事务保存游标，完整代切换后分批释放旧代。并发发现共享同一轮刷新 | `25 full refresh joins a bounded scan` 页码 1、2、中止后再取 2。`25 failed refresh cannot auto-confirm` 和 `25-profile-index.test.mjs` 覆盖失败保留、别名、重复链接、跨站桥接和否认 |
| 25 | `src/server/identity/profile-discovery.js:91`、`:100`、`:123`。重读当前待确认、画师生命周期、文件与绑定，复用 `localWorks`、`reconcileSource`、`artistRecords` 和单画师发现。唯一匹配才自动确认，Pixiv 仍需在线核验 | `25 startup builds` 中 77 唯一绑定，78 与 79 共享账号保持待确认。`25 pending Pixiv owner` 只请求 `/ajax/user/610?full=1`，确认归属 |
| 862 | `tests/integration/b12/862-no-daily-global-round.test.mjs:33`。跟踪真实启动定时器，保留 24 小时禁令和唯一增量轮断言 | 独立启动探针见 Undici `client-h2.js:303` 的 `onHttp2SendPing`，60000 ms。测试只增加对此函数、周期和来源的联合识别 |

## 复用范围与选择

X 通过原生书签提取器读取至首条或正常空列表，走原生事务头生成。Bluesky 走 authenticate，Bilibili 走 login_user_id，Misskey、Pawoo、Skeb 分别走个人收藏、书签、关注列表，Tumblr 走 OAuth 博客信息并核对登录专属字段。401 与明确失效分类复用 `rejected_credential`。限流、403、服务故障和匿名页面不构成登录成功。Bilibili 的 -101 与 -412 分开处理。原生库只提供公开浏览或本地 Cookie 存在性判断的站点，不用公开作品成功证明登录。

- [选择] Weibo、ArtStation、DeviantArt、Newgrounds、Lofter 用提取器请求本站首页，以标准库 HTMLParser 读取同源退出链接或表单。没有明确证据时保留 unknown。仅前端渲染的站点可能无法确认。替代方式是引入浏览器登录校验，超出本次轻量探测范围。未另写站点私有接口。
- [选择] 沿用原缓存 24 小时有效期及按站、按页、按代刷新。过期后新一代重新分页构建，支持已提交页续传，未引入按远端修改时间拉取差量的协议。替代方案是增设站点变更水位，需要可靠的删除及别名变更记录。每页和每位画师之间让出事件循环。旧代按 500 行清理，避免在发布事务内一次删除整代。关服中止后在途响应不落库。
- [选择] 刷新失败保留已发布代供缓存读取，自动绑定只采用有效代。不同于直接消费过期记录，这可避免在站点失败期间以已失效外链确认候选。图库本地作品、人工否认、解绑、其他归属和多候选冲突仍由既有仲裁约束。

## 红绿与校验

1. 红态。旧启动在图库核查挂起时请求列表为 `[]`，旧 X 校验未触发原生事务头生成。补测复现并发续页 `load is not defined`、刷新 429 后待确认错误地从 1 变 0、P 线索没有核验请求、非列表响应或网页脚本误判。相应用例在修复后通过。
2. 设置真实文件环境变量后，`node --test --test-concurrency=5 tests/integration/identity/*.test.* tests/unit/identity/*.test.* tests/integration/platform/*.test.* tests/unit/platform/*.test.* tests/integration/b12/862-no-daily-global-round.test.mjs` 得 719 项，718 通过，0 失败，1 跳过。候选端口全部占用，监听失败场景无法构造。工作区日志 `.tmp-startup-table-and-reuse-focused.log`。
3. 最后收紧 HTML 识别后，`node --test --test-concurrency=5 tests/integration/platform/*gallery*.test.mjs tests/unit/platform/1098-gallery-credential.test.js tests/integration/platform/135-firstparty.test.mjs tests/integration/identity/25-profile-index.test.mjs tests/integration/identity/25-startup-profile-sync.test.mjs tests/integration/b12/862-no-daily-global-round.test.mjs` 得 55 通过，0 失败，0 跳过，含真实 X。工作区日志 `.tmp-startup-table-and-reuse-final.log`。
4. 施工中全仓 `node --test --test-concurrency=6` 得 3672 项，3665 通过，5 失败，2 跳过。Windows npm 恢复测试退出等待时，核实 4664 的 health 为 db_corrupt 且 backupDir 属于本轮 `r275-jxl-npm-gSV8HN` 后，仅结束该临时恢复服务。两处受本轮影响的 862 与 locked 已修正并在扩大回归通过。`node --test tests/unit/b11/7-no-source-write.test.mjs tests/integration/notifications/25-candidate-preview.test.mjs` 单独复跑仍为 9 项、6 通过、3 失败。25/1046 预览链接和 B11 seq 7 的 httpGet 源码形式断言与 `astra-firstparty-accounts.md:30` 已登记的基线一致。未改这三项，未再跑全仓。首次日志 `.tmp-startup-table-and-reuse-all.log`。
5. 需求包 `PASS_PACKAGE_CHECKS_ONLY`。`node tools/verify-batch-plan.mjs` 得 `PASS V1–V7`。`node tools/verify-schedule.mjs` 得 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。`node tools/verify-batch-table.mjs B03` 得 `PASS BATCH-TABLE B03`。`node tools/verify-readers.mjs` 得 `PASS ZERO-READER keys=2277`。代码扩展名加 Python 扫描 `CODE_COUNT=0`，未筛扩展名时另有既存 101 PNG 和 2 JSON 超过 20000 字节。`git -c core.whitespace=cr-at-eol diff --check -- src tests` 通过，保留原 CRLF 文件格式。
6. `node tools/export-contract.mjs --out artifacts/closing-final/astra-startup-table-and-reuse-final-contract.json --seqs 25,504,594,862,1098` 得 `SNAPSHOT modules=554 seq=415/5 missing=0 state=34`。Python 路径另见上述 worker 用例。

## 第 2—5 项自证

2. 模块化。平台 worker 负责提取器与认证，会话创建沿用 gallery-dl。缓存管存储、版本、并发和续页，发现域管匹配与重查，启动装配管生命周期和请求注入。无新增继承、模块级可变状态或跨模块内部路径访问。缓存运行状态属于仓储实例。代码体积检查为零超限。
3. 单一实现。撤除原私有接口请求。后台和普通发现共用请求、同一仓储索引、同一证据仲裁与通知链，无额外绑定写表、补丁链或迁移修复。
4. 有实际调用方。启动入口消费刷新任务，P 复核走已有单画师入口，分页中止、过期和匿名响应均有反例。无新增对外服务接口。
5. 修改空间。刷新有效期和旧代清理批量各一处定义。出口使用 `auxiliaryEgressOf` 和 `httpGet`，站点认证变化集中在 worker。用例复用既有临时库、账号与启动夹具。
