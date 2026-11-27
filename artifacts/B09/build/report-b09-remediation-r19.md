# B09 施工整改 r19（N19／N22／N23／N24）

## 结论

B09_REMEDIATION_R19: DONE 4 / PARTIAL 0

## 一、入口表：生成脚本与输出

脚本：`artifacts/B09/build/entry-table-r19.mjs`（运行副本 `D:/tmp/b09-fx19/entry-table-r19.mjs`，同字节）。
脚本按入口名定位函数定义、按花括号配平截取函数体、在体内枚举 `fetch`／`writeSelection`／会话调用，行号全部由脚本产出，无手写行号。

```powershell
node D:/tmp/b09-fx19/entry-table-r19.mjs
```

```text
| 入口 | 文件:行 | 是否发请求 | 请求方法与路径来源 | 本体内调用 |
|---|---|---|---|---|
| 显式提交（名称／URL） | src/web/artist-panel/ArtistPanel.vue:271 | 是（经会话） | 经会话 local：GET /api/artist-panel @src/web/misc-search/artist-search.js:87；经会话 identify：POST /api/identify @src/web/misc-search/artist-search.js:117 | setPanelMode@272；session.submit@274 |
| 显式提交的形态判定 | src/web/misc-search/artist-search.js:151 | 是（经会话） | 经会话 local：GET /api/artist-panel @src/web/misc-search/artist-search.js:87；经会话 identify：POST /api/identify @src/web/misc-search/artist-search.js:117 | run@154；local@154；run@155；identify@155 |
| 手动重试 | src/web/artist-panel/ArtistPanel.vue:289 | 是（经会话） | 经会话 retry：按本次 form 重发（local :200 / identify :199） | session.retry@290 |
| 重试的形态来源 | src/web/misc-search/artist-search.js:196 | 是（经会话） | 经会话 local：GET /api/artist-panel @src/web/misc-search/artist-search.js:87；经会话 identify：POST /api/identify @src/web/misc-search/artist-search.js:117；经注入 refresh（父级回读） | refresh@197；run@199；identify@199；run@200；local@200 |
| 重开侧栏挂载恢复 | src/web/artist-panel/ArtistPanel.vue:286 | 是（经会话） | 经会话 local：GET /api/artist-panel @src/web/misc-search/artist-search.js:87 | restoreSearch@286；session.restore@287 |
| 恢复执行体 | src/web/misc-search/artist-search.js:164 | 是（经会话） | 经会话 local：GET /api/artist-panel @src/web/misc-search/artist-search.js:87 | run@170；local@170 |
| 异常筛选清零恢复 | src/web/artist-panel/ArtistPanel.vue:325 | 是（经会话） | 经会话 local：GET /api/artist-panel @src/web/misc-search/artist-search.js:87 | setPanelMode@326；restoreSearch@328 |
| 点击交接入口 | src/web/misc-search/open-artist.js:6 | 是（经会话） | 经事件 onFocusRequest → session.focus：GET /api/artist-panel @src/web/misc-search/artist-search.js:87 | setPanelMode@8；setPanelSearch@11；requestArtistFocus@16 |
| 点击交接会话 | src/web/misc-search/artist-search.js:158 | 是（经会话） | 经会话 local：GET /api/artist-panel @src/web/misc-search/artist-search.js:87 | run@160；local@160 |
| 点击事件接收 | src/web/artist-panel/ArtistPanel.vue:276 | 是（经会话） | 经会话 local：GET /api/artist-panel @src/web/misc-search/artist-search.js:87 | session.focus@277 |
| 相邻定位（异常集合非空） | src/web/artist-panel/ArtistPanel.vue:416 | 否 | - | - |
| 滚动加载邻居 | src/web/artist-panel/ArtistPanel.vue:402 | 否 | - | - |
| 空词清空 | src/web/artist-panel/ArtistPanel.vue:282 | 否 | - | setPanelSearch@283；session.clear@284 |
| 取消与归属宣告 | src/web/misc-search/artist-search.js:173 | 否 | - | - |
| 单项勾选 POST | src/web/artist-panel/ArtistPanel.vue:337 | 是（直接） | POST /api/artists/{id}/selection @src/web/artist-panel/ArtistPanel.vue:338 | refresh@340 |
| 批量勾选 POST | src/web/artist-panel/ArtistPanel.vue:347 | 是（直接） | POST /api/artists/{id}/selection @src/web/artist-panel/ArtistPanel.vue:348 | refresh@350 |
| 候选确认后刷新 | src/web/artist-panel/ArtistPanel.vue:296 | 是（经会话） | 经注入 refresh（父级回读） | session.closeCandidates@297；refresh@298 |
| 候选确认 POST | src/web/artist-panel/SearchCandidates.vue:82 | 是（直接） | POST /api/binding-candidates/${candidateId}/confirm @src/web/artist-panel/SearchCandidates.vue:85 | - |
| 浮层／异常进入 | src/web/artist-panel/ArtistPanel.vue:315 | 否 | - | setPanelMode@316；session.cancel@317 |
| 候选收起 | src/web/artist-panel/ArtistPanel.vue:279 | 否 | - | session.closeCandidates@280 |
| 待办订阅读取 | src/web/artist-panel/ArtistPanel.vue:305 | 是（直接） | GET /api/review/items?status=open @src/web/artist-panel/ArtistPanel.vue:306 | - |
```

## 二、N19 · 初次挂载不得读 null；真实清零必须恢复检索

红态（r10 冻结副本，`D:/tmp/b09-fx19-red/`，只读资产作 junction；`node D:/tmp/b09-fx19-red/lifecycle.mjs`）：

```text
mounted {...,"errors":[{"info":"getter for watcher \"popoverRow\"","message":"Cannot read properties of null (reading 'hits')"},{"info":"getter for watcher \"entries.length\"",...},{"info":"getter for watcher \"exceptionOrder\"",...}]}
actual-zero {"mode":"exception","openSubjects":[],"visible":[],...,"calls":[{"method":"GET","url":"/api/artist-panel?q=Y%3A777"}]}
```

绿态（`node D:/tmp/b09-fx19/lifecycle.mjs`）：

```text
mounted {..."errors":[]}
actual-zero {"mode":"search","openSubjects":[],"visible":[2],"state":{"word":"Y:777","hits":[2],...},"calls":[{"method":"GET","url":"/api/artist-panel?q=Y%3A777"},{"method":"GET","url":"/api/artist-panel?q=Y%3A777"}],"errors":[]}
```

修法：会话在 `data()` 内、`return` 之前装配（`ArtistPanel.vue:112-124`），Vue 2 建立 watcher 时 `search.hits` 已可读；`created()` 只保留事件订阅（`:238-243`）。异常排序 watcher（`:228-233`）归零时仍经 `leaveException` → `restoreSearch(false)`（`:325-329`）恢复普通检索。
探针末段 `explicitly-invoked-exit` 的第三条 GET，是脚本在自动清零（mode 已变 `search`、异常条已卸载）后再人工调一次 `leaveException` 产生的，非 UI 可达路径；一次清零只发一条恢复 GET。

## 三、N22 · 入口表与代码逐行一致

§一表格由脚本生成，与代码逐行对应；r18 手写表三处错误均被纠正：

- 旧 #8 `ArtistPanel.vue:490-495 onScrolled`：实际 `onScrolled` 在 `:402`，且旧表漏掉非空异常集合的相邻定位 `focusNextException`（`:416`）。
- 旧 #9 把「单项／批量勾选 POST + 确认后刷新」写作「不发请求」：实际 `onSelect@337 → POST @338`、`onSelectBatch@347 → POST @348`、`onConfirmed@296 → refresh@298`；另有候选确认 `SearchCandidates.vue:82 → POST :85`、待办读取 `:305 → GET :306`。
- 旧表把「浮层/输入/进入异常」合为一行且未区分：现表拆开，`enterException@315` 只 `session.cancel`、不发请求。

## 四、N23 · 出网口回到守卫可见形态

整改后 `artist-search.js:22` 为 `const fetch = deps.fetch ?? globalThis.fetch;`，两处调用以字面量相对路径发起（`:87` `fetch(/api/artist-panel?q=…)`、`:117` `fetch('/api/identify', …)`）。守卫可见并有约束力：

```text
node --test --test-timeout=60000 tests/unit/platform/egress-whitelist.test.js
ℹ tests 3 / pass 3 / fail 0
```

变异对照（临时改工作树 `artist-search.js:87` 为 `fetch('https://evil.example/grab?q=…')`，跑守卫后立刻还原）：

```text
ℹ pass 2 / fail 1
AssertionError [ERR_ASSERTION]: src/web/misc-search/artist-search.js 不得含绝对外部 URL 或其他网络 API（外链只能是 a[href] 导航）
```

还原后哈希 `3B0D3CD0BA5ECB93E6C22421FA7E76D68978651D3ABE1D87BD1376860329C824`，守卫 3/3 复绿。

## 五、N24 · 勾选写失败不得改变检索重试语义

红态（r10 原版 `requests.mjs` 在冻结副本上）：

```text
REGRESSION write error accepted as search retry {"selection":[{"method":"POST","url":"/api/artists/1/selection",...}],"afterSelection":{...,"error":"勾选未保存",...},"searchCalls":[{"method":"POST","url":"/api/identify",...},{"method":"POST","url":"/api/identify",...}],...}
```

绿态（`node D:/tmp/b09-fx19/requests.mjs` 末行）：

```text
N24 selection failure isolated {"selection":[{"method":"POST","url":"/api/artists/1/selection","body":{"selected":true}}],"afterSelection":{...,"error":"","busy":false,"emptyState":"ready",...},"searchCalls":[{"method":"POST","url":"/api/identify","body":{"url":"https://example.invalid/artist"}}],"refreshes":1,...}
```

即勾选失败只写 `selectionError`（`ArtistPanel.vue:333-335` 的 `selectionFeedback`，两个勾选入口 `:337`／`:347` 共用），不再调用会话的 `report`；模板提示取 `search.error || search.note || selectionError`（`:18`）。重试只读本次请求保存的形态与词（`artist-search.js:196-201`），识别成功后勾选失败再点重试只 `refresh`，不重发 `POST /api/identify`。

## 六、改动面

| 文件 | 变化 |
|---|---|
| `src/web/artist-panel/ArtistPanel.vue` | 15637 B → 16259 B（+622）：`data()` 内先建会话再返回（`:112-124`）；`created()` 只订阅（`:238-243`）；新增 `selectionError`（`:129`）、`selectionFeedback`（`:333-335`）；勾选两入口改走独立反馈（`:337-350`） |
| `src/web/misc-search/artist-search.js` | 6653 B → 6610 B（-43）：出网口改为点号 `globalThis.fetch`（`:22`），`report` 方法删除 |
| `src/web/artist-panel/panel-selection.js` | 1641 B，净零改动（`message` 字段加入后撤回，保 `tests/unit/web/panel-selection.test.js:49` 既有契约） |
| `artifacts/B09/build/entry-table-r19.mjs` | 新增 5158 B（入口表脚本） |
| `D:/tmp/b09-fx19/**`、`D:/tmp/b09-fx19-red/**` | 探针与冻结副本，不入工作树 |
| 用例 | 未新增、未修改（既有 525 套件 38/38 全绿） |

## 七、Gate

| 项 | 命令 | 实际输出 |
|---|---|---|
| 出网守卫 | `node --test --test-timeout=60000 tests/unit/platform/egress-whitelist.test.js` | `tests 3 / pass 3 / fail 0` |
| 变异转红 | 同上（临时站外字面量） | `pass 2 / fail 1`＋绝对外部 URL 断言原文；还原后哈希一致、3/3 |
| 525 单面 | `node --test --test-timeout=60000 <8 个 525-*.test.js>` | `tests 38 / pass 38 / fail 0` |
| B09 定向 | 38 文件（`tests/unit/misc-search`＋`tests/unit/web 52[2-6]-*`＋`tests/integration/misc-search`） | `tests 164 / pass 164 / fail 0` |
| B03 侧栏 | 18 文件（`*artist*`／`*panel*`／`525-*`／`526-*`／`store.test.js`） | `tests 62 / pass 62 / fail 0` |
| 全量 | `node --test --test-timeout=60000` | `tests 1585 / pass 1584 / fail 0 / skipped 1` |
| 体积 | 11 扩展名 `>20000` 计数 | `CODE_COUNT=0`；`ArtistPanel.vue 16259 B`；`artist-search.js 6610 B` |
| 校验器 | 四命令末行 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B09`；`PASS ZERO-READER keys=1321` |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-fx19/contract.json --seqs 522-526` | `SNAPSHOT modules=286 seq=71/5 missing=0 state=1` |
| 二审探针 | `lifecycle.mjs`／`scenarios.mjs`／`requests.mjs`／`edges.mjs` | 全部 exit 0；`edges` 末行 `{"hostFields":0,"hostMethods":0,"wholeInstanceArgs":0,"publicExports":["asHttpUrl","createSearchSession"],...}` |

## 八、五项表态

1. **功能完整**：N19 见 §二红/绿 `lifecycle.mjs` 原文；N22 见 §一脚本输出（22 行逐行对码）；N23 见 §四守卫 3/3 与变异转红；N24 见 §五红/绿 `requests.mjs` 原文。seq 525/526 既有套件 38/38、定向 164/164。
2. **模块化**：检索会话仍由 `artist-search.js:19` 单工厂持有，宿主只注入函数（`ArtistPanel.vue:112-121`）；模块不读宿主字段（`edges.mjs` `hostFields:0 hostMethods:0 wholeInstanceArgs:0`）；无新增 `extends`；无新增模块级可变状态（快照 `state=1`，仍 `artist-focus.js`）。
3. **禁止补丁套补丁**：形态只由 `submit` 产生一次并存入 `form`（`artist-search.js:147-156`），`retry` 只消费 `form`（`:196-201`）；取消与检索共用 `run`／`seq`（`:173-186`），无第二套归属比较。
4. **禁止给不存在的东西加判定**：删除无调用面的 `report`；模块导出仅 `asHttpUrl`／`createSearchSession`（`edges` `publicExports`）；`touchedImageIds ?? []` 等既有不可达分支未回潮；勾选反馈只在有失败时写文案（`ArtistPanel.vue:333-335`）。
5. **良好的修改空间**：一个「本次请求归属」来源（`artist-search.js:140-145` 的 `seq`／`form`）覆盖响应、错误、忙态、重试与取消；勾选反馈独立为 `selectionError` 一个字段，不与会话错误互相冒充；`ArtistPanel.vue` 净增 622 B 仍远低于 20 KB。
