# CLOSING-9 一审（整改后独立复审）

- 席位：审核席 `group/group`（独立会话；本报告为唯一交付物）
- 候选：`d11abac6f6a90ff2f25c98a281ed0539c04c0c5e` 工作树（未提交；`git diff HEAD --stat` 实测 `153 files changed, 8484 insertions(+), 3644 deletions(-)`）
- 审核基线：`artifacts/closing-9/review.md`（F-01—F-04）、`artifacts/closing-9/rem-r1.md`、`artifacts/B12/rulings.md:357-376`（R-24 / R-26 / R-27）、`REVIEW.md`
- 审核范围：F-01（R-24 端口卡片账号：邮箱与名字、登录/退出）、F-02（R-27 单画师目录反查匹配即早停）、F-03（迁移复核拒绝后跳过启动扫描）、F-04（清理无生产消费者的公开面、`verify-readers` 无新增 `TEST_ONLY`）；`CODE_COUNT=0` 与四校验器
- 结论：**FAIL**。F-01—F-04 均已闭合，但 R-26 的修复引入了 PT29 / G-CAND-259 空态条件反转与账目锚点失真（F-05），五项最高要求未同时成立。

## 一、结论摘要

| 项 | 内容 | 结论 |
| --- | --- | --- |
| F-01 | R-24 端口卡片账号（邮箱/名字、登录/退出） | PASS |
| F-02 | R-27 单画师目录反查匹配即早停 | PASS |
| F-03 | 迁移复核拒绝后跳过启动扫描 | PASS |
| F-04 | 清理无生产消费者的公开面、无新增 `TEST_ONLY` | PASS |
| F-05 | R-26 修复使 PT29 / G-CAND-259 空态条件反转、唯一 e2e 被替换、账目锚点失真 | **FAIL**（§1.1；兼 §1.4） |

## 二、逐项核对

### F-01 · R-24 端口卡片账号管理：PASS

**实现面**

- `src/server/platform/routes.js:26-48`：`GET/POST/DELETE /api/platform/ports/:port/account` 三条路由共用同一端口解析；端口无归属平台时 `404 account_port_not_found`（`:33`）。
- `src/server/platform/sessions.js:8-9`：`@state-holder platform-sessions` 以「平台或数字端口」为作用域持有已核验会话；`:26-40` 的 `activateSession` 在端口作用域下保存 `email`。
- `src/server/platform/accounts/login.js:119-142`：`startLogin(platform, port)` 以端口为在途去重作用域；`:148-210` 的端口登录经 `{ kind: 'port', port }` 出口发起，`completePortLogin` 读取名字/邮箱后激活端口会话。
- `src/server/platform/accounts/browser.js:16-59`：端口登录使用临时浏览器配置（`:27` 对端口流程不传持久 `userDataDir`），并加 `--proxy-server=http://127.0.0.1:<port>`（`:28`）。
- `src/web/dashboard/PortCard.vue:86` 在展开时渲染 `PortAccount`；`src/web/dashboard/PortAccount.vue:1-11` 显示名字、邮箱、登录、退出；`PortMonitorPage.vue:12-18` 的 P 卡固定 `account-managed`，`:34-40` 的 Y/D 卡按 `!!view.source` 开启。

**可运行证据**

- `tests/integration/platform/262-port-accounts.test.mjs:6`（`262 R-24: port login and logout affect only the selected card`）：真实 HTTP 路由覆盖 `7911/7912/7907/8377` 四口；断言各口独立、慢核验后续轮、退出只影响所选口（`:49-52`）、未知口 404（`:52`）。
- `tests/e2e/dashboard/262-source-ports-and-gallery-import.spec.js:30`（十张端口卡逐张登录/退出）、`:69`（真实 `main.js` 下十口均返回未登录）。
- 本次独立运行 `node --test --test-concurrency=1` 覆盖上述 Node 用例：`tests 14 / pass 14 / fail 0`。

**边界（不阻断）**

- 真实 Y/D/P 站点的名字与邮箱抓取未在离线环境实测；`rem-r1.md` §执行口径已声明该边界，`browser.js:61-100` 为按站点的选择器实现。归 W-02。

### F-02 · R-27 单画师目录反查匹配即早停：PASS

**实现面**

- `src/server/wiring/artist-rename.js:25-43`：`collectSamples` 每取一份样本先判「当前来源名是否等于目录名」，命中且 `judgeSample` 复核为 `present` 时立即 `return null`（`:40-43`），不再请求该画师后续样本；未命中才继续既有汇总、冲突判断与改名事务。

**可运行证据**

- `tests/integration/library/640-startup-library-scan.test.mjs:42` 的用例在 `:61` 断言 P/Y/D 各只请求 `101`；`:64` 的用例在 `:88` 断言 `101` 不匹配时 `102` 命中后不再请求 `103`。
- 本次独立运行该文件：`tests 3 / pass 3 / fail 0`，用例名分别为 `640 real server startup imports disk artists and images and selects new artists`、`640 PID, YID and DID lookups stop at the first verified folder match`、`640 an earlier nonmatch does not suppress a later verified folder match`。

### F-03 · 迁移复核拒绝后跳过启动扫描：PASS

**实现面**

- `src/server/wiring/migration-domain.js:33-34`：`startupReady` 归一到「复核完成且作业状态为 `idle`/`done`」；复核拒绝时为 `false`。
- `src/server/main.js:400-403`：仅 `ready === true` 时执行 `library.verifyAtStartup()`；`:421-422` 用同一 `ready` 闸住启动自动改名。
- `src/server/migration/resume.js:58-66`：`resume()` 为 async，冲突经 `job.run` 拒绝向上传递。

**可运行证据**

- `tests/integration/migration/520-switch-state-resume.test.js:22`（`520 real startup preserves the gallery index when migration recheck rejects the committed target`）：真实子进程启动、真实 SQLite、受控切换；`:60` 断言 `migration_state_inconsistent`，`:62-66` 断言原 `alice` 画师与原文件索引仍在（`present=1`）。
- 本次独立运行该文件（与 262/640/图库切换/仪表盘路由同批）：14 例全部通过，含该 520 用例。

### F-04 · 清理无生产消费者的公开面、无新增 `TEST_ONLY`：PASS

**实现面**

- `src/server/library/routes.js:35`：`rescan = async () => ({ scan: scanner.scan(), presence: await presence.verifyPresence() })` 成为扫描与存在性核查的唯一装配出口；`:41-44` 的生产服务不再导出 `scanner`；`:84-87` 的 `POST /api/library/rescan` 直接使用 `rescan`。
- `src/server/migration/job.js:166-168`：迁移状态暴露 `roots[].scan`；`src/web/settings/MigrationPanel.vue:76-78` 是生产读点，显示「图库扫描：新增 N，移除 M」。
- `tests/e2e/dashboard/262-source-ports-and-gallery-import.spec.js:110` 断言 `新增 1，移除 0`，证明该字段有真实 UI 消费链。
- `node tools/verify-readers.mjs` 实测末行 `PASS ZERO-READER keys=1874`；与 HEAD 基线逐条比对，`TEST_ONLY` 集合均为 90 条、内容一致（仅 key 总数 `1871 → 1874`），不存在 `createLibraryServices.scanner` 新增 `TEST_ONLY`。

### F-05 · R-26 修复使 PT29 / G-CAND-259 空态条件反转（FAIL，§1.1 / §1.4）

**问题类别**：需求义务失真 + 账目锚点指向错误实现 + 不可达/误导性分支（REVIEW §1.1 第一、三分句；§1.4）。

**候选证据链**

| 证据 | 事实 |
| --- | --- |
| `src/server/crawl/port-observer.js:246` | 本次 R-26 修复新增 `otherPorts = new Set([...Object.keys(AUXILIARY_SOURCE_PORTS).map(Number), ...allRows.map((row) => row.port)])`，无条件把 Y/D 端口放入「其他来源」。 |
| `src/server/crawl/port-observer.js:277` | `other = [...otherPorts].filter((p) => !candidateSet.has(p))`；`candidateSet` 只含 P 候选口。 |
| `src/server/platform/egress-ports.js:3` | `AUXILIARY_SOURCE_PORTS = Object.freeze({ 7907: 'D', 8377: 'Y' })`（本次新增文件，`git status` 为 `??`）。 |
| `src/server/platform/limits.js:13` | `PORT_CANDIDATES` 固定为 `7911—7918`，与 `7907/8377` 不相交。 |
| 推论 | 只要 `GET /api/dashboard/ports` 成功，`other` 至少含 `7907`、`8377` 两张卡；PT29 的「缺少任何真实可监控逐口数据」条件永远不再产生空态。 |
| `tests/unit/crawl/port-observer.test.js:116` | 该用例只有 `7911` 的观测行，仍断言 `view.other.map((item) => item.source)` 等于 `['D', 'Y']`；独立运行 9 例全过，直接证明「无 D/Y 观测数据」时也必出两张卡。 |
| `src/web/dashboard/PortMonitorPage.vue:28-30` | 空态分支 `v-if="other.length === 0"` 仍在，但成功响应下不可达；`:60` 的初始 `other: []` 使其只在首次加载或首读失败时闪现，文案「其他来源：暂无可监控端口」此时是失实陈述。 |
| `src/web/dashboard/labels.js:103` | `OTHER_EMPTY = '其他来源：暂无可监控端口'` 仅服务上述失实/误导分支。 |
| `tests/e2e/dashboard/port-monitor.spec.js:156` | 当前该行是 `262 / R-26 端口监控同步显示 D 7907 与 Y 8377`，断言的是两张卡与 D/Y 标识；HEAD 同位置的 `247 其他来源分组：无逐口数据时一行紧凑空态，不生成虚假端口卡` 已被本次 Diff 替换（`git diff HEAD -- tests/e2e/dashboard/port-monitor.spec.js` 可复现）。 |
| `artifacts/acceptance/G_需求到新实现_验收矩阵.csv:248` | `G-CAND-259` 仍为 `已实现`，`实际证据` 指向 `tests/e2e/dashboard/port-monitor.spec.js:156`；该行现在证明的是 R-26 卡片，而非 259 的空态。 |
| `artifacts/B12/rulings.md:367-370` | R-26 原文只要求「端口监控页面同步显示 Y 源与 D 源端口卡片」，未记录 247/PT29 被废止或条件被替代。 |
| `_intake/extracted/R275_D018/03_按模块检索当前规则/M05_S04仪表盘与抓取.json:378` | PT29=B 原文：「当缺少任何真实可监控逐口数据时只呈现一行或紧凑区域『其他来源：暂无可监控端口』，不生成虚假Y/D/K端口卡……若以后确实有可靠端口数据，分组按照PT26=A默认直接显示真实卡片。」 |

**判断**

1. 现行行为与 PT29 原文的条件相反：无逐口数据时显示 D/Y 卡片，加载中/首读失败时反而显示「暂无可监控端口」。
2. 唯一覆盖 247 空态的 e2e 已被 R-26 用例替换；`G-CAND-259` 的 `已实现` 与证据锚点因此失真（§1.1 第三分句）。
3. 若 R-26 的意图确实是「Y/D 是真实可监控端口，故 PT29 空态永不出现」，则必须留下明确裁定并同步删除/改写空态分支、`OTHER_EMPTY` 与 `G-CAND-259` 的账目；当前三者都还在，且没有任何裁定记录。两种解释下现候选都不能 PASS。
4. 这不是对 `review.md` 已放行项的翻案：`review.md` 的 R-26 核对只看了「两卡可见」，未核 247 的联动；本项由本候选对 `port-observer.js:246` 的改动直接引入（该文件 mtime 23:49，晚于 `review.md` 的 23:32），属本轮 Diff 的直接消费方回归（REVIEW §4.2 允许在 r1 全量建池）。

**复现命令**

```text
node -e "import('./src/server/platform/egress-ports.js').then(m=>console.log(Object.keys(m.AUXILIARY_SOURCE_PORTS)))"
# 实际输出： [ '7907', '8377' ]

node --test --test-concurrency=1 tests/unit/crawl/port-observer.test.js
# 实际输出： tests 9 / pass 9 / fail 0；其中 :116 断言 other = ['D','Y']

rg -n "port-monitor-other-empty" src tests
# 实际输出仅： src\web\dashboard\PortMonitorPage.vue:28（无任何测试引用）

git diff HEAD -- tests/e2e/dashboard/port-monitor.spec.js
# 实际输出： 247 空态用例被 262/R-26 用例替换（4 insertions / 5 deletions）
```

**整改方向（供主控分诊）**

- 若 247 仍有效：恢复「无真实逐口数据 → 一行紧凑空态、不生成 Y/D 卡」的条件，R-26 的 Y/D 卡只在有可靠端口数据时出现；需与 R-26 的「同步显示」重新对齐。
- 若 R-26 优先：由用户/主控补一条明确裁定，删除 `PortMonitorPage.vue:28-30` 与 `labels.js:103`，并把 `G-CAND-259` 改为 `不涉及`（附裁定行号），不得继续以 `port-monitor.spec.js:156` 充当 259 的证据。

## 三、门禁与体积

| 检查 | 实际输出 |
| --- | --- |
| 单文件体积（与 `pre-commit` 同扩展名口径） | `COUNT=0`；`src/server/main.js = 19772 B` |
| `node tools/verify-batch-plan.mjs` | 末行 `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 末行 `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B04` | 末行 `PASS BATCH-TABLE B04`（统计：已实现 282 / 待依赖 33） |
| `node tools/verify-readers.mjs` | 末行 `PASS ZERO-READER keys=1874` |
| 需求包完整性 | `PASS_PACKAGE_CHECKS_ONLY`；`files=102, G=536, nonG=572, do_not_reask=123, module_G_coverage=536` |
| 归属快照 | `SNAPSHOT modules=463 seq=273/2 missing=0 state=22`（`--seqs 262,640`） |
| 全仓串行测试 | `tests 2654 / pass 2653 / fail 0 / skipped 1`，`duration_ms 441884.6494` |
| 定向 Node | 262/640/520/图库切换/仪表盘路由：`tests 14 / pass 14 / fail 0`；640 单跑 `3/3`；port-observer 单跑 `9/9` |

说明：本次未独立重跑 Playwright 浏览器层；F-01 的 Node/HTTP 契约、F-03 的真实子进程、F-04 的真实 UI 读点均已独立运行。`rem-r1.md` 记录的 Chrome `4/4 passed` 与测试源码一致，但本报告不以该记录替代独立运行证据。

## 四、五项最高要求

1. **功能完整：不成立。** F-01—F-04 已闭合且有可运行证据；但 F-05 使 PT29 / G-CAND-259 的空态义务与账目证据同时失真，本批不能判功能完整。
2. **模块化：成立。** 本轮 Diff 无新增 `extends`（`git diff HEAD -- src` 实测 0 处）；`sessions.js:8` 的 `platform-sessions` 与 `login.js:106` 的 `login-flows` 均为已登记 `@state-holder`；端口→来源映射集中在 `egress-ports.js:3`，未出现第二套映射；`CODE_COUNT=0`。
3. **禁止补丁套补丁：成立。** 手动、切换与启动扫描复用同一 `rescan`（`library/routes.js:35`）；会话事实只在 `sessions.js` 持有；未见覆写/旁路/兼容层。
4. **禁止给不存在的东西加判定：不成立（随 F-05）。** 成功响应下 `other.length === 0` 已不存在，空态分支仍保留并在加载期输出失实文案；这正是「为已不存在的条件保留判定/分支」。
5. **修改空间：基本成立。** R-26 的改动集中在端口观测与卡片两处，未扩散；但空态分支、`OTHER_EMPTY` 与 259 账目三处重复表示同一已失效事实，需随 F-05 一并收口。归 W-03。

## 五、观察项（不阻断，供分诊）

- **W-01 端口登录为进程内会话（[选择]）。** `login.js:199-210` 的 `completePortLogin` 不写 `platform_account` / `platform_credential`，`browser.js:27` 对端口流程使用临时浏览器配置；重启后端口卡回到「尚未登录」。`rem-r1.md` §执行口径已声明该选择，R-24 原文只要求卡片显示与登录/退出，故不判 FAIL；若用户期望端口登录可持久化或用于抓取授权，需另立裁定。
- **W-02 真实站点抓取未离线实测。** `browser.js:61-100` 的 P 邮箱页、D `/settings`、Y `/user/edit` 选择器只经夹具验证；真实站点认证/邮箱读取未实测，`rem-r1.md` 已声明边界。
- **W-03 注释与账目滞后。** `PortMonitorPage.vue:2-3` 仍写「无数据时一行紧凑空态 247/PT29=B」；在 F-05 收口前该注释与实际行为不一致。

## 六、独立运行记录

- 候选指纹：HEAD `d11abac6f6a90ff2f25c98a281ed0539c04c0c5e`；工作树 `git diff HEAD --stat` = `153 files changed, 8484 insertions(+), 3644 deletions(-)`。
- `node --test --test-concurrency=1 tests/integration/platform/262-port-accounts.test.mjs tests/integration/library/640-startup-library-scan.test.mjs tests/integration/migration/520-switch-state-resume.test.js tests/integration/migration/262-gallery-switch-import.test.mjs tests/integration/crawl/dashboard-routes.test.js` → `tests 14 / pass 14 / fail 0`。
- `node --test --test-concurrency=1 tests/integration/library/640-startup-library-scan.test.mjs` → `tests 3 / pass 3 / fail 0`。
- `node --test --test-concurrency=1 tests/unit/crawl/port-observer.test.js` → `tests 9 / pass 9 / fail 0`。
- 全仓串行 `node --test --test-concurrency=1` → `tests 2654 / pass 2653 / fail 0 / skipped 1`，`duration_ms 441884.6494`。
- 四校验器与需求包检查的实际末行见「三、门禁与体积」。
- 体积检查：`Get-ChildItem src,tests -Recurse -File` 按 `pre-commit` 扩展名过滤后 `COUNT=0`；`main.js = 19772 B`。
- `node tools/export-contract.mjs --seqs 262,640 --out <临时目录>/c9-contract.json` → `SNAPSHOT modules=463 seq=273/2 missing=0 state=22`。
- `node tools/verify-readers.mjs` 与 HEAD 基线逐条比对：`TEST_ONLY` 均为 90 条，内容一致；`PASS ZERO-READER keys=1874`。

CLOSING9_FIRST_REVIEW: FAIL
