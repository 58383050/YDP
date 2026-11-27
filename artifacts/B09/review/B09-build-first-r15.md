# B09 施工一审增量 r15

## §0 审核对象与指纹

审核对象＝N10 的整改（`artifacts/B09/build/report-b09-remediation-r13.md`，`B09_REMEDIATION_R13: DONE 1 / PARTIAL 0`，只作线索）。上一轮一审＝`artifacts/B09/review/B09-build-first-r14.md`（`PASS 4 / FAIL 1`，N10：「取消不宣告归属」）。本轮只判 N10 及其副作用、归属机制单一性、回归与结构。

实测指纹（`Get-FileHash -Algorithm SHA256`，取前 16 位）：

| 字节 | SHA-256 前 16 | mtime | 文件 |
|---:|---|---|---|
| 19847 | `CD1792D4D651F9A0` | 11-24 02:50:01 | `src/web/artist-panel/ArtistPanel.vue` |
| 5271 | `0106922F90D60FB0` | 11-24 02:49:46 | `tests/unit/web/525-artist-search-ownership.test.js` |

改动面：02:21 之后 `src`／`tests` 只有上述 2 件有新 mtime；`src/server/misc-search/**`、`src/shared/**`、`src/web/misc-search/**` 均无本轮改动；`src/web/artist-panel/` 仍仅 `ArtistPanel.vue` 可变。`ArtistPanel.vue` 19983 → 19847 B（净减 136 B），距 20000 上限 153 B。

## §1 逐条实测

### 1.1 N10 原反例（闭合）

探针：`node D:\tmp\b09-r15\probe.mjs`（真实 `ArtistPanel.vue` 方法切片＋真实 `openArtistTarget`／`artist-focus` 订阅＋真实 shell store；fetch 由探针控制返回时序）。

反例链重放（发起 `Y:999` → 清空 → 旧请求返回）原始输出：

```text
A.before {"appliedTerm":"Y:999","focusId":null,"hits":null,"error":"","note":"","busy":true,"seq":1,"uiTerm":"Y:999","identify":null}
A.afterClear {"appliedTerm":"","focusId":null,"hits":null,"error":"","note":"","busy":false,"seq":2,"uiTerm":"","identify":null}
A.afterLateSuccess {"appliedTerm":"","focusId":null,"hits":null,"error":"","note":"","busy":false,"seq":2,"uiTerm":"","identify":null}
B.afterClear {"appliedTerm":"","focusId":null,"hits":null,"error":"","note":"","busy":false,"seq":2,"uiTerm":"","identify":null}
B.afterLateFailure {"appliedTerm":"","focusId":null,"hits":null,"error":"","note":"","busy":false,"seq":2,"uiTerm":"","identify":null}
G.seq {"before":1,"afterClear":2,"delta":1,"busy":false}
G.afterLate {"appliedTerm":"","focusId":null,"hits":null,"error":"","note":"","busy":false,"seq":2,"uiTerm":"","identify":null}
```

清空立即复位 `busy:false`、`appliedTerm:''`、`uiTerm:''`；旧成功不再回填 `hits`（保持 `null`），旧失败不再挂 `searchError`。实现落点 `ArtistPanel.vue:378-382`：

```text
378:     clearSearch() {
379:       setPanelSearch('');
380:       this.applySearch('');
381:       this.identify = null;
382:     },
```

用例层证据：`tests/unit/web/525-artist-search-ownership.test.js:97`（`取消后旧请求不得恢复命中`）与 `:113`（`取消必须宣告本次在途检索失效`）；同文件实跑 `tests 4 / pass 4 / fail 0`。**N10 闭合。**

### 1.2 归属机制未被旁路化（闭合）

`rg -n "searchSeq" src tests`：

```text
src\web\artist-panel\ArtistPanel.vue:124:      searchSeq: 0,
src\web\artist-panel\ArtistPanel.vue:311:      const seq = ++this.searchSeq;
src\web\artist-panel\ArtistPanel.vue:329:          if (seq !== this.searchSeq) return null;
src\web\artist-panel\ArtistPanel.vue:334:          if (seq !== this.searchSeq) return;
src\web\artist-panel\ArtistPanel.vue:339:          if (seq !== this.searchSeq) return;
src\web\artist-panel\ArtistPanel.vue:344:          if (seq === this.searchSeq) this.busy = false;
```

- 序号仍只在 `applySearch:311` 一处产生；`clearSearch` 经 `applySearch('')` 消费同一序号（`G.seq` 显示清空使序号 1→2），未新增第二套比较／特判分支。
- 清空路径的全部状态复位（`appliedTerm/hits/uidHits/searchError/searchNote/focusId/busy`）由 `applySearch:312-320` 统一完成；`clearSearch` 自身只剩「写会话态空词」与「清识别候选」两点，不再复制清空逻辑。
- `rg -n "clearSearch|applySearch\(''\)" src/web/artist-panel/ArtistPanel.vue` 只命中模板 `:55` 与 `:378,:380`，无旁路入口。

### 1.3 新增副作用四场景（全部通过）

```text
C.idleClear {"appliedTerm":"","focusId":null,"hits":null,"error":"","note":"","busy":false,"seq":1,"uiTerm":"","identify":null}
C.pending 0
D.immediate {"appliedTerm":"Y:777","focusId":2,"hits":null,"error":"","note":"","busy":true,"seq":3,"uiTerm":"","identify":null}
D.afterNewer {"appliedTerm":"Y:777","focusId":2,"hits":[2],"error":"","note":"","busy":false,"seq":3,"uiTerm":"","identify":null}
D.afterOlderFailure {"appliedTerm":"Y:777","focusId":2,"hits":[2],"error":"","note":"","busy":false,"seq":3,"uiTerm":"","identify":null}
E.afterUnmountLate {"appliedTerm":"","focusId":null,"hits":null,"error":"","note":"","busy":false,"seq":2,"uiTerm":"","identify":null}
F.reopen {"snap":{"appliedTerm":"","focusId":null,"hits":null,"error":"","note":"","busy":false,"seq":0,"uiTerm":"","identify":null},"newFetches":0}
```

- 清空时无在途请求（C）：序号 1、`busy:false`、零 fetch，无残留。
- 清空与再检索同 tick（D）：清空 seq=2、再检索 seq=3；新结果 `[2]` 生效，旧失败不写回，`busy` 正确复位。
- 清空后卸载（E）：旧成功晚到不写回（`hits:null`、`busy:false`）。
- 清空后重开侧栏（F）：会话词为空、`restoreSearch` 不发新请求（`newFetches:0`）。

### 1.4 回归与 gate（本域）

| 项 | 命令 | 末行／实数 | 退出码 |
|---|---|---|---|
| B03 侧栏回归（13 文件） | `node --test --test-timeout=60000 @files`（store／panel-stream／panel-selection／artist-panel-model／675-artist-scope／525 三件／525 查看／526 四件） | `tests 45 / pass 45 / fail 0 / skipped 0`（1.28 s） | 0 |
| B09 定向（34 文件） | `rg --files tests` 过滤 `misc-search`／`52[2-6]-` 后 `node --test` | `tests 148 / pass 148 / fail 0 / skipped 0`（2.60 s） | 0 |
| 全量 unit＋integration | `node --test --test-timeout=60000 "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"` | `tests 1428 / pass 1427 / fail 0 / skipped 1`（35.7 s） | 0 |
| 单文件体积（11 扩展名，`src`＋`tests`） | node 递归扫描 `>20000` | `SCANNED=711 CODE_COUNT=0`；`MAX=19992 tests/e2e/waterfall/waterfall.spec.js`（非 B09） | — |
| `verify-batch-plan` | `node tools/verify-batch-plan.mjs` | `PASS V1–V7` | 0 |
| `verify-schedule` | `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` | 0 |
| `verify-batch-table B09` | `node tools/verify-batch-table.mjs B09` | `SKIP T6 无 fill.json`／`统计：（待填） 5`／`PASS BATCH-TABLE B09` | 0 |
| `verify-readers` | `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1284` | 0 |
| 归属快照 | `node tools/export-contract.mjs --out D:/tmp/b09-r15/contract.json --seqs 522-526` | `SNAPSHOT modules=278 seq=70/5 missing=0 state=1` | 0 |

全量无 `similarity`／`waterfall` 面失败，无需 B05 归属登记。较 r14 基线（1426/1425/0/1）＋2 条，与新增两例一致。整改报告的裸 `node --test`「1542」含 `artifacts/**` 快照副本，本单以 `tests/unit`＋`tests/integration` 口径 1428 为准（差 114 与 r14 的 1540−1426 同口径）。

## §2 新增缺陷

无新增阻断。N10 原反例已不复现；四条副作用场景（无在途／同 tick 再检索／卸载／重开）均无残留忙态或旧结果；归属机制仍为单一来源。

## §3 观察、结构与五条表态

### 3.1 结构四条（全量重判）

1. **依赖接口不依赖实现**：本轮只改 `ArtistPanel.vue` 方法体与测试，未新增 import；服务端与 `src/shared` 零改动。`ArtistPanel.vue:98` 的跨目录 `misc-search/artist-focus.js` 依赖维持 r14 观察 O2，仍只消费导出签名。
2. **单一职责（共灭）**：移走「检索归属」→ `applySearch:311` 序号、`:329/:334/:339/:344` 四处守卫、`clearSearch:380` 的取消宣告、`525-artist-search-ownership` 四例一起失效；不牵动列表渲染、排序与异常筛选。清空不再单独实现一套清空语义，共灭成立。
3. **组合优先于继承**：`rg -n "\bextends\b" src/web/artist-panel src/web/misc-search src/server/misc-search` 零命中（exit 1）；复用仍走函数／事件／Vue 生命周期。
4. **状态纪律**：`rg -n "@state-holder"` 唯一命中 `src/web/misc-search/artist-focus.js:4`，与快照 `state=1` 一致；`searchSeq`／`busy`／`hits` 均为组件实例字段，无新增模块级可变状态。**20 KB**：`CODE_COUNT=0`；`ArtistPanel.vue` 19847 B（余量 153 B）。

### 3.2 五条最高要求逐条表态

1. **功能完整：PASS。** N10 两条原反例有可运行证据（探针 A／B／G＋用例 `:97,:113`），G546／G547 相关的检索态与取消语义完整；五 seq 522—526 回归 148/148。
2. **模块化：PASS。** 四子条如上；领域测试可脱离 UI（`tests/unit/misc-search` 与 `tests/integration/misc-search` 实跑通过）。
3. **禁止补丁套补丁：PASS。** 取消复用既有 `applySearch` 唯一权威，无覆写、旁路或兼容层；`clearSearch` 由 9 行缩为 3 行委托。
4. **禁止给不存在的东西加判定：PASS。** 取消路径的每个状态复位都有真实可达场景与用例；未新增无调用方公开面或「以后可能」回退。
5. **必须留下良好的修改空间：PASS。** 「清空＝一次空词检索」收敛到一处（`applySearch:316-320`）；改取消语义只动 `clearSearch:378-382` 或该空词分支，不再两处同步。

### 3.3 观察（非阻断）

- **O1 体积余量**：`ArtistPanel.vue` 19847 B，距 20000 还剩 153 B；较 r14 的 17 B 已缓解，但仍是本域最紧文件，后续加行须先按功能拆分。
- **O2 第二类在途请求仍不在令牌内**：`identifyByUrl()`（`:286-307`）自设 `busy` 且完成时无条件 `busy=false`，URL 识别响应仍可能与检索态互写。属 r14 O2 的延续，不在 N10 声明面，挂账不阻断。
- **O3 `beforeDestroy` 仍不宣告归属**：r14 O3 延续；清空后再卸载已被 `clearSearch` 的序号推进保护（探针 E），但直接卸载（未清空）时晚到响应仍会写已销毁实例；真实渲染不可见，保持观察。
- **O4 B09 批次表仍 `SKIP T6 无 fill.json`**（`统计：（待填） 5`），按收口判据第一段不阻断。
- **O5 操作披露**：探针、全量输出与归属快照仅在 `D:/tmp/b09-r15/`；工作树本轮只写本报告。未跑构建、e2e／Playwright、`npm test`、`git status`／`git diff` 全树。

B09_BUILD_REVIEW: PASS 4 / FAIL 0