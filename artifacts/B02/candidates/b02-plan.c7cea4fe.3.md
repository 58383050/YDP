# B02 施工方案（r5）— 第 3 卷：§7 接缝、§8 里程碑、§9 选择与未决、§10 改动清单、§11 假站点、§12 证据、§13 五项表态

## 7. 接缝表（不代验、不代实现）

| 方向 | 内容 | 现状 |
|---|---|---|
| B02 → B03 | `platform/sessions.js` 桩→真实现：**唯一导出 `usableSession(platform)` 签名不变**。无合法会话仍返回 `null`（行为不变，探活「不确定」分支照旧）；有合法会话返回会话对象，probe-verdict 既有判定自然走「需登录＋有会话」路径。**B03 调用点零改动**。`http-get.js` 通道扩展向后兼容：probe-runner 的调用形态（url＋timeoutMs）与既有返回字段不变（卷一 §1.4 第 4 点）。不存在「先查桩再查真」——桩被删除，只剩一条读取路径 | M1/M3 回归：`node --test tests/integration/account-health/` 全绿 |
| B02 → B04 | 端口池：B04 将来**只读** `port-pool.js` 快照（资格/在途/槽计数），抓取轮次与查新共用分配器；候选准入：GM-324/325 门控（seq 636/637）将来在 `works/admission.js` **上游**拦截，本批不建钩子不改签名；GM-164 任务日志域归 B04 | 已登记（notes 4/11/15），本批不实现 |
| B02 → B05 | **高清详情簇整簇移交（SR-B03 终局裁定，取代 r2 触发面登记）**：seq 95/96/97/98/99/100/101/102/103/104 及重复登记 1085/1086/1087/1088 的机制本体（直通、八口豁免、LIFO、预算、资格过滤、TTL、命中判定、生命周期）与全部触发/消费面（打开、离开、重开、直通执行、缓存写入、缓存命中）一并由 **B05-03（seq 690—707 详情预览与导航）**承载。依据：①95—104 原文主体是详情预览交互，B02 无任何产品触发源（r2 二审已确认）；②最高要求第 4 项禁止无调用方公开面与只由测试读取的服务面；③机制与触发面不可分，拆开即造空壳。本批不建任何 `detail-*` 文件（负向断言 §8 M6）；seq 归属仍登记在 B02 账（75 条无缺号），实现面移交，收口时该组行按登记填写、随 B05-03 收口取证。登记随本 r5 候选回一审，收口时写入 fill.json | 新增登记（取代 r2 版），随 r5 回一审 |
| B02 → B05（既有登记，沿用） | 断网读缓存路径（811 判据）、预览临时回退的展示面（598/1072，notes 16/5）、GM-038 容量淘汰（seq 693）、G75（seq 69，notes 11）、标签展示位（612→1040） | 已登记，本批不实现 |
| B02 → B06 | 正式原图下载/32MiB/落盘校验（seq 89）、GM-120 封面占位（seq 740）、任务恢复执行器（消费方 RUN-04 seq 1070）订阅 sessions 恢复事件；下载将来**只调** `port-pool.js` 的分配/释放 | 已登记（notes 11/17），本批不实现 |
| B02 → B08 | 登录失效提醒持续显示与点击跳转（812/1044），顺序依 G29（seq 1053）；消费本批 publish 事实 | 已登记（notes 4），本批不实现 |
| B02 → B10 | source_priority/source_adapter 的设置界面（调序、开关）、seq 88 实例登记入口 UI；存储与解析器本批落定 | 已登记（各行 loc），本批不实现 |
| B03 → B02（接收核对） | seq 88 画师人工确认与禁错误跨源关联：以 B03 既有产物为核对对象（notes 5） | B02 执行时核对 |

## 8. 施工顺序与里程碑（M1→M7 顺序施工，段内自验后进下一段）

| 段 | 内容 | 预估条数 | 段验收命令 |
|---|---|---:|---|
| M1 | 账号、会话与本地服务：迁移 007、accounts/*、sessions.js 真实现、受控浏览器登录、credentialKey、822/823/824/814 边界 | 11 | `node --test tests/unit/platform/accounts*.test.js tests/integration/platform/{accounts,sessions}*.test.js`；e2e：`npx playwright test tests/e2e/platform-accounts.spec.js` |
| M2 | 来源优先级、失效判定与作品模型：priority/failure、works/*（含页级归同）、594 补扫 | 19 | `node --test tests/unit/platform/{priority,failure,works}*.test.js tests/integration/platform/works*.test.js` |
| M3 | 适配器、注册表与网络自愈：**http-get 通道扩展**、adapters/*（konachan 白名单）、registry、network-health、9/49 负向扫描 | 6 | `node --test tests/unit/platform/adapters*.test.js tests/integration/platform/network-health*.test.js` ＋ `node tools/scan-konachan-net.mjs` ＋ B03 回归 `node --test tests/integration/account-health/` |
| M4 | 端口池与并发参数：port-pool、limits | 8 | `node --test tests/unit/platform/{port-pool,limits}*.test.js` |
| M5 | Pixiv 启动查新与缓存治理：refresh、cache-governor、811 保护集 | 5 | `node --test tests/integration/platform/refresh*.test.js tests/unit/platform/cache-governor*.test.js` |
| M6 | 高清详情簇移交核对（零实现）：§7 落 fill、负向断言 `src/server/platform/` 无 `detail-*` 文件与端点/注入残留 | 14 | `node tools/scan-no-detail-shell.mjs` ＋ `node tools/verify-batch-table.mjs B02` |
| M7 | 连接状态、否定型收口与全批 gate：connection-state、前端封装、13/599/606/612/820 负向、回填 fill.json | 7 | `npm test`（全量）＋ `node tools/verify-batch-table.mjs B02` ＋ `node tools/verify-schedule.mjs` ＋ `node tools/verify-readers.mjs` |

依赖：M2 以接口最小面定义错误类别，M3 落适配器与通道扩展；段间只向后依赖，禁回改前段公共面（§10）。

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
7. **作品跨来源归同证据形态（seq 595/598/610/611 的「同一作品／同一图片」）** `[选择]`（r5 两级化重写）：work 级＝content_key（md5）相等或 Y/D 原生 `source` 指回 P（illust_id 相等）；页级＝pximg `_pN` 页形态或 content_key 相等；页级皆无→待定（`work_linked_page_pending`，不并入，§2.2(b)）。理由＝原件定条件（GM-076「同一画师同一图画内容」、GM-028 seq 711 每页独立、PF-119 页级门）未定机制；各形态均为来源响应自带字段精确比对，非相似度猜测；`source` 原文属 604「真实存在的元数据」；替代＝感知哈希（越权）/作品级直并（PF-119 明禁）。无 work 级证据残余登记 §9.4。

### 9.2 工程实现细节（非裁定、可改，不需 `[选择]`）

表结构列类型/索引、连接轮询间隔、limits 注释格式、CDP 轮询频率、fake 站点文件位置。

### 9.3 出口

按 `BATCH_PLAN.md` §6＋`SCHEDULE.md` §2：75 条状态齐备（56 已实现附 `文件:行`/用例名、14 详情簇移交 B05-03 按 §7 填写、5 不涉及证据不变；595/598/610/611/613 的 P 侧证据按 §11 行 13 五断言出具，残余按 §9.4 登记）；§7 详情簇登记随本 r5 候选回一审后收口写入 fill.json；四条校验命令末行 PASS；fill.json 回填（内容层）→ 一审（对原件逐条）→ 二审；无 B 块接收项。

### 9.4 未决项登记（残余缺口；SR2-B01）

**U-B02-1：无 work 级证据 P/Y/D 记录的自动归同依据（残余范围）**
- 已成立：work 级①md5 相等②source 指回 illust_id 相等；页级③pximg `_pN`④md5 相等——均经 admission 唯一入口同一事务（卷一 §2.2(b)；验法 §11 行 13 五断言）。artworks 形态仅作品链接→work 关联成立、页待定（`work_linked_page_pending`，本批状态非残余）。
- 残余：Y/D `source` 为空/非 P 链接且无 md5 对碰→无 work 级证据，不自动归同——02 原件与 D001—D018 未给机制（r3 已核）；D015 禁无证据合并。
- 合法建立路径已落目标批（非悬空）：人工关联确认＝PF-031（859）＋PF-005/006/020（833/834/848）→ **B12**；相似度「完全一致」档＝PF-053（881）→ **B12**（需裁「相似＝同一」）；字节哈希对碰依赖 B06。
- 残余未决期间：孤立 P 经准入建独立 work；页待定行如实呈现待定态、不充当他页替身（603 字节不删）。
- 用户裁定点（不阻断 B02）：残余是否采信 B12 路径或另定依据。

## 10. 改动清单（既有文件全部改动点；「小改动不牵全局」核对表）

| 文件 | 改动 | 牵连面 |
|---|---|---|
| `src/server/platform/http-get.js` | **通道扩展（SR-B01）**：options.headers/egress、返回 body 与图像字节路径；既有签名与返回字段向后兼容 | 调用点（probe-runner）零改动；M1/M3 回归验证 |
| `src/server/platform/sessions.js` | 桩删除→真实现（同导出签名） | probe-verdict.js 调用点零改动（M1 回归） |
| `src/server/config.js` | **loadConfig 新增 `credentialKey`**（env 覆盖，SR-B05）——密钥读取/覆盖职责唯一在此 | 只加一个返回键；host/port 不动 |
| `src/server/main.js` | 组合根接线：accounts routes、connection 端点、publish 注入、refresh 启动钩子、**credentialKey→login.js** | 只增不改既有接线 |
| `src/web/shell/store.js`、`src/web/main.js` | 挂载 AccountPanel/ConnectionBanner；加载零查新（820） | App.vue 挂载点一行 |
| `package.json` | M1 增加 `puppeteer-core`（[选择] 5）；test glob 已覆盖新目录 | 无 |
| `tools/scan-konachan-net.mjs` | 新增负向扫描脚本（seq 9 判据 (1)） | 无 |
| `tools/scan-no-detail-shell.mjs` | 新增负向扫描：`src/server/platform/` 与端点表 `detail-` 命中 0（M6 不留空壳） | 无 |
| `tests/**` | 新增 unit/integration/e2e 用例与假站点 helpers（§11 逐行落用例） | 无 |
| `ledger/`、`artifacts/B02/fill.json` | 施工收口按 §9.3 回填（内容层，回一审），含 §7 移交登记与 §9.4 未决登记 | — |

## 11. 假站点与离线可验（全 127.0.0.1 本地 socket；「规则/断言→请求路径/转发→响应及故障→观察」逐行映射；不 mock 模块、不连真实站点、不用生产凭据）

| # | 规则/断言 | 业务请求路径或代理转发 | 响应及故障 | 观察结果 |
|---|---|---|---|---|
| 1 | P 登录与 UID 校验（1098/1044） | 受控浏览器打开 fake-pixiv `GET /login`（专用 user-data-dir）→ CDP 读 Cookie → `GET /ajax/user/:uid/profile`（带 Cookie，经 http-get） | 有效→200＋身份头；UID 不匹配→200 但身份异；无 Cookie→`x-requires-login:1` | 会话激活、UID 校验通过/拒绝、无手贴 Cookie 步骤 |
| 2 | P 会话过期与重授权（812/1098） | 同行 1 路径，Cookie 置过期 | 403 或 `x-requires-login:1` | 失效事件触发（publish 断言）；重授权可再走通至激活 |
| 3 | D 登录与身份（1044） | fake-danbooru `GET /login`、`POST /session`（Set-Cookie）→ `GET /profile.json`（带 Cookie） | 200 `{id,name}`；错凭据→401 | D 会话保存与复用、身份校验、失败原因可见 |
| 4 | Y 无登录（1044 负向） | fake-yandere 不设任何登录路由 | — | 登录类请求日志 0 命中；Y 无登录入口 |
| 5 | 目录与新鲜性（90/1081/594） | `GET /ajax/user/:uid/profile/all`（作品目录）、`GET /ajax/user/:uid/profile`（画师元数据），经选定代理口转发（行 10） | 200（清单变/不变两版）、403、429＋`Retry-After`、超时、中途断连 | 启动单轮去重、失败交退避、缓存先行时序、补扫候选经 admission、不重下原图 |
| 6 | 元数据变化（604/609/65） | 两次 `GET /ajax/illust/:id`，第二次返回不同标签 | 200→200（内容变化） | 当前值覆盖、无历史行、无额外请求 |
| 7 | Y 正向协议（594/604/609/65 取数面） | Moebooru：`GET /post.json?tags=&pid=&limit=`（作品：id/md5/file_url/tags/width/height/source）、`GET /artist.json?name=`（画师）、`GET /tag.json?name=`（标签） | 200 样本响应解析；403/429＋`Retry-After`/超时/断连经同一路径注入 | 解析字段与响应一一对应；故障与解析共用同一 http-get 结果与同一错误分类（errorKind 一致）；yandere.js 不落 .net 域；source 原文（含 `_pN` 页形态）入 work_source.origin_url、不转写（r5） |
| 8 | D 正向协议（同上取数面） | Danbooru：`GET /posts.json?tags=&limit=`（id/md5/tag_string/file_url/source）、`GET /artists.json?search[name]=` | 200 样本解析；401（认证）/403/429/超时同路径注入 | 同行 7 口径；tag_string 单源落地不合并（611）；source 同入 origin_url（含页形态不转写） |
| 9 | K 正向协议＋故障矩阵（9/88） | fake-konachan（Host 头=.com）同一 Moebooru `/post.json` 端点与正文协议，按用例切换；.net 任意路径→请求记录器 | 200（正文样本解析）／403／超时／429＋`Retry-After`／401（认证失败） | 解析与故障链同路径（同端点同解析器）；请求日志目标域仅 .com、.net 计数恒 0；单次 403 不改写身份/删字段 |
| 10 | 端口选口→实际转发→观察（92/93/94/818/821/1083/1084） | 7911—7918＝8 个本地转发代理监听（测试 helper），fake-pixiv 源站另立 127.0.0.1 端口；refresh/适配器经 http-get `egress={kind:'port'}` 以代理绝对形式请求→被选中监听转发至源站 | 每口可注入 429/断连；源站可独立返回 403/`x-requires-login:1` | 观察链三段齐备：分配结果（port-pool 选中口）→传输（监听转发日志：口→源站）→源站请求日志（路径＋Cookie 头）→适配器解析。无 Cookie→资格不过；同受限出口（两监听同一上游标记）不并选主备；部分监听拒连→只在可用口内选；429→该请求不重发他口、按 `Retry-After` 冷却；主＋4 备全败→失败上抛无第 5 备；源站 403（有转发日志）与出口故障（监听拒连）分类可区分；Ajax 与图片槽计数分账 |
| 11 | 代理线路验证与故障分类（1094/49） | 本地 HTTP CONNECT 假代理两条线路（健康/故障），http-get `egress={kind:'proxy'}` 经隧道转发至同一类本地源站 | 健康线 200；故障线 CONNECT 断开/超时；源站侧独立 403 | 隧道建立→源站到达→响应解析全程有日志；与行 10 共用同一 http-get 结果与同一故障分类器（源站资源授权 vs 出口故障）；403/429 不被任何自愈路径绕过。行 10（egress=port）与本行（egress=proxy）分属 port-pool/network-health 两规则族，共用唯一通道与分类器，互不替代 |
| 12 | 自定义实例流水线（88） | 分阶段开关：合法访问→协议兼容→身份/账号隔离→认证→原图→全流程 | 各阶段可独立置 200/403/401/超时 | 状态机逐段推进/拒绝、未通过不进「正式可用」、无通用爬虫行为 |
| 13 | 跨源两级归同与 P/Y/D 三源消费链（594/595/598/601/603/610/611/613） | 夹具：fake-pixiv illust 777 两页（`/ajax/illust/777/pages` 返回 `_p0/_p1` 原 URL）；fake-yandere 两帖：Y-A source=`…/777_p1.jpg`（pximg 页形态）、Y-B source=`https://pixiv.net/artworks/777`（仅作品链接），md5 各异；fake-danbooru 一帖 md5=Y-A；负向：Y-C 无 source 且 md5 各异。全部经 refresh/backfill 真实准入（P 先 Y 后／Y 先 P 后两方向） | 各源 200；可注入 P p0 临时 429（带 Retry-After）、P 确认删除、Y-A 临时 403、Y-A 永久失效 | **断言 1（页分立）**：恰 1 work；work_version 含 P-p0、P-p1、Y-A(p1,pximg_p_url)、Y-B(pending) 四行，p0/p1 不并一条（PF-119）。**断言 2（待定不并入）**：Y-B 仅作品链接→`work_linked_page_pending`、pending_reason 可回查；P-p0 失效时 Y-B 不得获回退许可。**断言 3（页 URL 对应→页级归同）**：Y-A→`merged_page`、page_key=`p1`、origin_url 记页级原文；两准入方向结果一致。**断言 4（同页多源择一）**：D 帖经 md5=Y-A 入同页（md5_equal）；同页行按 P>Y>D 取一可用，其余行保留（595）。**断言 5（消费链）**：P-p0 临时失败→failed_temporary、正式面仍等 P、同页无他源→无预览许可（诚实失效）；P 确认删除→p1 行换源 Y-A、字节不删（603）；标签 work 级只落最高有效源（610/611）；Y-A 永久删除→613 再访问换 D。任一断言不成立即 FAIL |

Ajax/JSON 响应与故障注入用真实 socket；进程退出/崩溃用子进程强杀；DB 压缩中断用半途关闭连接——全部离线可复现。

## 12. 证据落盘

- 每段证据进 `artifacts/B02/`（m1…m7-report.md），只增不改；收口汇总 `construction-report.md`。
- 「已实现」判定附测试文件＋用例名；接缝行注明「本批事实层已验＋目标批未建」、详情簇行注明「整簇移交 B05-03（§7）」——不得写端到端已通。
- B03-R 接收项：本批无 B 块；seq 88 对 B03 产物核对记录进 `artifacts/B02/`。

## 13. 五项逐条表态（自证不违反第 2—5 项；第 1 项由卷二 §6 覆盖计数与 §8 保证）

2. **模块化**：19 个新文件全部在 platform 单域三层，依赖单向（§1.2 纪律 1）；网络职责单通道（§1.4）、配置职责单点（§2.4）；每域可脱离 UI 驱动（node:test＋本地 socket，§11）。
3. **禁止补丁套补丁**：sessions 桩**删除**而非旁路（§7）；请求通道唯一 http-get，扩展在同一函数内；优先级 6 行、双重登记 8 组同指单一实现；端口池唯一分配器；work 身份唯一创建者 admission、外键全落本批表（§2.2），无后批补关系、无覆写/兼容层。
4. **禁止给不存在的东西加判定**：不建 B04 门控钩子、B08 展示位、B10 设置端点（卷一 §4）；端点表 5 个全有本批调用方；detail 簇**整簇移交 B05-03、零实现零空壳**（§7；r2「机制本体在 B02＋生命周期调用」口径作废）；不涉及 5 条零实现；归同只在 admission 准入事务内，页待定态由 failure/priority 同域消费。
5. **必须留下良好的修改空间**：work 身份在本批一次建全，B04/B05 只加列不重塑关系（§2.2）；P 侧归同＝两级已定形态（§9.1 第 7 项）＋残余 U-B02-1（§9.4）落 B12/B06，依据落地后只在 admission 归同判据扩一处、消费零改动；credentialKey 单点在 loadConfig，换密钥来源只触一行；既有文件改动逐项列于 §10，通道/配置扩展向后兼容；段间禁回改前段公共面（§8）。
