# 二审（第二轮）：B12 M3

**结论：FAIL。seq 946、832 均未关闭。**

## 候选与范围

HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04` 的未提交候选。独立复核 seq 946、832，覆盖 R-07／R-08，以及启动改名直接消费的端口池、站点适配器、事务和事件链。R-06 用于核对作品端点与半读、超时的判定口径。PF-118 的作品失效、切源与恢复义务另有 `B12-DEBT-10`（`artifacts/B12/debt.md:15`），本报告的 946 结论针对 M3 画师存在性和反查义务。

取证时工作区指纹 `FILE=1315 BYTES=145668 SHA=386197673c75665a3d29cf08c2e2f869953d7451986b6a9c53b9e9c7f2d4ae95`。输入为 `git ls-files -z --cached --others --exclude-standard -- src tests` 列出的现存文件，去重并按路径字节排序。对每个文件输出 `<内容 SHA-256><两个空格><路径><LF>`，再对拼接结果取 SHA-256。

## 一、R-07 画师存在性

**F-01 · P 启动路径绕过精确判定，能把目录和身份改成另一位画师的名字。** `src/server/platform/adapters/pixiv.js:30-43,75-86` 通用解析先取 `.body`，丢失顶层 `error`，`fetchUser` 也未比较返回 UID。随后 `src/server/identity/artist-rename-service.js:17-27` 仅凭 `ok` 和非空名字生成 `present`，`src/server/wiring/artist-rename.js:69-85` 据此跳过 `src/server/identity/artist-existence.js:19-36` 的严格判定。运行 `node D:/tmp/b12-m3-second-r2/probe.mjs composition`，`wrongUid`（请求 88，回 777）、`topError`（顶层 `error:true`）、`challenge200`（带 `cf-mitigated:challenge`）三例均实得 `renamed:1, name:"WrongArtist", folder:"WrongArtist"`，并发出 `artist-rename`。要求为保留 `Old`、`uncertain`。同一 P 查询的两处判定由此产生可见分歧。同命令的 `mixedUid` 中，首个作品的 UID 88 返回存在，后一个作品的 UID 89 取账号资料时超时，最后仍以 UID 89 的作品回填名 `Unverified89` 改名。首个 UID 的确认结果被复用于另一个 UID 的名字。

**F-02 · 同一 P UID 在同一获授口被重复请求。** `src/server/wiring/artist-rename.js:8-13,64-72` 只按作品号去重，`src/server/identity/artist-rename-service.js:17-18` 每个 P 作品再请求账号。仍跑 `node D:/tmp/b12-m3-second-r2/probe.mjs composition`，`happyP` 实际顺序为 `/ajax/illust/101 → /ajax/user/88?full=1 → /ajax/illust/102 → /ajax/user/88?full=1`，四次全经 7911。`missingP` 同一 UID 在首口也重复两次，随后才到 7912。不同备用口各查一次是多口规则的一部分，重复发生在同一个 7911。

**F-03 · 画师存在性请求绕过端口授予，站点对照走直连。** `src/server/wiring/artist-rename-startup.js:24-32,42-50` 只为作品反查调用 `pool.acquire`，拿到反查结果即释放槽。存在性以 `src/server/platform/port-pool.js:106-126,214-224` 的只读名单直接构造出口，`src/server/identity/artist-existence.js:71-80` 没有获取槽，`src/server/wiring/artist-existence-control.js:6` 固定直连。运行 `node D:/tmp/b12-m3-second-r2/probe.mjs composition`，`busyAlternates` 中真实池的 7911 AJAX 槽全部被占用，反查获授 7912，存在性依次仍发往 `7912,7911,7913,7914,7915`，最后 `ControlY` 走 `direct` 并得到 `artist_absent`。`missingP` 的对照 UID 99 也走 `direct`。端口顺序与五口上限生效，请求资格与配额门缺失。

站点专属判定的正反例见第四节。对照从同平台名快照选取并按 `artistId` 排除当前画师，P 要求 UID。无对照时，回放未发送对照请求，最终 `artist_uncertain`，图库及身份仍为 `Old`。

## 二、R-08 启动自动改名

**F-04 · Y 标签分类失败后仍能改名。** `src/server/identity/work-artist.js:47-56` 在 Y 分类请求失败时将名字置空，但返回 `ok:true`。同目录还有 D 作品时，`src/server/wiring/artist-rename.js:64-88` 可继续使用已记录的 Y 名并完成改名。运行 `node D:/tmp/b12-m3-second-r2/probe.mjs composition`，`yTagTimeout` 的 `id:201&api_version=2&include_tags=1` 收头后超时，D 反查返回 `D_new`，随后又查询存量 `Y_recorded`，实得 `renamed:1, folder:"Y_recorded"`。R-08 要求任一反查样本遇到网络失败时保留该画师原名并跳过。

**F-05 · 文件事务对同一日志回滚两次，覆盖真实占用原因。** `src/server/library/renamer.js:88-91` 在正向搬移失败时已回滚，`131-163` 的身份事务外层又回放同一个 `operations`。逆序执行器 `src/server/library/rename-undo.js:74-89` 不消耗日志。运行 `node D:/tmp/b12-m3-second-r2/probe.mjs composition`，`moveFailure` 先成功搬首张图，再让一层子目录的第二张图返回 `EPERM: occupied_subdir_file`。实际 `moveFailureForwardedBeforeFailure true`，图库、包根及身份已回到 `Old`，组合根却报 `undo_failed: ENOENT … P_new/101 p0 P_new.jpg → Old/101 p0 Old.jpg`。该错误来自第二次回滚，用户看不到真正的占用原因。原子边界应由一处拥有并回放同一笔操作日志。

**F-06 · 含深层子目录时旧画师根目录仍在，正常扫描会重新收录旧名。** `src/server/library/rename-plan.js:10-24,32-37` 创建目标和一层分组、只搬组内文件。随后 `src/server/library/renamer.js:68-80` 尝试删除旧组和旧根并登记新路径，`src/server/library/rename-undo.js:49-59` 吞掉非空目录，仍成功广播。运行 `node D:/tmp/b12-m3-second-r2/probe.mjs composition`，`deepDirectory` 实得 `renamed:1`，深层文件仍在 `Old/sub/deep/104 p0 Old.jpg`，新目录含原顶层及一层图片。紧接真实 `scanner.scan()`（`src/server/library/scanner.js:92-100`）报告 `rescan:["Old"], folders:["P_new","Old"]`。R-08 的画师根目录改名义务未完成，深层图片自身保持原名的范围约束也不能使两条画师目录记录成立。

已验证的运行路径

- `src/server/wiring/artist-rename.js:6-16,23-31,89-99` 从本地文件名提取作品号和生成 YWiki／Y／D／P 名字快照，调用 `resolveStandardName`，用 `library.repo.listFolders()` 的磁盘相对目录名作比较。回放记录 P `/ajax/illust/101`、Y `id:201` 分类查询、D `/posts/401.json`，以及 YWiki 优先的 `folder:"WikiCurrent"`。
- `happyP` 的图库根、顶层图、一层子目录图片以及包根的 `.mpkg/.bin` 同次完成，身份和目录均为 `P_new`。`identityFailure` 在图库和包根搬完后由 SQLite 拒绝写入，三处文件和身份均复原至 `Old`，没有成功事件。
- `occupiedTarget` 保留被占用目标和原图库，组合根记录 `target_folder_exists`，下一个画师处理完成并发出 `Second → Y_new`。作品反查直接失败在画师循环内收口（`src/server/wiring/artist-rename.js:67-68,103-116`）。Y 分类失败的例外见 F-04。
- 在组合根装配后、调用 `run()` 之前，回放记录 `preloadCalls:0`。真实 `main.js:386-418` 的启动探针在待处理后台请求挂起时仍能读取列表，先观测出口和登记资格，再产生一次启动改名请求。注入 `run()` 异常时捕获日志，后续 `startRound` 仍进入。真实 SSE 和既有处理器完成一次列表重取，见第四节。

## 三、结构与出口

**F-07 · 启动改名与 Y 适配器暴露无调用方的参数，存在不可达分支和死字段。** `src/server/wiring/artist-rename.js:34-39,43-51` 的可选 `applyIdentity: apply` 从无调用方传入。`src/server/platform/adapters/yandere.js:37-42` 的两个 `fetchPosts` 参数 `apiVersion/includeTags` 从无调用方传入，真实分类调用是独立方法 `fetchPostTags`（同文件 70–78 行，调用点 `src/server/identity/work-artist.js:52-54`）。`src/server/identity/artist-existence.js:103-108` 还把 `egress` 追加到响应对象，两个站点判定均不读 `res.egress`。运行 `rg -n '\bapplyIdentity\b|\bapiVersion\b|\bincludeTags\b|res\.egress' src tests`，Y 的参数仅命中适配器定义和条件分支，启动工厂没有 `applyIdentity` 入参生产者。测试命中的 `request.applyIdentity()` 是既有改名事务实际使用的回调，与这里未传入的外层钩子是两个调用面。

工作区新增行中未检出 `extends`，现有 `UndoFailure extends Error` 的类签名在 HEAD 已存在。启动链新模块的可变数据位于工厂实例或单轮函数内。快照列 20 处登记，端口池和客户端工厂的 Map 由各自实例持有，选名仍调用 `identity/names.js:9-14`，没有发现第二份名称优先级。站点存在性判定和事务回滚的重复权威分别见 F-01、F-05。端口上限基值来自 `port-pool.js:39`，回放最多五个目标出口。

按 pre-commit 的 12 个代码后缀扫描 `src,tests`，`CODE_COUNT=0`，`src/server/main.js=19553 B`。裸文件扫描列出的两个超限项为数据 JSON（`pinyin-table.json`、`tag-cn.json`）。

## 四、独立运行记录

Node `v24.21.0`。自建探针 `D:/tmp/b12-m3-second-r2/probe.mjs`，SHA-256 `33e82e65c2ad7a3536a2284b090518f0279f4599cb64eed3b302a911d1fdb97e`。三站业务 HTTP 在传输入口回放，站点适配器、端口池、组合根装配、身份及图库仓储均来自当前候选。启动探针实际加载 `src/server/main.js`，使用临时 SQLite、临时文件和回环 HTTP/SSE。登录供给和外部端口资格检查回放到真实池。不依赖仓库测试内部断言。

| 命令 | 实际输出 |
|---|---|
| `node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | exit 0，`tests 141 / pass 141 / fail 0 / skipped 0` |
| `node --test --test-reporter=tap` | exit 0，`tests 2377 / pass 2376 / fail 0 / skipped 1`。跳过的是端口资格「监听不过」测试，TAP 所列原因为全部候选口被外部占用、环境不可构造。 |
| `node tools/verify-batch-plan.mjs` | exit 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | exit 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | exit 0，`PASS BATCH-TABLE B12`，153 已实现 / 3 待依赖 / 6 未实现 |
| `node tools/verify-readers.mjs` | exit 0，`PASS ZERO-READER keys=1799` |
| `node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/b12-m3-second-r2-contract.json` | exit 0，`SNAPSHOT modules=442 seq=252/2 missing=0 state=20 out=../../../tmp/b12-m3-second-r2-contract.json` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | exit 0，`PASS_PACKAGE_CHECKS_ONLY`，102 个文件／536 G 行，`zip_compared:true` |

独立探针输出

| 命令 | 实际输出 |
|---|---|
| `node D:/tmp/b12-m3-second-r2/probe.mjs signals` | 原始站点判定，P 精确 UID 为 `present`，专属 404 为单口 `absent`，错误 UID、顶层 error、通用路由 404、裸 404、半读和 challenge 均为 `uncertain`。Y/D 第二条记录精确匹配均为 `present`，完整 200 空数组为单口 `absent`，近似名、201 空数组、超时、连接断开、403、429 和 challenge 为 `uncertain`。 |
| `node D:/tmp/b12-m3-second-r2/probe.mjs composition` | `firstPresent` 首口缺失、第二口存在，`renamed:1`。`multiplePorts` 五个目标口一致缺失、对照存在，`artist_absent`，保留原名。`degraded` 对照也缺失，`artist_uncertain`，保留原名。`noControl` 无对照发包，`artist_uncertain`。`absentEarlyUncertain` 首口非结论，保留原名。`nearY` 只回近似名，`artist_uncertain`。完整输出见临时目录 `composition.log`，反例见 F-01 至 F-06。 |
| `node D:/tmp/b12-m3-second-r2/probe.mjs main` | exit 0，`mainBeforePanel ["Old"]`。顺序为 `observeExits → qualify 7911…7918 → /ajax/illust/101@7911 → /ajax/user/88?full=1@7911 → startRound`。真实帧 `event: panel-changed`，detail 为 `{"kind":"artist-rename","artistId":1,"from":"Old","to":"P_current"}`，既有 handler 触发 `reads:1, refetched:["P_current"]`。 |
| `node D:/tmp/b12-m3-second-r2/probe.mjs mainThrow` | exit 0，`artist rename startup failed Error: audit_run_failure`，资格链后仍见 `["startRound"]`，图库保持 `Old/101 p0 Old.jpg`。 |
| `node D:/tmp/b12-m3-second-r2/probe.mjs mainNoAuth` | exit 0，真实池无合格口，`artist rename skipped: 1 no_port`，链上只有 `["startRound"]`，图库保持原状。 |

## 五、结论

| seq | 本轮 M3 义务 | 判定 |
|---|---|---|
| 946 | R-07 画师存在性、R-08 作品号反查 | 未关闭。F-01 至 F-04。 |
| 832 | R-08 启动改名、事务失败边界与播报 | 未关闭。F-04 至 F-06。 |

F-07 为本轮共同结构阻断。测试和校验通过，生产同构回放仍复现行为缺口。此次审核仅登记本报告。

M3_SECOND_R2_END: closed=0/2 fail=7 warn=0
