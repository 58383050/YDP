# B03 M6 · 一审 r2（复核整改 r1，只读）

判据 = 项目最高要求（五项原文照抄，`AGENTS.md` 顶部，2026-11-04 定；缺一不可，PASS 须五项同时成立）：

1. **功能完整**：本批规则逐条落地且可验证，不丢 seq 覆盖；本批对应的**原始 grill 勾选表**行全部勾满（`_intake/extracted/R275_D018/04_开发执行与验收/G_需求到新实现_验收矩阵.csv`，536 行 G-CAND；项目工作副本 `artifacts/acceptance/G_需求到新实现_验收矩阵.csv`，逐行填实现位置／实际证据／状态；工作副本另附 19 行后发裁决 SUP-01…15、REQ-D019-1…4，与 G 行同为收口判据）。
2. **模块化**：依赖单向，职责分层，领域可脱离 UI 测试。
3. **禁止补丁套补丁**：同一业务规则只有一个权威实现；不用覆写、旁路、兼容层，不用后置迁移修缮基线。
4. **禁止给不存在的东西加判定、校验**：不放无调用方的公开面，不对上层已保证的不变量重复校验，不写不可达分支，不为「以后可能」写回退。
5. **必须留下良好的修改空间**：一个小改动不能牵涉太多更改；同一事实不得在多处重复表示。

审核对象：整改 r1 产物——`artifacts/B03/m06-build-report.md` §8（`FINAL: DONE`）、`tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js`（`13eba57040125ed5` / 8344 B）、`tests/e2e/artist-panel/exception-filter.spec.js`（`3260d07a6c131dee` / 13889 B）、`artifacts/B03/evidence/m6-sup11.txt`（追加段 `b1b067113a4198cc`）。

复核范围（派单限定「只对两条阻断」）：二审 r1 `m06-second-review-r1.md` 判 **FAIL/2**——**M6S-E01**（自动清零场景未验「提示期间恢复并应用原草稿」）、**M6S-E02**（快照对比字段不全，证据强度不足）。本审只对这两条阻断 + 范围核对 + 守恒复核，不重开 r1 已 PASS 的 7 条必做核查。

口径：**0 阻断＝PASS；≥1 阻断＝FAIL**；非阻断项如实登记、不计入 n。新发现编号从 **M6R2-E01** 起；本审未产生新发现，该编号段空缺（见 §6）。续我自己 r1 会话，锁定一审身份。

只读声明：未改 `src/**`／`fill.json`／`rule-table.md`／勾选表／`ledger/**`／`tools/**`／前序报告／证据文件／候选测试文件；唯一写入＝本报告与 `D:/tmp/` 下证据脚本（`m6r2_inject.py`、`m6r2_inject_new.test.js`、`m6r2_inject_oldlogic.test.js`，及 r1 既有的 `m6r2_compare.py`／`m6r2_compare2.py`）。本审按要求实跑：单测、单 spec、全域 e2e、全量 `npm test`、注入 A/B。e2e 实跑会重生成 `artifacts/B03/screenshots/**` 与 `.data/` 运行态文件（§4 时间窗 04:49 段），属审核运行副作用，非产品代码、非候选改动；作者登记的 3 个改动文件哈希未因此改变。未读 tag `pre-redo-2026-11-03`、旧工程、旧补丁链。

> 二审 r1 §28 记录其只读沙箱 `mkdtemp` 被 EPERM 拒绝、「未复现预期的 550/549/0/1skip，不声称实跑绿」。本审环境可读可跑，已实跑复现全绿（§1/§4），补齐二审未竟的运行证据。

---

## §0 判据溯源与哈希口径

- **场景权威措辞**：`ledger/DECISION_LEDGER.md:119`（D020-4 原文逐字）＝「异常筛选因**真实待办清零自动退出**时，除名称搜索草稿按 D002 恢复并应用外……五类持久数据均不改变」；`:122` 验收断言＝「触发 `G200` 真实清零自动退出前后，比对五类持久数据快照完全相同；**搜索框内恢复并应用原草稿**；3 秒提示出现与消失不改任何持久数据」；`:139` 明确 SUP-11 只承载自动退出场景断言。派单「自动决策入口（非手动）」即此「真实清零自动退出」路径，与 185/189 的**手动** `exception-exit` 点击相对（二审 M6S-E01 原文亦已把 192/196 称作「自动清零用例」）。
- 哈希口径：登记值均为 **SHA-256 前 16**（r1 §0、报告 §8 一致）。本审以 `sha256sum` 复算。曾以 `sha1sum` 试算得 7/7 不匹配，系算法口径误用（非内容漂移，字节数 7/7 全同）；改回 sha256 后 7/7 完全吻合，见 §4。

---

## §1 M6S-E01 复核：自动清零 → 提示期间恢复并应用原草稿 → 已闭合

实读 `tests/e2e/artist-panel/exception-filter.spec.js:167-221`（192/196 用例），逐项对照二审 M6S-E01 要求的「真实自动清零场景中，验证提示可见时原关键词已恢复、对应搜索结果已应用，并留运行证据」：

| 复核点 | 实证 | 判定 |
|---|---|---|
| 走自动退出路径（非手动） | 该用例 `167-221` 内**唯一** `click()` 是 `:184` `exception-entry`（进入筛选）；全文件 `exception-exit` 手动点击只在 `:77`、`:96`（143/187、185/189 两例），均在本用例之外。筛选条消失由 `:195` `exception-bar toHaveCount(0)` 观测——因后台把最后一条待办解决、集合归零而自动退出，非点击退出 | ✓ 非手动 |
| 真实自动清零触发入口 | `:189-193` `POST /api/accounts/:id/action { action:'normal' }`，断言 `status===200 && body.applied===true`（真实「正常」端点，解决主页故障并发布 panel-changed）；`:188` 注释「后台合法处理」 | ✓ 真实端点、非模拟 |
| 预置非空草稿 | `:179-183` `search.fill('独一')` → `search.press('Enter')` → `artist-rows` `toHaveCount(1)`；`:184-186` 进入异常筛选后 `search toHaveValue('')`（生效词清空、草稿留存）、`exception-count` 文案 | ✓ 非空草稿预置 |
| 提示可见期间：草稿已恢复 | `:198-199` `exception-notice` `toBeVisible()`；`:202` `search toHaveValue('独一')`（原词恢复） | ✓ |
| 提示可见期间：草稿已**应用** | `:203` `artist-rows` `toHaveCount(1)`（过滤生效）、`:204` 命中画师行可见、`:205` 反例「普通 画师」行 `toHaveCount(0)`（不虚构下一位、非命中不出现） | ✓ 恢复且内容对应 |
| 既有断言零放宽 | `:206` 提示文本、`:207-213` 位置（`noticeTop-listTop ≤1`）与不滚到首行（`listScroll === scrollBefore`）、`:215` 3 秒消失、`:216` 消失后命中行仍可见，全部保留 | ✓ |
| 集成层触发链领域侧 | `sup-11-...test.js:134-136` 追加 `events.some(e => e.kind==='review')`——SSE→重取→集合空→自动退出→恢复草稿的唯一触发源；文件头 `:5-9` 如实注明「草稿是会话态，UI 行为运行证据只能在 e2e 层产生」 | ✓ 按层分工 |

触发端点两层不同（e2e 用账号 `action=normal` 端点、集成用 `/api/review/items/:id/decision` 决策端点），但两者都导致「真实待办集合归零」，符合 D020-4 的场景口径；集成层断言的是领域触发事件与零写入，UI 草稿恢复由 e2e 承载，二者互补不重复。不新增发现。

**实跑（本审，输出原文）**：
```
node --test tests/integration/artist-panel/sup-11-exception-exit-snapshot.test.js
  → ✔ 1 pass / 0 fail（tests 1 / pass 1 / fail 0 / duration_ms 333.2285）
npx playwright test tests/e2e/artist-panel/exception-filter.spec.js --reporter=line
  → 5 passed (9.8s)；ok 1…5 起始行 57/81/114/125/167，ok 5 = 192/196 用例
npx playwright test tests/e2e/artist-panel --reporter=line
  → 40 passed (16.9s)
```
**evidence 追加段同形核对**（`evidence/m6-sup11.txt:11-52`）：块1 `1 pass / 0 fail`（382.6441ms）、块2 `5 passed (9.9s)` 且 5 条 `ok` 起始行 57/81/114/125/167、块3 `40 passed (17.4s)`、块4 `550/549/0/1skip`——**形式与计数逐块一致**，仅时长为不同运行的正常差异。

**结论：M6S-E01 已闭合。**

---

## §2 M6S-E02 复核：快照对比补全为全字段 → 已闭合

### 2.1 静态：比较键集合覆盖全部持久字段

`reviewSnapshot`（`sup-11-...test.js:39-58`）键集与迁移/仓储列逐一对齐：

| 表 | 持久列来源 | 列 | `reviewSnapshot` 映射 |
|---|---|---|---|
| `review_item` | `002_attribution.sql:10-15`（id/kind/subject_key）＋`008_attribution_columns.sql:11-14`（status/evidence/note） | 6 列：id, kind, subject_key, status, evidence, note | `:40-46` `{id, kind, subjectKey, status, note, evidence}` — **6/6** |
| `review_decision` | `002_attribution.sql:16-18`（id）＋`008_attribution_columns.sql:16-23`（item_id/verdict/payload/"before"/supersedes/status/at） | 8 列：id, item_id, verdict, payload, before, supersedes, status, at | `:47-56` `{id, itemId, verdict, payload, before, supersedes, status, at}` — **8/8** |

仓储读取面 `src/server/attribution/repository.js:110/140`（item）、`:191/199`（decision）SELECT 的正是这 6+8 列；`tests/integration/attribution/_fixture.js:53` 返回 `db`，使快照经真实仓储公开面取样。**比较键集合＝全部持久列**，不存在「被改写却未被比较」的字段。

### 2.2 变更行逐字段断言＋深比较兜底

`sup-11-...test.js:113-132`：变更行先 `:115` `JSON.stringify(before)===JSON.stringify(after)` 全量深比较（跳过未变行），再逐字段——`:117` id 归属、`:119-122` **kind/subjectKey/note/evidence 逐一相等**（二审点名的四个缺口字段，改写即失败）、`:123-124` status `open→resolved`、`:125-130` 决策审计新增（`deepEqual(before.decisions,[])`、长度 1、verdict、itemId、supersedes=null、status='applied'）、`:132` `changedItems===1`。轮询段 `:138-144` 另以 `deepEqual(reviewSnapshot(...), reviewAfter)` 双侧深比较，补足二审「后续轮询只与变更后快照比较」的缺口。`:136` review 域事件断言见 §1。

### 2.3 注入验证 A/B（临时副本、`D:/tmp/`、不落盘、不改产品）

为直接证明「旧缺陷场景现在会被抓住」，以 `D:/tmp/m6r2_inject.py` 由真实用例生成两份临时副本（注入同一条静默改写：结项后 `UPDATE review_item SET note='R2-INJECT-TAMPERED-NOTE'`，读前先取快照，制造「note 被悄悄改写」）：

- **NEW（保留整改后全字段断言）**：`node --test D:/tmp/m6r2_inject_new.test.js` → **fail 1**，`AssertionError [ERR_ASSERTION]: note 不得被结项改写`，`actual 'R2-INJECT-TAMPERED-NOTE'` / `expected ''`。修复能抓住。
- **OLD-LOGIC（仅去掉本次修复新增的 `:119-122` 四条逐字段断言，精确还原旧对比强度）**：`node --test D:/tmp/m6r2_inject_oldlogic.test.js` → **pass 1 / fail 0**。同一注入漏过。

同一注入、只差那四条断言，结果由 PASS 变 FAIL——正是二审 M6S-E02 描述的缺陷场景被本次修复精确拦住。注入副本位于 `D:/tmp/`，未写入仓库、未落产品层。

**结论：M6S-E02 已闭合。**

---

## §3 范围核对：`exception-filter.spec.js` 改动是否 E01 必需且未削弱

派单原指定在集成测试内预置草稿并断言恢复；作者改为扩展 e2e 192/196，超出点名的单文件，并在报告 §8:84 作「落点偏差登记」。本审判断：

- **必要性**：草稿是纯会话态（`src/web/shell/store.js`），集成测试不运行 UI——二审 M6S-E01 原文亦指出「新增 SUP-11 集成测试没有运行 UI」。「提示可见期间草稿已恢复且对应结果已应用」的运行证据只能在运行 UI 的 e2e 层产生；若强留在集成层只能模拟 UI 行为充当证据，反而违反证据真实性。故该改动是 E01 的**必需**落点，且偏差如实登记、非静默越界。
- **未削弱原有断言**：

| 项 | 结果（`D:/tmp/m6r2_compare.py` / `m6r2_compare2.py` 独立复算） |
|---|---|
| 原 5 例是否全在 | 全在，标题逐字相同；起始行 57/81/114/125/167（原 56/80/113/124/166，整体 +1 平移） |
| 原版断言在现件中缺失 | **0** |
| 现件新增断言 | **5**（草稿预置 2 组 + 恢复并应用 3 组） |
| 原版 75-165 行 → 现件 76-166 行逐行比较 | **mismatch=0**（用例 1—4 字节一致） |
| 192/196 用例原断言 | 0 删除；自动退出、提示文本/位置、不滚动不抢焦点、3 秒消失全保留（§1 表） |

判断：**E01 必需、断言只增不减、原用例零削弱**。不新增发现。

---

## §4 守恒

| 件 | 登记值（SHA-256 前 16 / B） | 本审 `sha256sum` 复算 | 判定 |
|---|---|---|---|
| `artifacts/B03/fill.json` | `a63049c9f4f69ab1` / 338597（r1 §0） | `a63049c9f4f69ab1` / 338597 | ✓ 零变化 |
| `artifacts/B03/rule-table.md` | `1de4fef67a11a719` / 507273（r1 §0） | `1de4fef67a11a719` / 507273 | ✓ 零变化 |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv` | `a589ce6abdd00e3c` / 280299（r1 §0，与快照逐字节同） | `a589ce6abdd00e3c` / 280299 | ✓ 零变化 |
| `sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js` | `c2e1aee9f250f170` / 469175 | `c2e1aee9f250f170` / 469175 | ✓ 零变化 |
| `sup-11-...test.js`（改后） | `13eba57040125ed5` / 8344（报告 §8） | `13eba57040125ed5` / 8344 | ✓ |
| `exception-filter.spec.js`（改后） | `3260d07a6c131dee` / 13889（报告 §8） | `3260d07a6c131dee` / 13889 | ✓ |
| `evidence/m6-sup11.txt`（追加后） | `b1b067113a4198cc` / 2220（报告 §8） | `b1b067113a4198cc` / 2220 | ✓ |

- **全量 `npm test`（本审实跑）**：`ℹ tests 550 / pass 549 / fail 0 / skipped 1`——与 evidence 块4、报告 §8:101、r1 §4 完全一致。
- **无产品代码改动**：`git status --porcelain` 中大量 ` M src/**` 与 `??` 条目均为本轮之前的 B03 施工态；对全仓按 mtime 扫描「整改窗口 04:30 之后被写过的文件」共 47 个——作者侧恰 4 个（`sup-11-...test.js` 04:33:38、`exception-filter.spec.js` 04:34:13、`m6-sup11.txt` 04:35:56、`m06-build-report.md` 04:36:39，全为测试/证据/报告），其余 43 个为本审 e2e 实跑在 04:49 重生成的截图与 `.data/` 运行态文件；**`src/**` 命中数＝0**。抽样 `src/server/artist-panel/query.js`(11-08)、`stream.js`(11-08)、`src/web/shell/store.js`(11-09 18:44) 均早于整改窗口约 10 小时以上。三个改动文件在 `git status` 中均为未跟踪 `??`，不影响任何已提交基线。作者 §8:80 自证「零产品代码改动」成立。

**守恒成立。**

---

## §5 五项表态（仅就两条阻断的整改）

1. **功能完整**：M6S-E01 缺口分支（真实清零自动退出 → 提示期间草稿恢复并应用）现有真实 UI 运行证据（e2e 192/196 预置→真实端点触发→提示可见期间断言恢复并应用，5 passed / 40 passed 绿）；M6S-E02 快照比对补全为全字段，注入 A/B 证明非法改写不再可漏检。两条阻断均闭合，SUP-11 验收断言（DECISION_LEDGER:122）在正确分层上被满足。
2. **模块化**：e2e 只经页面可观察行为与真实 HTTP 端点；集成只经仓储公开面与域事件记录器；草稿会话态与领域零写入分置两层、文件头如实注明分工；注入验证仅在 `D:/tmp` 临时副本跑。未新增跨层依赖。
3. **禁止补丁套补丁**：零产品代码改动；补强都是既有断言职责内的补全（比对补字段、用例补分支），未新建第二套快照/第二套恢复逻辑；`reviewSnapshot` 单一定义、报告旧段未改、§8 为追加。
4. **禁止给不存在的东西加判定**：未为集成层虚构草稿断言（无 UI 载体即不在该层断言，偏差如实登记）；注入仅用于审核取证、临时副本不落盘，不构成产品公开面或不可达分支。
5. **必须留下良好的修改空间**：改动集中在 1 个 e2e 用例内插断言 + 1 个集成断言块补字段 + 1 个证据追加段；列清单以迁移 008 为单一事实来源，`reviewSnapshot` 一处定义，未重复表示。

五项在本轮整改范围内均成立。

---

## §6 发现登记

- 本审**无新增阻断或非阻断发现**，`M6R2-E01` 起编号段空缺（n=0）。
- 前序闭合项：r1 的 **M6R-E01**（CSV 快照字节数 279513 → 实为 280299）已由报告 §8:106-108「勘误登记」闭合，二审 r1 §30 亦独立确认且登记哈希正确；**M6R-E03**（报告 §3 未点名「草稿恢复并应用」子条款）演进为二审 M6S-E01，已由本轮 §1 闭合。
- 二审 r1 §28 的运行限制（沙箱 EPERM 未实跑）已由本审 §1/§4 实跑补齐，不计作产品缺陷。

---

## §7 结论

两条阻断 M6S-E01、M6S-E02 均已由整改 r1 在正确分层上闭合，且各有本审独立实跑证据（单测 1 pass、单 spec 5 passed、全域 e2e 40 passed、全量 npm test 550/549/0/1、注入 A/B 对照）。范围核对判定扩展改动为 E01 必需且未削弱原有断言（0 删除 / 5 新增 / mismatch=0）。守恒成立：fill/CSV/冻结件等 4 件哈希零变化、3 个改动文件哈希与登记逐一吻合、`src/**` 在整改窗口零写入。五项判据在整改范围内同时成立。可回二审复评（候选字节相对二审 r1 已变，按协作细则属内容层，应回一审 PASS 后再二审——本审即该内容层一审）。

FINAL: PASS/0
