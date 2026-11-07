# B03 M0+M1 代码一审 r2（三条阻断复检）

**结论：M01_REVIEW_PASS（FIRST_REVIEW_PASS，仅限本轮候选与下列范围）**

- 上轮（`artifacts/B03/plan-first-review-m01.md`）M01_REVIEW_FAIL 的三条阻断 **B01 / B02 / B03 全部已闭**（逐条判定见 §3）。
- 无新增阻断（R2-B01… 无）；无回归；未发现为过审而降标准（删/改断言、放宽验收点、把阻断改成建议）的痕迹。
- 本轮不重写 r1 已通过的 30 条逐条表；只核三条阻断与此前被改文件的回归。
- 本结论不含功能/性能/恢复验收，也不表示 B03 整批完成。

## 0. 席位、候选与写入

- 会话：独立只读一审，与作者、主控、二审均非同一会话；未创建子代理，未调用其他模型。派单 nonce `72cd3154-22b1-45e7-b0b2-63dddc6a907d`。
- 唯一写入：本文件。未改 `src/`、`tests/`、`ledger/`、`tools/`、`02_`、`artifacts/B03` 下的方案与账、`evidence/`；`npm run build` 按授权重建 `dist/web/`（`.gitignore` 内，未入库）。
- 作者的 `m1-remediation.txt`、`m1-test.txt` 只作线索，**不作本轮结论**；下列判定均来自本会话自己读码、自己实跑、自己算哈希。
- 未读 tag `pre-redo-2026-11-03` 与旧工程；未联网。

## 1. 候选身份（本会话自算）

### 1.1 文本候选：三份与派单逐项一致

| 文件 | 字节 | SHA-256（自算） | 相对 r1 |
|---|---:|---|---|
| `artifacts/B03/construction-plan.md` | 59,636 | `4B5601EDFC35A7298F3D19EB64971962D2EF7CB3D05AED8E42F9EC6E367A785A` | 未改 |
| `artifacts/B03/fill.json` | 193,005 | `24FF3038312EF3343472CE6AA0584DC1B50C41F05AD11245960FBDAE7A99B903` | 未改 |
| `artifacts/B03/rule-table.md` | 363,663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | 未改 |

三份文本与 r1 绑定的字节完全相同 → 验收口径、判定字段未被改动，不存在「改对照表来过审」的路径。

### 1.2 代码候选：改为清单绑定，41/41 全对

| 项 | 自算值 |
|---|---|
| `artifacts/B03/candidates/m01-tree.txt` | 4,127 B / `F680A3175AAAEDA4A726B138F63B26AD6418D8B9D9FA906C71810ED7C215F945` |
| 行数与格式 | 41 行，逐行匹配 `^(\S+) (\d+) ([0-9a-f]{64})$`，0 行畸形 |
| 字节/哈希逐项复核 | **41/41 全对**（`Get-FileHash` 逐文件重算，0 不符、0 缺失） |
| 编码 | 首字节 `70 61 63`（无 BOM）；`CR=0`、`LF=40`（41 行、末行无换行），与声明一致 |
| 文件集 | `src/` + `tests/` + 4 个根配置 = 41，与清单**完全相等**（无清单外文件、无缺失文件） |

上轮主控给的树摘要 `95A78A0F…` 口径不可复现，按任务书作废；本轮**不以它为判据**，候选只按本清单绑定。

### 1.3 相对 r1 附录 A（38 文件）的变更：仅 7 改 + 3 增，全部与三条阻断相关

| 文件 | r1 附录 A | 本轮 | 关联 |
|---|---|---|---|
| `src/server/identity/binding.js` | `7E4CA7E9…1CA45` | `954BC7DE2F2C5B8A9FFFD23E4865A5EDCD7F44F6181419908ABE2A303D9572B0` | B02 删函数；B03 evidence 落库 |
| `src/server/identity/conflicts.js` | `7C84946D…69B29` | `59388BCD78BB9CB34EF752B9A6935D9A61F83E255CE0008E85DA3AA32A5F27C0` | B03 evidenceItems |
| `src/server/identity/repository.js` | `5B9ACC40…85FA5` | `0A2F338BEF15874C29AEE17497604F998694B77658BB6FF2D28376CFF07E275E` | B03 证据列写读 |
| `tests/integration/identity/_fixture.js` | `B8C9E743…8B01C` | `4D3E537FA1D747B4318BB5DDE5B139D703A022948F60823F95F5633BF22E0988` | B03 夹具证据经 writeBinding |
| `tests/integration/identity/binding.test.js` | `54CE0F89…A7EA` | `31AEA52F0222EB7FBFD1476AD4FA19FB69E3D3830C06F7B1B85046DDCB203CF9` | B01/B02 用例收窄 + 539 回读用例 |
| `tests/integration/identity/conflicts.test.js` | `9BCA62A3…179DF` | `0BAB014D79FB9E64930D4A6A0E3630ECD3FD461EA9181A365EE3F33B1BC8D716` | B03 证据断言 |
| `tests/integration/server/db.test.js` | `0A2F6DE2…4BF34` | `85CDC80F9075F257F83927D6FDC96B6FAD83F658D13178C9B8F421B79B5B9622` | **006 迁移的连带**：`user_version` 5→6（`db.test.js:47,48,61,63`） |

新增 3 个（清单新增，非本轮新建）：`src/server/db/migrations/006_identity_evidence.sql`（367 B）、`package-lock.json`（51,869 B）、`playwright.config.js`（533 B）。
其余 31 个文件与 r1 附录 A 逐字相同；0 个被删除。**未见无关文件变更**（`db.test.js` 只改版本断言，属 006 的直接后果，不构成无关变更）。

## 2. 复检方法

每条阻断走同一条链：02 原文（`ledger/rules.jsonl` 的 `record.rule`，与 `02_现行规则原件_已修正/` 逐条对读）→ 方案落点（`construction-plan.md` §4/§7/§8）→ 实现 `文件:行` → 用例名与断言体 → 实跑。
另加：清单逐文件字节/哈希复核（§1.2）、变更面比对（§1.3）、写盘级证据探针（§3.3）、禁用面横向核查（§4）。

## 3. 三条阻断逐条判定

### 3.1 B01 / seq 542：**已闭**

原文（GM-009）：「错误的人工跨平台画师绑定解除后，将该画师的身份**及归属**恢复正确，不破坏原始图片文件。」

| 核点 | 结论 | 证据 |
|---|---|---|
| 登记是否覆盖「身份及归属」 | 是 | `evidence/m1-deferred.md:57-68` 逐字引用原文，明写本批只落 identity 面、「归属」指作品归属、重算与展示在 M4 的 `attribution/ownership.js`（与 552 同落点）、本批不建 attribution 域 |
| 是否明确 M6 不得记端到端 | 是 | 同节 `:67-68`：「**542 不得记成端到端完成**，`ev` 只登记 identity 面」 |
| 用例名是否不再宽于实现 | 是 | `binding.test.js:110` 与 r1 要求逐字相同：「542 解除后按剩余绑定重算画师身份状态，原始图片文件不动（作品归属重算移交 M4）」；实现 `binding.js:184-192` 只删行 + 按剩余数改 `status`，名称已不主张归属重算 |
| 三条原有断言是否仍在体内 | 是（全在） | 身份重算：`:124-129`（剩 1 → `confirmed`；剩 0 → `pending_identity`）；文件哈希与目录不变：`:134-135`（`hash()===hashBefore`、`readdirSync` 只剩 `image.jpg`）；重复解除不产生重复记录：`:131-133`（`repeat.removed===false`、`binding_removed` 事件数仍为 2） |

判据：r1 给出的收口路径 (b) 被完整执行——登记 + 收窄证据名 + M6 禁端到端，三者缺一不可，现三者齐备。**已闭，无最小整改项。**

### 3.2 B02 / seq 554：**已闭**

原文（GM-168）：「待识别画师来源网站恢复时**可继续识别平台身份**，确认后再启用抓取。」

| 核点 | 结论 | 证据 |
|---|---|---|
| 死代码与事件是否删除 | 是 | `src/`、`tests/` 内 `resumeIdentification`、`identification_resumed` **0 命中**；`binding.js` 现有 222 行，无该函数；`binding.test.js` 无该 import。仅 `evidence/m1-deferred.md:74` 与历史整改文本以「已删除」口径提及，属说明文字，非实现残留 |
| 3 条被删断言是否「依赖该函数」 | 是，正当 | 被删的是 `resumed.artist.status`、`resumed.fetchScope`、`identification_resumed` 事件数——三者断言对象均为被删函数/事件，函数不存在后不可保留 |
| 「确认前不放开抓取」是否被误删 | 否，仍在 | `binding.test.js:176-177`：`status==='pending_identity'`、`getFetchScope()===null`；`:179-181` 仅在 `confirmArtist` 后才有 scope |
| 「识别失败保持待识别」是否被误删 | 否，仍在 | 同上 `:176`（保持 `pending_identity`）；名称已标注「识别流程移交 M5」，不再主张本批做了识别 |
| 用例名 | 符合要求 | `:172` 与任务书逐字相同：「554 来源恢复后未确认前不放开抓取，识别失败保持待识别（识别流程移交 M5）」 |
| 移交落点与方案一致性 | 一致（`identity/identify.js`） | 方案模块表 `construction-plan.md:118` 明确 `src/server/identity/identify.js`；§7 的 seq 10 行（`:376`）亦指该文件；**`platform/identify.js` 在方案中不存在**。故派单文字里的 `platform/identify.js` 与方案不符，实现侧写 `identity/identify.js` 是对的。唯一瑕疵：`m1-deferred.md:72` 写作「方案 §7 的 `identify.js`」，而 §7 的 554 自身行（`:513`）落点是 `repository.js`，identify.js 在 §2.5/§7(seq 10) —— 引注不精确，见 R2-N01 |

**已闭。** 无最小整改项（R2-N01 属记录层措辞，不改变判定）。

### 3.3 B03 / seq 58 + 539：**已闭**

原文 58（G-CAND-63）：「…只读身份冲突提醒，**显示两个或更多关联画师及客观归属证据**，留待人工核对…」
原文 539（GM-003）：「对尚未绑定的同一画师跨平台账号，有强证据时可自动关联。」

| 核点 | 结论 | 证据 |
|---|---|---|
| 证据是否真随账号行持久化 | 是（写盘级） | 迁移 `006_identity_evidence.sql:4` 加列 `binding_evidence TEXT NOT NULL DEFAULT '[]'`；`binding.js:112-120` 经唯一写路径把入参 `JSON.stringify(evidence)` 交给 `repo.addAccount`；`repository.js:94-112` 写入该列，`:114-122`/`:130-136` 读取时 `JSON.parse` 还原。**本会话另做独立探针**（临时库，非测试代码）：写入后直接 `SELECT binding_evidence` 得到 `text` 类型的 `[{"kind":"homepage_link","url":"https://x.test/u"}]`，`getAccount` 读回为数组；无证据行落库为 `[]`。证明不是返回物里拼的 |
| 无证据时是否空数组不编造 | 是 | 列默认 `'[]'`；`writeBinding` 默认 `evidence=[]`；用例 `binding.test.js:87-89`（人工无证据 → `[]`）、`conflicts.test.js:24`（冲突两侧恰有 1 侧为空数组） |
| manual 与 auto 两路是否都落 | 是 | auto：`autoAssociate→writeBinding(origin:'auto')→addAccount`（`binding.test.js:81-85` 读回强证据）；manual：`writeBinding(origin:'manual')` 同样经 `:112`（`_fixture.js:46-52` 的强证据行即 manual，`conflicts.test.js:20-23` 读回） |
| `CONFLICT_EVIDENCE` 是否经 `writeBinding` 写入 | 是 | `_fixture.js:26-28` `seedBinding` = `writeBinding`；`:46-52` 首绑定经它写入并携带 `CONFLICT_EVIDENCE`。冲突形态里的第二行仍走 `repo.addAccount`（`:53-59`），那是「导入态/历史数据」唯一例外（r1 N06 已登记），且该行**不带证据**，正被用来断言「空数组不编造」 |
| 58 用例是否断言强证据条目及内容指向来源 | 是 | `conflicts.test.js:20-23`：从 `evidenceItems` 中筛 `kind==='homepage_link'`，条数恰为 1，`deepEqual(CONFLICT_EVIDENCE)`，并断言 `url==='https://p.example.test/u-1'` |
| 539 是否新增「可读回证据」用例 | 是 | `binding.test.js:81-90`「539 强证据自动落库后可按账号读回当时的证据」 |
| 是否引入 02 未要求的字段语义 | 否（列由 58 支撑；列名/载体是实现选择） | 58 原文要求显示「客观归属证据」，必须有可追溯载体；方案 §4 `:222` 明写「非键列在实现时由具体 seq 推出」。539 的「留痕」是方案 plan(2) 的要求，现由账号行证据支撑，不再只有 `identity_event.detail='strong_evidence'` 常量（`binding.js:126` 仍留事件，但已非唯一痕迹）。**缺口**：方案 §4 的 `account` 行（`:228`）服务规则组未列 58，属方案文字漏列，见 R2-N04 |

**已闭。** 无最小整改项。

## 4. 横向核查

| 项 | 结论 | 依据 |
|---|---|---|
| A. 回归 | 未改坏 | 全量 48 用例全绿（§6）。改动的测试文件只发生三处：删 1 行 import（`resumeIdentification`）、插入 10 行 539 回读用例、554 用例体重写 + 542 用例名；行号位移与这三处逐一对齐（537/538/539 各 −1 行，540/542/548/549/554 各 +10 行，542 块长度不变 28 行）。`repository.test.js` 字节未变，故 545/547/551/557/559 断言体原样 |
| A2. 抽 6 条回 02 重对 | 符 | 537「人工优先」↔`binding.test.js:22-47`；538「不得拆/覆盖/改，仅用户可改」↔`:49-61`；545「首次收录登记全量」↔`repository.test.js:45-53`（执行面 B04 已登记）；547「保留待识别、不直接抓取」↔`:70-83`；549「由用户决定是否独立建档」↔`binding.test.js:154-170`；559「恢复即取消归档、回原画师、不重建身份」↔`repository.test.js:163-176`。六条与原文同向，无写宽 |
| B1. 写语句位置 | 未违反 | `src/` 内 `INSERT INTO`/`UPDATE`/`DELETE FROM` 全部命中 `identity/repository.js`（13/23/47/59/69/71/77/103/146/147/151/154/168/171/177/196/215/220）与迁移 DDL；`binding.js`/`names.js`/`routes.js`/`conflicts.js`/`query.js` 无 SQL |
| B2. routes 职责 | 未违反 | `routes.js` 仍 7 个端点（`routes.test.js` 固化通过），只做 `requireFields/requireId/requireAccount` 与域函数调用；无阈值、无仲裁、无写表 |
| B3. 零出网 | 未违反 | `src/` 仅 `main.js` 建 `node:http` 服务、`web/shell/api.js:5` 请求同源 `/api`；无 http(s) 客户端、无 axios、无定时抓取 |
| B4. 绑定入口两处 | 未违反 | 写绑定的端点仍只有 `POST /api/accounts`（入口②）与 `POST /api/binding-candidates/:id/confirm`（入口①）；`PATCH/DELETE /accounts/:id` 是入口②内编辑/解绑；无新端点 |
| C. 实跑 | 见 §6 | 全绿 |
| D. 是否降标准 | 未发现 | 三份文本哈希未变（口径未动）；三条阻断均为**实现补齐/删除空转**，不是把阻断改建议；542 用例名收窄而非删断言；554 只删了失去断言对象的 3 条；58 只增断言；无 `skip/todo`（`npm test` 报 `skipped 0 / todo 0`） |

## 5. 新发现阻断与建议

**新发现阻断：无（R2-B01…R2-B0n 不适用）。**

建议（仅登记，不构成本轮阻断）：

- **R2-N01**：`evidence/m1-deferred.md:72` 写「方案 §7 的 `src/server/identity/identify.js`」。§7 的 554 行（`construction-plan.md:513`）落点是 `repository.js`；`identify.js` 出现在 §2.5 模块表（`:118`）与 §7 的 seq 10 行（`:376`）。路径本身与方案一致，仅引注不精确，建议改为「方案 §2.5 模块表（:118）/§7 seq 10（:376）」。
- **R2-N02**：`repository.js` 的 `addAccount` 现接收**已序列化**的 `bindingEvidence` 字符串，而同层 `addCandidate` 接收数组并内部 `JSON.stringify`；同类字段两种边界，后续调用方易传数组得到 `"[object Object]"`。建议 `addAccount` 也收数组、内部序列化，或注释显式声明「只收字符串」。
- **R2-N03**：证据只在「新建账号行」时写入。`writeBinding` 的人工改判（`:93` 改 `artist_id`）与人工覆盖自动行（`:105`）都不更新证据，调用方若同时传 `evidence` 会被静默丢弃。是否保留旧证据、是否随改判刷新，02 未规定；建议明确取舍并在证据里写明。
- **R2-N04**：方案 §4 的 `account` 行（`:228`）服务规则组为「484—489、551、556—561」，未列 58；新增 `binding_evidence` 列的 seq 依据（58）在 §4 表里看不见。M6 回填时建议在 §4 该行补 58，避免列的存在无可见出处（属内容层，须回一审）。
- **R2-N05**：554 用例断言的是「新建画师默认 `pending_identity` 且无抓取集合」这一**状态不变量**，并未真的跑一次识别失败；名称已用括号限定「识别流程移交 M5」，建议证据文本里也写明「状态不变量，非失败路径实测」，避免 M6 读成端到端。
- **R2-N06**：`getAccount` 返回已解析的 `bindingEvidence`，而 `listAccounts`/`listAccountsByPlatformUid`/`resolveBinding` 返回的行**不含**该字段；同一个 `account` 对象形状随读路径变化。M5 若用 `resolveBinding` 做展示会拿不到证据，建议统一或在类型/注释上固定。
- **R2-N07（迁移面）**：未验证「已在 v5 且有数据」的库升级到 v6 的情形（`ALTER TABLE … NOT NULL DEFAULT '[]'` 理论上对存量行安全）。方案 §4 `:250` 允许开发期删库重建、交付后不做回滚脚本，故不阻断；建议在 B03 证据里补一句「升级路径按删库重建处理」。
- **R2-N08（沿用 r1 未闭项）**：r1 的 N01（方案 §8 的 33 条/societies）、N03（546 入口面）、N04（67 字段选错）、N05（553 代理断言）、N06（夹具唯一例外未在 §9.1 登记）、N07（`unbindAccount` 置回 `pending_identity` 未标 `[选择]`）、N08（`registerArtist` 固定 `confirmed`）、N09（归档期抓取过滤）、N10（否定型按列名枚举）、N11（DELETE 404 口径）、N12（`m1-precheck.md` 失真行）、N13（树摘要口径）本轮均未处理；其中 N02 的 554 部分已随 §7 登记，**559 未登记**仍未闭。均不构成本轮阻断。

## 6. 实跑（本会话，末行）

```
$ npm test
ℹ tests 48
ℹ pass 48
ℹ fail 0
ℹ skipped 0
ℹ todo 0
EXIT=0

$ npm run build
✓ built in 9.28s
EXIT=0
# sass 弃用告警走 stderr，不影响退出码

$ node tools/verify-batch-plan.mjs
PASS V1–V7

$ node tools/verify-schedule.mjs
PASS S1 … PASS S5
PASS SCHEDULE（55 项 / 1120 条）

$ node tools/verify-batch-table.mjs B03
统计：未实现 196
PASS BATCH-TABLE B03
```

用例数 47→48 的来源已核：新增 `binding.test.js:81` 的「539 强证据自动落库后可按账号读回当时的证据」恰好 +1，无其它增删。

## 7. 未核验项与限制

- 未做功能/性能/恢复验收；未跑 Playwright（`test:e2e`）、未起服务、未开浏览器；`tests/e2e/smoke.spec.js` 仅静态存在，未执行。
- 只复审 M0 基座与 M1；M2—M6 未逐条核，`fill.json` 196 条「未实现」按规矩不计缺陷。
- 候选清单不含 `tools/`、`ledger/`、`artifacts/`，其字节未绑定；本轮只按清单的 41 个文件判代码。
- 方案 §2—§6、§9—§15 只复核与 542/554/58/539 相关的行（§2.5、§4、§7、§8），其余段落未重开。
- 542 的「归属」仍按方案 plan(1) 的「作品归属」读；若主控另有书面裁定（仅指账号归属），B01 的登记口径须随之改，但本轮判定不依赖该假设（登记已按作品归属落）。

## 8. 声明

本报告为只读一审复检，唯一写入 `artifacts/B03/plan-first-review-m01-r2.md`；未修改候选、`src/`、`tests/`、`ledger/`、`tools/`、`02_`、`evidence/`，未改方案与账。未联网、未 `npm install`、未读 tag `pre-redo-2026-11-03` 与旧工程。所有「规则是什么」的表述均回 `02_现行规则原件_已修正/`（经 `ledger/rules.jsonl` 逐字取原文）。
**本报告不含功能验收与性能验收，不表示 B03 整批完成**；结论只适用于 §1 的三份文本与 41 文件清单，候选字节再变即失效。最终交付 PASS 权在二审。
