# B09 施工整改 r9：F04 续跑恢复范围／F06 稳定 ID 定位／N03 空态

## 一、F04 续跑丢恢复范围（红 → 绿）
红：三文件 `node --test --test-timeout=60000 …` → `tests 9 / pass 2 / fail 7`；`526-restore-continue-scope` 断言 `scope` actual `undefined`，`526-misc-search-restore-advance` 断言回读 `options: undefined`、`restoreScope null`。
绿：同命令 `tests 9 / pass 9 / fail 0`；F04 用例 `526 续跑：恢复范围与本会话新增结果之外的行不再回读` 只显示 `b.png`。
改：`advance.js:29,47,81,84` 交出 `touchedImageIds`；`repository.js:149-156` 接受本次恢复范围；`wiring/misc-search.js:68-84` 下发 `scope`；`routes.js:30-34` 解析；`misc-search-api.js:37-44` 带参；`MiscSearchPage.vue:108,206-224,236` 记 `restoreScope`，续跑按 `restoreScope ∪ touchedImageIds` 回读。

## 二、F06 点击 ID 未被消费（红 → 绿）
红：`525 定位：点击携带的画师 ID…` fail：实际 `focused [2]`，静默改指名称命中；`UID 命中…`/`目标不可见` 因反馈写入 `searchError` fail。
绿：`525-artist-focus.test.js` `tests 5 / pass 5 / fail 0`；探针 `F06 absent {"focused":[],"note":"点击的画师 #1 不在当前结果中","error":"","emptyState":"ready"}`。
改：`ArtistPanel.vue:341-348` 消费 `focusId`；`restoreSearch`（`:380-385`）仅在平台:UID 检索形态把 `ui.viewingArtistId` 作为点击目标；`applySearch`（`:307-311`）注入；不可见只反馈、绝不改指。

## 三、N03 普通搜索空态回归（红 → 绿）
红：`525 定位：零命中属正常无匹配…` fail（`searchError='没有命中任何画师'` → `emptyState='error'`）。
绿：同用例 pass；探针 `N03 normal {"note":"","error":"","emptyState":"ready"}`，空态回「清空搜索」。
改：`:20` 消息合并；`:122` 新增 `searchNote`；`:341-369` 定位反馈改写 `searchNote`；`emptyState`/`emptyErrorText`（`:168-174`）只认 `searchError`。

## 四、N02 归位与 B03 侧栏回归
N02：仅改 `src/web/artist-panel/ArtistPanel.vue`：19926 → 19995 B（+69），改动段 `:20,122-123,263-273,307-311,341-369,377-385`；同文件冗余注释等量删除，无行为改动。
B03 回归：11 文件（store／panel-stream／panel-selection／artist-panel-model／675-artist-scope／525×2／526×4）实跑 `tests 37 / pass 37 / fail 0`。
冲突断言：无。`525-artist-focus` 属 r8 本项用例，原断言正是 N03 缺陷；B03 既有断言未改。待裁定：无。

## 五、五项自证（第 2—5 项）
2 依赖接口：页面只经 `readBatch`（`misc-search-api.js:37-44`）→ `routes.js:30-34` → `wiring:68-84`，无深引用；单一职责：移走恢复范围→`restoreScope`＋scope 分支＋续跑回读共灭，移走定位/空态→`focusSingleHit`/`searchNote`/`emptyState` 共灭，`planQuery`/`needsRestore` 未动。
2 组合：零新增 `extends`；状态：`restoreScope`/`searchNote`/`focusId` 均组件实例局部，模块级状态与 `@state-holder` 名单不变；20 KB：`CODE_COUNT=0`。
3 单一路径：恢复范围由同一次 `restorableBatch` 决定，无覆写/兼容层；`planQuery` 仍是「要不要再查」唯一权威。
4 `scope` 有真实页面消费者；无不可达分支、无预留回退。
5 单点改动：参数通道 `{restore,scope}` 与组件局部字段；范围事实只在服务端读面与 `touchedImageIds` 各表示一次。

## 六、gate
定向：`rg --files … -g '52[2-6]-*.test.js'` 展开 → `tests 138 / pass 138 / fail 0`。
全量：`node --test --test-timeout=60000` → `tests 1513 / pass 1512 / fail 0 / skipped 1`。
体积：`src,tests` 11 类代码后缀 `>20000 B` → `CODE_COUNT=0`。
校验器末行：`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B09`；`PASS ZERO-READER keys=1270`。
反例探针（`node D:/tmp/b09r9/probe.mjs`）：`F04 continued {"calls":[{"restore":true,"scope":[2]}],"shown":["b.png"]}`；`F06 clicked {"focused":[1]}`；`F06 absent {"focused":[],"note":"点击的画师 #1 不在当前结果中"}`。
清理：`D:/tmp/b09r9/probe.mjs` 不入工作树。

## 结论
B09_REMEDIATION_R9: DONE 4 / PARTIAL 0
