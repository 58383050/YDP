# B02 施工方案（r4）— 第 1 卷：范围、模块、数据、接口、不建、前端

判据 = 项目最高要求（五项原文见派单；本方案末卷 §13 逐条表态）。r2—r3 已闭合五处：SR-B01、SR-B02、SR-B03（详情簇整簇移交 B05-03）、SR-B04、SR-B05。r4 唯一改动＝SR2-B01：§2.2(b)(c) 重写、§2.1 work_source 增 origin_url、卷三 §9.1 第 7 项/§9.3/§9.4/§11 行 7—8 增补 source/行 13 重写；其余零改动。

## 0. 一页结论

- 75 条 = **70 条实现 + 5 条不涉及**（seq 596/597/600/817/1095，保持不涉及）。
- 新增产品代码全部收敛在 `src/server/platform/`（含 `adapters/`、`accounts/`、`works/` 三个子目录）+ 一个迁移 `007_platform.sql` + `main.js` 接线 + 少量前端；**不新增顶层域**。
- `platform` 仍是被依赖层（§1.2 纪律 1）；他域事实由组合根 `main.js` 注入。
- `platform/sessions.js` 桩 → **同签名真实现**（唯一导出 `usableSession(platform)` 不变）；`account-health/probe-verdict.js:36` 调用点**零改动**（接缝见 §7）。
- 端口池唯一分配器 = `platform/port-pool.js`；B04 仪表盘将来只读其快照、B06 下载将来只调其分配/释放（本批不建调用方，见 §7）。
- **高清详情簇整簇移交 B05-03**（SR-B03 终局，r3）：seq 95—104 与 1085—1088 的机制本体与触发/消费面由 B05-03（seq 690—707）承载（B02 无产品触发源，r2 二审已确认）；本批不建 `detail-*.js`，登记见卷三 §7。
- fill.json 已裁定的「将来落 B02/M03 …」全部在本批落定：「M03」即本批里程碑（卷三 §8 的 M 段），无第二实现批。
- 双重登记 8 组（90/1081、91/1082、92/1083、93/1084、97/1085、102/1086、103/1087、104/1088）同指单一实现；B02-05/06/07 三块是引用记录与登记行，**零新增实现文件**，随主行取证，不双计；1085—1088 随主行移交。

### 0.1 七块交付边界（避免块间重复实现）

| 块 | 条数 | 交付边界 |
|---|---:|---|
| B02-01 | 25 | 来源适配层本体：适配器与注册表、来源优先级、Pixiv 端口池、启动查新、缓存治理；详情簇整簇移交 B05-03（卷三 §7）。 |
| B02-02 | 20 | 作品候选/版本/失效状态机/元数据刷新/标签域（含不涉及 596/597/600 三条）。 |
| B02-03 | 14 | 连接状态、登录过期事实、本地服务边界、并发与限速参数、否定型收口（含不涉及 817）。 |
| B02-04 | 8 | 来源与账号的来源侧决定：S03 两行、S06 自愈、账号管理四行（含不涉及 1095）。 |
| B02-05 | 4 | 引用记录（1081=90、1083=92、1084=93、1085=97 的逐字双重登记行）。零实现；1085 随主行整簇移交 B05-03，其余与主行同组用例取证。 |
| B02-06 | 2 | 全局条目（1036 优先级、1044 登录失效提醒）。主行实现分别在 priority.js / accounts/login.js，不另建。 |
| B02-07 | 2 | 领域登记（1072=RUN-06、1082=R09-CACHE-01）。同上，随主行取证。 |

边界规则：每条规则唯一主实现文件（卷二 §6 表「主」列）；引用/登记块不建第二套判定——B02-05/06/07 的证据列直接引主行测试名。

## 1. 模块划分

### 1.1 模块表（全部新增文件，除注明「既有」）

| 文件 | 职责 | 承载 seq（主） | 调用方 |
|---|---|---|---|
| `src/server/platform/http-get.js`（既有，**本批扩展通道**，见 §1.4） | 程序内唯一出网点：新增可选 options（认证头、出口选择）与响应体返回 | 全部服务端网络 seq 的传输面 | adapters、refresh、backfill、accounts/login、network-health；既有 probe-runner 零改动 |
| `src/server/platform/sessions.js`（既有，桩→真实现） | 会话存储：`usableSession(platform)` 同签名；激活/失效/恢复事件 | 813；接缝 B02→B03、812 | probe-verdict.js（既有）、accounts/login.js、main.js |
| `src/server/platform/priority.js` | 三序表来源优先级解析器：图片/名称/标签各自独立，不可破坏子序列，新源队尾默认，失效换源输入 | 1036、1072、1091、76、610、595 | adapters、works/metadata、refresh |
| `src/server/platform/failure.js` | 「临时故障 vs 永久失效」判定：确认门、预览回退许可、正式面不改 | 598、613、595（确认门） | priority.js、works/availability |
| `src/server/platform/adapters/registry.js` | 适配器注册表：已验收默认启用、未来新源单源关闭、自定义实例登记验收流水线状态机 | 60、88、1090 | accounts/login、refresh、works/backfill |
| `src/server/platform/adapters/{pixiv,danbooru,yandere,konachan}.js` | 各站点适配器：URL 构造（baseUrl 注入）、经 §1.4 通道取业务响应并解析、错误分类；konachan 仅 .com | 9（konachan） | registry 消费方：refresh、backfill |
| `src/server/platform/port-pool.js` | **唯一端口分配器**：8 口候选、六项资格核验、4 备口重试、共享图片池每口 3 槽、Ajax 计数、槽仲裁、前台/后台层级 | 92、93、94、818 | refresh（后台层）；下载触发面见 §7 |
| `src/server/platform/limits.js` | 并发与限速参数表：每个取值带包内出处注释，无新造数值，无用户设置项 | 819、821 | port-pool、adapters、refresh |
| `src/server/platform/network-health.js` | S06 四件能力：健康监测、故障分类、代理线路验证与切换、安全回退 | 1094、49 | adapters、refresh |
| `src/server/platform/refresh.js` | 启动查新作业：缓存先行展示的时序契约、逐账号在线核验、同轮去重、失败交退避 | 90（=1081） | main.js 启动接线 |
| `src/server/platform/cache-governor.js` | Pixiv 可重建网络响应缓存治理：三前置回收判定、保护集（含离线浏览必需响应）、原子压缩 | 91（=1082）、811 | main.js（后台作业） |
| `src/server/platform/works/admission.js` | 作品候选准入、work 身份创建、去重与跨源证据归同**唯一权威** | 594（准入/去重面）、602、599/606（负向核验对象） | works/backfill、refresh；接缝 B04 门控上游接入 |
| `src/server/platform/works/backfill.js` | 历史补扫作业：账号绑定触发的历史作品回捞 | 594（作业面） | accounts/login 绑定完成回调 |
| `src/server/platform/works/versions.js` | 作品—版本一对多模型 | 601 | admission、availability |
| `src/server/platform/works/availability.js` | 作品失效状态机：唯一置失效入口＝来源确认删除 | 603、607、608 | priority/failure 消费方、refresh |
| `src/server/platform/works/metadata.js` | 再访问元数据刷新：变则更新、当前值覆盖、无历史表、无定期回访、只落最高优先源标签 | 604、605、609、65、611 | refresh（再访问时机） |
| `src/server/platform/accounts/repository.js` | 登录账号存储：三字段展示白名单、停用＋凭据移除 | 1096、1097 | accounts/routes |
| `src/server/platform/accounts/login.js` | P/D 登录流程与 Pixiv 辅助登录：受控浏览器、自动提取验证、加密保存复用、失效/恢复事实 | 1098、1099、1044、812 | accounts/routes、main.js |
| `src/server/platform/connection-state.js` | 前端连接状态通道：ping 端点与状态语义（异常可见、重连去重、无指令队列） | 815、816 | accounts/routes（同文件暴露端点） |
| `src/server/platform/routes.js` | 本批 `/api/platform/*` 端点装配（账号、登录、连接） | 1096/1097/1098/1099 的路由面、815/816 | main.js |
| `src/server/db/migrations/007_platform.sql` | 本批全部新表（§2.1，含 work 身份） | 594/601/1096/1097 等的存储面 | migrate(db) 自动执行 |

### 1.2 三条硬纪律

1. **platform 单向依赖**：本目录（含子目录）不得 import `identity`、`account-health`、`artist-panel`、`library`。他域事实（事件发布、绑定回调、密钥配置）由 `main.js` 注入。`http-get.js` 仍是**程序内唯一出网点**：本批在其既有职责内扩展（§1.4），不并排另起任何 fetch/代理请求实现；受控浏览器窗口内的页面请求由浏览器进程发出、不经本通道。
2. **组合根唯一接线**：所有跨域注入（publish 回调、绑定完成回调、恢复事件消费、credentialKey）只发生在 `main.js`；域内不得反向感知他域、不得自读配置文件或环境变量。
3. **单一实现点**：§0.1 边界表中同一主题只认一个文件；任何评审发现第二实现点即判不符（AGENTS.md §3）。

### 1.3 全部跨域调用点（新增一处就在这里加一行）

| 调用点 | 方向 | 内容 |
|---|---|---|
| main.js → accounts/login.js | 注入 | publish 回调（登录失效/恢复事实，B08 建成后接其通知面）＋ credentialKey（§2.4） |
| main.js → works/backfill.js | 注入 | 账号绑定完成回调（594 补扫触发） |
| main.js → sessions.js | 注入 | 恢复事件消费位（813；B06 RUN-04 建成后由其订阅，本批以注入回调验收触发关系） |
| main.js → refresh.js | 直接调用 | 启动钩子（90 每启动一轮） |
| probe-verdict.js → sessions.js | 既有 | `usableSession(platform)` 调用点零改动 |

### 1.4 唯一请求通道（SR-B01）

**现状缺口**：现有 `httpGet(url, {timeoutMs})` 只收 URL/超时；fetch 不带调用方认证头；正文 `res.text()` 读取即弃、返回值无 body；无出口选择——承载不了本批的作品/标签 JSON、图像字节、已保存会话与端口池选口。

**本批扩展（同一文件、同一函数，新增可选参数；不并排第二通道）**：
1. `options.headers`：调用方传入 Cookie/认证头（值由调用方从 sessions 存储组装；通道本身不读凭据存储，凭据事实仍单点在 sessions/accounts）。
2. `options.egress`：`{kind:'direct'}`（缺省）｜`{kind:'port', port}`（Pixiv 端口池选定口）｜`{kind:'proxy', url}`（network-health 验证过的线路）。通道只按指示出网；**选口/换线判定**分别归 port-pool.js 与 network-health.js，不进通道。
3. 返回值新增 `body`（文本体）与图像字节读取路径：业务 JSON/图像由调用方解析，通道不做业务解析；图像中途断开仍走 `read_failed`/`timeout` 分类（既有 errorKind 语义不变）。
4. **B03 消费者契约保持**：既有签名形态（url＋timeoutMs）与既有返回字段（ok/status/finalUrl/redirectedOffDomain/errorKind/headers）不变——probe-runner 既有调用点零改动。
5. **受控浏览器边界**：1098 登录窗口内的页面请求由浏览器进程发出，不属于程序内出网、不经本通道；程序侧经 CDP 只读取会话 Cookie，此后一切程序内业务请求（含会话复用）都走 http-get。同一网络职责只有一条权威路径。
6. r1 的「函数行为零改动」承诺**作废**：通道本批有实质扩展；零改动的只是 B03 消费者调用面。

## 2. 数据所有权与表

### 2.1 迁移 `007_platform.sql`（一次建全，非键列由后续批迁移追加——沿用 002—006 惯例）

| 表 | 键 | 说明 |
|---|---|---|
| `work` | id INTEGER PRIMARY KEY；created_at | **本批最小作品身份容器（SR-B02）**：行只由 works/admission.js 在候选准入时与首个 work_source 同事务创建；B04/B05 的业务列由其自身后续迁移追加，本批不加 |
| `work_source` | id；work_id NOT NULL REFERENCES work(id)；UNIQUE(source, source_pid) | 作品来源侧身份；status ∈ {available,failed_temporary,unavailable_confirmed}（595/598/608 状态载体；603=永不置 unavailable_confirmed 除非确认删除）；origin_url——Y/D 响应原生 `source` 字段原文（§2.2(b)② 指回证据载体；604「真实存在的元数据」） |
| `work_version` | id；work_id NOT NULL REFERENCES work(id) | resolution、content_key、source_work_id——601 的版本与来源关联 |
| `work_meta` | work_id PRIMARY KEY REFERENCES work(id) | tags_json、meta_source、updated_at——当前值覆盖，**无历史表**（65 禁）、只落单源标签（611） |
| `source_priority` | UNIQUE(dimension, source) | dimension ∈ {image,name,tag}；position 整数；种子默认 image=P,Y,D；name=Y,D,P；tag=Y,D,P（1036/1091） |
| `source_adapter` | source PRIMARY KEY | state ∈ {active,pending_verification,disabled}；target_domain；K 种子为 pending_verification（1090 门控） |
| `platform_account` | id；UNIQUE(platform, account_uid) | 字段恰为 platform、account_uid（稳定身份标识）、platform_username、status ∈ {active,disabled}、created_at。**无备注/别名列**（1096 禁） |
| `platform_credential` | account_id PRIMARY KEY | cipher/iv/updated_at——仅密文落盘（1098 加密保存） |

外键目标全在本批表内（`work.id`），不引用 B03 的 `work_attribution`/`work_participant`（来源侧 pid 画师归属），不留后批补建关系（禁后置修缮）。

### 2.2 作品身份与归同（SR-B02）

- **生成与所有权**：work_id＝`work.id`（自增）；唯一创建者＝works/admission.js，准入与 work 行创建同一事务；work_source/work_version/work_meta 的写入也只经 admission/versions/metadata 三个同域文件。
- **归同判据**：(a) 同来源同 source_pid 的再次发现→归并既有 work（去重唯一入口，不变）。(b) 跨来源（r4 重写）→当且仅当两条来源记录携带可核「同一图片（作品）」证据时归并，证据形态两种：①原生原文件 md5（Y/D 暴露）相等；②转载源指回——Y/D 响应原生 `source` 字段为 Pixiv 作品链接、其 illust_id 与 P 记录 source_pid 相等（反向同理）。相等即归并，均为精确标识比对、非相似度猜测 `[选择]`（卷三 §9.1 第 7 项）。(c) 无证据不归并（D015 禁无证据合并；PF-119 seq 947 禁仅凭作品链接并不同图页——本判据只在 work 层，页/版本仍按 601 分立）；残余（Y/D source 为空、孤立 P 记录）不猜测→**登记 U-B02-1**（卷三 §9.4）：人工关联路径 PF-031（859）/PF-005/006/020（833/834/848）落 B12、相似度「完全一致」档 PF-053（881）落 B12；未决期间孤立 P 经准入建独立 work；598/595/610/611/613 消费逻辑读本 work 的 work_source 全集与状态，本批对「证据关联的 P+Y(+D) work」端到端可验（卷三 §11 行 13 三断言）。
- **旧 PID 新内容（602）**：同 (source, source_pid) 再发现不同内容→同一 work 下新 `work_version` 行，各自保留分辨率与来源关联，不吞并、不改旧行。
- **与既有关联域边界**：B03 的 work_attribution/work_participant 以来源侧 pid 做画师归属；本批 work.id 做作品聚合。两键并存、互不引用改写。

### 2.3 不落盘的运行态（进程内，不建持久化）

- 端口池资格/冷却/槽计数（92/93/94）——GM-196 冷却窗沿用既有机制语义，本批无持久化条文；
- 连接状态（815/816）；
- 会话有效标志（凭据落 `platform_credential`，有效性由 login.js 验证动作派生，不存第二事实）。

### 2.4 文件态与密钥（SR-B05）

- Pixiv 可重建网络响应缓存目录：`cache-governor.js` 唯一治理者；保护集含离线必需响应（811）。详情缓存目录随簇移交 B05-03。
- 目录布局属工程实现细节（卷三 §9.2），不对外暴露路径。
- **凭据加密密钥**：唯一读取/覆盖职责在 `config.js` 的 `loadConfig`——返回对象新增 `credentialKey`（取 `env.R275_CREDENTIAL_KEY ?? file.credentialKey`，与 host/port 同款覆盖次序）；`main.js` 注入 `accounts/login.js`；login.js 以参数接收、不自读配置文件/环境变量。不新增密钥管理平台或额外安全机制。

## 3. 接口面与界面边界

### 3.1 端点（全部 JSON，`/api` 前缀；只有本批已有调用方，不为 B10/B08 预留）

| 端点 | 用途 | seq |
|---|---|---|
| `GET /api/platform/accounts` | 账号列表，返回字段恰为三字段白名单 | 1096 |
| `POST /api/platform/accounts/:id/disable` | 停用账号；body 必须含 `confirm:true`，缺失即 400 且无凭据删除动作 | 1097 |
| `POST /api/platform/login` | 发起 P/D 登录（Pixiv 走受控浏览器编排）；重复调用同平台在途流程去重 | 1098 |
| `GET /api/platform/login/:flowId` | 登录流程状态（等待用户/验证中/成功/失败原因） | 1098 |
| `GET /api/platform/connection` | 连接 ping，返回 `{connected:true}`；前端断链后据此自动重连 | 815/816 |

**不新增**：任何「测连通」类诊断入口（49 禁）、独立登录浏览器导航/管理入口（1099 禁）、来源优先级/适配器开关的设置端点（界面入口属 B10，本批只落存储与解析器）、清理/磁盘类设置（91 禁）。

### 3.2 推送与事实通道

- 无新增 SSE。登录失效（812/1044）与恢复（813）是**进程内事实**：login.js/sessions.js 经组合根注入的 publish 回调发出；B08 建成后由其订阅展示。本批验收＝事实产生与回调触发（接缝卷三 §7）。
- 前端连接状态用轮询端点（815/816）；断网指令队列明文禁止（816），不做离线重放。

### 3.3 界面边界

- 登录/重新授权入口只在账号管理面板内（1099）；无左主导航新项（G-CAND-136 已取消，seq 129）；无独立弹窗（1044 禁）。
- P 与 D 有登录入口；Y 无登录入口、无登录失效类提醒触发源（1044 禁）。

## 4. 本批不建（负向清单）

1. B04 域：抓取轮次调度器、全量重扫、任务队列合并、GM-324/325 相似度门控（admission 只留单一入口，门控将来在其上游接入，本批不建钩子）。
2. B05 域：瀑布流、卡片、预览 UI、标签展示位；**高清详情簇整簇**（seq 95—104、1085—1088：机制本体与全部触发/消费面）由 B05-03（seq 690—707）承载，登记见卷三 §7；本批不建任何 `detail-*` 文件（负向断言见卷三 §8 M6）。
3. B06 域：正式原图下载、32MiB 选择、落盘校验、任务恢复执行器（813 只验收触发关系）。
4. B08 域：登录失效提醒的持续显示与点击跳转展示（812/1044 只落事实层）。
5. B10 域：设置界面（优先级调序、适配器开关、实例登记入口的 UI）。
6. 49 个候选站点适配器；konachan.net 任何形式入口（9 禁）；通用爬虫（88 禁）。
7. 逐画师查新启停（13 禁）；逐源手动测连通（49 禁）；AI 判别/R18 过滤分支（606/599 禁）；标签历史表（65 禁）；定期全量回访任务（605 禁）；断网指令队列（816 禁）；跨标签页同步（814/817 禁）；开机自启/启动器/快捷方式（823 禁）；局域网暴露与 0.0.0.0 绑定（822 禁）；任何用户可配置并发/限速/清理设置（819/821/91 禁）；第二条程序内出网路径（§1.4 禁）。

## 5. 前端结构

| 文件 | 职责 | seq |
|---|---|---|
| `src/web/platform/AccountPanel.vue` | 账号列表（恰三字段）、P/D 登录按钮（Pixiv 走受控浏览器流程提示）、停用二次确认对话框；无备注/改名控件 | 1096、1097、1098、1099、1044 |
| `src/web/platform/ConnectionBanner.vue` | 连接异常横幅：断链可见且不清空已渲染瀑布流；恢复后自动消隐 | 815 |
| `src/web/api.js`（新） | 平台 fetch 封装：失败必须明示（横幅或行内提示）、按钮不置灰、**无离线队列** | 816 |
| `src/web/shell/store.js`（小改） | 挂载 connection/accounts 状态 | 815/816 |
| `src/web/main.js`（小改） | 挂载 AccountPanel/ConnectionBanner；页面加载**不发任何查新请求**（820 负向断言点） | 820 |

无跨标签页同步代码（814）；无新导航项；e2e 用 Playwright 驱动（B03 已建 e2e 层）。
