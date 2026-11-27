# B09 整改 r22：入口清单以脚本输出为单一来源

> 状态（2026-11-24）：本单引用的 `entry-table-r22.mjs`（12,469 B）与 `entry-table-r22.txt`（15,634 B）已于 2026-11-24 撤回删除；正文保留为历史，**不再作为任何入口事实的来源**。

## 结论
本轮为记录层整改：产品代码未改，入口清单改由脚本输出单一承载；机读结论在末行。

## 脚本与输出
- 脚本：`artifacts/B09/build/entry-table-r22.mjs`（12,469 B，SHA256 `EC648707FE855E1FD2441BF3B81C38B5B5F0302C8D5EAC4402BC71AD212DED69`；r19 版 `ACBE2909…757E`，SHA 已变）。
- 输出：`artifacts/B09/build/entry-table-r22.txt`（15,634 B，101 行＝2 行表头＋99 行入口，SHA256 `A6072BFBAC782BB0497D0BED15DDDC1838B94EAD35A2CAE50BE23F55361C6BAD`；r19 版 `8E88C659…060A`）。
- 运行：`node artifacts/B09/build/entry-table-r22.mjs | Out-File -Encoding UTF8 artifacts/B09/build/entry-table-r22.txt` → `EXIT=0`，`LINES=101`。
- 枚举依据全部是代码扫描：扫描面 `src/web/artist-panel`、`src/web/misc-search`、`src/web/main.js`；入口来源取模板事件、生命周期、watcher、直接 `fetch`、会话状态写入、`:message` 绑定、同文件/import 调用图与父级注入（`refresh`）。脚本无人工入口清单。
- 方法/路径只取调用点字面量：`directRequestOf` 对 `fetch(` 做括号配平（跳过引号内文本），在完整实参窗口取 `method: '…'` 与首个路径字面量；无 `method` 才算 GET（fetch 默认语义）。修正后 `SourceManagerModal.vue` 四行为 `PATCH`(:174/186)／`DELETE`(:194)／`POST`(:204)。
- 覆盖项（提交、重试、重开恢复、异常清零、点击交接、相邻定位、滚动/分页、单/批勾选写、候选确认及刷新、浮层与异常进入、待办读取）均由脚本从当前代码枚举，逐行见输出文件，不在报告内复制。

## 表码一致性抽查
脚本输出行与源码逐行命中（10 行）：
- `openArtistTarget` `src/web/misc-search/open-artist.js:6` → `export function openArtistTarget(target) {`
- `submit` `src/web/artist-panel/PanelHeader.vue:100` → `submit() {`
- `retry` `src/web/artist-panel/ArtistPanel.vue:293` → `retry() {`
- `restoreSearch` `src/web/artist-panel/ArtistPanel.vue:290` → `restoreSearch(initial = false) {`
- `onConfirmed` `src/web/artist-panel/ArtistPanel.vue:300` → `onConfirmed() {`
- `fetchOpenItems` `src/web/artist-panel/ArtistPanel.vue:309` → `fetchOpenItems() {`
- `onSelect` `src/web/artist-panel/ArtistPanel.vue:341` → `onSelect({ artistId, selected, event }) {`
- `onSelectBatch` `src/web/artist-panel/ArtistPanel.vue:351` → `onSelectBatch({ artistIds, selected }) {`
- `rename` `src/web/artist-panel/SourceManagerModal.vue:172` → `rename(accountId) {`
- `confirm` `src/web/artist-panel/SearchCandidates.vue:82` → `confirm(candidateId) {`
- 方法抽查：`SourceManagerModal.vue:174` 实参窗口含 `method: 'PATCH'`；`:194` 含 `method: 'DELETE'`；`:204` 含 `method: 'POST'`，与输出一致。

## 回归
- `node --test --test-timeout=60000 tests/unit/web/525-*.test.js`（`rg --files` 展开 7 文件）→ `tests 42 / pass 42 / fail 0 / skipped 0 / duration_ms 678.1752`。
- 本轮未改产品代码；工作树产品侧相对 r21 无变化。

## 五项表态
1. 功能完整：入口清单、覆盖对照与 10 行抽查均给 `文件:行` 与命令实际输出；脚本/输出 SHA、行数、exit 已落盘。
2. 模块化：脚本为单一职责的只读扫描器（`artifacts/B09/build/entry-table-r22.mjs:1-269`）；不改产品代码，无新增全局可变状态，无 `extends`。
3. 禁止补丁套补丁：撤回报告内手写表，入口清单只留脚本输出一个载体；未在产品侧叠加旁路或兼容层。
4. 禁止给不存在的东西加判定：脚本不含人工「是否发请求」判断，方法与路径取代码字面量；解析不到写「未解析路径」，不臆造。
5. 良好修改空间：同一事实（入口清单）不再在报告与脚本两处重复；代码变动后重跑脚本即可自动更新，报告只引用路径/SHA。

B09_REMEDIATION_R22: DONE 1 / PARTIAL 0
