# 二审（第三轮）：B12 M3

**结论 FAIL。seq 946、832 的 M3 义务均未关闭。** 定向与全量串行门禁通过。生产同构回放另行复现五类功能缺口，代码调用面还有一项结构阻断。

范围为 seq 946（PF-118）和 832（PF-004）的 M3 义务。依据 `ledger/BATCH_PLAN.csv:833,947`、`_intake/extracted/R275_D018/02_现行规则原件_已修正/PF_CURRENT.json:1`、`artifacts/B12/rulings.md:99-185` 及 `artifacts/B12/artist-existence-probe-2026-11-30/report.md:5-42`。作品失效、恢复状态机另列 `artifacts/B12/debt.md:15` 的 DEBT-10。本轮判定覆盖画师存在性、作品号反查和启动改名。

## 候选与验证

基线 `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`。按 `m3-r12.md:26-32` 的路径排序及内容散列算法，验证前后复算一致。

```text
FILE=1318 BYTES=6455319 SHA=0e2edf86d7f1871662094c86a70d7cbf62413f10657a30b8ffa44848139feea1
```

| 命令 | 实际输出 |
|---|---|
| `node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | exit 0，`tests 155 / pass 155 / fail 0 / cancelled 0 / skipped 0`，`duration_ms 12843.0912` |
| `node --test --test-concurrency=1` | exit 0，见下方末行。唯一跳过项为 r5 B1「监听不过」，日志记录候选口均被占用，环境不可构造。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，153 已实现／3 待依赖／6 未实现 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1816` |
| `node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/b12-m3-second-r3-contract.json` | exit 0，`SNAPSHOT modules=443 seq=252/2 missing=0 state=20` |
| `Get-ChildItem src,tests -Recurse -File`，按提交钩子的 12 类代码后缀筛选 `Length -gt 20000` | `CODE_COUNT=0`。最大文件 `tests/integration/misc-search/526-batch-persist.test.js` 19912 B，`src/server/main.js` 19553 B。 |

全量日志 `D:/tmp/b12-m3-second-r3-serial.tap`，定向日志 `D:/tmp/b12-m3-second-r3-focused.tap`。全量原始末八行如下。

```text
ℹ tests 2391
ℹ suites 0
ℹ pass 2390
ℹ fail 0
ℹ cancelled 0
ℹ skipped 1
ℹ todo 0
ℹ duration_ms 380249.4242
```

自建探针 `D:/tmp/b12-m3-second-r3-probe.mjs`，SHA-256 `1d3b611d0cf4f754c890c3235b5a25f1ca524bb444eaf227ba23515615f6b5dc`。命令为 `node --unhandled-rejections=strict D:/tmp/b12-m3-second-r3-probe.mjs`，场景输出见 `D:/tmp/b12-m3-second-r3-probe.jsonl`。真实池、三站适配器、`httpGet`、组合根装配、SQLite 仓储及临时图库均走候选代码。站点响应在 fetch 边界回放，通过代理构造参数记录实际出口。`main` 模式加载真实 `main.js`，回放资格证据及后续刷新入口的调用轨迹，HTTP 和 SSE 经实际回环服务。探针使用临时数据目录及合成身份。

## 阻断

### F-01 · 原口在截断之后才参与排序，导致漏查原口或超过五口

需求义务失真，seq 946。`src/server/platform/port-pool.js:213-224` 先按池序截为五口，`src/server/wiring/artist-rename-startup.js:26-35` 只在截断结果已含反查口时把它排到前面。P 的首口观察再单独交给 `src/server/identity/artist-existence.js:96-107`，确认器继续遍历截断结果里的全部五口。

运行独立探针默认模式，先以真实 AJAX 槽占满 7911–7915，反查获授 7916，收到反查响应时释放占用。Y 的 7916 回放设为精确存在，7911–7915 均为空数组。实际 `yOriginalOutsidePoolList` 的 Y 反查和分类都从 7916 发出，目标存在性请求却只发给 `7911,7912,7913,7914,7915`，对照走 7911，最终 `artist_absent`。P 的 `pixivSixTargetPorts` 则实际查询同一目标 UID `/ajax/user/88?full=1` 共六口，顺序 `7916,7911,7912,7913,7914,7915`，对照 UID 99 随后走 7911，最终 `artist_absent`。原口身份和最多四个备用口应在同一次候选选择中确定，涵盖 P 已持有首口观察的情况。

### F-02 · 已归属到同一画师的 P 与 Y／D 作品在反查前被整批跳过

需求义务缺失，seq 946、832。`src/server/wiring/artist-rename.js:45-61` 以样本的平台组合直接生成 `artist_uncertain`，先于任何反查或 UID 核对。R-08 要求用本地作品号查询并汇总当前名字，PF-001／PF-113 也允许已经核验的跨站身份共用一位本地画师。

运行同一探针的 `mixedSources`。临时库将 P UID 88 与 Y 画师 ID 8 绑定到同一个本地画师，写入 `101 p0 Old.jpg` 与 `yande.re 201 Old.jpg`，两站都有独立的同站对照，回放可为目标返回精确存在和更新名。实得 `attempts:[]`、`renamed:0`、`reason:"artist_uncertain"`、`folders:["Old"]`。单站 P 的不同 UID 反例实际发出 `/ajax/user/88`、`/ajax/user/89` 后保留原名。跨 UID 约束需要保留，合法的跨平台目录仍须走作品号反查。

### F-03 · YWiki 名称优先级绕过 Y／D 画师存在性闸

需求义务失真，seq 946、832。`src/server/wiring/artist-rename.js:90-108` 只在最终名称来源为 `y` 或 `d` 时执行存在性查询。YWiki 胜出且样本没有 P 作品时，启动链仍启用了 `exists`，但没有任何站点给出 `present` 就能改名。YWiki 的名字优先级由 `src/server/identity/names.js:6-14` 定义，来自 Y 工作的标签分类和 `/artist.json` 的存在性证据用途各异。

运行同一探针的 `yWikiBypass`。Y 作品分类得到 `Current`，临时库已有 `ywiki:"Wiki"` 和另一位 Y 画师对照。回放给目标名字配置 `200 []`，但实际请求仅为 Y 的 `id:201` 两次作品查询（第二次 `api_version=2&include_tags=1`），从未请求 `/artist.json`。实得 `renamed:1`、`identity:"Wiki"`、`folders:["Wiki"]`，并产生 `Old → Wiki` 事件。普通 Y 场景同样提供 `200 []` 时会完成对照、返回 `artist_absent` 并保留 `Old`。确定标准名和取得该画师的站点存在性证据需要各自成立。

### F-04 · P 备用口的有效存在结果丢掉当前名，导致合格改名任务被跳过

跨层契约断裂，seq 946、832。`src/server/platform/pixiv-user-verdict.js:23-24` 及 `src/server/identity/artist-existence.js:29-39,103-106` 把备用响应折叠为存在性结果，未传递同一响应的当前名。`src/server/wiring/artist-rename.js:75-91` 收到 `present` 后只看首口反查积累的 `names`，为空即 `no_known_source`，连有效名称快照也无法进入标准名解析。

运行同一探针的 `pixivRecoveredOnBackup`。UID 88 的 7911 观察是专属 404，7912 返回 `200 + error:false + userId:"88" + name:"Current"`，库里另有 `p:"RecordedP"`。目标请求各口一次，实际 `renamed:0`、`folders:["Old"]`、`reason:"no_known_source"`。同一 UID 的备用口已经提供可用于 R-08 的现名。应携带该观察并复用已发出的请求。

### F-05 · 存在性和改名调用链残留空钩子及重复字段

结构红线，seq 946、832。`src/server/wiring/artist-existence-control.js:29` 的唯一 `precheck` 实现恒返回 `null`，经 `src/server/wiring/startup-artist-rename.js:53`、`src/server/wiring/artist-rename-startup.js:13,71` 传到 `src/server/wiring/artist-rename.js:45-49`，`if (verdict)` 在所有调用路径上都无法命中。`src/server/wiring/artist-rename.js:8-10,18-20,58-60` 再检查来源，实参已由 `src/server/library/naming.js:68-85` 保证是 P／Y／D 之一。`src/server/identity/artist-rename-service.js:15-28` 返回的 `port` 被上层原样展开，再由 `src/server/wiring/artist-rename-startup.js:57-59` 从同一个槽重写为 `reversePort`，生产只消费后者。

执行 `rg -n '\bprecheck\b|\bpreflight\b|workArtistSource\(' src/server/wiring src/server/identity/artist-existence.js tests/unit/b12 tests/integration/b12`，M3 的预检生产者只有 `precheck: () => null`，命中项为三层转发和末端条件。执行 `rg -n 'const port|\bport,|reversePort|\.port' src/server/identity/artist-rename-service.js src/server/wiring/artist-rename-startup.js tests/unit/b12/946-r8-first-port.test.mjs`，`y.port` 与 `p.port` 的读者只有测试 204、214 行。`rg -n '\bonProbe\b|\bPIXIV_MISSING_BODY\b' src tests` 也只找到探针内部 `onProbe` 转发与触发，专属正文常量的生产引用均在其定义文件内，测试另设本地常量。清理范围应覆盖这些同类的空契约。

### F-06 · P 对照可能查询目标的同一 UID，并把该 UID 的存在信号用于确认其不存在

需求义务失真，seq 946。`src/server/wiring/artist-rename-startup.js:23-35` 查找对照时只传平台与本地 `artistId`。`src/server/wiring/startup-artist-rename.js:13-23` 排除同一本地行，但拿不到作品反查刚获得的 P UID，因而可能选中同一远端账号。`src/server/identity/artist-existence.js:92-95,113-117` 接受两个本地条目指向同一 UID，把末次响应计作对照。

执行 `node --unhandled-rejections=strict D:/tmp/b12-m3-second-r3-probe.mjs`，场景 `pixivControlIsTargetUid` 中，图库 `Old` 尚未绑定 P，作品反查得到 UID 88，另一条本地画师记录恰有 P UID 88。目标两次得专属 404，在 7911 上第三次收到严格 `present`，实际仍输出 `artist_absent`。真实请求为同一 `/ajax/user/88?full=1` 依次走 `7911,7912,7911`，7911 重复。所选对照缺少独立性。这个场景只有首口反查观测，确认阶段应以无可靠对照收口为 `uncertain`。

## 已证实的义务段

| Seq | 义务与独立证据 |
|---|---|
| 946 | **站点信号及先后顺序。** `node --unhandled-rejections=strict D:/tmp/b12-m3-second-r3-probe.mjs signals` 实得 P／Y／D 的断线、超时、半读、403、429、Challenge 均 `uncertain`。P 专属 404 得单口 `absent`，通用／裸 404、异 UID 和携挑战头的 200 不准入。Y／D 只有完整解析的 200 空数组形成缺失信号，近名样本为 `uncertain`，精确名为 `present`。生产判定点 `src/server/identity/artist-existence.js:14-81`、`src/server/platform/adapters/pixiv.js:98-122`，P 的信号语义归 `src/server/platform/pixiv-user-verdict.js:13-26`。 |
| 946 | **对照、门禁、已获授出口。** `src/server/wiring/startup-artist-rename.js:13-26,34-42` 以 `artistId` 排除目标、同平台读名称，P 对照要求 UID。默认探针的 `yNoControl` 只有作品及分类请求，零存在性请求，实得 `artist_uncertain`。`yAbsenceWithControl` 的目标走 7911、7912，对照走 7911，得 `artist_absent`。`yControlDegraded` 的对照同样 `200 []`，得 `artist_uncertain`。`pixiv:missing` 目标 UID 88 分别经 7911、7912，对照 UID 99 经 7911，同一口未重发目标。两态均保留 `Old`。`signals` 用真实池构造无资格和占满后取消，实得两例 `uncertain/no_port`、`replayRequests:0`。`node --unhandled-rejections=strict --test tests/unit/b12/946-r11-port-unavailable.test.mjs` 为 6 pass／0 fail，包含单画师收口、后续画师继续及反查抛错落 `temporary`。边界缺口见 F-01、F-03 与 F-04。 |
| 946、832 | **按作品反查与快照。** 默认探针的 `successDeep` 见 `/ajax/illust/101`、`/ajax/illust/102`，同一获授口仅一次 `/ajax/user/88?full=1`。`yRequiredClassificationFails` 见 D `/posts/301.json`、Y 两次 `id:201` 查询及分类的 `api_version=2&include_tags=1`，分类回 429 后 `renamed:0 reason:temporary`，没有改名事件。`dEndpointAndPresence` 的作品和存在性请求均携 7911。`wikiWins` 的名称快照含 `Wiki/RecordedY/RecordedD/RecordedP`，当前 P 反查和严格判定通过，最终按唯一优先级得 `Wiki`。`src/server/wiring/artist-rename.js:6-16,23-33,102` 从文件名取作品号并与图库相对目录比较，`tests/unit/b12/946-r7-regressions.test.mjs:145` 覆盖身份当前名与目录名不同。 |
| 832 | **事务、旧根、日志。** 默认探针 `successDeep` 得 `renamed:1`、身份 `Current`，图库和包根均只有 `Current`，一层图片 `102 p0 Current.jpg`、包文件 `101 p0 Current.mpkg/.bin`，深层图片仍为 `sub/deep/103 p0 Old.jpg`，真实扫描只收 `Current`。`moveFailure` 对第二张图注入 `EPERM`，只有首图被逆向移动一次，真实原因 `review_file_occupied` 可见。`oldRootFailure` 报 `review_old_root_occupied`，原图、深层文件、包和身份均复原，重扫只收 `Old`。`identityFailure` 由真实 SQLite 触发器拒绝名称提交，日志为 `review_identity_write_failed`，图库、包根、来源名及身份均复原。三种失败都没有改名事件。`occupiedAndNext` 报 `target_folder_exists`，下一位画师仍成功改名并广播。对应 `src/server/library/renamer.js:42-121,161-198`、`src/server/library/rename-undo.js:49-91` 与 `src/server/wiring/artist-rename.js:120-133`。 |
| 832 | **真实启动、事件和重取。** `node --unhandled-rejections=strict D:/tmp/b12-m3-second-r3-probe.mjs main` 加载 `src/server/main.js:386-418`。实际顺序为 `assembled → observe → qualify:7911…7918 → run → /ajax/illust/101@7911 → /ajax/user/88@7911 → round`，`run` 一次。待回放响应时实际列表先返回 `["Old"]`。成功下发 `panel-changed`，detail 为 `{"kind":"artist-rename","artistId":1,"from":"Old","to":"Current"}`，动态调用 `src/web/shell/stream-wiring.js:15-21` 的既有订阅，实得 `refreshCount:1` 和列表 `["Current"]`。`src/web/shell/panel-stream.js:16` 为真实前端流入口。`mainThrow` 记录 `artist rename startup failed Error: review_fixture_job_throw` 后仍进入 `round`，`mainNoAuth` 记录 `no_port`、0 请求、`run` 和 `round` 各一次。 |

结构核对按调用边进行。新作业、端口池、客户端缓存与 UID Map 都由工厂实例或单次执行持有。新增代码未检出 `extends`，`rename-undo.js:7` 的 `UndoFailure extends Error` 在 HEAD 已有。候选快照有 20 条状态持有登记，主路径为组合根注入产品接口，名称顺序的权威入口为 `src/server/identity/names.js:6-14`，改名由 `library.renamer.renameArtistFolderWithIdentity` 统一执行。出口以真实获授槽构造，缺陷集中于 F-01 的候选选择和 F-05 的无效调用面。

## r12 写范围与偶发来源

`tests/unit/b12/946-r7-regressions.test.mjs:21,257,277,289,349,409` 属 r12 自报的范围外修改。运行 `node D:/tmp/b12-m3-r3-fixture-delta.mjs`，在内存将五个 `listenFree` 调用反转为 `listen(0, '127.0.0.1')` 加 `await once(…, 'listening')`，恢复 `once` 导入，并从 r11 测试文件移走第 257 行开始的新用例。全树重算唯一命中 r11 公布的完整指纹 `18c10f921a61b3f65a3c1dffdadeaf6fc0e0f40e1c9bac2e95122e1ecdfacb92`，实得 `r7:19177 r11:8920 restoredListenLineCount:5 r7TestAssertionsUnchanged:true`。现态 r7 为 18999 B／13 用例，r11 为 11374 B／6 用例。总差为 `+2454 − 178 = +2276 B`，文件数仍为 1318。夹具变动只换本地取口方式，保留业务请求路径、清理回调和原断言。`_listen.js:21-37` 在建立夹具时换口，HTTP 请求和断言照常执行。

**W-01 · 旧偶发与本机端口分配风险同型，历史失败日志缺实际端口。** `D:/tmp/b12-m3-r11/serial-2.log:2461-2476` 可见 `946 r7 F-09` 在 10.7216 ms 内以 `0 !== 2` 失败。`netsh int ipv4 show dynamicport tcp` 实得起始 1024、数目 13977，包含 `tests/integration/_listen.js:13-19` 的拒绝口。执行 `node --unhandled-rejections=strict D:/tmp/b12-m3-second-r3-probe.mjs badPort`，真实回环服务器在 6000 端口可接到原生 HTTP，fetch 实得 `fetchError:"bad port", fetchArrivals:0, nativeHttpArrivals:1, guardedFetchStatus:200`。可确定是可复现的本地夹具环境风险。旧日志仅保留断言值，无法追溯那一次的端口编号。本轮串行 0 fail。

`closed` 按 M3 的两个 seq 计数。946 的多口确认、跨来源反查和备用观察仍有缺口，832 的启动改名仍可漏做合格任务或绕过存在性闸。候选门禁不能覆盖这些实测反例。

M3_SECOND_R3_END: closed=0/2 fail=6 warn=1
