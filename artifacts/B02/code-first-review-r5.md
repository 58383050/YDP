# B02 代码一审 r5（复核整改 r4：二审 9 项阻断闭合性）

> 主控落盘：cn2 审核会话 r275-b02-code-review1，2026-11-09 18:31 输出正文，原文未改（仅去首行过程语）。

**PASS / 0**（含 2 项非阻断未闭合验证项与 2 项工具级观察，见 §4；判据＝项目最高要求五项，§5 逐条表态）

---

## §0 候选哈希与改动面

| 项 | 实测 | 与送审 |
|---|---|---|
| code-fix-report-r4.md | `93659f5c…`（32283 B） | 字节一致 |
| fill.json | `6841a4bb5a5f…`（141477 B） | 一致 |
| rule-table.md | `15fe035230a4…`（179434 B） | 一致 |
| 冻结件三卷拼接 | `b5069e95…` | 未动 |
| 报告 §0 哈希抽验（6/22） | main `f24d68de`、port-pool `42aabcaf`、port-qualification `10a4cc86`、fact-journal `e3cc6f00`、port-pool.test `7320aded`、refresh.test `ac73cb2e` | 全部一致 |

工作区 `src tests migrations` = **80 项**（r3 时 75，+5 逐项归属）：+3 为 r4 新建（port-qualification.js、fact-journal.js、port-qualification.test.js，均在报告 §0 在册）；+2 为 B03 M5 并行在建（`M src/web/shell/tokens.json`、`?? src/server/identity/identify.js`）——属派单范围排除面，不计入候选。`ledger/` 3 个 M 与 r3 相同（2026-11-09 规程裁定，非 r4 产物）；`artifacts/acceptance/` 为 B03 并行域（派单 §〇 注明与本轮无关），r4 未触碰声明与 §3 D9 一致。

## §1 D1—D9 逐条闭合判定

**D1（六项资格去常量化）— 闭合 ✓**
- `grep -rn "resourceAccess: true\|exitHealth: true\|isolation: true\|cooldownClear: true" src/server` → **0 命中**（实测）。
- `port-qualification.js`（59 行）逐项真实核验：监听＝127.0.0.1 TCP 探测（:20-31）；凭据＝组合根 `platformLogin.cookiesFor('P', accountUid)` 判定后以 `hasCredential` 传入（main.js:106），无凭据→`cookieAccountUid:null`（:48）；资源访问＋出口健康＝监听且凭据成立时经 egress 对源站真实探测 `/robots.txt`（:40，唯一出网点 http-get）；隔离＝池内登记事实 `pool.exitSharedWithOtherAccount`（:51；port-pool.js:90-105，唯一新增公开面、唯一调用方核验器）；冷却＝探测见 429→false、**未探测→null 不置 true**（:52）；探测异常→不能核验→不合格（:42-43）。
- 池侧消费（port-pool.js:67-79）：`cookieAccountUid` 必填非空、六项任一失败即 `qualified=false`——未核验项经 resourceAccess/exitHealth=false 落到不合格，「不能核验不得默认 true」成立。
- 用例：单测 3（含「不产生出网探测」「probedStatus=null 不置 true」「池拒绝 no_eligible_port」）＋集成 2（探测正链因 7911—7918 被占用按行 10 先例降级，诊断行在册）——用例文件与断言实测在位。

**D2（pool.run 换口生效）— 闭合 ✓**
- 源码：run() 内 `onlyPort = sw.next`（port-pool.js:284,313），下轮 `acquire(task, { onlyPort })`（:286），pickPort/acquire/等待者全链携带 onlyPort（:162-164,190,221,238）；switchPort 排除已试口与同出口口（:258-266）。
- 用例（读本体）：`pool.run` 本体构造 6 合格口恒 connection 故障，断言 `seen.length===5`、`new Set(seen).size===5`、`tried` 无重复——验的是 run 全链非 switchPort 返回值。

**D3（停用账号稳定标识）— 服务端闭合 ✓；UI 行为级证据未闭合（非阻断，见 §4 N1）**
- routes.js:18-47：端点 `/:platform/:accountUid/disable`，`platform+account_uid AND status='active'` 定位唯一行，`confirm!==true→400`、未命中 404；`cancelFlow`＋`disableAccount`＋`sessionDisabled(platform, accountUid)` 同账号作用域。
- sessions.js:19 新增 `sessionAccountUid` 读面，唯一调用方 login.js:341-342（仅当前会话属被停用账号才失效）——不串账号。
- api.js:28-29 → AccountPanel.vue:123：`requestDisable(target.platform, target.accountUid, { confirm: true })` 沿链传稳定标识（源码核）。
- 集成用例：P/777 与 P/778 同平台两账号停用其一正反两测（777 disabled/778 active、凭据仅移除 777、会话仅 777 失效）——实测在位、8/8 过。

**D4（启动核验枚举错表）— 闭合 ✓**
- refresh.js:44-47 `managedAccounts()`＝`SELECT … FROM account WHERE platform='P' AND status='active'`——目标枚举＝管理记录；授权凭据经组合根 `authorization()` 分辨（main.js pixivAuthorization），`platform_account` 只作授权。
- backfill.js:52-82：`fetchAccountRecords(platform, targetUid, authUid)`／`fetchIllustRecords(+authUid)` 双身份拆清（目标＝画师、Cookie/池 task.accountUid＝授权身份）。
- 旧触发面**删除非并存**：main.js onBound（:120）只做端口资格登记，补捞触发改接唯一绑定写入路径 `identity/binding.js writeBinding → repo.addAccount`（binding.js:84,140）→ `onAccountAdded` 外泄位（repository.js:16,151）→ main.js `onArtistAccountBound`（:48）。91 缓存托管集合同步改 `account` 表（同源）。
- 用例：`D4 两画师账号同一登录身份各核验一次；解绑后不再发起`＋594 重写经真实 writeBinding 触发——实测在位，refresh 10/10。

**D5（失败仅 pending＋事实被空函数吞）— 闭合 ✓**
- main.js:214 `setRecoveryConsumer((event) => factJournal.append({type:'recovery_event',…}))`、:219 `publishLoginFact(detail){ factJournal.append(detail); }`——两个空函数/恒等位均接真实现（原文实测）。
- refresh.js:117-118 每个未完成核验逐条 `journal.append({type:'refresh_check_pending',…})`；补捞完成/失败、端口资格失败均有落点（main.js:123,161,163）。
- fact-journal.js：追加写 JSONL＋`read()` 唯一可读载体；注释明示非第二事实源。D5 用例断言 `journal.read()` 可读回 `{type:'refresh_check_pending', accountUid:'777', reason:'no_eligible_port'}` 带时间戳——实测在位。
- 813 的消费方 B06 RUN-04 未建成→813 乙支按判定分支 D 登记「未实现」（fill 实查）——事实已可读留存，非空转，登记口径正确。

**D6（分辨率变更被吞）— 闭合 ✓**
- admission.js:103-109：`unchanged` 逐项比对 contentKey/resolution（记录提供且非 null 才参与），且**至少一项实际事实参与**（:109 `contentKey != null || resolution != null`）——`contentKey == null` 不再自动证明未变化；旧行不吞并不改。
- 两用例（分辨率 100x100→200x200 → versioned 两版本；分辨率一致＋contentKey 缺席 → revisited 对称面）——实测在位，14/14。

**D7（撤回整块声明、改逐条清单）— 闭合 ✓**
- fill 实查：60/94/818/1072 四行 status 仍「未实现」、ev 补「r4 二审整改 D7 重判」段＋三列；三列目标实查 BATCH_PLAN：60→1090/1091（B02 同批，其设置入口已登记 B10）；94/818→95—98（B05-03 移交簇）＋818 既有 1032→B04；1072→6（B05）＋71（B06）。全部真实存在、批次一致。
- 报告撤回「47 条已实现」整块口径并给出 43 行逐条清单（义务段｜甲/乙｜证据或缺口）；清单中「已实现」行抽核生产链：90/91/92/93/594/601/602/819/821/822-824/1081-1084/1096-1099 均与 r1—r5 实测链一致，无虚标。
- 607/812/813/815/816/1044 六行本轮未动（实查无 r4 标记），留回填轮——不超整改单范围。
- fill 状态分布 71 未实现＋4 不涉及（1095 移入未实现），BATCH-TABLE 实跑同值。

**D8（1095「不涉及」缺效力依据）— 闭合 ✓**
- 原件实查：S_CURRENT.json 1-based index 6＝S08「不得将一次 D 选择解释为三个子功能都保留、取消或整合，也不得因页面拆分而覆盖现有登录/账号安全 Locked」——未撤销、未转指，「不涉及」判法失效。
- 甲类纪律核验：fill 1096—1099 四行 ev 逐行读——各行自引 S08-1/S08-2/S08-3 原件与自身范围界定，互引均为「同域不同面/同指一处不各建流程」的**范围界定**，非以对方结论为证据（报告「互不引用」措辞略强，见 O3）；代码层凭据密文、confirm 校验实测在位。
- fill 1095 改判「未实现」＋核验记录在 ev。

**D9（勾选表 22 行）— 按派单只核声明 ✓**：报告 §3 明确「留待回填轮」；`artifacts/acceptance/`、`ledger/` 本轮未触碰（git 实查无 r4 新增）。

## §2 额外三项核查

1. **孤儿文件**：`port-qualification.qualifyPort` 生产调用方 main.js:108 ✓；`factJournal.append` 生产调用方 main.js×5＋refresh.js:117 ✓；`factJournal.read` 生产调用方 **0**（B06 待接）——verify-readers 未将其列为 TEST_ONLY，原因见 O1 工具盲区；账目侧 812/813 乙支如实登记未实现，无「测试消费写成已实现」。
2. **测试未放宽**：`degradedOnly` 退化分支在集成 port-pool.test.js 原样 6 处（:107—243；单测本无此分支）；dependency-direction 五域禁令收紧语义在位（:95）；db.test.js:86 `assert.deepEqual(names, EXPECTED_TABLES)` 严格集合比较在位；refresh.test.js 条件等待保留（:191 `while (backfillSummary === null)`，两处 10ms 为轮询步进非固定 sleep）。
3. **账目与代码一致**：fill 无「已实现」行（71＋4），无「待依赖」行——三条件检查无对象；报告清单「已实现」表态逐条有链（§1 D7 抽核）。

## §3 机检与全量（本轮实跑）

```
npm test                    → ℹ tests 527 / pass 527 / fail 0（两遍连跑同值）
node tools/verify-batch-plan.mjs   → PASS V1–V7
node tools/verify-schedule.mjs     → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B02 → 统计：未实现 71 / 不涉及 5→实为 71/4；PASS BATCH-TABLE B02
node tools/verify-readers.mjs      → 判定：ZERO_READER 0 / TEST_ONLY 86 / 通过 456；PASS ZERO-READER keys=542
npx playwright test                → 42 passed / 1 failed（唯一失败＝1097(1)，见 §4 N1）
npx vite build                     → 失败复现：Could not resolve "./artist-panel/SourceManagerModal.vue" from src/web/App.vue（B03 M5 在建引用不存在组件，重建被阻断——r4 §7.1 声明属实；dist 现为 2026-11-09 13:07 旧构建）
```

## §4 阻断清单与非阻断事项

**阻断：无。**

非阻断（不与阻断混排，但 N1 为收口前置）：
- **N1（D3 UI 行为级验证未闭合）**：e2e 1097(1) 失败＝旧 dist 页面发旧停用路径 vs 新服务端。成因在排除面（B03 M5 在建 App.vue 引用不存在组件→vite build 失败，实测复现）；D3 服务端链已由集成两账号正反用例全验，UI 源码沿链核过。**要求**：B03 M5 构建恢复后回补 `npx playwright test`（重点 platform-accounts.spec），作为 B02 收口前置条件之一随回填轮跟踪。
- **N2（行 10 探测正链降级）**：同 r1 既有先例，候选口空闲环境回补正链证据，随收口。
- **O1（verify-readers 盲区）**：工具按属性名全局计数（输出行自述「不归因对象」）——`read` 属性因 attribution 域 `repairApproval.read`（review.js:414/注释 :405）在 src 有命中，致 `createFactJournal.read`（src=0）未被列 TEST_ONLY，属误判「通过」。该缝已按判定分支 D 如实登记（消费方 B06），非虚报；建议另案修工具（键路径归因或改名避撞），本轮不阻断。
- **O3（措辞精确性）**：r4 报告 D8 称 1096—1099「四行证据互不引用」——实况是互引存在但均为范围界定非证据推导；结论不变，表述宜收窄。
- **O4**：D7 清单中「已实现」行与 fill「未实现」并存属既定记账节奏（回填轮统一落），回填时须逐行重验、不得照抄清单。

## §5 五项表态

1. **功能完整**：D1—D6 逐条按验收断言实测闭合（§1 各复跑命令与源码行）；D7/D8 账目重判以义务段为准、不减法凑数；527/527×2＋四支 PASS＋e2e 42/43（唯一失败归因排除面并实证）。缺口剩余面（UI e2e、探测正链、回填轮）全部在案可追。
2. **模块化**：port-qualification/fact-journal 为独立职责文件，经组合根注入（pool/httpGet/journal），无反向 import；identity 域经 `onAccountAdded` 回调外泄、不 import platform；授权/目标双身份在 backfill 签名一次拆清。
3. **禁止补丁套补丁**：旧 onBound 补捞触发面**删除**（非并存旁路）；六项资格核验落唯一新职责；unchanged 判据原地修正；同一事实（隔离、冷却、托管集合）仍单点表示。
4. **禁止给不存在的东西加判定、校验**：port-pool 新公开面仅 `exitSharedWithOtherAccount`（唯一调用方核验器）；`cooldownClear` 未核验置 null；fact-journal 只记已发生事实；无「以后可能」回退（探测异常＝核验结果不合格）。
5. **必须留下良好的修改空间**：授权分辨单函数 `pixivAuthorization`；fact-journal 追加式 JSONL，B06/B08 接入只增消费者；`account` 表枚举与 91 缓存键同源；fill 与派生表经机检对齐。

**结论边界**：本轮判 B02 代码层 r4 整改闭合质量＝PASS；不代表 B02 收口——勾选表 22 行回填（D9）、报告 §10 口径对齐、N1/N2 回补仍是收口前置，属主控收口动作与账目两审对象。

FINAL: PASS / 0