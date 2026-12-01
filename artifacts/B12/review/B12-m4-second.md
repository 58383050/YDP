# 二审：B12 M4

**FAIL。四条阻断，七条观察。**

## 候选与范围

2026-12-01 首轮全量二审，范围为 seq 940、831。产品判据取 `artifacts/B12/rulings.md:201` 的 R-10 与 `:238` 的补充，分级按 `REVIEW.md:7`。使用 Node `v24.21.0` 独立运行和追踪源码，一审报告用于复核观察项覆盖。

工作树候选基于 `HEAD=797ed3bc5ea5181bf97aa646772b1262f803bd04`。三处核心代码的实测 SHA-256 如下。

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `src/server/platform/source-url.js` | 8742 | `d697484e24976305694f95dee7ea6dd790d8099f421fab537aa569bdf93db782` |
| `src/server/platform/profile.js` | 3518 | `17b7c84c6c723c929663cba2a84a076eb09718e28dc2aed7e14b591fe45f1d59` |
| `src/server/platform/works/admission.js` | 13728 | `a28d6feaa3f80553fd9466d5dbb1466fb76fb436a2b5beb3cd8f372df90e7153` |

## 阻断项

### F-01 · 短链终点缺乏可信响应仍产出画师 UID（seq 831，§1.1）

R-10 `rulings.md:230`、`:276` 要求挑战或重定向失败保留未知。`src/server/platform/http-get.js:105` 中 `ok` 表示收到并读完 HTTP 响应，404 和 403 仍得到 `ok:true`。`src/server/identity/identify.js:51` 只判断 `ok` 后直接解析 `finalUrl`。合法路径形态因此能把失败响应变成有效候选。

通过真实 `/api/identify` 路由的 handler 和 `httpGet` 跑离线 HTTP 夹具。302 跳至 Pixiv `/users/901` 后返回 404，结果为 `{"outcome":"ok","uids":["901"],"strength":["weak"]}`。跳至 `/users/902` 后返回 403 与 `cf-mitigated: challenge`，结果同样是 `outcome:"ok"`，并带 UID `902`。预期两种情况都保留未知及空候选。正常 302、跨域终点和跳转环作为对照，见后附复现。

以 `createHandler` 监听本机回环并真实 `POST /api/identify` 复验 404 场景，HTTP 200 的 JSON 仍为 `outcome:"ok"`、`candidates[0].accountUid:"901"`。

同一入口还接受与配置基址同源的非 Pixiv 终点。以 `baseUrl=https://example.invalid` 装配路由，`pixiv.me` 经 302 到该站 `/users/907`，实得 `outcome:"ok"`、Pixiv UID `907`。`src/server/platform/profile.js:51` 对同源跳过 Pixiv host 核验，基址来自 `src/server/config.js:34`、`src/server/main.js:362`。R-10 的短链路径必须按最终 host 取身份。已有同源通用 `/profile/<platform>/<uid>` 是独立形态，见 `profile.js:46`。

### F-02 · `member.php` 获得 UID 后缺少真实 P 画师接口核对（seq 831，§1.1）

`rulings.md:224` 要求取得 UID 后用 P 画师接口核对。界面入口 `src/web/misc-search/artist-search.js:117` 经 `src/server/http/routes.js:148` 调用 `src/server/identity/identify.js:51`。收到 `member.php?id=18026` 的响应后，代码在 `:53` 提取 UID，再经 `:62` 至 `:67` 仅检查原页面响应头并直接返回候选。`tests/integration/b12/831-member-php-p-api-verification.test.mjs:12` 由测试代码手动把解析结果交给另一探测器，`:59` 的实际路由用例只验弱候选。

在同一个 HTTP 夹具里预置 GET `/ajax/user/18026?full=1`，提交 `member.php?id=18026` 得到 `outcome:"ok"`、弱候选 UID `18026`，接口拦截器仍待调用。预期由真实入口接上现有 P 核对职责，接口失败仍保留未知。

### F-03 · 未经跳转核对的 `/i/<PID>` 被直接用于归同（seq 940，§1.1）

`rulings.md:242`、`:278` 规定短链在允许出网并取得可信最终 URL 的入口生效。`src/server/platform/source-url.js:116` 直接从原字符串的路径提取 PID。`src/server/platform/works/admission.js:27`、`:62`、`:155` 将该值当作归同证据，运行路径没有取得跳转目标。

真实 SQLite 复现。先准入 P `1107960`，`workId=1`。再准入无 `contentKey` 的 Y 记录，令 `originUrl=https://www.pixiv.net/i/1107960`，实得 `work_linked_page_pending`、`workId=1`，且 `origin_url` 是未解析的短链。以普通作品最终 URL 作对照，同样得到 `workId=1`。预期原短链仅为待核线索，通过可信最终 URL 核对后才可用作归同证据。解析器保持离线，事务内也无须增加出网。

### F-04 · `thumbnail` 是仅由用例读取的公开返回字段（seq 940，§1.4）

`src/server/platform/source-url.js:212` 至 `:227` 把 `thumbnail` 暴露在 `sourceWorkOf` 的返回契约中。该函数唯一生产消费者是 `src/server/platform/works/admission.js:27`，它在 `:29`、`:63`、`:186` 只读 `source`、`sourcePid`、`page`。`tests/unit/b12/940-pixiv-artwork-url-formats.test.mjs:81` 则明确断言该字段。在模块加载时仅删掉函数返回值的 `thumbnail`，现有 SQLite 集成用例仍为 `6 pass / 0 fail`，含两条缩略图用例。实际准入把缩略图 `_pN` 用作页号证据，保留来源原串，本轮未发现把缩略图当原图写入的路径。整改需使生产返回面与实际读取职责相符，并保留这条页号行为。

## 九项复核

| 项 | 判定 | 独立证据 |
| --- | --- | --- |
| 1 · R-10 全类与红绿 | 阻断 F-03 | 下表逐类给出用例及可重现的解析红态。真实准入核对显示 `/i/` 在最终 URL 未核对时便归同。 |
| 2 · Y／D 别名与 MD5 的准入边界 | 通过，观察 | 裸站点 ID 只标识各站帖子，链接中的 MD5 需要按 `rulings.md:269` 反查并核验才具备该含义。现行准入以原生 `content_key` 对碰或 Pixiv 回链为归同证据（`admission.js:50`、`:62`、`:153`）。SQLite 实跑 Y、D 别名和 Yande MD5 均 `independent` 且原串保留。保留解析结果可以满足指定格式的提取断言。现有 `/api/identify` 是画师候选入口，未见获准的 Yande 图片直链反查入口。 |
| 3 · `pixiv.me` 跳转 | 阻断 F-01 | 302 至可信 P `/en/users/18026` 提取 `18026`，`pixiv.me/18026` 没跳转时保持 `uncertain`。403、404 和同源例外见 F-01。 |
| 4 · 负例与未知保留 | 阻断 F-01、F-02 | 假域路径、裸路径的定向断言通过，默认基址下收到非 Pixiv 终点保持 `uncertain`，跳转环与连接失败返回 `unreachable`、空候选。目标响应失败的反例见 F-01。`member.php` 核对未接线见 F-02。 |
| 5 · 旧正则与调用方 | 通过 | `rg -n 'PIXIV_ARTWORK_RE\|PIXIV_IMG_RE\|PXIMG_PAGE_RE\|pixivIllustIdFromOrigin\|pximgPageFromOrigin' src tests` 退出 1、零命中。Y/D 准入和普通 `/profile/<platform>/<uid>` 接口走同一原入口，定向和 B12 套件通过。 |
| 6 · 单一职责与接口依赖 | 通过 | `source-url.js` 的四个导出分别供准入识别作品身份、供主页解析识别来源 host 和路径结构。移除「来源 URL → 身份事实」，四项输出随该问题一起失效。`admission.js:21` 与 `profile.js:6` 只经导出签名消费，按 import 和实际使用点核对。 |
| 7 · 结构 | 阻断 F-04 | 新增逻辑无继承和模块级可变状态，三文件在归属快照中的状态持有者为 0，四个导出函数都有生产 import。核心文件均 ≤20000 B，全 `src/tests` 按钩子后缀检查 `CODE_COUNT=0`。仅测试消费的公开字段见 F-04。 |
| 8 · 回归与校验 | 通过，复跑波动见 W-08 | 定向 33/33、B12 239/239、全量最终 `2484 tests / 0 fail / 1 skip`、四校验器 PASS、快照 `missing=0`。 |
| 9 · 一审观察复核 | 已复核 | W-03 实跑后升判 F-01，W-04 的 `thumbnail` 升判 F-04，其余见下文。 |

### 逐类格式证据（seq 940）

下表单测均为 `tests/unit/b12/940-pixiv-artwork-url-formats.test.mjs`（作品）或 `tests/unit/b12/940-y-d-source-alias.test.mjs`（别名）。逐类红态通过 Node `registerHooks` 在内存关闭对应分支运行相同用例，14 个格式与页号检查中均有目标用例报 `not ok`，其中下表列出实际分支结果。绿态为同候选的原样运行。

| 格式类 | 实现与绿态断言 | 独立红态 |
| --- | --- | --- |
| 语言段作品页 | `source-url.js:119`、作品 `:7`、SQLite `940-y-d-backlink-merges-p-work.test.mjs:32` | 仅认无语言段时 `1 fail` |
| `member_illust.php` | `source-url.js:110`、作品 `:34`、SQLite `:48` | 关闭旧页路径分支 `1 fail` |
| `i*` / `img*` 旧域 | `source-url.js:24`、作品 `:48`、SQLite `:70` | 关闭旧图片域 `1 fail` |
| 带哈希 CDN | `source-url.js:131`、作品 `:63`、SQLite `:88` | 关闭带哈希名分支 `1 fail` |
| `_pN`、`_big_pN`、无页号历史名 | `source-url.js:133` 至 `:143`、作品 `:85`、`:93`、`:113` | 分别关闭普通页、big 页、无页号、尺寸名分支，`4 / 2 / 2 / 1 fail` |
| ugoira | `source-url.js:137`、作品 `:105`，取 PID，静态页号待定 | 关闭 ugoira 分支 `1 fail` |
| 尺寸与缩略图后缀 | `source-url.js:131`、`:160`、作品 `:70`、SQLite `:88`、`:106` | 清空带页号图片的尺寸后缀分支 `1 fail` |
| `/i/<PID>` | `source-url.js:116`、作品 `:24` 验路径形状，真实准入有 F-03 | 关闭 `/i/` 分支 `1 fail` |
| Y／D 帖子别名 | `source-url.js:170`、别名 `:6`、`:21` | 关闭帖子解析 `2 fail` |
| Yande MD5 | `source-url.js:196`、别名 `:35` | 关闭 MD5 解析 `1 fail` |

普通作品页与语言段作品页只给 PID，可信 CDN 的 `_pN` 给 `pN`，查询与片段不改页号。真实 SQLite 用例 `940-y-d-backlink-merges-p-work.test.mjs:124` 还验证两条不同来源记录指向同一 P PID 时只有一个 work，两条 `origin_url` 保留各自原串。

## 独立运行证据

### 门禁

| 命令 | 实际输出 |
| --- | --- |
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/940-*.test.*" "tests/unit/b12/831-*.test.*" "tests/integration/b12/940-*.test.*" "tests/integration/b12/831-*.test.*"` | `tests 33 / pass 33 / fail 0 / skipped 0`，退出 `0` |
| `node --test "tests/unit/b12/**/*.test.mjs" "tests/integration/b12/**/*.test.mjs"` | `tests 239 / pass 239 / fail 0 / skipped 0`，退出 `0` |
| `node --test --test-reporter=tap tests/unit/account-health/probe-verdict.test.js tests/unit/platform/works-admission.test.js` | 直接调用方回归 `tests 38 / pass 38 / fail 0`，退出 `0` |
| `node --test --test-concurrency=1` | 退出 `0`。首轮收集器只匹配 TAP 摘要，未保留默认报告器的计数。 |
| `node --test --test-concurrency=1 --test-reporter=tap`（第二轮） | `tests 2484 / pass 2482 / fail 1 / cancelled 0 / skipped 1 / todo 0`，退出 `1`。失败项见 W-08。 |
| `node --test --test-concurrency=1 --test-reporter=tap`（第三轮） | `tests 2484 / pass 2483 / fail 0 / cancelled 0 / skipped 1 / todo 0`，`duration_ms 407646.9866`，退出 `0`。 |
| `node --test --test-reporter=tap tests/integration/waterfall/routes.test.js` | `tests 2 / pass 2 / fail 0`，退出 `0` |
| `node --test --test-concurrency=1 --test-reporter=tap "tests/integration/waterfall/**/*.test.*"` | `tests 69 / pass 69 / fail 0`，退出 `0` |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7` |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）` |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12` |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1828` |
| `node tools/export-contract.mjs --seqs 940,831 --out D:/tmp/b12-m4-second-contract.json` | `SNAPSHOT modules=446 seq=254/2 missing=0 state=20` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102`、`G=536`、`nonG=572`、`zip_compared=true` |
| `Get-ChildItem src,tests -Recurse -File` 按 `.js/.mjs/.cjs/.jsx/.ts/.tsx/.vue/.css/.scss/.sass/.less/.html` 过滤 `Length -gt 20000` | `CODE_COUNT=0` |

在系统临时目录复制候选的 `src`、`tests`、`package.json` 并使用现有依赖，原样运行定向命令为 `33 / 33 / 0`。仅在副本内以 `git show HEAD:<path>` 还原 `admission.js`、`profile.js` 并移去新增的 `source-url.js`，同一命令为 `19 tests / 5 pass / 14 fail`，退出 `1`。两份 940 单测因基线没有新模块各按一个文件失败计数。行为红态包括 SQLite 的语言段、旧式作品页、旧域、哈希、非哈希尺寸后缀、同 PID 多回链，以及 UID 现代主页、语言段、`member.php`、`/u/` 与子页组合。940 逐类分支红态见上表。

### 复现 F-01、F-02

在仓库根目录以 PowerShell 运行。`MockAgent` 禁用外网，真实 `fetch` 按夹具执行重定向，真实路由 handler 读取响应。

```powershell
@'
import { MockAgent, setGlobalDispatcher } from 'undici';
import { createIdentifyRoutes } from './src/server/identity/identify.js';

const agent = new MockAgent();
agent.disableNetConnect();
setGlobalDispatcher(agent);
const short = 'https://pixiv.me';
const pixiv = 'https://www.pixiv.net';
const other = 'https://example.invalid';
const reply = (origin, path, status, headers = {}) =>
  agent.get(origin).intercept({ path }).reply(status, '', { headers });

reply(short, '/ykkb', 302, { location: pixiv + '/en/users/18026' });
reply(pixiv, '/en/users/18026', 200);
reply(short, '/missing', 302, { location: pixiv + '/users/901' });
reply(pixiv, '/users/901', 404);
reply(short, '/challenge', 302, { location: pixiv + '/users/902' });
reply(pixiv, '/users/902', 403, { 'cf-mitigated': 'challenge' });
reply(short, '/other', 302, { location: other + '/users/123' });
reply(other, '/users/123', 200);
reply(short, '/configured-base', 302, { location: other + '/users/907' });
reply(other, '/users/907', 200);
reply(short, '/loop', 302, { location: short + '/loop' }).persist();
reply(short, '/18026', 200);
reply(pixiv, '/member.php?id=18026', 200);
reply(pixiv, '/ajax/user/18026?full=1', 200);

for (const [url, baseUrl] of [
  [short + '/ykkb', pixiv], [short + '/missing', pixiv],
  [short + '/challenge', pixiv], [short + '/other', pixiv],
  [short + '/loop', pixiv], [short + '/18026', pixiv],
  [short + '/configured-base', other], [pixiv + '/member.php?id=18026', pixiv],
]) {
  const [route] = createIdentifyRoutes({ repo: {}, baseUrl });
  const result = await route.handler({ body: { url } });
  console.log(url, result.outcome, result.candidates.map((c) => c.accountUid));
}
console.log('P API pending:', agent.pendingInterceptors().some(({ path }) =>
  path === '/ajax/user/18026?full=1'));
await agent.close();
'@ | node --input-type=module -
```

### 复现 F-03 与 Y／D 准入边界

```powershell
@'
import { openDatabase, migrate } from './src/server/db.js';
import { createAdmission } from './src/server/platform/works/admission.js';

const db = openDatabase(':memory:');
migrate(db);
const { admitSourceRecord: admit } = createAdmission(db);
const now = { now: 123 };
console.log('P work', admit({source:'P', sourcePid:'1107960', pages:[{}]}, now).workId);
for (const [source, sourcePid, originUrl] of [
  ['Y', '1', 'https://www.pixiv.net/i/1107960'],
  ['D', '2', 'https://www.pixiv.net/en/artworks/1107960'],
  ['Y', '3', 'https://yande.re/post/view/1107960'],
  ['D', '4', 'https://danbooru.donmai.us/post/show/1107960/title'],
  ['Y', '5', 'https://yande.re/post/show?md5=0123456789abcdef0123456789abcdef'],
]) {
  const row = admit({ source, sourcePid, originUrl }, now);
  const saved = db.prepare('SELECT origin_url FROM work_source WHERE id=?').get(row.workSourceId);
  console.log(row.result, row.workId, saved.origin_url);
}
db.close();
'@ | node --input-type=module -
```

### 复现 F-04

```powershell
@'
import { registerHooks } from 'node:module';
registerHooks({
  load(url, context, next) {
    const loaded = next(url, context);
    if (!url.endsWith('/src/server/platform/source-url.js')) return loaded;
    const text = String(loaded.source);
    const anchor = 'export function sourceWorkOf(input) {';
    if (!text.includes(anchor)) throw Error('source anchor missing');
    return {
      ...loaded,
      source: text.replace(anchor, `export function sourceWorkOf(input) {
        const facts = internalSourceWorkOf(input);
        if (facts) delete facts.thumbnail;
        return facts;
      }
      function internalSourceWorkOf(input) {`),
    };
  },
});
await import('./tests/integration/b12/940-y-d-backlink-merges-p-work.test.mjs');
'@ | node --input-type=module --test-reporter=tap -
```

## 一审观察复核

| 观察项 | 二审判定 | 依据 |
| --- | --- | --- |
| W-01 · 红态汇总 | 观察 | 使用当前定向集合独立复现为 `19 / 5 / 14`。执行报告原数字与本轮集合不一致，行为证据见逐类表。 |
| W-02 · `pixiv.me` 成功跳转没有仓内集成用例 | 观察 | 离线运行真实路由与重定向到可信 `/en/users/18026`，结果为弱候选 `18026`。 |
| W-03 · 失败与跨域终点没有直接验证 | 升判 F-01 | 跳转环与默认配置下的非 Pixiv 终点保持未知。收到 404、403 或命中配置基址同源例外时实际产生候选。 |
| W-04 · 无生产读点的输出 | `thumbnail` 升判 F-04。Y/D 与 MD5 保持观察 | `thumbnail` 是额外公开字段。Y/D 站点 ID 属裁决指定的解析输出，MD5 核对属于带入口条件的义务。SQLite 验证三者均未参与归同，见第 2 项。 |
| W-05 · 准入注释漂移 | 观察 | `admission.js:9` 只列旧 `img-original` 形态，实际解析已覆盖旧域、哈希和缩略图。 |
| W-06 · host 知识分布 | 观察 | `source-url.js:15` 做身份解析，`download/source-of.js:10` 做下载平台分类，`accounts/login.js` 处理登录页面。核对消费结果后，属于不同问题。 |
| W-07 · `/users/<UID>` 的基线说明 | 观察 | HEAD 临时副本对 `/users/18026` 返回 `null`，该解析形态是本轮增加。已保留的基线形态是同源通用 `/profile/<platform>/<uid>`。 |
| W-08 · 全量串行复跑的瀑布流端点用例 | 观察 | 第二轮记录 `not ok 1071 - M1 端点：GET /api/waterfall、GET /page、POST /refresh`（`tests/integration/waterfall/routes.test.js:61`）。同文件单跑 `2/2`、瀑布流套件串行 `69/69` 和第三轮全量均通过。第二轮收集器仅保留测试名和汇总，具体失败诊断未取得。该夹具从 `tests/integration/waterfall/_waterfall-fixture.js:74` 写入工作项，运行路径未调用本批的回链或主页解析。现有证据未建立该失败与 M4 的关联。 |

账目备注。`fill.json` 与 `rule-table.md` 的 831、940 仍引用既有位置，本轮 M4 证据与两条既有账一并由主控按收口分工核对。报告依据当前候选与已复现行为给出结论。

B12_M4_SECOND_END: closed=5/9 fail=4 warn=7
