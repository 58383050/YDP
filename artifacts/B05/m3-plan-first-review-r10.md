M3_PLAN_FIRST_REVIEW: PASS/0（INCREMENTAL：v9 → v10）

- 对象：`artifacts/B05/m3-plan.md` v10 —— 371 行 / 38362 B / SHA256 前 16 位 `2531CA571ADE924F`（`wc -lc` → `371 38362`；`sha256sum | cut -c1-16` → `2531ca571ade924f`；首行 `# B05 M3 施工方案（薄规格）v10`）
- 上一轮：`artifacts/B05/m3-plan-first-review-r9.md`（`PASS/0`，观察 O-01…O-05）
- 本轮范围：只判 v9 → v10 的增量（r9 五条观察是否真落实、增量资格与完备性、是否引入新的同源重复或空面），并对未动项做守恒核对。**不重判已 PASS 的 41 行断言内容**，除非增量触及其承载句。
- 判据 = 项目最高要求（五项，见 §4 原文表态）

---

## §1 逐项判定

### 1.1 r9 五条观察是否落实（逐条对 `文件:行`）

| 观察 | v10 落点（实读原文） | 判定 |
|---|---|---|
| O-01 两条转调成功后各 `refresh()` 一次 | §4.2 L131：`onSelect` 收窄为转调 `panel-selection.writeSelection`（fetch 细节下沉），新增 `onSelectBatch` 同转调；**两者成功后各 `refresh()` 一次**（行勾选由服务端数据驱动，不刷新则勾选态不可见，r9 O-01） | **已落实** |
| O-02 删 `selectAll` | §5.5 L260：`// 不设 selectAll：Ctrl+A 直接调 selectableIds(entries)，恒等包装无独立语义（r9 O-02）。`；`grep -n selectAll` 全文仅 L7（修订史）与 L260（负向声明），无调用残留 | **已落实** |
| O-03 `selectableIds` 改数值型 | §5.5 L252：`selectableIds(entries) -> number[]`，同行注明「**数值型，与 panel-model 的 row.artistId 同型**」，L253 续「不含 society 行（r9 O-03：不做 String/数值混用）」 | **已落实** |
| O-04 鼠标语义不参与改键 | §5.5 L269—270：`// Shift+Click / Ctrl+Click 在此只为「默认键位表完整」登记，是**固定鼠标语义、不参与改键**；改键只作用于键盘项（list 的 Ctrl+A、pageInput 各项）（r9 O-04）` | **已落实** |
| O-05 §3 行 10 补消费方 | §3 L65 行 10 消费方：`PanelList.vue`（选集合/范围/切换）、`ArtistPanel.vue`（写入转调）——与 §4.1/§4.2 的两方归属一致 | **已落实** |

五条**逐条**落实，无一条只改措辞不改事实。

### 1.2 增量资格与完备性

**只动五处，且改动形状与「+3 行」自洽**：

- 行数 368 → 371（**+3**），字节 37407 → 38362（**+955**）。
- 三处为**同行改写**（不增行）：§4.2 L131（`onSelect` 收窄＋`onSelectBatch`＋刷新句）、§5.5 L252—253（`string[]`→`number[]` 并加同型说明）、§3 L65（消费方补 `PanelList.vue`）。
- 三行为**新增注释**：L260（`selectAll` 负向声明，1 行）、L269—270（鼠标语义说明，2 行）。
- 合计 +3 行、增量 955 B，与「五处、无结构性重排」完全对应；无段落搬移、无章节重编号。

**未动项守恒（逐项实读）**：

| 未动项 | 核对结果 |
|---|---|
| §2 L43 `seq 114/121` | 原文在，全文无 `114/119` 残留 |
| §5.2 L184 不设 `canCommit` | 原文在 |
| §5.2 L185 不设 `resolveTarget` | 原文在（越界夹取唯一实现 `paging.js:31—35`） |
| `isEmptyView` 单一谓词 | L128（§4.2）、L194（§5.2 watch）、L205（§5.2 不变量）、L300（§6 行 114）四处同读一个 computed，无第二处谓词 |
| §7.1 `depends` 四行 | 456/458→`@B06`、109→`@B06`、85→`@B05/M4`、461/463→`@B12`，行数与去向均未变 |
| §4.1 新建 / §4.2 增量 | `sed -n '75,118p' \| grep -c '^| \`src/'` = **14**；`'119,132p'` = **9**；合计 23 与 §4 标题一致 |
| §6 断言 41 行 | `sed -n '287,336p' \| grep -c '^| [0-9]'` = **41**，编号 85…1014 齐全无增删 |
| §1 分组条数 | 14+16+5+2+1+3 = **41**，与「合计 41」自洽 |

无新增 seq、无删除 seq、无 `depends` 增减——增量资格成立（只吸收观察，不改方案骨架）。

### 1.3 是否引入新的同源重复或空面

**(a) `refresh()` 两处 —— 不构成同源重复。** `refresh` 是 `ArtistPanel.vue:113` 的**父级注入 prop**（`refresh: { type: Function, default: () => Promise.resolve() }`），既有调用点已在 `:354`、`:362`、`:406`。v10 的「两者成功后各 `refresh()` 一次」是同一注入点的两个调用方；而 `writeSelection` 只回 `{ok, failed}`（§5.5 L257），**不承担刷新**，刷新职责仍只在组件层一处定义。两个事件源（`ArtistRow` 的 `select` 单项、`PanelList` 的 `select-batch` 批量）本就该有两个入口，不是同一事实写两遍。

**(b) 类型归一化 —— 未产生第二个归一化点。** `panel-model.js:83` 的 `rowKey: \`a${row.artistId}\`` 直接取服务端 JSON 的数值 `artistId`；服务端 `src/server/identity/routes.js:15—19` 的 `requireId` 以 `Number(params.id)` + `Number.isInteger` 归一，域内同为数值；`grep -rn "String(.*artistId\|Number(.*artistId" src/web/artist-panel src/server/identity` **无命中**（`ArtistPanel.vue:268/305` 的 `String(...)` 是检索词 `trim`，与 artistId 无关）。URL 模板里的 `${artistId}`（既有 `:399` 同一写法）属传输序列化，不是域内归一。

**(c) 空面 —— 无。** 删 `selectAll` 后无悬空调用；变更/新增的四个导出各有具名调用方：

| 导出 | 调用方 |
|---|---|
| `selectableIds` | `PanelList.vue` 根 `@keydown` 的 Ctrl+A（§4.2 L130 ＋ §5.5 L260） |
| `rangeIds` | `PanelList.vue` 行 `select` 的 `ev.shiftKey` 分流（§4.2 L130） |
| `toggleId` | `PanelList.vue` 行 `select` 的 `ev.ctrlKey` 分流（§4.2 L130） |
| `writeSelection` | `ArtistPanel.vue` 的 `onSelect` / `onSelectBatch`（§4.2 L131）；后者由 `select-batch` 事件驱动（§4.2 L130） |

**(d) 三处写入签名同型。** L252 `selectableIds -> number[]`、L254 `rangeIds(ids, anchorId, targetId) -> number[]`、L257 `writeSelection(artistIds, selected) -> Promise<{ok:boolean, failed:number[]}>` 全部数值型，锚点/目标跨类型失配退化为单点的风险已消除；`toggleId` 的类型标注见 §3 O-02。

### 1.4 本轮未判项（说明范围，不视为放行）

§6 的 41 行断言内容、§4 的 14+9 文件体积预算、§5.1—§5.6 的其余契约，均已在 r9 判为 `PASS/0`，v10 未改其承载句（§1.2 守恒核对逐项通过），故本轮不重判。**本报告只判「方案可交施工」，不构成 M3 功能已实现，也不构成 M3 收口。**

---

## §2 阻断

无。

五条观察全部落实（§1.1），增量只动五处且未动项守恒（§1.2），未引入同源重复、第二类型归一化点或空面（§1.3），未见新增阻断项。

---

## §3 观察

| 编号 | 观察 | 建议 | 是否阻断 |
|---|---|---|---|
| O-01 | **批量部分失败的显示滞后**：`writeSelection` 只在全部成功时回 `ok:true`，失败项以 `failed` 回传；§4.2 L131 只写「**成功后**各 `refresh()` 一次」，故 `ok:false` 时不刷新——已成功写入的项在 `entries` 上仍是未勾选态（服务端已变、UI 未变），直到下一次刷新才对齐。 | 批量在 `ok:false` 时也 `refresh()` 一次（失败项本就未落库，刷新只反映已成功项），提示改为「N 项勾选未保存」。 | 否。seq 85 义务段只要求「失败项如实提示且不改持久态」，未要求即时反映成功项；`PanelList` 的 `entries` 每次刷新由服务端重建，滞后不产生持久错态。 |
| O-02 | `toggleId(selected, id) -> Set/array`（§5.5 L256）未标 `id` 与返回元素类型。与 O-03 统一后的数值链并列时，读不出「集合元素同为数值」的约束。 | 钉为 `Set<number>`（或 `number[]`），与 L252/L254/L257 一致。 | 否。唯一调用方是 `PanelList.vue` 一处，行为由 §6 L291 断言钉住；标注松不构成第二个类型归一化点。 |

---

## §4 五项逐条表态

**1. 功能完整**——v10 未改任何 seq 的断言句与落点：§6 41 行齐全（编号 85…1014，`grep -c` = 41），§1 分组 14+16+5+2+1+3 = 41 自洽；五条观察的落点均有可运行判据（§6 L291 钉 Ctrl+A 范围／范围连选／单项切换／逐条写入／失败提示；§4.2 L131 钉转调与刷新）。**本报告只判方案可施工性，不构成 M3 功能已实现**；实现证据须在施工出口按 `文件:行`／用例名给出。

**2. 模块化**——`panel-selection.js` 是 seq 85 的唯一实现点（纯函数＋唯一写入），`PanelList.vue` 7361 → ≈10 KB、`ArtistPanel.vue` 18700 → ≈19100 B，均在 20000 B 以内；依赖单向（组件 → `panel-selection` 纯函数 → 既有 HTTP 端点），领域逻辑可脱离 UI 单测。增量未新增跨层引用。

**3. 禁止补丁套补丁**——写入仍走既有 `POST /api/artists/{id}/selection`（`ArtistPanel.vue:399` 是唯一实现，`src/server/identity/routes.js:25` 唯一路由），v10 明写「不新增批量端点：既有端点已是唯一写面」；无覆写、无旁路、无兼容层，也无后置修缮。

**4. 禁止给不存在的东西加判定**——已删的 `selectAll`（恒等包装）、`canCommit`、`resolveTarget`、`pageCountKnown` 分支、`'waterfall'/'other'` 空作用域，删除后均无残留调用（§1.3 a/c）；四个导出各有具名调用方；`refresh` 复用既有注入点，不新增公开面。

**5. 必须留下良好的修改空间**——五处改动三处同行改写、三行新增注释，不牵动其它文件；`artistId` 全链数值型单一表示（客户端 `panel-model.js:83` ↔ 服务端 `requireId`），无第二处归一；`isEmptyView`、`resolveTargetPage`、`pageCount` 写入方各自单点。

可交施工：无附加条件。
