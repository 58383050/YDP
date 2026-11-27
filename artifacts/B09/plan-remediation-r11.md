# B09 施工方案 · 整改 r11（闭合二审全量 r8 八条阻断）

## 0 对象、基线与收口

- 交付物：`artifacts/B09/plan.md`（候选唯一改动对象）与本报告。未改源码，未跑构建/测试/提交；只读核查锚点已在派单预算内消费。
- r8 基线：`artifacts/B09/plan.md` 144031 B / 913 LF / SHA-256 `eed9321f632b394b3dac5ca70a42259de0a5689c6a115e1ed8f37e0a059c6b1d`；快照 `D:/tmp/b09-r8full-before.md`。
- r8 判据：`artifacts/B09/plan-second-review-full-r8.md` §F8-01—F8-08，FAIL/8。
- r11 候选末行：`artifacts/B09/plan.md:947`＝`PLAN_B09: DONE bytes=152392 lines=946 sha256=2596664e8c262cc8d4c76fe985da8e4a0ae5c0a14a724e0be6bdabc09e43db66`。
- 覆盖与结构：五 seq、48 义务段与 `[选择]` 编号未增删；改动只更新契约、断言与结构同步面。候选记录卫生：U+FFFD/BEL/C0/CR=0，行号引用按最终候选实测。

## 1 八条阻断逐条闭合

| 项 | 违反 | 改行 | 改前 → 改后摘录 | 断言名与红例可达性 |
|---|---|---|---|---|
| F8-01 | 两条同 md5 转载帖复制同一 `post.source` 会被当作两个独立观察位，把只发布图 B 的 Bob 作品页核实为 A 的原创 | `plan.md:330—334`、`plan.md:825`、`plan.md:914` | 「不同帖同文保留重复」→「独立声明＝不同声明原文；不同帖逐字同文只计一次」；红例补「两帖逐字复制同指另一有效假 Pixiv 作品页、该页实际只发布另一图」；S-22 同步改为 ≥2 个不同独立声明同指 | 「523 复制声明不是第二独立观察位」。可达：同一 socket 两帖、两份真实格式声明同指 Bob 页，页锚定与作者元数据全真；折叠后只余一个声明，判 `source_claim_unsupported`，不核实、不停止、不归组 |
| F8-02 | `post.source` 为 `/users/123` 或未登记平台作品链时选不出作品身份，runner 存 `verification=null`，`not_work_link`/`not_verifiable_platform` 不可达 | `plan.md:194—205`、`plan.md:826` | 「解析恰一个作品身份才 target」→「target 不要求已解析出作品身份；无身份声明仍送核验器前置判定，不在选标处吞掉缺席理由」；同一解析契约区分「需留证出处声明」与「可比较作品身份」 | 「523 用户主页声明留证不核实且不发回查GET」「523 未登记平台声明留证不核实且不发回查GET」。可达：单候选响应为 `/users/123` 或未登记作品页；runner 不发核验 GET、checkpoint 保留对应 reason、后续来源继续 |
| F8-03 | `not_queried(access_disabled)` 被当终态，启用第三站后无法只补第三站 | `plan.md:398—416`、`plan.md:425—437`、`plan.md:473`、`plan.md:489`、`plan.md:814` | access 由生产常量快照注入；「全部 not_queried 终态」→「access_disabled 是可续查 gate 行」；`imageStateOf/attempts,access` 与 `firstPendingSource(attempts,access)` 识别待补关站 | 「522 接入开启后只补原关站」。可达：先装配 access=false 留三站 gate 行，再装配 access=true 同 run/resume；前两站 checkpoint 保持，第三站同一发送门+假站装配只补一站，关闭时零 POST |
| F8-04 | 作品回查 429 的 Retry-After 未进统一发送窗口，两图可在 120 秒内各发一次回查 GET | `plan.md:189—191`、`plan.md:276—279`、`plan.md:439—449`、`plan.md:539—549`、`plan.md:578`、`plan.md:827`、`plan.md:894` | verification 增 `retryAfterMs?`；verify 顶层 import 同一 `retryAfterMs`；`blockedUntil/lastRequestAt/rs_source_backoff` 改为 windowKey，作品页 GET 与来源 search 共用统一发送门；不复制换算 | 「523 回查429进入统一发送窗口」。可达：固定假回查 origin，第一图回查 429+Retry-After:120；第二图来源间隔可满足但回查门未到，窗口内零回查；重启经 `activeRetryWindows` 后仍零，窗口后恢复 |
| F8-05 | 来源 search 与作品 GET 之间缺关闭检查；GET 在途后仍可落 verified 并长期留存 | `plan.md:439—449`、`plan.md:533—537`、`plan.md:630`、`plan.md:814`、`plan.md:867` | 关闭契约＝关闭后 search/回查同门禁新请求；`saveAttempt` 同一事务读 closed 并拒绝迟到检查点；先收窗口先落库；A/B 交错分别断新 GET 数与已决行数 | 「522 来源与回查间关闭零新GET」「526 搜索与回查间关闭零新GET」「526 回查在途关闭不产生已决行」。可达：A 卡 search→close→放声明后零新 GET；B 回查在途→close→放响应后只留窗口，重启接管后已决行数不变 |
| F8-06 | running→idle 通知丢失后，已核实 A 长期保留，未决 B 不在一次重启内接管 | `plan.md:402—406`、`plan.md:562—567`、`plan.md:867` | `resumeAll` 成启动恢复唯一入口；`closeStaleSessions` 收敛全部 open/idle/**running** 遗留，已决裁剪、真正未决同事务迁新会话并返回 takeover 入队 | 「526 running遗留重启收敛已决并接管未决」。可达：running 遗留开局（A verified+stopped、B 未决），一次重启后 A 不留、B 指纹/attempt/epoch 迁移并可继续；不要求二次重启或用户重开 |
| F8-07 | 外部定位早于既有筛选恢复，可能先按全量滚到 Bob；预填绕过异常模式切换 | `plan.md:646—661`、`plan.md:851`、`plan.md:852` | immediate watch 只入队；等待 `fetchOpenItems`/既有 `applySearch` 收敛后才定位；不可见失败不改 scrollTop；prefill 在 exception 先 `setPanelMode('search')` 再走既有检索；回执在生效/失败后发出 | 「525 筛选恢复完成后才外部定位」「525 被筛选过滤不假称定位且不改滚动值」「525 异常筛选预填先切搜索模式」。可达：A 搜索 Alice 延迟回执、外部定位 Bob；B exception 模式收到预填，断言先切 search、一次姓名检索且视图脱离异常集 |
| F8-08 | 等流中 reverify 后旧 run 仍以旧代发下一站；epoch 只在写入时拒 | `plan.md:398—406`、`plan.md:439—445`、`plan.md:605—606`、`plan.md:697`、`plan.md:872` | reverify 返回 `oldEpoch` 并调 `invalidateImageRun`；统一发送门在等待截止后比对开图锁定 epoch 与失效登记，不读当前值；零 IQDB、新代从 Yande 开始、已收窗口按原顺序保存 | 「526 等待中换代旧run零IQDB请求」「526 在途reverify旧结果不落账」。可达：旧 run 卡 Yande 与 IQDB 窗口之间，running reverify 后放开等待；发送资格先失效，旧代零 IQDB |

## 2 结构与判定面

- §2.5/§2.6/§2.9/§2.11/§2.12、§3/§3.1a、§4、§5、§6、S-02/S-04/S-14/S-22 同步更新：`retryAfterMs`、windowKey、声明型 target、access、closed 守卫、启动恢复、外部请求时序与 epoch 失效登记都有定义处、唯一写者、读者与缺席语义。
- 统一发送门仍在 runner 单点；回查判定仍在 verify.js；关闭写入资格仍在 repository；启动恢复由 repository 事务返回、runner 入队；前端外部请求仍走 ArtistPanel 既有 mounted/fetchOpenItems/restoreSearch/applySearch 流程。

## 3 自证（最高要求第 2—5 项）

1. 模块化：依赖方向不变；新增加的窗口键、失效登记、access 注入均为显式签名或已登记状态，消费方只读公开返回/事件，不深引用内部路径。verify 与 search 用同一 `retryAfterMs` 导出与同一 WORK_PAGE_FORMS 平台映射。
2. 禁止补丁套补丁：候选↔输入图同指判据仍只在 verify.js 的独立声明折叠；发送窗口不是给回查新建第二窗口，而是把 windowKey 统一进原 `rs_source_backoff`/blockedUntil 权威；关闭不新增旁路，由 `saveAttempt` 与统一发送门同一语义承载。
3. 禁止给不存在的东西加判定：`access` 是生产装配的接入开关快照，无新用户配置；声明型 target 只是让既有核验前置可达；不新增相似度阈值、图片字节猜测比对或为未来来源预留分支。
4. 修改空间：关系门槛只改 verify/assess 契约；窗口只改统一发送门与仓库行键；启动恢复只改 runner 入队与 repository 事务；前端只改同一 externalRequest 消费链。五 seq 与 48 义务段覆盖未丢。

## 4 结论

r11 已按 r8 §F8-01—F8-08 逐条闭合；八条均有可达红例、具名断言与最终候选行号。未运行构建/测试/提交；本报告只登记方案字节整改，不登记施工结果或 G 行终态。

REMEDIATION_B09_R11: DONE bytes=8462 lines=39 sha256=278f9a6d5b4a2a1468dbb436de5fb71c71f199058b985a2f26498250b49d45b2

