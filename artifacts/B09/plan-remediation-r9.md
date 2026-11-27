# B09 施工方案 · 整改 r9 报告（闭合二审全量 r7 B01—B12，改净 O-F7-1…4）

判据＝项目最高要求五项（AGENTS.md「最高要求」，派单原文照抄）。

## 0 基线与候选指纹

| 口径 | 字节 | 行数 | SHA-256 |
|---|---:|---|---|
| 改前整文件（r7 候选，已另存 `D:/tmp/b09-r7-before.md`） | 97910 | 724 LF | `dd25b094ae9072b56ec59f28ed042140fd968e5d8f974873900edc33282e3a12` |
| 改后整文件（候选唯一交付物） | 123024 | 839 | `9994e7382058617c6b10f3d92a4f3adb2f4b0cc39dd8c43868bb77537d5fa667` |
| 改后正文（§8.2 口径，去末行、保留其前导 LF） | 122914 | 837 | `a4ed7fd66dd1885740628c428b27bee956b761523dff327317a44f58d3871c8d` |

允许写范围＝`artifacts/B09/plan.md`（候选）＋本报告；其余目录只读，未跑构建/测试/提交。记录卫生：CR=0、C0=0、BEL=0、U+FFFD=0。下文行号均指改后 `plan.md`；r7 报告行号指改前文本，每条给改前摘录对照。

## 1 十二条阻断逐条闭合

### B01 · 出处未核实（核实了作品作者，未核实该作品就是待搜图出处）

- 违反项：r7 B01（522-7、523-4/5、524-5）——回查正向判据只有平台＋落点作品号＋页面作者一致，无一步判定待搜图与该作品的关系。
- 改行号：`plan.md` L184—194（selectVerifyTarget 重写为出处声明候选）、L301—313（verify.js 新增核对①同图事实、②出处指向）、L346—355（matched 正例带 pageIdentity）、L719（§6.2 段5 断言）、L732（§6.3 段5）、L760（§6.5 段4 裁剪范围）、L807（S-22 新增）。
- 改前摘录：`可归属候选＝originalUrl 非索引链、identityKey 为 'uid:*'…`（改前 L158）；`checked && matched===true -> 'verified_original'（取 target，确定性）`（改前 L185）。
- 改后摘录：L301 `① 同图事实（B01，S-22）：contentIdentity == null -> { checked:true, matched:false, reason:'source_relation_unconfirmed' }`；L306 `② 出处指向（B01）：…sourceClaims 中存在一条与 originalUrl 解析同一作品页…`。
- 断言名：「523 相似图同图事实缺席不核实」「523 出处声明不一致不核实」「523 出处声明不可解析不核实」「523 关系成立且作者一致核实」（`tests/integration/reverse-search/runner.test.js`）＋「524 关系未核实图不进已核实组」（grouping.test.js）＋「526 关闭会话只留未决」（裁剪只含关系核实图）。
- 红例可达性：r7 B01 反例（Yande/IQDB 未核实、Sauce 给相似图、作品 A 真实、作者 Alice/123 一致）沿正常链路到 L301——yande 无命中 ⇒ contentIdentity=null ⇒ `source_relation_unconfirmed` → index_only，不停止、不归组、不裁剪；yande 命中但 source 声明指向另一作品页 ⇒ L306 `source_mismatch`。停止（L399）、分组（L732）、裁剪（L760）三处只消费带同图关系的 verified。
- 自证：2（判据单点在 verify.js，assess/state/grouping 只消费其输出；页身份＝核实端、条目身份＝声明端，非同一事实两份表示）；3（同一关系规则只有一个权威实现）；4（md5 命中是真实契约内唯一可断言同图事实，无相似度阈值类发明判定，S-22 登记依据）；5（新增三 reason 为 not_verifiable 族具名成员，不新增第二判定层）。

### B02 · 首站核实正例走不通真实适配器

- 违反项：r7 B02（522-11、523-4/5）——Yande 输出无作者 UID、IQDB 无 originalUrl，首站核实无可走真实契约的正例；跨平台不得靠换 key 命名空间猜绑。
- 改行号：L184—194（target 资格扩展＋页锚定）、L289—296（uid 缺席候选不走平台拒核分支）、L346—355（页身份产出）、L718（§6.2 段4 具名正例改走真实 Yande 契约）、L808（S-23 新增）。
- 改前摘录：`无 uid:* 候选 → target:null＋conflicts:[]（name:*/host:* 候选不参与回查核实——无 UID 身份命名空间，R2-B01）`（改前 L166—167）。
- 改后摘录：L294—295 `identity.uid 缺席候选无 uid 可绑，不走本分支——页锚定核对，平台由 originalUrl 主机映射，S-23`；L718 首站正例＝假 Yande md5 精确命中（post.source＝pixiv 作品页）＋假 Pixiv 作品页 preload 元数据 → verified。
- 断言名：「523 首站核实走真实Yande契约」（runner.test.js）＋「523 首站核实后后续来源零请求」。
- 红例可达性：md5 命中且 source＝pixiv 作品页的 Yande 响应沿真实适配器（`fetchPosts({tags:'md5:…'})`）到 L346 页锚定核实 → verified → L399 停止；三段证据（md5 命中＋source 声明＋页作者元数据）全部来自真实响应字段，无改写输出形状。uid 命名空间约束不变：条目 uid 存在时跨平台仍拒核（L719 R3-B02 反例保留）。
- 自证：2（页锚定身份在 verify.js 单点产出，S-23 登记依据与替代方案）；3（无第二核实路径）；4（页作者元数据＝「该作品作者是谁」的权威证据，非猜绑）；5（target 资格由「uid:* 候选」改为「可核出处声明候选」，一处定义、两路核实共用）。

### B03 · 接入缺口未闭合而发送路径已放行

- 违反项：r7 B03（522-10、523-6）——Sauce 无条件上传；无发送前判法；白名单无跨跳转传输约束（POST 307 场景）。
- 改行号：L29—32（httpPostForm redirect:'manual' 语义）、L165—170（SOURCE_ACCESS 发送前置）、L393—394（runner 发送前判定＋零外发落账）、L627（§4.1 policy 登记 SOURCE_ACCESS）、L707（§6.1 段10 (o)(p) 断言）、L799（S-14 枚举增 access_disabled）、L813（§8.1① 登记口径）。
- 改前摘录：`saucenao: POST https://saucenao.com/search.php，file ＋ …`（改前 L124，无条件发送、无接入判法）；`返回与 httpGet 同形状…`（改前 L28，无重定向约束）。
- 改后摘录：L165 `发送前置（B03）：policy.SOURCE_ACCESS.saucenao（冻结常量，本批登记值 false…）`；L393 `先检查 SOURCE_ACCESS[source]…false → 不调用适配器、不发任何请求，落 not_queried(reason='access_disabled')`；L29 `重定向策略＝redirect:'manual'…POST 字节（文件）绝不离开本次请求的唯一目标主机`。
- 断言名：「522 接入未闭合零外发留证」（runner.test.js）＋「522 白名单外跳转零图片字节」（`tests/integration/reverse-search/adapters.test.js`）。
- 红例可达性：SOURCE_ACCESS.saucenao=false 时任何 run 走到 L393 即落 `access_disabled`、假站 POST 计数为零；307→另一 origin 假站用例断言目标 origin 请求日志为空、attempt 落 `http_307` unavailable——两红例都不需要打真实站。
- 自证：2（接入开关是 policy 冻结常量、runner 单点消费，适配器协议与启用解耦）；3（无旁路放行路径）；4（saucenao=false 是登记缺口的如实承载，不虚构已接入；yande/iqdb=true 有接入事实依据）；5（启用动作＝翻转一个常量，不牵动其余面）。

### B04 · 核验页暂时故障被落为终态

- 违反项：r7 B04（523-6、524-5、526-4/6）——非 2xx/正文不可读一律 checked:true/page_unreachable 终态，未消费既有 failure.js 分类。
- 改行号：L314—326（verify.js 传输故障分类重写）、L719—720（§6.2 段5/段6 断言）、L670（§5 依赖行登记 B04 消费）。
- 改前摘录：`响应非 2xx 或正文不可读 -> { checked:true, matched:false, reason:'page_unreachable' }`（改前 L258—259）。
- 改后摘录：L319 `reason:'verify_temporary', outcome:<分类>`（暂时故障 checked:false → unavailable → 恢复重查）；L323—324 `http_404/http_410（确认失效页）-> … reason:'page_unreachable', outcome:<分类>`（终态留证）。
- 断言名：「523 回查暂时故障不落终态恢复重查」＋「523 确认失效页终态留证」（runner.test.js）。
- 红例可达性：r7 B04 反例（Sauce 唯一候选＋Pixiv 回查 429／正文读取超时）到 L319 → checked:false → attempt unavailable → 图 failed → 恢复重查，不再「一次故障即终局」；404/410 假站反例到 L323 落终态留证。两类留证与重查行为可区分。
- 自证：2（分类消费既有 `platform/failure.js:19—45` 同一导出，无第二套故障分类）；3（同一事实单一分类）；4（未知非 2xx 保守落暂时、不发明终态）；5（verify.js 一处分支承载两类，状态机复用既有 unavailable 重查路径，无新状态）。

### B05 · 冲突只从 UID 子集产生

- 违反项：r7 B05（522-5/7、523-5、524-5、526-6；第 1、4 项）——name/host 回落承诺冲突标记，conflicts 生产者却先过滤非 uid key。
- 改行号：L184—194（conflicts 改按互不相同出处声明产出，name/host 声明如实登记）、L425—426（state conflict 桶注释）、L719（§6.2 段5 B05 断言）、L732（§6.3 段5）、L748（§6.4 段7 冲突展示）。
- 改前摘录：`key ≥2 个互不相同 → target:null＋conflicts 填全部不同 key 候选…；无 uid:* 候选 → target:null＋conflicts:[]`（改前 L190—192）。
- 改后摘录：L189 `conflicts（B05：name/host 声明同样承载冲突事实）＝出处声明候选中互不相同 originalUrl 原文 ≥2 → 非空…uid:* 与 name:*/host:* key 都如实登记`。
- 断言名：「523 缺UID两声明判冲突」（assess.test.js）＋「524 缺UID冲突进冲突桶」（grouping.test.js）。
- 红例可达性：r7 B05 反例（两候选分别 Alice/Bob、不同 Pixiv 作品链接、均缺 member_id）→ 两互不相同声明 → conflicts 非空 → `conflict` 桶，冲突证据按 §6.3 段6 展示；「只有一个缺 UID 候选」仍走未核实出口（单一声明 → conflicts 空）。
- 自证：2（冲突判定单点在 selectVerifyTarget，state/grouping 只读）；3（一个冲突规则，不按 key 与 URL 两套并存）；4（定义处承诺与消费方对齐——不再有「承诺而无消费者」）；5（conflicts 条目形状不变，仅生产条件扩展）。

### B06 · view-artist 以请求参数代替会话分组

- 违反项：r7 B06（525-4/5/7/9）——定位判法仅拆请求 key 查全局身份仓储，未从当前会话权威结果读取所点组。
- 改行号：L534—546（view-artist 重写：请求体只收 key、只对当前会话权威分组定位、陈旧/异会话 key 404）、L746—748（§6.4 段5/6/7 断言）。
- 改前摘录：`POST /api/reverse-search/sessions/:id/view-artist { key, name, originalUrl }`＋`定位语义按 key 前缀统一分派…查询全局身份仓储`（改前 L436/L438—451）。
- 改后摘录：L534 `定位只对当前会话权威分组（B06——不从请求参数猜组）：repository.viewOf(sessionId) 的 groups 中存在 key 相等组 → 以该组权威 (platform, uid, name, originalUrl) 定位；不存在…→ 404（stale_group），不查询身份仓储`；L545 `单图候选（ImageEvidence 候选动作）不经本端点：纯前端预填`。
- 断言名：「525 陈旧或异会话组key不触发定位」（view-artist.test.js）＋「525 单图候选仅预填人工复核」（groups.spec.js）。
- 红例可达性：r7 B06 反例（轮询未刷新点旧行／异会话 UID 作参数）→ key 不在当前权威分组集 → 404，身份仓储零查询；单图候选动作发不出 view-artist（前端无该调用路径）。
- 自证：2（定位输入单点＝viewOf 权威分组，请求只带 key；组件不读兄弟内部字段）；3（一条定位路径）；4（不重复校验身份域不变量，EFFECTIVE_ACCOUNT 复用）；5（端点签名收窄，无需第二端点）。

### B07 · 关闭的侧栏与作品证据未接既有核实流程

- 违反项：r7 B07（525-5/6/7；第 1、2 项）——panelOpen 未开时 prop 无消费者；预填未接通携证人工核实。
- 改行号：L559—575（App 先 setPanelOpen(true) 再消费；prefill＝姓名检索＋通知构件展示 originalUrl 原文、不提交 /api/identify）、L645（§4.2 App 行）、L746—747（§6.4 段5/6 断言）。
- 改前摘录：`ReverseSearchPage.vue emit 'request-artist-panel' → App.vue 持 artistPanelRequest ref → 传给 ArtistPanel 新公开 prop externalRequest…`（改前 L547—549，无开侧栏步骤）；`kind='prefill' → 既有 setPanelSearch 写搜索草稿并触发既有搜索流程`（改前 L552）。
- 改后摘录：L561 `setPanelOpen(true)（store.js 既有公开 setter——侧栏关闭时先打开再消费，B07…）`；L570 `originalUrl 不提交 /api/identify（既有识别契约只反解主页形态…作品页 URL 提交将 uncertain，不伪造识别、不改 B03 契约）…经既有面板通知构件显示原文供人工比对`。
- 断言名：「525 侧栏关闭时打开并定位」＋「525 未登记证据随预填展示并走姓名检索」＋「525 作品URL不提交识别端点」（groups.spec.js）。
- 红例可达性：r7 B07 反例 1（深链进入、侧栏关闭、点已登记分组）→ App 收请求即 setPanelOpen(true) → 挂载后 watch 消费 → scrollToArtist；反例 2（未登记 Pixiv 画师）→ 预填走姓名检索、originalUrl 进通知构件，`/api/identify` 收不到作品 URL（断言请求日志），两条真实 B03 路径均可达。
- 自证：2（App 只调既有公开 setter，ArtistPanel 只暴露既有 prop/事件契约）；3（无第二识别面——作品 URL 识别契约保持原状并如实登记边界）；4（通知构件为既有共享构件，不新增第二证据面——与结果页 returnedUrls 同源同文）；5（预填语义一处定义）。

### B08 · 会话生命周期不全

- 违反项：r7 B08（526-1/4/5/6/9）——显式 close/标签页退出/进程中断三入口不齐；closedAt 与 running 选择关系不清；接管只认已关闭会话。
- 改行号：L462—468（接管契约扩展到未关闭会话：已决立即裁剪＋未决含 epoch 迁移）、L492—493（closeSession 置 closed＋closedAt）、L501—502（pendingSessions 排除 closed）、L515—516（状态枚举增 'closed'）、L549（409/关闭在途语义）、L577—580（pagehide → sendBeacon close）、L645/L654（§4.2 装配行）、L760（§6.5 段4 三入口断言）。
- 改前摘录：`接管契约…：同 folderPath 存在已关闭会话且其中有未决图时…`（改前 L378—380）；`closeSession(sessionId) -> { pruned, remaining }`（改前 L403，无 status 语义）；`rs_session.status : 'open' | 'running' | 'idle'`（改前 L423）。
- 改后摘录：L462 `接管契约…：同 folderPath 存在未关闭会话（status ≠ 'closed'…）或已关闭会话时：旧会话置 closed＋closedAt，其已决图…立即裁剪…未决图…迁移挂到新会话`；L577 `ReverseSearchPage 挂 window 'pagehide' 监听，经 navigator.sendBeacon POST …/close 尽力通知`。
- 断言名：「526 页面退出通知关闭已决裁剪」「526 未显式关闭重开接管已决裁剪与未决移交」「526 已关闭会话不再外发」（persistence.test.js）＋「526 标签页退出经pagehide通知关闭」（`tests/e2e/reverse-search/lifecycle.spec.js`）。
- 红例可达性：r7 B08 反例（关标签页无 POST close、进程重启、同文件夹重开）→ 路径③接管：A 裁剪、B 带 checkpoint 迁移、旧会话 closed；反向交错（running 中 close）→ closeSession 置 closed → pendingSessions/resumeAll 过滤不再选中 → run 落 409，不重发。
- 自证：2（生命周期判定单点在 repository+runner，前端只发通知）；3（关闭语义一处定义，closed 状态单点）；4（closed 状态是被验收义务要求的生命周期成员，非预置分支）；5（接管扩展复用既有迁移事务，不另写第二套迁移）。

### B09 · 指纹未约束实际发送/展示的字节

- 违反项：r7 B09（522-5/7、524-6、526-6/8/9；第 1、5 项）——指纹与上传字节来源未约定同源，raw 端点只承诺读当前字节。
- 改行号：L63—64（scan：bytes/md5/sha256 同一次读盘同一 buffer）、L383—389（runner 上传字节＝步骤 1 同一 buffer＋contentIdentity 派生单点）、L528—531（raw 端点按指纹读取边界、不一致 409 不返回字节）、L733（§6.3 段6）、L765（§6.5 段9 时序断言）、L642（迁移登记 `rs_image.epoch` 在途守卫列）。
- 改前摘录：`images: [{ relPath, absPath, bytes, mtimeMs, md5, sha256 }],`（改前 L50，无同源约定）；`GET /api/reverse-search/images/:id/file -> 原始字节（raw，只读）`（改前 L435）。
- 改后摘录：L63 `bytes/md5/sha256/mtimeMs 产自同一次读盘（同一 buffer）：指纹与来源上传消费同一份内容`；L528 `原始字节（raw，只读；按指纹读取边界——读盘后 sha256 比对 fingerprintOf，一致才返回；不一致 → 409 content_changed、不返回任何字节`。
- 断言名：「526 来源间换图上传仍为检查时字节」＋「526 换图后raw端点409不展示新字节」（persistence.test.js）＋「524 证据字节与指纹同源」（groups.spec.js）。
- 红例可达性：r7 B09 反例（A 指纹落库后、IQDB 限流等待期把路径 p 换成同大小同 mtime 的 B）→ iqdb/sauce 仍发送 buffer A（假站收到的字节 md5==指纹 md5）；展示走 raw 读盘比对 → sha256 ≠ 指纹 → 409，B 不会被当作 A 的缩略图；下次恢复 L374 重算捕获变更。
- 自证：2（读取单点＝scan.js 一次读盘；消费方 runner/raw 均只依赖指纹边界，不重读路径第二套）；3（无「重算一套、上传另一套」的并存）；4（409 边界是被验收义务要求的同一性保证，非预置校验——上层无其他保证）；5（raw 端点一处加边界，不改上传链）。

### B10 · Retry-After 换算两份

- 违反项：r7 B10（第 3、5 项）——新 `retryAfterMs` 自称唯一权威，probe-plan.js:74—80 旧换算仍在用。
- 改行号：L34—40（§2.1 换算实现＝probe-plan 算法原样迁入）、L635—636（§4.2 增 probe-plan 删本体／probe-runner 改 import 两行）、L787（S-02 登记迁移例外）。
- 改前摘录：`新增第二个纯函数导出（Retry-After 单点换算权威…）消费方＝RS 三适配器`（改前 L30—33，未动旧实现）；§4.2 http-get 行称「唯一换算权威」而 probe-plan 未列（改前 L525）。
- 改后摘录：L38—40 `实现＝既有 account-health/probe-plan.js:74—80 算法原样迁入本文件（单一权威；probe-plan.js 删除 parseRetryAfterMs 本体、probe-runner.js 改 import 本导出并保留其业务默认 `?? 0`——两个在用入口（探活/B09 来源）追到同一转换`。
- 断言名：「522 Retry-After日期形式不早于T」（§6.1 段10(h)，RS 入口）＋探活既有用例（`tests/unit/account-health/*`）随 import 路径更新——两入口同一转换由符号引用＋同值行为断言共同承载（单一实现下自动成立）。
- 红例可达性：任一入口头值规则单独改动 → 不可能（旧本体已删除，只有一份实现可改）；白名单/引用断言保证 probe-runner 不再 import probe-plan 的换算。
- 自证：2（探活缺席默认 `?? 0` 留在探活入口、RS 侧 null 直通——业务默认与换算分离）；3（旧实现删除而非并存，无兼容层）；4（删除本体不影响其余探活导出）；5（迁移一处、调用方改 import 一处）。

### B11 · 出网 gate 白名单与符号断言缺落点

- 违反项：r7 B11（522-10；第 1、2 项）——既有 egress-whitelist 测试不含 B09 四行、只查路径不查符号。
- 改行号：L637（§4.2 egress 测试增量行：四行名单＋符号集断言）、L774（§6.6 gate 行改写）。
- 改前摘录：§4.2 无该测试行；`该测试按路径扫描全部 http-get.js 导入方，与 §2.4 通道统一路线…逐行一致`（改前 L662）。
- 改后摘录：L637 `` `EGRESS_WHITELIST` 增 B09 四行；新增符号断言：四行各自对 http-get.js 的 import 符号集恰为登记集…——额外、缺席、符号变更、白名单行删除均红（B11）``。
- 断言名：符号断言落在 `tests/unit/platform/egress-whitelist.test.js`（§4.2 行列明四行符号集：yande-md5={retryAfterMs}、iqdb={httpPostForm,retryAfterMs}、saucenao={httpPostForm,retryAfterMs}、verify={httpGet}）。
- 红例可达性：删 verify.js 的 import → 符号断言「缺席」红；改导入另一通道符号 → 「符号变更」红；只加路径不登记 → 路径断言红；登记后多余第五行 → 「额外」红。
- 自证：2（gate 是既有测试文件的增量职责，判定集单点在 §6.6）；3（名单与符号集一处登记）；4（断言只覆盖真实存在的四行）；5（不新建第二 gate 文件）。

### B12 · 重新核验资格与在途时序

- 违反项：r7 B12（526-4/6/9）——idle 完成态被 409 拒绝与资格规则矛盾；running 在途 reverify 后旧结果覆盖新检查点。
- 改行号：L469—471（saveAttempt epoch 守卫）、L487—488（resetAttempts epoch+1）、L494—497（reverify 资格＝status≠'closed'＋epoch+1）、L549（409 条件改 closed）、L765（§6.5 段9 断言）。
- 改前摘录：`仅 open/running 会话内的图可调用，否则 404/409`（改前 L405—406）；`409（会话已关闭再 run／reverify 作用于已关闭会话的图）`（改前 L454）。
- 改后摘录：L496 `仅 status ≠ 'closed' 会话（open/running/idle 均可——idle 完成态与 409 条件一致，B12）内的图可调用`；L470 `epoch 守卫（B12 在途竞态）：仅当 epoch == rs_image 当前值时写入，否则丢弃——在途 reverify/内容变更后，旧代响应不落账、不覆盖新纪元`。
- 断言名：「526 idle完成态可重核」「526 在途reverify旧结果不落账」「526 重核下次运行从首站开始」（persistence.test.js）。
- 红例可达性：r7 B12 反例 1（idle 完成态点重核）→ L496 放行、重查，409 消失；反例 2（source 在途时 reverify）→ epoch+1 → 旧响应落账被守卫丢弃 → 下次运行无行、从首站开始，旧 verified 不复活。
- 自证：2（守卫单点在 repository.saveAttempt，runner 只带值）；3（无第二纪元实现）；4（epoch 只服务在途竞态这一真实入口）；5（改资历规则＋一个列，不牵动 checkpoint 形状）。

## 2 观察项改净

- **O-F7-1（返回形状）**：L99—100 统一返回面加「无 ok 字段」注记；L138/L147 删 iqdb/saucenao 真空示例的 `ok:true`；L119 fetchPosts 三态标注为「B02 既有提供方契约形状，含 ok——非本域统一返回面」。只留一种形状：统一返回面无 ok，ok 只属提供方契约。
- **O-F7-2（大小余量）**：L647 ArtistPanel 行登记增量体积预算（新增 prop/watch/通知行 ≤600 B，现 18,840 B 余量 1,160 B）与拆分边界（超限拆 `external-request.js` 纯函数、注入 scrollToArtist/setPanelSearch/通知 setter）——预拆登记，不事后压缩。
- **O-F7-3（扩展说明）**：L821 ⑤ 改为「新增来源＝adapters/*.js＋SOURCE_ORDER 一行＋sources.js 组合工厂注册一行＋出网白名单登记一行」，与 L61—84 组合工厂、L774 出网登记口径一致。
- **O-F7-4（假站接线）**：L78—84 三工厂增 `origin` 参数（默认 policy 冻结常量、测试注入假站——B02 `createMoebooruClient({origin})` 同款，origin 是数据配置不是通道函数）；L134/L145 固定地址改 `{origin}`；L707(p) 跨域 307 用例接线＝两假站、断言目标 origin 零请求零字节；真实 socket/真实 fetch 行为保留。§7 S-02/L787 同步。

## 3 五项总表态

1. **功能完整：成立。** B01—B12 逐条闭合且各有具名断言与红例可达路径（§1）；五条 seq 48 段落点不变，新增断言不减少既有覆盖；缺仍如实登记（S-01 假站口径、Sauce 凭据缺口——现在带 SOURCE_ACCESS=false 发送前置）。
2. **模块化：成立。** 关系核对单点在 verify.js、冲突单点在 selectVerifyTarget、纪元守卫单点在 repository.saveAttempt、换算单点在 P/HTTP；组件交接走公开 prop/事件与 store 公开 setter；状态持有者未新增（epoch 为 rs_image 列，归属 RS/REPO 四表既有持有者）。
3. **禁止补丁套补丁：成立。** Retry-After 旧本体删除、两入口同一转换；指纹与上传同一读取事实；无覆写/旁路/兼容层；改动均落回既有职责文件。
4. **禁止给不存在的东西加判定、校验：成立。** name/host 冲突职责与消费方对齐；同图判据只用真实契约事实（S-22）；view-artist 只对权威分组定位；closed 状态与 raw 409 均为验收义务要求的生命周期/同一性成员，无预置分支。
5. **必须留下良好的修改空间：成立。** 新增来源四处同步口径已改净（O-F7-3）；ArtistPanel 预拆边界登记（O-F7-2）；endpoint 签名收窄、verify 输入扩参均为局部改动；同一事实（指纹、换算、身份、冲突）各保留单一表示。

## 4 报告指纹口径

计量对象＝本文件去掉末行 `REMEDIATION_B09_R9:` 之后的内容（保留末行前导 LF）。复现命令（PowerShell，UTF-8）：

```powershell
$p='artifacts/B09/plan-remediation-r9.md'
$t=[regex]::Replace([System.IO.File]::ReadAllText($p),'(?ms)\r?\nREMEDIATION_B09_R9: DONE .*$',"`n")
$b=[Text.Encoding]::UTF8.GetByteCount($t)
$l=($t -split "`n").Count - 1
$s=[BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes($t))).Replace('-','').ToLower()
"bytes=$b lines=$l sha256=$s"
```

REMEDIATION_B09_R9: DONE bytes=25951 lines=164 sha256=0d5113872324d5a4a714aa3a9c86f8a73648a491a4a009ae267ad3fff92fe801
