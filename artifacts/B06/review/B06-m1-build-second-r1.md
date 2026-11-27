SECOND_REVIEW_FULL: FAIL/6

# B06 M1 施工二审第 1 轮（全量）

候选范围为 708–739、1030、1031、1066、1070，共 36 seq。审核以现行规则原件与当前生产入口、实跑结果为据。一审 r4 及整改报告用于定位候选，账目观察由主控处置。


## 1. 技术 gate 实跑

| 命令及范围 | 实际结果 |
|---|---|
| `node --test` | 1593 项，1592 pass，0 fail，1 skip |
| `node --test` 加 `rg --files tests/unit/download tests/integration/download -g '*.test.*'` 枚举的 51 个文件 | 84 pass，0 fail |
| `node --test` 加同法枚举的 crawl／waterfall／library unit 与 integration 共 94 个文件 | 420 pass，0 fail |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B06` | `PASS BATCH-TABLE B06`，`SKIP T6 无 fill.json` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1321`，另报 TEST_ONLY |
| `Get-ChildItem src,tests -Recurse -File` 按钩子 11 个后缀筛 `Length -gt 20000` | `CODE_COUNT=0`，`src/server/main.js` 19988 B；全后缀超限为两份 JSON 数据表 |
| `node tools/export-contract.mjs --seqs '708-739,1030,1031,1066,1070' --out D:/tmp/b06sr1/contract.json` | `SNAPSHOT modules=286 seq=71/36 missing=0 state=1` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102 G=536 nonG=572 zip_compared=true` |

B09 并行环境下本轮全量 0 fail，无 web 失败需单跑。下载目录另含承接规则 588，用例照常纳入运行。gate 结果记录于 `D:/tmp/b06sr1/`。


## 2. E1–E8、B-01／B-02 与 588 复核

- **E1 仍有阻断（F1，708）。** `src/server/http/routes.js:115` 挂载 `download/routes.js:8–12`，请求体原样交给 `service.js:186`。正常卡片体经 `service.js:123–151 → domain.js:24–28,38–44 → card-resolver.js:14–26,41–64` 查卡、取当前画师名与平台事实；`708-card-payload.test.js` 三条实跑覆盖 Y 平台号、P 页键、无来源时 400。HTTP 同时接收 `service.js:190–192` 声称供进程内使用的已解析载荷，其 `url` 分支跳过查卡和适配器，并默认把 `explicitClick` 设为 true。探针 `node --test D:/tmp/b06sr1/behavior.mjs` 得 `708_RAW={"created":true,"workId":123456}`（解析器设为任何调用即抛错）。该旁路已从公开路由可达。界面 `WaterfallPage.vue:361` 的空下载处理及面板交互按 M2 归属处理。
- **E2 原缺陷关闭。** `card-resolver.js:60` 交付平台号；`service.js:133,140–142` 分别使用 `sourcePid` 命名、`workId` 标识任务；`admission.js:28–36` 以平台号复核；`708-card-payload.test.js:75–86` 当前 HTTP 实跑用不同的内部号与平台号，入库与文件名各自正确。F1 独立于两类 ID 的分工。
- **E3 仍有阻断（F2，736；波及 738／588）。** `download/naming.js:31` 的 D 命名与 `736-danbooru-prefix-match.test.js:28–34` 的 D 正例均成立。匹配时 `waterfall/repository.js:58–67,105` 剥除 `D_` 后只比裸 PID，丢掉站点维度。探针同画师播种两个不同 work（D 和 Y 各 910）及唯一 D 文件，结果 `736_COLLISION=[["D","downloaded","artist/D_910 artist.jpg"],["Y","downloaded","artist/D_910 artist.jpg"]]`。因此错误卡会显示已下载；缺失重下按同一 `relPath` 查卡也会产生对象歧义。D 文件命名本身仍正确。
- **E4 与 B-01 仍有阻断（F3，1066；流式失败亦影响 720 等）。** 正向路径已到生产装配。`main.js:194–201 → wiring/download-domain.js:15–23 → domain.js:34–51`，真实 P 适配器夹具驱动 `1066-pixiv-unknown-size.test.js:102–127`，断言 `stream=1`、P Referer 与落盘字节全等。缺失／null／非有限原版尺寸经 `source-selection.js:42–45` 流式，缺 Content-Length 经 `platform/http-get.js:129–148` 继续分块；Y 小版换扩展名 `service.js:158–168` 有真实适配器响应断言 `1066-card-version-selection.test.js:45–58`。三处仍可复现：
  1. `source-selection.js:26–28` 对小版仍做 `Number(option.size)`。Y 适配器 `yandere.js:70–76` 允许 JPEG URL 与宽高已知、体积为 null；探针输出 `1066_UNKNOWN_JPEG={"url":"https://yande.re/900.jpg","ext":"jpg","lossy":true,"stream":false}`。体积未知被当作 0，错误离开安全流式。
  2. `card-resolver.js:14–25,48–55` 把临时取数失败和不可选来源都化为 null，继续换正式源；当前 P=503 的夹具输出 `1066_SOURCE=https://yande.re/900.png HITS=P,Y`。违反 DL-01 引用的临时／确认下架区分及 GM-076／RUN-06，现有权威区分可见 `platform/failure.js:1–18,29–32`。
  3. `transfer.js:33–38 → writer.js:87–92` 在校验拒绝后等待可能已发生的 `close` 事件。探针用真实小 PNG 和真实尺寸验证器并在拒绝后延迟 100 ms，输出 `720_REAL_VERIFY=download_size_rejected_24x12`、`720_TRANSFER=still_pending PART_FILES=1`。Promise 未拒绝，runner 收不到失败，既有重试链无法恢复。原用例的恢复反例在 close **前**触发取件失败。
  取件头进入下载的缓冲／流式两路均来自 `headers.js:5–8 → transfer.js:20,27,41`。`preview/hd.js:174` 另拼装同一 P 原图请求头，按全量审核记录为 F5 的规则重复。小版 `lossy` 已随任务行记录（`service.js:174–179`），面板投影 `panel.js:4–15` 未给出可能有损的说明，见观察。
- **E5 与 B-02 仍有阻断（F4，719）。** `main.js:184–192 → library/removal.js:20–30` 同次调用抓取和下载终止。生产 `scheduler.complete` 唯一调用点 `crawl/engine.js:154`，`:153` 先查终止态，正常返回路径两条 `719-crawl-abort-inflight.test.js:28–40` 实跑过。异常路径 `engine.js:158–165 → scheduler.js:111–125` 把终止写回可重试，`engine.js:195–205` 再认领；探针输出 `719_CRAWL_DURING=failed_terminal`、`719_CRAWL_AFTER=done FETCH_CALLS=2`。重扫同样需核，`engine.js:224–233` 会把非 done 的抓取结局写为 failed_retryable，即使 abort 已将队列项结清（`:251–253`）。下载侧缓冲写盘在 `runner.js:29–33` 状态守卫之后，但流式 `transfer.js:35` 已在守卫前改名。探针输出 `719_STREAM_STATUS=aborted FINAL_FILE=true`。终止尚未成为在飞任务所有结局的有效边界。
- **E6 服务端逐卡三态已交付，整行仍阻断于 F2。** `waterfall/repository.js:99–116` 按每个 pageKey 构造，`library/download-state.js:5–9` 给出确定的 `not_downloaded`；`736-download-state.test.js` 运行验证反例与三态。用户可见“未下载”的投影仍在 M2，`src/web/waterfall/waterfall-model.js:78` 为当前消费位置。
- **E7 覆盖恢复，逐行结论见 §3。** 当前表有 36 seq 与 70 源句，新鲜归属快照见 §1。账面「已实现」仍需随 F1–F4、F6 实际结论修正，锚点漂移单列观察。
- **E8 仍有阻断（F5，结构）。** 默认装配与面板投影本体已经抽出。当前 `service.js:60–61,196–207` 仍创建并转出两条独立读接口。移走下载请求／执行问题，已有行的面板与管理历史依旧可供 `routes.js:18,23` 读取；移走读模型，POST、继续处理与中止仍有独立生产调用方，故该导出面的输出不共灭。详见 §4。
- **588 承接端点基本链通过。** 原件 `GM_F02.json` 的 GM-288。生产 `library/routes.js:54–71 → main.js:190 → download/domain.js:59–62 → redownload.js:5–8 → service.requestCard`，和点击下载共用准入。成功／沿用时以真实任务行提供 id、pending；无匹配或无任务则返回 404／400。`588-redownload-triggers.test.js:77–96` 实测新增了真实任务行，重复用例实测沿用原行。F2 的同号路径误匹配会传到该端点，需跟随 F2 验收。规则归属 B03，证据属 B06 承接。



## 3. 36 行账目逐行复核

`ledger/BATCH_PLAN.md:216–224` 甲为缺席／保留举证，乙要求生产调用。表中 PASS 表示该行 M1 段成立，带 `@B06-M2` 的 PASS 表示其余 UI 段有明确里程碑归属。所有 FAIL 均指 M1 服务端段，里程碑指针无法代替证据。原件中 708–739 来自 `02_现行规则原件_已修正/GM_F08.json`，1030／1031 来自 `GENERAL_LOCKED.json`，1066／1070 来自 `DOMAIN_LOCKED.json`。

`python -B D:/tmp/b06sr1/rows.py` 输出 `original_equal=36, anchors=103, nonempty_anchor=103, test_files=45, test_titles=70, test_titles_in_report=70`。逐条比对原件与 `seq-original.txt`，并核对测试文件题名在定向实跑日志中的命中。下表的用例文件短名均位于 `tests/{unit,integration}/download/`，以 CSV 为唯一完整路径清单。源码短路径以 `src/server/` 为根。有效行号与作为定位线索的宽锚分别说明。义务句表为 36 seq／70 源句／0 缺项，机器标为背景的行为句仍照原件判。CSV SHA256 为 `d4481453c4ada3ca00bd1c9081ee148078903a6314961cd7efb772137a284a8a`。

| seq／规则／CSV 行 | 分支与账面状态 | 当前证据与 M1 判定 |
|---|---|---|
| 708／GM-022／2 | 甲+乙，待 @B06-M2 | `admission.js:17` 与 `708-explicit-click-only` 在进程内阻止非显式调用；`routes.js:10`、`service.js:186–193` 正常卡片链有 `708-card-payload`。**FAIL F1**，HTTP 已解析单位支路跳过卡片授权事实。点击 UI 的 M2 指针仍明确。 |
| 709／GM-023／3 | 甲+乙，已实现 | `download/service.js:154–182` 一请求至多一行，`admission.js:40–49` 交付一张。`709-cluster-single-member` 断言同簇未点成员不入队。PASS。 |
| 710／GM-024／4 | 乙，已实现 | `service.js:85–95`、`admission.js:38` 本地目标存在则跳过，`710-local-complete-skip` 验证状态保留。**FAIL F6**，已验证同内容但存于另一来源路径的生产请求拿不到内容键。 |
| 711／GM-028／5 | 乙，已实现 | `card-resolver.js:17–21 → service.js:129,142–143,154 → repository.js:12–42`，`711-pixiv-page-unit` 证明逐页入队，`708-card-payload` 的 p2 正向覆盖 HTTP 页键。PASS。 |
| 712／GM-054／6 | 甲+保留，已实现 | `admission.js:16`、`service.js:156` 与 `routes.js:4–25` 只有单卡请求，批量载荷被拒。`712-no-batch-download` 与 `712-batch-route` 实跑，UI 点击接线与 708 一并归 M2。PASS。 |
| 713／GM-055／7 | 乙，已实现 | `service.js:174–182` 唤醒 `runner.js:18–24` 的槽位执行；`713-parallel-independent` 证明另图可入队且并行。PASS。 |
| 714／GM-056／8 | 甲+乙，已实现 | `routes.js:4–25` 无暂停／取消，`runner.js:37–42,50–54` 与 `repository.js:87–93,113–120` 承担重试和恢复。`714-continuous-retry` 跑通缓冲失败；**FAIL F3**，生产流式验证错误卡住，无法持续重试。 |
| 715／GM-057／9 | 乙，已实现 | `main.js` 的 `download.start()`（现 :359）进 `runner.js:50–54 → repository.js:113–120`；`715-restart-resume` 实测未完成任务重启回队。PASS。 |
| 716／GM-066／10 | 甲+乙，已实现 | `admission.js:19–23` 拒绝转换请求；`writer.js:18–25,41–44,78–85` 写所取字节，`716-original-format` 和 P 流式用例实测字节一致。PASS。 |
| 717／GM-077／11 | 甲+乙，待 @B06-M2 | `panel.js:18–28 → read-model.js:7–8 → routes.js:17–18` 提供面板，`717-panel-progress` 可读运行和失败态；UI 角标／展开有归属。**FAIL F3**，无限自动重试的 M1 段未覆盖流式校验错误。 |
| 718／GM-078／12 | 乙，待 @B06-M2 | `panel.js:18–28` 将 completed 移出 running，`repository.js:121–125` 供持久历史，`718-completed-history` 断言两种历史重启分界。可展开及显示归 M2。PASS。 |
| 719／GM-088／13 | 乙，已实现 | `library/removal.js:20–21`、`download/repository.js:105–111` 正确；抓取 `engine.js:233` 是异常重扫结算，真实终止在 :243。CSV 三文件 4 例绿；在飞失败复活与流式迟到写盘实证见 §2。**FAIL F4**。 |
| 720／GM-089／14 | 乙，已实现 | `size-admission.js:13,17`、`service.js:102`、`repository.js:80`，`720-obtained-size-admission` 三例覆盖缓冲的阈值边界及重试；流式同样使用尺寸判定但拒绝卡住。**FAIL F3**。 |
| 721／GM-141／15 | 乙，已实现 | `service.js:64–67,85–87 → admission.js:38` 查真实目标文件；`721-real-original-skip` 比较盘上文件与仅有库记录两态。PASS。 |
| 722／GM-163／16 | 甲，已实现 | `service.js:64–95` 对本地既有内容不自动修复，`runner.js:50–54` 只恢复未结束任务，`722-no-automatic-corruption-handling` 覆盖原有损坏不触发新任务且无该人工维护入口。PASS。 |
| 723／GM-201／17 | 乙，已实现 | `service.js:170–175 → repository.js:55–71` 查同一画师／作品／页的有效任务。普通卡片重复点击与异步解析后入队均经同一同步查建段。`723-single-valid-task`、`723-duplicate-request-route` 验证不增第二任务。PASS。 |
| 724／GM-202／18 | 甲+保留，待 @B06-M2 | `panel.js:18 → read-model.js:7 → routes.js:17` 单一进度面供给；`724-single-progress-panel` 断言现有一个任务状态投影。复用原视觉控件与交互归 M2。PASS。 |
| 725／GM-206／19 | 甲+乙，已实现 | `routes.js:4–25` 无“立即重试”，`runner.js:38` 是自动重试执行点；`725-auto-retry-only` 通过。**FAIL F3**，流式尺寸错误无法进入该重试链。 |
| 726／GM-207／20 | 乙，已实现 | `writer.js:18–25,76`、`library/repository.js:70`、`library/scanner.js:52`、迁移 022 保存内容摘要；`service.js:88–93` 需请求先具备此事实。`726-shared-content-status` 三例从直接调用注入内容键：生产 `card-resolver.js:27–37,57–64` 丢弃适配器的 `contentKey`，探针输出 `726_CONTENT_KEY=undefined`。**FAIL F6**。 |
| 727／GM-235／21 | 甲+保留，已实现 | 下载路由全集 `routes.js:4–25` 与瀑布流动作面扫描无单图忽略；`waterfall/filter.js:21,35,55` 仍承担既有下载筛选、DPY 范围。`727-no-single-image-ignore` 实跑保留这些入口。PASS，逐卡事实错误归 736。 |
| 728／GM-279／22 | 乙，已实现 | `repository.js:55–71` 加迁移 023 持久化队列内容键，`728-queue-dedupe` 用直接注入的键覆盖跨作品去重与新任务追加。**FAIL F6**，生产卡片没有内容键，相同已知内容的跨作品活动任务不能由该分支消重。 |
| 729／GM-280／23 | 乙，已实现 | `runner.js:50–54`、`repository.js:113–120` 只恢复未完成行。`729-restart-keeps-success` 验证已成功文件保留且不重取。PASS；`main.js:377` 错锚，实际为唯一 `download.start()`（现 :359）。 |
| 730／GM-281／24 | 甲+乙，已实现 | `writer.js:18–25,30–35` 整体写或新临时文件；`repository.js:51–53` 只取 pending，`transfer.js:24–29,41` 无续传 Range。`730-restart-from-scratch` 实跑字节从头。PASS。 |
| 731／GM-282／25 | 乙，已实现 | `repository.js:80–93` 保留失败任务，`runner.js:38–42` 定时恢复，`731-wait-network-recovery` 模拟断网后恢复并完成。PASS。 |
| 732／GM-284／26 | 乙，待 @B06-M2 | `service.js:154–182,206`、`runner.js:18–24` 在任务行回执后后台处理，`732-background-progress` 读取运行状态。用户端状态进度常驻可查归 M2。PASS。 |
| 733／GM-285／27 | 甲+乙，待 @B06-M2 | `panel.js:18–28` 将失败／在办与当次成功分开，`repository.js:121–125 → read-model.js:10` 保留管理历史，`733-panel-history-visible` 验证面板／管理历史均可读且原图保留。展开界面归 M2。PASS。 |
| 734／GM-286／28 | 乙，已实现 | `repository.js:51–53 → runner.js:18–24,38–42` 按 id 取 pending，重用原任务行。`734-queue-order-infinite-retry` 两例绿。**FAIL F3**，后台槽位会被校验失败后无法结清的流式任务占住。 |
| 735／GM-287／29 | 甲+乙，已实现 | `service.js:85–95 → admission.js:38` 可在准入时跳过，`735-skip-without-copy` 两单测断言留原盘且无副本。**FAIL F6**，其中跨路径的相同内容跳过目前只对夹具送键成立。 |
| 736／GM-299／30 | 乙，待 @B06-M2 | `waterfall/repository.js:58–67,105,116` 与 `library/download-state.js:5–9` 逐卡投影；`736-per-card-status`、`736-download-state`、`736-danbooru-prefix-match` 实跑。**FAIL F2**，两个同号跨站独立作品会共享错误事实；前端显示仍归 M2。 |
| 737／GM-316／31 | 甲+乙，已实现 | `routes.js:4–25` 无暂停或取消，`runner.js:38–42,50–54` 重试／恢复，`service.js:85` 跳过本地目标；`737-no-pause-resume-retry` 覆盖已存在、重启与失败状态。**FAIL F3**，流式校验错误的重试段缺失。 |
| 738／GM-317／32 | 甲+乙，待 @B06-M2 | `library/presence.js:23` 更新 present，`service.js:111–118,154,186` 写 owned/present 与新增任务历史；`738-deleted-redownload` 两例覆盖恢复与不自动补回，588 端点按 §2 已交付。**FAIL F2**，错把另一站文件归至该卡可造成错误当前状态及重下目标。M2 仍接用户点击、状态更新节奏，CSV “HTTP 入口归 M2”需改。 |
| 739／GM-318／33 | 甲+乙，待 @B06-M2 | `repository.js:113–120 → panel.js:18–28, read-model.js:10` 同时给运行期历史和持久历史，`739-session-history` 验证重启前后。`main.js:377` 错锚，实际为 `download.start()`（现 :359）。可展开面板与跨批备份由相应消费端接续，M1 段 PASS。 |
| 1030／G02／34 | 甲+乙，已实现 | `naming.js:3–9,25–43,48–57` 给站点依据与 [选择]，`admission.js:28–36 → service.js:123–151,168` 共用命名入口；`1030-site-naming` 与 `708-platform-identity` 分站验证 4 例。PASS；F2 是识别域丢站点，命名落盘本身成立。 |
| 1031／G03／35 | 甲+乙，已实现 | `runner.js:38–42 → repository.js:87–93` 重试，`service.js:154–173` 重复目标跳过，路由无暂停。`1031-infinite-retry-no-pause` 实跑。**FAIL F3**，流式失败可永远停在 running 且不重试。 |
| 1066／DL-01／36 | 甲+乙，已实现 | `source-selection.js:33–54 → service.js:166–177 → transfer.js:22–38 → http-get.js:103–158 → writer.js:30–94`，`size-admission.js:17`。CSV 两文件共 10 例绿，P／Y 生产形态另见 §2。**FAIL F3**，临时失败换正式源、小版缺尺寸被选及流式校验错误挂起。 |
| 1070／RUN-04／37 | 甲+乙，已实现 | `repository.js:113–120 → runner.js:50–54` 恢复，路由 `:4–25` 无暂停，`1070-unfinished-resume` 实测恢复 running／failed 并保留完成。**FAIL F3**，持续重试的流式例外未具备。 |

账面原状 **27 已实现／9 待依赖**。九行依赖点均为同批下一里程碑 `@B06-M2`，人工 CSV 里程碑指针与 §6.1 的 `fill.json.depends[]` 批次结构字段用途有别。M1 段判 FAIL 的 708、717、736、738 要在 M1 修复，M2 仍承接各行尚缺的 UI 段。739 引用备份的 Q246，相关交付按 B07 排期。未在本轮更改 CSV 或回填。



## 4. 模块结构全量核对

### 4.1 接口与依赖方向

查阅当前快照及实际 import 和返回面。主链为 `main → wiring/download-domain → download/domain → service／transfer／card-resolver／redownload`，路由经 `http/routes.js:115` 调用域返回面。外部依赖落在已有导出与注入方法，包括 `library/naming.js` 的 `toFolderName/rel`、`library/content-key.js` 的摘要入口、`platform/http-get.js` 的 `httpGet/httpStream`、平台客户端的 `origin/fetchPosts/fetchIllustPages`、瀑布流的 `cardsOf` 与库域的 `listFiles/upsertFile/root`。反向路径 `library/routes.js:61` 与 `library/removal.js:20–21` 走组合根注入的行为，未直接反查下载仓储；`waterfall/repository.js:12` 消费库域导出的状态函数；`crawl/engine.js` 经 scheduler 与 repository 导出落状态。M1 生产 import 图未见向被依赖模块私有路径取值或环形 import。组合根把整个 service 及仓储透给域装配返回面，接口暴露问题记 F5。

### 4.2 逐模块共灭与生产调用方

| 模块及导出／返回面 | 生产调用方与移去该问题后的结果 |
|---|---|
| 下载 `admission.js:15` | `service.js:172`。移去下载准入，显式动作、格式、命名、本地完整检查的建任务决策一起失效。公开 HTTP 接收已解析数据的旁路另见 F1。 |
| `card-resolver.js:10` | `domain.js:38`。移去卡片身份到站点下载候选解析，返回的画师／平台号／版本事实共同失效；来源失败边界属 F3，内容证据缺失属 F6。 |
| `domain.js:13` | `wiring/download-domain.js:15`。移去生产装配，默认服务与重下入口的组装结果同时失效，单独规则都仍可由工厂测试。 |
| `headers.js:5` | `wiring/download-domain.js:23` 注入，经 `domain.js:46` 到 `transfer.js:20`。移去正式图片的取件头，唯一工厂输出失效。与预览的同一政策重复另见 F5。 |
| `naming.js:12,25,36,48` | service、admission 消费文件命名，headers 消费 URL 源识别。命名输出共灭；移去文件命名后凭 URL 判 P 取件头仍可用，故平台源识别有独立消费者与变化原因，记 F5。 |
| `panel.js:18` | `read-model.js:8`。移去下载面板的任务投影，running 与当次 history 的输出一起失效。 |
| `read-model.js:5` | `service.js:61,206–207` 转给两条 GET。移去下载记录查询，两条查询输出一同失效；运行态投影与归档查询是同一表的对外读取，两者不执行任务。 |
| `redownload.js:4` | `domain.js:59`，生产调用来自 `library/routes.js:61`。移去缺失文件主动重下，路径转卡后发起同一请求的输出全部失效。 |
| `repository.js:6` | `service.js:60` 构造，经 runner、读模型、service 准入／终止消费。移去下载任务持久化，认领、重试、完成、恢复、去重、读取接口均失效；职责围绕同一任务行。 |
| `routes.js:4` | `http/routes.js:115`。移去下载 HTTP 协议绑定，三个路由定义一起失效，下载域功能本身可直接调用。 |
| `runner.js:2` | `service.js:98`。移去下载队列执行，start/stop/wake/activeCount 一起无意义；槽位与启动位均是该工厂实例私有。 |
| `service.js:48,196–207` | 装配 `domain.js:34`；POST、两条 GET、组合根启动与移除、重下均有调用。移去请求受理和执行，现有任务的面板与历史仍可独立供 GET；移去读取，POST、start、abort 及重下仍成立。**F5，E8 未完全闭合。** |
| `size-admission.js:13,17` | `domain.js:49,51` 注入流式与缓冲。移去实得图片尺寸准入，两种输入形态共同失效，同用内部 assertDimensions。 |
| `source-selection.js:4,33` | `service.js:158` 选版；常量只在本模块判断，测试读取。移去现成版本选择，阈值及选版结果一起失效。扩展名计算重复归 F5。 |
| `transfer.js:9` | `domain.js:45`，经 `service.js:101`、`runner.js:29` 取件。移去原图传输，两个分支一起失效；流式内部抢先提交的缺陷归 F4。 |
| `writer.js:18,30` | `service.js:106`、`domain.js:48` 调用。移去原始字节落盘，缓冲写与分块文件输出共同失效；两条路径的目标目录守卫共用。 |
| `wiring/download-domain.js:6` | `main.js:194`。移去下载组合根接线，供主进程的下载域对象全部失效。 |
| 库域 `download-state.js:3,5` | `waterfall/repository.js:116` 消费状态函数；移去本地下载三态推导，状态函数与表面常量随之失效，常量实际无调用，见 F5。 |

跨域承载点随其已存在的职责审读。`library/removal.js:7–41` 的行为及清理数量随画师移除一起失效，`library/routes.js:15,26,54–72` 两个导出仍是库域服务及其 HTTP 装配，重下本体经下载域注入。`waterfall/repository.js:62–116` 新增输出随卡片文件事实读取一起失效，消费方为瀑布流领域、下载生产装配与状态投影。`crawl/engine.js:9,259` 的 executeTask/runTasks/enqueueRescan/abortForArtist 都是任务步进、调度排空与执行终止，移走抓取执行，这些接口同时失效。调用来自 `wiring/crawl-engine.js`、启动与任务触发接线。平台 `http-get.js:103` 的流式输出与原有缓冲出口都随网络取件一起失效；Y/D 适配器新增出料随各自站点响应映射失效，由抓取与下载等消费者共用，未在下载域解析第二份原始响应。组合根 `main.js` 的 M1 变动只关联进程的下载装配、启动及域间回调。

### 4.3 组合与状态

- 候选下载目录及本轮相关 server 文件扫描 `rg -n '\bextends\b' …` 零命中。工厂、参数注入、调用回调承载复用。
- 新生成快照只识别 `src/web/misc-search/artist-focus.js:4` 的登记。下载模块的活动数／启动位在 `runner.js:13–14` 的工厂闭包，写方为 pump/run/start/stop，读方为 pump 与 activeCount。流式累计、摘要、提交位在 `writer.js:36–38` 的单文件 sink 闭包，唯一外部操作者是 transfer；panel 与 source-selection 的模块级 Set 查得只有 `.has`。
- **F5 状态纪律未通过。** `main.js:183` 新设模块级 `let download = null`，唯一赋值在 :194，读者是 :190 捕获的两条库域回调、:345 路由依赖和 :359 启动。该持有者未登记，快照中 `main.js` 的 `stateHolders` 为空。只赋值一次的实际读写可以直接核对，闭包依赖的模块级可变绑定仍存在。平台 `http-get.js:24` 的既有代理缓存及 `agentFor` 读写见观察，流式下载的生产调用当前未传 egress。



## 5. 阻断清单与复验点

| 编号 | 未闭合的问题 | 复验条件 |
|---|---|---|
| F1 | **708／E1。** 公开 POST 能跳过生产查卡、平台身份与显式动作的准入边界。`routes.js:10 → service.js:186–193`。真实环回 HTTP 探针返回 `708_HTTP={"status":200,"created":true,"workId":123456}`。 | HTTP 单卡请求用服务端解析事实，直接提交已解析单位不能产生任务；保留原有 P 页和 Y 平台号正例。 |
| F2 | **736／738，E3。** `waterfall/repository.js:58–67,105` 在归一 D 文件名时丢站点身份，D/Y 同号反例把两张卡标为已下载。 | 同画师同 PID 的独立站点作品各按真实文件归属，缺失路径重下能定位唯一正确卡。保留 D 与 P 正例。 |
| F3 | **1066／B-01 及流式重试关联行。** 有限原版触发选版后，缺小版体积误选；临时失败改正式源；尺寸验证拒绝后清理挂起。另用正确宽高 PNG 截去半份数据且无 Content-Length，真实 `assertOriginalFileAdmission` 只读元信息，`transfer.js:33–35` 仍提交。探针输出 `1066_TRUNCATED={"saved":2991,"total":5982,"decoded":false}`。 | 未证小版体积走原图安全流式；P 暂失等待同正式源，确认下架按有效源顺序；校验拒绝会清除临时文件、释放执行槽并重试。没有字节声明的截断图也不得结为完整。存量 P 真实取件与 Y 选版改扩展名正例继续过。 |
| F4 | **719／B-02。** 正常收尾守卫存在，失败写点和重扫结算仍能复活已终止任务；实跑重扫输出 `719_RESCAN_CALLS=2 TASKS=["failed_terminal","done"]`。流式下载已终止后仍有正式文件。 | 常规抓取及重扫在飞任务的成功／失败后均不得重排或完成，已终止的流式取件不得提交文件。保留其他画师与原已完成任务。 |
| F5 | **结构与规则权威。** `service.js:60–61,196–207` 执行与读模型不共灭；`download/naming.js:12–22` 源识别用于取件头，输出有独立变化原因；`main.js:183–194` 未登记的候选可变绑定；`library/download-state.js:3` 导出无调用。取件头在 `download/headers.js:5–8` 和 `preview/hd.js:174` 重复；URL 扩展名在 `download/naming.js:48–57` 和 `source-selection.js:8–16` 两套计算。 | 独立读写职责在装配边界会合，生产只暴露实际需要的契约；消除未登记状态及无调用导出；各消费者共用相同原图取件头和扩展名事实。 |
| F6 | **726 及已验证同图复用行。** `yandere.js:63`、`danbooru.js:37` 已供原版内容键，`card-resolver.js:27–37,57–64` 未传给 `service.js:147`；真实 service＋resolver、本地同画师 D 文件与等值 Y 内容键反例得到 `726_CARD_TASK={"created":true,"contentKey":null,"tasks":1}`。 | 由站点出料经正式卡片入口验证同内容共享与避免重复入队，严格限定实际选定版本及适用的画师范围。已选不同版本不得借用原版摘要。 |

探针命令 `node --test --test-timeout=3500 D:/tmp/b06sr1/behavior.mjs` 输出 11 项、0 运行错误。探针使用临时库和本地夹具，输出的是当前行为，探针运行成功表示反例取数成功。详情见 `D:/tmp/b06sr1/behavior.txt`。

## 6. 观察

1. 三处账目错锚已实读确认。719 CSV L13 的 `crawl/engine.js:233` 是重扫失败结算，终止入口是 `:243`。729／739 CSV L23／L33 的 `main.js:377` 是 `.then(() => crawlWiring.pump())`，下载恢复入口是唯一字面 `download.start()`（当前 :359）。主控修共享文件锚点时用该字面。若整改移动失效写点，719 用整改后行号。
2. CSV 已列的 45 个用例文件均实跑。当前行 719 可加 `719-crawl-abort-inflight.test.js`；1066 可加 `1066-headers.test.js`、`1066-stream-no-content-length.test.js`、`1066-card-version-selection.test.js`、`1066-pixiv-unknown-size.test.js`。738 说明应把既有 588 HTTP 接线纳入已交付证据，M2 保留点击和状态刷新。716 的 “B→A” 是原件裁决溯源；1030 的三个站点命名来源仍可核于冻结原件 :2357、:6355–6356、:6368–6369 与 `tests/unit/library/naming.test.js:75–76` 的库样本。
3. `contract-fix-c/d/e.json` 各为 283／284／286 个模块，三份的 `seqNeed=30` 都是默认序列。本轮以显式 36 seq 生成的快照作审核索引。对照一审 r4 明列 13 件候选的大小和哈希前 16 位全部一致，含 8 个源码、2 个用例及 3 个证据文件。
4. `main.js` 仅余 12 B；下一轮接线需守 20 KB。`http-get.js:24` 的既有 `proxyAgents` Map 由 `agentFor` 读写，见 `ledger/legacy-audit.md:110`。现行 B06 流式生产边未传 egress。既有问题在本次 B06 候选的新增状态 F5 之外登记。
5. `service.js:176` 会记录小版 `lossy`，创建任务回执含真实任务行。M2 面板承接时需核实用户能读到可能有损说明。739 的备份消费引用为 779／GM-246（`ledger/BATCH_PLAN.csv:780`，B07）。
6. 既有接线余量中，`wiring/download-domain.js:13,22` 的并发参数目前由测试夹具显式供给，生产走 service 默认值。修订公开面时一并区分生产契约与测试控制。流式大小验证的 CLI 探针使用了拒绝后 100 ms 的稳定延迟，使关闭先于失败清理，以复现已关闭事件边界。



## 7. 五项最高要求

1. **功能完整 FAIL。** 36 行逐条复核，19 行 M1 段成立，17 行受 F1–F4 或 F6 影响。全量、定向与关联回归均为 0 fail，独立反例见 §2、§5。9 行 M2 指针中，708／717／736／738 的 M1 段仍需先补。
2. **模块化 FAIL。** 工厂组合和已查的导入方向成立，`extends` 零命中，`CODE_COUNT=0`。F5 所列 service 导出职责不共灭，组合根有未登记可变绑定。明细见 §4。
3. **禁止补丁套补丁 FAIL。** 588 已并入唯一的请求准入和真实任务回执；平台取件继续使用 `platform/http-get.js`；E2 区分本地与平台 ID 正确。仍存在公开请求跳过查卡的数据旁路（F1）、流式提前提交越过 runner 终止守卫（F4）、P 取件头与 URL 扩展名重复（F5）。E3 的前缀修法把跨站事实降成裸 PID，见 F2。
4. **禁止给不存在的东西加判定、校验 FAIL。** `download-state.js:3` 的 `DOWNLOAD_STATES` 全仓只有定义命中；`service.js:190–192` 为已解析数据保留兼容分支，真实生产调用只有 HTTP 和按卡片身份重下，其用法与分支注释不符。大小未知与临时故障的判断需按 F3 的真实边界纠正。
5. **必须留下良好的修改空间 FAIL。** 同一 P Referer 规则与 URL 扩展名解析在两个位置分别修改。正常结束、失败重试与重扫终止并未共用一致的终态守卫，现行守卫无法覆盖 F4 的三条反例。见 §2、§5。

## 8. 结论与收口动作

**本轮全量二审 FAIL，尚未具备 B06 M1 技术出口条件。** 末行以 36 个 seq 为分母，F1–F6 是按根因归并的阻断组，其中 F5 为全候选结构闸。现行测试 gate 已绿。主控可据 §5 下发整改，随后以同一候选重跑 gate 和审核链。收口时由主控修正 §6 的锚点、按义务段回填 `fill.json`，并登记 M2 承接 708、717、718、724、732、733、736、738、739 九行的剩余 UI 段。588 补承接证据至归属 B03。G 勾选表终态随全工程统一判定。

B06_M1_BUILD_REVIEW_SECOND: PASS 19 / FAIL 17
