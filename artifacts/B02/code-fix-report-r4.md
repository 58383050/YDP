# B02 整改 r4 交付报告 — 处置代码二审 9 项阻断（D1—D9）

判据 = 项目最高要求五项（原文照抄）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满（`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`，536 行 G-CAND；项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4，与 G 行同为收口判据）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

功能完整与第 2—5 项并列：不得以「功能对」换「结构烂」，也不得以「结构好」补「功能缺」。

**结论首行：D1—D8 产品代码与账目重判完成，全量 527/527/0，四支机检 PASS，冻结件哈希 `b5069e95` 不变；D9 留待回填轮；e2e 存在一项跨批阻断（见 §7.1，非本轮改动引起）。**

---

## §0 改动文件清单与哈希

改动后 SHA-256（前 12 位）。**改动前锚点说明**：B02 施工工作区未打 tag/未提交，整文件级「改动前」字节不可重建；本轮以二审报告 `second-review.md` §6 的行级源码原文＋本报告 §1 各条「现状源码原文」引文作为改动前锚点（可回查、可复核），如实说明、不以现值冒充前值。

| 文件 | r4 改动性质 | 改动后 SHA-256（前 12 位） |
|---|---|---|
| `src/server/main.js` | D1/D4/D5 接线 | `f24d68de1156` |
| `src/server/platform/port-pool.js` | D2 换口生效＋D1 隔离证据查询 | `42aabcaf561d` |
| `src/server/platform/port-qualification.js` | **新建**（D1 六项资格实际核验） | `10a4cc86e2d8` |
| `src/server/platform/fact-journal.js` | **新建**（D5 事实可读载体） | `e3cc6f00de90` |
| `src/server/platform/sessions.js` | D3 账号作用域（`sessionAccountUid`） | `0ed9e9c5c5a4` |
| `src/server/platform/accounts/login.js` | D3 `sessionDisabled(platform, accountUid)` | `643bbea15087` |
| `src/server/platform/routes.js` | D3 停用端点按稳定标识 | `1bc2218b8501` |
| `src/server/platform/refresh.js` | D4 目标枚举改 `account` 表＋D5 pending 落日志 | `ea091787bc45` |
| `src/server/platform/works/backfill.js` | D4 targetUid/authUid 双身份拆分 | `a7ce0b40aacd` |
| `src/server/platform/works/admission.js` | D6 unchanged 按实际版本事实 | `4dc8767f9bf3` |
| `src/server/identity/repository.js` | D4 绑定写入事实外泄位 | `41af8468923c` |
| `src/web/api.js` | D3 UI 沿链传 platform＋accountUid | `51cbd4be3820` |
| `src/web/platform/AccountPanel.vue` | D3 UI 调用点 | `6116a802839a` |
| `tests/unit/platform/port-pool.test.js` | D2 正断言＋D1 隔离查询用例＋调度面枚举更新 | `7320aded5eb4` |
| `tests/unit/platform/port-qualification.test.js` | **新建**（D1 单测） | `95af6567c229` |
| `tests/unit/platform/works-admission.test.js` | D6 两用例 | `fd15041af6bc` |
| `tests/unit/platform/egress-whitelist.test.js` | 组合根注入位登记（D1） | `4f55c139314e` |
| `tests/integration/platform/refresh.test.js` | D4/D5 用例＋594 触发链改绑定写入 | `ac73cb2ea08e` |
| `tests/integration/platform/row13-cross-source.test.js` | 双身份签名适配 | `728764b1e128` |
| `tests/integration/platform/accounts.test.js` | D3 两账号正反用例＋路径适配 | `fe8fde0d69d5` |
| `tests/integration/platform/port-qualification.test.js` | **新建**（D1 集成） | `ded1042ea7e6` |
| `artifacts/B02/fill.json` | D7（60/94/818/1072 补三列）＋D8（1095 重判） | `6841a4bb5a5f` |
| `artifacts/B02/rule-table.md` | 派生表重生成（`tools/export-batch-table.mjs B02`） | `15fe035230a4` |

未触碰：勾选表（`artifacts/acceptance/`）、`ledger/`、冻结件（`construction-plan.md` 与 `candidates/b02-plan.r6.*`，复算哈希 `b5069e95` 一致）、其他批次文件。

---

## §1 D1—D6 逐条

### D1（二审 B02）端口六项资格去常量化 — seq 92、1083

**现状源码原文**（二审报告 §6；`main.js` 原 100—106 行）：

```js
platformPool.setQualification(port, {
  listener,
  cookieAccountUid: accountUid,
  resourceAccess: true,
  exitHealth: true,
  isolation: true,
  cooldownClear: true,
});
```

**改法**：新建 `src/server/platform/port-qualification.js`（六项资格实际核验的唯一实现），组合根只提供出网单点注入（http-get 唯一通道，不新增第二出网路径）与 P 目标域：

- 监听：127.0.0.1:port TCP 探测（既有 §9.2 工程细节，原样保留）；
- 有效 Cookie：凭据可得性由组合根经 `login.cookiesFor` 判定后以 `hasCredential` 传入；无凭据＝`cookieAccountUid: null`（不成立）；
- 资源访问授权＋出口健康：监听成立且凭据可得时，经该口 egress 对源站一次真实探测（`/robots.txt`）；出口健康＝收到 HTTP 响应；资源访问授权＝抵达且（<400 或 429）；探测异常＝不能核验→不成立；
- 隔离：`setExitMapping` 显式登记出口后，经**池内登记事实**比对（新增只读查询 `pool.exitSharedWithOtherAccount(port, accountUid)`，port-pool.js 唯一新增公开面、调用方仅核验器）——不建第二份登记（同一事实单一表示）；
- 冷却：探测观察到 429→不成立；未探测→`null`（未核验，**不置 true**）；冷却期强制排除仍由池内 `cooldownUntil` 单点执行；
- 不能核验的项＝该口**不得判合格**（`setQualification` 任一项缺席即 `qualified=false`，池契约原样）。

`qualifyPixivPorts` 改为逐口调用 `portQualifier.qualifyPort({ port, accountUid, origin, hasCredential })`，`hasCredential = Boolean(platformLogin.cookiesFor('P', accountUid))`。

**验收断言与实跑输出**：

1. `grep -rn "resourceAccess: true\|exitHealth: true\|isolation: true\|cooldownClear: true" src/server` → **0 命中**（测试文件中的 `FULL` 常量不在 src/server 内，不受影响）。
2. 未提供真实凭据时 `qualified` 必须为 false——
   - 单测（`tests/unit/platform/port-qualification.test.js`，3 用例全过）：`D1（二审 r4）未提供真实凭据：qualified=false、失败项可见、不产生出网探测`（并断言出网探测 0 次、`probedStatus=null` 不置 true）；`accountUid 缺席与凭据缺席同判`；`无凭据端口经池申请：no_eligible_port，不虚授权予`。
   - 集成（`tests/integration/platform/port-qualification.test.js`，2 用例全过）：`D1 集成：无凭据端口不合格、不出网；池拒绝授予（no_eligible_port）` 恒执行；探测正链用例在本机因候选口 7911—7918 被外部进程（verge-mihomo）占用而按既有行 10 先例**降级执行退化断言**，诊断行：`[行10-补] 环境诊断：候选口 7911,…,7918 被外部进程占用，探测分支在自持监听 [] 上执行`、`[行10-补] 无自持监听：探测全链分支未执行，仅执行退化断言（无凭据不合格）`——非跳过，诊断行随本报告在册。

### D2（二审 B03）pool.run 换口生效 — seq 92、1083

**现状源码原文**（二审报告 §6）：`run()` 循环内 `acquire(task)` 未使用 `switchPort` 返回的 `sw.next`、未排除 `tried`——线路故障重试永远重新从候选序首选口分配，「最多 4 个不同备用端口」不成立。

**改法**：`run()` 内 `let onlyPort = null`；换口判定通过后 `onlyPort = sw.next`，下一轮 `acquire(task, { onlyPort })`——`pickPort`/仲裁只授予该口（已试口与同出口口由 `switchPort` 排除，tried 无重复）。既有 `degradedOnly` 退化分支原样保留（未放宽）。

**验收断言与实跑输出**（`pool.run` 本体，非仅 `switchPort` 返回值）：单测 `D2（二审 r4）pool.run 换口真实生效：6 合格口恒 connection 故障 → 5 个互不相同口、tried 无重复`——构造 7913—7918 共 6 个合格口，`fn` 恒返回 `{outcome:'connection'}`，断言 `seen.length===5`、`new Set(seen).size===5`、`tried` 无重复。**PASS**（port-pool 单测 27/27，含新增隔离证据查询用例 `D1（二审 r4）隔离证据查询…`）。

### D3（二审 B04）停用账号取错对象 — seq 1097

**现状源码原文**（二审报告 §6；`routes.js` 原 31 行）：按 `platform` 取 `ORDER BY id DESC LIMIT 1`；UI `api.js` `requestDisable(id)` 仅传 `target.platform`。同平台第二账号无法被定位，停用对象错行。

**改法**：UI→API 沿链传递稳定账号标识（platform＋accountUid）：

- `src/web/api.js`：`requestDisable(platform, accountUid, { confirm })` → `POST /api/platform/accounts/:platform/:accountUid/disable`；
- `src/web/platform/AccountPanel.vue`：`requestDisable(target.platform, target.accountUid, { confirm: true })`（列表三字段白名单本就含 `accountUid`，无新增字段）；
- `routes.js`：端点 `POST /api/platform/accounts/:platform/:accountUid/disable`，按 `platform+account_uid AND status='active'` 定位唯一行，`confirm:true` 校验保留（缺省 400），未命中 404；
- `login.cancelFlow(platform)`／`login.sessionDisabled(platform, accountUid)` 同账号作用域：仅当当前会话属被停用账号才 `invalidateSession`（sessions.js 新增 `sessionAccountUid(platform)` 读面，唯一调用方 login.js）。

**验收断言与实跑输出**（`tests/integration/platform/accounts.test.js` 8/8 全过）：

- 新增用例 `D3（二审 r4）停用按稳定标识定位：同平台两账号停用其一，另一不受影响（正反两测）`：库内 P/777 与 P/778 两条同平台账号，停用 777 → `777=disabled、778=active`、凭据仅移除 777 一条、会话（属 777）失效；反向停用 778 → `778=disabled`。**PASS**。
- 既有 1097 用例随端点签名适配（路径补 accountUid、响应含 `accountUid`），断言未放宽（confirm 400、凭据移除、不触远端、记录不动原样保留）。

### D4（二审 B05）启动核验枚举错表 — seq 90、1081（关联 594）

**现状源码原文**（二审报告 §6；`refresh.js` 原 40—41 行）：

```js
`SELECT account_uid, platform_username FROM platform_account
  WHERE platform = 'P' AND status = 'active' ORDER BY id`
```

**改法**：区分「授权身份（platform_account）」与「本次启动所管理的 Pixiv 画师账号（account 表）」：

- `refresh.js managedAccounts()`：`SELECT account_uid, display_name FROM account WHERE platform='P' AND status='active' ORDER BY id`——**目标枚举＝管理记录**；解绑（行删除）或归档后自然不再发起，无旁路过滤；
- 授权凭据由组合根注入的 `authorization()` 分辨（main.js `pixivAuthorization()` 唯一实现）：枚举 platform_account 活动行、经 `login.cookiesFor` 解密（凭据仅用于授权与池账号隔离，不决定核验目标）；核验目标 uid 与授权 uid 显式分离，不默认相等；
- `works/backfill.js`：P 取数拆分为 `fetchAccountRecords(platform, targetUid, authUid)`／`fetchIllustRecords(platform, targetUid, illustIds, authUid)`——目录/页列表对象＝targetUid（画师），Cookie 与池 task.accountUid＝authUid（授权身份）；Y/D 直连路径不变；
- 绑定补捞触发改接**真实画师绑定事实**：`identity/repository.js` 的 `addAccount`（绑定语义唯一实现点 `identity/binding.js writeBinding` 的唯一写表入口）新增组合根注入的 `onAccountAdded` 外泄位 → main.js `onArtistAccountBound`：P 走授权身份凭据＋端口资格＋`fetchAccountRecords('P', accountUid, authUid)`→`runBackfill`；D/Y 直连同型；登录 `onBound` **不再触发补捞**（只保留端口资格登记——Cookie 归属授权账号）；补捞完成/失败落事实日志（D5），不静默；
- 91 缓存整理的托管集合同步改为 `account` 表（与启动查新缓存键同源，不取授权身份集合）。

**验收断言与实跑输出**（`tests/integration/platform/refresh.test.js` 10/10 全过）：

- 新增用例 `D4（二审 r4）启动核验枚举画师账号：两画师账号同一登录身份各核验一次；解绑后不再发起`：登录身份 777 下绑定画师账号 777/888 → 一轮对两个 uid 各发一次 `/ajax/user/{uid}/profile/all`（均携带授权身份 Cookie）；经 `unbindAccount` 真实解绑 777 后下一轮仅 888。**PASS**。
- 594 用例重写为 `594 绑定写入触发历史补捞：identity/binding.js 绑定写入→记录获取面→backfill→admission（同一准入，无第二套；二审 r4 D4）`：经真实 `writeBinding`（唯一绑定写入路径）触发，断言绑定事实 `{platform:'P', accountUid:'777', artistId}`、补捞 2 条经同一 admission 准入（work_source/work_version 行断言原样保留）。**PASS**。

### D5（二审 B06）失败仅 pending＋事实被空函数吞掉 — seq 90、1081、812、813、1044

**现状源码原文**（二审报告 §6；`main.js`）：

```js
setRecoveryConsumer((event) => event);      // 恒等函数：恢复事实无人消费
function publishLoginFact(/* detail */) {}  // 空函数：812 失效事实被吞
```

`pending` 只进轮次内存汇总，无任何可读载体。

**改法**：新建 `src/server/platform/fact-journal.js`（追加写 JSONL、`read()` 供子系统消费的唯一可读事实载体；不是第二事实源——会话状态在 sessions、账号状态在 platform_account，本件只落「事实发生过」的事件流）：

- main.js：`publishLoginFact(detail) → factJournal.append(detail)`（812 失效/恢复事实真交付）；`setRecoveryConsumer((event) => factJournal.append({ type:'recovery_event', ...event }))`（813 恢复事件真消费位，B06 RUN-04 经 `read()` 接手）；
- refresh.js：`journal` 注入；`drain` 中每个未完成核验（重试耗尽/不可重试）逐条 `journal.append({ type:'refresh_check_pending', platform, accountUid, reason })`——`round_completed` 汇总只报计数，明细单事实单行，不重复表示；
- 绑定补捞的完成/失败同样落日志（`backfill_completed`/`backfill_failed`），端口资格失败落 `port_qualification_failed`。

**验收断言与实跑输出**：用例 `D5（二审 r4）无可用端口：未完成核验事实落可读载体 fact-journal，能被子系统读到`——`pool.run` 恒返回 `no_eligible_port` 时，断言 `journal.read()` 能读到 `{type:'refresh_check_pending', platform:'P', accountUid:'777', reason:'no_eligible_port'}` 且带时间戳（B06 恢复消费可读），轮次汇总不虚报完成。**PASS**。空函数注入点已消除：`publishLoginFact` 接日志真实现、`setRecoveryConsumer` 接日志真消费者（消费方 B06 RUN-04 未建成，按判定分支 D 如实登记承接，见 §2 清单 813 行——事实已可读留存，非空转）。

### D6（二审 B07）分辨率变更被吞为 revisited — seq 601、602

**现状源码原文**（二审报告 §6；`admission.js` 原 105—106 行语义）：`unchanged` 判定在 `contentKey == null` 时短路为「未变化」——生产 P 记录（recordFetcher 页记录）不提供 contentKey，分辨率 100x100→200x200 的真实变化被吞。

**改法**：`unchanged` 必须由**实际已取得的版本事实**证明：逐项比对 `contentKey`（记录提供且 !=null 时才参与）与 `resolution`（同上），且至少一项实际事实参与比对；`contentKey == null` 不再自动成立 unchanged。不另建版本识别旁路（仍走 602 既有 versioned 路径，旧行不吞并不改）。

**验收断言与实跑输出**（`tests/unit/platform/works-admission.test.js` 14/14 全过）：

- `D6（二审 r4）contentKey 缺席不得证明未变化：页数同、分辨率 100x100→200x200 → versioned 且两版本`：断言 `result='versioned'`、`work_version` 含两个版本（分辨率 `['100x100','200x200']`）。**PASS**。
- `D6（二审 r4）有事实且一致才 revisited：分辨率一致＋contentKey 缺席 → 实际事实比对成立 revisited`：守住「不把 revisited 判据放宽/收紧」的对称面。**PASS**。

---

## §2 D7/D8 账目重判

### D7（二审 B01）撤回整块「已实现」声明，改逐条清单

**撤回声明**：`construction-report.md` §10 中「已实现（有生产调用链，测试证据在册）47 条」的整块声明（及其前版「40 条」口径）**撤回**——该数字由 75−9−14−5 减法凑得，其中混入含未履行乙类正向义务的行（60/1072/94/818 等）。fill.json 各行状态从未随该声明置「已实现」（全表 75 行状态实况见下），本报告以逐条清单取代整块口径；后续任何「已实现」表述只允许逐行成立。

**fill.json r4 改动**（内容层，须回一审）：seq 60/94/818/1072 四行 ev 补判定分支 D（乙）跨批引用三列（承接批），状态维持未实现；seq 1095 由「不涉及」改判「未实现」（见 D8）。派生表 `rule-table.md` 已重生成；`verify-batch-table.mjs B02` → `统计：未实现 71 / 不涉及 4，PASS BATCH-TABLE B02`。

**逐条清单（余数 47 行＝75 − 9 缺链登记 − 14 移交 B05-03 − 5 不涉及）**，每行写义务段、甲/乙、证据或缺口承接：

| seq | id | 义务段 | 支 | 判定与证据 / 缺口承接 |
|---|---|---|---|---|
| 9 | G-CAND-09 | K 适配器目标域唯一＋无 .net 回退 | 乙 | 未实现：K 适配器未建、K403 未决（ev 在册；K403 不因静态校验宣称可用） |
| 13 | G-CAND-17 | 否定型：无逐画师查新开关 | 甲 | 已验：设置控件/任务类型枚举 0 命中（m7-negatives＋refresh 否定面用例） |
| 49 | G-CAND-54 | 否定型：无「测连通」入口；四替代能力在册 | 甲 | 已验：routes 枚举 0 命中；替代能力登记 B04/B08（ev 在册） |
| 60 | G-CAND-65 | 新源默认启用＋可单独关闭 | 乙 | 未实现；r4 补三列 → seq 1090/1091 → B10 |
| 65 | G-CAND-71 | 标签更新存储边界（无历史表、不主动回访） | 甲＋乙 | 甲支已验（009 模式无标签历史表、写路径仅当前值覆盖）；乙支（触发/展示面）三列 → B05（r1 已登记） |
| 90 | G-CAND-96 | 启动查新（缓存先行/逐账号/同轮去重） | 甲 | 已实现：refresh 集成 10 用例（r4 D4/D5 改后复验 10/10） |
| 91 | G-CAND-97 | 响应缓存安全整理＋压缩 | 甲 | 已实现：cache-governor 用例（§11 行 9） |
| 92 | G-CAND-98 | 端口池：候选 8 口/六项资格/分配/换口纪律 | 甲 | 已实现：port-pool 单测 27＋行 10 集成＋r4 D1/D2 补验 |
| 93 | G-CAND-99 | 每口合计 3 槽/24 上界/慢批节流 | 甲 | 已实现：单测＋行 10 集成 |
| 94 | G-CAND-100 | 槽仲裁：当前预览 vs 正式下载 | 甲＋乙 | 甲支（池内仲裁机制＋单测）已交付；乙支（生产前台图片任务消费面）未交付 → 未实现；r4 补三列 → seq 95—98 → B05-03（下载侧既有 seq 89 → B06） |
| 594 | GM-012 | 历史回捞与准入唯一（补扫/增量同一套） | 甲 | 已实现：admission/backfill/refresh 用例；r4 D4 改绑定写入触发后复验 |
| 599 | GM-082 | 否定型：无 R18 过滤开关/阈值 | 甲 | 已验：设置项/控件/字段枚举 0 命中 |
| 601 | GM-086 | 作品—版本一对多（分辨率/来源关联字段） | 甲 | 已实现：admission/versions 用例（两版本并存、各自保留分辨率） |
| 602 | GM-087 | 旧 PID 新内容→新版本行 | 甲 | 已实现：再发现用例＋r4 D6 分辨率变更用例 |
| 603 | GM-208 | 全源永久失效不删记录；换源对象分工 | 甲＋乙 | 甲支已验（availability 判定＋row13 用例）；乙支（生产确认删除触发）三列 → B06 seq 71（r2 已登记） |
| 605 | GM-210 | 否定型：无定期全量回访任务类型 | 甲 | 已验：无定时器/守护进程（1094 (2) 枚举） |
| 606 | GM-216 | 否定型：无 AI 生成判别管线 | 甲 | 已验：管线/字段/界面枚举 0 命中 |
| 607 | GM-231 | 扫描缺项不置失效 | 甲＋乙 | 甲支已验（availability 确认门拒绝非确认输入，用例在册）；乙支（画师全量重扫生产触发）属 B04 抓取调度——未实现（三列随回填轮补登记） |
| 608 | GM-296 | 失效只由来源确认删除置位 | 甲＋乙 | 甲支已验（唯一置位入口＋用例）；乙支（生产触发链）三列 → B06 seq 71（r2 已登记） |
| 612 | GM-312 | 展示侧标签只复刻旧版位置 | 甲＋乙 | 甲支已验（前端无标签展示位，m7-negatives）；乙支（展示面）三列 → B05（在册） |
| 811 | GM-119 | 断网可浏览/预览命中本地 | 甲＋乙 | 甲支（缓存读取面与治理）已交付；乙支（瀑布流消费）三列 → B05（在册） |
| 812 | GM-134 | 登录失效提示与事实单点 | 甲＋乙 | 甲支已交付（812 事实单点 login 域＋r4 D5 落可读载体）；乙支（提示元素/展示面 B08）未交付 → 未实现（三列随回填轮补登记） |
| 813 | GM-135 | 恢复后未完成任务自动继续 | 甲＋乙 | 甲支（恢复事件消费位接真消费者，r4 D5）已交付；乙支（任务自动继续 RUN-04）未交付 → 未实现（三列随回填轮补登记，承接 B06） |
| 814 | GM-174 | 否定型：无跨标签页同步管理状态 | 甲 | 已验：入口/功能枚举 0 命中 |
| 815 | GM-178 | 断链提示与自动重连 | 甲＋乙 | 甲支（connection-state ping＋SSE 面）已交付；乙支（前端断链提示行为）未交付 → 未实现（三列随回填轮补登记，承接 B08/B05） |
| 816 | GM-179 | 断线按钮可用＋失败明示 | 甲＋乙 | 甲支（api.js 失败明示契约＋用例）已交付；乙支（断链 UI 行为）未交付 → 未实现（三列随回填轮补登记） |
| 818 | GM-188 | 前台压后台相对次序 | 甲＋乙 | 甲支（rankOf 分层＋94(3)+818 用例）已交付；乙支（生产前台/后台任务消费面）未交付 → 未实现；r4 补三列 → seq 95—98 → B05-03 |
| 819 | GM-189 | 并发参数不新造、溯源既有取值 | 甲 | 已实现：LIMITS 全表溯源（92/93/819 用例断言参数不出无据新值） |
| 820 | GM-192 | 刷新不产生新查新轮 | 甲 | 已实现：轮次只在进程启动开启（refresh 用例＋三列 → B04 在册部分） |
| 821 | GM-196 | 限速参数溯源＋无新增设置 | 甲 | 已实现：Retry-After 冷却链（429 用例）＋设置枚举 0 命中 |
| 822 | GM-212 | 只绑回环/无自启/无局域网开关 | 甲 | 已实现：config 监听面＋否定面枚举（负向用例） |
| 823 | GM-214 | 无自启注册、后端仅用户启动 | 甲 | 已验：无自启写入路径（枚举） |
| 824 | GM-215 | 同 822 的可执行负向断言 | 甲 | 已实现（同 822 判定面，无第二实现） |
| 1036 | G09 | 两套优先级适用对象不混用 | 甲＋乙 | 甲支（priority 解析器＋用例）已交付；乙支（设置入口）三列 → B10 seq 514/515/516、84、534（r2 已登记） |
| 1044 | G16 | 登录覆盖关系（恰 P/D） | 甲＋乙 | 甲支已验（入口枚举 2 命中、Y 0 命中＋用例）；乙支（登录失效提醒面）未交付 → 未实现（三列 → B08 随回填轮补登记） |
| 1072 | RUN-06 | 真实选源次序（P>Y>D 等） | 甲＋乙 | 甲支（priority 解析器＋row13 用例）已交付；乙支（生产取数消费）未交付 → 未实现；r4 补三列 → seq 6 → B05、seq 71 → B06 |
| 1081 | R09-FRESH-01 | 同 seq 90（双重登记） | 甲 | 已实现（与 90 同一组用例，无第二套） |
| 1082 | R09-CACHE-01 | 同 seq 91（双重登记） | 甲 | 已实现（与 91 同一组用例） |
| 1083 | R09-PORT-01 | 同 seq 92（双重登记） | 甲 | 已实现（与 92 同一组用例；r4 D1/D2 改后复验） |
| 1084 | R09-IMAGE-SHARED-03 | 同 seq 93（双重登记） | 甲 | 已实现（与 93 同一组用例） |
| 1090 | S03-1 | 现状源默认启用集合 | 甲＋乙 | 甲支（source_adapter 注册与状态）已交付；乙支（设置面）三列 → B10（r2 已登记） |
| 1091 | S03-2 | 三序列独立可配 | 甲＋乙 | 甲支（三序表种子＋解析器）已交付；乙支（设置入口）三列 → B10（r2 已登记） |
| 1094 | S06 | 网络健康与自愈四件能力 | 甲＋乙 | 甲支（network-health/failure 分类器＋用例）已交付；乙支（代理线路验证切换的生产接线）三列 → B06（r2 已登记） |
| 1096 | S08-1 | 禁备注/人工改名＋三字段白名单 | 甲 | 已实现：路由/字段白名单＋无备注改名入口（accounts 用例＋m7-negatives） |
| 1097 | S08-2 | 停用二次确认＋凭据移除＋稳定标识 | 甲 | 已实现：r4 D3 改后 accounts 集成 8/8（含两账号正反用例） |
| 1098 | S08-3/Pixiv | 受控浏览器登录＋自动提取校验 | 甲 | 已实现：login 集成链用例（§11 行 1—3） |
| 1099 | S08-3 | 入口位置（账号管理内）＋无独立浏览器导航 | 甲 | 已实现：e2e 入口枚举＋导航 0 命中（42 过；e2e 整体阻断见 §7.1，与本行断言无关） |

清单口径说明：标「甲＋乙」的行，其甲支交付不改变整条状态（乙支缺口在即保持未实现）；标「三列随回填轮补登记」的行（607/812/813/815/816/1044）本轮不新增 fill.json 改动——D7 点名对象（60/1072/94/818）已按整改单补齐，其余行的缺口承接登记属勾选表回填轮（D9）的批量动作，避免本轮超出整改单范围改动账目。

### D8（二审 B08）seq 1095 不得判「不涉及」

**核验与重判**（fill.json 已改，状态 `不涉及` → `未实现`）：

1. 效力核验：S08（`S_CURRENT.json index=6`）原件未撤销、未转指、未排除——02 册实测仍有效，无撤销/转指记载 → 「不涉及」判法失效；
2. 甲类解释纪律核验（2026-11-09 执行）：seq 1096/1097/1098/1099 四行 plan/ev 逐行核对——各自独立取证、互不以对方结论为证据（1096 禁备注/改名＋白名单、1097 停用、1098 P 登录、1099 入口位置，四行证据互不引用），无相互推导/覆盖；
3. 代码层核对：凭据仅密文落盘（platform_credential）、停用二次确认 confirm:true（routes.js）、各登录 Locked 判据未因面板拆分改写；
4. 判「未实现」并登记：源 seq 1095｜目标 seq 1096/1097/1098/1099（同批 B02，各行未实现）｜最终验收证据所在批 B02（随各行收口）。本行不设第二验收点（AGENTS §3）。

---

## §3 D9 留待回填轮

勾选表 22 行回填**不在本轮整改范围**：回填要等 D1—D8 修完、一审二审通过后由主控另派。本轮未动 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` 与任何 `ledger/` 文件；§2 清单中标注「三列随回填轮补登记」的行（607/812/813/815/816/1044）在回填轮统一补三列，与本轮 fill.json 改动（60/94/818/1072/1095）合并走内容层→一审。

---

## §4 全量测试输出

`npm test`（node --test tests/unit + tests/integration），最终代码态单次全量：

```
ℹ tests 527
ℹ pass 527
ℹ fail 0
```

527 ≥ 515（新增用例计入：port-qualification 单测 3＋集成 2、port-pool D2/隔离查询 2、admission D6 2、accounts D3 1、refresh D4/D5 2；既有断言未放宽——`degradedOnly` 退化分支保留、`dependency-direction` 与 `db.test.js` 严格集合比较原样、两处守卫未回退）。本轮沙箱未禁用 `os.tmpdir()`，全部临时目录沿用既有 `fs.mkdtempSync(os.tmpdir())` 并在 `t.after` 清理，无需改用 `tests/.tmp`。e2e：42/43（唯一失败项为跨批工作区阻断，见 §7.1，非本轮改动引起）。

## §5 四支机检末行

```
node tools/verify-batch-table.mjs B02   → PASS BATCH-TABLE B02（统计：未实现 71 / 不涉及 4）
node tools/verify-schedule.mjs          → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-plan.mjs        → PASS V1–V7
node tools/verify-readers.mjs           → PASS ZERO-READER keys=542
```

冻结件复算：`cat artifacts/B02/candidates/b02-plan.r6.1.md b02-plan.r6.2.md b02-plan.r6.3.md | sha256sum` → 前 8 位 **`b5069e95`**，与派单一致。

## §6 五项自证（逐条表态为何不违反第 2—5 项）

1. **功能完整**：D1—D6 全部按验收断言实测通过（§1 实跑输出）；D7/D8 账目按义务段重判、不减法凑数（§2）；全量 527/527/0＋四支机检 PASS＋冻结件哈希不变。勾选表回填按 D9 留待另派，不在本轮虚报。
2. **模块化**：依赖仍单向——port-qualification 只依赖 pool/http-get 注入（组合根接线）；fact-journal 无域内反向 import；refresh 经注入的 `authorization()` 取授权事实而不 import login 以外的新面；identity/repository 的 `onAccountAdded` 是组合根注入回调，identity 域不 import platform。领域均可脱离 UI 测试（全部用例为 node:test）。
3. **禁止补丁套补丁**：六项资格核验落在唯一新职责文件（port-qualification），未在 main.js 原地打补丁或加旁路；授权/目标双身份在 backfill 签名一次拆清，无兼容 shim；绑定触发改接唯一绑定写入路径（binding.js→repo.addAccount），删除了登录 onBound 补捞这条旧触发面（不是并存两条）。
4. **禁止给不存在的东西加判定、校验**：port-pool 新增公开面仅 `exitSharedWithOtherAccount`（唯一调用方＝资格核验器，verify-readers PASS）；`cooldownClear` 未核验时置 `null` 而非 true；fact-journal 只记录已发生事实、不预置字段；未为「以后可能」加回退（探测异常＝不能核验→不合格，是核验结果而非 fallback）。
5. **必须留下良好的修改空间**：授权身份分辨点是单函数（`pixivAuthorization`），多授权账号策略变化只动一处；fact-journal 是追加式 JSONL，B06 RUN-04/B08 接入只增消费者不改生产方；`account` 表枚举与缓存键同源（91 managedUids 同步改），同一事实（托管画师集合）单一表示；fill.json 与派生表经机检对齐。

## §7 未决

1. **e2e 1097(1) 一项失败（跨批工作区阻断，非本轮改动）**：`dist/web` 为 r4 前构建（页面仍发旧单段停用路径），而重新构建被 B03 M5 在建工作区阻断——`src/web/App.vue`（未提交的在途改动）引用尚不存在的 `src/web/artist-panel/ArtistPanel.vue`，`vite build` 报 `Could not resolve "./artist-panel/ArtistPanel.vue"`；该文件从未入 git（`git log --all` 0 记录），HEAD 版 App.vue 不含此 import。本轮已按 D3 改 UI 源码（api.js/AccountPanel.vue，哈希在 §0），其行为级验证需待 B03 M5 构建恢复后回补；服务端停用链已由 accounts.test.js D3 用例全验（含两账号正反）。**本轮未动 App.vue 及任何 B03 文件。**
2. 行 10 补集成探测正链在本机因候选口被 verge-mihomo 占用而降级（诊断行在 §1 D1）；候选口空闲环境可获得正链证据，与行 10 既有先例同口径。
3. §2 清单中 607/812/813/815/816/1044 六行的乙支缺口三列登记留待回填轮（§3），避免本轮超出整改单范围改动账目；fill.json 本轮改动（5 行）与派生表重生成属内容层，**须回一审**。
4. `refresh_check_pending`/`backfill_*`/812/813 事实的消费方 B06 RUN-04、提示面 B08 均未建成——事实已落可读载体（本批交付面），消费行为按判定分支 D 登记承接（§2 清单 812/813 行）。
