# CLOSING-24 独立二审 r3

B02 · seq 1098 · 关联 GM-067（seq 695）。审核范围为 r2 的 F-02、本轮差异及直接消费方。基线为 [二审 r2](review-r2.md)，本轮交付为 [整改 r2](rem-r2.md)。

## 候选与本轮差异

HEAD `4967394509cd78ddbaed279062ec895e0530ac03`。独立计算候选 `src/`、`tests/` 共 1427 个代码文件的 SHA-256，以正斜杠路径按字典序排序，将 `相对路径|字节数|SHA-256` 用 LF 串接，得到 `1c7c818ea081202f0469e491b229e5f58417a92297956d6cf3bc9928325fc519`，与整改报告一致。

在内存反转整改记录中的 `fetcher.js` 两个差异块，并从清单移除本轮新增用例。按 r2 的 PowerShell `Sort-Object FullName`、反斜杠相对路径及相同清单格式，重建 1426 文件指纹 `57839829f5ee656a49176ade8ac698f73ede4ae632be86249fab2316717e1cd5`，与基线一致。用同一 PowerShell 算法计算当前候选为 `492eb6978fe8d2ca96d11957fc54a2c1f6cdd012c87494804b7b6a32f46097e1`。相对基线的生产改动在 `src/server/cover/fetcher.js:69–72`，第 140 行注释同步更新，另新增一份 1098 定向用例。

## F-02 与 F-01 复核

| 义务 | 独立运行结果 |
| --- | --- |
| F-02 静态原图 HTTP 200 后正文超时，样图可用 | 1098 新用例通过，断言样图字节返回、缓存、一次就绪事件及零重试。独立回环沿用生产 20 秒时限，真实封面路由返回 200 和样图 JPEG。相似度供图返回 `available`。 |
| F-01 动态原图配静态样图 | 原图正文完整时，取图接口返回 `{ ok: false, reason: 'animatable_excluded', retryable: false }`，封面路由返回 404，未写缓存、未发布就绪事件。原图回包已含可识别的动画标记后发生正文超时，见阻断 F-03。 |
| F-01 样图 404 回退原图 | 样图 404 后读同一作品的静态原图。真实封面路由返回 200 和原图 JPEG，缓存及发布均成功。 |
| 双静态成功时使用样图 | `tests/integration/platform/adapters.test.js:96` 通过，断言样图字节。 |

在独立 Node 进程用 `node:module.registerHooks` 仅移除 `fetcher.js:70` 的返回分支，再导入 `tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs`。传输断言通过后，第 63 行得到 `{ ok: false, reason: 'cover_unavailable', retryable: true }`，实测 0 pass / 1 fail。当前候选同一用例通过。

## F-03 · 正文超时后，已能识别为动态的 WebP 原件仍产生成功封面

**阻断。类别为动画准入义务失真及直接消费方回归（REVIEW.md §1.1、§1.2）。** GM-067 要求排除动态 GIF/WebP。本轮改动把 `HTTP 200 + timeout + 有效样图` 直接映射为成功。复现使用同一份两帧 WebP。一条响应发送完整 244 字节，另一条发送可独立识别为动画的前 96 字节后停止。现有 `isAnimatable` 对这 96 字节返回 `true`。用同一个原件测试完整响应与超时响应，避免由扩展名推断动静。依据见 [GM-067 原件](../../_intake/extracted/R275_D018/02_现行规则原件_已修正/GM_F07.json) 及 [二审 r2 的 F-01](review-r2.md#f-01-复核)。

运行路径为 `platform/http-get.js:119–131` 返回状态 200、`timeout` 及空正文 → `platform/failure.js:49–52` 透传超时 → `cover/fetcher.js:69–75` 在动画探测前返回样图 → `cover/generator.js:105–127` 写缓存、发布就绪 → `cover/routes.js:34–43` 响应 200，`cover/similarity-provider.js:5–8` 将同一缓存投影为 `available`。完整原图按 `image/format.js:215–225、304–317、340–371` 拒绝。生成器在 `generator.js:109–111` 将取图失败映射为已有的 `cover_unavailable`，路由对照据此断言 404。

生产从 `http/routes.js:132–139,240–244` 装配 `wiring/cover-domain.js:20–29`。`waterfall/repository.js:125–147` 的封面事实给出已准入作品的版本行，本地无可用文件时把远端版本交给封面域，版本行不含原件的动画或静态分类。独立复现使用了本地回环 HTTP、实际 Moebooru 适配器、`httpGet`、封面生成器、封面路由和相似度供图口。封面缓存由内存适配器记录，`741-cover-long-term-cache.test.js` 另行验证磁盘缓存。

| 回环输入 | 封面 HTTP | 缓存、就绪通知、相似度 |
| --- | --- | --- |
| 静态 JPEG，样图 200，原图 200 后正文超时 | 200，样图 | 已缓存、已发布、`available` |
| 动态 WebP，样图 200，原图 200 且正文完整 | 404，`cover_unavailable` | 未缓存、未发布 |
| 静态 JPEG，样图 404，原图 200 | 200，原图 | 已缓存、已发布、`available` |
| 同一动态 WebP，样图 200，原图 200 后停在第 96 字节 | **200，样图** | **已缓存、已发布、`available`** |

另在进程内仅撤掉 `fetcher.js:70` 后复跑回环，动态 WebP 超时由 200 变为 404，`cached=false`、`published=false`。静态 JPEG 超时同步回到 F-02 原来的 404，两个超时请求共触发两次重试。阻断由本轮新增分支触发，覆盖的是 F-01 与 F-02 交集里有明确动画证据的情形。

### 复现命令

在仓库根目录运行以下 PowerShell 命令。预期复现第四格断言失败，退出 1。

```powershell
@'
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import sharp from 'sharp';
import { listenFree } from './tests/integration/_listen.js';
import { createMoebooruClient } from './src/server/platform/adapters/yandere.js';
import { createCoverFetcher } from './src/server/cover/fetcher.js';
import { createCoverGenerator } from './src/server/cover/generator.js';
import { createCoverRoutes } from './src/server/cover/routes.js';
import { createCoverConnection } from './src/server/cover/similarity-provider.js';
import { httpGet } from './src/server/platform/http-get.js';
import { isAnimatable } from './src/server/image/format.js';

const frame = (size, color) => sharp({create:{width:size,height:size,channels:3,background:color}});
const [sample, staticOriginal, ...frames] = await Promise.all([
  frame(32,'red').jpeg().toBuffer(), frame(64,'blue').jpeg().toBuffer(),
  frame(64,'red').png().toBuffer(), frame(64,'blue').png().toBuffer(),
]);
const animated = await sharp(frames,{join:{animated:true}}).webp({delay:[100,100]}).toBuffer();
const prefix = animated.subarray(0,96);
assert.ok(animated.length > prefix.length && isAnimatable({bytes:prefix}));
console.log(JSON.stringify({animatedBytes:animated.length,prefixBytes:prefix.length,prefixIsAnimatable:true}));

const variants = new Map([
  [41,{original:staticOriginal,ext:'jpg',stall:true,sampleOk:true}],
  [42,{original:animated,ext:'webp',stall:false,sampleOk:true}],
  [43,{original:staticOriginal,ext:'jpg',stall:false,sampleOk:false}],
  [44,{original:animated,ext:'webp',stall:true,sampleOk:true}],
]);
const site = createServer((req,res) => {
  const url = new URL(req.url,siteOrigin);
  if (url.pathname === '/post.json') {
    const id = Number(url.searchParams.get('tags').slice(3));
    const v = variants.get(id);
    return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify([{
      id, file_ext:v.ext, sample_url:siteOrigin+'/'+id+'/sample.jpg', file_url:siteOrigin+'/'+id+'/original.'+v.ext,
    }]));
  }
  const [id,name] = url.pathname.slice(1).split('/');
  const v = variants.get(Number(id));
  if (name === 'sample.jpg') {
    return v.sampleOk ? res.writeHead(200,{'Content-Type':'image/jpeg'}).end(sample) : res.writeHead(404).end();
  }
  res.writeHead(200,{'Content-Type':v.ext==='jpg'?'image/jpeg':'image/webp','Content-Length':v.original.length});
  if (v.stall) return res.write(v.original.subarray(0,96));
  return res.end(v.original);
});
const siteOrigin = 'http://127.0.0.1:'+await listenFree(site);
const reads = new Map();
const cache = new Map();
const published = [];
const retries = [];
const client = createMoebooruClient({origin:siteOrigin});
const generator = createCoverGenerator({
  factsOf: workId => ({workId,artistId:1,versions:[{source:'Y',sourcePid:String(workId)}]}),
  priority:{pick:()=> 'Y'}, clients:()=>client,
  cache:{read:id=>cache.get(id),has:id=>cache.has(id),write:entry=>cache.set(entry.workId,entry)},
  fetchRemote: async (url,options) => {
    assert.equal(options.timeoutMs,20000);
    const response = await httpGet(url,options);
    const [id,name] = new URL(url).pathname.slice(1).split('/');
    const list = reads.get(Number(id)) ?? [];
    list.push([name,response.status,response.errorKind??null,response.body.length]);
    reads.set(Number(id),list);
    return response;
  },
  scheduleTimer:()=>{retries.push('retry');},
  publish:event=>published.push(event.workId),
});
const [coverRoute] = createCoverRoutes({generator,publishedPage:()=>true});
const connection = createCoverConnection();
connection.connect({getCover:generator.getCover});
const api = createServer(async (req,res) => {
  const url = new URL(req.url,apiOrigin);
  try {
    await coverRoute.handler({params:{workId:url.pathname.split('/').pop()},query:url.searchParams,res});
  } catch (error) {
    res.writeHead(error.status,{ 'Content-Type':'application/json' }).end(JSON.stringify(error.payload));
  }
});
const apiOrigin = 'http://127.0.0.1:'+await listenFree(api);
try {
  const results = await Promise.all([...variants.keys()].map(async (id) => {
    const response = await fetch(apiOrigin+'/api/cover/'+id);
    const type = response.headers.get('Content-Type');
    const bytes = Buffer.from(await response.arrayBuffer());
    const matched = bytes.equals(sample) ? 'sample' : bytes.equals(staticOriginal) ? 'original' : null;
    const error = type==='application/json' ? JSON.parse(bytes).error : null;
    const value = {id,status:response.status,type,matched,error,reads:reads.get(id),
      cached:cache.has(id),published:published.includes(id)};
    if (cache.has(id)) {
      value.similarity = (await connection.provider.coverOf({workId:id})).coverState;
    }
    return value;
  }));
  for (const value of results) console.log(JSON.stringify(value));
  console.log('RETRIES='+retries.length);
  const [still,completeAnimated,fallback,stalledAnimated] = results;
  assert.deepEqual([still.status,still.matched,still.cached,still.published],[200,'sample',true,true]);
  const complete = await createCoverFetcher({priority:{pick:()=> 'Y'},clients:()=>client})
    .fetchCover({versions:[{source:'Y',sourcePid:'42'}]});
  console.log('FETCHER_COMPLETE='+JSON.stringify(complete));
  assert.deepEqual(complete,{ok:false,reason:'animatable_excluded',retryable:false});
  assert.deepEqual([completeAnimated.status,completeAnimated.error,completeAnimated.cached,completeAnimated.published],[404,'cover_unavailable',false,false]);
  assert.deepEqual([fallback.status,fallback.matched,fallback.cached,fallback.published],[200,'original',true,true]);
  assert.deepEqual(stalledAnimated.reads.map(([name,status,error])=>[name,status,error]),[['sample.jpg',200,null],['original.webp',200,'timeout']]);
  assert.deepEqual([stalledAnimated.status,stalledAnimated.error,stalledAnimated.cached,stalledAnimated.published],[404,'cover_unavailable',false,false]);
} finally {
  for (const server of [api,site]) server.closeAllConnections();
  await Promise.all([api,site].map(server=>new Promise(resolve=>server.close(resolve))));
}
'@ | node --input-type=module -
"PROBE_EXIT=$LASTEXITCODE"
```

```text
{"animatedBytes":244,"prefixBytes":96,"prefixIsAnimatable":true}
{"id":44,"status":200,"type":"image/jpeg","matched":"sample","error":null,"reads":[["sample.jpg",200,null,276],["original.webp",200,"timeout",0]],"cached":true,"published":true,"similarity":"available"}
RETRIES=0
FETCHER_COMPLETE={"ok":false,"reason":"animatable_excluded","retryable":false}
AssertionError [ERR_ASSERTION]
actual: [200, null, true, true]
expected: [404, 'cover_unavailable', false, false]
PROBE_EXIT=1
```

## 直接消费方与最高要求

| 判据 | 审核结果 |
| --- | --- |
| 1 功能完整 | **FAIL**。F-02 的静态原图实际超时场景已闭合。样图 404 和完整动态原件两条 F-01 用例通过。F-03 复现能识别动画的一段原图因正文随后超时而取得成功封面。 |
| 2 模块化 | 本轮结构核查通过。`fetcher.js` 的导出 `createCoverFetcher` 由 `generator.js:37–46` 装配，`fetchCover` 由第 105 行消费。取图从外部拿到图源、传输和图像准入结果，以封面字节或失败为统一输出，移走取图职责即一并失效。生成器的取图调度、持久化与就绪发布服务于同一次封面生产，路由和相似度各自投影已有接口。归属快照 `modules=481 seq=274/1 missing=0 state=28` 在进程内生成，直接调用方与源码一致。本轮零新增生产 import、继承、导出及模块级可变状态。 |
| 3 禁止补丁套补丁 | F-03 属同一处失败出口提前返回。动画识别仍集中于 `image/format.js`，传输分类仍集中于 `platform/failure.js`。本轮无新增第二套识别或传输分类实现。 |
| 4 禁止给不存在的东西加判定、校验 | 本轮检查通过。样图成功、HTTP 200 和传输超时均对应真实回环响应，既有不变量与公开面未加重复校验。`http-get.js:87–99` 显示收头前超时的状态为 0。 |
| 5 必须留下良好的修改空间 | 本轮检查通过。封面生成器、缓存、路由、相似度继续消费同一份封面结果。候选只在一处增加取图分支，复用传输结果和已经处理的样图字节。 |

## 独立门禁

| 命令 | 实际输出 |
| --- | --- |
| `node --test --test-concurrency=1 --test-reporter=tap <下列 11 个定向文件>` | `tests 60 / pass 60 / fail 0 / skipped 0`，退出 0。 |
| `node --test --test-concurrency=1` | `tests 2715 / pass 2714 / fail 0 / skipped 1`，`duration_ms 538211.6003`，`NODE_TEST_EXIT=0`。 |
| `src/` 与 `tests/` 的钩子代码后缀，按 `Length -gt 20000` 筛查 | `src CODE_FILES=485 CODE_COUNT=0`，`tests CODE_FILES=942 CODE_COUNT=0`。最大文件分别为 `src/server/main.js` 19,921 B 与 `tests/integration/waterfall/view.test.js` 19,926 B。 |
| `node tools/verify-batch-plan.mjs` | `PASS V1–V7`，退出 0。 |
| `node tools/verify-schedule.mjs` | `PASS SCHEDULE（55 项 / 1120 条 / 后发 19）`，退出 0。 |
| `node tools/verify-batch-table.mjs B02` | `PASS BATCH-TABLE B02`，退出 0。 |
| `node tools/verify-readers.mjs` | `PASS ZERO-READER keys=1989`，退出 0。 |
| `python -B _intake/extracted/R275_D018/核查R275.py --zip _intake/R275_D018_package.zip` | `PASS_PACKAGE_CHECKS_ONLY`，102 文件、536 G、572 非 G，退出 0。 |
| `node tools/check-dispatch.mjs artifacts/closing-24/dispatch-review-r3.md` | `OK … (11 lines)`，退出 0。 |

定向文件包括 F-02、F-01、1033 封面与相似度三条联动、D/Y 出口及 D 多页抓取、缓存和高清预览。

```powershell
$paths = @(
  'tests/integration/cover/1098-y-cover-original-body-timeout.test.mjs',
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

全量测试结束后，HEAD 与两种候选指纹均与测试前一致。报告内的复现命令已从落盘文本提取复跑，第四格断言再次失败，`REPORT_PROBE_EXIT=1`。

## 结论

F-02 的静态样图供货修复通过，F-01 的样图 404 回退与完整动态原件排除均通过。F-03 复现本轮改动使带有可识别动画标记的动态原件在正文超时后仍被当作成功封面供货。定向及全量测试、文件体积、四支校验器和需求包核查均通过。阻断项 1 条。

CLOSING24_AUDIT_R3: FAIL
