# B03 / M4 施工方案（候选 r5，卷 3/3：§9—§11）

> 承卷 2（`m04-plan.<sha8>.2.md` §6—§8）；sha8＝三卷按 1→2→3 顺序字节拼接的 SHA256 前 8 位。判据＝五项原文（见卷 1 头）。**本候选未宣布 PASS。**

## §9 与 §7.3/他批接缝

### 9.1 移交与接缝（源 seq｜目标 seq｜最终验收批）

| 源 seq | 目标 seq | 最终验收批 |
|---|---|---|
| 472 | 331—335、208 | B04；76→B02 |
| 473 | 208；479（视图显示唯一验收点） | B04；B03 |
| 474 | 1092；474 行内标识渲染 | B04；B03/M5 |
| 475 | 208、1092；478/479（同批） | B04；B03 |
| 477 | 208 | B04 |
| 478 | 1092；1052（G28 右区） | B04；B08 |
| 479 | 208；落盘执行（B06 消费 resolveArchiveTarget 目标值）；`societyWorksForArtist` 条目集合由 M5 画师作品视图渲染消费（接缝＝卷 2 §6.2） | B04；B06；B03/M5 |
| 486 | 前台展示断言 | B05（判定面本批取证） |
| 493 | 1092 | B04 |
| 499 | 458；1052；1092 | B05；B08；B04 |
| 63 | 相似簇/源记录/多版本差异 | B05、B06（负向承载） |
| SUP-06 | F13 展示合并 | B08（本批以无通知仍唯一判） |
| 552/542 归属面 | M1 移交接收 | B03/M4（本批取证） |
| 184 | 宿主与入口路由；F13 卡片/深链注册 | B03/M4；B08 |

### 9.2 与 construction-plan 的差异登记（内容层，回填归 M6，须回一审）

1. `web/shell/routes.js` 提前至 M4 建（原 §5.4 写 M5 建面）——动因＝184 接收登记要求入口路由在 M4；M5 同文件补 openTarget。
2. `POST /attribution/:pid/owner`（§5.1 在列）不建——归属变更唯一路径＝decision 端点，独立端点无 HTTP 调用方（五项之 4）。
3. 新增端点 §4 #2/#3/#8/#9/#10/#11（§5.1 未列）——由各行 plan 断言推出（§8 S3）。
4. `POST /ai-proposals/:id/:verdict` 具体化为 `approve|reject` 两值（原件未写枚举；取舍见 §8 S5）。
5. M4 修改既有 `library/repair.js`（`buildRepairPlan` 补 `expectedSize`）与 `library/routes.js`（apply handler 改经注入读取）——497 批准/执行闭合（SR-B02，§10 列明）；端点路径/方法零改动，接既有 `library/routes.js:63` 头注「清单与批准标记由 M4 的审核工作流提供」预留缝。闭合契约（取舍见 §8 S6）：①批准对应持久清单及范围＝#4 confirm 时清单快照+sha256 封印进 `review_decision.payload`（append-only，范围＝items 全集；planDigest 不符→409 plan_changed）；②**执行按批准读取与执行期出口**＝handler 经注入 `repairApproval.read(:id)` 取批准清单（`:id`＝批准 decision id），`body.plan`/`body.approved` 不作依据；执行期由既有 `repair.js` 核验当前文件，失败按 reason 映射 HTTP：`source_digest_mismatch`→409 `plan_changed`（内容变化）、`source_missing`/`target_unsafe`→409 原名透传（前提状态变化，非内容变化）、回滚中异常→500；不计成功、不重建清单/替换快照；③撤销（status='undone'）→reader 拒绝→409 plan_not_approved；重复执行→409 repair_already_executed；④执行成败均经 `recordExecution` 写回执（含 decisionId）追加进 review_item.evidence（append-only）供 #1 回查。分工＝`routes.js` 只做执行器结果→HTTP 映射，`repair.js` 保持文件核验/回滚唯一实现点，`recordExecution` 成败回执均关联原 decisionId（失败不伪报成功）；真实反馈由卷 1 §5 ReviewItem.vue 消费，不新增执行端点。

## §10 改动影响面与不变量

**新增（10 产品 + 2 迁移 + 16 测试）**：§3.1 表 6 服务端文件、`web/review/` 3 文件、`web/shell/routes.js`；`007`/`008` 迁移；§7.1 所列测试与 `tests/integration/attribution/_fixture.js`。其中 repository.js 含 552 来源事实唯一写口与读取投影，ownership.js 接受持久投影＋现行绑定作 552 两判定与 479 归档/视图包含判定（§3.1/§3.2；取舍见 §8 S7）。

**修改既有（11 产品 + 1 测试，各自为什么必须动）**：

| 文件 | 改动 | 为什么必须 |
|---|---|---|
| `src/server/main.js` | 装配 attribution/societies、REVIEW_CHANGED 注入；removal 注入 attributionRepo；library 注入 `repairApproval` | 组合根唯一接线点（既有模式） |
| `src/server/identity/repository.js` | 增 society 三表读写函数 | identity 表唯一写者纪律（§3.2） |
| `src/server/library/removal.js` | cleanups 数组加 `(artistId)=>attributionRepo.clearForArtist(artistId)`；签名注入 | 移除画师须清归属/参与/待核（§3.3 预留数组） |
| `src/server/artist-panel/query.js` | payload 增 `societies`（confirmed+有证据才出现） | 474 plan(1) 混排读面；既有 accounts 消费零影响 |
| `src/server/artist-panel/stream.js` | 加 `REVIEW_CHANGED` 常量 | §5.2 三事件之一，M4 为其首个发布方（文件头既有登记） |
| `src/server/library/repair.js` | `buildRepairPlan` 每项补 `expectedSize` | 497「预期大小」由清单生成权威提供（SR-B02）；执行逻辑不变 |
| `src/server/library/routes.js` | apply handler 经注入 `repairApproval` 按 `:id` 读批准清单并登记回执；请求体不作执行依据；结果→HTTP 映射（§9.2-5） | 497 批准/执行服务端闭合（SR-B02）；端点路径/方法零改动 |
| `src/web/main.js` | hashchange 路由＋review-changed 订阅→store.reviewRevision | 挂载与工作台重取唯一入口 |
| `src/web/App.vue` | 内容槽按 page 切换组件 | 493 工作台需挂载面；布局骨架不动 |
| `src/web/shell/store.js` | 加 `reviewFilter`、`reviewRevision` | §6.4 会话态归属 |
| `src/web/artist-panel/SourceButtons.vue` | 详细记录入口改路由跳转、删占位与 detailOpen 块 | 184 接收（§5 末段） |
| `tests/e2e/account-buttons-interaction.spec.js` | 184 用例由「诚实提示」改造为「进入宿主并携带同一 issue」 | 被接收行为取代（notes[18]），非回退 |

**不得回退的既有修法（M4 相关项）**：B24（`SourceButtons.vue` 配色面恰 3 条 return、tokens 无对应叶子）——本批改该文件不得触碰配色面；B18/B22 不涉及；r13/r13b 删除项零接触；N02 留 M5。**不变量**：002/008 表唯一写者＝attribution/repository；绑定写入只经 `writeBinding`；出网白名单不变（C11）；`review_item` UNIQUE(kind,subject_key) 是 SUP-06 结构防线，不得用查询去重替代；repair 执行只信批准记录，请求体清单不作依据。

## §11 状态行

**本候选未宣布 PASS。**
