# B09 施工方案 · 一审全量 r10 报告

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：功能完整／模块化（四子条＋单文件 20 KB）／禁止补丁套补丁／禁止给不存在的东西加判定、校验／必须留下良好的修改空间。审核对原件：义务段原文以 `artifacts/B09/rule-table.md` 原文列为判据（机检分解 `D:/tmp/b09-obligations.md`），不以此方案文档自洽为判据。历史裁决（B01—B12、R3-*）只作定位，结论均回 `rule-table.md`、义务表与源码重推。

## 0 指纹核对

| 口径 | 派单要求 | 实测 | 结论 |
|---|---|---|---|
| 整文件 | 144031 B / 913 LF / `eed9321f…059c6b1d` | 144031 B / 913 LF / `eed9321f632b394b3dac5ca70a42259de0a5689c6a115e1ed8f37e0a059c6b1d` | 命中 |
| 正文（去末行及前导 LF） | 143920 B / 912 行 / `de92c1cd…3c4c99` | 143920 B / 912 行 / `de92c1cddbc4a135b969dc55fd26512c3fa176a75aa514b53cdcd8e3a13c4c99` | 命中 |
| 末行自指 | `PLAN_B09: DONE bytes=143921 lines=912 sha256=6ca3f32a…` | L913 逐字段一致 | 命中 |

三项全命中，指纹核通过；被审对象与整改 r10 收口候选一致。对比基线 r7 全量 97910 B 已被整改放大至 144031 B（公开签名、checkpoint 守卫、`rs_image.epoch`、`closed` 状态、两条核对判据等 I4 面扩写），按派单走全量。

## 1 全量覆盖

### 1.1 覆盖表（逐 seq）

| seq | 规则ID | §1 落点 | §6 断言名 | 义务段对应 | 结论 |
|---|---|---|---|---|---|
| 522 | G-CAND-543 | §1 行1：12 个落点文件（source-order/policy/scan/sources/三适配器/http-get 增量/0NN 迁移） | §6.1 段1—12，12 行用例名齐 | 12 段（段3 `rule:`、段12 effectiveness 为元数据，表中显式「—」不冒充断言） | 齐 |
| 523 | G-CAND-544 | §1 行2：runner/assess/state/repository | §6.2 段1—8，8 行用例名齐 | 8 段（段2 topic、段3 `rule:` 元数据「—」） | 齐 |
| 524 | G-CAND-545 | §1 行3：grouping/repository/routes/前端三件/group-model | §6.3 段1—9，9 行用例名齐 | 9 段（段2、段3 元数据「—」） | 齐 |
| 525 | G-CAND-546 | §1 行4：routes（view-artist 只读）/GroupList/PanelHeader/ArtistPanel | §6.4 段1—10，10 行用例名齐 | 10 段（段2、段3 元数据「—」；行4「只针对所点分组」承载 choice 内「只针对本次明确点击＋无隐式建档」内容） | 齐 |
| 526 | G-CAND-547 | §1 行5：repository（裁剪与恢复）/runner（检查点）/scan（指纹）/0NN | §6.5 段1—9，9 行用例名齐 | 9 段（段2、段3 元数据「—」） | 齐 |

对账：义务表头 `EXPECTED=5 EXTRACTED=5 MISSING=0`、`SEGMENTS_TOTAL=48`；方案 §6 五张表恰 12+8+9+10+9=48 行。逐行结论见 §1.2。缺一即阻断——本轮无缺口。

### 1.2 义务段逐段结论（48/48）

每行：判法落点（方案行）＋验法载体＋判定。元数据段（choice/topic/`rule:`/effectiveness）按既定口径不设独立断言，只核方案无复述原文。

**seq 522（12 段）**

| 段 | 判法落点 | 验法载体 | 结论 |
|---|---|---|---|
| 1 choice | L33—36 `SOURCE_ORDER` 冻结三站；L755—763 单 M | 「522 顺序常量为321且冻结」 | 齐（321 反序＝Y→IQDB→Sauce，与原文 1=Sauce/2=IQDB/3=Yande 反向一致） |
| 2 topic | L774（folderPath 存原文，L506） | 「522 会话保留原始文件夹路径」 | 齐 |
| 3 `rule:` | 字段名元数据，表中显式「—」 | — | 齐（不复述原文） |
| 4 撤销 G19 | L776（库外路径可建会话、不校验 libraryRoot） | sessions.test「522 库外文件夹可建会话」 | 齐 |
| 5 混合画师 | L777（两画师两分组、不按父目录） | grouping.test「522 同文件夹混合画师不按父目录归组」 | 齐 |
| 6 321 顺序 | L412 逐图 `for source of SOURCE_ORDER` | runner.test「522 逐图按Y→IQDB→SauceNAO调用」 | 齐 |
| 7 出处可信度 | L779（index_only 判定链＋attempt 落账＋yande indexUrl/tagTypes/sourcePostId＋iqdb 恒空＋sauce 三态＋returnedUrls＋uid 正例）；S-22 L882 | assess.test 9 例 | 齐（「单个图库转载命中不可宣称」由 S-22 ≥2 独立观察位逐字落实） |
| 8 只读不导入 | L780（他域全表逐值快照＋文件 mtime/sha256 不变＋rs_* 外零写入） | sessions.test「522 全流程他域逐值零变更」 | 齐 |
| 9 旧脚本隔离 | L781（rg 三词 src/ 零命中＋523-7 fs 写零调用 L796） | legacy-isolation.test | 齐 |
| 10 接入状态 | L782 (a)—(p)：导出面反射、常量消费、免费/无限零命中、并发 1、minInterval、越界零请求、两种 Retry-After、窗口跨重启、yande 直通、三条清空不触碰窗口、关闭在途交错、access_disabled 零外发、307 零字节；SauceNAO 凭据缺口如实登记（L114—119、L889） | assess/runner/persistence/adapters 四测试文件 | 齐（缺口闭合前 522-10 接入子项不得回填已实现——L889 同步登记） |
| 11 后发定案 | L783（停止/分组/入口/留存四落点） | 见 6.2—6.5 对应用例 | 齐 |
| 12 effectiveness | 元数据「—」 | — | 齐 |

**seq 523（8 段）**

| 段 | 判法落点 | 验法载体 | 结论 |
|---|---|---|---|
| 1 choice | L790 核实即停；§2.6 步骤 3 L446—447 verified 即写停查行跳出 | 「523 核实后停止后续来源」 | 齐 |
| 2 topic | 主题句元数据「—」 | — | 齐 |
| 3 `rule:` | 字段名元数据「—」 | — | 齐 |
| 4 依序＋即停 | L793：首站真实契约正例（两帖同指＋页锚定）＋中断恢复零请求＋单帖声明红例 | runner.test 4 例 | 齐（红例挡点＝§2.5 步骤② L321—333 `source_claim_unsupported`） |
| 5 区分匹配与原创 | L794：九类拒核理由全具名＋R3-B01/R3-B02 反例输入＋正例口径＋冲突/同作品多写法区分 | runner/assess 18 例 | 齐（「主页/未登记不核实」挡点＝verify.js 前置判定 L298—313；「落点换页」挡点＝L348—367；「跨平台证据」挡点＝L304—310） |
| 6 耗尽/受限/异常 | L795：unavailable→failed 桶区分；verify_temporary/read_failed/page_unreachable 三类分离；requires_login 经 outcomeFromResponse 映射入口不漏；窗口持久以 §6.1 段10(g)—(i) 为权威不重复计用例 | runner.test 5 例 | 齐（映射单点＝`src/server/platform/failure.js` outcomeFromResponse，实测 2xx 也入映射、`x-requires-login` 在 status 判定之前） |
| 7 继承安全范围 | L796：`fs` 写方法 reverse-search 全目录零调用＋522-8 全表快照共同证明 | legacy-isolation.test＋sessions.test | 齐 |
| 8 不扩大本题范围 | L797：停止判定只在 assess.js；展示不锁定 | 「523 停止判定单一实现」 | 齐 |

**seq 524（9 段）**

| 段 | 判法落点 | 验法载体 | 结论 |
|---|---|---|---|
| 1 choice | L803 默认按已核实画师分组 | 「524 默认按画师分组」 | 齐 |
| 2 topic | 主题句元数据「—」 | — | 齐 |
| 3 `rule:` | 字段名元数据「—」 | — | 齐 |
| 4 分组与计数 | L806（images.length 真实计数，L491 不另存计数列） | grouping.test「524 组内数量等于真实图片数」 | 齐 |
| 5 仅可靠身份归组 | L807：四桶恒在＋页身份 key 单点＋核实充分条件四件套（同图事实/作者一致/落点绑定/命名空间）＋同名异 UID 冲突＋同 UID 异名同组＋Sauce 全链正例 | grouping.test 10 例 | 齐（核实充分条件与 verify.js 判据同源——两条核对判据 L807—808 的实现归属点在 §4.1 verify.js 行 L695 具名） |
| 6 逐图留证 | L808：relPath/缩略图（raw 指纹边界 409）/逐来源 attempt/returnedUrls 全量/inProgress 留视图 | groups.spec 6 例 | 齐（raw 边界挡点＝§2.11 L583—586） |
| 7 继承来源与停止 | L809（分组不改顺序、只吃 verified） | 「524 分组只吃已验证项」 | 齐 |
| 8 不借分组建库 | L810：身份表逐值快照＋端点清单穷举（§2.11 唯一权威，反射断言） | view-artist.test＋routes.test | 齐（G14 批量端点不可能存在于清单外） |
| 9 归属交接 | L811（入口依 525、留存依 526） | 「524 不实现入口与留存」 | 齐 |

**seq 525（10 段）**

| 段 | 判法落点 | 验法载体 | 结论 |
|---|---|---|---|
| 1 choice | L817 手动「查看画师」按钮 | groups.spec「525 分组行有查看画师按钮」 | 齐 |
| 2 topic | 主题句元数据「—」 | — | 齐 |
| 3 `rule:` | 字段名元数据「—」 | — | 齐 |
| 4 只针对所点分组 | L820：页面打开/搜索完成零身份写入、点击才发一次 view-artist（承载 choice 内「只针对本次点击＋无隐式建档」） | 「525 打开页面零写入、点击才发一次」 | 齐 |
| 5 已存在绑定 | L821：权威组定位（§2.11 L587—604）＋(platform, accountUid) 双字段＋0/1/≥2 三态＋陈旧 key 404＋G534 过滤保护 | view-artist.test 6 例＋groups.spec 3 例 | 齐（跨平台同号不命中挡点＝§2.11 L596—598；stale 挡点＝L592—593） |
| 6 尚未登记 | L822：panelPrefill 取组字段＋既有 setPanelSearch/applySearch 单点触发＋originalUrl 不进 /api/identify（identify.js:47—55/profile.js:22—29 实测只反解主页形态）＋回执清空＋单图候选纯前端 | groups.spec 6 例 | 齐（不新建第二套注册系统、不按图片标签绑 UID——B06 候选只预填） |
| 7 存疑与多候选 | L823：三桶分组行无按钮＋ImageEvidence 候选入口仅预填＋conflict 组展示冲突事实 | groups.spec 3 例 | 齐 |
| 8 G14 与只读边界 | L824：端点清单穷举＋account 表逐值不变 | view-artist.test 2 例 | 齐 |
| 9 继承前序 | L825（view-artist 只读 522/523/524 产物） | 「525 入口不改变来源顺序与停止条件」 | 齐 |
| 10 只读审计 | L826（vendor/ 零引用） | 「525 不引用旧项目文件」 | 齐 |

**seq 526（9 段）**

| 段 | 判法落点 | 验法载体 | 结论 |
|---|---|---|---|
| 1 choice | L832 只持久未决与未完 | 「526 只持久未决与未完」 | 齐 |
| 2 topic | 主题句元数据「—」 | — | 齐 |
| 3 `rule:` | 字段名元数据「—」 | — | 齐 |
| 4 持久范围 | L835：verified 裁剪＋未决保留＋三入口（显式 close/pagehide＋路由离开双路 beacon/接管）＋启动清扫＋两处停机边界＋reverify 端点＋换内容撤销旧核实 | persistence.test 9 例＋lifecycle.spec 4 例 | 齐（三入口唯一关闭事务＝closeSession 本体 L542—544；清扫集 open/idle 与 resume 集 running 互斥 L538—541/L553） |
| 5 已决不留历史 | L836（关闭后 rs_image 无 verified 行、打开期间可读） | 「526 已决结果关闭后不累积」 | 齐 |
| 6 未决如实保留 | L837：failed 原因与已访问来源保留＋unverified 不写成 failed＋内容变更唯一算法在停止消费之前（§2.6 步骤 1→2 先失效再停止）＋unavailable 重查 upsert | persistence.test 5 例 | 齐（唯一算法＝S-08 L868：无 mtime 短路、任一字段不同即换） |
| 7 只限本域 | L838：.yande_state.json 未读写＋他域逐值快照 | persistence.test「526 全流程他域逐值零变更」 | 齐 |
| 8 前序保留 | L839：恢复先失效再停止＋applyStopRule 只消费当前指纹对应证据＋未换内容已核实图零请求 | 3 例 | 齐 |
| 9 工程细节归验收 | L840：幂等/检查点/内容检测/重核（单次 epoch+1、accepted=false 中止、旧 run 不推进、下次从首站）/来源间换图同 buffer（iqdb runner 级＋sauce 适配器级，理由 L765 具名）/raw 恒 409 | persistence.test 10 例 | 齐（409 语义单点 §2.11 L607；sauce 时序载体与 SOURCE_ACCESS 判定不冲突——生产不发 sauce，契约由适配器级断言承载） |

### 1.3 依赖标注

- `@Bxx` 指向：§1 注「持久化基线 depends @B05-M5（迁移 017/018 落地序，见 S-12）」＝真实批次真实依赖点；§5 行 12 显式 `阻塞（B05 M5 落地后可排）`，S-12(b) 附件「B05 M5 未交付前 B09 持久化层不得开工」。其余 11 行均 B02/B03 既有或本批新增，无缺提供方行（对照 B05 M2 教训 L759）。PASS。
- 未交付项归属：本批五 seq 全部本批实现，无 `待依赖` 行遗留；唯一外部依赖已登记在案。PASS。

## 2 结构面（I4 全量口径）

**§3 状态持有者表**：`RS/REPO`（四表，读者 RS/GROUP 经 viewOf、RS/ROUTES、RS/RUN；写者仅导出函数；无内存副本）与 `RS/RUN`（activeSession/queue/lastRequestAt/blockedUntil——值源 receivedAt＋retryAfterMs、与 minInterval 取 max、持久化经 saveSourceBackoff 响应到达即写且先于关闭检查）两行齐；沿用表（withTransaction、proxyAgents LRU、stream/store、identity repository 只读增量）齐；§3.3 明确不持有清单齐。`contentIdentity` 为逐图函数实参、verify.js 工厂 origins 为数据配置——均非模块状态，登记口径正确。

**§3.1a 新增状态值（四要素）**：

| 状态值 | 定义处 | 唯一写者 | 读者 | 缺席语义 | 结论 |
|---|---|---|---|---|---|
| `rs_image.epoch` | 0NN 迁移列默认 0 | resetAttempts（单次 +1，内容变更与 reverify 都经它，同事务） | saveAttempt 守卫、imageEpoch（runner 开图读一次整图恒用） | 无缺席态 | 齐 |
| `rs_session.status='closed'` | 0NN＋§2.10 | 关闭事务路径（closeSession 本体；接管/清扫复用） | pendingSessions/resumeAll 恢复集排除、reverify 409 资格、runner 两处停机检查、GET 视图 | 缺席即 'open'（建表默认） | 齐 |
| saveAttempt epoch 守卫 | §2.9 内部语义 | —（判定逻辑随写入执行） | runner 经 `{ accepted }` 消费，拒绝即中止剩余来源 | — | 齐 |

`running`/`idle` 的唯一写者与写入时机未逐值登记（语义已由 §2.10 枚举、§2.9 恢复集、§6.5 段9「idle＝完成态可重核、仅 closed 拒绝」钉住，唯一可解为 runner 经 setSessionStatus 写）→ 观察 O-F10-3。`stale_group` 非持久状态（routes 派生拒绝），定义处 §2.11 齐、后端读者（不查身份仓储、不预填）齐、前端消费留白 → 观察 O-F10-4。

**§4 职责列**：15 个服务端文件＋12 个增量行＋4 个前端文件，每文件一句职责、无「还…还…」复合句；抽查对照实际契约（verify.js L695＝§2.5 判据集合；runner.js L697＝§2.6 五项职责；repository.js L699＝§2.9 全部方法；policy.js L700＝§7 全部常量）一致。PASS。

**§5 依赖顺序**：12 行全部可排或显式阻塞；新增状态值跨 §3.1a/§2.10 落点齐。PASS。

**具名导出消费方核对**（判定要求 4）：三适配器工厂←sources.js；createSources←main；assess 三导出←runner/grouping（imageStateOf 派生经 assessSourceResult）；SOURCE_ORDER←runner/state/sources；isIndexChainUrl←assess/selectVerifyTarget；firstPendingSource←runner（L448）；httpPostForm/retryAfterMs←三适配器（probe-runner 迁移后）；httpGet←verify.js；scanFolder/viewOf/fingerprintOf/updateFingerprint/resetAttempts/closeImage/closeStaleSessions/closeSession/pendingSessions/activeRetryWindows/saveSourceBackoff/saveAttempt/imageEpoch 均有具名调用点。两处留白：`imageStateOf` 的具名消费方（唯一可解为 grouping.js——由 §8.1③「状态只在 state.js」与 §2.8 四桶强制）→ O-F10-1；`scanFolder` 的调用点（唯一可解为 POST /sessions 路由层先扫后 `createSession({ folderPath, images })`）→ O-F10-2；`setSessionStatus` 的 running/idle 写者 → O-F10-3。三处均可由既有契约唯一解出，无死导出，不构成阻断。

## 3 关键面 ①—⑦

**① 同图证据链**：待搜图字节 ↔ 作品 ↔ 原创出处三层闭合——字节事实唯一来源＝Yande md5 精确命中（S-22 L882：`tags:'md5:…'` 命中即逐字节同 md5）；作品＝命中帖（sourcePostId 分组，每帖恰一个独立观察位）；出处＝post.source 原文声明（claims，同帖多 tag 不重复计数）；核实门槛＝被核身份 ≥2 独立观察位同指（yande 候选：自身帖占其一，须另有独立帖——522-7「单个命中不可宣称」逐字落实；非 yande 候选：任一 md5 帖同指即成对）。四条缺席语义全具名：`source_relation_unconfirmed`（无 md5 帖）／`source_claim_missing`（声明全不可解析）／`source_mismatch`（同指为零，仅非 yande 可达——如实登记）／`source_claim_unsupported`（同指 ≥1 但观察位不足 2）。`confirmed` 字段残留检查：全文仅剩 `source_relation_unconfirmed` 理由串与 §8.1④ 的删除声明，无读者布尔字段。闭合。

**② 首站核实**：假 Pixiv 接线＝`createCandidateVerifier({ origins })` 数据注入（O-F7-4），生产零参取 policy 冻结 origin，测试注入假站 origin 走真实 socket（L268—275）；真 socket 正例＝§6.2 段4「假 Yande md5 两帖同指＋假 Pixiv preload 元数据」三段证据，不借改写输出形状。残留无条件双字段比较检查：全文「双字段」六处全部带条件（「uid 存在＝双字段一致、uid 缺席＝页锚定产出」×5；view-artist 查询谓词 (platform, accountUid)×1）；「同源自比」两处均为删除声明。删净。

**③ 故障与发送边界**：`requires_login`＝响应先经 outcomeFromResponse 统一映射再分流（L336—344，可读 2xx 也在映射内）——与 `failure.js` 实测一致（requiresLogin 头判定先于 status 分支，2xx → 'ok' 进正文解析）；307 跨 origin 零外发＝httpPostForm `redirect:'manual'` 不追跳转、POST 字节不离开目标主机、`redirectedOffDomain` 按 Location origin 比较、307 经映射落 `http_307` unavailable（§2.1 L21—26、§6.1 段10(p)）；SOURCE_ACCESS 前置＝发送前 `false → 不调用适配器、零 POST、not_queried(access_disabled)`（L422—423、段10(o)）。闭合。

**④ 冲突与等价关系**：name/host 冲突＝selectVerifyTarget 按 WORK_PAGE_FORMS 解析互不相同作品身份 ≥2 产出 conflicts[]（每身份一条代表声明，uid:* 与 name:*/host:* 都如实登记；同一身份多声明原文不互判冲突——原文不是作品身份）；作品等价关系单点＝WORK_PAGE_FORMS 解析器（selectVerifyTarget、verify.js 步骤②、落点绑定三处共用，B05 单一实现）；URL 原文不作身份（差异只留证）。§2.7 conflict 桶唯一来源＝conflicts[]（verdict 四值不变）。闭合。

**⑤ 生命周期**：三入口（显式 close／pagehide＋beforeDestroy 双路 sendBeacon——main.js:51—55/70—72 实测只换组件不卸载文档／同 folderPath 接管：已决裁剪＋未决含 epoch 迁移、关闭复用 closeSession 同一事务、迁移不改 epoch）＋启动清扫 closeStaleSessions（open/idle 遗留、running 留给 resumeAll、幂等）＋两处停机边界（发送前 L425—426、来源推进前 L444—445）＋epoch 守卫制止旧 runner（开图读一次整图恒用 L437—438、accepted=false 中止剩余来源不写停查行 L440—443、reverify 单次 +1 L545—547）。关闭在途交错四事实齐：窗口先落库（先于关闭检查与 checkpoint，R3-B04）、同代 checkpoint 可落、换代被拒、关闭检查随后中止。闭合。

**⑥ 记账**：`retryAfterMs` 单一权威＝http-get.js 新导出（秒数/HTTP 日期两形状，缺席→null），probe-plan.js:74—80 实测为本体迁移源、本体删除、probe-runner.js:15/78 改 import 并留 `?? 0` 业务默认；三适配器顶层 import；yande 经提供方公开 retryAfter 透传（§4.2 yandere.js ② 失败分支增量，现状 getJson 失败返回无 headers——增量已显式登记）；blockedUntil 绝对 epochMs＝receivedAt＋retryAfterMs，saveSourceBackoff 唯一写口、rs_source_backoff 与图片行生命周期分离、三条清空路径不触碰。出网 gate 四行＋符号断言＝§6.6/§4.2：yande-md5={retryAfterMs}、iqdb={httpPostForm,retryAfterMs}、saucenao={httpPostForm,retryAfterMs}、verify={httpGet}，与 §2.4 通道统一路线逐行一致，额外/缺席/符号变更/行删除均红。闭合。

**⑦ 断言可达性**：每 seq 至少一个红例可达且挡点可指——522：access_disabled 零 POST（挡点 L422—423）、307 零字节（挡点 §2.1 redirect:'manual'）、越界零请求（iqdb 输入边界 L120—123）、并发 1（§3.1 activeSession）、rg 免费/无限零命中；523：单帖声明不核实（挡点 L327—330）、R3-B01 评论区反例（挡点 L289—291 preload 数据仅取作者区块）、落点换页反例（挡点 L348—367）、R3-B02 跨平台反例（挡点 L304—310 链接不出网即拒核）、verify_temporary/正文结构/确认失效三分（挡点 L335—370）；524：同名异 UID/跨平台/无 UID 不进组（挡点 §2.8 L484—488）、关系未核实不进组（挡点 L807 充分条件）；525：陈旧 key 404（挡点 L592—593）、跨平台绑定不命中（挡点 L596—598）、三桶无按钮（挡点 L823）；526：同长度同 mtime 换内容（挡点 S-08 无 mtime 短路）、在途 reverify 旧结果不落账（挡点 §2.9 epoch 守卫）、换图后 raw 409（挡点 §2.11 L583—586）。全达。

## 4 观察清单（非阻断）

| 编号 | 方案行 | 观察 | 非阻断理由 | 建议 |
|---|---|---|---|---|
| O-F10-1 | L454（imageStateOf 定义）；§2.8 L476 | `imageStateOf` 的具名消费方未逐字登记（四桶派生需要它，但 §2.8/§8.1② 依赖链未点名 grouping.js） | 消费方由 §8.1③「状态只在 state.js」＋§2.8 四桶唯一强制解出，不存在第二合法写法，无死导出 | 在 §2.8 或 §8.1② 依赖链补一行「grouping.js 消费 imageStateOf」 |
| O-F10-2 | L55（scanFolder）；L498（createSession({ folderPath, images })）；L576（POST /sessions） | POST /sessions 的 images 来源（scanFolder 调用点）与 400 非目录判定所在层未逐字登记 | 由 createSession 签名强制唯一解：路由层先 scanFolder 再 createSession；接管路径不扫描（迁移行），无第二合法接线 | 在 §2.11 POST /sessions 行补一句「路由层调用 scanFolder 后建会话；路径非法/非目录 400」 |
| O-F10-3 | L567（枚举）；L527（setSessionStatus）；L840（idle＝完成态） | `rs_session.status` 的 `running`/`idle` 唯一写者与写入时机未进 §3.1a（该表只登记 closed/epoch/守卫） | 语义已钉：running＝恢复集（L553）、idle＝完成态可重核（L840，409 仅 closed）；写者唯一可解为 runner 经 setSessionStatus；「526 idle完成态可重核」用例本身逼出 idle 必须可达，不存在无写者歧义 | §3.1a 补一行 running/idle：写者＝runner（start 置 running、run 完成置 idle） |
| O-F10-4 | L592—593（404 stale_group） | `stale_group` 404 的前端消费行为（GroupList 对 view-artist 404 的展示）未在 §2.12 登记 | 后端语义完整（不查身份仓储、不预填、随 attempt/接口留证）；集成断言「525 陈旧或异会话组key不触发定位」已覆盖判定面；前端展示属 UI 细节，不产生错误写入或错误归组 | §2.12 补一句 view-artist 404 的提示行为（真实提示、保留列表位置，与 G534 同口径） |
| O-F10-5 | L794（「523 出处声明不一致不核实」）；L895（④ 无不可达分支声明） | `source_mismatch` 在当前 SOURCE_ACCESS 生产态下 runner 级不可达（yande 自身帖声明恒同指、iqdb 恒 originalUrl:null、sauce 接入关闭），该用例载体未像「523 同一作品两种原文写法不互判冲突」那样显式括注钉在纯函数层 | 分支非死码：sauce 启用后（凭据缺口闭合翻转常量唯一动作，L119）即达；§6.2 段5 已有 B05 同法先例（「Sauce 接入未闭合，runner 级不可达，本例以纯函数层为载体」）；施工照该先例落 assess.test.js 即可达，不产生契约矛盾 | 给「523 出处声明不一致不核实」补同款载体括注（assess.test.js 纯函数层） |

## 5 五项最高要求逐条表态

1. **功能完整**：成立。5 seq／48 义务段逐段有判法落点与可运行断言（§1.2 逐行）；五项 gate 全定义（§6.6：node --test fail 0、e2e 全绿、CODE_COUNT=0、四校验器 PASS、白名单四行＋符号断言）；未交付项唯一依赖 @B05-M5 在案（§1.3）；缺口如实登记不冒充（S-01 真实站点不作证据、SauceNAO 凭据缺口闭合前不得回填已实现——L889 同步登记）。
2. **模块化**：成立。依赖单向（§8.1② 链＋白名单四行符号面）；领域可脱离 UI（六类纯函数单测不挂组件）；接口依赖（工厂/实例签名两层反射、view-artist 只消费公开组字段）；单一职责（§4 逐文件一句、抽查与契约一致）；组合优先（无新增 extends，全工厂注入＋具名事件）；状态纪律（§3/§3.1a 登记，contentIdentity/origins 为实参与数据配置）；单文件 20 KB——ArtistPanel 现 18,840 B 实测＋预算 ≤700 B＝19,540 <20000，超限预登记拆分边界 O-F7-2，新文件均小体量，预拆在方案期完成。
3. **禁止补丁套补丁**：成立。每规则单权威（顺序/停止/状态/归组/表写/出网/换算/指纹/等价关系/关闭事务/代次自增/组读面十二处单点，§8.1③）；B10 换算迁移删旧本体非兼容层；view-artist 旧前缀分派删除非旁路；迁移一份不补列。
4. **禁止给不存在的东西加判定、校验**：成立。不加设置项（S-03）；view-artist 不重复校验身份域不变量（复用 EFFECTIVE_ACCOUNT，实测 repository.js:9—10 唯一常量）；name/host 预填分支删除（权威组不可能产出）；`confirmed` 已删无读者；无相似度阈值类发明判定（S-22 只建立在真实契约上）；policy 常量均有具名消费方；三条留白（O-F10-1/2/3）均为唯一可解接线而非无调用方面，不构成本项违反。
5. **必须留下良好的修改空间**：成立。新增来源＝四处同步（§8.1⑤ L897 与 §2.4/L774 口径一致）；改停止只动 assess.js；状态不落库（S-06）、计数不落列、顺序不复制前端、三源统一形状（S-13）、Retry-After 单点、指纹与上传同一 buffer、关闭事务单点；前端 /api 出口唯一。

五项同时成立，无阻断项。

## 6 判定

全量覆盖（5 seq／48 段）、结构面（§3/§3.1a/§4/§5）、关键面 ①—⑦ 全部核毕；阻断数 0；观察 5 条（O-F10-1…5，均有唯一可解路径与建议，不构成施工歧义或行为错误）。

B09_PLAN_FIRST_REVIEW_R10_FULL: PASS/5
