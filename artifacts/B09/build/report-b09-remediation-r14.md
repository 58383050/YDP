# B09 施工整改 r14：N11／N12
## 一、入口全表先落盘
- `artifacts/B09/build/entry-table-r14.md`（2921 B）：检索入口 10 个，已收敛 6，本轮收敛 3（#1/#2 点击意图与挂载、#3 URL、#9 场景切换），#10 收起候选不适用；非检索写点另列 5 行。
- 结论：N08→N12 同根因（入口未全部收敛到同一归属），本轮按表一次收敛，未逐入口补丁。
## 二、N11 红→绿
命令：`node --test --test-timeout=60000 tests/unit/web/525-artist-entry-ownership.test.js`
红态（临时还原改前 `restoreSearch` 的 `focusId` 判定后复跑，随后按备份恢复，SHA256 仍为 `B43FCCF1…981DA`）：
```
AssertionError: 同一点击意图不得由事件与挂载恢复各查一次
actual: 2, expected: 1
ℹ tests 3 / pass 0 / fail 3
```
绿态：`ℹ tests 3 / pass 3 / fail 0`
实现：`ArtistPanel.vue:123` 新增 `searchIntentHandled`；`:239` 事件→`onFocusRequest`；`:313-316` 置位后检索；`:390-397` 挂载恢复消费该标记即返回，不再以 `focusId===null` 判重。
## 三、N12 红→绿
红态（同文件其余两例，与上同批）：
```
AssertionError: 取消后旧 URL 不得恢复识别候选
actual: { state: 'registered', artistId: 1 }, expected: null
AssertionError: '识别失败，请重试' !== ''   （并发 URL 失败写回）
```
绿态：三例全过（上）。实现：`identifyByUrl:279` 取 `beginSearch()` 序号，成功 `:295`／失败 `:303`／尾 `:307` 均按序号守卫；`applySearch:319`、`enterException:427` 同用该序号。
## 四、归属唯一性
`rg -n "searchSeq" src/web/artist-panel src/web/misc-search`：递增仅 `ArtistPanel.vue:311 return ++this.searchSeq;`，其余 8 处为初始化/比较（`122,295,303,307,337,342,347,352`），无第二套比较。
消费点：`identifyByUrl:279/295/303/307`、`applySearch:319/337/342/347/352`、`enterException:427`、事件入口 `:239/313-316`、挂载恢复 `:390-397`。
## 五、体积、回归、gate
- `ArtistPanel.vue` 19,847→19,934 B（+87 B）；`PanelHeader.vue` 未改 5,759 B；新增用例 4,357 B。
- B03 侧栏回归（`*artist*|*panel*|525-*|526-*|store.test.js`）：48/48 pass、0 fail，无「待裁定」项。
- 定向 522—526：151/151 pass；全量：1545 tests / 1544 pass / 0 fail / 1 skip。
- `CODE_COUNT=0`；`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B09`、`PASS ZERO-READER keys=1284`。
## 六、五项自证
1. 功能完整：用例 `525-artist-entry-ownership.test.js`（红 0/3→绿 3/3），实现 `ArtistPanel.vue:278-316,390-397`。
2. 模块化：归属只有一处产生（`ArtistPanel.vue:310-312`）；无新增深引用、无 `extends`；`@state-holder` 仍仅 `artist-focus.js:4`；单文件 ≤20 KB。
3. 无补丁套补丁：入口表 10 项一次收敛，序号递增仅一处（rg 如上），无第二判定。
4. 无多余判定：`searchIntentHandled` 有真实写入 `:314` 与消费 `:392`；取消路径由同一序号丢弃旧响应，无不可达分支。
5. 修改空间：改动限于 `ArtistPanel.vue` 检索方法区，同一事实单一表示。

B09_REMEDIATION_R14: DONE 2 / PARTIAL 0
