# B03 · seq 549 空目录绑定与否认分拆

2026-12-14，基线 `f893e46`。定向通过，扩大回归仍有 3 项失败，未收口。接手时工作区已有五个生产模块的修改、`25-empty-folder.test.mjs` 和 549 的部分用例。派单末尾 MUTATE 仅列 549 测试与本报告，本轮只补测试并验证已有实现。未连接或修改生产数据库。以下复现使用临时库、本地 HTTP 与代理夹具，未对生产 #582 操作。

## 两条路径

- `src/server/identity/startup-discovery.js:265` 原先跳过没有作品和账号线索的目录。工作区保留零绑定、无在库图片的目录，在第 342 行进入目录识别，提交前复查路径、账号及图片。`src/server/identity/artist-links.js:10` 复用名称顺序和 `src/server/platform/adapters/booru-artist.js:2` 精确名，YWiki 与 Y 共用 Y 记录，随后 D、P。P 需要唯一同名待办 UID，且主页名和 UID 均核对成功。未覆盖无 UID 的 Pixiv 名称搜索或独立 Wiki 别名搜索。`src/server/identity/binding.js:165` 写来源名并确认、登记抓取。`tests/integration/identity/25-empty-folder.test.mjs:5` 四种来源均验证无作品请求、自动确认和抓取登记。
- `src/server/identity/split-candidate.js:111` 按规范目录名取得目标 ID，`src/server/identity/binding.js:275` 优先复用该 ID，`src/server/library/split-folder.js:18` 允许复用未登记空目录及归属一致的已登记目录。原先存在即拒绝。已有匹配文件仍走原作品归属、旋转文件、包迁移和回滚流程。`tests/integration/identity/549-independent-files.test.mjs:234` 复现 niliu_chahui 否认 Y 45022，返回 200，qys3 ID 不变，候选转 denied。
- 549 本轮增加 `:190` 的 populated 情形，验证已扫描目录中原图与索引保留，迁入图片、`.rot` 与 `.mpkg`。`:219` 断言同站其他 UID 仍返回 409、源图与归属保留、候选仍 pending。

## 红绿实测

1. 先补用例。Node v24.21.0 通过 `node:module` 的 `registerHooks` 仅在测试进程内以 `git show HEAD:<路径>` 加载上列五个生产模块，依次导入下列两个工作区测试。19 tests / 10 pass / 9 fail，四个空目录匹配失败、四种目录复用及 qys3 失败，复用断言输出 `artist_folder_conflict`、`409 !== 200`。这是对照重放，已有实现早于本轮。
2. `node --test --test-reporter=spec tests/integration/identity/25-empty-folder.test.mjs tests/integration/identity/549-independent-files.test.mjs` 实测 19 tests / 19 pass / 0 fail。
3. `node --test --test-concurrency=2 --test-reporter=spec` 传入 `tests/{unit,integration}/{identity,library}` 下全部 62 个 `.test.js`、`.test.mjs` 文件，385 tests / 382 pass / 3 fail。`tests/integration/identity/25-real-startup.test.mjs:158` 的 normal、busy、cross 未在 30 秒内清空 159 个待办。单跑 normal 剩 5，子进程加载 HEAD 五模块时为 0。
4. `src/server/identity/startup-discovery.js` 的 `runRound` 按作品来源等待前序任务，空目录没有来源键，六个额外目录直接与待办并发。[选择] 在 `const dependencies` 前让 `artist.emptyName` 等待 `Promise.all(fronts.values())`，保留已有作品分站调度，避免将所有画师串行化。仅在夹具子进程内存中验证这一处变化，normal、busy、cross 分别 `works=160/160/161`、`pending=0/0/0`，3 pass / 0 fail。未写入源码，不能计入当前工作区通过数。需要将该源文件加入 MUTATE 后落盘复测。

## 校验与副作用

- 变更前后需求包核查 `PASS_PACKAGE_CHECKS_ONLY`。`node tools/verify-batch-plan.mjs` → `PASS V1–V7`，`node tools/verify-schedule.mjs` → `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，`node tools/verify-batch-table.mjs B03` → `PASS BATCH-TABLE B03`，`node tools/verify-readers.mjs` → `PASS ZERO-READER keys=2227`。
- 按钩子扩展名检查 `src` 和 `tests`，`CODE_COUNT=0`。不筛扩展名有 101 个 PNG、2 个 JSON 超限。549 测试 14334 B。默认 `git diff --check` 报测试末行 CR，按 `cr-at-eol` 检查通过。
- 归属导出 `SNAPSHOT modules=541 seq=408/1 missing=0 state=33`。本轮指定 `--out NUL` 希望丢弃输出，实际覆盖了根目录原有未跟踪文件 `NUL`，超出写入清单，原内容无 Git 基线可恢复。未提交、未推送。

## 第 2—5 项自证

2. 模块化。新增断言仅通过既有夹具、HTTP 和仓库接口核对，未引入跨模块内部读取、继承或模块级可变状态。目录发现、账号写入和文件迁移仍归各自模块。体积检查通过。
3. 无补丁链。新增测试调用现有否认入口，沿用迁移事务。调度对照仅用于诊断，未留运行时覆写或旁路。
4. 校验有实际对象。两个新增场景都创建真实临时目录和索引，分别验证原图保留和不同 UID 冲突，没有新增生产校验或无调用接口。
5. 修改空间。复用现有 setup 和参数化目录用例，冲突情形独立断言，未复制命名顺序或作品筛选实现。
