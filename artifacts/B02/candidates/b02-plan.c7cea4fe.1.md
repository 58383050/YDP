# B02 施工方案（r5）— 第 1 卷：范围、模块、数据、接口、不建、前端

判据 = 项目最高要求（五项原文见派单；本方案末卷 §13 逐条表态）。r2—r4 已闭合五处：SR-B01、SR-B02、SR-B03（详情簇整簇移交 B05-03）、SR-B04、SR-B05（本轮零触碰）。r5 唯一改动＝SR2-B01 页/版本维：§2.1 work_version 增页列、§2.2(b)(c) 两级判定重写（顺序＋枚举）、§1.1 四行职责、卷三 §9.1 第 7 项/§9.3/§9.4/§11 行 7—8/行 13；中性压缩见 plan-report-r5.md §2。

## 0. 一页结论

- 75 条 = **70 条实现 + 5 条不涉及**（seq 596/597/600/817/1095，保持不涉及）。
- 新增产品代码全部收敛在 `src/server/platform/`（adapters/accounts/works 三子域）+ 迁移 `007_platform.sql` + `main.js` 接线 + 少量前端；**不新增顶层域**。
- 页/版本两级标识：work＝`work.id`，页/版本＝`work_version` 行（page_key/content_key）；同页谓词与准入枚举见 §2.2(b)。
- `platform/sessions.js` 桩 → **同签名真实现**（唯一导出 `usableSession(platform)` 不变）；probe-verdict.js:36 调用点**零改动**（§7）。
- 端口池唯一分配器＝`platform/port-pool.js`；B04 只读快照、B06 只调分配/释放（本批不建调用方，§7）。
- **高清详情簇整簇移交 B05-03**（SR-B03 终局，r3）：seq 95—104 与 1085—1088 的机制本体与触发/消费面由 B05-03（seq 690—707）承载（B02 无产品触发源，r2 二审已确认）；本批不建 `detail-*.js`，登记见卷三 §7。
- fill.json「将来落 B02/M03 …」全在本批落定：「M03」＝本批里程碑（卷三 §8），无第二实现批。
- 双重登记 8 组（90/1081、91/1082、92/1083、93/1084、97/1085、102/1086、103/1087、104/1088）同指单一实现；B02-05/06/07 为引用/登记行，零新增实现文件，随主行取证不双计；1085—1088 随主行移交。

### 0.1 七块交付边界（避免块间重复实现）

| 块 | 条数 | 交付边界 |
|---|---:|---|
| B02-01 | 25 | 适配器/注册表/来源优先级/端口池/启动查新/缓存治理；详情簇整簇移交 B05-03（卷三 §7）。 |
| B02-02 | 20 | 作品候选/版本（页列）/失效状态机/元数据刷新/标签域（不涉及 596/597/600）。 |
| B02-03 | 14 | 连接状态、登录过期事实、本地服务边界、并发限速参数、否定型收口（不涉及 817）。 |
| B02-04 | 8 | 来源与账号来源侧：S03 两行、S06 自愈、账号管理四行（不涉及 1095）。 |
| B02-05 | 4 | 引用记录（1081=90、1083=92、1084=93、1085=97 双重登记行）。零实现；1085 随主行整簇移交 B05-03，其余与主行同组用例取证。 |
| B02-06 | 2 | 全局条目（1036、1044）。主行分别在 priority.js / accounts/login.js，不另建。 |
| B02-07 | 2 | 领域登记（1072=RUN-06、1082=R09-CACHE-01）。同上，随主行取证。 |

边界规则：每条规则唯一主实现文件（卷二 §6 表「主」列）；引用/登记块不建第二套判定——B02-05/06/07 的证据列直接引主行测试名。

## 1. 模块划分

### 1.1 模块表（全部新增文件，除注明「既有」）

| 文件 | 职责 | 承载 seq（主） | 调用方 |
|---|---|---|---|
| `src/server/platform/http-get.js`（既有，**本批扩展通道**，见 §1.4） | 程序内唯一出网点：新增可选 options（认证头、出口选择）与响应体返回 | 全部服务端网络 seq 传输面 | adapters、refresh、backfill、accounts/login、network-health；probe-runner 零改动 |
| `src/server/platform/sessions.js`（既有，桩→真实现） | 会话存储：`usableSession(platform)` 同签名；激活/失效/恢复事件 | 813；接缝 B02→B03、812 | probe-verdict.js、accounts/login.js、main.js |
| `src/server/platform/priority.js` | 三序表来源优先级解析器：图片/名称/标签各自独立，不可破坏子序列，新源队尾默认，失效换源输入（限同页，§2.2(b)） | 1036、1072、1091、76、610、595 | adapters、works/metadata、refresh |
| `src/server/platform/failure.js` | 「临时故障 vs 永久失效」判定：确认门、预览回退许可（限同页，§2.2(b)）、正式面不改 | 598、613、595（确认门） | priority.js、works/availability |
| `src/server/platform/adapters/registry.js` | 适配器注册表：默认启用/单源关闭/实例验收流水线状态机 | 60、88、1090 | accounts/login、refresh、works/backfill |
| `src/server/platform/adapters/{pixiv,danbooru,yandere,konachan}.js` | 各站点适配器：URL 构造（baseUrl 注入）、经 §1.4 通道取数解析、错误分类；konachan 仅 .com | 9（konachan） | registry 消费方：refresh、backfill |
| `src/server/platform/port-pool.js` | **唯一端口分配器**：8 口候选/六项资格/4 备口/每口 3 槽/Ajax 计数/槽仲裁/前后台层级 | 92、93、94、818 | refresh（后台层）；下载触发面见 §7 |
| `src/server/platform/limits.js` | 并发/限速参数表：取值带包内出处，无新造数值，无用户设置项 | 819、821 | port-pool、adapters、refresh |
| `src/server/platform/network-health.js` | S06 四件：健康监测/故障分类/线路验证切换/安全回退 | 1094、49 | adapters、refresh |
| `src/server/platform/refresh.js` | 缓存先行时序、逐账号在线核验、同轮去重、失败交退避 | 90（=1081） | main.js 启动接线 |
| `src/server/platform/cache-governor.js` | 三前置回收判定、保护集（含离线必需响应）、原子压缩 | 91（=1082）、811 | main.js（后台作业） |
| `src/server/platform/works/admission.js` | 作品候选准入、work 身份创建、去重与跨源**两级（work／页）归同**唯一权威（判定顺序＋返回枚举 §2.2(b)） | 594（准入/去重面）、602、599/606（负向核验对象） | works/backfill、refresh；接缝 B04 门控上游接入 |
| `src/server/platform/works/backfill.js` | 账号绑定触发的历史作品回捞 | 594（作业面） | accounts/login 绑定完成回调 |
| `src/server/platform/works/versions.js` | 作品—版本／图片页一对多模型（页列 §2.1） | 601 | admission、availability |
| `src/server/platform/works/availability.js` | 作品失效状态机：唯一置失效入口＝来源确认删除 | 603、607、608 | priority/failure 消费方、refresh |
| `src/server/platform/works/metadata.js` | 变则更新、当前值覆盖、无历史表、无定期回访、只落最高优先源标签 | 604、605、609、65、611 | refresh（再访问时机） |
| `src/server/platform/accounts/repository.js` | 登录账号存储：三字段展示白名单、停用＋凭据移除 | 1096、1097 | accounts/routes |
| `src/server/platform/accounts/login.js` | P/D 登录与 Pixiv 辅助：受控浏览器、CDP 提取、加密保存复用、失效/恢复事实 | 1098、1099、1044、812 | accounts/routes、main.js |
| `src/server/platform/connection-state.js` | 连接状态通道：ping 端点与语义（异常可见、重连去重、无指令队列） | 815、816 | accounts/routes（同文件暴露端点） |
| `src/server/platform/routes.js` | 本批 `/api/platform/*` 端点装配（账号、登录、连接） | 1096/1097/1098/1099 的路由面、815/816 | main.js |
| `src/server/db/migrations/007_platform.sql` | 本批全部新表（§2.1，含 work 身份） | 594/601/1096/1097 存储面 | migrate(db) 自动执行 |

### 1.2 三条硬纪律

1. **platform 单向依赖**：本目录（含子目录）不得 import `identity`/`account-health`/`artist-panel`/`library`；他域事实由 `main.js` 注入。`http-get.js` 仍是**程序内唯一出网点**：本批在其职责内扩展（§1.4），不并排另起 fetch/代理实现；受控浏览器窗口内页面请求由浏览器进程发出、不经本通道。
2. **组合根唯一接线**：跨域注入（publish 回调、绑定完成回调、恢复事件消费、credentialKey）只发生在 `main.js`；域内不得反向感知他域、不得自读配置/环境变量。
3. **单一实现点**：§0.1 边界表中同一主题只认一个文件；任何评审发现第二实现点即判不符（AGENTS.md §3）。

### 1.3 全部跨域调用点（新增一处就在这里加一行）

| 调用点 | 方向 | 内容 |
|---|---|---|
| main.js → accounts/login.js | 注入 | publish 回调（失效/恢复事实，B08 建成后接通知面）＋ credentialKey（§2.4） |
| main.js → works/backfill.js | 注入 | 账号绑定完成回调（594 补扫） |
| main.js → sessions.js | 注入 | 恢复事件消费位（813；消费方 B06 RUN-04，本批注入回调验收触发） |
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
| `work` | id INTEGER PRIMARY KEY；created_at | **本批最小作品身份容器（SR-B02）**：行只由 works/admission.js 与首个 work_source 同事务创建；B04/B05 业务列由其自身迁移追加，本批不加 |
| `work_source` | id；work_id NOT NULL REFERENCES work(id)；UNIQUE(source, source_pid) | 作品来源侧身份；status ∈ {available,failed_temporary,unavailable_confirmed}（595/598/608 状态载体；603=确认删除外不置 unavailable_confirmed）；origin_url——Y/D 原生 `source` 原文（含 `_pN` 页形态不转写；§2.2(b)② 载体；604 元数据） |
| `work_version` | id；work_id NOT NULL REFERENCES work(id) | resolution、content_key、source_work_id——601 的版本与来源关联；page_key（P＝`p0…pN-1` 源自 pages 响应/`_pN`；Y/D 单图帖 NULL）、page_basis ∈ {pages_response, pximg_p_url, md5_equal}、page_pending_reason（不可判理由，可回查）——页标识 §2.2(b)；同页多版本行并存（602），不设表级 UNIQUE，唯一性由 admission 单写者保证 |
| `work_meta` | work_id PRIMARY KEY REFERENCES work(id) | tags_json、meta_source、updated_at——当前值覆盖，**无历史表**（65）、只落单源标签（611） |
| `source_priority` | UNIQUE(dimension, source) | dimension ∈ {image,name,tag}；position 整数；种子默认 image=P,Y,D；name=Y,D,P；tag=Y,D,P（1036/1091） |
| `source_adapter` | source PRIMARY KEY | state ∈ {active,pending_verification,disabled}；target_domain；K 种子为 pending_verification（1090 门控） |
| `platform_account` | id；UNIQUE(platform, account_uid) | 恰为 platform、account_uid（稳定标识）、platform_username、status ∈ {active,disabled}、created_at；**无备注/别名列**（1096） |
| `platform_credential` | account_id PRIMARY KEY | cipher/iv/updated_at——仅密文落盘（1098 加密保存） |

外键目标全在本批表内（`work.id`），不引用 B03 的 `work_attribution`/`work_participant`（来源侧 pid 画师归属），不留后批补建关系（禁后置修缮）。

### 2.2 作品身份与归同（SR-B02）

- **生成与所有权**：work_id＝`work.id`（自增）；唯一创建者＝works/admission.js，准入与 work 行创建同一事务；work_source/work_version/work_meta 的写入也只经 admission/versions/metadata 三个同域文件。
- **归同判据（两级；步序＝准入函数 `admitSourceRecord` 事内判定顺序，返回枚举五值，无模糊分支）**：(0) 同 (source,source_pid) 再发现→602 路径（不变 `revisited`／变则新版本行 `versioned`），不进跨源步。(1) work 级：①content_key（Y/D 原生 md5）与他源行相等，或②Y/D 原生 `source` 指回 P（illust_id＝P 记录 source_pid）→入该 work；无→新建独立 work＝`independent`，不猜（D015）。(2) 页级（P 多页源定权威页号，GM-028 seq 711 每页独立单位）：P 取 pages 响应逐页建行 page_key=`p0…pN-1`；Y/D 行页对应成立当且仅当 a. 原生 `source` 为 pximg `img-original/…/<pid>_p<N>` 形态（冻结原件 L6368—6374：artworks 转写仅展示层）→page_key=`p<N>`、basis=pximg_p_url、`merged_page`；或 b. content_key 与他源行相等→同页，basis=md5_equal、`merged_page`。皆无（如 `source` 仅 artworks 链接）→**不并入不猜**：行仍入 work（(1) 已核事实），page_key=NULL、page_pending_reason=`page_undecidable_no_page_evidence`、返回 `work_linked_page_pending`。同页唯一谓词＝page_key 相等或 content_key 相等（admission 实现，failure/priority 同域消费）；Y/D post/show URL 仅定位帖子，不作对应依据。均为来源响应自带字段精确比对，非相似度 `[选择]`（卷三 §9.1 第 7 项）。(c) 无 work 级证据不归并→残余 U-B02-1（卷三 §9.4）；PF-119（seq 947）页级门由步 (2) 落地。消费：598/595 页敏感（同页行内许可/换源，pending 行不充当他页替身）；610/611/613 标签 work 级（读 work_source.status）不变；验证＝卷三 §11 行 13 五断言。
- **旧 PID 新内容（602）**：同 (source, source_pid) 再发现不同内容→同一 work 下新 `work_version` 行，各自保留分辨率与来源关联，不吞并、不改旧行。
- **与既有关联域边界**：B03 的 work_attribution/work_participant 以来源侧 pid 做画师归属；本批 work.id 做作品聚合。两键并存、互不引用改写。

### 2.3 不落盘的运行态（进程内，不建持久化）

- 端口池资格/冷却/槽计数（92/93/94）——进程内，无持久化条文（GM-196 语义）；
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
| `GET /api/platform/accounts` | 账号列表，恰三字段白名单 | 1096 |
| `POST /api/platform/accounts/:id/disable` | 停用账号；缺 `confirm:true` 即 400、无凭据删除动作 | 1097 |
| `POST /api/platform/login` | 发起 P/D 登录（Pixiv 走受控浏览器）；同平台在途流程去重 | 1098 |
| `GET /api/platform/login/:flowId` | 登录流程状态（等待/验证中/成功/失败原因） | 1098 |
| `GET /api/platform/connection` | 连接 ping `{connected:true}`；断链后自动重连 | 815/816 |

**不新增**：「测连通」诊断入口（49）、独立登录浏览器导航/管理入口（1099）、优先级/适配器开关设置端点（界面属 B10，本批落存储与解析器）、清理/磁盘类设置（91）。

### 3.2 推送与事实通道

- 无新增 SSE。登录失效（812/1044）与恢复（813）是**进程内事实**：经组合根注入的 publish 回调发出；B08 建成后订阅展示。本批验收＝事实产生与回调触发（卷三 §7）。
- 前端连接状态用轮询端点（815/816）；断网指令队列禁止（816），无离线重放。

### 3.3 界面边界

- 登录/重授权入口只在账号管理面板内（1099）；无左主导航新项（G-CAND-136 已取消，seq 129）；无独立弹窗（1044）。
- P/D 有登录入口；Y 无登录入口、无登录失效提醒触发源（1044 禁）。

## 4. 本批不建（负向清单）

1. B04 域：抓取轮次调度、全量重扫、任务队列合并、GM-324/325 门控（admission 单一入口，门控将来上游接入，本批不建钩子）。
2. B05 域：瀑布流、卡片、预览 UI、标签展示位；**高清详情簇整簇**（seq 95—104、1085—1088：机制本体与全部触发/消费面）由 B05-03（seq 690—707）承载，登记见卷三 §7；本批不建任何 `detail-*` 文件（负向断言见卷三 §8 M6）。
3. B06 域：正式原图下载、32MiB 选择、落盘校验、任务恢复执行器（813 只验触发关系）。
4. B08 域：登录失效提醒持续显示与点击跳转（812/1044 只落事实层）。
5. B10 域：设置界面（优先级调序、适配器开关、实例登记入口的 UI）。
6. 49 个候选站点适配器；konachan.net 任何入口（9）；通用爬虫（88）。
7. 逐画师查新启停（13）；逐源手动测连通（49）；AI 判别/R18 过滤分支（606/599）；标签历史表（65）；定期全量回访（605）；断网指令队列（816）；跨标签页同步（814/817）；自启/启动器/快捷方式（823）；0.0.0.0 绑定与局域网暴露（822）；用户可配置并发/限速/清理（819/821/91）；第二条程序内出网路径（§1.4）——均禁。

## 5. 前端结构

| 文件 | 职责 | seq |
|---|---|---|
| `src/web/platform/AccountPanel.vue` | 账号列表（恰三字段）、P/D 登录按钮（Pixiv 走受控浏览器提示）、停用二次确认；无备注/改名控件 | 1096、1097、1098、1099、1044 |
| `src/web/platform/ConnectionBanner.vue` | 连接异常横幅：断链可见且不清空已渲染瀑布流；恢复后自动消隐 | 815 |
| `src/web/api.js`（新） | 平台 fetch 封装：失败必须明示、按钮不置灰、**无离线队列** | 816 |
| `src/web/shell/store.js`（小改） | 挂载 connection/accounts 状态 | 815/816 |
| `src/web/main.js`（小改） | 挂载 AccountPanel/ConnectionBanner；加载零查新请求（820 负向） | 820 |

无跨标签页同步（814）；无新导航项；e2e 用 Playwright（B03 已建 e2e 层）。
