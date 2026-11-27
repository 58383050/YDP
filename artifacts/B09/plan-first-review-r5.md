# B09 施工方案 · 一审增量 r5

判据 = `AGENTS.md`「最高要求」五项原文（派单已逐字照抄）：功能完整（可运行证据、不丢 seq 覆盖）；模块化（依赖接口不依赖实现／单一职责／组合优先／状态纪律＋单文件 20 KB）；禁止补丁套补丁；禁止给不存在的东西加判定、校验；必须留下良好的修改空间。审核 PASS 需五项同时成立。

## 0 对象与指纹复测

- plan.md 整文件实测：**64647 B / 556 行 / SHA-256 `feeffae5730e490a99500d5bcdc2b7ee163159f5447e3864def39e729caca7d8`**，与派单一致。正文口径（§8.2 复现命令实跑）：`bytes=64538 lines=555 sha256=076e278e790f3714761181a1040de6d5a346a60dd30fa2a99452723916bb3c78`，与末行 `PLAN_B09: DONE` 自报逐字段一致。
- 整改报告自报 `bytes=12566 lines=72` 与整文件实测一致（口径在报告 §0 显式声明：bytes/lines 用整文件、sha 用去末行正文，可复现）——非缺陷。

## 1 INC-01 闭合判定 —— **闭合**

1. **真实提供方协议（路径／形状／字段名）**：`plan.md:77-82`——`fetchPosts` 增可选 `includeTagTypes`，true 时请求 `/post.json?api_version=2&tags=md5:{md5}&include_tags=1`；公开返回增 `tagTypes`（顶层 `result.tags` 原样透传的 tagName→类型值映射；数值编码由 provider 归一为类型名，归一点唯一在 provider 内）。§4.2（`plan.md:360` ①）与 §5（`plan.md:391`）同步登记。
2. **锚点落在 Yande（非 Danbooru）**：本审对冻结原件实证——`sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js:7362` `getPostDetail`、`:7366` `fetch('/post.json?api_version=2&tags=id:...&include_tags=1&include_votes=1')`、`:7370` `Object.entries(result.tags)` 按类型消费——方案协议确为该 Yande 真实路径的同款（检索键换 md5）。旧锚点确属 Danbooru（`:9105` `isDanbooruPage`、`:9110` `getDanbooruTagDetail`、`:9113` `tag_string_artist`），已彻底弃用；全文 `artistTags`/`tag_string_artist` 零残留（grep 复核）。锚点行号精度问题见观察 O1。
3. **缺席／失败语义**：`plan.md:81-82` 顶层无 result.tags/解析失败 → `tagTypes=null`；`plan.md:87` tagTypes=null 或无 artist 类型标签 → 单候选 `author:null`（作者不可归属，如实缺席不虚构）；断言「522 作者候选来自类型映射、缺席为null」（`plan.md:426`）＋「524 作者缺席如实展示」（`plan.md:455`）。
4. **假站从真实上游形状经真实提供方产出**：`plan.md:426`「假站以真实上游 api_version=2 形状经真实 fetchPosts 产出，不经 Danbooru 形状」。
反例重放：上游 post 仅 id/source/tags 普通字符串 → 无类型元数据 → tagTypes=null → author:null 如实缺席（假站若塞 `tag_string_artist` 即被「不经 Danbooru 形状」断言判红）；具备类型资料的上游走真实 api_version=2 形状。满足派单「只加注释或扩字段而无协议即 FAIL」的反向要求——协议、形状、锚点、缺席语义、测试边界五者齐备。

## 2 INC-02 闭合判定 —— **闭合**

1. **两种合法形状**：`plan.md:30-33` 通道层纯导出 `retryAfterMs(rawValue, nowMs)`——延迟秒 `N*1000`、HTTP 日期 `max(0, Date.parse(rawValue)−nowMs)`（RFC 9110 §10.2.3 两种合法形状都受理）、缺席/不可解析 null；换算权威单点，runner 不另算第二套。
2. **Yande 可消费头（不绕提供方）**：`plan.md:71`（§2.4）＋`plan.md:360` ②（§4.2）——提供方失败分支公开 `retryAfter` 头值原文透传，适配器经同一 §2.1 换算得 `retryAfterMs`，「不再恒 null」（`plan.md:72`）；消费链全程落在已登记接口，runner 不读内部响应。
3. **绝对截止＋换算基准**：`plan.md:177-178`——search 返回后立即记 `receivedAt=clock()`，`blockedUntil[source]=receivedAt+retryAfterMs`（两个 epochMs 绝对时刻显式入契约）；与 minInterval 截止取 max（`plan.md:176`、§3.1 `plan.md:318`）。
4. **持久化并跨重启**：checkpoint queried 形状增 `retryAfter={receivedAtMs, untilAtMs}|null` 随行持久（`plan.md:238-240`）；仓储新增只读 `activeRetryWindows(nowMs)`（`plan.md:254-255`，按 source 取未到期窗口 max）；§3.1 生命周期改「blockedUntil 重启由 `repository.activeRetryWindows()` 按 source 重建——窗口随 checkpoint 持久，跨会话全局生效，未到期不丢」（`plan.md:318`）；`main.js` resumeAll 重建（`plan.md:363`）。
5. **断言**：§6.1 段10 扩为 (g) 非零 t0 秒数窗口、(h) HTTP 日期不早于 T、(i) t0+1s 退出→t0+2s resume 窗口内仍零请求、(j) yande 限流头直通（`plan.md:429`，用例名齐）；S-04 同步（`plan.md:511`）；§6.2 段6/§6.5 段9 以指针引用权威断言不重复计用例（`plan.md:442,487`）。
二审三个反例重放：A（合法 HTTP 日期被丢弃）→ (h) 受理不早于 T；B（Yande 有头必丢）→ 提供方公开透传＋(j)；C（重启绕过窗口）→ checkpoint 持久＋`activeRetryWindows` 重建＋(i)。三条均可判红。满足。

## 3 INC-03 闭合判定 —— **闭合**

- `plan.md:163-172`：恢复顺序唯一化为「先失效再停止」——步骤 1 内容变更检测（不一致 → `updateFingerprint`＋`resetAttempts` 原子执行，**旧 verified/跳过行与由它们得出的停止决定一并撤销**，从首站重查用新 md5；一致则无操作）；步骤 2 `applyStopRule` **只消费步骤 1 之后仍存活的、当前指纹对应的 queried 行**；`plan.md:172` 明写「旧内容换新后此处读不到旧 verified——不保留过期停止决定」。
- 接管注释同步（`plan.md:233`）；§6.5 段4 增合并断言「已核实旧图同路径换内容后恢复：旧核实/停止先被撤销、不保留旧停止、从首站重查新内容（§2.6 先失效再停止，与未决图换内容同断言合测）」＋用例「526 已核实图换内容后恢复重查」（`plan.md:482`）；段6 补「在停止消费**之前**执行」（`plan.md:484`）；段8 重写为「先失效再停止」双事实（未换内容已核实图零请求＋换内容重查）（`plan.md:486`）。
- 反例重放（二审 INC-03）：X 已核实→同路径换 Y→重启 → 步骤 1 撤销 X 全部行 → 步骤 2 读不到 verified → 不保留过期停止 → 从首站重查 Y；未换内容 → 步骤 1 无操作 → 步骤 2 照常零请求。「禁发」与「重查」不再互斥，由合并断言同时覆盖。满足。

## 4 INC-04 闭合判定 —— **闭合**

- 「恰七条」硬编码零残留（grep 复核）；§6.3 段8 与 §6.4 段8 统一为「权威集合＝§2.11 全部方法×路径行（含 reverify），node:test 反射断言与该清单逐一比对，多/少一条即红，不在此硬编码数量」（`plan.md:457,471`）——同一事实（端点全集）只由 §2.11 一处表示。
- 新端点消费证据：§2.11 reverify 行补指针「消费证据：§6.5 段4/段9 用例」（`plan.md:275`）；前端 `reverifyReverseSearchImage`（`plan.md:296`）；O02 同步——App/ArtistPanel 职责行补「消费证据＝§2.12 契约＋§6.4 段5 e2e 用例」（`plan.md:367,369`）、GroupList 职责行改「四个固定分区（unverified/conflict/failed/inProgress）」（`plan.md:378`）。满足。

## 5 §3.3 影响段落实（逐组核对）

| 影响组 | 落实证据 |
|---|---|
| 522-7 作者类型映射＋缺席 | `plan.md:426`（类型映射＋author:null 断言）＋`plan.md:455`（缺席展示） |
| 522-10 窗口断言 | `plan.md:429`（(g)—(j) 四断言＋四用例名） |
| 523-6 窗口持久指针 | `plan.md:442`（以段10 (g)—(i) 为权威，不重复计用例） |
| 524-6 作者缺席展示 | `plan.md:455`（author:null 如实展示用例） |
| 524-8/525-8 权威集合 | `plan.md:457,471`（§2.11 唯一权威集合） |
| 526-4/6/8 先失效再停止 | `plan.md:482,484,486`（合并断言＋唯一顺序） |
| 526-9 限流恢复指针 | `plan.md:487`（窗口持久断言指针） |

七组全部落实；48 段表格无删段（本轮改动均为行内增改）；O01 编号口径已按机检 48 段执行（整改报告引用 522 段7 正确）。

## 6 结构四子条全量核

- **依赖接口不依赖实现：PASS。** 提供方增量均为可选且「既有调用方零改动」（`plan.md:360`）；Yande 限流头经提供方公开字段透传，消费方不读内部响应；`tagTypes`/`retryAfter`/`activeRetryWindows`/`retryAfterMs` 各有具名消费方（适配器映射 `plan.md:86`、§3.1 调度 `plan.md:318`、resumeAll `plan.md:363`）；无深引用。
- **单一职责：PASS。** 无新文件；§4.1 行同步（`plan.md:342` tagTypes/retryAfter 增量、artistTags 已除名）；每文件仍一句职责。
- **组合优先于继承：PASS。** 全文无新增 `extends`。
- **状态纪律：PASS。** §3.1 RS/RUN 行更新（blockedUntil 绝对截止＋重建语义）仍登记在案、读写者不变；`activeRetryWindows` 是 RS/REPO（已登记持有者）的只读导出，非新模块级可变状态；豁免名单不动。
- **单文件 20 KB：PASS。** 方案为 md 不在钩子内；§6.6 gate 后缀口径不变；无压缩/生成/`--no-verify`/上调阈值表述。

## 7 I1—I4 逐项表态

- **I1 改动完备性：成立。** INC-01…04＋O01/O02＋§3.3 七组影响段均有对应改动行（§1—§5 各条）；本审通读改动区未见未申报行段。
- **I2 红→绿复现：成立。** 二审 r1 的 INC-01 反例（普通 tags 无法得类型资料、塞 Danbooru 字段即假）、INC-02 反例 A/B/C、INC-03 反例（旧核实＋换内容）、INC-04 反例（交付 reverify 后旧断言必红）在新文本下全部转绿（各条反例重放）；Yande 协议真实性经冻结原件 `:7362/:7366/:7370` 实证。
- **I3 消费端反证：成立。** 下游同步完整：§2.4→§4.1（`plan.md:342`）/§4.2（`plan.md:360`）/§5（`plan.md:391`）/§3.1（`plan.md:318`）/main.js（`plan.md:363`）；assess/verify/state/grouping 契约未动（§2.5 逐行复核一致）；验收断言均为追加、无一失效；provider 两项增量均「既有调用方零改动」。§2.6 状态机摘要行（`plan.md:159`）未列 retryAfter 字段——该行显式标注「见 §2.9」，权威写契约在 §2.9 完整（`plan.md:238`），不构成双表示，降观察 O2。
- **I4 增量资格（派单特别判定）：状态取值未再变，条目结构有变——下一轮须全量。** 本轮 imageState 仍六值（`plan.md:191,262`）、rs_attempt.state 两值、reason 枚举、verdict 四值、四桶均未变；但**条目结构/接口面新增**：checkpoint queried 形状增 `retryAfter` 字段（`plan.md:238`）、提供方 search 返回形状增 `tagTypes`/`retryAfterMs`（`plan.md:65-72`）、提供方新增可选请求协议（includeTagTypes 变体）、通道新增导出 `retryAfterMs`（`plan.md:31`）、仓储新增导出 `activeRetryWindows`（`plan.md:254`）、恢复顺序协议重构（先失效再停止，`plan.md:163`）。按 `ledger/README.md` I4 触发线（新增判据、改条目结构、改状态取值即作废增量），本轮改动命中「改条目结构／新增判据」——**下一轮审核必须为全量**（覆盖上述新结构与新接口；与二审 r1 INC-05 的「须覆盖新结构/状态的全量二审」要求一致）。本报告明确记录此判定；本增量 PASS 不替代全量终局闸。

## 8 观察项（不占 FAIL，共 3 条）

- **O1｜tagInfoMap 锚点行号偏差**：`plan.md:80-81` 与 §5 行（`plan.md:391`）引「:7346 起 tagInfoMap／artist 键 :7347」，冻结原件实测 `tagInfoMap` 在 `:7352`、`artist` 键在 `:7354`（`:7362—7370` getPostDetail 锚点精确无误）。实质成立、行号差 6 行；建议施工前把两处行号改为 ：7352/:7354，防二审按引注复核对不上。
- **O2｜§2.6 状态机摘要行未列 retryAfter**：`plan.md:159` queried 形状摘要缺 `retryAfter` 字段（权威契约 §2.9 `plan.md:238` 已含，且摘要行显式「见 §2.9」）；建议同步摘要行，杜绝后续轮次按摘要行读出旧形状。
- **O3｜resetAttempts/reverify 与限流窗口的交互未定义**：窗口随 attempt 行持久（`plan.md:239-240`）；`resetAttempts`（内容变更）与 `reverify`（人工重验）清空行后，重启重建的窗口随之消失——若该行是某来源唯一带窗口的行，重启后可能早于原截止重查。内容变更本就强制重查新内容、reverify 是用户授权动作，语义上可接受；但「清行是否同时解除限流窗口」应显式定义（推荐：清行即解除该来源由本行承载的窗口，并在 §2.9 注明「窗口生命周期随行」），避免二审按「窗口未到期不丢」的字面（`plan.md:318`）判新缺口。

## 9 结论

INC-01/02/03/04 逐条闭合（各给方案：行＋反例重放＋冻结原件实证）；§3.3 七组影响段全部落实；O02 落实；结构四子条全量 PASS；I1—I3 成立；**I4：本轮改条目结构（checkpoint/提供方返回形状增字段、新增通道与仓储导出、恢复顺序协议），状态取值未变——下一轮须全量二审，本增量 PASS 不替代全量终局闸**；观察 3 条（锚点行号、摘要行同步、窗口清行语义）不阻断。

B09_PLAN_FIRST_REVIEW_R5_INCREMENTAL: PASS/3
