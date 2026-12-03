# CLOSING-9 独立审核

范围为本单所列 R-24、R-26、图库切换及 R-27。核对 B04 seq 262 和 R-27 关联的 B05 seq 640。以 `artifacts/B12/rulings.md:357–376`、两份执行报告及当前工作树为审核依据。候选基于 `d11abac6f6a90ff2f25c98a281ed0539c04c0c5e` 工作树，包含未提交改动。验证前后对源码、测试、工具、构建配置、裁决及执行报告共 1,562 个文件计算 SHA-256 清单，清单均为 `28ed80e62d093a9d3685e61b8cda783d0f996140bb87fbc4b02fecf55ba52864`。

## 逐项验收

| 义务 | 独立证据 | 结果 |
| --- | --- | --- |
| R-24 端口卡片账号 | 实际 `main.js` 与系统 Chrome 显示 10 张端口卡。逐张展开，账号区、登录和退出按钮均为 0。 | FAIL（F-01） |
| R-26 显示 Y 8377 与 D 7907 | 同一页面可见 `D 代理入口 7907`、`Y 代理入口 8377`。`GET /api/dashboard/ports` 同时返回 `[D,7907]`、`[Y,8377]`，无观测时两卡均显示「当前未知」。 | PASS |
| 切换图库自动导入及 UI 反馈 | Chrome 通过真实后端完成手动核验切换。迁移区显示新路径和「迁移完成」，已打开的画师列表自动出现 `closing9-audit-local`，未发出 `POST /api/library/rescan`。定向集成覆盖手动核验、受控复制和正常中断续传。 | 正常路径通过，重启核验失败路径见 F-03，状态公开字段见 F-04 |
| R-27 启动扫描、反查与早停 | 真实进程启动收录 P/Y/D 三个画师及六个文件并默认勾选。早停用例实测每个来源均反查 `101` 和 `102`，期望仅 `101`。 | FAIL（F-02） |

### F-01 · R-24 缺少端口账号管理（REVIEW §1.1）

`src/web/dashboard/PortMonitorPage.vue:14`、`:32` 仅把对应端口视图交给 `PortCard`。展开后 `src/web/dashboard/PortCard.vue:85` 只渲染端口详情。系统 Chrome 逐张展开八张 P 卡和两张 Y/D 卡，十张卡的账号区及登录、退出操作均未出现。`src/server/platform/sessions.js:8–20` 的会话以平台为键，`src/server/platform/routes.js:25–28` 的账号读面无邮箱，`:62–66` 的登录入口只接受平台参数。R-24 的卡片内显示及管理义务未满足。

### F-02 · R-27 单画师目录反查未早停（REVIEW §1.1）

`src/server/main.js:400`、`:418–419` 在启动扫描后运行自动改名作业。`src/server/wiring/artist-rename.js:25–47` 先请求全部样本，`:123–139` 在请求收齐后才核验画师名。独立执行 `node --test --test-concurrency=1 tests/integration/library/640-startup-library-scan.test.mjs` 所含用例「640 PID, YID and DID lookups stop at the first verified folder match」失败。断言位置 `tests/integration/library/640-startup-library-scan.test.mjs:61`，实际 `D:101,D:102,P:101,P:102,Y:101,Y:102`，期望 `D:101,P:101,Y:101`。图库入库用例经真实服务，反查用例经真实作业与临时库，来源响应由离线夹具注入。

### F-03 · 启动扫描在迁移复核拒绝后仍改写图库索引（REVIEW §1.5）

`src/server/wiring/migration-domain.js:33` 启动复核，`src/server/migration/resume.js:42–46` 检查已提交路径及文件散列。`src/server/main.js:400` 独立调度启动扫描，`src/server/library/routes.js:35–40` 和 `src/server/library/scanner.js:88–107` 根据当前配置根直接导入和移除画师记录。两条启动路径在复核状态上没有联动。G-CAND-541（seq 520，原件 `G_CURRENT_EFFECTIVE_CLEAN.json:4781`）要求复核发现冲突时停住并保留名称与路径索引联动。

独立复现命令 `node <审核临时目录>/review-restart.mjs`。用真实 SQLite、受控复制和检查点在图库路径提交后模拟断电，再让同一路径指向一份内容不同的目录并启动真实 `main.js`。复核返回 `blocked / migration_state_inconsistent`，根阶段仍为 `switching`。此时启动扫描移除了原图库的 `alice` 索引，导入 `other-disk-artist`。旧目录中的原文件仍在。断言 `blocked resume should preserve the existing gallery index` 失败。

### F-04 · 对外发布无生产消费者的迁移扫描统计（REVIEW §1.4）

`src/server/migration/job.js:166–167` 经 `src/server/migration/routes.js:6` 返回 `roots[].scan`。Chrome 完成切换后真实接口返回 `{"added":1,"removed":0}`，迁移区只显示「迁移完成」「已切换」与路径。沿生产消费链核对，`src/web/settings/MigrationPanel.vue:162` 载入响应，`:73–75` 只显示路径和 `progressLabel(item)`，`src/web/settings/migration-model.js:86–90` 只读取阶段和复制计数。用于续传的检查点字段在 `job.js:81–97` 有内部读者，HTTP 投影的字段仅由测试直接断言。相邻的 `createLibraryServices().scanner` 也在 `src/server/library/routes.js:42` 保留为仅测试读取的公开成员，候选改用 `:87` 的 `rescan` 后失去原生产读点，`verify-readers` 实报 `TEST_ONLY createLibraryServices.scanner src=0 tests=70`。

## 五项最高要求

- 功能完整缺 R-24 卡片账号管理和 R-27 早停，且启动路径破坏迁移复核失败时的图库索引保护。R-26 与正常切换可运行。
- 模块化方面，端口观测产出来源与端口事实，卡片消费视图。迁移经注入调用图库服务。图库与迁移的各自入口有生产调用方。审阅改动及直接消费方，新增路径未引入 `extends` 或未登记的模块级可变状态。迁移状态与启动扫盘的协调缺口见 F-03。
- 手动、切换和启动均使用同一份 `rescan`，扫描及存在性各有唯一实现。F-03 的两个启动入口对迁移中图库的可写性采用了不同前提。
- 新增状态投影及扫描器公开面见 F-04。
- 来源编号映射集中在端口观测模块。迁移扫描结果由检查点持有。按实际读面核对，未见新增第二套端口映射或图库扫描规则。

## 独立运行记录

- `node node_modules/vite/bin/vite.js build --outDir <审核临时目录>/web --emptyOutDir` 退出码 0，753 个模块。Chrome `158.0.8127.89` 定向 Playwright 先跑 7 例，覆盖端口、图库切换、数据管理主入口和 Esc。随后补跑端口及任务详情 3 例。两次共 10 例全部通过。复跑使用独立副本提供固定回环端口，工作仓库静态构建目录与本地数据目录未参与运行。
- `node <审核临时目录>/review-chrome.mjs` 用真实 `main.js`、临时 SQLite 和系统 Chrome 独立检查。页面发生一次「无相似度轮次」的 `404 round_not_found`，为 `src/server/waterfall/routes.js:139–141` 的预期资源缺席响应。无其他 Console error 或页面异常。[Chrome 复现脚本](D:/tmp/r275-closing9-audit-1b3182a121ae4e86b43e99034f534c3e/review-chrome.mjs) · [Y/D 卡片](D:/tmp/r275-closing9-audit-1b3182a121ae4e86b43e99034f534c3e/ports.png) · [展开 D 卡](D:/tmp/r275-closing9-audit-1b3182a121ae4e86b43e99034f534c3e/expanded-port.png) · [切换完成](D:/tmp/r275-closing9-audit-1b3182a121ae4e86b43e99034f534c3e/gallery-switch.png) · [导入画师](D:/tmp/r275-closing9-audit-1b3182a121ae4e86b43e99034f534c3e/imported-artist.png)
- 迁移复核失败复现使用真实启动、受控复制和临时 SQLite。模拟中断发生在路径提交后、迁移记账前。[重启复现脚本](D:/tmp/r275-closing9-audit-1b3182a121ae4e86b43e99034f534c3e/review-restart.mjs)
- 定向 Node（`dashboard-routes`、`640-startup-library-scan`、`262-gallery-switch-import`、`520-switch-state-resume`）共 11 例，10 通过，1 失败（F-02）。
- `CODE_COUNT=0`，`src/server/main.js` 19,666 B。`PASS V1–V7`、`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`、`PASS BATCH-TABLE B04`、`PASS ZERO-READER keys=1872`，另查 `PASS BATCH-TABLE B05`。需求包 `PASS_PACKAGE_CHECKS_ONLY`，536 G 行。
- `node tools/export-contract.mjs --seqs 262,640 --out <审核临时目录>/contract.json` 实报 `modules=461 seq=273/2 missing=0 state=21`。
- seq 262 对应 G-CAND-276（原件 `G_CURRENT_EFFECTIVE_CLEAN.json:1694`），核对任务详情的来源进度义务。`node --test --test-concurrency=1 --test-name-pattern '133/244/249/262' tests/integration/crawl/task-routes.test.js` 独立通过。Chrome `tests/e2e/dashboard/task-page.spec.js:126` 同样通过，断言 Y/P/D 区块与可信进度值。R-26 端口卡证据按裁决引用。
- 全仓 `node --test --test-concurrency=1` 实测退出码 1，2,651 例，2,649 通过，1 失败，1 跳过，耗时 465.54 秒。唯一失败为 F-02。验证使用临时数据和回环服务，R-24 依据卡片运行时出面和账号接线审核，R-27 的来源反查使用离线响应。[全仓输出](D:/tmp/r275-closing9-audit-1b3182a121ae4e86b43e99034f534c3e/full.stdout)

CLOSING9_AUDIT: FAIL
