# B03 整改方案 r3 一审报告（第 3 轮）

- 审核对象：`artifacts/B03/remediation-plan-r3.md`（主）、`artifacts/B03/construction-plan.md`（本轮未改，复核）、`artifacts/B03/fill.json`（本轮未改，复核）。
- 审核方式：独立只读一审，与方案作者不同会话（前两轮一审亦为本席）；未创建子代理；未修改 `src/`、`tests/`、`ledger/`、`artifacts/` 任何已有文件；未运行 `npm install` / `npm test` / `npm run build`；唯一写入为本报告。环境未暴露会话 UUID，不伪造会话 ID，以本文件与下述哈希绑定本轮审核。
- 通读范围：`remediation-plan-r3.md` 全文 820 行逐行重读；`remediation-plan-first-review-r1.md`（P01—P21）、`remediation-plan-first-review-r2.md`（N01—N06、20 项已修判定）；`code-quality-second-review-r1.md`（Q01—Q15，哈希复核一致）；`evidence/rule-lookup-q06-q08.md`（哈希复核一致）；`src/` 与 `tests/` 全部 37 个文件清点及关键行实测（db.test.js、binding.test.js、schema-negative.test.js、routes.test.js、repository.test.js、conflicts.test.js、_fixture.js、binding.js、routes.js、repository.js、conflicts.js、names.js、migrations 001—006）。
- 判据：`AGENTS.md` 顶部五项最高要求；用户裁定四/五/六/七（以 `fill.json` notes[16]/[17] 登记文字为口径）。

## 一、三份对象字节与哈希重算结果

| 文件 | 重算字节 | 重算 SHA256 | 任务给定 | 结论 |
|---|---:|---|---|---|
| remediation-plan-r3.md | 92,528 | 961105A2D996A48AC92BE19B8E1AABBF849F9E77124398AA290BB41B24F7E3EA9 | 一致 | 未触发 BLOCKED |
| construction-plan.md | 59,964 | F3410B02801A60CC96CBD4D03882CAAA989C99D0C004F51164CD638138D728DD | 一致 | 未触发 BLOCKED |
| fill.json | 194,675 | 3163FAE67C223CBB75C36704B166335D88BE2FA49D3E74327E6C9676505719DB | 一致 | 未触发 BLOCKED |

附带复核：Q 报告 30,057 B / `A8D1A4A9…C06`、rule-lookup 26,595 B / `3FC192F2…413`、r1 报告 25,268 B / `5C2DA4E3…64DF`、r2 报告 22,610 B / `FC815C0D…AA26`，均与在案值一致。r3 编码实测：UTF-8 无 BOM、无 CR、LF 计 820，「行数不变 820」属实。

## 二、总裁定：PASS

- 一审机器判定：**FIRST_REVIEW_PASS**
- 候选绑定：`artifacts/B03/remediation-plan-r3.md`，92,528 B / SHA256 `961105A2D996A48AC92BE19B8E1AABBF849F9E77124398AA290BB41B2F7E3EA9` / 820 行。

r2 报告的阻断项 N01 已按最小修法收口（三处计数真实一致为 4），N02—N06 全部落实；对 r2 认可的 20 项「已修」整改做回归抽查未发现改坏；裁定四/五/六/七落地复核保持成立。新发现 N07、N08 两条均为记录级（自证预期行数少计、范围陈述文件计数失真），不涉任何判定字段、断言与 G 组安排，不构成施工阻断，随下一轮文书修订顺手更正即可。

## 三、五项最高要求逐条表态

| # | 判据 | 结论 | 依据 |
|---:|---|---|---|
| 1 | 功能完整 | **成立** | 裁定四/五/六/七全部落地（§七）；§9.3 基线 32 seq / 50 用例实测吻合；§9.1 每处删除在 §9.2 有承接断言（抽查核实）；G1 中间态重点复核：schema-negative 现有 4 例（11/12/56/67）不引用 `setArtistFirstFullDone`/`listFetchScope`/`first_full_done`，R03 的 repository.js 改动落 G1 不致红 |
| 2 | 模块化 | **成立** | 两处 import 图（r3:45、r3:339）N02 修复后一致且含 `binding → conflicts` 单向边（由 R11b 五触发点与 routes.js:97-100 GET 支撑）；`names` 不 import `binding`；import-graph.test.js 断言口径三条齐备（r3:706） |
| 3 | 禁补丁套补丁 | **成立** | R04 整层撤销 r2 的表与四成员（r3:152-162）；001 一次成型为 [选择] S1（未发布数据，理由与替代齐备）；各项自证 0 命中设计成立 |
| 4 | 禁虚构判定 | **成立** | 冲突正例来源有裁定四授权（notes[16] 第 4 条，实测在案）；合成夹具注明「合成，不是用户样本」；真实样本不编造 UID（r3:599-603）；无消费者公开面登记有调用方（r3:337）；S7 的可观察后果写明（r3:407） |
| 5 | 良好修改空间 | **成立** | N01 修复后 R03 三处计数真实一致为 4，且第 4 落点（binding.js:50 注释）经实测真实存在（现含 `first_full_done` 字样）；>2 的六项（R03/R08/R11a/R13a/R13b/R14）均为 (乙)/(丙) 登记构成，无 (甲) 项；`EFFECTIVE_ACCOUNT` 常量唯一（r3:260、265 自证） |

## 四、N01—N06 验收表

| 编号 | 上轮问题 | 本轮证据（行号 + 实测） | 判定 |
|---|---|---|---|
| N01（阻断） | R03 同步点计数 3、实数 4 | r3:69 §1.2.1 R03 行：产品列含 `binding.js`、合计 **4**；r3:148 同步点 **4**（001、repository.js、binding.js、repository.test.js）；r3:149 半径说明补「binding.js:50 的注释是同一事实的过时文字引用，删列必须同步改写，故计入」；r3:90 净结论六项清单含 R03。真实性实测：`binding.js:50` 现存注释确含 `first_full_done` 字样，R03 改法（r3:144）确点名改写它 | **已修** |
| N02（不阻断） | 两处 import 图漏 `binding → conflicts` 边 | r3:45 判据 2 图改 `binding → {names, account-guard, errors, conflicts}`；r3:339 自证图改 `binding → {errors, account-guard, names, conflicts}`；r3:706 断言口径写明「无环 + names 不 import binding + binding → conflicts 单向」。两图逐项互核一致，与 routes.js 现状（GET conflicts 端点 r3 承接）不矛盾 | **已修** |
| N03（不阻断） | writeBinding 返回形状与「恰 5 处」不自洽 | r3:278 明写「`conflicts` 字段仅出现在五个触发点分支的返回上；三个跳过分支不带该字段」；r3:285 自证 5 处与 §5.1 触发表（3 写分支 + unbind + archive = 5）自洽 | **已修** |
| N04（记录级） | P21 落点 L0814 指偏 | r3:34 落点改「L0809 与 §11.3（L0817）」；实测 L0809（风险 3）与 L0817（§11.3 第 1 条）均为真实段落且同属「construction-plan.md 行文同步」主题；「不建表」的权威表述在 R04（r3:156-157）与 §3.1（r3:507） | **已修** |
| N05（记录级） | R07 自证字面跑不通 | r3:196 改为「调用点仅 afterBind 1 处；另会命中 repository.js:158 的定义行」。实测：`addFetchScope` 定义行确在 repository.js:158（160 行内为 `INSERT OR IGNORE`） | **已修** |
| N06（记录级） | 「追加一项」与实际两项不符 | r3:780 改「追加 `notes[16]`（K1）与 `notes[17]`（裁定七）两项」。实测 fill.json notes 共 18 项，[16] 为裁定四/五/六、[17] 为裁定七 | **已修** |

## 五、上轮 20 项「已修」回归抽查表（15 项，含全部点名项）

| P | 抽查证据 | 结果 |
|---|---|---|
| P01 | r3:417-420 入口集合限定、deny 负向断言、/identify 单列；r3:96/100 §1.2.2(i) 中性动作；对照 routes.js 全表 7 端点实测无冲突 | 保持已修 |
| P02 | R04 改向整段（r3:152-162）：不建表、删 4 成员、冲突派生自 account 行；自证 rg 0 命中设计；conflicts.js 现状（无 import、JS 分组）与 R11a 改法对得上 | 保持已修 |
| P03 | r3:599-603 真实样本（同平台同名不同 UID→0 条）与合成夹具分离；_fixture.js:30-34 现存免责句与 §9.1 删除行对应 | 保持已修 |
| P04 | r3:205-221、546-570 rebalanceArtist 按原状态分支；「自动绑定＋待识别＋解绑一个账号后仍待识别」用例在 §9.2（r3:698） | 保持已修 |
| P05 | §1.2 五条可套用规则（r3:50-61）+ 全项重算表（r3:63-90）；R03 计数经 N01 修复后无残留矛盾 | 保持已修 |
| P06 | G0—G5 表（r3:739-746）；五组命令涉及路径实测全部存在；R18 的 db.test.js 部分落 G1（r3:742 明写） | 保持已修 |
| P07 | r3:741：G0 只备份+删库，版本/表清单检查移 G1，identity_conflict 检查项随 R04 取消 | 保持已修 |
| P08 | r3:750-764：备份路径、字节数、SHA256、只读 integrity_check、恢复步骤齐备 | 保持已修 |
| P09 | r3:320 与 §9.2 R13a 行（r3:705）同口径：恰 2 次（1 存在性 + 1 结果读取）、路由层 0、404 路径 1；对照 routes.js:79 现状成立 | 保持已修 |
| P12 | r3:403-406、668：不写同集合断言，两侧各按 02 字段范围断言；判据回 rule-lookup C1「未命中」 | 保持已修 |
| P13 | r3:113：`Q04→R01+R02+R03`、`Q12→R14+R03`、`Q02→R13a+R13b` | 保持已修 |
| P15 | r3:144 注释改写全文已不含 `first_full_done`；r3:147 自证写明预期（见 N07：行数预期偏小，属本轮新登记，非 P15 回归） | 保持已修 |
| P17 | r3:287、589：边界声明「不声称产品写入会产生冲突」；触发点表与自证 5 处一致 | 保持已修 |
| P21 | r3:34 + L0809/L0817 实测（见 N04）；construction-plan.md 本轮未改（哈希与上轮一致） | 保持已修 |
| P11/P14/P16/P18/P19/P20 | 全文重读覆盖：R11c 承接断言（r3:289-299、681）、561 保留（r3:222、646）、schema-negative 替代断言（r3:421）、无 resolved（r3:590）、displayName 归一化（r3:318）、seq 66 不在本轮（r3:670） | 均保持已修 |

## 六、新发现问题

| 编号 | 位置 | 证据（≤3 行） | 违反判据 | 最小修法 |
|---|---|---|---|---|
| N07（记录级，不阻断） | r3:147（R03 自证） | 自证预期「3 行 / 2 文件」；但按 §3.1 自身（r3:476-477）新 001 的 `first_full_done` 出现在列定义行与 `CHECK` 行两处，`setAccountFirstFullDone` 的 UPDATE 体亦含该词（repository.js:171 现状）。括号内 hedge 只覆盖「列清单拆行」，不覆盖 CHECK 行与 UPDATE 体，实际预期 ≥4 行 / 2 文件 | 方案自洽（P15/N05 同类的自证预期偏差）；判据 1—5 均不受影响 | 预期改为「≥4 行 / 2 文件」或逐行列出：001 列定义行、001 CHECK 行、`ACCOUNT_FIELDS` 行、`setAccountFirstFullDone` 的 SQL 行 |
| N08（记录级，不阻断） | r3:3 | 「`src/`、`tests/` 41 个文件」；实测 src 25 + tests 12 = **37**（js 27 / sql 6 / vue 2 / html 1 / json 1） | 范围陈述数字失真 | 改 37 |

## 七、裁定四 / 五 / 六 / 七 落地表（本轮复核）

| 裁定 | fill.json 登记（实测） | 方案落点 | 结论 |
|---|---|---|---|
| 四（冲突来源含本地存量/导入灌入） | notes[16] 第 4 条在案 | r3:155-157、437、442、602；合成夹具第二条经 `repo.addAccount` 直写代表存量形态 | 落地 |
| 五（写入完成即判定、不做打开详情检测） | notes[16] 第 5 条在案 | r3:576-597：§5.1 五触发点随响应返回；§5.2 明写 `listArtistPanel` 不 import conflicts.js、B08 只消费 GET；恢复不触发标 [选择] S13 | 落地 |
| 六（归零保留画师回待识别、两态分开、三出口同一规则） | notes[16] 第 6 条在案 | r3:200-228、528-570：归零置 pending_identity + removeFetchScope；§4.1 两值域不相交、互有 CHECK；rg `DELETE FROM artist`→0 自证（r3:225） | 落地 |
| 七（恢复按有效账号数重算；561 口径） | notes[17] 在案，`status <> 'archived'` 拼写正确（实测） | r3:205-228、544-570、801：restoreAccount 走同一 `rebalanceArtist(..., { restored: true })`；>0 经 `afterBind(confirm:true)` 回 confirmed 并入集合，仍 0 保持 pending_identity；561 账号级重置保留（r3:222、565、646），口径三处一致（r3:222/570/801）与 notes[17] 同口径 | 落地 |

**restored 分支与 scope 不重复的专项复核**：归零分支与恢复分支不产生重复 scope——`addFetchScope` 为 `INSERT OR IGNORE`（repository.js:159 实测），§9.2 裁定七行（r3:699）明写「再恢复一次不重复加 scope（仍 1 行）」断言；恢复与三出口共用同一函数同一入口，confirm 差异收敛在单一参数上，「有效账号数」唯一由 `countEffectiveAccounts` 与 `listConflictRows` 共用 `EFFECTIVE_ACCOUNT` 常量给出（r3:260）。维持 r2 轮判断：不构成「一个函数两种语义」的补丁分支。

## 八、§9.3 实测输出

按 r3:723-728 原命令（PowerShell，工程根）实际运行（`Sort-Object` 为字典序，集合以去重为准）：

```text
=== seq set ===
11 12 537 538 539 540 541 542 543 544 545 546 547 548 549 550 551 553
554 555 556 557 558 559 56 561 562 563 564 58 67 72        （32 个）
=== count ===
50
```

与 r3:718 基线（32 seq / 50 用例）完全一致。该命令为静态命名统计（r3:733 已自述此限），作「覆盖不减」辅助证据成立。

## 九、G0—G5 复核（重点：R18 的 db.test.js 版本、R19 夹具、R11 冲突夹具）

- **G1**：命令含 `db.test.js` + `schema-negative.test.js`（两文件实测存在）；db.test.js 四处字面量 `6`（:47,48,61,63 实测）由 R01/R18 版本改动同批落 G1；`EXPECTED_TABLES` 精确清点 **22** 条（含 artist_folder），与新 001（9 表）+002（5）+003（4）+004（4）=22 吻合（迁移 CREATE TABLE 实测：001 有 8、005 有 identity_event、002—004 各 5/4/4）；G1 明写不含 repository.test.js（r3:742），其 R03 断言改写落 G3；schema-negative 现有 4 例不引用将删成员，R03 的 repository.js 投影改动落 G1 不致红；:65 现状断言（POST /api/accounts 存在）在 G1 仍真。
- **G2**：`tests/integration/server`（db/http）+ `tests/unit/server`（config）存在；R05/R06/R15。
- **G3**：`tests/integration/identity`（6 文件含 _fixture.js）+ `tests/unit/identity`（names.test.js）；R19 冲突夹具、R11a/R11b/R11c、R03 测试部分同组；conflicts.test.js 现状 5 例对夹具的引用（:4,40,44,59,61）与 §9.1 改写行一致。
- **G4**：routes.test.js + tests/unit/identity；错误码改 `binding_fields_required` 与本组同批（routes.test.js:82-84 现状 `artistId_required` 实测）。
- **G5**：npm test 收口 R14 web 三处、R16、R18 测试结构改写。
- 维持上轮观察：transaction.test.js 在 tests/integration/identity 下，至 G3 首跑，不致红。

## 十、PASS：本轮验证过的判据与亲自跑过的命令

**验证过的判据**：① N01—N06 逐条对照 r2 报告原文与 r3 现文；② 20 项已修整改回归（15 项列表 + 6 项全文重读覆盖）；③ 裁定四/五/六/七落地（fill.json notes[16]/[17] 实测 + 方案落点逐条）；④ restored 分支/scope 不重复/561 口径；⑤ §9.1 删除行与测试文件现状逐行对应；⑥ G1 中间态（将删成员零引用、EXPECTED_TABLES 22 对账）；⑦ §1.2.1 R03 计 4 的三个落点真实性；⑧ r3 全文 820 行重读无新矛盾（N07/N08 除外）。

**亲自跑过的命令**：SHA256 重算（3 对象 + 4 份历史报告/证据文件）；r3 字节/行数/编码核对（LF 820、无 BOM、无 CR）；`addFetchScope` 检索（rg 缺失，Select-String 等价执行——binding.js 现状 7 处调用 + repository.js:158 定义，验证 N05 预期）；`first_full_done` 在 src/server 全量检索（12 行现状，验证 R03 落点与 N07）；§9.3 两条统计命令原样运行（32 seq / 50）；迁移 CREATE TABLE 清点与 `EXPECTED_TABLES` 条目精确清点（22/22）；fill.json JSON 解析（notes 18 项、[16]/[17] 头部与拼写检查）；src+tests 全量文件清点（37，验证 N08）。

## 十一、未核验项

- 未运行 `npm test`、`npm run build`、三支校验器；G 组为静态逐断言推演 + 文件路径/关键行实测，不是运行证据。
- fill.json 本轮未改（哈希与上轮一致），append-only 结论沿用上轮字符串手术重建验证，本轮未重做。
- construction-plan.md 本轮未改（哈希与上轮一致），三处自洽结论沿用上轮逐节核对。
- 未读 02 原件全文，判据回 rule-lookup-q06-q08.md 所引原文；notes[16]/[17] 的「逐字」核验上限仍是任务书所载裁定文本。
- 未读旧工程、旧补丁链、tag `pre-redo-2026-11-03`；未把作者自测或旧 PASS 当成本轮结论。

## 报告自身

- 报告字节数（完整 UTF-8，无 BOM）：**16489 B**。
- 报告自身 SHA256 沿用 r1/r2 自校验口径：仅将下一行 `SHA256-NORMALIZED:` 后的 64 位十六进制替换为 64 个 ASCII `0`，其余字节原样不动后计算 SHA256；回填哈希不改变被校验的规范化字节。

SHA256-NORMALIZED: 8B2E4BCA4B0F1CE9E81D26C2E7854F79DB3FF4FBE47E9E2406D8958652FDE492
