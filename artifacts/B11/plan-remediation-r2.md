# B11 施工方案 · 整改 r2 报告

被改文件：`artifacts/B11/plan.md`（唯一候选）。基线：`D:\tmp\b11-r2-before.md`（36498 B / SHA-256 `df7e0f60ea8161f64f2953ecba862327a848053b3aad3adb94f8d63bebd00eea`，与派单指纹逐字一致）。判据来源：`artifacts/B11/plan-first-review-r1.md`（FAIL/2：E1、E2；观察 O1—O5）。O1（DONE 行自指口径）与 O5（依赖口径声明）按派单不动。

## E1（阻断）闭合 · seq 7 第 6 分段漏句

义务原文（seq 7 第 3 句）：「这不是撤销源站收藏夹的公开只读浏览或其他信息抓取；若它们在已有GM业务中有独立决定，仍以已有Locked为准。」

**改在哪几行**（两处，均已落盘）：
1. §6 作用域边界块原 L163—172 九条之后补第 10 条独立边界句（现 L173）：「源站收藏夹的公开只读浏览与其他信息抓取不在本批撤销范围；若它们在既有 GM 业务中另有独立决定，以既有 Locked 为准（seq 7 第 3 句）。」边界块为无序短横列表、方案内无「九条」字样引用（改前 `rg -n "九条|作用域|边界"` 实测仅 §7-5 的「五类」枚举与 §6 标题，无对边界块条数的 ordinal 引用），故无序号需同步。
2. §6-176① 从「路由 path 族 0 命中」改为「**写入语义**路由面 0 命中」，判定口径写死：仅对 `POST|PUT|PATCH|DELETE` 形态的路由注册匹配 path 族 `favorite|bookmark|vote|like`（写端点），`GET` 只读浏览路由不参与判定；随断言内联 1 条正例（只读 `GET` 收藏浏览路由命中禁族 → 不报）与 1 条反例（写收藏路由 `POST` 形态命中禁族 → 报）。②导出面原断言「导出键全部为 `fetch*` 读方法，无 `addFavorite|...|write*`」本身就是写语义判法，未动。

**怎么算**：路由注册面为表驱动 `{ method, path }`（实读 `src/server/library/routes.js:30-33` 形态）；断言遍历路由表，`method ∈ {POST,PUT,PATCH,DELETE}` 且 path 命中禁族 → 违规；`method = GET` 且 path 命中禁族 → 邻近不禁（作用域第 10 条），不报。

**红绿断言**：
- 绿（当前库通过）：`src/server` 全部路由文件对 `favorite|bookmark|vote|like` 族（不区分方法）实测 0 命中（`rg -n -i "favorite|bookmark|vote|like" src/server --glob "*routes*.js"`，exit 1），写语义口径下断言通过。
- 红（反例触发）：未来出现 `POST` 形态写收藏路由（如 `{ method: 'POST', path: '/api/xxx/favorite' }`）→ 写语义路由面命中 → 断言失败；对照正例：`GET` 形态只读收藏浏览路由即使命中禁族也不报，防止误伤他批按自身 Locked 新增的合法只读面。

**替代方案不采纳理由**：不新增跨批引用表来登记「只读浏览归他批」——作用域边界句＋写语义口径已在断言判定内表达同一事实，另立引用表是第二处表示同一事实（违反最高要求第 5 项），且与既有「断言不问出处」的负向判法重复。也不用「加一行散文说明」代替口径改动——散文不进判定，E1 的反例仍会命中。

## E2（阻断）闭合 · seq 8 第 7 分段漏句（选定 (a) 补可运行断言）

义务原文（seq 8 第 4 段子句 b）：「不把来源站热门/作品池另作后台自动抓取来源。」

**改在哪几行**：§6-177 原五条子断言（①路由族 ②ACTIONS ③TABS ④e2e testid ⑤不新建替代入口）之后追加第 ⑥ 条「抓取来源面缺席」断言（现该行末尾）。

**怎么算**：扫描面限定具名文件——来源登记权威 `src/server/crawl/source-order.js`（实读确认 `MAIN_SOURCE_KEYS = ['Y', 'P', 'D']` 为来源键登记唯一权威，其唯一读者为 `crawl/task-view.js`）＋ 适配器抓取目标枚举面 `src/server/platform/adapters/` 下五文件（`yandere.js`、`danbooru.js`、`konachan.js`、`pixiv.js`、`registry.js`；`registry.js` 为 `source_adapter` 登记表，`listStates` 枚举已登记来源与 `target_domain`）。判法＝五文件代码面（跳过注释与数据词典）对 `popular|pool|ranking|hot` 族 0 命中，且 `MAIN_SOURCE_KEYS` 精确等于 `['Y','P','D']`。抓取目标只来自已管理画师抓取范围（`crawl/startup.js` 消费 `artist_fetch_scope`），不存在热门/作品池目标枚举。

**红绿断言**：
- 绿（施工前实测通过）：`rg -n -i "popular|pool|ranking|hot" src/server/crawl/source-order.js src/server/platform/adapters/` exit 1（0 命中），`MAIN_SOURCE_KEYS` 恰为三主来源键 → ⑥ 通过。
- 红（反例触发）：把热门榜注册为抓取来源——`MAIN_SOURCE_KEYS` 加入热门源键，或任一适配器新增 popular/pool 抓取目标（端点/URL 构造），或 `source_adapter` 登记热门榜源 → 族扫描命中或键集不等 → ⑥ 失败。

**为何不选 (b)**：跨批承接要求实读他批已收口符号并登记三列（来源批次、符号、行号）；但「热门/作品池不作抓取来源」的承载面（来源登记权威＋适配器目标枚举）就在本批断言的可扫描范围内，缺的是缺席断言而非归属指针——选 (a) 直接给出可运行判据，且 (a) 落定后不留 (b) 的模糊表述（全方案无「由他批负责该句」字样，改前实测）。

## 观察闭合 O2 / O3 / O4（O1、O5 不动）

**O2 扫描面限定**（§6-28① 为范式，五处全部限定 `src/` 或指名目录）：
1. §6-1074①：`路由/UI 无…` → `src/`（路由注册面与 `src/web` UI 面）无 `shared-work|cross-artist|share-special`。
2. §6-1074②：`无图片分类字段/接口/UI（… 0 命中）` → `src/` 扫描无图片分类符号（族不变）。
3. §6-1074③：`无软件内删除原图端点/按钮（… 0 命中）` → `src/` 扫描无 `delete-original|remove-original`（族不变；`tests/integration/library/routes.test.js:104` FORBIDDEN 正则含该字面，限 `src/` 后不自伤）。
4. §6-1080②：`无 syncTitle|titleSync|title-sync 符号` → `src/` 扫描无该符号。
5. §6-1093②：文件缺席本已限 `src/web/waterfall`、`src/web/review`；符号扫描补 `src/` 限定（`compareMode|flicker|sideBySide|overlayOpacity`）。

**O3 散文校正**：§6 作用域缓存行改为「`fs.unlinkSync`（`platform/cache-governor.js:84`）只删缓存；`preview/cache.js` 为内存 LRU（`entries.delete`），不触盘」。实读依据：`cache-governor.js:84` 为全 `src/` 唯一 unlinkSync 位（`rg -n "unlinkSync" src/server/platform/cache-governor.js` 实测），`src/server/preview/cache.js` 为 Map＋`entries.delete` 的内存 LRU、无 unlink；原句误写 `src/web/preview/cache.js` 路径亦随之消除。

**O4 待依赖落账**（按 §1 依赖列与 §6 L157 全局口径）：
1. §6-28④：`POST /api/exit` 仍在（可测）保留；「@B06 失败持续重试段引用其证据」改为「@B06 失败持续重试段＝待依赖，@B06 收口后引用其证据」。
2. §6-40③：Q280 启动恢复（`crawl/startup.js#register`）可测保留；「@B06 下载重试仍在」改为「@B06 下载重试＝待依赖，@B06 收口后引用其证据」。

**O1**：DONE 行自指口径一审 r1 已复核自洽（36498−109=36389 B / 213 行 / `23b4c690…`），不改。**O5**：方案 L157 依赖声明与 BATCH_PLAN 依赖面保持原样，不改。

## 指纹与 diff 实测

**末行指纹（自指口径＝除末行指纹行外的整文件，方案 L212 声明）**：`PLAN_B11: DONE bytes=37543 lines=214 sha256=ca4f494c4b219e5e155970a8e89c197d67617809ad06afa7a68df338051cec30`。落定后字节面复测：正文 37543 B / 214 LF / SHA-256 逐字命中；整文件 37652 B / 215 LF / SHA-256 `c6920533a20b327918419bdcd09ec08d8fe0d0c94627030b4d87452bcbe315d8`。末行落定后候选未再改动。

**`git diff --no-index --numstat D:\tmp\b11-r2-before.md "artifacts/B11/plan.md"` 实测**：
```
10	9	"D:\\tmp\\b11-r2-before.md" => artifacts/B11/plan.md
```
10 增 9 删＝1 条新增边界句＋9 行原位改写，无删行丢失。hunk 归组（`git diff --no-index -U0` 实测 7 个 hunk）：

| hunk（基线行号） | 归属 |
|---|---|
| -167 +167（缓存行） | O3 散文校正 |
| -172,0 +173（新增） | E1 第 10 条边界句 |
| -176,2 +177,2（seq 7／8 两行） | E1 §6-176① 写入语义口径；E2 §6-177⑥ 抓取来源面缺席 |
| -179 +180（seq 28 行） | O4 §6-28④ 待依赖 |
| -181 +182（seq 40 行） | O4 §6-40③ 待依赖 |
| -187,3 +188,3（seq 1074/1080/1093 三行） | O2 五处扫描面限定 `src/` |
| -214 +215（末行） | 指纹层重算 |

改前 `rg -n "写入语义|MAIN_SOURCE_KEYS 精确等于|内存 LRU|＝待依赖|公开只读浏览|syncTitle"` 逐行复核：七处改动全部落位，无遗漏 hunk；未触碰已判成立面（16/16 seq 覆盖、52 义务段序、结构五项、§7 八条 `[选择]`、§1 行 27/28 依赖列）。

## 五项要求逐条表态

1. **功能完整**：E1 两件（边界句＋写语义口径＋正反例）、E2 选 (a) 落可运行断言（扫描面具名＋0 命中判法＋反例）、O2 五处、O3 一处、O4 两处全部落盘并逐条入账；两条阻断的绿态均在当前 `src/` 实测通过（路由禁族 0 命中；来源面五文件禁族 0 命中＋`MAIN_SOURCE_KEYS=['Y','P','D']`）。本报告不判 G 行终态——终态随 B00—B12 全部施工后的第二段统一执行。
2. **模块化**：改动只落在方案文档的断言口径与扫描面声明，不新增模块、不新增依赖边；E2 ⑥ 指名扫描面（`source-order.js`＋`adapters/` 五文件）与来源登记唯一权威对齐，消费方（测试）只认导出常量与文件面，不深引用内部字段。改法自证：无新增 `extends`、无新增全局可变状态持有者。
3. **禁止补丁套补丁**：E1/E2 均修在断言判定口径与缺席判据本处，不是在旧断言外套旁路或豁免层；O3 是把散文改到与实读一致（`cache-governor.js:84` 一处 unlinkSync），不是新增第二处表示。改法自证：同一事实（只读浏览不禁、热门池不作抓取来源）在方案内仍只有断言一处权威表示。
4. **禁止给不存在的东西加判定**：E1 写语义口径收窄判定面（GET 只读路由不再参与判定），不新增判定对象；E2 ⑥ 的扫描面全部实读存在（五文件＋`MAIN_SOURCE_KEYS` 导出常量），反例描述的是「断言会拦截的未来改动」，不预建任何回退分支或空壳面。改法自证：无无调用方的公开面、无不可达分支。
5. **必须留下良好的修改空间**：E2 ⑥ 只在既有 seq 8 行内追加一条子断言；O2 只在既有行内限定扫描面；后续他批按自身 Locked 新增只读浏览路由或新来源时，仅需其自身证据成立即可通过 B11 断言（写语义口径＋`MAIN_SOURCE_KEYS` 精确集不拦合法演进）；同一事实未在多处重复表示（diff 实测 10 增 9 删，全部归属上表）。改法自证：单点改动未牵连其他批次行文。

B11_PLAN_REMEDIATION_R2: DONE bytes=37652 lines=215 sha256=c6920533a20b327918419bdcd09ec08d8fe0d0c94627030b4d87452bcbe315d8
BODY: bytes=37543 lines=214 sha256=ca4f494c4b219e5e155970a8e89c197d67617809ad06afa7a68df338051cec30
