# B09 施工二审增量 r13

## §0 对象与范围

- 本轮只复核 N22。上轮其余编号判定不重复计票。对象为 `report-b09-remediation-r22.md`、`entry-table-r22.mjs` 和落盘 stdout `entry-table-r22.txt`。
- `python -B D:/tmp/b09-second-r13/audit.py` 对 r11 冻结候选实报 `B09_CANDIDATE 88 DRIFT []`。全树源、测试差异清单与 r12 同，属并行下载及关联接线；本轮 B09 产品及用例无内容层差异，不需内容层重审。
## §1 N22 记录来源及逐行核对

1. **单一承载通过。** 整改报告 :6–21 引用脚本和 stdout，列出抽查用的函数定义、定位及个别方法校对。报告无手写入口表，也无逐行重复的「是否发请求／请求路径」。
2. **stdout 一致通过。** 独立运行 `node artifacts/B09/build/entry-table-r22.mjs | Out-File -Encoding UTF8 D:/tmp/b09-second-r13/fresh.txt`。实报 `EXIT=0 LINES=101 BYTE_MATCH=True`，2 行表头＋99 数据行。落盘表与复跑 SHA-256 均为 `a6072bfbac782bb0497d0bed15dddc1838b94ead35a2cae50be23f55361c6bad`。脚本 SHA-256 `ec648707fe855e1fd2441bf3b81c38b5b5f0302c8d5eac4402bc71ad212ded69`。
3. **当前请求字面量抽查通过。** 以下 12 行的 HTTP 方法和路径均独立对到实际 fetch，不以方法定义行代替调用点。无显式 method 的 GET 在列中标明。

| stdout 行／函数 | 实际调用点 | 方法和路径核对 |
|---|---|---|
| 22 `onConfirmed` | `src/web/artist-panel/ArtistPanel.vue:300–302` → `src/web/App.vue:28` → `src/web/main.js:107` | 缺省 GET `/api/artist-panel`。当前绑定命中。 |
| 24 `fetchOpenItems` | `src/web/artist-panel/ArtistPanel.vue:310` | 缺省 GET `/api/review/items?status=open`。命中。 |
| 29 `onSelect` | `src/web/artist-panel/ArtistPanel.vue:341–344` → `src/web/artist-panel/panel-selection.js:25–26` | POST `/api/artists/${artistId}/selection`，成功才父级刷新。命中。 |
| 30 `onSelectBatch` | `src/web/artist-panel/ArtistPanel.vue:351–354` → 同一 `panel-selection.js:25–26` | 逐项 POST `/api/artists/${artistId}/selection`，全成功才刷新。命中。 |
| 60 `confirm` | `src/web/artist-panel/SearchCandidates.vue:85` | POST `/api/binding-candidates/${candidateId}/confirm`。命中。 |
| 66 `rename` | `src/web/artist-panel/SourceManagerModal.vue:174–175` | PATCH `/api/accounts/${accountId}`。命中。 |
| 67 `changeStatus` | `src/web/artist-panel/SourceManagerModal.vue:186–187` | PATCH `/api/accounts/${accountId}`。命中。 |
| 68 `remove` | `src/web/artist-panel/SourceManagerModal.vue:194` | DELETE `/api/accounts/${accountId}`。命中。 |
| 69 `add` | `src/web/artist-panel/SourceManagerModal.vue:204–205` | POST `/api/accounts`。命中。 |
| 75 `local` | `src/web/misc-search/artist-search.js:87` | 缺省 GET `/api/artist-panel?q=${encodeURIComponent(text)}`。命中。 |
| 76 `identify` | `src/web/misc-search/artist-search.js:117–118` | POST `/api/identify`。命中。 |
| 88 `closeBatch` | `src/web/misc-search/misc-search-api.js:54–55` | POST `/api/misc-search/batches/${encodeURIComponent(String(batchId))}/close`。命中。 |

4. **入口清单不再手写，请求判断仍未闭合。** `rg -n 'ENTRIES|sessionHit|onSubmit|onSelect|onScrolled|focusNextException' artifacts/B09/build/entry-table-r22.mjs` 无命中，exit 1。模板和函数来源由 :37–57、:214–236 枚举；显式 PATCH／DELETE 已正确跟踪。仍有以下用当前脚本可复验的写死判断：
   - **把未解析调用固定写成「否」。** 脚本 :240–256 收集未解析边，:281 重算时只保留本体，:288 对缺少已识别请求直接输出「否」。当前 stdout :97 把 `MiscSearchPage.vue:231` 的 close 写成「否」，未解析列为空。实际 :233–238 传给 `batch-close.js:4–12` 的关闭、回读函数分别发 `misc-search-api.js:54–55` 的 POST 及保留批次时 :44 的 GET。B09 定向里 `526-close-reload.test.js:7,35` 两分支均通过。真实请求存在的现有入口仍被误记。
   - **以同名代替实际注入。** 脚本 :4–5 未扫描 `App.vue`，:283–286 按同名函数生成「经注入」。只在 `D:/tmp/b09-second-r13/control/` 将 App :28 和 :43 的绑定换成无网络回调，重跑脚本得到 `PROP_EXIT=0 PROP_BYTE_SAME=True`。确认后及勾选刷新三行仍报原 GET，命中当前调用点的字面量并不能证明脚本从绑定枚举了请求。
   - **方法默认分支覆盖显式字面量。** :135 只接受 GET/POST/PATCH/DELETE/PUT，其余均写 GET。独立仓外把 `artist-search.js:118` 的字面量改为 HEAD，仅运行静态脚本，`METHOD_EXIT=0`，identify 行输出 `GET /api/identify`。报告「无 method 才算 GET」与这个脚本分支不一致。两项对照均未启动业务或网络。

**N22 未闭合。** 去掉手写报告表、stdout 单一落盘及本轮字面量抽查均通过。当前唯一事实载体仍会对实有请求输出固定否定，方法和注入判断也存在上述对照反例。失败计在本轮第 4 项，一个阻断。
## §2 回归与收口判定

- `rg --files tests/unit/web -g '525-*'` 展开 10 文件传 `node --test @a`，43 通过、0 失败、0 跳过，exit 0。多出的加载项为辅助文件。
- B09 定向用 `rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'` 加 `rg --files tests/unit/web -g '52[2-6]-*.test.js'`，39 文件执行 `node --test --test-timeout=60000 @b`，168 通过、0 失败、0 跳过，exit 0。
- `node tools/verify-batch-table.mjs B09` 末行 `PASS BATCH-TABLE B09`，同时报告 `SKIP T6 无 fill.json`，5 行待填。回填仍是剩余收口动作。
- **不具备 B09 批次第一段收口条件。** 本轮 N22 单项未通过，产品与用例无内容层差异、定向回归通过。原始输出与仓外对照位于 `D:/tmp/b09-second-r13/`。

B09_BUILD_REVIEW_SECOND: PASS 0 / FAIL 1
