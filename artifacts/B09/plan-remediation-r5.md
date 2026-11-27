# B09 施工方案 · 整改 r5 说明

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：

1. **功能完整**：本批负责的每条规则都落地，且落地有**可运行证据**（`文件:行`、测试用例名，或 `命令 + 实际输出`），不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。四子条：依赖接口不依赖实现；单一职责；组合优先于继承（新代码不得新增 `extends`）；状态纪律（全局/模块级可变状态只允许登记在案的持有者）。单文件上限 20 KB。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支。
5. **必须留下良好的修改空间**：一个小改动不牵涉太多更改；同一事实不在多处重复表示。

## 0 对象与指纹

- 对象 `artifacts/B09/plan.md`。整改起点＝二审全量 r2 送审候选（整文件 64647 B / SHA-256 `feeffae5…a7d8`）。整改后整文件实测以本报告末行 bytes/lines 为准；正文（去末行 `PLAN_B09:` 自指行）＝74888 B / 614 行 / SHA-256 `7ba1c6156ca6fffdc3e4d8e978b429f0be5d2bc5dc03c524df5f1831d8e2bb82`，与 plan.md §8.2 官方命令输出逐字段一致。
- 本报告末行口径：bytes/lines＝**整文件实测**；sha256＝整文件去掉末行自指行（末行 sha 无不动点，无法把整文件哈希写进整文件自身；口径显式声明、可复现——与 plan.md §8.2 同范式）。

## 1 逐条整改（R2-B01→R2-B05）

以下 `plan.md:N` 均指整改后行号（整文件 615 行）。

### R2-B01 正文出现作者名不再等于作品归属

- 改了什么：`selectVerifyTarget` 收紧——可归属候选＝originalUrl 非索引链＋匹配 policy.js 作品页形态表＋identityKey 为 'uid:*'（`plan.md:103-108`）；`identityOfCandidate` 分层——'name:*'/'host:*' 仅作待核实候选的展示/冲突标记、不参与已核实归组，已核实归组 key 恒 'uid:*'（`plan.md:161-173`）；`verifyCandidate` 归属核对重写（`plan.md:178-196`）：前置不出网判定（originalUrl 非作品页形态→`not_work_link`；uid 缺席→`no_attribution_evidence`），回查后要求页面**同时**含 author.name 与该来源作者 uid 的归属引用（如 `/users/{uid}`），仅任意文本同名（评论区/推荐/导航）按 `author_not_attributed` 拒核；步骤 5 注释明确三反例落位（`plan.md:126-127`）；policy.js 职责行增作品页形态表（`plan.md:414`）；§2.8 分组 key 分层（`plan.md:225-227`）；§6.3 段5 断言改「无UID候选不进已核实组」（`plan.md:513`）；§6.2 段5 增「主页链接不核实」「无归属证据不核实」断言（`plan.md:500`）。
- 为什么满足：反例 A（页面署名 Bob、正文含 Alice）→ Alice 无 uid 归属引用或 uid 引用缺失 → `author_not_attributed`，不核实不停查；反例 B（作者主页）→ 作品页形态不匹配 → `not_work_link`，不回查即拒；反例 C（同名异账号）→ 已核实组 key 恒 uid:*（异账号 uid 不同不并组），uid 缺席候选根本不核实。S-16 只保留「回查深度」选择，匹配条件不再被改称完成核实。

### R2-B02 三源真实响应契约定稿

- 改了什么：Yande——v2 根对象 `{posts,tags,votes}` 的 works 还原（body.posts 走既有逐字段映射）、成功无命中/类型表缺席/解析失败三态形状、artist 判据唯一＝`tagTypes[tag]==='artist'` 字符串等值、数值编码分支删除（`plan.md:85-101`）；IQDB——HTML 结果页归一契约（命中行/真空无命中/"No relevant matches"/结果表结构缺失→read_failed、originalUrl/author 恒空、indexUrl=命中图库 post 链接、similarity=百分比）（`plan.md:106-112`）；SauceNAO——JSON 契约（header.status!==0→read_failed、results 空+status0→真空无命中、每条 result 一候选、ext_urls 非索引链首条=originalUrl、索引链首条=indexUrl、member_name/author_name+member_id、similarity）（`plan.md:115-122`）；接入缺口如实登记——SauceNAO 无凭据可用性/额度/风控未核实（官方页 403），删「无凭据仍用公开接口」承诺，522-10 接入核实子项缺口闭合前不得回填已实现（`plan.md:123-127`、§8.1① `plan.md:608`）；§6.1 段7 补 iqdb/saucenao 映射断言（`plan.md:485`）；§6.2 段5 补「三源响应辨识」断言（`plan.md:500`）。
- 为什么满足：三源各有「原始响应→公共形状」唯一映射与真无命中/不可查询区分（假站按各自真实形状复现，经真实 fetchPosts/适配器产出）；Yande 保留 originUrl 单点、不恢复 source、不从普通 tags 猜作者；数值分支删除（不为假想协议预置映射）；未核实接入面登记为缺口而非宣告可交付。

### R2-B03 来源级限流窗口独立持久

- 改了什么：新增 `rs_source_backoff(source PK, until_at_ms)` 四表之一——saveAttempt 增 `backoff={receivedAtMs,untilAtMs}|null` 参数，非 null 时与 checkpoint 同一 withTransaction upsert 该表（`plan.md:287-293`）；保留协议——resetAttempts/reverify/closeImage/closeSession/裁剪一概不触碰（来源级限制不随图片证据清空消失，≤3 行后写覆盖、无逐图历史累积，与 526 段2 不冲突）（`plan.md:303-305`）；`activeRetryWindows` 改读该表（`plan.md:307-309`）；checkpoint 判别联合回归两形状（retryAfter 字段自图片行移除）（`plan.md:288-289`）；runner 步骤 3 同步（`plan.md:223-225`）；§3.1 RS/REPO 四表＋RS/RUN 生命周期行（`plan.md:376-377`）；迁移行四表（`plan.md:423`）；§6.1 段10 增 (k)(l)(m) 三断言——reverify→重启、内容变更 reset→重启、裁剪→重启，窗口内同来源均零请求（`plan.md:488`）；§6.5 段9 指针 (g)—(m)（`plan.md:543` 区）；S-04/S-19 同步（`plan.md:570,585`）。
- 为什么满足：反例（A 图 reverify/reset/裁剪→重启→提前重查）→ 窗口行不在图片 attempt 上，三条 (k)(l)(m) 断言逐一判红可拒；内存截止只消费 `activeRetryWindows` 权威事实，无第二层缓存；不为保窗口保留完整已决逐图历史（单来源单行覆盖式）。

### R2-B04 公开签名与白名单自洽

- 改了什么：§2.4 工厂/实例签名定稿——每适配器模块导出唯一工厂 `createYandeSource({moebooru,clock})`/`createIqdbSource({httpPostForm,clock})`/`createSaucenaoSource({httpPostForm,clock})`，实例方法面恰为 `{ search }`，`retryAfterMs` 由适配器模块顶层 import 自 http-get.js（不复制换算函数）、clock 经工厂注入实例闭包（无模块级可变量、无未登记持有者）（`plan.md:61-71`）；`createSources` 语义＝import 工厂＋注入组装（`plan.md:60`）；§4.1 三适配器/sources 职责行按工厂口径重写（`plan.md:401-404`）；§4.2 http-get 职责行补 `retryAfterMs` 导出与消费方（`plan.md:356`）；§6.1 段10 (a) 反射断言两层（模块工厂面＋实例方法面）（`plan.md:488`）；§6.6 白名单改为四行（yande-md5/iqdb/saucenao/verify）并注明与既有扫描口径（按路径扫全部 http-get.js 导入方）一致（`plan.md:556`）；§8.1② 同步（`plan.md:609`）。
- 为什么满足：白名单反例消除——yande-md5 也在登记集合内，实现该调用面不再违反本批 gate；导出断言有明确对象（模块=工厂、实例=search），注入路径全部落到已声明签名；无旁路既有守卫、无第二份换算函数。

### R2-B05 view-artist 三类输入统一分支

- 改了什么：端点入参改 `{ key, name, originalUrl }`，按 key 前缀统一分派（`plan.md:330-346`）——'uid:*'→既有只读面三态定位；'name:*'/'host:*'→无稳定定位依据、不按重名查询、直接未登记分支＋预填（按 key 前缀如实分派，不伪装成平台未识别，不新增名称绑定表）；key 缺失/null→400；前端 api 函数签名同步（`plan.md:353`）；§6.4 段5 补「仅 key='uid:*' 输入走绑定查询」、段6 补「无UID按key不查绑定直接预填」e2e 断言（`plan.md:526-528`）；S-10 重写为 key 分派口径（`plan.md:588`）。
- 为什么满足：反例（pixiv 已识别、uid=null、name 非空）→ key='name:pixiv:Alice' → 走未登记分支预填，不查绑定（不借重名定位）；三类输入语义与走向唯一且一致（定稿表④），原 :285 的互斥文字条件消除。

## 2 定稿表①：三源真实响应映射（原始字段→公共字段）

| 源 | 原始响应（锚点） | 公共形状映射 | 真空无命中 | 不可查询/正文失败 | 缺席语义 |
|---|---|---|---|---|---|
| yande | `GET /post.json?api_version=2&tags=md5:{md5}&include_tags=1` → 根对象 `{posts,tags,votes}`（冻结原件 :7362—7370 消费 result.votes/result.tags 证实） | works＝body.posts 逐字段映射（sourcePid/originUrl/tags…）；indexUrl=`https://yande.re/post/show/{sourcePid}`；originalUrl=work.originUrl；author=`{name: tagTypes[tag]==='artist' 的标签原文, uid:null}`；similarity=null | posts=[] → `ok:true,outcome:'ok',works:[],candidates:[]` | JSON 解析失败→`{ok:false,outcome:'read_failed'}`；HTTP 失败→通道 outcome＋`retryAfter` 头原文透传（§4.2②） | body.tags 缺失→tagTypes:null（作者候选全 author:null，如实缺席）；tagTypes 值≠'artist' 一律非 artist |
| iqdb | `POST https://iqdb.org/`（file）→ HTML 结果页（iqdb.org 官方公示：JPEG/PNG/GIF、8192KB、7500×7500） | 每命中行一候选：indexUrl=图库 post 链接（索引链主机）；originalUrl=null；author=null；similarity=百分比数值 | 各分段均为 "No relevant matches" → `ok:true,outcome:'ok',candidates:[]` | 2xx 但结果表结构缺失（受限/验证页）→ `read_failed`；非 2xx→通道 outcome 直通 | 命中全为索引链主机→assess 步骤4 `index_only`（本源恒不产原创候选） |
| saucenao | `POST https://saucenao.com/search.php`（file＋output_type=2＋numres=10＋database=999）→ JSON `{header,results}`（接入缺口：无凭据可用性/额度未核实，官方页 403） | 每条 result 一候选：originalUrl=ext_urls 首个非索引链 URL；indexUrl=ext_urls 首个索引链 URL；author=`{name: member_name??author_name, uid: member_id}`；similarity=header.similarity | header.status===0 且 results=[] → `ok:true,candidates:[]` | header.status!==0 → `read_failed`；HTTP 429→通道 outcome＋Retry-After 直通 | ext_urls 全索引链→originalUrl:null；member 缺失→author:null（不猜名）；正文级额度标志施工核实官方文档后映射，本方案不预置 |

## 3 定稿表②：来源窗口权威事实生命周期（`rs_source_backoff`）

| 阶段 | 行为 |
|---|---|
| 表 | `rs_source_backoff(source TEXT PK, until_at_ms INTEGER)`——0NN 迁移建表（本域四表之一）；每来源最多一行、后写覆盖前写；≤3 行、无逐图历史累积 |
| 写入 | runner 得 `retryAfterMs!=null`（429＋Retry-After）→ `saveAttempt({...,backoff:{receivedAtMs,untilAtMs}})`，同一 withTransaction 内 upsert 该表；untilAtMs=receivedAt+retryAfterMs（绝对 epochMs，§2.6 步骤 3） |
| 保留 | resetAttempts／reverify／closeImage／closeSession／已决裁剪一概**不触碰**（来源级限制与图片证据生命周期分离；不属于 526 段2 的「已决逐图历史」） |
| 删除 | 无排程删除；过期行读时惰性忽略（activeRetryWindows 按 nowMs 过滤），该来源下一次响应同 PK 覆盖 |
| 读取 | 内存 `blockedUntil`（Map<source,epochMs>）只消费 `activeRetryWindows(nowMs)`（blockedUntil 跨重启重建唯一事实源）；请求前与 minInterval 截止取 max |
| 断言 | §6.1 段10 (k) reverify→重启零请求；(l) 内容变更 reset→重启零请求；(m) 裁剪→重启零请求（同来源、窗口内）；(i) t0 得 120s→t0+1s 退出→t0+2s resume 窗口内仍零请求 |

## 4 定稿表③：公开签名表

| 面 | 签名 | 说明 |
|---|---|---|
| 通道 | `httpGet(url, opts)`（不变）、`httpPostForm(url, {fields,file,timeoutMs,headers})` | 唯一出网点；POST 为本批同文件增量 |
| 通道纯转换 | `retryAfterMs(rawValue, nowMs) -> number|null` | Retry-After 唯一换算权威（RFC 9110 秒数＋HTTP 日期）；http-get.js 具名导出 |
| yande 工厂 | `adapters/yande-md5.js`：`export function createYandeSource({ moebooru, clock }) -> { search({ md5 }) }` | 模块顶层 import `retryAfterMs`（白名单行）；依赖存实例闭包 |
| iqdb 工厂 | `adapters/iqdb.js`：`export function createIqdbSource({ httpPostForm, clock }) -> { search({ bytes, contentType, filename }) }` | 同上（import `httpPostForm`/`retryAfterMs`） |
| saucenao 工厂 | `adapters/saucenao.js`：`export function createSaucenaoSource({ httpPostForm, clock }) -> { search({ bytes, contentType, filename }) }` | 同上 |
| 实例方法面 | 恰为 `{ search }`（三源同形状 `search({ md5?, bytes?, contentType?, filename? }) → { outcome, retryAfterMs, candidates }`） | §6.1 段10(a) 反射断言两层：模块导出面恰为一个工厂＋实例面恰为 search |
| 装配 | `sources.js`：`createSources({ moebooru, clock }) -> { yande, iqdb, saucenao }` | import 三工厂＋注入组装 |
| 白名单 | 四行：`adapters/yande-md5.js`／`adapters/iqdb.js`／`adapters/saucenao.js`／`verify.js`（全部 import 自 http-get.js） | 与 `egress-whitelist.test.js` 按路径扫描口径一致（§6.6 gate） |

## 5 定稿表④：身份三类输入 → 分组 → 端点 → 侧栏

| 输入类（identityKey） | 分组走向 | view-artist（key 分派） | 侧栏行为 |
|---|---|---|---|
| 'uid:*'（platform+uid 可得，归属核对通过） | 进已核实组（key→(platform,uid)；同名异 UID 不并组、同 UID 异显示名同组） | 走绑定查询三态：0 有效行→未登记＋预填；1 行→artistId；≥2 不同 artist_id→`listConflictRows` 冲突组 | artistId→locate（滚动定位，G534 过滤保护）；未登记→prefill |
| 'name:*'（platform 已知、uid 缺席） | 不进已核实组；进 `unverified` 桶展示候选（归属证据不足不核实——R2-B01） | 不查现有绑定（不按重名查询）→ 直接未登记分支（artistId:null＋panelPrefill） | prefill 进入既有单画师核实流程（人工确认，不自动建档） |
| 'host:*'（platform 未识别） | 同上（不进组） | 同上（不查绑定、直接预填） | 同上 |
| key=null（无 originalUrl 或无 name） | 不进组（unverified 展示） | 端点 400（字段缺失语义） | — |

## 6 观察项同步

- O01：tagInfoMap/artist 键锚点修正为 :7352/:7354（`plan.md:99-100,391`）。
- O02：updateFingerprint 注释「§2.6 步骤 2」→「步骤 1」（`plan.md:296`）。
- O03：§6.1 段7 编号标注改为机检编号 522-7（业务正文第 4 条）（`plan.md:485`）。

## 7 五项要求逐条表态（第 2—5 项）

- **② 模块化。** 工厂/实例/纯转换签名全部落在已登记文件与导入路径上；适配器依赖存实例闭包（非模块级可变量、无未登记持有者）；窗口持久落 RS/REPO 四表（唯一读写者）；归属核对/身份 key/分组/端点各单一实现；无 extends。
- **③ 禁止补丁套补丁。** 归属核对落在 verify.js 既有职责、key 分层落在 identityOfCandidate 单点、窗口持久落 rs_source_backoff（域内既有仓储职责，非第二层缓存）；Yande v2 归一在原提供方职责内；无旁路既有守卫（白名单按真实导入面登记，未放宽扫描）。
- **④ 禁止给不存在的东西加判定、校验。** 数值编码分支删除（无编码表不预置）；`rs_source_backoff`/`retryAfterMs`/三源映射均有真实消费方与断言；SauceNAO 未核实接入面登记为缺口而非虚构承诺；view-artist 不存在的「恰七条」数量断言不存在。
- **⑤ 必须留下良好的修改空间。** 三源映射各留各适配器单文件；窗口事实单表单行覆盖式；身份 key 单点、分组/端点只消费 key 前缀；端点集合仍以 §2.11 为唯一权威集合。

## 8 任务契约自检

本次仅写入 `artifacts/B09/plan.md` 与本报告两个文件；按 R2-B01→B05→受影响段/观察顺序逐条落盘；未跑构建/测试/提交。

REMEDIATION_B09_R5: DONE bytes=16843 lines=103 sha256=b57ada8d930967eda00186a0281c628fc7079f9b9afa0087079a5871abc96e3d
