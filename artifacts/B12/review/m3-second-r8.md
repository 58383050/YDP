# 二审（增量）：B12 M3 r8

范围为 `BATCH=B12`、`SEQ=946,832`。候选为未提交工作区，HEAD `797ed3bc5ea5181bf97aa646772b1262f803bd04`，Node `v24.21.0`。依据 `REVIEW.md` §4.2，复核六项既有根因及本轮改动的直接消费方。规则锚点为 PF-004、PF-118 和 `artifacts/B12/rulings.md:72-185` 的 R-05 至 R-08。

独立重算 `src/`、`tests/`、`tools/` 的 1358 个文件指纹。按斜杠分隔的相对路径排序，以 `路径 + NUL + 单文件 SHA-256 原始 32 字节 + LF` 拼接后取 SHA-256。全量串行复跑前后均得到 `23a74c423afd052ed3e1f7f580b92c3be0ded5d6ff8df727b19c289381947712`，与 r19 候选一致。

## 独立门禁

| 命令 | 实际输出 |
| --- | --- |
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" tests/unit/platform/egress-whitelist.test.js tests/unit/platform/port-pool-switch.test.js` | 退出 0，`tests 215 / pass 215 / fail 0 / skipped 0` |
| `node --test --test-concurrency=1` | 两轮均退出 0。复跑摘要 `tests 2451 / pass 2450 / fail 0 / cancelled 0 / skipped 1`，`duration_ms 378870.1158` |
| `node tools/verify-batch-plan.mjs` | 退出 0，`PASS V1–V7` |
| `node tools/verify-schedule.mjs` | 退出 0，`PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | 退出 0，`PASS BATCH-TABLE B12`，153 已实现／3 待依赖／6 未实现 |
| `node tools/verify-readers.mjs` | 退出 0，`PASS ZERO-READER keys=1807` |
| `Get-ChildItem src,tests,tools -Recurse -File`，按钩子代码后缀检查 `Length -gt 20000` | `CODE_COUNT=0`，最大 19912 B |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | 退出 0，`PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 nonG |
| `node --test tests/unit/b12/946-r19-closures.test.mjs tests/unit/b12/946-r15-control-candidates.test.mjs tests/unit/b12/946-composition-ports.test.mjs tests/integration/b12/946-startup-autorename.test.mjs tests/integration/platform/danbooru-fetch-post.test.mjs` | 退出 0，`tests 22 / pass 22 / fail 0 / skipped 0` |

## 独立回放

从仓库根目录运行 `node --unhandled-rejections=strict D:/tmp/b12-r7-independent.mjs`，退出 0，22 个场景全部跑完。探针 SHA-256 为 `d3effa0758814cbde0ee6cb3debc63eacfa20a59a8c6f0bbfcc89ee7a05e5d76`，使用环回 HTTP、临时 SQLite 与临时图库，经过实际适配器、出网和启动改名链。

## 六项复核

| 项 | 结论 | 实现与独立运行证据 |
| --- | --- | --- |
| F-01 端点身份（946、832） | PASS | `src/server/platform/http-get.js:98,110,232-241` 比较 origin、path 和六个身份参数。`src/server/platform/failure.js:45` 与 `src/server/identity/artist-existence.js:113-115` 拒绝该端点的替换响应。独立回放 D2 得 `[0,["artist_uncertain"]]`，P/301、Y/201 均 `available`。D3 得 `[0,["artist_uncertain"]]`、`events=[]`。K 得 `[0,["temporary"]]`、`events=[]`。另用环回 HTTP 直接请求真实 `httpGet`，P `/ajax/user/99?full=1`、Y `/artist.json?name=BoundY`、D `/artists.json?search[name]=NewD`、Y 分类 `/post.json?tags=id%3A201&api_version=2&include_tags=1` 均 `wrongEndpoint=false`，分别替换 `full`、`name`、`search[name]`、`tags` 后均 `true`。`tests/unit/b12/946-r19-closures.test.mjs:136-215` 三个场景同时验证来源行与原名保持。 |
| F-02 对照候选与账号（946） | PASS | `src/server/wiring/startup-artist-rename.js:17-35` 展开同站画师和 P 账号，`src/server/wiring/artist-rename-startup.js:26-38` 将数组传到 `src/server/identity/artist-existence.js:63-101`。B2 发出 `/ajax/user/99?full=1`，P/101 → `unavailable_confirmed`。B3 查询 `BoundY` 三次作为目标，随后查询 `ControlY`，Y/201 → `unavailable_confirmed`。直接调用 `confirmArtistAbsence` 验证全无合格候选时输出 `{"result":{"verdict":"uncertain","reason":"control_unavailable"},"requests":[]}`。首个合格对照不可判时轨迹为 `["target:7916","control:99","control:100"]`，第二个对照给 `present` 后结果为 `absent/confirmed`。 |
| F-03 逐来源过闸（946、832） | PASS | `src/server/wiring/artist-rename.js:25-55,130-154` 聚合各来源反查与判定，整体改名闸位于来源循环之后。I 收到 P 403，仍请求 Y 的分类、三个 `BoundY` 查询与 `ControlY`，输出 `{"result":[0,["artist_uncertain"]],…,"rows":[["P","101","available"],["Y","201","unavailable_confirmed"]]}`。`tests/unit/b12/946-r19-closures.test.mjs:260-286` 核实原名 `Old`。 |
| F-04 独立 Y 归属置位（946） | PASS | `src/server/wiring/startup-artist-rename.js:54-61` 传主作者归属行，`src/server/platform/works/artist-unavailable.js:39-58` 按 `yid` 直选来源，统一由 `availability.confirmSourceDeletion` 事务置位。E2 只有 Y/201 来源行，实际输出 `["Y","201","unavailable_confirmed"]`，原文件 `Old/yande.re 201 test.jpg` 仍登记 `present:1`。独立执行 `tests/unit/b12/946-r19-closures.test.mjs:288-313` 所在套件，同时验证另一画师 Y/202 仍为 `available`、两份本地文件的字节内容保持原值。 |
| F-05 登录受限优先（946） | PASS | `src/server/platform/pixiv-user-verdict.js:18-27` 先判登录受限，`src/server/identity/artist-existence.js:13-32` 在备用探针入口执行相同优先级。J 只请求作品反查与 `/ajax/user/88?full=1`，实际输出 `[0,["artist_uncertain"]]`、P/101 `available`。另向同一环回 404 服务调用备用探针和 `createPixivClient().fetchUser()`，分别得到 `{ "verdict":"uncertain", "reason":"requires_login" }` 和 `{ "ok":false, "outcome":"requires_login", "user":null }`。 |
| F-06b 反查死字段（946、832） | PASS | `src/server/identity/work-artist.js:6-7,29-61,63-78` 的返回面按 P、D/Y、失败分支分别核验。独立回放 H 的 D 反查键为 `["ok","name"]`；`tests/unit/b12/946-r19-closures.test.mjs:339-366` 验证 P、Y、失败及 D 适配器单作品契约。`src/server/platform/adapters/danbooru.js:49-57` 的 `fetchPost().work` 只提供 `artistTag`。`rg -n 'resolved\??\.(source|workId|accountUid)' src/server/identity src/server/wiring` 只命中 `src/server/identity/artist-rename-service.js:20` 读取 P 的 `accountUid`；`src/server/identity/work-artist.js:64-68` 只读 D 单作品的 `artistTag`。`src/server/wiring/artist-rename.js:28` 的 `work.sourcePid` 来自本地文件身份解析，是另一份契约。 |

## 直接消费方回归

| 直接消费方 | 核对路径与运行结果 |
| --- | --- |
| `artist-rename.js` | `src/server/wiring/artist-rename.js:25-55,130-171` 只读反查公开字段。H 实际改名 D→NewD、P→NewP、Y→NewY，Q 维持 YWiki 优先，I 保留原名并完成 Y 置位。F 与 O 分别跑过盘上事务成功与数据库写入失败回滚。 |
| `startup-artist-rename.js` | `src/server/wiring/startup-artist-rename.js:38-73` 装配同轮观测、获授端口和主作者归属。回放 A 复用同口观测，P 确认请求为 `[7911,7912,7913,7914,7915]`；N 在真实主入口得到 `assemble → observeExits → qualifyPixivPorts → run → startRound`，收到 `panel-changed` 且面板 GET 读到新名。N 打印的 `synthetic run rejection after commit` 是探针预设输入。 |
| `artist-unavailable.js` | `src/server/platform/works/artist-unavailable.js:35-58` 仍从归属选择对应来源，经状态入口落库。回放 B 的 P/101 与 P/102 均确认，E/E2 保留其他来源状态及盘上文件。 |
| `pixiv.js` | `src/server/platform/adapters/pixiv.js:31-69,105-128` 分别用 D3、H、J 复验错端点、可信 UID 和登录受限。 |
| `danbooru.js` | `src/server/platform/adapters/danbooru.js:49-57` → `src/server/identity/work-artist.js:63-71` 经 H 复验，`node --test tests/integration/platform/danbooru-fetch-post.test.mjs` 实际 `pass 1 / fail 0`。 |

核对本轮改动的生产调用关系后，传输端点身份、画师存在性、名字反查、启动编排与来源状态写入仍分别由各自入口承担。改动经公开函数与响应契约传递，未新增 `extends` 或模块级可变状态。`http-get.js:24` 的出口 Agent 缓存属于本轮既有代码。端点比较、候选可用性、来源选行与置位均各有单一实现。

## 观察

- W-01。`src/server/identity/artist-existence.js:17` 与 `src/server/platform/pixiv-user-verdict.js:20` 均先识别 `requiresLogin`，本轮实测一致，按派单与 `REVIEW.md` §2 挂观察。
- F-06a 为前轮分诊中的观察。r19 的 P 名称只由观测携带，D/Y 成功出面为 `{ ok, name }`，本轮记 W-01 一条。

增量二审 PASS。六项既有阻断均闭合，五个直接消费方的验证通过。

M3_SECOND_R8_END: closed=6/6 fail=0 warn=1
