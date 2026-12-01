# 二审（第五轮）：B12 M3

**第七轮全量终局闸 · FAIL**。本轮独立复核 seq 946（PF-118）和 seq 832（PF-004）的 R-06／R-07／R-08 义务。报告首行沿用派单原文。派单的正文写入路径已经有第五轮历史报告，本轮采用 `MUTATE=artifacts/B12/review/m3-second-r7.md` 登记的路径。

候选为工作区未提交状态，HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`。原件对应 `ledger/BATCH_PLAN.csv:833`、`ledger/BATCH_PLAN.csv:947`，裁决见 `artifacts/B12/rulings.md:99`、`:128`、`:164`。本轮按派单要求覆盖全部两条 seq。

## 独立门禁

| 命令 | 实际结果 |
| --- | --- |
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | exit 0，206 tests，206 pass，0 fail，0 skip |
| `node --test --test-concurrency=1` | exit 0，2442 tests，2441 pass，0 fail，1 skip |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，162 行，153 已实现／3 待依赖／6 未实现 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1821` |
| `node tools/export-contract.mjs --seqs 946,832 --out D:/tmp/b12-m3-second-r7-contract.json` | `SNAPSHOT modules=445 seq=252/2 missing=0 state=20` |
| `Get-ChildItem src,tests -Recurse -File`，按钩子所列代码后缀统计大于 20000 B 的文件 | `CODE_COUNT=0`，最大 19912 B |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件，536 G，572 nonG |

## 独立回放

从仓库根目录运行 `node --unhandled-rejections=strict D:/tmp/b12-r7-independent.mjs`。探针使用实际 `createPortPool`、实际 P／Y／D 适配器、`httpGet`、`createStartupArtistRenameWiring`、迁移后的临时 SQLite 和盘上文件。工厂装配时没有请求。三只独立本机 HTTP 回放代理记录实际使用的逻辑出口。回放进程仅把 Undici 的代理插座映射到临时回环地址，避免占用现有 7911–7918 监听。实际重定向、正文读取、池授予、状态写入和改名由候选执行。下文摘录该命令实际输出，场景字母与输出标签一致。

## 阻断项


### F-01 · 端点身份丢失（946、832）

`src/server/platform/http-get.js:229–232` 只比较 origin 和 pathname。对 Y／D，查询参数携带画师名，对 Y 分类携带作品 ID 和分类开关。这样的重定向会被 `src/server/identity/artist-existence.js:37–55,95–109`、`src/server/platform/adapters/yandere.js:68–76` 接纳。P 的 `full=1` 同样没有受到保护（`src/server/platform/adapters/pixiv.js:105–125`）。

运行独立回放命令，实际输出 D2／D3／K。

- D2 的三个口均将 `/artist.json?name=BoundY` 重定向到 `/artist.json?name=DifferentArtist`。后者回 `[]`，同站对照正常。程序报告 `artist_absent`，真实库 Y/201 写为 `unavailable_confirmed`。
- D3 从 `/ajax/user/88?full=1` 跳到 `/ajax/user/88?mode=other`，后者给出同 UID 的 `MisleadingName`。程序完成一次改名并广播该错误名字。
- K 从含 `api_version=2&include_tags=1` 的 201 分类请求跳到 `/post.json?tags=id%3A999`，程序采信 999 的画师名，把目录从 `Old` 改为 `WrongWorkArtist`。

### F-02 · 对照在第一个不可用选择处停住（946）

`src/server/wiring/startup-artist-rename.js:17–32` 对 P 画师只取首项账号，同名 Y／D 对照也能被选中。`src/server/identity/artist-existence.js:60–63,85–87` 对 Y／D 没有排除目标查找键，且一个对照失败后没有遍历后续候选。目标和同名对照走 `src/server/wiring/artist-existence-control.js:30–35` 的同一缓存，无法提供独立的存在证据。

运行独立回放命令，实际输出 B2／B3。

- B2 中另一个画师绑定了 88 和 99 两个 P UID，目标是 88。程序只看对照画师的首个账号，因同 UID 判不可用后丢弃其 99 账号。轨迹只有 `/ajax/illust/101`、`/ajax/user/88?full=1`，结果 `artist_uncertain`，P/101 仍为 `available`。
- B3 中第一个异 ID 画师与目标都叫 `BoundY`，第二个异 ID 画师 `ControlY` 可用。目标三口查询结束后，程序没有发出 `ControlY` 查询。结果 `artist_uncertain`，Y/201 保持 `available`。
- 正例 B 中，两位目标共用一个独立 P 对照，99 在口 7916 只请求一次，两条正确信号均落库。故障属于对照选择和继续遍历，去重本身通过了该正例。

### F-03 · 前一来源的不确定阻断其他来源判定（946）

`src/server/wiring/artist-rename.js:123–135` 一遇到非 `present` 即结束整个画师过程。这样既挡住改名，也跳过了后续来源的独立存在性判定和缺失联动。

运行独立回放命令，实际输出 I。真实 P 适配器收到 403 challenge，Y 的作品分类已取到 `BoundY`，有独立 Y 对照。请求轨迹止于 `/post.json?api_version=2&tags=id%3A201&include_tags=1&limit=20`，`/artist.json` 请求为 0，P/101、Y/201 均为 `available`。保留原目录正确。R-07 跨来源分别过闸的义务在 P 后中断。

### F-04 · 已有 Y 归属的作品在缺少 P 来源行时漏写状态（946）

归属仓储 `src/server/attribution/repository.js:32–33,72–75` 返回主作者对应的 `pid` 和 `yid`。组合根在 `src/server/wiring/startup-artist-rename.js:54–59` 只保留 `pid`，而 `src/server/platform/works/artist-unavailable.js:11–17,23–29` 要求同一 work 存在 P 来源行才能选中 Y。真实准入允许为 Y 独立建立作品与来源（`src/server/platform/works/admission.js:181–218`），归属侧可独立记录 `yid`。

运行独立回放命令，实际输出 E2。隔离库里主作者归属行含 `yid=201`，画师绑定名 `BoundY`，Y/201 正式来源在册且带本地原图。三个口确认缺失，对照 `ControlY` 正常，程序记录 `artist_absent`，Y/201 仍为 `available`。E 对照组只增加已入库的 P 来源关联，Y/201 即写为 `unavailable_confirmed`，其他画师来源及本地字节均保留。

### F-05 · 登录受限信号被专属正文盖过（946）

`src/server/platform/failure.js:44–52` 会把既有登录限制头分类为 `requires_login`。`src/server/platform/adapters/pixiv.js:50–60,105–125` 仍将同一响应的 404 正文交给存在性判定，允许返回 `user_missing`。备用口 `src/server/identity/artist-existence.js:13–30` 直接进入同一判定。`src/server/platform/pixiv-user-verdict.js:9–10,18–24` 无登录限制优先级，R-05／R-06 的受限即中止条件绕过。

运行独立回放命令，实际输出 J。带 `X-Requires-Login: 1` 的 404 响应同时携带画师缺失正文。程序查完三口和对照，返回 `artist_absent`，P/101 被写成 `unavailable_confirmed`。

### F-06 · 反查公开契约保留死字段和重复名称（946、832）

`src/server/identity/work-artist.js:6–7,44–48,58–64,75–90` 把请求的 `source`、`workId` 按原值返回，D／Y 还返回固定空 `accountUid`。唯一生产消费方 `src/server/identity/artist-rename-service.js:12–27` 只读 `ok`、`reason`、名称、UID 和严格观测，始终使用自身请求参数识别来源。它仍把成功 P 观测的同一个名字同时放入 `names[0].name` 与 `observation.name`。下游 `src/server/wiring/artist-rename.js:38–46,72–76` 对两条值均有消费。此外 `src/server/platform/adapters/danbooru.js:49–60` 的单作品 `work.sourcePid` 在唯一生产消费方 `src/server/identity/work-artist.js:69–83` 未读取。

运行独立回放命令，实际输出 H 为 `keys=["ok","source","workId","accountUid","name"]`。运行 `rg -n 'work-artist\.js|fetchPost\(' src`，实际定位到 `identity/artist-rename-service.js:5` 导入、`identity/work-artist.js:70` 调用及 `platform/adapters/danbooru.js:49` 定义。运行 `rg -n 'resolved\??\.(source|workId|accountUid)|observation\??\.name' src/server/identity/artist-rename-service.js src/server/wiring/artist-rename.js`，输出 `artist-rename-service.js:20` 读取 UID、`artist-rename.js:76` 读取观测名，`resolved.source/workId` 无命中。归属快照和零读者校验的全局属性计数未覆盖这个对象级契约。


## 逐项验收

| 范围 | 二审结论 | 可运行证据 |
| --- | --- | --- |
| R-07 1–2．先看传输，P 专属信号、精确 UID 与同一响应名 | **FAIL**，F-01、F-05。网络和常规风控反例通过 | `946-artist-existence.test.mjs` 的网络失败、通用 404、精确 UID、站点风控用例。独立回放 C 的半读和 D 的站外跳转均无改名或置位，A 采用严格响应的 `StrictNew` |
| R-07 3．Y 分类、多名跳过，D 名称精确 | **FAIL**，F-01 的 K 接受错误作品分类。通常路径通过 | C 中 Y 201 两名、202 半读均保留原目录，H 中 D 用 `search[name]=NewD`。 `946-r17-closures.test.mjs` 核了 D 多名与 Y／D 近似匹配 |
| R-07 4–5．按来源独立过闸、任何来源不可判则保留原名、YWiki 同样过闸 | **FAIL**，F-03。跨来源均 present 时可用，判名不会跳过闸 | Q 同一目录三站全部发起核对，YWiki 已是身份现名但磁盘为 Old，仍改至 `WikiName`。定向 `946-r13-source-gate.test.mjs`、`946-r14-gate-control.test.mjs` 覆盖同站冲突、YWiki 受闸和缺闸路径 |
| R-07 6．同站独立对照 | **FAIL**，F-02 | 独立回放 B／B2／B3。M 无对照，仅有作品分类请求，后续存在性零请求并保持 `artist_uncertain` |
| R-07 7–8．原口加四备用、失败收口、实际出口去重 | 这些分项通过 | P 的八口中目标只用 7911–7915。A 两件 P 作品与存在性闸共用观测，7916 和 7917 各取 88 一次。B 对照 99 一次。L 在反查后撤销端口资格，仅发出反查且 `artist_uncertain`。 `946-r11-port-unavailable.test.mjs` 覆盖拒绝的取槽 Promise |
| R-07 9．按已绑定来源状态置位并保留原图 | **FAIL**，F-01、F-04、F-05。常态已接唯一状态入口 | B、E 在真实库确认缺失并保留文件内容，E 的其他画师和 P 行均仍为 `available`。E2 复现漏写 |
| R-08 1–2．作品号反查与标准名快照 | **FAIL**，F-01 的 K。正常的三端点和唯一选名通过 | H 三站正确反查成功。Q 三站过闸并选择 YWiki，比较实际目录 |
| R-08 3–4．图库、文件、包根和身份同一失败边界，深层随迁、旧目录删除 | 这些分项通过 | F 旧图库和包根均不存在，深层文件保持内部原名，图库 `Old\one` 删除仅一次。G 注入旧根 EBUSY，逆向图片移动一次，原包和身份保留。O 真实 SQLite 拒绝身份写入，结果 `blocked_identity_write`，库路径仍为 `Old/one/101 p0 Old.jpg`，包字节为 `before`，无广播 |
| R-08 5–7．逐画师隔离、启动时序、SSE 重取 | 这些分项通过 | G 日志 `artist rename skipped: 1 EROOT test`，下一位仍改成 `RenamedNext`。N 实际运行 `src/server/main.js`，在本机回放的资格输入下得到 `assemble → observeExits → qualifyPixivPorts → run → startRound`。注入 run 拒绝后仍到 `startRound`。真实 SSE 发出 `panel-changed`，detail 含 kind、artistId、from、to。生产前端分发函数触发回环 HTTP GET `/api/artist-panel`，实际返回新名 |
| 结构 | **FAIL**，F-06 | 按实际调用边检查适配器→传输、身份编排→适配器公开面及组合根→端口和库域。范围内无新增继承与未登记模块级状态，`UndoFailure extends Error` 在 HEAD 已存在，代码体积通过 |

R-06 的作品级永久缺失确认与成功恢复已登记为 `artifacts/B12/debt.md:15` 的 B12-DEBT-10。本轮针对 R-07 的画师确认和 R-08 的改名运行，未给 B12-DEBT-10 结项。运行 `rg -n 'source_confirmed_deleted|markRecovered|confirmSourceDeletion' src/server`，实际生产置位调用为 `artist-unavailable.js:29` 的 `artist_confirmed_absent`，作品级观测名和恢复入口仍只出现在定义处。本轮按 R-06 核证据边界，包括 F-01、F-05。

候选指纹按 `src/`、`tests/`、`tools/` 内相对路径排序，以 `路径 + NUL + 单文件 SHA-256 + LF` 拼接后求 SHA-256。门禁启动后和独立取证结束后均为 1357 个文件，`af1b4d36794ae7141127fe591409a165d99154abc9365be45fbebe05767a9760`。独立探针文件 SHA-256 为 `d3effa0758814cbde0ee6cb3debc63eacfa20a59a8c6f0bbfcc89ee7a05e5d76`，stdout 留在 `D:/tmp/b12-r7-independent.out`。历史 r5 及四个受保护账档的前后哈希一致。

M3_SECOND_R7_END: closed=0/2 fail=6 warn=0
