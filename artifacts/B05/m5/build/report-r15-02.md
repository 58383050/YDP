# B05 M5 整改 r15-02（二审 r9 F-02／B02）：持久游标只按连续已交付前缀推进

结论：游标语义由「最后应用成功的轮完成序」改为「连续已交付前缀」，缺口未补时后轮照常应用与通知、
游标停在缺口前，重载后由既有补取入口（`completed_seq > 游标`）从缺口重来。只改会话一处，服务端、
`WaterfallPage.vue`、e2e 脚本均未动；未新增模块级可变状态、未新增兼容分支。

## ① 根因与改法（文件:行）

**根因**
- `src/web/waterfall/similarity-session.js:118-124`（改前 `:115-122`）：唯一提交点把游标直接写成
  **本轮**的完成序 `writeSimilarityCursor(storage, artistId, detail.completedSeq)`；而
  `src/web/waterfall/similarity-model.js:27-31` 的写入是「只增不减」。
- 于是失败轮留在内存重试槽（`similarity-session.js:55-94`）时，后轮独立完成即把持久游标推过缺口；
  `src/server/similarity/repository.js:172-192` 的补取按 `completed_seq > afterCompletedSeq` 查询，
  重载后新会话从被推过的游标起补取，缺口轮永久漏交付。

**改法**（仅 `similarity-session.js` 两处）
- `src/web/waterfall/similarity-session.js:24` 增会话内 `deliveredSeqs`（artistId → 已完成交付、
  但越过连续前缀尚未折入游标的完成序集合）。非模块级状态，不进 localStorage。
- `src/web/waterfall/similarity-session.js:117-124` 提交点改为 `advanceCursor(...)`，通知与出队不变。
- `src/web/waterfall/similarity-session.js:126-142` 新增 `advanceCursor`：把本轮完成序记入集合后，
  从持久游标处连续折入（`while (delivered.has(next + 1))`，折入即从集合删除），只有连续区段补满才写
  游标；存在缺口则停在缺口前、不写。无游标（首次启用）沿用 `handleSelectionChanged` 既有基线语义
  （历史视为已读），从本轮起算。
- 唯一解释：持久游标＋缺口集合两态互斥——某完成序要么已折入游标，要么在集合里等缺口；不存在第二份
  持久表示，也没有第二套推进路径（重试入口仍是原 `replayPending`／正常入口）。

## ② 红态实跑

用例：`tests/unit/waterfall/1041-cursor-prefix.test.js`（4 条，seq 前缀 1041）

1. `1041 缺口未补时后轮只应用与通知，游标停在缺口前（反例：取最大已完成序会写成 2）`
2. `1041 缺口补齐后游标一次折到已交付集合的连续末端（跳过已交付的后轮）`
3. `1041 重载后新会话从缺口补取：轮 1 与轮 2 各交付一次`
4. `1041 后轮先到、更早轮后到：游标按已交付集合的连续末端推进`

新增用例先在改前代码上跑：第 1、第 4 条断言 `'2' !== '0'`、`'3' !== '0'`（游标被推过缺口）。
实现落码后再做反例探针：把 `commitConsumption` 的推进改回
`writeSimilarityCursor(storage, artistId, detail.completedSeq)`（即「取最大已完成序」），实跑：

```
$ node --test tests/unit/waterfall/1041-cursor-prefix.test.js
✖ 1041 缺口未补时后轮只应用与通知，游标停在缺口前（反例：取最大已完成序会写成 2） (4.7587ms)
✖ 1041 缺口补齐后游标一次折到已交付集合的连续末端（跳过已交付的后轮） (0.6227ms)
✔ 1041 重载后新会话从缺口补取：轮 1 与轮 2 各交付一次 (0.5951ms)
✖ 1041 后轮先到、更早轮后到：游标按已交付集合的连续末端推进 (0.5162ms)
ℹ tests 4
ℹ pass 1
ℹ fail 3

✖ 1041 缺口未补时后轮只应用与通知，游标停在缺口前（反例：取最大已完成序会写成 2）
  AssertionError [ERR_ASSERTION]: 缺口未补：游标不得推过轮 1
    actual: '2'
    expected: '0'
✖ 1041 缺口补齐后游标一次折到已交付集合的连续末端（跳过已交付的后轮）
  AssertionError [ERR_ASSERTION]: 轮 1 未交付，轮 2 单独不得推进游标
    actual: '2'
    expected: '0'
✖ 1041 后轮先到、更早轮后到：游标按已交付集合的连续末端推进
  AssertionError [ERR_ASSERTION]: 缺 1、2：轮 3 单独不得推进游标
    actual: '3'
    expected: '0'
```

探针后已复原实现，复跑 4/4 绿。

## ③ 绿态（逐文件＋全量）

逐文件：

```
$ node --test tests/unit/waterfall/1041-cursor-prefix.test.js
✔ 1041 缺口未补时后轮只应用与通知，游标停在缺口前（反例：取最大已完成序会写成 2）
✔ 1041 缺口补齐后游标一次折到已交付集合的连续末端（跳过已交付的后轮）
✔ 1041 重载后新会话从缺口补取：轮 1 与轮 2 各交付一次
✔ 1041 后轮先到、更早轮后到：游标按已交付集合的连续末端推进
ℹ tests 4 / pass 4 / fail 0
```

相邻既有用例（会话、一次性消费、零订阅、跨断线补取、选中接线）11 文件：

```
$ node --test tests/unit/waterfall/similarity-session.test.js \
    tests/unit/waterfall/1041-apply-result.test.js tests/unit/waterfall/1041-complete-once.test.js \
    tests/unit/waterfall/1041-session-entry.test.js tests/unit/waterfall/1041-verify-retry.test.js \
    tests/unit/waterfall/688-session-scope.test.js tests/unit/waterfall/689-reorder-fact.test.js \
    tests/unit/waterfall/1068-out-of-scope.test.js tests/unit/waterfall/683-start-no-poll.test.js \
    tests/unit/web/1068-selection-wiring.test.js tests/unit/web/689-document-reorder.test.js
ℹ tests 26 / pass 26 / fail 0
```

其中「丢响应重试只发一次」（`689-reorder-fact.test.js`）、「零订阅者不推进游标」
（`similarity-session.test.js:78`）、「跨断线补取」（`tests/integration/similarity/689-http-sse-contract.test.js`）
保持绿。

全量：

```
$ node --test "tests/unit/**/*.test.js" "tests/integration/**/*.test.js"
ℹ tests 1111 / pass 1110 / fail 0 / skipped 1
```

**既有用例的必要位移（1 处）**：`tests/unit/waterfall/1041-apply-result.test.js:19` 把测试内
storage 由空改为预置 `similarity_cursor_7=4`。该用例原断言「重试成功后游标写成本轮完成序 5」，
其前提是旧语义（游标＝最新完成序）；在新语义下（基线 0 + 完成序 5 有缺口）游标本就不得写，
故把夹具改为「游标 4 已持久、完成序 5 紧接连续前缀」，用例主张（失败不写、成功才写、只写一次）
一字未改。

e2e 未跑：本单禁改 e2e 脚本，闸门按 AGENTS §6（`node --test`＋体积＋四校验器）。按新语义，
`tests/e2e/waterfall/similarity-subscription.spec.js:57-61` 的「完成事件后游标非空」仍成立
（无游标时从本轮起算）——属推理，未实跑。

## ④ 体积与 CODE_COUNT

| 文件 | 字节 |
|---|---|
| `src/web/waterfall/similarity-session.js` | 13,097 |
| `tests/unit/waterfall/1041-cursor-prefix.test.js` | 6,775 |
| `tests/unit/waterfall/1041-apply-result.test.js` | 2,683 |

```
$ $ext=('.js','.mjs','.cjs','.jsx','.ts','.tsx','.vue','.css','.scss','.sass','.less','.html')
   Get-ChildItem src,tests -Recurse -File | ? { $ext -contains $_.Extension -and $_.Length -gt 20000 }
CODE_COUNT=0
```

同目录另跑 AGENTS §6 的全文件口径：`>20000` 共 2 件，均为 `.json` 登记数据
（`src/server/pinyin-table.json` 266,981 B、`src/server/tag-cn.json` 388,749 B，已在提交 `ef53221` 入库），
不属 `pre-commit` 的代码扩展名范围，本单未改其内容。

## ⑤ 五项自证

1. **功能完整**：本单唯一 seq＝1041（F-02／B02）。落地证据＝上述 4 条用例名（`1041-` 前缀文件）
   与 `similarity-session.js:126-142`；断言覆盖「缺口未补不推游标」「缺口补齐折到连续末端」
   「重载后从缺口补取、两轮各一次」「乱序到达时停在最小缺口前一位」。未交付项：无。
2. **模块化**：依赖方向不变（会话仍只 import `similarity-model.js`／`similarity-api.js`，未新增 import，
   未深引用服务端）；推进逻辑收在会话内部函数，移走「连续前缀」这一问题则游标推进整体失效，而视图
   应用／通知／出队不受影响（共灭可判）；无 `extends`；`deliveredSeqs` 是工厂闭包状态，非模块级，
   `tools/export-contract.mjs` 快照仍为 `state=0`，`@state-holder` 名单不变；单文件 13,097 B < 20 KB。
3. **禁止补丁套补丁**：游标推进只有一处权威实现（`advanceCursor`），原「写本轮完成序」被替换而非叠加；
   无覆写、无兼容层、无第二套推进路径。
4. **禁止给不存在的东西加判定**：未新增公开面（`advanceCursor` 不导出、不挂到返回对象）；未新增校验
   或不可达分支；`?? completedSeq - 1` 沿用既有「无游标＝基线」规则，不是新的防御性回退。
5. **修改空间**：一处调用点 + 一个函数 + 一个集合；同一事实只有一种表示——完成序要么已折入持久游标，
   要么在缺口集合中等待，折入即从集合删除；服务端补取契约与 `similarity-model.js` 的只增写入均未改。

**未改动清单（按禁改项）**：`src/web/waterfall/WaterfallPage.vue`、`src/server/**`（含
`similarity/repository.js`）、`tests/e2e/**`、`dist/`；未提交。
