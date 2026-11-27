# B06 M1 整改 I-2 — 726 跨站下载状态消费端

## §1 判定表

| 项 | 结论 | 证据 | 说明 |
|---|---|---|---|
| 红态复现 | FAIL 3/4 | `not ok 1`：badge=null、strictKeeps/lenientKeeps=true；`not ok 3/4`：state=downloaded≠not_downloaded；尾行 `# pass 1 # fail 3` | 共享状态未到徽标与筛选 |
| 同内容跨站 | DONE | `tests/integration/download/726-shared-status-consumers.test.js:43` | D/Y 均 downloaded；Y 路径 null、present/owned=1；徽标已下载；两筛选均排除 |
| 内容不同 | DONE | 同文件 `:80` | Y not_downloaded、badge null、两筛选保留 |
| 历史同键（跨站） | DONE | 同文件 `:106` | 新版本 not_downloaded；路径/present/owned null；badge null；两筛选保留 |
| 历史同键（本卡旧文件） | DONE | 同文件 `:133` | 旧路径仍在，但 present/owned null、not_downloaded、badge null |
| 当前版本无内容键 | DONE | 同文件 `:157` | 不回认旧键文件：not_downloaded、badge null |
| 最新版选择 | DONE | `src/server/waterfall/repository.js:82-93,132-139` | 每来源每页只取最新行；共享只认当前 contentKey |
| 状态投影 | DONE | `repository.js:139-150` | statusFile 单一选择；present/owned/downloadState 同源 |
| 徽标消费 | DONE | `src/web/waterfall/waterfall-model.js:77-79` | deleted/downloaded 只读 downloadState |
| 绿态 | PASS 5/5 | `node --test --test-reporter=tap tests/integration/download/726-shared-status-consumers.test.js`；尾行 `# pass 5 # fail 0` | 五个 726 断言全通过 |
| 全量 | PASS | `node --test --test-reporter=tap --test-concurrency=1 --test-timeout=120000`；尾行 `# tests 1623 # pass 1622 # fail 0 # skipped 1` | 串行跑；并行仅快照端口抖动 |
| 单文件体积 | PASS | `CODE_COUNT=0`；本改动最大 `repository.js` 15193 B | 12 后缀受控扫描 |
| 四校验器 | PASS | `PASS V1–V7`；`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`；`PASS BATCH-TABLE B06`；`PASS ZERO-READER keys=1326` | 末行均 PASS |

## §2 最高要求第 2—5 项自证

| 项 | 结论 | 证据 |
|---|---|---|
| 2 模块化 | PASS | 未新增导出/模块；最新版选择为 repository 内私有纯函数；无 `extends`、无 `@state-holder` |
| 3 禁止补丁套补丁 | PASS | 唯一当前版选择与唯一 statusFile；无覆写、无兼容回退、无后置迁移 |
| 4 禁止无意义判定 | PASS | 未加公开面；五条测试覆盖全部分支（同内容/异内容/历史跨站/历史本卡/无键新版） |
| 5 修改空间 | PASS | 共享判定集中在 repository 一处；徽标只读 downloadState；筛选路径未改 |

边界：最终改动仅 `src/server/waterfall/repository.js`、`src/web/waterfall/waterfall-model.js`、授权测试与本报；`src/server/waterfall/filter.js` 最终无改动。未跑 e2e/Playwright、未做 git 写操作。

B06_M1_FIX_I2: DONE 2 / PARTIAL 0
