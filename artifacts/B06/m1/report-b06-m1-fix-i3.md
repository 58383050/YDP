# B06 M1 整改 I-3（B3）报告

判据 = 项目最高要求（五项原文照抄，源 `AGENTS.md`「最高要求」）：功能完整／模块化（四子条＋单文件 20 KB）／禁止补丁套补丁／禁止给不存在的东西加判定／必须留下良好的修改空间。详见 `AGENTS.md`。

## §0 对象

改：`download/service.js`、`card-resolver.js`、`repository.js`、`panel.js`、`admission.js`（仅注释）、`tests/unit/download/712-no-batch-download.test.js`。新增：`download/page-key.js`、`download/task-status.js`、三个 seq 前缀用例。前值原始命中：`D:/tmp/b06-second-r3/a5-hits.txt`（r3 审核席实跑）。当前树含他单未提交改动，本单只动上述路径。

## §1 判定表

| 项 | 结论 | 证据 | 一句话 |
|---|---|---|---|
| 红用例 | RED | `node --test .../712-single-batch-gate.test.js` → `Missing expected exception: 已解析单位入口不再判批量形态`；711/717 用例 `ERR_MODULE_NOT_FOUND`（page-key.js、task-status.js 尚不存在） | 三条用例在旧实现上失败，非事后补写 |
| 绿态 | GREEN | `node --test tests/unit/download/*.test.js tests/integration/download/*.test.js` → `tests 120 / pass 120 / fail 0`；全量 `tests 1629 / pass 1628 / fail 0 / skipped 1` | 绿态含既有 712 路由与 708/711/717 全部回归 |
| B3-1 批量形态一处 | DONE | `service.js:184` 唯一 `Array.isArray(card.items)`；`service.js:148 request()` 已无该判定 | 批量只在请求面 `requestCard` 判一次，已解析入口只认单张单位 |
| B3-2 页键域内唯一 | DONE | `page-key.js:3` 唯一 `function pageIndexOf`；消费 `service.js:22,123`、`card-resolver.js:37` | 解析移出取源模块，选页与受理校验共灭 |
| B3-2 页键跨域副本 | PARTIAL 1 | `preview/hd.js:109`、`waterfall/repository.js:124`、`sort-key.js:46` 仍各自解析 `^p(\d+)$` | 三处超本单可写面（§4 边界），需共享模块另行派单 |
| B3-3 在办状态唯一 | DONE | `task-status.js:3` 唯一集合；`repository.js:3,5` 建 SQL、`panel.js:2,19` 分类 | 字面集合不再由仓储导出、面板不再自建 Set |

## §2 rg 前后

命令 `rg -n 'function pageIndexOf|const ACTIVE|const RUNNING|Array\.isArray\((card|input)\.items\)' src/server/download`。

| 事实 | 前（a5-hits.txt） | 后 |
|---|---|---|
| 批量形态 | `service.js:150`、`:184` 两处 | `service.js:184` 一处 |
| 页键解析 | `card-resolver.js:10`（取源模块内导出） | `page-key.js:3` 独立模块 |
| 在办集合 | `repository.js:5` 导出＋`panel.js:4` 自建 Set | `task-status.js:3` 一处 |

## §3 共灭问答

| 模块 | 移走该问题，哪些输出一起失效 |
|---|---|
| `page-key.js` | 移走页键解释：`card-resolver.js:37` 选站点页、`service.js:22,123` 受理校验与命名索引同时失效（两方唯一来源） |
| `task-status.js` | 移走在办词汇：`repository.js:61,110,118` 有效任务/中止/恢复查询与 `panel.js:19` 运行项分类同时失效 |
| `service.js` | 移走请求面：`requestCard` 的批量拒绝与单卡受理同灭；`request()` 不再带批量分支，输出只剩已解析单位建任务 |
| `card-resolver.js` | 移走卡片取源：唯一输出 `resolveCard` 失效；页键解析已不属其输出（不再随它存亡） |
| `repository.js` | 移走任务表持久化：建/查/结算/中止全失效；在办集合只是引用 `task-status`，不再自产 |
| `panel.js` | 移走进度投影：`running`、`history`、`badge` 同灭；状态分类来自 `task-status`，非本模块权威 |

## §4 Gate

| 命令 | 末行／结果 |
|---|---|
| 下载域 `node --test`（unit＋integration） | `tests 120 / pass 120 / fail 0` |
| 全量 `node --test --test-concurrency=4` | `tests 1629 / pass 1628 / fail 0 / skipped 1`（端口环境） |
| 12 后缀体积扫描 | `CODE_FILES=755 OVER=0 MAX=19992` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `PASS BATCH-TABLE B06` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1326` |
| `rg -n '\bextends\b' src/server/download` | 退出 1、零命中 |

新增两模块无模块级可变状态（仅冻结常量与纯函数），无需 `@state-holder`。

## §5 最高要求自证

1. 功能完整：712/711/717 三条 seq 各有以 seq 开头的可运行用例，红态与绿态均在 §1；未丢原有用例（下载域 120 全绿）。
2. 模块化：新事实各落独立纯函数模块，依赖单向（service/resolver→page-key；repository/panel→task-status，无反向）；组合注入不变；无 extends、无新增可变状态；最大文件 19992 B。
3. 禁止补丁套补丁：删除旧判定与旧导出，不保留兼容层；批量规则唯一实现在 `service.js:184`。
4. 禁止给不存在的东西加判定：`request()` 去掉不可达的批量分支；未新增无调用方导出（`isActiveStatus` 由 panel 消费，`ACTIVE_STATUSES` 由 repository 消费）。
5. 修改空间：同一事实只剩一处表示（域内），消费方改分类只动 `task-status.js`，改页键只动 `page-key.js`。

注：账目 712 的 `loc=service.js:150` 随本次权威迁移应改指 `service.js:184`；账目只读，未改，提请主控回填。

B06_M1_FIX_I3: DONE 5 / PARTIAL 1
