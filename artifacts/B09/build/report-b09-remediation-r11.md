# B09 施工整改 r11：N06 点击交付请求边界／N07 去除二次缺省

## 一、N06 红态（同一 flush 前两次点击 + 普通重开）
红：`node --test --test-timeout=60000 tests/unit/web/525-artist-focus-lifecycle.test.js` → `tests 1 / pass 0 / fail 1`（首个断言 `appliedTerm` 实际 `''`）。
红态原始输出（r5 同形探针 `D:/tmp/b09r11/probe-before.mjs`）：`two clicks {"open":true,"appliedTerm":"","focusId":null}`；`reopen Y:888 {"focusId":null,"focused":[]}`；`leftover after mismatch {"id":2}`（普通重开 Y:777 将领取 #2）。

## 二、N06 绿态与请求边界链路
绿：同文件 `tests 1 / pass 1 / fail 0`；`probe-after.mjs`：`two clicks {"seen":[1,2],"focusId":2}`；`reopen Y:888 {"focusId":null,"focused":[3]}`；`reopen Y:777 {"focusId":null,...}`。
链路：点击 `open-artist.js:12,19` 打开面板并 `requestArtistFocus` → `artist-focus.js:14-17` 在**本次请求的** `Vue.nextTick` 遍历当前订阅者，无订阅即丢弃（不存待领状态）→ 侧栏 `ArtistPanel.vue:241` created 订阅、`:261` 销毁退订 → 交付调用 `applySearch(term, artistId)`。
时序：挂载恢复在 `ArtistPanel.vue:250-252` 的 nextTick；它晚于本次请求回调，且 `restoreSearch` 见 `focusId !== null`（`:386`）即跳过，不覆盖已交付目标。
同一 flush 两次点击各自发布、按序交付（`seen:[1,2]`）；普通重开无发布，不读任何旧意图。

## 三、N07 去除二次缺省
红：`artist-focus.js:8` 原 `next.term ?? ''`（r5 §2 判对上游已保证值重复兜底）。
绿：`rg -n "next\.term" src/web` 无命中；`term` 只在 `open-artist.js:9` 规范化一次，`setPanelSearch(term)` 与 `requestArtistFocus({...,term})` 共用（`:11,19`）。

## 四、N02 归位、字节与 B03
`ArtistPanel.vue` 19848 → 19959 B（+111）：`:100,241,261,384-386`；仅单文件授权路径，无行为外改动。
`525-misc-search-view-artist` 的「先关闭重开」断言即 N06 机制本身，按新契约改为「已开不重挂载、按请求交付」；B03 其他断言未改。
B03 回归 11 文件实跑 `tests 41 / pass 41 / fail 0`；待裁定：无。

## 五、五项自证（第 2—5 项）
2 依赖接口：`open-artist.js:4`／`ArtistPanel.vue:100` 只经 `artist-focus.js` 导出签名；该模块零相对 import。单一职责：移走「点击定位交付」→订阅表、发布与侧栏订阅共灭。状态：唯一持有者 `artist-focus.js:4` 登记，写/读同链路。组合：零新增 `extends`。20 KB：19959 B。
3 单一权威：点击交付只在 `artist-focus.js:14`，无待领槽、无兼容层；普通检索/重试/重开不共享该路径。
4 N07 二次缺省已删；无不可达分支、无预留回退。
5 边界只有一处（请求的 nextTick），不再依赖重挂载时序或检索词匹配。

## 六、gate
定向：`rg --files … -g '52[2-6]-*.test.js'` 展开 → `tests 144 / pass 144 / fail 0`。
全量：`node --test --test-timeout=60000` → `tests 1538 / pass 1537 / fail 0 / skipped 1`。
体积：`CODE_COUNT=0`。校验器：`PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B09`；`PASS ZERO-READER keys=1284`。
归属快照：`SNAPSHOT modules=278 seq=70/5 missing=0 state=1`。探针 `D:/tmp/b09r11/` 不入工作树。

## 结论
B09_REMEDIATION_R11: DONE 2 / PARTIAL 0
