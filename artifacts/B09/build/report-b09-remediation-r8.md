# B09 施工整改 r8

## N01 范围登记
`src/shared/misc-search-sources.{js,json}` 仍是三站顺序与标签的唯一数据源（`sources.js:5`、`result-model.js:15` 单向消费）；本单不修改这两件。

## F02 · 冲突与绑定证据
- 红：`node --test --test-timeout=60000 tests/unit/web/524-misc-search-conflict-authority.test.js` → `tests 5 / pass 1 / fail 4`（服务端判 verified 的图被前端重算成冲突、详情同屏「未指认任何一位」、页面不读 `target.candidates`）。
- 绿：同命令 → `tests 5 / pass 5 / fail 0`。改：`result-model.js:26` 冲突只取服务端 `attempt.verdict` 并删掉 `hasConflict` 重算；`MiscImageDetail.vue:33` 冲突提示改由 `image.status === 'conflict'` 门控；`MiscSearchPage.vue:238` 读 `action.target.candidates` 并在 `:36` 渲染绑定冲突提示。

## F04 · 未决恢复与继续
- 红：`node --test --test-timeout=60000 tests/integration/misc-search/526-restore-mode.test.js` → `tests 3 / pass 1 / fail 2`（跨会话回读混合 open 批次仍返回已核实分组；文件回来的 `failed(file_missing)` 批次 `canRestore=false`）。
- 绿：同命令 → `tests 3 / pass 3 / fail 0`。改：`wiring/misc-search.js:68-80` 新增恢复读模式（`routes.js:30` `?restore=1` → `misc-search-api.js:36` → 页面 `restore()` 走该模式）；`repository.js:147-152` `restorableBatch`；`restore-plan.js:13-17` 文件已回来的 `failed(file_missing)` 属 G547 第 3 段未完任务。

## F06 · 稳定身份定位
- 红：`node --test --test-timeout=60000 tests/unit/web/525-artist-focus.test.js` → `tests 4 / pass 1 / fail 3`（UID 命中 1 位、名称另命中时不定位；零命中与目标不可见均无反馈）。
- 绿：同命令 → `tests 4 / pass 4 / fail 0`。改：`ArtistPanel.vue:341-364` `focusSingleHit` 只按点击携带的稳定 UID 定位，名称命中只作补充；零／多命中与不可见经同一 `searchError` 如实反馈。

## F08 · 公开面收口
- 红：`node --test --test-timeout=60000 tests/unit/misc-search/526-repository-surface.test.js` → `0 pass / 1 fail`（`transaction` 等四个内部助手仍在公开面）。绿：同命令 `1 pass / 0 fail`。
- `rg -n '\b(transaction|batchRow|decisionRows|requireWritable)\b' src/server/misc-search src/server/wiring/misc-search.js tests/unit/misc-search tests/integration/misc-search` → 只剩 `repository.js:45-70` 的局部常量与用例自身，无外部引用。
- 字节：`repository.js 10427→11006`、`restore-plan.js 978→1367`、`wiring/misc-search.js 4762→5257`、`routes.js 1858→1927`、`result-model.js 5684→5470`、`MiscImageDetail.vue 4541`、`MiscSearchPage.vue 9683→10744`、`misc-search-api.js 2066`、`ArtistPanel.vue 19926`（≤20000）。

## gate
| 项 | 命令 | 实际末行 |
|---|---|---|
| 定向 | `$files=@(rg --files tests/unit/misc-search tests/integration/misc-search -g '*.test.js'); node --test --test-timeout=60000 @files` | `pass 88 / fail 0` |
| 全量 | `node --test --test-timeout=60000` | `tests 1488 / pass 1487 / fail 0 / cancelled 0 / skipped 1 / todo 0` |
| 体积 | 11 类代码后缀过滤 `>20000` | `CODE_COUNT=0` |
| 校验器 | 四支 | `PASS V1–V7`／`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`／`PASS BATCH-TABLE B09`／`PASS ZERO-READER keys=1266` |

## 五项自证
- 1 功能完整：四项红→绿原始输出见上；B09 定向 88/88、全量 0 fail。
- 2 模块化：当前内容指纹由组合根注入（`wiring/misc-search.js:26-29` → `repository.js:39,133,148`），仓库不 import fs；冲突、恢复、定位各一处；未新增 `extends`；无新增模块级可变状态；`CODE_COUNT=0`。
- 3 唯一权威：冲突＝服务端 `verify.js:26-37` 的 `attempt.verdict`（前端 `result-model.js:26` 只读它）；恢复＝`restore-plan.js:13`；再查＝`advance-plan.js:18`；无覆写、无旁路、无兼容层。
- 4 不加判定：删掉 `hasConflict` 派生字段与四个内部助手；`restorableBatch` 有真实消费方（`wiring/misc-search.js:72`）；无不可达分支、无「漏参数给默认」的回退。
- 5 修改空间：每个事实一处表示——冲突看 verdict、恢复看 `needsRestore`、定位看 `focusSingleHit`；改规则只动对应一处。

B09_REMEDIATION_R8: DONE 4 / PARTIAL 0
