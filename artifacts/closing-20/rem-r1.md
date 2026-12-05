# CLOSING-20 整改 r1

B02 · seq 1098 · F-01、F-02、F-03 的定向验证已通过，待独立复核。

## F-01 · Pixiv 当前上游节点取证

在授权查阅的旧工程中找到原始实现。`vendor/waterfall/yande_pixiv.py:159–160,282–291` 将端口映射为 `PX-端口号`，读取 `GET /proxies/PX-端口号` 取得当前 `now`。同工程 `vendor/waterfall/yande_node.py:43–45,83–139` 从 Clash Verge 运行配置读取控制器地址及授权字段，`app/proxy_controller.py:6–24` 补充了 JSON 形态的解析。Magpie 安装目录为打包程序及 WebView 数据，冻结用户脚本中未检出对应接口。规则 G-CAND-251 要求独立节点及真实公网出口，并在证据不足时暂停。旧工程只用于确认既有接口和运行配置位置。

`src/server/platform/clash-node.js` 接入该回环控制器协议，默认使用 Clash Verge 的 `clash-verge.yaml`，也可通过 `R275_CLASH_RUNTIME_FILE` 指向另一份实际运行配置。节点证据只记录稳定去敏别名。控制器与出口探针均有时限。取证在出口探测前后比对当前节点，节点变更或数据不可用时保持未核验。生产 `main.js` 将读取器注入出口观测，将最新节点事实送入端口资格器。资格只读本运行每口最近一次出口检查，避免沿用历史成功覆盖最新缺证。发现重复节点时撤销相关端口的既有资格。

- 红态 `239 current upstream node is recorded with the exit and used for qualification` 实得 `node_ref=null`，预期存在节点证据。
- 绿态同名用例用回环 Clash 控制器、回环出口、真实观测仓储、端口池及资格器。断言认证 GET 形状、去敏节点持久化、可合格、有证据时不显示待确认。改用 YAML 配置并让控制器返回 `DIRECT` 后，旧节点只作为历史展示，资格撤销，卡片显示待确认。
- `node --test artifacts/closing-20/rem-r1-pixiv-startup.mjs` 预置隔离的保存账号及画师绑定，启动实际 `main.js`。仅在进程外部替换网络传输目标，仍要求业务请求取得 7911 授权。实际输出 `real main.js: 7911 node evidence persisted; startup refresh completed=1 pending=0`，1 通过、0 失败。
- 本机运行配置存在并包含控制器地址字段。验证使用隔离的控制器和授权夹具。生产实例和实机代理均未改动，真实 Pixiv 会话、7911 当前节点及真实图片传输未复验。

控制器接口见 [Mihomo API](https://wiki.metacubex.one/en/api/)。

## F-02 · Danbooru 历史目录扫描

`src/server/platform/works/record-fetcher.js` 为 Danbooru 画师目录调用启用分页。`src/server/platform/adapters/danbooru.js` 在同一查询和解析路径中用 `page=b<最旧 ID>` 继续读取，末页后返回全部结果。后续页失败或游标不前进时走原失败路径。封面、预览和下载按指定作品取数，仍按单页查询。标识查找、绑定后补捞、首次历史任务及手动全量重扫继续共用既有路径。规则和入口对应 GM-012（594）、GM-059（617）、GM-219（625）及 GM-324。

- 红态 `594/617/625 source binding and production rescan persist a multi-page Danbooru catalog` 补捞实际 20 件、预期 21 件。
- 绿态隔离的生产 `main.js` 经 `POST /api/accounts` 和 `POST /api/crawl/rescan` 实测 `tasks 0 → 1 (done), backfill total=21, persisted Danbooru crawl works=21, oldest PID=121`。两次目录查询均翻到 `page=b122`。
- 回环反例分别在第二页返回 503 和重复首个游标。实测为 `http_503`、`read_failed`，两次均只请求两页，返回记录数为 0。

游标语义参照 [Danbooru API](https://shima.donmai.us/wiki_pages/help:api#queries)。

## F-03 · S04 路线待确认

`src/server/crawl/port-observer.js` 从资格器使用的节点互异判定和池内的当前出口证据计算 Pixiv 路线状态。`src/server/crawl/port-observer-query.js` 对证据不足的 Pixiv 端口返回 `pending`，优先于历史活动及零请求空闲推导。既有 S04 徽标直接显示「待确认」。

- 红态 `239 登记链①` 实得 `unknown`，预期 `pending`。
- 绿态同名用例断言有公网出口、没有节点证据时，在观测窗口内及过期后皆为 `pending`。
- `node --test artifacts/closing-20/rem-r1-s04-browser.mjs` 使用真实 `main.js` 和现有 `dist/web`。临时库仅有成功出口观测，实际输出 `api status=pending, nodeRef=null, Chrome badge=待确认`，1 通过、0 失败。前端源码此次无改动。

## 门禁

- 定向 Node 串测 52 项，51 通过、0 失败、1 跳过。跳过为本机候选端口占用时无法构造监听失败正例。
- 需求包校验 `PASS_PACKAGE_CHECKS_ONLY`。四校验器 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B02`、`PASS ZERO-READER keys=1974`。
- 单文件检查 `CODE_COUNT=0`，`main.js=19380 B`。`export-contract.mjs --seqs 1098` 实际输出 `modules=477 seq=274/1 missing=0 state=28`。
- `node --test --test-concurrency=1` 全仓共 2,686 项，2,685 通过、0 失败、1 跳过，退出码 0。输出见 `rem-r1-node-tests.log`。全仓运行开始后收紧了回环控制器传输。上述 52 项定向串测与两项隔离生产进程验证均在最终实现上通过。

## 最高要求 2—5 自证

2. 模块化。控制器读取器负责提供当前节点别名，出口观测负责将节点与出口证据落库，资格器与视图经同一节点互异判定及池的出口接口取证。Danbooru 适配器封装站点分页，调用方只声明需要完整目录。新增读法及查询均按调用取值。代码体积检查为 0 超限。
3. 单一实现。控制器的当前选择统一进入既有出口观测。最新检查为资格证据，历史别名为展示信息。Danbooru 单页和全目录共享同一个 HTTP 查询及记录转换。
4. 判定对象可达。上游控制器可能不可达、选到内置策略或在出口探测期间换节点。Danbooru 后续页可能失败或重复游标。判定消费实际请求结果，失败沿现有待确认或取数失败路径处理。
5. 修改空间。控制器协议和运行配置读法集中在 `clash-node.js`。端口节点互异只定义一次，视图沿用既有状态字面量。Danbooru 分页的传输细节留在适配器，调度及持久化继续使用当前接口。
