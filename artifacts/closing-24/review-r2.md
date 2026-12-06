# CLOSING-24 独立二审 r2

B02 · seq 1098 · F-01 关联 GM-067（seq 695）。基线为 [二审 r1](review.md)，整改交付为 [整改 r1](rem-r1.md)。本轮复核 F-01、本轮差异、直接调用方与派单门禁。

## 候选

HEAD `4967394509cd78ddbaed279062ec895e0530ac03` 上的实际工作树。`src/`、`tests/` 中按钩子后缀筛出 1426 个代码文件，按路径排序，汇总 `相对路径|字节数|SHA-256`（LF 分隔），所得 SHA-256 为 `57839829f5ee656a49176ade8ac698f73ede4ae632be86249fab2316717e1cd5`。全量测试结束后复核，HEAD 与代码指纹均一致。

## F-01 复核

规则 GM-067 要求排除 Pixiv ugoira 与动态 GIF/WebP，并把静态 WebP 按普通图片处理。样图缺失时用同一作品的静态原图回退，依据为本轮派单与二审 r1 的已复现缺陷。[GM-067 原件](../../_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F07.json) · [二审 r1](review.md)

| 义务 | 实际结果与证据 |
| --- | --- |
| 动态原件配静态样图仍排除 | 重跑 [二审 r1 的回环命令](review.md)。原图是两帧 WebP，样图为静态 JPEG。实际请求为 `/post.json → /sample.jpg → /original.webp`，结果 `ok:false, reason:animatable_excluded, retryable:false`。`fetcher.js:66–82,134–145` 以原件字节调用 `format.js:340–371` 的图像准入。用例见 `tests/integration/platform/adapters.test.js:76`。 |
| 样图 404，静态原图 200 | 同一回环请求 `/post.json → /sample.jpg → /original.jpg`，结果 `ok:true, contentType:image/jpeg`。用例 `adapters.test.js:87` 独立断言请求顺序及交付字节与原图一致。 |
| 两份静态响应均正常 | `adapters.test.js:96` 断言交付样图字节。候选通过原图探测后采用已处理的样图。 |

复看整改红绿记录后，在本轮候选进程中仅把 `fetcher.js:100` 的 URL 选择换回 r1 的 `work.coverUrl ?? work.fileUrl`，原有三个定向测试实测 `1 pass / 2 fail`。动态检查的 `reason` 为 `undefined`，404 检查的 `ok` 为 `false`。实际候选的相同三个用例为 `3 pass / 0 fail`。F-01 两条反例均闭合。

## F-02 · 静态样图已取回，原图正文超时仍使封面失败

**阻断，REVIEW.md §1.2。** 首轮执行报告第 19 行记录 Y 站原图已返回 HTTP 200、正文读取超时，同时同一作品的站点样图 HTTP 200 可取。该轮使用样图供封面，目的是解除封面对完整原图传输的依赖。本轮整改报告的「[选择]」也列出了重新引入的原图超时风险。[首轮执行报告](exec-report.md) · [整改 r1](rem-r1.md)

候选在 `src/server/cover/fetcher.js:134–138` 先成功取得并处理样图，然后等待完整原图。原图正文超时时，`src/server/platform/http-get.js:119–129` 返回 HTTP 200 和 `errorKind: 'timeout'`，`fetcher.js:66–73` 在读取已成功的样图结果之前返回失败。实测 `src/server/cover/generator.js:105–127` 因此安排重试，未写缓存、未发封面就绪事件。真实 HTTP 消费方 `src/server/cover/routes.js:33–37` 把该结果映射到 404。这个回归由本轮增加的原图请求触发。

下方命令使用本地回环 HTTP、真实 Moebooru 适配器、真实传输与封面生成器。回环为一张静态 JPEG 的原图响应先发 HTTP 200 和部分正文，再保持连接等待本仓 20 秒读取超时。对照组只在适配器输出处模拟 r1 的样图优先 URL 选择。同一张静态原图恢复发送完整正文后再次确认候选可用。

```powershell
@'
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import sharp from 'sharp';
import { listenFree } from './tests/integration/_listen.js';
import { createMoebooruClient } from './src/server/platform/adapters/yandere.js';
import { createCoverGenerator } from './src/server/cover/generator.js';
import { httpGet } from './src/server/platform/http-get.js';

const jpeg = (width) => sharp({ create: { width, height: width, channels: 3, background: 'red' } }).jpeg().toBuffer();
const [sample, original] = await Promise.all([jpeg(32), jpeg(64)]);
const requests = [];
let stallOriginal = true;
const server = createServer((req, res) => {
  const path = new URL(req.url, origin).pathname;
  requests.push(path);
  if (path === '/post.json') {
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify([{
      id: 42, file_url: origin + '/original.jpg', sample_url: origin + '/sample.jpg',
    }]));
  }
  const bytes = path === '/sample.jpg' ? sample : original;
  res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': bytes.length });
  if (path === '/original.jpg' && stallOriginal) return res.write(bytes.subarray(0, 96));
  res.end(bytes);
});
const origin = 'http://127.0.0.1:' + await listenFree(server);
const adapter = createMoebooruClient({ origin });
const sampleFirstControl = {
  ...adapter,
  async fetchPosts(options) {
    const result = await adapter.fetchPosts(options);
    return { ...result, works: result.works.map(({ coverUrl, fileUrl, ...work }) =>
      ({ ...work, fileUrl: coverUrl ?? fileUrl })) };
  },
};
async function run(name, client) {
  requests.length = 0;
  const imageReads = [];
  let stored = null;
  let retries = 0;
  let published = 0;
  const generator = createCoverGenerator({
    factsOf: () => ({ workId: 42, artistId: 1, versions: [{ source: 'Y', sourcePid: '42' }] }),
    priority: { pick: () => 'Y' },
    clients: () => client,
    cache: { read: () => stored, has: () => stored !== null, write: (entry) => { stored = entry; } },
    fetchRemote: async (url, options) => {
      const response = await httpGet(url, options);
      imageReads.push([new URL(url).pathname, response.status, response.errorKind ?? null]);
      return response;
    },
    scheduleTimer: () => { retries++; },
    publish: () => { published++; },
  });
  const { bytes, ...result } = await generator.getCover({ workId: 42 });
  const summary = { name, requests: [...requests], imageReads, ...result,
    cachedSample: stored?.bytes.equals(sample) ?? false, retries, published };
  console.log(JSON.stringify(summary));
  return summary;
}
try {
  const control = await run('r1 URL selection control', sampleFirstControl);
  assert.deepEqual(control.requests, ['/post.json', '/sample.jpg']);
  assert.equal(control.cachedSample, true);
  assert.equal(control.published, 1);

  const current = await run('r2 original body stalls', adapter);
  assert.deepEqual(current.imageReads, [['/sample.jpg', 200, null], ['/original.jpg', 200, 'timeout']]);
  assert.deepEqual([current.ok, current.reason, current.retryable], [false, 'cover_unavailable', true]);
  assert.deepEqual([current.cachedSample, current.retries, current.published], [false, 1, 0]);

  stallOriginal = false;
  const recovered = await run('r2 same original body completes', adapter);
  assert.equal(recovered.cachedSample, true);
  assert.equal(recovered.published, 1);
} finally {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}
'@ | node --input-type=module -
```

```text
{"name":"r1 URL selection control","requests":["/post.json","/sample.jpg"],"imageReads":[["/sample.jpg",200,null]],"ok":true,"contentType":"image/jpeg","cachedSample":true,"retries":0,"published":1}
{"name":"r2 original body stalls","requests":["/post.json","/sample.jpg","/original.jpg"],"imageReads":[["/sample.jpg",200,null],["/original.jpg",200,"timeout"]],"ok":false,"reason":"cover_unavailable","retryable":true,"cachedSample":false,"retries":1,"published":0}
{"name":"r2 same original body completes","requests":["/post.json","/sample.jpg","/original.jpg"],"imageReads":[["/sample.jpg",200,null],["/original.jpg",200,null]],"ok":true,"contentType":"image/jpeg","cachedSample":true,"retries":0,"published":1}
```

## 直接调用方与最高要求

| 判据 | 本轮审核 |
| --- | --- |
| 1 功能完整 | 定向证据覆盖 F-01 两条义务、双静态正例及 1033 三条封面缓存与相似度联动用例。F-02 复现原始工作场景下已成功取得的样图无法供货。 |
| 2 模块化 | `fetcher.js` 的唯一导出由 `generator.js:37–46,105` 消费。移除封面取图，来源选择、图像准入与保比例处理一并失效。生成器负责取图任务的调度、缓存及发布，唯一导出由 `wiring/cover-domain.js:20` 装配。Y 及复用 Moebooru 的 K 通过适配器导出提供原图与样图，D 走自身的原图字段，P 使用页级 `coverUrl`。生产出口由 `main.js:352 → http/routes.js:132 → wiring/cover-domain.js:28 → generator.js:44 → fetcher.js:123–142` 注入，作品详情及图片请求消费同一出口。读取各模块导出、调用方及内存归属快照，核实本轮路径没有新增私有实现深引用、继承或模块级可变状态。 |
| 3 禁止补丁套补丁 | 动画内容规则集中在 `image/format.js:304–317,340–371`。远端样图及原件由 `fetcher.js:66–83` 共用 HTTP 结果分类、格式探测和缩放。 |
| 4 禁止给不存在的东西加判定、校验 | 新分支对应实际适配器出的两个 URL、真实 HTTP 404 和图像准入结果。`adapters.test.js:46–105` 通过真实入口测试，整改未增加公开方法。`1033-connected-pairs.test.mjs:70` 将夹具地址放回原图契约字段，既有消费断言继续通过。 |
| 5 必须留下良好的修改空间 | 样图与原图共享一份请求配置，动画判定与格式支持由图像域维护。高清预览与正式下载仍按原图字段取图，消费点分别为 `preview/hd.js:42` 和 `download/card-resolver.js:104–111`。 |

另用 `tests/integration/platform/_fixture.js:255` 的真实回环代理，分别给 `fetcher.js:142` 注入选定出口。Y 样图 404 时，代理依序收到 `/post.json`、`/sample.jpg`、`/original.jpg`。D 无样图时，代理收到 `/posts.json`、`/original.jpg`。两次均返回正确封面字节。固定生产端口映射见 `src/server/platform/egress-ports.js:3–11`。

## 独立门禁

| 命令 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap --test-name-pattern='1098 F-01' tests/integration/platform/adapters.test.js` | `tests 3`、`pass 3`、`fail 0`、`skipped 0`，退出 0。 |
| `node --test --test-concurrency=1 --test-reporter=tap <下列 10 个文件>` | `tests 59`、`pass 59`、`fail 0`、`skipped 0`，退出 0。包括 1033 的 3 条封面与相似度联动、D/Y 出口、D 多页抓取、Pixiv 封面比例、长期缓存与高清预览。 |
| `node --test --test-concurrency=1` | `tests 2714`、`pass 2713`、`fail 0`、`skipped 1`、`duration_ms 567301.1404`，`NODE_TEST_EXIT=0`。 |
| `tools/export-contract.mjs --seqs 1098`，在进程内截获快照输出 | `modules=481 seq=274/1 missing=0 state=28`。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1989`，退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G，退出 0。 |
| 递归扫描 `src/` 与 `tests/` 中钩子指定后缀，筛查 `Length -gt 20000` | `src CODE_FILES=485 CODE_COUNT=0`，`tests CODE_FILES=941 CODE_COUNT=0`。最大文件 `tests/integration/waterfall/view.test.js` 为 19,926 B，`src/server/main.js` 为 19,921 B。 |

定向联动复现命令如下。

```powershell
$paths = @(
  'tests/integration/platform/adapters.test.js',
  'tests/integration/crawl/1033-connected-pairs.test.mjs',
  'tests/integration/crawl/engine-egress.test.js',
  'tests/integration/crawl/1098-catalog-start.test.mjs',
  'tests/integration/cover/741-cover-long-term-cache.test.js',
  'tests/integration/cover/742-local-resize-and-pixiv-aspect.test.js',
  'tests/integration/cover/746-visible-priority-and-pool-tier.test.js',
  'tests/integration/cover/750-reopen-artist-recovery.test.js',
  'tests/integration/preview/hd-fetch.test.js',
  'tests/integration/image/77-static-avif-chain.test.js'
)
node --test --test-concurrency=1 --test-reporter=tap @paths
```

## 结论

F-01 两条义务闭合，定向、全量及其余门禁通过。F-02 为本轮整改引入的直接消费方回归，独立回环复现样图成功、原图正文超时后封面供货中断。阻断项 1 条。

CLOSING24_AUDIT_R2: FAIL
