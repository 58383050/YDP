# 社团合作作品的下载、迁移与瀑布流共显

2026-12-13 至 12-14 执行席验证。依据 G-CAND-493（seq 472）、G-CAND-494（seq 473，原件第 4272 行）及本次用户明确的文件归属要求。未操作生产数据库，未改抓取记录或终局矩阵。

## 实现与可运行证据

| seq | 实现 | 验证 |
| --- | --- | --- |
| 472、708 | `src/server/identity/coop-credits.js:2,31` 按来源、标签分类和有效账号解析社团与个人。`src/server/platform/works/metadata.js:81` 提供标签所属来源。下载解析器沿用瀑布流卡片的 artistId。 | `tests/integration/identity/472-coop-waterfall.test.mjs:73` 三种组合跑实际下载执行器。无 meion 时落 niliu_chahui，已有 meion 时落 meion，普通标签不改变归属。检查磁盘路径、预览和再次请求 local_complete。 |
| 549、835 | `src/server/identity/split-candidate.js:78,89,106` 共用文件核验与移交，`identity/identify.js:18` 和 `http/routes.js:180` 接通新建入口。复用 `library/split-folder.js:10`、`library/package-link.js:16` 的移动及反向撤销。 | 新用例第 94 行分别经 POST 独立建档及新建接口，递归检查图库和包根均只剩 meion/old 下的目标文件，逐字节核对。原 `549-independent-files.test.mjs` 覆盖目标冲突、数据库更新失败回滚与旋转边车。 |
| 473、696 | `src/server/attribution/review.js:292` 在已有归属行上更新主归属并保留已核实社团参与者。`waterfall/repository.js:84,138,166,193,219` 统一选档，`waterfall/order.js:23` 先取个人卡再按作品和页去重。 | 新用例第 88、94 行核对个人首发、社团首发、双方单选及合选、关联标记、相同 workId、预览和定位。原 473、479 用例核对普通合作及独立社团归档。 |

近似名称、未分类标签和单纯目录同名不作为成员证明。[选择] 对来源标为 circle 或明确识别为社团的署名，只有一个个人 artist 且双方能对应到同站本地账号时，才按本次要求自动投影。仅有 YID/DID 的作品用已存来源事实与绑定关系读出关联，避免把站点编号当成 Pixiv PID。已有人工归属优先。没有创建成员关系，没有绕过用户设置的下载筛选。

## 测试与门禁

红态先跑 `node --test tests/integration/identity/472-coop-waterfall.test.mjs`，首轮 5 项通过 2、失败 3。已有个人账号的下载及两类建档后路径均仍在 niliu_chahui。增加真实 circle 分类后再现 3 项失败，修正后新用例 6 项全过。

定向命令如下。首轮定向绿态 26 tests / 26 pass / 0 fail / 0 skipped。

```powershell
node --test tests/integration/identity/472-coop-waterfall.test.mjs tests/integration/identity/549-independent-files.test.mjs tests/integration/b03/473-main-author-view.test.mjs tests/integration/b03/479-society-archive.test.mjs
```

临时 SQLite 和临时图库运行，站点响应与图片传输由夹具提供，真实执行器校验并写入 JPEG。迁移用例预置同名 .mpkg，验证已有包随图移动。工程中的包联动负责搬移，未新增包生成器。初次扩大回归时环境代理使 Pixiv 模拟拦截未命中，清空测试进程的 HTTP_PROXY、HTTPS_PROXY 后单跑 831、835 共 26 项全过。

| 命令 | 实际输出 |
| --- | --- |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | PASS_PACKAGE_CHECKS_ONLY，files=102，G=536，zip_compared=true |
| `node tools/verify-batch-plan.mjs` | PASS V1–V7 |
| `node tools/verify-schedule.mjs` | PASS SCHEDULE（55 项 / 1120 条 / 后发 19） |
| `node tools/verify-batch-table.mjs B03` | PASS BATCH-TABLE B03 |
| `node tools/verify-readers.mjs` | PASS ZERO-READER keys=2194 |
| `node tools/export-contract.mjs --seqs 472,473,549 --out <临时目录里的快照.json>` | SNAPSHOT modules=534 seq=385/3 missing=0 state=33 |

按钩子代码后缀递归检查 src、tests，CODE_COUNT=0。本次核心改动中 review.js 为 15,969 B。共享工作树 main.js 为 19,944 B。

```powershell
"CODE_COUNT="+@(Get-ChildItem src,tests -Recurse -File | Where-Object { $_.Length -gt 20000 -and $_.Extension -match '^\.(js|mjs|cjs|jsx|ts|tsx|vue|css|scss|sass|less|html)$' }).Count
```

## 共享工作区复验

验证期间另一路站点社团识别工作改动了共同使用的元数据、瀑布流和 472 测试文件。保留并复核其接线。新增 479 用例见 `472-coop-waterfall.test.mjs:125`，验证独立社团视图能找到无 PID 的同一已发布作品。两处注释改用“标签类型”，消除 seq 56 将“分类”识别为画师分组的误报，未改原断言。

首次排除 npm 清理阻塞的扩大回归发现两项接口问题。当前工作树已由 `tagFactsOf(workId, { withSource:true })` 提供来源，保留原导出面。社团记录回调由 `main.js:95,139,353` 注入，平台层不再反向引用身份域。上述两项原测试均复过。

- 在定向命令后加 `tests/integration/identity/472-site-circle.test.mjs tests/integration/identity/schema-negative.test.js tests/unit/account-health/dependency-direction.test.js tests/unit/platform/works-metadata.test.js tests/integration/crawl/611-normal-visit-tags.test.mjs`，得到 **58 tests / 58 pass / 0 fail / 0 skipped**。最终四校验器、体积和快照结果见上表。git diff --check -- src tests 无输出。
- 扩大回归在测试进程内清空 HTTP_PROXY 和 HTTPS_PROXY，R275_DATA_DIR 和 R275_LIBRARY_ROOT 使用临时目录。`node --test --test-concurrency=8 --test-skip-pattern="80 npm start" --test-reporter=spec "tests/**/*.test.js" "tests/**/*.test.mjs"` 得到 3360 tests / 3356 pass / 3 fail / 1 skipped。失败为 640 Windows 批启动子项及其父项、239 端口切换。
- `node --test --test-concurrency=1 tests/integration/library/640-startup-library-scan.test.mjs tests/integration/platform/239-clash-probe-kernel.test.mjs` 复跑 12 tests / 12 pass / 0 fail，Windows 批启动子项通过，首页与静态模块均为 HTTP 200。
- 未排除任何用例时，`tests/integration/image/80-desktop-entry-jxl.test.mjs:92` 的 npm start 临时恢复服务未正常结束。加入 `--test-timeout=60000` 后该项报告 62941.8202 ms 超时。未能确认相关测试子进程全部退出。未改该用例、启动器或生产服务。**没有取得全仓单轮零失败结果**。

## 第 2—5 项自证

2. 模块化。身份域解析署名并组织建档，图库负责操作日志和包移动，归属域写决定，瀑布流按归属读取文件。通过导出函数和组合根注入协作。索引只在单次查询内使用，无新增继承、模块级可变状态或超限代码文件。
3. 无补丁链。两条建档路径共用 transfer 和现有移动事务，下载、预览、定位使用同一作品归属，不另写抓取行或复制原图。
4. 无假设性校验。新导出由拆分、识别、瀑布流装配及仓储直接调用。普通标签、未绑定和重复请求均有实测，不按文件名独自确认参与关系。
5. 修改空间。社团标签识别集中在 creditIndex，目录及包名变换继续由原图库模块维护。作品编号、版本和页键均复用已有事实。
