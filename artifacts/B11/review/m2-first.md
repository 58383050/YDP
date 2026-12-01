FIRST_REVIEW: FAIL/1

# B11 M2 一审（6 条记录类 seq 的守卫核对）

- 席位：codeg「编码+审核组」一审席（新会话，未续接执行席会话；结论独立得出）。
- 范围：B11 M2 六条 `1039 / 1074 / 1080 / 1093 / 1106 / 1107` 的覆盖、守卫有效性、纪律与最高要求 2—5；不重判 M1。
- 输入核对：`artifacts/B11/m2-red.md` 首行 `B11_M2_RED: PASS`；报告行 `B11_M2_RED_REPORT: seqs=6 red=0 covered=6 missing=0`（第 53 行；末行为收工指纹，见 W-06）。
- 候选指纹：`node D:/tmp/b05-fp.cjs` → `FILE=1240 BYTES=88365 SHA=0b59615ec123363ea8e0012adf5ad141ee7c3a4d44b9ac5451fc3261593d4b5e`（exit 0）。
- 运行环境：Node v24.21.0 / Windows / 工作区直跑；未提交、未接生产、未用凭据。

## 结论摘要

| 项 | 结论 | 一句话依据 |
|---|---|---|
| Y1 覆盖与义务 | PASS（3 WARNING） | 6 个 seq 各 1 份具名用例、seq 可反查；断言对象与原件六条 `rule` 对得上；1074 乙段由既有 738 用例实跑覆盖 |
| Y2 守卫有效性 | **FAIL/1** | 1080／1106 抽查断言确为真实库、真实模型；但 `pathHits`／`routePaths` 只认字面量 `path:`，同仓 `settings/routes.js:21,30,36` 的 3 条真实路由不可见（F-01） |
| Y3 纪律 | PASS | 与 M2 开工基线相比只多 6 个新用例文件、其余 1234 文件逐字节一致（`src/` 未动）；单文件 ≤ 2108 B；`missing=0` |
| Y4 最高要求 2—5 | PASS（4 WARNING） | 见 §5；2／3／4／5 均无违规，观察项集中在「精确清单式断言」与「保留面仅符号存在」 |

## 1. Y1 覆盖与义务

义务来源逐条核对 `ledger/BATCH_PLAN.csv` 的 B11 后六行 → `02_现行规则原件_已修正/` 的 `GENERAL_LOCKED.json#G12`、`DOMAIN_LOCKED.json#RUN-08/RUN-14`、`S_CURRENT.json#S05/S12-A/S13`（六条 `rule` 全文实读）。

| seq | 原件 id | 义务要点（原文） | 用例 | 断言落点 | 判定 |
|---:|---|---|---|---|---|
| 1039 | G12 | 「旧项目没有作品标题内容……不得因网站含有标题就假设旧管理软件拥有标题字段或页面」 | `tests/unit/b11/1039-no-work-title.test.mjs` | 卡片 `:12`、工具条 `:17`、全部 web testid `:24-26`、路由 `:20-22`、元数据域 `:31-33` | 覆盖（W-03） |
| 1074 | RUN-08 | 「不实施跨画师共享专项、不做 AI 图片特殊分类、不新增软件内删除原图；外部删除原图后主动重下成功要更新已下载状态」 | `tests/unit/b11/1074-no-legacy-premises.test.mjs`；乙段 `tests/integration/download/738-deleted-redownload.test.js:21` | 三段禁令符号 `:13-15`、路由 `:18-19`、重下链路 `:21-24`；738 实跑「删除→`present:0`→重下→`present:1`+`downloaded`」`:41-64` | 覆盖 |
| 1080 | RUN-14 | 「不创建作品标题字段或标题同步功能；标签及现有真实元数据正常更新」 | `tests/unit/b11/1080-no-title-sync.test.mjs` | 真库 81 对象全扫 `:18-19`、`work_meta` 列 `:21-22`、适配器 `:26-27`、卡片 `:30` | 覆盖（W-01、W-04） |
| 1093 | S05 | 「移除独立的完整图片版本对照工具与用户入口……仍保留必要人工判断所需的图片查看、真实配对证据和审核操作路径」 | `tests/unit/b11/1093-no-version-compare.test.mjs` | 全 web+server 符号 `:12-15`、路由 `:17-20`、预览与审核保留 `:23-29`、相似簇 `:32-34` | 覆盖 |
| 1106 | S12-A | 「取消手动重启按钮和独立操作入口；保留安全退出；异常自动恢复；用户主动退出后不得自动拉起」 | `tests/unit/b11/1106-no-manual-restart.test.mjs` | 路由 `:10-11`、实现符号 `:14`、顶栏 `:17-19`、testid/文案 `:22-24`、刷新与退出与恢复 `:26-34`、退出流 `:35-37` | 覆盖（W-02、W-07） |
| 1107 | S13 | 「取消单画师手动补源按钮及手动排队；后台自动补充继续；手动历史全量重扫保留；不恢复独立来源进度页；F13 侧栏继续有效」 | `tests/unit/b11/1107-no-manual-supplement.test.mjs` | 路由 `:10-11`、前端入口 `:14-17`、身份人工确认 `:20-23`、重扫与恢复 `:26-29`、来源进度页 `:32-35`、F13 `:37` | 覆盖（W-05） |

定向实跑（逐文件、单进程）：

```text
$ node --test --test-concurrency=1 --test-reporter=tap tests/unit/b11/1039-no-work-title.test.mjs
# tests 1 / # pass 1 / # fail 0   exit=0
$ .../1074-no-legacy-premises.test.mjs      # tests 1 / pass 1 / fail 0   exit=0
$ .../1080-no-title-sync.test.mjs           # tests 1 / pass 1 / fail 0   exit=0
$ .../1093-no-version-compare.test.mjs      # tests 1 / pass 1 / fail 0   exit=0
$ .../1106-no-manual-restart.test.mjs       # tests 1 / pass 1 / fail 0   exit=0
$ .../1107-no-manual-supplement.test.mjs    # tests 1 / pass 1 / fail 0   exit=0
$ node --test --test-concurrency=1 --test-reporter=tap tests/integration/download/738-deleted-redownload.test.js
# tests 2 / # pass 2 / # fail 0
$ node --test --test-concurrency=1 --test-reporter=tap "tests/unit/b11/*.test.mjs" "tests/integration/b11/*.test.mjs"
# tests 17 / # pass 17 / # fail 0
```

（注：`node --test tests/unit/b11 tests/integration/b11` 在 Node 24 下把目录当模块解析而报 `MODULE_NOT_FOUND`，属调用方式问题，不是用例缺陷；改用 glob 后 17/17 通过。）

## 2. Y2 守卫有效性

### 2.1 扫描器确实在看真实仓库（正控）

```text
serverFiles 256 / webFiles 174 / routePaths 103
pathHits('/api/exit')        → ["src/server/lifecycle/routes.js:/api/exit"]
pathHits('/api/waterfall/refresh') → ["src/server/waterfall/routes.js:/api/waterfall/refresh"]
pathHits('/api/crawl/rescan')      → ["src/server/crawl/routes.js:/api/crawl/rescan"]
pathHits('/api/backup/diff')       → ["src/server/backup/routes.js:/api/backup/diff"]
actionIds('src/web/shell/topbar-model.js') → ["artists","downloads","s04","theme","fullscreen","settings","exit"]
```

正控说明扫描面不是空壳：保留面能命中、禁令面为空才有意义。

### 2.2 抽查两条断言

1. **1080 `:18-22` 观测真实库**：`migrate(db)` 后实测 `objects 81 / tables 58`，逐对象扫 `sqlite_master` 的 `name` 与 `sql`，再 `PRAGMA table_info(work_meta)` 精确取列（实测 `work_id,tags_json,meta_source,updated_at`）。若加回标题列，`:19`（`item.sql`）先红、`:22`（列清单）再红；空库会被 81 对象这个前提证伪，不存在「空库当通过」。
2. **1106 `:17-19` 观测真实顶栏模型**：`actionIds` 从 `topbar-model.js` 的 `{ id: '...' }` 字面量取到 7 项，与 UI 同源。若加回 `{ id: 'restart' }`，该 `deepEqual` 直接红；`:22-24` 另对 testid 与「重启当前瀑布流」文案设网。

其余四条以「真实源码符号 + 真实路由表 + 真实预览/审核构件」为面：1039 `:12-26`、1074 `:13-19`、1093 `:12-20`、1107 `:10-14`。它们都是禁止类义务的缺席守卫，按 `REVIEW.md` §2 只要求一条真实可跑守卫，不要求变异反证；但**扫描面本身必须覆盖真实出面**，见 F-01。

## 3. F-01（FAIL，类别：守卫扫描面漏检 / 路由注册形态）

**现象**：`pathHits`（`tests/helper/b11-surface-scan.mjs:43`）与 `routePaths`（`:94`）的路由提取正则都是 ``path:\s*['"`]([^'"`]+)['"`]``，要求 `path:` 后紧跟引号。凡以常量登记的路由（同仓既有写法）一律不可见。

**同仓实证**（`src/server/settings/routes.js`）：

```text
:21      path: SOURCE_PRIORITIES,     // const SOURCE_PRIORITIES = '/api/settings/source-priorities'
:30      path: SOURCE_PRIORITIES,
:36      path: PREFERENCE_PACKAGE,    // const PREFERENCE_PACKAGE = '/api/settings/preference-package'
```

**可复现命令与输出**：

```text
$ node D:/tmp/b11-route-probe.mjs
captured 103
has source-priorities: false
preference captured: (none)
pathHits settings: ["src/server/settings/routes.js:${PREFERENCE_PACKAGE}/preview","src/server/settings/routes.js:${PREFERENCE_PACKAGE}/apply"]

$ rg -n 'path:\s*[A-Za-z_$]' src/server -g '*.js'
src/server/settings/routes.js:21:      path: SOURCE_PRIORITIES,
src/server/settings/routes.js:30:      path: SOURCE_PRIORITIES,
src/server/settings/routes.js:36:      path: PREFERENCE_PACKAGE,
```

真实路由至少 106 条（103 条字面量 + 3 条常量），扫描器只看得到 103 条，且模板串只露出 `${PREFERENCE_PACKAGE}/preview` 这种非真实路径。

**影响**：`1106:10-11`、`1107:10-11` 的「不得注册重启/补源路由」只靠 `pathHits` 判空。若按同仓既有写法新增 `const RESTART = '/api/restart'` 再 `path: RESTART`，`pathHits('(restart|reboot)')` 返回 `[]`，`assert.deepEqual([], [])` 仍绿——即「能力被加回、守卫不变红」。`1074:18-19` 同类（`/api/delete-original` 这类连字符命名不落在 `:14` 的符号网里）；`1093:17-18` 有 `:12-15` 的全文本符号网兜底，风险较低但断言文案「真实路由表」不成立。

**性质说明**：当前 3 条常量路由（source-priorities／preference-package）与六条禁令均无关，**今天的义务结论仍成立**；判 FAIL 的是证据面缺口——`REVIEW.md` §2 明确「守卫必须观测到真实出面（真实路由表）」，扫描器对同仓既有注册形态存在确定性漏检，属 §2 指向 §1.1 的「漏检」。

**整改方向（最小）**：`pathHits`／`routePaths` 增加 `path:\s*([A-Za-z_$][\w$]*)` 分支并在同文件解析 `const NAME = '<字面量>'`；或禁令判空改用 `createRoutes()` 装配后的真实表（helper 已有 `jsonRouteBodies` 与真实装配能力）。改后须复跑 17 个 b11 文件与 M1 守卫（同一 helper 被 `7/8/28/33/40/44/78/82` 使用，本报告不重判 M1，仅登记同类面，供批次扫除）。

## 4. Y3 纪律

- **本轮只增 6 个用例文件**：把六份新文件从指纹集剔除后重算，得到 `FILE=1234 BYTES=87924 SHA=0264159659f60f1a0b354cfbf33966c9be40011199c5786cf2862ca6f638477e`，与红单「开工指纹」逐字一致 → 其余 1234 个文件（含全部 `src/`）逐字节未变，`src/` 与 B10 收口同哈希成立。`src/` 最新 mtime 为 2026-11-28 20:05，早于本轮用例（11-29 12:13）。
- **体积**：六份用例 1724 / 2012 / 1622 / 1942 / 2007 / 2108 B；按钩子扩展名集合扫 `src,tests`，`>20000 B` 计数 = 0。
- **归属快照**：`node tools/export-contract.mjs --seqs 1039,1074,1080,1093,1106,1107 --out D:/tmp/b11-m2-contract-review.json` → `SNAPSHOT modules=434 seq=227/6 missing=0 state=19`。
- **无仅供测试的公开面**：`src/` 零改动；用例只 import 生产既有 `migrate`（`src/server/db.js`）与只读文件扫描 helper（`tests/helper/b11-surface-scan.mjs`，M1 建立，mtime 11-29 02:08 未在本轮修改）。

## 5. Y4 最高要求 2—5

- **2 模块化**：六份用例一 seq 一文件、一文件一个问题（标题伪概念／旧错误前提／标题同步／版本对照／手动重启／手动补源）；共用 helper 只做只读扫描，无生产依赖反向；无 `extends`；无模块级可变状态（仅 `const` 正则与只读函数）；无深引用生产内部字段。**PASS**。
- **3 禁止补丁套补丁**：1074 乙段沿用既有 738 用例而不另造第二条权威实现；六份守卫不复制生产逻辑进夹具。**PASS**（F-01 的整改若在 helper 加分支，须落在同一提取函数，不得另建第二套扫描器）。
- **4 禁止给不存在的东西加判定**：只新增测试，未新增生产公开面或不可达分支。观察项：`1080:22` 与 `1106:17-19` 用精确清单锁死当前 schema／顶栏（见 W-01、W-02），属「现状镜像」倾向，不是生产侧重复校验。**PASS（2 WARNING）**。
- **5 良好修改空间**：判据按 seq 分文件、一处一条；新增同类缺席项只需在对应 seq 文件加一条断言。观察项：精确清单式断言会让一次合法的 schema/顶栏扩展同时改产品与测试（W-01、W-02）。**PASS（2 WARNING）**。

## 6. WARNING（不阻断，按 `REVIEW.md` §2 放行）

- **W-01 现状镜像**：`tests/unit/b11/1080-no-title-sync.test.mjs:22` 以 `deepEqual` 锁死 `work_meta` 四列。义务只要求「无标题列」，合法新增非标题列会误红。建议改为「列名不含 `title`／`标题`」＋「`tags_json` 存在」。
- **W-02 现状镜像**：`tests/unit/b11/1106-no-manual-restart.test.mjs:17-19` 锁死顶栏 7 项及顺序。义务只要求「无重启入口」，合法新增顶栏项会误红。建议断言「无 id 匹配 `restart|reboot`」＋「含 `exit`」。
- **W-03 判据偏窄**：1039 的 `WORK_TITLE`（`:8`）不命中裸 `title`／`cardTitle`／`card-title`（实测：`work-title` true、`card-title` false、`postTitle` true、`cardTitle` false）。当前由 1080 `:26`（适配器）与 `:30`（卡片 `title=` 属性）兜底；若标题只以插值文本渲染则两处都不红。
- **W-04 保留面证据强度**：1080 `:27` 用 `assert.match(adapterText, /tags/)` 证明「标签正常更新」，属符号存在；真实行为已由 `tests/unit/platform/works-metadata.test.js:66-101`（`applyTagsFromVisit` 整体替换、`tags_json` 落库）覆盖。建议在 `fill.json` 的 `ev` 里指向该用例，避免只引 1080。
- **W-05 1107 两条子义务未直接断言**：「不得恢复 S09 手动/定时新一轮查新」「不得清除已有补充源队列或删除结果证据」在用例中无对应断言；保留面（`:26-29`）也只到路由/启动恢复存在。建议补一条或注明由既有 crawl 用例（如 `tests/integration/crawl/rescan-queue.test.js`）承担。
- **W-06 记录卫生**：`artifacts/B11/m2-red.md` 第 55 行为收工指纹，声明的 `B11_M2_RED_REPORT` 在第 53 行；与派单「末行」口径不符，不影响内容。
- **W-07 断言范围**：1106 `:37` 只在 `exit-flow.js` 内查 `beforeunload`；`src/web/shell/settings-extension/SourcePrioritySection.vue:78` 另有 `beforeunload`（未保存表单离开确认，与「自动拉起」无关，不构成违规）。建议措辞限定为「退出流不得以卸载事件重新拉起」。

## 7. 结论

Y1／Y3／Y4 成立；Y2 因 F-01（路由扫描面对常量登记形态确定性漏检，同仓 `settings/routes.js:21,30,36` 可复现）不通过。六条义务今天均无违反迹象，但 1106／1107 的「路由缺席」证据不足以支撑「若能力被加回必红」。需按 F-01 收窄扫描面后另起 r2；本报告不构成 M2 收口。

B11_M2_FIRST: PASS 3 / FAIL 1
