# 一审（增量）：B12 M4 r1

BATCH=B12  SEQ=940,831  HEAD=`797ed3bc5ea5181bf97aa646772b1262f803bd04`  Node `v24.21.0`
基线＝上一次一审 `artifacts/B12/review/B12-m4-first.md`（当时 8/8 PASS）。本轮按 `REVIEW.md` §4.2 只判
二审 `B12-m4-second.md` 四条 FAIL 是否根因闭合，以及整改 Diff 的直接消费方回归；不重做全量首审，
不回翻已放行的无关旧代码。判据＝`artifacts/B12/rulings.md` R-10 与「R-10 补充」；分诊以派单表为准。

候选＝工作区当前状态（未提交）。四处核心代码实测指纹：

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `src/server/identity/identify.js` | 6440 | `940d026d9a185aafb2dec738cfe6940054beeda7aa3276b2821986cd9ec16871` |
| `src/server/platform/profile.js` | 3904 | `287734d497ad224ccd84b30c99a411d2988a8e5b0a64163f7e8c9dedad7f5e8f` |
| `src/server/platform/source-url.js` | 8601 | `11b439a3ed195bd3e245ad025d5db04d9506160078f577396148d15ea82c09e9` |
| `src/server/platform/works/admission.js` | 14016 | `a0d905efaa83a279ae3a0c49a144af4f0c5f89205c57b2db4d15ce8d5f5c76a2` |

## 结论

`fail=0`，四条 FAIL 全部根因闭合，无回归。定向 40/40、B12 246/246、全量串行 2491 tests / 0 fail / 1 skip；
四校验器 PASS、`CODE_COUNT=0`、归属快照 `missing=0`。六条观察项（含施工报告一处数字不符），均不阻断。

## 一、必核逐项

### 1 · F-01 短链终点可信响应 — 闭合

- 守卫落点：`src/server/identity/identify.js:57`（非 2xx 即 `uncertain`、空候选）、`:58`
  （`cf-mitigated: challenge` 即 `uncertain`）；终点 host 闸在 `src/server/platform/profile.js:53`
  （真实 Pixiv 形态只认 `isPixivHost`，同源例外只留给通用 `/profile/<platform>/<uid>`，见 `:47—49`）。
- 独立复现（真实 `createIdentifyRoutes` handler + MockAgent 重定向，非仓内用例）：
  `302→404` → `uncertain []`；`302→403+challenge` → `uncertain []`；`302→同源非 Pixiv host`
  （`baseUrl=https://example.invalid`）→ `uncertain []`。对照：正常 302→`/en/users/18026` → `ok ["18026"]`；
  跨域到 Pixiv 终点 → `ok ["123"]`；跳转环 → `unreachable []`；未跳转的 `pixiv.me/18026` → `uncertain []`。
- 真实 HTTP 复验（对齐二审原复现形）：`createHandler` 监听回环、`POST /api/identify`，
  `302→404` 得 `{"status":200,"body":{"outcome":"uncertain","candidates":[]}}`。
- 用例承重（内存变异，见 §三）：删 `:57—58` 两条守卫 → 404／challenge 两例 `not ok`；
  删 `profile.js:53` host 闸 → 同源非 Pixiv 一例 `not ok`。

### 2 · F-02 `member.php` 经真实 P 画师接口核对 — 闭合

- 接线：`identify.js:68—75` 在 `parsed.legacy` 时于生产入口构造既有
  `createArtistExistenceProbe`（`src/server/identity/artist-existence.js:107`），请求
  `/ajax/user/<uid>?full=1`（`:14`），非 `present` 一律 `uncertain`、空候选。
- 用例：`tests/integration/b12/831-member-php-p-api-verification.test.mjs` 经真实
  `POST /api/identify`（`_identify-harness.js:46—58`，真实 `httpGet`），断言
  `pendingInterceptors()` 中已无 `/ajax/user/18026?full=1`，即接口被真实调用（`:38—42`）；测试不自建交接。
- 独立复现：member.php 200 + P 接口 200 → `ok ["18026"]` 且 `P API pending: false`；
  P 接口 500／403+challenge／`userId` 不符／`x-requires-login` 四例均 `uncertain []`；
  真实 HTTP 复验 500 场景得 `{"status":200,"body":{"outcome":"uncertain","candidates":[]}}`。
- 用例承重：删 `:68—75` 整块 → 该文件 3 例全 `not ok`。

### 3 · F-03 `/i/<PID>` 原串不作归同证据 — 闭合

- 语义落点：`src/server/platform/source-url.js:117—118` 对 `/i/<pid>` 只返回 `lead: true`；
  `src/server/platform/works/admission.js:28—31` 只在 `source === 'P' && lead !== true` 时作归同证据。
- 真实 SQLite 复现：先准入 P `1107960`（`workId=1`）；再准入 `originUrl=https://www.pixiv.net/i/1107960`
  的 Y 记录 → `independent`、`workId=2`、`origin_url` 保留原串；随后带
  `originFinalUrl=https://www.pixiv.net/en/artworks/1107960` 的 Y 记录 → `work_linked_page_pending`、
  `workId=1`。Y `/post/view/…`、D `/post/show/…`、Yande MD5 三例仍 `independent`，未误并。
- 用例承重：把 `admission.js:30` 改成 `work?.source === 'P' ? work : null` → 该 SQLite 用例 `not ok`。

### 4 · F-04 `sourceWorkOf` 返回面收敛 — 闭合

- `source-url.js:204—220` 返回面只有 `source / sourcePid / page / lead`（MD5 直链另带 `md5`），
  已无 `thumbnail`；唯一生产消费方 `admission.js:29—30`（`source`／`sourcePid`／`lead`）与
  `:189—192`（`page`）读取的字段与返回面一致。
- `_pN` 页号行为保留：`source-url.js:133—143`；用例 `940-pixiv-artwork-url-formats.test.mjs:70—83`
  （`img-original / img-master / img-thumb`、`/c/` 前缀、`_master1200/_square1200/_custom1200`）与
  `:85—91`（查询串／片段不干扰页号）均绿；SQLite `940-y-d-backlink-merges-p-work.test.mjs:88—122` 仍得 `p2`。
- 用例承重：把 `thumbnail: false` 加回图片返回 → `940-pixiv-artwork-url-formats.test.mjs` 4 例 `not ok`
  （含 `:81` 的 `'thumbnail' in work === false` 反向守卫）。
- `rg -n "thumbnail" tests/unit/b12 src/server/platform/source-url.js` 仅命中该反向守卫一行。

### 5 · 同类检索与处置 — 相符

逐条复跑施工报告 §同类检索：

1. `rg -n "sourceWorkOf" -g "*.mjs" -g "*.js" src tests tools`：生产消费面仅 `admission.js:21,29`，
   其余为 940 用例，已按 F-03 处置。
2. `.ok` 分支：`identify.js` 已收紧；`artist-existence.js:15,44` 在 `ok` 后仍走
   `pixivUserVerdict`／`isChallenge`；`platform/adapters/*` 与 `failure.js:43—53` 由
   `outcomeFromResponse` 把 403/429/404 归为非 `ok`；`work-artist.js` 的 `result.ok` 是适配器返回面；
   `http-get.js:143` 自身先判 2xx。无同模式。
3. `rg -n "finalUrl" src/server`：读点仅 `identify.js` 与 `account-health/probe-verdict.js:26`，
   后者在 `errorKind/403/429/redirectedOffDomain/非 200` 之后才解析（`:11—22`），无同模式。
4. `rg -n "parseHomepageUrl" src tests`：生产读点仍只有上述两处，消费面未新增。
5. `rg -n "artworks|illust_id|member_illust" src/server src/web`：生产回链读点仅
   `admission.js` 的 `pixivBacklinkOf`；`source-links.js`／`external-links.js` 是展示出链，
   `backfill.js:58` 是 P 原生 origin 构造，无同模式。
6. `rg -n "PIXIV_ARTWORK_RE|PIXIV_IMG_RE|PXIMG_PAGE_RE|pixivIllustIdFromOrigin|pximgPageFromOrigin"
   src tests`：零命中、退出 1；旧正则已从唯一权威实现移除，无第二套解析。

### 6 · 回归与门禁 — 通过

| 命令 | 实际输出 |
| --- | --- |
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/940-*.test.*" "tests/unit/b12/831-*.test.*" "tests/integration/b12/940-*.test.*" "tests/integration/b12/831-*.test.*"` | `tests 40 / pass 40 / fail 0 / skipped 0`，退出 `0` |
| `node --test "tests/unit/b12/**/*.test.mjs" "tests/integration/b12/**/*.test.mjs"` | `tests 246 / pass 246 / fail 0 / skipped 0`，退出 `0` |
| `node --test --test-concurrency=1 --test-reporter=tap`（全量，落盘 `D:/tmp/b12-m4-r1-first-full.log`） | `tests 2491 / pass 2490 / fail 0 / cancelled 0 / skipped 1 / todo 0`，`duration_ms 391301.8167`，退出 `0` |
| `node --test tests/unit/account-health/probe-verdict.test.js tests/unit/platform/works-admission.test.js tests/integration/identity/b03-r1-seq88.test.js` | `tests 42 / pass 42 / fail 0`（23＋15＋4） |
| `node --test tests/unit/platform/works-metadata.test.js tests/integration/platform/works.test.js` | `tests 12 / pass 12 / fail 0`（6＋6） |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`（已实现 153 / 待依赖 3 / 未实现 6） |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1831` |
| `node tools/export-contract.mjs --seqs 940,831 --out D:/tmp/b12-m4-r1-first-contract.json` | `SNAPSHOT modules=446 seq=254/2 missing=0 state=20` |
| 11 类后缀 `Length -gt 20000` | `CODE_COUNT=0` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102`、`G=536`、`zip_compared=true` |

归属快照核对：`source-url.js`（4 导出、0 import、0 状态持有者）、`profile.js`（→`source-url.js` 单向）、
`admission.js`（→`source-url.js` 单向）、`identify.js`（→`profile.js`／`artist-existence.js`）均
`stateHolders: []`；四文件无 `class`／`extends`，均 ≤20000 B。依赖单向、无深引用。

## 二、观察项（不阻断，随收口登记）

- **W-01 · 施工报告一处计数不符**：`artifacts/B12/m4-r1.md` 记
  `node --test tests/unit/platform/works-metadata.test.js tests/integration/platform/works.test.js`
  为 `tests 24 / pass 24`，本轮实测为 `12 / 12`（两文件各 6 条，均 0 fail）。属报告数字过期，非功能缺陷。
- **W-02 · `originFinalUrl` 暂无生产供方**：全仓赋值点只有 `940-y-d-backlink-merges-p-work.test.mjs:174`。
  本轮义务是「原短链不得作证据」，该点已闭合；可信最终 URL 通道按 R-10 补充「只在允许出网并拿到
  最终 URL 的入口生效」，该入口不在本批，接线时须由该入口传入，不得在准入事务内出网。
- **W-03 · `md5` 与 Y/D `sourcePid` 仍无生产读点**：`sourceWorkOf` 的 `md5`、Y/D 站点 `sourcePid`
  当前只被用例读取（`940-y-d-source-alias.test.mjs:43` 等）。属上轮 W-04 观察的延续，R-10 补充要求
  「取 MD5 再反查核对」，故保留为解析输出；F-04 点名的 `thumbnail` 已删除，两者不混判。
- **W-04 · 同类检索清单未逐条列出非身份类 `.ok` 点**：施工报告 §同类检索第 2 条只列了
  identify／artist-existence／adapters／work-artist／http-get，`port-qualification.js`、`refresh.js`、
  `accounts/login.js`、`network-health.js`、`ui-pref-catalog.js`、`works/backfill.js` 未列。逐条核对后
  均不属「`finalUrl`→身份」同模式（分别是端口/刷新/登录/线路判定与适配器结果），处置结论成立。
- **W-05 · 共用解析面变宽**：`parseHomepageUrl` 现对任意调用方识别 Pixiv `/users/<uid>`，
  `account-health/probe-verdict.js:26` 的解析步随之变宽；其成功仍受 `:28` `pageKind === 'profile'`
  与 `:32` `accountUid` 头双闸，不会把「能解析」变成「账号成功」，不构成回归。
- **W-06 · `member.php` 若 302 到 `/users/<uid>` 则不触发 P 核对**：此时最终 URL 已是 R-10 第一行
  的 canonical 形态，与直接提交 `/users/<uid>` 同证据；核对只对「页面本身仍是 member.php」生效。
  记录该覆盖边界，不判缺陷。

## 三、用例承重（内存变异，未改仓库）

用 `node:module` `registerHooks` 在内存改源码后跑原用例，证明断言不是空转：

| 注入 | 结果 |
| --- | --- |
| 删 `identify.js:57—58`（2xx／challenge 守卫） | `831-short-link-endpoint-trust` `fail 2`（404、challenge） |
| 删 `profile.js:53`（Pixiv host 闸） | 同文件 `fail 1`（同源非 Pixiv host） |
| 删 `identify.js:68—75`（legacy P 核对块） | `831-member-php-p-api-verification` `fail 3` |
| `admission.js:30` 改为 `work?.source === 'P' ? work : null`（lead 视为证据） | `940-y-d-backlink-merges-p-work` `fail 1`（`/i/<PID>`） |
| `source-url.js` 图片返回加回 `thumbnail: false` | `940-pixiv-artwork-url-formats` `fail 4`（含 `:81` 反向守卫） |

## 四、改动面核对

- `git diff --numstat` 三处已跟踪文件：`identify.js +27/−6`、`profile.js +44/−15`、
  `admission.js +16/−24`。`source-url.js` 未跟踪（上轮二审实测 8742 B，本轮 8601 B）；
  与上轮二审实测对照，本轮该文件的可见改动为 `sourceWorkOf` 返回面移除 `thumbnail`、
  `/i/<PID>` 标注 `lead`。
- `artifacts/B12/fill.json`、`rule-table.md`、`debt.md`、`rulings.md` 的 mtime 为 11:31—11:32，
  早于本轮整改（13:08—13:34），未在本轮改写；账目回填按「记账回填并入施工」由主控收口处理。
- 历史报告 `B12-m4-first.md`、`B12-m4-second.md` 未改动。

B12_M4_R1_FIRST_END: closed=4/4 fail=0 warn=6
