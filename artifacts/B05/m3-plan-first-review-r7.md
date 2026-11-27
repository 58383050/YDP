M3_PLAN_FIRST_REVIEW: FAIL/1

# B05 M3 施工方案 · 一审 r7（复审 v7）

审核对象：`artifacts/B05/m3-plan.md`（v7，344 行）
上一轮：`artifacts/B05/m3-plan-first-review-r6.md`（B1/B2/B3 + O-01…O-07）
义务判据：`D:\tmp\b05-m3-obligations.md`（41 条逐句原文）
日期：2026-11-16　判据回原件与现存代码，不以方案自洽代替。

---

## §1 三件事逐项判定

### 1.1 B1（`seekRequest.version`）是否闭合

| 判定项 | 结论 | 依据 |
|---|---|---|
| 是否覆盖「排队期间用户刷新」 | **是** | `submit` 写 `version: 当前 wf.version`（§5.2 L185）；watch 首步校版本（L186）；排队重放前「按同一版本校验」（L188）；`seekTo` 早退另清（L189）。刷新只递增 `version`、不换文档（`snapshot.js:42/46`、`routes.js:80`），故旧 `version` 必与新 `wf.version` 不等 → 清请求并提示，不会重放。 |
| 重放前的版本校验是否真拦住旧意图 | **是** | 重放调用的是同一个 `seekTo`，其 `ownerVersion` 在调用时取当前值；若版本已换代，重放前的校验已先清空 `seekRequest`，`watch pendingPage` 的 `if (seekRequest)` 判空即不重放——两道判据串联，非单点。 |
| 与 `pendingPage` 守卫是否打架 | **否** | 重放发生在 `pendingPage` 归零之后，`WaterfallPage.vue:178` 放行；`latest-wins` 只覆盖 `seekRequest`，不碰 `pendingPage`。 |
| 结论 | **闭合** | 版本单调性是该方案的隐含前提，见 O-05。 |

### 1.2 B2（去 `null` 分支、「以协议保证替代分支」）是否闭合

| 判定项 | 结论 | 依据 |
|---|---|---|
| 六处死分支是否删净 | **未删净（见 §2 B1）** | 已删：`applyView` 映射（§4.2 L124）、模板 `pageCount === null ||`（L124）、`resolveTarget` 的 `unknown`（L177—178）、§2 的非空说明（L43）、§6 113／114 的 null 表述（L273—274）。**未删**：§5.2 不变量 L196 仍写「空结果：无合法末页，`resolveTarget` → `unknown`」，而 L177 的返回类型已无 `unknown`。 |
| 「以协议保证替代分支」是否成立 | **成立，但只对「总数未知」成立** | `pageCountKnown` 唯一写点 `snapshot.js:51` 恒 `true`（`grep -rn pageCountKnown src/ tests/` 无 `false` 写入），故「末页未知」态确不可达，不需要 `depends` 登记——登记反而会声称存在未实现段。**但「空结果」不是「总数未知」**：`paging.js:7—9` `pageCountOf(total) = max(1, ceil(total/40))`，空集合得 `pageCount=1`，`resolveTargetPage(1,{pageCount:1})` 返回合法页 1（`paging.js:31—35`），跳页会「成功」落在一个没有作品的第 1 页。协议保证的是「页数已知」，不能替代「空集合无合法页」这一判定。 |
| seq 114／121 是否仍有可运行断言 | **否（就空结果而言）** | §6 114 L274 仍断言「空结果不可跳，显示无结果态而非「第 1 页已到末页」」，但 v7 的契约里已没有任何机制判「空」：`resolveTarget` 只剩 `ready|clamp`，`pageCount` 恒为 ≥1，空集合与服务端 `seek` 都返回页 1。断言无落点。 |
| 结论 | **部分闭合** | 「未知总数」处理正确；「空结果」随 `unknown` 一并被删掉，见 §2 B1。 |

### 1.3 B3（§2 按字段分列写入方）是否闭合

| 判定项 | 结论 | 依据 |
|---|---|---|
| 与 §5.2 是否一致 | **一致（主矛盾已消）** | §2 L34：`TopBarInfo` 只读、`PageInput` 只写 `seekRequest`、`WaterfallPage` 只写 `page`/`pageCount`（经 `setWaterfallView`）；与 §5.2 L185、§4.2 L121／L124 三处对齐，不再有「只读 vs 只写」的相反表述。 |
| 是否遗漏清理写入方 | **遗漏（观察 O-02）** | §5.2 L186／L189／L191 三处由 `WaterfallPage` 清 `seekRequest`；§2 写「各键写入方各自唯一，互不交叉」，未记这一写入点。不影响行为判断，但该行自称机检口径，字面不成立。 |
| 结论 | **闭合** | 主矛盾消除；残留一处措辞，见 O-02。 |

### 1.4 全案可交施工性

| 检查项 | 结论 | 依据 |
|---|---|---|
| 41 条断言齐全 | **是** | `sed -n '262,308p' … \| grep -c '^| [0-9]'` = **41**；§1 分组 14＋16＋5＋2＋1＋3 = 41；无漏条、无重复 seq。 |
| 13 新建文件有消费方 | **是（1 处标注与 §3 不一致）** | 12 个消费方明确；`lifecycle/routes.js` 在 §4.1 标 `exit-flow.js`，在 §3 行 7 标 `http/routes.js`（并注「HTTP 调用方为 `exit-flow.js`」）——同一事实两处不同，见 O-03。 |
| 7 增量文件有消费方 | **是** | `main.js`／`App.vue`／`store.js`／`theme.js`／`tokens.json`／`WaterfallPage.vue`／`SourceButtons.vue` 均有既有调用点。 |
| 4 项 `depends` 覆盖未交付段 | **是** | 456/458→`@B06`；109→`@B06`；85→`@B05/M4`；461/463→`@B12`。M3 范围内其余 seq 均本批交付。 |
| `POST /api/exit` 伪代码与清理清单是否重复 | **否（已合并）** | §5.4 伪代码只留「请求体/响应/防重入」并指向「实际清理动作见下方「清理清单」」（L220）；清理清单只写两件事与三条不新增，未见第二份步骤表。 |
| 全案结论 | **不可交（1 处阻断）** | 见 §2 B1。 |

---

## §2 阻断（1）

### B1｜`unknown` 删除后「空结果不可跳」失去落点；§5.2 不变量仍在引用已删分支

**方案原文位置**：§5.2 L177—178（`resolveTarget(page, pageCount) -> {kind:'ready'|'clamp'}`，注释「无 unknown 分支」）、L196（不变量「空结果：无合法末页，`resolveTarget` → `unknown`，UI 显示不可跳，不造第 0/1 页（seq 114、118）」）、§6 L274（114 断言「空结果不可跳」）。

**原件义务原文（seq 114 / G-CAND-121）**：「对于当前筛选合法列表被完全确定为空的情况无合法最后页，不制造第0页/第1页假目标。」（seq 118 同旨：「无页时显示无结果不造假页」。）

**现存代码事实**：`src/server/waterfall/paging.js:7—9` `pageCountOf(total) = Math.max(1, Math.ceil(total / PAGE_SIZE))`——空集合得 `pageCount = 1`；`paging.js:31—35` `resolveTargetPage` 对 `pageCount=1` 的请求页 1 返回 `{page:1}`；`snapshot.js:50` `pageCount: pageCountOf(sortedCards.length)`。即空集合在协议层表现为「共 1 页」，服务端 `seek` 会正常返回一个 `items: []` 的第 1 页。

**后果**：① 契约自相矛盾——L177 的返回类型没有 `unknown`，L196 却要求 `resolveTarget → unknown`；② 按 v7 契约实现，用户在空结果视图输入 1 提交，`resolveTarget` 返回 `ready`，服务端返回空页 1，页面「成功」停在一个没有作品的第 1 页——正是原件禁止的「制造第 1 页假目标」；③ §6 L274 的「空结果不可跳」在本契约下没有可执行判据，断言不可运行。

**判据**：最高要求 1（义务段有原文、无落点、断言不可运行）＋最高要求 5（同一事实在 §5.2 签名与 §5.2 不变量两处相反）。

**修法要求**：把「空集合」与「总数未知」分开处理，二选一——① 在 `resolveTarget` 增加**仅针对空结果**的分支（例如 `{kind:'empty'}`，判据为「已加载首页且 `items.length===0`」），UI 显示不可跳；② 若判定该判定属服务端，则须在 M1 `head()` 增加可区分「空集合」与「1 页有内容」的字段（属 M1 变更，须另立批次并登记 `depends`），M3 不得在无该字段时自行推断。同时把 §5.2 L196 与 §6 L274 改成与所选方案一致的表述，删掉 `unknown` 字样。

---

## §3 观察

| 编号 | 观察 | 建议 |
|---|---|---|
| O-01 | **v7 合并留下的重复残迹（用户第 3 问）**：§4.2 L124 `WaterfallPage.vue` 行在表格单元闭合的 `|` 之后又多出「`|新增 watch seekRequest.seq（含排队语义）。**局部 pendingPage 与其守卫保持不变** |`」——同一句在本行出现两次，且使该行变成三列（表头两列）。两处措辞不完全相同（前者「含版本校验与排队」、后者「含排队语义」），属「同一事实两处写」的字面残留。 | 删去闭合 `|` 之后的整段重复文本，保留前半句。 |
| O-02 | §2 L34 未记 `WaterfallPage` 对 `seekRequest` 的**清理**写入（§5.2 L186／L189／L191 三处），与同行的「各键写入方各自唯一，互不交叉」字面不符。 | 补一句「`seekRequest` 由 `PageInput` 写、`WaterfallPage` 清（唯一清理点）」。 |
| O-03 | `lifecycle/routes.js` 的消费方两处不同：§4.1 表写 `exit-flow.js`，§3 行 7 写 `http/routes.js`（附注 HTTP 调用方为 `exit-flow.js`）。§3 的写法正确。 | §4.1 改为 `http/routes.js`，并保留「HTTP 调用方 `exit-flow.js`」。 |
| O-04 | `page-input-model.resolveTarget` 的 `page > pageCount → clamp` 与 M1 `paging.js:31—35` 的 `resolveTargetPage` 是同一规则的两份实现；`paging.js:1—3` 明写「seq 112/113/114 服务端唯一权威实现点」。删除 `unknown` 后，该函数在客户端已无独有语义。 | 删除 clamp 分支（提交原页码，服务端夹取），仅保留空结果判定（见 B1）；或注明它不参与提交、只用于提示——但后者仍是同规则第二处表示。 |
| O-05 | `seekRequest.version` 的身份依赖「同一组件生命周期内文档不变、版本单调」这一未写明的隐含前提：`WaterfallPage.vue:94` 的 `init()` 只在 `created` 调一次，新文档 `version` 从 1 起（`snapshot.js:46`）。若 watch 写成 `immediate: true` 或将来新增重建文档的路径，旧 `seekRequest.version=1` 会与新文档 `version=1` 撞号而重放。 | 写明 watch 非 `immediate`，或在 `init()` 成功提交时清 `seekRequest`。 |
| O-06 | §4.2 L121 写 `pageCount` 初值「取 `WaterfallPage.vue:68` 现值」（即 `0`），与 §2 L43「`pageCount` 恒为已确证正整数」字面冲突（首屏前哨值 0）。 | 注明「0 仅为首屏提交前的哨兵值，`applyView` 后恒为正整数」。 |
| O-07 | 正向：退出伪代码已合并（§5.4 L220 指向清理清单，无第二份步骤表）；`null` 分支在 §4.2／§5.2 签名／§6 113/114 已删净；41 行断言齐全；`depends` 4 行覆盖全部未交付段；13 新建 + 7 增量均有消费方。 | 保持。 |

---

## §4 五项逐条表态

1. **功能完整——不成立。** B1 使 seq 114／118 的「空集合不造第 1 页假目标」失去实现落点，§6 L274 的对应断言不可运行；其余 40 条断言与原件对得上，41 行无漏条。
2. **模块化——本条无阻断。** 下沉段实测 2371 B、`main.js` 19923 B，净减约 1.8—1.9 KB；13 新建 + 7 增量均有消费方；`http/routes.js` 为装配唯一处、`main.js` 仍为唯一组合根；未新增超限文件或第二组合根。
3. **禁止补丁套补丁——未发现。** v7 三处改动（`version` 身份、删 `null` 分支、§2 分列）均为同一契约内的收敛，未新增覆写层、旁路或兼容垫片；退出伪代码由「四步＋清单」合并为「清单唯一」，是减法。
4. **禁止给不存在的东西加判定——本轮无新增违反。** `null`／`unknown` 死分支已删净（唯 L196 为删除残迹，归 B1 与要求 5）；`getExecutors` 已删、`preview` 未开 `resolveKey` 分支、未新增 `stop` 面，方向均正确。
5. **必须留下良好的修改空间——不成立。** B1：同一函数在 §5.2 签名（无 `unknown`）与 §5.2 不变量（要求 `unknown`）两处相反；O-01：同一句在 §4.2 同一行重复两次；O-03：同一消费方在 §3 与 §4.1 两处不同。

**结论**：`FAIL/1`——B1（空结果保护随 `unknown` 删除而丢失，且不变量仍在引用已删分支）。修法二选一（客户端空结果分支，或 M1 增字段并另立批次）并同步 §5.2 L196 与 §6 L274 后可进 r8；本轮不构成放行，不写「可交施工」。

**审核边界**：只读文档审核，未修改 `src/`、`tests/`、`ledger/` 与方案文件，未提交，未使用 `--no-verify`，未运行 gate（文档轮不要求）；未引用旧工程、旧补丁链或 tag `pre-redo-2026-11-03`；判定均回原件义务与现存代码（`paging.js:1—9/31—35`、`snapshot.js:42/46/50/51`、`routes.js:80`、`WaterfallPage.vue:94/178/190`），未以方案自洽代替核对。
