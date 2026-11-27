# B08 M3 二审 r1 整改交付

执行席复测 F01–F05 通过。阻断依据为 `artifacts/B08/review/B08-m3-build-second-r1.md`，本报告记录候选施工证据。

## 逐项结果

| 阻断 | seq | 实现位置 | 本轮实跑证据 |
|---|---|---|---|
| F01 | 105、1089 | `src/web/shell/similarity-notifications.js:25`、`:113`、`:151` | `105-a01-reselection.test.js` 把再次勾选时的 GET 挂起。待核实时红底，GET 返回新活动轮后红底 1。SQLite 探针两次读取画师 7，最终 `{"count":1,"state":"red"}`。 |
| F02 | 810、1043 | `src/web/shell/similarity-notifications.js:91`、`:133` | `810-a01-reconnect.test.js` 断言离页后按完成序补取、启动历史抑制、同键合并、清理后去重及运行轮并存。SQLite 探针在重连后产出一项 `A01:8`，`solved=true`、`reordered=true`。 |
| F03 | 1043、1054 | `src/web/shell/NotificationSidebar.vue:168`、`:187`、`src/web/shell/stream-wiring.js:42` | `1054-a01-run-fence.test.js` 的 `BEFORE_RUN_ID`、`AFTER_RUN_ID` 均通过。完成事件先到时等待快照，新代际确认后只留下 `A01:7`，旧轮 `A01:9` 的迟到回执在两种顺序均未写入。 |
| F04 | 105、1089、1054 | `src/web/shell/similarity-notifications.js:113`、`:151` | `1054-similarity-restart.test.js` 断言重启时发出确切轮号 GET，已完成的较新轮不造成瞬时绿底。SQLite 探针重核画师 9 的轮 5，恢复 `A01:9/running`，徽标红底 1。 |
| F05 | 1043 | `src/web/shell/similarity-notifications.js:34`、`:58` | `1043-similarity-entry.test.js` 的 `FINAL_ACTIVE_COMPLETION` 通过。SQLite 探针最后完成的是较早开的轮，实际显示「相似度检索完成，瀑布流顺序已重排」。 |

[选择] 断线补取使用既有完成序分页读面。它能重新取到开轮顺序和完成顺序交错的轮次。仅重读最新轮无法覆盖这类事实。重连握手沿用现有通知快照的 `runId`，订阅使用原 SSE。四条报告探针使用原内存 SQLite 与轮次路由，只加上生产新增消费的 `readCompleted` 依赖，并对输出断言，退出 0。

## 实跑门禁

- 五个文件的专项探针与生命周期用例共 10 通过、0 失败，含 F03 双顺序。
- `npm.cmd run build` 退出 0，729 个模块。Chrome 冒烟复用现有脚本，运行态、离页、完成及清理通过。
- `node --test --test-concurrency=1 "tests/unit/web/*.test.js" "tests/unit/notifications/*.test.js" "tests/integration/notifications/*.test.js" "tests/unit/platform/m7-negatives.test.js"` 输出 320 通过、0 失败、0 跳过。
- 需求包 `PASS_PACKAGE_CHECKS_ONLY`。四校验器末行为 `PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B08`、`PASS ZERO-READER keys=1733`。
- `CODE_COUNT=0`，`src/server/main.js=19430 B`，`src/web/shell/store.js=17275 B`。`git diff --check` 退出 0。
- `node tools/export-contract.mjs --seqs "105,810,1043,1089,1053,1054" --out artifacts/B08/m3/contract-snapshot.json` 输出 `modules=420 seq=190/6 missing=0 state=16`。
- `fill.json` 为 UTF-8 无 BOM，24 行，六条义务的证据和行号已回填。依照本轮写入范围，生成对照表仍为上一版。范围级任务发现、A09 供方和全仓门禁沿用原交付报告登记。

## 最高要求第 2—5 项执行席自证

2. **模块化**。轮次控制器负责核实、补取和投影，侧栏负责通知运行身份和生命周期。调用走既有 HTTP 与事件契约。新增水位、请求代次和待处理事件由相应实例持有，零新增模块级可变状态、零新增继承，体积检查无超限。
3. **禁止补丁套补丁**。实时轮次、断线完成序与重排结果均取自 B05 现有读面。重连门控复用 F13 通知快照，补取与实时轮次进入同一合并。
4. **公开面和判定**。控制器新增的失效入口由侧栏重连和卸载直接调用。启动与重连通过同一 `runId` 核验，有调用方的独立通知快照读取路径已通过既有集成测试。
5. **修改空间**。重新勾选、精确轮次重核和重连集中复用核实入口。完成排序集中消费 `completedSeq`，徽标纯判定和文案继续由既有模块消费对应事实。
