# B09 施工整改 r17
## N17 · 删除零调用委托
整改前（一审原命令）：
```
src/web/artist-panel/ArtistPanel.vue:276:    identifyByUrl(url) {
src/web/artist-panel/ArtistPanel.vue:277:      return search.identifyByUrl(this, url);
src/web/artist-panel/ArtistPanel.vue:286:      return search.applySearch(this, term, focusId);
```
整改后：`rg -n "identifyByUrl\(|\.applySearch\(" src --glob '!src/web/misc-search/artist-search.js'` → 无输出（EXIT=1）；`ArtistPanel.vue` 模板与 `src/web/**/*.vue` 均无 `$refs` 形式引用。
保留的委托均有生产消费：`submit`←`onSubmit:271`；`beginSearch`←`enterException:319`；`onFocusRequest`←`created:239`；`focusSingleHit`←模块 `host.$nextTick`；`clearSearch`／`retry`←模板 `@clear`／`@retry`；`restoreSearch`←mounted `:250` 与 `leaveException:334`。
未使用 import 复核（`D:/tmp/b09-fx17/import-usage.mjs`）：`clearExceptionNotice=1`、`getPanelUi=1`、`onReviewChanged=1`、`setPanelMode=3`、`setPanelPopover=4`、`setPanelSearch=1`、`setPanelSort=1`、`setViewingArtist=1`、`showExceptionNotice=1`、`buildEntries=1`、`exceptionIdSet=1`、`filterRows=1`、`mergeSearchIds=1`、`nextExceptionTarget=1`、`popoverEntry=1`、`sortRows=1`、`uidMatchIds=2`、`writeSelection=2`、`onArtistFocus=1`，`search.` 8 处。
## 改动面（r16+r17 全部留存改动，逐文件）
- 新增 `src/web/misc-search/artist-search.js`
- 修改 `src/web/artist-panel/panel-model.js`（移除 `asHttpUrl`）
- 修改 `src/web/artist-panel/ArtistPanel.vue`（检索委托迁出；r17 删 `identifyByUrl`／`applySearch`）
- 新增 `tests/unit/web/525-artist-draft-restore.test.js`
- 新增 `tests/unit/web/525-search-bind.js`
- 修改 `tests/unit/web/525-artist-entry-ownership.test.js`
- 修改 `tests/unit/web/525-artist-focus.test.js`
- 修改 `tests/unit/web/525-artist-focus-lifecycle.test.js`
- 修改 `tests/unit/web/525-artist-search-ownership.test.js`
- 修改 `tests/unit/web/525-artist-submit-form.test.js`
- 修改 `tests/unit/web/artist-panel-model.test.js`（仅 `asHttpUrl` import 行；r16 已登记的范围说明）
- 新增 `artifacts/B09/build/report-b09-remediation-r16.md`
- 新增 `artifacts/B09/build/report-b09-remediation-r17.md`
## 回归
| 项 | 命令 | 实际输出 |
|---|---|---|
| 525 用例 | `rg --files tests/unit/web -g "525-*.test.js"` 展开（7 文件）→ `node --test` | `tests 32 / pass 32 / fail 0` |
| B09 定向 | `rg --files tests/unit/{misc-search,web} -g "52[2-6]-*.test.js"` ＋ `tests/integration/misc-search/*.test.js`（37 文件） | `tests 158 / pass 158 / fail 0` |
| B03 侧栏 | `rg --files tests/unit/web -g "*artist*" -g "*panel*" -g "525-*" -g "526-*" -g "store.test.js"`（17 文件） | `tests 56 / pass 56 / fail 0` |
| 全量 | `node --test --test-timeout=60000` | `tests 1572 / pass 1571 / fail 0 / skipped 1` |
| 体积 | 11 扩展名递归 | `CODE_COUNT=0`；`ArtistPanel.vue` 15808 B（整改前 15987，−179） |
以上与整改前全量 `1572/1571/0/1` 完全一致。
## 五项表态
1. 功能完整：N17 两条 `rg` 无命中，全部回归 0 fail（命令与输出见上）。
2. 模块化：组件只保留有生产调用的委托；检索实现仍在 `artist-search.js` 单模块，无新增 `@state-holder`，单文件 15808 B。
3. 无补丁套补丁：两处公开面直接删除，未留注释版或兼容转发；`submitSearch` 仍是唯一形态分派。
4. 无多余判定：本轮正是清除「无调用方公开面」；删除后 `rg` 复核无未使用 import、无残留引用。
5. 修改空间：只删不改语义，−179 B；检索改动面仍集中在该模块与其委托。
本轮未写入任何 `D:/tmp/b09-second-r8-independent/**` 或审核资产，仅使用 `D:/tmp/b09-fx17/import-usage.mjs` 探针。

B09_REMEDIATION_R17: DONE 1 / PARTIAL 0
