# B09 施工方案 · 整改 r4 说明

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）。单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不牵涉太多更改；同一事实不在多处重复表示。

## 0 对象与指纹

- 对象 `artifacts/B09/plan.md`。整改起点＝二审增量 r1 送审候选（整文件 59262 B / SHA-256 `a3f9261c…57fe`）。整改后整文件实测以本报告末行 bytes/lines 为准；正文（去末行 `PLAN_B09:` 自指行）＝64538 B / 555 行 / SHA-256 `076e278e790f3714761181a1040de6d5a346a60dd30fa2a99452723916bb3c78`，与 plan.md §8.2 官方命令输出逐字段一致。
- 本报告末行口径：bytes/lines＝**整文件实测**；sha256＝整文件去掉末行自指行（末行 sha 无不动点，无法把整文件哈希写进整文件自身；口径显式声明、可复现——与 plan.md §8.2 同范式）。

## 1 逐条整改（INC-01→INC-04）

以下 `plan.md:N` 均指整改后行号（整文件 556 行）。

### INC-01 作者类型资料换用 Yande 真实协议

- 改了什么：`artistTags`（Danbooru 形状透传）整条删除；改为原提供方职责内的真实获取与归一协议——`fetchPosts` 增可选 `includeTagTypes`，true 时按冻结原件 :7362—7370 `getPostDetail` 同款协议请求 `/post.json?api_version=2&tags=md5:{md5}&include_tags=1`，公开返回增 `tagTypes`（顶层 result.tags 原样透传）；归一＝类型值按原件 ：7346 起 tagInfoMap 的类型名键识别（artist 键 :7347），上游若以数值编码由 provider 归一为类型名（唯一归一点）；缺席/解析失败 → tagTypes=null；RS yande 适配器消费 `tagTypes[tag]==='artist'` 的 work.tags 标签产出作者候选，tagTypes=null 或无 artist 类型标签 → 单候选 author:null（如实缺席，不虚构）；旧默认协议既有调用零改动（`plan.md:76-84,87`、§4.2 `plan.md:360`、§5 `plan.md:391`）；§6.1 段7 补断言「作者候选来自类型映射（假站以真实上游 api_version=2 形状经真实 fetchPosts 产出，不经 Danbooru 形状）＋缺席 author:null」（`plan.md:426`）；§6.3 段6 补证据展示断言（`plan.md:455` 区）。
- 为什么满足：反例重放——上游 post 只有 id/source/tags 普通字符串时，假站以真实 api_version=2 形状（顶层 tags 映射）经真实提供方产出：有 artist 类型标签→作者候选；无→author:null 如实缺席（不塞 `tag_string_artist`、不恢复 source）；原 URL 单点映射保留未动。

### INC-02 Retry-After 窗口语义补全

- 改了什么：①换算权威单点＝通道层新增纯导出 `retryAfterMs(rawValue, nowMs)`（§2.1，`plan.md:31-36`）：延迟秒直乘、HTTP 日期按接收时刻换算 `max(0, T−nowMs)`（RFC 9110 §10.2.3 两种合法形状都受理）、缺席/不可解析 null；②Yande 直通——提供方失败分支公开 `retryAfter` 头值原文透传（§4.2 ②），适配器经同一换算得 `retryAfterMs`，删除「yande 恒 null」旧规（`plan.md:69-72`、`plan.md:360`）；③绝对截止——runner 在 search 返回后立即记 `receivedAt=clock()`，`blockedUntil[source]=receivedAt+retryAfterMs`（绝对 epochMs），窗口事实随 queried checkpoint 持久（checkpoint 形状增 `retryAfter={receivedAtMs,untilAtMs}|null` 字段，§2.9 `plan.md:238-241`）；④跨重启——仓储新增只读 `activeRetryWindows(nowMs)`（按 source 取 rs_attempt 中未到期窗口的 max，§2.9 `plan.md:254-255`），启动 `resumeAll` 时重建 `blockedUntil`（§3.1 `plan.md:318`：重启语义由「清空」改为「持久重建，跨会话全局生效，未到期不丢」）；§6.1 段10 断言扩为 (g) 非零 t0 秒数窗口、(h) HTTP 日期不早于 T、(i) 窗口跨重启零请求、(j) yande 限流头直通（`plan.md:429`）；S-04 同步（`plan.md:511`）；§6.2 段6/§6.5 段9 以指针引用权威断言不重复计用例（`plan.md:442,487`）。
- 为什么满足：反例 A（日期被丢弃）→ (h) 受理两种合法形状；反例 B（Yande 有头必丢）→ 提供方公开透传＋(j) 断言，消费方不绕提供方读内部响应；反例 C（重启绕过窗口）→ checkpoint 持久＋`activeRetryWindows` 重建＋(i) 断言；绝对时间歧义 → receivedAt/untilAtMs 两个 epochMs 显式入契约，(g) 用非零 t0 断言。

### INC-03 恢复先失效再停止

- 改了什么：§2.6 恢复顺序重排为唯一顺序——步骤 1 内容变更检测（先失效：不一致 → updateFingerprint＋resetAttempts 原子执行，旧 verified/跳过行与由它们得出的停止决定一并撤销，从首站重查用新 md5；指纹一致则本步无操作）；步骤 2 `applyStopRule` 只消费步骤 1 之后仍存活的、当前指纹对应的 queried 行（旧内容换新后读不到旧 verified——不保留过期停止决定）（`plan.md:163-172`）；§2.9 接管注释同步「步骤 1」（`plan.md:233`）；§6.5 段4 增合并断言「已核实旧图同路径换内容后恢复：旧核实/停止先被撤销、不保留旧停止、从首站重查新内容（与未决图换内容同断言合测）」（`plan.md:482`）、段6 补「在停止消费之前执行」（`plan.md:484` 区）、段8 重写为「先失效再停止」（`plan.md:486`）。
- 为什么满足：反例（X 已核实→换 Y→重启）现在按唯一顺序：先以 Y 指纹失效撤销 X 的核实与停止，`applyStopRule` 读不到 X 的 verified → 不保留过期停止、从首站重查 Y；未换内容时步骤 1 无操作、步骤 2 照常零请求——「禁发」与「重查」不再互斥，两事实同时发生由合并断言「526 已核实图换内容后恢复重查」覆盖。

### INC-04 端点穷举单一权威集合

- 改了什么：§6.4 段8 与 §6.5 段8（525）的「恰七条」过期常数删除——统一为「权威集合＝§2.11 全部方法×路径行（含 reverify），node:test 反射断言与清单逐一比对，多/少一条即红，不在验收行重复计数」（`plan.md:471`、525 段8 行）；§2.11 reverify 端点行补消费证据指针（`plan.md:268` 区）；不新增端点、不扩大业务范围。
- 为什么满足：施工交付 reverify 后反射断言仍绿（§2.11 现为 8 条方法×路径，验收行不再固定数量）；同一事实（端点全集）只由 §2.11 一处表示，两处漂移消除。

## 2 专项一：INC-01 真实提供方协议

- 请求路径：`GET /post.json?api_version=2&tags=md5:{md5}&include_tags=1`（仅 includeTagTypes=true 时；与冻结原件 ：7362—7370 `getPostDetail` 的 `api_version=2&tags=id:...&include_tags=1` 同款协议，检索键换为 md5）；不带 includeTagTypes 走既有默认 `/post.json?tags=...&limit=...`，既有调用零改动。
- 返回形状：`{ ok, outcome, works, tagTypes }`——`tagTypes: Record<tagName, 类型名> | null`，取自响应顶层 `result.tags` 原样透传（原件 ：7365—7368 以 `Object.entries(result.tags)` 消费）；失败分支另公开 `retryAfter: string|null`（响应头原文透传，见专项二）。
- 字段名：`includeTagTypes`（请求参数）、`tagTypes`（返回字段）、artist 类型识别锚点＝原件 ：7346 起 `tagInfoMap` 的 `artist` 键（:7347）；上游若以数值编码返回类型，provider 归一为类型名（唯一归一点在 provider 内）。
- 缺席语义：顶层无 `result.tags`、解析失败、响应非 2xx → `tagTypes=null`；RS yande 适配器在 tagTypes=null 或无 artist 类型标签时产出单候选 `author:null`（作者不可归属 → assess 落 `index_only`，如实缺席、不虚构、不猜名）。
- 测试边界：假站以真实上游 api_version=2 形状（含顶层 tags 映射）经真实 `fetchPosts` 产出，不经 Danbooru 形状塞字段（§6.1 段7 断言）。

## 3 专项二：INC-02 绝对截止如何持久并跨重启

- 换算：通道层唯一权威 `retryAfterMs(rawValue, nowMs)`（§2.1）——延迟秒 `N*1000`；HTTP 日期 `max(0, Date.parse(rawValue)−nowMs)`；缺席/不可解析 null。适配器在响应返回时以注入 clock 调用，得**相对时长** `retryAfterMs`。
- 绝对截止：runner 在 `search(...)` 返回后立即记 `receivedAt=clock()`；`retryAfterMs!=null` 时 `blockedUntil[source]=receivedAt+retryAfterMs`（两个值都是 epochMs 绝对时刻），并与 minInterval 截止取 max 作为请求前检查门槛（§2.6 步骤 3）。
- 持久：窗口事实以 `retryAfter={receivedAtMs, untilAtMs}|null` 字段随该次 queried checkpoint 经 `saveAttempt` 持久（§2.9；0NN 迁移的 rs_attempt 列承载）——每个 (image, source) 行自带其最近一次 429 的截止时刻；写其他来源行不触碰该行，窗口内新结果不会覆盖截止（窗口内零请求，无新结果产生）。
- 跨重启：进程重启后 `main.js` 调 `resumeAll()` 时，runner 经 `repository.activeRetryWindows(nowMs)` 读取 rs_attempt 中 `untilAtMs>nowMs` 的行、按 source 取 max，重建内存 `blockedUntil`（§2.9/§3.1）——窗口跨会话全局生效（RS 域唯一持久层，runner 不自建补丁存储）；未到期的窗口在恢复后仍然有效，窗口内零请求、到期后按 SOURCE_ORDER 重查。

## 4 观察项与 48 段影响同步

- O02：`GroupList.vue` 职责行改「四个固定分区（unverified/conflict/failed/inProgress）」（`plan.md:378`）；App.vue/ArtistPanel 职责行补消费证据指针（§2.12 契约＋§6.4 段5 e2e 用例，`plan.md:367,369`）。
- O01（编号口径）：属证据填写纪律，整改说明与后续回填按「机检 48 段编号」引用（本报告 522 出处线索一律写 522 段7）。
- §3.3 受影响段：522-7（作者类型映射＋缺席断言，`plan.md:426`）、522-10（(g)—(j) 窗口断言，`plan.md:429`）、523-6（窗口持久指针，`plan.md:442`）、524-6（作者缺席展示断言，`plan.md:455` 区）、524-8/525-8（权威集合，`plan.md:471` 及 525 段8）、526-4/6/8（先失效再停止＋合并断言，`plan.md:482-486`）、526-9（限流恢复指针，`plan.md:487`）。

## 4.1 五项要求逐条表态（第 2—5 项）

- **② 模块化。** INC-01/02 的获取与归一都落在原提供方（yandere.js）职责内并显式登记接口增量；换算权威在通道层单点；新增持久事实走 RS/REPO 唯一读写者（`activeRetryWindows` 只读）；无新增模块级可变持有者（RS/RUN 四字段已登记，blockedUntil 语义改为持久重建）；无 extends。
- **③ 禁止补丁套补丁。** 作者资料换真实协议（删除跨平台推断的 Danbooru 形状），非旁路；Retry-After 单点换算、单一持久载体（rs_attempt），runner 无第二取值路径；恢复顺序唯一（先失效再停止），不用后置覆写停止决定。
- **④ 禁止给不存在的东西加判定、校验。** `tagTypes`/`retryAfter` 均有真实消费方（适配器映射、窗口调度、段7/段10 断言）；`activeRetryWindows` 有具名调用方（resumeAll 重建）；端点穷举改为对既存 §2.11 清单核验，不再验证已不存在的数量。
- **⑤ 必须留下良好的修改空间。** 换算、类型识别、窗口持久各单点（§2.1/§4.2/rs_attempt）；端点全集仅 §2.11 一处表示；恢复顺序一段内自洽，改停止条件仍只动 assess/runner 单点。

## 5 任务契约自检

本次仅写入 `artifacts/B09/plan.md` 与本报告两个文件；按 INC-01→INC-02→INC-03→INC-04→影响段顺序逐条落盘；未跑构建/测试/提交。

REMEDIATION_B09_R4: DONE bytes=12566 lines=72 sha256=c2072b3a41a0289b08acf88fae6400146325e8cef9f953caad0b8f3e08da4247
