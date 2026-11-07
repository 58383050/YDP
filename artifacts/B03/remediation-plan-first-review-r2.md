# B03 整改方案 r3 一审报告（第 2 轮）

- 审核对象：`artifacts/B03/remediation-plan-r3.md`（主）、`artifacts/B03/construction-plan.md`、`artifacts/B03/fill.json`（专项）。
- 审核方式：独立只读一审，与方案作者不同会话（上轮一审亦为本席）；未创建子代理；未修改 `src/`、`tests/`、`ledger/`、`artifacts/` 任何已有文件；未运行 `npm install` / `npm test` / `npm run build`；唯一写入为本报告。环境未暴露会话 UUID，不伪造会话 ID，以本文件与下述哈希绑定本轮审核。
- 通读范围：`src/` 与 `tests/` 全部 37 个文件；`migrations/001—006` 实际内容；`artifacts/B03/remediation-plan-first-review-r1.md`（P01—P21）；`artifacts/B03/code-quality-second-review-r1.md`（Q01—Q15，哈希复核一致）；`artifacts/B03/evidence/rule-lookup-q06-q08.md`（哈希复核一致）；r3 引用的全部行号逐一定位；`construction-plan.md` §2.5/§4/§5.4/§7；`fill.json` rows/notes[13]/[15]/[16]/[17]。
- 判据：`AGENTS.md` 顶部五项最高要求；用户裁定四/五/六/七（裁定七为本轮新增，含 `status <> 'archived'` 拼写修正）。

## 一、三份对象字节与哈希重算结果

| 文件 | 重算字节 | 重算 SHA256 | 任务给定 | 结论 |
|---|---:|---|---|---|
| remediation-plan-r3.md | 92,147 | DC3A60E9ADB499AD93196D47D19369CECC636BF4F1B54628975B8AB2A2CCFC50 | 一致 | 未触发 BLOCKED |
| construction-plan.md | 59,964 | F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD | 一致 | 未触发 BLOCKED |
| fill.json | 194,675 | 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB | 一致 | 未触发 BLOCKED |

附带复核：`remediation-plan-first-review-r1.md` 25,268 B / `5C2DA4E3371FC38C9BD7B6BBDD63E5D709ED5EF6E9D1DB72ED25197C14F364DF`，与任务给定 `5C2DA4E3…64DF` 一致；Q 报告 30,057 B / `A8D1A4A9…C06`、rule-lookup 26,595 B / `3FC192F2…413` 与 r1 报告所载一致。

## 二、总裁定：FAIL

- 一审机器判定：**FIRST_REVIEW_FAIL**
- 候选绑定：`artifacts/B03/remediation-plan-r3.md`，92,147 B / SHA256 `DC3A60E9ADB499AD93196D47D19369CECC636BF4F1B54628975B8AB2A2CCFC50`。

r3 对 P01—P21 的整改在功能、结构、口径上实质收口：绑定入口断言改准、冲突改为 `account` 行派生（表与 `reconcileConflicts` 整层撤销）、真实样本与合成样本拆开、`rebalanceArtist` 按原状态分支并经 `restored` 承接裁定七、G0—G5 可独立跑通、fill.json 证明为纯追加。**唯一阻断是 §1.2 抽查对账发现 R03 同步点计数错误（表中 3、实数 4），按本轮审核指令「错一项即 FAIL」执行。** 该错误性质与 P05 同类（口径已定、套用时漏计一个自家改法点名的落点），修法为一行改动，不涉及其他项。

## 三、五项最高要求逐条表态

| # | 判据 | 结论 | 依据 |
|---:|---|---|---|
| 1 | 功能完整 | **成立** | 裁定四/五/六/七全部落地（见 §六）；§9.3 基线 32 seq / 50 用例实测吻合；§9.1 每处删除在 §9.2 均有承接断言，无悬空；identity_conflict 撤销后 seq 58 三层（GET 只读呈现 routes.js:97-100、写入响应携带 R11b、存量行可见 R19 合成夹具）断言齐备 |
| 2 | 模块化 | **成立**（附 N02 文字误差） | R13b 中性模块消除 `binding ↔ names` 环；`names.js` 现仅依赖 errors/account-guard 后即无环；binding→conflicts 为单向（conflicts.js 无 import），N02 只是 import 图文字漏一边，不改变无环事实 |
| 3 | 禁补丁套补丁 | **成立** | 不建 identity_conflict、不设 resolved、无覆写/旁路/兼容层；001 一次成型为 [选择] S1（未发布数据，r1 可保留项已认可）；每条判定唯一实现点均有自证命令 |
| 4 | 禁虚构判定 | **成立** | 冲突正例来源有裁定四授权（notes[16] 第 4 条逐字登记）；合成夹具注明「合成，不是用户样本」；真实样本不再编造 UID（r3:436-437、599-603）；无无消费者公开面（errors/account-guard/listConflictRows/countEffectiveAccounts/removeFetchScope/applyAccountChange 调用方均在 r3:337 逐一登记）；「同一集合」断言已真删（r3:403-406、668，判据回 rule-lookup C1「未命中」L131） |
| 5 | 良好修改空间 | **不成立** | §1.2.1 R03 计 3，实数 4（漏计 R03 自己改法点名的 `binding.js:50` 注释改写，r3:144）；见 §七对账表与 N01 |

## 四、P01—P21 逐项核验

| P | 上轮问题 | 本轮证据（r3 行号 + 代码事实） | 判定 |
|---|---|---|---|
| P01 | 绑定端点集合断言与 deny 实写冲突 | r3:417 集合限定「人工绑定到已有画师恰为 POST /api/accounts 与 confirm」——对照 routes.js 全表（7 端点）逐条核实：deny 只绑新建画师（binding.js:174-182）、PATCH/DELETE 不建绑定，集合为真；r3:419 deny 负向断言（账号归 result.artistId 且 ≠ candidate.artist_id）；r3:420 /identify 单列自动路径；r3:96-100 §1.2.2(i) 已改中性动作 | 已修 |
| P02 | reconcileConflicts 无产品调用方、B07/B10 假设 | r3:152-162 R04 整项改向：不建表、删 4 成员；冲突派生自 account 行，detectConflicts 调用方 = binding.js 五触发点（r3:276-286）+ routes GET（routes.js:99）；「导入」假设改为裁定四授权（r3:437、442） | 已修 |
| P03 | 真实样本被写成同 UID 冲突 | r3:435-437、599-603：真实样本=同平台同名不同 UID→断言 0 条；合成夹具注明「合成，不是用户样本」；自证 rg 900001→0（r3:440）；与 r1 取证（同根重复 P 名称 2 组）一致 | 已修 |
| P04 | 待识别画师被错误置 confirmed | r3:205-221、546-557：rebalanceArtist 按原状态分支——剩余>0 且非恢复走 afterBind(confirm:false)，对照 binding.js 现状（afterBind 语义 r3:193）待识别不动、不入 scope；归零回 pending_identity；confirm 只剩人工绑定/人工确认/恢复三处（r3:221） | 已修 |
| P05 | 同步点口径自相矛盾 | r3:50-61 口径拆成五条可套用规则 + r3:63-90 全项重算表 + 各项半径说明；但 R03 套用错（见 N01） | **部分修** |
| P06 | G 组中间态跑不通 | r3:737-746：db.test.js 版本改动随 R01 落 G1；R19 夹具落 G3；逐组推演（见 §九）每组命令可独立绿 | 已修 |
| P07 | G0 检查项时序错 | r3:740-741：G0 只备份+删库，版本/表清单检查移至 G1，identity_conflict 检查随 R04 取消 | 已修 |
| P08 | 无备份流程 | r3:748-764：备份路径/字节数/SHA256/只读 integrity_check/恢复步骤齐备，输出归档 g0-backup.txt | 已修 |
| P09 | PATCH 读取次数断言失实 | r3:320：改为「恰 2 次（1 存在性 + 1 结果读取）、路由层 0、404 路径 1」——对照现状 routes.js:79 + 各动作首尾 getAccount 逐路径核实成立 | 已修 |
| P10 | binding ↔ names 循环 | r3:326-341：errors.js + account-guard.js 中性化；自证 import 图无环（附 N02：图漏 binding→conflicts 边） | 已修 |
| P11 | binding_reassigned 无承接断言 | r3:289-299 R11c + §9.1/§9.2 各一行：binding.test.js:155 改断言 `listEvents('binding_reassigned').length === 1`，543 留痕语义保留 | 已修 |
| P12 | 「同集合」写成验收断言 | r3:403-406、668：不写同集合断言，两侧各按 02 字段范围断言；判据回 rule-lookup C1（L131「未命中」）与 L146「侧栏字段不含账号/UID」 | 已修 |
| P13 | Q04/Q12 映射漏 R03 | r3:113：`Q04→R01+R02+R03`、`Q12→R14+R03`、`Q02→R13a+R13b` | 已修 |
| P14 | 561 账号级重置未列 | r3:222、565、646：restoreAccount 明写 `setAccountFirstFullDone(accountId, 0)` 保留 | 已修 |
| P15 | binding.js:50 注释失真 | r3:144（改写注释、去 first_full_done 字样）+ r3:147 自证写明 rg 预期 3 行 / 2 文件 | 已修 |
| P16 | schema-negative 替代断言过弱 | r3:421：改断言 confirm 与 PATCH 两端点存在；§9.1 对应行 | 已修 |
| P17 | 「写入即 open」虚构 | r3:270-287 R11b + 589 边界声明「不声称产品写入会产生冲突」；§5.1 触发点表与自证 5 处一致 | 已修 |
| P18 | resolved 状态第二份事实 | r3:152-162、507、590：不落表、无 open/resolved、无重建不变式；自证 rg identity_conflict→0 | 已修 |
| P19 | displayName: null 入 NOT NULL 列 | r3:318：writeBinding 内归一化（null/undefined→''），路由去强转 | 已修 |
| P20 | seq 66 既成表述越界 | r3:670：明确不在本轮范围，落点归 construction-plan §4 第 10 行；r2 表述已删 | 已修 |
| P21 | identity_conflict 未同步构造计划 | r3:809、817-818：表已不建，construction-plan §4 无该行（核实属实）；P21 的落点行号 L0814 指偏（实为 L0809/§11.3），属记录级（N04） | 已修 |

## 五、新发现问题

| 编号 | 位置 | 证据（≤3 行） | 违反判据 | 最小修法 |
|---|---|---|---|---|
| N01（阻断） | r3:69（§1.2.1 R03 行）、r3:148（R03 同步点） | r3:144 改法明写「同时改写 `binding.js:50` 的注释（P15）」；r3:147 自证依赖该改写（否则 rg 命中 4 行 / 3 文件）；§1.2 第 2 条「已有文件中因该事实改变而必须同步改写的落点……都计」 | 5 良好修改空间（口径套用错误，与 P05 同类）；触发本轮「错一项即 FAIL」 | §1.2.1 R03 行产品列加 `binding.js`、合计改 4；R03「同步点」改 4 并在半径说明补一句：注释是同一事实的过时文字引用，必须随删列同步，构成仍属(乙) |
| N02（不阻断） | r3:45（§1.1 判据 2）、r3:339（R13b 自证） | 两处 import 图写 `binding → {names, account-guard, errors}`；但 R11b（r3:276）让 binding.js 五处调用 `detectConflicts`，真实图含 `binding → conflicts`（单向，conflicts 无 import） | 5（同一事实两处表述不一致）／方案自洽 | 两处图的 binding 邻接补 `conflicts`；import-graph.test.js 断言口径写明「无环 + names 不 import binding + binding→conflicts 单向」 |
| N03（不阻断） | r3:277-282（R11b 改法） | 把 writeBinding 返回写成统一 `{skipped, account, created, conflicts}`；但 r3:588 明写三个跳过分支不触发、r3:285 自证 `conflicts:` 恰 5 处——跳过分支并无 conflicts 字段 | 方案自洽（1 功能完整不受影响） | 写明「conflicts 字段仅出现在 §5.1 五个触发点返回上，跳过分支不带该字段」 |
| N04（记录级） | r3:34（P21 落点 L0814） | L0814 是 §11.2 风险表第 7 行（侧栏命中），P21 实际内容在 L0809（风险 3）与 §11.3（L817） | 行号引用失准 | 修订对照表 P21 落点改 L0809/L0817 |
| N05（记录级） | r3:196（R07 自证） | `rg -n "addFetchScope" src/server/identity` 实际还会命中 repository.js:158 的定义行；「仅 afterBind 内 1 处」指调用点，字面跑不通 | 自证命令与预期输出不符（P15 同类） | 改为「调用点仅 afterBind 1 处；另命中 repository.js 定义 1 行」 |
| N06（记录级） | r3:780（§10.2） | 「本轮对该文件的唯一改动是 notes 追加**一项**（K1）」；实际追加了 notes[16] 与 notes[17] 两项（L0006 正确） | 方案内部两处表述不一致 | L780 改「追加 notes[16]（K1）与 notes[17]（裁定七）两项」 |

## 六、裁定四 / 五 / 六 / 七 落地表

| 裁定 | fill.json 登记 | 方案落点 | 代码/断言承接 | 结论 |
|---|---|---|---|---|
| 四（冲突来源含本地存量/导入灌入） | notes[16] 第 4 条 | r3:155-157、257、437、442、602 | 合成夹具第二条经 `repo.addAccount` 直写代表存量形态，detectConflicts 全量派生可发现；「B07/B10 导入」假设已删 | 落地 |
| 五（写入完成即判定、不做打开详情检测） | notes[16] 第 5 条 | r3:270-287、576-597 | §5.1 触发点表五处随响应返回；§5.2 明写 listArtistPanel 不 import conflicts.js、B08 只消费 GET；恢复不触发标 [选择] S13（裁定五原文只列四动作，替代已写） | 落地 |
| 六（归零保留画师回待识别、绝不删画师、两态分开、三出口同一规则） | notes[16] 第 6 条 | r3:200-228、528-570 | rebalanceArtist 归零分支置 pending_identity + removeFetchScope；三出口+恢复同函数（r3:560-565）；rg DELETE FROM artist→0 自证（r3:225）；§4.1 两值域字符串不相交、互有 CHECK、「待确认」由 account.status 派生不落画师列 | 落地 |
| 七（恢复按有效账号数重算；561 只护身份属性；保留账号级重置与补扫） | notes[17] | r3:205-228、544-570、801 | restoreAccount 走同一 `rebalanceArtist(repo, artistId, { restored: true })`（r3:565）；>0 经 afterBind(confirm:true) 回 confirmed 并入集合；仍 0 保持 pending_identity（r3:550-556）；`addFetchScope` 用 INSERT OR IGNORE（repository.js:159）+ §9.2「再恢复一次 scope 仍 1 行」断言防重复；561 账号级重置保留（r3:646）；`status <> 'archived'` 拼写正确（r3:222、576、801）；与 547 不冲突——547 限「自动识别不改状态」，恢复是用户动作、由裁定七授权（r3:568、570 口径与 notes[17] 一致） | 落地 |

restored 布尔参数的专项判断（任务第 2 问）：不构成「一个函数两种语义」的补丁分支。confirm 与否是裁定六/裁定七两条**不同规则**的真实差异，被收敛在同一函数的一个参数上，而非两份实现；「有效账号数」唯一由 `countEffectiveAccounts` 给出并与 `listConflictRows` 共用 `EFFECTIVE_ACCOUNT` 常量（r3:260），同一事实仍只有一处表示。未发现更单一的写法（备选「restore 自行调 afterBind(confirm:true)」会把 confirm 许可拆到两个位置，更差），无需修改。

## 七、§1.2 抽查对账表（9 项，逐文件清点，含既有测试）

| 项 | 表中合计 | 实数 | 清点（已有文件） | 对账 |
|---|---:|---:|---|---|
| R01 | 2 | 2 | 001_identity.sql；db.test.js（47,48,61,63 四处字面量） | 一致 |
| R03 | 3 | **4** | 001_identity.sql；repository.js；repository.test.js（50-52,183,190）；**binding.js:50 注释（R03 改法 r3:144 点名必改）** | **不一致 → N01** |
| R05 | 2 | 2 | repository.js；binding.js（删 JSON.stringify）。既有测试核实无需改：addAccount 无证据调用（repository.test.js:95、_fixture.js:53）在新旧签名下均合法；getAccount 形状不变（binding.test.js:53,58 前后对照法不受影响） | 一致 |
| R08 | 3 | 3 | binding.js；repository.js（countEffectiveAccounts/removeFetchScope）；repository.test.js（559、561 改写）。binding.test.js 542/543 推演不破（542:124-129 与 rebalance 分支逐态吻合），新增用例不计 | 一致 |
| R11b | 2 | 2 | binding.js；repository.test.js（139、147）。routes.test.js:56,71,75 核实为加法字段不破；restoreAccount 形状未变 | 一致 |
| R13a | 3 | 3 | routes.js；binding.js（normalizeBindingInput）；routes.test.js（82-84 错误码） | 一致 |
| R14 | 3（+2 删除不计） | 3 | conflicts.js；web/shell/theme.js；conflicts.test.js。grep 全 src/tests：api.js、openTarget、setDark、bindingSnapshot 无任何其他引用方（main.js/App.vue/store.js/smoke.spec.js 均不引用），删除不产生额外同步点 | 一致 |
| R18 | 2 | 2 | routes.test.js；schema-negative.test.js（db.test.js 归 R01，两表互斥无重复计账） | 一致 |
| R19 | 2 | 2 | _fixture.js；conflicts.test.js（conflictFixture/CONFLICT_EVIDENCE 仅此一处消费；seedBinding 保留供 names.test.js:94-95） | 一致 |

9 项中 1 项不一致（R03），按本轮审核指令判据 5 不成立。

## 八、§9.3 seq 统计命令实测输出

按 r3:723-728 原命令（PowerShell，工程根）实际运行：

```text
=== seq set ===
11 12 56 58 67 72 537 538 539 540 541 542 543 544 545 546 547 548 549
550 551 553 554 555 556 557 558 559 561 562 563 564        （32 个）
=== count ===
50
```

与 r3:715-719 基线（32 seq / 50 用例）完全一致。该命令为静态命名统计、不校验断言内容（r3:733 已自述此限），作「覆盖不减」辅助证据成立。

## 九、G0—G5 逐组推演（每组命令只含本组已完成改写的测试）

| 组 | 命令覆盖 | 推演结论 |
|---|---|---|
| G0 | 无测试 | 只备份+删库，无版本检查（P07/P08 修复属实） |
| G1 | db.test.js + schema-negative.test.js | db.test.js 的 expectedVersion() 随 R01 同批（改后目录 001—004 → 4）；EXPECTED_TABLES 22 张与 r3:448-505 的 001（9 表）+002（5）+003（4）+004（4）清点吻合；schema-negative 既有四例在 001—004 下逐条核实可过（:65 断言 POST /api/accounts 在 G1 仍真，routes 未动）；R02 负向新用例同批加入（新增不计） |
| G2 | tests/integration/server + tests/unit/server | R05/R06/R15；identity 断言未改写仍绿的声明经抽查成立（binding.test.js:85 的 bindingEvidence 断言在 addAccount 编码内移后仍真）。观察：R06 的新文件 transaction.test.js 在 tests/integration/identity 下，G2 命令不含、至 G3 首跑——不致红，仅验证后移一格 |
| G3 | tests/integration/identity + tests/unit/identity | R19 冲突夹具、R11a 用例、R09/R11c 的 binding.test.js 改写均在本组；routes.test.js 此时仍绿的声明经逐断言核实（错误码 artistId_required 未变、路由表 7 条未变、R11b 加法字段不破 :56/:71/:75）；names.test.js 550/563 与 schema-negative 12 例在 R17 新 SQL 下逐条推演可过 |
| G4 | routes.test.js + tests/unit/identity | R12/R13a/R13b；错误码改 binding_fields_required 与本组同批；R13b 新建 import-graph.test.js 即在本组命令内；整表 deepEqual（R18）此时尚未删、但端点集 G4 未变故仍真 |
| G5 | npm test | R14 web 三处、R16、R18 测试改写收口；删除两文件经 grep 证实无引用方 |

结论：P06 修复成立，未发现新的组内必红项。

## 十、construction-plan.md 与 fill.json 专项结论

### construction-plan.md（59,964 B / F3410B02…）

- **三处自洽**：§2.5 已删 `web/shell/api.js` 与 `web/shell/routes.js`（shell 清单 L157-162 仅剩 tokens/theme/store/AppBar）、已加 `errors.js`（L106）与 `account-guard.js`（L115）；§5.4（L307-315）明写「本批不保留文件、M5 重建、seq 121/123 落点为重建后的 web/shell/routes.js」；§7 表 seq 121/123（L390、L392）写 routes.js 为次落点——因该两 seq 本属 M5 范围（§8 L583），届时文件已重建，三处口径一致，不构成矛盾。api.js 的删除另在 §5.3（L293）与 C7（L662）双重声明，一致。
- 迁移清单 §2.5（L108-112）只列 001—004，与 R01 一致；§4 表无 identity_conflict 行，与 P21「无需加行」一致。
- 逐节扫描未发现被改坏的其他章节；§13.2 的「待一审 r8 收口」是构造计划自身的审核史指针，不属本轮对象。

### fill.json（append-only 重建验证）

- 本席以字符串手术重建两份前态（%TEMP% 临时文件，未触仓内文件）：去掉最后一项（notes[17]）→ **193,980 B / 4BCA2243B71D1E3CD6A84F01CC2729CDCE007B674611FEB969532EE5F7F5D567**；再去掉 notes[16] → **193,005 B / 24FF3038312EF3343472CE6AA0584DC1B50C41F05AD11245960FBDAE7A99B903**。两者与任务给定值逐字节吻合，**append-only 成立，rows/status/ev 确未动**。
- notes[16]/[17] 文字对比：与本次审核任务书所载裁定四/五/六/七逐句比对，语义与措辞无出入，`status <> 'archived'` 为任务书确认的正确拼写；「561 不改画师身份」的限缩表述、「待识别与账号待确认分开」「三出口同一规则」均逐点在列。限制如实登记：本会话无法调取用户原话原文，「逐字」只能核到任务书这一层，未发现任何与本层不符之处。
- 登记格式与 notes[13] 同构（第 4/5/6/7 条编号、权威顺序第 1 级、不改动判定列声明），K1 从「问」改「做」已执行。

## 十一、必改项与可保留项（FAIL）

### 必改项（仅 1 项）

1. **N01**：§1.2.1 R03 行与 R03「同步点」按真实落点改为 4（001、repository.js、binding.js、repository.test.js），半径说明补注释同步一句。改动只涉 r3 两个计数点，不触任何判定、断言与 G 组安排；改完按记录层/内容层定性由主控定（计数表属方案文字，不动 fill.json 判定字段）。

### 可保留项

- P01—P04、P06—P21 的全部整改形态（§四 20 项「已修」的依据即保留理由）。
- R04 改向（派生不落表）：消第二份事实、消无调用方入口、判据 3/4 同时受益，方向优于 r2，保留。
- R08 的 restored 参数与三出口统一（§六专项判断：无更单一写法）。
- R17 验收口径（无同集合断言、两侧各按 02 字段范围、S7 标注完整含可观察后果 r3:407）。
- R18 的机械依据三合取（路径存在 + 平行路径 0 + deny 行为断言，r3:417），优于纯路径白名单。
- G0—G5 分组与 G0 备份流程；§9.3 基线（实测吻合）。
- fill.json 追加与 notes[16]/[17] 登记。
- N02—N06 五项为非阻断观察，建议随 N01 一并顺手改，不单独设卡。

## 十二、未核验项

- 未运行 `npm test`、`npm run build`、三支校验器；G 组推演是静态逐断言推演，不是运行证据。
- 未运行 `npm install`；未启动服务；未打开 `.data/r275.db`（本轮无需）。
- notes[16]/[17] 的「逐字」核验上限是本次审核任务书所载裁定文本，无法比对用户原始消息。
- construction-plan.md 未做与旧版（59,636 B / 4B5601ED…785A）的逐字节 diff（旧文件不在盘上可供本席读取的路径未提供），改为对现状全文逐节核对自洽性。
- 未读 02 原件全文，判据回 rule-lookup-q06-q08.md 所引原文（与 r1 同口径）。
- 未读旧工程、旧补丁链、tag pre-redo-2026-11-03；未把作者自测或旧 PASS 当成本轮结论。

## 报告自身

- 报告字节数（完整 UTF-8，无 BOM）：**22610 B**。
- 报告自身 SHA256 采用与 r1 报告相同的自校验口径：仅将下一行 `SHA256-NORMALIZED:` 后的 64 位十六进制替换为 64 个 ASCII `0`，其余字节原样不动后计算 SHA256；回填哈希不改变被校验的规范化字节。

SHA256-NORMALIZED: 2AF71BE28FD453F9543F72EDB2B7B3AF6CA3302B5ADFD17BBA6D9F527478FCB5
