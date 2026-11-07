# B03 M0+M1 阶段二审 r2

DECISION: **SECOND_REVIEW_PASS**

ISSUES: **阻断 0 项（SRM2-Bxx：none）；非阻断 5 项（SRM2-N01—N05，仅登记）。**

REQUIRED_CHANGES: **none。** 上轮唯一阻断 SRM-B01 已由当前候选的代码、分支用例与本会话独立内存探针闭合；原三条已闭阻断未被本轮改坏。非阻断登记不构成本轮通过条件，不要求为本报告另作整改。

## 1. 范围与判据

- 本轮为单一只读二审会话，未启子代理、其他模型或其他审核会话。上轮落盘报告用于交接失败点；一审 r3 仅作为送审身份及定位材料，其结论不替代本会话判断。
- 范围为 M0 基座与 M1 的 33 条：seq 11、12、56、58、67、72、537—559、561—564。未实现的 M2—M6 不计入本阶段阻断；196 条仍为「未实现」不等于本阶段失败，也不得因此回填为整条已实现。
- 直接读取 `_intake/extracted/R275_D018/02_现行规则原件_已修正/` 的 `G_CURRENT_EFFECTIVE_CLEAN.json`、`GM_F01.json`，按规则账 file/index 定位，33/33 个原件对象与账中 record 逐项相等。索引为规则账的一基序号：543 为 GM_F01 第 7 项（数组下标 6），542 第 6 项，554 第 18 项，539 第 3 项，58 为 G 原件第 58 项。
- 直接核读当前绑定实现、仓储、路由、冲突检测、迁移、HTTP/配置、读模型和 Web 壳；核查指定用例及现有调用链。判据回 02 与 `fill.json` notes[13] 三条用户裁定，不把方案选择升级为原文门槛。

## 2. 候选身份（全部自算）

| 文件 | 自算字节数 | 自算 SHA-256 |
|---|---:|---|
| `artifacts/B03/candidates/m01-tree.txt` | 4,127 | `9BDDB0AAD52D6D971DC9F9B985564E16B439060DC1935B71FCCF2B2A852754BA` |
| `artifacts/B03/construction-plan.md` | 59,636 | `4B5601EDFC35A7298F3D19EB64971962D2EF7CB3D05AED8E42F9EC6E367A785A` |
| `artifacts/B03/fill.json` | 193,005 | `24FF3038312EF3343472CE6AA0584DC1B50C41F05AD11245960FBDAE7A99B903` |
| `artifacts/B03/rule-table.md` | 363,663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` |
| `artifacts/B03/plan-first-review-m01-r3.md` | 14,777 | `64FFD33A06591D7981298D3500FDC13F11EB49F75A031D94061A5D25A6BC56DE` |

清单先核自身 SHA-256，再逐行检查格式、大小和文件 SHA-256。结果为 **41/41 匹配，缺失 0、不符 0**；41 行、40 个 LF、无 CR、无 UTF-8 BOM、末行无换行。清单路径集合与磁盘 `src/`、`tests/` 全部文件加四份根配置完全相等（41 对 41）；无清单外产品源码或测试。

一审 r3 当前为 14,777 B，内容判 `M01_REVIEW_PASS`，绑定的清单及三份文本与上表逐项一致，满足本次送审条件。旧清单 `F680A317…` 只用于精确增量核查，不作为当前候选。

本轮实际使用的交接与补充材料另列；它们不属于 41 项代码清单：

| 文件 | 自算字节数 | 自算 SHA-256 |
|---|---:|---|
| `artifacts/B03/plan-second-review-m01.md` | 24,930 | `250F58BC20198B99AFBE2B818AEA376AEEEE50526DEA8347214C015EE653FB49` |
| `artifacts/B03/plan-first-review-m01-r2.md` | 18,788 | `9EE4D39259556517E98FE7F051C87AC72B0EE4CCA6A4C10043B53DF6E8F1DBCC` |
| `artifacts/B03/evidence/m1-deferred.md` | 8,729 | `A5FC47D36CB9D4D1CB2D97D86A5C1F5E29074496AA57F28D977B2E06B96E8EA0` |
| `artifacts/B03/evidence/m1-remediation.txt` | 19,870 | `66A3CC3D4FF63E736B356E68840E17939320B4986BE14CF8AEB9D5A05E0B9069` |

测试与构建后已再次自算上述身份及 41 个文件，均保持一致。41 项实际身份详见附录 A。

## 3. SRM-B01 独立核查：已闭合

### 3.1 代码只改人工改判的后置动作

原件 GM-010 的要求直接取自 02：

> 同一已勾选画师发现并可靠绑定新的平台账号后，自动纳入既定抓取范围；勾选仅影响瀑布流展示，不限制后台抓取。

`src/server/identity/binding.js:70-97` 的实际分支条件如下：

1. `:72` 默认 `origin='manual'`；`:78-79` 找到同 platform/accountUid 的已有人工行。
2. `:82-85` 自动输入仍先跳过，不执行改判；`:87-89` 人工输入且目标相同仍幂等返回。
3. 只有人工输入且原人工行属于另一画师，才进入 `:91-97`。该分支保留 `:93` 的冲突事件，在 `:94` 的 `reassignAccount` 后新增：

```js
repo.setArtistStatus(artistId, 'confirmed'); // :95
repo.addFetchScope(artistId);              // :96
```

随后 `:97` 按原账号 id 读回并返回 `created:false`。`repository.js:150-152` 负责实际归属转移；`:158-162` 写入并读回目标 scope。没有新增写表旁路、分支或自动路径动作。

`binding.js:100-112` 的人工覆盖自动绑定分支、`:115-132` 的新建分支以及 `:136-145` 的强弱自动分流保持原字节。自动路径没有顺手增加目标确认或放开待识别抓取；537/538 的跳过与 547 的待识别断言仍实跑通过。精确增量证明见 §5。

### 3.2 新用例确实经过已有人工绑定改判

`tests/integration/identity/binding.test.js:138-156` 当前实际执行：

| 核查点 | 代码行与结果 |
|---|---|
| 原绑定确为人工 | `:141-143` 创建原画师与目标，首次 `writeBinding` 使用默认 manual；再次使用同一 p / p-move |
| 不预建目标 scope | `:142` 仅 `createArtist()`；`:144-145` 明确断言目标 pending_identity、scope 为 null |
| 真正进入改判分支 | `:147` 对另一目标再次人工绑定；已有 manual 且 artist_id 不同，必经 `binding.js:91-97` |
| 账号归属转移 | `:148-149` 断言返回账号属于目标，origin 仍 manual |
| 原画师账号清空 | `:150` 断言原画师 countAccounts=0；`:151` 目标 countAccounts=1 |
| 目标确认与范围 | `:152-153` 断言目标 confirmed、scope 非空 |
| 原事件保留 | `:155` 断言 binding_conflict 恰为 1 |

该输入不是「新建绑定」，也不是「人工覆盖自动」。用例没有先调用 `registerArtist`、`confirmArtist` 或 `addFetchScope` 使目标预先满足后置条件。原 543 用例 `repository.test.js:19-30` 原字节保留，仍验证取消勾选不删除抓取集合。测试总数由 48 增至 49，旧用例无删改或改名。

### 3.3 本会话独立补验已勾选目标及候选确认

新增落盘用例未设置目标 selected=true。本会话在 **SQLite `:memory:` 真库** 上，使用当前 `migrate`、仓储和真实 route handler，另行验证两种已勾选目标输入；未创建源码、用例或数据库文件：

- 来源管理：先经 `POST /api/accounts` handler 给原画师建立 manual 绑定，经 selection handler 勾选目标，再经同 accounts handler 改判。
- 候选确认：同样建立原人工绑定及已勾选目标，再用弱证据建立目标候选，经 `POST /api/binding-candidates/:id/confirm` handler 确认。`binding.js:149-163` 继续复用同一 `writeBinding`。

两种输入都在改判前断言目标 pending_identity、scope=null；候选确认前亦再次核 scope=null。两条都断言账号 id 不变、`created:false`、归属转移、原 count=0、目标 count=1、目标 confirmed、scope 非空、selected 仍 true、冲突事件=1。对仓储方法的内存调用轨迹均精确为：

```text
reassignAccount(accountId, target, 'manual')
setArtistStatus(target, 'confirmed')
addFetchScope(target)
```

本会话实际输出摘要：

```text
source_management_handler:
created=false accountId=1 fromCount=0 targetCount=1
target={id:2,status:"confirmed"} selected=true
scope={artist_id:2,first_full_done:0}

candidate_confirm_handler:
created=false accountId=1 fromCount=0 targetCount=1
target={id:2,status:"confirmed"} selected=true
scope={artist_id:2,first_full_done:0}
candidate.status="confirmed"

PASS SELECTED_REASSIGN 2/2
EXIT=0
```

**判断：SRM-B01 闭合。** 目标确认和本地范围登记均真实发生，两个人工调用上下文共用修正；不以 B04 尚未执行抓取豁免当前登记责任，也不把本地范围登记当作网络抓取已运行。

## 4. 上轮三条已闭阻断的回归

| 条目 | 本会话核得的当前事实 | 阶段判断 |
|---|---|---|
| 542 / GM-009 移交 M4 | `binding.js:187-195` 仍解除账号并按剩余绑定重算身份；`binding.test.js:110-136` 的剩余 1/0、身份状态、重复解除事件数=2、原图哈希与目录清单断言原字节保留。`m1-deferred.md:59-68` 仍将归属重算、回写及端到端证据交 M4 的 `attribution/ownership.js`，并禁止 M6 将 identity 面记成整条完成 | 原阶段阻断维持闭合；本轮未实现或代验作品归属 |
| 554 / GM-168 删除空转 | `src/`、`tests/` 内 `resumeIdentification` / `identification_resumed` 均 0 命中；`m1-deferred.md:70-75` 仍把重新识别交 M5 并禁止用恒量事件作证。`binding.test.js:192-202` 保留确认前 pending/no scope、confirmArtist 后 confirmed/scope 断言 | 原阶段阻断维持闭合；并未实测来源恢复或识别失败流程 |
| 58 / G-CAND-63 与 539 / GM-003 证据落库 | `006_identity_evidence.sql:4` 证据列、`binding.js:115-123` 序列化入参、`repository.js:94-135` 写入与解析读回、`conflicts.js:20-27` 的 evidenceItems 均保留。`binding.test.js:81-90` 的完整证据回读/空数组及 `conflicts.test.js:20-24` 的 kind、完整对象、url、无证据侧断言均保留；冲突只读前后快照和事件数断言仍在 | 原证据来源缺口维持闭合；真实平台证据真实性、后续 UI 及 F13 不代验 |

GM-003 原文只有「对尚未绑定的同一画师跨平台账号，有强证据时可自动关联。」，没有「留痕」字样。证据承载同时服务 58 的客观材料要求；539 plan(2) 的措辞不倒写为 02 原文。M4/M5 接收登记不是相应功能已完成的证据。

## 5. 降标准扫描与精确增量

没有把执行席「仅改两文件」的声明当作 diff。本会话在内存中逆向还原，并自行计算全部哈希：

1. 对当前 `binding.js` 仅移除 `:92` 新注释及 `:95-96` 两条语句，把 `:91` 注释恢复为整改记录 §6.1 所载原句；其他字节不动。
2. 对当前 `binding.test.js` 仅移除 `:138-157` 的新增用例及其尾空行；其他字节不动。
3. 将清单中仅这两行换回还原所得大小/哈希，其他 39 行及格式不动。

| 内存还原对象 | 字节数 | 自算 SHA-256 | 对照 |
|---|---:|---|---|
| binding.js 改前正文 | 10,444 | `954BC7DE2F2C5B8A9FFFD23E4865A5EDCD7F44F6181419908ABE2A303D9572B0` | 精确匹配上轮一审 r2 §1.3 所记身份 |
| binding.test.js 改前正文 | 8,397 | `31AEA52F0222EB7FBFD1476AD4FA19FB69E3D3830C06F7B1B85046DDCB203CF9` | 精确匹配同一基线 |
| 改前 41 行清单 | 4,127 | `F680A3175AAAEDA4A726B138F63B26AD6418D8B9D9FA906C71810ED7C215F945` | 精确匹配上轮二审 r1 绑定的旧清单 |

实际输出为 `39_UNCHANGED_2_EXACT_CHANGES_PROVED`、`FILE_SET_EQUAL 41`。这在哈希约束下确认 **39 项字节未变，2 项改动完整等于上述增量，新增文件 0、删除文件 0**。未读取禁止 tag、旧工程或旧补丁链；还原对象只是本次 M0+M1 的紧邻送审版本，且未执行或落盘还原代码。

由此可直接确认：没有删除、改名或改宽任何旧用例/断言；旧 543、542、554、58/539 证据断言都保留；自动路径和其余绑定路径不变。三份文本候选及移交登记身份也与 r1 相同，未改验收点、未改 fill 判定、未恢复空转、未把当前缺陷转交他批、未新增业务通过门槛。实跑 skipped/todo/cancelled 均为 0。

## 6. 横向约束及三条用户裁定

| 检查 | 独立结果 |
|---|---|
| 写表职责 | 全 `src/` 搜索 SQL 与 prepare/exec/run，并核读相关文件：业务 DML 唯一位于 `identity/repository.js`，DDL 位于 001—006 迁移。`db.js:21-39` 仅迁移、事务控制及 user_version 元数据；其他域函数、routes、query 无直接业务 SQL 写表 |
| routes 只解包/校验/调用 | `identity/routes.js:39-101` 的七个动作只解包、字段/ID/存在性校验及调用域函数；PATCH 选择动作，不承载证据分级、人工优先仲裁或 SQL。HTTP 层只处理请求和响应 |
| 零外部出网 | 当前产品源码无外部 HTTP 客户端、平台请求、抓取定时器或其他出网执行。main 只建回环服务，config 固定 127.0.0.1；Web 唯一 fetch 封装为相对 /api 且无现有调用方，按钮只切本地 UI 状态。测试只访问回环；证据 URL 为未请求的数据。未以 CSP 静态存在代替该检查 |
| 绑定承载及唯一实现 | 两类人工上下文为候选处理与来源管理，均经 writeBinding；没有第二个绑定实现或平行界面。deny 的显式独立建档分支也会调用 writeBinding，它由 549 支撑并登记在候选上下文内，不能把「两处界面」误写成「仅两条可能写 account 的 HTTP 动作」 |
| 当前 UI 边界 | Web 当前只有壳和面板开关，两个实际绑定界面尚待 M5；当前无第三处绑定界面，但不据此宣称两处 UI 已全部枚举验收。来源管理/候选界面及 F13 的遗留登记保留 |

直接读取 `fill.json` notes[13] 后，逐条核查：

- **裁定一：** 绑定承载仍限定为画师列表搜索框候选确认及画师行「＋」来源管理弹窗。当前修正只在两类上下文共用的域函数，无新入口；M5 继续承担实际 UI 验证。未将裁定扩张为解绑位置排他要求。
- **裁定二：** `detectConflicts` 只读列出关联画师及客观证据，不调用 confirm/deny/archive 或改绑定；既有快照和事件数反例实跑通过。弱候选确认与账号归档路由仍分开，未以 A03 归档动作处理 A04 关联；同界面的文案及触发对象和 B08 展示仍待后续验收。
- **裁定三：** 新增动作只是本地身份状态及抓取范围登记，没有网络调用；selection 只写本地选择。当前界面无平台抓取执行链。裁定三的后台请求约束未被改宽，也不以本阶段空 UI 代替未来 C12 搜索/识别/探活实证。

## 7. 非阻断登记（仅登记，不作整改条件）

- **SRM2-N01｜用例及引注精度。** 新落盘 543 用例未含 selected=true；本报告 §3.3 已独立补验该变体及候选确认，不构成闭合缺口。`binding.test.js:192` 的 554 标题仍含“识别失败”，但实际只测确认前后状态；`m1-deferred.md:72` 的 identify.js 路径在方案 §2.5 与 §7 seq 10，非 seq 554 自身行。沿用 r1 SRM-N01 的范围限制。
- **SRM2-N02｜界面两处与 HTTP 枚举的区别。** `routes.js:2-3` 注释及 `routes.test.js:28` 标题不宜读成只有两个 HTTP 动作可能写 account；deny 显式独立建档会写绑定，属候选上下文内 549 的用户选择。当前无第三处界面，UI 枚举仍交 M5，沿用 r1 SRM-N02。
- **SRM2-N03｜证据更新边界未扩充。** 仅新建账号保存本次 evidence；改判/覆盖不刷新该列，部分列表读路径不返回 evidence。当前认可已测的新建证据写读及冲突材料承载，不宣称改判证据已更新；原件未规定这些技术更新策略，不据此新增门槛，沿用 r1 SRM-N03。
- **SRM2-N04｜补充材料与方案登记边界。** m1-deferred.md 不在 41 项清单内，本报告另自算并绑定其身份。方案 M1 的 552/societies、account 服务规则组漏列 58 等文字差异仍有登记；当前移交责任可定位，不按文档措辞补造产品代码。任何后续内容层变更仍按工程规则回一审，沿用 r1 SRM-N04。
- **SRM2-N05｜局部证据不能读成端到端。** 553 的标记/无边界列不是实际补扫范围，559 的恢复域函数不是可靠探活自动触发，72 的自动识别消费方未建，67 用例的 identity_event.detail 是来源证据代理。原画师账号数变 0 已测，本次改判未新增原画师状态重算义务。阶段局部证据保持原范围，沿用 r1 SRM-N05，不扩施工。

## 8. 本会话实跑

```text
$ npm.cmd test
ℹ tests 49
ℹ suites 0
ℹ pass 49
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1104.2796
EXIT=0

$ npm.cmd run build
✓ 82 modules transformed.
✓ built in 4.24s
EXIT=0

$ node tools/verify-batch-plan.mjs
PASS V1–V7
EXIT=0

$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条）
EXIT=0

$ node tools/verify-batch-table.mjs B03
统计：未实现 196
PASS BATCH-TABLE B03
EXIT=0
```

本机直接 `npm test` 首次命中被 PowerShell 执行策略禁止的 npm.ps1，未执行测试；随后调用同一安装的 npm.cmd 完成真实测试和构建，未改变策略。构建有 Vuetify/Sass 弃用告警，exit 为 0。三支校验器在本轮写报告前已实际通过；结构 PASS 不替代业务分支检查。

## 9. 声明

本轮唯一主动写入的审核文件为 `artifacts/B03/plan-second-review-m01-r2.md`。未整改或改写产品代码、测试、需求原件、方案、fill、规则表、ledger、tools、旧报告或其他证据；仅执行用户明确允许的测试临时目录操作与构建对 dist/web 的重建。补充探针仅用内存数据库。未 npm install、未联网，未连接生产实例或使用生产凭据，未读取禁止 tag、旧工程或旧补丁链，未启子代理。

**未做功能、性能或恢复验收；未运行 Playwright 或浏览器人工验收。本结论仅适用于 §2/附录 A 的当前候选和 M0+M1 阶段，不表示 B03 整批完成。** 后续任何候选内容层变化均须按既定规则重新审核，旧 PASS 不覆盖新字节。

## 附录 A：清单内 41 项实际身份

下列大小和 SHA-256 均取自磁盘实算，逐项等于当前清单：

| 文件 | 自算字节数 | 自算 SHA-256 |
|---|---:|---|
| `package-lock.json` | 51,869 | `DE959F742DFE8E64AC0E20C9447CE426FF077F5AB48FF643CA96F4ABBD2BC186` |
| `package.json` | 860 | `A50B8A67A181628902F545510CEFF10DF8EDEEA9669E60279A0B0A84D001B7E7` |
| `playwright.config.js` | 533 | `C0F3E9C70C1A0499980BB7DEE7FDB036EFB50AC9221DC98D0F275D81DA6818B6` |
| `src/server/artist-panel/query.js` | 1,433 | `6E3C149059C2DA1B30D6C134587A2A3D1D46DE7BE4BF9E7486213EDC9084B6C0` |
| `src/server/config.js` | 1,080 | `56C9FBB1CD34B94E2BC6D4ECF8AD8CBC1E254648AECE8BDDDC0E556A4D9CF86E` |
| `src/server/db.js` | 1,102 | `A83C03FB92A7D766B66EF8DB89FFC4E5C66047E5B6002E5AC6D774BBCAB8C0AF` |
| `src/server/db/migrations/001_identity.sql` | 777 | `D4050C9E43CE713A22F9BFDB6E9725229BD365F28E4CCF56C12C03742C70D919` |
| `src/server/db/migrations/002_attribution.sql` | 543 | `A8E88FD562899EBF3F9918AF358B34503D5C1011E975776DA456CE17061963F7` |
| `src/server/db/migrations/003_account_health.sql` | 397 | `AC3D06FEBF0E49DA1450FA22C7B483FB42DC29919AE5E80F6C47484D7E49E598` |
| `src/server/db/migrations/004_library.sql` | 446 | `5AFE19BC7B080BBCB4E83695A19293996C789CA624F32C858EE199B936816832` |
| `src/server/db/migrations/005_identity_columns.sql` | 3,448 | `B506EBCF9475286EE118B1B334387FC4A0A2838CD6EE68D138E83F60AA17F031` |
| `src/server/db/migrations/006_identity_evidence.sql` | 367 | `67B05263712B099C51A8A4FB3975691DFCDE188F48A9FBBA7EED96A10568DD8B` |
| `src/server/http.js` | 3,836 | `2DDF266F26257C37CA9AAFAB2DF5B81B62B5A1CB949FCE8ECE3C2335DF41A771` |
| `src/server/identity/binding.js` | 10,646 | `E8AF8BCC3442C99CF1F1A3B9D4E7C4A88794C693A8C050F9A2CD35A5D4A43BAA` |
| `src/server/identity/conflicts.js` | 1,576 | `59388BCD78BB9CB34EF752B9A6935D9A61F83E255CE0008E85DA3AA32A5F27C0` |
| `src/server/identity/names.js` | 4,421 | `B79345EA07FC7F84DE4C7418AA6D4E90B4629EB0CD8AFDEE14C26DBD9B7E13F0` |
| `src/server/identity/repository.js` | 9,572 | `0A2F338BEF15874C29AEE17497604F998694B77658BB6FF2D28376CFF07E275E` |
| `src/server/identity/routes.js` | 3,253 | `7C32AD1603EA04279D63F6415E2D67604F765586B34CBF3C90C0DAD42951E8C1` |
| `src/server/main.js` | 791 | `B5D1A2DA7E05E2AC0FADF5B687540372C1A20A995419F6B04BAF9FEAF6235ECB` |
| `src/web/App.vue` | 526 | `A567C4AF5699E6A529057B5802CA1F1EE96B1B09DF37EE6E4560D66B2898FD89` |
| `src/web/index.html` | 304 | `561377EA9EE5297A1A428311282D7B7C1C9A381D5CFAFD29BE47D7C8DFA1335E` |
| `src/web/main.js` | 259 | `FC951CD55AB60C1B0E782FE5FCE52F2D4CA6809BC5E21EDD97BAB38E4CEC3928` |
| `src/web/shell/AppBar.vue` | 297 | `93ED7E191EB160F367327A0E728FDF762EF9EACD85C68B0AF3ED8A927FD18F74` |
| `src/web/shell/api.js` | 677 | `7E042794387603927760C31081609D433FCB018F1A80C984A0D196445DE05DE7` |
| `src/web/shell/routes.js` | 344 | `DCA010E13BC5C88D42AC5D816D710B01F28598C73B31F01E46C493F489E518C2` |
| `src/web/shell/store.js` | 378 | `2CDBD417081DB5FAF86CC4AB5B24A873C9CFB20299221422FECF8A6320559130` |
| `src/web/shell/theme.js` | 671 | `DE44803F1182358416A3C212C209A20B16CA9387F0031160E0917834F2BC0D5D` |
| `src/web/shell/tokens.json` | 368 | `8455E8B7D542657848FE7AF05AEBDAAE460A50520E15A80C719A319910D9D409` |
| `tests/e2e/smoke.spec.js` | 520 | `DCEBD4C6B69A5FB011E8E392389F36E71AC208E284E734E2164B319635B97819` |
| `tests/integration/identity/_fixture.js` | 2,475 | `4D3E537FA1D747B4318BB5DDE5B139D703A022948F60823F95F5633BF22E0988` |
| `tests/integration/identity/binding.test.js` | 9,531 | `615D91A68D3A13FFA52849FF6B92905C590C704BFD594FE58B561812C0E9B1CC` |
| `tests/integration/identity/conflicts.test.js` | 3,013 | `0BAB014D79FB9E64930D4A6A0E3630ECD3FD461EA9181A365EE3F33B1BC8D716` |
| `tests/integration/identity/names.test.js` | 4,692 | `7C500528273B1F897DB7965C3FA53ED8301050CE14D414531F2174C1E9F80928` |
| `tests/integration/identity/repository.test.js` | 8,609 | `0C4550323FD636DD1C33BF0D2705A81B0DED1870C36C26E7220FAB5535557C7C` |
| `tests/integration/identity/routes.test.js` | 3,808 | `008CC587BEDE72E4C5886F720D174FEA95F65820FE5A8BB61246A9B7CFFF36A8` |
| `tests/integration/identity/schema-negative.test.js` | 3,694 | `E52BF6A1DC77BB6833E47790C19EADC3D6A7EB45A845CFD63480401F101E2380` |
| `tests/integration/server/db.test.js` | 2,169 | `85CDC80F9075F257F83927D6FDC96B6FAD83F658D13178C9B8F421B79B5B9622` |
| `tests/integration/server/http.test.js` | 3,521 | `ADD08FAF06F4194C89D8EDA4C7DF276784284985FFB31A5D8E922B1B6E3E8EE4` |
| `tests/unit/identity/names.test.js` | 1,078 | `08FC3BCBB74FEA88361D683B5E87E3C56A8AC0586F32D0A506D60E8BA59419A1` |
| `tests/unit/server/config.test.js` | 2,031 | `0034BD853F43F7D30CF7DBD1E831E73B5FA7FEFC9D55D051842C6B73BD846623` |
| `vite.config.js` | 219 | `23A0BE3CAE25DB50424AFE0020B85C4FEC92542A3F0740BFFF56670A6F628BB0` |

