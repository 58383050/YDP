# B09 施工整改 r16
## N14 · 未提交草稿不再外连识别
红态（改前，`node --test --test-timeout=60000 tests/unit/web/525-artist-draft-restore.test.js`）：3 例失败，恢复与交接均产生 `POST /api/identify`（actual `'POST'` / expected `'GET'`）。
绿态：`ℹ tests 4 / pass 4 / fail 0`。
语义：`artist-search.js:129-137` 的 `restoreSearch` 只做本地名称检索（`applySearch`）；`:144-147` 的 `onFocusRequest` 同走名称检索；`ArtistPanel.vue:337-341` 异常退出复用 `restoreSearch`。显式提交仍由 `submitSearch`（`artist-search.js:19-21`）判形态，重试 `:139-141` 复用 `appliedTerm`。
二审基线复跑（`D:/tmp/b09-second-r8-independent`，三个场景脚本字节未改）：
```
draft-replay  EXIT=0 {"reopened":[{"method":"GET","url":"/api/artist-panel?q=https%3A%2F%2Fexample.invalid%2Fartist"}],"autoExit":[同 GET],"error":""}
name-handoff  EXIT=0 {"calls":[["GET","/api/artist-panel?q=https%3A%2F%2Fexample.invalid%2Fartist",null]]}
```
## N15 · 同一词只整理一次
- 用户提交边界只在 `ArtistPanel.vue:269-271` 执行 `String(text).trim()`；`artist-search.js:56` 的 `applySearch` 不再整理，直接使用调用方已规范化的词。
- 另两个入口各自在边界整理一次：草稿恢复 `artist-search.js:135`、点击交接 `:146`；重试使用已规范化的 `appliedTerm`，不再整理。
- 等价性（仓外副本给 `applySearch` 重新加回第二次 `trim` 后跑 `forms.mjs`，与本仓输出逐字比对）：`SAME_OUTPUT=true`、`LINES=11`（10 条报告行）、两次 `EXIT=0`。
## N16 · 检索分派与列表投影分离
- `src/web/misc-search/artist-search.js`（4522 B）承载：形态判定 `asHttpUrl:6-13`、请求与异步归属 `identifyByUrl:23-54`／`applySearch:56-91`、提交分派 `submitSearch:19-21`、恢复/重试/交接 `129-147`。只 import 一个 store 函数（`setPanelSearch`），不 import `panel-model.js`。
- `src/web/artist-panel/panel-model.js`（4683 B）只剩行→可见条目投影：`uidMatchIds`、`mergeSearchIds`、`exceptionIdSet`、`filterRows`、`sortRows`、`buildEntries`、`popoverEntry`、`nextExceptionTarget`；`asHttpUrl` 已移出（`rg asHttpUrl src` 仅命中 `artist-search.js:6,20`）。
- `ArtistPanel.vue:269-299` 只保留 9 个单行委托；UID 提示以 `host.uidMatchIds` 注入（`ArtistPanel.vue:240`），`focusSingleHit` 读 `host.searchIds`，均无反向 import。
- 共灭答：移走检索模块 → 投影、排序、分组、异常定位、浮层、勾选提交全部照常；移走投影模块 → 形态判定、请求归属、识别/检索结果写回照常，仅 UID 提示与列表渲染失去数据（单向依赖）。
## 回归与 gate
| 项 | 实际输出 |
|---|---|
| B09 定向（37 文件，522—526 unit+integration） | `tests 158 / pass 158 / fail 0` |
| B03 侧栏回归（17 文件） | `tests 56 / pass 56 / fail 0` |
| 全量 | `tests 1572 / pass 1571 / fail 0 / skipped 1` |
| 体积 | `CODE_COUNT=0`；`ArtistPanel.vue` 15987 B（19955→15987）、`panel-model.js` 4683 B、`artist-search.js` 4522 B |
| 四校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B09`；`PASS ZERO-READER keys=1306` |
| 归属快照 | `SNAPSHOT modules=284 seq=71/5 missing=0 state=1 out=../../../tmp/b09-r16-contract.json` |
## 五项表态
1. 功能完整：N14 用例 4/4（`525-artist-draft-restore.test.js`，红 1/4→绿 4/4）＋二审三脚本；N15 等价 `SAME_OUTPUT=true`；N16 见上两模块与 `rg` 结果。
2. 模块化：检索单模块（`artist-search.js`）只依赖 store 注入；无新增深引用、无 `extends`；`@state-holder` 无新增（快照 `state=1`）；两文件均 ≤20000 B。
3. 无补丁套补丁：`asHttpUrl` 全仓仅一处实现（`artist-search.js:6`），旧位置已删除；检索分派只有 `submitSearch` 一处。
4. 无多余判定：无测试专用分支；整理只发生在上文三个真实边界；过期响应仍由同一 `searchSeq` 丢弃。
5. 修改空间：组件从 19955 B 降到 15987 B，检索改动集中在 4522 B 单模块；同一事实（形态/归属）单一表示。
## 待裁定（范围说明）
- `tests/unit/web/artist-panel-model.test.js` 仅改一行 import（`asHttpUrl` 随实现迁到 `artist-search.js`），断言未动；该文件不在 `tests/unit/web/525-*` 写入面内，属迁移必需。
- 二审 `headless.mjs` 为适配新模块更新了 import 与 fetch 注入；`draft-replay.mjs`、`name-handoff.mjs`、`forms.mjs` 三个场景脚本未改，SHA256 分别为 `775F15F3…7076`、`ADBDA533…49D9`、`03C983CE…3FEB`。

B09_REMEDIATION_R16: DONE 3 / PARTIAL 0
