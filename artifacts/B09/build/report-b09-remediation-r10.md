# B09 施工整改 r10：F04 同批接管／F06+N04 定位意图／N05 死分支

## 一、F06／N04 合并设计（同一输入源）
定位意图显式化：`src/web/misc-search/artist-focus.js:4-17` 新增一次性意图槽并按 `@state-holder` 登记；写方仅点击入口 `open-artist.js:13,16`，读方仅侧栏重开 `ArtistPanel.vue:385`（按检索词消费一次即清）。
生命周期：点击→意图存在→重开消费→失效；普通检索、重试、普通重开都不读该槽，也不再读长期 `ui.viewingArtistId`（「单独查看」状态保留原语义）。
重试：`ArtistPanel.vue:388-391` 只把本组件 `focusId` 传回 `applySearch`，不重新推断来源。
为何不是两处补丁：F06（重试丢 ID）与 N04（重开误用旧查看对象）是同一推断输入的两端；现在点击定位只有一个来源与一个生命周期，普通检索路径不再参与推断。
## 二、F06 重试丢定位目标（红 → 绿）
红：`node --test --test-timeout=60000 tests/unit/web/525-artist-focus.test.js` → `tests 8 / pass 6 / fail 2`；`首次读取失败后重试…` 实际 `focused:[2]`、`note:''`。
绿：同命令 `tests 8 / pass 8 / fail 0`；探针 `F06 retry {"focusId":1,"focused":[],"note":"点击的画师 #1 不在当前结果中"}`。

## 三、N04 普通 UID 检索重开（红 → 绿）
红：同文件 `普通 UID 检索重开…` 实际 `focused:[]`（旧 `viewingArtistId=1` 挡住命中的 #3），预期 `[3]`。
绿：同用例 pass；探针 `N04 reopen {"viewing":1,"term":"Y:888","focused":[3],"note":""}`，未出现未发生的点击提示。

## 四、F04 同批接管绕过恢复范围（红 → 绿）
红：`526-restore-takeover.test.js` `tests 2 / pass 1 / fail 1`：`calls[0].options` 为 `undefined`，完整回读重现上一会话 `a.png`（r4 实测 `scope:null,verified:["a.png"],calls:[]`）。
绿：`MiscSearchPage.vue:203-205` 仅在复用同一批次且存在恢复范围时续用范围；`calls[0].options={"restore":true,"scope":[2]}`，`shown:[["b.png"]]`；探针 `F04 takeover {"restoredPending":["b.png"],"calls":[{"id":1,"options":{"restore":true,"scope":[2]}}],"shown":[["b.png"]]}`。

## 五、N05 不可达缺省分支（红 → 绿）
红：`MiscSearchPage.vue:222` 原写 `result.touchedImageIds ?? []`，而成功载荷恒有数组（r4 判无来源）。
绿：页面 `:225` 直接展开数组；`advance.js:84` 零处理也返 `[]`（`526-restore-continue-scope` 末段断言）；`rg -n "touchedImageIds \?\?" src/web/misc-search` 零命中。

## 六、N02 归位与 B03 回归
`ArtistPanel.vue` 19995 → 19848 B（-147）；行为改动段 `:100,123-124,308-311,379-391`，另删除旧推断行与冗余注释（无行为变化）；仅改单文件授权路径。
B03 回归 11 文件实跑 `tests 40 / pass 40 / fail 0`；冲突断言：无。待裁定：无。
## 七、五项自证（第 2—5 项）
2 依赖接口：侧栏只经 `artist-focus.js` 的导出签名消费意图，该模块零 import；无深引用、无反向边；单一职责：移走「点击定位意图」→ 槽与两侧调用一起失效；状态：唯一新持有者已 `@state-holder` 登记（快照 `state=1`，写/读见 §一）；零新增 `extends`；20 KB：19848 B。
3 单一权威：点击定位输入只在 `artist-focus.js` 一处；`viewingArtistId` 不再充当定位命令；F04 与续跑共用同一条 `restoreScope` 通道。
4 N05 缺省分支已删除；`scope`/`touchedImageIds` 均有真实消费者，无预留回退。
5 小改动：一个有生命周期的意图槽＋重试参数＋同批接管一处条件；同一事实未新增第二处表示。

## 八、gate
定向：`rg --files … -g '52[2-6]-*.test.js'` 展开 → `tests 143 / pass 143 / fail 0`。
全量：`node --test --test-timeout=60000` → `tests 1537 / pass 1536 / fail 0 / skipped 1`。
体积：`CODE_COUNT=0`。校验器：`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B09`；`PASS ZERO-READER keys=1284`。
归属快照：`SNAPSHOT modules=278 seq=70/5 missing=0 state=1`。探针 `D:/tmp/b09r10/probe.mjs` 不入工作树。

## 结论
B09_REMEDIATION_R10: DONE 4 / PARTIAL 0
