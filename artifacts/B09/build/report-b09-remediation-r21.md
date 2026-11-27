# B09 施工整改 r21（N22：入口表未随 r20 改动更新）

## 结论

B09_REMEDIATION_R21: DONE 1 / PARTIAL 0

## 一、N22 表更新

入口表脚本重写为从当前代码扫描枚举，不再含人工维护的入口清单或写死的请求判断：

- 脚本：`artifacts/B09/build/entry-table-r19.mjs`（11786 B，269 行，SHA256 `ACBE2909B4BE2537C34F13CB337DD94859DDB26AB3C2485EFDF2084EB022757E`）
- 输出：`artifacts/B09/build/entry-table-r19.out.txt`（15627 B，101 行＝表头 2 ＋ 99 个入口/函数行，SHA256 `8E88C659222DD5AEA3E40CBAE7A9464946D889662BDDDA0CC3661ABE9A0B060A`）
- 变化可查：脚本 SHA `613D93468AF8233D0C52927AEE4DC975996D0B9E9EF0D331964078122126EDF0`（5158 B，r19 手工清单版）→ `ACBE2909…757E`（11786 B）；输出由 r19 报告内嵌 21 行改为独立文件 99 行。
- 扫描面：`src/web/artist-panel/**`、`src/web/misc-search/**`、`src/web/main.js`

本轮覆盖的入口（均为脚本扫描结果，非手写）：

| 入口/函数 | 文件:行 | 来源 | 请求 |
|---|---|---|---|
| messageText | src/web/artist-panel/ArtistPanel.vue:178 | 模板 message 绑定 | 否 |
| onConfirmed | src/web/artist-panel/ArtistPanel.vue:300 | 模板事件 | GET /api/artist-panel @src/web/main.js:107（经注入 refresh） |
| fetchOpenItems | src/web/artist-panel/ArtistPanel.vue:309 | 直接请求 | GET /api/review/items?status=open @ArtistPanel.vue:310 |
| selectionFeedback | src/web/artist-panel/ArtistPanel.vue:337 | 被入口调用 | 否 |
| onSelect | src/web/artist-panel/ArtistPanel.vue:341 | 模板事件 | POST /api/artists/${artistId}/selection @panel-selection.js:25（经 writeSelection）；GET /api/artist-panel @main.js:107（经注入 refresh） |
| onSelectBatch | src/web/artist-panel/ArtistPanel.vue:351 | 模板事件 | POST /api/artists/${artistId}/selection @panel-selection.js:25（经 writeSelection）；GET /api/artist-panel @main.js:107（经注入 refresh） |
| onScrolled | src/web/artist-panel/ArtistPanel.vue:406 | 模板事件 | 否 |
| focusNextException | src/web/artist-panel/ArtistPanel.vue:420 | 被入口调用 | 否 |
| writeSelection | src/web/artist-panel/panel-selection.js:21 | 直接请求 | POST /api/artists/${artistId}/selection @panel-selection.js:25 |
| confirm | src/web/artist-panel/SearchCandidates.vue:82 | 直接请求 | POST /api/binding-candidates/${candidateId}/confirm @SearchCandidates.vue:85 |
| refresh | src/web/main.js:106 | 直接请求 | GET /api/artist-panel @main.js:107 |

## 二、脚本改动

- 入口来源全部由代码扫描得出：模板 `@event` 绑定、生命周期钩子、`watch` 区域、直接 `fetch`、`session.*`／`this.*` 会话调用、`setPanel*` 写状态、`state.*` 写状态、`:message` 模板绑定；无 `ENTRIES` 数组、无 `sessionHit` 之类的写死判断（`rg -n "ENTRIES|onSubmit|onSelect|onScrolled|focusNextException|sessionHit" artifacts/B09/build/entry-table-r19.mjs` 无命中，EXIT=1）。
- 请求归因由调用图解析：同文件方法、ESM 具名 import、`import * as` 命名空间（`session.*`）、`props` 注入（父级 `refresh` → `src/web/main.js:106` 的 `fetch('/api/artist-panel')`）；解析不到时只列「未解析调用」，不臆造路径。
- 勾选写不再写死为「不发请求」：`writeSelection` 的 `fetch` 作为直接请求行出现（`panel-selection.js:25`），`onSelect`／`onSelectBatch` 经调用图归因到该行。
- 候选确认后的父级刷新作为独立副作用出现：`onConfirmed@300` 行给 `GET /api/artist-panel @main.js:107（经注入 refresh）`，`refresh@main.js:106` 另有独立行。
- r20 的提示位组合与勾选失败反馈自动入表：`messageText@ArtistPanel.vue:178`（来源「模板 message 绑定」）、`selectionFeedback@337`（来源「被入口调用」）。

## 三、表码一致性抽查（10/10）

| `文件:行` | 该行实际内容 |
|---|---|
| src/web/artist-panel/ArtistPanel.vue:178 | `messageText() {` |
| src/web/artist-panel/ArtistPanel.vue:300 | `onConfirmed() {` |
| src/web/artist-panel/ArtistPanel.vue:341 | `onSelect({ artistId, selected, event }) {` |
| src/web/artist-panel/ArtistPanel.vue:351 | `onSelectBatch({ artistIds, selected }) {` |
| src/web/artist-panel/ArtistPanel.vue:406 | `onScrolled({ top, delta }) {` |
| src/web/artist-panel/ArtistPanel.vue:420 | `focusNextException(before, after) {` |
| src/web/artist-panel/ArtistPanel.vue:310 | `fetch('/api/review/items?status=open')` |
| src/web/artist-panel/panel-selection.js:25 | `const res = await fetch(`/api/artists/${artistId}/selection`, {` |
| src/web/artist-panel/SearchCandidates.vue:85 | `fetch(`/api/binding-candidates/${candidateId}/confirm`, { method: 'POST' })` |
| src/web/main.js:107 | `return fetch('/api/artist-panel')` |

## 四、回归

本轮只改记录层（脚本与输出），产品代码零改动；`src/web/misc-search`、`src/server/misc-search`、`tests/**` 无新增或修改。

| 项 | 命令 | 实际输出 |
|---|---|---|
| 525 单面 | `node --test --test-timeout=60000 <9 个 525-*.test.js>` | `tests 42 / pass 42 / fail 0` |
| B09 定向 | 39 文件（`tests/unit/misc-search`＋`tests/unit/web 52[2-6]-*`＋`tests/integration/misc-search`） | `tests 168 / pass 168 / fail 0` |
| 体积 | 相关脚本/输出 | `entry-table-r19.mjs 11786 B`；`entry-table-r19.out.txt 15627 B`；均未进入产品代码目录 |

## 五、五项表态

1. **功能完整**：N22 的终态 1—4 均有可运行证据：脚本扫描产出 99 行（§一），覆盖勾选／候选刷新／相邻定位／待办／滚动（§一表）；10 行逐行命中（§三）；SHA 变化可查（§一）。
2. **模块化**：脚本只读源码，不新增产品模块、不改 import 边、不新增状态下；入口来源是模板绑定与调用图，不是人写清单。
3. **禁止补丁套补丁**：旧的 `ENTRIES` 手工清单与 `sessionHit` 写死映射已整体删除并由单一扫描实现替换，无第二份入口表并存（`rg` EXIT=1）。
4. **禁止给不存在的东西加判定**：解析不到的调用只列为「未解析调用」，不推断路径；不写死「是否发请求」，由 `fetch`／`writeSelection`／调用图实际边决定。
5. **良好的修改空间**：入口新增或改名后脚本重跑即更新；表与脚本各自落盘并有 SHA，报告只引用输出，不复制第二份事实表。
