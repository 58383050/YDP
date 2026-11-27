# B09 施工方案 · 一审增量 r4

判据 = `AGENTS.md`「最高要求」五项原文（派单已逐字照抄）：功能完整（可运行证据、不丢 seq 覆盖）；模块化（依赖接口不依赖实现／单一职责／组合优先／状态纪律＋单文件 20 KB）；禁止补丁套补丁；禁止给不存在的东西加判定、校验；必须留下良好的修改空间。审核 PASS 需五项同时成立。

## 0 对象与指纹复测

- plan.md 整文件实测：**59262 B / 537 行 / SHA-256 `a3f9261c507f1ce8aee2e68b60add4aef6aa956b7034901cf8f2eb49d3a257fe`**，与派单一致。正文口径（§8.2 复现命令实跑）：`bytes=59153 lines=536 sha256=6a9a4758f397088b81b3ea85fd5899cec21b7ca2493a3f9899631b83024c03f6`，与末行 `PLAN_B09: DONE` 自报逐字段一致。
- 整改报告自报口径判定：`REMEDIATION_B09_R3: DONE bytes=6114 lines=47` 与整文件实测（6114 B / 47 行）**一致**；其 sha256 `40338e93…` 为整文件去末行自指行口径（报告 §0 显式声明「bytes/lines＝整文件实测；sha256＝去末行」——末行 sha 无不动点）。口径混用但已显式声明且可复现（bytes/lines 迭代自洽、sha 与 plan.md §8.2 同范式），**不属口径错误，非缺陷**。

## 1 F02-R 闭合判定 —— **闭合**

逐项对照派单判定要求：
1. **`source` 透传增量已删除**：`plan.md:73-74` 明写「不透传 source——work.originUrl（yandere.js:64）已承载原始 post.source，同一事实不两处表示（判定要求 5）」；`plan.md:341` §4.2 增量行同步「不透传 source——既有 `originUrl` 已承载原始 post.source」。全文 grep 复核：`透传 source`/`work.source` 仅剩上述两处否定式声明，无肯定式残留。
2. **originalUrl 取既有 `work.originUrl`**：`plan.md:76`「originalUrl=work.originUrl（原始 post.source，是否转载出处由 §2.2 判定）」——与提供方真实语义（`src/server/platform/adapters/yandere.js:64`）一致。
3. **indexUrl 由既有 `work.sourcePid` 构造**：`plan.md:75`「indexUrl=`https://yande.re/post/show/{work.sourcePid}`（站内 post 页线索，既有字段构造，无增量）」；`plan.md:323` §4.1 行同步为「§4.2 登记的 artistTags 增量」（无 source）。
4. **artistTags 增量保留**：`plan.md:72-73`（§2.4）＋`plan.md:341`（§4.2）＋`plan.md:372`（§5）三处一致——只透传 artist 类型标签元数据、不解释；真实性由冻结原件实证（`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:9113` `data.tag_string_artist`，一审 r3 已取证登记于 `plan-first-review-r3.md` §1 F02 条）。方案文本未直接标注该锚点，降观察 O2。
5. **四处同步**：§2.4（71-77）／§4.2（341）／§4.1（323）／§5（372）＋§6.1 段7 全部一致。
6. **断言已补**：`plan.md:407` 段7 增「yande 候选 `indexUrl` 恒为站内 post 页链接 `https://yande.re/post/show/{sourcePid}`（各站线索，522 段4）」＋用例「522 候选 indexUrl 为 yande post 页链接」。
7. **同一事实两处表示：已消除**。post.source 单点承载于既有 `work.originUrl`；r3 反例重放——post.source=danbooru 时候选 `{originalUrl:'danbooru…', indexUrl:'yande.re/post/show/{sourcePid}'}` 两值不同，站内线索有来源；r3 三条后果（post 页链接缺席／双表示／冗余增量）全部消除。

## 2 F11-R 闭合判定 —— **闭合**

1. **显式字段已加**：`plan.md:64-67` `retryAfterMs: number|null`——outcome='http_429' 时自响应头 Retry-After 直通换算（秒→毫秒；缺席/非数字 null），其余 outcome 恒 null；不解析站点语义、不改写通道值。yande 经 Moebooru 客户端（提供方契约不含响应头）恒 null、退避走 minInterval——如实描述，不虚构限额。
2. **传递路径落在已登记接口**：响应头→通道（httpPostForm 返回 headers）→适配器换算 retryAfterMs→`RS/RUN.blockedUntil`（`plan.md:299` 持有者行已补「blockedUntil＝该来源上次响应的 retryAfterMs（§2.4）换算」）→请求前检查（`plan.md:163`）。runner 全程不绕适配器读头。S-04（`plan.md:492`）的 Retry-After 分支有了真实值源。
3. **断言已补**：`plan.md:410` 段10 增 (g)——「假站返回 429＋`Retry-After: 120` → 适配器 `retryAfterMs=120000` → 该来源 blockedUntil 窗口内零请求（§2.4 传递契约）」＋用例「522 429限流窗口零请求」。r3 反例（429+Retry-After 调度不可实现）转绿；二审 F11 整改边界明列的「限额传递」子项交付。

## 3 §7 观察 3 条落实判定（均已随改）

- **O1（checkpoint 写入时点）**：`plan.md:164-168`——一次写入完整 queried checkpoint（outcome+candidates+verification；无 target 时 verification=null 属合法值），无「先落查询再补核对」第二段 upsert；中断语义明确（未写入＝无行重查；已写入＝行语义完备，resume 三分支按状态机处理）。落实。
- **O2（S-14 枚举）**：`plan.md:502` S-14 同步为 `stopped_after_verified | input_out_of_bounds`（与 §2.9 一致）。落实。
- **O3（pending 不可达输入）**：`plan.md:179-181` pending 分支补依赖注记——yande 无输入边界、恒产 queried 行；未来增边界须同步本分支，不预置不可达分支。落实。

## 4 结构四子条全量核

- **依赖接口不依赖实现：PASS。** 本轮改动均落在已登记契约：retryAfterMs 加在适配器返回形状上（§2.4 已登记），消费链经 §3.1 已登记持有者；indexUrl 构造只用既有 `work.sourcePid`，无新提供方增量；§4.2 提供方增量净缩为 artistTags 一个字段且「既有调用方零改动」；无深引用。
- **单一职责：PASS。** 无新文件；§4.1/§4.2 行同步后仍每文件一句。
- **组合优先于继承：PASS。** 全文无新增 `extends`（本轮改动无继承面）。
- **状态纪律：PASS。** §3.1 RS/RUN 行更新（blockedUntil 值源=retryAfterMs）仍登记在案、读写者不变；无新增未登记可变状态。
- **单文件 20 KB：PASS。** 方案为 md 不在钩子内；§6.6 gate 仍为后缀口径 `CODE_COUNT=0`；无压缩/生成/`--no-verify`/上调阈值表述。

## 5 I1—I4 逐项表态

- **I1 改动完备性：成立。** F02-R 六个判定子项、F11-R 三个判定子项均有对应改动行（§1/§2 各条）；观察 3 条全部落实（§3）；未发现派单判定面遗漏。
- **I2 红→绿复现：成立。** F02-R 反例（post.source=danbooru、有 artist 标签）→ indexUrl=站内 post 页链接 ≠ originalUrl，站内线索可断言；F11-R 反例（429＋Retry-After）→ retryAfterMs=120000 → blockedUntil 窗口内零请求，断言 (g) 可判红。两条 r3 阻断反例均转绿。
- **I3 消费端反证：成立，无新违反。** 适配器返回形状新增字段为纯增量、本域外无既有消费者；`httpGet` 签名与返回形状不变；yandere 提供方增量由两字段缩为一字段（改动面变小）；O1 的「一次写入」语义与 §2.7 读取契约自洽（无 target 时 assess 走步骤 5/6，verification=null 不抵达步骤 7）；既有断言无一失效（段7/段10 均为追加）。
- **I4 增量资格：成立。** 一审增量 r3 FAIL/2→整改→一审增量 r4，链型正确；改动为内容层，回一审正确；候选指纹与派单一致。

## 6 义务段覆盖

本轮改动不删段行：§6.1—§6.5 五表逐段复读仍为 48 段全落点、无「同上/略」。r3 结论的残余缺口（522-5/7、522-10、523-4/6、524-6、526-6 由 F02/F11 承载）随两条闭合而消除——全部义务段现均有落点与可运行断言形态，无保留缺口。

## 7 观察项（不占 FAIL，共 2 条）

- **O1｜assess 非法输入防御**：`plan.md:107-111` 步骤 7 消费 verification 的前提由 §2.6 流程保证（target 存在则 runner 必传核对结果）；assess 纯函数对「target 存在且 verification=null」的非法输入行为未定义。建议施工时补一条契约断言（如视为实现错误抛出），防静默 undefined verdict；非阻断（输入契约已由流程行保证）。
- **O2｜artistTags 实证锚点未入方案文本**：`plan.md:72-73`/`plan.md:341` 声明 artistTags 来自「原始响应的标签类型元数据」，未标注冻结原件锚点（`tag_string_artist`，`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:9113`）。实证已由一审 r3 取得并登记（`plan-first-review-r3.md` §1 F02 条），真实性无虞；建议施工时在适配器注释或用例中注明实证来源，防后续轮次重复取证；非阻断。

## 8 结论

F02-R、F11-R 逐项闭合（各给方案：行与反例重放）；同一事实双表示已消除；Retry-After 传递路径落在已登记接口；§7 观察 3 条全部落实；结构四子条全量 PASS；I1—I4 成立；48 段落点齐、无保留缺口；指纹自洽（plan 正文与末行逐字段一致；整改报告口径显式声明非缺陷）；新观察 2 条不阻断。

B09_PLAN_FIRST_REVIEW_R4_INCREMENTAL: PASS/2
