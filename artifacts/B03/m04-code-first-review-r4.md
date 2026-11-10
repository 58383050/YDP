PASS

# M4 代码一审 r4（交接接替席）结论

判据 = 项目最高要求（五项原文）：①功能完整 ②模块化 ③禁止补丁套补丁 ④禁止给不存在的东西加判定、校验 ⑤必须留下良好的修改空间。以下逐条核。只读复核：未改任何文件、未装依赖、未跑 Playwright（e2e 仅静态阅读）；行为复现全部在 `:memory:` 库内完成，不落盘。

## 1. 4 条阻断逐条判定（读代码 + 我自复现，共 56/56 全绿）

| 阻断 | 改动位置 `file:line` | 我可复现的行为证据 | 判定 |
|---|---|---|---|
| **B05** 历史决策/证据/备注作追溯参考 | `review.js:483-524`（`importRecords`，参考条目 `:508-516`）、`:469-475`（`exportRecords`）；`records-io.test.js:71-153` | 导 7 条历史决策+`'导入备注原文'`+来源证据：新记录 `status=open`（不复活文件里的 resolved）；`import_reference.importedDecisions.length=7`、`sourceNote`/`sourceEvidence` 原文保留且**不并入现况**；`exportRecords().decisions.length=0`（不伪造当前结论）；再导出可取回 7 条；再导入另一空库仍可取回 7 条。同键合并路径：`status=resolved`、`note` 不被覆盖、现况 evidence 无 `reception` 顶层条目。**C1 17/17 PASS** | **闭合** |
| **B06** 批准载荷绑定用户所见清单摘要 | `review.js:38-41`（`latestRepairPlan` 唯一选取点）、`:314-325`（`409 plan_mismatch` + 封印进 payload）、`:439-457`（读面派生）；`ReviewItem.vue:210-213`（`buildPayload` 回传 `planDigest`）；`EvidencePanel.vue:31-35`（摘要展示）；`routes.test.js:128-130` | 读面带 64 位 digest；追加清单 B 后当前摘要≠用户先前所见；旧摘要批准 → `409 plan_mismatch`、事项仍 `open`、0 决策；刷新后按当前摘要批准成功，`decision.payload.plan` 是清单 B（非 A）、`payload.planDigest===刷新后摘要`、`sha256(payload.plan)===payload.planDigest`（所见即所批，不静默替换）。**C2 9/9 PASS** | **闭合** |
| **B07** 坏响应/超时不报「已提交」，给「结果未知+刷新核对」 | `ReviewItem.vue:146`（`UNKNOWN_RESULT`）、`:203-207`（`say(...,unknown)`→`needsVerify`）、`:111-116`（`刷新核对` 按钮）、四条写链 `:257-259/:276-278/:292-294/:308-310` 全 `.catch→UNKNOWN_RESULT`；`EvidencePanel.vue:75/:133-135`（AI 闸门）；`ReviewWorkbench.vue:45`（`@refresh="reload()"` 只重读） | 全仓 grep 无 `retry/replay/setTimeout/setInterval`（不自动重放）、`.catch` 内无「已提交/已送达/未保存」；`!ok` 分支（真 HTTP 失败）才说「未生效/未保存/未执行」，语义正确。e2e 静态：`spec.js:279-296` 网络拒绝、`spec.js:298-318` `route.fetch()` 真送达后塞 `'{"broken":'` → 断言「结果未知」且不含「未保存」、点刷新转「已解决」。 | **闭合**（裁定范围内，见观察项 1） |
| **N01** 归档目标与社团视图同一谓词、同输入同输出 | `ownership.js:105-108`（`trustedSocietyAttribution` 唯一谓词）、`:112-122`、`:128-137`；`review.js:96`（受理边界） | pid 3101 带社团归属：无冲突时两处正向一致；`receiveItem(source_conflict)` 后 `resolveArchiveTarget=undecided` **且** `societyWorksForArtist=[]`（同输入同输出、不出现一处给目标一处排除）；受理边界同谓词；人工裁决关闭后两处同时恢复；对照组 3102 仍 `trusted_society_attribution` 400。grep：该谓词 1 定义 + 3 调用者（`:114/:133/:96`）。**C2 10/10 PASS** | **闭合** |

## 2. 不回退（二审 r1 已判闭合 B01/B02/B03/B04/B08/B09）

| 项 | 复现/核对结果 | 判定 |
|---|---|---|
| B01 空确认 | `payload:{}` confirm → `400 missing_main_artist`，事项 open、无归属行（`review.js:175`） | 未回退 |
| B02 relink 撤销覆盖新旧 PID | `before.ownership` 含 88001+88002；undo 后两 pid 归属行均恢复删除（`review.js:236-239,341-403`） | 未回退 |
| B03 结论/审计同事务 | `RAISE(ABORT,'audit_failure')` 触发器 → 归属/状态/决策全部回滚，去掉触发器后确认成功（`review.js:136-151`,`db.js:24-41`） | 未回退 |
| B04 闸门不 bypass、不拦合法出口 | 新增可信归属 `409 conflict_paused`；unlink 不被拦、source_conflict 裁决关闭后闸门放行（`review.js:56-60,243-248,306-312`） | 未回退 |
| B08 明暗成对 | 三份 Vue 全部含 `.theme--dark` 覆盖（ReviewItem `:329/375/396/425/447`、EvidencePanel `:155/175/191/216/225/249`、Workbench `:226/267/272/281/291/309`） | 未回退 |
| B09 无冗余 type 校验 | `source-links.js:19-25` 无 `entry.type`/`!entry` 守卫；`listView` 仍派生 `https://pixiv.net/artworks/12345`（`review.js:447`） | 未回退 |

**C3 20/20 PASS**。

## 3. 新增风险扫描

- 重复实现：0（`latestRepairPlan`/`trustedSocietyAttribution`/`repairExecuted`/`assertNotGated`/`import_reference` 各唯一权威）。
- 旁路/覆写/兼容层：0（导入走 append-only evidence，非后置迁移）。
- 0-caller 公开面：0 —— `verify-readers.mjs` `PASS ZERO-READER keys=443`；新导出 `trustedSocietyAttribution` 3 调用者。
- 「以后可能」回退：0（`record.evidence ?? []`/`note ?? null` 是外部文件入参边界，非预留）。
- 同一事实多处表示：0（digest 在 `latestRepairPlan` 一处派生、payload 一处封印、读面一处投影；非重复存储）。
- **阻断级新增问题：无。**

**非阻断观察项（不影响本批 PASS，登记供主控）：**
1. `ReviewWorkbench.vue:206` 导入 `.catch` 文案 `导入失败（文件不是合法 JSON，或请求未送达）。` —— 当 `res.json()` 因响应丢失抛出时（服务端 import 事务可能已提交），措辞仍断言「请求未送达/导入失败」而非「结果未知+刷新核对」，与 B07 同类语义。判为非阻断：属端点 #9 批量导入（B05/G492-498 域）而非 B07 裁定的「结论提交」写链；二审 r2 的 B07 证据是决策写 `feedback: 操作未送达…结论未保存`；r4 仅新增该 `:45 @refresh`、未改此文案（非本轮引入）；`file.text()`/非法 JSON 子场景措辞属实；重提导入因 `UNIQUE(kind,subject_key)` 走 merged。是否后续批次纳入同类处理由主控裁定，不构成 B07 未闭合。
2. `ReviewItem.vue:146`「提交结果未知」与 `EvidencePanel.vue:75`「操作结果未知」两个常量按语境不同、各组件内单一；EvidencePanel 以文本「请刷新核对」提示、无 ReviewItem 式可点按钮。展示文案边界，文本已满足「display 结果未知+刷新核对」，e2e 覆盖 ReviewItem 路径。非阻断。
3. `SourceButtons.vue:180`「保存失败，请重试」为未改文件、M3 范围、r4 范围外的旧文案 —— 仅登记全仓 grep 已覆盖。
4. fill.json：本批 r4 触及面的 `已实现` 行 `loc` 与 `src/` 行为**无明显矛盾**。`GM-131`(seq552) `loc` 仍写 `ownership.js（未建…）` 而该文件现已存在并含 `resolveMainSource`/`sourceProjection`，但该行 `status=未实现`（非「已实现」），属台账记账（fill.json 内自载 r8/r9 2026-11-09 回填整改）与主控收口域，不在本次判据 clause 内，仅登记。
5. 接受 r4 报告两处诚实偏差：e2e 断言 `未送达→结果未知`（语义真实改变，非实现迁就测试）；首轮 3× 连跑一次偶发失败后 22 连绿 —— 我本次独立 3× 全绿 368/368，未复现。

## 4. 候选字节 / 测试 / 四支校验（我自跑，末行）

**SHA256 对照 `m04-fix-report-r4.md §4`（10/10 MATCH）：**

| 文件 | 报告 §4 | 我重算 | |
|---|---|---|---|
| review.js | `70b4685e…deaa` | `70b4685ebcb3…` | ✓ |
| ownership.js | `f44659a3…5f67` | `f44659a3d780…` | ✓ |
| EvidencePanel.vue | `a4351e1e…c600` | `a4351e1efa9a…` | ✓ |
| ReviewItem.vue | `16d145c2…4e47` | `16d145c23216…` | ✓ |
| ReviewWorkbench.vue | `220c2f4d…856a` | `220c2f4d1062…` | ✓ |
| records-io.test.js | `7b14736d…34b7` | `7b14736da6c2…` | ✓ |
| repair-flow.test.js | `975751a8…1e65` | `975751a8db5d…` | ✓ |
| library/routes.test.js | `0cf0c6a8…9a9a` | `0cf0c6a8f0be…` | ✓ |
| ownership.test.js | `429e8aa5…137e` | `429e8aa5fbe8…` | ✓ |
| review-workbench.spec.js | `2301d222…3697` | `2301d2224ac3…` | ✓ |

`HASH_SUMMARY match=10/10`（无 mismatch，不构成阻断）。`git status` 确认 5 产品+5 测试文件齐备（`src/server/attribution/`、`src/web/review/` 等为本工程未跟踪新增目录），无意外新增产品源码；`dist/web/assets/*` 为构建产物、报告 §4 已声明非候选源码。

**`node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` ×3 末行：**
```
RUN1: ℹ tests 368 | ℹ pass 368 | ℹ fail 0 | ℹ cancelled 0 | ℹ skipped 0 | ℹ todo 0 | ℹ duration_ms 5881.597
RUN2: ℹ tests 368 | ℹ pass 368 | ℹ fail 0 | ℹ cancelled 0 | ℹ skipped 0 | ℹ todo 0 | ℹ duration_ms 5923.7305
RUN3: ℹ tests 368 | ℹ pass 368 | ℹ fail 0 | ℹ cancelled 0 | ℹ skipped 0 | ℹ todo 0 | ℹ duration_ms 5953.9767
```
`.skip/.only/.todo` 扫描：`No matches found`。e2e 仅静态阅读（Playwright 禁用）。

**四支校验末行：**
```
node tools/verify-batch-plan.mjs      → PASS V1–V7
node tools/verify-schedule.mjs        → PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
node tools/verify-batch-table.mjs B03 → PASS BATCH-TABLE B03（统计：待依赖 20 / 已实现 43 / 未实现 133；T6 196 键全命中 / T7 已填行 id 全对齐，连跑两次稳定）
node tools/verify-readers.mjs         → PASS ZERO-READER keys=443
```

## 5. 五项表态（逐条）

1. **功能完整** —— PASS。4 条阻断逐条以我自复现行为闭合（56/56）；6 条不回退未破坏；本批 G 行勾选表勾满属主控收口 gate（非本席判据），但 `已实现` 行 `loc` 与 `src/` 无明显矛盾、候选字节 10/10 一致、四支校验覆盖性 PASS。
2. **模块化** —— PASS。56 项复现全部经 `createReviewServices`/`ownership` 领域服务在 `:memory:` 库完成，完全脱离 Vue/UI；依赖单向（跨域仅经组合根注入），读面派生不回写存储。
3. **禁止补丁套补丁** —— PASS。每个业务规则单一权威（`latestRepairPlan`/`trustedSocietyAttribution`/`repairExecuted`/`assertNotGated`/`import_reference`）；B05 用 append-only 参考条目而非覆写/迁移，B06 用一次性封印摘要而非兼容层，N01 用同一谓词而非两处并存判定；无旧产物让步。
4. **禁止给不存在的东西加判定、校验** —— PASS。`source-links.js` 无冗余 `entry.type`/`!entry` 守卫（B09 保持）；`verify-readers` 零读者键 443 全过；未新增不可达分支、未为上层已保证的不变量重复校验、未写「以后可能」回退。
5. **必须留下良好的修改空间** —— PASS。小改动局部化：N01 一个谓词 3 调用者、B06 一个选取点贯穿读面/批准/执行；digest 一事实一处派生、一处封印、一处投影，无重复表示；`import_reference` 单一结构承载历史决策/备注/来源证据三要素。

结论：**PASS / 0 阻断**。4 条阻断全部真闭合、无回退、无阻断级新风险、候选字节一致、368/368×3 绿、四支校验 PASS。观察项 1（`ReviewWorkbench.vue:206` 导入回执措辞）已如实登记，供主控决定是否后续批次纳入；本席不据此重开 B07。请主控将本结论持久化落 `artifacts/B03/m04-code-first-review-r4.md`。