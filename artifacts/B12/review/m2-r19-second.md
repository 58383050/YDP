M2_R19_SECOND: FAIL

# B12 M2 r19 独立二审

候选为当前未提交工作区，HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`。以源码、用例、工具和测试输入的 1,352 文件 SHA-256 清单固定隔离候选，清单摘要 `2485e3070e28276c22f737312ab8905a4453d5d903700677a92ea4c63ec393c9`。下文的测试、构建、探针和注入从 `D:/tmp/b12-r19-second-344mqe2w/candidate` 执行，证据在其上一级。四项校验器和需求包校验读取工作区原件。

## 四条判定表

| seq | 权威来源 | 判定 | 证据 |
|---|---|---|---|
| 832 | PF-004，GM-006/007/008/289–293，D019-2/3 | PASS | §832 矩阵逐格 27/27，独立探针 9 pass / 0 fail，7 个覆盖格单点回退均红。全仓 `rmdir-target` 零命中。 |
| 884 | PF-056 | PASS | `tests/integration/b12/884-corrupt-cover-rebuilds.test.mjs:121` 以 IHDR 可解析、IDAT 像素解码失败的缓存验证 GET 200、完整解码、只重建一次。`884-import-hit.test.mjs:109` 启用导入等待，健康缓存 GET 200 且抓取计数仍为 1。真实 HTTP 与本地缓存读写均已复跑。 |
| 907 | PF-079 | PASS | `tests/unit/b12/907-ui-redownload-entry.test.mjs:24`、`:40`、`:57`、`:85` 验证卡片、详情动作与 HTTP 意图。独立执行 `node ../907-process.mjs prepare ../907-process-data` 和 `node ../907-process.mjs resume ../907-process-data`，退出 0/0。PID 5324 的人工路由 HTTP 200、429 暂挂、SQLite `force=1`，PID 32856 启动后两个任务完成、等待行清零，另存 `审计画师/91719 p0 审计画师-1.jpg`，原件及新文件分别逐字节比较通过。`rg -n onStop src tests` 退出 1、零命中。 |
| 945 | PF-117，GM-236–241，已确认归档退出复查裁定 | FAIL | 仓内 945 定向 13 pass / 0 fail，含真实 Chrome。独立探针中，单账号、一个账号的批量、两账号批量在首响应前确认归档均通过。人工停用可复查，`pending_archive + disabled` 保留双入口，确认归档事实由同一事件投影给前端。首响应后、批量完成前仍可复现 F-04，结算处仍有不可达校验 F-05。 |

### 945 阻断复现

**F-04 · 跨层契约断裂，批量复查在途归档仍遗留一次已提交的健康恢复。** `node --test --test-concurrency=1 --test-reporter=tap ../945-independent.test.mjs` → exit 1，4 pass / 1 fail。探针经真实 HTTP 人工停用两账号并都置为待归档，放行首个本地平台响应，等待第二个请求到达后暂扣该响应。此时通过产品 PATCH 确认首账号归档，再放行第二个响应。首个写回在 `src/server/account-health/probe-runner.js:110–128` 每次响应后立即发生。归档 PATCH 经 `src/server/identity/routes.js:64` 至 `src/server/identity/binding.js:239–247` 写身份与确认事件，最终 `src/server/account-health/routes.js:82–85` 的结算将首账号从恢复数排除。最终 SQLite 和发布事件实测如下。

```text
HTTP 200 {"checked":2,"restored":1}
首账号: identity=archived, health=active, healthWrites=1
次账号: identity=pending_archive, health=active, healthWrites=1
archive_confirmed=1, archive_restored=0
ERR_ASSERTION: expected first health=disabled, healthWrites=0
```

同一个探针把归档 PATCH 提到首响应前，三种请求形态均得到首账号 `archived + disabled`、零恢复写入。仓内 `945-inflight-archive-confirm-two-accounts.test.mjs:40–49` 统一阻塞首响应，覆盖的是这个较早时序。独立探针复跑仍为 4 pass / 1 fail，见 `945-independent-repeat.tap`。

**F-05 · 不可达校验。** 832 的无主正向 kind 与 945 的旧身份回写分支均已删除。945 的 `src/server/account-health/routes.js:45–48` 仍判定 `action !== 'unarchive'`。其全部入口是同文件 `:62–64`、`:82–84`，只消费 `runner.checkArchivedAccounts` 的 `decisions`。`src/server/account-health/probe-runner.js:101–134` 初始化数组，唯一追加点 `:128` 固定写入 `action: 'unarchive'`，没有外部写入途径。此条件在当前调用链始终为假，违反最高要求 4。批量恢复计数用到的 `:47` 归档判定另有真实可达路径，见重犯注入。

## 门禁表

| 门禁 | 命令 | 实测 |
|---|---|---|
| 串行全量 | `node --test --test-concurrency=1 --test-reporter=tap` | exit 0，2,237 项 / 2,236 pass / 0 fail / 1 skip，379.96 s。唯一 skip 是监听失败场景在端口占用环境下无法构造。包含真实 Chrome 的 945 归档入口测试与 B06 独立守卫，B03 的 m01 历史快照不纳入现行候选。见 `full.log`。 |
| 构建 | `node node_modules/vite/bin/vite.js build` | exit 0，743 模块，16.80 s，产出隔离候选的 `dist/web`，并供 Chrome 用例读取。见 `build.log`。 |
| 12 后缀体积 | `Get-ChildItem src,tests -Recurse -File` 后以 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 过滤并计 `Length -gt 20000` | 1,257 个文件，`CODE_COUNT=0`，最大 19,912 B（`tests/integration/misc-search/526-batch-persist.test.js`）。 |
| 批次计划 | `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7`。 |
| 排期 | `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`。 |
| B12 规则表 | `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，162 行，148 已实现 / 3 待依赖 / 11 未实现。 |
| 读者 | `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1761`。 |
| 归属快照 | `node tools/export-contract.mjs --seqs "832,884,907,945" --out D:/tmp/b12-r19-second-344mqe2w/contract.json` | exit 0，`SNAPSHOT modules=434 seq=251/4 missing=0 state=20`。 |
| 需求包 | `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 nonG，`zip_compared=true`。 |
| 定向及直接消费方 | 四条 seq 前缀、`tests/integration/library/renamer-*.test.js`、`tests/integration/migration/519-package-rename-link.test.js` 串行复跑 | exit 0，84 pass / 0 fail。见 `focused.tap`。 |

## 832 矩阵逐格核验

精确对应 `artifacts/B12/m2-832-matrix.md` §1 顺序。表内 P01–P09 来自独立探针 `node --test --test-concurrency=1 --test-reporter=tap ../832-independent.test.mjs`，exit 0，9 pass / 0 fail。探针使用真实 SQLite、图库和包根临时目录，P05 注入源目录删除错误，P06 以 SQLite trigger 拒绝真实更新。其余用例见定向日志。

| 格 | 场景 | 本轮证据与观测 |
|---:|---|---|
| 01 | 目标不存在 | P01 成功后图库与包根均迁移，图、旋转记录、包文件字节和 SQLite 新路径一致；P03 失败后无新目标残留。 |
| 02 | 目标占用 | `832-name-order-atomic.test.mjs:20`、`832-scenario-matrix.test.mjs:7` 拒绝，之前项目逆序复原，占用文件仍在且字节一致。 |
| 03 | 批内重名 | P03 和 `832-name-order-duplicate-target.test.mjs:20` 从不存在的共同目标起步，后项拒绝，原两树、库路径及待办一致。 |
| 04 | 预存目录不属本次 | `832-preexisting-package-target-root.test.mjs:27` 保全空目录，`832-merge-preexisting-package-target.test.mjs:7` 验证合并回退也保留非本次创建的目录。 |
| 05 | 正常源目录 | P01 正常迁移并切换库路径，P05 同一规则在中断时按逆序日志原样恢复。 |
| 06 | 源目录缺失 | `832-missing-source.test.mjs:20` 与 P07 验证后项预检失败、前项复原、待重试无新增。 |
| 07 | 空源目录 | P02 完全空的源目录成功改名且文件移动数 0，`832-empty-first-directory-rollback.test.mjs:20` 验证后项失败时空目录复原。 |
| 08 | 只有空子目录 | P02 成功保留 `vacant/`，P05 与 `832-empty-first-directory-rollback.test.mjs:20` 复原原空子目录与父目录。 |
| 09 | 含多层子目录 | P09 图库只处理一层并保留旧侧未登记的深层内容，P03 包根深层和空目录逐层复原。 |
| 10 | 正常文件 | P01 文件名替换、字节保留，旧相对路径切到新相对路径；`832-review-file-path.test.mjs:20` 回退后原登记路径仍可读。 |
| 11 | 非法字符映射后同本地名 | P07 和 `832-middle-same-local-name-rollback.test.mjs:24` 留下中项本地名，后项失败时仅撤销真实搬移。 |
| 12 | 同名文件去重 | P09 两份同编号、页码、格式的图片各自保留，字节分别为两套输入。`renamer-subdir.test.js:55`、`:112` 覆盖同组及多来源。实际落盘路径进入日志。 |
| 13 | `.rot` 边车 | P01 主图及边车随新名搬移，旋转记录字节一致。`832-name-order-renames-folder.test.mjs:20` 经生产配置路由复跑。 |
| 14 | 包根未配置 | `832-empty-package-root-ignores-cwd.test.mjs:20` 的 cwd 同名哨兵不动。`package-link.js:35` 对空根不枚举路径。 |
| 15 | 包根已配置不可访问 | P04 移开已登记包根，得到 `package_root_unavailable`，图库、库、离线前包根均原样。 |
| 16 | 平层包根 | P01 平层包文件成功改名，`832-package-root-rollback.test.mjs:27` 失败后旧包文件逐字节恢复。 |
| 17 | 多层包根 | P03 包根多层目录、空目录和文件完全复原。`832-nested-package-target-cleanup.test.mjs:27` 核无新侧残留。 |
| 18 | 预存同名包目标 | `832-scenario-matrix.test.mjs:25` 实际断言 `package_target_exists`、保留预存目标与旧源。`519-package-rename-link.test.js:52` 同样覆盖占用。 |
| 19 | `.mpkg` 与 `.bin` | P01 成功保留两种文件的内容，P03 失败后两份原文件路径和十六进制字节均精确复原。 |
| 20 | 生产默认定时器 | `832-production-retry-consistency.test.mjs:14` 等 150 ms 且恢复后项旧目录，待办仍空，库盘原位。 |
| 21 | no-op 调度 | `832-missing-source.test.mjs:20` 不执行注入计时器，P03 记录到的调度次数为 0，库、两树、待办终态原样。 |
| 22 | 失败后的重试窗口 | P08 单画师失败留下待重试并继续使用旧路径，源恢复后真实定时器迁移成功；批量仍由第 20 格证明不重试。 |
| 23 | 预检中断 | P04 以及第 02 格占用夹具。图库目标检查和 `planPackageLink` 均在 `renamer.js:67` 的首个操作之前执行。 |
| 24 | 首项搬完中断 | P03 首项完成后触发第二项共同目标占用，首项按逆序日志复原。 |
| 25 | 第二项搬前中断 | `832-missing-source.test.mjs:20` 缺源复现与 P07 含本地同名中项的变体。都保留后项原登记且无半成品。 |
| 26 | 移毕、删旧目录时中断 | P05 在图库和包根新文件实际已落盘时使旧图库源目录删除抛 `EACCES`，完整撤销两树、空目录及 SQLite 路径。 |
| 27 | 写库时中断 | P06 在真实 `UPDATE local_file.rel_path` 处触发 SQLite 拒绝，旧 `artist_folder.rel_path`、文件路径、两树和待办逐项相等。 |

## 重犯注入证据

使用 `node ../mutation-run.mjs` 逐项执行基线与单点变体。Node loader 只在隔离子进程内替换一个匹配点，打印 `R19_INJECTED`，源文件不落盘修改。表中红态均由行为断言触发。日志名为 `mutation-<变体>-{green,red}.tap`。

| seq / 格 | 变体、单点改动 | 对照与实际失败 |
|---|---|---|
| 832 / 03 | `occupied`：删 `renamer.js:53` 目标占用拒绝 | `832-name-order-duplicate-target` 2 pass → 1 fail，第二项漏报 `target_folder_exists`。 |
| 832 / 17 | `directoryUndo`：跳过 `rename-undo.js:79` 中创建目录的逆项 | `832-nested-package-target-cleanup` 1 pass → 1 fail，图库与包根均留下 `FirstNew/`。 |
| 832 / 11 | `unchangedLocal`：删 `renamer.js:149` 同本地名跳过 | `832-middle-same-local-name-rollback` 1 pass → 1 fail，`undo_failed: operations is not iterable` 并残留 `FirstNew`。 |
| 832 / 20 | `staleRetry`：`http/routes.js:101` 改用带重试的单画师入口 | `832-production-retry-consistency` 1 pass → 1 fail，事务回滚后第二目录仍被搬成 `free-target`。 |
| 832 / 13 | `sidecar`：关掉 `rename-plan.js:47` 边车入计划 | P01 1 pass → 1 fail，`.rot` 留旧目录。 |
| 832 / 15 | `inaccessibleRoot`：删 `package-link.js:33` 已配置离线根拒绝 | P04 1 pass → 1 fail，返回结果无 `package_root_unavailable`。 |
| 832 / 27 | `skipWriteFailureUndo`：关掉 `renamer.js:95` 正向失败时的唯一回退 | P06 1 pass → 1 fail，SQLite 已回滚但两树均保留新目录。 |
| 945 | `accountSettle`：删 `routes.js:47` 结算时的 `isSettledDuringReview` | 独立在途计数探针 1 pass → 1 fail，`restored=1` 变 2。仓内两账号用例单独跑此变体仍绿，因其在探活结果写回前已拦截首账号，所以另用独立探针覆盖结算。 |
| 945 | `accountBeforeWrite`：删 `routes.js:79` 向批量探活注入的 `isSettledDuringReview` | 仓内两账号在途 1 pass → 1 fail，已确认首账号健康状态变 `active`。 |

## 结构与越界

832 的生产调用为 `renamer.js:67–77`、`:277–295`，正向 kind 为目录规划发出的 `mkdir`、文件规划发出的 `move` 与源目录清理的 `rmdir-source`。执行器实际生成对应逆项和 `noop`。合并路径在 `:281` 插入分界 `barrier`，逆序执行器跳过该标记。`rg -n rmdir-target src tests` exit 1、零命中。改名规划、包根规划、日志执行的输出分别服务各自的职责，日志没有反向依赖改名编排。现存 `UndoFailure extends Error` 声明已在 HEAD，候选无新增继承。

884 缓存健康由 `src/server/cover/generator.js:60–69` 的一次判定承载，普通读取及导入等待共用。907 重下入口经 `src/server/library/routes.js`、`download/redownload.js` 进入同一下载准入与落盘路径，持久 `force` 读写归 `download/repository.js:250–307`，调度器从该读面恢复。945 组合根 `src/server/main.js:89–90` 和面板投影 `artist-panel/query.js:15,47` 同读 `archive_confirmed`，前端 `SourceManagerModal.vue:135–136` 消费投影。健康域的复查节流状态在工厂闭包中登记，快照仍为 20。旧身份回写已删除，实际行为与结构阻断见 F-04、F-05。

复核结束重新比较工作区与隔离候选清单，1,352/1,352 匹配，新增受检文件 0、快照既有文件变更 0。构建产物、探针、日志、数据库和归属快照均在临时目录。本轮仓库内仅写本报告，无提交。

## WARNING

- **W-01 · 矩阵文案与锚点。** `832-scenario-matrix.test.mjs:25` 标题写「可并入」，其断言和权威矩阵要求的行为均为拒绝。`m2-832-matrix.md` §2、§3 有早期 `rmdir`、`moveAll` 与行号记录，本报告按现行路径定位。
- **W-02 · 构建诊断。** 构建日志报告 Sass 旧接口和相关语法弃用，Vite 报告一个 chunk 经最小化后仍超过 500 kB。构建正常退出。

M2_R19_SECOND_END: closed=3/4 fail=2 warn=2
