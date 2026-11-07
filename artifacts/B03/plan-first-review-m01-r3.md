# B03 M0+M1 阶段一审 r3（新席位独立复核）

DECISION: **M01_REVIEW_PASS**

- 阻断 0 项。二审唯一阻断 SRM-B01 已闭合；r2 已过的三条阻断抽核仍成立；未发现降标准与新阻断。
- 非阻断登记 3 项（R3-N01—N03，仅登记，不作整改条件）。
- 本报告为独立只读会话自取证据，不采信 r2 与二审报告的结论；两份旧报告仅用于定位问题与比较记录。

## 1. 范围与方法

- 范围：M0 基座 + M1 的 33 条（seq 11、12、56、58、67、72、537—559、561—564）。M2—M6 不入阻断。
- `fill.json` 196 条仍全部「未实现」符合本阶段口径（M6 回填），按派单不计缺陷；`verify-batch-table` 输出与之一致。
- 判据回 `_intake/extracted/R275_D018/02_现行规则原件_已修正/`：本会话直接解析 `GM_F01.json`（数组对象，按 id 定位）逐字取原文；`rule-table.md` 原文列与之逐字比对。
- 重点：SRM-B01 修复分支与用例、三条旧阻断抽核、涉 13 条 seq 的回归与降标准扫描、写表/路由/出网/绑定入口四项纪律、实跑。
- 未 npm install、未联网、未连接生产实例、未读取 tag `pre-redo-2026-11-03`、未读旧工程与旧补丁链。

## 2. 候选身份（全部本会话自算）

| 文件 | 实际字节数 | SHA-256 | 核对 |
|---|---:|---|---|
| `artifacts/B03/candidates/m01-tree.txt` | 4,127 | `9BDDB0AAD52D6D971DC9F9B985564E16B439060DC1935B71FCCF2B2A852754BA` | 与派单一致 |
| `artifacts/B03/construction-plan.md` | 59,636 | `4B5601EDFC35A7298F3D19EB64971962D2EF7CB3D05AED8E42F9EC6E367A785A` | 与派单一致 |
| `artifacts/B03/fill.json` | 193,005 | `24FF3038312EF3343472CE6AA0584DC1B50C41F05AD11245960FBDAE7A99B903` | 与派单一致 |
| `artifacts/B03/rule-table.md` | 363,663 | `FD68AC04F3C6BD35E2A98D1F951428CECC117128486E420D1D2B163A8DCD8253` | 与派单一致 |

清单先算自身哈希，再逐行验文件：41 行（40 个 LF、无 CR、无 BOM、末行不带换行），**41/41 大小与哈希一致，缺失 0、不符 0**。另将清单路径集合与磁盘 `src/`、`tests/` 全部文件加清单内四个根配置做集合比对，两侧各 41，`Compare-Object` 差异 0——清单外无未登记产品文件。

三条旧阻断抽核使用的补充材料 `artifacts/B03/evidence/m1-deferred.md`（8,729 B）不在清单内，登记于此，不冒称受清单绑定。

## 3. SRM-B01 闭合判定：**已闭合**

二审缺陷：`writeBinding` 人工改判分支 `reassignAccount` 后即返回，缺目标画师确认与抓取范围登记（seq 543 / GM-010）。本会话独立核得：

1. **修复落点正确。** `src/server/identity/binding.js:91-97`：改判分支在 `reassignAccount` 之后补 `repo.setArtistStatus(artistId, 'confirmed')` 与 `repo.addFetchScope(artistId)`，与新建人工绑定分支（:124-127）及人工覆盖自动绑定分支（:108-112）同一后置条件。`binding_conflict` 事件保留未删；未新增分支。该两行与 `evidence/m1-remediation.txt` §6.2 记录的改动后片段逐字一致；§6.5 记录清单仅 2 行变更（binding.js 10444→10646 B、binding.test.js 8397→9531 B），其余 39 行不变，与「只改这一分支＋新增 1 用例」相符。本会话另以旧版行号锚点交叉验证：`unbindAccount`（二审引 :184-191，现 :187-195）、证据落库段（二审引 :112-120，现 :115-123）整体平移 +3 行，恰为新增注释 1 行＋语句 2 行，未见其他位移异常。
2. **用例真实走该分支。** `tests/integration/identity/binding.test.js:138-156`：fromArtist 经 `writeBinding` 取得 manual 绑定后，toArtist 以默认 `origin='manual'` 对同一 platform+account_uid 再写绑定——命中「manual 存在且 `manual.artist_id !== artistId`」的改判分支，非「新建绑定」也非「人工覆盖自动」。用例前先断言目标 `pending_identity` 且 `getFetchScope=null`（不预置条件，无法靠预建范围蒙混）。
3. **断言齐备。** 账号归属转移（`moved.account.artist_id === toArtist`）、`binding_origin` 仍 manual、原画师 `countAccounts=0`、目标 `countAccounts=1`、目标 `confirmed`、目标 scope 非空、`binding_conflict` 事件=1。
4. **候选确认随之修复。** `confirmCandidate` 经 `writeBinding`（binding.js:149-164），同一后置条件自动生效；`routes.js` 两处绑定入口（POST /api/accounts、POST /api/binding-candidates/:id/confirm）均复用该路径。
5. **旧 543 用例未删。** `repository.test.js:19-30`（registerArtist 路径的勾选/抓取集合独立用例）原样保留；测试总数 48→49，增量恰为本条新用例。

原规则「勾选仅影响瀑布流展示，不限制后台抓取」（GM_F01.json index=6，逐字已核）：修复不要求目标已勾选即登记范围，与该句「勾选不限制后台抓取」一致，也与二审「使改判分支与其他成功人工绑定分支满足同一后置条件」的整改要求一致，不构成越权放宽。

## 4. 三条旧阻断抽核（不重写全表）

- **M01-B01（542 / GM-009，移交 M4）：** `unbindAccount`（binding.js:187-195）仍只解除账号行并按剩余绑定重算身份；`binding.test.js:110-136` 保留剩余绑定 1/0 的状态断言、重复解除事件数=2、原图 SHA-256 与目录清单不变；用例名明示「作品归属重算移交 M4」。`m1-deferred.md` §7「542 作品归属重算移交」登记仍在，明确归属面落 `attribution/ownership.js`（M4）且禁止 M6 记端到端完成。**抽核成立。**
- **M01-B02（554 / GM-168，空转已删）：** 全 `src/`、`tests/` 检索 `resumeIdentification|identification_resumed|identify`，仅剩 routes.test.js 的入口不存在反例断言与 binding.test.js:195 的移交注释，无空转实现残留；`binding.test.js:192-202` 只断言默认待识别无 scope、确认后才入 scope，不再声称已运行恢复识别；m1-deferred 登记识别流程交 M5 `identity/identify.js`。**抽核成立。**
- **M01-B03（58 / 539，证据落库）：** `006_identity_evidence.sql` 仍为追加 `account.binding_evidence`；`repository.js:94-135` 写入/读回解析；`conflicts.js:20-27` 以落库证据作 `evidenceItems`、无证据侧空数组；`binding.test.js:81-90`、`conflicts.test.js:20-24` 的内容断言（kind、url、foundOn、空数组侧）原样保留。02 的 539 原文（index=2）无「留痕」字样，代码与测试均未把 plan 措辞倒写为原文。**抽核成立。**

## 5. 回归与降标准扫描

对涉 537/538/539/542/543/544/545/547/549/551/554/557/559 的全部用例逐个读回：`binding.test.js`（11 例）、`repository.test.js`（11 例）、`conflicts.test.js`（5 例）、`names.test.js`（5 例）、`routes.test.js`（3 例）、`schema-negative.test.js`（4 例）、`db.test.js`（3 例）、`http.test.js`（2 例）、unit 2 文件（3 例）——断言集合与二审 §5 表逐项相符，唯一变化为新增 543 改判用例；未发现删除断言、放宽断言或改用例名换通过。`db.test.js` 固定版本断言仍为 6，`EXPECTED_TABLES` 22 表未改宽。

## 6. 抽核表（原文均取自 02 逐字比对）

| seq | 规则 | 02 原文关键句（逐字） | 02 定位 | rule-table 原文列 | 实现落点与判定 |
|---|---|---|---|---|---|
| 537 | GM-001 | 同一画师跨平台身份识别发生冲突时，人工明确绑定优先于程序自动判断。 | GM_F01.json index=0 choice=A | 相符 | `resolveBinding` 人工优先；自动命中人工行跳过留痕；改判记 `binding_conflict`。阶段面成立 |
| 538 | GM-002 | 自动识别不得擅自拆开、覆盖或修改该绑定；仅用户本人可以主动更改。 | GM_F01.json index=1 choice=A | 相符 | `writeBinding` origin=auto 只 `auto_skipped_manual`；两次自动重复后账号行 JSON 不变（用例实证）。成立 |
| 539 | GM-003 | 对尚未绑定的同一画师跨平台账号，有强证据时可自动关联。 | GM_F01.json index=2 choice=A | 相符 | `autoAssociate` 强证据落库、弱证据入候选不落库；已自动绑定跳过。成立 |
| 542 | GM-009 | 错误的人工跨平台画师绑定解除后，将该画师的身份及归属恢复正确，不破坏原始图片文件。 | GM_F01.json index=5 choice=A | 相符 | identity 面成立；归属面移交 M4 有登记。阶段内成立，不用于整条验收 |
| 543 | GM-010 | 同一已勾选画师发现并可靠绑定新的平台账号后，自动纳入既定抓取范围；勾选仅影响瀑布流展示，不限制后台抓取。 | GM_F01.json index=6 choice=A | 相符 | 改判分支已补确认＋登记（§3）；勾选/抓取两集合独立有双向用例。**SRM-B01 闭合** |
| 544 | GM-011 | 新绑定的同一画师平台账号首次抓取全部历史作品。 | GM_F01.json index=7 choice=A | 相符 | `first_full_done` 账号级标记，互不覆盖；抓取执行按登记交后续里程碑。登记面成立 |
| 545 | GM-027 | （收录登记） | GM_F01.json（id 定位） | 一致 | `registerArtist` 首次收录即写 scope 且 first_full_done=0。成立 |
| 547 | GM-073 | 新发现画师文件夹无法可靠确认平台身份时，保留"待识别"，不对该身份直接抓取。 | GM_F01.json index=10 choice=A | 相符 | 默认 `pending_identity`、无 scope；强证据自动路径不改状态；人工确认后才入集合。成立 |
| 549 | GM-075 | 用户明确否认疑似跨平台关联后，由用户决定是否将被否认的平台账号独立建立为新画师。 | GM_F01.json index=12 choice=C | 相符 | deny 只清候选不建档；`createIndependentArtist` 显式入参才建档。成立 |
| 551 | GM-130 | 同一画师可绑定同一平台的多个真实账户，并统一纳入管理和抓取。 | GM_F01.json index=14 choice=A | 相符 | 两账号并存、行读模型聚合、同账号对唯一约束反例。成立 |
| 554 | GM-168 | 待识别画师来源网站恢复时可继续识别平台身份，确认后再启用抓取。 | GM_F01.json index=17 choice=B | 相符 | 空转已删；确认前不放开抓取的写路径约束成立；识别流程交 M5 有登记 |
| 557 | GM-236 | 可靠确认关联的平台账户永久注销后，提示用户由其决定是否将账户归档；不能直接自动归档。 | GM_F01.json index=20 choice=C | 相符 | `requestArchive` 只置待确认；`archiveAccount` 无 `confirmed` 即 400。成立 |
| 559 | GM-238 | 已归档账户可靠恢复正常后自动取消归档、重新参与原画师正常抓取，不重复建身份。 | GM_F01.json index=22 choice=B | 相符 | restore 回 active、原画师、scope 非空、画师数不变；账号级补扫标记归零。状态面成立 |

抽核结论：13 条（≥要求 6 条）原文列与 02 逐字一致，choice/index 无一错位；实现与用例未把方案措辞当原文、未把裁定写宽。

## 7. 纪律四项

| 项目 | 独立结果 |
|---|---|
| 写表唯一性 | 全 `src/` 检索 DML/DDL：业务 DML 全在 `identity/repository.js`；DDL 在 001—006 迁移；`db.js` 只有迁移执行、事务与 user_version。`binding/names/conflicts/routes/query` 零 SQL。修复未引入第二写者 |
| routes 职责 | `identity/routes.js` 7 个动作只解包、类型/存在性校验并调用域函数；PATCH 只分派动作；新增后置动作在 binding.js 域内，未上提到路由 |
| 零出网 | 全 `src/` 检索 http(s) 客户端、fetch、net、child_process、WebSocket：仅 web/shell/api.js 同源 `fetch(BASE+path)`、main.js 回环监听与打印、http.js 请求行解析；测试仅 127.0.0.1。证据 URL 为数据常量，未请求。未发现出网实现 |
| 绑定入口两处 | 人工绑定仅 POST /api/accounts（入口②）与 POST /api/binding-candidates/:id/confirm（入口①）；routes.test.js 枚举 7 条路由且有平行入口反例。deny 的独立建档为 549 候选上下文动作（与二审 N02 同口径），未构成第三个人工界面 |

用户裁定 notes[13] 三条逐字仍在 fill.json（本次未改动三份文本，哈希与 r8 后一致）：裁定一两处锚定与 routes/test 口径一致；裁定二 `detectConflicts` 只读有快照用例；裁定三与零出网检查一致。

## 8. 非阻断登记（仅登记，不作整改条件）

- **R3-N01｜新 543 用例未含「目标已勾选」变体。** 二审整改措辞为「已有人工绑定 → 另一已勾选目标」；现用例目标未调 `setSelection`。因修复为与其它人工绑定分支统一的后置条件、且 GM-010 明言勾选不限制抓取，实质闭合不受影响；建议 M6 回填或后续轮次补一条已勾选目标变体，使命名与原文场景完全对齐。
- **R3-N02｜改判后原画师状态不重算。** 账号被人工改判离开后，原画师若因此失去全部账号，其 status 仍为 `confirmed`（542 的重算只在 `unbindAccount` 路径）。02 原文未对「改判」场景规定原画师状态义务，二审亦未要求，不构成阻断；建议 M6 回填 fill 判定时对该边界作出明确口径（实现或不涉及），勿留空。
- **R3-N03｜改判/覆盖分支不刷新 binding_evidence。** 与二审 SRM-N03 相同，本轮未恶化：仅新建账号写证据，改判分支不动证据列，部分读路径不返回该列。仍按二审口径认可已测的新建与冲突读取面，不扩称改判证据已更新。

## 9. 实跑（本会话实际输出）

```text
$ npm.cmd test
ℹ tests 49
ℹ pass 49
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
EXIT=0

$ npm.cmd run build
✓ built in 9.34s
EXIT=0

$ node tools/verify-batch-plan.mjs
PASS V1–V7（末行）
EXIT=0

$ node tools/verify-schedule.mjs
PASS SCHEDULE（55 项 / 1120 条）（末行）
EXIT=0

$ node tools/verify-batch-table.mjs B03
统计：未实现 196
PASS BATCH-TABLE B03（末行）
EXIT=0
```

构建有 Vuetify/Sass 弃用告警，不影响 exit 0。实跑后复核四份候选哈希与 41 项清单仍未变。

## 10. 声明

- 本轮唯一写入为 `artifacts/B03/plan-first-review-m01-r3.md`；未改动产品代码、测试、方案、fill.json、rule-table.md、ledger、tools、evidence 或需求原件；未 npm install、未联网、未连接生产实例、未读禁止 tag/旧工程。
- 未做功能、性能或恢复验收；未执行 Playwright 与浏览器人工验收；探针均为读码与实跑既有脚本。
- **本结论仅针对 §2 所列候选哈希及 M0+M1 阶段范围（33 条），不表示 B03 整批完成；** M2—M6 未实现、fill.json 196 条待 M6 回填均为已知状态。候选任何内容层再变化须按工程重审规则回一审；一审 PASS 后由主控提交二审，本报告不构成最终交付 PASS。
