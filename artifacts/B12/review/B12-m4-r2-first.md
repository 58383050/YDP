# 一审（增量）：B12 M4 r2

BATCH=B12  SEQ=940,831  HEAD=`797ed3bc5ea5181bf97aa646772b1262f803bd04`  Node `v24.21.0`
基线＝上一次一审 `artifacts/B12/review/B12-m4-r1-first.md`（当时 4/4 PASS）。本轮按派单只判二审
`B12-m4-r1-second.md` 三条 FAIL 是否根因闭合，以及整改 Diff 的直接消费方回归；不重做首审，不回翻
r1 已放行的无关旧代码，不在 r2 新增边缘挑刺。分诊三条全部成立（F-02 属 §1.1，F-03／F-04 属 §1.4）。
判据＝`artifacts/B12/rulings.md` R-10（`:201`）、R-10 补充（`:238`）、`REVIEW.md` §1.1/§1.4/§4.2。
F-01 已于 r1 两席闭合，本轮不重判，仅随定向套件回归。

候选＝工作区当前状态（未提交）。六个整改文件实测指纹与 `artifacts/B12/m4-r2.md:10—17` 逐项一致：

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `src/server/identity/identify.js` | 6897 | `e6258369041544b4589558dbff0b9fc571e1cc2dc591df9f4e509fdb13a7a59c` |
| `src/server/platform/works/admission.js` | 13951 | `22e876662d3ede60d6ddf4227f905a2ca8e842b87c3b904de995f140b9d1b474` |
| `src/server/platform/source-url.js` | 8954 | `e43cdeb7b8d76f0a60621acc158a1cbebe1fbfad48b471a495e2866622e0faa6` |
| `tests/integration/b12/831-member-php-p-api-verification.test.mjs` | 6655 | `9b4a2fb21491970c2ab4b591134db36b389db8700e4c73a15c45bb93f8ac7687` |
| `tests/integration/b12/940-y-d-backlink-merges-p-work.test.mjs` | 8102 | `c81c3d8efde679522b4facc33f032af9647e465ffc288526cdc764bc4b6edefe` |
| `tests/unit/b12/940-y-d-source-alias.test.mjs` | 3309 | `fac7c121a892efb2ab1fe9c20fca71b9e7c6823b043428b78b805695a62fddd6` |

## 结论

`closed=3/3 fail=0`。三条 FAIL 均按根因闭合：F-02 的核对义务改由提交 URL 的旧式形态触发、并对终点
UID 做同一主体核对；F-03 删除无生产供方的 `originFinalUrl`，短链在无可信终点时恒为独立 work；
F-04 收窄 Y/D 与 MD5 的公开返回面为 `source/lead`，解析与校验留在内部。三条均有红态反证与绿态实测，
无回归。定向 46/46、B12 252/252、直接消费方 63/63、全量串行 2497 tests / 0 fail / 1 skip；四校验器
PASS、`CODE_COUNT=0`、归属快照 `missing=0`。三条观察项，均不阻断。

## 一、必核逐项

### 1 · F-02 `member.php` 302 后仍核对 P 接口 — 闭合

- 落点：`src/server/identity/identify.js:70` 用**提交 URL** 解析入口事实，`:71—72` 入口与终点 UID
  不一致即 `uncertain`（不能确认同一主体，与 `profile.js` 不写绑定的口径一致），`:74`
  `parsed.legacy || submitted?.legacy === true` 触发核对，`:79` 核对对象是终点 UID，`:80` 非
  `present` 一律 `uncertain`（500／challenge 同路径）。核对仍复用
  `createArtistExistenceProbe`（`src/server/identity/artist-existence.js:107`，请求
  `/ajax/user/<uid>?full=1` 见 `:14`），未新增第二套探针。
- 用例承重：`tests/integration/b12/831-member-php-p-api-verification.test.mjs:88` 断言 302 到
  `/en/users/18026` 后 `pendingInterceptors()` 已无 `/ajax/user/18026?full=1`（`:103—107`，即真实调用）；
  `:110`、`:123` 分别断言 500 与 `cf-mitigated: challenge` 后 `uncertain` 且候选为空；
  `:142` 断言终点 UID 不同时 `uncertain`、候选为空且两条 P 接口均未被调用（`:160—162`）。
- 独立复现（非仓内用例，真实 `createIdentifyRoutes` + 回环 `POST /api/identify` + 真实 `httpGet`，
  外部响应由 MockAgent 提供）：

```text
present     {"httpStatus":200,"outcome":"ok","uids":["18026"],"strength":"weak","apiConsumed":true,"accounts":0}
500         {"httpStatus":200,"outcome":"uncertain","uids":[],"apiConsumed":true,"accounts":0}
challenge   {"httpStatus":200,"outcome":"uncertain","uids":[],"apiConsumed":true,"accounts":0}
uid-mismatch{"httpStatus":200,"outcome":"uncertain","uids":[],"apiConsumed":false,"accounts":0}
```

  `apiConsumed` 由 `agent.pendingInterceptors()` 反推，即「P 接口被真实调用」，不是断言本地交接对象。
- 红态：`node --import file:///D:/tmp/b12-r2-red-hook.mjs …` 把 `identify.js` 的入口解析与触发条件
  还原为 `if (parsed.legacy) {`（锚点缺失即抛错，仓库文件不参与变异），同组用例
  `not ok 4—7` 四条全红（`expected: false actual: true` / `'ok' !== 'uncertain'`），其余 14 条通过。
  一审 r1 报告 F-02 段的接线证据本轮不再复述，结论以本段为准。

### 2 · F-03 `originFinalUrl` 无生产供方 — 闭合

- 处置与声明一致：`src/server/platform/works/admission.js:29` 只读 `record.originUrl`，参数与文档一并
  删除（`:86` 明写「originUrl 是来源原串，也是唯一的归同解析输入」）；`:28—32` 的守卫重构
  （`work === null || work.lead === true` 先返回）与整改前语义等价，未加兼容层。
- `rg -n "originFinalUrl" src tests` → **0 命中，exit 1**，与 `m4-r2.md` §F-03 绿态一致。
- 生产形态端到端（Y 适配器 → `fetchAccountRecords` → 回捞准入 → 内存 SQLite，外部 HTTP 由 MockAgent 提供）：

```text
{"pixivWork":1,"results":[{"workId":2,"result":"independent"},{"workId":1,"result":"work_linked_page_pending"}],
 "rows":[{"source_pid":"9100","work_id":2,"origin_url":"https://www.pixiv.net/i/1107960"},
         {"source_pid":"9101","work_id":1,"origin_url":"https://www.pixiv.net/en/artworks/1107960"}],
 "recordFields":["contentKey,originUrl,postedAt,resolution,source,sourcePid","contentKey,originUrl,postedAt,resolution,source,sourcePid"],
 "redirectPending":true}
```

  两条生产记录都不带 `originFinalUrl`；短链 `9100` 始终为独立 work（`workId=2`），直接作品页 `9101`
  并入 P `workId=1`；短链 302 拦截器仍待调用，即准入在事务内不出网，符合 R-10 补充 `:278`
  「短链只在允许出网并拿到最终 URL 的入口生效」。
- 用例：`tests/integration/b12/940-y-d-backlink-merges-p-work.test.mjs:147`（首次 `independent`、
  同 `(source,sourcePid)` 再准入 `versioned` 仍留同一独立 work、`work` 总数 2、`origin_url` 保留原串）、
  `:179`（Y/D 站点别名不并入 P work）。
- 红态行为反证（同一探针，整改前源码由 hook 还原 `record.originFinalUrl ?? record.originUrl`）：

```text
GREEN {"pixivWork":1,"productionRecord":{"workId":2,"result":"independent"},"recordWithTestOnlyField":{"workId":3,"result":"independent"}}
RED   {"pixivWork":1,"productionRecord":{"workId":2,"result":"independent"},"recordWithTestOnlyField":{"workId":1,"result":"work_linked_page_pending"}}
```

  即整改前只有用例手工塞字段才能进入合并分支；整改后该字段被彻底忽略。

### 3 · F-04 Y/D `sourcePid` 与 Yande `md5` 仅测试读 — 闭合

- 返回面收窄：`src/server/platform/source-url.js:216` Y/D 站点别名 → `{ source, lead: false }`；
  `:218` Yande MD5 直链 → `{ source: 'Y', lead: true }`；Pixiv 分支 `:212`、`:214` 不变
  （`source/sourcePid/page/lead`）。
- 每个字段都有生产读点：`admission.js:30` 读 `lead`、`:31` 读 `source`；P 结果的 `sourcePid` 由
  `findWorkByPixivBacklink`（`admission.js:65`）读取、`page` 由页级分支（`:190`）读取。
  `sourceWorkOf` 的生产消费方仅 `admission.js:29` 一处（`rg -n "sourceWorkOf" src`：`source-url.js:208`
  定义、`admission.js:21/29` 引用），无第二个消费方需要 Y/D 的 ID／MD5。
- 解析行为仍有可运行证据：`tests/unit/b12/940-y-d-source-alias.test.mjs:16—17`、`:28—29`、`:42—43`
  对 4 个 Y 别名、3 个 D 别名、4 个 MD5 形态断言 `{source,lead}` 且 `Object.keys` 只有两键；
  `:47—59` 用 8 个负例证明数字 ID 与 32 位十六进制的校验门（`/post/view/abc`、`/post/show/12a`、
  31 位 MD5、非十六进制 MD5、`?md5=` 31 位等一律 `null`）。MD5 形态的识别完全依赖
  `yandeMd5FromUrl`（`source-url.js:192—204`）的提取与校验，故「解析留在内部」不是空话。
- 红态：hook 把两处返回面还原为整改前形态（带 `sourcePid`／`md5`／`page`），
  `not ok 16—18` 三条按 `Object.keys`／`deepEqual` 全红；同轮 F-02 的四条亦红，
  合计 `21 tests / 14 pass / 7 fail`。

## 二、同类检索复现（REVIEW §4.3）

逐条独立复跑 `m4-r2.md` §同类检索，结果一致：

| 命令 | 实测 |
| --- | --- |
| `rg -n "originFinalUrl" src tests` | 0 命中，exit 1 |
| `rg -o "record\.[a-zA-Z]+" src/server/platform/works/admission.js \| Sort-Object -Unique` | 9 个：`contentKey`／`originUrl`／`pages`／`pagesPending`／`postedAt`／`resolution`／`source`／`sourcePid`／`sourceWorkId` |
| `rg -n "sourceWorkOf\|isPixivHost\|segmentsOf\|isLanguageSegment" src`（排除 `source-url.js`） | `admission.js:29`、`profile.js:20`／`:26`／`:53`，全部为生产读点 |
| `rg -n "homepageUrl\(\|sameAccount\(" src tests` | 生产读点 `probe-runner.js:72`／`:114`、`probe-verdict.js:27`；其余为用例回归 |
| `rg -n "return \{" src/server/platform/source-url.js` | 公开出口仍只有 `:212`／`:214`／`:216`／`:218` 四处（其余为内部 helper 的 pid/page/site 事实） |

`originFinalUrl` 在 `src`、`tests`、HEAD 版本中均为 0 命中，不存在「删了参数、留了调用」的残迹。

## 三、整改 Diff 与直接消费方

以 `D:/tmp/b12-r2-red/` 的整改前镜像做逐行对照，三处源码改动只有根因本身，无夹带：

```text
identify.js   + submitted = parseHomepageUrl(url.href, …) / UID 不一致 → uncertain / legacy 触发条件
admission.js  - sourceWorkOf(record.originFinalUrl ?? record.originUrl)  →  sourceWorkOf(record.originUrl)
source-url.js - Y/D 返回 {sourcePid, page, lead} / {sourcePid, md5, page, lead}
              + Y/D 返回 {source, lead}（两处）
```

直接消费方与依赖方向（`tools/export-contract.mjs` 快照 + `rg` 双向核对）：

- `identify.js` 生产引用方仅 `src/server/http/routes.js:10`（`:148` 装配），依赖 `platform/profile.js`
  与 `identity/artist-existence.js` 的导出函数，无深引用、无新增 `extends`。
- `admission.js` 生产引用方仅 `src/server/wiring/crawl-engine.js:3`，依赖 `source-url.js` 的
  `sourceWorkOf` 与 `works/versions.js` 的导出，依赖方向不变。
- `source-url.js` 生产引用方为 `platform/profile.js:6` 与 `works/admission.js:21`；`profile.js` 的
  消费方 `probe-verdict.js:26`、`identify.js:59`／`:70` 均随套件回归通过。
- 四子条：三文件 `stateHolders=[]`（快照），模块级无可变状态、无 `extends`；`source-url.js` 仍为纯函数；
  三文件 `6897/8954/13951 B`，均 ≤20 KB。

## 四、回归与校验（本席独立实测）

| 命令 | 实际输出 |
| --- | --- |
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/940-*.test.*" "tests/unit/b12/831-*.test.*" "tests/integration/b12/940-*.test.*" "tests/integration/b12/831-*.test.*"` | `tests 46 / pass 46 / fail 0 / skipped 0`，exit 0 |
| `node --test --test-reporter=tap --test-concurrency=1 "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*"` | `tests 252 / pass 252 / fail 0 / skipped 0`，exit 0 |
| `node --test --test-reporter=tap tests/unit/platform/works-admission.test.js tests/unit/platform/works-metadata.test.js tests/integration/platform/works.test.js tests/unit/account-health/probe-verdict.test.js tests/integration/account-health/runner-core.test.js` | `tests 63 / pass 63 / fail 0`，exit 0 |
| `node --test --test-concurrency=1` | `tests 2497 / pass 2496 / fail 0 / cancelled 0 / skipped 1 / todo 0 / duration_ms 380841.8722`，exit 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1826`，exit 0 |
| `node tools/export-contract.mjs --seqs 940,831 --out D:/tmp/b12-m4-r2-first-contract.json` | `SNAPSHOT modules=446 seq=254/2 missing=0 state=20`，exit 0；三文件 `stateHolders=0`，`bytes=6897/8954/13951` |
| `Get-ChildItem src,tests -Recurse -File` 按钩子代码后缀过滤 `Length -gt 20000` | `COUNT=0`，最大 `19912 B`（`tests/integration/misc-search/526-batch-persist.test.js`） |

单文件测试计数（定向套件 46 条的构成，逐文件实跑）：`940-pixiv-artwork-url-formats` 11、
`940-y-d-source-alias` 6、`940-y-d-backlink-merges-p-work` 8、`831-pixiv-user-url-formats` 6、
`831-member-php-p-api-verification` 7、`831-short-link-endpoint-trust` 6、
`831-unknown-format-stays-unknown` 2。

## 五、观察项（不阻断）

| 编号 | 事实 | 判定 |
| --- | --- | --- |
| W-01 | 施工报告 §同类检索称 `record.*` 九字段「其余由 `backfill.js:53—63`、`:117—126` 与 `pixiv.js:98` 生产」。`record.sourceWorkId`（`admission.js:209/235/249` 读）在两条生产记录构造面（`backfill.js:53—65`、`:117—126`）均未赋值；`pixiv.js:98` 产出的是 `illust.sourceWorkId`，由 `identity/work-artist.js:25` 消费，形态不同。 | 报告表述不精确，非缺陷：该字段在 HEAD 已存在、无测试赋值、非「仅测试赋值参数」，不属 F-03 同类，不改判。建议收口登记时写实供方或另记欠账。 |
| W-02 | `booruPostFromUrl`（`source-url.js:165—188`）仍返回 `postId`、`yandeMd5FromUrl`（`:192—204`）仍返回 md5 串，模块内已无第二读点，现仅作「识别为该形态」的真值信号。 | §2 风格／冗余，非公开面，不阻断；F-04 要求的是 `sourceWorkOf` 返回面。 |
| W-03 | 一审 r1 报告 F-03 段曾以「带 `originFinalUrl` 的 Y 记录并入 P work」为证据，该证据本身依赖无供方参数，二审 r1 的判定成立。 | 历史报告只读不改；本轮以生产形态记录（无该字段）重新取证，结论以本轮为准。 |

## 六、五项判据表态（本轮范围）

1. **功能完整**：三条 FAIL 对应 seq 831／940 的义务均有具名用例与实跑输出；未交付项不在本轮范围
   （835 多形态输入属 `B12-DEBT-07`，R-10 图片直链反查入口在工程内不存在，见 `m4-r2.md` §F-04 理由）。
2. **模块化**：依赖仍单向 `identify → profile/artist-existence`、`admission → source-url`；
   三文件 `stateHolders=[]`、无 `extends`、无深引用；均 ≤20 KB。
3. **禁止补丁套补丁**：F-02 在既有核对职责上补触发事实，未加第二套探针；F-03 删除无供方参数；
   F-04 收窄同一解析权威的返回面，未加兼容层或旁路。
4. **禁止给不存在的东西加判定**：`originFinalUrl` 已彻底移除；公开返回面只留生产读取字段；
   未新增公开 API、未新增出网入口。
5. **必须留下良好的修改空间**：改动集中在三个根因文件与三个用例文件；短链／线索／归同证据各只有
   一处表达（`source-url.js` 的 `lead`、`admission.js` 的 `pixivBacklinkOf`），新增一类 URL 形态仍只动
   `source-url.js` 一个分支加一条用例。

B12_M4_R2_FIRST_END: closed=3/3 fail=0 warn=3
