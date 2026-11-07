FAIL

# B03 / M3 账号健康域候选 r6：独立只读二审

结论：**FAIL，阻断 4 条：SR-M3-B16—B19；新增非阻断 1 条：SR-M3-N07。** 三条必跑命令全部达到申报计数；B12/B14 按本轮明确裁定要求的“停止伪造/不建替身”已得到独立运行证实。FAIL 来自仍存在的无调用公开面、不可达领域兜底、对未发生且尚待决的焦点状态作验收，以及响应体超时未生效。测试全绿不能替代五项同时成立。

判据 = 项目最高要求（五项原文照抄）：
1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。审核 PASS 需五项同时成立。

## 1. 身份、绑定及隔离

| 项 | 复算/核验结果 |
|---|---|
| 审核身份 | 当前独立只读二审会话；与实现和一审分离；最终判断及全部运行证据由本会话核对 |
| 唯一候选 | `D:/program files/tools/codeg-YDP/artifacts/B03/candidates/m03-plan.09a448f5.md` |
| 候选字节 | `241466`，与任务一致 |
| 候选 SHA256 | `2f472eb8e9740dc4d0d66777dcdce569b2b1eb9b5a2a844406e2a0c3ca7c57ad` |
| 一审报告 | `artifacts/B03/review-m3-r6-一审.md` |
| 一审报告字节 | `36027`，与任务一致 |
| 一审报告 SHA256 | `8885521556ceae2104869e20fb16f0edd4ae8dfbad4c0b59113fb821bd2bca6a` |
| 二审自建镜像 | `D:/tmp/m3-r6-sr-dacc160960`，本会话新建，未复用一审或作者镜像 |
| 运行证据目录 | `D:/tmp/m3-r6-sr-dacc160960/review-evidence/` |
| 仓库写入边界 | 仅本报告；探针、日志、反例及构建均位于本镜像。仓库 src/tests 未修改 |

先复算两份绑定文件，再开始审核，均匹配。按 §4 逐块抽出 35 个文件，严格 LF、无 BOM，逐一校验 §3 字节数和 SHA256；合计 **190884 字节，35/35 一致**。其余文件从 `git ls-files` 所列当前工作树复制并核对字节（450 个）；排除仓库旧 `dist/web`，复制依赖后在新镜像内独立构建。未读取禁用 tag、旧工程及旧补丁链。一审结论不作为通过依据；未运行或复用一审的探针。

## 2. 阻断条目

### SR-M3-B16：保留无消费者的配置字段及仓储公开方法，违反最高要求第 4 项

**规则/seq**：`AGENTS.md:10,13`（项目最高要求第 4 项与并列通过门槛）；影响 M3 公共面，不给它虚构业务 seq。seq 158 的真实平台接缝待核，并不授权预置一个当前完全不被消费的配置字段。

**现象**：`src/server/config.js:33-34` 仍读取文件/环境变量并导出 `platformBaseUrl`；`main.js:27,40` 两处均不消费它。当前产品代码中唯一非注释出现是字段定义。`tests/unit/server/config.test.js:64-68` 只验证该孤立字段的生产，并不能建立实际调用方。候选 §2.4-8（116-118 行）用“B02 将来接线”说明保留，恰好是当前没有消费者的事实。另外 `account-health/repository.js:47-56` 的 `listRecords()`、`:177-179` 的 `countEvents()` 在整个镜像 src/tests 中各只有定义，连测试调用也没有，却作为仓储返回对象的公开方法暴露。

**复现命令**（以下命令均在二审镜像运行）：

```text
node review-evidence/independent-probe.mjs
node review-evidence/orphan-probe.mjs
rg -n 'platformBaseUrl|R275_PLATFORM_BASE_URL|\blistRecords\b|\bcountEvents\b' src tests
```

**实跑关键输出**：

```text
CONFIG {"loaded":"http://127.0.0.1:49151","productOccurrences":[{"path":"src\\server\\config.js","line":34,"text":"platformBaseUrl: env.R275_PLATFORM_BASE_URL ?? file.platformBaseUrl ?? '',"}]}
ORPHAN {"name":"listRecords","exposedType":"function","hits":[{"path":"src\\server\\account-health\\repository.js","line":47,"text":"listRecords() {"}]}
ORPHAN {"name":"countEvents","exposedType":"function","hits":[{"path":"src\\server\\account-health\\repository.js","line":177,"text":"countEvents(eventType) {"}]}
```

**判定依据**：`AGENTS.md:10` 原文“不放无调用方的公开面”；`:13` 不允许功能正确抵销结构缺陷。`G_CURRENT_EFFECTIVE_CLEAN.json:1046` 与 `09_需求补全与用户裁决/当前仍待核实的需求缺口.md:8` 仅保留平台事实待核；未赋予该配置本批用途。一审 FR-M3-N02 的“已登记接缝所以不阻断”驳回。

**修法归属层**：在既有 `config.js` 删除失去消费者的字段和其过时来源主页注释，移除/改写只证明该孤立字段的配置用例；在既有健康仓储删除两个零调用方法。保留 `createAccountHealthServices`/`createProbeRunner` 已被本地假平台测试实际消费的 `baseUrl` 注入参数。不要为了消除此意见把未经核实的配置强接到真实平台，也不要新增占位消费者。B02 出现真实消费责任时在该层落地。

**为何阻断**：这不是接缝功能“暂未完成”的普通登记，而是当前候选自身存在被最高要求明确禁止的公开面。可在原职责文件直接消除，不破坏本地假平台探活、B12 停止伪造和 42 条 seq；不需要兼容层、新文件、迁移或重复校验。测试计数须按新候选如实申报，不得靠保留空用途断言凑数。

### SR-M3-B17：HTTP 已保证动作枚举，领域仍保留不可达 unknown_action 回退

**规则/seq**：`AGENTS.md:10`；seq 144 / G-CAND-151 的人工动作仅正常、停用（权威 JSON:957）。

**现象**：唯一产品调用链为 `routes.js:32-33` → `commitAction()` → `decideAction()`。路由已拒绝两个合法动作以外的值，但 `human-actions.js:21` 再判断 normal，并在 `:35` 留 `return { noop:'unknown_action' }`。全 src/tests 搜索，没有任何合法调用方需要该分支；直接给内部函数喂非法动作不是本批支持的产品路径。

**复现命令及关键输出**：

```text
node review-evidence/independent-probe.mjs
rg -n 'decideAction\(|commitAction\(|unknown_action|invalid_action' src tests
ACTION_BOUNDARY {"http":{"status":400,"body":{"error":"invalid_action"}},"directDomain":{"noop":"unknown_action"}}
```

实跑非法 HTTP 动作在上层 400 截止；只有绕开边界直接调用领域，才能人为得到 unknown_action。此输出证明重复兜底的位置，不把这个绕行当真实业务。

**判定依据**：`AGENTS.md:10` 明确“不对上层已保证的不变量重复校验，不写不可达分支，不为『以后可能』写回退”；`G_CURRENT_EFFECTIVE_CLEAN.json:957` 锁定动作枚举，无第三种需兜底的业务。

**修法归属层**：保留路由对外部输入的唯一动作校验；在既有 `human-actions.js` 将 disable 之后按已保证的 normal 路径计算，删除不可达 unknown_action。继续复验现有 invalid_action HTTP 用例及合法两动作、幂等和保存失败用例。不要新设动作适配器或第二层枚举校验。

**为何阻断**：直接违反最高要求第 4 项，不能以“沿用未改”豁免。改法只回到原领域职责，不改变合法行为、不漏 seq，不破坏模块边界及单一权威计算，且无需新增文件/迁移。

### SR-M3-B18：seq 179 焦点验收空通过，并把 PENDING 收窄为未授权的具体样式排除

**规则/seq**：179 / G-CAND-187；`AGENTS.md:7,10`。

**现象**：`tests/e2e/account-buttons.spec.js:142-149` 调用 `.focus()` 后，没有核实实际焦点，断言 outline 不能同时为 `solid` 和 `2px`。r6 `SourceButtons.vue:7-18` 的 `<a>` 去掉 href 后，实际 `.focus()` 不获得焦点，Tab 直接到主题按钮；现有断言在未发生焦点状态时通过。另一方面，即便存在与状态 border 分离、偏移且不同颜色的独立焦点 outline，恰好也是 2px solid，仍会被断言拒绝。原件禁止把焦点框默认当成同一状态边框，没有禁止独立 outline 使用相同厚度/线型。

**复现命令**：

```text
node review-evidence/focus-contract-probe.mjs
```

**实跑关键输出**：

```text
CANDIDATE_FOCUS {"active":false,"outlineStyle":"none","outlineWidth":"3px"}
INDEPENDENT_RING_COUNTEREXAMPLE {"active":true,"borderWidth":"2px","borderColor":"rgb(165, 68, 56)","outlineWidth":"2px","outlineStyle":"solid","outlineColor":"rgb(0, 0, 255)","outlineOffset":"3px","candidateAssertionPass":false}
```

第二行只是在浏览器 DOM 中构造审核反例，不是推荐产品蓝色或指定焦点样式；仓库及候选字节未改。反例保留陶土红状态 border，outline 独立、偏移，仍被现有断言错误拒绝。

**判定依据**：权威 `G_CURRENT_EFFECTIVE_CLEAN.json:1172`：“此2px只锁定按钮状态边框；键盘焦点框的具体展示另待Grill，不得将焦点框默认为同一边框。” `AGENTS.md:7` 要求可验证，`:10` 禁止给不存在的东西加判定。候选 §5.3:4537 与一审 FR-M3-N06 以“沿用”认可，不能抵销本轮实际空通过及越权验收。

**修法归属层**：回到既有 E2E 中 seq 179 的验收责任，保留锁定的状态 border 厚度、线型及颜色验证，撤去从 PENDING 推出来的“不能是 2px solid outline”具体门槛，文档映射同步收窄。若保留任何焦点观察，先证明元素真正获得焦点，且只记录事实，不代替未锁样式作通过条件。UI 键盘语义建议另见 N07；本条不要求新选焦点颜色、宽度或全局焦点设施。

**为何阻断**：这是当前验收逻辑本身失真，且会排除原件未禁止的实现，属于功能证据与第 4 项的明确缺陷，不能降为待决登记。直接修既有测试与候选映射即可；不增产品规则、不新建补丁、无重复事实，不会削减 seq 179 已锁边框验收。

### SR-M3-B19：响应头返回后提前取消超时，停滞响应体使探活不能形成不确定结果和复检计划

**规则/seq**：149 / G-CAND-156、151 / G-CAND-158。

**现象**：`platform/http-get.js:23` 在收到响应头后 `clearTimeout(timer)`，`:26` 才 `await res.text()`。合法本地假平台服务可以先发响应头和部分正文、保持连接；此后正文读取不再受该 timeoutMs 约束。`probe-runner.js:73` 一直等待，未执行分类、lastObservation 持久化及 7 天排期。并非仅仅“错误名称不够细”，而是域内结果无法返回。

**复现命令**：

```text
node review-evidence/body-timeout-probe.mjs
```

探针使用本镜像真实身份 API 和临时库建立并停用账号，再以同一真实 httpGet 注入 `timeoutMs:50`；本地 HTTP 服务发送 200/主页证据头及部分正文后不结束。等待 250ms 后检查运行状态，再主动关闭该假平台连接做清理。

**实跑关键输出**：

```text
BODY_TIMEOUT {"timeoutMs":50,"elapsedMs":261,"settled":false,"disabledState":"disabled","nextDueUnchanged":true,"lastObservation":null}
AFTER_FORCED_SOCKET_CLOSE {"verdict":"uncertain","observation":{"status":200,"reason":"transient_or_throttled","at":1793994971101}}
```

超出设定时限五倍后仍未结束；只有审核主动关闭连接，才产生 uncertain。没有将人为清理导致的最终 uncertain 冒充产品超时成功。

**判定依据**：权威 `G_CURRENT_EFFECTIVE_CLEAN.json:992`（seq 149）规定超时等观察视为不确定、持久保留原观察及计划；`:1004`（seq 151）规定不确定复检。当前 timer 没有覆盖真实读取阶段，故这条已支持的超时失败路径未落地。问题不涉及 PENDING 的平台 ID、额外退避或大量账号节流算法。

**修法归属层**：在既有唯一出网观测点 `platform/http-get.js` 让 AbortController 的现有计时覆盖正文完成/失败，完成后统一清理计时器；分类仍留在 `probe-verdict.js`，排期仍留在 `probe-plan.js`。补一个真实本地服务“头已到、正文不结束”的集成反例，验证请求会收口、原状态/阶段保留、观察持久、复检按既有规则计算。不加第二出网器、全局重试层或新的平台判定。

**为何阻断**：已实跑出现本批承诺失败分支不收口，275 条绿色未覆盖它，违反第 1 项。修正位于原网络观测职责，复用现有 timeout/分类/持久化/排期单一实现，符合第 2—5 项；无需新产品文件或迁移。

## 3. B12/B14 独立裁定及四项不变量

### B12：停止伪造的实质修复成立，真实主页功能仍按裁定移交

`artist-panel/query.js:8,10,33-49` 不 import platform/profile，不再接收 baseUrl，不投影 homepage；唯一现存 import 是 identity/names。`artist-panel/routes.js:9` 和 `main.js:27,40` 不再传 UI 主页 origin；`SourceButtons.vue:7-18,117-139` 无 href/target/rel 或主页字段。不是把伪造字段留下再由前端遮盖。

四通道探针为二审新写的 `independent-probe.mjs`，真实 API、临时库、真实 SSE socket、系统 Chrome，实际建立七态及作废审计：

```text
JSON {"status":200,"artists":7,"urlFound":false,"accountKeys":["id","platform","accountUid","displayName","status","health"]}
AUDIT {"events":5,"urlFound":false,"voided":{"event_type":"voided_audit","detail":"acct:1:homepage_404｜结果已作废/因人工状态已改变而无效｜reqVersion=-1｜curVersion=0","at":123456,"voided":1}}
SSE {"status":200,"payload":": connected\n\nevent: panel-changed\ndata: {\"kind\":\"account-health\",\"accountId\":3,\"change\":\"normal\",\"at\":1793994771785}\n\n","urlFound":false}
DOM：6 个账号元素全部 href=null；各 title=主页地址待平台核实；全部属性未含 URL；pageContainsProfile=false。
```

JSON 同时检查画师面板与所有账号 faults 端点；审计直接检查 fault_event 的 detail，含旧版本作废记录；SSE 检查实际收到的事件载荷；DOM 检查渲染后全部账号属性及页面的 /profile/。检测 https?:// 或 /profile/ 形状，并结合静态生产点追踪判断；不宣称任意用户输入文本都不可能包含网址。当前没有将主页构造写入这四个通道的代码路径。

**homepageUrl()/parseHomepageUrl 的裁定**：采纳它们作为本地假平台探活输入/观测反解契约的合法用途。`profile.js:1-10` 明示真实模板 PENDING，`:13-14` 仅由 `probe-runner.js:72,109` 用于后台探活；分类器从 `:28` 反解最终响应并核对同账号。`construction-plan.md:581` 明确本里程碑出口包含本地假平台服务。二审独立用 p/123456 得到真实回环 socket 请求及 success：

```text
LOCAL_PROBE {"fakeBase":"http://127.0.0.1:1233","lastRequest":{"path":"/profile/p/123456","at":1793994772831},"verdict":"success"}
```

随后再次读 JSON 仍无主页投影。该 /profile/ 是假平台测试服务协议，不是向用户输出的真实 P/Y/D 主页、也未宣称 seq 158 平台事实已核实。当前 main 未将未经核实的 baseUrl 接入真实平台；B04 调度与 B02 平台适配尚有已登记责任。删除这条有真实本批测试消费者的输入契约会破坏正常探活，不能作为 B12 修法。此裁定基于调用、运行边界和原件，不基于“r6 未改”。若以后用此通用形态替代真实平台核验，应由届时候选按 seq 158 判定；本轮不新建防未来误用的校验。

**title**：“主页地址待平台核实”明确说明未知地址，没有给出具体地址或暗示当前可打开；与本轮裁定允许的诚实提示一致。保留 `<a>` 无 href 不形成超链接，但其交互语义/焦点有 N07，不能用它充当键盘焦点验收（B18）。

**移交**：候选 §6.4-1:4665-4671 为 `144｜158｜B02` 三列，符合 `BATCH_PLAN.md:214-217`；未写已实现/已闭环。原件 `G_CURRENT_EFFECTIVE_CLEAN.json:957` 明示不据本条补造规则，`:1046` 保留 PENDING，缺口表 :8 保留平台实际 UID/主页路径/官方跳转/限流会话事实待验证；本镜像 `001_identity.sql:20-34` 确无 homepage/profile_url 列。冻结授权脚本 grep 的 @homepage 命中为 :41 元数据；未据它发明平台模板。移交的未完成事实保留；B12 在当前 M3 面的停止伪造经过实跑证实，故不作为本轮遗留阻断。

### B14：未建替身，空格多值仍携带同一领域标识

全镜像 src/tests 的 `#/review` 在产品侧仅见 `SourceButtons.vue:56` 注释；无执行路由、宿主、占位 ReviewWorkbench。浏览器 hash 为空，review-workbench 元素 0，点击仅展示真实本地故障记录及“处理入口随审核工作台（M4）提供”。文案使用将来时，不声称已经进入处理。

`faults.js:6-8` 是 sharedIssueId 唯一定义；`:14-15` homepageIssue 复用它；`repository.js:65` 调用同一函数；`query.js:27` 原样投影 issue，UI `:51` 只 join，没有再拼 `acct:<id>:...`。单故障 E2E 之外，二审实际验证双故障：

```text
B14_MULTI {"dataIssue":"acct:4:homepage_404 acct:4:identity_pending","expected":["acct:4:homepage_404","acct:4:identity_pending"],"note":"处理入口随审核工作台（M4）提供","hash":"","reviewHostCount":0}
```

采纳候选 S14 明示的空白分隔 token 列表契约：当前两种真实 kind 不含空白，每个 token 都与同一仓储故障标识逐项相等，入口展示同账号全部实际未解故障，没有制造一个拼接后的新“故障 ID”。本批是携带面，未偷偷指定 M4 应挑哪个对象，不需在 M3 新加未被调用的解析器。接收方按此已披露多值契约消费；本轮不因属性名为单数就自行扩成阻断。

§6.4-2:4675-4682 的 `184｜184（M4）｜B03` 三列完整；注明随 M4 接线/验收、F13 深链 B08，不写已实现。符合本轮明确的批内移交要求，不用这个登记代替真实 F13 已完成声明。

### 四项不变量核验

| 不变量 | 本轮独立实证 | 结论 |
|---|---|---|
| I1 无伪造主页输出 | JSON/SSE/审计 detail/DOM 四通道 + 生产投影调用链 | 成立 |
| I2 不建 F13 替身、携带同一故障对象 | 全 src/tests 搜索 + 单/双故障 ID + hash/宿主/真实提示 | 成立 |
| I3 界面不驱动平台抓取 | 本地假平台请求计数 UI 操作前后均 3；浏览器 externalRequests=[]；白名单三项测试真跑 | 成立 |
| I4 历史修复行为不回退 | 下表所列运行用例及代码逐条复核 | 在对应既有场景成立；不掩盖 B19 新发现的超时缺口 |

## 4. 历史阻断逐项回应与结构实证

| 条目 | 代码/独立运行证据 | 本轮判断 |
|---|---|---|
| B06 M5 接缝 | 真实 API → query → App props → SourceButtons；144/145/162/184 真实交互在 20 个 E2E 中运行 | 未回退 |
| B07 单一颜色 | token 唯一实际色值来源，组件 :71-78 导入并经 CSS 变量/计算样式使用；视觉 E2E | 未回退 |
| B08 旧独立故障不放行 | account-health/routes:38,43,49 使用 includes(targetIssue)；170 同账号保留独立问题用例已跑 | 未回退 |
| B09 收到响应起算 | probe-runner:76,78,91 使用 receivedAt；151 秒数/日期/耗时用例已跑 | 未回退 |
| B10 旧请求审计、无旧兜底 | human-actions:55-68；faults:53-65；旧 at/reqVersion/curVersion 实际落库 | 未回退；不是 B17 所指的其他分支 |
| B11 uncertain 原观察 | human-actions:77-78、repository plan；149 重启区分 403/429 用例已跑 | 已有 uncertain 场景未回退；B19 为未返回结果的新缺口 |
| B12 停止伪造 | 本报告 §3 四通道与反向反例 | 本轮裁定下 M3 面实质成立，真实主页仍移交 |
| B13 已打开页自动更新 | web/main:17-18 的 SSE → refresh；account-buttons:336 用 __m3NoReload=alive 验后台恢复，未 reload 仍更新 | 通过，未回退 |
| B14 不建替身 | 本报告 §3，含双故障 | 本轮裁定下 M3 面实质成立，F13 真入口仍移交 |
| B15 真实保存错误 | routes:63-66 → UI:187；SQLite RAISE(ABORT,'review_disk_failure') E2E 已跑 | 通过，未回退 |
| FR-M3-01 / seq163,172 | resolveIssue 仅当次 targetIssue；同账号两 open 故障仅解决主页故障集成用例已跑 | 未回退 |
| FR-M3-02 三写同事务 | repository:145-150 的同一 withTransaction 包住 putRecord/addAction/putFaultState；三段失败/回滚用例已跑 | 未回退 |
| FR-M3-04 / seq168 | 旧请求身份、时间、版本落审计，旧结果不改当前状态，集成用例已跑 | 未回退 |
| FR-M3-05 Retry-After | probe-plan:84-86 max(retryAfterMs,RECHECK_MS)，秒数/日期集成用例已跑 | 未回退 |

全 src 只有 `db.js:24` 定义 withTransaction；identity/library/health 均 import 复用。sharedIssueId 只有 faults.js:6 一处定义；没有 UI 拼接第二实现。域纯函数测试不需要 Vue 或 DOM。artist-panel 当前不 import platform/profile 或 account-health，account-health 不反向 import artist-panel/identity/library，整体图无环。

8 项静态守卫真实出现在本次 275 全量日志，不是只存在测试文件里：

```text
✔ 第 3 项 account-health 只依赖 db / platform / 域内，不反向依赖上层 (4.097ms)
✔ 第 3 项 无反向依赖：library / artist-panel / identity / web 均不 import account-health (0.7273ms)
✔ 第 3 项 artist-panel/stream.js 是 SSE 广播原语，无任何 import (1.8782ms)
✔ 第 3 项 platform 基础层无 import (0.6671ms)
✔ 第 3 项 域内 db 写入口唯一：只有 repository.js 直接依赖 db.js (0.5986ms)
✔ 第 2 项 全服务端 import 图无环 (0.9209ms)
✔ 第 5 项 账号健康表结构只在 003/006 两处定义，无第二处重复表示 (5.3231ms)
✔ 第 4 项 account-health 域不含第二套主待办/事件状态实现 (1.8888ms)
```

守卫具有其写明的边界：例如“只有一个 faults.js 文件”的检查不等于证明全仓绝无重复算法；本审另外沿调用核实事务、标识、分类、时序、人工处置和 UI 读取生产点。没有因 8 项绿色就宣布第 4 项成立；B16/B17 正是实代码反证。

## 5. 必跑命令、独立反向区分与 PENDING

### 5.1 原始计数及构建

全部在 `D:/tmp/m3-r6-sr-dacc160960` 使用 node 直调，无 npx。日志为本会话生成。

```text
node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 275
ℹ suites 0
ℹ pass 275
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3679.4876

node node_modules/vite/bin/vite.js build
✓ 84 modules transformed.
✓ built in 4.62s

node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --reporter=line
20 passed (9.8s)

node node_modules/@playwright/test/cli.js test tests/e2e/smoke.spec.js --reporter=line
1 passed (2.6s)
```

对应 `node-test.log`、`build.log`、`account-buttons.log`、`smoke.log`。构建有 Sass 既有弃用提示，exit 0。未使用仓库 M2 dist/web；本轮没有动态端口 6000/bad port 故障，无此项重试。275 是测试数量，不把它等同 42 条业务逐条实现证明；42 条见后附原件映射及全文检查。

### 5.2 二审自己的反向区分

r5 原候选字节不可得，故不伪称重跑了 r5，也未把一审逆向日志当证据。二审在自己的镜像临时构造两个具体行为反例：在 SourceButtons 加 `/profile/p/` 的 href，并移除 data-issue；其余测试不动。这个反例是故障注入，**不是 r5 原字节重建**。

```text
node node_modules/vite/bin/vite.js build
node node_modules/@playwright/test/cli.js test tests/e2e/account-buttons.spec.js --grep r6 --reporter=line

spec.js:265 / spec.js:379：Received: "/profile/p/8"，toBeNull() 真失败
spec.js:391：Expected: "acct:1:homepage_404" / Received: null
3 failed
```

`reverse-e2e.log` 保留完整输出。证明当前测试确能拒绝主页伪造与缺失携带，不引用一审的 probe-b12 或逆向结果。随后 finally 恢复 r6 原字节，重核 **35/35 SHA256**，重新 build，再完整运行来源按钮 E2E：`20 passed (9.7s)`（`restored-build.log`、`restored-account-buttons.log`）。未修改其他候选文件；其余先前运行证据仍绑定相同字节。独立焦点反例与正文超时探针另证明绿色套件的两处区分缺口（B18/B19），没有把所有反例都报成通过。

### 5.3 PENDING 边界逐项裁定

| seq | 权威原件行 | 核查结果 |
|---|---:|---|
| 150 | G JSON:998 | 大量启动检查节流/精确触发条件未补；仅验补检一次、有效补检重排等已锁部分 |
| 151 部分 | :1004 | 7 天、明确 Retry-After 下限及 receivedAt 原修复保留；未新订大量账号节流或其余退避算法 |
| 154 | :1022，后发 :1064/:1070/:1118 等 | 只确认已锁确认锚点及后来明确的保存/重复边界；未补设备时钟修复或泛化并发流程 |
| 155 | :1028 | 同源合法跳转/可信最终同账号；未核实跨域迁移保持 uncertain，未自动改写账号 URL |
| 158 | :1046 | 内部假平台协议不作为真实 P/Y/D 规则；真实事实按移交保留待验证 |
| 179 | :1172 | **不通过**：已有 E2E 将焦点样式具体排除当验收，且实际未获得焦点；B18 |
| 180 | :1178 | 主色和底色适配已验；没有新加具体对比度门槛 |
| 183 | :1196 | 具体 Hex 只是 token 实现取值，未把它锁为验收标准；低饱和相近暗底及对应主色保留，未补可读性阈值 |

读取了 06 两份后发决定与裁决，及 09 D001—D018 与本域相关条目；未重问。06《R275_后发工程决定.md》:10 明确文档和哈希不等于功能验证；06《G557_规则效力裁决.md》:7-12 要求以具体证据及待核边界为准。seq179 并非因为本轮没新增该断言就能获得豁免。

## 6. 一审 FR-M3-N01—N06 逐条表态及新增非阻断

| 一审登记 | 二审表态 |
|---|---|
| N01 | **采纳其本地假平台输入契约结论**。本审用实际调用及 socket 验证，理由见 §3；不采纳“沿用所以合法”作为理由。四输出面独立 CLEAN |
| N02 | **驳回非阻断定级，升级 B16**。当前没有合法生产用途，测试自证字段存在不能成为消费用途；未来 B02 登记不覆盖最高要求 |
| N03 | **采纳**。移交表三列、依据和未实现状态足够，冻结脚本材料未重复进该表不是阻断；已登记未变 |
| N04 | **采纳环境问题分类**。本轮从 M3 源码先 build，再 E2E 全绿；没有复现其缺构建的环境错误 |
| N05 | **采纳证据局限**。不声称验证 r5→r6 的 28 文件逐字一致；审查完整当前 35 文件及独立行为反例，不依赖该历史一致性自述 |
| N06 | **部分驳回**。150/151 部分/154/155/158/180/183 保持待决边界；179 的焦点具体排除及空通过升级 B18，不能整体宣称 PENDING 验收无越权 |

**SR-M3-N07（新增，非阻断）：无 href 的 a 失去可操作控件语义和实际焦点可达性。** `SourceButtons.vue:7-18` 当前元素只作可视账号标签和鼠标右键入口；浏览器 `.focus()` 不成功，Tab 跳过它到主题按钮。无 href 的 a 本身不会伪造链接，因此 B12 的“停止输出 URL”成立；但作为保留右键操作的控件，原生语义和键盘触发应由既有 UI 组件职责处理。建议在同文件采用合适的原生可操作元素/焦点与上下文菜单语义，保留当前不跳转及本地动作，不用假 href 恢复焦点，也不增加另一个业务入口。具体焦点视觉仍 PENDING，本审不指定颜色/宽度/对比度，不把未锁键盘呈现扩成新的产品硬条件；故此项仅登记。B18 的验收失真另列阻断，不能据 N07 的非阻断性质放过它。

上轮未变的非阻断（仓库原有 untracked、动作落账 now() 多次取值等）确认仍为原登记，不重新编号、不扩大整改范围。

## 7. 五项逐条表态

1. **功能完整：不满足。** 42 条均逐项对到权威原件及本批落点；既有275/20/1计数全绿、移交边界诚实，但 B19 证明超时真实失败分支不收口，B18 证明焦点验收证据失真。不能以用例计数替代实际覆盖。
2. **模块化：满足当前依赖结构要求。** 图无环，域纯函数可离开 UI/DB 测试；本地网络观测、分类、排期、人工处置、仓储分层；UI 经只读投影和本地写端点操作。八守卫真实执行，且另核实了被删的 profile import 边。
3. **禁止补丁套补丁：未发现本轮以旁路替代规则的实现。** 停止伪造发生在唯一读取生产点；F13 不建替身；事务与 issue ID 单一；分类/计划/处置唯一。既有 003/006 是当前职责建表/补非键列，r6 未另加修缮迁移，本审不把它们误称 r6 新补丁。
4. **禁止给不存在的东西加判定、校验：不满足。** B16 无调用公开面、B17 上层保证后的不可达回退、B18 给未发生焦点及 PENDING 样式加通过条件，均直接违反原文。候选第4项自证被实证推翻。
5. **必须留下良好的修改空间：核心组织成立，但不能用于抵销第1/4项。** 主页输出的移交、故障标识与 token 单一；B14 双故障携带已披露单一契约；四条修法均可落回原责任文件，无需新增补丁链、第二实现或扩散校验。

**最终 FAIL，4 条阻断。** B12/B14 的本轮裁定处置已得到真实运行验证，不重新恢复原阻断；也不把真实主页/F13 功能写成已实现。修订任何候选内容后需重新绑定新候选，按项目流程重走一审，一审 PASS 且候选一致后再二审。

## 附 A. 35 文件字节与 SHA256 复验

| # | 文件 | 字节 | SHA256 |
|---:|---|---:|---|
| 1 | `src/server/account-health/faults.js` | 4480 | `2c6d4e3a3b9d9dfcc5c83306731d12c80b420da6a665efb8ed3098ed8628bd30` |
| 2 | `src/server/account-health/human-actions.js` | 5643 | `1d2b670089b706c890130cd48b82918ae9e913c7566ae007097377bd9f9320de` |
| 3 | `src/server/account-health/probe-plan.js` | 4752 | `c14b2f4b50c062af2394cf00ccb1a80814760b05259e8dfba0231896e51aafb6` |
| 4 | `src/server/account-health/probe-runner.js` | 6695 | `06d1cc145ccb7e074c89511c494bd1505bb841f1f892e5e18922a411a39a13c6` |
| 5 | `src/server/account-health/probe-verdict.js` | 2982 | `1faacf50feec40aaaa9816339cae82b3755d8de1aa812b3e88fbcf0e4fcf6527` |
| 6 | `src/server/account-health/repository.js` | 7158 | `32a563ff0863d90f304c4f74eec0b75a7649c57e06910b3d9a58471bf257250d` |
| 7 | `src/server/account-health/routes.js` | 4315 | `3bf1db90fb314e110123ca9fd14aaf99762034d832e8a5e9f9e8d482fb6a4423` |
| 8 | `src/server/platform/http-get.js` | 2117 | `20620e3d8d02c27822c6f77a6e2180c7da7c10dbc4e8fac9db5e730b987b11a5` |
| 9 | `src/server/platform/profile.js` | 2459 | `040817358611aaef38aac54de6d7a8b849c29b0365540b44d9128efa5fddc7a6` |
| 10 | `src/server/platform/sessions.js` | 475 | `11dbd53897531885ac199cc304b1be38d5cd24320efd7b02ac960686421c5dc4` |
| 11 | `src/server/artist-panel/stream.js` | 1803 | `9d8c6cd43a9be19c13f19b0cc9d666df7ce5f7442482880ef16433c569bd7ea5` |
| 12 | `src/server/http.js` | 4153 | `71b676c685d4d6e36aa1b5589a02bf7333b4dda8b13e3bc07565fb2968d44cf8` |
| 13 | `src/server/db/migrations/006_account_health_columns.sql` | 2347 | `0190b2fa521bd7c9aeef617503402df0f01d55b4032428689704a12878dcdcb3` |
| 14 | `src/server/main.js` | 2623 | `0c80ad2d22ae62b3a3717f3ab3c47420fbcb17a678f517c3c848a8ede1f8cf65` |
| 15 | `src/server/artist-panel/query.js` | 3692 | `8846a59a5cb369c461dc0a26b990560fd8d8b2d0d98512cdab9315e0d28b6c89` |
| 16 | `src/server/artist-panel/routes.js` | 1504 | `77159984297eab61d2b2f7c6fbe716691c9b6c596292fd0cf4b41cefa83a5fe2` |
| 17 | `src/server/config.js` | 1419 | `e287394d56d033efa6199135cf78a8edbd216692de252833ba4db0acd5fb5ee8` |
| 18 | `src/web/shell/tokens.json` | 864 | `51f37e2b6dec2594c30f23c5ef1983a2405a0798fc94583f916244c58b579acd` |
| 19 | `src/web/artist-panel/SourceButtons.vue` | 10583 | `5ce1c3bf58ed4f4ff6eb977f93ff6be959d3bd6702cef1806349e727e28b0499` |
| 20 | `src/web/App.vue` | 873 | `2b6240a0c684200d21e7e859bbbf4da79cd8046d8a0d8c6a3582bc7d6a14cb4c` |
| 21 | `src/web/main.js` | 1305 | `59ed513e9ede360fe8ee84e5e5dfdf0a6c6168c97a8fd01f3b81827a8656ebef` |
| 22 | `playwright.config.js` | 997 | `6f882796550ff722cd0aa583a66314d6f694961c92f76dc621d27d6b2aaac7ad` |
| 23 | `tests/unit/account-health/probe-plan.test.js` | 6326 | `fa3a3c2b36f1d53c6cf1416f086a43889d85cc20d020f6140d3f6ac5523c6980` |
| 24 | `tests/unit/account-health/probe-verdict.test.js` | 9868 | `721dbf404f53c96e433eb4dd933e8228297f1c7848e8eda9003e3de45149499c` |
| 25 | `tests/unit/account-health/faults.test.js` | 7943 | `ef6807028e81995b0c7173b64ea4abfc9da5894d8db494135d0b01d34d8db388` |
| 26 | `tests/unit/account-health/human-actions.test.js` | 9338 | `87170b7b8fbf4e7c4393639cd603ec442561a3475b39d331663f38e4f2271c69` |
| 27 | `tests/unit/account-health/dependency-direction.test.js` | 4742 | `3df0e97b3ee5b19b5fc347c9fa6866f74b5becfa09b49e084b50b1efe033bea5` |
| 28 | `tests/unit/platform/egress-whitelist.test.js` | 4156 | `33b60b8be6342cdd6c976521bed52eeb21ce9951fda03d24eb8ccd347e7a8063` |
| 29 | `tests/unit/server/config.test.js` | 2840 | `b7728c4cdc69c1ed39b3addc1be2388b9a3fc9653529ee8ed8060ce694a5d309` |
| 30 | `tests/integration/account-health/_fixture.js` | 5763 | `66214c6a19b280945a2202707fd10a1cb2da6ccb51ff405b2c08605995d29930` |
| 31 | `tests/integration/account-health/runner.test.js` | 16565 | `d469b069b5649cc9e59a1468a177fe37d7dfcd5208df6cd025879e99de2f7d59` |
| 32 | `tests/integration/account-health/actions.test.js` | 17287 | `6902c29434b29ae4087dff29394c28c2340afd184ce7f27c55e9276981a6548e` |
| 33 | `tests/integration/account-health/sse.test.js` | 3652 | `f2e2985438398f8c0e8635601464efa3d3b83e0c68017e247b511815b6d3c46f` |
| 34 | `tests/e2e/account-buttons.spec.js` | 22849 | `9eaa46c2ac9701c031f5dc88716389d6a8d5e71766a2e4fb2185c934ff5a2edc` |
| 35 | `tests/e2e/fixtures/m3-env.js` | 6316 | `29009ae351f12bafa1b792fcb98ca195d1f1fff2e988387fe11e28e3e0fe75b8` |

35/35 相符，190884 字节；LF，无 BOM。机器清单：`review-evidence/manifest.json`。

## 附 B. 42 条 seq 的权威原件与本轮审核落点

下表原文定位来自直接读取 02 原件；用 ledger 的 seq/file/index 定位后逐对象与原件核对相等，未拿规则账改写原文当判据。G JSON 指 `02_现行规则原件_已修正/G_CURRENT_EFFECTIVE_CLEAN.json`；GM 指同目录 `GM_F01.json`（压缩为单行，行号为1）。落点均为本镜像当前35文件/基线调用链，运行映射结合候选§5.3逐项复核。

| seq | 规则ID | 02原件位置 | 本轮审核落点 | 结果/边界 |
|---:|---|---|---|---|
| 144 | G-CAND-151 | G JSON:957 | faults.js → SourceButtons.vue | 停止伪造通过；真实主页→B02；动作分支B17 |
| 145 | G-CAND-152 | G JSON:963 | human-actions.js → SourceButtons.vue | 当前已锁部分用例通过；历史修复见§4 |
| 146 | G-CAND-153 | G JSON:969 | probe-plan.js | 当前已锁部分用例通过；历史修复见§4 |
| 147 | G-CAND-154 | G JSON:980 | probe-plan.js | 当前已锁部分用例通过；历史修复见§4 |
| 148 | G-CAND-155 | G JSON:986 | probe-verdict.js | 当前已锁部分用例通过；历史修复见§4 |
| 149 | G-CAND-156 | G JSON:992 | probe-verdict.js | 已有观察持久测试通过；正文超时B19 |
| 150 | G-CAND-157 | G JSON:998 | probe-plan.js | 已锁补检部分通过；节流PENDING |
| 151 | G-CAND-158 | G JSON:1004 | probe-plan.js | 7d/Retry-After已验；正文超时B19 |
| 152 | G-CAND-159 | G JSON:1010 | probe-verdict.js | 当前已锁部分用例通过；历史修复见§4 |
| 153 | G-CAND-160 | G JSON:1016 | probe-plan.js | 当前已锁部分用例通过；历史修复见§4 |
| 154 | G-CAND-161 | G JSON:1022 | human-actions.js | 确认锚点及后发保存规则已验；其余PENDING |
| 155 | G-CAND-162 | G JSON:1028 | probe-verdict.js | 同源规则已验；跨域核实仍未决 |
| 156 | G-CAND-163 | G JSON:1034 | probe-verdict.js | 当前已锁部分用例通过；历史修复见§4 |
| 157 | G-CAND-164 | G JSON:1040 | platform/sessions.js → probe-verdict.js | 当前已锁部分用例通过；历史修复见§4 |
| 158 | G-CAND-165 | G JSON:1046 | platform/profile.js → probe-verdict.js | 本地假平台契约通过；真实平台细则→B02 |
| 159 | G-CAND-166 | G JSON:1052 | probe-runner.js | 当前已锁部分用例通过；历史修复见§4 |
| 160 | G-CAND-167 | G JSON:1058 | probe-runner.js | 当前已锁部分用例通过；历史修复见§4 |
| 161 | G-CAND-168 | G JSON:1064 | human-actions.js | 重复停用已验；无效动作兜底B17 |
| 162 | G-CAND-169 | G JSON:1070 | human-actions.js | 当前已锁部分用例通过；历史修复见§4 |
| 163 | G-CAND-170 | G JSON:1076 | human-actions.js | 当前已锁部分用例通过；历史修复见§4 |
| 164 | G-CAND-172 | G JSON:1082 | human-actions.js | 当前已锁部分用例通过；历史修复见§4 |
| 165 | G-CAND-173 | G JSON:1088 | probe-runner.js | 当前已锁部分用例通过；历史修复见§4 |
| 166 | G-CAND-174 | G JSON:1094 | faults.js | 当前已锁部分用例通过；历史修复见§4 |
| 167 | G-CAND-175 | G JSON:1100 | human-actions.js | 当前已锁部分用例通过；历史修复见§4 |
| 168 | G-CAND-176 | G JSON:1106 | probe-runner.js | 当前已锁部分用例通过；历史修复见§4 |
| 169 | G-CAND-177 | G JSON:1112 | probe-plan.js | 当前已锁部分用例通过；历史修复见§4 |
| 170 | G-CAND-178 | G JSON:1118 | human-actions.js | 当前已锁部分用例通过；历史修复见§4 |
| 171 | G-CAND-179 | G JSON:1124 | human-actions.js | 当前已锁部分用例通过；历史修复见§4 |
| 172 | G-CAND-180 | G JSON:1130 | faults.js | 领域同一故障解决已验；F13展示接收面仍移交 |
| 173 | G-CAND-181 | G JSON:1136 | probe-verdict.js → SourceButtons.vue | 当前已锁部分用例通过；历史修复见§4 |
| 174 | G-CAND-182 | G JSON:1142 | tokens.json → SourceButtons.vue | 当前已锁部分用例通过；历史修复见§4 |
| 175 | G-CAND-183 | G JSON:1148 | tokens.json | 当前已锁部分用例通过；历史修复见§4 |
| 176 | G-CAND-184 | G JSON:1154 | tokens.json | 当前已锁部分用例通过；历史修复见§4 |
| 177 | G-CAND-185 | G JSON:1160 | tokens.json | 当前已锁部分用例通过；历史修复见§4 |
| 178 | G-CAND-186 | G JSON:1166 | tokens.json | 当前已锁部分用例通过；历史修复见§4 |
| 179 | G-CAND-187 | G JSON:1172 | tokens.json | 状态边框已验；焦点越权/空通过B18 |
| 180 | G-CAND-188 | G JSON:1178 | tokens.json | 主色已验；具体对比度未决 |
| 181 | G-CAND-189 | G JSON:1184 | tokens.json | 当前已锁部分用例通过；历史修复见§4 |
| 182 | G-CAND-190 | G JSON:1190 | tokens.json | 当前已锁部分用例通过；历史修复见§4 |
| 183 | G-CAND-191 | G JSON:1196 | tokens.json | 相近低饱和暗底/主色已核；Hex/实际可读性未锁 |
| 184 | G-CAND-192 | G JSON:1202 | SourceButtons.vue | 真实摘要与ID提示已验；F13入口→M4 |
| 560 | GM-239 | GM_F01:1 | probe-runner.js | 检查决策已验；调度与实际取消归档→B04 |


## 附 C. 最终隔离检查

候选和一审报告在审核结束时再次核验绑定；镜像全部35文件在反例恢复后及最终报告生成前重新核对一致。仓库没有运行构建或测试；本报告是唯一写入仓库的文件。

```text
git status --porcelain -- src tests
（空；exit 0）
```

在自建镜像另运行项目三个账表校验入口，均通过：`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条）`、`PASS BATCH-TABLE B03`。此证据只说明既有账表结构一致，不代替本报告的运行及五项结论。
