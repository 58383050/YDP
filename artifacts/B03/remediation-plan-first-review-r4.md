# B03 整改方案 r3 一审报告（第 4 轮）

- 审核对象：`artifacts/B03/remediation-plan-r3.md`（主，本轮修订版）、`artifacts/B03/construction-plan.md`（本轮未改，复核）、`artifacts/B03/fill.json`（本轮未改，复核）。
- 审核方式：独立只读一审，与方案作者不同会话（前三轮一审亦为本席）；未创建子代理；未修改 `src/`、`tests/`、`ledger/`、`artifacts/` 任何已有文件；未运行 `npm install`；未访问 `.data/`；未读旧工程、旧补丁链、tag `pre-redo-2026-11-03`；唯一写入为本报告。环境未暴露会话 UUID，不伪造会话 ID，以本文件与下述哈希绑定本轮审核。
- 本轮重点：对二审 r1 报告（`remediation-plan-second-review-r1.md`，35,395 B / SHA256 `5934654785ACEE5005F1EF7EF44D176709063A4E3CB5DA196EF4B841140BEC48`，实测与在案一致）的 S01—S11 + B1/B2 十三项逐条独立取证验收——不看作者自述，一律以现行字节、现行代码与亲手运行的命令为准；并对本席上轮 PASS 时确认的 20 项做回归抽查。
- 判据：`AGENTS.md` 顶部五项最高要求（五项并列缺一不可）；用户裁定四/五/六/七（以 `fill.json` notes[16]/[17] 登记文字为口径）。

## 一、三份对象字节与哈希重算结果

| 文件 | 重算字节 | 重算 SHA256 | 任务给定 | 结论 |
|---|---:|---|---|---|
| remediation-plan-r3.md | 106,207 | CA9EBC6276137C8FB03012EC0E8808E2549E77AB8C1DFC4E60F67DFBF323BB22 | 一致 | 未触发 BLOCKED；行数实测 855（LF 计 855），与任务一致 |
| construction-plan.md | 59,964 | F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD | 一致 | 本轮确未改（与 r2/r3 两轮在案值相同） |
| fill.json | 194,675 | 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB | 一致 | 本轮确未改（与 r2/r3 两轮在案值相同） |

附带复核：二审报告 35,395 B / `59346547…BEC48` 一致；本席 r3 报告 16,489 B / `19621242…0E72` 一致；r2 报告 22,610 B / `FC815C0D…AA26` 一致；Q 报告 30,057 B / `A8D1A4A9…C06` 一致。

## 二、总裁定：FAIL（仅 1 项必改）

- 一审机器判定：**FIRST_REVIEW_FAIL**
- 候选绑定：`artifacts/B03/remediation-plan-r3.md`，106,207 B / SHA256 `CA9EBC6276137C8FB03012EC0E8808E2549E77AB8C1DFC4E60F67DFBF323BB22` / 855 行。

二审 S01—S11 + B1/B2 十三项中，十二项经独立取证判定**已修**：S02/S03 的断言真实可执行、S04 三条组命令亲跑与声称逐字一致（8/8、41/41、5/5，exit=0）、S05/S06/S07/S08/S09/S10/S11 与 B1/B2 全部按二审最小修法收口且与现码实测吻合。S01 的核心边界（路由不读 `body.origin`、服务端指定 `manual`、反例断言）也已修，**但路由透传白名单较现 `routes.js` 实际 body 字段多出一项 `evidence`**——无 `[选择]` 标注、无规则引用、全 `src/tests` 无任何调用方发送该字段，按本轮验收口径「多一个少一个都算错」判**部分修**，构成判据 4 违例（N10）。另登记 N09（G 组命令遗漏两个新增测试文件，非阻断）。两者修法均为一行级方案文字改动，不触任何判定字段与既有断言。

## 三、五项最高要求逐条表态表

| # | 判据 | 结论 | 独立依据 |
|---:|---|---|---|
| 1 | 功能完整 | 成立（N09 例外登记） | S03 旧断言全文 0 残留（实测 grep：`改判后…0 条`/`改判解除`/`1 条→改判` 均无命中），新断言与 UNIQUE 约束（r3:486）和冲突阈值 `COUNT(DISTINCT artist_id) > 1`（r3:583）一致且可执行——`listAccountsByPlatformUid` 带 `ORDER BY id`（repository.js 实测），合成夹具下改判撞 UNIQUE 路径可达；S02 的零残留断言可观察（r3:659 ②）；G2/G3/G4 亲跑全绿（§八）；§9.3 亲跑 32 seq / 50 用例吻合。N09：transaction.test.js / import-graph.test.js 不在任何组命令中、首跑推迟至 G5 `npm test`，属验证时序缺口，非覆盖缺失（G5 收口仍在 PASS 定义内） |
| 2 | 模块化 | 成立 | S02 落回名称领域职责（r3:341、655、659）：`renamePlatformAccount` 复合写入在名称域内部包 `repo.transaction`，**真复用** §6.1 同一 `withTransaction`（非第二套实现），HTTP 嵌套由 SAVEPOINT 吸收；import 图三处一致（r3:45、346、714）且 S07 修后自证命令 PowerShell 可解析 |
| 3 | 禁补丁套补丁 | 成立 | S03 的修法是「按真实结果写断言」（撞 UNIQUE 回滚 / 仍 1 条 / 人工解绑才解除），未新增自动合并、缓存或兼容层；S06 的修法是完整一致备份（三件 + 副本校验），未新增校验层；S08 修后 `DELETE FROM artist\b` 锚定不误伤合法语句（实测 src 0 命中） |
| 4 | 禁给不存在的东西加判定校验 | **不成立（N10）** | r3:324 路由透传白名单 `{artistId, platform, accountUid, displayName, evidence}` 五项；现 `routes.js:62-72` 实际只读 body 四项（artistId/platform/accountUid/displayName），`body.evidence` 不读、全 `tests/` 无任何用例经该路由发送 evidence（routes.test.js:51-53、82 的 body 均无）；rule-table 58/537—540 不要求人工入口接受用户证据（强/弱证据分流属 539 自动路径与 548 候选）；未标 `[选择]`。实现了白名单就给 `POST /api/accounts` 加了无调用方的输入面 |
| 5 | 良好修改空间 | 成立 | B1 分组契约四处一致（r3:100、266、583、709）：仓储返回分好组的 `{platform, accountUid, members}`，`conflicts.js` 只组装不重算键，改判定/分组键只动 `repository.js` 一个产品文件；B2 不把未建 UI 文件计入已有半径（r3:106、424）；S05 修后结构测量 (i) 同步点确为 2（`routes.js` + `routes.test.js`），`binding.js:68` 注释改写后不再承载入口集合（r3:104），无第三处同步点 |

## 四、S01—S11 + B1/B2 验收表

| 项 | 作者自述 | 独立证据（行号/命令输出） | 判定 |
|---|---|---|---|
| S01 | r3:324：保留「人工端点由服务端指定 `origin:'manual'`」，路由不读 `body.origin`、不透传整包；r3:326 反例断言；r3:327 自证 | 现 `routes.js:62-72` 实测：读 body 四字段、`origin:'manual'` 服务端指定（:69）、`body.origin|body??.origin` 0 命中（实测）；反例断言「POST 传 `origin:'auto'` 仍落 `manual` 且画师 `confirmed`」（r3:326、713）与现行为一致、可执行、施工前后均真。**但** r3:324 白名单写五项含 `evidence`；现 routes.js 实际 body 字段恰四项、不含 evidence；tests 无该路由发 evidence 的调用方；rule-table 无人工入口收证据要求；无 `[选择]` | **部分修**（N10） |
| S02 | r3:341：`renamePlatformAccount` 复合写入在名称领域内部整体包 `repo.transaction`，复用 §6.1 同一 `withTransaction`，HTTP 嵌套经 SAVEPOINT；r3:655 §6.2 补行；r3:659 §6.3 补直接领域调用断言 | 三处齐备且落点正确——修在名称领域职责内，不是 HTTP 外包装替代；§6.3 ② 断言可观察：`display_name` 仍旧名、`artist_name` 无本次新增 `former`/`platform` 行、`listEvents().length === 0`；transaction.test.js 登记于 §9.2 R06 行（r3:704）；未新增第二套事务实现（r3:341 明写不另写） | 已修 |
| S03 | r3:293、596 边界声明「不声称产品写入会产生冲突、不声称改判会解除冲突」；r3:710、719 三组新断言 | 旧断言全文 0 命中（实测 grep，含「改判解除」「1 条→改判」「改判后…0 条」）；新断言与约束一致：UNIQUE(artist_id, platform, account_uid)（r3:486）→ 撞 UNIQUE 回滚原行不动；阈值 DISTINCT artist_id>1 → 第三画师仍 1 条；人工解绑删行 → 0 条；`listAccountsByPlatformUid` 带 `ORDER BY id`（repository.js 实测），夹具 seedBinding 先建 → manual 行为第一画师行 → reassign 路径可达、撞 UNIQUE 成立；不新增自动合并（r3:446、596） | 已修 |
| S04 | r3:751-753 显式文件列表；r3:785-799 声称亲跑实测 | 本席亲跑（输出见 §八）：G2 `tests 8 / pass 8 / fail 0 / exit=0`、G3 `tests 41 / pass 41 / fail 0 / exit=0`、G4 `tests 5 / pass 5 / fail 0 / exit=0`，与声称逐字一致；命令为显式文件列表，Node 24 可执行；G1 的两文件经 G2/G3 命令实际装载验证存在 | 已修 |
| S05 | r3:104：施工时把 `binding.js:68` 注释改写为只描述「唯一绑定写入路径」写入职责、不列界面入口集合；r3:428/R18 第 2 条：schema-negative 不再钉端点身份，改快照/事件计数 | 现 `binding.js:68` 确列「入口①候选确认、入口②来源管理弹窗」（实测）；现 `schema-negative.test.js:65` 确钉 `POST /api/accounts`（实测）；R18 修法删全部路径常量、自证 `rg "/api/" schema-negative.test.js → 0`（r3:432）、端点存在性归 routes.test.js 单独负责；§1.2.2(i) 同步点 = 2 成立 | 已修 |
| S06 | r3:756-783：停写 → 主库+`-wal`+`-shm` 三件一并复制（逐件字节/SHA256）→ 只对副本做 `integrity_check`/`user_version` → 确认后才删原件与 WAL/SHM；checkpoint 替代路线 | 覆盖三件（r3:765 `$parts` 三项、存在才复制）；先备份后删（①→②→③ 顺序明确，r3:775「仅当 ① 逐件哈希齐备、② 确认 ok/4 之后，才删除」）；checkpoint 路线顺序清楚：先 `PRAGMA wal_checkpoint(TRUNCATE)` 落主库再复制再验证再删（r3:780）；「不以库为空为由跳过 WAL/SHM 备份」（r3:783）；恢复步骤在案（r3:782）。现场 `.data` 状态本轮未访问，维持如实登记 | 已修 |
| S07 | r3:346：import 图自证改显式路径列表，注明不用 `{a,b}.js` 花括号展开 | 全文 grep 无花括号展开残留（实测唯一命中 346 行为正则字符类 `(account|artist|name)`，非文件展开）；命令为 PowerShell 可接受的逐路径写法；命令引用的 `errors.js`/`account-guard.js` 为施工后产物，预期属整改后状态 | 已修 |
| S08 | r3:178：R05 编解码检查限 `src/server/identity`、明写 config/http 豁免；r3:231：`DELETE FROM artist\b|deleteArtist` 锚定；r3:666：§7 同口径 | 实测 `DELETE FROM artist\b|deleteArtist` 在 src **0 命中**（现 repository.js:177 的 `DELETE FROM artist_selection` 不被 `\b` 误伤）；R05 自证范围与 config.js/http.js 的必要 JSON 编解码不冲突（豁免明文在案） | 已修 |
| S09 | r3:371：R14 自证允许 `_fixture.js` 的 bindingSnapshot 定义 + `conflicts.test.js` import 行与 4 个调用行（:40/44/59/61） | 实测 `conflicts.test.js` 的 `bindingSnapshot(repo)` 调用恰在 40/44/59/61 四行；产品域 `conflicts.js` 现导出 bindingSnapshot（conflicts.test.js:4 import 实测），迁入夹具后允许命中清单完整、无遗漏消费者 | 已修 |
| S10 | r3:153：「至少 5 行 / 2 文件」+「不以固定行数作通过条件」+ 整改前实测 13 行 / 3 文件 | 实测现值 **13 行 / 3 文件**（005:4、binding.js:1、repository.js:8），与声称逐字一致；整改后构成（001 列定义/CHECK/scope 注释 3 行 + repository.js ACCOUNT_FIELDS/setAccountFirstFullDone/UPDATE 3 行 ≥ 5、2 文件）成立 | 已修 |
| S11 | r3:3：文件数改 37，并说明 41 的构成（4 份根目录工程配置不计） | 实测 src=25 + tests=12 = **37** | 已修 |
| B1 | r3:100 分组契约、r3:266 返回形状、r3:583 §5.1、r3:709 双键断言 | 四处一致：仓储返回按 `(platform, account_uid)` 分好组的 `{platform, accountUid, members}`，组内按 artist_id 排序；`conflicts.js` 只逐组组装、不重算键不分桶；判定（键+有效集+阈值）与分组边界只在此一处；双键同时存在返回 2 条、各带 members（§9.2 R11a 行）；有效集共用 `EFFECTIVE_ACCOUNT` 常量（r3:266、271） | 已修 |
| B2 | r3:106：两界面文件本批未建，人工入口枚举仅以 HTTP 端点 + 裁定一为据，不把未建文件当现有事实；r3:424 同口径 | R18 第 1 条明写「本批仅指这两个 HTTP 端点；对应界面文件本批未建，见 B2」；完整 UI 半径留后续方案，不计入本批已有代码半径；结构测量 (i) 局部 BLOCKED 收口成立 | 已修 |

## 五、上轮 20 项「已修」回归抽查表（12 项，含全部点名项）

| P | 本轮抽查证据 | 结果 |
|---|---|---|
| P01 | r3:424-427：入口集合限定两端点、deny 负向断言（只绑新建画师且 ≠ candidate.artist_id）、`/identify` 单列自动路径；§1.2.2(i) 保持中性动作（r3:96） | 保持已修 |
| P02 | R04 整项（r3:158-168）：不建表、删 4 成员、冲突派生自 account 行、自证 0 命中设计 | 保持已修 |
| P03 | r3:443-449 双夹具拆分 + r3:608-610 §5.3：真实样本同平台同名不同 UID→0 条、合成夹具注明「合成，不是用户样本」 | 保持已修 |
| P04 | r3:211-234 rebalanceArtist 按原状态分支；§9.2 R08 行（r3:706）含「自动绑定+待识别+解绑一个账号后仍待识别」 | 保持已修 |
| P05 | §1.2 五条可套用规则（r3:50-61）+ 全项重算表（r3:65-90）；R03 计 4 在 N01 修复后未回退 | 保持已修 |
| P12 | r3:410-413、676：不写「同集合」断言，两侧各按 02 字段范围断言，判据回 rule-lookup C1 | 保持已修 |
| P13 | r3:119：`Q04→R01+R02+R03`、`Q12→R14+R03`、`Q02→R13a+R13b` | 保持已修 |
| P16 | r3:428、692、718：schema-negative 改快照/事件计数；本轮 S05 收口进一步落实（删全部路径常量） | 保持已修 |
| P17 | r3:293、596：边界声明保留；触发点表与自证一致 | 保持已修 |
| P20 | r3:678：seq 66 明确不在本轮范围，落点归 construction-plan §4 第 10 行 | 保持已修 |
| P21 | r3:34 + r3:852-853：construction-plan 行文同步列待主控项；该文件本轮未改（哈希一致） | 保持已修 |
| 裁定七段落 | r3:228（restoreAccount 三步）、572（§4.2 表）、577（恢复的读法）、653（§6.2 行）、836（S14）；口径三处一致且与 notes[17] 同口径 | 保持已修 |

## 六、新发现问题表

| 编号 | 位置 | 证据（≤3 行） | 违反判据 | 最小修法 |
|---|---|---|---|---|
| N10（必改） | r3:324 | 白名单写 `{artistId, platform, accountUid, displayName, evidence}`；现 routes.js:62-68 实际只读前四项，`origin:'manual'` 为服务端指定；全 tests 无该路由发送 evidence 的用例 | 4（无调用方输入面）；AGENTS.md §4.4 未标 `[选择]` | 从路由透传白名单删去 `evidence` 一项；`writeBinding` 内部 `evidence` 参数保留（候选确认/否认/自动路径不受影响），POST 手工绑定维持现行为（binding_evidence 落默认 `'[]'`） |
| N09（非阻断） | r3:751-753 组命令 对照 r3:704/714 | transaction.test.js（R06 落 G2）、import-graph.test.js（R13b 落 G4）均不在任何组命令中；两文件首跑推迟到 G5 `npm test` | §10.1「每组只含本组已完成且已改写的测试」自洽性（验证时序，非覆盖缺失） | 两文件在 G4 组末均可通过（写绑定事务包裹 G3 已完成、R13b 同组完成），列入 G4 命令；或在组表注明首跑点 |

记录级备注（不计问题，沿用二审对同类口径的处理）：修订对照表 P 行的 L 行号（如 P01 的 L0410/L0417）仍为上轮 820 行版编号，本轮 +35 行后整体漂移，按节名均可定位正文。

## 七、裁定四 / 五 / 六 / 七落地表（本轮复核）

| 裁定 | fill.json 登记（实测） | 方案落点 | 结论 |
|---|---|---|---|
| 四（冲突来源含本地存量/导入灌入） | notes[16] 第 4 条在案（实测解析，notes 共 18 项） | r3:443-449（合成夹具第二条经 `repo.addAccount` 直写代表存量形态）、608-610 | 落地 |
| 五（写入完成即判定、不做打开详情检测） | notes[16] 第 5 条在案 | r3:585-597 五触发点随响应返回；§5.2 明写 `listArtistPanel` 不 import conflicts.js、B08 只消费 GET；恢复不单列 [选择] S13 | 落地 |
| 六（归零保留画师回待识别、两态分开、三出口同一规则） | notes[16] 第 6 条在案 | r3:211-234、551-577：归零置 pending_identity + removeFetchScope、不删画师行（`DELETE FROM artist\b` 实测 0 命中）；§4.1 两值域 CHECK 互斥（r3:537-549） | 落地 |
| 七（恢复按有效账号数重算；561 口径） | notes[17] 在案，实测含 `status <> 'archived'` | r3:228、572、577、653：restoreAccount 走同一 `rebalanceArtist(..., { restored: true })`；>0 经 `afterBind(confirm:true)` 回 confirmed 并入集合，仍 0 保持待识别；561 账号级 `setAccountFirstFullDone(id, 0)` 保留 | 落地 |

**restored 分支与 scope 不重复的专项复核（保持前两轮结论）**：confirm 差异收敛在单一函数的单一参数上，非两份实现；scope 不重复由 `addFetchScope` 的 `INSERT OR IGNORE`（r2 轮实测 repository.js:159，本轮代码未变）与 §9.2「再恢复一次不重复加 scope（仍 1 行）」断言（r3:707）共同保证；「有效账号数」唯一由 `countEffectiveAccounts` 与 `listConflictRows` 共用 `EFFECTIVE_ACCOUNT` 常量给出（r3:266、271）。

## 八、G2/G3/G4 与 §9.3 实测输出（本席亲跑，Node 24，工程根）

```text
# §9.3 两条 PowerShell 命令（r3:731-737 原样）
=== seq set ===
11 12 537 538 539 540 541 542 543 544 545 546 547 548 549 550 551 553
554 555 556 557 558 559 56 561 562 563 564 58 67 72        （32 个）
=== count ===
50
# 与 r3:726 基线（32 seq / 50 用例）一致

# G2（r3:789 命令）
node --test tests/integration/server/db.test.js tests/integration/server/http.test.js tests/unit/server/config.test.js
ℹ tests 8 / pass 8 / fail 0 / exit_code=0

# G3（r3:793 命令）
node --test tests/integration/identity/binding.test.js …schema-negative.test.js tests/unit/identity/names.test.js
ℹ tests 41 / pass 41 / fail 0 / exit_code=0

# G4（r3:797 命令）
node --test tests/integration/identity/routes.test.js tests/unit/identity/names.test.js
ℹ tests 5 / pass 5 / fail 0 / exit_code=0
```

三条组命令均含 `server.listen(0,'127.0.0.1')` 的用例进程内启停（routes.test.js:9-16 实测，`t.after` 关闭），未触碰 `.data/`、未启动常驻服务。

**G0—G5 逐组中间态推演**：

| 组 | 推演 |
|---|---|
| G0 | 无测试命令；三件备份流程文本完整（S06 已修）；本轮与上一轮均未访问 `.data/`，现场可执行性维持未实测，如实登记 |
| G1 | 命令两文件存在（经 G2/G3 实际装载验证）；db.test.js 四处版本字面量随 R01/expectedVersion 同批（r3:750）；schema-negative 现有 4 例不引用将删成员（实测通读），R03 投影改动落 G1 不致红；:65 现断言 POST /api/accounts 在 G1 仍真 |
| G2 | 亲跑 8/8 绿；R05/R06/R15 落地后 identity 断言不在本组命令内，无中间态矛盾（N09 登记的 transaction.test.js 推迟至 G4 末/G5） |
| G3 | 亲跑 41/41 绿；G3 完成时 routes.js 未动，routes.test.js 的 `artistId_required`（:84 实测）仍真；R19 夹具与 R11a 用例同批；conflicts.test.js 现有 5 例的改写行与 §9.1 对应（:4,40,44,59,61 实测） |
| G4 | 亲跑 5/5 绿；错误码改 `binding_fields_required` 与本组同批（r3:753）；R13b 新模块同组建；N09 建议把两新文件列入本组 |
| G5 | `npm test` 收口 R14 web 三处、R16、R18 测试结构改写与全部新文件；web 两文件删除无残留引用方（r2 轮 grep 实测，本轮代码未变） |

## 九、必改项与可保留项（FAIL）

### 必改项（仅 1 项）

1. **N10**：r3:324 路由透传白名单删去 `evidence`，改为恰四项 `{artistId, platform, accountUid, displayName}`，与现 `routes.js` 实际 body 字段严格一致；`normalizeBindingInput` 的四个业务字段口径不变；`writeBinding` 内部 `evidence` 参数与其余调用方（confirmCandidate/denyCandidate/autoAssociate）不受影响。修完后 S01 即为已修，无需重走其他项。

### 可保留项

- S02—S11、B1、B2 的全部修法（§四 12 项「已修」的取证即保留理由）。
- S01 的 origin 边界、不读 `body.origin`、反例断言（白名单修正后即完整）。
- P01—P21 全部整改形态（§五 12 项抽查 + 上轮全文重读覆盖，本轮未发现改坏）。
- G0—G5 分组结构、G0 完整一致备份流程、显式文件列表命令（建议随 N10 一并落实 N09）。
- §9.3 基线（实测吻合）；fill.json 的 notes[16]/[17] 追加——append-only 的逐字节重建验证为 r2 轮所做（194,675 → 193,980 → 193,005 两级前像逐字节吻合），本轮 fill.json 哈希与 r2/r3 两轮完全一致，该结论对当前字节继续成立。
- 裁定四/五/六/七全部落地形态（§七）。

## 十、未核验项

- 未访问 `.data/`；G0 现场可执行性未实测（方案本轮亦明示「未执行、未访问 `.data/`」）。
- 未运行 `npm test` 全量、`npm run build`、三支校验器；本轮的运行证据限 G2/G3/G4 与 §9.3 亲跑。
- notes[16]/[17] 的「逐字」核验上限仍是任务书所载裁定文本，无法比对用户原始消息。
- 未读 02 原件全文，判据回 rule-lookup-q06-q08.md 与 rule-table.md 所引原文。
- 未读旧工程、旧补丁链、tag `pre-redo-2026-11-03`；未把作者自测或旧 PASS 当成本轮结论。

## 报告自身

- 报告字节数（UTF-8，无 BOM）：见交付消息末尾实测值。
- 报告自身 SHA256 沿用 r1—r3 自校验口径：仅将下一行 `SHA256-NORMALIZED:` 后的 64 位十六进制替换为 64 个 ASCII `0`，其余字节原样不动后计算 SHA256；回填哈希不改变被校验的规范化字节。最终文件实际 SHA256 在交付消息末尾给出。

SHA256-NORMALIZED: AA34F85BA85D443DE2A331915DDDD8505E169F0B36F197FF9EE6EF6A5B0AF9A5
