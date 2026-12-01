# B12 M3 施工报告：画师名反查 + 启动自动改名 + 列表刷新

派单头已由 `node tools/check-dispatch.mjs D:/tmp/b12-m3-dispatch.md` 验证：`OK D:/tmp/b12-m3-dispatch.md (11 lines)`。

## §1 反查链（文件:行 + 三站端点实测）

### 1.1 作品号 → 当前画师名

- 统一入口：`src/server/identity/work-artist.js:17` 的 `resolveWorkArtist({ source, workId, clients, egress })`；只按本地图片名解析出的作品号查询，不按旧名搜索。
- P：`src/server/identity/work-artist.js:21-35` → `src/server/platform/adapters/pixiv.js:59-74` 的 `fetchIllust()`，端点 `/ajax/illust/<pid>`，取 `userId` / `userName` 为账号 UID 与当前名。
- Y：`src/server/identity/work-artist.js:58-80` → `src/server/platform/adapters/yandere.js:50-88` 的 `fetchPosts()`，端点 `/post.json?tags=id:<yid>`，从 `tags` 中的 `artist:<name>` 精确取当前画师标签（`src/server/identity/work-artist.js:9-15`）。
- D：`src/server/identity/work-artist.js:37-57` → `src/server/platform/adapters/danbooru.js:54-66` 的 `fetchPost()`，端点 `/posts/<did>.json`，取 `tag_string_artist`；生产客户端已挂接该方法，`tests/integration/platform/danbooru-fetch-post.test.mjs:7-33` 实测请求路径为 `/posts/888.json` 且解析出 `artist_a`。
- 作品号来自本地文件名：`src/server/wiring/artist-rename.js:6-16` 调 `parseFileIdentity()` 并以 `${source}:${sourcePid}` 去重，每画师最多取 3 个代表作品。
- 生产反查编排：`src/server/identity/artist-rename-service.js:8-26`；只依赖注入的 `clients`，不 import 适配器内部路径。

端点依据：`artifacts/B12/rulings.md:168-173` 明确三条作品号端点；`artifacts/B12/seq-946-live-probe-2026-11-30/report.md:46` 实测 Y `/post.json?tags=id:<id>`，R-06 `artifacts/B12/rulings.md:91,112` 实测 D `/posts/<id>.json`。

### 1.2 存在性三态（R-07）

- P：`src/server/identity/artist-existence.js:19-38` 只认 `/ajax/user/<uid>?full=1`，`body.userId` 与请求 UID 精确匹配才判 present；仅当 404 正文含 `User has left pixiv or the user ID does not exist.` 才判 absent；通用 404 / `error:true` / challenge / 断线一律 `uncertain`。
- Y：`src/server/identity/artist-existence.js:40-57` 用 `/artist.json?name=<name>`，要求数组内名字精确匹配；`200 []` 为本次查无；前缀近似（如 `$am` → `$ami`）不得取首条。
- D：`src/server/identity/artist-existence.js:40-57` 用 `/artists.json?search[name]=<name>`，同样精确匹配；`403` / `cf-mitigated: challenge` / 断线归 `uncertain`。
- 多口一致 + 对照查询：`src/server/identity/artist-existence.js:60-74` 的 `confirmArtistAbsence()`；任一口非结论或对照失败即 `uncertain`，保留原状态。
- 请求适配：`src/server/identity/artist-existence.js:78-99` 的 `createArtistExistenceProbe()`，经 `originOf` 注入真实平台 baseUrl，不猜域名。

依据：`artifacts/B12/rulings.md:128-162`（R-07 五个误判入口）；`artifacts/B12/artist-existence-probe-2026-11-30/report.md:9-21`（P/Y/D 端点、专属正文、近似名与站点降级实测）。

### 1.3 主页形态与真实 baseUrl

- 主页解析：`src/server/platform/profile.js:22-39` 保留通用 `/profile/<platform>/<uid>`，新增真实 P `/users/<uid>` 形态解析。
- baseUrl 注入：`src/server/config.js:33-34` 以 `R275_PLATFORM_BASE_URL` → `config.json.platformBaseUrl` → `https://www.pixiv.net` 为唯一来源；`src/server/main.js:376` 经 `services.identifyBaseUrl` 注入 `src/server/http/routes.js:148` 的 `createIdentifyRoutes()`；`src/server/identity/identify.js:47-53,120-127` 消费该 baseUrl。

## §2 启动作业与广播

- 后台非阻塞：`src/server/wiring/artist-rename-startup.js:35-38` 经默认 `setTimeout(..., 0)` 调 `job.run()`，在 `server.listen()` 回调内装配（`src/server/main.js:399-413`），不阻塞对外服务；作业级异常只记录，不终止服务。
- 端口池限速：`src/server/wiring/artist-rename-startup.js:19-31` 调现有 `pool.acquire({ kind: 'ajax', category: 'catalog', tier: 'background', batchCount: 0 })`，无新增可配置项。
- 标准名与改名：`src/server/wiring/artist-rename.js:43-56` 用 `resolveStandardName()` 按 YWiki > Y > D > P 取标准名（`src/server/identity/names.js:9-14`）；名称序来自既有 `identityRepo.nameSourceOrder()`，与目录名不同才调用 832 的 `library.renamer.renameArtistFolderOnce()`。
- 三处事务：复用 832 已收口链，不重改 `rename-undo.js` 操作日志模型；图库目录、一层子目录图片名、包根同名目录及 `.mpkg/.bin` 由同一事务搬迁。
- 逐画师隔离：`src/server/wiring/artist-rename.js:59-71` 循环内 try/catch，目标占用或网络失败只进 `skipped`，继续处理其他画师。
- 广播与列表刷新：`src/server/wiring/artist-rename.js:55` 调注入的 publish；`src/server/wiring/artist-rename-startup.js:5,33` 传 `PANEL_CHANGED`；`src/web/shell/stream-wiring.js:21` 已接 `GET /artist-panel` 重取。正打开的瀑布流不处理，按用户裁定手动刷新。

## §3 用例清单与红/绿

新增/修改用例全部 seq 前缀：

| 用例 | 覆盖 |
|---|---|
| `tests/unit/b12/946-work-artist-reverse.test.mjs` | P/Y/D 三站作品号反查、反查失败保留原名；D 改专用端点断言 |
| `tests/unit/b12/946-artist-existence.test.mjs` | 网络失败、P 通用 404、Y 近似名、站点降级、多口一致/Challenge |
| `tests/unit/b12/946-name-source-precedence.test.mjs` | YWiki > Y > D > P 标准名、空名字不改名 |
| `tests/integration/b12/946-startup-autorename.test.mjs` | 三处一起改、目标占用跳过、网络失败保留原名、广播 `panel-changed` |
| `tests/integration/b12/946-profile-homepage.test.mjs` | `/users/<uid>` 主页形态 + 真实注入 baseUrl |
| `tests/integration/platform/danbooru-fetch-post.test.mjs` | D `/posts/<did>.json` 端点实测 |
| `tests/unit/server/config.test.js` | 真实 baseUrl 默认值、env/文件覆盖 |

红→绿过程：先写 `946-*` 用例，再切换到新实现。红态用临时 HEAD 镜像（仅新用例，源码保持施工前状态）复现；各组末行如下（实际输出）：

```text
### 红态（HEAD 源码 + 本批新用例）

node --test --test-reporter=tap "tests/unit/b12/946-work-artist-reverse.test.mjs"  → # pass 0 / # fail 1
node --test --test-reporter=tap "tests/unit/b12/946-artist-existence.test.mjs"     → # pass 0 / # fail 1
node --test --test-reporter=tap "tests/unit/b12/946-name-source-precedence.test.mjs" → # pass 0 / # fail 1
node --test --test-reporter=tap "tests/integration/b12/946-startup-autorename.test.mjs" → # pass 0 / # fail 1
node --test --test-reporter=tap "tests/integration/b12/946-profile-homepage.test.mjs" → # pass 0 / # fail 1
node --test --test-reporter=tap "tests/integration/platform/danbooru-fetch-post.test.mjs" → # pass 0 / # fail 1
node --test --test-reporter=tap "tests/unit/server/config.test.js"                 → # pass 1 / # fail 3

### 绿态（当前实现）

node --test --test-reporter=tap "tests/unit/b12/946-work-artist-reverse.test.mjs" 2>&1 | Select-Object -Last 9
# tests 4 / # pass 4 / # fail 0 / # skipped 0

node --test --test-reporter=tap "tests/unit/b12/946-artist-existence.test.mjs" 2>&1 | Select-Object -Last 9
# tests 5 / # pass 5 / # fail 0 / # skipped 0

node --test --test-reporter=tap "tests/unit/b12/946-name-source-precedence.test.mjs" 2>&1 | Select-Object -Last 9
# tests 2 / # pass 2 / # fail 0 / # skipped 0

node --test --test-reporter=tap "tests/integration/b12/946-startup-autorename.test.mjs" 2>&1 | Select-Object -Last 9
# tests 3 / # pass 3 / # fail 0 / # skipped 0

node --test --test-reporter=tap "tests/integration/b12/946-profile-homepage.test.mjs" 2>&1 | Select-Object -Last 9
# tests 1 / # pass 1 / # fail 0 / # skipped 0

node --test --test-reporter=tap "tests/integration/platform/danbooru-fetch-post.test.mjs" 2>&1 | Select-Object -Last 9
# tests 1 / # pass 1 / # fail 0 / # skipped 0

node --test --test-reporter=tap "tests/unit/server/config.test.js" 2>&1 | Select-Object -Last 9
# tests 4 / # pass 4 / # fail 0 / # skipped 0
```

832 / 945 回归保持绿：`tests/unit/b12/832-*.test.mjs`、`tests/integration/b12/945-*.test.mjs` 均纳入下面 101/0 的 B12 全跑。

## §4 技术出口

```text
node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*"
1..101
# tests 101
# pass 101
# fail 0
# skipped 0

node --test --test-reporter=tap "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*" "tests/integration/platform/danbooru-fetch-post.test.mjs" "tests/unit/server/config.test.js"
1..106
# tests 106
# pass 106
# fail 0
# skipped 0

npm.cmd run build
✓ built in 16.59s
BUILD_EXIT=0

CODE_COUNT=0
PASS V1–V7
PASS SCHEDULE（55 项 / 1120 条 / 后发 19）
PASS BATCH-TABLE B12
PASS ZERO-READER keys=1848
SNAPSHOT modules=439 seq=252/2 missing=0 state=20 out=../../../tmp/b12-m3-contract.json
```

`git diff --stat`（工作树自带大量在途改动，报告按实际输出照录；新增未跟踪文件不在 tracked diff 统计内）：

```text
 95 files changed, 8392 insertions(+), 3270 deletions(-)
```

新增未跟踪文件：`src/server/identity/{artist-existence,artist-rename-service,work-artist}.js`、`src/server/wiring/{artist-rename,artist-rename-startup}.js`、`tests/unit/b12/946-*.test.mjs`、`tests/integration/b12/946-*.test.mjs`、`tests/integration/platform/danbooru-fetch-post.test.mjs`。

## §5 最高要求五条表态

1. **功能完整**：seq 832、946 交付项均有 seq 前缀用例与文件行证据；B12 定向 101/0、扩展 106/0；未交付 seq 归属由主控账目维护，终局勾选不在本批执行。
2. **模块化**：新模块只暴露单一职责接口，依赖经参数注入；无新增 `extends`、无新增 `@state-holder`；`CODE_COUNT=0`，归属快照 `state=20`。
3. **禁止补丁套补丁**：改名三处事务复用 832 已收口链，不新建覆写/兼容层；标准名规则复用 `identity/names.js#resolveStandardName`。
4. **禁止给不存在的东西加判定、校验**：已移除无调用方的 `resolveStandardName` 注入桩及未用参数；`verify-readers.mjs` PASS。
5. **必须留下良好的修改空间**：反查、存在性、改名编排、启动装配、主页/配置各自独立，修改其中一项不牵涉其余；同一事实不在多处重复表示。

seq=2/2 gate=PASS
