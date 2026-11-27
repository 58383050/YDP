# B09 施工方案（薄规格）

## §1 范围与 seq 归属表

| seq | 规则ID | 归属 | 落点文件 |
|---|---|---|---|
| 522 | G-CAND-543 | 本批实现 | `src/server/reverse-search/source-order.js`、`policy.js`、`scan.js`、`sources.js`、`adapters/yande-md5.js`、`adapters/iqdb.js`、`adapters/saucenao.js`、`src/server/platform/http-get.js`（新增 `httpPostForm`）、`src/server/db/migrations/0NN_reverse_search.sql`（号见 S-12） |
| 523 | G-CAND-544 | 本批实现 | `src/server/reverse-search/runner.js`、`assess.js`、`state.js`、`repository.js`（attempt 落账） |
| 524 | G-CAND-545 | 本批实现 | `src/server/reverse-search/grouping.js`、`repository.js`（读模型）、`routes.js`、`src/web/reverse-search/GroupList.vue`、`ImageEvidence.vue`、`group-model.js` |
| 525 | G-CAND-546 | 本批实现（复用 B03 既有面） | `src/server/reverse-search/routes.js`（`view-artist` 只读解析）、`src/web/reverse-search/GroupList.vue`、`src/web/artist-panel/PanelHeader.vue`、`src/web/artist-panel/ArtistPanel.vue` |
| 526 | G-CAND-547 | 本批实现 | `src/server/reverse-search/repository.js`（范围裁剪与恢复）、`runner.js`（检查点）、`scan.js`（指纹）、`0NN_reverse_search.sql` |

五条 seq 全部本批实现；持久化基线 depends @B05-M5（迁移 017/018 落地序，见 S-12）；B09 无「接收验收」项（`ledger/SCHEDULE.md` §B09）。

## §2 接口契约

命名约定：`RS/*` = `src/server/reverse-search/*`；`P/HTTP` = `src/server/platform/http-get.js`。全部具名导出；域内不新增 `extends`，不读写他域内部字段。

### 2.1 传输层增量（`P/HTTP`，唯一出网点，不另建 http 层）

```js
// httpGet 签名与返回字段不变（B02/B03/B04/B05 调用方零改动）。
// 同一文件新增第二个导出；把既有 try 块抽成私有 request(url, opts) 供两条路径共用，
// 超时、AbortController、响应头采集、errorKind 分类只有一份实现。
httpPostForm(url, { fields = {}, file, timeoutMs = 30000, headers } = {})
//   file = { bytes: Uint8Array, filename: string, contentType: string }
//   fields = 额外文本字段（SauceNAO: { output_type:'2', numres:'10', database:'999' }）
//   返回与 httpGet 同形状 { ok, status, finalUrl, redirectedOffDomain, errorKind, headers, body }
//   重定向策略＝redirect:'manual'（与 httpGet 的 follow 不同——上传表单不追跳转）：收到 3xx 不再发起
//   后续请求，POST 字节（文件）绝不离开本次请求的唯一目标主机；3xx 的 redirectedOffDomain＝Location
//   origin ≠ 请求 origin（无 Location 头时 false），status 原样返回，适配器经既有 outcomeFromResponse
//   分类（307 → http_307 → unavailable）——白名单外跳转零图片传输（§6.1 段10(p)，B03）。
//   纯传输：不解析站点语义、不判定可信度（判定在 RS/ASSESS）。
// 新增第二个纯函数导出（Retry-After 唯一换算实现，RFC 9110 §10.2.3 两种合法形状都受理）：
//   retryAfterMs(rawValue, nowMs) -> number | null
//     延迟秒（纯数字）→ N*1000；HTTP 日期（可解析）→ max(0, Date.parse(rawValue) − nowMs)；
//     缺席/空/不可解析 → null。实现＝既有 account-health/probe-plan.js:74—80 算法原样迁入本文件
//     （单一权威；probe-plan.js 删除 parseRetryAfterMs 本体、probe-runner.js 改 import 本导出并保留
//     其业务默认 `?? 0`——两个在用入口（探活/B09 来源）追到同一转换，缺席处理留在各入口，§4.2，B10）。
//     纯函数、不解析站点语义；消费方＝探活入口＋RS 三适配器（yande 经提供方公开 `retryAfter` 透传，
//     iqdb/saucenao 经通道响应头），runner 不另算第二套。
```

### 2.2 来源顺序（`RS/ORDER`，纯函数）

```js
SOURCE_ORDER                      // Object.freeze(['yande','iqdb','saucenao'])：唯一顺序事实
isIndexChainUrl(url) -> boolean   // host ∈ 三站自身 ∪ policy.js 转载图库主机集（danbooru/konachan 等 booru 族，
                                  //   523 段2「Yande 等二次转载图库」）：自指/互指/转载 post 都不算原创出处
```

### 2.3 只读扫描（`RS/SCAN`，只读，不写用户目录）

```js
scanFolder({ folderPath, fsOps = fs }) -> {
  folderPath,                        // realpath 解析后的绝对路径（仅扫描安全用；会话表存用户输入原文，见 §2.9）
  images: [{ relPath, absPath, bytes, mtimeMs, md5, sha256 }],
  skipped: [{ relPath, reason }],    // reason ∈ {'not_image','unreadable'}
}
// 扩展名判定复用 src/server/library/naming.js#isImageFileName（不另立第二套图片判定）；
// 按 relPath 字典序输出，同一目录两次扫描顺序一致（S-17）；
// md5 供 Yande 的 md5: 检索、sha256 供内容变更检测——两个用途，不互相替代。
// bytes/md5/sha256/mtimeMs 产自同一次读盘（同一 buffer）：指纹与来源上传消费同一份内容——runner 每图
// 每次 run 恰此一次读取，磁盘后续变化不影响本次 run 的上传字节（§2.6 读取边界，B09）。
```

### 2.4 来源适配（`RS/SOURCES`）

```js
createSources({ moebooru, clock }) -> { yande, iqdb, saucenao }
// 三个适配器模块各自导出唯一工厂；sources.js import 工厂并注入依赖构造实例（依赖存实例闭包，
// 无模块级可变变量、不新增 §3 持有者）：
//   adapters/yande-md5.js : export function createYandeSource({ moebooru, clock }) -> 实例 { search({ md5 }) }
//   adapters/iqdb.js      : export function createIqdbSource({ clock, origin = POLICY.IQDB_ORIGIN })
//                           -> 实例 { search({ bytes, contentType, filename }) }
//   adapters/saucenao.js  : export function createSaucenaoSource({ clock, origin = POLICY.SAUCENAO_ORIGIN })
//                           -> 实例 { search({ bytes, contentType, filename }) }
//   origin 注入（O-F7-4）：目标主机＝policy.js 冻结常量（生产默认值），测试注入本地假站 origin——
//   B02 既有真实 socket 模式（createMoebooruClient({ origin: fake.origin }) 同款，yande 的 origin 由
//   moebooru 实例承载）；origin 是数据配置、不是通道函数，S-02「工厂不收通道参数」不变。
//   假站接线＝同源用例单假站（2xx/429/超时/正文停滞直接注入该 origin）；跨域用例两假站（上传站返回
//   307 Location 指向另一假站 origin，断言目标站零请求零字节，§6.1 段10(p)）；HTTP 落点语义保留＝
//   真实 socket、真实 fetch/redirect 行为（redirect:'manual' 即通道真实行为），无 mock 通道层。
//   通道依赖统一路线（R3-B03 定稿，F8-04 修订）：本批新增模块一律「模块顶层 import 通道导出、工厂不收
//   裸通道参数」一种写法——httpPostForm 由 iqdb/saucenao 顶层 import、retryAfterMs 由三适配器与 verify.js
//   （yande-md5/iqdb/saucenao/verify）顶层 import、httpGet 由 runner.js 顶层 import（统一发送门内唯一
//   GET 包装，F8-04），全部自 `src/server/platform/http-get.js`（导入路径唯一，真实消费、不复制换算、
//   无未用注入参数）；verify.js 不 import httpGet——真实 GET 发送唯一入口＝runner 注入的统一发送门传输
//   sendGet（§2.5/F8-04，门前无第二发送路径）；clock 经工厂注入、在 search 内读取（注入点＝实例闭包）；
//   yande 的 moebooru 经工厂注入（内部走 httpGet）；sources.js 只 import 三个工厂并传 `{ moebooru,
//   clock }`，自身不 import 通道（白名单外）。既有 `account-health/probe-runner.js` 的 `fetchGet =
//   httpGet` 注入缺省式属 B04 既有文件模式：本批不沿用、不改动它——B09 新增面只有上述一种写法，
//   不出现第三种装配形式（R3-B03）。
//   实例方法面恰为 { search }；模块导出面恰为 { createXxxSource }——§6.1 段10(a) 反射断言两层都核
//   （模块层＝动态 import 后反射，实例层＝createSources 返回值反射）。
//   导入方集合与白名单登记见 §6.6（恰四行，R2-B04；符号面与各模块实际 import 逐行一致，S-02 同一路线）。
// 三源同形状：
//   search({ md5, bytes, contentType, filename }) -> {
//     outcome,     // 'ok' | failure.outcomeFromResponse 全集（http_429/http_403/http_401/requires_login/
//                  //   timeout/connection…，src/server/platform/failure.js 直通）| 'read_failed'；
//                  //   适配器不做第二层映射
//                  //   （统一返回面无 ok 字段——runner/assess 只消费 outcome；ok 类示例仅属提供方
//                  //   契约形状并已逐处标注，O-F7-1）
//     retryAfterMs, // number | null：该来源本次响应的限流窗口时长（毫秒，相对响应接收时刻）——
//                   //   换算唯一权威＝通道层 retryAfterMs(rawValue, clock())（§2.1，秒数与 HTTP 日期两种合法形状）；
//                   //   iqdb/saucenao 自通道响应头取值；yande 经提供方公开失败字段 `retryAfter` 原文透传（§4.2），
//                   //   不再恒 null；其余 outcome 恒 null。不解析站点语义、不改写通道值
//     candidates: [{ originalUrl, indexUrl, author: { name, platform, uid } | null,
//                    similarity: number | null, returnedUrls: string[], sourcePostId: string | null }]
//                  // returnedUrls＝该来源本次响应实际返回/构造的全部链接原文（原顺序、不去重、不改写）——
//                  // 保留证据（R3-B05）；originalUrl/indexUrl 只是单点选择规则结果，回查只用被选中者；
//                  // sourcePostId＝产出该候选的来源帖标识（B01 独立观察位）：yande＝该 work 的 sourcePid
//                  // （同一 work 的多 tag 候选共享同一值——contentIdentity 按帖分组派生声明集的分组键），
//                  // iqdb/saucenao 恒 null（无按帖声明结构）
//   }
// yande : 经既有 Moebooru 客户端 fetchPosts({ tags:`md5:${md5}`, includeTagTypes:true })；只消费提供方公开返回值。
//         作者类型资料获取与归一协议（原提供方职责内，登记于 §4.2）：fetchPosts 增可选 includeTagTypes——
//         true 时按冻结原件 :7362—7370 getPostDetail 同款协议请求
//         `/post.json?api_version=2&tags=md5:{md5}&include_tags=1`。响应归一（冻结原件 :7364—7370 消费
//         result.votes/result.tags 证实 v2 返回根对象）：
//           根对象 { posts:[...], tags:{...}, votes:{...} } → works＝body.posts 数组走既有逐字段映射
//             （sourcePid/originUrl/tags…，yandere.js:57 的根数组分支仅服务默认协议）；
//             tagTypes＝body.tags ?? null（tagName→类型名字符串原样透传，不解释）。
//           根数组（上游未按 v2 返回）→ works 照旧、tagTypes=null（类型表缺席，如实登记）。
//         fetchPosts 返回三态（B02 既有提供方契约形状，含 ok——非本域统一返回面）：成功无命中（posts=[]）
//           → { ok:true, outcome:'ok', works:[], tagTypes:<映射或null> }；
//           类型表缺席（body.tags 缺失）→ works 照常、tagTypes=null（作者候选全 author:null）；
//           JSON 解析失败 → { ok:false, outcome:'read_failed', works:[], tagTypes:null }（不冒充无命中）。
//         artist 判据唯一＝tagTypes[tag]==='artist'（字符串等值；类型名键锚点＝冻结原件 :7352 tagInfoMap、
//           :7354 artist 键）。数值编码分支删除——原件消费类型名键、无已知数值协议，不为假想协议预置映射
//           （判定要求 4）；tagTypes 值非 'artist' 字符串的标签一律非 artist。不带 includeTagTypes 的既有调用零改动。
//         不透传 source——work.originUrl（yandere.js:64）已承载原始 post.source，同一事实不两处表示（判定要求 5）。
//         映射：indexUrl=`https://yande.re/post/show/{work.sourcePid}`（站内 post 页线索，既有字段构造，无增量）；
//               originalUrl=work.originUrl（原始 post.source，是否转载出处由 §2.2 判定；同一字段兼作
//               同图事实的出处声明——contentIdentity.claims 按帖分组的来源，S-22）；
//               work.tags 中 tagTypes[tag]==='artist' 的标签各产出一个候选（author.name=该标签原文，
//               author.platform='yande'——平台由来源条目自身给出，R3-B02）；
//               tagTypes=null 或无 artist 类型标签 → 单候选 author:null（作者不可归属，缺席如实、不虚构）。
//               returnedUrls＝[indexUrl, originalUrl].filter(Boolean)（两条实际线索全量留证，R3-B05）；
//               sourcePostId＝work.sourcePid（contentIdentity 按帖分组的分组键；声明是否为独立观察位由
//               verify.js 按不同原文折叠判定，复制同文不是第二观察位，B01/F8-01）。
// iqdb  : POST {origin}/，表单字段 file（二进制）。响应为 HTML 结果页，归一契约：
//           命中行＝各分段结果表中的「图库 post 链接＋相似度百分比」条目（链接 host 属索引链主机集）：
//             indexUrl=命中链接（图库 post 页，各站线索）；originalUrl=null（IQDB 不返回原始出处，恒空）；
//             author=null（无作者字段，恒空）；similarity=条目百分比数值；returnedUrls＝[indexUrl]。
//           真空无命中＝页面各分段均为无命中文案（"No relevant matches"）→ { outcome:'ok',
//             candidates:[] }（真正无命中，非故障）；
//           受限/验证页＝2xx 但既无命中行也无无命中文案（结果表结构缺失）→ outcome:'read_failed'
//             （不冒充真空结果）；非 2xx → 通道 outcome 直通。命中全为索引链主机 → assess 步骤 4 判 index_only。
//         输入边界（iqdb.org 官方公示，2026-11 复核）：JPEG/PNG/GIF、8192 KB、7500×7500；
//         bytes>maxBytes 或扩展名不受支持 → 不发请求，runner 落 not_queried(reason='input_out_of_bounds')；
//         像素超限无本地尺寸解析依赖，由站点响应 read_failed 落账（不冒充已查）。
// saucenao: POST {origin}/search.php，file ＋ output_type=2 ＋ numres=10 ＋ database=999（响应 JSON）。
//           响应归一：header.status!==0 → outcome:'read_failed'（正文查询失败，不冒充无命中、不冒充已查）；
//             header.status===0 且 results=[] → { outcome:'ok', candidates:[] }（真空无命中）；
//             results 非空 → 每条 result 产出一个候选：
//               originalUrl＝ext_urls 中第一个非索引链主机的 URL（全部为索引链 → null，交 assess 步骤 4）；
//               indexUrl＝ext_urls 中第一个索引链主机 URL（无则 null，图库线索）；
//               returnedUrls＝ext_urls 全部原文（原顺序、不去重、不改写）——保留证据与「本次选哪个链接回查」
//               分离：选择规则仍是上述单点，多 ext_urls 不截断（R3-B05）；
//               author＝{ name: data.member_name ?? data.author_name ?? null, uid: data.member_id ?? null,
//                         platform: <该结果条目自身声明的平台> }——平台由结果条目给出（header.index_id 按官方
//                         索引表映射：pixiv 索引条目→'pixiv'、twitter 索引条目→'twitter'），不从 ext_urls 或
//                         候选其它链接主机推断（R3-B02：UID 只在与其来源平台一致时生效，生效条件见 §2.5；
//                         身份映射外的索引条目 platform 原样登记、其 UID 不生效；核验端按该 platform 命名
//                         空间约束比较——作品页证据平台 ≠ 该 platform → not_verifiable_platform 不核实，
//                         §2.5 verify.js 前置判定，R3-B02）；
//               similarity＝header.similarity。
//           凭据/额度（接入核实缺口，如实登记）：官方资料页本轮未取得正文（403），无凭据可用性、额度与
//             风控行为未核实——不虚构限额数字；HTTP 429 → 通道 outcome＋Retry-After 直通（§2.1）；
//             正文级额度标志若官方文档证实存在，施工核实后映射，本方案不预置（判定要求 4）。
//             522-10 的接入核实子项在此缺口闭合前不得回填已实现（§8.1① 同步登记）。
//           发送前置（B03）：access.saucenao（生产装配取 policy.SOURCE_ACCESS 冻结快照，本批登记值
//             false——上述缺口闭合前该来源不可调用）。runner 发送前判法：access[source]===false → 不调用适配器、不发任何
//             POST，落 not_queried(reason='access_disabled') 留证（§2.6；断言 §6.1 段10(o)）；生产启用＝
//             官方文档核实后翻转该常量唯一动作，本批交付协议实现与假站测试（真 socket），不虚构已接入运行。
//             access.yande/iqdb 生产为 true（无凭据型公开服务，接入事实由同一常量承载）；
//             白名单外跳转传输约束见 §2.1 httpPostForm redirect:'manual' 语义。
// 正文解析失败 → outcome 'read_failed'，不抛异常、不产候选。
```

### 2.5 证据判定（`RS/ASSESS`，纯函数，唯一判定点）

```js
assessSourceResult({ source, outcome, candidates, verification }) -> {
  verdict: 'verified_original' | 'index_only' | 'insufficient' | 'unavailable',  // 四值固定；冲突不进 verdict（见步骤 7）
  verified: candidate | null,
  conflicts: [{ key, name, url }],
}
//   verification = { checked, matched, reason, outcome?, retryAfterMs?, pageIdentity? } | null
//   // runner 预先回查候选后传入（见 verify.js）；纯函数不做出网。retryAfterMs 只出现在暂时故障且远站
//   // 返回 Retry-After 时，由 verify.js 用同一通道转换函数得出（换算锚点＝sendGet 返回的 receivedAt——
//   // runner 门内响应接收时刻），供 runner 写入统一发送窗口（§2.6 唯一写口 saveSourceBackoff，F8-04）。

selectVerifyTarget(candidates) -> { target: candidate | null, conflicts: [{ key, name, url }] }
//   出处声明候选＝originalUrl 非空且非索引链（isIndexChainUrl，§2.2；作品页形态判定不在本函数：形态门槛
//   唯一设在 verify.js 前置判定，R3-B01 定稿——同一形态不再做两道前置过滤，凡具可核声明的候选一律进入
//   回查；target 不要求已解析出作品身份——无可比较作品身份的声明（主页/用户页/未登记作品链接）同样
//   选为 target，由 verify.js 前置判定产出 not_work_link/not_verifiable_platform 并随 attempt 留证，
//   不在选标处吞掉缺席理由（F8-02）。R2-B01 反例 B 的「主页/非作品链接
//   不算」在判定层同样成立：not_work_link → matched:false → index_only）。
//   作品身份等价关系（B05 单一实现）＝WORK_PAGE_FORMS 形态规则解析（平台＋作品号双向相等）——与
//   verify.js 步骤②、落点绑定消费同一解析器；原文串不参与「作品是否相同」的判定（原文差异只留证，
//   不作第二种判法）。conflicts（B05：name/host 声明同样承载冲突事实）＝出处声明候选按上述等价关系
//   解析出的互不相同作品身份 ≥2 → 非空，条目填每个不同作品身份一条代表声明（每身份取其声明原文一份：
//   { key: identityOfCandidate.key, name, url }——uid:* 与 name:*/host:* key 都如实登记）；同一作品身份的
//   多声明原文/多候选（同作品页多 tag/重复条目/同 URL 带不带查询串）不互判冲突——原文不是作品身份（B05）。
//   target＝互不相同作品身份 ≥2 → target:null（冲突事实已由 conflicts[] 承载，不核实、继续查后续来源，
//   523 段2）；其余出处声明候选 → target＝候选序首个声明候选：解析出一个作品身份时按该身份组首候选
//   （条目 uid 候选走条目身份比对；uid 缺席候选走页锚定核对，见 verify.js）；未解析出作品身份时仍保留
//   该声明候选送核验器前置判定（同一 WORK_PAGE_FORMS 单点分类，F8-02）。声明候选为空 →
//   target:null＋conflicts:[]。

// 判定顺序（实现里逐步注明对应 seq 523 义务段）：
//   1. outcome !== 'ok'                       -> 'unavailable'（未得证据 ≠ 无命中）
//   2. candidates 为空                         -> 'insufficient'
//   3. 候选 originalUrl 全为空                  -> 'index_only'（仅 post/相似图）
//   4. 候选 originalUrl 全命中 isIndexChainUrl  -> 'index_only'（三站自指/互指＋转载图库 post，523 段2「Yande 等」）
//   5. 出处声明候选为空（target=null 且 conflicts 空）-> 'index_only'（作者/出处不可归属——含 uid 缺席且
//                                                     无可核声明、平台未识别候选；主页/未登记平台凡具可核
//                                                     声明者一律进入回查、由核验器前置判定拒核并随 attempt
//                                                     留证（not_work_link/not_verifiable_platform，R3-B01），
//                                                     不在本步被吞掉；R2-B01 反例终态仍全部 index_only）
//   6. conflicts 非空                           -> verified:null、verdict='index_only'（互不相同出处声明＝作者
//                                                  互斥仍不构成已核实原创出处 → 继续查后续来源，523 段2）；
//                                                  冲突事实仅由 conflicts[] 承载（§2.7 只读 conflicts[]），
//                                                  verdict 保持四值
//   7. target 存在 → 消费 verification（实际完成必要核对的事实，523 段1）：
//      verification.checked===false            -> 'unavailable'（核对通道故障/暂时故障 verify_temporary——
//                                                  不冒充已核对，恢复路径重查，B04）
//      checked && matched===false              -> 'index_only'（同图关系未核实/出处声明不一致/链接失效/
//                                                  作者不对应——保留证据继续查后续来源）
//      checked && matched===true               -> 'verified_original'（取 target；归组身份 key＝页身份 key）

identityOfCandidate({ source, candidate }) -> { platform, name, uid, key }
//   身份平台唯一来源＝候选来源条目自身声明（author.platform，赋值见 §2.4：yande 候选='yande'、saucenao
//   条目按其索引归属），不从 ext_urls 或候选其它链接主机推断——R3-B02 定稿：UID 只在与其来源平台一致时
//   生效，不得跨来源猜绑。key＝条目身份（来源声明）的唯一构造点（冲突/展示/条目比对参照共用同一实现与
//   同一输出：grouping.js 消费未核实 key 展示与冲突标记，verify.js 消费 { platform, name, uid } 作条目
//   比对参照——platform 即核对命名空间（uid:* 只接受同平台作品页证据，R3-B02），消费点直接读该字段取
//   平台、不从 key 字符串二次解析（与 key 平台段同一单点构造，恒一致），不另算第二套、不设第二身份映射
//   表；已核实归组身份＝页身份（verify.js 从被核作品页作者元数据单点产出）——条目身份＝声明端、页身份＝
//   核实端，是被核关系（作者归属核对）的两端，不是同一事实的两份表示）：
//     ① 适配器响应字段生效：author.uid 由适配器按结果条目登记字段取值（SauceNAO data.member_id＝该图库
//        对命中作品作者的登记），author.platform 为同一条目自身声明（同一来源、结构上绑定），且该 platform
//        在身份主机映射内                    -> uid 生效 -> 'uid:<platform>:<uid>'
//     ① 不可得、② 用户 URL 形态解析生效      -> uid 生效 -> 'uid:<platform>:<uid>'
//     ①②都不可得、platform 已知且有 name    -> 'name:<platform>:<name>'（仅作待核实候选的展示/冲突标记；
//                                        不参与已核实归组——同名异账号会共享该 key，任意页面同名不构成
//                                        稳定身份，R2-B01 反例 C）
//     platform 未识别、有 originalUrl -> 'host:<主机>:<name>'（同上，仅展示/冲突标记）
//     其余（无 originalUrl 或无 name）-> null（证据不足以构成稳定身份，不核实、不归组）
//   ② 的读取字段与用途（R3-B02 定稿）：只读 candidate.originalUrl（单点选中的回查链接；returnedUrls 是
//   留证清单，不是身份来源）。形态与归属：
//     /users/{数字}（已登记平台主机）      -> uid={数字}，platform＝该 URL 自身主机的身份映射——来源条目
//                                            自身即该链接，平台由它给出，满足生效条件；
//     /artworks/{数字} 等作品 URL          -> 不解析为 uid（官方语义作品 ID≠用户 ID，pixiv help 235645647）；
//     originalUrl 主机平台 ≠ 身份平台      -> 不解析（跨来源不猜绑：yande 候选的转载源 URL 即使是
//                                            /users/{数字} 形态也不得绑成该站 uid）。
//   ② 生效的 uid 同样写进本函数输出（回查参照消费同一输出——runner 不拿候选原 author.uid 绕过本函数，
//   R3-B02 消费端缺口闭合）。
//   UID 生效与回落 name key 的条件逐条（R3-B02 定稿）：
//     ① 不可得＝(a) 适配器无响应字段（yande/iqdb 无登记字段）；(b) 字段为空值；(c) 字段所属条目平台
//        不在身份主机映射（转载图库条目，§2.4）。
//     ② 不可得＝(a) originalUrl 缺席；(b) 主机不在身份映射或非已登记 /users/{数字} 形态；(c) 作品 URL
//        （/artworks/{数字}，明确不解析）；(d) originalUrl 主机平台 ≠ 身份平台。
//   ①②都不可得 → uid=null → 'name:<platform>:<name>'（仅展示/冲突标记，不参与条目身份比对）。
//   已核实归组的 key 恒为 'uid:*'，身份来源分两路：条目 uid 候选（uid:* key）经作品页作者元数据双字段
//   一致＋落点绑定（R3-B01）＋身份平台命名空间约束（key 平台只接受同平台作品页证据，R3-B02）核实，页身份
//   与条目身份相等；uid 缺席候选（name/host key）经页锚定核实建立 uid 身份——无条目 uid 可比，被核对象
//   即作品页自身作者，归组 key＝页身份 key（uid:<页平台>:<页 userId>，verify.js 单点产出，S-23）。
//   条目身份不跨平台猜绑（R2-B01/R3-B02）：yande tag 作者名不与作品页作者名比对（跨平台名称非同一身份），
//   页作者元数据即已核实作者唯一事实。
//   身份主机映射（pixiv.net/twitter.com/yande.re）；danbooru 属转载图库主机集（policy.js，见 §2.2），
//   其候选恒为 index_only、永不进入已核实身份映射——映射表无此主机（无消费方不设，判定要求 5）。
//   name 取适配器给的 author.name 原文，不改写、不归一成拼音。

// —— verify.js（新增文件；唯一职责：只读回查候选作品链接并核对同图关系与作者归属，§4.1）——
createCandidateVerifier({ origins } = {}) -> 实例 { verifyCandidate({ source, originalUrl, identity, contentIdentity, sendGet }) }
//   装配唯一路线（R3-B03 定稿，F8-04 修订）：retryAfterMs 由本模块顶层 import（§2.4 通道统一路线；只用于
//   暂时故障响应把 Retry-After 换算为毫秒并随 verification 返回，F8-04），工厂不收通道函数；本模块不
//   import httpGet——真实 GET 发送唯一入口＝runner 注入的统一发送门传输 sendGet（门前无第二发送路径，
//   F8-04；变异挡点＝出网白名单「verify 无 http-get.js import 行」＋L827 回查请求计数，§6.6）。
//   sendGet 契约（runner 唯一实现，§2.6）：
//     sendGet(url, { binary = false } = {}) -> { ok, status, finalUrl, redirectedOffDomain, errorKind,
//       headers, body, receivedAt }
//       · 发送前消费 §2.6 统一发送门（windowKey＝本次 verifyCandidate 绑定的作品页平台——runner 由
//         originalUrl 经 WORK_PAGE_FORMS 单点映射；页 GET 与输入图归属证据 GET 同键同门）；
//       · 门通过后 httpGet(url, { binary })（runner 顶层 import 的唯一 GET 包装）；响应到达由门记
//         receivedAt＝clock() 并随响应返回——verify 以它为换算锚点，自身不计时；
//       · 窗口读取（blockedUntil/lastRequestAt/失效登记/closed）与计时都在 runner 门；窗口写入由 runner
//         消费 verification.retryAfterMs 后统一执行（§2.6 唯一写口 saveSourceBackoff，F8-04）。
//   F8-02 前置拒核（未登记/命名空间/形态/同图/声明佐证）不触 sendGet——不占发送门与计时（F8-04④）；
//   verifyCandidate 本体不被网络门包裹，只有实际 GET（作品页一次＋归属证据资源至多一次）经 sendGet。
//   origins＝WORK_PAGE_FORMS 各平台请求 origin（生产缺省＝policy.js 冻结常量，测试注入本地假站 origin——
//   数据配置而非通道函数，O-F7-4/B02 假站接线；平台识别＝被核 URL 与该平台登记 origin 同源比较，同源
//   语义与 http-get.js:117—118 一致）。RS/VERIFY＝createCandidateVerifier()（§4.2 main 行，生产零参），
//   runner 持实例调 verifier.verifyCandidate（§2.6）。source＝发起核对的来源（yande|iqdb|saucenao——
//   步骤②独立佐证门槛按来源区分，B01/S-22）。
//   identity 入参＝identityOfCandidate(candidate) 的同一输出（条目身份单点：不读候选原 author 字段做
//   第二次解析，R3-B02 消费端缺口闭合）。identity.platform 即条目 uid 的比较命名空间（R3-B02）：条目
//   uid 存在时作品页证据只在与 identity.platform 相同平台的页面上取；消费点直接读该字段取平台，不解析
//   key 字符串、不读候选 author 字段——key 的平台段与该字段由 identityOfCandidate 单点构造，恒一致
//   （§2.5），无第二映射表。contentIdentity 入参＝同图事实＋出处声明观察位集（runner 单点派生，§2.6——
//   yande md5 精确命中；iqdb/sauce 相似度条目不构成同图证据，S-22）。
// policy.js WORK_PAGE_FORMS 定稿（R3-B01，F8-01 增补）：每个受支持平台登记「作品页形态＋作者关系证据
//   提取＋输入图归属证据提取（页声明原图资源与登记证据 origin，S-22/F8-01）」规则组；
//   形态门槛唯一在本前置判定（selectVerifyTarget 不做形态过滤，R3-B01）；无登记的平台一律
//   not_verifiable_platform（如实不核实，不借「名＋链接齐备」当关系）。
//   pixiv : origin＝WORK_PAGE_FORMS 登记值（生产 https://www.pixiv.net；测试经工厂 origins 注入本地假站
//           ——平台识别按同源比较，见工厂签名），path /artworks/{数字作品ID}（官方 URL 语义：作品 ID≠用户 ID，
//           pixiv help 235645647）。作者关系证据＝作品页自身 SSR 作者元数据
//           <meta name="preload-data"> content JSON 的 illust.{workId}.userId 与 .userName
//           ——该作品作者区块数据，不是正文任意文本；评论区/描述/推荐位出现同名或同 uid 链接
//           不改变这两个字段（R3-B01 反例在此拒核）。
//           匹配规则＝identity.uid 存在时 userId === identity.uid 且 userName === identity.name（同一
//           JSON 双字段一致）；identity.uid 缺席（页锚定）→ 无条目可比，页元数据即产出（页作者即被核
//           对象，S-23）；链接平台＝identity.platform 已由前置判定保证（uid 存在时）或由主机映射
//           （页锚定），此处不重复判平台，R3-B02。
//           缺席语义（B04：正文结构错误与确认失效分开）＝meta 标签缺失 / content 不可解析 / illust 条目
//           缺失 / 字段缺失 → 通道 outcome 'read_failed' → verify_temporary（checked:false，恢复重查）——
//           不落终态；页面确认不存在/已删除（404/410）才是终态（page_unreachable，见下方分类）。
//   前置判定（不出网；顺序固定——未登记先于身份命名空间先于形态：未登记平台无平台可比，身份命名空间
//   错配时无论页面形态如何都不构成该身份的证据（R3-B02），形态判据只对平台一致的链接有意义，否则缺席
//   原因被形态层吞掉，R3-B01）：
//     originalUrl 主机不在 WORK_PAGE_FORMS 平台集       -> { checked:true, matched:false, reason:'not_verifiable_platform' }
//                                                        （未登记唯一出口：assess 层无第二未登记分支，本原因
//                                                        经 runner 写入 attempt 在正常链路留证）
//     主机已登记且 identity.uid 存在且 identity.platform ≠ 该主机平台
//                                                      -> { checked:true, matched:false, reason:'not_verifiable_platform' }
//                                                        （R3-B02：身份命名空间约束——uid:* key 只接受与其
//                                                        key 平台相同的作品页证据；跨平台同号同名不成立
//                                                        matched、不归组（524/525），链接不出网即拒核。
//                                                        identity.uid 缺席候选无 uid 可绑，不走本分支——
//                                                        页锚定核对，平台由 originalUrl 主机映射，S-23）
//     主机已登记且 originalUrl 不匹配该平台作品页形态 -> { checked:true, matched:false, reason:'not_work_link' }
//                                                        （主页/用户页/列表页/其他；R2-B01 反例 B——
//                                                        matched:false → index_only，判定层同样成立）
//   通过后按序核对五件事（全部成立才 matched；顺序＝同图关系先于落点先于输入图归属证据先于作者——
//   关系或页侧归属证据不成立时短路留证拒核，B01/F8-01）：
//     ① 同图事实（B01，S-22）：contentIdentity == null -> { checked:true, matched:false,
//                                                            reason:'source_relation_unconfirmed' }
//                                                          （yande 无命中：相似图与同图不可区分，不自动
//                                                          核实，保留证据继续查后续来源、待人工复核——
//                                                          不出网）
//     ② 出处独立佐证（B01 重构——删除「声明与被核 URL 同源自比」）：被核链接按同一形态规则解析出作品
//        身份后，统计 contentIdentity.claims 中解析到同一作品身份的独立声明数（独立声明＝不同声明原文；
//        不同帖逐字同文只计一次——复制声明不是第二观察位，§2.6 派生；折叠计数是必要条件不是充分条件——
//        平台＋作品号相同或原文不同均不足，充分性由 GET 后「输入图归属证据」判据补足，F8-01）。
//        门槛＝source==='yande' 时 ≥2
//        （被核候选自身所在帖占其一，须另有独立帖且原文不同地同指——单一转载帖声明与逐字复制的重复声
//        明都不可核实，522-7「不能根据单个
//        图库转载命中就宣称确定原创发布站点」；红例＝唯一 md5 帖或两帖复制同文的 post.source 误填他者
//        有效作品页，页锚定与作者核对全过也不核实）；source!=='yande' 时 ≥1（被核声明来自另一索引器，
//        任一 md5 帖独立同指即成对）。全部声明不可解析为作品页 →
//        { checked:true, matched:false, reason:'source_claim_missing' }（yande post.source 为图片文件
//        URL 等非作品页形态——出处指向不可核，如实留证）；可解析声明存在但同指条数不足门槛 →
//        { checked:true, matched:false, reason:'source_claim_unsupported' }（声明无独立佐证——终态留证
//        继续查后续来源，S-22）；可解析声明存在但独立同指声明数为零（全部指向其他作品页——被核身份无任何
//        观察位支持且独立观察位指向别处）→ { checked:true, matched:false, reason:'source_mismatch' }
//        （yande 候选自身所在帖声明恒同指本分支不可达；仅非 yande 候选可达——如实留证）——不出网
//   ①②通过后只读 GET originalUrl（经 runner 注入的 sendGet 统一发送门——唯一出网点 http-get.js 不变；
//   不上传用户图片、不上传任何字节，F8-04）：
//     未得响应（超时/连接失败）                        -> { checked:false, matched:false, reason:'channel_unavailable' }
//     响应分类（B04：先经 outcomeFromResponse 统一映射——可读 2xx 也在映射内，requires_login 头不漏；
//     再按映射值分流，不复制映射实现）：
//       映射值属暂时故障（http_429/http_403/http_401/requires_login/http_5xx/read_failed/timeout/
//       connection，及其余未列非 2xx——未知状态保守不落终态）
//                                                      -> { checked:false, matched:false,
//                                                           reason:'verify_temporary', outcome:<分类>,
//                                                           retryAfterMs:<通道换算毫秒|null> }
//                                                        （可重查：attempt 落 unavailable，恢复按 §2.6
//                                                        非终态重查；429/正文读取超时/可读 2xx 带授权头
//                                                        反例在此拒绝「一次故障即终局」，B04）
//       http_404/http_410（确认失效页）                 -> { checked:true, matched:false,
//                                                           reason:'page_unreachable', outcome:<分类> }
//                                                        （终态留证：页面确认不存在/已删除，恢复跳过）
//     落点绑定（R3-B01 定稿，r8 增落点确认——唯一核验点内实现，policy.js/WORK_PAGE_FORMS 不加第二判据，
//     finalUrl 解析复用同一形态规则）：matched 的充分条件＝本次请求的 finalUrl 与解析元数据所在文档同一
//     URL（解析只消费本次响应 body，无第二请求），且 redirectedOffDomain === false（未跨域跳转），且落点
//     确认成立——对 finalUrl 应用该平台同一 WORK_PAGE_FORMS 形态规则解析平台与作品号，须与 originalUrl
//     解析的平台、作品号双向相等（同源末页被换到另一作品页时，即使其预载数据含被核作品号条目且作者双
//     字段一致，也不构成被核作品页证据，R3-B01 反例）——且该文档按 originalUrl 作品号锚点
//     （illust.{workId}，workId 取自 originalUrl 路径）的作者元数据与 identity 一致（identity.uid 存在＝
//     userId/userName 双字段一致；uid 缺席＝页锚定，无条目可比，页元数据即产出——S-23，不与 yande tag
//     名比对，R2-B01）。违反任一绑定：
//       redirectedOffDomain === true                   -> { checked:true, matched:false, reason:'redirect_off_domain' }
//                                                        （登记作品 URL → 302 → 未登记域 200 的末页即使含
//                                                        同名同 UID 元数据也不构成登记作品页证据；平台由
//                                                        主机单点映射、sameOrigin 按 origin 比较
//                                                        （http-get.js :92/:117—118），同源下落点平台恒等于
//                                                        请求平台——平台不等仅随跨域出现，由本分支承载，
//                                                        不设同源下不可达的第二平台分支）
//       落点确认不成立（finalUrl 形态不匹配或作品号不等） -> { checked:true, matched:false, reason:'not_verifiable_work' }
//                                                        （同源末页换作品号：落点不是被核作品页——
//                                                        not_verifiable_* 族新增具名成员，非新理由类别；
//                                                        现有理由无一能承载，依据登记 S-20）
//     输入图归属证据（F8-01 新增判据，verify.js 唯一判定点；yande 帖自身 md5/source 来自转载帖侧，
//     adapters/yandere.js:50—68，不构成页侧证据）：落点绑定成立后，从同一响应按该平台登记规则提取
//     「作品页声明的原图资源」（pixiv＝preload-data illust.{workId}.urls.original；声明资源必须落在
//     该平台登记的证据 origin 内——登记与真实页形不符时判否不虚构命中，施工按真实页形修正登记值）：
//       声明资源缺席或不在登记证据 origin -> { checked:true, matched:false, reason:'source_claim_unsupported' }
//                                                        （页侧无可判定归属证据——零额外请求，终态留证
//                                                        继续查后续来源、不停查、不归组）
//       sendGet(声明资源, { binary:true }) 暂时故障 -> { checked:false, matched:false,
//                                                        reason:'verify_temporary', outcome:<分类>,
//                                                        retryAfterMs:<通道换算毫秒|null> }
//                                                        （恢复重查——不作终态，与声明侧拒核分开断言）
//       sendGet 404/410，或资源字节 md5 ≠ contentIdentity.inputMd5
//                                                        -> { checked:true, matched:false,
//                                                        reason:'source_claim_unsupported' }
//                                                        （可判定不归属/证据失效——终态留证继续查后续
//                                                        来源、不停查、不归组；F8-01 反例＝两帖不同声明
//                                                        原文同指异图、页真实作者，在此拒核——声明折叠
//                                                        计数仅必要条件）
//       md5 相等                            -> 归属成立，进入作者比对
//     （本次核对至多两次 GET：作品页一次＋归属证据资源一次；S-16 同步登记核对深度。）
//     作者区块结构缺失/不可解析（B04 正文结构错误）     -> { checked:false, matched:false,
//                                                           reason:'verify_temporary', outcome:'read_failed' }
//                                                        （恢复重查——不作终态，与确认失效分开断言，B04）
//     userId 或 userName 与 identity 不一致（仅 uid 存在时比对） -> { checked:true, matched:false, reason:'author_not_attributed' }
//     同图事实＋声明佐证＋落点绑定＋输入图归属证据＋作者归属全成立
//                                                      -> { checked:true, matched:true, reason:'ok',
//                                                           pageIdentity: { platform, name, uid, key } }
//                                                        （唯一正例＝同图事实成立、出处声明与落点同一作品页、
//                                                        页声明原图资源 md5 与输入图 md5 相等（F8-01）、
//                                                        本次响应落点文档的当前作品作者元数据命中；
//                                                        pageIdentity＝页作者元数据单点构造
//                                                        { platform:页平台, name:页 userName, uid:页 userId,
//                                                        key:'uid:<页平台>:<页 userId>' }——已核实归组唯一
//                                                        身份来源，verify.js 单点产出；条目 uid 候选的双
//                                                        字段一致保证页身份与条目身份相等）
//   归属核对＝本次响应落点文档的作者元数据与身份参照一致——uid 存在＝双字段一致，uid 缺席＝页锚定产出
//   （作品级证据；523 段1「实际完成必要核对」；「正文出现作者名/作者链接」本身不构成关系证据——R3-B01
//   三类反例全部在 not_verifiable_platform/not_work_link/author_not_attributed/redirect_off_domain/
//   not_verifiable_work 拒核；
//   S-16 只选核对深度、不改匹配条件）。
```

### 2.6 逐图执行（`RS/RUN`）

```js
createReverseSearchRunner({ repository, sources, verifier, clock, access = SOURCE_ACCESS }) -> {
  start(sessionId) -> { started, queued },   // 幂等：同会话在跑/已排队返回 {started:false,queued:false}；
                                             // 他会话在跑（全局并发 1，§3.1）→ 入队返回 {started:false,queued:true}；
                                             // 实际启动（含排队后续跑）置 rs_session.status='running'——唯一置位者
                                             // ＝runner（启动恢复准入权威字段，非人工置态，F8-06）
  resumeAll() -> { resumed: number },        // 启动恢复唯一入口：先 repository.closeStaleSessions() 清扫上一进程
                                             //   遗留（全部关闭＋已决裁剪；仅 status='running' 遗留接管未决并返回
                                             //   takeover——open/idle 只清扫不执行，未决留原会话待用户重开经
                                             //   createSession 接管契约迁移，F8-06/I4），再把返回的 takeover 会话按
                                             //   全局并发 1 入队（F8-06）；closed 恒不再选择或外发。接管创建的会话
                                             //   id 登记 recoveredSessions（§3.1）：该会话 run 收口时——存在零
                                             //   attempt 行的图（reverify 清空后待首查）→ 会话重新入队继续
                                             //   （「下次 run 从首站重查」的自动承接，F8-08）；否则自动
                                             //   closeSession（同一关闭事务：置 closed＋已决裁剪）——无查看者的
                                             //   接管会话不长期留存已决证据（F8-06③收敛点）。
  invalidateImageRun({ imageId, oldEpoch }) -> void,
                                             // reverify 落库返回 oldEpoch 后由 routes 调用；runner 只登记该 oldEpoch
                                             //   失效，不读 rs_image 当前值（F8-08）
}
// attempt 状态机（唯一写入口＝repository.saveAttempt 的 checkpoint 判别联合，见 §2.9）：
//   { state:'queried', outcome, candidates, verification }  —— 查询行（成功/故障都属 queried；故障时 candidates:[]）
//   { state:'not_queried', reason }                         —— 跳过行（reason ∈ stopped_after_verified | input_out_of_bounds | access_disabled）
//   终态行＝queried 且 verdict ∈ {'verified_original','index_only','insufficient'} ＋ not_queried(stopped_after_verified|input_out_of_bounds)
//   → 跳过不重发；not_queried(access_disabled) 是可续查 gate 行：当前 access=false 时不查询且如实保留，
//   access=true 后同 run/resume 重查并 upsert（前序检查点保持，F8-03）。
//   queried 'unavailable' 非终态 → 无已核实事实时 resume/重开 run 重查并 upsert（失败来源待重试路径，526 段1；
//   含作品回查暂时故障 verify_temporary——checked:false 落 unavailable，恢复重查，B04）。
// 每图恢复顺序（先失效再停止——停止规则只消费当前指纹对应的证据；两步均幂等）：
//   1. 内容变更检测（唯一权威算法见 §2.9 updateFingerprint；F06）：一次读盘重算该图全指纹并产出新 buffer
//      （md5+sha256+bytes+mtimeMs，无 mtime 短路），与 fingerprintOf 不一致 → updateFingerprint＋resetAttempts
//      同一 withTransaction 原子执行——旧 verified/跳过行与由它们得出的停止决定一并撤销，从首站重查并使用新 md5；
//      指纹一致 → 本步无操作，既有事实（含旧核实）视为当前内容对应。
//   2. applyStopRule(attempts)（只消费步骤 1 之后仍存活的、当前指纹对应的 queried 行）：若任一
//      verdict==='verified_original'，为所有其他来源（含先于它的失败行）缺行者补写
//      not_queried(reason='stopped_after_verified')，此后该图禁发任何请求——已核实事实后不再外发
//      （523 段4、526 段8）；「核实落账后、跳过落账前中断」窗口由此闭合（F04）。
//      旧内容换新后此处读不到旧 verified（已被步骤 1 撤销）——不保留过期停止决定。
//   3. for source of SOURCE_ORDER:（逐图串行；跨会话并发与节流见 §3.1 RS/RUN、policy.js）
//        上传字节＝步骤 1 本次读取的同一 buffer（指纹与上传同源；来源间磁盘变化不影响本 run——时序断言
//        §6.5 段9，B09）。contentIdentity 派生（单一派生点＝runner；B01 重构——无读者布尔字段删除）：
//        yande queried 行 outcome='ok' 且 candidates 非空 ⇒ { inputMd5: 步骤 1 本次读盘指纹 md5,
//        claims: 候选按 sourcePostId 分组后每帖一条
//        非空 originalUrl 原文（帖序＝首现序；同帖多 tag 候选不重复计数） }；否则 null——yande 站核实用其本次结果即时派生，iqdb/sauce 用已落账
//        yande 行派生（恢复路径同，从 attempts 读）。null ⟺ 无 md5 命中帖（字节事实缺席，verify.js
//        步骤①拒核）；claims 仅承载声明观察位（verify.js 步骤②按独立声明原文折叠消费，F8-01），
//        inputMd5＝页侧输入图归属证据比对锚点（verify.js 唯一判定点，F8-01）——无无读者字段（B01）。
//        终态行 → 跳过；已存在 verified → 不发任何请求（applyStopRule 已收口）；
//        queried 'unavailable' → 重查（先落新 checkpoint 再判）；not_queried(access_disabled) 且 access=true
//        或无行 → 查；access=false → 不调用适配器、不发任何请求，若无该行则落
//        not_queried(reason='access_disabled')（零外发留证，§6.1 段10(o)；已有该行保留，不覆盖前序查询）。
//        统一发送门（唯一实现＝runner 内唯一资格函数；每条出网请求发送前消费——来源 search 发送前直查、
//        verify 侧 GET 经 sendGet 门内消费同一函数，F8-04）：
//          windowKey＝来源 search 用 source；verify 侧 GET 用该次 verifyCandidate 绑定的作品页平台
//          （WORK_PAGE_FORMS 对 originalUrl 单点映射；页 GET 与归属证据 GET 同键；不另设 host→platform
//          判据）。资格判据＝会话未 closed（F8-05）＋ runEpoch 未被 invalidateImageRun 登记（F8-08，只比对
//          开图锁定值）＋ blockedUntil[windowKey] 与 lastRequestAt[windowKey]＋minInterval 已到期。
//          资格未成立在发送边界等待至截止（唯一等待实现——不设第二条等待路径）；截止后立即重核失效与
//          closed，任一不成立则零新请求并中止本图剩余来源；来源级窗口已落库者按 §2.9 保留。
//          blockedUntil 唯一语义＝窗口到期前该 windowKey 不发送（本段唯一表述；S-04/§2.9 引用此处，
//          不另设第二口径——F8-04③）。
//        sendGet＝上述门＋httpGet 的唯一 GET 包装（verify 侧唯一 HTTP 能力，F8-04①）：门通过后
//          httpGet(url, { binary })（runner 顶层 import），响应到达由门记 receivedAt=clock() 并随响应
//          返回（verify 的换算锚点）；verify 不计时、不读写窗口。F8-02 前置拒核无 GET，不经 sendGet、
//          不占门与计时（F8-04④）。
//        任一响应返回后立即记 receivedAt=clock()；若该响应携带 retryAfterMs!=null →
//        blockedUntil[windowKey]=receivedAt+retryAfterMs，并由 runner 立刻经 repository.saveSourceBackoff
//        落库（唯一权威，自身事务 upsert）——该写入先于关闭检查与图片 checkpoint 判定：即使会话此刻已
//        关闭，远站已返回的窗口也必须落库（R3-B04）；窗口级持久，reverify/内容变更/裁剪不触碰（R2-B03）。
//        search(...) → selectVerifyTarget → target 存在则 verifier.verifyCandidate({ source, originalUrl:
//        target.originalUrl, identity: identityOfCandidate(target), contentIdentity, sendGet })（只读 GET；
//        sendGet＝统一发送门 GET 传输；verifier＝RS/VERIFY 实例 createCandidateVerifier() →
//        { verifyCandidate }，来源、条目身份与声明观察位三参照，R3-B03/R3-B02/S-22/F8-04）
//        → 一次写入完整 queried checkpoint（outcome+candidates+verification，附本图本次 run 开图时经
//          repository.imageEpoch(imageId) 读取的 epoch——整图 run 恒用同一值，不在各来源发送前重读
//          （B12：旧 run 不得借重读采纳新代）；saveAttempt 携带 runner 本 run 的原发起 sessionId，
//          repository 在同一事务内比对该 epoch 与原发起会话 closed，§2.9/F8-05；
//          无 target 时 verification=null 属合法值，assess 步骤 5/6 消费——行写入即完整，无「先落查询再
//          补核对」的第二段 upsert）
//        → assessSourceResult({...,verification})。saveAttempt 返回 { accepted }：accepted=false（该图
//          epoch 已被 reverify/内容变更推进，或响应落账前原发起会话已 closed/接管关闭，§2.9/F8-05）→ 本图剩余来源全部中止——
//          不写停查行、不发任何新请求、本地 verdict 不消费（B12/F8-05：旧 run 到此为止，下次运行从首站
//          按新检查点开始；已收窗口保留）。
//          中断只丢当前一步：未写入＝无行、该来源重查；已写入＝行语义完备，resume 三分支按上方状态机处理。
//        本来源响应处理完毕（窗口落库＋checkpoint 落账/拒绝＋assess）后、推进下一来源前：会话状态检查
//        （status='closed' → 中止本图剩余来源——B08 来源推进边界；本来源已落账行按其语义保留）。
//        verdict==='verified_original' 且本次 checkpoint 落账 accepted=true → 立即写其余来源
//          not_queried(reason='stopped_after_verified')；跳出（落账被拒则同样中止，停查行不写，B12）。
//   4. 中断只丢当前一步；重开从 firstPendingSource 续查（已核实图零请求，见步骤 2）。
```

### 2.7 状态派生（`RS/STATE`，纯函数；状态不落库）

```js
imageStateOf(attempts, access) -> 'pending' | 'partial' | 'verified' | 'unverified' | 'conflict' | 'failed'
//   输入＝attempts 行数组（checkpoint 形状见 §2.9），按 SOURCE_ORDER 归一后逐条 assessSourceResult
//   （直接调用 RS/ASSESS，不复制判定）；access＝SOURCE_ACCESS 快照同一实例（装配单点 §4.2——runner/
//   firstPendingSource/GET 分桶三消费面同源；state/grouping 不 import policy，F8-03）。
//   分支互斥、穷举——轮询恰在每次落账之间读取，中间态必可达（F05）：
//   无 state='queried' 行                                          -> 'pending'（未开始；yande 无输入边界、恒产 queried
//                                                                    行，见 §2.4——若未来 yande 增输入边界须同步
//                                                                    本分支，不预置不可达分支）
//   任一 queried 行 verdict='verified_original'                    -> 'verified'（含停止后跳过行）
//   无 verified 且任一 queried 'unavailable'                       -> 'failed'（未查完 ≠ 无命中）
//   无 verified/unavailable 且任一段 conflicts 非空                -> 'conflict'（唯一来源＝conflicts[]，verdict 无
//                                                                    'conflict' 值；含 name/host 声明冲突，B05）
//   每来源均有行，且无当前可续查项（queried insufficient/index_only，或 not_queried(input_out_of_bounds)，
//                                                    或 not_queried(access_disabled) 且 access[source]===false）
//                                                    -> 'unverified'
//                                                    （当前可查的查尽；关站行如实记录）
//   其余（部分来源已查，或 access=true 后 access_disabled 行仍待补）  -> 'partial'（部分完成，进行中）
//   not_queried 行不参与 verdict 派生：stopped_after_verified 只伴随 verified 出现；input_out_of_bounds
//   计为「该来源不可查」（输入边界，§2.4/§2.6；计入上方 unverified 无可续查项条件——越界组合与无待续查项
//   同落终态，F8-03），不冒充查询结果。
firstPendingSource(attempts, access) -> string | null
                                                   // 续查起点＝首个非终态来源：queried 终态、stopped/input 跳过、
                                                   //   以及 access=false 的 access_disabled 行不算待查；存在 verified
                                                    //   或无当前可续查来源 → null（access=true 后只补原关站行；
                                                    //   与 imageStateOf unverified 条件同一判据——续查起点与
                                                    //   终态分桶不分叉，F8-03）
```

`rs_image` 不存 state 列：状态由 attempt 事实派生，同一事实不在两处表示。

### 2.8 分组（`RS/GROUP`，纯函数）

```js
groupResults({ images, resolveArtistId, access }) -> {
  groups: [{ key, name, platform, uid, artistId: number|null, images: ImageView[] }],
  unverified: ImageView[],  // 三站查尽无原创证据（含按原因跳过的输入越界行；含未通过核实的 uid 缺席/
                            //   主页链接/平台未识别候选——R2-B01/S-23，如实缺席不冒充已核实）
  conflict: ImageView[],    // 作者候选冲突
  failed: ImageView[],      // 有来源未查完（限额/超时/连接/风控）
  inProgress: ImageView[],  // pending/partial（未开始或部分完成；526 段1「未完成进度」留在当前视图）
}
// access＝SOURCE_ACCESS 快照同一实例（装配单点 §4.2——与 runner/firstPendingSource 同源；桶归属＝
// imageStateOf(attempts, access)；分组只读传入快照、不 import policy，F8-03）。
// key＝已核实图的归组身份 key＝页身份 key（verify.js 单点产出，恒 'uid:*'——uid:<页平台>:<页 userId>；
// 条目 uid 候选经双字段一致与条目 key 相等，uid 缺席候选经页锚定建立 uid 身份——§2.5/verify.js/S-23），
// 解析为 (platform,uid) 分组；同名异 UID key 不同（不并组）、同 UID 异显示名 key 相同（同组，name 取首条
// 留证据）。跨平台同号同名经命名空间约束不核实、不进组。name:*/host:* key 仅用于待核实候选的展示与冲突
// 标记（conflicts[]——selectVerifyTarget 实际产出，B05），不建画师组、不借页面同名成立身份。
// 不使用父文件夹名、相似分、单条二次转载 tag 归组。
// groups 排序：artistId 非空在前（按 artistId 升序），其余按 name 字典序（S-18）。
// 每组 count 只等于 images.length（本批次真实结果），不另存计数列。
```

### 2.9 持久化（`RS/REPO`）

```js
createReverseSearchRepository(db, { clock }) -> {
  createSession({ folderPath, images }) -> sessionId,
  // 接管契约（526 段6「下次打开只恢复未决待办」；B08 三入口统一）：同 folderPath 存在未关闭会话
  // （status ≠ 'closed'——含从未显式关闭的 open/idle 会话）或已关闭会话时：旧会话置 closed＋closedAt，
  // 其已决图（verified，关系核实的裁剪范围）立即裁剪（本域行删除——已决证据不长期保留），未决图
  // （rs_image 行＋attempts＋当前 epoch）迁移挂到新会话（同一 withTransaction）；同一 folderPath 同一
  // 时刻恰一个未关闭会话（单一权威）。旧会话关闭复用 closeSession 同一事务路径（B08 单一关闭实现，
  // 不另写第二套关闭事务）。迁移不改 epoch；写入资格＝原发起会话——旧 run 的迟到结果（同代或换代）经
  // saveAttempt 原发起会话守卫拒账（新会话检查点不变），接管后新 run 以新会话资格落账（F8-05——
  // 旧口径的迟到落账通道删除；B12 守卫只约束同会话换代）。迁移后内容变更由 §2.6 步骤 1 的唯一
  // 算法检测（先失效再停止）。
  // folderPath 存用户输入原文（不改写、不解析）；realpath 只发生在 scan.js 内部（扫描安全用）。
  getSession(sessionId) -> { id, folderPath, status, createdAt, closedAt } | null,
  saveAttempt({ sessionId, imageId, source, checkpoint, epoch }) -> { accepted: boolean },  // UNIQUE(image_id, source) upsert；attempt 唯一写入口。
  //   sessionId＝原发起会话（runner 传入本 run 所属会话——迁移/接管不改写者资格，F8-05①）。同一事务
  //   守卫（B12/F8-05）：该会话 status='closed'，或 epoch ≠ rs_image 当前值，都丢弃并返回
  //   { accepted:false }——关闭后的迟到响应不产生新检查点；接管后旧 run 的迟到结果（同代/换代）按原
  //   发起会话拒账、新会话检查点不变（F8-05）；在途 reverify/内容变更后，旧代响应不落账、不覆盖新纪元
  //   （下次运行从首站按新检查点开始）；runner 消费 accepted=false 即中止本图剩余来源（§2.6，B12/F8-05
  //   ——旧 run 不推进下一站、不写停查行）。
  imageEpoch(imageId) -> number,                     // rs_image.epoch 唯一读点（runner 开图读取一次，整图
                                                     //   run 恒用该值，§2.6/B12）。
  saveSourceBackoff({ windowKey, untilAtMs }) -> void,  // rs_source_backoff 唯一写口（自身 withTransaction
  //   upsert）：runner 在真实响应到达时立即调用——先于关闭检查与图片 checkpoint 判定（R3-B04），
  //   会话已关闭/接管迁移也不丢弃远站已返回的来源窗口（F8-05③——已收窗口在接管后照常保留）；
  //   untilAtMs＝receivedAt+retryAfterMs 由 runner 在响应
  //   到达时算出（receivedAt 不入参：仓储行与重启读面只消费 untilAtMs，无留存读者，O-R4-02 删参）。
  // checkpoint 判别联合（覆盖查询成功/故障/未查询三种行，读取方见 §2.7）：
  //   { state:'queried', outcome, candidates, verification }  // candidates 仅 outcome='ok' 时可能非空；
  //                                                           //   候选含 returnedUrls（实际返回链接全量，R3-B05）
  //   { state:'not_queried', reason }                         // reason ∈ stopped_after_verified | input_out_of_bounds | access_disabled
  // `rs_source_backoff(window_key PK, until_at_ms)`：发送窗口级唯一行（window_key＝search 来源或作品页
  //   平台，每 key 一行、后写覆盖前写），与图片 attempt 行生命周期分离（R2-B03：图片证据失效不使远站
  //   提前放行）；写入时机＝响应到达（唯一写口 saveSourceBackoff），删除时机＝无（未到期行保留；过期行
  //   被该 key 下一次实际写入窗口的响应覆盖，非任意响应，惰性不排程删除）；裁剪/reverify/reset 不触碰。
  setSessionStatus({ sessionId, status }) -> void,
  viewOf(sessionId) -> { session, images: ImageView[] },  // ImageView 携带 attempts（派生状态唯一输入）；
                                                          //   组读面由 RS/ROUTES 经 RS/GROUP 组合（B06——
                                                          //   仓储不重复表示分组，单一组合实现）
  fingerprintOf(imageId) -> { md5, sha256, bytes, mtimeMs } | null,
  updateFingerprint(imageId, { md5, sha256, bytes, mtimeMs }) -> void,
  // 唯一指纹写入口；与 resetAttempts 同一 withTransaction 原子执行（内容变更命中时由 runner 调用，§2.6 步骤 1）
  resetAttempts(imageId) -> void,                     // 清空该图 attempt 行并 epoch+1（同事务；唯一代次自增
                                                      //   写者——内容变更路径与 reverify 都经它，B12 单写
                                                      //   口径；内容变更命中时与 updateFingerprint 同事务调用）
  closeImage(imageId) -> { removed: boolean },        // 只删本域行
  closeStaleSessions() -> { closed: number, takeover: Session[] },
  // 启动恢复（B08 丢通知兜底，F8-06——清扫与恢复准入分离）：上一进程遗留的全部 status ∈
  // {'open','idle','running'} 会话走 closeSession 同一事务：裁剪已决图＋置 closed；其中仅 status='running'
  // （runner.start 唯一置位——恢复准入权威字段，非人工置态，F8-06②）且仍有未决图的旧会话在同一事务内
  // 按接管契约迁移到新会话并返回 takeover；open/idle 遗留只清扫不接管、不入队（未决图留在原会话，用户
  // 重开经 createSession 接管契约迁移——自动外部请求只属于已真正启动且未完成的任务，F8-06①/I4）。
  // resumeAll 只消费返回的 takeover（同一重启完成“旧视图已失＋未决真实续跑”，不要求用户重开或二次重启）。
  // 进程启动时库内非 closed 会话必属上一进程（本进程尚未建会话），恢复幂等。
  closeSession(sessionId) -> { pruned: number, remaining: number },  // 置 status='closed'＋closedAt（同事务）＋
  //   裁剪已决图（关系核实的裁剪范围，B01——裁剪只含已核实图）；运行中收到 close 由 runner 中止（§2.11）。
  //   接管与启动清扫复用本事务路径（B08 单一关闭实现）。
  reverify(imageId) -> { oldEpoch: number },
  // 人工重新核验授权的清空：resetAttempts（其内部单次 epoch+1——B12 单写口径，不叠加第二次自增；在途
  // 旧代结果守卫），不限内容变更（526 段9
  // 「用户关闭已决项与重新核验」）；仅 status ≠ 'closed' 会话（open/running/idle 均可——idle 完成态与
  // 409 条件一致，B12）内的图可调用，否则 404/409。下次 run 从首站重查。
  // resetAttempts／reverify／closeImage／closeSession／裁剪一概不触碰 rs_source_backoff：
  // 窗口是来源级限制，不随图片结果清空而消失，也不属于「已决逐图历史」（每 windowKey 一行、后写覆盖，
  // 行数＝在用 windowKey 数——来源键＋作品页平台键，无历史累积，与 526 段2 不冲突——R2-B03/F8-04）。
  activeRetryWindows(nowMs) -> [{ windowKey, untilAtMs }],  // rs_source_backoff 中 untilAtMs>nowMs 的行
                                                         // （blockedUntil 跨重启重建的唯一事实源，只读；过期行读时
                                                        //   惰性忽略、被该 key 下一次实际写入窗口的响应覆盖，
                                                         //   不排程删除）
}
```

### 2.10 状态枚举（唯一表示）

```text
image 状态（派生、不落库）: 'pending' | 'partial' | 'verified' | 'unverified' | 'conflict' | 'failed'
rs_attempt.state         : 'queried' | 'not_queried'   （not_queried 必带 reason）
rs_session.status        : 'open' | 'running' | 'idle' | 'closed'
                         // closed＝已关闭：closedAt 已置、不再被启动恢复选择（B08）；
                         //   进入路径＝closeSession／createSession 接管／closeStaleSessions 启动清扫
                         //   （三者复用同一关闭事务路径，§2.9——B08 单一实现）
                         // running＝runner.start 实际启动唯一置位（有 run 记录——启动恢复准入权威字段，
                         //   非人工置态，F8-06②）；idle＝run 收口置位（接管会话收口关闭或续跑，F8-06③）
```

### 2.11 HTTP 端点（`RS/ROUTES`）

```text
createReverseSearchRoutes({ repository, runner, resolveArtistId, access })
//   access＝SOURCE_ACCESS 快照（与 runner 装配同一实例——main 装配单点传两侧，§4.2；routes/grouping
//   不 import policy，F8-03）。
POST /api/reverse-search/sessions        { folderPath }        -> { session }
GET  /api/reverse-search/sessions/:id                          -> { session, images, groups, unverified, conflict, failed, inProgress }
//   （groups 与四桶由 RS/ROUTES 经 RS/GROUP 组合 viewOf 的 images 并传入同一 access 快照——单一组合
//   实现，B06/F8-03；viewOf 不重复表示分组）
POST /api/reverse-search/sessions/:id/run                      -> { started }
POST /api/reverse-search/sessions/:id/close                    -> { pruned, remaining }
POST /api/reverse-search/images/:id/close                      -> { removed }
POST /api/reverse-search/images/:id/reverify                   -> { reset: true }  // routes 先调 repository.reverify 拿
                                                                //   { oldEpoch }，再调 runner.invalidateImageRun（§2.6，
                                                                //   F8-08）；消费证据：§6.5 段4/段9 用例
GET  /api/reverse-search/images/:id/file                       -> 原始字节（raw，只读；按指纹读取边界——读盘后
                                                               //   sha256 比对 fingerprintOf，一致才返回；
                                                               //   不一致 → 409 content_changed、不返回任何
                                                               //   字节，不把换代内容当旧证据展示，B09）
POST /api/reverse-search/sessions/:id/view-artist { key }
  -> { artistId: number|null, conflict: { platform, accountUid, members }|null, panelPrefill: { name, originalUrl }|null }
// 定位只对当前会话权威分组（B06——不从请求参数猜组、无前缀分派）：RS/ROUTES 先经 RS/GROUP 组合
// repository.viewOf(sessionId).images 得权威 groups（§2.8——组含 originalUrl，来源＝该组已核实候选的
// originalUrl，经 assessSourceResult 派生，单一实现；viewOf 不重复表示分组），key 与组 key 相等才定位；
// 不存在（陈旧轮询行/异会话 key/查询已刷新组消亡）→ 404（stale_group），不查询身份仓储、不产生
// artistId、不预填。
// 组恒为已核实 'uid:*'（§2.8）→ platform、accountUid、name、originalUrl 全部取自权威组字段（identity
// OfCandidate/页身份单点产出，不从请求字符串二次解析；无 name/host 预填分支——B06：权威组不可能产出
// name/host key，不为不可能输入预填），查询按 (platform, accountUid) 双字段匹配——跨平台同号同名不命
// 中他平台绑定、不产生 artistId（R3-B02；消费既有只读面 listEffectiveAccountsByPlatformUid，§4.2 增量，
// 内部复用 EFFECTIVE_ACCOUNT 唯一常量）：
//   0 有效行   -> artistId:null ＋ panelPrefill:{ name, originalUrl }（未登记，进入既有单画师核实流程）
//   1 有效行   -> artistId=该行 artist_id ＋ panelPrefill:null
//   ≥2 个不同 artist_id -> listConflictRows({platform, accountUid}) 权威冲突组 -> artistId:null ＋ conflict
//      （真实绑定冲突：展示冲突事实走既有冲突流程，不假称未登记、不假称定位、不取首条）
// 单图候选（ImageEvidence 候选动作）不经本端点：纯前端预填进入既有人工复核（§2.12；B06——候选不定位）。
//   key 缺失或为 null → 400（字段缺失语义）。
```

错误语义沿用 `src/server/errors.js`：400（路径非法/非目录/字段缺失）、404（session/image 不存在、view-artist 组 key 不属于当前会话权威分组集）、409（已关闭（status='closed'）会话再 run／reverify 作用于已关闭会话的图——B12：idle 完成态可重核，与 409 条件一致；raw 内容变更恒 409 content_changed——§2.11 GET file，B09：总表无 400 残句）。run 进行中收到 close：close 先置 status='closed'＋`closedAt`；关闭契约＝关闭后禁止任何新出网请求（search 与作品回查 GET 同门），已在途响应允许返回但只保留已收窗口——`saveSourceBackoff` 先落库（§2.6/§2.9，R3-B04），随后 `saveAttempt` 在同一事务读原发起会话 closed 并返回 accepted=false（§2.9，F8-05），关闭检查中止，已关闭会话不产生新的已决行。run 在统一发送门前与每次来源推进前检查会话状态（§2.6，B08/F8-05/526 段9）。已关闭会话的未决项经 createSession 接管契约（§2.9）继续；通知丢失且未重开的遗留会话由启动恢复关闭——running 遗留接管未决并入队、open/idle 遗留仅清扫（恢复准入权威字段＝rs_session.status='running'，§2.9 closeStaleSessions，F8-06）。`view-artist` 不写任何表。

### 2.12 前端契约

```js
// src/web/api.js 新增函数（B02 既有唯一前端 /api 出口，不另建第二出口）
createReverseSearchSession(folderPath) / fetchReverseSearchSession(id) / runReverseSearch(id)
closeReverseSearchSession(id) / closeReverseSearchImage(id) / fetchReverseSearchImageUrl(id)
reverifyReverseSearchImage(id) / resolveReverseSearchArtist(sessionId, { key })

// B03 交接契约（组合宿主接线，不读写兄弟组件内部字段）：
//   ReverseSearchPage.vue emit 'request-artist-panel' → App.vue 持 artistPanelRequest ref，并立即
//     setPanelOpen(true)（store.js 既有公开 setter——侧栏关闭时先打开再消费，B07；ArtistPanel 以
//     panelOpen v-if 挂载，App.vue:21—31/89—98 既有事实）→ 传给 ArtistPanel 新公开 prop
//     externalRequest: { kind:'locate', artistId }
//                                            | { kind:'prefill', name, originalUrl|null } | null
//   ArtistPanel 以 immediate watch 只把非空 prop 排入同一既有流程的请求队列，不在挂载前消费回执
//     （开面板与写入同轮渲染时子件创建已带初值，B07；后续变更消费一次；回执只在最终生效或失败后发出）。
//     先收敛既有筛选：mounted 顺序仍为 fetchOpenItems → restoreSearch（restoreSearch 返回其 applySearch
//     Promise）；外部请求等待当前筛选收敛——exception 等待 fetchOpenItems，search 且 panelSearch 非空等待
//     既有 applySearch，之后 nextTick。检索响应迟到也不先滚动、不提前清空请求（F8-07）。
//     externalPending 守卫（F8-07）：外部请求入队起至回执发出止，既有单命中自动定焦 focusSingleHit
//       短路（不调 scrollToArtist——真实滚动与 setPanelScroll 写入面 ArtistPanel.vue:340—344/474—475、
//       PanelList.vue:179—184/160—171 在恢复期间零触达；PanelList.vue:113—119 的保存滚动恢复不受影响
//       ——它是外部定位的基线本身）；守卫只覆盖外部请求在途窗口，既有非外部流程行为不变。
//     kind='locate' → 筛选收敛后用 PanelList 既有 focusArtist(artistId)（ ArtistPanel.vue:474—475 依赖已
//       挂载列表，PanelList.vue:179—185 返回是否可见并只对可见行改 scrollTop）；被 G534 过滤/未找到 →
//       emit 'external-request-failed'（App 传回 ReverseSearchPage 展示真实提示、保留列表位置），不改 scrollTop；
//       可见才 emit 'external-request-handled'；两种回执均终结本次请求（App 收到任一回执即清空
//       artistPanelRequest ref——failed 也清，杜绝关闭重挂后 immediate watch 重消费旧请求，F8-07）。
//     kind='prefill' → 先进入既有单画师复核所用模式：panelMode==='exception' 时先 setPanelMode('search')，
//       再既有 setPanelSearch(name) 写搜索草稿＋既有 applySearch(name) 触发既有姓名检索
//       （B07——setPanelSearch 无检索消费者，检索执行走既有方法单点，ArtistPanel.vue:309；B03 既有
//       搜索→候选→人工确认流程不变；不绕过异常筛选的模式切换，F8-07）；originalUrl 不提交 /api/identify
//       （既有识别契约只反解主页形态——identity/identify.js:47—55、platform/profile.js:22—29；作品页 URL
//       提交将 uncertain，不伪造识别、不改 B03 契约），该 URL 证据经既有面板通知构件显示原文供人工比对
//       （携证人工核实，B07）；applySearch 的既有 Promise 返回面增补确定值：'ok'（检索成功完成）|
//       'failed'（检索失败——既有 catch 分支返回并在收尾 then 透传；空词路径＝'ok'），Promise 收敛后按
//       该返回值发对应回执，不靠完成与否推断（F8-07）；结果页候选区本就展示 returnedUrls
//       原文（§6.3 段6），两处同源同文、单一事实。
//   App.vue 监听 'external-request-handled' 与 'external-request-failed'（两个具名回执的统一接收方——
//     B07/F8-07：收到任一即清空 artistPanelRequest ref；failed 同时承载失败展示）。
//   单图候选动作（ImageEvidence「按候选进入既有核实流程」）＝纯前端预填（emit 上述 'prefill' 请求），
//     不调用 view-artist、不发定位（B06——候选只进人工复核）。

// 会话生命周期（B08）：ReverseSearchPage 挂 window 'pagehide' 监听，经 navigator.sendBeacon
//   POST /api/reverse-search/sessions/:id/close 尽力通知（标签页/文档退出入口）；组件销毁（hash 路由
//   离开——main.js:51—55/70—72 只换组件不卸载文档、pagehide 不触发，既有事实）同样经 sendBeacon
//   尽力通知 close（beforeDestroy 钩子——B08 路由离开边界）；两路通知丢失且未重开时由启动清扫
//   （§2.9 closeStaleSessions 启动恢复）兜底，同文件夹重开由 createSession 接管契约兜底（§2.9——已决裁剪＋
//   未决移交，同一不变量）。

// src/web/reverse-search/group-model.js（纯函数，可脱离 UI 单测）
toGroupView(payload) -> { groups, buckets, progress }   // buckets 固定四项（unverified/conflict/failed/inProgress）、
                                                        // 顺序固定，不因空而消失
```

## §3 状态持有者登记表

### 3.1 新增（本批登记）

| 持有者 | 状态 | 读者 | 写者 | 生命周期 |
|---|---|---|---|---|
| `RS/REPO`（`repository.js` 闭包持 `db`） | `rs_session` / `rs_image` / `rs_attempt` / `rs_source_backoff` 四表 | `RS/GROUP`（经 `viewOf`）、`RS/ROUTES`、`RS/RUN` | 仅 `RS/REPO` 导出函数 | 无内存副本，以表为准 |
| `RS/RUN`（`runner.js` 闭包） | `activeSession: sessionId|null`（全局并发 1）、`queue: sessionId[]`（跨会话排队）、`lastRequestAt`/`blockedUntil`（`Map<windowKey, epochMs>` 绝对截止；windowKey＝search 来源或作品页平台；值源＝响应接收时刻 receivedAt＋该次 `retryAfterMs`（§2.4），与 minInterval 截止取 max；持久化经 `repository.saveSourceBackoff` 响应到达即写，先于关闭检查，R3-B04）、`epochInvalidations`（`Map<imageId, Set<oldEpoch>>`，只登记 reverify 已落库的旧代）、`recoveredSessions: Set<sessionId>`（resumeAll 接管创建——run 收口关闭或续跑的唯一判据，F8-06③） | 仅 `runner.start` / `resumeAll` / 统一发送门 | `resumeAll`（queue 与 blockedUntil 重建、recoveredSessions 接管登记）、routes 的 reverify 后 `invalidateImageRun` | 进程内；activeSession/queue/recoveredSessions 重启由 `resumeAll()` 先恢复遗留会话再入队；blockedUntil 重启由 `repository.activeRetryWindows()`（§2.9）从 `rs_source_backoff` 重建——窗口级持久、跨会话全局生效，reverify/内容变更/裁剪不触碰，未到期不丢（R2-B03） |

### 3.1a 本批新增状态值登记（I4——定义处／唯一写者／读者／缺席语义）

| 状态值 | 定义处 | 唯一写者 | 读者 | 缺席语义 |
|---|---|---|---|---|
| `rs_image.epoch` | 0NN 迁移建表列（§4.2 迁移行），默认 0 | `resetAttempts`（内部单次 epoch+1，同事务——内容变更路径与 reverify 都经它，B12 单写口径，不叠加第二次自增） | `saveAttempt` 守卫（写入比对，§2.9）、`imageEpoch`（runner 开图读取一次，§2.6） | 无缺席态（列随建表存在） |
| `rs_session.status='closed'` | 0NN 迁移＋§2.10 枚举 | 关闭事务路径（`closeSession` 本体；接管与启动恢复复用同一实现——B08 单一关闭实现） | `resumeAll`（恢复集排除）、`saveAttempt`（关闭后拒绝新检查点，F8-05）、`reverify` 资格（409 判定）、runner 发送前与来源推进前检查、GET 会话视图 | 缺席即 `'open'`（建表默认） |
| `epochInvalidations` | `RS/RUN` 闭包（§3.1） | routes 的 reverify 落库返回 `oldEpoch` 后经 `invalidateImageRun` 登记 | runner 统一发送门 | 进程内登记，不持久化；重启后无在途旧 run，重启恢复直接按新检查点执行 |
| `saveAttempt` 原发起会话＋epoch 守卫 | §2.9 REPO 内部语义（非独立状态） | —（判定逻辑，随写入执行） | runner（经 `{ accepted }` 返回值消费，§2.6——拒绝即中止本图剩余来源） | — |
| `SOURCE_ACCESS` 快照接线 | `policy.js` 冻结常量（`Object.freeze`，本批登记值 yande/iqdb=true、saucenao=false） | 无（冻结，无写者） | runner（发送前置判定，§2.6）、`firstPendingSource`（续查起点，§2.7）、routes→grouping（GET 会话分桶，§2.8/§2.11）——三消费面装配同一实例（§4.2 main 行），state/grouping/routes 不 import policy | 装配缺省即 policy 冻结值（同一事实，无第二默认来源，F8-03） |

### 3.2 沿用（不新增、不改语义）

| 持有者 | 说明 |
|---|---|
| `src/server/db.js` `withTransaction` | 建会话＋建图行、关会话＋裁剪复用唯一事务实现，不另写事务 |
| `src/server/platform/http-get.js` `proxyAgents` LRU | 既有模块级状态；`httpPostForm` 复用同一 Agent 选择，不新增缓存 |
| `src/server/artist-panel/stream.js` | 本批不新增事件类、不订阅（进度走单端点轮询，见 §7 S-05） |
| `src/web/shell/store.js`、`panel-stream.js` | 不改 |
| `src/server/identity/repository.js` | `view-artist` 只调用既有只读函数定位画师（`listConflictRows` 为冲突判定唯一实现）；接口增量＝新增只读 `listEffectiveAccountsByPlatformUid`（同一文件复用 `EFFECTIVE_ACCOUNT` 唯一常量，不另造有效性判据）；不新增写入口 |

### 3.3 明确不持有

不新建前端全局 store 键，不新建模块级可变数组/映射。`assess.js`、`state.js`、`grouping.js`、`source-order.js`、`group-model.js` 全为纯函数；`policy.js` 为 `Object.freeze` 常量、无 setter、不进 `loadConfig`（与 `platform/limits.js` 同性质）。`verify.js` 工厂不持状态——`origins` 注入为数据配置（生产缺省取 policy 冻结常量，测试注入本地假站 origin，B02/O-F7-4）；`contentIdentity` 为逐图函数实参（runner 派生、verify.js 消费），非模块状态；`RS/ROUTES` 无状态（view-artist 的组读面经 RS/GROUP 组合，B06）。

## §4 每文件一句职责

### 4.1 服务端（`src/server/reverse-search/`）

| 文件 | 一句话职责 |
|---|---|
| `source-order.js` | 只提供三站顺序与索引链判定的冻结常量与纯函数。 |
| `scan.js` | 只读枚举文件夹内的图片并算出 md5/sha256 指纹。 |
| `adapters/yande-md5.js` | 导出唯一工厂 `createYandeSource({ moebooru, clock })`：把 md5 交给既有 Moebooru 客户端并按其公开返回值（§4.2 tagTypes/retryAfter 增量）归一成统一候选形状（artist 类型标签→作者候选；tagTypes 缺席→author:null）。 |
| `adapters/iqdb.js` | 导出唯一工厂 `createIqdbSource({ clock, origin = POLICY.IQDB_ORIGIN })`（httpPostForm、retryAfterMs 由模块顶层 import，§2.4 通道统一路线）：只把图片表单提交给 IQDB 并按 §2.4 HTML 结果页契约归一成统一候选形状。 |
| `adapters/saucenao.js` | 导出唯一工厂 `createSaucenaoSource({ clock, origin = POLICY.SAUCENAO_ORIGIN })`（httpPostForm、retryAfterMs 由模块顶层 import，§2.4 通道统一路线）：只把图片表单提交给 SauceNAO 并按 §2.4 JSON 契约归一成统一候选形状。 |
| `sources.js` | import 三个适配器工厂并注入 `{ moebooru, clock }`（clock 传三工厂、moebooru 仅传 yande），组装成 `SOURCE_ORDER` 键控的 `{ yande, iqdb, saucenao }` 实例集；自身不 import 通道。 |
| `assess.js` | 唯一判定「该来源结果算不算已核实原创」的纯函数，并给出候选的稳定身份映射。 |
| `verify.js` | 只读回查候选作品链接并核对同图关系与作者归属的唯一实现（523 段1「实际完成必要核对」）；声明折叠计数、输入图归属证据、落点绑定与作者比对全部只在本文件实施（runner/分组不计数不比对——I3 单一权威）；作者关系证据＝作品页作者元数据一致（uid 存在＝双字段一致、uid 缺席＝页锚定产出，S-23/B02）＋落点绑定（S-20/R3-B01）＋身份平台命名空间约束（S-21/R3-B02）＋同图事实与出处独立佐证（S-22/B01——声明按不同原文折叠计数（必要条件）＋页声明原图资源 md5 与输入图 md5 相等（充分性判据，F8-01））；发送只经 runner 注入的 `sendGet` 统一发送门（不 import httpGet，F8-04）；暂时故障回传同一通道换算的 `retryAfterMs`（F8-04）；工厂收 `origins` 数据注入（生产缺省 policy 冻结值，测试注入假站 origin，B02/O-F7-4）。 |
| `state.js` | 从 attempt 事实派生单图状态与续查起点。 |
| `runner.js` | 逐图按顺序查来源、先落账再推进、失败不冒充已查完；开图一次读 epoch 整图恒用并比对失效登记（B12/F8-08）、contentIdentity 按帖派生（B01——声明折叠计数与归属判定不在本文件，I3）、统一发送门唯一实现（search 直查与 verify 侧 sendGet 同一资格函数，F8-04）、saveAttempt 携带原发起会话且 accepted=false 即中止剩余来源（B12/F8-05）、来源推进前停机检查（B08）、启动恢复准入＝running 才接管入队（open/idle 只清扫，F8-06）、接管会话收口关闭或续跑（F8-06）。 |
| `grouping.js` | 把逐图结果按已核实画师归组，未知/冲突/失败另列。 |
| `repository.js` | 本域四表的唯一读写者（含范围裁剪、启动恢复清扫与 running 准入接管、窗口级限流、`rs_image.epoch` 单写者 resetAttempts 与 saveAttempt 原发起会话＋epoch 守卫、`imageEpoch` 唯一读点、closeStaleSessions 启动恢复——B08/B12/F8-05/F8-06/I4）。 |
| `policy.js` | 冻结的来源主机白名单、转载图库主机集、三站目标 origin 常量（适配器默认注入，测试注入假站，O-F7-4）、来源接入开关（SOURCE_ACCESS：yande/iqdb=true、saucenao=false——凭据缺口闭合前不可调用，B03）、各平台作品页形态＋作者关系证据提取＋输入图归属证据提取（页声明原图资源与登记证据 origin）规则组（WORK_PAGE_FORMS，verify.js 归属核对前置，S-20/S-22/R3-B01/F8-01）、单次请求超时、每来源最小请求间隔（minIntervalMs）与 IQDB 输入边界常量，无 setter。 |
| `routes.js` | 只解包参数并调用域函数，不写业务判定；GET 会话四桶组合传入装配的 access 快照（不 import policy，F8-03）；view-artist 组读面经 RS/GROUP 组合 viewOf 的 images（B06——无前缀分派、无 name/host 预填分支）。 |

### 4.2 既有文件增量

| 文件 | 增量职责 |
|---|---|
| `src/server/platform/http-get.js` | 新增 `httpPostForm`（与 `httpGet` 共用同一超时/中止/头采集/错误分类实现；redirect:'manual'——3xx 不追跳转、POST 字节不离开目标主机，B03）与纯转换导出 `retryAfterMs(rawValue, nowMs)`（实现＝probe-plan.js:74—80 算法原样迁入，Retry-After 唯一换算实现，B10）。 |
| `src/server/account-health/probe-plan.js` | 删除 `parseRetryAfterMs` 本体（换算迁至 `platform/http-get.js` 唯一实现，B10——两个在用入口追到同一转换）；其余导出零改动。 |
| `src/server/account-health/probe-runner.js` | 改从 `platform/http-get.js` import `retryAfterMs`，缺席默认 `?? 0` 保留在探活入口（业务默认差别，B10）；其余装配零改动。 |
| `tests/unit/platform/egress-whitelist.test.js` | `EGRESS_WHITELIST` 增 B09 四行；新增符号断言：四行各自对 http-get.js 的 import 符号集恰为登记集（yande-md5={retryAfterMs}、iqdb={httpPostForm,retryAfterMs}、saucenao={httpPostForm,retryAfterMs}、runner={httpGet}——统一发送门唯一 GET 包装，F8-04）——额外、缺席、符号变更、白名单行删除均红（B11）；verify.js 不在名单：出现任何 http-get.js import 即名单外＝红（F8-04 变异挡点——有 import 必未受门控）；既有按路径扫描判定与前端静态守卫零改动。 |
| `src/server/platform/adapters/yandere.js` | 两项可选增量（既有调用方零改动）：① `fetchPosts` 增可选 `includeTagTypes`——true 时按冻结原件 :7362—7370 `getPostDetail` 同款协议请求 `/post.json?api_version=2&tags=...&include_tags=1`，公开返回增 `tagTypes`（顶层 result.tags 原样透传，缺席 null；v2 根对象 `{posts,tags,votes}` 还原 works＋tagTypes，三态见 §2.4；无数值编码分支）；② 失败分支公开 `retryAfter` 头值原文透传（限流窗口传递，§2.4）。不透传 source——既有 `originUrl` 已承载原始 post.source（yandere.js:64）。 |
| `src/server/identity/repository.js` | 新增只读 `listEffectiveAccountsByPlatformUid(platform, accountUid)`：按既有 `EFFECTIVE_ACCOUNT` 唯一常量过滤后返回账号数组；既有导出零改动。 |
| `src/server/http/routes.js` | 装配 `createReverseSearchRoutes` 一行，依赖经组合根注入。 |
| `src/server/main.js` | 装配链（R3-B03）：构造 `RS/REPO` → `createSources({ moebooru, clock })`（sources.js 内部 import 三工厂并传 `{ moebooru, clock }`，实例闭包持依赖）→ `RS/VERIFY`＝`createCandidateVerifier()`（生产零参——origins 缺省取 policy 冻结常量，verify.js 顶层 import `retryAfterMs`、不 import `httpGet`，返回实例 `{ verifyCandidate }`）→ `RS/RUN`（与 sources 同一 clock；统一发送门内顶层 import `httpGet` 作唯一 GET 包装，F8-04）→ `createReverseSearchRoutes`——access 快照装配单点：`SOURCE_ACCESS` 同一实例传 runner 与 routes（runner/续查/GET 分桶三消费面同源，F8-03）；启动时只调 `resumeAll()`（内部先 closeStaleSessions 清扫遗留、running 遗留接管未决入队、再经 `activeRetryWindows` 重建限流窗口，§2.9/F8-06）。 |
| `src/server/db/migrations/0NN_reverse_search.sql` | 建本域四表（含 `rs_source_backoff` 窗口级限流表（window_key PK）与 `rs_image.epoch` 在途守卫列，§2.9）与唯一约束；编号按 S-12 契约在开工派单时定。 |
| `src/web/api.js` | 新增本域请求函数（唯一前端 /api 出口）。 |
| `src/web/shell/routes.js` | 新增精确形态 `#/reverse-search` 与 `#/reverse-search/:sessionId`。 |
| `src/web/App.vue` | 内容槽新增本页分支一行，并作为组合宿主接线 ReverseSearchPage 与 ArtistPanel 的 `externalRequest`/`external-request-handled`/`external-request-failed` 事件契约：收到请求即 `setPanelOpen(true)`（store.js 既有公开 setter）再传递 `externalRequest`——侧栏关闭时先打开再消费（B07）；监听 `external-request-handled` 与 `external-request-failed`，收到任一回执即清空 artistPanelRequest ref（failed 也清——杜绝关闭重挂后重消费旧请求，B07/F8-07）；不读写组件内部字段；消费证据＝§2.12 契约＋§6.4 段5 e2e 用例。 |
| `src/web/artist-panel/PanelHeader.vue` | 新增「杂图搜图」按钮，属标题行操作区、随 seq 506 显隐规则走，发出既有事件，不自作路由。 |
| `src/web/artist-panel/ArtistPanel.vue` | 把该事件转成一次 `location.hash` 赋值（与 `TopBar.vue#openDashboard` 同范式，不新增导航层）；新增公开 prop `externalRequest` 与事件 `external-request-failed`/`external-request-handled`，immediate watch 消费外部定位/预填请求（挂载即消费非空初值＋后续变更各一次——B07；prefill 走既有 setPanelSearch＋applySearch 单点触发检索并按 applySearch 返回值 'ok'/'failed' 发回执，B07/F8-07；externalPending 期间既有单命中自动定焦短路——恢复期滚动与保存值零写入，F8-07；消费证据＝§2.12 契约＋§6.4 段5 e2e 用例；B03 内部流程不变）。增量体积预算（O-F7-2）：新增 prop/watch/回执/通知行合计预估 ≤700 B（现文件 18,840 B、余量 1,160 B）；若实测超出 20,000 B，按功能边界把 `externalRequest` 消费逻辑（watch 回调体）拆为 `src/web/artist-panel/external-request.js` 纯函数（依赖注入 scrollToArtist/applySearch/setPanelSearch/回执与通知 setter）——拆分边界预先登记，不事后压缩。 |
| `tests/unit/web/routes.test.js` | 新增 `#/reverse-search` 与 `#/reverse-search/:id` 的精确形态用例，及非精确形态回 home 的反例。 |

### 4.3 前端（`src/web/reverse-search/`）

| 文件 | 一句话职责 |
|---|---|
| `ReverseSearchPage.vue` | 承载文件夹输入、进度与结果三态的本页外壳；pagehide 时经 sendBeacon 尽力通知 close（§2.12 会话生命周期，B08）。 |
| `group-model.js` | 把服务端 payload 转成固定四项分桶的纯函数视图模型。 |
| `GroupList.vue` | 渲染画师分组与四个固定分区（unverified/conflict/failed/inProgress），并提供「查看画师」按钮。 |
| `ImageEvidence.vue` | 渲染单图的逐来源查询状态与候选证据。 |

新页面构件取值沿用冻结原件样式块（`prepareStyle`/`ydStyle`/`customStyle`，AGENTS §0），不引入新配色/间距刻度。

## §5 依赖顺序表

| 本批消费的数据 | 提供方 | 提供批次／来源 | 状态 |
|---|---|---|---|
| 用户选定的库外杂图文件夹路径 | 用户输入（前端表单） | 本批新增，无前置 | 可排 |
| 文件夹内图片字节与文件名 | `node:fs`（只读） | 运行时 | 可排 |
| 图片扩展名判定 | `src/server/library/naming.js#isImageFileName` | B03 既有 | 可排 |
| 唯一出网点（含 POST 表单） | `src/server/platform/http-get.js` | B02 既有；本批新增 `httpPostForm` | 可排（同文件增量） |
| Yande md5 检索与作者类型资料 | `src/server/platform/adapters/yandere.js#createMoebooruClient`（`fetchPosts` 增可选 `includeTagTypes`/`tagTypes` 与失败 `retryAfter` 透传，见 §4.2） | B02 既有；本批登记接口增量（协议锚点＝冻结原件 :7362—7370、类型名键 :7352/:7354） | 可排 |
| 故障/限流分类 | `src/server/platform/failure.js#outcomeFromResponse` | B02 既有 | 可排（B04：verify.js 消费同一分类区分暂时故障与确认失效页——可读 2xx 也在映射内） |
| 出处声明观察位集与输入图 md5（contentIdentity） | RS/RUN（runner 从 yande 行候选按 sourcePostId 分组派生 claims 原文、inputMd5 取步骤 1 同一读盘指纹，§2.6——每帖承载声明原文，独立声明折叠计数与输入图归属判定由 verify.js 实施、runner 不计数，F8-01/I3） | 本批新增 | 可排 |
| 作品页形态与各平台请求 origin（WORK_PAGE_FORMS） | `policy.js` 冻结常量 | 本批新增 | 可排（verify.js 工厂 origins 生产缺省取此值；测试注入本地假站 origin——数据配置，B02/O-F7-4） |
| 既有画师只读定位（`view-artist`） | `src/server/identity/repository.js` | B03 既有 | 可排 |
| 既有单画师核实/添加流程入口 | `src/web/artist-panel/ArtistPanel.vue`（搜索→候选→确认） | B03 既有 | 可排 |
| 画师侧栏滚动定位 | `src/web/artist-panel/ArtistPanel.vue#scrollToArtist` | B03 既有 | 可排 |
| 前端唯一 /api 出口 | `src/web/api.js` | B02 既有 | 可排 |
| 事务边界 | `src/server/db.js#withTransaction` | B01 既有 | 可排 |
| 迁移基线 017/018（B05 相似域/dpy） | B05 M5（未交付，`artifacts/B05/m5-plan.md` 已分配号） | depends @B05-M5（迁移落地序：017/018 先于 0NN 落地，见 S-12） | 阻塞（B05 M5 落地后可排） |

**不消费**：`work` / `work_source` / `work_version`（正式图库域）、`local_file`（本地文件域）、`crawl_*`（抓取域）、`similarity_*`（B05 相似域）、`artist_name`/`account` 写路径（B03 写面）。本批对身份域只有读，对图库域零接触——这直接对应 522/523/525 的「只读、不自动导入正式库」义务段。

**M 切分：一个 M，不拆（S-19，工程选择而非唯一合法方案）。** 理由：

1. 五条 seq 共用同一份 `rs_session`/`rs_image`/`rs_attempt` 表与同一个 runner 权威实现；单 M 一次收口，避免同一模块文件二次收口时对已收口面做增量重审。
2. 522 定的顺序契约（`SOURCE_ORDER`）与 523 的停止条件、524 的分组、525 的入口、526 的留存串在同一条数据链上；按 seq 拆 M 会交付半成品数据链，中间态不能独立收口。
3. 依赖表（含迁移前置行）落地后无「提供方尚未落地」的阻塞行（对照 B05 M2 因 r2/r3 缺提供方而返工的教训）。

替代方案（S-19）：按 seq 拆 B09-A（522/523 数据链）＋B09-B（524/525/526 视图与留存）——不复制权威实现，但两批都要动 repository/routes 同一文件，第二次收口需增量重审已收口面，成本高于单批。

实施顺序（同一 M 内；前置＝B05 M5 的 017/018 已落地）：`0NN` 迁移 → `source-order` / `assess` / `state` 纯函数与单测 → `scan` / `adapters` / `sources` ＋ `httpPostForm` → `repository` → `runner` → `grouping` → `routes` ＋ 装配 → 前端 `group-model` → `GroupList` / `ImageEvidence` / `ReverseSearchPage` → 入口与路由 → e2e。

## §6 验收断言

全部断言可运行：`node --test` 为单元/集成唯一入口，e2e 走 `npx playwright test tests/e2e/reverse-search`。用例名固定含 seq，便于逐行回填 `fill.json`。**真实站点连通性不在本批证据范围内**（见 §7 S-01），本批证据一律基于本地假站点（真实 socket），与 B02 `tests/integration/platform/adapters.test.js` 同范式。

### 6.1 seq 522（12 段全覆盖）

| 段 | 断言 | 载体 |
|---|---|---|
| 1 choice | `SOURCE_ORDER` 冻结为 `['yande','iqdb','saucenao']`，不可被写入 | `tests/unit/reverse-search/source-order.test.js`「522 顺序常量为321且冻结」 |
| 2 topic | 会话存用户输入原文 `folderPath`（不改写、不解析；scan 的 realpath 仅扫描安全用，不回写会话） | 「522 会话保留原始文件夹路径」 |
| 3 `rule:` | —（字段名，无独立义务） | — |
| 4 撤销 G19 | 库外路径可建会话；`POST /api/reverse-search/sessions` 不校验路径是否在 `libraryRoot` 内 | `tests/integration/reverse-search/sessions.test.js`「522 库外文件夹可建会话」 |
| 5 混合画师 | 同一文件夹内两个不同作者的图分别归到两个分组；不按父文件夹名归组 | `tests/unit/reverse-search/grouping.test.js`「522 同文件夹混合画师不按父目录归组」 |
| 6 321 顺序 | runner 对每图按 `yande→iqdb→saucenao` 调用；三者均在表中，缺一不可 | `tests/integration/reverse-search/runner.test.js`「522 逐图按Y→IQDB→SauceNAO调用」 |
| 7 出处可信度 | 命中图库 post 或转载图库主机（`originalUrl` 为空、命中索引链/转载主机集）时 verdict 为 `index_only`，不置 `verified`；实际返回链接与线索由 attempt 落账（§2.9 `saveAttempt`）承载、逐图证据视图由 524 段6 承载；yande 候选 `indexUrl` 恒为站内 post 页链接 `https://yande.re/post/show/{sourcePid}`（各站线索；机检编号 522-7，业务正文第 4 条）；yande 作者候选来自提供方 `tagTypes` 类型映射（假站以真实上游 api_version=2 形状经真实 fetchPosts 产出，不经 Danbooru 形状）；tagTypes 缺失 → author:null 如实缺席；yande 每候选附 `sourcePostId`＝所在帖 sourcePid（同帖多 tag 候选共享——contentIdentity 按帖分组派生声明观察位的分组键，B01）；iqdb 候选恒 `originalUrl:null`/`author:null`、`indexUrl`＝命中图库 post 链接；saucenao `header.status!==0` → `read_failed` 不冒充无命中、`results` 空＋status0 → 真空无命中、`ext_urls` 索引链 → `indexUrl`；saucenao 多 `ext_urls` 经候选 `returnedUrls` 全量落账可追溯（保留证据与回查选择分离，R3-B05）；Sauce 标准正例（`data.member_id`＋`/artworks/900001`）→ identityOfCandidate 得 `uid:pixiv:123`（§2.5 优先级①，R3-B02） | `tests/unit/reverse-search/assess.test.js`「522 相似命中不构成原创确认」＋「522 转载主机命中不构成原创确认」＋「522 候选 indexUrl 为 yande post 页链接」＋「522 作者候选来自类型映射、缺席为null」＋「522 候选携带sourcePostId按帖分组」＋「522 iqdb候选恒空originalUrl」＋「522 saucenao正文失败不冒充无命中」＋「522 saucenao多链接留证」＋「522 saucenao标准pixiv正例uid入key」 |
| 8 只读不导入 | 跑完整会话前后：身份域与正式域全表逐值快照一致（artist/artist_name/account/work/work_source/work_version/crawl_*/local_file，非仅行数——改值也变红）；用户文件夹内文件 mtime/sha256 不变；rs_* 四表外零写入 | `tests/integration/reverse-search/sessions.test.js`「522 全流程他域逐值零变更」 |
| 9 旧脚本隔离 | `rg -n "yande_similar|open_artist_waterfall|yande_rename" src/` 返回 0 命中（扫描范围限产品代码 src/，不含测试自身引用） | 「522 无旧脚本调用」＋ `tests/unit/reverse-search/legacy-isolation.test.js` 断言 src/ 零命中 |
| 10 接入状态 | 缺席与行为断言：(a) 适配器模块导出面恰为一个工厂（`createYandeSource`/`createIqdbSource`/`createSaucenaoSource`；模块层反射＝动态 import 后键集），实例方法面恰为 `{ search }`（实例层反射＝`createSources` 返回值键集）——node:test 反射断言两层都核（多一键即红）；(b) `policy.js` 并发/超时/minInterval/IQDB 输入边界/作品页形态＋作者关系证据＋输入图归属证据提取规则（WORK_PAGE_FORMS，含页声明原图资源与登记证据 origin，F8-01）/三站 origin/来源接入开关（SOURCE_ACCESS）常量存在且被 runner/适配器/verify 消费；(c) `rg -n "免费|无限|batch|批量" src/server/reverse-search` 0 命中（默认正则不转义，范围限产品代码）；(d) 全局并发 1：两会话并发 start 仅一个在跑；(e) 第二次请求不早于 minInterval（假站＋注入时钟）；(f) 超边界输入落 `not_queried(input_out_of_bounds)` 零请求；(g) 假站 429＋`Retry-After: 120`（注入时钟非零 t0）→ `retryAfterMs=120000` → `blockedUntil=t0+120000`，窗口内该来源零请求；(h) HTTP 日期形式 `Retry-After: <未来时刻 T>` → 按 §2.1 换算，不早于 T 重查（两种合法形状都不丢）；(i) t0 得 120s → t0+1s 退出 → t0+2s resume：窗口经 `rs_source_backoff` 持久、`activeRetryWindows` 重建（§2.9），恢复后窗口内仍零请求、窗口后重查；(j) yande 假站 429＋`Retry-After: 120` → 提供方公开 `retryAfter` 原文 → `retryAfterMs=120000`；(k) reverify → 重启 → 窗口内同来源零请求（窗口行保留）；(l) 内容变更 resetAttempts → 重启 → 窗口内同来源零请求；(m) 已决裁剪（closeSession/closeImage）→ 重启 → 窗口内同来源零请求；(n) 关闭发生在响应之前／收到响应尚未落账：`saveSourceBackoff` 先落库（§2.9）、随后 `saveAttempt` 在同一事务读原发起会话 closed 并拒绝（accepted=false，F8-05）、来源推进前关闭检查中止 → 无新请求 → 重启 → 同窗口 key 内零请求（R3-B04；B12 accepted 拒绝同规则）；(o) saucenao 接入未闭合（access=false）→ runner 零 POST、该来源落 `not_queried(access_disabled)` 留证、图状态不受其影响（B03 零外发）；(p) saucenao 假站（注入 origin）返回 307 Location 指向另一假站 origin → 目标 origin 零请求、零字节，attempt 落 `http_307` unavailable（redirect:'manual'，白名单外跳转零图片传输，B03/O-F7-4）；(q) 接入开启后续查：前两站已留检查点、第三站 access_disabled 的图在新装配 access=true 后同 run/resume 只补第三站（同一发送门＋假站装配，关闭时零 POST、原 access_disabled 行保留）；启用前 GET 会话视图按同一 access 快照展示该来源待补、启用后续查中 GET 视图显示 partial/inProgress 且前两站 checkpoint 逐字节不变（access 快照装配单点接 runner/续查/GET 分桶，F8-03）；(r) 关闭发生在来源 search 与作品回查 GET 之间 → close 后零新 GET，先收窗口保留、后到的响应不产生新检查点（F8-05）；(s) 越界组合落终态：合法扫描图 Yande 无命中＋IQDB 真正越界＋SauceNAO 关闭 → imageStateOf 判 `unverified` 终态、firstPendingSource=null——与「无待续查项」同结论，不落 partial/inProgress（F8-03） | `tests/unit/reverse-search/assess.test.js`「522 适配器导出工厂与实例面」＋ `tests/integration/reverse-search/runner.test.js`「522 控制常量存在且被消费」＋「522 无免费无限声明」＋「522 全局并发为一」＋「522 最小间隔生效」＋「522 越界输入零请求」＋「522 429限流窗口零请求（非零t0）」＋「522 Retry-After日期形式不早于T」＋「522 限流窗口跨重启零请求」＋「522 yande限流头直通」＋「522 接入未闭合零外发留证」＋「522 接入开启后只补原关站」＋「522 接入开启GET视图同快照待补」＋「522 越界组合落终态与无待续查项一致」＋「522 来源与回查间关闭零新GET」＋ `tests/integration/reverse-search/persistence.test.js`「522 reverify后重启窗口零请求」＋「522 内容变更后重启窗口零请求」＋「522 裁剪后重启窗口零请求」＋「522 关闭在途429重启窗口零请求」＋ `tests/integration/reverse-search/adapters.test.js`「522 白名单外跳转零图片字节」 |
| 11 后发定案 | 停止/分组/入口/留存分别落在 `runner`/`grouping`/`routes`/`repository`，四处各有对应用例 | 见 6.2—6.5 |
| 12 effectiveness | —（元数据） | — |

### 6.2 seq 523（8 段全覆盖）

| 段 | 断言 | 载体 |
|---|---|---|
| 1 choice | Q1-A：核实即停，不强制三站全查 | 「523 核实后停止后续来源」 |
| 2 topic | —（主题句） | — |
| 3 `rule:` | —（字段名） | — |
| 4 依序＋即停 | 首站（Yande）真实契约核实正例（B02）：假 Yande md5 精确命中两帖、两帖用不同声明原文同指同一假 Pixiv 作品页（独立佐证成对——按不同原文折叠计数，S-22/B01；页声明原图资源与输入图同字节——输入图归属证据成立，F8-01）→ yande 候选页锚定核实（假 Pixiv 作品页 preload 元数据命中——假 Pixiv origin 经 `createCandidateVerifier({ origins })` 注入、真实 socket，O-F7-4/B02）→ `verified_original` → 后续来源落 `not_queried`（reason=`stopped_after_verified`）且不再发请求——首站正例走真实适配器契约四段证据（md5 命中＋两帖不同同指声明＋页声明原图资源与输入图同字节——归属证据段，F8-01＋作品页作者元数据），不借改写输出形状；核实落账后、跳过落账前中断，恢复后补写跳过行且零请求（checkpoint 写入/读取形状见 §2.9）；红例（B01，522-7 逐字落实）：假 Yande 仅命中一帖、其 `post.source` 误填另一有效假 Pixiv 作品页（页锚定与作者核对全可过）→ `source_claim_unsupported`；同 socket 第二红例＝两帖逐字复制同指另一有效假 Pixiv 作品页、该页实际只发布另一图（落点与作者元数据真实）→ 仍 `source_claim_unsupported`，不把无关作品核实为原创（F8-01）；同 socket 第三红例（F8-01 本轮）＝两帖用不同声明原文同指同一假 Pixiv 作品页（`/artworks/900002` 与同址 `?ref=mirror`）、页落点与作者元数据真实但页声明原图资源字节 md5 ≠ 输入图 md5（页实际发布另一图）→ 仍 `source_claim_unsupported`、不产出 `verified`、不写 `stopped_after_verified`、iqdb/saucenao 请求计数 ≥1（零停查观测点）、不进已核实组；三类红例均 index_only 继续查后续来源、不停止、不归组、关闭后不裁剪 | `tests/integration/reverse-search/runner.test.js`「523 首站核实走真实Yande契约」＋「523 首站核实后后续来源零请求」＋「523 核实落账后中断恢复零请求」＋「523 单一转载声明无独立佐证不核实」＋「523 复制声明不是第二独立观察位」＋「523 同作品异图声明不构成输入图归属」 |
| 5 区分匹配与原创 | 首站仅 `index_only`（含转载图库主机命中）时继续查下一站；三站均 `index_only` 时终态 `unverified`；核对分支一律不产出 `verified`、不提前停止——平台未登记作品形态（`not_verifiable_platform`，声明型 target 经回查分支在正常链路产出并随 attempt 留证，R3-B01 唯一未登记出口）、主页/用户页/非作品链接（`not_work_link`，同属声明型 target——`post.source`='/users/123' 的单候选不发核验 GET、保留 reason、继续后续来源，F8-02）、条目 uid 命名空间错配（`not_verifiable_platform`——uid:* key 只接受同平台作品页证据，R3-B02；uid 缺席候选不走该分支、走页锚定，S-23）、链接失效确认（`page_unreachable`＝404/410 终态）、跨域跳转落点（`redirect_off_domain`——登记作品 URL 302 落到未登记域的末页即使含同名同 UID 元数据也拒核，R3-B01 落点绑定）、同源末页换作品号（`not_verifiable_work`——落点平台与作品号须与请求双向相等方可取作者证据，R3-B01 落点确认）、正文结构错误（verify_temporary/read_failed——恢复重查，见段6）、userId/userName 与身份参照不一致（`author_not_attributed`，仅条目 uid 存在时比对）、核对通道故障（`channel_unavailable`）；同图关系与出处佐证判据（B01，S-22）：yande 无命中（contentIdentity=null）→ 回查得 `source_relation_unconfirmed` → index_only 不核实（相似图与同图不可区分——r7 反例「构图接近但内容不同的 Pixiv 图＋作者一致」在此拒绝，不产出 verified、不停止、不归组、关闭后不裁剪）；声明全部不可解析 → `source_claim_missing`；可解析声明同指为零（全指向其他作品页）→ `source_mismatch`（yande 候选不可达——自身所在帖声明恒同指）；被核作品身份同指 ≥1 但独立声明数不足 2（yande 候选：自身所在帖占其一，须另有独立帖且声明原文不同地同指——单一转载帖声明与逐字复制声明都不可核实，522-7 逐字；iqdb/sauce 候选：任一 md5 帖独立同指即成对，同指 ≥1 即成对）→ `source_claim_unsupported` 终态留证继续（含 F8-01 异图反例：不同原文同指异图、页真实作者——页侧归属证据判否，见段4 第三红例）；r7 B01 假通过反例（唯一 md5 帖 source 误填他者有效作品页、页锚定与作者核对全过）在 `source_claim_unsupported` 拒绝——声明与被核 URL 同源自比已删除；关系成立（≥2 个不同独立声明同指——必要条件）＋输入图归属证据成立（页声明原图资源 md5 与输入图 md5 相等——F8-01）＋作者一致（uid 存在双字段／uid 缺席页锚定产出）＋落点绑定 → verified；B05 冲突：两条 name key 候选给出解析为不同作品的 Pixiv 链接 → conflicts 非空（互不相同作品身份——等价关系＝WORK_PAGE_FORMS 解析，B05 单一实现）→ `conflict` 桶、不产出 verified、继续查后续来源；同一作品的不同原文写法（带/不带查询串）→ 不判冲突；单一 name key 候选（有独立佐证）→ 页锚定核实可 verified；R3-B01 反例输入＝真实作者 Bob 的作品页、正文评论区出现 `Alice` 与指向 `/users/123` 的链接、候选 Alice/123 → 仍拒核（作者元数据不因正文出现同名/链接而改变）；R3-B01 落点确认反例＝请求 pixiv `/artworks/900001`、同源末页 `/artworks/900002`（200、`redirectedOffDomain:false`）且其预载数据同时含两作品条目、被核号条目作者与身份一致 → 仍 `not_verifiable_work` 拒核、不写 `verified`（落点不是被核作品页）；R3-B02 反例＝twitter 索引条目 `member_id='123'`/Alice、首个非索引链接为 pixiv `/artworks/900001`、pixiv 真实作者恰为 `'123'`/`Alice` → `not_verifiable_platform` 拒核、不写 `verified`（条目 uid 命名空间约束，链接不出网即拒核）；正例＝作品页 preload 元数据 userId/userName 双字段一致（条目 uid 候选）或页元数据产出（页锚定候选）→ matched（不是一律拒核）；两个互不相同作品身份声明并存时 `conflicts` 非空不产出 `verified`（verdict 保持四值）；三源响应辨识按 §2.4 契约（yande v2 三态、iqdb 页面结构、saucenao header.status） | 「523 仅转载命中继续查询」＋「523 三站仅转载为未确认」＋「523 转载主机命中继续查询」＋「523 用户主页声明留证不核实且不发回查GET」＋「523 未登记平台声明留证不核实且不发回查GET」＋「523 同名非作者区链接不核实」＋「523 作者元数据命中核实」＋「523 跨域跳转落点不核实」＋「523 同源末页换作品号不核实」＋「523 跨平台身份证据不核实」＋「523 链接失效不提前停止」＋「523 作者不对应不提前停止」＋「523 多候选冲突不产出已验证」＋「523 同一作品不同原文不判冲突」＋「523 三源响应辨识」＋ `tests/integration/reverse-search/runner.test.js`「523 相似图同图事实缺席不核实」＋「523 出处声明不一致不核实」＋「523 出处声明不可解析不核实」＋「523 单一转载声明无独立佐证不核实」＋「523 复制声明不是第二独立观察位」＋「523 关系成立且作者一致核实」＋ `tests/unit/reverse-search/assess.test.js`「523 缺UID两声明判冲突」＋「523 同一作品两种原文写法不互判冲突（真实适配器形状直喂 selectVerifyTarget/assess——Sauce 接入未闭合，runner 级不可达，本例以纯函数层为载体，B05）」＋「523 单一缺UID候选页锚定核实」 |
| 6 耗尽/受限/异常 | 某站 `http_429`/`timeout` 时该 attempt 落 `unavailable`，图终态 `failed`，且 `failed` 与 `unverified` 不同桶；作品回查暂时故障（B04，映射单点＝outcomeFromResponse，分流消费）：回查 429/正文读取超时/5xx/**可读 2xx 带 `x-requires-login` 头**（`requires_login` 在映射内、不漏进正文解析分支）→ `verify_temporary`（checked:false）→ attempt `unavailable` → 图 `failed`，恢复时该站重查、不落终态；回查 429 的 `Retry-After` 由 verify.js 用同一通道换算并经 runner 写入作品页平台 windowKey，发送前同一门消费（固定假回查 origin：两张真实扫描图——第一张回 429 且 `Retry-After: 120`，第二张及重启窗口内同平台零回查 GET、到期后真实 GET 恢复；变异挡点＝白名单符号断言（verify 无 http-get.js import 行）＋第二图回查请求计数；前置拒核零 GET 不占门与计时，F8-04）；正文结构错误（B04，与确认失效分开断言）：可读 2xx 但 preload JSON 不可解析/meta 缺失/illust 条目缺失/字段缺失 → `verify_temporary`（outcome=read_failed）恢复重查——不作终态；确认失效页（404/410）→ `page_unreachable` checked:true 终态留证、恢复跳过——三类（暂时故障/正文结构/确认失效）可区分留证与重查行为；限流窗口持久与跨重启协议以 §6.1 段10 (g)—(i) 为权威断言（此处不重复计用例） | 「523 限流不冒充无命中」＋「523 回查暂时故障不落终态恢复重查」＋「523 回查429进入统一发送窗口」＋「523 可读2xx授权响应进分类入口恢复重查」＋「523 正文结构错误恢复重查」＋「523 确认失效页终态留证」 |
| 7 继承安全范围 | `fs` 写方法（`rename`/`unlink`/`mkdir`/`writeFile` 等）在 `src/server/reverse-search/` 全目录零调用；整链只读由 §6.1 段8 全表逐值快照共同证明 | `tests/unit/reverse-search/legacy-isolation.test.js`「523 反搜域无文件写调用」＋「522 全流程他域逐值零变更」 |
| 8 不扩大范围 | 停止逻辑只在 `assess.js`；展示方式不因本条锁定（`group-model.js` 只做分桶，不含排序锁定） | 「523 停止判定单一实现」 |

### 6.3 seq 524（9 段全覆盖）

| 段 | 断言 | 载体 |
|---|---|---|
| 1 choice | Q2-B：默认按已核实画师分组 | 「524 默认按画师分组」 |
| 2 topic | —（主题句） | — |
| 3 `rule:` | —（字段名） | — |
| 4 分组与计数 | 每组 `images.length` 等于该组实际图片数；分组名取自已核实 author，不用文件夹名 | `tests/unit/reverse-search/grouping.test.js`「524 组内数量等于真实图片数」 |
| 5 仅可靠身份归组 | 证据不足/冲突/失败的图分别落 `unverified`/`conflict`/`failed` 三桶，三桶与 `inProgress` 桶恒定存在（空也渲染，526 段1）；已核实图恒按 'uid:*' key（页身份 key，verify.js 单点产出——§2.5/§2.8）解析 (platform,uid) 进组，组字段含 `originalUrl`（来源＝该组已核实候选的 originalUrl，经 assessSourceResult 派生——view-artist 预填证据来源，B06 单一组合实现）——核实充分条件＝同图事实成立（yande 命中，S-22/B01）＋输入图归属证据成立（页声明原图资源 md5 与输入图 md5 相等——F8-01，verify.js 唯一判定点）＋出处声明独立佐证（被核作品身份 ≥2 个不同原文声明同指——计数唯一实施点＝verify.js，必要条件，I3/F8-01）＋作品页作者元数据一致（条目 uid 候选双字段一致／页锚定候选页元数据产出，S-23）＋落点绑定（本次响应 finalUrl＝解析文档、未跨域、且落点平台与作品号同请求双向相等——同源末页换作品号 `not_verifiable_work` 拒核，R3-B01）＋身份平台命名空间约束（条目 uid 存在时链接平台 ≠ key 平台 → `not_verifiable_platform`，跨平台同号同名不 matched、不归组，R3-B02）；关系未核实图（同图事实缺席/声明无独立佐证/冲突）不进已核实组（B01——区分「页面作者一致、搜索仅给相似图」与「已核实当前图片出处、作者」）；两条 name key 解析为不同作品的声明判冲突进 `conflict` 桶（B05——等价关系＝WORK_PAGE_FORMS 解析）；单一 name key 候选（有独立佐证）经页锚定核实后进组；Sauce 真实形状正例（`data.member_id`＋`/artworks/900001` → `uid:pixiv:123`）进已核实组的完整前置＝同图事实＋yande 声明同指＋作者一致＋落点绑定（R3-B02 全链）；同名异 UID 判冲突不核实、同 UID 异显示名同组（name 取首条留证据）、已知平台无 UID/平台未识别候选不借页面同名进组、跨平台同号同名候选不进已核实组 | `tests/unit/reverse-search/grouping.test.js`「524 未核实与冲突与失败与进行中四桶恒在」＋「524 不按相似分归组」＋「524 同名异UID不并组」＋「524 同UID异显示名同组」＋「524 无UID候选不进已核实组」＋「524 跨平台同号同名不进已核实组」＋「524 Sauce标准正例进已核实组」＋「524 关系未核实图不进已核实组」＋「524 组携带已核实originalUrl」＋「524 缺UID冲突进冲突桶」 |
| 6 逐图留证 | 每张图保留 `relPath`、缩略图（raw 端点渲染）、逐来源 attempt（含 `not_queried` reason、`unavailable` 的 outcome 与核对 reason）、候选链接与冲突证据（yande 作者候选来自类型映射；author:null 缺席如实展示，§6.1 段7）；候选 `returnedUrls` 全量展示（多 `ext_urls` 实际返回链接可追溯，R3-B05）；点开组可读单图证据；进行中图（pending/partial）留在当前视图（inProgress 桶）；缩略图 raw 端点按指纹读取边界（读盘 sha256 比对 `fingerprintOf`——一致才返回，不一致 409 不返回字节、不把换代内容当旧证据展示，B09） | `tests/e2e/reverse-search/groups.spec.js`「524 单图证据含三站状态」＋「524 单图证据含缩略图与错误未查询原因」＋「524 进行中图留在当前视图」＋「524 作者缺席如实展示」＋「524 单图证据含实际返回多链接」＋「524 证据字节与指纹同源」 |
| 7 继承来源与停止 | 分组不改变 `SOURCE_ORDER`；分组输入含 `verified` 才进组 | 「524 分组只吃已验证项」 |
| 8 不借分组建库 | 渲染分组前后身份域全表逐值快照一致（§6.1 段8 同口径）；路由方法×路径集合与 §2.11 清单逐一比对（§2.11 是唯一权威集合，不在验收行重复计数；node:test 反射断言，多/少一条即红）——批量导入端点不可能存在于清单外 | `tests/integration/reverse-search/view-artist.test.js`「524 分组渲染身份表逐值零变更」＋ `tests/integration/reverse-search/routes.test.js`「524 端点清单穷举」 |
| 9 归属交接 | 分组→入口依 525、留存依 526，本文件不实现二者 | 「524 不实现入口与留存」 |

### 6.4 seq 525（10 段全覆盖）

| 段 | 断言 | 载体 |
|---|---|---|
| 1 choice | Q3-B：结果页有用户主动点击的「查看画师」 | `tests/e2e/reverse-search/groups.spec.js`「525 分组行有查看画师按钮」 |
| 2 topic | —（主题句） | — |
| 3 `rule:` | —（字段名） | — |
| 4 只针对所点分组 | 页面打开与搜索完成本身不触发任何身份写入；只有点击才发一次 `view-artist` | 「525 打开页面零写入、点击才发一次」 |
| 5 已存在绑定 | 仅当前会话权威分组（RS/ROUTES 经 RS/GROUP 组合 viewOf 的 images 得 groups——B06 读模型组合单一实现；不从请求参数猜组、无前缀分派；platform、accountUid、name、originalUrl 取自权威组字段，identityOfCandidate/页身份单点输出；消费既有只读面）：查询按 (platform, accountUid) 双字段——跨平台同号同名不命中他平台绑定、不产生 artistId（R3-B02）；0 有效行→未登记＋预填（panelPrefill 取组字段——权威组恒 uid:*，无 name/host 预填分支，B06）、1 有效行→artistId、≥2 不同 artist_id→权威冲突组（不取首条不假称未登记）；陈旧/异会话组 key（不在当前会话权威分组集）→ 404 不触发定位、不查询身份仓储（B06）；前端打开侧栏（侧栏关闭时 App 先 setPanelOpen(true) 再消费，B07）并等待既有筛选恢复收敛后才定位到该行（恢复先行、回执收敛后发出，F8-07）；恢复检索的既有单命中自动定焦在 externalPending 期间短路——单命中夹具（Alice 唯一命中且定焦位置≠已保存滚动）断言恢复期间 scrollTop 与保存值零变化、外部定位在恢复收敛后取基线（F8-07）；命中但被当前筛选过滤时按 G534 不得假称定位——给真实提示＋保留列表位置、不改 scrollTop | `tests/integration/reverse-search/view-artist.test.js`「525 既有画师按稳定身份定位」＋「525 零有效绑定返回未登记」＋「525 两个真实绑定冲突不取首条」＋「525 跨平台同号绑定不命中」＋「525 陈旧或异会话组key不触发定位」＋「525 name/host key不触发定位（权威组不存在该key）」＋ `tests/e2e/reverse-search/groups.spec.js`「525 侧栏打开并滚动定位」＋「525 侧栏关闭时打开并定位」＋「525 筛选恢复完成后才外部定位」＋「525 被筛选过滤不假称定位且不改滚动值」 |
| 6 尚未登记 | 未命中时返回 `artistId:null` ＋ `panelPrefill:{ name, originalUrl|null }`（两字段取权威组字段——B06；artistId 命中或冲突时 panelPrefill 为 null，不预填避免误认）；前端预填先进入单画师复核所用模式（exception 先 `setPanelMode('search')`），再既有 setPanelSearch(name) 写草稿＋既有 applySearch(name) 触发姓名检索（B07——setter 无检索消费者，检索执行单点，F8-07）；originalUrl 经既有面板通知构件显示原文供人工比对、不提交 /api/identify（既有识别契约只反解主页形态——platform/profile.js:22—29；作品页 URL 提交将 uncertain，不伪造识别、不改 B03 契约，B07）；已开面板收到预填同样消费（immediate watch＋变更消费各一次，B07）；检索收敛后按 applySearch 返回值 `ok`/`failed` emit 回执（`external-request-handled`/`external-request-failed`，App 收到任一回执即清空 ref——两种回执都终结请求，B07/F8-07）；单图候选动作（ImageEvidence）＝纯前端预填、不调 view-artist 不发定位（B06——候选只进人工复核）；不建画师 | `tests/e2e/reverse-search/groups.spec.js`「525 未登记只预填不建档」＋「525 未登记证据随预填展示并走姓名检索」＋「525 预填触发姓名检索（已开面板）」＋「525 异常筛选预填先切搜索模式」＋「525 外部请求回执清空」＋「525 外部定位失败重挂不再定位」＋「525 作品URL不提交识别端点」＋「525 单图候选仅预填人工复核」 |
| 7 存疑与多候选 | 拆两半：三桶分组行无「查看画师」按钮（不得借入口误确认，含 failed 图）；`ImageEvidence` 单图证据视图提供「按候选进入既有核实流程」入口（仅预填候选证据、纯前端、不调 view-artist，不自动指定作者——525 段4 正向保留，B06）；conflict 组展示真实冲突事实（含 name key 声明冲突，B05） | `tests/e2e/reverse-search/groups.spec.js`「525 三固定分区无查看入口」＋「525 证据视图可进入既有核实流程仅预填」＋「525 冲突组显示冲突事实」 |
| 8 G14 与只读边界 | 端点清单穷举（权威集合＝§2.11 全部方法×路径行，含 `reverify`；node:test 反射断言与该清单逐一比对，多/少一条即红，不在此硬编码数量）；点击 view-artist 与渲染分组后 `account` 表逐值不变（用户未在既有流程确认前） | `tests/integration/reverse-search/view-artist.test.js`「525 端点清单穷举」＋「525 点击定位身份表逐值零变更」 |
| 9 继承前序 | `view-artist` 只读 522/523/524 产物，不改判定 | 「525 入口不改变来源顺序与停止条件」 |
| 10 只读审计 | 本批不读、不运行 `vendor/`；`rg` 对 `vendor/` 零引用 | 「525 不引用旧项目文件」 |

### 6.5 seq 526（9 段全覆盖）

| 段 | 断言 | 载体 |
|---|---|---|
| 1 choice | 自定义 C：只持久未决与未完 | 「526 只持久未决与未完」 |
| 2 topic | —（主题句） | — |
| 3 `rule:` | —（字段名） | — |
| 4 持久范围 | `verified` 图（关系核实的裁剪范围，B01）在会话关闭后被裁剪；`unverified`/`conflict`/`failed`/未跑完保留且可继续；三种关闭入口（B08）各断言：①显式 POST close；②结果页退出通知（两路——文档 pagehide 与 hash 路由离开组件销毁，均 sendBeacon 尽力通知；main.js 只换组件不卸载文档、pagehide 不触发，B08）；③通知丢失时同 folderPath 重开 `createSession` 接管（open/idle 会话一并接管：已决图立即裁剪、未决图含 attempts＋epoch 迁移挂新会话、旧会话置 closed——关闭复用 closeSession 同一事务路径，B08 单一实现；迁移不改 epoch，旧 run 迟到结果（同代/换代）经 saveAttempt 原发起会话守卫拒账、新会话检查点不变，接管后新 run 按新会话资格落账，B12/F8-05）——三入口后 A 的已决证据均不再长期保留、B 的未决检查点可接管；已关闭（closed）任务不再被启动恢复选择、不再外发（run → 409）；close→重启→同 folderPath 接管→run 续查；启动恢复（B08 丢通知兜底，F8-06——清扫与恢复准入分离）：beacon 丢失且未重开时，下次进程启动 `closeStaleSessions` 关闭全部 open/idle/running 遗留会话（已决裁剪）；仅 status=`running`（runner.start 唯一置位——恢复准入权威字段，非人工置态）的遗留会话在同一重启内接管未决并入队，open/idle 遗留只清扫不执行（未决留原会话，用户重开经 createSession 接管迁移）——断言「running 遗留→重启→已决不留、未决同一次重启真实续跑到下一站并产生新检查点，零人工操作」＋「仅创建未 run 的 open 遗留→重启零接管零外部请求」＋「自动接管会话（无已知查看者）run 收口→无零行待查图即自动 closeSession（B 完成且无人查看→收口即裁剪；有零行待查图——reverify 清空——则重新入队承接下次 run）」（F8-06①②③收敛点）；run 停机边界（B08/F8-05）三处各断言：来源限流等待期间显式 close → 等待截止后发送前检查 → 零新请求；search 已返回、作品回查未发出时显式 close → 回查门检查 → 零新 GET；作品回查 GET 已在途时 close → 同路径创建接管 S2 → 释放成功响应：`saveAttempt` 携带原发起会话 S1 拒账——S1 与 S2 均无新增已决检查点、已收窗口保留（F8-05）；响应处理完毕后 close → 来源推进前检查 → 不推进下一来源；`reverify` 端点人工重新核验（清空重查，不限内容变更）；已核实旧图同路径换内容后恢复：旧核实/停止先被撤销、不保留旧停止、从首站重查新内容（§2.6 先失效再停止，与未决图换内容同断言合测） | `tests/integration/reverse-search/persistence.test.js`「526 关闭会话只留未决」＋「526 页面退出通知关闭已决裁剪」＋「526 未显式关闭重开接管已决裁剪与未决移交」＋「526 关闭后未决随新会话继续」＋「526 已关闭会话不再外发」＋「526 路由离开组件销毁通知关闭」＋「526 running遗留重启收敛已决并接管未决」＋「526 仅创建未run重启零请求」＋「526 自动接管会话收口即裁剪已决」＋「526 搜索与回查间关闭零新GET」＋「526 回查在途关闭不产生已决行」＋「526 关闭在途等待截止后零新请求」＋「526 响应处理后关闭不推进下一来源」＋ `tests/e2e/reverse-search/lifecycle.spec.js`「526 标签页退出经pagehide通知关闭」＋「526 重新核验后重查」＋「526 重试成功后关闭被裁剪」＋「526 已核实图换内容后恢复重查」 |
| 5 已决不留历史 | 关闭后 `rs_image` 无该 `verified` 行；当前打开期间仍可读到其证据 | 「526 已决结果关闭后不累积」 |
| 6 未决如实保留 | 重开会话时 `failed` 图保留原因与已访问来源；`unverified` 不写成 `failed`；内容变更按 S-08 唯一算法且在停止消费**之前**执行（§2.6 顺序）：同长度同 mtime 换内容（sha256 不同）→ updateFingerprint＋resetAttempts 原子执行、旧核实/停止一并撤销、从首站重查用新 md5；更新后再次恢复指纹一致不重复清空；重开 run 对 `unavailable` 来源重查并 upsert | `tests/integration/reverse-search/persistence.test.js`「526 未决原因与来源状态可恢复」＋「526 同长度同mtime换内容触发重查」＋「526 指纹更新后不重复清空」＋「526 重查使用新md5」＋「526 失败来源恢复后被重查」 |
| 7 只限本域 | 旧 `.yande_state.json` 未被读写；建会话→run→分组渲染→关闭全流程，他域表（artist/artist_name/account/work/work_source/work_version/crawl_*/local_file）逐值快照一致（非仅行数——改值也变红；closeImage/closeSession 只删本域行，526 段2） | `tests/integration/reverse-search/persistence.test.js`「526 全流程他域逐值零变更」 |
| 8 前序保留 | 恢复先失效再停止（§2.6 唯一顺序）：内容变更先撤销旧事实，`applyStopRule` 只消费当前指纹对应证据——未换内容的已核实图零请求（幂等补全跳过行），先前失败来源不再重查；未核实部分仍按 `SOURCE_ORDER` 续查 | 「526 恢复后仍按顺序与停止条件」＋「526 恢复消费已核实事实零外发」＋「526 已核实图换内容后恢复重查」 |
| 9 工程细节归验收 | 幂等/清理/检查点/内容检测/重新核验/限流窗口/会话生命周期各有实现位置与用例（限流窗口持久与三条清空→重启零请求断言及关闭在途交错以 §6.1 段10 (g)—(r) 为权威；生命周期三入口＋路由离开＋启动恢复＋停机边界以 §6.5 段4 为权威），不新增用户可选项；重新核验资格与时序（B12/F8-08）：idle（完成态）可重核（与 409 条件一致——仅 closed 拒绝）；running 在途点击 reverify → `resetAttempts` 单次 epoch+1（B12 单写口径——唯一自增写者，不叠加第二次自增，断言跃迁恰为 +1）→ 返回 oldEpoch → routes 调 `invalidateImageRun({imageId,oldEpoch})`（不读当前 epoch）→ 清空行 → 旧在途 run 各来源统一发送门比对开图锁定的原代次与失效登记：等待截止后立即中止，不在发送前重读；首个写入若仍到通道返回则被 epoch/closed 守卫拒绝（accepted=false）→ 旧 run 中止本图剩余来源、不写停查行、不推进下一站（B12：旧代结果不落账、旧 run 不推进）→ 下次运行从首站按新检查点开始、不被旧在途结果覆盖；红例＝旧 run 卡在 Yande 与 IQDB 窗口之间、running reverify 后放开等待：旧代对 IQDB 零请求、新代首站仍是 Yande，已收 Retry-After 窗口按原顺序保存；来源间换图时序（B09）：yande 完成（buffer A）→ 磁盘替换同长度同 mtime 内容 B → iqdb 上传字节仍为 A（指纹与上传同源 buffer——假站收到的表单字节 md5==指纹 md5；runner 级断言）；sauce 同一 buffer 契约以适配器级断言承载（access=false 生产态下 runner 不发 sauce——接入判定与上传时序断言不冲突，B09/B03）；换图后 raw 端点读盘 sha256 ≠ 指纹 → 409 不返回字节（错误语义单点：§2.11 raw 恒 409，总表无 400 残句——B09） | 「526 run 幂等」＋「526 重新核验后重查」＋「526 无新增用户选项」＋「526 idle完成态可重核」＋「526 在途reverify旧结果不落账」＋「526 等待中换代旧run零IQDB请求」＋「526 重核单次代次跃迁」＋「526 重核下次运行从首站开始」＋「526 来源间换图上传仍为检查时字节（iqdb runner级）」＋「526 sauce适配器同buffer契约」＋「526 换图后raw端点409不展示新字节」 |

### 6.6 跨 seq gate

| 检查 | 命令 | 通过条件 |
|---|---|---|
| 全量单测 | `node --test` | `fail 0` |
| 本域 e2e | `npx playwright test tests/e2e/reverse-search` | 全绿 |
| 单文件体积 | `Get-ChildItem src,tests -Recurse -File -Include *.js,*.mjs,*.cjs,*.jsx,*.ts,*.tsx,*.vue,*.css,*.scss,*.sass,*.less,*.html \| Where-Object { $_.Length -gt 20000 }` | `CODE_COUNT=0`（后缀口径，JSON 数据文件不误伤） |
| 出网白名单 | `node --test tests/unit/platform/egress-whitelist.test.js` | PASS：在用名单增 B09 四行；B09 四行符号断言（B11）——各模块对 http-get.js 的 import 符号集恰为登记集（`adapters/yande-md5.js`={`retryAfterMs`}、`adapters/iqdb.js`={`httpPostForm`,`retryAfterMs`}、`adapters/saucenao.js`={`httpPostForm`,`retryAfterMs`}、`runner.js`={`httpGet`}——统一发送门唯一 GET 包装，F8-04），额外、缺席、符号变更、白名单行删除均红；verify.js 不在名单：出现任何 http-get.js import 即名单外＝红（F8-04 变异挡点——有 import 必未受门控）；既有按路径扫描判定与前端静态守卫零改动，与 §2.4 通道统一路线（S-02/R3-B03/F8-04）逐行一致 |
| 零读者 | `node tools/verify-readers.mjs` | 末行 PASS |
| 批次计划校验 | `node tools/verify-batch-plan.mjs` | 末行 PASS V1–V7 |
| 排期校验 | `node tools/verify-schedule.mjs` | 末行 PASS SCHEDULE |
| 批次表校验 | `node tools/verify-batch-table.mjs B09` | 末行 PASS BATCH-TABLE B09 |

## §7 `[选择]` 清单

原件对以下事项未给取值，按 `[选择]` 处理；每项给理由与替代方案。

| 编号 | 选择 | 理由 | 替代方案（为何不取） |
|---|---|---|---|
| S-01 | 不把「真实站点连通」作为本批验收证据，一律用本地假站点（真实 socket）验证协议形状 | 523 明写「遵守来源合法接入、节流、凭据与外网隐私约束」；本仓无三站凭据，也不得把外部服务可用性当工程证据（B02 既有范式） | 拿真实请求当证据：不可复现、受限额与风控影响，且会外发用户图片 |
| S-02 | 通道依赖路线（R3-B03 定稿，F8-04 修订）：三适配器＋runner 模块顶层 import 通道导出（yande-md5=`retryAfterMs`、iqdb/saucenao=`httpPostForm`＋`retryAfterMs`、runner=`httpGet`——统一发送门内唯一 GET 包装），工厂只注入 `clock` 与 `origin` 默认值（origin＝policy 冻结常量，测试注入本地假站——数据配置而非通道函数；yande 另注入 `moebooru`，其 origin 由 moebooru 实例承载）；verify.js 只顶层 import `retryAfterMs`（换算），不 import `httpGet`——真实 GET 发送唯一入口＝runner 注入的统一发送门传输 `sendGet`（verifyCandidate 调用实参传入，非工厂通道参数）；verify.js 工厂 `createCandidateVerifier()` 无通道参数；`sources.js` 只 import 工厂并传依赖，不 import 通道 | 通道本就是唯一出网点，绕开它才是违规；F8-04 要求真实 GET 发起点受统一发送门约束——verify 保留顶层 `httpGet` 即存在门前第二发送路径，门契约落不到发送边界；sendGet 注入使窗口读写与计时单点在 runner 门、verify 保持纯判定；适配器直接 import＝真实消费，白名单符号断言逐行一致（§6.6）；verify 出现任何通道 import＝名单外＝红＋L827 回查请求计数双挡变异；origin 注入使假站集成走真实 socket（B02 同款，O-F7-4）；既有 `probe-runner.js` 的 `fetchGet = httpGet` 缺省式属 B04 既有文件，本批不沿用不改动（Retry-After 换算迁移除外，B10），新增面只有一种写法 | verify.js 保留顶层 `httpGet` 直发：F8-04 阻断原文（有 import 但真实调用未受门控）；经 `sources.js` 注入通道函数：双轨破坏导出面闭合（R3-B03 阻断原文）；verify 工厂收通道函数：与 F8-02 前置拒核无 GET 的形态冲突且引入第二装配形式；适配器目标主机硬编码不可注入：假站集成无接线点（O-F7-4） |
| S-03 | 来源主机白名单与单次请求上限写成 `policy.js` 冻结常量（`Object.freeze`，无 setter，不进 `loadConfig`） | 522 要求「控制并发、超时、速率限制」；取值属工程实现，不新增用户可配置项（与 `platform/limits.js` 同性质） | 做成设置项：B10 未定义该设置，属「为以后可能」加面 |
| S-04 | 全局并发 1：同时最多一个会话在跑（`RS/RUN.activeSession`＋`queue`，§3.1）；会话内逐图串行；每个 windowKey 两次请求最小间隔 `minIntervalMs`（windowKey＝search 来源或作品页平台，统一发送门唯一消费）；`http_429` 且 Retry-After 存在（延迟秒或 HTTP 日期，经 §2.1 唯一换算）时该 windowKey `blockedUntil` 到期前零新请求——发送资格唯一语义＝§2.6 统一发送门（资格未成立在发送边界等待至截止、截止后立即重核失效与 closed；来源 search 与 verify 侧 GET 同门同实现，F8-04③单一口径）；窗口经 `rs_source_backoff` 持久（window_key 级、与图片行生命周期分离）、重启经 `activeRetryWindows` 重建（§2.9），未到期不丢且 reverify/内容变更/裁剪不触碰（F8-04） | 522 要求「控制并发、超时、速率限制」，523 要求「不冒充已完整查询」；并发 1＋最小间隔＋Retry-After 绝对截止持久是可断言的控制协议，串行本身不等于节流（二审 F11、增量二审 INC-02、全量 r2 R2-B03）；search 与作品回查共用同一退避权威才能约束同一远站 | 并发多站：需额外取消与顺序保证且限额下更易失败；每会话独立串行：全局仍有并发，不构成控制；只节流 search：同一回查服务两图可绕过窗口（F8-04） |
| S-05 | 进度用单端点轮询（`GET /api/reverse-search/sessions/:id`），不新增 SSE 事件类 | `panel-stream.js` 已定三类事件名；加第四类等于改既有契约，且本页是用户主动打开的单会话视图，轮询足够 | 新增 `reverse-search-changed` 事件：改既有事件契约，且需前端订阅生命周期 |
| S-06 | `rs_image` 不存状态列，状态由 attempt 事实派生 | 同一事实不在两处表示；状态与 attempt 不一致的窗口不存在 | 存状态列：需在每次落账同步两处，易漂移 |
| S-07 | 会话/图片关闭采用「删除本域行」，不做软删除标记 | 526 要求「已决结果不留长期完整历史」；软删除会让「已清理」与「未处理」在同一表里混住 | 软删除：多一列、多一处过滤，且需另定清理策略 |
| S-08 | 内容变更检测唯一权威算法＝恢复/续查前重算全指纹（md5+sha256+bytes+mtimeMs，无 mtime 短路），与 `fingerprintOf` 任一字段不同 → `updateFingerprint`＋`resetAttempts` 原子执行后从首站重查（新 md5） | 526 明写「不得仅凭旧文件路径复用过期结果」；同长度同 mtime 换内容必须被 sha256 捕获（二审 F06）；单一实现杜绝两套算法并存 | 只比 mtime：会被复制/还原骗过；mtime 短路重算：同长度同 mtime 换内容漏检 |
| S-09 | 入口放画师侧栏标题行（`PanelHeader`）一个按钮，不改顶栏七项 | G479 已锁定顶栏七项全序且「不自动重排」，新增第八项属改锁定事实 | 顶栏加入口：违反 G479；独立左导航：G136 已撤销 |
| S-10 | `view-artist` 定位只消费当前会话权威分组（§2.11）：RS/ROUTES 先经 RS/GROUP 组合 viewOf 的 images 得 groups（组含 originalUrl——已核实候选单点派生，B06 读模型组合单一实现），key 与组 key 相等才定位（platform/accountUid/name/originalUrl 全取组字段——页身份单点产出）；key 不在当前分组集 → 404 stale_group，不查身份仓储、不预填；name/host key 不进本端点（权威组恒 'uid:*'，§2.8——旧前缀分派删除，B06：权威组不可能产出 name/host key，不为不可能输入预填，r7 反例「结果页残留 name key 前端预填、后端 404」的两行为并存不再出现）；0 有效行 → artistId:null＋panelPrefill:{ name, originalUrl }（组字段）、1 行 → artistId、≥2 不同 artist_id → `listConflictRows` 权威冲突组（不取首条、不假称未登记）；单图候选预填不经本端点（§2.12）。注：account 表唯一约束是 (artist_id,platform,account_uid)，(platform,account_uid) 非唯一键（二审 F09） | 525 要求「按稳定且核验可信的现有画师ID/合法来源身份定位」「不按重名」；key 单点来自页身份（verify.js 产出）；冲突事实复用既有冲突判定唯一实现，不在本域另造身份有效性判据；组读面单一来源（RS/GROUP 组合——viewOf 不重复表示分组） | 按 key 前缀分派（name/host 直接预填）：恢复已删旁路、为权威组不可能产出的 key 预填（r7 B06 反例）；按名称匹配：525 明禁；新建映射表：与 `account` 重复表示同一事实 |
| S-11 | 会话文件夹路径由用户在表单中键入（文本输入），不做系统目录选择器 | 既有前端无目录选择器，服务端 `POST /api/library/root` 也是文本路径；新增选择器需新协议（非本批义务） | 新增文件系统浏览端点：超出本批范围，且属「为以后可能」加面 |
| S-12 | 迁移号在开工派单时按「号序＝落地序」取当时未分配号（记为 0NN）；硬约束：(a) B09 迁移落地时库内 user_version 必须恰为 0NN−1，即 B05 M5 的 017/018 已先落地；(b) B05 M5 未交付前 B09 持久化层不得开工（§5 depends @B05-M5）；若主控改判 B09 先行，须先改 B05 方案的迁移分配（主控职责，本方案不越权改他批） | 迁移器按 user_version 跳过 version≤current 的迁移（`src/server/db.js`）；暗含 017/018 已落地会令 B05 后续交付被跳过缺表（二审 F13） | 用后置补表迁移修缮被跳过的基线：违反第 3 条，禁止 |
| S-13 | 三站候选统一成同一 `candidates` 形状，解析差异只留在各自适配器内 | 523/524 的判定与分组只该看一种形状；否则判定层要按来源分叉 | 判定层按来源分支：同一规则出现三份实现 |
| S-14 | `not_queried` 的 `reason` 用固定枚举（`stopped_after_verified | input_out_of_bounds | access_disabled`，§2.9）；access_disabled 是可续查 gate 行，access=true 后同 run/resume 重查 | 526 要求「分别保留真实待处理原因」；固定枚举可断言，自由文本不可断言；access_disabled 承载来源接入开关关闭的零外发留证，且启用后不把原检查点当终态（B03/F8-03） | 自由文本：无法用「缺席/零调用」类断言核；把 access_disabled 判终态：启用后无法只补关站（F8-03） |
| S-15 | 本页不注册为新顶栏入口，只在画师侧栏提供；`#/reverse-search` 走精确 hash 形态 | 与 B05 `parseHash` 既有纪律一致（非精确形态一律回 home，不猜测） | 宽松前缀匹配：违反 499 定位不猜测 |
| S-16 | 核对的工程落地＝`verifyCandidate` 只读回查候选作品链接并核对作者归属（§2.5 verify.js）；`[选择]` 仅登记核对深度范围＝回查候选链接本身一次＋该页声明的输入图归属证据资源读取一次（至多两次 GET；声明资源缺席/不在登记证据 origin 时零次），不抓取全站、不上传用户图片（F8-01 归属判据的资源读取） | 523 段1「实际完成必要核对」要求真实核对动作，元数据形状不算核对（二审 F01）；回查一次是核对下限，页声明原图资源读取是充分性判据（F8-01）的最小读取面，深度属原件未规定的工程范围 | 抓取作者主页复核：扩大外发面且仍无法穷尽，与隐私约束张力更大，故不取；抓取全站相似图比对：发明判定（要求 4 拒绝） |
| S-17 | 扫描输出按 relPath 字典序排序（§2.3） | 同一目录两次扫描顺序一致，断言可确定性复现 | 用 fs 返回序：不确定、断言不可复现 |
| S-18 | 分组排序＝artistId 非空在前（按 artistId 升序），其余按 name 字典序（§2.8） | 已有档案优先呈现，便于用户先核对已有画师；排序属展示行为，原件未规定 | 纯 name 字典序：已有/新增档案混排，难定位既有画师 |
| S-19 | 单 M 切分（§5） | 五条 seq 共享同一域四表与 runner 权威实现，单 M 一次收口，避免同文件二次收口重审已收口面 | 按 seq 拆 B09-A/B09-B：不复制权威实现，但同文件二次收口成本高且中间态是半成品数据链 |
| S-20 | 作品作者关系证据＝作品页自身作者元数据（pixiv：`meta[name="preload-data"]` content JSON 的 `illust.{workId}.userId/userName`——条目 uid 存在时双字段一致；uid 缺席经页锚定产出页身份，S-23），且解析文档与本次请求落点绑定（finalUrl＝被解析文档、未跨域跳转、且落点平台与作品号同 originalUrl 双向相等——同源末页换作品号 → `not_verifiable_work`，R3-B01 落点确认，verify.js 唯一实现、finalUrl 解析复用同一形态规则）；形态表未登记的平台一律 `not_verifiable_platform`（经回查分支在正常链路产出并留证，assess 层无第二未登记出口） | 评论区/描述/推荐位出现同名或同 uid 链接不改变该作品的作者字段（R3-B01 反例）；302 落到未登记域的末页不是登记作品页，其元数据不构成归属证据；同源换页反例（请求 900001、末页 900002 同源 200）中落点预载数据可同时含两作品条目且被核号条目作者一致——只比作者字段会错认另一作品页，必须先确认落点仍是同一作品页；`not_verifiable_work` 为 `not_verifiable_*` 族新增具名成员、非新理由类别，现有理由无一能承载（`redirect_off_domain` 名实为跨域、`not_verifiable_platform` 语义为平台未登记或错配而此处平台已登记且相等、`not_work_link` 语义为请求链接本身非作品页而此处请求链接是作品页、`author_not_attributed` 在反例中条目存在且双字段一致）；平台不等仅随跨域出现（sameOrigin 按 origin 比较、平台按主机单点映射），由既有 `redirect_off_domain` 承载，不设同源下不可达的第二平台分支；官方 URL 语义锚点＝pixiv help 235645647；无登记即如实不核实，不借「名＋链接齐备」当关系 | 正文全文含名字/链接即匹配：正文出现≠作者关系，R3-B01 反例直接命中；按请求 URL 判形态后只看响应码与正文：跳转吞掉落点，r4 归属反证直接命中；只比作者元数据不确认落点作品：同源末页换作品号反例直接命中，r5 R3-B01 直接命中 |
| S-21 | 可信 UID 来源优先级＝① 适配器响应字段（Sauce `data.member_id`，平台由同一结果条目自身声明，不从 ext_urls/候选其它链接推断）＞② 平台用户 URL 解析（只读 `originalUrl`：已登记 `/users/{id}` 且主机平台＝身份平台时生效；作品 URL `/artworks/{id}` 不解析为 uid）；生效与回落条件逐条见 §2.5；二者皆缺 → uid=null（仅 name key，不参与核实归组）；回查参照消费 identityOfCandidate 同一输出；核验比较受身份平台命名空间约束：uid:* key 只接受与 identity.platform 相同平台的作品页证据（链接平台 ≠ key 平台 → `not_verifiable_platform`，不出网拒核；跨平台同号同名不 matched、不归组，R3-B02）；消费点从 identity.platform 直接取平台（与 key 平台段同一单点构造，不从 key 字符串二次解析、不读候选 author 字段）；view-artist 绑定查询同按 key 命名空间段 (platform, accountUid) 双字段匹配 | `member_id` 是图库对命中作品作者的登记（真实响应字段），其平台只能由该结果条目自身给出——跨链接推断必产生无证据绑定（R3-B02 红例）；官方语义作品 ID≠用户 ID（pixiv help 235645647）；单点在 identityOfCandidate，消费方不二次解析（R3-B02）；跨平台同号同名反例（twitter 条目 `member_id='123'`/Alice、链接 pixiv 作品页、pixiv 真实作者恰为 `'123'`/`Alice`）中号码与名字跨平台可同值、不构成同一身份证据，只有命名空间约束能挡——比较端不消费平台命名空间即用另一平台证据核实该 key，r5 R3-B02 直接命中 | 按所选链接主机赋平台：ext_urls 顺序颠倒即翻 key，R3-B02 红例直接命中；仅 URL 解析：标准作品 URL 永远解析不出用户 ID，uid 链断裂；仅响应字段：Yande 无该字段，两平台对应关系无法统一；核验端按链接主机平台比较而不约束身份平台：跨平台同号同名即错核实，R3-B02 反例直接命中 |
| S-22 | 同图事实、出处独立佐证与候选作品页输入图归属证据（B01 定稿，F8-01 修订）：字节事实唯一真实来源＝Yande md5 精确命中（`fetchPosts({ tags: 'md5:…' })` 命中 ⇒ 每个返回帖与待搜图逐字节同 md5——Moebooru md5＝文件字节 md5、检索为精确 tag）；Sauce/IQDB 相似度条目不构成同图证据；出处声明观察位＝每 md5 帖一条（post.source 原文，按候选 `sourcePostId` 分组派生——contentIdentity.claims，同帖多 tag 候选不重复计数，runner 单点派生）；必要条件＝候选作品身份与输入图的同指关系须由 ≥2 个不同声明原文独立支持（yande 候选：自身所在帖占其一，须另有独立帖且原文不同地同指——单一转载帖声明与逐字复制的重复声明都不可核实，522-7「不能根据单个图库转载命中就宣称确定原创发布站点」逐字落实，r7 B01 反例＝唯一 md5 帖 source 误填他者有效作品页，r11 反例＝两帖复制同文指向另一有效作品页；iqdb/sauce 候选：被核声明来自另一索引器，任一 md5 帖独立同指即成对）；充分性判据＝被核作品页自身声明的原图资源字节 md5 与输入图 md5 相等（输入图归属证据——WORK_PAGE_FORMS 按平台登记声明资源提取规则与登记证据 origin，pixiv＝preload-data illust.{workId}.urls.original；yande 帖自身 md5/source 来自转载帖侧，不构成页侧证据；资源缺席/不在登记 origin/404/410/字节不等 → `source_claim_unsupported` 终态留证继续查后续来源、不停查、不归组；资源暂时故障 → `verify_temporary` 恢复重查；md5 相等才进入作者比对——声明折叠计数不构成充分条件，异图两帖不同原文同指＋真实作者仍拒核，F8-01/r12 反例）；声明全部不可解析 → `source_claim_missing`、可解析声明同指为零（全指向其他作品页）→ `source_mismatch`、同指 ≥1 但不同独立声明数不足 2 → `source_claim_unsupported`（均 checked:true/matched:false → index_only 留证继续，S-22——「声明与被核 URL 同源自比」已删除）；同图事实缺席（contentIdentity=null）→ `source_relation_unconfirmed`；作品身份等价关系＝WORK_PAGE_FORMS 解析（平台＋作品号双向相等）——与 selectVerifyTarget 冲突判定、落点绑定消费同一解析器（B05 单一实现，原文串不作作品身份第二种判法） | 523「相似图不构成已确认原创」要求区分「页面作者一致、搜索仅给相似图」与「已核实当前图片来源」——作者归属核对只证明作品页作者，不证明该作品就是本图出处；单一转载帖的 post.source 是上传者元数据、误填不可排除；复制同文的第二帖不是独立观察位（r11 反例实测：落点与作者元数据全真但原创页实为另一图）；不同原文同指的第二帖同样只是转载侧声明——r12 反例（两帖不同原文同指异图、页真实作者）证明声明计数无充分性；页声明原图资源与输入图字节 md5 相等是作品页侧唯一可判定的输入图归属证据（md5 命中是真实契约内唯一字节级同图事实）；核对动作收敛在 verify.js 单点（runner/分组不计数不比对，I3） | 仅按独立声明计数核实：r12 反例直接命中（必要条件当充分条件）；按 og:image 缩略图字节比对：缩略图为再编码非原字节、md5 不可判定——故证据资源登记为页声明原图 URL 而非 og:image；按相似度阈值判定身份：发明判定（要求 4 拒绝，且不构成证明）；单一帖声明＋页锚定即核实：r7 B01 反例直接命中（自比假通过）；逐字复制声明按帖计数：r11 反例直接命中 |
| S-23 | uid 缺席候选（yande tag 候选、Sauce 无 member_id 候选）经页锚定核实：身份平台由 originalUrl 主机映射（WORK_PAGE_FORMS），已核实归组身份＝被核作品页作者元数据（userId/userName）单点产出（verify.js pageIdentity）；条目 uid 存在时保持既有命名空间约束与双字段比对（页身份与条目身份相等）；yande tag 作者名不与作品页作者名比对（跨平台名称非同一身份，R2-B01）；页身份 key＝`uid:<页平台>:<页 userId>`，grouping 消费它归组 | 首站（Yande）无作者 UID，条目身份链不能在非末站产出 verified（r7 B02：实链只剩末站可能核实）；作品页自身作者元数据是「该作品作者是谁」的权威证据——核实产出身份而非猜绑跨平台账号，不违反 R3-B02（uid 命名空间约束只约束条目 uid 身份，uid 缺席无 uid 可绑） | 把 Yande 输出改写成带 `uid:pixiv:*` 的条目：绕开真实适配器契约（r7 B02 反例明禁）；按 tag 名匹配页面作者名：跨平台同名非同一身份（R2-B01） |

## §8 五项要求逐条表态与自检指纹

### 8.1 逐项表态

**① 功能完整。** 5 个 seq、48 个义务段在 §6 逐段落到可运行断言：每个非元数据段都有对应表行与用例名（522 的 12 段中 2 段是字段名/元数据，已在表中显式标注「—」而不冒充断言）。缺口如实登记两处：真实站点连通性不作证据（S-01），本批以本地假站点验证协议形状与判定逻辑；SauceNAO 官方资料未取得（本轮 403），无凭据可用性/额度/风控未核实——522-10 的接入核实子项在施工以官方文档核实并补齐接入事实前不得回填已实现（§2.4 登记该缺口＋access=false 发送前置，二审 r2 R2-B02 整改边界）；作品作者关系证据（S-20）、可信 UID 优先级（S-21）、同图关系、出处独立佐证与候选作品页输入图归属证据判据（S-22/B01/F8-01——字节事实＋不同原文折叠独立声明（≥2 同指，必要条件）＋页声明原图资源 md5 与输入图 md5 相等（充分性判据，verify.js 唯一判定点）；单一转载声明、逐字复制声明与异图同指声明均不可核实并可断言；无读者布尔字段已删）、声明型 target 缺席理由留证（§2.5/F8-02）、页锚定核实身份（S-23/B02——首站两帖同指正例可达、假 Pixiv origin 经工厂 origins 注入走真实 socket、作者比对按 uid 有无分流）、通道装配统一路线（S-02/R3-B03）、窗口级来源与回查退避（S-04/F8-04——统一发送门 GET 包装 sendGet、verify 不 import httpGet、blockedUntil 单一语义）、来源窗口响应到达即落库（§2.9/R3-B04）、多链接留证（R3-B05）、回查暂时故障/正文结构错误/确认失效三类分离分类（B04——可读 2xx 的 requires_login 进映射入口）、来源接入零外发并可续查（B03/F8-03——SOURCE_ACCESS 快照装配单点接 runner/续查/GET 分桶、终态条件含 input_out_of_bounds）、会话三入口＋路由离开通知＋恢复准入（running 才接管）＋检查点原发起会话资格＋统一发送门停机边界生命周期（§2.9/§2.12/B08/F8-05/F8-06）、view-artist 权威组读面组合与筛选收敛回执（B06/B07/F8-07——externalPending 定焦短路、applySearch 返回 ok/failed、两种回执均清空请求）、在途 reverify 锁定 epoch 失效＋accepted 拒绝即中止（B12/F8-08）、raw 恒 409（B09）、Retry-After 换算单点迁移（B10）、出网白名单符号断言（B11）均已定稿为可断言契约；`fill.json` 的 `ev` 列回填时按 §6 用例名逐条填，不写散文。

r11 补充：候选作品↔输入图同指门槛折叠复制声明（F8-01）、声明型 target 保留 not_work_link/not_verifiable_platform 且不发核验 GET（F8-02）、access_disabled 可续查且只补关站（F8-03）、回查 429 进入 windowKey 级统一发送门（F8-04）、closed 后拒绝新请求与迟到检查点并保留已收窗口（F8-05）、running 遗留一次重启收敛已决并接管未决（F8-06）、侧栏定位等既有筛选收敛且预填走 search 模式（F8-07）、等待中换代按锁定 epoch 失效登记在发送前中止（F8-08）。

r12 补充：候选作品页输入图归属证据判据（页声明原图资源 md5 与输入图 md5 相等——声明折叠计数降为必要条件，F8-01）；SOURCE_ACCESS 快照装配单点接到 runner/续查/GET 分桶且终态条件补 input_out_of_bounds（F8-03）；统一发送门 GET 包装 sendGet——verify 不 import httpGet、临时故障返回声明 retryAfterMs、blockedUntil 单一语义（到期前该 windowKey 不发送，资格未成立在发送边界等待至截止后重核，F8-04）；检查点写入资格携带原发起会话、接管后旧 run 迟到结果一律拒账且已收窗口保留（F8-05）；恢复准入＝running（runner.start 唯一置位）、open/idle 只清扫、自动接管会话收口即裁剪（F8-06）；externalPending 期间既有自动定焦短路、applySearch 返回 `ok`/`failed`、handled/failed 均清空请求（F8-07）。

**② 模块化。** 依赖单向：`routes → runner/grouping/repository`，`runner → sources/assess/state/verify`，`sources → adapters`，`adapters`/`verify` 只 import 通道导出（`httpGet`/`httpPostForm`/`retryAfterMs`）与 `platform/failure.js` 分类导出（B04 同一分类消费），与 B02 同范式；白名单登记集合＝四行（yande-md5/iqdb/saucenao/runner——runner={httpGet} 统一发送门唯一 GET 包装；verify 不 import 通道导出，真实 GET 只经 runner 注入 sendGet，任何通道 import 即名单外＝红；符号面与各模块实际 import 逐行一致并有符号断言，§6.6/§2.4/R3-B03/B11/F8-04），无人反向 import 上层域。领域可脱离 UI 测试：`assess`/`state`/`grouping`/`source-order`/`group-model` 全为纯函数，§6 的单测文件不挂载任何组件。四子条：接口依赖（适配器只认通道导出签名，工厂/实例签名在 §2.4 定稿，提供方增量在 §4.2 显式登记，不深引用其它域内部路径；view-artist 只消费 RS/GROUP 组合出的公开组字段，B06）、单一职责（§4 每文件一句职责，无「还…还…」）、组合优先（无新增 `extends`，全部工厂函数＋注入，B03 交接走公开 prop/事件、B07 回执走具名事件）、状态纪律（§3 登记 `RS/REPO` 四表与 `RS/RUN`（activeSession/queue/lastRequestAt/blockedUntil/epochInvalidations/recoveredSessions），§3.1a 登记本批新增状态值（`rs_image.epoch` 定义处/唯一写者/读者/缺席语义、`closed` 进入路径、saveAttempt epoch/closed 守卫、epochInvalidations——I4 同步登记），其余纯函数；contentIdentity 为逐图函数实参非模块状态）。单文件上限 20 KB：§4 已按职责预拆（`adapters` 一源一文件、`assess`/`state`/`grouping`/`verify` 各自独立），`ReverseSearchPage.vue` 只做外壳，分组与证据各拆一文件；既有组件增量带体积预算与预登记拆分边界（ArtistPanel ≤700 B 预算、超限拆 `external-request.js`，O-F7-2）。

**③ 禁止补丁套补丁。** 每条业务规则只有一个权威实现：来源顺序只在 `source-order.js`；停止判定只在 `assess.js`；状态只在 `state.js`；归组只在 `grouping.js`；表写入只在 `repository.js`；出网只在 `http-get.js`（新增导出而非新文件）；Retry-After 换算单一实现（probe-plan.js 本体删除、探活与 B09 来源两入口追到同一转换，B10）；指纹与上传字节同一读取事实（§2.3/§2.6 一次读盘 buffer，B09）；作品身份等价关系单点（WORK_PAGE_FORMS 解析——selectVerifyTarget 冲突判定、verify.js 步骤②与落点绑定共用，B05：原文串不作第二种判法）；关闭事务路径单点（closeSession 本体——接管与启动清扫复用，B08）；代次自增单点（resetAttempts——内容变更与 reverify 都经它，B12）；检查点写入资格守卫单点（saveAttempt 原发起会话＋epoch 双判据——关闭/接管/换代同一路径，F8-05）；统一发送门单点（runner 资格函数——search 直查与 verify sendGet 同一实现，F8-04）；恢复准入单点（rs_session.status=`running`——runner.start 唯一置位，F8-06）；组读面单一来源（RS/GROUP 组合——viewOf 不复制分组，B06）。§6.2 的「停止判定单一实现」与 §6.3 的「分组只吃已验证项」是对应反证断言。无覆写、无旁路、无兼容层（view-artist 旧前缀分派已删，B06）；迁移只有一份，不做事后补列。

**④ 禁止给不存在的东西加判定、校验。** 不加用户可配置项（S-03 明确不新增设置）；`view-artist` 不重复校验身份域已保证的不变量（有效性判据复用 `EFFECTIVE_ACCOUNT` 唯一常量，本层只解包）且只对当前会话权威分组定位（B06——请求参数不再代替会话分组；无 name/host 预填分支——权威组不可能产出该 key，不为不可能输入预填）；name/host 声明的冲突职责由 selectVerifyTarget 实际产出并展示（B05——定义与消费一致，不再是无消费方承诺）；同图事实与独立佐证判据只建立在真实契约上（S-22——无相似度阈值类发明判定；`confirmed` 布尔字段已删——无无读者字段；`source_claim_unsupported` 有具名消费与断言）；无「以后可能」的回退（S-11 不做目录选择器）；无不可达分支（`assess` 各判定步骤都有对应用例，§6.1 段 7 与 §6.2 段 5 覆盖；L765 的 Sauce 时序以适配器级断言承载——不要求生产 runner 发 sauce，与 SOURCE_ACCESS 判定不冲突，B09）。具名导出均有具名调用方（O02 复核：`sourcesAfter`/`listSessions` 已删）；`policy.js` 常量都有真实消费方（`runner` 的全局并发/最小间隔/blockedUntil/SOURCE_ACCESS 发送前判定、适配器的目标 origin 与输入边界校验、verify.js 的 WORK_PAGE_FORMS origins 缺省）。

**⑤ 必须留下良好的修改空间。** 改一处不牵动多处：新增来源＝加一个 `adapters/*.js` ＋ `SOURCE_ORDER` 一行（顺序事实单点）＋ `sources.js` 组合工厂注册一行 ＋ 出网白名单登记一行（§4.2/§6.6——四处随新来源同步，与 §2.4/L774 口径一致）；改停止条件只动 `assess.js`；改展示只动 `group-model.js`/`GroupList.vue`；恢复准入（running 字段）与清扫范围分离——两判据可独立变更与独立验证（F8-06/I4）。同一事实不重复表示：状态不落库（S-06）、计数不落列（§2.8 每组 `count` 由 `images.length` 派生）、顺序不复制到前端（`SOURCE_ORDER` 单点）、候选形状三源统一（S-13）、指纹与上传字节同一读取事实（§2.3）、Retry-After 单一换算（§2.1）、返回面无 ok 字段（O-F7-1——统一形状单点）、组读面单一组合（RS/GROUP——viewOf 不复制分组，B06）、关闭事务单一实现（B08）。前端 `/api` 出口仍只有 `api.js` 一处。

### 8.2 自检指纹

指纹口径：计量对象是**正文**，即本文件去掉最后一行 `PLAN_B09:` 指纹行之后的内容（含本段）；指纹行本身不参与计量，避免自指。复现命令（PowerShell，UTF-8 无 BOM）：

```powershell
$p='artifacts/B09/plan.md'
$t=[regex]::Replace([System.IO.File]::ReadAllText($p),'(?ms)\r?\nPLAN_B09: DONE .*$',"`n")
$b=[Text.Encoding]::UTF8.GetByteCount($t)
$l=($t -split "`n").Count - 1
$s=[BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes($t))).Replace('-','').ToLower()
"bytes=$b lines=$l sha256=$s"
```

末行指纹必须与该命令输出逐字段相等；不等即视为方案未完成。
PLAN_B09: DONE bytes=172503 lines=1041 sha256=b6d9b19429871c5b4f573c3dd68cc35104ebc3251721ba11ee479e5bf31ab9b7
