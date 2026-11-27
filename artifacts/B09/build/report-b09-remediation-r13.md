# B09 整改 r13：取消操作宣告检索归属

## N10 红 → 绿
命令：`node --test --test-timeout=60000 tests/unit/web/525-artist-search-ownership.test.js`
红态：`tests 4 / pass 2 / fail 2`；实际 `取消后旧请求不得恢复命中` 为 `actual: Set(1) { 1 } / expected: null`，`取消必须宣告本次在途检索失效` 为 `true !== false`。
绿态：`tests 4 / pass 4 / fail 0`，两条新增用例均通过。

## 同一归属机制
`clearSearch()` 在 `ArtistPanel.vue:378-382` 复用 `applySearch('')`：清空也是一次 `searchSeq` 递增，故旧请求在 `:329-344` 的既有归属守卫下全部失效，并将 `busy` 复位为 `false`。
未新增第二套比较逻辑；`searchSeq` 仍只在 `applySearch` 入口产生，取消路径消费同一令牌。

## 影响文件
`src/web/artist-panel/ArtistPanel.vue`：19,983 → 19,847 B（净减 136 B），仅改 `clearSearch` 实现。
`tests/unit/web/525-artist-search-ownership.test.js`：新增“清空后旧请求返回不得写回”“清空立即复位忙态”两例。

## B03 回归
侧栏／面板相关文件：`tests 45 / pass 45 / fail 0`；既有断言无冲突，待裁定项：无。

## gate
定向 `tests 148 / pass 148 / fail 0`；全量 `tests 1542 / pass 1541 / fail 0 / skipped 1`；`CODE_COUNT=0`；四校验器 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B09`、`PASS ZERO-READER keys=1284`。

## 五项自证
1. 功能完整：N10 两条红→绿证据来自 `tests/unit/web/525-artist-search-ownership.test.js:97,113`，实现落点 `ArtistPanel.vue:378-382`。
2. 模块化：取消仍经组件内既有方法链 `ArtistPanel.vue:378-382`；未新增模块级状态或跨层依赖。
3. 单一权威：`searchSeq` 只在 `ArtistPanel.vue:311` 产生；取消路径 `:380` 调用 `applySearch('')` 消费同一编号，不新增比较分支。
4. 不为不存在加判定：新增测试覆盖可达的“发起→清空→晚到结果”，未添加无调用面或不可达分支。
5. 修改空间：取消语义收敛到 `clearSearch` 一次调用，未来检索归属变化只需改 `applySearch` 守卫（`ArtistPanel.vue:309-344`）。

B09_REMEDIATION_R13: DONE 1 / PARTIAL 0
