# B09 施工方案 · 整改 r2 说明

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）。单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不牵涉太多更改；同一事实不在多处重复表示。

## 0 对象与指纹

- 对象 `artifacts/B09/plan.md`。整改起点＝二审全量 r1 送审候选（整文件 40523 B / SHA-256 `bfce4e9a…8619`）。整改后整文件实测以本报告末行 bytes/lines 为准；正文（去末行 `PLAN_B09:` 自指行）＝57346 B / 525 行 / SHA-256 `964e95984acc2e0edcca7ae6b0426158c9012429e255560979a820e6b396d5aa`，与 plan.md §8.2 官方命令输出逐字段一致。
- 本报告末行口径：bytes/lines＝**整文件实测**；sha256＝整文件去掉末行自指行（末行 sha 无不动点，无法把整文件哈希写进整文件自身；口径显式声明，可复现——与 plan.md §8.2 同范式）。

## 1 逐条整改（F01→F14）

以下 `plan.md:N` 均指整改后行号（整文件 526 行）。

### F01 核对环节落地，形状判据删除

- 改了什么：assess 步骤 7 改为消费 `verification`（runner 预先用 `verifyCandidate` 实际回查候选链接、核对作者归属后传入的事实，`plan.md:109-112`）；`verify.js` 新增契约——只读 GET 候选链接（不上传任何字节），`page_unreachable`/`author_missing`/`channel_unavailable` 均不产出 `verified`、不提前停止（`plan.md:124-131`）；S-16 重写为「核对深度范围＝只回查候选链接一次」的 `[选择]`，原「元数据形状＝核对完成」条目删除（`plan.md:493`）；§6.2 段5 补三条核对反例断言（`plan.md:411`）。
- 为什么满足：G544「实际完成必要核对」有了真实动作＋可追踪落账（verification 进 checkpoint，F03）；假站可提供核对正反证据；不要求抓取全站、不上传用户图片，符合二审整改边界。

### F02 Yande 消费面对齐真实提供方

- 改了什么：登记提供方接口增量——`fetchPosts` 的 work 增透传 `source` 与 `artistTags`（解析层只透传原始响应已有信息，不新增解析器，`plan.md:330`）；适配器映射改为 `indexUrl=work.originUrl`、`originalUrl=work.source`、每个 artist 标签产出一个候选、无标签单候选 author:null（`plan.md:69-72`）；依赖表行标注接口增量（`plan.md:361`）。
- 为什么满足：消费面只含提供方公开返回值；测试假站模拟上游 API 原始响应、经真实 fetchPosts 解析输出，不绕过提供方；作者事实来自 artist 类型标签透传，不从普通 tags 猜测。

### F03 跳过检查点写入契约

- 改了什么：`saveAttempt` 改为 checkpoint 判别联合——`{state:'queried', outcome, candidates, verification}` 与 `{state:'not_queried', reason}`（reason ∈ stopped_after_verified | input_out_of_bounds），唯一写入口覆盖查询成功/故障/未查询及原因（`plan.md:210-214`）；`imageStateOf` 明确 not_queried 行不参与 verdict 派生（`plan.md:175-177`）。
- 为什么满足：跳过行有可表达写入与读取形状；「查询成功/故障/未查询」三类行同口进出；reason 固定枚举可断言。

### F04 恢复先消费已核实事实

- 改了什么：恢复每图第一步 `applyStopRule`——任一 queried 行 `verified_original` 即为所有其他来源（含先前失败行）缺行者幂等补写跳过行，此后该图禁发任何请求（`plan.md:147-152`）；流程行明确「已存在 verified → 不发任何请求」（`plan.md:155`）；补「核实落账后中断恢复零请求」与「恢复消费已核实事实零外发」断言（`plan.md:410`、`plan.md:456`）。
- 为什么满足：两个中断窗口（verified 后跳过行缺失、先前失败来源）恢复后均零外发，523 段4/526 段8 停止规则在恢复路径同样成立。

### F05 状态函数穷举中间态

- 改了什么：`imageStateOf` 分支互斥穷举六态——pending/verified/failed/conflict/unverified/**partial**（部分已查仍有未查来源，`plan.md:167-178`）；`groupResults` 增 `inProgress` 桶承接 pending/partial（526 段1 未完进度留在当前视图，`plan.md:190-192`）；§2.10 枚举、GET 返回形状、前端 buckets 固定四项同步（`plan.md:232`、`plan.md:241`、`plan.md:275-276`）；§6.3 段5 断言改四桶恒在（`plan.md:424`）。
- 为什么满足：轮询在每次落账之间读取的中间态有定义状态与进度归属；不冒充三站查尽。

### F06 内容检测单一权威＋指纹写入口

- 改了什么：仓储新增唯一指纹写入口 `updateFingerprint`（与 `resetAttempts` 同一 withTransaction 原子，`plan.md:217-220`）；§2.6 步骤 2 定义唯一算法——恢复/续查前重算全指纹（md5+sha256+bytes+mtimeMs，无 mtime 短路），任一字段不同即原子更新＋清空后从首站重查用新 md5（`plan.md:150-152`）；S-08 重写为单一表述（`plan.md:485`）；段6 补同长度同 mtime 换内容、更新后不重复清空、重查用新 md5 三断言（`plan.md:454`）。
- 为什么满足：两套检测算法矛盾消除；同长度同 mtime 换内容被 sha256 捕获；指纹更新有公开契约。

### F07 关闭后未决项可继续、可重新核验

- 改了什么：`createSession` 增接管契约——同 folderPath 已关闭会话的未决图（含 attempts）同事务迁移到新会话（`plan.md:205-209`）；新增 `reverify(imageId)` 与端点 `POST /images/:id/reverify`——人工重新核验授权的清空（不限内容变更，`plan.md:222-224`、`plan.md:245`）；错误语义补 reverify 的 409 分支与接管路径说明（`plan.md:258`）；段4 补 close→重启→接管→续查→成功→关闭裁剪闭环断言（`plan.md:452`）。
- 为什么满足：关闭保留的未决项有可调用继续路径与重新核验动作，526 段9「重新核验」落地。

### F08 作者同一性单一实现

- 改了什么：`identityOfCandidate` 产出 `key`（uid/name/host-name 三分支＋null 不核实，`plan.md:113-122`）；`selectVerifyTarget` 与冲突判定按 key（同名异 UID key 不同判冲突、同 UID 异显示名 key 相同不判，`plan.md:93-97`）；归组 key 直接消费同一实现（grouping.js import 复用，`plan.md:193-195`）；段5 补三条身份断言（`plan.md:424`）。
- 为什么满足：判定、冲突、归组共用同一身份事实；同名异 UID 不并组、同 UID 异显示名同组（name 取首条留证据）、无 UID 按 (platform,name) 进组、key=null 待核实不借名强选。

### F09 真实绑定冲突语义

- 改了什么：`view-artist` 契约按既有只读面定位——接口增量 `listEffectiveAccountsByPlatformUid`（内部复用 `EFFECTIVE_ACCOUNT` 唯一常量）＋`listConflictRows` 权威冲突组；0 有效行→未登记＋预填、1 有效行→artistId、≥2 不同 artist_id→冲突事实（不取首条、不假称未登记）（`plan.md:247-256`、`plan.md:331`、`plan.md:305`）；S-10 重写并如实登记 `(platform,account_uid)` 非唯一键（`plan.md:487`）；段5 补「零有效绑定」「两个真实绑定冲突不取首条」断言（`plan.md:438`）。
- 为什么满足：消费真实提供方公开读函数；有效性判据不另造；冲突与未登记不再混淆。

### F10 B03 交接契约与正向核实入口

- 改了什么：前端契约定义组合宿主接线——ReverseSearchPage emit `request-artist-panel` → App.vue 持 ref → ArtistPanel 公开 prop `externalRequest`（locate/prefill 判别）＋`external-request-failed` 事件回传，不读写兄弟组件内部字段（`plan.md:266-276`、`plan.md:337`、`plan.md:339`）；`panelPrefill` 字段与缺席语义（命中或冲突时为 null，未登记必带 name/originalUrl|null）（`plan.md:439`）；段7 拆两半——三桶分组行无「查看画师」按钮＋ImageEvidence 单图证据提供「按候选进入既有核实流程」入口（仅预填，不自动指定作者）（`plan.md:440`）。
- 为什么满足：交接走公开 prop/事件（组合优先、接口依赖）；「不得误确认」与「可以进入既有核实」分别验出，525 段4 正向保留落地。

### F11 并发与节流控制协议

- 改了什么：`RS/RUN` 持有者登记扩充——`activeSession`（全局并发 1）、`queue`（跨会话排队）、`lastRequestAt`/`blockedUntil`（minInterval 与 429+Retry-After），生命期与重启语义写明（`plan.md:288`）；policy 增 minIntervalMs 与 IQDB 输入边界常量（官方公示 JPEG/PNG/GIF、8192KB、7500×7500，2026-11 复核；bytes 越界不发请求落 `input_out_of_bounds`，像素超限由站点响应落账，`plan.md:73-76`、`plan.md:310`）；SauceNAO 限额未核实→不虚构数字、凭据缺席语义（`plan.md:77-80`）；S-04 重写为可断言控制协议（`plan.md:481`）；段10 补全局并发/最小间隔/越界零请求三断言（`plan.md:399`）。
- 为什么满足：522 段10「控制并发、超时、速率限制」有具体边界、全局持有者、消费算法与可运行断言；接入依据如实登记，SauceNAO 不虚构。

### F12 断言可证性修正

- 改了什么：全表逐值快照（非仅行数——改值也变红）覆盖全流程（`plan.md:397`、`plan.md:427`、`plan.md:441`、`plan.md:455`）；扫描范围与正则修正——旧脚本扫描限 `src/` 产品代码不含测试自身、免费/无限关键词默认正则不转义（`plan.md:398`、`plan.md:399(c)`）；端点清单穷举断言（node:test 反射，多一条即红）替代关键词 rg 证明无批量端点（`plan.md:427`、`plan.md:441`）；逐图证据补缩略图、错误/未查询原因真实展示断言（`plan.md:425`）。
- 为什么满足：每条缺席/安全断言在二审给的反例下可判红；不新增解析中文散文的机检器。

### F13 迁移号显式前置契约

- 改了什么：迁移文件名改 `0NN_reverse_search.sql`（开工派单时按号序定，`plan.md:7`、`plan.md:11`、`plan.md:334`）；S-12 重写为两条硬约束——B09 迁移落地时 user_version 恰为 0NN−1（017/018 已先落地）、B05 M5 未交付前持久化层不得开工，`depends @B05-M5` 写进 §1 与依赖表（`plan.md:13`、`plan.md:368`、`plan.md:489`）；M 切分理由与实施顺序同步前置条件（`plan.md:372-380`）。
- 为什么满足：不再暗含未交付迁移已落地；共享迁移分配矛盾显式化为可执行契约，后置补表修缮被明确禁止。

### F14 工程自选行为登记 `[选择]`

- 改了什么：新增 S-17（扫描序 relPath 字典序）、S-18（分组排序 artistId 优先+id 升序+name）、S-19（单 M 切分），各带理由与替代方案（`plan.md:494-496`）；§2.3/§2.8 行内标注（`plan.md:49`、`plan.md:196`）；M 切分段删「拆 M 必然两个写者」不成立论证，改写为权限边界选择＋替代方案（`plan.md:372-378`）。
- 为什么满足：原件未规定的工程自选行为全部进入 S 清单，权限边界清晰。

## 2 观察项同步

- O01：§6.6 gate 补四校验器（batch-plan/schedule/batch-table B09）与代码后缀体积口径 `CODE_COUNT=0`（`plan.md:465-470`）。
- O02：无调用方的 `sourcesAfter`、`listSessions` 导出已删除（`plan.md:34` 区、`plan.md:210` 区）；§8.1 ④ 登记复核结论。
- O03：realpath 语义统一——会话存用户输入原文，realpath 仅 scan 内部扫描安全用（`plan.md:48`、`plan.md:209`、`plan.md:415`）。
- O04：新页面视觉基线声明——构件取值沿用冻结样式块，不引入新配色/间距（`plan.md:352`）。

## 3 五项要求逐条表态（第 2—5 项）

- **② 模块化。** 本轮全部改动落在既有职责行内（assess/state/grouping/repository/runner/routes/前端契约）；新增 `verify.js` 是独立单一职责（回查核对），非装修补文件；提供方增量（yandere/identity）以显式接口增量登记、只透传原始已有信息；新增可变状态（RS/RUN 四字段）已在 §3.1 登记；B03 交接走公开 prop/事件，无 extends。
- **③ 禁止补丁套补丁。** 核对、检查点、停止规则、指纹检测、身份规则各归唯一权威实现（assess/verify.js/saveAttempt checkpoint/applyStopRule+updateFingerprint/identityKey）；同一事实单一表示（verification 进 checkpoint、冲突仅 conflicts[]、状态仅派生）；迁移矛盾以显式前置契约解决，未用后置补表。
- **④ 禁止给不存在的东西加判定、校验。** 删除两个无调用方导出（sourcesAfter/listSessions）；`(platform,account_uid)` 非唯一键的事实如实登记并按真实冲突语义消费；核对环节是义务原文要求的真实动作而非预置面；所有新断言均有义务段对应。
- **⑤ 必须留下良好的修改空间。** 各 F 的改动集中在对应契约与断言行；身份、状态、指纹、节流各收敛为单一实现（identityKey/六态穷举/唯一算法/RS+policy 单点）；新增事实（IQDB 边界、SauceNAO 未核实）只登记一处、消费入口唯一。

## 4 任务契约自检

本次仅写入 `artifacts/B09/plan.md` 与本报告两个文件；整改按 F01→F14 顺序、每 2 条内落盘；未跑构建/测试/提交。

REMEDIATION_B09_R2: DONE bytes=14286 lines=108 sha256=d9306ecfb6a0d25967e31342160fd8d5759b15b29062371fae19f9e31748269a
