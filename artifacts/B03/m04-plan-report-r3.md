M4_PLAN_R3_DONE

# B03 / M4 方案 r3 整改报告（只改二审 SR-B01—SR-B03 与登记非阻断 3 项；B-01 已通过，零触碰）

判据＝项目最高要求（五项原文照抄，见派单；末尾 §5 逐条表态）。新候选两卷：`artifacts/B03/candidates/m04-plan.48251464.1.md`（§0—§5，19886 B）＋ `m04-plan.48251464.2.md`（§6—§11，19994 B），均 UTF-8 无 BOM、LF、<20000 B。

## 0. 候选哈希（两卷 + 拼接）

| 项 | 值 |
|---|---|
| 卷 1 SHA256 | `c884013500f2e2225a28f61c037bc80696414d039ab9cb2ddd481c5ab6b21c42` |
| 卷 2 SHA256 | `25df69fec62f9ff6803796e3e8152bf964fad6df136947d1f64adbb5cac7b58e` |
| 1→2 拼接 SHA256 | `4825146471ae9d43b63b4b43af387add2d5f5da7b8ae2df2bc06f611fb9aa741` |
| 前 8 位 | `48251464`（与两卷文件名一致；`cat 1.md 2.md \| sha256sum` 实算复核） |

## 1. SR-B01：476/477「已退出，但退出日期未知」

**改了什么**：`society_relation` 增设生命周期位 `status TEXT CHECK('active','ended') NOT NULL DEFAULT 'active'`（007 迁移新增列，与列同生；**不新增顶层关系类别**，kind CHECK 仍两类，477 无第三类断言不变）。有效状态与日期解耦：在任＝`status='active'`；已退出＝`status='ended'`（`ended_at` 已知则同置、未知保持 NULL 不补造，`ended_at` 不再承担有效状态语义）；「曾经成员」＝`verified_member && status='ended'`（与退出时间是否已知无关）；「当前成员」＝`verified_member && status='active'`。关系行不可变纪律不变（除退出标记）；重新加入仍为新行。societies.js 关系生命周期职责同步。

**落在哪**：卷 1 §2.2 society_relation 行（status 列与语义）；卷 1 §3.2「关系历史」行（退出/曾经成员/当前成员判定改写）；卷 2 §6 476 行（补用例）、§6 477 行（status 不构成第三类、status='ended' 不判在任）。

**怎么验**：integration `476 退出日期未知仍为历史成员`——退出事实可信、`ended_at` 保持 NULL → 判历史成员、不判在任；**重启后**（重开库复断言）仍为历史成员且时间保持未知；既有 `477 两类枚举与历史状态` 扩断言 status='ended' 不判在任。

## 2. SR-B02：497 清单批准与文件执行闭合

**改了什么**（闭合四点，不新增入口、不加鉴权）：
1. **批准对应持久清单及范围**：#4 confirm（file_repair 事项）时 review.js 经 `buildRepairPlan`（含每项 `expectedSize`）生成标准清单快照，连同规范化 JSON sha256 写入 `review_decision.payload`（append-only；批准范围＝payload.items 全集；请求携 planDigest 与现算不符→409 plan_changed）。
2. **执行按批准读取**：既有 `POST /library/repair/:id/apply` 的 handler 改经 main.js 注入的 `review.js#repairApproval.read(:id)`（`:id`＝批准 decision id）取批准清单，`body.plan`/`body.approved` 不再作为执行依据；library 不 import attribution，依赖经组合根注入，方向不破坏（§3.3 新增登记行）。内容变化＝digest 封印＋执行器既有源文件 SHA256/目标安全重核、不符整体回滚。
3. **撤销/重复执行**：#5 撤销（status='undone'）→reader 拒绝→409 plan_not_approved；重复执行→回执拒绝→409 repair_already_executed（已迁移文件由执行器 source_missing 拒绝、0 文件操作兜底）。
4. **结果关联批准与审计**：执行结果经注入的 `recordExecution` 写回执（含 decisionId）追加进同一 review_item 的 evidence（append-only）供 #1 回查。
另：清单**预期文件大小**由既有清单生成职责 `library/repair.js#buildRepairPlan` 每项补 `expectedSize`（源文件字节数）；digest 校验与执行逻辑不变。

**落在哪**：卷 1 §4「不建」段（闭合摘要）、§3.3（新增注入行）、§5 ReviewItem.vue（file_repair 批准后执行按钮，携 `:id`）；卷 2 §9.2-5（闭合四点全文＋差异登记）、§10（`library/repair.js`、`library/routes.js` 两行修改依据；main.js 注入扩充；不变量补「执行只信批准记录」）；卷 2 §6 497 行（用例 `497 清单字段（含预期大小）`、`497 执行闭合（按批准清单/撤销拒绝/重复拒绝/回执含 decisionId）`）。

**怎么验**：`497 清单字段（含预期大小）` 断言每项 expectedSize/expectedDigest；`497 批准前操作计数 0` 不变；`497 执行闭合` 断言——批准后按 payload 快照执行、撤销后 409 plan_not_approved、重复执行 409 repair_already_executed、回执含 decisionId 可经 #1 回查；`497 批准后执行校验与回滚`/`497 不真实文件操作` 不变（仅临时图库目录）。

## 3. SR-B03：552 两判定分离

**改了什么**：接收内容改写为 GM-131 两项**独立判定**：①同平台主记录选择——同画师、同平台重复相同原图→主记录＝上传较早来源，其余来源关联保留（时间比较只用于同平台之内）；②跨平台展示优先级 P>Y>D——独立排序判定，不以他平台更早上传时间让位。两判定唯一定义点均为 `ownership.js`（§3.2 合并行），互不混同；所读来源事实＝各来源记录的上传时间与平台标识；展示消费归 B05/M5（§9.1 既有登记）。

**落在哪**：卷 1 §1.2 552 接收行（改写）、§3.1 ownership.js 职责、§3.2 新增「同平台主记录选择／跨平台展示优先级（552）」行、§0 出口①标注；卷 2 新增 §6.1「移交接收验收（非 28 条 seq）」、§7.1 覆盖列扩充、测试清单增 `attribution/source-preference.test.js`（新测试文件 15→16，§0/§7.1/§10 同步）。

**怎么验**：至少两个不同夹具——integration `552 同平台重复相同原图较早来源胜出`（主记录取较早者，另一条作关联保留不丢弃）、`552 跨平台 P 优先于更早的 Y`（平台优先级独立于上传时间，其余关联保留）；两夹具各自重启后判定结果与其余关联保留均不变；判定函数单测落 `attribution/ownership.test.js`。

## 4. 非阻断 3 项处理结果

1. **approve/reject 未进选择表**：已补进卷 2 §8 S5（取舍 `approve|reject` 两值；理由＝491 plan(2)(3) 只给人工批准/继续待核语义未写枚举，两值即动词映射；替代＝单一 action 布尔）；§8 计数 4→5 项，卷 1 §0 `[选择]` 计数同步。
2. **SUP-06 反向注入描述不准确**：卷 2 §7.2 改写——变异为「绕过并入直接插入第二条」→UNIQUE(kind,subject_key) 约束拒绝、**受理失败**→`sup-06` 用例的「受理成功且仅一条」断言 FAIL（受理失败即变异被检出）→还原 PASS；不再使用「第二条存在」断言。
3. **「新增 11」与「零重复」措辞**：卷 1 §0 端点行改「M4 实现 11 个（§5.1 已列 5＋本批新增 6，§9.2-3）」；卷 1 §4 标题改「11 个＝construction-plan §5.1 已列 5 个＋本批新增 6 个（§9.2-3），无重复注册」。
4. 496/498 接线（society_tag_conflict / source_link）按二审裁定成立，未改。

## 5. 五项最高要求逐条表态

1. **功能完整**：满足。SR-B01 使「退出事实可信＋日期未知」可表达并有专属用例；SR-B02 使批准对象、执行清单、撤销/重复、回执审计四点闭合且 497 用例可执行；SR-B03 使 552 按原件两判定分别验收（两夹具＋关联保留）；28 条 seq 覆盖不变，552/542 接收验收补入 §6.1。
2. **模块化**：满足且未破坏。497 闭环经组合根注入（`repairApproval`）实现，library 不 import attribution，§3.3 登记方向不变；552 两判定收在 ownership.js 单一定义点。
3. **禁止补丁套补丁**：满足。清单快照只持久化于 review_decision.payload（append-only 单一表示），执行只信批准记录，无 UI 顺序旁路、无第二清单存储；expectedSize 落回既有清单生成职责而非调用侧补齐。
4. **禁止给不存在的东西加判定、校验**：满足。status 为 476/477 原件直接要求（退出事实保留、不判在任），非预留；planDigest/回执均为已存在的批准与执行事实服务，无无调用方公开面。
5. **必须留下良好的修改空间**：满足。关系状态与日期解耦后新增状态只需 status 一个取值点；批准/执行经单一 reader/回执接口，改动不扩散；552 两判定各自独立可改；kind 八类清单与 KINDS 单一权威（r2 已通过项）零触碰。

## 6. 旧候选删除与校验

- 删除 `artifacts/B03/candidates/m04-plan.c60e265e.1.md`（17747 B）与 `.2.md`（15798 B）；候选目录 m04-plan 系仅剩 `48251464` 两卷（`ls` 复核），候选层恒一份逻辑候选。
- `npm test`（既有全量，本轮未动 `src/`、`tests/`）→ `ℹ tests 276 / ℹ pass 276 / ℹ fail 0`，零回归。
- 三支校验器末行原文：`node tools/verify-batch-plan.mjs` → `PASS V1–V7`；`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条）`；`node tools/verify-batch-table.mjs B03` → `PASS BATCH-TABLE B03`。

---
做了什么：只改二审三项阻断与登记非阻断 3 项，出唯一新候选 `m04-plan.48251464.1.md`/`.2.md`（society_relation 增 status 生命周期位解耦退出事实与日期；497 批准快照封印进 decision.payload＋执行按 `:id` 注入读取＋撤销/重复 409＋回执审计＋buildRepairPlan 补 expectedSize；552 两判定分离并补 §6.1 两夹具验收；S5 补选择表；SUP-06 反向注入改「受理失败即变异被检出」；端点计数措辞改准），删除 r2 候选两卷，实算拼接 sha8=48251464 与文件名一致，报告落盘本文件。
测试：`npm test` → 通过 276，失败 0；`node tools/verify-batch-plan.mjs` → PASS V1–V7；`node tools/verify-schedule.mjs` → PASS SCHEDULE（55 项 / 1120 条）；`node tools/verify-batch-table.mjs B03` → PASS BATCH-TABLE B03。
截图：无，方案轮。
没验证到的：未跑 `npm run test:e2e`/Playwright 与 verify-readers（方案轮无施工产物；verify-readers 按批次 gate 口径）；三项闭合的用例路径（`497 执行闭合`、`476 退出日期未知仍为历史成员`、`552` 两夹具）是方案层设计，可执行性待施工轮实证；repairApproval 注入对既有 M2 端点行为的兼容性未运行验证，留施工轮。
