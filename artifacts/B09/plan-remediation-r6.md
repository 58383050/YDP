# B09 方案整改 r6（二审全量 r3 FAIL/5 → R3-B01—B05 闭合）

对象：`artifacts/B09/plan.md`（整改前正文 74888 B / 614 行 / `7ba1c615…`）。本轮按 R3-B01→B05 顺序逐条 apply_patch 落盘，每条一次写盘；§3 受影响段与 §7/§8 随改。整改后正文 82154 B / 641 行 / `d71d55a5…`（与方案末行指纹一致，经 §8.2 命令实测）。

## R3-B01 作者关系证据定稿

- 改了什么：回查匹配条件从「正文含作者名＋正文含 /users/{uid} 形态」改为「当前作品页作者元数据双字段一致」——policy.js 新增 WORK_PAGE_FORMS 定稿（pixiv：`www.pixiv.net/artworks/{数字作品ID}`，作者关系证据＝作品页 SSR 元数据 `<meta name="preload-data">` content JSON 的 `illust.{workId}.userId/userName`），新增缺席分支 `author_block_missing` 与 `not_verifiable_platform`，未登记平台如实不核实。
- 落在哪：`plan.md:191-207`（形态＋提取字段＋匹配规则＋缺席语义＋前置/响应分支）、`:147-150`（selectVerifyTarget 传候选自身 author.uid）、`:179`/`:288`（归组注释同步）、`:431`（verify.js 职责）、`:436`（policy.js 职责）、`:525`（§6.2 段5 反例输入＋作者元数据命中正例＋新增用例名）、`:611`（S-20）。
- 为什么满足：R3-B01 反例（真实作者 Bob、正文评论区出现 Alice＋`/users/123` 链接）不再满足任何 matched 条件——评论区文字不改变 `illust.{workId}.userId/userName`；正例（作者元数据双字段一致）证明不是一律拒核；未登记平台不再借「名＋链接齐备」当关系。

## R3-B02 稳定 UID 来源优先级定稿

- 改了什么：删除「uid 仅在该主机 URL 形态可稳定解析时给出」的唯一条件，改为两级优先级——①适配器响应字段（SauceNAO `data.member_id`，即 §2.4 author.uid）＞②平台用户 URL 解析（pixiv `/users/{id}`；作品 URL `/artworks/{id}` 不解析为 uid）；二者皆缺 → uid=null（仅 name key，不参与核实归组）。传递链定稿：verifyCandidate 拿到的 author.uid＝候选自身 author.uid（identityOfCandidate 单点，消费方不回填）。
- 落在哪：`plan.md:183-186`（优先级与缺席语义）、`:147-150`（selectVerifyTarget→verifyCandidate 传递）、`:510`（§6.1 段7 Sauce 标准正例 uid 入 key 断言）、`:538`（§6.3 段5 正例进已核实组）、`:552`（§6.4 段5 绑定查询 UID 来源）、`:612`（S-21）。
- 为什么满足：标准 Pixiv 输入（`originalUrl=/artworks/900001`＋`data.member_id='123'`）经优先级①得 `uid:pixiv:123`，进入回查与 `uid:*` 归组路径；同 UID 异名／同名异 UID／缺 UID 反例仍由既有 key 规则分流，无第二身份映射表。

## R3-B03 通道装配统一路线定稿

- 改了什么：选定一条真实调用路线并四处统一——httpPostForm/retryAfterMs 由 iqdb/saucenao/yande-md5 模块顶层 import 自 http-get.js（真实消费、无未用注入参数）；工厂签名收窄为 `createIqdbSource({ clock })`／`createSaucenaoSource({ clock })`（yande 另注入 moebooru）；sources.js 只 import 三工厂并传 `{ moebooru, clock }`，自身不 import 通道；反射断言两层＝模块层（动态 import 后键集）＋实例层（createSources 返回值）；白名单恰四行与真实导入面逐行一致。
- 落在哪：`plan.md:63-73`（工厂签名＋统一路线）、`:427-429`（§4.1 三行职责）、`:447`（main.js 装配链）、`:513`（§6.1 段10(a) 两层反射）、`:580`（§6.6 白名单逐行）、`:593`（S-02 重写）。
- 为什么满足：工厂注入参数全部被消费（clock/moebooru 经实例闭包进入 search），不存在未用导入、参数遮蔽或第五个导入方；gate 断言（恰四行）与实际导入面一致；装配链（组合根→工厂→实例→search）在 §4.2 main.js 行成文。

## R3-B04 关闭在途 429 的窗口落库定稿

- 改了什么：来源窗口写入时序改为「响应到达即落库」——runner 在真实响应到达时先经 `repository.saveSourceBackoff`（`rs_source_backoff` 唯一写口，自身事务 upsert）写入，再关闭检查，最后才轮到该图 checkpoint 判定；saveAttempt 去掉 backoff 参数（attempt 写入口与窗口写入口按生命周期分离）；会话已关闭也不丢弃远站已返回的窗口。
- 落在哪：`plan.md:241-245`（响应到达→落库→关闭检查→checkpoint 顺序）、`:306-316`（saveSourceBackoff 唯一写口＋写入/删除时机＋裁剪不触碰）、`:372`（close 交错语义）、`:402`（§3.1 blockedUntil 持久化入口）、`:513`（§6.1 段10 (n) 交错断言＋载体）、`:571`（(g)—(n) 权威引用）。
- 为什么满足：关闭发生在响应之前／收到响应尚未落账的交错中，窗口行先落库、checkpoint 不写——重启后 `activeRetryWindows` 能读到，同来源窗口内零请求；既有 (k)—(m) 三条保留。

## R3-B05 多 ext_urls 全量留证定稿

- 改了什么：统一候选增 `returnedUrls: string[]`（本次响应实际返回/构造的全部链接原文，原顺序、不去重、不改写）并贯穿适配器→checkpoint→证据视图；三源映射补齐（yande＝`[indexUrl, originalUrl]`、iqdb＝`[indexUrl]`、saucenao＝ext_urls 全部原文）；「保留证据」与「本次选哪个链接回查」分离——originalUrl/indexUrl 选择规则仍单点不变。
- 落在哪：`plan.md:84-86`（候选形状）、`:108`/`:112`/`:126-127`（三源映射）、`:312`（checkpoint 候选含 returnedUrls）、`:510`（§6.1 段7 多链接留证断言）、`:539`（§6.3 段6 全量展示断言）。
- 为什么满足：多索引链＋多非索引链输入经真实归一与仓储读取，未选中的 Y/T 等链接全部可追溯；回查仍只有被选中者进入 verifyCandidate（选择规则未动），无第二归一器、无额外历史表。

## §3 受影响段同步

§6.1 段7/段10、§6.2 段5、§6.3 段5/段6、§6.4 段5、§6.5 段9、§2.8 归组注释、§4.1/§4.2 职责行、§7（S-02 重写＋新增 S-20/S-21）、§8.1 ① 已随上述契约同步；48 段其余归属不变。

## 表① 作品作者关系证据输入表（S-20/R3-B01）

| 平台 | 作品形态 | 提取字段 | 正例 | 反例 | 不可核实时行为 |
|---|---|---|---|---|---|
| pixiv | `www.pixiv.net`＋`/artworks/{数字作品ID}`（官方语义：作品 ID≠用户 ID，pixiv help 235645647） | 作品页 `<meta name="preload-data">` content JSON：`illust.{workId}.userId`、`illust.{workId}.userName` | 双字段与候选一致 → `matched:true`（唯一正例＝当前作品作者区块命中） | 真实作者 Bob、正文评论区出现 `Alice`＋`/users/123` 链接、候选 Alice/123 → 元数据不因正文出现同名/链接而改变 → 拒核 | meta 缺失/content 不可解析/illust 条目缺失/字段缺失 → `author_block_missing`；不一致 → `author_not_attributed`；一律不核实 |
| 其他平台（twitter 等） | 无登记 | — | — | — | `not_verifiable_platform`：如实不核实，不借「名＋链接齐备」当关系 |

## 表② 公开签名与依赖来源表（R3-B03）

| 层 | 签名 | 依赖来源 | 说明 |
|---|---|---|---|
| 模块导出 | 各适配器模块恰导出一个工厂（`createYandeSource`/`createIqdbSource`/`createSaucenaoSource`） | — | 反射＝动态 import 后键集恰一 |
| 工厂 | `createYandeSource({ moebooru, clock })`／`createIqdbSource({ clock })`／`createSaucenaoSource({ clock })` | moebooru/clock 经注入入实例闭包 | 注入参数全部被消费 |
| 实例 | `{ search({ md5 }) }`／`{ search({ bytes, contentType, filename }) }`（方法面恰为 `{ search }`） | search 内调模块顶层 import 的通道函数＋闭包 clock | 反射＝createSources 返回值键集 |
| 通道导入 | `retryAfterMs`（yande-md5）、`httpPostForm`（iqdb/saucenao）、`httpGet`（verify.js） | `src/server/platform/http-get.js` 顶层 import | 真实消费、不复制换算 |
| 装配 | `createSources({ moebooru, clock })` → `{ yande, iqdb, saucenao }` | sources.js 只 import 三工厂并传 `{ moebooru, clock }`，自身不 import 通道 | 白名单恰四行（§6.6 与导入面逐行一致） |
| 组合根 | `src/server/main.js`：REPO→createSources（同 clock）→VERIFY→RUN | — | 装配链证明依赖由声明处注入 |

## 表③ 来源窗口写入时序表（R3-B04）

| 时点 | 动作 | 事务边界 | 约束 |
|---|---|---|---|
| 响应到达 | `receivedAt=clock()`；`retryAfterMs!=null` → `blockedUntil[source]=receivedAt+retryAfterMs`（内存） | — | 绝对 epochMs 截止 |
| 窗口落库 | `repository.saveSourceBackoff({ source, receivedAtMs, untilAtMs })` | 自身 withTransaction upsert（`rs_source_backoff` 唯一写口） | 先于关闭检查与 checkpoint；会话已关闭仍落库 |
| 关闭检查 | 已关闭 → 中止：不写该图 checkpoint、不发新请求 | — | 窗口行已落库，关闭不丢 |
| 未关闭 | `saveAttempt({ imageId, source, checkpoint })` | 与该图 checkpoint 同事务（无 backoff 参数） | checkpoint 判别联合不变 |
| 重启 | `activeRetryWindows(nowMs)` 读 `rs_source_backoff` 重建 blockedUntil | — | 断言＝§6.1 段10 (i)(n)；(k)—(m) 保留 |

## 五项表态（最高要求第 2—5 项）

- 第 2 项（模块化）：不违反——通道依赖单一 import 面、工厂/实例签名闭合、装配链单向（main→sources→adapters）；WORK_PAGE_FORMS/UID 优先级/窗口写口各归既有职责（policy.js/assess.js/repository.js），无新模块级可变状态；本轮只改方案文档，未新增代码文件，不触及 20 KB 机检面。
- 第 3 项（禁止补丁套补丁）：不违反——归属核对、UID 优先级、窗口写口、多链接留证各只有一个权威实现（verify.js＋policy.js、identityOfCandidate、saveSourceBackoff、统一候选 returnedUrls），均为改既有职责而非覆写/旁路/兼容层；saveAttempt 与 saveSourceBackoff 是两条不同事实（图片结果/来源窗口）各自的单点写口，不是重复实现。
- 第 4 项（禁止给不存在的东西加判定）：不违反——`not_verifiable_platform` 是「未登记平台」的缺席如实语义而非新校验面；`returnedUrls` 只承载本次已收到的链接；`saveSourceBackoff` 有唯一消费方（runner 响应到达路径）；无数值编码类假想分支，未登记平台不预置提取规则。
- 第 5 项（必须留下良好的修改空间）：不违反——新增可核平台只需在 WORK_PAGE_FORMS 加一对规则；改回查条件只动 verify.js 契约段；候选单一形状承载 returnedUrls，不另设历史表；同一事实（作者关系/UID/窗口/链接证据）各只有一处表示。
REMEDIATION_B09_R6: DONE bytes=11007 lines=73 sha256=ed42871c61ea288866b31e6fb7a7ae6ca6c7da86db32f2bc87891b1d11163648
