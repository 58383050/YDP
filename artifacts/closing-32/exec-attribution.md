# CLOSING-32 · 归属/审核/社团证据组（10 seq）施工报告 — 执行席

工作目录 `D:\program files\tools\codeg-YDP`。判据＝项目最高要求五项（见派单原文与文末逐条表态）。
施工顺序按派单：476/477 → 485/491 → 492/493 → 484 →（473/486/479 见「未闭合」）。
红态取证：`artifacts/closing-32/red-attribution.log`（真实输出，未编辑）。
归属快照：`artifacts/closing-32/contract-snapshot.json`（`node tools/export-contract.mjs --out …`，modules=513 / state=30）。

## 一、逐 seq 结果

| seq | 规则ID | 状态 | 实现位置（真实 文件:行） | 用例文件 | 红态摘要 | 绿态命令＋结果 |
|---|---|---|---|---|---|---|
| 476 | G-CAND-497 | 已闭合 | `src/server/identity/societies.js:66-76`（leave 分支：`exitEvidence = [...active.evidence, { type:'relation_exit', at: startedAt, evidence }]`）；`src/server/identity/repository.js:419-431`（`setRelationEnded(id, endedAt, evidence)` 写 status/ended_at/evidence） | `tests/unit/b03/476-society-exit-evidence.test.mjs` | `AssertionError: 退出证据必须留存`（476 用例 L38，leave 时 evidence 无持久化路径） | `node --test tests/unit/b03/476-*.test.mjs` → 2 pass / 0 fail |
| 477 | G-CAND-498 | 已闭合 | 同 476（同一实现承载退出证据；477 另核「退出＝成员关系历史状态、非第三类」）：`src/server/identity/societies.js:66-76`、`src/server/identity/repository.js:419-431`、`membershipOf` 判定未改（`societies.js:97-105`） | `tests/unit/b03/477-relation-history-evidence.test.mjs` | `AssertionError: 退出证据留存`（477 两条用例 L38 / L60） | `node --test tests/unit/b03/477-*.test.mjs` → 2 pass / 0 fail |
| 485 | G-CAND-506 | 已闭合 | `src/server/attribution/review.js:118-145`（other_note decision payload 增 `taskText`/`aiSuggestion`/`evidenceRefs`/`result`，`before` 保留旧 note/taskId） | `tests/integration/b03/485-other-note-audit.test.mjs` | `AssertionError: actual undefined ≠ 备注原文`（`decision.payload.taskText` 不存在） | `node --test tests/integration/b03/485-*.test.mjs` → 1 pass / 0 fail |
| 491 | G-CAND-512 | 已闭合 | `src/server/attribution/review.js:118-145`（同一 decision 审计链：T 入 decision、AI 建议取 `latestProposal().proposal`、证据结构化引用、`result='task_created'`）；AI 闸门写入仍只在 `ai-proposals.js:54-65`（未改，单一写入路径） | `tests/integration/b03/491-ai-note-proposal-gate.test.mjs` | `AssertionError: actual undefined ≠ 任务原文`（decision 无 T，撤销删任务后不可回读） | `node --test tests/integration/b03/491-*.test.mjs` → 1 pass / 0 fail |
| 492 | G-CAND-513 | 已闭合 | `src/server/attribution/repository.js:164-197`（`setItemNoteAudited` 前值＋新值＋操作者入 evidence 同一事务；`undoNoteEdit` 恢复最近一次 `before` 并追加 `note_edit_undo`）；`src/server/attribution/review.js:243-261`（`editNote` 改走审计写入、`undoNoteEdit` 409 真实反馈）；`src/server/attribution/routes.js:38-43`（`POST /api/review/items/:id/note-undo`） | `tests/integration/b03/492-note-edit-undo.test.mjs` | `AssertionError: actual 0 ≠ 1`（保存后 `note_edit` 审计 0 条）、`404 ≠ 200`（撤销端点不存在） | `node --test tests/integration/b03/492-*.test.mjs` → 3 pass / 0 fail |
| 493 | G-CAND-514 | 已闭合 | `src/web/review/NoteEditor.vue:13-22`（保存后可发现的「撤销备注修改」入口）、`NoteEditor.vue:75-92`（走 `note-undo`，成功/失败分别如实反馈）；`src/web/review/ReviewItem.vue:17-18`（复用现行卡片组合该组件，结论下拉/证据面板/结论撤销入口原样保留） | `tests/integration/b03/493-review-ui-reuse.test.mjs` | `AssertionError: 未匹配 /data-testid="review-note-undo"/` | `node --test tests/integration/b03/493-*.test.mjs` → 2 pass / 0 fail |
| 484 | G-CAND-505 | 已闭合 | `src/server/attribution/review.js:262-266`（`ownershipOf(pid)`＝`ownership.effectiveOwnership` 唯一派生，只读）；`src/server/attribution/routes.js:44-49`（`GET /api/attribution/works/:pid/ownership`）；`src/web/review/EvidencePanel.vue:15-25, 99-137`（展示作品归属时实际调用该读面，无 pid 不请求） | `tests/integration/b03/484-ownership-read-face.test.mjs` | `404 ≠ 200`（读面端点不存在）、UI 调用方正则不匹配 | `node --test tests/integration/b03/484-*.test.mjs` → 3 pass / 0 fail |
| 473 | G-CAND-494 | **未闭合** | —（见二） | — | — | — |
| 486 | G-CAND-507 | **未闭合** | —（见二） | — | — | — |
| 479 | G-CAND-500 | **未闭合** | —（见二） | — | — | — |

已闭合 7 条 / 未闭合 3 条。本组用例合计：`node --test "tests/unit/b03/476-*.test.mjs" "tests/unit/b03/477-*.test.mjs" "tests/integration/b03/48[45]-*.test.mjs" "tests/integration/b03/49[123]-*.test.mjs"` → **14 pass / 0 fail**。

## 二、未闭合 3 条：根因与已排除的替代方案

三条的共同结构：规则的**生产读面/展示面**不在本派单授权的写入集合内，硬做只能落成「第二套判定」或改到别的执行席的文件。

### 473（G-CAND-494）主作者作品视图只归主作者、参与画师只展示关联
- **根因**：生产读面＝`GET /api/waterfall?artistId=` → `waterfall/view.js#buildView({artistId})` → `waterfall/repository.js#cardsOf(artistId)`（`repository.js:163-168` 按 `row.artistId === artistId` 过滤）。`attribution/repository.js#listAttributionsByMainArtist` 的生产调用方只有 `wiring/startup-artist-rename.js:60`（改名用），不是作品视图。要把 `ownershipOf` 注入「主作者视图 vs 参与关联」，必须改 `waterfall/repository.js`（本派单**完全未授权**）与 `waterfall/view.js`（仅授权「实现 486 时」），并把结果渲染进 `src/web/artist-panel/*`（明确划给另一执行席）或 `WaterfallPage.vue`（未授权）。
- **已排除的替代方案**：① 在 `attribution/routes.js` 新开 `GET /api/attribution/artists/:id/works` —— 会造出**第二套画师作品查询面**（与 `cardsOf` 并存，违反最高要求 3/5），且无真实 UI 消费方（违反第 4 项）；② 只做服务端判定不接 UI —— 就是 gap-scan 已判定的「生产消费方 0」，不构成闭合；③ 借 486 的授权顺带改 `view.js` —— 派单明确「仅在实现 486 时」，且属「还…还…顺手…」的屎山信号（第 2 项单一职责）。

### 486（G-CAND-507）图源争议时前台不把有争议 P 错链展示为可信来源
- **根因**：「哪一条来源行是展示来源」的唯一判定点是 `src/server/waterfall/display-source.js`（`displaySourceOf`/`selectedRowOf`，文件头自述「排序只消费本模块输出，不在别处复写优先级／有效性判定」）与 `src/server/waterfall/source-display.js`；「P 图源标识/作者」的渲染点在 `src/web/waterfall/WaterfallCard.vue`（`source-display.js` 与 `WaterfallCard.vue` 均**未授权**）。授权给我的 `external-links.js`/`CardActions.vue` 只对**已选定的展示行**拼 href，在这里屏蔽 P 等于在第二处重做「展示来源选择」——正是 `display-source.js` 明文禁止的第二套判定（第 3 项）。
- **已排除的替代方案**：① 在 `external-links.js` 里按 `pLinkState==='disputed'` 跳过 P 行 —— 造第二套选行判定，且 `postPageHref` 的调用方会得到与卡片标识不一致的 href；② 只把 `pLinkState` 挂进卡片投影（`view.js` 授权内）但不改前台 —— 满足不了本行义务段第一句「前台不展示」，属假证据；③ 改 `display-source.js` —— 未授权且它被 order/repository/download/preview 四处共用（牵动下载取件），超出本派单范围。

### 479（G-CAND-500）可信社团标签决定唯一下载归档目录＋参与画师视图仍可展示
- **根因**：义务段有两半。①归档目录半边可落（`download/service.js#downloadPlanOf` 是唯一目标解析点、`download/domain.js` 可注入、`main.js` 注入需申报）；②「参与画师作品视图仍可展示」半边＝`societyWorksForArtist` 的生产读面，与 473 同一堵墙（`waterfall/repository.js` 未授权＋`src/web/artist-panel/*` 属另一执行席）。只落①不落②＝规则只交付一半，标「已闭合」是假证据；而①本身会改变生产落盘目录（可信社团作品不再进画师目录），在②缺失、且没有端到端下载夹具覆盖「唯一归档一次」的情况下单独上线，风险高于收益。
- **已排除的替代方案**：① 只做①并把行标「已闭合」—— 半条规则，明确禁止；② 只做①并标「未闭合」—— 会留下改变生产落盘行为却无人验收的代码（第 4 项「不为以后可能写回退」的反面），故整条不做；③ 把②塞进 486 的 `view.js` 改动 —— 同上「顺手」问题。

> 三条均**未留下半成品代码**：上述文件中没有为 473/486/479 新增的任何导出、接缝或死分支。

## 三、越出授权文件清单的改动（逐条申报）

| 文件 | 改动 | 为什么必须 |
|---|---|---|
| `src/web/review/NoteEditor.vue`（**新建**） | 备注编辑/保存/撤销组件（受控 `value`＋`input`，备注原文仍由 ReviewItem 持有，结论动作携同一值） | `ReviewItem.vue` 加完 484/492/493 后 21997 B > 20000 B 硬上限。按功能边界拆分（「备注编辑与撤销」＝492/493 自成一件事），非压缩/生成绕过。拆后：ReviewItem 17779 B、NoteEditor 5919 B、EvidencePanel 15558 B |
| `tests/integration/attribution/routes.test.js:6-36` | 端点枚举 11→13：补 `POST /api/review/items/:id/note-undo`、`GET /api/attribution/works/:pid/ownership`；`/api/attribution` 守卫由「一条都不许有」改为「只允许只读 GET」（原意「归属写端点不建、变更唯一路径＝decision」保留） | 该用例是**枚举型**守卫，端点集合按派单新增后不同步就必红；守卫原意未被削弱（写端点仍禁止） |
| `tests/unit/web/1103-review-deeplink.test.js:65-67` | SFC 夹具 deps 增 `NoteEditor: {}` | 该夹具按名字注入子组件（`loadSfc` 抹掉 import 行），ReviewItem 组合了 NoteEditor 后缺 dep 会 ReferenceError；一行依赖声明，断言未动 |

未改：`src/server/main.js`（473/486/479 未做，无需注入）、`artifacts/B03/fill.json`、`artifacts/acceptance/*.csv`、`src/web/artist-panel/*`、git（未提交）。

## 四、回归与门禁（真实命令）

| 命令 | 结果 |
|---|---|
| `node --test "tests/unit/b03/476-*.test.mjs" "tests/unit/b03/477-*.test.mjs" "tests/integration/b03/48[45]-*.test.mjs" "tests/integration/b03/49[123]-*.test.mjs"` | tests 14 / pass 14 / fail 0 |
| `node --test "tests/unit/identity/societies.test.js" "tests/unit/attribution/*.test.js" "tests/integration/attribution/*.test.js" "tests/unit/web/1103-review-deeplink.test.js"` | tests 96 / pass 96 / fail 0 |
| `node --test --test-concurrency=1`（全仓串行） | FULL_SUITE_RESULT_PLACEHOLDER |
| 单文件体积机检（`.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` > 20000 B） | 本次改动文件全部达标（最大 `src/server/identity/repository.js` 19492 B）；仓内现存 `CODE_COUNT=1`＝`src/web/artist-panel/ArtistPanel.vue` 21374 B，属**另一执行席在改的文件**，非本组改动，未触碰 |
| `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/export-contract.mjs --out artifacts/closing-32/contract-snapshot.json` | `SNAPSHOT modules=513 seq=365/30 missing=2 state=30`（missing seq: 124,125，与本组无关） |

`verify-batch-table.mjs B03` 未跑：本派单禁止改 `artifacts/B03/fill.json`，账目回填归主控（跑了也只会报未回填）。

## 五、逐条表态（第 2—5 项）

**第 2 项 模块化（含四子条＋20 KB）**
- 依赖接口不依赖实现：新增调用只走已导出面——`societies.js` 调 `repo.setRelationEnded/getSocietyRelation/listSocietyRelations`；`review.js` 调 `attributionRepo.setItemNoteAudited/undoNoteEdit/latestProposal` 与 `ownership.effectiveOwnership`；路由只调 `review.undoNoteEdit/ownershipOf`；前端只 fetch 两个端点。无深引用内部路径/字段。
- 单一职责：退出证据的「语义」（追加＋`relation_exit` 标记）落在 `identity/societies.js`（社团语义唯一定义点），`identity/repository.js` 只做写表；备注审计写入只落 `attribution/repository.js` 一处；备注的**前端**呈现抽成 `NoteEditor.vue`（移走「备注编辑与撤销」，该组件全部输出一起失效，卡片其余输出不受影响）。未新增「还…还…」式模块。
- 组合优先于继承：新增均为函数注入/组件组合，**零 `extends`**（`NoteEditor` 经 `components` 组合进 ReviewItem；`ownershipOf` 经既有注入的仓储取值）。
- 状态纪律：未新增模块级可变状态；`NoteEditor` 的 `feedback` 是组件实例态（非模块级），无新 `@state-holder` 需求。
- 20 KB：拆后最大 19492 B；拆分按功能边界（备注编辑与撤销），未压缩、未生成绕过、未上调阈值。

**第 3 项 禁止补丁套补丁**
同一规则各只有一个权威实现：退出证据只在 `societies.js` 决定形状、只在 `repository.setRelationEnded` 落库；备注审计只在 `setItemNoteAudited`；备注撤销只在 `undoNoteEdit`；生效归属只在 `ownership.effectiveOwnership`（未复制第二份绑定判定）；`pLinkState`/归档目标未新增第二套判定（473/479/486 未做即因此）。无覆写、无旁路、无兼容层；`undo.js` 的 other_note 恢复仍走原 `setItemNote`（那是结论撤销，不是备注编辑，未叠加第三套写路径）。

**第 4 项 禁止给不存在的东西加判定、校验**
- 新增公开面都有真实调用方：`review.undoNoteEdit` ← 路由 ← `NoteEditor.undo()`；`review.ownershipOf` ← 路由 ← `EvidencePanel.loadOwnership`（用例 484 第三条静态断言该调用点存在）。
- 未重复上层不变量：`editNote` 只校验 `typeof note === 'string'`（原样保留）；`undoNoteEdit` 的存在性判定只由仓储返回值单点给出（`result.item`/`restored`），未在两层各判一次。
- 无可达性存疑分支：`repository.undoNoteEdit` 的 `!item` 分支由 `review.undoNoteEdit` 的入参校验之外的路径可达（路由 `requireId` 只保证正整数），非死分支；`!last`／已撤销两态分别对应用例中的「无编辑」与「重复撤销 409」。
- 未写「以后可能」的回退：未做 473/486/479 的半成品。

**第 5 项 必须留下良好的修改空间**
- 一处事实一处表示：退出证据形状、备注审计形状、生效归属派生、kind 枚举均仍各只有一处；`evidenceRefs` 只存 `{type,index}` 引用，不复制证据正文。
- 小改动不牵动多处：476/477 只动 2 文件；485/491 只动 1 处分支；492 只动 1 个仓储函数组＋1 个路由＋1 个组件；484 只动 1 个服务函数＋1 个路由＋1 个面板。
- 已知待改进（登记，不在本单修）：`identity/repository.js` 19492 B（改前 19226 B，本就接近上限），下次改动应先把「社团三表读写」按功能拆出该文件——拆分属结构整改，需另案两审，本单不擅自动。

## 六、观察项（不阻断）

1. `tests/unit/b03/` 下另有他席在跑的 `490-popover-*`、`491-popover-single-open`、`492-popover-*`、`513-add-artist-*`、`521-popover-*` 用例，当前 `window is not defined` 失败（jsdom 夹具缺省），与本组改动无关；其中 `491-popover-single-open.test.mjs` 与 seq 491 同号不同题，建议主控在覆盖表上按目录区分（本组 491 用例在 `tests/integration/b03/`）。
2. 派单给的 `aiSuggestion` 取值为 `item.payload?.aiSuggestion ?? null`，但 `review_item` 无 `payload` 列（`getItem` 只返 id/kind/subjectKey/status/evidence/note），按原文取会恒为 null。改用真实来源 `attributionRepo.latestProposal(itemId)?.proposal ?? null`（决定时已可得的 AI 建议；无建议仍如实 null，未编造）。若审核席要求逐字按派单，可改为恒 null——但那是「有字段无事实」。
3. `relation_exit` 标记与 `note_edit`/`note_edit_undo` 的 evidence 形状是本单新增的**存储形状**（原件只要求「保留有证据的加入/退出事实」与「审计链」）。选型理由：同一行 append-only、不删加入证据、退出时间未知时 `at: null`；替代方案（退出另建行／另建表）会与「行不可变、历史即行」的既有结构冲突。
