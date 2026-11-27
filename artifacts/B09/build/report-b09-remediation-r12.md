# B09 整改 r12：检索请求归属

## 一、唯一归属机制
`ArtistPanel.vue:124` 新增组件实例字段 `searchSeq`；`applySearch()` 在 `:311` 每次进入只分配一次序号，响应成功 `:329-334`、错误 `:339-341`、忙状态 `:344` 均只认该序号。全部检索入口经这里消费同一令牌：点击事件 `:240`、恢复 `:388`、重试 `:393`。
`open-artist.js:13-16` 将已登记与未登记点击合并为同一交付分支；未登记画师以 `artistId:null` 携带当前词送入 `requestArtistFocus`，唯一通道在 `artist-focus.js:14`。未新增第二套比较或兼容层。

## 二、N08 红 → 绿
命令：`node --test --test-timeout=60000 tests/unit/web/525-artist-search-ownership.test.js`
红态：`tests 2 / pass 0 / fail 2`；实际 `过期失败不得清空当前命中` 为 `actual: [] / expected: [2]`。
改后同命令：`tests 2 / pass 2 / fail 0`。旧请求只完成自己的链路，不再写当前 `hits`、`searchError`、`busy`。

## 三、N09 红 → 绿
红态第二例：`已开面板切未登记画师必须发起当前词检索`，实际 `'Y:111' !== 'Y:999'`；重试仍打旧词。
改后同例通过：当前检索切到 `'Y:999'`、`focusId:null`，首个重试 URL 以 `q=Y%3A999` 结尾；未登记能力保留。

## 四、B03 回归
命令：`rg --files tests/unit/web` 展开侧栏／面板相关文件后执行 `node --test --test-timeout=60000`。
结果：`tests 43 / pass 43 / fail 0`。仅同步两个既有 harness 的 `searchSeq: 0` 字段，未改任何既有断言；待裁定项：无。

## 五、gate
| 项 | 实际末行 |
|---|---|
| 定向 | `tests 146 / pass 146 / fail 0` |
| 全量 | `tests 1540 / pass 1539 / fail 0 / skipped 1` |
| 体积 | `CODE_COUNT=0` |
| 校验器 | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B09`；`PASS ZERO-READER keys=1284` |

## 六、文件变化
`src/web/artist-panel/ArtistPanel.vue`：19,959 → 19,983 B（+24 B），改动 `:124`、`:309-344`，并删除两行失效头注释保持 ≤20,000 B。
`src/web/misc-search/open-artist.js`：1077 B；`tests/unit/web/525-artist-search-ownership.test.js` 新增两例。

## 七、五项自证
1. 功能完整：N08／N09 各有可运行用例 `525-artist-search-ownership.test.js:43,61`，实现落点 `ArtistPanel.vue:309-344`、`open-artist.js:13-16`。
2. 模块化：点击意图仍走既有事件通道 `artist-focus.js:14`；令牌是组件实例状态 `ArtistPanel.vue:124`，未新增模块级可变状态。
3. 单一权威：`searchSeq` 只在 `ArtistPanel.vue:311` 分配，所有检索出口经 `applySearch` 消费；`open-artist.js:16` 是唯一发布点。
4. 不为不存在加判定：序号守卫针对并发响应这一可达场景，未新增无调用方公开面或不可达分支（`ArtistPanel.vue:329-344`）。
5. 修改空间：请求归属只落在一处方法链；未登记入口复用同一交付分支，一处调整即可覆盖两种点击（`open-artist.js:13-16`）。

B09_REMEDIATION_R12: DONE 2 / PARTIAL 0
