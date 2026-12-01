# 二审（增量）：B12 M4 r1

**FAIL。关闭 1/4，阻断 3 条，观察 3 条。**

## 候选与范围

复核 seq 940、831。基线为 `artifacts/B12/review/B12-m4-second.md:220` 的 `closed=5/9 fail=4`。依据 `artifacts/B12/rulings.md:201` 的 R-10、`:238` 的补充和本轮必核项，只核四条既有阻断和整改 Diff 的直接消费方。Node `v24.21.0`。一审报告用于核对六条观察的覆盖。

`HEAD=797ed3bc5ea5181bf97aa646772b1262f803bd04`。`node D:/tmp/b05-fp.cjs` 实测候选 `FILE=1344 BYTES=96594 SHA=d1da313f6cca94365f761341cedb94a27416e2f3e87e1d22fd6f807c8dbb1712`。

| 直接改动 | 字节 | SHA-256 |
| --- | ---: | --- |
| `src/server/identity/identify.js` | 6440 | `940d026d9a185aafb2dec738cfe6940054beeda7aa3276b2821986cd9ec16871` |
| `src/server/platform/profile.js` | 3904 | `287734d497ad224ccd84b30c99a411d2988a8e5b0a64163f7e8c9dedad7f5e8f` |
| `src/server/platform/source-url.js` | 8601 | `11b439a3ed195bd3e245ad025d5db04d9506160078f577396148d15ea82c09e9` |
| `src/server/platform/works/admission.js` | 14016 | `a0d905efaa83a279ae3a0c49a144af4f0c5f89205c57b2db4d15ce8d5f5c76a2` |

## 四条阻断复核

定向命令已独立复跑，`40 tests / 40 pass / 0 fail`。其中 F-01 的指定六例均经回环 HTTP 的 `POST /api/identify` 和真实 `httpGet` 运行，外部响应由夹具提供。

### F-01 · 关闭，seq 831，REVIEW §1.1

`src/server/identity/identify.js:54` 至 `:59` 先检查 HTTP 结果、2xx 和 challenge，再解析终点。`src/server/platform/profile.js:46` 至 `:53` 将同源通用 `/profile/<platform>/<uid>` 与 Pixiv 形态的 host 核验分开。实跑 `tests/integration/b12/831-short-link-endpoint-trust.test.mjs:20`、`:35`、`:52`，302→404、302→403 加 challenge、302→同源非 Pixiv `/users/907` 均为 `uncertain` 且候选为空。该文件 `:69`、`:88` 的正常和跨域 Pixiv 终点分别返回 UID `18026` 和 `123`，`:105` 的跳转环返回 `unreachable` 且候选为空。

用 `node:module` 的 `registerHooks` 在内存中移除 `identify.js:57`、`:58` 的守卫，并使 `profile.js:53` 对同源放行，再运行同组六例。三条负例均以 `'ok' !== 'uncertain'` 失败，三个对照仍通过，独立红态为 `6 tests / 3 pass / 3 fail`。仓库文件未参与变异。

### F-02 · 未关闭，seq 831，REVIEW §1.1

最终 URL 仍为 `member.php` 时，现行真实路由会请求 `/ajax/user/18026?full=1`。成功用例检查拦截器确已消耗，500 和 challenge 均保留 `uncertain`、空候选，见 `tests/integration/b12/831-member-php-p-api-verification.test.mjs:21`、`:46`、`:60`。

本轮必核项以提交的旧主页为入口。`src/server/identity/identify.js:54`、`:59` 解析的是跳转后的 URL，`:68` 仅在该结果带 `legacy` 时调用 P 接口。提交同一个 `member.php?id=18026`，让页面 302 到正常的 `/en/users/18026`，结果为 HTTP 200、`outcome:"ok"`、候选 `18026`，而配置为 500 的 P 画师接口拦截器仍待调用。入口为 `src/server/http/routes.js:148` 装配的同一路由工厂，实际调用路径见附录 A。旧主页请求的核对义务在跳转后丢失，对应 R-10 `artifacts/B12/rulings.md:224`。

### F-03 · 未关闭，seq 940，REVIEW §1.4

原始短链误并已修复。`src/server/platform/source-url.js:117` 给 `/i/<PID>` 标记 `lead`，`src/server/platform/works/admission.js:28` 至 `:30` 拒绝用该线索归同。实跑 `tests/integration/b12/940-y-d-backlink-merges-p-work.test.mjs:147`，P `1107960` 已准入时原短链仍建独立 work，原串保留。

本轮新增的准入参数 `originFinalUrl`（`admission.js:29`、`:84`）没有生产供方。`rg -n originFinalUrl src tests` 只找到准入声明和读取，以及上述用例 `:174` 的手填。实跑 Y 适配器 → `fetchAccountRecords` → 回捞准入 → SQLite，短链记录为 `independent`、`workId=2`，同批直接给最终作品页形态的记录并入 P `workId=1`。两条正常生产记录都无 `originFinalUrl`，预置的短链 302 请求仍待调用。见 `src/server/platform/adapters/yandere.js:54`、`src/server/platform/works/backfill.js:115` 至 `:125`、`:16` 至 `:18` 及附录 B。此处阻断是新增契约只有测试接线。R-10 的出网条件（`rulings.md:278`）仍适用。

### F-04 · 未关闭，seq 940，REVIEW §1.4

`thumbnail` 已从返回值移除。带哈希和非哈希尺寸后缀均保留 `_p2`，真实准入写入 `page_key=p2`，见 `tests/integration/b12/940-y-d-backlink-merges-p-work.test.mjs:88`、`:106`。附录 B 的缩略图返回为 `{source:"P",sourcePid:"1107960",page:"p2",lead:false}`。

本轮必核的返回面仍有仅测试读取的字段。`src/server/platform/source-url.js:211` 至 `:214` 产出 Y/D 别名的 `sourcePid` 及 Y 图片直链的 `md5`。唯一生产调用点 `src/server/platform/works/admission.js:28` 至 `:30` 对 Y/D 结果直接返回空，随后只有 P 结果的 `sourcePid` 和 `page` 可到达 `:64`、`:189` 至 `:191`。Y/D 的 ID 断言在 `tests/unit/b12/940-y-d-source-alias.test.mjs:14`、`:28`，MD5 断言在 `:43`。解析结果见附录 B。首轮已将站点 ID 与 MD5 作为 R-10 解析义务留观察，本轮必核项明定无仅测试读取字段，故按 §1.4 计入同一返回面问题。R-10 对图片直链反查的入口条件仍适用。

## 一审观察复核

| 观察 | 二审判定 | 独立证据 |
| --- | --- | --- |
| W-01 · 施工报告用例数 | 观察 | 独立运行 `node --test --test-reporter=tap tests/unit/platform/works-metadata.test.js tests/integration/platform/works.test.js` 为 12/12，0 fail。差异在 `artifacts/B12/m4-r1.md:56` 的统计值，两个行为套件均通过。 |
| W-02 · 无生产供方的最终 URL | 升判，归 F-03 | `admission.js:29` 的新分支只有测试能到达，回捞入口及 SQLite 复现见附录 B，属 §1.4。 |
| W-03 · 无生产读点的 MD5 与 Y/D ID | 升判，归 F-04 | `source-url.js:211` 至 `:214` 为公开输出，`admission.js:29` 至 `:30` 排除对应变体，具体读点与运行输出见 F-04，属 §1.4。 |
| W-04 · 同类检索清单省略非身份类的 `.ok` | 观察 | `rg -n 'parseHomepageUrl\|finalUrl' src/server` 的身份决策读面是 `identify.js:59`、`probe-verdict.js:26`。所列其他模块未形成从 `.ok` 直接确认主页身份的改动链。 |
| W-05 · 共用主页解析面变宽 | 观察 | `src/server/account-health/probe-verdict.js:11` 至 `:32` 仍验证状态、跨域、同一账号、主页结构和自报 UID。该消费方的现有用例随直接回归运行通过。 |
| W-06 · 旧主页 302 跳过 P 接口 | 升判，归 F-02 | `identify.js:59`、`:68` 的调用条件只看最终 URL，实际提交旧主页所得 `apiPending:true`，见附录 A，属 §1.1。 |

## 根因与结构核查

- 短链终点可信度由 HTTP 结果和解析入口共同约束。旧主页核对改为复用 `createArtistExistenceProbe`，但保留核对义务所需的输入事实在重定向后丢失。
- 作品归同依旧经过 `pixivBacklinkOf`，短链线索与归同证据已区分。剩余问题出在解析和准入之间的公开契约，新增输入没有生产供方，部分变体输出没有生产读点。
- 四个直接改动文件的依赖通过导出函数，主页解析的直接消费方为识别和探活。解析输出服务于来源 URL 的身份提取，准入输出服务于作品入库归同，识别路由输出服务于画师身份候选和处置。核对这四个文件的导出和调用面，未发现新增继承、模块级可变状态或同一业务规则的第二套实现。无主契约按 F-03、F-04 计一次。

## 回归与校验

| 命令 | 独立实测 |
| --- | --- |
| `node --unhandled-rejections=strict --test --test-reporter=tap "tests/unit/b12/940-*.test.*" "tests/unit/b12/831-*.test.*" "tests/integration/b12/940-*.test.*" "tests/integration/b12/831-*.test.*"` | `tests 40 / pass 40 / fail 0 / skipped 0`，exit 0 |
| `node --test --test-reporter=tap --test-concurrency=1 "tests/unit/b12/**/*.test.*" "tests/integration/b12/**/*.test.*"` | `tests 246 / pass 246 / fail 0 / skipped 0`，exit 0 |
| `node --test --test-reporter=tap tests/unit/platform/works-admission.test.js tests/unit/platform/works-metadata.test.js tests/integration/platform/works.test.js tests/unit/account-health/probe-verdict.test.js` | `tests 50 / pass 50 / fail 0 / skipped 0`，exit 0 |
| `node --test --test-concurrency=1` | `tests 2491 / pass 2490 / fail 0 / cancelled 0 / skipped 1 / todo 0 / duration_ms 392693.9852`，exit 0 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，exit 0 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，exit 0 |
| `node tools/verify-batch-table.mjs B12` | `PASS BATCH-TABLE B12`，162 行，exit 0 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1831`，exit 0。该工具按属性名全局计数，具体变体读点见 F-04。 |
| `node tools/export-contract.mjs --seqs 940,831 --out D:/tmp/b12-m4-r1-second-contract.json` | `SNAPSHOT modules=446 seq=254/2 missing=0 state=20`，exit 0 |
| `Get-ChildItem src,tests -Recurse -File` 按钩子代码后缀过滤 `Length -gt 20000` | `CODE_COUNT=0`，最大 `19912 B`，`tests/integration/misc-search/526-batch-persist.test.js` |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，`files=102 G=536 nonG=572 zip_compared=true`，exit 0 |

全量串行结束后复算，候选指纹与三个历史报告的 SHA-256 均与开跑时一致。

## 附录 A · 旧主页经 302 跳转

从仓库根目录运行。外部 HTTP 由 MockAgent 拦截，入站请求走 Node 回环服务器与生产路由。

```powershell
@'
import http from 'node:http';
import { once } from 'node:events';
import { MockAgent, getGlobalDispatcher, setGlobalDispatcher } from 'undici';
import { createHandler } from './src/server/http.js';
import { createIdentifyRoutes } from './src/server/identity/identify.js';
import { openDatabase, migrate } from './src/server/db.js';
import { createIdentityRepository } from './src/server/identity/repository.js';

const origin = 'https://www.pixiv.net';
const db = openDatabase(':memory:');
migrate(db);
const repo = createIdentityRepository(db);
const prior = getGlobalDispatcher();
const agent = new MockAgent();
agent.disableNetConnect();
setGlobalDispatcher(agent);
const pool = agent.get(origin);
const users = '/en/users/18026';
const api = '/ajax/user/18026?full=1';
pool.intercept({ path: '/member.php?id=18026' }).reply(302, '', { headers: { location: users } });
pool.intercept({ path: users }).reply(200, '<html>profile</html>');
pool.intercept({ path: api }).reply(500, '');
const server = http.createServer(createHandler({ routes: createIdentifyRoutes({ repo, baseUrl: origin }), staticRoot: null }));
server.listen(0, '127.0.0.1');
await once(server, 'listening');
try {
  const local = 'http://127.0.0.1:' + server.address().port;
  const res = await fetch(local + '/api/identify', {
    dispatcher: prior,
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ url: origin + '/member.php?id=18026' }),
  });
  const result = await res.json();
  console.log(JSON.stringify({ httpStatus: res.status, outcome: result.outcome, candidateUids: result.candidates.map(({ accountUid }) => accountUid), apiPending: agent.pendingInterceptors().some(({ path }) => path === api) }));
} finally {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
  setGlobalDispatcher(prior);
  await agent.close();
  db.close();
}
'@ | node --input-type=module -
```

```text
{"httpStatus":200,"outcome":"ok","candidateUids":["18026"],"apiPending":true}
```

## 附录 B · 回捞的短链与解析返回契约

从仓库根目录运行。适配器、取数、准入与 SQLite 均使用当前生产实现，外部 HTTP 由 MockAgent 拦截。

```powershell
@'
import { MockAgent, getGlobalDispatcher, setGlobalDispatcher } from 'undici';
import { openDatabase, migrate } from './src/server/db.js';
import { createMoebooruClient } from './src/server/platform/adapters/yandere.js';
import { createRecordFetcher, createBackfill } from './src/server/platform/works/backfill.js';
import { sourceWorkOf } from './src/server/platform/source-url.js';

const y = 'https://yande.re';
const p = 'https://www.pixiv.net';
const short = p + '/i/1107960';
const direct = p + '/en/artworks/1107960';
const db = openDatabase(':memory:');
migrate(db);
const prior = getGlobalDispatcher();
const agent = new MockAgent();
agent.disableNetConnect();
setGlobalDispatcher(agent);
agent.get(y).intercept({ path: '/post.json?limit=20' }).reply(200, JSON.stringify([
  { id: 9100, source: short },
  { id: 9101, source: direct },
]), { headers: { 'content-type': 'application/json' } });
agent.get(p).intercept({ path: '/i/1107960' }).reply(302, '', { headers: { location: direct } });
agent.get(p).intercept({ path: '/en/artworks/1107960' }).reply(200, '<html>work</html>');
try {
  const backfill = createBackfill(db);
  const client = createMoebooruClient({ origin: y });
  const fetcher = createRecordFetcher({ clients: () => client });
  const { results: [base] } = await backfill.runBackfill('P', async () => [{ source: 'P', sourcePid: '1107960', contentKey: null }]);
  let records;
  const { results: outputs } = await backfill.runBackfill('Y', async () => {
    records = await fetcher.fetchAccountRecords('Y');
    return records;
  });
  console.log(JSON.stringify({
    pixivWork: base.workId,
    yWork: outputs.map(({ workId, result }) => ({ workId, result })),
    finalUrlFields: records.map(record => Object.hasOwn(record, 'originFinalUrl')),
    redirectPending: agent.pendingInterceptors().some(({ path }) => path === '/i/1107960'),
  }));
  console.log(JSON.stringify({
    yPost: sourceWorkOf('https://yande.re/post/view/1273359'),
    dPost: sourceWorkOf('https://danbooru.donmai.us/posts/998'),
    md5: sourceWorkOf('https://yande.re/post/show?md5=0123456789abcdef0123456789abcdef'),
    thumbnail: sourceWorkOf('https://i.pximg.net/c/540x540_70/img-master/img/sample/1107960_p2_master1200.jpg'),
  }));
} finally {
  setGlobalDispatcher(prior);
  await agent.close();
  db.close();
}
'@ | node --input-type=module -
```

```text
{"pixivWork":1,"yWork":[{"workId":2,"result":"independent"},{"workId":1,"result":"work_linked_page_pending"}],"finalUrlFields":[false,false],"redirectPending":true}
{"yPost":{"source":"Y","sourcePid":"1273359","page":null,"lead":false},"dPost":{"source":"D","sourcePid":"998","page":null,"lead":false},"md5":{"source":"Y","sourcePid":null,"md5":"0123456789abcdef0123456789abcdef","page":null,"lead":true},"thumbnail":{"source":"P","sourcePid":"1107960","page":"p2","lead":false}}
```

B12_M4_R1_SECOND_END: closed=1/4 fail=3 warn=3
