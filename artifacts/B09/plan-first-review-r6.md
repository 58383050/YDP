# B09 方案一审增量 r6（核二审全量 r3 FAIL/5 是否闭合）

判据＝项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：功能完整、模块化（含四子条与单文件 20 KB 机检）、禁止补丁套补丁、禁止给不存在的东西加判定校验、必须留下良好的修改空间；审核 PASS 需五项同时成立。

**结论：PASS／2 观察。** 五条阻断（R3-B01—B05）逐条核对均闭合；指纹与卫生全绿；本轮未发现新增阻断。

## 1 对象与指纹（实测）

- `artifacts/B09/plan.md` 整文件 82263 B / 642 行 / SHA-256 `20c280a528c0ef47f1811ab63793bf7f1a4a32358d3c43ead0cf00d3202cc298`——与派单一致。
- 正文（去末行自指，按字节位切分复算）：82154 B / 641 行 / `d71d55a5480c7d4baefe9f8b8d35a20644045640fe80bdf25ed3d265cdae4d37`——与末行自指逐字段一致；复算口径与 §8.2 命令等价（剔除末行＋UTF-8 计量）。
- 字符卫生：U+FFFD=0、BEL=0、CR=0（仅 LF）。
- 源码核对边界：`src/server/reverse-search` 尚未落仓（方案阶段），`saveSourceBackoff`/`activeRetryWindows` 为 §2.9 登记的新契约；`src/server/platform/http-get.js` 现仅导出 `httpGet`，`httpPostForm`/`retryAfterMs` 为 §4.2 登记增量，与方案口径一致；仓内消费范式＝模块顶层 import（`src/server/account-health/probe-runner.js:17` 另有 `fetchGet = httpGet` 缺省测试缝先例）。

## 2 五条阻断逐条核对

### 2.1 R3-B01 作者关系证据定稿——闭合

- 唯一 matched 路径＝`plan.md:198-209`：`illust.{workId}.userId === candidate.uid 且 userName === candidate.name`（preload-data content JSON 同一双字段）；`plan.md:194-197` 明示提取面＝作品页 SSR 作者元数据，评论区/描述/推荐位文本不进入提取面。
- ① 反例（真实作者 Bob、正文评论区 Alice＋`/users/123`、候选 Alice/123）：评论区文字与链接不改变 `userId/userName`，不满足唯一 matched 条件，落 `author_not_attributed`（:208）；rg 全文「正文含」仅剩 :211/:525/:611 的反例描述与 S-20 替代方案列，旧「正文含作者名＋正文含 /users/{uid}」匹配契约无残留。
- ② 正例：:209 双字段一致 → matched（唯一正例）；:525 用例「523 作者元数据命中核实」在案。
- ③ 未登记平台：:203 前置 `not_verifiable_platform`、:611 S-20「不借名＋链接齐备当关系」；缺席分支 `author_block_missing`（:199/:207）与四类缺席语义在案。
- ④ 职责行同口径：:431 verify.js「作者关系证据＝作品页作者元数据双字段一致（S-20/R3-B01）」、:436 policy.js「WORK_PAGE_FORMS，verify.js 归属核对前置」。
- 落点 :191—207/:147—150/:179—180/:288/:431/:436/:525/:611 全部核实。

### 2.2 R3-B02 稳定 UID 来源优先级——闭合

- ① 标准正例：:184 优先级①＝适配器响应字段（`data.member_id`）；:510 断言「`data.member_id`＋`/artworks/900001` → `uid:pixiv:123`（§2.5 优先级①，R3-B02）」＋用例「522 saucenao标准pixiv正例uid入key」；:538 全链进已核实组；:552 绑定查询 UID 来源＝候选 `author.uid` 经 identityOfCandidate 单点。
- ② 三反例仍按既有 key 规则分流：同名异 UID key 不同→判冲突（:152/:289/:538）、同 UID 异名 key 相同→同组且 name 取首条留证据（:153/:289-290/:538）、缺 UID → uid=null → name key 仅展示/冲突标记、不参与核实归组（:186/:161-162/:290/:538）；三条用例名 :538 在案。
- ③ 无第二身份映射表：:183「单点在本函数；消费方不各自回填、不新增第二身份映射表」；旧「仅在该主机 URL 形态可稳定解析时给出」唯一条件已删除（rg「可稳定解析」0 命中）；`/artworks/{id}` 不解析为 uid（:185/:612）；:612 S-21 带理由与替代方案。
- 落点 :183—186/:147—150/:510/:538/:552/:612 全部核实。

### 2.3 R3-B03 通道装配统一路线——闭合

- ① 注入参数全部被消费：clock 经工厂注入、search 内读取（:69）；moebooru 仅 yande 注入、内部走 httpGet（:69）；§4.1 :426-428 三行职责与工厂签名 `createIqdbSource({ clock })`/`createSaucenaoSource({ clock })`/`createYandeSource({ moebooru, clock })` 一致；:68 声明「真实消费、不复制换算、无未用注入参数」。
- ② 白名单四行与导入面逐行一致：:580 恰四行＝`adapters/yande-md5.js`（`retryAfterMs`；`httpGet` 经 moebooru）、`adapters/iqdb.js`（`httpPostForm`）、`adapters/saucenao.js`（`httpPostForm`）、`verify.js`（`httpGet`），与 :67-72/:620 声明逐行一致；gate 按路径扫描并断言恰四行。
- ③ 装配链单向闭合：:447 main.js（REPO→createSources→VERIFY→RUN，同 clock）→ :429 sources.js 只 import 三工厂、自身不 import 通道 → :63-66 工厂→实例闭包→search；:620「无人反向 import 上层域」。
- 落点 :63—73/:427—429/:447/:513/:580/:593 全部核实；:513 (a) 两层反射（模块层键集＋实例层键集）在案。

### 2.4 R3-B04 在途 429 窗口落库时序——闭合

- ① 两种交错：:242-245 响应到达即记 `receivedAt`，`retryAfterMs!=null` 即由 runner 经 `repository.saveSourceBackoff` 落库（唯一写口、自身事务 upsert），「该写入先于关闭检查与图片 checkpoint 判定：即使会话此刻已关闭，远站已返回的来源窗口也必须落库」；:372 close 交错「来源窗口先落库，关闭检查随后中止该图 checkpoint 落账」。关闭发生在响应之前与响应已到未落账两种交错下，均为窗口行先落库、checkpoint 不写。
- ② 重启读取：:402 `blockedUntil` 重启由 `repository.activeRetryWindows()` 从 `rs_source_backoff` 重建（来源级持久、跨会话全局生效、未到期不丢）；:314-316 删除时机＝无、过期行惰性覆盖、裁剪/reverify/reset 不触碰。
- ③ (k)(l)(m) 三条保留＋(i)(n) 在案：:513 (i)—(n) 全部在案，载体 `tests/integration/reverse-search/persistence.test.js`「522 关闭在途429重启窗口零请求」；:571 §6.5 段9 以 (g)—(n) 为权威引用。
- saveAttempt 去参：:306 `saveAttempt({ imageId, source, checkpoint })` 无 backoff 参数，attempt 写口与窗口写口按生命周期分离。

### 2.5 R3-B05 多 ext_urls 全量留证——闭合

- ① 全量留证链：:84-86 统一候选增 `returnedUrls: string[]`（本次响应实际返回/构造的全部链接原文、原顺序、不去重、不改写）；三源映射 :108 yande `[indexUrl, originalUrl].filter(Boolean)`、:112 iqdb `[indexUrl]`、:126-127 saucenao ext_urls 全部原文＋「多 ext_urls 不截断」；:312 checkpoint 候选含 returnedUrls；:510 §6.1 段7「全量落账可追溯（保留证据与回查选择分离，R3-B05）」＋用例「522 saucenao多链接留证」；:539 §6.3 段6「全量展示」＋e2e「524 单图证据含实际返回多链接」。适配器→checkpoint→证据视图贯通，未选中链接不丢。
- ② 回查只进被选中者：:86「originalUrl/indexUrl 只是单点选择规则结果，回查只用被选中者」；:147-153 selectVerifyTarget 单点选靶；:247 仅 target 存在才 `verifyCandidate`。
- ③ 无第二归一器、无额外历史表：returnedUrls 承载于统一候选单一形状（S-13/S-14），本批新增表仅 `rs_source_backoff`（§2.9/§3.1 四表口径）。

## 3 结构、越界与记录卫生

- 改动面：r6 声称的受影响段（§6.1 段7/段10、§6.2 段5、§6.3 段5/段6、§6.4 段5、§6.5 段9、§2.8、§4.1/§4.2、§7 S-02/S-20/S-21、§8.1①）在读取窗口内逐一核实同步，未发现越界改写或漏改；五条落点行号与整改报告一致。
- 结构四项：无新增 `extends`（rg 仅 :17/:620 禁止声明）；新增模块级可变状态均 §3.1 登记（RS/REPO 四表、RS/RUN activeSession/queue/lastRequestAt/blockedUntil），适配器/工厂为实例闭包、无未登记模块级状态；依赖单向（:620 依赖图＋:580 白名单闭合）；组合优先（全工厂函数＋注入，B03 交接走公开 prop/事件）。
- 记录卫生：指纹复算一致（§1）；新增 `[选择]` S-20/S-21 均带理由与替代方案（:611/:612）；U+FFFD/BEL/CR 全零；§8.2 命令口径与独立字节复算等价、末行指纹可复现。

## 4 五项最高要求判定

1. 功能完整：五条阻断闭合，读取窗口内各义务段断言与载体齐备；SauceNAO 接入未核实仍如实登记（:130-133/:618），不以声明冒充——成立。
2. 模块化：四子条成立（见 §3 结构四项）；本轮仅改方案文档，不触 20 KB 代码机检面——成立。
3. 禁止补丁套补丁：每条定稿归既有职责（verify.js＋policy.js、identityOfCandidate、saveSourceBackoff、统一候选 returnedUrls）；saveAttempt 与 saveSourceBackoff 是图片结果与来源窗口两条不同事实的各自单点，非重复实现——成立。
4. 禁止给不存在的东西加判定：`not_verifiable_platform` 为缺席如实语义；`returnedUrls` 只承载本次已收到链接；`saveSourceBackoff` 唯一消费方＝runner 响应到达路径；未登记平台不预置提取规则——成立。
5. 必须留下良好的修改空间：新增可核平台只加 WORK_PAGE_FORMS 一对规则；returnedUrls 单一形状承载、不另设历史表；同一事实（作者关系/UID/窗口/链接证据）各一处表示——成立。

## 5 观察（2 项，不占阻断数）

- O1 `plan.md:190`：`createCandidateVerifier({ httpGet })` 工厂参数与 :72/:580/:620 的「verify.js 模块顶层 import httpGet」声明并存，方案未写明二者关系。仓内先例 `src/server/account-health/probe-runner.js:17`（`fetchGet = httpGet` 缺省测试缝）可同时成立，但方案未写缺省式，施工可能出现「未用导入」或「必需注入」两种实现。r3 五条阻断未涉及 verify.js 工厂签名、r6 落点未含 :190，不构成阻断；施工定稿 verify.js 时钉死（写明缺省或去参）。
- O2 `plan.md:510/:539`：R3-B05 用例（「522 saucenao多链接留证」「524 单图证据含实际返回多链接」）未在断言文字写明夹具构成「≥2 索引链＋≥2 非索引链」；r3 闭合要求以此输入形态逐条断言。契约层（全量/原顺序/不去重/不改写/不截断/证据与选择分离）已闭合截断缺陷，夹具构成属用例细节，施工按 r3 口径取夹具。

B09_PLAN_FIRST_REVIEW_R6: PASS/2
