# B02 施工方案（r4）— 第 3 卷：§7 接缝、§8 里程碑、§9 选择与未决、§10 改动清单、§11 假站点、§12 证据、§13 五项表态

## 7. 接缝表（不代验、不代实现）

| 方向 | 内容 | 现状 |
|---|---|---|
| B02 → B03 | `platform/sessions.js` 桩→真实现：**唯一导出 `usableSession(platform)` 签名不变**。无合法会话仍返回 `null`（行为不变，探活「不确定」分支照旧）；有合法会话返回会话对象，probe-verdict 既有判定自然走「需登录＋有会话」路径。**B03 调用点零改动**。`http-get.js` 通道扩展向后兼容：probe-runner 的调用形态（url＋timeoutMs）与既有返回字段不变（卷一 §1.4 第 4 点）。不存在「先查桩再查真」——桩被删除，只剩一条读取路径 | M1/M3 回归：`node --test tests/integration/account-health/` 全绿 |
| B02 → B04 | 端口池：B04 仪表盘将来**只读** `port-pool.js` 快照（各口资格/在途/槽计数），抓取轮次与查新共用同一分配器；候选准入：B04 的 GM-324/325 门控（seq 636/637）将来在 `works/admission.js` **上游**拦截，本批不建钩子不改签名；GM-164 任务日志域归 B04 | 已登记（notes 4/11/15），本批不实现 |
| B02 → B05 | **高清详情簇整簇移交（SR-B03 终局裁定，取代 r2 触发面登记）**：seq 95/96/97/98/99/100/101/102/103/104 及重复登记 1085/1086/1087/1088 的机制本体（直通、八口豁免、LIFO、预算、资格过滤、TTL、命中判定、生命周期）与全部触发/消费面（打开、离开、重开、直通执行、缓存写入、缓存命中）一并由 **B05-03（seq 690—707 详情预览与导航）**承载。依据：①95—104 原文主体是详情预览交互，B02 无任何产品触发源（r2 二审已确认）；②最高要求第 4 项禁止无调用方公开面与只由测试读取的服务面；③机制与触发面不可分，拆开即造空壳。本批不建任何 `detail-*` 文件（负向断言 §8 M6）；seq 归属仍登记在 B02 账（75 条无缺号），实现面移交，收口时该组行按登记填写、随 B05-03 收口取证。登记随本 r4 候选回一审，收口时写入 fill.json | 新增登记（取代 r2 版），随 r4 回一审 |
| B02 → B05（既有登记，沿用） | 断网读缓存路径（811 判据）、预览临时回退的展示面（598/1072，notes 16/5）、GM-038 容量淘汰（seq 693）、G75（seq 69，notes 11）、标签展示位（612→1040） | 已登记，本批不实现 |
| B02 → B06 | 正式原图下载/32MiB/落盘校验（G-CAND-95 seq 89）、GM-120 封面占位（seq 740）、任务恢复执行器（813 触发关系的消费方，RUN-04 seq 1070）订阅 sessions 恢复事件；下载将来**只调** `port-pool.js` 的分配/释放 | 已登记（notes 11/17），本批不实现 |
| B02 → B08 | 登录失效提醒的持续显示与点击跳转（812/1044），重要区固定顺序依 G29（seq 1053）；消费本批 publish 事实 | 已登记（notes 4），本批不实现 |
| B02 → B10 | source_priority/source_adapter 的设置界面（调序、开关）、seq 88 实例登记入口 UI；存储与解析器本批落定 | 已登记（各行 loc），本批不实现 |
| B03 → B02（接收核对） | seq 88 的画师人工确认与禁止错误跨源关联：B03 已收口，B02 在登记验收流水线时以 B03 既有产物为核对对象（notes 5） | B02 执行时核对 |

## 8. 施工顺序与里程碑（M1→M7 顺序施工，段内自验后进下一段）

| 段 | 内容 | 预估条数 | 段验收命令 |
|---|---|---:|---|
| M1 | 账号、会话与本地服务：迁移 007、accounts/*、sessions.js 真实现、受控浏览器登录、credentialKey 注入、822/823/824/814 边界 | 11 | `node --test tests/unit/platform/accounts*.test.js tests/integration/platform/{accounts,sessions}*.test.js`；e2e：`npx playwright test tests/e2e/platform-accounts.spec.js` |
| M2 | 来源优先级、失效判定与作品模型：priority/failure、works/*（admission/backfill/versions/availability/metadata）、594 补扫 | 19 | `node --test tests/unit/platform/{priority,failure,works}*.test.js tests/integration/platform/works*.test.js` |
| M3 | 适配器、注册表与网络自愈：**http-get 通道扩展（认证头/出口/响应体）**、adapters/*（含 konachan 白名单）、registry、network-health、9/49 负向扫描 | 6 | `node --test tests/unit/platform/adapters*.test.js tests/integration/platform/network-health*.test.js` ＋ `node tools/scan-konachan-net.mjs` ＋ B03 回归 `node --test tests/integration/account-health/` |
| M4 | 端口池与并发参数：port-pool、limits | 8 | `node --test tests/unit/platform/{port-pool,limits}*.test.js` |
| M5 | Pixiv 启动查新与缓存治理：refresh、cache-governor、811 保护集 | 5 | `node --test tests/integration/platform/refresh*.test.js tests/unit/platform/cache-governor*.test.js` |
| M6 | 高清详情簇移交核对（零实现）：§7 登记落 fill、负向断言 `src/server/platform/` 无 `detail-*` 文件、无 detail 端点/注入残留 | 14 | `node tools/scan-no-detail-shell.mjs` ＋ `node tools/verify-batch-table.mjs B02` |
| M7 | 连接状态、否定型收口与全批 gate：connection-state、前端封装、13/599/606/612/820 负向、回填 fill.json | 7 | `npm test`（全量）＋ `node tools/verify-batch-table.mjs B02` ＋ `node tools/verify-schedule.mjs` ＋ `node tools/verify-readers.mjs` |

依赖关系：M2 先以接口最小面定义错误类别，M3 落适配器与通道扩展；段间只向后依赖，禁止回改前段公共面（见 §10）。

## 9. `[选择]` 与出口

### 9.1 `[选择]` 清单（沿用 fill.json 已登记 4 处，新增 3 处；共 7 处）

沿用（不得重开）：
1. **seq 1036 loc**：优先级唯一实现的模块归属（priority.js）与 B10 设置入口分离；原件未规定代码组织。
2. **seq 1044 loc**：P/D 登录检测落 accounts/login.js、失效提醒展示落 B08 通知域的分层。
3. **seq 94 plan(5)**：槽仲裁的实现参数（秒数/预留口数/抢占阈值原文明文不规定）采内置常量＋队列等待观测收敛。
4. **seq 96 plan(4)**：详情专属通道并行上限采内置有界预算，不向用户提供设置项（seq 97/1085 明文「不预设固定并行数/每口专属槽数」；实现随详情簇移交 B05-03，选择随簇落实）。

新增：
5. **Pixiv 辅助登录的浏览器机制（seq 1098）** `[选择]`：采 `puppeteer-core` 连接本机已装 Chrome/Edge，专用 user-data-dir 启动受控窗口，登录完成后经 CDP 读取会话 Cookie 并校验。理由＝原文只定体验（受控窗口、自动提取验证、禁手贴 Cookie），未定提取机制；替代方案＝内嵌 WebView（更重、无依据）或用户手贴 Cookie（被 1098 明文禁止）。M1 在 `package.json` 增加该依赖（版本锁定）。
6. **凭据加密的密钥来源（seq 1098「加密保存」）** `[选择]`：密钥取 `config.json` 专用键 `credentialKey`（环境变量 `R275_CREDENTIAL_KEY` 可覆盖），读取/覆盖职责唯一在 `loadConfig`，经 main.js 注入 login.js；落盘仅密文。理由＝原文只要求加密，密钥管理未规定；替代方案＝OS 凭据库（Windows 凭据管理器，跨平台测试复杂度不成比例）。
7. **作品跨来源归同证据形态（seq 595/598/610/611 的「同一作品」）** `[选择]`（r4 重写）：归并当且仅当可核证据成立——①原生原文件 md5 相等（Y/D）；②转载源指回：Y/D 响应原生 `source` 字段为 Pixiv 作品链接且其 illust_id 与 P 记录 source_pid 相等。理由＝原件定判定条件（同一画师同一图片）未定机制；两形态均为来源响应自带字段、精确标识比对，非相似度猜测；记录 `source` 属 604「真实存在的元数据」；替代＝感知哈希（越权）/永不归并（598/595 前提不可达）。无证据残余不臆造，登记 §9.4。

### 9.2 工程实现细节（非裁定、可改，不需 `[选择]`）

表结构列类型/索引细节、连接轮询间隔、limits 常量的注释格式、CDP 轮询频率、fake 站点实现文件位置。

### 9.3 出口

按 `BATCH_PLAN.md` §6 + `SCHEDULE.md` §2：75 条状态齐备（56 本批已实现附 `文件:行`/用例名、14 详情簇移交 B05-03 按 §7 登记填写、5 不涉及证据不变；595/598/610/611/613 的 P 侧证据按 §11 行 13 三断言出具，残余按 §9.4 登记）；§7 详情簇登记随本 r4 候选回一审确认后，收口时写入 fill.json；四条校验命令末行 PASS；fill.json 回填（内容层）→ 一审（对原件逐条）→ 二审。B02 无 B 块接收项。

### 9.4 未决项登记（残余缺口；SR2-B01）

**U-B02-1：无证据 P/Y/D 记录的自动归同依据（残余范围）**
- 已成立：①md5 相等（Y/D↔Y/D）与②source 指回 illust_id 相等（Y/D↔P）两类证据归同，均经 admission 唯一入口与同一准入事务（卷一 §2.2(b)；验法 §11 行 13 三断言）。
- 残余：Y/D `source` 为空/非 Pixiv 链接且无 md5 对碰对象时无法自动归同——02 原件与 D001—D018 未给自动判定机制（r3 已核）；D015 禁无证据合并。
- 合法建立路径已落目标批（非悬空）：人工关联确认＝PF-031（859）＋PF-005/006/020（833/834/848，人工批准＋明确证据才成有效关联）→ **B12**；相似度「完全一致」档＝PF-053（881）→ **B12**（需裁「相似＝同一」）；字节哈希对碰依赖 B06。
- 残余未决期间：孤立 P 经准入建独立 work；回退只读本 work 的 work_source、不跨 work 猜测，孤立 P 失效如实呈现（603 字节不删）。
- 用户裁定点（不阻断 B02）：残余是否采信 B12 路径或另定依据。

## 10. 改动清单（既有文件全部改动点；「小改动不牵全局」的核对表）

| 文件 | 改动 | 牵连面 |
|---|---|---|
| `src/server/platform/http-get.js` | **通道扩展（SR-B01）**：options.headers/egress、返回 body 与图像字节路径；既有签名形态与返回字段向后兼容 | 既有调用点（probe-runner）零改动；M1/M3 回归验证 |
| `src/server/platform/sessions.js` | 桩删除→真实现（同导出签名） | 仅 probe-verdict.js 调用点（零改动，M1 回归验证） |
| `src/server/config.js` | **loadConfig 返回对象新增 `credentialKey`**（env 覆盖，SR-B05）——密钥读取/覆盖职责唯一在此 | 只加一个返回键；host/port 逻辑不动 |
| `src/server/main.js` | 组合根接线：accounts routes、connection 端点、publish 注入、refresh 启动钩子、**credentialKey→login.js** | 只增不改既有接线 |
| `src/web/shell/store.js`、`src/web/main.js` | 挂载 AccountPanel/ConnectionBanner；加载零查新（820） | App.vue 挂载点一行 |
| `package.json` | M1 增加 `puppeteer-core`（[选择] 5）；`test` 脚本 glob 已覆盖新目录，不改 | 无 |
| `tools/scan-konachan-net.mjs` | 新增负向扫描脚本（seq 9 判据 (1)） | 无 |
| `tools/scan-no-detail-shell.mjs` | 新增负向扫描：`src/server/platform/` 与端点表 `detail-` 命中 0（M6，详情簇移交不留空壳） | 无 |
| `tests/**` | 新增 unit/platform、integration/platform、e2e 用例与假站点 helpers（§11 映射逐行落用例） | 无 |
| `ledger/`、`artifacts/B02/fill.json` | 施工收口时按 §9.3 回填（内容层，回一审），含 §7 详情簇移交登记与 §9.4 未决登记 | — |

## 11. 假站点与离线可验（全部 127.0.0.1 本地 socket；「规则/断言 → 请求路径或转发 → 响应及故障 → 观察」逐行映射；不 mock 模块、不连真实站点、不用生产凭据）

| # | 规则/断言 | 业务请求路径或代理转发 | 响应及故障 | 观察结果 |
|---|---|---|---|---|
| 1 | P 登录与 UID 校验（1098/1044） | 受控浏览器打开 fake-pixiv `GET /login`（专用 user-data-dir）→ CDP 读 Cookie → `GET /ajax/user/:uid/profile`（带 Cookie，经 http-get） | 有效→200＋身份头；UID 不匹配→200 但身份异；无 Cookie→`x-requires-login:1` | 会话激活、UID 校验通过/拒绝、无手贴 Cookie 步骤 |
| 2 | P 会话过期与重授权（812/1098） | 同行 1 路径，Cookie 置过期 | 403 或 `x-requires-login:1` | 失效事实事件触发（publish 断言）；重授权流程可再次走通至激活 |
| 3 | D 登录与身份（1044） | fake-danbooru `GET /login`、`POST /session`（Set-Cookie）→ `GET /profile.json`（带 Cookie） | 200 `{id,name}`；错凭据→401 | D 会话保存与复用、身份校验、失败原因可见 |
| 4 | Y 无登录（1044 负向） | fake-yandere 不设任何登录路由 | — | 登录类请求日志 0 命中；Y 无登录入口 |
| 5 | 目录与新鲜性（90/1081/594） | `GET /ajax/user/:uid/profile/all`（作品目录）、`GET /ajax/user/:uid/profile`（画师元数据），经选定代理口转发（转发链见行 10） | 200（清单变/不变两版）、403、429＋`Retry-After`、超时、中途断连 | 启动单轮去重、失败交退避任务、缓存先行时序、补扫候选经 admission、不重下原图 |
| 6 | 元数据变化（604/609/65） | 两次 `GET /ajax/illust/:id`，第二次返回不同标签 | 200→200（内容变化） | 当前值覆盖、无历史行、无额外请求 |
| 7 | Y 正向协议（594/604/609/65 取数面） | Moebooru：`GET /post.json?tags=&pid=&limit=`（作品：id/md5/file_url/tags/width/height/source）、`GET /artist.json?name=`（画师）、`GET /tag.json?name=`（标签） | 200 样本响应解析；403/429＋`Retry-After`/超时/断连经同一路径注入 | 解析字段与响应一一对应；故障与解析共用同一 http-get 结果与同一错误分类（errorKind 一致）；yandere.js 不落 .net 域；source 原文入 work_source.origin_url（r4 增补） |
| 8 | D 正向协议（同上取数面） | Danbooru：`GET /posts.json?tags=&limit=`（id/md5/tag_string/file_url/source）、`GET /artists.json?search[name]=` | 200 样本解析；401（认证）/403/429/超时同路径注入 | 同行 7 口径；tag_string 单源落地不合并（611）；source 同入 origin_url |
| 9 | K 正向协议＋故障矩阵（9/88） | fake-konachan（Host 头=.com）同一 Moebooru `/post.json` 端点与正文协议，按用例切换；.net 任意路径→请求记录器 | 200（正文样本解析）／403／超时／429＋`Retry-After`／401（认证失败） | 解析与故障链同路径（同一端点同一解析器）；请求日志目标域仅 .com、.net 计数恒 0；单次 403 不改写身份/删除字段 |
| 10 | 端口选口→实际转发→观察（92/93/94/818/821/1083/1084） | 7911—7918＝8 个本地转发代理监听（测试 helper），fake-pixiv 源站另立 127.0.0.1 端口；refresh/适配器经 http-get `egress={kind:'port'}` 以代理绝对形式请求→被选中监听转发至源站 | 每口可注入 429/断连；源站可独立返回 403/`x-requires-login:1` | 观察链三段齐备：分配结果（port-pool 选中口）→传输（监听转发日志：口→源站）→源站请求日志（路径＋Cookie 头）→适配器解析。无 Cookie→资格不过；同受限出口（两监听同一上游标记）不并选主备；部分监听拒连→只在可用口内选；429→该请求不重发他口、按 `Retry-After` 冷却；主＋4 备全败→失败上抛无第 5 备；源站 403（有转发日志）与出口故障（监听拒连）分类可区分；Ajax 与图片槽计数分账 |
| 11 | 代理线路验证与故障分类（1094/49） | 本地 HTTP CONNECT 假代理两条线路（健康/故障），http-get `egress={kind:'proxy'}` 经隧道转发至同一类本地源站 | 健康线 200；故障线 CONNECT 断开/超时；源站侧独立 403 | 隧道建立→源站到达→响应解析全程有日志；与行 10 共用同一 http-get 结果与同一故障分类器（源站资源授权 vs 出口故障）；403/429 不被任何自愈路径绕过。行 10（egress=port）与本行（egress=proxy）分属 port-pool/network-health 两规则族，共用唯一通道与分类器，互不替代 |
| 12 | 自定义实例流水线（88） | 分阶段开关：合法访问→协议兼容→身份/账号隔离→认证→原图→全流程 | 各阶段可独立置 200/403/401/超时 | 状态机逐阶段推进/拒绝、未通过不进「正式可用」、无通用爬虫行为 |
| 13 | 跨源证据归同与 P/Y/D 三源消费链（594/595/598/601/603/610/611/613） | 夹具：fake-pixiv 含 illust 777（P 记录）；fake-yandere `/post.json` 返回 {md5:X, source:"https://pixiv.net/artworks/777"}；fake-danbooru `/posts.json` 返回同 md5:X。全部经 refresh/backfill 真实准入（P 先 Y 后／Y 先 P 后两方向）；负向夹具：Y post 无 source 且 md5 各异 | 各源 200；可注入 P 临时 429（带 Retry-After）、P 确认删除、Y 临时 403、Y 永久失效 | **断言 A（建立关联）**：恰 1 个 work、work_source 含 P(777)+Y(origin_url 已记)+D 三行，两准入方向归同结果一致；负向夹具→归并不发生（D015）。**断言 B（回退选源）**：P 临时失败→P.status=failed_temporary、正式面解析仍为 P（等重试）、预览回退许可=Y；P 确认删除→595 解析取 Y、本地字节不删（603）。**断言 C（标签选择）**：work_meta 只落 Y 标签不合并（610/611）；Y 永久删除→下次真实再访问换 D 标签；Y/D 均失效→取 P 标签（Y>D>P 尾位）。任一断言不成立即本行 FAIL |

Ajax/JSON 响应与故障注入用真实 socket；进程退出/崩溃用子进程强杀；DB 压缩中断用半途关闭连接——全部离线可复现。

## 12. 证据落盘

- 每段证据进 `artifacts/B02/`（m1…m7-report.md），只增不改；收口汇总 `construction-report.md`。
- 每个「已实现」判定附测试文件＋用例名；接缝行证据注明「本批事实层已验＋目标批未建」，详情簇行注明「整簇移交 B05-03（登记见 §7）」——不得写成端到端已通。
- B03-R 类接收项：本批无 B 块；seq 88 对 B03 产物的核对记录进 `artifacts/B02/`。

## 13. 五项逐条表态（自证不违反第 2—5 项；第 1 项由卷二 §6 覆盖计数与 §8 里程碑保证）

2. **模块化**：19 个新文件（另迁移 007）全部在 platform 单域三层，依赖单向（§1.2 纪律 1）；网络职责单通道（§1.4）、配置职责单点（§2.4）；每域可脱离 UI 以 node:test＋本地 socket 驱动（§11）。
3. **禁止补丁套补丁**：sessions 桩被**删除**而非旁路（§7）；请求通道只有 http-get 一条权威路径，扩展在同一函数内完成；优先级 6 行、双重登记 8 组同指单一实现；端口池唯一分配器；work 身份唯一创建者 admission 且外键全部落本批表（§2.2），无后批补关系、无覆写/兼容层。
4. **禁止给不存在的东西加判定**：不建 B04 门控钩子、B08 展示位、B10 设置端点（卷一 §4）；端点表 5 个全有本批调用方；detail 簇**整簇移交 B05-03、本批零实现零空壳**（§7 登记；r2 的「机制本体在 B02＋生命周期调用」口径作废）；不涉及 5 条零实现；证据归同只在 admission 准入事务内，无新公开面。
5. **必须留下良好的修改空间**：work 身份在本批一次建全，B04/B05 只加列不重塑关系（§2.2）；P 侧证据归同＝两类已定形态（§9.1 第 7 项）＋残余 U-B02-1（§9.4）落 B12/B06，依据落地后只在 admission 归同判据扩一处、消费零改动；credentialKey 单点在 loadConfig，换密钥来源只触一行；既有文件改动逐项列于 §10 且通道/配置扩展向后兼容；里程碑段间禁止回改前段公共面（§8）。
