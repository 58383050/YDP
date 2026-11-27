# B09 施工方案 · 整改 r10

核查对象＝整改 r10 候选 `artifacts/B09/plan.md`（唯一交付物；基线快照 `D:/tmp/b09-r7inc-before.md`）。判据＝项目最高要求（五项原文照抄）。本报告对二审增量 r7 的九条阻断（§2）、§I1「应改未改」表、§I2/§I3 反例与消费端缺口、§I4 结构面回收逐项闭合；B03/B10/B11（r7 已 PASS）未触碰。

## 1 候选与基线

| 口径 | 字节 | 行数 | SHA-256 |
|---|---:|---:|---|
| 基线（r7 增量候选＝快照） | 123024 | 838 LF | `9994e7382058617c6b10f3d92a4f3adb2f4b0cc39dd8c43868bb77537d5fa667` |
| r10 整文件 | 144031 | 913 LF | `eed9321f632b394b3dac5ca70a42259de0a5689c6a115e1ed8f37e0a059c6b1d` |
| r10 正文，去末行及其前导 LF | 143920 | 912 行 | `de92c1cddbc4a135b969dc55fd26512c3fa176a75aa514b53cdcd8e3a13c4c99` |
| r10 自指，保留末行前导 LF | 143921 | 912 LF | `6ca3f32af73b5de60ca780092fb7ed9ba1c339a82ec1175b8d4d4ddf8243c663` |

末行自指值与候选 L913 `PLAN_B09:` 行逐字段相等（§8.2 官方命令复跑确认）；整文件哈希即报告末行登记值。

## 2 B01—B12 逐条

### B01 · 已落

- **违反项**（r7 §2 B01）：`confirmed:true` 无读者；适配器把同一字段（post.source）同时作为 `target.originalUrl` 与 `sourceClaims`，verify.js ②「声明与被核 URL 同源自比」必过——唯一 md5 帖的 post.source 误填他者有效作品页即可假通过、归组、裁剪。
- **改行号**：L106—109（候选形状增 `sourcePostId`）；L133—138（yande 映射附帖标识）；L194—199（selectVerifyTarget 等价关系改作品身份解析）；L269—281（verify.js 签名增 `source`/`contentIdentity` 语义）；L321—334（② 重构为独立佐证）；L414—419（contentIdentity 派生重构、`confirmed` 删除）；L779（§6.1 段7 断言同步）；L793—794（§6.2 段4/段5 断言同步）；L882（S-22 重写）；L889（§8.1①）。
- **改前/改后摘录**：改前 L413「⇒ { confirmed:true, sourceClaims: 该行全部候选 originalUrl 去重非空原文 }」、L323「yande 候选的声明即其自身 originalUrl……天然通过」→ 改后 L414—419「⇒ { claims: 候选按 sourcePostId 分组后每帖一条非空 originalUrl 原文（……每帖恰一个独立观察位）……无无读者字段（B01）」、L321—324「② 出处独立佐证（B01 重构——删除「声明与被核 URL 同源自比」）……门槛＝source==='yande' 时 ≥2（被核候选自身所在帖占其一，须另有独立帖同指——单一转载帖的声明不可核实，522-7……）」。
- **设计**：字节事实＝Yande md5 精确命中（每帖逐字节同图，contentIdentity≠null ⟺ 命中）；声明观察位＝每帖一条（按 `sourcePostId` 分组，同帖多 tag 不重复计数）；被核作品身份须由 ≥2 独立观察位同指（yande 候选含自身所在帖、须另有独立帖；iqdb/sauce 候选任一 md5 帖同指即成对）；同指为零→`source_mismatch`、不足门槛→`source_claim_unsupported`、声明不可解析→`source_claim_missing`、无命中→`source_relation_unconfirmed`。`confirmed` 删除（无无读者字段）。
- **断言名**：「522 候选携带sourcePostId按帖分组」＋「523 首站核实走真实Yande契约」（两帖同指正例）＋「523 单一转载声明无独立佐证不核实」＋「523 出处声明不可解析不核实」＋「523 出处声明不一致不核实」。
- **红例可达性**：r7 原反例（唯一 md5 帖、post.source 误填他者有效作品页、页锚定＋作者核对全可过）在首站走 `source_claim_unsupported`→index_only→继续查 iqdb（index_only）→saucenao（access_disabled）→终态 unverified——不核实、不停止、不归组、关闭后不裁剪；正例（两帖同指）沿真实适配器契约（假 Yande＋origins 注入假 Pixiv、真实 socket）可达 `verified_original`。
- **五项自证**：同图事实与声明观察位各有唯一派生点（runner/verify.js 消费，第 2 项）；佐证判据替代被删的自比分支、无第二判法（第 3 项）；新理由均有具名消费与断言、无无读者字段（第 4 项）；声明观察位与作品等价关系各单点（第 5 项）。

### B02 · 已落

- **违反项**（r7 §2 B02）：首站核实路径下一跳无假 Pixiv 接线（WORK_PAGE_FORMS 硬编码 `www.pixiv.net`，本地输入被 `not_verifiable_platform` 拒）；L332/L345/L355/L622 无条件双字段比较使「Yande tag 有名无 UID、页锚定可产页身份」的同一输入仍拒核。
- **改行号**：L269—274（工厂签名 `createCandidateVerifier({ origins } = {})`，origins＝数据配置）；L285—286（pixiv 登记值改 origin 注入语义）；L353—356（落点绑定作者判据改条件式）；L368—371（作者分支改条件式＋结构错误分支）；L381—384（归属核对条件式）；L695（§4.1 verify.js 行）；L714（§4.2 main 行生产零参）；L745（§5 WORK_PAGE_FORMS origins 行）；L793（段4 正例接线）；L880（S-20 同步）。
- **改前/改后摘录**：改前 L261「createCandidateVerifier() -> 实例 { verifyCandidate({ originalUrl, identity, contentIdentity }) }」、L273「pixiv : host www.pixiv.net」→ 改后 L269「createCandidateVerifier({ origins } = {}) -> 实例 { verifyCandidate({ source, originalUrl, identity, contentIdentity }) }」、L285「pixiv : origin＝WORK_PAGE_FORMS 登记值（生产 https://www.pixiv.net；测试经工厂 origins 注入本地假站……）」。
- **断言名**：「523 首站核实走真实Yande契约」（origins 注入、真实 socket）＋既有「523 作者元数据命中核实」/「523 同名非作者区链接不核实」/「523 跨平台身份证据不核实」（条件双字段下语义不变）。
- **红例可达性**：假 Yande（`createMoebooruClient({ origin })`）返回两帖同指假 Pixiv（origin 注入后平台识别按同源比较通过、`/artworks/{id}` 形态通过）→ 页锚定核实产出页身份（uid 缺席不比对）→ `verified_original`→停；uid 缺席候选不再被无条件双字段比较拒核。
- **五项自证**：origins 为数据注入、通道函数仍唯一 import（第 2/3 项）；不登记未支持平台的第二判据（第 4 项）；作者判据单点（条件式唯一表述，第 5 项）。

### B03 · 不适用

r7 已 PASS（接入前置 L418—419、307 manual L29—32、(o)/(p) 断言 L782），本轮未触碰该面；段10(n) 仅按 B12/B08 新落账语义改写措辞（同代落账＋裁剪行无处可写），接入判定与 307 证据不变。

### B04 · 已落

- **违反项**（r7 §2 B04）：可读 2xx 带 `requires_login` 头不进分类入口，跌到 author_block_missing 终态被恢复跳过；正文结构错误（preload 解析失败）与确认失效（404/410）同落终态、恢复断言混淆。
- **改行号**：L295—297（缺席语义改 read_failed→verify_temporary）；L336—347（分类前置：先 outcomeFromResponse 统一映射——可读 2xx 也在映射内——再分流 404/410→page_unreachable、其余非 ok→verify_temporary）；L368—371（作者区块结构缺失→verify_temporary/read_failed；author_not_attributed 仅 uid 存在时比对）；L795（§6.2 段6 三类分离断言）；L740（§5 映射行注记）；L889（§8.1①）。
- **改前/改后摘录**：改前 L294「缺席语义＝meta 标签缺失 / content 不可解析 / illust 条目缺失 / 字段缺失 → author_block_missing」、L327「响应非 2xx 或正文不可读……」→ 改后 L295—297「缺席语义（B04：正文结构错误与确认失效分开）＝……→ 通道 outcome 'read_failed' → verify_temporary（checked:false，恢复重查）——不落终态」、L336—337「响应分类（B04：先经 outcomeFromResponse 统一映射——可读 2xx 也在映射内，requires_login 头不漏；再按映射值分流，不复制映射实现）」。
- **断言名**：「523 回查暂时故障不落终态恢复重查」＋「523 可读2xx授权响应进分类入口恢复重查」＋「523 正文结构错误恢复重查」＋「523 确认失效页终态留证」（三类分离）。
- **红例可达性**：回查得可读 200＋`x-requires-login:1`（http-get.js:107 既有采集）→ 映射 `requires_login`（failure.js:40 既有）→ verify_temporary→恢复重查，不再落 author_block_missing 终态；可读 200＋preload JSON 解析失败→read_failed→verify_temporary 恢复重查；404/410 仍终态跳过。
- **五项自证**：映射消费单点（不复制实现，第 2/3 项）；reason 与断言一一对应（第 4 项）；author_block_missing 删除、理由词汇收敛（第 5 项）。

### B05 · 已落

- **违反项**（r7 §2 B05）：conflicts 以 originalUrl 原文计数，同一 `/artworks/900001` 无查询串/带查询串两声明被误判互不相同→target:null→冲突桶；原真实适配器→runner 的覆盖说明挂在不可达链（sauce 接入未闭合，runner 不发 sauce）。
- **改行号**：L194—199（selectVerifyTarget 等价关系单点）；L794（段5 冲突语义＋「同一作品不同原文不判冲突」断言）；L807（§6.3 段5 组语义同步）；L880（S-20 邻注）；L882（S-22 等价关系单点）；L893（§8.1③）。
- **改前/改后摘录**：改前 L194「conflicts……＝出处声明候选中互不相同 originalUrl 原文 ≥2 → 非空」→ 改后 L194—196「作品身份等价关系（B05 单一实现）＝WORK_PAGE_FORMS 形态规则解析（平台＋作品号双向相等）——与 verify.js 步骤②、落点绑定消费同一解析器；原文串不参与「作品是否相同」的判定……同一作品身份的多声明原文/多候选……不互判冲突——原文不是作品身份（B05）」。
- **断言名**：「523 缺UID两声明判冲突」（不同作品仍冲突）＋「523 同一作品两种原文写法不互判冲突（真实适配器形状直喂 selectVerifyTarget/assess——Sauce 接入未闭合，runner 级不可达，本例以纯函数层为载体，B05）」。
- **红例可达性**：两条合法 SauceNAO 形状结果（同作品 900001 两种原文）直喂 selectVerifyTarget→同一作品身份→不冲突、target 正常产出；不可达链覆盖说明替换为纯函数层载体，断言可运行。
- **五项自证**：等价关系一个解析器三处消费（第 2/3 项）；冲突桶消费既有判定（第 4 项）；原文仅留证不作身份（第 5 项）。

### B06 · 已落

- **违反项**（r7 §2 B06）：`view-artist` 读取 `repository.viewOf()` 不存在的 `groups`（L485 公开返回只有 `{ session, images }`）；L440 组形状无 L535/L541 所需 `originalUrl`；L795 旧 name/host 前缀分派与权威组入口并存。
- **改行号**：L529—531（viewOf 注记：组读面由 RS/ROUTES 经 RS/GROUP 组合）；L578—579（GET 端点组合注记）；L589—604（view-artist 重写：无前缀分派、字段全取组、name/host 不预填）；L607（错误语义）；L699/701（§4.1 repository/routes 行）；L820—822（§6.4 段5/段6 断言）；L870（S-10 重写）；L891/893/897（§8.1②③⑤）。
- **改前/改后摘录**：改前 L584「定位只对当前会话权威分组……repository.viewOf(sessionId) 的 groups 中存在 key 相等组」、L795「'uid:*'→……；'name:*'/'host:*'→不查绑定、直接预填」→ 改后 L589—592「定位只对当前会话权威分组（B06——不从请求参数猜组、无前缀分派）：RS/ROUTES 先经 RS/GROUP 组合 repository.viewOf(sessionId).images 得权威 groups……key 与组 key 相等才定位」、L870「name/host key 不进本端点（权威组恒 'uid:*'……不为不可能输入预填……）」。
- **设计**：组形状增 `originalUrl`（来源＝该组已核实候选的 originalUrl，经 assessSourceResult 派生——L440/L807）；viewOf 不重复表示分组（单一组合实现）；panelPrefill 两字段取组字段；r7 反例（结果页残留 name key：前端预填、后端 404 两行为并存）经删除前缀分派闭合。
- **断言名**：「525 既有画师按稳定身份定位」＋「525 陈旧或异会话组key不触发定位」＋「525 name/host key不触发定位（权威组不存在该key）」＋「524 组携带已核实originalUrl」＋「524 端点清单穷举」。
- **红例可达性**：POST view-artist with name/host key→不在当前权威分组集→404 stale_group、不查身份仓储、不预填；合法 uid 组点击→0/1/≥2 三态经 `listEffectiveAccountsByPlatformUid` 既有只读面。
- **五项自证**：组读面单一来源、消费只认公开返回（第 2 项）；无旁路（第 3 项）；不为不可能输入预填（第 4 项）；分组不双表示（第 5 项）。

### B07 · 已落

- **违反项**（r7 §2 B07）：开面板与写入同轮渲染时子件带非空初值、prop watch 不触发——首条请求无消费；成功回执无具名接收方（L645/L647 只登记失败事件）；`setPanelSearch` 只写草稿、无检索消费者——已开面板/单图候选动作预填不变字不查。
- **改行号**：L623—634（§2.12 交接契约重写：immediate watch、`external-request-handled` 统一回执、prefill 走既有 applySearch）；L639—643（生命周期段注记接管兜底不变）；L718（App.vue 行：handled 具名接收）；L720（ArtistPanel.vue 行：immediate watch＋回执事件）；L822（§6.4 段6 断言）；L891（§8.1②）。
- **改前/改后摘录**：改前 L615「ArtistPanel watch 该 prop（挂载后恰消费一次，消费后经事件回执清空 ref）」、L619「kind='prefill' → 既有 setPanelSearch(name) 写搜索草稿并触发既有姓名检索流程」→ 改后 L623—624「ArtistPanel 以 immediate watch 消费该 prop（挂载即消费非空初值——开面板与写入同轮渲染时子件创建已带初值，B07；后续变更消费一次；每次消费后 emit 'external-request-handled'）」、L627—629「kind='prefill' → 既有 setPanelSearch(name) 写搜索草稿＋既有 applySearch(name) 直接触发既有姓名检索（B07——setPanelSearch 无检索消费者，检索执行走既有方法单点，ArtistPanel.vue:309）」、L634「App.vue 监听 'external-request-handled'（成功/失败统一回执的具名接收方——B07：收到即清空 artistPanelRequest ref……）」。
- **断言名**：「525 未登记只预填不建档」＋「525 未登记证据随预填展示并走姓名检索」＋「525 预填触发姓名检索（已开面板）」＋「525 外部请求回执清空」＋「525 作品URL不提交识别端点」（既有契约不变）。
- **红例可达性**：侧栏已开、当前草稿为别的查询→`externalRequest={kind:'prefill'}` 到达→watch 触发→setPanelSearch＋applySearch→新姓名查询发出、列表刷新；关闭态→App 先 `setPanelOpen(true)`→子件挂载即消费非空初值→同链路；消费后 handled→App 清空 ref。
- **五项自证**：回执生产/接收具名对接（第 2 项）；检索执行单点复用既有方法（第 3 项）；不新增端点/事件类（第 4 项）；B03 交接契约原文不变（第 5 项）。

### B08 · 已落

- **违反项**（r7 §2 B08）：hash 路由离开不卸载文档、pagehide 不发生，会话遗留；beacon 丢失＋重启不重开→idle 会话已决结果长期留表；限流等待结束到发送之间无关闭检查→对已关闭会话发一次新请求；来源响应处理后、下一来源前无关闭出口。
- **改行号**：L639—643（§2.12 生命周期：pagehide＋beforeDestroy 双路通知＋清扫兜底）；L503—505（接管契约：关闭复用 closeSession 同一事务路径、迁移不改 epoch）；L538—541（`closeStaleSessions` 启动清扫）；L542—545（closeSession 注记复用关系）；L569—570（§2.10 closed 进入路径）；L425—426（等待截止后、发送前停机检查）；L444—445（来源推进前停机检查）；L607（错误语义段：两处边界）；L714（main 行先清扫后 resumeAll）；L835（§6.5 段4 断言）；L840（段9 权威指针）。
- **改前/改后摘录**：改前 L627—629「挂 window 'pagehide' 监听……通知丢失时由 createSession 同文件夹接管契约兜底」、L420「发请求前先检查 blockedUntil/minInterval……未到期先等待」→ 改后 L639—643「挂 window 'pagehide' 监听……组件销毁（hash 路由离开——main.js:51—55/70—72 只换组件不卸载文档、pagehide 不触发，既有事实）同样经 sendBeacon 尽力通知 close（beforeDestroy 钩子——B08 路由离开边界）；两路通知丢失且未重开时由启动清扫（§2.9 closeStaleSessions）兜底」、L425—426「等待截止后、发送前：会话状态检查（repository.getSession(sessionId).status==='closed' → 中止本图剩余来源，零新请求——B08 等待结束到发送之间的停机边界……）」。
- **断言名**：「526 页面退出通知关闭已决裁剪」＋「526 路由离开组件销毁通知关闭」＋「526 beacon丢失重启清扫已决裁剪未决保留」＋「526 未显式关闭重开接管已决裁剪与未决移交」＋「526 关闭在途等待截止后零新请求」＋「526 响应处理后关闭不推进下一来源」＋「526 已关闭会话不再外发」。
- **红例可达性**：IQDB 限流等待期间显式 close→等待截止后发送前检查命中→零请求；hash 路由回首页→beforeDestroy→sendBeacon close；beacon 丢失→重启→closeStaleSessions 关闭 open/idle 遗留会话（已决裁剪、未决行保留）→重开接管续查。
- **五项自证**：关闭事务路径单点（三入口复用，第 2/3 项）；清扫幂等、无新选项（第 4 项）；生命周期一处描述（第 5 项）。

### B09 · 已落

- **违反项**（r7 §2 B09）：L549 总错误表把 raw 内容变更列为 400，与 L528—531/L733/L765 的 409 冲突；L765 承诺「iqdb/sauce 上传字节仍为 A」而 SOURCE_ACCESS.saucenao=false 下 runner 拦在适配器之前——Sauce 时序无可运行验收且与接入判法冲突。
- **改行号**：L607（错误语义：400 残句删除、raw 恒 409）；L840（§6.5 段9 重写：iqdb runner 级＋sauce 适配器级、单写口径、409 单点）；L782（段10(n) 落账语义同步）；L893/895（§8.1③⑤）。
- **改前/改后摘录**：改前 L599「400（路径非法/非目录/字段缺失/raw 内容变更）……」→ 改后 L607「400（路径非法/非目录/字段缺失）、404（……）、409（……；raw 内容变更恒 409 content_changed——§2.11 GET file，B09：总表无 400 残句）」；改前 L840「iqdb/sauce 上传字节仍为 A（指纹与上传同源 buffer——假站收到的 md5==指纹 md5）」→ 改后 L840「iqdb 上传字节仍为 A（……runner 级断言）；sauce 同一 buffer 契约以适配器级断言承载（`SOURCE_ACCESS.saucenao=false` 生产态下 runner 不发 sauce——接入判定与上传时序断言不冲突，B09/B03）」。
- **断言名**：「526 来源间换图上传仍为检查时字节（iqdb runner级）」＋「526 sauce适配器同buffer契约」＋「526 换图后raw端点409不展示新字节」。
- **红例可达性**：换图时序例（yande 完成后磁盘替换同长度同 mtime 内容 B）→iqdb 假站收到的表单字节 md5==指纹 md5（buffer A）→raw 读盘 sha256≠指纹→409 零字节；400 残句不再可达（总表与端点契约单值）。
- **五项自证**：raw 错误码单点表示（第 2/3 项）；Sauce 断言不要求生产发请求、无虚构接入（第 4 项）；buffer 事实仍单点（第 5 项）。

### B10 · 不适用

r7 已 PASS（换算迁移 §4.2 L705—707、S-02 例外 L862），本轮未触碰该面。

### B11 · 不适用

r7 已 PASS（四行符号断言 §4.2 L707、§6.6 gate L849），本轮未触碰该面；另按 O-R7-01 把 L85 合并列举拆为逐行明示（「httpPostForm 由 iqdb/saucenao 顶层 import、retryAfterMs 由三适配器顶层 import、httpGet 由 verify.js」），与 L93/L849 逐行集合一致，非符号面改动。

### B12 · 已落

- **违反项**（r7 §2 B12）：epoch 守卫只挡当前迟到写——旧 run 的 `saveAttempt` 返回 void、继续算 insufficient 进入 IQDB 且各来源发送前重读 epoch（读到 e+1），旧 run 的后站终态写进新代；verified 返回分支缺「保存成功才写停查行」约束；resetAttempts 自带 +1 与 reverify 的「＋epoch+1」构成双写。
- **改行号**：L436—439（开图一次读 epoch、整图恒用、不在发送前重读）；L440—443（saveAttempt 返回 `{ accepted }`、false 即中止剩余来源）；L444—449（推进前检查＋verdict 停查行 gated by accepted）；L508—512（saveAttempt 签名＋守卫语义）；L513—514（`imageEpoch` 唯一读点）；L534—536（resetAttempts 唯一代次自增写者）；L546—547（reverify 单写口径）；L503—505（迁移不改 epoch、迟到结果守卫约束）；L664（§3.1a epoch 行）；L840（段9 断言）。
- **改前/改后摘录**：改前 L430「附发送前读取的该图当前 epoch」、L435「verdict==='verified_original' → 立即写其余来源 not_queried」→ 改后 L436—439「附本图本次 run 开图时经 repository.imageEpoch(imageId) 读取的 epoch——整图 run 恒用同一值，不在各来源发送前重读（B12：旧 run 不得借重读采纳新代）」、L441—443「saveAttempt 返回 { accepted }：accepted=false（……）→ 本图剩余来源全部中止——不写停查行、不发任何新请求、本地 verdict 不消费」、L446—449「verdict==='verified_original' 且本次 checkpoint 落账 accepted=true → 立即写其余来源……（落账被拒则同样中止，停查行不写，B12）」。
- **断言名**：「526 在途reverify旧结果不落账」＋「526 在途旧run不推进下一站」＋「526 重核单次代次跃迁」＋「526 重核下次运行从首站开始」。
- **红例可达性**：Yande 以 epoch e 在途→reverify（resetAttempts 单次 +1→e+1 并清空行）→Yande 无命中返回→saveAttempt(epoch=e) 被守卫拒绝（accepted=false）→旧 run 中止、不进 IQDB、不写停查行；下次运行从首站重查、新代检查点不被旧结果覆盖。
- **五项自证**：epoch 读写面单点（写者 resetAttempts、读者守卫＋imageEpoch，第 2/3 项）；无双写（第 3 项）；守卫语义按 §3.1a 登记（第 4 项）；代次口径一处（第 5 项）。

## 3 §I1「应改未改」表逐行

| 项 | r7 应改未改处 | r10 处置 |
|---|---|---|
| B01 | 首站声明与被核 URL 同源，未建独立核对边界 | 已落（§2 B01——佐证边界＋confirmed 删除） |
| B02 | L261/L641 无假 Pixiv 接线；L332/L345/L355、L622 残留无条件双字段比较 | 已落（§2 B02——origins 注入＋条件式；残留判据删除） |
| B03 | 本轮关闭接入和 307 两项无遗漏 | 不适用（r7 PASS，未触碰；(n) 措辞按新落账语义同步） |
| B04 | 可读 2xx `requires_login` 未进分类入口；正文结构错误与确认失效恢复断言混淆 | 已落（§2 B04——分类前置＋三类分离断言） |
| B05 | URL 原文计数未对齐作品等价关系；不可达链覆盖说明未替换 | 已落（§2 B05——身份等价单点＋纯函数层载体） |
| B06 | L485/L440 返回字段未对齐；L795 旧前缀分派 | 已落（§2 B06——组读面组合＋S-10 重写） |
| B07 | 开面板首条请求、成功回执、已开面板触发检索消费未写齐 | 已落（§2 B07——immediate watch＋handled＋applySearch） |
| B08 | 组件退出/丢通知清理与等待结束到发送停机边界未写齐 | 已落（§2 B08——双路通知＋清扫＋两处边界） |
| B09 | L549 400 残句；L765 Sauce 时序无启用接线 | 已落（§2 B09——409 单点＋适配器级载体） |
| B10 | 换算删除、导入与消费落点 | 不适用（r7 PASS，未触碰） |
| B11 | 四路径与符号面 assert 落点；L85 简写见观察 | 不适用（r7 PASS；L85 简写已按 O-R7-01 拆行明示） |
| B12 | L408—410 结果消费与推进未同步；重置自增双写 | 已落（§2 B12——accepted 中止＋单写口径） |

## 4 §I4 结构面同步登记

| 项 | §3 状态持有者表 | §4 职责列 | §5 依赖顺序 |
|---|---|---|---|
| 公开签名 L269（verify.js 工厂 origins/source）、L592（view-artist 无前缀分派语义） | §3.3 L680（verify.js 工厂不持状态、origins 为数据配置；RS/ROUTES 无状态） | L695（verify.js 行）、L701（routes 行） | L745（WORK_PAGE_FORMS origins 行） |
| checkpoint 守卫（L508—512） | §3.1a L666（守卫行：随写入执行、runner 经 accepted 消费） | L699（repository 行） | L745 同上（守卫属仓储语义，数据依赖不新增） |
| `rs_image.epoch`（L513/L534、迁移 L716） | §3.1a L664（定义处/唯一写者/读者/缺席语义） | L699（repository 行——单写者与唯一读点） | §4.2 迁移行 L716（建列） |
| `closed` 状态（L568—570） | §3.1a L665（进入路径/读者/缺席语义） | L699（repository 行——关闭事务路径单点） | §4.2 迁移行 L716（四表） |
| 两条核对判据（S-22/S-23，L882/L883） | §3.3 L680（contentIdentity 为逐图实参非模块状态） | L695（verify.js 行——S-22/S-23 实现归属点） | L744（contentIdentity.claims 提供方行） |

每个新增状态值四要素：`rs_image.epoch`＝定义处 0NN 迁移列默认 0／唯一写者 resetAttempts（单次 +1，内容变更与 reverify 都经它）／读者 saveAttempt 守卫＋imageEpoch／无缺席态；`closed`＝定义处 0NN 迁移＋§2.10／唯一写者关闭事务路径（closeSession 本体，接管与清扫复用）／读者 pendingSessions、resumeAll、reverify 资格、runner 两处检查、GET 视图／缺席即 'open'。

## 5 记录卫生

- 候选末行唯一（L913，全文仅一处指纹行）；报告末行唯一（指纹行见文末）。
- 候选逐字节：U+FFFD=0、BEL=0、C0=0（不含 LF）、CR=0；LF=913。
- 报告引用行号全部取自候选实测（L85/L93/L107/L138/L194/L269/L285/L295/L321/L336/L353/L368/L381/L414/L425/L432/L436/L444/L446/L503/L508/L513/L529/L534/L538/L544/L546/L569/L578/L589/L604/L607/L623/L639/L660/L664/L665/L666/L680/L695/L697/L699/L701/L705/L706/L707/L714/L716/L718/L720/L744/L745/L779/L782/L793/L794/L795/L807/L820/L822/L835/L840/L849/L862/L870/L880/L882/L883/L889/L891/L893/L895/L897/L913）。

## 6 五项最高要求总表态

1. **功能完整 · 成立。** 九条阻断逐条闭合且每条有可运行断言名与红例可达性；B03/B10/B11 保持 r7 PASS 未触碰；§I1 十二行逐行处置；未交付依赖（B05 M5 迁移）归属不变。
2. **模块化 · 成立。** 公开签名变更（verify.js 工厂、saveAttempt、imageEpoch、closeStaleSessions）全部登记于 §3.1a/§4/§5；组读面、关闭事务、等价关系、代次自增各单点；无新增全局可变状态。
3. **禁止补丁套补丁 · 成立。** 自比分支删除后由佐证门槛替代（同一规则一处权威）；S-10 前缀分派旁路删除；raw/确认失效/正文结构各一名一义。
4. **禁止给不存在的东西加判定、校验 · 成立。** `confirmed` 无读者字段删除；name/host 预填分支删除（权威组不可能产出）；`source_claim_unsupported` 有具名生产/消费/断言；Sauce 时序断言不虚构生产请求。
5. **必须留下良好的修改空间 · 成立。** 新增状态各有唯一写者与登记；作品等价关系、关闭事务、代次自增、组读面均为单点实现；同一事实不双表示（viewOf 不复制分组、原文不作身份）。

REMEDIATION_B09_R10: DONE bytes=144031 lines=913 sha256=eed9321f632b394b3dac5ca70a42259de0a5689c6a115e1ed8f37e0a059c6b1d
